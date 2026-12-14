// src/qbank/q27.js — Seviye 27: Kontrol sistemleri (üniversite)
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; verify ikinci bir yoldan denetler.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const PI = Math.PI;
const deg = (r) => (r * 180) / PI;
const mpOf = (z) => Math.exp((-PI * z) / Math.sqrt(1 - z * z));
const zetaFromMp = (m) => -Math.log(m) / Math.sqrt(PI ** 2 + Math.log(m) ** 2);
/** f(x) = 0 kökü, [a, b] aralığında ikiye bölme */
const bisect = (f, a, b) => {
  let fa = f(a);
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (fa * fm <= 0) b = m;
    else [a, fa] = [m, fm];
  }
  return (a + b) / 2;
};

// ------------------------------------------------------------------ 27.1 Geri besleme
const A1 = { G: 500, H: 0.05 };
A1.T = A1.G * A1.H;
A1.cl = A1.G / (1 + A1.T);
const B1 = { A: 1e5, Rf: 47e3, Rg: 1e3 };
B1.ideal = 1 + B1.Rf / B1.Rg;
B1.beta = 1 / B1.ideal;
B1.T = B1.A * B1.beta;
B1.cl = B1.A / (1 + B1.T);
B1.err = 1 / (1 + B1.T);
const C1 = { G: 1000, H: 0.1 };
C1.before = C1.G / (1 + C1.G * C1.H);
C1.G2 = 0.8 * C1.G;
C1.after = C1.G2 / (1 + C1.G2 * C1.H);
C1.change = C1.after / C1.before - 1;
C1.small = -0.2 / (1 + C1.G * C1.H);
const D1 = { G1: 10, G2: 50, H2: 0.1, H: 0.2 };
D1.inner = D1.G2 / (1 + D1.G2 * D1.H2);
D1.fwd = D1.G1 * D1.inner;
D1.total = D1.fwd / (1 + D1.fwd * D1.H);
D1.direct = (D1.G1 * D1.G2) / (1 + D1.G2 * D1.H2 + D1.G1 * D1.G2 * D1.H);
const E1 = { G: 10, GH: 0.9 };
E1.cl = E1.G / (1 - E1.GH);
const F1 = { gain: 50, Amin: 20000, errMax: 0.001 };
F1.T1 = F1.Amin / F1.gain;
F1.err1 = 1 / (1 + F1.T1);
F1.Aneed = (1 / F1.errMax - 1) * F1.gain;
F1.g2 = Math.sqrt(F1.gain);
F1.T2 = F1.Amin / F1.g2;
F1.err2 = 1 - (F1.T2 / (1 + F1.T2)) ** 2;
const G1 = { dA: 0.5, dCl: 0.01, A: 1e4 };
G1.Tmin = G1.dA / G1.dCl - 1;
G1.gmax = G1.A / G1.Tmin;
const VG1 = (1 * 10) / 100010;

// ------------------------------------------------------------------ 27.2 Birinci derece
const A2 = { K: 5, tau: 0.2, u: 2 };
A2.pole = -1 / A2.tau;
A2.yf = A2.K * A2.u;
A2.yt = A2.yf * (1 - Math.exp(-1));
const B2 = { R1: 2200 + 50, R2: 4700, C: 47e-6, u: 5 };
B2.K = B2.R2 / (B2.R1 + B2.R2);
B2.Rp = (B2.R1 * B2.R2) / (B2.R1 + B2.R2);
B2.tau = B2.Rp * B2.C;
B2.yf = B2.K * B2.u;
const C2 = { du: 2, y0: 1, y1: 4, t: 12 };
C2.K = (C2.y1 - C2.y0) / C2.du;
C2.y63 = C2.y0 + 0.632 * (C2.y1 - C2.y0);
const D2 = { t: 5, p: 0.45 };
D2.tau = -D2.t / Math.log(1 - D2.p);
const E2 = { tau: 0.047 };
E2.tr = E2.tau * Math.log(9);
E2.ts = E2.tau * Math.log(50);
const F2 = { R1: 1050, R2: 1000, tau: 0.005 };
F2.Rp = (F2.R1 * F2.R2) / (F2.R1 + F2.R2);
F2.C = F2.tau / F2.Rp;
F2.tau10 = F2.Rp * 10e-6;
const G2 = { y0: 1, y1: 4, tau: 0.5 };
G2.target = 0.632 * G2.y1;
G2.tWrong = -G2.tau * Math.log(1 - (G2.target - G2.y0) / (G2.y1 - G2.y0));
G2.errPct = (G2.tWrong / G2.tau - 1) * 100;
const H2 = { R1: 1050, R2: 1000, C: 100e-6, u: 5 };
H2.K = H2.R2 / (H2.R1 + H2.R2);
H2.Rp = (H2.R1 * H2.R2) / (H2.R1 + H2.R2);
H2.tau = H2.Rp * H2.C;
H2.Cneed = 0.05 / H2.Rp;
H2.slope = (H2.K * H2.u) / H2.tau;

// ------------------------------------------------------------------ 27.3 Kalıcı durum hatası
const A3 = { K: 9, r: 2 };
A3.e = A3.r / (1 + A3.K);
A3.y = A3.r - A3.e;
const B3 = { num: 24, p1: 2, p2: 3, r: 5 };
B3.Kp = B3.num / (B3.p1 * B3.p2);
B3.e = B3.r / (1 + B3.Kp);
const C3 = { num: 40, p: 5, v: 3 };
C3.Kv = C3.num / C3.p;
C3.e = C3.v / C3.Kv;
const D3 = { emax: 0.01 };
D3.K = 1 / D3.emax - 1;
const E3 = { Ri: 10e3, Ci: 4.7e-6, Rf: 40e3, v: 1 };
E3.K = E3.Rf / E3.Ri;
E3.Ti = E3.Rf * E3.Ci;
E3.Kv = E3.K / E3.Ti;
E3.e = E3.v / E3.Kv;
const F3 = { K: 9, r: 1, d: 0.5 };
F3.y = (F3.K * F3.r + F3.d) / (1 + F3.K);
F3.e = F3.r - F3.y;
F3.e0 = F3.r / (1 + F3.K);
const G3 = { acc: 100, emax: 1, Ri: 10e3 };
G3.Kv = G3.acc / G3.emax;
G3.Ci = 1 / (G3.Kv * G3.Ri);
const H3 = { K: 2, Ki: 20, dtA: 0.01, dtR: 0.025 };
H3.TiNom = H3.K / H3.Ki;
H3.KiEff = (H3.Ki * H3.dtA) / H3.dtR;
H3.TiEff = H3.K / H3.KiEff;

// ------------------------------------------------------------------ 27.4 İkinci derece
const A4 = { a: 4, b: 20 };
A4.wn = Math.sqrt(A4.b);
A4.z = A4.a / (2 * A4.wn);
A4.mp = mpOf(A4.z);
A4.wd = A4.wn * Math.sqrt(1 - A4.z ** 2);
A4.tp = PI / A4.wd;
A4.ts = 4 / (A4.z * A4.wn);
const B4 = { s: 3, w: 4 };
B4.wn = Math.hypot(B4.s, B4.w);
B4.z = B4.s / B4.wn;
B4.mp = mpOf(B4.z);
B4.tp = PI / B4.w;
B4.ts = 4 / B4.s;
const C4 = { K: 15, tau: 0.1, r: 0.5 };
C4.z = 1 / Math.sqrt(1 + C4.K);
C4.wn = Math.sqrt(1 + C4.K) / C4.tau;
C4.mp = mpOf(C4.z);
C4.tp = (PI * C4.tau) / Math.sqrt(C4.K);
C4.yss = (C4.r * C4.K) / (1 + C4.K);
const D4 = { mp: 0.25 };
D4.z = zetaFromMp(D4.mp);
const E4 = { mp: 0.1 };
E4.z = zetaFromMp(E4.mp);
E4.K = 1 / E4.z ** 2 - 1;
E4.ess = 1 / (1 + E4.K);
const F4 = { K: 3, tau: 0.05 };
F4.wn = Math.sqrt(1 + F4.K) / F4.tau;
F4.z = 1 / Math.sqrt(1 + F4.K);
F4.tp = PI / (F4.wn * Math.sqrt(1 - F4.z ** 2));
F4.ts = 4 / (F4.z * F4.wn);
const G4 = { K: 3, r: 0.5 };
G4.yf = (G4.r * G4.K) / (1 + G4.K);
G4.mp = mpOf(1 / Math.sqrt(1 + G4.K));
G4.peak = G4.yf * (1 + G4.mp);
const H4 = { mp: 0.05, ts: 0.2 };
H4.z = zetaFromMp(H4.mp);
H4.K = 1 / H4.z ** 2 - 1;
H4.ess = 1 / (1 + H4.K);
H4.tau = H4.ts / 4;
const I4 = { K: 8, tau: 0.1 };
I4.sigma = 1 / I4.tau;
I4.wd = Math.sqrt(I4.K) / I4.tau;
I4.wn = Math.sqrt(1 + I4.K) / I4.tau;
I4.z = 1 / Math.sqrt(1 + I4.K);
I4.theta = deg(Math.acos(I4.z));

const loopStep = (K, tau = 1, t1 = 8, n = 400) => {
  // (τs+1)² + K = 0 için birim adım cevabı (Euler ile), y/r
  const dt = t1 / n / 20;
  let x1 = 0;
  let x2 = 0;
  const pts = [];
  for (let k = 0; k <= n * 20; k++) {
    if (k % 20 === 0) pts.push([k * dt, x2]);
    const u = K * (1 - x2);
    x1 += ((u - x1) / tau) * dt;
    x2 += ((x1 - x2) / tau) * dt;
  }
  return pts;
};
const stepFig = plot({
  series: [1, 3, 8].map((k, i) => ({ pts: loopStep(k).map(([t, y]) => [t, (y * (1 + k)) / k]), label: `K = ${k}`, dash: i === 1 })),
  x0: 0,
  x1: 8,
  y0: 0,
  y1: 1.5,
  xlabel: 't / τ',
  ylabel: 'y / y(∞)',
  hlines: [{ y: 1, label: '' }],
});

// ------------------------------------------------------------------ 27.5 Kararlılık
const A5 = { L: 0.25 };
A5.gm = 1 / A5.L;
A5.db = 20 * Math.log10(A5.gm);
const B5 = { a2: 6, a1: 11, a0: 6 };
B5.Kmax = B5.a2 * B5.a1 - B5.a0;
B5.w = Math.sqrt(B5.a1);
const C5 = { a2: 6, a1: 8 };
C5.Kmax = C5.a2 * C5.a1;
C5.w = Math.sqrt(C5.a1);
const D5 = { tau: 0.0047 };
D5.w = Math.sqrt(3) / D5.tau;
D5.f = D5.w / (2 * PI);
const pmOf = (K) => {
  const x = Math.sqrt(K ** (2 / 3) - 1);
  return { x, pm: 180 - 3 * deg(Math.atan(x)) };
};
const E5 = { K: 4, ...pmOf(4) };
E5.mag = E5.K / (1 + E5.x ** 2) ** 1.5;
const F5 = { K: 2, ...pmOf(2) };
F5.gm = 8 / F5.K;
F5.db = 20 * Math.log10(F5.gm);
F5.mag = F5.K / (1 + F5.x ** 2) ** 1.5;
const G5 = { tau: 0.01, Ku: 8 };
G5.wkr = Math.sqrt(3) / G5.tau;
G5.Tu = (2 * PI) / G5.wkr;
G5.K = 0.45 * G5.Ku;
G5.Ti = G5.Tu / 1.2;
const H5 = { tau: 0.01, Kkr: 6 };
H5.x = Math.sqrt(H5.Kkr ** (2 / 3) - 1);
H5.Td = ((PI - 3 * Math.atan(H5.x)) * H5.tau) / H5.x;
H5.Ts = H5.Td / 1.5;
H5.check = 3 * Math.atan(H5.x) + (H5.x * H5.Td) / H5.tau;
H5.Ts0 = 1e-3;
H5.x0 = bisect((x) => 3 * Math.atan(x) + (x * 1.5 * H5.Ts0) / H5.tau - PI, 0.1, Math.sqrt(3));
H5.K0 = (1 + H5.x0 ** 2) ** 1.5;

