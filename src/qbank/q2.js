// Soru Bankası — Seviye 2: Devre yasaları
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; metinler bu değerleri şablonla kullanır.
import { plot, sketch, sym, loopSketch, ARROW_DEF } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const par = (...rs) => 1 / rs.reduce((s, r) => s + 1 / r, 0);
const VF_RED = 1.9; // kırmızı LED, yaklaşık

// ------------------------------------------------------------------ 2.1 sayıları
const O2 = { V: 12, R: 470 };
O2.I = O2.V / O2.R;
const O3 = { I: 0.002, R: 4700 };
O3.V = O3.I * O3.R;
const O4 = { V: 5, I: 0.025 };
O4.R = O4.V / O4.I;
const O5 = { V: 9, I: 0.03, Rstd: 330 };
O5.R = O5.V / O5.I;
O5.Istd = O5.V / O5.Rstd;
const O6 = { V1: 2, I1: 0.004, V2: 6, I2: 0.012 };
O6.G = (O6.I2 - O6.I1) / (O6.V2 - O6.V1);
O6.R = 1 / O6.G;
const O7 = { Vs: 3.3, Vf: VF_RED, I: 0.01, Rstd: 150 };
O7.R = (O7.Vs - O7.Vf) / O7.I;
O7.Istd = (O7.Vs - O7.Vf) / O7.Rstd;
const O8 = { Vs: 9, Vf: 3, I: 0.015, Ra: 390, Rb: 470 };
O8.R = (O8.Vs - O8.Vf) / O8.I;
O8.Ia = (O8.Vs - O8.Vf) / O8.Ra;
O8.Ib = (O8.Vs - O8.Vf) / O8.Rb;
const O10 = [
  [2, 0.1],
  [4, 0.16],
  [8, 0.24],
].map(([v, i]) => ({ v, i, r: v / i }));

// ------------------------------------------------------------------ 2.2 sayıları
const S2 = [1000, 2200, 4700];
S2.R = S2.reduce((a, b) => a + b, 0);
const S3 = { V: 5, R1: 330, R2: 470 };
S3.I = S3.V / (S3.R1 + S3.R2);
S3.V1 = S3.I * S3.R1;
S3.V2 = S3.I * S3.R2;
const S4 = { V: 12, R: [400, 200, 300] };
S4.Req = S4.R[0] + S4.R[1] + S4.R[2];
S4.I = S4.V / S4.Req;
S4.Vk = S4.R.map((r) => S4.I * r);
const S5 = { V: 9, R1: 150, I: 0.02 };
S5.Req = S5.V / S5.I;
S5.R2 = S5.Req - S5.R1;
S5.V1 = S5.I * S5.R1;
S5.V2 = S5.I * S5.R2;
const S6 = { V: 24, V1: 5, V2: 11, R3: 400 };
S6.V3 = S6.V - S6.V1 - S6.V2;
S6.I = S6.V3 / S6.R3;
S6.R1 = S6.V1 / S6.I;
S6.R2 = S6.V2 / S6.I;
const S7 = { V: 12, R: [100, 600, 300] };
S7.Req = S7.R[0] + S7.R[1] + S7.R[2];
S7.I = S7.V / S7.Req;
S7.Vk = S7.R.map((r) => S7.I * r);
const S8 = { V: 15, R: [1000, 2000, 3000] };
S8.Req = S8.R[0] + S8.R[1] + S8.R[2];
S8.Vk = S8.R.map((r) => (S8.V * r) / S8.Req);
const S10 = { V: 12, R: [100, 200, 300] };
S10.I = S10.V / 600;
S10.Vnode = S10.I * (S10.R[1] + S10.R[2]);
const S11 = { E: 9, r: 1.5, R: 300 };
S11.I = S11.E / (S11.R + S11.r);
S11.I0 = S11.E / S11.R;
S11.Vt = S11.I * S11.R;
const S12 = { V: 9, n: 3, I: 0.015 };
S12.VR = S12.V - S12.n * VF_RED;
S12.R = S12.VR / S12.I;
S12.P = S12.VR * S12.I;

// ------------------------------------------------------------------ 2.3 sayıları
const P2 = { a: par(220, 220), b: par(330, 330, 330) };
const P3 = { in: 5, o1: 1.2, o2: 2.3 };
P3.o3 = P3.in - P3.o1 - P3.o2;
const P4 = { V: 6, R: [12, 24, 36] };
P4.Ik = P4.R.map((r) => P4.V / r);
P4.I = P4.Ik.reduce((a, b) => a + b, 0);
P4.Req = par(...P4.R);
const P5 = { I: 30, R1: 200, R2: 300 }; // mA
P5.I1 = (P5.I * P5.R2) / (P5.R1 + P5.R2);
P5.I2 = (P5.I * P5.R1) / (P5.R1 + P5.R2);
const P6 = { V: 5, R1: 1000, R2: 4000 };
P6.I1 = (P6.V / P6.R1) * 1000;
P6.I2 = (P6.V / P6.R2) * 1000;
P6.I = P6.I1 + P6.I2;
P6.Req = par(P6.R1, P6.R2);
const P7 = { V: 12, I: 0.5, Ra: 40 };
P7.Ia = P7.V / P7.Ra;
P7.Ib = P7.I - P7.Ia;
P7.Rb = P7.V / P7.Ib;
const P8 = { V: 230, F: 16, P: [2200, 900, 100], extra: 1000 };
P8.I = P8.P.reduce((a, b) => a + b, 0) / P8.V;
P8.I2 = (P8.P.reduce((a, b) => a + b, 0) + P8.extra) / P8.V;
const P10 = { a: 10, b: 1e6 };
P10.R = par(P10.a, P10.b);
const P12 = { V: 6, R: 12, n: 3 };
P12.Rp = P12.R / P12.n;
P12.Ip = P12.V / P12.Rp;
P12.Rs = P12.R * P12.n;
P12.Is = P12.V / P12.Rs;
P12.Vs = P12.Is * P12.R;

// ------------------------------------------------------------------ 2.4 sayıları
const div = (V, R1, R2) => (V * R2) / (R1 + R2);
const B2 = { V: 12, R1: 3300, R2: 1200 };
B2.out = div(B2.V, B2.R1, B2.R2);
const B3 = { V: 5, R1: 1000, R2: 2000 };
B3.out = div(B3.V, B3.R1, B3.R2);
B3.I = B3.V / (B3.R1 + B3.R2);
const B4 = { V: 5, want: 1, R2: 10000, Rstd: 39000 };
B4.R1 = B4.R2 * (B4.V / B4.want - 1);
B4.out = div(B4.V, B4.Rstd, B4.R2);
const B5 = { V: 9, R1: 10000, R2: 4700, RL: 4700 };
B5.out0 = div(B5.V, B5.R1, B5.R2);
B5.Rp = par(B5.R2, B5.RL);
B5.out = div(B5.V, B5.R1, B5.Rp);
const B6 = { V: 9, want: 3.3, R: 10000 };
B6.p = (B6.want / B6.V) * 100;
B6.Rlow = (B6.p / 100) * B6.R;
const B7 = { V: 9, R: 10000, RL: 1000 };
B7.low = B7.R / 2;
B7.Rp = par(B7.low, B7.RL);
B7.out = div(B7.V, B7.R - B7.low, B7.Rp);
const B8 = { Vmax: 14.4, Vn: 12, Vadc: 3.3, R2: 10000, Rstd: 39000 };
B8.R1min = B8.R2 * (B8.Vmax / B8.Vadc - 1);
B8.outMax = div(B8.Vmax, B8.Rstd, B8.R2);
B8.outN = div(B8.Vn, B8.Rstd, B8.R2);
B8.I = (B8.Vmax / (B8.Rstd + B8.R2)) * 1e6; // µA
const B11 = { V: 5, R1: 2200, R2: 3300 };
B11.out = div(B11.V, B11.R1, B11.R2);
B11.I = (B11.V / (B11.R1 + B11.R2)) * 1000;
const B12 = { V: 9, R1: 10000, R2: 4700, RL: 47000 };
B12.out0 = div(B12.V, B12.R1, B12.R2);
B12.out = div(B12.V, B12.R1, par(B12.R2, B12.RL));
B12.k = 1 / (1 + par(B12.R1, B12.R2) / B12.RL);
B12.drop = (1 - B12.out / B12.out0) * 100;

// ------------------------------------------------------------------ 2.5 sayıları
const K2 = { V: 10, R1: 200, R2: 600, R3: 600 };
K2.Rp = par(K2.R2, K2.R3);
K2.Req = K2.R1 + K2.Rp;
K2.I = K2.V / K2.Req;
K2.Vp = K2.I * K2.Rp;
const K3 = { V: 24, R1: 1000, R2: 3000, R3: 6000 };
K3.Rp = par(K3.R2, K3.R3);
K3.Req = K3.R1 + K3.Rp;
K3.I = K3.V / K3.Req;
K3.V1 = K3.I * K3.R1;
K3.Vp = K3.V - K3.V1;
K3.I2 = K3.Vp / K3.R2;
K3.I3 = K3.Vp / K3.R3;
const K4 = { V: 9, A: par(100, 100), B: par(200, 300) };
K4.Req = K4.A + K4.B;
K4.I = K4.V / K4.Req;
K4.VA = K4.I * K4.A;
K4.VB = K4.I * K4.B;
const K5 = { V: 12, R1: 100, R2: 300 };
K5.I = K5.V / (K5.R1 + K5.R2);
K5.V1 = K5.I * K5.R1;
K5.V2 = K5.I * K5.R2;
const K6 = { V: 12, R1: 2000, R2: 6000, R3: 1000, R4: 2000 };
K6.R34 = K6.R3 + K6.R4;
K6.RA = par(K6.R2, K6.R34);
K6.Req = K6.R1 + K6.RA;
K6.I = K6.V / K6.Req;
K6.VA = K6.I * K6.RA;
K6.I2 = K6.VA / K6.R2;
K6.I34 = K6.VA / K6.R34;
K6.V4 = K6.I34 * K6.R4;
const K7 = { V: 15, R1: 1, R2: 2, R3: 3 }; // kΩ
K7.Vx = K7.V / (1 + K7.R1 / K7.R2 + K7.R1 / K7.R3);
K7.Vchk = div(K7.V, K7.R1, par(K7.R2, K7.R3));
const K11 = { V: 12, Vl: 6, Il: 0.5 };
K11.Rl = K11.Vl / K11.Il;
K11.Rs = (K11.V - K11.Vl) / (2 * K11.Il);
K11.Ps = (K11.V - K11.Vl) * 2 * K11.Il;
K11.I1 = K11.V / (K11.Rs + K11.Rl);
K11.Vl1 = K11.I1 * K11.Rl;

// ------------------------------------------------------------------ 2.6 sayıları
const G2 = { V: 12, I: 1.5 };
G2.P = G2.V * G2.I;
const G3 = { R: 220, I: 0.05 };
G3.P = G3.I * G3.I * G3.R;
G3.V = G3.I * G3.R;
const G4 = { V: 12, R: 470 };
G4.P = (G4.V * G4.V) / G4.R;
G4.I = G4.V / G4.R;
const G5 = { P: 1500, h: 4, d: 30, tl: 3 };
G5.kWh = (G5.P / 1000) * G5.h * G5.d;
G5.cost = G5.kWh * G5.tl;
const G6 = { V: 12, I: 0.02, Rstd: 560 };
G6.VR = G6.V - VF_RED;
G6.R = G6.VR / G6.I;
G6.Istd = G6.VR / G6.Rstd;
G6.P = G6.VR * G6.Istd;
const G7 = { V: 12, P: 6, V2: 6 };
G7.R = (G7.V * G7.V) / G7.P;
G7.I = G7.P / G7.V;
G7.P2 = (G7.V2 * G7.V2) / G7.R;
const G8 = { P: 1000, Va: 50, Vb: 200, Rc: 0.2 };
G8.Ia = G8.P / G8.Va;
G8.Ib = G8.P / G8.Vb;
G8.La = G8.Ia * G8.Ia * G8.Rc;
G8.Lb = G8.Ib * G8.Ib * G8.Rc;
const G11 = { R: 1000, I: 0.02, rating: 0.25 };
G11.P = G11.I * G11.I * G11.R;
const G12 = { V: 5, P: 1, Rstd: 27 };
G12.R = (G12.V * G12.V) / G12.P;
G12.Pstd = (G12.V * G12.V) / G12.Rstd;
G12.I = (G12.V / G12.Rstd) * 1000;

// ------------------------------------------------------------------ şekiller
const FIG_OHM = plot({
  series: [
    { fn: (v) => (v / 100) * 1000, label: 'R = 100 Ω' },
    { fn: (v) => (v / 220) * 1000, label: 'R = 220 Ω', color: '#f59e0b' },
    { fn: (v) => (v / 470) * 1000, label: 'R = 470 Ω', color: '#22c55e' },
  ],
  x0: 0,
  x1: 12,
  y0: 0,
  y1: 120,
  xlabel: 'Gerilim (V)',
  ylabel: 'Akım (mA)',
});
const FIG_SERI = loopSketch(
  [
    { kind: 'resistor', label: 'R1 100 Ω' },
    { kind: 'resistor', label: 'R2 200 Ω' },
    { kind: 'resistor', label: 'R3 300 Ω' },
  ],
  '12 V',
  { meter: 'I aynı' },
);
const FIG_PAR = sketch(
  `${ARROW_DEF}${sym.battery(40, 90, '6 V')}${sym.wire([[40, 65], [40, 30], [300, 30]])}${sym.wire([[40, 115], [40, 150], [300, 150]])}${[130, 210, 290].map((x, i) => `${sym.wire([[x, 30], [x, 65]])}${sym.lamp(x, 90, `L${i + 1}`)}${sym.wire([[x, 102], [x, 150]])}${sym.dot(x, 30)}${sym.dot(x, 150)}`).join('')}${sym.arrow(60, 22, 110, 22, 'I toplam')}`,
  330,
  170,
);
const FIG_DIV = sketch(
  `${sym.battery(50, 90, 'Vg')}${sym.wire([[50, 65], [50, 20], [160, 20], [160, 30]])}${sym.resistor(160, 55, 'R1', true)}${sym.wire([[160, 80], [160, 100]])}${sym.resistor(160, 125, 'R2', true)}${sym.wire([[160, 150], [160, 160], [50, 160], [50, 115]])}${sym.dot(160, 90)}${sym.wire([[160, 90], [260, 90]])}${sym.dot(260, 90)}${sym.text(280, 94, 'Vç', 'sk-t')}${sym.ground(160, 160)}`,
  320,
  185,
);
const mixFig = (src, r1, r2, r3) =>
  sketch(
    `${ARROW_DEF}${sym.battery(40, 95, src)}${sym.wire([[40, 70], [40, 30], [70, 30]])}${sym.resistor(110, 30, r1)}${sym.wire([[135, 30], [200, 30]])}${sym.dot(200, 30)}${sym.wire([[200, 30], [200, 50]])}${sym.wire([[200, 30], [290, 30], [290, 50]])}${sym.resistor(200, 85, r2, true)}${sym.resistor(290, 85, r3, true)}${sym.wire([[200, 110], [200, 150]])}${sym.wire([[290, 110], [290, 150], [40, 150], [40, 120]])}${sym.dot(200, 150)}`,
    340,
    170,
  );
const FIG_MIX = mixFig('12 V', 'R1 100 Ω', 'R2 300', 'R3 600');
const FIG_K3 = mixFig(`${K3.V} V`, `R1 ${K3.R1 / 1000} kΩ`, `R2 ${K3.R2 / 1000}k`, `R3 ${K3.R3 / 1000}k`);
const FIG_K6 = sketch(
  `${sym.battery(40, 95, `${K6.V} V`)}${sym.wire([[40, 70], [40, 30], [70, 30]])}${sym.resistor(110, 30, 'R1 2 kΩ')}${sym.wire([[135, 30], [200, 30]])}${sym.dot(200, 30)}${sym.text(200, 20, 'A')}${sym.wire([[200, 30], [200, 60]])}${sym.resistor(200, 95, 'R2 6k', true)}${sym.wire([[200, 120], [200, 160]])}${sym.wire([[200, 30], [270, 30]])}${sym.resistor(310, 30, 'R3 1 kΩ')}${sym.wire([[335, 30], [360, 30], [360, 60]])}${sym.resistor(360, 95, 'R4 2k', true)}${sym.wire([[360, 120], [360, 160], [40, 160], [40, 120]])}${sym.dot(200, 160)}${sym.ground(40, 160)}`,
  400,
  185,
);
const FIG_GUC = plot({
  series: [{ fn: (v) => (v * v) / 100, label: 'P (W), R = 100 Ω' }],
  x0: 0,
  x1: 12,
  y0: 0,
  y1: 1.5,
  xlabel: 'Gerilim (V)',
  ylabel: 'Güç (W)',
  hlines: [{ y: 0.25, label: '¼ W sınırı' }],
});

