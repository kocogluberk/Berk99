// Seviye 20 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l20.js içindedir.
import { BODY, G, motorCurve } from '../robot/physics.js';
import { BAL } from '../robot/balance.js';
import { SUMO } from '../robot/sumo.js';
import { MAZE, floodDist } from '../robot/maze-cells.js';
import { TASK_TRACKS } from '../robot/tasks.js';
import { sketch, sym, ARROW_DEF, plot } from './kit.js';
import { toRad, TT, VBAT, L298_RSW, R_LOOP, KE_OUT, KT_OUT, WHEEL_R, TRACK, I_CRUISE, PWM_START, speedAt, pwmFor, S6_SONAR, L7_D, P12_HALF, P12_TAN, P12_D, P12_CUT, ldrOhm, adcOf, H16_TARGET, OLC, D17, D17_VC, D17_T, wn17, zeta17, D18, brake18, time18, lead18, grip18, D19, manh19, D21, kappa21, fark21, rmin21, D20, twiddle23 } from './l20.js';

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

// ------------------------------------------------------------------ konu anlatımı: ortak sabitler
// Sayılar robot dünyasının fizik modelinden (src/robot/physics.js, balance.js, sumo.js) ve ders kodlarından türetilir.
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');

const toDeg = (r) => (r * 180) / Math.PI;

 // 2S Li-ion
const V_NOM = 6;

 // cm
const WHEEL_D = 2 * WHEEL_R;

const CIRC = Math.PI * WHEEL_D;

 // cm
const SLOTS = 20;

const STEP_R = CIRC / SLOTS;

 // RISING: darbe başına cm
const STEP_C = CIRC / (2 * SLOTS);

 // tekerlek açıklığı (cm)
const CURVE6 = motorCurve(TT, V_NOM);

const RPM6 = (CURVE6.noLoad * 60) / (2 * Math.PI);

const I_STALL6 = V_NOM / TT.R;

const V_FREE = ((RPM6 * CIRC) / 60);

const I_IDLE = (0.036 / 12) * VBAT;

// --- 20.1
const M1_RPM = 120;

 // örnek çalışma noktası (tekerlekte)
const M1_W = (M1_RPM * 2 * Math.PI) / 60;

const M1_E = KE_OUT * M1_W;

const M1_I = (V_NOM - M1_E) / TT.R;

const M1_TAU = KT_OUT * M1_I;

const M1_F = M1_TAU / BODY.wheelR;

const M1_IFULL = I_CRUISE;

 // tam PWM, düz zemin
const M1_VDROP = M1_IFULL * 2 * L298_RSW;

const M1_VMOT = VBAT - M1_VDROP;

const M1_IBAT = 2 * I_CRUISE + I_IDLE;

const M1_CAP = 2000;

 // mAh (örnek 18650 çifti)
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

const E2_ANG1 = toDeg(STEP_R / (TRACK / 2));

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

const A4_TR = 15;

 // hedef bilek (r, h − H0)
const A4_TH = 5;

const A4_D2 = A4_TR * A4_TR + A4_TH * A4_TH;

const A4_COS = (A4_D2 - A4.L1 ** 2 - A4.L2 ** 2) / (2 * A4.L1 * A4.L2);

const A4_Q = Math.acos(A4_COS);

const A4_A1 = Math.atan2(A4_TH, A4_TR) + Math.atan2(A4.L2 * Math.sin(A4_Q), A4.L1 + A4.L2 * Math.cos(A4_Q));

const A4_CHK = A4.L1 * Math.cos(A4_A1) + A4.L2 * Math.cos(A4_A1 - A4_Q);

const A4_X = 20;

 // erişim örneği (kıskaç ucu)
const A4_Z = 6;

const A4_Y = 2.1;

const A4_RR = Math.hypot(A4_X, A4_Z);

const A4_TY = A4_Y + A4.L3 - A4.H0;

const A4_DD = Math.hypot(A4_RR, A4_TY);

const A4_CC = (A4_DD ** 2 - A4.L1 ** 2 - A4.L2 ** 2) / (2 * A4.L1 * A4.L2);

// --- 20.5
const B5_TAU = Math.sqrt((BAL.Jb + BAL.M * BAL.l ** 2) / (BAL.M * G * BAL.l));

 // tekerlek sabitken devrilme zaman sabiti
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

const O8_PULSE = O8_TH * 58;

 // µs (kodda /58)
const O8_BOX = 20;

 // örnek kutu genişliği (cm)
const O8_ROBOT = 18;

const O8_PAY = 8;

const O8_SIDE = O8_BOX / 2 + O8_ROBOT / 2 + O8_PAY;

const O8_YANA_MS = 750;

const O8_YANA = (O8_YANA_MS / 1000) * O8_V;

const O8_T90 = 0.26;

const O8_W = 90 / O8_T90;

 // °/s
const O8_VLOW = 0.8;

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

const C9_UBIG = 5 * -22;

// --- 20.10
const K10_TARGET = 30;

const K10_KP = 5;

const K10_KI = 3;

const K10_KD = 2;

const K10_NEED = 100;

 // örnek: lidere eşlik için gereken PWM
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

const J13_OVER = 10;

 // kaygan zeminde dönüş başına fazla açı (ders gözlemi)
const J13_SIDE = 100;

const J13_SLIP = J13_SIDE * Math.sin(toRad(J13_OVER));

const J13_KP = 8;

const J13_ERR = 3;

const I14_LUX = 100;

const I14_R = ldrOhm(I14_LUX);

const I14_V = (5 * 1000) / (I14_R + 1000);

const I14_ADC = Math.floor((I14_V / 5) * 1023);

const I14_L = 380;

const I14_Rr = 520;

const I14_K = 0.6;

const I14_BASE = 130;

const I14_D = Math.trunc((I14_Rr - I14_L) * I14_K);

const I14_E1 = 800;

 // 50 cm'deki örnek aydınlık (lx)
const I14_D1 = 50;

const I14_D2 = 150;

const I14_E2 = I14_E1 * (I14_D1 / I14_D2) ** 2;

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

// --- 20.16
const H16_N = 5;

const H16_DT = 0.1;

const H16_V = (H16_N * STEP_C) / H16_DT;

const H16_RES = STEP_C / H16_DT;

const H16_RISE = 10;

 // rampa: 60 cm'de 10 cm yükselir
const H16_RUN = 60;

const H16_ANGLE = Math.atan2(H16_RISE, H16_RUN);

const H16_FG = BODY.mass * G * Math.sin(H16_ANGLE);

const H16_IEXTRA = (H16_FG * BODY.wheelR) / 2 / KT_OUT;

const H16_INEED = I_CRUISE + H16_IEXTRA;

const H16_PWM = 95;

const H16_IMAX = ((H16_PWM / 255) * VBAT) / R_LOOP;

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

// ------------------------------------------------------------------ 20.17–20.23: ortak

/** Simülasyonda kaydedilmiş robot izleri (cm; [x, z], z aşağı). Üç cm'den büyük sapma tests/lessons-l20b.test.js'te hata verir. */
export const IZ = {
  ada600: [[-25, 77], [-50, 74], [-71, 75], [-80, 73], [-90, 68], [-97, 59], [-98, 53], [-97, 44], [-94, 39], [-87, 33], [-84, 25], [-84, 16], [-88, -19], [-85, -50], [-83, -60], [-79, -66], [-75, -71], [-69, -74], [-63, -76], [-52, -74], [-43, -65], [-37, -64], [5, -68], [36, -65], [84, -66], [95, -62], [103, -55], [106, -46], [106, -38], [102, -30], [96, -24], [94, -16], [94, -5], [98, 16], [96, 30], [93, 36], [88, 41], [82, 45], [76, 46], [66, 44], [53, 33], [47, 31], [39, 33], [35, 38], [31, 46], [30, 66], [28, 75], [23, 82], [15, 87], [7, 88], [1, 86], [-3, 83], [-7, 76], [-11, 74]],
};

/** Pistin üstten görünüşü: duvarlar, çizgiler ve kaydedilmiş izler. Koordinatlar cm. */
function pistFig({ size, walls = [], lines = [], path, trails = [], marks = [], labels = [], w = 380 }) {
  const k = (w - 8) / size.w;
  const X = (x) => +(4 + (x + size.w / 2) * k).toFixed(1);
  const Z = (z) => +(4 + (z + size.h / 2) * k).toFixed(1);
  const poly = (pts) => pts.map(([x, z], i) => `${i ? 'L' : 'M'}${X(x)} ${Z(z)}`).join(' ');
  let s = '';
  if (walls.length) s += `<path class="sk-s" d="${walls.map((q) => `M${X(q[0])} ${Z(q[1])} L${X(q[2])} ${Z(q[3])}`).join(' ')}"/>`;
  for (const l of lines) s += `<path class="sk-s" style="opacity:.45" d="${poly(l.pts)}${l.closed ? ' Z' : ''}"/>`;
  if (path) s += `<path class="sk-s" stroke-dasharray="5 4" style="opacity:.7" d="${poly(path)}"/>`;
  trails.forEach((t, i) => {
    const col = t.color || ['#38bdf8', '#f59e0b', '#22c55e'][i % 3];
    s += `<path class="fig-line" data-s="${i}" style="stroke:${col}" d="${poly(t.pts)}"/>`;
  });
  for (const [x, z, r = 3] of marks) s += `<circle class="sk-d" cx="${X(x)}" cy="${Z(z)}" r="${r}"/>`;
  for (const [x, z, txt, anchor = 'middle'] of labels) s += T(X(x), Z(z), txt, 'sk-t', anchor);
  return sketch(s, w, Math.round(size.h * k + 8));
}

// --- 20.17 duvar izleme
const n1 = (v) => fmt(v, 1);
const D17_K = (speedAt(160) - speedAt(120)) / 40; // PWM başına hız (cm/s)
const D17_C = (2 * D17_K) / TRACK;
const D17_W = wn17(D17.KP);
const D17_PER = (2 * Math.PI) / D17_W;
const D17_KDS = (0.5 * 2 * D17_W * 10) / (D17_VC * D17_T); // ζ = 0,5 için KD
// üst duvar boyunca sağ sonar (x, okunan cm): KD = 0, 90, 600 ile kaydedildi
export const D17_IZ = {
  0: [[0, 15.6], [2, 14.6], [4, 13.6], [6, 12.9], [8, 12.4], [10, 12.2], [12, 12.3], [14, 12.6], [16, 13.2], [18, 13.9], [20, 14.8], [22, 15.9], [24, 17.2], [26, 18.6], [28, 20.1], [30, 21.6], [31, 23.2], [33, 24.7], [35, 26.1], [37, 27.5], [39, 28.7], [41, 29.7], [43, 30.5], [45, 31.1], [47, 31.5], [50, 31.6], [52, 31.5], [54, 31.1], [56, 30.5], [58, 29.7], [60, 28.6]],
  90: [[2, 16.6], [4, 17.4], [6, 18.3], [8, 19.3], [10, 20.3], [12, 21.4], [15, 22.4], [17, 23.5], [19, 24.5], [21, 25.4], [23, 26.3], [25, 27], [28, 27.6], [30, 28], [32, 28.3], [35, 28.3], [37, 28.2], [39, 28], [41, 27.5], [44, 26.8], [46, 26], [48, 24.9], [50, 23.8], [51, 22.4], [53, 21], [55, 19.4], [56, 17.7], [58, 16], [59, 14.5]],
  600: [[0, 21.4], [3, 21.5], [5, 21.6], [7, 21.7], [10, 21.6], [12, 21.5], [14, 21.4], [17, 21.2], [19, 21], [22, 20.8], [24, 20.5], [26, 20.2], [29, 20], [31, 19.7], [34, 19.5], [36, 19.3], [38, 19.1], [41, 18.9], [43, 18.8], [46, 18.8], [48, 18.7], [50, 18.7], [53, 18.7], [55, 18.8], [58, 18.9]],
};
const D17_MEASP = 2 * (OLC.duvar.tepe - OLC.duvar.dip); // KD = 0 izinde dipten tepeye yarım dalga
const D17_PERV = D17_PER * Math.sqrt(speedAt(D17.HIZ) / OLC.duvar.vDalga); // gerçek ortalama hızla hesaplanan periyot
const D17_S = 27; // örnek 1: okunan uzaklık
const D17_SP = 26; // önceki okuma
const d17u = (kd) => D17.KP * (D17_S - D17.HEDEF) + (kd * (D17_S - D17_SP)) / 10;

// --- 20.18 yamuk profil
const D18_X = brake18(D18.VMAX, D18.IVME);
const D18_TA = D18.VMAX / D18.IVME;
const D18_TT = time18(D18.YOL, D18.VMAX, D18.IVME);
const D18_G = grip18(D18.MU);
const D18_GF = (D18.MU * BODY.driveShare + BODY.Crr) * G * 100; // kilitli tekerlekle yavaşlama (cm/s²)
const D18_FF = D18.KS + D18.KV * D18.VMAX;
const D18_NEED = pwmFor(D18.VMAX);
const D18_VK = Math.sqrt(2 * 60 * 5); // örnek: 5 cm kala, a = 60 cm/s²
// [t (s), hız (cm/s)] kayıtları: ilk çözümle (İVME 45, KS 45) gövde hızı ve profilsiz kalkışta tekerlek/gövde hızı
export const D18_IZ = {
  v45: [[0, 0], [0.16, 0], [0.32, 6.7], [0.48, 24.8], [0.64, 37.5], [0.8, 44.5], [0.96, 48.9], [1.12, 49.4], [1.28, 47.1], [1.44, 44.4], [1.6, 42.3], [1.76, 41.3], [1.92, 41.1], [2.24, 41.7], [2.56, 41.9], [3.2, 41.8], [3.84, 41.8], [4.48, 41.9], [4.8, 41.7], [4.96, 36.6], [5.12, 26], [5.28, 11.7], [5.44, 0], [5.76, 0]],
  teker: [[0, 0], [0.04, 21.8], [0.08, 33.2], [0.12, 38.3], [0.16, 40.9], [0.2, 43.8], [0.24, 48.2], [0.28, 51.2], [0.32, 53.2]],
  govde: [[0, 0], [0.04, 8.7], [0.08, 17.6], [0.12, 26.4], [0.16, 35.3], [0.2, 43], [0.24, 47.6], [0.28, 50.8], [0.32, 52.9]],
};
const D18_SLIP = D18_IZ.teker.reduce((s, [, v], i) => s + (v - D18_IZ.govde[i][1]) * 0.04, 0); // kalkışta kayma yolu (cm)
const trapFig = (() => {
  const [x0, x1, x2, x3, y0, y1] = [46, 106, 296, 356, 112, 34];
  return sketch(
    ARROW_DEF +
      `<path class="sk-s" style="opacity:.35" d="M${x1} ${y0} V${y1} M${x2} ${y0} V${y1}"/>` +
      ln([[x0, y0], [x1, y1], [x2, y1], [x3, y0]]) + sym.arrow(x0, y0, 374, y0) + sym.arrow(x0, y0, x0, 14) +
      T(24, 22, 'hız') + T(366, 126, 't') + T(26, y1 + 4, 'v') +
      T((x0 + x1) / 2 + 12, 100, 'v²/2a') + T((x1 + x2) / 2, 78, 'sabit hızla gidilen yol') + T((x2 + x3) / 2 - 12, 100, 'v²/2a') +
      T((x0 + x1) / 2, 128, 'v/a') + T((x1 + x2) / 2, 128, 'D/v − v/a') + T((x2 + x3) / 2, 128, 'v/a'),
    380, 136,
  );
})();

// --- 20.19 ızgara
IZ.izgara = [[-102, 60], [42, 59], [40, 48], [40, 18], [28, 20], [-6, 21], [-23, 20], [-41, 21], [-42, 19], [-40, 12], [-39, -25], [-40, -44], [-39, -61], [-9, -60], [6, -59], [24, -61], [45, -59], [62, -61], [81, -58], [82, -57], [80, -48], [80, -18], [69, -20], [17, -20], [-5, -21], [-22, -19], [-44, -21], [-63, -19], [-82, -22], [-80, -13], [-79, 24], [-80, 43], [-79, 61]];
const D19_V = speedAt(D19.HIZ);
const D19_EDGES = D19.HEDEF.reduce((s, h, i, a) => s + manh19(h, i ? a[i - 1] : [0, 0]), 0);
const D19_TURN = 7; // görevdeki 90° dönüş sayısı
const D19_SUM = 0.8 + D19_EDGES * OLC.izgara.blok + D19_TURN * OLC.izgara.donus + 3 * 0.6;
const D19_CEV = 0.8 + 14 * OLC.izgara.blok + 3 * OLC.izgara.donus + 3 * 0.6;
const gridLines = [...[0, 1, 2, 3].map((r) => ({ pts: [[r ? -80 : -104, 60 - 40 * r], [80, 60 - 40 * r]] })), ...[0, 1, 2, 3, 4].map((c) => ({ pts: [[-80 + 40 * c, 60], [-80 + 40 * c, -60]] }))];
const compassFig = (() => {
  const [cx, cy, r] = [190, 74, 40];
  return sketch(
    ARROW_DEF +
      sym.arrow(cx, cy - 8, cx, cy - r) + sym.arrow(cx + 8, cy, cx + r, cy) + sym.arrow(cx, cy + 8, cx, cy + r) + sym.arrow(cx - 8, cy, cx - r, cy) +
      T(cx, cy - r - 8, '0 kuzey: y++') + TL(cx + r + 8, cy + 4, '1 doğu: x++') + T(cx, cy + r + 15, '2 güney: y−−') + sym.text(cx - r - 8, cy + 4, '3 batı: x−−', 'sk-t', 'end') +
      TL(280, 26, 'sağa: +1') + TL(280, 126, 'sola: +3'),
    380, 136,
  );
})();

// --- 20.22 mikro fare
IZ.kesif = [[-100, 100], [-101, 17], [-60, 20], [-59, 1], [-59, -63], [-100, -60], [-100, -101], [-18, -100], [-21, -59], [-1, -59], [20, -59], [20, -101], [102, -100], [100, -64], [101, -18], [60, -17], [60, 65], [36, 65], [20, 61], [-22, 61], [-21, 20]];
IZ.hizli = [[-100, 100], [-101, 58], [-92, 57], [-58, 59], [-60, 101], [62, 100], [60, 58], [-22, 61], [-21, 28]];
/** Labirent çizimi: gerçek duvarlar, hücre içine yazılan sayılar, izler. */
const mazeFig = ({ num, walls = MAZE.walls, trails = [], w = 300 }) => {
  const cells = [];
  if (num) for (let c = 0; c < MAZE.n; c++) for (let r = 0; r < MAZE.n; r++) cells.push([-100 + 40 * c, 104 - 40 * r, String(num[c][r])]);
  return pistFig({ size: { w: 248, h: 248 }, walls, trails, labels: cells, w });
};
const D22_REAL = floodDist();
const D22_OPEN = floodDist((c, r, d) => { const [a, b] = [[0, 1], [1, 0], [0, -1], [-1, 0]][d]; return c + a < 0 || r + b < 0 || c + a >= MAZE.n || r + b >= MAZE.n; });
const D22_T1 = OLC.fare.h1 * OLC.fare.duz + OLC.fare.d1 * OLC.fare.donus;
// keşfin 4–7. hücreleri: [hücre, varınca uzaklık, duvarlar yazılınca uzaklık, sonraki hücre]
export const D22_ADIM = [['1,2', 1, 2, '1,3'], ['1,3', 1, 3, '1,4'], ['1,4', 2, 6, '0,4'], ['0,4', 5, 5, '0,5']];
const D22_EDGE = 2 * MAZE.n * (MAZE.n - 1); // iç kenar sayısı

// --- 20.21 saf takip
IZ.rota22 = [[-120, 60], [-86, 59], [-76, 56], [-67, 51], [-57, 39], [-40, 1], [-20, -29], [-3, -46], [15, -52], [32, -49], [47, -41], [55, -26], [60, 6], [68, 24], [79, 36], [88, 43], [98, 46], [107, 44], [115, 38], [120, 29], [130, -3], [130, -24], [123, -53]];
IZ.rota45 = [[-120, 60], [-89, 57], [-76, 52], [-66, 45], [-48, 26], [-24, -17], [-14, -32], [1, -44], [17, -49], [36, -47], [44, -42], [52, -34], [60, -19], [73, 17], [82, 30], [89, 35], [97, 37], [105, 37], [113, 34], [121, 29], [128, 21], [132, 12], [135, 0], [133, -28], [124, -54]];
IZ.rota6 = [[-120, 60], [-91, 61], [-70, 53], [-57, 40], [-54, 13], [-47, 10], [-42, 14], [-42, 19], [-44, 22], [-51, 22], [-55, 17], [-51, 11], [-44, 11], [-42, 14]];
const ROTA_XY = TASK_TRACKS.rota.path;
const arcFig = (() => {
  // robot (270,128) yukarı bakar; bakış noktası 45 birim solda, 90 birim ileride
  const [rx, ry, fw, yn] = [270, 128, 90, 45];
  const L = Math.hypot(fw, yn);
  const R = (L * L) / (2 * yn);
  const [gx, gy, cx] = [rx - yn, ry - fw, rx - R];
  return sketch(
    ARROW_DEF +
      ln([[rx, ry], [gx, gy]], true) + ln([[gx, gy], [rx, gy]], true) + ln([[cx, ry], [rx, ry]], true) + ln([[cx, ry], [gx, gy]], true) +
      `<path class="sk-a" d="M${rx} ${ry} A${R} ${R} 0 0 0 ${gx} ${gy}"/>` +
      sym.arrow(rx, ry, rx, 18) + `<circle class="sk-d" cx="${rx}" cy="${ry}" r="4"/><circle class="sk-d" cx="${gx}" cy="${gy}" r="4"/><circle class="sk-d" cx="${cx}" cy="${ry}" r="2.5"/>` +
      TL(rx + 10, ry + 4, 'robot') + sym.text(gx - 10, gy + 2, 'bakış noktası', 'sk-t', 'end') + T((gx + rx) / 2, gy - 7, 'yana') + TL((gx + rx) / 2 + 12, (gy + ry) / 2 + 10, 'L') + T((cx + rx) / 2, ry + 15, 'R') + TL(rx + 8, 26, 'θ yönü') + T((cx + gx) / 2 - 10, (ry + gy) / 2 - 4, 'R'),
    380, 150,
  );
})();
const D21_K1 = kappa21(-8, D21.ILERI); // örnek 1
const D21_TH = toRad(30);
const D21_DX = 15;
const D21_DY = 16;
const D21_YANA = -Math.sin(D21_TH) * D21_DX + Math.cos(D21_TH) * D21_DY;
const D21_ILERI = Math.cos(D21_TH) * D21_DX + Math.sin(D21_TH) * D21_DY;

// --- 20.20 durum makinesi
const D20_REACT = (speedAt(D20.HIZ) * D20.SONAR) / 1000; // iki sonar ölçümü arasında gidilen yol (cm)
const stateFig = (() => {
  const box = (x, y, t, s) => `<rect class="sk-s" x="${x - 46}" y="${y - 17}" width="92" height="34" rx="9"/>` + T(x, y - 1, t) + T(x, y + 11, s);
  const ar = (x1, y1, x2, y2) => sym.arrow(x1, y1, x2, y2);
  return sketch(
    ARROW_DEF +
      box(190, 92, 'SUR', 'çizgiyi izle') + box(190, 22, 'ISTASYON', 'dur, LED açık') + box(56, 92, 'ISIK', 'dur') + box(324, 92, 'YAYA', 'dur') +
      ar(182, 75, 182, 40) + ar(198, 39, 198, 74) + ar(144, 86, 103, 86) + ar(102, 98, 143, 98) + ar(236, 86, 277, 86) + ar(278, 98, 237, 98) +
      sym.text(176, 52, 'üç sensör siyah', 'sk-t', 'end') + sym.text(204, 52, '2 s doldu', 'sk-t', 'start') +
      T(123, 70, 'K / S') + T(123, 122, 'Y') + T(257, 70, '< 25 cm') + T(257, 122, '> 35 cm'),
    380, 128,
  );
})();
const timeFig = (() => {
  const G20 = OLC.durum.gecis;
  const rows = ['SUR', 'ISTASYON', 'ISIK', 'YAYA'];
  const [x0, x1, end] = [76, 366, 26];
  const X = (t) => x0 + ((x1 - x0) * t) / end;
  const seg = [[0, 'SUR'], ...G20].map(([t, d], i, a) => [t, a[i + 1]?.[0] ?? end, d]);
  return sketch(
    rows.map((r, i) => sym.text(x0 - 8, 24 + i * 24, r, 'sk-t', 'end') + ln([[x0, 32 + i * 24], [x1, 32 + i * 24]], true)).join('') +
      seg.map(([a, b, d]) => `<rect class="sk-d" x="${X(a).toFixed(1)}" y="${14 + rows.indexOf(d) * 24}" width="${(X(b) - X(a)).toFixed(1)}" height="14" rx="2"/>`).join('') +
      [0, 5, 10, 15, 20, 25].map((t) => T(X(t), 122, `${t} s`)).join(''),
    380, 130,
  );
})();
const D20_WAIT = (() => {
  // ilk 23,6 saniyede durarak geçen süre (s): SUR dışındaki parçalar
  const q = OLC.durum.gecis;
  return q.reduce((s, [t, d], i) => (d !== 'SUR' && q[i + 1] ? s + q[i + 1][0] - t : s), 0);
})();
const D20_T = OLC.durum.gecis.at(-1)[0];

