// src/qbank/q26.js — Seviye 26: Güç elektroniği (üniversite)
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; verify ikinci bir yoldan denetler.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const R2 = Math.SQRT2;
const PI = Math.PI;
const rad = (d) => (d * PI) / 180;
const deg = (r) => (r * 180) / PI;

// ------------------------------------------------------------------ 26.1 Kontrolsüz doğrultucular
const A1 = { vm: 230 * R2 };
A1.half = A1.vm / PI;
A1.full = (2 * A1.vm) / PI;
const B1 = { vm: 24 * R2, R: 220 };
B1.full = (2 * B1.vm) / PI;
B1.real = B1.full - 1.4;
B1.i = B1.real / B1.R;
const C1 = { vdc: 18.2, vrms: 20.2 };
C1.r = Math.sqrt((C1.vrms / C1.vdc) ** 2 - 1);
const D1 = { vrms: 12, R: 100 };
D1.vm = D1.vrms * R2;
D1.vdc = (2 * D1.vm) / PI;
D1.pdc = D1.vdc ** 2 / D1.R;
D1.ptot = D1.vrms ** 2 / D1.R;
D1.eta = D1.pdc / D1.ptot;
const E1 = { v: 12 };
E1.pivCT = 2 * E1.v * R2;
E1.pivBr = E1.v * R2;
const F1 = { vrms: 9, R: 47 };
F1.vm = F1.vrms * R2;
F1.ideal = F1.vm / PI;
F1.vdc = F1.ideal - 0.35;
F1.i = F1.vdc / F1.R;
const G1 = { vdc: 20 };
G1.ratio = PI / (2 * R2);
G1.vrms = G1.vdc * G1.ratio;
G1.pr = G1.ratio ** 2;
const H1 = { vout: 6, I: 1 };
H1.vBr = (H1.vout + 1.4) / ((2 * R2) / PI);
H1.vCT = (H1.vout + 0.7) / ((2 * R2) / PI);
H1.pivBr = H1.vBr * R2;
H1.pivCT = 2 * H1.vCT * R2;
H1.lossBr = 1.4 * H1.I;
H1.lossCT = 0.7 * H1.I;
const K1 = { vm: 24 * R2, R: 220 };
K1.vrms = K1.vm / 2;
K1.ptot = K1.vrms ** 2 / K1.R;
K1.vdc = K1.vm / PI;
K1.pdc = K1.vdc ** 2 / K1.R;
K1.ratio = K1.pdc / K1.ptot;
const RF_HALF = Math.sqrt(PI ** 2 / 4 - 1);
const RF_FULL = Math.sqrt(PI ** 2 / 8 - 1);

const msw = (t) => 2 * PI * 50 * (t / 1000);
const rectFig = plot({
  series: [
    { fn: (t) => Math.max(0, Math.sin(msw(t))), label: 'Yarım dalga', n: 240 },
    { fn: (t) => Math.abs(Math.sin(msw(t))), label: 'Tam dalga', dash: true, n: 240 },
  ],
  x0: 0,
  x1: 40,
  y0: 0,
  y1: 1.15,
  xlabel: 't (ms)',
  ylabel: 'v / V_m',
  hlines: [
    { y: 1 / PI, label: 'V_m/π' },
    { y: 2 / PI, label: '2V_m/π' },
  ],
});

// ------------------------------------------------------------------ 26.2 Kondansatör filtresi
const A2 = { I: 0.5, C: 2200e-6, fd: 100 };
A2.dv = A2.I / (A2.fd * A2.C);
const B2 = { v: 15 };
B2.vm = B2.v * R2;
B2.noLoad = B2.vm - 1.4;
B2.rating = 1.5 * B2.vm;
const C2 = { I: 1.5, dv: 1.5 };
C2.cBr = C2.I / (100 * C2.dv);
C2.cHalf = C2.I / (50 * C2.dv);
const D2 = { I: 0.3, C: 1000e-6, tc: 2e-3 };
D2.upper = D2.I / (100 * D2.C);
D2.corr = (D2.I * (0.01 - D2.tc)) / D2.C;
const E2 = { vp: 16, dv: 1.2 };
E2.vavg = E2.vp - E2.dv / 2;
E2.vmin = E2.vp - E2.dv;
E2.vac = E2.dv / (2 * Math.sqrt(3));
E2.r = E2.vac / E2.vavg;
const F2 = { I: 0.14, Td: 0.01, tc: 2.5e-3 };
F2.ipk = (PI / 2) * F2.I * (F2.Td / F2.tc);
const G2 = { vp: 15, dv: 1.5 };
G2.th = Math.acos(1 - G2.dv / G2.vp);
G2.tc = G2.th / (2 * PI * 50);
const H2 = { v: 12, I: 1, dvMax: 3, C: 4700e-6 };
H2.vm = H2.v * R2;
H2.vp = H2.vm - 1.4;
H2.cmin = H2.I / (100 * H2.dvMax);
H2.dv = H2.I / (100 * H2.C);
H2.vmin = H2.vp - H2.dv;
H2.rating = 1.5 * H2.vm;

// ------------------------------------------------------------------ 26.3 Tristör
const scrAvg = (vm, a) => (vm * (1 + Math.cos(rad(a)))) / (2 * PI);
const scrRmsF = (a) => Math.sqrt(1 - a / 180 + Math.sin(2 * rad(a)) / (2 * PI));
const scrRms = (vm, a) => (vm / 2) * scrRmsF(a);
const VM24 = 24 * R2;
const VM230 = 230 * R2;
const A3 = { a: 90 };
A3.v = scrAvg(VM230, 90);
const B3 = { a: 72, t: 3 };
B3.ta = (B3.a / 360) * 20;
B3.at = (B3.t / 20) * 360;
const C3 = { a: 120, R: 220 };
C3.avg = scrAvg(VM24, C3.a);
C3.rms = scrRms(VM24, C3.a);
C3.p = C3.rms ** 2 / C3.R;
const D3 = { off: 2 };
D3.a = 20 * (5.5 - D3.off);
D3.avg = scrAvg(VM24, D3.a);
const E3 = { P: 2000 };
E3.R = 230 ** 2 / E3.P;
E3.vrms = scrRms(VM230, 90);
E3.p = E3.vrms ** 2 / E3.R;
const F3 = { want: 4 };
F3.cos = (2 * PI * F3.want) / VM24 - 1;
F3.a = deg(Math.acos(F3.cos));
F3.off = 5.5 - F3.a / 20;
const G3 = { aMin: 30, aMax: 150 };
G3.offMin = 5.5 - G3.aMax / 20;
G3.offMax = 5.5 - G3.aMin / 20;
G3.vMax = scrAvg(VM24, G3.aMin);
G3.vMin = scrAvg(VM24, G3.aMax);
const H3 = { a: 45 };
H3.v = (VM230 * (1 + Math.cos(rad(H3.a)))) / PI;
const I3 = { R: 100e3 };
I3.ipk = VM24 / I3.R;

// ------------------------------------------------------------------ 26.4 Isıl tasarım
const A4 = { vg: 9, vo: 5, I: 0.5 };
A4.p = (A4.vg - A4.vo) * A4.I;
A4.eta = A4.vo / A4.vg;
const B4 = { p: 1.2, ta: 30 };
B4.tj = B4.ta + B4.p * 50;
const C4 = { p: 4, ta: 40 };
C4.sa = (125 - C4.ta) / C4.p - 5 - 1;
C4.tjCheck = C4.ta + C4.p * (5 + 1 + C4.sa);
const D4 = { vo: 9, R1: 240, R2s: 1500, iadj: 50e-6 };
D4.r2 = D4.R1 * (D4.vo / 1.25 - 1);
D4.v = 1.25 * (1 + D4.R2s / D4.R1) + D4.iadj * D4.R2s;
const E4 = { vo: 12, I: 0.5, C: 2200e-6, drop: 2 };
E4.dv = E4.I / (100 * E4.C);
E4.vrms = (E4.vo + E4.drop + 1.4 + E4.dv) / R2;
const F4 = { ta: 50 };
F4.pNo = (125 - F4.ta) / 50;
F4.pHs = (125 - F4.ta) / (5 + 1 + 10);
const G4 = { vin: 31.5, vo: 5, R: 25, R1: 240, R2: 720 };
G4.iL = G4.vo / G4.R;
G4.iDiv = G4.vo / (G4.R1 + G4.R2);
G4.pL = (G4.vin - G4.vo) * G4.iL;
G4.pTot = (G4.vin - G4.vo) * (G4.iL + G4.iDiv);
G4.extra = G4.pTot - G4.pL;
const H4 = { vg: 12, vo: 5, I: 1, ta: 40, etaBuck: 0.9 };
H4.pLin = (H4.vg - H4.vo) * H4.I;
H4.etaLin = H4.vo / H4.vg;
H4.sa = (125 - H4.ta) / H4.pLin - 5 - 1;
H4.pBuck = (H4.vo * H4.I) / H4.etaBuck - H4.vo * H4.I;

// ------------------------------------------------------------------ 26.5 Evirici
const A5 = { v: 24 };
A5.v1 = (4 * A5.v) / PI;
A5.v1rms = A5.v1 / R2;
const B5 = { v: 12 };
B5.v1 = (4 * B5.v) / PI;
B5.v3 = B5.v1 / 3;
B5.v5 = B5.v1 / 5;
B5.v7 = B5.v1 / 7;
const THD_V = Math.sqrt(1 - 8 / PI ** 2) / ((2 * R2) / PI);
const zRL = (n, R, L, f = 50) => Math.hypot(R, n * 2 * PI * f * L);
const C5 = { v: 12, R: 24.5, L: 0.1 };
C5.v1 = (4 * C5.v) / PI;
C5.z1 = zRL(1, C5.R, C5.L);
C5.z3 = zRL(3, C5.R, C5.L);
C5.i1 = C5.v1 / C5.z1;
C5.i3 = C5.v1 / 3 / C5.z3;
C5.ratio = C5.i3 / C5.i1;
const D5 = { v: 48, I: 15, rds: 0.008 };
D5.pc = 2 * D5.I ** 2 * D5.rds;
D5.pl = 0.9 * D5.v * D5.I;
const E5 = { v: 12, R: 24.5, L: 0.05 };
E5.tau = E5.L / E5.R;
E5.ipk = (E5.v / E5.R) * Math.tanh(0.02 / (4 * E5.tau));
E5.x = Math.exp(-0.01 / E5.tau);
E5.ipk2 = ((E5.v / E5.R) * (1 - E5.x)) / (1 + E5.x);
const thdI = (L, R = 24.5, v = 12) => {
  const i = (n) => (4 * v) / (n * PI) / zRL(n, R, L);
  let s = 0;
  for (let n = 3; n < 2000; n += 2) s += i(n) ** 2;
  return Math.sqrt(s) / i(1);
};
const F5 = { cands: [0.1, 0.15, 0.22, 0.33, 0.47] };
F5.thds = F5.cands.map((L) => thdI(L));
F5.k = F5.thds.findIndex((t) => t < 0.13);
F5.floor = Math.sqrt(PI ** 4 / 96 - 1);
F5.L = F5.cands[F5.k];
F5.thd = F5.thds[F5.k];
F5.tau = F5.L / 24.5;
const G5 = { v: 12, R: 10 };
G5.pt = G5.v ** 2 / G5.R;
G5.p1 = (0.9003163 * G5.v) ** 2 / G5.R;
G5.p1exact = ((4 * G5.v) / PI / R2) ** 2 / G5.R;

