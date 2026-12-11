// Proje partisi p7f — projesi olmayan 30–32. seviye derslerine (sayısal yöntemler, mikrodenetleyici zamanlama,
// haberleşme) birer föylü üniversite projesi. Kalıp presets-p6f.js ile aynıdır: tasarım değerleri aşağıdaki
// sabitlerden kodla hesaplanır, UNI_META[ad].report bir lab föyüdür. Föylerdeki "Simülasyon" sütunu P7F_SIM'den
// gelir; tests/presets-p7f.test.js bu değerleri yeniden ölçüp hem kuramla hem föyle karşılaştırır.
import { table } from './presets-extra.js';
import { DIODE_MODELS, ledParams } from './parts/semi.js';

const GA = 'Üniversite: analog elektronik ve devre teorisi';
const GD = 'Üniversite: sayısal ve gömülü sistemler';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
/** İngilizce metin için ondalık noktalı sayı */
const fe = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');
const par = (a, b) => (a * b) / (a + b);
const VT = 0.02585;
const R_PIN = 25; // Uno G/Ç pininin çıkış direnci (src/mcu/boards.js)
const GEN_R = 50; // sinyal jeneratörü çıkış direnci

// ======================================================================================
// 1. Kök bulma (l30-kok): 1N4148 + kırmızı LED + R zincirinin akımı — Newton–Raphson ve ikiye bölme
const D48 = DIODE_MODELS['1N4148'].p;
const LRED = ledParams('red');
/** R: seri direnç; Rx: 5 V ucunun iç direnci (0,05 Ω) + ampermetre şöntü (0,1 Ω) */
export const KOK = { Vs: 5, R: 330, Rx: 0.15, Is1: D48.Is, nVt1: D48.nVt, Is2: LRED.Is, nVt2: LRED.nVt, I0: 0.001 };
KOK.f = (I) => KOK.Vs - I * (KOK.R + KOK.Rx) - KOK.nVt1 * Math.log(I / KOK.Is1 + 1) - KOK.nVt2 * Math.log(I / KOK.Is2 + 1);
KOK.df = (I) => -(KOK.R + KOK.Rx) - KOK.nVt1 / (I + KOK.Is1) - KOK.nVt2 / (I + KOK.Is2);
{
  let I = KOK.I0;
  let k = 0;
  let d = 1;
  while (Math.abs(d) > 1e-9 && k < 50) {
    d = KOK.f(I) / KOK.df(I);
    I = Math.max(I - d, 1e-7);
    k++;
  }
  KOK.I = I;
  KOK.kN = k;
  let a = 0;
  let b = KOK.Vs / KOK.R;
  let kb = 0;
  while (b - a > 1e-6) {
    const m = (a + b) / 2;
    if (KOK.f(m) > 0) a = m;
    else b = m;
    kb++;
  }
  KOK.kB = kb;
  KOK.V1 = KOK.nVt1 * Math.log(I / KOK.Is1 + 1);
  KOK.V2 = KOK.nVt2 * Math.log(I / KOK.Is2 + 1);
  KOK.VA0 = KOK.V1 + KOK.V2; // R'nin alt ucu (A0)
  KOK.VA1 = KOK.V2; // LED anodu (A1)
}

export const KOK_CODE = `// Kök bulma: 5 V → ${KOK.R} Ω → 1N4148 → kırmızı LED → GND zincirinin akımı
//   f(I) = Vs − I·R − nVt1·ln(I/Is1 + 1) − nVt2·ln(I/Is2 + 1) = 0
const float Vs = 5.0;
const float R = ${KOK.R}.0;        // seri direnç (ohm)
const float Is1 = ${KOK.Is1.toExponential(4)};  // 1N4148 doyma akımı (A)
const float nVt1 = ${KOK.nVt1.toFixed(6)};      // 1N4148: n·VT (V)
const float Is2 = ${KOK.Is2.toExponential(4)};  // kırmızı LED doyma akımı (A)
const float nVt2 = ${KOK.nVt2.toFixed(6)};      // LED: n·VT (V)

float f(float i) {
  return Vs - i * R - nVt1 * log(i / Is1 + 1.0) - nVt2 * log(i / Is2 + 1.0);
}

float df(float i) {
  return -R - nVt1 / (i + Is1) - nVt2 / (i + Is2);
}

void setup() {
  Serial.begin(9600);
  // ikiye bölme: [0, Vs/R] aralığı 1 µA'e inene dek
  float a = 0.0;
  float b = Vs / R;
  int kb = 0;
  while (b - a > 0.000001) {
    float m = (a + b) / 2.0;
    if (f(m) > 0) {
      a = m;
    } else {
      b = m;
    }
    kb++;
  }
  Serial.print("Ikiye bolme: I = ");
  Serial.print((a + b) / 2.0 * 1000.0, 3);
  Serial.print(" mA, adim = ");
  Serial.println(kb);
  // Newton–Raphson: I(k+1) = I(k) − f/f'
  float i = 0.001;
  float d = 1.0;
  int kn = 0;
  while (fabs(d) > 0.000000001 && kn < 50) {
    d = f(i) / df(i);
    i = i - d;
    if (i < 0.0000001) i = 0.0000001;
    kn++;
  }
  Serial.print("Newton: I = ");
  Serial.print(i * 1000.0, 3);
  Serial.print(" mA, adim = ");
  Serial.println(kn);
  Serial.print("Model: V_D = ");
  Serial.print(nVt1 * log(i / Is1 + 1.0), 3);
  Serial.print(" V, V_LED = ");
  Serial.println(nVt2 * log(i / Is2 + 1.0), 3);
}

void loop() {
  float va = analogRead(A0) * 5.0 / 1023.0;   // R'nin alt ucu
  float vb = analogRead(A1) * 5.0 / 1023.0;   // LED anodu
  Serial.print("Olcum: I = ");
  Serial.print((Vs - va) / R * 1000.0, 3);
  Serial.print(" mA, V_D = ");
  Serial.print(va - vb, 3);
  Serial.print(" V, V_LED = ");
  Serial.println(vb, 3);
  delay(500);
}
`;