// --- 20.23 twiddle
const D23_OKU = [[2, -1, 0, 1, -2], [1, 1, 1, 1, 1]]; // örnek 1: iki turun okumaları
const kareOrt = (a) => a.reduce((s, v) => s + v * v, 0) / a.length;
const D23_H = [0.8, 0.95, 0.6, 0.3, 0.35]; // örnek 2: tur hataları
const D23_E = twiddle23([100, 0], [40, 200], D23_H);
const D23_OYNA = 100 * (1 - OLC.ayar.bos[1][2] / OLC.ayar.bos[0][2]); // aynı ayarla iki turun farkı (%)
const D23_N = Math.ceil(Math.log(20) / Math.log(2)); // adım 20'den 1'in altına kaç yarılanmada iner
const treeFig = (() => {
  const box = (x, y, w, ...t) => `<rect class="sk-s" x="${x - w / 2}" y="${y - 6 - t.length * 6}" width="${w}" height="${6 + t.length * 13}" rx="7"/>` + t.map((s, i) => T(x, y - t.length * 6 + 7 + i * 13, s)).join('');
  return sketch(
    ARROW_DEF +
      box(190, 20, 168, 'K + adım ile bir tur', 'hata azaldı mı?') + box(70, 78, 124, 'tut', 'adım × 1,3') + box(300, 78, 144, 'K − adım ile bir tur', 'hata azaldı mı?') + box(180, 142, 124, 'tut', 'adım × 1,3') + box(318, 142, 116, 'eski değer', 'adım × 0,5') +
      sym.arrow(150, 34, 96, 58) + sym.arrow(232, 34, 282, 58) + sym.arrow(268, 92, 208, 122) + sym.arrow(310, 92, 316, 122) +
      sym.text(112, 44, 'evet', 'sk-t', 'end') + sym.text(268, 44, 'hayır', 'sk-t', 'start') + sym.text(228, 104, 'evet', 'sk-t', 'end') + sym.text(322, 110, 'hayır', 'sk-t', 'start'),
    380, 162,
  );
})();

