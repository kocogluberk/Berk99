// Seviye 19 — Sayısal sistemler, güç elektroniği ve kontrol (üniversite)
// Boole/Karnaugh, sonlu durum makinesi (74HC74 sayıcı), buck ve boost dönüştürücü, PI kontrol.
import { lab, first, V, lit, sameNet, lastNum, codeOf, noError, plot, sketch, sym, ARROW_DEF, byLabel } from './kit.js';
import { scopeFreq } from './l18.js';

// ------------------------------------------------------------------ yardımcılar
const dipOn = (x) => {
  const d = first(x, 'dipswitch');
  return d ? [d.props.s1, d.props.s2, d.props.s3] : [false, false, false];
};
const fgen = (x) => first(x, 'funcgen');
const vout = (x) => V(x, byLabel(x, 'V_çıkış'));
const duty = (x) => (fgen(x)?.props.duty ?? 50) / 100;
const kiOf = (x) => {
  const m = codeOf(x).match(/float\s+Ki\s*=\s*(-?[\d.]+)/);
  return m ? parseFloat(m[1]) : 0;
};
const kpOf = (x) => {
  const m = codeOf(x).match(/float\s+Kp\s*=\s*(-?[\d.]+)/);
  return m ? parseFloat(m[1]) : 0;
};

// 19.1 çoğunluk (2/3) fonksiyonu, Karnaugh haritası
const kmap = {
  head: ['A \\ BC', '00', '01', '11', '10'],
  rows: [
    ['0', '0', '0', '**1**', '0'],
    ['1', '0', '**1**', '**1**', '**1**'],
  ],
};

const buckFig = sketch(
  `${ARROW_DEF}${sym.battery(30, 95, 'V_g')}${sym.wire([[30, 70], [30, 40], [70, 40]])}${sym.switch(95, 40, 'Q (PWM, D)')}${sym.wire([[120, 40], [170, 40]])}${sym.dot(150, 40)}${sym.wire([[150, 40], [150, 70]])}${sym.diode(150, 95, 'D', true)}${sym.wire([[150, 120], [150, 150], [30, 150], [30, 120]])}<path class="sk-s" d="M170 40 q6 -12 12 0 q6 -12 12 0 q6 -12 12 0 q6 -12 12 0"/>${sym.text(194, 24, 'L')}${sym.wire([[218, 40], [300, 40]])}${sym.dot(250, 40)}${sym.wire([[250, 40], [250, 70]])}${sym.cap(250, 95, 'C', true)}${sym.wire([[250, 120], [250, 150], [150, 150]])}${sym.wire([[300, 40], [300, 70]])}${sym.resistor(300, 95, 'R', true)}${sym.wire([[300, 120], [300, 150], [250, 150]])}${sym.text(330, 44, 'V_ç', 'sk-t', 'start')}`,
  380,
  170,
);

