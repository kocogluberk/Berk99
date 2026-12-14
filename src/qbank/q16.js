// Soru Bankası — Seviye 16: AC devre analizi ve güç (üniversite)
// Tüm sayılar aşağıdaki sabitlerden hesaplanır; metinler şablonla bu değerleri kullanır.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const Q = (kind, diff, q, solution, answer, more = {}) => ({ kind, diff, q, solution, answer, ...more });
const PI2 = 2 * Math.PI;
const deg = (r) => (r * 180) / Math.PI;
const rad = (d) => (d * Math.PI) / 180;
const SQ2 = Math.SQRT2;
const SQ3 = Math.sqrt(3);

// küçük karmaşık sayı yardımcıları
const cx = (re, im = 0) => ({ re, im });
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => { const d = b.re * b.re + b.im * b.im; return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d); };
const cabs = (a) => Math.hypot(a.re, a.im);
const carg = (a) => Math.atan2(a.im, a.re);
const cpar = (a, b) => cdiv(cmul(a, b), cadd(a, b));

// ---------------------------------------------------------------- 16.1 fazör
const XC100 = 1 / (PI2 * 100 * 1e-6);
const XL1k = PI2 * 1000 * 0.01;
const z3 = cx(30, 40);
const f4 = { R: 1050, Rr: 1000, Vm: 5 };
f4.Z = Math.hypot(f4.R, XC100);
f4.th = deg(Math.atan(XC100 / f4.R));
f4.I = f4.Vm / SQ2 / f4.Z;
f4.VR = f4.I * f4.Rr;
const fc5 = 1 / (PI2 * 1050 * 1e-6);
const f6 = { Vm: 10, w: 1000, R: 10, L: 0.01 };
f6.Z = cx(f6.R, f6.w * f6.L);
f6.Im = f6.Vm / cabs(f6.Z);
const f7 = { Vm: 10, w: 1000, R: 100, L: 0.1, C: 5e-6 };
f7.Zp = cpar(cx(0, f7.w * f7.L), cx(0, -1 / (f7.w * f7.C)));
f7.Z = cadd(cx(f7.R), f7.Zp);
f7.I = cdiv(cx(f7.Vm), f7.Z);
f7.Vp = cmul(f7.I, f7.Zp);
const f10 = { dt: 1.572e-3, T: 10e-3, R: 1050 };
f10.th = (360 * f10.dt) / f10.T;
f10.XC = f10.R * Math.tan(rad(f10.th));
f10.C = 1 / (PI2 * 100 * f10.XC);
const f11 = { f: 1000, C: 100e-9, th: 30, Rsel: 2700 };
f11.XC = 1 / (PI2 * f11.f * f11.C);
f11.R = f11.XC / Math.tan(rad(f11.th));
f11.thSel = deg(Math.atan(f11.XC / f11.Rsel));

const phasePlot = plot({
  series: [
    { fn: (t) => Math.sin(PI2 * 100 * t * 1e-3), label: 'v (kaynak)' },
    { fn: (t) => 0.55 * Math.sin(PI2 * 100 * t * 1e-3 + rad(f4.th)), label: 'i (ölçekli)' },
  ],
  x0: 0, x1: 20, y0: -1.1, y1: 1.1,
  xlabel: 't / ms (100 Hz)', ylabel: 'normalize',
});

// ---------------------------------------------------------------- 16.2 rezonans
const r2 = { L: 1e-3, C: 1e-9 };
r2.f0 = 1 / (PI2 * Math.sqrt(r2.L * r2.C));
const r3 = { f0: 10e3, Q: 20 };
r3.BW = r3.f0 / r3.Q;
const RZ = { L: 0.1, C: 1e-6, R: 151, Vm: 5 };
RZ.w0 = 1 / Math.sqrt(RZ.L * RZ.C);
RZ.f0 = RZ.w0 / PI2;
RZ.Q = Math.sqrt(RZ.L / RZ.C) / RZ.R;
RZ.BW = RZ.f0 / RZ.Q;
RZ.Vrms = RZ.Vm / SQ2;
RZ.I0 = RZ.Vrms / RZ.R;
RZ.VC = RZ.I0 / (RZ.w0 * RZ.C);
RZ.a = RZ.R / (2 * RZ.L);
RZ.w1 = -RZ.a + Math.sqrt(RZ.a ** 2 + RZ.w0 ** 2);
RZ.w2 = RZ.a + Math.sqrt(RZ.a ** 2 + RZ.w0 ** 2);
const r7 = { f: 200 };
r7.XL = PI2 * r7.f * RZ.L;
r7.XC = 1 / (PI2 * r7.f * RZ.C);
r7.Z = Math.hypot(RZ.R, r7.XL - r7.XC);
r7.I = RZ.Vrms / r7.Z;
r7.VR = r7.I * 100;
const r10 = { R: 61 };
r10.Q = Math.sqrt(RZ.L / RZ.C) / r10.R;
r10.VC = r10.Q * RZ.Vrms;
const r11 = { f0: 1000, BW: 100, C: 100e-9 };
r11.w0 = PI2 * r11.f0;
r11.L = 1 / (r11.w0 ** 2 * r11.C);
r11.Q = r11.f0 / r11.BW;
r11.R = (r11.w0 * r11.L) / r11.Q;

const resPlot = plot({
  series: [151, 61].map((R) => ({
    fn: (f) => { const X = PI2 * f * RZ.L - 1 / (PI2 * f * RZ.C); return (RZ.Vrms / Math.hypot(R, X)) * 1000; },
    label: `R = ${R} Ω`,
  })),
  x0: 200, x1: 900, y0: 0, y1: 60,
  xlabel: 'f / Hz', ylabel: 'I_rms / mA',
  vlines: [{ x: RZ.f0, label: 'f₀' }],
});

// ---------------------------------------------------------------- 16.3 güç
const g2 = { V: 230, I: 5, pf: 0.8 };
g2.S = g2.V * g2.I;
g2.P = g2.S * g2.pf;
g2.Q = g2.S * Math.sqrt(1 - g2.pf ** 2);
const g3 = { V: 230, I: 6.5, P: 1200 };
g3.S = g3.V * g3.I;
g3.pf = g3.P / g3.S;
g3.Q = Math.sqrt(g3.S ** 2 - g3.P ** 2);
const G = { V: 12, f: 50, L: 0.05, R: 10, Rw: 0.5, Rs: 0.2 };
G.XL = PI2 * G.f * G.L;
G.Rt = G.R + G.Rw + G.Rs;
G.Z = Math.hypot(G.Rt, G.XL);
G.I = G.V / G.Z;
G.pf = G.Rt / G.Z;
G.S = G.V * G.I;
G.Pload = G.I ** 2 * (G.R + G.Rw);
G.P = G.I ** 2 * G.Rt;
G.Qr = G.I ** 2 * G.XL;
const g5 = { V: 230, Z: cx(30, 40) };
g5.I = cdiv(cx(g5.V), g5.Z);
g5.S = cmul(cx(g5.V), cx(g5.I.re, -g5.I.im));
g5.Ia = cabs(g5.I);
const g6 = { P1: 2000, pf1: 0.8, P2: 1000, V: 230 };
g6.Q1 = g6.P1 * Math.tan(Math.acos(g6.pf1));
g6.P = g6.P1 + g6.P2;
g6.S = Math.hypot(g6.P, g6.Q1);
g6.pf = g6.P / g6.S;
g6.I = g6.S / g6.V;
g6.I1 = g6.P1 / (g6.V * g6.pf1);
g6.I2 = g6.P2 / g6.V;
const g10 = { P: 900, V: 230, I: 5 };
g10.S = g10.V * g10.I;
g10.pf = g10.P / g10.S;
g10.Q = Math.sqrt(g10.S ** 2 - g10.P ** 2);
const g11 = { V: 230, Imax: 16, Pm: 2500, pfm: 0.7 };
g11.Smax = g11.V * g11.Imax;
g11.Qm = g11.Pm * Math.tan(Math.acos(g11.pfm));
g11.Pmax = Math.sqrt(g11.Smax ** 2 - g11.Qm ** 2);
g11.Ph = g11.Pmax - g11.Pm;
g11.PhUnity = g11.Smax - g11.Pm;
const g12 = { P: 2000, V: 230, Rl: 0.5, pf: 0.6 };
g12.I1 = g12.P / (g12.V * g12.pf);
g12.I2 = g12.P / g12.V;
g12.L1 = g12.I1 ** 2 * g12.Rl;
g12.L2 = g12.I2 ** 2 * g12.Rl;

// ---------------------------------------------------------------- 16.4 pf düzeltme
const W = PI2 * 50;
const p2 = { P: 10e3, pf1: 0.6 };
p2.Qc = p2.P * Math.tan(Math.acos(p2.pf1));
const p3 = { P: 15e3, pf1: 0.7, pf2: 0.95, V: 230 };
p3.t1 = Math.tan(Math.acos(p3.pf1));
p3.t2 = Math.tan(Math.acos(p3.pf2));
p3.Qc = p3.P * (p3.t1 - p3.t2);
p3.C = p3.Qc / (W * p3.V ** 2);
p3.pfNew = p3.P / Math.hypot(p3.P, p3.P * p3.t1 - W * p3.C * p3.V ** 2);
p3.I1 = p3.P / (p3.V * p3.pf1);
p3.I2 = p3.P / (p3.V * p3.pf2);
const PF = { V: 12, R: 20.5, L: 0.1 };
PF.XL = W * PF.L;
PF.Z2 = PF.R ** 2 + PF.XL ** 2;
PF.G = PF.R / PF.Z2;
PF.B = PF.XL / PF.Z2;
PF.C = PF.B / W;
PF.pf = PF.R / Math.sqrt(PF.Z2);
PF.I1 = PF.V / Math.sqrt(PF.Z2);
PF.I2 = PF.V * PF.G;
PF.P = PF.I1 ** 2 * PF.R;
PF.Qv = PF.I1 ** 2 * PF.XL;
const p9 = { C: 200e-6 };
p9.Bnet = W * p9.C - PF.B;
p9.I = PF.V * Math.hypot(PF.G, p9.Bnet);
const p10 = { V: 230, P: 3000, pf1: 0.75, pf2: 0.95, Csel: 100e-6 };
p10.Q1 = p10.P * Math.tan(Math.acos(p10.pf1));
p10.Q2 = p10.P * Math.tan(Math.acos(p10.pf2));
p10.Qc = p10.Q1 - p10.Q2;
p10.C = p10.Qc / (W * p10.V ** 2);
p10.QcSel = W * p10.Csel * p10.V ** 2;
p10.pfSel = p10.P / Math.hypot(p10.P, p10.Q1 - p10.QcSel);

const pfPlot = plot({
  series: [{ fn: (c) => PF.V * Math.hypot(PF.G, W * c * 1e-6 - PF.B) * 1000, label: 'kaynak akımı' }],
  x0: 0, x1: 160, y0: 0, y1: 400,
  xlabel: 'C_pf / µF', ylabel: 'I / mA',
  vlines: [{ x: PF.C * 1e6, label: 'pf = 1' }],
});

// ---------------------------------------------------------------- 16.5 trafo
const t2 = { V1: 230, V2: 23, RL: 10 };
t2.n = t2.V2 / t2.V1;
t2.Zin = t2.RL / t2.n ** 2;
const t3 = { V1: 230, V2: 12, RL: 4 };
t3.n = t3.V2 / t3.V1;
t3.I2 = t3.V2 / t3.RL;
t3.I1 = t3.I2 * t3.n;
t3.Zin = t3.RL / t3.n ** 2;
const t4 = { V: 12, Rs: 40, RL: 10 };
t4.P1 = (t4.V / (t4.Rs + t4.RL)) ** 2 * t4.RL;
t4.n = Math.sqrt(t4.RL / t4.Rs);
t4.P2 = (t4.V / (2 * t4.Rs)) ** 2 * t4.Rs;
const t5 = { Rs: 800, RL: 8 };
t5.n = Math.sqrt(t5.RL / t5.Rs);
const t7 = { VL: 400, IL: 10, pf: 0.85 };
t7.P = SQ3 * t7.VL * t7.IL * t7.pf;
t7.S = SQ3 * t7.VL * t7.IL;
t7.Q = t7.S * Math.sin(Math.acos(t7.pf));
const t8 = { VL: 400, Z: cx(30, 40) };
t8.Vph = t8.VL / SQ3;
t8.Iy = t8.Vph / cabs(t8.Z);
t8.Py = 3 * t8.Iy ** 2 * t8.Z.re;
t8.Qy = 3 * t8.Iy ** 2 * t8.Z.im;
t8.Id = t8.VL / cabs(t8.Z);
t8.ILd = SQ3 * t8.Id;
t8.Pd = 3 * t8.Id ** 2 * t8.Z.re;
const t11 = { V1: 230, V2: 12, I2: 2, reg: 0.1, N1: 1150 };
t11.V2nl = t11.V2 * (1 + t11.reg);
t11.N2 = Math.round((t11.N1 * t11.V2nl) / t11.V1);
t11.VA = t11.V2 * t11.I2;
t11.I1 = t11.VA / t11.V1;
const t12 = { P: 100e3, R: 1, V1: 400, V2: 10e3 };
t12.I1 = t12.P / t12.V1;
t12.I2 = t12.P / t12.V2;
t12.L1 = t12.I1 ** 2 * t12.R;
t12.L2 = t12.I2 ** 2 * t12.R;

