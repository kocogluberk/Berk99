// Seviye 20 — Robotik
// Motor ve tork, enkoderle ölçülü sürüş, PID çizgi takibi, robot kol kinematiği, denge robotu, sumo stratejisi,
// çizgi labirenti (kavşakta karar verme).
// Uygulamalar Robot dünyasında (Araçlar → 🤖 Robot dünyası) yapılır; adımlar dünyanın son durumunu okur.
import { robotCircuit, ROBOT_CODE, ROBOT_PROJECTS } from '../presets-robot.js';
import { MOTORS, BODY, G, motorCurve } from '../robot/physics.js';
import { BAL } from '../robot/balance.js';
import { SUMO } from '../robot/sumo.js';
import { serialHas, noError, hasCode, sketch, sym, ARROW_DEF, plot } from './kit.js';

/** Robot dünyası açıksa son durum (ders adımları okur). */
const robotStats = () => {
  const w = globalThis.__robotWorld;
  return w ? { ...w.stats, track: w.track?.id, robot: w.robot } : null;
};
const onTrack = (id) => robotStats()?.track === id;
const project = (name) => ROBOT_PROJECTS.find((p) => p.name.startsWith(name)).build();
/** Hazır projeyi kur, kodunu değiştir */
function withProjectCode(name, code) {
  const c = project(name);
  const b = c.components.find((k) => k.type === 'uno' || k.type === 'nano');
  b.props.code = code;
  return c;
}

// ------------------------------------------------------------------ 20.1 motor ve tork

