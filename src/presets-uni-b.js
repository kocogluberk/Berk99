// Üniversite standardında laboratuvar projeleri (B): güç elektroniği ve kontrol, sayısal ve gömülü sistemler.
// Her proje gerçek bir lab deneyi düzeyinde kurulur: E12/E24 değerli elemanlar, bağlı ölçüm aletleri ve bir lab föyü (META.report).
// "Simülasyon" sütunundaki değerler tests/presets-uni-b.test.js içinde ölçülerek doğrulanır.
import { table } from './presets-extra.js';

const GP = 'Üniversite: güç elektroniği ve kontrol';
const GD = 'Üniversite: sayısal ve gömülü sistemler';

/** Ondalık virgüllü sayı */
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace(/^-/, '−');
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

// ====================================================================== 1. Buck dönüştürücü
/** Tasarım: V_g = 12 V, f_s = 5 kHz, L = 4,7 mH (r_L = 0,3 Ω), C = 100 µF, R = 10 Ω */
export const BUCK = { Vg: 12, f: 5000, L: 4.7e-3, rL: 0.3, C: 100e-6, R: 10, rds: 0.0125, D: 0.5 };
/** Kayıplı buck: V_o = D·V_g − (1 − D)·V_F − I·(r_L + D·r_ds) */
export const buckVo = (D) => bisect((v) => v - (D * BUCK.Vg - (1 - D) * vfSch(v / BUCK.R) - (v / BUCK.R) * (BUCK.rL + D * BUCK.rds)), 0, BUCK.Vg);
export const buckDI = (D) => ((BUCK.Vg - D * BUCK.Vg) * D) / (BUCK.L * BUCK.f);
export const buckDV = (D) => buckDI(D) / (8 * BUCK.f * BUCK.C);
const BUCK_RCRIT = (2 * BUCK.L * BUCK.f) / (1 - BUCK.D);
const BUCK_F0 = 1 / (2 * Math.PI * Math.sqrt(BUCK.L * BUCK.C));

function buck() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: BUCK.Vg }, { x: -12, z: 0 }, 1);
  const g = add('ground', {}, { x: -12, z: 7 });
  const fg = add('funcgen', { waveform: 'square', freq: BUCK.f, amplitude: 5, offset: 5, duty: BUCK.D * 100 }, { x: -7, z: -8 });
  const q = add('nmos', { model: 'IRLZ44N' }, { x: -6, z: -2 });
  const d = add('schottky', {}, { x: -3, z: 4 }, 3);
  const ind = add('inductor', { inductance: BUCK.L * 1000, resistance: BUCK.rL }, { x: 2, z: -2 });
  const cap = add('electrolytic', { capacitance: BUCK.C * 1e6, ratedVoltage: 25 }, { x: 7, z: 2 }, 1);
  const r = add('resistor', { resistance: BUCK.R, ratedPower: 10, kind: 'wire' }, { x: 11, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 15, z: 2 });
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 5, vDiv2: 2 }, { x: 4, z: 6 });
  fg.label = 'PWM sürücü';
  q.label = 'Q1';
  d.label = 'D1';
  ind.label = 'L';
  cap.label = 'C_o';
  r.label = 'R_yük';
  vm.label = 'V_o';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', q, 'Drain', 'red');
  // yalıtılmış (yüzen) kapı sürücüsü: jeneratörün GND'si anahtarlama düğümüne (source) bağlı
  W(fg, 'GND', q, 'Source', 'blue');
  W(fg, 'Çıkış', q, 'Gate', 'yellow');
  W(q, 'Source', ind, 0, 'orange');
  W(d, 'Katot', q, 'Source', 'orange');
  W(d, 'Anot', g, 0, 'black');
  W(ind, 1, cap, '+', 'red');
  W(cap, '−', g, 0, 'black');
  W(r, 0, cap, '+', 'red');
  W(r, 1, g, 0, 'black');
  W(vm, 0, cap, '+', 'red');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', q, 'Source', 'yellow');
  W(sc, 'CH2', cap, '+', 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ====================================================================== 2. Boost dönüştürücü
/** Tasarım: V_g = 12 V, f_s = 5 kHz, L = 4,7 mH (r_L = 0,3 Ω), C = 100 µF, R = 100 Ω */
export const BOOST = { Vg: 12, f: 5000, L: 4.7e-3, rL: 0.3, C: 100e-6, R: 100, rds: 0.0125, D: 0.5 };
/** Kayıplı boost: (1 − D)·V_o = V_g − I_L·(r_L + D·r_ds) − (1 − D)·V_F, I_L = V_o/(R(1 − D)) */
export const boostVo = (D) =>
  bisect((v) => {
    const iL = v / (BOOST.R * (1 - D));
    return (1 - D) * v - (BOOST.Vg - iL * (BOOST.rL + D * BOOST.rds) - (1 - D) * vfSch(iL));
  }, 0, 200);
export const boostDV = (D) => (boostVo(D) / BOOST.R) * D / (BOOST.f * BOOST.C);
const BOOST_IL = BOOST.Vg / (1 - BOOST.D) ** 2 / BOOST.R;
const BOOST_DI = (BOOST.Vg * BOOST.D) / (BOOST.L * BOOST.f);
const BOOST_RCRIT = (2 * BOOST.L * BOOST.f) / (BOOST.D * (1 - BOOST.D) ** 2);

function boost() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: BOOST.Vg }, { x: -12, z: 0 }, 1);
  const g = add('ground', {}, { x: -12, z: 7 });
  const ind = add('inductor', { inductance: BOOST.L * 1000, resistance: BOOST.rL }, { x: -8, z: -3 });
  const q = add('nmos', { model: 'IRLZ44N' }, { x: -2, z: 3 });
  const fg = add('funcgen', { waveform: 'square', freq: BOOST.f, amplitude: 2.5, offset: 2.5, duty: BOOST.D * 100 }, { x: -8, z: 7 });
  const d = add('schottky', {}, { x: 3, z: -3 });
  const cap = add('electrolytic', { capacitance: BOOST.C * 1e6, ratedVoltage: 50 }, { x: 7, z: 2 }, 1);
  const r = add('resistor', { resistance: BOOST.R, ratedPower: 10, kind: 'wire' }, { x: 11, z: 2 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 15, z: 2 });
  const sc = add('scope', { timeDiv: 0.0005, vDiv1: 10, vDiv2: 10 }, { x: 6, z: -8 });
  fg.label = 'PWM (5 V mantık)';
  q.label = 'Q1';
  d.label = 'D1';
  ind.label = 'L';
  cap.label = 'C_o';
  r.label = 'R_yük';
  vm.label = 'V_o';
  W(ps, '−', g, 0, 'black');
  W(ps, '+', ind, 0, 'red');
  W(ind, 1, q, 'Drain', 'orange');
  W(q, 'Source', g, 0, 'black');
  W(fg, 'GND', g, 0, 'black');
  W(fg, 'Çıkış', q, 'Gate', 'yellow');
  W(q, 'Drain', d, 'Anot', 'orange');
  W(d, 'Katot', cap, '+', 'red');
  W(cap, '−', g, 0, 'black');
  W(r, 0, cap, '+', 'red');
  W(r, 1, g, 0, 'black');
  W(vm, 0, cap, '+', 'red');
  W(vm, 1, g, 0, 'black');
  W(sc, 'CH1', q, 'Drain', 'yellow');
  W(sc, 'CH2', cap, '+', 'green');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ====================================================================== 3. Köprü doğrultucu + filtre + LM7805