export default {
  level: 27,
  lessons: [
    // ================================================================ 27.1
    {
      id: 'l27-geribesleme',
      intro: [
        { h: 'Açık ve kapalı çevrim' },
        { p: '**Açık çevrimde** çıkış, girişin ileri yol kazancıyla çarpımıdır: Y = G·R; G’deki her değişim çıkışa aynen yansır. **Kapalı çevrimde** çıkış ölçülür (H), referansla karşılaştırılır ve yalnız **hata** E = R − H·Y yükseltilir. Terimler: referans R, ileri yol G (kontrolör + süreç), geri besleme yolu H (sensör, bölücü), toplama noktası.' },
        { steps: ['Toplama noktası: E = R − H·Y.', 'İleri yol: Y = G·E = G·(R − H·Y).', 'Düzenle: Y·(1 + GH) = G·R.', 'Y/R = G/(1 + GH); T = GH çevrim kazancıdır.'] },
        { formula: 'Y/R = G / (1 + G·H)        T = G·H\nT ≫ 1  ⇒  Y/R ≈ 1/H        bağıl hata ≈ 1/(1 + T)', where: 'Pozitif geri beslemede payda 1 − GH olur; GH → 1’de kazanç sınırsız büyür (osilatör, kilitlenen karşılaştırıcı).' },
        { table: { head: ['İndirgeme kuralı', 'Eşdeğer'], rows: [['Seri bloklar', 'G₁·G₂'], ['Paralel bloklar', 'G₁ + G₂'], ['Negatif geri besleme', 'G/(1 + GH)'], ['Pozitif geri besleme', 'G/(1 − GH)'], ['İç içe çevrim', 'İçten dışa: önce iç çevrimi tek bloğa indir']] } },
        { h: 'Evirmeyen yükselteç bir kontrol çevrimidir' },
        { p: 'Op-amp ileri yoldur (G = A), R_f–R_g bölücüsü geri besleme yoludur (H = β = R_g/(R_g + R_f)). İdeal kazanç 1/β = 1 + R_f/R_g; sonlu A ile gerçek kazanç A/(1 + Aβ) = (1/β)·T/(1 + T). İdealden eksik kalan pay tam olarak 1/(1 + T)’dir.' },
        { formula: 'Duyarlılık:  S = (dA_cl/A_cl) / (dA/A) = 1/(1 + Aβ)', where: 'dA_cl/dA = 1/(1 + Aβ)², A/A_cl = 1 + Aβ ile çarpılınca S bulunur. Küçük değişim sonucudur; büyük değişimlerde tam formül kullanılır.' },
        { box: 'tip', text: 'Geri beslemenin kazanımları aynı çarpandan gelir: duyarlılık, doğrusal olmama (distorsiyon) ve çıkış empedansı 1 + T’ye bölünür; bant genişliği 1 + T ile çarpılır. Bedeli: kazanç 1 + T kat küçülür.' },
        { box: 'mistake', text: 'Çevrim kazancını G sanmak: T = G·H’dir. A = 100 000 olsa da kazanç 10 001 ise T ≈ 10’dur ve kazanç idealden ≈ %9 eksiktir. Bir başka hata: geri besleme ileri yolu düzeltir, **ölçüm elemanının** (H) hatasını düzeltemez.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: 'Negatif geri beslemeli bir sistemde G = 500, H = 0,05. Çevrim kazancını, kapalı çevrim kazancını ve ideal (T → ∞) değere göre bağıl sapmayı bul.',
          given: ['G = 500', 'H = 0,05'],
          solution: [`T = G·H = ${fmt(A1.T, 0)}.`, `Y/R = 500/(1 + 25) ≈ ${fmt(A1.cl, 3)}.`, `İdeal 1/H = 20; sapma 1/(1 + T) = 1/26 ≈ %${fmt(100 / (1 + A1.T), 2)}.`],
          answer: `T = 25, Y/R ≈ ${fmt(A1.cl, 2)}, sapma ≈ %${fmt(100 / (1 + A1.T), 1)}.`,
          verify: [[A1.cl, 20 * (25 / 26), 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Açık çevrim ve kapalı çevrim kontrolü bir hız sabitleyici örneğiyle karşılaştır. Kapalı çevrimin üstünlüğü nereden gelir?',
          solution: ['Açık çevrim: gaz pedalı sabit bir konuma getirilir; yokuş, yük ya da rüzgâr hızı değiştirir, sistem bunu fark etmez (Y = G·R).', 'Kapalı çevrim: hız ölçülür, hedefle karşılaştırılır; hata sıfırdan farklıysa gaz otomatik ayarlanır. Bozucular ve G’deki değişimler (motor gücü, ısınma) hatayı büyütür ve hemen düzeltilir.', 'Üstünlük hatanın yükseltilmesinden gelir: T ≫ 1 iken sonuç ≈ R/H olur ve ileri yolun belirsizliklerinden bağımsızlaşır.'],
          answer: 'Kapalı çevrim çıkışı ölçüp hatayı düzeltir; sonuç G’ye değil H’ye bağlı olur.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Toplama noktası, ileri yol ve geri besleme yolundan oluşan temel yapı için Y/R = G/(1 + GH) bağıntısını türet; T ≫ 1 iken sonucun neden 1/H’ye yaklaştığını fiziksel olarak açıkla.',
          solution: ['Toplama noktası: E = R − H·Y.', 'İleri yol: Y = G·E = G·R − G·H·Y.', 'Y’li terimleri topla: Y·(1 + GH) = G·R ⇒ Y/R = G/(1 + GH).', 'Payı ve paydayı GH’ye böl: Y/R = (1/H)·T/(1 + T). T → ∞ iken T/(1 + T) → 1.', 'Fiziksel anlamı: büyük T’de küçücük bir hata bile büyük düzeltme üretir; çevrim H·Y = R olana dek durmaz. Denge ancak Y ≈ R/H iken kurulur.'],
          answer: 'Y/R = G/(1 + GH) = (1/H)·T/(1 + T) → 1/H.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'A = 100 000 kazançlı bir op-amp ile R_f = 47 kΩ, R_g = 1 kΩ evirmeyen yükselteç kuruluyor. İdeal kazancı, çevrim kazancını, gerçek kazancı ve bağıl hatayı bul.',
          given: ['A = 100 000', 'R_f = 47 kΩ', 'R_g = 1 kΩ'],
          solution: [`1/β = 1 + 47 = ${fmt(B1.ideal, 0)} → β = ${fmt(B1.beta, 5)}.`, `T = A·β = 100 000/48 ≈ ${fmt(B1.T, 1)}.`, `A_cl = A/(1 + T) ≈ ${fmt(B1.cl, 3)}.`, `Bağıl hata 1/(1 + T) ≈ %${fmt(B1.err * 100, 3)}.`],
          answer: `İdeal 48; T ≈ ${fmt(B1.T, 0)}; A_cl ≈ ${fmt(B1.cl, 2)}; hata ≈ %${fmt(B1.err * 100, 3)}.`,
          verify: [[B1.cl, 48 * (B1.T / (1 + B1.T)), 1e-9], [B1.cl, 47.977, 0.0005]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'A_cl = A/(1 + Aβ) bağıntısından duyarlılığın S = (dA_cl/A_cl)/(dA/A) = 1/(1 + Aβ) olduğunu göster.',
          solution: ['Türev: dA_cl/dA = [(1 + Aβ) − A·β]/(1 + Aβ)² = 1/(1 + Aβ)².', 'S = (dA_cl/dA)·(A/A_cl).', 'A/A_cl = A·(1 + Aβ)/A = 1 + Aβ.', 'S = (1 + Aβ)/(1 + Aβ)² = 1/(1 + Aβ) = 1/(1 + T).', 'Yorum: op-amp kazancındaki %50’lik değişim kapalı çevrimde yalnız %50/(1 + T) kadar görünür. Sonuç küçük değişimler içindir.'],
          answer: 'S = 1/(1 + Aβ) = 1/(1 + T).',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'G = 1000, H = 0,1 olan bir çevrimde G yaşlanma nedeniyle %20 düşüyor. Kapalı çevrim kazancındaki bağıl değişimi tam formülle hesapla ve küçük değişim (duyarlılık) tahminiyle karşılaştır.',
          given: ['G = 1000 → 800', 'H = 0,1'],
          solution: [`Önce: 1000/(1 + 100) ≈ ${fmt(C1.before, 4)}.`, `Sonra: 800/(1 + 80) ≈ ${fmt(C1.after, 4)}.`, `Tam değişim ≈ %${fmt(C1.change * 100, 3)}.`, `Duyarlılık tahmini: −%20/(1 + 100) ≈ %${fmt(C1.small * 100, 3)}. Tahmin biraz iyimser: büyük değişimde T’nin kendisi de küçülür.`],
          answer: `Tam: ≈ %${fmt(C1.change * 100, 2)}; tahmin: ≈ %${fmt(C1.small * 100, 2)}.`,
          verify: [[C1.change, 800 / 81 / (1000 / 101) - 1, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'İleri yolda G₁ = 10 ve G₂ = 50 seri; G₂ çevresinde H₂ = 0,1 iç geri beslemesi, tümünün çevresinde H = 0,2 dış geri beslemesi var. Kapalı çevrim kazancını bul.',
          given: ['G₁ = 10', 'G₂ = 50', 'H₂ = 0,1 (iç)', 'H = 0,2 (dış)'],
          solution: [`İç çevrim: 50/(1 + 5) ≈ ${fmt(D1.inner, 3)}.`, `İleri yol: 10 · ${fmt(D1.inner, 3)} ≈ ${fmt(D1.fwd, 2)}.`, `Dış çevrim: ${fmt(D1.fwd, 2)}/(1 + ${fmt(D1.fwd, 2)}·0,2) ≈ ${fmt(D1.total, 3)}.`, 'Sağlama (tek formül): G₁G₂/(1 + G₂H₂ + G₁G₂H) = 500/(1 + 5 + 100) ≈ aynı.', 'T dış ≈ 16,7 olduğundan sonuç 1/H = 5’e yakın ama %6 eksik.'],
          answer: `Y/R ≈ ${fmt(D1.total, 3)}.`,
          verify: [[D1.total, D1.direct, 1e-9], [D1.total, 500 / 106, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Pozitif geri beslemeli bir çevrimde G = 10, GH = 0,9. Kapalı çevrim kazancı nedir? GH 1’e yaklaşırken ne olur?',
          given: ['G = 10', 'GH = 0,9 (pozitif geri besleme)'],
          solution: ['Pozitif geri beslemede Y/R = G/(1 − GH).', `Y/R = 10/(1 − 0,9) = ${fmt(E1.cl, 0)}.`, 'GH → 1’de payda sıfıra gider, kazanç sınırsız büyür: sistem kararsızlığa ve kendi kendine salınıma (osilatör) ya da doyuma kilitlenmeye (Schmitt tetikleyici) gider.'],
          answer: `Y/R = ${fmt(E1.cl, 0)} (on kat büyür); GH → 1’de sınırsız.`,
          verify: [[E1.cl, 100, 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir sıcaklık çevriminde T ≫ 1. Sensörün kazancı (H) yaşlanmayla %2 artıyor. Bir mühendis “geri besleme her hatayı düzeltir, sorun olmaz” diyor. Bu görüşü yorumla.',
          solution: ['T ≫ 1 iken Y/R ≈ 1/H. H %2 artarsa çıkış ≈ %2 azalır (1/1,02 ≈ 0,980).', 'Geri besleme ileri yoldaki (ısıtıcı, sürücü) değişimleri 1/(1 + T) ile bastırır; ama H’yi “doğru” kabul eder. Çevrim H·Y = R olana dek çalışır; H yanlışsa Y de yanlış olur.', 'Sonuç: kapalı çevrimin doğruluğu ölçüm elemanının doğruluğu kadardır. Sensör kalibrasyonu ve kararlılığı ileri yol elemanlarından daha önemlidir.', 'Beklenen noktalar: Y ≈ R/H, ileri yol–geri besleme yolu ayrımı, kalibrasyon sonucu.'],
          answer: 'Yanlış: çıkış ≈ %2 düşer. Geri besleme ileri yolu düzeltir, sensör hatasını düzeltemez.',
          verify: [[1 / 1.02 - 1, -0.0196, 0.01]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: `Dersin devresinde (R_f = 1 MΩ, R_g = 100 Ω) giriş ≈ ${fmt(VG1 * 1e6, 0)} µV. Yalnız sonlu açık çevrim kazancı (A = 100 000) olan ideal bir op-amp modeliyle beklenen çıkış ≈ ${fmt(VG1 * (1e5 / (1 + 1e5 / 10001)) * 1000, 0)} mV gösteriyor. Aynı devre gerçek bir µA741 ile kurulduğunda çıkışın doyuma gittiği görülüyor. Bu farkı yorumla.`,
          given: ['Gerçek µA741: giriş ofset gerilimi tipik ≈ 1 mV'],
          solution: ['Hesaptaki op-amp modelinde yalnız sonlu açık çevrim kazancı vardır; ofset gerilimi, bant genişliği ve yükselme hızı hesaba katılmaz.', 'Gerçek op-amp’ta giriş ofseti (≈ 1 mV) girişe seri bir hata kaynağı gibidir ve ideal kazançla (≈ 10 000) yükseltilir: ≈ 10 V.', '0,1 mV’luk işaret ofsetin onda biri: çıkışı ofset belirler ve ±9 V beslemede çıkış doyuma gider.', 'Ders: çok yüksek kazançlı DC yükselteçlerde ofset ayarı, kıyıcılı (chopper) op-amp ya da kazancı kademelere bölmek gerekir.'],
          answer: 'Gerçek op-amp’ın ≈ 1 mV ofseti 10⁴ kazançla ≈ 10 V’a yükseltilir: çıkış doyar. İdeal model ofseti içermez.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Kazancı 50 olan, idealden sapması %0,1’i geçmeyecek bir evirmeyen yükselteç tasarlanacak. Elindeki op-amp’ın en küçük açık çevrim kazancı 20 000. Tek katla olur mu? Olmazsa iki katlı bir çözüm öner ve gerekçelendir.',
          given: ['Hedef kazanç 50', 'Sapma ≤ %0,1', 'A_min = 20 000'],
          solution: [`Tek kat: T = A/50 = ${fmt(F1.T1, 0)} → sapma 1/(1 + T) ≈ %${fmt(F1.err1 * 100, 3)}: hedefin ≈ 2,5 katı, olmaz.`, `Tek katla %0,1 için T ≥ 999 → A ≥ ${fmt(F1.Aneed, 0)} gerekirdi.`, `İki kat, her biri ≈ √50 ≈ ${fmt(F1.g2, 3)} kazançlı: T = 20 000/${fmt(F1.g2, 2)} ≈ ${fmt(F1.T2, 0)}, her katın sapması ≈ %${fmt(100 / (1 + F1.T2), 4)}.`, `Toplam sapma ≈ 1 − (T/(1 + T))² ≈ %${fmt(F1.err2 * 100, 4)} < %0,1 ✓.`, 'Uygulama: örneğin 1 + R_f/R_g = 7,07 için R_g = 1 kΩ, R_f ≈ 6,07 kΩ (E96: 6,04 kΩ + kalibrasyon) ya da biri 5, diğeri 10 kazançlı iki kat (T₁ = 4000, T₂ = 2000 → toplam ≈ %0,075). Bant genişliği de her katta büyür.', 'Değerlendirme: tek kat hesabı, gerekli A, iki kat hesabı ve somut direnç seçimi.'],
          answer: `Tek kat yetmez (≈ %${fmt(F1.err1 * 100, 2)}); iki kat (≈ 7,07 × 7,07 ya da 5 × 10) ile ≈ %${fmt(F1.err2 * 100, 3)}.`,
          verify: [[F1.err2, 2 / (1 + F1.T2) - 1 / (1 + F1.T2) ** 2, 1e-9], [F1.Aneed, 49950, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Açık çevrim kazancı sıcaklıkla ±%50 değişebilen (nominal A = 10 000) bir yükselteçle, kapalı çevrim kazancının en çok %1 değişmesi isteniyor. Gereken en küçük çevrim kazancı ve elde edilebilecek en büyük kapalı çevrim kazancı nedir? (Duyarlılık yaklaşımıyla)',
          given: ['dA/A = %50', 'dA_cl/A_cl ≤ %1', 'A = 10 000'],
          solution: ['S = 1/(1 + T) ≤ %1/%50 = 0,02.', `1 + T ≥ 50 → T ≥ ${fmt(G1.Tmin, 0)}.`, `T = A·β ≥ 49 → β ≥ 49/10 000 → 1/β ≤ ${fmt(G1.gmax, 0)}.`, 'Kazanç ≈ 204’ü aşarsa kararlılık hedefi tutmaz: doğruluk kazançtan alınır.'],
          answer: `T ≥ ${fmt(G1.Tmin, 0)}; kazanç ≤ ≈ ${fmt(G1.gmax, 0)}.`,
          verify: [[G1.gmax, 10000 / 49, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Negatif geri beslemenin bir yükseltece kazandırdığı dört özelliği say ve her birinin aynı 1 + T çarpanına nasıl bağlı olduğunu açıkla.',
          solution: ['Duyarlılık: ileri yol değişimlerinin etkisi 1/(1 + T) ile azalır.', 'Doğrusal olmama (distorsiyon): ileri yolda doğan bozulma, çevrim tarafından hata olarak görülür ve 1 + T kat bastırılır.', 'Çıkış empedansı (gerilim geri beslemesinde): çıkıştaki yük değişimi de bir “bozucu”dur, etkin çıkış direnci 1 + T’ye bölünür.', 'Bant genişliği: tek kutuplu yükselteçte kazanç 1 + T kat azalırken kutup 1 + T kat yükseğe taşınır (kazanç–bant genişliği çarpımı sabit).', 'Bedel: kazanç 1 + T kat küçülür; çok kutuplu sistemlerde kararlılık sorunu doğabilir (27.5).'],
          answer: 'Duyarlılık ve distorsiyon ÷(1 + T), çıkış empedansı ÷(1 + T), bant genişliği ×(1 + T); bedeli kazanç ÷(1 + T).',
        },
      ],
    },

    // ================================================================ 27.2
    {
      id: 'l27-birinci',
      intro: [
        { h: 'Birinci derece model' },
        { p: 'Tek bir enerji depolama elemanı olan süreçler (fırının ısı kapasitesi, motorun eylemsizliği, RC devresi) iyi bir yaklaşıkla birinci derece modele uyar. RC için C·dy/dt = (u − y)/R → τ·dy/dt + y = u. **Sistem tanılama**: sürece bir adım uygula, çıkışı kaydet, iki sayıyı oku: K ve τ.' },
        { formula: 'G(s) = K/(τs + 1)        y(t) = y₀ + K·A·(1 − e^(−t/τ))', where: 'A: adım genliği. K = Δy/Δu (statik kazanç). τ: zaman sabiti = değişimin %63,2’sine ulaşma süresi. Kutup s = −1/τ.' },
        { steps: ['U(s) = A/s → Y(s) = K·A/(s(τs + 1)).', 'Kısmi kesirler: Y(s) = K·A·[1/s − 1/(s + 1/τ)].', 'Ters dönüşüm: y(t) = K·A·(1 − e^(−t/τ)).', 'Herhangi bir oran p için t = −τ·ln(1 − p); p = 0,632 → t = τ.', 'Başlangıç eğimi K·A/τ: teğet son değeri tam t = τ’da keser.'] },
        { table: { head: ['Ölçü', 'Tanım', 'Birinci derece'], rows: [['τ', '%63,2’ye ulaşma', 'τ'], ['t_r', '%10 → %90', 'τ·ln 9 ≈ 2,2τ'], ['t_s', '±%2 bandına girme', 'τ·ln 50 ≈ 3,9τ ≈ 4τ'], ['Aşım', '(tepe − son)/değişim', 'Yok']] } },
        { h: 'Kutup ve hız' },
        { p: 'Doğal cevap e^(st) = e^(−t/τ) biçimindedir. Kutup sol yarı düzlemde ne kadar uzaktaysa cevap o kadar hızlı söner; sağ yarı düzlemde olsaydı üstel büyürdü (kararsızlık). Dersin RC sürecinde Thévenin’le K = R₂/(R₁′ + R₂), τ = (R₁′ ‖ R₂)·C; R₁′ = R₁ + 50 Ω (jeneratör iç direnci). DC’de kondansatör açık devre olduğu için C, K’yi değiştirmez.' },
        { box: 'mistake', text: '%63,2’yi yanlış şeyden almak: son değerin değil **değişimin** %63,2’si gerekir. Çıkış 1 V’tan başlıyorsa hedef 1 V + 0,632·Δy’dir; zaman da adım kenarından sayılır. K da sürecin girişindeki **değişime** göre hesaplanır.' },
        { box: 'tip', text: 'Gürültülü kayıtta %63,2 anı belirsizse **iki nokta yöntemi**: güvenilir bir p oranının ulaşıldığı t’den τ = −t/ln(1 − p). Gerçek süreçlerde çoğu zaman bir ölü zaman L da vardır: G(s) = K·e^(−Ls)/(τs + 1).' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: 'G(s) = 5/(0,2s + 1) sürecine 2 V’luk adım uygulanıyor. Kutbu, son değeri ve adımdan 0,2 s sonraki çıkışı bul.',
          given: ['K = 5', 'τ = 0,2 s', 'A = 2 V'],
          solution: [`Kutup s = −1/τ = ${fmt(A2.pole, 0)} rad/s.`, `Son değer y(∞) = K·A = ${fmt(A2.yf, 0)} V.`, `t = τ’da: y = 10·(1 − e⁻¹) ≈ ${fmt(A2.yt, 2)} V.`],
          answer: `Kutup −5 rad/s; y(∞) = 10 V; y(0,2 s) ≈ ${fmt(A2.yt, 2)} V.`,
          verify: [[A2.yt, 10 * 0.6321206, 1e-6]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Birinci derece bir sürecin adım cevabında zaman sabiti τ fiziksel olarak neyi anlatır? Adım cevabında neden aşım olmaz?',
          solution: ['τ, depolama elemanının (kapasite, eylemsizlik) dolma–boşalma hızının ölçüsüdür: değişimin %63,2’sine ulaşma süresi; başlangıç hızıyla gitseydi son değere tam τ’da varırdı.', 'Tek gerçek kutup e^(−t/τ) biçiminde tek yönlü bir yaklaşım verir; işaret değiştiren (salınımlı) bir terim yoktur.', 'Aşım için karmaşık eşlenik kutup çifti, yani en az iki depolama elemanı ve aralarında enerji alışverişi gerekir.'],
          answer: 'τ değişimin %63,2’sine ulaşma süresidir; tek gerçek kutup salınım üretmediği için aşım yoktur.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'G(s) = K/(τs + 1) için adım cevabını kısmi kesirlerle türet ve buradan t_r = τ·ln 9 ve t_s(±%2) = τ·ln 50 bağıntılarını çıkar.',
          solution: ['Y(s) = K·A/(s(τs + 1)) = K·A·[1/s − τ/(τs + 1)] = K·A·[1/s − 1/(s + 1/τ)].', 'Ters Laplace: y(t) = K·A·(1 − e^(−t/τ)).', 'Normalize çıkış p = 1 − e^(−t/τ) → t = −τ·ln(1 − p).', '%10: t = −τ·ln 0,9 ≈ 0,105τ; %90: t = −τ·ln 0,1 ≈ 2,303τ; fark: τ·(ln 10 − ln(10/9)) = τ·ln 9 ≈ 2,197τ.', '±%2 bandı: 1 − p = 0,02 → t_s = τ·ln 50 ≈ 3,91τ (≈ 4τ kuralı).'],
          answer: 'y = KA(1 − e^(−t/τ)); t_r = τ ln 9 ≈ 2,2τ; t_s = τ ln 50 ≈ 3,9τ.',
          verify: [[Math.log(9), 2.1972, 0.0001], [Math.log(50), 3.912, 0.0001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin devresinde R₁ = 2,2 kΩ, R₂ = 4,7 kΩ, C = 47 µF olsaydı (jeneratör iç direnci 50 Ω, adım 0 → 5 V) K, son değer ve τ ne olurdu?',
          given: ['R₁′ = 2,2 kΩ + 50 Ω', 'R₂ = 4,7 kΩ', 'C = 47 µF', 'Adım 5 V'],
          solution: [`K = R₂/(R₁′ + R₂) = 4700/6950 ≈ ${fmt(B2.K, 4)}.`, `y(∞) = 5·K ≈ ${fmt(B2.yf, 3)} V.`, `R₁′ ‖ R₂ ≈ ${fmt(B2.Rp, 1)} Ω → τ = ${fmt(B2.Rp, 1)} · 47 µF ≈ ${fmt(B2.tau * 1000, 1)} ms.`],
          answer: `K ≈ ${fmt(B2.K, 3)}, y(∞) ≈ ${fmt(B2.yf, 2)} V, τ ≈ ${fmt(B2.tau * 1000, 1)} ms.`,
          verify: [[B2.K, 1 - 2250 / 6950, 1e-9], [B2.tau, 47e-6 / (1 / 2250 + 1 / 4700), 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bir ısıtıcının sürücü girişi 2 V’luk adımla artırılıyor; sensör çıkışı 1,0 V’tan başlayıp 4,0 V’a oturuyor ve 2,896 V’a adımdan 12 s sonra ulaşıyor. K ve τ nedir?',
          given: ['Δu = 2 V', 'y: 1,0 V → 4,0 V', 'y(12 s) = 2,896 V'],
          solution: [`K = Δy/Δu = 3/2 = ${fmt(C2.K, 1)}.`, `Değişimin %63,2’si: 1,0 + 0,632·3 = ${fmt(C2.y63, 3)} V.`, 'Bu değere 12 s’de ulaşıldığına göre τ = 12 s.', 'Sağlama: y(4τ = 48 s) ≈ 1 + 3·0,982 ≈ 3,95 V.'],
          answer: 'K = 1,5; τ = 12 s.',
          verify: [[C2.y63, 2.896, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Gürültülü bir kayıtta %63,2 anı okunamıyor; ama adımdan 5 s sonra çıkışın toplam değişimin %45’ini tamamladığı güvenilir biçimde görülüyor. τ nedir (iki nokta yöntemi)?',
          given: ['t = 5 s', 'p = 0,45'],
          solution: ['p = 1 − e^(−t/τ) → τ = −t/ln(1 − p).', `τ = −5/ln 0,55 ≈ ${fmt(D2.tau, 3)} s.`, 'Ölçümün güvenilir olduğu bölgeden (eğimin büyük olduğu %20–%70 aralığı) nokta seçmek gürültü etkisini azaltır.'],
          answer: `τ ≈ ${fmt(D2.tau, 2)} s.`,
          verify: [[1 - Math.exp(-5 / D2.tau), 0.45, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'τ = 47 ms olan birinci derece bir süreçte %10–%90 yükselme zamanını ve ±%2 yerleşme zamanını (tam değer ve 4τ kuralı) hesapla.',
          given: ['τ = 47 ms'],
          solution: [`t_r = τ·ln 9 ≈ ${fmt(E2.tr * 1000, 1)} ms.`, `t_s = τ·ln 50 ≈ ${fmt(E2.ts * 1000, 1)} ms; 4τ kuralı ${fmt(4 * E2.tau * 1000, 0)} ms (≈ %2 fazla, güvenli taraf).`],
          answer: `t_r ≈ ${fmt(E2.tr * 1000, 0)} ms, t_s ≈ ${fmt(E2.ts * 1000, 0)} ms (4τ = 188 ms).`,
          verify: [[E2.tr, 0.047 * 2.1972, 0.0001], [E2.ts, 0.047 * 3.912, 0.0001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dersin sürecinde (R₁′ = 1050 Ω, R₂ = 1 kΩ) τ = 5 ms isteniyor. Gereken kapasite nedir? 10 µF’lık standart değer seçilirse τ ne olur, K değişir mi?',
          given: ['R₁′ = 1050 Ω', 'R₂ = 1000 Ω', 'τ = 5 ms'],
          solution: [`R₁′ ‖ R₂ ≈ ${fmt(F2.Rp, 1)} Ω.`, `C = τ/(R₁′ ‖ R₂) ≈ ${fmt(F2.C * 1e6, 2)} µF.`, `10 µF ile τ ≈ ${fmt(F2.tau10 * 1000, 2)} ms (%${fmt((F2.tau10 / 0.005 - 1) * 100, 1)} uzun).`, 'K değişmez: DC’de kondansatör açık devredir, K yalnız bölücüden gelir (≈ 0,488). Kutup −1/τ ≈ −195 rad/s’ye taşınır.'],
          answer: `C ≈ ${fmt(F2.C * 1e6, 2)} µF → 10 µF ile τ ≈ ${fmt(F2.tau10 * 1000, 2)} ms; K değişmez.`,
          verify: [[F2.C, 0.005 * (1 / 1050 + 1 / 1000), 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir süreci birinci derece modelle tanılamak istiyorsun ama adım cevabında yaklaşık %8’lik bir aşım ve tek bir küçük salınım görüyorsun. Bu ölçüm modelin hakkında ne söyler, nasıl ilerlersin?',
          solution: ['Birinci derece model (tek gerçek kutup) aşım üretemez; aşım en az iki kutbun, üstelik karmaşık eşlenik bir çiftin varlığını gösterir.', 'Süreç ya kendiliğinden ikinci (ya da daha yüksek) derecedir ya da ölçüm, içinde bir kontrol çevrimi olan bir sistemin cevabıdır.', 'İlerleme: ikinci derece model kur; aşımdan ζ = −ln M_p/√(π² + ln² M_p), tepe zamanından ω_d = π/t_p bulunur (27.4).', 'Beklenen noktalar: aşım ↔ karmaşık kutup, birinci derecenin yetersizliği, ikinci derece tanılama yolu.'],
          answer: 'Aşım karmaşık eşlenik kutup ister: model en az ikinci derece olmalı; ζ ve ω_n aşım ve tepe zamanından bulunur.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci 1,0 V’tan 4,0 V’a oturan bir kayıtta τ’yu “son değerin %63,2’si = 2,528 V’a ulaşma süresi” olarak okuyor. Gerçek τ = 0,5 s ise öğrenci hangi değeri bulur, hata yüzde kaçtır? Yorumla.',
          given: ['y₀ = 1,0 V', 'y∞ = 4,0 V', 'Gerçek τ = 0,5 s'],
          solution: [`Öğrencinin hedefi 0,632·4 = ${fmt(G2.target, 3)} V; doğrusu 1 + 0,632·3 = 2,896 V.`, `2,528 V’a ulaşma: (2,528 − 1)/3 = ${fmt((G2.target - 1) / 3, 4)} = 1 − e^(−t/τ) → t = −0,5·ln(${fmt(1 - (G2.target - 1) / 3, 4)}) ≈ ${fmt(G2.tWrong, 3)} s.`, `Hata ≈ −%${fmt(Math.abs(G2.errPct), 1)}: τ olduğundan ≈ %${fmt(Math.abs(G2.errPct), 0)} küçük bulunur.`, 'Yorum: %63,2 kuralı **değişime** uygulanır; başlangıç sıfır değilse son değerin yüzdesi yanlış sonuç verir.'],
          answer: `Öğrenci ≈ ${fmt(G2.tWrong, 3)} s bulur (≈ %${fmt(Math.abs(G2.errPct), 0)} eksik).`,
          verify: [[G2.tWrong, -0.5 * Math.log(1 - 1.528 / 3), 1e-9]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Dersin tezgâhında (jeneratör iç direnci 50 Ω) K ≈ 0,5 ve τ ≈ 50 ms olan bir RC süreç kur. Standart (E12) direnç ve kondansatör değerlerini seç, gerçek K ve τ’yu hesapla, toleransların etkisini tartış.',
          given: ['K ≈ 0,5', 'τ ≈ 50 ms', 'R_jen = 50 Ω'],
          solution: ['K = R₂/(R₁ + 50 + R₂) ≈ 0,5 için R₂ ≈ R₁ + 50: R₁ = R₂ = 1 kΩ seç (50 Ω’luk hata %2,5).', `K = 1000/2050 ≈ ${fmt(H2.K, 4)}.`, `R₁′ ‖ R₂ ≈ ${fmt(H2.Rp, 1)} Ω → C = 0,05/${fmt(H2.Rp, 1)} ≈ ${fmt(H2.Cneed * 1e6, 1)} µF → 100 µF.`, `Gerçek τ ≈ ${fmt(H2.tau * 1000, 1)} ms.`, 'Toleranslar: elektrolitik ±%20 → τ ≈ 41–61 ms; %5’lik dirençler K’yi ≈ ±%2,5 oynatır. Tam değerler gerekiyorsa film kondansatör ya da ölçüp kalibrasyon önerilir.', 'Beklenen: K ve τ bağıntıları, seçim, gerçek değerler, tolerans tartışması.'],
          answer: `R₁ = R₂ = 1 kΩ, C = 100 µF → K ≈ ${fmt(H2.K, 3)}, τ ≈ ${fmt(H2.tau * 1000, 1)} ms.`,
          verify: [[H2.tau, 0.1 * (1050 * 1000) / 2050 / 1000, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Dersin RC sürecinde C’yi iki katına çıkarmak K’yi, τ’yu, kutbun yerini ve yükselme zamanını nasıl etkiler? Gerekçelendir.',
          solution: ['K değişmez: DC kararlı durumda kondansatörden akım geçmez, K yalnız R₁′–R₂ bölücüsüyle belirlenir.', 'τ = (R₁′ ‖ R₂)·C iki katına çıkar: kondansatörün gördüğü Thévenin direnci aynıdır, kapasite iki kat.', 'Kutup −1/τ sağa (orijine doğru) yaklaşır: −1/τ yarıya iner, cevap yavaşlar.', 't_r = τ·ln 9 ve t_s ≈ 4τ da iki katına çıkar.'],
          answer: 'K aynı; τ, t_r, t_s iki katı; kutup orijine yaklaşır (yarıya iner).',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir önceki tasarımdaki süreçte (K ≈ ${fmt(H2.K, 3)}, τ ≈ ${fmt(H2.tau * 1000, 1)} ms) 5 V’luk adımda çıkışın başlangıç eğimi kaç V/s’dir? Teğet yöntemini açıkla.`,
          given: [`K ≈ ${fmt(H2.K, 4)}`, `τ ≈ ${fmt(H2.tau * 1000, 1)} ms`, 'A = 5 V'],
          solution: [`dy/dt(0) = K·A/τ ≈ ${fmt(H2.K * 5, 3)}/${fmt(H2.tau, 4)} ≈ ${fmt(H2.slope, 1)} V/s.`, 'Teğet yöntemi: başlangıç teğeti son değer çizgisini t = τ’da keser; kayıttan teğet çizilerek τ okunabilir.'],
          answer: `≈ ${fmt(H2.slope, 1)} V/s.`,
          verify: [[H2.slope * H2.tau, H2.K * 5, 1e-9]],
        },
      ],
    },

    // ================================================================ 27.3
    {
      id: 'l27-kalici',
      intro: [
        { h: 'Son değer teoremi' },
        { p: 'Kalıcı durum hatası, geçici salınımlar söndükten sonra kalan e(∞) = r − y(∞) farkıdır. Birim geri beslemede E = R/(1 + L) (L = C·G: açık çevrim). Son değer teoremi t → ∞ ile s → 0’ı eşler; **yalnız kapalı çevrim kararlıysa** geçerlidir.' },
        { formula: 'e_ss = lim(s→0) s·R(s)/(1 + L(s))\nAdım (r/s):  e_ss = r/(1 + K_p),  K_p = L(0)\nRampa (v/s²):  e_ss = v/K_v,  K_v = lim s·L(s)', where: 'L(s)’nin orijindeki kutup sayısı **sistem tipidir**. Tip 0: adım hatası sonlu, rampa ∞. Tip 1: adım 0, rampa v/K_v. Tip 2: ikisi de 0 (K_a = lim s²L).' },
        { h: 'P kontrol (tip 0) ve PI kontrol (tip 1)' },
        { p: 'C(s) = K ve G(s) = 1/(τs + 1) → y_ss = r·K/(1 + K), e_ss = r/(1 + K). Hata **zorunludur**: P kontrolör ancak hata varken çıkış üretir (u = K·e), süreç ise y kadar giriş ister. Kazanç hatayı küçültür, sıfırlamaz.' },
        { formula: 'C(s) = K·(1 + 1/(T_i s))   ⇒   L(s) = K·(T_i s + 1)/(T_i s·(τs + 1))', where: 'Orijinde kutup: L(0) → ∞, adım hatası sıfır. Kalıcı halde u’yu hata değil integratör taşır. Op-amp toplayıcıda Z_f = R_f + 1/(sC_i): K = R_f/R_i, T_i = R_f·C_i, K/T_i = 1/(R_i·C_i) (R_f’den bağımsız).' },
        { table: { head: ['Tip', 'Adım', 'Rampa', 'Parabol'], rows: [['0', 'r/(1 + K_p)', '∞', '∞'], ['1', '0', 'v/K_v', '∞'], ['2', '0', '0', 'a/K_a']] } },
        { box: 'mistake', text: '“Kazancı çok büyütürsem hata sıfırlanır” düşüncesi: hata 1/(1 + K) ile küçülür ama sıfır olmaz; büyük K doyuma ve yüksek dereceli süreçlerde kararsızlığa götürür. Son değer teoremini kararsız bir çevrime uygulamak da sık bir hatadır: formül bir sayı verir ama çıkış hiç oturmaz.' },
        { box: 'note', text: 'Dijital PI her döngüde integral += K_i·e·Δt yazar. Δt gerçekte ölçülmelidir (millis()); çıkış doyumdayken integralin büyümesi (**sarma, windup**) sınırlanmalıdır, yoksa hedefe varılınca büyük bir aşım olur.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: 'Süreç DC kazancı 1 olan bir çevrimde P kontrolör K = 9 ile çalışıyor, referans r = 2 V. Kalıcı hata ve çıkış nedir?',
          given: ['K = 9', 'r = 2 V', 'Süreç DC kazancı 1'],
          solution: [`e_ss = r/(1 + K) = 2/10 = ${fmt(A3.e, 1)} V.`, `y_ss = r − e = ${fmt(A3.y, 1)} V (= r·K/(1 + K)).`],
          answer: `e_ss = ${fmt(A3.e, 1)} V, y = ${fmt(A3.y, 1)} V.`,
          verify: [[A3.y, (2 * 9) / 10, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Oransal (P) kontrolün tip 0 bir süreçte kalıcı hatayı neden hiçbir zaman sıfırlayamadığını denge mantığıyla açıkla.',
          solution: ['P kontrolörün çıkışı u = K·e’dir: e = 0 ise u = 0.', 'Süreç (DC kazancı K_s) y’yi tutmak için sıfırdan farklı bir giriş ister: u = y/K_s.', 'Kalıcı halde ikisi birlikte sağlanmalı: K·e = y/K_s. y ≠ 0 için e ≠ 0 zorunludur.', 'Denge noktası y = r·K·K_s/(1 + K·K_s): K büyüdükçe r’ye yaklaşır ama hiç ulaşmaz.'],
          answer: 'Süreci beslemek için u ≠ 0 gerekir; P kontrolde u ≠ 0 ancak e ≠ 0 iken mümkün.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Birim geri beslemeli bir çevrimde son değer teoremiyle adım girişte e_ss = r/(1 + L(0)), rampa girişte e_ss = v/lim s·L(s) olduğunu türet; tip 0 ve tip 1 için sonuçları yorumla.',
          solution: ['E = R − Y, Y = L·E ⇒ E(1 + L) = R ⇒ E = R/(1 + L).', 'Adım: R = r/s → e_ss = lim s·(r/s)/(1 + L) = r/(1 + L(0)).', 'Rampa: R = v/s² → e_ss = lim s·(v/s²)/(1 + L) = lim v/(s + s·L(s)) = v/lim s·L(s) = v/K_v.', 'Tip 0: L(0) = K_p sonlu → adım hatası r/(1 + K_p); s·L → 0 → rampa hatası ∞.', 'Tip 1: L(0) = ∞ → adım hatası 0; s·L → K_v sonlu → rampa hatası v/K_v (sabit).', 'Koşul: kapalı çevrim kararlı olmalı.'],
          answer: 'e_ss(adım) = r/(1 + L(0)); e_ss(rampa) = v/K_v. Tip 0: sonlu/∞; tip 1: 0/sonlu.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'L(s) = 24/((s + 2)(s + 3)) birim geri beslemeli çevrime r = 5 V’luk adım uygulanıyor (çevrimin kararlı olduğu verilmiş). Kalıcı hata nedir?',
          given: ['L(s) = 24/((s + 2)(s + 3))', 'r = 5 V'],
          solution: [`Tip 0: K_p = L(0) = 24/6 = ${fmt(B3.Kp, 0)}.`, `e_ss = 5/(1 + 4) = ${fmt(B3.e, 0)} V.`, 'Kararlılık: karakteristik denklem s² + 5s + 30 = 0, katsayılar pozitif → ikinci derecede yeterli.'],
          answer: `e_ss = ${fmt(B3.e, 0)} V (y_ss = 4 V).`,
          verify: [[B3.e, 1, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'L(s) = 40/(s(s + 5)) birim geri beslemeli çevrimin tipi nedir? Birim adım ve 3 V/s eğimli rampa için kalıcı hataları bul.',
          given: ['L(s) = 40/(s(s + 5))', 'v = 3 V/s'],
          solution: ['Orijinde bir kutup → tip 1; adım hatası 0.', `K_v = lim s·L = 40/5 = ${fmt(C3.Kv, 0)} s⁻¹.`, `Rampa hatası: 3/8 = ${fmt(C3.e, 3)} V.`],
          answer: `Tip 1; adım 0; rampa ${fmt(C3.e, 3)} V.`,
          verify: [[C3.e, 0.375, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'DC kazancı 1 olan bir süreçte P kontrolle adım hatasının %1’in altında kalması isteniyor. Gereken en küçük K nedir? Bu kazancın sakıncası ne olabilir?',
          given: ['e_ss/r ≤ 0,01'],
          solution: ['1/(1 + K) ≤ 0,01 → 1 + K ≥ 100.', `K ≥ ${fmt(D3.K, 0)}.`, 'Sakınca: adımın ilk anında u = K·r’ye sıçrar (r = 1 V için 99 V!): kontrolör doyar; yüksek dereceli süreçte büyük K kararsızlık getirir. Doğru çözüm integral etkisidir.'],
          answer: `K ≥ ${fmt(D3.K, 0)}; doyum ve kararlılık sorunu → PI daha uygun.`,
          verify: [[1 / (1 + D3.K), 0.01, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Op-amp toplayıcıyla kurulan PI kontrolörde R_i = 10 kΩ, R_f = 40 kΩ, C_i = 4,7 µF. K, T_i ve K_v’yi bul; 1 V/s’lik rampada kalıcı hata nedir? (Süreç 1/(τs + 1).)',
          given: ['R_i = 10 kΩ', 'R_f = 40 kΩ', 'C_i = 4,7 µF', 'v = 1 V/s'],
          solution: [`K = R_f/R_i = ${fmt(E3.K, 0)}; T_i = R_f·C_i = ${fmt(E3.Ti * 1000, 0)} ms.`, `K_v = lim s·L(s) = K/T_i ≈ ${fmt(E3.Kv, 2)} s⁻¹.`, 'Sağlama: K/T_i = 1/(R_i·C_i) = 1/(0,047 s): R_f’den bağımsız.', `e_ss = 1/${fmt(E3.Kv, 2)} ≈ ${fmt(E3.e * 1000, 0)} mV.`],
          answer: `K = 4, T_i = 188 ms, K_v ≈ ${fmt(E3.Kv, 1)} s⁻¹, e_ss ≈ ${fmt(E3.e * 1000, 0)} mV.`,
          verify: [[E3.Kv, 1 / (10e3 * 4.7e-6), 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'P kontrollü (K = 9) bir çevrimde süreç DC kazancı 1, referans r = 1 V. Sürecin girişine sabit d = 0,5 V’luk bir bozucu ekleniyor (örneğin ısı kaybındaki azalma). Kalıcı çıkış ve hata ne olur? PI kontrolde ne değişir?',
          given: ['K = 9', 'r = 1 V', 'd = 0,5 V (süreç girişinde)'],
          solution: ['Kalıcı halde y = u + d, u = K·(r − y).', `y = K·r − K·y + d → y = (K·r + d)/(1 + K) = (9 + 0,5)/10 = ${fmt(F3.y, 2)} V.`, `Hata e = ${fmt(F3.e, 2)} V; bozucusuz ${fmt(F3.e0, 1)} V idi: bozucu hatayı d/(1 + K) kadar değiştirdi.`, 'PI kontrolde integratör hata sıfır olana dek birikir: y = r, e = 0 ve u = r − d = 0,5 V. Sabit bozucular tamamen reddedilir.'],
          answer: `P: y = ${fmt(F3.y, 2)} V, e = ${fmt(F3.e, 2)} V; PI: e = 0.`,
          verify: [[F3.K * (F3.r - F3.y) + F3.d, F3.y, 1e-9], [F3.e, 0.05, 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrenci L(s) = 10/(s(s − 1)) çevrimi için son değer teoremini uygulayıp “tip 1 olduğundan adım hatası sıfır” sonucuna varıyor. Bu sonucu yorumla.',
          solution: ['Son değer teoremi yalnız s·E(s)’nin bütün kutupları sol yarı düzlemdeyse (kapalı çevrim kararlıysa) geçerlidir.', 'Karakteristik denklem 1 + L = 0 → s² − s + 10 = 0: s katsayısı negatif → kökler sağ yarı düzlemde (0,5 ± j3,12). Çevrim kararsız.', 'Çıkış hiç oturmaz; büyüyen salınım (ya da doyum) görülür. “e_ss = 0” anlamsızdır.', 'Doğru sıra: önce kararlılık (27.5), sonra kalıcı hata.'],
          answer: 'Çevrim kararsız (s² − s + 10): son değer teoremi uygulanamaz, hata sıfır değil sınırsız/salınımlı.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'PI kontrollü bir fırında set değer 20 °C’den 200 °C’ye çıkarılıyor. Isıtıcı ilk 10 dakika tam güçte (doyumda) kalıyor; fırın 200 °C’ye vardığında sıcaklığın 240 °C’ye kadar çıktığı görülüyor. P kontrolde böyle bir aşım yoktu. Bu ölçümü yorumla ve çözüm öner.',
          solution: ['Doyum süresince hata büyük ve pozitif kaldı; integratör bu hatayı biriktirmeye devam etti (integratör sarması, windup).', 'Sıcaklık hedefe ulaştığında integralde büyük bir birikim vardır: hata negatife dönse de bu birikimin boşalması zaman alır, bu sürede ısıtıcı hâlâ güçlü çalışır → büyük aşım.', 'P kontrolde hafıza yoktur; hata sıfırlanınca çıkış da hemen azalır.', 'Çözümler: integrali çıkış sınırlarına göre kırpmak (clamp), doyum sırasında integrali durdurmak (koşullu integrasyon) ya da geri hesaplama (back-calculation) yöntemi; set değeri rampa ile değiştirmek de yardımcı olur.'],
          answer: 'İntegratör sarması: doyumda biriken integral aşıma yol açar; integral sınırlama/koşullu integrasyon gerekir.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Bir DC motorun hızı 100 rad/s²’lik rampalarla değiştirilecek; rampa boyunca hız hatası 1 rad/s’yi geçmemeli. Hız çevrimi için gereken sistem tipini ve K_v’yi belirle; op-amp PI kontrolörde (R_i = 10 kΩ) C_i için bir üst sınır bul ve gerekçelendir.',
          given: ['Referans eğimi v = 100 rad/s²', 'e_ss ≤ 1 rad/s', 'R_i = 10 kΩ', 'Hız süreci tip 0 (1/(τs + 1))'],
          solution: ['Rampa girişte sonlu hata için en az tip 1 gerekir: süreç tip 0 olduğundan kontrolöre integratör (PI) eklenir.', `e_ss = v/K_v ≤ 1 → K_v ≥ ${fmt(G3.Kv, 0)} s⁻¹.`, 'PI’de K_v = K/T_i = 1/(R_i·C_i).', `C_i ≤ 1/(K_v·R_i) = 1/(100·10 kΩ) = ${fmt(G3.Ci * 1e6, 1)} µF.`, 'Oransal kısım (K = R_f/R_i) bu koşulu etkilemez; K, aşım ve kararlılığa göre (27.4–27.5) ayrıca seçilir. Rampa sırasında kontrolör çıkışının doymaması da kontrol edilmelidir (sarma önleme).', 'Beklenen: tip seçimi gerekçesi, K_v hesabı, C_i sınırı, K’nin ayrı seçilmesi.'],
          answer: `Tip 1 (PI); K_v ≥ 100 s⁻¹ → C_i ≤ ${fmt(G3.Ci * 1e6, 1)} µF (R_i = 10 kΩ).`,
          verify: [[G3.Ci, 1e-6, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Sistem tipi kavramını açıkla: aynı çevrim adım, rampa ve parabol girişlerinde neden farklı kalıcı hatalar verir? Tip 2 bir çevrim hangi uygulamada gerekir?',
          solution: ['Sistem tipi L(s)’deki serbest integratör sayısıdır; her integratör çevrime bir “hafıza” ekler.', 'Bir integratör sabit bir çıkışı sıfır girişle tutabilir: adım için yeter. Rampa izlemek için integratör çıkışının sürekli artması gerekir; bu sabit bir hata ister (tip 1: v/K_v).', 'Tip 2’de iki integratör: rampayı sıfır hatayla, sabit ivmeyi (parabol) sabit hatayla izler.', 'Uygulama: sabit açısal hızla hareket eden hedefi izleyen anten/teleskop konum servosu ya da sabit ivmeli profil izleyen eksenler.'],
          answer: 'Tip = integratör sayısı; her tip bir üst dereceden girişi sonlu hatayla izler. Tip 2: hareketli hedef izleyen konum servoları.',
        },
        {
          kind: 'kod',
          diff: 2,
          q: 'Bir Arduino PI döngüsü `integral += Ki * e * 0.010;` satırıyla yazılmış (K = 2, Ki = 20); döngü 10 ms sürecek varsayılmış ama ölçümle 25 ms sürdüğü bulunuyor. Fiilî integral kazancı ve T_i ne olur? Kodu nasıl düzeltirsin?',
          given: ['K = 2', 'Ki = 20 s⁻¹ (T_i,nom = K/Ki)', 'Varsayılan Δt = 10 ms', 'Gerçek Δt = 25 ms'],
          solution: [`Tasarlanan T_i = K/Ki = ${fmt(H3.TiNom, 2)} s.`, `Her 25 ms’de integrale Ki·e·0,010 eklenir: saniyede eklenen miktar Ki·e·0,010/0,025 → fiilî Ki ≈ ${fmt(H3.KiEff, 0)} s⁻¹.`, `Fiilî T_i = K/Ki_eff = ${fmt(H3.TiEff, 2)} s: integral etkisi 2,5 kat yavaş, hata daha geç sıfırlanır.`, 'Düzeltme: gerçek Δt’yi her döngüde ölç: `unsigned long now = millis(); float dt = (now - last) / 1000.0; last = now; integral += Ki * e * dt;` ve integrali çıkış sınırlarına göre `constrain` ile kırp.'],
          answer: `Ki,eff ≈ ${fmt(H3.KiEff, 0)} s⁻¹, T_i ≈ ${fmt(H3.TiEff, 2)} s (2,5 kat); Δt millis() ile ölçülmeli.`,
          verify: [[H3.TiEff, 2.5 * H3.TiNom, 1e-9]],
        },
      ],
    },

    // ================================================================ 27.4
    {
      id: 'l27-ikinci',
      intro: [
        { h: 'Standart ikinci derece biçim' },
        { formula: 'T(s) = K_dc·ω_n² / (s² + 2ζω_n s + ω_n²)        s₁,₂ = −ζω_n ± jω_n√(1 − ζ²)', where: 'ω_n: doğal frekans; ζ: sönüm oranı. ζ < 1 az sönümlü (aşım var), ζ = 1 kritik, ζ > 1 aşırı sönümlü. ω_d = ω_n√(1 − ζ²) salınım frekansı, σ = ζω_n zarfın sönme hızı.' },
        { steps: ['ζ < 1 birim adım: y = 1 − e^(−σt)·[cos ω_d t + (σ/ω_d) sin ω_d t].', 'dy/dt = (ω_n²/ω_d)·e^(−σt)·sin ω_d t = 0 → ilk tepe ω_d t_p = π.', 'y(t_p) = 1 + e^(−σπ/ω_d); σ/ω_d = ζ/√(1 − ζ²).', 'Zarf e^(−σt) %2’ye ≈ 4/σ’da iner.'] },
        { formula: 'M_p = exp(−πζ/√(1 − ζ²))      t_p = π/ω_d      t_s ≈ 4/(ζω_n)\nTersi:  ζ = −ln M_p / √(π² + ln² M_p)', where: 'M_p son değere göre tanımlıdır: (tepe − son)/(son − başlangıç). Kutbun negatif gerçek eksenle açısı θ için cos θ = ζ.' },
        { table: { head: ['ζ', '1,0', '0,707', '0,6', '0,5', '0,333', '0,25'], rows: [['M_p', ...[1, 0.707, 0.6, 0.5, 1 / 3, 0.25].map((z) => `%${fmt(z >= 1 ? 0 : mpOf(z) * 100, 1)}`)]] } },
        { h: 'İki gecikmeli süreç + P kontrol' },
        { p: 'Tamponla ayrılmış iki özdeş RC: G = 1/(τs + 1)². Karakteristik denklem (τs + 1)² + K = 0 → s² + (2/τ)s + (1 + K)/τ² = 0. Tampon, ikinci kademenin birinciyi yüklemesini önler; böylece transfer fonksiyonları çarpılabilir.' },
        { formula: 'ω_n = √(1 + K)/τ      ζ = 1/√(1 + K)      ζω_n = 1/τ      y_ss = r·K/(1 + K)', where: 'Kutuplar σ = −1/τ düşey doğrusunda ayrılır: yerleşme zamanı K’den bağımsız, aşım ve salınım frekansı K ile artar.' },
        { fig: stepFig, caption: 'Son değere göre normalize adım cevapları: K büyüdükçe ζ küçülür, aşım artar.' },
        { box: 'mistake', text: 'Aşımı referansa göre ölçmek: P kontrollü çevrim r·K/(1 + K)’ye oturur; aşım **son değere** göre ölçülmelidir. Ayrıca t_s ≈ 4/(ζω_n) bir zarf yaklaşımıdır; ζ ≳ 0,7’de gerçek yerleşme zamanından belirgin sapabilir.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: 'Karakteristik denklemi s² + 4s + 20 = 0 olan kapalı çevrimin ω_n, ζ, yüzde aşım, tepe zamanı ve yerleşme zamanını bul.',
          given: ['s² + 4s + 20 = 0'],
          solution: [`ω_n = √20 ≈ ${fmt(A4.wn, 3)} rad/s; 2ζω_n = 4 → ζ = ${fmt(A4.z, 4)}.`, `M_p = exp(−πζ/√(1 − ζ²)) ≈ %${fmt(A4.mp * 100, 1)}.`, `ω_d = ω_n√(1 − ζ²) = ${fmt(A4.wd, 0)} rad/s → t_p = π/4 ≈ ${fmt(A4.tp, 3)} s.`, `t_s ≈ 4/(ζω_n) = 4/2 = ${fmt(A4.ts, 0)} s.`],
          answer: `ω_n ≈ ${fmt(A4.wn, 2)} rad/s, ζ ≈ ${fmt(A4.z, 3)}, M_p ≈ %${fmt(A4.mp * 100, 1)}, t_p ≈ ${fmt(A4.tp, 3)} s, t_s ≈ 2 s.`,
          verify: [[A4.mp, Math.exp(-PI / 2), 1e-9], [A4.tp, PI / 4, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Sönüm oranı ζ’nin 0 < ζ < 1, ζ = 1 ve ζ > 1 bölgelerinde kutupların yeri ve adım cevabının biçimi nasıldır?',
          solution: ['0 < ζ < 1 (az sönümlü): karmaşık eşlenik kutuplar −ζω_n ± jω_d; adım cevabı aşım yapar ve sönümlü salınımla oturur.', 'ζ = 1 (kritik sönümlü): çakışık çift gerçek kutup −ω_n; aşımsız en hızlı cevap.', 'ζ > 1 (aşırı sönümlü): iki ayrı gerçek kutup; aşım yok, yavaş kutup yüzünden cevap ağırdır.', '(ζ = 0: kutuplar sanal eksende, sönümsüz salınım.)'],
          answer: 'ζ < 1: karmaşık kutup, aşım; ζ = 1: çift gerçek kutup, aşımsız en hızlı; ζ > 1: iki gerçek kutup, yavaş.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Az sönümlü ikinci derece sistemin birim adım cevabından t_p = π/ω_d ve M_p = exp(−πζ/√(1 − ζ²)) bağıntılarını türet.',
          solution: ['y(t) = 1 − e^(−σt)·[cos ω_d t + (σ/ω_d)·sin ω_d t], σ = ζω_n, ω_d = ω_n√(1 − ζ²).', 'Türev: dy/dt = e^(−σt)·[(σ² + ω_d²)/ω_d]·sin ω_d t = (ω_n²/ω_d)·e^(−σt)·sin ω_d t.', 'dy/dt = 0 → sin ω_d t = 0; ilk pozitif kök ω_d·t_p = π → t_p = π/ω_d.', 't_p’de cos π = −1, sin π = 0: y(t_p) = 1 + e^(−σπ/ω_d).', 'M_p = e^(−σπ/ω_d) ve σ/ω_d = ζ/√(1 − ζ²) → M_p = exp(−πζ/√(1 − ζ²)). Aşım yalnız ζ’ye bağlıdır.'],
          answer: 't_p = π/ω_d; M_p = exp(−πζ/√(1 − ζ²)).',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Kapalı çevrim kutupları s = −3 ± j4. ζ, ω_n, aşım, tepe zamanı ve yerleşme zamanı nedir?',
          given: ['σ = 3 s⁻¹', 'ω_d = 4 rad/s'],
          solution: [`ω_n = √(9 + 16) = ${fmt(B4.wn, 0)} rad/s; ζ = σ/ω_n = ${fmt(B4.z, 1)}.`, `M_p ≈ %${fmt(B4.mp * 100, 2)}.`, `t_p = π/4 ≈ ${fmt(B4.tp, 3)} s; t_s ≈ 4/3 ≈ ${fmt(B4.ts, 2)} s.`],
          answer: `ζ = 0,6, ω_n = 5 rad/s, M_p ≈ %${fmt(B4.mp * 100, 1)}, t_p ≈ ${fmt(B4.tp, 3)} s, t_s ≈ ${fmt(B4.ts, 2)} s.`,
          verify: [[B4.mp, Math.exp((-PI * 3) / 4), 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin çevriminde (iki RC, τ = 0,1 s, adım 0,5 V) K = 15 yapılsaydı ζ, ω_n, aşım, tepe zamanı ve son değer ne olurdu?',
          given: ['τ = 0,1 s', 'K = 15', 'r = 0,5 V'],
          solution: [`ζ = 1/√16 = ${fmt(C4.z, 2)}; ω_n = 4/0,1 = ${fmt(C4.wn, 0)} rad/s.`, `M_p ≈ %${fmt(C4.mp * 100, 1)}.`, `t_p = πτ/√K ≈ ${fmt(C4.tp * 1000, 1)} ms.`, `y_ss = 0,5·15/16 ≈ ${fmt(C4.yss * 1000, 1)} mV.`, 'Not: adımın ilk anında kontrolör çıkışı K·r = 7,5 V’a sıçrar: LM358’in doyum sınırında.'],
          answer: `ζ = 0,25, ω_n = 40 rad/s, M_p ≈ %${fmt(C4.mp * 100, 1)}, t_p ≈ ${fmt(C4.tp * 1000, 0)} ms, y_ss ≈ ${fmt(C4.yss * 1000, 0)} mV.`,
          verify: [[C4.mp, Math.exp((-PI * 10) / (Math.sqrt(15) * 10)), 1e-9], [C4.tp, PI / (Math.sqrt(15) * 10), 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bir adım cevabında son değere göre %25 aşım ölçülüyor. Sönüm oranı yaklaşık kaçtır?',
          given: ['M_p = 0,25'],
          solution: ['ζ = −ln M_p/√(π² + ln² M_p).', `ln 0,25 ≈ −1,3863 → ζ ≈ 1,3863/√(9,8696 + 1,9218) ≈ ${fmt(D4.z, 4)}.`, 'Sağlama: exp(−πζ/√(1 − ζ²)) = 0,25.'],
          answer: `ζ ≈ ${fmt(D4.z, 3)}.`,
          verify: [[mpOf(D4.z), 0.25, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dersin yapısında (iki gecikme + P kontrol) aşımın %10’u geçmemesi isteniyor. İzin verilen en büyük K ve buna karşılık gelen kalıcı hata (referansın yüzdesi) nedir?',
          given: ['ζ = 1/√(1 + K)', 'M_p ≤ 0,10'],
          solution: [`M_p = 0,1 → ζ = ${fmt(E4.z, 4)}.`, `1 + K = 1/ζ² ≈ ${fmt(1 / E4.z ** 2, 3)} → K ≤ ${fmt(E4.K, 3)}.`, `e_ss = 1/(1 + K) ≈ %${fmt(E4.ess * 100, 1)}.`, 'Ödünleşim açık: düşük aşım için kalıcı hata çok büyük; P kontrol tek başına yetmez.'],
          answer: `K ≤ ${fmt(E4.K, 2)}; e_ss ≈ %${fmt(E4.ess * 100, 0)}.`,
          verify: [[E4.ess, E4.z ** 2, 1e-9], [mpOf(1 / Math.sqrt(1 + E4.K)), 0.1, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Aynı yapıda τ = 50 ms, K = 3 seçiliyor. ω_n, tepe zamanı ve ±%2 yerleşme zamanı (zarf yaklaşımı) nedir? τ = 0,1 s’lik derse göre ne değişti?',
          given: ['τ = 50 ms', 'K = 3'],
          solution: [`ω_n = √4/0,05 = ${fmt(F4.wn, 0)} rad/s; ζ = ${fmt(F4.z, 1)}.`, `t_p = π/(ω_n√(1 − ζ²)) ≈ ${fmt(F4.tp * 1000, 1)} ms.`, `t_s ≈ 4/(ζω_n) = 4τ = ${fmt(F4.ts * 1000, 0)} ms.`, 'Aşım aynı (%16,3): ζ yalnız K’ye bağlı. ω_n iki katına çıktığı için t_p ve t_s yarıya indi.'],
          answer: `ω_n = 40 rad/s, t_p ≈ ${fmt(F4.tp * 1000, 1)} ms, t_s ≈ ${fmt(F4.ts * 1000, 0)} ms; aşım değişmez.`,
          verify: [[F4.tp, (PI * 0.05) / Math.sqrt(3), 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin devresinde (K = 3, referans adımı 500 mV) bir öğrenci çıkışın tepesinin referansın altında kaldığını görüp “aşım yok” diyor. Ölçümü yorumla: tepe kaç mV’tur ve doğru aşım kaçtır?',
          given: ['K = 3', 'r = 500 mV'],
          solution: [`Son değer y_ss = 500·3/4 = ${fmt(G4.yf * 1000, 0)} mV (P kontrolün kalıcı hatası).`, `ζ = 0,5 → M_p ≈ %${fmt(G4.mp * 100, 1)} → tepe ≈ ${fmt(G4.yf * 1000, 0)}·${fmt(1 + G4.mp, 3)} ≈ ${fmt(G4.peak * 1000, 0)} mV.`, 'Tepe referansın (500 mV) altında ama son değerin üstünde: aşım vardır. M_p son değere göre tanımlıdır.', 'Referansa göre bakan öğrenci aşımı sıfır (hatta negatif) bulur; bu yanlıştır.'],
          answer: `Tepe ≈ ${fmt(G4.peak * 1000, 0)} mV; aşım son değere göre ≈ %${fmt(G4.mp * 100, 1)}.`,
          verify: [[G4.peak, 0.375 * (1 + Math.exp(-PI / Math.sqrt(3))), 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Dersin çevriminde K 3’ten 8’e çıkarıldığında osiloskopta salınımın sıklaştığı ve aşımın arttığı, ama cevabın yaklaşık aynı sürede oturduğu görülüyor. Bunu kutupların yeriyle açıkla.',
          solution: ['Kutuplar s = −1/τ ± j√K/τ: gerçek kısım K’den bağımsız, −1/τ’da sabit.', 'K artınca sanal kısım (ω_d = √K/τ) büyür: salınım sıklaşır (K = 3’te 17,3 rad/s, K = 8’de 28,3 rad/s).', 'Kutbun gerçek eksenle açısı büyür, ζ = cos θ = 1/√(1 + K) küçülür (0,5 → 0,333): aşım %16’dan %33’e çıkar.', 'Zarf e^(−t/τ) aynı hızla söner: t_s ≈ 4τ değişmez. Kök yer eğrisi düşey bir doğrudur.'],
          answer: 'Gerçek kısım −1/τ sabit (t_s sabit), sanal kısım √K/τ ile büyür (salınım sıklaşır, ζ düşer, aşım artar).',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Bir şartnamede aşım ≤ %5 ve ±%2 yerleşme ≤ 0,2 s isteniyor. Dersin yapısını (iki özdeş gecikme + P kontrol) kullanarak τ ve K’yi seç; kalıcı hata ne olur? P kontrolün yetersizliğini gösterip bir çözüm öner.',
          given: ['M_p ≤ %5', 't_s ≤ 0,2 s', 'ζω_n = 1/τ', 'ζ = 1/√(1 + K)'],
          solution: [`M_p ≤ 0,05 → ζ ≥ ${fmt(H4.z, 3)} → 1 + K ≤ ${fmt(1 / H4.z ** 2, 3)} → K ≤ ${fmt(H4.K, 3)}.`, `t_s ≈ 4/(ζω_n) = 4τ ≤ 0,2 s → τ ≤ ${fmt(H4.tau * 1000, 0)} ms.`, `K = ${fmt(H4.K, 2)} ile kalıcı hata 1/(1 + K) ≈ %${fmt(H4.ess * 100, 0)}: kabul edilemez.`, 'P kontrolde kalıcı hatayı küçültmek K’yi büyütmeyi, aşım şartı ise K’yi küçük tutmayı ister: çelişki.', 'Çözüm: PI ile kalıcı hatayı sıfırla (integral kalıcı hatayı K’den bağımsız sıfırlar), aşımı da öncü (lead) ya da D etkisiyle kontrol et; ya da kontrolörün sıfırını süreç kutuplarından birinin üstüne koyup (kutup–sıfır götürme) çevrimi birinci dereceye yaklaştır.', 'Beklenen: iki koşuldan K ve τ sınırı, hata hesabı, çelişkinin gösterilmesi, dinamik kontrolör önerisi.'],
          answer: `K ≤ ${fmt(H4.K, 2)}, τ ≤ 50 ms; e_ss ≈ %${fmt(H4.ess * 100, 0)} → PI/PID gerekli.`,
          verify: [[mpOf(H4.z), 0.05, 1e-9], [H4.ess, H4.z ** 2, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Dersin devresinde iki RC kademesi arasına neden bir gerilim izleyici (tampon) konmuştur? Tampon olmasaydı transfer fonksiyonu 1/(τs + 1)² olur muydu?',
          solution: ['Tampon olmadan ikinci RC, birinci kondansatöre paralel bir yük oluşturur; birinci kademenin çıkış gerilimi ve zaman sabiti değişir.', 'Bu durumda kademeler bağımsız değildir: G = 1/(R²C²s² + 3RCs + 1) olur (eşit R, C için), yani iki kutup özdeş değil (≈ −0,38/τ ve −2,62/τ).', 'Gerilim izleyici yüksek giriş, düşük çıkış empedanslıdır: kademeleri yalıtır, transfer fonksiyonları çarpılabilir ve (τs + 1)² geçerli olur.'],
          answer: 'Tampon yükleme etkisini önler; tamponsuz G = 1/(τ²s² + 3τs + 1), kutuplar özdeş olmaz.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dersin çevriminde K = 8, τ = 0,1 s. Kapalı çevrim kutuplarını, ω_n’yi ve kutbun negatif gerçek eksenle yaptığı açıyı bul; açıdan ζ’yi doğrula.',
          given: ['K = 8', 'τ = 0,1 s'],
          solution: [`σ = 1/τ = ${fmt(I4.sigma, 0)} s⁻¹; ω_d = √K/τ ≈ ${fmt(I4.wd, 2)} rad/s → s = −10 ± j${fmt(I4.wd, 2)}.`, `ω_n = √(1 + K)/τ = ${fmt(I4.wn, 0)} rad/s (= √(σ² + ω_d²)).`, `θ = arccos(σ/ω_n) ≈ ${fmt(I4.theta, 1)}° → ζ = cos θ = 1/3.`],
          answer: `s = −10 ± j${fmt(I4.wd, 2)}, ω_n = 30 rad/s, θ ≈ ${fmt(I4.theta, 1)}°, ζ = 1/3.`,
          verify: [[Math.hypot(I4.sigma, I4.wd), I4.wn, 1e-9], [I4.wd, I4.wn * Math.sqrt(1 - I4.z ** 2), 1e-9]],
        },
      ],
    },

    // ================================================================ 27.5
    {
      id: 'l27-kararlilik',
      intro: [
        { h: 'Kararlılık' },
        { p: 'Doğrusal bir sistem, karakteristik denkleminin **tüm kökleri sol yarı düzlemdeyse** kararlıdır. Doğal cevap Σ cᵢ·e^(sᵢt): gerçek kısmı negatif terimler söner, pozitif olanlar büyür, sıfır olanlar sabit genlikle sürer. Birinci ve ikinci derece P çevrimleri her K > 0 için kararlıdır; üçüncü kutupla durum değişir.' },
        { h: 'Routh–Hurwitz' },
        { p: 'İlk iki satıra katsayılar birer atlayarak yazılır; sonraki satırlar çapraz çarpımla (b₁ = (a₁a₂ − a₀a₃)/a₁) bulunur. **Birinci sütundaki işaret değişimi sayısı sağ yarı düzlemdeki kök sayısıdır.** Üçüncü derece a₃s³ + a₂s² + a₁s + a₀ (hepsi pozitif) için koşul: **a₂·a₁ > a₃·a₀**. Sınırda sıfırlanan satırın üstündeki satırdan kurulan yardımcı denklem, salınım frekansını verir.' },
        { table: { head: ['Satır', '1. sütun', '2. sütun'], rows: [['s³', 'τ³', '3τ'], ['s²', '3τ²', '1 + K'], ['s¹', 'τ(8 − K)/3', '0'], ['s⁰', '1 + K', '']] } },
        { formula: '(τs + 1)³ + K = 0   ⇒   −1 < K < 8,   K_kr = 8,   ω_kr = √3/τ', where: 'Her gecikme −arctan(ωτ) faz ekler; −180°’de (her kademe −60°, ωτ = √3) süreç kazancı (1/√4)³ = 1/8. K/8 = 1 olunca salınım kendini besler.' },
        { h: 'Frekans bölgesi payları' },
        { formula: 'GM = 1/|L(jω₁₈₀)| = K_kr/K   (dB: 20·log)\nPM = 180° + ∠L(jω_c),   |L(jω_c)| = 1', where: 'GM faz −180° iken okunan genlikten, PM genlik 1 iken okunan fazdan hesaplanır: farklı frekanslarda. Tipik hedef GM ≥ 6 dB, PM ≥ 45°. Ölü zaman, örnekleme ve filtreler genliği değil **fazı** bozar.' },
        { p: 'Ayrık zamanlı (Arduino) döngüde çıkış T_s’de bir güncellenir: eşdeğer gecikme T_d ≈ T_s/2 … 1,5·T_s, faz −ωT_d. Faz geçiş frekansı aşağı kayar ve kritik kazanç düşer: 3·arctan(ωτ) + ωT_d = π, K_kr = (1 + (ωτ)²)^(3/2).' },
        { box: 'mistake', text: 'Katsayıların hepsi pozitif diye “kararlı” demek: bu ikinci dereceye kadar yeterli, üçüncü dereceden itibaren yalnız gereklidir. Bu dersteki denklemin katsayıları her K > 0 için pozitiftir, yine de K > 8’de kararsızdır. Doğrusal kuram genliğin sınırsız büyüdüğünü söyler; gerçekte op-amp doyumu genliği sınırlar ve frekans ω_kr’den biraz sapar.' },
        { box: 'tip', text: 'Ziegler–Nichols nihai kazanç yöntemi: K, sürekli salınıma kadar artırılır (K_u) ve periyot ölçülür (T_u). P için K = 0,5·K_u; PI için K = 0,45·K_u, T_i = T_u/1,2. Çeyrek sönüm hedefler: sert bir başlangıçtır, sonra elle yumuşatılır.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: 'Bir çevrimin açık çevrim frekans cevabında fazın −180° olduğu frekansta |L(jω)| = 0,25 okunuyor. Kazanç payı kaç kat ve kaç dB’dir?',
          given: ['|L(jω₁₈₀)| = 0,25'],
          solution: [`GM = 1/0,25 = ${fmt(A5.gm, 0)}.`, `20·log₁₀ 4 ≈ ${fmt(A5.db, 2)} dB.`, 'Yorum: kazanç 4 kat artarsa çevrim kararlılık sınırına gelir.'],
          answer: `GM = 4 (≈ ${fmt(A5.db, 1)} dB).`,
          verify: [[A5.db, 2 * 20 * Math.log10(2), 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Doğrusal bir sistemin kararlılığı neden karakteristik denklemin köklerinin yeriyle belirlenir? Sanal eksen üzerindeki bir kök ne anlama gelir?',
          solution: ['Kapalı çevrimin doğal cevabı Σ cᵢ·e^(sᵢt) toplamıdır; sᵢ karakteristik denklemin kökleridir.', 'Re(sᵢ) < 0 olan terimler zamanla söner; Re(sᵢ) > 0 olan tek bir terim bile sınırsız büyür (gerçekte doyuma kadar).', 'Sanal eksen üzerindeki kök çifti ±jω sabit genlikli sürekli salınım verir: kararlılık sınırı (marjinal kararlılık).'],
          answer: 'Doğal cevap e^(sᵢt) terimlerinden oluşur; sol yarı düzlem söner, sağ yarı düzlem büyür, sanal eksen sürekli salınım.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Üç özdeş gecikme ve P kontrolden oluşan çevrimin karakteristik denklemi (τs + 1)³ + K = 0. Routh tablosunu kurarak kararlılık aralığını ve sınırdaki salınım frekansını türet; frekans bölgesinden aynı sonucu doğrula.',
          solution: ['Aç: τ³s³ + 3τ²s² + 3τs + (1 + K) = 0.', 's³: τ³, 3τ; s²: 3τ², 1 + K.', 's¹: (3τ²·3τ − τ³(1 + K))/(3τ²) = τ(8 − K)/3; s⁰: 1 + K.', 'İşaret değişimi olmaması için 8 − K > 0 ve 1 + K > 0: −1 < K < 8.', 'K = 8’de s¹ satırı sıfır; yardımcı denklem 3τ²s² + 9 = 0 → s = ±j√3/τ: ω_kr = √3/τ.', 'Frekans bölgesi: her kademe −arctan(ωτ); toplam −180° için ωτ = tan 60° = √3. Orada |G| = (1/√(1 + 3))³ = 1/8 → K·1/8 = 1 → K = 8. Aynı sonuç.'],
          answer: '−1 < K < 8; K_kr = 8, ω_kr = √3/τ.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Karakteristik denklem s³ + 6s² + 11s + (6 + K) = 0. Hangi K aralığında çevrim kararlıdır? Sınırda salınım frekansı nedir?',
          given: ['a₃ = 1, a₂ = 6, a₁ = 11, a₀ = 6 + K'],
          solution: ['Üçüncü derece koşulu: a₂·a₁ > a₃·a₀ → 66 > 6 + K → K < 60.', 's⁰: 6 + K > 0 → K > −6.', `Sınırda (K = ${fmt(B5.Kmax, 0)}) yardımcı denklem 6s² + 66 = 0 → ω = √11 ≈ ${fmt(B5.w, 3)} rad/s.`],
          answer: `−6 < K < 60; ω_kr ≈ ${fmt(B5.w, 2)} rad/s.`,
          verify: [[B5.Kmax, 60, 1e-9], [B5.w ** 3 * -1 + 11 * B5.w, 0, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'L(s) = K/(s(s + 2)(s + 4)) birim geri beslemeli çevrimde kararlı K aralığını ve sınırdaki salınım frekansını bul.',
          given: ['1 + L = 0 → s³ + 6s² + 8s + K = 0'],
          solution: ['Koşul: 6·8 > 1·K → K < 48; s⁰: K > 0.', `Sınırda yardımcı denklem 6s² + 48 = 0 → ω = √8 ≈ ${fmt(C5.w, 3)} rad/s.`, 'Sağlama: s = j√8 → −j8√8 − 48 + j8√8 + 48 = 0.'],
          answer: `0 < K < 48; ω_kr ≈ ${fmt(C5.w, 2)} rad/s.`,
          verify: [[C5.Kmax, 48, 1e-9], [6 * C5.w ** 2, 48, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin sürecindeki her RC kademesinin zaman sabiti 4,7 ms olsaydı fazın −180° olduğu frekans kaç Hz olurdu? Bu frekansta süreç kazancı kaçtır?',
          given: ['τ = 4,7 ms', 'Üç özdeş gecikme'],
          solution: ['Her kademe −60°: ωτ = tan 60° = √3.', `ω = √3/0,0047 ≈ ${fmt(D5.w, 1)} rad/s → f ≈ ${fmt(D5.f, 2)} Hz.`, 'Süreç kazancı (1/√(1 + 3))³ = 1/8 = 0,125: τ’dan bağımsız.'],
          answer: `f ≈ ${fmt(D5.f, 1)} Hz; |G| = 0,125.`,
          verify: [[3 * Math.atan(D5.w * D5.tau), PI, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin çevriminde K = 4. Kazanç geçiş frekansını (|L| = 1) ωτ cinsinden bul ve faz payını hesapla.',
          given: ['L(jω) = K/(1 + jωτ)³', 'K = 4'],
          solution: [`|L| = 4/(1 + x²)^(3/2) = 1 → 1 + x² = 4^(2/3) ≈ ${fmt(4 ** (2 / 3), 4)} → x = ω_cτ ≈ ${fmt(E5.x, 4)}.`, `∠L = −3·arctan(${fmt(E5.x, 4)}) ≈ −${fmt(3 * deg(Math.atan(E5.x)), 1)}°.`, `PM = 180° − ${fmt(3 * deg(Math.atan(E5.x)), 1)}° ≈ ${fmt(E5.pm, 1)}°.`, 'GM = 2 (6 dB) ama PM ≈ 27°: tipik 45° hedefinin altında; cevap belirgin aşımlıdır.'],
          answer: `ω_cτ ≈ ${fmt(E5.x, 3)}, PM ≈ ${fmt(E5.pm, 1)}°.`,
          verify: [[E5.mag, 1, 1e-9], [E5.pm, 27.1, 0.005]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Aynı süreç K = 2 ile kapatılırsa kazanç payı (kat ve dB) ve faz payı ne olur? K = 4 ile karşılaştır.',
          given: ['K_kr = 8', 'K = 2'],
          solution: [`GM = 8/2 = ${fmt(F5.gm, 0)} → ${fmt(F5.db, 2)} dB.`, `|L| = 1: 1 + x² = 2^(2/3) ≈ ${fmt(2 ** (2 / 3), 4)} → x ≈ ${fmt(F5.x, 4)}.`, `PM = 180° − 3·arctan(${fmt(F5.x, 4)}) ≈ ${fmt(F5.pm, 1)}°.`, `K = 4’e göre: GM 6 → 12 dB, PM ≈ ${fmt(E5.pm, 0)}° → ${fmt(F5.pm, 0)}°; bedeli kalıcı hata 1/3 (K = 4’te 1/5).`],
          answer: `GM = 4 (≈ ${fmt(F5.db, 1)} dB), PM ≈ ${fmt(F5.pm, 1)}°.`,
          verify: [[F5.mag, 1, 1e-9], [F5.db, 12.04, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dersin sürecinde (τ = 10 ms) Ziegler–Nichols nihai kazanç yöntemiyle PI ayarı bul: K_u, T_u, K ve T_i.',
          given: ['K_u = K_kr = 8', 'ω_kr = √3/τ', 'PI: K = 0,45·K_u, T_i = T_u/1,2'],
          solution: [`ω_kr = √3/0,01 ≈ ${fmt(G5.wkr, 1)} rad/s → T_u = 2π/ω_kr ≈ ${fmt(G5.Tu * 1000, 2)} ms.`, `K = 0,45·8 = ${fmt(G5.K, 1)}.`, `T_i = ${fmt(G5.Tu * 1000, 2)}/1,2 ≈ ${fmt(G5.Ti * 1000, 2)} ms.`, 'Bu ayar çeyrek sönüm hedefler: belirgin aşım beklenir; pratikte K biraz azaltılır.'],
          answer: `T_u ≈ ${fmt(G5.Tu * 1000, 1)} ms; K = 3,6; T_i ≈ ${fmt(G5.Ti * 1000, 1)} ms.`,
          verify: [[G5.Tu, (2 * PI * 0.01) / Math.sqrt(3), 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Bir öğrenci (τs + 1)³ + K = 0 denkleminin bütün katsayılarının K > 0 için pozitif olduğunu görüp “her pozitif K’de kararlı” diyor; deneyde K = 10’da salınım görüyor. Çelişkiyi açıkla.',
          solution: ['Katsayıların pozitifliği kararlılık için **gerekli** ama üçüncü dereceden itibaren **yeterli** değil.', 'Üçüncü derecede ek koşul a₂a₁ > a₃a₀: 3τ²·3τ > τ³(1 + K) → K < 8.', 'K = 10’da Routh tablosunun s¹ satırı negatif: iki işaret değişimi → iki kök sağ yarı düzlemde; büyüyen salınımı doyum sınırlar.', 'Beklenen: gerekli/yeterli ayrımı, ek koşul, işaret değişimi sayısı.'],
          answer: 'Pozitif katsayılar yalnız gereklidir; a₂a₁ > a₃a₀ koşulu K < 8 ister. K = 10’da iki sağ yarı düzlem kökü var.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Dersin devresinde K = 10 yapılınca çıkışta kırpılmış bir salınım ölçülüyor; frekansı hesaplanan ≈ 27,6 Hz’ten biraz farklı ve genliği bozucu genliğinden bağımsız. Bu ölçümleri yorumla.',
          solution: ['K > K_kr: bir kutup çifti sağ yarı düzlemde; küçük bir bozucu üstel olarak büyür.', 'Doğrusal kuram sınırsız büyüme öngörür; gerçekte op-amp çıkışı besleme sınırında (LM358 ≈ −9…+7,5 V) doyar. Genliği bozucu değil doyum belirler: bu bir **limit çevrimi**dir.', 'Doyum etkin çevrim kazancını düşürür (tanımlayıcı fonksiyon); salınım, etkin kazancın tam K_kr olduğu genlikte oturur. Kırpılmış dalga harmonik içerir ve faz ilişkileri değişir: frekans ω_kr’den biraz sapar.', 'Asimetrik doyum sınırları dalganın görev oranını da bozabilir.'],
          answer: 'Sağ yarı düzlem kutuplarıyla büyüyen salınımı doyum sınırlar (limit çevrimi); genlik doyumla, frekans ≈ ω_kr ama doğrusal olmama yüzünden biraz kaymış.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Dersin süreci (τ = 10 ms, üç gecikme) bir mikrodenetleyiciyle P kontrol edilecek. Döngünün eşdeğer gecikmesi T_d ≈ 1,5·T_s. K = 3 ile kazanç payının en az 2 (K_kr ≥ 6) kalması için örnekleme aralığı T_s en çok ne olabilir? Sonucu gerekçelendir; T_s = 1 ms seçilirse K_kr ne olur?',
          given: ['3·arctan(ωτ) + ω·T_d = π', 'K_kr = (1 + (ωτ)²)^(3/2)', 'T_d ≈ 1,5·T_s'],
          solution: [`K_kr = 6 → (ωτ)² = 6^(2/3) − 1 → ωτ ≈ ${fmt(H5.x, 4)}.`, `Faz koşulu: ω·T_d = π − 3·arctan(${fmt(H5.x, 4)}) ≈ ${fmt(PI - 3 * Math.atan(H5.x), 4)} rad.`, `T_d = ${fmt(PI - 3 * Math.atan(H5.x), 4)}·τ/(ωτ) ≈ ${fmt(H5.Td * 1000, 3)} ms → T_s ≤ T_d/1,5 ≈ ${fmt(H5.Ts * 1000, 3)} ms.`, `T_s = 1 ms için (T_d = 1,5 ms) denklemi sayısal çözünce ωτ ≈ ${fmt(H5.x0, 4)} ve K_kr ≈ ${fmt(H5.K0, 2)}: GM = K_kr/3 ≈ ${fmt(H5.K0 / 3, 2)} < 2.`, 'Gerekçe: gecikme genliği değiştirmez ama faz ekler; faz geçiş frekansı aşağı kayar, orada süreç kazancı daha büyüktür, K_kr düşer. Sürekli zaman sonucu (K_kr = 8) ayrık döngüde iyimserdir.', 'Sonuç: T_s zaman sabitinin ≈ 1/13’ünden küçük olmalı; pratikte pay bırakılarak 0,5 ms (2 kHz döngü) seçilir.'],
          answer: `T_s ≤ ≈ ${fmt(H5.Ts * 1000, 2)} ms (pratikte 0,5 ms); T_s = 1 ms’de K_kr ≈ ${fmt(H5.K0, 1)}.`,
          verify: [[H5.check, PI, 1e-9], [(1 + H5.x ** 2) ** 1.5, 6, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Kazanç payı ile faz payı arasındaki farkı açıkla. Ölü zaman ve örnekleme gecikmesi karşısında hangisi daha anlamlı bir güvenlik ölçüsüdür, neden?',
          solution: ['GM: faz −180° olduğu frekansta (ω₁₈₀) çevrim kazancının 1’e uzaklığı; kazanç kaç kat artarsa sınır gelir.', 'PM: |L| = 1 olduğu frekansta (ω_c) fazın −180°’ye uzaklığı; kaç derece ek gecikme sınırı getirir.', 'İkisi farklı frekanslarda okunur ve birbirinden bağımsız bozulabilir.', 'Ölü zaman, örnekleme ve süzgeçler genliği değiştirmez, faz ekler (−ωT_d): doğrudan PM’yi tüketir. Bu yüzden gecikmeli sistemlerde PM (ve ondan türeyen gecikme payı PM/ω_c) daha anlamlı ölçüdür. PM aynı zamanda aşımla ilişkilidir (PM ≈ 100·ζ derece kuralı).'],
          answer: 'GM kazanca, PM faza karşı pay; gecikmeler fazı bozduğu için PM daha anlamlıdır.',
        },
      ],
    },
  ],
};
