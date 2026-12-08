// Seviye 30 — Nümerik Analiz ve Bilgisayar Programlama (üniversite)
// Kök bulma, doğrusal denklem sistemleri, sayısal integral, diferansiyel denklemler, eğri uydurma.
// Her derste Arduino'daki C programı tamamlanır; programın bulduğu sayı aynı devredeki ölçümle karşılaştırılır.
import { lab, first, V, byLabel, meter, plot, sketch, sym, lastNum, codeOf, noError, ARROW_DEF } from './kit.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const NUM = '(-?\\d+(?:\\.\\d+)?)';
const sn = (x, label) => lastNum(x, new RegExp(`${label}${NUM}`));
const resOf = (x, label) => byLabel(x, label)?.props.resistance ?? 0;
/** Koddaki `ad = sayı;` atamasının değeri (yorum satırları ayıklanır) */
const codeVal = (x, name) => {
  const m = codeOf(x)
    .replace(/\/\/.*$/gm, '')
    .match(new RegExp(`\\b${name}\\s*=\\s*(-?[\\d.]+(?:[eE][-+]?\\d+)?)\\s*;`));
  return m ? parseFloat(m[1]) : null;
};

// ================================================================== 30.1 kök bulma
// 1N4007 modeli (src/parts/semi.js): Vf = 0,72 V @ 100 mA, n = 1,9, VT = 25,85 mV
export const NVT = 1.9 * 0.02585;
export const IS = 0.1 / Math.exp(0.72 / NVT);
const fD = (v, R) => IS * (Math.exp(v / NVT) - 1) - (5 - v) / R;
const dfD = (v, R) => (IS / NVT) * Math.exp(v / NVT) + 1 / R;
/** Newton–Raphson: { v, k } — k: |dv| ≤ 1 µV olana dek atılan adım */
export function newtonD(R, v0 = 0.7) {
  let v = v0;
  let k = 0;
  let dv = 1;
  while (Math.abs(dv) > 1e-6 && k < 200) {
    dv = fD(v, R) / dfD(v, R);
    v -= dv;
    k++;
  }
  return { v, k };
}
const VD1 = newtonD(1000).v;
const VD1B = newtonD(220).v;

const KOK_START = `// 30.1 Kök bulma: diyot + direnç devresinin çalışma noktası
//   f(v) = Is·(e^(v/nVT) − 1) − (Vs − v)/R = 0
const float Vs = 5.0;        // kaynak gerilimi (V)
float R = 1000.0;            // seri direnç (ohm)
const float Is = ${IS.toExponential(4)};  // 1N4007 doyma akımı (A)
const float nVT = 0.049115;  // n·VT = 1.9 × 25.85 mV
float v0 = 0.7;              // Newton başlangıç tahmini (V)

float f(float v) {
  return Is * (exp(v / nVT) - 1.0) - (Vs - v) / R;
}

float df(float v) {          // türev f'(v)
  return Is / nVT * exp(v / nVT) + 1.0 / R;
}

void ikiyeBolme() {
  float a = 0.0;             // f(a) < 0
  float b = 1.0;             // f(b) > 0
  int k = 0;
  while (b - a > 0.001) {    // aralık 1 mV'a inene dek
    float c = (a + b) / 2.0;
    if (f(c) > 0) {
      b = c;
    } else {
      a = c;
    }
    k++;
  }
  Serial.print("Ikiye bolme: Vd = ");
  Serial.print((a + b) / 2.0, 4);
  Serial.print(" V, adim = ");
  Serial.println(k);
}

void newton() {
  float v = v0;
  float dv = 1.0;
  int k = 0;
  while (fabs(dv) > 0.000001 && k < 200) {
    // GÖREV: Newton adımını yaz →  dv = f(v) / f'(v);  v = v - dv;
    dv = 0.0;
    k++;
  }
  Serial.print("Newton: Vd = ");
  Serial.print(v, 4);
  Serial.print(" V, adim = ");
  Serial.println(k);
}

void setup() {
  Serial.begin(9600);
  ikiyeBolme();
  newton();
}

void loop() {
  float olcum = analogRead(A0) * 5.0 / 1023.0;   // diyot gerilimi (ADC)
  Serial.print("Olcum (A0) = ");
  Serial.print(olcum, 3);
  Serial.println(" V");
  delay(1000);
}
`;
const KOK_SOL = KOK_START.replace(/    \/\/ GÖREV: Newton[^\n]*\n    dv = 0\.0;/, '    dv = f(v) / df(v);\n    v = v - dv;');
const KOK_SOL2 = KOK_SOL.replace('float v0 = 0.7; ', 'float v0 = 0.3; ');
const KOK_SOL3 = KOK_SOL.replace('float R = 1000.0; ', 'float R = 220.0;  ');

const vDiode = (x) => V(x, first(x, 'diode'));
const newtonOk = (x) => {
  const v = sn(x, 'Newton: Vd = ');
  return v != null && Math.abs(v - vDiode(x)) <= 0.001 && noError(x);
};
const newtonK = (x) => sn(x, 'Newton: Vd = [-\\d.]+ V, adim = ') ?? 0;

// ================================================================== 30.2 Gauss eleme
const R2K = [1, 2.2, 1, 4.7, 3.3, 2.2, 4.7]; // kΩ: R1..R7
/** Düğüm denklemleri G·v = i (kΩ, mS, mA) ve Gauss elemeyle çözümü */
export function nodal(r = R2K) {
  const [R1, R2, R3, R4, R5, R6, R7] = r;
  const A = [
    [1 / R1 + 1 / R2 + 1 / R4, -1 / R2, 0],
    [-1 / R2, 1 / R2 + 1 / R3 + 1 / R5, -1 / R3],
    [0, -1 / R3, 1 / R3 + 1 / R6 + 1 / R7],
  ];
  const b = [5 / R1, 0, 5 / R7];
  const G = A.map((row) => row.slice());
  for (let k = 0; k < 2; k++) {
    for (let i = k + 1; i < 3; i++) {
      const m = A[i][k] / A[k][k];
      for (let j = k; j < 3; j++) A[i][j] -= m * A[k][j];
      b[i] -= m * b[k];
    }
  }
  const v = [0, 0, 0];
  for (let i = 2; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < 3; j++) s -= A[i][j] * v[j];
    v[i] = s / A[i][i];
  }
  return { G, U: A, c: b, v };
}
const N2 = nodal();
const N2B = nodal([1, 2.2, 1, 4.7, 1, 2.2, 4.7]);

const GAUSS_START = `// 30.2 Gauss eleme ile düğüm gerilimleri:  G · v = i
// Dirençler kΩ, iletkenlikler mS, akımlar mA  →  gerilimler V
const float Vs = 5.0;
float R1 = 1.0;    // 5V – d1
float R2 = 2.2;    // d1 – d2
float R3 = 1.0;    // d2 – d3
float R4 = 4.7;    // d1 – GND
float R5 = 3.3;    // d2 – GND
float R6 = 2.2;    // d3 – GND
float R7 = 4.7;    // 5V – d3
const int N = 3;
float A[3][3];     // iletkenlik matrisi G
float b[3];        // kaynak akımları
float x[3];        // çözüm: düğüm gerilimleri

void kur() {       // her düğüm için KCL
  A[0][0] = 1 / R1 + 1 / R2 + 1 / R4;
  A[0][1] = -1 / R2;
  A[0][2] = 0.0;
  A[1][0] = -1 / R2;
  A[1][1] = 1 / R2 + 1 / R3 + 1 / R5;
  A[1][2] = -1 / R3;
  A[2][0] = 0.0;
  A[2][1] = -1 / R3;
  A[2][2] = 1 / R3 + 1 / R6 + 1 / R7;
  b[0] = Vs / R1;
  b[1] = 0.0;
  b[2] = Vs / R7;
}

void ileriEleme() {            // A → üst üçgen
  for (int k = 0; k < N - 1; k++) {
    for (int i = k + 1; i < N; i++) {
      float m = A[i][k] / A[k][k];        // çarpan (pivot: A[k][k])
      for (int j = k; j < N; j++) {
        A[i][j] = A[i][j] - m * A[k][j];
      }
      b[i] = b[i] - m * b[k];
    }
  }
}

void geriYerineKoyma() {
  // GÖREV: son satırdan başlayıp yukarı çık (i = N-1 … 0):
  //   s = b[i] − Σ A[i][j]·x[j]   (j = i+1 … N-1)
  //   x[i] = s / A[i][i]

}

void setup() {
  Serial.begin(9600);
  kur();
  ileriEleme();
  geriYerineKoyma();
  Serial.print("V1 = ");
  Serial.println(x[0], 3);
  Serial.print("V2 = ");
  Serial.println(x[1], 3);
  Serial.print("V3 = ");
  Serial.println(x[2], 3);
}

void loop() {                  // aynı düğümlerin ADC ölçümü
  Serial.print("Olcum: ");
  Serial.print(analogRead(A0) * 5.0 / 1023.0, 3);
  Serial.print(" ");
  Serial.print(analogRead(A1) * 5.0 / 1023.0, 3);
  Serial.print(" ");
  Serial.println(analogRead(A2) * 5.0 / 1023.0, 3);
  delay(1000);
}
`;
const GAUSS_SOL = GAUSS_START.replace(
  /  \/\/ GÖREV: son satırdan[\s\S]*?\n\n\}/,
  `  for (int i = N - 1; i >= 0; i--) {
    float s = b[i];
    for (int j = i + 1; j < N; j++) {
      s = s - A[i][j] * x[j];
    }
    x[i] = s / A[i][i];
  }
}`,
);
const GAUSS_SOL2 = GAUSS_SOL.replace('float R5 = 3.3; ', 'float R5 = 1.0; ');

const vm = (x, label) => V(x, byLabel(x, label));
const gaussOk = (x) => {
  const got = [sn(x, 'V1 = '), sn(x, 'V2 = '), sn(x, 'V3 = ')];
  const want = [vm(x, 'VM1'), vm(x, 'VM2'), vm(x, 'VM3')];
  return got.every((g, i) => g != null && want[i] > 0.1 && Math.abs(g - want[i]) <= 0.005) && noError(x);
};

const gaussFig = sketch(
  `${ARROW_DEF}${sym.battery(40, 95, '5 V')}${sym.wire([[40, 70], [40, 30], [70, 30]])}${sym.resistor(95, 30, 'R1')}${sym.dot(130, 30)}${sym.text(130, 20, 'd1', 'sk-p')}${sym.wire([[120, 30], [150, 30]])}${sym.resistor(175, 30, 'R2')}${sym.dot(210, 30)}${sym.text(210, 20, 'd2', 'sk-p')}${sym.wire([[200, 30], [230, 30]])}${sym.resistor(255, 30, 'R3')}${sym.dot(290, 30)}${sym.text(290, 20, 'd3', 'sk-p')}${sym.wire([[280, 30], [290, 30]])}${sym.wire([[130, 30], [130, 70]])}${sym.resistor(130, 95, 'R4', true)}${sym.wire([[130, 120], [130, 160]])}${sym.wire([[210, 30], [210, 70]])}${sym.resistor(210, 95, 'R5', true)}${sym.wire([[210, 120], [210, 160]])}${sym.wire([[290, 30], [290, 70]])}${sym.resistor(290, 95, 'R6', true)}${sym.wire([[290, 120], [290, 160]])}${sym.wire([[40, 120], [40, 160], [370, 160]])}${sym.wire([[290, 30], [320, 30]])}${sym.resistor(345, 30, 'R7')}${sym.wire([[370, 30], [385, 30]])}${sym.text(392, 34, '5 V', 'sk-t', 'start')}${sym.ground(210, 160)}`,
  430,
  185,
);

// ================================================================== 30.3 sayısal integral
const trapSin = (n) => {
  let s = 0;
  for (let i = 1; i < n; i++) s += Math.sin((i * Math.PI) / n);
  return (s * Math.PI) / n;
};
const simpSin = (n) => {
  let s = 0;
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * Math.sin((i * Math.PI) / n);
  return (s * Math.PI) / n / 3;
};
const rmsOf = (amp, off = 2.5) => Math.sqrt(off * off + (amp * amp) / 2);

const INT_START = `// 30.3 Sayısal integral: yamuk ve Simpson kuralı
// 1) Sınama:  ∫ sin x dx  (0 … π) = 2      2) A0'daki sinyalin ortalaması ve RMS'i
int NA = 4;                  // sınama integralinde aralık sayısı (çift)
float g[65];
const int N = 20;            // örnekleme: 20 aralık = 21 örnek
const float T = 0.02;        // pencere süresi (s) = 50 Hz'in bir periyodu
float v[21];                 // örnekler (V)
float v2[21];                // örneklerin karesi

// y[0..n]: n aralık, adım h
float yamuk(float y[], int n, float h) {
  float s = (y[0] + y[n]) / 2.0;
  for (int i = 1; i < n; i++) {
    s = s + y[i];
  }
  return s * h;
}

float simpson(float y[], int n, float h) {
  // GÖREV: (h/3)·[ y0 + 4·(tek indisliler) + 2·(çift indisliler) + yn ]
  return 0.0;
}

void ornekle() {             // 1 ms aralıkla N+1 örnek
  unsigned long t0 = micros();
  for (int i = 0; i <= N; i++) {
    while (micros() - t0 < i * 1000UL) { }
    v[i] = analogRead(A0) * 5.0 / 1023.0;
    v2[i] = v[i] * v[i];
  }
}

void setup() {
  Serial.begin(9600);
  float hA = 3.14159265 / NA;
  for (int i = 0; i <= NA; i++) {
    g[i] = sin(i * hA);
  }
  Serial.print("Yamuk(");
  Serial.print(NA);
  Serial.print(") = ");
  Serial.println(yamuk(g, NA, hA), 5);
  Serial.print("Simpson(");
  Serial.print(NA);
  Serial.print(") = ");
  Serial.println(simpson(g, NA, hA), 5);
}

void loop() {
  ornekle();
  float h = T / N;
  float ort = yamuk(v, N, h) / T;              // (1/T)·∫ v dt
  float rms = sqrt(simpson(v2, N, h) / T);     // √[(1/T)·∫ v² dt]
  Serial.print("Ort = ");
  Serial.print(ort, 3);
  Serial.print(" V, RMS = ");
  Serial.print(rms, 3);
  Serial.println(" V");
  delay(300);
}
`;
const INT_SOL = INT_START.replace(
  /  \/\/ GÖREV: \(h\/3\)[^\n]*\n  return 0\.0;/,
  `  float s = y[0] + y[n];
  for (int i = 1; i < n; i++) {
    if (i % 2 == 1) {
      s = s + 4.0 * y[i];
    } else {
      s = s + 2.0 * y[i];
    }
  }
  return s * h / 3.0;`,
);
const INT_SOL2 = INT_SOL.replace('int NA = 4; ', 'int NA = 8; ');

const fg = (x) => first(x, 'funcgen');
const rmsOk = (x) => {
  const r = sn(x, 'RMS = ');
  const m = meter(x, 'vac');
  return r != null && m != null && m > 0.5 && Math.abs(r - m) <= 0.01 * m && noError(x);
};

// ================================================================== 30.4 diferansiyel denklem
const eulerV = (h, tEnd, tau) => {
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) v += (h * (5 - v)) / tau;
  return v;
};
export const rk4V = (h, tEnd, tau) => {
  const f = (v) => (5 - v) / tau;
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) {
    const k1 = f(v);
    const k2 = f(v + (h * k1) / 2);
    const k3 = f(v + (h * k2) / 2);
    const k4 = f(v + h * k3);
    v += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
  }
  return v;
};
const exactV = (t, tau) => 5 * (1 - Math.exp(-t / tau));

const ODE_START = `// 30.4 RC devresinin sayısal çözümü:  dv/dt = (Vs − v) / (R·C),  v(0) = 0
const float Vs = 5.0;
float R = 10000.0;       // ohm
float C = 0.00001;       // farad (10 µF)
float adim = 0.05;       // h: zaman adımı (s)
float tSon = 0.1;        // çözümün istendiği an (s)

float turev(float v) {   // f(v) = dv/dt
  return (Vs - v) / (R * C);
}

float euler() {
  float v = 0.0;
  int n = round(tSon / adim);
  for (int i = 0; i < n; i++) {
    v = v + adim * turev(v);
  }
  return v;
}

float rk4() {
  float v = 0.0;
  int n = round(tSon / adim);
  for (int i = 0; i < n; i++) {
    // GÖREV: k1 = f(v), k2 = f(v + h·k1/2), k3 = f(v + h·k2/2), k4 = f(v + h·k3)
    //        v = v + h·(k1 + 2·k2 + 2·k3 + k4)/6
  }
  return v;
}

void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  Serial.print("h = ");
  Serial.print(adim, 4);
  Serial.print(" s, tau = ");
  Serial.print(R * C, 4);
  Serial.println(" s");
  float ve = euler();
  Serial.print("Euler: v = ");
  Serial.print(ve, 4);
  Serial.println(" V");
  float vr = rk4();
  Serial.print("RK4: v = ");
  Serial.print(vr, 4);
  Serial.println(" V");
  Serial.print("Tam: v = ");
  Serial.print(Vs * (1.0 - exp(-tSon / (R * C))), 4);
  Serial.println(" V");
}

void loop() {                  // aynı deneyi gerçek devrede yap
  digitalWrite(9, LOW);        // kondansatörü boşalt
  delay(2000);
  digitalWrite(9, HIGH);       // basamak girişi
  delay(tSon * 1000);
  float olcum = analogRead(A0) * 5.0 / 1023.0;
  Serial.print("Olcum: v = ");
  Serial.print(olcum, 3);
  Serial.println(" V");
}
`;
const ODE_SOL_RK = ODE_START.replace(
  /    \/\/ GÖREV: k1 = f\(v\)[^\n]*\n[^\n]*\n/,
  `    float k1 = turev(v);
    float k2 = turev(v + adim * k1 / 2.0);
    float k3 = turev(v + adim * k2 / 2.0);
    float k4 = turev(v + adim * k3);
    v = v + adim * (k1 + 2.0 * k2 + 2.0 * k3 + k4) / 6.0;
`,
);
const ODE_SOL_H = ODE_START.replace('float adim = 0.05; ', 'float adim = 0.001;');
const ODE_SOL_UNST = ODE_START.replace('float adim = 0.05; ', 'float adim = 0.25; ').replace('float tSon = 0.1; ', 'float tSon = 1.0; ');
const ODE_SOL_R = ODE_SOL_RK.replace('float R = 10000.0; ', 'float R = 22000.0; ');

const tauOf = (x) => resOf(x, 'R') * (byLabel(x, 'C')?.props.capacitance ?? 0) * 1e-6;
const tSonOf = (x) => codeVal(x, 'tSon') ?? 0.1;

// ================================================================== 30.5 eğri uydurma
const ntcOhm = (t) => 10000 * Math.exp(3950 * (1 / (t + 273.15) - 1 / 298.15));
// 0,05 Ω: kartın 5 V ucunun iç direnci (25 °C'de 511,5 sınırındaki yuvarlamayı belirler)
export const adcOf = (t) => Math.round((1023 * 10000) / (ntcOhm(t) + 10000.05));
const TK = [20, 25, 30, 35, 40];
const AK = TK.map(adcOf);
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
  return { a, b: yo - a * xo, xo, yo };
}
const FIT = lsq(AK, TK);
const lineT = (adc) => FIT.a * adc + FIT.b;
const interpT = (adc) => {
  let i = 0;
  while (i < TK.length - 2 && adc > AK[i + 1]) i++;
  return TK[i] + ((TK[i + 1] - TK[i]) * (adc - AK[i])) / (AK[i + 1] - AK[i]);
};