/** 12 V_rms, 50 Hz; C = 1000 µF; yük 7805 çıkışında 100 Ω ∥ (anahtarla) 100 Ω */
export const RECT = { Vrms: 12, f: 50, C: 1000e-6, R1: 100, R2: 100, Vreg: 5 };
RECT.Vm = RECT.Vrms * Math.SQRT2;
RECT.Ifull = RECT.Vreg / RECT.R1 + RECT.Vreg / RECT.R2;
RECT.Ilight = RECT.Vreg / RECT.R1;
/** ΔV ≈ I/(2fC) (7805’in kendi 5 mA’lik sükûnet akımı dahil) */
export const rectDV = (I) => (I + 0.005) / (2 * RECT.f * RECT.C);

function rectifier() {
  const { c, add, W } = table();
  const s = add('acsource', { vrms: RECT.Vrms, freq: RECT.f }, { x: -12, z: 0 }, 1);
  const b = add('bridge', {}, { x: -9, z: 0 });
  const cf = add('electrolytic', { capacitance: RECT.C * 1e6, ratedVoltage: 35 }, { x: -4, z: 2 }, 1);
  const reg = add('lm7805', {}, { x: 1, z: -2 });
  const co = add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, { x: 5, z: 3 }, 1);
  const r1 = add('resistor', { resistance: RECT.R1, ratedPower: 1 }, { x: 9, z: 3 }, 1);
  const sw = add('switch', { closed: true }, { x: 12, z: -3 });
  const r2 = add('resistor', { resistance: RECT.R2, ratedPower: 1 }, { x: 15, z: 3 }, 1);
  const vm = add('multimeter', { mode: 'vdc' }, { x: 2, z: 7 });
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 5, vDiv2: 2 }, { x: -6, z: 7 });
  cf.label = 'C_f';
  reg.label = 'U1 (7805)';
  co.label = 'C_o';
  r1.label = 'R_yük1';
  r2.label = 'R_yük2';
  sw.label = 'Tam yük';
  vm.label = 'V_o';
  W(s, 'L', b, 1, 'red');
  W(s, 'N', b, 2, 'blue');
  W(b, 0, cf, '+', 'red');
  W(cf, '−', b, 3, 'black');
  W(cf, '+', reg, 'GİRİŞ', 'red');
  W(reg, 'GND', cf, '−', 'black');
  W(reg, 'ÇIKIŞ', co, '+', 'orange');
  W(co, '−', cf, '−', 'black');
  W(co, '+', r1, 0, 'orange');
  W(r1, 1, cf, '−', 'black');
  W(co, '+', sw, 0, 'orange');
  W(sw, 1, r2, 0, 'orange');
  W(r2, 1, cf, '−', 'black');
  W(vm, 0, co, '+', 'orange');
  W(vm, 1, cf, '−', 'black');
  W(sc, 'CH1', cf, '+', 'yellow');
  W(sc, 'CH2', co, '+', 'green');
  W(sc, 'GND', cf, '−', 'black');
  return c;
}

// ====================================================================== 4. Arduino ile dijital PI denetimi
/** Tesis: D9 (PWM) → R = 10 kΩ → [C = 47 µF ∥ R_y = 10 kΩ] → A0. Örnekleme T = 20 ms. */
export const PIP = { R: 10000, Ry: 10000, C: 47e-6, T: 0.02, r1: 150, r2: 300, tStep: 3, Kp: 0.5, Ki: 5, Ki2: 15 };
PIP.tau = ((PIP.R * PIP.Ry) / (PIP.R + PIP.Ry)) * PIP.C;
PIP.K = (PIP.Ry / (PIP.R + PIP.Ry)) * (1023 / 255); // ADC birimi / PWM birimi
PIP.ymax = 255 * PIP.K;
PIP.a = Math.exp(-PIP.T / PIP.tau);
PIP.b = PIP.K * (1 - PIP.a);

/** Ayrık modelle (ZOH tesis + kodun aynısı) basamak yanıtı: aşım (%) ve %2 yerleşme süresi (s) */
export function piModel(Kp, Ki) {
  let y = PIP.r1;
  let I = PIP.r1 / PIP.K / Ki; // r1'de oturmuş başlangıç
  let peak = y;
  const ys = [];
  for (let k = 0; k < 400; k++) {
    const e = PIP.r2 - y;
    let u = Kp * e + Ki * (I + e * PIP.T);
    if (u > 255) u = 255;
    else if (u < 0) u = 0;
    else I += e * PIP.T;
    y = PIP.a * y + PIP.b * u;
    peak = Math.max(peak, y);
    ys.push(y);
  }
  const span = PIP.r2 - PIP.r1;
  let ts = 0;
  ys.forEach((v, k) => {
    if (Math.abs(v - PIP.r2) > 0.02 * span) ts = (k + 1) * PIP.T;
  });
  return { os: (100 * (peak - PIP.r2)) / span, ts };
}
const PI_M1 = piModel(PIP.Kp, PIP.Ki);
const PI_M2 = piModel(PIP.Kp, PIP.Ki2);
const PI_ZETA = (Kp, Ki) => (1 + PIP.K * Kp) / (2 * Math.sqrt(PIP.tau * PIP.K * Ki));
const PI_WN = (Ki) => Math.sqrt((PIP.K * Ki) / PIP.tau);

export const PI_CODE = `// Dijital PI denetimi — tesis: D9 (PWM) → 10k → [47 µF ∥ 10k] → A0
// Seri Çizici (Serial Plotter) r (ayar noktası), y (çıkış) ve u (denetim) eğrilerini çizer.
float Kp = ${PIP.Kp};
float Ki = ${PIP.Ki};
const int T_MS = 20;          // örnekleme periyodu (ms)
float integral = 0;           // ∫e dt
unsigned long sonraki = 0;

void setup() {
  Serial.begin(115200);
}

void loop() {
  if (millis() < sonraki) return;
  sonraki = sonraki + T_MS;
  int r = ${PIP.r1};
  if (millis() >= ${PIP.tStep * 1000}) r = ${PIP.r2};   // ${PIP.tStep}. saniyede ayar noktası basamağı
  int y = analogRead(A0);
  float e = r - y;
  float u = Kp * e + Ki * (integral + e * 0.02);
  if (u > 255) u = 255;                  // doyma: integrali dondur (anti-windup)
  else if (u < 0) u = 0;
  else integral = integral + e * 0.02;
  analogWrite(9, (int)u);
  Serial.print("r:");
  Serial.print(r);
  Serial.print(" y:");
  Serial.print(y);
  Serial.print(" u:");
  Serial.println((int)u);
}
`;

function piControl() {
  const { c, add, W } = table('uno', PI_CODE, { x: -8, z: 0 });
  const b = c.components[0];
  b.label = 'Denetleyici (Uno)';
  const r = add('resistor', { resistance: PIP.R }, { x: 4, z: -5 });
  const cap = add('electrolytic', { capacitance: PIP.C * 1e6, ratedVoltage: 16 }, { x: 8, z: 1 }, 1);
  const ry = add('resistor', { resistance: PIP.Ry }, { x: 12, z: 1 }, 1);
  const sc = add('scope', { timeDiv: 0.5, vDiv1: 1, vDiv2: 1 }, { x: 6, z: 7 });
  r.label = 'R';
  cap.label = 'C';
  ry.label = 'R_y';
  W(b, '9', r, 0, 'orange');
  W(r, 1, cap, '+', 'yellow');
  W(cap, '−', b, 'GND', 'black');
  W(ry, 0, cap, '+', 'yellow');
  W(ry, 1, b, 'GND', 'black');
  W(cap, '+', b, 'A0', 'green');
  W(sc, 'CH1', cap, '+', 'green');
  W(sc, 'GND', b, 'GND', 'black');
  return c;
}