export default {
  level: 16,
  lessons: [
    // ================================================================ 16.1
    {
      id: 'l16-fazor',
      intro: [
        { h: 'Fazör: sinüsü bir karmaşık sayıyla taşımak' },
        { p: 'Doğrusal bir devre tek frekanslı sinüsle sürülürse **kararlı halde** bütün akım ve gerilimler aynı frekansta sinüs olur; yalnız genlik ve faz değişir. Bu yüzden v(t) = V_m·cos(ωt + θ) yerine **fazör** V = V_m∠θ yazılır (Euler: v = Re{V·e^(jωt)}). Türev jω ile çarpmaya dönüşür; devre V = I·Z ile, karmaşık sayılarla çözülür.' },
        { formula: 'Z_R = R      Z_L = jωL      Z_C = 1/(jωC) = −j/(ωC)      ω = 2πf', where: 'Z: empedans [Ω]; reaktanslar X_L = ωL, X_C = 1/(ωC). Seri elemanlarda empedanslar, paralelde admitanslar (Y = 1/Z) toplanır.' },
        { table: { head: ['Eleman', 'Empedans', 'Faz ilişkisi'], rows: [['Direnç', 'R', 'Aynı fazda'], ['Bobin', 'jωL', 'Gerilim akımdan 90° önde'], ['Kondansatör', '−j/(ωC)', 'Akım gerilimden 90° önde']] } },
        { formula: 'Seri RC:  Z = R − jX_C,   |Z| = √(R² + X_C²),   akım θ = arctan(X_C/R) kadar önde', where: 'X_C = R olduğu frekans köşe frekansıdır: f_c = 1/(2πRC), θ = 45°, |V_R| = |V|/√2.' },
        { fig: phasePlot, caption: 'Uygulama devresi (100 Hz, 1 µF, 1050 Ω): akım gerilimden yaklaşık 57° önce tepe yapar.' },
        { formula: 'V_rms = V_m/√2      faz farkı φ = 360° · Δt / T', where: 'Multimetreler RMS gösterir; osiloskopta aynı yöndeki sıfır geçişleri arası Δt ölçülür.' },
        { box: 'mistake', text: 'Tepe değer ile RMS’i karıştırmak (5 V tepe = 3,54 V RMS) ya da f ile ω’yı karıştırmak (X_C = 1/(2πfC), 1/(fC) değil). Bir diğeri: fazörleri genlik olarak doğrudan toplamak; V_R + V_C ≠ V, fazör (vektörel) toplanır.' },
        { box: 'note', text: 'Fazör yalnız tek frekanslı sinüsoidal kararlı halde geçerlidir. Geçici hal (açılış) ya da sinüs olmayan dalgalarda her frekans ayrı çözülüp toplanır (süperpozisyon) ya da Laplace kullanılır.' },
      ],
      questions: [
        Q('kavram', 1, 'Fazör nedir? Neden yalnız tek frekanslı sinüsoidal kararlı halde kullanılabilir?', [
          'Fazör, bir sinüsün genliğini ve başlangıç fazını taşıyan karmaşık sayıdır: v(t) = V_m·cos(ωt + θ) ↔ V = V_m∠θ. Euler formülüyle v(t) = Re{V·e^(jωt)}.',
          'Doğrusal devrede bütün büyüklükler aynı ω ile salındığı için e^(jωt) her terimde ortak çarpandır ve düşürülebilir; geriye yalnız genlik ve faz kalır. Türev jω ile çarpmaya dönüşür.',
          'Birden fazla frekans varsa ortak bir e^(jωt) yoktur; her frekansın ayrı fazörü gerekir (süperpozisyon). Geçici halde ise devrenin doğal (üstel) terimleri de vardır; fazör bunları göstermez.',
          'Beklenen noktalar: Euler gösterimi, ortak frekans koşulu, türev → jω, geçici halin kapsam dışı kalması.',
        ], 'Sinüsün genlik ve fazını taşıyan karmaşık sayı. Ortak e^(jωt) çarpanı ancak tek frekansta ve kararlı halde düşürülebildiği için yalnız orada geçerlidir.'),
        Q('hesap', 1, 'f = 100 Hz’de 1 µF’lık kondansatörün ve f = 1 kHz’de 10 mH’lik bobinin reaktanslarını ve karmaşık empedanslarını yaz.', [
          `X_C = 1/(2πfC) = 1/(2π × 100 × 10⁻⁶) = ${fmt(XC100, 1)} Ω → Z_C = −j${fmt(XC100, 1)} Ω.`,
          `X_L = 2πfL = 2π × 1000 × 0,01 = ${fmt(XL1k, 2)} Ω → Z_L = +j${fmt(XL1k, 2)} Ω.`,
        ], `Z_C = −j${fmt(XC100, 0)} Ω, Z_L = j${fmt(XL1k, 1)} Ω`, {
          verify: [[XC100, 1591.55, 0.001], [XL1k, 62.832, 0.001]],
        }),
        Q('hesap', 1, 'Z = 30 + j40 Ω olan bir yükün empedans büyüklüğünü ve açısını bul. Yük endüktif mi, kapasitif mi?', [
          `|Z| = √(30² + 40²) = ${fmt(cabs(z3), 0)} Ω.`,
          `θ = arctan(40/30) = ${fmt(deg(carg(z3)), 2)}°.`,
          'Sanal kısım pozitif → endüktif; akım gerilimden θ kadar geride.',
        ], `Z = ${fmt(cabs(z3), 0)}∠${fmt(deg(carg(z3)), 1)}° Ω (endüktif)`, {
          verify: [[cabs(z3), 50, 0.001], [deg(carg(z3)), 53.13, 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresi: 100 Hz, 5 V tepe sinüs, jeneratör iç direnci 50 Ω, C = 1 µF ve R = 1 kΩ seri. Toplam empedansı, akımın gerilime göre faz farkını, RMS akımı ve multimetrenin göstereceği V_R’yi (RMS) bul.', [
          `R_toplam = 1000 + 50 = ${f4.R} Ω; X_C = ${fmt(XC100, 1)} Ω.`,
          `|Z| = √(${f4.R}² + ${fmt(XC100, 1)}²) = ${fmt(f4.Z, 1)} Ω; θ = arctan(X_C/R) = ${fmt(f4.th, 1)}° (akım önde).`,
          `V_rms = 5/√2 = ${fmt(f4.Vm / SQ2, 3)} V → I_rms = ${fmt(f4.Vm / SQ2, 3)}/${fmt(f4.Z, 1)} = ${fmt(f4.I * 1e3, 3)} mA.`,
          `V_R = 1000 Ω × I = ${fmt(f4.VR, 3)} V (RMS). Tepe değer değil!`,
        ], `|Z| ≈ ${fmt(f4.Z, 0)} Ω, akım ${fmt(f4.th, 1)}° önde, I ≈ ${fmt(f4.I * 1e3, 2)} mA, V_R ≈ ${fmt(f4.VR, 2)} V RMS`, {
          given: ['V_m = 5 V, f = 100 Hz', 'R = 1 kΩ + 50 Ω', 'C = 1 µF'],
          verify: [[f4.VR, (f4.Vm / SQ2) * Math.cos(rad(f4.th)) * (1000 / 1050), 0.001], [f4.th, 56.58, 0.01]],
        }),
        Q('hesap', 2, 'Aynı devrede (R_toplam = 1050 Ω, C = 1 µF) akımın gerilimden tam 45° önde olması için jeneratör frekansı kaç olmalıdır?', [
          'θ = 45° ⇔ arctan(X_C/R) = 45° ⇔ X_C = R.',
          `1/(2πfC) = 1050 → f = 1/(2π × 1050 × 10⁻⁶) = ${fmt(fc5, 1)} Hz.`,
          'Bu frekans RC filtresinin köşe (−3 dB) frekansıdır: |V_R| = |V_C| = |V|/√2.',
        ], `f ≈ ${fmt(fc5, 0)} Hz`, {
          verify: [[1 / (PI2 * fc5 * 1e-6), 1050, 0.001]],
        }),
        Q('devre', 2, 'v(t) = 10·sin(1000t) V kaynağı R = 10 Ω ile L = 10 mH’lik seri devreyi besliyor. i(t)’yi bul.', [
          `X_L = ωL = 1000 × 0,01 = ${fmt(f6.w * f6.L, 0)} Ω → Z = 10 + j10 = ${fmt(cabs(f6.Z), 2)}∠${fmt(deg(carg(f6.Z)), 0)}° Ω.`,
          `I = V/Z = 10∠0° / ${fmt(cabs(f6.Z), 2)}∠45° = ${fmt(f6.Im, 4)}∠−45° A.`,
          `i(t) = ${fmt(f6.Im, 3)}·sin(1000t − 45°) A. Endüktif: akım 45° geride.`,
        ], `i(t) ≈ ${fmt(f6.Im, 3)}·sin(1000t − 45°) A`, {
          verify: [[f6.Im, 1 / SQ2, 0.001]],
        }),
        Q('devre', 3, 'Genliği 10 V, ω = 1000 rad/s olan kaynak, R = 100 Ω ile, birbirine paralel L = 0,1 H ve C = 5 µF’tan oluşan bloğa seri bağlı. Kaynak akımını ve paralel blok üzerindeki gerilimi fazör olarak bul.', [
          `Z_L = j${fmt(f7.w * f7.L, 0)} Ω, Z_C = −j${fmt(1 / (f7.w * f7.C), 0)} Ω.`,
          `Paralel: Z_p = (j100)(−j200)/(j100 − j200) = 20000/(−j100) = j${fmt(f7.Zp.im, 0)} Ω (endüktif görünür, çünkü ω < ω₀).`,
          `Z = 100 + j${fmt(f7.Zp.im, 0)} = ${fmt(cabs(f7.Z), 1)}∠${fmt(deg(carg(f7.Z)), 2)}° Ω.`,
          `I = 10/Z = ${fmt(cabs(f7.I) * 1e3, 2)}∠${fmt(deg(carg(f7.I)), 2)}° mA.`,
          `V_p = I·Z_p = ${fmt(cabs(f7.Vp), 3)}∠${fmt(deg(carg(f7.Vp)), 2)}° V. Kontrol: fazör toplam V_R + V_p = 10∠0° (genlikler toplanmaz: ${fmt(cabs(f7.I) * 100, 2)} + ${fmt(cabs(f7.Vp), 2)} ≠ 10).`,
        ], `I ≈ ${fmt(cabs(f7.I) * 1e3, 1)}∠${fmt(deg(carg(f7.I)), 1)}° mA, V_p ≈ ${fmt(cabs(f7.Vp), 2)}∠${fmt(deg(carg(f7.Vp)), 1)}° V`, {
          given: ['V = 10∠0° V, ω = 1000 rad/s', 'R = 100 Ω', 'L = 0,1 H ‖ C = 5 µF'],
          verify: [[cabs(f7.Vp), (10 * 200) / Math.hypot(100, 200), 0.001], [cadd(cmul(f7.I, cx(100)), f7.Vp).re, 10, 0.001]],
        }),
        Q('turetme', 2, 'Bobin için v = L·di/dt ve kondansatör için i = C·dv/dt bağıntılarından başlayarak Z_L = jωL ve Z_C = 1/(jωC) olduğunu türet; faz ilişkilerini açıkla.', [
          'Kararlı halde i(t) = Re{I·e^(jωt)} yaz (I: akım fazörü).',
          'Bobin: di/dt = Re{jω·I·e^(jωt)} → v = Re{jωL·I·e^(jωt)} → V = jωL·I, yani Z_L = jωL.',
          'j = 1∠90°: gerilim fazörü akımınkinden 90° öndedir.',
          'Kondansatör: v = Re{V·e^(jωt)}, i = C·dv/dt = Re{jωC·V·e^(jωt)} → I = jωC·V → Z_C = V/I = 1/(jωC) = −j/(ωC).',
          '−j = 1∠−90°: gerilim akımdan 90° geride, yani akım 90° öndedir. Büyüklükler: |Z_L| = ωL frekansla artar, |Z_C| = 1/(ωC) azalır.',
        ], 'Z_L = jωL (gerilim 90° önde), Z_C = 1/(jωC) = −j/(ωC) (akım 90° önde).'),
        Q('yorum', 2, `Uygulama devresinde (100 Hz, R_toplam = 1050 Ω) osiloskopta CH2’nin (V_R) tepesinin CH1’in (kaynak) tepesinden ${fmt(f10.dt * 1e3, 2)} ms önce geldiği ölçülüyor. Bu ölçümü yorumla: faz farkı nedir, devre kapasitif mi, kondansatör yaklaşık kaç µF’tır?`, [
          `T = 1/100 Hz = 10 ms. φ = 360° × Δt/T = 360 × ${fmt(f10.dt * 1e3, 2)}/10 = ${fmt(f10.th, 1)}°.`,
          'CH2 (akımla aynı fazdaki V_R) önde → akım gerilimden önde → devre kapasitiftir.',
          `tan φ = X_C/R → X_C = ${f10.R} × tan ${fmt(f10.th, 1)}° = ${fmt(f10.XC, 0)} Ω → C = 1/(2π·100·X_C) = ${fmt(f10.C * 1e6, 3)} µF.`,
          'Yorum: etiket değeri 1 µF ile uyumlu. Ölçümde Δt’nin aynı yöndeki sıfır geçişleri arasından alınması, 50 Ω’luk iç direncin R’ye eklenmesi gerekir; Δt’deki küçük hata, büyük açılarda tan nedeniyle C’de daha büyük hataya dönüşür.',
        ], `φ ≈ ${fmt(f10.th, 1)}°, akım önde (kapasitif), C ≈ ${fmt(f10.C * 1e6, 2)} µF`, {
          verify: [[f10.C, 1e-6, 0.01]],
        }),
        Q('turetme', 3, 'Seri RC devresinde çıkış kondansatör üzerinden alınıyor. H(jω) = V_C/V ifadesini türet; X_C = R olduğu frekansta |H| = 1/√2 (−3 dB) ve faz −45° olduğunu göster.', [
          'Gerilim bölücü: H = Z_C/(R + Z_C) = (1/jωC)/(R + 1/jωC) = 1/(1 + jωRC).',
          '|H| = 1/√(1 + (ωRC)²), ∠H = −arctan(ωRC).',
          'X_C = R ⇔ 1/(ωC) = R ⇔ ωRC = 1. Yerine koy: |H| = 1/√2 ≈ 0,707, ∠H = −arctan 1 = −45°.',
          '20·log₁₀(1/√2) ≈ −3,01 dB. Güç (V²) yarıya iner; bu yüzden “yarı güç” frekansı da denir: ω_c = 1/(RC).',
        ], 'H = 1/(1 + jωRC); ωRC = 1’de |H| = 1/√2 (−3 dB), ∠H = −45°.'),
        Q('tasarim', 3, `${f11.f / 1000} kHz’de akımın kaynak geriliminden ${f11.th}° önde olacağı bir seri RC devresi tasarla. Elinde C = 100 nF var. R’yi hesapla, E12 serisinden seç ve elde edilen gerçek faz farkını bul.`, [
          `X_C = 1/(2π × ${f11.f} × 100·10⁻⁹) = ${fmt(f11.XC, 1)} Ω.`,
          `Akımın öncülüğü θ = arctan(X_C/R) → R = X_C/tan ${f11.th}° = ${fmt(f11.XC, 1)}/${fmt(Math.tan(rad(f11.th)), 4)} = ${fmt(f11.R, 0)} Ω.`,
          `E12’de en yakın değer ${fmt(f11.Rsel / 1000, 1)} kΩ → θ = arctan(${fmt(f11.XC, 1)}/${f11.Rsel}) = ${fmt(f11.thSel, 2)}°.`,
          'Gerekçe ve kontroller: kaynağın iç direnci (ör. 50 Ω) R’ye eklenir ve açıyı biraz düşürür; kondansatör toleransı (±%5–10) açıyı birkaç derece kaydırır, hassas uygulamada R yerine trimpot kullanılabilir. Frekans değişirse açı da değişir: devre yalnız bu frekansta 30° verir.',
        ], `R ≈ ${fmt(f11.R, 0)} Ω → E12: ${fmt(f11.Rsel / 1000, 1)} kΩ, θ ≈ ${fmt(f11.thSel, 1)}°`, {
          verify: [[deg(Math.atan(f11.XC / f11.R)), f11.th, 0.001]],
        }),
        Q('kavram', 2, 'Multimetreler AC’de neden RMS değer gösterir? 230 V’luk şebekenin tepe değeri nedir ve bir kondansatörün gerilim değeri seçilirken hangisi esas alınır?', [
          'RMS (etkin) değer, aynı direnci DC ile aynı ortalama güçte ısıtan eşdeğer gerilimdir: V_rms = √[(1/T)∫v² dt]. Güç hesapları (P = V_rms²/R) doğrudan RMS ile yapılır.',
          `Sinüste V_rms = V_m/√2 → 230 V şebekenin tepe değeri 230·√2 ≈ ${fmt(230 * SQ2, 0)} V, tepe-tepe ≈ ${fmt(2 * 230 * SQ2, 0)} V.`,
          'Yalıtımı ve dielektriği zorlayan, anlık en yüksek gerilimdir: kondansatör ve diyot seçiminde tepe değer (ve şebeke toleransı, ör. +%10) esas alınır.',
          'Not: ucuz “ortalama okuyan” ölçü aletleri sinüs varsayımıyla ölçeklenir; sinüs olmayan dalgada “gerçek RMS” cihaz gerekir.',
        ], `RMS, güçle eşdeğer değerdir (V_m/√2). 230 V şebekenin tepesi ≈ ${fmt(230 * SQ2, 0)} V; gerilim dayanımı tepe değere göre seçilir.`),
      ],
    },

    // ================================================================ 16.2
    {
      id: 'l16-rezonans',
      intro: [
        { h: 'Seri rezonans' },
        { p: 'Seri RLC’nin empedansı Z = R + j(ωL − 1/ωC)’dir. Bobinin reaktansı frekansla artar, kondansatörünki azalır; ikisinin eşit olduğu frekansta birbirini götürür. Bu **rezonans**tır: empedans saf dirençtir ve en küçüktür, akım en büyüktür ve kaynakla aynı fazdadır.' },
        { formula: 'X_L = X_C  ⇔  ω₀ = 1/√(LC),   f₀ = 1/(2π√(LC))' },
        { formula: 'Q = ω₀L/R = 1/(ω₀RC) = (1/R)·√(L/C)      BW = f₀/Q = R/(2πL)      f₁·f₂ = f₀²', where: 'Q: kalite faktörü (birimsiz); BW: akımın tepe değerinin 1/√2’sine düştüğü iki frekans arası (−3 dB bant genişliği). f₀ ∓ BW/2 yaklaşımı yalnız Q büyükken iyidir.' },
        { fig: resPlot, caption: 'Uygulama devresinin akım cevabı (L = 100 mH, C = 1 µF, 3,54 V RMS). R küçüldükçe tepe yükselir ve daralır.' },
        { h: 'Gerilim büyümesi' },
        { p: 'Rezonansta akım I = V/R’dir; reaktif elemanların gerilimleri V_L = V_C = I·X = Q·V olur. Q > 1 ise kondansatör ve bobin üzerindeki gerilim **kaynaktan büyüktür**; bu ikisi zıt fazda olduğundan toplamları sıfırdır. Radyo alıcısında seçicilik, güç sistemlerinde ise beklenmedik aşırı gerilim tehlikesi buradan gelir.' },
        { list: ['**Seri rezonans:** Z en küçük (R), akım en büyük.', '**Paralel rezonans (tank):** empedans en büyük, kaynaktan çekilen akım en küçük; L ile C arasında büyük bir dolaşım akımı vardır.', 'Rezonansın altında seri devre kapasitif, üstünde endüktif davranır.'] },
        { box: 'mistake', text: 'Q hesabında yalnız eklenen direnci kullanmak: jeneratörün iç direnci, bobinin sargı direnci de R’ye dahildir ve gerçek devrede Q’yu genellikle bunlar sınırlar. Bir diğeri: kondansatörü kaynak gerilimine göre seçmek; rezonansta Q katı gerilim görür.' },
      ],
      questions: [
        Q('kavram', 1, 'Seri RLC devresinde rezonans frekansında empedans, akım ve faz açısı nasıl davranır? Nedenini açıkla.', [
          'Z = R + j(ωL − 1/ωC). Rezonansta ωL = 1/ωC olduğundan sanal kısım sıfırlanır: Z = R.',
          'Empedansın büyüklüğü √(R² + X²) ≥ R olduğu için rezonansta en küçüktür; sabit genlikli kaynakta akım en büyüktür: I = V/R.',
          'Z saf reel olduğundan akım ile kaynak gerilimi aynı fazdadır (pf = 1).',
          'Bobin ve kondansatör gerilimleri eşit büyüklükte ve zıt fazdadır; birbirini götürür. Enerji L ile C arasında gidip gelir, kaynak yalnız R’deki kaybı karşılar.',
        ], 'Z = R (en küçük), akım en büyük ve gerilimle aynı fazda; X_L ile X_C birbirini götürür.'),
        Q('hesap', 1, 'L = 1 mH ve C = 1 nF olan seri LC devresinin rezonans frekansı nedir?', [
          'f₀ = 1/(2π√(LC)).',
          `√(10⁻³ × 10⁻⁹) = √10⁻¹² = 10⁻⁶ → f₀ = 10⁶/(2π) = ${fmt(r2.f0 / 1000, 2)} kHz.`,
        ], `f₀ ≈ ${fmt(r2.f0 / 1000, 1)} kHz`, {
          verify: [[r2.f0, 159155, 0.001]],
        }),
        Q('hesap', 1, `Rezonans frekansı ${fmt(r3.f0 / 1000, 0)} kHz ve Q = ${r3.Q} olan bir seri rezonans devresinin bant genişliği ve yaklaşık yarı güç frekansları nedir?`, [
          `BW = f₀/Q = ${fmt(r3.f0, 0)}/${r3.Q} = ${fmt(r3.BW, 0)} Hz.`,
          `Q büyük olduğundan f₁,₂ ≈ f₀ ∓ BW/2 = ${fmt((r3.f0 - r3.BW / 2) / 1000, 2)} kHz ve ${fmt((r3.f0 + r3.BW / 2) / 1000, 2)} kHz.`,
        ], `BW = ${fmt(r3.BW, 0)} Hz; f₁ ≈ ${fmt((r3.f0 - r3.BW / 2) / 1000, 2)} kHz, f₂ ≈ ${fmt((r3.f0 + r3.BW / 2) / 1000, 2)} kHz`, {
          verify: [[r3.BW, 500, 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresi: L = 100 mH (sargı 1 Ω), C = 1 µF, R = 100 Ω, jeneratör 50 Ω. f₀, Q ve bant genişliğini bul.', [
          `f₀ = 1/(2π√(0,1 × 10⁻⁶)) = ${fmt(RZ.f0, 1)} Hz (ω₀ = ${fmt(RZ.w0, 1)} rad/s).`,
          `R_toplam = 100 + 50 + 1 = ${RZ.R} Ω. Q = (1/R)·√(L/C) = √(10⁵)/${RZ.R} = ${fmt(Math.sqrt(1e5), 1)}/${RZ.R} = ${fmt(RZ.Q, 3)}.`,
          `Kontrol: Q = ω₀L/R = ${fmt(RZ.w0 * RZ.L, 1)}/${RZ.R} = ${fmt((RZ.w0 * RZ.L) / RZ.R, 3)}.`,
          `BW = f₀/Q = ${fmt(RZ.BW, 1)} Hz (= R/(2πL)).`,
        ], `f₀ ≈ ${fmt(RZ.f0, 0)} Hz, Q ≈ ${fmt(RZ.Q, 2)}, BW ≈ ${fmt(RZ.BW, 0)} Hz`, {
          verify: [[RZ.Q, (RZ.w0 * RZ.L) / RZ.R, 0.001], [RZ.BW, RZ.R / (PI2 * RZ.L), 0.001]],
        }),
        Q('hesap', 2, 'Aynı devre rezonansta 5 V tepe (3,54 V RMS) ile sürülüyor. RMS akımı ve kondansatör gerilimini bul; Q·V ile karşılaştır.', [
          `Rezonansta Z = R = ${RZ.R} Ω → I = ${fmt(RZ.Vrms, 3)}/${RZ.R} = ${fmt(RZ.I0 * 1e3, 2)} mA.`,
          `X_C(f₀) = 1/(ω₀C) = ${fmt(1 / (RZ.w0 * RZ.C), 1)} Ω → V_C = I·X_C = ${fmt(RZ.VC, 2)} V (RMS).`,
          `Q·V = ${fmt(RZ.Q, 3)} × ${fmt(RZ.Vrms, 3)} = ${fmt(RZ.Q * RZ.Vrms, 2)} V ✓. Kondansatör, kaynaktan ${fmt(RZ.Q, 1)} kat büyük gerilim görüyor.`,
        ], `I ≈ ${fmt(RZ.I0 * 1e3, 1)} mA, V_C ≈ ${fmt(RZ.VC, 2)} V RMS (= Q·V)`, {
          verify: [[RZ.VC, RZ.Q * RZ.Vrms, 0.001]],
        }),
        Q('hesap', 3, 'Aynı devrenin yarı güç frekanslarını yaklaşık formül kullanmadan tam olarak hesapla; f₁·f₂ = f₀² ve f₂ − f₁ = BW olduğunu doğrula.', [
          'Yarı güç noktalarında |X| = R: ωL − 1/(ωC) = ±R → LCω² ∓ RCω − 1 = 0.',
          `Pozitif kökler: ω₁,₂ = ∓α + √(α² + ω₀²), α = R/(2L) = ${fmt(RZ.a, 0)} s⁻¹.`,
          `√(${fmt(RZ.a, 0)}² + ${fmt(RZ.w0, 1)}²) = ${fmt(Math.sqrt(RZ.a ** 2 + RZ.w0 ** 2), 1)} → ω₁ = ${fmt(RZ.w1, 1)}, ω₂ = ${fmt(RZ.w2, 1)} rad/s.`,
          `f₁ = ${fmt(RZ.w1 / PI2, 1)} Hz, f₂ = ${fmt(RZ.w2 / PI2, 1)} Hz. f₂ − f₁ = ${fmt((RZ.w2 - RZ.w1) / PI2, 1)} Hz = BW ✓; √(f₁f₂) = ${fmt(Math.sqrt(RZ.w1 * RZ.w2) / PI2, 1)} Hz = f₀ ✓.`,
          `Yorum: Q ≈ 2 küçük olduğundan eğri simetrik değildir: f₀ − f₁ = ${fmt(RZ.f0 - RZ.w1 / PI2, 0)} Hz, f₂ − f₀ = ${fmt(RZ.w2 / PI2 - RZ.f0, 0)} Hz. f₀ ∓ BW/2 yaklaşımı burada kabadır.`,
        ], `f₁ ≈ ${fmt(RZ.w1 / PI2, 0)} Hz, f₂ ≈ ${fmt(RZ.w2 / PI2, 0)} Hz`, {
          verify: [[RZ.w1 * RZ.w2, RZ.w0 ** 2, 0.001], [(RZ.w2 - RZ.w1) / PI2, RZ.BW, 0.001]],
        }),
        Q('devre', 2, `Uygulama devresinde jeneratör ${r7.f} Hz’e ayarlı (5 V tepe). Empedansı, RMS akımı ve 100 Ω’luk direnç üzerindeki RMS gerilimi bul. Devre bu frekansta kapasitif mi, endüktif mi?`, [
          `X_L = 2π·${r7.f}·0,1 = ${fmt(r7.XL, 1)} Ω; X_C = 1/(2π·${r7.f}·10⁻⁶) = ${fmt(r7.XC, 1)} Ω.`,
          `X = X_L − X_C = ${fmt(r7.XL - r7.XC, 1)} Ω (negatif → kapasitif; f < f₀).`,
          `|Z| = √(${RZ.R}² + (${fmt(r7.XL - r7.XC, 1)})²) = ${fmt(r7.Z, 1)} Ω → I = ${fmt(RZ.Vrms, 3)}/${fmt(r7.Z, 1)} = ${fmt(r7.I * 1e3, 2)} mA.`,
          `V_R = 100 × I = ${fmt(r7.VR, 3)} V. Bu, rezonanstaki değerin (${fmt(RZ.I0 * 100, 2)} V) yalnız ≈ %${fmt((r7.VR / (RZ.I0 * 100)) * 100, 0)} kadarıdır.`,
        ], `|Z| ≈ ${fmt(r7.Z, 0)} Ω (kapasitif), I ≈ ${fmt(r7.I * 1e3, 2)} mA, V_R ≈ ${fmt(r7.VR, 2)} V`, {
          verify: [[r7.Z, 686.9, 0.01]],
        }),
        Q('turetme', 2, 'Seri RLC için rezonans frekansını türet ve −3 dB bant genişliğinin BW = R/L (rad/s) olduğunu göster.', [
          'Z = R + j(ωL − 1/ωC). Sanal kısım sıfır: ω₀L = 1/(ω₀C) → ω₀ = 1/√(LC).',
          'Akım |I| = V/|Z|; tepe değeri V/R. Yarı güç: |I| = (V/R)/√2 ⇔ |Z| = √2·R ⇔ |ωL − 1/ωC| = R.',
          'İki denklem: ω²LC − ωRC − 1 = 0 ve ω²LC + ωRC − 1 = 0. Pozitif kökler ω₂ = α + √(α² + ω₀²), ω₁ = −α + √(α² + ω₀²), α = R/2L.',
          'Fark: ω₂ − ω₁ = 2α = R/L. Hertz cinsinden BW = R/(2πL); Q = ω₀/BW_ω = ω₀L/R.',
          'Çarpım ω₁ω₂ = (α² + ω₀²) − α² = ω₀²: f₀, f₁ ile f₂’nin geometrik ortalamasıdır.',
        ], 'ω₀ = 1/√(LC); ω₂ − ω₁ = R/L (BW = R/2πL), ω₁ω₂ = ω₀².'),
        Q('turetme', 3, 'Seri RLC rezonansta sürülürken kondansatör geriliminin büyüklüğünün Q·V olduğunu göster. Bu sonuç neden enerji korunumuyla çelişmez?', [
          'Rezonansta I = V/R (aynı fazda).',
          'V_C = I·Z_C = (V/R)·(−j/(ω₀C)) → |V_C| = V/(ω₀RC).',
          '1/(ω₀RC) = (1/R)·√(LC)/C = (1/R)·√(L/C) = Q → |V_C| = Q·V. Aynı yolla |V_L| = ω₀L·V/R = Q·V.',
          'V_L ve V_C zıt fazdadır (+90° ve −90°), fazör toplamları sıfırdır; KGY’de V = V_R + V_L + V_C = V_R ✓.',
          'Çelişki yok: büyük gerilim, L ile C arasında gidip gelen depolanmış enerjiden gelir (reaktif güç); kaynak ortalamada yalnız I²R kadar güç verir. Q = 2π·(depolanan enerji)/(periyot başına kayıp) tanımıyla da uyumludur.',
        ], '|V_C| = |V_L| = V/(ω₀RC) = Q·V; zıt fazda oldukları için toplamları sıfırdır, enerji reaktif olarak depolanır.'),
        Q('yorum', 2, `Uygulamada R = 100 Ω’dan 10 Ω’a düşürüldü (R_toplam = ${r10.R} Ω). Rezonans eğrisi ve kondansatör gerilimi nasıl değişir? Bu durumun pratik riskini yorumla.`, [
          'f₀ = 1/(2π√LC) R’ye bağlı değildir: tepe aynı frekansta kalır.',
          `Q = √(L/C)/R = ${fmt(Math.sqrt(1e5), 1)}/${r10.R} = ${fmt(r10.Q, 2)} (önce ${fmt(RZ.Q, 2)}). BW = f₀/Q ≈ ${fmt(RZ.f0 / r10.Q, 0)} Hz’e daralır: devre daha seçici olur.`,
          `Rezonansta akım V/R ile ${fmt(RZ.R / r10.R, 2)} kat büyür; V_C = Q·V ≈ ${fmt(r10.VC, 1)} V RMS (tepe ≈ ${fmt(r10.VC * SQ2, 1)} V) olur: kaynağın 5 V tepesinin yaklaşık ${fmt(r10.Q, 0)} katı.`,
          'Risk: gerilim değeri düşük seçilmiş kondansatör delinebilir; güç sistemlerinde kompanzasyon kondansatörleri ile şebeke endüktansı arasında harmonik rezonans benzer aşırı gerilimlere yol açar. Ayrıca dar bantta küçük bileşen toleransı f₀’ı banttan dışarı kaydırabilir.',
        ], `Q ≈ ${fmt(r10.Q, 1)} olur, bant daralır, V_C ≈ ${fmt(r10.VC, 0)} V RMS’e yükselir; kondansatör gerilim dayanımı kritikleşir.`),
        Q('tasarim', 3, `f₀ = ${fmt(r11.f0 / 1000, 0)} kHz ve BW = ${r11.BW} Hz olan bir seri rezonans bant geçiren devre tasarla. C = 100 nF kullanılacak. L ve toplam R’yi hesapla, gerçekleştirmeyle ilgili kararlarını gerekçelendir.`, [
          `Q = f₀/BW = ${fmt(r11.Q, 0)}.`,
          `L = 1/(ω₀²C) = 1/((2π·${r11.f0})² × 10⁻⁷) = ${fmt(r11.L * 1e3, 1)} mH.`,
          `R_toplam = ω₀L/Q = ${fmt(r11.w0 * r11.L, 1)}/${fmt(r11.Q, 0)} = ${fmt(r11.R, 1)} Ω (eşdeğeri BW = R/(2πL)).`,
          'Gerçekleştirme: R_toplam kaynak iç direncini ve bobinin sargı direncini (yüzlerce mH’lik bobinde onlarca ohm olabilir) içerir; eklenecek direnç = R_toplam − R_kaynak − R_sargı. Sargı direnci zaten R_toplam’dan büyükse istenen Q elde edilemez.',
          `Kondansatör rezonansta Q·V ≈ ${fmt(r11.Q, 0)}·V görür: gerilim değeri buna göre seçilir; film kondansatör (düşük kayıp, kararlı) tercih edilir. Toleranslar f₀’ı kaydırdığı için ince ayar gerekebilir.`,
        ], `L ≈ ${fmt(r11.L * 1e3, 0)} mH, R_toplam ≈ ${fmt(r11.R, 0)} Ω (Q = ${fmt(r11.Q, 0)})`, {
          verify: [[1 / (PI2 * Math.sqrt(r11.L * r11.C)), r11.f0, 0.001], [r11.R / (PI2 * r11.L), r11.BW, 0.001]],
        }),
        Q('kavram', 2, 'Paralel LC (tank) devresinin rezonanstaki davranışını seri rezonansla karşılaştır. Kaynak akımı neden küçülür, L ile C arasındaki akım neden büyük olabilir?', [
          'Paralel bağlı L ve C’nin admitansları Y = 1/(jωL) + jωC; rezonansta (ω₀ = 1/√LC) sanal kısımlar birbirini götürür ve ideal durumda Y = 0, yani empedans sonsuzdur.',
          'Gerçekte kayıplar (sargı direnci) empedansı sonlu ama büyük yapar; kaynaktan çekilen akım en küçüktür.',
          'L ve C’nin akımları ayrı ayrı V/X kadardır, zıt fazdadır ve toplamları ≈ 0’dır: büyük bir akım tank içinde dolaşır (Q katı). Kaynak yalnız kayıpları karşılar.',
          'Seri rezonansta tersi: empedans en küçük, akım en büyük, büyüyen eleman gerilimleri. Kullanım: seri devre seçili frekansı geçirir; paralel tank osilatörlerde ve alıcı girişlerinde seçili frekansta yüksek empedans sağlar.',
        ], 'Paralel tankta empedans en büyük, kaynak akımı en küçüktür; L ve C arasında Q katı dolaşım akımı vardır. Seri rezonansın duali.'),
      ],
    },

    // ================================================================ 16.3
    {
      id: 'l16-guc',
      intro: [
        { h: 'Anlık ve ortalama güç' },
        { p: 'v(t) = V_m cos ωt ve i(t) = I_m cos(ωt − φ) ise anlık güç p = v·i = V·I·cos φ + V·I·cos(2ωt − φ) olur (V, I: RMS). İkinci terim 2ω ile salınır ve ortalaması sıfırdır. Geriye **aktif güç** kalır.' },
        { formula: 'P = V·I·cos φ  [W]      Q = V·I·sin φ  [VAr]      S = V·I = √(P² + Q²)  [VA]      pf = cos φ = P/S', where: 'V, I: RMS değerler. φ: gerilim ile akım arasındaki açı = yük empedansının açısı. Endüktif yükte φ > 0, Q > 0 (akım geride).' },
        { formula: 'Karmaşık güç:  S = V·I* = P + jQ = I²·Z = I²R + jI²X', where: 'I*: akım fazörünün eşleniği. Güç üçgeni: yatay P, dikey Q, hipotenüs |S|.' },
        { list: ['**Aktif güç P:** ısıya, mekanik işe dönüşen; sayaç bunu ölçer (Wh).', '**Reaktif güç Q:** L ve C ile kaynak arasında gidip gelen; ortalamada iş yapmaz ama hat akımını artırır.', '**Görünür güç S:** kaynağın, kablonun, trafonun taşıması gereken V·I çarpımı; donanım boyutlandırması S’ye göre yapılır.'] },
        { table: { head: ['Yük', 'φ', 'P', 'Q'], rows: [['Saf direnç', '0°', 'V·I', '0'], ['Saf bobin', '+90°', '0', '+V·I'], ['Saf kondansatör', '−90°', '0', '−V·I'], [`Uygulama (12 V, 50 mH + 10,7 Ω)`, `${fmt(deg(Math.acos(G.pf)), 1)}°`, `${fmt(G.P, 2)} W`, `${fmt(G.Qr, 2)} VAr`]] } },
        { box: 'mistake', text: 'P = V·I yazmak (yalnız saf dirençte doğru) ya da aktif güçleri ve görünür güçleri ayrı ayrı toplamak yerine S’leri aritmetik toplamak. Paralel yüklerde P’ler ve Q’lar ayrı ayrı toplanır, S sonra bulunur.' },
        { box: 'warn', text: 'Ölçerken: osiloskop topraklıdır; şebeke geriliminde doğrudan ölçüm yapılmaz (izoleli prob/diferansiyel prob gerekir). Bu dersteki hesaplar düşük gerilimli eşdeğer devrelerle yapılır.' },
      ],
      questions: [
        Q('kavram', 1, 'Aktif, reaktif ve görünür gücü tanımla; birimlerini ve fiziksel anlamlarını belirt.', [
          'Aktif güç P = V·I·cos φ [W]: anlık gücün ortalaması; ısıya, ışığa, mekanik işe dönüşen kısım.',
          'Reaktif güç Q = V·I·sin φ [VAr]: L ve C’nin her yarım periyotta depolayıp geri verdiği enerjinin ölçüsü; ortalamada iş yapmaz.',
          'Görünür güç S = V·I [VA]: kaynak ve hattın taşıdığı akım ile gerilimin çarpımı; trafo, kablo, sigorta boyutlandırması bunu esas alır.',
          'İlişki: S² = P² + Q² (güç üçgeni), pf = P/S = cos φ.',
        ], 'P = VI cos φ (W, iş yapan), Q = VI sin φ (VAr, gidip gelen), S = VI (VA, taşınan); S² = P² + Q².'),
        Q('hesap', 1, `V = ${g2.V} V, I = ${g2.I} A ve cos φ = ${fmt(g2.pf, 1)} (endüktif) olan bir yükün S, P ve Q değerlerini bul.`, [
          `S = V·I = ${fmt(g2.S, 0)} VA.`,
          `P = S·cos φ = ${fmt(g2.P, 0)} W.`,
          `sin φ = √(1 − 0,64) = 0,6 → Q = S·sin φ = ${fmt(g2.Q, 0)} VAr.`,
        ], `S = ${fmt(g2.S, 0)} VA, P = ${fmt(g2.P, 0)} W, Q = ${fmt(g2.Q, 0)} VAr`, {
          verify: [[Math.hypot(g2.P, g2.Q), g2.S, 0.001], [g2.Q, 690, 0.001]],
        }),
        Q('hesap', 1, `Bir cihaz ${g3.V} V’ta ${fmt(g3.I, 1)} A çekiyor ve wattmetre ${g3.P} W gösteriyor. Güç faktörünü ve reaktif gücü bul.`, [
          `S = ${g3.V} × ${fmt(g3.I, 1)} = ${fmt(g3.S, 0)} VA.`,
          `pf = P/S = ${g3.P}/${fmt(g3.S, 0)} = ${fmt(g3.pf, 3)}.`,
          `Q = √(S² − P²) = √(${fmt(g3.S, 0)}² − ${g3.P}²) = ${fmt(g3.Q, 0)} VAr.`,
        ], `pf ≈ ${fmt(g3.pf, 2)}, Q ≈ ${fmt(g3.Q, 0)} VAr`, {
          verify: [[g3.Q, g3.S * Math.sin(Math.acos(g3.pf)), 0.001]],
        }),
        Q('hesap', 2, 'Uygulama devresi: 12 V (RMS), 50 Hz kaynak (iç direnç 0,2 Ω), L = 50 mH (sargı 0,5 Ω), R = 10 Ω seri. Akımı, güç faktörünü, S’yi, yükün (R + sargı) aktif gücünü ve reaktif gücü bul.', [
          `X_L = 2π·50·0,05 = ${fmt(G.XL, 3)} Ω; R_toplam = ${fmt(G.Rt, 1)} Ω → |Z| = ${fmt(G.Z, 3)} Ω.`,
          `I = 12/${fmt(G.Z, 3)} = ${fmt(G.I * 1e3, 1)} mA; pf = R/|Z| = ${fmt(G.pf, 3)} (φ = ${fmt(deg(Math.acos(G.pf)), 1)}°, akım geride).`,
          `S = V·I = ${fmt(G.S, 3)} VA.`,
          `Yükün aktif gücü: I²·10,5 = ${fmt(G.Pload, 3)} W (kaynak iç direncindeki ${fmt(G.I ** 2 * G.Rs, 3)} W hariç).`,
          `Q = I²·X_L = ${fmt(G.Qr, 3)} VAr. Kontrol: √(P_toplam² + Q²) = √(${fmt(G.P, 3)}² + ${fmt(G.Qr, 3)}²) = ${fmt(Math.hypot(G.P, G.Qr), 3)} VA = S ✓.`,
        ], `I ≈ ${fmt(G.I * 1e3, 0)} mA, pf ≈ ${fmt(G.pf, 3)}, S ≈ ${fmt(G.S, 2)} VA, P_yük ≈ ${fmt(G.Pload, 2)} W, Q ≈ ${fmt(G.Qr, 2)} VAr`, {
          verify: [[Math.hypot(G.P, G.Qr), G.S, 0.001], [G.P / G.S, G.pf, 0.001]],
        }),
        Q('hesap', 2, '230∠0° V (RMS) kaynak Z = 30 + j40 Ω yükü besliyor. Karmaşık gücü S = V·I* ile bul; P ve Q’yu I²R ve I²X ile doğrula.', [
          `I = 230/(30 + j40) = 230/(50∠53,13°) = ${fmt(g5.Ia, 2)}∠−53,13° A.`,
          `S = V·I* = 230 × ${fmt(g5.Ia, 2)}∠+53,13° = ${fmt(g5.S.re, 1)} + j${fmt(g5.S.im, 1)} VA (|S| = ${fmt(cabs(g5.S), 0)} VA).`,
          `I²R = ${fmt(g5.Ia, 2)}² × 30 = ${fmt(g5.Ia ** 2 * 30, 1)} W ✓; I²X = ${fmt(g5.Ia ** 2 * 40, 1)} VAr ✓.`,
          'Q pozitif: endüktif yük reaktif güç çeker.',
        ], `S = ${fmt(g5.S.re, 1)} + j${fmt(g5.S.im, 1)} VA (P = ${fmt(g5.S.re, 0)} W, Q = ${fmt(g5.S.im, 0)} VAr)`, {
          verify: [[g5.S.re, g5.Ia ** 2 * 30, 0.001], [g5.S.im, g5.Ia ** 2 * 40, 0.001]],
        }),
        Q('devre', 2, `${g6.V} V hattan iki yük paralel besleniyor: motor ${fmt(g6.P1 / 1000, 0)} kW, pf ${fmt(g6.pf1, 1)} (endüktif) ve ısıtıcı ${fmt(g6.P2 / 1000, 0)} kW (pf 1). Toplam P, Q, S, güç faktörü ve hat akımı nedir?`, [
          `Motor: Q₁ = P₁·tan(arccos 0,8) = ${fmt(g6.P1, 0)} × 0,75 = ${fmt(g6.Q1, 0)} VAr. Isıtıcı: Q₂ = 0.`,
          `P = ${fmt(g6.P, 0)} W, Q = ${fmt(g6.Q1, 0)} VAr (ayrı ayrı toplanır).`,
          `S = √(P² + Q²) = ${fmt(g6.S, 0)} VA; pf = ${fmt(g6.pf, 3)}.`,
          `I = S/V = ${fmt(g6.I, 2)} A. Uyarı: kol akımları ${fmt(g6.I1, 2)} A + ${fmt(g6.I2, 2)} A = ${fmt(g6.I1 + g6.I2, 2)} A aritmetik toplanamaz; fazları farklıdır.`,
        ], `P = ${fmt(g6.P / 1000, 1)} kW, Q = ${fmt(g6.Q1 / 1000, 1)} kVAr, S ≈ ${fmt(g6.S / 1000, 2)} kVA, pf ≈ ${fmt(g6.pf, 3)}, I ≈ ${fmt(g6.I, 1)} A`, {
          verify: [[g6.I, Math.hypot(g6.I1 * g6.pf1 + g6.I2, g6.I1 * 0.6), 0.001]],
        }),
        Q('turetme', 2, 'v(t) = √2·V·cos ωt ve i(t) = √2·I·cos(ωt − φ) için anlık gücü iki terime ayır ve ortalamasının V·I·cos φ olduğunu göster.', [
          'p(t) = v·i = 2VI·cos ωt·cos(ωt − φ).',
          'Özdeşlik: 2cos A·cos B = cos(A − B) + cos(A + B) → p(t) = VI·cos φ + VI·cos(2ωt − φ).',
          'İkinci terim 2ω frekanslı sinüstür; bir periyot (T) boyunca ortalaması sıfırdır.',
          'P = (1/T)∫p dt = VI·cos φ.',
          'Yorum: anlık güç 2ω ile salınır ve φ ≠ 0 ise bir kısım zamanda negatiftir (enerji yükten kaynağa geri döner). Saf reaktif yükte (φ = ±90°) ortalama sıfırdır.',
        ], 'p(t) = VI cos φ + VI cos(2ωt − φ); ortalama P = VI cos φ.'),
        Q('turetme', 3, 'S = V·I* tanımının P + jQ verdiğini göster ve yük empedansı Z = R + jX için S = I²R + jI²X olduğunu türet. Neden I yerine I* kullanılır?', [
          'V = V∠θ_v, I = I∠θ_i (RMS fazörler). V·I* = VI∠(θ_v − θ_i) = VI·cos φ + jVI·sin φ, φ = θ_v − θ_i.',
          'Reel kısım aktif güç, sanal kısım reaktif güçtür: S = P + jQ.',
          'V = Z·I → S = Z·I·I* = Z·|I|² = (R + jX)·I² = I²R + jI²X.',
          'I* kullanılmasının nedeni: güç, iki fazörün açı **farkına** bağlıdır; V·I yazılsaydı açılar toplanır, sonuç referans fazının seçimine bağlı olurdu (anlamsız).',
          'İşaret kuralı: endüktif yükte X > 0 → Q > 0 (reaktif güç çeker); kapasitif yükte Q < 0 (reaktif güç üretir).',
        ], 'V·I* = VI∠φ = P + jQ = I²R + jI²X; eşlenik, sonucu açı farkına bağlar.'),
        Q('yorum', 2, 'Saf bir bobin kaynaktan akım çektiği halde neden ortalama güç tüketmez? Yine de şebeke açısından neden “zararsız” değildir?', [
          'v = L·di/dt: gerilim akımdan 90° öndedir, cos 90° = 0 → P = 0.',
          'Çeyrek periyot boyunca bobin enerji depolar (p > 0), sonraki çeyrekte aynı enerjiyi geri verir (p < 0); ortalama sıfırdır.',
          'Ancak akım hattan gerçekten geçer: kablolarda, trafolarda I²R kaybına yol açar ve onların akım kapasitesini doldurur.',
          'Bu yüzden şebeke reaktif enerjiyi ayrıca ölçer/ücretlendirir ve sanayide güç faktörü düzeltilir (16.4).',
        ], 'Enerji depolanıp geri verildiği için P = 0; ama akım hattı ısıtır ve kapasite harcar, bu yüzden reaktif güç istenmez.'),
        Q('yorum', 2, `Bir atölyede ölçüm: sayaç ${g10.P} W aktif güç, pens ampermetre ${g10.I} A, voltmetre ${g10.V} V gösteriyor. Bu ölçümleri yorumla: güç faktörü ve reaktif güç nedir, ne önerirsin?`, [
          `S = ${g10.V} × ${g10.I} = ${fmt(g10.S, 0)} VA; pf = ${g10.P}/${fmt(g10.S, 0)} = ${fmt(g10.pf, 3)}.`,
          `Q = √(S² − P²) = ${fmt(g10.Q, 0)} VAr. Hat akımı, aynı aktif gücü pf = 1’de taşıyacak akımdan 1/pf ≈ ${fmt(1 / g10.pf, 2)} kat (≈ %${fmt((1 / g10.pf - 1) * 100, 0)}) fazladır; fazlalık iş yapmayan reaktif bileşenden gelir.`,
          'Olası neden: motorlar, balastlı lambalar, trafolar gibi endüktif yükler (ya da sinüs olmayan akım çeken elektronik yükler; bu durumda pf düşüklüğünün bir kısmı harmoniklerdendir).',
          'Öneri: yük tipini belirle; endüktifse paralel kondansatörle düzeltme (16.4) yap; harmonik varsa harmonik filtre/aktif PFC gerekir. Ölçümün bir anlık olduğunu, yük değişince değerlerin değişeceğini belirt.',
        ], `pf ≈ ${fmt(g10.pf, 2)}, Q ≈ ${fmt(g10.Q, 0)} VAr; yük endüktifse kondansatörle düzeltme önerilir.`),
        Q('tasarim', 3, `${g11.V} V hattı ${g11.Imax} A sigortalı. Hatta ${fmt(g11.Pm / 1000, 1)} kW, pf ${fmt(g11.pfm, 1)} bir motor var. Sigortayı aşmadan aynı hatta en çok kaç W rezistif ısıtıcı eklenebilir? Motorun pf’si 1’e düzeltilseydi bu sınır ne olurdu? Sonuca göre bir karar öner.`, [
          `Hattın taşıyabileceği görünür güç: S_max = ${g11.V} × ${g11.Imax} = ${fmt(g11.Smax, 0)} VA.`,
          `Motorun reaktif gücü: Q = P·tan(arccos ${fmt(g11.pfm, 1)}) = ${fmt(g11.Qm, 0)} VAr (ısıtıcı Q eklemez).`,
          `Toplam P en çok √(S_max² − Q²) = ${fmt(g11.Pmax, 0)} W → ısıtıcı ≤ ${fmt(g11.Ph, 0)} W.`,
          `pf = 1 düzeltilirse Q = 0: P_max = ${fmt(g11.Smax, 0)} W → ısıtıcı ≤ ${fmt(g11.PhUnity, 0)} W.`,
          `Karar: reaktif güç hattın kapasitesinin büyük kısmını yiyor. Motora paralel kompanzasyon kondansatörü eklemek, yeni hat çekmekten ucuzdur; yine de %20 civarı pay bırakıp ısıtıcıyı ≈ ${fmt(Math.floor((g11.PhUnity * 0.8) / 100) * 100, 0)} W ile sınırlamak sağlıklıdır (motorun kalkış akımı ayrıca kontrol edilmeli).`,
        ], `Düzeltmesiz ≈ ${fmt(g11.Ph, 0)} W; pf = 1’de ≈ ${fmt(g11.PhUnity, 0)} W eklenebilir.`, {
          verify: [[Math.hypot(g11.Pm + g11.Ph, g11.Qm), g11.Smax, 0.001]],
        }),
        Q('hesap', 3, `${fmt(g12.P / 1000, 0)} kW’lık bir yük ${g12.V} V’ta, toplam direnci ${fmt(g12.Rl, 1)} Ω olan bir hattan besleniyor. Yükün güç faktörü ${fmt(g12.pf, 1)} ve 1 iken hat kayıplarını karşılaştır.`, [
          `pf = ${fmt(g12.pf, 1)}: I = P/(V·pf) = ${fmt(g12.I1, 2)} A → kayıp I²R = ${fmt(g12.L1, 1)} W.`,
          `pf = 1: I = P/V = ${fmt(g12.I2, 2)} A → kayıp = ${fmt(g12.L2, 1)} W.`,
          `Oran: ${fmt(g12.L1 / g12.L2, 2)} = 1/pf². Aynı işi yapmak için düşük pf’li yük hatta ${fmt(g12.L1 / g12.L2, 1)} kat kayıp üretir.`,
        ], `${fmt(g12.L1, 0)} W’a karşı ${fmt(g12.L2, 0)} W (oran 1/pf² ≈ ${fmt(g12.L1 / g12.L2, 2)})`, {
          verify: [[g12.L1 / g12.L2, 1 / g12.pf ** 2, 0.001]],
        }),
      ],
    },

    // ================================================================ 16.4
    {
      id: 'l16-pf',
      intro: [
        { h: 'Güç faktörü düzeltme' },
        { p: 'Endüktif yük (motor, trafo, balast) aktif akımın yanında 90° geride bir **reaktif akım** çeker. Yüke **paralel** bir kondansatör, 90° önde bir akım çekerek bu reaktif akımı yerinde karşılar: kaynak ve hat yalnız (ya da çoğunlukla) aktif akımı taşır. Yükün gerilimi, akımı ve aktif gücü değişmez.' },
        { formula: 'Q_C = P · (tan φ₁ − tan φ₂)      C = Q_C / (ω · V²)', where: 'φ₁: düzeltme öncesi, φ₂: hedef açı (pf = 1 için tan φ₂ = 0). V: RMS gerilim, ω = 2πf. Q_C [VAr], C [F].' },
        { formula: 'Admitansla:  Y_yük = 1/(R + jX_L) = G − jB,   G = R/(R² + X_L²),   B = X_L/(R² + X_L²)   →   pf = 1 için ω·C = B', where: `Uygulama: R = 20,5 Ω, X_L = ${fmt(PF.XL, 2)} Ω → B = ${fmt(PF.B * 1e3, 2)} mS, C = ${fmt(PF.C * 1e6, 1)} µF.` },
        { fig: pfPlot, caption: 'Uygulama devresinde kaynak akımının C_pf ile değişimi: en küçük değer pf = 1’de (I = V·G); fazla kondansatör akımı yeniden artırır.' },
        { list: ['Kaynak akımı I₂ = I₁·(cos φ₁/cos φ₂) olur; hat kayıpları (I²R) pf² oranında azalır.', 'Kondansatör çoğunlukla pf ≈ 0,95’e kadar düzeltmek için seçilir: tam 1, yük değişince aşırı kompanzasyona kayabilir.', 'Aşırı kompanzasyon: kapasitif reaktif güç kaynaktan çekilir, akım yeniden artar ve gerilim yükselebilir.'] },
        { box: 'mistake', text: 'Kondansatörü seri bağlamak (yükün gerilimini ve gücünü değiştirir, rezonans tehlikesi) ya da C hesabında V yerine tepe değeri kullanmak. Q_C = ω·C·V²’de V RMS’tir.' },
        { box: 'warn', text: 'Şebeke kondansatörleri, devre kesildikten sonra tehlikeli gerilimde kalabilir: deşarj dirençleri zorunludur. Gerilim değeri tepe değere (325 V + tolerans) göre seçilir; AC kullanım için üretilmiş (X2/motor-run, MKP) tip kullanılır.' },
      ],
      questions: [
        Q('kavram', 1, 'Güç faktörü düzeltmede kondansatör neden yüke paralel bağlanır ve bu işlem neyi değiştirir, neyi değiştirmez?', [
          'Paralel bağlanınca yükün uçlarındaki gerilim aynı kalır; yükün akımı, aktif gücü ve reaktif ihtiyacı değişmez.',
          'Kondansatör, gerilimden 90° önde bir akım çeker; bu, endüktif yükün 90° geride olan reaktif akımını (kısmen) götürür.',
          'Değişen: kaynaktan/hattan çekilen toplam akım ve görünür güç azalır, hat kayıpları ve gerilim düşümü azalır, pf yükselir.',
          'Değişmeyen: yükün P’si, işi, kendi pf’si. Seri bağlantı ise yük gerilimini değiştirirdi ve uygun değildir.',
        ], 'Paralel C, yükün reaktif akımını yerinde karşılar; hat akımı ve kayıplar azalır, yükün gerilimi ve aktif gücü değişmez.'),
        Q('hesap', 1, `P = ${fmt(p2.P / 1000, 0)} kW, pf = ${fmt(p2.pf1, 1)} (endüktif) olan bir yükün pf’sini 1’e çıkarmak için gereken kondansatör reaktif gücü nedir?`, [
          `cos φ₁ = 0,6 → sin φ₁ = 0,8 → tan φ₁ = ${fmt(Math.tan(Math.acos(0.6)), 3)}.`,
          `Q_C = P·(tan φ₁ − 0) = ${fmt(p2.P / 1000, 0)} × ${fmt(Math.tan(Math.acos(0.6)), 3)} = ${fmt(p2.Qc / 1000, 2)} kVAr.`,
        ], `Q_C ≈ ${fmt(p2.Qc / 1000, 1)} kVAr`, {
          verify: [[p2.Qc, (p2.P / 0.6) * 0.8, 0.001]],
        }),
        Q('hesap', 2, `${p3.V} V, 50 Hz şebekede P = ${fmt(p3.P / 1000, 0)} kW, pf = ${fmt(p3.pf1, 1)} bir yükün pf’sini ${fmt(p3.pf2, 2)}’e çıkarmak için gereken kondansatörü bul.`, [
          `tan φ₁ = tan(arccos ${fmt(p3.pf1, 1)}) = ${fmt(p3.t1, 4)}; tan φ₂ = tan(arccos ${fmt(p3.pf2, 2)}) = ${fmt(p3.t2, 4)}.`,
          `Q_C = ${fmt(p3.P, 0)} × (${fmt(p3.t1, 4)} − ${fmt(p3.t2, 4)}) = ${fmt(p3.Qc, 0)} VAr.`,
          `C = Q_C/(ω·V²) = ${fmt(p3.Qc, 0)}/(314,16 × ${p3.V}²) = ${fmt(p3.C * 1e6, 1)} µF.`,
          `Kontrol: yeni pf = P/√(P² + (Q₁ − Q_C)²) = ${fmt(p3.pfNew, 4)} ✓.`,
        ], `Q_C ≈ ${fmt(p3.Qc / 1000, 2)} kVAr, C ≈ ${fmt(p3.C * 1e6, 0)} µF`, {
          verify: [[p3.pfNew, p3.pf2, 0.001]],
        }),
        Q('hesap', 2, 'Uygulama: 12 V (RMS), 50 Hz kaynak, endüktif yük L = 100 mH + R = 20,5 Ω (sargı dahil). Yükün pf’sini ve pf = 1 için gereken kondansatörü admitans yöntemiyle bul.', [
          `X_L = 314,16 × 0,1 = ${fmt(PF.XL, 3)} Ω; R² + X_L² = ${fmt(PF.Z2, 1)} Ω².`,
          `pf = R/|Z| = 20,5/${fmt(Math.sqrt(PF.Z2), 2)} = ${fmt(PF.pf, 4)}.`,
          `B = X_L/(R² + X_L²) = ${fmt(PF.B * 1e3, 3)} mS.`,
          `C = B/ω = ${fmt(PF.B * 1e3, 3)}·10⁻³/314,16 = ${fmt(PF.C * 1e6, 2)} µF.`,
          `Kontrol (güç yöntemi): Q_L = I²X_L = ${fmt(PF.Qv, 3)} VAr; C = Q/(ωV²) = ${fmt((PF.Qv / (W * 144)) * 1e6, 2)} µF ✓.`,
        ], `pf ≈ ${fmt(PF.pf, 3)}; C ≈ ${fmt(PF.C * 1e6, 1)} µF`, {
          verify: [[PF.C, PF.Qv / (W * PF.V ** 2), 0.001]],
        }),
        Q('hesap', 2, 'Aynı uygulamada (ideal 12 V kaynak) kondansatör bağlanmadan önce ve pf = 1 düzeltmeden sonra kaynak akımı ne olur? Yükün aktif gücü değişir mi?', [
          `Önce: I₁ = V/|Z| = 12/${fmt(Math.sqrt(PF.Z2), 2)} = ${fmt(PF.I1 * 1e3, 1)} mA.`,
          `Sonra: kaynak yalnız aktif akımı taşır, I₂ = V·G = 12 × ${fmt(PF.G * 1e3, 3)} mS = ${fmt(PF.I2 * 1e3, 1)} mA (= I₁·cos φ₁).`,
          `Azalma: %${fmt((1 - PF.I2 / PF.I1) * 100, 1)}.`,
          `Yükün akımı hâlâ ${fmt(PF.I1 * 1e3, 1)} mA ve P = I²R = ${fmt(PF.P, 3)} W: değişmedi. Kaynak P = V·I₂ = ${fmt(PF.V * PF.I2, 3)} W verir ✓.`,
        ], `${fmt(PF.I1 * 1e3, 0)} mA → ${fmt(PF.I2 * 1e3, 0)} mA (%${fmt((1 - PF.I2 / PF.I1) * 100, 0)} azalma); P değişmez`, {
          verify: [[PF.I2, PF.I1 * PF.pf, 0.001], [PF.V * PF.I2, PF.P, 0.001]],
        }),
        Q('hesap', 2, 'Hat direnci sabitken, uygulamadaki yükün pf’si 0,5465’ten 1’e çıkarılınca hat kayıpları yüzde kaç azalır?', [
          'Hat kaybı I²R_hat; aynı P için I ∝ 1/pf.',
          `Kayıp oranı (I₂/I₁)² = pf₁² = ${fmt(PF.pf, 4)}² = ${fmt(PF.pf ** 2, 4)}.`,
          `Azalma: %${fmt((1 - PF.pf ** 2) * 100, 1)}.`,
        ], `≈ %${fmt((1 - PF.pf ** 2) * 100, 0)} azalır`, {
          verify: [[(PF.I2 / PF.I1) ** 2, PF.pf ** 2, 0.001]],
        }),
        Q('turetme', 2, 'Aktif gücü P olan yükün pf’sini cos φ₁’den cos φ₂’ye çıkarmak için gereken kondansatörün C = P·(tan φ₁ − tan φ₂)/(ω·V²) olduğunu türet.', [
          'Yükün reaktif gücü Q₁ = P·tan φ₁ (güç üçgeni: tan φ = Q/P).',
          'Hedefte P aynı kalır (paralel C aktif güç çekmez): Q₂ = P·tan φ₂.',
          'Kondansatörün sağlaması gereken: Q_C = Q₁ − Q₂ = P·(tan φ₁ − tan φ₂).',
          'Kondansatörün reaktif gücü: Q_C = V²/X_C = V²·ωC (V: RMS).',
          'Eşitle: C = P·(tan φ₁ − tan φ₂)/(ω·V²).',
        ], 'Q_C = Q₁ − Q₂ = P(tan φ₁ − tan φ₂) ve Q_C = ωCV² → C = P(tan φ₁ − tan φ₂)/(ωV²).'),
        Q('turetme', 3, 'R + jX_L seri yükü için admitans yöntemindeki ωC = B = X_L/(R² + X_L²) koşulunun, güç yöntemindeki C = P·tan φ₁/(ωV²) ile aynı sonucu verdiğini göster.', [
          'Y = 1/(R + jX) = (R − jX)/(R² + X²) = G − jB; B = X/(R² + X²).',
          'Paralel C eklenince Y_toplam = G + j(ωC − B); pf = 1 için sanal kısım sıfır: ωC = B.',
          'Güç yöntemi: yük akımı I = V/|Z| → P = I²R = V²R/(R² + X²), tan φ₁ = X/R.',
          'P·tan φ₁/(ωV²) = [V²R/(R² + X²)]·(X/R)/(ωV²) = X/[ω(R² + X²)] = B/ω.',
          'İki yöntem özdeştir. Admitans yöntemi, P ve pf bilinmeden yalnız R ve X’ten doğrudan C verir.',
        ], 'P·tan φ₁/(ωV²) = X/[ω(R² + X²)] = B/ω: iki yöntem aynı C’yi verir.'),
        Q('yorum', 2, `Uygulamada kondansatör yanlışlıkla ${fmt(p9.C * 1e6, 0)} µF seçildi. Kaynak akımını hesapla ve sonucu yorumla.`, [
          `ωC = 314,16 × ${fmt(p9.C * 1e6, 0)}·10⁻⁶ = ${fmt(W * p9.C * 1e3, 2)} mS; yükün B’si ${fmt(PF.B * 1e3, 2)} mS.`,
          `Net sanal admitans: ${fmt(p9.Bnet * 1e3, 2)} mS (kapasitif). |Y| = √(G² + B_net²) = ${fmt(Math.hypot(PF.G, p9.Bnet) * 1e3, 2)} mS.`,
          `Kaynak akımı: 12 × |Y| = ${fmt(p9.I * 1e3, 0)} mA — düzeltme öncesinin (${fmt(PF.I1 * 1e3, 0)} mA) bile ${p9.I > PF.I1 ? 'üstünde' : 'altında'}!`,
          `Yorum: aşırı kompanzasyon; pf kapasitif tarafta ≈ ${fmt(PF.G / Math.hypot(PF.G, p9.Bnet), 2)} değerine düştü. Fazla kondansatör kendi reaktif akımını kaynaktan çeker. Ayrıca şebekede gerilim yükselmesine ve harmonik rezonansa yol açabilir; bu yüzden kademeli (otomatik) kompanzasyon panoları kullanılır.`,
        ], `I ≈ ${fmt(p9.I * 1e3, 0)} mA: aşırı kompanzasyon, pf kapasitif ve düşük; akım düzeltmesiz durumdan bile büyük.`, {
          verify: [[p9.I, 0.5166, 0.01]],
        }),
        Q('tasarim', 3, `${p10.V} V, 50 Hz’de çalışan ${fmt(p10.P / 1000, 0)} kW, pf ${fmt(p10.pf1, 2)} bir motorun pf’sini en az ${fmt(p10.pf2, 2)} yapacak kondansatörü seç (standart değer, gerilim sınıfı, tip). Aşırı kompanzasyondan kaçındığını göster.`, [
          `Q₁ = ${fmt(p10.P, 0)} × tan(arccos ${fmt(p10.pf1, 2)}) = ${fmt(p10.Q1, 0)} VAr; hedef Q₂ = ${fmt(p10.Q2, 0)} VAr → Q_C = ${fmt(p10.Qc, 0)} VAr.`,
          `C = Q_C/(ωV²) = ${fmt(p10.C * 1e6, 1)} µF → standart ${fmt(p10.Csel * 1e6, 0)} µF.`,
          `Kontrol: Q_C = ωCV² = ${fmt(p10.QcSel, 0)} VAr → pf = ${fmt(p10.P, 0)}/√(${fmt(p10.P, 0)}² + ${fmt(p10.Q1 - p10.QcSel, 0)}²) = ${fmt(p10.pfSel, 4)} ≥ ${fmt(p10.pf2, 2)} ✓; Q₁ − Q_C > 0, yani hâlâ endüktif tarafta: aşırı kompanzasyon yok.`,
          `Gerilim: tepe 230·√2 ≈ 325 V, şebeke +%10 ile ≈ 358 V → en az 400–450 V AC sınıfı, AC için üretilmiş metalize polipropilen (MKP/motor-run) kondansatör; elektrolitik kullanılmaz.`,
          'Diğer kararlar: deşarj direnci (ör. 1 dakikada güvenli gerilime), motorla birlikte devreye girip çıkması (motor kapalıyken kondansatör hatta kalırsa aşırı kompanzasyon olur), sigortalama. Beklenen noktalar: doğru Q/C hesabı, standart değer kontrolü, gerilim sınıfı, aşırı kompanzasyon kontrolü.',
        ], `C ≈ ${fmt(p10.C * 1e6, 0)} µF → ${fmt(p10.Csel * 1e6, 0)} µF, ≥ 400 V AC MKP; sonuç pf ≈ ${fmt(p10.pfSel, 3)}`, {
          verify: [[p10.pfSel, 0.95, 0.01]],
        }),
        Q('kavram', 2, 'Elektrik dağıtım şirketleri neden sanayi abonelerinden reaktif enerjiyi ayrıca ölçer ve belli bir sınırın üstünde ceza uygular?', [
          'Reaktif akım iş yapmaz ama santral, trafo ve hatlarda gerçekten akar: I²R kayıpları ve gerilim düşümü yaratır.',
          'Ekipman (jeneratör, trafo, kablo) görünür güce (VA) göre boyutlanır; düşük pf aynı aktif gücü taşımak için daha büyük ekipman gerektirir.',
          'Reaktif gücü tüketicinin yanında (yerinde) üretmek en ucuz çözümdür: kondansatör, onu yüzlerce km öteden taşımaktan verimlidir.',
          'Bu yüzden reaktif/aktif enerji oranı için sınırlar konur; sınır aşılırsa bedel alınır. Kapasitif yönde aşırı kompanzasyon da (gerilim yükselmesi) sınırlanır.',
        ], 'Reaktif akım hatlarda kayıp ve kapasite kullanımı yaratır; yerinde kompanzasyon en ucuz çözüm olduğu için tüketiciden istenir.'),
        Q('hesap', 3, `${p3.V} V’ta ${fmt(p3.P / 1000, 0)} kW’lık yük için (pf ${fmt(p3.pf1, 1)} → ${fmt(p3.pf2, 2)}) hat akımları ne olur ve kondansatörün kendi akımı kaçtır?`, [
          `Önce: I₁ = P/(V·pf₁) = ${fmt(p3.I1, 2)} A.`,
          `Sonra: I₂ = P/(V·pf₂) = ${fmt(p3.I2, 2)} A (%${fmt((1 - p3.I2 / p3.I1) * 100, 1)} azalma).`,
          `Kondansatör akımı: I_C = Q_C/V = ${fmt(p3.Qc / p3.V, 2)} A (= ωCV). Bu akım hattan değil, kondansatör–yük arasında akar.`,
          `Kontrol: reaktif akım ${fmt(p3.I1 * Math.sin(Math.acos(p3.pf1)), 2)} A’dan ${fmt(p3.I2 * Math.sin(Math.acos(p3.pf2)), 2)} A’ya iner; farkı I_C’dir.`,
        ], `I: ${fmt(p3.I1, 1)} A → ${fmt(p3.I2, 1)} A; I_C ≈ ${fmt(p3.Qc / p3.V, 1)} A`, {
          verify: [[p3.I2 / p3.I1, p3.pf1 / p3.pf2, 0.001], [p3.Qc / p3.V, p3.I1 * Math.sin(Math.acos(p3.pf1)) - p3.I2 * Math.sin(Math.acos(p3.pf2)), 0.001]],
        }),
      ],
    },

    // ================================================================ 16.5
    {
      id: 'l16-trafo',
      intro: [
        { h: 'İdeal trafo' },
        { p: 'Ortak bir manyetik çekirdeğe sarılmış iki sargıda, her sarımda aynı akı değişimi aynı gerilimi indükler. Bu yüzden gerilimler sarım sayılarıyla orantılıdır. İdeal trafoda kayıp yoktur: giren güç çıkan güce eşittir.' },
        { formula: 'V₂/V₁ = n = N₂/N₁      I₂/I₁ = 1/n      V₁I₁ = V₂I₂      Z_giriş = Z_yük/n²', where: 'n: sarım (dönüştürme) oranı. Primerden bakınca sekonder yükü n² oranında ölçeklenmiş görünür (empedans yansıtma).' },
        { p: '**Empedans uydurma:** kaynak iç direnci R_s olan bir kaynaktan R_L yüküne en çok güç, yansıyan direnç R_L/n² = R_s olduğunda aktarılır: n = √(R_L/R_s). Bu durumda P_max = V_s²/(4R_s).' },
        { h: 'Üç fazlı sistemler' },
        { formula: 'Yıldız (Y):  V_L = √3 · V_faz,   I_L = I_faz        Üçgen (Δ):  V_L = V_faz,   I_L = √3 · I_faz\nP_3φ = √3 · V_L · I_L · cos φ = 3 · V_faz · I_faz · cos φ', where: 'V_L: hat (fazlar arası) gerilim, V_faz: faz–nötr (yıldız) ya da yük üzerindeki gerilim. Şebeke: 230 V faz, ≈ 400 V hat.' },
        { table: { head: ['Büyüklük', 'Yıldız', 'Üçgen'], rows: [['Yük gerilimi', 'V_L/√3', 'V_L'], ['Hat akımı', 'I_faz', '√3·I_faz'], ['Aynı Z ile güç', 'P', '3P']] } },
        { p: 'Dengeli üç fazlı sistem faz başına tek fazlı eşdeğerle çözülür; dengeli yıldızda nötr akımı sıfırdır ve toplam anlık güç sabittir (motorlar sarsıntısız çalışır).' },
        { box: 'mistake', text: 'Empedansı n ile ölçeklemek (doğrusu n²) ya da üç faz güç formülünde faz gerilimiyle √3’ü birlikte kullanmak (√3·V_faz·I·cos φ yanlış; ya √3·V_L ya da 3·V_faz).' },
        { box: 'note', text: 'Gerçek trafo: sargı dirençleri, kaçak endüktanslar ve mıknatıslanma endüktansı vardır; yük altında sekonder gerilimi düşer (regülasyon) ve verim %100’ün altındadır. Küçük trafolarda boştaki gerilim anma değerinden %10–20 yüksek olabilir.' },
      ],
      questions: [
        Q('kavram', 1, 'İdeal trafoda gerilim, akım ve güç arasındaki ilişkileri yaz. Trafo neden yalnız AC’de çalışır?', [
          'Faraday yasası: her sarımda v = dΦ/dt indüklenir; ortak akı → V₁/N₁ = V₂/N₂ → V₂/V₁ = N₂/N₁ = n.',
          'Kayıpsız trafoda giren ve çıkan güç eşittir: V₁I₁ = V₂I₂ → I₂/I₁ = 1/n. Gerilim yükseltilirse akım aynı oranda düşer.',
          'Gerilim indüklenmesi için akının **değişmesi** gerekir. DC’de akı sabittir, sekonderde gerilim oluşmaz; primer de yalnız sargı direnciyle sınırlanan büyük bir akım çeker (çekirdek doyar, sargı ısınır).',
        ], 'V₂/V₁ = n, I₂/I₁ = 1/n, V₁I₁ = V₂I₂; indüksiyon akı değişimi gerektirdiği için yalnız AC’de çalışır.'),
        Q('hesap', 1, '230 V / 23 V’luk ideal trafonun sekonderine 10 Ω bağlı. Primerden görünen direnç nedir?', [
          `n = 23/230 = ${fmt(t2.n, 1)}.`,
          `Z_giriş = Z_yük/n² = 10/${fmt(t2.n ** 2, 2)} = ${fmt(t2.Zin, 0)} Ω.`,
          'Kontrol: I₂ = 2,3 A, I₁ = n·I₂ = 0,23 A → 230/0,23 = 1000 Ω ✓.',
        ], `Z_giriş = ${fmt(t2.Zin, 0)} Ω`, {
          verify: [[t2.Zin, t2.V1 / ((t2.V2 / t2.RL) * t2.n), 0.001]],
        }),
        Q('hesap', 1, `${t3.V1} V / ${t3.V2} V’luk ideal trafonun sekonderine ${t3.RL} Ω bağlanıyor. Sekonder ve primer akımlarını, primerden görünen direnci bul.`, [
          `n = ${t3.V2}/${t3.V1} = ${fmt(t3.n, 5)}.`,
          `I₂ = ${t3.V2}/${t3.RL} = ${fmt(t3.I2, 1)} A; I₁ = n·I₂ = ${fmt(t3.I1 * 1e3, 1)} mA.`,
          `Z_giriş = R_L/n² = ${fmt(t3.Zin, 0)} Ω. Kontrol: V₁/I₁ = ${t3.V1}/${fmt(t3.I1, 4)} = ${fmt(t3.V1 / t3.I1, 0)} Ω ✓.`,
          `Güç: ${fmt(t3.V2 * t3.I2, 0)} W her iki tarafta da aynı.`,
        ], `I₂ = ${fmt(t3.I2, 0)} A, I₁ ≈ ${fmt(t3.I1 * 1e3, 0)} mA, Z_giriş ≈ ${fmt(t3.Zin, 0)} Ω`, {
          verify: [[t3.Zin, t3.V1 / t3.I1, 0.001]],
        }),
        Q('hesap', 2, `İç direnci ${t4.Rs} Ω olan ${t4.V} V’luk (RMS) bir kaynak ${t4.RL} Ω’luk yükü besliyor. Doğrudan bağlantıda ve maksimum güç için seçilen ideal trafoyla yüke aktarılan gücü karşılaştır.`, [
          `Doğrudan: I = ${t4.V}/(${t4.Rs} + ${t4.RL}) = ${fmt(t4.V / (t4.Rs + t4.RL), 2)} A → P = I²·${t4.RL} = ${fmt(t4.P1, 3)} W.`,
          `Uydurma: R_L/n² = R_s → n = √(${t4.RL}/${t4.Rs}) = ${fmt(t4.n, 1)} (N₁:N₂ = 2:1, düşürücü).`,
          `Primerden yük ${t4.Rs} Ω görünür: I₁ = ${t4.V}/${2 * t4.Rs} = ${fmt(t4.V / (2 * t4.Rs), 2)} A → P = I₁²·${t4.Rs} = ${fmt(t4.P2, 2)} W (ideal trafo kayıpsız, bu güç yüke gider).`,
          `Kazanç: ${fmt(t4.P2 / t4.P1, 2)} kat (≈ %${fmt((t4.P2 / t4.P1 - 1) * 100, 0)} fazla). Gerçek devrede sargı dirençleri ve mıknatıslanma endüktansı sonucu biraz düşürür.`,
        ], `${fmt(t4.P1, 3)} W → ${fmt(t4.P2, 2)} W (n = ${fmt(t4.n, 1)})`, {
          verify: [[t4.P2, t4.V ** 2 / (4 * t4.Rs), 0.001], [t4.P1, 0.576, 0.001]],
        }),
        Q('hesap', 2, `Çıkış empedansı ${t5.Rs} Ω olan bir lamba yükselteç ${t5.RL} Ω’luk hoparlörü sürecek. En çok güç aktarımı için çıkış trafosunun sarım oranı N₁:N₂ ne olmalıdır?`, [
          `R_L/n² = R_s → n = N₂/N₁ = √(R_L/R_s) = √(${t5.RL}/${t5.Rs}) = ${fmt(t5.n, 1)}.`,
          `N₁:N₂ = 1/n = ${fmt(1 / t5.n, 0)}:1. Empedans oranı ${fmt(1 / t5.n ** 2, 0)}:1’dir (sarım oranının karesi).`,
        ], `N₁:N₂ = ${fmt(1 / t5.n, 0)}:1`, {
          verify: [[t5.RL / t5.n ** 2, t5.Rs, 0.001]],
        }),
        Q('hesap', 1, 'Yıldız bağlı dengeli bir sistemde faz–nötr gerilimi 230 V. Hat (fazlar arası) gerilimi kaç volttur?', [
          'Yıldızda V_L = √3·V_faz (iki faz gerilimi arasında 120° vardır).',
          `V_L = 1,732 × 230 = ${fmt(230 * SQ3, 1)} V (şebekenin “400 V”u).`,
        ], `V_L ≈ ${fmt(230 * SQ3, 0)} V`, {
          verify: [[230 * SQ3, Math.hypot(230 - 230 * Math.cos(rad(120)), 230 * Math.sin(rad(120))), 0.001]],
        }),
        Q('hesap', 2, `${t7.VL} V hat gerilimli üç fazlı bir motor ${t7.IL} A hat akımı çekiyor, cos φ = ${fmt(t7.pf, 2)}. Aktif, görünür ve reaktif gücü bul.`, [
          `P = √3·V_L·I_L·cos φ = 1,732 × ${t7.VL} × ${t7.IL} × ${fmt(t7.pf, 2)} = ${fmt(t7.P, 0)} W.`,
          `S = √3·V_L·I_L = ${fmt(t7.S, 0)} VA.`,
          `Q = S·sin φ = ${fmt(t7.S, 0)} × ${fmt(Math.sin(Math.acos(t7.pf)), 4)} = ${fmt(t7.Q, 0)} VAr.`,
          `Kontrol (faz başına): 3 × ${fmt(t7.VL / SQ3, 1)} V × ${t7.IL} A × ${fmt(t7.pf, 2)} = ${fmt(3 * (t7.VL / SQ3) * t7.IL * t7.pf, 0)} W ✓.`,
        ], `P ≈ ${fmt(t7.P / 1000, 2)} kW, S ≈ ${fmt(t7.S / 1000, 2)} kVA, Q ≈ ${fmt(t7.Q / 1000, 2)} kVAr`, {
          verify: [[t7.P, 3 * (t7.VL / SQ3) * t7.IL * t7.pf, 0.001], [t7.P, 5889, 0.001]],
        }),
        Q('devre', 3, `${t8.VL} V hat gerilimli dengeli şebekeye, faz başına Z = 30 + j40 Ω olan üç özdeş yük önce yıldız, sonra üçgen bağlanıyor. Her iki durumda faz akımını, hat akımını ve toplam aktif gücü bul.`, [
          `|Z| = 50 Ω, cos φ = 0,6.`,
          `Yıldız: V_faz = ${t8.VL}/√3 = ${fmt(t8.Vph, 1)} V → I_faz = I_L = ${fmt(t8.Iy, 3)} A; P = 3·I²·R = ${fmt(t8.Py, 0)} W (Q = ${fmt(t8.Qy, 0)} VAr).`,
          `Üçgen: yük ${t8.VL} V görür → I_faz = ${fmt(t8.Id, 1)} A, I_L = √3·I_faz = ${fmt(t8.ILd, 2)} A; P = 3·I_faz²·R = ${fmt(t8.Pd, 0)} W.`,
          `Oran: P_Δ/P_Y = ${fmt(t8.Pd / t8.Py, 1)} (gerilim √3 kat → güç 3 kat). Kontrol: √3·V_L·I_L·cos φ = ${fmt(SQ3 * t8.VL * t8.ILd * 0.6, 0)} W ✓.`,
          'Not: yıldız–üçgen yol vericiler motoru önce yıldızda kalkıştırarak kalkış akımını ve torkunu 1/3’e düşürür.',
        ], `Y: I = ${fmt(t8.Iy, 2)} A, P = ${fmt(t8.Py, 0)} W; Δ: I_faz = ${fmt(t8.Id, 0)} A, I_L ≈ ${fmt(t8.ILd, 1)} A, P = ${fmt(t8.Pd, 0)} W`, {
          verify: [[t8.Pd, 3 * t8.Py, 0.001], [t8.Py, 1920, 0.001]],
        }),
        Q('turetme', 2, 'İdeal trafonun sekonderine Z_L bağlandığında primerden görünen empedansın Z_L/n² olduğunu türet.', [
          'Tanımlar: V₂ = n·V₁, I₂ = I₁/n (n = N₂/N₁).',
          'Sekonder yükü: V₂ = Z_L·I₂.',
          'Primer büyüklükleriyle yaz: n·V₁ = Z_L·(I₁/n) → V₁ = (Z_L/n²)·I₁.',
          'Z_giriş = V₁/I₁ = Z_L/n². Gerilim n katına çıkarken akım 1/n katına indiği için oran n² ile ölçeklenir.',
          'Sonuç: düşürücü trafo (n < 1) küçük yükü büyük gösterir; empedans uydurmanın temeli budur.',
        ], 'V₁ = V₂/n, I₁ = n·I₂ → Z_giriş = V₁/I₁ = (V₂/I₂)/n² = Z_L/n².'),
        Q('turetme', 3, 'Dengeli yıldız sistemde V_ab = V_a − V_b fazörünün büyüklüğünün √3·V_faz olduğunu ve 30° önde olduğunu göster. Ayrıca dengeli üç fazlı rezistif yükte toplam anlık gücün sabit olduğunu göster.', [
          'V_a = V∠0°, V_b = V∠−120°. V_ab = V[1 − (cos120° − j sin120°)] = V[1 + 1/2 + j√3/2] = V(3/2 + j√3/2).',
          '|V_ab| = V·√(9/4 + 3/4) = V·√3; açı = arctan[(√3/2)/(3/2)] = arctan(1/√3) = 30°. ✓',
          'Rezistif yükte p_k = (v_k²)/R = (2V²/R)·cos²(ωt − θ_k), θ_k = 0°, 120°, 240°.',
          'cos² x = (1 + cos 2x)/2 → Σp = (V²/R)·[3 + cos 2ωt + cos(2ωt − 240°) + cos(2ωt − 480°)]. Üç eşit genlikli, 120° aralıklı kosinüsün toplamı sıfırdır.',
          'Σp = 3V²/R sabittir. Bu, üç fazlı motorların titreşimsiz tork üretmesinin ve tek fazlıya göre daha verimli iletimin nedenlerindendir.',
        ], 'V_ab = √3·V∠30°; Σp = 3V²/R (2ω’lık terimler birbirini götürür), yani sabit.'),
        Q('tasarim', 3, `${t11.V1} V şebekeden, ${t11.I2} A çeken bir yüke ${t11.V2} V (RMS) sağlayacak bir trafo tanımla: primer ${t11.N1} sarım ise sekonder sarım sayısını, güç değerini ve primer akımını belirle; kararlarını gerekçelendir.`, [
          `İdeal oran: N₂ = N₁·V₂/V₁ = ${t11.N1} × ${t11.V2}/${t11.V1} = ${fmt((t11.N1 * t11.V2) / t11.V1, 0)} sarım.`,
          `Gerçek trafo yük altında gerilim kaybeder (sargı dirençleri, kaçak akı). Yaklaşık %${fmt(t11.reg * 100, 0)} regülasyon payı: boşta ${fmt(t11.V2nl, 1)} V hedefle → N₂ ≈ ${t11.N2} sarım.`,
          `Güç: ${t11.V2} V × ${t11.I2} A = ${fmt(t11.VA, 0)} VA → standart 30 VA (pay bırak; doğrultucu + kondansatörlü yükte akım darbeli olduğundan VA değeri yük gücünün 1,5–2 katı seçilir).`,
          `Primer akımı ≈ ${fmt(t11.VA, 0)}/${t11.V1} = ${fmt(t11.I1 * 1e3, 0)} mA (+ mıknatıslanma akımı). Primer sigortası gecikmeli tip, açılış ani akımına dayanacak şekilde seçilir (ör. 160–200 mA T).`,
          'Güvenlik: primer–sekonder arası çift yalıtım (güvenlik trafosu), sekonderde de aşırı akım koruması. Beklenen noktalar: oran hesabı, regülasyon payı, VA seçimi, koruma.',
        ], `N₂ ≈ ${t11.N2} sarım (regülasyon payıyla), 30 VA, primer ≈ ${fmt(t11.I1 * 1e3, 0)} mA`, {
          verify: [[(t11.N1 * t11.V2) / t11.V1, 60, 0.001]],
        }),
        Q('yorum', 2, `Elektrik enerjisi neden yüksek gerilimle iletilir? ${fmt(t12.P / 1000, 0)} kW’ın, direnci ${t12.R} Ω olan bir hattan ${t12.V1} V ve ${fmt(t12.V2 / 1000, 0)} kV ile iletilmesini karşılaştırarak yorumla.`, [
          `Aynı güç için akım I = P/V: ${t12.V1} V’ta ${fmt(t12.I1, 0)} A, ${fmt(t12.V2 / 1000, 0)} kV’ta ${fmt(t12.I2, 0)} A (pf = 1 varsayımı).`,
          `Hat kaybı I²R: ${fmt(t12.L1 / 1000, 1)} kW’a karşı ${fmt(t12.L2, 0)} W. Düşük gerilimde kayıp iletilen gücün %${fmt((t12.L1 / t12.P) * 100, 1)}’i; yani pratikte bu hatla iletilemez.`,
          `Gerilim ${fmt(t12.V2 / t12.V1, 0)} kat artınca kayıp ${fmt(t12.L1 / t12.L2, 0)} kat (V² oranında) azalır.`,
          'Trafo bunu mümkün kılar: santralde yükseltilir, tüketiciye yakın düşürülür. Bedeli: yüksek gerilim yalıtımı, güvenlik mesafeleri. Beklenen noktalar: I = P/V, kayıp ∝ 1/V², trafonun rolü.',
        ], `Kayıp ∝ 1/V²: ${fmt(t12.L1 / 1000, 1)} kW yerine ${fmt(t12.L2, 0)} W; yüksek gerilim akımı ve I²R kaybını düşürür.`),
      ],
    },
  ],
};
