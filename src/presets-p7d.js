// Proje partisi p7d — projesi olmayan üniversite dersleri (seviye 23 sinyaller ve sistemler, 24 elektromanyetik,
// 25 elektrik makineleri) için föylü laboratuvar projeleri. Kalıp presets-p6f.js ile aynıdır: tasarım değerleri
// aşağıdaki sabitlerden kodla hesaplanır; UNI_META[ad].report bir lab föyüdür. Föylerdeki "Simülasyon" sütunu
// P7D_SIM'den gelir; tests/presets-p7d.test.js bu değerleri yeniden ölçüp hem kuramla hem föyle karşılaştırır.
import { table } from './presets-extra.js';
import { MOTORS, PROPS } from './drone/catalog.js';
import { motorPoint } from './drone/design.js';

const GA = 'Üniversite: analog elektronik ve devre teorisi';
const GP = 'Üniversite: güç elektroniği ve kontrol';
const GD = 'Üniversite: sayısal ve gömülü sistemler';

/** Ondalık virgüllü sayı */
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
/** İngilizce metin için ondalık noktalı sayı */
const fe = (v, d = 2) => v.toFixed(d).replace(/^-/, '−');
const par = (a, b) => (a * b) / (a + b);
const TAU = 2 * Math.PI;
const MU0 = 4 * Math.PI * 1e-7;
const EPS0 = 8.854e-12;
const RG = 50; // Ω — sinyal jeneratörünün çıkış direnci

/** Karmaşık sayı yardımcıları ([re, im]) */
const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  },
  inv: (a) => cx.div([1, 0], a),
  par: (a, b) => cx.div(cx.mul(a, b), cx.add(a, b)),
  abs: (a) => Math.hypot(a[0], a[1]),
  arg: (a) => Math.atan2(a[1], a[0]),
};

// ======================================================================================
// 1. (l23-lti) Hareketli ortalama FIR süzgeci: adım ve dürtü cevabı — Arduino
export const FIR = { N: 8, Ts: 10, f: 1, full: 1023 };
/** Tamsayılı hareketli ortalamanın adım cevabı s[n] (n = 0…N+1) ve farkı h[n] = s[n] − s[n−1] */
FIR.step = Array.from({ length: FIR.N + 2 }, (_, n) => Math.floor((FIR.full * Math.min(n + 1, FIR.N)) / FIR.N));
FIR.imp = FIR.step.map((s, n) => s - (n ? FIR.step[n - 1] : 0));
FIR.rise = FIR.N * FIR.Ts; // ms — adım cevabının yükselme süresi
FIR.fz = 1000 / (FIR.N * FIR.Ts); // Hz — ilk sıfır (|H| = 0)

export const FIR_CODE = `// Hareketli ortalama (FIR) süzgeci: y[n] = (x[n] + x[n-1] + ... + x[n-7]) / 8
// Dürtü cevabı h[n] = 1/8 (n = 0..7), sonra 0. A0'daki kare dalganın her yükselen kenarında
// süzgecin adım cevabını s[n] ve farkını (dürtü cevabı) seri monitöre yazar.
const int N = 8;
const int Ts = 10;                // örnekleme periyodu (ms), fs = 100 Hz
int x[N];                         // son N örnek (dairesel tampon)
int k = 0;
long toplam = 0;
int onceki = 0;
int sayac = -1;                   // kenardan sonraki örnek sırası (-1: kayıt yok)
int s[10];
unsigned long sonraki = 0;

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < N; i++) x[i] = 0;
}

void loop() {
  if (millis() < sonraki) return;
  sonraki = sonraki + Ts;
  int yeni = analogRead(A0);
  toplam = toplam - x[k] + yeni;  // konvolüsyon: toplam = x[n] + ... + x[n-7]
  x[k] = yeni;
  k = (k + 1) % N;
  int y = toplam / N;
  if (onceki < 512 && yeni >= 512) sayac = 0;   // adım geldi
  onceki = yeni;
  if (sayac >= 0) {
    s[sayac] = y;
    sayac++;
    if (sayac == 10) {
      Serial.print("adim:");
      for (int i = 0; i < 10; i++) {
        Serial.print(" ");
        Serial.print(s[i]);
      }
      Serial.println();
      Serial.print("durtu:");
      for (int i = 0; i < 10; i++) {
        Serial.print(" ");
        if (i == 0) Serial.print(s[0]);
        else Serial.print(s[i] - s[i - 1]);
      }
      Serial.println();
      sayac = -1;
    }
  }
}
`;