// ====================================================================== 5. R-2R merdiven DAC
/** 6 bit, D2…D7 (PORTD bit 2…7), R = 10 kΩ, 2R = 20 kΩ (E24) */
export const DAC = { n: 6, R: 10000, R2: 20000, Vref: 5, Ts: 2 };
DAC.lsb = DAC.Vref / 2 ** DAC.n;
DAC.fs = DAC.lsb * (2 ** DAC.n - 1);
DAC.fSaw = 1000 / (DAC.Ts * 2 ** DAC.n);
DAC.fSin = 1000 / (DAC.Ts * 32);
/** Ölçü aletlerinin yükü: osiloskop 1 MΩ ∥ multimetre 10 MΩ; Thevenin kaynağı R ile bölücü oluşturur */
DAC.Rm = (1e6 * 1e7) / (1e6 + 1e7);
DAC.kLoad = DAC.Rm / (DAC.Rm + DAC.R);

export const DAC_CODE = `// 6 bit R-2R merdiven DAC: D2 (LSB) … D7 (MSB), R = 10k, 2R = 20k
// dalga = 0: testere (0 → 63, ${DAC.Ts} ms/basamak) · dalga = 1: sinüs (32 örnek/periyot)
int dalga = 0;
byte sinus[32];

void dacYaz(byte k) {
  for (int b = 0; b < 6; b++) digitalWrite(2 + b, (k >> b) & 1);
}

void setup() {
  for (int p = 2; p <= 7; p++) pinMode(p, OUTPUT);
  for (int i = 0; i < 32; i++) sinus[i] = (byte)round(31.5 + 31.5 * sin(2 * PI * i / 32.0));
}

void loop() {
  if (dalga == 0) {
    for (int k = 0; k < 64; k++) { dacYaz(k); delay(${DAC.Ts}); }
  } else {
    for (int i = 0; i < 32; i++) { dacYaz(sinus[i]); delay(${DAC.Ts}); }
  }
}
`;

function r2rDac() {
  const { c, add, W } = table('uno', DAC_CODE, { x: -11, z: 0 });
  const b = c.components[0];
  b.label = 'Uno';
  // 2R ayakları (z = −4), R zinciri (z = −9), sonlandırma 2R'si en solda
  const x0 = -2;
  const term = add('resistor', { resistance: DAC.R2, kind: 'metal', tolerance: 1 }, { x: x0 - 3, z: -8 }, 1);
  term.label = '2R (son.)';
  const legs = [];
  const chain = [];
  for (let i = 0; i < DAC.n; i++) {
    const leg = add('resistor', { resistance: DAC.R2, kind: 'metal', tolerance: 1 }, { x: x0 + 3 * i, z: -3 }, 1);
    leg.label = `2R b${i}`;
    legs.push(leg);
    W(b, String(2 + i), leg, 0, ['yellow', 'green', 'blue', 'purple', 'orange', 'red'][i]);
    if (i > 0) {
      const rr = add('resistor', { resistance: DAC.R, kind: 'metal', tolerance: 1 }, { x: x0 + 3 * i - 1.5, z: -9 });
      rr.label = `R${i}`;
      chain.push(rr);
      W(legs[i - 1], 1, rr, 0, 'white');
      W(rr, 1, leg, 1, 'white');
    }
  }
  W(term, 0, legs[0], 1, 'white');
  W(term, 1, b, 'GND', 'black');
  const out = legs[DAC.n - 1];
  const vm = add('multimeter', { mode: 'vdc' }, { x: 15, z: 5 });
  const sc = add('scope', { timeDiv: 0.02, vDiv1: 1, vDiv2: 1 }, { x: 6, z: 7 });
  vm.label = 'V_DAC';
  W(vm, 0, out, 1, 'white');
  W(vm, 1, b, 'GND', 'black');
  W(sc, 'CH1', out, 1, 'yellow');
  W(sc, 'CH2', b, '7', 'red');
  W(sc, 'GND', b, 'GND', 'black');
  return c;
}

// ====================================================================== 6. 3 bit senkron yukarı sayıcı
/** 555 kararsız saat: R_A = 10 kΩ, R_B = 68 kΩ, C = 4,7 µF → f ≈ 1,44/((R_A + 2R_B)C) */
export const CNT = { RA: 10000, RB: 68000, C: 4.7e-6 };
CNT.f = 1.44 / ((CNT.RA + 2 * CNT.RB) * CNT.C);
CNT.duty = (CNT.RA + CNT.RB) / (CNT.RA + 2 * CNT.RB);

function syncCounter() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 5 }, { x: -13, z: 0 }, 1);
  const g = add('ground', {}, { x: -13, z: 7 });
  W(ps, '−', g, 0, 'black');
  const vcc = (comp, pin) => W(comp, pin, ps, '+', 'red');
  const gnd = (comp, pin) => W(comp, pin, g, 0, 'black');
  // 555 saat
  const t = add('ne555', {}, { x: -10, z: -6 });
  const ra = add('resistor', { resistance: CNT.RA }, { x: -14, z: -9 }, 1);
  const rb = add('resistor', { resistance: CNT.RB }, { x: -11, z: -9 }, 1);
  const ct = add('electrolytic', { capacitance: CNT.C * 1e6, ratedVoltage: 16 }, { x: -7, z: -9 }, 1);
  const cc = add('capacitor', { capacitance: 0.01 }, { x: -7, z: -3 }, 1);
  t.label = 'U0 (555 saat)';
  vcc(t, 'VCC');
  vcc(t, 'RESET');
  gnd(t, 'GND');
  W(ps, '+', ra, 0, 'red');
  W(ra, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', rb, 0, 'yellow');
  W(rb, 1, t, 'THR', 'yellow');
  W(t, 'THR', t, 'TRIG', 'yellow');
  W(t, 'THR', ct, '+', 'yellow');
  gnd(ct, '−');
  W(t, 'CTRL', cc, 0, 'blue');
  gnd(cc, 1);
  // flip-flop'lar ve kapılar
  const u1 = add('hc74', {}, { x: -2, z: 0 });
  const u2 = add('hc74', {}, { x: -2, z: 8 });
  const u3 = add('hc86', {}, { x: 6, z: -6 });
  const u4 = add('hc08', {}, { x: 6, z: 3 });
  u1.label = 'U1 (Q₀, Q₁)';
  u2.label = 'U2 (Q₂)';
  u3.label = 'U3 (XOR)';
  u4.label = 'U4 (VE)';
  for (const u of [u1, u2, u3, u4]) {
    vcc(u, 'VCC');
    gnd(u, 'GND');
  }
  for (const u of [u1, u2]) for (const p of ['1CLR̅', '1PRE̅', '2CLR̅', '2PRE̅']) vcc(u, p);
  const CLK = [t, 'OUT'];
  W(...CLK, u1, '1CLK', 'yellow');
  W(...CLK, u1, '2CLK', 'yellow');
  W(...CLK, u2, '1CLK', 'yellow');
  // U2'nin ikinci flip-flop'u kullanılmıyor: girişleri sabit
  gnd(u2, '2D');
  gnd(u2, '2CLK');
  // D₀ = Q̅₀
  W(u1, '1Q̅', u1, '1D', 'green');
  // D₁ = Q₁ ⊕ Q₀
  W(u1, '2Q', u3, '1A', 'purple');
  W(u1, '1Q', u3, '1B', 'orange');
  W(u3, '1Y', u1, '2D', 'blue');
  // D₂ = Q₂ ⊕ (Q₁·Q₀)
  W(u1, '2Q', u4, '1A', 'purple');
  W(u1, '1Q', u4, '1B', 'orange');
  W(u4, '1Y', u3, '2B', 'blue');
  W(u2, '1Q', u3, '2A', 'red');
  W(u3, '2Y', u2, '1D', 'blue');
  for (const p of ['3A', '3B', '4A', '4B']) gnd(u3, p);
  for (const p of ['2A', '2B', '3A', '3B', '4A', '4B']) gnd(u4, p);
  // çıkış LED'leri
  const outs = [[u1, '1Q', 'Q₀ (LSB)', 'yellow'], [u1, '2Q', 'Q₁', 'green'], [u2, '1Q', 'Q₂ (MSB)', 'red']];
  outs.forEach(([u, pin, label, color], i) => {
    const r = add('resistor', { resistance: 330 }, { x: 12, z: -8 + 6 * i });
    const led = add('led', { color }, { x: 16, z: -6 + 6 * i }, 1);
    led.label = label;
    W(u, pin, r, 0, 'orange');
    W(r, 1, led, 'Anot', 'orange');
    W(led, 'Katot', g, 0, 'black');
  });
  const sc = add('scope', { timeDiv: 0.5, vDiv1: 5, vDiv2: 5 }, { x: 7, z: 7 });
  W(sc, 'CH1', ...CLK, 'yellow');
  W(sc, 'CH2', u2, '1Q', 'red');
  W(sc, 'GND', g, 0, 'black');
  return c;
}

