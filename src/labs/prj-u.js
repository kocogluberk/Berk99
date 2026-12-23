// Föy partisi prj-u (biçim: index.js). Üniversite projelerinin föyü META[ad].report içindedir;
// burada yalnız { errors, answers, extend } vardır. answers, report.questions ile aynı sıradadır.
// Cevaplardaki sayılar bu dosyada formülden hesaplanır; tests/labs-prj-u.test.js ikinci yoldan denetler.

/** Türkçe sayı: ondalık virgül, gerçek eksi işareti */
const f = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
const { PI, sqrt, log, log10, exp, abs, atan, atan2, sin, cos, tan, tanh, hypot } = Math;
const par = (...r) => 1 / r.reduce((a, x) => a + 1 / x, 0);
const dB = (x) => 20 * log10(x);
const DEG = 180 / PI;
/** Artan/azalan sürekli bir fonksiyonun [lo, hi] aralığındaki kökü */
const root = (fn, lo, hi) => {
  const s = Math.sign(fn(lo)) || 1;
  for (let k = 0; k < 100; k++) {
    const m = (lo + hi) / 2;
    if (Math.sign(fn(m)) === s) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
};
const VT = 0.02585; // kT/q, 27 °C

const LABS = {};
export default LABS;

// ====================================================================== Analog elektronik ve devre teorisi (1)
{
  const Vth = (12 * 4.7) / 26.7;
  const Rth = par(22e3, 4.7e3);
  const Is = 2.93e-3 / exp(0.683 / VT);
  const ic = (b) => root((i) => i - (b * (Vth - VT * log(i / Is))) / (Rth + (b + 1) * 470), 1e-5, 0.02);
  const i250 = ic(250);
  const i150 = ic(150);
  const RL = par(2200, 10e3);
  const gm = i250 / VT;
  const rpi = 250 / gm;
  const av = (re) => (250 * RL) / (rpi + 251 * re);
  const re18 = ((250 * RL) / 18 - rpi) / 251;
  const falt = 1 / (2 * PI * (par(Rth, rpi) + 50) * 1e-6);
  const k100 = 1 / hypot(1, falt / 100);
  const x = 0.01 / VT;
  let I0 = 0;
  for (let k = 0; k < 360; k++) I0 += exp(x * cos((k * PI) / 180)) / 360;
  LABS['Ortak emetörlü BJT yükselteç (BC547)'] = {
    errors: [
      'Jeneratör genliği 3 mV yerine volt düzeyinde bırakılır → çıkışın altı ve üstü düzleşir, kazanç hesabı 205’in çok altında çıkar → genliği 3 mV tepe yap; çıkış 1 V tepeyi geçmesin.',
      'Çalışma noktası, jeneratör açıkken okunur → I_C ve V_CE sinyale göre biraz kayar → DC ölçümden önce genliği 0 V’a al, kondansatörler dolsun diye birkaç saniye bekle.',
      'I_C multimetresi V kademesinde bırakılır → R_C kolu açık devre gibi davranır, I_C sıfıra yakın görünür ve kazanç kaybolur → kollektöre seri aleti A kademesine al.',
      'C_E ters takılır ya da Baypas anahtarı açık unutulur → kazanç 205 yerine yaklaşık 3,8 olur → anahtarın kapalı, C_E’nin (+) ucunun emetörde olduğunu denetle.',
      'Çıkış, C_çıkış’tan önce kollektörden ölçülür → sinyal 5–6 V’luk DC’nin üstüne biner, osiloskop ekranından taşar → CH2’yi R_L’nin üst ucuna bağla.',
    ],
    answers: [
      `V_TH ve R_TH değişmez; β = 150 için I_C = β·(V_TH − V_BE)/(R_TH + (β + 1)·R_E) ≈ ${f(i150 * 1e3)} mA, yani ${f(i250 * 1e3)} mA’e göre yalnız %${f((1 - i150 / i250) * 100, 1)} düşer. Tek taban direnciyle kutuplamada I_B sabittir, I_C β ile doğru orantılı düşer: %${f((1 - 150 / 250) * 100, 0)} azalıp ≈ ${f((i250 * 1e3 * 150) / 250)} mA olur ve çalışma noktası bozulur.`,
      `Baypaslı kazanç g_m·(R_C ∥ R_L)’dir ve g_m = I_C/V_T’dir; V_T = kT/q sıcaklıkla doğru orantılı büyüdüğü için sabit I_C’de 25 °C’den 75 °C’ye çıkınca kazanç yaklaşık %${f((1 - 298 / 348) * 100, 0)} düşer. Baypassız kazanç ≈ (R_C ∥ R_L)/(R_E + 1/g_m) olur; 1/g_m ≈ ${f(1 / gm, 1)} Ω, R_E = 470 Ω’un yanında küçüktür, kazancı sıcaklığa bağlı olmayan direnç oranı belirler.`,
      `v_be = ±10 mV, V_T’nin %${f((0.01 / VT) * 100, 0)}’udur; üstel eğri bu genlikte artık doğru sayılmaz. Baypas kondansatörü ortalama akımı sabit tuttuğu için I_C tepede %${f((exp(x) / I0 - 1) * 100, 0)} artar, dipte yalnız %${f((1 - exp(-x) / I0) * 100, 0)} azalır; evirici olduğundan çıkışın aşağı yarısı yukarı yarısından ≈ ${f((exp(x) / I0 - 1) / (1 - exp(-x) / I0), 1)} kat büyük olur (ikinci harmonik).`,
      `Baypassız kalan R_E1 kazancı A_v = β·(R_C ∥ R_L)/(r_π + (β + 1)·R_E1) yapar: R_E1 = 100 Ω ile kaba hesap ${f(RL / 100, 1)}, r_π de katılınca ≈ ${f(av(100), 1)} çıkar. Tam 18 için R_E1 ≈ ${f(re18, 0)} Ω (E24: 91 Ω) seçilir, kalan ≈ 380 Ω baypaslanır; toplam R_E 470 Ω kaldığı için DC çalışma noktası değişmez.`,
      `R_giriş + R_jen ≈ ${f((par(Rth, rpi) + 50) / 1e3)} kΩ ile f_alt = 1/(2π·R·C) ≈ ${f(falt, 0)} Hz olur. 100 Hz’de kazanç 1/√(1 + (f_alt/f)²) ≈ ${f(k100)} katına, yani ≈ ${f(k100 * gm * RL, 0)}’e iner; C_E’nin 100 Hz’deki 1,6 Ω’luk reaktansı da eklenince simülasyonda ≈ 127 ölçülür.`,
    ],
    extend: [
      'R_L’yi 10 kΩ’dan 1 kΩ’a indir; kazancın g_m·(R_C ∥ R_L) ile nasıl düştüğünü ölç, sonra çıkışa ikinci bir BC547 ile emetör izleyici ekleyip kazancı geri kazan.',
      'Bode taramasıyla 10 Hz–5 kHz arasında kazancı dB olarak çiz; alt kesimi C_giriş ile C_E’nin hangisinin belirlediğini, birini değiştirip yeniden tarayarak bul.',
      'R_E’yi 91 Ω + 390 Ω olarak ikiye böl, yalnız 390 Ω’u baypasla; aynı devrede 10 mV girişle bozulmanın ne kadar azaldığını osiloskopta karşılaştır.',
    ],
  };
}
{
  const G1 = 10 / (1 + 0); // tek op-amplı fark yükselteci: R3 = 10k, R4 = 100k
  const Rx = 10e3 * exp(3950 * (1 / 308.15 - 1 / 298.15));
  const RsA = 5e3;
  const RsB = par(10e3, Rx);
  const gd = 100e3 / (10e3 + RsA);
  const acm1 = (100e3 / (10e3 + RsB + 100e3)) * (1 + gd) - gd;
  const acm2 = (1.01 / 2.01) * 2 - 1;
  const G = 1 + 20 / 2.2;
  const vd = 5 * (10e3 / (10e3 + Rx) - 0.5);
  const rg = 20e3 / 99;
  const vmax = 10.5 / 101;
  const rmax = 10e3 / (0.5 + vmax / 5) - 10e3;
  const tmax = 1 / (1 / 298.15 + log(rmax / 10e3) / 3950) - 273.15;
  const rlin = (Rx * (3950 - 2 * 308.15)) / (3950 + 2 * 308.15);
  LABS['Enstrümantasyon yükselteci ve NTC köprüsü'] = {
    errors: [
      'TL074’e −12 V verilmez ya da iki kaynağın ortak ucu toprağa bağlanmaz → çıkışlar bir raya yapışır, denge ayarı işe yaramaz → besleme uçlarını +12 V ve −12 V ölçerek doğrula.',
      'R_G’nin bir ucu toprağa bağlanır → ortak mod gerilimi de yükseltilir, dengede bile çıkış sıfır olmaz → R_G yalnız A1 ile A2’nin eviren girişleri arasında durmalı.',
      'Fark katının dört direncinden biri farklı değerde takılır → köprü kaynağı 5 V’tan 10 V’a çıkınca dengedeki çıkış kayar → R3, R4, R3′ ve R4′’ün hepsi 10 kΩ olmalı.',
      'NTC, köprünün karşı koluna takılır → sıcaklık artınca çıkış artı yerine eksi yönde büyür → NTC ile R_c’nin yerini değiştir ya da V_d’nin işaretini not et.',
    ],
    answers: [
      `R3 = 10 kΩ, R4 = 100 kΩ’luk tek op-amplı katta köprünün 5 kΩ’luk kol direnci R3’e seri girer: kazanç 10 yerine R4/(R3 + 5 kΩ) ≈ ${f(gd, 1)} olur (%${f((1 - gd / 10) * 100, 0)} düşük). 35 °C’de kol dirençleri 5 kΩ ve ${f(RsB / 1e3, 1)} kΩ olduğundan eşleşme de bozulur: ortak mod kazancı ≈ ${f(acm1, 3)}, CMRR ≈ ${f(dB(gd / acm1), 0)} dB’ye iner; A1 ve A2’nin yüksek giriş direnci bu yüzden gereklidir.`,
      `Ortak mod kazancı G_cm = [R4′/(R3′ + R4′)]·(1 + R4/R3) − R4/R3 = 2·1,01/2,01 − 1 ≈ ${f(acm2, 4)} olur; V_cm = 2,5 V çıkışta ≈ ${f(acm2 * 2500, 1)} mV hata yapar. CMRR = 20·log(${f(G)}/${f(acm2, 4)}) ≈ ${f(dB(G / acm2), 0)} dB.`,
      `İki eğrilik üst üste biner: NTC direnci sıcaklıkla üstel düşer, bölücü oranı R_c/(R_c + R_x) de R_x’e göre doğrusal değildir. R_c’yi orta sıcaklıkta (35 °C) R_x·(B − 2T)/(B + 2T) ≈ ${f(rlin / 1e3, 1)} kΩ seçmek eğrinin büküm noktasını aralığın ortasına getirir; daha geniş aralıkta sıcaklık, yazılımda B denklemiyle hesaplanır.`,
      `R_G = 2·R5/(G − 1) = 20 kΩ/99 ≈ ${f(rg, 0)} Ω (E24: 200 Ω, G = 101). 35 °C’de çıkış ${f(vd * 101, 0)} V olmalıydı; TL074 ±12 V’ta ≈ ±10,5 V’ta doyar. Devre V_d ≈ ${f(vmax * 1e3, 0)} mV’a, yani ≈ ${f(tmax, 1)} °C’ye kadar doğrusal kalır.`,
      'Ofset, ofset kayması ve termoelektrik gerilimler DC’dir, 1/f gürültüsü de alçak frekansta yoğunlaşır. Köprü birkaç kHz’lik taşıyıcıyla beslenirse ölçüm bilgisi o frekansa taşınır; AC yükseltip eşzamanlı doğrultunca bu hatalar süzülür ve yalnız köprü sinyali kalır.',
    ],
    extend: [
      'R_c’yi 4,7 kΩ yap, NTC’yi 25–45 °C arasında gezdir ve V_çıkış–T eğrisinin doğrudan sapmasını 10 kΩ’lu durumla karşılaştır.',
      'V_çıkış’ı iki dirençle 0–5 V’a bölüp Arduino’nun A0’ına ver; B denklemiyle sıcaklığı hesaplayıp LCD’ye yazdır.',
      'NTC yerine karşılıklı kollara iki NTC koy; duyarlığın yaklaşık iki katına çıktığını ölç (yarım köprü).',
    ],
  };
}
{
  const [R1, R2, C1, C2] = [15e3, 8.2e3, 22e-9, 10e-9];
  const q = (a, b, c, d) => sqrt(a * b * c * d) / (d * (a + b));
  const w = (a, b, c, d) => 1 / (2 * PI * sqrt(a * b * c * d));
  const fc = w(R1, R2, C1, C2);
  const qs = q(R1, R2, C2, C1);
  const A = 1 / qs ** 2 - 2;
  const x3 = sqrt((-A + sqrt(A * A + 4)) / 2);
  let qmax = 0;
  let qmin = 9;
  for (let m = 0; m < 16; m++) {
    const s = [0, 1, 2, 3].map((k) => ((m >> k) & 1 ? 1.05 : 0.95));
    const v = q(R1 * s[0], R2 * s[1], C1 * s[2], C2 * s[3]);
    qmax = Math.max(qmax, v);
    qmin = Math.min(qmin, v);
  }
  const q0 = q(R1, R2, C1, C2);
  LABS['Sallen–Key Butterworth alçak geçiren süzgeç'] = {
    errors: [
      'C₁ (22 nF) ile C₂ (10 nF) yer değiştirir → köşe yumuşar, 968 Hz’de kazanç 0,707 yerine 0,32 okunur → çıkışa giden geri besleme kondansatörü büyük olandır.',
      'C₁’in alt ucu op-amp çıkışı yerine toprağa bağlanır → devre iki katlı sıradan RC süzgece döner, Q 0,5’in altına düşer → C₁’i çıkışa bağla.',
      'Kazanç, CH1 ve CH2 farklı V/bölme ölçeğindeyken kare sayılarak bulunur → 4·f_c’de 0,06 yerine anlamsız bir oran çıkar → her kanalı kendi V/bölmesiyle gerilime çevirip oranla.',
      'TL072’nin −12 V beslemesi unutulur → çıkışın negatif yarısı kırpılır → pin 4’te −12 V’u, pin 8’de +12 V’u ölç.',
    ],
    answers: [
      `Q = √(R₁R₂C₁C₂)/(C₂·(R₁ + R₂)) paydasında artık 22 nF vardır: Q ≈ ${f(qs, 2)}, f_c ise aynı kalır. 968 Hz’de kazanç Q’ya eşit olduğundan ${f(dB(qs), 1)} dB’ye iner; −3 dB noktası ≈ ${f(x3 * fc, 0)} Hz’e çekilir, yani geçiş bandı erken ve yavaş düşmeye başlar.`,
      `Birinci derece süzgeç x = 4’te 1/√(1 + 16) = ${f(1 / sqrt(17), 3)}, yani ${f(dB(1 / sqrt(17)), 1)} dB söndürür. Sallen–Key ${f(dB(1 / hypot(1 - 16, 4 / q0)), 1)} dB verir; aynı köşe frekansında ikinci derece, oktav başına 6 yerine 12 dB düşer.`,
      `f_c’nin her elemana duyarlığı −1/2’dir: dördü de +%5 olursa f_c %${f((1 - 1 / 1.05 ** 2) * 100, 1)} düşer, −%5’te %${f((1 / 0.95 ** 2 - 1) * 100, 1)} yükselir. Q = √(C₁/C₂)·√(R₁R₂)/(R₁ + R₂) olduğundan duyarlıklar C₁ için +1/2, C₂ için −1/2, dirençler için ∓${f(R1 / (R1 + R2) - 0.5, 2)}’tir; en kötü birleşimde Q ${f(qmin)} ile ${f(qmax)} arasında kalır (≈ ±%${f((qmax / q0 - 1) * 100, 0)}).`,
      'Frekans yükseldikçe op-ampın çevrim kazancı düşer ve kapalı çevrim çıkış direnci büyür. Yüksek frekanslı giriş R₁ ve C₁ üzerinden doğrudan çıkış ucuna gelir; op-amp bu ucu artık sıfırda tutamadığı için söndürme bir yerde durur, hatta frekansla yeniden azalır. Önüne küçük bir RC koymak bu sızıntıyı bastırır.',
      `n = 4 Butterworth kutupları ±22,5° ve ±67,5°’dedir: Q = 1/(2·cos θ) ile ilk kat ${f(1 / (2 * cos(PI / 8)), 3)}, ikinci kat ${f(1 / (2 * cos((3 * PI) / 8)), 3)} olur; iki katın f_c’si aynıdır ve düşük Q’lu kat öne konur ki yüksek Q’lu katta tepe yapan sinyal erken kırpılmasın.`,
    ],
    extend: [
      'TL072’nin boştaki ikinci op-ampıyla Q = 0,541 ve Q = 1,307 iki katı ardışık bağla; 2·f_c’de −24 dB’ye indiğini ölç.',
      'R ile C’lerin yerini değiştirip aynı f_c’de yüksek geçiren süzgeç kur ve iki eğriyi aynı log–log eksende çiz.',
      'Girişe 200 Hz kare dalga ver; çıkıştaki aşmayı (Q ≈ 0,71 için ≈ %4) ölç, C₁’i 100 nF yapıp Q büyüyünce çınlamayı gözle.',
    ],
  };
}
{
  const b = 4.7 / 14.7;
  const RC = 33e-3;
  const t = (p, n) => RC * log((p + b * n) / ((1 - b) * p));
  const T0 = 2 * t(10.5, 10.5);
  const t1 = t(10.5, 9);
  const t2 = t(9, 10.5);
  LABS['Op-amp gevşemeli osilatör (Schmitt + RC)'] = {
    errors: [
      'R₁ ile R₂ yer değiştirir → β = 0,68 olur, frekans 22,9 Hz yerine ≈ 9 Hz’e düşer ve v_C ±7 V’a kadar salınır → 10 kΩ çıkış ile +giriş arasında, 4,7 kΩ +giriş ile toprak arasında olmalı.',
      'R ve C eviren yerine evirmeyen girişe bağlanır → çıkış bir raya kilitlenir, salınım başlamaz → pozitif geri besleme (R₁, R₂) + girişe, RC − girişe gider.',
      'Zamanlama kondansatörü olarak elektrolitik takılır → v_C her periyotta eksiye geçtiği için kondansatör ters kutuplanır ve bozulur → 1 µF film kondansatör kullan.',
      'Zaman tabanı çok küçük (ör. 1 ms/bölme) bırakılır → ekranda düz bir çizgi görülür, “salınmıyor” sanılır → 43,7 ms’lik periyot için 20 ms/bölme seç.',
    ],
    answers: [
      `Dolma ve boşalma süreleri ayrılır: t₁ = RC·ln((V₊ + βV₋)/((1 − β)V₊)) ≈ ${f(t1 * 1e3, 1)} ms, t₂ = RC·ln((V₋ + βV₊)/((1 − β)V₋)) ≈ ${f(t2 * 1e3, 1)} ms. Periyot ≈ ${f((t1 + t2) * 1e3, 1)} ms ile simetrik durumdaki ${f(T0 * 1e3, 1)} ms’ye çok yakın kalır, ama görev oranı %50’den %${f((t1 / (t1 + t2)) * 100, 1)}’ye düşer.`,
      `Çıkış her kenarda ≈ 21 V yol alır: TL072’de ${f(21 / 13, 1)} µs, LM358’de ${f(21 / 0.5, 0)} µs. Periyoda iki kenar eklenir; 22,9 Hz’de ikisi de önemsizdir (LM358’de %${f(((2 * 21) / 0.5 / 1e6 / T0) * 100, 1)}), ama 10 kHz’lik bir osilatörde (T = 100 µs) TL072 periyodu ≈ %${f(((2 * 21) / 13 / 100) * 100, 0)} uzatır, LM358 ise ${f((2 * 21) / 0.5, 0)} µs’lik kenarlarıyla kare dalga üretemez.`,
      'Direnç üzerinden dolan kondansatörün akımı v_C yükseldikçe azalır, bu yüzden eğri üsteldir. İntegratörde eviren giriş sanal topraktır: akım ±V_sat/R olarak sabit kalır, dv/dt = I/C de sabit olduğundan çıkış doğrusal rampadır.',
      'R’yi ters yönlü iki diyot ve bir potansiyometreyle iki kola ayır: kondansatör bir koldan dolar, ötekinden boşalır. Orta uç çevrilince bir kolun direnci artarken öteki o kadar azalır; toplam direnç değişmediği için periyot yaklaşık sabit kalır, yalnız görev oranı kayar.',
      'Barkhausen ölçütü, doğrusal çalışan bir çevrimde tek frekansta |Aβ| = 1 ve faz = 0° arar. Burada op-amp pozitif geri beslemeyle hep doyumdadır, çevrim doğrusal değildir; frekansı faz koşulu değil eşiklere varma süresi belirler. Harmonik osilatör (Wien, LC) düşük bozulmalı sinüs verir; gevşemeli osilatör kare/üçgen verir ve tek dirençle geniş aralıkta ayarlanır.',
    ],
    extend: [
      'R yerine 100 kΩ potansiyometre (10 kΩ seri dirençle) koy; en küçük ve en büyük frekansı hesaplayıp ölç, ayar aralığını çiz.',
      'TL072’nin ikinci op-ampıyla integratör ekleyip kare–üçgen fonksiyon üretecine dönüştür; üçgenin doğrusallığını v_C ile karşılaştır.',
      'Çıkışa 1 kΩ ve LED bağla, C’yi 10 µF’a çıkar; 2–3 Hz’lik flaşör elde et ve periyodu kronometreyle doğrula.',
    ],
  };
}
{
  const L = 0.1;
  const C = 0.22e-6;
  const f0 = 1 / (2 * PI * sqrt(L * C));
  const Z0 = sqrt(L / C);
  const Q = Z0 / 170;
  const k = sqrt(1 + 1 / (4 * Q * Q));
  LABS['Seri RLC rezonans: Q ve bant genişliği'] = {
    errors: [
      'Multimetreler V⎓ kademesinde bırakılır → sinüsün ortalaması olan ≈ 0 V okunur → V_R ve V_C aletlerini V∿ (RMS) kademesine al.',
      'Kaynak gerilimi 5 V sanılıp Q = V_C/5 hesaplanır → Q yaklaşık 2,8 çıkar → 5 V tepe değerdir; RMS olarak 3,54 V kullanılmalı.',
      'Tarama 100 Hz adımla bırakılır → tepe 1000 ya da 1100 Hz’de sanılır, bant genişliği yanlış bulunur → tepe çevresini 10 Hz adımla yeniden tara.',
      'Bobinin 20 Ω’luk sargısı ile jeneratörün 50 Ω’u unutulur → hesaplanan Q (6,7) ölçülenin çok üstünde kalır → R_T = 170 Ω al.',
    ],
    answers: [
      `Yalnız R = 100 Ω alınırsa Q = √(L/C)/R = ${f(Z0, 0)}/100 ≈ ${f(Z0 / 100, 1)} çıkardı; sargı direnciyle ${f(Z0 / 120, 1)}, jeneratörün 50 Ω’u da eklenince ${f(Q, 2)} olur. Ölçülen 3,90’daki küçük fark simülasyonun sonlu zaman adımından gelir; gerçek devrede bobinin çekirdek kaybı ve eleman toleransları da eklenir.`,
      `Hayır, biraz altındadır. V_C = E/√((1 − x²)² + (x/Q)²) paydasının türevi x² = 1 − 1/(2Q²)’de sıfır olur: f = f₀·√(1 − 1/(2Q²)) ≈ ${f(f0 * sqrt(1 - 1 / (2 * Q * Q)), 0)} Hz (f₀ = ${f(f0, 0)} Hz). Buradaki tepe Q/√(1 − 1/(4Q²)) ≈ ${f(Q / sqrt(1 - 1 / (4 * Q * Q)), 2)} kattır; Q büyüdükçe iki frekans birleşir.`,
      `Paralel devrede rezonansta susseptanslar birbirini götürür: empedans en büyük, kaynaktan çekilen akım en küçük olur, L ile C arasında ise kaynağın Q katı akım dolaşır. Bu bobinin 20 Ω’luk sargısıyla tepe empedansı yaklaşık L/(C·R_L) ≈ ${f(L / C / 20 / 1e3, 0)} kΩ olurdu.`,
      `Q = f₀/BW = 1 MHz/10 kHz = 100. X_L = 2π·1 MHz·100 µH ≈ ${f(2 * PI * 100, 0)} Ω olduğundan toplam seri direnç R = X_L/Q ≈ ${f(2 * PI, 1)} Ω olmalıdır; bu yüzden radyo bobinleri kalın ya da çok telli (Litz) telle sarılır.`,
      `f₁·f₂ = f₀²·(k − 1/(2Q))·(k + 1/(2Q)) = f₀²·(k² − 1/(4Q²)) = f₀², k = √(1 + 1/(4Q²)). Sayıyla √(${f(f0 * (k - 1 / (2 * Q)), 0)} · ${f(f0 * (k + 1 / (2 * Q)), 0)}) ≈ ${f(sqrt(Math.round(f0 * (k - 1 / (2 * Q))) * Math.round(f0 * (k + 1 / (2 * Q)))), 0)} Hz; aritmetik ortalama ise ${f(f0 * k, 0)} Hz ile biraz büyük çıkar.`,
    ],
    extend: [
      'Aynı L ve C’yi paralel bağlayıp jeneratörü 10 kΩ üzerinden ver; kaynak akımının f₀’da en küçük olduğunu göster.',
      'Jeneratörün yerine 1 V, 1 kHz kare dalga ver ve R’yi 10 Ω yap; devrenin kare dalganın hangi harmoniğini seçtiğini f₀’ı değiştirerek ara.',
      'C’yi 100 nF, 220 nF ve 470 nF yapıp f₀’ı ölç; f₀² ile 1/C arasındaki doğrunun eğiminden L’yi bul.',
    ],
  };
}
{
  const tau = 10050 * 1e-7;
  const pp = (R, Rp, fr) => {
    const g = Rp / R;
    return 2 * g * tanh(1 / (4 * fr * Rp * 1e-7));
  };
  const id = 1 / (2 * 200 * 1e-3);
  const k = 1e6 / 10050;
  const dm = (10.5 - pp(10050, 1e6, 200) / 2) / k;
  LABS['Op-amp integratör: kareden üçgen dalga'] = {
    errors: [
      'R_p takılmaz → üçgen birkaç saniyede aşağı ya da yukarı kayar ve ±10,5 V’ta düz çizgiye döner → C’ye paralel 1 MΩ’u ekle.',
      'Jeneratörde küçük bir DC kayma kalır → R_p olsa bile çıkış ortalaması 100 katı kadar kayar (50 mV → 5 V) → kaymayı 0 V, görev oranını %50 yap.',
      'Frekans çok düşürülür (ör. 20 Hz) → üçgenin tepeleri ±10,5 V’ta kesilir → tepe-tepe değer V/(2f·RC) olduğundan frekansı yükselt ya da genliği azalt.',
      'Giriş + uca bağlanır → devre integral almaz, çıkış girişi izleyip üstüne rampa ekler → sinyal R üzerinden − girişe, + giriş toprağa.',
    ],
    answers: [
      `Jeneratörün 50 Ω’u zaman sabitini %0,5 büyütür: Δv ${f(id, 2)} V’tan ${f(1 / (2 * 200 * tau), 2)} V’a iner. R_p’nin etkisi tanh(T/(4·R_p·C)) düzeltmesidir ve yalnız ≈ %${f((1 - pp(10050, 1e6, 200) / (1 / (2 * 200 * tau))) * 100, 3)}’tir. Ölçülen 2,37 V’taki yaklaşık %5’lik fark, simülasyonun 0,5 ms’lik zaman adımının sivri tepeleri yuvarlamasındandır (0,995 V/ms eğimde her uçta ≈ 60 µs kayıp); eğim ölçümü bu yüzden daha güvenilirdir. Gerçek devrede C’nin ±%10 toleransı baskındır.`,
      `Girişteki 2 mV ofset R’den V_os/R akımı akıtır ve çıkış V_os/(RC) = 2 mV/1,005 ms ≈ ${f(0.002 / tau, 1)} V/s hızla kayar; 10,5 V’a ≈ ${f(10.5 / (0.002 / tau), 1)} s’de ulaşır.`,
      `%60 görev oranında girişin ortalaması +0,2 V’tur. R_p yoksa çıkış ${f(0.2 / tau, 0)} V/s hızla iner ve ≈ ${f((10.5 / (0.2 / tau)) * 1e3, 0)} ms’de −10,5 V’a yapışır. R_p varken DC kazanç ≈ ${f(k, 0)} olduğu için çıkış ortalaması −20 V olmak ister, yine doyar; üçgen ancak görev oranı %${f(50 - dm * 50, 0)}–%${f(50 + dm * 50, 0)} arasındayken kurtulur. Girişe seri büyük bir kuplaj kondansatörü ortalamayı keser ve sorunu çözer.`,
      'Türev alıcı olur: v_ç = −RC·dv_g/dt. Kazancı frekansla 20 dB/dekad arttığı için yüksek frekanslı gürültüyü ve kenar parazitini büyütür, kararsızlığa da yatkındır. Çözüm, C’ye seri küçük bir direnç (ve R’ye paralel küçük bir kondansatör) koyup yüksek frekans kazancını sınırlamaktır.',
      `İki neden var. İdeal tepe-tepe V/(2f·RC) ≈ ${f(1 / (2 * 20 * tau), 0)} V olur, ±10,5 V’luk çıkış aralığını aşar ve tepeler kırpılır. Ayrıca f_p = 1,59 Hz’e yaklaşılır: yarım periyot (25 ms), R_p·C = 100 ms’nin dörtte biridir; R_p kondansatörü boşaltmaya başlar ve rampanın eğimi yarım periyot içinde %${f((1 - exp(-0.25)) * 100, 0)} azalır, yani kenar üstel bükülür.`,
    ],
    extend: [
      'Çıkışa ikinci bir integratör ekle; üçgenden parabol parçalarından oluşan sinüse benzer dalga elde et; mühendislik analizindeki FFT ile iki çıkışın harmoniklerini karşılaştır.',
      'R ile C’yi yer değiştirip (C’ye seri 1 kΩ ile) türev alıcı kur; üçgen girişten kare dalga çıktığını doğrula.',
      'Girişe seri 10 µF kutupsuz kuplaj kondansatörü ekle; %60 görev oranında çıkışın artık doymadığını göster.',
    ],
  };
}

// ====================================================================== Güç elektroniği ve kontrol (1)
/** 1N5819 ileri gerilimi (0,1 A’de 0,35 V, n = 1,4) */
const vSch = (i) => 0.35 + 1.4 * VT * log(Math.max(i, 1e-6) / 0.1);
{
  const vo = root((v) => 6 - 0.5 * vSch(v / 10) - (v / 10) * (0.3 + 0.5 * 0.0125) - v, 1, 6);
  const io = vo / 10;
  const eta = (vo * io) / (12 * 0.5 * io);
  const K = (2 * 4.7e-3 * 5000) / 470;
  const mdcm = 2 / (1 + sqrt(1 + (4 * K) / 0.25));
  LABS['Ayrık buck dönüştürücü (5 kHz)'] = {
    errors: [
      'Kapı jeneratörünün GND’si toprağa bağlanır → MOSFET tam açılmaz, anahtarlama düğümü 12 V’a çıkamaz, V_o düşük kalır ve Q1 ısınır → jeneratörün GND ucu source’a (anahtarlama düğümüne) bağlanmalı.',
      'D1 ters takılır → Q1 iletime geçince kaynak diyot üzerinden kısa devre olur → katot anahtarlama düğümüne, anot toprağa bakar.',
      'R_yük olarak ¼ W’lık direnç takılır → 3,2 W harcadığı için saniyeler içinde kızarıp yanar → 10 W’lık tel sargılı direnç kullan ya da akımı düşür.',
      'Dalgalanma CH2’de 2 V/bölmede aranır → düz çizgi görülür, “dalgalanma yok” yazılır → ölçeği 0,1 V/bölmeye indirip tepe-tepe oku.',
    ],
    answers: [
      `D = 0,5’te kayıplar toplanınca 6 V’tan ≈ ${f(6 - vo)} V eksilir: diyot serbest geçişte (1 − D)·V_F ≈ ${f(0.5 * vSch(io) * 1e3, 0)} mV, bobinin 0,3 Ω’u I_o·r_L ≈ ${f(io * 300, 0)} mV, MOSFET ise D·I_o·r_ds ≈ ${f(io * 0.5 * 12.5, 1)} mV düşürür. En büyük pay diyotundur; bu yüzden düşük gerilimli buck’larda diyot yerine ikinci MOSFET (eşzamanlı doğrultma) kullanılır.`,
      `ΔI_L = V_g·D(1 − D)/(L·f_s) aynı kalsın diye L on kat küçülür: ${f(0.47)} mH. ΔV_o = ΔI_L/(8·f_s·C) aynı kalsın diye C de on kat küçülür: 10 µF. Bedeli anahtarlama kaybının on kat artmasıdır.`,
      `R_kr = 94 Ω aşıldığı için bobin akımı her periyotta sıfıra iner: kesintili iletim (DCM). O zaman V_o = 2·V_g/(1 + √(1 + 4K/D²)), K = 2L·f_s/R = ${f(K, 1)} ile ≈ ${f(12 * mdcm, 1)} V olur (diyot kaybıyla simülasyonda ≈ 9,1 V). Gerilim artık yalnız D’ye değil yüke de bağlıdır ve D·V_g’nin üstüne çıkar.`,
      'İletimde source ucu 12 V’a yükselir; kapının source’a göre 10 V’ta kalması için toprağa göre 22 V’a çıkması gerekir. Toprağa bağlı 10 V’luk bir sürücüde ise source ancak V_G − V_th kadar yükselir ve MOSFET doğrusal bölgede ısınır. Bootstrap kondansatörü ya da yalıtılmış kaynak, sürücü beslemesini source ile birlikte kaldırır.',
      `Doğrusal regülatörde verim V_o/V_g = 6/12 = %50’dir; 0,6 A’de 3,6 W ısıya gider. Buck’ta P_o ≈ ${f(vo * io)} W, giriş gücü ≈ V_g·D·I_o ≈ ${f(6 * io)} W olduğundan verim ≈ %${f(eta * 100, 0)}’tür (anahtarlama ve kapı sürme kaybı hariç).`,
    ],
    extend: [
      'D1 yerine ikinci bir IRLZ44N ve IR2110 sürücü koyup eşzamanlı buck kur; V_o’nun 6 V’a ne kadar yaklaştığını ölç.',
      'Çıkışı iki dirençle bölüp Arduino’nun A0’ına ver, PWM’i yazılımsal PI ile ayarla; yük 10 Ω’dan 20 Ω’a geçince V_o’nun sabit kaldığını göster.',
      'Yükü 10 Ω’dan 470 Ω’a adım adım büyüt; V_o–R eğrisinde kesintili iletime geçilen noktayı R_kr = 94 Ω ile karşılaştır.',
    ],
  };
}
{
  const M = (D, R) => 1 / (1 - D) / (1 + 0.3 / ((1 - D) ** 2 * R));
  const dop = 1 - sqrt(0.3 / 100);
  const ipk = (12 * 0.5) / (4.7e-3 * 5000);
  const e = 0.5 * 4.7e-3 * ipk * ipk;
  const io = 23.3 / 100;
  LABS['Ayrık boost dönüştürücü (5 kHz)'] = {
    errors: [
      'Yük direnci bağlanmadan PWM açılır → V_o sürekli tırmanır, 50 V’luk C_o aşırı gerilimden patlar → önce yükü bağla, sonra görev oranını sıfırdan artır.',
      'PWM hattı kopuk ya da kapı sürekli 5 V’ta kalır → bobin akımı 12 V/0,3 Ω’a doğru büyür, Q1 ve L ısınır → kapıda 0–5 V kare dalgayı osiloskopla görmeden 12 V’u açma.',
      'D1 ters takılır → çıkış dolmaz, V_o 0 V civarında kalır → anot drain düğümünde, katot C_o’nun (+) ucunda olmalı.',
      'V_o’nun 12 V’un altına inmesi beklenir (D → 0) → en düşük değer ≈ 11,6 V’ta kalır → boost yalnız yükseltir; girişten çıkışa bobin ve diyot üzerinden sürekli yol vardır.',
    ],
    answers: [
      `D büyüdükçe bobin akımı I_o/(1 − D) hızla artar ve r_L üzerindeki düşüm kazancı yer: D = 0,9’da M = 10/(1 + 0,3/(0,01·100)) ≈ ${f(M(0.9, 100), 1)}, yani ≈ ${f(12 * M(0.9, 100), 0)} V. Eğri 1 − D = √(r_L/R) noktasında (D ≈ %${f(dop * 100, 1)}) ≈ ${f(M(dop, 100), 1)} kat tepe yapıp sıfıra döner. Bu deneyde D’yi zaten yükseltme: C_o 50 V’luk, 1N5819 40 V’luktur.`,
      `Her periyotta bobine depolanan ½·L·ΔI² ≈ ${f(e * 1e6, 0)} µJ’ün gidecek yükü kalmaz; saniyede ≈ ${f(e * 5000, 2)} W C_o’yu doldurmayı sürdürür ve gerilim bir eleman delinene kadar yükselir. Pratikte geri beslemeli denetleyici, aşırı gerilim koruması ya da çıkışta sabit bir ön yük (küçük akımlı direnç, zener) kullanılır.`,
      'Buck’ta bobin çıkışa doğrudan bağlıdır, C yalnız bobin akımının küçük üçgen dalgalanmasını taşır. Boost’ta anahtar iletimdeyken yük yalnız C’den beslenir: V_o, I_o/C eğimiyle doğrusal iner; kesimde bobin akımı birden C’ye akar ve gerilim yükselir. Akımın bu sıçraması testere biçimini ve daha büyük dalgalanmayı doğurur.',
      `Giriş akımı bobinden geçtiği için süreklidir; girişte küçük bir süzgeç yeter, hatta iletilen parazit azdır. Çıkışta ise diyot akımı 0 ile I_L arasında sıçrar: C_o’dan I_o·√(D/(1 − D)) ≈ ${f(io * 1e3, 0)} mA etkin dalgalı akım geçer. Bu yüzden düşük ESR’li, dalgalı akım değeri yeterli kondansatör seçilir ve Q1–D1–C_o çevrimi kart üzerinde kısa tutulur.`,
    ],
    extend: [
      'Aynı işi hazır MT3608 modülüyle yap; 12 V’tan 24 V’u alıp giriş akımlarını ve verimi iki devrede karşılaştır.',
      'L’yi 4,7 mH’den 1 mH’ye indir; kesintili iletime geçince V_o’nun 24 V’un üstüne çıktığını ölç ve R_kr ile açıkla.',
      'V_o’yu bölücüyle Arduino’ya ölçtür, 25 V’u aşınca PWM’i kesen yazılımsal aşırı gerilim koruması ekle.',
    ],
  };
}
{
  const I = 0.105;
  const lo5 = 0.505 / (2 * 50 * 1e-3);
  const ripC = 2 * 50 * (15.4 - 7);
  const rz = (14.4 - 5.1) / 0.11;
  LABS['Köprü doğrultucu, filtre ve 7805 regülasyonu'] = {
    errors: [
      'C_f ters takılır → kondansatör ısınır, akım artar ve patlar → (+) ucu köprünün + çıkışına, şeritli ucu toprağa.',
      'Osiloskobun GND’si AC kaynağın bir ucuna bağlanır → köprünün bir diyotu kısa devre edilir, dalga yarım dalgaya döner → ölçümün ortak ucu köprünün − çıkışıdır.',
      'Dalgalanma DC ortalamayla birlikte 5 V/bölmede okunur → 0,76 V’luk testere dişi neredeyse düz görünür → CH1’i 0,5 V/bölmeye alıp dikey konumu kaydır ya da tepe-tepe ölçümü kullan.',
      'C_f olarak 47 µF kullanılır → tam yükte vadi 7 V’un altına iner ve V_o’da 100 Hz’lik çukurlar oluşur → 1000 µF kullan ya da yükü azalt.',
    ],
    answers: [
      `Kondansatör 10 ms’nin tamamında değil, yalnız diyotlar tıkalıyken boşalır. Osiloskopta gerilim her yarım periyotta ≈ 2 ms yükselir; kalan 8 ms için ΔV ≈ I·t/C = 0,105 A · 8 ms/1000 µF ≈ ${f((I * 8e-3) / 1e-3)} V bulunur (7805’in 5 mA’i dahil). Ölçülen 0,76 V’a kalan fark, 0,5 ms’lik örnek aralığının tepe ve dibi tam yakalamamasıdır.`,
      `Hayır. 500 mA’de üst sınır (0,505 A)/(2·50 Hz·1000 µF) ≈ ${f(lo5, 1)} V’tur; vadi 15,4 − ${f(lo5, 1)} ≈ ${f(15.4 - lo5, 1)} V’tan aşağı inmez (simülasyonda 11,9 V) ve çıkış 5 V’ta kalır. 7 V’a ancak ≈ ${f((ripC * 1e-3), 2)} A’de ya da C_f 330 µF gibi küçükken inilir; o zaman V_o’da 100 Hz’lik çukurlar görülür. 500 mA’de asıl sorun ısıdır: ≈ (13,5 − 5)·0,5 ≈ ${f((13.5 - 5) * 0.5, 1)} W, soğutucu gerekir.`,
      `Orta uçlu devrede her yarım periyotta tek diyot iletir: tepe ≈ 0,8 V yükselir, diyot kaybı yarıya iner. Buna karşılık her diyot 2V_m ≈ ${f(2 * 12 * Math.SQRT2, 0)} V ters gerilim görür (köprüde V_m ≈ ${f(12 * Math.SQRT2, 0)} V) ve iki kat sekonder sargısı gerekir.`,
      `En düşük girişte (14,4 V) 100 mA yük ve 10 mA zener akımı için R_s ≈ (14,4 − 5,1)/0,11 ≈ ${f(rz, 0)} Ω (82 Ω) seçilir. Yük 100 mA’den 50 mA’e inince fazla 50 mA zenere geçer; r_z ≈ 7 Ω ile V_o ≈ ${f(0.05 * 7, 2)} V artar, yani yük regülasyonu ≈ %${f(((0.05 * 7) / 5.1) * 100, 0)}. 7805’te aynı değişim 0,01 V (%0,2) kadardır.`,
      'Girişteki küçük kondansatör (≈ 0,33 µF), C_f uzaktayken kablo endüktansının regülatörü salınıma sokmasını önler. Çıkıştaki (0,1 µF ya da daha büyük) ani yük değişimlerinde akımı regülatör tepki verene kadar sağlar ve yüksek frekanslı gürültüyü kısa devre eder. İkisi de entegrenin bacaklarına çok yakın takılır.',
    ],
    extend: [
      'C_f’yi 220, 470, 1000 ve 2200 µF yapıp ΔV’yi ölç; ΔV ile 1/C arasındaki doğruyu çiz.',
      'Köprüyü tek diyotlu yarım dalga doğrultucuya çevir; dalgalanma frekansının 100 Hz’den 50 Hz’e indiğini ve ΔV’nin yaklaşık iki katına çıktığını göster.',
      '7805 yerine LM2596 modülü koy; giriş akımını iki durumda ölçüp verimleri karşılaştır.',
    ],
  };
}
{
  const K = (0.5 * 1023) / 255;
  const tau = 0.235;
  const wn = (Ki) => sqrt((K * Ki) / tau);
  const re = (1 + K * 0.5) / (2 * tau);
  const wd = (Ki) => sqrt(wn(Ki) ** 2 - re * re);
  const kmax = (T) => (1 + exp(-T / tau)) / (K * (1 - exp(-T / tau)));
  const run = (Ki, T, ref, tEnd, aw = true) => {
    const a = exp(-T / tau);
    const b = K * (1 - a);
    let y = 0;
    let s = 0;
    const out = [];
    for (let k = 0; k * T < tEnd; k++) {
      const e = ref(k * T) - y;
      let u = 0.5 * e + Ki * (s + e * T);
      if (!aw || (u <= 255 && u >= 0)) s += e * T;
      u = Math.min(255, Math.max(0, u));
      out.push([k * T, y, u]);
      y = a * y + b * u;
    }
    return out;
  };
  const os = (Ki, T) => ((Math.max(...run(Ki, T, (t) => (t < 3 ? 150 : 300), 8).filter((q) => q[0] > 3).map((q) => q[1])) - 300) / 150) * 100;
  const satT = (aw) => run(5, 0.02, () => 500, 20, aw).filter((q) => q[2] >= 255).length * 0.02;
  LABS['Arduino ile dijital PI denetimi (RC tesis)'] = {
    errors: [
      'T_MS değiştirilir ama koddaki 0.02 çarpanı unutulur → integral yanlış adımla toplanır, etkin Ki değişir, aşım modele uymaz → iki yeri birlikte güncelle.',
      '47 µF kondansatör 10 kΩ’luk R_y’ye değil D9 ucuna bağlanır → A0’da PWM’in kare dalgası görülür, y sürekli zıplar → kondansatör A0 düğümü ile GND arasında olmalı.',
      'Aşım 300 üzerinden yüzdeyle hesaplanır → %9 yerine ≈ %4,5 bulunur → payda basamağın yüksekliğidir: 300 − 150 = 150.',
      'Ki = 0 denenirken 150 birimlik fark “arıza” sanılır → y, 300 yerine 150’de durur → yalnız P’nin kalıcı hatasıdır, e_ss = r/(1 + K·Kp).',
    ],
    answers: [
      `Kapalı çevrim kutupları s = −(1 + K·Kp)/(2τ) ± jω_d’dir; gerçek kısım Ki’den bağımsız −${f(re, 1)} s⁻¹’dir. Ki 5’ten 15’e çıkınca ω_n ${f(wn(5), 1)} → ${f(wn(15), 1)} rad/s, sanal kısım ω_d ${f(wd(5), 1)} → ${f(wd(15), 1)} rad/s olur: kutuplar dikey olarak eksenden uzaklaşır, ζ = cos θ küçülür (${f(re / wn(5))} → ${f(re / wn(15))}) ve aşım artar.`,
      `Hayır: e_ss = r/(1 + K·Kp) yalnız Kp sonsuza giderken sıfırlanır. Ayrık çevrimin kutbu a − b·Kp, −1’in altına inince salınım büyür; sınır Kp = (1 + a)/b ≈ ${f(kmax(0.02), 1)}’dir ve orada bile r = 300 için ≈ ${f(300 / (1 + K * kmax(0.02)), 0)} birim hata kalır. PWM’in 255’te doyması kullanılabilir Kp’yi daha da düşürür.`,
      `τ/T 12’den ${f(tau / 0.1, 2)}’e düşer; sıfırıncı mertebe tutucu ortalama T/2 = 50 ms ek gecikme getirir. Ki = 5’te aşım %${f(os(5, 0.02), 0)}’dan %${f(os(5, 0.1), 0)}’e çıkar; T = 200 ms’de %${f(os(5, 0.2), 0)} olur. Kararlılık payı asıl kaybedilendir: P denetiminde Kp sınırı ${f(kmax(0.02), 1)}’den ${f(kmax(0.1), 1)}’e iner. Kural: kapalı çevrim yükselme süresi içinde 10–20 örnek alınmalı.`,
      `500, tesisin tavanı K·255 ≈ ${f(K * 255, 0)}’nin hemen altındadır, bu yüzden PWM uzun süre 255’te kalır. Anti-windup varken doyma ${f(satT(true), 2)} s sürer ve aşım 1 LSB düzeyindedir; satır kaldırılınca integral doymada da büyür, PWM ≈ ${f(satT(false), 1)} s boyunca 255’te takılır ve y ≈ 511’de bekler. Ayar noktası 512’nin üstündeyse (gerçekten erişilemez) integral sınırsız büyür ve sonraki değişikliğe saniyelerce geç tepki verilir.`,
      'Bu tesis birinci derecedir; PI ile kapalı çevrimin iki kutbu da istenen yere konabilir, D’nin kattığı τ + K·Kd terimi yalnız sistemi ağırlaştırır. Üstelik 1 LSB’lik niceleme, 20 ms’de 50 birim/s’lik sahte türev demektir. D gerekiyorsa hata yerine y’nin türevi alınır ve Kd·s/(1 + s·T_f) biçiminde, T_f ≈ T_d/10 alçak geçirenle süzülür.',
    ],
    extend: [
      'A1’e bir potansiyometre bağlayıp ayar noktasını elle değiştir; y’nin onu izleyişini Seri Çizici’de gözle.',
      'R_y’ye anahtarla ikinci bir 10 kΩ paralel bağla (bozucu yük); Ki = 0 ve Ki = 5 ile y’nin toparlanmasını karşılaştır.',
      'Kodun içine tesisin ayrık modelini koy; ölçülen y ile modelin y’sini aynı grafikte çizdirip K ve τ’yu ince ayarla.',
    ],
  };
}

// ====================================================================== Sayısal ve gömülü sistemler (1)
{
  const st = (e) => {
    const r = 1 + e;
    const lo = ((r / (1 + r)) * 31) / 32;
    return (1 / (1 + r) - lo) * 64;
  };
  LABS['R-2R merdiven DAC ile dalga üreteci (6 bit)'] = {
    errors: [
      'Bir bitin 2R direnci yerine 10 kΩ takılır → testerede o bitin değiştiği yerlerde basamak atlar ya da geri döner → renk koduyla altı dikey kolun hepsinin 20 kΩ olduğunu denetle.',
      'Sonlandırma direnci (2R, toprağa) unutulur → tam ölçek 5 V’a yaklaşır, alt basamaklar eşit yükseklikte olmaz → LSB düğümünden GND’ye 20 kΩ ekle.',
      'Çıkış doğrudan LED ya da hoparlöre bağlanır → gerilim birkaç yüz mV’a çöker → çıkış direnci 10 kΩ’dur; araya op-amp gerilim izleyici koy.',
      'D2 ile D7 ters sırada bağlanır → testere yerine karışık, düzensiz bir dalga çıkar → D2 merdivenin sonlandırma ucuna (LSB), D7 çıkış ucuna (MSB) gider.',
    ],
    answers: [
      `En ağır bit (D7). Onun 2R’si %5 büyük olursa MSB’nin katkısı 1/2’den 1/2,05’e düşer, alttaki bitlerinki artar: k = 31 → 32 geçişinde basamak +1 yerine ${f(st(0.05), 2)} LSB olur (DNL ≈ ${f(st(0.05) - 1, 1)} LSB) ve çıkış geri döner, dönüştürücü tekdüzeliğini yitirir. Aynı %5 hata LSB kolunda LSB’nin yalnız yüzde birkaçı kadar fark yapar.`,
      'Koddaki döngü bitleri D2’den D7’ye sırayla yazar: önce alttaki beş 1 birer birer 0’a iner, en son D7 yükselir. Çıkış ≈ 2,4 V’tan kısa süre 0 V’a kadar çöker, sonra 2,5 V’a sıçrar; bu iğne digitalWrite’ların süresi kadar (Uno’da onlarca µs) sürer. Bitleri aynı anda yazmak (PORTD), çıkışa örnekle-tut ya da alçak geçiren koymak iğneyi giderir.',
      `Periyotta 32 örnekle f_s = 32 kHz, yani döngü süresi ${f(1e6 / 32000, 1)} µs olmalıdır. digitalWrite birkaç µs sürdüğünden altı çağrı bu süreyi neredeyse doldurur ve bitler ayrı anlarda değişir. PORTD = (PORTD & 0x03) | (k << 2) altı biti tek komutta (62,5 ns) yazar; D0–D1’deki seri port bitleri de korunur. Zamanlama delay ile değil zamanlayıcı kesmesiyle yapılır.`,
      `Doğrudan bağlanırsa çıkış 1/(1 + 10) ≈ ${f(1 / 11, 3)} katına, tam ölçek ${f((4.922 / 11), 2)} V’a düşer. Merdivenin ucuna gerilim izleyici op-amp konur: giriş direnci MΩ’lar düzeyinde olduğu için merdiveni yüklemez, 1 kΩ’a gereken ${f(4.922, 1)} mA’i op-amp verir. 5 V beslemede raydan raya MCP6002, 4,9 V’a kadar çıkabilir.`,
      'Ağırlıklı DAC’ta 6 bit için R’den 32R’ye altı farklı değer gerekir; MSB direncinin hatası LSB’nin tamamından küçük olmalıdır ve bu kadar geniş aralıkta aynı sıcaklık katsayısını tutturmak zordur. R-2R yalnız iki değer ister, doğruluk dirençlerin mutlak değerine değil oranına bağlıdır; aynı seriden dirençlerle kolayca eşlenir.',
    ],
    extend: [
      'Çıkışa MCP6002 izleyici ve 1 kΩ + 1 µF alçak geçiren ekle; sinüs modunda basamakların nasıl yumuşadığını gözle.',
      'digitalWrite döngüsünü PORTD yazımıyla değiştir; testere frekansının 7,81 Hz’e ne kadar yaklaştığını ve MSB geçişindeki iğneyi karşılaştır.',
      'A0’a potansiyometre bağlayıp basamak süresini ondan oku; frekansı ayarlanabilen bir dalga üreteci yap.',
    ],
  };
}
{
  LABS['3 bit senkron yukarı sayıcı (74HC74)'] = {
    errors: [
      '74HC74’ün PRE̅ ya da CLR̅ ucu boşta kalır → çıkışlar sayarken rastgele 0’a ya da 1’e atlar → kullanılmayan PRE̅ ve CLR̅ uçlarını 5 V’a bağla.',
      'İkinci flip-flop’un saati Q₀’dan alınır → devre asenkron sayıcıya döner, XOR’larla birlikte dizi bozulur → üç CLK ucu da 555 çıkışına gider.',
      'D₁ için Q₁ ⊕ Q₀ yerine Q̅₁ bağlanır → Q₁ her kenarda döner, dizi 0 → 3 → 4 → 7 → 0 olur → XOR’un iki girişini Q₁ ve Q₀’dan al.',
      '555’in 4,7 µF kondansatörü ters takılır → saat durur ya da frekans tutmaz → (+) uç THR/TRIG’e, (−) uç toprağa.',
    ],
    answers: [
      'JK’de J = K = 1 döndürür, J = K = 0 korur: J₀ = K₀ = 1, J₁ = K₁ = Q₀, J₂ = K₂ = Q₁·Q₀. XOR işlemi JK’nin içinde olduğu için yalnız bir VE kapısı yeter; D’li tasarım bir VE ile iki XOR ister.',
      'Yukarı sayarken alttaki bitler 1, aşağı sayarken 0 iken dönülür: D₀ = Q̅₀, D₁ = Q₁ ⊕ (U·Q₀ + U̅·Q̅₀), D₂ = Q₂ ⊕ (U·Q₁·Q₀ + U̅·Q̅₁·Q̅₀). U = 1 yazılınca denklemler bu devredekine döner.',
      '6 ve 7 fark etmez alınır: D₀ = Q̅₀, D₁ = Q̅₂·Q̅₁·Q₀ + Q₁·Q̅₀, D₂ = Q₁·Q₀ + Q₂·Q̅₀. Bu denklemlerde 6 → 7 → 4 gider; kullanılmayan iki durum en çok iki saat darbesinde döngüye katılır, sayıcı kendiliğinden başlar.',
      `En uzun yol Q₀ → VE → XOR → D₂’dir: t = 15 + 15 + 15 + 5 = ${15 * 3 + 5} ns, f_max = 1/50 ns = ${f(1e3 / 50, 0)} MHz. Bu devredeki 2,1 Hz saat sınırın çok altındadır; hız yalnız LED’ler izlensin diye düşüktür.`,
      'Bütün bitler aynı kenarda değiştiği için ara durum oluşmaz; çıkış doğrudan çözücüye ya da karşılaştırıcıya verilebilir ve hız bit sayısıyla az değişir. Ripple sayıcıda gecikmeler toplanır (3 bitte ≈ 45 ns) ve 7 → 0 geçişinde 6, 4 gibi sahte değerler görünür. Bedeli fazladan 74HC86 ve 74HC08 ile saat hattının bütün flip-flop’ları sürmesidir.',
    ],
    extend: [
      'Dördüncü biti ekle: D₃ = Q₃ ⊕ (Q₂·Q₁·Q₀); boşta kalan D flip-flop ve kapıları kullanıp 0 → 15 saydır.',
      'Q₂, Q₁, Q₀’ı 74HC138’e bağlayıp sekiz çıkışta sırayla yanan LED’li koşan ışık yap.',
      '555 yerine Arduino pininden 1 kHz saat ver ve mantık analizörüyle Q₀…Q₂’yi kaydet; üç bitin aynı kenarda değiştiğini göster.',
    ],
  };
}

// ====================================================================== Analog elektronik ve devre teorisi (2)
/** Karmaşık sayı yardımcıları: [gerçek, sanal] */
const cx = {
  add: (...z) => z.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]),
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] ** 2 + b[1] ** 2;
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  abs: (a) => hypot(a[0], a[1]),
  arg: (a) => atan2(a[1], a[0]) * DEG,
};
{
  const rth = par(1000, 2200) + 470;
  const vth = (12 * 2.2) / 3.2;
  const pmax = (vth * vth) / (4 * rth);
  const is = 12 / (1000 + par(2200, 470 + 1200));
  const pl = 1200 * (vth / (rth + 1200)) ** 2;
  LABS['Thevenin eşdeğeri ve maksimum güç aktarımı'] = {
    errors: [
      '“Kısa devre” ve “Yük” anahtarları birlikte kapalı bırakılır → V_AB ≈ 0 V okunur, güç hesabı sıfır çıkar → açık devre, kısa devre ve yük ölçümlerini ayrı ayrı yap.',
      'Kısa devre akımı ölçülürken multimetre V kademesindedir → I_N ≈ 0 görünür, R_th sonsuz çıkar → a–b arasındaki aleti A kademesine al.',
      'V_th, yük bağlıyken ölçülür → 8,25 V yerine 4,2 V bulunur, R_th de yarı değerde çıkar → açık devre ölçümünde “Yük” anahtarını aç.',
      'P_L hesabında 12 V kullanılır → sonuç 120 mW gibi büyük çıkar → yükün üzerindeki V_AB’nin karesini R_L’ye böl.',
    ],
    answers: [
      `V_s’yi 0 V yap (ideal kaynağın yerine kısa devre) ve a–b arasına Ω kademesindeki multimetreyi bağla: (1 kΩ ∥ 2,2 kΩ) + 470 Ω ≈ ${f(rth / 1e3)} kΩ okunur. Ohmmetre kendi küçük test akımını verip oluşan gerilimi dirence çevirir; ağ enerjiliyken V_s’nin akımı bu akıma eklenir, okuma anlamsız olur ve alet zarar görebilir.`,
      `Alet a–b koluna 10 Ω ekler: I = V_th/(R_th + 10) olur, yani okuma %${f((1 - rth / (rth + 10)) * 100, 1)} küçük çıkar (${f((vth / rth) * 1e3)} yerine ${f((vth / (rth + 10)) * 1e3)} mA).`,
      `R_L = R_th iken aynı akım iki eşit dirençten geçer; Thevenin eşdeğerinde gücün yarısı R_th’de ısıya gider ve yük gerilimi yarıya iner. Eşdeğer devre iç kaybı göstermez: gerçek ağda kaynak ${f(12 * is * 1e3, 0)} mW verir, yüke ${f(pl * 1e3, 1)} mW ulaşır, asıl verim %${f((pl / (12 * is)) * 100, 0)}’dir. Şebekede amaç en çok güç değil az kayıptır; bu yüzden R_L ≫ R_hat koşulunda çalışılır.`,
      `P_L = V_th²·R_L/(R_th + R_L)²’de R_L = R_th/2 için 0,5/1,5² = 2/9, R_L = 2R_th için 2/3² = 2/9 bulunur: ikisi de V_th²·(2/9)/R_th = (8/9)·P_max ≈ ${f((8 / 9) * pmax * 1e3, 1)} mW. Logaritmik eksende eğri R_th çevresinde simetriktir.`,
      'Bağımsız kaynak söndürülür (V_s = 0), bağımlı kaynak devrede bırakılır; çünkü onun akımı ağın kendi gerilimine bağlıdır. a–b’ye V_t test kaynağı bağlanıp I_t ölçülür: R_th = V_t/I_t. Bağımlı kaynağın katsayısına göre sonuç, dirençlerin paralelinden farklı, hatta negatif olabilir.',
    ],
    extend: [
      'R3’ü 470 Ω’dan 2,2 kΩ’a çıkar; R_th’yi önce hesapla, sonra güç eğrisinin tepesinin yeni R_th’ye kaydığını ölç.',
      'R_L yerine 5 kΩ potansiyometre ve Ampermetre bağla; Canlı Ölçümler kartında gücü izleyerek tepeyi elle bul.',
      'Ağa a düğümünden 5 V’luk ikinci bir kaynak ve 1 kΩ ekle; yeni V_th’yi süperpozisyonla hesaplayıp açık devre ölçümüyle karşılaştır.',
    ],
  };
}
{
  const io = 18.6 / 10e3;
  const dv = io / (1000 * 10e-6);
  LABS['Villard–Greinacher gerilim katlayıcı'] = {
    errors: [
      'D2 ters takılır → C2 dolmaz, V_o ≈ 0 V kalır → D2’nin anodu C1–D1 düğümünde, katodu C2’nin (+) ucunda olmalı.',
      'C1 olarak elektrolitik ters bağlanır → kararlı durumda üzerinde ≈ 9,3 V ters gerilim kalır, ısınıp bozulur → 10 µF MKT (kutupsuz) kullan.',
      'V_o, multimetrenin V∿ kademesinde ölçülür → 18 V yerine birkaç mV okunur → çıkış DC’dir, V⎓ seç.',
      'Kaynak açılır açılmaz ölçüm alınır → V_o 18 V’un altında ve yükseliyor görünür → C1 ve C2’nin dolması için birkaç yüz ms bekle.',
    ],
    answers: [
      'Kondansatörler yükün verdiği akımı her periyotta çok kısa darbelerle geri alır; darbe akımı ortalamanın onlarca katıdır ve 50 Ω’luk iç dirençte birkaç yüz mV düşürür. Bu yüzden C1 V_m − V_D’ye tam dolamaz, D2 iletirken de düğüm tepeden biraz aşağı çekilir: simülasyonda 19,3 V yerine 18,9 V. Yük küçüldükçe fark azalır.',
      `I_o ≈ 18,6 V/10 kΩ ≈ ${f(io * 1e3, 1)} mA, ΔV ≈ I_o/(f·C2) ≈ ${f(dv, 2)} V; ideal kaynakla V_o ≈ 18,6 − ΔV ≈ ${f(18.6 - dv, 1)} V olurdu. Simülasyonda ≈ 16,7 V ölçülür, çünkü artan darbe akımı 50 Ω’da çok daha fazla düşüm yapar (eşdeğer çıkış direnci ≈ 1 kΩ). Her kat yükü bir kondansatörden ötekine küçük paketlerle taşıdığından akım arttıkça gerilim çöker; bu yüzden katlayıcılar µA–mA düzeyindeki yüksek gerilim işlerinde kullanılır.`,
      'n katlı zincirde düşüm ΔV ≈ (I_o/(f·C))·(2n³/3 + n²/2 − n/6), yani büyük n’de n³ ile artar; dalgalanma ise yaklaşık n² ile büyür. Bu nedenle kat sayısını artırmanın bir en iyi değeri vardır; daha iyisi f’yi ya da C’yi büyütmektir.',
      'D1 ters olursa kenetleyici dalganın tepesini +V_D’ye tutturur, düğüm +0,7 V ile −(2V_m − V_D) arasında gezer; D2 artı yönde hiç iletemez ve V_o ≈ 0 V kalır. Negatif katlayıcı için D1, D2 ve C2 birlikte ters çevrilir: V_o ≈ −18,6 V.',
      'C1 kararlı durumda ≈ 9,3 V’luk DC taşır, diyot tarafı artıdır. Elektrolitik ters bağlanırsa bu gerilim oksit katmanını çözer: kaçak akım, ısınma ve patlama. Doğru yönde bile ilk pozitif yarım periyotta kısa süre ters kutuplanabilir; film kondansatörün kutbu olmadığı için iki durum da zararsızdır.',
    ],
    extend: [
      'İki diyot ve iki kondansatör daha ekleyip dörtleyici kur; 100 kΩ yükte V_o’yu ve düşümü iki katlı devreyle karşılaştır.',
      '1N4148’leri 1N5819 Schottky ile değiştir; V_o’nun 2·(0,7 − V_F) kadar arttığını ölç.',
      'R_L’yi 1 MΩ’dan 4,7 kΩ’a kadar değiştirip V_o–I_o eğrisini çiz; eğimden devrenin çıkış direncini bul.',
    ],
  };
}
{
  const msb = (r) => (5 * 10e3) / r;
  const lsb = 50 / 40.2;
  const rf = (10e3 * 5) / 8.744;
  const ng = 1 + 10e3 / par(10e3, 20e3, 40.2e3);
  LABS['Op-amp ağırlıklı toplayıcı: 3 bitlik DAC'] = {
    errors: [
      'V₁ ile V_o karıştırılır → 101 kodunda −6,24 V okunup “ters çalışıyor” denir → ilk kat eviricidir; pozitif çıkış ikinci op-ampın çıkışındadır.',
      'DIP anahtarın 1 numaralı kolu LSB sanılır → 001 ile 100 kodları yer değiştirir → 1 numara b₂’dir (10 kΩ, MSB), 3 numara b₀’dır (40,2 kΩ, LSB).',
      'V_ref 9 V ya da 12 V yapılır → üst kodlarda çıkış ≈ 10,5 V’ta takılır, son basamaklar kaybolur → 7·LSB, doyumun altında kalmalı: V_ref ≤ ≈ 6 V.',
      'İki op-ampın + girişleri boşta bırakılır → çıkışlar raya yapışır → ikisini de toprağa bağla.',
    ],
    answers: [
      `En büyük/en küçük oran 2⁷ = 128’dir: 10 kΩ’dan ${f(1.28, 2)} MΩ’a. Bu aralıkta aynı yongada iyi eşlenmiş, aynı sıcaklık katsayılı direnç üretmek zordur ve MSB direnci %0,4’ten iyi olmalıdır. R-2R’de yalnız iki değer vardır, doğruluk oran eşlemesine dayanır; bu yüzden tümleşik DAC’larda o yeğlenir.`,
      `Eviren giriş sanal topraktır: açık koldan da, topraklanmış koldan da akım akmaz, sonuç aynıdır. Kapalı anahtarın 50 Ω’u 10 kΩ’a eklenince MSB ${f(msb(10e3))} V yerine ${f(msb(10050), 3)} V olur: hata ≈ ${f((5 - msb(10050)) * 1e3, 0)} mV, LSB’nin yalnız %${f(((5 - msb(10050)) / lsb) * 100, 0)}’si.`,
      `011 → 100’de alttaki iki bit (${f(2.5 + lsb, 3)} V) kapanır, MSB (5 V) açılır; ideal basamak ${f(5 - 2.5 - lsb, 3)} V’tur. R₂ ±%1 ise MSB ±${f(0.05 * 1e3, 0)} mV oynar, yani adım hatası ≈ ±${f(0.05 / lsb, 2)} LSB olur. ±1 LSB’den çok küçük olduğundan dönüştürücü tekdüze kalır.`,
      `Tam ölçek R_f ile orantılıdır: R_f = 10 kΩ·5/8,744 ≈ ${f(rf / 1e3)} kΩ. En yakın E96 değeri 5,76 kΩ’dur; tam ölçek ${f(8.744 * 0.576, 2)} V, LSB ${f(lsb * 0.576, 2)} V olur. (İkinci katta R_f2’yi küçültmek de aynı işi görür.)`,
      `Ofset, + girişe seri bir gerilim gibi davranır; + girişten bakılınca devre evirmeyen yükselteçtir ve eviren uçtaki bütün giriş dirençleri paralel görünür. Üç anahtar kapalıyken 1 + 10 kΩ/(R₀ ∥ R₁ ∥ R₂) ≈ ${f(ng, 2)}: 3 mV’luk ofset V₁’de ≈ ${f(3 * ng, 0)} mV olur. Giriş sayısı arttıkça ofset ve gürültü kazancı büyür.`,
    ],
    extend: [
      'Dördüncü DIP anahtarını 80,6 kΩ ile bağlayıp 4 bite çıkar; 16 kodun hepsini ölçüp en büyük DNL’yi bul.',
      'DIP anahtar yerine Arduino’nun üç dijital pinini kullan; 0 → 7 sayan kodla merdiven dalga üretip osiloskopta gözle.',
      'Aynı toplayıcıya farklı frekansta iki sinyal jeneratörü bağlayıp basit bir ses karıştırıcısı yap.',
    ],
  };
}
{
  /** Yüksüz genel twin-T: |H| (elemanlar R₁, R₂, C₃; C₁, C₂, R₃) */
  const H = (fr, C1) => {
    const w = 2 * PI * fr;
    const [g, y3, y1, y2] = [1e-4, [0, w * 30e-9], [0, w * C1], [0, w * 15e-9]];
    const da = cx.add([2 * g, 0], y3);
    const db = cx.add(y1, y2, [2e-4, 0]);
    const num = cx.add(cx.div([g * g, 0], da), cx.div(cx.mul(y1, y2), db));
    const den = cx.add([g, 0], y2, cx.mul([-1, 0], cx.add(cx.div([g * g, 0], da), cx.div(cx.mul(y2, y2), db))));
    return cx.abs(cx.div(num, den));
  };
  let best = [1, 0];
  for (let q = 900; q < 1200; q += 0.5) {
    const h = H(q, 16.5e-9);
    if (h < best[0]) best = [h, q];
  }
  const c50 = 1 / (2 * PI * 1e4 * 50);
  LABS['Twin-T çentik süzgeci'] = {
    errors: [
      'R/2 için tek 10 kΩ, 2C için tek 15 nF kullanılır → çentik sığlaşır ve kayar, 1061 Hz’de sinyal sıfırlanmaz → iki 10 kΩ’u ve iki 15 nF’ı paralel bağla.',
      'R–2C–R kolu ile C–R/2–C kolunun orta uçları birbirine bağlanır → çentik kaybolur → iki orta düğüm ayrıdır; yalnız giriş ve çıkış uçları ortaktır.',
      'Çıkışa 10 kΩ gibi küçük bir yük bağlanır → geçiş bandı kazancı 1’in çok altına düşer → yalnız 1 MΩ’luk osiloskop girişiyle ölç ya da izleyici ekle.',
      'Frekans 1061 Hz yerine 1000 Hz’de bırakılıp derinlik ölçülür → yalnız ≈ −31 dB görülür → f₀ çevresini küçük adımlarla tara.',
    ],
    answers: [
      's = jx (x = ωRC) ile orta düğümler: V_a = (V_g + V_ç)/(2(1 + s)), V_b = s·(V_g + V_ç)/(2(1 + s)). Çıkışta V_a + s·V_b = (1 + s)·V_ç yazılırsa H = (1 + s²)/(1 + 4s + s²) = (1 − x²)/(1 − x² + 4jx) bulunur. x = 1’de pay sıfırdır: iki koldan gelen akımlar eşit ve ters fazlıdır.',
      `Q = 1/4 ile −3 dB bandı 250–4495 Hz’dir; 1061 Hz’i silerken yakınındaki her şeyi de zayıflatır. Ortak uç çıkışın k katına bağlanınca payda 1 − x² + 4(1 − k)jx olur, yani Q = 1/(4(1 − k)): k = 0,9’da ${f(1 / 0.4, 1)}, k = 0,95’te ${f(1 / 0.2, 0)}. k 1’e yaklaştıkça çentik daralır ama eleman hatasına ve kararsızlığa duyarlılık artar.`,
      `C = 1/(2π·10 kΩ·50 Hz) ≈ ${f(c50 * 1e9, 0)} nF; en yakın E6 değeri 330 nF ile f₀ ≈ ${f(1 / (2 * PI * 1e4 * 330e-9), 1)} Hz olur. Aradaki %4’lük kaymada söndürme ≈ ${f(dB(abs(1 - (50 / 48.23) ** 2) / hypot(1 - (50 / 48.23) ** 2, (4 * 50) / 48.23)), 0)} dB’de kalır; R’yi 9,6 kΩ’a ayarlamak çentiği 50 Hz’e oturtur.`,
      `İletim sıfırı iki koşul ister: akımların genliği eşit, fazı tam 180° olmalı. Tek kondansatör %10 saparsa ikisi aynı frekansta birlikte sağlanamaz; en derin nokta ≈ ${f(best[1], 0)} Hz’e kayar ve ≈ ${f(dB(best[0]), 0)} dB’de kalır. İki koşul için iki ayar gerekir: R/2 bir potansiyometre, seri R’lerden biri de küçük bir ayar direnciyle yapılır.`,
      'Twin-T eviren yükseltecin geri besleme yoluna konursa f₀’da geri besleme kesilir ve kazanç açık çevrim değerine yükselir: yalnız f₀’ı büyüten seçici yükselteç. R/2 biraz küçültülürse ağ f₀ yakınında küçük genlikte 180° faz verir; evirici ile toplam 360° olur ve yeterli kazançta düşük bozulmalı sinüs osilatörü elde edilir.',
    ],
    extend: [
      'Çıkışa TL072 izleyici ekle, orta uçları bölücüyle çıkışın 0,9 katına bağla; −3 dB bandının daraldığını Bode taramasıyla göster.',
      'Elemanları 50 Hz için seç; 50 Hz AC kaynağın küçük bir payını 500 Hz sinyale ekleyip süzgecin uğultuyu ayıkladığını gözle.',
      'Mühendislik analizindeki Monte Carlo ile %1 ve %10’luk kondansatörlerde çentik derinliğinin dağılımını karşılaştır.',
    ],
  };
}
{
  const k = 0.3;
  const VG = (12 * 330) / 1330;
  const id = (vt, rs = 470) => root((i) => i - (k / 2) * Math.max(0, VG - i * rs - vt) ** 2 * (1 + 0.01 * (12 - i * (2200 + rs))), 0, 0.02);
  const I = id(2.1);
  const vov = VG - I * 470 - 2.1;
  const gm = k * vov * (1 + 0.01 * (12 - I * 2670));
  const ro = 1 / ((k / 2) * vov ** 2 * 0.01);
  const R = par(2200, 10e3);
  const av0 = (gm * R) / (1 + gm * 470 + (470 + R) / ro);
  const v2 = sqrt(vov ** 2 - 0.05 ** 2 / 2);
  const ratio = (2 * v2 * 0.05 + 0.05 ** 2 / 2) / (2 * v2 * 0.05 - 0.05 ** 2 / 2);
  const rsl = par(470, 10e3);
  LABS['Ortak kaynaklı MOSFET yükselteç (2N7000)'] = {
    errors: [
      '1 µF’lık C_giriş dolmadan ölçüm alınır (giriş zaman sabiti ≈ 0,25 s) → I_D yavaşça oturur, ilk okuma yanlıştır → 2–3 s bekle.',
      'V_G doğrudan multimetreyle ölçülürken I_D okunur → 10 MΩ’luk alet bile 248 kΩ’luk bölücüyü ≈ %2 yükler, V_ov yalnız 0,1 V olduğundan I_D ≈ %9 düşer → V_G’yi ölçtükten sonra aleti ayır, I_D’yi öyle oku.',
      'R2 yerine 470 kΩ takılır → V_G ≈ 3,8 V, I_D ≈ 3,4 mA olur, V_DS ≈ 3 V’a iner ve çıkışın aşağı salınım payı kalmaz → 330 kΩ’u denetle.',
      '2N7000’in bacakları BC547 gibi sıralı sanılır → I_D ya hiç akmaz ya da gövde diyotundan akar → Source–Gate–Drain sırasını veri sayfasından doğrula.',
    ],
    answers: [
      `BJT’de g_m = I_C/V_T = 1,65 mA/25,85 mV ≈ ${f((I / VT) * 1e3, 0)} mS, 2N7000’de ${f(gm * 1e3, 1)} mS’dir: ≈ ${f(I / VT / gm, 1)} kat. MOSFET’te g_m = 2I_D/V_ov olduğundan BJT’ye yaklaşmak için V_ov/2’nin V_T kadar (≈ 26 mV) olması gerekir; pratikte V_ov daha büyük seçildiği için aynı akımda kazanç daha düşük kalır.`,
      `R_S = 0 ve aynı V_ov ≈ ${f(vov * 1e3, 0)} mV ile başlansa V_th 0,1 V artınca V_ov neredeyse sıfıra iner, akım kesilir; 0,1 V azalınca kare yasası ≈ ${f(((vov + 0.1) / vov) ** 2, 1)} kat akım ister ve transistör doymadan çıkar. R_S = 470 Ω varken aynı +0,1 V, I_D’yi ${f(I * 1e3)} mA’den ${f(id(2.2) * 1e3)} mA’e, yani yalnız %${f((1 - id(2.2) / I) * 100, 0)} düşürür: geri besleme V_GS’yi telafi eder.`,
      `R_S geri beslemesi r_o’nun etkisini büyütür (≈ r_o·(1 + g_m·R_S)), bu yüzden r_o’yu R_D ∥ R_L’ye paralel saymak kazancı olduğundan küçük gösterir. Tam ifade A_v = g_m·R/(1 + g_m·R_S + (R_S + R)/r_o), R = R_D ∥ R_L = ${f(R / 1e3)} kΩ ile ${f(av0)} verir; r_o paralel sayılırsa 3,51 bulunur; ölçülen 3,59 tam ifadeyle uyuşur.`,
      `(V_ov + v)² = V_ov² + 2V_ov·v + v² açılımında v² terimi her iki yarıda da artı yöndedir: akımın artan yarısı büyür, azalan yarısı küçülür. İkinci harmoniğin temele oranı V/(4V_ov) = 50/(4·${f(vov * 1e3, 0)}) ≈ %${f((0.05 / (4 * vov)) * 100, 0)}’dir; çıkışın aşağı yarısı yukarısından ≈ ${f(ratio, 1)} kat büyük olur.`,
      `Ortak kapıda kazanç büyüklüğü aynı kalır (≈ +${f(gm * R, 0)}, evirmez) ama giriş direnci 1/g_m ≈ ${f(1 / gm, 0)} Ω’a iner, çıkış direnci ≈ R_D = 2,2 kΩ’dur. Kaynak izleyicide kazanç g_m·R/(1 + g_m·R), R = R_S ∥ R_L ile ≈ ${f((gm * rsl) / (1 + gm * rsl))}, çıkış direnci (1/g_m) ∥ R_S ≈ ${f(par(1 / gm, 470), 0)} Ω olur: gerilim değil akım yükselteci.`,
    ],
    extend: [
      'R_S’yi 100 Ω + 370 Ω olarak böl, yalnız alttakini baypasla; kazancın ≈ 14’e indiğini ve 50 mV girişte bozulmanın azaldığını ölç.',
      'Çıkışa ikinci bir 2N7000 ile kaynak izleyici ekle; R_L = 1 kΩ’da kazancın ne kadar korunduğunu karşılaştır.',
      'Q1’in V_th değerini Özellikler’de 1,9 ile 2,3 V arasında değiştirip I_D dağılımını çiz; R_S = 1 kΩ (R2 büyütülerek) ile yinele.',
    ],
  };
}

// ====================================================================== Güç elektroniği ve kontrol (2)
{
  const v = (D, R = 100) =>
    root((x) => {
      const i = x / (R * (1 - D));
      return D * (12 - i * 0.0125) - (1 - D) * (x + vSch(i)) - i * 0.3;
    }, 0.01, 400);
  let best = [0, 0];
  for (let D = 0.5; D < 0.995; D += 0.001) if (v(D) > best[0]) best = [v(D), D];
  LABS['Ters çeviren buck-boost dönüştürücü (5 kHz)'] = {
    errors: [
      'C_o ters takılır → çıkış toprağa göre negatif olduğundan kondansatör ters kutuplanır ve bozulur → (+) ucu toprağa, (−) ucu çıkışa gelir.',
      'Jeneratörün GND’si toprağa bağlanır → MOSFET tam iletmez, |V_o| beklenenin altında kalır → GND ucu source’a (anahtarlama düğümü) gitmeli.',
      'Negatif okuma yanlış bağlantı sanılıp multimetrenin uçları değiştirilir → işaret kaybolur, tablo karışır → eksi işareti bu devrenin doğru sonucudur.',
      'Görev oranı %75’in üstüne çıkarılır → |V_o| 35 V’u aşar, C_o ve 40 V’luk 1N5819 zorlanır → ölçümü %70’te bitir.',
    ],
    answers: [
      'Giriş akımı yalnız Q1 iletimdeyken (D), çıkışa giden diyot akımı yalnız kesimdeyken (1 − D) akar; ikisi de 0 ile I_L arasında sıçrar. Bu yüzden iki tarafa da düşük ESR’li, yüksek dalgalı akım değerli kondansatör gerekir. Buck’ta yalnız giriş, boost’ta yalnız çıkış darbelidir; öteki tarafı bobin düzeltir.',
      `İdeal |V_o| = 12·0,7/0,3 = ${f((12 * 0.7) / 0.3, 0)} V, anahtar ve diyotun gördüğü gerilim 12 + 28 = 40 V’tur (kayıplarla ≈ ${f(12 + v(0.7), 0)} V). 1N5819’un 40 V’luk sınırına dayanıldığı için D = 0,7 bu devrenin üst sınırıdır; 55 V’luk IRLZ44N’de biraz pay kalır.`,
      `Bobin akımı |V_o|/(R(1 − D)) olduğundan r_L üzerindeki düşüm 1/(1 − D) ile büyür ve bobine kalan gerilimi yer. Kayıplı denklem r_L = 0,3 Ω, R = 100 Ω için D ≈ %${f(best[1] * 100, 0)}’te ≈ ${f(best[0], 0)} V’luk bir tepe verir; sonra kaynak gücünün tamamı bobinde ısıya dönüşür ve |V_o| sıfıra iner. (Bu bölge yalnız hesapta kalsın: C_o 35 V’luktur.)`,
      `Mikrodenetleyici ya da PWM denetleyicisi 0’ın altındaki gerilimi okuyamaz, giriş koruma diyotu iletir. Evirici op-amp (R_i = 100 kΩ, R_f = 20 kΩ) −17,2 V’u +${f(17.2 * 0.2)} V’a çevirir; eviren giriş sanal toprakta kaldığı için tek beslemeli LM358 yeter.`,
      'SEPIC çıkışı girişle aynı işaretlidir ve giriş akımı bobinden geçtiği için süreklidir. Ćuk çıkışı yine negatiftir ama iki bobin sayesinde hem giriş hem çıkış akımı süreklidir, dalgalanma çok küçüktür. İkisinin de bedeli ikinci bobin ile bütün gücü taşıyan bir kuplaj kondansatörüdür.',
    ],
    extend: [
      'Çıkışa LM358’li evirici ölçü katı ekle, Arduino ile okuyup PWM’i ayarla; giriş 9–15 V arasında değişirken −8 V’u sabit tut.',
      '−5 V’u bir de ICL7660 ile üret; 10 mA yükte iki yöntemin çıkış gerilimini ve parça sayısını karşılaştır.',
      'R_yük’ü 100 Ω’dan 1 kΩ’a çıkarıp kesintili iletimde |V_o|’nun yüke bağlı hale geldiğini ölç ve R_kr ile karşılaştır.',
    ],
  };
}
{
  const vo = 1.25 * (1 + 750 / 240) + 50e-6 * 750;
  const po = (vo * vo) / 22;
  const pd = (12 - vo) * (vo / 22 + 1.25 / 240 + 50e-6);
  const loss = po * (1 / 0.85 - 1);
  LABS['LM317 regülatör: kayıp, verim ve soğutucu'] = {
    errors: [
      'LM317’nin bacakları 7805 gibi sıralı sanılır (IN–GND–OUT) → çıkış ayarlanamaz ya da entegre ısınır → LM317’de önden bakışta sıra ADJ–OUT–IN’dir.',
      'R1 ile R2 yer değiştirir → V_o ≈ 1,25·(1 + 240/750) ≈ 1,65 V kalır → 240 Ω OUT–ADJ arasına, 750 Ω ADJ–GND arasına.',
      '22 Ω’luk yük için ¼ W direnç kullanılır → 1,2 W’ta yanar → 5 W tel sargılı direnç tak.',
      'I_giriş multimetresi mA kademesinde/jakında kullanılır → 240 mA sigortayı zorlar, okuma alınamaz → 10 A jakını seç.',
      'Soğutucusuz uzun süre çalıştırılır → T_J 122 °C’ye çıkar, sıcak ortamda çıkış kendiliğinden kesilir → küçük bir TO-220 soğutucu bağla, ölçümü kısa tut.',
    ],
    answers: [
      `P_çıkış = ${f(vo)}²/22 ≈ ${f(po)} W; %85 verimde kayıp P_çıkış·(1/0,85 − 1) ≈ ${f(loss)} W olur (LM317’de ${f(pd)} W). Girişten çekilen akım 0,24 A yerine ≈ ${f(po / 0.85 / 12)} A’e iner; 12 V’luk bir pil aynı yükü yaklaşık ${f(0.241 / (po / 0.85 / 12), 0)} kat uzun süre besler.`,
      `LM317’nin sükûnet akımı çıkıştan akar; regülasyon için tipik 3,5 mA (en kötü 10 mA) yük ister. 240 Ω, 1,25/240 ≈ ${f(1250 / 240, 1)} mA’i kendisi çeker. R1 = 2,4 kΩ’da bu ${f(1250 / 2400, 2)} mA’e iner: yüksüzken V_o yükselir. Ayrıca R2 de 7,5 kΩ olacağından I_ADJ·R2 hatası ${f(50e-3 * 7.5, 2)} V’a çıkar.`,
      `Kondansatör ADJ’yi AC olarak toprağa bağlar; çıkıştaki dalgalanma artık 1 + R2/R1 = ${f(1 + 750 / 240, 1)} katıyla büyütülmez, bastırma ≈ ${f(dB(1 + 750 / 240), 0)} dB iyileşir. Çıkış kısa devre olursa bu kondansatör ADJ ucundan entegrenin içine boşalır; ADJ’den OUT’a yönelen bir diyot boşalma akımını dışarıdan geçirir.`,
      `θ_SA ≤ (125 − 60)/${f(pd)} − 5 − 0,5 ≈ ${f(65 / pd - 5.5, 0)} °C/W: daha büyük bir soğutucu gerekir. Isıl koruma devreye girerse çıkış birden düşer, entegre soğuyunca geri gelir; yük aynıysa saniyeler düzeyinde aç-kapa salınımı görülür.`,
      `R = 1,25/0,35 ≈ ${f(1.25 / 0.35)} Ω; E24’ten 3,6 Ω ile ${f(1250 / 3.6, 0)} mA. Direnç OUT–ADJ arasına, yük ADJ’den toprağa bağlanır. Dirençte 1,25·0,35 ≈ ${f(1.25 * 0.35)} W harcanır, 1 W’lık seçilir; girişte LED geriliminin üstüne ≈ 3 V (1,25 V + düşüş gerilimi) pay bırakılır.`,
    ],
    extend: [
      'R2 yerine 5 kΩ potansiyometre koyup 1,25–12 V ayarlı kaynak yap (giriş 15 V); her gerilimde P_D’yi hesaplayıp en kötü noktayı bul.',
      'Yanına LM2596 modüllü ikinci bir devre kur; aynı gerilim ve 22 Ω yükte iki devrenin giriş akımını karşılaştır.',
      'Devreyi sabit akım kaynağına çevirip 3,6 Ω ile LED dizisi sür; giriş 9–15 V arasında değişirken akımın sabit kaldığını ölç.',
    ],
  };
}
{
  const w = 100 * PI;
  const xl = w * 0.15;
  const i0 = 0.1743;
  const i1 = 0.1256;
  const xc = 1 / (w * 33e-6);
  const ires = 12 / (49 + 1 + 0.2);
  const qc = 1000 * (tan(Math.acos(0.7)) - tan(Math.acos(0.95)));
  LABS['Güç faktörü düzeltme (RL yük + kondansatör)'] = {
    errors: [
      'I, DC okuyan ampermetreyle ölçülür → AC akımın ortalaması 0 olduğundan 0 A görülür → 1 Ω’luk şönt üzerindeki gerilimi V∿ kademesinde oku (1 V = 1 A).',
      'Düzeltme için elektrolitik kondansatör takılır → her yarım periyotta ters kutuplanır, ısınıp patlar → kutupsuz film (MKT/MKP) kullan.',
      'S = 12 V · I alınır → şönt ve kaynak direnci düşümü hesaba katılmaz, PF birkaç yüzde küçük çıkar → V_yük multimetresini kullan.',
      'P, yalnız R = 47 Ω ile hesaplanır → bobinin 2 Ω’luk sargısı unutulur, P ≈ %4 eksik kalır → P = I_R²·(R + r_L).',
    ],
    answers: [
      `Hat kaybı akımın karesiyle gider: (${f(i1 * 1e3, 1)}/${f(i0 * 1e3, 1)})² ≈ ${f((i1 / i0) ** 2)}, yani kayıp %${f((1 - (i1 / i0) ** 2) * 100, 0)} azalır. Reaktif akım iş yapmadığı halde hattı, trafoyu ve kesicileri doldurur; dağıtım şirketi bu ek kapasiteyi ve kaybı reaktif enerji bedeliyle geri alır, böylece abone kompanzasyona yönelir.`,
      `Seri kondansatör yükün gerilimini değiştirir. 33 µF’ın reaktansı ${f(xc, 0)} Ω’dur ve X_L = ${f(xl, 0)} Ω’dan büyüktür; devre bu kez sığal olur. X_C = X_L seçilirse seri rezonans oluşur: akım 12/50,2 ≈ ${f(ires, 2)} A’e, yük gerilimi ≈ ${f(ires * hypot(49, xl), 0)} V’a çıkar. Paralel bağlantıda yük 12 V’unu ve P’sini korur, yalnız kaynaktan çekilen reaktif akım azalır.`,
      `tan φ₁ = ${f(tan(Math.acos(0.7)))} ve tan φ₂ = ${f(tan(Math.acos(0.95)))} ile Q_C = P·(tan φ₁ − tan φ₂) ≈ ${f(qc, 0)} VAr. C = Q_C/(ω·V²) = ${f(qc, 0)}/(314·230²) ≈ ${f((qc / (w * 230 * 230)) * 1e6, 0)} µF; şebeke için X2 ya da motor kondansatörü sınıfı gerekir, bağlantı yetkili kişi işidir.`,
      'Doğrultucu akımı gerilim tepelerinde kısa darbeler halinde çeker; temel bileşen gerilimle neredeyse aynı fazdadır, sorun 3., 5., 7. harmoniklerdir. PF = cos φ₁/√(1 + THD²) olduğundan THD %100 iken en iyi değer 0,71’dir. Kondansatör harmoniği yok etmez, hattın endüktansıyla rezonansa girip büyütebilir; çözüm seri bobin ya da aktif PFC katıdır.',
      'Üçgende her kondansatör hat gerilimi V_L’yi, yıldızda V_L/√3’ü görür. Q = 3ωC·V² eşitlenirse C_yıldız = 3·C_üçgen bulunur; üçgen bağlantıda üçte bir kapasitans yeter ama kondansatör anma gerilimi √3 kat yüksek olmalıdır.',
    ],
    extend: [
      'C’yi 10, 22, 33, 47 ve 68 µF yapıp I–C eğrisini çiz; en küçük akımın 32,5 µF çevresinde olduğunu göster.',
      'Yükü köprü doğrultucu + 1000 µF + direnç yap; paralel kondansatörün güç faktörünü düzeltmediğini akım dalgasından göster.',
      'Şönt ve gerilim sinyalini uygun kaydırma devresiyle Arduino’ya verip P, S ve PF’yi hesaplayan bir güç ölçer yaz.',
    ],
  };
}
{
  const yi = (2.46 / 5) * 1023;
  const up = (yi - 410) / 0.5;
  const dn = 410 / 0.5;
  const lo = 350 / 0.5;
  const ri = (yi - 350) / 0.5;
  const kd = 1 + up / dn + 1 + lo / ri;
  const g = 1 - exp(-0.1 / 0.5);
  LABS['Histerezisli aç-kapa denetim (Arduino + RC tesis)'] = {
    errors: [
      'ALT ve UST değerleri yer değiştirir → D8 her örnekte durum değiştirir, y 410 çevresinde kalır, LED sürekli titrer → ALT = 350, UST = 410 olmalı.',
      'Eşikler volt sanılıp 1,7 ve 2,0 yazılır → int’e çevrilince 1 ve 2 olur, y sıfıra yakın kalır → eşikler 0–1023 ADC birimindedir (V·1023/5).',
      'ÜST, y_∞’nin (≈ 503) üstüne konur → ısıtıcı hiç kapanmaz, salınım başlamaz → R ve R_y’den y_∞’yi hesaplayıp eşikleri altında seç.',
      'Periyot ilk açılıştan ölçülür → kondansatör 0 V’tan dolduğu için ilk süre uzundur → 3 s bekleyip art arda on periyodun ortalamasını al.',
    ],
    answers: [
      `Sürekli model eşik aşılınca anahtarın hemen döndüğünü sayar. Gerçekte d kadar geç fark edilir ve y bu sürede eşiği geçer, geri dönmesi de zaman alır: üst eşikte toplam (1 + ${f(up, 0)}/${f(dn, 0)})·d, alt eşikte (1 + ${f(lo, 0)}/${f(ri, 0)})·d, birlikte ≈ ${f(kd, 1)}·d. Ortalama gecikme 5 ms ile T ≈ ${f(330 + kd * 5, 0)} ms, en kötü 10 ms ile ≈ ${f(330 + kd * 10, 0)} ms olur; ölçülen 374 ms bu aralığın üst ucundadır (tam sayılı eşikler ve döngü süresi gecikmeyi büyütür).`,
      `Isıtıcı kapandıktan sonra y, ölü zaman L boyunca yükselmeyi sürdürür; açıldıktan sonra da düşmeyi sürdürür. L = 100 ms olsaydı üstte (503 − 410)·(1 − e^(−L/τ)) ≈ ${f((yi - 410) * g, 0)}, altta 350·(1 − e^(−L/τ)) ≈ ${f(350 * g, 0)} birim taşma eklenir, 60 birimlik bant ≈ ${f(60 + (yi - 410 + 350) * g, 0)} birime açılırdı. Bandı daraltmak bunu düzeltmez; tahminli (erken) kapatma ya da PI gerekir.`,
      'Aynı ortalama sıcaklık için ortalama güç, dolayısıyla enerji hemen hemen aynıdır. PI + PWM kalıcı hatayı sıfırlar ve salınımı yok eder ama saniyede yüzlerce anahtarlama ister; bunu yalnız MOSFET ya da SSR kaldırır. Aç-kapa denetim ucuzdur, modele gerek duymaz ve röleyle çalışır; bedeli bandın genişliği kadar salınımdır.',
      'Bant daralınca anahtarlama sıklaşır: röle kontağı ömrünü (yüz bin düzeyinde açma) çabuk doldurur, kompresör basınç dengelenmeden yeniden kalkışa zorlanır, kombi verimsiz ateşleme çevrimine girer. Birkaç °C, sensör gürültüsünden büyük ama kullanıcının fark edeceğinden küçük bir uzlaşmadır.',
      'Sürekli kuramda frekans sonsuza gider. Tanımlayıcı fonksiyonda histerezissiz röle için −1/N(A) negatif gerçek eksen üzerindedir; birinci derece tesisin fazı −90°’yi geçmediği için bu eksenle yalnız ω → ∞’da kesişir. Gerçekte örnekleme gecikmesi (T_s) faz ekler, kesişme sonlu bir frekansa iner ve devre her bir-iki örnekte durum değiştirerek titreşir.',
    ],
    extend: [
      'D8’e LED yerine röle modülü ve 12 V’luk ampul bağla; anahtarlama sayısını sayıp bir günlük röle çevrimini hesapla.',
      'RC tesis yerine NTC ve TO-220 dirençli gerçek bir ısıtıcı kur; ısıl zaman sabitini ölçüp eşikleri yeniden seç.',
      'Bandı 20, 40, 60 ve 80 birim yapıp periyodu ölç; T–bant grafiğini sürekli modelin eğrisiyle karşılaştır.',
    ],
  };
}
{
  const K0 = (47 / 69) * (1023 / 255);
  const Kp = (47 / 69.025) * (1023 / 255);
  const ry = par(47e3, 1e6, 10e6);
  const Km = (ry / (ry + 22e3 + 25)) * (1023 / 255);
  const slope = (547 / 0.33) * exp(-1);
  LABS['Birinci derece tesis tanılama: K ve τ'] = {
    errors: [
      'τ, basamaktan değil kartın açılışından itibaren ölçülür → 330 ms yerine 1,3 s bulunur → basamak t = 1 s’de verilir; bu anı çıkar.',
      'Kayıt 1 s sonra kesilir → y_∞ düşük okunur, hem K hem τ küçük çıkar → en az 5τ ≈ 1,7 s, tercihen 3 s bekle.',
      'K, volt/PWM olarak yazılıp ADC birimli modelle karşılaştırılır → 2,7 yerine 0,013 bulunur → iki tarafta da ADC/PWM birimini kullan.',
      'Kondansatör ters takılır ya da R_y’ye değil D9’a bağlanır → A0’da üstel eğri yerine kare dalga görülür → 22 µF’ı A0 düğümü ile GND arasına, (+) ucu A0’a gelecek biçimde tak.',
    ],
    answers: [
      `Hayır. Pinin 25 Ω’u bölücüye seri girer ve K’yi ${f(K0, 3)}’ten ${f(Kp, 3)}’ye, yani yalnız %${f((1 - Kp / K0) * 100, 2)} düşürür; ortalamayla modellenen PWM sürekli hal kazancını değiştirmez. Farkı ölçü aletleri açıklar: osiloskobun 1 MΩ’u ile multimetrenin 10 MΩ’u R_y’ye paraleldir, R_y ≈ ${f(ry / 1e3, 1)} kΩ olur ve K ≈ ${f(Km, 2)} çıkar; ölçülen 2,685 ile uyuşur.`,
      `Sonuç tek bir örneğe bağlıdır: t = τ’da eğrinin eğimi y_∞/(τ·e) ≈ ${f(slope, 0)} birim/s’dir, 5 LSB’lik gürültü τ’yu ≈ ${f((5 / slope) * 1e3, 0)} ms kaydırır; y_∞’deki hata da eşiği oynatır. ln(1 − y/y_∞) doğrusunda onlarca örnek birlikte kullanılır, rastgele hatalar ortalanır. Logaritma son değere yakın gürültüyü büyüttüğü için uydurma y’nin %10–%80’lik bölümünde yapılır.`,
      `T_i = τ seçilince PI’nin sıfırı tesisin kutbunu götürür, açık çevrim K·K_p/(τs) kalır; kapalı çevrim zaman sabiti τ_c = τ/(K·K_p)’dir. 0,1 s için K_p = 0,33/(2,733·0,1) ≈ ${f(0.33 / (K0 * 0.1), 2)}, K_i = K_p/T_i ≈ ${f(1 / (K0 * 0.1), 1)} s⁻¹ olur.`,
      `Ölü zamanda y, basamaktan sonra 50 ms boyunca hiç kıpırdamaz, sonra üstel yükselir; birinci derece eğride ise yükseliş hemen ve en dik eğimle başlar. Ziegler–Nichols’ta büküm noktasındaki teğetten gecikme L ve τ okunur; PI için K_p = 0,9·τ/(K·L) ≈ ${f((0.9 * 0.33) / (K0 * 0.05), 1)}, T_i = 3,3·L ≈ ${f(0.05 * 3.33, 2)} s verir. Bu ayar hızlı ama salınımlıdır, başlangıç noktası sayılır.`,
      '%63,2’ye ulaşılan an iki örnek arasında kaldığından belirsizlik 200 ms’ye varır: τ’nun yarısından fazlası. Örnekler arasında üstel ara değer bulma ya da logaritmik doğru, gürültü azsa hatayı epeyce düşürür; yine de kural τ/T_s ≥ 10, yani T_s ≤ 33 ms’dir.',
    ],
    extend: [
      'Osiloskop ve multimetreyi sökerek ölçümü yinele; K’nın kurama yaklaştığını göster ve yükleme hatasını hesapla.',
      'Kaydedilen t, y verisinden ln(1 − y/y_∞) doğrusunu Arduino’da en küçük karelerle uydurup τ’yu seri monitöre yazdır.',
      'A0’dan önce ikinci bir RC (10 kΩ, 10 µF) ekle; cevabın S biçimini alışını ve birinci derece modelin artık uymadığını göster.',
    ],
  };
}

// ====================================================================== Sayısal ve gömülü sistemler (2)
{
  LABS['1 bitlik tam toplayıcı (74HC86/08/32)'] = {
    errors: [
      'Aşağı çekme dirençlerinden biri takılmaz → anahtar açıkken CMOS girişi boşta kalır, LED’ler kararsız yanar → A, B ve Cᵢ hatlarının üçünde de 10 kΩ olmalı.',
      'İkinci VE kapısına P yerine A bağlanır → 101 birleşiminde sonuç doğru görünür ama 011’de C_o yanmaz → Cᵢ ile çarpılan sinyal A ⊕ B’dir.',
      '74HC86 yerine 74HC32 takılır (bacak düzenleri aynıdır) → 011, 101, 110 birleşimlerinde S yanlış 1 olur → entegrenin üstündeki yazıyı oku.',
      'LED’ler dirençsiz bağlanır → çıkış akımı aşılır, V_OH düşer ve bir sonraki kapı yanlış okur → her LED’e 330 Ω seri koy.',
    ],
    answers: [
      'C_o, 011, 101, 110 ve 111’de 1’dir. Haritada bu dört hücre 111’i ortak kullanan üç ikili grup oluşturur: C_o = A·B + B·Cᵢ + A·Cᵢ. Üç girişten en az ikisi 1 iken 1 olduğu için çoğunluk fonksiyonudur; A·B + Cᵢ·(A ⊕ B) ile aynı tabloyu verir ama S için zaten üretilen XOR’u kullanmaz.',
      '0. bitte 1 + 1 eldeyi üretir (VE, VEYA), 1. ve 2. bitler P = 1 olduğundan yayar (her birinde VE, VEYA): elde 3. bite varana kadar 6 kapıdan geçer, sonra S₃’ün XOR’u eklenir. Sonuç 0111 + 0001 = 1000; en son oturan bit de S₃’tür.',
      'Her XOR dört NAND ister: N₁ = (AB)′, N₂ = (A·N₁)′, N₃ = (B·N₁)′, P = (N₂·N₃)′. İkinci XOR aynı biçimde kurulur; C_o = (N₁·N₅)′ için, N₅ = (P·Cᵢ)′ zaten vardır. Toplam 4 + 4 + 1 = 9 kapı, yani üç adet 74HC00 (3 kapı boşta) gerekir.',
      'İki tümleyende −B = B̅ + 1’dir. XOR kapısı denetim girişi M = 1 iken B’yi evirir, M = 0 iken olduğu gibi geçirir; en düşük bitin eldesine de M verilince eksik 1 eklenir: A + B̅ + 1 = A − B. Aynı toplayıcı tek denetim biti ile hem toplar hem çıkarır.',
      'Taşma, işaret bitine giren elde ile ondan çıkan elde farklıysa olur: V = C_n ⊕ C_(n−1). Örneğin 4 bitte 0111 + 0001: işaret bitine 1 girer, 0 çıkar, V = 1; gerçekten 7 + 1, −8 olarak okunur. Tek bir XOR kapısı yeter.',
    ],
    extend: [
      'Aynı üç entegrenin boşta kalan kapılarıyla ikinci biti ekle; 2 bitlik toplayıcıyı DIP anahtarlarla dene.',
      'B girişine XOR ile M denetimi ekleyip toplayıcı/çıkarıcı yap; 0 − 1 işleminde eldenin anlamını yorumla.',
      'A, B, Cᵢ’yi Arduino’dan sürüp sekiz birleşimi kendiliğinden uygula, S ve C_o’yu okuyup hata sayısını seri monitöre yazdır.',
    ],
  };
}
{
  LABS['4 bitlik Johnson sayıcı (74HC164)'] = {
    errors: [
      '74HC164’ün CLR̅ ucu boşta ya da toprakta kalır → bütün LED’ler sönük kalır → CLR̅’yi 5 V’a bağla.',
      'A ve B veri girişlerinden biri boşta bırakılır → giriş VE kapısının sonucu belirsizleşir, dizi rastgele bozulur → ikisini de 74HC04 çıkışına bağla.',
      'Q_D yerine Q_C evrilip geri beslenir → dizi 8 yerine 6 durumda tekrarlar → yazmacın dördüncü çıkışını (Q_D) kullan.',
      'Q_D ile LED arasındaki direnç unutulur → Q_D’nin 1 düzeyi LED gerilimine çöker, evirici bunu 0 sanabilir ve sayma durur → 330 Ω’u seri bağla.',
    ],
    answers: [
      'Giriş hep Q̅_D olduğundan geçersiz durumlar kendi aralarında döner: 0100 → 1010 → 1101 → 0110 → 1011 → 0101 → 0010 → 1001 → 0100; sayıcı kendiliğinden doğru diziye giremez. 74HC164’ün iki veri girişi içeride VE’lenir: A = Q̅_D bırakılıp B = (Q̅_A·Q_C)′ yapılırsa geçerli dizi değişmez, bütün geçersiz durumlar ise en çok 5 saat darbesinde 0011 ya da 0001’e düşer.',
      '0000: Q̅_A·Q̅_D; 1000: Q_A·Q̅_B; 1100: Q_B·Q̅_C; 1110: Q_C·Q̅_D; 1111: Q_A·Q_D; 0111: Q̅_A·Q_B; 0011: Q̅_B·Q_C; 0001: Q̅_C·Q_D. Her geçişte tek bit değiştiği için bu çıkışlarda sahte darbe oluşmaz.',
      '3 bit (6 durum) yeter: ardışık çıkışlar 360°/6 = 60° kaymalıdır. Q_A 0°, Q_C 120°, Q̅_B ise 60° + 180° = 240° verir; saat, istenen çıkış frekansının 6 katı seçilir.',
      'Dört flip-flop iki 74HC74 ister ve Q̅ çıkışı hazır olduğundan evirici gerekmez; buna karşılık bütün Q → D bağlantıları, saat, PRE̅ ve CLR̅ uçları elle çekilir. 74HC164 kaydırma bağlarını içeride taşır, tek 74HC04 kapısı eklenir; entegre sayısı yine ikidir ama kablo çok daha azdır ve 8 bite büyütmek bedavadır.',
      'n = 5 bitlik Johnson sayıcının 2n = 10 durumu vardır; içerideki on tane iki girişli kapı her durumu ayrı bir çıkışa (Q0–Q9) çözer. Bu yüzden CD4017’de her an yalnız bir çıkış 1’dir ve geçişlerde sahte darbe olmaz; elde çıkışı f_saat/10 verir.',
    ],
    extend: [
      'B girişini 74HC04 ve 74HC00 ile (Q̅_A·Q_C)′ yap ve açılışta rastgele durumdan başlatıp kendini düzelttiğini göster.',
      'Geri beslemeyi Q_H’den al; 16 durumlu Johnson dizisini sekiz LED’de izle.',
      'Q_A, Q_C ve evrilmiş Q_B’yi üç bitlik düzende osiloskop ve mantık analizöründe göster; 120°’lik üç fazı ölç.',
    ],
  };
}
{
  const lsb = 5000 / 1024;
  const tau = 250e3 * 14e-12;
  LABS['Arduino ADC: niceleme ve çözünürlük'] = {
    errors: [
      'mV hesabında (long) yazılmaz → n·5000 int’e sığmaz, 6’dan büyük kodlarda negatif ya da saçma mV görülür → çarpmadan önce long’a çevir.',
      '5 V’un tam 5,000 V olduğu varsayılır → bütün okumalar aynı oranda kayar → 5V pinini multimetreyle ölçüp LSB’yi o değerle hesapla.',
      '100 nF kondansatör A0 yerine 5 V hattına takılır → kod son basamakta oynar → kondansatör A0 ile GND arasında, pine yakın olmalı.',
      'analogReference(INTERNAL) seçilip girişe 5 V verilir → N hep 1023 kalır → 1,1 V referansta giriş 1,1 V’u aşmamalı.',
    ],
    answers: [
      'En çok 1 LSB. x = V/5 dersek round(1023x) − ⌊1024x⌋ farkının sınırı ½ − x’e bağlıdır: 2,5 V’un altında simülatörün kodu bazen 1 büyük (0,600 V’ta 123 ve 122), 2,5 V’un üstünde bazen 1 küçük (4,050 V’ta 828 ve 829) çıkar. Fark en sık aralığın iki ucunda görülür, 2,5 V çevresinde neredeyse hiç görülmez.',
      `Her 4 kat örnek 1 bit kazandırır; 16 = 4² okuma 2 bit ekler: 12 bit, LSB ≈ ${f(lsb / 4, 2)} mV. Koşul, girişte en az ≈ 1 LSB genlikli ve örnekten örneğe bağımsız gürültü olmasıdır; tamamen sessiz bir girişte 16 okuma da aynı kodu verir ve ortalama hiçbir şey kazandırmaz (gerekirse küçük bir titreşim sinyali eklenir).`,
      `250 Ω’da 20 mA = 5 V tam ölçektir; 1 LSB = ${f(lsb, 2)} mV/250 Ω ≈ ${f((lsb / 250) * 1e3, 1)} µA. 4–20 mA kullanılırsa ölçüm aralığına ≈ ${f((16 / 20) * 1024, 0)} kod düşer.`,
      `Orta konumda kaynak direnci 1 MΩ/4 = 250 kΩ olur; τ = 250 kΩ·14 pF ≈ ${f(tau * 1e6, 1)} µs. ½ LSB’ye oturmak için ln(2048) ≈ ${f(log(2048), 1)}τ ≈ ${f(tau * log(2048) * 1e6, 0)} µs gerekirken Uno yalnız ≈ 12 µs örnekler; kod bir önceki kanalın gerilimine doğru kayar. Çözüm op-amp izleyici ya da A0’daki 100 nF gibi yük deposu bir kondansatördür.`,
      `${f(lsb, 2)} mV/(10 mV/°C) ≈ ${f(lsb / 10, 2)} °C. İç 1,1 V referansla LSB ${f(1100 / 1024, 2)} mV’a, çözünürlük ≈ ${f(1100 / 1024 / 10, 2)} °C’ye iner ve 110 °C’ye kadar ölçülür. Daha iyisi için sinyali op-ampla yükseltmek, aşırı örneklemek ya da ADS1115 gibi 16 bitlik ADC kullanmak gerekir.`,
    ],
    extend: [
      'Aynı gerilimi ADS1115 ile de oku; Uno’nun 4,88 mV’luk basamaklarını 16 bitlik okumayla yan yana çizdir.',
      '16 okumayı toplayıp 4’e bölerek 12 bitlik kod üret; potansiyometreyi çok az çevirince ara değerlerin göründüğünü dene.',
      'Potansiyometre yerine LM35 bağla, INTERNAL referansla sıcaklığı 0,1 °C adımla yazdır.',
    ],
  };
}
{
  const T = 1 / 37;
  LABS['Kesme ile frekans ölçer (attachInterrupt)'] = {
    errors: [
      'Sinyal D2 yerine D4’e bağlanır → f hep 0 yazar → Uno’da dış kesme yalnız D2 (INT0) ve D3 (INT1) uçlarındadır.',
      'Jeneratör ±2,5 V’ta (kayma 0) bırakılır → pine negatif gerilim gelir, 1 kΩ olmasa pin zarar görürdü → genlik 2,5 V, kayma 2,5 V ile 0–5 V elde et.',
      'İlk satır sonuç sanılır → 37 yerine daha küçük bir sayı yazılır → ilk kapı kısmidir, ikinci satırdan başlayarak kaydet.',
      'Kapı kapi = millis() ile yenilenir → döngü gecikmesi her kapıda birikir, okuma arada bir 1 Hz büyük çıkar → kapi = kapi + 1000 kullan.',
    ],
    answers: [
      `Çözünürlük 1/T_g olduğundan ±0,01 Hz için T_g = 100 s gerekir. Periyot ölçülürse T = ${f(T * 1e3, 2)} ms, ±4 µs’lik hata bağıl olarak %${f((4e-6 / T) * 100, 3)}’tir: Δf = 37·4 µs/T ≈ ±${f((37 * 4e-6) / T, 4)} Hz. Tek periyotta (27 ms) hedef tutulur; 10 periyodun ortalaması hatayı on kat daha küçültür.`,
      'sayac ISR içinde, ana programın akışında görünmeyen bir anda değişir. volatile yoksa derleyici değişkeni bir yazmaçta tutabilir ya da döngüde yeniden okumayı gereksiz sayabilir; ana döngü hep eski değeri görür ve f = 0 ya da sabit yazar. volatile her erişimde RAM’den okumayı zorunlu kılar.',
      '8 bitlik işlemci long’u dört ayrı komutla okur. sayac 255’ten (0x000000FF) 256’ya (0x00000100) geçerken düşük bayt eski, ikinci bayt yeni okunursa 0x01FF = 511; tersi sırada 0 okunur. Gerçek değer 255 ya da 256 iken 256’lık sıçramalar görülür; kesmeleri kısa süre kapatmak okumayı bölünmez yapar.',
      'Kontak her basışta birkaç ms boyunca birçok kez kapanıp açılır; ISR bunların her birini sayar, tek basış 5–20 sayı üretir. Donanımda RC (10 kΩ, 100 nF) ve 74HC14 Schmitt evirici, yazılımda ISR içinde son kabul edilen kenardan 10–20 ms geçmediyse saymamak çözüm olur.',
      `Kenarlar arası süre ISR süresinden kısa olamaz: f_en çok ≈ 1/5 µs = ${f(1 / 5e-3, 0)} kHz. Bu sınırda işlemcinin tamamı kesmeye gider, millis() bile geri kalır; ana programa zaman bırakmak için ≈ 100 kHz güvenli üst sınır sayılır. Daha hızlısı için sinyal, donanımsal sayaç girişine (Timer1, D5) verilir.`,
    ],
    extend: [
      'Aynı koda pulseIn ya da micros() ile periyot ölçümü ekle; 5 Hz’in altında periyot, üstünde sayma yöntemini kendisi seçsin.',
      '555 kararsız osilatörünün çıkışını D2’ye bağla; ölçülen frekansı 1,44/((R_A + 2R_B)C) ile karşılaştır.',
      'Ölçümü TM1637 göstergede yazdır; kapı süresini bir butonla 0,1 s ve 1 s arasında değiştir.',
    ],
  };
}
{
  LABS['Karnaugh ile çoğunluk devresi (yalnız NAND)'] = {
    errors: [
      '74HC00’ın bir girişi boşta bırakılır → LED bazı birleşimlerde parmak yaklaşınca bile değişir → dördüncü kapı dahil bütün kullanılmayan girişleri toprağa bağla.',
      '74HC10’un kullanılan kapısında bir giriş boş kalır → çoğunluk yerine iki terimli sonuç çıkar ya da LED kararsızdır → üç girişe de (AB)′, (BC)′, (AC)′ gelmeli.',
      'Karnaugh haritasında 111 hücresi yalnız bir gruba yazılır → F’ye fazladan değişken girer (ör. A·B̅·C) → aynı hücre üç gruba da katılabilir.',
      'İkinci düzeyde NAND yerine VE kullanılır → çıkış tersine döner, 000’da LED yanar → son kapı 74HC10’dur.',
    ],
    answers: [
      '0’lar (000, 001, 010, 100) gruplanınca F = (A + B)·(B + C)·(A + C) bulunur. İki kez evirip De Morgan uygulanırsa F = ((A + B)′ + (B + C)′ + (A + C)′)′: üç tane iki girişli NOR (74HC02) ve bir üç girişli NOR (74HC27) ile kurulur.',
      'Beşten üçünü seçen her birleşim bir terimdir: C(5,3) = 10 terim, her biri üç değişkenli. Dört ve beş oyun 1 olduğu durumlar bu terimlerce zaten kapsanır.',
      `Üç kopyadan biri bozulsa da çıkış doğru kalır; modül güvenilirliği R = 0,95 ise sistem 3R² − 2R³ = ${f(3 * 0.95 ** 2 - 2 * 0.95 ** 3, 3)} olur. Oylayıcı tek kopyaysa onun arızası bütün sistemi düşürür (tek hata noktası); bu yüzden oylayıcı ya çok basit tutulur ya da o da üçlenip sonraki kata üç ayrı çıkış verilir. R 0,5’in altına inerse TMR zararlıdır.`,
      '(XYZ)′ = (((XY)′)′·Z)′: bir NAND, evirici olarak bağlanmış ikinci NAND ve üçüncü NAND. Toplam 3 + 3 = 6 kapı, iki adet 74HC00 eder. A–B ve B–C yolları 2 yerine 4 kapıdan geçer, gecikme iki katına çıkar; yollar eşit olmadığı için geçişte kısa süreli sahte darbe de görülebilir.',
      'Elde, üç bitin toplamı 2 ya da 3 olduğunda 1’dir; bu, “en az iki giriş 1” demektir. Tanımları aynı olduğu için doğruluk tabloları (00010111) ve en sade ifadeleri de aynıdır.',
    ],
    extend: [
      'Yalnız iki 74HC00 ile kur; mantık analizörüyle iki sürümün çıkışlarını yan yana karşılaştır.',
      'Oyları üç titreşim sensöründen (SW-420) al; en az ikisi algılayınca yanan yanlış alarma dayanıklı bir uyarı yap.',
      'Aynı fonksiyonu 74HC138 ve 74HC10/00 ile Σm(3, 5, 6, 7) olarak gerçekleştir.',
    ],
  };
}

// ====================================================================== Analog elektronik ve devre teorisi (3)
{
  const vo = (T) => {
    const rx = 100 * (1 + 0.00385 * T);
    return 5 * (rx / (100 + rx) - 0.5);
  };
  let e = [0, 0];
  for (let T = 0; T <= 100; T++) {
    const d = vo(T) - (vo(100) * T) / 100;
    if (d > e[0]) e = [d, T];
  }
  LABS['Wheatstone köprüsüyle PT100 ölçümü: düğüm analizi'] = {
    errors: [
      'I_g ampermetresi R_g olmadan doğrudan A–B arasına bağlanır → aletin 0,01 Ω’u iki düğümü birleştirir, V_A = V_B görünür ve köprü çıkışı kaybolur → R_g = 100 Ω seri kalmalı.',
      'I_g’nin eksi çıkması hata sanılır → denklem yeniden yazılır, zaman kaybedilir → akım B’den A’ya akıyor demektir; PT100 100 Ω’dan büyük olduğu için V_B > V_A’dır.',
      'Dengeleme sırasında R3 yerine R1 değiştirilir ama formül aynı bırakılır → R_x ters oranla bulunur → R1·R_x = R2·R3 bağıntısını değiştirdiğin kola göre yaz.',
      'PT100’ün değeri sıcaklık olarak girilir (ör. 50) → köprü aşırı dengesizleşir → Özellikler’de direnç değeri yazılır: 50 °C için 119,25 Ω.',
    ],
    answers: [
      `1/R_g terimleri düşer ve iki denklem birbirinden ayrılır: V_A = V_s·R2/(R1 + R2) = 2,5 V, V_B = V_s·R_x/(R3 + R_x) = ${f(5 * (119.25 / 219.25), 3)} V. Köprü çıkışı bu iki gerilim bölücünün farkıdır: V_B − V_A ≈ ${f(vo(50) * 1e3, 1)} mV.`,
      `R_x hem payda hem paydadadır: x = ΔR/R ile V = V_s·x/(2(2 + x)), yani ısındıkça duyarlık azalır. 0 ve 100 °C noktalarından geçen doğruya göre en büyük sapma ${f(e[1], 0)} °C’de ≈ ${f(e[0] * 1e3, 1)} mV’tur; bu, tam ölçeğin %${f((e[0] / vo(100)) * 100, 1)}’i, yani ≈ ${f((e[0] / vo(100)) * 100, 1)} °C’lik hata demektir. Sabit akımla beslemek ya da sonucu formülle düzeltmek sorunu giderir.`,
      `İki telin toplam 1 Ω’u R_x’e eklenir: 1/0,385 ≈ ${f(1 / 0.385, 1)} °C fazla okunur. Üç telli bağlantıda besleme ucu PT100’ün yanına taşınır; akım taşıyan iki tel köprünün komşu iki koluna birer tane düşer ve etkileri birbirini götürür, üçüncü telden (ölçü teli) akım geçmez.`,
      'Üç: V_A ve V_B’ye kaynağın çıkış düğümü V_K eklenir. Yeni denklem (V_K − 5)/10 + (V_K − V_A)/R1 + (V_K − V_B)/R3 = 0’dır; dengedeki R3 değeri yine değişmez, çünkü denge V_K’dan bağımsızdır.',
      `Güç I²·R_x’tir: bu devredeki ${f(5 / 219.25 * 1e3, 0)} mA’e yakın akımda ≈ 59 mW harcanır; havadaki küçük bir algılayıcıda bu birkaç dereceden fazla kendi kendine ısınma demektir ve okuma ortamdan yüksek çıkar. 1 mA’de güç yalnız ${f(1e-3 * 119.25, 2)} mW’a iner, hata ölçülemeyecek kadar küçülür.`,
    ],
    extend: [
      'Köprü çıkışını INA128 ile yükseltip Arduino’ya ver; karekök düzeltmesi olmadan ve düzeltmeyle sıcaklığı yazdır.',
      'R3’ü 100 Ω sabit + 50 Ω trimpot yap; elle dengeleyip dirençten sıcaklığı okuyan bir köprü termometresi kur.',
      'PT100 kollarına 0,5 Ω’luk hat dirençleri ekleyip iki telli ve üç telli bağlantıyı simülasyonda karşılaştır.',
    ],
  };
}
{
  const [ra, rb] = [0.49, 1.02];
  const v = (12.6 / ra + 12.4 / rb) / (1 / ra + 1 / rb + 1 / 22.01);
  const ic = 0.2 / (ra + rb);
  LABS['Paralel iki akü: çevre akımlarıyla akım paylaşımı'] = {
    errors: [
      'Akülerden biri ters bağlanır → iki kaynak seri toplanır, akım 25/1,5 ≈ 17 A’e fırlar, 2 W’lık dirençler yanar → iki (+) ucu aynı düğümde olmalı.',
      'I_B ampermetresi ters yönde takılır → yük bağlıyken eksi okunur ve “şarj oluyor” sanılır → iki ampermetrenin de + ucu aküye bakmalı.',
      'Hesapta yalnız 0,47 Ω ve 1 Ω kullanılır → sonuç birkaç mA farklı çıkar → kaynağın ve ampermetrenin 0,01’er Ω’unu ekle (R_a = 0,49, R_b = 1,02 Ω).',
      'Yük anahtarı açıkken I_L = 0 görülüp “akım yok” denir → oysa aküler arasında 132 mA dolaşır → I_A ve I_B’yi de oku.',
    ],
    answers: [
      `Tek bilinmeyen V: (V − 12,6)/R_a + (V − 12,4)/R_b + V/R_L = 0 → V ≈ ${f(v, 3)} V. Kol akımları I_A = (12,6 − V)/R_a ≈ ${f(((12.6 - v) / ra) * 1e3, 0)} mA, I_B ≈ ${f(((12.4 - v) / rb) * 1e3, 0)} mA. Düğüm yöntemi bir, çevre yöntemi iki denklem ister; kol sayısı arttıkça bu paralel yapıda fark büyür.`,
      `P = I²·(R_a + R_b) = ${f(ic, 4)}²·${f(ra + rb)} ≈ ${f(ic * ic * (ra + rb) * 1e3, 0)} mW. Küçük görünür ama Akü A sürekli ${f(ic * 1e3, 0)} mA verir: bir günde ≈ ${f(ic * 24, 1)} Ah boşalır. Bu akım, iki akünün açık devre gerilimi eşitlenene kadar yük olmadan da sürer.`,
      'Farklı iç direnç akımın eşit bölünmemesine yol açar: burada A yükün %91’ini taşır, erken yaşlanır ve iki akü giderek ayrışır. Farklı şarj durumu bağlanma anında büyük dengeleme akımı, farklı tip ise farklı şarj gerilimi demektir; biri aşırı, öteki eksik dolar.',
      `Dolaşım akımı (12,6 − 11,5)/${f(ra + rb)} ≈ ${f(1.1 / (ra + rb), 2)} A olurdu. Gerçek akülerde iç direnç miliohm düzeyindedir, örneğin toplam 20 mΩ’da ilk akım ${f(1.1 / 0.02, 0)} A’e çıkar; akımı yalnız iç dirençler, kablo ve boş akünün geriliminin hızla yükselmesi sınırlar. Bu yüzden önce gerilimler eşitlenir, araya sigorta ya da ideal diyot konur.`,
      'Yalnız işaretler değişir: ters seçilen göz akımı eksi çıkar, kol akımlarının büyüklüğü ve gerçek yönü aynı kalır. Eksi sonuç hata değil, akımın seçilen okun tersine aktığı bilgisidir.',
    ],
    extend: [
      'Her akünün (+) koluna 1N5819 ekle; dolaşım akımının kesildiğini ve yük akımının nasıl paylaşıldığını ölç.',
      'Yükü 22 Ω’dan 5 Ω’a indir; I_B’nin payının büyüdüğünü ve hangi R_L’de I_B = 0 olduğunu (≈ 30 Ω) bul.',
      'Akülerin yerine iki güneş paneli modeli koy; gölgelenen panelin diğerinden akım çekip çekmediğini diyotlu ve diyotsuz incele.',
    ],
  };
}
{
  const off = (r1, r2, r3) => 5 / r2 / (1 / r1 + 1 / r2 + 1 / r3);
  const gain = (r1, r2, r3) => 1 / r1 / (1 / r1 + 1 / r2 + 1 / r3);
  let eo = 0;
  let eg = 0;
  for (let m = 0; m < 8; m++) {
    const s = [0, 1, 2].map((k) => ((m >> k) & 1 ? 1.01 : 0.99));
    eo = Math.max(eo, abs(off(20 * s[0], 10 * s[1], 20 * s[2]) - 2.5));
    eg = Math.max(eg, abs(gain(20 * s[0], 10 * s[1], 20 * s[2]) - 0.25) * 10);
  }
  const lsb = 5 / 1024;
  LABS['Süperpozisyonla ADC seviye kaydırıcı (±10 V → 0–5 V)'] = {
    errors: [
      'V_ref’i söndürmek için kaynak devreden sökülür → R2 kolu açık kalır, giriş katkısı 0,25 yerine 0,5 ölçülür → kaynağı sökme, gerilimini 0 V yap (kısa devre gibi davranır).',
      'R1 ile R2 yer değiştirir → kazanç 0,5, kayma 1,25 V olur ve V_N −3,75 V’a kadar iner → 10 kΩ, 5 V referansa giden koldur.',
      'Jeneratör genliği tepe yerine tepe-tepe sanılıp 20 V girilir → V_N 0–5 V dışına taşar → ±10 V için genlik 10 V (tepe) olmalı.',
      'V_N ile Arduino bağlanınca iki devrenin GND’si birleştirilmez → okuma rastgele oynar → tek ortak toprak kullan.',
    ],
    answers: [
      `V_N = 0,2483·V_in + 2,489 V olduğundan aralık ${f(2.489 - 0.2483 * 12)} V ile ${f(2.489 + 0.2483 * 12)} V olur; ADC iki uçta da aşılır. A0’a seri 1–10 kΩ ve biri GND’ye, biri 5 V’a iki Schottky diyot konursa pin −0,3…5,3 V arasında tutulur; doğru çözüm ise kazancı 5/24’e düşürecek dirençleri yeniden seçmektir.`,
      `Kaynaklar söndürülünce R_th = 20 kΩ ∥ 10 kΩ ∥ 20 kΩ = ${f(par(20, 10, 20), 1)} kΩ’dur; istenen 10 kΩ sınırının altındadır. Örnekleme kondansatörünün zaman sabiti 5 kΩ·14 pF ≈ ${f(5e3 * 14e-12 * 1e9, 0)} ns, örnekleme süresinin (≈ 12 µs) yanında önemsizdir.`,
      `Sekiz köşe birleşimi denenirse kayma 2,5 V’tan en çok ${f(eo * 1e3, 1)} mV (≈ ${f(eo / lsb, 1)} LSB), kazanç hatası ±10 V uçlarında ${f(eg * 1e3, 1)} mV (≈ ${f(eg / lsb, 1)} LSB) olur. Bunlar sabit hatalardır; iki bilinen gerilimle yapılan kalibrasyon ikisini de siler.`,
      'Bağımlı kaynağın değeri devredeki bir gerilim ya da akıma bağlıdır; kendi başına bir “neden” değil, elemanlar gibi devre denkleminin parçasıdır. Söndürülürse denklem değişir. Her adımda yalnız bağımsız kaynaklar söndürülür, bağımlı kaynak o adımdaki denetim değişkenine göre çalışır.',
      'Giriş direnci çok büyük olur, sensör yüklenmez; çıkış direnci küçük olduğundan ADC’nin yükü önemsizleşir. Kazanç ve kayma ayrı dirençlerle bağımsız ayarlanır, geri besleme kondansatörüyle örtüşme önleyici süzgeç eklenir, fark yükselteci ortak mod gürültüsünü de bastırır. Bedeli besleme, ofset ve doyum sınırıdır.',
    ],
    extend: [
      'V_N’yi Arduino A0’a bağla; V_in = 4·(V_N − 2,5) hesaplayıp jeneratörün tepe değerlerini seri monitörde doğrula.',
      'Kazancı 1/5 olacak biçimde dirençleri yeniden tasarla (±12,5 V → 0–5 V) ve iki ucu ölç.',
      'V_N’ye 100 nF ekleyip 5 kΩ ile f_c ≈ 318 Hz’lik süzgeç kur; 100 Hz ve 1 kHz’de genliği karşılaştır.',
    ],
  };
}
{
  const vl = (r) => (8.1633 * r) / (31.973e3 + r);
  const va = vl(100e3);
  const vb = vl(110e3);
  const est = (a, b) => (b - a) / (a / 100e3 - b / 110e3);
  LABS['Bölücü çıkışında yükleme hatası: Thevenin ile iki yük yöntemi'] = {
    errors: [
      'Bir anahtar kapalı unutulur → sonraki yük onunla paralel ölçülür, gerilim beklenenden düşük çıkar → her ölçümde yalnız bir anahtar kapalı olsun.',
      'V_th olarak voltmetrenin gösterdiği 8,137 V alınır → R_th hesabında küçük ama sistemli bir kayma oluşur → 8,163 V’u voltmetrenin 10 MΩ’unu hesaba katarak bul.',
      'Yükleme hatası V_L’ye bölünerek hesaplanır → 10 kΩ’da %76 yerine %320 çıkar → fark V_th’ye oranlanır.',
      'Bölücü, LED ya da röle beslemek için kullanılır → çıkış birkaç volta çöker → bölücü yalnız yüksek dirençli girişlere sinyal verir; güç için regülatör kullan.',
    ],
    answers: [
      'Pil kısa devre edilirse akım iç direnci kadar sınırlanır: onlarca amper geçer, pil ısınır, gaz çıkarabilir ve ölçüm sürerken iç direnci değişir. İki makul yükte ölçüm güvenlidir ve gerçek çalışma bölgesini temsil eder. Güneş panelinde kısa devre zararsızdır ama I–V eğrisi doğrusal olmadığından tek bir R_th yoktur; kullanılacağı akımın çevresinde iki yükle ölçülür.',
      'İzleyicinin giriş akımı nA–pA düzeyindedir: bölücü yüksüz çalışır ve V_th’yi verir. Yük akımını op-amp sağlar; geri besleme çıkış direncini mΩ’lara indirdiği için R_th/(R_th + R_L) çarpanındaki R_th pratikte sıfır olur.',
      `R_th = 4,7 kΩ ∥ 10 kΩ ≈ ${f(par(4.7, 10), 1)} kΩ’a iner; 10 kΩ’luk yükte hata %76’dan %${f((par(4.7, 10) / (par(4.7, 10) + 10)) * 100, 0)}’e düşer. Buna karşılık bölücü ${f(12 / 147 * 1e3, 0)} µA yerine ${f(12 / 14.7 * 1e3, 0)} µA çeker (on kat). Pilli cihazda akım, ölçümde hata önemlidir; kural bölücü akımını yük akımının en az 10 katı seçmektir.`,
      `Formül iki farkın oranıdır: R_b ≈ R_a ise V_a − V_b da V_b/R_b − V_a/R_a da küçülür, okuma hataları sonuca büyüyerek geçer. Örneğin 100 kΩ ve 110 kΩ ile gerilimler ${f(va)} V ve ${f(vb)} V’tur; V_b yalnız %0,5 yüksek okunursa R_th 32 kΩ yerine ≈ ${f(est(va, vb * 1.005) / 1e3, 0)} kΩ çıkar. Yükler R_th’nin altında ve üstünde, en az 3–10 kat aralıklı seçilir.`,
      `Voltmetreyi bilinen büyük bir dirençle seri bağla: 12 V’a 10 MΩ üzerinden bağlı alet 6 V okursa iç direnci 10 MΩ’dur (R_v = R·V/(V_s − V)). Bu devrede de açık devre okuması kullanılabilir: R_v = R_th·V/(V_th − V) = 32 kΩ·8,137/${f(8.1633 - 8.137, 3)} ≈ ${f((31.973e3 * 8.137) / (8.16327 - 8.13724) / 1e6, 0)} MΩ; ama küçük farka dayandığı için duyarlığı düşüktür.`,
    ],
    extend: [
      'Çıkışa MCP6002 gerilim izleyici ekle; üç anahtarı sırayla kapatıp V_çıkış’ın artık değişmediğini göster.',
      'Güneş paneli parçasını iki farklı dirençle yükleyip çalışma bölgesindeki eşdeğer iç direncini bul.',
      'Beş farklı yükle ölç ve 1/V_L’yi 1/R_L’ye karşı çiz; doğrunun eğim ve kesiminden V_th ile R_th’yi en küçük karelerle çıkar.',
    ],
  };
}
{
  const V0 = 11.88;
  const tau = 47e-6 * par(100e3, 10e6);
  const t = (vt) => tau * log(V0 / vt);
  const v0m = (12 * 1e6) / 1.001e6;
  const c15 = 15 / (1e6 * log(v0m / 2.1));
  const vov = sqrt((2 * 0.0189) / 0.3);
  const leak = (R, V, C) => (R * C * log((V + 1e-6 * R) / (2.1 + 1e-6 * R))) / (R * C * log(V / 2.1));
  LABS['Araç tavan lambası gecikmesi: RC deşarjı ve MOSFET eşiği'] = {
    errors: [
      'Anahtarın “kapalı” olması kapının kapalı olması sanılır → gecikme beklenirken lamba hep yanar → anahtar kapalı = kapı açık; süreyi anahtarı açınca başlat.',
      'R_d takılmaz → kapı yalnız voltmetrenin 10 MΩ’u üzerinden boşalır, lamba dakikalarca sönmez → kapı ile GND arasına 100 kΩ ekle.',
      'Kondansatör ters takılır → 11,9 V ters gerilimde bozulur → 47 µF’ın (+) ucu kapı düğümünde olmalı.',
      'R_LED unutulur → 2N7000 tam iletimdeyken LED akımı yüzlerce mA’e çıkar, LED yanar → 470 Ω seri direnci bağla.',
    ],
    answers: [
      `C = t/(R_d·ln(V₀/V_th)) = 15/(10⁶·ln(${f(v0m)}/2,1)) ≈ ${f(c15 * 1e6, 1)} µF. Standart 10 µF ile süre ≈ ${f((15 * 10e-6) / c15, 0)} s olur; R_d’yi 820 kΩ yapmak ≈ ${f((15 * 10e-6 * 0.82) / c15, 1)} s verir.`,
      `t = τ·ln(V₀/V_th): V_th = 1 V’ta ${f(t(1), 1)} s, 3 V’ta ${f(t(3), 1)} s; yani 8,1 s çevresinde −%${f((1 - t(3) / t(2.1)) * 100, 0)}/+%${f((t(1) / t(2.1) - 1) * 100, 0)}. Eşiği transistör yerine LM393’lü ve bölücüyle V_s’nin sabit bir oranına bağlı karşılaştırıcı ya da 555 tek atımlı belirlerse süre yalnız R ve C’ye bağlı kalır.`,
      `Kapı gerilimi eşiğe yaklaşınca MOSFET doymaya girer ve akımı kendisi sınırlar: I_D = (k/2)(v_C − V_th)². 18,9 mA için yalnız V_ov ≈ ${f(vov, 2)} V yeter; v_C ${f(2.1 + vov)} V’tan 2,1 V’a inene kadar geçen τ·ln(${f(2.1 + vov)}/2,1) ≈ ${f(tau * log((2.1 + vov) / 2.1), 1)} s boyunca LED kare yasasıyla solar.`,
      `Kaçak, R_d’nin çektiği akıma eklenir: t = τ·ln[(V₀ + I_k·R_d)/(V_th + I_k·R_d)]. R_d = 100 kΩ’da I_k·R_d = 0,1 V’tur ve süre yalnız %${f((1 - leak(100e3, V0, 47e-6)) * 100, 0)} kısalır; 1 MΩ’luk tasarımda 1 V’a çıkar ve süre %${f((1 - leak(1e6, v0m, 1e-5)) * 100, 0)} kısalır. Uzun gecikmede düşük kaçaklı (film ya da tantal) kondansatör seçilir.`,
      'BJT tabana sürekli akım ister: 19 mA için β = 100’de ≈ 0,19 mA, R_d’nin çektiğinden fazladır; kondansatör çok daha hızlı boşalır ve baz–emetör diyotu gerilimi 0,7 V’a kenetler. Tabana büyük seri direnç (ya da Darlington) gerekir; o zaman süreyi R_d değil taban direnci ve β belirler.',
    ],
    extend: [
      'R_d’yi 1 MΩ potansiyometre + 47 kΩ yap; 5–60 s arasında ayarlanabilen gecikme elde edip ölç.',
      'Aynı işi NE555 tek atımlı devresiyle kur; V_th’yi Özellikler’den değiştirerek hangi devrenin süresinin sabit kaldığını göster.',
      'Çıkışa 12 V’luk ampul ve IRLZ44N koy; ampulün yavaş sönmesi sırasında MOSFET’te harcanan gücü ölç.',
    ],
  };
}
{
  const I0 = 0.599;
  const E = 0.5 * 2 * I0 * I0;
  const iz = 24.8 / 20;
  const t63 = 0.1 * log((I0 + iz) / (I0 / Math.E + iz));
  const t0 = 0.1 * log((I0 + iz) / iz);
  const id = 0.8 / 67;
  let er = 0;
  for (let k = 0; k < 40000; k++) {
    const i = (I0 + id) * exp((-k * 1e-5 * 67) / 2) - id;
    if (i > 0) er += i * i * 47 * 1e-5;
  }
  LABS['Solenoit sürücü: RL akım yükselişi ve serbest geçiş diyotu'] = {
    errors: [
      'Diyot ters takılır → anahtar kapanınca kaynak diyot üzerinden kısa devre olur → katot +12 V tarafına (bobinin üst ucu) bakmalı.',
      'Bobin tam dolmadan anahtar açılır → I₀ 0,6 A’den küçük olur, söndürme süreleri kurama uymaz → en az 5τ ≈ 0,5 s bekle.',
      '“R_f köprüsü” anahtarının anlamı karıştırılır → iki söndürme eğrisi yer değiştirir → köprü kapalı = yalnız diyot (yavaş), açık = diyot + 47 Ω (hızlı).',
      'Tepe gerilimi 50 ms/bölmede aranır → dar tepe görünmez → zaman tabanını 5–10 ms/bölmeye alıp tekrar ölç.',
    ],
    answers: [
      `Akımın yolu kalmaz ama bobin onu sürdürmek ister: V = L·di/dt, 0,6 A’in 1 µs’de kesilmesi kuramsal olarak 1,2 MV demektir. Mekanik anahtarda ark oluşur. Transistörde gerilim delinme değerine kadar yükselir ve ½·L·I² ≈ ${f(E, 2)} J’lük enerjinin tamamı küçücük bir silisyum bölgesinde ısıya döner; her açma-kapama eklemi biraz daha bozar.`,
      `Akım sıfıra inene kadar gerilim ≈ 24,8 V’ta sabit kalır: %36,8’e iniş ≈ ${f(t63 * 1e3, 0)} ms, tam sıfıra iniş ≈ ${f(t0 * 1e3, 0)} ms sürer. Tepe gerilimi −24,8 V, anahtarın dayanacağı gerilim 36,8 V’tur. 47 Ω’a göre (28,9 ms, −29 V) hem daha hızlı hem daha az zorlayıcıdır, çünkü akım azaldıkça gerilim düşmez.`,
      'Bobin akımı yavaş sönerse kontak yavaş ayrılır, ark uzun sürer ve kontak erken aşınır; vana ve frende de gecikme olur. Yakıt enjektörü, ABS valfi, nokta vuruşlu yazıcı ve hızlı röle kartlarında R_f, zener ya da TVS kullanılır; ev tipi röle modüllerinde yalnız diyot yeterlidir.',
      `τ = L/R’nin yarıya inmesi için toplam direnç 40 Ω olmalı: 20 Ω seri eklenir. Aynı 0,6 A için besleme 0,6·40 = 24 V’a çıkar; seri dirençte ≈ ${f(0.6 * 0.6 * 20, 1)} W boşa harcanır. Adım motorlarında bu kaybı önlemek için kıyıcılı (sabit akımlı) sürücü kullanılır.`,
      `½·2·${f(I0, 3)}² ≈ ${f(E, 2)} J. Söndürme sırasında bobinin 20 Ω’unda, diyotta ve R_f’de ısıya döner; R_f devredeyken yaklaşık %${f((er / E) * 100, 0)}’si 47 Ω’da harcanır. Saniyede 10 kez çalışan bir valfte bu, dirençte ≈ ${f(er * 10, 1)} W demektir; 5 W’lık seçim bu yüzdendir.`,
    ],
    extend: [
      'R_f yerine 24 V zener koyup tepe gerilimini ve söndürme süresini hesapla karşılaştır.',
      'Mekanik anahtar yerine IRLZ44N ve jeneratörden 2 Hz kare dalga kullan; bobin akımının her periyotta nasıl dolup boşaldığını kaydet.',
      'Bobine PWM uygula (0,6 A çekme, sonra 0,3 A tutma); tutma akımında harcanan gücün dörtte bire indiğini göster.',
    ],
  };
}
{
  const L = 10;
  const C = 22e-6;
  const a = 56 / 20;
  LABS['Sönümlü salınımdan bobin ölçümü: L ve sargı direnci'] = {
    errors: [
      'Tepeler 0 V’tan ölçülür → oranlar 1’e yakın çıkar, Δ ve R çok küçük bulunur → yükseklikleri son değer olan 5 V’tan itibaren al.',
      'Yarım periyot (tepe–dip) arası T_d sanılır → L dörtte bir çıkar → ardışık iki tepe arasındaki süreyi kullan.',
      'Anahtar kapatılıp hemen yeniden açılır → eski salınım yenisine karışır, tepeler düzensizleşir → salınımın bitmesi için ≈ 2 s bekle.',
      '22 µF elektrolitik takılır → kaçak akımı ek kayıp ekler, toleransı ±%20’dir → film kondansatör kullan.',
    ],
    answers: [
      `L = 1/(ω₀²·C) olduğundan C’deki bağıl hata aynen, ters işaretle L’ye geçer: +%5 → L −%5 (≈ ${f(10 / 1.05, 1)} H). Periyot hatası iki katı ağırlıklıdır: ΔL/L ≈ −ΔC/C + 2·ΔT/T. R = 2αL de C hatasını aynı oranda taşır; C’yi önce RC yöntemiyle ölçmek en etkili iyileştirmedir.`,
      'α, bütün kayıpların toplamını ölçer. Demir çekirdekte histerezis ve girdap akımı, sargıda deri ve yakınlık etkisi, kondansatörde dielektrik kaybı enerjiyi tüketir ve seri bir direnç gibi görünür; ohmmetre ise yalnız telin DC direncini görür. Fark frekansla ve genlikle büyür.',
      `Q = 100’de Δ = π/100 ≈ ${f(PI / 100, 3)}: ardışık tepeler yalnız %3 farklıdır, okuma hatası içinde kaybolur. Aralarında n periyot olan iki tepe alınıp Δ = ln(x₁/x_(n+1))/n hesaplanır; n = 30’da oran ${f(exp((-30 * PI) / 100), 2)} olur ve rahatça okunur. En iyisi ln(tepe)–zaman doğrusunun eğimidir.`,
      `Salınım e^(−αt) ile söner; 1/α ≈ ${f(1 / a, 2)} s’dir ve %1’in altına inmesi ≈ ${f(4.6 / a, 1)} s sürer. Kare dalganın yarı periyodu bundan kısaysa yeni basamak kalan salınımın üstüne biner, tepe yükseklikleri başlangıç fazına göre değişir ve Δ yanlış çıkar. Kare dalga kullanılacaksa frekansı ≈ ${f(1 / (2 * 4.6 / a), 1)} Hz’in altında olmalıdır.`,
      `Manyetiğin endüktansı birkaç henry olduğundan ona bilinen birkaç nF bağlanır, darbeyle uyarılır ve çınlama frekansından L bulunur (C, manyetiğin kendi sığasından çok büyük seçilir). Hoparlörde L ≈ 0,5 mH, R ≈ 6–8 Ω’dur; salınım için Q = √(L/C)/R > 0,5 gerekir: 1 µF ile √(L/C) ≈ ${f(sqrt(0.5e-3 / 1e-6), 0)} Ω yeter. Diyaframın hareketi ek empedans getirdiğinden koni sabit tutulur.`,
    ],
    extend: [
      'Aynı bobini 10 µF ve 47 µF ile ölç; üç L sonucunun ortalamasını ve dağılımını yaz.',
      'Seri 47 Ω ekleyip R’nin 103 Ω’a çıktığını yalnız Δ’dan doğrula.',
      'Tepeleri Arduino ile örnekleyip T_d ve Δ’yı kendisi hesaplayan bir L ölçer kodu yaz (salınımı 0–5 V’a kaydırarak).',
    ],
  };
}
{
  const step = (z, w, t) => {
    if (z < 1) {
      const d = sqrt(1 - z * z);
      return 1 - exp(-z * w * t) * (cos(w * d * t) + (z / d) * sin(w * d * t));
    }
    return 1 - (1 + w * t) * exp(-w * t);
  };
  const ts = (z) => {
    let last = 0;
    for (let t = 0; t < 2; t += 1e-5) if (abs(step(z, 100, t) - 1) > 0.02) last = t;
    return last;
  };
  const z = Math.SQRT1_2;
  let best = [9, 0];
  for (let q = 0.7; q < 1; q += 0.005) {
    const v = ts(q);
    if (v < best[0]) best = [v, q];
  }
  LABS['Kritik sönüm tasarımı: aşmasız en hızlı oturma'] = {
    errors: [
      'R değiştirilirken C boşalmadan basamak yeniden verilir → eğri 0 V’tan başlamaz, aşma ve t_s yanlış okunur → anahtarı açıp v_C’nin 0’a inmesini (gerekirse C’yi kısa devre ederek) bekle.',
      't_s, 5 V’a ilk değilen an olarak alınır → 200 Ω’da 383 ms yerine ≈ 17 ms bulunur → bant (4,9–5,1 V) içine son giriş anını kullan.',
      '2 kΩ yerine 200 Ω’un renk kodu okunur → kritik beklenirken %73 aşma görülür → direnci multimetreyle ölç.',
      '×1 prob kullanılır → 1 MΩ’luk paralel yük 10 kΩ’lu ölçümde son değeri %1 düşürür → ×10 prob seç.',
    ],
    answers: [
      'Ölçü aletinde ζ ≈ 0,7–1 seçilir: iğne çabuk durmalı, okumayı geciktirecek salınım olmamalı. Araç süspansiyonunda ζ ≈ 0,2–0,4 yeğlenir; kritik sönüm yol darbesini gövdeye sert iletir, daha az sönüm konforu artırır ama tekerin yolla temasını bozar. İkisi de hız ile rahatlık arasında uzlaşmadır.',
      `%OS = 100·e^(−πζ/√(1 − ζ²)) = %${f(100 * exp((-PI * z) / sqrt(1 - z * z)), 1)}; ω₀ = 100 rad/s’de %2 oturma ≈ ${f(ts(z) * 1e3, 0)} ms (kritikte 58,4 ms). İki kutup ±45° açıdadır ve genlik eğrisi rezonans tepesi yapmadan en düz kalır (Butterworth); hız, küçük aşma ve düz bant birlikte sağlandığı için standart tasarım noktasıdır. (En kısa %2 oturma ζ ≈ ${f(best[1], 2)}’de ≈ ${f(best[0] * 1e3, 0)} ms’dir.)`,
      'Hayır. r_L > R_k ise devre R = 0’da bile aşırı sönümlüdür; pozitif bir direnç eklemek ζ’yı yalnız büyütür. Çözüm R_k = 2√(L/C)’yi büyütmektir (daha küçük C), ya da negatif direnç gibi davranan etkin bir devreyle kaybı karşılamaktır.',
      `Sallen–Key’de Q = 1/(2ζ)’dır; kritik sönüm Q = 0,5 demektir. Birim kazançlı katta R₁ = R₂ = R ve C₁ = C₂ = C seçilince Q tam 0,5 olur; ω₀ = 1/(RC) = 100 rad/s için R = 100 kΩ, C = ${f(1e9 / (100 * 100e3), 0)} nF yeter. 10 H’lik bobin yerine iki küçük kondansatörle aynı cevap elde edilir.`,
      `Kutupların oranı (ζ + √(ζ² − 1))²’dir; ζ = 5’te ${f((5 + sqrt(24)) ** 2, 0)} kat. Hızlı kutup çabuk söner ve cevap τ ≈ 2ζ/ω₀ = 100 ms’lik tek üstel gibi görünür: t_s ≈ 3,9τ ≈ ${f(log(50) * (1 / (100 * (5 - sqrt(24)))) * 1e3, 0)} ms, ölçülen 388 ms. Oran 10’u aşınca (ζ ≥ ≈ 1,7) yaklaşım kullanılabilir; yalnız ilk anlardaki yatay başlangıç kaçırılır.`,
    ],
    extend: [
      'R yerine 5 kΩ potansiyometre koy; aşmanın tam kaybolduğu noktayı arayıp direncini 2√(L/C) ile karşılaştır.',
      'C’yi 4,7 µF ve 22 µF yapıp kritik direnci yeniden hesapla; aynı R ile hangi rejime geçildiğini önce tahmin et, sonra ölç.',
      'TL072 ile R = 100 kΩ, C = 100 nF’lık Sallen–Key kur; bobinsiz devrenin basamak cevabını RLC’ninkiyle üst üste çiz.',
    ],
  };
}
{
  const b4 = 0.21; // R2 = 100 kΩ, C2 = 1 µF: b = 0,1 + 0,1 + 0,01 s
  const d4 = sqrt(b4 * b4 - 0.04);
  const u = (-0.07 + sqrt(0.07 ** 2 + 4 * 1e-4)) / 2e-4;
  LABS['Laplace ile iki katlı RC süzgeç: kutuplar ve kısmi kesirler'] = {
    errors: [
      'İki katın H’leri çarpılıp 1/(1 + 0,1s)² yazılır → 100 ms’de 2,13 yerine 2,64 V beklenir → ikinci kat birinciyi yükler; R1C2 terimini ekle (izleyici yoksa çarpılamaz).',
      'Basamak öncesi kondansatörler boş değildir → v₂(t) kuramdan yukarıda başlar → anahtarı açıp ikisi de 0 V olana kadar bekle.',
      'k₁ ve k₂’nin işareti karışır → t = 0’da v₂ ≠ 0 çıkar → sağlama: 1 + k₁ + k₂ = 0 olmalı.',
      'Değerler canlı akarken okunur → 100 ms’deki okuma gerçekte 130 ms’ye denk gelir → simülasyonu duraklatıp adım adım ilerlet.',
    ],
    answers: [
      `H(s) = 100/(s + 10)² olur; V/s ile çarpılıp kısmi kesirlere ayrılınca katlı kutup t·e^(−10t) terimini verir: v₂(t) = V·[1 − (1 + 10t)·e^(−10t)]. 100 ms’de V·(1 − 2/e) ≈ ${f(10 * (1 - 2 / Math.E))} V çıkar; yüklemeli devrenin 2,13 V’undan büyüktür.`,
      'Paydanın diskriminantı b² − 4a = (R1C1 − R2C2)² + R1C2·(2R1C1 + 2R2C2 + R1C2) hep pozitiftir; kutuplar farklı, gerçel ve eksidir. RC ağında enerji yalnız elektrik alanında depolanır, geri dönüp salınacağı ikinci bir enerji türü yoktur. Salınım için bobin ya da dışarıdan enerji veren etkin bir eleman (op-amp geri beslemesi) gerekir.',
      `V₁(s)’nin baskın terimi V/(s²·R1C1)’dir; v₁′(0⁺) = lim s²·V₁(s) = V/(R1C1) = 10/0,1 = 100 V/s. İlk 1 ms’de v₁ ≈ ${f(0.1, 1)} V olmalıdır. Ölçülen v₁(100 ms) = 4,85 V, ortalama 48,5 V/s verir: eğim zamanla düştüğü için başlangıç eğimini görmek için ilk birkaç ms’ye bakılır.`,
      `R1C2 yalnız ${f(10e3 * 1e-6 * 1e3, 0)} ms’ye iner: a = 0,01 s² aynı, b = 0,21 s olur. Kutuplar −${f((b4 - d4) / 0.02, 2)} ve −${f((b4 + d4) / 0.02, 2)} s⁻¹’dir; ikisi de yüklemesiz durumun −10’una yaklaşır. İkinci katın empedansını birincininkinden ≥ 10 kat büyük seçme kuralı buradan gelir.`,
      `(1 − aω²)² + (bω)² = 2 denkleminden ω² ≈ ${f(u, 1)}, ω ≈ ${f(sqrt(u))} rad/s, f ≈ ${f(sqrt(u) / (2 * PI), 2)} Hz bulunur. Tek katlı 10 kΩ/10 µF’ın 1,59 Hz’inin çok altındadır ve baskın kutbun (3,82 rad/s) verdiği ${f(3.82 / (2 * PI), 2)} Hz’e yakındır.`,
    ],
    extend: [
      'İki katın arasına MCP6002 izleyici koy; 100 ms’deki v₂’nin 2,13 V’tan 2,64 V’a çıktığını ölç.',
      'Üçüncü bir özdeş kat ekle; kutupları sayısal bul ve %63,2 süresinin ne kadar uzadığını ölç.',
      'Basamak yerine 0,6 Hz sinüs uygula; genliğin 0,707’ye indiğini göstererek 5. sorunun cevabını doğrula.',
    ],
  };
}
{
  const hh = (2 * PI) / 40;
  const e = (hh * hh) / 3;
  const x = (1 / sqrt(6)) * (1 + e);
  const H = hypot(1 - 5 / (x * x), 6 / x - 1 / x ** 3);
  LABS['Fazörle RC faz kaydırma ağı: 180° ve 1/29'] = {
    errors: [
      'CH2, CH1 ile aynı V/bölmede bırakılır → 342 mV’luk çıkış düz çizgi görünür → CH2’yi 0,2 V/bölmeye al.',
      'R ile C’nin yeri karışır (seri R, paralel C) → 650 Hz’de çıkış girişe yakın genlikte ve az fazlı olur → seri elemanlar C, toprağa gidenler R olmalı.',
      'Faz, tepe ile dip arasından ölçülür → 180° yerine 0° bulunur → iki kanalın aynı yönlü sıfır geçişlerini karşılaştır.',
      'Çıkışa düşük dirençli bir devre bağlanır → son kademe yüklenir, 180° noktası kayar ve zayıflatma artar → ≥ 1 MΩ’luk giriş ya da izleyici kullan.',
    ],
    answers: [
      'u = 1/(jωRC) ve V_o = 1 al: son R’deki akım 1/R. Geriye doğru V₂ = 1 + u, ikinci akım (2 + u)/R; V₁ = (1 + u) + u(2 + u) = 1 + 3u + u²; birinci akım (3 + 4u + u²)/R; V_i = V₁ + u(3 + 4u + u²) = 1 + 6u + 5u² + u³. u = −j/(ωRC) konunca V_i/V_o = 1 − 5/(ωRC)² − j[6/(ωRC) − 1/(ωRC)³] bulunur.',
      `Simülatör türevi 2. derece geri fark (BDF2) ile alır; bu yöntemde kondansatör sinüse (ωh)²/3 oranında farklı bir frekanstaymış gibi davranır. h = T/40’ta bu ≈ %${f(e * 100, 1)}’dir ve 1/|H|’yi 29’dan ≈ ${f(H, 1)}’e indirir; 50 Ω ve 1 MΩ’un etkisi ise ters yönde +0,2’dir. Adım yarıya inerse hata dörtte bire düşer.`,
      `Alçak geçiren biçimde ωRC yerine 1/(ωRC) gelir: sanal kısım ωRC = √6’da sıfırlanır, f₀ = √6/(2πRC) ≈ ${f(sqrt(6) / (2 * PI * 1e-4) / 1e3, 1)} kHz olur. Zayıflatma yine 1/29’dur; tek fark fazın +180° yerine −180° (gecikme) olmasıdır.`,
      'Op-ampın çıkış direnci ilk C’ye seri girer ve ilk kademenin fazını kaydırır; R bundan çok büyük seçilirse etki kaybolur. Son kademenin R’si, eviren girişe giden giriş direncinin kendisi yapılır: sanal toprak sayesinde bu direnç zaten toprağa gidiyor gibi davranır, kazanç R_f/R = 29 ile hesaplanır.',
      `Tamponlu kademelerin her biri 60° çevirmelidir: tan 60° = 1/(ωRC) → f = 1/(2π√3·RC) ≈ ${f(1 / (2 * PI * sqrt(3) * 1e-4), 0)} Hz. Her kademe cos 60° = 1/2 zayıflatır, toplam 1/8; gereken kazanç 29 yerine yalnız 8 olur. Bedeli iki ek op-amptır.`,
    ],
    extend: [
      'Çıkışı TL072 eviricisiyle (R_f = 290 kΩ + trimpot) girişe geri bağla; jeneratörsüz salınımı başlatıp frekansı ölç.',
      'Bode taramasıyla |H| ve fazı 100 Hz–5 kHz arasında çiz; fazın 180°’den geçtiği frekansı oku.',
      'Kademeleri R, 3R, 9R ve C, C/3, C/9 yaparak yüklemeyi azalt; zayıflatmanın 29’dan 8’e doğru indiğini göster.',
    ],
  };
}
{
  const [V, Vr, Vz] = [11.96, 2.98, 10.37];
  const N = V * V - Vr * Vr - Vz * Vz;
  const z = hypot(15, 10 * PI);
  const I = 0.2981;
  LABS['Üç voltmetre yöntemiyle bobinin aktif gücü'] = {
    errors: [
      'Bir multimetre V⎓ kademesinde kalır → 0 V okunur, P negatif ya da saçma çıkar → üçünü de V∿ kademesine al.',
      'V, 12 V olarak kâğıttan alınır → kaynağın 0,2 Ω’undaki düşüm atlanır ve P ≈ %4 büyür → V’yi kaynak uçlarından ölç.',
      'V_R + V_Z = V beklenir, 13,35 V bulununca ölçüm hatalı sanılır → gerilimler aynı fazda değildir → fazör üçgenini çizerek topla.',
      'Okumalar bir ondalık basamağa yuvarlanır → kareler farkında hata büyür, P %10’dan fazla oynar → en az üç anlamlı basamak kaydet.',
    ],
    answers: [
      `P iki büyük kareden küçük bir farktır; V_R ≪ V_Z iken V² ile V_Z² birbirine yaklaşır ve okuma hataları büyür. Hata payı R ≈ |Z| seçilince en küçük olur: |Z| = √(15² + 31,4²) ≈ ${f(z, 1)} Ω, yani 33 Ω uygundur. Bu devrede 10 Ω, bobine giden gerilimi az düşürmek için seçilmiş bir uzlaşmadır.`,
      `N = V² − V_R² − V_Z² ≈ ${f(N, 1)} V²’dir. V’de %1 hata 2·V²·0,01 = ${f(0.02 * V * V, 2)} V² demektir: P’de ≈ %${f(((0.02 * V * V) / N) * 100, 0)}. V_Z’deki %1, ≈ %${f(((0.02 * Vz * Vz) / N) * 100, 0)}; V_R’deki %1 ise yalnız ≈ %${f(((0.02 * Vr * Vr) / N) * 100, 1)} hata yapar. Bu yüzden V ve V_Z aynı aletle, aynı kademede okunmalıdır.`,
      'Bilinen R yüke paralel bağlanır; toplam I, dirençten geçen I_R ve yükten geçen I_Z ölçülür. Gerilim ortak referans olur: I² = I_R² + I_Z² + 2·I_R·I_Z·cos φ, buradan P = (I² − I_R² − I_Z²)·R/2. Düşük gerilim–yüksek akım yüklerinde kullanışlıdır.',
      'Üç voltmetre yöntemi bobinin çektiği bütün aktif gücü ölçer. Demirde histerezis ve girdap akımları da ısı üretir: P = I²·r_L + P_demir. Fark, eşdeğer devrede L’ye paralel bir kayıp direnci olarak gösterilir ve trafoların boşta deneyi aynı ilkeyle yapılır.',
      `I = ${f(I, 3)}∠0° A alınırsa V_Z = I·(15 + j31,4) = ${f(I * 15)} + j${f(I * 10 * PI)} V. S = V_Z·I* = ${f(I * I * 15)} + j${f(I * I * 10 * PI)} VA: P ≈ ${f(I * I * 15)} W, Q ≈ ${f(I * I * 10 * PI)} var, |S| ≈ ${f(I * I * z)} VA; föydeki değerlerle aynıdır.`,
    ],
    extend: [
      'R’yi 33 Ω yapıp yöntemi yinele; okumaları iki basamağa yuvarlayarak iki R için P hatasını karşılaştır.',
      'Bobine paralel 47 µF ekle; kaynak akımının azaldığını, P’nin değişmediğini göster (güç faktörü düzeltme).',
      'Bobin yerine DC motor, ampul ve kondansatör bağlayıp hangisinde cos φ’nin 1’e, hangisinde 0’a yakın çıktığını ölç.',
    ],
  };
}
{
  const E = 10 / Math.SQRT2;
  const pl = (rp, rs, xm) => {
    const br = [8 / 0.01 + rs / 0.01, 0];
    const m = xm ? [0, xm] : [1e12, 0];
    const zp = cx.div(cx.mul(br, m), cx.add(br, m));
    const zt = cx.add([800 + rp, 0], zp);
    const vm = (E * cx.abs(zp)) / cx.abs(zt);
    return (vm / br[0]) ** 2 * 800;
  };
  const p0 = pl(0, 0, 0);
  const ps = pl(0.5, 0.2, 0);
  const pm = pl(0, 0, 2 * PI * 1000 * 2);
  LABS['Trafo ile hoparlör empedans uydurma (800 Ω → 8 Ω)'] = {
    errors: [
      'Primer ve sekonder ters bağlanır → oran 10 kat yükseltme olur, 8 Ω primerden 0,08 Ω görünür ve güç neredeyse sıfırlanır → çok sarımlı taraf 800 Ω’luk kaynağa gider.',
      'k² yerine k kullanılır → 800/8 = 100 bulunup 100:1 trafo aranır → empedans oranı sarım oranının karesidir: k = √(8/800) = 0,1.',
      'P_L, V_P²/8 ile hesaplanır → güç olduğundan yüzlerce kat büyük çıkar → hoparlörün kendi gerilimi V_L’yi kullan.',
      'Trafonun primerine DC verilir → mıknatıslanma akımı yalnız sargı direnciyle sınırlanır, çıkış 0 V kalır → jeneratörün DC kaymasını 0 V yap.',
    ],
    answers: [
      `Sargı dirençleri primere 0,5 + 0,2/k² = ${f(0.5 + 0.2 / 0.01, 1)} Ω olarak eklenir; hem akımı azaltır hem kendi gücünü harcar: güç %${f((1 - ps / p0) * 100, 1)} düşer. X_m = 12,6 kΩ, 800 Ω’a paralel ve 90° fazlı olduğundan yalnız %${f((1 - pm / p0) * 100, 2)} götürür. Toplamda ${f(p0 * 1e3, 2)} mW’tan ${f(pl(0.5, 0.2, 4000 * PI) * 1e3, 1)} mW’a inilir; asıl pay sekonder sargısınındır.`,
      `Alçak frekansta X_m = 2πf·L_m küçülür ve yansıyan yükü kısa devre eder. −3 dB noktası, X_m’nin kaynak ile yansıyan yükün paraleline eşit olduğu yerdir: f_alt = (800 ∥ 800)/(2π·2 H) ≈ ${f(400 / (4 * PI), 0)} Hz. 20 Hz’e inmek için L_m ≥ ${f(400 / (2 * PI * 20), 1)} H gerekir.`,
      'V_an = V∠0° ve V_bn = V∠−120° ise V_ab = V_an − V_bn = V·(1 + ½ + j√3/2) = V·(3/2 + j√3/2). Büyüklüğü V·√(9/4 + 3/4) = √3·V, açısı arctan((√3/2)/(3/2)) = 30°’dir: hat gerilimi faz geriliminin √3 katıdır ve 30° öndedir.',
      'Alt uç büyük L_m, yani çok sarım ve büyük kaliteli çekirdek ister; üst uç küçük kaçak endüktans ve sargılar arası sığa ister, bunlar ise sarım sayısıyla büyür. İki isteği birden karşılamak için sargılar dilimlenip iç içe sarılır, doyumu önleyen hava aralığı ve iyi sac kullanılır; işçilik ve malzeme pahalıdır.',
      'Emetör izleyici çıkışlı ve geri beslemeli transistör yükseltecinin çıkış direnci 0,1 Ω’un altındadır ve düşük gerilimde amperlerce akım verebilir; 8 Ω’u bir gerilim kaynağı gibi doğrudan sürer. Tüplerin ise yüksek gerilim, düşük akım ve kΩ düzeyinde çıkış direnci vardır; trafo bu yüzden gereklidir. Amaç da uydurma değil yüksek verimdir.',
    ],
    extend: [
      'R_o’yu 150 Ω yap; yeni en uygun oranı hesapla ve listedeki en yakın oranla ölçümü doğrula.',
      'Bode taramasıyla 20 Hz–5 kHz arasında V_L’yi çiz; −3 dB alt frekansını 32 Hz ile karşılaştır.',
      'Aynı 8 Ω’u LM386 yükselteciyle trafosuz sür; aynı giriş sinyalinde yük gücünü karşılaştır.',
    ],
  };
}
{
  const nVt = 1.9 * VT;
  const rd = (i) => nVt / i;
  LABS['1N4148 I–V karakterizasyonu: I_S, n ve dinamik direnç'] = {
    errors: [
      'Diyot ters takılır → I_D nA düzeyinde kalır, V_D ≈ 5 V okunur → katot (siyah çizgi) toprak tarafına gelmeli.',
      'n, log₁₀ ile çizilen eğimden ln formülüyle hesaplanır → n ≈ 0,8 bulunur → dekad başına artışı n·V_T·2,303’e eşitle.',
      'I_S, tek noktadan n = 1 varsayılarak bulunur → 10⁻¹⁴ A düzeyinde, yüz binlerce kat küçük çıkar → önce iki noktadan n’yi bul.',
      'V_D iki ondalık basamakla kaydedilir → 0,1 V’luk farkta %10 hata oluşur, n oynar → mV çözünürlüğünde oku.',
    ],
    answers: [
      'Gövde ve bağlantı direnci R_S üzerindeki I·R_S düşümü üstel terime eklenir: V = n·V_T·ln(I/I_S) + I·R_S. R_S ≈ 1 Ω ise 100 mA’de 0,1 V, küçük akımda ihmal edilir. Modele diyota seri bir direnç olarak girer; değeri, düşük akım doğrusunun uzantısından sapmanın akıma bölünmesiyle bulunur.',
      `50 °C’lik artışta V_D ≈ 50·(−2 mV) = −100 mV değişir: 1 mA’de 0,60 V’tan ≈ 0,50 V’a iner. Termometre için diyot sabit 0,1–1 mA ile beslenir, gerilimi op-ampla yükseltilip iki bilinen sıcaklıkta kalibre edilir. İki farklı akımdaki V_D farkı alınırsa I_S yok olur ve sonuç doğrudan T ile orantılı çıkar.`,
      `V_T·ln 10 = 25,85 mV·2,303 ≈ ${f(VT * log(10) * 1e3, 1)} mV/dekad. 1N4148’deki ${f(nVt * log(10) * 1e3, 0)} mV, bunun n = 1,9 katıdır; taban–kollektörü birleştirilmiş BC547 gibi bir transistör ideale çok yakın çıkar.`,
      `Diyot, seri R ile AC gerilim bölücü oluşturur: kazanç = r_d/(R + r_d), r_d = n·V_T/I. R = 4,7 kΩ ile 1 mA’de r_d ≈ ${f(rd(1e-3), 0)} Ω → ${f(rd(1e-3) / (4700 + rd(1e-3)), 3)} (${f(dB(rd(1e-3) / (4700 + rd(1e-3))), 0)} dB); 0,1 mA’de r_d ≈ ${f(rd(1e-4), 0)} Ω → ${f(rd(1e-4) / (4700 + rd(1e-4)), 3)} (${f(dB(rd(1e-4) / (4700 + rd(1e-4))), 0)} dB). Zayıflatma DC akımla ayarlanır; sinyal n·V_T’den çok küçük (≲ 10 mV) kalmalıdır.`,
      'O zaman voltmetre V_D + I·R_A okur: hata akımla büyür. 0,01 Ω’luk ideal alette 9 mA’de 0,1 mV’tur, görülmez; mA kademesinde 1–10 Ω’luk gerçek bir multimetrede 9 mA’de 9–90 mV olur ve n’yi yanlış çıkarır. Bu devredeki bağlantıda hata tersinedir: ampermetre voltmetrenin ≈ 50 nA’ini de sayar, bu da ancak µA altı akımlarda önem kazanır.',
    ],
    extend: [
      'R_s = 470 kΩ ve 100 Ω noktalarını ekleyip beş noktalı en küçük kareler doğrusuyla n ve I_S’yi yeniden bul.',
      'Aynı ölçümü 1N5819 Schottky ve kırmızı LED ile yap; dekad başına artışları karşılaştır.',
      'Diyotu 10 µF üzerinden 5 mV’luk sinüsle süren akım ayarlı zayıflatıcıyı kur; kazancı DC akıma karşı çiz.',
    ],
  };
}

// ====================================================================== Analog, sayısal ve kontrol: çıkmış soru projeleri
{
  const vbb = 12 * 3.3 / 13.3;
  const rbb = par(10e3, 3300);
  const icq = (b, re) => {
    let i = 0.02;
    for (let k = 0; k < 400; k++) {
      const vbe = VT * log(i / 1e-14);
      i = 0.5 * i + 0.5 * (vbb - vbe) / (rbb / b + re * (1 + 1 / b));
    }
    return i;
  };
  const [a0, b0] = [icq(250, 0), icq(150, 0)];
  const vov = sqrt((2 * 0.02035) / 0.3);
  LABS['BJT sabit akımlı LED sürücü: β’dan bağımsız Q noktası'] = {
    errors: [
      'LED’lerden biri ters takılır → I_C = 0 olur, V_E ≈ 0,1 V’a düşer → üç LED’in anodu da + kaynağa bakmalı.',
      'R_E yerine 10 Ω takılır → akım on katına yaklaşır, LED’ler yanar → renk kodunu ölç: kahverengi-siyah-kahverengi (100 Ω).',
      'Kollektör ile emetör yer değiştirir → β çok küçülür, akım 20 mA’nın çok altında kalır → BC547’nin bacak sırasını veri sayfasından denetle.',
      'V_CE voltmetresi emetör yerine GND’ye bağlanır → V_E kadar (≈ 2 V) fazla okunur → ölçüm uçları kollektör ve emetörde olmalı.',
    ],
    answers: [
      `R_E = 0’da I_C = β·(V_BB − V_BE)/R_BB doğrudan β ile orantılıdır: 250’de ≈ ${f(a0 * 1e3, 0)} mA, 150’de ≈ ${f(b0 * 1e3, 0)} mA, yani −%${f((1 - b0 / a0) * 100, 0)} (100 Ω ile yalnız −%5,1). Üstelik akım LED’leri yakacak düzeydedir; R_E hem akımı belirler hem β’nın etkisini siler.`,
      `R2 yerine ≈ 3 V zener konursa V_B kaynaktan bağımsızlaşır; yalnız V_BE’nin −2 mV/°C’si V_E’ye geçer. İki diyotla V_E = 2V_D − V_BE ≈ 0,65 V olur, 20 mA için R_E ≈ ${f(0.65 / 0.02, 0)} Ω seçilir. Diyotlardan birinin sıcaklık kayması V_BE’ninkini götürür; geriye bir diyotun −2 mV/°C’si (≈ −%0,3/°C) kalır, tam denge için diyotlar transistörle ısıl temasta tutulup zener + bir diyot kullanılır.`,
      `I_C sabit olduğundan P = V_CE·I_C, V_CE ile büyür: LED sayısı azaldıkça ısınma artar. Kollektör doğrudan 12 V’a bağlıyken V_CE ≈ ${f(12 - 2.043)} V ve P ≈ ${f((12 - 2.043) * 20.35, 0)} mW, 1 LED’de ≈ ${f((12 - 2.043 - 1.9) * 20.35, 0)} mW, 3 LED’de yalnız ≈ ${f(4.25 * 20.35, 0)} mW’tır. ≈ 200 °C/W ile en kötü durumda ≈ 40 °C’lik artış BC547 için güvenlidir.`,
      `Bu devre V_E’de ≈ 2 V harcar ve gücün yalnız %${f(((3 * 1.9 * 20.35) / (12 * (20.35 + 0.9))) * 100, 0)}’i LED’lere gider. Akım aynası tek referanstan birçok kola eşit akım kopyalar ve 0,3–0,5 V ile çalışır. Sürücü çipleri sıcaklıktan bağımsız referans, PWM ile kısma, açık/kısa devre koruması ve anahtarlamalı türde yüksek verim sağlar.`,
      `20,35 mA için gereken V_ov = √(2I/k) ≈ ${f(vov, 2)} V (k = 0,3 A/V²), V_GS ≈ 2,1 + ${f(vov, 2)} = ${f(2.1 + vov, 2)} V’tur. Bölücü aynı kalırsa R_S = (2,98 − ${f(2.1 + vov, 2)})/20,35 mA ≈ ${f((vbb - 2.1 - vov) / 0.02035, 0)} Ω çıkar; V_th 1–3 V arasında dağıldığından bu nokta güvenilmezdir. R2 = 6 kΩ ile V_G = 4,5 V yapılırsa R_S ≈ ${f((4.5 - 2.1 - vov) / 0.02035, 0)} Ω olur ve geri besleme V_th farkını bastırır.`,
    ],
    extend: [
      'R2 yerine iki 1N4148 ve R_E = 33 Ω koy; V_CC’yi 9–15 V arasında değiştirip akımın sabit kaldığını göster.',
      'İki BC547 ile akım aynası kur; referans kolunu 20 mA’ya ayarlayıp iki LED kolunun akımlarını karşılaştır.',
      'Baza Arduino PWM’i bağlayıp (seri dirençle) LED parlaklığını ayarla; anahtarlanan akımın tepe değerinin 20 mA’da kaldığını osiloskopla göster.',
    ],
  };
}
{
  LABS['Mod-3 senkron sayıcı: ÷3 frekans bölücü (74HC74 + 74HC08)'] = {
    errors: [
      'CLR̅ ya da PRE̅ boşta bırakılır → sayıcı rastgele sıfırlanır ya da takılır → dört girişi de +5 V’a bağla.',
      '1D’ye Q̅ yerine Q çıkışları VE’lenir → devre 00’da kilitlenir, hiç saymaz → 74HC08 girişleri 1Q̅ ve 2Q̅ olmalı.',
      'Jeneratörün kayması 0 V’ta bırakılır → saat −2,5…+2,5 V olur, giriş koruma diyotları iletir ve kenarlar sayılmayabilir → kayma 2,5 V, genlik 2,5 V.',
      '1Q, ikinci flip-flopun saatine bağlanır → devre senkron olmaktan çıkar, dizi bozulur → iki CLK de doğrudan jeneratöre gitmeli.',
    ],
    answers: [
      'D1 haritasında 01 = 1, 11 = X: X’i 1 alınca D1 = Q0. D0 haritasında yalnız 00 = 1’dir ve 11 ona komşu değildir; D0 = Q̅1·Q̅0 aynen kalır. Yani farketmez bırakmak burada daha basit bir ifade vermez, 11 → 10 → 00 yolu kendiliğinden çıkar ve tasarım güvenlidir. Yine de X’lere sonunda hangi değerin düştüğü her tasarımda denetlenmelidir.',
      'Uyarma tablosu: 0→0 (J = 0, K = X), 0→1 (1, X), 1→0 (X, 1), 1→1 (X, 0). Diziye uygulanınca J1 = Q0, K1 = 1, J0 = Q̅1, K0 = 1 bulunur; hiç kapı gerekmez. 11 durumunda iki flip-flop da sıfırlanır: 11 → 00, bir saatte diziye döner.',
      'Q1 + Q0, 01 ve 10 durumlarında 1’dir: görev oranı 2/3 = %66,7 olur. %50 için Q1’i saatin düşen kenarında örnekleyen üçüncü bir flip-flop eklenir ve çıkışı Q1 ile VEYA’lanır: darbe T + T/2 = 1,5T sürer, periyot 3T’dir. Bunun tam %50 olması için saatin kendisi %50 görev oranlı olmalıdır.',
      `En kısa periyot T_min = t_pd(FF) + t_pd(VE) + t_kurulum’dur; f_max = 1/T_min. 74HC ailesinde 5 V’ta kabaca 15 + 10 + 10 ns alınırsa T_min ≈ 35 ns ve f_max ≈ ${f(1e3 / 35, 0)} MHz çıkar. Bit sayısı artsa da saat yolu ortak olduğundan f_max, dalgalı sayıcıdaki gibi bitlerle azalmaz.`,
      '2² < 5 ≤ 2³ olduğundan üç flip-flop gerekir. Dizi 000 → 001 → 010 → 011 → 100 → 000; D2 = Q1·Q0, D1 = Q1 ⊕ Q0, D0 = Q̅2·Q̅0. Kullanılmayanlar 101 → 010, 110 → 010, 111 → 100 ile tek saatte diziye döner.',
    ],
    extend: [
      '74HC86 ve ikinci bir 74HC74 ekleyip 5. sorunun mod-5 sayıcısını kur; f_saat/5’i osiloskopla doğrula.',
      'Üçüncü flip-flop, 74HC04 ve 74HC32 ile %50 görev oranlı ÷3 çıkışı üretip iki kanalı karşılaştır.',
      'Q1 ve Q0’ı mantık analizörüne bağla; açılışta 11’den başlatılan devrenin diziye kaç saatte döndüğünü kaydet.',
    ],
  };
}
{
  const K0 = 1023 / 255 / 2;
  const K1 = 1023 / 255 / 3;
  const e = (kp, K) => 300 / (1 + kp * K);
  const poles = (K, tau) => {
    const b = 1 + K;
    const d = b * b - 4 * tau * 5 * K;
    return d < 0 ? [-b / 2 / tau, sqrt(-d) / 2 / tau] : [(-b + sqrt(d)) / 2 / tau, (-b - sqrt(d)) / 2 / tau];
  };
  const dip = (kp, ki) => {
    const a = exp(-0.02 / (0.47 / 3));
    let [v, I, m] = [300, 300 / K0 / ki, 300];
    for (let k = 0; k < 300; k++) {
      I += (300 - v) * 0.02;
      const u = Math.min(255, Math.max(0, kp * (300 - v) + ki * I));
      v = v * a + K1 * u * (1 - a);
      m = Math.min(m, v);
    }
    return m;
  };
  const p0 = poles(K0, 0.235);
  const p1 = poles(K1, 0.47 / 3);
  const a1 = exp(-0.02 / 0.235);
  LABS['PI ile bozucu bastırma: anahtarlı yükte RC tesis'] = {
    errors: [
      'D4 anahtarının anlamı ters alınır → “P” sanılan ölçümde y yine 300 olur → açık = PI, kapalı (GND) = yalnız P.',
      'Yalnız P’de y ≈ 200’de kalınca devre bozuk sanılır → oysa bu, kalıcı hatanın kendisidir → e = 300/(1 + Kp·K) ile karşılaştır.',
      'Hedef 341’in üstüne çıkarılıp bozucu bağlanır → u = 255’te doyar, y hedefe ulaşamaz → bozuculu en büyük y = 255·1,34 ≈ 341’dir.',
      '47 µF ters takılır → sızıntı artar, tesisin kazancı düşer → (+) ucu A0 düğümünde olmalı.',
      'loop() içine uzun delay eklenir → integral 0,02 s varsaydığı için Ki’nin etkisi değişir, salınım başlar → katsayı ile gerçek örnekleme süresi aynı olmalı.',
    ],
    answers: [
      `e = 300/(1 + Kp·K): Kp = 1’de ${f(e(1, K0), 0)} → ${f(e(1, K1), 0)}, bozucunun eklediği hata ≈ ${f(e(1, K1) - e(1, K0), 0)}; Kp = 3’te ${f(e(3, K0), 0)} → ${f(e(3, K1), 0)}, ek hata ≈ ${f(e(3, K1) - e(3, K0), 0)}. Kp sınırsız artırılamaz: 20 ms’lik örneklemede çevrim Kp ≈ ${f((1 + a1) / (1 - a1) / K0, 0)}’de kararsızlaşır, çok önce de u 0–255 arasında çırpınır ve ölçüm gürültüsü büyür.`,
      `Dibi; bozucunun büyüklüğü (denetim olmasa y 300’den 200’e inerdi), tesisin τ’su ve denetçinin hızı belirler. Benzetimde Kp = 1, Ki = 5 ile y ≈ ${f(dip(1, 5), 0)}’ye, Kp = 3 ile ≈ ${f(dip(3, 5), 0)}’ye, Ki = 20 ile ≈ ${f(dip(1, 20), 0)}’e iner. Kp ilk anda etkilidir, Ki geri dönüşü hızlandırır ama fazlası aşma getirir.`,
      `Bozuculu durumda y en çok 341 olur, e ≈ 159 kalır ve kırpılmayan integral saniyede 159·5 ≈ 800 birim büyür. Bozucu kalkınca y yalnız ${f(255 * K0, 0)}’e çıkar, hata ≈ −${f(255 * K0 - 500, 0)}’dir; 10 s’de biriken integralin erimesi ${f((1590 / (255 * K0 - 500)), 0)} s kadar sürer ve u bu sürede 255’te takılı kalır. Kırpma ile çıkış hemen 500’e iner.`,
      `Anahtarın durumu bir girişten okunur ve u’ya hazır düzeltme eklenir: bozucu yokken r/K = ${f(300 / K0, 0)}, varken r/K′ = ${f(300 / K1, 0)}, yani anında +${f(300 / K1 - 300 / K0, 0)}. Düzeltme aynı anda uygulanırsa kondansatör akımı dengede kalır ve y hiç düşmez; PI yalnız model hatasından kalan küçük farkı kapatır.`,
      `G(s) = K/(1 + τs) = 2,01/(1 + 0,235s); PI ile L(s) = 2,01·(s + 5)/[s(1 + 0,235s)]. Karakteristik denklem 0,235s² + (1 + Kp·K)s + Ki·K = 0’ın kökleri s ≈ ${f(p0[0], 1)} ± j${f(p0[1], 1)} (ζ ≈ ${f(-p0[0] / hypot(...p0), 2)}, aşma yok sayılır). Bozucu bağlıyken K = 1,34, τ = 0,157 s ile ${f(p1[0], 1)} ve ${f(p1[1], 1)} s⁻¹ olur: gerçel ve kararlı.`,
    ],
    extend: [
      'Anahtarın durumunu D5’ten okuyup ileri besleme ekle; y’nin en düşük değerini PI’nin tek başına verdiği sonuçla karşılaştır.',
      'Bozucu direncini 4,7 kΩ yap; u’nun 255’e dayandığını ve hedefin tutulamadığını göster.',
      'Toparlanma süresini millis() ile ölçüp yazdır; Ki = 2, 5, 10, 20 için tablo çıkar.',
    ],
  };
}
{
  const rin = par(100e3, 10e6);
  LABS['Tampon op-amp ile yükleme hatasını giderme'] = {
    errors: [
      'Op-ampın eksi girişi çıkışa bağlanmaz → çevrim açık kalır, V_B üst besleme sınırına (≈ 10,5 V) dayanır → OUT ile IN− arasındaki kabloyu tak.',
      'IN+ ile IN− yer değiştirir → pozitif geri besleme olur, çıkış 0 V’ta ya da üst sınırda kilitlenir → bölücü + girişe gitmeli.',
      'LM358 5 V’tan beslenir → giriş ve çıkış ≈ 3,5 V’u geçemez, V_B eksik okunur → 5 V’luk sinyal için +12 V besle.',
      '10 V ve 12 V kaynaklarının GND’leri ayrı kalır → V_B anlamsız bir değer gösterir → ikisini ortak toprağa bağla.',
    ],
    answers: [
      `R_in ile voltmetre paraleli ${f(rin / 1e3, 1)} kΩ’dur; R_th/(R_th + 99 kΩ) ≤ 0,01 için R_th ≤ ${f(rin / 99 / 1e3, 1)} kΩ, yani R1 = R2 ≤ ${f((2 * rin) / 99 / 1e3, 1)} kΩ. Bölücü akımı 50 µA’den ≈ 2,5 mA’e, harcanan güç 0,5 mW’tan ${f(100 / 4, 0)} mW’a çıkar.`,
      `Tampon girişinde hata 50 kΩ/1 GΩ = %0,005, çıkışında 1 Ω/99 kΩ ≈ %0,001; toplam ≈ %0,006’dır. Doğrudan bağlantıdaki %33,6’nın yanında ≈ ${f(33.6 / 0.006 / 1000, 0)} bin kat küçüktür ve LM358’in birkaç mV’luk ofseti bile bundan büyük kalır.`,
      'LM358’in girişi ve çıkışı üst beslemenin ≈ 1,5 V altında sınırlanır: 5 V beslemede 3,5 V’un üstü kesilir ve 0–5 V’luk ADC aralığının %30’u kullanılamaz. MCP6002 gibi rail-to-rail bir op-amp iki uçta da birkaç on mV’a kadar yaklaşır.',
      `Bedeli sürekli besleme akımı (LM358’de ≈ 0,5–1 mA), birkaç mV ofset, op-ampın gürültüsü ve bant sınırıdır; tipik 45 nA giriş akımı 50 kΩ’da ${f(45e-9 * 50e3 * 1e3, 1)} mV ekler. ADC’de kaynak direnci 10 kΩ’u aşıyorsa ya da kanallar hızla değiştiriliyorsa tampon gerekir; yavaş sinyalde A0’a 100 nF koymak çoğu zaman yeterlidir.`,
    ],
    extend: [
      'LM358 yerine MCP6002’yi 5 V ile besle; V_s’yi 0’dan 10 V’a çıkarıp V_B’nin nerede doyduğunu iki op-ampta karşılaştır.',
      'R1 = R2 = 1 MΩ yap; V_B’deki sapmadan op-ampın giriş akımını hesapla.',
      'İki kolun çıkışını A0 ve A1’e bağla; Arduino’ya yük anahtarının konumunu iki okumanın farkından bulduran bir kod yaz.',
    ],
  };
}
{
  const s = (a, b) => ((2.5 * hypot(a, b)) / sqrt(3)) * 1e3;
  LABS['Tolerans taraması: seri üretimden dört bölücü'] = {
    errors: [
      'Tolerans kipi kapalıdır → dört voltmetre de tam 5,00 V gösterir → simülasyon ayarlarından tolerans kipini aç.',
      'Direnç devredeyken Ω kademesiyle ölçülür → hem öteki direnç paralel gelir hem kaynak gerilimi okumayı bozar → bölücüyü kaynaktan ve voltmetreden ayır.',
      'Standart sapmada n’ye bölünür → dört örnekte sonuç %13 küçük çıkar → n − 1 = 3’e böl.',
      'Çıkışın ±%10 oynayacağı sanılır (iki direncin toleransı toplanır) → bant iki kat geniş çizilir → duyarlılık ½ olduğundan en kötü durum ±%5’tir.',
    ],
    answers: [
      `Dört örnekten bulunan s kendisi de rastgele bir büyüklüktür: bağıl belirsizliği ≈ 1/√(2(n − 1)) = %${f(100 / sqrt(6), 0)}. Bu yüzden 113 mV ile 102 mV uyumludur. Belirsizliği %10’a indirmek için ≈ ${f(1 + 1 / (2 * 0.01), 0)}, %5’e indirmek için ≈ ${f(1 + 1 / (2 * 0.0025), 0)} örnek gerekir.`,
      `En kötü durumda sapma ≈ 5 V·½·(0,05 + 0,01) = 150 mV’tur; tam hesapla ${f((10 * 9.5) / 19.6)}…${f((10 * 10.5) / 20.4)} V. İstatistiksel σ = 2,5 V·√(0,05² + 0,01²)/√3 ≈ ${f(s(0.05, 0.01), 0)} mV olur: karesel toplamda büyük tolerans baskındır, yalnız birini iyileştirmek σ’yı %${f((1 - s(0.05, 0.01) / s(0.05, 0.05)) * 100, 0)} azaltır.`,
      `V yalnız ε₂ − ε₁ farkına bağlıdır; iki direnç aynı yöne aynı oranda saparsa oran değişmez ve çıkış 5,00 V kalır. Korelasyon katsayısı ρ ile σ_V = σ₀·√(1 − ρ) olur: ρ = 0,9’da ${f(102.06 * sqrt(0.1), 0)} mV. Aynı gövdedeki direnç ağları bu nedenle bölücüde ayrı dirençlerden iyidir.`,
      `En kötü durum sapması V·½·2t = 5t’dir; ±0,1 V için t ≤ %2. ±%1 metal film seçilir (±50 mV), kalan pay kaynağa ve sıcaklığa ayrılır. ±%5’te örneklerin ancak ≈ %${f((1 - (1 - 0.4) ** 2) * 100, 0)}’ü bandın içinde kalırdı. Ayar potu ek parça, işçilik, titreşim ve zamanla kayma demektir; %1’lik direnç neredeyse aynı fiyata bunların hepsini önler.`,
    ],
    extend: [
      'Mühendislik analizi penceresinde Monte Carlo’yu çalıştır; σ’yı 102 mV ile, en kötü durumu 4,75…5,25 V ile karşılaştır.',
      'R2 yerine 9,1 kΩ + 2 kΩ trimpot koy; dört bölücüyü de 5,00 V’a ayarlamak için gereken aralığı bul.',
      'Oranı 1/2 yerine 1/10 yap (90 kΩ/10 kΩ); duyarlılığın 0,5’ten 0,9’a çıktığını ölçümle göster.',
    ],
  };
}
{
  const d = 0.25;
  const x = 0.5;
  const rip = (5 * (1 - exp(-d * x)) * (1 - exp(-(1 - d) * x))) / (1 - exp(-x));
  LABS['Darbe dalgasında görev oranı, ortalama ve gerçek RMS'] = {
    errors: [
      'İki multimetrenin kademeleri karışır → C üzerinde V∿ yalnız birkaç on mV, darbede V⎓ ≈ 1,25 V gösterir → C’dekini V⎓, darbedekini V∿ yap.',
      'Jeneratörün kayması 0 V’ta kalır → darbe −2,5…+2,5 V olur, V_ort = −1,25 V, V_rms = 2,5 V çıkar → genlik 2,5 V, kayma 2,5 V.',
      'Devre çalışır çalışmaz V_ort okunur → C daha dolmamıştır, değer küçük çıkar → 5τ ≈ 0,5 s bekle.',
      'Osiloskop kanalı AC kuplajdadır → dalga aşağı kayar, tepe 5 V yerine 3,75 V okunur → DC kuplaj seç.',
    ],
    answers: [
      `V_ac,rms = √(V_rms² − V_ort²) = √(2,49² − 1,22²) ≈ ${f(sqrt(2.49 ** 2 - 1.22 ** 2))} V; kuram V_p·√(D(1 − D)) = ${f(5 * sqrt(d * (1 - d)))} V verir. AC kuplajlı gerçek RMS multimetre DC bileşeni atıp bunu, ≈ 2,17 V’u okurdu; yalnız ortalama alıp sinüse göre ölçekleyen ucuz alet ise ≈ ${f(2 * d * (1 - d) * 5 * 1.1107, 2)} V gösterirdi.`,
      `τ = 2T = 20 ms’de tepeden tepeye dalgalanma V_p·D(1 − D)·T/τ ≈ ${f(5 * d * (1 - d) * x, 2)} V olur (üstel hesapla da ${f(rip, 2)} V). Ortalama yine 1,25 V’tur ama üzerine binen dalga ±%19’dur; multimetre titreşir ve bir ADC okuması örnekleme anına göre değişir.`,
      `Yükselme süresi–bant genişliği bağıntısı BW ≈ 0,35/t_r = ${f(0.35, 2)} MHz’tir; bu sınırda ekrandaki süre √2 kat uzun görünür. Hatayı %2’ye indirmek için beş katı, ≈ ${f(5 * 0.35)} MHz seçilir: √(1² + 0,2²) = ${f(sqrt(1.04))} µs okunur.`,
      `V_rms’e: anlık güç v²/R’dir ve ortalaması V_rms²/R = D·V_p²/R olur. 10 Ω’luk ısıtıcıda D = %25 ile ${f(6.25 / 10, 3)} W harcanır; V_ort ile hesaplansaydı ${f(1.5625 / 10, 2)} W, dört kat az bulunurdu. Bu nedenle PWM’de ısıl güç D ile doğru orantılıdır.`,
    ],
    extend: [
      'R ve C’yi 10 kΩ/1 µF yapıp dalgalanmayı ölç; formülün τ ≈ T’de ne kadar saptığını bul.',
      'Darbeyi 220 Ω’lu bir LED’e ver; %10 ve %50 görevde ortalama akımı eşitleyip parlaklık ve direnç ısınmasını karşılaştır.',
      'Arduino ile darbeyi 5 kHz’de örnekleyip V_ort, V_rms ve D’yi hesaplayan bir yazılım RMS metresi yaz.',
    ],
  };
}
{
  const f0 = 159.155;
  const [x1, x2] = [(sqrt(13) - 3) / 2, (sqrt(13) + 3) / 2];
  LABS['Wien ağı: f₀’da 1/3 kazanç ve sıfır faz'] = {
    errors: [
      'V₁ olarak jeneratöre yazılan 5 V (tepe), V₂ olarak multimetrenin RMS değeri alınır → |H| 0,333 yerine 0,236 çıkar → ikisini de aynı aletle RMS olarak ölç.',
      'Seri kolda R ile C paralel bağlanır → çıkış hiçbir frekansta 1/3 tepesi yapmaz → üst kol R + C seri, alt kol R ∥ C olmalı.',
      'C’ler 100 nF yerine 10 nF takılır → tepe 1,59 kHz’e kayar, 159 Hz’de |H| ≈ 0,1 okunur → üstündeki 104 kodunu denetle.',
      'Çıkışa düşük dirençli bir yük bağlanır → alt kolun R’si küçülmüş gibi olur, tepe kazancı düşer → yük ≥ 1 MΩ ya da izleyici kullan.',
    ],
    answers: [
      `|H| = 1/(3√2) için ωRC − 1/(ωRC) = ±3 olmalı; kökler ωRC = (√13 ∓ 3)/2 = ${f(x1, 3)} ve ${f(x2, 3)}, yani f₁ ≈ ${f(x1 * f0, 1)} Hz, f₂ ≈ ${f(x2 * f0, 0)} Hz. Bant genişliği 3f₀ ≈ ${f(3 * f0, 0)} Hz, Q = f₀/BW = 1/3’tür: çok geniş, seçiciliği düşük bir süzgeç.`,
      `1/H = 1 + Z_s·Y_p = 1 + (R + 1/(jωC))(1/R + j2ωC) = 4 + j(2ωRC − 1/(ωRC)). Sanal kısım ωRC = 1/√2’de sıfırlanır: tepe f₀/√2 ≈ ${f(f0 / Math.SQRT2, 1)} Hz’e iner, kazanç 1/4 (−12 dB) olur. Osilatör yapılırsa yükseltecin kazancı 3 yerine 4 olmalıdır.`,
      'Kazanç 3’ün altındaysa çevrim kazancı 1’den küçük olur, salınım söner; üstündeyse genlik her turda büyür ve kırpılır. Bu yüzden 3’ten biraz büyükle başlanır, genlik artınca kazanç düşürülür: lamba (ısınınca direnci artan) toprağa giden R_g kolunda, ters-paralel diyotlar ise R_f’nin bir bölümüne paralel konur.',
      `4f₀’da simülatörün geri fark yöntemi (periyotta 40 adım) frekansı ≈ %0,8 büyük gösterir, |H|’yi ≈ %0,6 düşürür. Osiloskop ve multimetrenin ≈ 0,9 MΩ’luk ortak yükü ≈ %0,15 ekler; ikisi 0,208 → 0,207’yi açıklar. Gerçek devrede asıl neden ±%10’luk film kondansatörlerdir: 4f₀’da ≈ %7–8’lik sapma yapabilirler.`,
    ],
    extend: [
      'TL072 ile kazancı 3,1 olan evirmeyen kat ve iki 1N4148 ekleyip Wien osilatörünü kur; frekansı 159 Hz ile karşılaştır.',
      'Bode taramasıyla 10 Hz–3 kHz arasında |H| ve fazı çiz; fazın 0°’yi kestiği frekansı oku.',
      'İki R’yi ortak eksenli iki potansiyometreyle değiştir; f₀’ı 100 Hz–1 kHz arasında gezdirip tepe kazancının 1/3’te kaldığını göster.',
    ],
  };
}
{
  LABS['Hareketli ortalama FIR süzgeci: adım ve dürtü cevabı'] = {
    errors: [
      'Jeneratörün kayması 0 V’ta kalır → A0 en çok 2,5 V görür, kod 512 eşiğini geçemez ve seri monitör boş kalır → kayma 2,5 V, genlik 2,5 V.',
      'Seri monitör hızı 115200 seçilir → anlamsız karakterler gelir → bu kod 9600 baud kullanır.',
      'toplam değişkeni int yapılıp N büyütülür (ör. 64) → 64·1023 = 65472, int’e sığmaz ve çıkış eksiye döner → long kullan.',
      'Örnekleme delay(10) ile yapılır → hesap ve yazdırma süresi eklenir, T_s 10 ms’yi aşar, rampa uzar → millis() tabanlı zamanlamayı koru.',
    ],
    answers: [
      'DC kazanç H(0) = Σh[n]’dir: sabit bir giriş ancak toplam 1 ise değişmeden çıkar. Toplam örneğin 1,25 olsaydı 1023’lük giriş ≈ 1279’a çıkar, ADC ölçeğini aşardı; 0,5 olsaydı yarıya inerdi. Bu yüzden katsayılar N’ye bölünerek normalleştirilir.',
      `Basamaklar tam 1023/8 = ${f(1023 / 8, 3)} olur: 127,875; 255,75; 383,625; … 1023. Tamsayı bölme kesirleri attığı için s[n] en çok 0,875 sayım düşük, h[n] ise 127/128 arasında oynar. float ile bütün h[n]’ler eşitlenir ve kesme gürültüsü kaybolur.`,
      'H(z) = (1/N)(1 − z⁻ᴺ)/(1 − z⁻¹) olur: özyinelemeden gelen z = 1 kutbunu paydaki sıfır tam götürür ve geriye N terimli toplam kalır. Dürtü girdiğinde y 1/N’ye çıkar, N örnek sonra −x[n − N] terimi onu tam sıfırlar. Koddaki toplam değişkeni zaten böyle çalışır; tamsayı olduğu için hata birikmez, float’ta yuvarlama hatası birikebilir.',
      'Sıfırlar k·f_s/N’dedir: k·100/N = 50 → N = 2k. En küçük N = 2’dir, her çift N (8 de) 50 Hz’i söndürür. Ancak 50 Hz tam f_s/2’dedir ve 100 Hz’lik harmoniği 0 Hz’e katlanıp DC hata olarak kalır; bu yüzden f_s’yi yükseltmek ya da analog süzgeç eklemek gerekir.',
      `h[n], orta noktası (N − 1)/2 çevresinde simetriktir; bu yüzden H = |H|·e^(−jπf(N − 1)T_s) yazılır ve faz frekansla doğrusaldır. Grup gecikmesi bütün frekanslarda (N − 1)·T_s/2 = 3,5·10 = ${f(35, 0)} ms’dir: dalganın biçimi bozulmaz, yalnız gecikir.`,
    ],
    extend: [
      'Aynı veriye y += (x − y)/8 üstel süzgecini de uygula; iki adım cevabını seri çizicide üst üste göster.',
      'Jeneratörü 5, 12,5 ve 20 Hz sinüs yapıp çıkış genliğini yazdır; kuramsal |H(f)| ile karşılaştır.',
      'Ortalama yerine 5 örnekli ortanca (medyan) süzgeci yaz; tek örneklik bir darbe gürültüsünde iki süzgecin çıkışını karşılaştır.',
    ],
  };
}
{
  const H = (fr, R) => {
    const w = 2 * PI * fr;
    const zp = cx.div([1, 0], [1 / R, w * 1e-6]);
    return cx.abs(zp) / cx.abs(cx.add([52, w * 0.1], zp));
  };
  const fc = 1 / (2 * PI * sqrt(1e-7));
  const thdB = (m, k) => {
    let s = 0;
    for (let n = 3; n < 200; n += 2) s += 1 / (n * n * (1 + (n / k) ** (2 * m)));
    return sqrt(s * (1 + (1 / k) ** (2 * m))) * 100;
  };
  LABS['Kare dalgadan sinüs: LC süzgeçle temel harmoniği ayıklama'] = {
    errors: [
      'R_yük takılmaz → süzgeç neredeyse kayıpsız rezonatör olur, kenarlarda büyük çınlama ve 10 V’a yakın genlik görülür → 330 Ω’u bağla.',
      'Çıkışın tepe değeri temel bileşen sanılır → 6,09 V yerine 5,6 V bulunur → 3. harmonik tepeyi bastırır; temel genliği FFT ile oku.',
      'Jeneratör sinüste unutulur → çıkış zaten sinüstür, süzgecin işi görünmez → dalga biçimini kare yap.',
      'L ile C yer değiştirir → devre yüksek geçiren olur, kenarlar sivri darbe olarak çıkar → bobin seri, kondansatör yüke paralel olmalı.',
    ],
    answers: [
      'Kare dalga yarım periyot ötelenince işareti değişir: x(t + T/2) = −x(t). Bu simetride çift harmoniklerin iki yarısı birbirini götürür, yalnız tekler kalır. %25 görevde genlik sin(nπ/4)/n ile orantılıdır: n = 4, 8, 12… sıfırlanır, buna karşılık 2, 6, 10. harmonikler ve DC bileşen ortaya çıkar.',
      `Süzgeç harmonikleri sıfırlamaz, zayıflatır: 3. harmonik hâlâ temelin %12’sidir. THD’nin %1’in altına inmesi için Butterworth süzgeçte kesim temel frekansın 1–1,2 katına konursa 3. derece ≈ %${f(thdB(3, 1), 1)}–${f(thdB(3, 1.2), 1)} verir, yetmez; 4. derece %${f(thdB(4, 1), 1)}–${f(thdB(4, 1.2), 2)} verir ve yeterlidir.`,
      'Toplam, süreksizlikte noktasal olarak değil ortalama karesel hatada yakınsar. Harmonik sayısı arttıkça aşımın genişliği 1/N ile daralır ama yüksekliği sıçramanın ≈ %9’unda kalır; enerjisi sıfıra gittiği için RMS hata yok olur. Gerçek süzgeçte kesim yumuşak olduğundan bu aşım yerine sönümlü çınlama görülür.',
      `Rezonansta çıkışı yalnız Q belirler: 330 Ω’da temel ≈ ${f(6.366 * H(fc, 330), 1)} V iken 1 kΩ’da ≈ ${f(6.366 * H(fc, 1000), 1)} V, yük çıkınca kuramsal ≈ ${f(6.366 * H(fc, 1e9), 0)} V olur. Ayrıca faz −90° dolayında hızla değişir, L ve C’nin toleransı genliği oynatır. Bu yüzden f₀, temelin belirgin üstünde seçilir.`,
      `İkinci derece süzgeç f₀’ın üstünde (f/f₀)² ile bastırır: f₀ = 1 kHz, anahtarlama 20 kHz ise 20² = 400 kat (≈ ${f(dB(400), 0)} dB). 50 Hz’lik temel ise yalnız ≈ %0,25 değişir ve yükten etkilenmez. f₀ ikisinin ortasında (en az on kat uzakta) seçilince hem dalgalanma küçülür hem rezonans uyarılmaz.`,
    ],
    extend: [
      'Aynı süzgeci iki kez art arda kur; FFT ile THD’yi ölç ve %12’den ne kadara indiğini yaz.',
      'Jeneratörü %25 görevli darbeye al; FFT’de 4. harmoniğin kaybolduğunu, 2.’nin çıktığını göster.',
      'Arduino ile 50 Hz sinüs PWM (SPWM) üret, uygun L ve C ile süzüp çıkışın THD’sini ölç.',
    ],
  };
}
{
  const [wz, wp] = [1000, 11000];
  const gd = (fr) => {
    const w = 2 * PI * fr;
    return -1e6 * (1 / wz / (1 + (w / wz) ** 2) - 1 / wp / (1 + (w / wp) ** 2));
  };
  const am = (1 - sin(PI / 3)) / (1 + sin(PI / 3));
  const a5 = 500 / 10500;
  LABS['Faz ilerletici (lead) ağ: Bode genlik ve faz ölçümü'] = {
    errors: [
      'R1 ile R2 yer değiştirir → α = 0,91 olur, faz en çok ≈ 3°’de kalır → 10 kΩ kondansatörün paralelinde, 1 kΩ çıkış–GND arasında olmalı.',
      'C, R1’e değil R2’ye paralel bağlanır → ağ geciktiriciye döner, çıkış girişten geri kalır → C’yi R1’in iki ucuna tak.',
      'Fazın işareti ters yorumlanır → ilerleme gecikme sanılır → çıkışın sıfır geçişi girişten önceyse (solda) faz artıdır.',
      'Düşük frekansta CH2 aynı V/bölmede bırakılır → 0,18 V’luk sinyalde sıfır geçişi okunamaz → CH2’yi 50 mV/bölmeye al.',
    ],
    answers: [
      `Yük R_L, R2’ye paralel gelir: sıfır (R1C) yerinde kalır ama α küçülür, kutup yukarı kayar. R_L = 1 kΩ’da α = ${f(a5, 3)}, f_p ≈ ${f(159.155 / a5 / 1e3, 1)} kHz, f_m ≈ ${f(159.155 / sqrt(a5), 0)} Hz olur. Girişte de ağ yüksek frekansta yalnız R2 kadar (1 kΩ) direnç gösterir; tampon, tasarlanan α ve f_m’nin kaynak ve yükten bağımsız kalmasını sağlar.`,
      `α = (1 − sin 60°)/(1 + sin 60°) = ${f(am, 4)}: R1 = 10 kΩ ile R2 ≈ ${f((am * 1e4) / (1 - am), 0)} Ω. Bedeli DC’de ${f(-dB(am), 1)} dB zayıflatmadır. 60°’nin üstünde α hızla küçüldüğü için daha fazla ilerleme iki kademeyle sağlanır.`,
      'Lead ağda sıfır orijine yakın (−1000 s⁻¹), kutup daha soldadır (−11000 s⁻¹); açısı her frekansta artıdır ve kök yer eğrisini sola çeker. Lag ağda kutup orijine yakın, sıfır soldadır; faz eksidir, buna karşılık alçak frekans kazancını artırıp kalıcı hatayı küçültür.',
      `DC zayıflatması α, denetçide 1/α kazançla geri alınır; o zaman yüksek frekans kazancı 1/α = ${f(11, 0)} kat (${f(dB(11), 1)} dB) olur. Ağ türev alıcı gibi davrandığından ölçüm gürültüsü bu kadar büyüyerek eyleyiciye gider; kutup, büyümeyi sınırlamak için konur.`,
      `Faz f_m’de tepe yaptığı için dφ/dω = 0’dır: grup gecikmesi f_m’de sıfırdır. Altında eksidir (200 Hz’te ≈ ${f(gd(200) / 1e3, 2)} ms, yani zarf öne çekilir), üstünde artıya geçer (2 kHz’te ≈ +${f(gd(2000), 0)} µs). Ölçümde f_m’nin iki yanındaki fazların farkı Δω’ya bölünerek bulunur.`,
    ],
    extend: [
      'Bode taramasıyla 10 Hz–5 kHz eğrilerini çıkar; f_z ve f_p’yi asimptotların kesişiminden oku.',
      'Çıkışa 1 kΩ yük bağla, sonra araya TL072 izleyici koy; φ_max’ın değişimini iki durumda ölç.',
      'R1 = 1 kΩ, R2 = 10 kΩ + 100 nF seri ile bir lag ağı kur; fazın eksiye döndüğünü ve α’yı ölç.',
    ],
  };
}
{
  const z = 0.154;
  const d = (2 * PI * z) / sqrt(1 - z * z);
  LABS['Süspansiyonun elektriksel benzeşimi: RLC ile sönüm seçimi'] = {
    errors: [
      'Anahtarın anlamı ters alınır → sert ayarda %61 aşım beklenir → anahtar kapalı = R_b köprülü = yumuşak; açık = sert.',
      'Jeneratörün 50 Ω’u ve bobinin 10 Ω’u hesaba katılmaz → ζ = 0,089 ve %75 aşım hesaplanır, ölçüm uymaz → toplam direnci (142 Ω) kullan.',
      'Kare dalga frekansı 2 Hz yerine 50 Hz yapılır → salınım sönmeden yeni kenar gelir, tepeler düzensizleşir → 2 Hz’e dön.',
      'Çıkış bobin ya da direnç üzerinden alınır → konuma değil hıza ya da ivmeye karşılık gelen eğri görülür → CH2 kondansatörün ucunda olmalı.',
    ],
    answers: [
      `b = 2ζ·√(k·m) = 0,6·√(20000·300) ≈ ${f(0.6 * sqrt(6e6), 0)} N·s/m. Sönümsüz frekans √(k/m)/(2π) ≈ ${f(sqrt(20000 / 300) / (2 * PI), 1)} Hz’tir; binek araçlarda aranan yumuşaklık budur. Elektriksel modelde karşılığı aynı ζ’yı veren R = 0,6·461 ≈ ${f(0.6 * 461.3, 0)} Ω’dur.`,
      'Seri devrede bütün dirençlerden aynı akım geçer ve hepsi enerji harcar; sönümü toplam direnç belirler. Kuvvet–gerilim benzeşiminde bu, kuvveti uygulayan kaynağın kendi iç sürtünmesidir: süspansiyonda lastiğin, burçların ve bağlantıların amortisöre eklenen sönümü.',
      `ζ > 1’de iki gerçel kutuptan biri orijine yaklaşır (≈ −1/(RC)); kondansatör büyük R üzerinden yavaş dolar, yani tekerlek yerine geç döner. Kritik sönüm toplam 2√(L/C) ≈ ${f(2 * 461.27, 0)} Ω’da olur; amortisöre ${f(2 * 461.27 - 60, 0)} Ω düşer.`,
      `Tepeler e^(−ζω₀t) zarfındadır ve aralarında T_d = 2π/(ω₀√(1 − ζ²)) vardır: δ = ζω₀T_d = 2πζ/√(1 − ζ²), ters çevrilince ζ = δ/√(4π² + δ²). ζ = 0,154 için δ ≈ ${f(d, 2)}, yani %61’lik ilk tepeyi ≈ %${f(61.3 * exp(-d), 0)}’lük ikincisi izler; tepeler son değerden (5 V) ölçülmelidir.`,
      'Yüksek hızda, virajda, ani fren ve kalkışta, ağır yükte sert ayar seçilir: gövde yatması, dalması azalır ve teker yerden kopmaz. Bozuk yolda düşük hızda yumuşak ayar darbeyi süzer. Uyarlamalı sistemler bunu saniyede yüzlerce kez, ivme ölçerlere bakarak yapar.',
    ],
    extend: [
      'R_a yerine 1 kΩ potansiyometre koy; aşımı %5’e ayarla ve direnci ζ = 0,69’dan hesapladığınla karşılaştır.',
      'Basamak yerine 10–200 Hz sinüs ver; 73 Hz çevresindeki rezonansı iki ayarda ölç (kasisli yol benzetimi).',
      'Arduino ile bir MOSFET’i sürüp R_b’yi basamaktan 5 ms sonra devreye alan “uyarlamalı” ayarı dene; aşımı karşılaştır.',
    ],
  };
}
{
  const r = 93 / 15.836;
  const pp = (m) => 409 / sqrt(1 + r ** (2 * m));
  LABS['Örtüşme önleyici RC süzgeç: 93 Hz parazitin 7 Hz’e katlanması'] = {
    errors: [
      '“Süzgeç baypas” anahtarının konumu karışır → süzgeçli diye 409 sayım yazılır → anahtar açık = süzgeç devrede.',
      'Jeneratör kayması 0 V’tur → sinüsün alt yarısı 0’da kırpılır ve A0’a eksi gerilim gider → kaymayı 2,5 V yap.',
      'Görünen 7 Hz osiloskopta aranır → bulunamaz, kod hatalı sanılır → 7 Hz yalnız örneklerde vardır; osiloskop gerçek 93 Hz’i gösterir.',
      'Seri monitör 115200’de açılır → bozuk karakterler çıkar → 9600 seç.',
      'İlk saniyenin satırı kaydedilir → C dolarken pp büyük çıkar → ikinci pencereden sonraki değerleri al.',
    ],
    answers: [
      `409 sayımı 1’in altına indirmek için |H(93 Hz)| ≤ 1/409 gerekir; f/f_c = ${f(r, 2)}. Butterworth’te 3. derece ≈ ${f(pp(3), 1)} sayım, 4. derece ≈ ${f(pp(4), 1)} sayım bırakır: dördüncü derece (iki Sallen–Key katı) gerekir. f_s’yi yükseltmek aynı sonucu daha ucuza verir.`,
      `Nyquist 500 Hz’e çıkar; 93 Hz artık 93 Hz olarak görünür ve yazılımda süzülebilir. Katlanma sınırı ≈ 990 Hz’e taşındığından aynı RC orada ≈ ${f(990 / 15.8, 0)} kat bastırır. Bedeli on kat veri, bellek ve işlem yükü, daha yüksek akım ve ADC çevrimine ayrılan sürenin 10 ms’den 1 ms’ye inmesidir.`,
      'Periyotta tam iki örnek alınır ve bunlar hep aynı fazdadır: +A·sin φ, −A·sin φ. Örnekler sıfır geçişine denk gelirse (φ = 0) hepsi orta değerdir, sinyal görünmez; tepeye denk gelirse tam genlik okunur. Bu yüzden koşul f_s = 2f değil, f_s > 2f’tir.',
      `Modülatör sinyalden yüzlerce kat hızlı örnekler, katlanma bandı modülatör frekansının çevresine taşınır. Örneğin 256 kat aşırı örneklemede orası bant kenarının ≈ 511 katıdır; tek RC orada ≈ ${f(dB(511), 0)} dB bastırır. Aradaki bölgeyi çip içindeki keskin sayısal süzgeç temizler, sonra örnek hızı düşürülür.`,
      `14 pF’lık örnekleme sığası ≈ 12 µs’de kaynak direncinden dolmalıdır: 10 kΩ’da τ = 0,14 µs, hata yoktur; 1 MΩ’da τ = 14 µs olur ve önceki kanalın farkının ≈ %${f(exp(-12 / 14) * 100, 0)}’si kalır. Burada 1 µF’lık C yükü hemen sağladığından 10 kΩ sorun çıkarmaz; kanal değiştirirken ilk okumayı atmak da yardımcı olur.`,
    ],
    extend: [
      'TL072 ile iki katlı 4. derece Sallen–Key süzgeç kur; süzgeçli pp’nin birkaç sayıma indiğini göster.',
      'Koddaki T_s’yi 1 ms yap; aynı 93 Hz için yazılan f değerinin 93’e döndüğünü doğrula.',
      'Örnekleme anlarına 0–2 ms rastgele kayma ekle; örtüşen 7 Hz’in tek bir frekans olmaktan çıkıp yayıldığını gözle.',
    ],
  };
}
{
  const e0 = 8.854e-12;
  const c0 = (b) => ((2 * PI * e0) / log(b / 10)) * 1e12;
  const ci = ((2 * PI * e0 * 2.1) / log(1.05)) * 1e9;
  LABS['Kapasitif sıvı seviye sensörü: eş eksenli silindirin sığası'] = {
    errors: [
      'ln yerine log₁₀ kullanılır → C₀ 305 yerine 703 pF hesaplanır, h eksi çıkar → doğal logaritma ile hesapla.',
      'C_x’e 3,86 µF ya da pF girilir → V_R ya kaynağa eşit ya sıfıra yakın olur → yarı dolu değer 3,86 nF = 0,00386 µF’tır.',
      'V_R multimetresi V⎓ kademesindedir → 0 V okunur → V∿ seç.',
      'Formülde tepe 5 V ile RMS V_R birlikte kullanılır → C ≈ %30 küçük bulunur → V’yi de RMS (3,54 V) al.',
    ],
    answers: [
      `b = 11 mm olur: C₀ = 2πε₀/ln(1,1) ≈ ${f(c0(11), 0)} pF, yani ${f(c0(11) / c0(12), 2)} kat. Aralık küçüldükçe sıvı kılcallıkla aralıkta tutunur ve gerçek seviyeyi izlemez, kir ya da kabarcık köprü kurar, eksen kaçıklığı sığayı değiştirir; pratikte 1–2 mm’nin altına inilmez.`,
      `Su iki elektrotu dirençle kısa devre eder; ölçülen artık sığa olmaz ve elektroliz elektrotu aşındırır. Yalıtılınca suyun kendisi dış elektrot gibi davranır, ölçülen sığa yalnız kaplamanınkidir: 0,5 mm PTFE (ε_r ≈ 2,1) için ≈ ${f(ci, 1)} nF/m. Yine h ile doğrusaldır ve suyun ε_r’sinden bağımsızdır.`,
      `Kablo sığası sensöre paralel gelir: 100 pF, ≈ ${f((0.1 / (7.41 - 0.305)) * 100, 1)} cm’lik sahte seviye demektir ve kablo oynadıkça değişir. Koruma elektrodu (kablo ekranı) bir izleyiciyle iç iletkenle aynı gerilimde tutulur; aralarında gerilim farkı olmadığından ekran sığasından akım geçmez.`,
      'V_R = V·R/√((R + R_g)² + X_C²)’dir: C küçükken C ile orantılı artar, X_C R’ye yaklaştıkça doyar (dolu tankta X_C ≈ 21,5 kΩ, R = 10 kΩ). Doğrusal çıkış için R çok küçük seçilir ya da op-amplı akım–gerilim çevirici kullanılır; RC salınıcısında frekans değil periyot (T ∝ RC) seviyeyle doğrusaldır.',
      `Tabana, hep sıvı içinde kalan kısa bir referans elektrot konur; C_x/C_ref oranında ε_r’nin değişimi büyük ölçüde sadeleşir. Etanolde ε_r ≈ −%0,6/°C değişir: 10 °C’lik ısınmada düzeltme yapılmazsa yarı dolu tankta seviye ≈ ${f(((24.3 * 0.06) / 23.3) * 50, 0)} cm eksik okunur.`,
    ],
    extend: [
      '74HC14 ile RC salınıcı kur, C_x’i zamanlama kondansatörü yap; periyodu h’ye karşı çizip doğrusallığı göster.',
      'V_R’yi diyotlu tepe algılayıcıyla doğrultup Arduino A0’dan oku; seviyeyi yüzde olarak LCD’ye yazdır.',
      'Etanol yerine ε_r = 2,2 yağ için C_x değerlerini hesaplayıp devreye gir; V_R değişiminin kaç kat azaldığını bul.',
    ],
  };
}
{
  const mu0 = 4e-7 * PI;
  const skin = (fr) => sqrt(1.72e-8 / (PI * fr * mu0)) * 1e3;
  LABS['Ferrit çubuklu bobin: Ampère yasasıyla tasarım ve reaktans ölçümü'] = {
    errors: [
      'Çubuğun etkin geçirgenliği yerine malzemenin μ_r’si (ör. 2000) kullanılır → L 20 kat büyük hesaplanır → açık çubukta μ_e ≈ 100 al.',
      'Alan hesabında çap yarıçap yerine konur → A ve L dört kat büyük çıkar → A = π·(5 mm)² = 78,5 mm².',
      'I, V_şönt’ün kendisi sanılır → |Z| on kat yanlış bulunur → I = V_şönt/10 Ω.',
      'V_L jeneratör ucundan (şönt dahil) ölçülür → |Z| ≈ %2–3 büyük çıkar → multimetreyi yalnız bobinin iki ucuna bağla.',
      'Multimetreler V⎓’de kalır → 0 V okunur → V∿ kademesini seç.',
    ],
    answers: [
      'Uçlarda alan çizgileri dağılır ve eksendeki alan yarıya iner; formül ise alanı boydan boya sabit sayar. Nagaoka katsayısı K bu kaybı düzeltir: l = d’de K ≈ 0,69, bu çubuktaki l = 5d’de ≈ 0,92’dir. L_gerçek = K·L_formül; ferrit çubukta uç etkisi ayrıca μ_e’nin içine girer.',
      `L ∝ μN² olduğundan aynı A ve l için N = 200·√(100/2000) ≈ ${f(200 * sqrt(0.05), 0)} sarım yeter. Tel boyu ve R_w yaklaşık dörtte birine iner, dışarıya kaçak alan kalmaz; ama kapalı çekirdek daha düşük akımda doyar.`,
      `B = 0,503·I olduğundan I_max = 0,3/0,503 ≈ ${f(0.3 / ((mu0 * 100 * 200) / 0.05), 2)} A. Üstünde μ_e çöker, L küçülür ve akım hızla artar. Bu deneydeki tepe akım ≈ ${f(0.04471 * Math.SQRT2 * 1e3, 0)} mA’dir, sınırın yaklaşık onda biri.`,
      `Deri kalınlığı bakırda 1 kHz’te ≈ ${f(skin(1e3), 1)} mm, 200 kHz’te ≈ ${f(skin(2e5), 2)} mm’dir: 0,3 mm’lik telin direnci 200 kHz’in üstünde artmaya başlar. Sarımlar arası sığa L ile paralel rezonansa girer; örneğin 10 pF ile ≈ ${f(1 / (2 * PI * sqrt(7.9e-3 * 10e-12)) / 1e3, 0)} kHz’te |Z| tepe yapar, üstünde bobin kondansatör gibi davranır.`,
      'Orta dalgada dalga boyu 200–550 m’dir; tel anten çok kısa kalır, bu yüzden dalganın manyetik alanı toplanır. Çubuk akıyı içine çekip e = 2πf·μ_e·N·A·B’yi yaklaşık μ_e katına çıkarır, L ise değişken kondansatörle istasyona rezonansa getirilir. Çubuğun yönü alımı değiştirdiği için girişim de azaltılabilir.',
    ],
    extend: [
      'Bobine paralel 330 nF bağla; gerilimin tepe yaptığı rezonansı (≈ 3,1 kHz) arayıp L’yi bu yoldan yeniden hesapla.',
      'N = 300 için L ve R_w’yi hesaplayıp bobin özelliklerine gir; |Z|’nin 2,25 kat arttığını doğrula.',
      'Şönt yerine bobine seri ayarlı bir direnç koyup V_R = V_L olduğu değeri bul; |Z|’yi hesapsız oku.',
    ],
  };
}
{
  const err = (fr) => {
    const X = 2 * PI * fr * 2;
    return X / hypot(X, 133);
  };
  LABS['Akım trafosu (SCT-013-000) ile AC yük akımını yalıtımlı ölçme'] = {
    safety: [
      'Bu deney 12 V’luk trafoyla yapılır. Şebeke kablosunda ölçüm yapılacaksa kıskaç yalnız yalıtımı sağlam tek iletkene, enerji kesikken takılır; pano içini yetkili kişi açar.',
      'Primerden akım geçerken sekonder (yük direnci) açık bırakılmaz: uçlarda tehlikeli gerilim oluşabilir. R_b değiştirilecekse önce yük akımı kesilir.',
      '4 Ω’luk yük ≈ 31 W harcar ve yakacak kadar ısınır; tel sargılı direnci havalı bir yere koy, dokunma.',
    ],
    errors: [
      'Kıskaç hem gidiş hem dönüş telini sarar → akılar birbirini götürür, V_b ≈ 0 okunur → yalnız tek iletkeni geçir.',
      'Multimetre V⎓’dedir → 0 V görülür → V∿ kademesini seç.',
      'R_b takılmadan yük çalıştırılır → sekonder açık kalır, çekirdek doyar, uyarı çıkar → R_b’yi yüke enerji vermeden önce bağla.',
      'Şönt okuması doğrudan amper sanılır → 0,279 V, 0,279 A diye yazılır → 0,1 Ω’da 1 mV = 10 mA, yani 2,79 A’dir.',
    ],
    answers: [
      `Amper-sarım ikiye katlanır: I₂ = 2·I₁/2000 ve V_b 46 mV’tan ≈ ${f(2 * 46, 0)} mV’a çıkar. Küçük akımlarda çıkış ADC’nin birkaç sayımına düştüğünden, iletkeni n kez geçirip sonucu n’ye bölmek duyarlığı parasız artırır; ölçüm aralığı aynı oranda daralır.`,
      'Gidiş ve dönüş akımları eşit ve zıt olduğundan toplam akı sıfırdır, V_b ≈ 0 okunur. Akımın bir kısmı toprağa kaçarsa fark kalır: kaçak akım rölesi faz ve nötrü aynı çekirdekten geçirir, fark 30 mA’e yaklaşınca sekonderde oluşan gerilim açtırma bobinini çalıştırır.',
      `5 V ile GND arasına 2 × 10 kΩ bölücü ve orta noktaya 10 µF konur; R_b’nin bir ucu bu 2,5 V’a, öteki A0’a bağlanır. 30 A’de V_b = 30·33/2000 = ${f((30 * 33) / 2000, 3)} V (RMS), tepeden tepeye ${f(((30 * 33) / 2000) * 2 * Math.SQRT2, 2)} V → ≈ ${f((((30 * 33) / 2000) * 2 * Math.SQRT2 * 1023) / 5, 0)} sayım. Aynı devre 100 A’de ≈ 4,7 V ile hâlâ sığar.`,
      'Primer akımını yük belirler, trafo değiştiremez. Sekonder kısa devreyken I₂ akıyı dengeler, çekirdekte gerilim ve akı küçüktür; açıkken bütün amper-sarım mıknatıslamaya gider, çekirdek doyar ve akının hızlı geçtiği anlarda çok yüksek sivri gerilim doğar. Gerilim trafosu ise gerilim kaynağıdır: açık devre güvenlidir, kısa devrede akımı yalnız küçük iç direnci sınırlar.',
      `Mıknatıslanma endüktansı L_m sekonderde yüke paraleldir ve akımın bir bölümünü çalar: oran X_m/√(X_m² + R²) ile azalır, R sargı ve yük direncinin toplamıdır. Örnek olarak L_m = 2 H, R = 133 Ω alınırsa 50 Hz’te hata %${f((1 - err(50)) * 100, 1)}, 5 Hz’te %${f((1 - err(5)) * 100, 0)} olur; ayrıca faz kayması doğar. R_b’yi küçük tutmak hatayı azaltır.`,
    ],
    extend: [
      'Ofset bölücüsü ekleyip Arduino ile RMS akımı hesaplat; multimetredeki değerle karşılaştır.',
      'Yükü 2 Ω, 4 Ω, 8 Ω ve 16 Ω yapıp V_b–I₁ doğrusunu çiz; eğimden N’yi bul.',
      'Faz ve dönüş telini birlikte geçirip araya 1 kΩ’luk “kaçak” yolu ekle; fark akımını ölçen bir kaçak akım algılayıcı kur.',
    ],
  };
}
{
  const q = 1.602e-19;
  LABS['Hall etkili akım ölçümü: ACS712 ile elektromıknatıs akımı'] = {
    errors: [
      'Program, şalter kapalıyken başlatılır → 0,3 A “sıfır” sayılır, sonraki okumalar 0,3 A eksik çıkar → açılışta iki şalter de açık olsun.',
      'Yük akımı ACS712’nin IP+/IP− uçlarından geçirilmez → OUT hep 2,5 V kalır → sensör yüke seri bağlanmalı.',
      'Kodda 20 A modelinin 0,100 V/A’i kullanılır → akım 1,85 kat büyük yazılır → 05B için 0,185 V/A.',
      'IP+ ile IP− ters bağlanır → akım eksi görünür → kabloları değiştir ya da işareti kodda çevir.',
    ],
    answers: [
      `V_H = I·B/(n·q·t), n ile ters orantılıdır. Bakırda n ≈ 8,5·10²⁸ m⁻³: föydeki 1 mA, 50 mT, 1 µm için yalnız ≈ ${f((1e-3 * 0.05) / (8.5e28 * q * 1e-6) * 1e9, 1)} nV; n = 10²² m⁻³’lük yarı iletkende ${f(((1e-3 * 0.05) / (1e22 * q * 1e-6)) * 1e3, 1)} mV. Katsayının işareti taşıyıcının türünü gösterir: eksi elektron (n tipi), artı delik (p tipi).`,
      `0,6 A’de şöntte ${f(0.6 * 0.1 * 1e3, 0)} mV düşer ve ${f(0.36 * 0.1 * 1e3, 0)} mW harcanır; yalıtım yoktur, bu yüzden toprak tarafına konur ya da INA219 gibi fark yükselteci gerekir. 60 mV, ADC’de yalnız ${f((0.06 * 1023) / 5, 0)} sayımdır. ACS712’nin iç yolu ≈ 1,2 mΩ’dur ve yük devresi Arduino’dan yalıtılmıştır; buna karşılık gürültüsü ve sıfır kayması daha büyüktür.`,
      'Hava aralığındaki manyetik basınç B²/(2μ₀)’dır; kuvvet F = B²·A/(2μ₀). Demir doymadıkça B ∝ N·I olduğundan F ∝ I². Fiziksel olarak akım hem alanı hem de karşı demirdeki mıknatıslanmayı artırır, ikisinin çarpımı kareyi verir: akım yarıya inince tutma kuvveti dörtte bire düşer.',
      `Çıkış sıfır akımda 2,5 V’tadır; AREF = 2,5 V’ta artı akımların hepsi ölçek dışına taşar. Önce 2,5 V’luk kayma çıkarılıp fark yükseltilmelidir (ör. 10 kat → 2,6 mA/sayım). 16 bitlik ADS1115, ±4,096 V aralığında 0,125 mV/sayımla ${f((0.125 / 185) * 1e3, 1)} mA’e iner; bu noktada sınır, sensörün ≈ 20 mV’luk gürültüsüdür ve ortalama almak gerekir.`,
      'Bobinde ½·L·I² enerji depolanmıştır; akım aniden kesilmek istenirse v = L·di/dt yüzlerce volta çıkar, şalter kontağında ark oluşur ya da transistör delinir. Paralel (ters yönde) diyot akıma kapalı bir yol verir, gerilimi ≈ 0,7 V’ta tutar ve enerji sargı direncinde ısıya döner; mıknatıs bu yüzden biraz geç bırakır.',
    ],
    extend: [
      'Aynı yüke seri INA219 ekle; iki sensörün okumalarını ve gürültüsünü seri çizicide karşılaştır.',
      'ACS712 çıkışını ADS1115’e bağla; 0,3 A’in okunan değerini ve çözünürlüğünü 10 bitlik ölçümle karşılaştır.',
      'Mıknatısları IRLZ44N ve PWM ile sür (serbest geçiş diyotuyla); ortalama akımı görev oranına karşı çiz.',
    ],
  };
}

// ====================================================================== Güç elektroniği, makineler ve kontrol (çıkmış soru projeleri)
{
  const Vp = 230 * Math.SQRT2;
  const idc = (fr, C) => {
    let i = 0.014;
    for (let k = 0; k < 60; k++) i = 4 * fr * C * (Vp - (5.7 + 220 * i + 1.4));
    return i;
  };
  const i0 = idc(50, 220e-9);
  const irms = 0.01582;
  const pTot = 5.7 * i0 + 220 * i0 * i0 + 1.4 * i0 + 100 * irms * irms + (230 * 230) / 1e6;
  LABS['Kapasitif besleme: X2 kondansatörün yer değiştirme akımıyla LED sürme'] = {
    safety: [
      'Devrenin her noktası şebekeye doğrudan bağlıdır, yalıtım yoktur: 8,7 V’luk çıkışa dokunmak da öldürücü olabilir. Bu föy yalnız simülasyon içindir; gerçek devre ancak eğitmen gözetiminde, ayırma trafosu, sigorta ve kapalı yalıtkan kutuyla kurulur.',
      'Osiloskop, Arduino ya da bilgisayar USB’si devreye bağlanmaz: topraklı alet şebekeyi kısa devre eder.',
      'Fiş çekildikten sonra X2 yüklü kalabilir; 1 MΩ boşaltma direncinin 1–2 s çalışmasını bekle ve dokunmadan önce ölç.',
      'C yalnız X2 sınıfı, R_s alev almaz (tercihen sigortalı) tip olmalıdır.',
    ],
    errors: [
      'I_LED tek bir anda okunur → 13,9 mA yerine oynayan değerler yazılır → birkaç periyodun ortalamasını al.',
      '“1 mV = 10 µA” dönüşümü unutulur → V_Rs = 1,59 V, 1,59 A sanılır → 100 Ω’a böl: 15,9 mA.',
      'C_X2 0,22 yerine 2,2 µF girilir → akım on katına çıkar, LED’ler ve zener yanar → değeri µF olarak denetle.',
      'LED dizisinden biri ters çevrilir → I_LED = 0 olur, bütün akım zenere gider ve V_dc ≈ 12 V’a yükselir → LED yönlerini düzelt.',
      'Hesapta V_dc′ yerine V_dc yazılır → köprünün 1,4 V’u unutulur → V_dc′ = V_dc + 2V_D.',
    ],
    answers: [
      'Tellerde yük bir plakaya gelirken ötekinden aynı miktarda yük ayrılır; dielektrikten yük geçmez. Plakalar arasındaki alan E = v/d değiştiği için yer değiştirme akımı i_D = ε·A·dE/dt = (εA/d)·dv/dt = C·dv/dt doğar ve tam teldeki iletim akımına eşittir. Böylece Ampère yasası devrenin her kesitinde aynı akımı görür.',
      `Görünür güç S = 230 V·15,8 mA ≈ ${f(230 * irms, 1)} VA; LED’lere giden 5,7 V·${f(i0 * 1e3, 1)} mA ≈ ${f(5.7 * i0 * 1e3, 0)} mW’tır. R_s, köprü, R_LED ve 1 MΩ ile toplam ≈ ${f(pTot, 2)} W çekilir: güç faktörü ≈ ${f(pTot / (230 * irms), 2)}. Gerilimin neredeyse tamamı kondansatörde, akımdan 90° geride olduğu için güç tepkindir.`,
      'X2, şebeke darbelerine (kV düzeyi) göre sınanır ve delinince kendini onararak açık kalacak biçimde yapılır. Sıradan bir film kondansatör sürekli 230 V AC’de iyonlaşmayla yıpranır, kısa devre olabilir: 325 V tepe yalnız 100 Ω üzerinden köprüye gelir, amperlerce akım LED’leri ve direnci yakar, yangın çıkarabilir.',
      `I = 4fC(V_p − V_dc′) frekansla orantılıdır: 60 Hz’te ≈ ${f(idc(60, 220e-9) * 1e3, 1)} mA, yani %${f((idc(60, 220e-9) / i0 - 1) * 100, 0)} fazla. 120 V’luk 60 Hz şebekede ise V_p yarıya indiği için akım ≈ ${f(4 * 60 * 220e-9 * (120 * Math.SQRT2 - 10) * 1e3, 1)} mA’e düşer ve C büyütülür.`,
      'Trafo olmadığından çıkışın iki ucu da köprünün X2’siz AC ucundan en çok ≈ 10 V uzaktadır. Fişin yönü bilinmediği için bu uç nötr de faz da olabilir; fazsa 8,7 V’luk çıkışın tamamı toprağa göre 230 V’tadır. Bilgisayarın USB eksi ucu toprağa bağlıdır: Arduino bağlanınca faz, köprü diyodu ve USB üzerinden kısa devre olur; kart ve bilgisayar yanar, dokunan çarpılır.',
    ],
    extend: [
      'Mühendislik analizi penceresinde C_X2’ye ±%10 tolerans verip LED akımının dağılımını çıkar.',
      '0,47 µF ve sekiz LED’lik dizi için V_dc′ ve I_dc’yi yeniden hesaplayıp zeneri buna göre seç; simülasyonla doğrula.',
      'Aynı LED akımını 12 V trafo + köprü + direnç ile sağlayan yalıtımlı sürümü kur; güç faktörünü ve verimi karşılaştır.',
    ],
  };
}
{
  const P = (n, rs = 0.2, rp = 0.5) => {
    const z = (8 + rs) / (n * n);
    const i = 5 / Math.SQRT2 / (50 + rp + z);
    return (i / n) ** 2 * 8 * 1e3;
  };
  const z1 = 8.2 / 0.25;
  LABS['Trafo ile empedans uydurma: 8 Ω hoparlöre en çok güç'] = {
    errors: [
      'Trafo ters takılır (n = 2) → hoparlör primerden 2 Ω görünür, güç 58’den ≈ 9 mW’a düşer → çok sarımlı taraf jeneratöre.',
      'P = V²/8’de tepe gerilim kullanılır → güç iki kat çıkar → multimetrenin RMS değerini kullan.',
      'n ile n² karışır → 8/50 = 0,16 oranı seçilir, güç düşer → n = √(8/50) = 0,4.',
      'Jeneratörde DC kayma bırakılır → primer yalnız sargı direnciyle sınırlı DC akım çeker, çekirdek doyar → kaymayı 0 V yap.',
    ],
    answers: [
      `Tüp yüksek gerilim, düşük akım verir ve çıkışı kΩ düzeyindedir; ayrıca anot akımının DC bileşeni hoparlöre verilemez. Trafo ikisini birden çözer: n = √(8/5000) = ${f(sqrt(8 / 5000), 2)}, yani ${f(1 / sqrt(8 / 5000), 0)}:1 düşürücü trafo 8 Ω’u 5 kΩ gösterir.`,
      'Uydurmada gücün yarısı kaynağın iç direncinde ısınır. Ses yükselteci geri beslemeyle 0,1 Ω’un altında çıkış direncine sahiptir; yükü uydurmaz, ona gerilim uygular. Böylece verim yükselir, frekans cevabı hoparlör empedansının değişiminden etkilenmez ve düşük direnç koni salınımını frenler (sönüm katsayısı). Gücü iç direnç değil besleme gerilimi ve akım sınırı belirler.',
      `L_m, kaynak direnci ile yansıyan yükün paralelini şöntler: f_L = (50,5 ∥ ${f(z1, 1)})/(2πL_m) = ${f(par(50.5, z1), 1)}/(2π·2) ≈ ${f(par(50.5, z1) / (4 * PI), 1)} Hz. Bu modelde L_m büyük olduğundan 50 Hz’te bile kayıp görülmez; 50 mH’lik küçük bir trafoda aynı hesap ≈ ${f(par(50.5, z1) / (2 * PI * 0.05), 0)} Hz verir ve baslar kesilir.`,
      `Uzun hatta kaybı akım belirler. 100 W, 8 Ω’da ${f(sqrt(100 / 8), 1)} A, 100 V hatta 1 A’dir: aynı kabloda I²R kaybı ${f(100 / 8, 1)} kat azalır. Her hoparlörün trafosundaki kademe gücünü belirler (ör. 10 W → 1 kΩ) ve hoparlörler empedans hesabı yapmadan paralel eklenir.`,
      `Sargı dirençleri iki tarafa eklenir: yansıyan yük (R_s + 8)/n², kaynak 50 + R_p olur. Akım eşitliği n_opt = √(8,2/50,5) = ${f(sqrt(8.2 / 50.5), 3)} verir; dirençsiz ${f(sqrt(8 / 50), 3)}’e çok yakındır. Asıl etki güçtedir: n = 0,4’te 62,5 mW yerine ${f(P(0.4), 1)} mW alınır.`,
    ],
    extend: [
      'Jeneratörün önüne 100 Ω ekleyip R_kaynak = 150 Ω yap; yeni n_opt’u hesapla ve en yakın iki oranı ölç.',
      'Bode taramasıyla 0,1 Hz–5 kHz arasında hoparlör gerilimini çiz; alt kesimi 1,6 Hz ile karşılaştır.',
      'LM386 ile aynı hoparlörü trafosuz sür; aynı girişte yük gücünü ve kaynaktan çekilen gücü karşılaştır.',
    ],
  };
}
{
  const E0 = 4.762;
  LABS['DC motorda dinamik frenleme: zıt EMK ve fren direnci'] = {
    errors: [
      'E oturmadan frene geçilir → başlangıç hızı küçük kalır, sonraki değerler kurama uymaz → sürüşte 5τ ≈ 10 s bekle.',
      '“Fren direnci bağlı” anahtarı açık unutulur → fren yapılmaz, E 40 s’lik τ ile iner → fren deneyinde anahtarı kapat.',
      'Süper kondansatör ters takılır → eşdeğer devre bozulur, parça zarar görür → (+) ucu R_a tarafında olmalı.',
      'I_a’nın frende eksi çıkması bağlantı hatası sanılır → oysa makine artık üreteçtir → eksi işaret fren momentidir, not et.',
      'Yarı logaritmik çizimde ilk birkaç yüz ms atlanır → eğim küçük bulunur → 0, 2 ve 5 s noktalarını birlikte kullan.',
    ],
    answers: [
      'T = K·I = K²·ω/(R_a + R_fren): moment hızla orantılıdır ve ω → 0’da kaybolur, bu yüzden hız üstel azalıp sıfıra yalnız yaklaşır. Tam durdurmak ve durmuş hâlde tutmak için mekanik fren, ters akım ya da konum denetimi gerekir.',
      'Dinamik frende enerji dirençte ısıya döner; her koşulda çalışır. Rejeneratif frende akım kaynağa geri verilir: E kaynak geriliminden büyük olmalı ya da köprü yükseltici gibi anahtarlanmalı, kaynak da enerjiyi kabul edebilmelidir (dolu akü edemez). Araçlar ikisini birlikte kullanır; geri alınamayan bölüm dirence gider.',
      `Uygulanan gerilim ters çevrilince zıt EMK ona eklenir: I = −(V + E)/R_a = −(5 + 4,76)/2 ≈ −${f((5 + E0) / 2, 1)} A; kalkışta ise V/R_a = 2,5 A’dir. E ≈ V olduğu için oran ≈ 2’dir. Bu akım seri dirençle sınırlanır ve motor durunca besleme kesilmezse motor ters yöne döner.`,
      `Kinetik enerji hız karesiyle büyür ve birkaç saniyede ısıya döner. Bu küçük motorda 11,3 J’dür; 200 tonluk bir trenin 20 m/s’deki enerjisi ½·2·10⁵·20² = ${f(0.5 * 2e5 * 400 / 1e6, 0)} MJ’dür, 20 s’de durursa ortalama ${f(40 / 20, 0)} MW eder. Asansörde de sık duruşlar direnci hiç soğutmaz.`,
      `R_B = K²/B, viskoz sürtünmenin elektriksel karşılığıdır: üzerindeki E²/R_B = ${f((E0 * E0) / 40, 2)} W, mekanik kayıp B·ω²’dir. B → 0’da R_B sonsuz olur, τ = R_B·C de sonsuza gider ve motor kuramsal olarak hiç durmaz; gerçekte kuru sürtünme ve hava direnci onu sonlu sürede durdurur.`,
    ],
    extend: [
      'R_fren’i 1 Ω, 3,3 Ω ve 10 Ω yapıp τ_fren’i ölç; τ–(R_a + R_fren) doğrusunu çiz.',
      'Fren direncine PWM’li MOSFET ekle; görev oranıyla fren momentini ayarla ve hızın doğrusal azalmasını sağla.',
      'E’yi Arduino ile okuyup hız 200 dev/dk’nın altına inince mekanik freni (bir röle) çeken kodu yaz.',
    ],
  };
}
{
  const Ry = 1 / (1 / 47 + 1 / 15);
  const Eh = (V, Rs) => (V * Ry) / (Ry + Rs);
  const eA = Eh(12, 5.72);
  const eB = Eh(10.93, 1.02);
  const need = (10.7 / Ry) * 1.02 + 10.7;
  const rpm = (e) => ((e / 0.05) * 60) / (2 * PI);
  LABS['Reostatik mi, gerilimle mi? DC motor hız denetiminin karşılaştırılması'] = {
    errors: [
      'B yönteminde baypas anahtarı kapatılmadan gerilim 10,93 V’a indirilir → hız A’dan da düşük çıkar → önce R_seri’yi köprüle.',
      'E oturmadan okunur → anahtar değişiminden hemen sonra eski değere yakın görülür → 5τ (≈ 0,2 s) bekle.',
      'Hız E yerine besleme geriliminden hesaplanır → R_a düşümü atlanır, yükteki hız büyük çıkar → ω = E/K.',
      'Verim E·I/(V·I) ile bulunup sürtünme payı ayrıca eklenir → iki kez sayılır → bu modelde E²/R_y toplam mekanik güçtür.',
      '10 000 µF ters takılır → bozulur → (+) ucu E düğümünde olmalı.',
    ],
    answers: [
      `Yarı iletken anahtar yokken gerilimi düşürmenin en sağlam yolu, kontaktörlerle devreye alınan direnç kademeleriydi. Bedeli ısıydı: burada ağır yükte verim yalnız %67’dir. Kıyıcı aynı işi %90’ın üstünde verimle, kademesiz yapar, frende enerjiyi hatta geri verir ve kontak bakımı istemez.`,
      `Düşümün nedeni I·R_a’dır. IR kompanzasyonunda ölçülen akımla V = V₀ + I·R_a yapılır: ağır yükte 10,70 V’luk E için besleme 10,93’ten ≈ ${f(need, 2)} V’a çıkarılır. Takometreli PI denetimde hız doğrudan ölçülür ve kalıcı hata sıfırlanır; ısınınca R_a değiştiği için bu yol daha doğrudur.`,
      'ω = (V − I·R_a)/(Kφ): V anma değerindeyken uyarma akımı azaltılırsa φ küçülür, hız artar. Moment T = Kφ·I olduğundan aynı akımda moment aynı oranda düşer; P = T·ω yaklaşık sabit kalır (sabit güç bölgesi). Uyarma tamamen kesilirse hız tehlikeli biçimde yükselir, bu yüzden uyarma kaybı koruması konur.',
      `Kalkışta E = 0’dır ve akımı yalnız dirençler sınırlar: 12/1,02 ≈ ${f(12 / 1.02, 0)} A. 3 A için toplam 12/3 = 4 Ω, yani R_seri ≈ ${f(4 - 1.02, 0)} Ω gerekir. Motor hızlandıkça E büyüdüğünden direnç kademe kademe çıkarılır; 4,7 Ω ile kalkış akımı ${f(12 / 5.72, 1)} A’dir.`,
      `Motor doğrusu ω = V/K − R·T/K², yük doğrusu T = b·ω (b = K²/R_y = ${f((0.0025 / Ry) * 1e3, 2)}·10⁻³ N·m·s) çizilir; kesişim çalışma noktasıdır. A’da T ≈ ${f(((0.05 * eA) / Ry) * 1e3, 0)} mN·m, ω ≈ ${f(eA / 0.05, 0)} rad/s (${f(rpm(eA), 0)} dev/dk); B’de ≈ ${f(((0.05 * eB) / Ry) * 1e3, 0)} mN·m, ${f(eB / 0.05, 0)} rad/s (${f(rpm(eB), 0)} dev/dk). B’nin doğrusu 5,6 kat daha yatıktır.`,
    ],
    extend: [
      'B yönteminde ağır yüke geçince gerilimi 11,66 V’a çıkar; hızın hafif yüktekiyle aynı kaldığını göster.',
      'Besleme yerine IRLZ44N ve PWM kullan; aynı hız için kaynaktan çekilen ortalama gücü A yöntemiyle karşılaştır.',
      'E’yi bölücüyle Arduino’ya verip PI ile PWM’i ayarlayan hız denetimi kur; yük anahtarı kapanınca toparlanma süresini ölç.',
    ],
  };
}
{
  const im = (L, D = 0.25, R = 5.5, V = 12, vd = 0.45, T = 1e-3) => {
    const a1 = exp((-D * T * R) / L);
    const a2 = exp((-(1 - D) * T * R) / L);
    return ((-vd / R) * (1 - a2) + (V / R) * (1 - a1) * a2) / (1 - a1 * a2);
  };
  const Lc = root(im, 2e-4, 2.2e-2);
  LABS['PWM ile motor akımı: serbest geçiş diyotu ve akım dalgalanması'] = {
    errors: [
      'Görev oranı ile D karıştırılır → %75’te akımın artması beklenir, oysa düşer → P-MOSFET kapı LOW’da iletir: D = 1 − görev oranı.',
      'Diyot ters takılır → MOSFET açılınca 12 V doğrudan toprağa kısa devre olur → katot drain düğümüne bakmalı.',
      'Jeneratörün kayması 0 V’ta kalır → kapı en çok 6 V’a çıkar, MOSFET hiç kesime girmez, akım ≈ 2,2 A’de sabit kalır → kayma 6 V, genlik 6 V.',
      'Akım şönt yerine motor üzerinden okunur → 4 kat büyük değer yazılır → 1 Ω’luk şöntte 1 V = 1 A.',
    ],
    answers: [
      `Dönen rotor E üretir: I_ort = (D·V − (1 − D)·V_D − E)/R. D = 0,5’te pay 5,78 V’tur; E = 5 V olsaydı akım 1,05’ten ${f((5.775 - 5) / 5.5, 2)} A’e düşerdi. Yüksüz motor E ≈ ortalama gerilime kadar hızlanır; geriye yalnız sürtünmeyi karşılayan küçük akım kalır.`,
      `20 kHz’in üstü duyulmaz ve ΔI ∝ 1/f olduğundan dalgalanma, moment titreşimi ve bakır kaybı azalır (1 kHz’teki 141 mA, 20 kHz’te ≈ ${f(141 / 20, 0)} mA). Çok yüksek frekansta ise her periyotta tekrarlanan anahtarlama ve kapı sürme kaybı frekansla büyür, girişim artar, ölü zamanın payı yükselir.`,
      `Diyotta (1 − D)·I·V_D = 0,5·1,05·0,45 ≈ ${f(0.5 * 1.05 * 0.45, 2)} W harcanır. R_DS(on) = 20 mΩ’luk MOSFET’te bu ≈ ${f(0.5 * 1.05 ** 2 * 0.02 * 1e3, 0)} mW’a iner. Bedeli ikinci kapı sürücüsü, ölü zaman ve hafif yükte akımın ters dönmemesi için akım izlemedir.`,
      'Aynı koldaki üst ve alt MOSFET birlikte iletirse kaynak kısa devre olur (shoot-through). Kesime geçiş kapı yükü boşalana kadar yüzlerce ns sürdüğünden, biri kapandıktan sonra öteki 0,5–1 µs beklemeyle açılır; bu arada akım gövde diyotlarından akar.',
      `Akımın dip değeri sıfıra inmelidir: periyodik üstel çözümde i_min = 0, D = 0,25 ve R = 5,5 Ω için L ≈ ${f(Lc * 1e3, 2)} mH verir. L bundan küçükse kesimin sonunda diyot söner ve akım süreksizleşir. 22 mH bunun ≈ ${f(22e-3 / Lc, 0)} katıdır; dönen motorda E akımı daha hızlı söndürdüğünden sınır yükselir.`,
    ],
    extend: [
      'Motoru dönen gerçek model ayarına alıp (ya da seri 5 V kaynakla E’yi taklit ederek) ortalama akımın düşüşünü ölç.',
      'L_a’yı 1 mH yap; D = 0,25’te akımın süreksizleştiğini ve drain geriliminin sıfıra yaklaştığı aralığı osiloskopta göster.',
      'Jeneratör yerine Arduino D9 ve NPN’li kapı sürücü kullan; potansiyometreyle akımı 0,3–1,8 A arasında ayarla.',
    ],
  };
}
{
  const kt = 60 / (2 * PI * 920);
  const D3 = 0.694;
  const kv = 7481 / (0.985 * D3 * 16 - 12.61 * 0.21);
  LABS['Fırçasız motorun KV sabitini yük altında ölçme (920KV, 4S)'] = {
    safety: [
      'Gerçek motorda pervane 7000 dev/dk’nın üstünde döner: ilk denemeleri pervanesiz yap; pervaneyle çalışırken motoru sağlam bir tezgâha bağla, pervane düzleminden uzak dur ve gözlük tak.',
      'LiPo pil kısa devrede ya da delinince yanar: ucu açık kablo bırakma, seri sigorta kullan, yanmaz torbada ve başında durarak şarj et.',
    ],
    errors: [
      'ESC açılışta 1000 µs görmeden gaz verilir → silahlanmaz, motor dönmez → setup() içindeki 1000 µs + 1,5 s beklemeyi koru.',
      'KV = n/V_m diye hesaplanır → R_m·I düşümü atlanır, ≈ 760’tan 690’a, gazla azalan değerler çıkar → E = V_m − I·R_m kullan.',
      'Kademe değişir değişmez okunur → devir oturmadan alınan n küçük, I büyük çıkar → 3 s’lik adımın sonunda oku.',
      'V_pil yerine etiketteki 16 V yazılır → üst kademede sonuç ≈ %2 küçük çıkar → ESC kartındaki anlık pil gerilimini kullan.',
    ],
    answers: [
      'Sensörsüz ESC rotor konumunu boştaki fazın zıt EMK’sının sıfır geçişinden bulur; E ∝ n olduğundan duran motorda sinyal yoktur. Kalkışta önce iki faza akım verilip rotor bilinen konuma çekilir, sonra artan frekansla kör (açık çevrim) döndürülür; EMK ölçülebilir olunca kapalı çevrime geçilir. Ağır yükte titreme bu aşamada olur.',
      `Düşük KV, yüksek K_t demektir: aynı moment daha az akımla üretilir, I²·R_m kaybı düşer. Büyük ve yavaş pervane ise daha çok havayı daha az hızlandırdığı için watt başına itkisi yüksektir (itki m·v, güç m·v² ile artar). İkisi birleşince toplam verim yükselir; yüksek KV küçük ve hızlı pervane ister.`,
      `Kayıpsız dönüşümde E·I = T·ω; E = n/KV ve ω = 2πn/60 yazılırsa K_t = T/I = 60/(2π·KV) = ${f(kt * 1e3, 1)}·10⁻³ N·m/A bulunur. Üst kademede T = K_t·(12,61 − 0,5) ≈ ${f(kt * 12.11, 3)} N·m eder.`,
      `Ölçülen V_pil kullanılırsa etkilemez: sarkma V_m’yi, n’yi ve I’yı birlikte düşürür, n/(V_m − I·R_m) aynı kalır. Sarkma yok sayılıp 16 V yazılırsa üst kademede KV ≈ ${f(kv, 0)}, yani ≈ %${f((1 - kv / 920) * 100, 0)} küçük çıkar.`,
      'Fırçalı motorda komütasyonu fırça ve kolektör yapar: sürtünür, kıvılcım çıkarır, aşınır ve toz bırakır. Fırçasızda sargılar durur, akımı MOSFET’ler yönlendirir; ömrü yatak belirler, ısı dış gövdeden kolay atılır, daha yüksek devir, verim ve güç yoğunluğu elde edilir. Bedeli elektronik sürücüdür.',
    ],
    extend: [
      'Kademelere 1250 ve 1850 µs ekle; beş noktadan E–n doğrusunun eğimiyle KV’yi en küçük karelerle bul.',
      '7035 pervaneyle aynı gazlarda n ve I’yı ölç; pervane değişse de KV’nin ≈ 920 kaldığını göster.',
      'İtki değerini akım ve gerilimle birleştirip her kademede gram/watt hesapla; en verimli gazı bul.',
    ],
  };
}
{
  const ch = (Eb, R = 10.2, vd = 0.85) => {
    const Vm = 15 * Math.SQRT2;
    const E = Eb + 2 * vd;
    const t = Math.asin(E / Vm);
    return { a: 180 - 2 * t * DEG, i: (2 * Vm * cos(t) - E * (PI - 2 * t)) / (PI * R), pk: (Vm - E) / R };
  };
  const [c12, c14] = [ch(12), ch(14.4)];
  LABS['Doğrultuculu akü şarj cihazı: iletim açısı ve şarj akımı'] = {
    safety: [
      'Kurşun-asit akü şarj olurken hidrojen çıkarır: havalandırılmış yerde, kıvılcımdan uzakta çalış; bağlantıları akım kesikken yap.',
      'Akünün kutuplarını iki kez denetle ve (+) uca seri sigorta koy: ters bağlantıda köprü ve direnç saniyeler içinde yanar.',
      'Bu devrede gerilim sınırı yoktur; akü 14,4 V’a ulaşınca şarjı elle ya da bir kontrol devresiyle kes.',
    ],
    errors: [
      'I_ort, RMS multimetresinden alınır → 268 yerine 396 mA yazılır, şarj süresi üçte bir kısa hesaplanır → yük (Ah) için ortalama değeri kullan.',
      'Köprüde bir diyot ters takılır → yarım periyotta kaynak kısa devre olur, tepe akım çok büyür → dört diyodun yönünü denetle.',
      'Osiloskobun GND’si trafo ucuna bağlanır → bir diyot köprülenir, dalga bozulur → GND köprünün eksi ucunda olmalı.',
      'V_D = 0 alınır → iletim açısı 111°, akım ≈ %36 büyük hesaplanır → iki diyodun 1,7 V’unu E’ye ekle.',
    ],
    answers: [
      `E = 14,4 + 1,7 = 16,1 V olur: iletim açısı ${f(c12.a, 0)}°’den ${f(c14.a, 0)}°’ye, I_ort 268 mA’den ≈ ${f(c14.i * 1e3, 0)} mA’e iner. Akü doldukça akım kendiliğinden yaklaşık yarıya düşer ve hızlı gaz çıkışı önlenir. Ama sıfırlanmaz; uzun süre bağlı bırakılacaksa kesici ya da yüzdürme (float) gerilimi gerekir.`,
      `Direnç akımı 1,57 W’ı ısıtarak sınırlar; akünün aldığı 3,22 W’ın yanında verim ancak ≈ %${f((3.22 / (3.22 + 1.57 + 1.7 * 0.268)) * 100, 0)}’dir. AC tarafa seri bobin gerilimi tepkin olarak düşürür: enerji depolanıp geri verilir, yalnız sargı direnci ısınır. Akım da daha uzun süre akar, tepe/ortalama oranı küçülür. Bedeli ağırlık ve düşük güç faktörüdür.`,
      `Kondansatör tepeye (≈ 19,5 V) dolduğu için diyotlar yalnız kısa bir doldurma anında iletir. R_s üzerinden akü akımı sürekli olur ve ≈ 0,5–0,6 A’e çıkar; ama 1000 µF ile iletim açısı ≈ 46°’ye iner ve diyot tepe akımı ≈ 3,4 A olur. Akü zaten yükü depoladığından şarj cihazında bu süzgece gerek yoktur.`,
      `Trafo ve diyotlar RMS akımla ısınır, aküyü ise ortalama akım doldurur. Oran 396/268 = ${f(396 / 268, 2)}’dir: 268 mA için sargı 396 mA’e göre seçilir, S = 15·0,396 = ${f(15 * 0.396, 1)} VA gerekir, oysa aküye 3,2 W gider. Darbeler daraldıkça (dolu akü, büyük C) oran daha da büyür.`,
      `Ters akü kaynakla aynı yönde toplanır; köprü diyotları onu R_s üzerinden sürekli boşaltır. Tepe akım (21,2 + 12 − 1,7)/10,2 ≈ ${f((21.21 + 12 - 1.7) / 10.2, 1)} A’dir, R_s’de onlarca watt harcanır ve direnç yanar. Koruma: seri sigorta ile akü uçlarına ters paralel güç diyodu (ters bağlantıda sigortayı attırır) ya da P-MOSFET’li ters kutup koruması.`,
    ],
    extend: [
      'LM393 ve bölücüyle akü 14,4 V’a ulaşınca röleyle şarjı kesen, 13 V’ta yeniden başlatan devreyi ekle.',
      'R_s’yi 4,7 Ω ve 22 Ω yap; I_ort, I_tepe ve R_s gücünü tabloya yazıp oranların R’den bağımsız kaldığını göster.',
      'INA219 ile akımı okuyup Ah’i toplayan Arduino kodu yaz; 1,2 Ah’e kaç saatte ulaşılacağını tahmin ettir.',
    ],
  };
}
{
  LABS['RC faz kaydırmalı tristör dimmer (ısıtıcı güç ayarı)'] = {
    safety: [
      'Deney 24 V’luk trafoyla yapılır. Aynı devre 230 V’ta doğrudan kullanılamaz: parçaların gerilimi yetmez ve kapı devresi şebekeye bağlı kalır.',
      'R_yük tam açıkken 1,2 W’a yakın harcar ve ısınır; 5 W’lık tel sargılı direnç kullan, çalışırken dokunma.',
    ],
    errors: [
      'Tristörün anot ve katodu ters takılır → hiç tetiklenmez, V_yük = 0 → katot toprak/yük dönüş tarafında, kapı onun yanında olmalı.',
      'D_r ters takılır → C_t pozitif alternansta ≈ 0,7 V’ta kenetlenir, tristör tetiklenmez ya da kararsız tetiklenir → anodu toprak, katodu C_t tarafında olmalı.',
      'R_min konmadan pot %0’a getirilir → kapı akımı sınırsız kalır, 2N5060’ın kapısı yanar → 4,7 kΩ’u potla seri tut.',
      'α, tam periyot 180° sayılarak hesaplanır → 62° yerine 31° bulunur → 50 Hz’te 20 ms = 360°, 1 ms = 18°.',
      'V_ort multimetresi V∿’da bırakılır → RMS ile aynı büyüklük sanılır → R_ort–C_ort çıkışını V⎓ ile oku.',
    ],
    answers: [
      'Kapı–katot eklemi yalnız pozitif yönde iletir: C_t’yi üstten ≈ 0,8 V’ta tutar ama negatif alternansta boşaltamaz. C_t eksi yüklü kalır ve eşiğe çıkmak için önce bu yükü yenmek zorundadır; tetikleme gecikir. Simülasyonda D_r’siz pot %15’te V_ort 7,8 V’tan 0,7 V’a iner, %30’da tristör hiç tetiklenmez. Kullanılabilir pot aralığı daralır ve kapı ters gerilim sınırı aşılabilir.',
      'α büyüdükçe v_C eşiğe alternansın sonunda, eğimi neredeyse sıfırken değer: I_GT’deki, sıcaklıktaki ya da gerilimdeki küçük oynama açıyı onlarca derece değiştirir veya tetiklemeyi tümden kaçırtır. Rampa–eşik yönteminde rampa her sıfır geçişinde sıfırlanıp sabit eğimle yükselir; α denetim gerilimiyle doğrusal değişir ve 180°’ye kadar kararlı kalır.',
      'Bobin akımı gerilim sıfırdan geçtikten sonra da sürdürür; akım tutma değerinin altına inene kadar tristör iletimde kalır ve yüke negatif gerilim uygulanır, V_ort düşer. Yüke ters paralel serbest geçiş diyodu bu akımı üstlenir: tristör sıfır geçişinde söner, yük gerilimi ≈ −0,7 V’ta kalır ve akım daha düzgün olur.',
      'Isıtıcının ısıl zaman sabiti saniyelerdir; birkaç alternans açık, birkaç alternans kapalı çalışması sıcaklıkta görülmez. Sıfırda anahtarlamada dik kenar ve yüksek dereceli harmonik oluşmaz, girişim azdır. Faz kontrolünde akım kesik sinüstür: tek harmonikler ve düşük güç faktörü doğar; bu devre gibi yarım dalgada ayrıca trafoyu doyuran DC bileşen vardır.',
      `50 Hz’te 20 ms = 360° olduğundan 0,5 ms ${f((0.5 / 20) * 360, 0)}°’dir. α ≈ 62°’de bu, V_ort’ta ±${f((33.94 * (cos((53 * PI) / 180) - cos((71 * PI) / 180))) / (4 * PI), 1)} V’a kadar fark yapabilir; ölçülen 8,00 V ile kuramdaki 7,67 V arasındaki fark bu payın içindedir. Osiloskopta tek periyot yerine birkaç periyodun ortalaması alınmalıdır.`,
    ],
    extend: [
      'Triyak BT136 ve diyak DB3 ile iki alternansta çalışan sürümü 24 V’ta kur; aynı α’da yük gücünün iki katına çıktığını göster.',
      'Yüke seri 100 mH bobin ekle; akımın alternans sonunda ne kadar sarktığını ölç, sonra serbest geçiş diyodunu tak.',
      'Tetiklemeyi Arduino’ya yaptır: sıfır geçişini algıla, α’yı potansiyometreden okuyup gecikmeyle MOC3021’i sür.',
    ],
  };
}
{
  const h = (n, R, fr) => {
    const w = 2 * PI * fr * n;
    return R / hypot(R + 5, w - 1 / (w * 1e-5));
  };
  const v1 = (R, fr) => (48 / PI) * h(1, R, fr);
  const thd = (R) => {
    let s = 0;
    for (let n = 3; n < 400; n += 2) s += (h(n, R, 50) / n) ** 2;
    return (sqrt(s) / h(1, R, 50)) * 100;
  };
  const q = (R) => sqrt(1e5) / (R + 5);
  const ph = atan((100 * PI - 1 / (100 * PI * 1e-5)) / 105) * DEG;
  LABS['Rezonans süzgeçli H-köprü evirici: kareden sinüse'] = {
    errors: [
      'İkinci kolun kapıları da jeneratöre bağlanır → iki kol birlikte aynı tarafa geçer, yükte gerilim oluşmaz → ikinci kol, birinci kolun çıkışından (ters sinyalle) sürülmeli.',
      'Aynı kolun iki MOSFET’i birlikte iletir (P ve N kapıları ayrı sürülürken yanlış faz) → kaynak kısa devre olur → P ve N kapıları aynı düğümde olmalı.',
      'C_r 16 V’luk elektrolitik seçilir → 46 V tepe ve ters gerilimle bozulur → 100 V’luk film kondansatör kullan.',
      'Osiloskobun toprak ucu B çıkışı yerine kaynağın eksisine bağlanır → CH1 ±12 V yerine 0–12 V, CH2 kaymalı görünür → toprak ucunu ikinci kolun çıkışına (B) tak.',
    ],
    answers: [
      `Simülatörün geri fark yöntemi bobini, frekansı (ωh)²/3 kadar yüksekmiş gibi hesaplar: 150 Hz’te ωh = ${f(2 * PI * 150 * 5e-4, 2)}, yani ≈ %${f(((2 * PI * 150 * 5e-4) ** 2 / 3) * 100, 0)}. X₃ büyür, 3. harmonik ≈ %8 küçük çıkar; bozulmanın çoğu 3. harmonikten geldiği için THD %4,5’ten ≈ %4,1’e iner. Kare kenarların 0,5 ms’ye yuvarlanması da üst harmonikleri azaltır.`,
      `Seri devrede Q = √(L/C)/(R + R_L): 47 Ω’da ${f(q(47), 1)}, 100 Ω’da ${f(q(100), 1)}, 200 Ω’da ${f(q(200), 1)}; THD sırasıyla ≈ %${f(thd(47), 1)}, %${f(thd(100), 1)}, %${f(thd(200), 1)}. Harmoniği R ile X_n’nin oranı bastırdığı için hafif yükte süzme bozulur. Ağır yükte ise V_C tepesi ≈ ${f(v1(47, 50) / 47 / (100 * PI * 1e-5), 0)} V’a çıkar, 100 V’luk sınıra dayanır.`,
      'SPWM’de harmonikler anahtarlama frekansının çevresine taşınır; 1 H yerine birkaç mH ve birkaç µF yeter, süzgeç temelden uzakta olduğu için yük değişiminden az etkilenir. Genlik modülasyon indeksiyle, frekans yazılımla ayarlanır. Bedeli yüksek anahtarlama kaybı, ölü zaman ve denetim devresidir.',
      `Sabit L ve C’de frekans f₀’ın %10 üstüne çıkarsa V₁ ≈ ${f(v1(100, 50.33 * 1.1), 1)} V, altına inerse ≈ ${f(v1(100, 50.33 * 0.9), 1)} V olur (rezonansta ${f(v1(100, 50.33), 2)} V): ≈ %13–16 düşüş. Q büyüdükçe düşüş artar; L ve C’nin ±%10 toleransı da aynı etkiyi yapar, bu nedenle devre ayarlanmalıdır.`,
      `Yaklaşık evet: 50 Hz, f₀’ın biraz altında kaldığından akım gerilimden ${f(abs(ph), 1)}° öndedir ve anahtarlama anında tepe 145 mA’in yalnız birkaç mA’i akar (sıfır akımda anahtarlama). MOSFET’lerde asıl istenen sıfır gerilimde açılmadır; bunun için f, f₀’ın biraz üstünde seçilir, akım geride kalır ve gövde diyodu anahtarlamadan önce iletime geçer.`,
    ],
    extend: [
      'R_yük’ü 47, 100 ve 200 Ω yapıp FFT’den THD’yi ölç; 2. sorudaki değerlerle karşılaştır.',
      'Köprüyü Arduino’dan SPWM ile sür, L = 22 mH ve C = 10 µF alçak geçiren kullan; THD ve genliği rezonanslı çözümle karşılaştır.',
      'Kare dalgaya 60°’lik sıfır gerilim aralığı ekle (yarı kare dalga); 3. harmoniğin kaybolduğunu FFT ile göster.',
    ],
  };
}
{
  LABS['Tip 1 izleme sistemi: rampa hatası ve K_v'] = {
    errors: [
      'Eviricinin çıkışı yerine integratör çıkışı geri beslenir → geri besleme pozitif olur, y besleme sınırında doyar → R_y, U2 eviricisinin doğru işaretli çıkışından gelmeli.',
      'e, rampanın köşesinde okunur → işaret değiştiği için 100 mV yerine ara değerler görülür → köşeden 5τ = 250 ms sonrasını, rampanın ortasını oku.',
      'Üçgenin genliği tepe-tepe sanılıp 2 V girilir → eğim ve hata iki kat çıkar → 1 V tepe, 0,5 Hz: v = 4·A·f = 2 V/s.',
      'C_i olarak elektrolitik takılır → gerilim iki yönlü olduğundan ters kutuplanır, kaçak artar → film kondansatör kullan.',
    ],
    answers: [
      'Denetçinin integrali tesisinkine eklenir: L(s) = (Kp·s + Ki)/(T_i·s²), tip 2. Rampa hatası sıfır, ivmeli girişteki hata a·T_i/Ki kadar sonlu olur. İki integratör −180° faz getirdiğinden kararlılığı Kp’nin sıfırı sağlar; Kp küçük tutulursa sistem salınır.',
      'E(s) = (a/s³)·s/(s + K_v)’den e(t) = a·t/K_v − (a/K_v²)(1 − e^(−K_v·t)) bulunur: hata zamanla doğrusal büyür, sınırsızdır. Örneğin a = 2 V/s² ve K_v = 20 s⁻¹’de 1 s sonra ≈ 95 mV, 5 s sonra ≈ 495 mV’tur. Sonlu hata için tip 2 gerekir.',
      'Gerçek motorda ek kutuplar (elektriksel ve mekanik zaman sabiti, esneklik) vardır; K artınca faz payı biter, aşma ve salınım başlar. Ölçüm gürültüsü K katı büyüyüp motoru ısıtır, sürücü doyar ve büyük hareketlerde çevrim fiilen açılır. Kuru sürtünme ile yüksek kazanç birleşince hedef çevresinde sürekli gidip gelme (sınır çevrimi) görülür.',
      `Jeneratörün 50 Ω’u 10 kΩ’luk giriş direnciyle bölücü yapar: ölçülen rampanın eğimi 2 yerine 2·10000/10050 = ${f((2 * 10000) / 10050, 3)} V/s’dir ve hata ${f(((2 * 10000) / 10050 / 20) * 1e3, 1)} mV olur; ölçümle uyuşur. Op-ampın sonlu kazancı (≈ 10⁵) yalnız ≈ %0,01 düzeyinde etki yapar.`,
      'Evet. Kalıcı durumda y sabit olmalıdır: y′ = (K·e + u_d)/T_i = 0 → e = −u_d/K. u_d = 0,5 V için hata 0,25 V’tur. İntegratörün bozucudan sonra gelmesi onu yok etmez; hatayı sıfırlamak için integral, bozucunun girdiği noktadan önce, yani denetçide olmalıdır.',
    ],
    extend: [
      'U1’in geri beslemesine R_f ile seri 1 µF ekleyip PI yap; rampa hatasının sıfıra gittiğini ve basamaktaki aşmayı ölç.',
      'Toplama düğümüne 100 kΩ üzerinden sabit bir gerilim vererek yük bozucusu oluştur; kalıcı hatayı hesapla ve ölç.',
      'Jeneratörü 0,5–5 Hz sinüs yap; izleme hatasının ω/K_v oranıyla büyüdüğünü göster.',
    ],
  };
}
{
  const os = (gv, zero) => {
    const tau = 0.047;
    let [p, v, m] = [0, 0, 0];
    const h = 2e-5;
    for (let t = 0; t < 1; t += h) {
      v += ((1 - gv * tau * v - p) / tau / tau) * h;
      p += v * h;
      m = Math.max(m, p + (zero ? gv * tau * v : 0));
    }
    return (m - 1) * 100;
  };
  LABS['Takometre geri beslemeli konum servosu: ζ ayarı'] = {
    errors: [
      'R_v takılmaz ya da ucu boşta kalır → ζ = 0 olur, konum sönmeden salınır → R_v, hız düğümünden (birinci integratör çıkışı) toplayıcıya gitmeli.',
      'Hız işaretinin tersi geri beslenir → sönüm eksi olur, salınım büyüyüp doyuma gider → integratörlerin evirmesini hesaba katarak işareti denetle.',
      'CH1 doğrudan r sanılır → p ile ters yönde görünür ve hata iki kat okunur → CH1 = −r’dir.',
      'Referans birkaç volt yapılır → LM358 çıkışı doyar, aşım kuramdan farklı çıkar → 0,5 V’luk basamakla kal.',
    ],
    answers: [
      `Payda aynıdır: hata üzerinden türevde de τ²s² + g_v·τ·s + g_p = 0 bulunur. Ama kapalı çevrim payına (g_v·τ·s + g_p), yani bir sıfır eklenir; bu sıfır basamakta aşımı artırır: ζ = 0,25’te %${f(os(0.5, 0), 0)} → %${f(os(0.5, 1), 0)}, ζ = 0,5’te %${f(os(1, 0), 0)} → %${f(os(1, 1), 0)}. Hız geri beslemesi referanstaki ani değişimi türevlemediği için “türev tekmesi” de yapmaz.`,
      'Konum darbeleri sayılır: sabit sürede gelen darbe sayısı (yüksek hızda) ya da iki darbe arasındaki süre (düşük hızda) hızı verir; A/B kanalları yönü gösterir. Sonuç basamaklıdır, bu yüzden küçük bir alçak geçiren süzgeç ya da gözlemleyici eklenir; süzgecin gecikmesi faz payından yer.',
      `ζ = g_v/(2√g_p) olduğundan g_v ∝ √g_p seçilir. g_p 1’den 2’ye çıkarsa g_v √2 kat, yani R_v = 10 kΩ → ${f(10 / Math.SQRT2, 1)} kΩ olmalıdır; o zaman ω_n ${f(1 / 0.047, 1)} → ${f(Math.SQRT2 / 0.047, 1)} rad/s olur, ζ = 0,5 kalır. g_v değiştirilmezse ζ = 0,35’e düşer ve aşım artar.`,
      'Denklem τ²s² + (g_v + b·τ)·τ·s + g_p = 0 olur: ζ = (g_v + b·τ)/(2√g_p), yani sürtünme sönümü artırır ve ω_n’yi değiştirmez. Doğal sönüm, gereken g_v’yi azaltır; ama sürtünme tesisteki bir integratörü yavaş bir kutba çevirdiğinden sistem bozuculara karşı daha gevşek olur.',
      `Tesis tek başına iki integratörlüdür, ama takometre çevrimi içteki integratörü kapatır: konum çevriminin açık çevrimi g_p/(s·τ(τs + g_v)) olur ve tek integratör kalır. Bu yüzden rampada hata sıfır değildir: e = v·g_v·τ/g_p. 0,5 V/s için R_v = 20 kΩ’da ≈ ${f(0.5 * 0.5 * 47, 0)} mV, 10 kΩ’da ≈ ${f(0.5 * 47, 0)} mV’tur (simülasyon da böyle verir). Hız, konumdan değil konum hatasının türevinden (PD) alınırsa sistem gerçekten tip 2 kalır ve hata sıfıra gider.`,
    ],
    extend: [
      'Jeneratörü 0,25 Hz üçgen yapıp rampa hatasını iki R_v için ölç; e = v·g_v·τ/g_p ile karşılaştır.',
      'R_v yerine 25 kΩ potansiyometre + 4,7 kΩ koy; aşımı tam %5’e ayarla ve bulduğun ζ’yi hesapla.',
      'Toplayıcıya 100 kΩ üzerinden sabit gerilim ekleyip yük momenti benzet; kalıcı konum hatasını ölç.',
    ],
  };
}
{
  LABS['Faz kaydırmalı RC osilatör: kritik kazanç 29'] = {
    errors: [
      '“Dürt” butonuna basılmaz → simülasyonda gürültü olmadığından çıkış 0 V’ta kalır → butona kısa bas; gerçek devrede gürültü yeterlidir.',
      'R_f = 270 kΩ ile salınım beklenir → genlik söner → K = 27, 29’un altındadır; 330 kΩ kullan.',
      'Direnç ile kondansatörlerin yeri değişir (seri R, paralel C) → salınım 6,2 Hz yerine ≈ 39 Hz çevresinde aranmalıdır → seri elemanların C olduğunu denetle.',
      'Osiloskop 1 ms/bölmede bırakılır → 160 ms’lik periyot düz çizgi gibi görünür → 50 ms/bölme seç.',
      'LM358 tek beslemeyle çalıştırılır → negatif yarım dalga kesilir, salınım başlamaz → ±9 V simetrik besleme kullan.',
    ],
    answers: [
      `Alçak geçiren biçimde x yerine 1/x gelir: V_i/V_o = 1 + 6sRC + 5(sRC)² + (sRC)³. Sanal kısım ω = √6/(RC)’de sıfırlanır; kritik kazanç yine 29’dur ama frekans 6 kat yükselir: √6/(2πRC) ≈ ${f((sqrt(6) / (2 * PI * 0.01)), 0)} Hz. Son C’den sonra eviricinin giriş direnci yük olacağından araya izleyici konur.`,
      'Doyum tepeleri keser: çıkış kareye yaklaşır, tek harmonikler büyür. AGC genlik arttıkça kazancı 29’a indirir; kutuplar sanal eksende kalır ve dalga sinüs olur. Lamba (yavaş) çok düşük bozulma verir ama geç oturur; diyot–direnç hızlıdır fakat tepeyi yumuşakça bükerek birkaç % bozulma bırakır.',
      'Sonlu açık çevrim kazancı eviricinin kazancını biraz düşürür: K = 27 yerine ≈ 26,9 olursa σ ≈ −0,61 s⁻¹ bulunur (K’nın her birimi σ’yı ≈ 0,29 s⁻¹ kaydırır). Çıkış direnci merdivene seri girer; CH2’nin 1 MΩ’u da merdiven çıkışını yükler: ×10 probda −0,65 yerine −0,62 s⁻¹ ölçülür. Hepsi sönmeyi hızlandırma yönündedir.',
      `Merdiven ω₁₈₀ = 1/(√6·RC)’de −1/29 verir; L(jω₁₈₀) = −K/29. K = 29’da eğri tam −1’den geçer, K_kr = 29. K = 33’te |L| = ${f(33 / 29, 2)} olduğundan eğri −1’i sarar ve sağ yarı düzlemde iki kutup oluşur; K = 27’de ${f(27 / 29, 2)}, kararlıdır.`,
      'Ortak koşul Barkhausen koşuludur: bir frekansta çevrimi dolaşan işaret kendisiyle aynı fazda ve en az aynı genlikte döner (|L| ≥ 1, toplam faz 360°’nin katı). Osilatörde bu bilerek sağlanır ve genlik sınırlanır; denetimde ise kazanç ve faz payı bırakılarak koşuldan uzak durulur.',
    ],
    extend: [
      'R_f’yi 270 kΩ + 50 kΩ trimpot yap; salınımın başladığı en küçük K’yı bulup 29 ile karşılaştır.',
      'R_f’nin bir bölümüne ters-paralel iki 1N4148 bağla; FFT ile çıkışın THD’sini doyumlu durumla karşılaştır.',
      'C’leri 10 nF yaparak ≈ 620 Hz’lik ton üret ve LM386 ile hoparlöre ver.',
    ],
  };
}
{
  LABS['74HC138 kod çözücüyle tam toplayıcı'] = {
    errors: [
      'G1 boşta ya da G2A̅/G2B̅ yüksekte kalır → bütün Y̅ çıkışları 1’dir, iki LED hiç yanmaz → G1 = 5 V, G2A̅ = G2B̅ = GND.',
      'A ile C girişleri yer değiştirir → S ve C_o yine doğru çıkar (fonksiyonlar bakışımlıdır), ama hangi Y̅’nin 0 olduğu tabloya uymaz → A en düşük bit olmalı.',
      'Y̅ çıkışları VEYA’lanır → S = 1 her satırda görülür → aktif düşük çıkışlar NAND ile toplanır.',
      'DIP girişlerinin aşağı çekme dirençleri takılmaz → açık anahtarda giriş boşta kalır, LED’ler rastgele değişir → her kola 10 kΩ koy.',
    ],
    answers: [
      'Ölçeklenmez: 4 bitlik toplayıcının A, B ve giriş eldesiyle 9 girişi vardır; 9→512 kod çözücü ve yüzlerce girişli kapılar gerekir. Bunun yerine bit başına bir tam toplayıcı zincirlenir (dalgalı elde) ya da elde öngörü kullanılır; donanım bit sayısıyla doğrusal büyür.',
      'F = Σm_i doğrudan VEYA’dır: S = Y1 + Y2 + Y4 + Y7, C_o = Y3 + Y5 + Y6 + Y7. Dört girişli VEYA, 74HC32’nin üç kapısıyla kurulur. Aktif düşük sürümde De Morgan bunu NAND’a çevirir: (Y̅1·Y̅2·Y̅4·Y̅7)’nin tersi aynı fonksiyondur.',
      'A, B, C iki entegreye paralel verilir. En yüksek bit D, birincinin G2A̅’sına (D = 0’da çalışır: 0–7), ikincinin G1’ine (D = 1’de çalışır: 8–15) bağlanır; kalan etkin girişler sabitlenir. Ek kapı gerekmez.',
      'Adresin üst bitleri hangi yonganın seçileceğini belirler, böylece veri yoluna aynı anda tek bellek bağlanır. Örnek: 64 KB alanda A15–A13 kod çözücüye verilirse her çıkış 8 KB’lik bir dilimdir: Y̅0 = 0000–1FFF (ROM), Y̅1 = 2000–3FFF (RAM), Y̅7 = E000–FFFF (giriş/çıkış), hepsi onaltılık.',
      'Tek çift 4:1 çoklayıcı S ve C_o’yu birlikte verir: seçme uçlarına A, B; S için veriler Cᵢ, C̅ᵢ, C̅ᵢ, Cᵢ, C_o için 0, Cᵢ, Cᵢ, 1. Yalnız bir evirici eklenir, bağlantı daha azdır. Aynı girişlerden çok sayıda fonksiyon isteniyorsa kod çözücü daha uygundur: mintermler bir kez üretilir.',
    ],
    extend: [
      'Aynı 74HC138’in çıkışlarından çoğunluk ve “tam iki giriş 1” fonksiyonlarını da kurup LED’lerle sına.',
      'İkinci bir 138 + 08 + 00 takımı ekleyip iki bitlik toplayıcı yap; 3 + 3 = 6’yı göster.',
      'Girişleri 74HC161 sayıcıdan sür; S ve C_o’yu mantık analizöründe sekiz durum boyunca kaydet.',
    ],
  };
}
{
  LABS['Yarışma butonu: ilk basan kilitler (74HC74)'] = {
    errors: [
      'D1, kendi Q̅1’ine bağlanır → her basışta ışık yanıp söner, kilit olmaz → D1 = Q̅2, D2 = Q̅1 çapraz olmalı.',
      'PRE̅ boşta bırakılır → ışıklar kendiliğinden yanabilir → iki PRE̅ ucunu +5 V’a bağla.',
      'Buton girişlerindeki 10 kΩ aşağı çekme unutulur → CLK boşta kalır, el yaklaştırınca bile tetiklenir → dirençleri tak.',
      'Sunucu butonu CLR̅’yi +5 V’a çeker → sıfırlama çalışmaz → CLR̅ aktif düşüktür: 10 kΩ ile yukarı, buton GND’ye.',
    ],
    answers: [
      'Oyun sırasında hayır: ilk kenar Q’yu 1 yapar, sıçramadan gelen sonraki kenarlar da aynı D = 1’i yükler. Kilitlenen tarafın kenarları ise hep 0 yükler. Tek sakınca sıfırlamadadır: buton basılıyken sıfırlanırsa bırakma sıçraması yeni bir yükselen kenar üretip ışığı yakabilir; sunucu butonlar bırakılınca sıfırlamalıdır.',
      'Aradaki süre, bir flip-flopun gecikmesinden (≈ 15–20 ns) kısaysa ikisi de D = 1 okur ve iki ışık birden yanar; D tam kurulma/tutma aralığında değişirse yarı kararlılık oluşur. Çözüm iki butonu ortak hızlı saatle örneklemek ve aynı saatte gelirse sabit ya da dönüşümlü öncelik tanıyan küçük bir hakem mantığı kullanmaktır.',
      'Her yarışmacıya iki NOR’luk bir SR mandal kurulur; S₁ = NOR(B̅₁, Q₂), S₂ = NOR(B̅₂, Q₁) ile öteki kazandıysa S engellenir. Butonlar aktif düşük bağlanırsa toplam 6 NOR, yani iki 74HC02 gerekir. Mandal seviyeye duyarlıdır: basılı tutulan buton sıfırlamadan hemen sonra yine kazanır; flip-flop ise yeni bir kenar ister.',
      'Sıfırlama D’ye katılırdı: D₁ = Q̅₂·SIFIR̅. Ama CLK, yarışmacının butonudur; kimse basmadıkça saat gelmez ve ışık sönmez. Bu yüzden iki flip-flop sürekli çalışan ortak bir saatle beslenmeli, butonlar da D tarafına bir “tut” mantığıyla girmelidir. Asenkron CLR̅ bu devrede en yalın çözümdür.',
      'Q₁ + Q₂, yani bir VEYA kapısı (74HC32). Elde NAND varsa Q̅ çıkışları kullanılır: NAND(Q̅₁, Q̅₂) = Q₁ + Q₂. Buzzer 74HC çıkışının verebileceğinden çok akım çekiyorsa araya 1 kΩ ve BC547 konur.',
    ],
    extend: [
      'İkinci bir 74HC74 ve 74HC02 ile üçüncü yarışmacıyı ekle: her D, öteki iki Q’nun NOR’u olsun.',
      '74HC32, BC547 ve buzzer ile “biri bastı” sesini ekle; NE555 tek atımlıyla sesi 0,5 s’de kes.',
      'Q çıkışlarını Arduino’ya bağlayıp sunucunun “başla” ışığından basışa kadar geçen süreyi milisaniye olarak yazdır.',
    ],
  };
}
{
  const ro = (a, b, c, d) => 1 / (1 / a - d / (b * c));
  const rp = ro(0.99, 1.01, 1.01, 0.99);
  const rn = ro(1.01, 0.99, 0.99, 1.01);
  LABS['Howland akım kaynağı: op-amp ile GKAK'] = {
    errors: [
      'Op-ampın + ve − girişleri yer değiştirir → çıkış ≈ ±10 V’ta doyar, akım V_in’e uymaz → negatif geri besleme R3–R4 kolundan − girişe gelmeli.',
      'R_L 10 kΩ yapılır → V_o doyar, akım ≈ 0,54 mA’e düşer → 2·I·R_L çıkış sınırının (≈ 10,5 V) altında kalmalı.',
      'Ampermetre yükle seri yerine paralel bağlanır → yük kısa devre olur, V_L ≈ 0 okunur → ampermetreyi yük koluna seri koy.',
      '%5’lik dirençlerle kurulur → R_o ≈ ±5 kΩ’a inebilir, akım yükle büyük ölçüde değişir → %1 (tercihen eşlenmiş) metal film kullan.',
    ],
    answers: [
      'Sonlu kazançta V_o = 2v_L/(1 + 2/A) ≈ 2v_L·(1 − 2/A): R2’den gelen akım 4v_L/(A·R) kadar eksik kalır, bu da R_o ≈ A·R/4’lük bir çıkış direncine eşdeğerdir. Simülasyonda çıkış doyuma yaklaştıkça etkin kazanç ≈ 5000’e iner, R_o ≈ 1,3 MΩ olur; 4,7 kΩ’da 4,7/1300 ≈ %0,35, ölçülen düşüşle uyuşur.',
      `1/R_o = 1/R1 − R4/(R2·R3); dört %1’lik hata en kötü durumda toplanır (≈ %4): R_o ≈ +${f(rp, 0)} kΩ ya da ≈ −${f(-rn, 0)} kΩ. 4,7 kΩ yükte akım 1 mA yerine ≈ ${f(rp / (rp + 4.7), 2)} ya da ≈ ${f(rn / (rn + 4.7), 2)} mA olabilir. Bu yüzden R4’e seri küçük bir trimpot konur ya da aynı gövdede eşlenmiş direnç ağı kullanılır.`,
      'Yük düğümündeki toplam iletkenlik 1/R_L + 1/R_o’dur; düğümdeki sığayla kutup s = −(1/R_L + 1/R_o)/C olur. R_o eksi ve R_L > |R_o| ise kutup sağ yarı düzleme geçer: gerilim üstel büyür, çıkış doyuma kilitlenir. R4 = 1,1 kΩ’da sınır R_L = 10 kΩ’dur; açık devrede devre her zaman kararsızdır.',
      `Akım v_C’den bağımsız olduğundan v_C(t) = V_in·t/(R1·C): doğrusal rampa. 1 mA ve 100 µF ile 10 V/s; V_o = 2v_C sınırı ≈ 10,5 V olduğu için rampa v_C ≈ 5,2 V’ta, ≈ ${f(5.25 / 10, 2)} s sonra biter. Kondansatörü bir MOSFET ile boşaltırsan testere dişi üreteci olur.`,
      `V_in kaynağı 0 V yapılır (bağımsız kaynak söndürülür), yük yerine V_t test kaynağı bağlanıp I_t ölçülür: R_o = V_t/I_t. R4 = 900 Ω’da 1 V, ≈ ${f(1 / ro(1, 1, 1, 0.9), 1)} mA çeker → 10 kΩ; R4 = 1,1 kΩ’da akım kaynağa doğru akar ve R_o eksi çıkar. Bağımlı kaynak (op-amp) çalışır durumda bırakılır.`,
    ],
    extend: [
      'R4’ü 910 Ω + 200 Ω trimpot yap; 1 kΩ ve 4,7 kΩ yükte akım eşit olana kadar ayarlayıp R_o’yu sonsuza yaklaştır.',
      'Yük yerine 100 µF ve paralel buton koy; rampayı osiloskopta ölçüp eğimi 10 V/s ile karşılaştır.',
      'Yük olarak PT100 bağla; 1 mA altındaki gerilimden sıcaklığı bul ve köprü yöntemiyle karşılaştır.',
    ],
  };
}
{
  const K = 10 ** 0.3;
  const Rs = (50 * (K * K - 1)) / (2 * K);
  const Rp = (50 * (K + 1)) / (K - 1);
  LABS['50 Ω T zayıflatıcı (6 dB) ve kaskad bağlantı'] = {
    errors: [
      'Yük takılmadan V₂ ölçülür → 0,50 yerine ≈ 1 V’a yakın değer okunur, zayıflama küçük çıkar → 50 Ω sonlandırma şarttır.',
      'Seri ve paralel dirençler yer değiştirir (66,5 Ω seri) → Z_giriş 50 Ω’dan çok büyür, zayıflama artar → 16,5 Ω’lar giriş ve çıkışa seri, 66,5 Ω ortadan GND’ye.',
      'Zayıflama kaynak gerilimine (2 V) göre hesaplanır → 6 yerine 12 dB çıkar → V₁, ağın girişinde ölçülür.',
      'Anahtar B’deyken tek kat sonucu beklenir → V₂ ≈ aynı, V₃ yarısı görülür → hangi çıkışı ölçtüğünü anahtarın konumuyla birlikte yaz.',
    ],
    answers: [
      `π ağında paralel kollar Z₀(K + 1)/(K − 1) = ${f(Rp, 1)} Ω, seri kol Z₀(K² − 1)/(2K) = ${f(Rs, 2)} Ω’dur. T’den Y–Δ ile de aynısı bulunur: R_seri = (R_a² + 2R_aR_c)/R_c = (16,61² + 2·16,61·66,93)/66,93 ≈ 37,34 Ω, R_paralel = (R_a² + 2R_aR_c)/R_a ≈ 150,5 Ω.`,
      `Yükten yansıyan dalga zayıflatıcıdan iki kez geçer: yük açık ya da kısa devre bile olsa girişte geri dönüş kaybı en az 2·6 = 12 dB olur (|Γ| ≤ ${f(10 ** (-12 / 20), 2)}). Yükselteç bu yüzden hep 50 Ω’a yakın bir yük görür, kararlı kalır; bedeli gücün dörtte üçünün dirençlerde harcanmasıdır.`,
      `Zayıflama 6,00 yerine 5,98 dB’dir (${f(0.02, 2)} dB fark), Z_giriş 50 yerine 49,75 Ω. |Γ| = 0,25/99,75 = ${f(0.25 / 99.75, 4)}, geri dönüş kaybı ≈ ${f(-dB(0.25 / 99.75), 0)} dB: uygulamada fark edilmez. Dirençlerin %1’lik toleransı bundan daha büyük etki yapar.`,
      `10^(−6/10) = ${f(10 ** -0.6, 3)}, yani %25. Ölçümle: 0,5013²/50 = ${f((0.5013 ** 2 / 50) * 1e3, 2)} mW; kaynağın verebileceği en büyük güç 2²/(4·50) = 20 mW. Kalan %75 (15 mW) zayıflatıcının dirençlerinde ısıya döner; yüksek güçte dirençler buna göre seçilir.`,
      `Dirençlerin seri endüktansı ve paralel sığası: örneğin 10 nH’lik bacaklar 500 MHz’te ${f(2 * PI * 500e6 * 10e-9, 0)} Ω’dur ve 16,5 Ω’u bastırır; 66,5 Ω koldaki endüktans zayıflamayı azaltır. Bağlantı boyu dalga boyunun onda birine yaklaşınca hat etkileri başlar. SMD direnç, 50 Ω mikroşerit ve kısa toprak yolu gerekir.`,
    ],
    extend: [
      'Aynı 6 dB’i π ağıyla (150 Ω, 37,4 Ω, 150 Ω) kur; Z_giriş ve zayıflamayı T ile karşılaştır.',
      'Yükü açık ve kısa devre yapıp Z_giriş’i ölç; |Γ|’nın 0,25’i aşmadığını hesapla göster.',
      '3, 6 ve 12 dB’lik üç katı anahtarlarla devreye alınan basamaklı bir zayıflatıcı tasarla ve bütün birleşimleri ölç.',
    ],
  };
}
{
  const Is = 4.3e-9;
  const nV = 0.049115;
  const t = (2 * PI) / 3;
  const avg = (ph) => {
    let a = 0;
    const n = 6000;
    for (let k = 0; k < n; k++) {
      const v = Math.max(...ph.map((p) => 5 * sin((2 * PI * k) / n - p)));
      if (v > 0.2) a += root((i) => v - i * 1000 - nV * log(i / Is + 1), 0, 0.01) * 1000;
    }
    return a / n;
  };
  const a3 = avg([0, t, 2 * t]);
  const a2 = avg([t, 2 * t]);
  LABS['Üç fazlı yarım dalga (3 darbeli) doğrultucu'] = {
    errors: [
      'Diyotlardan biri ters takılır → o fazın negatif yarısı çıkışa gelir, V_ort düşer ve dalga bozulur → üç katot ortak yük düğümünde olmalı.',
      'R_φ yerine 5,6 kΩ (E24) takılır → faz 120°’den ≈ 1° sapar, tepeler eşit aralıklı olmaz → 5,1 kΩ + 412 Ω gibi seri birleşim ya da trimpot kullan.',
      'Yük, eviricilerin GND’si yerine −9 V’a bağlanır → V_ort çok büyük okunur, op-amplar zorlanır → yük dönüşü yıldız noktası (GND) olmalı.',
      'V_ort, C_ort dolmadan okunur → değer yavaş yavaş artar → 5·10 kΩ·22 µF ≈ 1,1 s bekle.',
    ],
    answers: [
      `1 kΩ’da akım hiç kesilmez; her an bir diyot iletimdedir ve düşümü bütün periyotta çıkarılır: V_ort = 0,827·V_m − V_D = 4,135 − 0,7 = ${f(4.1350 - 0.7, 2)} V. 0,827·(V_m − V_D) yazılsaydı düşümün yalnız %83’ü çıkarılır, sonuç 0,12 V büyük bulunurdu. V_D’nin akımla değişimi (3,5 mA’de ≈ 0,67 V) katılınca ≈ ${f(a3, 2)} V bulunur ve ölçümle uyuşur. Faz kaydırıcıların ≈ 1°’lik hatası ve op-amp düşümü yalnız mV düzeyinde etki yapar.`,
      'Her sekonder sargı akımı yalnız bir yönde taşır; ortalaması I_yük/3’tür. Bu DC amper-sarım çekirdeği tek yönde mıknatıslar, çalışma noktası doyuma kayar; mıknatıslanma akımı sivri tepeler yapar, trafo uğuldar ve ısınır. Zikzak bağlı sekonder ya da köprü doğrultucu her bacaktaki DC bileşeni sıfırlar.',
      `Köprüde en yüksek ve en düşük faz birlikte iletir: periyotta 6 tepe, dalgalanma 6f = 300 Hz. V_ort = (3√3/π)·V_m ≈ ${f(((3 * sqrt(3)) / PI) * 5, 2)} V, iki diyot düşümüyle ≈ ${f(((3 * sqrt(3)) / PI) * 5 - 1.4, 1)} V. Akım hep iki faz arasında dolaştığından nötr gerekmez ve sargılarda DC bileşen oluşmaz.`,
      `O fazın 120°’lik diliminde çıkış, komşu fazların kuyruğunu izleyip 0 V’a iner: üç tepeden biri eksik, geniş bir çukur görülür. V_ort ≈ ${f(a3, 1)} → ${f(a2, 1)} V’a düşer, en küçük değer 1,9 V yerine 0 olur ve dalgalanmada 50 Hz’lik bileşen belirir. Osiloskobu hat frekansına tetikleyip periyottaki tepeleri saymak yeterlidir.`,
      'Yıldız ve üçgen iki sekonder 30° faz farkıyla iki köprüyü besler: dalgalanma 600 Hz’e çıkar ve genliği ≈ %1’e iner. Şebekeden çekilen akımda 5. ve 7. harmonikler primerde birbirini götürür, en düşük harmonik 11. olur. Büyük güçlü sürücü, elektroliz ve HVDC tesislerinde süzgeç küçülür, şebeke daha az kirlenir.',
    ],
    extend: [
      'Yüke 100 µF ekle; dalgalanmayı I/(3f·C) ile, sonra tek fazlı durumda I/(f·C) ile karşılaştır.',
      'Altı 1N4148 ile köprü doğrultucuyu kur; V_ort’u ve 300 Hz’lik dalgalanmayı ölç.',
      'Bir diyotu sök, FFT’de 50 ve 100 Hz bileşenlerin ortaya çıktığını göster (arıza tanısı).',
    ],
  };
}
{
  LABS['Nokta kuralı: iki sekonderle orta uçlu tam dalga doğrultucu'] = {
    errors: [
      'T2’nin noktaları ters okunur → “tam dalga” beklenirken yükte 50 Hz yarım dalga görülür → V_uç-uç ≈ 0 ise bir sekonderi çevir.',
      'S_a ile S_b farklı konumda bırakılır → T2 devreden çıkar ya da kısa devre olur, ölçümler anlamsızlaşır → iki anahtarı birlikte çevir.',
      'Orta uç GND’ye bağlanmaz → dönüş yolu olmadığından yük akımı neredeyse sıfırdır → iki sekonderin birleştiği nokta GND olmalı.',
      'Diyotlardan biri ters takılır → iki sekonder diyotlar üzerinden kısa devreye yakın akım çeker → iki katot da yük ucunda olmalı.',
      'V_uç-uç multimetresi V⎓’dedir → 0 V okunur ve “karşıt bağlantı” sanılır → V∿ seç.',
    ],
    answers: [
      `Orta uçlu devrede 2 diyot, akım yolunda tek diyot düşümü vardır; ama her diyot 2V_m = 17 V ters gerilim görür ve her sekonder yalnız yarım periyot çalıştığı için trafo kötü kullanılır (kullanım katsayısı ≈ 0,69; köprüde ≈ 0,81). Köprüde 4 diyot, iki düşüm ve V_m ters gerilim vardır. Düşük gerilim–yüksek akımda orta uç, diğer hâllerde köprü yeğlenir.`,
      `Ardışık tepeler eşit olmaz: biri n₁·V_p − V_D, öteki n₂·V_p − V_D. Örneğin %5 farkta tepeler ≈ ${f(8.49 * 0.05, 1)} V ayrılır; dalgalanmaya 100 Hz’in yanında 50 Hz bileşen eklenir ve süzgeç kondansatörü daha büyük seçilmek zorunda kalır. Akımlar da eşitsizleştiğinden küçük bir DC mıknatıslanma doğar.`,
      `Paralelde noktalar aynı uca gelmelidir; aynı fazdaki eşit gerilimler arasında dolaşım akımı oluşmaz ve akım paylaşılır. Ters bağlanırsa 6 + 6 = 12 V yalnız iki sargı direnciyle sınırlanır: bu modelde (sekondere indirgenmiş toplam ≈ 0,65 Ω) ≈ ${f(12 / 0.65, 0)} A dolaşır, trafolar yanar. Önce uçlar arası gerilim voltmetreyle 0 V görülmeden bağlanmaz.`,
      'Kaçak endüktans akımın bir diyottan ötekine ani geçmesini engeller: sıfır geçişinden sonra iki diyot bir süre birlikte iletir (örtüşme açısı). Bu sürede yük gerilimi iki ucun ortalamasıdır, V_ort yük akımıyla orantılı düşer; diyot kesime geçerken endüktans çınlama ve sivri gerilim üretir, RC söndürücü eklenir.',
      `Orta uç toprak alınır, iki uca bir köprü (4 diyot) bağlanır: köprünün artısı +V, eksisi −V olur; her çıkışa bir kondansatör konur. Her biri yaklaşık V_m − V_D = 8,49 − 0,9 ≈ ${f(8.49 - 0.9, 1)} V verir; 7805/7905’e girişte pay az kaldığından ±5 V için 2 × 7,5 V’luk sargı daha uygundur.`,
    ],
    extend: [
      'İki uca köprü ve 2 × 470 µF bağlayıp ±7,5 V’luk simetrik beslemeyi kur; TL072’yi bununla besle.',
      'Yüke 470 µF ekle; yardımlaşan ve karşıt bağlantıda dalgalanmayı ölçüp I/(2f·C) ve I/(f·C) ile karşılaştır.',
      'T2’nin oranını 0,45 yap; FFT’de 50 Hz bileşenin ortaya çıktığını göster.',
    ],
  };
}
{
  const fn = (i, k = 1) => 5 - i * 330 - 0.049115 * log(i / (4.3e-9 * k) + 1) - 0.0517 * log(i / (2.1903e-18 * k) + 1);
  const df = (i) => -330 - 0.049115 / (i + 4.3e-9) - 0.0517 / (i + 2.19e-18);
  const r0 = root(fn, 1e-6, 0.015);
  const rh = root((i) => fn(i, 10), 1e-6, 0.015);
  const e = [];
  for (let i = 1e-3, k = 0; k < 4; k++, i -= fn(i) / df(i)) e.push(abs(i - r0));
  const p = (k) => log(e[k] / e[k - 1]) / log(e[k - 1] / e[k - 2]);
  const vbig = 2.1903e-18 * exp(2.2 / 0.0517);
  LABS['Newton–Raphson ile diyot–LED zincirinin akımı'] = {
    errors: [
      'LED ya da diyot ters takılır → ampermetre 0, A0 ≈ 5 V okunur; program ise yine 7,41 mA yazar → hesap devreyi görmez, iki katodun da GND yönüne baktığını denetle.',
      'R değiştirilip programdaki R sabiti güncellenmez → hesap ile ölçüm ayrışır → ikisini birlikte değiştir.',
      'A0 ile A1 yer değiştirir → V_D eksi, V_LED 2,55 V çıkar → A0 direncin alt ucuna, A1 LED anoduna.',
      'log() yerine log10() yazılır → diyot düşümleri 2,3 kat küçülür, I ≈ 12 mA bulunur → C’de log doğal logaritmadır.',
      'Newton’da i’nin eksiye düşmesi engellenmez → log eksi sayı alır, sonuç bozulur → alt sınır satırını (10⁻⁷ A) koru.',
    ],
    answers: [
      `1 mA’den başlayınca hatalar ${f(e[0] * 1e3, 2)} mA, ${f(e[1] * 1e3, 2)} mA, ${f(e[2] * 1e6, 1)} µA, ${f(e[3] * 1e9, 2)} nA olur. p = ln(e₃/e₂)/ln(e₂/e₁) son üçlüde ${f(p(3), 2)} çıkar: karesel yakınsama. İlk üçlüde ${f(p(2), 1)} bulunması, daha köke yeterince yaklaşılmamış olmasındandır; bağıntı ancak kök yakınında geçerlidir.`,
      'Kiriş yöntemi türevi son iki noktanın eğimiyle değiştirir; yakınsama derecesi ≈ 1,62’dir. 1 mA ve 2 mA’den başlayınca |ΔI| 1 nA’in altına 5 adımda iner, Newton’dan yalnız bir adım fazla; adım başına tek fonksiyon hesabı gerektiği için mikrodenetleyicide toplam süre benzerdir. İkiye bölmenin 14 adımının ise çok altındadır.',
      `V bilinmeyen olursa I = I_s·e^(V/nV_T) üstel olur: f′ = −1 − R·I/(nV_T2) − nV_T1/nV_T2 ve V = 2,2 V gibi bir tahminde I = ${f(vbig, 1)} A çıkar, f′ on binlere fırlar ve adımlar minicik kalır. Akım bilinmeyen alınınca f′ 1 mA’de −${f(-df(1e-3), 0)}, kökte −${f(-df(r0), 0)} Ω’dur; hemen hemen sabittir ve daha iyi koşulludur.`,
      `İki I_s de on kat artarsa düşümler 0,049·ln 10 + 0,052·ln 10 ≈ ${f((0.049115 + 0.0517) * log(10), 2)} V azalır; yeni kök ≈ ${f(rh * 1e3, 1)} mA’dir, akım artar. Gerçekte nV_T de büyüdüğü için eklem başına değişim −2 mV/°C’dir: 25 °C’de toplam −0,1 V, akım ≈ ${f((r0 + 0.1 / 343.6) * 1e3, 1)} mA olur. Seri direnç artışı sınırlar.`,
      `Newton doğrusu üstel eğride kökün çok ötesine atlayabilir: 0,6 V’luk diyotta bir sonraki tahmin 5 V olursa e^(5/0,026) ≈ 10⁸³ çıkar, sayı taşar ya da geri dönüş yüzlerce adım sürer. pnjlim, gerilim artışını logaritmik ölçekte birkaç nV_T ile sınırlar; akım tek adımda çok büyümez ve yineleme birkaç adımda oturur.`,
    ],
    extend: [
      'Programa kiriş yöntemini ekle; üç yöntemin adım sayısını ve micros() ile süresini aynı tabloda yazdır.',
      'R’yi potansiyometreyle değiştirip A0’dan akımı ölçtür; her değerde Newton çözümüyle farkı seri çizicide göster.',
      'LED yerine 3,3 V zener koy; yeni f(I)’yı yazıp kökü bul ve ölçümle karşılaştır.',
    ],
  };
}
{
  const ig = (R2, R4) => {
    const [g1, g3] = [1 / 2.2, 1 / 3.3];
    const M = [
      [1 + g1 + g3, -g1, -g3, 5],
      [-g1, g1 + 1 / R2 + 1, -1, 0],
      [-g3, -1, g3 + 1 / R4 + 1, 0],
    ];
    for (let k = 0; k < 3; k++)
      for (let q = 0; q < 3; q++) {
        if (q === k) continue;
        const m = M[q][k] / M[k][k];
        for (let j = k; j < 4; j++) M[q][j] -= m * M[k][j];
      }
    return (M[1][3] / M[1][1] - M[2][3] / M[2][2]) * 1e3;
  };
  LABS['Gauss eleme ile dengesiz Wheatstone köprüsü'] = {
    errors: [
      'Dirençlerin bir kısmı Ω, bir kısmı kΩ girilir → gerilimler anlamsız çıkar; hepsi Ω girilirse gerilimler doğru ama I_g 1000 kat küçük yazılır → hepsi kΩ olmalı.',
      'Köşegen dışı terimler artı işaretle yazılır → V_B ve V_C eksi ya da anlamsız olur → G_ij = −(i–j arası iletkenlik).',
      'Köprü kolundaki ampermetre R_g’ye paralel bağlanır → R_g kısa devre olur, V_B = V_C görünür → ampermetre R_g ile seri olmalı.',
      'R2 devrede 2,2 kΩ yapılıp programda 4,7 bırakılır → “Gauss” ve “Olcum” satırları ayrışır → sabiti de değiştir.',
    ],
    answers: [
      `3 bilinmeyen için 4 determinant (payda + üç pay) gerekir. n = 10’da 11 determinant vardır; tanımdan açılırsa her biri 10! ≈ 3,6 milyon terimdir, toplam ≈ ${f((11 * 3628800 * 9) / 1e8, 1)}·10⁸ çarpma eder. Gauss eleme 2n³/3 ≈ ${f(2000 / 3, 0)} işlemle bitirir ve yuvarlama hatası çok daha küçüktür.`,
      'B düğümünün denkleminde V_C’nin katsayısı −1/R_g, C’nin denkleminde V_B’ninki de −1/R_g’dir: iki uçlu dirençler karşılıklıdır. G simetrik ve artı tanımlı olduğundan G = L·Lᵀ diye ayrılır; işlem sayısı n³/3’e, bellek yarıya iner ve pivotlama gerekmez. Bağımlı kaynak eklenirse simetri bozulur.',
      `R2 = 2,2 kΩ’da R4 3,300’den 3,333 kΩ’a çıkınca V_C ≈ 2,4 mV yükselir ve I_g 0’dan ≈ ${f(ig(2.2, 3.333), 1)} µA’e gider; işaret C’den B’ye akışı gösterir. Yani duyarlılık ≈ 2,4 µA/%1’dir; 0,1 µA ayırt eden bir ampermetre %0,04’lük değişimi sezer.`,
      `I_g = (V_B − V_C)/1 kΩ olduğundan tek LSB’lik fark 4,9 µA’dir: 167 µA’de ≈ %${f((4.888 / 167.4) * 100, 0)}. Dengeye yakın bütün akım bunun altında kalır, ADC ile denge bulunamaz. Ampermetre farkı değil akımı doğrudan ölçer; 0,1 Ω’luk şöntü 1 kΩ yanında yalnız %0,01 hata ekler.`,
      'Akım kaynağı bağlandığı düğümlerin sağ taraf terimine (i vektörü) ± değeriyle eklenir, G değişmez. Gerilim kaynağının akımı bilinmediğinden bu akım yeni bir bilinmeyen olur ve V_a − V_b = E satırı eklenir (değiştirilmiş düğüm analizi). Köşegende sıfır oluştuğu için bu durumda pivotlama zorunludur.',
    ],
    extend: [
      'R4 yerine NTC koy; I_g’den sıcaklığı hesaplayan satırı programa ekle.',
      'Programı 4 düğüme genişletip çıkışa 10 kΩ’luk yük ekle; ölçümle karşılaştır.',
      'A0–A2’yi 100 kez okuyup ortalayarak LSB altı çözünürlük elde etmeyi dene; saçılmayı yazdır.',
    ],
  };
}
{
  const T = (h) => {
    let q = 0;
    const i = (t) => (5 / 1.025) * exp(-t / 102.5);
    for (let k = 0; k < 400 / h; k++) q += (h * (i(k * h) + i((k + 1) * h))) / 2;
    return q;
  };
  const [a, b] = [T(20), T(40)];
  const ie = (5 / 1.025) * exp(-400 / 102.5) * 1e3;
  LABS['Sayısal integralle coulomb sayacı (yamuk ve Simpson)'] = {
    errors: [
      '100 µF ters takılır → sızıntı akımı artar, Q sürekli büyür → (+) ucu R tarafında olmalı.',
      'Boşaltma süresi kısaltılır (ör. 100 ms) → C dolu başlar, Q eksik çıkar → en az 5τ ≈ 0,5 s, kodda 1 s bekle.',
      'N tek sayı yapılır → Simpson ağırlıkları bozulur, sonuç yamuktan kötü çıkar → N çift olmalı.',
      'k * H çarpımı int ile yapılır → 32,8 ms’den sonra taşar, örnekleme düzeni bozulur → H’yi unsigned long bırak.',
      'A0, D9 pini yerine 5 V’a bağlanır → pin direncindeki düşüm akıma katılır, i ≈ 25 Ω’luk pay kadar büyük okunur → iki uç da R’nin bacaklarından alınmalı.',
    ],
    answers: [
      `Pürüzsüz bir üstelde yöntem hatası çok küçüktür: h = 2 ms’de yamuk 489,92, tam değer 489,90 µC. Ölçümde baskın olanlar sırasıyla ilk örneğin basamak anında eksik okunması (bir yarım dilim ≈ ${f((5 / 1.025) * 1, 1)} µC’a kadar), ADC’nin aşağı yuvarlaması, iki analogRead arasındaki ≈ 0,1 ms, R ve C toleransıdır. İlk hata h ile orantılı küçülür, ötekiler h’den bağımsızdır; bu yüzden h’yi sürekli küçültmek sonucu iyileştirmez.`,
      `ΔI = 4,9 mV/1 kΩ = ${f(5000 / 1023, 1)} µA. Başta 4,88 mA’in %0,1’idir; 400 ms’de akım ≈ ${f(ie, 0)} µA’e indiği için bağıl hata ≈ %${f((5000 / 1023 / ie) * 100, 0)}’e çıkar. Toplam yükte etkisi küçüktür, çünkü kuyruk az yük taşır; daha büyük R ya da ADS1115 kuyruğu iyileştirir.`,
      `Ofset sabit bir akım gibi toplanır: Q_hata = I_ofset·t. 1 mA’lik ofset bir günde 24 mAh, bir ayda ≈ ${f(0.024 * 30, 2)} Ah hata yapar; rastgele gürültü ise ortalamada birbirini götürür. Bu yüzden yakıt göstergeleri akımsızken ofseti sıfırlar, pil tam dolduğunda ya da dinlenmiş açık devre geriliminden sayacı yeniden ayarlar.`,
      `Yamuk hatası h² ile orantılıdır: Q ≈ Q(h) + [Q(h) − Q(2h)]/3. h = 20 ms’de ${f(a, 1)}, 40 ms’de ${f(b, 1)} µC → ${f(a + (a - b) / 3, 2)} µC; tam değer 489,90. İki kaba sonuçtan binde birden iyi bir değer çıkar; bu birleşim Simpson kuralının ta kendisidir.`,
      'Her dilimin kendi genişliği kullanılır: Q ≈ Σ (t_(k+1) − t_k)·(i_k + i_(k+1))/2. Bunun için her örnekle micros() değeri saklanır. Simpson eşit aralık varsaydığından doğrudan uygulanamaz; üç noktadan geçen parabolün düzensiz aralıklı biçimi ya da kübik eğri uydurma gerekir.',
    ],
    extend: [
      'Bilinmeyen bir kondansatör tak; C = Q/v_C ile sığasını hesaplatıp LCD’ye yazdır.',
      'R yerine 0,1 Ω şönt ve INA219 kullanıp 18650 pilin deşarjını Ah olarak saydır.',
      'Kodda örnekler arasına random(0, 1500) µs gecikme ekle; eşit aralıklı ve değişken aralıklı yamuk sonuçlarını karşılaştır.',
    ],
  };
}
{
  const go = (m, h) => {
    let [a, b] = [0, 0];
    const F = (p, q) => [(5 - p - (p - q)) / 0.1, (p - q) / 0.1];
    for (let k = 0; k < Math.round(0.2 / h); k++) {
      const k1 = F(a, b);
      if (m === 'e') {
        a += h * k1[0];
        b += h * k1[1];
        continue;
      }
      const k2 = F(a + (h * k1[0]) / 2, b + (h * k1[1]) / 2);
      const k3 = F(a + (h * k2[0]) / 2, b + (h * k2[1]) / 2);
      const k4 = F(a + h * k3[0], b + h * k3[1]);
      a += (h * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])) / 6;
      b += (h * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])) / 6;
    }
    return b;
  };
  const tam = go('r', 1e-3);
  LABS['RK4 ile iki katlı RC merdiveninin basamak cevabı'] = {
    errors: [
      'Elektrolitiklerden biri ters takılır → sızıntı yüzünden v2 hesabın çok altında kalır → iki (−) uç da GND’de olmalı.',
      'Boşaltma süresi kısaltılır → ikinci ölçümden başlayarak v1 ve v2 giderek büyür → en az 7–8τ₁ (2 s) bekle.',
      'f2 hesaplanırken güncellenmiş a kullanılır → sonuç Euler olmaz, hata tablosu bozulur → da ve db’yi önce hesapla, sonra ikisini birlikte ekle.',
      'h = 0,08 s yapılır ama tSon 0,2 s bırakılır → yuvarlanan adım sayısıyla 0,24 s’ye gidilir, ıraksama da görülmez → tSon’u 1,6 s yap.',
      'Programda R = 10 (kΩ), C = 10 (µF) yazılır → RC 0,1 s yerine 100 s sayılır, v2 ≈ 0 çıkar → bütün sabitler SI biriminde (Ω, F, s) olmalı.',
    ],
    answers: [
      `Pin direnci olmadan tam değer v2(0,2 s) = ${f(tam, 4)} V’tur; h = 20 ms’de Euler hatası ≈ ${f((go('e', 0.02) - tam) * 1e3, 0)} mV, RK4’ünki ≈ ${f((go('r', 0.02) - tam) * 1e6, 0)} µV. RK4 adım başına dört f hesaplar, ama Euler’e aynı işi verip h = 5 ms yapsan da hata ancak ≈ ${f((go('e', 0.005) - tam) * 1e3, 0)} mV’a iner. h ile h⁴’ün farkı budur. (Föydeki 2,274 V, 25 Ω’luk pin direncini de içerir.)`,
      'Geri Euler’de çarpan 1/(1 − h·s)’dir; s eksiyse payda her h için 1’den büyüktür, çözüm hep söner. Bedeli her adımda bir denklem sistemi çözmektir. Simülatörler bu yüzden geri Euler, yamuk ve Gear/BDF2 kullanır: katı devrelerde adımı kararlılık değil yalnız doğruluk sınırlar.',
      'En büyük pay ADC’dir: aşağı yuvarladığı için okuma ortalama 2,4, en çok 4,9 mV düşük çıkar. Pin direnci hesaba katılmazsa v2’yi 3 mV daha düşürür. Zamanlama ters yöndedir: A1, basamaktan biraz geç okunduğundan v2’yi (≈ 10 V/s eğimle) 0,1 ms başına 1 mV yükseltir. Gerçek devrede ise %20’lik kondansatör toleransı hepsini bastırır.',
      'Yeni durum v3 ve f3 = (v2 − v3)/(R3·C3) eklenir; f2’ye de −(v2 − v3)/(R3·C2) terimi girer. Eşit R ve C’de x′ = A·x + b, A = (1/RC)·[−2 1 0; 1 −2 1; 0 1 −1], b = (V_s/RC)·[1; 0; 0] olur. Değişkenler dizi yapılırsa RK4 gövdesi hiç değişmez, yalnız döngü üç elemanlı olur.',
      `Kalıcı durumda kondansatörler açık devredir; R1 + R2 = 20 kΩ ile 1 MΩ bölücü kurar: v2(∞) = 5·1000/1020 = ${f(5000 / 1020, 2)} V, yani %2 düşük. ×10 prob (10 MΩ) ile 4,99 V kalır; zaman sabitleri de yaklaşık aynı oranda küçülür.`,
    ],
    extend: [
      'Merdivene üçüncü 10 kΩ–10 µF katını ekle, programı üç duruma genişlet ve A2 ölçümüyle karşılaştır.',
      'Programa geri Euler’i ekle; h = 80 ms’de Euler ıraksarken onun kararlı kaldığını yazdır.',
      'Ölçümü 20 ms aralıkla 50 noktada alıp RK4 eğrisiyle birlikte seri çizicide göster.',
    ],
  };
}
{
  const nv = 2 * 0.02585;
  const I = [470, 1000, 2200, 4700, 1e4, 22e3].map((R) =>
    root((i) => 5 - i * (R + 1025) - nv * log(i / 2.19e-18), 1e-6, 1e-2),
  );
  const yo = I.reduce((s, i) => s + nv * log(i / 2.19e-18), 0) / 6;
  const kat = exp((yo / nv) * 0.0275);
  LABS['En küçük karelerle LED diyot modeli: n ve I_s'] = {
    errors: [
      'Kullanılmayan pinler OUTPUT LOW bırakılır → akımın bir bölümü öteki dirençlerden GND’ye kaçar, LED zor yanar → sırası gelmeyen pinler INPUT olmalı.',
      'A0 ile A1 yer değiştirir → V_LED eksi, log’un içi yanlış çıkar, n anlamsız olur → A0 anoda, A1 katoda.',
      'LED ters takılır → A1 = 0 olur, log(0) hesaplanamaz → uzun bacak (anot) dirençlerin ortak ucunda olmalı.',
      'R_s 100 Ω yapılır ama program değiştirilmez → akımlar 10 kat küçük yazılır, I_s kayar, n ise değişmez → Rs sabitini güncelle.',
      'delay(20) kaldırılır → ADC girişi 22 kΩ’luk yolda oturmadan okunur → her pinden sonra kısa bekleme bırak.',
    ],
    answers: [
      `b = ȳ − a·x̄ konursa ln I_s = x̄ − ȳ/a; türevi d(ln I_s) = (ȳ/a)·(da/a). Burada ȳ ≈ ${f(yo, 2)} V, a ≈ ${f(nv * 1e3, 1)} mV olduğundan duyarlılık ≈ ${f(yo / nv, 0)}’tür: n’deki +%2,75, ln I_s’yi ≈ 0,92 artırır, yani I_s ≈ ${f(kat, 1)} katına çıkar (ölçümde 5,33/2,19 = 2,4). Veri kesim noktasından çok uzaktadır.`,
      'Model katsayılara göre doğrusaldır: V = a·ln I + b + r_s·I. Taban fonksiyonları (1, ln I, I) alınıp 3×3 normal denklem Gauss eleme ile çözülür. r_s’yi ayırt edebilmek için 10–20 mA’lik noktalar gerekir; 2 mA’de 5 Ω’luk r_s yalnız 10 mV düşürür ve ADC basamaklarında kaybolur.',
      'Hatanın yalnız y’de (V) olduğunu, x’in (ln I) kesin bilindiğini varsayar. 2 mA’de bu iyi bir yaklaşımdır; 0,15 mA’de ise A1 ≈ 30 LSB’dir, 1 LSB %3,3 akım hatası demektir ve V’ye 0,0517·0,033 ≈ 1,7 mV olarak yansır. Bu, V’nin kendi 4,9 mV’luk basamağından küçüktür, varsayım kabul edilebilir; ama iki hata da A1’den geldiği için bağımsız değildir.',
      'Eğimin belirsizliği σ/√S_xx’tir; S_xx, noktalar x = ln I ekseninde yayıldıkça büyür. Akım doğrusal aralıklı seçilseydi noktaların çoğu üst uçta kümelenir, alt ucu tek bir gürültülü nokta belirlerdi. Eşit ln aralığı her onluğa benzer ağırlık verir ve eğrilikten model hatasını (r_s) görmeyi kolaylaştırır.',
      'Akım sabit tutulup yalnız V_F izlenir: T = T₀ + (V₀ − V_F)/2 mV. 4,9 mV’luk ADC adımı ≈ 2,5 °C eder; 64 okumayı ortalamak ya da ADS1115 kullanmak çözünürlüğü onda bir dereceye indirir. V₀ LED’den LED’e değiştiği için bilinen bir sıcaklıkta tek nokta ayarı gerekir; akım küçük seçilerek kendi ısınması önlenir.',
    ],
    extend: [
      'LED yerine 1N4148 tak; n ve I_s’yi bul, kırmızı LED ile aynı grafikte karşılaştır.',
      '220 Ω’luk bir yol daha ekle ve programı r_s’li üç katsayılı modele genişlet.',
      'ADS1115 ile iki gerilimi okuyup n’nin 2,00’ye ne kadar yaklaştığını göster.',
    ],
  };
}
{
  LABS['Tek zaman tabanıyla üç frekanslı kaymasız üreteç'] = {
    errors: [
      'sonraki dizisi int yapılır → 32 ms sonra taşar, çıkışlar durur ya da çok hızlanır → micros() değerleri unsigned long tutulur.',
      'Karşılaştırma simdi >= sonraki[i] yazılır → 71,6 dakikada bir taşmada kenarlar bozulur → farkı (long) olarak sıfırla karşılaştır.',
      'Döngüye delay(1) ya da uzun Serial.print eklenir → D8’deki 1 ms’lik yarım periyotlar düzensizleşir → döngüde bekleten iş yapma.',
      'Analizörün zaman ölçeği 1 ms’de bırakılır → D10’un 20 ms’lik periyodu ekrana sığmaz → ölçeği 5 ms/bölmeye getir.',
    ],
    answers: [
      'Kenar, eşleşme anından sonraki ilk denetimde üretilir; gecikme en çok bir döngü turu (burada ≈ 30 µs) olur. Bir sonraki hedef, gecikmiş ana değil planlanan ana eklendiği için bu gecikme sonraki kenara taşınmaz: hata her kenarda yeniden sıfırdan başlar, ortalama periyot tam T kalır.',
      'İşaretsiz çıkarma 2³²’ye göre kalanla yapılır: simdi taşıp küçülse bile fark, geçen süreyi doğru verir. Sonuç işaretli sayılınca “geçti” 0 ya da artı, “henüz gelmedi” eksi görünür. Tek koşul, iki anın farkının 2³¹ µs’yi (≈ 35,8 dakika) aşmamasıdır; burada en çok 10 ms’dir.',
      'Beş ms boyunca hiçbir kenar üretilemez; D8’de 5, D9’da 2 kenar gecikir. İş bitince sonraki hâlâ geride olduğundan kaçan kenarlar arka arkaya, birkaç µs arayla basılır: ortalama frekans korunur ama dalga biçimi bozulur. Kesmede ISR işi yarıda keser, pini çevirir ve döner; çıkış donanımdan (OCnx) alınırsa seğirme sıfıra iner.',
      `Bir gün 86 400 s’dir: 86 400·50·10⁻⁶ = ${f(86400 * 50e-6, 1)} s, yani ayda ≈ ${f((86400 * 50e-6 * 30) / 60, 1)} dakika. Hata yazılımdan değil osilatörden gelir. Seramik rezonatörlü kartlarda sapma çok daha büyüktür (binde birkaç); saat uygulamasında DS3231 kullanılır.`,
      `Evet: 1 + OCR = 16 MHz/(2·N·50) olmalı. N = 256’da 625 çıkar, 8 bite sığmaz; N = 1024’te 156,25 → OCR = 155, f = ${f(16e6 / 2048 / 156, 2)} Hz (%0,16 hata). Tam 50 Hz için N = 64, OCR = 249 ile 1 kHz’lik kesme kurulur ve her 10 kesmede bir pin çevrilir.`,
    ],
    extend: [
      'A0’daki potansiyometreyle yarim[1]’i değiştir; D9 frekansı değişirken D8 ve D10’un etkilenmediğini göster.',
      'Aynı 500 Hz’i delay(1) ile üreten ikinci bir Uno ekle; iki çıkışı aynı analizörde izleyip kaymanın saniyede kaç µs büyüdüğünü ölç.',
      'D8’i CD4040’a verip 2’ye bölünmüş frekansları analizörün boş kanallarında izle.',
    ],
  };
}
{
  LABS['İki Arduino arasında yazılımsal UART (8E1, 1200 baud)'] = {
    errors: [
      'İki kartın GND’leri birleştirilmez → alıcı rastgele karakterler yazar ya da hiç yazmaz → ortak toprak şarttır.',
      'Bitler MSB önce gönderilir → eşlik hatası çıkmaz ama metin bozuktur → (veri >> i) ile LSB’den başla.',
      'BIT_US = 833 bırakılır → bit 845 µs sürer (%1,4 yavaş): gerçek kartlarda okunur, bu uygulamada kartlar arasındaki zaman adımı payı yediği için ara sıra [HATA] görülür → 821 kullan.',
      'Alıcıda her karakter arasına uzun Serial.print konur → bir sonraki başlangıç kenarı kaçar, kayık çerçeveler okunur → yazdırmayı kısa tut.',
      'Hat boşta LOW bırakılır → alıcı sürekli başlangıç biti görür → verici setup’ta D8’i HIGH yapmalı.',
    ],
    answers: [
      'Verinin içinde kenar bulunması zorunlu değildir: 0x00 ya da 0xFF’te arka arkaya sekiz bit aynı seviyededir, beklenen kenar hiç gelmez. Kenar beklemek ayrıca her gürültü darbesini bit sayardı. Bu yüzden zaman yalnız başlangıç kenarında sıfırlanır; hız hatasının birikmesi 11 bitlik kısa çerçeveyle sınırlanır.',
      'Tek örnek, tam o anda gelen dar bir gürültü darbesiyle yanılır. Üç ardışık örnekten ikisi doğruysa karar doğrudur: tek örneğin yanılma olasılığı p ise çoğunluğunki ≈ 3p² olur (p = %1 → ≈ %0,03). 16 kat örnekleme başlangıç kenarını da 1/16 bit doğrulukla bulur ve yarım bitten kısa sahte başlangıçları eler.',
      `İki sapma toplanır: %4. Son örnek 10,5·T’de alındığından kayma 10,5·0,04 = ${f(10.5 * 0.04, 2)}·T olur. Sınır 0,5·T’dir, yani kuramsal olarak doğru okunur; ama kalan 0,08·T (≈ 67 µs) pay, yazılım gecikmesi ve kenar eğimiyle kolayca tükenir. Pratikte toplam hata %2–3’ün altında tutulur.`,
      'Eşlik yalnız 1’lerin sayısının tek mi çift mi olduğunu taşır; iki bit birden değişince bu değişmez. Uygun seçilmiş bir CRC-8, kısa bir blokta bütün bir ve iki bitlik hataları ve en çok 8 bit uzunluğundaki hata kümelerini yakalar, ama düzeltemez. Hamming(7,4) tek hatayı düzeltir; ek eşlik bitiyle iki hatayı da sezer.',
      'TTL seviyesi yerine her uca bir MAX485 konur: işaret A–B çifti arasında farksal taşınır, ortak kipteki gürültü ve toprak farkı (−7…+12 V) giderilir. Hat burulmuş çift olmalı, iki ucu 120 Ω ile sonlandırılmalı, boşta kalma direnci eklenmelidir. Tek çift kullanılırsa yön ucu (DE/RE̅) yazılımla yönetilir; 1200 baud 1 km’de rahatça çalışır.',
    ],
    extend: [
      'Mesajın sonuna CRC-8 baytı ekle; alıcı uymayan satırı “yeniden gönder” diye işaretlesin.',
      'İkinci bir hat ekleyip alıcının her satırdan sonra “OK” yanıtı göndermesini sağla.',
      'Hattı iki MAX485 üzerinden geçir ve analizörde A ile B’nin birbirinin tersi olduğunu göster.',
    ],
  };
}
{
  const H = (fr) => {
    const w = 2 * PI * fr;
    const d = 100 + (w * 0.1) ** 2;
    return 1 / hypot(1 + 4700 * (10 / d + 1 / 50e3 + 1e-6), 4700 * (w * 68e-9 - (w * 0.1) / d));
  };
  const C = (fr) => 1e12 / ((2 * PI * fr) ** 2 * 240e-6);
  LABS['Anahtarlamalı AM modülatör (CD4066) ve zarf dedektörü'] = {
    errors: [
      'Mesajın 2,5 V’luk kayması verilmez → mesaj GND’nin altına iner, CD4066 o yarıda doğru çalışmaz, zarf yalnız yarım periyotlarda görünür → V_o, A_m’den büyük olmalı.',
      'C_d = 1 µF takılır → τ = 100 ms olur, dedektör inişi izleyemez; m = 0,8’de bile Arduino ≈ 0,20 yazar → τ ≤ 14,6 ms koşulunu koru.',
      'Diyot ters takılır → dedektör zarfın alt yarısını (eksi gerilim) verir, A0 0 okur → anot tanka, katot C_d’ye.',
      'Tank kondansatörü 68 nF yerine 680 nF alınır → f₀ ≈ 610 Hz’e iner, CH1 birkaç on mV’a düşer → rezonansı 2 kHz yakınında tut.',
      'R_L takılmaz → anahtar açıkken tankın gerilimi CD4066 çıkışını GND’nin altına çeker, koruma diyotları iletir → 1 kΩ’u bağla.',
    ],
    answers: [
      'Taban bant m(t)/2 (DC ve 25 Hz), f_c = 2000 Hz ile yan bantları 1975 ve 2025 Hz, ardından tek harmonikler 6, 10, 14 kHz … ve onların ±25 Hz’leri (genlikleri 1/3, 1/5 … oranında). Tank olmasaydı dedektör tek yönlü darbelerin tepesini izleyip yine mesajı verirdi; ama DC ve taban bant da hatta kalır, aynı ortamda ikinci bir istasyon ayrılamazdı.',
      `Tank 6 kHz’te sığasaldır: |H(6 kHz)|/|H(2 kHz)| = ${f(H(6000), 3)}/${f(H(2000), 2)} → ${f(-dB(H(6000) / H(2000)), 1)} dB söner. Kare dalganın 3. harmoniği zaten 1/3 genlikte (−9,5 dB) olduğundan çıkıştaki toplam bastırma ≈ ${f(-dB(H(6000) / H(2000) / 3), 0)} dB’dir, yani ≈ %${f((H(6000) / H(2000) / 3) * 100, 1)}.`,
      `Arduino 1,065 ve 0,376 V okur, tank tepeleri 1,16 ve 0,49 V’tur: V_D ≈ 0,10 V. Düzeltince m = (1,065 − 0,376)/(1,065 + 0,376 + 2·0,10) = ${f(0.689 / 1.641, 2)}; kalan fark C_d’nin iki tepe arasında boşalmasındandır. Diyodu bir op-ampın geri beslemesine almak (hassas doğrultucu) V_D’yi açık çevrim kazancına böler ve hatayı mV’un altına indirir.`,
      'Taşıyıcı bileşeni mesajın DC’sinden gelir. Mesaj sıfır ortalamalı yapılır ve çarpan 0/1 yerine ±1 olur: mesaj ile op-ampla evrilmiş kopyası iki CD4066 anahtarına verilir, anahtarlar taşıyıcı ve tersiyle sırayla açılır. Ortalamada taşıyıcı sıfırlanır, yalnız f_c ± f_m kalır; zarf artık |mesaj| olduğundan alıcıda eşzamanlı demodülasyon gerekir.',
      `L = 240 µH seçilirse C = 1/(4π²f²L): 530 kHz’te ≈ ${f(C(530e3), 0)} pF, 1700 kHz’te ≈ ${f(C(1700e3), 0)} pF. Oran (1700/530)² ≈ ${f((1700 / 530) ** 2, 1)}’tür; klasik 365 pF’lık değişken kondansatör bu yüzden kullanılır. 10 kHz’lik kanal için 1 MHz’te Q ≈ 100 gerekir; CD4066 bu hızda zorlanır, yerine transistörlü ya da diyotlu modülatör konur.`,
    ],
    extend: [
      'Dedektörü LM358’li hassas doğrultucuyla kur; Arduino’nun bulduğu m’yi 0,40 ile karşılaştır.',
      'FFT penceresinde tankın önündeki ve arkasındaki tayfı karşılaştır; 1975, 2000 ve 2025 Hz çizgilerini bul.',
      'Dedektör çıkışını 10 µF ile LM386’ya ver; mesajı 400 Hz yapıp C_d’yi yeniden hesapla ve hoparlörde dinle.',
    ],
  };
}
{
  const w = 1 / sqrt(0.1 * 62.8e-9);
  const Re = 12.4 * w * 0.1;
  const Rb = 1 / (1 / Re - 1 / (0.1 / (62.8e-9 * 10)) - 1 / 333e3);
  LABS['LC tanklı iki kanallı alıcı ve S-metre'] = {
    errors: [
      'Jeneratörler paralel bağlanır → iki kaynak birbirini kısa devre eder, toplam oluşmaz → birincinin çıkışı ikincinin GND ucuna gelecek biçimde seri bağla.',
      'Dedektörde 1N5819 kullanılır → ters sızıntı 1 MΩ’daki gerilimi boşaltır, S-metre düşük gösterir → 1N4148 kullan.',
      'Yalnız 220 nF takılır (33 nF unutulur) → tank 1073 Hz’e kayar, A kanalı zayıflar → iki kondansatör paralel olmalı.',
      'S-metre değeri CH2 tepesiyle karşılaştırılır → ≈ 0,4 V düşük bulunur → dedektör V_D’yi çıkarır ve ortalama gösterir.',
      'Dedektör 10 kΩ ile yüklenir → Q düşer, komşu kanal sızıntısı büyür → R_d = 1 MΩ kalmalı.',
    ],
    answers: [
      `Q = R_eş/(ω₀L)’dir; B’de ω₀L iki kat olduğundan Q ${f(12.4, 1)}’ten ${f(7.25, 1)}’e iner ve tank komşusuna karşı daha geniş kalır. Eşitlemek için B’deyken seri R 10 kΩ’dan ≈ ${f(Rb / 1000, 1)} kΩ’a çıkarılır; ya da B’de L = 50 mH, C ≈ 126 nF kullanılır (ω₀L aynı kalır, Q ≈ 13,7).`,
      'Seri RLC rezonansta en küçük empedansı (yalnız R) gösterir: düşük empedanslı gerilim kaynağıyla sürülür, akım en büyük olur ve kaynak direnci Q’yu düşürür. Paralel tank rezonansta en büyük empedansı gösterir: yüksek empedanslı kaynakla (akım kaynağı, seri R, kolektör) sürülür, küçük kaynak direnci onu söndürür. İkisi birbirinin dualidir.',
      `Araya izleyici konursa aktarımlar çarpılır, dB’ler toplanır: A’da 2·25,5 = ${f(51, 0)} dB, B’de 2·20,9 = ${f(41.8, 0)} dB, ikisi de 40 dB’i aşar; istenen kanalın kaybı da iki kat olur (A’da ≈ 2·2,2 dB) ve bant ≈ 0,64 kat daralır. Doğrudan bağlanırsa ikinci tank birinciyi yükler, tepe yarılır ya da kayar; TL072 izleyici ya da küçük bağlama kondansatörü kullanılır.`,
      'Tanktan ≈ 83 mV’luk 2 kHz de geçer. Fark frekansı 1 kHz, istasyonun kendi frekansına eşit olduğundan toplam dalga her 1 ms’de aynen yinelenir: sızıntı tepeyi sabit bir miktar (en çok ±83 mV) kaydırır, dedektörde ise C_d’nin iki tepe arasında boşalmasıyla (T/τ ≈ %10) 1 kHz’lik dalgalanma görünür. ≈ 2 ms aralıklı ADC örnekleri bununla örtüşüp yavaş bir gezinme gösterir. İstasyonlar tam katlı olmasaydı (ör. 1000 ve 2003 Hz) okuma 3 Hz ile inip çıkardı.',
      'Seçicilik Q = f₀/B ister: 1 MHz’te 10 kHz’lik kanal için Q ≈ 100 gerekir ve değişken kondansatörle birkaç tankı bandın her yerinde birlikte ayarlamak çok güçtür. Karıştırıcı istenen istasyonu hep aynı ara frekansa (ör. 455 kHz) taşır; dik kenarlı süzgeç ve yüksek kazanç yalnız o frekans için bir kez tasarlanır. Yeni sorun görüntü frekansıdır.',
    ],
    extend: [
      'TL072 izleyici ve ikinci bir tank ekle; A kanalı bastırmasının ≈ 50 dB olduğunu Bode taramasıyla göster.',
      'Üçüncü istasyon olarak 1,5 kHz ekle; gerekli C’yi hesaplayıp üç konumlu seçici yap.',
      'S-metreyi OLED ekranda çubuk gösterge olarak çizdir; 6 dB’lik adımlarla S birimlerini yaz.',
    ],
  };
}
{
  LABS['PWM telemetri: karşılaştırıcıyla modülasyon, Arduino ile demodülasyon'] = {
    errors: [
      'Mesaj − girişe, üçgen + girişe bağlanır → D tersine döner: V_m artarken azalır → mesaj + girişte olmalı.',
      'Mesaj 0,5–4,5 V aralığının dışına çıkar → çıkış sürekli 0 ya da 5 V’ta kalır, kesme gelmez, yazdırma durur → kayma ± genlik bu aralıkta kalmalı.',
      'LM358 kullanılır → çıkış 5 V’a ulaşamaz ve kenarlar yavaştır; RC yolunda V_m düşük çıkar → raydan raya MCP6002 kullan.',
      'Kesme RISING yapılır → yalnız periyot ölçülür, D hep 0 çıkar → CHANGE seç.',
      'RC çıkışı tek analogRead ile okunur → dalgalanma yüzünden V_m her seferinde değişir → bir taşıyıcı periyodu boyunca ortala.',
    ],
    answers: [
      'V_m = V_alt + V_tt·D olduğundan üçgen %10 büyürse sonuç da kayar. Çözüm, taşıyıcıyı ölçmektir: aynı üçgenle bilinen bir referans da (ör. V_r = 3,5 V) MCP6002’nin ikinci yarısında PWM’e çevrilir. Orta nokta 2,5 V ise V_m = 2,5 + (V_r − 2,5)·(D − 0,5)/(D_r − 0,5) olur ve V_tt sadeleşir. Bir başka yol, üçgenin tepe değerlerini aynı beslemeden türetip mesajı da o beslemeye oranlı üretmektir.',
      `Süzgeç D·V_OH verir; program 5 V’a böldüğü için D, V_OH/5 oranında küçük hesaplanır. V_OH = 4,95 V’ta (−%1) V_m = 2,2 V yerine ${f(0.5 + 4 * 0.425 * 0.99, 3)} V bulunur; hata D ile büyür. V_OH bir kez ölçülüp programa yazılır ya da PWM, beslemesi ADC referansıyla aynı olan bir CMOS kapıdan geçirilir. Sayısal yol yalnız süre ölçtüğünden etkilenmez.`,
      `Örnekleme açısından evet: periyot başına 10 örnek vardır ve 500 Hz, 2·50 Hz’in üstündedir; yan bantlar da (500 ± 50·n) taban banda ancak zayıf uzanır. Ama buradaki alıcı yetmez: RC’nin köşesi 15,9 Hz’tir, 50 Hz’i ${f(1 / hypot(1, 2 * PI * 50 * 0.01), 2)} katına düşürür; 50 periyotluk (100 ms) sayısal ortalama ise mesajı tümüyle siler. τ ≈ 1 ms ve periyot periyot okuma gerekir.`,
      'Bilgi kenarların zamanındadır; genlik düşse, besleme değişse ya da üstüne gürültü binse bile eşik aşıldığı sürece süre korunur. Genlik modülasyonunda ise her mV gürültü doğrudan ölçüm hatasıdır. Kenar eğimi dik olduğu ölçüde gürültünün zaman hatası küçülür (Δt = V_gürültü/eğim). Ayrıca süre, mikrodenetleyicide zamanlayıcıyla ADC’siz ölçülür.',
      'İki kenarda aynı gecikme varsa bütün zaman damgaları birlikte kayar; t_yüksek ve T birer fark olduğundan hata sadeleşir. Yalnız gecikmenin değişen kısmı (başka kesme, 4 µs’lik micros adımı) kalır: 4 µs/2000 µs = %0,2, V_m’de 8 mV. 50 periyotluk ortalama bunu da küçültür.',
    ],
    extend: [
      'MCP6002’nin ikinci yarısında 3,5 V’luk referansı da PWM’e çevir; üçgen genliği değişirken oranlı ölçümün sabit kaldığını göster.',
      'Okunan V_m ile bir servoyu sür: 0,5 Hz’lik mesajla kolun salındığını izle.',
      'C’yi 100 nF yapıp ikinci bir RC katı ekle; dalgalanmayı ve oturma süresini tek kat 1 µF ile karşılaştır.',
    ],
  };
}
{
  LABS['Bell 202 tonlarıyla FSK modem (periyot ölçen demodülatör)'] = {
    errors: [
      'CTRL B evirici yerine doğrudan veriye bağlanır → veri 1’de iki ton birden bağlanır, 0’da hiçbiri geçmez → CD4069 araya girmeli.',
      'R_pd takılmaz → iki anahtar da kapalı kaldığı anlarda D2 boşta kalır, sahte kenarlar oluşur → 10 kΩ’u GND’ye bağla.',
      'Kesme CHANGE yapılır → yarım periyotlar ölçülür (417 ve 227 µs), hepsi 644’ün altında kalır, çıkış hep 0 olur → RISING seç.',
      'Eşik 900 µs yapılır → mark da space sayılır, D7 hep LOW kalır → eşik 455 ile 833 µs arasında olmalı.',
      'Ton jeneratörlerinin kayması verilmez → CD4066 ve D2 girişine −2,5 V gelir, koruma diyotları iletir → 2,5 V genlik ve 2,5 V kayma ayarla.',
    ],
    answers: [
      `Karar, yeni tonun bir periyodu tamamlanınca değişir: mark → space’te T_S = 455 µs, space → mark’ta T_M = 833 µs (simülasyonda ≈ 0,47 ve 0,85 ms). 40 ms’de toplam 1,29 ms uyumsuzluk: 1 − 1,288/40 = %${f((1 - 1.288 / 40) * 100, 1)}. Burada tonlar veriyle kilitlidir (24 ve 44 tam periyot); fazlar serbest olsaydı gecikme geçişten geçişe değişir, bazen bir periyodu da aşardı.`,
      'Anahtarlama anında faz (ve dalga) sıçrar; süreksizlik tayfın kuyruklarını yavaş söndürür (güç ≈ 1/Δf² ile). Sürekli fazda dalga biçimi kırılmaz, yalnız eğimi değişir ve kuyruklar ≈ 1/Δf⁴ ile söner: komşu kanala daha az sızar. CPFSK tek bir osilatörün frekansını değiştirerek, ör. zamanlayıcının OCR’sini faz sıfırlamadan güncelleyerek elde edilir.',
      `Bit süresi 833 µs’dir: bitte tam 1 mark, ${f(2200 / 1200, 2)} space periyodu düşer. Yükselen kenarlar arasını ölçen demodülatör bir bitte bir, en çok iki ölçüm yapabilir; bunların çoğu iki bitin sınırına yayılır ve iki tonun karışımı bir süre okunur. Yarım periyot ölçümü biraz iyileştirir; gerçek modemlerde ilinti (tonlarla çarpıp bit boyunca toplama), PLL ya da Goertzel süzgeci kullanılır.`,
      'Sahte kenar bir periyodu ikiye böler: 833 µs’lik mark, örneğin 300 + 533 µs okunur; ikisi de 644’ün altında kaldığı için iki kez space kararı çıkar. Önlem: girişe Schmitt tetikleyici (74HC14 ya da histerezisli LM393), 300 µs’den kısa periyotları saymamak ve son üç–beş kararın çoğunluğunu almak; bitte 24–44 periyot olduğundan bu gecikme sorun yaratmaz.',
      'Eşit ortalama enerjide evreuyumsuz FSK ile OOK’nin bit hata oranı yaklaşık aynıdır (≈ ½·e^(−E_b/2N₀)). Aynı tepe genliğinde ise FSK ≈ 3 dB üstündür, çünkü her bitte enerji gönderir; OOK “0”da susar. Uygulamada FSK’nın asıl üstünlüğü eşiğin işaret seviyesine bağlı olmamasıdır: sönümlenen hatta OOK’nin eşiği kayar, FSK’nınki kaymaz.',
    ],
    extend: [
      'Demodülatöre son beş kararın çoğunluk oylamasını ekle; gecikmenin ne kadar arttığını osiloskopta ölç.',
      'Ton hattına 1 kΩ (ton) ve 10 kΩ (girişim) toplayıcısıyla gürültü ekleyip 74HC14’lü ve doğrudan girişin hata sayılarını karşılaştır.',
      'Veri jeneratörü yerine ikinci bir Arduino ile 50 baud “MERHABA” gönder ve alıcıda metne çevir.',
    ],
  };
}
{
  const k = 0.4988;
  const pe = (d, A) => (d >= A * k ? 0 : Math.acos(d / (A * k)) / PI);
  const sn = 1.25 ** 2 / ((3.3 * k) ** 2 / 2);
  const Q = (x) => {
    let s = 0;
    for (let t = x; t < x + 9; t += 1e-3) s += exp(-((t + 5e-4) ** 2) / 2) * 1e-3;
    return s / sqrt(2 * PI);
  };
  const sg = (2 * k) / sqrt(2);
  LABS['Gürültülü kanalda bit hata oranı (BER) ölçümü'] = {
    errors: [
      'Gürültü jeneratörünün GND’si Arduino’ya bağlanmaz → A0’da anlamsız gerilim, BER ≈ 0,5 → bütün GND’ler ortak olmalı.',
      'Eşik 512 bırakılır → düğümde “1” de 2,5 V olduğundan girişim 1’lerin yarısını bozar, BER ≈ 0,25 çıkar → eşik 256 (1,25 V) olmalı.',
      'Jeneratör frekansı 500 Hz seçilir → örnek hep aynı faza düşer, genlik ne olursa olsun BER 0 ya da ≈ 0,5 çıkar → 309 Hz kullan.',
      'Örnek bit başında alınır (TB/2 beklenmez) → digitalWrite ile okuma arasındaki yerleşme hatası eklenir → bit ortasında örnekle.',
      'Tek bloktan sonuç çıkarılır → 500 bitte rastgele sapma ≈ ±0,02’dir → birkaç bloğun ortalamasını al.',
    ],
    answers: [
      `Gauss gürültüsü. A = 2 V’ta düğümde sinüsün tepesi ${f(2 * k, 2)} V’tur ve 1,25 V’luk eşik payını hiç aşamaz: BER = 0. Aynı RMS’li (σ = ${f(sg, 3)} V) Gauss gürültüsünün tepesi sınırsızdır: BER = Q(1,25/${f(sg, 3)}) = Q(${f(1.25 / sg, 2)}) ≈ ${f(Q(1.25 / sg), 3)}. Yani hata oranını yalnız RMS değil, genliğin olasılık dağılımı belirler.`,
      `Izgara yüzünden hata olasılığı ancak 1/40 = 0,025’lik basamaklarla değişebilir: A = 3,3 V’ta 0,2255·40 ≈ ${f(pe(1.25, 3.3) * 40, 1)} nokta (basamağa denk, sapma küçük), A = 4 V’ta ${f(pe(1.25, 4) * 40, 1)} nokta → 11 ya da 12, yani 0,275 veya 0,300 (ölçülen 0,270). Buna 500 bitlik bloğun ≈ ±${f(sqrt((0.225 * 0.775) / 500), 2)} istatistik sapması eklenir.`,
      'f·T_b = 1’de her örnek sinüsün aynı fazına düşer; eklenen gerilim bütün bitlerde aynıdır. Bu sabit değer 1,25 V’u aşmıyorsa BER = 0, aşıyorsa bitlerin bir türü (hep 1’ler ya da hep 0’lar) bütünüyle yanlış okunur ve BER ≈ 0,5 olur. Sonuç başlangıç fazının rastlantısıdır, kanalın olasılığı değildir.',
      `1’lerin payı 2,5 − 1,5 = 1,0 V’a iner, 0’larınki 1,5 V’a çıkar. A = 3,3 V’ta 1’lerde BER ${f(pe(1.25, 3.3), 3)} → ${f(pe(1, 3.3), 3)}, 0’larda ${f(pe(1.25, 3.3), 3)} → ${f(pe(1.5, 3.3), 3)} olur. Ortalama ${f((pe(1, 3.3) + pe(1.5, 3.3)) / 2, 3)}’tür: sinüsün olasılığı tepelerde yoğun olduğu için burada biraz azalır bile. Gauss gürültüsünde ise ortadaki eşik en iyisidir, kaydırmak toplam hatayı artırır.`,
      `SNR = ${f(sn, 2)} (0,6 dB): C = 250·log₂(1 + ${f(sn, 2)}) ≈ ${f(250 * Math.log2(1 + sn), 0)} bit/s. Gönderilen 500 bit/s bunun ≈ 1,8 katıdır; hiçbir kodlama bu hızda hatasız iletim sağlayamaz. 500 bit/s için en az SNR = 3 (4,8 dB) gerekir. Formül Gauss gürültüsü içindir; bilinen bir sinüs girişim ise dar bir çentik süzgeçle ya da kestirilip çıkarılarak bastırılabilir.`,
    ],
    extend: [
      'Her biti üç anda örnekleyip çoğunluk oyla; aynı A için BER’i tek örneklemeyle karşılaştır.',
      'Hamming(7,4) kodu ekle: 4 veri bitini 7 bitle gönder, düzeltmeden önceki ve sonraki hata sayısını yazdır.',
      'Tek örnek yerine bit boyunca 8 okumayı ortalayıp karar ver; hatasız çalışmanın sınır genliğinin ne kadar büyüdüğünü bul.',
    ],
  };
}