function firLab() {
  const { c, add, W } = table('uno', FIR_CODE, { x: -8, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const fg = add('funcgen', { waveform: 'square', freq: FIR.f, amplitude: 2.5, offset: 2.5, duty: 50 }, { x: 7, z: -4 }, 1);
  const sc = add('scope', { timeDiv: 0.1, vDiv1: 2, vDiv2: 2 }, { x: 8, z: 5 });
  fg.label = 'x(t): 0–5 V kare, 1 Hz';
  W(fg, 'Çıkış', b, 'A0', 'green');
  W(fg, 'GND', b, 'GND', 'black');
  W(sc, 'CH1', b, 'A0', 'green');
  W(sc, 'GND', b, 'GND', 'black');
  return c;
}

// ======================================================================================
// 2. (l23-fourier) Kare dalgadan sinüs: LC süzgeçle temel harmoniği ayıklama
export const SQF = { A: 5, f: 300, L: 0.1, RL: 2, C: 1e-6, R: 330 };
SQF.f0 = 1 / (TAU * Math.sqrt(SQF.L * SQF.C));
/** Jeneratör iç gerilimine göre çıkışın transfer fonksiyonu (50 Ω iç direnç dahil) */
SQF.H = (f) => {
  const w = TAU * f;
  const zp = cx.par([SQF.R, 0], cx.inv([0, w * SQF.C]));
  return cx.div(zp, cx.add([RG + SQF.RL, w * SQF.L], zp));
};
/** n. harmonik genliği: girişte 4A/(nπ), çıkışta |H(nf)| ile çarpılır */
SQF.bin = (n) => (n % 2 ? (4 * SQF.A) / (n * Math.PI) : 0);
SQF.bout = (n) => SQF.bin(n) * cx.abs(SQF.H(n * SQF.f));
SQF.a1 = SQF.bout(1);
SQF.r3in = SQF.bin(3) / SQF.bin(1);
SQF.r3out = SQF.bout(3) / SQF.bout(1);
/** Fourier toplamından çıkışın tepe-tepe değeri ve THD (ilk 199 harmonik) */
{
  let hi = -Infinity;
  let lo = Infinity;
  for (let k = 0; k < 2000; k++) {
    const t = k / 2000 / SQF.f;
    let v = 0;
    for (let n = 1; n < 200; n += 2) {
      const h = SQF.H(n * SQF.f);
      v += SQF.bin(n) * cx.abs(h) * Math.sin(TAU * n * SQF.f * t + cx.arg(h));
    }
    hi = Math.max(hi, v);
    lo = Math.min(lo, v);
  }
  SQF.pp = hi - lo;
  let s2 = 0;
  for (let n = 3; n < 200; n += 2) s2 += SQF.bout(n) ** 2;
  SQF.thdOut = Math.sqrt(s2) / SQF.a1;
  SQF.thdIn = Math.sqrt((Math.PI ** 2) / 8 - 1);
}

function squareToSine() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'square', freq: SQF.f, amplitude: SQF.A, offset: 0 }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const l = add('inductor', { inductance: SQF.L * 1000, resistance: SQF.RL }, { x: -6, z: -5 });
  const cc = add('capacitor', { capacitance: SQF.C * 1e6, kind: 'film', ratedVoltage: 63 }, { x: 0, z: 1 }, 1);
  const rl = add('resistor', { resistance: SQF.R, ratedPower: 0.5 }, { x: 5, z: 1 }, 1);
  const sc = add('scope', { timeDiv: 0.001, vDiv1: 5, vDiv2: 5 }, { x: 5, z: 8 });
  const vm = add('multimeter', { mode: 'vac' }, { x: 11, z: 0 });
  fg.label = 'Kare (±5 V, 300 Hz)';
  l.label = 'L (100 mH)';
  cc.label = 'C (1 µF)';
  rl.label = 'R_yük';
  vm.label = 'V_çıkış (RMS)';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', l, 0, 'red');
  W(l, 1, cc, 0, 'orange');
  W(cc, 1, g, 0, 'black');
  W(rl, 0, cc, 0, 'orange');
  W(rl, 1, g, 0, 'black');
  W(vm, 0, cc, 0, 'orange');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', cc, 0, 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 3. (l23-bode) Faz ilerletici (lead) ağ: Bode genlik ve faz ölçümü
export const LEAD = { R1: 10000, R2: 1000, C: 100e-9, A: 2 };
LEAD.alpha = LEAD.R2 / (LEAD.R1 + LEAD.R2);
LEAD.fz = 1 / (TAU * LEAD.R1 * LEAD.C);
LEAD.fp = 1 / (TAU * par(LEAD.R1, LEAD.R2) * LEAD.C);
LEAD.fm = Math.sqrt(LEAD.fz * LEAD.fp);
LEAD.phm = (Math.asin((1 - LEAD.alpha) / (1 + LEAD.alpha)) * 180) / Math.PI;
/** H(jω) = V_çıkış / V_giriş (giriş = jeneratör ucu) */
LEAD.H = (f) => {
  const z1 = cx.par([LEAD.R1, 0], cx.inv([0, TAU * f * LEAD.C]));
  return cx.div([LEAD.R2, 0], cx.add(z1, [LEAD.R2, 0]));
};
LEAD.mag = (f) => cx.abs(LEAD.H(f));
LEAD.ph = (f) => (cx.arg(LEAD.H(f)) * 180) / Math.PI;
LEAD.fs = [20, Math.round(LEAD.fm), 4000];

function leadNet() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: LEAD.fs[1], amplitude: LEAD.A, offset: 0 }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const r1 = add('resistor', { resistance: LEAD.R1, kind: 'metal', tolerance: 1 }, { x: -5, z: -7 });
  const cc = add('capacitor', { capacitance: LEAD.C * 1e6, kind: 'film' }, { x: -5, z: -2 });
  const r2 = add('resistor', { resistance: LEAD.R2, kind: 'metal', tolerance: 1 }, { x: 2, z: 2 }, 1);
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 1, vDiv2: 1 }, { x: 8, z: 4 });
  fg.label = 'Jeneratör (sinüs)';
  r1.label = 'R1';
  cc.label = 'C';
  r2.label = 'R2';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', r1, 0, 'red');
  W(fg, 'Çıkış', cc, 0, 'red');
  W(r1, 1, r2, 0, 'orange');
  W(cc, 1, r2, 0, 'orange');
  W(r2, 1, g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', r2, 0, 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 4. (l23-ikinci) Süspansiyonun elektriksel benzeşimi: RLC ile sönüm seçimi
/** kütle ↔ L, yay esnekliği ↔ C, amortisör ↔ R. Basamak: 0 → 5 V (tümsekten inme) */
export const SUS = { L: 1, RL: 10, C: 4.7e-6, Ra: 82, Rb: 470, V: 5, f: 2 };
SUS.w0 = 1 / Math.sqrt(SUS.L * SUS.C);
SUS.f0 = SUS.w0 / TAU;
SUS.Z0 = Math.sqrt(SUS.L / SUS.C);
SUS.zeta = (R) => (R + RG + SUS.RL) / (2 * SUS.Z0);
SUS.Mp = (z) => (z < 1 ? Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : 0);
SUS.tp = (z) => Math.PI / (SUS.w0 * Math.sqrt(1 - z * z));
SUS.ts = (z) => 4 / (z * SUS.w0);
SUS.zs = SUS.zeta(SUS.Ra); // yumuşak (yalnız R_a)
SUS.zh = SUS.zeta(SUS.Ra + SUS.Rb); // sert (R_a + R_b)
SUS.Ropt = Math.SQRT2 * SUS.Z0 - RG - SUS.RL; // ζ = 0,707 için toplam amortisör direnci

function suspension() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'square', freq: SUS.f, amplitude: SUS.V / 2, offset: SUS.V / 2 }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const ra = add('resistor', { resistance: SUS.Ra, ratedPower: 0.5 }, { x: -8, z: -6 });
  const rb = add('resistor', { resistance: SUS.Rb, ratedPower: 0.5 }, { x: -3, z: -6 });
  const sw = add('switch', { closed: true }, { x: -3, z: -2 });
  const l = add('inductor', { inductance: SUS.L * 1000, resistance: SUS.RL }, { x: 3, z: -6 });
  const cc = add('capacitor', { capacitance: SUS.C * 1e6, kind: 'film', ratedVoltage: 63 }, { x: 8, z: 0 }, 1);
  const sc = add('scope', { timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }, { x: 3, z: 6 });
  fg.label = 'Yol: 0 → 5 V basamak';
  ra.label = 'R_a (amortisör)';
  rb.label = 'R_b (sert kademe)';
  sw.label = 'Yumuşak (R_b baypas)';
  l.label = 'L (kütle)';
  cc.label = 'C (yay)';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', ra, 0, 'red');
  W(ra, 1, rb, 0, 'orange');
  W(ra, 1, sw, 0, 'orange');
  W(rb, 1, l, 0, 'orange');
  W(sw, 1, l, 0, 'orange');
  W(l, 1, cc, 0, 'orange');
  W(cc, 1, g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', cc, 0, 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 5. (l23-ornekleme) Örtüşme önleyici RC süzgeç: 93 Hz parazitin ADC’de 7 Hz’e katlanması
export const AAF = { fs: 100, f: 93, A: 1, R: 10000, C: 1e-6 };
AAF.alias = Math.abs(AAF.f - Math.round(AAF.f / AAF.fs) * AAF.fs);
AAF.fc = 1 / (TAU * (AAF.R + RG) * AAF.C);
AAF.Hm = (f, R = AAF.R) => 1 / Math.hypot(1, TAU * f * (R + RG) * AAF.C);
/** ADC tepe-tepe (sayım): 2A·|H|·1023/5 */
AAF.pp = (f, R = AAF.R) => (2 * AAF.A * AAF.Hm(f, R) * 1023) / 5;

export const AAF_CODE = `// Örtüşme deneyi: A0 her 10 ms'de örneklenir (fs = 100 Hz). 1 s'lik pencerede
// orta seviyeyi yukarı geçiş sayısı (görünen frekans) ve örneklerin tepe-tepe değeri yazılır.
const int Ts = 10;
unsigned long sonraki = 0;
unsigned long pencere = 1000;
int onceki = 512;
int gecis = 0;
int enk = 1023;
int enb = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  unsigned long simdi = millis();
  if (simdi >= sonraki) {
    sonraki = sonraki + Ts;
    int x = analogRead(A0);
    if (onceki < 512 && x >= 512) gecis++;
    onceki = x;
    if (x < enk) enk = x;
    if (x > enb) enb = x;
  }
  if (simdi >= pencere) {
    pencere = pencere + 1000;
    Serial.print("f=");
    Serial.print(gecis);
    Serial.print(" Hz  pp=");
    Serial.println(enb - enk);
    gecis = 0;
    enk = 1023;
    enb = 0;
  }
}
`;

function antiAlias() {
  const { c, add, W } = table('uno', AAF_CODE, { x: -8, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const fg = add('funcgen', { waveform: 'sine', freq: AAF.f, amplitude: AAF.A, offset: 2.5 }, { x: 13, z: -5 }, 1);
  const r = add('resistor', { resistance: AAF.R }, { x: 7, z: -8 });
  const sw = add('switch', { closed: false }, { x: 7, z: -4 });
  const cc = add('capacitor', { capacitance: AAF.C * 1e6, kind: 'film' }, { x: 3, z: 2 }, 1);
  const sc = add('scope', { timeDiv: 0.02, vDiv1: 1, vDiv2: 1 }, { x: 10, z: 5 });
  fg.label = 'Parazit (93 Hz)';
  r.label = 'R (10 kΩ)';
  sw.label = 'Süzgeç baypas';
  cc.label = 'C (1 µF)';
  W(fg, 'GND', b, 'GND', 'black');
  W(fg, 'Çıkış', r, 1, 'yellow');
  W(fg, 'Çıkış', sw, 1, 'yellow');
  W(r, 0, cc, 0, 'green');
  W(sw, 0, cc, 0, 'green');
  W(cc, 0, b, 'A0', 'green');
  W(cc, 1, b, 'GND', 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', cc, 0, 'blue');
  W(sc, 'GND', b, 'GND', 'black');
  return c;
}

// ======================================================================================
// 6. (l24-gauss) Kapasitif sıvı seviye sensörü: eş eksenli silindirin sığası
/** İç elektrot yarıçapı a, dış b, boy H; sıvı etanol (ε_r ≈ 24,3, yalıtkan) */
export const LVL = { a: 0.01, b: 0.012, H: 1, er: 24.3, Rs: 10000, f: 1000, A: 5, hs: [0, 0.5, 1] };
LVL.C0 = (TAU * EPS0 * LVL.H) / Math.log(LVL.b / LVL.a); // boş tank (F)
LVL.C = (h) => LVL.C0 * (1 + ((LVL.er - 1) * h) / LVL.H);
LVL.VR = (C) => ((LVL.A / Math.SQRT2) * LVL.Rs) / Math.hypot(LVL.Rs + RG, 1 / (TAU * LVL.f * C));
/** Ölçülen V_R’den sığa ve seviye */
LVL.Cof = (vr) => 1 / (TAU * LVL.f * Math.sqrt(((LVL.A / Math.SQRT2) * LVL.Rs / vr) ** 2 - (LVL.Rs + RG) ** 2));
LVL.hOf = (C) => ((C / LVL.C0 - 1) * LVL.H) / (LVL.er - 1);
LVL.E = (V, r) => V / (r * Math.log(LVL.b / LVL.a)); // iki silindir arasında alan (V/m)

function levelSensor() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: LVL.f, amplitude: LVL.A, offset: 0 }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const cx0 = add('capacitor', { capacitance: +(LVL.C(0.5) * 1e6).toFixed(6), kind: 'film', ratedVoltage: 63 }, { x: -5, z: -5 });
  const rs = add('resistor', { resistance: LVL.Rs, kind: 'metal', tolerance: 1 }, { x: 2, z: 1 }, 1);
  const vm = add('multimeter', { mode: 'vac' }, { x: 9, z: 1 });
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 5, vDiv2: 1 }, { x: 3, z: 8 });
  fg.label = 'Uyarma (1 kHz, 5 V tepe)';
  cx0.label = 'C_x (seviye sensörü)';
  rs.label = 'R_s (10 kΩ)';
  vm.label = 'V_R (RMS)';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', cx0, 0, 'red');
  W(cx0, 1, rs, 0, 'orange');
  W(rs, 1, g, 0, 'black');
  W(vm, 0, rs, 0, 'orange');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', rs, 0, 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 7. (l24-ampere) Ferrit çubuklu bobin: Ampère yasasıyla tasarım ve 1 kHz’de reaktans ölçümü
/** N sarım, çubuk çapı d, sargı boyu l, çubuğun etkin geçirgenliği μ_e, 0,3 mm emaye tel */
export const COIL = { N: 200, d: 0.01, l: 0.05, mue: 100, dw: 0.3e-3, rho: 1.72e-8, f: 1000, A: 5, Rsh: 10 };
COIL.Ac = (Math.PI * COIL.d ** 2) / 4;
COIL.L = (MU0 * COIL.mue * COIL.N ** 2 * COIL.Ac) / COIL.l;
COIL.wire = COIL.N * Math.PI * (COIL.d + COIL.dw); // m
COIL.Rw = (COIL.rho * COIL.wire) / ((Math.PI * COIL.dw ** 2) / 4);
COIL.B = (I) => (MU0 * COIL.mue * COIL.N * I) / COIL.l;
COIL.XL = TAU * COIL.f * COIL.L;
COIL.Z = Math.hypot(COIL.Rw, COIL.XL);
COIL.I = COIL.A / Math.SQRT2 / Math.hypot(RG + COIL.Rsh + COIL.Rw, COIL.XL);
COIL.VL = COIL.I * COIL.Z;
COIL.Vsh = COIL.I * COIL.Rsh;
COIL.Lmh = Math.round(COIL.L * 1e5) / 100; // mH, iki basamak
COIL.Rwr = Math.round(COIL.Rw * 100) / 100;

function ferriteCoil() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: COIL.f, amplitude: COIL.A, offset: 0 }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  const l = add('inductor', { inductance: COIL.Lmh, resistance: COIL.Rwr }, { x: -5, z: -5 });
  const sh = add('resistor', { resistance: COIL.Rsh, kind: 'metal', tolerance: 1 }, { x: 2, z: 1 }, 1);
  const vl = add('multimeter', { mode: 'vac' }, { x: -4, z: -9 });
  const vs = add('multimeter', { mode: 'vac' }, { x: 9, z: 1 });
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 2, vDiv2: 0.5 }, { x: 4, z: 8 });
  fg.label = 'Jeneratör (1 kHz)';
  l.label = 'L (ferrit çubuk, 200 sarım)';
  sh.label = 'Şönt 10 Ω';
  vl.label = 'V_L (RMS)';
  vs.label = 'V_şönt (RMS)';
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', l, 0, 'red');
  W(l, 1, sh, 0, 'orange');
  W(sh, 1, g, 0, 'black');
  W(vl, 0, l, 0, 'red');
  W(vl, 1, l, 1, 'orange');
  W(vs, 0, sh, 0, 'orange');
  W(vs, 1, g, 0, 'black');
  W(sc, 'CH1', fg, 'Çıkış', 'yellow');
  W(sc, 'CH2', sh, 0, 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 8. (l24-faraday) Akım trafosu (SCT-013-000): AC yük akımını yalıtımlı ölçme
export const CT = { V: 12, Rsrc: 0.2, Rsh: 0.1, Rload: 4, N: 2000, Rb: [33, 100] };
CT.Ip = (R = CT.Rload) => CT.V / (CT.Rsrc + CT.Rsh + 0.001 + R);
CT.Vb = (Rb, R = CT.Rload) => (CT.Ip(R) / CT.N) * Rb;

function currentTransformer() {
  const { c, add, W } = table();
  const ac = add('acsource', { vrms: CT.V, freq: 50 }, { x: -13, z: 0 }, 1);
  const sh = add('shunt', { resistance: CT.Rsh, ratedPower: 2 }, { x: -8, z: -6 });
  const ct = add('sct013', { model: '000' }, { x: -1, z: -6 });
  const rl = add('resistor', { resistance: CT.Rload, ratedPower: 50, kind: 'wire' }, { x: 7, z: -1 }, 1);
  const rb = add('resistor', { resistance: CT.Rb[0], kind: 'metal', tolerance: 1 }, { x: -1, z: 4 }, 1);
  const m1 = add('multimeter', { mode: 'vac' }, { x: -8, z: 3 });
  const m2 = add('multimeter', { mode: 'vac' }, { x: 5, z: 7 });
  ac.label = 'Şebeke (12 V, 50 Hz)';
  sh.label = 'Şönt 0,1 Ω';
  ct.label = 'CT (SCT-013-000, 1:2000)';
  rl.label = 'R_yük';
  rb.label = 'R_b (yük direnci)';
  m1.label = 'I_p (1 mV = 10 mA)';
  m2.label = 'V_b (RMS)';
  W(ac, 'L', sh, 0, 'red');
  W(sh, 1, ct, 'I+', 'red');
  W(ct, 'I−', rl, 0, 'red');
  W(rl, 1, ac, 'N', 'black');
  W(rb, 0, ct, 'OUT', 'white');
  W(rb, 1, ct, 'COM', 'black');
  W(m1, 0, sh, 0, 'blue');
  W(m1, 1, sh, 1, 'blue');
  W(m2, 0, rb, 0, 'green');
  W(m2, 1, rb, 1, 'black');
  return c;
}

// ======================================================================================
// 9. (l24-lorentz) Hall etkili akım ölçümü: ACS712 ile elektromıknatıs akımı (Arduino)
export const HAL = { V: 12, Rem: 40, sens: 0.185, Vcc: 5, n: 1, B: 0 };
HAL.I = (k) => (k * HAL.V) / HAL.Rem / (1 + (k * 0.0012) / HAL.Rem); // k mıknatıs paralel
HAL.out = (I) => HAL.Vcc / 2 + HAL.sens * I;
HAL.adc = (v) => Math.round((v / HAL.Vcc) * 1023);
HAL.lsb = HAL.Vcc / 1023 / HAL.sens; // A / sayım
HAL.zero = HAL.adc(HAL.Vcc / 2);
HAL.read = (I) => ((HAL.adc(HAL.out(I)) - HAL.zero) * HAL.Vcc) / 1023 / HAL.sens;
/** Hall gerilimi V_H = I·B/(n·q·t): InSb benzeri ince levha örneği (yalnız föy hesabı) */
HAL.VH = { I: 1e-3, B: 0.05, n: 1e22, t: 1e-6 };
HAL.VH.v = (HAL.VH.I * HAL.VH.B) / (HAL.VH.n * 1.602e-19 * HAL.VH.t);

export const HAL_CODE = `// ACS712-05B (185 mV/A): akım Hall elemanının yanından geçen bakır yoldan akar, oluşan B alanı
// Hall gerilimine, o da yükseltilip VCC/2 çevresinde çıkış gerilimine dönüşür.
const float DUYARLILIK = 0.185;  // V/A
float sifir = 0;                 // açılışta (akım yokken) ölçülen orta nokta

float ortalama() {
  long top = 0;
  for (int i = 0; i < 100; i++) top += analogRead(A0);
  return top / 100.0;
}

void setup() {
  Serial.begin(9600);
  delay(500);                    // besleme otursun
  sifir = ortalama();            // şalterler açıkken sıfır ayarı
  Serial.print("sifir=");
  Serial.println(sifir);
}

void loop() {
  float ham = ortalama();
  float volt = (ham - sifir) * 5.0 / 1023.0;
  float akim = volt / DUYARLILIK;
  Serial.print("ham=");
  Serial.print(ham);
  Serial.print(" I=");
  Serial.print(akim, 3);
  Serial.println(" A");
  delay(250);
}
`;

function hallCurrent() {
  const { c, add, W } = table('uno', HAL_CODE, { x: -8, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const ps = add('dcsupply', { voltage: HAL.V }, { x: 14, z: 6 }, 1);
  const cs = add('acs712', { range: 5 }, { x: 3, z: -6 });
  const s1 = add('switch', { closed: false }, { x: 8, z: -9 });
  const s2 = add('switch', { closed: false }, { x: 8, z: -4 });
  const em1 = add('electromagnet', {}, { x: 13, z: -7 }, 1);
  const em2 = add('electromagnet', {}, { x: 13, z: -2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 4, z: 6 });
  ps.label = '12 V';
  cs.label = 'ACS712-05B';
  s1.label = 'EM1 şalteri';
  s2.label = 'EM2 şalteri';
  em1.label = 'EM1 (40 Ω)';
  em2.label = 'EM2 (40 Ω)';
  vm.label = 'V_OUT';
  W(ps, '+', cs, 'IP+', 'red');
  W(cs, 'IP−', s1, 0, 'red');
  W(cs, 'IP−', s2, 0, 'red');
  W(s1, 1, em1, 0, 'red');
  W(s2, 1, em2, 0, 'red');
  W(em1, 1, ps, '−', 'black');
  W(em2, 1, ps, '−', 'black');
  W(ps, '−', b, 'GND', 'black');
  W(cs, 'VCC', b, '5V', 'red');
  W(cs, 'GND', b, 'GND', 'black');
  W(cs, 'OUT', b, 'A0', 'green');
  W(vm, 0, cs, 'OUT', 'green');
  W(vm, 1, b, 'GND', 'black');
  return c;
}

// ======================================================================================
// 10. (l24-maxwell) Kapasitif besleme: X2 kondansatörün yer değiştirme akımıyla LED sürme
export const CAPD = { V: 230, f: 50, C: 0.22e-6, Rs: 100, Rbl: 1e6, nLed: 3, Cf: 470e-6, Rled: 220 };
CAPD.Vp = CAPD.V * Math.SQRT2;
CAPD.Xc = 1 / (TAU * CAPD.f * CAPD.C);
CAPD.Iac = CAPD.V / Math.hypot(CAPD.Rs, CAPD.Xc); // çıkış kısa devre olsaydı (RMS)
/** Çıkış V_dc′ (LED dizisi + iki köprü diyodu) iken ortalama DC akım: I = 4·f·C·(V_p − V_dc′) */
CAPD.Idc = (vdc) => 4 * CAPD.f * CAPD.C * (CAPD.Vp - vdc);
/** Kondansatör akımının RMS’i: iletimde i = C·dv/dt, ölü bölgede 0 (θ = acos(1 − 2V_dc′/V_p)) */
CAPD.Irms = (vdc) => {
  const th = Math.acos(1 - (2 * vdc) / CAPD.Vp);
  const I0 = CAPD.Vp * TAU * CAPD.f * CAPD.C;
  // her yarım periyotta tepeden sonra θ kadar ölü bölge: ∫cos² (θ…π) / π
  const integ = (Math.PI - th) / 2 + Math.sin(2 * th) / 4;
  return I0 * Math.sqrt(integ / Math.PI);
};
/** Tasarım: kırmızı LED ≈ 1,9 V, köprü diyodu ≈ 0,7 V → I = 4fC(V_p − 3V_LED − 2V_D)/(1 + 4fC·R_LED) */
CAPD.VLED = 1.9;
CAPD.VD = 0.7;
CAPD.IdcTh = (4 * CAPD.f * CAPD.C * (CAPD.Vp - CAPD.nLed * CAPD.VLED - 2 * CAPD.VD)) / (1 + 4 * CAPD.f * CAPD.C * CAPD.Rled);
CAPD.VdcTh = CAPD.nLed * CAPD.VLED + CAPD.IdcTh * CAPD.Rled;

function capDropper() {
  const { c, add, W } = table();
  const ac = add('acsource', { vrms: CAPD.V, freq: CAPD.f }, { x: -14, z: 0 }, 1);
  const rs = add('resistor', { resistance: CAPD.Rs, ratedPower: 1 }, { x: -10, z: -6 });
  const cx2 = add('x2cap', { capacitance: CAPD.C * 1e6 }, { x: -5, z: -6 });
  const rbl = add('resistor', { resistance: CAPD.Rbl, ratedPower: 0.5 }, { x: -5, z: -9 });
  const br = add('bridge', {}, { x: -3, z: 1 }, 1);
  const cf = add('electrolytic', { capacitance: CAPD.Cf * 1e6, ratedVoltage: 25 }, { x: 2, z: 4 }, 1);
  const zd = add('zener', { vz: 12 }, { x: 5, z: 4 }, 3);
  const leds = [0, 1, 2].map((i) => add('led', { color: 'red' }, { x: 9, z: -6 + 4 * i }, 1));
  const rled = add('resistor', { resistance: CAPD.Rled, ratedPower: 0.25 }, { x: 12, z: 7 });
  const am = add('multimeter', { mode: 'a' }, { x: 14, z: 1 });
  const vac = add('multimeter', { mode: 'vac' }, { x: -10, z: 3 });
  const vdc = add('multimeter', { mode: 'vdc' }, { x: 5, z: 9 });
  ac.label = 'Şebeke 230 V';
  rs.label = 'R_s (100 Ω)';
  cx2.label = 'C_X2 (220 nF)';
  rbl.label = 'R_boşaltma (1 MΩ)';
  br.label = 'Köprü';
  cf.label = 'C_f (470 µF)';
  zd.label = 'DZ (12 V koruma)';
  leds.forEach((l, i) => (l.label = `LED${i + 1}`));
  rled.label = 'R_LED (220 Ω)';
  am.label = 'I_LED';
  vac.label = 'V_Rs (RMS, 1 mV = 10 µA)';
  vdc.label = 'V_dc';
  W(ac, 'L', rs, 0, 'red');
  W(rs, 1, cx2, 0, 'red');
  W(rbl, 0, cx2, 0, 'red');
  W(rbl, 1, cx2, 1, 'red');
  W(cx2, 1, br, 1, 'red');
  W(br, 2, ac, 'N', 'blue');
  W(br, '+', cf, '+', 'orange');
  W(cf, '−', br, '−', 'black');
  W(zd, 'Katot', cf, '+', 'orange');
  W(zd, 'Anot', cf, '−', 'black');
  W(cf, '+', leds[0], 'Anot', 'orange');
  W(leds[0], 'Katot', leds[1], 'Anot', 'orange');
  W(leds[1], 'Katot', leds[2], 'Anot', 'orange');
  W(leds[2], 'Katot', rled, 0, 'orange');
  W(rled, 1, am, 0, 'orange');
  W(am, 1, cf, '−', 'black');
  W(vac, 0, rs, 0, 'red');
  W(vac, 1, rs, 1, 'red');
  W(vdc, 0, cf, '+', 'orange');
  W(vdc, 1, cf, '−', 'black');
  return c;
}

// ======================================================================================
// 11. (l25-trafo) Trafo ile empedans uydurma: 8 Ω hoparlöre en çok güç
export const IMP = { A: 5, f: 1000, RL: 8, Rp: 0.5, Rs: 0.2, Lm: 2, ns: [1, 0.5, 0.1] };
IMP.Zg = RG + IMP.Rp;
/** Hoparlör gerilimi (RMS) n = N₂/N₁ için: yansıyan yük ∥ jωL_m */
IMP.VL = (n) => {
  const zr = cx.par([(IMP.Rs + IMP.RL) / (n * n), 0], [0, TAU * IMP.f * IMP.Lm]);
  const vp = cx.abs(cx.div(zr, cx.add([IMP.Zg, 0], zr))) * (IMP.A / Math.SQRT2);
  return (n * vp * IMP.RL) / (IMP.Rs + IMP.RL);
};
IMP.P = (n) => IMP.VL(n) ** 2 / IMP.RL;
IMP.nopt = Math.sqrt((IMP.Rs + IMP.RL) / IMP.Zg);
IMP.Pdirect = ((IMP.A / Math.SQRT2) * IMP.RL / (RG + IMP.RL)) ** 2 / IMP.RL; // trafosuz
IMP.Pmax = (IMP.A / Math.SQRT2) ** 2 / (4 * RG);

function impedanceMatch() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: IMP.f, amplitude: IMP.A, offset: 0 }, { x: -13, z: 0 }, 1);
  const t = add('transformer', { ratio: 0.5 }, { x: -3, z: 0 });
  const sp = add('speaker', {}, { x: 6, z: 0 }, 1);
  const vm = add('multimeter', { mode: 'vac' }, { x: 12, z: 0 });
  const vp = add('multimeter', { mode: 'vac' }, { x: -8, z: 7 });
  fg.label = 'Yükselteç (50 Ω çıkış)';
  t.label = 'Çıkış trafosu';
  sp.label = 'Hoparlör 8 Ω';
  vm.label = 'V_hoparlör (RMS)';
  vp.label = 'V_primer (RMS)';
  W(fg, 'Çıkış', t, 'Primer 1', 'red');
  W(fg, 'GND', t, 'Primer 2', 'black');
  W(t, 'Sekonder 1', sp, '+', 'orange');
  W(sp, '−', t, 'Sekonder 2', 'black');
  W(vm, 0, sp, '+', 'orange');
  W(vm, 1, sp, '−', 'black');
  W(vp, 0, t, 'Primer 1', 'red');
  W(vp, 1, t, 'Primer 2', 'black');
  return c;
}