export const THEORY = {
  'l20-motor': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Elektrikli scooter yokuşta yavaşlar, matkap sert duvarda zorlanır ve ısınır, oyuncak araba halıda kalkamaz. Hepsinin arkasında aynı iki denklem var. Robotun neden kalkmadığını, neden yavaşladığını ya da pilin neden çabuk bittiğini bu derste hesapla söyleyebileceksin.' },
      { h: 'DC motorun iki denklemi' },
      { p: 'Fırçalı DC motorda tork akımla orantılıdır: **τ = Kt · I**. Burada τ (tau) milin döndürme etkisi, yani tork (N·m), I sargı akımı (A), Kt ise motorun **tork sabiti**dir (N·m/A). Motor dönerken bir de dinamo gibi çalışır ve beslemeye karşı bir gerilim üretir: **geri EMF**, **E = Ke · ω**. ω (omega) açısal hızdır (rad/s; 1 tur = 2π rad), Ke de **geri EMF sabiti**dir (V·s/rad). Sargının direnci R (Ω) ise besleme gerilimi V ikiye bölünür: bir kısmı dirençte harcanır (I·R), kalanı geri EMF’yi karşılar: V = I·R + E. Bu denklemi akım için çözünce **I = (V − Ke·ω) / R** çıkar. Motor kilitliyken (ω = 0) akım en yüksektir (**kilitlenme akımı**), boşta dönerken geri EMF neredeyse besleme gerilimine ulaşır ve akım küçülür.' },
      { fig: ttCurve, caption: 'TT motorun tork–hız doğrusu (mavi) ve mekanik güç (turuncu). Yük arttıkça çalışma noktası sola kayar.' },
      { p: 'Grafikteki doğru **tork–hız eğrisi**dir: kilitlenme torkundan boşta devre kadar doğrusal azalır, çünkü hız arttıkça geri EMF büyür ve akım düşer. Mekanik güç P = τ·ω, tam ortada (boşta devrin yarısında) en yüksektir. Robot yüklendikçe (yokuş, itişme) motor bu doğru üzerinde sola kayar: yavaşlar, akım artar.' },
      { box: 'tip', text: `Neden örneklerde Kt ile Ke farklı? İdeal motorda SI birimleriyle Kt ve Ke sayıca eşittir, çünkü aynı mıknatıs alanı hem torku hem geri EMF’yi üretir. Tekerlek milinden bakınca ikisi de dişli oranıyla (${TT.gear}) çarpılır: Ke = ${fmt(KE_OUT, 3)} V·s/rad. Tork ise dişlilerdeki sürtünme kaybı yüzünden ayrıca verimle (%${fmt(TT.eta * 100, 0)}) çarpılır: Kt = ${fmt(KE_OUT, 3)} · ${fmt(TT.eta, 2)} ≈ ${fmt(KT_OUT, 3)} N·m/A.` },
      { box: 'note', text: 'Benzetme: geri EMF, bisiklette hızlandıkça pedalın “boşa dönmesi” gibidir; hızlandıkça itecek fark kalmaz. Benzetmenin bozulduğu yer: bisiklette bacak kuvvetin sabit kalabilir, motorda ise hız arttıkça akım, yani tork kendiliğinden düşer.' },
      { h: 'Dişli kutusu' },
      { p: `TT motorun içinde **1:48** dişli vardır: motor milinin ~9600 dev/dk’sı tekerlekte ~${fmt(RPM6, 0)} dev/dk’ya iner, tork da (kayıplar hariç) **48 kat** artar. Dişli enerji üretmez: hızdan verir, tork alır. Tekerlekte yere uygulanan kuvvet **F = τ / r**’dir; küçük tekerlek daha çok itiş, büyük tekerlek daha çok hız verir.` },
      { table: { head: ['Büyüklük', 'TT motor (6 V)', 'Not'], rows: [['Boşta devir', `~${fmt(RPM6, 0)} dev/dk`, 'tekerlekte'], ['Kilitlenme torku', '~1 kg·cm ≈ 0,1 N·m', 'tekerlekte'], ['Kilitlenme akımı', `~${fmt(I_STALL6, 1)} A`, 'L298N’de 2 A sınırı'], ['Tekerlek', `Ø ${fmt(WHEEL_D, 1)} cm`, `r = ${fmt(WHEEL_R, 1)} cm`]] } },
      { h: 'H köprüsü, PWM ve L298N' },
      { p: 'Motoru iki yöne döndürmek için akımın yönünü çevirmek gerekir. **H köprüsü** dört anahtarla bunu yapar: çapraz iki anahtar kapanınca akım bir yönde, öteki çapraz kapanınca ters yönde akar. L298N’de iki H köprüsü vardır; IN1/IN2 yönü seçer, ENA köprüyü açıp kapatır.' },
      { fig: sketch(`${ARROW_DEF}${ln([[110, 22], [270, 22]])}${T(190, 15, `+${fmt(VBAT, 1)} V`)}${ln([[110, 150], [270, 150]])}${T(190, 164, 'GND')}${sym.box(110, 52, 40, 24, 'S1')}${sym.box(270, 52, 40, 24, 'S3')}${sym.box(110, 120, 40, 24, 'S2')}${sym.box(270, 120, 40, 24, 'S4')}${ln([[110, 22], [110, 40]])}${ln([[110, 64], [110, 108]])}${ln([[110, 132], [110, 150]])}${ln([[270, 22], [270, 40]])}${ln([[270, 64], [270, 108]])}${ln([[270, 132], [270, 150]])}${sym.wire([[110, 86], [178, 86]])}${sym.wire([[202, 86], [270, 86]])}${sym.meter(190, 86, 'M')}${sym.dot(110, 86)}${sym.dot(270, 86)}${sym.arrow(125, 76, 165, 76, 'I')}${TL(20, 56, 'IN1 = 1')}${TL(300, 124, 'IN2 = 0')}${T(70, 90, 'OUT1')}${T(312, 90, 'OUT2')}`, 380, 172), caption: 'H köprüsü: IN1 = 1, IN2 = 0 iken S1 ve S4 iletir, akım soldan sağa akar. Girişleri çevirince S3 ve S2 iletir, motor ters döner.' },
      { table: { head: ['IN1', 'IN2', 'ENA', 'Motor'], rows: [['1', '0', 'PWM', 'ileri, hız PWM ile'], ['0', '1', 'PWM', 'geri'], ['0', '0', '1', 'fren: iki uç da GND’de, motor kısa devre'], ['herhangi', 'herhangi', '0', 'serbest: çıkışlar açık, motor boşta yavaşlar']] } },
      { p: `ENA’ya verilen **PWM** köprüyü saniyede yüzlerce kez açıp kapatır. **Görev oranı** D = PWM / 255, açık kalma süresinin periyoda oranıdır. Gerçek L298N’nin bipolar transistörleri tipik olarak ~**1,5–2 V** düşürür (akım büyüdükçe daha fazla): ${fmt(VBAT, 1)} V pilden motora ~5,5 V kalır. Çok düşük PWM’de motor **ölü bölge**de kalır: sürtünmeyi yenecek tork oluşmaz, motor vınlar ama dönmez.` },
      { fig: pwmFig([[64, '%25'], [M1_PWM, `%${fmt(M1_DUTY * 100, 0)}`], [230, '%90']]), caption: 'ENA’daki PWM: periyot aynı, açık kalma süresi değişir. Motorun ataleti bu darbeleri ortalar.' },
      { fig: plot({ series: [{ fn: (p) => speedAt(p), label: 'hız (cm/s)', color: '#22c55e' }], x0: 0, x1: 255, y0: 0, y1: 80, xlabel: 'PWM (0–255)', ylabel: 'hız (cm/s)', vlines: [{ x: PWM_START, label: 'ölü bölge sonu' }], ticksX: [0, 50, 100, 150, 200, 255] }), caption: `Bu dersin robotunda düz zeminde hız (simülatör modelinden hesap). PWM ≈ ${fmt(Math.ceil(PWM_START), 0)} değerinin altında robot kalkmaz; üstünde hız PWM ile doğrusal artmaz.` },
      { box: 'tip', text: 'Ani tam gaz, tekerleği kaydırır ve gerçek pilde gerilimi anlık çökertir (Arduino resetlenebilir). **Yumuşak kalkış**, yani PWM’i birkaç yüz milisaniyede artırmak, iki sorunu da çözer.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: boşta hız', q: `TT motor 6 V’ta tekerlekte ${fmt(RPM6, 0)} dev/dk veriyor. Tekerlek çapı ${fmt(WHEEL_D, 1)} cm ise robot yüksüzken en çok kaç cm/s gider?`, given: [`n = ${fmt(RPM6, 0)} dev/dk`, `d = ${fmt(WHEEL_D, 1)} cm`], steps: [`Tekerlek çevresi: π · d = π · ${fmt(WHEEL_D, 1)} ≈ ${fmt(CIRC)} cm. Her turda robot bu kadar ilerler.`, `Saniyedeki tur: ${fmt(RPM6, 0)} / 60 ≈ ${fmt(RPM6 / 60)} tur/s.`, `Hız: ${fmt(RPM6 / 60)} · ${fmt(CIRC)} ≈ ${fmt(V_FREE, 0)} cm/s.`], result: `Yaklaşık ${fmt(V_FREE, 0)} cm/s. Gerçekte sürtünme yüzünden biraz altında kalır.`, verify: [V_FREE, 69.1, 0.01] } },
      { example: { title: 'Örnek 2: akım, tork ve itiş', q: `Robot rampada yavaşladı: tekerlek ${M1_RPM} dev/dk dönüyor, motor uçlarında 6 V var. Motor kaç amper çeker, tekerlekte kaç N itiş üretir? (Simülatörün TT modeli: R = ${fmt(TT.R, 1)} Ω, tekerlek milinde Ke = ${fmt(KE_OUT, 3)} V·s/rad, Kt = ${fmt(KT_OUT, 3)} N·m/A.)`, given: ['V = 6 V', `n = ${M1_RPM} dev/dk`, `r = ${fmt(WHEEL_R, 1)} cm`], steps: [`Açısal hız: ω = ${M1_RPM} · 2π / 60 ≈ ${fmt(M1_W)} rad/s.`, `Geri EMF: E = ${fmt(KE_OUT, 3)} · ${fmt(M1_W)} ≈ ${fmt(M1_E)} V.`, `Akım: I = (6 − ${fmt(M1_E)}) / ${fmt(TT.R, 1)} ≈ ${fmt(M1_I)} A.`, `Tork: τ = ${fmt(KT_OUT, 3)} · ${fmt(M1_I)} ≈ ${fmt(M1_TAU, 3)} N·m. İtiş: F = τ / r = ${fmt(M1_TAU, 3)} / ${fmt(BODY.wheelR, 3)} ≈ ${fmt(M1_F, 1)} N.`], result: `Motor ≈ ${fmt(M1_I)} A çeker ve tekerlekte ≈ ${fmt(M1_F, 1)} N üretir (iç sürtünme düşülmeden). Yük akımı artırır.`, verify: [M1_I, 0.392, 0.01] } },
      { example: { title: 'Örnek 3: sürücüdeki kayıp ve pil süresi', q: `Simülatörde L298N’nin her anahtarı ${fmt(L298_RSW, 1)} Ω’luk bir direnç gibidir ve akım iki anahtardan geçer. Robot tam PWM’de düz giderken her motor ≈ ${fmt(M1_IFULL)} A çekiyor. Motor uçlarında kaç volt kalır? ${M1_CAP} mAh’lik pil bu sürüşte kaç saat dayanır?`, given: [`V_pil = ${fmt(VBAT, 1)} V`, `I = ${fmt(M1_IFULL)} A (motor başına)`, `sürücünün boşta akımı ≈ ${fmt(I_IDLE * 1000, 0)} mA`], steps: [`Sürücüdeki düşüm: I · 2 · ${fmt(L298_RSW, 1)} = ${fmt(M1_IFULL)} · ${fmt(2 * L298_RSW, 1)} ≈ ${fmt(M1_VDROP)} V.`, `Motor gerilimi: ${fmt(VBAT, 1)} − ${fmt(M1_VDROP)} ≈ ${fmt(M1_VMOT)} V.`, `Pilden çekilen toplam akım: 2 · ${fmt(M1_IFULL)} + ${fmt(I_IDLE, 3)} ≈ ${fmt(M1_IBAT)} A.`, `Süre: ${fmt(M1_CAP / 1000, 1)} Ah / ${fmt(M1_IBAT)} A ≈ ${fmt(M1_HOURS, 1)} saat.`], result: `Motorda ≈ ${fmt(M1_VMOT, 1)} V kalır; pil yaklaşık ${fmt(M1_HOURS, 1)} saat dayanır. Gerçek L298N’de düşüm ~2 V olduğundan motor daha az gerilim görür.`, verify: [M1_VMOT, 6.77, 0.01] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: '“PWM yarıya inerse hız da yarıya iner” sanmak. ENA kapalıyken motor serbest döner ve hızını büyük ölçüde korur; sürtünme için gereken akım ise aynıdır. Yukarıdaki eğriye bak: PWM 128’de hız tam hızın yarısından fazladır, ölü bölgenin altında ise sıfırdır.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: [`Simülatör PWM’i dalga olarak çizmez: açık ve kapalı fazı ayrı çözer, süreyle ağırlıklı ortalamasını alır. Motor geriliminde okuduğun değer bu ortalamadır.`, `L298N’nin kaybı sabit 2 V değil, anahtar başına ${fmt(L298_RSW, 1)} Ω olarak modellenir; küçük akımda kayıp küçüktür.`, 'Bu devredeki pilin iç direnci 0’dır: kalkıştaki gerilim çökmesi ve Arduino’nun resetlenmesi **modellenmez**. Her kablo 1 mΩ sayılır.', 'Motor sargısının endüktansı, fırça gürültüsü ve ısınmayla direnç artışı modellenmez. Geri EMF, iç sürtünme, ölü bölge ve tekerlek kayması modellenir.'] },
      { recap: ['Tork akımla orantılıdır: τ = Kt · I. Akımı gerilim ile geri EMF’nin farkı belirler: I = (V − Ke·ω) / R.', 'Tork–hız eğrisi bir doğrudur; yük artınca hız düşer, akım artar. En yüksek güç boşta devrin yarısındadır.', 'Dişli devri oranı kadar böler, torku (verim kadar kayıpla) oranı kadar çarpar. İtiş F = τ / r.', 'H köprüsü yönü, ENA’daki PWM görev oranı hızı ayarlar; IN1 = IN2 fren, ENA = 0 serbest bırakmadır.', `Ölü bölge: bu robotta PWM ≈ ${fmt(Math.ceil(PWM_START), 0)} değerinin altında tork durgun sürtünmeyi yenemez.`, 'Yumuşak kalkış tekerlek kaymasını ve akım darbesini azaltır.'] },
      { check: [{ q: 'Motor kilitliyken neden en yüksek akımı çeker?', a: 'ω = 0 olduğu için geri EMF sıfırdır; I = V / R olur. Akımı sınırlayan tek şey sargı direncidir. Bu yüzden sıkışmış motor ısınır.' }, { q: 'Aynı motora 1:48 yerine 1:120 dişli takarsan hız ve itiş nasıl değişir?', a: 'Tekerlek devri 2,5 kat düşer, tork yaklaşık 2,5 kat artar. Robot yavaşlar ama daha dik yokuş çıkar ya da daha ağır yük iter.' }, { q: 'IN1 = 1, IN2 = 1 ve ENA = 1 iken motor ne yapar?', a: 'İki ucu da aynı gerilime bağlanır, üzerinde gerilim kalmaz. Dönüyorsa geri EMF sargıda kısa devre akımı akıtır ve motor hızla frenlenir.' }, { q: `PWM 60 verince robot kıpırdamıyor ama motor akım çekiyor. Neden?`, a: `Görev oranı %${fmt((60 / 255) * 100, 0)}: ortalama akımın ürettiği tork durgun sürtünmenin altında kalır (ölü bölge). Akım ısıya gider, iş yapılmaz.` }, { q: 'Yokuşta pil düzdekine göre daha mı çabuk biter?', a: 'Evet. Hız düşünce geri EMF azalır, akım artar.' }] },
    ],
  'l20-enkoder': [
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
      { box: 'note', text: 'Uno’da `attachInterrupt` yalnız **pin 2 ve 3** ile çalışır (dış kesme pinleri); iki enkoder bu iki pini doldurur. Kesme fonksiyonunda `delay` ve `Serial.print` kullanma: kesme bitene kadar başka her şey bekler.' },
      { h: 'Düz gitmek ve dönmek' },
      { p: 'İki motor asla tam aynı değildir: aynı PWM’de biri biraz hızlıdır ve robot yay çizer. Çözüm: **fark = solSay − sagSay** hatasını iki PWM’e ters yönde ekleyen basit **oransal (P)** düzeltme. Sol öndeyse sol yavaşlar, sağ hızlanır; fark sıfıra döner. Yerinde dönüşte iki tekerlek **zıt** yöne gider; her biri çapı tekerlek açıklığı olan bir çemberin yayını çizer.' },
      { fig: sketch(`${ARROW_DEF}${circ(120, 80, 52, true)}<rect class="sk-s" x="62" y="66" width="12" height="28" rx="2"/><rect class="sk-s" x="166" y="66" width="12" height="28" rx="2"/>${ln([[74, 80], [166, 80]])}${sym.dot(120, 80)}${T(120, 72, `B = ${fmt(TRACK, 0)} cm`)}${sym.arrow(50, 98, 50, 60)}${sym.arrow(190, 62, 190, 100)}${T(120, 150, 'merkez yerinde kalır')}${TL(222, 52, 'yay = π · B · α / 360')}${TL(222, 74, `90°: ${fmt(E2_ARC90, 1)} cm`)}${TL(222, 96, `360°: ${fmt(Math.PI * TRACK, 1)} cm`)}${TL(222, 118, `1 darbe ≈ ${fmt(E2_ANG1, 1)}°`)}`, 380, 160), caption: 'Yerinde dönüş (üstten): tekerlekler zıt yöne döner, her biri kesikli çember üzerinde yol alır.' },
      { table: { head: ['Hareket', 'Tekerlek başına yol', `Darbe (Ø${fmt(WHEEL_D, 1)}, ${SLOTS} delik)`], rows: [['1 m ileri', '100 cm', `≈ ${fmt(100 / STEP_R, 1)}`], [`Yerinde 90° (açıklık ${fmt(TRACK, 0)} cm)`, `π·${fmt(TRACK, 0)}/4 ≈ ${fmt(E2_ARC90, 1)} cm`, `≈ ${fmt(E2_P90, 1)}`], ['Yerinde 360°', `π·${fmt(TRACK, 0)} ≈ ${fmt(Math.PI * TRACK, 1)} cm`, `≈ ${fmt((Math.PI * TRACK) / STEP_R, 1)}`]] } },
      { box: 'tip', text: 'Darbe sayısı tam sayıdır: çözünürlük ~1 cm. Daha hassas ölçüm için daha çok delikli disk ya da motor miline takılı **manyetik enkoder** (dişliden önce: 48 kat çözünürlük) kullanılır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: yarım metre kaç darbe?', q: `Robotun ${E2_DIST} cm gitmesini istiyorsun. Kodun \`darbe()\` fonksiyonu sonucu en yakın tam sayıya yuvarlıyor. Hedef kaç darbe olur, robot gerçekte kaç cm gider?`, given: [`çevre = ${fmt(CIRC)} cm`, `${SLOTS} delik, RISING`], steps: [`Bir darbe: ${fmt(CIRC)} / ${SLOTS} ≈ ${fmt(STEP_R, 3)} cm.`, `Gereken: ${E2_DIST} / ${fmt(STEP_R, 3)} ≈ ${fmt(E2_PULSES, 1)} darbe.`, `Yuvarla: ${E2_ROUND} darbe. Yol: ${E2_ROUND} · ${fmt(STEP_R, 3)} ≈ ${fmt(E2_REAL, 1)} cm.`], result: `Hedef ${E2_ROUND} darbe; robot ≈ ${fmt(E2_REAL, 1)} cm gider. Yuvarlama hatası yarım darbeyi, yani ~0,5 cm’yi geçemez.`, verify: [E2_REAL, 49.75, 0.01] } },
      { example: { title: 'Örnek 2: 90° dönüşün çözünürlüğü', q: `Tekerlek açıklığı ${fmt(TRACK, 0)} cm. Yerinde 90° dönüş kaç darbedir ve tek bir darbe kaç dereceye karşılık gelir?`, given: [`B = ${fmt(TRACK, 0)} cm`, `darbe = ${fmt(STEP_R, 3)} cm`], steps: [`Tam çember: π · ${fmt(TRACK, 0)} ≈ ${fmt(Math.PI * TRACK, 1)} cm. Dörtte biri: ${fmt(E2_ARC90, 1)} cm.`, `Darbe: ${fmt(E2_ARC90, 1)} / ${fmt(STEP_R, 3)} ≈ ${fmt(E2_P90, 1)}.`, `Bir darbenin açısı: yay / yarıçap = ${fmt(STEP_R, 3)} / ${fmt(TRACK / 2, 1)} ≈ ${fmt(toRad(E2_ANG1), 3)} rad. Dereceye çevir (× 180/π): ≈ ${fmt(E2_ANG1, 1)}°. Yarıçap B/2’dir, çünkü her tekerlek robotun merkezinden yarım açıklık uzaktadır.`], result: `≈ ${fmt(E2_P90, 1)} darbe. Tek darbe ≈ ${fmt(E2_ANG1, 1)}° olduğundan dönüş açısı bundan ince ayarlanamaz; dönüşte hata, düz gidişe göre çok daha görünürdür.`, verify: [E2_ANG1, 9.14, 0.01] } },
      { example: { title: 'Örnek 3: P düzeltmesi bir adımda ne yapar?', q: `Dersin kodunda \`fark = (solSay − sagSay) * ${E2_KP}\`, sol = ${E2_BASE} − fark, sağ = ${E2_BASE} + fark. Bir anda solSay = ${E2_L}, sagSay = ${E2_R}. Motorlara hangi PWM’ler gider?`, given: [`taban PWM = ${E2_BASE}`, `kazanç = ${E2_KP} PWM/darbe`], steps: [`Hata: ${E2_L} − ${E2_R} = ${E2_L - E2_R} darbe (sol ${fmt((E2_L - E2_R) * STEP_R, 1)} cm önde).`, `fark = ${E2_L - E2_R} · ${E2_KP} = ${E2_FARK}.`, `sol = ${E2_BASE} − ${E2_FARK} = ${E2_BASE - E2_FARK}, sağ = ${E2_BASE} + ${E2_FARK} = ${E2_BASE + E2_FARK}.`], result: `Sol ${E2_BASE - E2_FARK}, sağ ${E2_BASE + E2_FARK} PWM: sağ tekerlek hızlanıp farkı kapatır. Fark 4 darbe olsaydı sağ 270 çıkardı; \`constrain\` bunu 255’te keser.`, verify: [E2_BASE + E2_FARK, 220, 0] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Sayacı `volatile` yapmamak ya da `int` seçmek. `volatile` olmazsa derleyici değeri bir kez okuyup döngüde hep onu kullanabilir ve `while (solSay < hedef)` hiç bitmez. `int` ise gerçek Uno’da 32 767’de taşar: bu, yaklaşık 340 m yol demektir; sonra sayaç eksiye döner.' },
      { box: 'mistake', text: 'Hedefe varınca yalnızca PWM’i sıfırlamak. Robotun ataleti birkaç darbe daha yol aldırır. Son darbelerde yavaşlamak ve çok kısa ters fren vermek (koddaki `motorlar(-80, -80); delay(30);`) fazlalığı azaltır.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatördeki enkoder temiz bir kare dalga verir. Gerçek LM393 modülünde kenar tam eşikteyken titreşim, güneş ışığı ya da toz **sahte darbe** üretebilir; bunlar modellenmez.', 'Enkoder yönü bilmez: geri giderken de sayaç artar. Robot frenle geri kayarsa ölçüm olduğundan büyük çıkar.', 'Tekerlek kayması modellenir: tekerlek döner ama robot aynı kadar ilerlemezse enkoder yine sayar. Ölçtüğün şey tekerleğin dönüşüdür, robotun yolu değil.', 'Simülatörde iki motor özdeştir; gerçekte aynı PWM’de %5–10 hız farkı olağandır ve P düzeltmesi asıl orada işe yarar.'] },
      { recap: [`Bir darbe = çevre / delik sayısı ≈ ${fmt(STEP_R)} cm; yol = darbe × bu adım.`, 'Darbeler kesmeyle sayılır; sayaç `volatile long` olur ve kesmeler kapatılarak okunur.', 'İki sayacın farkı düz gidişin hatasıdır; P düzeltmesi PWM’lere ters yönde eklenir.', `Yerinde dönüşte her tekerlek π·B·α/360 yol alır; tek darbe ≈ ${fmt(E2_ANG1, 0)}° olduğundan açı çözünürlüğü kabadır.`, 'Atalet hedefi aştırır: yaklaşırken yavaşla, sonda kısa fren ver.'] },
      { check: [{ q: 'Tekerleği Ø 8 cm olanla değiştirirsen bir darbe kaç cm olur?', a: `π · 8 / ${SLOTS} ≈ ${fmt((Math.PI * 8) / SLOTS)} cm. Çözünürlük kabalaşır; koddaki çevre sabitini de güncellemen gerekir, yoksa robot her mesafeyi fazla gider.` }, { q: 'Darbeleri kesme yerine `loop()` içinde `digitalRead` ile saysan ne zaman sorun çıkar?', a: 'Döngü bir darbeden uzun sürdüğünde. Örneğin sonar ölçümü ya da `delay` sırasında gelen kenarlar görülmez ve robot hedefi aşar.' }, { q: 'Robot 1 m gidiyor ama hep sağa doğru hafif yay çiziyor; sayaçlar eşit. Neden olabilir?', a: 'Sayaçlar eşitse tekerlekler aynı kadar dönmüştür; fark mekaniktir: tekerlek çapları eşit değildir ya da biri kayıyordur. Enkoder bunu göremez.' }, { q: `Yerinde 45° dönüş için hedef kaç darbe olur?`, a: `Yay = π · ${fmt(TRACK, 0)} · 45 / 360 ≈ ${fmt((Math.PI * TRACK) / 8, 1)} cm ≈ ${fmt((Math.PI * TRACK) / 8 / STEP_R, 1)} darbe. Tam sayıya yuvarlanınca 5 darbe ≈ ${fmt(5 * E2_ANG1, 0)}° olur: hata birkaç derecedir.` }] },
    ],
  'l20-pid': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Duşta suyu ayarlarken musluğu önce çok açar, yanınca çok kısar, sonra küçük dokunuşlarla tam kıvamı bulursun. Arabanın hız sabitleyicisi, fırının termostatı, drone’un dengesi aynı işi yapar: ölç, hedefle karşılaştır, farka göre düzelt. Bu döngünün en yaygın biçimi **PID**’dir ve endüstrideki denetleyicilerin büyük çoğunluğu onu kullanır.' },
      { h: 'Açma-kapama yerine oransal' },
      { p: '12.5’teki iki sensörlü robot yalnızca “sol/sağ” bilir: hep tam dönüş yapar, **zikzak** çizer. Beş analog sensör çizginin **ne kadar** kaydığını söyler. Her sensör altındaki siyahlığı bir sayıya çevirir: beyazda ~100, çizginin tam üstünde ~900. Konum, bu okumaların ağırlıklı ortalamasıdır: **konum = Σ vᵢ·(i−2)·1000 / Σ vᵢ** → −2000 (çok solda) … +2000 (çok sağda). Burada i sensörün sırası (0…4), (i−2)·1000 ise ağırlığıdır.' },
      { fig: sketch(`<rect class="sk-d" x="200" y="14" width="20" height="96" opacity="0.55"/>${[0, 1, 2, 3, 4].map((i) => `${circ(110 + i * 40, 62, 9)}${T(110 + i * 40, 92, `S${i + 1}`)}${T(110 + i * 40, 126, String((i - 2) * 1000))}`).join('')}${TL(8, 66, 'sensörler')}${TL(8, 126, 'ağırlık')}${TL(8, 146, 'v (örnek)')}${[0, 0, 400, 400, 0].map((v, i) => T(110 + i * 40, 146, String(v))).join('')}${TL(300, 30, 'çizgi')}`, 380, 156), caption: 'Çizgi S3 ile S4’ün arasında: ikisi eşit okur, ağırlıklı ortalama iki ağırlığın ortasına düşer.' },
      { h: 'PID' },
      { p: '**Hata** e = konum (hedef 0). Düzeltme **u = Kp·e + Ki·Σe + Kd·Δe**. Burada Σe (sigma e) şimdiye kadarki hataların toplamı, Δe (delta e) bu turdaki hata ile önceki turdaki hatanın farkıdır; Kp, Ki, Kd ise her terimin ne kadar etkili olacağını seçtiğin katsayılardır (kazançlar). Sol motor = taban + u, sağ motor = taban − u. Çizgi sağdaysa e > 0, sol tekerlek hızlanır ve robot sağa, çizgiye döner.' },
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
      { example: { title: 'Örnek 1: konumu hesapla', q: `Beyaz değeri çıkarılmış okumalar v = [${P3_V1.join(', ')}]. Çizgi nerede, konum kaç?`, given: ['ağırlıklar: −2000, −1000, 0, +1000, +2000'], steps: [`Pay: ${P3_V1[1]} · (−1000) + ${P3_V1[2]} · 0 = ${fmt(P3_V1[1] * -1000, 0)}.`, `Payda: ${P3_V1[1]} + ${P3_V1[2]} = ${P3_V1[1] + P3_V1[2]}.`, `Konum: ${fmt(P3_V1[1] * -1000, 0)} / ${P3_V1[1] + P3_V1[2]} ≈ ${fmt(P3_POS1, 0)}.`], result: `Konum ≈ ${fmt(P3_POS1, 0)}: çizgi ortanın solunda, S3’e S2’den daha yakın (sensör aralığının üçte biri kadar solda).`, verify: [P3_POS1, -333.33, 0.001] } },
      { example: { title: 'Örnek 2: ham okumadan konuma', q: `analogRead değerleri [${P3_RAW.join(', ')}]. Kod önce her birinden 100 çıkarıyor (eksi olursa 0). Konum kaç?`, given: ['beyaz ≈ 100, siyah ≈ 900'], steps: [`100 çıkar: [${P3_V2.join(', ')}].`, `Pay: ${P3_V2[2]} · 0 + ${P3_V2[3]} · 1000 + ${P3_V2[4]} · 2000 = ${P3_V2[3] * 1000 + P3_V2[4] * 2000}.`, `Payda: ${P3_V2[2]} + ${P3_V2[3]} + ${P3_V2[4]} = ${P3_V2.reduce((a, b) => a + b, 0)}.`, `Konum: ${P3_V2[3] * 1000 + P3_V2[4] * 2000} / ${P3_V2.reduce((a, b) => a + b, 0)} ≈ ${fmt(P3_POS2, 0)}.`], result: `Konum ≈ ${fmt(P3_POS2, 0)}: çizgi S3 ile S4 arasında, S4’e daha yakın. Beyazı çıkarmasaydın beş sensörün zemini de ortalamaya girer, sonucu sıfıra doğru çekerdi.`, verify: [P3_POS2, 688.52, 0.001] } },
      { example: { title: 'Örnek 3: PD çıkışı ve motorlar', q: `Kp = ${fmt(P3_KP)}, Kd = ${fmt(P3_KD, 1)}, Ki = 0, taban ${P3_BASE}. Önceki turda hata ${P3_PREV}, bu turda ${P3_E}. Motorlara kaç PWM gider?`, given: [`e = ${P3_E}`, `Δe = ${P3_E} − ${P3_PREV} = ${P3_E - P3_PREV}`], steps: [`P terimi: ${fmt(P3_KP)} · ${P3_E} = ${fmt(P3_KP * P3_E, 0)}.`, `D terimi: ${fmt(P3_KD, 1)} · ${P3_E - P3_PREV} = ${fmt(P3_KD * (P3_E - P3_PREV), 0)}.`, `u = ${fmt(P3_KP * P3_E, 0)} + ${fmt(P3_KD * (P3_E - P3_PREV), 0)} = ${P3_U}.`, `sol = ${P3_BASE} + ${P3_U} = ${P3_BASE + P3_U}, sağ = ${P3_BASE} − ${P3_U} = ${P3_BASE - P3_U}.`], result: `Sol ${P3_BASE + P3_U}, sağ ${P3_BASE - P3_U} PWM. Hata büyürken D terimi P’den büyük: robot çizgiden uzaklaştığını görüp sert döner. Hata küçülmeye başlayınca Δe eksi olur ve D dönüşü yumuşatır.`, verify: [P3_BASE + P3_U, 207, 0] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde sensör okumaları gürültüsüzdür. Gerçek sensörlerde okuma birkaç birim oynar; D terimi bu oynamayı büyütür, bu yüzden gerçekte türev çoğu zaman süzülür.', 'Gerçek dizide her sensörün beyaz ve siyah değeri farklıdır; önce **kalibrasyon** (en küçük ve en büyük okumayı kaydetme) gerekir. Simülatörde beş sensör özdeştir.', 'Ortam ışığı ve sensörün yerden yüksekliği gerçekte okumayı değiştirir; bunlar modellenmez.', 'Motorların ataleti, ölü bölge ve tekerlek kayması modellenir: fazla Kp ile salınımı simülatörde de görürsün.'] },
      { recap: ['Konum, sensör okumalarının ağırlıklı ortalamasıdır: −2000 … +2000, hedef 0.', 'u = Kp·e + Ki·Σe + Kd·Δe; sol = taban + u, sağ = taban − u.', 'P şimdiye, I geçmişe, D geleceğe bakar: P çeker, D söndürür, I kalıcı sapmayı siler.', 'Ayar sırası: önce Kp, sonra Kd, gerekirse küçük Ki; çizgi izleyende PD çoğu zaman yeter.', 'Türev döngü başına alınıyorsa Kd döngü süresine bağlıdır.', 'Çizgi kaybolunca payda sıfıra gider: son görülen yöne dön.'] },
      { check: [{ q: 'v = [0, 0, 0, 500, 500] ise konum kaç ve çizgi nerede?', a: '(500·1000 + 500·2000) / 1000 = 1500: çizgi S4 ile S5’in tam arasında, robotun epey sağında.' }, { q: 'Robot düz çizgide hep 2–3 mm sağdan gidiyor ama salınmıyor. Hangi terim eksik?', a: 'I terimi. Kalıcı küçük hata P ile tam kapanmaz; integral onu biriktirip siler. Çizgi izlemede genelde önemsenmez.' }, { q: 'Taban hızı 150’den 220’ye çıkardın, robot virajda salınmaya başladı. Neden?', a: 'Robot aynı sürede daha çok yol alır, hata daha hızlı değişir; ayrıca taban + u 255’te doyduğu için düzeltme payı küçülür. Kd’yi artırmak ya da virajda hızı düşürmek gerekir.' }, { q: 'Kd’yi çok büyütürsen gerçek robotta ne görürsün?', a: 'Sensör gürültüsündeki küçük sıçramalar büyük motor komutlarına dönüşür: robot titrer, motorlar ısınır. Simülatörde gürültü olmadığı için bu etki daha az görünür.' }, { q: 'Hata 0 ve Δe = 0 iken Ki = 0 ise motorlar ne alır?', a: 'u = 0 olur; iki motor da taban PWM’i alır ve robot düz gider.' }] },
    ],
  'l20-kol': [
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
      { box: 'tip', text: 'Servolar ani konum değişiminde çok akım çeker ve kol sallanır. Kodda hedefe **küçük adımlarla** gitmek (dersin kodu her hareketi 25 adıma böler, adım başına 20 ms bekler) hem besleme çökmesini hem küpün kaymasını önler.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ileri kinematik', q: `θ₁ = ${A4_T1}°, θ₂ = ${fmt(A4_T2, 0)}° ise bilek tabandan ne kadar uzakta ve masadan ne kadar yüksekte?`, given: [`L₁ = ${fmt(A4.L1, 1)} cm, L₂ = ${fmt(A4.L2, 0)} cm, H₀ = ${fmt(A4.H0, 1)} cm`], steps: [`Ön kolun yatayla açısı: θ₁ + θ₂ = ${A4_T1 + A4_T2}°: ön kol yatay.`, `r = ${fmt(A4.L1, 1)} · cos ${A4_T1}° + ${fmt(A4.L2, 0)} · cos ${A4_T1 + A4_T2}° = ${fmt(A4.L1 * Math.cos(toRad(A4_T1)))} + ${fmt(A4.L2, 0)} = ${fmt(A4_R)} cm.`, `h = ${fmt(A4.H0, 1)} + ${fmt(A4.L1, 1)} · sin ${A4_T1}° + ${fmt(A4.L2, 0)} · sin ${A4_T1 + A4_T2}° = ${fmt(A4.H0, 1)} + ${fmt(A4.L1 * Math.sin(toRad(A4_T1)))} + 0 ≈ ${fmt(A4_H)} cm.`], result: `Bilek ${fmt(A4_R)} cm ileride, ${fmt(A4_H)} cm yüksekte. Kıskaç ucu bunun ${fmt(A4.L3, 1)} cm altındadır.`, verify: [A4_R, 15.25, 0.001] } },
      { example: { title: 'Örnek 2: ters kinematik', q: `Bileği r = ${A4_TR} cm ileriye, omuz hizasından ${A4_TH} cm yukarıya götürmek istiyorsun. Dirsek yukarı çözümde θ₂ ve θ₁ kaç derece?`, given: [`r = ${A4_TR} cm, h − H₀ = ${A4_TH} cm`, `L₁ = ${fmt(A4.L1, 1)} cm, L₂ = ${fmt(A4.L2, 0)} cm`], steps: [`d² = ${A4_TR}² + ${A4_TH}² = ${A4_D2}.`, `cos θ₂ = (${A4_D2} − ${fmt(A4.L1 ** 2)} − ${fmt(A4.L2 ** 2, 0)}) / (2 · ${fmt(A4.L1, 1)} · ${fmt(A4.L2, 0)}) ≈ ${fmt(A4_COS, 3)}; büküm ≈ ${fmt(toDeg(A4_Q), 1)}°. Dirsek yukarı için θ₂ = −${fmt(toDeg(A4_Q), 1)}°.`, `Hedefin açısı: atan2(${A4_TH}, ${A4_TR}) ≈ ${fmt(toDeg(Math.atan2(A4_TH, A4_TR)), 1)}°.`, `θ₁ = ${fmt(toDeg(Math.atan2(A4_TH, A4_TR)), 1)}° + atan2(${fmt(A4.L2, 0)} · sin ${fmt(toDeg(A4_Q), 1)}°, ${fmt(A4.L1, 1)} + ${fmt(A4.L2, 0)} · cos ${fmt(toDeg(A4_Q), 1)}°) ≈ ${fmt(toDeg(A4_A1), 1)}°.`, `Sağlama (ileri kinematik): ${fmt(A4.L1, 1)} · cos ${fmt(toDeg(A4_A1), 1)}° + ${fmt(A4.L2, 0)} · cos (−${fmt(-toDeg(A4_A1 - A4_Q), 1)}°) ≈ ${fmt(A4_CHK, 1)} cm; yükseklik ${fmt(A4.L1, 1)} · sin ${fmt(toDeg(A4_A1), 1)}° + ${fmt(A4.L2, 0)} · sin (−${fmt(-toDeg(A4_A1 - A4_Q), 1)}°) ≈ ${fmt(A4.L1 * Math.sin(A4_A1) + A4.L2 * Math.sin(A4_A1 - A4_Q), 1)} cm. İkisi de hedefi tutuyor.`, `Servo açıları (tablodaki kurala göre): omuz = θ₁, dirsek = (θ₁ + θ₂) + 90 = ${fmt(toDeg(A4_A1 - A4_Q), 1)} + 90.`], result: `θ₁ ≈ ${fmt(toDeg(A4_A1), 1)}°, θ₂ ≈ −${fmt(toDeg(A4_Q), 1)}°. Servolara omuz ≈ ${fmt(toDeg(A4_A1), 0)}°, dirsek ≈ ${fmt(toDeg(A4_A1 - A4_Q) + 90, 0)}° yazılır.`, verify: [A4_CHK, A4_TR, 0.001] } },
      { example: { title: 'Örnek 3: bu küp alınabilir mi?', q: `Bir küp x = ${A4_X} cm ileride, z = ${A4_Z} cm yanda duruyor; kıskaç ucu y = ${fmt(A4_Y, 1)} cm’ye inmeli. Kol yetişir mi?`, given: [`L₁ + L₂ = ${fmt(A4.L1 + A4.L2, 1)} cm`, `L₃ = ${fmt(A4.L3, 1)} cm, H₀ = ${fmt(A4.H0, 1)} cm`], steps: [`Yatay uzaklık: r = √(${A4_X}² + ${A4_Z}²) ≈ ${fmt(A4_RR)} cm.`, `Bileğin omuza göre yüksekliği: ${fmt(A4_Y, 1)} + ${fmt(A4.L3, 1)} − ${fmt(A4.H0, 1)} = ${fmt(A4_TY, 1)} cm.`, `d = √(${fmt(A4_RR)}² + ${fmt(A4_TY, 1)}²) ≈ ${fmt(A4_DD)} cm.`, `Karşılaştır: ${fmt(A4_DD)} > ${fmt(A4.L1 + A4.L2, 1)}. cos θ₂ ≈ ${fmt(A4_CC, 3)} > 1.`], result: `Yetişmez: kol tam uzansa da ${fmt(A4_DD - A4.L1 - A4.L2, 1)} cm kısa kalır. Kod bu durumda “Erisilemez!” yazıp o hareketi atlar.`, verify: [A4_CC, 1.075, 0.01] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Trigonometri fonksiyonlarına derece vermek. Arduino’da `sin`, `cos`, `acos`, `atan2` **radyan** ile çalışır; servo ise derece ister. Hesabı radyanla yap, yalnızca `write` öncesinde `degrees()` ile çevir.' },
      { box: 'mistake', text: '`acos` çağırmadan önce aralığı denetlememek. Erişilemeyen hedefte kosinüs 1’i aşar, `acos` sayı olmayan bir sonuç (nan) döndürür ve servolara anlamsız açı gider. Önce `if (c < -1 || c > 1)` ile ele.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde servo hedefe 600 °/s sabit hızla döner; omuz 15–170°, dirsek 10–170° ile sınırlıdır. Sınır dışına düşen çözüm de erişilemez sayılır.', 'Kolun ağırlıkla sarkması, dişli boşluğu ve servoların titremesi **modellenmez**: uç, hesaplanan noktaya tam gider. Gerçek SG90 kolda birkaç milimetre sapma olağandır.', 'Küp, kıskaç kapanırken ucun yaklaşık 1,5 cm yakınındaysa tutulmuş sayılır; gerçekte çenelerin sürtünmesi ve küpün dönmesi işi zorlaştırır.', 'Dört servonun akımı gerçek kartın 5 V pinini aşar; servolar bu yüzden ayrı bir beslemeden (5–6 V, en az 2 A) beslenir. Simülatördeki kurulumda bu iş için ayrı bir 6 V pil var.'] },
      { recap: ['İleri kinematik: açılar → uç. r = L₁·cos θ₁ + L₂·cos(θ₁+θ₂), h = H₀ + L₁·sin θ₁ + L₂·sin(θ₁+θ₂).', 'Ters kinematik: uç → açılar. Omuz–dirsek–bilek üçgenine kosinüs teoremi uygulanır.', '|cos θ₂| > 1 ise hedef çalışma alanının dışındadır; içerideyse dirsek yukarı ve aşağı iki çözüm vardır.', 'Taban açısı atan2(z, x) ile ayrı bulunur; soru düşey düzleme iner.', 'Kıskaç dik aşağı baktığı için bilek, uçtan L₃ kadar yukarıda hedeflenir.', 'Hareketi küçük adımlara böl: kol sallanmaz, küp kaymaz.'] },
      { check: [{ q: 'Kol tam uzanmışken (θ₂ = 0) bilek omuzdan en çok ne kadar uzağa gider?', a: `L₁ + L₂ = ${fmt(A4.L1 + A4.L2, 1)} cm. Bu, çalışma alanının dış sınırıdır; tam sınırda tek çözüm kalır.` }, { q: 'İleri kinematikte tek, ters kinematikte iki çözüm çıkmasının nedeni nedir?', a: 'Açılar verilince her uzvun yeri kesinleşir. Uç verilince ise üçgen, omuz–bilek doğrusunun iki yanına da kurulabilir: dirsek yukarı ya da aşağı.' }, { q: 'Hedef x = 0, z = 12 cm’de. Taban servosuna kaç derece yazılır?', a: 'φ = atan2(12, 0) = 90°; servo açısı 90 + 90 = 180°. Kol tam yana bakar.' }, { q: 'Kod neden doğrudan hedef açıyı yazmak yerine 25 ara adım kullanıyor?', a: 'Servo tek sıçramada en yüksek hızıyla döner, kol sallanır ve tutulan küp kayabilir. Ara adımlar hareketi yumuşatır; gerçekte besleme akımındaki ani darbeyi de azaltır.' }] },
    ],
  'l20-denge': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Süpürgeyi avucunda dik tutmayı dene: düşmeye başladığı yöne elini kaçırırsın, hiç durmadan. Segway, tek tekerlekli elektrikli araçlar ve dikine inen roketler aynı problemi çözer. Kendi başına ayakta duramayan bir şeyi sürekli düzelterek ayakta tutmak, kontrol mühendisliğinin klasik sınavıdır.' },
      { h: 'Kararsız denge' },
      { p: 'Normal sarkaç aşağı asılıdır: itince geri döner (**kararlı**). Denge robotunun ağırlık merkezi tekerlek eksenin **üstündedir**: en küçük eğim yerçekimi torkunu büyütür, açı üstel olarak artar (**kararsız**). Robotun ayakta kalması için tekerlekler gövdenin **altına koşmalıdır**.' },
      { fig: sketch(`${ARROW_DEF}${ln([[20, 150], [250, 150]])}${circ(110, 128, 22)}${sym.dot(110, 128)}${ln([[110, 128], [110, 20]], true)}${ln([[110, 128], [150, 34]])}${sym.dot(140, 58)}${TL(148, 56, 'ağırlık merkezi')}${sym.arrow(140, 58, 140, 100)}${TL(146, 96, 'm·g')}${arc(110, 78, 50, 129, 82)}${T(124, 70, 'θ')}${sym.arrow(140, 142, 190, 142, 'tekerlek')}${TL(262, 60, 'eğim büyür →')}${TL(262, 78, 'tork büyür →')}${TL(262, 96, 'eğim daha hızlı')}${TL(262, 114, 'büyür')}`, 380, 164), caption: 'Ters sarkaç: ağırlık merkezi eksenin üstünde. Tekerlek, eğimin olduğu yöne koşarsa destek noktası ağırlık merkezinin altına geri gelir.' },
      { p: `Neden üstel? Küçük açılarda yerçekimi torku açıyla orantılıdır: açı iki katına çıkınca onu büyüten tork da iki katına çıkar. Büyümesi kendi büyüklüğüyle orantılı olan her şey üstel büyür (bileşik faiz gibi). Büyümenin hızını **zaman sabiti** τ (tau, saniye) anlatır: eğimin yaklaşık e ≈ 2,72 katına çıkması için geçen süre. Uzun ya da ağır üstlü gövdede τ büyür. Bu robotta tekerlekler hiç kıpırdamasa τ ≈ ${fmt(B5_TAU, 2)} s’dir: devrilme başladıktan sonra eğim yaklaşık her ${fmt(B5_T2 * 1000, 0)} ms’de ikiye katlanır.` },
      { fig: plot({ series: [{ fn: (t) => B5_TH0 * Math.cosh(t / B5_TAU), color: '#f59e0b' }], x0: 0, x1: 0.36, y0: 0, y1: 50, xlabel: 'zaman (s)', ylabel: 'eğim (°)', hlines: [{ y: toDeg(BAL.fall), label: 'devrildi' }] }), caption: `${B5_TH0}° eğimle bırakılan gövdenin yaklaşık devrilme eğrisi (tekerlekler sabit varsayımıyla): üçte bir saniyede yere yatar.` },
      { h: 'Ölçüm: MPU6050' },
      { p: 'İvmeölçer yerçekimi yönünden **açıyı**, jiroskop **açısal hızı** verir. İvmeölçer titreşimde gürültülü, jiroskop zamanla kayar; **tamamlayıcı filtre** ikisini birleştirir: **açı = 0,98·(açı + ω·dt) + 0,02·ivme_açısı**. Kısa vadede jiroskoba güvenir (açıyı hızla ilerletir), her adımda sonucu ivmeölçere doğru %2 çeker; böylece jiroskobun kayması birikemez.' },
      { h: 'PD kontrol' },
      { p: '**u = Kp·açı + Kd·ω**. Burada açı gövdenin dikeyden eğimi (°, öne eğik +), ω gövdenin açısal hızı (°/s), u ise motorlara giden PWM’dir. P, devrilme yönüne doğru sürer; D, açısal hıza karşı koyarak salınımı söndürür. Kp çok küçükse robot devrilir, çok büyükse titrer. Konumda kaymayı azaltmak için tekerlek hızından küçük bir terim eklenebilir: dersin kodu, robot ileri kayıyorsa hedef açıyı biraz geriye eğer.' },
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
      { example: { title: 'Örnek 1: ne kadar vaktin var?', q: `Gövde ${B5_TH0}° eğimle, hiç düzeltme yapılmadan bırakılıyor. Zaman sabiti τ ≈ ${fmt(B5_TAU, 2)} s ise ${fmt(B5_T, 1)} s sonra eğim yaklaşık kaç derece olur?`, given: [`θ₀ = ${B5_TH0}°`, `τ ≈ ${fmt(B5_TAU, 3)} s`, 'θ(t) ≈ θ₀ · cosh(t / τ)'], steps: [`Hareketsiz bırakılan gövde eğime sıfır hızla başlar; bu yüzden eğri saf e^(t/τ) değil, cosh(t/τ) = (e^(t/τ) + e^(−t/τ)) / 2 olur (hiperbolik kosinüs). Büyük t’de ikinci terim söner ve eğri üstel büyümeye döner.`, `t / τ = ${fmt(B5_T, 1)} / ${fmt(B5_TAU, 3)} ≈ ${fmt(B5_T / B5_TAU)}.`, `cosh(${fmt(B5_T / B5_TAU)}) = (e^${fmt(B5_T / B5_TAU)} + e^−${fmt(B5_T / B5_TAU)}) / 2 ≈ ${fmt(Math.cosh(B5_T / B5_TAU))}.`, `θ ≈ ${B5_TH0} · ${fmt(Math.cosh(B5_T / B5_TAU))} ≈ ${fmt(B5_TH, 0)}°.`], result: `Yaklaşık ${fmt(B5_TH, 0)}°: robot ${fmt(B5_T, 1)} saniyede kurtarılamaz hâle gelir. Denetleyicinin milisaniyeler içinde tepki vermesi bu yüzden şarttır.`, verify: [B5_TH, 28.7, 0.02] } },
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
  'l20-sumo': [
      { h: 'Neden önemli?' },
      { p: 'Sumo, robot yarışmalarının en kalabalık dalıdır, çünkü kuralı basit ama iyi yapması zordur. Aynı anda üç şeyi doğru kurman gerekir: itişin **fiziği**, sensörlerin **önceliği** ve kararların **sırası**. Burada öğrendiğin “önce güvenlik, sonra görev” düzeni, merdivenden düşmemesi gereken robot süpürgeden depo robotuna kadar her yerde geçerlidir.' },
      { h: 'Ring ve kurallar' },
      { p: 'Mini sumo: **77 cm** çaplı siyah ring, kenarında **beyaz** şerit. Robotlar en fazla 10 × 10 cm ve **500 g**. Ringin dışına ilk çıkan (ya da itilen) raundu kaybeder. 3 rauntta 2 alan kazanır.' },
      { box: 'note', text: `Robot dünyasındaki ring gerçek mini sumo ringinin iki katıdır: yarıçapı ${SUMO.ring} cm (çapı ${2 * SUMO.ring} cm), beyaz kenar bandı ${SUMO.edge} cm’dir. Raunt ${SUMO.roundTime} saniyede bitmezse berabere sayılır.` },
      { h: 'İtişmenin fiziği' },
      { p: 'İki robot burun buruna itiştiğinde kazanan, yere daha çok **sürtünme kuvveti** (F = μ·m·g) aktarandır. Burada μ lastik ile zemin arasındaki **sürtünme katsayısı**, m·g robotun ağırlığıdır. Tekerlek yeri geriye iter, yer robotu ileri iter; yerin verebileceği en büyük itiş bu sınırdır. Kütle ve lastik tutuşu belirleyicidir; motor torku tekerleği kaydıracak kadar fazlaysa fazlası boşa gider. Rampalı (eğik) ön kalkan rakibi hafifçe kaldırıp onun sürtünmesini azaltır.' },
      { fig: sketch(`${ARROW_DEF}${ln([[20, 120], [360, 120]])}${sym.box(140, 92, 90, 44, 'senin robot')}${sym.box(240, 92, 90, 44, 'rakip')}${circ(115, 114, 6)}${circ(165, 114, 6)}${circ(215, 114, 6)}${circ(265, 114, 6)}${sym.arrow(40, 92, 92, 92, 'itiş')}${sym.arrow(340, 92, 288, 92, 'itiş')}${sym.arrow(140, 68, 140, 30)}${TL(148, 44, 'N (zeminin tepkisi)')}${sym.arrow(125, 136, 75, 136)}${TL(20, 152, 'tekerlek yeri geriye iter: en çok μ·N')}`, 380, 160), caption: 'İtişmede iki robot da yere tutunarak iter. Yere aktarabildiği kuvvet büyük olan ilerler.' },
      { p: 'Dikkat: ağırlığın tamamı tahrik tekerleklerine binmez; bir kısmı sarhoş tekerdedir ve o kısım itişe katkı vermez. Bu yüzden formülde m·g yerine **N** yazılır: zeminin tahrik tekerleklerini yukarı iten kuvvet, yani onların taşıdığı ağırlık (**normal kuvvet**). F = μ·N. Bu yüzden pili ve ağır parçaları tahrik tekerleklerinin üstüne koymak, robotu ağırlaştırmadan itişi artırır.' },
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
  'l20-labirent': [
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
      { example: { title: 'Örnek 3: çıkmazı yoldan sil', q: `İlk turda robot bir kavşakta sola döndü (L), çıkmaza girip geri döndü (B), aynı kavşağa gelince düz gitti (S). Kısa yolda bu üç karar tek bir karara iner. Hangisi?`, given: ['açılar: L = 270°, S = 0°, R = 90°, B = 180° (sağa doğru ölçülür)'], steps: [`Fikir: her kararı robotun sağa doğru (saat yönünde) döndüğü açı olarak yaz. Sola 90° dönmek, sağa 270° dönmekle aynı yöne bakmayı sağlar. Ardışık dönüşlerin açıları toplanır; 360° tam tur olduğu için atılır.`, `Topla: ${L7_SEQ.map((k) => L7_ANG[k]).join(' + ')} = ${L7_SEQ.reduce((s, k) => s + L7_ANG[k], 0)}°.`, `360’a göre kalan: ${L7_SUM}°.`, `${L7_SUM}° hangi karar? ${L7_RES} (sağ).`], result: `L B S = ${L7_RES}: o kavşakta doğrudan sağa dönmek, çıkmaza girip çıkmakla aynı yere götürür. Her “B” bu yolla silinince geriye en kısa yol kalır.`, verify: [L7_SUM, 90, 0] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Dönüşe başlar başlamaz orta sensöre bakmak. Robot hâlâ **geldiği** çizginin üstündedir; sensör hemen “buldum” der ve robot hiç dönmez. Önce kısa bir süre kör dön (kodda 220 ms), çizgiden çık, sonra yeni çizgiyi ara.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde beş sensör özdeş ve gürültüsüzdür; sabit 500 eşiği her zaman çalışır. Gerçekte zemine, ışığa ve sensöre göre eşiği ölçerek belirlemen gerekir.', 'Pil gerilimi simülatörde sabittir: 260 ms hep aynı yolu verir. Gerçek robotta pil zayıfladıkça aynı süre daha kısa yol demektir; enkoderle mesafe ölçmek bu yüzden daha güvenilirdir.', 'Çizgi kenarının bulanıklığı modellenir: sensör çizginin kenarındayken ara bir değer okur.', 'Sol el kuralı yalnızca döngüsüz (ağaç biçimli) labirentte çıkışı garanti eder; dersin pisti böyledir.'] },
      { recap: ['Analog okumalar eşikle siyah/beyaza çevrilir; desen kavşağın türünü söyler.', 'Kavşak = orta sensör siyah ve en az bir kenar sensörü siyah. Hepsi beyazsa çıkmaz.', `Dizi tekerleklerin ${L7_D} cm önünde: önce t = d / v kadar ilerle, sonra dön.`, 'Dönüş süreyle değil, orta sensör yeni çizgiyi bulunca biter.', 'Sol el kuralı: sol > düz > sağ, çıkmazda geri. Döngüsüz labirentte çıkışı bulur.', 'Kararları kaydedip “B” içeren üçlüleri sadeleştirmek kısa yolu verir.'] },
      { check: [{ q: 'Desen □□■■■ ve biraz ilerleyince □□■□□ oldu. Hangi yollar var, sol el kuralı ne der?', a: 'Sağda ve düzde yol var, solda yok. Öncelik sol > düz > sağ olduğundan robot düz gider.' }, { q: 'Sağ el kuralı kullansaydın aynı labirent çözülür müydü?', a: 'Evet, döngüsüz labirentte ikisi de çıkışı bulur; yalnızca gezilen yol ve süre değişir. Öncelik sağ > düz > sol olur.' }, { q: 'Robot kavşakta dönüyor ama yeni çizgiyi geçip 180° dönüyor. Olası neden?', a: 'Dönüş hızı fazla: sensör çizgiyi iki okuma arasında atlıyor ya da motor durana kadar atalet çizgiyi geçiriyor. Dönüş PWM’ini düşür ya da çizgiyi görünce kısa ters fren ver.' }, { q: 'R B L üçlüsü neye sadeleşir?', a: '90 + 180 + 270 = 540; 360’a göre kalan 180°: B. O kavşakta geri dönülür.' }] },
    ],
  'l20-engel': [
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
      { example: { title: 'Örnek 3: süreyle dönüş, zayıf pilde', q: `Robot yerinde 90°’yi ${fmt(O8_T90 * 1000, 0)} ms’de dönüyor. Pil zayıflayınca dönüş hızı %${fmt(O8_VLOW * 100, 0)}’e düşerse aynı sürede kaç derece döner? Bu hatayla ${O8_PASS} cm ilerlerse hedeften ne kadar sapar?`, given: [`t = ${fmt(O8_T90, 2)} s`, `hız oranı = ${fmt(O8_VLOW, 1)}`], steps: [`Dolu pilde açısal hız: 90 / ${fmt(O8_T90, 2)} ≈ ${fmt(O8_W, 0)} °/s.`, `Zayıf pilde açısal hız: ${fmt(O8_VLOW, 1)} · ${fmt(O8_W, 0)} ≈ ${fmt(O8_W * O8_VLOW, 0)} °/s. Aynı ${fmt(O8_T90 * 1000, 0)} ms’deki açı: ${fmt(O8_W * O8_VLOW, 0)} · ${fmt(O8_T90, 2)} ≈ ${fmt(O8_ANGLOW, 0)}°.`, `Açı hatası: 90 − ${fmt(O8_ANGLOW, 0)} = ${fmt(90 - O8_ANGLOW, 0)}°.`, `Yana sapma: ${O8_PASS} · sin ${fmt(90 - O8_ANGLOW, 0)}° ≈ ${fmt(O8_OFF, 1)} cm.`], result: `Robot ${fmt(O8_ANGLOW, 0)}° döner ve ${O8_PASS} cm sonra ≈ ${fmt(O8_OFF, 0)} cm sapmış olur: kutuya sürtebilir. Dönüşü sensörle bitirmek bu hatayı ortadan kaldırır.`, verify: [O8_OFF, 18.54, 0.01] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Engel eşiğini iki ölçüm arasında alınan yoldan ve durma mesafesinden küçük seçmek. Robot engeli gördüğünde çoktan çarpmıştır. Eşik, hız arttıkça büyütülmelidir.' },
      { box: 'mistake', text: 'Çizgiyi bulur bulmaz izlemeye geçmek. Robot çizgiye dik gelir; iki sensör birden siyah görür ve izleme kodu ne yana döneceğini bilemez. Önce gövdeyi çizginin üstüne getir, sonra sensör çizgiyi yeniden görene kadar dön: hizalanma adımı bu işe yarar.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde pil gerilimi sabittir: süreli adımlar her çalıştırmada aynı yolu verir. Etkiyi görmek istersen pilin gerilimini parça özelliklerinden düşür ve aynı kodu yeniden çalıştır.', 'Sonar ±15°’lik bir koni olarak modellenir ve konideki en yakın yüzeyi verir. Gerçek HC-SR04’te eğik yüzeyden yankının kaçması ve yumuşak cisimlerin sesi yutması da vardır; bunlar modellenmez.', 'Simülatörde yankı gelmediğinde ölçüm 400 cm’de sınırlanır. Gerçekte `pulseIn` zaman aşımına uğrar ve 0 döndürür; koddaki `d > 0` denetimi bunun içindir.', 'Kutu sabittir; gerçekte robot kutuyu iterse konumu değişir.'] },
      { recap: ['Öncelikli davranış: engel varsa dolaş, yoksa çizgiyi izle. Güvenlik katmanı görev katmanını bastırır.', 'Sonarı `millis()` ile aralıklı ölç; `pulseIn()` yankıyı beklerken çizgi sensörleri okunmaz.', 'Yana açılma = kutunun yarısı + robotun yarısı + pay.', 'Süreli adımlar açık çevrimdir ve pile bağlıdır; manevranın sonu sensörle (kapalı çevrim) bitmelidir.', 'Çizgiye dönünce önce hizalan, sonra izlemeye geç.'] },
      { check: [{ q: 'Sonarı 40 ms yerine 200 ms’de bir ölçersen 45 cm/s hızda iki ölçüm arasında robot ne kadar gider?', a: '45 · 0,2 = 9 cm. 18 cm’lik eşiğin yarısı: engel eşiğin hemen dışındayken ölçülürse robot durmadan önce 9 cm’ye kadar yaklaşmış olur. Eşiği büyütmek ya da daha sık ölçmek gerekir.' }, { q: 'Dolaşmayı hep sağdan yapıyorsun. Çizginin sağında duvar varsa ne olur, nasıl çözersin?', a: 'Robot duvara çarpar. Yana çıkmadan önce sonarı (ya da ikinci bir sensörü) o yöne çevirip boş olan tarafı seçebilirsin.' }, { q: 'Bu derste hangi adımlar açık, hangileri kapalı çevrimdir?', a: 'Süreyle yapılan dönüşler ve düz gidişler açık çevrimdir. Engelin algılanması, çizginin bulunması ve hizalanma kapalı çevrimdir: bir sensör sonucu doğrular.' }, { q: '`if (d > 0 && d < ENGEL)` koşulunda `d > 0` neden var?', a: 'Gerçek sonarda yankı gelmezse pulseIn 0 döndürür. Bu denetim olmasa “0 cm’de engel var” sanılıp boş pistte dolaşma başlardı.' }] },
    ],
  'l20-koridor': [
      { h: 'Neden önemli?' },
      { p: 'Arabadaki şerit takip sistemi iki şerit çizgisine olan uzaklığı karşılaştırır ve direksiyonu ortaya doğru hafifçe çevirir. Hastane koridorunda ilaç taşıyan robot, boru içinde ilerleyen muayene robotu aynı fikri kullanır: “ortadayım” demek için koridorun ölçüsünü bilmek gerekmez, iki yanın **eşit** olması yeter.' },
      { h: 'Hata = sağ − sol' },
      { p: 'Robotun iki yanında birer sonar var. Koridorun tam ortasındayken iki ölçüm **eşittir**; sağ duvara yaklaştıkça sağ ölçüm azalır, sol artar. Hatayı **e = sağ − sol** diye tanımlarsak hedef her zaman **e = 0** olur: koridor genişliğini bilmek gerekmez, koridor daralsa da genişlese de ortayı bulur. Duvar takibinde ise (labirent robotu) tek sensörle “sağ duvara 20 cm” gibi sabit bir referans gerekir.' },
      { fig: sketch(`${ARROW_DEF}${ln([[20, 24], [360, 24]])}${ln([[20, 136], [360, 136]])}${ln([[20, 80], [360, 80]], true)}${circ(170, 98, 20)}${sym.arrow(170, 78, 170, 28)}${TL(178, 50, 'sol')}${sym.arrow(170, 118, 170, 132)}${TL(178, 130, 'sağ')}${sym.arrow(196, 98, 236, 98, 'gidiş')}${TL(250, 74, 'orta çizgi')}${TL(24, 18, 'sol duvar')}${TL(24, 152, 'sağ duvar')}${TL(250, 118, 'e = sağ − sol < 0')}`, 380, 160), caption: 'Üstten görünüş: robot sağ duvara yakın. Sağ ölçüm kısa, sol uzun; hata eksi, robot sola dönmeli.' },
      { p: 'Düzeltme **u = KP·e + KD·de/dt**; motorlara **sol = hız + u**, **sağ = hız − u** gider. e < 0 (sağ duvara yakın) ise u < 0: sol tekerlek yavaşlar, robot sola döner.' },
      { fig: loopFig('hedef 0', 'PD', 'motorlar', 'sağ − sol', 'konum'), caption: 'Ölçüm tek bir sensör değil, iki sensörün farkıdır; hedef değeri hep sıfırdır.' },
      { h: 'P salındırır, D söndürür' },
      { p: 'Yalnızca P ile robot ortaya **geldiği anda** hâlâ açılıdır; ortayı geçer, diğer duvara yönelir: salınım. Kazanç büyüdükçe salınım hızlanır ve büyür; virajda robot duvara çarpar. **D terimi** hatanın değişim hızına (de/dt: hatanın birim zamandaki değişimi) bakar. Robot duvara doğru giderken D, P ile aynı yönde çalışıp düzeltmeyi güçlendirir. Robot ortaya doğru hızla dönerken ise P’nin tersine çalışır ve robot daha ortaya varmadan dönüşü toplar, tıpkı arabayı şeride sokarken direksiyonu erkenden toplamak gibi.' },
      { p: 'Neden böyle? Motor farkı robotun **konumunu** değil **yönünü** değiştirir; konum, yönün birikmesiyle değişir. Yani komut ile sonuç arasında iki basamak gecikme vardır. P yalnızca son basamağa (konuma) bakar; D, konumun değişim hızı üzerinden aradaki basamağı, yani robotun duvara göre açısını görür.' },
      { table: { head: ['Ayar', 'Davranış'], rows: [['KP = 5, KD = 0', 'hızlı ve büyük salınım, ilk virajda çarpar'], ['KP = 1,5, KD = 0', 'yumuşak ama virajda dış duvara açılır'], ['KP = 2,5, KD = 150', 'ortada, ~11 s, ortalama sapma ~6 cm']] } },
      { code: `float hata = sag - sol;
float turev = (hata - oncekiHata) / dt;      // dt milisaniye
oncekiHata = hata;
int duz = constrain(KP * hata + KD * turev, -80, 80);
int hiz = on < 30 ? 130 : HIZ;               // önde duvar: yavaşla
motorlar(min(hiz + duz, 255), min(hiz - duz, 255));   // PWM 255'i aşmasın` },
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
      { check: [{ q: 'Koridor 60 cm’den 40 cm’ye daralırsa robot ortadayken hata değişir mi?', a: 'Hayır. İki ölçüm birlikte kısalır, fark yine 0’dır. Fark almanın yararı budur.' }, { q: 'Sağ sonar bozulup hep 60 cm okursa robot ne yapar?', a: 'Hata hep artı çıkar; robot sağa döner ve sağ duvara çarpar. Fark tabanlı hata iki sensörün de sağlam olmasına bağlıdır.' }, { q: 'KD’yi aynı tutup döngüyü iki kat yavaşlatırsan (dt iki katına) D teriminin etkisi değişir mi?', a: 'Türev dt’ye bölündüğü için kabaca aynı kalır; ama ölçümler seyrekleşir, düzeltme gecikir ve sönüm zayıflar.' }, { q: 'Hata −8’den −5’e yükseliyor (robot ortaya yaklaşıyor). P ve D terimlerinin işaretleri nedir?', a: 'P eksi: hâlâ sola dön der. D artı: e cebirsel olarak artıyor (−8 → −5, sıfıra yaklaşıyor), yani Δe > 0. D bu yüzden P’nin tersine, dönüşü erkenden toplayan bir katkı verir. D, ortayı aşmayı böyle önler.' }] },
    ],
  'l20-konvoy': [
      { h: 'Neden önemli?' },
      { p: 'Otoyolda öndeki araç yavaşlayınca sen de yavaşlarsın, hızlanınca hızlanırsın; aradaki mesafeyi korursun. Bunu yapan sürücü destek sistemleri bugün sıradan arabalarda var. Aynı döngü fabrikada art arda giden taşıyıcıları ve konvoy hâlinde giden kamyonları da yönetir. Bu derste PID’in üç teriminin her birinin **hangi derde** çare olduğunu tek tek göreceksin.' },
      { h: 'Adaptif hız sabitleyici' },
      { p: `Arabalardaki **adaptif hız sabitleyici** (ACC) öndeki aracı radarla izler ve aralığı korumak için gazı ayarlar. Robotta radar yerine öndeki **HC-SR04** var; direksiyonu çizgi sensörleri yönetir, **hızı** ise bir PID döngüsü: **e = ölçülen aralık − ${K10_TARGET} cm**, **hız = KP·e + KI·∫e·dt + KD·de/dt**. Burada ∫e·dt hatanın süreyle çarpılıp toplanmış hâlidir (integral, birimi cm·s); de/dt ise hatanın saniyedeki değişimidir (cm/s). Aralık açılınca (e > 0) hızlanır, kapanınca yavaşlar.` },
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
  'l20-odometri': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'GPS’in olmadığı zamanlarda gemiciler konumu “şu hızla, şu yöne, şu kadar süre gittik” diye hesaplardı; buna ölü hesap denir. Robot süpürge koltuğun altında, taşıyıcı robot deponun içinde, Mars aracı kayaların arasında aynı şeyi yapar: dışarıdan konum bilgisi yoksa, kendi tekerleklerini sayarak nerede olduğunu tahmin eder.' },
      { h: 'Darbeden santimetreye' },
      { p: `Enkoder diski ${SLOTS} delikli: tekerlek bir tur dönünce D0 ${SLOTS} kez HIGH olur. Kesmeyi **RISING** ile kurarsan turda ${SLOTS}, **CHANGE** ile kurarsan (yükselen + düşen kenar) turda **${2 * SLOTS}** sayarsın. Ø66 mm tekerleğin çevresi π·6,6 = ${fmt(CIRC)} cm; CHANGE ile her sayı **${fmt(STEP_C)} cm** yol demektir. Bu “adım”, sayma biçiminle tutarlı olmalı: RISING sayıp ${2 * SLOTS}’a bölersen robot her yolu iki kat gider.` },
      { fig: encFig(), caption: 'Aynı disk, iki sayma biçimi. CHANGE çözünürlüğü ikiye katlar; koddaki adım sabiti de buna göre seçilmelidir.' },
      { h: 'İki tekerlekten konum' },
      { p: `Kısa bir anda sol tekerlek **dL**, sağ tekerlek **dR** yol aldıysa gövde merkezi **d = (dL + dR) / 2** ilerler ve yön **Δθ = (dL − dR) / B** kadar değişir (B: tekerlekler arası, ${fmt(TRACK, 0)} cm; θ robotun yönü, sağa dönüş +; bu yüzden y ekseni robotun başlangıçtaki sağ yanına bakar). Neden? Robot bir yay çizerken dış tekerlek, iç tekerlekten B kadar büyük yarıçaplı bir çember üzerindedir; aynı açıda yay farkı B·Δθ olur. Sonra **x += d·cos θ**, **y += d·sin θ**. Bunu her \`loop\` turunda tekrarlamak **ölü hesap** (dead reckoning) ya da **odometri**dir. Yönü yay ortasındaki açıyla (θ + Δθ/2) kullanmak virajlarda hatayı azaltır.` },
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
      { example: { title: 'Örnek 3: üç dönüşün bedeli', q: `Her yerinde dönüşte en kötü durumda bir kenarlık yön hatası kalıyor ve hatalar aynı yöne birikiyor. ${D11_TURNS} dönüşten sonra toplam yön hatası kaç derece olur? Bu hatayla 1 m gidersen hedefi ne kadar ıskalarsın?`, given: [`bir kenar ≈ ${fmt(D11_STEPANG, 2)}°`], steps: [`Toplam hata: ${D11_TURNS} · ${fmt(D11_STEPANG, 2)} ≈ ${fmt(D11_ACC, 1)}°.`, `Yana kayma: 100 · sin ${fmt(D11_ACC, 1)}° ≈ ${fmt(D11_DRIFT(100, D11_ACC), 1)} cm.`], result: `≈ ${fmt(D11_ACC, 1)}° ve 1 m’de ≈ ${fmt(D11_DRIFT(100, D11_ACC), 0)} cm. Uygulamadaki “başlangıca 6 cm’den yakın dur” koşulu bu yüzden zorlayıcıdır; bu hesap zaten CHANGE’in 0,52 cm’lik adımıyla yapıldı. RISING ile (adım 1,04 cm) bir kenarlık hata iki kat büyük olurdu; CHANGE’in tercih edilmesinin nedeni budur.`, verify: [D11_DRIFT(100, D11_ACC), 11.92, 0.01] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde iki tekerlek tam eşit çaptadır ve açıklık tam 13 cm’dir. Gerçekte milimetrelik çap farkı robotu sürekli bir yana çeker; ölçerek kalibre etmek gerekir.', 'Tekerlek kayması modellenir: sert kalkış ve dönüşlerde tekerlek, gövdeden fazla döner ve odometri yanılır.', 'Enkoder kenarları temizdir; gerçek modüldeki sahte darbeler modellenmez.', 'Gerçek Uno’da `float` 6–7 basamak duyarlıdır; çok uzun sürüşlerde küçük eklemeler yuvarlanarak kaybolabilir.'] },
      { recap: ['Adım = çevre / kenar sayısı; sayma biçimi (RISING/CHANGE) ile adım sabiti tutarlı olmalıdır.', 'd = (dL + dR) / 2, Δθ = (dL − dR) / B.', 'Konum küçük adımlarla güncellenir: x += d·cos θ, y += d·sin θ.', 'Noktaya gitmek: atan2 ile dön, sonra uzaklık kadar ilerle.', 'Yön hatası yolla çarpılarak büyür; odometri dış referansla düzeltilmedikçe hata birikir.'] },
      { check: [{ q: 'dL = dR ise robot ne yapmıştır? dL = −dR ise?', a: 'Eşitse Δθ = 0: dümdüz gitmiştir. Zıtsa d = 0: merkezi yerinde kalmış, yalnızca dönmüştür.' }, { q: 'Kodda ACIKLIK’ı gerçek değerden büyük yazarsan robot dönüşlerde ne yapar?', a: 'Hesaplanan Δθ küçük çıkar; robot istenen açıya varmak için daha çok döner ve köşeleri fazla döner.' }, { q: `Adımı yanlışlıkla iki kat büyük (${fmt(STEP_R)} cm) yazıp CHANGE ile sayarsan 100 cm’lik hedefte robot ne kadar gider?`, a: 'Her kenarı gerçekte olduğundan iki kat yol sanar; hesabı 100 cm’ye vardığında gerçekte 50 cm gitmiştir.' }, { q: 'Odometri neden kapalı bir odada dakikalarca tek başına güvenilir değildir?', a: 'Her adımın hatası toplamaya eklenir ve hiçbir şey onu geri almaz. Duvar, çizgi, jiroskop ya da kamera gibi bir dış referans olmadan hata sınırsız büyür.' }] },
    ],
  'l20-park': [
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
      { p: `HC-SR04 ince bir ışın değil, yaklaşık **±${P12_HALF}°** açılı bir koni gönderir ve konideki **en yakın** cismi görür: el feneri gibi, lazer gibi değil. Robot boşluğa girerken koni hâlâ arkadaki aracın köşesini, çıkarken de öndeki aracın köşesini erken görür. Koninin kenarı, sensörden d kadar uzakta, merkez doğrusundan d·tan ${P12_HALF}° kadar yana açılır (tan ${P12_HALF}° ≈ ${fmt(P12_TAN, 2)}: her 1 cm uzaklıkta ≈ ${fmt(P12_TAN, 2)} cm). Bu yüzden d uzaklıktaki bir köşe, d·tan ${P12_HALF}° kadar erken/geç algılanır: 30 cm’de ~8 cm, iki uçta toplam **~16 cm**. 50 cm’lik boşluk ~34 cm ölçülür.` },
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
  'l20-jiro': [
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
  'l20-isik': [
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
      { p: 'Valentino Braitenberg bu basit araçlarla, hiçbir “karar” kodu olmadan canlı gibi görünen davranışlar çıkabildiğini göstermiştir. Kodda bağlantı türünü değiştirmek tek bir işaret değişikliğidir. d = (sağ − sol) · K iken **motorlar(BAZ − d, BAZ + d)** düz bağlantıdır (sağ parlaksa sağ teker hızlanır), **motorlar(BAZ + d, BAZ − d)** ise çapraz bağlantıdır (sağ parlaksa sol teker hızlanır).' },
      { code: `int sol = analogRead(SOL_GOZ);
int sag = analogRead(SAG_GOZ);
if (sol + sag < KARANLIK) {
  motorlar(120, -120);                    // ışık yok: yerinde dön, ara
} else {
  int d = constrain((sag - sol) * K, BAZ - 255, 255 - BAZ);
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
  'l20-supurge': [
      { h: 'Neden önemli?' },
      { p: 'Robot süpürge, evlere yaygın biçimde giren ilk robotlardandır ve ilk modeller şaşırtıcı derecede “aptaldı”: harita yok, kamera yok; çevreyi esas olarak bir tamponla algılıyorlardı. Yine de odayı temizlerlerdi. Aynı soru çim biçme robotunda, tarla ilaçlayan drone’da ve boya robotunda da sorulur: bir alanın **her yerinden** en az bir kez nasıl geçerim? Buna **alan kapsama** problemi denir.' },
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
  'l20-hiz': [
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
      { list: [`Rampanın eğimi (≈ ${fmt(toDeg(H16_ANGLE), 1)}°), yerçekimi bileşeni, motorun geri EMF’si ve tekerlek kayması modellenir; Örnek 2’deki hesap simülatörün motor modelinden gelir.`, 'Pil gerilimi sabittir. Gerçekte pil boşaldıkça açık çevrim hız düşer; kapalı çevrim bunu da kendiliğinden karşılar.', 'Enkoder kenarları temizdir ve iki motor özdeştir; gerçekte iki tekerin aynı PWM’de farklı hız vermesi, ayrı PI kullanmanın asıl nedenidir.', 'Simülatörün C yorumlayıcısı `int` değişkene atanan değeri Uno’daki gibi 16 bite kırpar (32 767’den sonra eksiye döner), ama ifadenin ara sonuçlarını (ör. `a * b` çarpımını) taşırmadan hesaplar. Yalnız `unsigned long` farkı Uno’daki gibi sarar (5 − 10 = 4 294 967 291). Gerçek Uno’da ara sonuç da taşar. Sayaçların ve büyük çarpımların `long` olması bu yüzden önemlidir.'] },
      { recap: ['Açık çevrim komutu verir ama sonucu ölçmez: yük, eğim ve pil değişince hız kayar.', 'Hız = kenar × adım / süre. Kısa pencerede ölçüm basamaklıdır; süzgeç yumuşatır, pencereyi uzatmak geciktirir.', 'İleri besleme tahmini verir, P anında tepki verir, I kalıcı hatayı siler.', 'İntegral sınırlanmazsa tepeden sonra fazla birikim robotu hızlandırır (sarma).', 'Her tekere ayrı döngü: hızlar eşit kalır, robot düz gider.'] },
      { check: [{ q: 'Pencereyi 100 ms’den 200 ms’ye çıkarırsan hız çözünürlüğü ve tepki nasıl değişir?', a: `Kenar başına basamak yarıya iner (≈ ${fmt(H16_RES / 2, 1)} cm/s), ölçüm pürüzsüzleşir. Ama denetleyici saniyede 5 kez karar verir; yokuşa girişte tepkisi gecikir.` }, { q: 'İnişte robot hedeften hızlı gidiyor. PI çıkışı ne yapar?', a: 'Hata eksi olur; P hemen PWM’i düşürür, I azalmaya başlar. Yetmezse çıkış eksiye geçer ve motor ters yönde sürülerek frenler.' }, { q: 'İleri beslemeyi (taban PWM) 0 yaparsan robot yine hedefe ulaşır mı?', a: 'Evet, ama geç. Gereken PWM’in tamamını I teriminin biriktirmesi gerekir; kalkış yavaşlar ve integral sınıra daha çok yaklaşır.' }, { q: 'Ölçülen hız tam hedefte ve integral 3. P ve I terimleri kaç PWM verir?', a: `P = ${H16_KP} · 0 = 0, I = ${H16_KI} · 3 = ${H16_KI * 3}. Hata sıfırken çıkışı ayakta tutan I terimidir.` }] },
    ],
  'l20-duvar': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Karanlık bir koridorda elini duvara sürterek yürürsün: duvar uzaklaşınca yaklaşır, elin sıkışınca uzaklaşırsın. Robot süpürge duvar diplerini, depo robotu raf aralarını, tünel denetim aracı borunun kenarını böyle izler. Haritaya, çizgiye ve GPS’e gerek yoktur; tek bir yan mesafe sensörü yeter.' },
      { h: 'Hata ve motor farkı' },
      { p: `Sağa bakan sonar duvara uzaklığı ölçer. İstediğimiz **${D17.HEDEF} cm**. Aradaki farka **hata** deriz: hata = ölçülen − ${D17.HEDEF}. Hata artıysa robot duvardan uzaktır, sağa dönmelidir. Hata eksiyse çok yakındır, sola dönmelidir. İki tekerin PWM’ini zıt yönde değiştirerek döneriz: \`motorlar(HIZ + duz, HIZ − duz)\`. duz artıysa sol teker hızlanır, robot sağa kıvrılır.` },
      { p: `Sonar merkezde değil, robotun **${D17.YAN} cm** sağındadır. Bu yüzden okuma ${D17.HEDEF} iken robotun merkezi duvardan ${D17.HEDEF + D17.YAN} cm uzaktadır. Hedefi seçerken gövdenin yarıçapını (9 cm) hesaba kat: 20 cm’lik okumada gövde ile duvar arasında ${D17.HEDEF + D17.YAN - 9} cm kalır.` },
      { h: 'Üç durum' },
      { fig: pistFig({ size: { w: 230, h: 190 }, walls: [[-60, -40, 70, -40], [70, -40, 70, 10], [70, 10, 10, 10], [10, 10, 10, 50], [10, 50, -60, 50], [-60, 50, -60, -40]], trails: [{ pts: IZ.ada600 }], marks: [[-25, 77]], labels: [[-25, 91, 'başlangıç'], [12, -78, 'düz duvar: PD'], [92, -72, 'dış köşe'], [84, 62, 'iç köşe'], [0, -10, 'ada']] }), caption: 'Robotun KD = 600 ile çizdiği gerçek iz (simülasyon kaydı). Ada hep sağdadır, tur saat yönündedir. Beş dış köşe ve bir iç köşe vardır.' },
      { p: 'Tek bir PD formülü adayı dolaşmaya yetmez. Yan sensör öndeki duvarı görmez, duvar bitince de “80 cm uzaktasın” gibi yanıltıcı bir hata verir. Bu yüzden önce **hangi durumda olduğuna** karar veririz, sonra o durumun kuralını uygularız.' },
      { table: { head: ['Durum', 'Koşul', 'Hareket', 'Neden'], rows: [['İç köşe', `\`on < ${D17.ON}\``, 'yerinde sola dön', 'önü kapalı; ilerlersen çarparsın'], ['Dış köşe', `\`sag > ${D17.SAG}\``, 'sağa kavis: (165, 72)', 'duvar bitti; köşenin çevresinden dolan'], ['Düz duvar', 'ikisi de değil', 'PD ile izle', 'duvar yanda, hata küçük']] } },
      { p: `Sıra önemlidir. \`if / else if\` zincirinde yalnız ilk doğru dal çalışır. Robot hem köşeye yaklaşıyor hem duvarı kaybetmişse önce çarpmayı önlemelisin; bu yüzden ön sonar en üsttedir. Eşik neden ${D17.ON}? Ön sonar merkezin 7 cm önündedir: robot, merkezi duvara ${D17.ON + 7} cm kala fren yapar. Dönüşe başlayana dek birkaç cm daha kayar ve yeni duvar, sağında hedefe yakın bir uzaklıkta kalır.` },
      { p: `Dış köşe kavisinde sağ tekere 72 verilir. Bu değer motorun kalkış eşiğinin (≈ ${fmt(PWM_START, 0)}) altındadır: teker hemen durmaz, dönerken yavaşlar. Kavis bu yüzden sabit yarıçaplı değildir; köşenin başında geniştir, sonuna doğru daralır.` },
      { h: 'Kod' },
      { code: `if (on < 26) {                      // 1) iç köşe
  motorlar(-120, 120);
  onceki = 0;
} else if (sag > 45) {              // 2) dış köşe
  motorlar(165, 72);
  onceki = 0;
} else {                            // 3) düz duvar
  float hata = sag - HEDEF;
  float turev = hata - onceki;
  onceki = hata;
  int duz = constrain(KP * hata + KD * turev / 10, -55, 55);
  motorlar(HIZ + duz, HIZ - duz);
}` },
      { list: ['`onceki = 0`: `onceki` yalnız üçüncü dalda güncellenir. Köşe dönülürken eski değerde kalırdı ve çıkışta alınan fark artık “bir döngüdeki değişim” olmazdı. Sıfırlamak bu bayat değeri atar.', '`turev = hata - onceki`: bir döngüdeki değişim (cm/döngü). Eksi ise robot duvara yaklaşıyordur; D terimi dönüşü gevşetir.', `\`constrain(…, -55, 55)\`: çıkış sınırı. ${D17.HIZ} + 55 = ${D17.HIZ + 55} ve ${D17.HIZ} − 55 = ${D17.HIZ - 55}. Sınır olmasa büyük hata bir tekeri geri döndürür, robot yerinde savrulur.`] },
      { h: 'P neden tek başına salınır?' },
      { p: 'Robotun duvarla yaptığı küçük açıya ψ (psi) diyelim. Robot duvara doğru bakıyorsa hata v·ψ hızıyla azalır: hatanın değişim hızı −v·ψ olur. Tekerlerin hız farkı da ψ’yi değiştirir: dönüş hızı c · duz’dur. Burada c, 1 PWM’lik düzeltmenin kaç rad/s dönüş ürettiğini söyler.' },
      { formula: 'e″ = −v · c · duz &nbsp;&nbsp; c = 2k / b', where: `e: hata (cm), v: ilerleme hızı (cm/s), k: PWM başına hız ≈ ${fmt(D17_K, 2)} cm/s, b: tekerlek açıklığı ${TRACK} cm; c ≈ ${fmt(D17_C, 3)} rad/s / PWM` },
      { p: 'duz = KP · e koyarsan e″ = −(v·c·KP) · e çıkar. Bu, yaya asılı kütlenin denklemidir: ivme hep hatanın tersine ve onunla orantılı. Yay gibi, robot da hedefi geçer, geri döner, yine geçer. Denklemde salınımı söndüren hiçbir terim yoktur. Açısal hız ve periyot:' },
      { formula: 'ω = √(v · c · KP) &nbsp;&nbsp; T = 2π / ω', where: `KP = ${D17.KP} için ω ≈ ${fmt(D17_W, 2)} rad/s, T ≈ ${fmt(D17_PER, 2)} s` },
      { h: 'D sönümü nereden getirir?' },
      { p: `duz’a hatanın değişim hızıyla orantılı bir terim eklersen denklem e″ = −v·c·(KP·e + KD’·e′) olur. e′ terimi amortisör gibi çalışır. Koddaki KD “döngü başına değişim” ile çarpıldığı için saniyeye çevirmek gerekir: KD’ = (KD / 10) · T_d. T_d döngü süresidir: \`delay(15)\` ile iki sonarın yankı beklemesi, toplam ≈ ${fmt(D17_T * 1000, 0)} ms. **Sönüm oranı** ζ (zeta) şudur:` },
      { formula: 'ζ = KD’ · v · c / (2 · ω)', where: 'ζ = 0: hiç sönmez; ζ ≈ 0,5–0,7: bir iki dalgada oturur; ζ > 1: salınmadan, yavaşça oturur' },
      { fig: plot({ series: [{ pts: D17_IZ[0], label: 'KD = 0', color: '#f472b6' }, { pts: D17_IZ[90], label: 'KD = 90', color: '#f59e0b' }, { pts: D17_IZ[600], label: 'KD = 600', color: '#22c55e' }], x0: 0, x1: 60, y0: 8, y1: 40, xlabel: 'üst duvar boyunca yol (cm)', ylabel: 'sağ sonar (cm)', hlines: [{ y: 20, label: 'hedef 20' }] }), caption: 'Üst duvarın düz bölümünde kaydedilen uzaklık. KD = 0 ve 90’da dalga bir uçtan öbürüne gider; KD = 600’de 20 cm’nin çevresinde kalır.' },
      { table: { head: ['KD (KP = 5)', 'ζ (hesap)', 'ölçülen sapma, RMS'], rows: Object.entries(OLC.duvar.rms).map(([kd, r]) => [kd, fmt(zeta17(5, +kd), 2), `${n1(r)} cm`]) } },
      { p: `Tabloda iki şeye bak. KD = 90’ın sönümü yalnız ${fmt(zeta17(5, 90), 2)}’dir; görev biter ama robot yalpalar. KD = 850’de hesaplanan sönüm daha yüksektir, oysa ölçülen sapma büyümüştür. Hesap burada bir şeyi unutuyor: sonar **tam sayı** cm okur. 1 cm’lik basamak KD = 850 ile 85 PWM’lik bir darbe demektir ve çıkış her basamakta ±${D17.SINIR} sınırına çarpar.` },
      { box: 'mistake', text: 'Salınımı görünce KP’yi büyütmek. KP’yi büyütmek yayı sertleştirir: dalga hızlanır ama sönmez, üstelik ζ küçülür (ω paydadadır). Önce KD’yi artır, sonra gerekirse KP’ye dön.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ölçümden PWM’e', q: `Sağ sonar önceki turda ${D17_SP} cm, bu turda ${D17_S} cm okudu. Köşe yok. KD = 90 ve KD = 600 için iki motora giden PWM’leri bul.`, given: [`HEDEF = ${D17.HEDEF}`, `KP = ${D17.KP}`, `HIZ = ${D17.HIZ}`, `sınır ±${D17.SINIR}`], steps: [`hata = ${D17_S} − ${D17.HEDEF} = ${D17_S - D17.HEDEF} cm, türev = ${D17_S} − ${D17_SP} = ${D17_S - D17_SP} cm.`, `KD = 90: duz = ${D17.KP} · ${D17_S - D17.HEDEF} + 90 · ${D17_S - D17_SP} / 10 = ${d17u(90)}. Sınırın içinde.`, `Motorlar: sol ${D17.HIZ} + ${d17u(90)} = ${D17.HIZ + d17u(90)}, sağ ${D17.HIZ} − ${d17u(90)} = ${D17.HIZ - d17u(90)}.`, `KD = 600: duz = ${D17.KP * (D17_S - D17.HEDEF)} + 60 = ${d17u(600)}, sınır ${D17.SINIR}’e kırpar: sol ${D17.HIZ + D17.SINIR}, sağ ${D17.HIZ - D17.SINIR}.`], result: `KD = 90 ile (${D17.HIZ + d17u(90)}, ${D17.HIZ - d17u(90)}); KD = 600 ile (${D17.HIZ + D17.SINIR}, ${D17.HIZ - D17.SINIR}). Büyük KD, uzaklaşmayı görür görmez tam düzeltme ister.`, verify: [d17u(90), 44, 0.001] } },
      { example: { title: 'Örnek 2: dalganın periyodu', q: `KP = ${D17.KP}, KD = 0. Dalganın periyodunu hesapla. Simülasyon kaydında uzaklık ${fmt(OLC.duvar.dip, 2)}. saniyede en küçük, ${fmt(OLC.duvar.tepe, 2)}. saniyede en büyük değerine varıyor. Ölçülen periyotla karşılaştır.`, given: [`v = ${n1(speedAt(D17.HIZ))} cm/s (PWM ${D17.HIZ} için hesaplanan hız)`, `c = ${fmt(D17_C, 4)} rad/s / PWM`], steps: [`ω² = ${n1(speedAt(D17.HIZ))} · ${fmt(D17_C, 4)} · ${D17.KP} ≈ ${n1(D17_W ** 2)}; ω ≈ ${fmt(D17_W, 2)} rad/s.`, `T = 2π / ${fmt(D17_W, 2)} ≈ ${fmt(D17_PER, 2)} s.`, `Dipten tepeye yarım dalgadır: ${fmt(OLC.duvar.tepe, 2)} − ${fmt(OLC.duvar.dip, 2)} = ${fmt(D17_MEASP / 2, 2)} s; tam dalga ≈ ${n1(D17_MEASP)} s.`, `Robot yalpalarken yavaşlar; bu bölümdeki ortalama hızı ${n1(OLC.duvar.vDalga)} cm/s’dir. Bu hızla hesap ${fmt(D17_PERV, 2)} s verir.`], result: `Düz gidiş hızıyla ${fmt(D17_PER, 2)} s, gerçek hızla ${fmt(D17_PERV, 2)} s, ölçüm ${n1(D17_MEASP)} s. Kalan farkı modele koymadığımız motor gecikmesi ve ±${D17.SINIR} sınırı açıklar.`, verify: [D17_PER, (2 * Math.PI) / Math.sqrt(48.344 * 0.058334 * 5), 0.002] } },
      { example: { title: 'Örnek 3: KD’yi hesapla seç', q: 'Sönüm oranı 0,5 olsun istiyoruz. KD kaç olmalı? Sonarın 1 cm’lik basamağı bu KD ile çıkışa kaç PWM ekler?', given: [`ω = ${fmt(D17_W, 2)} rad/s`, `v · c = ${fmt(D17_VC, 2)}`, `T_d = ${fmt(D17_T * 1000, 1)} ms`], steps: [`KD’ = 2 · ζ · ω / (v · c) = 2 · 0,5 · ${fmt(D17_W, 2)} / ${fmt(D17_VC, 2)} ≈ ${fmt(D17_W / D17_VC, 2)} PWM·s/cm.`, `KD = 10 · KD’ / T_d = 10 · ${fmt(D17_W / D17_VC, 2)} / ${fmt(D17_T, 4)} ≈ ${fmt(D17_KDS, 0)}.`, `1 cm’lik basamak: ${fmt(D17_KDS, 0)} / 10 ≈ ${fmt(D17_KDS / 10, 0)} PWM. Sınır ${D17.SINIR} olduğu için çıkış bir döngü boyunca doyar.`], result: `KD ≈ ${fmt(D17_KDS, 0)}. Yuvarlayıp 600 denersin; ölçülen sapma ${n1(OLC.duvar.rms[90])} cm’den ${n1(OLC.duvar.rms[600])} cm’ye iner.`, verify: [D17_KDS, 639.2, 0.005] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde sonar ±15°’lik koninin içindeki en yakın noktayı ölçer ve hiç yankı kaçırmaz. Gerçekte ses düz duvardan ayna gibi yansır: sensör duvara dik bakmıyorsa yankı yana kaçar ve okuma birden büyür.', 'Kumaş, sünger ve perde sesi yutar; duvar “yok” gibi görünür. Art arda üç büyük okuma görmeden dış köşe kararı verme.', 'Gerçek sonarın ölçümü 1–2 cm oynar. KD’yi bu kadar büyütmeden önce ölçümü süz (son üç okumanın ortancası iyi iş görür).', 'Model motor gecikmesini saymaz. Gecikme sönümden yer; bu yüzden hesapla bulduğun KD bir başlangıç noktasıdır, son sözü ölçüm söyler.'] },
      { recap: ['hata = ölçüm − hedef; motorlar zıt yönde değişir, robot hatayı küçülten yöne kıvrılır.', 'Önce durumu seç (önü kapalı mı, duvar bitti mi), sonra o durumun kuralını uygula. En acil durum en üstte.', 'Yalnız P, yay gibi salınır: ω = √(v·c·KP).', 'D sönüm ekler: ζ = KD’·v·c / (2ω). Döngü süresi değişirse aynı KD farklı sönüm verir.', 'KD’nin üst sınırı ölçümün kabalığıdır; büyük KD basamakları darbeye çevirir.'] },
      { check: [{ q: 'HIZ’ı 140’tan 200’e çıkarırsan dalganın periyodu nasıl değişir?', a: 'ω² hız ile çarpılıdır. Robot hızlanınca ω büyür, periyot kısalır. Aynı süredeki yalpalama daha sık olur ve köşeler daha çabuk gelir.' }, { q: '`delay(15)` yerine `delay(40)` yazarsan sönüm ne olur?', a: 'Koddaki türev döngü başınadır; KD’ = KD/10 · T_d olduğundan aynı KD kâğıt üzerinde daha büyük sönüm verir. Ama robot daha seyrek karar verir ve gecikme artar; gerçek sönüm beklediğin kadar artmaz.' }, { q: 'İç köşede robot önce ne okur: ön sonar mı küçülür, sağ sonar mı büyür?', a: 'Ön sonar küçülür. Sağdaki duvar iç köşeye dek sürer, sağ okuma 20 cm civarında kalır. Bu yüzden yalnız sağ sonarla iç köşe fark edilemez.' }, { q: 'Sağ sonar 12 cm, önceki okuma 14 cm. KP = 5, KD = 90 ile duz kaçtır, robot hangi yöne döner?', a: `hata = −8, türev = −2; duz = −40 − 18 = ${fmt(5 * -8 + (90 * -2) / 10, 0)} → sınır −55. Eksi olduğu için sağ teker hızlanır, robot sola (duvardan uzağa) döner.` }, { q: 'Robotu adanın içinde değil, odanın dış duvarı boyunca yürütseydin köşe türleri nasıl değişirdi?', a: 'Oda içeriden bakınca bütün köşeleri iç köşedir. Robot hep önü kapanınca dönerdi, dış köşe dalı hiç çalışmazdı.' }] },
    ],
  'l20-profil': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Asansör kata yaklaşırken yavaşlar; ayağın sarsılmaz, kabin de eşikle hizalanır. Metro, 3B yazıcının kafası, CNC tezgâhının tablası, fabrikadaki robot kol aynı hız eğrisini kullanır: hızlan, sabit git, yavaşla. Üç bölüm yan yana çizilince ortaya bir **yamuk** çıkar.' },
      { h: 'Fren yolu' },
      { p: `Robot v hızıyla gidiyor ve sabit bir a ivmesiyle yavaşlıyor. Durması v/a saniye sürer. Bu sürede hız v’den 0’a düzgün indiği için ortalama hız v/2’dir. Yol = ortalama hız · süre:` },
      { formula: 'x = (v / 2) · (v / a) = v² / (2a) &nbsp;&nbsp; v = √(2·a·x)', where: `v = ${D18.VMAX} cm/s, a = ${D18.IVME} cm/s² için x = ${fmt(D18_X, 1)} cm` },
      { p: 'İkinci yazım aynı denklemi tersten okur: durmak için x cm yolun kaldıysa hızın en çok √(2ax) olabilir. Hız–zaman grafiğinde yol, eğrinin altında kalan alandır; fren üçgeninin alanı da tam olarak v²/(2a)’dır.' },
      { fig: trapFig, caption: 'Yamuk hız profili. Kenardaki üçgenlerin alanı hızlanma ve fren yolu, ortadaki dikdörtgen sabit hızla gidilen yoldur.' },
      { p: `Toplam süreyi bu şekilden okursun. Sabit hızla gidilen yol D − v²/a, süresi D/v − v/a’dır. İki kenarın süresi 2·v/a. Toplam:` },
      { formula: 'T = D / v + v / a', where: `D = ${D18.YOL} cm için T = ${fmt(D18.YOL / D18.VMAX, 2)} + ${fmt(D18_TA, 2)} = ${fmt(D18_TT, 2)} s` },
      { p: `Yol kısaysa robot v’ye hiç ulaşamaz. İki üçgenin toplam yolu v²/a’dır; D bundan küçükse yamuk **üçgene** döner ve tepe hızı √(a·D) olur. Bu robotta sınır ${fmt((D18.VMAX ** 2) / D18.IVME, 0)} cm’dir.` },
      { h: 'Kod: planı döngüde güncelle' },
      { p: 'Grafiği önceden bir tabloya yazmak gerekmez. Her döngüde iki sayıyı güncellersin: plana göre nerede olmalıyım (`planYol`) ve ne hızda olmalıyım (`planHiz`).' },
      { code: `float kalan = YOL - planYol;
if (kalan <= planHiz * planHiz / (2 * IVME)) planHiz -= IVME * dt;
else if (planHiz < VMAX) planHiz += IVME * dt;
planHiz = constrain(planHiz, 0, VMAX);
planYol += planHiz * dt;` },
      { list: ['`dt`: önceki döngüden bu yana geçen süre (s). `micros()` farkından hesaplanır; döngü uzasa da plan zamanı kaçırmaz.', 'İlk koşul: kalan yol fren yoluna indi mi? İndiyse hız bu döngüde a · dt kadar azalır.', 'İkinci koşul: fren gerekmiyor ve hız sınırın altındaysa a · dt kadar artar. İkisi de doğru değilse hız sabit kalır.', 'Son satır hızı yola çevirir: küçük adımların toplamı eğrinin altındaki alandır.'] },
      { p: 'Plan hazır; şimdi robotu plana uydurmak gerek. Kod iki parçayı toplar:' },
      { code: `float ff = KS + KV * planHiz;                         // ileri besleme
int sol = constrain(ff + KP * (planYol - solYol), 0, 255);` },
      { list: ['**İleri besleme** (`ff`): “bu hız için yaklaşık şu PWM gerekir” tahmini. Hatayı beklemez.', '**Konum hatası** (`planYol - solYol`): tahminin yanlışını düzeltir. Robot gerideyse artı, öndeyse eksi olur.', '`constrain(…, 0, 255)`: alt sınır 0’dır. Robot geri sürülmez; planın önüne geçtiyse yalnız yavaşlayarak bekler.'] },
      { h: 'Zemin ne kadar ivmeye izin verir?' },
      { p: `Robotu iten kuvvet lastikle zemin arasındaki sürtünmeden gelir ve μ · N’yi geçemez. Ağırlığın %${fmt(BODY.driveShare * 100, 0)}’i tahrik tekerleklerine düşer, gerisini sarhoş teker taşır. Yuvarlanma direnci de ağırlığın %${fmt(BODY.Crr * 100, 0)}’ünü geri ister. Kütle iki tarafta sadeleşir:` },
      { formula: 'a_max = (μ · 0,8 − 0,03) · g', where: `cilalı zeminde μ = ${fmt(D18.MU)}: a_max ≈ ${fmt(D18_G, 0)} cm/s²; kâğıtta μ = ${fmt(BODY.mu, 1)}: ≈ ${fmt(grip18(BODY.mu), 0)} cm/s²` },
      { fig: plot({ series: [{ pts: D18_IZ.teker, label: 'tekerlek', color: '#f59e0b' }, { pts: D18_IZ.govde, label: 'gövde', color: '#38bdf8' }], x0: 0, x1: 0.32, y0: 0, y1: 70, xlabel: 'süre (s)', ylabel: 'hız (cm/s)' }), caption: `Profilsiz kalkış (kayıt). Tekerlek 0,04 saniyede ${fmt(D18_IZ.teker[1][1], 0)} cm/s’e fırlar, gövde sürtünmenin izin verdiği kadar hızlanır.` },
      { p: `Grafikte gövdenin hızı düz bir doğru boyunca artar: 0,04 saniyede ≈ ${fmt(D18_IZ.govde[1][1], 1)} cm/s, yani ≈ ${fmt(D18_IZ.govde[4][1] / 0.16, 0)} cm/s². Bu, hesapladığımız sınırın ta kendisidir. İki eğrinin arasında kalan alan ≈ ${fmt(D18_SLIP, 1)} cm’dir: enkoder bu yolu sayar, robot gitmez.` },
      { h: 'Asıl hata nereden geliyor?' },
      { fig: plot({ series: [{ pts: [[0, 0], [D18_TA, D18.VMAX], [D18_TT - D18_TA, D18.VMAX], [D18_TT, 0], [6, 0]], label: 'plan', color: '#f59e0b', dash: true }, { pts: D18_IZ.v45, label: 'robot', color: '#38bdf8' }], x0: 0, x1: 6, y0: 0, y1: 60, xlabel: 'süre (s)', ylabel: 'hız (cm/s)' }), caption: 'Plan ve robotun ölçülen hızı (KS = 45, İVME = 45). Robot geç kalkar, sonra planı aşar, frende plandan önce durur.' },
      { p: `Robot kalkışta 0,25 saniye kadar bekler, çünkü PWM ≈ ${fmt(PWM_START, 0)}’in altında motor sürtünmeyi yenemez. Sonra arayı kapatırken ${fmt(Math.max(...D18_IZ.v45.map((q) => q[1])), 0)} cm/s’e çıkar ve planın **önüne** geçer. Neden önde kalır? İleri besleme 42 cm/s için ${fmt(D18_FF, 1)} PWM verir, oysa bu hız için ≈ ${fmt(D18_NEED, 0)} PWM yeter. Fazlayı ancak eksi bir konum hatası geri alır:` },
      { formula: 'KP · fark = ff − gereken PWM', where: `fark = (${fmt(D18_FF, 1)} − ${fmt(D18_NEED, 1)}) / ${D18.KP} ≈ ${fmt(lead18(D18.KS), 1)} cm` },
      { p: 'Yavaş frende (45 cm/s²) robot plandan daha erken yavaşlar ve bu fark durana dek erir. Sert frende erimeye zaman yoktur; robot çizgiyi neredeyse bütün farkla aşar. Tablo bunu gösteriyor:' },
      { table: { head: ['Deney', 'durma hatası', 'durma süresi'], rows: [['profil yok', OLC.profil.ani], ['İVME 45, KS 45 (ilk çözüm)', OLC.profil.i45], ['İVME 100, KS 45', OLC.profil.i100], ['İVME 200, KS 45', OLC.profil.i200], ['İVME 45, KS 10', OLC.profil.k10], ['İVME 100, KS 10', OLC.profil.k10i100], ['İVME 45, KS 56, KV 1,6 (proje)', OLC.profil.proje]].map(([n, o]) => [n, `${o.err > 0 ? '+' : ''}${n1(o.err)} cm`, `${n1(o.t)} s`]) } },
      { p: `KS = 10 yapınca fark ≈ ${fmt(lead18(10), 1)} cm’ye iner ve İVME 100 tutar. Ama İVME 45 ile robot bu kez ${n1(-OLC.profil.k10.err)} cm **erken** durur: fren uzun sürer, PWM motoru döndürmeye yetmeyecek kadar küçülür ve robot plan bitmeden kalır. Son PWM 10 + 9 · ${n1(-OLC.profil.k10.err)} ≈ ${fmt(10 + 9 * -OLC.profil.k10.err, 0)}’dir; kalkış için ≈ ${fmt(PWM_START, 0)} gerekirdi. Projeler sayfasındaki kod bunu başka bir çiftle çözer: KS = 56, KV = 1,6. Bu çift 42 cm/s’te yine ≈ ${fmt(56 + 1.6 * 42, 0)} PWM verir, ama yavaş hızlarda PWM’i daha yüksek tutar. Bir ayar tek bir ivme için iyidir; ivmeyi değiştirince yeniden ölç.` },
      { box: 'mistake', text: '“Robot çizgiyi aştı, demek ki tekerlek kaydı.” Önce ölç: enkoderin gösterdiği yol ile cetveldeki yol birbirine yakınsa tekerlek kaymamıştır, robot plana uymamıştır. Bu derste farkın büyük bölümü ikinci türdendir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: frene ne zaman?', q: `Robot 60 cm/s² ile yavaşlayabiliyor. Hedefe 5 cm kala en çok hangi hızda olmalı? 42 cm/s’ten duruyorsa frene kaç cm kala başlar?`, given: ['a = 60 cm/s²', 'x = 5 cm', 'v = 42 cm/s'], steps: [`v = √(2 · 60 · 5) = √600 ≈ ${fmt(D18_VK, 1)} cm/s.`, `Fren yolu: 42² / (2 · 60) = 1764 / 120 = ${fmt(brake18(42, 60), 1)} cm.`, `Süre: 42 / 60 = ${fmt(42 / 60, 1)} s.`], result: `5 cm kala en çok ${fmt(D18_VK, 1)} cm/s; frene ${fmt(brake18(42, 60), 1)} cm kala basılır.`, verify: [brake18(42, 60), 14.7, 0.001] } },
      { example: { title: 'Örnek 2: kilitlenen tekerlekle duruş', q: `Profil yoksa plan bir anda sıfırlanır, tekerlekler kilitlenir ve gövde kayar. 42 cm/s’ten robot kaç cm kayar?`, given: [`μ = ${fmt(D18.MU)}`, 'tahrik payı 0,8', 'yuvarlanma direnci 0,03 (bu kez durmaya yardım eder)'], steps: [`a = (0,32 · 0,8 + 0,03) · 981 = ${fmt(D18_GF, 0)} cm/s².`, `x = 42² / (2 · ${fmt(D18_GF, 0)}) ≈ ${fmt(brake18(42, D18_GF), 1)} cm.`, `Kayıtta gövde 0,08 saniyede 32,4’ten 9,9 cm/s’e iniyor: 22,5 / 0,08 ≈ ${fmt(22.5 / 0.08, 0)} cm/s². Hesapla aynı.`], result: `≈ ${fmt(brake18(42, D18_GF), 1)} cm. Ölçülen ${n1(OLC.profil.ani.err)} cm’lik aşma bunun üstüne planın önünde gidilen yolu da içerir; kalkışta kayan ${fmt(D18_SLIP, 1)} cm ise ters yönde çalışıp hatayı biraz azaltır.`, verify: [D18_GF, 280.6, 0.002] } },
      { example: { title: 'Örnek 3: daha hızlı, yine doğru', q: 'İVME = 100, VMAX = 42 ile görev kaç saniye sürer? KS kaç olmalı ki robot planın önünde gitmesin?', given: [`KV = ${fmt(D18.KV)}`, `42 cm/s için gereken PWM ≈ ${fmt(D18_NEED, 0)}`], steps: [`T = 200 / 42 + 42 / 100 = 4,76 + 0,42 ≈ ${fmt(time18(200, 42, 100), 2)} s.`, `KS = ${fmt(D18_NEED, 0)} − ${fmt(D18.KV)} · 42 = ${fmt(D18_NEED, 0)} − 115,5 ≈ ${fmt(D18_NEED - 115.5, 0)}. Yuvarlayıp 10 deneriz.`, `Simülasyonda KS = 10: hata ${n1(OLC.profil.k10i100.err)} cm, süre ${n1(OLC.profil.k10i100.t)} s.`], result: `≈ ${fmt(time18(200, 42, 100), 1)} s ve KS ≈ 10. İlk çözüme göre ≈ ${fmt(time18(200, 42, 45) - time18(200, 42, 100), 1)} s kazanç.`, verify: [time18(200, 42, 100), 5.182, 0.002] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde sürtünme katsayısı bütün zeminde aynıdır. Gerçekte toz, cila ve lastiğin yaşı μ’yü değiştirir; hesapladığın sınırın yarısıyla başla.', 'Pil boşaldıkça aynı PWM daha az hız verir. İleri besleme sabitleri dolu pilde ölçülür; pil gerilimini okuyup ff’yi oranlayabilirsin.', 'Enkoder yalnız tekerleği görür. Kayma önemliyse serbest dönen (sürülmeyen) bir ölçü tekerleği ya da optik sensör kullanılır.', 'Yamukta ivme bir anda değişir ve mekanik sarsılır. Hassas makineler ivmeyi de yumuşatan **S eğrisi** kullanır.'] },
      { recap: ['Fren yolu v²/(2a). Kalan yol buna eşitlenince frene başla.', 'Plan her döngüde iki sayıyla ilerler: planHiz ve planYol.', 'T = D/v + v/a; kısa yolda yamuk üçgene döner, tepe hızı √(a·D).', 'a_max = (μ · 0,8 − 0,03) · g. Üstüne çıkarsan tekerlek döner, robot gitmez.', 'Robot planın (ff − gereken) / KP kadar önünde gider. Kalıcı farkı ileri beslemeyi düzelterek sil.'] },
      { check: [{ q: 'VMAX’ı 84 cm/s yaparsan 200 cm’lik yolda hâlâ yamuk çıkar mı? (a = 45)', a: `v²/a = 84² / 45 ≈ ${fmt(84 ** 2 / 45, 0)} cm. 200 cm’den kısa olduğu için evet, yamuk çıkar ama sabit hız bölümü yalnız ≈ ${fmt(200 - 84 ** 2 / 45, 0)} cm kalır.` }, { q: 'KP’yi 9’dan 18’e çıkarırsan planın önünde gidilen fark ne olur?', a: 'Yarıya iner (≈ 2 cm). P terimi farkı küçültür ama sıfırlamaz; sıfırlamak için ileri besleme doğru olmalı ya da I terimi eklenmelidir.' }, { q: 'Robotun kütlesi iki katına çıkarsa cilalı zeminde kaymadan verebileceği ivme değişir mi?', a: 'Hayır. Sürtünme kuvveti de kütleyle artar, ikisi sadeleşir. Ama motorların aynı ivme için iki kat kuvvet üretmesi gerekir.' }, { q: 'Hedefe 9 cm kala robot en çok hangi hızda olabilir? (a = 50 cm/s²)', a: `v = √(2 · 50 · 9) = √900 = 30 cm/s.` }, { q: 'Enkoder 201 cm, cetvel 200,8 cm gösteriyor; plan 200 cm’de bitti. Hatanın kaynağı kayma mı?', a: 'Hayır. İki ölçüm yalnız 0,2 cm farklı; bu bir enkoder kenarından küçüktür. Hata, robotun planın önünde durmasından gelir.' }] },
    ],
  'l20-izgara': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Büyük depolarda binlerce robot, zemindeki kare kare işaretlerin üstünde gider. Robotun haritası yalnız iki sayıdır: kaçıncı sütun, kaçıncı sıra. Satranç tahtasında atın yerini “f3” diye söylemen gibi. GPS çalışmayan bir binada bu basit yöntem santimetre doğrulukta konum verir.' },
      { h: 'Konum: iki sayaç' },
      { p: `Zeminde ${D19.ARA} cm aralıklı çizgiler var. Çizgilerin kesiştiği yere **kavşak** diyelim. Robot bir kavşaktan ötekine çizgiyi izleyerek gider ve her varışta sayaçlardan birini değiştirir. Konum böylece bir çift tam sayıdır: (x, y).` },
      { fig: pistFig({ size: { w: 230, h: 170 }, lines: gridLines, trails: [{ pts: IZ.izgara }], marks: [[-80, 60, 4], [40, 20, 4], [-40, -60, 4], [80, -20, 4]], labels: [[-66, 73, '(0,0)', 'start'], [46, 14, '(3,1)', 'start'], [-36, -68, '(1,3)', 'start'], [86, -26, '(4,2)', 'start']] }), caption: 'Proje kodunun kaydedilmiş izi. Robot (3,1), (1,3), (4,2) ve (0,0) kavşaklarına sırayla uğrar.' },
      { p: 'Enkoderle yol ölçerken her tekerlek kayması toplama eklenir ve hata büyür. Kavşakta ise robot nerede olduğunu yeniden **kesin** bilir. Karşılığında tek bir koşul vardır: hiçbir kavşağı kaçırmamak ve hiçbirini iki kez saymamak.' },
      { h: 'Kavşağı tanımak' },
      { p: `Çizgi sensörünün 1,6 cm aralıklı beş gözü var; çizgi 2,5 cm geniş. Robot çizgiyi ortalarken en çok iki sensör siyah görür. Enine bir çizginin üstünde beşi birden kararır. Kural: \`siyah >= 3\` ise kavşak.` },
      { p: `Bu gözler tekerlek ekseninin **${D19.DIZI} cm önündedir**. Kavşağı gördüğü anda dönersen robot çizginin yanına düşer. Bu yüzden kod ${fmt(D19.GECIKME * 1000, 0)} ms daha ilerler: ${fmt(D19_V, 1)} cm/s · ${fmt(D19.GECIKME)} s ≈ ${fmt(D19_V * D19.GECIKME, 1)} cm. Şimdi eksen kavşağın üstündedir ve robot kendi çevresinde dönünce yeni çizgiye oturur.` },
      { h: 'Yön: 0, 1, 2, 3' },
      { fig: compassFig, caption: 'Dört yön saat yönünde numaralanır. Sağa dönmek bir ileri, sola dönmek üç ileri saymaktır.' },
      { p: 'Yönü sayı yapmanın yararı, dönüşün toplama olmasıdır. Sağa dönünce sayı bir artar. Batıdayken (3) sağa dönersen kuzeye (0) bakarsın; 4 diye bir yön yoktur. Bunu **kalan** işlemi çözer: `%` bölmenin kalanını verir. Saat 23’ten bir saat sonra 24 değil 0 olması gibi.' },
      { formula: 'sağa: yon = (yon + 1) % 4 &nbsp;&nbsp; sola: yon = (yon + 3) % 4', where: 'sola dönmek üç kez sağa dönmekle aynıdır: −1 yerine +3 yazılır, sonuç hiç eksi olmaz' },
      { box: 'warn', text: 'Neden `(yon - 1) % 4` yazmıyoruz? C’de eksi bir sayının kalanı da eksidir: (0 − 1) % 4 = −1. Dizin ya da koşul −1’i tanımaz. Toplanan 3 (ya da + 4) sayıyı artı tarafta tutar.' },
      { h: 'Kaç kez döneyim?' },
      { p: 'Robot `yon` yönüne bakıyor, `h` yönüne gitmek istiyor. Aradaki fark, sağa dönüş sayısıdır:' },
      { formula: 'f = (h − yon + 4) % 4', where: 'f = 0: düz git · 1: bir kez sağa · 2: iki kez sağa (geri dön) · 3: bir kez sola' },
      { table: { head: ['Yol', 'yon', 'h', 'f', 'hareket'], rows: [['(0,0) → (3,1): önce doğu, sonra kuzey', 1, 0], ['(3,1) → (1,3): batı', 0, 3], ['… sonra kuzey', 3, 0], ['(1,3) → (4,2): doğu', 0, 1], ['… sonra güney', 1, 2], ['(4,2) → (0,0): batı', 2, 3], ['… sonra güney', 3, 2]].map(([n, y, h]) => { const q = (h - y + 4) % 4; return [n, String(y), String(h), String(q), q === 3 ? 'sola' : q === 1 ? 'sağa' : 'geri dön']; }) } },
      { h: 'Kod' },
      { code: `void birKavsak() {
  cizgiOku();
  while (kavsak()) { motorlar(HIZ, HIZ); delay(3); cizgiOku(); }  // çık
  while (!kavsak()) { izle(); delay(3); cizgiOku(); }             // git
  motorlar(HIZ, HIZ); delay(210);                                  // ekseni taşı
  motorlar(0, 0); delay(120);
  if (yon == 0) y++; else if (yon == 1) x++; else if (yon == 2) y--; else x--;
}
void git(int hx, int hy) {
  if (x != hx) yoneDon(hx > x ? 1 : 3);
  while (x != hx) birKavsak();
  if (y != hy) yoneDon(hy > y ? 0 : 2);
  while (y != hy) birKavsak();
}` },
      { list: ['İlk `while`: robot kalkarken dizi hâlâ eski kavşağın üstünde olabilir. Önce oradan çıkmazsa aynı kavşağı ikinci kez sayar.', 'İkinci `while`: iki kavşak arasında çizgiyi izler.', 'Son satırdaki `else x--`: 0, 1 ve 2 dışındaki **her** değeri batı sayar. `yon` 4 olursa hata vermez, sessizce yanlış sayar. Başlangıç kodundaki sorun budur.', '`git`: önce x’i, sonra y’yi tamamlar. `hx > x ? 1 : 3` “hedef sağdaysa doğu, değilse batı” demektir.'] },
      { h: 'Yol ve süre hesabı' },
      { p: 'Robot çapraz gidemediği için iki kavşak arası en kısa yol |Δx| + |Δy| aralıktır. Buna **Manhattan uzaklığı** denir. Önce x, önce y ya da merdiven gibi gitmek aynı yolu verir; fark dönüş sayısındadır.' },
      { p: `Bu görevde ${D19_EDGES} aralık ve ${D19_TURN} dönüş var. Simülasyonda bir aralık ${fmt(OLC.izgara.blok)} s, bir dönüş fazladan ${fmt(OLC.izgara.donus)} s sürer. Her hedefte 0,6 s beklenir, ilk kavşağa 0,8 s’de varılır:` },
      { formula: `T ≈ 0,8 + ${fmt(OLC.izgara.blok)} · N + ${fmt(OLC.izgara.donus)} · dönüş + 0,6 · bekleme`, where: `N = ${D19_EDGES}, dönüş = ${D19_TURN}, bekleme = 3: T ≈ ${fmt(D19_SUM, 1)} s; ölçülen ${fmt(OLC.izgara.sure, 1)} s` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: yön ve koordinat takibi', q: 'Robot (2,1)’de, yönü güney (2). Sırayla: sola dön, iki kavşak git, sağa dön, bir kavşak git. Son yönü ve koordinatı bul.', given: ['sola: +3, sağa: +1, hepsi % 4', '1 doğu: x++ · 2 güney: y−−'], steps: ['Sola: (2 + 3) % 4 = 1 → doğu.', 'İki kavşak doğuya: x = 2 + 2 = 4 → (4,1).', 'Sağa: (1 + 1) % 4 = 2 → güney.', 'Bir kavşak güneye: y = 1 − 1 = 0 → (4,0).'], result: '(4,0), yönü güney (2).', verify: [((2 + 3) % 4 + 1) % 4, 2, 0.001] } },
      { example: { title: 'Örnek 2: çevre turu kaç saniye?', q: 'Robot (0,0) → (4,0) → (4,3) → (0,3) → (0,0) çevresini dönecek. Aralık, dönüş ve süreyi bul.', given: [`bir aralık ${fmt(OLC.izgara.blok)} s, bir dönüş ${fmt(OLC.izgara.donus)} s`, 'üç köşede 0,6 s bekleme, ilk kavşağa 0,8 s'], steps: ['Aralık: 4 + 3 + 4 + 3 = 14, yol 14 · 40 = 560 cm.', 'Dönüş: üç köşede birer tane, 3.', `T = 0,8 + 14 · ${fmt(OLC.izgara.blok)} + 3 · ${fmt(OLC.izgara.donus)} + 3 · 0,6 ≈ ${fmt(D19_CEV, 1)} s.`], result: `≈ ${fmt(D19_CEV, 1)} s. Simülasyonda ${fmt(OLC.izgara.cevre, 1)} s ölçüldü.`, verify: [D19_CEV, OLC.izgara.cevre, 0.02] } },
      { example: { title: 'Örnek 3: kaç farklı en kısa yol var?', q: '(0,0)’dan (3,1)’e giden en kısa yolların sayısı kaçtır? Bunların kaçı yalnız bir dönüş ister? (Robot doğuya bakıyor.)', given: ['3 adım doğu (D), 1 adım kuzey (K)'], steps: ['Her en kısa yol DDDK harflerinin bir sıralanışıdır. K dört yerden birine gelir: 4 yol.', 'DDDK: bir dönüş (doğudan kuzeye). KDDD: başta kuzeye, sonra doğuya, iki dönüş.', 'DKDD ve DDKD: ikişer dönüş (kuzeye, sonra yine doğuya).'], result: `4 yol; yalnız DDDK tek dönüşlüdür. Dönüş ${fmt(OLC.izgara.donus)} s tuttuğu için onu seçmek gerekir.`, verify: [(4 * 3 * 2 * 1) / (3 * 2 * 1), 4, 0.001] } },
      { box: 'mistake', text: 'Kavşakta yalnız `delay` ile dönmek: “şu kadar ms dön, 90° olur.” Pil boşalınca aynı süre daha küçük bir açı verir. Kod 260 ms’yi yalnız eski çizgiden ayrılmak için kullanır, sonra ortadaki sensör yeni çizgiyi görene dek döner. Dönüşü zaman değil çizgi bitirir.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde çizgi her yerde aynı siyahlıktadır. Gerçekte bant aşınır; eşiği (400) her ortamda yeniden ölç.', 'Bir kavşak kaçarsa sonraki bütün koordinatlar yanlıştır ve robot bunu bilmez. Depo robotları bu yüzden zemindeki karekodlardan konumu yeniden okur.', 'Enkoderi güvenlik için ekle: 40 cm gittiğin hâlde kavşak görmediysen bir şey ters gitmiştir, dur.', `HIZ’ı artırınca ${fmt(D19.GECIKME * 1000, 0)} ms’lik ek ilerleme de uzar. Süre yerine enkoder sayımı kullanırsan hızdan bağımsız olur.`] },
      { recap: ['Konum iki sayaçtır; her kavşakta yöne göre biri değişir.', 'Kavşak: beş sensörden en az üçü siyah.', 'Yön aritmetiği % 4 ile yapılır; eksiye düşmemek için −1 yerine +3 yaz.', 'f = (h − yon + 4) % 4 sağa dönüş sayısıdır; 3 ise sola bir kez dön.', 'Yol |Δx| + |Δy| aralık. Süreyi aralık ve dönüş sayısı belirler.'] },
      { check: [{ q: 'Robot kuzeye (0) bakıyor, batıya (3) gitmek istiyor. f kaçtır?', a: '(3 − 0 + 4) % 4 = 3: bir kez sola döner.' }, { q: '`yoneDon` içinde f = 2 iken robot ne yapar?', a: '`f == 3` değildir; `while (yon != h) saga();` iki kez çalışır. Robot iki kez sağa dönerek geriye bakar.' }, { q: 'İlk `while (kavsak())` satırını silersen ne olur?', a: 'Robot kalkarken dizi hâlâ kavşağın üstündeyse ikinci döngü hemen biter ve gerçekte varılmamış bir kavşak daha sayılır.' }, { q: '(1,3)’ten (4,2)’ye en kısa yol kaç cm’dir? Kaç farklı en kısa yol vardır?', a: '|4 − 1| + |2 − 3| = 4 aralık, 160 cm. Üç D ve bir G’nin sıralanışı: 4 yol.' }, { q: 'Izgara 8 yönlü olsaydı (çaprazlar dahil) yön aritmetiği nasıl değişirdi?', a: 'Yönler 0–7 olur, kalan % 8 ile alınır. Bir adım 45° demektir; sağa 90° dönmek +2, sola 90° dönmek +6 olur.' }] },
    ],
  'l20-fare': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Mikro fare yarışlarında avuç içi kadar robotlar, hiç görmedikleri bir labirentin ortasını kendi başlarına bulur. Kullandıkları düşünce navigasyon uygulamasındakinin küçük kardeşidir: her noktaya “hedefe ne kadar kaldı?” sayısını yaz, hep küçülen sayıya git. Oyunlardaki düşmanlar da seni böyle kovalar.' },
      { h: 'Su gibi yayılmak' },
      { p: 'Hedef hücreye bir kova su döktüğünü düşün. Su birinci saniyede komşu hücrelere, ikinci saniyede onların komşularına yayılır, duvarlardan geçemez. Her hücreye suyun **kaçıncı saniyede** ulaştığını yazarsan elinde bir uzaklık haritası olur. Bu yönteme **taşma** (flood fill) denir.' },
      { fig: mazeFig({ num: D22_REAL }), caption: `Labirentin gerçek duvarları ve taşmanın yazdığı uzaklıklar. Başlangıç sol alttadır; hedefe ${D22_REAL[0][0]} hücre kalmıştır.` },
      { p: `Robot hangi hücrede olursa olsun kural aynıdır: açık komşulardan sayısı en küçük olana geç. Sol alttan başla: ${[[0, 0], [0, 1], [1, 1], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [3, 1], [2, 1], [2, 2]].map(([c, r]) => D22_REAL[c][r]).join(', ')}. Sayılar birer birer iner ve sıfırda hedefe varırsın.` },
      { h: 'Neden en kısa yol çıkar?' },
      { p: 'Taşma bir **kuyruk** kullanır: ilk giren hücre ilk çıkar. Önce uzaklığı 0 olanlar işlenir ve komşularına 1 yazılır. Kuyrukta sıra 1’lere ancak bütün 0’lar bitince gelir; 2’lere de 1’ler bitince. Bir hücreye sayı ilk yazıldığında daha kısa bir yol kalmamıştır, çünkü daha küçük sayılı bütün hücreler zaten yayılmıştır.' },
      { p: 'Buradan işe yarar bir sonuç çıkar: uzaklığı d olan her hücrenin, uzaklığı **d − 1** olan açık bir komşusu vardır. Sayıyı ona o komşu vermiştir. Demek ki doğru haritada robot hiçbir hücrede takılmaz.' },
      { h: 'Duvarlar: dört bit' },
      { p: 'Her hücrenin dört kenarı var. Dört ayrı değişken yerine bir baytın dört bitini kullanırız:' },
      { table: { head: ['yön d', '1 << d', 'ikilik', 'komşu'], rows: [['0 kuzey', '1', '0001', '(x, y + 1)'], ['1 doğu', '2', '0010', '(x + 1, y)'], ['2 güney', '4', '0100', '(x, y − 1)'], ['3 batı', '8', '1000', '(x − 1, y)']] } },
      { list: ['Duvar ekle: `duvar[x][y] |= 1 << d;` öteki bitlere dokunmadan bir biti 1 yapar.', 'Duvar var mı: `duvar[x][y] & (1 << d)` sıfırdan farklıysa vardır.', 'Karşı yön: `(d + 2) % 4`. Duvar iki hücrenin ortak kenarıdır; komşunun da karşı kenarı işaretlenir.'] },
      { p: `Bellek hesabı: 36 bayt duvar, 36 bayt uzaklık, kuyruk için 36 · 2 = 72 bayt. Toplam ${36 + 36 + 72} bayt; Uno’nun 2048 baytının küçük bir parçası. Yarışmadaki 16 × 16 labirentte aynı dizi 256 + 256 + 512 = 1024 bayt ister, Uno’da yer daralır.` },
      { h: 'Kod' },
      { code: `while (bas < son) {
  int k = kuyruk[bas++];                     // sıradaki hücre
  int x = k / N, y = k % N;
  for (int d = 0; d < 4; d++) {
    if (duvar[x][y] & (1 << d)) continue;    // duvardan geçme
    int a = x + DX[d], b = y + DY[d];
    if (a < 0 || b < 0 || a >= N || b >= N) continue;
    if (uzak[a][b] != 255) continue;         // zaten yazılmış
    uzak[a][b] = uzak[x][y] + 1;
    kuyruk[son++] = a * N + b;
  }
}` },
      { list: ['`k = x * N + y`: iki sayıyı tek sayıda taşır. Geri açmak için bölüm x’i, kalan y’yi verir.', '`255` “henüz ulaşılmadı” demektir. Hücreye bir kez yazılır, bir daha değiştirilmez.', '`continue`: bu yönü atla, sıradakine geç. Duvar satırı olmadan su duvarların içinden akar ve sayılar kuş uçuşu uzaklığa döner.'] },
      { h: 'Bilmediğin labirentte gezmek' },
      { p: 'Robot başta hiçbir iç duvarı bilmez. Bilinmeyen kenarı **açık** sayar ve aşağıdaki haritayla yola çıkar:' },
      { fig: mazeFig({ num: D22_OPEN, walls: MAZE.walls.slice(0, 4) }), caption: `Boş harita: başlangıçta (0,0) için ${D22_OPEN[0][0]} yazar. Gerçek uzaklık ${D22_REAL[0][0]}.` },
      { p: 'Her hücrede üç iş yapar: üç sonarla bak ve duvarları yaz, taşmayı baştan çalıştır, en küçük komşuya geç. Umduğu yol kapalıysa sayılar büyür ve robot başka yöne döner. Aşağıdaki satırlar keşfin en öğretici bölümüdür: robot hedefin dibindedir ama araya duvar girmiştir.' },
      { table: { head: ['hücre', 'varınca yazan', 'duvarları görünce', 'sonraki hücre'], rows: D22_ADIM.map(([c, a, b, n]) => [`(${c})`, String(a), String(b), `(${n})`]) } },
      { p: '(1,4)’te sayı 2’den 6’ya sıçrar. Robot bir anda hedefe yaklaşmış değil, uzaklaşmış görünür; oysa yalnız yanlış umudu düzeltmiştir. Uzaklık haritası hep o ana kadar bilinen duvarlara göre doğrudur.' },
      { p: `Bu yöntem sonsuza dek dolaşmaz. Harita değişmedikçe sayı her adımda bir azalır. Harita değişiyorsa yeni bir duvar öğrenilmiştir; labirentte yalnız 2 · 6 · 5 = ${D22_EDGE} iç kenar vardır. Öğrenilecek duvar bitince robot hedefe iner.` },
      { fig: mazeFig({ trails: [{ pts: IZ.kesif }, { pts: IZ.hizli }] }), caption: `Kaydedilmiş iki tur. Mavi: keşif, ${OLC.fare.h1} hücre. Turuncu: hızlı tur, ${OLC.fare.h2} hücre.` },
      { p: `Hızlı turun yolu keşifteki yol değildir. Robot keşifte hiç girmediği beş hücreden geçer: harita orayı “açık olabilir” diye gösterir ve bu labirentte tahmin tutar. Bir duvar çıksaydı robot çarpardı. Bu yüzden hızlı turda da \`duvarlariGor()\` çağırmak ucuz bir sigortadır.` },
      { h: 'Tur süresini hesaplamak' },
      { p: `Ölçüm: düz geçilen bir hücre ${fmt(OLC.fare.duz)} s, 90° dönüş fazladan ${fmt(OLC.fare.donus)} s. Keşifte ${OLC.fare.h1} hücre ve ${OLC.fare.d1} dönüş var:` },
      { formula: 'T = hücre · t_düz + dönüş · t_dönüş', where: `${OLC.fare.h1} · ${fmt(OLC.fare.duz)} + ${OLC.fare.d1} · ${fmt(OLC.fare.donus)} ≈ ${fmt(D22_T1, 1)} s; ölçülen ${fmt(OLC.fare.kesif, 1)} s (hedefte duruş dahil)` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: baytı oku', q: '`duvar[x][y]` değeri 11. Hangi kenarlar kapalı? Robot bu hücreden hangi yöne çıkabilir?', given: ['kuzey 1, doğu 2, güney 4, batı 8'], steps: ['11 = 8 + 2 + 1, ikilik düzende 1011.', 'Kapalı: batı (8), doğu (2), kuzey (1).', '4’ün biti 0: güney açık. Hücre bir çıkmazdır.'], result: 'Yalnız güneye çıkılır; robot geldiği yöne döner.', verify: [8 + 2 + 1, 11, 0.001] } },
      { example: { title: 'Örnek 2: küçük bir taşma', q: '3 × 1’lik bir koridor: hücreler (0,0), (1,0), (2,0). Hedef (2,0). (0,0) ile (1,0) arasında duvar yok. Altında ikinci bir sıra var: (0,1), (1,1), (2,1), hepsi açık. (1,0) ile (2,0) arasına duvar gelirse (0,0)’ın uzaklığı kaç olur?', given: ['üst ve alt sıra arasında duvar yok'], steps: ['Duvarsız: (1,0) = 1, (0,0) = 2.', 'Duvarla: (2,0) = 0 yalnız (2,1)’e yayılır: (2,1) = 1.', '(1,1) = 2; ondan (0,1) = 3 ve (1,0) = 3.', '(0,0), (1,0)’dan ya da (0,1)’den 4 alır.'], result: '2’den 4’e çıkar. Tek bir duvar uzaktaki hücreyi de değiştirdi; bu yüzden harita baştan hesaplanır.', verify: [4, 4, 0.001] } },
      { example: { title: 'Örnek 3: hangi yol daha hızlı?', q: 'A yolu 10 hücre ve 7 dönüş, B yolu 12 hücre ve 3 dönüş. Keşif hızında hangisi kısa sürer?', given: [`düz hücre ${fmt(OLC.fare.duz)} s`, `dönüş ${fmt(OLC.fare.donus)} s`], steps: [`A: 10 · ${fmt(OLC.fare.duz)} + 7 · ${fmt(OLC.fare.donus)} ≈ ${fmt(10 * OLC.fare.duz + 7 * OLC.fare.donus, 1)} s.`, `B: 12 · ${fmt(OLC.fare.duz)} + 3 · ${fmt(OLC.fare.donus)} ≈ ${fmt(12 * OLC.fare.duz + 3 * OLC.fare.donus, 1)} s.`, `Bir dönüş ${fmt(OLC.fare.donus / OLC.fare.duz)} hücre kadar pahalıdır.`], result: 'B yolu iki hücre uzun ama daha hızlıdır. Taşma yalnız hücre sayar; dönüşü de sayan sürümler yarış kazandırır.', verify: [12 * OLC.fare.duz + 3 * OLC.fare.donus, 15.27, 0.02] } },
      { box: 'mistake', text: 'Duvarı yalnız bir hücreye yazmak. Taşma o kenara öteki taraftan gelir ve duvarı görmez. Simülasyonda komşu satırı silinince robot (1,2) ile (1,3) arasında sonsuza dek gidip geldi.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde robot hücre ortasına birkaç santimetre hatayla oturur ve yan sonarlarla kendini düzeltir. Gerçekte kayma daha çoktur; her duvar kenarı konumu düzeltmek için bir fırsattır.', 'Yarış robotları kızılötesi sensör kullanır: sonarın dar koridorda yankısı karışır ve ölçüm yavaştır.', 'Tek bir yanlış okuma haritaya hayalet duvar yazar. Duvarı iki ölçümde de görmeden kaydetme.', 'Gerçek yarışta robot hedefi bulduktan sonra da keşfeder: iyimser uzaklık, yalnız gezilmiş hücrelerden geçen en kısa yola eşit olunca aramayı bitirir.'] },
      { recap: ['Taşma hedeften başlar, kuyrukla yayılır; yazılan sayı en kısa hücre uzaklığıdır.', 'Doğru haritada her hücrenin bir eksik sayılı açık komşusu vardır; robot takılmaz.', 'Duvarlar bitlerle saklanır ve iki hücreye birden yazılır.', 'Bilinmeyen kenar açık sayılır; yeni duvar görülünce harita baştan hesaplanır.', 'Süreyi hücre sayısı kadar dönüş sayısı da belirler.'] },
      { check: [{ q: '`duvar` değeri 6 olan hücrede hangi duvarlar var?', a: '6 = 4 + 2: güney ve doğu.' }, { q: 'Kuyruk yerine yığın (son giren ilk çıkar) kullanılsaydı sayılar yine en kısa uzaklık olur muydu?', a: 'Hayır. Su bir kolda sonuna kadar ilerler, hücrelere uzun yoldan gelen sayılar yazılır ve bir daha düzeltilmez.' }, { q: 'Bütün kenarlar bilindiği hâlde bir hücrenin uzaklığı 255 kaldı. Ne demektir?', a: 'Hedefle bağlantısı yoktur; dört yanı duvarla ya da kapalı bir bölgeyle çevrilidir.' }, { q: 'Eşit uzaklıkta iki komşu varsa kod hangisini seçer?', a: '`sira[] = {0, 1, 3, 2}`: önce düz, sonra sağ, sol, en son geri. Düz gitmek dönüş süresinden kazandırır.' }, { q: '16 × 16 labirentte bir taşma en çok kaç kenar denetler?', a: '256 hücre, dörder yön: 1024 denetim. 16 MHz’lik işlemcide birkaç milisaniye sürer.' }] },
    ],
  'l20-rota': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Araba sürerken tekerleğin dibine değil, yolun biraz ilerisine bakarsın. Bisiklete yeni başlayan ön tekerleğe bakar ve yalpalar; ileriye bakınca düzelir. **Saf takip** (pure pursuit) bu alışkanlığın denklemidir: tarlada dümdüz giden traktörler ve ilk sürücüsüz arabalar rotayı böyle izledi.' },
      { h: 'Çizgi yoksa ne izlenir?' },
      { p: 'Bu pistte zemindeki mavi iz yalnız senin için çizilidir; hiçbir sensör onu görmez. Robotun elinde iki bilgi var: rotanın 21 noktası (`RX`, `RY` dizileri) ve kendi konumu. Konumu **odometri** verir: enkoder ne kadar gittiğini, jiroskop hangi yöne baktığını söyler. Her döngüde küçük adım eski konuma eklenir:' },
      { formula: 'x = x + ds · cos θ &nbsp;&nbsp; y = y + ds · sin θ', where: 'ds: iki enkoderin ortalaması (cm), θ (teta): jiroskoptan gelen yön; x başlangıçta robotun baktığı yön, y onun solu' },
      { h: 'Bakış noktası' },
      { p: `Robot rotada kendisinden **L = ${D21.ILERI} cm** uzaktaki ilk noktayı arar. Rota noktaları seyrek olduğu için iki nokta arasını onda birlik adımlarla böler. Bulduğu noktaya **bakış noktası** diyelim. Robot ilerledikçe bakış noktası da kaçar; yakalanmayan bir havucu kovalar gibi. Yöntemin adı buradan gelir.` },
      { h: 'Yayın eğriliği' },
      { p: 'İki tekerli robot sabit hız farkıyla bir çember yayı çizer. Soru şu: şu anki yönüne **teğet** olan ve bakış noktasından **geçen** çember hangisi?' },
      { fig: arcFig, caption: 'Robot θ yönüne bakıyor. Yayın merkezi robotun tam yanında, R uzaklığındadır. Bakış noktası da merkezden R uzaktadır.' },
      { p: 'Bakış noktasının robota göre konumunu iki sayıyla yaz: ileride `ileri`, solda `yana`. Merkez, robotun R kadar solundadır. Merkezden bakış noktasına giden dik üçgende yatay kenar R − yana, dikey kenar ileri’dir:' },
      { list: ['(R − yana)² + ileri² = R²', 'Açınca: R² − 2·R·yana + yana² + ileri² = R². R² iki tarafta sadeleşir.', 'yana² + ileri² = L² olduğundan: L² = 2 · R · yana.'] },
      { formula: 'κ = 1 / R = 2 · yana / L²', where: 'κ (kapa): eğrilik (1/cm). Bakış noktası robotun yönünden α açısı kadar soldaysa yana = L·sin α olur ve κ = 2·sin α / L biçimine döner' },
      { p: 'Eğriliğin güzel yanı, düz gitmenin de bir sayı olmasıdır: yana = 0 ise κ = 0. Yarıçapla yazsaydın sonsuza bölmek gerekirdi. İşareti de yönü taşır: artı sola, eksi sağa.' },
      { h: 'Noktayı robotun gözünden görmek' },
      { p: 'Rota noktaları yere göre yazılıdır, `yana` ise robota göredir. Aradaki farkı (dx, dy) robotun yönü kadar geri döndürmek gerekir:' },
      { formula: 'ileri = cos θ · dx + sin θ · dy &nbsp;&nbsp; yana = −sin θ · dx + cos θ · dy', where: 'dx = gx − x, dy = gy − y. Sınama: θ = 0 ise yana = dy; robot x boyunca bakarken y ekseni solundadır' },
      { code: `float dx = gx - x, dy = gy - y;
float yana = -sin(th) * dx + cos(th) * dy;   // + solda
float L2 = dx * dx + dy * dy;                // karekök almaya gerek yok
float egrilik = 2 * yana / L2;
int fark = constrain(v * egrilik * ACIKLIK / 2, -90, 90);
motorlar(v - fark, v + fark);` },
      { list: ['`L2`: formülde L’nin karesi geçer. Karekök alıp yeniden kare almak boşuna işlemdir.', '`v * egrilik * ACIKLIK / 2`: yarıçapı R olan yayda dış teker (R + b/2), iç teker (R − b/2) kadar yol alır. Hızların ortadan farkı v · (b/2) / R’dir.', `\`constrain(…, -90, 90)\`: iç tekere en az 130 − 90 = 40 PWM kalır. Bu sınır en dar dönüşü de belirler: R = 130 · 6,5 / 90 ≈ ${fmt(rmin21, 1)} cm.`] },
      { h: 'Bakış uzaklığını seçmek' },
      { fig: pistFig({ size: { w: 290, h: 150 }, path: ROTA_XY, trails: [{ pts: IZ.rota22 }, { pts: IZ.rota45 }, { pts: IZ.rota6, color: '#f472b6' }], marks: [[-120, 60]], labels: [[-112, 72, 'başlangıç', 'start']] }), caption: 'Kesikli: rota. Mavi: L = 22 cm. Turuncu: L = 45 cm, virajı içeriden keser. Pembe: L = 6 cm, robot bir noktanın çevresinde döner.' },
      { table: { head: ['L', 'ortalama sapma (RMS)', 'en büyük sapma', 'varış'], rows: [['6 cm', 'çember çizer', '—', 'varamaz'], ...Object.entries(OLC.rota).map(([l, o]) => [`${l} cm`, `${fmt(o.err)} cm`, `${n1(o.max)} cm`, `${n1(o.t)} s`])] } },
      { p: `Büyük L robotu sakinleştirir: κ paydasında L² vardır, aynı kaçıklığa daha yumuşak döner. Ama robot virajın öbür tarafını hedefler ve köşeyi keser. Küçük L rotaya yapıştırır; bir sınırın altında ise çöker.` },
      { p: `O sınır nereden gelir? Bakış noktası tam yanda (α = 90°) kalırsa κ = 2/L gerekir. Robot en çok 1/${fmt(rmin21, 1)} eğrilik çizebilir. L, 2 · ${fmt(rmin21, 1)} ≈ ${fmt(2 * rmin21, 0)} cm’den kısaysa yanda kalan noktaya hiçbir yay ulaşamaz; robot onun çevresinde döner. Nokta genelde öne yakındır, bu yüzden ${Object.keys(OLC.rota)[0]} cm de çalışır. Ama güvenli pay kalmamıştır.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: sağdaki nokta', q: `Bakış noktası ${D21.ILERI} cm uzakta, robotun 8 cm **sağında**. Eğriliği, yarıçapı ve iki motorun PWM’ini bul.`, given: ['yana = −8 cm (sağ eksi)', 'v = 130, b = 13 cm'], steps: [`κ = 2 · (−8) / 22² = −16 / 484 ≈ ${fmt(D21_K1, 4)} 1/cm.`, `|R| = 484 / 16 ≈ ${fmt(-1 / D21_K1, 1)} cm, sağa doğru.`, `fark = 130 · (${fmt(D21_K1, 4)}) · 6,5 ≈ ${fmt(fark21(D21_K1), 0)} PWM.`, `sol = 130 − (${fmt(fark21(D21_K1), 0)}) = ${fmt(130 - Math.round(fark21(D21_K1)), 0)}, sağ = ${fmt(130 + Math.round(fark21(D21_K1)), 0)}.`], result: `R ≈ ${fmt(-1 / D21_K1, 0)} cm, motorlar (${fmt(130 - Math.round(fark21(D21_K1)), 0)}, ${fmt(130 + Math.round(fark21(D21_K1)), 0)}): robot sağa kıvrılır.`, verify: [fark21(D21_K1), -27.93, 0.005] } },
      { example: { title: 'Örnek 2: eksen çevirme', q: 'Robot (40, 10) noktasında ve θ = 30° yönüne bakıyor. Bakış noktası (55, 26). Nokta robotun solunda mı, kaç cm?', given: ['sin 30° = 0,5', 'cos 30° ≈ 0,866'], steps: ['dx = 55 − 40 = 15, dy = 26 − 10 = 16.', `yana = −0,5 · 15 + 0,866 · 16 ≈ ${fmt(D21_YANA, 1)} cm: artı, solda.`, `ileri = 0,866 · 15 + 0,5 · 16 ≈ ${fmt(D21_ILERI, 1)} cm.`, `Denetim: ${fmt(D21_YANA, 1)}² + ${fmt(D21_ILERI, 1)}² ≈ ${fmt(D21_YANA ** 2 + D21_ILERI ** 2, 0)} = 15² + 16². Döndürmek uzunluğu değiştirmez.`], result: `${fmt(D21_YANA, 1)} cm solda, ${fmt(D21_ILERI, 1)} cm ileride.`, verify: [D21_YANA ** 2 + D21_ILERI ** 2, 481, 0.001] } },
      { example: { title: 'Örnek 3: rota bu robota dar mı?', q: 'Rotanın en keskin virajının yarıçapı yaklaşık 11 cm. fark sınırı 90 PWM iken robot bu virajı dönebilir mi? Sınır 60 olsaydı?', given: ['R_min = v · b / 2 / sınır', 'v = 130, b = 13 cm'], steps: [`Sınır 90: R = 130 · 6,5 / 90 ≈ ${fmt(rmin21, 1)} cm.`, `Sınır 60: R = 130 · 6,5 / 60 ≈ ${fmt((130 * 6.5) / 60, 1)} cm.`], result: `90 ile döner (${fmt(rmin21, 1)} < 11). 60 ile dönemez (${fmt((130 * 6.5) / 60, 1)} > 11), virajı geniş alır.`, verify: [(130 * 6.5) / 60, 14.08, 0.002] } },
      { box: 'mistake', text: '`atan2` ile açı bulup dereceyi motorlara vermek. Açı 180°’den −180°’ye sıçradığında motorlar bir anda ters döner. Eğrilik formülü açıyı hiç hesaplamaz, sıçrama da olmaz.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Hesap gerçek konumu değil, robotun **sandığı** konumu izler. Tekerlek kayarsa ya da jiroskop sürüklenirse iz yavaşça kayar ve robot bunu bilmez. Uzun rotada GPS, kamera ya da zemindeki işaretlerle düzeltme gerekir.', 'PWM ile hız tam orantılı değildir. İç teker kalkış eşiğine yaklaşınca robot hesaplanandan daha dar döner. Yöntem bunu affeder, çünkü yay her döngüde yeniden hesaplanır.', 'Gerçek araçlarda L hızla büyür: hızlı giderken uzağa bakılır, yoksa direksiyon titrer.', 'Rota noktaları seyrekse bakış noktası köşelerde sıçrar. Noktaların arası L’den kısa olsun.'] },
      { recap: ['Konum enkoder ve jiroskopla adım adım toplanır.', 'Bakış noktası: rotada L kadar ilerideki ilk nokta.', 'yana = −sin θ · dx + cos θ · dy; κ = 2 · yana / L².', 'Teker farkı v · κ · b / 2; sınır koyunca en dar dönüş yarıçapı da belirlenir.', 'L büyük: viraj kesilir. L küçük: sert döner, çok küçükse nokta yakalanamaz.'] },
      { check: [{ q: 'yana = 11 cm ve L = 22 cm ise R kaçtır? Bakış noktası hangi açıdadır?', a: 'R = 484 / 22 = 22 cm. sin α = 11/22 = 0,5; α = 30° solda.' }, { q: 'Hız (v) iki katına çıkarsa aynı yay için PWM farkı nasıl değişir?', a: 'İki katına çıkar: fark = v · κ · b / 2. Yayın kendisi değişmez.' }, { q: 'Robot rotanın tam üstünde ve rotanın yönüne bakıyor, rota düz. fark kaçtır?', a: 'Bakış noktası tam öndedir, yana = 0, fark = 0. Robot düz gider.' }, { q: 'Jiroskop 5° yanlış gösteriyorsa düz rotada ne olur?', a: 'Robot düz gittiğini sanırken 5° yana kayar: 100 cm’de yaklaşık 100 · sin 5° ≈ 8,7 cm sapar. Hesapladığı konum ise rotanın üstündedir.' }, { q: 'Rota bittiğinde bakış noktası ne olur?', a: 'Son noktada kalır; robot ona 4 cm yaklaşınca durur. Yoksa noktayı geçer ve çevresinde dönmeye başlar.' }] },
    ],
  'l20-durum': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Asansörü düşün: ya bekliyor, ya çıkıyor, ya iniyor, ya da kapısı açık. Aynı anda ikisi birden olamaz. Düğmeye basınca ne yapacağı o an hangi durumda olduğuna bağlıdır; hareket ederken kapı açılmaz. Çamaşır makinesi, trafik ışığı ve yazarkasa da böyle çalışır. Bu düzene **durum makinesi** denir.' },
      { h: 'İç içe if neden yetmez?' },
      { p: 'Teslimat robotunun dört işi var: çizgiyi izlemek, istasyonda beklemek, kırmızıda durmak, yayaya yol vermek. Hepsini peş peşe `if` ile yazarsan işler birbirine karışır: istasyonda beklerken çizgi izleme motorları yeniden çalıştırır, ışıkta beklerken istasyon şeridi ikinci kez sayılır. Her yeni kural eskileri bozar.' },
      { p: '`delay(2000)` ile beklemek de çözüm değildir. delay sürerken program tek satırda durur; sonar da renk sensörü de okunmaz. Robot iki saniye boyunca kördür.' },
      { h: 'Durum, geçiş, giriş anı' },
      { list: ['**Durum** (state): robotun şu an yaptığı tek iş. Tek bir değişkende tutulur.', '**Geçiş** (transition): durumu değiştiren koşul. Her durumun yalnız kendi geçişleri denetlenir.', '**Giriş anı**: duruma girildiği `millis()` değeri. Beklemenin ne kadar sürdüğü buradan bulunur.'] },
      { fig: stateFig, caption: 'Teslimat robotunun durum çizimi. Kutular durum, oklar geçiştir; okun yanında koşulu yazar.' },
      { p: 'Koda başlamadan önce aynı bilgiyi bir **geçiş tablosuna** yaz. Tabloda boş kalan hücre, düşünmediğin bir durumdur.' },
      { table: { head: ['Şimdiki durum', 'Koşul', 'Yeni durum', 'Geçerken'], rows: [['SUR', 'önde 25 cm’den yakın biri', 'YAYA', 'giriş anını yaz'], ['SUR', 'panele yeni girildi, renk K ya da S', 'ISIK', 'giriş anını yaz'], ['SUR', 'üç sensör birden siyah', 'ISTASYON', 'şeridin anını da sakla'], ['ISTASYON', '2 saniye doldu', 'SUR', 'LED söner, korna, durak sayısı artar'], ['ISIK', 'panel yeşil', 'SUR', 'giriş anını yaz'], ['YAYA', '35 cm’den uzak ve en az 0,5 s geçti', 'SUR', 'giriş anını yaz']] } },
      { h: 'enum ve switch' },
      { code: `enum Durum { SUR, ISTASYON, ISIK, YAYA };
Durum durum = SUR;
unsigned long giris = 0;

void gec(Durum d) {
  durum = d;
  giris = millis();
  Serial.print("→ "); Serial.println(AD[d]);
}` },
      { list: ['`enum`: sayılara ad verir. SUR 0, ISTASYON 1, ISIK 2, YAYA 3 olur. `durum == 2` yerine `durum == ISIK` okunur.', '`Durum durum = SUR;`: türü Durum olan bir değişken. Robot sürerek başlar.', '`gec()`: durum yalnız buradan değişir. Tek geçiş yeri olduğu için giriş anı hiç unutulmaz ve her geçiş seri monitöre düşer. Hata ararken ilk bakacağın yer orasıdır.'] },
      { code: `switch (durum) {
  case SUR:
    if (onUzak < 25) { gec(YAYA); break; }
    if (eski == '-' && (panel == 'K' || panel == 'S')) { gec(ISIK); break; }
    if (s && o && r && (sonSerit == 0 || t - sonSerit > 900)) { sonSerit = t; gec(ISTASYON); break; }
    cizgiIzle(s, r);
    break;
  case ISIK:
    motorlar(0, 0);
    if (panel == 'Y') gec(SUR);
    break;
  // ISTASYON ve YAYA da aynı biçimde
}` },
      { list: ['`switch (durum)`: durum’un değerine uyan case’e atlar. Ötekilere hiç bakılmaz.', '`break`: switch’ten çıkar. Yazmazsan program alttaki case’in satırlarına akar.', '**Sıra önceliktir.** İki koşul aynı anda doğruysa üstteki kazanır. Yaya bu yüzden en üsttedir.', '`eski == \'-\'`: panele yeni girilen anı yakalar (kenar). Robot yeşilde girip panelin üstündeyken ışık sararırsa durmaz, geçişini tamamlar.', '`t - sonSerit > 900`: istasyon şeridinden çıkarken aynı şeridi yeniden saymamak için.'] },
      { p: '`loop` her turda aynı üç işi sırayla yapar: **algıla** (sensörleri oku), **karar ver** (switch), **uygula** (motorlar). Sensör okuma switch’in dışındadır, çünkü birçok durum aynı ölçümü kullanır.' },
      { h: 'Süreyi beklemeden ölçmek' },
      { formula: 'geçen süre = t − giris', where: 't: bu turdaki millis() (ms), giris: duruma giriş anı (ms). Koşul: t − giris > 2000' },
      { p: '`loop` hiç durmaz; her turda yalnız “süre doldu mu?” diye sorar. Aynı kalıpla sensörlere de ayrı hız verilir: renk 40 ms’de, sonar 60 ms’de bir okunur. Çizgi sensörleri her turda okunur.' },
      { fig: timeFig, caption: `Ölçülen koşunun ilk 26 saniyesi. Robot ${n1(OLC.durum.gecis[2][0])} saniyede kırmızı ışığa varır, yeşil yanınca kalkar, hemen ardından yayayı bekler.` },
      { p: 'Bu düzenin bir yararı da hata aramadadır. Seri monitörde `→ ISIK` satırından sonra uzun süre hiçbir şey gelmiyorsa robot ışıkta takılmıştır; bakacağın yer yalnız ISIK’ın çıkış koşuludur. İç içe if’lerde aynı soruya cevap vermek için bütün programı okuman gerekirdi.' },
      { h: 'Titreme ve zaman aşımı' },
      { p: 'YAYA’ya 25 cm’de girilir, 35 cm’de çıkılır. Aradaki 10 cm’ye **histerezis** denir. Eşikler aynı olsaydı ölçümdeki 1 cm’lik oynama robotu dur-kalk yaptırırdı. 0,5 saniyelik en kısa kalma süresi de aynı işe yarar.' },
      { p: '**Zaman aşımı** (timeout), bir durumda beklenenden uzun kalmaktır. Üç türü var:' },
      { list: ['**İşin kendisi:** istasyonda 2 saniye kalınır, süre dolunca iş bitmiştir.', '**Takılma belirtisi:** yaya 3 saniyedir gitmiyor. Uyar, haber ver.', '**Arıza belirtisi:** ışık 30 saniyedir yeşil olmadı. Belki sensör bozuk. Güvenli bir ARIZA durumuna geç ve yardım iste.'] },
      { p: 'Zaman aşımının tepkisi **güvenli** olmalıdır. “Yeşil gelmedi, o hâlde geçeyim” kuralı bozuk bir sensörü kazaya çevirir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: durma payı', q: `Robot en çok ${n1(speedAt(D20.HIZ))} cm/s gidiyor, sonar 60 ms’de bir ölçüyor ve motorlar kesilince gövde 5 cm daha kayıyor. 25 cm’lik eşikte robot yayadan kaç cm önce durur?`, given: ['en kötü durum: yaya ölçümden hemen sonra eşiği geçti'], steps: [`Fark edilene dek: ${n1(speedAt(D20.HIZ))} · 0,060 ≈ ${n1(D20_REACT)} cm.`, 'Kayma: 5 cm.', `Kalan: 25 − ${n1(D20_REACT)} − 5 ≈ ${n1(25 - D20_REACT - 5)} cm.`], result: `En kötü durumda ${n1(25 - D20_REACT - 5)} cm. Robot iki kat hızlı olsaydı kayma da büyür, pay hızla erirdi.`, verify: [25 - D20_REACT - 5, 17.2, 0.01] } },
      { example: { title: 'Örnek 2: millis başa dönünce', q: '`millis()` 32 bitlik bir sayıdır, en büyük değeri 4 294 967 295 ms. Robot 4 294 966 296’da ISTASYON’a girdi. Sayaç sıfırlandıktan sonra t = 1000 okundu. t − giris kaçtır?', given: ['unsigned long: sonuç 2³² ile sarılır'], steps: ['Sınıra kalan: 4 294 967 295 − 4 294 966 296 = 999 ms.', 'Sınırdan 0’a geçiş 1 ms, 0’dan 1000’e 1000 ms.', 'Toplam: 999 + 1 + 1000 = 2000 ms.', 'İşaretsiz çıkarma aynı sonucu kendiliğinden verir. `t > giris + 2000` yazsaydın toplam taşar, koşul yanlış anda doğru olurdu.'], result: '2000 ms. Taşma ' + n1(2 ** 32 / 86400000) + ' günde bir olur; çıkarma kalıbı ondan etkilenmez.', verify: [(1000 - 4294966296) >>> 0, 2000, 0.0001] } },
      { example: { title: 'Örnek 3: zaman nereye gidiyor?', q: `Ölçülen koşuda robot 2. istasyondan ${n1(D20_T)}. saniyede ayrıldı. Bu sürenin ne kadarında duruyordu?`, given: OLC.durum.gecis.filter(([, d]) => d !== 'SUR').map(([t, d]) => { const i = OLC.durum.gecis.findIndex((q) => q[0] === t); return `${d}: ${fmt(t)} → ${fmt(OLC.durum.gecis[i + 1][0])} s`; }), steps: [`Beklemeler: ${OLC.durum.gecis.map(([t, d], i, a) => (d !== 'SUR' && a[i + 1] ? fmt(a[i + 1][0] - t) : null)).filter(Boolean).join(' + ')} ≈ ${n1(D20_WAIT)} s.`, `Sürüş: ${n1(D20_T)} − ${n1(D20_WAIT)} ≈ ${n1(D20_T - D20_WAIT)} s.`, `Bekleme payı: ${n1(D20_WAIT)} / ${n1(D20_T)} ≈ %${fmt((100 * D20_WAIT) / D20_T, 0)}.`], result: `Robot zamanın yaklaşık %${fmt((100 * D20_WAIT) / D20_T, 0)} kadarında bekledi. Motoru hızlandırmak yalnız kalan bölümü kısaltır.`, verify: [D20_WAIT, 13.12, 0.02] } },
      { box: 'mistake', text: 'Durumu gec() dışında, `durum = SUR;` diye değiştirmek. Giriş anı eski kalır; bir sonraki `t - giris` çok büyük çıkar ve robot o durumda hiç beklemez.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Kart çalıştırıcısı `unsigned long` sayıları gerçek Uno gibi 32 bitte sarar. Örnek 2’deki hatayı yine de göremezsin, çünkü simülasyonu 49 gün açık bırakmazsın. Gerçek robotta hata tam o gün çıkar.', 'Simülatörde yaya 9 saniye geçer ve gider. Gerçekte biri robotun önünde durup telefonuna bakabilir; zaman aşımı o zaman işe yarar.', 'Tek sonar yandan yaklaşanı görmez. Hareketli robotlarda önde birkaç sonar ya da lidar, ayrıca çarpınca motoru kesen bir tampon bulunur.', 'Gerçek üründe **acil dur** düğmesi durum makinesinden geçmez, motor beslemesini doğrudan keser.', 'Durumlar çoğaldıkça switch uzar. O zaman her durumun işini ayrı bir fonksiyona taşı; switch yalnız çağırsın.'] },
      { recap: ['Durum tek bir değişkendir; robot aynı anda tek iş yapar.', 'Önce geçiş tablosu, sonra kod: enum + switch + gec().', 'case’lerin içindeki sıra önceliktir; güvenlik en üstte.', 'Süre t − giris ile ölçülür; bu kalıp millis taşmasından etkilenmez.', 'Giriş ve çıkış eşiği farklı olsun. Zaman aşımının tepkisi güvenli olsun.'] },
      { check: [{ q: 'Robot ISIK durumundayken önüne yaya çıktı. Kod bunu fark eder mi, sorun olur mu?', a: 'ISIK durumunda yaya denetlenmez ama robot zaten duruyor. Yeşil gelince SUR’a döner; SUR’un ilk satırı yayayı görür ve robot kalkmadan YAYA’ya geçer.' }, { q: 'gec() her turda çağrılsaydı (`if (onUzak < 25) gec(YAYA);` YAYA’nın içinde) ne bozulurdu?', a: 'Giriş anı sürekli yenilenir, t − giris hep 0’a yakın kalır. 0,5 saniye koşulu ve zaman aşımı hiç dolmaz.' }, { q: 'Yeni bir “ŞARJ” durumu eklemek için neleri değiştirirsin?', a: 'enum’a ad, AD dizisine yazı, switch’e yeni case, ona giden geçişi de uygun durum(lar)a eklersin. Öteki case’lere dokunmazsın.' }, { q: 'ISTASYON’da LED neden her turda yakılıyor, bir kez yakmak yetmez mi?', a: 'Yeter; digitalWrite(HIGH) yinelense de sonuç aynıdır. Yalnız girişte yapılacak işler (korna gibi yinelenince bozulanlar) için bir bayrak ya da giriş işlevi gerekir.' }] },
    ],
  'l20-twiddle': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Duşta suyu ayarlarken sıcak musluğu biraz açarsın. İyi geldiyse biraz daha; kötü geldiyse geri kapatırsın. Sonra soğuk musluğa geçersin. Kimse sana formül vermedi, ama birkaç denemede doğru yeri bulursun. **Twiddle** robotun PID kazançlarını tam böyle arar. Üç boyutlu yazıcılar tabla ısısını, drone’lar motor kazançlarını benzer bir deneme ile kendileri ayarlar.' },
      { h: 'Elle ayarın sorunu' },
      { p: 'PID kazançlarını elle ararken her denemede kodu yükler, robotu piste koyar ve “bu sefer daha iyi gibi” dersin. Bu yargı hem yavaştır hem güvenilmez. Robotun kendisi aynı işi yapabilsin diye iki şey gerekir: iyiyi kötüden ayıran **tek bir sayı** ve sıradaki denemeyi seçen bir **kural**.' },
      { h: 'Hata ölçütü: bir turu tek sayıya indirmek' },
      { p: 'Robot her döngüde çizginin konumunu okur: `konum`, −2 ile +2 arasında, sıfır tam orta. Bir turda yüzlerce okuma birikir. Bunları tek sayıya indirmek için karelerinin ortalaması alınır:' },
      { formula: 'hata = (k_1² + k_2² + … + k_n²) / n', where: 'k: konum okuması (sensör aralığı biriminde), n: turdaki okuma sayısı. Kodda kare toplamı `kare`, sayı `adet`' },
      { list: ['**Neden kare?** Artı ile eksi birbirini silmesin diye. Düz ortalama, iki yana eşit savrulan robotu kusursuz gösterirdi.', '**Neden mutlak değer değil?** Kare büyük sapmayı daha ağır cezalandırır. Bir kez 2 birim savrulmak, dört kez 1 birim kaymak kadar kötü sayılır. Çizgiyi kaybettiren büyük sapmadır.', '**Neden bütün tur?** Düzlükte her ayar iyi görünür. Her denemenin aynı virajları görmesi gerekir. Pistteki enine şerit bu yüzden vardır: beş sensörden en az dördü siyah görünce tur bitmiştir.'] },
      { h: 'Kural: dene, tut ya da geri al' },
      { fig: treeFig, caption: 'Bir kazanç için karar ağacı. Dallar bitince sıra öbür kazanca geçer.' },
      { p: 'Kazançlar **sırayla** değişir: önce KP, sonra KD, sonra yine KP. İkisi birlikte değişseydi iyileşmenin hangisinden geldiği bilinemezdi. Her seferinde tek yönde yürüdüğü için bu aramaya **koordinat inişi** denir: hata, KP–KD düzleminde bir arazidir; robot doğu-batı ve kuzey-güney adımlarıyla aşağı iner.' },
      { code: `void siradaki() {
  hangi = 1 - hangi; asama = 0;       // öbür kazanç
  eski = K[hangi];                    // geri dönmek için sakla
  K[hangi] = eski + dK[hangi];        // bir adım artır
}

  bool iyi = hata < enIyi;
  if (iyi) enIyi = hata;
  if (asama < 0) siradaki();
  else if (iyi) { dK[hangi] *= 1.3; siradaki(); }
  else if (asama == 0 && eski > 0) { K[hangi] = max(eski - dK[hangi], 0.0); asama = 1; }
  else { K[hangi] = eski; dK[hangi] *= 0.5; siradaki(); }` },
      { list: ['`hangi = 1 - hangi`: 0 ise 1, 1 ise 0 olur. K[0] KP, K[1] KD’dir.', '`asama`: −1 ilk tur (yalnız ölç), 0 artırma denendi, 1 azaltma denendi.', '`eski`: deneme yaramazsa dönülecek değer. Adımı geri ekleyip çıkarmak yetmez; değer 0’a kırpılmışsa yanlış sonuç verir.', '`dK *= 1.3`: doğru yöndeysen adımlar büyür, uzağa çabuk gidersin.', '`dK *= 0.5`: iki yön de kötüyse çukurun içindesin; adımı küçült, daha ince ara.', '`eski > 0`: KD sıfırken azaltmayı denemek boşa bir tur harcar.'] },
      { h: 'Robot ne buldu?' },
      { fig: plot({ series: [{ pts: OLC.ayar.b18.map((q, i) => [i + 1, q[2]]), label: 'KP = 18’den', color: '#38bdf8' }, { pts: OLC.ayar.b200.map((q, i) => [i + 1, q[2]]), label: 'KP = 200’den', color: '#f59e0b' }], x0: 1, x1: 5, y0: 0, y1: 1.6, xlabel: 'tur', ylabel: 'hata', ticksX: [1, 2, 3, 4, 5] }), caption: 'Ölçülen tur hatası. Turuncu koşuda 2. ve 3. turlar başarısız denemelerdir; hata ancak KD denenince düşer.' },
      { table: { head: ['Tur', 'KP = 18’den: KP / KD', 'hata', 'KP = 200’den: KP / KD', 'hata'], rows: OLC.ayar.b18.map((a, i) => { const b = OLC.ayar.b200[i]; return [String(i + 1), `${a[0]} / ${a[1]}`, fmt(a[2], 3), `${b[0]} / ${b[1]}`, fmt(b[2], 3)]; }) } },
      { p: 'KP = 200’den başlayan robot çizginin iki yanına savruluyordu. KP’yi artırmak da azaltmak da bunu çözmedi, çünkü eksik olan başka bir şeydi: savrulmayı frenleyen D terimi. Robot bunu bilmiyordu; yalnız sırası gelince KD’yi denedi ve hatanın onda birine indiğini gördü. Yöntemin gücü de zayıflığı da buradadır: nedenini anlamaz, sonucu ölçer.' },
      { p: `İki koşu iki ayrı yerde bitti: biri KP = ${OLC.ayar.b18[4][0]}, öbürü KP = ${OLC.ayar.b200[4][0]}. İkincinin hatası daha küçük. Yani ilk koşunun durduğu yer en iyi ayar değildi, yalnız yakın çevresinden iyiydi. Buna **yerel en iyi** denir. Farklı başlangıçlardan birkaç arama yapmak bu tuzağı azaltır.` },
      { p: `Bir uyarı daha: hiç ayar değişmeden atılan iki turun hatası ${fmt(OLC.ayar.bos[0][2], 3)} ve ${fmt(OLC.ayar.bos[1][2], 3)} ölçüldü; aralarında %${fmt(D23_OYNA, 0)} fark var. O hâlde ${fmt(OLC.ayar.b18[3][2], 3)}’den ${fmt(OLC.ayar.b18[4][2], 3)}’e inmek gerçek bir iyileşme sayılmayabilir. Gürültülü ölçümde koşulu \`hata < 0.95 * enIyi\` yapmak robotu şansa inanmaktan korur.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: hangi tur daha iyi?', q: 'A turunda okumalar 2, −1, 0, 1, −2; B turunda 1, 1, 1, 1, 1. Düz ortalama ve kare ortalama hangisini iyi gösterir?', given: ['n = 5'], steps: ['Düz ortalama: A = 0, B = 1. A kusursuz görünür.', `Kare ortalama: A = 10 / 5 = ${fmt(kareOrt(D23_OKU[0]), 0)}, B = 5 / 5 = ${fmt(kareOrt(D23_OKU[1]), 0)}.`, 'A iki yana savruluyor, B hep 1 birim sağda ama sakin.'], result: 'Kare ortalama B’yi seçer; robot çizgiyi A’da kaybetmeye daha yakındır.', verify: [kareOrt(D23_OKU[0]) / kareOrt(D23_OKU[1]), 2, 0.001] } },
      { example: { title: 'Örnek 2: kararları elle yürüt', q: `K = {100, 0}, dK = {40, 200}. Turların hataları sırayla ${D23_H.map((v) => fmt(v)).join('; ')}. Her turda hangi kazançlar denendi, altıncı turda ne denenir?`, given: ['tutunca × 1,3; ikisi de olmayınca × 0,5'], steps: ['1. tur 100/0, hata 0,80: en iyi 0,80. KP artar.', `2. tur ${D23_E.denenen[1].join('/')}, hata 0,95: kötü. Azaltmayı dene: 100 − 40 = 60.`, `3. tur ${D23_E.denenen[2].join('/')}, hata 0,60: iyi. KP = 60 kalır, adımı 40 · 1,3 = 52. Sıra KD’de.`, `4. tur ${D23_E.denenen[3].join('/')}, hata 0,30: iyi. KD adımı 260. Sıra KP’de: 60 + 52 = 112.`, `5. tur ${D23_E.denenen[4].join('/')}, hata 0,35: kötü (en iyi 0,30). Azaltmayı dene: 60 − 52 = 8.`], result: `Altıncı turda KP = ${D23_E.sonraki[0]}, KD = ${D23_E.sonraki[1]} denenir.`, verify: [D23_E.sonraki[0] + D23_E.sonraki[1], 208, 0.001] } },
      { example: { title: 'Örnek 3: ince ayar ne kadar sürer?', q: `KP’nin adımını 20’den 1’in altına indirmek için kaç başarısız deneme gerekir? Her başarısızlık iki tur (artır, azalt), bir tur ${n1(OLC.ayar.tur)} s ise kaç dakika eder?`, given: ['her başarısızlıkta adım × 0,5'], steps: [`20 · 0,5ⁿ < 1 → 2ⁿ > 20 → n = ${D23_N} (2⁴ = 16 yetmez, 2⁵ = 32 yeter).`, `${D23_N} · 2 = ${2 * D23_N} tur.`, `${2 * D23_N} · ${n1(OLC.ayar.tur)} ≈ ${fmt(2 * D23_N * OLC.ayar.tur, 0)} s ≈ ${n1((2 * D23_N * OLC.ayar.tur) / 60)} dakika. KD için de aynısı gerekir.`], result: `Yalnız KP için ≈ ${n1((2 * D23_N * OLC.ayar.tur) / 60)} dakika. İlk birkaç tur işin çoğunu yapar; gerisi ince ayardır.`, verify: [20 * 0.5 ** D23_N, 0.625, 0.001] } },
      { box: 'mistake', text: 'Denemeyi süreyle ölçmek: “7 saniye sür, hatayı hesapla”. Bir deneme düzlüğe, öbürü viraja denk gelir. Robot kazancı değil pistin şeklini karşılaştırır ve rastgele kararlar verir.' },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Çok büyük KP robotu titretir, çizgiyi kaybettirebilir. Gerçekte kazançlara bir üst sınır koy; robot kendine zarar verecek bir ayarı denemesin.', 'Pil denemeler sürerken boşalır. Son turlar daha yavaş, hatası da daha küçük çıkabilir. Dolu pille başla ya da pil gerilimini de kaydet.', 'D terimindeki `d`, art arda iki okumanın farkıdır. Bu yüzden KD’nin etkisi döngü süresine bağlıdır: delay(10)’u değiştirirsen eski KD aynı işi yapmaz, yeniden aramak gerekir.', 'Bulunan kazançlar o pist ve o hız içindir. Hız değişince yeniden aranır.'] },
      { recap: ['Hata ölçütü: konumun karesinin tur ortalaması. Küçükse iyi.', 'Her deneme aynı pist parçasını görür: tam tur.', 'Kazançlar sırayla denenir: artır, olmazsa azalt, o da olmazsa eski değere dön.', 'İyi denemede adım × 1,3, iki yön de kötüyse × 0,5.', 'Sonuç yerel bir en iyidir; ölçüm oynamasından küçük iyileşmelere güvenme.'] },
      { check: [{ q: 'Üç kazancı (KP, KI, KD) olan bir robotta her kazanca en çok kaç tur harcanır, bir tam sıra en çok kaç tur sürer?', a: 'Kazanç başına en çok iki tur (artır, azalt). Üç kazanç için en çok altı tur.' }, { q: 'enIyi neden yalnız `iyi` iken güncelleniyor?', a: 'En küçük hatayı tutar. Kötü denemeyi de yazsaydı bir sonraki tur kötü bir değerle karşılaştırılır, kötü ayarlar “iyi” sayılırdı.' }, { q: 'Büyütme katsayısı 1,3 yerine 3 olsaydı ne olurdu?', a: 'Adımlar çabuk büyür, robot iyi bölgenin üstünden atlar ve çok büyük kazançları dener. Sonra yarılamalarla geri dönmesi uzun sürer.' }, { q: 'Hata ölçütüne tur süresini de katsaydın ne kazanırdın?', a: 'Yavaş ama düzgün gitmek artık en iyi sayılmaz. Hızı da kazanç gibi arayabilirsin: robot hız ile düzgünlük arasında bir denge bulur.' }] },
    ],
};