// ====================================================================== dışa aktarım

export const UNI_B_PROJECTS = [
  { group: GP, name: 'Ayrık buck dönüştürücü (5 kHz)', build: buck },
  { group: GP, name: 'Ayrık boost dönüştürücü (5 kHz)', build: boost },
  { group: GP, name: 'Köprü doğrultucu, filtre ve 7805 regülasyonu', build: rectifier },
  { group: GP, name: 'Arduino ile dijital PI denetimi (RC tesis)', build: piControl },
  { group: GD, name: 'R-2R merdiven DAC ile dalga üreteci (6 bit)', build: r2rDac },
  { group: GD, name: '3 bit senkron yukarı sayıcı (74HC74)', build: syncCounter },
];

// ---------------------------------------------------------------------- föyler
// "Simülasyon" sütunu: tests/presets-uni-b.test.js içinde ölçülen değerlerin yuvarlanmışı.
export const SIM = {
  buck: { vo25: 2.63, vo50: 5.62, vo75: 8.62, dv50: 0.031 },
  boost: { vo25: 15.5, vo50: 23.3, dv50: 0.215 },
  rect: { vmax: 15.4, dvFull: 0.76, dvLight: 0.42, voFull: 4.99, voLight: 5.0 },
  pi: { os1: 9.3, ts1: 0.77, os2: 25.3, ess: 0, essP: 150 },
  dac: { lsb: 0.0773, fs: 4.87, levels: 64, f: 7.55 },
  cnt: { f: 2.1, seq: '0→1→2→3→4→5→6→7→0' },
};

const HEAD = ['Büyüklük', 'Değer', 'Nasıl seçildi'];
const BUCK_DESIGN = [
  ['Anahtarlama frekansı f_s', '5 kHz', 'Jeneratörün üst sınırına yakın; LC süzgecin rezonansından (≈ ' + fmt(BUCK_F0, 0) + ' Hz) ≥ 20 kat yukarıda'],
  ['Görev oranı D', fmt(BUCK.D, 2), `V_o = D·V_g = ${fmt(BUCK.D * BUCK.Vg, 1)} V hedefi`],
  ['L', '4,7 mH (r_L = 0,3 Ω)', `ΔI_L = V_g·D(1 − D)/(L·f_s) = ${fmt(buckDI(BUCK.D) * 1000, 0)} mA (I_o’nun ≈ %${fmt((100 * buckDI(BUCK.D)) / (buckVo(BUCK.D) / BUCK.R), 0)}’i)`],
  ['Kritik yük R_kr', `${fmt(BUCK_RCRIT, 0)} Ω`, 'R_kr = 2L·f_s/(1 − D); R = 10 Ω ≪ R_kr → sürekli iletim (CCM)'],
  ['C_o', '100 µF / 25 V', `ΔV_o = ΔI_L/(8 f_s C) = ${fmt(buckDV(BUCK.D) * 1000, 0)} mV (%${fmt((100 * buckDV(BUCK.D)) / buckVo(BUCK.D), 1)})`],
  ['R_yük', '10 Ω / 10 W', `I_o ≈ ${fmt(buckVo(BUCK.D) / BUCK.R, 2)} A, P_o ≈ ${fmt(buckVo(BUCK.D) ** 2 / BUCK.R, 1)} W`],
  ['Q1 / D1', 'IRLZ44N / 1N5819', 'Mantık seviyeli MOSFET (V_GS = 10 V yüzen sürücü), Schottky serbest geçiş diyotu'],
];

const BOOST_DESIGN = [
  ['Anahtarlama frekansı f_s', '5 kHz', 'Alt taraf anahtar: kapı jeneratörden doğrudan (0/5 V) sürülür'],
  ['Görev oranı D', fmt(BOOST.D, 2), `V_o = V_g/(1 − D) = ${fmt(BOOST.Vg / (1 - BOOST.D), 0)} V hedefi`],
  ['L', '4,7 mH (r_L = 0,3 Ω)', `I_L = V_o/(R(1 − D)) ≈ ${fmt(BOOST_IL, 2)} A, ΔI_L = V_g·D/(L·f_s) = ${fmt(BOOST_DI * 1000, 0)} mA`],
  ['Kritik yük R_kr', `${fmt(BOOST_RCRIT, 0)} Ω`, 'R_kr = 2L·f_s/(D(1 − D)²); R = 100 Ω < R_kr → CCM'],
  ['C_o', '100 µF / 50 V', `ΔV_o = I_o·D/(f_s C) = ${fmt(((BOOST.Vg / (1 - BOOST.D)) / BOOST.R) * BOOST.D / (BOOST.f * BOOST.C) * 1000, 0)} mV`],
  ['R_yük', '100 Ω / 10 W', `P_o ≈ ${fmt((BOOST.Vg / (1 - BOOST.D)) ** 2 / BOOST.R, 1)} W (ideal)`],
];

const RECT_DESIGN = [
  ['Tepe gerilim V_m', `${fmt(RECT.Vm, 1)} V`, '12 V_rms·√2'],
  ['C_f girişindeki tepe', `≈ ${fmt(RECT.Vm - 1.5, 1)} V`, 'V_m − 2V_D (köprüde iki diyot iletir)'],
  ['Tam yük akımı', `${fmt(RECT.Ifull * 1000, 0)} mA`, '5 V / (100 Ω ∥ 100 Ω)'],
  ['C_f', '1000 µF / 35 V', `ΔV ≈ I/(2fC) = ${fmt(rectDV(RECT.Ifull), 2)} V (tam yük), ${fmt(rectDV(RECT.Ilight), 2)} V (yarım yük)`],
  ['Regülasyon payı', `≥ 7 V`, `7805 düşme gerilimi ≈ 2 V; vadi ≈ ${fmt(RECT.Vm - 1.5 - rectDV(RECT.Ifull), 1)} V > 7 V`],
  ['7805 kaybı', `≈ ${fmt((RECT.Vm - 1.5 - rectDV(RECT.Ifull) / 2 - 5) * RECT.Ifull, 2)} W`, 'P = (V_giriş,ort − 5)·I; TO-220 soğutucusuz ≈ 1–1,5 W sınırında'],
];