const FIT_START = `// 30.5 Eğri uydurma: NTC sıcaklık sensörünün kalibrasyonu
const int M = 5;
float Tk[5] = {${TK.join(', ')}};       // kalibrasyon sıcaklıkları (°C)
float Ak[5] = {${AK.join(', ')}};  // o sıcaklıklarda okunan ADC değerleri
float X[5];
float Y[5];
float egim = 0.0;        // ekk() sonucu:  y = egim·x + kesim
float kesim = 0.0;
float a1 = 0.0;          // doğru modeli:  T = a1·ADC + b1
float b1 = 0.0;
float B = 0.0;           // Beta modeli:   ln R = B·(1/T) + c0   (T kelvin)
float c0 = 0.0;

// En küçük kareler doğrusu (ortalamadan sapmalarla)
void ekk(float x[], float y[], int n) {
  float xo = 0.0;
  float yo = 0.0;
  for (int i = 0; i < n; i++) {
    xo = xo + x[i] / n;
    yo = yo + y[i] / n;
  }
  float Sxy = 0.0;
  float Sxx = 0.0;
  // GÖREV 1: Sxy = Σ (x[i]−xo)·(y[i]−yo),  Sxx = Σ (x[i]−xo)²
  //          egim = Sxy / Sxx;   kesim = yo − egim·xo;
  egim = 0.0;
  kesim = 0.0;
}

float interp(float adc) {    // tablo noktaları arasında doğrusal interpolasyon
  int i = 0;
  while (i < M - 2 && adc > Ak[i + 1]) {
    i++;
  }
  return Tk[i] + (Tk[i + 1] - Tk[i]) * (adc - Ak[i]) / (Ak[i + 1] - Ak[i]);
}

void setup() {
  Serial.begin(9600);
  ekk(Ak, Tk, M);
  a1 = egim;
  b1 = kesim;
  Serial.print("Dogru: a1 = ");
  Serial.print(a1, 5);
  Serial.print(", b1 = ");
  Serial.println(b1, 3);
  // GÖREV 2: doğrusallaştır →  X[i] = 1/(Tk[i] + 273.15),  Y[i] = log(R_NTC)
  //          R_NTC = 10000·(1023/Ak[i] − 1);  ekk(X, Y, M);  B = egim;  c0 = kesim;

  Serial.print("Beta: B = ");
  Serial.print(B, 1);
  Serial.print(", c0 = ");
  Serial.println(c0, 3);
}

void loop() {
  int adc = analogRead(A0);
  float Td = a1 * adc + b1;
  float Tb = 0.0;
  if (B > 0) {
    float lnR = log(10000.0 * (1023.0 / adc - 1.0));
    Tb = B / (lnR - c0) - 273.15;
  }
  Serial.print("ADC = ");
  Serial.print(adc);
  Serial.print(", T_interp = ");
  Serial.print(interp(adc));
  Serial.print(", T_dogru = ");
  Serial.print(Td);
  Serial.print(", T_beta = ");
  Serial.println(Tb);
  delay(500);
}
`;
const FIT_SOL = FIT_START.replace(
  /  \/\/ GÖREV 1: Sxy[^\n]*\n[^\n]*\n  egim = 0\.0;\n  kesim = 0\.0;/,
  `  for (int i = 0; i < n; i++) {
    Sxy = Sxy + (x[i] - xo) * (y[i] - yo);
    Sxx = Sxx + (x[i] - xo) * (x[i] - xo);
  }
  egim = Sxy / Sxx;
  kesim = yo - egim * xo;`,
);
const FIT_SOL2 = FIT_SOL.replace(
  /  \/\/ GÖREV 2: doğrusallaştır[^\n]*\n[^\n]*\n\n/,
  `  for (int i = 0; i < M; i++) {
    X[i] = 1.0 / (Tk[i] + 273.15);
    Y[i] = log(10000.0 * (1023.0 / Ak[i] - 1.0));
  }
  ekk(X, Y, M);
  B = egim;
  c0 = kesim;
`,
);

const ntcT = (x) => first(x, 'ntc')?.props.temperature ?? 0;
const tDogru = (x) => sn(x, 'T_dogru = ');
const tBeta = (x) => sn(x, 'T_beta = ');

// ================================================================== konu anlatımı: örneklerin sayıları (hepsi kodla hesaplanır)
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** 4,3·10⁻⁸ biçimi */
const sci = (v, d = 2) => {
  const [m, e] = v.toExponential(d).split('e');
  return `${m.replace('.', ',').replace('-', '−')}·10${String(Number(e)).replace(/[-\d]/g, (c) => SUP[c])}`;
};
const lg = (e) => Math.log10(Math.max(Math.abs(e), 1e-15));

// ---- 30.1 kök bulma
const newtonTrace = (R, v0, n) => {
  const out = [];
  let v = v0;
  for (let k = 0; k < n; k++) {
    const a = fD(v, R);
    const b = dfD(v, R);
    out.push({ v, f: a, d: b, dv: a / b });
    v -= a / b;
  }
  return out;
};
const bisTrace = (R, a, b, n) => {
  const out = [];
  for (let k = 1; k <= n; k++) {
    const c = (a + b) / 2;
    const s = fD(c, R);
    out.push({ k, a, b, c, s });
    if (s > 0) b = c;
    else a = c;
  }
  return out;
};
/** Korumalı Newton (Newton adımı aralıktan kaçarsa ikiye bölme): adım sayısı */
const guardedK = (R, a, b, v) => {
  for (let k = 0; k < 50; k++) {
    const fv = fD(v, R);
    if (fv > 0) b = v;
    else a = v;
    let y = v - fv / dfD(v, R);
    if (y <= a || y >= b) y = (a + b) / 2;
    if (Math.abs(y - v) < 1e-6) return { k: k + 1, v: y };
    v = y;
  }
  return { k: 50, v };
};
const K_R = 470;
const K_ROOT = newtonD(K_R).v;
const K_NT = newtonTrace(K_R, 0.7, 6);
const K_BT = bisTrace(K_R, 0.5, 0.7, 5);
const K_E = K_NT.map((r) => r.v - K_ROOT); // e_k = v_k − v*
const K_C = (IS / NVT / NVT) * Math.exp(K_ROOT / NVT) / (2 * dfD(K_ROOT, K_R)); // f″/(2f′) kökte
const K_N23 = Math.ceil(Math.log2(5 / 1e-6));
const K_V1 = 0.1 - fD(0.1, 1000) / dfD(0.1, 1000); // v0 = 0,1 V'tan ilk Newton adımı
const K_K01 = newtonD(1000, 0.1).k;
const K_EST = Math.round((K_V1 - VD1) / NVT);
const K_G = guardedK(1000, 0, 1, 0.1);
const K_FIG_B = bisTrace(1000, 0, 1, 20).map((r) => [r.k, lg(r.c - VD1)]);
const K_FIG_N = newtonTrace(1000, 0.7, 9).map((r, k) => [k, lg(r.v - VD1)]).filter((q, i, a) => i === 0 || a[i - 1][1] > -14);
const K_VCRIT = NVT * Math.log(NVT / (Math.SQRT2 * IS));
const K_GUARD = `// Korumalı Newton: Newton adımı [a, b] dışına kaçarsa ikiye bölmeye düş
float guvenliNewton(float a, float b, float v) {
  for (int k = 0; k < 50; k++) {
    float fv = f(v);
    if (fv > 0) {
      b = v;                     // kök v'nin solunda
    } else {
      a = v;                     // kök v'nin sağında
    }
    float yeni = v - fv / df(v);
    if (yeni <= a || yeni >= b) {
      yeni = (a + b) / 2.0;      // teğet aralıktan kaçtı: ikiye böl
    }
    if (fabs(yeni - v) < 0.000001) {
      return yeni;
    }
    v = yeni;
  }
  return v;
}`;
const tangentFig = (() => {
  const R = 1000;
  const t = newtonTrace(R, 0.7, 2);
  const mA = (v) => 1000 * fD(v, R);
  return plot({
    series: [
      { fn: mA, label: 'f(v) (mA)' },
      { pts: [[t[0].v - t[0].dv, 0], [t[0].v, mA(t[0].v)]], label: 'v₀’daki teğet', dash: true },
      { pts: [[t[1].v - t[1].dv, 0], [t[1].v, mA(t[1].v)]], label: 'v₁’deki teğet', dash: true },
    ],
    x0: 0.55,
    x1: 0.71,
    y0: -10,
    y1: 80,
    xlabel: 'v (V)',
    ylabel: 'f(v) (mA)',
    hlines: [{ y: 0 }],
    marks: [
      { x: t[0].v, y: mA(t[0].v), label: 'v₀' },
      { x: t[1].v, y: mA(t[1].v), label: 'v₁' },
      { x: t[1].v - t[1].dv, y: 0, label: 'v₂' },
    ],
  });
})();
const convFig = plot({
  series: [
    { pts: K_FIG_B, label: 'İkiye bölme' },
    { pts: K_FIG_N, label: 'Newton (v₀ = 0,7 V)' },
  ],
  x0: 0,
  x1: 20,
  y0: -15,
  y1: 0,
  xlabel: 'adım k',
  ylabel: 'log₁₀ |v_k − v*|',
  ticksY: [-15, -12, -9, -6, -3, 0],
});

// ---- 30.2 Gauss eleme
// Örnek 1: 9 V → 1 kΩ → d1; d1–GND 3 kΩ; d1–d2 2 kΩ; d2–GND 6 kΩ
const G_A = [[1 / 1 + 1 / 2 + 1 / 3, -1 / 2], [-1 / 2, 1 / 2 + 1 / 6]];
const G_B = [9, 0];
const G_M = G_A[1][0] / G_A[0][0];
const G_U22 = G_A[1][1] - G_M * G_A[0][1];
const G_C2 = G_B[1] - G_M * G_B[0];
const G_X2 = G_C2 / G_U22;
const G_X1 = (G_B[0] - G_A[0][1] * G_X2) / G_A[0][0];
/** Kısmi pivotlamalı Gauss (3×3 örnek için iz tutar) */
function gaussPiv(A0, b0) {
  const A = A0.map((r) => r.slice());
  const b = b0.slice();
  const n = b.length;
  const log = [];
  for (let k = 0; k < n - 1; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(A[i][k]) > Math.abs(A[p][k])) p = i;
    if (p !== k) {
      [A[p], A[k]] = [A[k], A[p]];
      [b[p], b[k]] = [b[k], b[p]];
    }
    const ms = [];
    for (let i = k + 1; i < n; i++) {
      const m = A[i][k] / A[k][k];
      ms.push(m);
      for (let j = k; j < n; j++) A[i][j] -= m * A[k][j];
      b[i] -= m * b[k];
    }
    log.push({ k, p, ms, A: A.map((r) => r.slice()), b: b.slice() });
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return { log, x, U: A, c: b };
}
const nf = (v) => String(+v.toFixed(3)).replace('.', ',');
const rowS = (r, b) => `[${r.map(nf).join('; ')} | ${nf(b)}]`;
const P_A = [[0, 2, 1], [1, 1, 1], [2, 1, 3]];
const P_B = [7, 6, 13];
const P = gaussPiv(P_A, P_B);
// Örnek 3: ε pivotu
const EPS = 1e-20;
const NP_Y = (2 - 1 / EPS) / (1 - 1 / EPS);
const NP_X = (1 - NP_Y) / EPS;
const WP_Y = (1 - EPS * 2) / (1 - EPS);
const WP_X = 2 - WP_Y;
const opRows = [3, 10, 100, 1000].map((n) => [String(n), String(Math.round(n ** 3 / 3)), String(Math.round((n * n) / 2)), n === 3 ? 'el hesabı' : n === 10 ? 'küçük devre' : n === 100 ? 'orta boy devre' : 'büyük devre (seyrek yöntem gerekir)']);
const cell = (x, y, s, hl) => `${hl ? `<rect x="${x - 11}" y="${y - 12}" width="22" height="17" rx="3" style="fill:var(--accent);opacity:.25"/>` : ''}${sym.text(x, y, s, 'sk-t')}`;
const matSk = (ox, pat, title, hlCell) => {
  let s = `${sym.text(ox + 30, 22, title, 'sk-p')}<path class="sk-s" d="M${ox - 8} 34 h-4 v66 h4 M${ox + 68} 34 h4 v66 h-4"/>`;
  pat.forEach((row, i) => row.forEach((c, j) => (s += cell(ox + j * 30, 52 + i * 22, c, hlCell && hlCell[0] === i && hlCell[1] === j))));
  return s;
};
const elimFig = sketch(
  `${ARROW_DEF}${matSk(25, [['×', '×', '×'], ['×', '×', '×'], ['×', '×', '×']], 'başlangıç', [0, 0])}${sym.arrow(105, 70, 135, 70, 'k = 0')}${matSk(150, [['×', '×', '×'], ['0', '×', '×'], ['0', '×', '×']], '1. sütun', [1, 1])}${sym.arrow(230, 70, 260, 70, 'k = 1')}${matSk(275, [['×', '×', '×'], ['0', '×', '×'], ['0', '0', '×']], 'üst üçgen')}${sym.text(190, 135, 'vurgulu kutu: sıradaki pivot A[k][k]', 'sk-p')}`,
  380,
  150,
);
const PIV_CODE = `void pivotla(int k) {       // k. sütunda |A[i][k]| en büyük satırı k. satıra al
  int p = k;
  for (int i = k + 1; i < N; i++) {
    if (fabs(A[i][k]) > fabs(A[p][k])) {
      p = i;
    }
  }
  if (p != k) {               // satırları (sağ taraf dahil) değiş tokuş et
    for (int j = 0; j < N; j++) {
      float t = A[k][j];
      A[k][j] = A[p][j];
      A[p][j] = t;
    }
    float t = b[k];
    b[k] = b[p];
    b[p] = t;
  }
}
// ileriEleme() içinde, k döngüsünün başında:  pivotla(k);`;

// ---- 30.3 sayısal integral
const I_T2 = 0.5 * (1 / 2 + Math.exp(0.5) + Math.E / 2);
const I_S2 = (0.5 / 3) * (1 + 4 * Math.exp(0.5) + Math.E);
const I_EX = Math.E - 1;
const I_N = Math.ceil(Math.PI ** 1.5 / Math.sqrt(12e-4));
const I_NERR = 2 - trapSin(I_N);
const I_RMS8 = (() => {
  const v = Array.from({ length: 9 }, (_, i) => 1 + 3 * Math.sin((2 * Math.PI * i) / 8));
  let s = (v[0] ** 2 + v[8] ** 2) / 2;
  for (let i = 1; i < 8; i++) s += v[i] ** 2;
  return { v, rms: Math.sqrt(s / 8) };
})();
const I_NS = (() => {
  let n = 2;
  while (simpSin(n) - 2 >= 1e-4) n += 2;
  return n;
})();
const I_RICH = (4 * trapSin(16) - trapSin(8)) / 3;
const convI = plot({
  series: [
    { pts: [2, 4, 8, 16, 32, 64].map((n) => [Math.log10(n), lg(2 - trapSin(n))]), label: 'Yamuk (eğim −2)' },
    { pts: [2, 4, 8, 16, 32, 64].map((n) => [Math.log10(n), lg(simpSin(n) - 2)]), label: 'Simpson (eğim −4)' },
  ],
  x0: 0.2,
  x1: 1.9,
  y0: -9,
  y1: 0,
  xlabel: 'log₁₀ n',
  ylabel: 'log₁₀ |hata|',
  ticksX: [0.3, 0.6, 0.9, 1.2, 1.5, 1.8],
});
const simpFig = plot({
  series: [
    { fn: (q) => Math.sin(q), label: 'sin x' },
    { fn: (q) => (4 * q * (Math.PI - q)) / Math.PI ** 2, label: 'parabol (n = 2)', dash: true },
  ],
  x0: 0,
  x1: Math.PI,
  y0: 0,
  y1: 1.2,
  xlabel: 'x (rad)',
  ylabel: 'f(x)',
  ticksX: [0, 0.785, 1.571, 2.356, 3.142],
  marks: [{ x: 0, y: 0 }, { x: Math.PI / 2, y: 1 }, { x: Math.PI, y: 0 }],
});

// ---- 30.4 diferansiyel denklem
const E_FE = eulerV(0.025, 0.1, 0.1);
const E_EX = exactV(0.1, 0.1);
const beV = (h, tEnd, tau) => {
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) v = (v + (h / tau) * 5) / (1 + h / tau);
  return v;
};
const E_BE = beV(0.25, 1, 0.1);
const E_RK1 = rk4V(0.1, 0.1, 0.1);
/** Simülatörün kondansatör ayrıklaştırması (src/parts/basic.js gearCoef/gearCommit): ilk iki adım geri Euler, sonra BDF2 */
const gearV = (h, tEnd, tau, bdf2 = true) => {
  let x1 = 0;
  let x2 = 0;
  let n2 = false;
  let v = 0;
  for (let i = 0; i < Math.round(tEnd / h); i++) {
    const [a, hc] = bdf2 && n2 ? [1.5, 2 * x1 - 0.5 * x2] : [1, x1];
    v = (hc / h + 5 / tau) / (a / h + 1 / tau);
    x2 = x1;
    x1 = v;
    n2 = i >= 1;
  }
  return v;
};
const E_G2 = gearV(5e-4, 0.1, 0.1) - E_EX;
const E_G1 = gearV(5e-4, 0.1, 0.1, false) - E_EX;
const E_GR = E_G2 / (gearV(2.5e-4, 0.1, 0.1) - E_EX); // h yarıya inince hata oranı
const ampFig = plot({
  series: [
    { fn: (q) => Math.abs(1 - q), label: 'ileri Euler |1 − x|' },
    { fn: (q) => 1 / (1 + q), label: 'geri Euler 1/(1 + x)' },
    { fn: (q) => Math.abs(1 - q + (q * q) / 2 - q ** 3 / 6 + q ** 4 / 24), label: 'RK4' },
    { fn: (q) => Math.exp(-q), label: 'tam: e^(−x)', dash: true },
  ],
  x0: 0,
  x1: 3,
  y0: 0,
  y1: 2,
  xlabel: 'x = h/τ',
  ylabel: '|hata çarpanı|',
  hlines: [{ y: 1, label: 'kararlılık sınırı' }],
});
const compFig = sketch(
  `${ARROW_DEF}${sym.wire([[30, 40], [30, 60]])}${sym.cap(30, 85, 'C', true)}${sym.wire([[30, 110], [30, 130]])}${sym.text(30, 30, 'a', 'sk-p')}${sym.text(30, 146, 'b', 'sk-p')}${sym.arrow(80, 85, 130, 85, 'her adımda')}${sym.wire([[180, 40], [300, 40]])}${sym.wire([[180, 130], [300, 130]])}${sym.wire([[200, 40], [200, 60]])}${sym.resistor(200, 85, 'G = a·C/h', true)}${sym.wire([[200, 110], [200, 130]])}${sym.wire([[290, 40], [290, 70]])}<circle class="sk-s" cx="290" cy="85" r="14"/>${sym.arrow(290, 95, 290, 75)}${sym.wire([[290, 100], [290, 130]])}${sym.text(312, 89, 'I_geç', 'sk-t', 'start')}${sym.text(240, 30, 'a', 'sk-p')}${sym.text(240, 146, 'b', 'sk-p')}`,
  380,
  155,
);

// ---- 30.5 eğri uydurma
const F_X = [0, 1, 2, 3];
const F_Y = [1, 3, 4, 8];
const F1 = lsq(F_X, F_Y);
const F_S = F_X.reduce((s, x, i) => s + (F_Y[i] - F1.a * x - F1.b) ** 2, 0);
const F_A27 = adcOf(27);
const F_T27 = interpT(F_A27);
const rNtc = (adc) => 10000 * (1023 / adc - 1);
const F_B2 = Math.log(rNtc(AK[0]) / rNtc(AK[4])) / (1 / (TK[0] + 273.15) - 1 / (TK[4] + 273.15));
// 32 bit float yok olma: ders kitabı formülü ile ortalamadan sapma formülü (Beta verisi)
const F_XB = TK.map((t) => 1 / (t + 273.15));
const F_YB = AK.map((a) => Math.log(rNtc(a)));
const f32 = Math.fround;
const F_NAIVE = (() => {
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < 5; i++) {
    sx = f32(sx + f32(F_XB[i]));
    sy = f32(sy + f32(F_YB[i]));
    sxx = f32(sxx + f32(f32(F_XB[i]) * f32(F_XB[i])));
    sxy = f32(sxy + f32(f32(F_XB[i]) * f32(F_YB[i])));
  }
  const big = f32(5 * sxx);
  const den = f32(big - f32(sx * sx));
  return { big, den, a: f32(f32(5 * sxy) - f32(sx * sy)) / den };
})();
const F_CENT32 = (() => {
  let xo = 0;
  let yo = 0;
  for (let i = 0; i < 5; i++) {
    xo = f32(xo + f32(f32(F_XB[i]) / 5));
    yo = f32(yo + f32(f32(F_YB[i]) / 5));
  }
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < 5; i++) {
    const dx = f32(f32(F_XB[i]) - xo);
    const dy = f32(f32(F_YB[i]) - yo);
    sxy = f32(sxy + f32(dx * dy));
    sxx = f32(sxx + f32(dx * dx));
  }
  return sxy / sxx;
})();
const F_B64 = lsq(F_XB, F_YB).a;
const F_LOST = Math.log10(F_NAIVE.big / F_NAIVE.den);
const residFig = plot({
  series: [{ pts: Array.from({ length: 41 }, (_, i) => [i * 2, lineT(adcOf(i * 2)) - i * 2]), label: 'doğru modelinin hatası' }],
  x0: 0,
  x1: 80,
  y0: -20,
  y1: 4,
  xlabel: 'gerçek T (°C)',
  ylabel: 'T_dogru − T (°C)',
  hlines: [{ y: 0 }],
  vlines: [{ x: 20 }, { x: 40 }],
  marks: TK.map((t) => ({ x: t, y: lineT(adcOf(t)) - t })),
});