// ======================================================================================
// 12. (l25-zitemk) DC motorda dinamik frenleme: zıt EMK ve fren direnci
/** Eşdeğer devre: V → R_a → (C = J/K² ∥ R_B = K²/B). K = 0,02 V·s/rad, J = 4·10⁻⁴ kg·m², B = 10⁻⁵ N·m·s */
export const BRK = { V: 5, Ra: 2, K: 0.02, J: 4e-4, B: 1e-5, Rbr: 3.3 };
BRK.C = BRK.J / BRK.K ** 2; // F
BRK.RB = BRK.K ** 2 / BRK.B; // Ω
BRK.E0 = (BRK.V * BRK.RB) / (BRK.Ra + BRK.RB);
BRK.I0 = BRK.V / (BRK.Ra + BRK.RB);
BRK.w0 = BRK.E0 / BRK.K;
BRK.rpm0 = (BRK.w0 * 60) / TAU;
BRK.Istart = BRK.V / BRK.Ra;
BRK.tauRun = par(BRK.Ra, BRK.RB) * BRK.C;
BRK.tauBrake = par(BRK.Ra + BRK.Rbr, BRK.RB) * BRK.C;
BRK.tauCoast = BRK.RB * BRK.C;
BRK.Ib0 = -BRK.E0 / (BRK.Ra + BRK.Rbr);
BRK.E = (t, tau) => BRK.E0 * Math.exp(-t / tau);
BRK.t10 = (tau) => tau * Math.log(10);
BRK.Wk = 0.5 * BRK.J * BRK.w0 ** 2; // J — kinetik enerji
BRK.Tb0 = BRK.K * BRK.Ib0; // N·m — ilk fren momenti

function dynBrake() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: BRK.V }, { x: -14, z: 2 }, 1);
  const g = add('ground', {}, { x: -14, z: 9 });
  const sw = add('spdt', { toB: false }, { x: -9, z: -5 });
  const rbr = add('resistor', { resistance: BRK.Rbr, ratedPower: 5, kind: 'wire' }, { x: -9, z: 3 }, 1);
  const sb = add('switch', { closed: true }, { x: -5, z: 3 }, 1);
  const am = add('ammeter', {}, { x: -3, z: -5 });
  const ra = add('resistor', { resistance: BRK.Ra, ratedPower: 20, kind: 'wire' }, { x: 2, z: -5 });
  const cj = add('supercap', { capacitance: BRK.C * 1e6 }, { x: 7, z: 2 }, 1);
  const rb = add('resistor', { resistance: BRK.RB, ratedPower: 2, kind: 'wire' }, { x: 11, z: 2 }, 1);
  const vm = add('voltmeter', {}, { x: 15, z: 2 }, 1);
  ps.label = 'V (5 V)';
  sw.label = 'Sür / Fren';
  rbr.label = 'R_fren (3,3 Ω)';
  sb.label = 'Fren direnci bağlı';
  am.label = 'I_a';
  ra.label = 'R_a (2 Ω)';
  cj.label = 'C = J/K² (1 F)';
  rb.label = 'R_B = K²/B (40 Ω)';
  vm.label = 'E (zıt EMK)';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', sw, 'A', 'red');
  W(sw, 'B', rbr, 0, 'orange');
  W(rbr, 1, sb, 0, 'orange');
  W(sb, 1, g, 0, 'black');
  W(sw, 'COM', am, '+', 'red');
  W(am, '−', ra, 0, 'red');
  W(ra, 1, cj, '+', 'orange');
  W(cj, '−', g, 0, 'black');
  W(rb, 0, cj, '+', 'orange');
  W(rb, 1, g, 0, 'black');
  W(vm, '+', cj, '+', 'orange');
  W(vm, '−', g, 0, 'black');
  return c;
}

// ======================================================================================
// 13. (l25-hizmoment) Reostatik mi, gerilimle mi? DC motor hız denetiminin karşılaştırılması
/** V → R_seri (baypaslı) → R_a → (C ∥ R_y1 ∥ [R_y2]). K = 0,05 V·s/rad; viskoz yük b = K²/R_y */
export const SPD = { V: 12, Rser: 4.7, Ra: 1, K: 0.05, Ry1: 47, Ry2: 15, C: 10000e-6 };
SPD.Rheavy = par(SPD.Ry1, SPD.Ry2);
SPD.E = (V, Rs, Ry) => (V * Ry) / (Rs + SPD.Ra + Ry);
SPD.rpm = (E) => (E / SPD.K) * (60 / TAU);
SPD.T = (E, Ry) => (SPD.K * E) / Ry; // N·m (yük momenti = K·I_yük)
SPD.Ia = (V, Rs, Ry) => V / (Rs + SPD.Ra + Ry);
/** A: reostatik (12 V + 4,7 Ω), B: gerilim (R_seri baypas, hafif yükte aynı hız için V_B) */
SPD.A = { light: SPD.E(SPD.V, SPD.Rser, SPD.Ry1), heavy: SPD.E(SPD.V, SPD.Rser, SPD.Rheavy) };
SPD.VB = Math.round((SPD.A.light * (SPD.Ra + SPD.Ry1)) / SPD.Ry1 * 100) / 100;
SPD.B = { light: SPD.E(SPD.VB, 0, SPD.Ry1), heavy: SPD.E(SPD.VB, 0, SPD.Rheavy) };
SPD.drop = (o) => ((o.light - o.heavy) / o.light) * 100;
SPD.Pser = SPD.Ia(SPD.V, SPD.Rser, SPD.Rheavy) ** 2 * SPD.Rser; // reostatik ağır yükte R_seri kaybı
SPD.etaA = (SPD.A.heavy ** 2 / SPD.Rheavy) / (SPD.V * SPD.Ia(SPD.V, SPD.Rser, SPD.Rheavy));
SPD.etaB = (SPD.B.heavy ** 2 / SPD.Rheavy) / (SPD.VB * SPD.Ia(SPD.VB, 0, SPD.Rheavy));

function speedControl() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: SPD.V }, { x: -14, z: 2 }, 1);
  const g = add('ground', {}, { x: -14, z: 9 });
  const rs = add('resistor', { resistance: SPD.Rser, ratedPower: 10, kind: 'wire' }, { x: -9, z: -7 });
  const bp = add('switch', { closed: false }, { x: -9, z: -3 });
  const am = add('ammeter', {}, { x: -4, z: -5 });
  const ra = add('resistor', { resistance: SPD.Ra, ratedPower: 10, kind: 'wire' }, { x: 1, z: -5 });
  const cj = add('electrolytic', { capacitance: SPD.C * 1e6, ratedVoltage: 25 }, { x: 4, z: 2 }, 1);
  const r1 = add('resistor', { resistance: SPD.Ry1, ratedPower: 5, kind: 'wire' }, { x: 8, z: 2 }, 1);
  const sh = add('switch', { closed: false }, { x: 11, z: -4 }, 1);
  const r2 = add('resistor', { resistance: SPD.Ry2, ratedPower: 10, kind: 'wire' }, { x: 11, z: 3 }, 1);
  const vm = add('voltmeter', {}, { x: 15, z: 2 }, 1);
  ps.label = 'V (ayarlı besleme)';
  rs.label = 'R_seri (4,7 Ω)';
  bp.label = 'R_seri baypas';
  am.label = 'I_a';
  ra.label = 'R_a (1 Ω)';
  cj.label = 'C = J/K²';
  r1.label = 'R_y1 (hafif yük)';
  sh.label = 'Ağır yük';
  r2.label = 'R_y2';
  vm.label = 'E (hız: ω = E/K)';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', rs, 0, 'red');
  W(ps, '+', bp, 0, 'red');
  W(rs, 1, am, '+', 'red');
  W(bp, 1, am, '+', 'red');
  W(am, '−', ra, 0, 'red');
  W(ra, 1, cj, '+', 'orange');
  W(cj, '−', g, 0, 'black');
  W(r1, 0, cj, '+', 'orange');
  W(r1, 1, g, 0, 'black');
  W(sh, 0, cj, '+', 'orange');
  W(sh, 1, r2, 0, 'orange');
  W(r2, 1, g, 0, 'black');
  W(vm, '+', cj, '+', 'orange');
  W(vm, '−', g, 0, 'black');
  return c;
}

// ======================================================================================
// 14. (l25-pwm) PWM ile motor akımı: serbest geçiş diyotu ve akım dalgalanması (üst taraf PMOS)
/** Motor endüvisi: R_m (motor) + L (bobin); 1 Ω şönt toprak tarafında; anahtar P-kanal MOSFET */
export const PWM = { V: 12, f: 1000, D: 0.5, Rm: 4, L: 0.022, RLw: 0.5, Rsh: 1, VD: 0.45, Ron: 0.0125 };
PWM.R = PWM.Rm + PWM.RLw + PWM.Rsh;
PWM.tau = PWM.L / PWM.R;
/** Sürekli iletimde periyodik çözüm: tepe ve dip akımı, ortalama */
PWM.calc = (D) => {
  const T = 1 / PWM.f;
  const Ion = PWM.V / (PWM.R + PWM.Ron); // açıkken hedef akım
  const Ioff = -PWM.VD / PWM.R; // kapalıyken (diyot) hedef akım
  const a = Math.exp((-D * T) / PWM.tau);
  const b = Math.exp((-(1 - D) * T) / PWM.tau);
  // imax = Ion + (imin − Ion)·a ; imin = Ioff + (imax − Ioff)·b
  const imin = (Ioff + (Ion * (1 - a) - Ioff) * b) / (1 - a * b);
  const imax = Ion + (imin - Ion) * a;
  const avg = (D * PWM.V - (1 - D) * PWM.VD) / PWM.R;
  return { imin, imax, dI: imax - imin, avg, dIapprox: (PWM.V * D * (1 - D)) / (PWM.L * PWM.f) };
};
PWM.d50 = PWM.calc(0.5);
PWM.d25 = PWM.calc(0.25);
PWM.d75 = PWM.calc(0.75);

function pwmMotor() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: PWM.V }, { x: -14, z: -3 }, 1);
  const g = add('ground', {}, { x: -14, z: 8 });
  const fg = add('funcgen', { waveform: 'square', freq: PWM.f, amplitude: PWM.V / 2, offset: PWM.V / 2, duty: (1 - PWM.D) * 100 }, { x: -9, z: 4 }, 1);
  const q = add('pmos', {}, { x: -4, z: -5 });
  const d = add('schottky', {}, { x: 0, z: 2 }, 3);
  const l = add('inductor', { inductance: PWM.L * 1000, resistance: PWM.RLw }, { x: 4, z: -7 });
  const m = add('motor', { resistance: PWM.Rm, ratedPower: 10 }, { x: 9, z: -2 }, 1);
  const sh = add('resistor', { resistance: PWM.Rsh, ratedPower: 5, kind: 'wire' }, { x: 9, z: 5 }, 1);
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 5, vDiv2: 0.5 }, { x: 3, z: 8 });
  ps.label = '12 V';
  fg.label = 'Kapı PWM (1 kHz, 0/12 V)';
  q.label = 'Q (P-MOSFET)';
  d.label = 'D (1N5819 serbest geçiş)';
  l.label = 'L_a (22 mH)';
  m.label = 'Motor (R_a 4 Ω)';
  sh.label = 'Şönt 1 Ω';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', q, 'Source', 'red');
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', q, 'Gate', 'yellow');
  W(q, 'Drain', l, 0, 'orange');
  W(d, 'Katot', q, 'Drain', 'orange');
  W(d, 'Anot', g, 0, 'black');
  W(l, 1, m, 0, 'orange');
  W(m, 1, sh, 0, 'orange');
  W(sh, 1, g, 0, 'black');
  W(sc, 'CH1', q, 'Drain', 'yellow');
  W(sc, 'CH2', sh, 0, 'blue');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ======================================================================================
// 15. (l25-bldc) Fırçasız motorun KV sabitini yük altında ölçme: 2212 920KV + 10×4,5 pervane, 4S
export const KV = { motor: 'm2212', prop: 'p10', Vb: 16.0, Rb: 0.026, us: [1400, 1550, 1700] };
KV.m = MOTORS[KV.motor];
KV.p = PROPS[KV.prop];
/** ESC: V_m = 0,985·D·V_pil; pil sarkması V_pil = V₀ − R_i·I_pil (birkaç yinelemeyle) */
KV.point = (us) => {
  const D = (us - 1020) / 980; // ESC: (µs − min − 20)/(max − min − 20)
  let vb = KV.Vb;
  let mp;
  for (let k = 0; k < 30; k++) {
    mp = motorPoint(KV.m, KV.p, D * vb * 0.985);
    vb = KV.Vb - KV.Rb * (mp.I * D + vb / 5000);
  }
  const Vm = D * vb * 0.985;
  const E = Vm - mp.I * KV.m.rm;
  return { D, vb, Vm, rpm: mp.rpm, I: mp.I, Ibat: mp.I * D, E, kv: mp.rpm / E, thrust: (mp.T / 9.81) * 1000 };
};
KV.pts = KV.us.map(KV.point);

export const KV_CODE = `// KV ölçümü: ESC'ye sırayla üç gaz kademesi verilir; her kademede 3 s beklenir.
// Kademe: 1400 / 1550 / 1700 us. Devir ve akım motor kartında, pil gerilimi ESC kartında okunur.
#include <Servo.h>
Servo esc;
const int ESC_PIN = 9;
int kademe[3] = {1400, 1550, 1700};

void setup() {
  Serial.begin(9600);
  esc.attach(ESC_PIN);
  esc.writeMicroseconds(1000);   // açılışta gaz en düşükte: ESC silahlanır
  delay(1500);
}

void loop() {
  for (int i = 0; i < 3; i++) {
    esc.writeMicroseconds(kademe[i]);
    Serial.print("gaz_us=");
    Serial.println(kademe[i]);
    delay(3000);
  }
  esc.writeMicroseconds(1000);
  Serial.println("dur");
  while (true) {
    delay(1000);
  }
}
`;