const PI_DESIGN = [
  ['Tesis kazancı K', `${fmt(PIP.K, 2)} ADC/PWM`, 'R_y/(R + R_y) · 1023/255'],
  ['Zaman sabiti τ', `${fmt(PIP.tau * 1000, 0)} ms`, '(R ∥ R_y)·C = 5 kΩ · 47 µF'],
  ['Örnekleme T', '20 ms', 'T ≈ τ/12: ayrık denetim sürekli modele yakın'],
  ['Erişilebilir en büyük y', `${fmt(PIP.ymax, 0)}`, `255·K → ayar noktası ${PIP.r1} → ${PIP.r2}; sürekli durumda u = r/K ≈ ${fmt(PIP.r2 / PIP.K, 0)} (doymaya pay kalır)`],
  ['Kp, Ki', `${fmt(PIP.Kp, 1)}, ${fmt(PIP.Ki, 0)}`, `Sürekli model: ω_n = √(K·Ki/τ) = ${fmt(PI_WN(PIP.Ki), 1)} rad/s, ζ = (1 + K·Kp)/(2√(τ·K·Ki)) = ${fmt(PI_ZETA(PIP.Kp, PIP.Ki), 2)}`],
  ['İkinci ayar Ki', `${fmt(PIP.Ki2, 0)}`, `ζ = ${fmt(PI_ZETA(PIP.Kp, PIP.Ki2), 2)} → daha hızlı ama daha salınımlı`],
];

const DAC_DESIGN = [
  ['Bit sayısı n', '6', 'D2…D7 (PORTD bit 2…7)'],
  ['R / 2R', '10 kΩ / 20 kΩ (metal film ±%1)', 'Her düğümden sağa ve aşağıya bakan direnç 2R: akım her düğümde ikiye bölünür'],
  ['LSB', `${fmt(DAC.lsb * 1000, 1)} mV`, 'V_ref/2ⁿ = 5 V/64'],
  ['Tam ölçek', `${fmt(DAC.fs, 3)} V`, '(2ⁿ − 1)·LSB'],
  ['Çıkış direnci', '10 kΩ', `Thevenin direnci R; 1 MΩ prob ∥ 10 MΩ multimetre yükünde kazanç ${fmt(DAC.kLoad, 4)} (−%${fmt((1 - DAC.kLoad) * 100, 1)})`],
  ['Testere frekansı', `${fmt(DAC.fSaw, 2)} Hz (döngü ek süresi ihmal)`, `64 basamak × ${DAC.Ts} ms`],
  ['Sinüs frekansı', `${fmt(DAC.fSin, 2)} Hz`, `32 örnek × ${DAC.Ts} ms`],
];

const CNT_DESIGN = [
  ['Saat frekansı', `${fmt(CNT.f, 2)} Hz`, '555 kararsız: f = 1,44/((R_A + 2R_B)·C), R_A = 10 kΩ, R_B = 68 kΩ, C = 4,7 µF'],
  ['Saat görev oranı', `%${fmt(CNT.duty * 100, 0)}`, '(R_A + R_B)/(R_A + 2R_B)'],
  ['D₀', 'Q̅₀', 'Q₀ her kenarda döner (T = 1)'],
  ['D₁', 'Q₁ ⊕ Q₀', 'Q₁, Q₀ = 1 iken döner'],
  ['D₂', 'Q₂ ⊕ (Q₁·Q₀)', 'Q₂, Q₁Q₀ = 11 iken döner'],
  ['Q₂ frekansı', `${fmt(CNT.f / 8, 3)} Hz`, 'f_saat/8 (mod-8)'],
];