const convPlot = plot({
  series: [
    { pts: Array.from({ length: 101 }, (_, i) => [i / 100, i / 100]), label: 'Buck: D' },
    { pts: Array.from({ length: 91 }, (_, i) => { const d = i / 100; return [d, 1 / (1 - d)]; }), label: 'Boost: 1/(1−D)' },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 10,
  xlabel: 'Görev oranı D',
  ylabel: 'V_ç / V_g',
});

const loopFig = sketch(
  `${ARROW_DEF}${sym.text(18, 74, 'r', 'sk-t', 'start')}${sym.arrow(28, 70, 66, 70)}<circle class="sk-s" cx="80" cy="70" r="13"/>${sym.text(80, 75, 'Σ')}${sym.text(62, 92, '−', 'sk-p')}${sym.arrow(93, 70, 135, 70, 'e')}${sym.box(185, 70, 100, 40, 'C(s) = Kp + Ki/s')}${sym.arrow(235, 70, 270, 70, 'u')}${sym.box(305, 70, 70, 40, 'G(s)')}${sym.wire([[340, 70], [365, 70], [365, 130], [80, 130]])}${sym.arrow(80, 130, 80, 84)}${sym.text(370, 64, 'y', 'sk-t', 'start')}${sym.text(185, 150, 'Arduino: analogRead → hesap → analogWrite', 'sk-al')}`,
  390,
  165,
);

const PI_CODE = `// Kapalı çevrim kontrol: A0'daki gerilimi hedefte tut
// Tesis: pin 9 (PWM) → 10k → [47 µF ∥ 10k] → A0
float Kp = 2.0;
float Ki = 0.0;       // integral kazancı (görevde değiştir)
int hedef = 400;      // ADC birimi ≈ 1,96 V
float integral = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int y = analogRead(A0);
  int e = hedef - y;              // hata
  integral = integral + e * 0.02; // ∫e dt (dt = 20 ms)
  float u = Kp * e + Ki * integral;
  u = constrain(u, 0, 255);       // PWM sınırı
  analogWrite(9, (int)u);
  Serial.print("y=");
  Serial.print(y);
  Serial.print(" e=");
  Serial.println(e);
  delay(20);
}
`;
const PI_SOL = PI_CODE.replace('float Ki = 0.0;', 'float Ki = 5.0;');
const lastE = (x) => lastNum(x, /e=(-?\d+)/);
const lastY = (x) => lastNum(x, /y=(-?\d+)/);

// ------------------------------------------------------------------ konu anlatımı: sayılar ve şekiller
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');
const VT = 0.02585;
/** Simülatördeki Schottky (1N5819) modelinin ileri gerilimi: 0,1 A’de 0,35 V, n = 1,4 */
const vfSch = (i) => 0.35 + 1.4 * VT * Math.log(Math.max(i, 1e-6) / 0.1);
const bisect = (f, lo, hi) => {
  for (let k = 0; k < 80; k++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
};
/** Simülatörde betikle ölçülen değerler (≈ 2,5 s sonra, bir periyodun ortalaması / tepe-tepe; seri monitör) */
const SIM = { led: 0.0077, buck50: 5.67, buck75pp: 0.052, boost40: 19.4, boost40pp: 0.47, boost50: 23.25, boost75: 45.1, boost80: 54.9, piPeak: 431, piAwPeak: 401, kp10: 381, kp13lo: 379, kp13hi: 390 };

// 19.1: doğruluk tablosu karşılaştırmaları (örneklerin sağlaması)
const bitsOf = (m, n) => Array.from({ length: n }, (_, i) => (m >> (n - 1 - i)) & 1);
const allRows = (n) => Array.from({ length: 2 ** n }, (_, m) => bitsOf(m, n));
const diffRows = (f, g, rows) => rows.filter((r) => !!f(...r) !== !!g(...r)).length;
const maj = (a, b, c) => a + b + c >= 2;
const K1 = diffRows((a, b) => (!a && !b) || (!a && b) || (a && b), (a, b) => !a || b, allRows(2));
const BCD = Array.from({ length: 10 }, (_, m) => bitsOf(m, 4));
const ge5 = (a, b, c, d) => 8 * a + 4 * b + 2 * c + d >= 5;
const K3a = diffRows(ge5, (a, b, c, d) => (a && !b && !c) || (!a && b && d) || (!a && b && c), BCD);
const K3b = diffRows(ge5, (a, b, c, d) => a || (b && d) || (b && c), BCD);
const majTable = { head: ['m', 'A', 'B', 'C', 'F'], rows: allRows(3).map((r, m) => [`m${m}`, ...r.map(String), maj(...r) ? '**1**' : '0']) };
// LED akımı: 74HC32 çıkışı (simülatörde ≈ 40 Ω) + 330 Ω + yeşil LED (20 mA’de 2,2 V, n = 2)
let ILED = 0.01;
for (let k = 0; k < 40; k++) ILED = (5 - (2.2 + 2 * VT * Math.log(ILED / 0.02))) / (330 + 40);
const VLED = 2.2 + 2 * VT * Math.log(ILED / 0.02);

const gateFig = sketch(
  `${[['A', 'B', 35, 'AB'], ['B', 'C', 90, 'BC'], ['A', 'C', 145, 'AC']].map(([p, q, y, o]) => `${sym.text(48, y - 4, p, 'sk-p', 'end')}${sym.text(48, y + 12, q, 'sk-p', 'end')}${sym.wire([[55, y - 8], [85, y - 8]])}${sym.wire([[55, y + 8], [85, y + 8]])}${sym.box(110, y, 50, 36, 'VE')}${sym.text(152, y - 5, o, 'sk-al')}`).join('')}${sym.wire([[135, 35], [170, 35], [170, 54], [192, 54]])}${sym.wire([[135, 90], [170, 90], [170, 70], [192, 70]])}${sym.box(220, 62, 56, 36, 'VEYA')}${sym.wire([[248, 62], [262, 62], [262, 102], [272, 102]])}${sym.wire([[135, 145], [262, 145], [262, 118], [272, 118]])}${sym.box(300, 110, 56, 36, 'VEYA')}${sym.wire([[328, 110], [360, 110]])}${sym.text(366, 114, 'F', 'sk-p', 'start')}${sym.text(220, 32, '74HC32', 'sk-al')}${sym.text(110, 172, '74HC08', 'sk-al')}`,
  390,
  180,
);

// 19.2: zamanlama, durum diyagramı, senkron tasarım
const cnt = (t) => Math.max(0, Math.floor(t + 0.5)); // t: saat periyodu cinsinden; yükselen kenarlar t = 0,5; 1,5; …
const tline = (fn, off) => Array.from({ length: 1601 }, (_, i) => { const t = i / 200; return [t, off + 0.8 * fn(t)]; });
const timingPlot = plot({
  series: [
    { pts: tline((t) => (t - Math.floor(t) >= 0.5 ? 1 : 0), 4), label: 'CLK' },
    { pts: tline((t) => cnt(t) & 1, 2), label: 'Q₁' },
    { pts: tline((t) => (cnt(t) >> 1) & 1, 0), label: 'Q₂' },
  ],
  x0: 0,
  x1: 8,
  y0: -0.3,
  y1: 5.2,
  ticksY: [],
  ticksX: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  xlabel: 'zaman (saat periyodu)',
  ylabel: 'CLK · Q₁ · Q₂',
});
const stateFig = sketch(
  `${ARROW_DEF}${[[90, 45, '00'], [290, 45, '01'], [290, 135, '10'], [90, 135, '11']].map(([x, y, s]) => `<circle class="sk-s" cx="${x}" cy="${y}" r="17"/>${sym.text(x, y + 5, s)}`).join('')}${sym.arrow(108, 45, 271, 45, '↑CLK')}${sym.arrow(290, 63, 290, 116)}${sym.text(300, 94, '↑CLK', 'sk-al', 'start')}${sym.arrow(272, 135, 109, 135, '↑CLK')}${sym.arrow(90, 117, 90, 64)}${sym.text(80, 94, '↑CLK', 'sk-al', 'end')}${sym.text(190, 172, 'durum = Q₂Q₁ (Moore: çıkış = durum)', 'sk-al')}`,
  380,
  180,
);
const syncTable = {
  head: ['Q₂Q₁', 'Q₂⁺Q₁⁺', 'D₁ = Q̅₁', 'D₂ = Q₂ ⊕ Q₁'],
  rows: [0, 1, 2, 3].map((s) => {
    const q1 = s & 1;
    const q2 = s >> 1;
    const d1 = 1 - q1;
    const d2 = q2 ^ q1;
    return [`${q2}${q1}`, `${d2}${d1}`, String(d1), String(d2)];
  }),
};
const XTAL = 32768;
const N_XTAL = Math.log2(XTAL);
const S2 = { f: 5, win: 0.5 * 10 };
const S2_T4 = 4 / S2.f;
const mod3 = (s) => {
  const q1 = s & 1;
  const q2 = s >> 1;
  return ((q1 ? 1 : 0) << 1) | (!q2 && !q1 ? 1 : 0); // D₂ = Q₁, D₁ = Q̅₂·Q̅₁
};
let CYC3 = 0;
for (let s = 0; CYC3 < 10; ) {
  s = mod3(s);
  CYC3++;
  if (s === 0) break;
}
const FROM11 = mod3(3);

// 19.3: buck tezgâhı (L = 47 mH, f = 500 Hz, C = 470 µF, R = 10 Ω, r_L = 0,2 Ω, r_ds ≈ 0,0125 Ω @ V_GS = 10 V)
const BK = { Vg: 12, L: 0.047, f: 500, C: 470e-6, R: 10, rL: 0.2, rds: 0.0125 };
const bkRipple = (D) => (BK.Vg * D * (1 - D)) / (BK.L * BK.f);
const B75 = { D: 0.75 };
B75.Vo = BK.Vg * B75.D;
B75.Io = B75.Vo / BK.R;
B75.dI = bkRipple(B75.D);
B75.dV = B75.dI / (8 * BK.f * BK.C);
B75.Rkr = (2 * BK.L * BK.f) / (1 - B75.D);
/** Kayıplı buck: V_ç = D·V_g − (1 − D)·V_F − I·(r_L + D·r_ds) */
const buckLoss = (D) => bisect((v) => v - (D * BK.Vg - (1 - D) * vfSch(v / BK.R) - (v / BK.R) * (BK.rL + D * BK.rds)), 0, BK.Vg);
const B50 = { D: 0.5 };
B50.Vo = buckLoss(B50.D);
B50.Io = B50.Vo / BK.R;
B50.VF = vfSch(B50.Io);
B50.Pout = B50.Vo * B50.Io;
B50.Pd = B50.VF * B50.Io * (1 - B50.D);
B50.PrL = B50.Io ** 2 * BK.rL;
B50.Pq = B50.Io ** 2 * BK.rds * B50.D;
B50.eta = B50.Pout / (B50.Pout + B50.Pd + B50.PrL + B50.Pq);
const B1 = { Vg: 19, Vo: 5, Io: 2 };
B1.D = B1.Vo / B1.Vg;
B1.Ig = B1.D * B1.Io;
const LIN = { Vg: 12, Vo: 5, Io: 1, eta: 0.9 };
const LIN_BUCK_PIN = (LIN.Vo * LIN.Io) / LIN.eta;
const iLPlot = (() => {
  const T = 1000 / BK.f;
  const lo = B75.Io - B75.dI / 2;
  const hi = B75.Io + B75.dI / 2;
  const pts = [];
  for (let k = 0; k < 2; k++) pts.push([k * T, lo], [k * T + B75.D * T, hi]);
  pts.push([2 * T, lo]);
  return plot({ series: [{ pts, label: 'i_L' }], x0: 0, x1: 2 * T, y0: 0.82, y1: 0.98, xlabel: 'zaman (ms)', ylabel: 'i_L (A)', hlines: [{ y: B75.Io, label: 'ortalama = V_ç/R' }], vlines: [{ x: B75.D * T, label: 'Q kesime' }] });
})();

// 19.4: boost tezgâhı (R = 68 Ω)
const BS = { Vg: 12, L: 0.047, f: 500, C: 470e-6, R: 68, rL: 0.2, rds: 0.0125 };
/** Kayıplı boost: (1 − D)·V_ç = V_g − I_L·(r_L + D·r_ds) − (1 − D)·V_F, I_L = V_ç/(R(1 − D)) */
const boostLoss = (D) =>
  bisect((v) => {
    const iL = v / (BS.R * (1 - D));
    return (1 - D) * v - (BS.Vg - iL * (BS.rL + D * BS.rds) - (1 - D) * vfSch(iL));
  }, 0, 400);
const X1 = { Vg: 3.7, Vo: 5, Io: 1 };
X1.D = 1 - X1.Vg / X1.Vo;
X1.Ig = X1.Io / (1 - X1.D);
const X2 = { D: 0.4 };
X2.Vo = BS.Vg / (1 - X2.D);
X2.Io = X2.Vo / BS.R;
X2.IL = X2.Io / (1 - X2.D);
X2.dI = (BS.Vg * X2.D) / (BS.L * BS.f);
X2.dV = (X2.Io * X2.D) / (BS.f * BS.C);
const X3 = { D: 0.8 };
X3.ideal = BS.Vg / (1 - X3.D);
X3.Vo = boostLoss(X3.D);
X3.IL = X3.Vo / (BS.R * (1 - X3.D));
X3.VF = vfSch(X3.IL);
X3.M = 1 / (1 - X3.D) / (1 + BS.rL / ((1 - X3.D) ** 2 * BS.R));
const D63 = bisect((d) => boostLoss(d) - 63, 0.5, 0.93);
const DPEAK = 1 - Math.sqrt(BS.rL / BS.R);
const MPEAK = 1 / (2 * Math.sqrt(BS.rL / BS.R));
const DCM680 = { R: 680, D: 0.5 };
DCM680.IL = BS.Vg / (1 - DCM680.D) / DCM680.R / (1 - DCM680.D);
DCM680.half = (BS.Vg * DCM680.D) / (BS.L * BS.f) / 2;
const boostPlot = plot({
  series: [
    { fn: (d) => BS.Vg / (1 - d), label: 'ideal 12/(1 − D)', n: 200 },
    { pts: Array.from({ length: 98 }, (_, i) => [i / 100, boostLoss(i / 100)]), label: 'kayıplı model' },
  ],
  x0: 0,
  x1: 0.97,
  y0: 0,
  y1: 130,
  xlabel: 'Görev oranı D',
  ylabel: 'V_ç (V)',
  hlines: [{ y: 63, label: 'C dayanma 63 V' }],
  marks: [{ x: 0.4, y: SIM.boost40 }, { x: 0.5, y: SIM.boost50 }, { x: 0.75, y: SIM.boost75 }, { x: 0.8, y: SIM.boost80, label: 'simülatör' }],
});

// 19.5: RC tesisi ve ayrık PI döngüsü (uygulamadaki kodun modeli)
const PL = { R: 10000, C: 47e-6, dt: 0.02, r: 400 };
PL.tau = ((PL.R / 2) * PL.C);
PL.K = (5 / 255) * 0.5 * (1023 / 5);
PL.a = Math.exp(-PL.dt / PL.tau);
PL.b = PL.K * (1 - PL.a);
PL.kpMax = (1 + PL.a) / PL.b;
function piRun(Kp, Ki, T = 3) {
  let v = 0;
  let integ = 0;
  const out = [];
  for (let k = 0; k * PL.dt <= T + 1e-9; k++) {
    const y = Math.floor((v * 1023) / 5);
    const e = PL.r - y;
    integ += e * PL.dt;
    const u = Math.min(255, Math.max(0, Kp * e + Ki * integ));
    const vs = (5 * Math.trunc(u)) / 255 / 2;
    out.push([k * PL.dt, y]);
    v = vs + (v - vs) * Math.exp(-PL.dt / PL.tau);
  }
  return out;
}
const PI5 = piRun(2, 5);
const PI5_PEAK = Math.max(...PI5.map((p) => p[1]));
const piPlot = plot({
  series: [
    { pts: piRun(2, 0), label: 'yalnız P (Kp = 2)' },
    { pts: PI5, label: 'PI, Ki = 5' },
    { pts: piRun(2, 2), label: 'PI, Ki = 2' },
  ],
  x0: 0,
  x1: 3,
  y0: 0,
  y1: 460,
  xlabel: 't (s)',
  ylabel: 'y (ADC)',
  hlines: [{ y: PL.r, label: 'hedef r' }],
});
const P1 = { Kp: 5 };
P1.e = PL.r / (1 + P1.Kp * PL.K);
const TAU_CL = PL.tau / (1 + 2 * PL.K);
const KP_MAX5 = (() => {
  const a = Math.exp(-0.005 / PL.tau);
  return (1 + a) / (PL.K * (1 - a));
})();
const AW_CODE = `// Anti-windup: u doyumdayken integrali biriktirme
int y = analogRead(A0);
int e = hedef - y;
float u = Kp * e + Ki * (integral + e * 0.02);
if (u > 0 && u < 255) {
  integral = integral + e * 0.02;   // yalnız doyum dışında
}
u = constrain(u, 0, 255);
analogWrite(9, (int)u);`;

/** Buck/boost tezgâhı: 12 V kaynak, MOSFET, bobin, Schottky, elektrolitik, yük ve osiloskop */
function converter(kind) {
  const L = lab();
  const ps = L.add('dcsupply', { voltage: 12 }, -14, 0, 1);
  const g = L.add('ground', {}, -14, 7);
  ps.label = 'V_g';
  L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
  const q = L.add('nmos', { model: 'IRLZ44N' }, -4, -4);
  const fg = L.add('funcgen', { waveform: 'square', freq: 500, amplitude: 5, offset: 5, duty: kind === 'buck' ? 25 : 50 }, -6, -11);
  const ind = L.add('inductor', { inductance: 47, resistance: 0.2 }, 2, 0);
  const d = L.add('schottky', {}, kind === 'buck' ? -4 : 6, kind === 'buck' ? 4 : -4, kind === 'buck' ? 3 : 0);
  const c = L.add('electrolytic', { capacitance: 470, ratedVoltage: 63 }, 10, 3, 1);
  const r = L.add('resistor', { resistance: kind === 'buck' ? 10 : 68, ratedPower: 10, kind: 'wire' }, 14, 3, 1);
  const vm = L.add('voltmeter', {}, 18, 3, 1);
  const sc = L.add('scope', { timeDiv: 0.0005, vDiv1: 5, vDiv2: 5 }, 6, 11);
  fg.label = 'PWM sürücü';
  ind.label = 'L';
  c.label = 'C';
  r.label = 'R_yük';
  vm.label = 'V_çıkış';
  let sw;
  if (kind === 'buck') {
    L.wire(L.T(ps, '+'), L.T(q, 'Drain'), 'red');
    // yüzen kapı sürücüsü: jeneratörün GND'si anahtarlama düğümüne (source) bağlı
    L.wire(L.T(fg, 'GND'), L.T(q, 'Source'), 'blue');
    L.wire(L.T(fg, 'Çıkış'), L.T(q, 'Gate'), 'yellow');
    L.wire(L.T(q, 'Source'), L.T(ind, 0), 'orange');
    L.wire(L.T(d, 'Katot'), L.T(q, 'Source'), 'orange');
    L.wire(L.T(d, 'Anot'), L.T(g, 0), 'black');
    L.wire(L.T(ind, 1), L.T(c, '+'), 'red');
    sw = L.T(q, 'Source');
  } else {
    L.wire(L.T(ps, '+'), L.T(ind, 0), 'red');
    L.wire(L.T(ind, 1), L.T(q, 'Drain'), 'orange');
    L.wire(L.T(q, 'Source'), L.T(g, 0), 'black');
    L.wire(L.T(fg, 'GND'), L.T(g, 0), 'black');
    L.wire(L.T(fg, 'Çıkış'), L.T(q, 'Gate'), 'yellow');
    L.wire(L.T(q, 'Drain'), L.T(d, 'Anot'), 'orange');
    L.wire(L.T(d, 'Katot'), L.T(c, '+'), 'red');
    sw = L.T(q, 'Drain');
  }
  L.wire(L.T(c, '−'), L.T(g, 0), 'black');
  L.wire(L.T(r, 0), L.T(c, '+'), 'red');
  L.wire(L.T(r, 1), L.T(g, 0), 'black');
  L.wire(L.T(vm, '+'), L.T(c, '+'), 'red');
  L.wire(L.T(vm, '−'), L.T(g, 0), 'black');
  L.wire(L.T(sc, 'CH1'), sw, 'yellow');
  L.wire(L.T(sc, 'CH2'), L.T(c, '+'), 'green');
  L.wire(L.T(sc, 'GND'), L.T(g, 0), 'black');
  return L;
}

export const L19 = [
  // ------------------------------------------------------------------ 19.1
  {
    id: 'l19-karnaugh',
    level: 19,
    title: '19.1 Boole cebri ve Karnaugh haritası',
    tagline: 'En az kapıyla aynı fonksiyon',
    duration: '30 dk',
    parts: ['74HC08 (VE)', '74HC32 (VEYA)', 'DIP anahtar', '10 kΩ çekme dirençleri', 'LED'],
    goals: ['Doğruluk tablosundan kanonik (minterm) ifadeyi yazmak', 'Karnaugh haritasında komşu 1’leri gruplayarak sadeleştirmek', 'Sadeleşmiş ifadeyi kapı entegreleriyle gerçeklemek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir uçağın hızını üç ayrı sensör ölçer; uçuş bilgisayarı **en az ikisinin** söylediğine güvenir. Biri bozulsa bile karar doğru kalır. Bu karar devresi, bu dersin konusu olan **çoğunluk (2/3 oylama) fonksiyonudur**. Aynı fonksiyonu daha az kapıyla kurmak; daha az yonga alanı, daha kısa gecikme ve daha az güç demektir. FPGA ve işlemci tasarım araçları bu sadeleştirmeyi her gün milyonlarca kez yapar.' },
      { h: 'Boole cebrinin temel kuralları' },
      { p: 'Boole cebrinde değişkenler yalnız 0 ya da 1 olur; **·** VE, **+** VEYA, üst çizgi DEĞİL demektir. Her kural, değişkenin iki değeri tek tek denenerek kanıtlanır (**tam tümevarım**). Örneğin A + A·B = A, çünkü A = 1 ise iki taraf da 1, A = 0 ise iki taraf da 0’dır.' },
      { table: { head: ['Kural', 'VE biçimi', 'VEYA biçimi'], rows: [['Özdeşlik', 'A·1 = A', 'A + 0 = A'], ['Tümleme', 'A·A̅ = 0', 'A + A̅ = 1'], ['Yutma', 'A·(A + B) = A', 'A + A·B = A'], ['De Morgan', '(A·B)̅ = A̅ + B̅', '(A + B)̅ = A̅·B̅'], ['Birleştirme', 'A·B + A·B̅ = A', '(A + B)(A + B̅) = A']] } },
      { p: 'Sadeleştirmenin asıl aracı **birleştirme** kuralıdır ve iki adımda türetilir: A·B + A·B̅ = A·(B + B̅) (dağılma) = A·1 (tümleme) = A. Yalnız **bir** değişkende farklı olan iki çarpım terimi birleşir ve o değişken yok olur. Karnaugh haritası bu kuralı gözle uygulamanın yoludur.' },
      { h: 'Doğruluk tablosundan kanonik ifadeye' },
      { p: '**Minterm**, tüm değişkenleri birer kez içeren ve tablonun yalnız tek satırında 1 olan çarpımdır: m5 = A·B̅·C (101). Fonksiyonun 1 olduğu satırların mintermlerini VEYA’larsan **kanonik çarpımlar toplamı** (SOP) elde edersin. Her zaman doğrudur ama genellikle en pahalı biçimdir.' },
      { table: majTable },
      { p: '**Çoğunluk (2/3 oylama) fonksiyonu**: üç girişten en az ikisi 1 ise çıkış 1. Tabloda 4 satır 1 verir: m3, m5, m6, m7. Kanonik ifade **F = A̅BC + AB̅C + ABC̅ + ABC**; 4 adet 3-girişli VE ve bir 4-girişli VEYA ister.' },
      { h: 'Karnaugh haritası' },
      { table: kmap },
      { caption: 'Karnaugh haritası: sütunlar **Gray kodu** sırasında (00, 01, 11, 10), yani komşu hücreler yalnız bir bitte farklıdır. Her dikey/yatay 2’li grup bir değişkeni yok eder.' },
      { p: 'Neden Gray sırası? Harita, komşu iki hücre birleştirme kuralına uyacak şekilde dizilir. m3 ile m7 (011 ve 111) yalnız A’da farklıdır: A̅BC + ABC = BC. İkilik sırada (00, 01, 10, 11) 01 ile 10 yan yana düşerdi ama iki bitte farklıdırlar ve birleşmezler.' },
      { formula: 'F = A·B + B·C + A·C', where: 'Üç adet 2’li grup (BC sütunu, AB ve AC çiftleri). ABC hücresi üç grupta da kullanılır: örtüşme serbesttir. Sonuç: 3 adet 2-girişli VE + 2 adet 2-girişli VEYA, yani iki entegre (74HC08 + 74HC32).' },
      { p: 'Aynı sonuca cebirle de varılır: ABC’yi **X + X = X** kuralıyla üç kez yaz ve her kopyayı bir komşusuyla birleştir: (A̅BC + ABC) + (AB̅C + ABC) + (ABC̅ + ABC) = BC + AC + AB. Haritadaki “örtüşen grup” tam olarak bu kopyalamadır.' },
      { fig: gateFig, caption: 'Uygulamadaki gerçekleme: üç VE (74HC08) ve art arda iki VEYA (74HC32). İkinci VEYA, birincinin çıkışını AC ile birleştirir.' },
      { box: 'tip', text: 'Gruplama kuralları: grup boyutu 2’nin kuvveti (1, 2, 4, 8); gruplar mümkün olduğunca **büyük** ve **az** olmalı; harita kenarları birbirine komşudur (silindir/simit). Kullanılmayan girişler (“farketmez”, X) işine yarıyorsa 1 sayılabilir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: cebirle sadeleştirme', q: 'F = A̅B̅ + A̅B + AB ifadesini en sade biçime getir ve doğruluk tablosuyla sağla.', steps: ['İlk iki terim yalnız B’de farklı: A̅B̅ + A̅B = A̅·(B̅ + B) = A̅.', 'Kalan: F = A̅ + AB. Dağılma: A̅ + AB = (A̅ + A)·(A̅ + B) = 1·(A̅ + B).', `Sağlama: dört satırın hepsinde iki ifade karşılaştırıldı; farklı satır sayısı ${K1}.`], result: 'F = A̅ + B (yalnız A = 1, B = 0 iken 0). Üç terim yerine bir DEĞİL ve bir VEYA.', verify: [K1, 0, 0] } },
      { example: { title: 'Örnek 2: uygulama devresinde A = 1, B = 1, C = 0', q: 'Uygulama devresinde anahtarları A = 1, B = 1, C = 0 yaparsan hangi kapı çıkışları 1 olur, LED’den yaklaşık kaç mA geçer? Kapalı bir anahtarın 10 kΩ pull-down direnci kaç mA çeker?', given: ['V_CC = 5 V, LED direnci 330 Ω, pull-down 10 kΩ', 'Yeşil LED: 20 mA’de 2,2 V (simülatör modeli)', '74HC çıkış direnci ≈ 40 Ω (simülatör modeli)'], steps: ['VE kapıları: AB = 1, BC = 0, AC = 0. Birinci VEYA: AB + BC = 1; ikinci VEYA: 1 + AC = 1, yani F = 1 (m6).', `LED akımı: I = (5 V − V_LED) / (330 + 40) Ω. V_LED akıma zayıf bağlıdır; birkaç tekrarla V_LED ≈ ${fmt(VLED)} V, I ≈ ${fmt(ILED * 1000)} mA.`, `Pull-down: kapalı anahtarlı girişte 5 V / 10 kΩ = ${fmt(5 / 10, 1)} mA; açık anahtarlı girişte 0.`], result: `F = 1, LED ≈ ${fmt(ILED * 1000, 1)} mA ile yanar (simülatörde ölçülen ≈ ${fmt(SIM.led * 1000, 1)} mA). Her kapalı anahtar 0,5 mA harcar.`, verify: [ILED, SIM.led, 0.01] } },
      { example: { title: 'Örnek 3: farketmez hücrelerle 4 değişken', q: 'BCD kodlu bir rakam (ABCD, A en anlamlı bit) 5 ya da daha büyükse 1 veren devreyi en az kapıyla tasarla. 1010–1111 kodları hiç gelmez.', steps: ['1’ler: m5, m6, m7, m8, m9. Farketmez (X): m10–m15.', 'X’leri kullanmadan en iyi gruplar: m8 + m9 → AB̅C̅, m5 + m7 → A̅BD, m6 + m7 → A̅BC. Üç adet 3-girişli VE.', 'X’leri 1 sayınca: A = 1 olan alt yarı (m8–m15) tek 8’li grup → A; m5, m7, m13, m15 → BD; m6, m7, m14, m15 → BC.', `Sağlama: 0–9 arası on kodda iki ifadenin hatalı satır sayısı ${K3a} ve ${K3b}.`], result: 'F = A + BD + BC: iki adet 2-girişli VE ve bir 3-girişli VEYA. Farketmez hücreler grupları büyüttü ve her terimden değişken düşürdü.', verify: [K3a + K3b, 0, 0] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'CMOS girişini boşta bırakmak. 74HC girişleri çok yüksek empedanslıdır; boşta kalan giriş gürültüyle rastgele 0/1 olur. Bu devrede her anahtar çıkışı 10 kΩ ile GND’ye **çekiliyor** (pull-down).' },
      { box: 'mistake', text: 'Çapraz hücreleri gruplamak (ör. m3 ile m6) ya da 3’lü, 6’lı grup kurmak. Grup yalnız dikdörtgen ve 2^k hücreli olabilir; çapraz hücreler iki bitte farklıdır. Kenar komşuluğunu (00 ve 10 sütunları) unutmak da daha büyük bir grubu kaçırtır.' },
      { box: 'note', title: 'Simülatör ile gerçek fark', text: 'Simülatörde boşta kalan 74HC girişi 0 okunur ve parça uyarı verir; gerçek yongada aynı giriş rastgele değişir. Kapıların nanosaniye mertebesindeki yayılma gecikmesi modellenmez; bu yüzden giriş değişirken gerçek devrede görülebilen kısa “glitch”ler (hazard) burada görünmez.' },
      { recap: ['Her Boole kuralı değişkenin iki değeri denenerek kanıtlanır; sadeleştirmenin özü A·X + A̅·X = X’tir.', 'Doğruluk tablosunun 1 satırları mintermlerdir; toplamları kanonik SOP verir.', 'Karnaugh haritası Gray sırasıyla dizilir; dikdörtgen, 2^k hücreli, olabildiğince büyük gruplar seçilir, kenarlar komşudur.', 'Örtüşen gruplar serbesttir (X + X = X); farketmez hücreler işine yarıyorsa 1 sayılır.', 'Çoğunluk fonksiyonu F = AB + BC + AC; CMOS girişleri asla boşta kalmaz.'] },
      { check: [{ q: 'F = AB + A̅C + BC ifadesinde BC terimi gerekli mi?', a: 'Mantıksal olarak hayır (uzlaşma kuralı): BC = 1 iken ya A = 1 (AB = 1) ya da A = 0’dır (A̅C = 1). Terim yeni bir 1 eklemez. Gerçek devrede yine de eklenebilir; A değişirken oluşabilecek kısa glitch’i önler.' }, { q: '4 değişkenli haritada dört köşe hücresi (m0, m2, m8, m10) bir grup olur mu?', a: 'Evet. Harita bir simit gibidir: üst ile alt satır, sol ile sağ sütun komşudur. Dört köşe B̅D̅ terimini verir.' }, { q: 'Çoğunluk devresini yalnız NAND kapılarıyla nasıl kurarsın?', a: 'De Morgan: AB + BC + AC = ((AB)̅·(BC)̅·(AC)̅)̅. Üç adet 2-girişli NAND ve bir adet 3-girişli NAND yeter; iki katmanlı VE-VEYA, iki katmanlı NAND-NAND’e birebir dönüşür.' }, { q: 'Dört girişli “en az 3/4” çoğunluk fonksiyonu kaç minterm içerir?', a: 'Üç ya da dört girişin 1 olduğu satırlar: C(4,3) + C(4,4) = 4 + 1 = 5 minterm.' }] },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5 }, -16, 0, 1);
      const g = L.add('ground', {}, -16, 7);
      L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
      const dip = L.add('dipswitch', {}, -9, 0);
      const and = L.add('hc08', {}, 0, -4);
      const or = L.add('hc32', {}, 0, 5);
      and.label = 'U1 (VE)';
      or.label = 'U2 (VEYA)';
      for (const u of [and, or]) {
        L.wire(L.T(u, 'VCC'), L.T(ps, '+'), 'red');
        L.wire(L.T(u, 'GND'), L.T(g, 0), 'black');
      }
      // A = 1′, B = 2′, C = 3′ (indeks 7, 6, 5); 1, 2, 3 → +5 V
      const ins = [7, 6, 5].map((t, i) => {
        L.wire(L.T(dip, i), L.T(ps, '+'), 'red');
        const pd = L.add('resistor', { resistance: 10000 }, -9 + 3 * i, 7, 1);
        L.wire(L.T(dip, t), L.T(pd, 0), ['yellow', 'green', 'blue'][i]);
        L.wire(L.T(pd, 1), L.T(g, 0), 'black');
        return L.T(dip, t);
      });
      const [A, B, C] = ins;
      L.wire(A, L.T(and, '1A'), 'yellow');
      L.wire(B, L.T(and, '1B'), 'green');
      L.wire(B, L.T(and, '2A'), 'green');
      L.wire(C, L.T(and, '2B'), 'blue');
      L.wire(A, L.T(and, '3A'), 'yellow');
      L.wire(C, L.T(and, '3B'), 'blue');
      L.wire(L.T(and, '1Y'), L.T(or, '1A'), 'orange');
      L.wire(L.T(and, '2Y'), L.T(or, '1B'), 'orange');
      L.wire(L.T(or, '1Y'), L.T(or, '2A'), 'purple');
      L.wire(L.T(and, '3Y'), L.T(or, '2B'), 'orange');
      const r = L.add('resistor', { resistance: 330 }, 8, 5);
      const led = L.add('led', { color: 'green' }, 12, 7, 1);
      led.label = 'F';
      L.wire(L.T(or, '2Y'), L.T(r, 0), 'purple');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'purple');
      L.wire(L.T(led, 'Katot'), L.T(g, 0), 'black');
      L.note('Anahtar 1 = A, 2 = B, 3 = C · F = AB + BC + AC', -2, -11);
      return L.c;
    },
    setupText: 'Sadeleştirilmiş **çoğunluk fonksiyonu** F = AB + BC + AC: 74HC08’in üç VE kapısı ve 74HC32’nin iki VEYA kapısı. A, B, C girişleri DIP anahtarın 1–3. kollarından geliyor (10 kΩ pull-down). Yeşil LED çıkış F.',
    steps: [
      { kind: 'calc', text: 'Üç girişli çoğunluk fonksiyonunun doğruluk tablosunda kaç satır **1** verir?', unit: '', answer: 4, tol: 0, abs: 0.01, why: 'En az iki giriş 1: {011, 101, 110, 111} → 4 minterm (m3, m5, m6, m7).' },
      { kind: 'predict', text: 'Karnaugh haritasındaki en iyi gruplama hangi ifadeyi verir?', options: ['F = A + B + C', 'F = AB + BC + AC', 'F = ABC', 'F = A ⊕ B ⊕ C'], answer: 1, why: 'Üç adet 2’li grup; her biri bir değişkeni yok eder.' },
      { text: 'DIP anahtarda **A = 1, B = 0, C = 1** yap: LED yanmalı.', hint: 'Anahtarı seç; 1. ve 3. kolları aç, 2. kolu kapalı bırak.', check: (x) => { const [a, b, c] = dipOn(x); return a && !b && c && lit(x, byLabel(x, 'F')); }, why: 'A·C terimi 1 → F = 1 (m5).' },
      { text: 'Şimdi **yalnızca bir** girişi 1 bırak: LED sönmeli.', check: (x) => dipOn(x).filter(Boolean).length === 1 && !lit(x, byLabel(x, 'F')), why: 'Hiçbir 2’li çarpım 1 olamaz → F = 0.' },
      { kind: 'calc', text: 'Kanonik biçim (4 adet 3-girişli VE + 1 adet 4-girişli VEYA) toplam kaç kapı **girişi** kullanır? (Sadeleşmiş hali: 3·2 + 2·2 = 10.)', unit: '', answer: 16, tol: 0, abs: 0.01, why: '4 × 3 + 4 = 16 giriş. Sadeleştirme maliyeti %37 azalttı ve standart 2-girişli entegrelere sığdırdı.' },
    ],
    quiz: [
      { q: 'Karnaugh haritasında 4’lü bir grup kaç değişkeni yok eder?', options: ['1', '2', '3', '4'], answer: 1, explain: '2^k hücreli grup k değişkeni eler.' },
      { q: 'F = AB + AB̅ sadeleşmiş hali?', options: ['B', 'A', 'AB', '1'], answer: 1, explain: 'A(B + B̅) = A.' },
      { q: 'Harita sütunları neden 00, 01, 11, 10 sırasındadır?', options: ['Alfabetik', 'Gray kodu: komşular tek bitte farklı', 'İkilik artış', 'Rastgele'], answer: 1, explain: 'Komşuluk = birleştirme kuralı A·X + A̅·X = X.' },
    ],
    summary: ['Doğruluk tablosu → minterm toplamı (kanonik SOP).', 'Karnaugh: Gray sıralı harita, 2^k’lık en büyük gruplar.', 'Çoğunluk: F = AB + BC + AC.', 'CMOS girişleri asla boşta bırakılmaz.'],
  },

  // ------------------------------------------------------------------ 19.2
  {
    id: 'l19-sayici',
    level: 19,
    title: '19.2 Ardışık devreler: D flip-flop ile sayıcı (FSM)',
    tagline: 'Durum + saat = makine',
    duration: '35 dk',
    parts: ['74HC74 (çift D flip-flop)', 'Sinyal jeneratörü (saat)', 'LED × 2', 'Osiloskop'],
    goals: ['D flip-flop’un kenar tetiklemeli davranışını açıklamak', 'Q̅ → D bağlantısıyla T (toggle) flip-flop elde etmek', 'Asenkron (ripple) sayıcının durum diyagramını çizmek ve frekans bölmeyi ölçmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Kol saatindeki kuvars kristal saniyede 32 768 kez titreşir. Saniyeyi saymak için bu sinyal art arda **ikiye bölünür** ve sonunda 1 Hz kalır. Bilgisayarın her yazmacı, trafik ışığı denetleyicisi ve çamaşır makinesinin program seçicisi aynı yapıyı kullanır: bir **durum** saklayan bellek ve saat geldikçe sonraki durumu hesaplayan mantık.' },
      { h: 'Kombinasyonel ↔ ardışık' },
      { p: 'Kombinasyonel devrenin çıkışı yalnız **şu anki** girişlere bağlıdır. Ardışık devre bir **durum** (bellek) taşır: çıkış = f(durum, giriş), sonraki durum = g(durum, giriş). Bu bir **sonlu durum makinesidir (FSM)**. Durum, saatin yükselen kenarında güncellenir.' },
      { p: '**Kenar tetikleme**, durumun yalnız saatin 0 → 1 geçtiği anda değişmesidir; saat 1’de beklerken D değişse bile Q değişmez. Bu sayede Q̅ kendi D girişine geri bağlanabilir: kenar anında eski Q̅ okunur, yeni Q yazılır ve döngü sonraki kenara kadar durur. Seviye tetiklemeli bir mandalda (latch) aynı bağlantı, saat 1 kaldıkça salınırdı. Gerçek yongada D, kenardan önce **kurulma süresi** (t_su) ve sonra **tutma süresi** (t_h) boyunca sabit kalmalıdır.' },
      { table: { head: ['CLK', 'D', 'Q⁺'], rows: [['↑', '0', '0'], ['↑', '1', '1'], ['0, 1, ↓', 'x', 'Q (değişmez)']] } },
      { formula: 'D = Q̅   ⇒   Q⁺ = Q̅  (her kenarda tersine döner)\nf_Q = f_CLK / 2', where: 'Bir T flip-flop frekansı ikiye böler. n tanesi zincirlenirse f_CLK / 2ⁿ: n bitlik sayıcı.' },
      { p: 'Neden tam yarı? Q her yükselen kenarda bir kez değişir. Q’nun bir tam periyodu (0 → 1 → 0) iki değişim, yani **iki saat periyodu** sürer: T_Q = 2·T_CLK. Görev oranı da saatinki ne olursa olsun %50 çıkar.' },
      { p: '**Ripple yukarı sayıcı:** İkinci flip-flop’un saati birincinin **Q̅** çıkışından alınır. Q₁ 1 → 0 düşerken Q̅₁ 0 → 1 yükselir ve Q₂ döner: tam ikilik taşıma. Durumlar: 00 → 01 → 10 → 11 → 00 (Q₂Q₁).' },
      { fig: timingPlot, caption: 'Zaman diyagramı: Q₁ her yükselen saat kenarında, Q₂ ise Q₁ her 1 → 0 düştüğünde döner. Q₂’nin periyodu dört saat periyodudur.' },
      { fig: stateFig, caption: 'Durum diyagramı: dört durum, her yükselen kenarda bir ok. Çıkışlar doğrudan durumdan okunduğu için bu bir Moore makinesidir.' },
      { box: 'tip', text: 'Saat Q₁’den alınırsa (Q̅₁ yerine) Q₂, Q₁’in **yükselişinde** döner: 00 → 11 → 10 → 01 → 00, yani **aşağı** sayıcı.' },
      { h: 'Senkron tasarım: durum tablosundan devreye' },
      { p: 'Senkron sayıcıda tüm flip-flop’lar **aynı** saati görür; sonraki durum kombinasyonel mantıkla hesaplanır. Yöntem: (1) durumları kodla, (2) her durumun sonraki durumunu tabloya yaz, (3) her D girişini bu tablodan Karnaugh ile sadeleştir. 2 bitlik yukarı sayıcı:' },
      { table: syncTable },
      { p: 'Q₁ her kenarda döner (D₁ = Q̅₁); Q₂ yalnız Q₁ = 1 iken döner (taşıma), bu da D₂ = Q₂ ⊕ Q₁ verir. Tüm çıkışlar aynı kenardan tek bir t_pd sonra değişir; ara durum oluşmaz.' },
      { box: 'tip', text: 'PRE̅ ve CLR̅ asenkron, aktif-düşük girişlerdir: normal çalışmada **1**’e (VCC) bağlanır. CLR̅’yi kısa süre 0 yapmak sayıcıyı sıfırlar.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: saat kristalinden 1 Hz', q: `Kuvars saat kristali ${XTAL} Hz’dir. 1 Hz elde etmek için kaç T flip-flop zincirlenmeli? 10. katın çıkış frekansı nedir?`, steps: ['Her kat ikiye böler: f_n = f_CLK / 2ⁿ.', `2ⁿ = ${XTAL} ⇒ n = log₂ ${XTAL} = ${N_XTAL}.`, `10. kat: ${XTAL} / 2¹⁰ = ${XTAL / 2 ** 10} Hz.`], result: `${N_XTAL} kat. Saat kristallerinin 2’nin tam kuvveti seçilmesinin nedeni budur.`, verify: [N_XTAL, 15, 0] } },
      { example: { title: 'Örnek 2: uygulama sayıcısı, 5 Hz saatle', q: `Uygulamadaki sayıcının saatini ${S2.f} Hz yaparsan Q₁ ve Q₂ frekansları, her LED durumunun süresi ve osiloskobun ${S2.win} s’lik penceresinde (0,5 s/böl × 10) görünen Q₂ periyodu sayısı ne olur?`, steps: [`Q₁ = ${S2.f} / 2 = ${fmt(S2.f / 2, 1)} Hz, Q₂ = ${S2.f} / 4 = ${fmt(S2.f / 4)} Hz.`, `Durum her yükselen kenarda değişir: her durum 1/${S2.f} = ${fmt(1 / S2.f, 1)} s sürer; 4 durumluk tur ${fmt(S2_T4, 1)} s.`, `Pencere: ${S2.win} s / ${fmt(S2_T4, 1)} s = ${fmt(S2.win / S2_T4)} periyot.`], result: `Q₂ = ${fmt(S2.f / 4)} Hz; ekranda ${fmt(S2.win / S2_T4)} Q₂ periyodu görünür. Ölçümde tam periyot saymak için pencereyi kenarlarla hizalamak gerekir.`, verify: [S2.win / S2_T4, 6.25, 0.001] } },
      { example: { title: 'Örnek 3: senkron mod-3 sayıcı', q: 'Q₂Q₁: 00 → 01 → 10 → 00 diye dönen senkron mod-3 sayıcının D₁ ve D₂ denklemlerini çıkar. Kullanılmayan 11 durumuna düşerse ne olur?', steps: ['Durum tablosu: 00 → 01, 01 → 10, 10 → 00; 11 farketmez (X).', 'D₁ (Q₁⁺) yalnız 00’da 1: D₁ = Q̅₂·Q̅₁.', 'D₂ (Q₂⁺) yalnız 01’de 1; 11’i X → 1 sayarsan Q₁ = 1 olan iki hücre 2’li grup olur: D₂ = Q₁.', `Sağlama: 00’dan başlayınca ${CYC3} kenarda başa dönülüyor. 11’den başlarsa ilk kenarda ${FROM11.toString(2).padStart(2, '0')} durumuna geçer, yani döngüye girer.`], result: 'D₁ = Q̅₂·Q̅₁ (bir NOR), D₂ = Q₁ (bir kablo). Sayıcı kendini düzeltir: yasak duruma takılmaz.', verify: [CYC3, 3, 0] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Ripple sayıcıyı yüksek hızda senkron sanmak. Her kat bir öncekinin gecikmesini ekler (t_pd ≈ 10–20 ns/kat); çıkışlar aynı anda değişmez ve kod çözücüde kısa “glitch”ler oluşur. Hızlı tasarımda **senkron sayıcı** (ortak saat + kombinasyonel sonraki-durum mantığı) kullanılır.' },
      { box: 'mistake', text: 'Kullanılmayan durumları unutmak. Mod-3 sayıcıda 11 durumu tasarlanmazsa, açılışta ya da bir gürültüde oraya düşen devre sonsuza dek takılabilir. Her yasak durumun nereye gittiğini tabloyla kontrol et.' },
      { box: 'note', title: 'Simülatör ile gerçek fark', text: 'Simülatördeki 74HC74 saat kenarında D’yi anında okur: yayılma gecikmesi, kurulma/tutma ihlali ve metastabilite modellenmez, ripple sayıcının ara durumları görünmez. Boşta bırakılan CLR̅/PRE̅ simülatörde 1 kabul edilir; gerçek yongada bu girişler mutlaka VCC’ye bağlanır.' },
      { recap: ['Ardışık devre: durum (flip-flop) + sonraki durum mantığı; durum saat kenarında güncellenir.', 'D = Q̅ bağlantısı T flip-flop yapar: f/2 ve %50 görev oranı; n kat f/2ⁿ verir.', 'Pozitif kenarlı flip-flop’larla ripple sayıcıda Q̅ zinciri yukarı, Q zinciri aşağı sayar.', 'Senkron tasarım: durum tablosu → her D için Karnaugh; kullanılmayan durumlar farketmez sayılır ama nereye gittikleri kontrol edilir.', 'Kat gecikmeleri ve kurulma/tutma süreleri gerçek hız sınırını belirler.'] },
      { check: [{ q: 'Saat 1 iken D’yi değiştirirsen Q ne yapar?', a: 'Hiçbir şey. Kenar tetiklemeli flip-flop D’yi yalnız 0 → 1 geçişinde okur; seviye tetiklemeli mandal olsaydı Q, D’yi izlerdi.' }, { q: 'Uygulamadaki saatin görev oranı %30 olsaydı Q₁’in görev oranı ne olurdu?', a: '%50. Q₁ yalnız yükselen kenarlarda döner ve iki kenar arası tam bir periyottur; saatin yüksek kalma süresi sonuca girmez.' }, { q: '3 bitlik ripple yukarı sayıcıda her kat 15 ns gecikmeliyse 011 → 100 geçişinde neler görülür?', a: 'Q₁ 15 ns sonra düşer (010), Q₂ 30 ns sonra düşer (000), Q₃ 45 ns sonra yükselir (100). Yaklaşık 45 ns boyunca kod çözücü 010 ve 000 gibi yanlış değerler okuyabilir.' }, { q: 'Mod-5 sayıcı için en az kaç flip-flop gerekir?', a: '2² = 4 < 5 ≤ 2³ = 8 olduğu için 3. Üç durum kullanılmaz ve farketmez olarak tasarıma katılır.' }] },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5 }, -16, 0, 1);
      const g = L.add('ground', {}, -16, 7);
      L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
      const ff = L.add('hc74', {}, 0, 0);
      const fg = L.add('funcgen', { waveform: 'square', freq: 2, amplitude: 2.5, offset: 2.5 }, -9, -7);
      fg.label = 'Saat';
      L.wire(L.T(fg, 'GND'), L.T(g, 0), 'black');
      L.wire(L.T(ff, 'VCC'), L.T(ps, '+'), 'red');
      L.wire(L.T(ff, 'GND'), L.T(g, 0), 'black');
      for (const p of [0, 3, 9, 12]) L.wire(L.T(ff, p), L.T(ps, '+'), 'red'); // 1CLR̅ 1PRE̅ 2PRE̅ 2CLR̅
      L.wire(L.T(fg, 'Çıkış'), L.T(ff, 2), 'yellow'); // 1CLK
      L.wire(L.T(ff, 5), L.T(ff, 1), 'green'); // 1Q̅ → 1D
      L.wire(L.T(ff, 7), L.T(ff, 11), 'green'); // 2Q̅ → 2D
      L.wire(L.T(ff, 5), L.T(ff, 10), 'blue'); // 1Q̅ → 2CLK
      [4, 8].forEach((t, i) => {
        const r = L.add('resistor', { resistance: 330 }, 7 + 4 * i, 4);
        const d = L.add('led', { color: i ? 'red' : 'yellow' }, 7 + 4 * i, 8, 1);
        d.label = i ? 'Q₂ (MSB)' : 'Q₁ (LSB)';
        L.wire(L.T(ff, t), L.T(r, 0), 'orange');
        L.wire(L.T(r, 1), L.T(d, 'Anot'), 'orange');
        L.wire(L.T(d, 'Katot'), L.T(g, 0), 'black');
      });
      const sc = L.add('scope', { timeDiv: 0.5, vDiv1: 5, vDiv2: 5 }, 0, 12);
      L.wire(L.T(sc, 'CH1'), L.T(ff, 2), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(ff, 8), 'red');
      L.wire(L.T(sc, 'GND'), L.T(g, 0), 'black');
      L.note('2 bit ripple sayıcı: Q̅ → D, 2CLK ← 1Q̅', 0, -11);
      return L.c;
    },
    setupText: '74HC74’ün iki D flip-flop’u **T** moduna bağlı (Q̅ → D). Birinci kat 2 Hz saatle, ikinci kat birinci katın Q̅ çıkışıyla sürülüyor. Sarı LED Q₁, kırmızı LED Q₂; osiloskop CH1 saat, CH2 Q₂.',
    steps: [
      { kind: 'observe', text: 'LED’leri izle: (Q₂Q₁) 00 → 01 → 10 → 11 → 00 … sırasıyla sayıyor mu?', why: 'Her saat kenarında sayı 1 artıyor; 4 durumdan sonra başa dönüyor (mod-4).' },
      { kind: 'calc', text: '2 Hz saatle Q₂’nin frekansı kaç Hz olmalı?', unit: 'Hz', answer: 0.5, tol: 0.01, why: 'İki kat T flip-flop: 2 / 2² = 0,5 Hz.' },
      { kind: 'measure', text: 'Osiloskopun CH2’sinden (Q₂) frekansı ölç. (Ekranın 5 s’lik penceresi dolsun.)', unit: 'Hz', answer: (x) => scopeFreq(x, first(x, 'scope'), 2), tol: 0.06, abs: 0.03, why: 'Kenar sayımı f_CLK/4 verir: frekans bölücü.' },
      { kind: 'predict', text: '2CLK’yı 1Q̅ yerine **1Q**’ya bağlarsan sayma yönü ne olur?', options: ['Değişmez', 'Aşağı sayar: 00 → 11 → 10 → 01', 'Durur', 'Yalnız 00 ↔ 11'], answer: 1, why: 'Q₂ artık Q₁’in yükselişinde döner: her artışta “ödünç alma” davranışı.' },
      { text: 'Tahminini dene: **2CLK**’ya giden mavi kabloyu 1Q̅’dan söküp **1Q**’ya bağla.', hint: 'Kablonun 74HC74 ucunu 5. pinden (1Q) al.', check: (x) => { const ff = first(x, 'hc74'); return sameNet(x, ff, 10, ff, 4) && !sameNet(x, ff, 10, ff, 5); }, why: 'Aynı donanım, tek bağlantı farkı: yukarı ↔ aşağı sayıcı.' },
    ],
    quiz: [
      { q: '4 bitlik ripple sayıcıda 1 kHz saatle son bitin frekansı?', options: ['250 Hz', '62,5 Hz', '125 Hz', '16 Hz'], answer: 1, explain: '1000 / 2⁴ = 62,5 Hz.' },
      { q: 'Moore ve Mealy makinesi farkı?', options: ['Moore çıkışı yalnız duruma, Mealy durum + girişe bağlı', 'Tersi', 'Moore asenkron', 'Fark yok'], answer: 0, explain: 'Mealy, giriş değişince saati beklemeden çıkışı değiştirebilir.' },
      { q: 'n flip-flop ile en fazla kaç durum kodlanır?', options: ['n', '2n', '2ⁿ', 'n²'], answer: 2, explain: 'Her bit 0/1 → 2ⁿ kombinasyon.' },
    ],
    summary: ['Ardışık devre = durum + sonraki durum mantığı (FSM).', 'D = Q̅ → T flip-flop, f/2.', 'Ripple sayıcı: Q̅ zinciri yukarı, Q zinciri aşağı sayar.', 'Hızlı tasarımda senkron sayıcı tercih edilir.'],
  },

  // ------------------------------------------------------------------ 19.3
  {
    id: 'l19-buck',
    level: 19,
    title: '19.3 Buck (düşürücü) dönüştürücü',
    tagline: 'Verimli gerilim düşürme',
    duration: '35 dk',
    parts: ['N-MOSFET (IRLZ44N)', 'PWM sürücü (kare, görev oranı ayarlı)', 'Bobin 47 mH', 'Schottky diyot', '470 µF', 'Yük 10 Ω (10 W)', 'Osiloskop'],
    goals: ['Bobin volt-saniye dengesinden V_ç = D·V_g’yi türetmek', 'Lineer regülatöre göre verim üstünlüğünü hesaplamak', 'Akım dalgalanmasını (ripple) frekans ve L ile ilişkilendirmek'],
    theory: [
      { h: 'Anahtarlamalı güç kaynağının fikri' },
      { p: 'Lineer regülatör fazla gerilimi transistörde **ısıya** çevirir: 12 V → 5 V, 1 A’de 7 W kayıp (%42 verim). Buck dönüştürücü ise anahtarı tamamen açıp kapatır; ideal anahtar ve bobin güç harcamaz, verim %90’ın üstüne çıkar.' },
      { fig: buckFig, caption: 'Buck: Q iletimdeyken bobin V_g − V_ç ile şarj olur; kesimdeyken diyot üzerinden −V_ç ile boşalır.' },
      { formula: 'Volt-saniye dengesi (sürekli iletim):\n(V_g − V_ç)·D·T = V_ç·(1 − D)·T   ⇒   V_ç = D·V_g', where: 'D: görev oranı (iletim süresi / periyot). Kararlı durumda bobin akımı bir periyotta net değişmez: ortalama bobin gerilimi sıfır.' },
      { formula: 'ΔI_L = (V_g − V_ç)·D / (L·f)      ΔV_ç ≈ ΔI_L / (8·f·C)', where: 'Frekans artınca hem akım hem gerilim dalgalanması düşer → gerçek dönüştürücüler 100 kHz–2 MHz’de çalışır, bobinleri µH mertebesindedir. Bu tezgâh simülasyonda 500 Hz’e ölçeklenmiştir (L = 47 mH, C = 470 µF).' },
      { box: 'tip', text: 'High-side N-MOSFET’in kapısı **source’a göre** sürülmelidir; source anahtarlama düğümünde 0 ↔ V_g arasında gezer. Gerçek devrelerde bunu **bootstrap** kondansatörü veya yalıtımlı sürücü yapar. Burada jeneratörün GND’si source’a bağlıdır (yüzen sürücü).' },
      { box: 'mistake', text: 'Serbest geçiş (freewheel) diyotunu unutmak. Anahtar açıldığında bobin akımını sürdürmek ister; yol yoksa L·di/dt dev bir gerilim sıçraması üretir ve MOSFET’i yakar. Schottky seçilir çünkü düşümü (~0,35 V) ve toparlanma süresi küçüktür.' },
    ],
    setup() {
      return converter('buck').c;
    },
    setupText: '12 V girişli **buck** dönüştürücü: 500 Hz PWM, başlangıçta **D = %25**. Voltmetre çıkışı ölçüyor; osiloskop CH1 anahtarlama düğümü (kare dalga), CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'İdeal buck formülüne göre D = 0,25 için V_ç kaç V?', unit: 'V', answer: 3, tol: 0.01, why: '0,25 × 12 = 3 V.' },
      { kind: 'measure', text: 'Voltmetrede okunan çıkış gerilimi kaç V?', unit: 'V', answer: (x) => vout(x), tol: 0.04, abs: 0.05, why: 'İdealden biraz düşük: diyot düşümü (1 − D) süresince ~0,35 V ve bobin/MOSFET direnci kayıpları.' },
      { kind: 'observe', text: 'Osiloskopta CH1’de 0 ↔ 12 V kare dalga (genişliği %25), CH2’de neredeyse düz bir DC çizgi gör.', why: 'LC alçak geçiren filtre: kare dalganın ortalamasını (DC bileşenini) geçirir, 500 Hz’i bastırır.' },
      { text: 'PWM sürücünün **görev oranını** ayarlayarak çıkışı **5,0 V ± 0,25 V** yap.', hint: 'İdealde D = 5/12 ≈ %42; kayıplar yüzünden biraz daha yüksek (≈ %45) gerekir.', check: (x) => Math.abs(vout(x) - 5) <= 0.25, why: 'Gerçek kontrolcü bu ayarı geri beslemeyle otomatik yapar (19.5).' },
      { kind: 'calc', text: '5 V, 0,5 A yük için **lineer** regülatörün verimi yüzde kaçtır? (Giriş 12 V, giriş akımı = yük akımı)', unit: '%', answer: 41.7, tol: 0.02, why: 'η = 5 × 0,5 / (12 × 0,5) = %41,7. Buck’ta giriş akımı ≈ D·I_yük olduğundan verim %90’a yaklaşır.' },
      { kind: 'predict', text: 'Anahtarlama frekansını iki katına (1 kHz) çıkarırsan ne olur?', options: ['V_ç iki katına çıkar', 'V_ç aynı kalır, dalgalanma yarıya iner', 'V_ç yarıya iner', 'Dönüştürücü durur'], answer: 1, why: 'V_ç yalnız D’ye bağlı; ΔI_L ∝ 1/f.' },
    ],
    quiz: [
      { q: '24 V girişten 3,3 V almak için ideal D?', options: ['%13,75', '%33', '%72,5', '%86'], answer: 0, explain: '3,3 / 24 = 0,1375.' },
      { q: 'Buck’ta bobin değerini 4 katına çıkarmak?', options: ['V_ç’yi artırır', 'Akım dalgalanmasını 4’te 1’e indirir', 'Verimi düşürür', 'D’yi değiştirir'], answer: 1, explain: 'ΔI_L ∝ 1/L.' },
      { q: 'Neden Schottky diyot?', options: ['Daha ucuz', 'Düşük ileri gerilim ve hızlı toparlanma → az kayıp', 'Ters akım geçirir', 'Daha büyük'], answer: 1, explain: 'Kayıp ≈ V_F·I·(1 − D).' },
    ],
    summary: ['Buck: V_ç = D·V_g (volt-saniye dengesi).', 'Anahtar + LC filtre → yüksek verim.', 'ΔI_L ∝ 1/(L·f), ΔV ∝ 1/(f²·LC).', 'Freewheel diyotu ve kapı sürücüsü şart.'],
  },

  // ------------------------------------------------------------------ 19.4
  {
    id: 'l19-boost',
    level: 19,
    title: '19.4 Boost (yükseltici) dönüştürücü',
    tagline: 'Girişten yüksek DC',
    duration: '30 dk',
    parts: ['N-MOSFET (alt taraf)', 'PWM sürücü', 'Bobin 47 mH', 'Schottky diyot', '470 µF / 63 V', 'Yük 68 Ω (10 W)', 'Osiloskop'],
    goals: ['Boost için V_ç = V_g/(1 − D) bağıntısını türetmek', 'D → 1’de idealden sapmayı (parazitik dirençler) açıklamak', 'Güç korunumu ile giriş akımını hesaplamak'],
    theory: [
      { h: 'Bobin enerji pompası' },
      { p: 'Anahtar **kapalıyken** bobin doğrudan V_g’ye bağlanır, akımı yükselir (enerji depolar). Anahtar **açılınca** bobin akımını sürdürmek için gerilimini ters çevirir; V_g ile **seri** toplanarak diyot üzerinden çıkış kondansatörünü şarj eder.' },
      { formula: 'Volt-saniye dengesi:\nV_g·D·T + (V_g − V_ç)(1 − D)·T = 0   ⇒   V_ç = V_g / (1 − D)', where: 'D = 0,5 → 2×; D = 0,75 → 4×. Kayıpsız varsayımla P_g = P_ç → I_g = I_ç / (1 − D).' },
      { fig: convPlot, caption: 'İdeal dönüşüm oranları. Gerçek boost’ta bobin ve MOSFET direnci yüzünden D ≈ 0,8–0,9 civarında oran tepe yapıp **düşer**.' },
      { formula: 'Gerçek (bobin direnci r_L ile):  V_ç/V_g ≈ 1/(1 − D) · 1 / (1 + r_L / ((1 − D)²·R))', where: '(1 − D)² küçüldükçe paydadaki terim büyür: yüksek oranlar için tek kademe boost verimsizleşir.' },
      { box: 'mistake', text: 'Boost çıkışını yüksüz bırakıp anahtarlamak. Her periyotta bobin enerjisi (½LI²) kondansatöre aktarılır; yük yoksa gerilim sınırsız yükselir ve kondansatör/MOSFET zarar görür. Kontrolcüler aşırı gerilim koruması (OVP) içerir.' },
      { box: 'tip', text: 'Bu devrede MOSFET alt tarafta (source GND’de) olduğu için kapı sürücüsü toprak referanslıdır: buck’tan daha kolay sürülür.' },
    ],
    setup() {
      return converter('boost').c;
    },
    setupText: '12 V girişli **boost** dönüştürücü: alt taraf MOSFET, 500 Hz, başlangıçta **D = %50**, yük 68 Ω. CH1 anahtarlama düğümü (drain), CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'D = 0,5 için ideal çıkış gerilimi kaç V?', unit: 'V', answer: 24, tol: 0.01, why: '12 / (1 − 0,5) = 24 V.' },
      { kind: 'measure', text: 'Çıkış voltmetresi kaç V gösteriyor?', unit: 'V', answer: (x) => vout(x), tol: 0.04, abs: 0.1, why: 'Diyot düşümü ve bobin direnci yüzünden 24 V’un biraz altında.' },
      { kind: 'calc', text: 'Kayıpsız varsayımla 24 V / 68 Ω yük için **giriş** akımı kaç A?', unit: 'A', answer: 0.706, tol: 0.03, why: 'P = 24²/68 = 8,47 W → I_g = 8,47/12 ≈ 0,71 A (= 2 × I_ç).' },
      { text: 'Görev oranını ayarlayarak çıkışı **18 V ± 1 V** yap.', hint: 'İdealde D = 1 − 12/18 ≈ %33.', check: (x) => Math.abs(vout(x) - 18) <= 1 && duty(x) < 0.5, why: '1/(1 − D) = 1,5.' },
      { kind: 'predict', text: 'D’yi %95’e çıkarsan çıkış 240 V olur mu?', options: ['Evet, 12/0,05 = 240 V', 'Hayır: bobin direnci ve diyot kayıpları oranı sınırlar, çıkış düşebilir bile', 'Çıkış sıfır olur', 'Giriş gerilimine eşit olur'], answer: 1, why: 'Paydadaki r_L/((1 − D)²R) terimi patlar: pratik tek kademe boost ~5–8× ile sınırlıdır.' },
    ],
    quiz: [
      { q: '5 V’tan 12 V üretmek için ideal D?', options: ['%42', '%58', '%71', '%29'], answer: 1, explain: '1 − 5/12 = 0,583.' },
      { q: 'Boost’ta giriş akımı çıkış akımına göre?', options: ['Daha küçük', 'Eşit', 'Daha büyük: I_g = I_ç/(1 − D)', 'Sıfır'], answer: 2, explain: 'Güç korunur, gerilim yükselirse akım düşer — girişte tersine.' },
      { q: 'Buck-boost (evirici) çıkışı?', options: ['D·V_g', '−D/(1 − D)·V_g', 'V_g/(1 − D)', 'V_g'], answer: 1, explain: 'Hem düşürür hem yükseltir, polariteyi ters çevirir.' },
    ],
    summary: ['Boost: V_ç = V_g/(1 − D).', 'Giriş akımı çıkış akımından büyük (güç korunumu).', 'Parazitik dirençler yüksek D’de oranı sınırlar.', 'Alt taraf anahtar: kolay kapı sürüşü.'],
  },

  // ------------------------------------------------------------------ 19.5
  {
    id: 'l19-pid',
    level: 19,
    title: '19.5 Geri besleme ve PI kontrol (Arduino)',
    tagline: 'Hatayı sıfıra götürmek',
    duration: '35 dk',
    parts: ['Arduino Uno', 'RC tesis (10k + 47 µF ∥ 10k)', 'Seri monitör'],
    goals: ['Kapalı çevrim blok diyagramını ve hata sinyalini tanımlamak', 'Oransal (P) kontrolün kalıcı durum hatasını hesaplamak', 'İntegral terimin hatayı sıfırladığını göstermek; PID terimlerinin etkisini özetlemek'],
    theory: [
      { h: 'Açık ve kapalı çevrim' },
      { p: 'Açık çevrimde çıkış ölçülmez: yük veya parça değişirse çıkış kayar. Kapalı çevrimde çıkış **y** ölçülür, hedef **r** ile karşılaştırılır; hata **e = r − y** kontrolcüye girer ve kontrol sinyali **u** üretilir.' },
      { fig: loopFig, caption: 'Kapalı çevrim: kontrolcü C(s), tesis G(s). Arduino ADC ile ölçer, PWM ile sürer.' },
      { formula: 'u(t) = Kp·e(t) + Ki·∫e dt + Kd·de/dt', where: 'P: hataya orantılı (hızlı tepki). I: geçmiş hatayı biriktirir (kalıcı hatayı sıfırlar). D: hatanın eğilimine tepki (aşmayı sönümler, gürültüye duyarlı).' },
      { formula: 'Yalnız P, DC kazancı K olan tesis:\ny_ss = (Kp·K / (1 + Kp·K)) · r      e_ss = r / (1 + Kp·K)', where: 'Bu tesiste PWM (0–255) → 0–5 V, bölücü ½, ADC 0–1023: K ≈ 255⁻¹·5·0,5·1023/5 ≈ 2,0 ADC/PWM birimi. Kp = 2 → e_ss = 400/5 = 80.' },
      { table: { head: ['Terim ↑', 'Yükselme süresi', 'Aşma', 'Kalıcı hata'], rows: [['Kp', 'Azalır', 'Artar', 'Azalır (sıfır olmaz)'], ['Ki', 'Azalır', 'Artar', '**Sıfırlanır**'], ['Kd', 'Az değişir', 'Azalır', 'Değişmez']] } },
      { box: 'mistake', text: '**İntegral sarması (windup):** çıkış sınırdayken (u = 255) integral büyümeye devam eder; hedefe varınca uzun bir aşma olur. Çözüm: u doyumdayken integrali dondurmak (anti-windup) veya integrali sınırlamak.' },
      { box: 'tip', text: 'Ayrık zamanda integral, örnekleme aralığıyla (dt = 20 ms) çarpılan hata toplamıdır. Örnekleme, tesisin zaman sabitinden (τ = 5k·47 µF ≈ 0,24 s) en az ~10 kat hızlı olmalı.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: PI_CODE }, -8, 0);
      const r = L.add('resistor', { resistance: 10000 }, 4, -4);
      const r2 = L.add('resistor', { resistance: 10000 }, 10, 2, 1);
      const c = L.add('electrolytic', { capacitance: 47 }, 6, 2, 1);
      r.label = 'R';
      r2.label = 'R_yük';
      c.label = 'C';
      L.wire(L.T(uno, '9'), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(c, '+'), 'yellow');
      L.wire(L.T(c, '−'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(r2, 0), L.T(c, '+'), 'yellow');
      L.wire(L.T(r2, 1), L.T(uno, 'GND'), 'black');
      L.wire(L.T(c, '+'), L.T(uno, 'A0'), 'green');
      L.note('Tesis: PWM → RC → A0 · hedef = 400', 4, -9);
      return L.c;
    },
    setupText: 'Arduino, pin 9’dan PWM ile bir **RC tesisi** sürüyor ve çıkışını A0’dan okuyor. Kod ayrık **PI** kontrolcü: Kp = 2, **Ki = 0** (yalnız P). Seri monitörde ölçüm `y` ve hata `e` akıyor.',
    steps: [
      { kind: 'calc', text: 'Yalnız P kontrolle (Kp = 2, K ≈ 2) kalıcı durumda y kaç ADC birimi olur?', unit: '', answer: 320, tol: 0.02, why: 'y = Kp·K/(1 + Kp·K) · r = 4/5 × 400 = 320.' },
      { kind: 'measure', text: 'Seri monitördeki son **y** değeri nedir?', unit: '', answer: (x) => lastY(x) ?? 0, tol: 0.02, abs: 2, why: 'Hesapla uyumlu: P kontrol hatayı küçültür ama sıfırlayamaz — u = Kp·e sıfırdan farklı olmak için e ≠ 0 olmalı.' },
      { kind: 'predict', text: 'Kp’yi 2’den 20’ye çıkarırsan ne olur?', options: ['Hata tamamen sıfırlanır', 'Hata ~10’a düşer ama sıfır olmaz', 'Hata artar', 'Hiçbir şey değişmez'], answer: 1, why: 'e_ss = 400/(1 + 40) ≈ 10. Çok büyük Kp gürültüyü yükseltir ve gerçek (gecikmeli) sistemlerde salınım yapar.' },
      { text: '**Görev:** Kodda `Ki`’yi sıfırdan büyük yap (örn. 5.0) ve hatanın **|e| ≤ 3** olmasını sağla. Kp’yi 5’in üstüne çıkarma.', code: true, solution: PI_SOL, check: (x) => kiOf(x) > 0 && kpOf(x) <= 5 && lastE(x) != null && Math.abs(lastE(x)) <= 3 && noError(x), why: 'İntegral, hata sıfır olana dek u’yu değiştirmeye devam eder; kalıcı durumda u’yu tutan artık integral terimidir.' },
      { kind: 'observe', text: 'Seri monitörde y’nin önce 400’ü biraz aşıp sonra oturduğunu gör.', why: 'İntegral terimi aşma (overshoot) getirir; Kd veya daha küçük Ki ile azaltılır.' },
    ],
    quiz: [
      { q: 'Kalıcı durum hatasını sıfırlayan terim?', options: ['P', 'I', 'D', 'Hiçbiri'], answer: 1, explain: 'İntegral, sıfırdan farklı her hatayı biriktirir.' },
      { q: 'D teriminin dezavantajı?', options: ['Kalıcı hata yaratır', 'Ölçüm gürültüsünü büyütür', 'Yavaşlatır', 'Kararsızlaştırır'], answer: 1, explain: 'Türev yüksek frekanslı gürültüyü yükseltir; genelde filtreli kullanılır.' },
      { q: 'Integral windup nedir?', options: ['Çıkış doyumdayken integralin şişmesi ve büyük aşma', 'Sensör arızası', 'PWM frekansı hatası', 'Kp çok küçük'], answer: 0, explain: 'Anti-windup ile önlenir.' },
    ],
    summary: ['Kapalı çevrim: e = r − y → C(s) → u → G(s).', 'Yalnız P: e_ss = r/(1 + Kp·K).', 'I terimi kalıcı hatayı sıfırlar, aşma getirebilir.', 'D aşmayı sönümler; gürültüye dikkat, anti-windup şart.'],
  },
];