function kvLab() {
  const { c, add, W } = table('uno', KV_CODE, { x: -8, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  const bat = add('lipo4s', { voltage: KV.Vb }, { x: 13, z: 7 });
  const esc = add('esc', {}, { x: 6, z: -4 });
  const mot = add('bldc', { motor: KV.motor, prop: KV.prop }, { x: 13, z: -6 });
  bat.label = '4S LiPo';
  esc.label = 'ESC 30 A';
  mot.label = '2212 920KV + 1045';
  W(bat, '+', esc, 'B+', 'red');
  W(bat, '−', esc, 'B−', 'black');
  W(esc, 'SİN', b, '9', 'yellow');
  W(esc, 'GND', b, 'GND', 'black');
  W(esc, 'A', mot, 'A', 'blue');
  W(esc, 'B', mot, 'B', 'blue');
  W(esc, 'C', mot, 'C', 'blue');
  return c;
}

export const PROJECTS = [
  { group: GD, name: 'Hareketli ortalama FIR süzgeci: adım ve dürtü cevabı', build: firLab },
  { group: GA, name: 'Kare dalgadan sinüs: LC süzgeçle temel harmoniği ayıklama', build: squareToSine },
  { group: GA, name: 'Faz ilerletici (lead) ağ: Bode genlik ve faz ölçümü', build: leadNet },
  { group: GA, name: 'Süspansiyonun elektriksel benzeşimi: RLC ile sönüm seçimi', build: suspension },
  { group: GD, name: 'Örtüşme önleyici RC süzgeç: 93 Hz parazitin 7 Hz’e katlanması', build: antiAlias },
  { group: GA, name: 'Kapasitif sıvı seviye sensörü: eş eksenli silindirin sığası', build: levelSensor },
  { group: GA, name: 'Ferrit çubuklu bobin: Ampère yasasıyla tasarım ve reaktans ölçümü', build: ferriteCoil },
  { group: GP, name: 'Akım trafosu (SCT-013-000) ile AC yük akımını yalıtımlı ölçme', build: currentTransformer },
  { group: GD, name: 'Hall etkili akım ölçümü: ACS712 ile elektromıknatıs akımı', build: hallCurrent },
  { group: GP, name: 'Kapasitif besleme: X2 kondansatörün yer değiştirme akımıyla LED sürme', build: capDropper },
  { group: GA, name: 'Trafo ile empedans uydurma: 8 Ω hoparlöre en çok güç', build: impedanceMatch },
  { group: GP, name: 'DC motorda dinamik frenleme: zıt EMK ve fren direnci', build: dynBrake },
  { group: GP, name: 'Reostatik mi, gerilimle mi? DC motor hız denetiminin karşılaştırılması', build: speedControl },
  { group: GP, name: 'PWM ile motor akımı: serbest geçiş diyotu ve akım dalgalanması', build: pwmMotor },
  { group: GP, name: 'Fırçasız motorun KV sabitini yük altında ölçme (920KV, 4S)', build: kvLab },
];

// ======================================================================================
// laboratuvar föyleri

/** Simülasyonda ölçülen değerler (tests/presets-p7d.test.js bunları yeniden ölçüp doğrular). */
export const P7D_SIM = {
  fir: { step: '127 255 383 511 639 767 895 1023 1023 1023', imp: '127 128 128 128 128 128 128 128 0 0' },
  sqf: { a1: 6.1, pp: 11.29, rms: 4.336 }, // V
  lead: { g: [0.0915, 0.3034, 0.918], ph: [6.5, 56.4, 21.0] }, // oran, derece
  sus: { mpS: 59.4, mpH: 6.5, tpS: 7, tpH: 9 }, // %, ms
  aaf: { f: 7, filt: 68, byp: 409, sig: 371 }, // Hz, ADC sayımı
  lvl: { v: [0.0675, 0.8306, 1.4877] }, // V
  coil: { vl: 2.23, vsh: 0.4454, z: 50.06, L: 7.96 }, // V, V, Ω, mH
  ct: { ip: 2.79, vb33: 46.0, vb100: 139.6, ip8: 1.446, vb8: 72.2 }, // A, mV
  hal: { zero: 511, n1: 522, i1: 0.291, n2: 534, i2: 0.608, v1: 2.552, v2: 2.608 },
  capd: { idc: 13.99, vdc: 8.72, ic: 15.94 }, // mA, V, mA
  imp: { p1: 29.0, p05: 57.6, p01: 13.2, p04: 60.3 }, // mW
  brk: { e0: 4.759, ib: -0.891, e2: 3.081, e5: 1.606, c5: 4.189 }, // V, A
  spd: { al: 10.7, ah: 7.98, bl: 10.7, bh: 10.03 }, // V
  pwm: { min50: 0.982, max50: 1.116, avg50: 1.049, avg25: 0.489, avg75: 1.611, dI25: 99.7, dI75: 99.9 }, // A, mA
  kv: { rpm: [4615, 6116, 7474], I: [5.11, 8.6, 12.59], kv: 920 },
};
const S = P7D_SIM;
const HDR = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const EXP = ['Ölçüm', 'Kuram', 'Simülasyon'];
const dB = (g) => `${fmt(20 * Math.log10(g), 1)} dB`;
const deg = (v, d = 1) => `${fmt(v, d)}°`;

// ------------------------------------------------------------------ 1. FIR
const FIR_REPORT = {
  aim: 'Doğrusal ve zamanla değişmez (DZD) bir ayrık sistemi, 8 örnekli hareketli ortalama süzgecini Arduino’da gerçeklemek; adım cevabını ölçüp farkından dürtü cevabını elde etmek ve çıkışın giriş ile dürtü cevabının konvolüsyonu olduğunu göstermek.',
  theory: [
    'DZD sistem dürtü cevabı h[n] ile tamamen belirlenir: y[n] = Σ h[k]·x[n − k] (konvolüsyon toplamı)',
    `Hareketli ortalama: h[n] = 1/N (n = 0…N − 1), aksi halde 0. Sonlu dürtü cevaplı (FIR) olduğu için her zaman kararlıdır`,
    'Adım cevabı dürtü cevabının birikimli toplamıdır: s[n] = Σ h[k] (k ≤ n); tersine h[n] = s[n] − s[n − 1]',
    `Frekans cevabı |H(f)| = |sin(πfN·T_s)/(N·sin(πf·T_s))|; ilk sıfır f = f_s/N`,
  ],
  design: [
    HDR,
    ['N ; T_s', `${FIR.N} ; ${FIR.Ts} ms`, 'Tampon 8 örnek; f_s = 100 Hz millis() ile'],
    ['Adım cevabı yükselme süresi', `${FIR.rise} ms`, 'N·T_s: çıkış N örnekte tam değere ulaşır'],
    ['Basamak boyu (ADC)', `${FIR.step[0]} sayım`, `⌊1023·n/8⌋: tamsayı bölmesi her basamağı ${FIR.step[0]} ya da ${FIR.imp[1]} yapar`],
    ['İlk sıfır frekansı', `${fmt(FIR.fz, 1)} Hz`, 'f_s/N: bu frekanstaki girişim tamamen söner'],
    ['Giriş', '0–5 V kare, 1 Hz', 'Her yükselen kenar yeni bir adımdır'],
  ],
  procedure: [
    '1. Programı yükle; seri monitörde her saniye bir “adim:” ve bir “durtu:” satırı görünür.',
    '2. “adim” satırındaki 10 değeri n’ye karşı çiz; doğrusal rampanın N·T_s = 80 ms sürdüğünü göster.',
    '3. “durtu” satırını s[n] − s[n − 1] farkı olarak doğrula; 8 eşit basamaktan sonra sıfır olduğunu göster.',
    '4. N’yi 4 yap; rampanın 40 ms’ye kısaldığını ve basamakların ikiye katlandığını gözle.',
    '5. Jeneratörü 12,5 Hz sinüse (f_s/N) al ve y’yi yazdıran bir satır ekleyerek çıkışın neredeyse sabit kaldığını göster.',
    '6. Ölçtüğün h[n] ile 1 Hz kare girişin konvolüsyonunu elle hesaplayıp ölçülen adım cevabıyla karşılaştır.',
  ],
  expected: [
    EXP,
    ['s[n] (n = 0…9)', FIR.step.join(' '), S.fir.step],
    ['h[n] = s[n] − s[n − 1]', FIR.imp.join(' '), S.fir.imp],
    ['Yükselme süresi', `${FIR.rise} ms`, `${FIR.N} örnek = ${FIR.rise} ms`],
  ],
  questions: [
    'h[n]’nin toplamı neden 1 olmalıdır? Toplam 1’den farklı olsaydı DC kazanç ne olurdu?',
    'Tamsayı bölmesi yerine float kullanılsaydı s[n] basamakları nasıl değişirdi?',
    'Aynı süzgeci y[n] = y[n − 1] + (x[n] − x[n − N])/N biçiminde özyinelemeli yaz; dürtü cevabı neden yine sonludur?',
    '50 Hz şebeke girişimini tamamen söndürmek için f_s = 100 Hz’te N kaç olmalıdır?',
    'Hareketli ortalamanın faz cevabı neden doğrusaldır ve grup gecikmesi kaç ms’dir?',
  ],
};

// ------------------------------------------------------------------ 2. Fourier
const SQF_REPORT = {
  aim: 'Kare dalganın Fourier serisini kullanarak, ikinci dereceden LC alçak geçiren süzgecin çıkışını harmonik harmonik hesaplamak; temel bileşenin geçip üst harmoniklerin bastırıldığını (eviricilerde sinüs süzgeci) ölçümle doğrulamak.',
  theory: [
    '±A genlikli kare dalga: x(t) = (4A/π)·Σ sin(nωt)/n, yalnız tek n; harmonik genlikleri 1/n ile azalır',
    'Doğrusal sistemde her harmonik ayrı ayrı H(jnω) ile çarpılır: y(t) = Σ (4A/nπ)·|H(jnω)|·sin(nωt + ∠H)',
    'LC süzgeç: H(jω) = Z_p/(R_g + R_L + jωL + Z_p), Z_p = R_yük ∥ 1/(jωC); f > f₀’da eğim −40 dB/dek',
    'THD = √(Σ_{n≥3} b_n²)/b₁; girişte (kare) ≈ %48, çıkışta harmonikler bastırıldığı için çok daha küçük',
    'Parseval: çıkışın RMS’i harmonik RMS’lerinin karelerinin toplamının köküdür',
  ],
  design: [
    HDR,
    ['A ; f', `±${SQF.A} V ; ${SQF.f} Hz`, 'Jeneratör (50 Ω) kare dalga'],
    ['L ; C ; R_yük', '100 mH (2 Ω) ; 1 µF ; 330 Ω', `f₀ = 1/(2π√(LC)) ≈ ${fmt(SQF.f0, 0)} Hz: temel bileşen f₀’ın altında`],
    ['b₁ (giriş temel)', `${fmt(SQF.bin(1), 2)} V`, '4A/π'],
    ['|H(f)| ; |H(3f)|', `${fmt(cx.abs(SQF.H(SQF.f)), 3)} ; ${fmt(cx.abs(SQF.H(3 * SQF.f)), 3)}`, 'Karmaşık bölücüden'],
    ['3. harmonik / temel', `girişte ${fmt(SQF.r3in, 3)} → çıkışta ${fmt(SQF.r3out, 3)}`, 'Oran |H(3f)|/(3|H(f)|)'],
    ['THD', `%${fmt(SQF.thdIn * 100, 1)} → %${fmt(SQF.thdOut * 100, 1)}`, '199. harmoniğe kadar toplam'],
  ],
  procedure: [
    '1. Osiloskopta CH1 (kare giriş) ve CH2 (süzgeç çıkışı) dalga biçimlerini aynı ekranda gözle.',
    '2. CH2’nin tepe-tepe değerini oku; multimetreden çıkışın RMS değerini kaydet.',
    '3. Osiloskop verisini dışa aktarıp (ya da FFT ile) temel bileşenin genliğini bul; kuramsal b₁·|H(f)| ile karşılaştır.',
    '4. Frekansı 100 Hz’e indir: üçüncü ve beşinci harmonikler geçiş bandına girer, çıkış kareye benzer; nedenini |H| ile açıkla.',
    '5. Frekansı f₀/3 ≈ 168 Hz yap: üçüncü harmonik rezonansa düşer; çıkıştaki 3f bileşenini gözle.',
    '6. R_yük’ü 1 kΩ yap; rezonans tepesinin (Q) büyüdüğünü ve temel bileşenin değiştiğini ölç.',
  ],
  expected: [
    EXP,
    ['Temel bileşen genliği (çıkış)', `${fmt(SQF.a1, 2)} V`, `${fmt(S.sqf.a1, 2)} V`],
    ['Çıkış tepe-tepe', `${fmt(SQF.pp, 2)} V`, `${fmt(S.sqf.pp, 2)} V`],
    ['Çıkış RMS (Parseval)', `${fmt((SQF.a1 / Math.SQRT2) * Math.sqrt(1 + SQF.thdOut ** 2), 2)} V`, `${fmt(S.sqf.rms, 2)} V`],
  ],
  questions: [
    'Kare dalganın neden yalnız tek harmonikleri vardır? Görev oranı %25 olsaydı hangi harmonikler sıfırlanırdı?',
    'Çıkış neden tam sinüs değildir? THD’yi %1’in altına indirmek için süzgeç derecesi kaç olmalıdır?',
    'Gibbs olayı: kare dalgayı sonlu sayıda harmonikle sentezlerken kenarlardaki %9’luk aşım neden kaybolmaz?',
    'f₀’ı temel frekansa eşit seçmek neden riskli olur (Q ve yük değişimi)?',
    'Eviricilerde (UPS) PWM çıkışının LC süzgecinin kesim frekansı neden anahtarlama frekansının çok altında seçilir?',
  ],
};

// ------------------------------------------------------------------ 3. lead
const LEAD_REPORT = {
  aim: 'Bir sıfır ve bir kutbu olan pasif faz ilerletici ağın transfer fonksiyonunu çıkarmak, Bode genlik ve faz eğrilerini ölçmek ve en büyük faz ilerlemesinin kutup ile sıfırın geometrik ortasında oluştuğunu doğrulamak.',
  theory: [
    'H(s) = α·(1 + s/ω_z)/(1 + s/ω_p); α = R2/(R1 + R2), ω_z = 1/(R1C), ω_p = 1/((R1 ∥ R2)·C) = ω_z/α',
    'Alçak frekansta kazanç α (zayıflatma), yüksek frekansta 1; arada +20 dB/dek eğim',
    'Faz φ(ω) = atan(ω/ω_z) − atan(ω/ω_p) > 0; en büyük değer ω_m = √(ω_zω_p)’de: φ_max = asin((1 − α)/(1 + α))',
    'Denetim sistemlerinde faz payını artırmak için kullanılır; |H(ω_m)| = √α',
  ],
  design: [
    HDR,
    ['R1 ; R2 ; C', '10 kΩ ; 1 kΩ ; 100 nF', 'α ≈ 0,09 → yaklaşık 56° faz ilerlemesi'],
    ['α (DC kazanç)', `${fmt(LEAD.alpha, 4)} (${dB(LEAD.alpha)})`, 'R2/(R1 + R2)'],
    ['f_z ; f_p', `${fmt(LEAD.fz, 1)} Hz ; ${fmt(LEAD.fp, 0)} Hz`, '1/(2πR1C) ; 1/(2π(R1 ∥ R2)C)'],
    ['f_m', `${fmt(LEAD.fm, 0)} Hz`, '√(f_z·f_p)'],
    ['φ_max ; |H(f_m)|', `${deg(LEAD.phm)} ; ${fmt(Math.sqrt(LEAD.alpha), 4)}`, 'asin((1 − α)/(1 + α)) ; √α'],
  ],
  procedure: [
    `1. Jeneratörü ${LEAD.fs[1]} Hz, 2 V tepe sinüse ayarla; CH1 giriş (jeneratör ucu), CH2 çıkış.`,
    '2. Kazancı CH2/CH1 tepe-tepe oranından, fazı iki kanalın sıfır geçişleri arasındaki Δt’den (φ = 360°·f·Δt) bul.',
    '3. Frekansı 20 Hz, 50 Hz, 100 Hz, 200 Hz, 528 Hz, 1 kHz, 2 kHz ve 4 kHz yaparak ölçümü tekrarla.',
    '4. Genliği dB olarak ve fazı derece olarak logaritmik frekans ekseninde çiz; asimptotları ekle.',
    '5. Faz eğrisinin tepe noktasını ve frekansını oku; f_m ve φ_max ile karşılaştır.',
    '6. R2’yi 2,2 kΩ yaparak α’yı değiştir ve φ_max’ın nasıl azaldığını göster.',
  ],
  expected: [
    EXP,
    [`|H| (${LEAD.fs[0]} Hz)`, fmt(LEAD.mag(LEAD.fs[0]), 4), fmt(S.lead.g[0], 4)],
    [`|H| (${LEAD.fs[1]} Hz)`, fmt(LEAD.mag(LEAD.fs[1]), 4), fmt(S.lead.g[1], 4)],
    [`|H| (${LEAD.fs[2]} Hz)`, fmt(LEAD.mag(LEAD.fs[2]), 3), fmt(S.lead.g[2], 3)],
    [`φ (${LEAD.fs[0]} Hz)`, deg(LEAD.ph(LEAD.fs[0])), deg(S.lead.ph[0])],
    [`φ (${LEAD.fs[1]} Hz)`, deg(LEAD.ph(LEAD.fs[1])), deg(S.lead.ph[1])],
    [`φ (${LEAD.fs[2]} Hz)`, deg(LEAD.ph(LEAD.fs[2])), deg(S.lead.ph[2])],
  ],
  questions: [
    'Ağı bir op-amp’ın çıkışına bağlayıp yükle sürersen transfer fonksiyonu nasıl değişir? Neden tampon gerekir?',
    'φ_max = 60° istenseydi α ne olmalıydı?',
    'Faz ilerletici ile faz geciktirici (lag) ağın kutup–sıfır dizilimlerini s-düzleminde karşılaştır.',
    'Kapalı çevrimde lead ağın yüksek frekans gürültüsünü artırmasının nedeni nedir?',
    'Ölçülen fazdan grup gecikmesini (−dφ/dω) f_m civarında hesapla.',
  ],
};

// ------------------------------------------------------------------ 4. süspansiyon
const SUS_REPORT = {
  aim: 'Kütle–yay–sönümleyici sistemini seri RLC devresiyle benzeştirip sönüm oranı ζ’nın basamak cevabındaki aşıma ve tepe zamanına etkisini ölçmek; “yumuşak” ve “sert” amortisör ayarını karşılaştırmak.',
  theory: [
    'Kuvvet–gerilim benzeşimi: m ↔ L, b (sönüm) ↔ R, 1/k (esneklik) ↔ C; konum ↔ yük, hız ↔ akım',
    'Kondansatör gerilimi için G(s) = ω₀²/(s² + 2ζω₀s + ω₀²), ω₀ = 1/√(LC), ζ = (R/2)·√(C/L)',
    'Az sönümlü (ζ < 1) basamak cevabında aşım M_p = exp(−πζ/√(1 − ζ²)), tepe zamanı t_p = π/(ω₀√(1 − ζ²))',
    'Oturma süresi (%2) t_s ≈ 4/(ζω₀); ζ ≈ 0,7 aşım (%4,6) ile hız arasında iyi bir uzlaşmadır',
  ],
  design: [
    HDR,
    ['L ; C', '1 H (sargı 10 Ω) ; 4,7 µF', `ω₀ = ${fmt(SUS.w0, 1)} rad/s (f₀ ≈ ${fmt(SUS.f0, 1)} Hz), √(L/C) = ${fmt(SUS.Z0, 0)} Ω`],
    ['Yumuşak: R_a + R_g + R_L', `${SUS.Ra} + 50 + 10 Ω`, `ζ = ${fmt(SUS.zs, 3)}`],
    ['Sert: + R_b', `${SUS.Ra + SUS.Rb} + 50 + 10 Ω`, `ζ = ${fmt(SUS.zh, 3)}`],
    ['ζ = 0,707 için amortisör', `${fmt(SUS.Ropt, 0)} Ω`, '√2·√(L/C) − R_g − R_L'],
    ['Basamak', '0 → 5 V, 2 Hz kare', 'Her yükselen kenar bir “tümsekten inme”dir; 250 ms bol oturma süresi'],
  ],
  procedure: [
    '1. “Yumuşak” anahtarı kapalıyken (R_b baypas) CH2’de kondansatör geriliminin basamak cevabını gözle.',
    '2. Tepe değeri V_max’ı ve kenardan tepeye geçen süreyi ölç; M_p = (V_max − 5)/5 hesapla.',
    '3. Ardışık iki tepe arasındaki süreden sönümlü frekansı ω_d’yi, tepe oranından logaritmik azalımı bul; ζ’yı hesapla.',
    '4. Anahtarı aç (sert ayar); aşımı ve tepe zamanını yeniden ölç.',
    `5. R_a’yı ζ = 0,707 verecek değere (≈ ${fmt(SUS.Ropt, 0)} Ω) getir ve aşımın ≈ %4,6 olduğunu doğrula.`,
    '6. İki ayarın oturma sürelerini karşılaştır ve yolcu konforu açısından yorumla.',
  ],
  expected: [
    EXP,
    ['M_p (yumuşak)', `%${fmt(SUS.Mp(SUS.zs) * 100, 1)}`, `%${fmt(S.sus.mpS, 1)}`],
    ['t_p (yumuşak)', `${fmt(SUS.tp(SUS.zs) * 1000, 1)} ms`, `≈ ${S.sus.tpS} ms`],
    ['M_p (sert)', `%${fmt(SUS.Mp(SUS.zh) * 100, 1)}`, `%${fmt(S.sus.mpH, 1)}`],
    ['t_p (sert)', `${fmt(SUS.tp(SUS.zh) * 1000, 1)} ms`, `≈ ${S.sus.tpH} ms`],
  ],
  questions: [
    'Benzeşimde gerçek bir aracın çeyrek modeli için m = 300 kg, k = 20 kN/m ise ζ = 0,3 için b ne olmalıdır?',
    'Jeneratörün 50 Ω iç direnci neden sönüme eklenir? Mekanik karşılığı nedir?',
    'Aşırı sönümlü (ζ > 1) durumda cevap neden yavaşlar? Kritik sönüm için R kaçtır?',
    'Logaritmik azalım δ = ln(V₁/V₂) ile ζ arasındaki bağıntıyı türet ve ölçümünle sına.',
    'Ayarlanabilir amortisörlü araçlar hangi durumlarda “sert” ayarı seçer?',
  ],
};

// ------------------------------------------------------------------ 5. örtüşme
const AAF_REPORT = {
  aim: 'Örnekleme frekansının yarısının üstündeki bir girişimin ADC’de alçak frekansa katlandığını (örtüşme) göstermek ve ADC önüne konan RC alçak geçiren süzgecin bu girişimi örneklemeden önce bastırdığını ölçmek.',
  theory: [
    'f_s ile örneklenen f frekanslı sinüs |f − k·f_s| frekansında görünür; 0…f_s/2 dışındaki her şey bu banda katlanır',
    `93 Hz, f_s = 100 Hz’te |93 − 100| = 7 Hz’e katlanır: örneklerden gerçek 7 Hz’lik bir sinyalden ayırt edilemez`,
    'Örtüşme örnekleme anında oluşur; sonradan sayısal süzgeçle düzeltilemez, önlem analog olarak alınmalıdır',
    'Birinci derece RC: |H(f)| = 1/√(1 + (f/f_c)²), f_c = 1/(2π(R + R_g)C); f ≫ f_c’de −20 dB/dek',
  ],
  design: [
    HDR,
    ['f_s ; Nyquist', `${AAF.fs} Hz ; ${AAF.fs / 2} Hz`, 'T_s = 10 ms, millis() ile'],
    ['Girişim', `${AAF.f} Hz, 1 V tepe (2,5 V üstünde)`, 'Örneğin bir motor sürücüsünden sızan titreşim'],
    ['Görünen frekans', `${AAF.alias} Hz`, '|93 − 100|'],
    ['R ; C ; f_c', `10 kΩ ; 1 µF ; ${fmt(AAF.fc, 1)} Hz`, 'Yararlı bant (< 10 Hz) az etkilensin diye'],
    ['|H(93 Hz)| ; |H(7 Hz)|', `${fmt(AAF.Hm(AAF.f), 3)} ; ${fmt(AAF.Hm(7), 3)}`, 'Süzgeç gerçek 7 Hz’i geçirir, 93 Hz’i ≈ 6 kat bastırır'],
  ],
  procedure: [
    '1. Süzgeç devredeyken (baypas açık) seri monitörde “f=… pp=…” satırlarını oku.',
    '2. “Süzgeç baypas” anahtarını kapat; f = 7 Hz’in değişmediğini, pp’nin ise büyüdüğünü gözle.',
    '3. Osiloskopta CH1’de gerçek 93 Hz’i, CH2’de A0 gerilimini karşılaştır; ADC’nin “gördüğü” 7 Hz’in osiloskopta olmadığını not et.',
    '4. Jeneratörü gerçekten 7 Hz’e ayarla ve süzgeç devredeyken ölç: aynı f, yüksek pp.',
    '5. Jeneratörü 50 Hz’e (tam Nyquist) ve 107 Hz’e al; görünen frekansları kuramla karşılaştır.',
    '6. Süzgeç kesim frekansını yarıya indir (C = 2,2 µF) ve bastırma oranını yeniden ölç.',
  ],
  expected: [
    EXP,
    ['Görünen frekans', `${AAF.alias} Hz`, `${S.aaf.f} Hz`],
    ['pp (93 Hz, süzgeçsiz)', `${fmt(AAF.pp(AAF.f, 0), 0)} sayım`, `${S.aaf.byp} sayım`],
    ['pp (93 Hz, süzgeçli)', `${fmt(AAF.pp(AAF.f), 0)} sayım`, `${S.aaf.filt} sayım`],
    ['pp (gerçek 7 Hz, süzgeçli)', `${fmt(AAF.pp(7), 0)} sayım`, `${S.aaf.sig} sayım`],
  ],
  questions: [
    'Süzgeç 93 Hz’i yalnız ≈ 6 kat zayıflattı; 10 bitlik ADC’de 1 LSB’nin altına indirmek için kaçıncı dereceden süzgeç gerekir?',
    'f_s’yi 1 kHz’e çıkarmak örtüşme sorununu nasıl değiştirir? Hangi maliyeti vardır?',
    'Tam 50 Hz’lik bir sinüs f_s = 100 Hz’te neden bazen hiç görünmez?',
    'Sigma-delta ADC’ler neden çok basit analog ön süzgeçle yetinebilir (aşırı örnekleme)?',
    'Arduino’nun ADC’sinin örnek-tut kondansatörü yüksek kaynak empedansında (10 kΩ) nasıl hata yaratır?',
  ],
};

// ------------------------------------------------------------------ 6. seviye
const LVL_REPORT = {
  aim: 'Gauss yasasıyla eş eksenli iki silindirin sığasını türetmek; yalıtkan bir sıvının (etanol) yüksekliği arttıkça sığanın doğrusal arttığını ve bunun bir AC köprü/bölücü ölçümüyle seviyeye çevrilebildiğini göstermek.',
  theory: [
    'Gauss yasası: ∮D·dA = Q_iç → iç elektrot çevresinde E(r) = λ/(2πεr) (a < r < b)',
    'Gerilim V = ∫E·dr = λ·ln(b/a)/(2πε) → birim boy sığası C′ = 2πε/ln(b/a)',
    'Sıvı h yüksekliğe kadar doldurursa iki sığa paralel: C(h) = C₀·[1 + (ε_r − 1)·h/H], C₀ = 2πε₀H/ln(b/a)',
    'Ölçüm: V_R = V·R/|R + R_g + 1/(jωC)| → C = 1/(ω√((V·R/V_R)² − (R + R_g)²))',
  ],
  design: [
    HDR,
    ['a ; b ; H', '10 mm ; 12 mm ; 1 m', 'Dar aralık: büyük sığa, düşük gerilimle güçlü alan'],
    ['C₀ (boş)', `${fmt(LVL.C0 * 1e12, 0)} pF`, '2πε₀H/ln(b/a)'],
    ['ε_r (etanol)', fmt(LVL.er, 1), 'Yalıtkan sıvı; iletken suda elektrot yalıtılmalıdır'],
    ['C (yarı dolu) ; C (dolu)', `${fmt(LVL.C(0.5) * 1e9, 2)} nF ; ${fmt(LVL.C(1) * 1e9, 2)} nF`, 'C(h) doğrusal'],
    ['Uyarma ; R_s', '1 kHz, 5 V tepe ; 10 kΩ', `X_C (yarı dolu) ≈ ${fmt(1 / (TAU * LVL.f * LVL.C(0.5)) / 1000, 1)} kΩ, R_s ile aynı mertebede`],
    ['E (1 V, r = a)', `${fmt(LVL.E(1, LVL.a), 0)} V/m`, 'V/(a·ln(b/a))'],
  ],
  procedure: [
    '1. Başlangıçta sensör yarı dolu (C_x = C(0,5 m)); V_R multimetresini oku.',
    '2. V_R’den C_x’i ve h’yi hesapla; gerçek değerle karşılaştır.',
    '3. C_x’i boş tank (C₀) ve dolu tank değerine ayarlayarak ölçümü tekrarla.',
    '4. h = 0,25 m ve 0,75 m için de ölç; V_R–h ve C–h eğrilerini çiz. Hangisi doğrusal?',
    '5. Uyarma frekansını 2 kHz yap: duyarlılığın (dV_R/dh) nasıl değiştiğini göster.',
    '6. Etanol yerine yağ (ε_r ≈ 2,2) için duyarlılığı hesapla ve yorumla.',
  ],
  expected: [
    EXP,
    ['V_R (boş)', `${fmt(LVL.VR(LVL.C(0)) * 1000, 1)} mV`, `${fmt(S.lvl.v[0] * 1000, 1)} mV`],
    ['V_R (yarı dolu)', `${fmt(LVL.VR(LVL.C(0.5)), 3)} V`, `${fmt(S.lvl.v[1], 3)} V`],
    ['V_R (dolu)', `${fmt(LVL.VR(LVL.C(1)), 3)} V`, `${fmt(S.lvl.v[2], 3)} V`],
    ['h (yarı dolu, ölçümden)', '0,50 m', `${fmt(LVL.hOf(LVL.Cof(S.lvl.v[1])), 3)} m`],
  ],
  questions: [
    'Elektrot aralığı b − a yarıya inseydi C₀ kaç olurdu? Pratik sınır nedir?',
    'İletken sıvıda (musluk suyu) iç elektrot neden yalıtılır? Yalıtım katmanı seri bir sığa olarak ölçümü nasıl değiştirir?',
    'Kablo sığası (≈ 100 pF/m) ölçüme nasıl karışır? Koruma (guard) elektrodu ne işe yarar?',
    'V_R–h neden tam doğrusal değildir? Doğrusal bir çıkış için hangi ölçme düzeni (ör. RC salınıcı frekansı) seçilir?',
    'Sıcaklıkla ε_r değişirse seviye ölçümü nasıl düzeltilir (referans elektrot)?',
  ],
};

// ------------------------------------------------------------------ 7. bobin
const COIL_REPORT = {
  aim: 'Ampère yasasından uzun solenoidin alanını ve endüktansını hesaplayarak ferrit çubuklu bir bobin tasarlamak; sargı direncini tel boyundan bulmak ve 1 kHz’de empedans ölçümüyle endüktansı doğrulamak.',
  theory: [
    'Ampère yasası: ∮H·dl = N·I → uzun solenoid içinde H = N·I/l, B = μ₀μ_e·N·I/l',
    'Akı Φ = B·A, halkalanma λ = N·Φ → L = λ/I = μ₀μ_e·N²·A/l',
    'Sargı direnci R_w = ρ·ℓ_tel/A_tel, ℓ_tel ≈ N·π·(d + d_tel)',
    'Empedans Z = R_w + jωL: |Z| = V_L/I, L = √(|Z|² − R_w²)/ω',
  ],
  design: [
    HDR,
    ['N ; d ; l', `${COIL.N} ; 10 mm ; 50 mm`, 'Tek kat, 0,3 mm emaye tel (çubuk boyunca ≈ 0,25 mm adım)'],
    ['μ_e (çubuğun etkin geçirgenliği)', String(COIL.mue), 'Açık manyetik devre: malzemenin μ_r’sinden çok küçük'],
    ['L', `${fmt(COIL.L * 1000, 2)} mH`, 'μ₀μ_e·N²·A/l'],
    ['Tel boyu ; R_w', `${fmt(COIL.wire, 2)} m ; ${fmt(COIL.Rw, 2)} Ω`, 'ρ_Cu = 1,72·10⁻⁸ Ω·m'],
    ['B (I = 0,1 A)', `${fmt(COIL.B(0.1) * 1000, 1)} mT`, 'μ₀μ_e·N·I/l'],
    ['X_L (1 kHz)', `${fmt(COIL.XL, 1)} Ω`, 'ωL ≫ R_w: bobin 1 kHz’de neredeyse saf endüktif'],
  ],
  procedure: [
    '1. Jeneratörü 1 kHz, 5 V tepe sinüse ayarla; V_L ve V_şönt multimetrelerini oku.',
    '2. I = V_şönt/10 Ω, |Z| = V_L/I hesapla; R_w’yi ohmmetreyle (ya da DC ölçümle) bul.',
    '3. L = √(|Z|² − R_w²)/ω’dan endüktansı hesapla ve tasarım değeriyle karşılaştır.',
    '4. Osiloskopta CH1 (giriş) ile CH2 (akım) arasındaki faz farkını ölç; arctan(ωL/R_toplam) ile karşılaştır.',
    '5. Frekansı 500 Hz ve 2 kHz yap; |Z|’nin frekansla doğrusal arttığını göster.',
    '6. Sarım sayısını 300’e çıkarsan L’nin kaç kat artacağını hesapla ve bobin özelliğini değiştirerek sına.',
  ],
  expected: [
    EXP,
    ['V_L (RMS)', `${fmt(COIL.VL, 3)} V`, `${fmt(S.coil.vl, 3)} V`],
    ['V_şönt (RMS)', `${fmt(COIL.Vsh * 1000, 1)} mV`, `${fmt(S.coil.vsh * 1000, 1)} mV`],
    ['|Z_L|', `${fmt(COIL.Z, 2)} Ω`, `${fmt(S.coil.z, 2)} Ω`],
    ['L (ölçümden)', `${fmt(COIL.L * 1000, 2)} mH`, `${fmt(S.coil.L, 2)} mH`],
  ],
  questions: [
    'Kısa bir bobinde (l ≈ d) uzun solenoid formülü neden fazla verir? Nagaoka katsayısını araştır.',
    'Ferrit çubuk yerine kapalı bir toroid çekirdek (μ_r = 2000) kullanılsaydı aynı L için kaç sarım gerekirdi?',
    'Çekirdek doyması: B_sat = 0,3 T ise bu bobin en çok kaç amperde doğrusal kalır?',
    'Yüksek frekansta deri etkisi ve sarımlar arası sığa |Z|’yi nasıl değiştirir?',
    'AM radyolardaki ferrit çubuk antenler neden bu yapıdadır?',
  ],
};

// ------------------------------------------------------------------ 8. akım trafosu
const CT_REPORT = {
  aim: 'Faraday yasasına dayanan akım trafosuyla (SCT-013-000, 1:2000) AC bir yük akımını devreyi kesmeden ve yalıtımlı olarak ölçmek; yük direncinin çıkış gerilimine etkisini ve sekonderin neden açık bırakılmaması gerektiğini incelemek.',
  theory: [
    'Faraday: sekonderde e = −N₂·dΦ/dt; akı yalnız değişirse gerilim indüklenir — akım trafosu DC ölçemez',
    'Amper-sarım dengesi: N₁I₁ ≈ N₂I₂ → I₂ = I₁/N (N₁ = 1 iletken, N = 2000)',
    'Yük (burden) direncinde V_b = I₁·R_b/N; sekonder akım kaynağı gibi davranır, V_b R_b ile orantılıdır',
    'Sekonder açık bırakılırsa akıyı karşılayan akım kalmaz: çekirdek doyar, tepe gerilimi tehlikeli yükselir',
  ],
  design: [
    HDR,
    ['Kaynak ; yük', '12 V, 50 Hz ; 4 Ω (tel sargılı)', `I₁ = 12/(0,2 + 0,1 + 4) ≈ ${fmt(CT.Ip(), 3)} A (kaynak iç direnci 0,2 Ω, şönt 0,1 Ω)`],
    ['N', String(CT.N), 'SCT-013-000: 100 A → 50 mA'],
    ['I₂', `${fmt((CT.Ip() / CT.N) * 1000, 3)} mA`, 'I₁/N'],
    ['R_b = 33 Ω → V_b', `${fmt(CT.Vb(33) * 1000, 1)} mV`, 'Arduino’ya uygun: 100 A’de ≈ 1,65 V'],
    ['R_b = 100 Ω → V_b', `${fmt(CT.Vb(100) * 1000, 1)} mV`, 'Duyarlılık 3 katı, ölçüm aralığı 3’te biri'],
  ],
  procedure: [
    '1. Şönt üzerinden I₁’i (1 mV = 10 mA) ve yük direnci üzerinden V_b’yi oku.',
    '2. I₂ = V_b/R_b ve N = I₁/I₂’yi hesapla.',
    '3. R_b’yi 100 Ω yap; V_b’nin R_b ile orantılı arttığını (akım kaynağı davranışı) doğrula.',
    '4. R_yük’ü 8 Ω yap; I₁’in yarıya inmesiyle V_b’nin de yarıya indiğini göster (doğrusallık).',
    '5. Kaynağı bir DC kaynakla değiştir: indüklenen gerilim olmadığından gerçek bir akım trafosunun çıkışı sıfırdır (bu modelde ideal oran alındığı için DC’de de oran gösterilir; sonucu Faraday yasasıyla yorumla).',
    '6. R_b’yi çıkar ve uyarıyı oku: sekonderin açık devre tehlikesini açıkla.',
  ],
  expected: [
    EXP,
    ['I₁ (4 Ω)', `${fmt(CT.Ip(), 3)} A`, `${fmt(S.ct.ip, 3)} A`],
    ['V_b (33 Ω)', `${fmt(CT.Vb(33) * 1000, 1)} mV`, `${fmt(S.ct.vb33, 1)} mV`],
    ['V_b (100 Ω)', `${fmt(CT.Vb(100) * 1000, 1)} mV`, `${fmt(S.ct.vb100, 1)} mV`],
    ['I₁ (8 Ω)', `${fmt(CT.Ip(8), 3)} A`, `${fmt(S.ct.ip8, 3)} A`],
    ['V_b (8 Ω yük, 100 Ω)', `${fmt(CT.Vb(100, 8) * 1000, 1)} mV`, `${fmt(S.ct.vb8, 1)} mV`],
  ],
  questions: [
    'İletken kıskaçtan iki kez geçirilirse (2 sarım) V_b nasıl değişir? Küçük akımları ölçmek için bu neden kullanılır?',
    'Faz ve nötrü birlikte kıskaçtan geçirirsen ne okursun? Kaçak akım rölesi bu ilkeyi nasıl kullanır?',
    'Çıkışı Arduino ADC’sine bağlamak için VCC/2 ofset devresini tasarla; 30 A’de ADC tepe-tepe sayımı kaç olur?',
    'Akım trafosunun sekonderi neden kısa devre güvenli, açık devre tehlikelidir? Gerilim trafosunda durum neden tersidir?',
    'Çekirdeğin sınırlı mıknatıslanma endüktansı düşük frekansta oran hatasına nasıl yol açar?',
  ],
};

// ------------------------------------------------------------------ 9. Hall
const HAL_REPORT = {
  aim: 'Lorentz kuvvetine dayanan Hall etkisini kullanan ACS712 akım sensörüyle bir elektromıknatısın akımını yalıtımlı olarak ölçmek; Arduino ile sıfır ayarı, ortalama alma ve 10 bitlik ADC’nin akım çözünürlüğünü incelemek.',
  theory: [
    'Lorentz kuvveti F = q(v × B): B alanında akan taşıyıcılar levhanın bir yanına itilir, enine Hall gerilimi oluşur',
    'Hall gerilimi V_H = I·B/(n·q·t); küçük taşıyıcı yoğunluklu (yarı iletken) ince levhada ölçülebilir büyüklüktedir',
    'ACS712: ölçülen akım entegre içindeki bakır yoldan geçer, oluşturduğu B ∝ I alanı Hall elemanınca algılanır: OUT = VCC/2 + 185 mV/A·I',
    'ADC çözünürlüğü ΔI = (5 V/1023)/0,185 V/A ≈ 26 mA; ortalama alma gürültüyü azaltır, nicelemeyi azaltmaz',
  ],
  design: [
    HDR,
    ['Elektromıknatıs', '12 V, 40 Ω', `I = 12/40 = ${fmt(HAL.I(1), 3)} A, P = 3,6 W`],
    ['OUT (bir / iki mıknatıs)', `${fmt(HAL.out(HAL.I(1)), 4)} V ; ${fmt(HAL.out(HAL.I(2)), 4)} V`, '2,5 V + 0,185·I'],
    ['1 LSB', `${fmt(HAL.lsb * 1000, 1)} mA`, '5/1023/0,185'],
    ['Sıfır ayarı', 'açılışta 100 örnek', 'Sensör ofseti ve VCC’deki küçük sapmalar yok edilir'],
    ['Örnek V_H (1 mA, 50 mT, n = 10²² m⁻³, t = 1 µm)', `${fmt(HAL.VH.v * 1000, 1)} mV`, 'I·B/(nqt): yükseltme gerektirir'],
  ],
  procedure: [
    '1. Programı çalıştır; şalterler açıkken seri monitörde sıfır değerini ve I ≈ 0 A’yı gör.',
    '2. EM1 şalterini kapat; seri monitördeki I’yı ve V_OUT multimetresini oku.',
    '3. EM2’yi de kapat; akımın iki katına çıktığını doğrula.',
    '4. Ham ADC değerinin kaç sayım değiştiğini not et; çözünürlüğün neden ≈ 26 mA olduğunu açıkla.',
    '5. Besleme gerilimini 6 V’a indir ve ölçümü tekrarla; I–OUT doğrusunu çiz.',
    '6. Kodu ACS712-20A (100 mV/A) için uyarla ve çözünürlüğü karşılaştır.',
  ],
  expected: [
    EXP,
    ['Sıfır (ham ADC)', `${HAL.zero} sayım (VCC tam 5 V ise)`, `${S.hal.zero} sayım`],
    ['V_OUT (EM1)', `${fmt(HAL.out(HAL.I(1)), 3)} V`, `${fmt(S.hal.v1, 3)} V`],
    ['I okunan (EM1)', `${fmt(HAL.I(1), 3)} A ± 1 LSB`, `${fmt(S.hal.i1, 3)} A (ham ${S.hal.n1})`],
    ['V_OUT (EM1 + EM2)', `${fmt(HAL.out(HAL.I(2)), 3)} V`, `${fmt(S.hal.v2, 3)} V`],
    ['I okunan (EM1 + EM2)', `${fmt(HAL.I(2), 3)} A ± 1 LSB`, `${fmt(S.hal.i2, 3)} A (ham ${S.hal.n2})`],
  ],
  questions: [
    'Hall gerilimi neden metallerde çok küçük, yarı iletkenlerde büyüktür? Hall katsayısının işareti neyi gösterir?',
    'Sensör yerine 0,1 Ω şönt kullanılsaydı yalıtım ve kayıp açısından ne değişirdi?',
    'Elektromıknatısın tutma kuvveti akımın karesiyle neden orantılıdır (F ∝ B²)?',
    'Çözünürlüğü artırmak için ADC referansını (AREF) 2,5 V’ta tutmak neden işe yaramaz, hangi yöntem işe yarar (fark yükselteci, ADS1115)?',
    'Elektromıknatıs söndürülürken akım neden ani kesilemez? Bobine paralel diyotun görevi nedir?',
  ],
};

// ------------------------------------------------------------------ 10. kapasitif besleme
const CAPD_REPORT = {
  aim: 'Maxwell’in yer değiştirme akımı kavramıyla kondansatörden “geçen” AC akımı açıklamak; trafosuz kapasitif beslemede X2 kondansatörün reaktansıyla LED akımını sınırlamak ve DC akımın I = 4fC(V_p − V_dc′) bağıntısına uyduğunu ölçmek.',
  theory: [
    'Ampère–Maxwell: ∮H·dl = I + ε·dΦ_E/dt; kondansatör plakaları arasında iletim akımı yerine yer değiştirme akımı i_D = C·dv/dt akar',
    'Sinüs gerilimde I_C = V/X_C = ωCV: kondansatör güç harcamadan akımı sınırlar (reaktif düşürücü)',
    'Köprü ve çıkış V_dc′ iken her yarım periyotta kondansatör −(V_p − V_dc′)’dan +(V_p − V_dc′)’ya dolar: Q = 2C(V_p − V_dc′) → I_dc = 4fC(V_p − V_dc′)',
    'Çıkış gerilimi şebekeye göre küçük olduğu için devre bir akım kaynağıdır; yük açılırsa gerilim yükselir, zener korur',
  ],
  design: [
    HDR,
    ['C_X2 ; X_C', `220 nF ; ${fmt(CAPD.Xc / 1000, 2)} kΩ`, '50 Hz’te 1/(ωC)'],
    ['I_C (çıkış kısa devre, RMS)', `${fmt(CAPD.Iac * 1000, 2)} mA`, '230/|R_s + X_C|'],
    ['V_dc′', `3 × 1,9 V + I·220 Ω + 2 × 0,7 V ≈ ${fmt(CAPD.VdcTh + 1.4, 2)} V`, 'Kırmızı LED, R_LED ve iki köprü diyodu'],
    ['I_dc (kuram)', `${fmt(CAPD.IdcTh * 1000, 2)} mA`, '4fC(V_p − V_dc′)'],
    ['C_f ; DZ', '470 µF / 25 V ; 12 V', 'LED akımı dalgalanmasın; LED kopunca çıkışı sınırla'],
    ['R_s ; R_boşaltma', '100 Ω ; 1 MΩ', 'Açılış darbesi; fiş çekilince X2’nin boşalması (τ = 0,22 s)'],
  ],
  procedure: [
    '1. Simülasyonu başlat; V_Rs multimetresinden kondansatör akımının RMS değerini (1 mV = 10 µA) oku.',
    '2. V_dc’yi ve I_LED’i oku; I_LED birkaç periyot boyunca ortalanmalıdır (ampermetre anlık değer gösterir).',
    '3. V_dc′ = V_dc + 2V_D ile I_dc = 4fC(V_p − V_dc′)’yi hesapla, ölçümle karşılaştır.',
    '4. C_X2’yi 0,47 µF yap; LED akımının yaklaşık iki katına çıktığını göster (LED akım sınırına dikkat).',
    '5. Bir LED’i söküp (açık devre) zenerin çıkışı nasıl sınırladığını gözle.',
    '6. Devreye neden trafo yalıtımı olmadığını, dokunma güvenliğini ve X2 sınıfının önemini rapora yaz.',
  ],
  expected: [
    EXP,
    ['I_C (RMS)', `${fmt(CAPD.Irms(CAPD.VdcTh + 1.4) * 1000, 2)} mA`, `${fmt(S.capd.ic, 2)} mA`],
    ['V_dc', `${fmt(CAPD.VdcTh, 2)} V`, `${fmt(S.capd.vdc, 2)} V`],
    ['I_LED (ortalama)', `${fmt(CAPD.IdcTh * 1000, 2)} mA`, `${fmt(S.capd.idc, 2)} mA`],
  ],
  questions: [
    'Kondansatörün dielektriğinden yük geçmediği halde devrede akım nasıl sürekli olur? Yer değiştirme akımını plakalar arasındaki E alanıyla ifade et.',
    'Bu beslemenin görünür gücü ile LED’lere aktarılan gücü karşılaştır; güç faktörü neden çok düşüktür?',
    'X2 yerine sıradan bir polyester kondansatör kullanılırsa ne tür bir arıza riski doğar?',
    '60 Hz şebekede aynı devre kaç mA verir?',
    'Devrenin hiçbir noktası toprağa göre güvenli değildir; neden? Bu devreyle beslenen bir Arduino’ya USB bağlamak neden tehlikelidir?',
  ],
};

// ------------------------------------------------------------------ 11. empedans uydurma
const IMP_REPORT = {
  aim: 'Transformatörün empedans dönüştürme özelliğini (Z₁ = Z₂/n²) kullanarak 50 Ω çıkışlı bir kaynaktan 8 Ω’luk hoparlöre aktarılan gücü en büyük yapmak; sarım oranının güce etkisini ölçmek.',
  theory: [
    'İdeal trafo: V₂ = n·V₁, I₂ = I₁/n (n = N₂/N₁) → primerden görülen yük Z₁ = Z₂/n²',
    'En büyük güç aktarımı: yansıyan yük kaynak direncine eşit → n_opt = √(R_yük/R_kaynak)',
    'Gerçek trafo: sargı dirençleri R_p, R_s seri; mıknatıslanma endüktansı L_m primere paralel (düşük frekansta yükü şöntler)',
    'Kaynağa doğrudan bağlanan 8 Ω, 50 Ω’un yanında küçük kalır: gücün büyük kısmı kaynağın iç direncinde harcanır',
  ],
  design: [
    HDR,
    ['Kaynak', '5 V tepe, 1 kHz, 50 Ω', `P_max = V²/(4R_g) = ${fmt(IMP.Pmax * 1000, 1)} mW`],
    ['Trafo modeli', 'R_p = 0,5 Ω, R_s = 0,2 Ω, L_m = 2 H', `1 kHz’de ωL_m ≈ ${fmt((TAU * IMP.f * IMP.Lm) / 1000, 1)} kΩ (ihmal edilebilir)`],
    ['n_opt', fmt(IMP.nopt, 3), '√((R_s + 8)/(50 + R_p))'],
    ['Trafosuz', `${fmt(IMP.Pdirect * 1000, 1)} mW`, 'Hoparlör doğrudan jeneratöre'],
    ['n = 0,5 (2:1)', `${fmt(IMP.P(0.5) * 1000, 1)} mW`, 'Seçeneklerdeki en yakın oran; yansıyan yük ≈ 33 Ω'],
  ],
  procedure: [
    '1. Trafo 2:1 (n = 0,5) iken hoparlör gerilimini oku; P = V²/8 hesapla.',
    '2. Trafoyu 1:1 yap ve ölçümü tekrarla (trafosuz duruma yakın).',
    '3. Oranı 10:1 (n = 0,1) yap: yansıyan yük 800 Ω olur, güç düşer.',
    '4. P–n eğrisini çiz; tepe noktasını n_opt ile karşılaştır.',
    '5. Primer gerilimini de ölçerek primerden görülen empedansı (V₁/I₁) hesapla.',
    '6. Frekansı 50 Hz’e düşür: L_m = 2 H’lik bu trafoda gücün değişmediğini gör; 3. sorudaki f_L hesabıyla nedenini açıkla.',
  ],
  expected: [
    EXP,
    ['P (n = 1)', `${fmt(IMP.P(1) * 1000, 1)} mW`, `${fmt(S.imp.p1, 1)} mW`],
    ['P (n = 0,5)', `${fmt(IMP.P(0.5) * 1000, 1)} mW`, `${fmt(S.imp.p05, 1)} mW`],
    ['P (n = 0,4 ≈ n_opt)', `${fmt(IMP.P(0.4) * 1000, 1)} mW`, `${fmt(S.imp.p04, 1)} mW`],
    ['P (n = 0,1)', `${fmt(IMP.P(0.1) * 1000, 1)} mW`, `${fmt(S.imp.p01, 1)} mW`],
  ],
  questions: [
    'Lambalı yükselteçlerde çıkış trafosu neden zorunludur? Tipik 5 kΩ çıkış empedansı için n ne olmalıdır?',
    'En büyük güç aktarımında verim %50’dir; ses yükselteçlerinde neden bunun yerine düşük çıkış empedansı tercih edilir?',
    'Mıknatıslanma endüktansı bas frekanslarını nasıl kısar? Alt kesim frekansını hesapla.',
    '100 V hat ses sistemlerinde trafolar neden kullanılır?',
    'Trafonun sargı dirençleri n_opt’u neden biraz değiştirir?',
  ],
};

// ------------------------------------------------------------------ 12. dinamik fren
const BRK_REPORT = {
  aim: 'DC motorun zıt EMK’sını eşdeğer devre üzerinde ölçmek; besleme kesildikten sonra motoru üreteç olarak bir fren direncine bağlayıp (dinamik frenleme) kinetik enerjinin dirençte harcanmasını ve hızın üstel azalmasını serbest durmayla karşılaştırmak.',
  theory: [
    'Zıt EMK E = K·ω; endüvi denklemi V = R_a·I + E; moment T = K·I',
    'Mekanik taraf elektrik eşdeğerine çevrilir: J ↔ C = J/K², viskoz sürtünme B ↔ R_B = K²/B; E kondansatör gerilimidir',
    'Dinamik frende makine üreteç olur: I = −E/(R_a + R_fren), fren momenti T = K·I hızla orantılı',
    'Hız üstel azalır: τ_fren = ((R_a + R_fren) ∥ R_B)·C; serbest durmada τ = R_B·C = J/B çok daha uzundur',
  ],
  design: [
    HDR,
    ['V ; R_a ; K', '5 V ; 2 Ω ; 0,02 V·s/rad', `Kalkış akımı V/R_a = ${fmt(BRK.Istart, 1)} A`],
    ['C = J/K² ; R_B = K²/B', `${fmt(BRK.C, 1)} F ; ${fmt(BRK.RB, 0)} Ω`, 'J = 4·10⁻⁴ kg·m², B = 10⁻⁵ N·m·s'],
    ['Kalıcı E ; ω', `${fmt(BRK.E0, 3)} V ; ${fmt(BRK.rpm0, 0)} dev/dk`, `E = V·R_B/(R_a + R_B), ω = E/K`],
    ['Kinetik enerji', `${fmt(BRK.Wk, 2)} J`, '½Jω² (= ½CE²)'],
    ['R_fren ; ilk fren akımı', `3,3 Ω ; ${fmt(BRK.Ib0, 3)} A`, `İlk fren momenti ${fmt(BRK.Tb0 * 1000, 1)} mN·m`],
    ['τ_fren ; τ_serbest', `${fmt(BRK.tauBrake, 2)} s ; ${fmt(BRK.tauCoast, 0)} s`, `%10 hıza iniş: ${fmt(BRK.t10(BRK.tauBrake), 1)} s ve ${fmt(BRK.t10(BRK.tauCoast), 0)} s`],
  ],
  procedure: [
    '1. Anahtar “Sür” konumunda motorun hızlanmasını izle; E’nin oturmasını (≈ 5τ) bekle ve E ile I_a’yı oku.',
    '2. Anahtarı “Fren”e al: I_a’nın işaret değiştirdiği andaki değerini oku (motor üreteç oldu).',
    '3. Frenden 2 s ve 5 s sonra E’yi oku; ln(E) – t doğrusunun eğiminden τ_fren’i bul.',
    '4. Deneyi “Fren direnci bağlı” anahtarı açıkken tekrarla (serbest durma); τ’yı karşılaştır.',
    '5. R_fren’i 1 Ω yap: fren daha hızlı ama ilk akım daha büyük; R_a’daki güç sınırını yorumla.',
    '6. Frende dirençte harcanan enerjiyi ∫I²R dt ile hesaplayıp ½CE² ile karşılaştır.',
  ],
  expected: [
    EXP,
    ['E (kalıcı)', `${fmt(BRK.E0, 3)} V`, `${fmt(S.brk.e0, 3)} V`],
    ['I_a (ilk fren anı)', `${fmt(BRK.Ib0, 3)} A`, `${fmt(S.brk.ib, 3)} A`],
    ['E (frenden 2 s sonra)', `${fmt(BRK.E(2, BRK.tauBrake), 3)} V`, `${fmt(S.brk.e2, 3)} V`],
    ['E (frenden 5 s sonra)', `${fmt(BRK.E(5, BRK.tauBrake), 3)} V`, `${fmt(S.brk.e5, 3)} V`],
    ['E (serbest, 5 s sonra)', `${fmt(BRK.E(5, BRK.tauCoast), 3)} V`, `${fmt(S.brk.c5, 3)} V`],
  ],
  questions: [
    'Dinamik frende hız sıfıra yaklaştıkça fren momenti neden azalır? Tam durdurmak için ne gerekir?',
    'Rejeneratif frenle dinamik freni karşılaştır: enerji nereye gider, hangi koşulda mümkündür?',
    'Ters akımla frenleme (plugging) anında akım neden kalkış akımının yaklaşık iki katıdır?',
    'Asansör ve trenlerde fren dirençleri neden büyük soğutuculu yapılır?',
    'Eşdeğer devrede R_B’nin mekanik anlamı nedir? Sürtünme sıfır olsaydı serbest durma ne kadar sürerdi?',
  ],
};

// ------------------------------------------------------------------ 13. hız denetimi
const SPD_REPORT = {
  aim: 'Serbest uyarmalı DC motorun hızını iki yolla düşürmek — endüviye seri direnç eklemek (reostatik) ve endüvi gerilimini azaltmak — ve iki yöntemin yük altında hız düşümünü ve verimini karşılaştırmak.',
  theory: [
    'Hız–moment: ω = V/K − (R_a + R_seri)·T/K²; eğim toplam endüvi direncine bağlıdır',
    'Gerilimle denetim eğriyi paralel kaydırır (eğim değişmez); reostatik denetim eğimi büyütür: yük artınca hız çok düşer',
    'Eşdeğer devre: C = J/K², viskoz yük R_y = K²/b; E = K·ω gerilimi hızın ölçüsüdür, yük momenti T = K·E/R_y',
    'Reostatik yöntemde R_seri’deki I²R kaybı ısıdır; gerilim (PWM/kıyıcı) denetimi bu kaybı önler',
  ],
  design: [
    HDR,
    ['R_a ; K', '1 Ω ; 0,05 V·s/rad', 'Eşdeğer devre, C = 10 000 µF'],
    ['Hafif / ağır yük', `R_y = 47 Ω ; 47 ∥ 15 = ${fmt(SPD.Rheavy, 2)} Ω`, 'Ağır yükte moment ≈ 3 kat'],
    ['A: reostatik', '12 V + R_seri 4,7 Ω', `Hafif yükte ${fmt(SPD.A.light, 2)} V → ${fmt(SPD.rpm(SPD.A.light), 0)} dev/dk`],
    ['B: gerilimle', `${fmt(SPD.VB, 2)} V, R_seri baypas`, 'Hafif yükte aynı hız olacak biçimde seçildi'],
    ['Ağır yükte R_seri kaybı', `${fmt(SPD.Pser, 2)} W`, 'I_a²·R_seri'],
    ['Ağır yükte verim (A / B)', `%${fmt(SPD.etaA * 100, 0)} / %${fmt(SPD.etaB * 100, 0)}`, 'Mekanik güç / kaynaktan çekilen güç'],
  ],
  procedure: [
    '1. A yöntemi: baypas açık, besleme 12 V, “Ağır yük” açık. E’yi ve I_a’yı oku; hızı ω = E/K’dan hesapla.',
    '2. “Ağır yük”ü kapat; E’nin düştüğü yeni değeri oku ve hız düşümünü yüzde olarak hesapla.',
    `3. B yöntemi: baypası kapat, beslemeyi ${fmt(SPD.VB, 2)} V yap. Ağır yükte E’yi oku.`,
    '4. “Ağır yük”ü aç; hafif yükte A ile aynı hıza geldiğini doğrula.',
    '5. İki yöntem için T–ω noktalarını aynı grafiğe çiz; eğimleri karşılaştır.',
    '6. Her iki yöntemde ağır yükte kaynaktan çekilen gücü ve mekanik gücü (E²/R_y) hesaplayıp verimi karşılaştır.',
  ],
  expected: [
    EXP,
    ['E (A, hafif yük)', `${fmt(SPD.A.light, 2)} V`, `${fmt(S.spd.al, 2)} V`],
    ['E (A, ağır yük)', `${fmt(SPD.A.heavy, 2)} V (düşüm %${fmt(SPD.drop(SPD.A), 1)})`, `${fmt(S.spd.ah, 2)} V`],
    ['E (B, hafif yük)', `${fmt(SPD.B.light, 2)} V`, `${fmt(S.spd.bl, 2)} V`],
    ['E (B, ağır yük)', `${fmt(SPD.B.heavy, 2)} V (düşüm %${fmt(SPD.drop(SPD.B), 1)})`, `${fmt(S.spd.bh, 2)} V`],
  ],
  questions: [
    'Reostatik denetim eski tramvaylarda neden kullanılırdı? Bugün neden yerini kıyıcılara bıraktı?',
    'Gerilimle denetimde bile hız yükle biraz düşer; bunu geri beslemeyle (IR kompanzasyon, takometre) nasıl giderirsin?',
    'Alan zayıflatma ile hız anma hızının üstüne nasıl çıkarılır? Moment nasıl değişir?',
    'Kalkışta R_seri’nin yararı nedir? Kalkış akımını 3 A ile sınırlamak için kaç Ω gerekir?',
    'T–ω eğrilerini kullanarak ağır yükteki çalışma noktasını grafik olarak bul.',
  ],
};

// ------------------------------------------------------------------ 14. PWM
const PWM_REPORT = {
  aim: 'Bir DC motoru üst taraf P-MOSFET ve serbest geçiş diyoduyla PWM sürmek; endüvi endüktansı sayesinde akımın sürekli kaldığını, ortalama akımın doluluk oranıyla, dalgalanmanın D(1 − D)/(L·f) ile değiştiğini ölçmek.',
  theory: [
    'Anahtar iletimdeyken L·di/dt = V − R·i (akım yükselir); kesimdeyken akım diyottan döner: L·di/dt = −V_D − R·i',
    'Ortalama motor gerilimi ≈ D·V − (1 − D)·V_D; ortalama akım I_ort = V_ort/R',
    'τ = L/R ≫ T olduğunda dalgalanma ΔI ≈ V·D(1 − D)/(L·f); en büyüğü D = 0,5’te',
    'Serbest geçiş diyodu olmasaydı kesimde L·di/dt anahtarı yüksek gerilimle zorlar (endüktif tepe)',
  ],
  design: [
    HDR,
    ['V ; f', '12 V ; 1 kHz', 'Kapı 0/12 V kare: P-MOSFET kapı LOW iken iletir, D = 1 − görev oranı'],
    ['R_m ; L_a ; R_şönt', '4 Ω ; 22 mH (0,5 Ω) ; 1 Ω', `τ = L/R = ${fmt(PWM.tau * 1000, 1)} ms ≫ T = 1 ms`],
    ['V_D (1N5819, ≈ 1 A)', `${fmt(PWM.VD, 2)} V`, 'Schottky: küçük ileri gerilim, hızlı'],
    ['I_ort (D = 0,5)', `${fmt(PWM.d50.avg, 3)} A`, '(D·V − (1 − D)V_D)/R'],
    ['ΔI (D = 0,5)', `${fmt(PWM.d50.dI * 1000, 0)} mA`, `Üstel çözüm; yaklaşık formül ${fmt(PWM.d50.dIapprox * 1000, 0)} mA`],
  ],
  procedure: [
    '1. D = 0,5’te CH1’de anahtar çıkışını (drain), CH2’de şönt gerilimini (motor akımı, 1 V = 1 A) gözle.',
    '2. Akımın tepe ve dip değerlerini, ortalamasını ölç; kuramla karşılaştır.',
    '3. Kesimdeki drain geriliminin ≈ −V_D olduğunu doğrula: akım diyottan dönüyor.',
    '4. Görev oranını %75 (D = 0,25) ve %25 (D = 0,75) yap; ortalama akımın D ile doğrusal değiştiğini göster.',
    '5. Üç D değerinde ΔI’yı ölç ve D(1 − D) ile orantılı olduğunu göster.',
    '6. Frekansı 5 kHz’e çıkar: ΔI’nın beşte birine indiğini doğrula.',
  ],
  expected: [
    EXP,
    ['i_min ; i_max (D = 0,5)', `${fmt(PWM.d50.imin, 3)} ; ${fmt(PWM.d50.imax, 3)} A`, `${fmt(S.pwm.min50, 3)} ; ${fmt(S.pwm.max50, 3)} A`],
    ['I_ort (D = 0,5)', `${fmt(PWM.d50.avg, 3)} A`, `${fmt(S.pwm.avg50, 3)} A`],
    ['I_ort (D = 0,25)', `${fmt(PWM.d25.avg, 3)} A`, `${fmt(S.pwm.avg25, 3)} A`],
    ['I_ort (D = 0,75)', `${fmt(PWM.d75.avg, 3)} A`, `${fmt(S.pwm.avg75, 3)} A`],
    ['ΔI (D = 0,25 ve 0,75)', `${fmt(PWM.d25.dI * 1000, 0)} mA`, `${fmt(S.pwm.dI25, 0)} ; ${fmt(S.pwm.dI75, 0)} mA`],
  ],
  questions: [
    'Gerçek motorda dönen rotorun zıt EMK’sı ortalama akımı nasıl değiştirir? Yüksüz motorda I_ort neden çok küçüktür?',
    'PWM frekansı neden genellikle 20 kHz’in üstünde seçilir? Çok yüksek frekansın sakıncası nedir?',
    'Diyot yerine ikinci bir MOSFET (senkron doğrultma) kullanılırsa kayıplar nasıl değişir?',
    'H-köprüde yön değiştirirken ölü zaman (dead time) neden gereklidir?',
    'Akım süreksiz (DCM) hale gelmesi için L en çok kaç mH olmalıdır (D = 0,25)?',
  ],
};

// ------------------------------------------------------------------ 15. KV
const KV_REPORT = {
  aim: 'Fırçasız DC motorun ESC ile elektronik komütasyonla sürülmesini incelemek; üç gaz kademesinde devir, faz akımı ve pil gerilimini ölçüp zıt EMK sabitini (KV) yük altında E = V_m − I·R_m bağıntısıyla hesaplamak.',
  theory: [
    'ESC, rotor konumuna göre (sensörsüz: boştaki fazın zıt EMK’sından) üç fazı sırayla anahtarlar; ortalama faz gerilimi V_m ≈ 0,985·D·V_pil',
    'Motor eşdeğeri DC motorunkiyle aynıdır: V_m = R_m·I + E, E = n/KV (n dev/dk), moment T = K_t·(I − I₀)',
    'Yüksüz devir KV·V_m değildir: pervane momenti ∝ n² olduğu için akım ve R_m·I düşümü büyür',
    'Ölçülen n, I ve V_m ile KV = n/(V_m − I·R_m) yükten bağımsız çıkar',
  ],
  design: [
    HDR,
    ['Motor', `${KV.m.name}: R_m = ${fmt(KV.m.rm, 2)} Ω, I₀ = ${fmt(KV.m.i0, 1)} A`, `En çok ${KV.m.imax} A, 3–4S`],
    ['Pervane ; pil', `${KV.p.name} ; 4S, 16 V (R_i = 26 mΩ)`, 'F450 sınıfı çok rotorlu tipik takım'],
    ['Gaz kademeleri', `${KV.us.join(' / ')} µs`, `D = ${KV.pts.map((p) => fmt(p.D, 3)).join(' / ')} (ESC: (µs − 1020)/980)`],
    ['V_m (orta kademe)', `${fmt(KV.pts[1].Vm, 2)} V`, '0,985·D·V_pil (sarkma dahil)'],
    ['Beklenen itki (üst kademe)', `${fmt(KV.pts[2].thrust, 0)} g`, 'Pervane katsayılarından'],
  ],
  procedure: [
    '1. Programı yükle; ESC açılışta 1000 µs’yi görüp silahlanır, ardından kademeler 3’er saniye uygulanır.',
    '2. Her kademede motor kartından devri ve faz akımını, ESC kartından pil gerilimini ve gazı oku.',
    '3. V_m = 0,985·D·V_pil ve E = V_m − I·R_m hesapla; KV = n/E’yi bul.',
    '4. Üç kademedeki KV değerlerini karşılaştır; yükten bağımsız olduğunu göster.',
    '5. n’yi V_m’ye karşı çiz; doğrunun eğiminin KV’den neden küçük olduğunu açıkla.',
    '6. Pervaneyi 7035’e değiştir; akım ve devrin nasıl değiştiğini ölç.',
  ],
  expected: [
    EXP,
    ...KV.pts.map((p, i) => [`${KV.us[i]} µs: n ; I`, `${fmt(p.rpm, 0)} dev/dk ; ${fmt(p.I, 2)} A`, `${S.kv.rpm[i]} dev/dk ; ${fmt(S.kv.I[i], 2)} A`]),
    ['KV (n/E)', `${KV.m.kv} dev/dk/V`, `${S.kv.kv} dev/dk/V`],
  ],
  questions: [
    'Sensörsüz ESC motor dururken rotor konumunu neden bilemez? Kalkışta nasıl çözer?',
    'Aynı stator boyutunda düşük KV’li motor neden büyük pervaneyle daha verimlidir?',
    'K_t = 60/(2π·KV) bağıntısını türet; bu motorun moment sabiti kaç N·m/A’dir?',
    'Pil sarkması ölçülen KV’yi etkiler mi? Neden?',
    'Fırçalı DC motora göre fırçasız motorun komütasyon ve ömür açısından üstünlükleri nelerdir?',
  ],
};

const NM = PROJECTS.map((p) => p.name);

/** lvl 1–3 projeler (bu partide yok: hepsi üniversite föylü) */
export const META = {};

/** Üniversite grubundaki föylü projeler (projects.js'te uni() ile lvl 4 olur) */
export const UNI_META = {
  [NM[0]]: {
    lesson: 'l23-lti',
    desc: `Arduino, A0’ı 10 ms’de bir örnekleyip 8 örnekli hareketli ortalamayı hesaplar: kare dalganın her kenarında adım cevabı (${FIR.N} basamaklı, ${FIR.rise} ms’lik rampa) ve farkından dürtü cevabı h[n] ≈ 1023/8 seri monitöre yazılır.`,
    report: FIR_REPORT,
  },
  [NM[1]]: {
    lesson: 'l23-fourier',
    desc: `±5 V, 300 Hz kare dalga 100 mH / 1 µF süzgeçten (f₀ ≈ ${fmt(SQF.f0, 0)} Hz) geçince temel bileşen (≈ ${fmt(SQF.a1, 1)} V tepe) kalır; THD %${fmt(SQF.thdIn * 100, 0)}’den ≈ %${fmt(SQF.thdOut * 100, 0)}’ye düşer.`,
    report: SQF_REPORT,
  },
  [NM[2]]: {
    lesson: 'l23-bode',
    desc: `10 kΩ ∥ 100 nF ve 1 kΩ’luk ağ f_z ≈ ${fmt(LEAD.fz, 0)} Hz’te sıfır, f_p ≈ ${fmt(LEAD.fp, 0)} Hz’te kutup verir: ${fmt(LEAD.fm, 0)} Hz’te ≈ ${fmt(LEAD.phm, 0)}° faz ilerlemesi ölçülür.`,
    report: LEAD_REPORT,
  },
  [NM[3]]: {
    lesson: 'l23-ikinci',
    desc: `L = 1 H (kütle), C = 4,7 µF (yay) ve amortisör direnciyle çeyrek araç modeli: yumuşak ayarda ζ ≈ ${fmt(SUS.zs, 2)} ve %${fmt(SUS.Mp(SUS.zs) * 100, 0)} aşım, sert ayarda ζ ≈ ${fmt(SUS.zh, 2)} ve %${fmt(SUS.Mp(SUS.zh) * 100, 0)} aşım.`,
    report: SUS_REPORT,
  },
  [NM[4]]: {
    lesson: 'l23-ornekleme',
    desc: `100 Hz’te örnekleyen Arduino 93 Hz’lik girişimi ${AAF.alias} Hz olarak görür; f_c ≈ ${fmt(AAF.fc, 0)} Hz’lik RC süzgeç örneklemeden önce genliği ≈ ${fmt(1 / AAF.Hm(AAF.f), 0)} kat bastırır (${fmt(AAF.pp(AAF.f, 0), 0)} → ${fmt(AAF.pp(AAF.f), 0)} sayım).`,
    report: AAF_REPORT,
  },
  [NM[5]]: {
    lesson: 'l24-gauss',
    desc: `10/12 mm’lik 1 m boyunda eş eksenli elektrotlar boşken ≈ ${fmt(LVL.C0 * 1e12, 0)} pF, etanolle doluyken ≈ ${fmt(LVL.C(1) * 1e9, 1)} nF; sığa 1 kHz’lik bölücüyle ölçülüp seviyeye çevrilir.`,
    report: LVL_REPORT,
  },
  [NM[6]]: {
    lesson: 'l24-ampere',
    desc: `200 sarım, 10 mm çaplı, 50 mm boyunda ferrit çubuk (μ_e = 100): L = μ₀μ_eN²A/l ≈ ${fmt(COIL.L * 1000, 1)} mH, R_w ≈ ${fmt(COIL.Rw, 1)} Ω. 1 kHz’de |Z| ≈ ${fmt(COIL.Z, 0)} Ω ölçülerek doğrulanır.`,
    report: COIL_REPORT,
  },
  [NM[7]]: {
    lesson: 'l24-faraday',
    desc: `12 V / 4 Ω yükün ≈ ${fmt(CT.Ip(), 2)} A’lik akımı 1:2000 akım trafosundan 33 Ω yük direncinde ≈ ${fmt(CT.Vb(33) * 1000, 0)} mV’a çevrilir; V_b, R_b ile orantılıdır.`,
    report: CT_REPORT,
  },
  [NM[8]]: {
    lesson: 'l24-lorentz',
    desc: `ACS712-05B (185 mV/A) 12 V / 40 Ω elektromıknatısların akımını yalıtımlı ölçer; Arduino sıfır ayarı yapıp 0,3 ve 0,6 A’yı ≈ ${fmt(HAL.lsb * 1000, 0)} mA çözünürlükle seri monitöre yazar.`,
    report: HAL_REPORT,
  },
  [NM[9]]: {
    lesson: 'l24-maxwell',
    desc: `230 V / 50 Hz’ten 220 nF X2 kondansatör (X_C ≈ ${fmt(CAPD.Xc / 1000, 1)} kΩ), köprü ve 470 µF ile üç kırmızı LED’e ≈ ${fmt(CAPD.IdcTh * 1000, 0)} mA: I = 4fC(V_p − V_dc′).`,
    report: CAPD_REPORT,
  },
  [NM[10]]: {
    lesson: 'l25-trafo',
    desc: `50 Ω çıkışlı kaynaktan 8 Ω hoparlöre doğrudan ≈ ${fmt(IMP.Pdirect * 1000, 0)} mW, 2:1 trafoyla ≈ ${fmt(IMP.P(0.5) * 1000, 0)} mW aktarılır; en iyi oran n = √(8/50) ≈ ${fmt(IMP.nopt, 2)}.`,
    report: IMP_REPORT,
  },
  [NM[11]]: {
    lesson: 'l25-zitemk',
    desc: `Eşdeğer devrede (C = J/K² = 1 F, R_B = 40 Ω) motor ${fmt(BRK.rpm0, 0)} dev/dk’da döner; 3,3 Ω’luk fren direnciyle hız τ ≈ ${fmt(BRK.tauBrake, 1)} s ile, serbest durmada τ = ${fmt(BRK.tauCoast, 0)} s ile azalır.`,
    report: BRK_REPORT,
  },
  [NM[12]]: {
    lesson: 'l25-hizmoment',
    desc: `Aynı başlangıç hızında (≈ ${fmt(SPD.rpm(SPD.A.light), 0)} dev/dk) yük üç katına çıkınca 4,7 Ω seri dirençli denetimde hız %${fmt(SPD.drop(SPD.A), 0)}, ${fmt(SPD.VB, 1)} V gerilimle denetimde yalnız %${fmt(SPD.drop(SPD.B), 0)} düşer.`,
    report: SPD_REPORT,
  },
  [NM[13]]: {
    lesson: 'l25-pwm',
    desc: `12 V, 1 kHz PWM, P-MOSFET ve 1N5819 ile 4 Ω + 22 mH motor: D = 0,5’te ortalama ≈ ${fmt(PWM.d50.avg, 2)} A, dalgalanma ≈ ${fmt(PWM.d50.dI * 1000, 0)} mA; ΔI, D(1 − D) ile değişir.`,
    report: PWM_REPORT,
  },
  [NM[14]]: {
    lesson: 'l25-bldc',
    desc: `Arduino ESC’ye ${KV.us.join(' / ')} µs gaz verir; 2212 920KV motor 10″ pervaneyle ${KV.pts.map((p) => fmt(p.rpm, 0)).join(' / ')} dev/dk döner. KV = n/(V_m − I·R_m) her kademede ≈ 920 çıkar.`,
    report: KV_REPORT,
  },
};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
const EN_TEXT = [
  ['Moving-average FIR filter: step and impulse response', `An Arduino samples A0 every 10 ms and computes an 8-sample moving average: on every square-wave edge the step response (${FIR.N} steps, a ${FIR.rise} ms ramp) and its difference, the impulse response h[n] ≈ 1023/8, are printed to the serial monitor.`],
  ['Sine from a square wave: extracting the fundamental with an LC filter', `A ±5 V, 300 Hz square wave through a 100 mH / 1 µF filter (f₀ ≈ ${fe(SQF.f0, 0)} Hz) leaves the fundamental (≈ ${fe(SQF.a1, 1)} V peak); THD falls from ${fe(SQF.thdIn * 100, 0)} % to ≈ ${fe(SQF.thdOut * 100, 0)} %.`],
  ['Phase-lead network: measuring Bode magnitude and phase', `A 10 kΩ ∥ 100 nF and 1 kΩ network has a zero at f_z ≈ ${fe(LEAD.fz, 0)} Hz and a pole at f_p ≈ ${fe(LEAD.fp, 0)} Hz: ≈ ${fe(LEAD.phm, 0)}° of phase lead is measured at ${fe(LEAD.fm, 0)} Hz.`],
  ['Electrical analogue of a suspension: choosing damping with RLC', `Quarter-car model with L = 1 H (mass), C = 4.7 µF (spring) and a damper resistor: soft setting ζ ≈ ${fe(SUS.zs, 2)} with ${fe(SUS.Mp(SUS.zs) * 100, 0)} % overshoot, firm setting ζ ≈ ${fe(SUS.zh, 2)} with ${fe(SUS.Mp(SUS.zh) * 100, 0)} % overshoot.`],
  ['Anti-aliasing RC filter: a 93 Hz interferer folding to 7 Hz', `An Arduino sampling at 100 Hz sees a 93 Hz interferer as ${AAF.alias} Hz; an RC filter with f_c ≈ ${fe(AAF.fc, 0)} Hz attenuates it ≈ ${fe(1 / AAF.Hm(AAF.f), 0)} times before sampling (${fe(AAF.pp(AAF.f, 0), 0)} → ${fe(AAF.pp(AAF.f), 0)} counts).`],
  ['Capacitive liquid level sensor: capacitance of coaxial cylinders', `1 m long coaxial 10/12 mm electrodes measure ≈ ${fe(LVL.C0 * 1e12, 0)} pF empty and ≈ ${fe(LVL.C(1) * 1e9, 1)} nF full of ethanol; the capacitance is measured with a 1 kHz divider and converted to level.`],
  ['Ferrite rod coil: design by Ampère’s law and reactance measurement', `200 turns on a 10 mm, 50 mm long ferrite rod (μ_e = 100): L = μ₀μ_eN²A/l ≈ ${fe(COIL.L * 1000, 1)} mH, R_w ≈ ${fe(COIL.Rw, 1)} Ω. Verified by measuring |Z| ≈ ${fe(COIL.Z, 0)} Ω at 1 kHz.`],
  ['Measuring AC load current isolated with a current transformer (SCT-013-000)', `The ≈ ${fe(CT.Ip(), 2)} A current of a 12 V / 4 Ω load is turned into ≈ ${fe(CT.Vb(33) * 1000, 0)} mV across a 33 Ω burden by a 1:2000 current transformer; V_b is proportional to R_b.`],
  ['Hall-effect current sensing: electromagnet current with an ACS712', `An ACS712-05B (185 mV/A) measures the current of 12 V / 40 Ω electromagnets isolated; the Arduino zeroes the offset and prints 0.3 and 0.6 A with ≈ ${fe(HAL.lsb * 1000, 0)} mA resolution.`],
  ['Capacitive dropper: driving LEDs with the displacement current of an X2 capacitor', `From 230 V / 50 Hz a 220 nF X2 capacitor (X_C ≈ ${fe(CAPD.Xc / 1000, 1)} kΩ), a bridge and 470 µF feed three red LEDs with ≈ ${fe(CAPD.IdcTh * 1000, 0)} mA: I = 4fC(V_p − V_dc′).`],
  ['Impedance matching with a transformer: maximum power into an 8 Ω speaker', `From a 50 Ω source an 8 Ω speaker gets ≈ ${fe(IMP.Pdirect * 1000, 0)} mW directly and ≈ ${fe(IMP.P(0.5) * 1000, 0)} mW through a 2:1 transformer; the best ratio is n = √(8/50) ≈ ${fe(IMP.nopt, 2)}.`],
  ['Dynamic braking of a DC motor: back EMF and braking resistor', `In the equivalent circuit (C = J/K² = 1 F, R_B = 40 Ω) the motor runs at ${fe(BRK.rpm0, 0)} rpm; with a 3.3 Ω braking resistor the speed decays with τ ≈ ${fe(BRK.tauBrake, 1)} s, coasting with τ = ${fe(BRK.tauCoast, 0)} s.`],
  ['Rheostatic or voltage control? Comparing DC motor speed control', `From the same starting speed (≈ ${fe(SPD.rpm(SPD.A.light), 0)} rpm), tripling the load drops the speed ${fe(SPD.drop(SPD.A), 0)} % with a 4.7 Ω series resistor but only ${fe(SPD.drop(SPD.B), 0)} % with ${fe(SPD.VB, 1)} V voltage control.`],
  ['Motor current under PWM: freewheeling diode and current ripple', `12 V, 1 kHz PWM with a P-MOSFET and 1N5819 driving a 4 Ω + 22 mH motor: at D = 0.5 the average is ≈ ${fe(PWM.d50.avg, 2)} A with ≈ ${fe(PWM.d50.dI * 1000, 0)} mA ripple; ΔI varies with D(1 − D).`],
  ['Measuring the KV of a brushless motor under load (920KV, 4S)', `An Arduino gives the ESC ${KV.us.join(' / ')} µs throttle; a 2212 920KV motor with a 10″ prop spins at ${KV.pts.map((p) => fe(p.rpm, 0)).join(' / ')} rpm. KV = n/(V_m − I·R_m) comes out ≈ 920 at every step.`],
];
export const EN = {};
EN_TEXT.forEach(([en, enDesc], i) => {
  EN[NM[i]] = en;
  EN[UNI_META[NM[i]].desc] = enDesc;
});
