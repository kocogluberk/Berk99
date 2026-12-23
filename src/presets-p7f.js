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
  const am = add('multimeter', { mode: 'a' }, { x: 3, z: -7 });
  const r = add('resistor', { resistance: KOK.R }, { x: 7, z: -3 }, 1);
  const d = add('diode', { model: '1N4148' }, { x: 10, z: 2 }, 1);
  const led = add('led', { color: 'red' }, { x: 13, z: 6 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 3, z: 7 });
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
  const rg = add('resistor', { resistance: WB.Rg }, { x: 9, z: 7 }, 1);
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
  SCH.pins.forEach((p, i) => {
    const r = add('resistor', { resistance: 330 }, { x: 4 + 4 * i, z: 3 }, 1);
    const led = add('led', { color: ['red', 'yellow', 'green'][i] }, { x: 4 + 4 * i, z: 8 }, 1);
    r.label = `R${i + 1}`;
    led.label = `${SCH.f[i]} Hz`;
    W(b, String(p), r, 0, cols[i]);
    W(r, 1, led, 'Anot', cols[i]);
    W(led, 'Katot', b, 'GND', 'black');
  });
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
  const { c, add, W } = table('uno', UART_TX, { x: -10, z: -2 });
  const tx = c.components[0];
  tx.label = 'Verici';
  const rx = add('uno', { code: UART_RX }, { x: 8, z: -2 });
  rx.label = 'Alıcı';
  const la = add('logic8', { timeDiv: 0.001 }, { x: -1, z: 8 });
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
/** Yaklaşık kazanç: anahtar kapalıyken Thevenin m·R_L/(R_L + R_on + 50 Ω); kaynak direnci iki durumun ortalaması;
 *  tank (r_L + jωL) ∥ C_t ∥ R_d/2 (dedektör yükü), f = f_c'de R_f ile bölücü */
{
  const Ron = AMC.Ron + GEN_R;
  const von = AMC.RL / (AMC.RL + Ron);
  const Rs = (par(AMC.RL, Ron) + AMC.RL) / 2;
  const w = 2 * Math.PI * AMC.fc;
  const inv = (a) => {
    const d = a[0] ** 2 + a[1] ** 2;
    return [a[0] / d, -a[1] / d];
  };
  const yl = inv([AMC.rL, w * AMC.L]);
  const Z = inv([yl[0] + 2 / AMC.Rd, yl[1] + w * AMC.Ct]);
  AMC.gain = (von * Math.hypot(Z[0], Z[1])) / Math.hypot(Z[0] + AMC.Rf + Rs, Z[1]);
}
/** 1N5819 modelinde ≈ 0,1 mA şarj darbelerinde V_D (src/parts/semi.js: 0,35 V @ 100 mA, n = 1,4) */
AMC.VD = 0.35 + 1.4 * VT * Math.log(1e-4 / 0.1);
{
  const k = AMC.k1 * AMC.gain;
  const hi = k * (AMC.Vo + AMC.Am);
  const lo = k * (AMC.Vo - AMC.Am);
  AMC.mDet = (hi - lo) / (hi + lo - 2 * AMC.VD);
}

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
  const { c, add, W } = table('uno', AMC_CODE, { x: 10, z: 5 });
  const b = c.components[0];
  b.label = 'Uno (m ölçer)';
  const gm = add('funcgen', { waveform: 'sine', freq: AMC.fm, amplitude: AMC.Am, offset: AMC.Vo }, { x: -14, z: -6 }, 1);
  const gc = add('funcgen', { waveform: 'square', freq: AMC.fc, amplitude: 2.5, offset: 2.5, duty: 50 }, { x: -14, z: 4 }, 1);
  const u = add('cd4066', {}, { x: -8, z: -1 });
  const rl = add('resistor', { resistance: AMC.RL }, { x: -6, z: 3 }, 1);
  const rf = add('resistor', { resistance: AMC.Rf }, { x: -3, z: -7 });
  const l = add('inductor', { inductance: AMC.L * 1000, resistance: AMC.rL }, { x: 0, z: -2 }, 1);
  const ct = add('capacitor', { capacitance: AMC.Ct * 1e6, kind: 'film' }, { x: 3, z: -2 }, 1);
  const d = add('schottky', {}, { x: 7, z: -7 });
  const rd = add('resistor', { resistance: AMC.Rd }, { x: 10, z: -2 }, 1);
  const cd = add('capacitor', { capacitance: AMC.Cd * 1e6, kind: 'film' }, { x: 14, z: -2 }, 1);
  const sc = add('scope', { timeDiv: 0.01, vDiv1: 1, vDiv2: 1 }, { x: -3, z: 8 });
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
export const CH = { fA: 1000, fB: 2000, amp: 2, R: 10000, L: 0.1, rL: 10, CA: 0.253e-6, CB: 0.0628e-6, Rd: 1e6, Cd: 0.01e-6, Rsc: 1e6 };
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
/** Tank empedansı: (r_L + jωL) ∥ 1/(jωC) ∥ R_d/2 (dedektörün yaklaşık AC yükü) ∥ 1 MΩ (osiloskop girişi) */
CH.Zt = (f, C) => {
  const w = 2 * Math.PI * f;
  const y = cxz.add(cxz.add(cxz.inv([CH.rL, w * CH.L]), [0, w * C]), [2 / CH.Rd + 1 / CH.Rsc, 0]);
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
  return par(par(par(Rp, CH.Rd / 2), CH.Rsc), CH.R + 2 * GEN_R) / (w * CH.L);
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
  const { c, add, W } = table('uno', CH_CODE, { x: 12, z: 5 });
  const b = c.components[0];
  b.label = 'Uno (S-metre)';
  const ga = add('funcgen', { waveform: 'sine', freq: CH.fA, amplitude: CH.amp }, { x: -14, z: -5 }, 1);
  const gb = add('funcgen', { waveform: 'sine', freq: CH.fB, amplitude: CH.amp }, { x: -14, z: 4 }, 1);
  const r = add('resistor', { resistance: CH.R }, { x: -8, z: -8 });
  const l = add('inductor', { inductance: CH.L * 1000, resistance: CH.rL }, { x: -4, z: -2 }, 1);
  const sw = add('spdt', { toB: false }, { x: 0, z: 2 }, 1);
  const ca = add('capacitor', { capacitance: CH.CA * 1e6, kind: 'film' }, { x: -3, z: 7 }, 1);
  const cb = add('capacitor', { capacitance: CH.CB * 1e6, kind: 'film' }, { x: 3, z: 7 }, 1);
  const d = add('diode', { model: '1N4148' }, { x: 4, z: -8 });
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
  d.label = 'D (1N4148)';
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
  const { c, add, W } = table('uno', PWMT_CODE, { x: 10, z: 5 });
  const b = c.components[0];
  b.label = 'Uno (demodülatör)';
  const tri = add('funcgen', { waveform: 'triangle', freq: PWMT.f, amplitude: PWMT.pp / 2, offset: PWMT.lo + PWMT.pp / 2 }, { x: -14, z: -5 }, 1);
  const msg = add('funcgen', { waveform: 'sine', freq: PWMT.fm, amplitude: PWMT.Am, offset: PWMT.Vo }, { x: -14, z: 4 }, 1);
  const u = add('mcp6002', {}, { x: -6, z: 0 });
  const r = add('resistor', { resistance: PWMT.R }, { x: 0, z: -7 });
  const cf = add('capacitor', { capacitance: PWMT.C * 1e6, kind: 'film' }, { x: 3, z: -3 }, 1);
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
  const sc = add('scope', { timeDiv: 0.02, vDiv1: 2, vDiv2: 2 }, { x: -2, z: -3 });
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

// ======================================================================================
// laboratuvar föyleri

/** Simülasyonda ölçülen değerler (tests/presets-p7f.test.js bunları yeniden ölçüp doğrular). */
export const P7F_SIM = {
  kok: { I: 7.409, vd: 0.705, vled: 1.849, kN: 4, kB: 14 }, // mA, V, V
  wb: { va: 3.833, vb: 2.36, vc: 2.193, ig: 167.4, igBal: 0 }, // V, µA
  qc: { trap: 487.2, simp: 488.8, cv: 489.2 }, // µC
  lad: { v1: 3.299, v2: 2.268, eu: 2.356, rk: 2.278 }, // V
  fit: { n: 2.055, Is: 5.33, vf20: 1.905, i470: 2.151 }, // –, aA, V, mA
  sch: { T: [2001, 4998, 20000], jit: 32, s50: 999973 }, // µs
  uart: { bit: 833, text: 'MERHABA', err: 0 },
  amc: { emax: 1.164, emin: 0.49, m: 0.408, mDet: 0.478 }, // V
  ch: { aWant: 1.555, aLeak: 0.0818, bWant: 1.805, bLeak: 0.165 }, // V tepe
  pwm: { D: [0.174, 0.426, 0.676], vRC: [1.212, 2.199, 3.189] },
  fsk: { mark: 600, space: 1100, gecis: 50, agree: 96.7 },
  ber: { p: [0, 0.229, 0.27] },
};
const S = P7F_SIM;
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const mA = (i, d = 3) => `${fmt(i * 1000, d)} mA`;

const KOK_REPORT = {
  aim: 'Doğrusal olmayan bir devre denkleminin (iki diyotlu zincirin akımı) kökünü Arduino’da ikiye bölme ve Newton–Raphson yöntemleriyle bulmak; yakınsama hızlarını karşılaştırmak ve sonucu aynı devrede ölçülen akım ve gerilimlerle doğrulamak.',
  theory: [
    'Diyot denklemi I = I_s·(e^(V/nV_T) − 1) ters çevrilirse V = nV_T·ln(I/I_s + 1); zincir için KVL: f(I) = V_s − I·R − V_D(I) − V_LED(I) = 0',
    'İkiye bölme: f(a)·f(b) < 0 aralığı her adımda yarıya iner; ε doğruluk için ⌈log₂((b − a)/ε)⌉ adım gerekir (doğrusal yakınsama)',
    'Newton–Raphson: I_(k+1) = I_k − f(I_k)/f′(I_k), f′(I) = −R − nV_T1/(I + I_s1) − nV_T2/(I + I_s2); kökün yakınında hata her adımda karesine iner (karesel yakınsama)',
    'f(I) azalan ve içbükey olduğundan Newton küçük bir başlangıç akımından kökün sağına atlar, sonra tek yönlü yakınsar',
  ],
  design: [
    HDR,
    ['V_s ; R', `5 V (Uno 5V ucu) ; ${KOK.R} Ω`, 'Akım ≈ 7 mA: LED parlak ama sınırın (20 mA) altında'],
    ['1N4148: I_s ; nV_T', `${fmt(KOK.Is1 * 1e9, 2)} nA ; ${fmt(KOK.nVt1 * 1000, 1)} mV`, 'Modelden: 10 mA’de 0,72 V, n = 1,9'],
    ['Kırmızı LED: I_s ; nV_T', `${fmt(KOK.Is2 * 1e18, 2)} aA ; ${fmt(KOK.nVt2 * 1000, 1)} mV`, 'Modelden: 20 mA’de 1,9 V, n = 2'],
    ['Başlangıç / durdurma', '1 mA ; |ΔI| < 1 nA', 'İkiye bölmede aralık [0, V_s/R], 1 µA’e inene dek'],
    ['Beklenen adım sayısı', `ikiye bölme ${KOK.kB}, Newton ${KOK.kN}`, `log₂(${fmt((KOK.Vs / KOK.R) * 1e6, 0)} µA / 1 µA) ≈ ${fmt(Math.log2((KOK.Vs / KOK.R) * 1e6), 1)}`],
  ],
  procedure: [
    '1. Devreyi kur: 5V → ampermetre → R → 1N4148 → LED → GND; R’nin alt ucu A0’a, LED anodu A1’e.',
    '2. Programı çalıştır; seri monitörde ikiye bölme ve Newton sonuçlarını ve adım sayılarını not et.',
    '3. Ampermetreden I’yı, voltmetreden V_LED’i oku; “Olcum” satırındaki ADC değerleriyle karşılaştır.',
    '4. Newton’un her adımındaki I_k değerini yazdırıp |I_k − I*| hatasının karesel azaldığını tabloyla göster.',
    '5. R’yi 1 kΩ yapıp hem programdaki R sabitini hem devreyi değiştir; yeni kökü yeniden hesapla ve ölç.',
    '6. Newton’u 0 akımdan başlatmayı dene (f′ çok büyük, ilk adım çok küçük); başlangıç tahmininin önemini tartış.',
  ],
  expected: [
    EXP,
    ['I (Newton / ampermetre)', mA(KOK.I), `${fmt(S.kok.I, 3)} mA`],
    ['V_D (1N4148)', `${fmt(KOK.V1, 3)} V`, `${fmt(S.kok.vd, 3)} V`],
    ['V_LED', `${fmt(KOK.V2, 3)} V`, `${fmt(S.kok.vled, 3)} V`],
    ['Newton adım sayısı', `${KOK.kN}`, `${S.kok.kN}`],
    ['İkiye bölme adım sayısı', `${KOK.kB}`, `${S.kok.kB}`],
  ],
  questions: [
    'Newton’un yakınsama derecesini art arda üç hatadan (e_(k+1) ≈ C·e_k^p) hesapla; p ≈ 2 çıkıyor mu?',
    'Kiriş (secant) yöntemi türevi kullanmadan kaç adımda yakınsar? Programa ekleyip karşılaştır.',
    'Bilinmeyen olarak akım yerine LED gerilimini seçseydin f′ hangi terimlerden oluşurdu? Hangisi sayısal olarak daha iyi koşullanmıştır?',
    'Sıcaklık 50 °C’ye çıkınca I_s yaklaşık 10 kat artar; kök nasıl değişir, LED akımı artar mı azalır mı?',
    'SPICE gibi devre çözücüler her zaman adımında Newton–Raphson kullanır. Diyotta “gerilim sınırlama” (pnjlim) neden gerekir?',
  ],
};

const WB_REPORT = {
  aim: 'Seri dirençle beslenen dengesiz bir Wheatstone köprüsünün üç düğüm gerilimini düğüm analiziyle kurup Arduino’da kısmi pivotlamalı Gauss eleme ile çözmek; sonucu analog girişlerle ve köprü kolundaki ampermetreyle doğrulamak.',
  theory: [
    'Düğüm analizi: her bilinmeyen düğümde KCL, G·v = i; G simetrik ve köşegen baskın bir iletkenlik matrisidir',
    'Gauss eleme: ileri elemeyle üst üçgen matris, geri yerine koymayla çözüm; n bilinmeyen için ≈ 2n³/3 işlem',
    'Kısmi pivotlama: her sütunda mutlak değeri en büyük satır pivot yapılır; küçük pivota bölmeden doğan yuvarlama hatası önlenir',
    'Köprü dengesi R1/R2 = R3/R4 iken V_B = V_C ve köprü kolu akımı I_g = 0 olur (Wheatstone ölçme ilkesi)',
  ],
  design: [
    HDR,
    ['R_s ; R1 ; R2 ; R3 ; R4 ; R_g', '1k ; 2,2k ; 4,7k ; 3,3k ; 3,3k ; 1k', 'R2 bilerek dengesiz: R1/R2 ≠ R3/R4'],
    ['Birimler', 'kΩ, mS, mA → V', 'Matris elemanları 0,1…2 aralığında kalır (float için iyi ölçek)'],
    ['G (ilk satır)', `${fmt(WB.A[0][0], 3)} ; ${fmt(WB.A[0][1], 3)} ; ${fmt(WB.A[0][2], 3)} mS`, '1/R_s + 1/R1 + 1/R3 ; −1/R1 ; −1/R3'],
    ['Denge koşulu', `R2 = R1·R4/R3 = ${fmt(WB.R2bal / 1000, 1)} kΩ`, 'Bu değerde I_g = 0'],
    ['I_g', `${fmt(WB.Ig * 1e6, 1)} µA`, '(V_B − V_C)/R_g; ampermetre şöntü 0,1 Ω'],
  ],
  procedure: [
    '1. Köprüyü kur; A, B ve C düğümlerini A0, A1, A2’ye, köprü kolunu (B–R_g–C) ampermetre üzerinden bağla.',
    '2. G matrisini ve i vektörünü elle yazıp programdaki kur() fonksiyonuyla karşılaştır.',
    '3. Programı çalıştır; “Gauss” satırındaki V_A, V_B, V_C ve I_g’yi not et.',
    '4. “Olcum” satırındaki ADC değerleri ve ampermetre okumasıyla karşılaştır; farkı LSB cinsinden yaz.',
    '5. R2’yi 2,2 kΩ yap (programdaki R2 sabitini de değiştir): I_g’nin sıfıra indiğini ölç.',
    '6. Pivotlamayı kapat (p = k) ve A[0][0]’ı çok küçük yapan bir devre (ör. R_s = 1 MΩ) için sonuçları karşılaştır.',
  ],
  expected: [
    EXP,
    ['V_A', `${fmt(WB.v[0], 3)} V`, `${fmt(S.wb.va, 3)} V`],
    ['V_B', `${fmt(WB.v[1], 3)} V`, `${fmt(S.wb.vb, 3)} V`],
    ['V_C', `${fmt(WB.v[2], 3)} V`, `${fmt(S.wb.vc, 3)} V`],
    ['I_g (ampermetre)', `${fmt(WB.Ig * 1e6, 1)} µA`, `${fmt(S.wb.ig, 1)} µA`],
    ['I_g (R2 = 2,2 kΩ, denge)', '0 µA', `${fmt(S.wb.igBal, 1)} µA`],
  ],
  questions: [
    'Aynı sistemi Cramer kuralıyla çözmek için kaç determinant gerekir? n = 10 için işlem sayılarını Gauss ile karşılaştır.',
    'G matrisi neden simetriktir? Bu özellik Cholesky ayrışımıyla nasıl kullanılır?',
    'Köprü dengedeyken R4’teki %1’lik değişim I_g’yi kaç µA değiştirir (köprü duyarlılığı)?',
    'ADC’nin 1 LSB’lik hatası (4,9 mV) I_g ölçümünde kaç µA belirsizlik yaratır? Ampermetre neden daha doğrudur?',
    'Devreye bir akım kaynağı eklenseydi G·v = i denklemi nasıl değişirdi? Gerilim kaynağı için ne yapılır (değiştirilmiş düğüm analizi)?',
  ],
};

const QC_REPORT = {
  aim: 'Bir kondansatörü dolduran akımı Arduino ile örnekleyip yamuk ve Simpson kurallarıyla zamana göre integralini almak (coulomb sayacı); sayısal yükü Q = C·v_C ilişkisi ve kapalı çözümle karşılaştırmak.',
  theory: [
    'Yük akımın integralidir: Q(T) = ∫₀ᵀ i dt; kondansatörde Q = C·v_C, bu yüzden iki ölçüm birbirini doğrular',
    `RC dolumu: i(t) = (V/R′)·e^(−t/τ), τ = R′·C, R′ = R + 25 Ω (pin direnci); Q(T) = C·V·(1 − e^(−T/τ))`,
    'Yamuk kuralı: Q ≈ h·[i₀/2 + i₁ + … + i_(n−1) + i_n/2], hata ∝ h²; Simpson: (h/3)·[i₀ + 4i₁ + 2i₂ + … + i_n], hata ∝ h⁴ (n çift)',
    'Gerçek ölçümde ilk örnek basamak anında alınır: devre o anda henüz tepki vermediyse ilk yamuk yarım dilimi eksik kalır',
  ],
  design: [
    HDR,
    ['R ; C', '1 kΩ (%1) ; 100 µF', `τ = ${fmt(QC.tau * 1000, 1)} ms: 400 ms’de ≈ 4τ`],
    ['h ; n ; T', `${fmt(QC.h * 1000, 0)} ms ; ${QC.n} ; ${fmt(QC.T * 1000, 0)} ms`, 'τ’da ≈ 50 örnek; Simpson için n çift'],
    ['i(0)', mA(QC.i0, 2), 'V/(R + 25 Ω)'],
    ['Q(T) kapalı çözüm', `${fmt(QC.Q * 1e6, 1)} µC`, 'C·V·(1 − e^(−T/τ))'],
    ['Yamuk, h = 20 ms', `${fmt(QC.Qtrap20 * 1e6, 1)} µC`, `Hata %${fmt(((QC.Qtrap20 - QC.Q) / QC.Q) * 100, 2)}: h on katına çıkınca ≈ yüz kat`],
  ],
  procedure: [
    '1. D9 → R → C → GND devresini kur; R’nin iki ucunu A0 ve A1’e bağla.',
    '2. Programı çalıştır: her döngüde kondansatör 1 s boşaltılır, sonra 400 ms dolarken 2 ms’de bir akım örneklenir.',
    '3. Seri monitördeki yamuk ve Simpson sonuçlarını ve C·v_C değerini tabloya geçir; osiloskopta dolum eğrisini gözle.',
    '4. H’yi 20 000 µs ve N’yi 20 yapıp yöntem hatasının nasıl büyüdüğünü ölç.',
    '5. Örneklemeyi D9’u HIGH yapmadan önce başlatacak biçimde programı değiştir; ilk örneğin etkisini tartış.',
    '6. Q’dan C’yi geri hesapla (C = Q/v_C) ve etiket değeriyle karşılaştır: kapasite ölçer olarak kullan.',
  ],
  expected: [
    EXP,
    ['Q, yamuk (h = 2 ms)', `${fmt(QC.Qtrap * 1e6, 1)} µC`, `${fmt(S.qc.trap, 1)} µC`],
    ['Q, Simpson (h = 2 ms)', `${fmt(QC.Qsimp * 1e6, 1)} µC`, `${fmt(S.qc.simp, 1)} µC`],
    ['C·v_C(T)', `${fmt(QC.Q * 1e6, 1)} µC`, `${fmt(S.qc.cv, 1)} µC`],
  ],
  questions: [
    'Yamuk ve Simpson’un kuramsal i(t) ile farkı neden binde birin altında, ölçümle farkı neden daha büyük? Hata kaynaklarını sırala.',
    'ADC’nin 4,9 mV’luk LSB’si 1 kΩ’da kaç µA’lik akım çözünürlüğü verir? Akımın küçüldüğü kuyrukta bağıl hata nasıl değişir?',
    'Pil yakıt göstergeleri (coulomb counter) bu yöntemi kullanır. Uzun sürede ofset hatası neden birikir?',
    'Richardson ekstrapolasyonu: h ve 2h’lik yamuk sonuçlarından daha doğru bir değer nasıl elde edilir?',
    'Örnekler eşit aralıklı olmasaydı (ör. kesmeyle gecikmeli) hangi integral formülü kullanılmalıydı?',
  ],
};

const LAD_REPORT = {
  aim: 'İki katlı RC merdiveninin birleşik diferansiyel denklem sistemini Arduino’da Euler ve dördüncü dereceden Runge–Kutta (RK4) yöntemleriyle çözmek; sonuçları kapalı çözümle ve devrede ölçülen gerilimlerle karşılaştırmak, Euler’in kararlılık sınırını bulmak.',
  theory: [
    'Durum denklemleri: C1·v1′ = (V_s − v1)/R1 − (v1 − v2)/R2, C2·v2′ = (v1 − v2)/R2; x′ = A·x + b biçiminde ikinci derece sistem',
    `Özdeğerler s₁,₂ = ${fmt(LAD.s[0], 2)} ; ${fmt(LAD.s[1], 2)} 1/s: iki zaman sabiti τ₁ = ${fmt(LAD.tau[0] * 1000, 0)} ms (yavaş), τ₂ = ${fmt(LAD.tau[1] * 1000, 1)} ms (hızlı)`,
    'Euler: x_(k+1) = x_k + h·f(x_k), yerel hata h², toplam hata ∝ h; kararlılık |1 + h·s| < 1 → h < 2/|s_max|',
    'RK4: dört eğim (k1…k4) ağırlıklı ortalanır, toplam hata ∝ h⁴; aynı h ile Euler’den çok daha doğrudur',
    'Sistemde hızlı ve yavaş kipler birlikte varsa (katı/stiff sistem) adımı hızlı kip sınırlar',
  ],
  design: [
    HDR,
    ['R1 = R2 ; C1 = C2', '10 kΩ ; 10 µF', 'RC = 100 ms: Arduino delay() ile rahat ölçülür'],
    ['h ; t', `${fmt(LAD.h * 1000, 0)} ms ; ${fmt(LAD.t * 1000, 0)} ms`, '10 adım; hata gözle görülür'],
    ['Euler kararlılık sınırı', `h < ${fmt(LAD.hMax * 1000, 1)} ms`, '2/|s₂|'],
    ['Pin direnci', '25 Ω', `Kapalı çözümde R1’e eklendi (R1′ = ${fmt(LAD.R1p / 1000, 3)} kΩ)`],
    ['Boşaltma süresi', '2 s', `≈ ${fmt(2 / LAD.tau[0], 1)}τ₁: başlangıç koşulu v1 = v2 = 0`],
  ],
  procedure: [
    '1. D9 → R1 → C1 → R2 → C2 merdivenini kur; C1 düğümünü A0’a, C2 düğümünü A1’e bağla.',
    '2. Programı çalıştır; Euler ve RK4 sonuçlarını, ardından “Olcum” satırındaki v1(0,2 s) ve v2(0,2 s) değerlerini not et.',
    '3. h’yi 0,01 ve 0,005 s yap: Euler hatasının h ile, RK4 hatasının h⁴ ile küçüldüğünü tabloyla göster.',
    '4. h’yi 0,08 s yap (sınırın hemen üstü) ve tSon’u 1,6 s’ye çıkar: Euler çözümünün salınarak ıraksadığını gözle.',
    '5. Kapalı çözümü (özdeğerlerle) elle hesapla ve ölçümle karşılaştır.',
    '6. R2’yi 100 kΩ yap: τ’lar birbirinden uzaklaşır; katılığın adım seçimine etkisini tartış.',
  ],
  expected: [
    EXP,
    ['v1(0,2 s), ölçüm', `${fmt(LAD.ex[0], 3)} V`, `${fmt(S.lad.v1, 3)} V`],
    ['v2(0,2 s), ölçüm', `${fmt(LAD.ex[1], 3)} V`, `${fmt(S.lad.v2, 3)} V`],
    ['v2, Euler (h = 20 ms)', `${fmt(LAD.eu[1], 3)} V`, `${fmt(S.lad.eu, 3)} V`],
    ['v2, RK4 (h = 20 ms)', `${fmt(LAD.rk[1], 3)} V`, `${fmt(S.lad.rk, 3)} V`],
  ],
  questions: [
    'Euler ve RK4’ün mutlak hatalarını kapalı çözüme göre hesapla. RK4 bir adımda dört kez f hesapladığı hâlde neden daha verimlidir?',
    'Geri (kapalı) Euler yöntemi h ne olursa olsun neden kararlıdır? Simülatörler bu yüzden hangi yöntemleri kullanır?',
    'Ölçülen gerilimlerin kapalı çözümden birkaç mV düşük olmasının nedenleri neler olabilir (ADC, zamanlama, pin direnci)?',
    'Merdivene üçüncü bir kat eklenseydi programda hangi değişiklikler gerekirdi? Matris biçiminde yaz.',
    'Osiloskobun 1 MΩ’luk girişi C2’ye paralel bağlansaydı v2(∞) kaç olurdu?',
  ],
};

const FIT_REPORT = {
  aim: 'Bir LED’in akım–gerilim noktalarını Arduino ile otomatik ölçmek; diyot denklemini logaritma dönüşümüyle doğrusallaştırıp en küçük kareler yöntemiyle ideallik katsayısını (n), doyma akımını (I_s) ve 20 mA’deki ileri gerilimi bulmak.',
  theory: [
    'Diyot denklemi I = I_s·e^(V/nV_T) (I ≫ I_s) → V = nV_T·ln I − nV_T·ln I_s: (ln I, V) düzleminde doğru',
    'En küçük kareler: eğim a = Σ(x − x̄)(y − ȳ)/Σ(x − x̄)², kesim b = ȳ − a·x̄; n = a/V_T, I_s = e^(−b/a)',
    'Akım, LED’in katodundaki R_s üzerinden ölçülür: I = V_A1/R_s; LED gerilimi V = V_A0 − V_A1',
    'I_s, verinin çok dışına (ln I → −∞) dışdeğerleme ile bulunur: eğimdeki küçük hata I_s’yi katlarca değiştirir; V_F(20 mA) ise veri aralığına yakın olduğundan güvenilirdir',
  ],
  design: [
    HDR,
    ['Seri dirençler', '470 Ω … 22 kΩ (6 değer)', `Akım ${fmt(FIT.pts[5].I * 1000, 2)} … ${fmt(FIT.pts[0].I * 1000, 2)} mA: ln I aralığı ${fmt(Math.log(FIT.pts[0].I / FIT.pts[5].I), 1)}`],
    ['R_s', '1 kΩ (%1)', 'En küçük akımda bile A1 ≈ 30 LSB'],
    ['Kullanılmayan pinler', 'INPUT (yüksek empedans)', 'Aynı anda yalnız bir yol sürülür'],
    ['Model değerleri', `n = ${fmt(FIT.n, 2)}, I_s = ${fmt(FIT.Is * 1e18, 2)} aA`, 'Kırmızı LED: 20 mA’de 1,9 V'],
    ['ADC nicelemesi', '4,9 mV', `Nicelenmiş veriden beklenen: n = ${fmt(FIT.q.n, 3)}`],
  ],
  procedure: [
    '1. D7…D12 pinlerini 470 Ω … 22 kΩ dirençlerle LED anoduna, LED katodunu R_s ile GND’ye bağla; anodu A0’a, katodu A1’e.',
    '2. Programı çalıştır; seri monitördeki altı (I, V) noktasını tabloya geçir.',
    '3. Noktaları yarı logaritmik kâğıda (I logaritmik) çiz ve doğruyu elle uydur.',
    '4. Programın bulduğu n, I_s ve V_F(20 mA) değerlerini elle uydurduğun doğruyla karşılaştır.',
    '5. Her noktanın artığını (y − ŷ) hesapla; artıkların rastgele mi yoksa bir eğilimli mi olduğuna bak.',
    '6. LED’i yeşil olanla değiştirip deneyi tekrarla; iki LED’in n ve V_F değerlerini karşılaştır.',
  ],
  expected: [
    EXP,
    ['I (R = 470 Ω)', mA(FIT.pts[0].I), `${fmt(S.fit.i470, 3)} mA`],
    ['n (ideallik katsayısı)', fmt(FIT.n, 3), fmt(S.fit.n, 3)],
    ['I_s', `${fmt(FIT.Is * 1e18, 2)} aA`, `${fmt(S.fit.Is, 2)} aA`],
    ['V_F (20 mA, dışdeğerleme)', `${fmt(FIT.vf20, 3)} V`, `${fmt(S.fit.vf20, 3)} V`],
  ],
  questions: [
    'n’deki %3’lük hata I_s’yi neden iki katından fazla değiştiriyor? ln I_s = −b/a ifadesinin duyarlılığını türetip göster.',
    'Yüksek akımda LED’in seri direnci (r_s) devreye girer: V = nV_T·ln(I/I_s) + I·r_s modelini nasıl uydurursun?',
    'En küçük kareler hangi değişkende hata olduğunu varsayar? Burada hem I hem V ölçülüyor; bu varsayım ne kadar geçerli?',
    'Ölçüm noktalarını ln I’da eşit aralıklı seçmek neden daha iyi bir uydurma verir?',
    'Sıcaklık arttığında V_F yaklaşık −2 mV/°C değişir. Bu deneyi sıcaklık ölçer olarak nasıl kullanırsın?',
  ],
};

const SCH_REPORT = {
  aim: 'Tek bir micros() zaman tabanından donanım zamanlayıcısının karşılaştırma eşleşmesini taklit ederek üç ayrı frekansta kaymasız kare dalga üretmek; periyotları ve seğirmeyi mantık analizörüyle ölçüp CTC kipindeki OCR değerleriyle karşılaştırmak.',
  theory: [
    'Zamanlayıcı CTC kipi: sayaç OCR’ye eşit olunca sıfırlanır ve pin çevrilir; f_çıkış = f_clk/(2·N·(1 + OCR))',
    'Yazılımda karşılığı: her görev bir “sonraki eşleşme anı” tutar; eşleşmede sonraki += T/2 (planlanan ana eklenir, şimdiki an değil)',
    'Böylece döngünün kendi süresi birikmez: ortalama periyot kesin, tek tek kenarlarda yalnız döngü süresi kadar seğirme kalır',
    'delay() ile yazılan döngüde her periyoda deyim süreleri eklenir; hata zamanla büyür (saat kayması)',
  ],
  design: [
    HDR,
    ['Frekanslar', `${SCH.f.join(' ; ')} Hz`, 'D8, D9, D10 → analizör D0, D1, D2'],
    ['Yarım periyotlar', `${SCH.half.join(' ; ')} µs`, '10⁶/(2f)'],
    ['Timer1 CTC, N = 8: OCR1A', SCH.ocr.join(' ; '), 'f_clk/(2·8·f) − 1 (gerçek donanımda)'],
    ['Seğirme sınırı', '≈ döngü süresi', 'Üç görevin denetimi birkaç deyim: 4 µs/deyim'],
    ['delay ile 500 Hz', `${SCH.naive} µs`, '2 × 1000 µs + 2 × 3 deyim × 4 µs'],
  ],
  procedure: [
    '1. D8, D9, D10’u mantık analizörünün D0–D2 kanallarına ve 330 Ω’luk dirençlerle LED’lere bağla.',
    '2. Programı çalıştır; analizörde üç dalgayı izle, her kanalın periyodunu 10 periyotluk ortalamayla ölç.',
    '3. Tek tek periyotların en küçük ve en büyük değerinden seğirmeyi (jitter) bul.',
    '4. Seri monitördeki “50 periyot” süresini oku: 1 000 000 µs’den sapma birikiyor mu?',
    '5. sonraki[i] += yarim[i] satırını sonraki[i] = simdi + yarim[i] yap; ortalama periyodun uzadığını ölç.',
    '6. Aynı frekansları üç donanım zamanlayıcısıyla üretmek için ön bölücü ve OCR değerlerini hesapla.',
  ],
  expected: [
    EXP,
    [`T (${SCH.f[0]} Hz)`, `${2 * SCH.half[0]} µs`, `${fmt(S.sch.T[0], 0)} µs`],
    [`T (${SCH.f[1]} Hz)`, `${2 * SCH.half[1]} µs`, `${fmt(S.sch.T[1], 0)} µs`],
    [`T (${SCH.f[2]} Hz)`, `${2 * SCH.half[2]} µs`, `${fmt(S.sch.T[2], 0)} µs`],
    ['Seğirme (en büyük sapma)', '≲ 40 µs', `${fmt(S.sch.jit, 0)} µs`],
    ['50 periyot (D10)', '1 000 000 µs', `${String(S.sch.s50).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} µs`],
  ],
  questions: [
    'Kenarların seğirmesi neden en çok birkaç deyim süresi kadardır ve birikmez?',
    'micros() 32 bitlik sayaçtır ve ≈ 71,6 dakikada taşar. (long)(simdi − sonraki) ≥ 0 karşılaştırması taşmaya rağmen neden doğru çalışır?',
    'Bir görev 5 ms süren bir iş yapsaydı diğer görevlerin kenarları ne olurdu? Kesmeli (ISR) çözüm bunu nasıl önler?',
    '16 MHz kristalin ±50 ppm toleransı bir günde kaç saniyelik hataya yol açar?',
    'Timer2 (8 bit) ile 50 Hz üretilebilir mi? Gerekli ön bölücüyü ve OCR’yi bul ya da neden mümkün olmadığını göster.',
  ],
};

const UART_REPORT = {
  aim: 'İki Arduino arasında donanım UART’ı kullanmadan, bit-bang yöntemiyle 1200 baud 8E1 (8 veri, çift eşlik, 1 bitiş) seri iletişim kurmak; alıcıda başlangıç kenarına kilitlenip her biti ortasında örneklemek ve eşlik denetimiyle hataları saymak.',
  theory: [
    'Asenkron çerçeve: boşta 1 → başlangıç (0) → 8 veri biti (LSB önce) → eşlik → bitiş (1); saat iletilmez, iki taraf aynı baud’a güvenir',
    'Alıcı başlangıç bitinin düşen kenarını bekler, sonra 1,5·T, 2,5·T … anlarında örnekler: her örnek bitin ortasına düşer',
    'Hız hatası çerçeve boyunca birikir: son örnek 10,5·T’de alındığından toplam hata %4,8’i (0,5/10,5) aşmamalı',
    'Çift eşlik = veri bitlerinin ÖZEL VEYA’sı; tek sayıda bit hatasını sezer',
  ],
  design: [
    HDR,
    ['Baud ; T_bit', `${UART.baud} ; ${fmt(UART.Tbit, 1)} µs`, 'Yazılımla güvenli zamanlanabilecek hız'],
    ['Verici beklemesi', `${UART.wait} µs`, 'T_bit − döngüdeki 3 deyim × 4 µs'],
    ['Çerçeve süresi', `${UART.frame} bit = ${fmt(UART.Tframe, 2)} ms`, `En çok ≈ ${fmt(UART.cps, 0)} karakter/s`],
    ['Donanım UBRR (16 MHz)', `${UART.UBRR}`, `16 MHz/(16·${UART.baud}) − 1; hız hatası %${fmt(UART.err, 2)}`],
    ['‘M’ = 0x4D', `eşlik ${UART.parity('M')}`, '0100 1101: dört tane 1'],
  ],
  procedure: [
    '1. Vericinin D8’ini alıcının D2’sine, GND’leri birbirine bağla; hattı mantık analizörünün D0 kanalına da bağla.',
    '2. Programları çalıştır; alıcının seri monitöründe “MERHABA” satırlarını ve eşlik hatası sayısını izle.',
    '3. Analizörde bir çerçeveyi yakala; başlangıç, veri, eşlik ve bitiş bitlerini işaretle ve bit süresini ölç.',
    '4. Vericide BIT_US’yi 833 yap (döngü süresi düzeltmesi yok): hız hatasını hesapla, alıcı hâlâ doğru okuyor mu?',
    '5. BIT_US’yi 760 yap (bit 772 µs, yani ≈ %7,4 kısa): alıcıda eşlik hataları ve bozuk karakterler görünür; nedenini çerçeve diyagramıyla açıkla.',
    '6. Vericide eşlik bitini bilerek ters çevir; alıcının her karakteri hatalı saydığını doğrula.',
  ],
  expected: [
    EXP,
    ['Bit süresi', `${fmt(UART.Tbit, 1)} µs`, `${fmt(S.uart.bit, 1)} µs`],
    ['Alınan metin', UART.msg, S.uart.text],
    ['Eşlik hatası (satır başına)', '0', `${S.uart.err}`],
  ],
  questions: [
    'Alıcı neden her biti başlangıç kenarından itibaren hesaplanan anda örnekliyor da her bitte yeniden kenar beklemiyor?',
    'Donanım UART’ı her biti 16 kez örnekleyip ortadaki üçünün çoğunluğunu alır. Bunun gürültüye karşı yararı nedir?',
    'Verici ve alıcının saatleri zıt yönde %2’şer sapsaydı son bitte kayma kaç T olurdu? Çerçeve hâlâ doğru okunur mu?',
    'İki bit birden bozulursa çift eşlik neden fark etmez? Hangi yöntem (CRC, Hamming) bunu yakalar?',
    'Aynı hat RS-485 ile 1 km uzağa taşınmak istense hangi değişiklikler gerekir?',
  ],
};

const AMC_REPORT = {
  aim: 'Mesaj sinyalini CD4066 analog anahtarıyla kare taşıyıcıda açıp kapayarak (chopper) AM üretmek, LC tankla taşıyıcının temel bileşenini süzmek, diyotlu zarf dedektörüyle mesajı geri almak ve Arduino ile modülasyon indeksini ölçmek.',
  theory: [
    'Anahtarlamalı modülatör: v(t) = m(t)·s(t); s(t) 0/1 kare dalgasının temel bileşeni (2/π)·cos ω_c t olduğundan f_c çevresinde AM elde edilir',
    'm(t) = V_o + A_m·sin ω_m t → modülasyon indeksi m = A_m/V_o; zarf E_max/E_min oranından m = (E_max − E_min)/(E_max + E_min)',
    `Paralel LC tank f₀ = 1/(2π√(LC)) çevresini geçirir: taban bant (m(t)/2) ve 3f_c söner; Q = R_eş/(ω₀L), B = f₀/Q ≫ 2f_m olmalı`,
    'Zarf dedektörü: 1/f_c ≪ τ = R_d·C_d ≤ √(1 − m²)/(ω_m·m); aksi hâlde ya taşıyıcı dalgalanması kalır ya da zarf izlenemez (köşegen kırpma)',
    'Diyot gerilimi V_D zarfın her noktasından düşer: dedektör çıkışından hesaplanan m büyür, m′ = (E_max − E_min)/(E_max + E_min − 2V_D)',
  ],
  design: [
    HDR,
    ['f_c ; f_m ; m', `${AMC.fc} Hz ; ${AMC.fm} Hz ; ${fmt(AMC.m, 2)}`, 'Mesaj 2,5 V ± 1 V: CD4066 besleme aralığında'],
    ['L ; C_t ; f₀', `100 mH ; 68 nF ; ${fmt(AMC.f0, 0)} Hz`, `Hesaplanan C = ${fmt(AMC.C * 1e9, 1)} nF; en yakın E6 değeri`],
    ['R_f ; Q ; B', `4,7 kΩ ; ${fmt(AMC.Q, 1)} ; ${fmt(AMC.BW, 0)} Hz`, `B ≫ 2f_m = ${2 * AMC.fm} Hz`],
    ['R_d ; C_d ; τ', `100 kΩ ; 100 nF ; ${fmt(AMC.tau * 1000, 0)} ms`, `τ ≤ ${fmt(AMC.tauMax * 1000, 1)} ms; dalgalanma ≈ %${fmt(AMC.ripple * 100, 0)}`],
    ['R_L', '1 kΩ', 'Anahtar açıkken tankın geri sürdüğü düğüm 0,5 V’tan fazla eksiye inmesin (CD4066 sınırı)'],
  ],
  procedure: [
    '1. Mesaj (25 Hz, 2,5 V ± 1 V) ve taşıyıcı (2 kHz kare, 0/5 V) jeneratörlerini ve CD4066’yı bağla; anahtar çıkışını osiloskopla izle.',
    '2. Tank çıkışını (CH1) gözle: zarfı mesajı izleyen, ortalaması sıfır bir AM dalgası olmalı. E_max ve E_min’i ölç, m’yi hesapla.',
    '3. Dedektör çıkışını (CH2) ve Arduino’nun yazdığı E_max, E_min ve m’yi not et; farkı V_D ile açıkla.',
    '4. Mesaj genliğini 2 V’a çıkar (m = 0,8) ve C_d’yi 1 µF yap: köşegen kırpmayı gözle.',
    '5. C_d’yi 10 nF yap: taşıyıcı dalgalanmasının dedektör çıkışında büyüdüğünü göster.',
    '6. C_t’yi 33 nF yap (tank 2,8 kHz’e kayar): tank çıkışının nasıl azaldığını ölç.',
  ],
  expected: [
    EXP,
    ['Tank zarfı E_max (≈)', `${fmt(AMC.k1 * AMC.gain * (AMC.Vo + AMC.Am), 2)} V`, `${fmt(S.amc.emax, 2)} V`],
    ['Tank zarfı E_min (≈)', `${fmt(AMC.k1 * AMC.gain * (AMC.Vo - AMC.Am), 2)} V`, `${fmt(S.amc.emin, 2)} V`],
    ['m (tank zarfından)', fmt(AMC.m, 2), fmt(S.amc.m, 2)],
    ['m (Arduino, dedektör)', `${fmt(AMC.mDet, 2)} (V_D ≈ ${fmt(AMC.VD, 2)} V)`, fmt(S.amc.mDet, 2)],
  ],
  questions: [
    'Anahtarlamalı modülatörün çıkışında hangi frekans bileşenleri vardır? Tank olmasaydı dedektör ne gösterirdi?',
    'Kare taşıyıcının 3. harmoniği (6 kHz) tankta kaç dB söner?',
    'Dedektör ölçümünden V_D’yi tahmin edip m’yi düzelt. Daha küçük V_D için ne yapılabilir (hassas doğrultucu)?',
    'Bu modülatör çift yan bantlı bastırılmış taşıyıcı (DSB-SC) üretecek biçimde nasıl değiştirilir?',
    'AM yayın bandında (530–1700 kHz) aynı yapı için L ve C ne olmalıdır?',
  ],
};

const CH_REPORT = {
  aim: 'Aynı hatta binen iki istasyondan (1 kHz ve 2 kHz) istenenini paralel LC tankla seçmek; seçicilik, bant genişliği ve komşu kanal bastırmasını ölçmek ve Arduino’yu zarf dedektörü çıkışını okuyan bir sinyal seviyesi göstergesi (S-metre) olarak kullanmak.',
  theory: [
    'Paralel LC tank rezonansta en büyük empedansı gösterir: f₀ = 1/(2π√(LC)); kayıplı bobinde R_p = L/(C·r_L)',
    'Gerilim bölücü H(f) = Z_t/(Z_t + R): seçilen kanal geçer, komşu kanalda |Z_t| ≈ |X| küçük olduğundan söner',
    'Yüklü kalite katsayısı Q = (R ∥ R_p ∥ R_yük)/(ω₀L), bant genişliği B = f₀/Q; dar bant yüksek seçicilik ama yavaş geçici rejim demektir',
    'Bastırma (dB) = 20·log(V_istenen/V_komşu); zarf dedektörü ve Arduino seçilen kanalın genliğini dBV olarak gösterir',
  ],
  design: [
    HDR,
    ['L ; r_L', '100 mH ; 10 Ω', 'Ses frekansında makul bobin'],
    ['C_A ; f₀', `253 nF ; ${fmt(CH.sel.A.f0, 0)} Hz`, '220 nF + 33 nF paralel'],
    ['C_B ; f₀', `62,8 nF ; ${fmt(CH.sel.B.f0, 0)} Hz`, '56 nF + 6,8 nF paralel'],
    ['Q ; B (A / B)', `${fmt(CH.sel.A.Q, 1)} ; ${fmt(CH.sel.A.BW, 0)} Hz / ${fmt(CH.sel.B.Q, 1)} ; ${fmt(CH.sel.B.BW, 0)} Hz`, 'R = 10 kΩ; dedektör (R_d/2) ve osiloskop (1 MΩ) yükü dahil'],
    ['Dedektör', '1N4148, 1 MΩ ∥ 10 nF', 'τ = 10 ms ≫ 1 ms; tankı az yükler. Schottky’nin µA’lik sızıntısı 1 MΩ’da kabul edilemez'],
  ],
  procedure: [
    '1. İki jeneratörü seri bağla (her biri 2 V tepe), toplamı 10 kΩ üzerinden tanka ver; kanal anahtarını A’ya al.',
    '2. İstasyon B’nin genliğini 0 yap: tank çıkışının tepe değerini (CH2) ölç.',
    '3. B’yi 2 V’a, A’yı 0’a al: A kanalında B’den sızan genliği ölç; bastırmayı dB olarak hesapla.',
    '4. Anahtarı B’ye al ve 2.–3. adımları B kanalı için tekrarla.',
    '5. Her iki istasyon açıkken Arduino’nun S-metre okumasını iki kanalda karşılaştır.',
    '6. Tek istasyonla jeneratör frekansını 800–1200 Hz aralığında tarayıp −3 dB bant genişliğini ölç.',
  ],
  expected: [
    EXP,
    ['A kanalı: 1 kHz çıkışı (tepe)', `${fmt(CH.sel.A.want, 3)} V`, `${fmt(S.ch.aWant, 3)} V`],
    ['A kanalı: 2 kHz sızıntısı', `${fmt(CH.sel.A.leak * 1000, 0)} mV`, `${fmt(S.ch.aLeak * 1000, 0)} mV`],
    ['A kanalı bastırma', `${fmt(CH.sel.A.rej, 1)} dB`, `${fmt(20 * Math.log10(S.ch.aWant / S.ch.aLeak), 1)} dB`],
    ['B kanalı: 2 kHz çıkışı (tepe)', `${fmt(CH.sel.B.want, 3)} V`, `${fmt(S.ch.bWant, 3)} V`],
    ['B kanalı: 1 kHz sızıntısı', `${fmt(CH.sel.B.leak * 1000, 0)} mV`, `${fmt(S.ch.bLeak * 1000, 0)} mV`],
    ['B kanalı bastırma', `${fmt(CH.sel.B.rej, 1)} dB`, `${fmt(20 * Math.log10(S.ch.bWant / S.ch.bLeak), 1)} dB`],
  ],
  questions: [
    'B kanalının bastırması A’dan neden daha kötü? Q’yu her iki kanalda eşitlemek için ne değiştirilmeli?',
    'Seri RLC (ders 32.2) ile paralel tank arasındaki fark nedir? Hangisi düşük empedanslı kaynakla, hangisi yüksek empedanslı kaynakla daha iyi çalışır?',
    'Bastırmayı 40 dB’e çıkarmak için iki tank art arda kullanılsa ne olur? Kademeler arası yükleme nasıl önlenir?',
    'S-metre okuması neden dalgalanıyor? İki istasyonun fark frekansı (1 kHz) dedektörde nasıl görünür?',
    'Süperheterodin alıcı neden sabit frekanslı bir ara frekans katı kullanır?',
  ],
};

const PWM_REPORT = {
  aim: 'Yavaş bir analog mesajı üçgen taşıyıcıyla karşılaştırarak darbe genişliğine çevirmek (doğal örneklemeli PWM); alıcıda mesajı iki yolla geri almak: Arduino’da kesmeyle darbe sürelerini ölçerek (sayısal) ve RC alçak geçiren süzgeçle (analog).',
  theory: [
    'Karşılaştırıcı, mesaj taşıyıcıdan büyükken HIGH verir: doluluk oranı D = (V_m − V_alt)/V_tt, yani mesaja doğrusal',
    'Sayısal demodülasyon: D = t_yüksek/T kenar zaman damgalarından; V_m = V_alt + V_tt·D (gürültüye dayanıklı, kalibrasyon gerektirmez)',
    'Analog demodülasyon: RC süzgeç PWM’in ortalamasını verir: V_ort = V_OL + D·(V_OH − V_OL); dalgalanma ≈ V·D(1 − D)/(f·τ)',
    'Mesaj bant genişliği taşıyıcının çok altında olmalı (f_m ≪ f_PWM); süzgeç köşe frekansı ikisinin arasına konur',
  ],
  design: [
    HDR,
    ['Taşıyıcı', `üçgen ${PWMT.f} Hz, ${fmt(PWMT.lo, 1)} … ${fmt(PWMT.lo + PWMT.pp, 1)} V`, 'Mesaj aralığını kapsar'],
    ['Karşılaştırıcı', 'MCP6002 (raydan raya)', 'Çıkış 0/5 V: Arduino girişine doğrudan'],
    ['R ; C ; τ', `10 kΩ ; 1 µF ; ${fmt(PWMT.tau * 1000, 0)} ms`, `D = 0,5’te dalgalanma ≈ ${fmt(PWMT.ripple(0.5), 2)} V tt; Arduino bir periyot boyunca ortalar`],
    ['Mesaj', `${fmt(PWMT.Vo, 1)} V ± ${fmt(PWMT.Am, 1)} V, ${fmt(PWMT.fm, 1)} Hz`, 'Deneyde ayrıca sabit 1,2 / 2,2 / 3,2 V'],
    ['Simülatör zaman adımı', `${fmt(PWMT.step * 1e6, 0)} µs`, `Periyodun 1/40’ı: D çözünürlüğü %2,5 (±${fmt(PWMT.res, 2)} V)`],
  ],
  procedure: [
    '1. Üçgen taşıyıcıyı MCP6002’nin − girişine, mesajı + girişine bağla; çıkışı Arduino D2’ye ve RC süzgece ver.',
    '2. Mesaj jeneratörünün genliğini 0, kaymasını 1,2 V yap; osiloskopta PWM’i gözle, seri monitörden D ve iki V_m tahminini oku.',
    '3. Kaymayı 2,2 V ve 3,2 V yaparak tabloyu doldur; D–V_m doğrusunun eğimini ve kesimini bul.',
    '4. Mesajı 0,5 Hz, ±1,5 V sinüse döndür; seri monitördeki V_m’nin mesajı izlediğini göster.',
    '5. C’yi 100 nF yap: RC yolundaki dalgalanmanın büyüdüğünü ama sayısal yolun etkilenmediğini göster.',
    '6. Mesajı 2,2 V’ta tutup üçgenin genliğini %10 artır: hangi demodülatörün sonucu değişir, neden?',
  ],
  expected: [
    EXP,
    ['D (V_m = 1,2 V)', fmt(PWMT.D(PWMT.Vm[0]), 3), fmt(S.pwm.D[0], 3)],
    ['D (V_m = 2,2 V)', fmt(PWMT.D(PWMT.Vm[1]), 3), fmt(S.pwm.D[1], 3)],
    ['D (V_m = 3,2 V)', fmt(PWMT.D(PWMT.Vm[2]), 3), fmt(S.pwm.D[2], 3)],
    ['V_m (RC yolu, 2,2 V)', `${fmt(PWMT.Vm[1], 2)} V`, `${fmt(S.pwm.vRC[1], 2)} V`],
  ],
  questions: [
    'Sayısal yolda V_m hesabı taşıyıcının genliğine bağlıdır; bu bağımlılık nasıl ortadan kaldırılabilir (oranlı ölçüm)?',
    'RC yolunda V_OH’nin 5 V’tan biraz düşük olması hangi hatayı doğurur? Bunu düzeltmek için ne yapılabilir?',
    'Mesaj 50 Hz olsaydı 500 Hz taşıyıcı yeterli olur muydu? Örnekleme kuramıyla açıkla.',
    'Servo motorlar ve RC kumandalar bilgiyi neden darbe genişliğiyle taşır? Gürültüye dayanıklılığını genlik modülasyonuyla karşılaştır.',
    'Kesme gecikmesi (ISR’ye giriş ≈ birkaç µs) D ölçümüne nasıl bir hata ekler? Yükselen ve düşen kenarda aynıysa ne olur?',
  ],
};

const FSK_REPORT = {
  aim: 'Bell 202 standardındaki mark (1200 Hz) ve space (2200 Hz) tonlarıyla bir FSK verici kurmak (veri biti CD4066 anahtarlarıyla iki ton arasında seçim yapar) ve Arduino’da ardışık yükselen kenarlar arasındaki süreyi ölçen bir demodülatörle bitleri geri almak.',
  theory: [
    'FSK: “1” ve “0” iki ayrı frekansla gönderilir; genlik sabit olduğundan genlik gürültüsünden ve kazanç değişiminden etkilenmez',
    'Frekans sapması Δf = (f_S − f_M)/2, modülasyon indeksi h = (f_S − f_M)/R_b; Carson bant genişliği ≈ 2(Δf + R_b/2)',
    'Periyot (sıfır geçiş) demodülatörü: her yükselen kenarda son periyot ölçülür, T > (T_M + T_S)/2 ise mark, değilse space',
    'Karar ancak yeni tonun ilk tam periyodu ölçülünce değişir: çıkış veriden bir–iki ton periyodu kadar gecikir',
  ],
  design: [
    HDR,
    ['f_M ; f_S', `${FSK.fM} Hz ; ${FSK.fS} Hz`, 'Bell 202 tonları'],
    ['T_M ; T_S ; eşik', `${fmt(FSK.TM, 0)} µs ; ${fmt(FSK.TS, 0)} µs ; ${FSK.th} µs`, 'Periyotların ortası'],
    ['Veri hızı ; bit süresi', `${FSK.rate} bit/s ; ${fmt(FSK.bit * 1000, 0)} ms`, `Bitte ${fmt(FSK.cycM, 0)} mark / ${fmt(FSK.cycS, 0)} space periyodu`],
    ['Δf ; h ; Carson B', `${FSK.dev} Hz ; ${fmt(FSK.h, 0)} ; ${FSK.carson} Hz`, 'Geniş bantlı FSK (h ≫ 1)'],
    ['Anahtar çıkışı', `≈ ${fmt(FSK.Vhi, 2)} V tepe`, 'R_on ≈ 470 Ω + 50 Ω ile 10 kΩ bölücü: Arduino için geçerli HIGH'],
  ],
  procedure: [
    '1. Veri jeneratörünü CD4066’nın CTRL A’sına ve CD4069 üzerinden (ters) CTRL B’ye bağla; mark ve space jeneratörlerini A1 ve B1’e ver.',
    '2. Ortak çıkışı (A2 = B2) osiloskopla izle: veri 1 iken 1200 Hz, 0 iken 2200 Hz görünmeli.',
    '3. Çıkışı Arduino D2’ye bağla; D7’deki çözülen biti osiloskopta veriyle (CH1) karşılaştır, gecikmeyi ölç.',
    '4. Seri monitördeki saniyedeki mark ve space kenar sayılarını ve bit geçişlerini kuramla karşılaştır.',
    '5. Veri hızını 100 bit/s’ye (50 Hz kare) çıkar: bit başına kaç ton periyodu kalıyor, demodülatör hâlâ çalışıyor mu?',
    '6. Eşiği 600 µs yap; hangi tonun yanlış karar verdiğini açıkla.',
  ],
  expected: [
    EXP,
    ['Mark kenarı / s', `${FSK.fM * 0.5}`, `${S.fsk.mark}`],
    ['Space kenarı / s', `${FSK.fS * 0.5}`, `${S.fsk.space}`],
    ['Çözülen bit geçişi / s', `${FSK.rate}`, `${S.fsk.gecis}`],
    ['Veri ile çıkışın uyumu', `≈ %${fmt((1 - (FSK.TM + FSK.TS) / 2 / 1e6 / FSK.bit) * 100, 1)}`, `%${fmt(S.fsk.agree, 1)}`],
  ],
  questions: [
    'Uyum oranı neden %100 değil? Gecikmeyi mark→space ve space→mark geçişleri için ayrı ayrı hesapla.',
    'Tonlar bir anahtarla değiştirildiğinden faz süreksizdir. Sürekli fazlı FSK (CPFSK) neden daha dar bant kaplar?',
    'Bell 202 gerçekte 1200 bit/s kullanır: bitte kaç mark periyodu düşer? Periyot demodülatörü bu hızda neden zorlanır?',
    'Gürültü bir sahte kenar üretirse periyot demodülatörü nasıl yanılır? Bunu önlemek için ne eklenebilir (histerezis, çoğunluk oylaması)?',
    'FSK ile OOK’yi aynı gürültü altında karşılaştır: hangisi daha düşük bit hata oranı verir?',
  ],
};

const BER_REPORT = {
  aim: 'Bir sayısal hatta (Arduino’nun gönderdiği sözde rastgele bitler) direnç toplayıcıyla bilinen bir girişim ekleyip alıcıdaki bit hata oranını (BER) ölçmek; BER’in sinyal–gürültü oranına bağlılığını kuramsal ifadeyle karşılaştırmak.',
  theory: [
    'Karar: bit ortasında örnek eşikten büyükse 1; eşik iki seviyenin ortasıdır (S/2). Girişim S/2’yi aşan anlarda bit yanlış çözülür',
    'Genliği A_d olan sinüs girişim rastgele fazda örneklenirse P(sin θ < −r) = acos(r)/π, r = (S/2)/A_d; A_d < S/2 ise hiç hata olmaz',
    'Gauss gürültüde ise BER = Q((S/2)/σ): hata hiçbir zaman tam sıfır olmaz ama SNR arttıkça üstel azalır',
    'SNR = (S/2)²/σ², sinüs için σ² = A_d²/2; dB olarak 10·log(SNR)',
  ],
  design: [
    HDR,
    ['R1 ; R2', '10 kΩ ; 10 kΩ', `Düğüme pin %${fmt(BER.kS * 100, 1)}, jeneratör %${fmt(BER.kN * 100, 1)} oranında katılır`],
    ['S ; eşik', `${fmt(BER.S, 2)} V ; ${fmt(BER.th, 2)} V (ADC ${BER.thAdc})`, '“1” seviyesinin yarısı'],
    ['Bit süresi ; blok', `${BER.Tb / 1000} ms ; ${BER.nBits} bit`, '7 bitlik LFSR (x⁷ + x⁶ + 1), 127 bitte bir tekrar'],
    ['Girişim', `sinüs ${BER.fn} Hz`, `f·T_b = ${fmt(BER.fn * BER.Tb * 1e-6, 3)}: kesirli kısım ≈ altın oran, örnek fazları düzgün dağılır`],
    ['Hatasız sınır', `A < ${fmt(BER.Amax, 2)} V`, '(S/2)/k_gürültü'],
    ['Giriş koruması', '10 kΩ seri', 'Düğüm eksiye indiğinde A0 koruma diyodunun akımı < 0,2 mA'],
  ],
  procedure: [
    '1. D8’i R1 ile, gürültü jeneratörünü R2 ile ortak düğüme bağla; düğümü A0’a ve osiloskobun CH1’ine ver.',
    '2. Gürültü genliğini 2 V yap: seri monitörde BER = 0 olmalı. Osiloskopta göz açıklığını gözle.',
    '3. Genliği 3,3 V ve 4 V yap; her biri için iki bloğun BER ortalamasını tabloya geçir.',
    '4. Her genlikte SNR’yi (dB) hesapla ve BER–SNR grafiğini çiz; kuramsal acos(r)/π eğrisiyle karşılaştır.',
    '5. Hatasız çalışmanın sınır genliğini deneyle bul (BER ilk kez 0’dan büyük olduğu nokta).',
    '6. Alıcıyı her biti üç kez örnekleyip çoğunluk oylaması yapacak biçimde değiştir; BER’in nasıl değiştiğini ölç.',
  ],
  expected: [
    EXP,
    [`BER (A = ${BER.A[0]} V)`, fmt(BER.p(BER.A[0]), 3), fmt(S.ber.p[0], 3)],
    [`BER (A = ${fmt(BER.A[1], 1)} V)`, fmt(BER.p(BER.A[1]), 3), fmt(S.ber.p[1], 3)],
    [`BER (A = ${BER.A[2]} V)`, fmt(BER.p(BER.A[2]), 3), fmt(S.ber.p[2], 3)],
    [`SNR (A = ${fmt(BER.A[1], 1)} V)`, `${fmt(BER.snr(BER.A[1]), 1)} dB`, `${fmt(BER.snr(BER.A[1]), 1)} dB`],
  ],
  questions: [
    'Sinüs girişim ile Gauss gürültüsü aynı RMS değerde olsa hangisi A = 2 V’ta daha çok hata üretir? Neden?',
    'Simülatör girişim sinüsünü periyot başına 40 noktada hesaplar: örnek fazları 1/40’lık ızgaraya düşer. Bu, ölçülen BER’i kuramdan nasıl saptırır?',
    'f·T_b oranı tam sayıya çok yakın seçilseydi (ör. 500 Hz) ölçülen BER neden anlamsız olurdu?',
    'Eşiği 1,25 V yerine 1,5 V yapmak 1’lerin ve 0’ların hata oranlarını nasıl değiştirir?',
    'Shannon sınırına göre bu kanalın (B = 250 Hz, SNR = 0,6 dB) kapasitesi kaç bit/s’dir? Gönderdiğimiz 500 bit/s ile karşılaştır.',
  ],
};

/** lvl 1–3 projeler (bu partide yok: hepsi üniversite föylü) */
export const META = {};

/** Üniversite grubundaki föylü projeler (projects.js'te uni() ile lvl 4 olur) */
export const UNI_META = {
  'Newton–Raphson ile diyot–LED zincirinin akımı': {
    lesson: 'l30-kok',
    desc: `Arduino, 5 V → ${KOK.R} Ω → 1N4148 → kırmızı LED zincirinin denklemini ikiye bölme (${KOK.kB} adım) ve Newton–Raphson (${KOK.kN} adım) ile çözer: I ≈ ${fmt(KOK.I * 1000, 2)} mA. Sonuç ampermetre ve A0/A1 ölçümüyle karşılaştırılır.`,
    report: KOK_REPORT,
  },
  'Gauss eleme ile dengesiz Wheatstone köprüsü': {
    lesson: 'l30-gauss',
    desc: `Seri dirençle beslenen dengesiz köprünün üç düğüm denklemi Arduino’da kısmi pivotlamalı Gauss elemeyle çözülür: V_B − V_C ≈ ${fmt((WB.v[1] - WB.v[2]) * 1000, 0)} mV, köprü akımı ≈ ${fmt(WB.Ig * 1e6, 0)} µA; R2 = 2,2 kΩ’da köprü dengelenir.`,
    report: WB_REPORT,
  },
  'Sayısal integralle coulomb sayacı (yamuk ve Simpson)': {
    lesson: 'l30-integral',
    desc: `100 µF’ı 1 kΩ üzerinden dolduran akım 2 ms’de bir örneklenir ve yamuk ile Simpson kurallarıyla integrallenir: 400 ms’de Q ≈ ${fmt(QC.Q * 1e6, 0)} µC, aynı anda C·v_C ile karşılaştırılır.`,
    report: QC_REPORT,
  },
  'RK4 ile iki katlı RC merdiveninin basamak cevabı': {
    lesson: 'l30-euler',
    desc: `İki katlı RC merdiveninin (10 kΩ, 10 µF) birleşik denklemleri Euler ve RK4 ile h = 20 ms’de çözülür: v2(0,2 s) Euler ${fmt(LAD.eu[1], 2)} V, RK4 ${fmt(LAD.rk[1], 3)} V, kapalı çözüm ${fmt(LAD.ex[1], 3)} V; Arduino aynı anı devrede ölçer.`,
    report: LAD_REPORT,
  },
  'En küçük karelerle LED diyot modeli: n ve I_s': {
    lesson: 'l30-egri',
    desc: `Altı pin LED’i 470 Ω … 22 kΩ üzerinden sırayla sürer; (ln I, V) noktalarına en küçük kareler doğrusu uydurulur: n ≈ ${fmt(FIT.q.n, 2)}, V_F(20 mA) ≈ ${fmt(FIT.q.vf20, 2)} V. Dışdeğerlenen I_s’nin neden güvenilmez olduğu gösterilir.`,
    report: FIT_REPORT,
  },
  'Tek zaman tabanıyla üç frekanslı kaymasız üreteç': {
    lesson: 'l31-zamanlayici',
    desc: `micros() ile karşılaştırma eşleşmesi taklidi: D8, D9 ve D10 aynı döngüde ${SCH.f.join(', ')} Hz kare dalga üretir. Planlanan ana yarım periyot eklendiği için ortalama periyot kesin, seğirme yalnız birkaç deyim süresi; mantık analizörüyle ölçülür.`,
    report: SCH_REPORT,
  },
  'İki Arduino arasında yazılımsal UART (8E1, 1200 baud)': {
    lesson: 'l31-uart',
    desc: `Verici D8’den “${UART.msg}” metnini 1200 baud, 8E1 çerçeveyle bit-bang yöntemiyle gönderir (T_bit = ${fmt(UART.Tbit, 1)} µs); alıcı başlangıç kenarına kilitlenip bitleri ortasından örnekler ve eşliği denetler.`,
    report: UART_REPORT,
  },
  'Anahtarlamalı AM modülatör (CD4066) ve zarf dedektörü': {
    lesson: 'l32-am',
    desc: `25 Hz mesaj, CD4066 ile 2 kHz kare taşıyıcıda anahtarlanır; 100 mH / 68 nF tank temel bileşeni süzer (m = ${fmt(AMC.m, 1)} AM). Schottky zarf dedektörü (τ = 10 ms) mesajı geri alır, Arduino zarftan m’yi hesaplar.`,
    report: AMC_REPORT,
  },
  'LC tanklı iki kanallı alıcı ve S-metre': {
    lesson: 'l32-kanal',
    desc: `1 kHz ve 2 kHz istasyonları aynı hatta; 100 mH’lik paralel tank anahtarla seçilen kondansatörle birine ayarlanır. A kanalında komşu kanal ≈ ${fmt(CH.sel.A.rej, 0)} dB bastırılır; Arduino dedektör çıkışını dBV olarak gösterir.`,
    report: CH_REPORT,
  },
  'PWM telemetri: karşılaştırıcıyla modülasyon, Arduino ile demodülasyon': {
    lesson: 'l32-pwm',
    desc: `MCP6002 mesajı 500 Hz üçgenle karşılaştırıp PWM üretir: D = (V_m − 0,5 V)/4 V. Arduino CHANGE kesmesiyle darbe sürelerini ölçüp V_m’yi sayısal olarak, 10 kΩ / 1 µF süzgeç çıkışından analog olarak geri hesaplar.`,
    report: PWM_REPORT,
  },
  'Bell 202 tonlarıyla FSK modem (periyot ölçen demodülatör)': {
    lesson: 'l32-fsk',
    desc: `Veri biti CD4066 anahtarlarıyla 1200 Hz (mark) ve 2200 Hz (space) tonları arasında seçim yapar (${FSK.rate} bit/s). Arduino her yükselen kenarda periyodu ölçer, ${FSK.th} µs eşiğiyle bitleri çözüp D7’ye yazar.`,
    report: FSK_REPORT,
  },
  'Gürültülü kanalda bit hata oranı (BER) ölçümü': {
    lesson: 'l32-gurultu',
    desc: `Arduino’nun sözde rastgele bitlerine direnç toplayıcıyla ${BER.fn} Hz girişim eklenir; bit ortasında karar verilip hatalar sayılır. A = 2 V’ta BER = 0, ${fmt(BER.A[1], 1)} V’ta ≈ ${fmt(BER.p(BER.A[1]), 2)} (kuram acos(r)/π).`,
    report: BER_REPORT,
  },
};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
const EN_TEXT = {
  'Newton–Raphson ile diyot–LED zincirinin akımı': [
    'Newton–Raphson: current of a diode–LED chain',
    `An Arduino solves the equation of a 5 V → ${KOK.R} Ω → 1N4148 → red LED chain by bisection (${KOK.kB} steps) and Newton–Raphson (${KOK.kN} steps): I ≈ ${fe(KOK.I * 1000, 2)} mA. The result is checked against an ammeter and the A0/A1 readings.`,
  ],
  'Gauss eleme ile dengesiz Wheatstone köprüsü': [
    'Gaussian elimination on an unbalanced Wheatstone bridge',
    `The three node equations of an unbalanced bridge fed through a series resistor are solved on the Arduino by Gaussian elimination with partial pivoting: V_B − V_C ≈ ${fe((WB.v[1] - WB.v[2]) * 1000, 0)} mV, bridge current ≈ ${fe(WB.Ig * 1e6, 0)} µA; with R2 = 2.2 kΩ the bridge balances.`,
  ],
  'Sayısal integralle coulomb sayacı (yamuk ve Simpson)': [
    'Coulomb counter by numerical integration (trapezoid and Simpson)',
    `The current charging 100 µF through 1 kΩ is sampled every 2 ms and integrated with the trapezoid and Simpson rules: Q ≈ ${fe(QC.Q * 1e6, 0)} µC after 400 ms, compared with C·v_C at the same instant.`,
  ],
  'RK4 ile iki katlı RC merdiveninin basamak cevabı': [
    'Step response of a two-stage RC ladder with RK4',
    `The coupled equations of a two-stage RC ladder (10 kΩ, 10 µF) are solved by Euler and RK4 with h = 20 ms: v2(0.2 s) Euler ${fe(LAD.eu[1], 2)} V, RK4 ${fe(LAD.rk[1], 3)} V, exact ${fe(LAD.ex[1], 3)} V; the Arduino measures the same instant in the circuit.`,
  ],
  'En küçük karelerle LED diyot modeli: n ve I_s': [
    'LED diode model by least squares: n and I_s',
    `Six pins drive an LED in turn through 470 Ω … 22 kΩ; a least-squares line is fitted to the (ln I, V) points: n ≈ ${fe(FIT.q.n, 2)}, V_F(20 mA) ≈ ${fe(FIT.q.vf20, 2)} V. It shows why the extrapolated I_s is unreliable.`,
  ],
  'Tek zaman tabanıyla üç frekanslı kaymasız üreteç': [
    'Drift-free three-frequency generator on one time base',
    `Output-compare emulation with micros(): D8, D9 and D10 generate ${SCH.f.join(', ')} Hz square waves in the same loop. Because the planned instant is advanced by half a period, the average period is exact and jitter is only a few statement times; measured with a logic analyzer.`,
  ],
  'İki Arduino arasında yazılımsal UART (8E1, 1200 baud)': [
    'Software UART between two Arduinos (8E1, 1200 baud)',
    `The transmitter bit-bangs “${UART.msg}” from D8 at 1200 baud with 8E1 frames (T_bit = ${fe(UART.Tbit, 1)} µs); the receiver locks on the start edge, samples each bit in its middle and checks parity.`,
  ],
  'Anahtarlamalı AM modülatör (CD4066) ve zarf dedektörü': [
    'Switching AM modulator (CD4066) and envelope detector',
    `A 25 Hz message is chopped by a CD4066 at a 2 kHz square carrier; a 100 mH / 68 nF tank keeps the fundamental (AM with m = ${fe(AMC.m, 1)}). A Schottky envelope detector (τ = 10 ms) recovers the message and the Arduino computes m from the envelope.`,
  ],
  'LC tanklı iki kanallı alıcı ve S-metre': [
    'Two-channel LC tank receiver with S-meter',
    `1 kHz and 2 kHz stations share one line; a 100 mH parallel tank is tuned to either with a switched capacitor. On channel A the adjacent channel is rejected by ≈ ${fe(CH.sel.A.rej, 0)} dB; the Arduino shows the detector output in dBV.`,
  ],
  'PWM telemetri: karşılaştırıcıyla modülasyon, Arduino ile demodülasyon': [
    'PWM telemetry: comparator modulator, Arduino demodulator',
    'An MCP6002 compares the message with a 500 Hz triangle to make PWM: D = (V_m − 0.5 V)/4 V. The Arduino measures pulse widths with a CHANGE interrupt to recover V_m digitally, and from a 10 kΩ / 1 µF filter output in analog.',
  ],
  'Bell 202 tonlarıyla FSK modem (periyot ölçen demodülatör)': [
    'FSK modem with Bell 202 tones (period-measuring demodulator)',
    `The data bit selects between 1200 Hz (mark) and 2200 Hz (space) tones with CD4066 switches (${FSK.rate} bit/s). The Arduino measures the period at every rising edge, decides with a ${FSK.th} µs threshold and writes the bit to D7.`,
  ],
  'Gürültülü kanalda bit hata oranı (BER) ölçümü': [
    'Measuring bit error rate (BER) on a noisy channel',
    `A ${BER.fn} Hz interferer is added to the Arduino’s pseudo-random bits by a resistor summer; each bit is decided at mid-bit and errors are counted. BER = 0 at A = 2 V, ≈ ${fe(BER.p(BER.A[1]), 2)} at ${fe(BER.A[1], 1)} V (theory acos(r)/π).`,
  ],
};
export const EN = {};
for (const [name, [en, enDesc]] of Object.entries(EN_TEXT)) {
  EN[name] = en;
  EN[UNI_META[name].desc] = enDesc;
}