function kokLab() {
  const { c, add, W } = table('uno', KOK_CODE, { x: -9, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const am = add('multimeter', { mode: 'a' }, { x: 2, z: -7 });
  const r = add('resistor', { resistance: KOK.R }, { x: 7, z: -3 }, 1);
  const d = add('diode', { model: '1N4148' }, { x: 10, z: 2 }, 1);
  const led = add('led', { color: 'red' }, { x: 13, z: 6 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 2, z: 7 });
  am.label = 'I';
  r.label = `R (${KOK.R} Ω)`;
  d.label = 'D1 (1N4148)';
  led.label = 'LED';
  vm.label = 'V_LED';
  W(b, '5V', am, 0, 'red');
  W(am, 1, r, 0, 'red');
  W(r, 1, d, 'Anot', 'orange');
  W(d, 'Katot', led, 'Anot', 'yellow');
  W(led, 'Katot', b, 'GND', 'black');
  W(r, 1, b, 'A0', 'green');
  W(d, 'Katot', b, 'A1', 'blue');
  W(vm, 0, led, 'Anot', 'yellow');
  W(vm, 1, led, 'Katot', 'black');
  return c;
}

// ======================================================================================
// 2. Gauss eleme (l30-gauss): seri dirençle beslenen dengesiz Wheatstone köprüsü
/** Rs: besleme direnci; köprü: A–R1–B, B–R2–GND, A–R3–C, C–R4–GND; B–Rg–C (Rg: "galvanometre" kolu) */
export const WB = { Vs: 5, Rs: 1000, R1: 2200, R2: 4700, R3: 3300, R4: 3300, Rg: 1000 };
/** Kısmi pivotlamalı Gauss eleme (gerçek sayılar) */
export function gauss(A0, b0) {
  const A = A0.map((r) => r.slice());
  const b = b0.slice();
  const n = b.length;
  for (let k = 0; k < n - 1; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    [A[k], A[p]] = [A[p], A[k]];
    [b[k], b[p]] = [b[p], b[k]];
    for (let i = k + 1; i < n; i++) {
      const m = A[i][k] / A[k][k];
      for (let j = k; j < n; j++) A[i][j] -= m * A[k][j];
      b[i] -= m * b[k];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return x;
}
/** Düğüm denklemleri (kΩ, mS, mA → V); Rx: 5 V ucunun iç direnci + ampermetre şöntü */
WB.solve = (w = WB, Rx = 0.05) => {
  const k = (r) => r / 1000;
  const [gs, g1, g2, g3, g4, gg] = [w.Rs + Rx, w.R1, w.R2, w.R3, w.R4, w.Rg + 0.1].map((r) => 1 / k(r));
  const A = [
    [gs + g1 + g3, -g1, -g3],
    [-g1, g1 + g2 + gg, -gg],
    [-g3, -gg, g3 + g4 + gg],
  ];
  const v = gauss(A, [w.Vs * gs, 0, 0]);
  return { A, v, Ig: (v[1] - v[2]) / k(w.Rg + 0.1) / 1000 };
};
Object.assign(WB, WB.solve());
/** Köprünün dengesi: R1/R2 = R3/R4 → R2 = R1·R4/R3 */
WB.R2bal = (WB.R1 * WB.R4) / WB.R3;

export const WB_CODE = `// Gauss eleme: dengesiz Wheatstone köprüsünün düğüm gerilimleri  G · v = i
// kΩ, mS, mA  →  V.  Düğümler: A (köprü tepesi), B (sol orta), C (sağ orta)
const float Vs = 5.0;
float Rs = ${WB.Rs / 1000};   // 5V – A
float R1 = ${WB.R1 / 1000};   // A – B
float R2 = ${WB.R2 / 1000};   // B – GND
float R3 = ${WB.R3 / 1000};   // A – C
float R4 = ${WB.R4 / 1000};   // C – GND
float Rg = ${WB.Rg / 1000};   // B – C (köprü kolu)
const int N = 3;
float A[3][3];
float b[3];
float x[3];

void kur() {
  A[0][0] = 1 / Rs + 1 / R1 + 1 / R3;
  A[0][1] = -1 / R1;
  A[0][2] = -1 / R3;
  A[1][0] = -1 / R1;
  A[1][1] = 1 / R1 + 1 / R2 + 1 / Rg;
  A[1][2] = -1 / Rg;
  A[2][0] = -1 / R3;
  A[2][1] = -1 / Rg;
  A[2][2] = 1 / R3 + 1 / R4 + 1 / Rg;
  b[0] = Vs / Rs;
  b[1] = 0.0;
  b[2] = 0.0;
}

void coz() {
  for (int k = 0; k < N - 1; k++) {
    int p = k;                                  // kısmi pivotlama: en büyük |A[i][k]|
    for (int i = k + 1; i < N; i++) {
      if (fabs(A[i][k]) > fabs(A[p][k])) p = i;
    }
    for (int j = 0; j < N; j++) {
      float t = A[k][j];
      A[k][j] = A[p][j];
      A[p][j] = t;
    }
    float tb = b[k];
    b[k] = b[p];
    b[p] = tb;
    for (int i = k + 1; i < N; i++) {           // ileri eleme
      float m = A[i][k] / A[k][k];
      for (int j = k; j < N; j++) A[i][j] = A[i][j] - m * A[k][j];
      b[i] = b[i] - m * b[k];
    }
  }
  for (int i = N - 1; i >= 0; i--) {           // geri yerine koyma
    float s = b[i];
    for (int j = i + 1; j < N; j++) s = s - A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
}

void setup() {
  Serial.begin(9600);
  kur();
  coz();
  Serial.print("Gauss: VA = ");
  Serial.print(x[0], 3);
  Serial.print(", VB = ");
  Serial.print(x[1], 3);
  Serial.print(", VC = ");
  Serial.print(x[2], 3);
  Serial.print(", Ig = ");
  Serial.print((x[1] - x[2]) / Rg * 1000.0, 1);
  Serial.println(" uA");
}

void loop() {
  float va = analogRead(A0) * 5.0 / 1023.0;
  float vb = analogRead(A1) * 5.0 / 1023.0;
  float vc = analogRead(A2) * 5.0 / 1023.0;
  Serial.print("Olcum: VA = ");
  Serial.print(va, 3);
  Serial.print(", VB = ");
  Serial.print(vb, 3);
  Serial.print(", VC = ");
  Serial.print(vc, 3);
  Serial.print(", Ig = ");
  Serial.print((vb - vc) / Rg * 1000.0, 1);
  Serial.println(" uA");
  delay(500);
}
`;

function gaussLab() {
  const { c, add, W } = table('uno', WB_CODE, { x: -10, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const rs = add('resistor', { resistance: WB.Rs }, { x: 0, z: -8 });
  const r1 = add('resistor', { resistance: WB.R1 }, { x: 4, z: -3 }, 1);
  const r2 = add('resistor', { resistance: WB.R2 }, { x: 4, z: 6 }, 1);
  const r3 = add('resistor', { resistance: WB.R3 }, { x: 13, z: -3 }, 1);
  const r4 = add('resistor', { resistance: WB.R4 }, { x: 13, z: 6 }, 1);
  const am = add('multimeter', { mode: 'a' }, { x: 8, z: 1 });
  const rg = add('resistor', { resistance: WB.Rg }, { x: 9, z: 6 }, 1);
  rs.label = 'Rs';
  r1.label = 'R1';
  r2.label = 'R2';
  r3.label = 'R3';
  r4.label = 'R4';
  rg.label = 'Rg';
  am.label = 'Ig';
  W(b, '5V', rs, 0, 'red');
  W(rs, 1, r1, 0, 'orange');
  W(rs, 1, r3, 0, 'orange');
  W(r1, 1, r2, 0, 'yellow');
  W(r3, 1, r4, 0, 'green');
  W(r2, 1, b, 'GND', 'black');
  W(r4, 1, b, 'GND', 'black');
  W(r1, 1, am, 0, 'yellow');
  W(am, 1, rg, 0, 'white');
  W(rg, 1, r4, 0, 'green');
  W(rs, 1, b, 'A0', 'orange');
  W(r1, 1, b, 'A1', 'yellow');
  W(r3, 1, b, 'A2', 'green');
  return c;
}

// ======================================================================================
// 3. Sayısal integral (l30-integral): kondansatöre akan yük — yamuk ve Simpson ile coulomb sayacı
/** D9 → R → C. i = (V_A0 − V_A1)/R her h saniyede örneklenir, Q = ∫ i dt (0 … T) */
export const QC = { V: 5, R: 1000, C: 100e-6, h: 0.002, T: 0.4 };
QC.tau = (QC.R + R_PIN) * QC.C;
QC.n = Math.round(QC.T / QC.h);
QC.i0 = QC.V / (QC.R + R_PIN);
/** Kuramsal yük ve kondansatör gerilimi (T anında) */
QC.Q = QC.C * QC.V * (1 - Math.exp(-QC.T / QC.tau));
QC.vC = QC.V * (1 - Math.exp(-QC.T / QC.tau));
/** n aralıklı yamuk ve Simpson (kuramsal i(t) ile): yöntem hataları */
{
  const i = (t) => QC.i0 * Math.exp(-t / QC.tau);
  let s = (i(0) + i(QC.T)) / 2;
  let ss = i(0) + i(QC.T);
  for (let k = 1; k < QC.n; k++) {
    s += i(k * QC.h);
    ss += (k % 2 ? 4 : 2) * i(k * QC.h);
  }
  QC.Qtrap = s * QC.h;
  QC.Qsimp = (ss * QC.h) / 3;
  // h = 20 ms (20 aralık) ile yamuk: hata h² ile büyür
  const h2 = 0.02;
  let s2 = (i(0) + i(QC.T)) / 2;
  for (let k = 1; k < QC.T / h2; k++) s2 += i(k * h2);
  QC.Qtrap20 = s2 * h2;
}

export const QC_CODE = `// Sayısal integral: coulomb sayacı.  D9 → R → C,  i = (V_A0 − V_A1) / R
// Q = ∫ i dt  (0 … T) yamuk ve Simpson kuralıyla; sonuç C·v_C(T) ile karşılaştırılır.
const float R = ${QC.R}.0;          // akım ölçme direnci (ohm)
const float C = ${QC.C * 1e6}.0;           // kondansatör (µF)
const int N = ${QC.n};               // aralık sayısı (Simpson için çift)
const unsigned long H = ${QC.h * 1e6};  // örnekleme aralığı (µs)

float akim() {                       // mA
  float va = analogRead(A0) * 5.0 / 1023.0;
  float vc = analogRead(A1) * 5.0 / 1023.0;
  return (va - vc) / R * 1000.0;
}

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
}

void loop() {
  digitalWrite(9, LOW);              // kondansatörü boşalt (5τ'dan uzun)
  delay(1000);
  digitalWrite(9, HIGH);             // basamak: dolum başlar
  unsigned long t0 = micros();
  float yamuk = 0.0;
  float simpson = 0.0;
  for (int k = 0; k <= N; k++) {
    while (micros() - t0 < k * H) { }
    float i = akim();
    float w = 2.0;                   // Simpson ağırlıkları: 1, 4, 2, 4, …, 4, 1
    if (k % 2 == 1) w = 4.0;
    if (k == 0 || k == N) {
      w = 1.0;
      yamuk = yamuk + i / 2.0;
    } else {
      yamuk = yamuk + i;
    }
    simpson = simpson + w * i;
  }
  float h = H / 1000.0;              // ms
  yamuk = yamuk * h;                 // mA·ms = µC
  simpson = simpson * h / 3.0;
  float vc = analogRead(A1) * 5.0 / 1023.0;
  Serial.print("Yamuk: Q = ");
  Serial.print(yamuk, 1);
  Serial.print(" uC, Simpson: Q = ");
  Serial.print(simpson, 1);
  Serial.print(" uC, C*vC = ");
  Serial.print(C * vc, 1);
  Serial.println(" uC");
}
`;

function coulombLab() {
  const { c, add, W } = table('uno', QC_CODE, { x: -9, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const r = add('resistor', { resistance: QC.R, kind: 'metal', tolerance: 1 }, { x: 3, z: -6 });
  const cap = add('electrolytic', { capacitance: QC.C * 1e6, ratedVoltage: 16 }, { x: 9, z: 0 }, 1);
  const sc = add('scope', { timeDiv: 0.1, vDiv1: 2, vDiv2: 2 }, { x: 6, z: 7 });
  const vm = add('multimeter', { mode: 'vdc' }, { x: 14, z: -4 });
  r.label = 'R (akım ölçme)';
  cap.label = 'C (100 µF)';
  vm.label = 'v_C';
  W(b, '9', r, 0, 'orange');
  W(r, 1, cap, '+', 'yellow');
  W(cap, '−', b, 'GND', 'black');
  W(r, 0, b, 'A0', 'orange');
  W(r, 1, b, 'A1', 'green');
  W(sc, 'CH1', r, 0, 'orange');
  W(sc, 'CH2', cap, '+', 'green');
  W(sc, 'GND', b, 'GND', 'black');
  W(vm, 0, cap, '+', 'yellow');
  W(vm, 1, cap, '−', 'black');
  return c;
}

// ======================================================================================
// 4. Diferansiyel denklem sistemi (l30-euler): iki katlı RC merdiveni — Euler ve RK4
/** D9 → R1 → v1 (C1) → R2 → v2 (C2). C1·v1' = (Vs − v1)/R1 − (v1 − v2)/R2,  C2·v2' = (v1 − v2)/R2 */
export const LAD = { Vs: 5, R1: 10000, R2: 10000, C1: 10e-6, C2: 10e-6, h: 0.02, t: 0.2 };
LAD.f = ([v1, v2], R1 = LAD.R1) => [((LAD.Vs - v1) / R1 - (v1 - v2) / LAD.R2) / LAD.C1, (v1 - v2) / LAD.R2 / LAD.C2];
LAD.euler = (h = LAD.h, t = LAD.t) => {
  let v = [0, 0];
  for (let k = 0; k < Math.round(t / h); k++) {
    const d = LAD.f(v);
    v = [v[0] + h * d[0], v[1] + h * d[1]];
  }
  return v;
};
LAD.rk4 = (h = LAD.h, t = LAD.t, R1 = LAD.R1) => {
  let v = [0, 0];
  const ax = (a, d, s) => [a[0] + s * d[0], a[1] + s * d[1]];
  for (let k = 0; k < Math.round(t / h); k++) {
    const k1 = LAD.f(v, R1);
    const k2 = LAD.f(ax(v, k1, h / 2), R1);
    const k3 = LAD.f(ax(v, k2, h / 2), R1);
    const k4 = LAD.f(ax(v, k3, h), R1);
    v = [0, 1].map((i) => v[i] + (h * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) / 6);
  }
  return v;
};
/** Kapalı çözüm (pinin 25 Ω'u R1'e eklenir): özdeğerler s₁, s₂ */
{
  const R1 = LAD.R1 + R_PIN;
  const a = 1 / (R1 * LAD.C1) + 1 / (LAD.R2 * LAD.C1) + 1 / (LAD.R2 * LAD.C2);
  const bq = 1 / (R1 * LAD.C1 * LAD.R2 * LAD.C2);
  const d = Math.sqrt(a * a - 4 * bq);
  LAD.s = [(-a + d) / 2, (-a - d) / 2];
  LAD.tau = LAD.s.map((s) => -1 / s);
  LAD.R1p = R1;
  // ince adımlı RK4 = kapalı çözüm (1e-9 düzeyinde)
  LAD.exact = (t) => LAD.rk4(1e-4, t, R1);
  LAD.ex = LAD.exact(LAD.t);
  LAD.eu = LAD.euler();
  LAD.rk = LAD.rk4();
  LAD.hMax = 2 / -LAD.s[1]; // Euler kararlılık sınırı
}

export const LAD_CODE = `// İki katlı RC merdiveni:  x' = f(x),  x = (v1, v2)
//   C1·v1' = (Vs − v1)/R1 − (v1 − v2)/R2      C2·v2' = (v1 − v2)/R2
const float Vs = 5.0;
const float R1 = ${LAD.R1}.0;
const float R2 = ${LAD.R2}.0;
const float C1 = ${LAD.C1};
const float C2 = ${LAD.C2};
float h = ${LAD.h};          // adım (s)
float tSon = ${LAD.t};       // istenen an (s)
float e1 = 0.0;              // sonuç: v1(tSon), v2(tSon)
float e2 = 0.0;

float f1(float a, float b) {
  return ((Vs - a) / R1 - (a - b) / R2) / C1;
}

float f2(float a, float b) {
  return (a - b) / R2 / C2;
}

void euler() {
  float a = 0.0;
  float b = 0.0;
  int n = round(tSon / h);
  for (int i = 0; i < n; i++) {
    float da = f1(a, b);
    float db = f2(a, b);
    a = a + h * da;
    b = b + h * db;
  }
  e1 = a;
  e2 = b;
}

void rk4() {
  float a = 0.0;
  float b = 0.0;
  int n = round(tSon / h);
  for (int i = 0; i < n; i++) {
    float k1a = f1(a, b);
    float k1b = f2(a, b);
    float k2a = f1(a + h * k1a / 2.0, b + h * k1b / 2.0);
    float k2b = f2(a + h * k1a / 2.0, b + h * k1b / 2.0);
    float k3a = f1(a + h * k2a / 2.0, b + h * k2b / 2.0);
    float k3b = f2(a + h * k2a / 2.0, b + h * k2b / 2.0);
    float k4a = f1(a + h * k3a, b + h * k3b);
    float k4b = f2(a + h * k3a, b + h * k3b);
    a = a + h * (k1a + 2.0 * k2a + 2.0 * k3a + k4a) / 6.0;
    b = b + h * (k1b + 2.0 * k2b + 2.0 * k3b + k4b) / 6.0;
  }
  e1 = a;
  e2 = b;
}

void yaz(const char *ad) {
  Serial.print(ad);
  Serial.print(": v1 = ");
  Serial.print(e1, 3);
  Serial.print(" V, v2 = ");
  Serial.print(e2, 3);
  Serial.println(" V");
}

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  euler();
  yaz("Euler");
  rk4();
  yaz("RK4");
}

void loop() {
  digitalWrite(9, LOW);              // iki kondansatörü de boşalt
  delay(2000);
  digitalWrite(9, HIGH);             // basamak girişi
  delay(tSon * 1000);
  e1 = analogRead(A0) * 5.0 / 1023.0;
  e2 = analogRead(A1) * 5.0 / 1023.0;
  yaz("Olcum");
}
`;

function ladderLab() {
  const { c, add, W } = table('uno', LAD_CODE, { x: -10, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const r1 = add('resistor', { resistance: LAD.R1 }, { x: 0, z: -7 });
  const c1 = add('electrolytic', { capacitance: LAD.C1 * 1e6, ratedVoltage: 16 }, { x: 4, z: -1 }, 1);
  const r2 = add('resistor', { resistance: LAD.R2 }, { x: 8, z: -7 });
  const c2 = add('electrolytic', { capacitance: LAD.C2 * 1e6, ratedVoltage: 16 }, { x: 12, z: -1 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 8, z: 7 });
  vm.label = 'v2';
  r1.label = 'R1';
  c1.label = 'C1';
  r2.label = 'R2';
  c2.label = 'C2';
  W(b, '9', r1, 0, 'orange');
  W(r1, 1, c1, '+', 'yellow');
  W(c1, '+', r2, 0, 'yellow');
  W(r2, 1, c2, '+', 'green');
  W(c1, '−', b, 'GND', 'black');
  W(c2, '−', b, 'GND', 'black');
  W(r1, 1, b, 'A0', 'yellow');
  W(r2, 1, b, 'A1', 'green');
  W(vm, 0, c2, '+', 'green');
  W(vm, 1, c2, '−', 'black');
  return c;
}

// ======================================================================================
// 5. Eğri uydurma (l30-egri): LED'in I–V eğrisinden en küçük karelerle n, I_s ve V_F(20 mA)
/** Pinler D7…D12 sırayla 470 Ω … 22 kΩ üzerinden LED'i sürer; LED katodu R_s = 1 kΩ ile GND'ye (A1 = I·R_s). */
export const FIT = { pins: [7, 8, 9, 10, 11, 12], R: [470, 1000, 2200, 4700, 10000, 22000], Rs: 1000, color: 'red' };
FIT.led = ledParams(FIT.color);
FIT.n = FIT.led.nVt / VT;
FIT.Is = FIT.led.Is;
FIT.vf20 = FIT.led.nVt * Math.log(0.02 / FIT.Is + 1);
/** Her ölçüm noktasının kuramsal akımı ve LED gerilimi (pinin 25 Ω'u dahil): I·(R + 25 + R_s) + V_LED(I) = 5 */
FIT.pts = FIT.R.map((R) => {
  const vl = (I) => FIT.led.nVt * Math.log(I / FIT.Is + 1);
  let lo = 0;
  let hi = 5 / R;
  for (let k = 0; k < 80; k++) {
    const m = (lo + hi) / 2;
    if (m * (R + R_PIN + FIT.Rs) + vl(m) > 5) hi = m;
    else lo = m;
  }
  return { R, I: lo, V: vl(lo) };
});
/** En küçük kareler doğrusu y = a·x + b */
export function lsq(xs, ys) {
  const n = xs.length;
  const xo = xs.reduce((s, q) => s + q, 0) / n;
  const yo = ys.reduce((s, q) => s + q, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - xo) * (ys[i] - yo);
    sxx += (xs[i] - xo) ** 2;
  }
  const a = sxy / sxx;
  return { a, b: yo - a * xo };
}
/** ADC nicelemesiyle (10 bit) beklenen uydurma: V = a·ln I + b → n = a/V_T, I_s = e^(−b/a) */
FIT.adc = (v) => Math.round((v / 5) * 1023) * (5 / 1023);
{
  const xs = [];
  const ys = [];
  for (const p of FIT.pts) {
    const a1 = FIT.adc(p.I * FIT.Rs);
    const a0 = FIT.adc(p.I * FIT.Rs + p.V);
    xs.push(Math.log(a1 / FIT.Rs));
    ys.push(a0 - a1);
  }
  const L = lsq(xs, ys);
  FIT.q = { n: L.a / VT, Is: Math.exp(-L.b / L.a), vf20: L.a * Math.log(0.02) + L.b };
}

export const FIT_CODE = `// Eğri uydurma: LED diyot denklemi  I = Is·e^(V/(n·VT))  →  V = n·VT·ln I − n·VT·ln Is
// Pinler sırayla farklı dirençlerle LED'i sürer; (ln I, V) noktalarına en küçük kareler doğrusu uydurulur.
const int M = ${FIT.pins.length};
int pinler[${FIT.pins.length}] = {${FIT.pins.join(', ')}};
float R[${FIT.R.length}] = {${FIT.R.join(', ')}};   // seri dirençler (ohm), yalnız bilgi
const float Rs = ${FIT.Rs}.0;          // akım ölçme direnci (ohm)
const float VT = 0.02585;        // ısıl gerilim (V), 27 °C
float X[${FIT.pins.length}];                      // ln I
float Y[${FIT.pins.length}];                      // V_LED
float egim = 0.0;
float kesim = 0.0;

void ekk(float x[], float y[], int n) {
  float xo = 0.0;
  float yo = 0.0;
  for (int i = 0; i < n; i++) {
    xo = xo + x[i] / n;
    yo = yo + y[i] / n;
  }
  float Sxy = 0.0;
  float Sxx = 0.0;
  for (int i = 0; i < n; i++) {
    Sxy = Sxy + (x[i] - xo) * (y[i] - yo);
    Sxx = Sxx + (x[i] - xo) * (x[i] - xo);
  }
  egim = Sxy / Sxx;
  kesim = yo - egim * xo;
}

void olc() {
  for (int k = 0; k < M; k++) {
    for (int j = 0; j < M; j++) pinMode(pinler[j], INPUT);   // diğer yollar yüksek empedans
    pinMode(pinler[k], OUTPUT);
    digitalWrite(pinler[k], HIGH);
    delay(20);
    float va = analogRead(A0) * 5.0 / 1023.0;   // LED anodu
    float vk = analogRead(A1) * 5.0 / 1023.0;   // LED katodu = I·Rs
    X[k] = log(vk / Rs);
    Y[k] = va - vk;
    Serial.print("R = ");
    Serial.print(R[k], 0);
    Serial.print(" ohm: I = ");
    Serial.print(vk / Rs * 1000.0, 3);
    Serial.print(" mA, V = ");
    Serial.println(Y[k], 3);
  }
  pinMode(pinler[M - 1], INPUT);
}

void setup() {
  Serial.begin(9600);
  olc();
  ekk(X, Y, M);
  Serial.print("Uydurma: n = ");
  Serial.print(egim / VT, 3);
  Serial.print(", Is = ");
  Serial.print(exp(-kesim / egim) * 1e18, 3);
  Serial.print(" aA, VF(20 mA) = ");
  Serial.print(egim * log(0.02) + kesim, 3);
  Serial.println(" V");
}

void loop() {
}
`;

function ledFitLab() {
  const { c, add, W } = table('uno', FIT_CODE, { x: -10, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const led = add('led', { color: FIT.color }, { x: 12, z: -3 }, 1);
  const rs = add('resistor', { resistance: FIT.Rs, kind: 'metal', tolerance: 1 }, { x: 12, z: 4 }, 1);
  rs.label = 'R_s (1 kΩ)';
  led.label = 'LED';
  FIT.R.forEach((R, i) => {
    const r = add('resistor', { resistance: R, kind: 'metal', tolerance: 1 }, { x: 0 + 3 * (i % 3), z: -8 + 8 * Math.floor(i / 3) + (i % 3) * 3 }, 1);
    r.label = `R${i + 1}`;
    W(b, String(FIT.pins[i]), r, 0, ['orange', 'yellow', 'green', 'blue', 'purple', 'white'][i]);
    W(r, 1, led, 'Anot', 'red');
  });
  W(led, 'Katot', rs, 0, 'yellow');
  W(rs, 1, b, 'GND', 'black');
  W(led, 'Anot', b, 'A0', 'red');
  W(led, 'Katot', b, 'A1', 'green');
  return c;
}

// ======================================================================================
// 6. Zamanlayıcı (l31-zamanlayici): tek zaman tabanında üç görev — kaymasız çok frekanslı üreteç
/** Her görev kendi "karşılaştırma eşleşmesi" anını tutar: sonraki += yarım periyot. */
export const SCH = { f: [500, 200, 50], pins: [8, 9, 10], fcpu: 16e6 };
SCH.half = SCH.f.map((f) => 1e6 / (2 * f)); // µs
/** Gerçek Timer1 karşılığı: CTC, N = 8 → OCR1A = f_clk/(2·N·f) − 1 */
SCH.ocr = SCH.f.map((f) => SCH.fcpu / (2 * 8 * f) - 1);
/** delay ile yazılsaydı: yarım periyot + döngüdeki deyimler (≈ 3 deyim × 4 µs) */
SCH.naive = 2 * SCH.half[0] + 2 * 3 * 4;

export const SCH_CODE = `// Tek zaman tabanı, üç görev: D8 = ${SCH.f[0]} Hz, D9 = ${SCH.f[1]} Hz, D10 = ${SCH.f[2]} Hz kare dalga
// Her görev donanım zamanlayıcısının "karşılaştırma eşleşmesi" gibi çalışır: planlanan ana yarım periyot EKLENİR,
// böylece döngünün kendi süresi birikmez (yalnız birkaç µs seğirme kalır).
const int N = 3;
int pin[3] = {${SCH.pins.join(', ')}};
unsigned long yarim[3] = {${SCH.half.join(', ')}};   // µs
unsigned long sonraki[3];
int seviye[3] = {0, 0, 0};
unsigned long kenar = 0;                   // D10'un yükselen kenar sayısı
unsigned long t0 = 0;

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < N; i++) {
    pinMode(pin[i], OUTPUT);
  }
  t0 = micros();
  for (int i = 0; i < N; i++) sonraki[i] = t0 + yarim[i];
}

void loop() {
  unsigned long simdi = micros();
  for (int i = 0; i < N; i++) {
    if ((long)(simdi - sonraki[i]) >= 0) {
      sonraki[i] += yarim[i];              // kaymasız: planlanan ana ekle
      seviye[i] = !seviye[i];
      digitalWrite(pin[i], seviye[i]);
      if (i == 2 && seviye[i]) {
        kenar++;
        if (kenar == 1) {
          t0 = simdi;
        } else if ((kenar - 1) % 50 == 0) {  // D10'un 50 periyodu = 1 s
          Serial.print("50 periyot (us): ");
          Serial.println(simdi - t0);
          t0 = simdi;
        }
      }
    }
  }
}
`;

function schedLab() {
  const { c, add, W } = table('uno', SCH_CODE, { x: -8, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const la = add('logic8', { timeDiv: 0.001 }, { x: 8, z: -6 });
  la.label = 'Analizör';
  const cols = ['yellow', 'green', 'blue'];
  SCH.pins.forEach((p, i) => W(b, String(p), la, `D${i}`, cols[i]));
  W(b, 'GND', la, 'GND', 'black');
  const leds = SCH.pins.map((p, i) => {
    const r = add('resistor', { resistance: 330 }, { x: 4 + 4 * i, z: 3 }, 1);
    const led = add('led', { color: ['red', 'yellow', 'green'][i] }, { x: 4 + 4 * i, z: 8 }, 1);
    r.label = `R${i + 1}`;
    led.label = `${SCH.f[i]} Hz`;
    W(b, String(p), r, 0, cols[i]);
    W(r, 1, led, 'Anot', cols[i]);
    W(led, 'Katot', b, 'GND', 'black');
    return led;
  });
  void leds;
  return c;
}

// ======================================================================================
// 7. UART (l31-uart): iki Arduino arasında yazılımsal UART, 8E1, eşlik denetimli alıcı
export const UART = { baud: 1200, msg: 'MERHABA', stmt: 4, perBit: 3 };
UART.Tbit = 1e6 / UART.baud; // µs
/** Verici beklemesi: bit süresinden döngünün kendi deyim süresi düşülür (≈ 3 deyim × 4 µs) */
UART.wait = Math.round(UART.Tbit - UART.perBit * UART.stmt);
UART.frame = 11; // başlangıç + 8 veri + eşlik + bitiş
UART.Tframe = (UART.frame * UART.Tbit) / 1000; // ms
UART.parity = (ch) => [...Array(8)].reduce((p, _, i) => p ^ ((ch.charCodeAt(0) >> i) & 1), 0);
UART.cps = UART.baud / UART.frame; // en çok karakter/s
UART.UBRR = Math.round(16e6 / (16 * UART.baud) - 1);
UART.err = ((16e6 / (16 * (UART.UBRR + 1)) - UART.baud) / UART.baud) * 100; // %

export const UART_TX = `// VERİCİ: yazılımsal UART, ${UART.baud} baud, 8E1 (8 veri, çift eşlik, 1 bitiş), D8 → alıcının D2'si
const int TX = 8;
const unsigned int BIT_US = ${UART.wait};   // ${fmt(UART.Tbit, 1)} µs − döngüdeki 3 deyim (12 µs)
const char *mesaj = "${UART.msg}";

void gonder(byte veri) {
  byte eslik = 0;                        // çift eşlik: 1'lerin toplamı çift olsun
  for (int i = 0; i < 8; i++) eslik ^= (veri >> i) & 1;
  digitalWrite(TX, LOW);                 // başlangıç biti
  delayMicroseconds(BIT_US);
  for (int i = 0; i < 8; i++) {          // LSB önce
    digitalWrite(TX, (veri >> i) & 1);
    delayMicroseconds(BIT_US);
  }
  digitalWrite(TX, eslik);
  delayMicroseconds(BIT_US);
  digitalWrite(TX, HIGH);                // bitiş biti (hat boşta 1)
  delayMicroseconds(BIT_US);
}

void setup() {
  pinMode(TX, OUTPUT);
  digitalWrite(TX, HIGH);
  delay(50);
}

void loop() {
  for (int k = 0; k < ${UART.msg.length}; k++) {
    gonder(mesaj[k]);
    delay(2);                            // karakterler arası boşluk
  }
  gonder('\\n');
  delay(100);
}
`;

export const UART_RX = `// ALICI: D2'deki düşen kenar başlangıç bitidir; her bit ORTASINDA örneklenir (1,5·T, 2,5·T, …)
const int RX = 2;
const unsigned long T = ${Math.round(UART.Tbit)};       // bit süresi (µs)
int hata = 0;
int sayi = 0;

void setup() {
  Serial.begin(9600);
  pinMode(RX, INPUT);
  delay(20);
  while (digitalRead(RX) == LOW) { }     // hat boşta (1) olana dek bekle
}

void loop() {
  while (digitalRead(RX) == HIGH) { }    // başlangıç bitini bekle
  unsigned long t0 = micros();
  byte veri = 0;
  byte eslik = 0;
  for (int i = 0; i < 8; i++) {
    while (micros() - t0 < T + T / 2 + i * T) { }
    int b = digitalRead(RX);
    veri |= b << i;
    eslik ^= b;
  }
  while (micros() - t0 < T + T / 2 + 8 * T) { }
  int p = digitalRead(RX);               // eşlik biti
  while (micros() - t0 < T + T / 2 + 9 * T) { }
  int dur = digitalRead(RX);             // bitiş biti 1 olmalı
  if (p != eslik || dur != 1) {
    hata++;
    Serial.print("[HATA]");
  } else if (veri == '\\n') {
    Serial.print("  (");
    Serial.print(sayi);
    Serial.print(" karakter, eslik hatasi: ");
    Serial.print(hata);
    Serial.println(")");
    sayi = 0;
  } else {
    Serial.write(veri);
    sayi++;
  }
}
`;

function uartLab() {
  const { c, add, W } = table('uno', UART_TX, { x: -10, z: -1 });
  const tx = c.components[0];
  tx.label = 'Verici';
  const rx = add('uno', { code: UART_RX }, { x: 8, z: -1 });
  rx.label = 'Alıcı';
  const la = add('logic8', { timeDiv: 0.001 }, { x: -1, z: 7 });
  la.label = 'Analizör';
  W(tx, '8', rx, '2', 'yellow');
  W(tx, 'GND', rx, 'GND', 'black');
  W(la, 'D0', tx, '8', 'yellow');
  W(la, 'GND', tx, 'GND', 'black');
  return c;
}

// ======================================================================================
// 8. AM (l32-am): CD4066 anahtarlı (chopper) AM modülatör, LC tank süzgeci, zarf dedektörü ve Arduino m ölçer
/** Mesaj m(t) = Vo + Am·sin(2π·fm·t) kare taşıyıcıyla anahtarlanır; tank taşıyıcının temel bileşenini süzer. */
export const AMC = { fc: 2000, fm: 25, Vo: 2.5, Am: 1, RL: 1000, Rf: 4700, L: 0.1, rL: 10, Rd: 100000, Cd: 0.1e-6, Ron: 470 };
AMC.m = AMC.Am / AMC.Vo;
AMC.C = 1 / ((2 * Math.PI * AMC.fc) ** 2 * AMC.L); // tank kondansatörü
AMC.Ct = 0.068e-6; // en yakın E6 değeri
AMC.f0 = 1 / (2 * Math.PI * Math.sqrt(AMC.L * AMC.Ct));
AMC.Rp = AMC.L / (AMC.Ct * AMC.rL); // tankın rezonanstaki paralel direnci
AMC.Q = par(AMC.Rp, AMC.Rf) / (2 * Math.PI * AMC.f0 * AMC.L);
AMC.BW = AMC.f0 / AMC.Q;
AMC.tau = AMC.Rd * AMC.Cd;
/** Zarfı izleme koşulu: τ ≤ √(1 − m²)/(ω_m·m); dalgalanma koşulu: τ ≫ 1/f_c */
AMC.tauMax = Math.sqrt(1 - AMC.m ** 2) / (2 * Math.PI * AMC.fm * AMC.m);
AMC.ripple = 1 - Math.exp(-1 / (AMC.fc * AMC.tau));
/** Kare dalganın (0/1) temel bileşen genliği 2/π: yan bant genliği = (2/π)·Am/2 */
AMC.k1 = 2 / Math.PI;

export const AMC_CODE = `// AM alıcısının son katı: zarf dedektörü çıkışı A0'da. Her 40 ms'lik pencerede (bir mesaj periyodu)
// zarfın tepe ve çukurundan modülasyon indeksi:  m = (Emax − Emin) / (Emax + Emin)
void setup() {
  Serial.begin(9600);
}

void loop() {
  int enb = 0;
  int enk = 1023;
  unsigned long t0 = micros();
  while (micros() - t0 < 40000) {        // 40 ms = 1 / ${AMC.fm} Hz
    int v = analogRead(A0);
    if (v > enb) enb = v;
    if (v < enk) enk = v;
  }
  float emax = enb * 5.0 / 1023.0;
  float emin = enk * 5.0 / 1023.0;
  Serial.print("Emax = ");
  Serial.print(emax, 3);
  Serial.print(" V, Emin = ");
  Serial.print(emin, 3);
  Serial.print(" V, m = ");
  Serial.println((emax - emin) / (emax + emin), 3);
  delay(200);
}
`;

function amChopper() {
  const { c, add, W } = table('uno', AMC_CODE, { x: 11, z: 3 });
  const b = c.components[0];
  b.label = 'Uno (m ölçer)';
  const gm = add('funcgen', { waveform: 'sine', freq: AMC.fm, amplitude: AMC.Am, offset: AMC.Vo }, { x: -14, z: -6 }, 1);
  const gc = add('funcgen', { waveform: 'square', freq: AMC.fc, amplitude: 2.5, offset: 2.5, duty: 50 }, { x: -14, z: 4 }, 1);
  const u = add('cd4066', {}, { x: -8, z: -1 });
  const rl = add('resistor', { resistance: AMC.RL }, { x: -4, z: 6 }, 1);
  const rf = add('resistor', { resistance: AMC.Rf }, { x: -3, z: -7 });
  const l = add('inductor', { inductance: AMC.L * 1000, resistance: AMC.rL }, { x: 1, z: -1 }, 1);
  const ct = add('capacitor', { capacitance: AMC.Ct * 1e6, kind: 'film' }, { x: 4, z: -1 }, 1);
  const d = add('schottky', {}, { x: 7, z: -7 });
  const rd = add('resistor', { resistance: AMC.Rd }, { x: 10, z: -3 }, 1);
  const cd = add('capacitor', { capacitance: AMC.Cd * 1e6, kind: 'film' }, { x: 14, z: -3 }, 1);
  const sc = add('scope', { timeDiv: 0.01, vDiv1: 1, vDiv2: 1 }, { x: 1, z: 7 });
  gm.label = 'Mesaj (25 Hz)';
  gc.label = 'Taşıyıcı (2 kHz kare)';
  u.label = 'U1 (CD4066)';
  rl.label = 'R_L';
  rf.label = 'R_f';
  l.label = 'L (100 mH)';
  ct.label = 'C_t';
  d.label = 'D (1N5819)';
  rd.label = 'R_d';
  cd.label = 'C_d';
  sc.label = 'Tank / Zarf';
  const G = [b, 'GND'];
  W(u, 'VDD', b, '5V', 'red');
  W(u, 'VSS', ...G, 'black');
  for (const k of ['CTRL B', 'CTRL C', 'CTRL D']) W(u, k, ...G, 'black');
  W(gm, 'GND', ...G, 'black');
  W(gc, 'GND', ...G, 'black');
  W(gm, 'Çıkış', u, 'A1', 'green');
  W(gc, 'Çıkış', u, 'CTRL A', 'orange');
  W(u, 'A2', rl, 0, 'yellow');
  W(rl, 1, ...G, 'black');
  W(u, 'A2', rf, 0, 'yellow');
  W(rf, 1, l, 0, 'blue');
  W(rf, 1, ct, 0, 'blue');
  W(l, 1, ...G, 'black');
  W(ct, 1, ...G, 'black');
  W(rf, 1, d, 'Anot', 'blue');
  W(d, 'Katot', rd, 0, 'purple');
  W(d, 'Katot', cd, 0, 'purple');
  W(rd, 1, ...G, 'black');
  W(cd, 1, ...G, 'black');
  W(d, 'Katot', b, 'A0', 'purple');
  W(sc, 'CH1', rf, 1, 'blue');
  W(sc, 'CH2', d, 'Katot', 'purple');
  W(sc, 'GND', ...G, 'black');
  return c;
}

// ======================================================================================
// 9. Kanal seçimi (l32-kanal): paralel LC tanklı iki kanallı alıcı ve Arduino sinyal seviyesi (S-metre)
/** İki istasyon seri: A = 1 kHz, B = 2 kHz. R → tank (L ∥ C_A ya da C_B) → zarf dedektörü → A0 */
export const CH = { fA: 1000, fB: 2000, amp: 2, R: 10000, L: 0.1, rL: 10, CA: 0.253e-6, CB: 0.0628e-6, Rd: 100000, Cd: 0.1e-6 };
const cxz = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  abs: (a) => Math.hypot(a[0], a[1]),
  inv: (a) => cxz.div([1, 0], a),
};
/** Tank empedansı: (r_L + jωL) ∥ 1/(jωC) ∥ R_d/2 (dedektörün yaklaşık AC yükü) */
CH.Zt = (f, C) => {
  const w = 2 * Math.PI * f;
  const y = cxz.add(cxz.add(cxz.inv([CH.rL, w * CH.L]), [0, w * C]), [2 / CH.Rd, 0]);
  return cxz.inv(y);
};
/** Tank çıkışı / istasyon genliği (jeneratörlerin 2 × 50 Ω'u R'ye eklenir) */
CH.H = (f, C) => {
  const Z = CH.Zt(f, C);
  return cxz.abs(Z) / cxz.abs(cxz.add(Z, [CH.R + 2 * GEN_R, 0]));
};
CH.f0 = (C) => 1 / (2 * Math.PI * Math.sqrt(CH.L * C));
CH.Q = (C) => {
  const w = 2 * Math.PI * CH.f0(C);
  const Rp = CH.L / (C * CH.rL);
  return par(par(Rp, CH.Rd / 2), CH.R + 2 * GEN_R) / (w * CH.L);
};
CH.sel = {
  A: { want: CH.amp * CH.H(CH.fA, CH.CA), leak: CH.amp * CH.H(CH.fB, CH.CA), f0: CH.f0(CH.CA), Q: CH.Q(CH.CA) },
  B: { want: CH.amp * CH.H(CH.fB, CH.CB), leak: CH.amp * CH.H(CH.fA, CH.CB), f0: CH.f0(CH.CB), Q: CH.Q(CH.CB) },
};
for (const s of Object.values(CH.sel)) {
  s.rej = 20 * Math.log10(s.want / s.leak);
  s.BW = s.f0 / s.Q;
}

export const CH_CODE = `// S-metre: zarf dedektörü çıkışı (A0) 100 ms boyunca ortalanır; seviye V ve 1 V'a göre dB olarak yazılır.
void setup() {
  Serial.begin(9600);
}

void loop() {
  long top = 0;
  for (int i = 0; i < 50; i++) {
    top += analogRead(A0);
    delay(2);
  }
  float v = top / 50.0 * 5.0 / 1023.0;
  Serial.print("Seviye: ");
  Serial.print(v, 3);
  Serial.print(" V (");
  Serial.print(20.0 * log10(v / 1.0), 1);
  Serial.println(" dBV)");
}
`;

function channelLab() {
  const { c, add, W } = table('uno', CH_CODE, { x: 11, z: 3 });
  const b = c.components[0];
  b.label = 'Uno (S-metre)';
  const ga = add('funcgen', { waveform: 'sine', freq: CH.fA, amplitude: CH.amp }, { x: -14, z: -5 }, 1);
  const gb = add('funcgen', { waveform: 'sine', freq: CH.fB, amplitude: CH.amp }, { x: -14, z: 4 }, 1);
  const r = add('resistor', { resistance: CH.R }, { x: -8, z: -8 });
  const l = add('inductor', { inductance: CH.L * 1000, resistance: CH.rL }, { x: -4, z: -2 }, 1);
  const sw = add('spdt', { toB: false }, { x: 0, z: 2 }, 1);
  const ca = add('capacitor', { capacitance: CH.CA * 1e6, kind: 'film' }, { x: -3, z: 7 }, 1);
  const cb = add('capacitor', { capacitance: CH.CB * 1e6, kind: 'film' }, { x: 3, z: 7 }, 1);
  const d = add('schottky', {}, { x: 4, z: -8 });
  const rd = add('resistor', { resistance: CH.Rd }, { x: 6, z: -3 }, 1);
  const cd = add('capacitor', { capacitance: CH.Cd * 1e6, kind: 'film' }, { x: 9, z: -3 }, 1);
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 1 }, { x: -8, z: 8 });
  ga.label = 'İstasyon A (1 kHz)';
  gb.label = 'İstasyon B (2 kHz)';
  r.label = 'R (10 kΩ)';
  l.label = 'L (100 mH)';
  sw.label = 'Kanal (A/B)';
  ca.label = 'C_A';
  cb.label = 'C_B';
  d.label = 'D (1N5819)';
  rd.label = 'R_d';
  cd.label = 'C_d';
  const G = [b, 'GND'];
  W(ga, 'GND', gb, 'Çıkış', 'orange');
  W(gb, 'GND', ...G, 'black');
  W(ga, 'Çıkış', r, 0, 'red');
  W(r, 1, l, 0, 'blue');
  W(l, 1, ...G, 'black');
  W(r, 1, sw, 'COM', 'blue');
  W(sw, 'A', ca, 0, 'blue');
  W(sw, 'B', cb, 0, 'blue');
  W(ca, 1, ...G, 'black');
  W(cb, 1, ...G, 'black');
  W(r, 1, d, 'Anot', 'blue');
  W(d, 'Katot', rd, 0, 'purple');
  W(d, 'Katot', cd, 0, 'purple');
  W(rd, 1, ...G, 'black');
  W(cd, 1, ...G, 'black');
  W(d, 'Katot', b, 'A0', 'purple');
  W(sc, 'CH1', ga, 'Çıkış', 'yellow');
  W(sc, 'CH2', r, 1, 'blue');
  W(sc, 'GND', ...G, 'black');
  return c;
}

// ======================================================================================
// 10. PWM (l32-pwm): karşılaştırıcılı PWM modülatör, Arduino'da kesmeyle sayısal ve RC ile analog demodülasyon
/** Üçgen taşıyıcı TRI_LO … TRI_LO + TRI_PP; D = (V_m − TRI_LO)/TRI_PP; demodülasyon V_m = TRI_LO + TRI_PP·D */
export const PWMT = { f: 500, lo: 0.5, pp: 4, Vm: [1.2, 2.2, 3.2], R: 10000, C: 1e-6, fm: 0.5, Am: 1.5, Vo: 2.5 };
PWMT.D = (v) => (v - PWMT.lo) / PWMT.pp;
PWMT.tau = PWMT.R * PWMT.C;
PWMT.ripple = (D) => (5 * D * (1 - D)) / (PWMT.f * PWMT.tau); // tepe-tepe (τ ≫ T yaklaşımı)
PWMT.step = 1 / (40 * PWMT.f); // simülatörün zaman adımı (periyodun 1/40'ı)
PWMT.res = (PWMT.step * PWMT.f * PWMT.pp) / 2; // ± yarım adımlık gerilim çözünürlüğü

export const PWMT_CODE = `// PWM demodülasyonu: D2'deki her kenar CHANGE kesmesinde zaman damgası alır.
// D = t_yüksek / T (50 periyot ortalaması) → V_m = ${fmt(PWMT.lo, 1)} + ${PWMT.pp}·D.  A0: RC süzgeç çıkışı = 5·D (analog yol)
volatile unsigned long tYuk = 0;        // son yükselen kenar (µs)
volatile unsigned long toplamH = 0;     // yüksek sürelerin toplamı
volatile unsigned long toplamT = 0;     // periyotların toplamı
volatile int n = 0;

void kenar() {
  unsigned long t = micros();
  if (digitalRead(2) == HIGH) {
    if (tYuk != 0 && n < 50) {
      toplamT += t - tYuk;
      n++;
    }
    tYuk = t;
  } else if (tYuk != 0 && n < 50) {
    toplamH += t - tYuk;
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), kenar, CHANGE);
}

void loop() {
  if (n >= 50) {
    noInterrupts();
    float D = (float)toplamH / toplamT;
    float T = toplamT / 50.0;
    toplamH = 0;
    toplamT = 0;
    n = 0;
    tYuk = 0;
    interrupts();
    float va = 0.0;                     // RC çıkışını bir taşıyıcı periyodu boyunca ortala
    for (int i = 0; i < 40; i++) {
      va += analogRead(A0) * 5.0 / 1023.0 / 40.0;
      delayMicroseconds(40);
    }
    Serial.print("T = ");
    Serial.print(T, 0);
    Serial.print(" us, D = ");
    Serial.print(D, 3);
    Serial.print(", Vm (sayisal) = ");
    Serial.print(${fmt(PWMT.lo, 1).replace(',', '.')} + ${PWMT.pp}.0 * D, 3);
    Serial.print(" V, Vm (RC) = ");
    Serial.print(${fmt(PWMT.lo, 1).replace(',', '.')} + ${PWMT.pp}.0 * va / 5.0, 3);
    Serial.println(" V");
  }
}
`;

function pwmLink() {
  const { c, add, W } = table('uno', PWMT_CODE, { x: 10, z: 2 });
  const b = c.components[0];
  b.label = 'Uno (demodülatör)';
  const tri = add('funcgen', { waveform: 'triangle', freq: PWMT.f, amplitude: PWMT.pp / 2, offset: PWMT.lo + PWMT.pp / 2 }, { x: -14, z: -5 }, 1);
  const msg = add('funcgen', { waveform: 'sine', freq: PWMT.fm, amplitude: PWMT.Am, offset: PWMT.Vo }, { x: -14, z: 4 }, 1);
  const u = add('mcp6002', {}, { x: -6, z: 0 });
  const r = add('resistor', { resistance: PWMT.R }, { x: 0, z: -7 });
  const cf = add('capacitor', { capacitance: PWMT.C * 1e6, kind: 'film' }, { x: 3, z: -2 }, 1);
  const sc = add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 2 }, { x: -2, z: 7 });
  tri.label = 'Taşıyıcı (üçgen 500 Hz)';
  msg.label = 'Mesaj';
  u.label = 'U1 (MCP6002)';
  r.label = 'R';
  cf.label = 'C';
  sc.label = 'PWM / Mesaj';
  const G = [b, 'GND'];
  W(u, 'VCC', b, '5V', 'red');
  W(u, 'GND', ...G, 'black');
  W(tri, 'GND', ...G, 'black');
  W(msg, 'GND', ...G, 'black');
  W(tri, 'Çıkış', u, 'IN1−', 'orange');
  W(msg, 'Çıkış', u, 'IN1+', 'green');
  W(u, 'IN2+', ...G, 'black');
  W(u, 'IN2−', u, 'OUT2', 'white');
  W(u, 'OUT1', b, '2', 'yellow');
  W(u, 'OUT1', r, 0, 'yellow');
  W(r, 1, cf, 0, 'blue');
  W(cf, 1, ...G, 'black');
  W(r, 1, b, 'A0', 'blue');
  W(sc, 'CH1', u, 'OUT1', 'yellow');
  W(sc, 'CH2', msg, 'Çıkış', 'green');
  W(sc, 'GND', ...G, 'black');
  return c;
}

// ======================================================================================
// 11. FSK (l32-fsk): Bell 202 tonlarıyla FSK verici (CD4066 + CD4069) ve Arduino'da periyot ölçen demodülatör
/** Mark (1) = 1200 Hz, space (0) = 2200 Hz; veri 25 Hz kare = 50 bit/s 1010… */
export const FSK = { fM: 1200, fS: 2200, fd: 25, Rpd: 10000, Ron: 470 };
FSK.bit = 1 / (2 * FSK.fd); // s
FSK.rate = 2 * FSK.fd; // bit/s
FSK.TM = 1e6 / FSK.fM; // µs
FSK.TS = 1e6 / FSK.fS;
/** Karar eşiği: iki periyodun ortası (µs) */
FSK.th = Math.round((FSK.TM + FSK.TS) / 2);
/** Sapma ve Carson bant genişliği (kare veri → ilk harmonik f_d) */
FSK.dev = (FSK.fS - FSK.fM) / 2;
FSK.carson = 2 * (FSK.dev + FSK.rate / 2);
FSK.h = (FSK.fS - FSK.fM) / FSK.rate; // modülasyon indeksi
FSK.cycM = FSK.fM * FSK.bit;
FSK.cycS = FSK.fS * FSK.bit;
FSK.Vhi = (5 * FSK.Rpd) / (FSK.Rpd + FSK.Ron + GEN_R); // anahtar çıkışının yüksek seviyesi

export const FSK_CODE = `// FSK demodülatörü (sıfır geçiş / periyot ölçümü): D2'deki her yükselen kenarda son periyot ölçülür.
// T > ${FSK.th} µs → mark (1, ${FSK.fM} Hz);  T < ${FSK.th} µs → space (0, ${FSK.fS} Hz). Çözülen bit D7'ye yazılır.
const unsigned long ESIK = ${FSK.th};   // µs: (${fmt(FSK.TM, 0)} + ${fmt(FSK.TS, 0)}) / 2
volatile unsigned long onceki = 0;
volatile int bit = 0;
volatile unsigned long gecis = 0;       // çözülen bitteki değişim sayısı
volatile unsigned long nMark = 0;
volatile unsigned long nSpace = 0;
unsigned long t0 = 0;

void kenar() {
  unsigned long t = micros();
  unsigned long T = t - onceki;
  onceki = t;
  int b = bit;
  if (T > ESIK) {
    b = 1;
    nMark++;
  } else {
    b = 0;
    nSpace++;
  }
  if (b != bit) {
    bit = b;
    gecis++;
    digitalWrite(7, bit);
  }
}

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  attachInterrupt(digitalPinToInterrupt(2), kenar, RISING);
}

void loop() {
  if (millis() - t0 >= 1000) {
    t0 += 1000;
    noInterrupts();
    unsigned long g = gecis;
    unsigned long m = nMark;
    unsigned long s = nSpace;
    gecis = 0;
    nMark = 0;
    nSpace = 0;
    interrupts();
    Serial.print("Gecis/s: ");
    Serial.print(g);
    Serial.print("  mark: ");
    Serial.print(m);
    Serial.print("  space: ");
    Serial.println(s);
  }
}
`;

function fskModem() {
  const { c, add, W } = table('uno', FSK_CODE, { x: 10, z: 2 });
  const b = c.components[0];
  b.label = 'Uno (demodülatör)';
  const gd = add('funcgen', { waveform: 'square', freq: FSK.fd, amplitude: 2.5, offset: 2.5, duty: 50 }, { x: -15, z: -6 }, 1);
  const gm = add('funcgen', { waveform: 'square', freq: FSK.fM, amplitude: 2.5, offset: 2.5, duty: 50 }, { x: -15, z: 1 }, 1);
  const gs = add('funcgen', { waveform: 'square', freq: FSK.fS, amplitude: 2.5, offset: 2.5, duty: 50 }, { x: -15, z: 8 }, 1);
  const inv = add('cd4069', {}, { x: -8, z: -6 });
  const u = add('cd4066', {}, { x: -6, z: 3 });
  const rpd = add('resistor', { resistance: FSK.Rpd }, { x: 0, z: 6 }, 1);
  const r = add('resistor', { resistance: 330 }, { x: 3, z: -7 }, 1);
  const led = add('led', { color: 'green' }, { x: 6, z: -7 }, 1);
  const sc = add('scope', { timeDiv: 0.02, vDiv1: 2, vDiv2: 2 }, { x: 1, z: -1 });
  gd.label = 'Veri (50 bit/s)';
  gm.label = 'Mark (1200 Hz)';
  gs.label = 'Space (2200 Hz)';
  inv.label = 'U1 (CD4069)';
  u.label = 'U2 (CD4066)';
  rpd.label = 'R_pd';
  r.label = 'R_LED';
  led.label = 'Çözülen bit';
  sc.label = 'Veri / Çıkış';
  const G = [b, 'GND'];
  for (const g of [gd, gm, gs]) W(g, 'GND', ...G, 'black');
  W(inv, 'VDD', b, '5V', 'red');
  W(inv, 'VSS', ...G, 'black');
  W(u, 'VDD', b, '5V', 'red');
  W(u, 'VSS', ...G, 'black');
  for (const k of ['2A', '3A', '4A', '5A', '6A']) W(inv, k, ...G, 'black');
  for (const k of ['CTRL C', 'CTRL D']) W(u, k, ...G, 'black');
  W(gd, 'Çıkış', u, 'CTRL A', 'yellow');
  W(gd, 'Çıkış', inv, '1A', 'yellow');
  W(inv, '1Y', u, 'CTRL B', 'purple');
  W(gm, 'Çıkış', u, 'A1', 'orange');
  W(gs, 'Çıkış', u, 'B1', 'green');
  W(u, 'A2', u, 'B2', 'blue');
  W(u, 'A2', rpd, 0, 'blue');
  W(rpd, 1, ...G, 'black');
  W(u, 'A2', b, '2', 'blue');
  W(b, '7', r, 0, 'green');
  W(r, 1, led, 'Anot', 'green');
  W(led, 'Katot', ...G, 'black');
  W(sc, 'CH1', gd, 'Çıkış', 'yellow');
  W(sc, 'CH2', b, '7', 'green');
  W(sc, 'GND', ...G, 'black');
  return c;
}

// ======================================================================================
// 12. Gürültü (l32-gurultu): direnç toplayıcılı gürültülü kanal, Arduino'da bit hata oranı (BER) ölçümü
/** D8 → R1 → düğüm ← R2 ← gürültü jeneratörü. Bitler 2 ms, bit ortasında A0 eşikle karşılaştırılır. */
export const BER = { R1: 10000, R2: 10000, fn: 309, A: [2, 3.3, 4], Tb: 2000, nBits: 500 };
{
  const g1 = 1 / (BER.R1 + R_PIN);
  const g2 = 1 / (BER.R2 + GEN_R);
  BER.kS = g1 / (g1 + g2); // pin → düğüm
  BER.kN = g2 / (g1 + g2); // jeneratör → düğüm
  BER.S = 5 * BER.kS; // düğümdeki "1" seviyesi
  BER.th = BER.S / 2; // karar eşiği
  BER.thAdc = Math.round((BER.th / 5) * 1023);
  /** Sinüs girişim, rastgele faz: BER = acos(r)/π, r = (S/2)/A_düğüm */
  BER.p = (A) => {
    const r = BER.th / (A * BER.kN);
    return r >= 1 ? 0 : Math.acos(r) / Math.PI;
  };
  BER.snr = (A) => 10 * Math.log10(BER.th ** 2 / ((A * BER.kN) ** 2 / 2)); // dB: (S/2)² / σ²
  BER.Amax = BER.th / BER.kN; // hatasız en büyük gürültü genliği
}

export const BER_CODE = `// Bit hata oranı ölçer: D8 sözde rastgele bitler (7 bitlik LFSR, x⁷ + x⁶ + 1) gönderir; kanal (R1–R2 toplayıcı)
// bunlara gürültü ekler. Her bitin ortasında A0 okunur ve eşikle karar verilir; gönderilenle karşılaştırılır.
const unsigned long TB = ${BER.Tb};      // bit süresi (µs)
const int ESIK = ${BER.thAdc};             // ADC eşiği ≈ ${fmt(BER.th, 2)} V (düğümdeki "1" seviyesinin yarısı)
const int NB = ${BER.nBits};               // blok uzunluğu (bit)
byte lfsr = 0x5A;

int sonrakiBit() {
  int b = ((lfsr >> 6) ^ (lfsr >> 5)) & 1;
  lfsr = ((lfsr << 1) | b) & 0x7F;
  return b;
}

void setup() {
  Serial.begin(9600);
  pinMode(8, OUTPUT);
}

void loop() {
  int hata = 0;
  int birler = 0;
  unsigned long t0 = micros();
  for (int k = 0; k < NB; k++) {
    int b = sonrakiBit();
    while (micros() - t0 < k * TB) { }
    digitalWrite(8, b);
    while (micros() - t0 < k * TB + TB / 2) { }
    int v = analogRead(A0);
    int karar = 0;
    if (v > ESIK) karar = 1;
    if (karar != b) hata++;
    birler += b;
  }
  Serial.print("Bit: ");
  Serial.print(NB);
  Serial.print("  Hata: ");
  Serial.print(hata);
  Serial.print("  BER: ");
  Serial.print((float)hata / NB, 3);
  Serial.print("  (1 orani: ");
  Serial.print((float)birler / NB, 2);
  Serial.println(")");
}
`;

function berLab() {
  const { c, add, W } = table('uno', BER_CODE, { x: 10, z: 2 });
  const b = c.components[0];
  b.label = 'Uno (BER ölçer)';
  const gn = add('funcgen', { waveform: 'sine', freq: BER.fn, amplitude: BER.A[1], offset: 0 }, { x: -14, z: 3 }, 1);
  const r1 = add('resistor', { resistance: BER.R1 }, { x: -2, z: -7 });
  const r2 = add('resistor', { resistance: BER.R2 }, { x: -8, z: -2 });
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, { x: -3, z: 7 });
  const vm = add('multimeter', { mode: 'vac' }, { x: -13, z: -7 });
  gn.label = 'Gürültü (309 Hz)';
  r1.label = 'R1 (sinyal)';
  r2.label = 'R2 (gürültü)';
  sc.label = 'Kanal / Veri';
  vm.label = 'Gürültü RMS';
  const G = [b, 'GND'];
  W(gn, 'GND', ...G, 'black');
  W(b, '8', r1, 0, 'yellow');
  W(gn, 'Çıkış', r2, 0, 'orange');
  W(r2, 1, r1, 1, 'blue');
  W(r1, 1, b, 'A0', 'blue');
  W(sc, 'CH1', r1, 1, 'blue');
  W(sc, 'CH2', b, '8', 'yellow');
  W(sc, 'GND', ...G, 'black');
  W(vm, 0, gn, 'Çıkış', 'orange');
  W(vm, 1, gn, 'GND', 'black');
  return c;
}

// ======================================================================================
// dışa aktarım

export const PROJECTS = [
  { group: GA, name: 'Newton–Raphson ile diyot–LED zincirinin akımı', build: kokLab },
  { group: GA, name: 'Gauss eleme ile dengesiz Wheatstone köprüsü', build: gaussLab },
  { group: GD, name: 'Sayısal integralle coulomb sayacı (yamuk ve Simpson)', build: coulombLab },
  { group: GA, name: 'RK4 ile iki katlı RC merdiveninin basamak cevabı', build: ladderLab },
  { group: GA, name: 'En küçük karelerle LED diyot modeli: n ve I_s', build: ledFitLab },
  { group: GD, name: 'Tek zaman tabanıyla üç frekanslı kaymasız üreteç', build: schedLab },
  { group: GD, name: 'İki Arduino arasında yazılımsal UART (8E1, 1200 baud)', build: uartLab },
  { group: GA, name: 'Anahtarlamalı AM modülatör (CD4066) ve zarf dedektörü', build: amChopper },
  { group: GA, name: 'LC tanklı iki kanallı alıcı ve S-metre', build: channelLab },
  { group: GD, name: 'PWM telemetri: karşılaştırıcıyla modülasyon, Arduino ile demodülasyon', build: pwmLink },
  { group: GD, name: 'Bell 202 tonlarıyla FSK modem (periyot ölçen demodülatör)', build: fskModem },
  { group: GD, name: 'Gürültülü kanalda bit hata oranı (BER) ölçümü', build: berLab },
];
