// Soru bankası — Seviye 22: elektriksel ölçme (üniversite)
// Bütün sayılar aşağıdaki sabit ve fonksiyonlardan hesaplanır; metinler şablonla doldurulur.
import { plot } from '../lessons/kit.js';

/** Ondalık virgül ve tipografik eksi */
const fmt = (x, d = 2) => {
  const s = x.toFixed(d).replace('.', ',');
  return /^-0(,0*)?$/.test(s) ? s.slice(1) : s.replace('-', '−');
};
const par = (a, b) => (a * b) / (a + b);
const dB = (k) => 20 * Math.log10(k);
const deg = (r) => (r * 180) / Math.PI;

// ---------------------------------------------------------------- 22.1 yükleme
const Y = { Rm: 10e6 };
Y.read = (12 * par(1e6, Y.Rm)) / (1e6 + par(1e6, Y.Rm));
Y.readTh = (6 * Y.Rm) / (0.5e6 + Y.Rm);
Y.err = ((6 - Y.read) / 6) * 100;
Y.iRead = 1.5 / (1.5 + 0.01);
Y.iErr = (1 - Y.iRead) * 100;
Y.iMa = 1.5 / (1.5 + 0.1);
Y.scope = (100e3 / (100e3 + 1e6)) * 100;
Y.corr = Y.read * (1 + 0.5e6 / Y.Rm);
// iki aletle Thevenin çıkarma: V_th = 5 V, R_th = 500 kΩ (bilinmiyor sayılır)
Y.v1 = (5 * 10e6) / (0.5e6 + 10e6);
Y.v2 = (5 * 1e6) / (0.5e6 + 1e6);
// V1(Rth + R1)/R1 = V2(Rth + R2)/R2 → Rth
Y.Rth = (Y.v2 - Y.v1) / (Y.v1 / 10e6 - Y.v2 / 1e6);
Y.Vth = (Y.v1 * (Y.Rth + 10e6)) / 10e6;
Y.Rkr = Math.sqrt(0.1 * 10e6);
Y.rThMax = 0.005 / (1 - 0.005) * Y.Rm;
Y.analog = (10 * par(100e3, 200e3)) / (100e3 + par(100e3, 200e3));
Y.digital = (10 * par(100e3, 10e6)) / (100e3 + par(100e3, 10e6));

// ---------------------------------------------------------------- 22.2 köprü
const ntc = (t) => 10000 * Math.exp(3950 * (1 / (t + 273.15) - 1 / 298.15));
const bridge = (Vs, R1, R3, R2, Rx) => Vs * (R3 / (R1 + R3) - Rx / (R2 + Rx));
const W = {};
W.v0 = bridge(10, 10e3, 8.2e3, 10e3, 10e3);
W.rxBal = (1.5e3 * 10e3) / 2.2e3;
W.rx40 = ntc(40);
W.v40 = bridge(10, 10e3, 10e3, 10e3, W.rx40);
W.vB = 5 - W.v40;
W.rxBack = (10e3 * W.vB) / (10 - W.vB);
W.approx = (5 * 0.01) / 4;
W.exact = bridge(5, 1, 1, 1, 1.01);
W.dR = 2 * 500e-6;
W.quarter = (5 * W.dR) / 4;
W.rth = par(10e3, 8.2e3) + par(10e3, 10e3);
W.load = (W.rth / (W.rth + 10e6)) * 100;
W.sens = (10 * 10e3) / (20e3) ** 2; // V/Ω
W.sensNum = (bridge(10, 10e3, 10e3 + 1, 10e3, 10e3) - bridge(10, 10e3, 10e3 - 1, 10e3, 10e3)) / 2;
W.res = 0.01 / W.sens;
W.iMax = Math.sqrt(0.1e-3 / 10e3);
W.vsMax = W.iMax * 20e3;

// ---------------------------------------------------------------- 22.3 belirsizlik
const U = {};
U.rel = (3.27 - 3.3) / 3.3;
U.wc = (10 * 10.5e3) / (9.5e3 + 10.5e3);
U.rss = 5 * 0.5 * Math.hypot(0.05, 0.05) * 1000;
U.k01 = ((10 * 1.05e3) / (8.55e3 + 1.05e3) / 1 - 1) * 100;
U.P = 12 ** 2 / 100;
U.Pwc = 2 * 1 + 2;
U.Prss = Math.hypot(2 * 1, 2);
U.dmm = 0.005 * 4.73 + 2 * 0.01;
U.data = [4.98, 5.02, 5.01, 4.99, 5.03, 5.00, 4.97, 5.02, 5.01, 4.99];
U.n = U.data.length;
U.mean = U.data.reduce((a, b) => a + b, 0) / U.n;
U.sd = Math.sqrt(U.data.reduce((a, x) => a + (x - U.mean) ** 2, 0) / (U.n - 1));
U.sdAlt = Math.sqrt((U.data.reduce((a, x) => a + x * x, 0) - U.n * U.mean ** 2) / (U.n - 1));
U.sem = U.sd / Math.sqrt(U.n);
U.I = 0.25 / 0.1;
U.Iwc = 0.5 + 1;
U.Irss = Math.hypot(0.5, 1);
U.tMax = (1 - 0.2) / (2 * (1 - 0.5)); // % cinsinden direnç toleransı sınırı
// en kötü durum kontrolü: 10 V ±%0,2 kaynak ve ±%0,5 dirençlerle
U.chk = (10 * 1.002 * 10e3 * 1.005) / (10e3 * 0.995 + 10e3 * 1.005) / 5 - 1;

// ---------------------------------------------------------------- 22.4 osiloskop
const S = { f: 200, R: 10e3 + 50, C: 0.1e-6, Vp: 5 };
S.fc = 1 / (2 * Math.PI * S.R * S.C);
S.H = 1 / Math.hypot(1, S.f / S.fc);
S.Hc = (() => { const w = 2 * Math.PI * S.f; const zc = 1 / (w * S.C); return zc / Math.hypot(S.R, zc); })();
S.pp = 2 * S.Vp * S.H;
S.rms = S.pp / (2 * Math.SQRT2);
S.ph = deg(Math.atan(S.f / S.fc));
S.dt = (S.ph / 360) * (1000 / S.f);
S.vdc = Math.sqrt(9 - S.rms ** 2);
S.tri = 10 / Math.sqrt(3);
S.triNum = (() => { const N = 100000; let s = 0; for (let i = 0; i < N; i++) { const p = (i + 0.5) / N; const v = p < 0.5 ? -10 + 40 * p : 30 - 40 * p; s += v * v; } return Math.sqrt(s / N); })();
S.hwRms = 0.5;
S.hwAvg = 1 / Math.PI;
S.hwRead = 1.1107 * S.hwAvg;
S.hwErr = (S.hwRead / S.hwRms - 1) * 100;
S.hwRmsNum = (() => { const N = 100000; let s = 0; for (let i = 0; i < N; i++) { const v = Math.max(0, Math.sin((2 * Math.PI * (i + 0.5)) / N)); s += v * v; } return Math.sqrt(s / N); })();
S.trScope = 0.35 / 20e6;
S.trTrue = Math.sqrt(25e-9 ** 2 - S.trScope ** 2);

// ---------------------------------------------------------------- 22.5 iki kapılı
const T = { R: 1000, C: 0.1e-6 };
T.fc = 1 / (2 * Math.PI * T.R * T.C);
T.g = dB(0.4 / 2.5);
T.H5 = 1 / Math.hypot(1, 5000 / T.fc);
T.H5c = (() => { const zc = 1 / (2 * Math.PI * 5000 * T.C); return zc / Math.hypot(T.R, zc); })();
T.g5 = dB(T.H5);
T.ph5 = -deg(Math.atan(5000 / T.fc));
T.dt5 = (-T.ph5 / 360) / 5000;
T.gL = dB(0.5);
T.fcL = 1 / (2 * Math.PI * par(T.R, 1000) * T.C);
T.zc5 = 1 / (2 * Math.PI * 5000 * T.C);
T.v1 = Math.hypot(T.R, T.zc5) / Math.hypot(T.R + 50, T.zc5);
T.ex2 = dB(1 / Math.hypot(1, 2));
T.as2 = -dB(2);
T.z11 = Math.hypot(T.R, T.R);
T.casc = (() => { const re = 1 - 1; const im = 3; return 1 / Math.hypot(re, im); })();
// bağımsız denetim: iki katlı RC merdiveni düğüm çözümü (ω = 1/RC, R = 1, C = 1)
T.cascNode = (() => {
  // V2 (çıkış) = 1 alınırsa: ara düğüm V1 = V2(1 + jωRC) ; giriş V = V1 + R·[V1·jωC + (V1 − V2)/R]
  const w = 1;
  const v1 = { re: 1, im: w };
  const ic = { re: -w * v1.im, im: w * v1.re }; // jωC·V1
  const i2 = { re: v1.re - 1, im: v1.im }; // (V1 − V2)/R
  const vin = { re: v1.re + ic.re + i2.re, im: v1.im + ic.im + i2.im };
  return 1 / Math.hypot(vin.re, vin.im);
})();
T.points = 3 * 3 + 1;

const bodeFig = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => { const lf = 1 + i / 40; return [lf, dB(1 / Math.hypot(1, 10 ** lf / T.fc))]; }), label: 'yüksüz (f_c ≈ 1,6 kHz)' },
    { pts: Array.from({ length: 121 }, (_, i) => { const lf = 1 + i / 40; return [lf, dB(0.5 / Math.hypot(1, 10 ** lf / T.fcL))]; }), label: 'R_yük = R (f_c ≈ 3,2 kHz)', dash: true },
  ],
  x0: 1, x1: 4, y0: -30, y1: 3, xlabel: 'log₁₀ f (Hz)', ylabel: 'dB', hlines: [{ y: -3, label: '−3 dB' }],
});