export const L30 = [
  // ------------------------------------------------------------------ 30.1
  {
    id: 'l30-kok',
    level: 30,
    title: '30.1 Kök bulma: ikiye bölme ve Newton–Raphson',
    tagline: 'Diyotun çalışma noktasını programla bul',
    duration: '40 dk',
    parts: ['Arduino Uno', 'Diyot (1N4007)', 'Direnç 1 kΩ', 'Voltmetre', 'Seri monitör'],
    goals: ['Doğrusal olmayan bir devre denklemini f(v) = 0 biçiminde yazmak', 'İkiye bölme yönteminin adım sayısını önceden hesaplamak', 'Newton–Raphson adımını kodlamak ve yakınsama hızını ikiye bölmeyle karşılaştırmak', 'Başlangıç tahmininin yakınsamaya etkisini görmek'],
    theory: [
      { h: 'Neden kök bulma?' },
      { box: 'life', text: 'Bu uygulamada diyot ya da transistör içeren her devre, ekranda bir sayı görünmeden önce bir **kök bulma** probleminden geçer. Güneş panelinin en büyük güç noktasını arayan şarj denetleyicisi de aynı işi yapar: f(x) = 0’ı sağlayan x’i arar.' },
      { p: 'Seri diyot–direnç devresinde KVL: **Vs = I·R + V_d**. Diyot akımı Shockley denklemiyle verilir; akımı yerine koyunca bilinmeyen V_d hem üstelin içinde hem dışında kalır. Bu **aşkın (transandant)** denklemin temel fonksiyonlarla yazılmış kapalı çözümü yoktur (tek diyotlu bu özel devre Lambert W adlı özel fonksiyonla yazılabilir, ama ikinci bir diyot ya da transistör eklenince o yol da kapanır); kökü sayısal yöntemle aranır. Devre simülatörleri (SPICE ve bu uygulama) her zaman adımında tam olarak bunu yapar.' },
      { p: 'Denklemi **f(v) = 0** biçimine getirmek ilk adımdır: f, “diyottan geçen akım eksi dirençten gelen akım” yani düğümdeki **KCL artığıdır**. Kökte artık sıfırdır; v kökten büyükse diyot fazla akım çeker ve f > 0, küçükse f < 0 olur. f’nin işareti bize kökün hangi tarafta kaldığını söyler; ikiye bölme bu bilgiyi, Newton ise ek olarak eğimi kullanır.' },
      { formula: 'f(v) = I_s·(e^(v / nV_T) − 1) − (V_s − v) / R = 0', where: `1N4007 modeli: I_s = ${IS.toExponential(2).replace('.', ',')} A, n = 1,9, V_T = 25,85 mV → nV_T = 49,115 mV. V_s = 5 V, R = 1 kΩ.` },
      {
        fig: plot({
          series: [
            { fn: (v) => IS * (Math.exp(v / NVT) - 1) * 1000, label: 'Diyot: I_s(e^(v/nV_T) − 1)' },
            { fn: (v) => 5 - v, label: 'Yük doğrusu: (V_s − v)/R' },
          ],
          x0: 0,
          x1: 1,
          y0: 0,
          y1: 8,
          xlabel: 'v (V)',
          ylabel: 'I (mA)',
          marks: [{ x: VD1, y: 5 - VD1, label: `Q: ${fmt(VD1, 3)} V` }],
        }),
        caption: 'Çalışma noktası Q, diyot eğrisi ile yük doğrusunun kesişimidir: f(v) = 0 tam bu noktada sağlanır.',
      },
      { h: 'İkiye bölme (bisection)' },
      { p: 'f sürekli ve f(a)·f(b) < 0 ise [a, b] içinde en az bir kök vardır. Aralığın ortası c hesaplanır; f(c)’nin işaretine göre kökü içeren yarı tutulur. Her adımda aralık **yarıya** iner: yöntem asla ıraksamaz ama yavaştır (doğrusal yakınsama).' },
      { p: '**Neden çalışır?** Ara değer teoremi: sürekli bir fonksiyon negatiften pozitife geçerken sıfırdan geçmek zorundadır. n adım sonra genişlik (b − a)/2ⁿ olur; bunu ε’dan küçük yapmak aşağıdaki koşulu verir. Adım sayısı fonksiyonun biçimine bağlı değildir, önceden kesin bilinir.' },
      { formula: 'n ≥ log₂((b − a) / ε)', where: 'ε: istenen aralık genişliği. [0, 1] V aralığını 1 mV’a indirmek için n = log₂(1000) = 9,97 → 10 adım; her adım yaklaşık bir ikilik basamak (bit) kazandırır.' },
      {
        example: {
          title: 'Örnek 1: R = 470 Ω için ikiye bölme',
          q: 'Diyot 470 Ω üzerinden 5 V’a bağlı. Kökü [0,5; 0,7] V aralığında ikiye bölmeyle ara: ilk beş adımda aralık nasıl daralır? [0; 5] V aralığından 1 µV duyarlığa kaç adımda inilir?',
          given: ['f(v) = I_s·(e^(v/nV_T) − 1) − (5 − v)/470', `I_s = ${sci(IS)} A, nV_T = 49,115 mV`],
          steps: [
            `Başlangıç: f(0,5) = ${sci(fD(0.5, K_R))} A < 0 ve f(0,7) = ${sci(fD(0.7, K_R))} A > 0. İşaret değişiyor, kök aralıkta.`,
            ...K_BT.slice(0, 3).map((r) => `k = ${r.k}: c = ${fmt(r.c, 5)} V, f(c) ${r.s > 0 ? '> 0 → b = c' : '< 0 → a = c'}.`),
            `k = 4 ve 5 aynı biçimde sürer. Beş adım sonra aralık 0,2 V / 2⁵ = ${fmt(6.25, 2)} mV genişliğinde: kök [${fmt(K_BT[4].s > 0 ? K_BT[4].a : K_BT[4].c, 5)}; ${fmt(K_BT[4].s > 0 ? K_BT[4].c : K_BT[4].b, 5)}] V içinde.`,
            `[0; 5] V’tan 1 µV’a: n ≥ log₂(5 / 10⁻⁶) = ${fmt(Math.log2(5e6), 2)} → ${K_N23} adım.`,
          ],
          result: `Gerçek kök ${fmt(K_ROOT, 4)} V. 5 V’luk aralıktan 1 µV’a ${K_N23} adımda, fonksiyon ne olursa olsun garantili inilir.`,
          verify: [K_N23, 23, 0],
        },
      },
      { h: 'Newton–Raphson' },
      { p: 'f, bulunulan noktada teğetiyle değiştirilir ve teğetin sıfırı yeni tahmin olur. Köke yakınken hata her adımda **karesiyle** küçülür (ikinci dereceden yakınsama): doğru basamak sayısı her adımda yaklaşık ikiye katlanır.' },
      { p: '**Türetme:** Taylor açılımı f(v_k + δ) ≈ f(v_k) + f′(v_k)·δ der. Sağ tarafı sıfır yapan düzeltme δ = −f(v_k)/f′(v_k)’dir. Bu, eğriyi v_k’daki teğet doğrusuyla değiştirmek demektir. Teğetin yerine kiriş (iki noktadan geçen doğru) konursa türev gerekmez: kiriş (secant) yöntemi.' },
      { formula: 'v_(k+1) = v_k − f(v_k) / f′(v_k)        f′(v) = (I_s / nV_T)·e^(v / nV_T) + 1/R', where: 'Durdurma ölçütü: |v_(k+1) − v_k| < ε (kodda 1 µV).' },
      { fig: tangentFig, caption: 'R = 1 kΩ, v₀ = 0,7 V: teğet ekseni v₁’de keser, v₁’deki teğet v₂’de. f dışbükey (konveks) olduğu ve v₀ kökün sağında kaldığı için teğetler kökü hiç aşmaz: tahminler hep sağdan iner.' },
      { p: `**Neden karesel?** Taylor’u kalan terimiyle yaz: 0 = f(v*) = f(v_k) + f′(v_k)(v* − v_k) + ½f″(ξ)(v* − v_k)². f′(v_k)’ya bölüp Newton adımını çıkarınca hata e_k = v_k − v* için **e_(k+1) = [f″(ξ) / 2f′(v_k)]·e_k²** kalır. Hata 10⁻³ ise bir sonraki adımda 10⁻⁶ mertebesine iner. Ama bu yalnızca e_k küçükken geçerlidir; uzakta teğet eğriyi temsil etmez ve garanti kalmaz.` },
      {
        example: {
          title: 'Örnek 2: R = 470 Ω için Newton yinelemesi',
          q: 'Aynı 470 Ω’luk devrede Newton’u v₀ = 0,7 V’tan başlat. Her adımdaki v_k ve dv’yi hesapla; son adımlarda hatanın karesiyle küçüldüğünü sayıyla göster.',
          given: ['v₀ = 0,7 V', 'f′(v) = (I_s/nV_T)·e^(v/nV_T) + 1/R'],
          steps: [
            `v₀ = 0,7 V: f = ${sci(K_NT[0].f, 3)} A, f′ = ${fmt(K_NT[0].d, 4)} S → dv = ${fmt(K_NT[0].dv, 5)} V.`,
            ...K_NT.slice(1).map((r, i) => `v${'₁₂₃₄₅'[i]} = ${fmt(r.v, 6)} V, dv = ${sci(r.dv)} V.`),
            `Hatalar e_k = v_k − v*: e₃ = ${sci(K_E[3])}, e₄ = ${sci(K_E[4])}, e₅ = ${sci(K_E[5])} V.`,
            `Oran e₅ / e₄² = ${fmt(K_E[5] / K_E[4] ** 2, 2)} V⁻¹; kökte kuramsal değer f″/(2f′) = ${fmt(K_C, 2)} V⁻¹.`,
          ],
          result: `Kök ${fmt(K_ROOT, 5)} V. İlk adımlar eğrinin dik bölgesinde 40 mV civarında ilerler; köke 5 mV kadar yaklaşınca dv her adımda kabaca karesine iner ve 6. adımda 1 µV’un altına düşer.`,
          verify: [K_NT[5].v - K_NT[5].dv, K_ROOT, 1e-6],
        },
      },
      { fig: convFig, caption: 'R = 1 kΩ, aynı kök: ikiye bölmenin hatası zikzak yapsa da ortalamada adım başına ×½ (log ekseninde ≈ 0,3 birim) iner; Newton önce yavaş, köke yaklaşınca dikleşen bir eğriyle birkaç adımda makine duyarlığına ulaşır.' },
      { table: { head: ['Yöntem', 'Gereken', 'Yakınsama', 'Zayıf yanı'], rows: [['İkiye bölme', 'İşaret değiştiren aralık', 'Doğrusal (adım başına 1 bit)', 'Yavaş'], ['Newton–Raphson', 'Türev + iyi başlangıç', 'İkinci dereceden', 'Kötü başlangıçta yavaşlar ya da ıraksar'], ['Kiriş (secant)', 'İki başlangıç noktası', 'Üstel ≈ 1,62', 'Türev gerekmez; garanti yok']] } },
      { h: 'Kötü başlangıç ve korumalı Newton' },
      { box: 'mistake', text: '**Kötü başlangıç:** v₀ küçükse diyot eğrisi neredeyse yataydır (f′ ≈ 1/R) ve ilk adım tahmini volt mertebesinde ileri fırlatır; oradan geri dönüş adım başına yalnızca ≈ nV_T (49 mV) olur. SPICE bu yüzden eklem gerilimi adımını sınırlar (pnjlim). v₀ = 0 seçilirse ilk adım ≈ 5 V’a gider; gerçek Uno’da 32 bit `float` e^102’yi tutamaz (taşma → `inf`, sonra `nan`).' },
      { box: 'tip', text: 'Simülatörde `float` ve `double` 64 bit hesaplanır; gerçek Uno’da ikisi de 32 bittir (≈ 7 anlamlı basamak). Bu yüzden durdurma toleransını 1 µV’tan küçük seçmenin gerçek kartta anlamı yoktur.' },
      {
        example: {
          title: 'Örnek 3: v₀ = 0,1 V ile adım sayısını önceden kestir',
          q: 'R = 1 kΩ’luk devrede Newton’u v₀ = 0,1 V’tan başlatırsan ilk adım nereye gider ve köke kabaca kaç adımda inersin? Tahminini gerçek sayımla karşılaştır.',
          given: ['R = 1 kΩ', 'v₀ = 0,1 V', 'nV_T = 49,115 mV'],
          steps: [
            `0,1 V’ta e^(0,1/0,0491) ≈ ${fmt(Math.exp(0.1 / NVT), 1)}: diyot akımı ≈ ${sci(fD(0.1, 1000) + (5 - 0.1) / 1000)} A, yok sayılır. f′ ≈ 1/R, teğet neredeyse yük doğrusudur.`,
            `Teğetin sıfırı: v₁ = 0,1 − f/f′ = ${fmt(K_V1, 3)} V. Diyot için çok büyük bir gerilim.`,
            'Orada f ≈ I_s·e^(v/nV_T) ve f′ ≈ f/nV_T olduğundan adım f/f′ ≈ nV_T = 49,1 mV’a sabitlenir: üstel bölgede Newton bir merdivenden basamak basamak iner.',
            `Basamak sayısı ≈ (v₁ − v*)/nV_T = (${fmt(K_V1, 3)} − ${fmt(VD1, 3)}) / 0,0491 ≈ ${K_EST}; köke yaklaşınca birkaç adım daha (karesel bölüm).`,
          ],
          result: `Tahmin ≈ ${K_EST} + birkaç adım; gerçek sayım ${K_K01} adım. Aşağıdaki korumalı Newton aynı başlangıçla ${K_G.k} adımda biter.`,
          verify: [K_K01, K_EST, 0.1],
        },
      },
      { p: '**Korumalı Newton:** kökü içeren [a, b] aralığını tut ve her adımda f’nin işaretine göre daralt. Newton noktası aralığın dışına düşerse reddet, ortayı al. İkiye bölmenin garantisi ile Newton’un hızı birleşir; kütüphanelerdeki Brent yöntemi bu fikrin gelişmiş biçimidir.' },
      { code: K_GUARD },
      { h: 'Simülatörün kendi Newton çözücüsü' },
      { p: 'Bu uygulamanın çözücüsü (src/sim/solver.js) devreyi **değiştirilmiş düğüm analiziyle (MNA)** yazar ve doğrusal olmayan her parçayı Newton adımında **doğrusallaştırır**. Diyot, o anki tahmin v_k’da teğetiyle değiştirilir: G = dI/dv iletkenliği ile ona paralel sabit bir akım kaynağı. Ortaya çıkan doğrusal sistem Gauss elemeyle çözülür (sonraki ders), yeni gerilimlerle diyot yeniden doğrusallaştırılır ve bu tekrarlanır.' },
      { formula: 'i_D ≈ G·v_d + (I(v_k) − G·v_k)        G = (I_s / nV_T)·e^(v_k / nV_T)', where: 'Diyotun Newton eşdeğeri (companion model): bir iletkenlik + bir akım kaynağı. Kirchhoff yasaları bu doğrusal devrede bir kez çözülünce yeni v_(k+1) bulunur; tek bilinmeyenli durumda bu tam olarak senin yazdığın v ← v − f/f′ adımıdır.' },
      {
        list: [
          '**Durma:** her bilinmeyende |Δx| ≤ 1 µV + 10⁻³·|x| (SPICE’ın RELTOL varsayılanı) ve o yinelemede sınırlama yapılmamış olmalı; en çok 100 yineleme.',
          `**Adım sınırlama (pnjlim):** eklem gerilimi v_crit ≈ ${fmt(K_VCRIT, 3)} V’un üstüne 2·nV_T’den büyük bir sıçrama isterse sıçrama v_eski + nV_T·ln(1 + Δv/nV_T) ile kısılır. Örnek 3’teki 5 V’luk fırlama böylece hiç oluşmaz.`,
          '**Yedekler:** yakınsamazsa düğümler önceki çözüme gevşetilen küçük bir iletkenlikle bağlanır (sözde zaman adımı); olmazsa zaman adımı ikiye bölünür (en çok 6 kez). Her düğüme 10⁻¹¹ S (GMIN) eklenir, matris tekil kalmaz.',
        ],
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '**Türevi yanlış yazmak:** f′ içinde 1/R’yi unutmak ya da e^(v/nV_T) yerine e^v yazmak yöntemi bozmaz ama yavaşlatır: yanlış eğimle Newton yalnızca doğrusal hızda yakınsar, hatta ıraksar. Türevini, küçük bir h ile [f(v + h) − f(v)]/h hesaplayıp karşılaştırarak sına.' },
      { box: 'mistake', text: '**Yalnızca |dv| ile durmak:** katlı kökte adımlar küçülür ama hata adımdan büyük kalabilir. Sağlam kod |f(v)|’yi de denetler ve bir en çok adım sınırı koyar (kodda k < 200).' },
      { box: 'note', title: 'Simülatör ile gerçek kart', text: `Simülatörün C yorumlayıcısında \`float\` ve \`double\` 64 bitlik aynı sayıdır: v₀ = 0 ile e^(4,996/0,0491) ≈ 10⁴⁴ sorunsuz tutulur ve program ${newtonD(1000, 0).k} adımda köke iner. Gerçek Uno’da en büyük \`float\` ≈ 3,4·10³⁸ (e^88,7): aynı kod taşar, inf/nan basar.` },
      { recap: ['Doğrusal olmayan devre denklemi f(v) = 0 (KCL artığı) biçiminde yazılır; f’nin işareti kökün hangi yanda olduğunu söyler.', 'İkiye bölme: işaret değiştiren aralık gerekir, adım başına 1 bit kazanır, adım sayısı ⌈log₂((b − a)/ε)⌉ ile önceden bilinir.', 'Newton–Raphson teğetin sıfırına gider; köke yakınken e_(k+1) ≈ (f″/2f′)·e_k², yani karesel yakınsar.', 'Uzak başlangıçta Newton üstel bölgede adım başına ≈ nV_T iner ya da ıraksar; korumalı Newton ve pnjlim bunu önler.', 'Simülatör her yinelemede diyotu G + akım kaynağı eşdeğeriyle doğrusallaştırır, sistemi Gauss elemeyle çözer ve 1 µV + 10⁻³·|x| ölçütüyle durur.'] },
      {
        check: [
          { q: 'İkiye bölmede f(c) tam sıfır çıkarsa koddaki `if (f(c) > 0)` testi ne yapar, sonuç bozulur mu?', a: 'Sıfır “> 0” değildir, c sol uca (a) atanır. Kök aralığın ucunda kalır, aralık yine yarıya iner; sonuç bozulmaz.' },
          { q: 'R = 1 kΩ devresinde v₀ = 0,7 V için f(v₀)’ın işareti nedir ve ilk Newton adımı v’yi hangi yöne götürür?', a: '0,7 V kökten büyük, diyot dirençten gelenden fazla akım isterdi: f > 0. f′ > 0 olduğundan dv > 0 ve v azalır.' },
          { q: 'Simülatör neden eklem gerilimini Newton adımında sınırlar (pnjlim), senin programın neden buna ihtiyaç duymadan da doğru sonuç verir?', a: 'Büyük sıçrama üstel terimi devleştirir, yinelemeyi uzatır ya da taşırır; sınırlama onu logaritmik kısar. Senin programın 64 bit sayıyla ve 200 adım sınırıyla yavaş da olsa iner; gerçek karttaki 32 bit float taşabilir.' },
          { q: 'Bir kökte f′(v*) = 0 olsaydı (katlı kök) Newton’un yakınsama hızı ne olurdu?', a: 'Doğrusala düşer: e_(k+1)/e_k sabit bir orana (çift katlı kökte ½’ye) yaklaşır, çünkü hata formülündeki 2f′ paydası sıfıra gider.' },
          { q: 'Korumalı Newton’da Newton noktası aralığın dışına düşünce neden doğrudan ortaya geçilir?', a: 'Kökün [a, b] içinde olduğu kesin, dışarıdaki nokta kesinlikle yanlış. Orta nokta aralığı en az yarıya indirir; garanti korunur.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: KOK_START }, -8, 0);
      const r = L.add('resistor', { resistance: 1000 }, 4, -4);
      const d = L.add('diode', { model: '1N4007' }, 9, 0, 1);
      const m = L.add('voltmeter', {}, 14, 0, 1);
      r.label = 'R';
      d.label = 'D';
      m.label = 'VM';
      L.wire(L.T(uno, '5V'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(d, 'Anot'), 'yellow');
      L.wire(L.T(d, 'Katot'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(d, 'Anot'), L.T(uno, 'A0'), 'green');
      L.wire(L.T(m, '+'), L.T(d, 'Anot'), 'yellow');
      L.wire(L.T(m, '−'), L.T(d, 'Katot'), 'black');
      L.note('5 V → R → diyot → GND · A0 ve voltmetre diyot gerilimini ölçer', 6, -9);
      return L.c;
    },
    setupText: 'Arduino’nun 5 V ucu **1 kΩ** üzerinden bir **1N4007** diyodu sürüyor; diyot gerilimi hem voltmetreye hem A0’a bağlı. Karttaki program aynı devrenin denklemini çözüyor: ikiye bölme hazır, **Newton–Raphson adımı eksik** (şimdilik başlangıç tahminini aynen yazdırıyor).',
    steps: [
      { kind: 'calc', text: 'İkiye bölme [0, 1] V aralığından başlıyor ve aralık 1 mV’un altına inince duruyor. Kaç adım gerekir?', unit: 'adım', answer: 10, tol: 0.01, why: '2⁻⁹ = 1,95 mV hâlâ büyük; 2⁻¹⁰ = 0,98 mV < 1 mV. n = ⌈log₂ 1000⌉ = 10. Seri monitördeki `adim = 10` bunu doğrular.' },
      { kind: 'measure', text: 'Seri monitörde ikiye bölmenin bulduğu **Vd** kaç volt?', unit: 'V', answer: (x) => sn(x, 'Ikiye bolme: Vd = ') ?? 0, tol: 0.003, abs: 0.002, why: `Son aralığın ortası yazdırılır; gerçek kök (${fmt(VD1, 4)} V) en çok ±0,5 mV uzaktadır.` },
      { kind: 'measure', text: 'Voltmetre diyot üzerinde kaç volt gösteriyor?', unit: 'V', answer: (x) => vDiode(x), tol: 0.003, abs: 0.002, why: 'Simülatörün Newton çözücüsü ile senin programın aynı denklemi çözüyor: iki sonuç 1 mV içinde aynı. A0 ölçümü de aynıdır ama ADC adımı 4,9 mV olduğundan daha kabadır.' },
      { text: '**Görev 1:** `newton()` içindeki eksik adımı yaz: `dv = f(v) / df(v); v = v - dv;`. Newton sonucu voltmetreyle **1 mV** içinde uyuşmalı ve en çok 10 adımda bitmeli.', code: true, solution: KOK_SOL, check: (x) => newtonOk(x) && newtonK(x) >= 2 && newtonK(x) <= 10, why: `v₀ = 0,7 V’tan başlayınca ${newtonD(1000).k} adımda 1 µV’a iner; ikiye bölme aynı duyarlık için 20 adım isterdi. Köke yaklaştıkça hata her adımda karesiyle küçülür.` },
      { text: '**Görev 2:** Başlangıç tahminini `v0 = 0.3` yap ve adım sayısına bak. Sonuç yine doğru olmalı ama **30 adımdan fazla** sürmeli.', code: true, solution: KOK_SOL2, check: (x) => newtonOk(x) && newtonK(x) > 30, why: `0,3 V’ta eğri yatık: ilk adım tahmini ≈ 3,7 V’a fırlatır. Orada üstel terim çok büyüktür ve her adım yalnızca ≈ nV_T = 49 mV geri getirir: ${newtonD(1000, 0.3).k} adım.` },
      { kind: 'predict', text: 'Newton–Raphson’un köke yakınken ikiye bölmeden çok daha hızlı olmasının nedeni nedir?', options: ['Daha az işlem yapması', 'Fonksiyonun eğimini (türevini) kullanıp hatayı her adımda karesiyle küçültmesi', 'Aralığı dörde bölmesi', 'Yuvarlama hatası yapmaması'], answer: 1, why: 'Teğet, köke yakınken fonksiyonu çok iyi temsil eder: e_(k+1) ≈ (f″/2f′)·e_k². İkiye bölme yalnızca işarete bakar, eğim bilgisini kullanmaz.' },
      { text: '**Görev 3:** Devredeki R’yi **220 Ω** yap ve koddaki `R` değerini de güncelle (`v0 = 0.7`’ye dönebilirsin). Newton sonucu yeni voltmetre değeriyle 1 mV içinde uyuşmalı.', code: true, solution: KOK_SOL3, check: (x) => Math.abs(resOf(x, 'R') - 220) < 1 && newtonOk(x), why: `Akım ≈ 20 mA’ya çıkar; diyot gerilimi logaritmik arttığı için yalnızca ${fmt(VD1B, 3)} V olur (akım 4,5 kat, gerilim +${fmt((VD1B - VD1) * 1000, 0)} mV ≈ nV_T·ln 4,5). Model ile devre aynı parametreleri kullandıkça hesap ölçümü tutar.` },
    ],
    quiz: [
      { q: 'İkiye bölme yönteminin başlayabilmesi için ne gerekir?', options: ['f’nin türevi', 'f(a)·f(b) < 0 olan bir aralık', 'Köke çok yakın bir tahmin', 'f’nin doğrusal olması'], answer: 1, explain: 'İşaret değişimi, sürekli fonksiyonda kökün aralıkta olduğunu garanti eder (ara değer teoremi).' },
      { q: 'Newton–Raphson’da hata 10⁻² ise bir sonraki adımda kabaca ne olur?', options: ['5·10⁻³', '10⁻³', '≈ 10⁻⁴ mertebesi', 'Değişmez'], answer: 2, explain: 'İkinci dereceden yakınsama: hata karesiyle orantılı küçülür.' },
      { q: '[0, 2] aralığında kökü 1/1024 duyarlıkla bulmak için ikiye bölme kaç adım ister?', options: ['10', '11', '20', '1024'], answer: 1, explain: 'log₂(2 / (1/1024)) = log₂ 2048 = 11.' },
      { q: 'f′(v_k) ≈ 0 olan bir noktada Newton adımı ne yapar?', options: ['Kökü tam bulur', 'Çok büyük bir sıçrama yapar; ıraksayabilir', 'Durur', 'İkiye bölmeye dönüşür'], answer: 1, explain: 'Teğet neredeyse yataydır; ekseni çok uzakta keser. Adım sınırlama ya da ikiye bölmeyle karma yöntemler kullanılır.' },
    ],
    summary: ['Doğrusal olmayan devre denklemi f(v) = 0 biçiminde yazılır ve kökü sayısal aranır.', 'İkiye bölme: garanti ama yavaş; n = log₂((b − a)/ε).', 'Newton–Raphson: v ← v − f/f′; köke yakınken ikinci dereceden yakınsar.', 'Kötü başlangıç tahmini Newton’u yavaşlatır ya da ıraksatır; adım sınırlama gerekir.'],
  },

  // ------------------------------------------------------------------ 30.2
  {
    id: 'l30-gauss',
    level: 30,
    title: '30.2 Doğrusal denklem sistemleri: Gauss eleme',
    tagline: 'Düğüm gerilimlerini matrisle çöz',
    duration: '40 dk',
    parts: ['Arduino Uno', '7 direnç', '3 voltmetre', 'Seri monitör'],
    goals: ['Düğüm gerilimleri yöntemini G·v = i matris biçiminde yazmak', 'Gauss elemenin ileri eleme ve geri yerine koyma adımlarını kodlamak', 'Pivot seçiminin ve işlem sayısının (n³) önemini açıklamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Simülatör ekranında gördüğün her gerilim, bir **doğrusal denklem sistemi** A·x = b’nin çözümüdür. Üç düğümlü bu devrede sistem 3×3’tür; bir Arduino, birkaç sensör ve modülden oluşan bir projede onlarca, bir tümleşik devrenin SPICE modelinde binlerce bilinmeyen olur. Üstelik doğrusal olmayan bir devrede bu sistem her Newton yinelemesinde (önceki ders), her zaman adımında yeniden kurulup çözülür. Sistemi hızlı ve sayısal olarak güvenli çözmek bu yüzden devre simülasyonunun kalbidir.' },
      { h: 'Düğüm denklemlerinden matrise' },
      { p: 'Her düğüme KCL yazılınca n bilinmeyenli n doğrusal denklem çıkar. Dirençli devrede katsayı matrisi **iletkenlik matrisi G**’dir ve gözle kurulabilir: köşegen eleman o düğüme bağlı **tüm** iletkenliklerin toplamı, köşegen dışı eleman iki düğüm arasındaki iletkenliğin **eksi** işaretlisidir. Sağ taraf, kaynaklardan düğüme giren akımdır.' },
      { fig: gaussFig, caption: 'Üç düğümlü devre: d1, d2, d3 bilinmeyen; kaynak 5 V hem R1 hem R7 üzerinden besliyor.' },
      { p: '**Satır nereden geliyor?** d1’den çıkan akımların toplamı sıfırdır: (V1 − 5)/R1 + (V1 − V2)/R2 + V1/R4 = 0. V1’i içeren terimleri topla: V1·(1/R1 + 1/R2 + 1/R4) − V2·(1/R2) = 5/R1. Bilinen kaynak terimi sağa geçer, böylece G’nin ilk satırı ve i’nin ilk elemanı oluşur. R2 hem d1’in hem d2’nin denkleminde aynı −1/R2 ile göründüğü için matris **simetriktir** (G₁₂ = G₂₁).' },
      { formula: 'G = [ 1/R1+1/R2+1/R4    −1/R2                 0\n      −1/R2                1/R2+1/R3+1/R5    −1/R3\n      0                    −1/R3                 1/R3+1/R6+1/R7 ]\ni = [ V_s/R1,  0,  V_s/R7 ]ᵀ', where: `kΩ ile çalışınca iletkenlik mS, akım mA çıkar. Bu devrede G₁₁ = ${fmt(N2.G[0][0], 4)} mS, G₂₂ = ${fmt(N2.G[1][1], 4)} mS, G₃₃ = ${fmt(N2.G[2][2], 4)} mS.` },
      {
        example: {
          title: 'Örnek 1: İki düğümlü devreyi elle çöz',
          q: '9 V kaynak 1 kΩ üzerinden d1’e bağlı; d1 toprağa 3 kΩ, d2’ye 2 kΩ ile bağlı; d2 toprağa 6 kΩ ile bağlı. G·v = i sistemini kur, Gauss elemeyle V1 ve V2’yi bul ve sonucu başka yoldan sağla.',
          given: ['kΩ → mS, V → mA', 'R_kaynak = 1 kΩ, R_d1 = 3 kΩ, R_12 = 2 kΩ, R_d2 = 6 kΩ'],
          steps: [
            `G₁₁ = 1/1 + 1/3 + 1/2 = ${fmt(G_A[0][0], 4)} mS, G₁₂ = G₂₁ = −0,5 mS, G₂₂ = 1/2 + 1/6 = ${fmt(G_A[1][1], 4)} mS; i = [9; 0] mA.`,
            `Çarpan m = G₂₁/G₁₁ = ${fmt(G_M, 4)}. 2. satır ← 2. satır − m·1. satır: U₂₂ = ${fmt(G_A[1][1], 4)} − (${fmt(G_M, 4)})(−0,5) = ${fmt(G_U22, 4)}, c₂ = 0 − (${fmt(G_M, 4)})·9 = ${fmt(G_C2, 4)}.`,
            `Geri yerine koyma: V2 = ${fmt(G_C2, 4)} / ${fmt(G_U22, 4)} = ${fmt(G_X2, 4)} V; V1 = (9 + 0,5·V2) / ${fmt(G_A[0][0], 4)} = ${fmt(G_X1, 4)} V.`,
            `Sağlama: d2, d1’den 2 k + 6 k bölücüsüyle beslenir: V2 = V1·6/8 = ${fmt(0.75 * G_X1, 4)} V. Aynı sonuç.`,
          ],
          result: `V1 = ${fmt(G_X1, 3)} V, V2 = ${fmt(G_X2, 3)} V. Elemenin tek bir çarpanı vardı; 3×3’te üç, n×n’de ≈ n²/2 çarpan hesaplanır.`,
          verify: [0.75 * G_X1, G_X2, 1e-9],
        },
      },
      { h: 'Gauss eleme' },
      { p: '**İleri eleme:** k. sütunda pivotun (A[k][k]) altındaki her eleman, pivot satırının **m = A[i][k]/A[k][k]** katı o satırdan çıkarılarak sıfırlanır; aynı işlem sağ tarafa da uygulanır. Sonuç üst üçgen bir sistemdir. **Geri yerine koyma:** son denklemde tek bilinmeyen kalır; bulunur, bir üst denklemde yerine konur ve yukarı doğru çıkılır.' },
      { formula: 'x_i = ( b_i − Σ_(j>i) A_ij·x_j ) / A_ii        i = n−1, …, 0', where: 'Eleme ≈ n³/3, geri yerine koyma ≈ n²/2 çarpma ister: n iki katına çıkınca süre 8 katına çıkar.' },
      { p: `Bu devrede ilk çarpan m₂₁ = G₂₁/G₁₁ = ${fmt(N2.G[1][0] / N2.G[0][0], 4)}; eleme sonunda son satır ${fmt(N2.U[2][2], 4)}·V3 = ${fmt(N2.c[2], 4)} olur → V3 = ${fmt(N2.v[2], 3)} V, ardından V2 = ${fmt(N2.v[1], 3)} V ve V1 = ${fmt(N2.v[0], 3)} V.` },
      { fig: elimFig, caption: 'İleri eleme sütun sütun ilerler: k. adımda pivotun altı sıfırlanır. Sonunda kalan üst üçgen sistem, sondan başa doğru tek tek çözülür.' },
      { p: '**Neden çözüm değişmez?** Bir denklemin katını başka bir denklemden çıkarmak, iki denklemi birlikte sağlayan her x’i yine sağlar: sistem **eşdeğer** kalır. Eleme yalnızca bilinmeyenleri birbirinden ayıracak biçimde denklemleri “yeniden yazar”. Bu yüzden sağ taraf b’ye de **aynı** işlem uygulanmalıdır; yoksa başka bir sistemi çözmüş olursun.' },
      { box: 'mistake', text: '**Sıfır ya da çok küçük pivot:** A[k][k] = 0 ise bölme tanımsızdır; çok küçükse çarpan devleşir ve yuvarlama hatası büyür. Çare **kısmi pivotlama**: sütundaki mutlak değerce en büyük eleman pivot satırına alınır (satır değiş tokuşu). İletkenlik matrisi köşegen baskın olduğundan bu devrede pivotlama gerekmez.' },
      {
        example: {
          title: 'Örnek 2: Sıfır pivotla karşılaşınca satır değiştir',
          q: 'Sistem: 2y + z = 7, x + y + z = 6, 2x + y + 3z = 13. İlk satırın ilk katsayısı sıfır. Kısmi pivotlamayla çöz.',
          given: [`[A | b] = ${rowS(P_A[0], P_B[0])}, ${rowS(P_A[1], P_B[1])}, ${rowS(P_A[2], P_B[2])}`],
          steps: [
            'k = 0: A[0][0] = 0, m = A[i][0]/0 tanımsız. 1. sütundaki |0|, |1|, |2| içinde en büyüğü 3. satırda: 1. ve 3. satırlar yer değiştirir.',
            `m = ${nf(P.log[0].ms[0])} ve ${nf(P.log[0].ms[1])}: satırlar ${rowS(P.log[0].A[1], P.log[0].b[1])} ve ${rowS(P.log[0].A[2], P.log[0].b[2])} olur.`,
            `k = 1: 2. sütunda |${nf(P.log[0].A[1][1])}| ile |${nf(P.log[0].A[2][1])}| karşılaştırılır; büyük olan alttaki satır pivot olur, satırlar yine yer değiştirir. m = ${nf(P.log[1].ms[0])}: son satır ${rowS(P.log[1].A[2], P.log[1].b[2])}.`,
            `Geri yerine koyma: z = ${nf(P.c[2])} / ${nf(P.U[2][2])} = ${nf(P.x[2])}; y = (${nf(P.c[1])} − ${nf(P.U[1][2])}·z) / ${nf(P.U[1][1])} = ${nf(P.x[1])}; x = (${nf(P.c[0])} − ${nf(P.U[0][1])}·y − ${nf(P.U[0][2])}·z) / ${nf(P.U[0][0])} = ${nf(P.x[0])}.`,
          ],
          result: `x = ${nf(P.x[0])}, y = ${nf(P.x[1])}, z = ${nf(P.x[2])}. Denklemlerin sırası çözümü değiştirmez; satır değiş tokuşu yalnızca hesabı güvenli kılar ve tüm çarpanların |m| ≤ 1 kalmasını sağlar.`,
          verify: [P.x[0] + P.x[1] + P.x[2], 6, 1e-9],
        },
      },
      { code: PIV_CODE },
      {
        example: {
          title: 'Örnek 3: Çok küçük pivotun bedeli',
          q: 'ε = 10⁻²⁰ olmak üzere ε·x + y = 1 ve x + y = 2 sistemini 64 bit kayan noktayla, önce pivotlamadan, sonra pivotlayarak çöz. Gerçek çözüm x ≈ 1, y ≈ 1’dir.',
          given: ['ε = 10⁻²⁰', '64 bit double: ≈ 16 anlamlı basamak'],
          steps: [
            'Pivotsuz: m = 1/ε = 10²⁰. 2. satır: (1 − 10²⁰)·y = 2 − 10²⁰. Her iki tarafta da 1 ve 2, 10²⁰’nin yanında 16 basamağa sığmaz ve yuvarlanıp kaybolur.',
            `y = (−10²⁰)/(−10²⁰) = ${nf(NP_Y)}, ardından x = (1 − y)/ε = ${nf(NP_X)}: x tamamen yanlış.`,
            `Pivotlu: satırlar yer değiştirir, m = ε. 2. satır: (1 − ε)·y = 1 − 2ε → y = ${nf(WP_Y)}, x = 2 − y = ${nf(WP_X)}.`,
          ],
          result: 'Küçük pivot çarpanı devleştirir ve küçük sayıların bilgisi yuvarlamada yok olur. Pivotlamada |m| ≤ 1 olduğundan hata büyütülmez.',
          verify: [WP_X, 1, 1e-9],
        },
      },
      { table: { head: ['Yöntem', 'Tür', 'Ne zaman?'], rows: [['Gauss eleme / LU', 'Doğrudan', 'Küçük–orta, yoğun matris (devre simülatörleri)'], ['Gauss–Seidel, Jacobi', 'Yinelemeli', 'Çok büyük, seyrek, köşegen baskın sistemler'], ['Cramer kuralı', 'Determinant', 'Yalnız 2×2, 3×3 el hesabı (n! işlem)']] } },
      { box: 'tip', text: 'C’de `1 / 2` tamsayı bölmesidir ve **0** verir; `1 / R2` ifadesinde R2 `float` olduğu için bölme ondalıklıdır. Sabitleri `1.0` biçiminde yazmak bu tuzağı önler.' },
      { h: 'Simülatörün içindeki Gauss eleme' },
      { p: 'Simülatörün çözücüsü (src/sim/solver.js) senin yazdığın algoritmanın aynısını, **kısmi pivotlamayla** kullanır. Matris değiştirilmiş düğüm analiziyle (MNA) kurulur: her düğüm için bir KCL satırı, ayrıca her gerilim kaynağı için bir satır ve bir bilinmeyen (kaynağın akımı) eklenir. Kaynak satırında yalnızca ±1’ler vardır ve **köşegeni sıfırdır**; senin düğüm matrisinin köşegen baskınlığı burada yoktur. Pil, güç kaynağı ve sinyal jeneratörü böyle girdiği için pivotlama simülatörde zorunludur. (Arduino’nun 5 V ucu ise 0,05 Ω iç dirençli bir Norton eşdeğeri, yani iletkenlik + akım kaynağı olarak girer; bu dersin devresinde kaynak satırı yoktur.)' },
      {
        list: [
          'Doğrusal devrede sistem bir kez çözülür; diyot, transistör gibi parçalar varsa matris her Newton yinelemesinde yeniden kurulup yeniden çözülür.',
          'Her düğümün köşegenine 10⁻¹¹ S (GMIN) eklenir: hiçbir yere bağlanmamış bir düğüm bile matrisi tekil yapmaz.',
          'Bir kablo 1 mΩ (1000 S), bir voltmetre 10 MΩ (10⁻⁷ S): aynı matriste 10¹⁰ kat farklı sayılar yan yana durur. 64 bitlik double’ın ≈ 16 basamağı bunu taşır; 32 bitlik float’ın ≈ 7 basamağı taşımazdı.',
          'MNA matrisleri seyrektir (çoğu eleman sıfır): çözücü, pivot satırının son sıfır olmayan sütunundan sonrasını atlar. Büyük SPICE programları bunun yerine özel seyrek LU yöntemleri kullanır.',
        ],
      },
      { table: { head: ['n (bilinmeyen)', 'Eleme ≈ n³/3', 'Geri koyma ≈ n²/2', 'Örnek'], rows: opRows } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: '**Sağ tarafı unutmak:** `b[i] = b[i] - m * b[k]` satırı atlanırsa U doğru çıkar ama c yanlış olur ve çözüm sessizce yanlış gelir. Sonucu her zaman kalan r = b − A·x ile sına; bunun için **eleme öncesi** A ve b’nin bir kopyası gerekir, çünkü eleme onları yerinde değiştirir.' },
      { box: 'mistake', text: '**Geri yerine koymada sıra:** i döngüsü yukarıdan aşağı (i = 0’dan) koşarsa x[j] değerleri henüz hesaplanmamışken (0 iken) kullanılır. Döngü i = N − 1’den 0’a inmeli, iç döngü yalnızca j > i elemanlarını toplamalıdır.' },
      { box: 'note', title: 'Gerçek dünyayla fark', text: 'Düğüm gerilimlerini gerçek devrede ölçerken direnç toleransları (%1–%5) sonucu hesaptan saptırır; simülatörde dirençler varsayılan olarak tam yazılı değerlerindedir, bu yüzden hesap ve ölçüm milivolt içinde uyuşur. Voltmetrelerin 10 MΩ iç direnci ise her iki ortamda da düğümü çok az yükler.' },
      { recap: ['Düğüm analizinde G·v = i: köşegen düğüme dokunan iletkenliklerin toplamı, köşegen dışı −(ortak iletkenlik); G simetriktir.', 'Gauss eleme denklemleri eşdeğer kalacak biçimde birleştirir: ileri eleme üst üçgen yapar, geri yerine koyma sondan başa çözer.', 'Maliyet ≈ n³/3 çarpma: bilinmeyen sayısı iki katına çıkınca süre sekiz katına çıkar.', 'Sıfır ya da küçük pivot için kısmi pivotlama gerekir; MNA’daki gerilim kaynağı satırları bunu simülatörde zorunlu kılar.', 'Çözümü kalan r = b − A·x ile sına; 32 bit float’ta iletkenlikler arasındaki büyük oranlar basamak kaybettirir.'] },
      {
        check: [
          { q: 'Bu devreden R3’ü sökersen (d2 ile d3 arası açılır) G matrisinde hangi elemanlar değişir?', a: 'G₂₂ ve G₃₃’ten 1/R3 düşer, G₂₃ = G₃₂ = 0 olur. Matris blok köşegen hâle gelir: d3’ün denklemi d1–d2’den bağımsız çözülebilir.' },
          { q: `n = 200 bilinmeyenli bir sistemde eleme kabaca kaç çarpma ister? n = 100’e göre kaç kat?`, a: `200³/3 ≈ ${fmt(200 ** 3 / 3 / 1e6, 2)} milyon çarpma; (200/100)³ = 8 kat.` },
          { q: 'Düğüm matrisinde pivotlama gerekmezken simülatörün MNA matrisinde neden gerekir?', a: 'Gerilim kaynağı satırlarında köşegen sıfırdır (satırda yalnızca ±1’ler vardır). Pivotsuz eleme bu satıra gelince sıfıra böler.' },
          { q: 'Örnek 2’deki sistemi denklemlerin sırasını değiştirmeden pivotsuz çözmeye çalışırsan ilk satırda ne olur?', a: 'A[0][0] = 0 olduğu için m = A[1][0]/0 → float’ta sonsuz (inf), sonraki işlemlerde inf − inf = nan çıkar ve tüm çözüm bozulur.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: GAUSS_START }, -9, 0);
      const mk = (label, kohm, x, z, rot = 0) => {
        const r = L.add('resistor', { resistance: kohm * 1000 }, x, z, rot);
        r.label = label;
        return r;
      };
      const r1 = mk('R1', 1, 3, -6);
      const r2 = mk('R2', 2.2, 9, -6);
      const r3 = mk('R3', 1, 15, -6);
      const r4 = mk('R4', 4.7, 6, -2, 1);
      const r5 = mk('R5', 3.3, 12, -2, 1);
      const r6 = mk('R6', 2.2, 18, -2, 1);
      const r7 = mk('R7', 4.7, 21, -6);
      const v5 = L.T(uno, '5V');
      const gnd = L.T(uno, 'GND');
      L.wire(v5, L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(r3, 0), 'orange');
      L.wire(L.T(r3, 1), L.T(r7, 0), 'green');
      L.wire(L.T(r7, 1), v5, 'red');
      L.wire(L.T(r4, 0), L.T(r1, 1), 'yellow');
      L.wire(L.T(r5, 0), L.T(r2, 1), 'orange');
      L.wire(L.T(r6, 0), L.T(r3, 1), 'green');
      [r4, r5, r6].forEach((r) => L.wire(L.T(r, 1), gnd, 'black'));
      [[r1, 'A0', 'VM1', 6], [r2, 'A1', 'VM2', 12], [r3, 'A2', 'VM3', 18]].forEach(([r, a, name, x]) => {
        const m = L.add('voltmeter', {}, x, 4, 1);
        m.label = name;
        L.wire(L.T(m, '+'), L.T(r, 1), 'blue');
        L.wire(L.T(m, '−'), gnd, 'black');
        L.wire(L.T(r, 1), L.T(uno, a), 'blue');
      });
      L.note('d1, d2, d3 → VM1, VM2, VM3 ve A0, A1, A2', 12, -10);
      return L.c;
    },
    setupText: 'Yedi dirençli, **üç düğümlü** devre Arduino’nun 5 V ucundan besleniyor; her düğümde bir voltmetre ve bir analog giriş var. Program iletkenlik matrisini kuruyor ve ileri elemeyi yapıyor, ama **geri yerine koyma** boş: şimdilik V1 = V2 = V3 = 0 yazıyor.',
    steps: [
      { kind: 'calc', text: 'd1 düğümünün köşegen elemanı G₁₁ = 1/R1 + 1/R2 + 1/R4 kaç mS? (R1 = 1 kΩ, R2 = 2,2 kΩ, R4 = 4,7 kΩ)', unit: 'mS', answer: N2.G[0][0], tol: 0.01, why: '1 + 0,4545 + 0,2128 = 1,6673 mS. Köşegen, düğüme dokunan tüm iletkenliklerin toplamıdır.' },
      { kind: 'predict', text: 'A[0][2] ve A[2][0] neden sıfır?', options: ['R7 çok büyük olduğu için', 'd1 ile d3 arasında doğrudan bir direnç olmadığı için', 'Kaynak 5 V olduğu için', 'Gauss eleme sıfırladığı için'], answer: 1, why: 'Köşegen dışı eleman −(iki düğüm arasındaki iletkenlik). d1–d3 doğrudan bağlı değil. R7, d3’ü **kaynağa** bağlar; bu yüzden G₃₃’e ve sağ tarafa (V_s/R7) girer.' },
      { text: '**Görev 1:** `geriYerineKoyma()` fonksiyonunu yaz. Seri monitördeki V1, V2, V3 üç voltmetreyle **5 mV** içinde uyuşmalı.', code: true, solution: GAUSS_SOL, check: (x) => gaussOk(x), why: `V1 = ${fmt(N2.v[0], 3)} V, V2 = ${fmt(N2.v[1], 3)} V, V3 = ${fmt(N2.v[2], 3)} V. Simülatör de aynı düğüm denklemlerini (değiştirilmiş düğüm analizi) çözer; küçük fark voltmetrelerin 10 MΩ yükü, 5 V pininin iç direnci ve kablo dirençlerinden gelir (< 1 mV).` },
      { kind: 'measure', text: 'VM2 voltmetresi (d2 düğümü) kaç volt gösteriyor?', unit: 'V', answer: (x) => vm(x, 'VM2'), tol: 0.01, why: 'Hesapla aynı. Seri monitörün `Olcum:` satırı aynı düğümleri ADC ile okur; 4,9 mV’luk adım yüzünden son basamak oynar.' },
      { kind: 'calc', text: 'Sağlama: d2’ye KCL uygula. V1 ve V3 biliniyorsa V2 = (V1/R2 + V3/R3) / G₂₂ kaç volt?', unit: 'V', answer: N2.v[1], tol: 0.01, why: `(${fmt(N2.v[0], 3)}/2,2 + ${fmt(N2.v[2], 3)}/1) / ${fmt(N2.G[1][1], 4)} = ${fmt(N2.v[1], 3)} V. Çözümü denklemde yerine koymak (kalan r = b − A·x) her sayısal çözümün ucuz sağlamasıdır.` },
      { text: '**Görev 2:** Devrede **R5**’i 1 kΩ yap ve koddaki `R5` değerini de güncelle. Hesap ile voltmetreler yine uyuşmalı.', code: true, solution: GAUSS_SOL2, check: (x) => Math.abs(resOf(x, 'R5') - 1000) < 1 && gaussOk(x), why: `Yalnızca G₂₂ değişir (${fmt(N2.G[1][1], 4)} → ${fmt(N2B.G[1][1], 4)} mS) ama üç gerilim de değişir: V1 = ${fmt(N2B.v[0], 3)} V, V2 = ${fmt(N2B.v[1], 3)} V, V3 = ${fmt(N2B.v[2], 3)} V. Matris kurulumu kodda olduğu için tek satır değiştirmek yeter.` },
      { kind: 'predict', text: 'Denklemler d2, d1, d3 sırasıyla değil de **ilk satırın ilk elemanı sıfır** olacak biçimde dizilseydi bu kod ne yapardı?', options: ['Aynı sonucu verirdi', 'Sıfıra bölerdi; satır değiş tokuşu (pivotlama) gerekir', 'Daha hızlı çalışırdı', 'Yalnız V1 yanlış çıkardı'], answer: 1, why: 'm = A[i][k]/A[k][k] bölmesinde pivot sıfır olur (sonuç inf/nan). Kısmi pivotlama, sütundaki en büyük elemanı pivot satırına taşıyarak hem bunu hem de yuvarlama hatasının büyümesini önler.' },
    ],
    quiz: [
      { q: 'İletkenlik matrisinin köşegen elemanı G₂₂ nedir?', options: ['d2’ye bağlı tüm iletkenliklerin toplamı', 'd2 ile toprak arasındaki iletkenlik', 'En büyük iletkenlik', 'Dirençlerin toplamı'], answer: 0, explain: 'Diğer ucu nereye giderse gitsin (başka düğüm, toprak, kaynak) düğüme dokunan her iletkenlik eklenir.' },
      { q: 'Gauss elemede işlem sayısı n ile nasıl büyür?', options: ['n', 'n²', 'n³', '2ⁿ'], answer: 2, explain: 'İç içe üç döngü: ≈ n³/3 çarpma. 1000 düğümlü devre, 100 düğümlüye göre 1000 kat uzun sürer.' },
      { q: 'Kısmi pivotlamanın amacı nedir?', options: ['Matrisi simetrik yapmak', 'Sıfır/küçük pivota bölmeyi ve yuvarlama hatasının büyümesini önlemek', 'İşlem sayısını azaltmak', 'Determinantı 1 yapmak'], answer: 1, explain: 'Büyük pivot → |m| ≤ 1 → hatalar büyütülmez.' },
      { q: 'Geri yerine koyma hangi sırayla ilerler?', options: ['İlk bilinmeyenden sona', 'Son bilinmeyenden ilke', 'Rastgele', 'Köşegen dışından'], answer: 1, explain: 'Üst üçgen sistemde son satırda tek bilinmeyen vardır; oradan yukarı çıkılır.' },
    ],
    summary: ['Düğüm analizi G·v = i verir: köşegen = düğümdeki iletkenlik toplamı, köşegen dışı = −(ortak iletkenlik).', 'Gauss eleme: ileri eleme (üst üçgen) + geri yerine koyma; maliyet ≈ n³/3.', 'Sıfır/küçük pivot için satır değiş tokuşu (kısmi pivotlama) gerekir.', 'Sonucu denklemde yerine koyup kalanı (r = b − A·x) denetle.'],
  },

  // ------------------------------------------------------------------ 30.3
  {
    id: 'l30-integral',
    level: 30,
    title: '30.3 Sayısal integral: yamuk ve Simpson kuralı',
    tagline: 'Örneklerden ortalama ve RMS',
    duration: '40 dk',
    parts: ['Arduino Uno', 'Sinyal jeneratörü', 'Multimetre (V∿)', 'Seri monitör'],
    goals: ['Yamuk ve Simpson kurallarını eşit aralıklı örneklere uygulamak', 'Kesme hatasının adımla nasıl küçüldüğünü (h², h⁴) sayıyla görmek', 'Örneklenmiş bir gerilimin ortalamasını ve RMS değerini hesaplayıp multimetreyle karşılaştırmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Evdeki elektrik sayacı faturanı **enerjiyle**, yani gücün zaman integraliyle (∫p dt) keser. Telefonunun pil yüzdesi, pilden çekilen akımın integralinden (∫i dt, coulomb sayma) gelir. Multimetrenin “gerçek RMS” göstergesi v²’nin integralini alır. Bunların hiçbirinde integral formülle alınmaz: elde yalnızca düzenli aralıklarla alınmış **ölçüm örnekleri** vardır ve integral bu sayılardan hesaplanır.' },
      { h: 'Alanı örneklerden bulmak' },
      { p: 'Mikrodenetleyici bir sinyali sürekli göremez; yalnızca h aralıklı **örnekleri** vardır. Ortalama, RMS, enerji, yük (∫i dt) gibi büyüklüklerin hepsi integraldir ve bu örneklerden yaklaşık hesaplanır. İki örnek arasını doğruyla birleştirmek **yamuk**, üç örnekten parabol geçirmek **Simpson** kuralını verir.' },
      { formula: 'Yamuk:    ∫ f dx ≈ h·[ f₀/2 + f₁ + f₂ + … + f_(n−1) + f_n/2 ]\nSimpson:  ∫ f dx ≈ (h/3)·[ f₀ + 4f₁ + 2f₂ + 4f₃ + … + 4f_(n−1) + f_n ]', where: 'h = (b − a)/n. Simpson için n **çift** olmalıdır (aralıklar ikişer ikişer parabolle kaplanır).' },
      {
        fig: plot({
          series: [
            { fn: (q) => Math.sin(q), label: 'sin x' },
            { pts: [0, 1, 2, 3, 4].map((i) => [(i * Math.PI) / 4, Math.sin((i * Math.PI) / 4)]), label: 'yamuk (n = 4)', dash: true },
          ],
          x0: 0,
          x1: Math.PI,
          y0: 0,
          y1: 1.2,
          xlabel: 'x (rad)',
          ylabel: 'f(x)',
          ticksX: [0, 0.785, 1.571, 2.356, 3.142],
          marks: [1, 2, 3].map((i) => ({ x: (i * Math.PI) / 4, y: Math.sin((i * Math.PI) / 4) })),
        }),
        caption: `∫₀^π sin x dx = 2. Dört yamuk eğrinin altında kalır: ${fmt(trapSin(4), 4)}. Aynı beş örnekle Simpson ${fmt(simpSin(4), 4)} verir.`,
      },
      { h: 'Formüller nereden geliyor?' },
      { p: '**Yamuk:** iki komşu örnek f_i ve f_(i+1) arasını doğruyla birleştir. Altındaki şerit bir yamuktur, alanı h·(f_i + f_(i+1))/2. Tüm şeritleri topla: iç noktalar iki şeride birden ait olduğu için katsayıları 1, iki uç nokta yalnız birer şeride ait olduğu için ½ olur.' },
      { p: '**Simpson:** üç örneğe (x = −h, 0, h) bir parabol p(x) = A + Bx + Cx² oturt. ∫ p dx (−h’den h’ye) = 2Ah + 2Ch³/3; tek dereceli Bx terimi simetrik aralıkta sıfırlanır. f₋₁ + f₁ = 2A + 2Ch² ve A = f₀ olduğundan Ch² = (f₋₁ − 2f₀ + f₁)/2 bulunur; yerine koyunca alan **(h/3)·(f₋₁ + 4f₀ + f₁)** çıkar. Her parabol iki aralığı kapladığı için n çift olmalıdır; ortadaki noktalar 4, parabollerin birleştiği noktalar 2 katsayısını alır.' },
      { fig: simpFig, caption: `n = 2 (tek parabol): parabol 0, π/2 ve π’den geçer. Alanı (π/6)·(0 + 4 + 0) = ${fmt(simpSin(2), 4)}; aynı üç noktayla yamuk ${fmt(trapSin(2), 4)} verir.` },
      { h: 'Kesme hatası' },
      { formula: 'E_yamuk ≈ −(b − a)·h²·f″(ξ) / 12        E_Simpson ≈ −(b − a)·h⁴·f⁗(ξ) / 180', where: 'h yarıya inerse yamuk hatası 4’e, Simpson hatası 16’ya bölünür. Bu, yöntemin bıraktığı **kesme** hatasıdır; sayıların sonlu basamakla tutulmasından gelen **yuvarlama** hatasından ayrıdır.' },
      { table: { head: ['n', 'Yamuk', 'Hata', 'Simpson', 'Hata'], rows: [4, 8, 16].map((n) => [String(n), fmt(trapSin(n), 5), fmt(2 - trapSin(n), 5), fmt(simpSin(n), 5), fmt(simpSin(n) - 2, 5)]) } },
      { p: '**Neden h² ve h⁴?** Taylor açılımıyla tek bir yamuk şeridinin hatası −h³·f″/12 bulunur. [a, b] aralığında (b − a)/h şerit olduğundan toplam hata (b − a)·h²·f″/12 olur: bir h kuvveti şerit sayısına “harcanır”. Simpson’da simetri yüzünden üçüncü dereceden terim de sadeleşir; parabol kübik bir fonksiyonu bile tam integre eder. Hata bu yüzden dördüncü türevle ve h⁴ ile orantılıdır.' },
      { fig: convI, caption: 'Log–log ölçekte hata: n her ikiye katlandığında (log₁₀ n’de +0,3) yamuk hatası 0,6, Simpson hatası 1,2 birim iner. Eğimler −2 ve −4, yani yöntemlerin dereceleri.' },
      { p: `**Richardson ekstrapolasyonu:** hatanın h² ile orantılı olduğunu bildiğimize göre iki yamuk sonucu birleştirip baş hata terimini yok edebiliriz: (4·T(h) − T(2h))/3. n = 16 ve 8 ile (4·${fmt(trapSin(16), 6)} − ${fmt(trapSin(8), 6)})/3 = ${fmt(I_RICH, 6)} çıkar; bu tam olarak n = 16’lık Simpson sonucudur. Simpson, yamuğun Richardson ile iyileştirilmiş hâlidir.` },
      {
        example: {
          title: 'Örnek 1: ∫₀¹ eˣ dx, yalnız üç örnekle',
          q: 'f(x) = eˣ fonksiyonunu [0, 1] aralığında n = 2 aralıkla (x = 0; 0,5; 1) yamuk ve Simpson kurallarıyla integre et. Tam değer e − 1’dir. Hataları karşılaştır.',
          given: ['h = 0,5', `f₀ = 1, f₁ = e^0,5 = ${fmt(Math.exp(0.5), 5)}, f₂ = e = ${fmt(Math.E, 5)}`],
          steps: [
            `Yamuk: 0,5·(1/2 + ${fmt(Math.exp(0.5), 5)} + ${fmt(Math.E, 5)}/2) = ${fmt(I_T2, 5)}.`,
            `Simpson: (0,5/3)·(1 + 4·${fmt(Math.exp(0.5), 5)} + ${fmt(Math.E, 5)}) = ${fmt(I_S2, 5)}.`,
            `Tam: e − 1 = ${fmt(I_EX, 5)}. Yamuk hatası ${fmt(I_T2 - I_EX, 5)}, Simpson hatası ${fmt((I_S2 - I_EX) * 1e4, 2)}·10⁻⁴.`,
            'eˣ dışbükey olduğu için kirişler eğrinin üstünde kalır: yamuk her zaman fazla bulur.',
          ],
          result: `Aynı üç örnekle Simpson ${fmt((I_T2 - I_EX) / (I_S2 - I_EX), 0)} kat daha doğru. Fazladan tek bir çarpma ve toplama bedeline.`,
          verify: [I_S2, I_EX, 1e-3],
        },
      },
      {
        example: {
          title: 'Örnek 2: Hedef hataya göre aralık sayısı seç',
          q: '∫₀^π sin x dx integralini yamuk kuralıyla 10⁻⁴’ten küçük hatayla hesaplamak için en az kaç aralık gerekir? Hata formülünü kullan, sonra gerçek hatayla sına.',
          given: ['|f″| = |sin x| ≤ 1', 'b − a = π', 'h = π/n'],
          steps: [
            '|E| ≤ (b − a)·h²·max|f″|/12 = π·(π/n)²/12 = π³/(12·n²).',
            `π³/(12·n²) ≤ 10⁻⁴ → n ≥ √(π³/(12·10⁻⁴)) = ${fmt(Math.PI ** 1.5 / Math.sqrt(12e-4), 1)} → n = ${I_N}.`,
            `Sınama: n = ${I_N} ile gerçek hata ${fmt(I_NERR * 1e5, 2)}·10⁻⁵.`,
          ],
          result: `${I_N} aralık yeter; gerçek hata sınırdan küçüktür, çünkü formül f″’nün en büyük değerini kullanır (kötü durum kestirimi). Simpson aynı hedefe ${I_NS} aralıkla ulaşır.`,
          verify: [I_NERR, 1e-4, 0.5],
        },
      },
      { h: 'Ortalama ve RMS' },
      { formula: 'V_ort = (1/T)·∫ v dt        V_rms = √[ (1/T)·∫ v² dt ]', where: 'Pencere T tam periyot(lar) olmalıdır. DC kayması V₀ ve tepe genliği V_m olan sinüs için V_rms = √(V₀² + V_m²/2).' },
      { box: 'tip', text: 'Periyodik bir sinyal **tam periyot** üzerinde eşit aralıklı örneklenirse yamuk kuralı beklenenden çok daha doğrudur: uç düzeltme terimleri birbirini götürür. Bu yüzden 20 örnekle bile ortalama neredeyse tam çıkar; hatayı belirleyen ADC’nin 4,9 mV’luk adımıdır.' },
      { box: 'mistake', text: 'Pencere tam periyot değilse (ör. 25 Hz’lik sinyalde 20 ms = yarım periyot) ortalama ve RMS yanlış çıkar. Ölçü aletleri bu yüzden pencereyi şebeke periyodunun tam katı seçer.' },
      {
        example: {
          title: 'Örnek 3: Sekiz örnekten RMS',
          q: 'v(t) = 1 V + 3 V·sin(ωt) sinyali bir periyot boyunca eşit aralıklı 8 aralıkla (9 örnek) örnekleniyor. v²’yi yamuk kuralıyla integre edip RMS’i bul ve kuramsal değerle karşılaştır.',
          given: ['V₀ = 1 V, V_m = 3 V', 'h = T/8', `örnekler: ${I_RMS8.v.map((q) => fmt(q, 3)).join(' · ')} V`],
          steps: [
            `Kareler: ${I_RMS8.v.map((q) => fmt(q * q, 3)).join(' · ')}.`,
            '(1/T)·∫ v² dt ≈ (1/8)·[v₀²/2 + v₁² + … + v₇² + v₈²/2]; T sadeleşir, h/T = 1/8.',
            `RMS = √(ortalama kare) = ${fmt(I_RMS8.rms, 4)} V.`,
            `Kuram: √(V₀² + V_m²/2) = √(1 + 4,5) = ${fmt(Math.sqrt(5.5), 4)} V.`,
          ],
          result: 'Yalnızca 9 örnekle sonuç kuramsal değerle aynı: tam periyotta eşit aralıklı yamuk kuralı sinüsün karesi gibi düşük frekanslı periyodik fonksiyonlar için tam sonuç verir.',
          verify: [I_RMS8.rms, Math.sqrt(5.5), 1e-9],
        },
      },
      { h: 'Simülatörde ve kartta' },
      { p: 'Multimetrenin V∿ kademesi de bir sayısal integral yapar: simülatör her zaman adımında v²·Δt’yi biriktirir ve son 0,1 s’lik pencerenin ortalamasının karekökünü gösterir (src/parts/instruments.js). Bu dikdörtgen (adım sonu) kuralıdır; 50 Hz’de pencere tam beş periyot olduğu için, yukarıdaki nedenle yamuk kadar doğrudur. Senin programın ise A0’ı 1 ms’de bir okur ve aynı integrali yamuk/Simpson ile hesaplar.' },
      {
        list: [
          'Sinyal kaynağı varken simülatörün zaman adımı en çok periyodun 1/40’ıdır: 50 Hz için 0,5 ms. 1 ms’lik örnekler bu adımların üstüne düşer.',
          '`analogRead` gerilimi 0…1023 aralığına **yuvarlar** (adım 5/1023 ≈ 4,9 mV). Bu nicemleme, Simpson’ın kesme hatasından çok daha büyüktür ve sonucun son basamağını belirler.',
          '`micros()` mikrosaniyeye aşağı yuvarlanmış zamandır; bekleme döngüsü örnekleri 1 ms’lik ızgaraya oturtur.',
        ],
      },
      { box: 'mistake', title: 'Gizli tamsayı taşması', text: 'Örnekleme döngüsündeki `i * 1000UL` ifadesindeki `UL` süs değildir. Uno’da `int` 16 bittir (en çok 32 767): `i * 1000` int olarak hesaplanır ve i ≥ 33 için taşar. Simülatör bu ara çarpımı taşırmaz (yalnızca bir `int` değişkene atanırken 16 bite sarar), bu yüzden hata simülasyonda görünmez ama gerçek kartta bekleme süreleri saçmalar.' },
      { box: 'mistake', text: 'Simpson için aralık sayısı **çift** olmalı. N = 21 aralık seçersen son aralık hiçbir parabolle kaplanmaz (kodun ağırlık deseni 4, 2, 4, … son noktada yanlış biter) ve pencere de 21 ms olur: hem yöntem hem periyot bozulur.' },
      { recap: ['İntegral, örneklerden hesaplanır: yamuk komşu örnekleri doğruyla, Simpson üçlü örnekleri parabolle birleştirir.', 'Yamuk hatası ∝ h²·f″, Simpson hatası ∝ h⁴·f⁗; Simpson n çift olmalıdır ve kübiklere kadar tamdır.', 'Richardson: (4·T(h) − T(2h))/3 baş hata terimini siler ve Simpson’ı verir.', 'Ortalama ve RMS birer integraldir; periyodik sinyal tam periyotta eşit aralıklı örneklenirse yamuk kuralı çok doğrudur.', 'Pratikte sonucu ADC nicemlemesi ve pencere seçimi belirler; simülatörün multimetresi de v²·Δt toplayarak RMS hesaplar.'] },
      {
        check: [
          { q: 'Simpson kuralını f(x) = x³ için [0, 2] aralığında n = 2 ile uygula. Sonuç tam mı?', a: 'h = 1: (1/3)·(0 + 4·1 + 8) = 4. Tam değer 2⁴/4 = 4. Simpson kübik polinomlar için tamdır.' },
          { q: 'Yamuk kuralı hangi fonksiyonlar için hiç kesme hatası yapmaz, neden?', a: 'Doğrusal fonksiyonlar için: f″ = 0, yani kiriş eğrinin kendisidir.' },
          { q: 'Bir akım sensörü 10 ms’de bir okunuyor. Bir saatlik kaydın yamuk integrali neyi verir, birimi nedir?', a: 'Toplam yükü, ∫i dt: amper·saniye = coulomb (3600’e bölünce A·h). Pilden çekilen yükü sayan “coulomb sayacı” budur.' },
          { q: 'Aynı 20 ms’lik pencereyi 1 ms yerine 2 ms’de bir (10 aralık) örnekleseydin RMS’in doğruluğu belirgin biçimde düşer miydi?', a: 'Hayır, pek düşmez: tam periyotta eşit aralıklı örneklemede yamuk kuralı sinüsün karesi için hâlâ tamdır. Sınırlayan ADC nicemlemesi olur; ancak sinyalde yüksek harmonikler varsa örnek sayısı önem kazanır.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: INT_START }, -8, 0);
      const g = L.add('funcgen', { waveform: 'sine', freq: 50, amplitude: 2, offset: 2.5 }, 6, -4);
      const m = L.add('multimeter', { mode: 'vac' }, 6, 4);
      L.wire(L.T(g, 'Çıkış'), L.T(uno, 'A0'), 'green');
      L.wire(L.T(g, 'GND'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(g, 'Çıkış'), 'red');
      L.wire(L.T(m, 1), L.T(g, 'GND'), 'black');
      L.note('v(t) = 2,5 V + 2 V·sin(2π·50·t) → A0 · multimetre V∿ (gerçek RMS)', 6, -9);
      return L.c;
    },
    setupText: 'Sinyal jeneratörü A0’a **2,5 V kaymalı, 2 V tepe genlikli 50 Hz** sinüs veriyor; multimetre V∿ kademesinde (DC bileşen dahil gerçek RMS). Program önce bilinen bir integrali (∫₀^π sin x dx = 2) hesaplıyor, sonra A0’ı 1 ms aralıkla 21 kez örnekleyip ortalama ve RMS yazıyor. **`simpson()` boş** (0 döndürüyor).',
    steps: [
      { kind: 'calc', text: '∫₀^π sin x dx integralini n = 4 aralıklı yamuk kuralıyla hesapla (h = π/4; örnekler 0 · 0,7071 · 1 · 0,7071 · 0).', unit: '', answer: trapSin(4), tol: 0.005, why: 'h·(0/2 + 0,7071 + 1 + 0,7071 + 0/2) = 0,7854 × 2,4142 = 1,8961. Gerçek değer 2: hata %5,2. Seri monitörün ilk satırı aynı sayıyı yazar.' },
      { kind: 'measure', text: 'Seri monitörde **Ort** (yamuk kuralıyla ortalama) kaç volt?', unit: 'V', answer: (x) => sn(x, 'Ort = ') ?? 0, tol: 0.01, abs: 0.02, why: 'Sinüsün tam periyottaki ortalaması sıfırdır; geriye DC kayması kalır: 2,5 V. Tam periyotta yamuk kuralı çok doğrudur.' },
      { text: '**Görev 1:** `simpson()` fonksiyonunu yaz. Sınama integrali `Simpson(4) = 2.0046` vermeli ve seri monitördeki **RMS** multimetreyle %1 içinde uyuşmalı.', code: true, solution: INT_SOL, check: (x) => Math.abs((sn(x, 'Simpson\\(4\\) = ') ?? 0) - simpSin(4)) < 0.0005 && rmsOk(x), why: `Aynı beş örnekle hata %5,2’den %0,23’e indi: Simpson ${fmt(simpSin(4), 5)}. Parabol, eğriliği de yakalar.` },
      { kind: 'calc', text: 'Bu sinyalin kuramsal RMS değeri kaç volt? (V₀ = 2,5 V, V_m = 2 V)', unit: 'V', answer: rmsOf(2), tol: 0.01, why: '√(2,5² + 2²/2) = √8,25 = 2,872 V. DC ve AC bileşenlerin güçleri (kareleri) toplanır.' },
      { kind: 'measure', text: 'Multimetre (V∿) kaç volt gösteriyor?', unit: 'V', answer: (x) => meter(x, 'vac') ?? 0, tol: 0.01, why: 'Multimetre de v²’nin zaman ortalamasının karekökünü alır; senin 21 örneğin aynı sonucu verir.' },
      { text: '**Görev 2:** Sınama integralinde aralık sayısını `NA = 8` yap. Hataların nasıl küçüldüğüne bak: `Simpson(8)` 2,0003 olmalı.', code: true, solution: INT_SOL2, check: (x) => Math.abs((sn(x, 'Simpson\\(8\\) = ') ?? 0) - simpSin(8)) < 0.0001 && Math.abs((sn(x, 'Yamuk\\(8\\) = ') ?? 0) - trapSin(8)) < 0.0001 && noError(x), why: `Yamuk hatası ${fmt(2 - trapSin(4), 4)} → ${fmt(2 - trapSin(8), 4)} (÷${fmt((2 - trapSin(4)) / (2 - trapSin(8)), 1)}), Simpson hatası ${fmt(simpSin(4) - 2, 5)} → ${fmt(simpSin(8) - 2, 5)} (÷${fmt((simpSin(4) - 2) / (simpSin(8) - 2), 1)}): h² ve h⁴ davranışı.` },
      { text: '**Görev 3:** Sinyal jeneratörünün genliğini **1 V** yap (kayma 2,5 V kalsın). Programın RMS’i yine multimetreyle uyuşmalı.', check: (x) => Math.abs((fg(x)?.props.amplitude ?? 0) - 1) < 0.01 && Math.abs((fg(x)?.props.offset ?? 0) - 2.5) < 0.01 && rmsOk(x) && Math.abs((sn(x, 'RMS = ') ?? 0) - rmsOf(1)) < 0.03, why: `√(2,5² + 1²/2) = ${fmt(rmsOf(1), 3)} V. Genlik yarıya indi ama RMS yalnızca ${fmt(rmsOf(2) - rmsOf(1), 2)} V düştü: karelerin toplamında DC bileşen baskın.` },
    ],
    quiz: [
      { q: 'Adım h yarıya indirilirse yamuk kuralının kesme hatası kabaca nasıl değişir?', options: ['Yarıya iner', 'Dörtte bire iner', 'On altıda bire iner', 'Değişmez'], answer: 1, explain: 'Hata h² ile orantılıdır.' },
      { q: 'Simpson kuralı için aralık sayısı n nasıl olmalıdır?', options: ['Tek', 'Çift', 'Asal', '2’nin kuvveti'], answer: 1, explain: 'Her parabol iki aralığı kaplar.' },
      { q: '3 V DC üzerine binmiş 4 V tepe genlikli sinüsün RMS değeri?', options: ['3 V', '≈ 4,12 V', '5 V', '7 V'], answer: 1, explain: '√(3² + 4²/2) = √17 = 4,12 V.' },
      { q: 'RMS hesabında örnekleme penceresi neden tam periyot olmalıdır?', options: ['ADC daha hızlı çalışsın diye', 'Yarım kalan periyot ortalamayı kaydırdığı için', 'Simpson kuralı gerektirdiği için', 'Bellek yetmediği için'], answer: 1, explain: 'Periyodik sinyalin ortalaması yalnızca tam periyot(lar) üzerinde tanımlıdır.' },
    ],
    summary: ['Yamuk: h·[f₀/2 + Σf_i + f_n/2], hata ∝ h². Simpson: (h/3)·[f₀ + 4f_tek + 2f_çift + f_n], hata ∝ h⁴.', 'Ortalama ve RMS birer integraldir; pencere tam periyot olmalı.', 'V_rms = √(V₀² + V_m²/2): DC ve AC güçleri toplanır.', 'Kesme hatası yöntemden, yuvarlama hatası sonlu basamaktan gelir.'],
  },

  // ------------------------------------------------------------------ 30.4
  {
    id: 'l30-euler',
    level: 30,
    title: '30.4 Diferansiyel denklemler: Euler ve Runge–Kutta',
    tagline: 'RC devresini adım adım çöz',
    duration: '45 dk',
    parts: ['Arduino Uno', 'Direnç 10 kΩ', 'Kondansatör 10 µF', 'Voltmetre', 'Seri monitör'],
    goals: ['RC devresinin durum denklemini dv/dt = f(v) biçiminde yazmak', 'Euler yönteminin hatasını ve kararlılık sınırını (h < 2τ) hesaplamak', '4. derece Runge–Kutta adımını kodlamak', 'Sayısal çözümü gerçek devrenin ölçümüyle karşılaştırmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bu uygulamada **Başlat** düğmesine bastığında kondansatörler dolar, motorlar hızlanır, drone havalanır. Bunların hepsi diferansiyel denklemdir ve hiçbiri formülle çözülmez: simülatör zamanı küçük adımlara böler ve her adımda “şimdiki durumdan bir sonrakine” geçer. Hangi geçiş kuralını seçtiğin hem doğruluğu hem de çözümün **patlayıp patlamayacağını** belirler.' },
      { h: 'Başlangıç değer problemi' },
      { p: 'Kondansatör akımı i = C·dv/dt ve dirençten geçen akım (V_s − v)/R eşitlenince birinci derece diferansiyel denklem çıkar. Bu denklemin kapalı çözümü bilinir (üstel), ama doğrusal olmayan ya da çok elemanlı devrelerde bilinmez; simülatörler zamanı h adımlarına bölüp çözümü **adım adım** ilerletir.' },
      { formula: 'dv/dt = f(v) = (V_s − v) / τ,   v(0) = 0,   τ = R·C        Tam çözüm: v(t) = V_s·(1 − e^(−t/τ))', where: 'R = 10 kΩ, C = 10 µF → τ = 0,1 s. v(τ) = 5·(1 − e⁻¹) = 3,161 V.' },
      { p: '**Denklem nereden geliyor?** Kondansatör düğümünde KCL: dirençten gelen akım (V_s − v)/R, kondansatörün akımı C·dv/dt’ye eşittir. Her iki yanı C’ye bölünce dv/dt = (V_s − v)/(RC) olur. Sağ taraf yalnızca **şimdiki** v’ye bağlıdır: v’yi bilen, eğimi de bilir. Sayısal yöntemlerin hepsi bu eğimi kullanarak bir sonraki v’yi tahmin eder; farkları eğimi nerede ve kaç kez ölçtükleridir.' },
      { h: 'Euler yöntemi' },
      { formula: 'v_(n+1) = v_n + h·f(v_n)', where: 'Eğim adım boyunca sabit sayılır. Adım başına hata ∝ h², toplam (küresel) hata ∝ h: **1. derece** yöntem.' },
      { p: '**Türetme ve hata:** Taylor açılımı v(t + h) = v(t) + h·v′(t) + (h²/2)·v″(ξ) der. İlk iki terimi tutmak Euler’dir; atılan (h²/2)·v″ terimi adım başına **yerel hatadır**. t anına ulaşmak için t/h adım atıldığından hatalar birikir ve (t/h)·h² ∝ h kalır. h’yi yarıya indirmek hatayı ancak yarıya indirir; bedel iki kat adımdır.' },
      {
        fig: plot({
          series: [
            { fn: (t) => exactV(t, 0.1), label: 'Tam çözüm' },
            { pts: [0, 1, 2, 3, 4, 5, 6].map((i) => [i * 0.05, eulerV(0.05, i * 0.05, 0.1)]), label: 'Euler h = 0,05 s', dash: true },
            { pts: [0, 1, 2].map((i) => [i * 0.15, eulerV(0.15, i * 0.15, 0.1)]), label: 'Euler h = 0,15 s', dash: true },
          ],
          x0: 0,
          x1: 0.3,
          y0: 0,
          y1: 8,
          xlabel: 't (s)',
          ylabel: 'v (V)',
          hlines: [{ y: 5, label: 'V_s' }],
        }),
        caption: 'Euler, eğimi adımın başında alır: h büyüdükçe çözüm tam eğrinin üstüne taşar; h > τ olunca hedefi aşıp salınır.',
      },
      {
        example: {
          title: 'Örnek 1: h = τ/4 ile Euler',
          q: 'Aynı RC devresinde (τ = 0,1 s, V_s = 5 V, v(0) = 0) Euler’i h = 0,025 s ile dört adım çalıştır. v(0,1 s)’yi tam çözümle karşılaştır.',
          given: ['h/τ = 0,25', 'v_(n+1) = v_n + 0,25·(5 − v_n)'],
          steps: [
            'Yineleme v_(n+1) = 0,75·v_n + 1,25 biçimindedir; V_s’ye uzaklık her adımda 0,75 ile çarpılır: 5 − v_n = 5·0,75ⁿ.',
            `v₁ = 1,25 V, v₂ = ${fmt(eulerV(0.025, 0.05, 0.1), 4)} V, v₃ = ${fmt(eulerV(0.025, 0.075, 0.1), 4)} V, v₄ = ${fmt(E_FE, 4)} V.`,
            `Tam: 5·(1 − e⁻¹) = ${fmt(E_EX, 4)} V. Hata ${fmt(E_FE - E_EX, 4)} V (%${fmt((100 * (E_FE - E_EX)) / E_EX, 1)}).`,
            'Neden fazla? Doğru çarpan e^(−h/τ) = 0,7788 iken Euler 1 − h/τ = 0,75 kullanır: uzaklık her adımda biraz fazla küçülür.',
          ],
          result: `Euler v(0,1 s) = ${fmt(E_FE, 3)} V verir, tam değerin %${fmt((100 * (E_FE - E_EX)) / E_EX, 0)} üstünde. Hatayı %1’e indirmek için h’yi kabaca 8 kat daha küçültmek gerekir.`,
          verify: [E_FE, 5 * (1 - 0.75 ** 4), 1e-9],
        },
      },
      { h: 'Kararlılık' },
      { formula: 'e_(n+1) = (1 − h/τ)·e_n      →      |1 − h/τ| < 1   ⇔   h < 2τ', where: 'e = v − V_s. h > 2τ ise hata her adımda büyür ve işaret değiştirir: çözüm fiziksel olmayan biçimde ıraksar. τ’su çok küçük elemanlar içeren (katı / stiff) devrelerde bu sınır açık yöntemleri kullanışsız kılar; SPICE bu yüzden örtük (geri Euler, yamuk) yöntemler kullanır.' },
      { p: '**Geri (örtük) Euler:** eğimi adımın başında değil **sonunda** al: v_(n+1) = v_n + h·f(v_(n+1)). Bilinmeyen iki yanda da olduğu için her adımda bir denklem çözmek gerekir; RC için doğrusal olduğundan elle çözülür. Hata çarpanı 1/(1 + h/τ) her h için 1’den küçüktür: yöntem **koşulsuz kararlıdır**. Doğruluğu yine 1. derecedir.' },
      { formula: 'v_(n+1) = (v_n + (h/τ)·V_s) / (1 + h/τ)        e_(n+1) = e_n / (1 + h/τ)', where: 'Geri Euler, RC devresi için. Doğrusal olmayan devrede bu “denklem çözme” adımı Newton yinelemesidir (30.1).' },
      { fig: ampFig, caption: 'Hata çarpanı |g(h/τ)|: her adımda V_s’ye uzaklık bu sayıyla çarpılır. 1’in üstü ıraksama demektir. İleri Euler h/τ = 2’de, RK4 ≈ 2,79’da sınırı geçer; geri Euler hep altında kalır. Kesikli çizgi doğru cevaptır.' },
      {
        example: {
          title: 'Örnek 2: h = 2,5τ ile geri Euler',
          q: 'τ = 0,1 s, h = 0,25 s (h/τ = 2,5) seç ve 1 s boyunca (4 adım) geri Euler uygula. Aynı adımla ileri Euler ne yapardı?',
          given: ['h/τ = 2,5', 'v_(n+1) = (v_n + 2,5·5) / 3,5'],
          steps: [
            `v₁ = 12,5/3,5 = ${fmt(beV(0.25, 0.25, 0.1), 4)} V, v₂ = ${fmt(beV(0.25, 0.5, 0.1), 4)} V, v₃ = ${fmt(beV(0.25, 0.75, 0.1), 4)} V, v₄ = ${fmt(E_BE, 4)} V.`,
            `Uzaklık 5 − v her adımda 1/3,5 = ${fmt(1 / 3.5, 4)} ile çarpılır: salınım yok, aşma yok.`,
            'İleri Euler’de çarpan 1 − 2,5 = −1,5 olurdu: hata her adımda 1,5 katına çıkıp işaret değiştirir ve çözüm 0–5 V aralığından hızla kaçar (uygulamada bunu kendin göreceksin).',
          ],
          result: `Geri Euler ${fmt(E_BE, 3)} V verir (tam: ${fmt(exactV(1, 0.1), 3)} V). Büyük adımda doğruluk kaba ama çözüm fizikseldir; ileri Euler ise ıraksar.`,
          verify: [E_BE, 5 * (1 - (1 / 3.5) ** 4), 1e-9],
        },
      },
      { h: '4. derece Runge–Kutta (RK4)' },
      { formula: 'k₁ = f(v_n)      k₂ = f(v_n + h·k₁/2)      k₃ = f(v_n + h·k₂/2)      k₄ = f(v_n + h·k₃)\nv_(n+1) = v_n + h·(k₁ + 2k₂ + 2k₃ + k₄) / 6', where: 'Adım içinde dört eğim örneklenir ve Simpson benzeri ağırlıklarla ortalanır. Küresel hata ∝ h⁴.' },
      { table: { head: ['h (s)', 'Euler v(0,1 s)', 'Hata', 'RK4 v(0,1 s)', 'Hata'], rows: [0.05, 0.01, 0.001].map((h) => [fmt(h, 3), fmt(eulerV(h, 0.1, 0.1), 4), fmt(eulerV(h, 0.1, 0.1) - exactV(0.1, 0.1), 4), fmt(rk4V(h, 0.1, 0.1), 4), (rk4V(h, 0.1, 0.1) - exactV(0.1, 0.1)).toExponential(1).replace('.', ',')]) } },
      { p: '**Neden 1-2-2-1 ağırlıkları?** k₁ adımın başındaki, k₂ ve k₃ ortasındaki (iki farklı tahminle), k₄ sonundaki eğimdir. Ağırlıklar Simpson kuralının 1-4-1’idir (ortadaki 4, k₂ ve k₃ arasında 2 + 2 diye paylaşılır). Taylor açılımıyla h⁴’e kadar bütün terimler tam tutulur; yerel hata h⁵, küresel hata h⁴ ile orantılıdır. Adım başına 4 kez f hesaplanır, ama aynı doğruluk için Euler’den yüzlerce kat az adım yeter.' },
      {
        example: {
          title: 'Örnek 3: Tek RK4 adımı, h = τ',
          q: 'τ = 0,1 s, V_s = 5 V, v(0) = 0. Tek bir RK4 adımıyla (h = 0,1 s) v(0,1 s)’yi hesapla ve aynı adımlı Euler ile karşılaştır.',
          given: ['f(v) = (5 − v)/0,1 = 10·(5 − v)', 'h = 0,1 s'],
          steps: [
            'k₁ = f(0) = 50 V/s.',
            'k₂ = f(0 + 0,05·50) = f(2,5) = 25 V/s.',
            'k₃ = f(0 + 0,05·25) = f(1,25) = 37,5 V/s.',
            'k₄ = f(0 + 0,1·37,5) = f(3,75) = 12,5 V/s.',
            `v₁ = 0 + 0,1·(50 + 2·25 + 2·37,5 + 12,5)/6 = ${fmt(E_RK1, 4)} V.`,
          ],
          result: `RK4 tek adımda ${fmt(E_RK1, 3)} V (hata ${fmt((E_RK1 - E_EX) * 1000, 0)} mV); aynı adımla Euler 0 + 0,1·50 = 5 V bulurdu (hata ${fmt(5 - E_EX, 2)} V). h = τ gibi kaba bir adımda bile fark büyük.`,
          verify: [E_RK1, 3.125, 1e-9],
        },
      },
      { h: 'Simülatörün zaman adımı: geri Euler ve Gear-2' },
      { p: 'Simülatör bir kondansatörü her zaman adımında örtük bir formülle ayrıklaştırır (src/parts/basic.js). Geri Euler’de i = C·(v_n − v_(n−1))/h’dir: bu, **C/h iletkenliği** ile ona paralel, önceki gerilimden gelen bir **akım kaynağıdır** (Newton’daki diyot eşdeğerinin benzeri). Devre böylece her adımda yalnızca dirençlerden ve kaynaklardan oluşur; Newton ve Gauss eleme (30.1 ve 30.2) bu “anlık” devreyi çözer.' },
      { formula: 'Geri Euler:  i = (C/h)·(v_n − v_(n−1))\nGear-2 (BDF2):  i = (C/h)·(1,5·v_n − 2·v_(n−1) + 0,5·v_(n−2))', where: 'Adım boyu sabitse 2. dereceden Gear (BDF2) kullanılır; ilk adımlarda (geçmiş henüz yokken) ve adım boyu değiştiğinde geri Euler. İkisi de koşulsuz kararlıdır; BDF2 ayrıca AC sinyallerde geri Euler’in yapay sönümünü yok eder.' },
      { fig: compFig, caption: 'Kondansatörün her zaman adımındaki eşdeğeri: G = a·C/h iletkenliği ve geçmişten gelen akım kaynağı (geri Euler’de a = 1, Gear-2’de a = 1,5).' },
      {
        example: {
          title: 'Örnek 4: Simülatörün kendi hatası',
          q: 'Simülatörün temel adımı h = 0,5 ms. τ = 0,1 s’lik bu RC devresinde v(0,1 s)’yi geri Euler ve Gear-2 ile 200 adımda hesaplasaydık hata ne olurdu?',
          given: ['h = 0,5 ms, h/τ = 0,005', 'ilk iki adım geri Euler, sonra BDF2'],
          steps: [
            'Her adımda (a/h + 1/τ)·v_n = geçmiş/h + V_s/τ çözülür; geri Euler’de a = 1, geçmiş = v_(n−1); BDF2’de a = 1,5, geçmiş = 2·v_(n−1) − 0,5·v_(n−2).',
            `Yalnız geri Euler: hata ${fmt(E_G1 * 1000, 2)} mV (1. derece, h/τ ile orantılı).`,
            `Gear-2: hata ${fmt(E_G2 * 1e6, 1)} µV (2. derece, (h/τ)² ile orantılı).`,
            `Sağlama: h = 0,25 ms ile Gear-2 hatası ${fmt(E_GR, 1)} kat küçülür; 2. derece bir yöntemden beklenen 4 kat.`,
          ],
          result: `Simülatörün kondansatör geriliminde bıraktığı yöntem hatası mikrovolt mertebesindedir; voltmetrede gördüğün değeri belirleyen ADC adımı (4,9 mV) ve pin çıkış direncidir, ayrıklaştırma değil.`,
          verify: [E_GR, 4, 0.1],
        },
      },
      {
        list: [
          'Temel adım 0,5 ms’dir; devrede sinyal kaynağı varsa adım en çok periyodun 1/40’ına küçülür.',
          'Bir adımda Newton yakınsamazsa adım ikiye bölünüp yeniden denenir (en çok 6 kez, yani 64 parça).',
          'Örtük yöntem kararlılık sorununu çözer ama bedeli vardır: her adımda bir doğrusal (ya da Newton ile doğrusal olmayan) sistem çözülür.',
        ],
      },
      { box: 'tip', text: 'Karttaki program önce sayısal çözümü yazar, sonra **aynı deneyi devrede yapar**: kondansatörü 2 s boşaltır, pin 9’u 5 V yapar, tSon kadar bekler ve A0’ı okur. Pin çıkış direnci (25 Ω) ve ADC adımı (4,9 mV) yüzünden ölçüm, hesaptan birkaç mV sapabilir.' },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', title: 'Adım sayısını kesmek', text: '`int n = tSon / adim;` yazma. Kayan noktada 0,3/0,1 = 2,9999999999999996’dır ve `int`’e atanırken kesilir: 3 değil **2** adım atılır. Simülatörün yorumlayıcısı da gerçek C gibi keser. Koddaki `round(tSon / adim)` bu yüzden var.' },
      { box: 'mistake', text: '**Iraksamayı fiziğe yormak:** ileri Euler h > 2τ’da ±onlarca volt verir; devrede böyle bir şey yoktur. Sayısal sonuç fiziksel sınırların (burada 0…5 V) dışına çıkıyorsa önce adımı ve yöntemi sorgula.' },
      { box: 'note', title: 'Modellenmeyenler', text: 'Simülatördeki kondansatör ideal bir C’dir: kaçak akımı ve seri direnci (ESR) **modellenmez**. Gerçek bir 10 µF elektrolitikte kapasite toleransı ±%20 olabilir; bu, τ’yu ve ölçülen v(0,1 s)’yi sayısal yöntemin bütün hatalarından daha çok değiştirir.' },
      { recap: ['RC devresi dv/dt = (V_s − v)/τ verir; sayısal yöntemler eğimi kullanıp zamanı h adımlarıyla ilerletir.', 'İleri Euler: v ← v + h·f(v), hata ∝ h, kararlılık için h < 2τ.', 'Geri Euler: eğim adım sonunda alınır, her adımda denklem çözülür, her h için kararlıdır.', 'RK4: dört eğimin 1-2-2-1 ağırlıklı ortalaması, hata ∝ h⁴, kararlılık sınırı h/τ ≈ 2,79.', 'Simülatör kondansatörü Gear-2 (BDF2) ile ayrıklaştırır: her adımda C bir iletkenlik + akım kaynağına dönüşür ve hata 0,5 ms adımda mikrovolt mertebesindedir.'] },
      {
        check: [
          { q: 'τ = 2 ms olan bir RC devresinde ileri Euler h = 3 ms ile kararlı mıdır? Çözüm nasıl görünür?', a: 'h/τ = 1,5: çarpan 1 − 1,5 = −0,5, |−0,5| < 1. Kararlıdır ama işaret değiştirir: çözüm V_s’nin iki yanında salınarak söner.' },
          { q: `Euler ile h = 0,01 s’de v(0,1 s) hatası ${fmt((eulerV(0.01, 0.1, 0.1) - exactV(0.1, 0.1)) * 1000, 1)} mV. h = 0,005 s’de kabaca ne beklersin?`, a: `1. derece yöntem: yarısı, ≈ ${fmt(((eulerV(0.01, 0.1, 0.1) - exactV(0.1, 0.1)) * 1000) / 2, 1)} mV. Gerçek değer ${fmt((eulerV(0.005, 0.1, 0.1) - exactV(0.1, 0.1)) * 1000, 1)} mV.` },
          { q: 'Geri Euler neden h ne kadar büyük olursa olsun ıraksamaz?', a: 'Hata çarpanı 1/(1 + h/τ) her pozitif h için 0 ile 1 arasındadır; uzaklık her adımda küçülür ve işaret değiştirmez.' },
          { q: 'Simülatör neden açık (ileri) yöntem yerine örtük Gear-2 kullanır?', a: 'Devrede τ’ları çok farklı elemanlar (ns’lik ve s’lik) yan yana bulunur (katı sistem). Açık yöntemde en küçük τ adımı sınırlardı; örtük yöntemde adım yalnızca doğruluğa göre seçilir.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: ODE_START }, -8, 0);
      const r = L.add('resistor', { resistance: 10000 }, 4, -4);
      const c = L.add('electrolytic', { capacitance: 10 }, 8, 1, 1);
      const m = L.add('voltmeter', {}, 13, 1, 1);
      r.label = 'R';
      c.label = 'C';
      m.label = 'VM';
      L.wire(L.T(uno, '9'), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(c, '+'), 'yellow');
      L.wire(L.T(c, '−'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(c, '+'), L.T(uno, 'A0'), 'green');
      L.wire(L.T(m, '+'), L.T(c, '+'), 'yellow');
      L.wire(L.T(m, '−'), L.T(c, '−'), 'black');
      L.note('Pin 9 → R = 10 kΩ → C = 10 µF · τ = 0,1 s', 5, -9);
      return L.c;
    },
    setupText: 'Pin 9, **10 kΩ** üzerinden **10 µF** kondansatörü dolduruyor (τ = 0,1 s); kondansatör gerilimi A0’a ve voltmetreye bağlı. Program v(0,1 s) değerini Euler ile **h = 0,05 s** adımla (yalnızca 2 adım) hesaplıyor, ardından aynı deneyi devrede yapıp ölçüyor. `rk4()` boş.',
    steps: [
      { kind: 'calc', text: 'Euler ile h = 0,05 s, τ = 0,1 s için iki adım at: v₁ = 0 + h·(5 − 0)/τ, v₂ = v₁ + h·(5 − v₁)/τ. v₂ kaç volt?', unit: 'V', answer: eulerV(0.05, 0.1, 0.1), tol: 0.01, why: 'h/τ = 0,5: v₁ = 2,5 V, v₂ = 2,5 + 0,5·2,5 = 3,75 V. Seri monitördeki `Euler` satırı aynı sayıyı verir.' },
      { kind: 'calc', text: 'Tam çözüme göre v(0,1 s) = 5·(1 − e⁻¹) kaç volt?', unit: 'V', answer: exactV(0.1, 0.1), tol: 0.01, why: '5 × 0,6321 = 3,161 V. İki adımlık Euler 0,59 V (%19) fazla buldu.' },
      { kind: 'measure', text: 'Seri monitörde **Olcum** satırı (devrede t = 0,1 s’deki kondansatör gerilimi) kaç volt? (İlk ölçüm ~2 s sonra gelir.)', unit: 'V', answer: (x) => sn(x, 'Olcum: v = ') ?? 0, tol: 0.02, abs: 0.03, why: 'Gerçek devre tam çözümü izler (≈ 3,16 V); hatalı olan iri adımlı Euler’dir.' },
      { text: '**Görev 1:** `adim` değerini küçült: Euler sonucu tam çözümden en çok **0,02 V** sapsın.', code: true, solution: ODE_SOL_H, check: (x) => { const e = sn(x, 'Euler: v = '); return e != null && tauOf(x) > 0 && Math.abs(e - exactV(tSonOf(x), tauOf(x))) < 0.02 && noError(x); }, why: `Euler 1. derece: hata h ile orantılı. h = 0,001 s → ${fmt(eulerV(0.001, 0.1, 0.1), 4)} V (hata ${fmt((eulerV(0.001, 0.1, 0.1) - exactV(0.1, 0.1)) * 1000, 1)} mV). Hatayı 60 kat küçültmek için 50 kat fazla adım gerekti.` },
      { text: '**Görev 2 (kararlılık):** `adim = 0.25` ve `tSon = 1.0` yap (h = 2,5τ). Euler sonucunun 0–5 V aralığının **dışına** çıktığını gör.', code: true, solution: ODE_SOL_UNST, check: (x) => { const e = sn(x, 'Euler: v = '); const h = sn(x, 'h = '); return e != null && h != null && tauOf(x) > 0 && h > 2 * tauOf(x) && (e > 6 || e < -1) && noError(x); }, why: `Çarpan 1 − h/τ = −1,5: hata her adımda 1,5 katına çıkıp işaret değiştirir. 4 adım sonra v = 5·(1 − (−1,5)⁴) = −${fmt(Math.abs(eulerV(0.25, 1, 0.1)), 2)} V. Devredeki kondansatör ise 5 V’ta duruyor; ıraksayan fizik değil, yöntemdir.` },
      { text: '**Görev 3:** `adim = 0.05`, `tSon = 0.1` değerlerine dön ve `rk4()` içindeki adımı yaz. Aynı iki adımla RK4 sonucu tam çözümden en çok **5 mV** sapmalı.', code: true, solution: ODE_SOL_RK, check: (x) => { const r = sn(x, 'RK4: v = '); const h = sn(x, 'h = '); return r != null && h != null && h >= 0.0499 && tauOf(x) > 0 && Math.abs(r - exactV(tSonOf(x), tauOf(x))) < 0.005 && noError(x); }, why: `RK4 iki adımda ${fmt(rk4V(0.05, 0.1, 0.1), 4)} V bulur: hata ${fmt((exactV(0.1, 0.1) - rk4V(0.05, 0.1, 0.1)) * 1000, 1)} mV. Adım başına 4 türev hesabı ister ama Euler’in 100 adımda ulaşamadığı doğruluğu 2 adımda verir.` },
      { text: '**Görev 4:** Devrede R’yi **22 kΩ** yap ve koddaki `R`’yi güncelle (τ = 0,22 s). RK4 sonucu ve **Olcum** birbirini 0,05 V içinde tutmalı.', code: true, solution: ODE_SOL_R, check: (x) => { const r = sn(x, 'RK4: v = '); const o = sn(x, 'Olcum: v = '); return Math.abs(resOf(x, 'R') - 22000) < 1 && r != null && o != null && Math.abs(r - exactV(tSonOf(x), tauOf(x))) < 0.005 && Math.abs(o - r) < 0.05 && noError(x); }, why: `τ büyüdü: v(0,1 s) = 5·(1 − e^(−0,1/0,22)) = ${fmt(exactV(0.1, 0.22), 3)} V. h/τ küçüldüğü için aynı h ile yöntem daha da doğru.` },
    ],
    quiz: [
      { q: 'Euler yönteminde adım h yarıya indirilirse küresel hata kabaca ne olur?', options: ['Yarıya iner', 'Dörtte bire iner', 'On altıda bire iner', 'Değişmez'], answer: 0, explain: 'Euler 1. derecedir: hata ∝ h. RK4’te aynı değişiklik hatayı 16’ya böler.' },
      { q: 'τ = 1 ms olan RC devresinde açık (ileri) Euler hangi adımda kararsızdır?', options: ['h = 0,1 ms', 'h = 0,5 ms', 'h = 1,5 ms', 'h = 3 ms'], answer: 3, explain: 'Sınır h < 2τ = 2 ms. 1,5 ms’de çözüm salınarak da olsa söner; 3 ms’de büyür.' },
      { q: 'RK4 bir adımda türev fonksiyonunu kaç kez hesaplar?', options: ['1', '2', '4', '6'], answer: 2, explain: 'k₁…k₄: dört eğim, ağırlıkları 1-2-2-1.' },
      { q: 'Devre simülatörleri neden çoğunlukla örtük (geri Euler, yamuk) yöntem kullanır?', options: ['Daha az bellek ister', 'Katı (stiff) devrelerde büyük adımda bile kararlıdır', 'Türev gerektirmez', 'Her zaman daha doğrudur'], answer: 1, explain: 'Örtük yöntemlerde kararlılık adımı sınırlamaz; adım yalnızca doğruluk için seçilir. Bedeli her adımda denklem çözmektir.' },
    ],
    summary: ['RC: dv/dt = (V_s − v)/τ. Sayısal çözüm zamanı h adımlarıyla ilerletir.', 'Euler: v ← v + h·f(v); hata ∝ h; kararlılık için h < 2τ.', 'RK4: dört eğimin ağırlıklı ortalaması; hata ∝ h⁴.', 'Iraksayan sonuç devrenin değil, yöntemin (adımın) kusurudur.'],
  },

  // ------------------------------------------------------------------ 30.5
  {
    id: 'l30-egri',
    level: 30,
    title: '30.5 Eğri uydurma, interpolasyon ve hata analizi',
    tagline: 'Sensörü en küçük karelerle kalibre et',
    duration: '45 dk',
    parts: ['Arduino Uno', 'NTC termistör (10 kΩ, B = 3950)', 'Direnç 10 kΩ', 'Seri monitör'],
    goals: ['Ölçüm noktalarına en küçük kareler doğrusu uydurmak', 'İnterpolasyon ile eğri uydurmanın farkını ve dışdeğerleme (ekstrapolasyon) tehlikesini görmek', 'Doğrusal olmayan bir modeli değişken dönüşümüyle doğrusallaştırmak', 'Yuvarlama ve kesme hatalarını ayırt etmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Ucuz bir NTC termistörün direnci sıcaklıkla üstel değişir; mikrodenetleyici ise yalnızca 0–1023 arası bir sayı görür. O sayıyı “°C”ye çeviren bir **kalibrasyon** gerekir. 3B yazıcıların sıcak uç yazılımları bunu bir tablo ve tablo noktaları arasında doğrusal interpolasyonla yapar; laboratuvar cihazları ölçülen noktalara bir model uydurur. Hangisini, hangi modelle yaptığın, cihazının hangi sıcaklık aralığında güvenilir olduğunu belirler.' },
      { h: 'İnterpolasyon mu, eğri uydurma mı?' },
      { p: '**İnterpolasyon** eğriyi veri noktalarının tam üstünden geçirir; noktalar güvenilirse ve aradaki değer isteniyorsa kullanılır (tablo okuma). **Eğri uydurma (regresyon)** az parametreli bir modeli noktalara *en yakın* geçirir; ölçüm gürültülüyse ya da sensörün fiziksel modeli biliniyorsa tercih edilir.' },
      { formula: 'Doğrusal interpolasyon:  y = y_i + (y_(i+1) − y_i)·(x − x_i) / (x_(i+1) − x_i)', where: 'x_i ≤ x ≤ x_(i+1). Hata ∝ h²·f″: tablo sıklaştıkça hızla küçülür.' },
      {
        example: {
          title: 'Örnek 1: Tablodan 27 °C’yi okumak',
          q: `Kalibrasyon tablosunda 25 °C → ADC ${AK[1]}, 30 °C → ADC ${AK[2]}. NTC 27 °C’deyken kart ADC = ${F_A27} okuyor. Doğrusal interpolasyon kaç °C verir, hata nereden gelir?`,
          given: [`(x_i, y_i) = (${AK[1]}; 25), (x_(i+1), y_(i+1)) = (${AK[2]}; 30)`, `x = ${F_A27}`],
          steps: [
            `Eğim: (30 − 25)/(${AK[2]} − ${AK[1]}) = ${fmt(5 / (AK[2] - AK[1]), 4)} °C/ADC.`,
            `T = 25 + ${fmt(5 / (AK[2] - AK[1]), 4)}·(${F_A27} − ${AK[1]}) = ${fmt(F_T27, 2)} °C.`,
            `Hata ${fmt(F_T27 - 27, 2)} °C: biri eğrinin iki nokta arasındaki bükülmesi (kesme hatası, ∝ h²·f″), diğeri ADC’nin tamsayıya yuvarlanması (1 ADC ≈ ${fmt(5 / (AK[2] - AK[1]), 2)} °C).`,
          ],
          result: `İnterpolasyon ${fmt(F_T27, 2)} °C verir. Sık bir tabloda (5 °C aralık) eğrinin bükülmesi küçük kalır; tablo seyrekleşirse hata h² ile hızla büyür.`,
          verify: [F_T27, 27, 0.01],
        },
      },
      { h: 'En küçük kareler doğrusu' },
      { p: 'y = a·x + b doğrusu için hataların karelerinin toplamı S = Σ(y_i − a·x_i − b)² en küçük yapılır. ∂S/∂a = 0 ve ∂S/∂b = 0 koşulları iki doğrusal denklem (normal denklemler) verir:' },
      { formula: 'a = Σ(x_i − x̄)(y_i − ȳ) / Σ(x_i − x̄)²        b = ȳ − a·x̄', where: 'x̄, ȳ: ortalamalar. Doğru her zaman (x̄, ȳ) ağırlık merkezinden geçer.' },
      { p: '**Türetme:** ∂S/∂b = −2·Σ(y_i − a·x_i − b) = 0 → ȳ = a·x̄ + b: doğru ağırlık merkezinden geçer. Bunu b = ȳ − a·x̄ diye ∂S/∂a = −2·Σx_i·(y_i − a·x_i − b) = 0’a koyup düzenleyince Σ(x_i − x̄)(y_i − ȳ) = a·Σ(x_i − x̄)² kalır. Neden **kareler**? Kare, artı ve eksi sapmaların birbirini götürmesini engeller, türevi doğrusal olduğu için çözüm kapalı formda çıkar ve ölçüm gürültüsü normal dağılımlıysa en olası doğruyu verir. Bedeli: tek bir aykırı nokta doğruyu çok çeker.' },
      { table: { head: ['x', 'y', 'x − x̄', 'y − ȳ', '(x − x̄)(y − ȳ)', '(x − x̄)²'], rows: [...F_X.map((x, i) => [String(x), String(F_Y[i]), fmt(x - F1.xo, 1), fmt(F_Y[i] - F1.yo, 1), fmt((x - F1.xo) * (F_Y[i] - F1.yo), 2), fmt((x - F1.xo) ** 2, 2)]), [`Σ = ${F_X.reduce((q, x) => q + x, 0)}`, `Σ = ${F_Y.reduce((q, y) => q + y, 0)}`, 'Σ = 0', 'Σ = 0', `Σ = ${fmt(F1.a * F_X.reduce((q, x) => q + (x - F1.xo) ** 2, 0), 2)}`, `Σ = ${fmt(F_X.reduce((q, x) => q + (x - F1.xo) ** 2, 0), 2)}`]] } },
      {
        example: {
          title: 'Örnek 2: Dört noktaya en küçük kareler doğrusu',
          q: '(0, 1), (1, 3), (2, 4), (3, 8) ölçümlerine y = a·x + b doğrusunu uydur (yukarıdaki tablo). Kalan hata kareleri toplamı S nedir?',
          given: [`x̄ = ${fmt(F1.xo, 1)}, ȳ = ${fmt(F1.yo, 1)}`],
          steps: [
            `Sxy = Σ(x − x̄)(y − ȳ) = ${F_X.map((x, i) => fmt((x - F1.xo) * (F_Y[i] - F1.yo), 2)).join(' + ')} = ${fmt(F1.a * 5, 2)}; Sxx = ${F_X.map((x) => fmt((x - F1.xo) ** 2, 2)).join(' + ')} = 5.`,
            `a = Sxy/Sxx = ${fmt(F1.a, 2)}, b = ȳ − a·x̄ = ${fmt(F1.yo, 1)} − ${fmt(F1.a, 2)}·${fmt(F1.xo, 1)} = ${fmt(F1.b, 2)}.`,
            `Doğru üzerindeki değerler: ${F_X.map((x) => fmt(F1.a * x + F1.b, 1)).join(', ')}; sapmalar: ${F_X.map((x, i) => fmt(F_Y[i] - F1.a * x - F1.b, 1)).join(', ')}.`,
            `S = ${F_X.map((x, i) => fmt((F_Y[i] - F1.a * x - F1.b) ** 2, 2)).join(' + ')} = ${fmt(F_S, 2)}.`,
          ],
          result: `y = ${fmt(F1.a, 1)}·x + ${fmt(F1.b, 1)}. Doğru hiçbir noktadan geçmez; sapmaların toplamı sıfırdır ve kareleri toplamı ${fmt(F_S, 1)}, başka hiçbir doğruda bu kadar küçük olamaz.`,
          verify: [F1.a, 2.2, 1e-9],
        },
      },
      {
        fig: plot({
          series: [
            { pts: Array.from({ length: 41 }, (_, i) => [adcOf(i * 2), i * 2]), label: 'NTC bölücü (gerçek)' },
            { fn: lineT, label: 'En küçük kareler doğrusu', dash: true },
          ],
          x0: 200,
          x1: 950,
          y0: 0,
          y1: 80,
          xlabel: 'ADC',
          ylabel: 'T (°C)',
          marks: TK.map((t, i) => ({ x: AK[i], y: t })),
        }),
        caption: `Beş kalibrasyon noktası (20–40 °C) ve uydurulan doğru: T = ${fmt(FIT.a, 4)}·ADC ${FIT.b < 0 ? '−' : '+'} ${fmt(Math.abs(FIT.b), 2)}. Aralığın içinde iyi, dışında giderek kötü.`,
      },
      { fig: residFig, caption: 'Doğru modelinin hatası (T_dogru − T). 20–40 °C arasında birkaç onda bir derece; aralığın dışında model ile sensörün biçimi ayrışır ve hata hızla büyür. Dikey çizgiler kalibrasyon aralığının (20 °C ve 40 °C) sınırlarıdır; kalibrasyon noktaları (işaretler) yalnızca kapsadıkları aralık için bilgi taşır.' },
      { h: 'Doğrusallaştırma' },
      { formula: 'R(T) = R₀·e^(B·(1/T − 1/T₀))      →      ln R = B·(1/T) + c', where: 'T kelvin. x = 1/T, y = ln R alınırsa model **doğru** olur; eğim B (≈ 3950 K), kesim c = ln R₀ − B/T₀. Üstel, kuvvet (y = a·x^b) ve benzeri modeller böyle log dönüşümüyle doğrusal regresyona indirgenir.' },
      { p: 'Bölücüde NTC üstte, 10 kΩ alttadır: ADC = 1023·10k/(R + 10k) → R = 10 kΩ·(1023/ADC − 1). 25 °C’de R = 10 kΩ, gerilim 2,5 V, ADC ≈ 511.' },
      { p: 'Simülatördeki NTC tam olarak bu Beta modeliyle tanımlıdır (src/parts/basic.js): R = 10 kΩ·e^(3950·(1/T − 1/298,15)). Bu yüzden doğrusallaştırılmış uydurma burada neredeyse kusursuzdur; kalan küçük sapma yalnızca ADC değerlerinin tamsayıya yuvarlanmasından gelir. Gerçek termistörler Beta modelinden biraz sapar; geniş aralıkta Steinhart–Hart denklemi (1/T = A + B·ln R + C·(ln R)³) kullanılır ve bu da üç bilinmeyenli doğrusal bir en küçük kareler problemidir.' },
      {
        example: {
          title: 'Örnek 3: İki noktadan B katsayısı',
          q: `Tablonun uç noktalarını kullan: 20 °C → ADC ${AK[0]}, 40 °C → ADC ${AK[4]}. Her ADC’yi NTC direncine çevir ve ln R = B/T + c doğrusunun eğimini iki noktadan bul.`,
          given: ['R = 10 kΩ·(1023/ADC − 1)', 'T = t + 273,15 (kelvin)'],
          steps: [
            `R(20 °C) = 10 000·(1023/${AK[0]} − 1) = ${fmt(rNtc(AK[0]), 0)} Ω; R(40 °C) = 10 000·(1023/${AK[4]} − 1) = ${fmt(rNtc(AK[4]), 0)} Ω.`,
            `ln R: ${fmt(Math.log(rNtc(AK[0])), 4)} ve ${fmt(Math.log(rNtc(AK[4])), 4)}; 1/T: ${sci(1 / 293.15, 4)} ve ${sci(1 / 313.15, 4)} K⁻¹.`,
            `B = Δ(ln R) / Δ(1/T) = ${fmt(Math.log(rNtc(AK[0])) - Math.log(rNtc(AK[4])), 4)} / ${sci(1 / 293.15 - 1 / 313.15, 4)} = ${fmt(F_B2, 0)} K.`,
          ],
          result: `İki noktayla B ≈ ${fmt(F_B2, 0)} K (katalog değeri 3950 K). Fark ADC yuvarlamasından gelir; beş noktanın en küçük kareler uydurması bu tür rastgele hataların etkisini ortalar.`,
          verify: [F_B2, 3950, 0.01],
        },
      },
      { h: 'Hata türleri' },
      { table: { head: ['Hata', 'Kaynağı', 'Örnek', 'Nasıl azalır?'], rows: [['Kesme', 'Sonsuz işlemi sonlu kesmek', 'Taylor serisini 2 terimde bırakmak; integralde h', 'Daha küçük h, daha yüksek dereceli yöntem'], ['Yuvarlama', 'Sayının sonlu basamakla tutulması', '32 bit float ≈ 7 basamak; 0,1 tam yazılamaz', 'Yakın sayıları çıkarmaktan kaçın; double'], ['Model', 'Yanlış fonksiyon biçimi', 'Üstel sensöre doğru uydurmak', 'Fiziksel model, doğrusallaştırma'], ['Ölçüm', 'Gürültü, nicemleme', 'ADC adımı 4,9 mV', 'Ortalama alma, daha çok nokta']] } },
      { box: 'mistake', text: '**Yok olma (cancellation):** birbirine çok yakın iki sayı çıkarılınca baştaki basamaklar sadeleşir, geriye yuvarlama gürültüsü kalır. Ders kitaplarındaki a = (nΣxy − ΣxΣy)/(nΣx² − (Σx)²) biçimi tam da böyledir; bu yüzden kodda **ortalamadan sapmalarla** yazılmış eşdeğeri kullanılıyor.' },
      {
        example: {
          title: 'Örnek 4: 32 bit float’ta iki formül',
          q: 'Beta uydurmasındaki x_i = 1/T_i değerleri 3,19·10⁻³ ile 3,41·10⁻³ arasındadır. Gerçek bir Uno’daki 32 bit float ile ders kitabı formülünün paydası nΣx² − (Σx)² hesaplanırsa kaç basamak kaybolur?',
          given: ['32 bit float: ≈ 7 anlamlı basamak', 'n = 5'],
          steps: [
            `nΣx² = ${sci(F_NAIVE.big, 6)}; (Σx)² neredeyse aynı büyüklükte.`,
            `Fark (payda) = ${sci(F_NAIVE.den, 4)}: büyük terimlerden ≈ 10^${fmt(F_LOST, 1)} kat küçük, yani ≈ ${fmt(F_LOST, 1)} basamak sadeleşti; 7 basamaktan ≈ ${fmt(7 - F_LOST, 1)} güvenilir basamak kaldı.`,
            `Bu formülle bulunan eğim 64 bitlik sonuçtan ${fmt(Math.abs(F_NAIVE.a - F_B64), 2)} K sapar; ortalamadan sapmalarla yazılan formül 32 bitte bile ${fmt(Math.abs(F_CENT32 - F_B64), 3)} K içinde kalır.`,
          ],
          result: 'Önce ortalamayı çıkarmak, küçük farkları büyük sayıların gölgesinden kurtarır. Simülatör 64 bit hesapladığı için bu farkı göstermez; hesap burada Math.fround ile 32 bit taklit edilerek yapıldı.',
          verify: [F_CENT32, F_B64, 1e-5],
        },
      },
      { box: 'tip', text: 'Sayısal türevde iki hata çekişir: h küçüldükçe kesme hatası (∝ h) azalır ama f(x + h) − f(x) farkındaki yuvarlama hatası (∝ ε/h) büyür; en iyi h ≈ √ε civarındadır. Simülatörde `float` 64 bit hesaplandığı için 32 bitlik yuvarlama etkileri burada görünmez; gerçek Uno’da görünür.' },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: '**log ile log10’u karıştırmak:** C’de `log(x)` doğal logaritmadır (ln); on tabanlı olan `log10(x)`’tur. Beta modeli ln R ile yazılır; log10 kullanırsan eğim B/ln 10 ≈ B/2,303 çıkar.' },
      { box: 'mistake', text: '**Celsius ile 1/T:** 1/T dönüşümü yalnızca **kelvin** ile doğrudur. t Celsius iken 1/(t + 273,15) yerine 1/t yazarsan nokta çiftleri doğru üzerinde durmaz ve 0 °C’de sıfıra bölersin.' },
      { box: 'note', title: 'Modellenmeyenler', text: 'Simülatörde NTC’nin sıcaklığını ayar olarak sen verirsin; içinden geçen akımın onu ısıtması (öz ısınma) **modellenmez**. Gerçek devrede bölücü akımı NTC’yi birkaç onda bir derece ısıtabilir; bu yüzden ölçüm akımı küçük tutulur. ADC referansının (5 V) oynaması da gerçek kartta ek bir hata kaynağıdır.' },
      { recap: ['İnterpolasyon noktalardan geçer (tablo okuma), eğri uydurma az parametreli bir modeli noktalara en yakın geçirir.', 'En küçük kareler: S = Σ(y − a·x − b)² en küçük; a = Sxy/Sxx, b = ȳ − a·x̄, doğru ağırlık merkezinden geçer.', 'Üstel modeller log dönüşümüyle doğrusallaşır: ln R = B·(1/T) + c; doğru biçimli model aralık dışında da tutar.', 'Uydurmanın kalitesi yalnızca veri aralığında geçerlidir; yanlış biçimli modelle dışdeğerleme hızla bozulur.', 'Yakın sayıları çıkarmak 32 bit float’ta basamak yok eder: toplamları ortalamadan sapmalarla hesapla.'] },
      {
        check: [
          { q: 'Beş kalibrasyon noktasına 4. dereceden bir polinom uydurursan S ne olur? Bu iyi bir kalibrasyon mudur?', a: 'Beş parametre beş noktadan tam geçer, S = 0 olur (aslında interpolasyon). Ama polinom noktalar arasında ve özellikle dışında salınabilir; ölçüm gürültüsünü de “öğrenir”. Az parametreli, fiziğe uygun model daha güvenilirdir.' },
          { q: 'Doğru modelinin 20–40 °C içindeki en büyük hatası yaklaşık ne kadardır, 60 °C’de neden çok daha büyüktür?', a: `Aralık içinde ≈ ${fmt(Math.max(...[20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40].map((t) => Math.abs(lineT(adcOf(t)) - t))), 1)} °C. Dışarıda eğri büküldüğü hâlde doğru düz devam eder; hata dışdeğerleme mesafesiyle hızla büyür.` },
          { q: 'Kalibrasyon noktalarını neden ölçmek istediğin aralığın uçlarına da koymalısın?', a: 'Böylece her ölçüm iç değerleme olur. Uç noktası olmayan bir aralıkta ölçüm yapmak dışdeğerlemedir ve model hatası kontrolsüz büyür.' },
          { q: 'En küçük kareler doğrusunun sapmalarının toplamı neden her zaman sıfırdır?', a: '∂S/∂b = 0 koşulu tam olarak Σ(y_i − a·x_i − b) = 0 demektir: doğru, artı ve eksi sapmaları dengeleyecek biçimde ağırlık merkezinden geçer.' },
        ],
      },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: FIT_START }, -8, 0);
      const n = L.add('ntc', { temperature: 32 }, 5, -4);
      const r = L.add('resistor', { resistance: 10000 }, 9, 0, 1);
      n.label = 'NTC';
      r.label = 'R';
      L.wire(L.T(uno, '5V'), L.T(n, 0), 'red');
      L.wire(L.T(n, 1), L.T(r, 0), 'yellow');
      L.wire(L.T(r, 1), L.T(uno, 'GND'), 'black');
      L.wire(L.T(n, 1), L.T(uno, 'A0'), 'green');
      L.note('5 V → NTC → A0 → 10 kΩ → GND · NTC sıcaklığı: 32 °C', 5, -9);
      return L.c;
    },
    setupText: `**NTC + 10 kΩ** gerilim bölücüsü A0’a bağlı; NTC’nin sıcaklığı **32 °C**. Programda beş noktalı kalibrasyon tablosu var (20–40 °C → ADC ${AK[0]}–${AK[4]}). Tablo içi **interpolasyon** çalışıyor; en küçük kareler fonksiyonu \`ekk()\` yarım: eğim ve kesim 0 kalıyor.`,
    steps: [
      { kind: 'calc', text: `Tablodan elle interpolasyon yap: 30 °C → ADC ${AK[2]}, 35 °C → ADC ${AK[3]}. ADC = ${adcOf(32)} okunuyorsa sıcaklık kaç °C?`, unit: '°C', answer: interpT(adcOf(32)), tol: 0.01, why: `30 + 5·(${adcOf(32)} − ${AK[2]})/(${AK[3]} − ${AK[2]}) = ${fmt(interpT(adcOf(32)), 2)} °C. Gerçek sıcaklık 32 °C: iki yakın nokta arasında eğri neredeyse doğrudur.` },
      { kind: 'measure', text: 'Seri monitörde **T_interp** kaç °C?', unit: '°C', answer: (x) => sn(x, 'T_interp = ') ?? 0, tol: 0.01, why: 'El hesabınla aynı; NTC’nin gerçek sıcaklığından farkı 0,1 °C’nin altında (çoğu 30–35 °C arasındaki doğrusal ara değerleme hatası, bir kısmı ADC nicemlemesi).' },
      { text: '**Görev 1:** `ekk()` içinde Sxy ve Sxx toplamlarını, ardından `egim` ve `kesim` değerlerini hesapla. **T_dogru**, NTC sıcaklığını **0,5 °C** içinde vermeli.', code: true, solution: FIT_SOL, check: (x) => { const t = tDogru(x); const a = sn(x, 'Dogru: a1 = '); return t != null && a != null && a > 0 && Math.abs(t - ntcT(x)) <= 0.5 && Math.abs(ntcT(x) - 30) <= 10 && noError(x); }, why: `a1 = ${fmt(FIT.a, 5)} °C/ADC, b1 = ${FIT.b < 0 ? '−' : ''}${fmt(Math.abs(FIT.b), 3)} °C. Doğru beş noktanın hiçbirinden tam geçmez ama hepsine en yakın olanıdır; 32 °C’de ${fmt(lineT(adcOf(32)), 2)} °C verir.` },
      { kind: 'predict', text: 'NTC 60 °C’ye ısıtılırsa (kalibrasyon aralığının dışı) doğru modeli ne gösterir?', options: ['Tam 60 °C', 'Birkaç derece düşük', 'Birkaç derece yüksek', 'Negatif bir değer'], answer: 1, why: 'Sıcaklık arttıkça ADC’nin duyarlığı azalır (eğri yukarı bükülür); 20–40 °C’nin eğimiyle uzatılan doğru bu bükülmeyi bilmez ve düşük kalır.' },
      { text: '**Görev 2:** NTC’nin sıcaklığını **60 °C** yap ve T_dogru’ya bak: hata **3 °C’den büyük** olmalı.', check: (x) => { const t = tDogru(x); return ntcT(x) === 60 && t != null && sn(x, 'Dogru: a1 = ') > 0 && Math.abs(t - 60) > 3 && Math.abs(t - 60) < 15 && noError(x); }, why: `ADC = ${adcOf(60)} → doğru ${fmt(lineT(adcOf(60)), 1)} °C der: ${fmt(60 - lineT(adcOf(60)), 1)} °C eksik. **Dışdeğerleme** (ekstrapolasyon), modelin biçimi yanlışsa güvenilmezdir; uydurmanın kalitesi yalnızca verinin kapsadığı aralıkta geçerlidir.` },
      { text: '**Görev 3:** Modeli doğrusallaştır: `setup()` içinde X[i] = 1/(Tk[i] + 273.15), Y[i] = log(10000·(1023/Ak[i] − 1)) dizilerini doldur, `ekk(X, Y, M)` çağır, `B = egim; c0 = kesim;` ata. NTC 60 °C’deyken **T_beta** 1 °C içinde doğru olmalı.', code: true, solution: FIT_SOL2, check: (x) => { const t = tBeta(x); const B = sn(x, 'Beta: B = '); return ntcT(x) >= 55 && t != null && B != null && Math.abs(B - 3950) < 150 && Math.abs(t - ntcT(x)) <= 1 && noError(x); }, why: 'Aynı beş nokta, aynı `ekk()` fonksiyonu; yalnızca eksenler değişti. Model artık sensörün fiziğiyle aynı biçimde olduğundan aralığın 20 °C dışında bile doğru. Bulunan B ≈ 3950 K, NTC’nin katalog değeridir; küçük sapma ADC değerlerinin tamsayıya yuvarlanmasından gelir.' },
      { kind: 'calc', text: 'ADC 1 basamak (1 LSB) yanlış okursa doğru modelinde sıcaklık kaç °C kayar? (a1 değerini kullan)', unit: '°C', answer: FIT.a, tol: 0.03, why: `ΔT = a1·ΔADC = ${fmt(FIT.a, 4)} °C. Nicemleme hatası bu kadardır; daha iyi çözünürlük için birçok okumanın ortalaması alınır.` },
    ],
    quiz: [
      { q: 'En küçük kareler doğrusu neyi en küçük yapar?', options: ['Hataların toplamını', 'Hataların karelerinin toplamını', 'En büyük hatayı', 'Eğimi'], answer: 1, explain: 'S = Σ(y_i − a·x_i − b)². Kare almak işaretleri yok eder ve büyük sapmaları daha çok cezalandırır.' },
      { q: 'y = A·e^(k·x) modelini doğrusal regresyonla uydurmak için hangi dönüşüm yapılır?', options: ['x → ln x', 'y → ln y', 'y → 1/y', 'x → x²'], answer: 1, explain: 'ln y = ln A + k·x: eğim k, kesim ln A.' },
      { q: '(1, 2), (2, 4), (3, 6) noktalarına uydurulan doğrunun eğimi?', options: ['1', '2', '3', '4'], answer: 1, explain: 'Noktalar zaten y = 2x doğrusu üzerinde: a = 2, b = 0.' },
      { q: 'Birbirine çok yakın iki float sayıyı çıkarmak neden tehlikelidir?', options: ['Taşma olur', 'Anlamlı basamaklar sadeleşir, yuvarlama hatası baskın kalır', 'Sonuç her zaman sıfırdır', 'İşlem çok yavaştır'], answer: 1, explain: 'Yok olma (catastrophic cancellation): 7 basamaklı iki sayının ilk 5 basamağı aynıysa farkta yalnızca 2 güvenilir basamak kalır.' },
    ],
    summary: ['İnterpolasyon noktalardan geçer; eğri uydurma en yakın geçer (en küçük kareler).', 'a = Σ(x − x̄)(y − ȳ)/Σ(x − x̄)², b = ȳ − a·x̄.', 'Üstel modeller log dönüşümüyle doğrusallaşır: ln R = B/T + c.', 'Kesme hatası yöntemden, yuvarlama hatası sonlu basamaktan gelir; dışdeğerleme model yanlışsa güvenilmezdir.'],
  },
];