const DRIVE = `// Motor ve tork: iki tekerleği aynı PWM ile sür
// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;
int HIZ = 255;                       // PWM 0–255

void motorlar(int sol, int sag) {    // -255 .. 255 (+ ileri)
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
  Serial.begin(9600);
}

void loop() {
  motorlar(HIZ, HIZ);
}
`;
const SOFT = DRIVE.replace(
  /void loop\(\) \{[\s\S]*$/,
  `void loop() {
  // yumuşak kalkış: PWM'i 1 saniyede 0 → HIZ
  static int pwm = 0;
  if (pwm < HIZ) {
    pwm += 5;
    if (pwm > HIZ) pwm = HIZ;
    Serial.print("pwm:");
    Serial.println(pwm);
    delay(20);
  }
  motorlar(pwm, pwm);
}
`,
);

const ttCurve = plot({
  series: [
    { fn: (w) => 1.0 * (1 - w / 200), label: 'tork (kg·cm)', color: '#38bdf8' },
    { fn: (w) => (w * 1.0 * (1 - w / 200)) / 50, label: 'güç (bağıl)', color: '#f59e0b' },
  ],
  x0: 0,
  x1: 200,
  y0: 0,
  y1: 1.1,
  xlabel: 'çıkış devri (dev/dk)',
  ylabel: 'tork',
  marks: [{ x: 100, y: 0.5, label: 'en yüksek güç' }],
});

// ------------------------------------------------------------------ 20.3 PID çizgi
const PID_STUB = ROBOT_CODE.pidLine.replace('float Kp = 0.07, Ki = 0.0, Kd = 0.9;', 'float Kp = 0.0, Ki = 0.0, Kd = 0.0;   // TODO: ayarla');

// ------------------------------------------------------------------ 20.5 denge
const BAL_STUB = ROBOT_CODE.balance.replace(/float Kp = [^;]+;/, 'float Kp = 0;').replace(/float Kd = [^;]+;/, 'float Kd = 0;');

// ------------------------------------------------------------------ konu anlatımı: ortak sabitler
// Sayılar robot dünyasının fizik modelinden (src/robot/physics.js, balance.js, sumo.js) ve ders kodlarından türetilir.
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');
const toDeg = (r) => (r * 180) / Math.PI;
const toRad = (d) => (d * Math.PI) / 180;
const TT = MOTORS.ttmotor;
const VBAT = 7.4; // 2S Li-ion
const V_NOM = 6;
const L298_RSW = 1.6; // simülatördeki L298N: anahtar başına Ω (src/parts/v9.js)
const R_LOOP = TT.R + 2 * L298_RSW; // sargı + iki anahtar
const KE_OUT = TT.Ke * TT.gear; // tekerlek milinde geri EMF sabiti (V·s/rad)
const KT_OUT = TT.gear * TT.eta * TT.Ke; // tekerlek milinde tork sabiti (N·m/A)
const WHEEL_R = BODY.wheelR * 100; // cm
const WHEEL_D = 2 * WHEEL_R;
const CIRC = Math.PI * WHEEL_D; // cm
const SLOTS = 20;
const STEP_R = CIRC / SLOTS; // RISING: darbe başına cm
const STEP_C = CIRC / (2 * SLOTS); // CHANGE: kenar başına cm
const TRACK = BODY.track * 100; // tekerlek açıklığı (cm)
const CURVE6 = motorCurve(TT, V_NOM);
const RPM6 = (CURVE6.noLoad * 60) / (2 * Math.PI);
const I_STALL6 = V_NOM / TT.R;
const V_FREE = ((RPM6 * CIRC) / 60); // cm/s, 6 V boşta
// düz zeminde sabit hızda motor başına akım: iç sürtünme + yuvarlanma direnci
const I_CRUISE = TT.tauF / (TT.eta * TT.Ke) + (BODY.Crr * BODY.mass * G * BODY.wheelR) / 2 / KT_OUT;
const I_IDLE = (0.036 / 12) * VBAT; // L298N boşta akımı (modeldeki 36 mA @ 12 V)
// kalkış için gereken en küçük PWM (durgun sürtünmeyi yenmek)
const PWM_START = (255 * TT.gear * TT.tauF * TT.staticK) / ((KT_OUT * VBAT) / R_LOOP);
/** Düz zeminde kararlı hız (cm/s): PWM açıkken akım akar, kapalıyken motor serbest döner. */
const speedAt = (pwm, iLoad = I_CRUISE) => (pwm <= PWM_START ? 0 : Math.max(0, ((VBAT - (iLoad * R_LOOP * 255) / pwm) / KE_OUT) * WHEEL_R));
const pwmFor = (v, iLoad = I_CRUISE) => (255 * iLoad * R_LOOP) / (VBAT - (v / WHEEL_R) * KE_OUT);

// --- 20.1
const M1_RPM = 120; // örnek çalışma noktası (tekerlekte)
const M1_W = (M1_RPM * 2 * Math.PI) / 60;
const M1_E = KE_OUT * M1_W;
const M1_I = (V_NOM - M1_E) / TT.R;
const M1_TAU = KT_OUT * M1_I;
const M1_F = M1_TAU / BODY.wheelR;
const M1_IFULL = I_CRUISE; // tam PWM, düz zemin
const M1_VDROP = M1_IFULL * 2 * L298_RSW;
const M1_VMOT = VBAT - M1_VDROP;
const M1_IBAT = 2 * I_CRUISE + I_IDLE;
const M1_CAP = 2000; // mAh (örnek 18650 çifti)
const M1_HOURS = M1_CAP / 1000 / M1_IBAT;
const M1_PWM = 150;
const M1_DUTY = M1_PWM / 255;

// --- 20.2
const E2_DIST = 50;
const E2_PULSES = E2_DIST / STEP_R;
const E2_ROUND = Math.floor(E2_PULSES + 0.5);
const E2_REAL = E2_ROUND * STEP_R;
const E2_ARC90 = (Math.PI * TRACK) / 4;
const E2_P90 = E2_ARC90 / STEP_R;
const E2_KP = 25;
const E2_BASE = 170;
const E2_L = 52;
const E2_R = 50;
const E2_FARK = (E2_L - E2_R) * E2_KP;
const E2_ANG1 = toDeg(STEP_R / (TRACK / 2)); // yerinde dönüşte bir darbenin açısı

// --- 20.3
const linePos = (v) => v.reduce((s, x, i) => s + x * (i - 2) * 1000, 0) / v.reduce((s, x) => s + x, 0);
const P3_V1 = [0, 300, 600, 0, 0];
const P3_POS1 = linePos(P3_V1);
const P3_RAW = [100, 100, 500, 900, 120];
const P3_V2 = P3_RAW.map((x) => Math.max(0, x - 100));
const P3_POS2 = linePos(P3_V2);
const P3_KP = 0.07;
const P3_KD = 0.9;
const P3_BASE = 150;
const P3_E = 300;
const P3_PREV = 260;
const P3_U = Math.trunc(P3_KP * P3_E + P3_KD * (P3_E - P3_PREV));

// --- 20.4
const A4 = { H0: 7.5, L1: 10.5, L2: 10, L3: 5.5 };
const A4_T1 = 60;
const A4_T2 = -60;
const A4_R = A4.L1 * Math.cos(toRad(A4_T1)) + A4.L2 * Math.cos(toRad(A4_T1 + A4_T2));
const A4_H = A4.H0 + A4.L1 * Math.sin(toRad(A4_T1)) + A4.L2 * Math.sin(toRad(A4_T1 + A4_T2));
const A4_TR = 15; // hedef bilek (r, h − H0)
const A4_TH = 5;
const A4_D2 = A4_TR * A4_TR + A4_TH * A4_TH;
const A4_COS = (A4_D2 - A4.L1 ** 2 - A4.L2 ** 2) / (2 * A4.L1 * A4.L2);
const A4_Q = Math.acos(A4_COS);
const A4_A1 = Math.atan2(A4_TH, A4_TR) + Math.atan2(A4.L2 * Math.sin(A4_Q), A4.L1 + A4.L2 * Math.cos(A4_Q));
const A4_CHK = A4.L1 * Math.cos(A4_A1) + A4.L2 * Math.cos(A4_A1 - A4_Q);
const A4_X = 20; // erişim örneği (kıskaç ucu)
const A4_Z = 6;
const A4_Y = 2.1;
const A4_RR = Math.hypot(A4_X, A4_Z);
const A4_TY = A4_Y + A4.L3 - A4.H0;
const A4_DD = Math.hypot(A4_RR, A4_TY);
const A4_CC = (A4_DD ** 2 - A4.L1 ** 2 - A4.L2 ** 2) / (2 * A4.L1 * A4.L2);

// --- 20.5
const B5_TAU = Math.sqrt((BAL.Jb + BAL.M * BAL.l ** 2) / (BAL.M * G * BAL.l)); // tekerlek sabitken devrilme zaman sabiti
const B5_T2 = B5_TAU * Math.LN2;
const B5_TH0 = 3;
const B5_T = 0.3;
const B5_TH = B5_TH0 * Math.cosh(B5_T / B5_TAU);
const B5_KP = 150;
const B5_KD = 6;
const B5_ANG = 1;
const B5_RATE = 10;
const B5_OUT = B5_KP * B5_ANG + B5_KD * B5_RATE;
const B5_A = 0.98;
const B5_PREV = 4;
const B5_GYRO = -20;
const B5_DT = 0.005;
const B5_ACC = 3.5;
const B5_NEW = B5_A * (B5_PREV + B5_GYRO * B5_DT) + (1 - B5_A) * B5_ACC;
const B5_FTAU = (B5_A * B5_DT) / (1 - B5_A);

// --- 20.6
const S6_N = BODY.mass * G * BODY.driveShare;
const S6_FMAX = BODY.mu * S6_N;
const S6_ISTALL = VBAT / R_LOOP;
const S6_TAU = KT_OUT * S6_ISTALL - TT.gear * TT.tauF;
const S6_FMOT = (2 * S6_TAU) / BODY.wheelR;
const S6_M2 = 0.5;
const S6_F2 = BODY.mu * S6_M2 * G * BODY.driveShare;
const S6_V = 60; // cm/s
const S6_SONAR = 70; // cm (ders kodundaki saldırı eşiği)
const S6_TSOUND = (2 * S6_SONAR) / 34300; // s
const S6_LOOP = 0.01;
const S6_ADV = S6_V * (S6_LOOP + S6_TSOUND);

// --- 20.7
const L7_D = 9;
const L7_T = 0.26; // koddaki ileri gitme süresi (s)
const L7_V = L7_D / L7_T;
const L7_V2 = 25;
const L7_T2 = L7_D / L7_V2;
const L7_ADC = [120, 870, 910, 880, 140];
const L7_TH = 500;
const L7_BITS = L7_ADC.map((v) => (v > L7_TH ? 1 : 0));
const L7_ANG = { L: 270, S: 0, R: 90, B: 180 };
const L7_SEQ = ['L', 'B', 'S'];
const L7_SUM = L7_SEQ.reduce((s, k) => s + L7_ANG[k], 0) % 360;
const L7_RES = Object.keys(L7_ANG).find((k) => L7_ANG[k] === L7_SUM);

// --- 20.8
const O8_V = 45;
const O8_TH = 18;
const O8_DT = 0.04;
const O8_TECHO = (2 * O8_TH) / 34300;
const O8_PULSE = O8_TH * 58; // µs (kodda /58)
const O8_BOX = 20; // örnek kutu genişliği (cm)
const O8_ROBOT = 18;
const O8_PAY = 8;
const O8_SIDE = O8_BOX / 2 + O8_ROBOT / 2 + O8_PAY;
const O8_YANA_MS = 750;
const O8_YANA = (O8_YANA_MS / 1000) * O8_V;
const O8_T90 = 0.26;
const O8_W = 90 / O8_T90; // °/s
const O8_VLOW = 0.8; // düşük pilde hızın oranı (örnek)

// --- 20.9
const C9_W = 60;
const C9_OFF = 6;
const C9_MID = C9_W / 2 - C9_OFF;
const C9_R = 20;
const C9_L = 28;
const C9_KP = 2.5;
const C9_KD = 150;
const C9_E = C9_R - C9_L;
const C9_PREV = -6;
const C9_DTMS = 20;
const C9_DER = (C9_E - C9_PREV) / C9_DTMS;
const C9_U = C9_KP * C9_E + C9_KD * C9_DER;
const C9_UC = Math.max(-80, Math.min(80, C9_U));
const C9_SPEED = 200;
const C9_UBIG = 5 * -22; // KP = 5, e = −22

// --- 20.10
const K10_TARGET = 30;
const K10_KP = 5;
const K10_KI = 3;
const K10_KD = 2;
const K10_NEED = 100; // örnek: lidere eşlik için gereken PWM
const K10_ESS = K10_NEED / K10_KP;
const K10_INT = K10_NEED / K10_KI;
const K10_E0 = 10;
const K10_TFILL = K10_INT / K10_E0;
const K10_DT = 0.04;
const K10_GAP1 = 40;
const K10_GAP0 = 42;
const K10_ERR = K10_GAP1 - K10_TARGET;
const K10_DER = (K10_GAP1 - K10_GAP0) / K10_DT;
const K10_PD = K10_KP * K10_ERR + K10_KD * K10_DER;
const K10_V = 30;
const K10_HEAD = 0.5;
const K10_GAPT = 15 + K10_HEAD * K10_V;

// --- 20.11
const D11_NL = 24;
const D11_NR = 18;
const D11_DL = D11_NL * STEP_C;
const D11_DR = D11_NR * STEP_C;
const D11_D = (D11_DL + D11_DR) / 2;
const D11_DTH = (D11_DL - D11_DR) / TRACK;
const D11_X = D11_D * Math.cos(D11_DTH / 2);
const D11_Y = D11_D * Math.sin(D11_DTH / 2);
const D11_HX = 60;
const D11_HY = 40;
const D11_ANG = toDeg(Math.atan2(D11_HY, D11_HX));
const D11_DIST = Math.hypot(D11_HX, D11_HY);
const D11_STEPANG = toDeg(STEP_C / TRACK);
const D11_DRIFT = (len, errDeg) => len * Math.sin(toRad(errDeg));

// --- 20.12
const P12_HALF = 15;
const P12_TAN = Math.tan(toRad(P12_HALF));
const P12_D = 30;
const P12_CUT = P12_D * P12_TAN;
const P12_GAP = 60;
const P12_MEAS = P12_GAP - 2 * P12_CUT;
const P12_X0 = 82;
const P12_X1 = 116;
const P12_LEN = P12_X1 - P12_X0;
const P12_MIDX = (P12_X0 + P12_X1) / 2;
const P12_NEED = 25;
const P12_B_REAL = 13;
const P12_B_EFF = 14;
const P12_ARC = (b) => (Math.PI * b) / 4;
const P12_EDGES = (b) => P12_ARC(b) / STEP_C;

// --- 20.13
const J13_W = 120;
const J13_T = 0.6;
const J13_ANG = J13_W * J13_T;
const J13_BIAS = 0.3;
const J13_T2 = 90;
const J13_DRIFT = J13_BIAS * J13_T2;
const J13_OVER = 10; // kaygan zeminde dönüş başına fazla açı (ders gözlemi)
const J13_SIDE = 100;
const J13_SLIP = J13_SIDE * Math.sin(toRad(J13_OVER));
const J13_KP = 8;
const J13_ERR = 3;

// --- 20.14
const ldrOhm = (lux) => Math.max(100, Math.min(1e6, 10000 * Math.pow(lux / 10, -0.8))); // simülatördeki LDR eğrisi
const adcOf = (lux, r = 1000) => Math.floor(((5 * r) / (ldrOhm(lux) + r) / 5) * 1023);
const I14_LUX = 100;
const I14_R = ldrOhm(I14_LUX);
const I14_V = (5 * 1000) / (I14_R + 1000);
const I14_ADC = Math.floor((I14_V / 5) * 1023);
const I14_L = 380;
const I14_Rr = 520;
const I14_K = 0.6;
const I14_BASE = 130;
const I14_D = Math.trunc((I14_Rr - I14_L) * I14_K);
const I14_E1 = 800; // 50 cm'deki örnek aydınlık (lx)
const I14_D1 = 50;
const I14_D2 = 150;
const I14_E2 = I14_E1 * (I14_D1 / I14_D2) ** 2;
const I14_ADC10K = adcOf(1000, 10000);
const I14_ADC10K2 = adcOf(500, 10000);

// --- 20.15
const V15_W = 18;
const V15_V = 25;
const V15_T = 90;
const V15_AREA = (V15_W / 100) * ((V15_V * V15_T) / 100);
const V15_ROOM = 5;
const V15_COV = 1 - Math.exp(-V15_AREA / V15_ROOM);
const V15_TARGET = 0.9;
const V15_TRAIL = -Math.log(1 - V15_TARGET) * V15_ROOM;
const V15_TIME = V15_TRAIL / ((V15_W / 100) * (V15_V / 100));
const V15_OUT = 230;
const V15_IN = 115;
const V15_RADIUS = (TRACK / 2) * ((speedAt(V15_OUT) + speedAt(V15_IN)) / (speedAt(V15_OUT) - speedAt(V15_IN)));

// --- 20.16
const H16_N = 5;
const H16_DT = 0.1;
const H16_V = (H16_N * STEP_C) / H16_DT;
const H16_RES = STEP_C / H16_DT;
const H16_RISE = 10; // rampa: 60 cm'de 10 cm yükselir
const H16_RUN = 60;
const H16_ANGLE = Math.atan2(H16_RISE, H16_RUN);
const H16_FG = BODY.mass * G * Math.sin(H16_ANGLE);
const H16_IEXTRA = (H16_FG * BODY.wheelR) / 2 / KT_OUT;
const H16_INEED = I_CRUISE + H16_IEXTRA;
const H16_PWM = 95;
const H16_IMAX = ((H16_PWM / 255) * VBAT) / R_LOOP;
const H16_TARGET = 30;
const H16_PWMFLAT = pwmFor(H16_TARGET);
const H16_PWMHILL = pwmFor(H16_TARGET, H16_INEED);
const H16_KP = 6;
const H16_KI = 15;
const H16_INT = (H16_PWMHILL - H16_PWM) / H16_KI;
const H16_PSS = (H16_PWMHILL - H16_PWM) / H16_KP;
const H16_VOLD = 28;
const H16_VNEW = 0.5 * H16_VOLD + 0.5 * H16_V;

// ------------------------------------------------------------------ konu anlatımı: şekil yardımcıları
const T = sym.text;
const TL = (x, y, s) => sym.text(x, y, s, 'sk-t', 'start');
const ln = (pts, dash = false) => `<path class="sk-s"${dash ? ' stroke-dasharray="4 3"' : ''} d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}"/>`;
const circ = (x, y, r, dash = false) => `<circle class="sk-s"${dash ? ' stroke-dasharray="4 3"' : ''} cx="${x}" cy="${y}" r="${r}"/>`;
const arc = (x1, y1, r, x2, y2, sweep = 1, cls = 'sk-s') => `<path class="${cls}" d="M${x1} ${y1} A${r} ${r} 0 0 ${sweep} ${x2} ${y2}"/>`;

/** Kapalı çevrim blok şeması: hedef → Σ → denetleyici → sistem → çıkış, ölçüm geri döner. */
function loopFig(ref, ctrl, plant, sensor, out, u = 'u') {
  return sketch(
    `${ARROW_DEF}${TL(6, 38, ref)}${sym.arrow(6, 50, 58, 50)}${circ(70, 50, 11)}${T(70, 54, 'Σ')}${T(84, 43, '+')}${T(58, 76, '−')}${sym.arrow(81, 50, 112, 50, 'e')}${sym.box(158, 50, 92, 36, ctrl)}${sym.arrow(204, 50, 236, 50, u)}${sym.box(283, 50, 94, 36, plant)}${sym.arrow(330, 50, 374, 50)}${T(352, 38, out)}${sym.dot(345, 50)}${ln([[345, 50], [345, 118], [272, 118]])}${sym.box(214, 118, 116, 32, sensor)}${ln([[156, 118], [70, 118]])}${sym.arrow(70, 118, 70, 62)}`,
    380,
    145,
  );
}

/** PWM zaman diyagramı: her satır bir görev oranı. */
function pwmFig(rows) {
  const x0 = 120;
  const P = 60;
  let s = '';
  rows.forEach(([pwm, label], i) => {
    const y = 42 + i * 44;
    const d = pwm / 255;
    let p = `M${x0} ${y}`;
    for (let k = 0; k < 4; k++) {
      const a = x0 + k * P;
      p += d > 0 ? ` V${y - 24} H${(a + d * P).toFixed(1)}${d < 1 ? ` V${y} H${a + P}` : ` H${a + P}`}` : ` H${a + P}`;
    }
    s += `<path class="sk-w" d="${p}"/>${TL(6, y - 14, `PWM ${pwm}`)}${TL(6, y, label)}`;
  });
  s += ln([[x0, 20], [x0, 42 + (rows.length - 1) * 44 + 6]], true) + ln([[x0 + P, 20], [x0 + P, 42 + (rows.length - 1) * 44 + 6]], true) + T(x0 + P / 2, 14, 'bir periyot');
  return sketch(s, 380, 42 + (rows.length - 1) * 44 + 16);
}

/** Enkoder D0 kare dalgası: yükselen kenarlar oklu, tüm kenarlar noktalı. */
function encFig() {
  const x0 = 30;
  const P = 64;
  const y = 78;
  const yh = 44;
  let p = `M${x0} ${y}`;
  let marks = '';
  for (let k = 0; k < 5; k++) {
    const a = x0 + k * P + 16;
    p += ` H${a} V${yh} H${a + P / 2} V${y}`;
    marks += sym.arrow(a, 112, a, 84) + sym.dot(a, (y + yh) / 2) + sym.dot(a + P / 2, (y + yh) / 2);
  }
  p += ` H${x0 + 5 * P + 10}`;
  return sketch(`${ARROW_DEF}<path class="sk-w" d="${p}"/>${marks}${TL(8, 30, 'D0')}${TL(226, 30, 'HIGH: delik, LOW: dolu')}${TL(30, 128, 'ok: RISING (turda 20)')}${TL(30, 144, 'nokta: CHANGE, her kenar (turda 40)')}`, 380, 152);
}

/** Durum makinesi: yatay kutular, aralarında etiketli oklar ve alttan dönüş. */
function fsmFig(states, forward, back) {
  const n = states.length;
  const w = 78;
  const gap = (380 - 16 - n * w) / (n - 1);
  const cx = (i) => 8 + w / 2 + i * (w + gap);
  let s = ARROW_DEF;
  states.forEach((st, i) => {
    s += sym.box(cx(i), 52, w, 34, st);
    if (i < n - 1) s += sym.arrow(cx(i) + w / 2, 52, cx(i + 1) - w / 2, 52) + sym.text((cx(i) + cx(i + 1)) / 2, 24, forward[i] || '', 'sk-al');
  });
  s += ln([[cx(n - 1), 69], [cx(n - 1), 104], [cx(0), 104]]) + sym.arrow(cx(0), 104, cx(0), 70) + T(190, 120, back);
  return sketch(s, 380, 130);
}
const O8_ANGLOW = 90 * O8_VLOW;
const O8_PASS = 60;
const O8_OFF = O8_PASS * Math.sin(toRad(90 - O8_ANGLOW));
const D11_TURNS = 3;
const D11_ACC = D11_TURNS * D11_STEPANG;
const P12_HALF2 = 7.5;
const P12_CUT2 = P12_D * Math.tan(toRad(P12_HALF2));
const P12_GAP2 = 50;
const P12_TURN13 = (90 * P12_B_REAL) / P12_B_EFF;

export const L20 = [
  // ------------------------------------------------------------------ 20.1
  {
    id: 'l20-motor',
    level: 20,
    title: '20.1 Motor, tork ve robotun hızı',
    tagline: 'Gerilim → akım → tork → tekerlek kuvveti',
    duration: '30 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor (1:48)', '7,4 V pil'],
    goals: ['DC motorun tork–hız doğrusunu okumak', 'Dişli oranının torku ve hızı nasıl değiştirdiğini hesaplamak', 'PWM ile hızı ayarlayıp yumuşak kalkış yazmak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Elektrikli scooter yokuşta yavaşlar, matkap sert duvarda zorlanır ve ısınır, oyuncak araba halıda kalkamaz. Hepsinin arkasında aynı iki denklem var. Robotun neden kalkmadığını, neden yavaşladığını ya da pilin neden çabuk bittiğini bu derste hesapla söyleyebileceksin.' },
      { h: 'DC motorun iki denklemi' },
      { p: 'Fırçalı DC motorda tork akımla orantılıdır: **τ = Kt · I**. Motor dönerken bir de dinamo gibi çalışır ve beslemeye karşı bir gerilim üretir: **geri EMF**, **E = Ke · ω**. Sargının direnci R ise besleme gerilimi ikiye bölünür: V = I·R + E. Buradan akım **I = (V − Ke·ω) / R** olur. Motor kilitliyken (ω = 0) akım en yüksektir (**kilitlenme akımı**), boşta dönerken geri EMF neredeyse besleme gerilimine ulaşır ve akım küçülür.' },
      { fig: ttCurve, caption: 'TT motorun tork–hız doğrusu (mavi) ve mekanik güç (turuncu). Yük arttıkça çalışma noktası sola kayar.' },
      { p: 'Grafikteki doğru **tork–hız eğrisi**dir: kilitlenme torkundan boşta devre kadar doğrusal azalır, çünkü hız arttıkça geri EMF büyür ve akım düşer. Mekanik güç P = τ·ω, tam ortada (boşta devrin yarısında) en yüksektir. Robot yüklendikçe (yokuş, itişme) motor bu doğru üzerinde sola kayar: yavaşlar, akım artar.' },
      { box: 'note', text: 'Benzetme: geri EMF, bisiklette hızlandıkça pedalın “boşa dönmesi” gibidir; hızlandıkça itecek fark kalmaz. Benzetmenin bozulduğu yer: bisiklette bacak kuvvetin sabit kalabilir, motorda ise hız arttıkça akım, yani tork kendiliğinden düşer.' },
      { h: 'Dişli kutusu' },
      { p: `TT motorun içinde **1:48** dişli vardır: motor milinin ~9600 dev/dk’sı tekerlekte ~${fmt(RPM6, 0)} dev/dk’ya iner, tork da (kayıplar hariç) **48 kat** artar. Dişli enerji üretmez: hızdan verir, tork alır. Tekerlekte yere uygulanan kuvvet **F = τ / r**’dir; küçük tekerlek daha çok itiş, büyük tekerlek daha çok hız verir.` },
      { table: { head: ['Büyüklük', 'TT motor (6 V)', 'Not'], rows: [['Boşta devir', `~${fmt(RPM6, 0)} dev/dk`, 'tekerlekte'], ['Kilitlenme torku', '~1 kg·cm ≈ 0,1 N·m', 'tekerlekte'], ['Kilitlenme akımı', `~${fmt(I_STALL6, 1)} A`, 'L298N’de 2 A sınırı'], ['Tekerlek', `Ø ${fmt(WHEEL_D, 1)} cm`, `r = ${fmt(WHEEL_R, 1)} cm`]] } },
      { h: 'H köprüsü, PWM ve L298N' },
      { p: 'Motoru iki yöne döndürmek için akımın yönünü çevirmek gerekir. **H köprüsü** dört anahtarla bunu yapar: çapraz iki anahtar kapanınca akım bir yönde, öteki çapraz kapanınca ters yönde akar. L298N’de iki H köprüsü vardır; IN1/IN2 yönü seçer, ENA köprüyü açıp kapatır.' },
      { fig: sketch(`${ARROW_DEF}${ln([[110, 22], [270, 22]])}${T(190, 15, `+${fmt(VBAT, 1)} V`)}${ln([[110, 150], [270, 150]])}${T(190, 164, 'GND')}${sym.box(110, 52, 40, 24, 'S1')}${sym.box(270, 52, 40, 24, 'S3')}${sym.box(110, 120, 40, 24, 'S2')}${sym.box(270, 120, 40, 24, 'S4')}${ln([[110, 22], [110, 40]])}${ln([[110, 64], [110, 108]])}${ln([[110, 132], [110, 150]])}${ln([[270, 22], [270, 40]])}${ln([[270, 64], [270, 108]])}${ln([[270, 132], [270, 150]])}${sym.wire([[110, 86], [178, 86]])}${sym.wire([[202, 86], [270, 86]])}${sym.meter(190, 86, 'M')}${sym.dot(110, 86)}${sym.dot(270, 86)}${sym.arrow(125, 76, 165, 76, 'I')}${TL(20, 56, 'IN1 = 1')}${TL(300, 124, 'IN2 = 0')}${T(70, 90, 'OUT1')}${T(312, 90, 'OUT2')}`, 380, 172), caption: 'H köprüsü: IN1 = 1, IN2 = 0 iken S1 ve S4 iletir, akım soldan sağa akar. Girişleri çevirince S3 ve S2 iletir, motor ters döner.' },
      { table: { head: ['IN1', 'IN2', 'ENA', 'Motor'], rows: [['1', '0', 'PWM', 'ileri, hız PWM ile'], ['0', '1', 'PWM', 'geri'], ['0', '0', '1', 'fren: iki uç da GND’de, motor kısa devre'], ['herhangi', 'herhangi', '0', 'serbest: çıkışlar açık, motor boşta yavaşlar']] } },
      { p: `ENA’ya verilen **PWM** köprüyü saniyede yüzlerce kez açıp kapatır. **Görev oranı** D = PWM / 255, açık kalma süresinin periyoda oranıdır. Gerçek L298N’nin bipolar transistörleri ~**1,5–2 V** düşürür: ${fmt(VBAT, 1)} V pilden motora ~5,5 V kalır. Çok düşük PWM’de motor **ölü bölge**de kalır: sürtünmeyi yenecek tork oluşmaz, motor vınlar ama dönmez.` },
      { fig: pwmFig([[64, '%25'], [M1_PWM, `%${fmt(M1_DUTY * 100, 0)}`], [230, '%90']]), caption: 'ENA’daki PWM: periyot aynı, açık kalma süresi değişir. Motorun ataleti bu darbeleri ortalar.' },
      { fig: plot({ series: [{ fn: (p) => speedAt(p), label: 'hız (cm/s)', color: '#22c55e' }], x0: 0, x1: 255, y0: 0, y1: 80, xlabel: 'PWM (0–255)', ylabel: 'hız (cm/s)', vlines: [{ x: PWM_START, label: 'ölü bölge sonu' }], ticksX: [0, 50, 100, 150, 200, 255] }), caption: `Bu dersin robotunda düz zeminde hız (simülatör modelinden hesap). PWM ≈ ${fmt(Math.ceil(PWM_START), 0)}’in altında robot kalkmaz; üstünde hız PWM ile doğrusal artmaz.` },
      { box: 'tip', text: 'Ani tam gaz, tekerleği kaydırır ve gerçek pilde gerilimi anlık çökertir (Arduino resetlenebilir). **Yumuşak kalkış**, yani PWM’i birkaç yüz milisaniyede artırmak, iki sorunu da çözer.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: boşta hız', q: `TT motor 6 V’ta tekerlekte ${fmt(RPM6, 0)} dev/dk veriyor. Tekerlek çapı ${fmt(WHEEL_D, 1)} cm ise robot yüksüzken en çok kaç cm/s gider?`, given: [`n = ${fmt(RPM6, 0)} dev/dk`, `d = ${fmt(WHEEL_D, 1)} cm`], steps: [`Tekerlek çevresi: π · d = π · ${fmt(WHEEL_D, 1)} ≈ ${fmt(CIRC)} cm. Her turda robot bu kadar ilerler.`, `Saniyedeki tur: ${fmt(RPM6, 0)} / 60 ≈ ${fmt(RPM6 / 60)} tur/s.`, `Hız: ${fmt(RPM6 / 60)} · ${fmt(CIRC)} ≈ ${fmt(V_FREE, 0)} cm/s.`], result: `Yaklaşık ${fmt(V_FREE, 0)} cm/s. Gerçekte sürtünme yüzünden biraz altında kalır.`, verify: [V_FREE, 69.1, 0.01] } },
      { example: { title: 'Örnek 2: akım, tork ve itiş', q: `Robot rampada yavaşladı: tekerlek ${M1_RPM} dev/dk dönüyor, motor uçlarında 6 V var. Motor kaç amper çeker, tekerlekte kaç N itiş üretir? (Simülatörün TT modeli: R = ${fmt(TT.R, 1)} Ω, tekerlek milinde Ke = ${fmt(KE_OUT, 3)} V·s/rad, Kt = ${fmt(KT_OUT, 3)} N·m/A.)`, given: ['V = 6 V', `n = ${M1_RPM} dev/dk`, `r = ${fmt(WHEEL_R, 1)} cm`], steps: [`Açısal hız: ω = ${M1_RPM} · 2π / 60 ≈ ${fmt(M1_W)} rad/s.`, `Geri EMF: E = ${fmt(KE_OUT, 3)} · ${fmt(M1_W)} ≈ ${fmt(M1_E)} V.`, `Akım: I = (6 − ${fmt(M1_E)}) / ${fmt(TT.R, 1)} ≈ ${fmt(M1_I)} A.`, `Tork: τ = ${fmt(KT_OUT, 3)} · ${fmt(M1_I)} ≈ ${fmt(M1_TAU, 3)} N·m. İtiş: F = τ / r = ${fmt(M1_TAU, 3)} / ${fmt(BODY.wheelR, 3)} ≈ ${fmt(M1_F, 1)} N.`], result: `Motor ≈ ${fmt(M1_I)} A çeker ve tekerlekte ≈ ${fmt(M1_F, 1)} N üretir (iç sürtünme düşülmeden). Yük akımı artırır.`, verify: [M1_I, 0.392, 0.01] } },
      { example: { title: 'Örnek 3: sürücüdeki kayıp ve pil süresi', q: `Simülatörde L298N’nin her anahtarı ${fmt(L298_RSW, 1)} Ω’luk bir direnç gibidir ve akım iki anahtardan geçer. Robot tam PWM’de düz giderken her motor ≈ ${fmt(M1_IFULL)} A çekiyor. Motor uçlarında kaç volt kalır? ${M1_CAP} mAh’lik pil bu sürüşte kaç saat dayanır?`, given: [`V_pil = ${fmt(VBAT, 1)} V`, `I = ${fmt(M1_IFULL)} A (motor başına)`, `sürücünün boşta akımı ≈ ${fmt(I_IDLE * 1000, 0)} mA`], steps: [`Sürücüdeki düşüm: I · 2 · ${fmt(L298_RSW, 1)} = ${fmt(M1_IFULL)} · ${fmt(2 * L298_RSW, 1)} ≈ ${fmt(M1_VDROP)} V.`, `Motor gerilimi: ${fmt(VBAT, 1)} − ${fmt(M1_VDROP)} ≈ ${fmt(M1_VMOT)} V.`, `Pilden çekilen toplam akım: 2 · ${fmt(M1_IFULL)} + ${fmt(I_IDLE, 3)} ≈ ${fmt(M1_IBAT)} A.`, `Süre: ${fmt(M1_CAP / 1000, 1)} Ah / ${fmt(M1_IBAT)} A ≈ ${fmt(M1_HOURS, 1)} saat.`], result: `Motorda ≈ ${fmt(M1_VMOT, 1)} V kalır; pil yaklaşık ${fmt(M1_HOURS, 1)} saat dayanır. Gerçek L298N’de düşüm ~2 V olduğundan motor daha az gerilim görür.`, verify: [M1_VMOT, 6.77, 0.01] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: '“PWM yarıya inerse hız da yarıya iner” sanmak. ENA kapalıyken motor serbest döner ve hızını büyük ölçüde korur; sürtünme için gereken akım ise aynıdır. Yukarıdaki eğriye bak: PWM 128’de hız tam hızın yarısından fazladır, ölü bölgenin altında ise sıfırdır.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: [`Simülatör PWM’i dalga olarak çizmez: açık ve kapalı fazı ayrı çözer, süreyle ağırlıklı ortalamasını alır. Motor geriliminde okuduğun değer bu ortalamadır.`, `L298N’nin kaybı sabit 2 V değil, anahtar başına ${fmt(L298_RSW, 1)} Ω olarak modellenir; küçük akımda kayıp küçüktür.`, 'Bu devredeki pilin iç direnci 0’dır: kalkıştaki gerilim çökmesi ve Arduino’nun resetlenmesi **modellenmez**. Her kablo 1 mΩ sayılır.', 'Motor sargısının endüktansı, fırça gürültüsü ve ısınmayla direnç artışı modellenmez. Geri EMF, iç sürtünme, ölü bölge ve tekerlek kayması modellenir.'] },
      { recap: ['Tork akımla orantılıdır: τ = Kt · I. Akımı gerilim ile geri EMF’nin farkı belirler: I = (V − Ke·ω) / R.', 'Tork–hız eğrisi bir doğrudur; yük artınca hız düşer, akım artar. En yüksek güç boşta devrin yarısındadır.', 'Dişli devri oranı kadar böler, torku (verim kadar kayıpla) oranı kadar çarpar. İtiş F = τ / r.', 'H köprüsü yönü, ENA’daki PWM görev oranı hızı ayarlar; IN1 = IN2 fren, ENA = 0 serbest bırakmadır.', `Ölü bölge: bu robotta PWM ≈ ${fmt(Math.ceil(PWM_START), 0)}’in altında tork durgun sürtünmeyi yenemez.`, 'Yumuşak kalkış tekerlek kaymasını ve akım darbesini azaltır.'] },
      { check: [{ q: 'Motor kilitliyken neden en yüksek akımı çeker?', a: 'ω = 0 olduğu için geri EMF sıfırdır; I = V / R olur. Akımı sınırlayan tek şey sargı direncidir. Bu yüzden sıkışmış motor ısınır.' }, { q: 'Aynı motora 1:48 yerine 1:120 dişli takarsan hız ve itiş nasıl değişir?', a: 'Tekerlek devri 2,5 kat düşer, tork yaklaşık 2,5 kat artar. Robot yavaşlar ama daha dik yokuş çıkar ya da daha ağır yük iter.' }, { q: 'IN1 = 1, IN2 = 1 ve ENA = 1 iken motor ne yapar?', a: 'İki ucu da aynı gerilime bağlanır, üzerinde gerilim kalmaz. Dönüyorsa geri EMF sargıda kısa devre akımı akıtır ve motor hızla frenlenir.' }, { q: `PWM 60 verince robot kıpırdamıyor ama motor akım çekiyor. Neden?`, a: `Görev oranı %${fmt((60 / 255) * 100, 0)}: ortalama akımın ürettiği tork durgun sürtünmenin altında kalır (ölü bölge). Akım ısıya gider, iş yapılmaz.` }, { q: 'Yokuşta pil düzdekine göre daha mı çabuk biter?', a: 'Evet. Hız düşünce geri EMF azalır, akım artar.' }] },
    ],
    setup: () => robotCircuit('line', DRIVE),
    setupText: 'Robot devresi hazır: L298N (ENA 5, IN1 7, IN2 8, IN3 9, IN4 10, ENB 6). Kod iki motoru **HIZ** değişkeniyle aynı PWM’de sürüyor.',
    world: { robot: 'free' },
    steps: [
      { text: '**🤖 Robot dünyasını aç**, **Serbest alan** pistini seç ve simülasyonu başlat. Robot en az **50 cm** gitsin; HUD’da hızı izle.', check: () => onTrack('free') && (robotStats()?.distance ?? 0) > 50, why: 'Tam PWM’de motorlar tork–hız doğrusunun sağ ucuna, boşta devre yakın bir noktaya oturur.' },
      { kind: 'calc', text: 'Tekerlekte tork **0,1 N·m**, tekerlek yarıçapı **3,3 cm**. Tek tekerleğin yere uyguladığı en büyük itiş kuvveti kaç N?', unit: 'N', answer: 3.03, tol: 0.04, why: 'F = τ / r = 0,1 / 0,033 ≈ 3 N. İki tekerlek ~6 N: 500 g’lık robotu ~12 m/s² ivmelendirebilir (sürtünme izin verirse).' },
      { kind: 'predict', text: 'Robotu bir **rampaya** sürersen motor akımı ne olur?', options: ['Azalır', 'Artar, robot yavaşlar', 'Değişmez', 'Sıfır olur'], answer: 1, why: 'Yerçekimi bileşeni yük torku ekler: motor tork–hız doğrusunda sola kayar → ω düşer, geri EMF azalır, I = (V − Ke·ω)/R artar.' },
      { kind: 'calc', text: 'Motor milinde 9600 dev/dk, dişli oranı **1:48**. Tekerlek kaç dev/dk döner?', unit: 'dev/dk', answer: 200, tol: 0.02, why: '9600 / 48 = 200 dev/dk. Tork da yaklaşık 48 kat (dişli verimi ~%70 ile ~34 kat) artar.' },
      { text: '**Kod görevi:** PWM’i 0’dan **HIZ**’a yaklaşık 1 saniyede çıkaran **yumuşak kalkış** yaz (döngüde adım adım artır). Seri porta `pwm:` değerini yazdır.', code: true, solution: SOFT, check: (x) => noError(x) && hasCode(x, /pwm\s*\+=|pwm\s*\+\+|pwm\s*=\s*pwm\s*\+/) && serialHas(x, 'pwm:'), why: 'Rampalı kalkış tekerlek kaymasını ve pilden çekilen ani akım darbesini önler.' },
    ],
    quiz: [
      { q: 'DC motorun torku neyle doğru orantılıdır?', options: ['Gerilimle', 'Akımla', 'Devirle', 'PWM frekansıyla'], answer: 1, explain: 'τ = Kt · I. Gerilim ve devir akımı belirler, tork akımdan doğar.' },
      { q: 'Motor boşta dönerken akım neden küçüktür?', options: ['Direnç artar', 'Geri EMF besleme gerilimine yaklaşır', 'Dişli kutusu akımı keser', 'PWM sıfırdır'], answer: 1, explain: 'I = (V − Ke·ω)/R: ω büyüdükçe pay küçülür.' },
      { q: 'Daha büyük tekerlek takarsan ne olur?', options: ['Hız ve itiş artar', 'Hız artar, itiş azalır', 'İkisi de azalır', 'Hiçbir şey'], answer: 1, explain: 'v = ω·r artar ama F = τ/r azalır.' },
    ],
    summary: ['τ = Kt·I, I = (V − Ke·ω)/R: tork–hız doğrusu.', 'Dişli: devir ÷ oran, tork × oran (verim kadar kayıpla).', 'F = τ/r; yumuşak kalkış kaymayı ve gerilim çökmesini önler.'],
    further: 'Robot dünyasında **Rampa parkuru**nu seç; rampa üstünde HUD’daki motor akımı ve hızın nasıl değiştiğini not et.',
  },

  // ------------------------------------------------------------------ 20.2 enkoder
  {
    id: 'l20-enkoder',
    level: 20,
    title: '20.2 Enkoderle ölçülü sürüş',
    tagline: 'Darbe say → yolu bil → tam 1 m git',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (20 delik, LM393)'],
    goals: ['Enkoder darbesinden yol ve açı hesaplamak', 'Kesme (attachInterrupt) ile darbe saymak', 'İki tekerleği eşitleyerek düz gitmek ve yerinde 90° dönmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: '“2 saniye ileri git” komutu dolu pille 1 m, zayıf pille 80 cm demektir; halıda başka, parkede başka sonuç verir. Arabandaki kilometre sayacı süreye değil **tekerleğin dönüşüne** bakar. Depo robotları, yazıcı kafaları ve CNC tezgâhları da aynı şeyi yapar: hareketi ölçer, hedefe varınca durur. Bu derste robotuna bu sayacı takıyorsun.' },
      { h: 'Optik enkoder' },
      { p: `Tekerlek miline takılı **${SLOTS} delikli disk**, LM393’lü optik çatalın arasından geçer. Çatalın bir yanında kızılötesi LED, öbür yanında ışık algılayıcı vardır: delik gelince ışık geçer ve D0 HIGH olur, dolu kısım gelince LOW. Her delik bir **darbe** üretir. Bir tur = ${SLOTS} darbe; tekerlek çevresi π·d = π·${fmt(WHEEL_D, 1)} ≈ **${fmt(CIRC)} cm** olduğundan bir darbe ≈ **${fmt(STEP_R)} cm** yoldur.` },
      { fig: sketch(`${ARROW_DEF}${sym.box(90, 80, 110, 60, 'enkoder diski')}${sym.arrow(150, 80, 215, 80, 'darbe')}${sym.box(270, 80, 100, 50, 'pin 2 kesme')}${sym.text(190, 150, 'yol = darbe × π·d / 20')}`, 380, 165), caption: 'Disk döner, çatal darbe üretir, Arduino her darbede sayacı bir artırır.' },
      { fig: encFig(), caption: 'D0 çıkışı kare dalgadır. RISING yalnız yükselen kenarı, CHANGE her iki kenarı sayar.' },
      { formula: 'yol = darbe × π · d / delik', where: `d: tekerlek çapı (${fmt(WHEEL_D, 1)} cm), delik: diskteki delik sayısı (${SLOTS})` },
      { h: 'Neden kesme?' },
      { p: '`loop()` başka işle meşgulken (sonar ölçümü, `delay`) darbe kaçabilir. **attachInterrupt(digitalPinToInterrupt(2), sayac, RISING)** her yükselen kenarda küçük bir fonksiyonu anında çalıştırır: kapı zili gibi, kapıya bakıp durmana gerek kalmaz. Kesmede değişen sayaç **volatile** tanımlanır; okurken `noInterrupts()`/`interrupts()` ile korunur, çünkü `long` sayaç dört bayttır ve okumanın ortasında kesme gelirse yarısı eski, yarısı yeni değer okunabilir.' },
      { code: `volatile long solSay = 0;
void solKesme() { solSay++; }          // kısa tut: yalnızca say

void setup() {
  pinMode(2, INPUT);
  attachInterrupt(digitalPinToInterrupt(2), solKesme, RISING);
}` },
      { box: 'note', text: 'Uno’da yalnız **pin 2 ve 3** dış kesme alır; iki enkoder bu iki pini doldurur. Kesme fonksiyonunda `delay` ve `Serial.print` kullanma: kesme bitene kadar başka her şey bekler.' },
      { h: 'Düz gitmek ve dönmek' },
      { p: 'İki motor asla tam aynı değildir: aynı PWM’de biri biraz hızlıdır ve robot yay çizer. Çözüm: **fark = solSay − sagSay** hatasını iki PWM’e ters yönde ekleyen basit **oransal (P)** düzeltme. Sol öndeyse sol yavaşlar, sağ hızlanır; fark sıfıra döner. Yerinde dönüşte iki tekerlek **zıt** yöne gider; her biri çapı tekerlek açıklığı olan bir çemberin yayını çizer.' },
      { fig: sketch(`${ARROW_DEF}${circ(120, 80, 52, true)}<rect class="sk-s" x="62" y="66" width="12" height="28" rx="2"/><rect class="sk-s" x="166" y="66" width="12" height="28" rx="2"/>${ln([[74, 80], [166, 80]])}${sym.dot(120, 80)}${T(120, 72, `B = ${fmt(TRACK, 0)} cm`)}${sym.arrow(50, 98, 50, 60)}${sym.arrow(190, 62, 190, 100)}${T(120, 150, 'merkez yerinde kalır')}${TL(222, 52, 'yay = π · B · α / 360')}${TL(222, 74, `90°: ${fmt(E2_ARC90, 1)} cm`)}${TL(222, 96, `360°: ${fmt(Math.PI * TRACK, 1)} cm`)}${TL(222, 118, `1 darbe ≈ ${fmt(E2_ANG1, 1)}°`)}`, 380, 160), caption: 'Yerinde dönüş (üstten): tekerlekler zıt yöne döner, her biri kesikli çember üzerinde yol alır.' },
      { table: { head: ['Hareket', 'Tekerlek başına yol', `Darbe (Ø${fmt(WHEEL_D, 1)}, ${SLOTS} delik)`], rows: [['1 m ileri', '100 cm', `≈ ${fmt(100 / STEP_R, 1)}`], [`Yerinde 90° (açıklık ${fmt(TRACK, 0)} cm)`, `π·${fmt(TRACK, 0)}/4 ≈ ${fmt(E2_ARC90, 1)} cm`, `≈ ${fmt(E2_P90, 1)}`], ['Yerinde 360°', `π·${fmt(TRACK, 0)} ≈ ${fmt(Math.PI * TRACK, 1)} cm`, `≈ ${fmt((Math.PI * TRACK) / STEP_R, 1)}`]] } },
      { box: 'tip', text: 'Darbe sayısı tam sayıdır: çözünürlük ~1 cm. Daha hassas ölçüm için daha çok delikli disk ya da motor miline takılı **manyetik enkoder** (dişliden önce: 48 kat çözünürlük) kullanılır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: yarım metre kaç darbe?', q: `Robotun ${E2_DIST} cm gitmesini istiyorsun. Kodun \`darbe()\` fonksiyonu sonucu en yakın tam sayıya yuvarlıyor. Hedef kaç darbe olur, robot gerçekte kaç cm gider?`, given: [`çevre = ${fmt(CIRC)} cm`, `${SLOTS} delik, RISING`], steps: [`Bir darbe: ${fmt(CIRC)} / ${SLOTS} ≈ ${fmt(STEP_R, 3)} cm.`, `Gereken: ${E2_DIST} / ${fmt(STEP_R, 3)} ≈ ${fmt(E2_PULSES, 1)} darbe.`, `Yuvarla: ${E2_ROUND} darbe. Yol: ${E2_ROUND} · ${fmt(STEP_R, 3)} ≈ ${fmt(E2_REAL, 1)} cm.`], result: `Hedef ${E2_ROUND} darbe; robot ≈ ${fmt(E2_REAL, 1)} cm gider. Yuvarlama hatası yarım darbeyi, yani ~0,5 cm’yi geçemez.`, verify: [E2_REAL, 49.75, 0.01] } },
      { example: { title: 'Örnek 2: 90° dönüşün çözünürlüğü', q: `Tekerlek açıklığı ${fmt(TRACK, 0)} cm. Yerinde 90° dönüş kaç darbedir ve tek bir darbe kaç dereceye karşılık gelir?`, given: [`B = ${fmt(TRACK, 0)} cm`, `darbe = ${fmt(STEP_R, 3)} cm`], steps: [`Tam çember: π · ${fmt(TRACK, 0)} ≈ ${fmt(Math.PI * TRACK, 1)} cm. Dörtte biri: ${fmt(E2_ARC90, 1)} cm.`, `Darbe: ${fmt(E2_ARC90, 1)} / ${fmt(STEP_R, 3)} ≈ ${fmt(E2_P90, 1)}.`, `Bir darbenin açısı: yay / yarıçap = ${fmt(STEP_R, 3)} / ${fmt(TRACK / 2, 1)} rad ≈ ${fmt(E2_ANG1, 1)}°.`], result: `≈ ${fmt(E2_P90, 1)} darbe. Tek darbe ≈ ${fmt(E2_ANG1, 1)}° olduğundan dönüş açısı bundan ince ayarlanamaz; dönüşte hata, düz gidişe göre çok daha görünürdür.`, verify: [E2_ANG1, 9.14, 0.01] } },
      { example: { title: 'Örnek 3: P düzeltmesi bir adımda ne yapar?', q: `Dersin kodunda \`fark = (solSay − sagSay) * ${E2_KP}\`, sol = ${E2_BASE} − fark, sağ = ${E2_BASE} + fark. Bir anda solSay = ${E2_L}, sagSay = ${E2_R}. Motorlara hangi PWM’ler gider?`, given: [`taban PWM = ${E2_BASE}`, `kazanç = ${E2_KP} PWM/darbe`], steps: [`Hata: ${E2_L} − ${E2_R} = ${E2_L - E2_R} darbe (sol ${fmt((E2_L - E2_R) * STEP_R, 1)} cm önde).`, `fark = ${E2_L - E2_R} · ${E2_KP} = ${E2_FARK}.`, `sol = ${E2_BASE} − ${E2_FARK} = ${E2_BASE - E2_FARK}, sağ = ${E2_BASE} + ${E2_FARK} = ${E2_BASE + E2_FARK}.`], result: `Sol ${E2_BASE - E2_FARK}, sağ ${E2_BASE + E2_FARK} PWM: sağ tekerlek hızlanıp farkı kapatır. Fark 4 darbe olsaydı sağ 270 çıkardı; \`constrain\` bunu 255’te keser.`, verify: [E2_BASE + E2_FARK, 220, 0] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Sayacı `volatile` yapmamak ya da `int` seçmek. `volatile` olmazsa derleyici değeri bir kez okuyup döngüde hep onu kullanabilir ve `while (solSay < hedef)` hiç bitmez. `int` ise gerçek Uno’da 32 767’de taşar: bu, yaklaşık 340 m yol demektir; sonra sayaç eksiye döner.' },
      { box: 'mistake', text: 'Hedefe varınca yalnızca PWM’i sıfırlamak. Robotun ataleti birkaç darbe daha yol aldırır. Son darbelerde yavaşlamak ve çok kısa ters fren vermek (koddaki `motorlar(-80, -80); delay(30);`) fazlalığı azaltır.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatördeki enkoder temiz bir kare dalga verir. Gerçek LM393 modülünde kenar tam eşikteyken titreşim, güneş ışığı ya da toz **sahte darbe** üretebilir; bunlar modellenmez.', 'Enkoder yönü bilmez: geri giderken de sayaç artar. Robot frenle geri kayarsa ölçüm olduğundan büyük çıkar.', 'Tekerlek kayması modellenir: tekerlek döner ama robot aynı kadar ilerlemezse enkoder yine sayar. Ölçtüğün şey tekerleğin dönüşüdür, robotun yolu değil.', 'Simülatörde iki motor özdeştir; gerçekte aynı PWM’de %5–10 hız farkı olağandır ve P düzeltmesi asıl orada işe yarar.'] },
      { recap: [`Bir darbe = çevre / delik sayısı ≈ ${fmt(STEP_R)} cm; yol = darbe × bu adım.`, 'Darbeler kesmeyle sayılır; sayaç `volatile long` olur ve kesmeler kapatılarak okunur.', 'İki sayacın farkı düz gidişin hatasıdır; P düzeltmesi PWM’lere ters yönde eklenir.', `Yerinde dönüşte her tekerlek π·B·α/360 yol alır; tek darbe ≈ ${fmt(E2_ANG1, 0)}° olduğundan açı çözünürlüğü kabadır.`, 'Atalet hedefi aştırır: yaklaşırken yavaşla, sonda kısa fren ver.'] },
      { check: [{ q: 'Tekerleği Ø 8 cm olanla değiştirirsen bir darbe kaç cm olur?', a: `π · 8 / ${SLOTS} ≈ ${fmt((Math.PI * 8) / SLOTS)} cm. Çözünürlük kabalaşır; koddaki çevre sabitini de güncellemen gerekir, yoksa robot her mesafeyi fazla gider.` }, { q: 'Darbeleri kesme yerine `loop()` içinde `digitalRead` ile saysan ne zaman sorun çıkar?', a: 'Döngü bir darbeden uzun sürdüğünde. Örneğin sonar ölçümü ya da `delay` sırasında gelen kenarlar görülmez ve robot hedefi aşar.' }, { q: 'Robot 1 m gidiyor ama hep sağa doğru hafif yay çiziyor; sayaçlar eşit. Neden olabilir?', a: 'Sayaçlar eşitse tekerlekler aynı kadar dönmüştür; fark mekaniktir: tekerlek çapları eşit değildir ya da biri kayıyordur. Enkoder bunu göremez.' }, { q: `Yerinde 45° dönüş için hedef kaç darbe olur?`, a: `Yay = π · ${fmt(TRACK, 0)} · 45 / 360 ≈ ${fmt((Math.PI * TRACK) / 8, 1)} cm ≈ ${fmt((Math.PI * TRACK) / 8 / STEP_R, 1)} darbe. Tam sayıya yuvarlanınca 5 darbe ≈ ${fmt(5 * E2_ANG1, 0)}° olur: hata birkaç derecedir.` }] },
    ],
    setup: () => project('Enkoderle'),
    setupText: 'Enkoderli robot hazır: sol enkoder D0 → pin 2, sağ enkoder D0 → pin 3 (kesme). Kod 1 m gidip yerinde 90° dönüyor.',
    world: { robot: 'free' },
    steps: [
      { kind: 'calc', text: 'Tekerlek Ø **6,6 cm**, disk **20 delik**. **1 m** için kaç darbe gerekir?', unit: 'darbe', answer: 96.5, tol: 0.02, why: '100 / (π·6,6 / 20) = 100 / 1,037 ≈ 96,5 darbe.' },
      { text: 'Robot dünyasında **Serbest alan**’da kodu çalıştır. Robot 1 m gidip dönsün; seri portta **“Tamam”** yazsın.', check: (x) => onTrack('free') && serialHas(x, 'Tamam'), why: 'Kesme sayacı hedefe varınca motorlar frenlenir; dönüş için yeni hedef aynı fonksiyonla hesaplanır.' },
      { kind: 'measure', text: 'Robotun başlangıçtan uzaklığı kaç cm? (Robot dünyası HUD’undaki **yol** ya da konum; dönüşten önceki düz kısım.)', unit: 'cm', answer: () => { const R = robotStats()?.robot; return R ? Math.hypot(R.x, R.z) : 100; }, tol: 0.08, why: 'Enkoder ölçümü ±1 darbe (~1 cm) hassastır; fren ve kayma birkaç cm ekler.' },
      { kind: 'predict', text: '`fark` düzeltmesini silersen (iki motora sabit 170 PWM) ne olur?', options: ['Robot yine dümdüz gider', 'Hafif yay çizer, hedefte yana kaymış olur', 'Robot durur', 'Darbe sayılmaz'], answer: 1, why: 'Motorlar arasındaki küçük fark açısal hata biriktirir; P düzeltmesi bu hatayı her an sıfıra çeker.' },
      { kind: 'calc', text: 'Tekerlek açıklığı **13 cm**. Yerinde **180°** dönmek için her tekerlek kaç cm yol almalı?', unit: 'cm', answer: 20.42, tol: 0.03, why: 'Yay = π · 13 · 180/360 = 20,4 cm ≈ 19,7 darbe.' },
    ],
    quiz: [
      { q: 'Kesmede değişen sayaç değişkeni nasıl tanımlanmalı?', options: ['const', 'volatile', 'static', 'String'], answer: 1, explain: 'volatile, derleyicinin değeri yazmaçta saklayıp eskisini okumasını engeller.' },
      { q: '20 delikli diskte bir darbe Ø6,6 cm tekerlekte ne kadar yol?', options: ['0,33 cm', '1,04 cm', '3,3 cm', '6,6 cm'], answer: 1, explain: 'π·6,6/20 ≈ 1,04 cm.' },
      { q: 'Robot hedefte hep birkaç cm fazla gidiyor. İlk çözüm?', options: ['Hedefe yaklaşınca yavaşla / kısa fren', 'Daha hızlı git', 'Kesmeyi kapat', 'delay ekle'], answer: 0, explain: 'Robotun ataleti motor kesildikten sonra da yol aldırır; yavaşlama ve ters kısa fren bunu azaltır.' },
    ],
    summary: ['Darbe × (π·d / delik) = yol.', 'Kesme + volatile sayaç: darbe kaçmaz.', 'İki tekerleğin farkıyla P düzeltme → düz gidiş; zıt yön → yerinde dönüş.'],
    further: 'Robotu 50 cm kenarlı bir **kare** çizdir (4 × ileri + 90° dön). Başlangıç noktasına ne kadar yakın döndüğünü ölç.',
  },

  // ------------------------------------------------------------------ 20.3 PID çizgi
  {
    id: 'l20-pid',
    level: 20,
    title: '20.3 PID ile çizgi takibi',
    tagline: 'Zikzak değil, akıcı viraj: P, I ve D',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', "5'li analog çizgi sensörü"],
    goals: ['5 sensörden çizginin konumunu (ağırlıklı ortalama) hesaplamak', 'P, I, D terimlerinin etkisini gözlemek', 'Kp ve Kd’yi deneyerek S-virajı bitirmek'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Duşta suyu ayarlarken musluğu önce çok açar, yanınca çok kısar, sonra küçük dokunuşlarla tam kıvamı bulursun. Arabanın hız sabitleyicisi, fırının termostatı, drone’un dengesi aynı işi yapar: ölç, hedefle karşılaştır, farka göre düzelt. Bu döngünün en yaygın biçimi **PID**’dir ve endüstrideki denetleyicilerin büyük çoğunluğu onu kullanır.' },
      { h: 'Açma-kapama yerine oransal' },
      { p: '12.5’teki iki sensörlü robot yalnızca “sol/sağ” bilir: hep tam dönüş yapar, **zikzak** çizer. Beş analog sensör çizginin **ne kadar** kaydığını söyler. Her sensör altındaki siyahlığı bir sayıya çevirir: beyazda ~100, çizginin tam üstünde ~900. Konum, bu okumaların ağırlıklı ortalamasıdır: **konum = Σ vᵢ·(i−2)·1000 / Σ vᵢ** → −2000 (çok solda) … +2000 (çok sağda). Burada i sensörün sırası (0…4), (i−2)·1000 ise ağırlığıdır.' },
      { fig: sketch(`<rect class="sk-d" x="200" y="14" width="20" height="96" opacity="0.55"/>${[0, 1, 2, 3, 4].map((i) => `${circ(110 + i * 40, 62, 9)}${T(110 + i * 40, 92, `S${i + 1}`)}${T(110 + i * 40, 126, String((i - 2) * 1000))}`).join('')}${TL(8, 66, 'sensörler')}${TL(8, 126, 'ağırlık')}${TL(8, 146, 'v (örnek)')}${[0, 0, 400, 400, 0].map((v, i) => T(110 + i * 40, 146, String(v))).join('')}${TL(300, 30, 'çizgi')}`, 380, 156), caption: 'Çizgi S3 ile S4’ün arasında: ikisi eşit okur, ağırlıklı ortalama iki ağırlığın ortasına düşer.' },
      { h: 'PID' },
      { p: '**Hata** e = konum (hedef 0). Düzeltme **u = Kp·e + Ki·Σe + Kd·Δe**. Sol motor = taban + u, sağ motor = taban − u. Çizgi sağdaysa e > 0, sol tekerlek hızlanır ve robot sağa, çizgiye döner.' },
      { fig: loopFig('hedef 0', 'PID', 'motorlar', '5’li sensör', 'konum'), caption: 'Kapalı çevrim: ölçülen konum hedeften çıkarılır, hata denetleyiciye girer, çıkış motor farkına dönüşür.' },
      { table: { head: ['Terim', 'Ne yapar', 'Fazlası'], rows: [['P (Kp)', 'Hatayla orantılı döner', 'Salınım (zikzak)'], ['I (Ki)', 'Kalıcı kaymayı siler', 'Yavaş, büyük salınım'], ['D (Kd)', 'Hatanın değişimine karşı koyar: sönüm', 'Gürültüye aşırı tepki']] } },
      { p: 'Neden üç terim? **P** şimdiki hataya bakar: yay gibi çeker, ama robot çizgiye vardığında hâlâ döndüğü için öbür yana taşar. **D** hatanın ne hızla değiştiğine, yani geleceğe bakar: çizgiye hızla yaklaşırken karşı yönde düzeltip freni erkenden çeker; yaydaki amortisör gibidir. **I** geçmişi toplar: küçük ama hiç kapanmayan bir sapma varsa (ör. bir motor zayıf) biriktikçe büyür ve onu siler.' },
      { fig: plot({ series: [{ fn: (t) => Math.exp(-t * 1.2) * Math.cos(t * 4), label: 'sadece P', color: '#f59e0b' }, { fn: (t) => Math.exp(-t * 3), label: 'P + D', color: '#22c55e' }], x0: 0, x1: 3, y0: -0.8, y1: 1.05, xlabel: 'zaman (s)', ylabel: 'hata' }), caption: 'Temsilî tepki: yalnız P ile hata sıfırın çevresinde salınır; D eklenince salınmadan söner.' },
      { box: 'note', text: 'Yay–amortisör benzetmesi salınımı iyi anlatır ama bir yerde bozulur: gerçek yay sınırsız çekebilir, motor ise en çok 255 PWM alır. Çıkış doyunca (saturation) PID’in hesabı ile robotun yaptığı ayrışır.' },
      { h: 'Kodda bir tur' },
      { code: `float hata = konum();                 // −2000 … +2000
toplam = constrain(toplam + hata, -20000, 20000);
float d = hata - onceki;              // bir turdaki değişim
onceki = hata;
int duz = Kp * hata + Ki * toplam + Kd * d;
motorlar(constrain(TABAN + duz, -120, 255),
         constrain(TABAN - duz, -120, 255));
delay(5);` },
      { p: 'Dikkat: türev burada saniyeye bölünmüyor; “bir turdaki değişim” olarak alınıyor. Bu yüzden Kd’nin sayısal değeri döngü süresine bağlıdır: `delay(5)` yerine `delay(10)` yazarsan aynı sönüm için Kd’yi yaklaşık yarıya indirmen gerekir.' },
      { h: 'Ayar yöntemi (elle)' },
      { steps: ['Ki = Kd = 0 yap; Kp’yi robot çizgiyi izleyip hafif salınana kadar artır.', 'Kd’yi salınım sönene kadar artır.', 'Gerekirse küçük bir Ki ekle.', 'Taban hızı artır; salınım dönerse 1–2. adımı tekrarla.'] },
      { p: 'Çizgi izleyende genellikle **PD** yeterlidir: çizginin kendisi sürekli yön değiştirdiği için kalıcı hata birikmeye fırsat bulamaz.' },
      { box: 'mistake', text: 'Çizgi tamamen kaybolunca Σvᵢ ≈ 0 olur ve konum anlamsızlaşır (sıfıra bölme). Kod bu durumda **son görülen yöne** sert döner (sonKonum).' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: konumu hesapla', q: `Beyaz değeri çıkarılmış okumalar v = [${P3_V1.join(', ')}]. Çizgi nerede, konum kaç?`, given: ['ağırlıklar: −2000, −1000, 0, +1000, +2000'], steps: [`Pay: ${P3_V1[1]} · (−1000) + ${P3_V1[2]} · 0 = ${P3_V1[1] * -1000}.`, `Payda: ${P3_V1[1]} + ${P3_V1[2]} = ${P3_V1[1] + P3_V1[2]}.`, `Konum: ${P3_V1[1] * -1000} / ${P3_V1[1] + P3_V1[2]} ≈ ${fmt(P3_POS1, 0)}.`], result: `Konum ≈ ${fmt(P3_POS1, 0)}: çizgi ortanın solunda, S3’e S2’den daha yakın (sensör aralığının üçte biri kadar solda).`, verify: [P3_POS1, -333.33, 0.001] } },
      { example: { title: 'Örnek 2: ham okumadan konuma', q: `analogRead değerleri [${P3_RAW.join(', ')}]. Kod önce her birinden 100 çıkarıyor (eksi olursa 0). Konum kaç?`, given: ['beyaz ≈ 100, siyah ≈ 900'], steps: [`100 çıkar: [${P3_V2.join(', ')}].`, `Pay: ${P3_V2[2]} · 0 + ${P3_V2[3]} · 1000 + ${P3_V2[4]} · 2000 = ${P3_V2[3] * 1000 + P3_V2[4] * 2000}.`, `Payda: ${P3_V2[2]} + ${P3_V2[3]} + ${P3_V2[4]} = ${P3_V2.reduce((a, b) => a + b, 0)}.`, `Konum: ${P3_V2[3] * 1000 + P3_V2[4] * 2000} / ${P3_V2.reduce((a, b) => a + b, 0)} ≈ ${fmt(P3_POS2, 0)}.`], result: `Konum ≈ ${fmt(P3_POS2, 0)}: çizgi S3 ile S4 arasında, S4’e daha yakın. Beyazı çıkarmasaydın beş sensörün zemini de ortalamaya girer, sonucu sıfıra doğru çekerdi.`, verify: [P3_POS2, 688.52, 0.001] } },
      { example: { title: 'Örnek 3: PD çıkışı ve motorlar', q: `Kp = ${fmt(P3_KP)}, Kd = ${fmt(P3_KD, 1)}, Ki = 0, taban ${P3_BASE}. Önceki turda hata ${P3_PREV}, bu turda ${P3_E}. Motorlara kaç PWM gider?`, given: [`e = ${P3_E}`, `Δe = ${P3_E} − ${P3_PREV} = ${P3_E - P3_PREV}`], steps: [`P terimi: ${fmt(P3_KP)} · ${P3_E} = ${fmt(P3_KP * P3_E, 0)}.`, `D terimi: ${fmt(P3_KD, 1)} · ${P3_E - P3_PREV} = ${fmt(P3_KD * (P3_E - P3_PREV), 0)}.`, `u = ${fmt(P3_KP * P3_E, 0)} + ${fmt(P3_KD * (P3_E - P3_PREV), 0)} = ${P3_U}.`, `sol = ${P3_BASE} + ${P3_U} = ${P3_BASE + P3_U}, sağ = ${P3_BASE} − ${P3_U} = ${P3_BASE - P3_U}.`], result: `Sol ${P3_BASE + P3_U}, sağ ${P3_BASE - P3_U} PWM. Hata büyürken D terimi P’den büyük: robot çizgiden uzaklaştığını görüp sert döner. Hata küçülmeye başlayınca Δe eksi olur ve D dönüşü yumuşatır.`, verify: [P3_BASE + P3_U, 207, 0] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde sensör okumaları gürültüsüzdür. Gerçek sensörlerde okuma birkaç birim oynar; D terimi bu oynamayı büyütür, bu yüzden gerçekte türev çoğu zaman süzülür.', 'Gerçek dizide her sensörün beyaz ve siyah değeri farklıdır; önce **kalibrasyon** (en küçük ve en büyük okumayı kaydetme) gerekir. Simülatörde beş sensör özdeştir.', 'Ortam ışığı ve sensörün yerden yüksekliği gerçekte okumayı değiştirir; bunlar modellenmez.', 'Motorların ataleti, ölü bölge ve tekerlek kayması modellenir: fazla Kp ile salınımı simülatörde de görürsün.'] },
      { recap: ['Konum, sensör okumalarının ağırlıklı ortalamasıdır: −2000 … +2000, hedef 0.', 'u = Kp·e + Ki·Σe + Kd·Δe; sol = taban + u, sağ = taban − u.', 'P şimdiye, I geçmişe, D geleceğe bakar: P çeker, D söndürür, I kalıcı sapmayı siler.', 'Ayar sırası: önce Kp, sonra Kd, gerekirse küçük Ki; çizgi izleyende PD çoğu zaman yeter.', 'Türev döngü başına alınıyorsa Kd döngü süresine bağlıdır.', 'Çizgi kaybolunca payda sıfıra gider: son görülen yöne dön.'] },
      { check: [{ q: 'v = [0, 0, 0, 500, 500] ise konum kaç ve çizgi nerede?', a: '(500·1000 + 500·2000) / 1000 = 1500: çizgi S4 ile S5’in tam arasında, robotun epey sağında.' }, { q: 'Robot düz çizgide hep 2–3 mm sağdan gidiyor ama salınmıyor. Hangi terim eksik?', a: 'I terimi. Kalıcı küçük hata P ile tam kapanmaz; integral onu biriktirip siler. Çizgi izlemede genelde önemsenmez.' }, { q: 'Taban hızı 150’den 220’ye çıkardın, robot virajda salınmaya başladı. Neden?', a: 'Robot aynı sürede daha çok yol alır, hata daha hızlı değişir; ayrıca taban + u 255’te doyduğu için düzeltme payı küçülür. Kd’yi artırmak ya da virajda hızı düşürmek gerekir.' }, { q: 'Kd’yi çok büyütürsen gerçek robotta ne görürsün?', a: 'Sensör gürültüsündeki küçük sıçramalar büyük motor komutlarına dönüşür: robot titrer, motorlar ısınır. Simülatörde gürültü olmadığı için bu etki daha az görünür.' }, { q: 'Hata 0 ve Δe = 0 iken Ki = 0 ise motorlar ne alır?', a: 'u = 0 olur; iki motor da taban PWM’i alır ve robot düz gider.' }] },
    ],
    setup: () => withProjectCode('PID çizgi', PID_STUB),
    setupText: "5'li sensör dizisi A0–A4’e bağlı. Kod PID çatısını içeriyor ama **Kp = Ki = Kd = 0**: robot düz gider.",
    world: { robot: 'scurve' },
    steps: [
      { text: 'Robot dünyasında **S-viraj** pistini seç ve başlat. Kazançlar sıfır: robot ilk virajda çizgiyi kaçırır (en az 30 cm yol).', check: () => onTrack('scurve') && (robotStats()?.distance ?? 0) > 30, why: 'u = 0 → iki motor eşit: robot çizgiyi umursamaz.' },
      { kind: 'predict', text: 'Yalnızca **Kp = 0,2** verirsen (Kd = 0) robot nasıl gider?', options: ['Kusursuz izler', 'Çizgiyi izler ama sağa sola salınır', 'Hiç dönmez', 'Geri gider'], answer: 1, why: 'Büyük P sönümsüz bir yay gibidir: her düzeltmede hedefi aşar.' },
      { text: '**Kod görevi:** Kp ve Kd’yi ayarla; robot **S-virajın sonundaki hedefe** ulaşsın. (Başlangıç için Kp ≈ 0,07, Kd ≈ 0,9.)', code: true, solution: ROBOT_CODE.pidLine, check: (x) => onTrack('scurve') && !!robotStats()?.goal && noError(x), why: 'P virajı yakalar, D salınımı söndürür; çizgi ortada kalır, robot hız kesmeden döner.' },
      { kind: 'calc', text: 'Sensör okumaları (beyaz 100 çıkarılmış): v = **[0, 0, 400, 400, 0]**. Konum kaç? (konum = Σ vᵢ·(i−2)·1000 / Σ vᵢ)', unit: '', answer: 500, tol: 0.01, why: '(400·0 + 400·1000) / 800 = 500: çizgi ortanın yarım sensör sağında.' },
    ],
    quiz: [
      { q: 'Robot çizgiyi izliyor ama sürekli salınıyor. Ne yaparsın?', options: ['Kp’yi artır', 'Kd’yi artır', 'Ki’yi artır', 'Taban hızı artır'], answer: 1, explain: 'D terimi hatanın değişimine karşı koyar: sönüm ekler.' },
      { q: 'I terimi en çok hangi durumda işe yarar?', options: ['Kalıcı bir sapma varsa (ör. bir motor zayıf)', 'Gürültülü sensörde', 'Çizgi kaybolunca', 'Hiçbir zaman'], answer: 0, explain: 'İntegral küçük ama sürekli hatayı biriktirip giderir.' },
      { q: 'Neden analog 5’li dizi iki dijital sensörden iyidir?', options: ['Daha ucuz', 'Hatanın büyüklüğünü de verir', 'Kod gerektirmez', 'Işık istemez'], answer: 1, explain: 'Oransal kontrol için hatanın büyüklüğü gerekir.' },
    ],
    summary: ['Konum = ağırlıklı ortalama (−2000…+2000).', 'u = Kp·e + Ki·Σe + Kd·Δe; sol = taban + u, sağ = taban − u.', 'Önce P, sonra D; çizgi izleyende PD çoğu zaman yeter.'],
    further: 'Robot dünyasında **🏁 yarış** modunda S-viraj için en iyi süreni kaydet; taban hızı 150 → 200 yapıp Kd’yi yeniden ayarla.',
  },

  // ------------------------------------------------------------------ 20.4 robot kol
  {
    id: 'l20-kol',
    level: 20,
    title: '20.4 Robot kol: ileri ve ters kinematik',
    tagline: 'Açılardan konuma, konumdan açılara',
    duration: '45 dk',
    parts: ['Arduino Uno', '4 × SG90 servo (taban, omuz, dirsek, kıskaç)', '5 V 2 A besleme'],
    goals: ['İki eklemli düzlemsel kolun ucunu (ileri kinematik) hesaplamak', 'Kosinüs teoremiyle ters kinematik çözmek', 'Kodla küp alıp kutuya bırakmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bardağa uzanırken “omzumu 40°, dirseğimi 75° açayım” diye düşünmezsin; yalnızca bardağın **yerini** bilirsin, açıları beynin bulur. Fabrikadaki kaynak robotu, 3B yazıcı ve ameliyat robotu da aynı soruyu çözer: uç şu noktaya gitsin, eklemler kaç derece olmalı? Bu derste o hesabı iki eklemli bir kol için kendin yapacaksın.' },
      { h: 'Eklemler ve uzuvlar' },
      { p: `Kolumuzda **taban** (dikey eksende döner), **omuz** ve **dirsek** (düşey düzlemde) ile **kıskaç** var. **Eklem** dönen yer, **uzuv** iki eklem arasındaki sert parçadır. Uzunluklar: omuz yüksekliği H₀ = ${fmt(A4.H0, 1)} cm, üst kol L₁ = ${fmt(A4.L1, 1)} cm, ön kol L₂ = ${fmt(A4.L2, 0)} cm, kıskaç L₃ = ${fmt(A4.L3, 1)} cm. Taban, kolun hangi yöne bakacağını seçer; omuz ve dirsek o yöndeki düşey düzlemde uzaklığı ve yüksekliği ayarlar. Böylece üç boyutlu soru, iki boyutlu bir üçgen sorusuna iner.` },
      { h: 'İleri kinematik' },
      { p: 'Açılardan uca: düzlemde **r = L₁·cos θ₁ + L₂·cos(θ₁+θ₂)**, **h = H₀ + L₁·sin θ₁ + L₂·sin(θ₁+θ₂)**. Burada θ₁ üst kolun yatayla açısı, θ₂ ön kolun üst kola göre bükümüdür; her uzuv, kendi açısının kosinüsü kadar ileri, sinüsü kadar yukarı katkı yapar. Taban açısı φ ile **x = r·cos φ, z = r·sin φ**. Tek çözüm vardır: açılar belliyse uç bellidir.' },
      { fig: sketch(`${sym.wire([[60, 140], [60, 110], [150, 60], [250, 100]])}${sym.dot(60, 110)}${sym.dot(150, 60)}${sym.dot(250, 100)}${sym.text(95, 75, 'L₁')}${sym.text(205, 70, 'L₂')}${sym.text(72, 128, 'θ₁', 'sk-t', 'start')}${sym.text(160, 82, 'θ₂', 'sk-t', 'start')}${sym.text(300, 104, 'uç (r, h)')}`, 380, 160), caption: 'Yandan görünüş: omuz, dirsek ve bilek noktaları. θ₂ burada eksi (ön kol aşağı bükülü).' },
      { h: 'Ters kinematik' },
      { p: 'Uçtan açılara: omuz, dirsek ve bilek bir **üçgen** oluşturur. İki kenarı (L₁, L₂) bilinir; üçüncü kenar omuzdan hedefe uzaklıktır: **d² = r² + (h − H₀)²**. Üç kenarı bilinen üçgenin açıları kosinüs teoremiyle bulunur: **cos θ₂ = (d² − L₁² − L₂²) / (2·L₁·L₂)**. Sonra θ₁ = atan2(h − H₀, r) − atan2(L₂·sin θ₂, L₁ + L₂·cos θ₂). |cos θ₂| > 1 ise hedef **erişilemez**. Genellikle iki çözüm (dirsek yukarı/aşağı) vardır: θ₂’nin artı ve eksi değeri aynı noktaya varır; kod birini seçer.' },
      { fig: sketch(`${ARROW_DEF}${ln([[70, 130], [160, 40]])}${ln([[160, 40], [290, 90]])}${ln([[70, 130], [290, 90]], true)}${ln([[70, 130], [290, 130]], true)}${ln([[290, 130], [290, 90]], true)}${sym.dot(70, 130)}${sym.dot(160, 40)}${sym.dot(290, 90)}${T(100, 78, 'L₁')}${T(232, 54, 'L₂')}${T(185, 104, 'd')}${T(180, 146, 'r')}${TL(296, 114, 'h − H₀')}${TL(30, 134, 'omuz')}${T(160, 30, 'dirsek')}${TL(298, 88, 'bilek')}`, 380, 156), caption: 'Ters kinematiğin üçgeni: L₁ ve L₂ sabit, d hedefe göre değişir. d büyüdükçe dirsek açılır.' },
      { table: { head: ['Hedef', 'Durum'], rows: [['d < |L₁ − L₂|', 'çok yakın: erişilemez'], ['d > L₁ + L₂', 'çok uzak: erişilemez'], ['arada', 'iki çözüm']] } },
      { p: `Dersteki kolda kıskaç hep **dik aşağı** bakar (paralel bağlantılı kol). Bu yüzden kıskaç ucunu y yüksekliğine götürmek için bilek L₃ kadar yukarıda olmalıdır: kod üçgeni **y + L₃ − H₀** yüksekliğiyle kurar. Servo açıları da doğrudan θ değildir:` },
      { table: { head: ['Servo', 'Yazılan açı', 'Anlamı'], rows: [['taban', '90 + φ', '90°: tam ileri'], ['omuz', 'θ₁', 'üst kolun yatayla açısı'], ['dirsek', '(θ₁ + θ₂) + 90', 'ön kolun yatayla açısı + 90'], ['kıskaç', '90 açık, 25 kapalı', 'çeneler arası açıklık']] } },
      { box: 'tip', text: 'Servolar ani konum değişiminde çok akım çeker ve kol sallanır. Kodda hedefe **küçük adımlarla** (ör. 2°/20 ms) gitmek hem besleme çökmesini hem küpün kaymasını önler.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ileri kinematik', q: `θ₁ = ${A4_T1}°, θ₂ = ${A4_T2}° ise bilek tabandan ne kadar uzakta ve masadan ne kadar yüksekte?`, given: [`L₁ = ${fmt(A4.L1, 1)} cm, L₂ = ${fmt(A4.L2, 0)} cm, H₀ = ${fmt(A4.H0, 1)} cm`], steps: [`Ön kolun yatayla açısı: θ₁ + θ₂ = ${A4_T1 + A4_T2}°: ön kol yatay.`, `r = ${fmt(A4.L1, 1)} · cos ${A4_T1}° + ${fmt(A4.L2, 0)} · cos ${A4_T1 + A4_T2}° = ${fmt(A4.L1 * Math.cos(toRad(A4_T1)))} + ${fmt(A4.L2, 0)} = ${fmt(A4_R)} cm.`, `h = ${fmt(A4.H0, 1)} + ${fmt(A4.L1, 1)} · sin ${A4_T1}° + ${fmt(A4.L2, 0)} · sin ${A4_T1 + A4_T2}° = ${fmt(A4.H0, 1)} + ${fmt(A4.L1 * Math.sin(toRad(A4_T1)))} + 0 ≈ ${fmt(A4_H)} cm.`], result: `Bilek ${fmt(A4_R)} cm ileride, ${fmt(A4_H)} cm yüksekte. Kıskaç ucu bunun ${fmt(A4.L3, 1)} cm altındadır.`, verify: [A4_R, 15.25, 0.001] } },
      { example: { title: 'Örnek 2: ters kinematik', q: `Bileği r = ${A4_TR} cm ileriye, omuz hizasından ${A4_TH} cm yukarıya götürmek istiyorsun. Dirsek yukarı çözümde θ₂ ve θ₁ kaç derece?`, given: [`r = ${A4_TR} cm, h − H₀ = ${A4_TH} cm`, `L₁ = ${fmt(A4.L1, 1)} cm, L₂ = ${fmt(A4.L2, 0)} cm`], steps: [`d² = ${A4_TR}² + ${A4_TH}² = ${A4_D2}.`, `cos θ₂ = (${A4_D2} − ${fmt(A4.L1 ** 2)} − ${fmt(A4.L2 ** 2, 0)}) / (2 · ${fmt(A4.L1, 1)} · ${fmt(A4.L2, 0)}) ≈ ${fmt(A4_COS, 3)}; büküm ≈ ${fmt(toDeg(A4_Q), 1)}°. Dirsek yukarı için θ₂ = −${fmt(toDeg(A4_Q), 1)}°.`, `Hedefin açısı: atan2(${A4_TH}, ${A4_TR}) ≈ ${fmt(toDeg(Math.atan2(A4_TH, A4_TR)), 1)}°.`, `θ₁ = ${fmt(toDeg(Math.atan2(A4_TH, A4_TR)), 1)}° + atan2(${fmt(A4.L2, 0)} · sin ${fmt(toDeg(A4_Q), 1)}°, ${fmt(A4.L1, 1)} + ${fmt(A4.L2, 0)} · cos ${fmt(toDeg(A4_Q), 1)}°) ≈ ${fmt(toDeg(A4_A1), 1)}°.`, `Sağlama (ileri kinematik): ${fmt(A4.L1, 1)} · cos ${fmt(toDeg(A4_A1), 1)}° + ${fmt(A4.L2, 0)} · cos (−${fmt(-toDeg(A4_A1 - A4_Q), 1)}°) ≈ ${fmt(A4_CHK, 1)} cm.`], result: `θ₁ ≈ ${fmt(toDeg(A4_A1), 1)}°, θ₂ ≈ −${fmt(toDeg(A4_Q), 1)}°. Servolara omuz ≈ ${fmt(toDeg(A4_A1), 0)}°, dirsek ≈ ${fmt(toDeg(A4_A1 - A4_Q) + 90, 0)}° yazılır.`, verify: [A4_CHK, A4_TR, 0.001] } },
      { example: { title: 'Örnek 3: bu küp alınabilir mi?', q: `Bir küp x = ${A4_X} cm ileride, z = ${A4_Z} cm yanda duruyor; kıskaç ucu y = ${fmt(A4_Y, 1)} cm’ye inmeli. Kol yetişir mi?`, given: [`L₁ + L₂ = ${fmt(A4.L1 + A4.L2, 1)} cm`, `L₃ = ${fmt(A4.L3, 1)} cm, H₀ = ${fmt(A4.H0, 1)} cm`], steps: [`Yatay uzaklık: r = √(${A4_X}² + ${A4_Z}²) ≈ ${fmt(A4_RR)} cm.`, `Bileğin omuza göre yüksekliği: ${fmt(A4_Y, 1)} + ${fmt(A4.L3, 1)} − ${fmt(A4.H0, 1)} = ${fmt(A4_TY, 1)} cm.`, `d = √(${fmt(A4_RR)}² + ${fmt(A4_TY, 1)}²) ≈ ${fmt(A4_DD)} cm.`, `Karşılaştır: ${fmt(A4_DD)} > ${fmt(A4.L1 + A4.L2, 1)}. cos θ₂ ≈ ${fmt(A4_CC, 3)} > 1.`], result: `Yetişmez: kol tam uzansa da ${fmt(A4_DD - A4.L1 - A4.L2, 1)} cm kısa kalır. Kod bu durumda “Erisilemez!” yazıp o hareketi atlar.`, verify: [A4_CC, 1.075, 0.01] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Trigonometri fonksiyonlarına derece vermek. Arduino’da `sin`, `cos`, `acos`, `atan2` **radyan** ile çalışır; servo ise derece ister. Hesabı radyanla yap, yalnızca `write` öncesinde `degrees()` ile çevir.' },
      { box: 'mistake', text: '`acos` çağırmadan önce aralığı denetlememek. Erişilemeyen hedefte kosinüs 1’i aşar, `acos` sayı olmayan bir sonuç (nan) döndürür ve servolara anlamsız açı gider. Önce `if (c < -1 || c > 1)` ile ele.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde servo hedefe 600 °/s sabit hızla döner; omuz 15–170°, dirsek 10–170° ile sınırlıdır. Sınır dışına düşen çözüm de erişilemez sayılır.', 'Kolun ağırlıkla sarkması, dişli boşluğu ve servoların titremesi **modellenmez**: uç, hesaplanan noktaya tam gider. Gerçek SG90 kolda birkaç milimetre sapma olağandır.', 'Küp, kıskaç kapanırken ucun yaklaşık 1,5 cm yakınındaysa tutulmuş sayılır; gerçekte çenelerin sürtünmesi ve küpün dönmesi işi zorlaştırır.', 'Dört servonun akımı gerçek kartın 5 V pinini aşar; ayrı 5 V 2 A besleme bu yüzden parça listesindedir.'] },
      { recap: ['İleri kinematik: açılar → uç. r = L₁·cos θ₁ + L₂·cos(θ₁+θ₂), h = H₀ + L₁·sin θ₁ + L₂·sin(θ₁+θ₂).', 'Ters kinematik: uç → açılar. Omuz–dirsek–bilek üçgenine kosinüs teoremi uygulanır.', '|cos θ₂| > 1 ise hedef çalışma alanının dışındadır; içerideyse dirsek yukarı ve aşağı iki çözüm vardır.', 'Taban açısı atan2(z, x) ile ayrı bulunur; soru düşey düzleme iner.', 'Kıskaç dik aşağı baktığı için bilek, uçtan L₃ kadar yukarıda hedeflenir.', 'Hareketi küçük adımlara böl: kol sallanmaz, küp kaymaz.'] },
      { check: [{ q: 'Kol tam uzanmışken (θ₂ = 0) bilek omuzdan en çok ne kadar uzağa gider?', a: `L₁ + L₂ = ${fmt(A4.L1 + A4.L2, 1)} cm. Bu, çalışma alanının dış sınırıdır; tam sınırda tek çözüm kalır.` }, { q: 'İleri kinematikte tek, ters kinematikte iki çözüm çıkmasının nedeni nedir?', a: 'Açılar verilince her uzvun yeri kesinleşir. Uç verilince ise üçgen, omuz–bilek doğrusunun iki yanına da kurulabilir: dirsek yukarı ya da aşağı.' }, { q: 'Hedef x = 0, z = 12 cm’de. Taban servosuna kaç derece yazılır?', a: 'φ = atan2(12, 0) = 90°; servo açısı 90 + 90 = 180°. Kol tam yana bakar.' }, { q: 'Kod neden doğrudan hedef açıyı yazmak yerine 25 ara adım kullanıyor?', a: 'Servo tek sıçramada en yüksek hızıyla döner, kol sallanır ve tutulan küp kayabilir. Ara adımlar hareketi yumuşatır; gerçekte besleme akımındaki ani darbeyi de azaltır.' }] },
    ],
    setup: () => project('Robot kol: ters'),
    setupText: 'Robot kol hazır: servolar taban 3, omuz 5, dirsek 6, kıskaç 9. Kod küplerin konumlarını biliyor ve ters kinematikle taşıyor.',
    world: { robot: 'arm' },
    steps: [
      { kind: 'calc', text: 'θ₁ = 90°, θ₂ = −90° (L₁ = 10,5, L₂ = 10). Uç tabandan kaç cm **uzakta** (r)?', unit: 'cm', answer: 10, tol: 0.02, why: 'r = 10,5·cos 90° + 10·cos 0° = 0 + 10 = 10 cm; h = 7,5 + 10,5 = 18 cm.' },
      { text: 'Robot dünyasında **Robot kol** sahnesini aç ve kodu çalıştır. Kol en az **bir küpü** hedef kutuya bıraksın.', check: () => onTrack('arm') && (robotStats()?.placed ?? 0) >= 1, why: 'Kod her küp için: üstüne git → in → kıskaç kapa → kalk → kutunun üstüne git → bırak.' },
      { kind: 'predict', text: 'Hedef tabandan **30 cm** uzakta (L₁ + L₂ = 20,5). Ters kinematik ne döner?', options: ['İki çözüm', 'Tek çözüm', 'Çözüm yok (erişilemez)', 'Sonsuz çözüm'], answer: 2, why: 'd > L₁ + L₂ → cos θ₂ < −1… aralık dışı: kol uzansa da yetişemez.' },
      { text: 'Görev tamamlansın: **tüm küpler** kutularda.', check: () => onTrack('arm') && !!robotStats()?.goal, why: 'Ters kinematik + adım adım hareket + kıskaç zamanlaması: endüstriyel “al-bırak” döngüsünün özü.' },
    ],
    quiz: [
      { q: 'İleri kinematik neyi hesaplar?', options: ['Açılardan uç konumunu', 'Konumdan açıları', 'Servo akımını', 'Kol ağırlığını'], answer: 0, explain: 'İleri: eklem açıları → uç; ters: uç → eklem açıları.' },
      { q: 'cos θ₂ = 1,3 çıktı. Anlamı?', options: ['Dirsek yukarı çözüm', 'Hedef erişilemez', 'Servo ters takılı', 'Hesap doğru'], answer: 1, explain: 'Kosinüs [−1, 1] dışında olamaz: hedef kolun çalışma alanı dışında.' },
    ],
    summary: ['İleri kinematik: açılar → (r, h) → (x, z).', 'Ters kinematik: kosinüs teoremi + atan2; erişilebilirlik kontrolü.', 'Servoları küçük adımlarla sür.'],
    further: 'Joystick ile robot kol projesini aç; elle bir küp taşı ve kodun ters kinematikle ne kadar daha hızlı olduğunu karşılaştır.',
  },

  // ------------------------------------------------------------------ 20.5 denge
  {
    id: 'l20-denge',
    level: 20,
    title: '20.5 Denge robotu (ters sarkaç)',
    tagline: 'Düşmek üzereyken altına koş',
    duration: '45 dk',
    parts: ['Arduino Uno', 'MPU6050', 'L298N', '2 × TT motor', '7,4 V pil'],
    goals: ['Ters sarkacın neden kararsız olduğunu anlamak', 'Eğim açısı ve açısal hızla PD kontrol kurmak', 'Robotu 30 s ayakta tutmak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Süpürgeyi avucunda dik tutmayı dene: düşmeye başladığı yöne elini kaçırırsın, hiç durmadan. Segway, tek tekerlekli elektrikli araçlar ve dikine inen roketler aynı problemi çözer. Kendi başına ayakta duramayan bir şeyi sürekli düzelterek ayakta tutmak, kontrol mühendisliğinin klasik sınavıdır.' },
      { h: 'Kararsız denge' },
      { p: 'Normal sarkaç aşağı asılıdır: itince geri döner (**kararlı**). Denge robotunun ağırlık merkezi tekerlek eksenin **üstündedir**: en küçük eğim yerçekimi torkunu büyütür, açı üstel olarak artar (**kararsız**). Robotun ayakta kalması için tekerlekler gövdenin **altına koşmalıdır**.' },
      { fig: sketch(`${ARROW_DEF}${ln([[20, 150], [250, 150]])}${circ(110, 128, 22)}${sym.dot(110, 128)}${ln([[110, 128], [110, 20]], true)}${ln([[110, 128], [150, 34]])}${sym.dot(140, 58)}${TL(148, 56, 'ağırlık merkezi')}${sym.arrow(140, 58, 140, 100)}${TL(146, 96, 'm·g')}${arc(110, 78, 50, 129, 82)}${T(124, 70, 'θ')}${sym.arrow(140, 142, 190, 142, 'tekerlek')}${TL(262, 60, 'eğim büyür →')}${TL(262, 78, 'tork büyür →')}${TL(262, 96, 'eğim daha hızlı')}${TL(262, 114, 'büyür')}`, 380, 164), caption: 'Ters sarkaç: ağırlık merkezi eksenin üstünde. Tekerlek, eğimin olduğu yöne koşarsa destek noktası ağırlık merkezinin altına geri gelir.' },
      { p: `Neden üstel? Küçük açılarda yerçekimi torku açıyla orantılıdır: açı iki katına çıkınca onu büyüten tork da iki katına çıkar. Büyümesi kendi büyüklüğüyle orantılı olan her şey üstel büyür (bileşik faiz gibi). Bu robotta tekerlekler hiç kıpırdamasa zaman sabiti τ ≈ ${fmt(B5_TAU, 2)} s’dir: devrilme başladıktan sonra eğim yaklaşık her ${fmt(B5_T2 * 1000, 0)} ms’de ikiye katlanır.` },
      { fig: plot({ series: [{ fn: (t) => B5_TH0 * Math.cosh(t / B5_TAU), color: '#f59e0b' }], x0: 0, x1: 0.36, y0: 0, y1: 50, xlabel: 'zaman (s)', ylabel: 'eğim (°)', hlines: [{ y: toDeg(BAL.fall), label: 'devrildi' }] }), caption: `${B5_TH0}° eğimle bırakılan gövdenin yaklaşık devrilme eğrisi (tekerlekler sabit varsayımıyla): üçte bir saniyede yere yatar.` },
      { h: 'Ölçüm: MPU6050' },
      { p: 'İvmeölçer yerçekimi yönünden **açıyı**, jiroskop **açısal hızı** verir. İvmeölçer titreşimde gürültülü, jiroskop zamanla kayar; **tamamlayıcı filtre** ikisini birleştirir: **açı = 0,98·(açı + ω·dt) + 0,02·ivme_açısı**. Kısa vadede jiroskoba güvenir (açıyı hızla ilerletir), her adımda sonucu ivmeölçere doğru %2 çeker; böylece jiroskobun kayması birikemez.' },
      { h: 'PD kontrol' },
      { p: '**u = Kp·açı + Kd·ω**. P, devrilme yönüne doğru sürer; D, açısal hıza karşı koyarak salınımı söndürür. Kp çok küçükse robot devrilir, çok büyükse titrer. Konumda kaymayı azaltmak için tekerlek hızından küçük bir terim eklenebilir: dersin kodu, robot ileri kayıyorsa hedef açıyı biraz geriye eğer.' },
      { fig: loopFig('hedef 0°', 'PD', 'motor + gövde', 'MPU6050', 'eğim', 'PWM'), caption: 'Denge döngüsü saniyede yüzlerce kez döner: eğimi ölç, PWM’i hesapla, tekerleği sür.' },
      { table: { head: ['Belirti', 'Neden', 'Çare'], rows: [['Yavaşça devriliyor', 'Kp düşük', 'Kp ↑'], ['Hızlı titreşim', 'Kp yüksek / Kd yüksek', 'Kd ↓ ya da Kp ↓'], ['Sallanarak devriliyor', 'Kd düşük', 'Kd ↑'], ['Bir yöne kayıp gidiyor', 'denge açısı kaymış', 'açı ofsetini düzelt']] } },
      { code: `mpu.update();
float aci = mpu.getAngleX() - hedef;   // + öne eğik
float hiz = mpu.getGyroX();            // °/s
float cikis = Kp * aci + Ki * toplam + Kd * hiz;
int pwm = constrain((int)cikis, -255, 255);
motorlar(pwm, pwm);
delay(4);                              // ~200 tur/s` },
      { box: 'warn', text: 'Kontrol döngüsü hızlı ve **düzenli** olmalı (≥ 100 Hz). `delay(100)` gibi uzun beklemeler denge robotunu kesinlikle devirir: o sürede eğim katlanarak büyür ve motorların kurtaramayacağı açıya ulaşır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ne kadar vaktin var?', q: `Gövde ${B5_TH0}° eğimle, hiç düzeltme yapılmadan bırakılıyor. Zaman sabiti τ ≈ ${fmt(B5_TAU, 2)} s ise ${fmt(B5_T, 1)} s sonra eğim yaklaşık kaç derece olur?`, given: [`θ₀ = ${B5_TH0}°`, `τ ≈ ${fmt(B5_TAU, 3)} s`, 'θ(t) ≈ θ₀ · cosh(t / τ)'], steps: [`t / τ = ${fmt(B5_T, 1)} / ${fmt(B5_TAU, 3)} ≈ ${fmt(B5_T / B5_TAU)}.`, `cosh(${fmt(B5_T / B5_TAU)}) = (e^${fmt(B5_T / B5_TAU)} + e^−${fmt(B5_T / B5_TAU)}) / 2 ≈ ${fmt(Math.cosh(B5_T / B5_TAU))}.`, `θ ≈ ${B5_TH0} · ${fmt(Math.cosh(B5_T / B5_TAU))} ≈ ${fmt(B5_TH, 0)}°.`], result: `Yaklaşık ${fmt(B5_TH, 0)}°: robot ${fmt(B5_T, 1)} saniyede kurtarılamaz hâle gelir. Denetleyicinin milisaniyeler içinde tepki vermesi bu yüzden şarttır.`, verify: [B5_TH, 28.7, 0.02] } },
      { example: { title: 'Örnek 2: PD çıkışı', q: `Kp = ${B5_KP}, Kd = ${B5_KD} (integral ihmal). Robot ${B5_ANG}° öne eğik ve ${B5_RATE} °/s hızla öne devriliyor. Motorlara kaç PWM gider? Aynı eğimde geriye doğru ${B5_RATE} °/s ile toparlanıyor olsaydı?`, given: [`açı = ${B5_ANG}°`, `ω = ±${B5_RATE} °/s`], steps: [`P terimi: ${B5_KP} · ${B5_ANG} = ${B5_KP * B5_ANG}.`, `D terimi (devrilirken): ${B5_KD} · ${B5_RATE} = ${B5_KD * B5_RATE}. Toplam: ${B5_OUT} PWM.`, `Toparlanırken ω = −${B5_RATE}: ${B5_KP * B5_ANG} − ${B5_KD * B5_RATE} = ${B5_KP * B5_ANG - B5_KD * B5_RATE} PWM.`], result: `Devrilirken ${B5_OUT}, toparlanırken ${B5_KP * B5_ANG - B5_KD * B5_RATE} PWM. Aynı açıda D terimi çıkışı gidişe göre değiştirir: kötüleşirken sert, düzelirken yumuşak sürer; hedefi aşmayı böyle önler.`, verify: [B5_OUT, 210, 0] } },
      { example: { title: 'Örnek 3: tamamlayıcı filtre adımı', q: `Önceki açı ${fmt(B5_PREV, 1)}°, jiroskop ${fmt(B5_GYRO, 0)} °/s, dt = ${fmt(B5_DT, 3)} s, ivmeölçer açısı ${fmt(B5_ACC, 1)}°. Katsayılar 0,98 / 0,02. Yeni açı kaç? Filtre ivmeölçere yaklaşık ne kadar sürede uyar?`, given: ['açı = 0,98 · (açı + ω·dt) + 0,02 · ivme_açısı'], steps: [`Jiroskop adımı: ${fmt(B5_PREV, 1)} + (${fmt(B5_GYRO, 0)}) · ${fmt(B5_DT, 3)} = ${fmt(B5_PREV + B5_GYRO * B5_DT, 1)}°.`, `Harmanla: 0,98 · ${fmt(B5_PREV + B5_GYRO * B5_DT, 1)} + 0,02 · ${fmt(B5_ACC, 1)} = ${fmt(B5_A * (B5_PREV + B5_GYRO * B5_DT), 3)} + ${fmt((1 - B5_A) * B5_ACC, 2)} = ${fmt(B5_NEW, 3)}°.`, `Zaman sabiti: 0,98 · dt / 0,02 = ${fmt(B5_FTAU, 3)} s.`], result: `Yeni açı ≈ ${fmt(B5_NEW, 2)}°. Filtre ivmeölçere ≈ ${fmt(B5_FTAU, 2)} s’lik bir gecikmeyle uyar: bundan hızlı sarsıntıları yok sayar, bundan yavaş kaymayı düzeltir.`, verify: [B5_NEW, 3.892, 0.001] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'İşareti ters kurmak: robot öne eğilirken tekerlek geriye giderse düzeltme devrilmeyi hızlandırır. Önce küçük bir Kp ile robotu elinle eğ; tekerlekler eğdiğin yöne koşmalı.' },
      { box: 'mistake', text: 'Döngüye `Serial.print` doldurmak. 9600 baud’da her satır milisaniyeler alır, döngü yavaşlar ve düzensizleşir. Denge kodunda ya hızlı baud kullan ya da yalnızca arada bir yazdır.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde `getAngleX()` gövdenin gerçek eğimini 0,1° çözünürlükle doğrudan verir; ivmeölçer gürültüsü, jiroskop kayması ve tamamlayıcı filtrenin kendisi **modellenmez**. Filtre gerçek MPU6050 için gereklidir.', `Gövde ${fmt(toDeg(BAL.fall), 0)}°’yi geçince devrilmiş sayılır ve yerde kalır; kod da 45°’den sonra motorları keser.`, 'Motorun ölü bölgesi ve geri EMF’si modellenir: çok küçük PWM tekerleği kıpırdatmaz, bu yüzden robot tam dik durmaz, küçük salınımlarla dengede kalır.', 'Dişli boşluğu, pilin zayıflaması ve zeminin pürüzü modellenmez; gerçek robotta kazançlar genelde yeniden ayarlanır.'] },
      { recap: ['Ters sarkaç kararsızdır: eğim, kendisini büyüten torku da büyütür ve üstel artar.', 'Çare, tekerlekleri eğimin olduğu yöne sürüp desteği ağırlık merkezinin altına getirmektir.', 'Açı ölçümü: jiroskop kısa vadede, ivmeölçer uzun vadede güvenilir; tamamlayıcı filtre ikisini harmanlar.', 'u = Kp·açı + Kd·ω: P devrilmeye karşı koşar, D açısal hızı söndürür.', 'Döngü hızlı ve düzenli olmalı; uzun bekleme robotu devirir.'] },
      { check: [{ q: 'Ağırlık merkezini daha yukarı taşırsan (uzun gövde) robotu dengelemek kolaylaşır mı?', a: 'Genelde evet. Uzun sarkaç daha yavaş devrilir (zaman sabiti büyür), denetleyiciye daha çok zaman kalır. Uzun süpürgeyi avuçta tutmak kısa kalemi tutmaktan kolaydır.' }, { q: 'Yalnızca ivmeölçerle açı ölçsen ne olur?', a: 'Robot her hızlanıp yavaşladığında ivmeölçer bu ivmeyi de eğim sanar; açı sıçrar ve motorlar titrer. Jiroskop kısa vadeli doğruluğu sağlar.' }, { q: 'Kd = 0 iken robot neden giderek büyüyen salınımla devrilir?', a: 'P yalnızca açıya bakar. Robot dik konuma vardığında hâlâ hızlıdır, öbür yana taşar; her seferinde biraz daha fazla. Sönümü D terimi sağlar.' }, { q: 'Hedef açıyı 0 yerine +1° yaparsan robot ne yapar?', a: 'Dengeyi 1° öne eğik konumda arar; bunu korumak için tekerlekler sürekli ileri koşmalıdır. Robot ileri yürür. Denge robotları böyle sürülür.' }] },
    ],
    setup: () => withProjectCode('Denge robotu', BAL_STUB),
    setupText: 'Denge robotu hazır: MPU6050 I2C’de, motorlar L298N’de. Kodun PID çatısı var ama **Kp = Kd = 0**: robot devrilir.',
    world: { robot: 'balance' },
    steps: [
      { text: 'Robot dünyasında **Denge** sahnesini aç ve başlat. Kazançlar sıfır: robot devrilecek.', check: () => onTrack('balance') && !!robotStats()?.fallen, why: 'u = 0: hiçbir düzeltme yok, yerçekimi torku eğimi büyütür.' },
      { kind: 'predict', text: 'Yalnızca Kp verirsen (Kd = 0) ne olur?', options: ['Kusursuz durur', 'Giderek büyüyen salınımla devrilir', 'Hiç hareket etmez', 'Geri geri gider'], answer: 1, why: 'Sönüm olmadan her düzeltme hedefi aşar; salınım büyür.' },
      { text: '**Kod görevi:** Kp ve Kd’yi ayarla; robot **30 saniye** devrilmeden dursun.', code: true, solution: ROBOT_CODE.balance, check: (x) => onTrack('balance') && (robotStats()?.upright ?? 0) >= 30 && !robotStats()?.fallen && noError(x), why: 'P devrilmeye karşı koşar, D açısal hızı söndürür: gövde dikey çevresinde küçük salınımlarla kalır.' },
      { kind: 'calc', text: 'Tamamlayıcı filtre: önceki açı **2,0°**, jiroskop **10 °/s**, dt = **0,01 s**, ivmeölçer açısı **3,0°**. Yeni açı? (0,98 / 0,02)', unit: '°', answer: 2.118, tol: 0.01, why: '0,98·(2,0 + 10·0,01) + 0,02·3,0 = 2,058 + 0,06 = 2,118°. Jiroskop kısa vadeyi, ivmeölçer uzun vadeyi taşır.' },
    ],
    quiz: [
      { q: 'Denge robotu neden kendi başına durmaz?', options: ['Ağırlık merkezi tekerlek ekseninin üstünde: kararsız', 'Motorlar zayıf', 'MPU yanlış', 'Pil ağır'], answer: 0, explain: 'Ters sarkaç: küçük eğimi yerçekimi büyütür.' },
      { q: 'Tamamlayıcı filtre neyi birleştirir?', options: ['İki motoru', 'Jiroskop (kısa vade) ve ivmeölçer (uzun vade)', 'PWM ve yön', 'P ve D'], answer: 1, explain: 'Jiroskop kısa sürede doğru ama kayar; ivmeölçer uzun vadede doğru ama gürültülü.' },
    ],
    summary: ['Ters sarkaç kararsızdır: tekerlekler altına koşmalı.', 'Açı: tamamlayıcı filtre (0,98 jiro + 0,02 ivme).', 'u = Kp·açı + Kd·ω; hızlı ve düzenli döngü şart.'],
    further: 'Robotun 1 m ileri gidip geri dönmesi için hedef açıyı küçük bir eğim (ör. 1–2°) yap: denge robotları böyle yürür.',
  },

  // ------------------------------------------------------------------ 20.6 sumo
  {
    id: 'l20-sumo',
    level: 20,
    title: '20.6 Sumo stratejisi',
    tagline: 'Ara → saldır → kenardan kaç',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000 (kenar)', 'HC-SR04 (rakip)'],
    goals: ['Sumo kurallarını ve fiziğini (sürtünme, kütle, itiş) bilmek', 'Durum makinesiyle strateji yazmak', 'Rakibi 2 raunt yenmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Sumo, robot yarışmalarının en kalabalık dalıdır, çünkü kuralı basit ama iyi yapması zordur. Aynı anda üç şeyi doğru kurman gerekir: itişin **fiziği**, sensörlerin **önceliği** ve kararların **sırası**. Burada öğrendiğin “önce güvenlik, sonra görev” düzeni, merdivenden düşmemesi gereken robot süpürgeden depo robotuna kadar her yerde geçerlidir.' },
      { h: 'Ring ve kurallar' },
      { p: 'Mini sumo: **77 cm** çaplı siyah ring, kenarında **beyaz** şerit. Robotlar en fazla 10 × 10 cm ve **500 g**. Ringin dışına ilk çıkan (ya da itilen) raundu kaybeder. 3 rauntta 2 alan kazanır.' },
      { box: 'note', text: `Robot dünyasındaki ring gerçek mini sumo ringinden büyüktür: yarıçapı ${SUMO.ring} cm, beyaz kenar bandı ${SUMO.edge} cm’dir. Raunt ${SUMO.roundTime} saniyede bitmezse berabere sayılır.` },
      { h: 'İtişmenin fiziği' },
      { p: 'İki robot burun buruna itiştiğinde kazanan, yere daha çok **sürtünme kuvveti** (F = μ·m·g) aktarandır. Burada μ lastik ile zemin arasındaki **sürtünme katsayısı**, m·g robotun ağırlığıdır. Tekerlek yeri geriye iter, yer robotu ileri iter; yerin verebileceği en büyük itiş bu sınırdır. Kütle ve lastik tutuşu belirleyicidir; motor torku tekerleği kaydıracak kadar fazlaysa fazlası boşa gider. Rampalı (eğik) ön kalkan rakibi hafifçe kaldırıp onun sürtünmesini azaltır.' },
      { fig: sketch(`${ARROW_DEF}${ln([[20, 120], [360, 120]])}${sym.box(140, 92, 90, 44, 'senin robot')}${sym.box(240, 92, 90, 44, 'rakip')}${circ(115, 114, 6)}${circ(165, 114, 6)}${circ(215, 114, 6)}${circ(265, 114, 6)}${sym.arrow(40, 92, 92, 92, 'itiş')}${sym.arrow(340, 92, 288, 92, 'itiş')}${sym.arrow(140, 68, 140, 30)}${TL(148, 44, 'N (zeminin tepkisi)')}${sym.arrow(125, 136, 75, 136)}${TL(20, 152, 'tekerlek yeri geriye iter: en çok μ·N')}`, 380, 160), caption: 'İtişmede iki robot da yere tutunarak iter. Yere aktarabildiği kuvvet büyük olan ilerler.' },
      { p: 'Dikkat: ağırlığın tamamı tahrik tekerleklerine binmez; bir kısmı sarhoş tekerdedir ve o kısım itişe katkı vermez. Bu yüzden pili ve ağır parçaları tahrik tekerleklerinin üstüne koymak, robotu ağırlaştırmadan itişi artırır.' },
      { h: 'Durum makinesi' },
      { p: '**Durum makinesi**, robotun o anda hangi işi yaptığını (durum) ve hangi olayda başka işe geçeceğini (geçiş) yazmanın düzenli yoludur.' },
      { table: { head: ['Durum', 'Ne yapar', 'Geçiş'], rows: [['ARA', 'Yerinde dön', `sonar < ${S6_SONAR} cm → SALDIR`], ['SALDIR', 'Tam gaz ileri', 'rakip kayboldu → ARA'], ['KAÇ', 'Geri + dön', 'kenar sensörü beyaz → (her durumdan) KAÇ']] } },
      { fig: fsmFig(['ARA', 'SALDIR', 'KAÇ'], [`sonar < ${S6_SONAR}`, 'kenar beyaz'], 'geri çekil, dön, yeniden ARA'), caption: 'Üç durum. KAÇ’a ARA’dan da geçilir: kenar her durumda önce denetlenir.' },
      { p: '**Kenar kontrolü önceliklidir**: her döngüde önce TCRT5000’lere bakılır. Beyaz görülürse rakip ne kadar yakın olursa olsun önce geri çekilinir.' },
      { code: `if (kenarSol || kenarSag) {       // 1) önce ringde kal
  motorlar(-220, -220); delay(220);
  if (kenarSol) motorlar(200, -200); else motorlar(-200, 200);
  delay(260);
  return;
}
long d = mesafe(TRIG, ECHO);
if (d < 70) motorlar(255, 255);   // 2) rakip önde: it
else        motorlar(150, -150);  // 3) yerinde dönerek ara` },
      { box: 'tip', text: 'Raunt başında 5 s bekleme kuralı vardır (gerçekte). Robot dünyası raunt arası robotları yeniden dizer; HUD’da skor ve durum görünür.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: yere aktarılabilen itiş', q: `Robot dünyasındaki araba ${fmt(BODY.mass, 2)} kg, lastik–zemin sürtünmesi μ = ${fmt(BODY.mu, 1)} ve ağırlığın %${fmt(BODY.driveShare * 100, 0)}’i tahrik tekerleklerinde. Robot en çok kaç N itebilir?`, given: [`m = ${fmt(BODY.mass, 2)} kg`, `μ = ${fmt(BODY.mu, 1)}`, 'g = 9,81 m/s²'], steps: [`Tahrik tekerleklerindeki yük: ${fmt(BODY.mass, 2)} · 9,81 · ${fmt(BODY.driveShare, 1)} ≈ ${fmt(S6_N)} N.`, `En büyük itiş: μ · N = ${fmt(BODY.mu, 1)} · ${fmt(S6_N)} ≈ ${fmt(S6_FMAX)} N.`], result: `≈ ${fmt(S6_FMAX, 1)} N. Ağırlığın tamamı tahrik tekerleklerinde olsaydı ${fmt(BODY.mu * BODY.mass * G, 1)} N olurdu.`, verify: [S6_FMAX, 2.68, 0.01] } },
      { example: { title: 'Örnek 2: motorlar bu sınırı aşar mı?', q: `Tam PWM’de, robot rakibe dayanmış ve tekerlekler neredeyse dururken iki motor birlikte kaç N üretir? Örnek 1’deki sınırla karşılaştır. (Devre direnci ${fmt(R_LOOP, 1)} Ω, tekerlekte Kt = ${fmt(KT_OUT, 3)} N·m/A, dişli sürtünmesi ${fmt(TT.gear * TT.tauF, 3)} N·m.)`, given: [`V = ${fmt(VBAT, 1)} V`, `r = ${fmt(WHEEL_R, 1)} cm`], steps: [`Kilitli akım: ${fmt(VBAT, 1)} / ${fmt(R_LOOP, 1)} ≈ ${fmt(S6_ISTALL)} A.`, `Tekerlek torku: ${fmt(KT_OUT, 3)} · ${fmt(S6_ISTALL)} − ${fmt(TT.gear * TT.tauF, 3)} ≈ ${fmt(S6_TAU, 3)} N·m.`, `İki tekerleğin kuvveti: 2 · ${fmt(S6_TAU, 3)} / ${fmt(BODY.wheelR, 3)} ≈ ${fmt(S6_FMOT, 1)} N.`], result: `Motorlar ≈ ${fmt(S6_FMOT, 1)} N verebilir ama yer en çok ${fmt(S6_FMAX, 1)} N taşır: tekerlekler kayar. Bu robotta sınırı motor değil **tutuş** belirler; daha güçlü motor değil, daha çok ağırlık ve daha iyi lastik kazandırır.`, verify: [S6_FMOT, 4.86, 0.02] } },
      { example: { title: 'Örnek 3: ağırlık eklemek ne kazandırır?', q: `Aynı robotu kural sınırı olan ${fmt(S6_M2, 1)} kg’a çıkarırsan (dağılım aynı) itiş sınırı ne olur? Motorlar yine yeter mi?`, given: [`m = ${fmt(S6_M2, 1)} kg`, `μ = ${fmt(BODY.mu, 1)}, pay %${fmt(BODY.driveShare * 100, 0)}`], steps: [`Yeni sınır: ${fmt(BODY.mu, 1)} · ${fmt(S6_M2, 1)} · 9,81 · ${fmt(BODY.driveShare, 1)} ≈ ${fmt(S6_F2)} N.`, `Artış: ${fmt(S6_F2)} / ${fmt(S6_FMAX)} ≈ ${fmt(S6_F2 / S6_FMAX)} kat.`, `Motor kuvveti ${fmt(S6_FMOT, 1)} N > ${fmt(S6_F2, 1)} N: hâlâ yeter.`], result: `İtiş ≈ ${fmt(S6_F2, 1)} N’a çıkar (%${fmt((S6_F2 / S6_FMAX - 1) * 100, 0)} artış). Kütle sınırına kadar ağırlık eklemek, sumoda en ucuz güçlendirmedir.`, verify: [S6_F2, 3.53, 0.01] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Kenarı görünce yalnızca dönmek. Robotun ataleti onu dönerken de ileri taşır ve şeridin dışına çıkarır. Önce geri çekil, sonra dön.' },
      { box: 'mistake', text: 'Sonar eşiğini çok uzun seçmek. Gerçek yarışmada sonar ringin dışındaki hakemi ya da seyirciyi de görür; robot boşluğa saldırır ve kendi kendine dışarı çıkar. Eşik, rakibin ring içinde olabileceği uzaklığı geçmemeli.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: [`Rakip, kural tabanlı sabit bir robottur (${fmt(SUMO.oppMass, 1)} kg): kenara yaklaşınca kaçar, seni görüş konisinde bulursa saldırır, yoksa dönerek arar. Zorluk düzeyi hızını ve çekişini değiştirir.`, 'Çarpışma tam plastik modellenir: robotlar birbirinden sekmez, birlikte hareket eder. Kalkanın rakibi kaldırması, devrilme ve tekerleğin havaya kalkması **modellenmez**.', 'Lastik kayması modellenir: Örnek 2’deki gibi fazla tork tekerleği kaydırır, itişi artırmaz.', 'Gerçek yarışmada başlatma modülü, 5 s bekleme ve hakem kuralları vardır; dersin kodu yalnızca 0,5 s bekler.'] },
      { recap: ['İtiş sınırı sürtünmedir: F = μ · (tahrik tekerleklerindeki yük). Fazla tork tekerleği kaydırır.', 'Kütleyi sınıra kadar artır, ağırlığı tahrik tekerleklerine yığ, tutuşu iyi lastik seç.', 'Strateji bir durum makinesidir: ARA → SALDIR, kenar görülünce her durumdan KAÇ.', 'Kenar denetimi döngünün ilk işidir; güvenlik koşulu stratejiden önce gelir.', 'Kaçışta önce geri çekil, sonra dön.'] },
      { check: [{ q: 'İki robotun motorları ve lastikleri aynı, biri 400 g, öbürü 500 g. Burun buruna itişmede kim kazanır, neden?', a: '500 g olan. Sürtünme sınırı kütleyle orantılıdır; ağır robot yere %25 daha fazla kuvvet aktarır.' }, { q: 'Lastikleri alkolle silmek neden işe yarar?', a: 'Toz, lastik ile zemin arasındaki sürtünme katsayısını düşürür. Temiz lastikte μ, dolayısıyla itiş sınırı büyür.' }, { q: 'Koddaki `return` satırı kaçıştan sonra neden var?', a: 'Döngünün geri kalanını (sonar ve saldırı) atlayıp baştan başlamak için. Böylece bir sonraki turda yine önce kenar denetlenir.' }, { q: 'Rakip tam yandan geliyorsa öndeki tek sonar onu görür mü? Ne yaparsın?', a: 'Göremez; sonar yalnızca öndeki dar bir koniyi tarar. ARA durumunda yerinde dönmek bu yüzden gerekir; yanlara ek sensör koymak tepkiyi hızlandırır.' }] },
    ],
    setup: () => project('Mini sumo'),
    setupText: 'Sumo robotu hazır: kenar sensörleri pin 2 ve 3, HC-SR04 TRIG 11 / ECHO 12. Kod ara–saldır–kaç durum makinesi.',
    world: { robot: 'sumo' },
    steps: [
      { kind: 'calc', text: 'Robot **0,5 kg**, lastik–ring sürtünmesi μ = **0,8**. Yere aktarabileceği en büyük itiş kuvveti kaç N? (g = 9,81)', unit: 'N', answer: 3.92, tol: 0.03, why: 'F = μ·m·g = 0,8 · 0,5 · 9,81 ≈ 3,9 N. Motorlar daha fazlasını verse tekerlek kayar.' },
      { text: 'Robot dünyasında **Sumo ringi**ni aç ve başlat. Robotun en az **bir raunt** kazansın.', check: () => onTrack('sumo') && (robotStats()?.sumo?.wins ?? 0) >= 1, why: 'Ara → rakibi sonarla bul → tam gaz it; kenara gelince geri çekil.' },
      { kind: 'predict', text: 'Kodda kenar kontrolünü **saldırı kontrolünden sonra** yaparsan ne olur?', options: ['Daha çok kazanır', 'Rakibi iterken kendisi de ringden çıkabilir', 'Fark etmez', 'Rakibi göremez'], answer: 1, why: 'Saldırı durumunda kenar görülse bile tam gaz devam eder: iki robot birlikte düşer, ilk dokunan kaybeder.' },
      { text: 'Maçı kazan: **2 raunt**.', check: () => onTrack('sumo') && (robotStats()?.sumo?.wins ?? 0) >= 2, why: 'Strateji + kenar önceliği + itiş fiziği.' },
    ],
    quiz: [
      { q: 'Sumoda kenar sensörü kontrolü neden en önce yapılır?', options: ['Daha hızlı olduğu için', 'Ringden çıkmak raundu kaybettirir; her durumdan önemli', 'Sonar yavaş olduğu için', 'Kural gereği'], answer: 1, explain: 'Güvenlik koşulu her zaman stratejinin önündedir.' },
      { q: 'İtişmede kazananı en çok ne belirler?', options: ['LED sayısı', 'Yere aktarılan sürtünme kuvveti (μ·m·g)', 'Kodun uzunluğu', 'Sonar menzili'], answer: 1, explain: 'Tekerlek kaymadıkça itiş = sürtünme sınırına kadar motor kuvveti.' },
    ],
    summary: ['F_max = μ·m·g: kütle ve lastik kazanır.', 'Ara → saldır → kaç durum makinesi.', 'Kenar kontrolü her şeyden önce.'],
    further: 'Robot dünyasında rakip seviyesini **zor** yap. Arama yönünü rakibin son görüldüğü yöne çevirmek kazanma oranını artırıyor mu?',
  },

  // ------------------------------------------------------------------ 20.7 çizgi labirenti
  {
    id: 'l20-labirent',
    level: 20,
    title: '20.7 Çizgi labirenti ve karar verme',
    tagline: 'Kavşağı tanı, kuralı uygula, çıkmazdan dön',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', "5'li analog çizgi sensörü"],
    goals: ['Sensör desenlerinden kavşak türünü (T, +, köşe, çıkmaz) tanımak', 'Sol el kuralını durum makinesi olarak kodlamak', 'Sensör–tekerlek uzaklığını hesaba katarak dönmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Çizgi izlemek refleks, labirent çözmek **karardır**. Depodaki taşıyıcı robot yerdeki şeritleri izler ama kavşağa gelince hangi rafa döneceğini bilmek zorundadır. Bu derste robotun ilk kez “şimdi ne yapmalıyım?” sorusunu soruyor: sensör desenini bir duruma çeviriyor, durumdan bir karar çıkarıyor.' },
      { h: 'Kavşaklar sensörde nasıl görünür?' },
      { p: '5’li dizinin ortası (S3) çizgiyi izlerken kenar sensörleri (S1 solda, S5 sağda) yalnızca **yan bir yol** gelince siyah görür. Ortası da siyahken S1 siyahsa solda yol var; S5 siyahsa sağda. Kavşağı geçince ortası hâlâ siyahsa **düz** yol da vardır. Hiçbir sensör siyah değilse **çıkmaz yol**.' },
      { p: `Analog okuma önce bir **eşikle** ikiye ayrılır: beyaz ~100, siyah ~900 verdiğinden ortadaki ${L7_TH} iyi bir sınırdır. Eşiğin üstü “siyah” (■), altı “beyaz” (□) sayılır.` },
      { table: { head: ['Desen (S1…S5)', 'Anlamı'], rows: [['□□■□□', 'Düz çizgi: izle'], ['■■■□□', 'Solda yol (sol köşe ya da sol T)'], ['□□■■■', 'Sağda yol'], ['■■■■■', 'T ya da + kavşak'], ['□□□□□', 'Çıkmaz (ya da bitiş/boşluk)']] } },
      { fig: sketch(`<rect class="sk-d" x="181" y="60" width="18" height="100" opacity="0.5"/><rect class="sk-d" x="60" y="60" width="130" height="18" opacity="0.5"/>${[0, 1, 2, 3, 4].map((i) => `${circ(126 + i * 32, 69, 8)}${T(126 + i * 32, 48, `S${i + 1}`)}`).join('')}${sym.dot(126, 69)}${sym.dot(158, 69)}${sym.dot(190, 69)}${TL(270, 60, 'desen: ■■■□□')}${TL(270, 80, 'solda yol var')}${TL(270, 100, 'düz yol yok')}${TL(270, 120, '→ sol köşe')}${TL(206, 150, 'geldiğin çizgi')}`, 380, 166), caption: 'Sol köşe: dizinin sol yarısı ve ortası siyah. Robot biraz daha ilerleyince tüm sensörler beyaza düşerse düz yol yoktur.' },
      { box: 'mistake', text: 'Robot çizgide hafifçe salınırken bir kenar sensörü tek başına siyah görebilir. Kavşak saymak için **ortası da** siyah olmalı; yoksa robot her salınımda “kavşak” sanar.' },
      { h: 'Sensör tekerleklerden önde' },
      { p: `Dizi, tekerlek ekseninin **${L7_D} cm önünde**. Kavşağı gördüğün anda dönersen robot yolun ${L7_D} cm gerisinde döner ve yeni yolu ıskalar, çünkü iki tekerlekli robot tekerlek ekseninin ortası çevresinde döner. Önce **t = d / v** kadar ileri git (${L7_D} cm, 35 cm/s → ~0,26 s), sonra yerinde dön; dönüşü, ortadaki sensör yeni çizgiyi bulunca bitir.` },
      { h: 'Sol el kuralı' },
      { p: 'Sol elini duvara (çizgiye) koyup yürüyen biri, labirentte **döngü yoksa** mutlaka çıkışa varır: el hiç ayrılmadığı için her dalın iki yanından da geçilir. Kavşakta öncelik: **sol > düz > sağ**; çıkmazda **geri dön**. Robotun kararları kısa bir durum makinesidir: İZLE → (kavşak) → İLERLE → KARAR → DÖN → İZLE.' },
      { fig: fsmFig(['İZLE', 'İLERLE', 'KARAR', 'DÖN'], ['kavşak', `${L7_D} cm`, 'yön'], 'orta sensör çizgiyi buldu → İZLE'), caption: 'Labirent robotunun durum makinesi. KARAR “düz” çıkarsa DÖN atlanır, doğrudan İZLE’ye dönülür.' },
      { code: `if ((sb[0] || sb[4]) && sb[2]) {      // kavşak
  bool sol = sb[0], sag = sb[4];
  motorlar(HIZ, HIZ);                 // tekerlekler kavşağa gelsin
  unsigned long t0 = millis();
  while (millis() - t0 < 260) {       // bu sırada yan yolları not et
    oku();
    if (sb[0]) sol = true;
    if (sb[4]) sag = true;
  }
  oku();
  bool duz = sb[1] || sb[2] || sb[3];
  if (sol) don(-1);                   // sol > düz > sağ
  else if (!duz && sag) don(1);
}` },
      { box: 'tip', text: 'Robot dünyasında **📈 Telemetri**’yi aç: kavşakta sol/sağ motor gerilimlerinin ters işaretli olduğu yerler dönüşlerdir; çizgi konumu grafiği izlemenin ne kadar düzgün olduğunu gösterir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: bu bir kavşak mı?', q: `analogRead değerleri [${L7_ADC.join(', ')}], eşik ${L7_TH}. Desen nedir, kod bunu kavşak sayar mı?`, given: ['kavşak koşulu: (S1 ya da S5 siyah) ve S3 siyah'], steps: [`Eşikle karşılaştır: [${L7_BITS.map((b) => (b ? '■' : '□')).join('')}].`, 'S3 siyah: robot çizginin üstünde.', 'S1 ve S5 beyaz: yan yol görünmüyor.'], result: 'Kavşak değil. Üç orta sensörün birden siyah olması kalın bir çizgi ya da çizgiye hafif çapraz duruş demektir; robot izlemeye devam eder.', verify: [L7_BITS[0] + L7_BITS[4], 0, 0] } },
      { example: { title: 'Örnek 2: ne kadar ilerlemeli?', q: `Robotu daha yavaş, ${L7_V2} cm/s ile sürüyorsun. Tekerleklerin kavşağa gelmesi için kaç milisaniye ilerlemelisin? Koddaki 260 ms’yi değiştirmezsen ne olur?`, given: [`d = ${L7_D} cm`, `v = ${L7_V2} cm/s`], steps: [`t = d / v = ${L7_D} / ${L7_V2} = ${fmt(L7_T2)} s = ${fmt(L7_T2 * 1000, 0)} ms.`, `260 ms’de alınan yol: ${L7_V2} · 0,26 = ${fmt(L7_V2 * 0.26, 1)} cm.`, `Eksik: ${L7_D} − ${fmt(L7_V2 * 0.26, 1)} = ${fmt(L7_D - L7_V2 * 0.26, 1)} cm.`], result: `${fmt(L7_T2 * 1000, 0)} ms gerekir. Süreyi değiştirmezsen robot kavşağın ${fmt(L7_D - L7_V2 * 0.26, 1)} cm gerisinde döner; dönüş çizgiyi yine bulabilir ama robot yeni yola çapraz girer. Hızı değiştirdiğinde bu süreyi de güncelle.`, verify: [L7_T2, 0.36, 0.001] } },
      { example: { title: 'Örnek 3: çıkmazı yoldan sil', q: `İlk turda robot bir kavşakta sola döndü (L), çıkmaza girip geri döndü (B), aynı kavşağa gelince düz gitti (S). Kısa yolda bu üç karar tek bir karara iner. Hangisi?`, given: ['açılar: L = 270°, S = 0°, R = 90°, B = 180° (sağa doğru ölçülür)'], steps: [`Topla: ${L7_SEQ.map((k) => L7_ANG[k]).join(' + ')} = ${L7_SEQ.reduce((s, k) => s + L7_ANG[k], 0)}°.`, `360’a göre kalan: ${L7_SUM}°.`, `${L7_SUM}° hangi karar? ${L7_RES} (sağ).`], result: `L B S = ${L7_RES}: o kavşakta doğrudan sağa dönmek, çıkmaza girip çıkmakla aynı yere götürür. Her “B” bu yolla silinince geriye en kısa yol kalır.`, verify: [L7_SUM, 90, 0] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Dönüşe başlar başlamaz orta sensöre bakmak. Robot hâlâ **geldiği** çizginin üstündedir; sensör hemen “buldum” der ve robot hiç dönmez. Önce kısa bir süre kör dön (kodda 220 ms), çizgiden çık, sonra yeni çizgiyi ara.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde beş sensör özdeş ve gürültüsüzdür; sabit 500 eşiği her zaman çalışır. Gerçekte zemine, ışığa ve sensöre göre eşiği ölçerek belirlemen gerekir.', 'Pil gerilimi simülatörde sabittir: 260 ms hep aynı yolu verir. Gerçek robotta pil zayıfladıkça aynı süre daha kısa yol demektir; enkoderle mesafe ölçmek bu yüzden daha güvenilirdir.', 'Çizgi kenarının bulanıklığı modellenir: sensör çizginin kenarındayken ara bir değer okur.', 'Sol el kuralı yalnızca döngüsüz (ağaç biçimli) labirentte çıkışı garanti eder; dersin pisti böyledir.'] },
      { recap: ['Analog okumalar eşikle siyah/beyaza çevrilir; desen kavşağın türünü söyler.', 'Kavşak = orta sensör siyah ve en az bir kenar sensörü siyah. Hepsi beyazsa çıkmaz.', `Dizi tekerleklerin ${L7_D} cm önünde: önce t = d / v kadar ilerle, sonra dön.`, 'Dönüş süreyle değil, orta sensör yeni çizgiyi bulunca biter.', 'Sol el kuralı: sol > düz > sağ, çıkmazda geri. Döngüsüz labirentte çıkışı bulur.', 'Kararları kaydedip “B” içeren üçlüleri sadeleştirmek kısa yolu verir.'] },
      { check: [{ q: 'Desen □□■■■ ve biraz ilerleyince □□■□□ oldu. Hangi yollar var, sol el kuralı ne der?', a: 'Sağda ve düzde yol var, solda yok. Öncelik sol > düz > sağ olduğundan robot düz gider.' }, { q: 'Sağ el kuralı kullansaydın aynı labirent çözülür müydü?', a: 'Evet, döngüsüz labirentte ikisi de çıkışı bulur; yalnızca gezilen yol ve süre değişir. Öncelik sağ > düz > sol olur.' }, { q: 'Robot kavşakta dönüyor ama yeni çizgiyi geçip 180° dönüyor. Olası neden?', a: 'Dönüş hızı fazla: sensör çizgiyi iki okuma arasında atlıyor ya da motor durana kadar atalet çizgiyi geçiriyor. Dönüş PWM’ini düşür ya da çizgiyi görünce kısa ters fren ver.' }, { q: 'R B L üçlüsü neye sadeleşir?', a: '90 + 180 + 270 = 540; 360’a göre kalan 180°: B. O kavşakta geri dönülür.' }] },
    ],
    setup: () => withProjectCode('Çizgi labirenti', ROBOT_CODE.pidLine),
    setupText: "Çizgi labirenti robotu kurulu ama kodu yalnızca **PID çizgi izleme** yapıyor: kavşakta karar vermiyor.",
    world: { robot: 'linemaze' },
    steps: [
      { text: 'Robot dünyasında **Çizgi labirenti** pistini seç ve başlat. Robot çizgiyi izler ama ilk kavşakta karar veremez (en az 40 cm yol).', check: () => onTrack('linemaze') && (robotStats()?.distance ?? 0) > 40, why: 'PID yalnızca “çizginin neresindeyim” der; kavşakta hangi yola gideceğini söylemez.' },
      { kind: 'predict', text: 'Robot bir **T kavşağına** (sol ve sağ yol var, düz yok) geldi. Sol el kuralına göre ne yapar?', options: ['Sağa döner', 'Sola döner', 'Düz gider', 'Geri döner'], answer: 1, why: 'Öncelik sol > düz > sağ: sol yol varsa her zaman sola.' },
      { kind: 'calc', text: 'Dizi tekerleklerin **9 cm** önünde, robot **35 cm/s** gidiyor. Kavşağı görünce dönmeden önce kaç saniye ilerlemeli?', unit: 's', answer: 0.257, tol: 0.06, why: 't = d / v = 9 / 35 ≈ 0,26 s: tekerlekler kavşağın üstüne gelir, robot yerinde dönünce dizi yeni yolun üstüne düşer.' },
      { text: '**Kod görevi:** kavşakları tanı ve sol el kuralını uygula; robot labirentin **bitişine** (sağ alttaki daire) varsın.', code: true, solution: ROBOT_CODE.lineMaze, check: (x) => onTrack('linemaze') && !!robotStats()?.goal && noError(x), why: 'Kenar + orta sensörle kavşağı tanı, tekerlekler kavşağa gelene dek ilerle, sol > düz > sağ, çıkmazda dön.' },
      { kind: 'predict', text: 'Sol el kuralı hangi labirentte **çıkışı bulamayabilir**?', options: ['Çok uzun koridorlu', 'Hedef, döngü içindeki bir “ada”da ise', 'Sağa dönüşü çok olan', 'Çizgisi kalın olan'], answer: 1, why: 'Döngüsü olan labirentte duvarı izleyen robot adanın çevresini dolaşır, ortadaki hedefe hiç ulaşamaz. O zaman haritalama (ör. Trémaux, flood fill) gerekir.' },
    ],
    quiz: [
      { q: 'Kavşak tespitinde neden yalnızca S1’in siyah görmesi yetmez?', options: ['S1 bozuk olabilir', 'Çizgi izlerken salınımda S1 tek başına siyah görebilir', 'S1 analog değildir', 'Kural öyle'], answer: 1, explain: 'Orta sensörün de siyah olması, gerçekten yan yol olduğunu doğrular.' },
      { q: 'Dönüş ne zaman bitirilmeli?', options: ['Sabit 500 ms sonra', 'Ortadaki sensör yeni çizgiyi bulunca', 'Enkoder 20 darbe sayınca', 'Hiç'], answer: 1, explain: 'Sabit süre pil gerilimine ve zemine bağlıdır; sensör geri bildirimi her koşulda doğru açıda durdurur.' },
      { q: 'İlk turda kaydedilen dönüş dizisi “S B L” (sağ, geri, sol) bir çıkmaza girip dönmeyi gösterir. Kısa yolda bu üçlü neye indirgenir?', options: ['L', 'S', 'B (geri)', 'R’den sonra L'], answer: 2, explain: 'Sağ + 180° + sol = 180°: kısa yolda bu kavşakta geri dönülür, yani o dal hiç ziyaret edilmez. (Klasik kısa yol kuralları: LBR→B, LBS→R, SBL→R, SBS→B, RBL→B, LBL→S.)' },
    ],
    summary: ['Kavşak = orta + kenar sensörü siyah; çıkmaz = hepsi beyaz.', 'Önce sensör–tekerlek uzaklığı kadar ilerle, sonra dön.', 'Sol el kuralı: sol > düz > sağ, çıkmazda geri; döngüsüz labirentte çıkışı garanti eder.'],
    further: 'İlk geçişte her kavşaktaki kararı bir diziye kaydet (L, S, R, B) ve kısa yol kurallarıyla sadeleştir; ikinci turda robot çıkmazlara hiç girmeden bitişe gitsin.',
  },
  {
    id: 'l20-engel',
    level: 20,
    title: '20.8 Çizgide engel: dolaş ve geri dön',
    tagline: 'İki sensörü birleştir: çizgiyi izle, engeli sonarla gör, rotayı geçici olarak değiştir',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000', 'HC-SR04'],
    goals: ['Bir davranıştan (çizgi izleme) diğerine (dolaşma) geçen durum makinesi kurmak', 'Sonarı ana döngüyü yavaşlatmadan, belli aralıklarla ölçmek', 'Zamanlı manevrayı sensör geri bildirimiyle bitirmek'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Navigasyonla giderken yol çalışmasına denk gelirsin: rotadan çıkar, engeli dolaşır, ilk fırsatta rotaya dönersin. Fabrikadaki taşıyıcı robot da yerdeki şeridi izlerken önüne palet konursa aynı şeyi yapar. Tek bir işi iyi yapan robot kolaydır; zor olan, iki işi **doğru sırayla** yapmaktır.' },
      { h: 'İki davranış, bir öncelik' },
      { p: `Robot normalde **çizgi izler**. Sonar önde **${O8_TH} cm**’den yakın bir engel gördüğünde bu davranış durur, **dolaşma** devralır; dolaşma çizgiyi yeniden bulunca biter ve izleme kaldığı yerden sürer. Bu, robotikte “**katmanlı davranış**” (subsumption) fikrinin en basit hâlidir: güvenlik davranışı her zaman önceliklidir. Her sensör kendi işine bakar: çizgi sensörleri yere, sonar ileriye. Biri öbürünün gördüğünü göremez.` },
      { fig: fsmFig(['İZLE', 'DOLAŞ', 'HİZALAN'], [`sonar < ${O8_TH}`, 'çizgi bulundu'], 'sensör çizgiyi yeniden gördü → İZLE'), caption: 'İki davranış arasındaki geçişler. DOLAŞ süreyle başlar ama sensörle biter.' },
      { h: 'Sonarı ne sıklıkla ölçmeli?' },
      { p: `\`pulseIn()\` yankıyı beklerken programı durdurur: 1 m için ~6 ms, yankı gelmezse çok daha uzun. Çizgi izleme ~500 kez/s karar vermeli; sonarı **her ${fmt(O8_DT * 1000, 0)} ms’de bir** (\`millis()\` ile) ölçmek ikisini dengeler. ${O8_V} cm/s hızla ${fmt(O8_DT * 1000, 0)} ms’de robot yalnızca **${fmt(O8_V * O8_DT, 1)} cm** ilerler.` },
      { code: `if (millis() - sonOlcum > 40) {       // sonar ~25 kez/s
  sonOlcum = millis();
  long d = mesafe(TRIG, ECHO);
  if (d > 0 && d < ENGEL) { dolas(); return; }
}
// buradan sonrası her turda çalışır: çizgi izleme` },
      { p: '`millis()` kalıbı bir mutfak saati gibidir: “son ölçümden beri 40 ms geçti mi?” diye sorar, geçmediyse beklemeden yoluna devam eder. `delay(40)` ise 40 ms boyunca çizgiye de bakmamak demektir.' },
      { h: 'Dolaşma manevrası' },
      { fig: sketch(`${ARROW_DEF}${sym.wire([[15, 120], [365, 120]])}<rect class="sk-s" x="170" y="104" width="44" height="32" rx="2"/>${T(192, 124, 'kutu')}${ln([[110, 120], [110, 56], [282, 56], [282, 112]], true)}${sym.arrow(60, 112, 104, 112)}${sym.arrow(110, 100, 110, 64)}${sym.arrow(150, 56, 250, 56)}${sym.arrow(282, 70, 282, 108)}${T(96, 88, '1–2')}${T(196, 46, '3')}${T(296, 88, '4')}${T(318, 112, '5')}${TL(15, 150, 'düz çizgi: pist, kesikli: dolaşma yolu')}`, 380, 160), caption: 'Dolaşmanın üstten görünüşü: yana çık, kutunun yanından geç, çizgiye dön ve hizalan. Numaralar tablodaki adımlardır.' },
      { table: { head: ['Adım', 'Komut', 'Neden'], rows: [['1', 'dur, sağa 90°', 'çizgiden yana çık'], ['2', '~30 cm ileri', 'kutu + gövde payı kadar uzaklaş'], ['3', 'sola 90°, ~60 cm ileri', 'kutunun yanından geç'], ['4', 'sola 90°, çizgiyi görene dek ileri', 'çizgiye geri dön (süre değil sensör)'], ['5', 'sağa dön, sensör çizgiyi görene dek', 'çizgi yönüne hizalan']] } },
      { p: 'İlk üç adım **açık çevrimdir**: süreye güvenir, sonucu ölçmez. Küçük hatalar zararsızdır, çünkü geniş bir pay bırakılmıştır. Son iki adım **kapalı çevrimdir**: çizgi sensörü “vardın” diyene kadar sürer. Böylece baştaki hatalar birikse bile robot sonunda çizginin üstünde ve doğru yönde olur.' },
      { box: 'mistake', text: 'Bütün dolaşmayı süreyle yapmak: pil gerilimi düşünce aynı `delay` daha kısa yol demektir ve robot çizgiyi ıskalar. Kutunun çevresindeki ilk adımlar süreyle olabilir, ama **dönüşün sonu** her zaman sensörle bitmeli.' },
      { box: 'tip', text: 'Robot dünyasında **İzi göster** açıkken üstten bak: dolaşmanın dikdörtgen izini ve çizgiye nerede döndüğünü görürsün. Tur sayacı, kısa bir dolaşmadan dönünce aradaki yolu da sayar.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: eşikteki yankı süresi', q: `Kod mesafeyi \`pulseIn(echo, HIGH) / 58\` ile buluyor. Engel tam ${O8_TH} cm’deyken pulseIn kaç mikrosaniye döndürür? Bu ölçüm programı ne kadar bekletir?`, given: ['ses hızı ≈ 343 m/s', 'ses gidip döner: yol 2 · d'], steps: [`Koddaki bölen 58 µs/cm’dir: 1 cm gidiş-dönüş ≈ 2 / 0,0343 ≈ 58 µs.`, `Darbe: ${O8_TH} · 58 = ${O8_PULSE} µs.`, `Sağlama: 2 · ${O8_TH} / 34300 s ≈ ${fmt(O8_TECHO * 1e6, 0)} µs.`], result: `≈ ${O8_PULSE} µs, yani yaklaşık 1 ms. Yakın engelde sonar ucuzdur; pahalı olan, önü boşken uzun yankıyı beklemektir.`, verify: [O8_PULSE, O8_TECHO * 1e6, 0.01] } },
      { example: { title: 'Örnek 2: yana ne kadar açılmalı?', q: `Kutu ${O8_BOX} cm, robot ${O8_ROBOT} cm genişliğinde; arada ${O8_PAY} cm pay istiyorsun. Robotun merkezi çizgiden kaç cm yana çıkmalı? Koddaki ${O8_YANA_MS} ms’lik adım ${O8_V} cm/s hızla buna yeter mi?`, given: [`kutu = ${O8_BOX} cm, robot = ${O8_ROBOT} cm, pay = ${O8_PAY} cm`], steps: [`Gereken: ${O8_BOX} / 2 + ${O8_ROBOT} / 2 + ${O8_PAY} = ${O8_SIDE} cm.`, `Süreyle alınan yol (en çok): ${fmt(O8_YANA_MS / 1000, 2)} s · ${O8_V} cm/s ≈ ${fmt(O8_YANA, 1)} cm.`, `Karşılaştır: ${fmt(O8_YANA, 1)} > ${O8_SIDE}.`], result: `${O8_SIDE} cm gerekir; ${O8_YANA_MS} ms ≈ ${fmt(O8_YANA, 0)} cm verir, yeter. Kalkış ivmesi yüzünden gerçek yol biraz kısadır; pay bu yüzden bırakılır.`, verify: [O8_SIDE, 27, 0] } },
      { example: { title: 'Örnek 3: süreyle dönüş, zayıf pilde', q: `Robot yerinde 90°’yi ${fmt(O8_T90 * 1000, 0)} ms’de dönüyor. Pil zayıflayınca dönüş hızı %${fmt(O8_VLOW * 100, 0)}’e düşerse aynı sürede kaç derece döner? Bu hatayla ${O8_PASS} cm ilerlerse hedeften ne kadar sapar?`, given: [`t = ${fmt(O8_T90, 2)} s`, `hız oranı = ${fmt(O8_VLOW, 1)}`], steps: [`Dolu pilde açısal hız: 90 / ${fmt(O8_T90, 2)} ≈ ${fmt(O8_W, 0)} °/s.`, `Zayıf pilde açı: ${fmt(O8_W * O8_VLOW, 0)} · ${fmt(O8_T90, 2)} ≈ ${fmt(O8_ANGLOW, 0)}°.`, `Açı hatası: 90 − ${fmt(O8_ANGLOW, 0)} = ${fmt(90 - O8_ANGLOW, 0)}°.`, `Yana sapma: ${O8_PASS} · sin ${fmt(90 - O8_ANGLOW, 0)}° ≈ ${fmt(O8_OFF, 1)} cm.`], result: `Robot ${fmt(O8_ANGLOW, 0)}° döner ve ${O8_PASS} cm sonra ≈ ${fmt(O8_OFF, 0)} cm sapmış olur: kutuya sürtebilir. Dönüşü sensörle bitirmek bu hatayı ortadan kaldırır.`, verify: [O8_OFF, 18.54, 0.01] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Engel eşiğini iki ölçüm arasında alınan yoldan ve durma mesafesinden küçük seçmek. Robot engeli gördüğünde çoktan çarpmıştır. Eşik, hız arttıkça büyütülmelidir.' },
      { box: 'mistake', text: 'Çizgiyi bulur bulmaz izlemeye geçmek. Robot çizgiye dik gelir; iki sensör birden siyah görür ve izleme kodu ne yana döneceğini bilemez. Önce gövdeyi çizginin üstüne getir, sonra sensör çizgiyi yeniden görene kadar dön: hizalanma adımı bu işe yarar.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde pil gerilimi sabittir: süreli adımlar her çalıştırmada aynı yolu verir. Etkiyi görmek istersen pilin gerilimini parça özelliklerinden düşür ve aynı kodu yeniden çalıştır.', 'Sonar ±15°’lik bir koni olarak modellenir ve konideki en yakın yüzeyi verir. Gerçek HC-SR04’te eğik yüzeyden yankının kaçması ve yumuşak cisimlerin sesi yutması da vardır; bunlar modellenmez.', 'Simülatörde yankı gelmediğinde ölçüm 400 cm’de sınırlanır. Gerçekte `pulseIn` zaman aşımına uğrar ve 0 döndürür; koddaki `d > 0` denetimi bunun içindir.', 'Kutu sabittir; gerçekte robot kutuyu iterse konumu değişir.'] },
      { recap: ['Öncelikli davranış: engel varsa dolaş, yoksa çizgiyi izle. Güvenlik katmanı görev katmanını bastırır.', 'Sonarı `millis()` ile aralıklı ölç; `pulseIn()` yankıyı beklerken çizgi sensörleri okunmaz.', 'Yana açılma = kutunun yarısı + robotun yarısı + pay.', 'Süreli adımlar açık çevrimdir ve pile bağlıdır; manevranın sonu sensörle (kapalı çevrim) bitmelidir.', 'Çizgiye dönünce önce hizalan, sonra izlemeye geç.'] },
      { check: [{ q: 'Sonarı 40 ms yerine 200 ms’de bir ölçersen 45 cm/s hızda iki ölçüm arasında robot ne kadar gider?', a: '45 · 0,2 = 9 cm. 18 cm’lik eşiğin yarısı: engel eşiğin hemen dışındayken ölçülürse robot durmadan önce 9 cm’ye kadar yaklaşmış olur. Eşiği büyütmek ya da daha sık ölçmek gerekir.' }, { q: 'Dolaşmayı hep sağdan yapıyorsun. Çizginin sağında duvar varsa ne olur, nasıl çözersin?', a: 'Robot duvara çarpar. Yana çıkmadan önce sonarı (ya da ikinci bir sensörü) o yöne çevirip boş olan tarafı seçebilirsin.' }, { q: 'Bu derste hangi adımlar açık, hangileri kapalı çevrimdir?', a: 'Süreyle yapılan dönüşler ve düz gidişler açık çevrimdir. Engelin algılanması, çizginin bulunması ve hizalanma kapalı çevrimdir: bir sensör sonucu doğrular.' }, { q: '`if (d > 0 && d < ENGEL)` koşulunda `d > 0` neden var?', a: 'Gerçek sonarda yankı gelmezse pulseIn 0 döndürür. Bu denetim olmasa “0 cm’de engel var” sanılıp boş pistte dolaşma başlardı.' }] },
    ],
    setup: () => withProjectCode('Çizgide engel', ROBOT_CODE.line),
    setupText: 'Robotta iki çizgi sensörü ve önde bir HC-SR04 var, ama kod yalnızca **çizgiyi izliyor**: sonarı hiç okumuyor.',
    world: { robot: 'lineblock' },
    steps: [
      { text: 'Robot dünyasında **Çizgide engel** pistini seç ve başlat: robot çizgiyi izler ve kutuya **çarpar**.', check: () => onTrack('lineblock') && (robotStats()?.collisions ?? 0) > 0, why: 'Çizgi sensörleri yalnızca yere bakar; öndeki kutuyu ancak sonar görebilir.' },
      { kind: 'calc', text: 'Robot **45 cm/s** hızla gidiyor, sonar **40 ms**’de bir ölçülüyor. İki ölçüm arasında robot en çok kaç cm ilerler?', unit: 'cm', answer: 1.8, tol: 0.1, why: '45 cm/s × 0,04 s = 1,8 cm: 18 cm’lik eşiğin yanında önemsiz.' },
      { kind: 'predict', text: 'Dolaşmanın son adımını “sağa 260 ms dön” diye **sabit süreyle** yazarsan pil yarıya indiğinde ne olur?', options: ['Hiçbir şey değişmez', 'Robot daha az döner, çizgiye çapraz kalır ve izlemeyi kaybedebilir', 'Robot daha fazla döner', 'Sonar bozulur'], answer: 1, why: 'Düşük gerilimde motor daha yavaş döner: aynı süre daha küçük açı demektir. Sensörle bitirmek bunu düzeltir.' },
      { text: '**Kod görevi:** sonarı ölç, engeli görünce etrafından dolaş, çizgiye dön; robot **çarpmadan bir tur** atsın.', code: true, solution: ROBOT_CODE.lineBlock, check: (x) => onTrack('lineblock') && (robotStats()?.laps ?? 0) >= 1 && robotStats()?.collisions === 0 && noError(x), why: 'Durum makinesi: İZLE → (engel) → DOLAŞ → (çizgi bulundu) → HİZALAN → İZLE.' },
    ],
    quiz: [
      { q: 'Sonarı neden her döngüde değil, 40 ms’de bir ölçeriz?', options: ['Sonar bozulur', 'pulseIn() programı bekletir; çizgi izleme yavaşlar', 'Daha doğru ölçer', 'Kütüphane öyle ister'], answer: 1, explain: 'Yankı beklenirken çizgi sensörleri okunmaz; seyrek ölçüm iki işi dengeler.' },
      { q: 'Dolaşma sırasında robotun kutudan ne kadar uzaklaşması gerekir?', options: ['Kutunun yarısı kadar', 'Kutunun yarı genişliği + robotun yarı genişliği + pay', 'Hiç', 'Pistin yarısı'], answer: 1, explain: 'Robotun gövdesi de bir genişliğe sahiptir; yalnızca merkezini düşünürsen köşeye sürtersin.' },
      { q: 'Bu yapıya robotikte ne ad verilir?', options: ['PID', 'Katmanlı (öncelikli) davranışlar', 'Ters kinematik', 'Kalman filtresi'], answer: 1, explain: 'Brooks’un subsumption mimarisi: üst katman (engelden kaçma) gerektiğinde alttakini (çizgi izleme) bastırır.' },
    ],
    summary: ['Öncelikli davranış: engel varsa dolaş, yoksa çizgiyi izle.', 'Sonarı millis() ile aralıklı ölç; pulseIn() bekletir.', 'Zamanlı manevra kabaca yeter; bitişi sensörle yap.'],
    further: 'Dolaşmayı süre yerine sonarla yap: kutunun yanından geçerken sonarı servoyla yana çevir ve kutu “bitene” kadar ilerle; farklı boyutlu kutularda da çalışsın.',
  },
  {
    id: 'l20-koridor',
    level: 20,
    title: '20.9 Koridorun ortası: iki sensörle PD',
    tagline: 'Hatayı iki ölçümün farkından kur, D terimiyle salınımı söndür',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '3 × HC-SR04'],
    goals: ['Hatayı iki sensörün farkı olarak tanımlamak (referans gerektirmez)', 'P teriminin salınıma, D teriminin sönüme etkisini görmek', 'Türevin birimini (cm/ms) ve kazancın büyüklüğünü ilişkilendirmek', 'Düzeltmeyi sınırlamak (doyma) ve viraja göre hızı ayarlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Arabadaki şerit takip sistemi iki şerit çizgisine olan uzaklığı karşılaştırır ve direksiyonu ortaya doğru hafifçe çevirir. Hastane koridorunda ilaç taşıyan robot, boru içinde ilerleyen muayene robotu aynı fikri kullanır: “ortadayım” demek için koridorun ölçüsünü bilmek gerekmez, iki yanın **eşit** olması yeter.' },
      { h: 'Hata = sağ − sol' },
      { p: 'Robotun iki yanında birer sonar var. Koridorun tam ortasındayken iki ölçüm **eşittir**; sağ duvara yaklaştıkça sağ ölçüm azalır, sol artar. Hatayı **e = sağ − sol** diye tanımlarsak hedef her zaman **e = 0** olur: koridor genişliğini bilmek gerekmez, koridor daralsa da genişlese de ortayı bulur. Duvar takibinde ise (labirent robotu) tek sensörle “sağ duvara 20 cm” gibi sabit bir referans gerekir.' },
      { fig: sketch(`${ARROW_DEF}${ln([[20, 24], [360, 24]])}${ln([[20, 136], [360, 136]])}${ln([[20, 80], [360, 80]], true)}${circ(170, 98, 20)}${sym.arrow(170, 78, 170, 28)}${TL(178, 50, 'sol')}${sym.arrow(170, 118, 170, 132)}${TL(178, 130, 'sağ')}${sym.arrow(196, 98, 236, 98, 'gidiş')}${TL(250, 74, 'orta çizgi')}${TL(24, 18, 'sol duvar')}${TL(24, 152, 'sağ duvar')}${TL(250, 118, 'e = sağ − sol < 0')}`, 380, 160), caption: 'Üstten görünüş: robot sağ duvara yakın. Sağ ölçüm kısa, sol uzun; hata eksi, robot sola dönmeli.' },
      { p: 'Düzeltme **u = KP·e + KD·de/dt**; motorlara **sol = hız + u**, **sağ = hız − u** gider. e < 0 (sağ duvara yakın) ise u < 0: sol tekerlek yavaşlar, robot sola döner.' },
      { fig: loopFig('hedef 0', 'PD', 'motorlar', 'sağ − sol', 'konum'), caption: 'Ölçüm tek bir sensör değil, iki sensörün farkıdır; hedef değeri hep sıfırdır.' },
      { h: 'P salındırır, D söndürür' },
      { p: 'Yalnızca P ile robot ortaya **geldiği anda** hâlâ açılıdır; ortayı geçer, diğer duvara yönelir: salınım. Kazanç büyüdükçe salınım hızlanır ve büyür; virajda robot duvara çarpar. **D terimi** hatanın değişim hızına bakar: duvara hızla yaklaşırken (e hızla küçülürken) daha ortaya varmadan karşı düzeltme yapar, tıpkı arabayı şeride sokarken direksiyonu erkenden toplamak gibi.' },
      { p: 'Neden böyle? Motor farkı robotun **konumunu** değil **yönünü** değiştirir; konum, yönün birikmesiyle değişir. Yani komut ile sonuç arasında iki basamak gecikme vardır. P yalnızca son basamağa (konuma) bakar; D, konumun değişim hızı üzerinden aradaki basamağı, yani robotun duvara göre açısını görür.' },
      { table: { head: ['Ayar', 'Davranış'], rows: [['KP = 5, KD = 0', 'hızlı ve büyük salınım, ilk virajda çarpar'], ['KP = 1,5, KD = 0', 'yumuşak ama virajda dış duvara açılır'], ['KP = 2,5, KD = 150', 'ortada, ~11 s, ortalama sapma ~6 cm']] } },
      { code: `float hata = sag - sol;
float turev = (hata - oncekiHata) / dt;      // dt milisaniye
oncekiHata = hata;
int duz = constrain(KP * hata + KD * turev, -80, 80);
int hiz = on < 30 ? 130 : HIZ;               // önde duvar: yavaşla
motorlar(hiz + duz, hiz - duz);` },
      { box: 'tip', text: 'Türevi `(hata − öncekiHata) / dt` ile **milisaniye** başına hesaplarsan değeri küçüktür (10 cm/100 ms = 0,1 cm/ms); bu yüzden KD, KP’den çok büyük bir sayı olur. Saniye başına hesaplasaydın KD 1000 kat küçük olurdu: kazancın sayısal değeri birime bağlıdır.' },
      { box: 'mistake', text: 'Düzeltmeyi sınırlamamak: duvara yakın bir anda u = 150 çıkarsa bir tekerlek geri döner ve robot yerinde döner. `constrain(u, -80, 80)` robotu her zaman ileri götürür. Virajda önde duvar yakınsa (ön sonar < 30 cm) hızı düşürmek de dönüşe zaman tanır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ortada ve kenarda okuma', q: `Koridor ${C9_W} cm geniş; yan sonarlar robot merkezinin ${C9_OFF} cm sağında ve solunda. Robot tam ortadayken ve 4 cm sağa kaymışken sonarlar ne ölçer, hata kaç olur?`, given: [`genişlik = ${C9_W} cm`, `sensör ofseti = ${C9_OFF} cm`], steps: [`Ortada: merkezden duvara ${C9_W / 2} cm; sensörden duvara ${C9_W / 2} − ${C9_OFF} = ${C9_MID} cm. İki yan da ${C9_MID} cm, e = 0.`, `4 cm sağda: sağ = ${C9_MID} − 4 = ${C9_MID - 4} cm, sol = ${C9_MID} + 4 = ${C9_MID + 4} cm.`, `e = ${C9_MID - 4} − ${C9_MID + 4} = −8 cm.`], result: `Ortada ${C9_MID}/${C9_MID} cm ve e = 0; 4 cm kayınca e = −8 cm. Hata, kaymanın **iki katıdır**: fark almak duyarlılığı ikiye katlar, genişliği ise hesaptan düşürür.`, verify: [C9_MID, 24, 0] } },
      { example: { title: 'Örnek 2: bir PD adımı', q: `KP = ${fmt(C9_KP, 1)}, KD = ${C9_KD}, hız ${C9_SPEED}. Sağ sonar ${C9_R} cm, sol ${C9_L} cm; ${C9_DTMS} ms önceki hata ${fmt(C9_PREV, 0)} cm idi. Motorlara ne gider?`, given: [`e = ${C9_R} − ${C9_L} = ${fmt(C9_E, 0)} cm`, `dt = ${C9_DTMS} ms`], steps: [`P terimi: ${fmt(C9_KP, 1)} · (${fmt(C9_E, 0)}) = ${fmt(C9_KP * C9_E, 0)}.`, `Türev: (${fmt(C9_E, 0)} − (${fmt(C9_PREV, 0)})) / ${C9_DTMS} = ${fmt(C9_DER, 1)} cm/ms.`, `D terimi: ${C9_KD} · (${fmt(C9_DER, 1)}) = ${fmt(C9_KD * C9_DER, 0)}.`, `u = ${fmt(C9_KP * C9_E, 0)} + (${fmt(C9_KD * C9_DER, 0)}) = ${fmt(C9_U, 0)} (sınır ±80 içinde).`, `sol = ${C9_SPEED} + (${fmt(C9_U, 0)}) = ${fmt(C9_SPEED + C9_UC, 0)}, sağ = ${C9_SPEED} − (${fmt(C9_U, 0)}) = ${fmt(C9_SPEED - C9_UC, 0)}.`], result: `Sol ${fmt(C9_SPEED + C9_UC, 0)}, sağ ${fmt(C9_SPEED - C9_UC, 0)} PWM: robot sola, ortaya döner. Hata büyümekte olduğu için D terimi P ile aynı yönde çalışıp dönüşü güçlendirdi.`, verify: [C9_U, -35, 0.001] } },
      { example: { title: 'Örnek 3: sınır olmasaydı', q: `Kötü ayar: KP = 5, KD = 0. Robot sağ duvarın dibinde, e = −22 cm. Sınırsız u kaç olur, motorlar ne alırdı? ±80 sınırı ne değiştirir?`, given: ['hız = 200', 'sınır: −80 … +80'], steps: [`u = 5 · (−22) = ${fmt(C9_UBIG, 0)}.`, `Sınırsız: sol = 200 − 110 = ${200 + C9_UBIG}, sağ = 200 + 110 = ${200 - C9_UBIG}.`, `Sınırlı: u = −80; sol = 120, sağ = 280.`], result: `Sınırsız hâlde tekerlek farkı 220 PWM olur ve robot neredeyse yerinde döner; sınırla fark 160’a iner. İki durumda da sağ motor 255’i aşar: PWM en çok 255 olduğundan fazlası işe yaramaz.`, verify: [200 + C9_UBIG, 90, 0] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'İşareti karıştırmak: hatayı “sol − sağ” yapıp motor satırını değiştirmezsen robot yakın olduğu duvara döner. Kazançlarla uğraşmadan önce robotu elle bir duvara yaklaştırıp doğru yöne döndüğünü denetle.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatör `analogWrite` değerini 0–255 aralığına kırpar. Gerçek Uno 255’ten büyük değerin yalnızca alt sekiz bitini alır: 280 yazarsan motor 24 almış gibi davranır. Gerçek robotta `hiz + duz` toplamını da `constrain` ile sınırla.', 'Üç sonar art arda ölçülür ve her `pulseIn` programı yankı süresi kadar bekletir; bu simülatörde de modellenir. Gerçekte ayrıca bir sonarın sesi öbürünün alıcısına karışabilir (çapraz konuşma); bu modellenmez.', 'Sonar konisi ±15°’dir: robot duvara açılıyken ölçülen uzaklık, dik uzaklıktan farklıdır.', 'Sonar okumaları tam santimetreye yuvarlanır; türev bu yüzden basamak basamak değişir. Gerçekte gürültü de eklenir.'] },
      { recap: ['Hata iki ölçümün farkıdır: e = sağ − sol. Hedef hep 0’dır, koridor genişliği gerekmez.', 'P hataya, D hatanın değişim hızına tepki verir: P çeker, D frenler.', 'Yalnızca P salındırır, çünkü motor farkı konumu değil yönü değiştirir.', 'Kazancın sayısal değeri türevin birimine bağlıdır (ms başına mı, s başına mı).', 'Düzeltmeyi sınırla; virajda hızı düşür.'] },
      { check: [{ q: 'Koridor 60 cm’den 40 cm’ye daralırsa robot ortadayken hata değişir mi?', a: 'Hayır. İki ölçüm birlikte kısalır, fark yine 0’dır. Fark almanın yararı budur.' }, { q: 'Sağ sonar bozulup hep 60 cm okursa robot ne yapar?', a: 'Hata hep artı çıkar; robot sağa döner ve sağ duvara çarpar. Fark tabanlı hata iki sensörün de sağlam olmasına bağlıdır.' }, { q: 'KD’yi aynı tutup döngüyü iki kat yavaşlatırsan (dt iki katına) D teriminin etkisi değişir mi?', a: 'Türev dt’ye bölündüğü için kabaca aynı kalır; ama ölçümler seyrekleşir, düzeltme gecikir ve sönüm zayıflar.' }, { q: 'Hata −8’den −5’e yükseliyor (robot ortaya yaklaşıyor). P ve D terimlerinin işaretleri nedir?', a: 'P eksi: hâlâ sola dön der. D artı: hata büyüdüğü için karşı yönde, dönüşü toplayan bir katkı verir. D, ortayı aşmayı böyle önler.' }] },
    ],
    setup: () => withProjectCode('Koridor ortası', ROBOT_CODE.corridor.replace('KP = 2.5, KD = 150.0', 'KP = 5.0, KD = 0.0')),
    setupText: 'Robotta ön, sağ ve sol HC-SR04 var; kod PD denetimini kuruyor ama kazançlar kötü: **KP = 5, KD = 0**.',
    world: { robot: 'corridor' },
    steps: [
      { text: 'Robot dünyasında **Virajlı koridor** pistini seç ve başlat: robot salınır ve duvara **çarpar**.', check: () => onTrack('corridor') && (robotStats()?.collisions ?? 0) > 0, why: 'Yalnızca büyük P: her düzeltme fazla gelir, salınım büyür ve virajda duvar yaklaşır.' },
      { kind: 'calc', text: 'Koridor **50 cm** geniş; yan sonarlar robot merkezinin **6 cm** sağında ve solunda. Robot tam ortadayken sağ sonar kaç cm ölçer?', unit: 'cm', answer: 19, tol: 0.5, why: 'Merkezden duvara 25 cm, sensör 6 cm dışarıda: 25 − 6 = 19 cm. Sol sonar da 19 cm ölçer, hata 0.' },
      { kind: 'calc', text: 'Sağ sonar **14 cm**, sol **24 cm** ölçüyor; KP = 2,5, türev 0, hız 200. `motorlar(hiz + u, hiz − u)` sol motora kaç PWM verir?', unit: 'PWM', answer: 175, tol: 0.5, why: 'e = 14 − 24 = −10, u = 2,5·(−10) = −25; sol = 200 − 25 = 175, sağ = 225: robot sola (ortaya) döner.' },
      { kind: 'predict', text: 'Robot sağ duvardan ortaya doğru **hızla** geliyor (e her ölçümde büyüyor). D terimi ne yapar?', options: ['Hiçbir şey; yalnızca hataya bakar', 'Ortaya varmadan karşı yönde düzeltme başlatır, robotun ortayı aşmasını azaltır', 'Robotu hızlandırır', 'Sonarları daha sık ölçer'], answer: 1, why: 'de/dt > 0 iken KD·de/dt, P’nin tersine işaret taşır: robot ortaya yaklaşırken dönüşünü erkenden toplar.' },
      { text: '**Kod görevi:** kazançları ayarla (gerekirse hızı ve sınırı da): robot koridorun sonuna **çarpmadan** ulaşsın, ortalama sapma **7 cm’den az** olsun.', code: true, solution: ROBOT_CODE.corridor, check: (x) => { const s = robotStats(); return onTrack('corridor') && !!s?.goal && s.collisions === 0 && s.centerErr < 7 && noError(x); }, why: 'KP ~2,5 ile hata hızla düzelir, KD ~150 salınımı söndürür; ±80 sınırı robotu hep ileri götürür.' },
    ],
    quiz: [
      { q: 'Hatayı “sağ − sol” diye tanımlamanın avantajı nedir?', options: ['Daha az sensör gerekir', 'Koridor genişliğini bilmek gerekmez; hedef her zaman 0’dır', 'Sonarlar daha doğru ölçer', 'D terimine gerek kalmaz'], answer: 1, explain: 'Fark tabanlı hata, ortak değişimleri (genişlik, sensör kayması) kendiliğinden yok eder.' },
      { q: 'Yalnızca P ile robot neden salınır?', options: ['Sensör gürültüsü yüzünden', 'Ortaya vardığında hâlâ açılıdır; düzeltme ancak hata işaret değiştirince başlar', 'Motorlar eşit değildir', 'Pil zayıftır'], answer: 1, explain: 'P yalnızca konuma bakar; yönelimi (hızı) bilmez. D hızı ekler.' },
      { q: 'Türevi ms yerine saniye başına hesaplarsan KD ne olmalı?', options: ['Aynı', '1000 kat büyük', '1000 kat küçük', 'Sıfır'], answer: 2, explain: 'de/dt saniye başına 1000 kat büyük çıkar; aynı düzeltme için KD 1000 kat küçülmeli.' },
    ],
    summary: ['Hata = iki ölçümün farkı: referans gerekmez.', 'P çeker, D frenler; yalnızca P salındırır.', 'Kazancın değeri türevin birimine bağlıdır; düzeltmeyi sınırla.'],
    further: 'HUD’daki “ortadan sapma”yı KD = 0, 75, 150, 300 için karşılaştır; ardından virajda ön sonar yakınken hızı kademeli düşür (ör. hiz = 120 + 2·on) ve süreyi kısaltmayı dene.',
  },
  {
    id: 'l20-konvoy',
    level: 20,
    title: '20.10 Konvoy: PID ile takip mesafesi',
    tagline: 'Hızı aralığa göre ayarla; I kalıcı hatayı, D frenlemeyi yakalar',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × TCRT5000', 'HC-SR04'],
    goals: ['Takip mesafesi denetimini bir PID döngüsü olarak kurmak', 'Yalnız P’nin neden kalıcı hata bıraktığını görmek', 'I teriminin gereken gazı biriktirmesini ve sarmayı (windup) sınırlamak', 'D teriminin yaklaşma hızına tepki vererek çarpmayı önlemesini görmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Otoyolda öndeki araç yavaşlayınca sen de yavaşlarsın, hızlanınca hızlanırsın; aradaki mesafeyi korursun. Bunu yapan sürücü destek sistemleri bugün sıradan arabalarda var. Aynı döngü fabrikada art arda giden taşıyıcıları ve konvoy hâlinde giden kamyonları da yönetir. Bu derste PID’in üç teriminin her birinin **hangi derde** çare olduğunu tek tek göreceksin.' },
      { h: 'Adaptif hız sabitleyici' },
      { p: `Arabalardaki **adaptif hız sabitleyici** (ACC) öndeki aracı radarla izler ve aralığı korumak için gazı ayarlar. Robotta radar yerine öndeki **HC-SR04** var; direksiyonu çizgi sensörleri yönetir, **hızı** ise bir PID döngüsü: **e = ölçülen aralık − ${K10_TARGET} cm**, **hız = KP·e + KI·∫e·dt + KD·de/dt**. Aralık açılınca (e > 0) hızlanır, kapanınca yavaşlar.` },
      { fig: loopFig(`hedef ${K10_TARGET}`, 'PID', 'motorlar', 'ön sonar', 'aralık', 'hız'), caption: 'Hız döngüsü: sonar aralığı ölçer, PID gazı ayarlar. Liderin hızı bu döngü için dışarıdan gelen bir bozucudur.' },
      { h: 'P tek başına geride kalır' },
      { p: 'Lider 30 cm/s ile giderken robotun da 30 cm/s gitmesi için motorlara sıfırdan büyük bir PWM (ör. 120) gerekir. Yalnız P ile PWM = KP·e olduğundan **e = 120 / KP** olmak zorundadır: KP = 5 ile robot hedefin 24 cm gerisinde kalır. Bu **kalıcı hatadır**. KP’yi büyütmek hatayı küçültür ama robot frenlerken salınıp lidere çarpar.' },
      { fig: plot({ series: [{ fn: (t) => K10_TARGET + K10_ESS * (1 - Math.exp(-t / 1.2)), label: 'yalnız P', color: '#f59e0b' }, { fn: (t) => K10_TARGET + K10_ESS * (t / 1.5) * Math.exp(1 - t / 1.5) * 0.6, label: 'P + I', color: '#22c55e' }], x0: 0, x1: 10, y0: 20, y1: 60, xlabel: 'zaman (s)', ylabel: 'aralık (cm)', hlines: [{ y: K10_TARGET, label: 'hedef' }] }), caption: 'Temsilî eğriler: lider kalkınca yalnız P ile aralık hedefin üstünde bir değere oturur; I eklenince zamanla hedefe iner.' },
      { p: '**I terimi** hatayı zamanla toplar: e > 0 kaldıkça integral büyür ve gereken PWM’i kendisi “öğrenir”; böylece e = 0’da bile hız korunur. Lider durunca integral ise **sarar** (windup): biriken değer robotu ileri iter. Bu yüzden integral `constrain` ile sınırlanır ve çok yakınken sıfırlanır.' },
      { p: '**D terimi** aralığın değişim hızıdır, yani **yaklaşma hızı**. Lider fren yapınca aralık hızla kapanır: de/dt büyük ve negatiftir, robot aralık hedefe inmeden yavaşlamaya başlar.' },
      { table: { head: ['Ayar', 'Sonuç'], rows: [['KP = 5, KI = 0, KD = 0', 'hep geride kalır, frende lidere çarpar'], ['KP = 5, KI = 3, KD = 0', 'aralık 30 cm’ye oturur, frende sıkışır'], ['KP = 5, KI = 3, KD = 2', 'hata ~7 cm, en yakın ~17 cm, çarpma yok']] } },
      { code: `float hata = min(d, 80L) - HEDEF;
integral = constrain(integral + hata * dt, -30, 60);   // sarma sınırı
float turev = (hata - oncekiHata) / dt;                // cm/s
oncekiHata = hata;
hiz = constrain(KP * hata + KI * integral + KD * turev, 0, 230);
if (d < 12) { hiz = 0; integral = min(integral, 0.0); } // çok yakın: dur` },
      { p: 'Koddaki ayrıntılara bak: ölçüm 80 cm’de kesilir (lider virajda kaybolunca hata sonsuza gitmesin), çıkış 0’ın altına inmez (robot geri gitmez) ve PWM 25’in altındaysa motorlar tümüyle kapatılır, çünkü o kadar küçük PWM zaten ölü bölgededir.' },
      { box: 'tip', text: 'Takip mesafesini sabit cm yerine **zaman aralığı** olarak da tanımlayabilirsin: hedef = 15 cm + 0,5 s × hız. Gerçek ACC’ler böyle yapar: hızlıyken daha uzun, yavaşken daha kısa aralık bırakır.' },
      { box: 'mistake', text: 'Hız döngüsünü her `loop()` turunda çalıştırmak: sonar her ölçümde ~3–5 ms bekletir ve dt çok küçük olur, D terimi gürültüyü büyütür. Hız denetimini `millis()` ile 25 Hz’de (40 ms) çalıştır, direksiyonu her turda.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: kalıcı hata', q: `Lidere eşlik etmek için motorlara ${K10_NEED} PWM gerektiğini varsay. Yalnız P (KP = ${K10_KP}) ile robot hangi aralıkta dengeye gelir? KP = 10 olsaydı?`, given: [`hedef = ${K10_TARGET} cm`, `gereken PWM = ${K10_NEED}`], steps: [`Dengede PWM = KP · e olmalı: e = ${K10_NEED} / ${K10_KP} = ${K10_ESS} cm.`, `Aralık = ${K10_TARGET} + ${K10_ESS} = ${K10_TARGET + K10_ESS} cm.`, `KP = 10 ile: e = ${K10_NEED} / 10 = ${K10_NEED / 10} cm, aralık ${K10_TARGET + K10_NEED / 10} cm.`], result: `KP = ${K10_KP} ile ${K10_TARGET + K10_ESS} cm, KP = 10 ile ${K10_TARGET + K10_NEED / 10} cm. KP’yi büyütmek hatayı küçültür ama asla sıfırlamaz; sıfırlamak için hata yokken de çıkış verebilen bir terim, yani I gerekir.`, verify: [K10_TARGET + K10_ESS, 50, 0] } },
      { example: { title: 'Örnek 2: integral ne kadar birikmeli?', q: `KI = ${K10_KI}. Hata sıfırken ${K10_NEED} PWM’i tek başına I terimi sağlayacak. İntegral kaç olmalı? Hata ortalama ${K10_E0} cm ise bu değere kaç saniyede ulaşılır? Koddaki üst sınır (60) yeter mi?`, given: ['I terimi = KI · integral', 'integral += hata · dt'], steps: [`integral = ${K10_NEED} / ${K10_KI} ≈ ${fmt(K10_INT, 1)} cm·s.`, `Süre: ${fmt(K10_INT, 1)} / ${K10_E0} ≈ ${fmt(K10_TFILL, 1)} s.`, `Sınır: ${fmt(K10_INT, 1)} < 60, yeter.`], result: `İntegral ≈ ${fmt(K10_INT, 0)} cm·s olmalı; ${K10_E0} cm’lik hatayla ≈ ${fmt(K10_TFILL, 1)} s’de dolar. Sınır 60 olduğundan I terimi en çok ${60 * K10_KI} PWM verebilir: gerekenden fazla, ama sınırsız değil.`, verify: [K10_INT, 33.33, 0.001] } },
      { example: { title: 'Örnek 3: fren anı', q: `Lider frene bastı. Aralık bir önceki ölçümde ${K10_GAP0} cm, şimdi ${K10_GAP1} cm; ölçümler arası ${fmt(K10_DT * 1000, 0)} ms. KP = ${K10_KP}, KD = ${K10_KD} (integrali sıfır say). P ve D terimleri ne der, çıkış ne olur?`, given: [`e = ${K10_GAP1} − ${K10_TARGET} = ${K10_ERR} cm`, `dt = ${fmt(K10_DT, 2)} s`], steps: [`P terimi: ${K10_KP} · ${K10_ERR} = ${K10_KP * K10_ERR} (hızlan!).`, `Türev: (${K10_GAP1} − ${K10_GAP0}) / ${fmt(K10_DT, 2)} = ${fmt(K10_DER, 0)} cm/s (aralık saniyede ${fmt(-K10_DER, 0)} cm kapanıyor).`, `D terimi: ${K10_KD} · (${fmt(K10_DER, 0)}) = ${fmt(K10_KD * K10_DER, 0)} (yavaşla!).`, `Toplam: ${K10_KP * K10_ERR} + (${fmt(K10_KD * K10_DER, 0)}) = ${fmt(K10_PD, 0)}; alt sınır 0.`], result: `Çıkış 0’a kırpılır: robot, aralık hâlâ hedefin ${K10_ERR} cm üstündeyken gazı keser. P tek başına olsaydı ${K10_KP * K10_ERR} PWM ile hızlanmaya devam ederdi.`, verify: [K10_PD, -50, 0.001] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Sonar okuması simülatörde tam santimetreye yuvarlanır: 40 ms’de 1 cm’lik değişim 25 cm/s’lik türev demektir. D terimi bu yüzden basamaklı çalışır; KD’yi çok büyütürsen hız titrer.', 'Gerçek sonarda ek olarak gürültü ve kaçan yankılar vardır; türev çoğu zaman birkaç ölçümün ortalamasından alınır.', 'Lider robot önceden belirlenmiş bir hız programıyla gider ve seni görmez; gerçek konvoyda araçlar birbirini etkiler.', 'Simülatörde pil sabittir. Gerçekte pil zayıfladıkça aynı hız için daha çok PWM gerekir; I terimi bu değişimi de kendiliğinden karşılar.'] },
      { recap: ['Takip, aralık hatasına göre hızı ayarlayan bir PID döngüsüdür: e = aralık − hedef.', 'Yalnız P kalıcı hata bırakır: hareket için gereken PWM ancak e ≠ 0 iken çıkar (e = PWM / KP).', 'I hatayı toplayarak gereken gazı biriktirir ve kalıcı hatayı siler; sarmaya karşı sınırlanır.', 'D yaklaşma hızına bakar: lider frenlediğinde aralık kapanmadan gazı keser.', 'Hız döngüsü sabit aralıkla (25 Hz), direksiyon her turda çalışır.'] },
      { check: [{ q: 'Lider yokuş çıkmaya başlarsa (robotun aynı hız için daha çok PWM’e ihtiyacı olur) yalnız P ile aralık ne olur? PI ile?', a: 'Yalnız P ile kalıcı hata büyür, robot daha geride kalır. PI ile integral biraz daha birikir ve aralık yeniden hedefe döner.' }, { q: 'İntegral sınırı olmasaydı, lider 20 saniye durduktan sonra ne görürdün?', a: 'Robot çok yakınken bile birikmiş integral çıkışı yüksek tutar: ya lidere dayanır ya da lider kalkınca fırlar. Sınır ve yakınken sıfırlama bunu önler.' }, { q: 'D terimi liderin hızını mı, robotun hızını mı ölçer?', a: 'İkisinin farkını. Aralığın değişim hızı = lider hızı − robot hızı. İkisi eşitken D sıfırdır.' }, { q: 'Hedefi “15 cm + 0,5 s × hız” yaparsan 30 cm/s’te ve 10 cm/s’te hedef aralık kaç olur?', a: `30 cm/s’te ${fmt(K10_GAPT, 0)} cm, 10 cm/s’te 20 cm. Hızlandıkça fren mesafesi uzadığı için aralık da uzar.` }] },
    ],
    setup: () => withProjectCode('Konvoy', ROBOT_CODE.convoy.replace('KP = 5.0, KI = 3.0, KD = 2.0', 'KP = 5.0, KI = 0.0, KD = 0.0')),
    setupText: 'Robot çizgiyi izliyor; öndeki HC-SR04 lider robota aralığı ölçüyor. Kod yalnız P kullanıyor: **KI = 0, KD = 0**.',
    world: { robot: 'convoy' },
    steps: [
      { text: 'Robot dünyasında **Konvoy (lider robot)** pistini seç ve başlat: robot sabit hızda geride kalır, lider durunca **çarpar**.', check: () => onTrack('convoy') && ((robotStats()?.collisions ?? 0) > 0 || (robotStats()?.follow?.rms ?? 0) > 10), why: 'Yalnız P kalıcı hata bırakır; frenlemede yaklaşma hızını görmediği için geç kalır.' },
      { kind: 'calc', text: 'KP = 5, KI = 0, KD = 0. Sonar **42 cm** ölçüyor (hedef 30). Hız döngüsü motorlara kaç PWM verir?', unit: 'PWM', answer: 60, tol: 0.5, why: 'e = 42 − 30 = 12, hız = 5·12 = 60.' },
      { kind: 'calc', text: 'Lider sabit hızla giderken robotun ona yetişmesi için **120 PWM** gerekiyor. Yalnız P (KP = 5) ile robot liderin kaç cm gerisinde dengeye gelir? (aralığı yaz)', unit: 'cm', answer: 54, tol: 0.5, why: 'PWM = KP·e → e = 120 / 5 = 24 cm; aralık = 30 + 24 = 54 cm. Kalıcı hata I terimiyle sıfırlanır.' },
      { kind: 'predict', text: 'Lider aniden fren yaptı; aralık 40 cm ama her ölçümde 3 cm kapanıyor. Hangi terim robotu **hemen** yavaşlatır?', options: ['P: hata hâlâ pozitif, hızlanmaya devam eder', 'I: biriken değer azalır', 'D: aralığın hızla kapandığını görür ve hızı düşürür', 'Hiçbiri; ancak 30 cm’de yavaşlar'], answer: 2, why: 'de/dt < 0 iken KD·de/dt hızı düşürür; P ve I bu anda hâlâ hızlanma yönündedir.' },
      { text: '**Kod görevi:** I ve D terimlerini ekle (ör. KI = 3, KD = 2): robot lideri **40 s** boyunca **çarpmadan** izlesin, aralık hatası (karesel ortalama) **10 cm’den az** olsun.', code: true, solution: ROBOT_CODE.convoy, check: (x) => { const s = robotStats(); return onTrack('convoy') && s?.time >= 40 && s.collisions === 0 && s.follow?.rms < 10 && noError(x); }, why: 'I gereken gazı biriktirir (kalıcı hata yok), D frenlemeyi erkenden yakalar; integral sınırı durmada sarmayı önler.' },
    ],
    quiz: [
      { q: 'Yalnız P ile robot neden sabit hızda hedefin gerisinde kalır?', options: ['Sonar yavaş ölçtüğü için', 'Hareket için sıfırdan büyük PWM gerekir; P’de bu ancak e ≠ 0 iken çıkar', 'Lider daha güçlü motorlu olduğu için', 'D terimi olmadığı için'], answer: 1, explain: 'P çıktısı hatayla orantılıdır; sıfır hata sıfır gaz demektir. I bu gazı tutar.' },
      { q: 'İntegral sarması (windup) konvoyda ne zaman sorun olur?', options: ['Lider hızlanırken', 'Lider durduğunda biriken integral robotu ileri itmeye devam ettiğinde', 'Çizgi kıvrılırken', 'Hiçbir zaman'], answer: 1, explain: 'Integrali sınırlamak ve çok yakınken sıfırlamak bunu önler.' },
      { q: 'D terimi takipte neyi ölçer?', options: ['Robotun mutlak hızını', 'Aralığın değişim hızını, yani yaklaşma hızını', 'Pil gerilimini', 'Çizgiden sapmayı'], answer: 1, explain: 'de/dt = lider hızı − robot hızı; frende erken tepki verir.' },
    ],
    summary: ['Takip = aralık hatasına göre hız ayarlayan bir PID döngüsü.', 'P kalıcı hata bırakır; I gereken gazı biriktirir, sınırlanmalı.', 'D yaklaşma hızına tepki verir: frende çarpmayı önler.'],
    further: 'Hedefi zaman aralığıyla tanımla (hedef = 15 + 0,5·hız) ve HUD’daki hatayı karşılaştır; ardından KD’yi 0, 1, 2, 4 yapıp “en yakın aralık” değerinin nasıl değiştiğine bak.',
  },
  {
    id: 'l20-odometri',
    level: 20,
    title: '20.11 Odometri: enkoderle konum hesabı',
    tagline: 'Tekerleklerin aldığı yoldan x, y ve yönü bul; noktadan noktaya git',
    duration: '45 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (LM393 + 20 delikli disk)'],
    goals: ['Enkoder darbesini yola çevirmek ve çözünürlüğü (cm/darbe) hesaplamak', 'İki tekerleğin yol farkından yön değişimini bulmak', 'Konumu (x, y, θ) küçük adımlarla güncellemek (ölü hesap)', 'Hataların neden zamanla büyüdüğünü anlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'GPS’in olmadığı zamanlarda gemiciler konumu “şu hızla, şu yöne, şu kadar süre gittik” diye hesaplardı; buna ölü hesap denir. Robot süpürge koltuğun altında, taşıyıcı robot deponun içinde, Mars aracı kayaların arasında aynı şeyi yapar: dışarıdan konum bilgisi yoksa, kendi tekerleklerini sayarak nerede olduğunu tahmin eder.' },
      { h: 'Darbeden santimetreye' },
      { p: `Enkoder diski ${SLOTS} delikli: tekerlek bir tur dönünce D0 ${SLOTS} kez HIGH olur. Kesmeyi **RISING** ile kurarsan turda ${SLOTS}, **CHANGE** ile kurarsan (yükselen + düşen kenar) turda **${2 * SLOTS}** sayarsın. Ø66 mm tekerleğin çevresi π·6,6 = ${fmt(CIRC)} cm; CHANGE ile her sayı **${fmt(STEP_C)} cm** yol demektir. Bu “adım”, sayma biçiminle tutarlı olmalı: RISING sayıp ${2 * SLOTS}’a bölersen robot her yolu iki kat gider.` },
      { fig: encFig(), caption: 'Aynı disk, iki sayma biçimi. CHANGE çözünürlüğü ikiye katlar; koddaki adım sabiti de buna göre seçilmelidir.' },
      { h: 'İki tekerlekten konum' },
      { p: `Kısa bir anda sol tekerlek **dL**, sağ tekerlek **dR** yol aldıysa gövde merkezi **d = (dL + dR) / 2** ilerler ve yön **Δθ = (dL − dR) / B** kadar değişir (B: tekerlekler arası, ${fmt(TRACK, 0)} cm; sağa dönüş +). Neden? Robot bir yay çizerken dış tekerlek, iç tekerlekten B kadar büyük yarıçaplı bir çember üzerindedir; aynı açıda yay farkı B·Δθ olur. Sonra **x += d·cos θ**, **y += d·sin θ**. Bunu her \`loop\` turunda tekrarlamak **ölü hesap** (dead reckoning) ya da **odometri**dir. Yönü yay ortasındaki açıyla (θ + Δθ/2) kullanmak virajlarda hatayı azaltır.` },
      { fig: sketch(`${ARROW_DEF}${sym.arrow(50, 130, 330, 130)}${sym.arrow(50, 130, 50, 20)}${T(338, 144, 'x')}${T(40, 22, 'y')}${ln([[50, 130], [250, 50]])}${ln([[250, 130], [250, 50]], true)}${sym.dot(50, 130)}${sym.dot(250, 50)}${T(140, 78, 'd')}${T(150, 146, 'd · cos θ')}${TL(256, 94, 'd · sin θ')}${arc(100, 130, 50, 96, 111, 0)}${T(114, 120, 'θ')}${TL(256, 46, 'yeni konum')}${TL(56, 146, 'eski')}`, 380, 156), caption: 'Her küçük adım bir dik üçgendir: d kadar yol, θ yönünde; x ve y’ye bileşenleri eklenir.' },
      { table: { head: ['Büyüklük', 'Formül', 'Örnek'], rows: [['adım', 'çevre / kenar sayısı', `${fmt(CIRC)} / ${2 * SLOTS} = ${fmt(STEP_C)} cm`], ['yol', '(dL + dR) / 2', 'dL = 10, dR = 8 → 9 cm'], ['yön değişimi', '(dL − dR) / B', `2 / ${fmt(TRACK, 0)} = ${fmt(2 / TRACK, 3)} rad ≈ ${fmt(toDeg(2 / TRACK), 1)}°`]] } },
      { code: `float dL = (a - solEski) * ADIM * solYon;
float dR = (b - sagEski) * ADIM * sagYon;
float d = (dL + dR) / 2;
float orta = th + (dL - dR) / ACIKLIK / 2;   // yay ortasındaki yön
x += d * cos(orta);
y += d * sin(orta);
th += (dL - dR) / ACIKLIK;` },
      { p: 'Noktaya gitmek için önce hedefin açısına **dön**: a = atan2(hy − y, hx − x). Sonra ilerle ve yolda yön hatasını küçük düzeltmelerle sıfırla. Varışı, başlangıçtaki yön boyunca **kalan mesafe** ≤ 0 olunca say: hedefi biraz kaçırsan bile robot geri dönmeye çalışmaz.' },
      { box: 'tip', text: 'Enkoder yönü bilmez; yönü **son motor komutunun işaretinden** al. Dönüşten sonra hemen ters yöne geçme: önce dur ve tekerlekler dururken gelen kenarları da say (`dur()` 150 ms boyunca güncellemeye devam eder).' },
      { h: 'Hata neden birikir?' },
      { p: 'Odometri bir toplamadır: her adımın sonucu bir öncekinin üstüne eklenir, hatası da. Yol hatası kendi kadar kalır; **yön hatası** ise gidilen yolla çarpılarak yana kaymaya dönüşür. Bu yüzden küçük bir açı hatası, uzun yolda büyük konum hatası demektir.' },
      { fig: plot({ series: [{ fn: (s) => D11_DRIFT(s, 1), label: '1°', color: '#22c55e' }, { fn: (s) => D11_DRIFT(s, D11_STEPANG), label: `${fmt(D11_STEPANG, 1)}° (1 kenar)`, color: '#38bdf8' }, { fn: (s) => D11_DRIFT(s, 5), label: '5°', color: '#f59e0b' }], x0: 0, x1: 200, y0: 0, y1: 20, xlabel: 'gidilen yol (cm)', ylabel: 'yana kayma (cm)' }), caption: 'Yön hatası sabit kalsa bile yana kayma yolla doğru orantılı büyür.' },
      { box: 'mistake', text: `Odometrinin kusursuz olduğunu sanmak: her dönüşte bir darbelik (${fmt(STEP_C)} cm / ${fmt(TRACK, 0)} cm ≈ ${fmt(D11_STEPANG, 1)}°) yön hatası olabilir; bu hata ilerledikçe **yana kaymaya** dönüşür (1 m’de ${fmt(D11_STEPANG, 1)}° → ~${fmt(D11_DRIFT(100, D11_STEPANG), 0)} cm). Tekerlek kayması da eklenir. Gerçek robotlar bu yüzden odometriyi jiroskop, çizgi, duvar ya da kamera gibi dış referanslarla düzeltir.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: bir güncelleme adımı', q: `Robot (0, 0)’da, θ = 0. Bir güncellemede sol enkoder ${D11_NL}, sağ enkoder ${D11_NR} kenar saydı (CHANGE). Yeni konum ve yön nedir?`, given: [`adım = ${fmt(STEP_C, 3)} cm`, `B = ${fmt(TRACK, 0)} cm`], steps: [`dL = ${D11_NL} · ${fmt(STEP_C, 3)} ≈ ${fmt(D11_DL)} cm, dR = ${D11_NR} · ${fmt(STEP_C, 3)} ≈ ${fmt(D11_DR)} cm.`, `d = (${fmt(D11_DL)} + ${fmt(D11_DR)}) / 2 ≈ ${fmt(D11_D)} cm.`, `Δθ = (${fmt(D11_DL)} − ${fmt(D11_DR)}) / ${fmt(TRACK, 0)} ≈ ${fmt(D11_DTH, 3)} rad ≈ ${fmt(toDeg(D11_DTH), 1)}° (sağa).`, `Yay ortası yön: ${fmt(toDeg(D11_DTH) / 2, 1)}°. x = ${fmt(D11_D)} · cos ${fmt(toDeg(D11_DTH) / 2, 1)}° ≈ ${fmt(D11_X)} cm, y = ${fmt(D11_D)} · sin ${fmt(toDeg(D11_DTH) / 2, 1)}° ≈ ${fmt(D11_Y)} cm.`], result: `Konum ≈ (${fmt(D11_X, 1)}; ${fmt(D11_Y, 1)}) cm, yön ≈ ${fmt(toDeg(D11_DTH), 1)}°. Robot ileri giderken hafifçe sağa kıvrıldı.`, verify: [D11_D, 10.88, 0.01] } },
      { example: { title: 'Örnek 2: noktaya git', q: `Robot (0, 0)’da, yönü 0°. Hedef (${D11_HX}, ${D11_HY}) cm. Önce kaç derece dönmeli, sonra kaç cm gitmeli? Düz gidişte her enkoder kaç kenar sayar?`, given: ['a = atan2(hy − y, hx − x)', 'uzaklık = √(Δx² + Δy²)'], steps: [`Açı: atan2(${D11_HY}, ${D11_HX}) ≈ ${fmt(D11_ANG, 1)}°.`, `Uzaklık: √(${D11_HX}² + ${D11_HY}²) ≈ ${fmt(D11_DIST, 1)} cm.`, `Kenar sayısı: ${fmt(D11_DIST, 1)} / ${fmt(STEP_C, 3)} ≈ ${fmt(D11_DIST / STEP_C, 0)}.`], result: `≈ ${fmt(D11_ANG, 1)}° dön, ${fmt(D11_DIST, 1)} cm git; her enkoder ≈ ${fmt(D11_DIST / STEP_C, 0)} kenar sayar.`, verify: [D11_DIST, 72.11, 0.001] } },
      { example: { title: 'Örnek 3: üç dönüşün bedeli', q: `Her yerinde dönüşte en kötü durumda bir kenarlık yön hatası kalıyor ve hatalar aynı yöne birikiyor. ${D11_TURNS} dönüşten sonra toplam yön hatası kaç derece olur? Bu hatayla 1 m gidersen hedefi ne kadar ıskalarsın?`, given: [`bir kenar ≈ ${fmt(D11_STEPANG, 2)}°`], steps: [`Toplam hata: ${D11_TURNS} · ${fmt(D11_STEPANG, 2)} ≈ ${fmt(D11_ACC, 1)}°.`, `Yana kayma: 100 · sin ${fmt(D11_ACC, 1)}° ≈ ${fmt(D11_DRIFT(100, D11_ACC), 1)} cm.`], result: `≈ ${fmt(D11_ACC, 1)}° ve 1 m’de ≈ ${fmt(D11_DRIFT(100, D11_ACC), 0)} cm. Uygulamadaki “başlangıca 6 cm’den yakın dur” koşulu bu yüzden zorlayıcıdır; çözünürlüğü ikiye katlayan CHANGE bu hatayı yarıya indirir.`, verify: [D11_DRIFT(100, D11_ACC), 11.92, 0.01] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde iki tekerlek tam eşit çaptadır ve açıklık tam 13 cm’dir. Gerçekte milimetrelik çap farkı robotu sürekli bir yana çeker; ölçerek kalibre etmek gerekir.', 'Tekerlek kayması modellenir: sert kalkış ve dönüşlerde tekerlek, gövdeden fazla döner ve odometri yanılır.', 'Enkoder kenarları temizdir; gerçek modüldeki sahte darbeler modellenmez.', 'Gerçek Uno’da `float` 6–7 basamak duyarlıdır; çok uzun sürüşlerde küçük eklemeler yuvarlanarak kaybolabilir.'] },
      { recap: ['Adım = çevre / kenar sayısı; sayma biçimi (RISING/CHANGE) ile adım sabiti tutarlı olmalıdır.', 'd = (dL + dR) / 2, Δθ = (dL − dR) / B.', 'Konum küçük adımlarla güncellenir: x += d·cos θ, y += d·sin θ.', 'Noktaya gitmek: atan2 ile dön, sonra uzaklık kadar ilerle.', 'Yön hatası yolla çarpılarak büyür; odometri dış referansla düzeltilmedikçe hata birikir.'] },
      { check: [{ q: 'dL = dR ise robot ne yapmıştır? dL = −dR ise?', a: 'Eşitse Δθ = 0: dümdüz gitmiştir. Zıtsa d = 0: merkezi yerinde kalmış, yalnızca dönmüştür.' }, { q: 'Kodda ACIKLIK’ı gerçek değerden büyük yazarsan robot dönüşlerde ne yapar?', a: 'Hesaplanan Δθ küçük çıkar; robot istenen açıya varmak için daha çok döner ve köşeleri fazla döner.' }, { q: `Adımı yanlışlıkla iki kat büyük (${fmt(STEP_R)} cm) yazıp CHANGE ile sayarsan 100 cm’lik hedefte robot ne kadar gider?`, a: 'Her kenarı gerçekte olduğundan iki kat yol sanar; hesabı 100 cm’ye vardığında gerçekte 50 cm gitmiştir.' }, { q: 'Odometri neden kapalı bir odada dakikalarca tek başına güvenilir değildir?', a: 'Her adımın hatası toplamaya eklenir ve hiçbir şey onu geri almaz. Duvar, çizgi, jiroskop ya da kamera gibi bir dış referans olmadan hata sınırsız büyür.' }] },
    ],
    setup: () => withProjectCode('Odometri', ROBOT_CODE.odometry.replaceAll('CHANGE', 'RISING')),
    setupText: 'Robotta yalnız iki tekerlek enkoderi var. Kod konumu hesaplayıp A, B, C noktalarına ve eve gidiyor; ama kesmeler **RISING** ile kurulmuş, adım ise **40 kenara** göre.',
    world: { robot: 'odometry' },
    steps: [
      { text: 'Robot dünyasında **Odometri: üç nokta ve eve dönüş** pistini seç ve başlat: robot noktaları **ıskalar**.', check: () => onTrack('odometry') && (robotStats()?.time ?? 0) > 8 && (robotStats()?.checkpoints ?? 0) < 3, why: 'RISING turda 20 darbe sayar ama kod her darbeyi 0,52 cm sanıyor: gerçekte 1,04 cm. Robot hesapladığının iki katı yol gider.' },
      { kind: 'calc', text: 'Disk **20 delikli**, tekerlek çevresi **20,73 cm**, kesme **CHANGE**. Bir sayım kaç cm yol demektir?', unit: 'cm', answer: 0.52, tol: 0.01, why: 'CHANGE her deliğin iki kenarını sayar: turda 40. 20,73 / 40 ≈ 0,518 cm.' },
      { kind: 'calc', text: 'Kısa bir anda sol tekerlek **13 cm**, sağ tekerlek **0 cm** gitti; tekerlekler arası **13 cm**. Robot kaç derece döndü?', unit: '°', answer: 57.3, tol: 0.5, why: 'Δθ = (13 − 0) / 13 = 1 rad ≈ 57,3° (sağa). Gövde merkezi de (13 + 0) / 2 = 6,5 cm ilerledi.' },
      { kind: 'predict', text: 'Yön tahmininde **3°** hata var. Robot bu yönle **1 m** düz giderse ne olur?', options: ['Hiçbir şey; açı hatası yolu etkilemez', 'Hedefin ~5 cm yanına varır; hata yolla birlikte büyür', 'Hedefe tam varır ama geç', 'Robot durur'], answer: 1, why: 'Yanal kayma ≈ yol × sin(hata) = 100 × 0,052 ≈ 5 cm. Bu yüzden odometride yön hatası en tehlikeli hatadır.' },
      { text: '**Kod görevi:** sayımı ve adımı tutarlı hâle getir (en iyisi CHANGE ile 40 kenar): robot **A, B, C** noktalarından geçip başlangıca **6 cm’den yakın** dursun.', code: true, solution: ROBOT_CODE.odometry, check: (x) => { const s = robotStats(); return onTrack('odometry') && s?.checkpoints >= 3 && !!s.goal && s.homeErr < 6 && noError(x); }, why: 'CHANGE turda 40 kenar sayar ve ADIM = ÇEVRE / 40 ile tutarlıdır; çözünürlük iki katına çıktığı için dönüş hataları da yarıya iner.' },
    ],
    quiz: [
      { q: 'Kesmeyi RISING yerine CHANGE ile kurmak neyi değiştirir?', options: ['Hiçbir şeyi', 'Her deliğin iki kenarı sayılır: çözünürlük iki katına çıkar', 'Yönü de ölçer', 'Kesme daha az çalışır'], answer: 1, explain: 'Turda 40 sayım: 0,52 cm/sayım. Ama adım hesabı da 40’a göre olmalı.' },
      { q: 'Δθ = (dL − dR) / B formülünde B nedir?', options: ['Tekerlek çapı', 'Tekerlekler arası mesafe', 'Disk delik sayısı', 'Robot kütlesi'], answer: 1, explain: 'Aynı yol farkı, tekerlekler birbirine yakınsa daha büyük dönüş yaratır.' },
      { q: 'Odometri hatası neden zamanla büyür?', options: ['Pil azaldığı için', 'Her adımın küçük hatası (özellikle yön) bir sonrakine eklenir; dış referans olmadan düzeltilmez', 'Arduino yavaşladığı için', 'Büyümez'], answer: 1, explain: 'Ölü hesap integral alır: hatalar da birikir. Jiroskop, çizgi ya da kamera ile düzeltmek gerekir.' },
    ],
    summary: ['Adım = çevre / kenar sayısı; sayma biçimiyle tutarlı olmalı.', 'd = (dL + dR)/2, Δθ = (dL − dR)/B, x += d·cos θ, y += d·sin θ.', 'Yön hatası yolla büyür: odometriyi dış referansla düzelt.'],
    further: 'ACIKLIK’ı 12 ve 14 cm yap: robot hangi noktayı ıskalıyor, neden? Sonra A → B → C → ev rotasını iki kez tekrar ettir ve HUD’daki “başlangıca” değerinin nasıl büyüdüğüne bak.',
  },
  {
    id: 'l20-park',
    level: 20,
    title: '20.12 Paralel park: sonar konisi ve boşluk ölçümü',
    tagline: 'Yan sonarla boşluğu ölç, enkoderle uzunluğunu bul, yerinde dönerek park et',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × HC-SR04 (ön + sağ yan)', '2 × tekerlek enkoderi'],
    goals: ['Yan mesafe sensörüyle boşluğun başını ve sonunu yakalamak', 'Boşluk uzunluğunu enkoder konumu farkıyla ölçmek', 'Sonar konisinin ölçümü nasıl kısalttığını hesaba katmak', 'Diferansiyel sürüşün yerinde dönme avantajını kullanmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Otomatik park eden arabalar önce boşluğun yanından yavaşça geçer: yandaki ultrasonik sensörler boşluğun uzunluğunu ölçer, araba sığıp sığmayacağına karar verir, sonra manevrayı yapar. Bu derste aynı üç adımı robotla kuruyorsun ve sensörün “gördüğü” ile gerçeğin neden farklı olduğunu öğreniyorsun: iyi mühendislik, sensörün kusurunu bilip hesaba katmaktır.' },
      { h: 'Boşluğu yakalamak' },
      { p: 'Robot kaldırım boyunca giderken sağ yan sonar park etmiş araçların yanını **~19 cm**, boşlukta ise kaldırımı **~39 cm** görür. Ölçüm bir **eşikten** (30 cm) büyüyünce boşluk başlar, küçülünce biter. İki anın **odometri x** değerlerinin farkı boşluğun uzunluğudur; ortası (bas + bitis)/2 de park edilecek yerdir.' },
      { code: `long sag = mesafe(T_SAG, E_SAG);
if (!bosta && sag > ESIK) { bosta = true; bas = x; }     // boşluk başladı
if (bosta && sag <= ESIK) {                              // boşluk bitti
  bosta = false;
  bitis = x;
  float L = bitis - bas;                                 // ölçülen uzunluk
  if (L >= GEREKEN) break;                               // uygun: dur
}` },
      { p: 'Burada iki sensör birlikte çalışıyor: sonar **ne zaman** sorusunu (kenar), enkoder **nerede** sorusunu (konum) yanıtlıyor. Tek başına hiçbiri boşluğun uzunluğunu veremez.' },
      { h: 'Sonar konisi ölçümü kısaltır' },
      { p: `HC-SR04 ince bir ışın değil, yaklaşık **±${P12_HALF}°** açılı bir koni gönderir ve konideki **en yakın** cismi görür: el feneri gibi, lazer gibi değil. Robot boşluğa girerken koni hâlâ arkadaki aracın köşesini, çıkarken de öndeki aracın köşesini erken görür. d uzaklıktaki bir köşe, d·tan ${P12_HALF}° kadar erken/geç algılanır: 30 cm’de ~8 cm, iki uçta toplam **~16 cm**. 50 cm’lik boşluk ~34 cm ölçülür.` },
      { fig: sketch(`${ARROW_DEF}${ln([[10, 150], [370, 150]])}${TL(12, 164, 'kaldırım')}<rect class="sk-s" x="30" y="96" width="122" height="44" rx="3"/>${T(91, 122, 'araç')}<rect class="sk-s" x="260" y="96" width="100" height="44" rx="3"/>${T(310, 122, 'araç')}${circ(166, 34, 16)}${sym.arrow(186, 34, 226, 34, 'gidiş')}${ln([[166, 50], [135, 150]], true)}${ln([[166, 50], [197, 150]], true)}${sym.arrow(166, 52, 166, 146)}${sym.dot(152, 96)}${TL(206, 84, `±${P12_HALF}° koni`)}${TL(8, 84, 'köşe hâlâ konide')}${TL(8, 70, 'robot boşlukta ama')}`, 380, 170), caption: 'Robot boşluğun üstüne gelmiştir ama koninin kenarı arkadaki aracın köşesine değmektedir: sonar hâlâ “araç” der. Boşluğun başı geç, sonu erken algılanır.' },
      { table: { head: ['Gerçek boşluk', 'Ölçülen (yaklaşık)', 'Robot sığar mı?'], rows: [['30 cm', '~14 cm', 'Hayır (çap 18 cm + dönme payı)'], ['50 cm', '~34 cm', 'Evet'], ['40 cm', '~24 cm', 'Sınırda']] } },
      { p: 'Ölçümün **ortası** koni etkisinden etkilenmez (iki uç eşit kısalır); bu yüzden robotu ölçülen boşluğun ortasına götürmek doğru yere park ettirir.' },
      { h: 'Diferansiyel sürüşle park' },
      { p: 'Arabalar direksiyonla S çizerek park eder; iki tekerlekli robot ise **yerinde dönebilir**: boşluğun ortasında dur, 90° sağa dön, ön sonarla kaldırıma yaklaş, 90° sola dönerek kaldırıma paralel ol.' },
      { steps: ['Kaldırım boyunca ilerle, boşlukları ölç; ilk uygun boşlukta dur.', 'Geri giderek boşluğun ortasına gel (odometri x).', 'Yerinde 90° sağa dön: burnun kaldırıma baksın.', 'Ön sonar kaldırıma yaklaştığını söyleyene kadar ilerle.', 'Yerinde 90° sola dön: kaldırıma paralel dur.'] },
      { box: 'tip', text: `Yerinde dönüşte tekerlekler biraz kayar: tekerlek döner ama gövde aynı kadar dönmez. Kodda ACIKLIK ölçülen ${P12_B_REAL} cm yerine **${P12_B_EFF} cm** kullanılır; bu, dönüş testleriyle bulunan **etkin** değerdir (kalibrasyon).` },
      { box: 'mistake', text: 'Eşiği gerçek ölçüye göre koymak: “robot 40 cm’ye sığar” deyip ölçülen boşluğu 38 ile karşılaştırırsan, koni ölçümü kısalttığı için hiçbir boşluk yetmez ve robot kaldırım boyunca sona kadar gider.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: odometriden boşluk', q: `Sonar eşiği x = ${P12_X0} cm’de aşıyor, x = ${P12_X1} cm’de yeniden altına iniyor. Ölçülen boşluk kaç cm, ortası nerede? Kodun GEREKEN = ${P12_NEED} koşulu sağlanır mı? Gerçek boşluk yaklaşık kaç cm’dir?`, given: [`bas = ${P12_X0} cm, bitis = ${P12_X1} cm`, 'koni kısaltması ≈ 16 cm'], steps: [`Uzunluk: ${P12_X1} − ${P12_X0} = ${P12_LEN} cm.`, `Orta: (${P12_X0} + ${P12_X1}) / 2 = ${P12_MIDX} cm.`, `${P12_LEN} ≥ ${P12_NEED}: uygun.`, `Gerçek boşluk ≈ ${P12_LEN} + 16 = ${P12_LEN + 16} cm.`], result: `Ölçülen ${P12_LEN} cm, ortası x = ${P12_MIDX} cm; robot buraya geri gelir. Gerçek boşluk ≈ ${P12_LEN + 16} cm’dir.`, verify: [P12_MIDX, 99, 0] } },
      { example: { title: 'Örnek 2: daha dar konili sensör', q: `Yan sensörü ±${fmt(P12_HALF2, 1)}° konili bir modelle değiştirdin. Köşeler ${P12_D} cm uzaktayken ${P12_GAP2} cm’lik boşluk kaç cm ölçülür? ±${P12_HALF}° ile karşılaştır.`, given: [`d = ${P12_D} cm`, 'kısalma (her uçta) = d · tan(yarım açı)'], steps: [`Dar koni: ${P12_D} · tan ${fmt(P12_HALF2, 1)}° ≈ ${fmt(P12_CUT2, 1)} cm; iki uç ${fmt(2 * P12_CUT2, 1)} cm.`, `Ölçülen: ${P12_GAP2} − ${fmt(2 * P12_CUT2, 1)} ≈ ${fmt(P12_GAP2 - 2 * P12_CUT2, 1)} cm.`, `Geniş koni (±${P12_HALF}°): ${P12_GAP2} − 2 · ${fmt(P12_CUT, 1)} ≈ ${fmt(P12_GAP2 - 2 * P12_CUT, 1)} cm.`], result: `Dar koniyle ≈ ${fmt(P12_GAP2 - 2 * P12_CUT2, 0)} cm, geniş koniyle ≈ ${fmt(P12_GAP2 - 2 * P12_CUT, 0)} cm. Koni daraldıkça ölçüm gerçeğe yaklaşır; sensör değişince GEREKEN eşiği de yeniden ayarlanmalıdır.`, verify: [P12_GAP2 - 2 * P12_CUT2, 42.1, 0.01] } },
      { example: { title: 'Örnek 3: kalibrasyon neyi düzeltir?', q: `Kod ACIKLIK = ${P12_B_EFF} cm ile 90° dönüşte her tekerleğe kaç kenar saydırır? Aynı dönüşü ${P12_B_REAL} cm ile hesaplasaydı kaç kenar isterdi ve robot gerçekte yaklaşık kaç derece dönerdi?`, given: [`kenar = ${fmt(STEP_C, 3)} cm`, 'yay = π · B / 4'], steps: [`B = ${P12_B_EFF}: yay = ${fmt(P12_ARC(P12_B_EFF))} cm → ${fmt(P12_EDGES(P12_B_EFF), 1)} kenar.`, `B = ${P12_B_REAL}: yay = ${fmt(P12_ARC(P12_B_REAL))} cm → ${fmt(P12_EDGES(P12_B_REAL), 1)} kenar.`, `Gerçek dönüş tekerlek yoluyla orantılı: 90 · ${P12_B_REAL} / ${P12_B_EFF} ≈ ${fmt(P12_TURN13, 1)}°.`], result: `${P12_B_EFF} cm ile ≈ ${fmt(P12_EDGES(P12_B_EFF), 0)} kenar gerekir. ${P12_B_REAL} cm kullanılsaydı robot ≈ ${fmt(P12_TURN13, 0)}°’de kalır, kaldırıma ${fmt(90 - P12_TURN13, 0)}° çapraz girerdi. Etkin açıklık, kaymanın yuttuğu yolu telafi eder.`, verify: [P12_TURN13, 83.57, 0.001] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatör sonarı ±15° içinde birkaç ışınla tarar ve en kısa uzaklığı verir. Gerçek HC-SR04’ün konisi keskin kenarlı değildir: kenara doğru duyarlılık azalır, köşenin algılanması cismin biçimine ve yüzeyine bağlıdır.', 'Yerinde dönüşteki tekerlek kayması modellenir; etkin açıklığın 14 cm çıkması bu yüzdendir. Gerçek robotta bu değer zemine göre değişir ve yeniden ölçülmelidir.', 'Araçlar düz duvarlı kutulardır. Gerçek arabanın yuvarlak köşeleri ve tekerlek boşlukları sesi başka yöne yansıtır.', 'Sıcaklığın ses hızına etkisi modellenmez; kod hep 58 µs/cm kullanır.'] },
      { recap: ['Yan sensörün eşiği boşluğun başını ve sonunu, odometri bu iki anın konumunu verir; uzunluk ikisinin farkıdır.', 'Sonar bir konidir ve en yakın cismi görür: boşluk her uçtan d·tan 15° kadar kısa ölçülür.', 'Karar eşiği gerçek ölçüye değil, sensörün gördüğü değere göre konur.', 'Ölçülen boşluğun ortası gerçek ortadır.', 'Diferansiyel sürüş yerinde dönerek park eder; dönüş açısı için etkin tekerlek açıklığı kalibre edilir.'] },
      { check: [{ q: 'Robot kaldırıma daha uzaktan (köşeler 45 cm’de) geçerse ölçülen boşluk nasıl değişir?', a: `Koni o uzaklıkta daha geniştir: her uçta 45 · tan 15° ≈ ${fmt(45 * P12_TAN, 0)} cm kısalır. Aynı boşluk daha da kısa ölçülür; eşik geçiş uzaklığına bağlıdır.` }, { q: 'ESIK’i 30 yerine 45 yaparsan (kaldırım ~39 cm’de) ne olur?', a: 'Boşlukta ölçülen 39 cm eşiği hiç aşmaz; robot boşluk bulamaz. Eşik, araç yanı (~19) ile kaldırım (~39) arasında olmalıdır.' }, { q: 'Robot boşluğu ölçerken hızını iki katına çıkarırsan ölçülen uzunluk değişir mi?', a: 'Uzunluk süreden değil odometriden hesaplandığı için değişmemelidir. Ancak iki sonar ölçümü arasında alınan yol büyür ve kenarların konumu daha kaba yakalanır.' }, { q: 'Neden robot boşluğun sonunu gördükten sonra geri gelmek zorunda?', a: 'Boşluğun bittiğini ancak öndeki aracı görünce anlar; o anda ortayı geçmiştir. Uzunluğu bilmeden ortayı bilemez.' }] },
    ],
    setup: () => withProjectCode('Paralel park', ROBOT_CODE.parking.replace('const float GEREKEN = 25;', 'const float GEREKEN = 38;')),
    setupText: 'Robot sağ sonarla boşlukları ölçüyor ve **38 cm**’den uzun bir boşluk arıyor — gerçek ölçüye göre doğru, ama sonarın gördüğüne göre değil.',
    world: { robot: 'parking' },
    steps: [
      { text: 'Robot dünyasında **Paralel park** pistini seç ve başlat: robot iki boşluğu da **dar** bulur ve pistin sonundaki duvara gider.', check: () => onTrack('parking') && (robotStats()?.time ?? 0) > 8 && !robotStats()?.parkIn, why: 'Seri monitörde “Bosluk: 14,5 cm” ve “33,7 cm” yazar: 50 cm’lik boşluk bile 38’den kısa ölçülür.' },
      { kind: 'calc', text: 'Sonar konisi ±15°. Kaldırım **30 cm** uzaktayken bir aracın köşesi boşluğun bir ucunda kaç cm erken algılanır?', unit: 'cm', answer: 8, tol: 0.5, why: '30 · tan 15° = 30 · 0,268 ≈ 8 cm. İki uçta toplam ~16 cm.' },
      { kind: 'predict', text: 'Robot boşluğun ölçülen **ortasına** park ederse ne olur?', options: ['Bir uca kayar, çünkü koni ölçümü bozar', 'Doğru yere gelir: iki uç eşit kısaldığı için orta değişmez', 'Kaldırıma çarpar', 'Hiç duramaz'], answer: 1, why: 'Koni başı geç, sonu erken yakalar; ikisi aynı kadar: orta noktaya etkisi yok.' },
      { text: '**Kod görevi:** eşiği sonarın gördüğüne göre ayarla: robot dar boşluğu geçsin, 50 cm’lik boşluğa **çarpmadan** girip kaldırıma **paralel** (12°’den az) dursun.', code: true, solution: ROBOT_CODE.parking, check: (x) => { const s = robotStats(); return onTrack('parking') && !!s?.parkIn && s.collisions === 0 && s.parkAng < 12 && s.parkStill > 0.5 && noError(x); }, why: 'Ölçülen 14,5 cm < GEREKEN ≤ 33,7 cm olmalı; 25 cm dar boşluğu eler, uygun olanı seçer.' },
    ],
    quiz: [
      { q: 'HC-SR04 boşluğu neden gerçeğinden kısa ölçer?', options: ['Ses yavaş olduğu için', 'Geniş konisi araç köşelerini erken/geç görür', 'Arduino yavaş olduğu için', 'Kısa ölçmez'], answer: 1, explain: 'Koni içindeki en yakın cisim ölçülür; köşeler boşluğu iki uçtan kısaltır.' },
      { q: 'Boşluk uzunluğu hangi iki ölçümden hesaplanır?', options: ['İki sonar okumasının farkı', 'Boşluğun başlangıç ve bitişindeki odometri konumlarının farkı', 'Geçen süre × PWM', 'Pil gerilimi'], answer: 1, explain: 'bitis − bas: enkoderle bulunan x farkı.' },
      { q: 'Diferansiyel sürüşlü robot park ederken arabadan farklı olarak ne yapabilir?', options: ['Yan gidebilir', 'Yerinde dönebilir', 'Uçabilir', 'Hiçbir şey'], answer: 1, explain: 'Tekerlekleri ters yönde döndürünce merkez sabit kalır, robot yerinde döner.' },
    ],
    summary: ['Yan sensör eşiği boşluğun başını ve sonunu verir; uzunluk = odometri farkı.', 'Sonar konisi boşluğu iki uçtan ~d·tan 15° kısaltır; eşiği ölçülene göre koy.', 'Ölçülen ortası gerçek ortadır; diferansiyel sürüş yerinde dönerek park eder.'],
    further: 'Üçüncü aracı kaldırıp boşluğu açık bırak: robot ne yapar? Sonra ESIK’i 25 ve 35 yap; ölçülen boşluklar nasıl değişir? Seri monitörden izle.',
  },
  {
    id: 'l20-jiro',
    level: 20,
    title: '20.13 Jiroskop: kaygan zeminde yön tutma',
    tagline: 'Enkoder tekerleği ölçer, jiroskop gövdeyi: dönüşü gövdeden ölç',
    duration: '40 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', 'MPU6050 (I2C: A4/A5)', '2 × tekerlek enkoderi'],
    goals: ['Jiroskobun açısal hız (°/s) ölçtüğünü ve açının integralle bulunduğunu anlamak', 'Tekerlek kaymasının enkoder yön tahminini neden bozduğunu görmek', 'Dönüşü ve düz gidişi jiroskopla düzeltmek', 'Jiroskop kaymasının (drift) kaynağını bilmek'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonu yan çevirdiğinde ekran döner, drone rüzgârda burnunu sabit tutar, arabanın denge sistemi buzda savrulmayı fark eder. Hepsinde aynı küçük çip var: jiroskop. Tekerleğin ne yaptığına değil, gövdenin gerçekten ne kadar döndüğüne bakar. Zemin kaygansa ikisi aynı şey değildir.' },
      { h: 'Enkoder neyi ölçer, jiroskop neyi?' },
      { p: 'Enkoder **tekerleğin** ne kadar döndüğünü sayar. Tekerlek zemine tam tutunuyorsa bu gövdenin hareketidir; ama kaygan zeminde ya da sert dönüşte tekerlek **kayar**: tekerlek döner, gövde aynı kadar dönmez. Yön tahmini Δθ = (dL − dR)/B bu yüzden yanılır. Jiroskop ise **gövdenin** açısal hızını doğrudan ölçer; tekerlek kaysa da gerçek dönüşü görür.' },
      { table: { head: ['Özellik', 'Enkoder', 'Jiroskop (Z)'], rows: [['Ölçtüğü', 'tekerlek dönüşü', 'gövdenin dönüş hızı'], ['Kaymadan etkilenir mi?', 'evet', 'hayır'], ['Uzun sürede', 'yol hatası birikir', 'sıfır kayması (drift) birikir'], ['Yol (cm) ölçer mi?', 'evet', 'hayır']] } },
      { h: 'Hızdan açıya: integral' },
      { p: 'MPU6050’nin Z ekseni jiroskobu °/s verir (yukarı eksen, **sola dönüş +**). `mpu.update()` her çağrıldığında kütüphane hızı geçen süreyle çarpıp açıya ekler: **açı += ω·Δt**. Arabanın hız göstergesinden gidilen yolu bulmak gibidir: hızı kısa aralıklarla okuyup süreyle çarpar, toplarsın. Bu yüzden `update()`’i döngüde sık çağırmalısın; araya uzun `delay` girerse dönüşün bir kısmı kaçabilir.' },
      { formula: 'açı = Σ ω · Δt', where: 'ω: jiroskobun okuduğu açısal hız (°/s), Δt: iki okuma arasındaki süre (s)' },
      { p: 'Toplamanın bedeli vardır: ölçümdeki küçük ama **sabit** bir hata da toplanır. Jiroskop dururken tam 0 yerine 0,3 °/s okuyorsa açı her saniye 0,3° kayar. Buna **kayma (drift)** denir.' },
      { fig: plot({ series: [{ fn: (t) => 0.1 * t, label: '0,1 °/s', color: '#22c55e' }, { fn: (t) => J13_BIAS * t, label: `${fmt(J13_BIAS, 1)} °/s`, color: '#38bdf8' }, { fn: (t) => 0.5 * t, label: '0,5 °/s', color: '#f59e0b' }], x0: 0, x1: 120, y0: 0, y1: 60, xlabel: 'süre (s)', ylabel: 'açı hatası (°)' }), caption: 'Sıfır hatası sabit olsa bile açı hatası zamanla doğrusal büyür: robot dursa da kayma sürer.' },
      { h: 'İkisini birleştir' },
      { p: 'En iyisi ikisini birlikte kullanmak: **yolu** enkoderden, **yönü** jiroskoptan al. Düz giderken yön hatasını (hedef − açı) küçük bir P düzeltmesiyle sıfırla; dönerken hedef açıya yaklaşınca yavaşla, durunca kalan hatayı kısa bir düzeltmeyle kapat.' },
      { code: `mpu.update();
float e = hedefYon - mpu.getAngleZ();   // + ise sola dönmek gerek
int duz = constrain(e * 8, -60, 60);
motorlar(v - duz, v + duz);             // sağ hızlanır: sola döner` },
      { fig: loopFig('hedef yön', 'P', 'motor farkı', 'jiroskop ∫', 'yön', 'fark'), caption: 'Yön döngüsü: ölçüm tekerlekten değil gövdeden gelir; kayma döngünün içinde kalır ve düzeltilir.' },
      { box: 'tip', text: '`calcOffsets()` robot **dururken** jiroskobun sıfır değerini ölçer. Gerçek MPU6050’de bu yapılmazsa açı saniyede birkaç derece kayar. Manyetometresi olmayan IMU’da yaw uzun sürede yine kayar; dakikalarca giden robotlar pusula ya da çizgi gibi dış referansla düzeltilir.' },
      { box: 'mistake', text: 'Enkoderle 90° dönüp gerçekten 90° döndüğünü sanmak: kaygan zeminde örnek robot her dönüşte ~10° fazla döner; üç dönüşte 30° birikir ve kare açılır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: hızdan açıya', q: `Jiroskop ${fmt(J13_T, 1)} s boyunca −${J13_W} °/s okuyor. Robot hangi yöne, kaç derece döndü?`, given: [`ω = −${J13_W} °/s`, `t = ${fmt(J13_T, 1)} s`, 'sola dönüş +'], steps: [`Açı = ω · t = −${J13_W} · ${fmt(J13_T, 1)} = −${fmt(J13_ANG, 0)}°.`, 'İşaret eksi: dönüş sağa.'], result: `Robot sağa ${fmt(J13_ANG, 0)}° döndü. Kütüphane bu çarpımı tek seferde değil, her \`update()\` çağrısındaki küçük Δt’lerle toplayarak yapar.`, verify: [J13_ANG, 72, 0] } },
      { example: { title: 'Örnek 2: kayma ne kadar tutar?', q: `Gerçek bir jiroskobun sıfırı ${fmt(J13_BIAS, 1)} °/s kaymış. ${J13_T2} saniyelik bir görevin sonunda yön hatası kaç derece olur? Bu hatayla ${J13_SIDE} cm giden robot hedefi ne kadar ıskalar?`, given: [`sıfır hatası = ${fmt(J13_BIAS, 1)} °/s`, `süre = ${J13_T2} s`], steps: [`Açı hatası: ${fmt(J13_BIAS, 1)} · ${J13_T2} = ${fmt(J13_DRIFT, 0)}°.`, `Yana kayma: ${J13_SIDE} · sin ${fmt(J13_DRIFT, 0)}° ≈ ${fmt(J13_SIDE * Math.sin(toRad(J13_DRIFT)), 0)} cm.`], result: `${fmt(J13_DRIFT, 0)}° ve ≈ ${fmt(J13_SIDE * Math.sin(toRad(J13_DRIFT)), 0)} cm. Küçük görünen sıfır hatası bir buçuk dakikada kareyi bozar; başlangıçta dururken ofset ölçmek bu yüzden zorunludur.`, verify: [J13_DRIFT, 27, 0] } },
      { example: { title: 'Örnek 3: kaymalı dönüşün bedeli', q: `Kaygan zeminde enkoderle “90°” dönen robot gerçekte ${90 + J13_OVER}° dönüyor. Bir sonraki ${J13_SIDE} cm’lik kenarın sonunda köşeyi ne kadar ıskalar? Jiroskoplu kodda ${J13_ERR}° hata kalırsa düzeltme kaç PWM olur?`, given: [`açı hatası = ${J13_OVER}°`, `kenar = ${J13_SIDE} cm`, `düzeltme = hata · ${J13_KP}`], steps: [`Yana kayma: ${J13_SIDE} · sin ${J13_OVER}° ≈ ${fmt(J13_SLIP, 1)} cm.`, `Köşe dairesinin yarıçapı 10 cm: ${fmt(J13_SLIP, 1)} > 10, köşe ıskalanır.`, `Jiroskoplu düzeltme: ${J13_ERR} · ${J13_KP} = ${J13_ERR * J13_KP} PWM fark (sınır ±60).`], result: `Tek dönüşün ${J13_OVER}°’lik hatası ${J13_SIDE} cm sonra ≈ ${fmt(J13_SLIP, 0)} cm’dir ve köşe kaçar. Jiroskoplu sürümde ${J13_ERR}°’lik hata bile ${J13_ERR * J13_KP} PWM’lik farkla hemen kapatılır.`, verify: [J13_SLIP, 17.36, 0.01] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatördeki jiroskop idealdir: gürültüsü ve sıfır kayması **yoktur**, `calcOffsets()` hiçbir şey ölçmez. Kayma yalnızca gerçek donanımın sorunudur; Örnek 2’deki hata simülatörde görünmez.', 'Açı, `update()` çağrıları arasındaki süreyle toplanır ve bir aralık en çok 100 ms sayılır: daha uzun bekleme sırasında dönüşün fazlası kaybolur. Bu, simülatörde de görülür.', 'Kaygan bölgede sürtünme katsayısı 0,3’tür; tekerlek kayması modellenir ve enkoderli dönüşü bozar.', 'Gerçek MPU6050 titreşime ve sıcaklığa duyarlıdır; motor titreşimi okumaya gürültü ekler. Bunlar modellenmez.'] },
      { recap: ['Enkoder tekerleği, jiroskop gövdeyi ölçer; kaygan zeminde ikisi ayrışır.', 'Jiroskop açısal hız verir; açı bu hızın zamanla toplanmasıyla bulunur: açı += ω·Δt.', '`update()` sık çağrılmalı; uzun bekleme dönüşü kaçırır.', 'Toplama, sabit sıfır hatasını da biriktirir (kayma); dururken ofset ölçülür, uzun görevde dış referans gerekir.', 'Yolu enkoderden, yönü jiroskoptan al.'] },
      { check: [{ q: 'Robot 2 saniyede sola 90° döndü. Jiroskop ortalama kaç °/s okudu?', a: '90 / 2 = 45 °/s, işareti artı (sola dönüş +).' }, { q: 'Jiroskop robotun ne kadar yol gittiğini söyleyebilir mi?', a: 'Hayır. Yalnızca dönmeyi ölçer; düz gidişte okuması sıfırdır. Yol için enkoder gerekir.' }, { q: 'Tutunmanın iyi olduğu zeminde enkoderli dönüş neden daha az yanılır?', a: 'Tekerlek kaymadığı için tekerleğin aldığı yol gövdenin dönüşüne karşılık gelir; Δθ = (dL − dR)/B tutar.' }, { q: 'Döngüde `delay(300)` ile seri porta yazı yazdırıyorsun ve robot dönüşleri fazla dönüyor. Neden?', a: '`update()` 300 ms’de bir çağrılıyor; arada geçen dönüşün bir kısmı toplanmıyor. Ölçülen açı gerçeğin gerisinde kalır, robot hedefe varmadığını sanıp dönmeye devam eder.' }] },
    ],
    setup: () => withProjectCode('Jiroskopla kare', ROBOT_CODE.gyro.replace('const bool JIRO = true;', 'const bool JIRO = false;')),
    setupText: 'Robotta MPU6050 takılı ama kod yönü **yalnız enkoderle** ölçüyor (`JIRO = false`). Zemin kaygan (μ 0,3).',
    world: { robot: 'gyrosquare' },
    steps: [
      { text: 'Robot dünyasında **Kaygan zeminde kare** pistini seç ve başlat: robot köşeleri **ıskalar**, kare açılır.', check: () => onTrack('gyrosquare') && (robotStats()?.time ?? 0) > 10 && (robotStats()?.checkpoints ?? 0) < 3, why: 'Her yerinde dönüşte tekerlek kayar; enkoder 90° der ama gövde ~100° döner. Seri monitörde jiroskobun gördüğü gerçek yönü oku.' },
      { kind: 'calc', text: 'Jiroskop 0,5 s boyunca **180 °/s** okuyor. Robot kaç derece döndü?', unit: '°', answer: 90, tol: 0.5, why: 'Açı = ω·t = 180 × 0,5 = 90°. Kütüphane bunu küçük Δt adımlarıyla toplar.' },
      { kind: 'predict', text: 'Jiroskobun sıfırı **0,5 °/s** kaymış (calcOffsets yapılmamış). Robot 1 dakika dururken açı ne olur?', options: ['0° kalır', '~30° kayar', '~0,5° kayar', '90° olur'], answer: 1, why: '0,5 °/s × 60 s = 30°. Bu yüzden başlarken robot dururken ofset ölçülür.' },
      { text: '**Kod görevi:** yönü jiroskopla tut: robot **A, B, C** köşelerinden geçip başlangıca **5 cm’den yakın** dursun.', code: true, solution: ROBOT_CODE.gyro, check: (x) => { const s = robotStats(); return onTrack('gyrosquare') && s?.checkpoints >= 3 && !!s.goal && s.homeErr < 5 && s.collisions === 0 && noError(x); }, why: 'Dönüş hedef açıya göre jiroskopla bitirilir, düz gidişte açı hatası P ile düzeltilir: kayma dönüşü bozamaz.' },
    ],
    quiz: [
      { q: 'Kaygan zeminde enkoder yön tahmini neden yanılır?', options: ['Enkoder bozulur', 'Tekerlek kayar: dönen tekerlek gövdenin dönüşünü göstermez', 'Pil azalır', 'Yanılmaz'], answer: 1, explain: 'Enkoder tekerleği sayar, gövdeyi değil.' },
      { q: 'mpu.getAngleZ() nasıl bulunur?', options: ['Manyetik alandan', 'Jiroskop hızının zamanla integralinden (update() her çağrıldığında)', 'İvmeölçerden', 'Enkoderden'], answer: 1, explain: 'açı += ω·Δt; update() sık çağrılmalı.' },
      { q: 'Jiroskobun uzun süredeki zayıflığı nedir?', options: ['Kayma (drift): sıfır hatası birikir', 'Gürültüsüz olması', 'Yol ölçememesi değil', 'Hiçbiri'], answer: 0, explain: 'Küçük ofset hataları integralde birikir; dış referansla düzeltilir.' },
    ],
    summary: ['Enkoder tekerleği, jiroskop gövdeyi ölçer.', 'Açı = ∫ω dt: update() döngüde sık çağrılmalı; dururken ofset ölç.', 'Yolu enkoderden, yönü jiroskoptan al.'],
    further: 'JIRO = false ile robotu normal zeminli Odometri pistinde dene: enkoderli dönüş orada neden daha iyi? Sonra kayganlığı (μ) düşürüp jiroskoplu sürümün ne zaman zorlandığına bak.',
  },
  {
    id: 'l20-isik',
    level: 20,
    title: '20.14 Işığa giden robot: Braitenberg aracı',
    tagline: 'İki göz, iki teker: kabloları çaprazlamak davranışı değiştirir',
    duration: '30 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × LDR + 2 × 1 kΩ (A0/A1)'],
    goals: ['LDR’yi gerilim bölücüyle analog girişe bağlamak', 'Işık şiddetinin uzaklık ve açıyla nasıl değiştiğini görmek', 'Sensör farkını motor farkına çevirerek bir kaynağa yönelmek', 'Düz ve çapraz bağlantının (kaçan / saldıran araç) farkını anlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Pervane lambaya uçar, hamamböceği ışıktan kaçar, ayçiçeği güneşe döner. Hiçbiri “karar” vermez; duyu ile hareket arasındaki bağlantı böyle kuruludur. Bu derste aynı bağlantıyı iki sensör ve iki motorla kuracaksın ve tek bir işaretin, korkak bir robotu meraklı bir robota çevirdiğini göreceksin. Güneş panelini güneşe çeviren izleyiciler de bu fikirle çalışır.' },
      { h: 'LDR ve gerilim bölücü' },
      { p: 'LDR’nin direnci ışık arttıkça düşer (karanlıkta ~1 MΩ, aydınlıkta birkaç yüz Ω). Arduino direnç ölçemez, gerilim ölçer: LDR’yi 5 V ile analog giriş arasına, sabit bir direnci (burada **1 kΩ**) giriş ile toprak arasına koy. **V = 5 · 1k / (R_LDR + 1k)**: ışık arttıkça R_LDR düşer, gerilim yükselir. `analogRead` bu gerilimi 0–1023 arası bir sayıya çevirir: sayı = V / 5 · 1023.' },
      { fig: plot({ series: [{ fn: (lx) => adcOf(Math.max(lx, 1)), label: '1 kΩ', color: '#22c55e' }, { fn: (lx) => adcOf(Math.max(lx, 1), 10000), label: '10 kΩ', color: '#f59e0b' }], x0: 0, x1: 900, y0: 0, y1: 1250, xlabel: 'aydınlık (lx)', ylabel: 'analogRead', ticksY: [0, 250, 500, 750, 1000], ticksX: [0, 150, 300, 450, 600, 750, 900] }), caption: 'Simülatördeki LDR eğrisiyle bölücü çıkışı. 1 kΩ geniş bir aralıkta ayırt edebilir; 10 kΩ birkaç yüz lükste doyar.' },
      { h: 'Işık uzaklık ve açıyla zayıflar' },
      { p: 'Noktasal bir lambanın aydınlığı uzaklığın **karesiyle** azalır: 2 kat uzakta 4 kat az ışık. Nedeni geometridir: aynı ışık, yarıçapı iki katına çıkan kürenin dört kat büyük yüzeyine yayılır. Sensörler öne, ±30° dışa bakar: lamba sağdaysa sağ göz ona daha dik bakar ve daha çok ışık alır. İki göz arasındaki **fark**, lambanın hangi yanda olduğunu söyler; **toplam** ne kadar yakın olduğunu.' },
      { h: 'Düz ve çapraz bağlantı' },
      { fig: sketch(`${ARROW_DEF}${[0, 1].map((k) => { const x = 20 + k * 190; const cross = k === 1; return `<rect class="sk-s" x="${x + 20}" y="40" width="110" height="100" rx="8"/>${circ(x + 45, 40, 9)}${circ(x + 105, 40, 9)}<rect class="sk-s" x="${x + 8}" y="96" width="12" height="34" rx="2"/><rect class="sk-s" x="${x + 130}" y="96" width="12" height="34" rx="2"/>${sym.wire([[x + 45, 49], [cross ? x + 122 : x + 28, 100]])}${sym.wire([[x + 105, 49], [cross ? x + 28 : x + 122, 100]])}${T(x + 75, 158, cross ? 'çapraz: ışığa döner' : 'düz: ışıktan kaçar')}${T(x + 45, 22, 'sol göz')}${T(x + 110, 22, 'sağ göz')}`; }).join('')}`, 380, 168), caption: 'Üstten görünüş: her göz bir tekeri sürer. Düz bağlantıda aynı yandaki, çapraz bağlantıda karşı yandaki tekeri.' },
      { table: { head: ['Bağlantı', 'Sağ göz parlak →', 'Davranış'], rows: [['Düz (sol göz → sol teker)', 'sağ teker hızlanır, robot sola döner', 'ışıktan **kaçar** (korkak)'], ['Çapraz (sağ göz → sol teker)', 'sol teker hızlanır, robot sağa döner', 'ışığa **gider** (saldırgan)']] } },
      { p: 'Valentino Braitenberg bu basit araçlarla, hiçbir “karar” kodu olmadan canlı gibi görünen davranışlar çıkabildiğini göstermiştir. Kodda bağlantıyı çaprazlamak tek bir işaret değişikliğidir: **motorlar(BAZ + d, BAZ − d)** yerine **motorlar(BAZ − d, BAZ + d)**.' },
      { code: `int sol = analogRead(SOL_GOZ);
int sag = analogRead(SAG_GOZ);
if (sol + sag < KARANLIK) {
  motorlar(120, -120);                    // ışık yok: yerinde dön, ara
} else {
  int d = constrain((sag - sol) * K, -150, 150);
  motorlar(BAZ + d, BAZ - d);             // çapraz: sağ parlak → sol hızlı
}` },
      { p: 'Bu aslında bir **P denetleyicidir**: hata iki gözün farkı, kazanç K, çıkış motor farkıdır. Lamba tam karşıdayken fark sıfırdır ve robot düz gider. 20.9’daki koridor robotuyla aynı kalıp: orada iki sonarın, burada iki LDR’nin farkı.' },
      { box: 'tip', text: 'Lamba arkada kalınca iki göz de ortam ışığını (~20 lx) görür ve fark sıfırlanır: robot dümdüz uzaklaşır. Toplam bir eşiğin altındaysa yerinde dönerek ışığı aramak bu durumu çözer.' },
      { box: 'mistake', text: 'Bölücüde direnci çok büyük seçmek (ör. 10 kΩ): aydınlıkta ölçüm ~1000’de doyar, iki göz arasındaki fark kaybolur. Direnç, ölçmek istediğin ışık aralığındaki LDR direncine yakın olmalı.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: lüksten analogRead’e', q: `Simülatördeki LDR ${I14_LUX} lx’te ≈ ${fmt(I14_R, 0)} Ω’dur. 1 kΩ’luk bölücüde analog girişte kaç volt olur, \`analogRead\` kaç döndürür?`, given: [`R_LDR ≈ ${fmt(I14_R, 0)} Ω`, 'R = 1000 Ω', 'V_besleme = 5 V'], steps: [`V = 5 · 1000 / (${fmt(I14_R, 0)} + 1000) ≈ ${fmt(I14_V)} V.`, `Sayı = ${fmt(I14_V)} / 5 · 1023 ≈ ${I14_ADC}.`], result: `≈ ${fmt(I14_V)} V, analogRead ≈ ${I14_ADC}. Aralığın ortasına yakın: hem daha karanlığı hem daha aydınlığı ayırt etmeye yer var.`, verify: [I14_V, 1.934, 0.001] } },
      { example: { title: 'Örnek 2: gözlerden tekerlere', q: `Sol göz ${I14_L}, sağ göz ${I14_Rr} okuyor. K = ${fmt(I14_K, 1)}, BAZ = ${I14_BASE}. Çapraz ve düz bağlantıda motorlara ne gider?`, given: ['d = (sağ − sol) · K', 'çapraz: motorlar(BAZ + d, BAZ − d)'], steps: [`Toplam ${I14_L + I14_Rr} > 330: ışık görünüyor, arama yok.`, `d = (${I14_Rr} − ${I14_L}) · ${fmt(I14_K, 1)} = ${I14_D}.`, `Çapraz: sol = ${I14_BASE} + ${I14_D} = ${I14_BASE + I14_D}, sağ = ${I14_BASE} − ${I14_D} = ${I14_BASE - I14_D}.`, `Düz: sol = ${I14_BASE - I14_D}, sağ = ${I14_BASE + I14_D}.`], result: `Çaprazda sol ${I14_BASE + I14_D}, sağ ${I14_BASE - I14_D}: robot sağa, ışığa döner. Düzde tam tersi olur ve robot ışıktan uzaklaşır. Sağ teker ${I14_BASE - I14_D} PWM ile ölü bölgenin altında kalıp neredeyse durur; robot o tekerin çevresinde döner.`, verify: [I14_BASE + I14_D, 214, 0] } },
      { example: { title: 'Örnek 3: ters kare yasası', q: `Lambadan ${I14_D1} cm uzakta, tam karşıdan ${I14_E1} lx ölçüyorsun. ${I14_D2} cm’ye çekilirsen lambadan gelen aydınlık kaç lx olur?`, given: [`E₁ = ${I14_E1} lx, d₁ = ${I14_D1} cm`, 'E ∝ 1 / d²'], steps: [`Uzaklık oranı: ${I14_D2} / ${I14_D1} = ${I14_D2 / I14_D1}.`, `Aydınlık oranı: 1 / ${I14_D2 / I14_D1}² = 1 / ${(I14_D2 / I14_D1) ** 2}.`, `E₂ = ${I14_E1} / ${(I14_D2 / I14_D1) ** 2} ≈ ${fmt(I14_E2, 0)} lx.`], result: `≈ ${fmt(I14_E2, 0)} lx. Uzaklık 3 katına çıkınca ışık 9’da birine iner; uzakta iki göz arasındaki fark da küçülür ve robot lambayı zor bulur.`, verify: [I14_E2, 88.89, 0.001] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde lamba noktasaldır; aydınlık uzaklığın karesiyle, ayrıca sensörün bakış açısıyla azalır ve ortam ışığına eklenir. Duvarlardan yansıma ve gölge **modellenmez**: kutunun arkasındaki lamba da görünür.', 'İki LDR özdeştir. Gerçek LDR’lerin toleransı geniştir (aynı ışıkta %20–30 fark olağandır); önce iki gözü eşit ışıkta okuyup farkı kodda düzeltmen gerekir.', 'Gerçek LDR yavaştır: ışık değişince direncin oturması onlarca milisaniye sürer. Simülatörde tepki anlıktır.', 'Simülatör `analogWrite` değerini 255’e kırpar. Gerçek Uno’da 255’ten büyük değer taşar (280 → 24); `BAZ + d` toplamını `constrain` ile sınırla.'] },
      { recap: ['LDR + sabit direnç bir gerilim bölücüdür: ışık artınca analog girişteki gerilim yükselir.', 'Bölücü direnci, ölçülecek ışık aralığındaki LDR direncine yakın seçilir; çok büyük direnç doyurur.', 'Aydınlık uzaklığın karesiyle azalır.', 'İki gözün farkı yönü, toplamı yakınlığı verir.', 'Düz bağlantı ışıktan kaçırır, çapraz bağlantı ışığa götürür; fark yalnızca bir işarettir.', 'Işık görünmüyorsa (toplam küçükse) yerinde dönerek ara.'] },
      { check: [{ q: 'LDR ile sabit direncin yerini değiştirirsen (LDR toprak tarafında) ışık artınca okuma ne olur?', a: 'Azalır. Bu kez gerilim LDR’nin üzerinden okunur; direnci düştükçe payı küçülür. Kodda farkın işaretini çevirmen gerekir.' }, { q: 'Lamba tam önde ama robot ona varmadan sağa sola salınıyor. Hangi sabitle oynarsın?', a: 'K kazancını küçültürsün. Büyük K, küçük farka büyük dönüşle karşılık verir ve robot hedefi aşar: yalnız P’li denetimin bilinen salınımı.' }, { q: 'İki göz de 150 okuyor. Robot ne yapar, neden?', a: 'Toplam 300 < 330 olduğundan “ışık yok” sayılır; robot yerinde dönerek arar. Fark sıfır olsa da düz gitmez.' }, { q: 'Gözleri ±30° yerine tam ileri (0°) baktırsan ne kaybedersin?', a: 'İki göz hemen hemen aynı ışığı alır; fark küçülür ve yön bilgisi zayıflar. Dışa bakan gözler, lambanın hangi yanda olduğunu belirginleştirir.' }] },
    ],
    setup: () => withProjectCode('Işığa giden robot', ROBOT_CODE.light.replace('motorlar(BAZ + d, BAZ - d);                // çapraz: sağ parlak → sol hızlı → sağa dön', 'motorlar(BAZ - d, BAZ + d);                // düz: sağ parlak → sağ hızlı → sola dön')),
    setupText: 'Robotun iki LDR gözü var ama kod **düz** bağlı: sağ göz parlaksa sağ teker hızlanıyor.',
    world: { robot: 'light' },
    steps: [
      { text: 'Robot dünyasında **Işığa git** pistini seç ve başlat: robot lambadan **kaçar**, hiçbir lambaya varamaz.', check: () => onTrack('light') && (robotStats()?.time ?? 0) > 10 && (robotStats()?.checkpoints ?? 0) === 0, why: 'Düz bağlantıda parlak taraftaki teker hızlanır ve robot ışıktan uzağa döner. HUD’daki 💡 satırında iki gözün lüksünü izle.' },
      { kind: 'calc', text: 'LDR 300 lx’te **650 Ω**. 1 kΩ’luk bölücüde analog girişteki gerilim kaç volt?', unit: 'V', answer: 3.03, tol: 0.05, why: 'V = 5 · 1000 / (650 + 1000) ≈ 3,03 V → analogRead ≈ 620.' },
      { kind: 'predict', text: 'Robot lambaya olan uzaklığını **yarıya** indirirse LDR’nin gördüğü ışık ne olur?', options: ['Yarıya iner', 'Aynı kalır', '2 katına çıkar', '~4 katına çıkar'], answer: 3, why: 'Aydınlık 1/d² ile değişir: uzaklık yarıya inince ışık 4 kat artar.' },
      { text: '**Kod görevi:** bağlantıyı çaprazla: robot **A, B, C** lambalarına sırayla ulaşsın, kutuya çarpmasın.', code: true, solution: ROBOT_CODE.light, check: (x) => { const s = robotStats(); return onTrack('light') && s?.checkpoints >= 3 && s.collisions === 0 && noError(x); }, why: 'Sağ göz parlaksa sol teker hızlanır ve robot ışığa döner; lamba arkadayken yerinde dönüp arar.' },
    ],
    quiz: [
      { q: 'LDR’yi analog girişe neden bir dirençle (bölücü) bağlarız?', options: ['Arduino gerilim ölçer; bölücü direnç değişimini gerilime çevirir', 'LDR’yi korumak için', 'Gerek yok', 'PWM için'], answer: 0, explain: 'V = 5 · R / (R_LDR + R).' },
      { q: 'Çapraz bağlı Braitenberg aracı ne yapar?', options: ['Işıktan kaçar', 'Işığa yönelir', 'Durur', 'Geri gider'], answer: 1, explain: 'Parlak taraftaki göz karşı tekeri hızlandırır: robot ışığa döner.' },
      { q: 'Lamba 3 kat uzaklaşırsa ışık ne olur?', options: ['1/3', '1/9', 'Aynı', '3 kat'], answer: 1, explain: 'Ters kare yasası: 1/3² = 1/9.' },
    ],
    summary: ['LDR + sabit direnç = ışığa bağlı gerilim.', 'İki göz farkı yönü, toplamı yakınlığı söyler.', 'Düz bağlantı kaçar, çapraz bağlantı yönelir.'],
    further: 'K kazancını 0,2 ve 1,5 yap: robot nasıl salınıyor? Sonra iki aracı karıştır: ışığa git ama çok yaklaşınca yavaşla (toplam büyüdükçe BAZ’ı düşür) — Braitenberg’in “sevgi” aracı.',
  },
  {
    id: 'l20-supurge',
    level: 20,
    title: '20.15 Robot süpürge: alan kapsama',
    tagline: 'Harita yoksa da oda süpürülür: çarp, dön, spiral at',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × mikro anahtar (tampon, pin 2/3)'],
    goals: ['Tampon anahtarını INPUT_PULLUP ile okumak', 'Alan kapsama (coverage) oranını anlamak', 'Dönüş açısının kapsamayı nasıl değiştirdiğini görmek', 'Köşe tuzağından ve tekrar süpürmeden kaçınmak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Robot süpürge, evlere giren ilk gerçek robottur ve ilk modeller şaşırtıcı derecede “aptaldı”: harita yok, kamera yok, yalnızca bir tampon. Yine de odayı temizlerlerdi. Aynı soru çim biçme robotunda, tarla ilaçlayan drone’da ve boya robotunda da sorulur: bir alanın **her yerinden** en az bir kez nasıl geçerim? Buna **alan kapsama** problemi denir.' },
      { h: 'Harita olmadan süpürmek' },
      { p: 'Ucuz robot süpürgelerin çoğunda kamera ya da lidar yoktur: önde iki **tampon anahtarı** vardır. Robot düz gider, çarpınca geri çekilir, bir miktar döner ve yeniden düz gider. Bu basit kural, odanın her yerine **zamanla** ulaşır; ölçü, belli bir sürede süpürülen alanın oranıdır: **kapsama = süpürülen / süpürülebilir alan**.' },
      { h: 'Dönüş açısı neden önemli?' },
      { p: 'Robot her çarpmada **180°** dönerse aynı çizgide gidip gelir: yalnızca bir şeridi tekrar tekrar süpürür. Açı 180° değilse robot bilardo topu gibi farklı doğrultularda seker ve oda karışır. Küçük bir **rastgele** ek, robotun aynı döngüye girmesini önler.' },
      { fig: sketch(`<rect class="sk-s" x="14" y="20" width="160" height="110" rx="2"/><rect class="sk-s" x="206" y="20" width="160" height="110" rx="2"/>${sym.wire([[24, 70], [164, 70]])}${sym.wire([[24, 78], [164, 78]])}${sym.wire([[216, 120], [270, 30], [330, 120], [356, 60], [300, 30], [226, 96], [290, 120], [356, 100]])}${T(94, 148, '180° dönüş: tek şerit')}${T(286, 148, 'farklı açı: oda dolaşılır')}`, 380, 158), caption: 'Aynı sürede iki robotun izi (üstten). Soldaki hep geldiği yoldan döner; sağdaki her çarpmada yeni bir doğrultuya sapar.' },
      { table: { head: ['Strateji', 'Artısı', 'Eksisi'], rows: [['180° geri dön', 'basit', 'aynı şerit: kapsama çok düşük'], ['sabit tuhaf açı (bilardo)', 'odayı dolaşır', 'bazı odalarda döngüye girer'], ['rastgele açı', 'döngüye girmez', 'aynı yerden yine geçebilir'], ['spiral', 'açık alanı hızla ve düzgün süpürür', 'engele çarpınca biter'], ['harita + şerit şerit (lidarlı)', 'en verimli', 'pahalı sensör ve konum gerekir']] } },
      { p: 'Spiralde dış teker sabit, iç teker zamanla hızlanır: dönüş yarıçapı büyür ve robot içten dışa halkalar çizer. Halkalar arası uzaklık gövde genişliğinden küçük kalırsa arada boşluk kalmaz.' },
      { h: 'Rastgele dolaşmanın matematiği' },
      { p: 'Rastgele dolaşan robot, daha önce süpürdüğü yerden yine geçer. Oda ne kadar temizse, yeni geçilen şeridin o kadar büyük kısmı zaten temizdir: kalan kirli alan her geçişte **aynı oranda** azalır. Böyle azalan şeyler üstel davranır: **kapsama ≈ 1 − e^(−iz / alan)**. Burada iz, robotun bıraktığı toplam şerit alanıdır (genişlik × yol).' },
      { fig: plot({ series: [{ fn: (x) => 1 - Math.exp(-x), label: 'rastgele', color: '#f59e0b' }, { fn: (x) => Math.min(1, x), label: 'hiç tekrar yok', color: '#22c55e', dash: true }], x0: 0, x1: 4, y0: 0, y1: 1.3, xlabel: 'iz / oda alanı', ylabel: 'kapsama', ticksY: [0, 0.25, 0.5, 0.75, 1] }), caption: 'İlk geçişler çok kazandırır, sonrakiler giderek az. Kesikli çizgi, hiç üst üste binmeden süpüren ideal (haritalı) robottur.' },
      { h: 'Tampon anahtarı' },
      { box: 'tip', text: 'Anahtarın bir ucu GND’ye, öbürü pine; `pinMode(pin, INPUT_PULLUP)`. Basılınca pin LOW olur. Ek direnç gerekmez.' },
      { code: `bool sol = basili(TAMPON_SOL), sag = basili(TAMPON_SAG);
if (sol || sag) {
  motorlar(-150, -150); delay(220);                 // geri çekil
  int yon = sol && !sag ? 1 : (sag && !sol ? -1 : (random(2) ? 1 : -1));
  int sure = DONUS + random(RASTGELE + 1);          // rastgele ek
  if (millis() - sonCarpma < 1200) sure += 350;     // köşe: daha çok dön
  sonCarpma = millis();
  motorlar(170 * yon, -170 * yon); delay(sure);
}` },
      { p: 'İki tampon yalnızca “çarptım” demez, **hangi yandan** çarptığını da söyler: sol tampon basıldıysa engel soldadır, robot sağa döner. İkisi birden basıldıysa engel tam öndedir ve yön yazı turayla seçilir.' },
      { box: 'mistake', text: 'Köşede hep aynı kısa açıyla dönmek: robot iki duvar arasında sekip durur. Art arda iki çarpma olduysa (ör. 1,2 s içinde) daha çok dön.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: en iyi durumda süpürülen alan', q: `Robot ${V15_W} cm genişliğinde, ortalama ${V15_V} cm/s hızla ${V15_T} saniye çalışıyor. Hiç üst üste binmeseydi kaç m² süpürürdü?`, given: [`genişlik = ${V15_W} cm`, `hız = ${V15_V} cm/s`, `süre = ${V15_T} s`], steps: [`Yol: ${V15_V} · ${V15_T} = ${V15_V * V15_T} cm = ${fmt((V15_V * V15_T) / 100, 1)} m.`, `Alan: ${fmt(V15_W / 100, 2)} m · ${fmt((V15_V * V15_T) / 100, 1)} m = ${fmt(V15_AREA)} m².`], result: `En çok ${fmt(V15_AREA)} m². Bu bir üst sınırdır: dönüşlerde ve geri çekilmelerde yol alınmaz, şeritler de üst üste biner.`, verify: [V15_AREA, 4.05, 0.001] } },
      { example: { title: 'Örnek 2: rastgele dolaşmada gerçek kapsama', q: `Aynı robot ${V15_ROOM} m²’lik boş bir odada rastgele dolaşıyor ve ${fmt(V15_AREA)} m² iz bırakıyor. Kapsama yaklaşık yüzde kaç olur?`, given: ['kapsama ≈ 1 − e^(−iz / alan)'], steps: [`iz / alan = ${fmt(V15_AREA)} / ${V15_ROOM} = ${fmt(V15_AREA / V15_ROOM)}.`, `e^(−${fmt(V15_AREA / V15_ROOM)}) ≈ ${fmt(Math.exp(-V15_AREA / V15_ROOM), 3)}.`, `Kapsama ≈ 1 − ${fmt(Math.exp(-V15_AREA / V15_ROOM), 3)} = ${fmt(V15_COV, 3)}.`], result: `≈ %${fmt(V15_COV * 100, 0)}. Üst üste binmeseydi %${fmt((V15_AREA / V15_ROOM) * 100, 0)} olurdu; aradaki fark, aynı yerden tekrar geçmenin bedelidir.`, verify: [V15_COV, 0.555, 0.01] } },
      { example: { title: 'Örnek 3: %90 için ne kadar süre?', q: `Aynı odada rastgele dolaşarak %${fmt(V15_TARGET * 100, 0)} kapsamaya ulaşmak için kaç m² iz, kaç saniye gerekir? Haritalı robot aynı işi ne kadar sürede yapardı?`, given: [`oda = ${V15_ROOM} m²`, `süpürme hızı = ${fmt(V15_W / 100, 2)} · ${fmt(V15_V / 100, 2)} = ${fmt((V15_W / 100) * (V15_V / 100), 3)} m²/s`], steps: [`1 − e^(−x) = 0,9 → x = ln 10 ≈ ${fmt(-Math.log(1 - V15_TARGET), 2)}.`, `İz: ${fmt(-Math.log(1 - V15_TARGET), 2)} · ${V15_ROOM} ≈ ${fmt(V15_TRAIL, 1)} m².`, `Süre: ${fmt(V15_TRAIL, 1)} / ${fmt((V15_W / 100) * (V15_V / 100), 3)} ≈ ${fmt(V15_TIME, 0)} s.`, `Haritalı: 0,9 · ${V15_ROOM} / ${fmt((V15_W / 100) * (V15_V / 100), 3)} = ${fmt((0.9 * V15_ROOM) / ((V15_W / 100) * (V15_V / 100)), 0)} s.`], result: `Rastgele ≈ ${fmt(V15_TIME, 0)} s (${fmt(V15_TIME / 60, 1)} dk), haritalı ≈ ${fmt((0.9 * V15_ROOM) / ((V15_W / 100) * (V15_V / 100)), 0)} s. Rastgele süpürge işi yapar ama yaklaşık ${fmt(V15_TIME / ((0.9 * V15_ROOM) / ((V15_W / 100) * (V15_V / 100))), 1)} kat uzun sürer; ucuz sensörün bedeli zamandır.`, verify: [V15_TIME, 255.8, 0.01] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatör odayı küçük karelere böler; robotun üstünden geçtiği kareler “temiz” sayılır. Mobilya altındaki kareler süpürülebilir alana dahil değildir.', 'Tampon anahtarı ideal bir anahtardır: **sıçrama (bounce) modellenmez**. Gerçek anahtar basılırken birkaç milisaniye açılıp kapanır; kod zaten çarpmadan sonra uzun süre beklediği için burada sorun olmaz.', '1 − e^(−x) formülü tam rastgele hareket için bir yaklaşımdır. Gerçek oda ve bu simülasyon, duvarların ve mobilyanın biçimine göre bundan sapar.', 'Gerçek süpürgede uçurum (merdiven) sensörü, tekerlek sıkışma algısı ve pil yönetimi de vardır; bunlar bu derste yoktur.'] },
      { recap: ['Kapsama = süpürülen alan / süpürülebilir alan.', '180° dönüş aynı şeridi süpürür; farklı ve biraz rastgele açılar robotu odaya dağıtır.', 'Rastgele dolaşmada kapsama ≈ 1 − e^(−iz / alan): ilk dakikalar verimli, son yüzdeler pahalıdır.', 'Tampon INPUT_PULLUP ile okunur: basılıyken LOW. İki tampon çarpmanın yanını da söyler.', 'Spiral açık alanı düzenli süpürür; art arda çarpmada uzun dönüş köşeden çıkarır.'] },
      { check: [{ q: 'Oda alanının tam iki katı kadar iz bırakan rastgele robotun kapsaması yaklaşık kaçtır?', a: `1 − e^(−2) ≈ %${fmt((1 - Math.exp(-2)) * 100, 0)}. İki kat emekle bile odanın bir kısmı el değmemiş kalır.` }, { q: 'Yalnızca sol tampon basıldı. Kod robotu hangi yöne döndürür, neden?', a: 'Sağa. Engel soldadır; ondan uzaklaşan yöne dönmek bir sonraki çarpmayı geciktirir.' }, { q: 'RASTGELE = 0 ve DONUS sabit bir “tuhaf” açı verecek şekilde ayarlı. Risk nedir?', a: 'Robot dikdörtgen bir odada kendini tekrar eden kapalı bir yola girebilir ve hep aynı birkaç şeridi süpürür. Küçük rastgelelik bu döngüyü kırar.' }, { q: 'Robotu iki kat geniş yapsan aynı sürede kapsama nasıl değişir?', a: 'İz alanı iki katına çıkar; üs iki kat büyür. Kapsama artar ama iki katına çıkmaz (üstel doyma), ayrıca geniş robot dar aralıklara giremez.' }] },
    ],
    setup: () => withProjectCode('Robot süpürge', ROBOT_CODE.vacuum.replace('const int DONUS = 250;', 'const int DONUS = 700;').replace('const int RASTGELE = 150;', 'const int RASTGELE = 0;')),
    setupText: 'Robotun kodu her çarpmada yaklaşık **180°** dönüyor (`DONUS = 700`, `RASTGELE = 0`).',
    world: { robot: 'vacuum' },
    steps: [
      { text: 'Robot dünyasında **Robot süpürge: oda** pistini seç ve başlat: robot aynı şeritte gidip gelir, 60 s’de odanın **%40’ından azını** süpürür.', check: () => onTrack('vacuum') && (robotStats()?.time ?? 0) > 60 && (robotStats()?.cleaned ?? 1) < 0.4, why: '180° dönen robot geldiği yoldan geri gider. Üstten görünümde süpürülen (toz kalkmış) şeride bak.' },
      { kind: 'calc', text: 'Robot 18 cm genişliğinde ve 30 cm/s hızla gidiyor. Hiç üst üste binmeden 60 s’de en çok kaç m² süpürebilir?', unit: 'm²', answer: 3.24, tol: 0.05, why: 'Alan = genişlik × yol = 0,18 m × (0,30 × 60) m = 3,24 m².' },
      { kind: 'predict', text: 'Oda 6 m² ve robot rastgele dolaşırken toplam 6 m² iz bırakıyor. Kapsama yaklaşık ne olur?', options: ['%100', '~%63', '~%30', '~%95'], answer: 1, why: 'Rastgele dolaşmada aynı yerden yine geçilir: kapsama ≈ 1 − e^(−iz/alan) = 1 − e^(−1) ≈ %63.' },
      { text: '**Kod görevi:** dönüş açısını değiştir, rastgelelik ve spiral ekle: robot **90 saniyede** odanın en az **%55’ini** süpürsün.', code: true, solution: ROBOT_CODE.vacuum, check: (x) => { const s = robotStats(); return onTrack('vacuum') && (s?.cleaned ?? 0) >= 0.55 && s.time <= 90 && noError(x); }, why: '180°’den farklı ve biraz rastgele açılar robotu odaya dağıtır; spiral açık alanı düzenli süpürür.' },
    ],
    quiz: [
      { q: 'Her çarpmada 180° dönen süpürgenin kapsaması neden düşük?', options: ['Yavaş gittiği için', 'Aynı şeritte gidip gelir', 'Tampon çalışmaz', 'Pil biter'], answer: 1, explain: 'Geldiği yoldan döner; yeni alana gitmez.' },
      { q: 'Tampon anahtarı INPUT_PULLUP ile bağlıysa basılıyken pin ne okur?', options: ['HIGH', 'LOW', '512', 'Değişken'], answer: 1, explain: 'Anahtar pini GND’ye bağlar.' },
      { q: 'Spiralde robot neden içten dışa halkalar çizer?', options: ['İki teker aynı hızda', 'İç teker zamanla hızlanır, dönüş yarıçapı büyür', 'Tekerler ters döner', 'Rastgele'], answer: 1, explain: 'Hız farkı azaldıkça yarıçap büyür.' },
    ],
    summary: ['Kapsama = süpürülen / süpürülebilir alan.', '180° dönüş aynı şeridi süpürür; farklı ve biraz rastgele açılar odayı dolaşır.', 'Spiral açık alanı, art arda çarpmada uzun dönüş köşeleri çözer.'],
    further: 'RASTGELE ve DONUS değerleriyle oyna, kapsamayı karşılaştır. Önüne bir HC-SR04 ekle: duvara yaklaşınca yavaşla, çarpmadan dön. Sonra duvar takibi (kenar süpürme) modu ekle: süpürgeler duvar diplerini böyle temizler.',
  },
  {
    id: 'l20-hiz',
    level: 20,
    title: '20.16 Hız denetimi: tepede sabit hız (enkoder + PI)',
    tagline: 'Aynı PWM her yerde aynı hızı vermez: hızı ölç, farkı kapat',
    duration: '35 dk',
    parts: ['Arduino Uno', 'L298N', '2 × TT motor', '2 × tekerlek enkoderi (pin 2/3, CHANGE)'],
    goals: ['Enkoder kenarlarından hız (cm/s) hesaplamak', 'Açık ve kapalı çevrim denetimin farkını görmek', 'PI’de P ve I terimlerinin işini ayırmak', 'Ölçüm kabalığını süzgeçle yumuşatmak ve integral sarmasını sınırlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Hız sabitleyiciyi 100 km/sa’e ayarlarsın; yokuşta araba kendiliğinden gaz verir, inişte gazı keser. Yürüyen merdiven dolu da olsa boş da olsa aynı hızda döner; matkap sert malzemede devrini korur. Hepsi aynı şeyi yapar: hızı **ölçer** ve farkı kapatır. Ölçmeyen sistem, koşullar değişince fark etmeden yavaşlar.' },
      { h: 'Açık çevrim neden yetmez?' },
      { p: `Düz zeminde **PWM ${H16_PWM}** robotu ~24 cm/s sürer. Yokuşta yerçekimi geri çeker: aynı PWM motoru zorlar, hız düşer, dik yokuşta robot durur. İnişte tersine hızlanır. Pil gerilimi düştükçe de hız değişir. **Açık çevrim** denetim (sabit PWM) bunların hiçbirini görmez: komutu verir, sonucuna bakmaz. **Kapalı çevrim** ise sonucu ölçüp komutu düzeltir.` },
      { fig: plot({ series: [{ fn: (v) => pwmFor(v), label: 'düz zemin', color: '#22c55e' }, { fn: (v) => pwmFor(v, H16_INEED), label: `yokuş (${fmt(toDeg(H16_ANGLE), 1)}°)`, color: '#f59e0b' }], x0: 0, x1: 50, y0: 60, y1: 220, xlabel: 'istenen hız (cm/s)', ylabel: 'gereken PWM', hlines: [{ y: H16_PWM, label: `PWM ${H16_PWM}` }], vlines: [{ x: H16_TARGET, label: 'hedef' }] }), caption: 'Simülatör modelinden hesap: aynı hız için yokuşta belirgin biçimde daha çok PWM gerekir. Sabit PWM çizgisi yokuş eğrisinin hep altında kalır.' },
      { h: 'Hızı ölç: enkoder' },
      { p: `Disk turda ${SLOTS} yarıklı; CHANGE kesmesi her kenarı sayar: turda **${2 * SLOTS} kenar**, kenar başına ${fmt(CIRC)} / ${2 * SLOTS} ≈ **${fmt(STEP_C)} cm**. 100 ms’de sayılan kenar × ${fmt(STEP_C)} / 0,1 s = hız (cm/s). 100 ms’de ~6 kenar sayıldığı için ölçüm ±5 cm/s kabadır: yeni değeri eskisiyle **harmanlamak** (alçak geçiren süzgeç) gürültüyü azaltır.` },
      { formula: 'v = kenar × adım / Δt', where: `adım ≈ ${fmt(STEP_C)} cm (CHANGE), Δt: sayım penceresi (s)` },
      { p: 'Pencereyi seçmek bir takastır. Kısa pencere hızlı tepki verir ama az kenar sayar, ölçüm basamaklı olur. Uzun pencere pürüzsüz ölçer ama denetleyici geç kalır. Süzgeç arada bir yol sunar: kısa pencereyle ölç, sonucu yumuşat.' },
      { h: 'PI denetleyici' },
      { fig: loopFig(`hedef ${H16_TARGET}`, 'PI + taban', 'motor', 'enkoder', 'hız', 'PWM'), caption: 'Her tekerin kendi döngüsü vardır: hız ölçülür, hedefle karşılaştırılır, PWM düzeltilir.' },
      { table: { head: ['Terim', 'Ne yapar', 'Çok büyükse'], rows: [['İleri besleme (taban PWM)', 'düzde gereken PWM’i baştan verir', 'hedefi aşar'], ['P = KP · hata', 'hataya anında tepki', 'salınım (gürültülü ölçümü büyütür)'], ['I = KI · ∫hata', 'yokuşta gereken ek PWM’i kendisi bulur, kalıcı hatayı sıfırlar', 'yavaş salınım, sarma (windup)']] } },
      { p: 'Yokuşta hata uzun süre pozitif kalır: **I terimi** birikerek PWM’i yükseltir ve hızı hedefe çeker. Tepeye varınca birikmiş I fazladır: robot hızlanır, hata negatif olur ve I azalır. İntegrali **sınırlamak** (constrain) bu sarmayı küçültür.' },
      { code: `int pi(float v, float &integral) {
  float e = HEDEF - v;
  integral = constrain(integral + e * 0.1, -12, 12);   // sarma sınırı
  return constrain(ILERI + KP * e + KI * integral, -255, 255);
}
// 100 ms'de bir:
vSol = 0.5 * vSol + 0.5 * (a - oncekiSol) * ADIM / dt; // süzgeç
motorlar(pi(vSol, iSol), pi(vSag, iSag));` },
      { p: '**İleri besleme**, denetleyicinin tahminidir: “düzde bu hız için aşağı yukarı şu PWM gerekir” der ve onu baştan verir. PI yalnızca tahminin tutmadığı kısmı düzeltir; böylece integralin sıfırdan dolmasını beklemek gerekmez.' },
      { box: 'tip', text: 'Her teker için ayrı PI kullan: iki teker aynı hızda kalınca robot düz gider; tekerlerden biri kayarsa ötekini beklemez.' },
      { box: 'mistake', text: 'Denetimi çok sık çalıştırmak: 10 ms’de bir hız ölçersen arada ya 0 ya 1 kenar sayılır, hız 0 ile 50 cm/s arasında zıplar ve P terimi motoru titretir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: kenardan hıza, süzgeçle', q: `${fmt(H16_DT * 1000, 0)} ms’lik pencerede ${H16_N} kenar sayıldı. Ham hız kaç cm/s? Tek kenarlık fark hızı ne kadar değiştirir? Önceki süzülmüş hız ${H16_VOLD} cm/s ise yeni süzülmüş değer kaç olur?`, given: [`adım = ${fmt(STEP_C, 3)} cm`, 'süzgeç: v = 0,5 · eski + 0,5 · yeni'], steps: [`Ham hız: ${H16_N} · ${fmt(STEP_C, 3)} / ${fmt(H16_DT, 1)} ≈ ${fmt(H16_V, 1)} cm/s.`, `Çözünürlük: 1 · ${fmt(STEP_C, 3)} / ${fmt(H16_DT, 1)} ≈ ${fmt(H16_RES, 1)} cm/s (kenar başına).`, `Süzgeç: 0,5 · ${H16_VOLD} + 0,5 · ${fmt(H16_V, 1)} ≈ ${fmt(H16_VNEW, 1)} cm/s.`], result: `Ham ≈ ${fmt(H16_V, 1)} cm/s, süzülmüş ≈ ${fmt(H16_VNEW, 1)} cm/s. Ölçüm ancak ${fmt(H16_RES, 1)} cm/s’lik basamaklarla değişebilir; süzgeç bu basamağı yarıya indirir ama tepkiyi de geciktirir.`, verify: [H16_V, 25.92, 0.001] } },
      { example: { title: 'Örnek 2: sabit PWM yokuşu çıkar mı?', q: `Rampa ${H16_RUN} cm’de ${H16_RISE} cm yükseliyor. Robot ${fmt(BODY.mass, 2)} kg. Düzde her motor ≈ ${fmt(I_CRUISE, 3)} A çekiyor. Yokuşta motor başına kaç amper gerekir? PWM ${H16_PWM} en çok kaç amper sağlar? (Tekerlekte Kt = ${fmt(KT_OUT, 3)} N·m/A, devre direnci ${fmt(R_LOOP, 1)} Ω.)`, given: [`eğim ≈ ${fmt(toDeg(H16_ANGLE), 1)}°`, `r = ${fmt(WHEEL_R, 1)} cm`, `V_pil = ${fmt(VBAT, 1)} V`], steps: [`Yerçekiminin yokuş aşağı bileşeni: m · g · sin α = ${fmt(BODY.mass, 2)} · 9,81 · sin ${fmt(toDeg(H16_ANGLE), 1)}° ≈ ${fmt(H16_FG, 2)} N.`, `Teker başına ek tork: ${fmt(H16_FG, 2)} · ${fmt(BODY.wheelR, 3)} / 2 ≈ ${fmt((H16_FG * BODY.wheelR) / 2, 4)} N·m; ek akım: / ${fmt(KT_OUT, 3)} ≈ ${fmt(H16_IEXTRA, 3)} A.`, `Gereken: ${fmt(I_CRUISE, 3)} + ${fmt(H16_IEXTRA, 3)} ≈ ${fmt(H16_INEED, 3)} A.`, `PWM ${H16_PWM}’in verebileceği en büyük ortalama akım (teker dururken): ${H16_PWM} / 255 · ${fmt(VBAT, 1)} / ${fmt(R_LOOP, 1)} ≈ ${fmt(H16_IMAX, 3)} A.`], result: `Gereken ${fmt(H16_INEED, 3)} A, eldeki en çok ${fmt(H16_IMAX, 3)} A: kıl payı yetmez. Robot yokuşta yavaşlar ve durur; üstelik dururken akım çekmeye devam eder.`, verify: [H16_INEED, 0.2607, 0.01] } },
      { example: { title: 'Örnek 3: I terimi ne kadar birikmeli?', q: `Yokuşta ${H16_TARGET} cm/s için ≈ ${fmt(H16_PWMHILL, 0)} PWM gerekiyor (şekildeki turuncu eğri). Taban ${H16_PWM}, KI = ${H16_KI}. Hata sıfırlandığında integral kaç olmalı? Koddaki ±12 sınırı yeter mi? Yalnız P (KP = ${H16_KP}) bu farkı kapatmaya çalışsaydı hata kaç cm/s olmalıydı?`, given: ['PWM = taban + KP · e + KI · integral'], steps: [`Eksik PWM: ${fmt(H16_PWMHILL, 0)} − ${H16_PWM} = ${fmt(H16_PWMHILL - H16_PWM, 0)}.`, `e = 0 iken bunu I verir: integral = ${fmt(H16_PWMHILL - H16_PWM, 0)} / ${H16_KI} ≈ ${fmt(H16_INT, 1)} cm.`, `Sınır 12: ${fmt(H16_INT, 1)} < 12, yeter.`, `Yalnız P ile: e = ${fmt(H16_PWMHILL - H16_PWM, 0)} / ${H16_KP} ≈ ${fmt(H16_PSS, 0)} cm/s.`], result: `İntegral ≈ ${fmt(H16_INT, 1)} cm’ye ulaşınca hız hedefe oturur. Yalnız P olsaydı aynı PWM için ≈ ${fmt(H16_PSS, 0)} cm/s’lik hata gerekirdi; robot hedefin belirgin biçimde altında kalırdı (daha yavaş gittiği için gereken PWM biraz azalır, hata bundan küçük çıkar ama sıfırlanmaz).`, verify: [H16_INT, 2.81, 0.01] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: [`Rampanın eğimi (≈ ${fmt(toDeg(H16_ANGLE), 1)}°), yerçekimi bileşeni, motorun geri EMF’si ve tekerlek kayması modellenir; Örnek 2’deki hesap simülatörün motor modelinden gelir.`, 'Pil gerilimi sabittir. Gerçekte pil boşaldıkça açık çevrim hız düşer; kapalı çevrim bunu da kendiliğinden karşılar.', 'Enkoder kenarları temizdir ve iki motor özdeştir; gerçekte iki tekerin aynı PWM’de farklı hız vermesi, ayrı PI kullanmanın asıl nedenidir.', 'C yorumlayıcısı ara sonuçlarda 16 bit `int` taşmasını uygulamaz; gerçek Uno’da `int` 32 767’yi aşınca taşar. Sayaçların `long` olması bu yüzden önemlidir.'] },
      { recap: ['Açık çevrim komutu verir ama sonucu ölçmez: yük, eğim ve pil değişince hız kayar.', 'Hız = kenar × adım / süre. Kısa pencerede ölçüm basamaklıdır; süzgeç yumuşatır, pencereyi uzatmak geciktirir.', 'İleri besleme tahmini verir, P anında tepki verir, I kalıcı hatayı siler.', 'İntegral sınırlanmazsa tepeden sonra fazla birikim robotu hızlandırır (sarma).', 'Her tekere ayrı döngü: hızlar eşit kalır, robot düz gider.'] },
      { check: [{ q: 'Pencereyi 100 ms’den 200 ms’ye çıkarırsan hız çözünürlüğü ve tepki nasıl değişir?', a: `Kenar başına basamak yarıya iner (≈ ${fmt(H16_RES / 2, 1)} cm/s), ölçüm pürüzsüzleşir. Ama denetleyici saniyede 5 kez karar verir; yokuşa girişte tepkisi gecikir.` }, { q: 'İnişte robot hedeften hızlı gidiyor. PI çıkışı ne yapar?', a: 'Hata eksi olur; P hemen PWM’i düşürür, I azalmaya başlar. Yetmezse çıkış eksiye geçer ve motor ters yönde sürülerek frenler.' }, { q: 'İleri beslemeyi (taban PWM) 0 yaparsan robot yine hedefe ulaşır mı?', a: 'Evet, ama geç. Gereken PWM’in tamamını I teriminin biriktirmesi gerekir; kalkış yavaşlar ve integral sınıra daha çok yaklaşır.' }, { q: 'Ölçülen hız tam hedefte ve integral 3. P ve I terimleri kaç PWM verir?', a: `P = ${H16_KP} · 0 = 0, I = ${H16_KI} · 3 = ${H16_KI * 3}. Hata sıfırken çıkışı ayakta tutan I terimidir.` }] },
    ],
    setup: () => withProjectCode('Tepede sabit hız', ROBOT_CODE.hillspeed.replace('const float KP = 6.0, KI = 15.0;', 'const float KP = 0, KI = 0;')),
    setupText: 'Robot **açık çevrim** sürülüyor: kazançlar sıfır (`KP = 0, KI = 0`), yalnız taban PWM 95.',
    world: { robot: 'hillspeed' },
    steps: [
      { text: 'Robot dünyasında **Tepede sabit hız** pistini seç ve başlat: düzde ~24 cm/s giden robot yokuşta **durur**.', check: () => onTrack('hillspeed') && (robotStats()?.time ?? 0) > 8 && !robotStats()?.goal, why: 'Sabit PWM yokuşta yerçekimini yenemez. Seri çizicide iki tekerin hızına bak: rampaya gelince sıfıra iner.' },
      { kind: 'calc', text: '100 ms’de **6 kenar** sayıldı. Kenar başına 0,52 cm ise hız kaç cm/s?', unit: 'cm/s', answer: 31.2, tol: 0.05, why: 'v = 6 × 0,52 cm / 0,1 s = 31,2 cm/s.' },
      { kind: 'predict', text: 'KP büyük, KI = 0 ise robot yokuşta ne yapar?', options: ['Tam 30 cm/s gider', 'Hedefin altında kalıcı bir hızla gider (kalıcı hata)', 'Durur', 'Geri gider'], answer: 1, why: 'P terimi ancak hata varken ek PWM verir: yokuşta gereken ek PWM için hep bir hata kalmalıdır. I terimi bu kalıcı hatayı sıfırlar.' },
      { text: '**Kod görevi:** hız denetimini aç: robot rampayı çıkıp insin, hızın 30 cm/s’ten sapmasının karekök ortalaması **6,5 cm/s’ten küçük** olsun ve hedefe varsın.', code: true, solution: ROBOT_CODE.hillspeed, check: (x) => { const s = robotStats(); return onTrack('hillspeed') && !!s?.goal && s.collisions === 0 && (s.speedRms ?? 99) < 6.5 && noError(x); }, why: 'Her teker kendi hızını ölçer; P anında tepki verir, I yokuşta gereken ek PWM’i bulur, süzgeç ve integral sınırı salınımı küçültür.' },
    ],
    quiz: [
      { q: 'Açık çevrim denetim neyi göremez?', options: ['Kodu', 'Yük, eğim ve pil değişimini', 'PWM’i', 'Hiçbir şeyi göremez değil'], answer: 1, explain: 'Ölçüm yoksa düzeltme de yoktur.' },
      { q: 'PI’de I teriminin işi nedir?', options: ['Gürültüyü azaltmak', 'Kalıcı hatayı (yokuşta gereken ek PWM’i) zamanla bulmak', 'Hızı ölçmek', 'Freni bırakmak'], answer: 1, explain: 'Hata sürdükçe integral büyür ve çıkışı artırır.' },
      { q: 'Enkoder hızını neden süzgeçten geçiririz?', options: ['Daha hızlı olsun', 'Kısa pencerede kenar sayımı kaba: ölçüm zıplar', 'Pil için', 'Gerek yok'], answer: 1, explain: '100 ms’de ~6 kenar → ±1 kenar ≈ ±5 cm/s.' },
    ],
    summary: ['Hız = kenar × adım / süre.', 'Açık çevrim yokuşta durur; kapalı çevrim farkı kapatır.', 'P anında, I kalıcı hatada; süzgeç ve integral sınırı salınımı azaltır.'],
    further: 'KI’yi 0 yap: yokuşta hız ne kadar düşük kalıyor? Sonra denetimi 50 ms’de bir çalıştır ve süzgeci kaldır: neden titriyor? İleri: kenarlar arası süreyi micros() ile ölçerek (periyot) çok daha ince hız ölçümü yap.',
  },
];