export default {
  level: 26,
  lessons: [
    // ================================================================ 26.1
    {
      id: 'l26-dogrultucu',
      intro: [
        { h: 'Doğrultucunun görevi' },
        { p: 'Şebeke gerilimi ortalaması sıfır olan bir sinüstür; elektronik devreler ise **doğru gerilim** ister. Diyot, anodu katoduna göre pozitifken ileten, tersinde tıkayan **kontrolsüz** bir anahtardır: ne zaman ileteceğine devre karar verir. **Yarım dalga** doğrultucuda yalnız pozitif alternans yüke ulaşır; **köprü** (tam dalga) doğrultucuda her an çapraz iki diyot iletir ve yük akımı iki alternansta da aynı yönde akar.' },
        { fig: rectFig, caption: 'Yarım ve tam dalga doğrultulmuş gerilim ve ortalamaları. Tam dalgada bir şebeke periyodunda iki tepe vardır: dalgalanma frekansı 2f.' },
        { h: 'Ortalama ve RMS' },
        { formula: 'Yarım dalga:  V_ort = V_m/π ≈ 0,318·V_m      V_rms = V_m/2\nTam dalga:   V_ort = 2V_m/π ≈ 0,637·V_m     V_rms = V_m/√2', where: 'V_m = √2·V_rms,kaynak: kaynağın tepe değeri (ideal diyot). Ortalama = alanın periyoda oranı; ∫₀^π sin θ dθ = 2 olduğundan bir tümseğin alanı 2V_m’dir.' },
        { formula: 'V_rms² = V_ort² + V_ac,rms²    ⇒    r = V_ac,rms / V_ort = √((V_rms/V_ort)² − 1)\nDoğrultma verimi:  η = (V_ort / V_rms)²', where: `r: dalgalanma faktörü. Yarım dalgada r = √(π²/4 − 1) ≈ ${fmt(RF_HALF)}, η = 4/π² ≈ %40,5; tam dalgada r = √(π²/8 − 1) ≈ ${fmt(RF_FULL, 3)}, η = 8/π² ≈ %81.` },
        { table: { head: ['Büyüklük', 'Yarım dalga', 'Köprü (tam dalga)', 'Orta uçlu (2 diyot)'], rows: [['V_ort (ideal)', 'V_m/π', '2V_m/π', '2V_m/π'], ['V_rms', 'V_m/2', 'V_m/√2', 'V_m/√2'], ['Dalgalanma frekansı', 'f', '2f', '2f'], ['Akım yolundaki diyot', '1 (bu tezgâhta 2)', '2', '1'], ['Diyot ters tepe gerilimi (PIV)', 'V_m', 'V_m', '2V_m (V_m: yarı sargı)']] } },
        { h: 'Gerçek diyot' },
        { p: 'İletimdeki silisyum diyot ≈ 0,7 V düşürür. Köprüde akım her an **seri iki diyottan** geçtiği için tam dalga ortalaması ≈ 2V_m/π − 2V_D olur. Tek diyotlu yarım dalgada diyot periyodun yarısında ilettiğinden ortalamadan kabaca V_D/2 eksilir. Düşük çıkış gerilimlerinde bu kayıp oransal olarak çok büyüktür.' },
        { box: 'mistake', text: 'DC voltmetrenin gösterdiğini “etkin değer” sanmak. DC kademe **ortalamayı**, true-RMS kademe **etkin değeri** gösterir; bir direncin ısınmasını RMS belirler. İdeal tam dalgada V_rms/V_ort = π/(2√2) ≈ 1,11 olduğundan, ortalaması 20 V olan çıkış dirence ≈ 22,2 V’luk DC kadar ısı verir.' },
        { box: 'tip', text: 'Arıza teşhisi: köprüdeki bir diyot açık devre olursa çıkış sıfırlanmaz, devre **yarım dalgaya** düşer. Belirti: ortalama yarıya iner, dalgalanma 100 Hz’ten 50 Hz’e düşer ve r ≈ 0,48’den ≈ 1,21’e çıkar.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: '230 V (RMS) şebekeye doğrudan bağlanan ideal bir yarım dalga ve bir tam dalga doğrultucunun ortalama çıkış gerilimleri kaçar volttur?',
          given: ['V_rms = 230 V', 'İdeal diyotlar'],
          hint: 'Önce tepe değeri bul; sonra V_m/π ve 2V_m/π.',
          solution: [`V_m = √2 · 230 ≈ ${fmt(A1.vm, 1)} V.`, `Yarım dalga: V_ort = V_m/π ≈ ${fmt(A1.vm, 1)} / 3,1416 ≈ ${fmt(A1.half, 1)} V.`, `Tam dalga: V_ort = 2V_m/π ≈ ${fmt(A1.full, 1)} V.`, 'Kısa yol: tam dalga ortalaması ≈ 0,9 · V_rms (2√2/π ≈ 0,9003); yarım dalga bunun yarısı, ≈ 0,45 · V_rms.'],
          answer: `Yarım dalga ≈ ${fmt(A1.half, 1)} V, tam dalga ≈ ${fmt(A1.full, 1)} V.`,
          verify: [[A1.full, 230 * 0.9003163, 0.001], [A1.half, 230 * 0.4501582, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Tam dalga doğrultulmuş gerilimin RMS değeri neden doğrultulmamış sinüsün RMS değeriyle aynıdır, ortalaması ise neden farklıdır? Açıkla.',
          solution: ['RMS, gerilimin **karesinin** ortalamasının kareköküdür. Tam dalga doğrultma v(t) yerine |v(t)| verir; |v|² = v² olduğundan karenin ortalaması, dolayısıyla RMS değişmez: V_m/√2.', 'Ortalama ise işarete duyarlıdır: sinüsün pozitif ve negatif alanları birbirini götürür (ortalama 0); doğrultulmuş dalgada iki alan da pozitif olduğu için ortalama 2V_m/π olur.', 'Değerlendirmede beklenen noktalar: RMS’in tanımı (karesel ortalama), işaretin karede kaybolması, ortalamanın alanların işaretli toplamı olması.'],
          answer: 'Kare işareti siler: |v|² = v² → RMS aynı (V_m/√2); ortalama ise 0’dan 2V_m/π’ye çıkar.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Dersin tezgâhındaki köprü (24 V, 50 Hz, 220 Ω) için ideal tam dalga ortalamasını, iki diyot düşümü (2 × 0,7 V) hesaba katılmış ortalamayı ve ortalama yük akımını bul.',
          given: ['V_rms = 24 V', 'R = 220 Ω', 'V_D ≈ 0,7 V'],
          solution: [`V_m = 24·√2 ≈ ${fmt(B1.vm)} V.`, `İdeal: 2V_m/π ≈ ${fmt(B1.full)} V.`, `Köprüde akım yolunda iki diyot vardır ve neredeyse bütün periyot boyunca iletirler: V_ort ≈ ${fmt(B1.full)} − 1,4 ≈ ${fmt(B1.real)} V.`, `I_ort = V_ort / R ≈ ${fmt(B1.real)} / 220 ≈ ${fmt(B1.i * 1000, 1)} mA.`],
          answer: `İdeal ≈ ${fmt(B1.full)} V; gerçek ≈ ${fmt(B1.real)} V; I_ort ≈ ${fmt(B1.i * 1000, 1)} mA.`,
          verify: [[B1.full, 24 * 0.9003163, 0.001], [B1.i, (24 * 0.9003163 - 1.4) / 220, 0.001]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Yarım dalga doğrultucunun ortalama ve RMS çıkışını integralle türet; buradan dalgalanma faktörünün r = √(π²/4 − 1) olduğunu göster.',
          hint: 'θ = ωt yaz; periyot 2π. sin²θ = (1 − cos 2θ)/2 özdeşliğini kullan.',
          solution: ['Ortalama: V_ort = (1/2π) ∫₀^π V_m sin θ dθ = (V_m/2π)·[−cos θ]₀^π = (V_m/2π)·2 = V_m/π.', 'RMS: V_rms² = (1/2π) ∫₀^π V_m² sin²θ dθ = (V_m²/2π)·∫₀^π (1 − cos 2θ)/2 dθ = (V_m²/2π)·(π/2) = V_m²/4 → V_rms = V_m/2.', 'Toplam RMS, DC ve AC bileşenlerin karesel toplamıdır: V_rms² = V_ort² + V_ac². Buradan V_ac = √(V_rms² − V_ort²).', `r = V_ac/V_ort = √((V_rms/V_ort)² − 1) = √((π/2)² − 1) = √(π²/4 − 1) ≈ ${fmt(RF_HALF, 3)}.`, 'Yorum: r > 1, yani dalgalanmanın RMS’i DC bileşenden büyüktür; filtresiz yarım dalga “DC” sayılamayacak kadar dalgalıdır.'],
          answer: `V_ort = V_m/π, V_rms = V_m/2, r = √(π²/4 − 1) ≈ ${fmt(RF_HALF, 3)}.`,
          verify: [[RF_HALF, 1.2114, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: `Bir köprü doğrultucunun (filtresiz, dirençli yük) çıkışında DC voltmetre ${fmt(C1.vdc, 1)} V, true-RMS voltmetre ${fmt(C1.vrms, 1)} V gösteriyor. Devre sağlam mı? Ölçümü yorumla.`,
          given: [`V_ort = ${fmt(C1.vdc, 1)} V`, `V_rms = ${fmt(C1.vrms, 1)} V`],
          solution: ['Dalgalanma faktörünü hesapla: r = √((V_rms/V_ort)² − 1).', `V_rms/V_ort = ${fmt(C1.vrms / C1.vdc, 3)} → r ≈ ${fmt(C1.r, 3)}.`, `Sağlam köprüde r ≈ ${fmt(RF_FULL, 3)}, yarım dalgada ≈ ${fmt(RF_HALF)} olmalıydı. Ölçüm tam dalgayla uyumlu.`, 'Ek denetim: oran ≈ 1,11 (π/2√2) ideal tam dalga oranına çok yakın. Osiloskopta dalgalanma frekansının 100 Hz olduğu görülmelidir.', 'Değerlendirmede beklenen: r’nin iki ölçümden hesaplanması, yarım/tam dalga referans değerleriyle karşılaştırma, frekansla doğrulama önerisi.'],
          answer: `r ≈ ${fmt(C1.r, 3)} ≈ 0,48: köprü sağlam, tam dalga çalışıyor.`,
          verify: [[C1.r, 0.4815, 0.002]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '12 V (RMS) trafo, ideal köprü ve 100 Ω yük. Yükteki DC gücü (V_ort²/R), toplam gücü (V_rms²/R) ve doğrultma verimini hesapla.',
          given: ['V_rms,kaynak = 12 V', 'R = 100 Ω', 'İdeal diyotlar'],
          solution: [`V_m = 12·√2 ≈ ${fmt(D1.vm)} V; V_ort = 2V_m/π ≈ ${fmt(D1.vdc)} V.`, `P_dc = V_ort²/R ≈ ${fmt(D1.pdc, 3)} W.`, `Tam dalgada V_rms = V_m/√2 = 12 V → P_toplam = 144/100 = ${fmt(D1.ptot, 2)} W.`, `η = P_dc/P_toplam ≈ ${fmt(D1.eta, 4)} = %${fmt(D1.eta * 100, 1)} (= 8/π²).`, 'Kalan %19 da dirençte ısıya dönüşür ama DC olarak değil, dalgalanma olarak: bir motor ya da elektronik devre için işe yaramaz.'],
          answer: `P_dc ≈ ${fmt(D1.pdc, 3)} W, P_toplam = ${fmt(D1.ptot, 2)} W, η ≈ %${fmt(D1.eta * 100, 1)}.`,
          verify: [[D1.eta, 8 / PI ** 2, 1e-6], [D1.pdc, 1.1673, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Aynı 12 V çıkışı iki yoldan elde etmek istiyorsun: (a) 12 V sekonderli trafo + köprü, (b) 2 × 12 V orta uçlu trafo + iki diyot. Her durumda diyotun dayanması gereken ters tepe gerilimi (PIV) kaç volttur?',
          given: ['Köprü: sekonder 12 V RMS', 'Orta uçlu: her yarı sargı 12 V RMS', 'Diyot düşümü ihmal'],
          solution: ['Köprüde tıkayan diyot, iletimdeki diyotla birlikte sargının uçlarına paraleldir: PIV ≈ V_m.', `(a) PIV ≈ 12·√2 ≈ ${fmt(E1.pivBr, 1)} V.`, 'Orta uçlu devrede tıkayan diyotun katodu çıkışta (≈ +V_m), anodu öteki yarı sargının ucundadır (≈ −V_m): toplam 2V_m görür.', `(b) PIV ≈ 2·12·√2 ≈ ${fmt(E1.pivCT, 1)} V.`, 'Güvenlik payıyla (≈ 2×) 1N400x ailesinden 100 V’luk (1N4002) bile ikisi için yeter; ama orta uçlu devrede diyot iki kat zorlanır.'],
          answer: `(a) ≈ ${fmt(E1.pivBr, 1)} V; (b) ≈ ${fmt(E1.pivCT, 1)} V.`,
          verify: [[E1.pivCT, 2 * E1.pivBr, 1e-9], [E1.pivBr, 16.97, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Köprü doğrultucudaki bir diyot açık devre olursa çıkış neden sıfıra düşmez? Ortalama gerilim, dalgalanma frekansı ve dalgalanma faktörü nasıl değişir?',
          solution: ['Köprüde her alternans ayrı bir çapraz diyot çifti kullanır (D1–D4 pozitif, D2–D3 negatif alternans). Bir diyot açılırsa yalnız onun bulunduğu çiftin yolu kesilir; öteki alternans yüke ulaşmaya devam eder.', 'Devre yarım dalgaya düşer: ideal ortalama 2V_m/π’den V_m/π’ye, yani yarıya iner (diyot düşümü yüzünden tam yarıdan biraz farklı).', 'Dalgalanma frekansı 2f = 100 Hz’ten f = 50 Hz’e düşer; osiloskopta her periyotta tek tümsek görülür.', `Dalgalanma faktörü ≈ ${fmt(RF_FULL, 2)}’den ≈ ${fmt(RF_HALF, 2)}’ye çıkar; ayrıca trafo çekirdeğinden tek yönlü (DC) akım çekilir ve trafo ısınır.`, 'Beklenen noktalar: iki bağımsız akım yolu, yarım dalgaya düşme, üç ölçülebilir belirti.'],
          answer: 'Devre yarım dalgaya düşer: V_ort ≈ yarıya iner, dalgalanma 100 Hz → 50 Hz, r ≈ 0,48 → ≈ 1,21.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Tek diyotlu bir yarım dalga doğrultucu 9 V (RMS) trafoyla 47 Ω’luk bir yükü besliyor. Diyot düşümünü ortalamadan V_D/2 kadar eksilten yaklaşımla ortalama gerilimi ve ortalama akımı bul.',
          given: ['V_rms = 9 V', 'V_D ≈ 0,7 V', 'R = 47 Ω'],
          hint: 'Diyot periyodun yaklaşık yarısında ilettiği için düşümün ortalamaya katkısı ≈ V_D/2’dir.',
          solution: [`V_m = 9·√2 ≈ ${fmt(F1.vm)} V.`, `İdeal: V_m/π ≈ ${fmt(F1.ideal)} V.`, `Diyot düşümüyle: V_ort ≈ ${fmt(F1.ideal)} − 0,35 ≈ ${fmt(F1.vdc)} V.`, `I_ort = V_ort/R ≈ ${fmt(F1.i * 1000, 1)} mA.`, 'PIV = V_m ≈ 12,7 V: herhangi bir 1N400x yeter.'],
          answer: `V_ort ≈ ${fmt(F1.vdc)} V, I_ort ≈ ${fmt(F1.i * 1000, 1)} mA.`,
          verify: [[F1.ideal, 9 * 0.4501582, 0.001], [F1.i, 0.0788, 0.005]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Filtresiz bir köprü doğrultucuya bağlı ısıtıcı direnç için DC voltmetre 20 V gösteriyor. Bir öğrenci ısıtıcı gücünü 20²/R ile hesaplıyor. Bu hesabı yorumla: gerçek güç kaç kat büyüktür?',
          given: ['V_ort = 20 V (ideal tam dalga)'],
          solution: ['Bir direncin gücünü belirleyen etkin (RMS) değerdir: P = V_rms²/R. DC kademe ise ortalamayı gösterir.', `İdeal tam dalgada V_rms/V_ort = (V_m/√2)/(2V_m/π) = π/(2√2) ≈ ${fmt(G1.ratio, 4)}.`, `V_rms ≈ 20 · ${fmt(G1.ratio, 4)} ≈ ${fmt(G1.vrms)} V.`, `Güç oranı (V_rms/V_ort)² = π²/8 ≈ ${fmt(G1.pr, 3)}: öğrencinin hesabı gücü ≈ %${fmt((1 - 1 / G1.pr) * 100, 0)} eksik bulur.`, 'Beklenen noktalar: ortalama ile RMS ayrımı, oranın formülle bulunması, true-RMS ölçümün önerilmesi.'],
          answer: `Gerçek güç ≈ ${fmt(G1.pr, 3)} kat (V_rms ≈ ${fmt(G1.vrms, 1)} V).`,
          verify: [[G1.pr, PI ** 2 / 8, 1e-9], [G1.vrms, 22.21, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '1 A çeken bir yük için filtresiz ortalaması 6 V olan bir doğrultucu tasarla. Köprü ile orta uçlu trafoyu trafo gerilimi, diyot PIV’si ve diyot kaybı açısından karşılaştır; hangisini seçeceğini gerekçelendir.',
          given: ['V_ort = 6 V, I = 1 A', 'V_D ≈ 0,7 V', 'Tam dalga ortalaması ≈ 0,9·V_rms'],
          solution: [`Köprü: 0,9·V_rms − 1,4 = 6 → V_rms ≈ ${fmt(H1.vBr)} V; PIV ≈ V_m ≈ ${fmt(H1.pivBr, 1)} V; diyot kaybı ≈ 2·0,7·1 = ${fmt(H1.lossBr, 1)} W.`, `Orta uçlu: 0,9·V_rms − 0,7 = 6 → her yarı sargı ≈ ${fmt(H1.vCT)} V; PIV ≈ 2V_m ≈ ${fmt(H1.pivCT, 1)} V; diyot kaybı ≈ ${fmt(H1.lossCT, 1)} W.`, `Yük gücü ≈ 6 W: köprüde diyotlar bunun ≈ %${fmt((H1.lossBr / 6) * 100, 0)}’ünü, orta uçluda ≈ %${fmt((H1.lossCT / 6) * 100, 0)}’ini harcar.`, 'Karar: düşük gerilim–yüksek akımda orta uçlu devre (ya da Schottky diyotlu köprü) daha verimlidir; bedeli daha büyük ve pahalı trafo (iki sargı, her biri periyodun yarısında çalışır) ve iki kat PIV’dir. Küçük güçte ve maliyet önemliyse köprü + Schottky iyi bir orta yoldur.', 'Değerlendirmede beklenen: iki seçenek için sayılar, verim karşılaştırması, trafo maliyeti ve PIV ödünleşiminin açıkça yazılması.'],
          answer: `Köprü: ${fmt(H1.vBr, 1)} V trafo, ${fmt(H1.lossBr, 1)} W kayıp; orta uçlu: 2 × ${fmt(H1.vCT, 1)} V, ${fmt(H1.lossCT, 1)} W kayıp → düşük gerilimde orta uçlu (ya da Schottky) seçilir.`,
          verify: [[H1.vBr, 8.22, 0.002], [H1.pivCT, 2 * R2 * (6.7 / 0.9003163), 0.001]],
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'Tam dalga doğrultulmuş gerilim için V_rms² = V_ort² + V_ac,rms² bağıntısını kullanarak dalgalanma faktörünün √(π²/8 − 1) olduğunu göster ve neden bu bağıntının geçerli olduğunu (DC ile AC bileşenin dikliği) açıkla.',
          solution: ['Herhangi bir periyodik v(t) = V_ort + v_ac(t) yazılabilir; v_ac’nin ortalaması sıfırdır.', 'v² = V_ort² + 2V_ort·v_ac + v_ac². Ortalama alınca ortadaki terim 2V_ort·ort(v_ac) = 0 olur: V_rms² = V_ort² + V_ac,rms² (DC ile AC bileşen “dik”tir).', 'Tam dalgada V_rms = V_m/√2, V_ort = 2V_m/π → (V_rms/V_ort)² = (π/(2√2))² = π²/8.', `r = √(π²/8 − 1) ≈ ${fmt(RF_FULL, 4)}.`, 'Yorum: dalgalanmanın RMS’i DC’nin ≈ %48’i; filtre olmadan elektronik devre beslemek için hâlâ çok büyük (26.2).'],
          answer: `r = √(π²/8 − 1) ≈ ${fmt(RF_FULL, 3)}.`,
          verify: [[RF_FULL, 0.4834, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dersin tezgâhı yarım dalga konumunda (24 V, 220 Ω, ideal diyot varsay). Dirence giden toplam güç ile DC güç kaçar watttır? Gücün yüzde kaçı “DC” olarak teslim ediliyor?',
          given: ['V_m = 24·√2', 'R = 220 Ω', 'Yarım dalga'],
          solution: [`V_rms = V_m/2 ≈ ${fmt(K1.vrms)} V → P_toplam = V_rms²/R ≈ ${fmt(K1.ptot, 3)} W.`, `V_ort = V_m/π ≈ ${fmt(K1.vdc)} V → P_dc = V_ort²/R ≈ ${fmt(K1.pdc, 3)} W.`, `Oran ≈ ${fmt(K1.ratio, 4)} = 4/π² ≈ %${fmt(K1.ratio * 100, 1)}.`, 'Tam dalgada bu oran %81’dir; yarım dalga güç devrelerinde bu yüzden (ve trafo çekirdeğini DC ile doyurduğu için) yalnız küçük akımlarda kullanılır.'],
          answer: `P_toplam ≈ ${fmt(K1.ptot, 2)} W, P_dc ≈ ${fmt(K1.pdc, 2)} W, oran ≈ %${fmt(K1.ratio * 100, 1)}.`,
          verify: [[K1.ratio, 4 / PI ** 2, 1e-9], [K1.ptot, 1.309, 0.001]],
        },
      ],
    },

    // ================================================================ 26.2
    {
      id: 'l26-filtre',
      intro: [
        { h: 'Tepe doğrultucu' },
        { p: 'Köprünün çıkışına paralel bir **elektrolitik kondansatör** konduğunda kondansatör doğrultulmuş gerilimin tepesine dolar. Kaynak tepeyi geçip düşmeye başlayınca diyotlar **ters kutuplanır** ve kesime gider; bir sonraki tepeye kadar yükü yalnız kondansatör besler. Çıkış, tepe değerin biraz altında testere dişine benzer bir dalgalanma yapar.' },
        { h: 'Dalgalanmanın türetilmesi' },
        { steps: ['Diyotlar kesimdeyken: i_C = C·dv/dt = −I_yük.', 'Yük akımı yaklaşık sabitse gerilim doğrusal düşer: ΔV = I_yük·t_boşalma/C (aslında ΔQ = C·ΔV).', 'İletim süresi çok kısaysa t_boşalma ≈ T_d = 1/f_d (köprüde f_d = 2f = 100 Hz, yarım dalgada 50 Hz).', 'İletim süresi t_c hesaba katılırsa boşalma T_d − t_c sürer: daha gerçekçi ve daha küçük ΔV.'] },
        { formula: 'ΔV ≈ I_yük / (f_d·C)   (üst sınır)\nΔV ≈ I_yük·(T_d − t_c) / C   (iletim süresi düşülmüş)\nV_ort ≈ V_tepe − ΔV/2        r ≈ ΔV / (2√3·V_ort)', where: 'f_d: dalgalanma frekansı; T_d = 1/f_d. Testere dişinin RMS’i tepe-tepe değerinin 1/(2√3)’üdür. Köprüde V_tepe ≈ V_m − 2V_D.' },
        { h: 'Diyot akımı darbelidir' },
        { p: 'Bir yarı periyotta yükün çektiği Q = I_yük·T_d yük, kısa iletim aralığında geri konmalıdır. Darbe yaklaşık yarım sinüs biçimliyse Q ≈ (2/π)·I_tepe·t_c, yani **I_tepe ≈ (π/2)·I_yük·T_d/t_c**. Diyot akımının **ortalaması** her zaman yük akımına eşittir, **tepesi** bunun birkaç katıdır. İletim aralığı ideal kaynakta cos θ_c ≈ 1 − ΔV/V_tepe ile tahmin edilir.' },
        { table: { head: ['Seçim kuralı', 'Neden?'], rows: [['C ≥ I_maks / (f_d·ΔV_izin)', 'Dalgalanma en büyük yük akımında en büyüktür'], ['V_anma ≥ 1,5·V_m', 'Yüksüzken kondansatör tepeye dolar; şebeke dalgalanmasına pay'], ['Dalgalanma akımı (ripple current) sınırı', 'Darbeli akım ESR’de ısı üretir, ömrü kısaltır'], ['Diyot ve trafo RMS akıma göre', 'Sivri darbelerin RMS’i ortalamadan çok büyüktür']] } },
        { box: 'mistake', text: 'Yarım dalga devrede tam dalga bağıntısını kullanmak: f_d yarım dalgada 50 Hz’tir. Yanlış frekansla seçilen kondansatör gerekenin yarısı olur ve dalgalanma iki katına çıkar. Bir başka sık hata, dayanma gerilimini RMS’e göre seçmektir: 12 V trafoda yüksüz çıkış ≈ 17 V’a dolar.' },
        { box: 'note', text: 'Kapasiteyi büyütmek dalgalanmayı azaltır ama iletim aralığını daraltır: diyot tepe akımı, trafonun RMS akımı ve açılıştaki ilk dolma (inrush) akımı büyür. Son birkaç yüz mV’luk dalgalanma genellikle arkadaki regülatöre bırakılır (26.4).' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: 'Köprü doğrultucu, 50 Hz şebeke, yük akımı 0,5 A ve filtre kondansatörü 2200 µF. Basit (üst sınır) bağıntıyla tepe-tepe dalgalanma kaç volttur?',
          given: ['I = 0,5 A', 'C = 2200 µF', 'f_d = 100 Hz'],
          solution: ['Köprüde dalgalanma frekansı f_d = 2·50 = 100 Hz.', `ΔV ≈ I/(f_d·C) = 0,5 / (100 · 2200·10⁻⁶) ≈ ${fmt(A2.dv)} V.`, 'Bu, kondansatörün bütün 10 ms boyunca boşaldığını varsayan güvenli taraftaki tahmindir.'],
          answer: `ΔV ≈ ${fmt(A2.dv)} V (üst sınır).`,
          verify: [[A2.dv, (0.5 * 0.01) / 2200e-6, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Kondansatörlü doğrultucuda kondansatör gerilimi neden kaynakla birlikte sıfıra inmez de tepe değere yakın kalır? Diyotlar periyodun hangi kısmında iletir?',
          solution: ['Kaynak gerilimi kondansatör geriliminin (artı diyot düşümlerinin) altına düşünce diyotlar ters kutuplanır ve kondansatörü kaynaktan ayırır.', 'Kondansatör yalnız yük üzerinden yavaşça boşalır; bir sonraki tümsek kondansatör gerilimini aşınca diyotlar yeniden iletir ve kondansatörü tepeye kadar doldurur.', 'Bu yüzden diyotlar yalnız her tümseğin tepesinden hemen önceki kısa aralıkta (iletim aralığı t_c) iletir; kalan sürede kesimdedir.'],
          answer: 'Diyotlar ters kutuplanıp kondansatörü ayırır; yalnız tepe öncesindeki kısa iletim aralığında iletirler.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '15 V (RMS) sekonderli köprü doğrultucunun yüksüz çıkış gerilimi yaklaşık kaçtır ve filtre kondansatörünün dayanma gerilimi en az kaç volt seçilmelidir (1,5·V_m kuralı)?',
          given: ['V_rms = 15 V', '2V_D ≈ 1,4 V'],
          solution: [`V_m = 15·√2 ≈ ${fmt(B2.vm)} V.`, `Yüksüzken kondansatör tepeye dolar: V ≈ V_m − 2V_D ≈ ${fmt(B2.noLoad)} V.`, `Dayanma gerilimi ≥ 1,5·V_m ≈ ${fmt(B2.rating, 1)} V → standart değer 35 V.`],
          answer: `Yüksüz ≈ ${fmt(B2.noLoad, 1)} V; kondansatör en az ≈ ${fmt(B2.rating, 1)} V → 35 V seç.`,
          verify: [[B2.noLoad, 15 * 1.4142136 - 1.4, 1e-6], [B2.rating, 31.82, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '1,5 A çeken bir yük için dalgalanmanın en çok 1,5 V tepe-tepe olması isteniyor. Köprü doğrultucuda ve yarım dalga doğrultucuda gereken en küçük kapasite nedir?',
          given: ['I = 1,5 A', 'ΔV ≤ 1,5 V', '50 Hz şebeke'],
          solution: ['C ≥ I/(f_d·ΔV).', `Köprü (f_d = 100 Hz): C ≥ 1,5/(100·1,5) = ${fmt(C2.cBr * 1e6, 0)} µF.`, `Yarım dalga (f_d = 50 Hz): C ≥ 1,5/(50·1,5) = ${fmt(C2.cHalf * 1e6, 0)} µF.`, 'Elektrolitiğin toleransı (±%20) için bir üst standart değere çıkılır: köprüde 12 000–15 000 µF.'],
          answer: `Köprü: ≥ ${fmt(C2.cBr * 1e6, 0)} µF; yarım dalga: ≥ ${fmt(C2.cHalf * 1e6, 0)} µF.`,
          verify: [[C2.cHalf, 2 * C2.cBr, 1e-9], [C2.cBr, 0.01, 1e-9]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'ΔV ≈ I_yük/(f_d·C) bağıntısını kondansatörün yük dengesinden türet. Hangi varsayımlar yapılır ve bağıntı neden gerçek dalgalanmadan büyük çıkar?',
          solution: ['Diyotlar kesimdeyken kondansatör yükün tek kaynağıdır: C·dv/dt = −I_yük.', 'Varsayım 1: dalgalanma küçük olduğundan yük akımı yaklaşık sabit → v doğrusal düşer, ΔV = I_yük·t_b/C (ΔQ = I·t_b = C·ΔV).', 'Varsayım 2: iletim aralığı ihmal edilir → t_b ≈ T_d = 1/f_d. Böylece ΔV ≈ I_yük/(f_d·C).', 'Gerçekte iletim aralığında (t_c) yükü kaynak besler; kondansatör yalnız T_d − t_c kadar boşalır. Bu yüzden bağıntı **üst sınırdır** (güvenli taraf).', 'Değerlendirmede beklenen: i_C = C·dv/dt, sabit akım varsayımı, t_b ≈ T_d varsayımı ve üst sınır yorumunun yazılması.'],
          answer: 'C·ΔV = I·t_b ve t_b ≈ 1/f_d ⇒ ΔV ≈ I/(f_d·C); iletim süresi ihmal edildiği için üst sınırdır.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Köprü doğrultucu, I = 0,3 A, C = 1000 µF. Osiloskopta diyot akım darbesinin ≈ 2 ms sürdüğü görülüyor. Dalgalanmayı hem üst sınır bağıntısıyla hem iletim süresi düşülmüş bağıntıyla hesapla.',
          given: ['I = 0,3 A', 'C = 1000 µF', 'T_d = 10 ms', 't_c ≈ 2 ms'],
          solution: [`Üst sınır: ΔV ≈ 0,3/(100·0,001) = ${fmt(D2.upper, 2)} V.`, `Düzeltilmiş: ΔV ≈ I·(T_d − t_c)/C = 0,3·8 ms / 1000 µF = ${fmt(D2.corr, 2)} V.`, `Fark %${fmt((1 - D2.corr / D2.upper) * 100, 0)}: ölçüm genellikle düzeltilmiş değere daha yakındır.`],
          answer: `Üst sınır ${fmt(D2.upper, 1)} V; düzeltilmiş ≈ ${fmt(D2.corr, 1)} V.`,
          verify: [[D2.corr, 2.4, 1e-9], [D2.upper, 3, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Kondansatörlü bir köprünün çıkışı 16 V tepe değere sahip ve 1,2 V tepe-tepe testere dişi dalgalanma gösteriyor. Ortalama gerilimi, en küçük değeri ve dalgalanma faktörünü bul.',
          given: ['V_tepe = 16 V', 'ΔV = 1,2 V (testere dişi)'],
          solution: [`V_ort ≈ V_tepe − ΔV/2 = ${fmt(E2.vavg, 1)} V; V_min = V_tepe − ΔV = ${fmt(E2.vmin, 1)} V.`, `Testere dişinin RMS’i: ΔV/(2√3) ≈ ${fmt(E2.vac, 3)} V.`, `r = V_ac/V_ort ≈ ${fmt(E2.vac, 3)} / ${fmt(E2.vavg, 1)} ≈ ${fmt(E2.r, 4)} (≈ %${fmt(E2.r * 100, 2)}).`, `Filtresiz köprüde r ≈ ${fmt(RF_FULL, 3)}: kondansatör oranı ≈ ${fmt(RF_FULL / E2.r, 0)} kat azaltmış.`],
          answer: `V_ort ≈ ${fmt(E2.vavg, 1)} V, V_min = ${fmt(E2.vmin, 1)} V, r ≈ %${fmt(E2.r * 100, 2)}.`,
          verify: [[E2.r, 0.6 / Math.sqrt(3) / 15.4, 1e-9], [E2.vmin, 14.8, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dersin devresinde (I ≈ 0,14 A, T_d = 10 ms) diyot akım darbesinin süresi t_c ≈ 2,5 ms. Darbeyi yarım sinüs kabul ederek köprü akımının tepe değerini tahmin et.',
          given: ['I_yük = 0,14 A', 'T_d = 10 ms', 't_c = 2,5 ms'],
          hint: 'Bir yarı periyotta geri konan yük Q = I·T_d; yarım sinüs darbenin taşıdığı yük (2/π)·I_tepe·t_c.',
          solution: [`Geri konacak yük: Q = 0,14 · 0,01 = ${fmt(F2.I * F2.Td * 1000, 2)} mC.`, 'Yarım sinüs darbe: Q = (2/π)·I_tepe·t_c.', `I_tepe = (π/2)·I·T_d/t_c = 1,571 · 0,14 · 4 ≈ ${fmt(F2.ipk, 2)} A.`, 'Ortalama yük akımının ≈ 6 katı. Dersin ölçümü ≈ 0,8 A: kaynak direnci darbeyi biraz genişletip tepesini düşürür.'],
          answer: `I_tepe ≈ ${fmt(F2.ipk, 2)} A (≈ ${fmt(F2.ipk / F2.I, 1)} × I_yük).`,
          verify: [[F2.ipk, (F2.I * F2.Td * PI) / (2 * F2.tc), 1e-9], [F2.ipk, 0.8796, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'İdeal kaynakla beslenen kondansatörlü bir köprüde V_tepe = 15 V, ΔV = 1,5 V. İletim açısını (cos θ_c ≈ 1 − ΔV/V_tepe) ve buna karşılık gelen iletim süresini 50 Hz şebekede hesapla.',
          given: ['V_tepe = 15 V', 'ΔV = 1,5 V', 'f = 50 Hz'],
          solution: [`cos θ_c ≈ 1 − 1,5/15 = 0,9 → θ_c ≈ ${fmt(deg(G2.th), 1)}° (${fmt(G2.th, 3)} rad).`, 'θ_c, tümseğin tepesinden geriye doğru ölçülen iletim açısıdır; zamana çevirmek için ω = 2π·50 ile böl.', `t_c = θ_c/ω ≈ ${fmt(G2.th, 3)} / 314,16 ≈ ${fmt(G2.tc * 1000, 2)} ms.`, 'Yarı periyodun (10 ms) yalnız ≈ %14’ü: dalgalanma küçüldükçe iletim aralığı daralır, darbe sivrilir.'],
          answer: `θ_c ≈ ${fmt(deg(G2.th), 1)}°, t_c ≈ ${fmt(G2.tc * 1000, 2)} ms.`,
          verify: [[deg(G2.th), 25.84, 0.001], [G2.tc, (25.842 / 360) * 0.02, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Aynı filtrede yük akımı iki katına çıkarılıyor. Dalgalanma, çıkışın ortalaması ve diyot tepe akımı nasıl değişir? Kondansatör hangi yük durumuna göre seçilmelidir?',
          solution: ['ΔV ≈ I·t/C: kondansatör aynı sürede iki kat yük kaybeder, dalgalanma ≈ iki katına çıkar.', 'Ortalama ≈ V_tepe − ΔV/2 olduğu için ortalama düşer; ayrıca kaynak ve diyot dirençlerindeki düşüm de artar.', 'Daha derin vadi, iletim aralığını genişletir; ama geri konacak yük de iki katıdır: tepe akım artar.', 'Sonuç: filtre kondansatörü **en büyük** yük akımına göre seçilir; arkadaki regülatörün vadi koşulu da bu en kötü durumda denetlenir.'],
          answer: 'ΔV ≈ 2 katına çıkar, ortalama düşer, tepe akım artar; C en büyük yük akımına göre seçilir.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci 470 µF’lık filtrede dalgalanmayı I/(f_d·C) ile ≈ 3,0 V hesaplamış, osiloskopta ise ≈ 2,1 V ölçmüş; ölçülen dalganın her tepesinde küçük bir dik sıçrama da görüyor. Bu iki gözlemi yorumla.',
          solution: ['Hesap üst sınırdır: kondansatörün bütün yarı periyot boyunca boşaldığını varsayar. Gerçekte iletim aralığında (birkaç ms) yükü kaynak besler; boşalma süresi T_d − t_c’dir. %25–35 daha küçük ölçüm beklenen bir sonuçtur.', 'Tepelerdeki dik sıçrama kondansatörün **eşdeğer seri direncinden (ESR)** gelir: darbe akımı I_tepe·ESR kadar ani bir gerilim düşümü/yükselmesi üretir. 1 A darbe ve 0,1 Ω ESR ≈ 0,1 V sıçrama demektir.', 'ESR aynı zamanda dalgalanma akımıyla kondansatörü ısıtır; veri sayfasındaki ripple current sınırı aşılırsa ömür hızla kısalır.', 'Beklenen noktalar: üst sınır yorumu, iletim süresi, ESR ve ısınma.'],
          answer: 'Fark iletim süresinden (hesap üst sınır), sıçrama ESR’den kaynaklanır.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '12 V (RMS) trafo ve köprüden beslenen, 1 A çeken bir doğrusal regülatör girişi için filtre kondansatörünü tasarla: dalgalanma ≤ 3 V olsun; kapasite ve dayanma gerilimini standart değerlere yuvarla, regülatörün göreceği en düşük gerilimi hesapla.',
          given: ['V_rms = 12 V', 'I = 1 A', 'ΔV ≤ 3 V', '2V_D ≈ 1,4 V'],
          solution: [`C ≥ I/(f_d·ΔV) = 1/(100·3) ≈ ${fmt(H2.cmin * 1e6, 0)} µF → tolerans payıyla standart 4700 µF.`, `4700 µF ile ΔV ≈ 1/(100·0,0047) ≈ ${fmt(H2.dv, 2)} V (üst sınır).`, `V_tepe ≈ 12·√2 − 1,4 ≈ ${fmt(H2.vp, 2)} V → V_min ≈ ${fmt(H2.vmin, 2)} V. Örneğin 5 V çıkışlı bir regülatör (düşüm ≈ 2 V) için 7 V yeterlidir: geniş pay.`, `Dayanma gerilimi ≥ 1,5·V_m ≈ ${fmt(H2.rating, 1)} V → 35 V.`, 'Ek kontroller: diyot köprüsü ≥ 3 A (darbeli akım), kondansatörün ripple current sınırı ≥ ≈ 2 A RMS, açılış akımı için sigorta seçimi.'],
          answer: `4700 µF / 35 V; ΔV ≈ ${fmt(H2.dv, 1)} V, V_min ≈ ${fmt(H2.vmin, 1)} V.`,
          verify: [[H2.vmin, 12 * 1.4142136 - 1.4 - 1 / 0.47, 1e-6], [H2.cmin, 1 / 300, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Filtre kondansatörünü on kat büyütmek dalgalanmayı on kat azaltır. Bu iyileşmenin trafo, diyotlar ve kondansatörün kendisi için bedeli nedir? Açıkla.',
          solution: ['Dalgalanma azalınca vadi tepeye yaklaşır; diyotların iletebildiği aralık (t_c) daralır.', 'Aynı yük daha kısa sürede verilmek zorunda olduğundan diyot ve trafo akımı daha sivri olur: tepe ve RMS akım büyür, trafo sargısı ve diyotlar daha çok ısınır.', 'Açılışta boş kondansatör kısa devre gibi davranır: ilk dolma (inrush) akımı büyür, sigorta ve diyot seçimi zorlaşır.', 'Kondansatörün ESR’sinden geçen RMS akım artar: ısınma ve ömür kısalması. Ayrıca daha büyük, pahalı bir parça gerekir.', 'Beklenen noktalar: iletim aralığının daralması, RMS akım artışı, inrush, ESR ısınması.'],
          answer: 'Dalgalanma azalır ama iletim aralığı daralır: tepe/RMS akım, inrush ve ESR ısınması artar.',
        },
      ],
    },

    // ================================================================ 26.3
    {
      id: 'l26-scr',
      intro: [
        { h: 'Tristör (SCR)' },
        { p: 'Tristör dört katmanlı (PNPN) bir elemandır. Anot katoda göre pozitifken bile **kapıya akım verilmeden iletmez**. Kapı akımı I_GT’yi aşınca iletime geçer ve **kilitlenir**: kapı sinyali kesilse de anot akımı **tutma akımı** I_H’nin altına inene kadar iletir. AC’de akım her yarı periyodun sonunda sıfıra indiği için tristör kendiliğinden söner (**doğal komütasyon**). Kilitlenme, iç PNP–NPN çiftinin pozitif geri beslemesidir: kazançlar toplamı α₁ + α₂ → 1.' },
        { h: 'Faz kontrolü' },
        { p: 'Kapı darbesi pozitif alternansın sıfır geçişinden **α** (tetikleme açısı) kadar geciktirilirse yük sinüsün yalnız α…180° dilimini görür. 50 Hz’te 1 ms gecikme 18°’dir: t_α = (α/360°)·20 ms.' },
        { formula: 'V_ort = (1/2π) ∫_α^π V_m sin θ dθ = V_m·(1 + cos α) / 2π\nV_rms = (V_m/2)·√(1 − α/π + sin 2α / 2π)', where: 'Yarım dalga, dirençli yük. α = 0 → kontrolsüz doğrultucu (V_m/π); α = 180° → 0. Tam dalga kontrollü doğrultucuda (tam ya da yarı kontrollü köprü, dirençli yük) ortalama iki katıdır: V_m(1 + cos α)/π. İki yönlü AC kıyıcıda (triyak/ters paralel tristör) ortalama sıfırdır, V_rms ise √2 katıdır. Güç P = V_rms²/R.' },
        { table: { head: ['α', 'V_ort / (V_m/π)', 'P / P(α = 0)'], rows: [0, 45, 90, 120, 150].map((a) => [`${a}°`, fmt((1 + Math.cos(rad(a))) / 2, 3), fmt(scrRmsF(a) ** 2, 3)]) } },
        { h: 'Rampa–eşik tetikleme' },
        { p: 'Tetikleme devresi şebekeyle eşzamanlı bir **rampa** üretir ve onu bir kontrol gerilimiyle karşılaştırır; rampa eşiği geçtiği an kapı darbesi verilir. Dersin tezgâhında rampa 100 Hz testere dişidir (±4,5 V + DC kayma), tristör rampa ≈ 1,0 V’u geçince tetiklenir: **α ≈ 20°·(5,5 V − V_kayma)**. Rampanın 100 Hz olması her yarı periyotta baştan başlaması içindir.' },
        { box: 'mistake', text: 'Endüktif yükte (motor, bobin) akım gerilimden sonra sıfırlanır; tristör negatif alternansın içine kadar iletir ve ortalama düşer. Çözüm yüke ters paralel **serbest geçiş diyotu**dur. Ayrıca kapı darbesi, anot akımı mandallama akımını (I_L) aşana kadar sürmelidir.' },
        { box: 'note', text: 'Faz kontrolü neredeyse kayıpsızdır (tristör ya tam açık ya kapalı), ama dik açılma kenarı şebekeye harmonik akım ve elektromanyetik gürültü basar. Dimmerlerde bu yüzden küçük bir LC süzgeç ve dv/dt tetiklenmesine karşı RC snubber bulunur.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir tristörü iletime geçirmek için hangi iki koşul birlikte gerekir? İletimdeki tristör nasıl söner, kapı akımını kesmek neden yetmez?',
          solution: ['Açma koşulları: (1) anot katoda göre pozitif olmalı (ileri kutuplama), (2) kapıya en az I_GT kadar akım verilmeli (ve anot akımı mandallama akımını aşana kadar sürmeli).', 'İletime geçen tristör kilitlenir: iç PNP–NPN çiftinin pozitif geri beslemesi kapıya gerek bırakmaz; kapı akımı kesilse de iletim sürer.', 'Sönme ancak anot akımı tutma akımı I_H’nin altına indiğinde olur. AC devrede bu her yarı periyodun sonunda kendiliğinden gerçekleşir (doğal komütasyon).'],
          answer: 'İleri kutuplama + kapı akımı ile açılır; anot akımı I_H altına inince söner, kapı yalnız açar.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '230 V (RMS) şebekede yarım dalga tristör devresi dirençli yükü α = 90° ile sürüyor. Yükteki ideal ortalama gerilim kaç volttur?',
          given: ['V_m = 230·√2', 'α = 90°'],
          solution: [`V_m ≈ ${fmt(VM230, 1)} V.`, `V_ort = V_m(1 + cos 90°)/2π = V_m/2π ≈ ${fmt(A3.v, 1)} V.`, 'Kontrolsüz yarım dalganın (V_m/π) tam yarısıdır.'],
          answer: `V_ort ≈ ${fmt(A3.v, 1)} V.`,
          verify: [[A3.v, VM230 / PI / 2, 1e-9], [A3.v, 51.77, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '50 Hz şebekede α = 72° tetikleme açısı osiloskopta sıfır geçişinden kaç ms sonra görülür? Kapı darbesi sıfır geçişinden 3 ms sonra geliyorsa α kaç derecedir?',
          given: ['T = 20 ms = 360°'],
          solution: ['1 ms = 360°/20 = 18°.', `α = 72° → t = 72/18 = ${fmt(B3.ta, 1)} ms.`, `t = 3 ms → α = 3 · 18 = ${fmt(B3.at, 0)}°.`],
          answer: `${fmt(B3.ta, 1)} ms; ${fmt(B3.at, 0)}°.`,
          verify: [[B3.ta, 4, 1e-9], [B3.at, 54, 1e-9]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Dirençli yüklü yarım dalga kontrollü doğrultucu için V_ort = V_m(1 + cos α)/2π ve V_rms = (V_m/2)·√(1 − α/π + sin 2α/2π) bağıntılarını türet; α = 0 ile sağlamasını yap.',
          solution: ['Tristör α’da tetiklenir, θ = π’de akım sıfıra iner ve söner; negatif alternansta ters kutuplu olduğundan iletmez. v_yük = V_m sin θ (α ≤ θ ≤ π), aksi hâlde 0.', 'V_ort = (1/2π) ∫_α^π V_m sin θ dθ = (V_m/2π)·[−cos θ]_α^π = (V_m/2π)·(1 + cos α).', 'V_rms² = (1/2π) ∫_α^π V_m² sin²θ dθ = (V_m²/4π)·[θ − sin 2θ/2]_α^π = (V_m²/4π)·(π − α + sin 2α/2).', 'Karekök: V_rms = (V_m/2)·√(1 − α/π + sin 2α/2π).', 'Sağlama α = 0: V_ort = V_m/π, V_rms = V_m/2 (kontrolsüz yarım dalga). α = π: ikisi de 0.'],
          answer: 'V_ort = V_m(1 + cos α)/2π; V_rms = (V_m/2)√(1 − α/π + sin 2α/2π); α = 0’da V_m/π ve V_m/2.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin devresi (24 V, 50 Hz, 220 Ω) α = 120° ile çalışıyor. İdeal ortalama ve RMS yük gerilimini ve yükteki gücü bul.',
          given: ['V_m = 24·√2', 'α = 120°', 'R = 220 Ω'],
          solution: [`V_ort = ${fmt(VM24)} · (1 + cos 120°)/2π = ${fmt(VM24)} · 0,5 / 6,283 ≈ ${fmt(C3.avg, 2)} V.`, `V_rms = (${fmt(VM24)}/2)·√(1 − 2/3 + sin 240°/2π) = ${fmt(VM24 / 2)} · √(0,3333 − 0,1378) ≈ ${fmt(C3.rms, 2)} V.`, `P = V_rms²/R ≈ ${fmt(C3.p * 1000, 0)} mW.`, 'RMS ortalamanın yaklaşık üç katı: kısa ve sivri dilimlerde etkin değer ortalamadan çok büyüktür.'],
          answer: `V_ort ≈ ${fmt(C3.avg, 2)} V, V_rms ≈ ${fmt(C3.rms, 2)} V, P ≈ ${fmt(C3.p * 1000, 0)} mW.`,
          verify: [[C3.avg, (VM24 / PI) * 0.25, 1e-9], [C3.rms, 7.503, 0.002]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin tezgâhında rampa üretecinin DC kayması 2,0 V’a ayarlanıyor. Tetikleme açısı ve ideal ortalama yük gerilimi ne olur?',
          given: ['α ≈ 20°·(5,5 V − V_kayma)', 'V_m = 24·√2'],
          solution: [`α ≈ 20 · (5,5 − 2,0) = ${fmt(D3.a, 0)}°.`, `V_ort = V_m(1 + cos ${fmt(D3.a, 0)}°)/2π = ${fmt(VM24)} · ${fmt(1 + Math.cos(rad(D3.a)), 3)} / 6,283 ≈ ${fmt(D3.avg, 2)} V.`, 'Ölçümde iletim düşümü (≈ 0,9 V) ve zaman adımı yuvarlaması nedeniyle birkaç yüzde daha düşük bir değer beklenir.'],
          answer: `α ≈ ${fmt(D3.a, 0)}°, V_ort ≈ ${fmt(D3.avg, 2)} V.`,
          verify: [[D3.avg, (VM24 / PI) * Math.cos(rad(35)) ** 2, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '230 V’ta 2 kW çeken bir ısıtıcı yarım dalga tristör devresiyle α = 90°’de sürülüyor. Isıtıcının gücü kaç watt olur?',
          given: ['P_nominal = 2000 W (230 V, tam sinüs)', 'α = 90°'],
          solution: [`R = 230²/2000 ≈ ${fmt(E3.R, 2)} Ω.`, `V_rms = (V_m/2)·√(1 − 1/2 + 0) = (${fmt(VM230, 1)}/2)·0,7071 ≈ ${fmt(E3.vrms, 1)} V.`, `P = V_rms²/R ≈ ${fmt(E3.p, 0)} W.`, 'Kısa yol: yarım dalga α = 0’da gücün yarısını (1000 W), α = 90° bunun da yarısını verir.'],
          answer: `P ≈ ${fmt(E3.p, 0)} W.`,
          verify: [[E3.p, 500, 1e-6]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dersin devresinde yük üzerinde 4,0 V ortalama gerilim isteniyor. Gereken tetikleme açısını ve rampa üretecinin DC kaymasını bul.',
          given: ['V_m = 24·√2', 'α ≈ 20°·(5,5 V − V_kayma)'],
          solution: [`1 + cos α = 2π·4/V_m ⇒ cos α = ${fmt(F3.cos, 4)}.`, `α = arccos(${fmt(F3.cos, 4)}) ≈ ${fmt(F3.a, 1)}°.`, `V_kayma = 5,5 − ${fmt(F3.a, 1)}/20 ≈ ${fmt(F3.off, 3)} V.`, 'Sağlama: V_m(1 + cos α)/2π yeniden 4,0 V vermelidir. Bağıntı doğrusal olmadığından kapalı çevrim denetleyiciler ya cos α’yı tersine çevirir ya da ölçülen çıkışa göre α’yı düzeltir.'],
          answer: `α ≈ ${fmt(F3.a, 1)}°, V_kayma ≈ ${fmt(F3.off, 2)} V.`,
          verify: [[scrAvg(VM24, F3.a), 4, 1e-9], [F3.a, 105.04, 0.002]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin devresinde 220 Ω yerine 100 kΩ’luk bir yük bağlanıyor; osiloskopta yük gerilimi yalnız kapı darbesinin sürdüğü kısa aralıklarda görülüyor. Bu ölçümü yorumla.',
          given: ['I_H = 5 mA (bu model)', `V_m ≈ ${fmt(VM24, 1)} V`],
          solution: [`Yükten geçebilecek en büyük akım ≈ V_m/R ≈ ${fmt(VM24, 1)} V / 100 kΩ ≈ ${fmt(I3.ipk * 1000, 2)} mA.`, 'Bu değer tutma akımının (5 mA) çok altında: tristör kilitlenemez, kapı akımı kesildiği anda söner.', 'Sonuç: tristör yalnız kapı akımı varken “transistör gibi” iletir; faz kontrolü çalışmaz.', 'Çözüm: minimum yük akımı sağlamak (paralel bir sönümleme direnci) ya da daha düşük I_H’li bir eleman seçmek.'],
          answer: `Anot akımı (≈ ${fmt(I3.ipk * 1000, 2)} mA) I_H’nin altında: tristör kilitlenmez.`,
          verify: [[I3.ipk, 0.000339, 0.003]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Aynı tristör devresi dirençli yük yerine endüktif bir yükü (R–L, örneğin bir DC motor) sürüyor. Osiloskopta yük geriliminin negatif alternansın içinde de bir süre devam ettiği görülüyor ve ortalama gerilim hesaptan düşük ölçülüyor. Nedenini açıkla ve çözüm öner.',
          solution: ['Bobin akımı aniden değişemez (v = L·di/dt). Kaynak gerilimi π’de sıfırdan geçtiğinde akım hâlâ akmaktadır; tristör akım sıfıra inene kadar iletimde kalır.', 'Bu aralıkta yük, kaynağın **negatif** gerilimini görür: alandan negatif bir parça eklenir ve ortalama V_m(1 + cos α)/2π’nin altına düşer.', 'Çözüm: yüke ters paralel **serbest geçiş diyotu**. π’den sonra yük akımı diyot üzerinden döner, yük gerilimi ≈ −0,7 V’ta kalır, tristör söner ve negatif dilim kaybolur.', 'Ek not: endüktif yükte kapı darbesi, akım mandallama akımına yükselene kadar sürmelidir; kısa darbe tristörü açamayabilir.', 'Beklenen noktalar: L·di/dt, sönmenin gecikmesi, negatif alan, serbest geçiş diyotu, kapı darbesi süresi.'],
          answer: 'Bobin akımı tristörü π’den sonra da iletimde tutar; negatif dilim ortalamayı düşürür. Serbest geçiş diyotu ekle.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Dersin rampa–eşik tetikleme devresiyle ayar aralığı α = 30°…150° olacak bir kontrol potansiyometresi düşünüyorsun. DC kaymanın hangi aralıkta değişmesi gerekir ve bu aralıkta ortalama çıkış hangi sınırlar arasında ayarlanır? Uç değerlerin (0° ve 180°) neden dışarıda bırakıldığını gerekçelendir.',
          given: ['α ≈ 20°·(5,5 V − V_kayma)', 'V_m = 24·√2'],
          solution: [`α = 30° → V_kayma = 5,5 − 1,5 = ${fmt(G3.offMax, 1)} V; α = 150° → V_kayma = 5,5 − 7,5 = ${fmt(G3.offMin, 1)} V.`, `Ortalama: α = 30°’de ≈ ${fmt(G3.vMax, 2)} V, α = 150°’de ≈ ${fmt(G3.vMin, 2)} V.`, 'Potansiyometre −2,0 V … +4,0 V arasını tarayacak biçimde bir bölücü ve kaydırma (örneğin ±5 V uçları arasında, iki seri sınırlama direnciyle) kurulur.', 'Neden 0° değil: α ≈ 0’da tetikleme sıfır geçişine yakın gelir, anot gerilimi henüz mandallama akımını (I_L) sağlayacak kadar büyümemiş olabilir; ayrıca rampa toleransı yüzünden tetikleme bir sonraki yarım periyoda kayabilir.', 'Neden 180° değil: rampa eşiği 180°’den sonra geçerse tristör ters kutupludur, tetiklenmez ve çıkış aniden sıfıra düşer; kontrol bölgesinin ucunda kararsız bir sıçrama oluşur. Pay bırakmak bu sıçramaları önler.'],
          answer: `V_kayma ≈ ${fmt(G3.offMin, 1)} … ${fmt(G3.offMax, 1)} V; V_ort ≈ ${fmt(G3.vMin, 2)} … ${fmt(G3.vMax, 2)} V.`,
          verify: [[G3.vMax, (VM24 * (1 + Math.sqrt(3) / 2)) / (2 * PI), 1e-9], [G3.vMin, (VM24 * (1 - Math.sqrt(3) / 2)) / (2 * PI), 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Rampa–eşik tetikleme devresinde rampanın frekansı neden şebeke frekansının iki katıdır ve şebekeyle eşzamanlı olması neden şarttır?',
          solution: ['Rampa her yarı periyodun başında (her sıfır geçişinde) yeniden başlamalıdır; 50 Hz şebekede bu 100 Hz demektir.', 'Böylece rampa eşiği her pozitif alternansta aynı gecikmeyle geçer: α sabit kalır.', 'Rampa şebekeyle eşzamanlı olmasaydı (ör. 99 Hz), tetikleme anı her periyotta biraz kayar; çıkış yavaşça dalgalanır (vuru), lambada titreme görülür.', 'Negatif alternansta gelen darbeler zararsızdır: tristör ters kutuplu olduğu için tetiklenmez.'],
          answer: 'Her yarı periyotta baştan başlamak için 2f; eşzamanlılık α’nın kaymasını önler.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Dirençli yükü süren tam dalga faz kontrollü bir doğrultucuda (örneğin yarı kontrollü köprü) 230 V şebeke ve α = 45°. Yükteki ideal ortalama gerilimi hesapla.',
          given: ['V_m = 230·√2', 'α = 45°', 'Tam dalga: V_ort = V_m(1 + cos α)/π'],
          solution: ['Tam dalgada her iki alternansın α…π dilimi yüke aynı yönde ulaşır: yarım dalga ortalamasının iki katı.', `V_ort = ${fmt(VM230, 1)} · (1 + 0,7071)/π ≈ ${fmt(H3.v, 1)} V.`, `Kontrolsüz tam dalga (2V_m/π ≈ ${fmt((2 * VM230) / PI, 1)} V) değerinin %${fmt(((1 + Math.cos(rad(45))) / 2) * 100, 1)}’i.`],
          answer: `V_ort ≈ ${fmt(H3.v, 1)} V.`,
          verify: [[H3.v, 2 * scrAvg(VM230, 45), 1e-9]],
        },
      ],
    },

    // ================================================================ 26.4
    {
      id: 'l26-isil',
      intro: [
        { h: 'Kayıp nerede?' },
        { p: 'Doğrusal regülatör, giriş ile çıkış arasına **seri** bağlı bir geçiş transistörünün direncini sürekli ayarlar. Yük akımının tamamı bu transistörden geçer; üzerindeki gerilim farkı ısıya dönüşür. Verim yalnız gerilim oranına bağlıdır, akımdan bağımsızdır.' },
        { formula: 'P_D = (V_g − V_ç)·I_g + V_g·I_Q ≈ (V_g − V_ç)·I_yük\nη ≈ V_ç / V_g', where: 'V_g: regülatör girişinin **ortalaması** (kondansatörlü doğrultucuda ≈ V_tepe − ΔV/2). I_g yük akımına ek olarak ayar bölücüsünün akımını da içerir. I_Q: entegrenin kendi akımı.' },
        { formula: 'LM317:  V_ç = 1,25 V·(1 + R2/R1) + I_ADJ·R2', where: 'OUT–ADJ arasında sabit V_ref = 1,25 V tutulur; R1’den 1,25/R1 akar ve I_ADJ (≈ 50 µA) ile birlikte R2’den toprağa iner. R1 = 240 Ω tipiktir (≈ 5 mA en küçük yük akımını da sağlar).' },
        { h: 'Isıl direnç: ısının Ohm yasası' },
        { p: 'Kararlı durumda iki nokta arasındaki ısı akışı sıcaklık farkıyla orantılıdır: P = ΔT/θ. Isı jonksiyondan kılıfa, kılıftan soğutucuya, soğutucudan havaya tek yoldan geçtiği için ısıl dirençler **seri** toplanır. Güç “akım”, sıcaklık “gerilim”, θ (°C/W) “direnç” gibidir.' },
        { formula: 'Soğutucusuz:  T_J = T_A + P_D·θ_JA\nSoğutuculu:   T_J = T_A + P_D·(θ_JC + θ_CS + θ_SA)   ⇒   θ_SA ≤ (T_J,maks − T_A)/P_D − θ_JC − θ_CS', where: 'TO-220 (LM317): θ_JA ≈ 50 °C/W, θ_JC ≈ 5 °C/W, T_J,maks = 125 °C; θ_CS ≈ 1 °C/W (termal macun). Formül ısınma tamamlandıktan sonraki **kararlı** sıcaklığı verir.' },
        { h: 'Düşüm sınırı' },
        { p: 'Kaybı azaltmanın yolu V_g’yi düşürmektir, ama giriş **dalgalanmanın vadisinde bile** V_ç + V_düşüm’ün üstünde kalmalıdır: V_tepe − ΔV ≥ V_ç + V_düşüm (LM317’de V_düşüm ≈ 2 V). Bu koşul trafo gerilimine bir alt sınır koyar. Daha düşük kayıp için LDO ya da anahtarlamalı (buck) dönüştürücü seçilir.' },
        { box: 'mistake', text: 'Soğutucunun kaybı azalttığını sanmak: soğutucu yalnız θ’yı küçültür, harcanan güç (V_g − V_ç)·I olarak aynen kalır ve kaynaktan çekilir. Bir başka hata kaybı trafonun RMS’i ya da tepe değeriyle hesaplamaktır; doğrusu filtre kondansatöründeki ortalamadır.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: '9 V girişten 5 V, 0,5 A üreten doğrusal bir regülatörün kaybını ve verimini hesapla.',
          given: ['V_g = 9 V', 'V_ç = 5 V', 'I = 0,5 A'],
          solution: [`P_D = (9 − 5)·0,5 = ${fmt(A4.p, 1)} W.`, `η = 5/9 ≈ %${fmt(A4.eta * 100, 1)}.`, 'Sağlama: P_g = 9·0,5 = 4,5 W, P_ç = 2,5 W; fark 2 W.'],
          answer: `P_D = ${fmt(A4.p, 1)} W, η ≈ %${fmt(A4.eta * 100, 1)}.`,
          verify: [[A4.eta, 1 - A4.p / (A4.vg * A4.I), 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir regülatöre daha büyük bir soğutucu takmak harcanan gücü azaltır mı? Açıkla; kaybı gerçekten azaltmanın yolları nelerdir?',
          solution: ['Hayır. Harcanan güç P_D = (V_g − V_ç)·I devrenin gerilim ve akımıyla belirlenir; soğutucu bu gücü değiştirmez.', 'Soğutucu yalnız ısı yolunun direncini (θ_SA) küçültür: aynı güç daha düşük jonksiyon sıcaklığında taşınır.', 'Kaybı azaltmak için V_g − V_ç farkı küçültülür (daha düşük trafo gerilimi, LDO) ya da anahtarlamalı dönüştürücü kullanılır.'],
          answer: 'Hayır; soğutucu yalnız sıcaklığı düşürür. Kayıp, giriş–çıkış farkını küçültmek ya da anahtarlamalı dönüştürücüyle azalır.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Soğutucusuz TO-220 kılıflı bir regülatör 1,2 W harcıyor, ortam 30 °C. Jonksiyon sıcaklığı kaç °C olur, 125 °C sınırına göre güvenli mi?',
          given: ['P_D = 1,2 W', 'θ_JA = 50 °C/W', 'T_A = 30 °C'],
          solution: [`T_J = 30 + 1,2·50 = ${fmt(B4.tj, 0)} °C.`, `Sınıra ${fmt(125 - B4.tj, 0)} °C pay var: güvenli, ama dokunulamayacak kadar sıcak bir kılıf.`],
          answer: `T_J = ${fmt(B4.tj, 0)} °C (güvenli).`,
          verify: [[B4.tj, 90, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Bir regülatör 4 W harcıyor, kutu içi sıcaklık 40 °C. θ_JC = 5 °C/W, θ_CS = 1 °C/W, T_J,maks = 125 °C. Soğutucunun ısıl direnci en çok kaç °C/W olabilir?',
          given: ['P_D = 4 W', 'T_A = 40 °C', 'θ_JC = 5, θ_CS = 1 °C/W'],
          solution: [`Toplam izin: (125 − 40)/4 = ${fmt((125 - 40) / 4, 2)} °C/W.`, `θ_SA ≤ ${fmt((125 - 40) / 4, 2)} − 5 − 1 = ${fmt(C4.sa, 2)} °C/W.`, `Sağlama: T_J = 40 + 4·(5 + 1 + ${fmt(C4.sa, 2)}) = ${fmt(C4.tjCheck, 0)} °C.`],
          answer: `θ_SA ≤ ${fmt(C4.sa, 2)} °C/W.`,
          verify: [[C4.tjCheck, 125, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'LM317 ile R1 = 240 Ω kullanarak 9 V çıkış isteniyor. R2 ne olmalı? 1,5 kΩ standart değeri seçilirse I_ADJ = 50 µA ile çıkış kaç volt olur?',
          given: ['V_ref = 1,25 V', 'R1 = 240 Ω', 'I_ADJ ≈ 50 µA'],
          solution: [`R2 = R1·(V_ç/1,25 − 1) = 240·(7,2 − 1) = ${fmt(D4.r2, 0)} Ω.`, 'En yakın E12 değeri 1,5 kΩ.', `V_ç = 1,25·(1 + 1500/240) + 50 µA·1500 Ω = ${fmt(1.25 * (1 + 1500 / 240), 4)} + 0,075 ≈ ${fmt(D4.v, 3)} V.`],
          answer: `R2 ≈ ${fmt(D4.r2, 0)} Ω → 1,5 kΩ; V_ç ≈ ${fmt(D4.v, 2)} V.`,
          verify: [[D4.v, 9.1375, 1e-6], [D4.r2, 1488, 1e-6]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'LM317’nin çıkış bağıntısını V_ç = 1,25·(1 + R2/R1) + I_ADJ·R2 iç yapıdan (OUT–ADJ arasındaki sabit 1,25 V) türet. R1 ve R2’yi on kat büyütmenin neden sakıncalı olduğunu göster.',
          solution: ['LM317 OUT ile ADJ arasında V_ref = 1,25 V tutar; bu gerilim R1 üzerindedir: I₁ = 1,25/R1.', 'ADJ bacağından I_ADJ akımı çıkar; R2’den toprağa (I₁ + I_ADJ) akar: V_ADJ = (I₁ + I_ADJ)·R2.', 'V_ç = V_ADJ + 1,25 = 1,25 + (1,25/R1)·R2 + I_ADJ·R2 = 1,25·(1 + R2/R1) + I_ADJ·R2.', 'R1 = 2,4 kΩ, R2 = 7,2 kΩ seçilirse oran aynı (ideal 5 V) ama I_ADJ·R2 terimi 0,36 V’a büyür ve I_ADJ’nin sıcaklık/parça dağılımı çıkışı doğrudan kaydırır.', 'Ayrıca LM317 düzgün regülasyon için ≈ 3,5–10 mA en küçük yük akımı ister; 1,25/2400 ≈ 0,5 mA bunu sağlamaz, hafif yükte çıkış yükselir.'],
          answer: 'V_ç = 1,25 + (1,25/R1 + I_ADJ)·R2. Büyük dirençlerde I_ADJ·R2 hatası büyür ve en küçük yük akımı sağlanmaz.',
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'Doğrusal regülatörün veriminin η ≈ V_ç/V_g olduğunu ve yük akımından bağımsız olduğunu göster. Giriş dalgalanmasının enerjisinin nereye gittiğini aynı güç dengesiyle açıkla.',
          solution: ['Seri regülatörde (I_Q ihmal) giriş akımı ≈ yük akımı I: P_g = V_g·I, P_ç = V_ç·I.', 'η = P_ç/P_g = V_ç·I/(V_g·I) = V_ç/V_g: I sadeleşir, verim akımdan bağımsızdır.', 'Anlık güç dengesi: v_g(t)·I = V_ç·I + p_D(t) → p_D(t) = (v_g(t) − V_ç)·I. Giriş dalgalandıkça geçiş transistöründeki gerilim farkı dalgalanır.', 'Çıkış sabit kaldığına göre dalgalanmanın getirdiği enerji (v_g − V_ç farkının değişen kısmı) transistörde ısıya dönüşür. Ortalaması alınınca P_D = (V_g,ort − V_ç)·I bulunur; bu yüzden kayıp hesabında girişin **ortalaması** kullanılır.'],
          answer: 'η = V_ç·I/(V_g·I) = V_ç/V_g; dalgalanma geçiş transistöründe ısıya dönüşür.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Köprü + 2200 µF filtre + doğrusal regülatörle 12 V, 0,5 A üretilecek. Regülatör düşümü 2 V, köprüdeki düşüm 1,4 V. Regülasyonun bozulmaması için trafonun RMS gerilimi en az kaç volt olmalı?',
          given: ['V_ç = 12 V', 'I = 0,5 A', 'C = 2200 µF', 'V_düşüm = 2 V', '2V_D = 1,4 V'],
          solution: [`Dalgalanma (üst sınır): ΔV ≈ 0,5/(100·0,0022) ≈ ${fmt(E4.dv, 2)} V.`, 'Vadi koşulu: V_m − 2V_D − ΔV ≥ V_ç + V_düşüm.', `V_m ≥ 12 + 2 + 1,4 + ${fmt(E4.dv, 2)} = ${fmt(E4.vrms * R2, 2)} V → V_rms ≥ ${fmt(E4.vrms, 2)} V.`, 'Şebeke −%10 düşebileceği için pratikte 15 V’luk standart trafo seçilir.'],
          answer: `V_rms ≥ ≈ ${fmt(E4.vrms, 1)} V (pratikte 15 V trafo).`,
          verify: [[E4.vrms, (15.4 + 0.5 / 0.22) / 1.4142136, 1e-6]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'TO-220 kılıflı regülatör 50 °C ortamda çalışacak. Soğutucusuz (θ_JA = 50 °C/W) ve 10 °C/W’lık soğutucuyla (θ_JC = 5, θ_CS = 1 °C/W) en çok kaç watt harcayabilir?',
          given: ['T_A = 50 °C', 'T_J,maks = 125 °C'],
          solution: [`Soğutucusuz: P = (125 − 50)/50 = ${fmt(F4.pNo, 1)} W.`, `Soğutuculu: θ_toplam = 5 + 1 + 10 = 16 °C/W → P = 75/16 ≈ ${fmt(F4.pHs, 2)} W.`, 'İzin verilen güç sıcaklık payıyla doğru orantılıdır: 25 °C ortamda aynı kılıf soğutucusuz 2 W taşırdı.'],
          answer: `Soğutucusuz ${fmt(F4.pNo, 1)} W; soğutuculu ≈ ${fmt(F4.pHs, 2)} W.`,
          verify: [[F4.pHs, 4.6875, 1e-9], [F4.pNo, 1.5, 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin devresinde (V_g ≈ 31,5 V, 5 V, 25 Ω, R1 = 240 Ω, R2 = 720 Ω) elle hesaplanan kayıp (V_g − V_ç)·I_yük ile devrede ölçülen kayıp arasında küçük bir fark var (ölçüm biraz daha büyük). Farkın kaynağını açıkla ve büyüklüğünü hesapla.',
          given: ['I_yük = 5/25 = 0,2 A', 'Ayar bölücüsü: R1 + R2 = 960 Ω'],
          solution: [`Elle hesap: (31,5 − 5)·0,2 = ${fmt(G4.pL, 2)} W.`, `Regülatörden yük akımına ek olarak ayar bölücüsünün akımı da geçer: 5 V / 960 Ω ≈ ${fmt(G4.iDiv * 1000, 2)} mA.`, `Ek kayıp ≈ 26,5 V · ${fmt(G4.iDiv * 1000, 2)} mA ≈ ${fmt(G4.extra * 1000, 0)} mW → toplam ≈ ${fmt(G4.pTot, 2)} W.`, 'Yorum: bölücü akımı küçük yüklerde oransal olarak önemlidir; ayrıca I_Q (ADJ akımı) de çok küçük bir pay ekler.'],
          answer: `Fark ayar bölücüsünün akımından: ≈ ${fmt(G4.extra * 1000, 0)} mW (toplam ≈ ${fmt(G4.pTot, 2)} W).`,
          verify: [[G4.extra, 26.5 * (5 / 960), 1e-9]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '12 V’luk bir adaptörden 40 °C’lik bir kutu içinde 5 V, 1 A beslenecek. Doğrusal regülatör (TO-220, θ_JC = 5, θ_CS = 1 °C/W) ile %90 verimli bir buck dönüştürücüyü kayıp, soğutucu gereksinimi ve verim açısından karşılaştır; seçimini gerekçelendir.',
          given: ['V_g = 12 V', 'V_ç = 5 V, I = 1 A', 'T_A = 40 °C', 'η_buck = %90'],
          solution: [`Doğrusal: P_D = (12 − 5)·1 = ${fmt(H4.pLin, 1)} W; η ≈ %${fmt(H4.etaLin * 100, 0)}.`, `Soğutucu: θ_SA ≤ (125 − 40)/7 − 6 ≈ ${fmt(H4.sa, 2)} °C/W: avuç içi büyüklüğünde kanatlı bir alüminyum soğutucu ve kutuda havalandırma gerekir.`, `Buck: P_g = 5/0,9 ≈ 5,56 W → kayıp ≈ ${fmt(H4.pBuck, 2)} W; çoğu durumda soğutucu gerekmez.`, 'Seçim: buck. Kayıp ≈ 12 kat küçük, kutu içi ısınma ve adaptör yükü azalır. Doğrusal regülatörün tek üstünlüğü düşük gürültü ve basitliktir; gürültüye duyarlı bir analog devre için buck çıkışına küçük bir LDO eklenebilir (örneğin 5,5 V → 5 V).', 'Değerlendirmede beklenen: iki kayıp hesabı, θ_SA sonucu, verim karşılaştırması, gürültü/maliyet ödünleşimi.'],
          answer: `Doğrusal: ${fmt(H4.pLin, 0)} W kayıp, θ_SA ≤ ${fmt(H4.sa, 1)} °C/W; buck: ≈ ${fmt(H4.pBuck, 2)} W → buck seçilir.`,
          verify: [[H4.sa, 85 / 7 - 6, 1e-9], [H4.pBuck, 5 / 9, 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Dersin tezgâhında trafo 6 V’a düşürülüyor (filtre çıkışı tepede ≈ 6,3 V, vadide ≈ 5,6 V). Osiloskopta 5 V’luk çıkışın 5 V’un altına indiğini ve 100 Hz dalgalandığını görüyorsun. Bu ölçümü yorumla.',
          given: ['V_ç = 5 V', 'V_düşüm ≈ 1,6 V (bu model)'],
          solution: ['Regülasyon için giriş en az V_ç + V_düşüm ≈ 6,6 V olmalıdır; giriş vadide 5,6 V, tepede bile 6,3 V: koşul hiçbir anda sağlanmıyor.', 'Geçiş transistörü doyuma girer; çıkış artık ayarlanamaz ve girişi ≈ 1,6 V aşağıdan izler.', 'Girişteki 100 Hz dalgalanma doğrudan çıkışa geçer (dalgalanma bastırma kaybolur) ve çıkış ortalaması 5 V’un altına düşer.', 'Çözüm: girişin vadide bile V_ç + V_düşüm’ün üstünde kalacağı bir trafo (bu devrede ≥ ≈ 7,2 V RMS), daha büyük filtre ya da düşük düşümlü (LDO) regülatör.'],
          answer: 'Giriş düşüm sınırının altında: regülatör doyumda, çıkış girişi izler ve dalgalanma yüke geçer.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Isıl direnç zincirinde kılıf–soğutucu direnci θ_CS neden küçümsenmemelidir? Termal macun ve yalıtkan pul bu terimi nasıl etkiler?',
          solution: ['Kılıf ile soğutucu yüzeyleri mikroskobik olarak pürüzlüdür; aradaki hava boşlukları ısıyı çok kötü iletir. Macunsuz bir montajda θ_CS birkaç °C/W olabilir.', 'Termal macun boşlukları doldurur ve θ_CS’yi ≈ 0,5–1 °C/W’a indirir.', 'Soğutucu topraklıysa ve kılıf (TO-220 sekmesi) bir potansiyeldeyse araya yalıtkan mika/silikon pul konur; bu θ_CS’yi yeniden artırır (≈ 1–3 °C/W).', 'Birkaç watt’ta bu küçük görünen terim 5–10 °C fark eder: P·θ_CS. Bu yüzden hesapta mutlaka yer almalıdır.'],
          answer: 'Temas yüzeyindeki boşluklar ısıl direnç ekler; macun azaltır, yalıtkan pul artırır. P·θ_CS birkaç °C ile on °C arası fark eder.',
        },
      ],
    },

    // ================================================================ 26.5
    {
      id: 'l26-evirici',
      intro: [
        { h: 'H-köprü ile DC’den AC' },
        { p: '**Evirici** DC’yi AC’ye çevirir: kesintisiz güç kaynakları, güneş eviricileri ve motor sürücülerinin çıkış katı. En yalın biçimi **H-köprüdür**: dört anahtarın çapraz çiftleri (Q1 + Q4, sonra Q3 + Q2) sırayla iletir ve yük gerilimi +V_DC ile −V_DC arasında yön değiştirir. Aynı koldaki üst ve alt anahtar **asla** birlikte iletmemelidir (shoot-through: kaynak kısa devre); sürücüler bu yüzden geçişlerde kısa bir **ölü zaman** ekler.' },
        { h: 'Kare dalganın içindekiler' },
        { formula: 'v(t) = (4V_DC/π)·[sin ωt + (1/3) sin 3ωt + (1/5) sin 5ωt + …]\nV_rms = V_DC      V₁,tepe = 4V_DC/π ≈ 1,273·V_DC      V₁,rms ≈ 0,9·V_DC      V_n = V₁/n (n tek)', where: 'Yarım dalga simetrisi v(t + T/2) = −v(t) çift harmonikleri sıfırlar. b_n = (2V_DC/nπ)(1 − cos nπ): n tekse 4V_DC/nπ, n çiftse 0.' },
        { formula: 'THD = √(V_rms² − V₁,rms²) / V₁,rms = √(π²/8 − 1) ≈ %48,3', where: 'Toplam harmonik bozulma: temel bileşen dışındaki her şeyin RMS’inin temel bileşene oranı. Şebekeye bağlı eviricilerde akım THD’si %5’in altında istenir.' },
        { h: 'R–L yük süzgeç gibi davranır' },
        { p: 'Seri R–L yükte |Z_n| = √(R² + (nωL)²) harmonik sırasıyla büyür: akım harmoniği I_n = V_n/|Z_n| hem 1/n hem empedans nedeniyle küçülür, kabaca **1/n²** ile düşer. Akım, gerilimden çok daha sinüse yakındır. Kare dalga uyarımında R–L akımının tepesi I_tepe = (V/R)·tanh(T/4τ), τ = L/R. Gerçek eviriciler aynı fikri yüksek frekansta kullanır: sinüs PWM harmonikleri anahtarlama frekansına iter, küçük bir LC süzgeç temizler.' },
        { table: { head: ['n', 'V_n (12 V bara, tepe)', '|Z_n| (24,5 Ω, 100 mH)', 'I_n / I₁'], rows: [1, 3, 5, 7].map((n) => [String(n), `${fmt((4 * 12) / (n * PI))} V`, `${fmt(zRL(n, 24.5, 0.1), 1)} Ω`, fmt(((1 / n) * zRL(1, 24.5, 0.1)) / zRL(n, 24.5, 0.1), 3)]) } },
        { h: 'İletim kaybı' },
        { formula: 'P_iletim = 2·I_rms²·R_DS(on)   (her an iki anahtar seri iletimde)', where: 'Açık MOSFET küçük bir direnç gibidir. Anahtarlama kaybı (≈ ½·V·I·(t_r + t_f)·f) ve ölü zamanda gövde diyotu iletimi gerçek devrede buna eklenir.' },
        { box: 'mistake', text: 'Temel bileşenin tepesinin V_DC’yi aşamayacağını sanmak: kare dalganın temel bileşeninin tepesi 1,27·V_DC’dir; harmoniklerin toplamı tepeyi geri “kırpar”. Bir başka hata, endüktif yükte akımın gerilimle birlikte yön değiştirdiğini sanmaktır: bobin akımı bir süre eski yönde akar ve enerji kaynağa geri döner.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: '24 V DC baradan beslenen kare dalga H-köprü eviricinin çıkış geriliminin RMS değeri ile temel bileşenin tepe ve RMS değerleri nedir?',
          given: ['V_DC = 24 V', 'Simetrik ±24 V kare dalga'],
          solution: ['Gerilim her an ±24 V: karesi sabit 576 V² → V_rms = 24 V.', `Temel bileşen tepe: 4·24/π ≈ ${fmt(A5.v1)} V.`, `Temel bileşen RMS: ${fmt(A5.v1)}/√2 ≈ ${fmt(A5.v1rms)} V (≈ 0,9·V_DC).`],
          answer: `V_rms = 24 V; V₁,tepe ≈ ${fmt(A5.v1)} V; V₁,rms ≈ ${fmt(A5.v1rms)} V.`,
          verify: [[A5.v1rms, 0.9003163 * 24, 1e-6]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'H-köprüde “shoot-through” nedir, neden olur ve sürücüler bunu nasıl önler?',
          solution: ['Aynı koldaki üst ve alt anahtarın aynı anda iletmesidir: DC bara iki küçük R_DS(on) üzerinden kısa devre olur, çok büyük bir akım darbesi akar.', 'Gerçek MOSFET’lerin kapanması onlarca–yüzlerce ns sürer; bir anahtara “kapan”, diğerine “açıl” komutu aynı anda verilirse kısa bir an ikisi birden iletir.', 'Sürücüler geçişlerde **ölü zaman** ekler: önce iletimdeki anahtar kapatılır, kısa bir bekleme sonrası diğeri açılır. Bu aralıkta endüktif yük akımı gövde diyotlarından akar.'],
          answer: 'Aynı koldaki iki anahtarın birlikte iletip baraya kısa devre yapması; ölü zamanla önlenir.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Genliği ±V_DC olan simetrik kare dalganın Fourier katsayılarının b_n = 4V_DC/(nπ) (n tek), b_n = 0 (n çift) olduğunu türet. Yarım dalga simetrisinin rolünü açıkla.',
          solution: ['Kare dalga tek fonksiyondur (v(−t) = −v(t)): kosinüs terimleri ve DC sıfırdır; b_n = (2/T) ∫₀^T v(t) sin nωt dt.', 'Simetriden yarım periyodu hesaplayıp iki ile çarp: b_n = (4/T) ∫₀^{T/2} V_DC sin nωt dt.', '∫₀^{T/2} sin nωt dt = [−cos nωt/(nω)]₀^{T/2} = (1 − cos nπ)/(nω). ωT = 2π olduğundan b_n = (4V_DC/T)·(1 − cos nπ)/(nω) = (2V_DC/nπ)·(1 − cos nπ).', 'n tek: cos nπ = −1 → b_n = 4V_DC/(nπ). n çift: cos nπ = 1 → b_n = 0.', 'Yarım dalga simetrisi v(t + T/2) = −v(t) çift harmonikleri sıfırlar: çift harmonik yarım periyot kaydırılınca işaret değiştirmez, ama dalganın işaret değiştirmesi gerekir; bu ancak katsayısı sıfırsa mümkündür.'],
          answer: 'b_n = (2V_DC/nπ)(1 − cos nπ): tek n için 4V_DC/nπ, çift n için 0.',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '12 V baralı kare dalga eviricinin çıkışındaki 3., 5. ve 7. harmoniklerin tepe değerlerini hesapla.',
          given: ['V₁ = 4·12/π'],
          solution: [`V₁ = 48/π ≈ ${fmt(B5.v1)} V.`, `V₃ = V₁/3 ≈ ${fmt(B5.v3)} V; V₅ = V₁/5 ≈ ${fmt(B5.v5)} V; V₇ = V₁/7 ≈ ${fmt(B5.v7)} V.`, 'Harmonikler yalnız 1/n ile azalır: kare dalga “kirli” bir AC’dir.'],
          answer: `V₃ ≈ ${fmt(B5.v3)} V, V₅ ≈ ${fmt(B5.v5)} V, V₇ ≈ ${fmt(B5.v7)} V.`,
          verify: [[B5.v5, 48 / (5 * PI), 1e-9], [B5.v3, 5.093, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Kare dalga geriliminin toplam harmonik bozulmasını (THD) V_rms = V_DC ve V₁,rms = 2√2·V_DC/π değerlerinden hesapla.',
          solution: ['THD = √(V_rms² − V₁,rms²)/V₁,rms.', `V₁,rms/V_rms = 2√2/π ≈ ${fmt((2 * R2) / PI, 4)} → (V₁/V)² = 8/π² ≈ 0,8106.`, `THD = √(1 − 0,8106)/0,9003 ≈ ${fmt(THD_V, 4)} = %${fmt(THD_V * 100, 1)}.`, 'Gücün ≈ %19’u harmoniklerde taşınır.'],
          answer: `THD ≈ %${fmt(THD_V * 100, 1)}.`,
          verify: [[THD_V, Math.sqrt(PI ** 2 / 8 - 1), 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin devresinde (12 V, R = 24,5 Ω, L = 100 mH, 50 Hz) temel ve 3. harmonik akımın tepe değerlerini ve oranlarını hesapla. Bu oranı gerilim harmoniğinin oranıyla karşılaştır.',
          given: ['V_n = 4·12/(nπ)', '|Z_n| = √(R² + (nωL)²)'],
          solution: [`|Z₁| = √(24,5² + 31,42²) ≈ ${fmt(C5.z1, 2)} Ω → I₁ ≈ ${fmt(C5.v1, 2)}/${fmt(C5.z1, 2)} ≈ ${fmt(C5.i1 * 1000, 0)} mA.`, `|Z₃| = √(24,5² + 94,25²) ≈ ${fmt(C5.z3, 2)} Ω → I₃ ≈ ${fmt(C5.v1 / 3, 2)}/${fmt(C5.z3, 2)} ≈ ${fmt(C5.i3 * 1000, 1)} mA.`, `I₃/I₁ ≈ ${fmt(C5.ratio, 3)} (≈ %${fmt(C5.ratio * 100, 1)}); gerilimde V₃/V₁ = %33,3.`, 'Bobin yüksek frekanslı bileşenlere daha büyük empedans gösterir: akım harmonikleri gerilimdekilerden çok daha hızlı söner.'],
          answer: `I₁ ≈ ${fmt(C5.i1 * 1000, 0)} mA, I₃ ≈ ${fmt(C5.i3 * 1000, 1)} mA, oran ≈ %${fmt(C5.ratio * 100, 1)} (gerilimde %33).`,
          verify: [[C5.ratio, (1 / 3) * (C5.z1 / C5.z3), 1e-9], [C5.i1, 0.3835, 0.002]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '48 V baradan 15 A (RMS) çeken bir H-köprü, R_DS(on) = 8 mΩ olan MOSFET’lerle kurulmuş. Toplam iletim kaybını hesapla ve yüke giden güçle (temel bileşen, cos φ = 1) karşılaştır.',
          given: ['I_rms = 15 A', 'R_DS(on) = 8 mΩ', 'V_DC = 48 V'],
          solution: ['Her an iki anahtar seri iletimde: P = 2·I²·R_DS(on).', `P = 2·225·0,008 = ${fmt(D5.pc, 1)} W.`, `Yük gücü ≈ 0,9·48·15 = ${fmt(D5.pl, 0)} W.`, `Oran ≈ %${fmt((D5.pc / D5.pl) * 100, 2)}: iletim kaybı küçük; gerçek eviricide anahtarlama ve sürücü kayıpları eklenir.`],
          answer: `P_iletim = ${fmt(D5.pc, 1)} W (yük gücünün ≈ %${fmt((D5.pc / D5.pl) * 100, 2)}’i).`,
          verify: [[D5.pc, 3.6, 1e-9], [D5.pl, 648, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: '12 V kare dalga (50 Hz) bir R–L yükü sürüyor: R = 24,5 Ω, L = 50 mH. Kararlı durumdaki akım tepesini I_tepe = (V/R)·tanh(T/4τ) ile hesapla ve üstel çözümle doğrula.',
          given: ['V = 12 V', 'R = 24,5 Ω', 'L = 50 mH', 'T = 20 ms'],
          hint: 'Kararlı durumda her yarı periyot −I_tepe’den başlayıp +I_tepe’de biter.',
          solution: [`τ = L/R = 0,05/24,5 ≈ ${fmt(E5.tau * 1000, 3)} ms; T/4τ ≈ ${fmt(0.02 / (4 * E5.tau), 3)}.`, `I_tepe = (12/24,5)·tanh(${fmt(0.02 / (4 * E5.tau), 3)}) ≈ ${fmt(E5.ipk * 1000, 1)} mA.`, 'Doğrulama: pozitif yarı periyotta i(t) = V/R − (I_tepe + V/R)·e^(−t/τ); t = T/2’de i = I_tepe olmalı.', `Buradan I_tepe = (V/R)·(1 − e^(−T/2τ))/(1 + e^(−T/2τ)); e^(−T/2τ) ≈ ${fmt(E5.x, 4)} → I_tepe ≈ ${fmt(E5.ipk2 * 1000, 1)} mA (tanh özdeşliğiyle aynı).`, 'L küçük olduğundan akım V/R’ye (≈ 490 mA) çok yaklaşır: dalga kareye yakın kalır.'],
          answer: `I_tepe ≈ ${fmt(E5.ipk * 1000, 0)} mA.`,
          verify: [[E5.ipk, E5.ipk2, 1e-9], [E5.ipk, 0.4826, 0.002]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin devresinde L = 100 mH iken sürücü frekansı 50 Hz’ten 25 Hz’e düşürülüyor. Akım dalga biçimi, akım tepesi ve akım THD’si nasıl değişir? Gerekçelendir.',
          solution: ['ωL yarıya iner (31,4 Ω → 15,7 Ω); bobinin harmonikleri süzme etkisi zayıflar.', 'Yarı periyot (20 ms) τ’ya (≈ 4 ms) göre çok uzun olur: akım her yarı periyotta V/R’ye neredeyse oturur, dalga kareye (üstel kenarlı) yaklaşır.', 'Akım tepesi (V/R)·tanh(T/4τ) → V/R ≈ 0,49 A’e yaklaşır.', 'Akım THD’si artar; çünkü 3., 5. harmoniklerin gördüğü empedans temel bileşene göre daha az büyür.'],
          answer: 'Süzme zayıflar: akım kareye yaklaşır, tepesi ≈ 0,49 A’e yaklaşır, THD artar.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Simetrik kare dalgada çift harmonikler neden yoktur? Sürücünün darbe oranı %50’den saparsa ne olur ve bu bir trafo yükü için neden tehlikelidir?',
          solution: ['Yarım dalga simetrisi v(t + T/2) = −v(t) çift harmonikleri sıfırlar (çift harmonikler bu kaydırmada işaret değiştirmez).', 'Darbe oranı %50’den saparsa simetri bozulur: çift harmonikler ve bir **DC bileşen** ortaya çıkar (pozitif ve negatif alanlar eşit değildir).', 'Trafo sargısı DC’ye neredeyse kısa devredir: küçük bir DC gerilim büyük bir mıknatıslama akımı ve çekirdek doyumu üretir; trafo ısınır, akım tepeleri sivrilir.', 'Bu yüzden evirici sürücüleri darbe oranını hassas tutar ya da trafoyla seri bir DC engelleme kondansatörü kullanır.'],
          answer: 'Yarım dalga simetrisi çift harmonikleri sıfırlar; %50’den sapma DC + çift harmonik üretir, trafoyu doyurur.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Endüktif yüklü H-köprüde gerilim yön değiştirdiği anda akımın hâlâ eski yönde aktığı görülüyor. Bu aralıkta enerji nereye gider, akım hangi yoldan geçer? Ölü zaman eklenince ne değişir?',
          solution: ['Bobin akımı aniden yön değiştiremez: gerilim −V_DC’ye döndüğünde akım hâlâ pozitiftir ve azalarak sıfıra iner.', 'Bu aralıkta yük gerilimi ile akımın işaretleri zıttır: anlık güç negatif, enerji bobinden DC kaynağa geri döner (kaynak kondansatörü dolar).', 'Ölü zaman yoksa akım yeni iletime geçen MOSFET’lerin kanalından **ters yönde** akar; açık kanal iki yönde de küçük bir direnç gibidir.', 'Ölü zaman varken iki anahtar da kapalıdır; akım gövde diyotları üzerinden kaynağa döner. Diyot düşümü (≈ 0,7–1 V) ek kayıp ve küçük bir gerilim hatası (ölü zaman bozulması) yaratır.', 'Beklenen noktalar: L·di/dt, negatif anlık güç, kanal ile gövde diyotu ayrımı, ölü zaman etkisi.'],
          answer: 'Enerji kaynağa geri döner; akım ölü zamansız devrede açık MOSFET kanalından ters yönde, ölü zamanda gövde diyotlarından geçer.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Dersin eviricisinde (12 V, 50 Hz, R = 24,5 Ω) yük akımının THD’sini %13’ün altına indirecek en küçük seri endüktansı 100, 150, 220, 330, 470 mH değerleri arasından seç. Ardından, yalnız seri bobinle THD’nin %10’un altına hiçbir L değerinde inemeyeceğini göster ve bu hedef için ne yapılması gerektiğini gerekçelendir.',
          given: ['I_n = (4V/nπ)/√(R² + (nωL)²), n tek', 'THD_I = √(Σ I_n²)/I₁ (n ≥ 3)', 'Σ 1/n⁴ (n tek, n ≥ 1) = π⁴/96'],
          solution: [`Her aday için seriyi (n = 3, 5, 7, …) toplayarak: ${F5.cands.map((L, i) => `${fmt(L * 1000, 0)} mH → %${fmt(F5.thds[i] * 100, 1)}`).join('; ')}.`, `%13’ün altına inen ilk değer ${fmt(F5.L * 1000, 0)} mH (THD ≈ %${fmt(F5.thd * 100, 1)}).`, 'Dikkat: L büyüdükçe THD azalıyor ama bir sınıra yaklaşıyor. L → ∞’da R ihmal edilir: I_n ≈ (4V/nπ)/(nωL) ∝ 1/n². Bu, kare dalganın integrali olan üçgen dalganın akımıdır.', `Sınır: THD_∞ = √(Σ_{n≥3} 1/n⁴) = √(π⁴/96 − 1) ≈ %${fmt(F5.floor * 100, 1)}. Yani yalnız seri bobinle %10 hedefine hiçbir L’de ulaşılamaz.`, `Bedel de büyüktür: temel akım I₁ = (4·12/π)/|Z₁| 100 mH’de ≈ ${fmt(C5.i1 * 1000, 0)} mA iken ${fmt(F5.L * 1000, 0)} mH’de ≈ ${fmt((((4 * 12) / PI) / zRL(1, 24.5, F5.L)) * 1000, 0)} mA’e düşer; güç ve güç faktörü azalır.`, '%10 için: yüke paralel kondansatörlü bir LC süzgeç (ikinci derece, harmonikleri ≈ 1/n³ ile bastırır) ya da sinüs PWM ile harmonikleri yüksek frekansa itip küçük bir LC süzgeçle temizlemek gerekir.', 'Değerlendirmede beklenen: THD hesabı, seçim, 1/n² sınırının türetilmesi, güç bedeli ve LC/SPWM önerisi.'],
          answer: `L = ${fmt(F5.L * 1000, 0)} mH (THD ≈ %${fmt(F5.thd * 100, 1)}); seri L ile THD ≥ %${fmt(F5.floor * 100, 1)} sınırının altına inilemez → LC süzgeç ya da SPWM.`,
          verify: [[F5.thds[0], 0.1493, 0.01], [F5.floor, 0.1212, 0.002], [thdI(1000), F5.floor, 0.002]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '12 V baralı kare dalga evirici 10 Ω’luk bir direnci besliyor. Toplam gücü ve yalnız temel bileşenin taşıdığı gücü bul.',
          given: ['V_DC = 12 V', 'R = 10 Ω'],
          solution: [`P_toplam = V_rms²/R = 144/10 = ${fmt(G5.pt, 1)} W.`, `V₁,rms = 0,9003·12 ≈ ${fmt(0.9003163 * 12, 2)} V → P₁ = ${fmt(G5.p1exact, 2)} W.`, 'Oran P₁/P = 8/π² ≈ 0,81: ısıtıcı için fark etmez, AC motorda harmonikler tork üretmeden ısı ve titreşim yaratır.'],
          answer: `P_toplam = ${fmt(G5.pt, 1)} W, P₁ ≈ ${fmt(G5.p1exact, 2)} W.`,
          verify: [[G5.p1exact / G5.pt, 8 / PI ** 2, 1e-9], [G5.p1exact, G5.p1, 1e-5]],
        },
      ],
    },
  ],
};