export const UNI_B_META = {
  'Ayrık buck dönüştürücü (5 kHz)': {
    lvl: 3,
    lesson: 'l19-buck',
    desc: `12 V girişli ayrık buck: IRLZ44N, 4,7 mH, 1N5819, 100 µF, 10 Ω yük, 5 kHz PWM. D = 0,5’te ideal 6 V yerine kayıplarla ≈ ${fmt(SIM.buck.vo50, 1)} V ve ≈ ${fmt(SIM.buck.dv50 * 1000, 0)} mV dalgalanma ölçülür.`,
    report: {
      aim: 'Ayrık elemanlarla kurulan buck dönüştürücüde çıkış geriliminin görev oranıyla değişimini ve çıkış dalgalanmasını ölçmek; ideal ve kayıplı modelle karşılaştırmak.',
      theory: [
        'Kararlı durumda bobin gerilimi bir periyotta ortalama sıfırdır (volt-saniye dengesi): (V_g − V_o)·D·T = V_o·(1 − D)·T → V_o = D·V_g.',
        'Kayıplı model: V_o = D·V_g − (1 − D)·V_F − I_o·(r_L + D·r_ds); Schottky diyotun V_F’si serbest geçiş aralığında çıkıştan düşülür.',
        'Bobin akımı dalgalanması: ΔI_L = (V_g − V_o)·D/(L·f_s) = V_g·D(1 − D)/(L·f_s); D = 0,5’te en büyüktür.',
        'Çıkış gerilimi dalgalanması (dalgalı akım yalnızca C’den geçer): ΔV_o = ΔI_L/(8·f_s·C).',
        'Sürekli iletim koşulu: ΔI_L/2 < I_o ⇔ R < R_kr = 2L·f_s/(1 − D).',
      ],
      design: [HEAD, ...BUCK_DESIGN],
      procedure: [
        '1. Güç kaynağını 12 V’a, PWM sürücüyü kare dalga, 5 kHz, 0–10 V (genlik 5 V, kayma 5 V), %50 görev oranına ayarla.',
        '2. Osiloskopta CH1 (anahtarlama düğümü, 5 V/bölme) ile CH2’yi (çıkış) 0,5 ms/bölmede gözle; CH1’de 12 V’luk kare dalga, CH2’de düz DC görülmeli.',
        '3. V_o multimetresinden çıkış gerilimini oku; I_o = V_o/R ve P_o’yu hesapla.',
        '4. Görev oranını %25 ve %75 yap; her birinde 0,5 s bekleyip V_o’yu kaydet ve V_o–D grafiğini çiz.',
        '5. D = %50’de CH2’nin V/bölmesini 0,1 V’a indir; tepe-tepe dalgalanmayı (ΔV_o) ölç.',
        '6. CH1’de anahtar kesimdeyken düğümün ≈ −0,4 V’a indiğini (Schottky iletimi) gözle.',
        '7. Ölçümleri ideal (D·V_g) ve kayıplı modelle karşılaştır; farkın kaynaklarını ayır.',
      ],
      expected: [
        ['V_o (D = 0,25)', `${fmt(0.25 * BUCK.Vg, 2)} V ideal / ${fmt(buckVo(0.25), 2)} V kayıplı`, `${fmt(SIM.buck.vo25, 2)} V`],
        ['V_o (D = 0,50)', `${fmt(0.5 * BUCK.Vg, 2)} V ideal / ${fmt(buckVo(0.5), 2)} V kayıplı`, `${fmt(SIM.buck.vo50, 2)} V`],
        ['V_o (D = 0,75)', `${fmt(0.75 * BUCK.Vg, 2)} V ideal / ${fmt(buckVo(0.75), 2)} V kayıplı`, `${fmt(SIM.buck.vo75, 2)} V`],
        ['ΔV_o tepe-tepe (D = 0,50)', `${fmt(buckDV(0.5) * 1000, 0)} mV`, `${fmt(SIM.buck.dv50 * 1000, 0)} mV`],
      ],
      questions: [
        'Ölçülen V_o neden D·V_g’den küçüktür? Kaybı diyot, bobin direnci ve MOSFET için ayrı ayrı tahmin et.',
        'Anahtarlama frekansı 50 kHz’e çıkarılsaydı aynı dalgalanma için L ve C ne kadar küçültülebilirdi?',
        'Yük 470 Ω’a çıkarılırsa dönüştürücü hangi iletim kipine geçer ve V_o–D bağıntısı nasıl değişir?',
        'Yüksek taraf MOSFET’in kapısını sürmek için neden yüzen (bootstrap ya da yalıtılmış) sürücü gerekir?',
        'Aynı 6 V’u bir doğrusal regülatörle elde etseydin verim ne olurdu? Buck’ın verimini ölçümlerinden tahmin et.',
      ],
    },
  },
  'Ayrık boost dönüştürücü (5 kHz)': {
    lvl: 3,
    lesson: 'l19-boost',
    desc: `12 V girişli ayrık boost: 4,7 mH, alt taraf IRLZ44N, 1N5819, 100 µF, 100 Ω yük. D = 0,5’te ideal V_g/(1 − D) = 24 V; kayıplarla ≈ ${fmt(SIM.boost.vo50, 1)} V ölçülür.`,
    report: {
      aim: 'Boost dönüştürücünün V_o = V_g/(1 − D) bağıntısını farklı görev oranlarında doğrulamak ve parazitik dirençlerin kazancı nasıl sınırladığını göstermek.',
      theory: [
        'Volt-saniye dengesi: V_g·D·T + (V_g − V_o)·(1 − D)·T = 0 → V_o = V_g/(1 − D).',
        'Güç korunumu: I_g = I_L = I_o/(1 − D); giriş akımı çıkış akımından büyüktür.',
        'Bobin direnci ile kazanç: M = V_o/V_g = (1/(1 − D)) · 1/(1 + r_L/((1 − D)²R)); D → 1’de M sıfıra döner.',
        'Çıkış dalgalanması: anahtar iletimdeyken yükü yalnızca C besler → ΔV_o = I_o·D/(f_s·C).',
        'CCM koşulu: R < R_kr = 2L·f_s/(D(1 − D)²).',
      ],
      design: [HEAD, ...BOOST_DESIGN],
      procedure: [
        '1. Kaynağı 12 V’a, PWM’i 5 kHz, 0–5 V kare dalga ve %50 görev oranına ayarla.',
        '2. Osiloskop CH1’de drain düğümünü gözle: anahtar kesimde iken V_o + V_F seviyesine çıkan kare dalga görülmeli.',
        '3. V_o multimetresini oku; ideal 24 V ile karşılaştır.',
        '4. Görev oranını %25’e indir; V_o’yu kaydet (ideal 16 V).',
        '5. D = %50’de CH2’yi 0,1 V/bölmeye alıp dalgalanmanın testere biçimini ve tepe-tepe değerini ölç.',
        '6. I_g ≈ V_o²/(R·V_g) ile giriş akımını hesapla; verimi tahmin et.',
      ],
      expected: [
        ['V_o (D = 0,25)', `${fmt(BOOST.Vg / 0.75, 1)} V ideal / ${fmt(boostVo(0.25), 1)} V kayıplı`, `${fmt(SIM.boost.vo25, 1)} V`],
        ['V_o (D = 0,50)', `${fmt(BOOST.Vg / 0.5, 1)} V ideal / ${fmt(boostVo(0.5), 1)} V kayıplı`, `${fmt(SIM.boost.vo50, 1)} V`],
        ['ΔV_o tepe-tepe (D = 0,50)', `${fmt(boostDV(0.5) * 1000, 0)} mV`, `${fmt(SIM.boost.dv50 * 1000, 0)} mV`],
      ],
      questions: [
        'D = %90’da ideal formül 120 V verir. Bu devrede neden bu değere ulaşılamaz? M(D) eğrisini r_L = 0,3 Ω için çiz.',
        'Yük devreden ayrılırsa (R → ∞) boost çıkışına ne olur? Pratikte nasıl korunur?',
        'Boost çıkış dalgalanmasının biçimi buck’takinden neden farklıdır (üçgen yerine testere)?',
        'Giriş akımının sürekli, çıkış akımının darbeli olmasının EMI ve kondansatör seçimi açısından sonuçları nelerdir?',
      ],
    },
  },
  'Köprü doğrultucu, filtre ve 7805 regülasyonu': {
    lvl: 3,
    lesson: 'l26-filtre',
    desc: `12 V_rms → köprü → 1000 µF → LM7805 → 50/100 mA yük. Tam yükte filtre dalgalanması ≈ ${fmt(SIM.rect.dvFull, 2)} V ölçülür (I/(2fC) üst sınırı ${fmt(rectDV(RECT.Ifull), 2)} V); regülatör çıkışı 5,0 V’ta sabit kalır.`,
    report: {
      aim: 'Tam dalga köprü doğrultucu ve kondansatör filtresinde dalgalanma gerilimini yük akımına bağlı ölçmek; doğrusal regülatörün dalgalanmayı bastırdığını ve yük regülasyonunu göstermek.',
      theory: [
        'Köprü doğrultucu her alternansta iki diyot iletir: kondansatör V_m − 2V_D tepe değerine dolar.',
        'Kondansatör iki tepe arasında (T/2 = 10 ms) yükü besler: ΔV ≈ I/(2·f·C). İletim süresi düşülürse gerçek değer biraz küçüktür.',
        'Regülatör ancak giriş vadisi V_o + V_düşme’nin (5 + 2 = 7 V) üstünde kaldıkça çıkışı sabit tutar.',
        'Yük regülasyonu = (V_o,yarım − V_o,tam)/V_o,tam · %100; regülatörün çıkış direnci r_o = ΔV_o/ΔI_o.',
        'Regülatör kaybı P = (V_giriş − V_o)·I_o ısıya dönüşür; verim ≈ V_o/V_giriş,ort.',
      ],
      design: [HEAD, ...RECT_DESIGN],
      procedure: [
        '1. AC kaynağı 12 V_rms, 50 Hz’e ayarla; “Tam yük” anahtarı kapalı (I_o = 100 mA).',
        '2. Osiloskop CH1’de (5 V/bölme, 5 ms/bölme) C_f gerilimini gözle: 100 Hz testere dişi dalgalanma görülmeli.',
        '3. CH1’in tepe değerini ve tepe-tepe dalgalanmasını ölç; I/(2fC) ile karşılaştır.',
        '4. CH2’de (2 V/bölme) regülatör çıkışını gözle; V_o multimetresini oku.',
        '5. “Tam yük” anahtarını aç (I_o = 50 mA); dalgalanmanın yaklaşık yarıya indiğini doğrula ve V_o’yu yeniden oku.',
        '6. İki V_o ölçümünden yük regülasyonunu ve çıkış direncini hesapla.',
        '7. Regülatörün harcadığı gücü tam yükte hesapla; soğutucu gerekip gerekmediğini tartış.',
      ],
      expected: [
        ['C_f tepe gerilimi', `≈ ${fmt(RECT.Vm - 1.5, 1)} V`, `${fmt(SIM.rect.vmax, 1)} V`],
        ['ΔV (tam yük, 100 mA)', `${fmt(rectDV(RECT.Ifull), 2)} V (üst sınır)`, `${fmt(SIM.rect.dvFull, 2)} V`],
        ['ΔV (yarım yük, 50 mA)', `${fmt(rectDV(RECT.Ilight), 2)} V (üst sınır)`, `${fmt(SIM.rect.dvLight, 2)} V`],
        ['V_o (tam yük / yarım yük)', '5,00 V / 5,00 V', `${fmt(SIM.rect.voFull, 2)} V / ${fmt(SIM.rect.voLight, 2)} V`],
      ],
      questions: [
        'Ölçülen dalgalanma neden I/(2fC) üst sınırından küçüktür? İletim süresini osiloskoptan tahmin edip düzeltilmiş değeri hesapla.',
        'Yük 500 mA’e çıkarılırsa C_f’nin vadisi 7 V’un altına iner mi? Çıkışta ne görülür?',
        'Köprü yerine orta uçlu trafo ve iki diyotlu tam dalga doğrultucu kullanılsaydı diyot kayıpları ve ters gerilim nasıl değişirdi?',
        'Aynı kaynağı zener diyot (5,1 V) ve seri dirençle regüle etseydin yük regülasyonu nasıl olurdu? Hesapla.',
        'Regülatör girişine ve çıkışına konan küçük kondansatörlerin görevi nedir?',
      ],
    },
  },
  'Arduino ile dijital PI denetimi (RC tesis)': {
    lvl: 3,
    lesson: 'l27-birinci',
    desc: `Arduino PWM → RC tesis (τ = ${fmt(PIP.tau * 1000, 0)} ms) → A0 geri beslemesi, T = 20 ms. Ayar noktası ${PIP.tStep}. saniyede ${PIP.r1} → ${PIP.r2}: Kp = ${fmt(PIP.Kp, 1)}, Ki = ${PIP.Ki} ile ≈ %${fmt(SIM.pi.os1, 0)} aşım ve sıfır kalıcı hata; Ki = ${PIP.Ki2}’te aşım ≈ %${fmt(SIM.pi.os2, 0)}.`,
    report: {
      aim: 'Birinci derece bir tesisi mikrodenetleyiciyle ayrık PI denetleyicisi üzerinden kapalı çevrimde sürmek; basamak yanıtında aşımı, yerleşme süresini ve kalıcı hatayı Kp/Ki’ye bağlı ölçmek.',
      theory: [
        `Tesis: G(s) = K/(τs + 1), K = ${fmt(PIP.K, 2)} ADC/PWM, τ = ${fmt(PIP.tau * 1000, 0)} ms. ZOH ile ayrıklaştırma: y[k+1] = a·y[k] + b·u[k], a = e^(−T/τ), b = K(1 − a).`,
        'Ayrık PI: u[k] = Kp·e[k] + Ki·T·Σe; integral terimi basamak girişte kalıcı hatayı sıfıra götürür (tip-1 sistem).',
        'Sürekli yaklaşım: kapalı çevrim paydası τs² + (1 + K·Kp)s + K·Ki → ω_n = √(K·Ki/τ), ζ = (1 + K·Kp)/(2√(τ·K·Ki)).',
        'PI’nın sıfırı (s = −Ki/Kp) aşımı aynı ζ’li saf ikinci derece sistemden biraz büyütür.',
        'Doyma (u = 0…255) sırasında integrali dondurmak (anti-windup) uzun basamaklardaki fazla aşımı önler.',
      ],
      design: [HEAD, ...PI_DESIGN],
      procedure: [
        '1. Kodu yükle, Seri Çizici’yi (115200 baud) aç: r, y ve u eğrileri görünür.',
        `2. İlk ${PIP.tStep} s’de y’nin ${PIP.r1}’e oturduğunu doğrula; osiloskop CH1’de (1 V/bölme, 0,5 s/bölme) karşılığı ≈ ${fmt((PIP.r1 * 5) / 1023, 2)} V.`,
        '3. 3. saniyedeki basamaktan sonra y’nin tepe değerini ve %2 bandına girme süresini Seri Çizici’den oku.',
        `4. Aşımı %OS = (y_tepe − ${PIP.r2})/(${PIP.r2} − ${PIP.r1})·100 ile hesapla; kalıcı hatayı (r − y) son değerlerden bul.`,
        `5. Kodda Ki’yi ${PIP.Ki2} yapıp kartı sıfırla; aynı ölçümleri tekrarla.`,
        `6. Ki = 0 (yalnız P) ile kalıcı hatanın e_ss = r/(1 + K·Kp) ≈ ${fmt(PIP.r2 / (1 + PIP.K * PIP.Kp), 0)} olduğunu doğrula.`,
        '7. Ölçümleri ayrık modelin öngörüsüyle karşılaştır.',
      ],
      expected: [
        [`Aşım (Kp = ${fmt(PIP.Kp, 1)}, Ki = ${PIP.Ki})`, `%${fmt(PI_M1.os, 0)} (ayrık model)`, `%${fmt(SIM.pi.os1, 0)}`],
        [`%2 yerleşme süresi (Ki = ${PIP.Ki})`, `${fmt(PI_M1.ts, 2)} s`, `${fmt(SIM.pi.ts1, 2)} s`],
        [`Aşım (Kp = ${fmt(PIP.Kp, 1)}, Ki = ${PIP.Ki2})`, `%${fmt(PI_M2.os, 0)} (ayrık model)`, `%${fmt(SIM.pi.os2, 0)}`],
        ['Kalıcı hata (PI, ADC birimi)', '0', `${SIM.pi.ess} (±1 LSB)`],
        ['Kalıcı hata (yalnız P, Ki = 0)', `${fmt(PIP.r2 / (1 + PIP.K * PIP.Kp), 0)}`, `${SIM.pi.essP}`],
      ],
      questions: [
        'Ki arttıkça neden aşım büyür? Kapalı çevrim kutuplarının s-düzlemindeki yer değişimini çiz.',
        'Yalnız P denetiminde Kp’yi artırarak kalıcı hatayı sıfıra indirebilir misin? Ayrık sistemde Kp’nin üst sınırı nedir?',
        'Örnekleme periyodu 100 ms’ye çıkarılsaydı yanıt nasıl değişirdi? τ/T oranının önemini tartış.',
        'Anti-windup satırı kaldırılırsa 0 → 500 gibi tesisin tavanına (≈ 512) çok yakın bir ayar noktasında ne olur? 512’nin üstünde?',
        'Türev terimi (D) bu tesise ne katar? ADC gürültüsü varken türevi nasıl süzersin?',
      ],
    },
  },
  'R-2R merdiven DAC ile dalga üreteci (6 bit)': {
    lvl: 3,
    lesson: 'l31-port',
    desc: `Arduino D2…D7 → 6 bit R-2R merdiven (10k/20k). LSB = 5/64 ≈ ${fmt(DAC.lsb * 1000, 0)} mV, tam ölçek ${fmt(DAC.fs, 2)} V; testere modunda 64 basamaklı ≈ ${fmt(DAC.fSaw, 1)} Hz dalga osiloskopta görülür.`,
    report: {
      aim: 'Dijital pinlerle sürülen R-2R merdiven DAC’ın çözünürlüğünü (LSB), tam ölçeğini ve doğrusallığını ölçmek; tablo tabanlı sinüs ve testere dalgası üretmek.',
      theory: [
        'R-2R merdiveninde her düğümden bakılan direnç 2R’dir: her bit akımı bir öncekinin yarısıdır.',
        'Çıkış: V_o = V_ref · Σ b_i·2^i / 2ⁿ = V_ref·k/2ⁿ (k = 0…2ⁿ − 1); LSB = V_ref/2ⁿ.',
        'Thevenin çıkış direnci koddan bağımsız olarak R’dir; yük direnci R’ye yaklaşırsa kazanç hatası oluşur.',
        'Örneklenmiş sinüs: f_o = f_s/N (N = periyot başına örnek); basamaklar f_s ve katlarında görüntü bileşenleri üretir, ardından alçak geçiren süzgeç (yeniden yapılandırma) gerekir.',
        'Kuantalama gürültüsü: SNR ≈ 6,02·n + 1,76 dB (6 bit için ≈ 37,9 dB).',
      ],
      design: [HEAD, ...DAC_DESIGN],
      procedure: [
        '1. Kodu yükle (dalga = 0, testere). Osiloskop CH1’i 1 V/bölme, 20 ms/bölmeye ayarla.',
        '2. CH1’de 0 V’tan ≈ 4,9 V’a çıkan 64 basamaklı testere dalgasını gözle; periyodu ölç.',
        '3. CH2’deki MSB (D7) sinyaliyle testere arasındaki ilişkiyi açıkla (MSB, çıkışın üst yarısında 1).',
        '4. Basamak yüksekliğini (LSB) ve tam ölçeği ölç; kuramsal değerle karşılaştır.',
        '5. dalga = 1 yapıp sinüs moduna geç; tepe-tepe genliği ve frekansı ölç.',
        '6. Çıkışa 10 kΩ yük bağlarsan tam ölçeğin ne kadar düşeceğini hesapla ve dene.',
      ],
      expected: [
        ['LSB basamağı', `${fmt(DAC.lsb * 1000, 1)} mV yüksüz / ${fmt(DAC.lsb * DAC.kLoad * 1000, 1)} mV ölçü yüküyle`, `${fmt(SIM.dac.lsb * 1000, 1)} mV`],
        ['Tam ölçek (k = 63)', `${fmt(DAC.fs, 2)} V yüksüz / ${fmt(DAC.fs * DAC.kLoad, 2)} V ölçü yüküyle`, `${fmt(SIM.dac.fs, 2)} V`],
        ['Ayrık seviye sayısı', '64', `${SIM.dac.levels}`],
        ['Testere frekansı', `${fmt(DAC.fSaw, 2)} Hz (döngü ek süresi ihmal)`, `${fmt(SIM.dac.f, 1)} Hz`],
      ],
      questions: [
        '2R dirençlerinden biri %5 toleranslı olsaydı en çok hangi bitin hatası doğrusalsızlığa (DNL) yol açardı? Neden?',
        'MSB’nin 0 → 1 geçişinde (k = 31 → 32) bütün bitler değişir. Pinler aynı anda değişmezse çıkışta ne görülür (glitch)?',
        'Bu DAC ile 1 kHz’lik sinüs üretmek için gereken örnekleme hızı ve döngü süresi nedir? digitalWrite yerine doğrudan port yazmanın (PORTD = …) önemi nedir?',
        'Çıkış direnci 10 kΩ olan bu DAC’ı 1 kΩ’luk bir yüke bağlamak için nasıl bir tampon tasarlarsın?',
        'R-2R yerine ağırlıklı dirençli (R, 2R, 4R, …) DAC kullanmanın sakıncası nedir?',
      ],
    },
  },
  '3 bit senkron yukarı sayıcı (74HC74)': {
    lvl: 3,
    lesson: 'l28-senkron',
    desc: `İki 74HC74, bir 74HC86 ve bir 74HC08 ile senkron mod-8 sayıcı: D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀, D₂ = Q₂ ⊕ Q₁Q₀. 555 saati ≈ ${fmt(CNT.f, 1)} Hz; LED’ler 0 → 7 sayar.`,
    report: {
      aim: 'Durum tablosundan uyarma denklemlerini türeterek D flip-flop’larla 3 bitlik senkron yukarı sayıcı tasarlamak, kurmak ve durum dizisini doğrulamak.',
      theory: [
        'Senkron sayıcıda tüm flip-flop’lar aynı saat kenarında güncellenir; ara (ripple) durumlar oluşmaz.',
        'D flip-flop için uyarma denklemi sonraki durumun kendisidir: D_i = Q_i⁺.',
        'İkili yukarı sayma: Q_i, kendinden düşük bütün bitler 1 iken döner → Q_i⁺ = Q_i ⊕ (Q_{i−1}·…·Q₀).',
        'Bu nedenle D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀, D₂ = Q₂ ⊕ (Q₁·Q₀).',
        'En büyük saat frekansı: f_max = 1/(t_pd,FF + t_pd,VE + t_pd,XOR + t_kurulum).',
      ],
      design: [HEAD, ...CNT_DESIGN],
      procedure: [
        '1. 5 V kaynağı aç; 555 saatinin frekansını osiloskop CH1’den (0,5 s/bölme, 5 V/bölme) ölç.',
        '2. LED’leri (Q₂ Q₁ Q₀) her saat kenarında kaydet; durum dizisini tabloya yaz.',
        '3. Dizinin 000 → 001 → … → 111 → 000 olduğunu ve her kenarda tek bir artış olduğunu doğrula.',
        '4. CH2’de Q₂’yi gözle; frekansının f_saat/8, görev oranının %50 olduğunu ölç.',
        '5. U4’ün çıkışını (Q₁·Q₀) sökerek D₂ = Q₂ ⊕ Q₀ yaparsan dizinin nasıl bozulduğunu gözle ve açıkla.',
        '6. Q₀ ve Q₁’in de f_saat/2 ve f_saat/4 olduğunu doğrula.',
      ],
      expected: [
        ['Durum dizisi', '0 → 1 → … → 7 → 0', SIM.cnt.seq],
        ['Saat frekansı', `${fmt(CNT.f, 2)} Hz`, `${fmt(SIM.cnt.f, 1)} Hz`],
        ['Q₂ frekansı', `${fmt(CNT.f / 8, 3)} Hz`, `${fmt(SIM.cnt.f / 8, 2)} Hz`],
      ],
      questions: [
        'Aynı sayıcıyı JK flip-flop’larla tasarlasaydın uyarma denklemleri ne olurdu? Hangisi daha az kapı ister?',
        'Bir “yukarı/aşağı” giriş biti (U) ekleyerek D₁ ve D₂ denklemlerini yeniden türet.',
        'Sayıcıyı mod-6’ya (0 → 5) indirmek için hangi durumları farketmez alırsın? Kullanılmayan durumlar kendiliğinden döngüye döner mi?',
        '74HC serisi için tipik gecikmelerle (t_pd ≈ 15 ns, t_su ≈ 5 ns) devrenin en yüksek saat frekansını hesapla.',
        'Asenkron (ripple) sayıcıya göre bu tasarımın avantajı ve maliyeti nedir?',
      ],
    },
  },
};
