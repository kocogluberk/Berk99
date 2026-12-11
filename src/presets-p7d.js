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
  cf.label = 'C_f (100 µF)';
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

/** lvl 1–3 projeler (bu partide yok: hepsi üniversite föylü) */
export const META = {};
/** Üniversite grubundaki föylü projeler (projects.js'te uni() ile lvl 4 olur) */
export const UNI_META = {};
/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
export const EN = {};