export default {
  level: 2,
  lessons: [
    // ================================================================== 2.1
    {
      id: 'l2-ohm',
      intro: [
        { h: 'Konu özeti: Ohm yasası' },
        { p: 'Georg Simon Ohm 1827’de bir iletkenden geçen akımın uçlarındaki gerilimle **doğru orantılı** olduğunu deneyle buldu; orantı sabiti iletkenin **direncidir**. Gerilim (V) yükü iten “basınç farkı”, akım (I) saniyede geçen yük, direnç (R) malzemenin akıma karşı koymasıdır.' },
        { formula: 'V = I · R    ⇔    I = V / R    ⇔    R = V / I', where: 'V: gerilim (V) · I: akım (A) · R: direnç (Ω)' },
        { p: '**Doğru orantı:** direnç sabitken gerilimi kaç katına çıkarırsan akım da o kadar katına çıkar. Gerilim sabitken akım dirençle **ters** orantılıdır: direnç iki katına çıkarsa akım yarıya iner. Bir direncin I–V grafiği sıfırdan geçen bir doğrudur; eğimi 1/R’dir: dik doğru küçük direnç demektir.' },
        { fig: FIG_OHM, caption: 'Üç direncin I–V doğruları. Hepsi sıfırdan geçer; eğim = 1/R.' },
        { box: 'tip', title: 'Birim kısayolu', text: 'Hesapta ya hepsini temel birime (V, A, Ω) çevir ya da **V = mA × kΩ** kısayolunu kullan: 3 mA × 2 kΩ = 6 V; 9 V / 4,5 kΩ = 2 mA.' },
        { p: '**LED’e seri direnç:** LED omik değildir; üzerinde akımdan neredeyse bağımsız bir gerilim düşer (kırmızıda ≈ 1,9 V, mavide ≈ 3 V, tipik). Ohm yasası LED’e değil, seri dirence uygulanır: direncin üzerinde kalan gerilim, istenen akıma bölünür. Sonuç E12 gibi bir standart değere yuvarlanır ve gerçek akım yeniden hesaplanır.' },
        { formula: 'R = (V_kaynak − V_LED) / I_LED', where: 'V_kaynak: besleme · V_LED: LED’in ileri yön gerilimi · I_LED: istenen akım (ör. 10–20 mA)' },
        { box: 'mistake', text: 'Ampermetreyi parçaya paralel bağlamak: iç direnci çok küçük olduğu için akımın neredeyse hepsi ampermetreden geçer, kaynağa bağlanırsa kısa devre olur. Ampermetre seri, voltmetre paralel bağlanır. Bir de mA ile kΩ’u karıştırıp 1000 kat hatalı sonuç bulmak çok yaygındır.' },
        { box: 'note', text: 'Ohm yasası dirençler gibi **omik** (doğrusal) parçalar için geçerlidir. Ampul flamanı, diyot ve LED’de direnç akımla değişir; gerçek bir ampulün flamanı ısındıkça direnci artar.' },
        { recap: ['V = I · R; ikisi biliniyorsa üçüncüsü bulunur.', 'R sabitken I ∝ V; I–V grafiği eğimi 1/R olan doğru.', 'LED devresinde Ohm yasası seri dirence uygulanır.', 'mA × kΩ = V.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Ohm yasasındaki “doğru orantı” ne demektir? Direnç sabitken gerilim üç katına çıkarsa, gerilim sabitken direnç üç katına çıkarsa akım ne olur?',
          solution: [
            'Doğru orantı: iki büyüklüğün oranı sabittir; biri kaç katına çıkarsa diğeri de o kadar katına çıkar. Ohm yasasında I / V = 1 / R sabittir (R değişmedikçe).',
            'R sabit, V üç katı → I = V / R da üç katına çıkar.',
            'V sabit, R üç katı → I = V / R üçte birine iner (akım dirençle ters orantılıdır).',
          ],
          answer: 'V × 3 → I × 3; R × 3 → I ÷ 3.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${O2.V} V’luk bir kaynağa ${O2.R} Ω’luk bir direnç bağlanıyor. Akım kaç mA’dir?`,
          given: [`V = ${O2.V} V`, `R = ${O2.R} Ω`],
          solution: [`I = V / R = ${O2.V} / ${O2.R} ≈ ${fmt(O2.I, 5)} A.`, `mA’e çevir: × 1000 ≈ ${fmt(O2.I * 1000, 1)} mA.`],
          answer: `≈ ${fmt(O2.I * 1000, 1)} mA`,
          verify: [[O2.I * 1000, 12000 / 470, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${fmt(O3.R / 1000, 1)} kΩ’luk bir dirençten ${fmt(O3.I * 1000, 0)} mA geçiyor. Direncin uçlarındaki gerilim kaç volttur? Sonucu “mA × kΩ” kısayoluyla da bul.`,
          given: [`R = ${fmt(O3.R / 1000, 1)} kΩ`, `I = ${fmt(O3.I * 1000, 0)} mA`],
          solution: [`Temel birimlerle: V = I · R = ${fmt(O3.I, 3)} A × ${O3.R} Ω = ${fmt(O3.V, 1)} V.`, `Kısayol: ${fmt(O3.I * 1000, 0)} mA × ${fmt(O3.R / 1000, 1)} kΩ = ${fmt(O3.V, 1)} V (mili ve kilo birbirini götürür).`],
          answer: `${fmt(O3.V, 1)} V`,
          verify: [[O3.V, 2 * 4.7, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir parçanın uçlarına ${O4.V} V uygulanınca ${fmt(O4.I * 1000, 0)} mA akıyor. Parçanın direnci kaç ohmdur?`,
          given: [`V = ${O4.V} V`, `I = ${fmt(O4.I * 1000, 0)} mA`],
          solution: [`R = V / I.`, `I = ${fmt(O4.I * 1000, 0)} mA = ${fmt(O4.I, 3)} A.`, `R = ${O4.V} / ${fmt(O4.I, 3)} = ${fmt(O4.R, 0)} Ω.`],
          answer: `${fmt(O4.R, 0)} Ω`,
          verify: [[O4.R, 200, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${O5.V} V’luk bir kaynaktan ${fmt(O5.I * 1000, 0)} mA çekilmesini istiyorsun. Kaç ohmluk direnç gerekir? Rafta yalnız ${O5.Rstd} Ω varsa akım kaç mA olur?`,
          given: [`V = ${O5.V} V`, `I = ${fmt(O5.I * 1000, 0)} mA`, `R_raf = ${O5.Rstd} Ω`],
          solution: [`R = V / I = ${O5.V} / ${fmt(O5.I, 2)} = ${fmt(O5.R, 0)} Ω.`, `${O5.Rstd} Ω ile: I = ${O5.V} / ${O5.Rstd} ≈ ${fmt(O5.Istd * 1000, 2)} mA.`, 'Direnç %10 büyük olduğu için akım yaklaşık %9 azaldı (I ∝ 1/R).'],
          answer: `${fmt(O5.R, 0)} Ω; ${O5.Rstd} Ω ile ≈ ${fmt(O5.Istd * 1000, 1)} mA`,
          verify: [
            [O5.R, 300, 0.001],
            [O5.Istd * 1000, 9000 / 330, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Bir direncin I–V grafiğinde iki nokta okunuyor: (${O6.V1} V; ${fmt(O6.I1 * 1000, 0)} mA) ve (${O6.V2} V; ${fmt(O6.I2 * 1000, 0)} mA). Doğrunun eğimini ve direnci bul. Doğru sıfırdan geçiyor mu?`,
          given: [`(${O6.V1} V; ${fmt(O6.I1 * 1000, 0)} mA)`, `(${O6.V2} V; ${fmt(O6.I2 * 1000, 0)} mA)`],
          hint: 'Eğim = ΔI / ΔV = 1 / R.',
          solution: [
            `ΔI = ${fmt(O6.I2 * 1000, 0)} − ${fmt(O6.I1 * 1000, 0)} = ${fmt((O6.I2 - O6.I1) * 1000, 0)} mA; ΔV = ${O6.V2} − ${O6.V1} = ${O6.V2 - O6.V1} V.`,
            `Eğim = ${fmt((O6.I2 - O6.I1) * 1000, 0)} mA / ${O6.V2 - O6.V1} V = ${fmt(O6.G * 1000, 0)} mA/V = ${fmt(O6.G, 3)} A/V.`,
            `R = 1 / eğim = 1 / ${fmt(O6.G, 3)} = ${fmt(O6.R, 0)} Ω.`,
            `Sağlama: ${O6.V1} V / ${fmt(O6.R, 0)} Ω = ${fmt((O6.V1 / O6.R) * 1000, 0)} mA ✓; noktalar I = V / R’yi sağladığı için doğru sıfırdan geçer (omik parça).`,
          ],
          answer: `Eğim ${fmt(O6.G * 1000, 0)} mA/V; R = ${fmt(O6.R, 0)} Ω`,
          verify: [[O6.R, O6.V1 / O6.I1, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${fmt(O7.Vs, 1)} V’luk bir mikrodenetleyici çıkışından kırmızı bir LED’i (≈ ${fmt(O7.Vf, 1)} V) ${fmt(O7.I * 1000, 0)} mA ile yakmak istiyorsun. Seri direnç kaç ohm olmalı? E12 dizisinden ${O7.Rstd} Ω seçersen akım ne olur?`,
          given: [`V_kaynak = ${fmt(O7.Vs, 1)} V`, `V_LED ≈ ${fmt(O7.Vf, 1)} V`, `I = ${fmt(O7.I * 1000, 0)} mA`],
          solution: [
            `Dirence kalan gerilim: ${fmt(O7.Vs, 1)} − ${fmt(O7.Vf, 1)} = ${fmt(O7.Vs - O7.Vf, 1)} V.`,
            `R = ${fmt(O7.Vs - O7.Vf, 1)} / ${fmt(O7.I, 3)} = ${fmt(O7.R, 0)} Ω.`,
            `${fmt(O7.R, 0)} Ω standart değil; büyük olan ${O7.Rstd} Ω seçilir (akım biraz azalır, güvenli taraf).`,
            `I = ${fmt(O7.Vs - O7.Vf, 1)} / ${O7.Rstd} ≈ ${fmt(O7.Istd * 1000, 2)} mA.`,
          ],
          answer: `${fmt(O7.R, 0)} Ω hesap; ${O7.Rstd} Ω ile ≈ ${fmt(O7.Istd * 1000, 1)} mA`,
          verify: [
            [O7.R, 140, 0.001],
            [O7.Istd * 1000, 1400 / 150, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${O8.Vs} V’luk bir pilden mavi bir LED’i (tipik ≈ ${fmt(O8.Vf, 1)} V) yaklaşık ${fmt(O8.I * 1000, 0)} mA ile yakacaksın. Seri direnci hesapla. E12’deki komşu değerler ${O8.Ra} Ω ve ${O8.Rb} Ω ile akımları bul ve birini gerekçeyle seç (LED’in sürekli akım sınırı 20 mA).`,
          given: [`V = ${O8.Vs} V`, `V_LED ≈ ${fmt(O8.Vf, 1)} V`, `I = ${fmt(O8.I * 1000, 0)} mA`, 'I_maks = 20 mA'],
          solution: [
            `Dirence kalan: ${O8.Vs} − ${fmt(O8.Vf, 1)} = ${fmt(O8.Vs - O8.Vf, 1)} V; R = ${fmt(O8.Vs - O8.Vf, 1)} / ${fmt(O8.I, 3)} = ${fmt(O8.R, 0)} Ω.`,
            `${O8.Ra} Ω: I = ${fmt(O8.Vs - O8.Vf, 1)} / ${O8.Ra} ≈ ${fmt(O8.Ia * 1000, 1)} mA.`,
            `${O8.Rb} Ω: I = ${fmt(O8.Vs - O8.Vf, 1)} / ${O8.Rb} ≈ ${fmt(O8.Ib * 1000, 1)} mA.`,
            `İkisi de 20 mA sınırının altında. ${O8.Ra} Ω hedefe daha yakın (${fmt(O8.Ia * 1000, 1)} mA); pil zamanla zayıflayacağı ve LED gerilimi örnekten örneğe değiştiği için bu marj yeterlidir. Pil ömrü öncelikliyse ${O8.Rb} Ω da kabul edilebilir.`,
          ],
          answer: `R = ${fmt(O8.R, 0)} Ω; ${O8.Ra} Ω → ${fmt(O8.Ia * 1000, 1)} mA (seçim), ${O8.Rb} Ω → ${fmt(O8.Ib * 1000, 1)} mA`,
          verify: [
            [O8.R, 400, 0.001],
            [O8.Ia * 1000, 6000 / 390, 0.001],
          ],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Ohm yasası neden LED’in kendisine uygulanamaz da seri direncine uygulanır? “Omik” ve “omik olmayan” parça farkını açıkla.',
          solution: [
            '**Omik** parçada (direnç) akım gerilimle doğru orantılıdır; R = V / I gerilimden bağımsız sabit bir sayıdır ve I–V grafiği sıfırdan geçen bir doğrudur.',
            '**Omik olmayan** parçada bu oran sabit değildir. LED belirli bir eşik geriliminin altında neredeyse hiç akım geçirmez; eşiği geçince küçük bir gerilim artışı akımı çok büyütür. Üzerindeki gerilim geniş bir akım aralığında yaklaşık sabit kalır (kırmızıda ≈ 1,9 V).',
            'Bu yüzden LED için tek bir R değeri yazılamaz. Ama seri direnç omiktir: üzerine düşen gerilim (V_kaynak − V_LED) bilindiği için I = V_R / R ile akım belirlenir. Direnç akımı sınırlayan parçadır.',
          ],
          answer: 'LED’in V/I oranı sabit değildir (omik değil); seri direnç omiktir ve akımı o belirler.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: `Bir ampulle yapılan ölçümler: ${O10.map((o) => `${o.v} V’ta ${fmt(o.i * 1000, 0)} mA`).join(', ')}. Her ölçüm için R = V / I’yı hesapla ve sonucu yorumla. Ampul omik bir parça mıdır?`,
          given: O10.map((o) => `V = ${o.v} V, I = ${fmt(o.i * 1000, 0)} mA`),
          solution: [
            ...O10.map((o) => `${o.v} V / ${fmt(o.i, 2)} A = ${fmt(o.r, 1)} Ω.`),
            'Direnç gerilimle artıyor; I–V eğrisi doğru değil, giderek yatıklaşan bir eğri.',
            'Neden: flamandan geçen güç arttıkça flaman ısınır; metalin direnci sıcaklıkla artar. Ampul omik değildir; Ohm yasası her an için R = V / I tanımı olarak kullanılabilir ama R sabit değildir.',
          ],
          answer: `R: ${O10.map((o) => `${fmt(o.r, 1)} Ω`).join(' → ')}; ısınan flaman yüzünden artıyor, omik değil.`,
          verify: [[O10[2].r, 100 / 3, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci 6 V’luk kaynağa bağlı 220 Ω’luk direncin akımını ölçmek için ampermetreyi (iç direnci 0,01 Ω) direncin iki ucuna **paralel** bağlıyor. Ne olur? Doğru bağlantıyı ve nedenini açıkla.',
          solution: [
            'Ampermetre dirence paralel bağlanınca iki yol oluşur: 220 Ω ve 0,01 Ω. Paralel yollarda gerilim aynıdır, akım direnç oranıyla ters bölünür: ampermetreden direncin akımının 220 / 0,01 = 22 000 katı geçer.',
            'Pratikte ampermetre kaynağın uçlarını neredeyse dirençsiz bir yolla birleştirmiş olur: kısa devre. Akımı yalnız kaynağın ve kabloların iç direnci sınırlar; gerçek bir multimetrenin sigortası atar.',
            'Direncin uçlarında gerilim neredeyse sıfıra iner; direnç “ölçülmek isterken” devreden çıkarılmış olur.',
            'Doğrusu: devre bir noktadan açılır, ampermetre araya seri konur; böylece direncin akımı ampermetrenin içinden geçer ve 0,01 Ω toplam 220 Ω’a göre ihmal edilebilir (≈ 6 / 220 ≈ 27 mA okunur).',
          ],
          answer: 'Paralel ampermetre kısa devre yapar ve sigortasını attırır; ampermetre seri bağlanmalı.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Elinde değeri bilinmeyen bir direnç, ayarlı bir güç kaynağı, bir ampermetre ve bir voltmetre var. Ohm yasasını kullanarak direnci en doğru biçimde bulmak için bir deney tasarla: bağlantı şeması, ölçüm adımları, verilerin nasıl işleneceği ve olası hata kaynakları.',
          solution: [
            '**Bağlantı:** kaynak → bilinmeyen direnç → ampermetre (seri) → kaynak; voltmetre direncin iki ucuna paralel.',
            '**Adımlar:** gerilimi küçükten başlayarak (ör. 1, 2, 3, 4, 5 V) adım adım artır; her adımda V ve I’yı tabloya yaz. Direncin anma gücünü aşmamak için P = V · I’yı kontrol et.',
            '**İşleme:** noktaları I–V grafiğine çiz; en iyi doğruyu geçir. Eğim = 1/R, yani R = 1 / eğim. Tek ölçüm yerine eğim kullanmak rastgele okuma hatalarını ortalar; doğrunun sıfırdan geçmesi parçanın omik olduğunu doğrular.',
            '**Hata kaynakları:** aletlerin iç dirençleri (voltmetre küçük bir akım çeker, ampermetre küçük bir gerilim düşürür), okuma çözünürlüğü, uzun süre ölçümde direncin ısınması. Küçük dirençlerde voltmetreyi doğrudan direncin uçlarına bağlamak ampermetrenin düşümünü dışarıda bırakır.',
            'Değerlendirme: doğru seri/paralel bağlantı, birden çok ölçüm ve grafikle eğim, güç sınırı, hata kaynaklarının farkındalığı.',
          ],
          answer: 'Seri ampermetre + paralel voltmetre; birkaç gerilimde ölç, I–V doğrusunun eğiminden R = 1/eğim.',
        },
      ],
    },

    // ================================================================== 2.2
    {
      id: 'l2-seri',
      intro: [
        { h: 'Konu özeti: seri devre ve KGY' },
        { p: 'Parçalar **tek bir yol** üzerinde art arda dizilirse **seri** bağlıdır. Akımın başka gidecek yeri yoktur; yük yolda birikmez ve kaybolmaz; bu yüzden **her parçadan aynı akım** geçer. Dirençler boyunca azalan şey akım değil, düğümlerin gerilimidir.' },
        { p: '**Eşdeğer direnç**, bir grubun yerine konduğunda kaynağın aynı akımı vermesini sağlayan tek dirençtir. Her direnç Vₖ = I · Rₖ ister; toplam V = I · (R₁ + R₂ + …). Parantezin içi eşdeğerdir; seri eşdeğer en büyük dirençten de büyüktür.' },
        { formula: 'R_eş = R₁ + R₂ + R₃ + …', where: 'Seri dirençler toplanır.' },
        { p: '**Kirchhoff’un Gerilim Yasası (KGY):** kapalı bir döngüde kaynak gerilimi, parçalardaki gerilim düşümlerinin toplamına eşittir. Enerjinin korunumudur: döngüyü dolaşan bir yük, kaynakta kazandığı enerjiyi dirençlerde bırakır ve başladığı noktaya aynı potansiyelle döner.' },
        { formula: 'V_kaynak = V₁ + V₂ + V₃     ·     Vₖ = V_kaynak · Rₖ / R_eş', where: 'Her direnç, toplam direnç içindeki payı kadar gerilim alır; büyük direnç büyük pay.' },
        { fig: FIG_SERI, caption: 'Dersin devresi: 12 V, 100 + 200 + 300 = 600 Ω → 20 mA; düşümler 2 V, 4 V, 6 V, toplam 12 V.' },
        { box: 'mistake', text: '“Akım ilk dirençte azalır” sanmak: ampermetreyi döngünün neresine koyarsan koy aynı akımı okursun. Gerilimi yanlış iki nokta arasında ölçmek de yaygındır: bir prob kaynağın − ucundaysa birden fazla direncin toplam düşümünü ölçersin.' },
        { box: 'note', text: 'Seri bağlantının zayıf yanı: bir parça koparsa tek yol kesilir ve hepsi durur (eski yılbaşı ampulleri). Bir parçanın değeri değişince tüm parçaların akımı ve gerilimi değişir. Gerçek pilin iç direnci de döngüde seri bir direnç gibi davranır.' },
        { recap: ['Seri: tek yol, aynı akım.', 'R_eş = R₁ + R₂ + …', 'KGY: düşümlerin toplamı = kaynak gerilimi.', 'Vₖ = I · Rₖ; gerilim dirençle orantılı paylaşılır.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Seri bir devrede neden akım her parçada aynıdır? Peki gerilim neden parçalar arasında paylaşılır?',
          solution: [
            'Seri devrede tek yol vardır. Yük yolda birikmez ve yok olmaz: birinci dirençten saniyede ne kadar yük çıkıyorsa ikinciye o kadar girer. Bu yüzden akım her yerde aynıdır.',
            'Her coulomb, kaynakta kazandığı enerjiyi döngü boyunca dirençlerde parça parça bırakır. Bir dirençte bırakılan enerji/yük o direncin gerilimidir: Vₖ = I · Rₖ. Akım aynı olduğu için büyük direnç büyük pay alır; payların toplamı kaynak gerilimidir (KGY).',
          ],
          answer: 'Tek yol olduğu ve yük birikmediği için akım aynı; gerilim Vₖ = I · Rₖ ile dirençlere paylaşılır.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${S2.map((r) => `${fmt(r / 1000, 1)} kΩ`).join(', ')} dirençleri seri bağlanıyor. Eşdeğer direnç nedir?`,
          solution: [`Seri dirençler toplanır: ${S2.join(' + ')} = ${S2.R} Ω.`, `= ${fmt(S2.R / 1000, 1)} kΩ; en büyük direnç olan 4,7 kΩ’dan büyük ✓.`],
          answer: `${fmt(S2.R / 1000, 1)} kΩ`,
          verify: [[S2.R, 7900, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${S3.V} V’luk bir kaynağa R1 = ${S3.R1} Ω ve R2 = ${S3.R2} Ω seri bağlı. Akımı ve her direncin gerilimini bul; KGY ile sağla.`,
          given: [`V = ${S3.V} V`, `R1 = ${S3.R1} Ω`, `R2 = ${S3.R2} Ω`],
          fig: loopSketch([{ kind: 'resistor', label: `R1 ${S3.R1} Ω` }, { kind: 'resistor', label: `R2 ${S3.R2} Ω` }], `${S3.V} V`),
          solution: [
            `R_eş = ${S3.R1} + ${S3.R2} = ${S3.R1 + S3.R2} Ω.`,
            `I = ${S3.V} / ${S3.R1 + S3.R2} = ${fmt(S3.I * 1000, 2)} mA.`,
            `V1 = ${fmt(S3.I * 1000, 2)} mA × ${S3.R1} Ω = ${fmt(S3.V1, 4)} V; V2 = ${fmt(S3.V2, 4)} V.`,
            `KGY: ${fmt(S3.V1, 4)} + ${fmt(S3.V2, 4)} = ${fmt(S3.V1 + S3.V2, 0)} V ✓`,
          ],
          answer: `I = ${fmt(S3.I * 1000, 2)} mA; V1 ≈ ${fmt(S3.V1, 2)} V, V2 ≈ ${fmt(S3.V2, 2)} V`,
          verify: [
            [S3.I * 1000, 6.25, 0.001],
            [S3.V2, (5 * 470) / 800, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${S4.V} V’a R1 = ${S4.R[0]} Ω, R2 = ${S4.R[1]} Ω, R3 = ${S4.R[2]} Ω seri bağlı. Akımı ve üç direncin gerilimini bul. En büyük gerilim hangi dirençtedir?`,
          given: [`V = ${S4.V} V`, ...S4.R.map((r, k) => `R${k + 1} = ${r} Ω`)],
          solution: [
            `R_eş = ${S4.R.join(' + ')} = ${S4.Req} Ω.`,
            `I = ${S4.V} / ${S4.Req} ≈ ${fmt(S4.I * 1000, 2)} mA.`,
            ...S4.Vk.map((v, k) => `V${k + 1} = I × ${S4.R[k]} ≈ ${fmt(v, 2)} V.`),
            `Toplam: ${S4.Vk.map((v) => fmt(v, 2)).join(' + ')} = ${fmt(S4.Vk[0] + S4.Vk[1] + S4.Vk[2], 0)} V ✓. En büyük gerilim en büyük dirençte (R1 = ${S4.R[0]} Ω).`,
          ],
          answer: `I ≈ ${fmt(S4.I * 1000, 2)} mA; V1 ≈ ${fmt(S4.Vk[0], 2)} V, V2 ≈ ${fmt(S4.Vk[1], 2)} V, V3 = ${fmt(S4.Vk[2], 2)} V`,
          verify: [
            [S4.Vk[2], (12 * 300) / 900, 0.001],
            [S4.Vk[0], (12 * 400) / 900, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${S5.V} V’luk bir kaynağa R1 = ${S5.R1} Ω ve değeri bilinmeyen R2 seri bağlı. Ampermetre ${fmt(S5.I * 1000, 0)} mA gösteriyor. R2 kaç ohmdur, uçlarındaki gerilim kaç volttur?`,
          given: [`V = ${S5.V} V`, `R1 = ${S5.R1} Ω`, `I = ${fmt(S5.I * 1000, 0)} mA`],
          solution: [
            `Toplam direnç: R_eş = V / I = ${S5.V} / ${fmt(S5.I, 2)} = ${fmt(S5.Req, 0)} Ω.`,
            `R2 = R_eş − R1 = ${fmt(S5.Req, 0)} − ${S5.R1} = ${fmt(S5.R2, 0)} Ω.`,
            `V2 = I · R2 = ${fmt(S5.I, 2)} × ${fmt(S5.R2, 0)} = ${fmt(S5.V2, 0)} V. Sağlama: V1 = ${fmt(S5.V1, 0)} V; ${fmt(S5.V1, 0)} + ${fmt(S5.V2, 0)} = ${S5.V} V ✓`,
          ],
          answer: `R2 = ${fmt(S5.R2, 0)} Ω, V2 = ${fmt(S5.V2, 0)} V`,
          verify: [
            [S5.R2, 300, 0.001],
            [S5.V2, S5.V - S5.I * S5.R1, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${S6.V} V’luk bir kaynağa üç direnç seri bağlı. Voltmetre R1’de ${S6.V1} V, R2’de ${S6.V2} V gösteriyor. R3 = ${S6.R3} Ω olduğuna göre R3’ün gerilimi, devre akımı, R1 ve R2 nedir?`,
          given: [`V = ${S6.V} V`, `V1 = ${S6.V1} V`, `V2 = ${S6.V2} V`, `R3 = ${S6.R3} Ω`],
          hint: 'Önce KGY, sonra R3’ten akım; akım her dirençte aynı.',
          solution: [
            `KGY: V3 = ${S6.V} − ${S6.V1} − ${S6.V2} = ${S6.V3} V.`,
            `I = V3 / R3 = ${S6.V3} / ${S6.R3} = ${fmt(S6.I * 1000, 0)} mA.`,
            `R1 = ${S6.V1} / ${fmt(S6.I, 2)} = ${fmt(S6.R1, 0)} Ω; R2 = ${S6.V2} / ${fmt(S6.I, 2)} = ${fmt(S6.R2, 0)} Ω.`,
            `Sağlama: R_eş = ${fmt(S6.R1 + S6.R2 + S6.R3, 0)} Ω; ${S6.V} / ${fmt(S6.R1 + S6.R2 + S6.R3, 0)} = ${fmt((S6.V / (S6.R1 + S6.R2 + S6.R3)) * 1000, 0)} mA ✓`,
          ],
          answer: `V3 = ${S6.V3} V, I = ${fmt(S6.I * 1000, 0)} mA, R1 = ${fmt(S6.R1, 0)} Ω, R2 = ${fmt(S6.R2, 0)} Ω`,
          verify: [
            [S6.I, S6.V / (S6.R1 + S6.R2 + S6.R3), 0.001],
            [S6.R2, 550, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Dersin devresinde (12 V; 100, 200, 300 Ω) R2’nin değeri ${S7.R[1]} Ω’a çıkarılıyor. Yeni akımı ve üç gerilimi bul. R1’in gerilimi neden azaldı?`,
          given: [`V = ${S7.V} V`, ...S7.R.map((r, k) => `R${k + 1} = ${r} Ω`)],
          solution: [
            `R_eş = ${S7.R.join(' + ')} = ${S7.Req} Ω; I = ${S7.V} / ${S7.Req} = ${fmt(S7.I * 1000, 0)} mA (önce 20 mA’di).`,
            ...S7.Vk.map((v, k) => `V${k + 1} = ${fmt(S7.I * 1000, 0)} mA × ${S7.R[k]} Ω = ${fmt(v, 1)} V.`),
            `KGY: ${S7.Vk.map((v) => fmt(v, 1)).join(' + ')} = ${fmt(S7.Vk[0] + S7.Vk[1] + S7.Vk[2], 0)} V ✓.`,
            'R1 değişmedi ama akım azaldığı için V1 = I · R1 de azaldı (2 V → 1,2 V). Seri devrede bir parçanın değişmesi hepsini etkiler.',
          ],
          answer: `I = ${fmt(S7.I * 1000, 0)} mA; V1 = ${fmt(S7.Vk[0], 1)} V, V2 = ${fmt(S7.Vk[1], 1)} V, V3 = ${fmt(S7.Vk[2], 1)} V`,
          verify: [
            [S7.Vk[1], (12 * 600) / 1000, 0.001],
            [S7.I * 1000, 12, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${S8.V} V’luk bir kaynağa ${S8.R.map((r) => `${r / 1000} kΩ`).join(', ')} seri bağlı. Akımı hiç hesaplamadan, “pay kısayolu” ile her direncin gerilimini bul.`,
          given: [`V = ${S8.V} V`, ...S8.R.map((r, k) => `R${k + 1} = ${r / 1000} kΩ`)],
          hint: 'Vₖ = V · Rₖ / R_eş.',
          solution: [
            `R_eş = ${S8.R.map((r) => r / 1000).join(' + ')} = ${S8.Req / 1000} kΩ.`,
            ...S8.Vk.map((v, k) => `V${k + 1} = ${S8.V} × ${S8.R[k] / 1000} / ${S8.Req / 1000} = ${fmt(v, 1)} V.`),
            `Toplam ${fmt(S8.Vk[0] + S8.Vk[1] + S8.Vk[2], 1)} V ✓. Kısayolun gerekçesi: Vₖ = I · Rₖ ve I = V / R_eş birleştirilince Vₖ = V · Rₖ / R_eş.`,
          ],
          answer: `${S8.Vk.map((v) => `${fmt(v, 1)} V`).join(', ')}`,
          verify: [[S8.Vk[2], (S8.V / (S8.Req / 1000)) * 3, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Eski tip yılbaşı ampul dizilerinde bir ampul yanınca bütün dizi neden sönerdi? Aynı dizide bir ampulün yerine kısa devre (tel) konsaydı diğer ampuller için ne olurdu?',
          solution: [
            'Ampuller seriydi: akım tek bir yoldan, hepsinin içinden sırayla geçer. Bir flaman koptuğunda yol açılır; akım her yerde sıfır olur ve bütün dizi söner.',
            'Bir ampulün yerine tel konursa R_eş o ampulün direnci kadar azalır; akım artar. Kaynak gerilimi artık daha az ampule paylaşılır, her birinin gerilimi ve gücü yükselir: kalan ampuller daha parlak yanar, anma değerlerini aşıp daha çabuk bozulabilir.',
          ],
          answer: 'Seri tek yol koptuğu için hepsi söner; birini kısa devre etmek diğerlerinin gerilimini ve akımını artırır.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: `Dersin devresinde (12 V; R1 = 100, R2 = 200, R3 = 300 Ω) bir öğrenci voltmetrenin siyah probunu pilin − ucuna, kırmızı probunu R1 ile R2’nin birleştiği noktaya koyuyor ve ${fmt(S10.Vnode, 0)} V okuyor. “R2’nin gerilimi 4 V olmalıydı, voltmetre bozuk” diyor. Yorumla.`,
          solution: [
            'Voltmetre iki probun dokunduğu noktalar arasındaki farkı gösterir. Probların arasında yalnız R2 değil, R2 ve R3 birlikte vardır.',
            `Okunan değer V2 + V3 = ${fmt(S10.I * S10.R[1], 0)} + ${fmt(S10.I * S10.R[2], 0)} = ${fmt(S10.Vnode, 0)} V’tur; aynı zamanda KGY gereği 12 − V1 = 12 − ${fmt(S10.I * S10.R[0], 0)} = ${fmt(S10.Vnode, 0)} V.`,
            'Voltmetre doğru çalışıyor; yanlış olan ölçüm noktası. R2’nin gerilimi için problar R2’nin iki ucuna konmalıdır.',
          ],
          answer: `Voltmetre sağlam; ölçülen ${fmt(S10.Vnode, 0)} V, R2 + R3’ün toplam düşümüdür.`,
          verify: [[S10.Vnode, 12 - 0.02 * 100, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: `Bir ${S11.E} V kare pilin iç direnci ≈ ${fmt(S11.r, 1)} Ω. Bu pile toplam ${S11.R} Ω’luk seri dirençler bağlanıyor. İç direnci hesaba katarak akımı ve pilin uç gerilimini bul; ideal pil varsayımının hatasını yorumla. Hangi durumda iç direnç artık ihmal edilemez?`,
          given: [`E = ${S11.E} V`, `r = ${fmt(S11.r, 1)} Ω`, `R = ${S11.R} Ω`],
          solution: [
            `İç direnç döngüde seri bir direnç gibidir: I = E / (R + r) = ${S11.E} / ${fmt(S11.R + S11.r, 1)} ≈ ${fmt(S11.I * 1000, 2)} mA.`,
            `İdeal pilde: ${S11.E} / ${S11.R} = ${fmt(S11.I0 * 1000, 0)} mA. Fark %${fmt(((S11.I0 - S11.I) / S11.I0) * 100, 1)}.`,
            `Uç gerilimi: V = I · R ≈ ${fmt(S11.Vt, 3)} V (KGY: ${S11.E} − I·r).`,
            'Yorum: dış direnç iç dirençten yüzlerce kat büyük olduğu için ideal pil varsayımı yeterince iyidir. Dış direnç iç dirence yaklaştıkça (ör. birkaç ohm’luk motor) kayıp büyür ve iç direnç mutlaka hesaba katılmalıdır.',
          ],
          answer: `≈ ${fmt(S11.I * 1000, 2)} mA, uç ≈ ${fmt(S11.Vt, 2)} V; hata ≈ %${fmt(((S11.I0 - S11.I) / S11.I0) * 100, 1)}, ihmal edilebilir.`,
          verify: [[S11.Vt, S11.E - S11.I * S11.r, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `${S12.V} V’luk bir pilden ${S12.n} kırmızı LED’i (her biri ≈ ${fmt(VF_RED, 1)} V) seri bağlayıp ${fmt(S12.I * 1000, 0)} mA ile yakmak istiyorsun. Seri direnci hesapla, standart değerini seç ve direncin harcadığı gücü bul. Dört LED’i seri bağlamak neden işe yaramaz?`,
          given: [`V = ${S12.V} V`, `${S12.n} × V_LED ≈ ${fmt(VF_RED, 1)} V`, `I = ${fmt(S12.I * 1000, 0)} mA`],
          solution: [
            `KGY: dirence kalan = ${S12.V} − ${S12.n} × ${fmt(VF_RED, 1)} = ${fmt(S12.VR, 1)} V.`,
            `R = ${fmt(S12.VR, 1)} / ${fmt(S12.I, 3)} = ${fmt(S12.R, 0)} Ω; bu zaten E12 değeridir (220 Ω).`,
            `P_R = V_R · I = ${fmt(S12.VR, 1)} × ${fmt(S12.I, 3)} ≈ ${fmt(S12.P * 1000, 0)} mW: ¼ W direnç rahatça yeter.`,
            `Dört LED: 4 × ${fmt(VF_RED, 1)} = ${fmt(4 * VF_RED, 1)} V, pil geriliminin çok yakınında; dirence ${fmt(S12.V - 4 * VF_RED, 1)} V kalır. Pil biraz zayıflayınca ya da LED gerilimleri biraz yüksek çıkınca akım büyük oranda değişir veya LED’ler hiç yanmaz: akım kontrolü kaybolur.`,
            'Değerlendirme: KGY’yi LED dizisine uygulamak, standart değer, güç kontrolü ve gerilim payı (headroom) yorumu.',
          ],
          answer: `R = ${fmt(S12.R, 0)} Ω (¼ W), P ≈ ${fmt(S12.P * 1000, 0)} mW; dört LED’de gerilim payı kalmaz.`,
          verify: [
            [S12.R, 220, 0.001],
            [S12.P, 0.0495, 0.001],
          ],
        },
      ],
    },

    // ================================================================== 2.3
    {
      id: 'l2-paralel',
      intro: [
        { h: 'Konu özeti: paralel devre ve KAY' },
        { p: 'Parçaların uçları **aynı iki noktaya (düğüme)** bağlanırsa **paralel** bağlıdır. Kabloyla birbirine bağlı bütün uçlar elektriksel olarak tek bir düğüm sayılır; paralel kollar aynı iki düğüm arasında olduğu için **hepsi aynı gerilimi** görür. Evdeki prizler ve lambalar paraleldir: biri kapanınca diğerleri çalışmaya devam eder.' },
        { p: '**Kirchhoff’un Akım Yasası (KAY):** bir düğüme giren akımların toplamı çıkan akımların toplamına eşittir. Yükün korunumudur: düğümde yük birikmez. Her kolun akımı Iₖ = V / Rₖ; küçük dirençli kol daha çok akım çeker.' },
        { formula: 'I_toplam = I₁ + I₂ + I₃ + …', where: 'Kol akımları Iₖ = V / Rₖ' },
        { formula: '1 / R_eş = 1 / R₁ + 1 / R₂ + …     ·     iki direnç: R_eş = R₁·R₂ / (R₁ + R₂)     ·     n eşit direnç: R / n', where: 'Paralel eşdeğer, en küçük koldan bile küçüktür; her yeni kol akıma yeni bir yol açar.' },
        { p: '**Akım bölücü:** iki kola giren I akımı dirençlerle ters orantılı bölünür: I₁ = I · R₂ / (R₁ + R₂). Küçük direnç büyük payı alır.' },
        { fig: FIG_PAR, caption: 'Üç ampul aynı iki düğüm arasında: hepsi 6 V görür; ana akım kol akımlarının toplamıdır.' },
        { box: 'tip', text: 'Önce tahmin et: iki eşit direnç paralelse eşdeğer birinin yarısıdır; biri öbürünün 10 katından büyükse eşdeğer küçük olana çok yakındır. Sonuç her zaman en küçük koldan küçük çıkmalıdır.' },
        { box: 'mistake', text: '1/R_eş’i bulup tersini almayı unutmak (1/R_eş = 0,125 ise R_eş = 8 Ω’dur), kol ekleyince eşdeğerin arttığını sanmak ve kol akımını ölçmek için ampermetreyi kola paralel bağlamak en sık hatalardır.' },
        { box: 'warn', text: 'Bir prize çok fazla cihaz takmak paralel kol eklemektir: toplam akım artar. Uzatma kablosu ve sigorta sınırlı akım taşır; çoklu prizlerin ısınmasının nedeni budur.' },
        { recap: ['Paralel: aynı gerilim, akım paylaşılır.', 'KAY: giren = çıkan (yük korunumu).', '1/R_eş = Σ 1/Rₖ; eşdeğer en küçük koldan küçük.', 'Kollar bağımsızdır; kol eklemek toplam akımı artırır.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Paralel kollarda gerilim neden aynıdır? Bu nedenle evdeki cihazların neden paralel bağlandığını açıkla.',
          solution: [
            'Kabloların direnci çok küçük olduğu için kablo boyunca gerilim düşmez; kabloyla birleşmiş bütün uçlar aynı potansiyeldedir ve tek bir düğüm sayılır.',
            'Paralel kolların hepsi aynı iki düğüm arasında durduğu için uçları arasındaki fark, yani gerilim aynıdır.',
            'Evde her cihazın tam şebeke gerilimini görmesi ve diğerlerinden bağımsız açılıp kapanabilmesi gerekir; paralel bağlantı tam olarak bunu sağlar. Seri bağlansalardı gerilim aralarında paylaşılır ve biri kapanınca hepsi dururdu.',
          ],
          answer: 'Kollar aynı iki düğüm arasında; bu yüzden aynı gerilimi görürler ve birbirinden bağımsız çalışırlar.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '(a) İki adet 220 Ω paralel bağlanırsa eşdeğer kaç ohm olur? (b) Üç adet 330 Ω paralel bağlanırsa?',
          hint: 'n eşit direnç paralelse R / n.',
          solution: [`(a) 220 / 2 = ${fmt(P2.a, 0)} Ω (ya da 220·220 / 440).`, `(b) 330 / 3 = ${fmt(P2.b, 0)} Ω.`, 'İkisi de aynı sonucu verir; her durumda eşdeğer tek bir dirençten küçüktür.'],
          answer: `(a) ${fmt(P2.a, 0)} Ω · (b) ${fmt(P2.b, 0)} Ω`,
          verify: [
            [P2.a, 110, 0.001],
            [P2.b, 110, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `Bir düğüme ${P3.in} A giriyor. Çıkan üç koldan ikisinde ${fmt(P3.o1, 1)} A ve ${fmt(P3.o2, 1)} A ölçülüyor. Üçüncü koldaki akım nedir?`,
          given: [`Giren: ${P3.in} A`, `Çıkan: ${fmt(P3.o1, 1)} A, ${fmt(P3.o2, 1)} A, I₃ = ?`],
          solution: [`KAY: giren = çıkan → ${P3.in} = ${fmt(P3.o1, 1)} + ${fmt(P3.o2, 1)} + I₃.`, `I₃ = ${P3.in} − ${fmt(P3.o1 + P3.o2, 1)} = ${fmt(P3.o3, 1)} A.`],
          answer: `${fmt(P3.o3, 1)} A`,
          verify: [[P3.o3, 1.5, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Dersin devresi: ${P4.V} V’luk pile ${P4.R.join(' Ω, ')} Ω’luk ampuller paralel bağlı. Her kolun akımını, ana akımı ve eşdeğer direnci bul.`,
          given: [`V = ${P4.V} V`, ...P4.R.map((r, k) => `R${k + 1} = ${r} Ω`)],
          fig: FIG_PAR,
          solution: [
            ...P4.Ik.map((i, k) => `I${k + 1} = ${P4.V} / ${P4.R[k]} ≈ ${fmt(i, 3)} A.`),
            `KAY: I = ${P4.Ik.map((i) => fmt(i, 3)).join(' + ')} ≈ ${fmt(P4.I, 3)} A.`,
            `R_eş = V / I = ${P4.V} / ${fmt(P4.I, 3)} ≈ ${fmt(P4.Req, 2)} Ω. Formülle: 1/R = 1/12 + 1/24 + 1/36 = 11/72 → R = 72/11 ≈ ${fmt(72 / 11, 2)} Ω ✓ (en küçük kol 12 Ω’dan küçük).`,
          ],
          answer: `${P4.Ik.map((i) => `${fmt(i, 3)} A`).join(', ')}; toplam ≈ ${fmt(P4.I, 3)} A; R_eş ≈ ${fmt(P4.Req, 2)} Ω`,
          verify: [
            [P4.Req, 72 / 11, 0.001],
            [P4.I, 6 / (72 / 11), 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${P5.I} mA’lik bir akım ${P5.R1} Ω ve ${P5.R2} Ω’luk paralel iki kola ayrılıyor. Her koldan kaç mA geçer?`,
          given: [`I = ${P5.I} mA`, `R1 = ${P5.R1} Ω`, `R2 = ${P5.R2} Ω`],
          hint: 'Akım bölücü: küçük direnç büyük payı alır.',
          solution: [
            `Akım bölücü: I₁ = I · R₂ / (R₁ + R₂) = ${P5.I} × ${P5.R2} / ${P5.R1 + P5.R2} = ${fmt(P5.I1, 0)} mA.`,
            `I₂ = I · R₁ / (R₁ + R₂) = ${fmt(P5.I2, 0)} mA.`,
            `Sağlama: grup gerilimi = I · (R₁ ∥ R₂) = ${P5.I} mA × ${fmt(par(P5.R1, P5.R2), 0)} Ω = ${fmt((P5.I * par(P5.R1, P5.R2)) / 1000, 1)} V; ${fmt((P5.I * par(P5.R1, P5.R2)) / 1000, 1)} / ${P5.R1} = ${fmt(P5.I1, 0)} mA ✓; KAY: ${fmt(P5.I1, 0)} + ${fmt(P5.I2, 0)} = ${P5.I} ✓`,
          ],
          answer: `${P5.R1} Ω: ${fmt(P5.I1, 0)} mA · ${P5.R2} Ω: ${fmt(P5.I2, 0)} mA`,
          verify: [[P5.I1, ((P5.I * par(P5.R1, P5.R2)) / 1000 / P5.R1) * 1000, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${P6.V} V’luk bir kaynağa ${P6.R1 / 1000} kΩ ve ${P6.R2 / 1000} kΩ paralel bağlı. Kol akımlarını, toplam akımı ve eşdeğer direnci bul; iki yoldan sağla.`,
          given: [`V = ${P6.V} V`, `R1 = ${P6.R1 / 1000} kΩ`, `R2 = ${P6.R2 / 1000} kΩ`],
          solution: [
            `I₁ = ${P6.V} V / ${P6.R1 / 1000} kΩ = ${fmt(P6.I1, 2)} mA; I₂ = ${P6.V} / ${P6.R2 / 1000} = ${fmt(P6.I2, 2)} mA.`,
            `I = ${fmt(P6.I1, 2)} + ${fmt(P6.I2, 2)} = ${fmt(P6.I, 2)} mA.`,
            `R_eş = R₁R₂ / (R₁ + R₂) = ${P6.R1}·${P6.R2} / ${P6.R1 + P6.R2} = ${fmt(P6.Req, 0)} Ω.`,
            `Sağlama: ${P6.V} V / ${fmt(P6.I, 2)} mA = ${fmt(P6.V / (P6.I / 1000), 0)} Ω ✓`,
          ],
          answer: `${fmt(P6.I1, 2)} mA, ${fmt(P6.I2, 2)} mA; toplam ${fmt(P6.I, 2)} mA; R_eş = ${fmt(P6.Req, 0)} Ω`,
          verify: [[P6.Req, P6.V / (P6.I / 1000), 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${P7.V} V’luk bir kaynağa iki direnç paralel bağlı. Ana hattaki ampermetre ${fmt(P7.I, 1)} A gösteriyor; dirençlerden biri ${P7.Ra} Ω. Diğer direnç kaç ohmdur? Grubun eşdeğeri nedir?`,
          given: [`V = ${P7.V} V`, `I = ${fmt(P7.I, 1)} A`, `R_a = ${P7.Ra} Ω`],
          solution: [
            `Bilinen kol: I_a = ${P7.V} / ${P7.Ra} = ${fmt(P7.Ia, 1)} A.`,
            `KAY: I_b = ${fmt(P7.I, 1)} − ${fmt(P7.Ia, 1)} = ${fmt(P7.Ib, 1)} A.`,
            `R_b = ${P7.V} / ${fmt(P7.Ib, 1)} = ${fmt(P7.Rb, 0)} Ω.`,
            `R_eş = ${P7.V} / ${fmt(P7.I, 1)} = ${fmt(P7.V / P7.I, 0)} Ω; formülle ${P7.Ra}·${fmt(P7.Rb, 0)} / ${fmt(P7.Ra + P7.Rb, 0)} = ${fmt(par(P7.Ra, P7.Rb), 0)} Ω ✓`,
          ],
          answer: `R_b = ${fmt(P7.Rb, 0)} Ω; R_eş = ${fmt(par(P7.Ra, P7.Rb), 0)} Ω`,
          verify: [
            [P7.Rb, 60, 0.001],
            [par(P7.Ra, P7.Rb), P7.V / P7.I, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${P8.V} V’luk bir mutfak hattında ${P8.P.join(' W, ')} W’lık cihazlar aynı anda çalışıyor; hat ${P8.F} A’lik sigortayla korunuyor. Toplam akım nedir? Bir de ${P8.extra} W’lık ütü takılırsa sigorta atar mı?`,
          given: [`V = ${P8.V} V`, `Cihazlar: ${P8.P.join(' W, ')} W`, `Sigorta ${P8.F} A`],
          hint: 'Her cihaz bir paralel koldur; Iₖ = Pₖ / V ve KAY.',
          solution: [
            `Kol akımları: ${P8.P.map((p) => `${p} / ${P8.V} ≈ ${fmt(p / P8.V, 2)} A`).join('; ')}.`,
            `KAY: toplam ≈ ${fmt(P8.I, 2)} A < ${P8.F} A: sigorta atmaz.`,
            `Ütüyle: ${P8.extra} / ${P8.V} ≈ ${fmt(P8.extra / P8.V, 2)} A eklenir; toplam ≈ ${fmt(P8.I2, 2)} A > ${P8.F} A: sigorta atar.`,
            'Her yeni paralel kol toplam akımı artırır; sigortanın görevi hattı bu aşırı yükten korumaktır.',
          ],
          answer: `≈ ${fmt(P8.I, 1)} A (atmaz); ütüyle ≈ ${fmt(P8.I2, 1)} A (atar).`,
          verify: [[P8.I2, 4200 / 230, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Paralel bir gruba yeni bir kol eklenince eşdeğer direnç neden azalır, toplam akım neden artar? Eklenen kolun direnci çok büyük olsa bile bu geçerli midir?',
          solution: [
            'Her kol kaynağın uçlarına ek bir yol açar ve aynı gerilim altında kendi akımını çeker (Iₖ = V / Rₖ). Mevcut kolların akımı değişmez.',
            'KAY gereği toplam akım kol akımlarının toplamıdır; yeni kol pozitif bir akım eklediği için toplam artar. Aynı gerilimde daha çok akım, daha küçük eşdeğer direnç demektir (R_eş = V / I).',
            'Eklenen kolun direnci çok büyükse çektiği akım çok küçüktür; eşdeğer yine azalır ama fark ihmal edilebilir kadar küçük olur. Eşdeğer hiçbir zaman artmaz.',
          ],
          answer: 'Yeni kol ek bir akım yolu açar: toplam akım artar, R_eş = V/I azalır (çok büyük kolda çok az).',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: `Bir öğrenci 10 Ω ∥ 1 MΩ’un eşdeğerini hesaplıyor: 1/R = 0,1 + 0,000001 = 0,100001 buluyor ve cevabı “0,100001 Ω” yazıyor. Hatayı açıkla ve sonucu bir tahminle sağla.`,
          solution: [
            'Hesapladığı 1/R_eş’tir (birimi 1/Ω); eşdeğeri bulmak için tersi alınmalıdır: R_eş = 1 / 0,100001 ≈ 9,9999 Ω.',
            'Tahminle sağlama: paralel eşdeğer en küçük koldan (10 Ω) küçük olmalıdır; 1 MΩ, 10 Ω’un 100 000 katı olduğu için eşdeğer 10 Ω’a çok yakın çıkmalıdır.',
            '“0,1 Ω” düzeyinde bir sonuç bu tahminle çelişir; böyle bir çelişki her zaman bir hata işaretidir.',
          ],
          answer: `R_eş = 1 / 0,100001 ≈ ${fmt(P10.R, 4)} Ω; tersini almayı unutmuş.`,
          verify: [[P10.R, 10 / 1.00001, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Üç paralel ampulden yalnız ortadakinin akımını ölçmek istiyorsun. Bir arkadaşın ampermetreyi ortadaki ampulün iki ucuna bağlamayı öneriyor. Bunun sonucunu yorumla ve doğru yöntemi açıkla.',
          solution: [
            'Ampulün uçlarına bağlanan ampermetre o ampule (ve aynı düğümler arasında oldukları için bütün kollara) paralel neredeyse 0 Ω’luk bir yol açar: kaynak kısa devre olur. Bütün ampuller söner, ampermetreden büyük akım geçer ve sigortası atar.',
            'Okunan değer ortadaki ampulün akımı değil, kaynağın kısa devre akımıdır.',
            'Doğrusu: ortadaki ampulün kendi kolunu (ampul ile düğüm arasındaki kabloyu) aç ve ampermetreyi araya **seri** koy. Böylece yalnız o kolun akımı ampermetreden geçer; diğer kollar etkilenmez.',
          ],
          answer: 'Paralel ampermetre kaynağı kısa devre eder; ampermetre ölçülen kolun içine seri konmalıdır.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `${P12.V} V’luk bir kaynaktan, her biri ${P12.R} Ω olan ${P12.n} ampulü beslemek istiyorsun; biri bozulunca diğerleri yanmaya devam etmeli ve her ampul ${P12.V} V görmeli. Seri ve paralel bağlantıyı karşılaştır, seçimini gerekçelendir ve kaynaktan çekilen akımı hesapla.`,
          solution: [
            `**Paralel:** her ampul ${P12.V} V görür, akımı ${P12.V} / ${P12.R} = ${fmt(P12.V / P12.R, 1)} A. R_eş = ${P12.R} / ${P12.n} = ${fmt(P12.Rp, 0)} Ω; toplam akım ${P12.V} / ${fmt(P12.Rp, 0)} = ${fmt(P12.Ip, 1)} A. Biri bozulursa yalnız o kol kesilir.`,
            `**Seri:** R_eş = ${fmt(P12.Rs, 0)} Ω, akım ${fmt(P12.Is * 1000, 0)} mA; her ampul yalnız ${fmt(P12.Vs, 0)} V görür (sönük) ve biri bozulunca hepsi söner.`,
            `Seçim: paralel. Bedeli: kaynaktan ${fmt(P12.Ip, 1)} A çekilir; kaynağın ve kabloların bu akımı taşıyabilmesi gerekir.`,
            'Değerlendirme: iki şartın (tam gerilim, bağımsızlık) paralel bağlantıyla sağlandığını göstermek ve toplam akım hesabı.',
          ],
          answer: `Paralel; R_eş = ${fmt(P12.Rp, 0)} Ω, toplam ${fmt(P12.Ip, 1)} A (her ampul ${fmt(P12.V / P12.R, 1)} A).`,
          verify: [
            [P12.Ip, 1.5, 0.001],
            [P12.Vs, 2, 0.001],
          ],
        },
      ],
    },

    // ================================================================== 2.4
    {
      id: 'l2-bolucu',
      intro: [
        { h: 'Konu özeti: gerilim bölücü' },
        { p: 'Seri bağlı iki direncin birleşme noktasından, toprağa (GND, 0 V kabul edilen ortak referans) göre alınan gerilim kaynağın bir **kesridir**. Formül seri devreden türetilir: çıkışa bir şey bağlı değilse I = V_g / (R₁ + R₂) ve V_ç = I · R₂.' },
        { formula: 'V_ç = V_g · R₂ / (R₁ + R₂)', where: 'R₁: üstteki (kaynağa yakın) direnç · R₂: alttaki (toprağa giden) direnç · V_ç: R₂ üzerindeki gerilim' },
        { fig: FIG_DIV, caption: 'Gerilim bölücü: çıkış iki direncin birleştiği noktadan, toprağa göre alınır.' },
        { p: 'Çıkışı belirleyen **orandır**: iki direnci birden 10 katına çıkarırsan çıkış değişmez, yalnız bölücünün çektiği akım 10 kat azalır. Küçük dirençler boşuna akım çeker ve ısınır, çok büyük dirençler çıkışa bağlanan her şeyden kolayca etkilenir; ölçüm devrelerinde 1–100 kΩ iyi bir başlangıçtır.' },
        { p: '**Potansiyometre** üç bacaklı, orta ucu kayan bir dirençtir: dış uçlar arasında sabit toplam direnç, orta uçta ayarlanabilir bölücü çıkışı vardır. Döndürdükçe R₁/R₂ oranı değişir ve çıkış 0 ile V_g arasında ayarlanır.' },
        { p: '**Yükleme etkisi:** çıkışa bir yük R_L bağlanınca R_L alttaki dirençle **paralel** olur, alt kol küçülür ve çıkış düşer. Kural: R_L, R₂’nin en az 10 katı olmalı; o zaman bile çıkış biraz düşer. Bu yüzden bölücüler ölçüm ve sinyal içindir; motor, lamba gibi yükleri beslemek için regülatör kullanılır.' },
        { formula: 'V_ç,yüklü = V_g · (R₂ ∥ R_L) / (R₁ + R₂ ∥ R_L)', where: 'R₂ ∥ R_L = R₂·R_L / (R₂ + R_L)' },
        { box: 'mistake', text: 'Kesrin üstüne yanlış direnci koymak: üstte her zaman çıkışın alındığı, toprağa giden direnç (R₂) vardır. Emin değilsen uç durumu dene: R₂ çok büyükse çıkış girişe yaklaşmalı. Potansiyometrenin dış ucunu çıkış sanmak da sık görülür; ayarlanan gerilim orta uçtan alınır.' },
        { recap: ['V_ç = V_g · R₂ / (R₁ + R₂); çıkış orana bağlı.', 'Yük alt dirençle paralel olur, çıkışı düşürür; R_L ≥ 10·R₂.', 'Potansiyometre ayarlı bölücüdür (orta uç).', 'Bölücü güç beslemek için değil, ölçüm ve sinyal içindir.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Gerilim bölücünün çıkışı neye bağlıdır? İki direnci birden iki katına çıkarırsan çıkış ve bölücüden geçen akım ne olur?',
          solution: [
            'Çıkış V_ç = V_g · R₂ / (R₁ + R₂), yani giriş gerilimine ve alt direncin toplam dirence **oranına** bağlıdır.',
            'İki direnç iki katına çıkınca oran değişmez (2R₂ / (2R₁ + 2R₂) = R₂ / (R₁ + R₂)): yüksüz çıkış aynı kalır.',
            'Toplam direnç iki katına çıktığı için bölücüden geçen akım yarıya iner. (Ama yüke karşı daha duyarlı hâle gelir.)',
          ],
          answer: 'Orana bağlı; ikisi birden iki katı → çıkış aynı, akım yarı.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${B2.V} V’luk bir kaynakta R₁ = ${fmt(B2.R1 / 1000, 1)} kΩ (üstte), R₂ = ${fmt(B2.R2 / 1000, 1)} kΩ (altta). Çıkış gerilimi nedir?`,
          given: [`V_g = ${B2.V} V`, `R₁ = ${fmt(B2.R1 / 1000, 1)} kΩ`, `R₂ = ${fmt(B2.R2 / 1000, 1)} kΩ`],
          fig: FIG_DIV,
          solution: [`V_ç = ${B2.V} × ${fmt(B2.R2 / 1000, 1)} / (${fmt(B2.R1 / 1000, 1)} + ${fmt(B2.R2 / 1000, 1)}) = ${B2.V} × ${fmt(B2.R2 / 1000, 1)} / ${fmt((B2.R1 + B2.R2) / 1000, 1)}.`, `= ${fmt(B2.out, 2)} V.`, `Sağlama: I = ${B2.V} / ${fmt((B2.R1 + B2.R2) / 1000, 1)} kΩ ≈ ${fmt((B2.V / (B2.R1 + B2.R2)) * 1000, 3)} mA; × ${fmt(B2.R2 / 1000, 1)} kΩ = ${fmt(B2.out, 2)} V ✓`],
          answer: `${fmt(B2.out, 1)} V`,
          verify: [[B2.out, (B2.V / (B2.R1 + B2.R2)) * B2.R2, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${B3.V} V’luk bir sinyal R₁ = ${B3.R1 / 1000} kΩ (üstte) ve R₂ = ${B3.R2 / 1000} kΩ (altta) ile bölünüyor. Çıkış kaç volt, bölücüden kaç mA geçer?`,
          given: [`V_g = ${B3.V} V`, `R₁ = ${B3.R1 / 1000} kΩ`, `R₂ = ${B3.R2 / 1000} kΩ`],
          solution: [`Oran: ${B3.R2} / ${B3.R1 + B3.R2} = ${fmt(B3.R2 / (B3.R1 + B3.R2), 3)}.`, `V_ç = ${B3.V} × ${fmt(B3.R2 / (B3.R1 + B3.R2), 3)} ≈ ${fmt(B3.out, 2)} V.`, `I = ${B3.V} V / ${(B3.R1 + B3.R2) / 1000} kΩ ≈ ${fmt(B3.I * 1000, 2)} mA. Sağlama: V_ç = V_g − I·R₁ = ${B3.V} − ${fmt(B3.I * B3.R1, 2)} ✓`],
          answer: `≈ ${fmt(B3.out, 2)} V, ≈ ${fmt(B3.I * 1000, 2)} mA`,
          verify: [[B3.out, B3.V - B3.I * B3.R1, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${B4.V} V’tan ${B4.want} V elde etmek istiyorsun. R₂ = ${B4.R2 / 1000} kΩ seçilirse R₁ ne olmalı? E12’den ${B4.Rstd / 1000} kΩ kullanılırsa çıkış ne olur?`,
          given: [`V_g = ${B4.V} V`, `V_ç = ${B4.want} V`, `R₂ = ${B4.R2 / 1000} kΩ`],
          hint: 'V_ç / V_g = R₂ / (R₁ + R₂) oranını R₁ için çöz.',
          solution: [
            `${B4.want} / ${B4.V} = R₂ / (R₁ + R₂) ⇒ R₁ + R₂ = ${B4.V / B4.want}·R₂ ⇒ R₁ = ${B4.V / B4.want - 1}·R₂.`,
            `R₁ = ${B4.V / B4.want - 1} × ${B4.R2 / 1000} kΩ = ${fmt(B4.R1 / 1000, 0)} kΩ (E12’de yok).`,
            `${B4.Rstd / 1000} kΩ ile: V_ç = ${B4.V} × ${B4.R2 / 1000} / ${(B4.Rstd + B4.R2) / 1000} ≈ ${fmt(B4.out, 3)} V (hedeften %${fmt((B4.out / B4.want - 1) * 100, 1)} fazla).`,
          ],
          answer: `R₁ = ${fmt(B4.R1 / 1000, 0)} kΩ; ${B4.Rstd / 1000} kΩ ile ≈ ${fmt(B4.out, 2)} V`,
          verify: [
            [B4.R1, 40000, 0.001],
            [B4.out, 50 / 49, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Dersin bölücüsünde (${B5.V} V, R₁ = ${B5.R1 / 1000} kΩ, R₂ = ${fmt(B5.R2 / 1000, 1)} kΩ) çıkışa ${fmt(B5.RL / 1000, 1)} kΩ’luk bir yük bağlanıyor. Yüksüz ve yüklü çıkışları bul.`,
          given: [`V_g = ${B5.V} V`, `R₁ = ${B5.R1 / 1000} kΩ`, `R₂ = ${fmt(B5.R2 / 1000, 1)} kΩ`, `R_L = ${fmt(B5.RL / 1000, 1)} kΩ`],
          solution: [
            `Yüksüz: ${B5.V} × 4,7 / 14,7 ≈ ${fmt(B5.out0, 2)} V.`,
            `Yük alt dirençle paralel: 4,7 ∥ 4,7 = ${fmt(B5.Rp / 1000, 2)} kΩ.`,
            `Yüklü: ${B5.V} × ${fmt(B5.Rp / 1000, 2)} / (${B5.R1 / 1000} + ${fmt(B5.Rp / 1000, 2)}) ≈ ${fmt(B5.out, 2)} V.`,
            `Çıkış %${fmt((1 - B5.out / B5.out0) * 100, 0)} düştü: yük R₂’ye eşit olduğu için bölücü ciddi bozuldu.`,
          ],
          answer: `${fmt(B5.out0, 2)} V → ≈ ${fmt(B5.out, 2)} V`,
          verify: [[B5.out, (9 * 2.35) / 12.35, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${B6.R / 1000} kΩ’luk bir potansiyometrenin dış uçları ${B6.V} V’a ve toprağa bağlı. Orta uçtan (toprağa göre) ${fmt(B6.want, 1)} V almak için alt kolun direnci kaç olmalı, potansiyometre yüzde kaç konumunda olmalıdır?`,
          given: [`V_g = ${B6.V} V`, `R_pot = ${B6.R / 1000} kΩ`, `V_ç = ${fmt(B6.want, 1)} V`],
          solution: [
            'Potansiyometre bir bölücüdür: alt kol R₂, üst kol R_pot − R₂; toplam sabit.',
            `V_ç / V_g = R₂ / R_pot ⇒ R₂ = R_pot · ${fmt(B6.want, 1)} / ${B6.V} ≈ ${fmt(B6.Rlow / 1000, 2)} kΩ.`,
            `Konum: ${fmt(B6.Rlow / 1000, 2)} / ${B6.R / 1000} ≈ %${fmt(B6.p, 1)} (alt kolun payı).`,
          ],
          answer: `Alt kol ≈ ${fmt(B6.Rlow / 1000, 2)} kΩ, ≈ %${fmt(B6.p, 1)}`,
          verify: [[B6.p, (3.3 / 9) * 100, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${B7.R / 1000} kΩ’luk bir potansiyometre ${B7.V} V’a bağlı ve tam ortada (%50). Orta uç ile toprak arasına ${B7.RL / 1000} kΩ’luk bir yük bağlanıyor. Yüksüz ve yüklü çıkış nedir? Yük neden bu kadar etkili?`,
          given: [`V_g = ${B7.V} V`, `R_pot = ${B7.R / 1000} kΩ, %50`, `R_L = ${B7.RL / 1000} kΩ`],
          solution: [
            `Yüksüz: iki kol da ${B7.low / 1000} kΩ, çıkış ${B7.V} / 2 = ${fmt(B7.V / 2, 1)} V.`,
            `Yüklü: alt kol ${B7.low / 1000} kΩ ∥ ${B7.RL / 1000} kΩ = ${fmt(B7.Rp, 1)} Ω.`,
            `V_ç = ${B7.V} × ${fmt(B7.Rp, 1)} / (${B7.R - B7.low} + ${fmt(B7.Rp, 1)}) ≈ ${fmt(B7.out, 3)} V.`,
            `Yük alt kolun beşte biri kadar: 10 kat kuralının tam tersi. Alt kol yaklaşık yükün değerine iner ve çıkış ${fmt(B7.V / 2, 1)} V’tan ≈ ${fmt(B7.out, 2)} V’a çöker.`,
          ],
          answer: `${fmt(B7.V / 2, 1)} V → ≈ ${fmt(B7.out, 2)} V`,
          verify: [[B7.out, 9 / 7, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Bir akünün gerilimi şarjda ${fmt(B8.Vmax, 1)} V’a kadar çıkıyor. Bunu en fazla ${fmt(B8.Vadc, 1)} V kabul eden bir ESP32 girişiyle ölçeceksin. R₂ = ${B8.R2 / 1000} kΩ için R₁’in en küçük değeri nedir? E12’den ${B8.Rstd / 1000} kΩ seçilirse ${fmt(B8.Vmax, 1)} V ve ${B8.Vn} V’ta çıkış ne olur, bölücü aküden ne kadar akım çeker?`,
          given: [`V_maks = ${fmt(B8.Vmax, 1)} V`, `Giriş sınırı ${fmt(B8.Vadc, 1)} V`, `R₂ = ${B8.R2 / 1000} kΩ`],
          solution: [
            `En kötü durumda çıkış ${fmt(B8.Vadc, 1)} V’u aşmamalı: ${fmt(B8.Vmax, 1)} · R₂ / (R₁ + R₂) ≤ ${fmt(B8.Vadc, 1)} ⇒ R₁ ≥ R₂ (${fmt(B8.Vmax, 1)} / ${fmt(B8.Vadc, 1)} − 1) ≈ ${fmt(B8.R1min / 1000, 2)} kΩ.`,
            `Bir üst E12 değeri: ${B8.Rstd / 1000} kΩ.`,
            `${fmt(B8.Vmax, 1)} V’ta: ${fmt(B8.Vmax, 1)} × ${B8.R2 / 1000} / ${(B8.Rstd + B8.R2) / 1000} ≈ ${fmt(B8.outMax, 2)} V; ${B8.Vn} V’ta ≈ ${fmt(B8.outN, 2)} V. İkisi de sınırın altında.`,
            `Akım: ${fmt(B8.Vmax, 1)} V / ${(B8.Rstd + B8.R2) / 1000} kΩ ≈ ${fmt(B8.I, 0)} µA; aküyü boşaltmayacak kadar küçük. Programda okunan değer ${fmt((B8.Rstd + B8.R2) / B8.R2, 1)} ile çarpılarak akü gerilimi bulunur.`,
          ],
          answer: `R₁ ≥ ${fmt(B8.R1min / 1000, 1)} kΩ → ${B8.Rstd / 1000} kΩ; çıkış ≈ ${fmt(B8.outMax, 2)} V (maks), ≈ ${fmt(B8.outN, 2)} V (12 V)`,
          verify: [
            [B8.outMax, (14.4 * 10) / 49, 0.001],
            [B8.R1min, 10000 * (14.4 / 3.3 - 1), 0.001],
          ],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: '9 V’luk bir pilden 6 V’luk küçük bir motoru iki dirençli bir gerilim bölücüyle beslemek neden kötü bir fikirdir? İki ayrı neden açıkla.',
          solution: [
            '**Yükleme:** motor çıkışa bağlanınca alt dirençle paralel olur. Motorun direnci küçük (birkaç ohm–onlarca ohm) olduğu için alt kolun eşdeğeri çok küçülür ve çıkış 6 V’un çok altına çöker. Motor akımı da çalışırken değiştiği için gerilim sabit kalmaz.',
            '**Verim/ısı:** motora yeterli akımı verebilmek için bölücü dirençlerin küçük seçilmesi gerekir; o zaman motor çalışmasa bile dirençlerden sürekli büyük akım geçer, enerji ısıya harcanır, pil hızla biter.',
            'Doğrusu: güç beslemek için gerilim regülatörü (ya da uygun gerilimli kaynak) kullanmak; bölücüyü ölçüm ve sinyal için ayırmak.',
          ],
          answer: 'Yük alt kolu küçültüp çıkışı çökertir ve dirençler sürekli enerji harcar; regülatör gerekir.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Aynı 5 V → 2,5 V bölücüsünü üç farklı çiftle kuruyorsun: 100 Ω + 100 Ω, 10 kΩ + 10 kΩ ve 10 MΩ + 10 MΩ. Çıkışa iç direnci 10 MΩ olan bir voltmetre bağlıyorsun. Her durumda ne beklersin? Hangisi pratik olarak en iyisidir?',
          solution: [
            'Üçünde de yüksüz çıkış 2,5 V’tur (oran aynı). Farklar akımda ve yüke duyarlılıktadır.',
            '100 Ω + 100 Ω: bölücü 25 mA çeker ve 125 mW ısı üretir; voltmetre çıkışı fark edilmeyecek kadar az etkiler. Ama sürekli boşa akım çeker.',
            '10 kΩ + 10 kΩ: 0,25 mA çeker; 10 MΩ voltmetre alt kolu yalnız ~%0,1 küçültür, okuma ≈ 2,5 V. Akım ile yük duyarlılığı arasında iyi denge.',
            '10 MΩ + 10 MΩ: voltmetre alt dirence eşit olduğu için alt kol 5 MΩ’a iner ve okuma ≈ 5 × 5 / 15 ≈ 1,67 V çıkar: ölçüm aleti ölçtüğü şeyi bozar.',
            'Sonuç: orta değerler (1–100 kΩ) çoğu ölçüm için en iyisidir.',
          ],
          answer: 'Çıkış hepsinde 2,5 V; 100 Ω çok akım çeker, 10 MΩ’luk çift voltmetreyle ≈ 1,67 V’a düşer; 10 kΩ’luk çift en iyisi.',
          verify: [[(5 * par(10e6, 10e6)) / (10e6 + par(10e6, 10e6)), 5 / 3, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `${B11.V} V’luk bir Arduino’nun TX çıkışını 3,3 V’luk bir ESP32’nin RX girişine bağlayacaksın (girişin güvenli üst sınırı ~3,6 V). E12 dizisinden iki direnç seçerek bir bölücü tasarla; çıkışı ve akımı hesapla, direnç büyüklüğü seçimini gerekçelendir.`,
          solution: [
            'Hedef oran yaklaşık 3,3 / 5 = 0,66; 3,6 V sınırını aşmamak için biraz altı tercih edilir.',
            `Seçim: R₁ = ${fmt(B11.R1 / 1000, 1)} kΩ (üstte), R₂ = ${fmt(B11.R2 / 1000, 1)} kΩ (altta). Oran ${B11.R2} / ${B11.R1 + B11.R2} = ${fmt(B11.R2 / (B11.R1 + B11.R2), 2)}.`,
            `V_ç = ${B11.V} × ${fmt(B11.R2 / (B11.R1 + B11.R2), 2)} = ${fmt(B11.out, 2)} V: ESP32 bunu kesin “1” olarak okur (eşik ≈ 0,75 × 3,3 ≈ 2,5 V) ve sınırın altında kalır.`,
            `Akım: ${B11.V} / ${fmt((B11.R1 + B11.R2) / 1000, 1)} kΩ ≈ ${fmt(B11.I, 2)} mA; Arduino çıkışı için çok rahat. Dirençler çok büyük (MΩ) seçilseydi girişin kaçak akımları ve kablo kapasitesi kenarları yavaşlatır, çok küçük seçilseydi boşa akım çekilirdi.`,
            'Değerlendirme: oranın doğru kurulması, sınırın kontrolü, mantık eşiği ve direnç büyüklüğü gerekçesi.',
          ],
          answer: `R₁ = ${fmt(B11.R1 / 1000, 1)} kΩ, R₂ = ${fmt(B11.R2 / 1000, 1)} kΩ → ${fmt(B11.out, 1)} V, ≈ ${fmt(B11.I, 2)} mA`,
          verify: [[B11.out, 3, 0.001]],
        },
        {
          kind: 'turetme',
          diff: 3,
          q: 'Yüklü bölücünün çıkışının V_ç,yüklü = V_ç,yüksüz · 1 / (1 + (R₁ ∥ R₂) / R_L) olduğunu göster. Bu sonucu dersin bölücüsüne (9 V, 10 kΩ / 4,7 kΩ) 47 kΩ yük bağlanması için uygula ve “10 kat kuralı”nı yorumla.',
          solution: [
            'Yük alt dirence paraleldir: R_p = R₂R_L / (R₂ + R_L). V_ç = V_g · R_p / (R₁ + R_p).',
            'R_p’yi yerine koy, pay ve paydayı (R₂ + R_L) ile çarp: V_ç = V_g · R₂R_L / (R₁R₂ + R₁R_L + R₂R_L) = V_g · R₂R_L / (R₁R₂ + R_L(R₁ + R₂)).',
            'Pay ve paydayı R_L(R₁ + R₂)’ye böl: V_ç = [V_g · R₂ / (R₁ + R₂)] · 1 / (1 + R₁R₂ / (R_L(R₁ + R₂))). Köşeli parantez yüksüz çıkıştır, R₁R₂ / (R₁ + R₂) ise R₁ ∥ R₂’dir. ∎',
            `Uygulama: yüksüz ${fmt(B12.out0, 3)} V; R₁ ∥ R₂ = ${fmt(par(B12.R1, B12.R2) / 1000, 3)} kΩ; oran ${fmt(par(B12.R1, B12.R2) / B12.RL, 4)}; çarpan ${fmt(B12.k, 4)} → V_ç ≈ ${fmt(B12.out, 3)} V (doğrudan paralel hesapla da aynı).`,
            `Yorum: düşüş ≈ %${fmt(B12.drop, 1)}. R_L = 10·R₂ “az düşer” demektir, “hiç düşmez” değil. Düşüşü belirleyen aslında bölücünün çıkış direnci R₁ ∥ R₂’nin yüke oranıdır.`,
          ],
          answer: `Gösterildi; ${fmt(B12.out0, 2)} V → ≈ ${fmt(B12.out, 2)} V (≈ %${fmt(B12.drop, 1)} düşüş).`,
          verify: [[B12.out, B12.out0 * B12.k, 0.001]],
        },
      ],
    },

    // ================================================================== 2.5
    {
      id: 'l2-kirchhoff',
      intro: [
        { h: 'Konu özeti: karma devre ve Kirchhoff yasaları' },
        { p: 'Gerçek devreler çoğunlukla seri ve paralel parçaların karışımıdır. Şekildeki yerleşime değil **bağlantıya** bakılır: iki parçanın birleşme noktasına üçüncü bir kol bağlı değilse o ikisi **seridir** (aynı akım); iki parçanın iki ucu da aynı iki düğüme bağlıysa **paraleldir** (aynı gerilim). Düğümleri renklerle boyamak ayrımı kolaylaştırır.' },
        { list: ['**KAY** (akım yasası): düğüme giren akımlar = çıkan akımlar. Yükün korunumu.', '**KGY** (gerilim yasası): bir döngüdeki gerilim düşümlerinin toplamı kaynak gerilimine eşittir. Enerjinin korunumu.'] },
        { steps: ['Paralel grupları bul ve eşdeğerleriyle değiştir.', 'Kalan seri dirençleri topla → R_eş.', 'Toplam akımı bul: I = V / R_eş.', 'Geri dön: her parçanın gerilimini (V = I·R) ve paralel kol akımlarını hesapla.', 'Sağlama: KGY (döngü toplamı) ve KAY (kolların toplamı).'] },
        { fig: FIG_MIX, caption: 'Dersin devresi: R1, (R2 ∥ R3) grubuna seri. 200 Ω + 100 Ω = 300 Ω → 40 mA; grup 8 V.' },
        { formula: 'V_grup = V_kaynak − I · R_seri     ·     Iₖ = V_grup / Rₖ', where: 'Paralel grubun gerilimi, önündeki seri dirençlerin düşümü çıkarıldıktan sonra kalan gerilimdir.' },
        { p: 'Sadeleştirme neden işe yarar? Kaynak bağlı olduğu devrenin içini “görmez”, yalnız ne kadar akım çekildiğini hisseder. Grubu eşdeğeriyle değiştirmek kaynağın akımını değiştirmez. Alternatif olarak bir düğümün gerilimini bilinmeyen alıp o düğümde KAY yazmak (**düğüm gerilimi yöntemi**) da aynı sonucu verir; devre çözücü programlar bu yöntemi kullanır.' },
        { box: 'mistake', text: 'Kaynak gerilimini doğrudan paralel gruba vermek (öndeki seri direnç gerilimin bir kısmını alır), yan yana çizilen iki direnci paralel sanmak ve toplam akımı her kola aynen vermek en sık hatalardır. Kol akımlarının toplamı toplam akıma eşit çıkmıyorsa bir yerde hata vardır.' },
        { recap: ['Sadeleştir → toplam akım → geri dön → sağla.', 'KAY yük, KGY enerji korunumudur.', 'Paralel grubun gerilimi = kaynak − serideki düşümler.', 'Bir parça sökülünce bütün dağılım değişir.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'KAY ve KGY hangi korunum yasalarına dayanır? Her birini bir cümleyle ifade edip neden doğru olduğunu açıkla.',
          solution: [
            '**KAY:** bir düğüme giren akımların toplamı çıkanların toplamına eşittir. Yükün korunumudur: yük yoktan var olmaz, kaybolmaz ve bir düğümde birikemez; giren her coulomb çıkmak zorundadır.',
            '**KGY:** kapalı bir döngüde gerilim düşümlerinin toplamı kaynak gerilimlerinin toplamına eşittir. Enerjinin korunumudur: bir yük döngüyü dolaşıp başladığı noktaya döndüğünde potansiyeli aynıdır; kaynakta kazandığı enerjiyi dirençlerde tam olarak bırakmıştır.',
          ],
          answer: 'KAY → yükün korunumu; KGY → enerjinin korunumu.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${K2.V} V’luk kaynağa önce R1 = ${K2.R1} Ω, ardından paralel R2 = R3 = ${K2.R2} Ω bağlı. Toplam akımı, paralel grubun gerilimini ve her koldaki akımı bul.`,
          given: [`V = ${K2.V} V`, `R1 = ${K2.R1} Ω`, `R2 = R3 = ${K2.R2} Ω`],
          solution: [
            `R2 ∥ R3 = ${K2.R2} / 2 = ${fmt(K2.Rp, 0)} Ω.`,
            `R_eş = ${K2.R1} + ${fmt(K2.Rp, 0)} = ${fmt(K2.Req, 0)} Ω; I = ${K2.V} / ${fmt(K2.Req, 0)} = ${fmt(K2.I * 1000, 0)} mA.`,
            `V_grup = ${fmt(K2.I * 1000, 0)} mA × ${fmt(K2.Rp, 0)} Ω = ${fmt(K2.Vp, 0)} V; her kol ${fmt(K2.Vp, 0)} / ${K2.R2} = ${fmt((K2.Vp / K2.R2) * 1000, 0)} mA.`,
            `Sağlama: V1 = ${fmt(K2.I * K2.R1, 0)} V; ${fmt(K2.I * K2.R1, 0)} + ${fmt(K2.Vp, 0)} = ${K2.V} V ✓; ${fmt((K2.Vp / K2.R2) * 1000, 0)} + ${fmt((K2.Vp / K2.R2) * 1000, 0)} = ${fmt(K2.I * 1000, 0)} mA ✓`,
          ],
          answer: `I = ${fmt(K2.I * 1000, 0)} mA, V_grup = ${fmt(K2.Vp, 0)} V, kollar ${fmt((K2.Vp / K2.R2) * 1000, 0)} mA`,
          verify: [
            [K2.I * 1000, 20, 0.001],
            [K2.Vp, K2.V - K2.I * K2.R1, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Şekildeki devrede ${K3.V} V, R1 = ${K3.R1 / 1000} kΩ, R2 = ${K3.R2 / 1000} kΩ, R3 = ${K3.R3 / 1000} kΩ. Toplam akımı, R1’in gerilimini, paralel grubun gerilimini ve R2, R3 akımlarını bul; KAY ve KGY ile sağla.`,
          fig: FIG_K3,
          given: [`V = ${K3.V} V`, `R1 = ${K3.R1 / 1000} kΩ`, `R2 = ${K3.R2 / 1000} kΩ`, `R3 = ${K3.R3 / 1000} kΩ`],
          solution: [
            `R2 ∥ R3 = ${K3.R2 / 1000}·${K3.R3 / 1000} / ${(K3.R2 + K3.R3) / 1000} = ${fmt(K3.Rp / 1000, 0)} kΩ.`,
            `R_eş = ${K3.R1 / 1000} + ${fmt(K3.Rp / 1000, 0)} = ${fmt(K3.Req / 1000, 0)} kΩ; I = ${K3.V} V / ${fmt(K3.Req / 1000, 0)} kΩ = ${fmt(K3.I * 1000, 0)} mA.`,
            `V1 = ${fmt(K3.I * 1000, 0)} mA × ${K3.R1 / 1000} kΩ = ${fmt(K3.V1, 0)} V; V_grup = ${K3.V} − ${fmt(K3.V1, 0)} = ${fmt(K3.Vp, 0)} V (KGY).`,
            `I2 = ${fmt(K3.Vp, 0)} / ${K3.R2 / 1000} kΩ ≈ ${fmt(K3.I2 * 1000, 2)} mA; I3 = ${fmt(K3.Vp, 0)} / ${K3.R3 / 1000} kΩ ≈ ${fmt(K3.I3 * 1000, 2)} mA.`,
            `KAY: ${fmt(K3.I2 * 1000, 2)} + ${fmt(K3.I3 * 1000, 2)} = ${fmt((K3.I2 + K3.I3) * 1000, 0)} mA ✓`,
          ],
          answer: `I = ${fmt(K3.I * 1000, 0)} mA; V1 = ${fmt(K3.V1, 0)} V; V_grup = ${fmt(K3.Vp, 0)} V; I2 ≈ ${fmt(K3.I2 * 1000, 2)} mA, I3 ≈ ${fmt(K3.I3 * 1000, 2)} mA`,
          verify: [
            [K3.I * 1000, 8, 0.001],
            [K3.I2 + K3.I3, K3.I, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${K4.V} V’a A grubu (100 Ω ∥ 100 Ω) ve B grubu (200 Ω ∥ 300 Ω) seri bağlı. Toplam akımı, iki grubun gerilimini ve B grubundaki kol akımlarını bul.`,
          given: [`V = ${K4.V} V`, 'A: 100 Ω ∥ 100 Ω', 'B: 200 Ω ∥ 300 Ω'],
          solution: [
            `A = 100 / 2 = ${fmt(K4.A, 0)} Ω; B = 200·300 / 500 = ${fmt(K4.B, 0)} Ω; R_eş = ${fmt(K4.Req, 0)} Ω.`,
            `I = ${K4.V} / ${fmt(K4.Req, 0)} ≈ ${fmt(K4.I * 1000, 2)} mA (iki gruptan da geçer).`,
            `V_A = I · ${fmt(K4.A, 0)} ≈ ${fmt(K4.VA, 3)} V; V_B = I · ${fmt(K4.B, 0)} ≈ ${fmt(K4.VB, 3)} V; toplam ${fmt(K4.VA + K4.VB, 0)} V ✓.`,
            `B kolları: ${fmt(K4.VB, 3)} / 200 ≈ ${fmt((K4.VB / 200) * 1000, 2)} mA, ${fmt(K4.VB, 3)} / 300 ≈ ${fmt((K4.VB / 300) * 1000, 2)} mA; toplam ${fmt(K4.I * 1000, 2)} mA ✓.`,
          ],
          answer: `I ≈ ${fmt(K4.I * 1000, 1)} mA; V_A ≈ ${fmt(K4.VA, 2)} V, V_B ≈ ${fmt(K4.VB, 2)} V; B kolları ≈ ${fmt((K4.VB / 200) * 1000, 1)} ve ${fmt((K4.VB / 300) * 1000, 1)} mA`,
          verify: [[K4.VB, (9 * 120) / 170, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `Dersin devresinde (12 V; R1 = 100 Ω; R2 = 300 Ω ∥ R3 = 600 Ω) R3 sökülüyor. Yeni toplam akım, R1’in gerilimi ve R2’nin gerilimi ne olur? Söküm öncesiyle karşılaştır (önce: 40 mA, V1 = 4 V, V_grup = 8 V).`,
          given: [`V = ${K5.V} V`, `R1 = ${K5.R1} Ω`, `R2 = ${K5.R2} Ω (R3 yok)`],
          solution: [
            `Paralel grup artık yalnız R2: R_eş = ${K5.R1} + ${K5.R2} = ${K5.R1 + K5.R2} Ω.`,
            `I = ${K5.V} / ${K5.R1 + K5.R2} = ${fmt(K5.I * 1000, 0)} mA (40 mA’den azaldı).`,
            `V1 = ${fmt(K5.I * 1000, 0)} mA × ${K5.R1} Ω = ${fmt(K5.V1, 0)} V (4 V’tan azaldı); V2 = ${K5.V} − ${fmt(K5.V1, 0)} = ${fmt(K5.V2, 0)} V (8 V’tan arttı).`,
          ],
          answer: `I = ${fmt(K5.I * 1000, 0)} mA, V1 = ${fmt(K5.V1, 0)} V, V2 = ${fmt(K5.V2, 0)} V`,
          verify: [[K5.V2, (12 * 300) / 400, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Şekildeki merdiven devresinde ${K6.V} V, R1 = 2 kΩ, R2 = 6 kΩ, R3 = 1 kΩ, R4 = 2 kΩ. A düğümünün gerilimini, R2 akımını ve R4’ün gerilimini bul.`,
          fig: FIG_K6,
          given: [`V = ${K6.V} V`, 'R1 = 2 kΩ (seri)', 'R2 = 6 kΩ (A–toprak)', 'R3 + R4 = 1 kΩ + 2 kΩ (A–toprak)'],
          hint: 'En içten başla: R3 ve R4 seri, bu ikili R2’ye paralel.',
          solution: [
            `R3 + R4 = ${K6.R34 / 1000} kΩ (seri).`,
            `R2 ∥ (R3 + R4) = 6·3 / 9 = ${fmt(K6.RA / 1000, 0)} kΩ.`,
            `R_eş = 2 + ${fmt(K6.RA / 1000, 0)} = ${fmt(K6.Req / 1000, 0)} kΩ; I = ${K6.V} / ${fmt(K6.Req / 1000, 0)} kΩ = ${fmt(K6.I * 1000, 0)} mA.`,
            `V_A = ${fmt(K6.I * 1000, 0)} mA × ${fmt(K6.RA / 1000, 0)} kΩ = ${fmt(K6.VA, 0)} V. I2 = ${fmt(K6.VA, 0)} / 6 kΩ = ${fmt(K6.I2 * 1000, 0)} mA; I34 = ${fmt(K6.VA, 0)} / 3 kΩ = ${fmt(K6.I34 * 1000, 0)} mA (KAY: ${fmt(K6.I2 * 1000, 0)} + ${fmt(K6.I34 * 1000, 0)} = ${fmt(K6.I * 1000, 0)} ✓).`,
            `V4 = ${fmt(K6.I34 * 1000, 0)} mA × 2 kΩ = ${fmt(K6.V4, 0)} V; V3 = ${fmt(K6.I34 * K6.R3, 0)} V; KGY (R1–R3–R4 döngüsü): ${fmt(K6.I * K6.R1, 0)} + ${fmt(K6.I34 * K6.R3, 0)} + ${fmt(K6.V4, 0)} = ${fmt(K6.I * K6.R1 + K6.VA, 0)} V ✓.`,
          ],
          answer: `V_A = ${fmt(K6.VA, 0)} V, I2 = ${fmt(K6.I2 * 1000, 0)} mA, V4 = ${fmt(K6.V4, 0)} V`,
          verify: [
            [K6.VA, 6, 0.001],
            [K6.V4, 4, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${K7.V} V’luk bir kaynak R1 = ${K7.R1} kΩ üzerinden X düğümünü besliyor; X ile toprak arasında R2 = ${K7.R2} kΩ ve R3 = ${K7.R3} kΩ var. X düğümünün gerilimini, sadeleştirme yapmadan, X’te KAY yazarak (düğüm gerilimi yöntemi) bul ve sadeleştirmeyle sağla.`,
          given: [`V = ${K7.V} V`, `R1 = ${K7.R1} kΩ`, `R2 = ${K7.R2} kΩ`, `R3 = ${K7.R3} kΩ`],
          hint: 'R1’den X’e gelen akım (V − Vx)/R1; X’ten çıkan akımlar Vx/R2 ve Vx/R3.',
          solution: [
            'X’te KAY: (15 − Vx) / 1 = Vx / 2 + Vx / 3 (akımlar mA, dirençler kΩ).',
            '15 − Vx = Vx · (1/2 + 1/3) ⇒ 15 = Vx · (1 + 1/2 + 1/3) = Vx · 11/6.',
            `Vx = 15 · 6 / 11 = 90 / 11 ≈ ${fmt(K7.Vx, 3)} V.`,
            `Sadeleştirme ile sağlama: 2 ∥ 3 = 1,2 kΩ; Vx = 15 × 1,2 / (1 + 1,2) ≈ ${fmt(K7.Vchk, 3)} V ✓.`,
            `Akımlar: R1’den ${fmt(K7.V - K7.Vx, 3)} mA; R2’den ${fmt(K7.Vx / 2, 3)} mA, R3’ten ${fmt(K7.Vx / 3, 3)} mA; toplamları eşit ✓.`,
          ],
          answer: `Vx = 90/11 ≈ ${fmt(K7.Vx, 2)} V`,
          verify: [[K7.Vx, K7.Vchk, 0.001]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Bir devre şemasında iki direnç yan yana çizilmiş. Bunların seri mi, paralel mi, yoksa hiçbiri mi olduğuna nasıl karar verirsin? Bir ölçüt ver ve “hiçbiri” durumuna bir örnek göster.',
          solution: [
            'Çizimdeki konuma değil, uçların bağlı olduğu **düğümlere** bakılır.',
            '**Seri:** iki parça tek bir ortak düğümü paylaşır ve o düğüme başka hiçbir şey bağlı değildir → aynı akımı taşırlar.',
            '**Paralel:** iki parçanın her iki ucu da aynı iki düğüme bağlıdır → aynı gerilimi görürler.',
            '**Hiçbiri:** örneğin merdiven devresinde R1 ile R3: aralarındaki A düğümüne R2 de bağlı olduğu için seri değiller; uçları farklı düğümlere gittiği için paralel de değiller. Bu durumda önce başka grupları sadeleştirmek gerekir.',
          ],
          answer: 'Düğümlere bak: ortak düğümde başka kol yoksa seri, iki ucu da aynı düğümlerdeyse paralel; ikisi de değilse hiçbiri.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin devresini (12 V; R1 = 100 Ω; R2 = 300 Ω ∥ R3 = 600 Ω) çözen bir öğrenci toplam akımı doğru olarak 40 mA buluyor, sonra R2’nin akımını 12 V / 300 Ω = 40 mA ve R3’ün akımını 12 V / 600 Ω = 20 mA hesaplıyor. Çözümü yorumla, hatayı bul ve düzelt.',
          solution: [
            'Sağlama hatayı hemen gösterir: kol akımlarının toplamı 40 + 20 = 60 mA, toplam akım ise 40 mA. KAY bozulmuş.',
            'Hata: paralel gruba kaynağın 12 V’u verilmiş. Oysa R1 grubun önünde seridir ve 40 mA × 100 Ω = 4 V’u alır; grubun gerilimi 12 − 4 = 8 V’tur.',
            'Düzeltme: I2 = 8 / 300 ≈ 26,7 mA, I3 = 8 / 600 ≈ 13,3 mA; toplam 40 mA ✓.',
          ],
          answer: 'Gruba 12 V değil 8 V düşer; I2 ≈ 26,7 mA, I3 ≈ 13,3 mA (toplam 40 mA).',
          verify: [[8 / 300 + 8 / 600, 0.04, 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Karma bir devrede paralel gruptan bir direnç sökülünce, önündeki seri direncin gerilimi azalır ama gruptaki diğer direncin gerilimi artar. Bu görünüşteki “ters” davranışı hesap yapmadan, adım adım akıl yürüterek açıkla.',
          solution: [
            'Bir kol sökülünce paralel grubun eşdeğer direnci büyür (bir akım yolu kayboldu).',
            'Seri zincirde toplam direnç büyür; kaynak gerilimi sabit olduğu için toplam akım azalır.',
            'Seri direncin gerilimi I · R_seri olduğu için akımla birlikte azalır.',
            'KGY: grup gerilimi = kaynak − seri düşüm. Seri düşüm azaldığına göre grup gerilimi artar; gruptaki kalan direnç bu artmış gerilimi görür ve akımı da artar.',
            'Sonuç: değişiklik hep birlikte dağılır; karma devrede tek bir parçaya dokunmak bütün gerilim ve akımları değiştirir.',
          ],
          answer: 'Grup direnci ↑ → toplam akım ↓ → seri düşüm ↓ → (KGY) grup gerilimi ↑.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `${K11.V} V’luk bir aküyle iki adet ${K11.Vl} V / ${fmt(K11.Il, 1)} A’lik lambayı yakmak istiyorsun. (a) Lambalar paralel ve önlerinde ortak bir seri dirençle; (b) lambalar birbirine seri, dirençsiz. İki tasarımı hesapla, biri bozulunca ne olacağını incele ve seçimini gerekçelendir. Lambaları sabit dirençli say.`,
          solution: [
            `Lamba direnci: ${K11.Vl} / ${fmt(K11.Il, 1)} = ${fmt(K11.Rl, 0)} Ω.`,
            `(a) İki lamba paralel ${fmt(K11.Rl / 2, 0)} Ω, toplam ${fmt(2 * K11.Il, 0)} A ister. Seri dirence ${K11.V - K11.Vl} V kalır: R_s = ${K11.V - K11.Vl} / ${fmt(2 * K11.Il, 0)} = ${fmt(K11.Rs, 0)} Ω; dirençte ${fmt(K11.Ps, 0)} W ısı (P = V · I, enerjinin yarısı boşa gider). Bir lamba bozulursa: I = ${K11.V} / (${fmt(K11.Rs, 0)} + ${fmt(K11.Rl, 0)}) ≈ ${fmt(K11.I1, 3)} A, kalan lambanın gerilimi ≈ ${fmt(K11.Vl1, 1)} V: anma geriliminin %${fmt((K11.Vl1 / K11.Vl - 1) * 100, 0)} üstü, o da kısa sürede yanabilir.`,
            `(b) Seri iki lamba ${fmt(2 * K11.Rl, 0)} Ω; I = ${K11.V} / ${fmt(2 * K11.Rl, 0)} = ${fmt(K11.V / (2 * K11.Rl), 1)} A, her lamba tam ${K11.Vl} V görür; direnç ve kayıp yoktur. Biri bozulunca ikisi de söner ama diğeri zarar görmez.`,
            'Seçim: verim ve güvenlik için (b). Lambaların bağımsız yanması şartsa (a) yerine her lambaya ayrı seri direnç (her biri 12 Ω) konmalıdır; böylece biri bozulunca diğerinin gerilimi değişmez.',
            'Değerlendirme: iki tasarımın hesabı, arıza durumu analizi (KGY ile), güç kaybı ve gerekçeli seçim.',
          ],
          answer: `(a) R_s = ${fmt(K11.Rs, 0)} Ω, ${fmt(K11.Ps, 0)} W kayıp, arızada kalan lamba ≈ ${fmt(K11.Vl1, 0)} V; (b) kayıpsız, tercih edilir.`,
          verify: [
            [K11.Rs, 6, 0.001],
            [K11.Vl1, 8, 0.001],
          ],
        },
      ],
    },

    // ================================================================== 2.6
    {
      id: 'l2-guc',
      intro: [
        { h: 'Konu özeti: güç, enerji ve ısınma' },
        { p: 'Bir parçadan geçen her coulomb, parçanın uçlarındaki gerilim kadar enerji bırakır. Saniyede bırakılan enerji **güçtür**; birimi **watt (W)** = J/s. Gerilimin tanımı (J/C) ile akımın tanımı (C/s) çarpılınca J/s elde edilir.' },
        { formula: 'P = V · I = I² · R = V² / R', where: 'V: parçanın **kendi uçlarındaki** gerilim · I: parçadan geçen akım · R: direnç. Elindeki bilgiye uygun biçimi seç.' },
        { p: 'Akım neden **karesiyle** girer? Akımı iki katına çıkarmak için gerilim de iki katına çıkmalıdır; saniyede iki kat yük geçer ve her yük iki kat enerji bırakır: 4 kat güç. Dirençlerde bu güç tamamen ısıya dönüşür (Joule ısınması).' },
        { fig: FIG_GUC, caption: '100 Ω’luk dirençte güç gerilimin karesiyle artar: 5 V’ta 0,25 W, 10 V’ta 1 W.' },
        { p: 'Her parçanın güvenle dayanabildiği bir güç sınırı vardır: **anma gücü** (breadboard dirençlerinde genelde ¼ W). Tasarımda **yarım güç kuralı** uygulanır: parça anma gücünün en fazla yarısında çalıştırılır. Aşılırsa parça ısınır, değeri kayar, kararır ve yanar.' },
        { formula: 'E = P · t', where: 'E: enerji · P: güç · t: süre. 1 kWh = 1000 W × 1 saat = 3,6 × 10⁶ J; faturadaki birim kWh’dir.' },
        { box: 'mistake', text: 'P = V · I’da kaynak gerilimini kullanmak: bir parçanın gücü o parçanın uçlarındaki gerilimle bulunur (LED devresinde direncin gücü kaynak gerilimiyle değil, direncin üzerindeki gerilimle). Watt ile watt-saati karıştırmak da yaygındır: watt bir hız, watt-saat birikmiş enerjidir.' },
        { box: 'tip', text: 'Aynı gücü taşımak için akımı düşürmek kablo kaybını karesiyle azaltır (kayıp = I² · R_kablo). Enerji iletim hatlarının yüksek gerilimle çalışmasının nedeni budur.' },
        { recap: ['P = V·I = I²R = V²/R (W).', 'Gerilim ya da akım iki katı → dirençte güç dört katı.', 'Yarım güç kuralı: anma ≥ 2 × harcanan güç.', 'E = P · t; 1 kWh = 1000 W · 1 h.'] },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Watt ile kilovat-saat arasındaki fark nedir? “Bu lamba 100 kWh” ve “ayda 30 kWh harcadı” cümlelerinden hangisi doğrudur, neden?',
          solution: [
            '**Watt (W)** güçtür: enerjinin harcanma **hızı** (saniyede joule).',
            '**Kilovat-saat (kWh)** enerjidir: belirli bir güçle belirli bir süre boyunca harcanan **toplam** miktar (1 kWh = 1000 W × 1 saat).',
            '“Lamba 100 kWh” yanlıştır; lambanın bir gücü vardır (ör. 100 W). “Ayda 30 kWh harcadı” doğrudur; bir süre boyunca biriken enerjiyi anlatır.',
          ],
          answer: 'W hız, kWh miktardır; “ayda 30 kWh harcadı” doğru, “lamba 100 kWh” yanlış.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${G2.V} V’ta ${fmt(G2.I, 1)} A çeken bir cihazın gücü kaç watt’tır?`,
          given: [`V = ${G2.V} V`, `I = ${fmt(G2.I, 1)} A`],
          solution: [`P = V · I.`, `P = ${G2.V} × ${fmt(G2.I, 1)} = ${fmt(G2.P, 0)} W.`],
          answer: `${fmt(G2.P, 0)} W`,
          verify: [[G2.P, 18, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: `${G3.R} Ω’luk bir dirençten ${fmt(G3.I * 1000, 0)} mA geçiyor. Direncin harcadığı güç kaç watt’tır? ¼ W direnç yeter mi?`,
          given: [`R = ${G3.R} Ω`, `I = ${fmt(G3.I * 1000, 0)} mA`],
          solution: [`P = I² · R = (${fmt(G3.I, 2)})² × ${G3.R} = ${fmt(G3.I * G3.I, 4)} × ${G3.R} = ${fmt(G3.P, 2)} W.`, `Sağlama: V = I · R = ${fmt(G3.V, 0)} V; P = V · I = ${fmt(G3.V, 0)} × ${fmt(G3.I, 2)} = ${fmt(G3.V * G3.I, 2)} W ✓.`, `${fmt(G3.P, 2)} W > 0,25 W: ¼ W yetmez; yarım güç kuralıyla en az ${fmt(2 * G3.P, 1)} W → 2 W’lık direnç.`],
          answer: `${fmt(G3.P, 2)} W; ¼ W yetmez.`,
          verify: [[G3.P, G3.V * G3.I, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${G4.R} Ω’luk bir direnç ${G4.V} V’a bağlanıyor. Harcanan güç nedir? Yarım güç kuralına göre hangi anma gücü seçilmeli (¼, ½, 1, 2 W)?`,
          given: [`V = ${G4.V} V`, `R = ${G4.R} Ω`],
          solution: [
            `P = V² / R = ${G4.V * G4.V} / ${G4.R} ≈ ${fmt(G4.P, 3)} W.`,
            `Sağlama: I = ${G4.V} / ${G4.R} ≈ ${fmt(G4.I * 1000, 1)} mA; P = V · I ≈ ${fmt(G4.V * G4.I, 3)} W ✓.`,
            `Yarım güç kuralı: anma ≥ 2 × ${fmt(G4.P, 3)} ≈ ${fmt(2 * G4.P, 2)} W. ¼ W ve ½ W yetmez → 1 W.`,
          ],
          answer: `≈ ${fmt(G4.P, 2)} W; 1 W’lık direnç`,
          verify: [[G4.P, G4.V * G4.I, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${G5.P} W’lık bir elektrikli ısıtıcı günde ${G5.h} saat, ${G5.d} gün çalışıyor. Ayda kaç kWh harcar? Birim fiyat ${G5.tl} TL/kWh ise maliyet nedir?`,
          given: [`P = ${G5.P} W`, `${G5.h} saat/gün`, `${G5.d} gün`, `${G5.tl} TL/kWh`],
          solution: [`P = ${G5.P} W = ${fmt(G5.P / 1000, 1)} kW.`, `t = ${G5.h} × ${G5.d} = ${G5.h * G5.d} saat.`, `E = P · t = ${fmt(G5.P / 1000, 1)} kW × ${G5.h * G5.d} h = ${fmt(G5.kWh, 0)} kWh.`, `Maliyet: ${fmt(G5.kWh, 0)} × ${G5.tl} = ${fmt(G5.cost, 0)} TL.`],
          answer: `${fmt(G5.kWh, 0)} kWh, ${fmt(G5.cost, 0)} TL`,
          verify: [
            [G5.kWh, 180, 0.001],
            [G5.cost, (1500 * 4 * 30 * 3) / 1000, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: `${G6.V} V’luk bir kaynaktan kırmızı bir LED’i (≈ ${fmt(VF_RED, 1)} V) yaklaşık ${fmt(G6.I * 1000, 0)} mA ile yakacaksın. Seri direnci hesapla; E12’den ${G6.Rstd} Ω seçince akım ve direncin gücü ne olur? ¼ W direnç yarım güç kuralını sağlar mı?`,
          given: [`V = ${G6.V} V`, `V_LED ≈ ${fmt(VF_RED, 1)} V`, `I ≈ ${fmt(G6.I * 1000, 0)} mA`],
          solution: [
            `Dirence kalan: ${G6.V} − ${fmt(VF_RED, 1)} = ${fmt(G6.VR, 1)} V; R = ${fmt(G6.VR, 1)} / ${fmt(G6.I, 2)} = ${fmt(G6.R, 0)} Ω.`,
            `${G6.Rstd} Ω ile: I = ${fmt(G6.VR, 1)} / ${G6.Rstd} ≈ ${fmt(G6.Istd * 1000, 1)} mA.`,
            `P_R = V_R · I = ${fmt(G6.VR, 1)} × ${fmt(G6.Istd, 4)} ≈ ${fmt(G6.P, 3)} W (kaynak gerilimi değil, direncin gerilimi kullanılır!).`,
            `¼ W’ın yarısı 0,125 W < ${fmt(G6.P, 3)} W: kural sağlanmaz; ½ W direnç seçilmeli. LED’in kendisi yalnız ≈ ${fmt(VF_RED * G6.Istd * 1000, 0)} mW harcar; enerjinin çoğu dirençte ısıya gider.`,
          ],
          answer: `R ≈ ${fmt(G6.R, 0)} Ω → ${G6.Rstd} Ω; ≈ ${fmt(G6.Istd * 1000, 1)} mA, ≈ ${fmt(G6.P, 2)} W → ½ W direnç`,
          verify: [[G6.P, (G6.VR * G6.VR) / G6.Rstd, 0.001]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `Üzerinde “${G7.V} V, ${G7.P} W” yazan bir lambanın direncini ve normal akımını bul. Lambayı ${G7.V2} V’a bağlarsan (direncini sabit kabul ederek) gücü ne olur? Gerçek lambada sonuç neden biraz farklı çıkar?`,
          given: [`V_anma = ${G7.V} V`, `P_anma = ${G7.P} W`, `V′ = ${G7.V2} V`],
          solution: [
            `R = V² / P = ${G7.V * G7.V} / ${G7.P} = ${fmt(G7.R, 0)} Ω; I = P / V = ${G7.P} / ${G7.V} = ${fmt(G7.I, 1)} A.`,
            `${G7.V2} V’ta: P′ = V′² / R = ${G7.V2 * G7.V2} / ${fmt(G7.R, 0)} = ${fmt(G7.P2, 1)} W, yani anma gücünün dörtte biri (gerilim yarı → güç dörtte bir).`,
            'Gerçek flamanın direnci sıcaklıkla artar; düşük gerilimde flaman daha soğuk ve direnci daha küçük olduğu için akım ve güç bu hesaptan biraz büyük çıkar.',
          ],
          answer: `R = ${fmt(G7.R, 0)} Ω, I = ${fmt(G7.I, 1)} A; ${G7.V2} V’ta ≈ ${fmt(G7.P2, 1)} W`,
          verify: [
            [G7.R, 24, 0.001],
            [G7.P2, G7.P / 4, 0.001],
          ],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: `${G8.P} W’lık bir yük, toplam direnci ${fmt(G8.Rc, 1)} Ω olan bir kabloyla besleniyor. Yük (a) ${G8.Va} V, (b) ${G8.Vb} V ile çalışırsa kabloda kaçar watt kaybolur? Sonucu yorumla. (Akımı I ≈ P / V ile bul; kablodaki küçük düşümü ihmal et.)`,
          given: [`P = ${G8.P} W`, `R_kablo = ${fmt(G8.Rc, 1)} Ω`, `V = ${G8.Va} V ya da ${G8.Vb} V`],
          solution: [
            `(a) I = ${G8.P} / ${G8.Va} = ${fmt(G8.Ia, 0)} A; kayıp = I² · R = ${fmt(G8.Ia, 0)}² × ${fmt(G8.Rc, 1)} = ${fmt(G8.La, 0)} W (gücün %${fmt((G8.La / G8.P) * 100, 0)}’i).`,
            `(b) I = ${G8.P} / ${G8.Vb} = ${fmt(G8.Ib, 0)} A; kayıp = ${fmt(G8.Ib, 0)}² × ${fmt(G8.Rc, 1)} = ${fmt(G8.Lb, 0)} W (%${fmt((G8.Lb / G8.P) * 100, 1)}).`,
            `Gerilim ${G8.Vb / G8.Va} kat artınca akım ${G8.Vb / G8.Va} kat azaldı, kayıp ${fmt(G8.La / G8.Lb, 0)} kat (${G8.Vb / G8.Va}²) azaldı.`,
            'Yorum: kayıp akımın karesiyle büyür; bu yüzden enerji uzak mesafelere yüksek gerilimle taşınır.',
          ],
          answer: `(a) ${fmt(G8.La, 0)} W · (b) ${fmt(G8.Lb, 0)} W; ${fmt(G8.La / G8.Lb, 0)} kat azalma`,
          verify: [
            [G8.La / G8.Lb, (G8.Vb / G8.Va) ** 2, 0.001],
            [G8.La, 80, 0.001],
          ],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Bir dirençte akım iki katına çıkınca güç neden iki değil dört katına çıkar? Gerilim ve yük akışı üzerinden fiziksel olarak açıkla.',
          solution: [
            'Direnç sabitken akımı iki katına çıkarmak için uçlardaki gerilimi de iki katına çıkarmak gerekir (V = I · R).',
            'Güç = saniyede geçen yük × her yükün bıraktığı enerji. Akım iki kat → saniyede iki kat yük geçer; gerilim iki kat → her coulomb iki kat enerji bırakır.',
            'İki etki çarpılır: 2 × 2 = 4 kat güç. Formülde bu P = I² · R (ya da P = V² / R) olarak görünür.',
          ],
          answer: 'Hem saniyede geçen yük hem her yükün bıraktığı enerji iki katına çıkar: 2 × 2 = 4.',
        },
        {
          kind: 'yorum',
          diff: 2,
          q: '100 Ω, ¼ W’lık bir direnç 5 V’ta sorunsuz çalışıyor. Bir öğrenci “gerilimi 10 V yapsam güç 0,5 W olur, direnç biraz ısınır ama dayanır” diyor. Bu tahmini yorumla.',
          solution: [
            '5 V’ta P = 25 / 100 = 0,25 W: direnç zaten tam anma gücünde, yarım güç kuralına göre sınırın iki katında çalışıyor.',
            '10 V’ta P = 100 / 100 = 1 W: gerilim iki katına çıkınca güç dört katına çıkar, iki katına değil. Öğrencinin hatası gücü gerilimle doğru orantılı sanmasıdır.',
            '1 W, ¼ W’lık direncin anma gücünün dört katıdır; direnç hızla aşırı ısınır, kararır ve yanarak açık devre olur. Bu gerilimde en az 2 W’lık bir direnç gerekir.',
          ],
          answer: 'Yanlış: güç 4 katına (1 W) çıkar; ¼ W direnç yanar, en az 2 W gerekir.',
          verify: [[(10 * 10) / 100, 4 * ((5 * 5) / 100), 0.001]],
        },
        {
          kind: 'yorum',
          diff: 3,
          q: `Bir devrede ${G11.R / 1000} kΩ, ¼ W’lık bir dirençten sürekli ${fmt(G11.I * 1000, 0)} mA geçiyor ve dokununca çok sıcak. Durumu hesapla, yorumla ve ne yapılması gerektiğini söyle.`,
          solution: [
            `P = I² · R = (${fmt(G11.I, 2)})² × ${G11.R} = ${fmt(G11.P, 2)} W.`,
            `Anma gücü ${fmt(G11.rating, 2)} W; harcanan güç bunun ${fmt(G11.P / G11.rating, 1)} katı. Direnç aşırı yüklü: sıcaklığı yüksek, değeri kayıyor olabilir, ömrü çok kısalır ve sonunda yanar.`,
            `Yarım güç kuralı: anma ≥ 2 × ${fmt(G11.P, 2)} = ${fmt(2 * G11.P, 1)} W → 1 W’lık direnç.`,
            'Ayrıca devrenin gerçekten bu akıma ihtiyacı olup olmadığı sorgulanmalı; gereksizse direnç değeri büyütülerek akım ve ısı azaltılabilir.',
          ],
          answer: `${fmt(G11.P, 2)} W, anma gücünün ${fmt(G11.P / G11.rating, 1)} katı; en az 1 W direnç gerekir.`,
          verify: [[G11.P, 0.4, 0.001]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: `USB’den (${G12.V} V, en fazla 500 mA) beslenen ve yaklaşık ${G12.P} W ısı üreten küçük bir el ısıtıcısı için ısıtıcı direnç tasarla. Direnç değerini, E12’den standart değerini, gerçek gücü, çekilen akımı ve direncin anma gücünü belirleyip gerekçelendir.`,
          solution: [
            `İstenen: P = V² / R ⇒ R = V² / P = ${G12.V * G12.V} / ${G12.P} = ${fmt(G12.R, 0)} Ω.`,
            `E12’de ${fmt(G12.R, 0)} yok; komşular 22 Ω ve ${G12.Rstd} Ω. 22 Ω daha çok akım çeker (≈ 227 mA, ≈ 1,14 W); ${G12.Rstd} Ω güvenli tarafta kalır.`,
            `${G12.Rstd} Ω ile: P = ${G12.V * G12.V} / ${G12.Rstd} ≈ ${fmt(G12.Pstd, 2)} W; I = ${G12.V} / ${G12.Rstd} ≈ ${fmt(G12.I, 0)} mA < 500 mA ✓.`,
            `Anma gücü: yarım güç kuralıyla ≥ 2 × ${fmt(G12.Pstd, 2)} ≈ ${fmt(2 * G12.Pstd, 1)} W → 2 W (ısının amaç olduğu bir üründe 3 W daha da rahat olur).`,
            'Değerlendirme: formül seçimi (V sabit → P = V²/R), standart değer, USB akım sınırı ve güç payı gerekçesi.',
          ],
          answer: `R = ${G12.Rstd} Ω, ≈ ${fmt(G12.Pstd, 2)} W, ≈ ${fmt(G12.I, 0)} mA; 2 W direnç`,
          verify: [
            [G12.Pstd, 25 / 27, 0.001],
            [G12.I, (5 / 27) * 1000, 0.001],
          ],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Gerilimin (V = W / Q) ve akımın (I = Q / t) tanımlarından başlayarak P = V · I olduğunu türet. Sonra Ohm yasasını kullanarak P = I² · R ve P = V² / R biçimlerini elde et.',
          solution: [
            'Güç, birim zamandaki enerjidir: P = W / t.',
            'W / t = (W / Q) · (Q / t) yazılabilir (Q’lar sadeleşir). İlk çarpan gerilim, ikinci çarpan akımdır: P = V · I. Birimler: (J/C) · (C/s) = J/s = W.',
            'V = I · R koyarsan: P = (I · R) · I = I² · R.',
            'I = V / R koyarsan: P = V · (V / R) = V² / R. ∎',
            'Not: üç biçim aynı parça için aynı sonucu verir; hangisinin kullanılacağı hangi iki büyüklüğün bilindiğine bağlıdır.',
          ],
          answer: 'P = W/t = (W/Q)(Q/t) = V·I; V = IR ile I²R, I = V/R ile V²/R.',
        },
      ],
    },
  ],
};