export default {
  level: 22,
  lessons: [
    // ======================================================== 22.1
    {
      id: 'l22-yukleme',
      intro: [
        { h: 'İdeal alet yoktur' },
        { p: 'Bir ölçü aleti devreye bağlandığı anda devrenin parçası olur. Voltmetre ölçtüğü iki nokta arasına **paralel** bir iç direnç (R_m, sayısal multimetrede tipik 10 MΩ, osiloskopta 1 MΩ) ekler; ampermetre ölçtüğü kola **seri** bir şönt direnci (R_A) ekler. Bu yüzden alet, “aletsiz” devrenin değerini değil, kendisinin de bağlı olduğu devrenin değerini gösterir. Bu fark **yükleme hatasıdır**.' },
        { h: 'Voltmetre: paralel yük' },
        { formula: 'V_ölç = V_th · R_m/(R_th + R_m)      hata = −R_th/(R_th + R_m)', where: 'V_th, R_th: ölçülen düğümün Thevenin eşdeğeri. Örnek: 12 V’a bağlı 1 MΩ + 1 MΩ bölücü → V_th = 6 V, R_th = 500 kΩ; 10 MΩ’luk voltmetre ≈ 5,714 V okur (−%4,76).' },
        { h: 'Ampermetre: seri direnç' },
        { formula: 'I_ölç = V_th/(R_th + R_A)      hata = −R_A/(R_th + R_A)', where: 'R_A: şönt + uç dirençleri. Şöntteki gerilim düşümü (burden voltage) I·R_A’dır. Multimetrenin yüksek akım (10 A) jakı küçük, mA jakı daha büyük şönt kullanır ve sigortalıdır.' },
        { table: { head: ['Koşul', 'Hata'], rows: [['R_m ≥ 100·R_th', '< %1'], ['R_m ≥ 1000·R_th', '< %0,1'], ['R_A ≤ R_th/100', '< %1']] } },
        { p: 'Yükleme **sistematik** bir hatadır: her ölçümde aynı yönde ve aynı oranda ortaya çıkar; R_th ve R_m biliniyorsa hesaplanıp düzeltilebilir: V_th = V_ölç·(1 + R_th/R_m). Tekrar ölçüp ortalama almak onu azaltmaz.' },
        { box: 'mistake', text: 'Akım ölçerken aleti paralel bağlamak ya da beklenen akımı bilmeden mA jakını kullanmak. Ampermetre seri bağlanır; akım bilinmiyorsa önce en yüksek akım jakı (10 A) ile ölçülür. Voltmetrenin hatasını aletin kendi direncine değil, **alet direncinin devre direncine oranına** bağlamak gerektiğini unutma.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Voltmetrenin iç direnci neden büyük, ampermetrenin iç direnci neden küçük olmalıdır? Her birinin devreye nasıl bağlandığını dikkate alarak açıkla.',
          solution: [
            'Voltmetre ölçülen iki noktaya paralel bağlanır; iç direnci düğümün Thevenin direnciyle bir bölücü oluşturur. R_m ≫ R_th ise çektiği akım ve gerilimdeki değişim ihmal edilebilir.',
            'Ampermetre kola seri bağlanır; iç direnci kolun toplam direncine eklenir ve akımı azaltır. R_A ≪ R_th ise akım değişmez.',
            'Her iki durumda da ölçüt **oran**dır: alet direncinin, aletin gördüğü devre direncine oranı.',
          ],
          answer: 'Voltmetre paralel: R_m ≫ R_th; ampermetre seri: R_A ≪ R_th. Aksi hâlde ölçtüğü büyüklüğü değiştirir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: '12 V kaynağa bağlı R1 = R2 = 1 MΩ’luk bölücünün çıkışı, iç direnci 10 MΩ olan voltmetreyle ölçülüyor. Voltmetre kaç volt okur?',
          given: ['V_s = 12 V', 'R1 = R2 = 1 MΩ', 'R_m = 10 MΩ'],
          solution: [
            `R2 ‖ R_m = 1 M ‖ 10 M ≈ ${fmt(par(1e6, 10e6) / 1e3, 1)} kΩ.`,
            `V = 12 · ${fmt(par(1e6, 10e6) / 1e3, 1)}/(1000 + ${fmt(par(1e6, 10e6) / 1e3, 1)}) ≈ ${fmt(Y.read, 3)} V.`,
            `Thevenin yoluyla denetim: V_th = 6 V, R_th = 500 kΩ → 6 · 10/10,5 ≈ ${fmt(Y.readTh, 3)} V.`,
          ],
          answer: `≈ ${fmt(Y.read, 3)} V (ideal 6 V)`,
          verify: [[Y.read, Y.readTh, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Önceki ölçümde (V_th = 6 V, R_th = 500 kΩ, R_m = 10 MΩ) yükleme hatası ideal değerin yüzde kaçıdır?',
          given: ['R_th = 500 kΩ', 'R_m = 10 MΩ'],
          solution: [
            'Bağıl hata = R_th/(R_th + R_m).',
            `= 0,5/10,5 ≈ %${fmt(Y.err, 2)} (alet eksik okur).`,
          ],
          answer: `≈ −%${fmt(Y.err, 2)}`,
          verify: [[Y.err, (100 * 0.5) / 10.5, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '1,5 V’luk pil ile 1,5 Ω’luk yük arasına, 10 A jakının şöntü 0,01 Ω olan multimetre seri bağlanıyor. Alet kaç amper gösterir ve araya girme hatası yüzde kaçtır? (Pilin iç direnci ihmal)',
          given: ['V = 1,5 V', 'R = 1,5 Ω', 'R_A = 0,01 Ω'],
          solution: [
            'Aletsiz akım: 1,5/1,5 = 1 A.',
            `Aletle: I = 1,5/(1,5 + 0,01) ≈ ${fmt(Y.iRead, 4)} A.`,
            `Hata = R_A/(R + R_A) = 0,01/1,51 ≈ %${fmt(Y.iErr, 2)}; şöntte ≈ 10 mV düşer.`,
          ],
          answer: `≈ ${fmt(Y.iRead, 3)} A; hata ≈ −%${fmt(Y.iErr, 2)}`,
          verify: [[Y.iErr, 100 / 151, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı devrede kırmızı uç yanlışlıkla 0,1 Ω şöntlü ve 400 mA sigortalı mA jakına takılıyor. Ne kadar akım akmaya çalışır ve sonuç ne olur?',
          given: ['R_A = 0,1 Ω', 'Sigorta 400 mA'],
          solution: [
            `I = 1,5/(1,5 + 0,1) ≈ ${fmt(Y.iMa, 4)} A.`,
            'Bu değer 400 mA sigortasının iki katından fazla: sigorta atar, kol açılır, ölçüm yapılamaz.',
            'Ders: beklenen akım bilinmiyorsa önce yüksek akım jakıyla başlanır.',
          ],
          answer: `≈ ${fmt(Y.iMa, 2)} A > 0,4 A → sigorta atar`,
          verify: [[Y.iMa, 0.9375, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Thevenin direnci 100 kΩ olan bir düğüm, giriş direnci 1 MΩ olan osiloskopla ölçülüyor. Yükleme hatası yüzde kaçtır? Aynı düğüm 10 MΩ’luk multimetreyle ölçülseydi?',
          given: ['R_th = 100 kΩ', 'R_osc = 1 MΩ', 'R_m = 10 MΩ'],
          solution: [
            `Osiloskop: 100 k/(100 k + 1 M) ≈ %${fmt(Y.scope, 2)}.`,
            `Multimetre: 100 k/(100 k + 10 M) ≈ %${fmt((100e3 / 10.1e6) * 100, 2)}.`,
            'Osiloskop aynı düğümü yaklaşık on kat daha çok yükler (×10 prob girişi 10 MΩ’a çıkarır).',
          ],
          answer: `Osiloskop ≈ −%${fmt(Y.scope, 1)}, multimetre ≈ −%${fmt((100e3 / 10.1e6) * 100, 2)}`,
          verify: [[Y.scope, 100 / 11, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Voltmetre (R_m = 10 MΩ) Thevenin direnci 500 kΩ olan bir düğümde 5,714 V okuyor. Yükleme etkisini düzelterek aletsiz gerilimi bul.',
          given: [`V_ölç = ${fmt(Y.read, 3)} V`, 'R_th = 500 kΩ', 'R_m = 10 MΩ'],
          solution: [
            'V_ölç = V_th · R_m/(R_th + R_m) → V_th = V_ölç · (1 + R_th/R_m).',
            `V_th = ${fmt(Y.read, 3)} · 1,05 ≈ ${fmt(Y.corr, 3)} V.`,
            'Sistematik hata, model bilindiği için düzeltilebildi.',
          ],
          answer: `≈ ${fmt(Y.corr, 2)} V`,
          verify: [[Y.corr, 6, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Thevenin eşdeğeri bilinmeyen bir düğüm, 10 MΩ’luk multimetreyle 4,762 V, 1 MΩ’luk osiloskopla 3,333 V ölçülüyor. Düğümün V_th ve R_th değerlerini bul.',
          given: [`V₁ = ${fmt(Y.v1, 3)} V (R₁ = 10 MΩ)`, `V₂ = ${fmt(Y.v2, 3)} V (R₂ = 1 MΩ)`],
          hint: 'İki ölçüm için V_th = Vᵢ·(R_th + Rᵢ)/Rᵢ yaz ve eşitle.',
          solution: [
            'V_th = V₁(R_th + R₁)/R₁ = V₂(R_th + R₂)/R₂.',
            'R_th·(V₁/R₁ − V₂/R₂) = V₂ − V₁ → R_th = (V₂ − V₁)/(V₁/R₁ − V₂/R₂).',
            `R_th = (3,333 − 4,762)/(4,762·10⁻⁷ − 3,333·10⁻⁶) ≈ ${fmt(Y.Rth / 1e3, 0)} kΩ.`,
            `V_th = 4,762 · (0,5 + 10)/10 ≈ ${fmt(Y.Vth, 2)} V.`,
          ],
          answer: `V_th ≈ ${fmt(Y.Vth, 2)} V, R_th ≈ ${fmt(Y.Rth / 1e3, 0)} kΩ`,
          verify: [[Y.Rth, 500e3, 0.001], [Y.Vth, 5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Bir direnç voltmetre–ampermetre (V–I) yöntemiyle ölçülecek. R_A = 0,1 Ω, R_V = 10 MΩ. Voltmetrenin hangi bağlantıda (ampermetreden önce/sonra) kullanılacağını belirleyen kritik direnç nedir? 100 Ω ve 100 kΩ’luk dirençler için hangi bağlantı seçilmeli?',
          given: ['R_A = 0,1 Ω', 'R_V = 10 MΩ'],
          solution: [
            'Voltmetre doğrudan dirence (ampermetrenin içinde) bağlanırsa hata ≈ −R/R_V; ampermetre ile birlikte (dışta) bağlanırsa hata ≈ +R_A/R.',
            `Hatalar eşit: R/R_V = R_A/R → R_kr = √(R_A·R_V) = √(0,1·10⁷) = ${fmt(Y.Rkr, 0)} Ω.`,
            '100 Ω < R_kr: küçük direnç → voltmetre doğrudan dirence (hata ≈ 100/10⁷ = %0,001).',
            '100 kΩ > R_kr: büyük direnç → voltmetre ampermetreyle birlikte dışta (hata ≈ 0,1/10⁵ = %0,0001).',
          ],
          answer: `R_kr = ${fmt(Y.Rkr, 0)} Ω; 100 Ω → voltmetre içte, 100 kΩ → voltmetre dışta`,
          verify: [[Y.Rkr, 1000, 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Thevenin eşdeğeriyle voltmetrenin bağıl yükleme hatasının −R_th/(R_th + R_m), ampermetrenin araya girme hatasının −R_A/(R_th + R_A) olduğunu türet. R_m ≫ R_th için yaklaşık biçimi yaz.',
          solution: [
            'Voltmetre: düğüm V_th kaynağı ve R_th ile temsil edilir; R_m bağlanınca bölücü: V_ölç = V_th·R_m/(R_th + R_m).',
            'Bağıl hata: (V_ölç − V_th)/V_th = R_m/(R_th + R_m) − 1 = −R_th/(R_th + R_m). R_m ≫ R_th → ≈ −R_th/R_m.',
            'Ampermetre: kol, kaynak V_th ve R_th ile temsil edilir; aletsiz I₀ = V_th/R_th, aletle I = V_th/(R_th + R_A).',
            'Bağıl hata: I/I₀ − 1 = R_th/(R_th + R_A) − 1 = −R_A/(R_th + R_A) ≈ −R_A/R_th.',
          ],
          answer: 'Voltmetre −R_th/(R_th + R_m) ≈ −R_th/R_m; ampermetre −R_A/(R_th + R_A) ≈ −R_A/R_th',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '12 V’tan 6 V üreten eşit dirençli bir bölücünün çıkışı 10 MΩ’luk voltmetreyle izlenecek. Yükleme hatası %0,5’i aşmamalı, bölücünün kaynaktan çektiği akım da olabildiğince küçük olmalı. R1 = R2 değerini seç ve gerekçelendir.',
          given: ['Hata ≤ %0,5', 'R_m = 10 MΩ', 'R1 = R2 = R, R_th = R/2'],
          solution: [
            `R_th/(R_th + R_m) ≤ 0,005 → R_th ≤ 0,005·R_m/0,995 ≈ ${fmt(Y.rThMax / 1e3, 1)} kΩ → R ≤ ${fmt((2 * Y.rThMax) / 1e3, 1)} kΩ.`,
            'Akım 12/(2R): R büyüdükçe azalır. İki koşul birlikte en büyük uygun standart değeri ister: **R = 100 kΩ** (R_th = 50 kΩ, hata ≈ %0,498, akım 60 µA).',
            'Daha güvenli pay istenirse 47 kΩ (hata ≈ %0,23, akım ≈ 128 µA). İki seçimde de çıkış ölçüm sırasında kabul edilebilir.',
            'Değerlendirme: hata koşulunu R_th’ye, oradan R’ye çevirmek; akım–doğruluk ödünleşimini belirtmek; standart değer seçmek.',
          ],
          answer: 'R1 = R2 = 100 kΩ (sınırda, 60 µA) ya da daha güvenli 47 kΩ',
          verify: [[Y.rThMax, 50.25e3, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Bir teknisyen 10 V’a bağlı 100 kΩ + 100 kΩ bölücünün çıkışını iki aletle ölçüyor: sayısal multimetre (10 MΩ) ve 10 V kademesinde 20 kΩ/V duyarlıklı analog ölçü aleti (200 kΩ). Okumaları hesapla ve hangisine güvenileceğini yorumla.',
          given: ['V_s = 10 V', 'R1 = R2 = 100 kΩ', 'Analog: 200 kΩ, Sayısal: 10 MΩ'],
          solution: [
            'Düğüm: V_th = 5 V, R_th = 50 kΩ.',
            `Analog: 5 · 200/(50 + 200) = ${fmt(Y.analog, 2)} V (−%20).`,
            `Sayısal: 5 · 10 000/(10 050) ≈ ${fmt(Y.digital, 3)} V (−%0,5).`,
            'Yorum: iki alet de “doğru çalışıyor”; fark aletin değil yüklemenin sonucudur. Sayısal okuma gerçeğe çok yakın; analog okuma R_th = 50 kΩ’luk düğüm için uygun değildir. Analog alet daha düşük R_th’li (ör. 1 kΩ’luk) devrelerde güvenle kullanılabilir.',
          ],
          answer: `Analog ≈ ${fmt(Y.analog, 1)} V, sayısal ≈ ${fmt(Y.digital, 2)} V; fark yüklemeden, sayısal okumaya güvenilir.`,
          verify: [[Y.analog, 4, 0.001]],
        },
      ],
    },

    // ======================================================== 22.2
    {
      id: 'l22-wheatstone',
      intro: [
        { h: 'Köprü = iki bölücünün farkı' },
        { p: 'Wheatstone köprüsü aynı kaynağa bağlı iki gerilim bölücüdür: sol kol R1 (üst) ve R3 (alt), sağ kol R2 (üst) ve R_x (alt). Dedektör (voltmetre) iki orta nokta A ve B arasına bağlanır ve farkı ölçer.' },
        { formula: 'V_AB = V_s · [ R3/(R1 + R3) − R_x/(R2 + R_x) ]', where: 'V_s: köprü besleme gerilimi; A sol, B sağ orta nokta. Eşit kollu köprüde küçük bir değişim için |V_AB| ≈ V_s·ΔR/(4R).' },
        { h: 'Sıfır (denge) yöntemi' },
        { formula: 'V_AB = 0  ⇔  R1·R_x = R2·R3  →  R_x = R3·R2/R1', where: 'Ayarlı standart R3 değiştirilerek dedektör sıfırlanır. Sonuç yalnız direnç **oranlarına** bağlıdır: V_s’deki değişim ve dedektörün kalibrasyonu ya da iç direnci sonucu etkilemez (dengede dedektörden akım geçmez).' },
        { h: 'Sapma yöntemi' },
        { p: 'Köprü bir referans noktasında dengelenip bırakılır; algılayıcının direnci değiştikçe V_AB sıfırdan sapar ve ölçülen gerilimden direnç hesaplanır. Hızlıdır, sürekli okuma verir; ama sonuç V_s’nin ve dedektörün kalibrasyonuna bağlıdır. Büyük değişimlerde V_s·ΔR/4R yaklaşımı yerine tam formül kullanılmalıdır.' },
        { table: { head: ['Köprü tipi', 'Aktif kol', 'Çıkış (ΔR/R = x, küçük)'], rows: [['Çeyrek', '1', 'V_s·x/4'], ['Yarım', '2 (zıt yönde)', 'V_s·x/2'], ['Tam', '4', 'V_s·x']] } },
        { p: 'NTC termistörün direnci sıcaklıkla üstel düşer: R(T) = R₂₅·exp[B·(1/T − 1/298,15 K)]. Gerinim ölçerde ΔR/R = GF·ε (GF ≈ 2). Bu algılayıcılar köprüyle okunur.' },
        { box: 'mistake', text: 'Denge koşulunu R1/R2 = R_x/R3 gibi yanlış eşlemek. Güvenli yol: iki orta noktanın gerilimlerini eşitle (R3/(R1 + R3) = R_x/(R2 + R_x)) ve sadeleştir. Ayrıca sapma yönteminde algılayıcıdan geçen akımın onu ısıtabileceğini (öz ısınma) unutma.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Wheatstone köprüsünün “dengede” olması ne demektir? Dengede dedektörün iç direnci ve kaynak gerilimi sonucu neden etkilemez?',
          solution: [
            'Denge: iki orta noktanın gerilimi eşittir, V_AB = 0; dedektörden akım geçmez.',
            'Akım geçmediği için dedektör direnci devreyi yüklemez; sonsuz ya da düşük olması fark etmez.',
            'Denge koşulu R1·R_x = R2·R3 yalnız oranlardan oluşur. V_AB = V_s·(…) biçiminde V_s bir çarpandır: parantez sıfırsa V_s ne olursa olsun V_AB = 0.',
          ],
          answer: 'V_AB = 0, dedektör akımı sıfır; koşul yalnız direnç oranlarına bağlı.',
        },
        {
          kind: 'hesap', diff: 1,
          q: '10 V’luk köprüde R1 = 10 kΩ, R3 = 8,2 kΩ (sol), R2 = 10 kΩ, R_x = 10 kΩ (sağ). V_AB = V_A − V_B kaç volttur (işaretiyle)?',
          given: ['V_s = 10 V', 'R1 = 10 kΩ, R3 = 8,2 kΩ', 'R2 = 10 kΩ, R_x = 10 kΩ'],
          solution: [
            `V_A = 10 · 8,2/18,2 ≈ ${fmt(10 * 8.2 / 18.2, 3)} V.`,
            'V_B = 10 · 10/20 = 5,000 V.',
            `V_AB ≈ ${fmt(W.v0, 3)} V.`,
          ],
          answer: `V_AB ≈ ${fmt(W.v0, 3)} V`,
          verify: [[W.v0, -0.4945, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Köprü R1 = 2,2 kΩ, R2 = 10 kΩ iken ayarlı R3 = 1,5 kΩ’da dengeleniyor. Bilinmeyen direnç R_x nedir?',
          given: ['R1 = 2,2 kΩ', 'R2 = 10 kΩ', 'R3 = 1,5 kΩ (denge)'],
          solution: [
            'Denge: R1·R_x = R2·R3 → R_x = R3·R2/R1.',
            `R_x = 1,5 k · 10 k/2,2 k ≈ ${fmt(W.rxBal, 0)} Ω.`,
          ],
          answer: `R_x ≈ ${fmt(W.rxBal / 1000, 2)} kΩ`,
          verify: [[W.rxBal, 6818.2, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'R₂₅ = 10 kΩ, B = 3950 K olan NTC termistörün 40 °C’deki direncini hesapla.',
          given: ['R(T) = R₂₅·exp[B(1/T − 1/298,15)]', 'T = 313,15 K'],
          solution: [
            `1/313,15 − 1/298,15 ≈ ${fmt((1 / 313.15 - 1 / 298.15) * 1e6, 2)}·10⁻⁶ K⁻¹.`,
            `B ile çarpım ≈ ${fmt(3950 * (1 / 313.15 - 1 / 298.15), 4)}.`,
            `R(40 °C) = 10 kΩ · e^(${fmt(3950 * (1 / 313.15 - 1 / 298.15), 4)}) ≈ ${fmt(W.rx40, 0)} Ω.`,
          ],
          answer: `≈ ${fmt(W.rx40, 0)} Ω`,
          verify: [[W.rx40, 5301, 0.002]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '25 °C’de dengelenmiş köprü (R1 = R2 = R3 = 10 kΩ, V_s = 10 V) NTC 40 °C’ye ısınınca (R_x ≈ 5,30 kΩ) hangi V_AB’yi verir? Ölçülen V_AB’den R_x’i geri hesapla.',
          given: ['V_s = 10 V', 'R1 = R2 = R3 = 10 kΩ', `R_x ≈ ${fmt(W.rx40, 0)} Ω`],
          solution: [
            `V_B = 10 · R_x/(10 k + R_x) ≈ ${fmt(W.vB, 3)} V; V_A = 5 V.`,
            `V_AB ≈ ${fmt(W.v40, 3)} V.`,
            `Geri hesap: R_x = R2·V_B/(V_s − V_B) = 10 k · ${fmt(W.vB, 3)}/${fmt(10 - W.vB, 3)} ≈ ${fmt(W.rxBack, 0)} Ω.`,
            'Değişim büyük (ΔR/R ≈ −%47): V_s·ΔR/4R yaklaşımı burada kullanılamaz, tam formül gerekir.',
          ],
          answer: `V_AB ≈ ${fmt(W.v40, 3)} V; R_x ≈ ${fmt(W.rxBack, 0)} Ω`,
          verify: [[W.rxBack, W.rx40, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Eşit kollu (hepsi R) 5 V’luk köprüde bir kol %1 artıyor. |V_AB|’yi yaklaşık formülle ve tam formülle hesapla, farkı yorumla.',
          given: ['V_s = 5 V', 'ΔR/R = %1'],
          solution: [
            `Yaklaşık: V_s·ΔR/(4R) = 5 · 0,01/4 = ${fmt(W.approx * 1000, 2)} mV.`,
            `Tam: 5 · (0,5 − 1,01/2,01) ≈ ${fmt(Math.abs(W.exact) * 1000, 2)} mV.`,
            'Fark ≈ %0,5: küçük değişimde yaklaşım iyi; köprü çıkışı aslında hafif doğrusal değildir (x/(4 + 2x)).',
          ],
          answer: `≈ ${fmt(W.approx * 1000, 1)} mV (tam ${fmt(Math.abs(W.exact) * 1000, 2)} mV)`,
          verify: [[Math.abs(W.exact), (5 * 0.01) / (4 + 2 * 0.01), 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Gerinim ölçer (GF = 2, 350 Ω) 500 µε gerinime maruz kalıyor. 5 V’luk çeyrek köprüde çıkış ne olur? Yarım ve tam köprüde?',
          given: ['GF = 2', 'ε = 500·10⁻⁶', 'V_s = 5 V'],
          solution: [
            `ΔR/R = GF·ε = ${fmt(W.dR * 1000, 1)}·10⁻³ (ΔR = 0,35 Ω).`,
            `Çeyrek: V_s·x/4 = 5·0,001/4 = ${fmt(W.quarter * 1000, 2)} mV.`,
            `Yarım: ${fmt(2 * W.quarter * 1000, 2)} mV; tam: ${fmt(4 * W.quarter * 1000, 2)} mV.`,
            'Çıkış milivolt mertebesinde: bir enstrümantasyon yükselteciyle yükseltilir.',
          ],
          answer: `Çeyrek ${fmt(W.quarter * 1000, 2)} mV, yarım ${fmt(2 * W.quarter * 1000, 1)} mV, tam ${fmt(4 * W.quarter * 1000, 0)} mV`,
          verify: [[W.quarter, 1.25e-3, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Köprüde (R1 = 10 kΩ, R3 = 8,2 kΩ, R2 = R_x = 10 kΩ) A–B uçlarından görülen Thevenin direnci nedir? 10 MΩ’luk voltmetre V_AB’yi ne kadar eksik okur?',
          given: ['V_s ideal kaynak (kısa devre sayılır)'],
          solution: [
            'Kaynak kısa devre edilince A’dan toprağa R1 ‖ R3, B’den toprağa R2 ‖ R_x görülür; ikisi A–B arasında seridir.',
            `R_th = 10k ‖ 8,2k + 10k ‖ 10k ≈ ${fmt(par(10e3, 8.2e3) / 1e3, 3)} + 5 = ${fmt(W.rth / 1e3, 2)} kΩ.`,
            `Yükleme: R_th/(R_th + R_m) ≈ %${fmt(W.load, 3)} → V_AB ≈ ${fmt(W.v0 * (1 - W.load / 100), 4)} V okunur.`,
            'Dengede (V_AB = 0) bu etki tümüyle kaybolur: sıfır yönteminin bir üstünlüğü.',
          ],
          answer: `R_th ≈ ${fmt(W.rth / 1e3, 2)} kΩ; ≈ %${fmt(W.load, 2)} eksik`,
          verify: [[W.rth, 9505, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'R1 = R2 = R_x = 10 kΩ, V_s = 10 V olan köprü R3 = 10 kΩ’da dengede. Denge yakınında V_AB’nin R3’e duyarlılığı (mV/Ω) nedir? Dedektör ±10 mV’tan küçük sapmayı ayırt edemiyorsa R_x hangi çözünürlükle ölçülür?',
          given: ['dV_A/dR3 = V_s·R1/(R1 + R3)²'],
          solution: [
            `dV_AB/dR3 = 10·10k/(20k)² = ${fmt(W.sens * 1000, 2)} mV/Ω (sayısal fark ile ${fmt(W.sensNum * 1000, 3)} mV/Ω).`,
            `±10 mV → ΔR3 ≈ ±${fmt(W.res, 0)} Ω.`,
            `R_x = R3 olduğundan çözünürlük ≈ ±${fmt(W.res, 0)} Ω, yani ±%${fmt((W.res / 10e3) * 100, 1)}. Daha iyi çözünürlük için V_s artırılır ya da daha duyarlı dedektör kullanılır (öz ısınmaya dikkat).`,
          ],
          answer: `${fmt(W.sens * 1000, 2)} mV/Ω; ±${fmt(W.res, 0)} Ω (±%${fmt((W.res / 10e3) * 100, 1)})`,
          verify: [[W.sens, W.sensNum, 0.001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Wheatstone köprüsünün denge koşulu R1·R_x = R2·R3’ü türet ve köprü çıkışının V_s’ye bağlı olsa bile denge noktasının neden V_s’den bağımsız olduğunu göster.',
          solution: [
            'Dedektör akımı sıfırken iki kol bağımsız bölücüdür: V_A = V_s·R3/(R1 + R3), V_B = V_s·R_x/(R2 + R_x).',
            'Denge: V_A = V_B → R3/(R1 + R3) = R_x/(R2 + R_x).',
            'İçler-dışlar: R3(R2 + R_x) = R_x(R1 + R3) → R3R2 + R3R_x = R_xR1 + R_xR3 → R2R3 = R1R_x.',
            'V_AB = V_s·[R3/(R1 + R3) − R_x/(R2 + R_x)]: V_s yalnız çarpandır; köşeli parantez sıfırsa V_AB her V_s için sıfırdır.',
          ],
          answer: 'R1·R_x = R2·R3; V_s ortak çarpan olduğundan denge V_s’den bağımsız.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'R₂₅ = 10 kΩ’luk NTC ile 25 °C’de dengede olan bir sıcaklık köprüsü tasarla. Öz ısınmayı önlemek için termistörde harcanan güç 0,1 mW’ı aşmamalı. Sabit dirençleri ve en büyük besleme gerilimini seç, gerekçelendir.',
          given: ['R_NTC(25 °C) = 10 kΩ', 'P_NTC ≤ 0,1 mW'],
          solution: [
            'Dengede ve en yüksek duyarlılık için eşit kollar: R1 = R2 = R3 = 10 kΩ (metal film, düşük sıcaklık katsayısı).',
            `P = I²R ≤ 0,1 mW → I ≤ √(10⁻⁴/10⁴) = ${fmt(W.iMax * 1000, 2)} mA.`,
            `Sağ kolun akımı V_s/(R2 + R_x) → V_s ≤ 0,1 mA · 20 kΩ = ${fmt(W.vsMax, 1)} V (25 °C’de). Termistör gücü P = V_s²·R_x/(R2 + R_x)² en büyük değerini R_x = R2’de (25 °C) alır; ısınınca R_x düşer, akım artar ama termistördeki güç azalır (40 °C’de 2 V ile ≈ ${fmt((4 * W.rx40) / (10e3 + W.rx40) ** 2 * 1000, 3)} mW). Direnç toleransları ve pay için V_s ≈ 1,5 V seçilir (25 °C’de ≈ ${fmt((1.5 ** 2 / 40e3) * 1000, 3)} mW).`,
            'Çıkış küçük olacağından bir enstrümantasyon yükselteci ile yükseltilir; büyük sıcaklık aralığında tam formül ya da tablo ile doğrusallaştırma yapılır.',
            'Değerlendirme: eşit kol seçimi, güç sınırından akım ve V_s hesabı, sıcaklıkla akım artışını hesaba katma.',
          ],
          answer: `R1 = R2 = R3 = 10 kΩ; V_s ≤ ${fmt(W.vsMax, 0)} V (pay ile ≈ 1,5 V)`,
          verify: [[W.vsMax, 2, 0.0001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Aynı NTC iki yöntemle izleniyor: (a) sapma yöntemi (V_AB okunup R_x hesaplanıyor), (b) her ölçümde R3 ayarlanarak sıfır yöntemi. Laboratuvarda köprü beslemesi fark edilmeden 10 V’tan 9 V’a düşüyor. İki yöntemin sonuçlarını yorumla ve karşılaştır.',
          solution: [
            'Sapma: V_AB, V_s ile orantılıdır; 9 V’ta %10 küçük okunur. R_x hesabında V_s = 10 V kullanılırsa R_x (ve sıcaklık) sistematik olarak hatalı çıkar.',
            'Sıfır: denge R1R_x = R2R3 yalnız oranlara bağlı; V_s’nin değişmesi denge noktasını değiştirmez. Yalnız dedektör duyarlılığı %10 azalır (çözünürlük biraz kötüleşir).',
            'Karşılaştırma: sapma yöntemi hızlı, sürekli ve otomatikleştirilebilir ama kaynak ve dedektör kalibrasyonuna bağımlı; sıfır yöntemi yavaş ama kaynaktan ve dedektör kalibrasyonundan bağımsız, daha doğru.',
            'Çözüm önerisi (sapma için): oran-ölçer (ratiometric) yapı; V_AB’yi ve V_s’yi aynı ADC referansıyla ölç.',
          ],
          answer: 'Sapma yöntemi %10 hatalı okur; sıfır yöntemi etkilenmez (yalnız duyarlılık düşer).',
        },
      ],
    },

    // ======================================================== 22.3
    {
      id: 'l22-belirsizlik',
      intro: [
        { h: 'Hata ve belirsizlik' },
        { list: [
          '**Mutlak hata** Δx = x_ölç − x_gerçek; **bağıl hata** Δx/x (genellikle %).',
          '**Sistematik hata** her ölçümde aynı yön ve büyüklüktedir (kalibrasyon, yükleme, tolerans): ortalama almakla azalmaz, belirlenip düzeltilir.',
          '**Rastgele hata** ölçümden ölçüme değişir: N ölçümün ortalamasının standart sapması σ/√N’dir.',
          'Sonuç daima belirsizliğiyle yazılır: x = 5,12 V ± 0,04 V. Belirsizlik 1–2 anlamlı basamağa yuvarlanır, sonuç da aynı basamağa.',
        ] },
        { h: 'Belirsizliğin yayılımı' },
        { formula: 'Δy ≈ Σ |∂f/∂xᵢ|·Δxᵢ  (en kötü durum)      u_y = √(Σ (∂f/∂xᵢ · uᵢ)²)  (RSS, bağımsız)', where: 'Toplam/farkta **mutlak**, çarpım/bölümde **bağıl** belirsizlikler toplanır; üs çarpan olarak gelir: y = xⁿ → Δy/y = |n|·Δx/x.' },
        { h: 'Gerilim bölücüde' },
        { formula: 'V_ç = V_s·k,  k = R2/(R1 + R2)      ΔV_ç/V_ç ≈ (1 − k)·(ε₂ − ε₁)', where: 'ε₁, ε₂: dirençlerin bağıl sapmaları. Ortak sapma (ikisi aynı yönde) sadeleşir; zıt sapma en kötü durumdur: ±(1 − k)·2t. k = 0,5 ve ±%5 dirençte ±%5; k = 0,1’de ±%9.' },
        { table: { head: ['Yöntem', 'Ne zaman?', 'k = 0,5, ±%5 bölücü'], rows: [['En kötü durum', 'Güvenlik/sınır garantisi', '±250 mV (5 V’ta)'], ['RSS (karesel toplam)', 'Bağımsız rastgele sapmalar', '≈ ±177 mV']] } },
        { p: 'Sayısal multimetre doğruluğu ±(%okuma + sayım) biçiminde verilir: “±(%0,5 + 2)” 0,01 V çözünürlükte 10,00 V okumada ±(0,05 + 0,02) = ±0,07 V demektir.' },
        { box: 'mistake', text: 'Bağımsız belirsizlikleri her zaman doğrudan toplamak (aşırı kötümser) ya da ortak kaynaklı sapmaları RSS ile birleştirmek (iyimser). Ayrıca aletin gösterdiği basamak sayısını doğrulukla karıştırmak: 5 basamak göstermek, 5 basamak doğru demek değildir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Sistematik ve rastgele hatayı tanımla, her birine bir ölçme örneği ver. Aynı ölçümü 100 kez tekrarlayıp ortalama almak hangisini azaltır, neden?',
          solution: [
            'Sistematik hata: her ölçümde aynı yönde ve büyüklükte (ör. voltmetrenin yükleme etkisi, kalibrasyon kayması, direnç toleransı).',
            'Rastgele hata: ölçümden ölçüme değişen, ortalaması sıfır dalgalanmalar (ör. gürültü, okuma titremesi).',
            'Ortalama yalnız rastgele hatayı azaltır: ortalamanın standart sapması σ/√N (100 ölçümde 10 kat). Sistematik hata her ölçümde aynı olduğundan ortalamada da aynen kalır; kalibrasyon ya da modelle düzeltilir.',
          ],
          answer: 'Ortalama rastgele hatayı √N kat azaltır; sistematik hata ortalamayla gitmez.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Gerçek değeri 3,30 V olan bir gerilim 3,27 V ölçülüyor. Mutlak ve bağıl hatayı bul.',
          given: ['x_gerçek = 3,30 V', 'x_ölç = 3,27 V'],
          solution: [
            'Mutlak hata: 3,27 − 3,30 = −0,03 V.',
            `Bağıl hata: −0,03/3,30 ≈ −%${fmt(-U.rel * 100, 2)}.`,
          ],
          answer: `−0,03 V; ≈ −%${fmt(-U.rel * 100, 2)}`,
          verify: [[U.rel, -0.03 / 3.3, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '10 V kaynak ve R1 = R2 = 10 kΩ (±%5) bölücünün çıkışı (anma 5 V) en kötü durumda en çok kaç volt olabilir?',
          given: ['V_s = 10 V', 'R1 = R2 = 10 kΩ ± %5'],
          solution: [
            'Çıkış R2 ile artar, R1 ile azalır: en büyük değer R2 = 10,5 kΩ, R1 = 9,5 kΩ köşesinde.',
            `V_max = 10 · 10,5/20 = ${fmt(U.wc, 3)} V.`,
            'Formülle: (1 − k)·2t = 0,5 · %10 = +%5.',
          ],
          answer: `${fmt(U.wc, 2)} V (+%5)`,
          verify: [[U.wc, 5 * 1.05, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı bölücüde (k = 0,5, iki direnç bağımsız ±%5) karesel toplam (RSS) belirsizliği kaç mV’tur? En kötü durumla oranı nedir?',
          given: ['V_ç = 5 V', 'k = 0,5', 't₁ = t₂ = %5'],
          solution: [
            'u = V_ç·(1 − k)·√(t₁² + t₂²).',
            `u = 5 · 0,5 · √(0,05² + 0,05²) ≈ ${fmt(U.rss, 0)} mV.`,
            'En kötü durum 250 mV: oran 1/√2 ≈ 0,707.',
          ],
          answer: `≈ ${fmt(U.rss, 0)} mV`,
          verify: [[U.rss, 250 / Math.SQRT2, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı ±%5 dirençlerle 10:1 bölücü (R1 = 9 kΩ, R2 = 1 kΩ, k = 0,1) kuruluyor. Çıkışın en kötü durum bağıl hatası birinci derece yaklaşımla ve tam hesapla yüzde kaçtır?',
          given: ['R1 = 9 kΩ, R2 = 1 kΩ, ±%5', 'V_s = 10 V'],
          solution: [
            'Yaklaşık: (1 − k)·2t = 0,9 · %10 = %9.',
            `Tam: R2 = 1,05 kΩ, R1 = 8,55 kΩ → V = 10 · 1,05/9,6 ≈ ${fmt((10 * 1.05) / 9.6, 4)} V → +%${fmt(U.k01, 2)}.`,
            'Küçük oranlarda hata iki toleransın toplamına yaklaşır: hassas küçük oranlı bölücülerde daha sıkı toleranslı dirençler gerekir.',
          ],
          answer: `≈ %9 (tam: +%${fmt(U.k01, 2)})`,
          verify: [[U.k01, 9.375, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Bir dirençte harcanan güç P = V²/R ile hesaplanıyor: V = 12 V ± %1, R = 100 Ω ± %2. P’yi, en kötü durum ve RSS bağıl belirsizliğini bul.',
          given: ['V = 12 V ± %1', 'R = 100 Ω ± %2'],
          solution: [
            `P = 144/100 = ${fmt(U.P, 2)} W.`,
            `En kötü durum: 2·%1 + %2 = %${fmt(U.Pwc, 0)} → ±${fmt(U.P * U.Pwc * 10, 1)} mW.`,
            `RSS: √((2·1)² + 2²) ≈ %${fmt(U.Prss, 2)} → ±${fmt(U.P * U.Prss * 10, 1)} mW.`,
          ],
          answer: `P = ${fmt(U.P, 2)} W; en kötü ±%4, RSS ±%${fmt(U.Prss, 2)}`,
          verify: [[U.Prss, 2 * Math.SQRT2, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Doğruluğu ±(%0,5 + 2 sayım), çözünürlüğü 0,01 V olan multimetre 4,73 V okuyor. Belirsizlik kaç volttur? Sonucu doğru biçimde yaz.',
          given: ['Okuma 4,73 V', '±(%0,5 + 2 sayım)', '1 sayım = 0,01 V'],
          solution: [
            `%0,5 · 4,73 ≈ ${fmt(0.005 * 4.73, 4)} V; 2 sayım = 0,02 V.`,
            `Toplam ±${fmt(U.dmm, 4)} V → ±0,04 V’a yuvarlanır.`,
            'Sonuç: V = 4,73 V ± 0,04 V.',
          ],
          answer: `±${fmt(U.dmm, 3)} V → 4,73 V ± 0,04 V`,
          verify: [[U.dmm, 0.04365, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: `Bir gerilim 10 kez ölçülüyor (V): ${U.data.map((x) => fmt(x, 2)).join('; ')}. Ortalamayı, örnek standart sapmayı ve ortalamanın standart belirsizliğini bul.`,
          given: ['N = 10', 's = √(Σ(xᵢ − x̄)²/(N − 1))', 'u = s/√N'],
          solution: [
            `x̄ = Σxᵢ/10 = ${fmt(U.mean, 3)} V.`,
            `s = ${fmt(U.sd * 1000, 1)} mV (kareler toplamı formülüyle de ${fmt(U.sdAlt * 1000, 1)} mV).`,
            `u(x̄) = s/√10 ≈ ${fmt(U.sem * 1000, 1)} mV.`,
            `Sonuç: V = ${fmt(U.mean, 3)} V ± ${fmt(U.sem * 1000, 0)} mV (yalnız rastgele bileşen; aletin sistematik belirsizliği ayrıca eklenir).`,
          ],
          answer: `x̄ = ${fmt(U.mean, 3)} V, s ≈ ${fmt(U.sd * 1000, 1)} mV, u ≈ ${fmt(U.sem * 1000, 1)} mV`,
          verify: [[U.sd, U.sdAlt, 0.0001], [U.mean, 5.002, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Akım, R = 0,1 Ω ± %1 şönt üzerindeki gerilimle ölçülüyor: V = 250 mV ± %0,5. I’yı ve en kötü durum ile RSS bağıl belirsizliğini bul.',
          given: ['V = 250 mV ± %0,5', 'R = 0,1 Ω ± %1'],
          solution: [
            `I = V/R = 0,25/0,1 = ${fmt(U.I, 2)} A.`,
            `Bölümde bağıl belirsizlikler toplanır: en kötü %${fmt(U.Iwc, 1)} → ±${fmt(U.I * U.Iwc / 100 * 1000, 1)} mA.`,
            `RSS: √(0,5² + 1²) ≈ %${fmt(U.Irss, 2)} → ±${fmt(U.I * U.Irss / 100 * 1000, 0)} mA.`,
            'Belirsizlik bütçesinde en büyük kalem şönt direnci: önce onu iyileştirmek gerekir.',
          ],
          answer: `I = 2,5 A; en kötü ±%1,5, RSS ≈ ±%${fmt(U.Irss, 2)}`,
          verify: [[U.Irss, Math.sqrt(1.25), 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Gerilim bölücü çıkışının bağıl duyarlılığının ΔV_ç/V_ç ≈ (1 − k)(ε₂ − ε₁) olduğunu kısmi türevlerle türet (k = R2/(R1 + R2)). Ortak sapmanın neden sadeleştiğini açıkla.',
          solution: [
            'V_ç = V_s·R2/(R1 + R2).',
            '∂V_ç/∂R2 = V_s·R1/(R1 + R2)² → (R2/V_ç)·∂V_ç/∂R2 = R1/(R1 + R2) = 1 − k.',
            '∂V_ç/∂R1 = −V_s·R2/(R1 + R2)² → (R1/V_ç)·∂V_ç/∂R1 = −R1/(R1 + R2) = −(1 − k).',
            'Birinci derece: ΔV_ç/V_ç ≈ (1 − k)·ΔR2/R2 − (1 − k)·ΔR1/R1 = (1 − k)(ε₂ − ε₁).',
            'Ortak sapma ε₁ = ε₂ ise fark sıfırdır: çıkış yalnız orana bağlıdır. Zıt sapma (ε₂ = +t, ε₁ = −t) en kötü durumdur: (1 − k)·2t.',
          ],
          answer: 'ΔV_ç/V_ç ≈ (1 − k)(ε₂ − ε₁); ortak sapma oranı değiştirmez.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '10 V ± %0,2 referanstan 5 V üreten bölücünün çıkışı en kötü durumda ±%1 içinde kalmalı. Direnç toleransını seç (standart: %5, %1, %0,5, %0,1) ve gerekçelendir.',
          given: ['V_s: ±%0,2', 'k = 0,5', 'Hedef: ±%1 en kötü durum'],
          solution: [
            'En kötü durum: kaynak + bölücü = %0,2 + (1 − k)·2t ≤ %1.',
            `0,5·2t ≤ %0,8 → t ≤ %${fmt(U.tMax, 1)}.`,
            `%1 yetmez (toplam %1,2); **%0,5** seçilir: toplam %0,2 + %0,5 = %0,7. Tam hesap denetimi: en kötü köşede ≈ +%${fmt(U.chk * 100, 2)}.`,
            'Ek: dirençlerin sıcaklık katsayısı ve eskime de bütçeye girer; eşlenmiş direnç dizisi ortak kaymaları sadeleştirir.',
            'Değerlendirme: kaynağı bütçeye katmak, bölücü formülü, en yakın uygun standart tolerans, gerekçe.',
          ],
          answer: '±%0,5 dirençler (en kötü toplam ≈ %0,7)',
          verify: [[U.tMax, 0.8, 0.0001], [U.chk * 100, 0.7, 0.01]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'İki laboratuvar aynı referans gerilimini ölçüyor: A: 5,0213 V ± 0,0437 V, B: 4,962 V ± 0,010 V. Sonuçların yazımını düzelt ve iki ölçümün birbiriyle uyumlu olup olmadığını yorumla.',
          solution: [
            'Belirsizlik 1–2 anlamlı basamağa yuvarlanır, sonuç aynı basamağa: A = 5,02 V ± 0,04 V; B = 4,962 V ± 0,010 V doğru yazılmış.',
            'Aralıklar: A: 4,98 … 5,06 V; B: 4,952 … 4,972 V. Örtüşmüyorlar (fark 0,06 V; birleşik belirsizlik √(0,04² + 0,01²) ≈ 0,041 V).',
            'Fark birleşik belirsizliğin yaklaşık 1,4 katı: güçlü bir çelişki değil ama sınırda; olası sistematik farklar (kalibrasyon, yükleme, sıcaklık) araştırılmalı.',
            'Örnek tam cevap: “A’nın yazımı aşırı basamak taşıyor; aralıklar örtüşmüyor ama fark birleşik belirsizlik mertebesinde — sistematik etkiler incelenmeli.”',
          ],
          answer: 'A = 5,02 ± 0,04 V; aralıklar örtüşmüyor, fark ≈ 1,4·u_birleşik: sınırda, sistematik etkiler incelenmeli.',
          verify: [[Math.hypot(0.04, 0.01), 0.04123, 0.001]],
        },
      ],
    },

    // ======================================================== 22.4
    {
      id: 'l22-osiloskop',
      intro: [
        { h: 'Önce ekranı kur' },
        { p: 'Osiloskop ekranı yatayda tipik 10, dikeyde 8 bölmedir. **Zaman/bölme** ayarı ekranda 2–5 periyot görülecek biçimde, **volt/bölme** ayarı dalga dikeyde olabildiğince büyük ama ekrandan taşmayacak biçimde seçilir. Tetikleme kararlı bir görüntü için gereklidir; AC kuplaj DC bileşeni süzer.' },
        { formula: 'T = (bölme sayısı) × (zaman/bölme)      f = 1/T      φ = 360°·Δt/T', where: 'Δt: iki kanalın aynı yöndeki sıfır geçişleri arasındaki süre. Geride kalan dalganın fazı negatif yazılır.' },
        { h: 'Genlik ölçüleri' },
        { table: { head: ['Dalga', 'V_rms', 'Ortalama (doğrultulmuş)'], rows: [['Sinüs', 'V_t/√2 = V_tt/(2√2)', '2V_t/π'], ['Kare (simetrik)', 'V_t', 'V_t'], ['Üçgen (simetrik)', 'V_t/√3', 'V_t/2'], ['Yarım dalga doğrultulmuş sinüs', 'V_t/2', 'V_t/π']] } },
        { formula: 'V_rms² = V_DC² + V_ac,rms²', where: 'DC ve AC bileşenlerin çapraz terimi bir periyotta sıfır ortalama verir. “True RMS” aletler bu toplamı ölçer; AC kuplajlı aletler yalnız V_ac,rms’i gösterir. Ortalama-duyarlı (true RMS olmayan) aletler sinüse göre 1,111 çarpanıyla ölçeklenmiştir: sinüs olmayan dalgada hata yapar.' },
        { h: 'Bant genişliği' },
        { p: 'Osiloskobun bant genişliği BW ile yükselme süresi yaklaşık t_r ≈ 0,35/BW ilişkilidir. Ölçülen yükselme süresi t_ölç² ≈ t_sinyal² + t_osiloskop² olduğundan, sinyalin yükselme süresinin en az 3–5 katı hızlı bir osiloskop gerekir.' },
        { box: 'mistake', text: 'Tepe-tepe değeri RMS sanmak ya da kare/üçgen dalgaya sinüs formülünü uygulamak. Ayrıca ×10 probla ölçüp osiloskobun ×1 ayarında okumak (değerler 10 kat küçük görünür) ve probu kompanze etmemek (kare dalgada aşma ya da yuvarlanmış köşe).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Osiloskopta 200 Hz’lik bir sinüsü ölçerken zaman tabanı 50 ms/bölme’de kalmışsa neden periyot ölçülemez? Uygun ayarı nasıl seçersin?',
          solution: [
            '10 bölmelik ekran 500 ms gösterir; T = 5 ms olduğundan ekrana 100 periyot sığar: dalga bir “bant” gibi görünür, kenarlar ayırt edilemez.',
            'Kural: ekranda 2–5 periyot. 10 bölmede 2 periyot → 1 ms/bölme, 4 periyot → 2 ms/bölme.',
            '2 ms/bölme seçilirse bir periyot 2,5 bölme olur; bölme okuması ve imleçlerle ölçüm kolaylaşır.',
          ],
          answer: 'Ekrana 100 periyot sığar; 1–2 ms/bölme seçilmeli (2–5 periyot).',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Zaman tabanı 2 ms/bölme iken bir periyot 2,5 bölme kaplıyor. Periyot ve frekans nedir?',
          given: ['2 ms/bölme', '2,5 bölme'],
          solution: [
            'T = 2,5 × 2 ms = 5 ms.',
            `f = 1/5 ms = ${fmt(1 / 0.005, 0)} Hz.`,
          ],
          answer: 'T = 5 ms, f = 200 Hz',
          verify: [[1 / (2.5 * 0.002), 200, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'İki sinüsün periyodu 10 ms; ikinci kanalın sıfır geçişi birincininkinden 1,25 ms sonra geliyor. Faz farkı kaç derecedir, hangi dalga geride?',
          given: ['T = 10 ms', 'Δt = 1,25 ms'],
          solution: [
            `φ = 360° · 1,25/10 = ${fmt((360 * 1.25) / 10, 0)}°.`,
            'İkinci kanal daha geç geçtiği için 45° geridedir (φ = −45°).',
          ],
          answer: 'İkinci kanal 45° geride',
          verify: [[(360 * 1.25) / 10, 45, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '5 V tepe, 200 Hz sinüs, iç direnci 50 Ω olan jeneratörden R = 10 kΩ ve C = 100 nF’lık RC alçak geçirene uygulanıyor. Kondansatör geriliminin tepeden tepeye değerini ve RMS değerini bul (osiloskop yüklemesi ihmal).',
          given: ['V_t = 5 V, f = 200 Hz', 'R_toplam = 10 050 Ω', 'C = 100 nF'],
          solution: [
            `f_c = 1/(2π·10 050·10⁻⁷) ≈ ${fmt(S.fc, 1)} Hz.`,
            `|H| = 1/√(1 + (200/${fmt(S.fc, 1)})²) ≈ ${fmt(S.H, 4)} (empedans oranıyla denetim: X_C/|Z| ≈ ${fmt(S.Hc, 4)}).`,
            `V_tt = 2·5·${fmt(S.H, 4)} ≈ ${fmt(S.pp, 2)} V.`,
            `V_rms = V_tt/(2√2) ≈ ${fmt(S.rms, 3)} V.`,
          ],
          answer: `V_tt ≈ ${fmt(S.pp, 2)} V, V_rms ≈ ${fmt(S.rms, 2)} V`,
          verify: [[S.H, S.Hc, 0.0001], [S.rms, (5 / Math.SQRT2) * S.H, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı devrede (f = 200 Hz, f_c ≈ 158,4 Hz) kondansatör gerilimi girişten kaç derece geridedir ve osiloskopta iki sıfır geçişi arasında kaç milisaniye görülür?',
          given: [`f_c ≈ ${fmt(S.fc, 1)} Hz`, 'T = 5 ms'],
          solution: [
            `φ = arctan(f/f_c) = arctan(${fmt(S.f / S.fc, 3)}) ≈ ${fmt(S.ph, 1)}° (geride).`,
            `Δt = φ/360°·T = ${fmt(S.ph, 1)}/360 · 5 ms ≈ ${fmt(S.dt, 3)} ms.`,
          ],
          answer: `≈ ${fmt(S.ph, 1)}° geride; Δt ≈ ${fmt(S.dt, 2)} ms`,
          verify: [[S.dt, 0.717, 0.002]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Tepeden tepeye 20 V olan simetrik üçgen dalganın RMS değerini bul. Aynı tepe değerli kare ve sinüs dalgalarınınkiyle karşılaştır.',
          given: ['V_tt = 20 V → V_t = 10 V'],
          solution: [
            `Üçgen: V_t/√3 = 10/√3 ≈ ${fmt(S.tri, 2)} V (bir periyodun sayısal ortalamasıyla da ${fmt(S.triNum, 2)} V).`,
            'Kare: V_t = 10 V. Sinüs: 10/√2 ≈ 7,07 V.',
            'Tepe değeri aynı olsa da dalga zamanının ne kadarını tepeye yakın geçirirse RMS’i o kadar büyük olur.',
          ],
          answer: `Üçgen ≈ ${fmt(S.tri, 2)} V; kare 10 V; sinüs ≈ 7,07 V`,
          verify: [[S.tri, S.triNum, 0.0005]],
        },
        {
          kind: 'hesap', diff: 2,
          q: `Kondansatör geriliminin AC bileşeni ${fmt(S.rms, 2)} V RMS. Multimetrenin (true RMS, DC + AC) 3,0 V göstermesi için jeneratöre ne kadar DC kayma eklenmelidir? (Kondansatör DC’yi aynen iletir.)`,
          given: [`V_ac,rms = ${fmt(S.rms, 3)} V`, 'Hedef V_rms = 3,0 V'],
          solution: [
            'V_rms² = V_DC² + V_ac,rms².',
            `V_DC = √(9 − ${fmt(S.rms, 3)}²) ≈ ${fmt(S.vdc, 2)} V.`,
            'Kondansatör DC’de açık devre olduğundan kayma, (alet yüklemesi ihmal edilirse) kondansatöre aynen ulaşır.',
          ],
          answer: `≈ ${fmt(S.vdc, 2)} V DC kayma`,
          verify: [[Math.hypot(S.vdc, S.rms), 3, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Tepe değeri V_t olan yarım dalga doğrultulmuş sinüs, sinüse göre kalibre edilmiş ortalama-duyarlı (true RMS olmayan) bir aletle ölçülüyor. Alet ne gösterir ve gerçek RMS’e göre hata yüzde kaçtır?',
          given: ['Gerçek RMS = V_t/2', 'Ortalama = V_t/π', 'Alet: 1,1107 × ortalama'],
          solution: [
            `Gerçek RMS = 0,5·V_t (sayısal tümlemeyle ${fmt(S.hwRmsNum, 4)}·V_t).`,
            'Ortalama = V_t/π ≈ 0,3183·V_t.',
            `Alet = 1,1107 × 0,3183·V_t ≈ ${fmt(S.hwRead, 4)}·V_t.`,
            `Hata ≈ −%${fmt(-S.hwErr, 1)} (eksik okur): sinüs olmayan dalgalarda true RMS alet gerekir.`,
          ],
          answer: `≈ ${fmt(S.hwRead, 3)}·V_t gösterir; ≈ −%${fmt(-S.hwErr, 0)} hata`,
          verify: [[S.hwRmsNum, S.hwRms, 0.0005], [S.hwErr, -29.3, 0.003]],
        },
        {
          kind: 'hesap', diff: 3,
          q: '20 MHz bant genişlikli osiloskop bir sinyalin yükselme süresini 25 ns ölçüyor. Osiloskobun kendi yükselme süresi nedir ve sinyalin gerçek yükselme süresi yaklaşık kaçtır?',
          given: ['BW = 20 MHz', 't_ölç = 25 ns', 't_r ≈ 0,35/BW'],
          solution: [
            `t_osc ≈ 0,35/20 MHz = ${fmt(S.trScope * 1e9, 1)} ns.`,
            `t_sinyal ≈ √(25² − ${fmt(S.trScope * 1e9, 1)}²) ≈ ${fmt(S.trTrue * 1e9, 1)} ns.`,
            'Ölçülen değer gerçeğinden ≈ %40 büyük: bu sinyal için 20 MHz yetersiz; 3–5 kat hızlı (≥ 100 MHz) osiloskop gerekir.',
          ],
          answer: `t_osc ≈ ${fmt(S.trScope * 1e9, 1)} ns; gerçek ≈ ${fmt(S.trTrue * 1e9, 1)} ns`,
          verify: [[S.trTrue, 17.85e-9, 0.002]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Sinüs için V_rms = V_t/√2 olduğunu ve DC bileşenli bir sinyalde V_rms² = V_DC² + V_ac,rms² olduğunu tanımdan türet.',
          solution: [
            'Tanım: V_rms² = (1/T)∫₀ᵀ v² dt.',
            'Sinüs: v = V_t·sin ωt → v² = V_t²·(1 − cos 2ωt)/2. cos teriminin bir periyotta ortalaması 0 → V_rms² = V_t²/2 → V_rms = V_t/√2.',
            'DC + AC: v = V_DC + v_ac(t), v_ac’ın ortalaması 0. v² = V_DC² + 2V_DC·v_ac + v_ac².',
            'Ortalama: V_DC² + 2V_DC·⟨v_ac⟩ + ⟨v_ac²⟩ = V_DC² + 0 + V_ac,rms².',
          ],
          answer: 'V_rms = V_t/√2; çapraz terim sıfır ortalamalı olduğundan V_rms² = V_DC² + V_ac,rms².',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '5 V DC beslemenin üzerindeki 1 kHz, yaklaşık 0,2 V tepe-tepe dalgalanmayı ölçmek için osiloskop ayarlarını (kuplaj, volt/bölme, zaman/bölme, tetikleme) seç ve gerekçelendir. Ekran 10 × 8 bölme.',
          given: ['DC = 5 V', 'Dalgalanma ≈ 0,2 V tt, 1 kHz', 'Ekran 10 yatay × 8 dikey bölme'],
          solution: [
            'Kuplaj: **AC**. DC kuplajda 5 V’u ekranda tutmak için ≥ 1 V/bölme gerekir; 0,2 V dalgalanma 0,2 bölme olur, okunamaz. AC kuplaj DC’yi süzer (alt kesim birkaç Hz, 1 kHz’i etkilemez).',
            'Volt/bölme: dalgalanma ekranın yarısından fazlasını kaplasın: 50 mV/bölme → 4 bölme (20 mV/bölme → 10 bölme, 8 bölmelik ekrandan taşar).',
            'Zaman/bölme: T = 1 ms; 2–5 periyot için 0,2–0,5 ms/bölme (0,5 ms/bölme → 5 periyot).',
            'Tetikleme: kanalın kendisinden, AC kuplajlı tetik, seviye ≈ 0; gürültülüyse HF reddi. Prob ×10 ve kompanze; toprak ucu kısa (uzun toprak kablosu anahtarlama gürültüsü toplar).',
            'Değerlendirme: AC kuplaj gerekçesi, volt/bölme hesabı, zaman tabanı hesabı, tetik ve prob önlemleri.',
          ],
          answer: 'AC kuplaj, 50 mV/bölme, 0,2–0,5 ms/bölme, kanaldan AC tetik',
          verify: [[0.2 / 0.05, 4, 0.0001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: '×10 probla osiloskobun 1 kHz kalibrasyon kare dalgası ölçülüyor. Bir probda kenarlarda belirgin aşma (sivri tepecik), diğerinde yuvarlanmış köşeler görülüyor. Bunu yorumla ve ne yapılması gerektiğini açıkla.',
          solution: [
            '×10 prob, 9 MΩ’luk prob direnci ile osiloskobun 1 MΩ girişinden oluşan bir bölücüdür; her iki dirence paralel kapasitanslar vardır. Bölme oranının frekanstan bağımsız olması için R_p·C_p = R_g·C_g olmalıdır (kompanzasyon).',
            'Aşma: prob kapasitansı fazla (aşırı kompanze); yüksek frekanslar daha az zayıflatılır, kenarlar sivrilir.',
            'Yuvarlak köşe: eksik kompanze; yüksek frekanslar fazla zayıflatılır, dalga RC dolması gibi yuvarlanır.',
            'Yapılacak: prob üzerindeki ayar trimerini, kalibrasyon kare dalgası düz tepeli olana dek çevirmek. Kompanze edilmemiş probla yapılan genlik ve yükselme süresi ölçümleri hatalıdır.',
          ],
          answer: 'Aşma: aşırı kompanze; yuvarlak köşe: eksik kompanze. Prob trimeri düz tepe görülene dek ayarlanmalı.',
        },
      ],
    },

    // ======================================================== 22.5
    {
      id: 'l22-ikikapili',
      intro: [
        { h: 'İki kapılı devre' },
        { p: 'Bir girişi (kapı 1: V₁, I₁) ve bir çıkışı (kapı 2: V₂, I₂) olan devre **iki kapılı** olarak, içine bakmadan kapı büyüklükleri arasındaki bağıntılarla tanımlanır (z, y, h ya da ABCD parametreleri). Gerilim transfer fonksiyonu H(jω) = V₂/V₁, yüksüz çıkışta z₂₁/z₁₁’e eşittir.' },
        { formula: 'RC alçak geçiren: H(jω) = 1/(1 + jωRC)      |H| = 1/√(1 + (f/f_c)²)      φ = −arctan(f/f_c)      f_c = 1/(2πRC)', where: 'f_c: kesim (köşe) frekansı; R = 1 kΩ, C = 100 nF için ≈ 1592 Hz.' },
        { h: 'Desibel ve Bode noktaları' },
        { formula: 'A_dB = 20·log₁₀(V₂/V₁)', where: '|H| = 1/√2 → −3,01 dB (çıkış gücü yarıya iner) ve faz −45°. Kesimin çok üstünde eğim −20 dB/dekad (−6 dB/oktav). Asimptot köşede gerçekten 3 dB, 2f_c’de ≈ 1 dB sapar.' },
        { fig: bodeFig, caption: 'RC alçak geçirenin yüksüz ve R_yük = R ile yüklü genlik cevabı: yük geçirme bandını −6 dB’e indirir, köşeyi iki katına çıkarır.' },
        { h: 'Ölçme yöntemi ve yük sonlandırması' },
        { list: [
          'V₁ ve V₂ her frekansta, **kapıların kendisinde** ölçülür: jeneratörün iç direnci V₁’in önünde kalır ve orana girmez.',
          'Frekans noktaları logaritmik aralıkla seçilir (dekad başına 1–2–5 gibi), köşe çevresinde sıklaştırılır.',
          'Çıkışa yük bağlanırsa: geçirme bandı kazancı R_L/(R + R_L), köşe frekansı 1/(2π(R‖R_L)C) olur.',
          'Art arda bağlanan katlar birbirini yükler: transfer fonksiyonları doğrudan çarpılamaz (ABCD matrisleri çarpılır).',
        ] },
        { box: 'mistake', text: 'Kazancı jeneratörün kadranındaki genliğe göre hesaplamak. Jeneratörün iç direnci yüzünden devre girişindeki gerilim frekansla değişir; oran mutlaka kapıda ölçülen V₁’e göre alınmalıdır.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'İki kapılı bir devrenin kazancını ölçerken V₁’i neden jeneratör kadranından değil, devrenin giriş kapısında ve her frekansta yeniden ölçeriz? Açıkla.',
          solution: [
            'Jeneratörün iç direnci (tipik 50 Ω) devrenin giriş empedansıyla bölücü oluşturur. RC devresinin giriş empedansı frekansla değiştiği için kapıdaki V₁ de frekansla değişir.',
            'Tanım gereği H = V₂/V₁ devrenin kendisine aittir; kaynak direnci bu oranın dışında kalmalıdır. V₁ kapıda ölçülünce kaynak direnci V₁’in önünde kalır.',
            'Ayrıca kadrandaki değer çoğunlukla açık devre (ya da 50 Ω yük) içindir; gerçek uç gerilimini garanti etmez.',
          ],
          answer: 'Kaynak direnci yüzünden V₁ frekansla değişir; H = V₂/V₁ kapıda ölçülen gerilimlerle tanımlıdır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'R = 1 kΩ, C = 100 nF’lık RC alçak geçirenin kesim frekansını hesapla.',
          given: ['R = 1 kΩ', 'C = 100 nF'],
          solution: [
            'f_c = 1/(2πRC).',
            `f_c = 1/(2π · 10³ · 10⁻⁷) ≈ ${fmt(T.fc, 1)} Hz.`,
          ],
          answer: `f_c ≈ ${fmt(T.fc, 0)} Hz`,
          verify: [[T.fc, 1591.55, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Bir iki kapılıda V₁ = 2,5 V (RMS), V₂ = 0,40 V (RMS) ölçülüyor. Kazanç kaç dB’dir?',
          given: ['V₁ = 2,5 V', 'V₂ = 0,40 V'],
          solution: [
            `V₂/V₁ = ${fmt(0.4 / 2.5, 2)}.`,
            `A_dB = 20·log(0,16) ≈ ${fmt(T.g, 2)} dB.`,
          ],
          answer: `≈ ${fmt(T.g, 1)} dB`,
          verify: [[T.g, 20 * (Math.log10(16) - 2), 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Yüksüz RC alçak geçirende (f_c ≈ 1592 Hz) 5 kHz’deki kazancı dB olarak bul; −20 dB/dekad asimptotunun verdiği değerle karşılaştır.',
          given: [`f_c ≈ ${fmt(T.fc, 0)} Hz`, 'f = 5 kHz'],
          solution: [
            `f/f_c ≈ ${fmt(5000 / T.fc, 3)}; |H| = 1/√(1 + ${fmt((5000 / T.fc) ** 2, 2)}) ≈ ${fmt(T.H5, 4)} (empedans oranıyla ${fmt(T.H5c, 4)}).`,
            `A ≈ ${fmt(T.g5, 2)} dB.`,
            `Asimptot: −20·log(${fmt(5000 / T.fc, 3)}) ≈ ${fmt(-dB(5000 / T.fc), 2)} dB; köşeye yakın olduğumuz için ≈ 0,4 dB fark var.`,
          ],
          answer: `≈ ${fmt(T.g5, 1)} dB (asimptot ≈ ${fmt(-dB(5000 / T.fc), 1)} dB)`,
          verify: [[T.H5, T.H5c, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı devrede 5 kHz’de çıkışın girişe göre faz kayması nedir? Osiloskopta sıfır geçişleri arasında kaç mikrosaniye görülür?',
          given: [`f_c ≈ ${fmt(T.fc, 0)} Hz`, 'f = 5 kHz, T = 200 µs'],
          solution: [
            `φ = −arctan(5000/${fmt(T.fc, 0)}) ≈ ${fmt(T.ph5, 1)}°.`,
            `Δt = |φ|/360° · T = ${fmt(-T.ph5, 1)}/360 · 200 µs ≈ ${fmt(T.dt5 * 1e6, 1)} µs.`,
            `Faz −90°’ye ancak kesimin çok üstünde yaklaşır: 5 kHz ≈ ${fmt(5000 / T.fc, 1)}·f_c’de ${fmt(T.ph5, 0)}°, 10·f_c’de ≈ −84°.`,
          ],
          answer: `≈ ${fmt(T.ph5, 1)}°, Δt ≈ ${fmt(T.dt5 * 1e6, 0)} µs`,
          verify: [[T.dt5, Math.atan(5000 / T.fc) / (2 * Math.PI * 5000), 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'RC alçak geçirenin (R = 1 kΩ, C = 100 nF) çıkışına R_L = 1 kΩ yük bağlanıyor. Geçirme bandı kazancını (dB) ve yeni köşe frekansını bul.',
          given: ['R = R_L = 1 kΩ', 'C = 100 nF'],
          solution: [
            `Düşük frekansta C açık: bölücü R_L/(R + R_L) = 0,5 → ${fmt(T.gL, 2)} dB.`,
            'Kondansatör, Thevenin direnci R ‖ R_L = 500 Ω’u görür.',
            `f_c' = 1/(2π·500·10⁻⁷) ≈ ${fmt(T.fcL, 0)} Hz (iki katı).`,
          ],
          answer: `${fmt(T.gL, 2)} dB, f_c' ≈ ${fmt(T.fcL, 0)} Hz`,
          verify: [[T.fcL, 2 * T.fc, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'İç direnci 50 Ω olan jeneratör (açık devre genliği sabit) RC alçak geçireni (R = 1 kΩ, C = 100 nF, yüksüz) sürüyor. 5 kHz’de devre girişindeki V₁, jeneratörün açık devre geriliminin yüzde kaçıdır? Bu düşüş ölçülen kazancı etkiler mi?',
          given: ['R_g = 50 Ω', 'Z_giriş = R + 1/(jωC)', 'f = 5 kHz'],
          solution: [
            `X_C = 1/(2π·5000·10⁻⁷) ≈ ${fmt(T.zc5, 1)} Ω; |Z_giriş| = √(1000² + ${fmt(T.zc5, 1)}²) ≈ ${fmt(Math.hypot(1000, T.zc5), 1)} Ω.`,
            `|Z + 50| = √(1050² + ${fmt(T.zc5, 1)}²) ≈ ${fmt(Math.hypot(1050, T.zc5), 1)} Ω.`,
            `V₁/V_g = ${fmt(T.v1, 4)} → %${fmt(T.v1 * 100, 1)} (alçak frekansta ≈ %100’e yaklaşır).`,
            'Kazanç V₂/V₁ ile tanımlandığı ve V₁ kapıda ölçüldüğü için bu düşüş kazancı **etkilemez**; jeneratör kadranına göre hesaplansaydı ≈ 0,4 dB ek hata olurdu.',
          ],
          answer: `≈ %${fmt(T.v1 * 100, 1)}; kapıda ölçülen V₁ kullanıldığı için kazancı etkilemez`,
          verify: [[T.v1, 0.9564, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Birinci derece alçak geçirende f = 2f_c’de gerçek kazanç ve −20 dB/dekad asimptotu kaç dB’dir? Aradaki fark nedir?',
          given: ['f/f_c = 2'],
          solution: [
            `Gerçek: −10·log(1 + 4) ≈ ${fmt(T.ex2, 2)} dB.`,
            `Asimptot: −20·log 2 ≈ ${fmt(T.as2, 2)} dB.`,
            `Fark ≈ ${fmt(T.as2 - T.ex2, 2)} dB (köşede 3,01 dB, bir oktav ötede ≈ 1 dB).`,
          ],
          answer: `${fmt(T.ex2, 2)} dB ve ${fmt(T.as2, 2)} dB; fark ≈ ${fmt(T.as2 - T.ex2, 2)} dB`,
          verify: [[T.ex2, -6.99, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Yüksüz RC alçak geçireni z parametreleriyle tanımla (z₁₁ = V₁/I₁ ve z₂₁ = V₂/I₁, I₂ = 0). H = z₂₁/z₁₁ olduğunu kullanarak f = f_c’de |z₁₁|, |z₂₁| ve |H|’yi bul (R = 1 kΩ).',
          given: ['z₁₁ = R + 1/(jωC)', 'z₂₁ = 1/(jωC)', 'f_c’de 1/(ωC) = R'],
          solution: [
            'Çıkış açıkken giriş akımı R ve C’den geçer: z₁₁ = R + 1/(jωC); çıkış gerilimi C üzerindedir: z₂₁ = 1/(jωC).',
            `f_c’de |1/(jωC)| = R = 1 kΩ → |z₁₁| = √2·R ≈ ${fmt(T.z11, 0)} Ω, |z₂₁| = 1000 Ω.`,
            `|H| = 1000/${fmt(T.z11, 0)} ≈ ${fmt(1000 / T.z11, 4)} → −3,01 dB.`,
          ],
          answer: `|z₁₁| ≈ ${fmt(T.z11, 0)} Ω, |z₂₁| = 1000 Ω, |H| ≈ 0,707`,
          verify: [[1000 / T.z11, Math.SQRT1_2, 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Çıkışı R_L ile yüklenmiş RC alçak geçirenin transfer fonksiyonunun H(s) = [R_L/(R + R_L)] · 1/(1 + sC(R‖R_L)) olduğunu türet.',
          solution: [
            'Çıkış düğümünde C ve R_L paraleldir: Z_p = R_L/(1 + sR_LC).',
            'Bölücü: H = Z_p/(R + Z_p) = R_L/[R(1 + sR_LC) + R_L].',
            'Payda: (R + R_L) + sRR_LC = (R + R_L)·[1 + sC·RR_L/(R + R_L)].',
            'H(s) = [R_L/(R + R_L)] · 1/(1 + sC(R‖R_L)). R_L → ∞ için 1/(1 + sRC)’ye döner.',
          ],
          answer: 'H(s) = [R_L/(R + R_L)]/(1 + sC·R‖R_L)',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'RC alçak geçirenin (f_c ≈ 1,6 kHz) 100 Hz – 100 kHz arasındaki frekans cevabını ölçmek için bir ölçüm planı tasarla: frekans noktaları, kullanılacak aletler, her noktada okunacak büyüklükler ve sonuçların denetimi. Dekad başına 1–2–5 noktalarıyla kaç ölçüm yapılır?',
          solution: [
            `Noktalar: 100, 200, 500 Hz, 1, 2, 5, 10, 20, 50 kHz, 100 kHz → 3 dekad × 3 + 1 = ${T.points} nokta; köşe çevresine (1,2 / 1,6 / 2 kHz) ek noktalar.`,
            'Aletler: iki kanallı osiloskop (CH1 = V₁ kapıda, CH2 = V₂ kapıda) ya da iki true RMS multimetre (bant genişliği 100 kHz’i kapsamalı); ×10 prob, kısa toprak.',
            'Her noktada: V₁ ve V₂ (aynı anda), Δt ve T → |H| = V₂/V₁, A_dB, φ = −360°·Δt/T.',
            'Denetim: −3 dB noktasında faz ≈ −45° olmalı (bağımsız iki ölçüt); yüksek frekansta eğim ≈ −20 dB/dekad; ölçüm aletinin yüklemesi not edilir (osiloskop girişi 1 MΩ ‖ ~15 pF; 100 kHz’de bile ≈ 100 kΩ, 1 kΩ’luk devre yanında ihmal edilebilir).',
            'Değerlendirme: log aralıklı nokta seçimi, kapıda ölçüm, genlik + faz, iki bağımsız denetim.',
          ],
          answer: `${T.points} log aralıklı nokta (+ köşe çevresi), kapıda V₁/V₂ ve faz; −3 dB ↔ −45° ve −20 dB/dekad denetimi`,
          verify: [[T.points, 10, 0]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'İki özdeş RC alçak geçiren kat (her biri R, C) doğrudan art arda bağlanıyor. Öğrenci “her kat f_c’de −3 dB, toplam −6 dB olmalı” diyor ama ölçüm ≈ −9,5 dB veriyor. Hesapla destekleyerek yorumla.',
          solution: [
            'Birinci katın çıkışına ikinci kat bağlanınca, ikinci katın giriş empedansı (R + 1/(jωC)) birinci kondansatöre paraleldir: birinci kat yüklenir.',
            'Merdiven devrenin tam transfer fonksiyonu: H(s) = 1/(s²R²C² + 3sRC + 1).',
            `ω = 1/(RC)’de: H = 1/(−1 + 3j + 1) = 1/(3j) → |H| = 1/3 → ${fmt(dB(T.casc), 2)} dB (düğüm denklemleriyle sayısal çözüm: |H| = ${fmt(T.cascNode, 4)}).`,
            'Ders: yükleme yüzünden H’ler çarpılmaz. Çözüm: katlar arasına tampon (gerilim izleyici) koymak ya da ikinci katın empedansını çok büyük seçmek (ör. R₂ = 100R, C₂ = C/100). Doğru hesap ABCD matrislerini çarparak yapılır.',
          ],
          answer: `|H| = 1/3 (${fmt(dB(T.casc), 1)} dB): ikinci kat birinciyi yüklüyor, H’ler çarpılmaz.`,
          verify: [[T.cascNode, 1 / 3, 0.0001]],
        },
      ],
    },
  ],
};
