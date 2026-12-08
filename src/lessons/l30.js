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
      { p: 'Seri diyot–direnç devresinde KVL: **Vs = I·R + V_d**. Diyot akımı Shockley denklemiyle verilir; akımı yerine koyunca bilinmeyen V_d hem üstelin içinde hem dışında kalır. Bu **aşkın (transandant)** denklemin kapalı çözümü yoktur; kökü sayısal yöntemle aranır. Devre simülatörleri (SPICE ve bu uygulama) her zaman adımında tam olarak bunu yapar.' },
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
      { formula: 'n ≥ log₂((b − a) / ε)', where: 'ε: istenen aralık genişliği. [0, 1] V aralığını 1 mV’a indirmek için n = log₂(1000) = 9,97 → 10 adım; her adım yaklaşık bir ikilik basamak (bit) kazandırır.' },
      { h: 'Newton–Raphson' },
      { p: 'f, bulunulan noktada teğetiyle değiştirilir ve teğetin sıfırı yeni tahmin olur. Köke yakınken hata her adımda **karesiyle** küçülür (ikinci dereceden yakınsama): doğru basamak sayısı her adımda yaklaşık ikiye katlanır.' },
      { formula: 'v_(k+1) = v_k − f(v_k) / f′(v_k)        f′(v) = (I_s / nV_T)·e^(v / nV_T) + 1/R', where: 'Durdurma ölçütü: |v_(k+1) − v_k| < ε (kodda 1 µV).' },
      { table: { head: ['Yöntem', 'Gereken', 'Yakınsama', 'Zayıf yanı'], rows: [['İkiye bölme', 'İşaret değiştiren aralık', 'Doğrusal (adım başına 1 bit)', 'Yavaş'], ['Newton–Raphson', 'Türev + iyi başlangıç', 'İkinci dereceden', 'Kötü başlangıçta yavaşlar ya da ıraksar'], ['Kiriş (secant)', 'İki başlangıç noktası', 'Üstel ≈ 1,62', 'Türev gerekmez; garanti yok']] } },
      { box: 'mistake', text: '**Kötü başlangıç:** v₀ küçükse diyot eğrisi neredeyse yataydır (f′ ≈ 1/R) ve ilk adım tahmini volt mertebesinde ileri fırlatır; oradan geri dönüş adım başına yalnızca ≈ nV_T (49 mV) olur. SPICE bu yüzden eklem gerilimi adımını sınırlar (pnjlim). v₀ = 0 seçilirse ilk adım ≈ 5 V’a gider; gerçek Uno’da 32 bit `float` e^102’yi tutamaz (taşma → `inf`, sonra `nan`).' },
      { box: 'tip', text: 'Simülatörde `float` ve `double` 64 bit hesaplanır; gerçek Uno’da ikisi de 32 bittir (≈ 7 anlamlı basamak). Bu yüzden durdurma toleransını 1 µV’tan küçük seçmenin gerçek kartta anlamı yoktur.' },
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
      { h: 'Düğüm denklemlerinden matrise' },
      { p: 'Her düğüme KCL yazılınca n bilinmeyenli n doğrusal denklem çıkar. Dirençli devrede katsayı matrisi **iletkenlik matrisi G**’dir ve gözle kurulabilir: köşegen eleman o düğüme bağlı **tüm** iletkenliklerin toplamı, köşegen dışı eleman iki düğüm arasındaki iletkenliğin **eksi** işaretlisidir. Sağ taraf, kaynaklardan düğüme giren akımdır.' },
      { fig: gaussFig, caption: 'Üç düğümlü devre: d1, d2, d3 bilinmeyen; kaynak 5 V hem R1 hem R7 üzerinden besliyor.' },
      { formula: 'G = [ 1/R1+1/R2+1/R4    −1/R2                 0\n      −1/R2                1/R2+1/R3+1/R5    −1/R3\n      0                    −1/R3                 1/R3+1/R6+1/R7 ]\ni = [ V_s/R1,  0,  V_s/R7 ]ᵀ', where: `kΩ ile çalışınca iletkenlik mS, akım mA çıkar. Bu devrede G₁₁ = ${fmt(N2.G[0][0], 4)} mS, G₂₂ = ${fmt(N2.G[1][1], 4)} mS, G₃₃ = ${fmt(N2.G[2][2], 4)} mS.` },
      { h: 'Gauss eleme' },
      { p: '**İleri eleme:** k. sütunda pivotun (A[k][k]) altındaki her eleman, pivot satırının **m = A[i][k]/A[k][k]** katı o satırdan çıkarılarak sıfırlanır; aynı işlem sağ tarafa da uygulanır. Sonuç üst üçgen bir sistemdir. **Geri yerine koyma:** son denklemde tek bilinmeyen kalır; bulunur, bir üst denklemde yerine konur ve yukarı doğru çıkılır.' },
      { formula: 'x_i = ( b_i − Σ_(j>i) A_ij·x_j ) / A_ii        i = n−1, …, 0', where: 'Eleme ≈ n³/3, geri yerine koyma ≈ n²/2 çarpma ister: n iki katına çıkınca süre 8 katına çıkar.' },
      { p: `Bu devrede ilk çarpan m₂₁ = G₂₁/G₁₁ = ${fmt(N2.G[1][0] / N2.G[0][0], 4)}; eleme sonunda son satır ${fmt(N2.U[2][2], 4)}·V3 = ${fmt(N2.c[2], 4)} olur → V3 = ${fmt(N2.v[2], 3)} V, ardından V2 = ${fmt(N2.v[1], 3)} V ve V1 = ${fmt(N2.v[0], 3)} V.` },
      { box: 'mistake', text: '**Sıfır ya da çok küçük pivot:** A[k][k] = 0 ise bölme tanımsızdır; çok küçükse çarpan devleşir ve yuvarlama hatası büyür. Çare **kısmi pivotlama**: sütundaki mutlak değerce en büyük eleman pivot satırına alınır (satır değiş tokuşu). İletkenlik matrisi köşegen baskın olduğundan bu devrede pivotlama gerekmez.' },
      { table: { head: ['Yöntem', 'Tür', 'Ne zaman?'], rows: [['Gauss eleme / LU', 'Doğrudan', 'Küçük–orta, yoğun matris (devre simülatörleri)'], ['Gauss–Seidel, Jacobi', 'Yinelemeli', 'Çok büyük, seyrek, köşegen baskın sistemler'], ['Cramer kuralı', 'Determinant', 'Yalnız 2×2, 3×3 el hesabı (n! işlem)']] } },
      { box: 'tip', text: 'C’de `1 / 2` tamsayı bölmesidir ve **0** verir; `1 / R2` ifadesinde R2 `float` olduğu için bölme ondalıklıdır. Sabitleri `1.0` biçiminde yazmak bu tuzağı önler.' },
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
      { text: '**Görev 1:** `geriYerineKoyma()` fonksiyonunu yaz. Seri monitördeki V1, V2, V3 üç voltmetreyle **5 mV** içinde uyuşmalı.', code: true, solution: GAUSS_SOL, check: (x) => gaussOk(x), why: `V1 = ${fmt(N2.v[0], 3)} V, V2 = ${fmt(N2.v[1], 3)} V, V3 = ${fmt(N2.v[2], 3)} V. Simülatör de aynı düğüm denklemlerini (değiştirilmiş düğüm analizi) çözer; fark yalnızca voltmetrelerin 10 MΩ yükünden gelir (< 1 mV).` },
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
      { h: 'Kesme hatası' },
      { formula: 'E_yamuk ≈ −(b − a)·h²·f″(ξ) / 12        E_Simpson ≈ −(b − a)·h⁴·f⁗(ξ) / 180', where: 'h yarıya inerse yamuk hatası 4’e, Simpson hatası 16’ya bölünür. Bu, yöntemin bıraktığı **kesme** hatasıdır; sayıların sonlu basamakla tutulmasından gelen **yuvarlama** hatasından ayrıdır.' },
      { table: { head: ['n', 'Yamuk', 'Hata', 'Simpson', 'Hata'], rows: [4, 8, 16].map((n) => [String(n), fmt(trapSin(n), 5), fmt(2 - trapSin(n), 5), fmt(simpSin(n), 5), fmt(simpSin(n) - 2, 5)]) } },
      { h: 'Ortalama ve RMS' },
      { formula: 'V_ort = (1/T)·∫ v dt        V_rms = √[ (1/T)·∫ v² dt ]', where: 'Pencere T tam periyot(lar) olmalıdır. DC kayması V₀ ve tepe genliği V_m olan sinüs için V_rms = √(V₀² + V_m²/2).' },
      { box: 'tip', text: 'Periyodik bir sinyal **tam periyot** üzerinde eşit aralıklı örneklenirse yamuk kuralı beklenenden çok daha doğrudur: uç düzeltme terimleri birbirini götürür. Bu yüzden 20 örnekle bile ortalama neredeyse tam çıkar; hatayı belirleyen ADC’nin 4,9 mV’luk adımıdır.' },
      { box: 'mistake', text: 'Pencere tam periyot değilse (ör. 25 Hz’lik sinyalde 20 ms = yarım periyot) ortalama ve RMS yanlış çıkar. Ölçü aletleri bu yüzden pencereyi şebeke periyodunun tam katı seçer.' },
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
      { h: 'Başlangıç değer problemi' },
      { p: 'Kondansatör akımı i = C·dv/dt ve dirençten geçen akım (V_s − v)/R eşitlenince birinci derece diferansiyel denklem çıkar. Bu denklemin kapalı çözümü bilinir (üstel), ama doğrusal olmayan ya da çok elemanlı devrelerde bilinmez; simülatörler zamanı h adımlarına bölüp çözümü **adım adım** ilerletir.' },
      { formula: 'dv/dt = f(v) = (V_s − v) / τ,   v(0) = 0,   τ = R·C        Tam çözüm: v(t) = V_s·(1 − e^(−t/τ))', where: 'R = 10 kΩ, C = 10 µF → τ = 0,1 s. v(τ) = 5·(1 − e⁻¹) = 3,161 V.' },
      { h: 'Euler yöntemi' },
      { formula: 'v_(n+1) = v_n + h·f(v_n)', where: 'Eğim adım boyunca sabit sayılır. Adım başına hata ∝ h², toplam (küresel) hata ∝ h: **1. derece** yöntem.' },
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
      { h: 'Kararlılık' },
      { formula: 'e_(n+1) = (1 − h/τ)·e_n      →      |1 − h/τ| < 1   ⇔   h < 2τ', where: 'e = v − V_s. h > 2τ ise hata her adımda büyür ve işaret değiştirir: çözüm fiziksel olmayan biçimde ıraksar. τ’su çok küçük elemanlar içeren (katı / stiff) devrelerde bu sınır açık yöntemleri kullanışsız kılar; SPICE bu yüzden örtük (geri Euler, yamuk) yöntemler kullanır.' },
      { h: '4. derece Runge–Kutta (RK4)' },
      { formula: 'k₁ = f(v_n)      k₂ = f(v_n + h·k₁/2)      k₃ = f(v_n + h·k₂/2)      k₄ = f(v_n + h·k₃)\nv_(n+1) = v_n + h·(k₁ + 2k₂ + 2k₃ + k₄) / 6', where: 'Adım içinde dört eğim örneklenir ve Simpson benzeri ağırlıklarla ortalanır. Küresel hata ∝ h⁴.' },
      { table: { head: ['h (s)', 'Euler v(0,1 s)', 'Hata', 'RK4 v(0,1 s)', 'Hata'], rows: [0.05, 0.01, 0.001].map((h) => [fmt(h, 3), fmt(eulerV(h, 0.1, 0.1), 4), fmt(eulerV(h, 0.1, 0.1) - exactV(0.1, 0.1), 4), fmt(rk4V(h, 0.1, 0.1), 4), (rk4V(h, 0.1, 0.1) - exactV(0.1, 0.1)).toExponential(1).replace('.', ',')]) } },
      { box: 'tip', text: 'Karttaki program önce sayısal çözümü yazar, sonra **aynı deneyi devrede yapar**: kondansatörü 2 s boşaltır, pin 9’u 5 V yapar, tSon kadar bekler ve A0’ı okur. Pin çıkış direnci (25 Ω) ve ADC adımı (4,9 mV) yüzünden ölçüm, hesaptan birkaç mV sapabilir.' },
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
      { h: 'İnterpolasyon mu, eğri uydurma mı?' },
      { p: '**İnterpolasyon** eğriyi veri noktalarının tam üstünden geçirir; noktalar güvenilirse ve aradaki değer isteniyorsa kullanılır (tablo okuma). **Eğri uydurma (regresyon)** az parametreli bir modeli noktalara *en yakın* geçirir; ölçüm gürültülüyse ya da sensörün fiziksel modeli biliniyorsa tercih edilir.' },
      { formula: 'Doğrusal interpolasyon:  y = y_i + (y_(i+1) − y_i)·(x − x_i) / (x_(i+1) − x_i)', where: 'x_i ≤ x ≤ x_(i+1). Hata ∝ h²·f″: tablo sıklaştıkça hızla küçülür.' },
      { h: 'En küçük kareler doğrusu' },
      { p: 'y = a·x + b doğrusu için hataların karelerinin toplamı S = Σ(y_i − a·x_i − b)² en küçük yapılır. ∂S/∂a = 0 ve ∂S/∂b = 0 koşulları iki doğrusal denklem (normal denklemler) verir:' },
      { formula: 'a = Σ(x_i − x̄)(y_i − ȳ) / Σ(x_i − x̄)²        b = ȳ − a·x̄', where: 'x̄, ȳ: ortalamalar. Doğru her zaman (x̄, ȳ) ağırlık merkezinden geçer.' },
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
      { h: 'Doğrusallaştırma' },
      { formula: 'R(T) = R₀·e^(B·(1/T − 1/T₀))      →      ln R = B·(1/T) + c', where: 'T kelvin. x = 1/T, y = ln R alınırsa model **doğru** olur; eğim B (≈ 3950 K), kesim c = ln R₀ − B/T₀. Üstel, kuvvet (y = a·x^b) ve benzeri modeller böyle log dönüşümüyle doğrusal regresyona indirgenir.' },
      { p: 'Bölücüde NTC üstte, 10 kΩ alttadır: ADC = 1023·10k/(R + 10k) → R = 10 kΩ·(1023/ADC − 1). 25 °C’de R = 10 kΩ, gerilim 2,5 V, ADC ≈ 511.' },
      { h: 'Hata türleri' },
      { table: { head: ['Hata', 'Kaynağı', 'Örnek', 'Nasıl azalır?'], rows: [['Kesme', 'Sonsuz işlemi sonlu kesmek', 'Taylor serisini 2 terimde bırakmak; integralde h', 'Daha küçük h, daha yüksek dereceli yöntem'], ['Yuvarlama', 'Sayının sonlu basamakla tutulması', '32 bit float ≈ 7 basamak; 0,1 tam yazılamaz', 'Yakın sayıları çıkarmaktan kaçın; double'], ['Model', 'Yanlış fonksiyon biçimi', 'Üstel sensöre doğru uydurmak', 'Fiziksel model, doğrusallaştırma'], ['Ölçüm', 'Gürültü, nicemleme', 'ADC adımı 4,9 mV', 'Ortalama alma, daha çok nokta']] } },
      { box: 'mistake', text: '**Yok olma (cancellation):** birbirine çok yakın iki sayı çıkarılınca baştaki basamaklar sadeleşir, geriye yuvarlama gürültüsü kalır. Ders kitaplarındaki a = (nΣxy − ΣxΣy)/(nΣx² − (Σx)²) biçimi tam da böyledir; bu yüzden kodda **ortalamadan sapmalarla** yazılmış eşdeğeri kullanılıyor.' },
      { box: 'tip', text: 'Sayısal türevde iki hata çekişir: h küçüldükçe kesme hatası (∝ h) azalır ama f(x + h) − f(x) farkındaki yuvarlama hatası (∝ ε/h) büyür; en iyi h ≈ √ε civarındadır. Simülatörde `float` 64 bit hesaplandığı için 32 bitlik yuvarlama etkileri burada görünmez; gerçek Uno’da görünür.' },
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
      { kind: 'measure', text: 'Seri monitörde **T_interp** kaç °C?', unit: '°C', answer: (x) => sn(x, 'T_interp = ') ?? 0, tol: 0.01, why: 'El hesabınla aynı; NTC’nin gerçek sıcaklığından farkı 0,1 °C’nin altında (ADC nicemlemesi).' },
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
