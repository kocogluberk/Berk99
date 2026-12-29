// Elektrikçinin El Kitabı — Üç faz, motorlar ve kumanda
import { svg, wire, dot, text, small, mcb, contactNO, contactNC, push, coil, thermal, motor, lamp } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const SQ3 = Math.sqrt(3);
// test sorusu: doğru şık istenen sıraya yerleştirilir
const soru = (a, q, dogru, yanlis, why) => ({ q, o: [...yanlis.slice(0, a), dogru, ...yanlis.slice(a)], a, why });

// ---------------------------------------------------------------- hesaplanan değerler
// Senkron devir: n = 60·f / p (p: kutup çifti)
const NS = [1, 2, 3, 4].map((p) => (60 * 50) / p);

// Dengesiz yükte nötr akımı (omik yükler, 120° aralıklı)
const NA = 10, NB = 6, NC = 4;
const IN_N = Math.sqrt(NA * NA + NB * NB + NC * NC - NA * NB - NB * NC - NC * NA);
// Dengeli ısıtıcı: 3 × 2 kW
const HEAT_P = 2000;
const HEAT_IY = HEAT_P / 230;
const HEAT_IL = (3 * HEAT_P) / (SQ3 * 400);

// Kayma örneği
const SL_N = 1450, SL_NS = 1500;
const SL_S = ((SL_NS - SL_N) / SL_NS) * 100;
const SL_F2 = (SL_S / 100) * 50;

// Etiketten akım: 7,5 kW, 400 V, cos φ 0,82, η %90,4
const E1 = { P: 7.5, U: 400, cos: 0.82, eta: 0.904 };
const E1_PIN = E1.P / E1.eta;
const E1_I = (E1.P * 1000) / (SQ3 * E1.U * E1.cos * E1.eta);
const E1_I230 = (E1.P * 1000) / (SQ3 * 230 * E1.cos * E1.eta);
const E1_M = (9550 * E1.P) / 1455;

// Termik ayarı: 15 kW, 400 V Δ, In 28,5 A
const T_IN = 28.5;
const T_IY = T_IN / SQ3;

// Kablo ve koruma: 11 kW, cos 0,84, η 0,89, 35 m
const K = { P: 11, cos: 0.84, eta: 0.89, L: 35, ka: 7, cosA: 0.4 };
const K_I = (K.P * 1000) / (SQ3 * 400 * K.cos * K.eta);
const K_IA = K.ka * K_I;
const dU3 = (I, L, cos, S) => ((SQ3 * I * L * cos) / (56 * S * 400)) * 100;
const K_DU25 = dU3(K_I, K.L, K.cos, 2.5);
const K_DU4 = dU3(K_I, K.L, K.cos, 4);
const K_DUA25 = dU3(K_IA, K.L, K.cosA, 2.5);
const K_DUA4 = dU3(K_IA, K.L, K.cosA, 4);

// Yönetmelikte motor için toplam sınır (yapı bağlantı kutusundan motora)
const DU_M = 3;

// Yol verme akımları (In katı)
const DOL_K = 7;
const YD_K = DOL_K / 3;

// Kompanzasyon: 50 kW, cos 0,75 → 0,99 (50 kVA üstünde endüktif oran %20'nin altında kalmalı)
const C = { P: 50, c1: 0.75, c2: 0.99 };
const tan = (c) => Math.tan(Math.acos(c));
const C_T1 = tan(C.c1), C_T2 = tan(C.c2);
const C_Q = C.P * (C_T1 - C_T2);
const C_QS = Math.ceil(C_Q / 5) * 5;
const C_S1 = C.P / C.c1, C_S2 = C.P / C.c2;
const C_I1 = (C_S1 * 1000) / (SQ3 * 400), C_I2 = (C_S2 * 1000) / (SQ3 * 400);
const C_IC = (C_QS * 1000) / (SQ3 * 400);
const C_R1 = C_T1 * 100; // reaktif / aktif oranı, %
const C_R2 = ((C.P * C_T1 - C_QS) / C.P) * 100;
const C_R95 = tan(0.95) * 100;
const C_UF = (C_QS * 1000) / (3 * 2 * Math.PI * 50 * 400 * 400) * 1e6;

// Yıldız-üçgen malzeme seçimi: K1, K3 ve termik sargı akımını, K2 (yıldız) hat akımının üçte birini taşır
const AC3 = [9, 12, 18, 25, 32, 40, 50, 65, 80, 95, 115, 150];
const acSec = (i) => AC3.find((s) => s >= i) ?? null;
const ydSec = (In) => ({ faz: In / SQ3, y: In / 3, k13: acSec(In / SQ3), k2: acSec(In / 3) });
const YD = ydSec(T_IN);

// Üç fazlı motoru tek fazda çalıştırma: kondansatör başlangıç değeri (µF/kW, 230 V)
const UF_KW = 70;

// Test sorularının sayıları
const q1 = 5500 / (SQ3 * 400 * 0.85 * 0.88);
const q2 = dU3(15, 50, 0.85, 2.5);

// ---------------------------------------------------------------- şekil yardımcıları
/** Üç kutuplu ana kontak grubu (mekanik bağlantı kesik çizgi). */
const no3 = (xs, y) => xs.map((x) => contactNO(x, y)).join('') + `<path class="sk-s hb-dash" d="M${xs[0] - 5} ${y + 20} H${xs[xs.length - 1] - 5}"/>`;
const mcb3 = (xs, y) => xs.map((x) => mcb(x, y)).join('') + `<path class="sk-s hb-dash" d="M${xs[0] - 5} ${y + 26} H${xs[xs.length - 1] - 5}"/>`;
const th3 = (xs, y) => xs.map((x) => thermal(x, y)).join('') + xs.slice(1).map((x, i) => `<path class="sk-s hb-dash" d="M${xs[i] + 9} ${y + 20} H${x - 9}"/>`).join('');
const bus = (x0, x1, ys = [18, 30, 42]) =>
  ['L1', 'L2', 'L3'].map((k, i) => wire(k, [[x0, ys[i]], [x1, ys[i]]]) + small(x0 - 4, ys[i] + 3, k, 'end')).join('');
/** Motoru üç faz iletkeniyle besler (termik altından). */
const toMotor = (y0, cx, cy) =>
  wire('L1', [[cx - 40, y0], [cx - 40, y0 + 12], [cx - 8, y0 + 12], [cx - 8, cy - 16]]) +
  wire('L2', [[cx, y0], [cx, cy - 18]]) +
  wire('L3', [[cx + 40, y0], [cx + 40, y0 + 12], [cx + 8, y0 + 12], [cx + 8, cy - 16]]) +
  motor(cx, cy);

// Şekil 1: üç faz gerilimleri
const FIG_SINE = plot({
  series: [
    { fn: (x) => 325 * Math.sin((x * Math.PI) / 180), label: 'L1' },
    { fn: (x) => 325 * Math.sin(((x - 120) * Math.PI) / 180), label: 'L2' },
    { fn: (x) => 325 * Math.sin(((x - 240) * Math.PI) / 180), label: 'L3' },
  ],
  x0: 0, x1: 360, y0: -400, y1: 400,
  ticksX: [0, 90, 180, 270, 360], ticksY: [-325, 0, 325],
  vlines: [{ x: 120, label: '120°' }, { x: 240, label: '240°' }],
  xlabel: 'açı (derece) — bir periyot 20 ms', ylabel: 'gerilim (V)', w: 440, h: 210,
});

// Şekil 2: moment ve akım — devir
const FIG_TORQUE = plot({
  series: [
    { pts: [[0, 2.2], [15, 2.0], [30, 1.85], [45, 1.9], [60, 2.1], [72, 2.5], [82, 2.8], [88, 2.55], [93, 1.7], [96.7, 1], [100, 0]], label: 'moment M/Mn' },
    { pts: [[0, 7], [30, 6.8], [60, 6.3], [80, 5.3], [88, 4.4], [93, 3], [96.7, 1], [100, 0.35]], label: 'akım I/In' },
  ],
  x0: 0, x1: 100, y0: 0, y1: 8, ticksX: [0, 20, 40, 60, 80, 100], ticksY: [0, 1, 2, 4, 6, 8],
  marks: [{ x: 96.7, y: 1 }, { x: 82, y: 2.8, label: 'devrilme' }, { x: 0, y: 7, label: 'kalkış akımı ~7 In' }],
  xlabel: 'devir (senkron devrin %’si)', ylabel: 'In / Mn katı', w: 440, h: 220,
}).replace(/<text x="([\d.]+)" y="([\d.]+)" class="fig-mlbl">devrilme/, (_, x, y) => `<text x="${x - 14}" y="${y - 4}" text-anchor="end" class="fig-mlbl">devrilme`);

// Şekil 3: klemens kutusu yıldız / üçgen
function kbox(x0, title, star) {
  const xs = [x0 + 35, x0 + 85, x0 + 135];
  const top = ['W2', 'U2', 'V2'];
  const bot = ['U1', 'V1', 'W1'];
  let s = `<rect class="sk-s" x="${x0}" y="34" width="170" height="116" rx="6"/>` + text(x0 + 85, 22, title);
  if (star) s += `<rect class="hb-term" x="${xs[0] - 8}" y="60" width="${xs[2] - xs[0] + 16}" height="10" rx="3"/>`;
  else s += xs.map((x) => `<rect class="hb-term" x="${x - 5}" y="62" width="10" height="56" rx="3"/>`).join('');
  s += xs.map((x, i) => `<circle class="sk-s" cx="${x}" cy="65" r="6"/>${small(x, 50, top[i])}`).join('');
  s += xs.map((x, i) => `<circle class="sk-s" cx="${x}" cy="115" r="6"/>${small(x + 10, 133, bot[i], 'start')}`).join('');
  s += ['L1', 'L2', 'L3'].map((k, i) => wire(k, [[xs[i], 190], [xs[i], 121]]) + small(xs[i], 202, k)).join('');
  s += small(x0 + 85, 222, star ? 'köprü: W2–U2–V2' : 'köprü: U1–W2, V1–U2, W1–V2');
  return s;
}
const FIG_KBOX = svg(kbox(30, 'Yıldız (Y)', true) + kbox(260, 'Üçgen (Δ)', false), 460, 232);

// Şekil 4: start-stop ana devre
const FIG_SS_MAIN = svg(
  bus(30, 330) +
    [60, 100, 140].map((x, i) => wire(['L1', 'L2', 'L3'][i], [[x, [18, 30, 42][i]], [x, 60]]) + dot(x, [18, 30, 42][i])).join('') +
    mcb3([60, 100, 140], 60) + small(152, 90, 'Q1 sigorta', 'start') +
    ['L1', 'L2', 'L3'].map((k, i) => wire(k, [[60 + 40 * i, 110], [60 + 40 * i, 125]])).join('') +
    no3([60, 100, 140], 125) + small(152, 149, 'K1 (1-2, 3-4, 5-6)', 'start') +
    ['L1', 'L2', 'L3'].map((k, i) => wire(k, [[60 + 40 * i, 165], [60 + 40 * i, 180]])).join('') +
    th3([60, 100, 140], 180) + small(156, 204, 'F2 termik', 'start') +
    toMotor(220, 100, 266) + small(124, 262, 'U1-V1-W1', 'start') +
    wire('PE', [[30, 298], [100, 298], [100, 284]]) + small(26, 301, 'PE', 'end'),
  360, 310,
);

// Şekil 5: start-stop kumanda devresi (mühürleme)
const FIG_SS_CTL = svg(
  wire('L1', [[40, 18], [100, 18]]) + small(36, 21, 'L1', 'end') +
    wire('ctl', [[100, 18], [100, 28]]) + mcb(100, 28) + small(114, 58, 'F3 kumanda sig.', 'start') +
    wire('ctl', [[100, 78], [100, 90]]) + contactNC(100, 90) + small(116, 114, 'F2 95-96', 'start') +
    wire('ctl', [[100, 130], [100, 140]]) + push(100, 140, '', true) + small(116, 164, 'S0 durdur', 'start') +
    wire('ctl', [[100, 180], [100, 190]]) + wire('ctl', [[100, 185], [200, 185], [200, 190]]) + dot(100, 185) +
    push(100, 190) + small(116, 214, 'S1 başlat', 'start') +
    contactNO(200, 190) + small(212, 214, 'K1 13-14', 'start') +
    wire('ctl', [[200, 230], [200, 254]]) + wire('ctl', [[200, 240], [100, 240]]) + dot(100, 240) + dot(200, 240) +
    wire('ctl', [[100, 230], [100, 245]]) + coil(100, 245) + small(118, 269, 'K1', 'start') +
    small(86, 256, 'A1', 'end') + small(86, 283, 'A2', 'end') +
    lamp(200, 265) + small(216, 268, 'H1 çalışıyor', 'start') +
    wire('ctl', [[200, 276], [200, 300]]) + wire('ctl', [[100, 285], [100, 300]]) +
    wire('N', [[40, 300], [200, 300]]) + dot(100, 300) + small(36, 303, 'N', 'end'),
  360, 312,
);

// Şekil 6: ileri-geri ana devre
const FIG_FR_MAIN = svg(
  bus(30, 320) +
    [60, 100, 140].map((x, i) => wire(['L1', 'L2', 'L3'][i], [[x, [18, 30, 42][i]], [x, 54]]) + dot(x, [18, 30, 42][i])).join('') +
    mcb3([60, 100, 140], 54) + small(150, 84, 'Q1', 'start') +
    wire('L1', [[60, 104], [60, 150]]) + wire('L2', [[100, 104], [100, 150]]) + wire('L3', [[140, 104], [140, 150]]) +
    wire('L1', [[60, 118], [280, 118], [280, 150]]) + dot(60, 118) +
    wire('L2', [[100, 128], [240, 128], [240, 150]]) + dot(100, 128) +
    wire('L3', [[140, 138], [200, 138], [200, 150]]) + dot(140, 138) +
    no3([60, 100, 140], 150) + small(150, 174, 'K1', 'start') +
    no3([200, 240, 280], 150) + small(290, 174, 'K2', 'start') + small(240, 112, 'L1 ↔ L3 yer değişir') +
    wire('L1', [[60, 190], [60, 240]]) + wire('L2', [[100, 190], [100, 240]]) + wire('L3', [[140, 190], [140, 240]]) +
    wire('L3', [[200, 190], [200, 205], [60, 205]]) + dot(60, 205) +
    wire('L2', [[240, 190], [240, 215], [100, 215]]) + dot(100, 215) +
    wire('L1', [[280, 190], [280, 225], [140, 225]]) + dot(140, 225) +
    th3([60, 100, 140], 240) + small(156, 264, 'F2', 'start') +
    toMotor(280, 100, 326),
  340, 356,
);

// Şekil 7: ileri-geri kumanda (elektriksel kilitleme)
const FIG_FR_CTL = svg(
  wire('L1', [[30, 18], [70, 18]]) + small(26, 21, 'L1', 'end') +
    wire('ctl', [[70, 18], [70, 26]]) + mcb(70, 26) + small(84, 56, 'F3', 'start') +
    wire('ctl', [[70, 76], [70, 86]]) + contactNC(70, 86) + small(84, 110, 'F2 95-96', 'start') +
    wire('ctl', [[70, 126], [70, 136]]) + push(70, 136, '', true) + small(84, 160, 'S0 durdur', 'start') +
    wire('ctl', [[70, 176], [70, 190]]) + wire('ctl', [[70, 184], [330, 184], [330, 190]]) + wire('ctl', [[150, 184], [150, 190]]) + wire('ctl', [[250, 184], [250, 190]]) +
    dot(70, 184) + dot(150, 184) + dot(250, 184) +
    [[70, 150, 'S1 ileri', 'K1', 'K2', 'K1'], [250, 330, 'S2 geri', 'K2', 'K1', 'K2']]
      .map(
        ([x, xp, sl, hold, lock, cl]) =>
          push(x, 190) + small(x + 14, 214, sl, 'start') + contactNO(xp, 190) + small(xp + 12, 214, `${hold} 13-14`, 'start') +
          wire('ctl', [[xp, 230], [xp, 240], [x, 240]]) + dot(x, 240) + wire('ctl', [[x, 230], [x, 250]]) +
          contactNC(x, 250) + small(x + 14, 274, `${lock} 21-22 kilit`, 'start') + wire('ctl', [[x, 290], [x, 300]]) +
          coil(x, 300) + small(x + 18, 324, cl, 'start') + wire('ctl', [[x, 340], [x, 352]]),
      )
      .join('') +
    wire('N', [[30, 352], [250, 352]]) + dot(70, 352) + small(26, 355, 'N', 'end'),
  420, 364,
);

// Şekil 8: yıldız-üçgen ana devre
const FIG_YD_MAIN = svg(
  bus(30, 460) +
    [60, 100, 140].map((x, i) => wire(['L1', 'L2', 'L3'][i], [[x, [18, 30, 42][i]], [x, 54]]) + dot(x, [18, 30, 42][i])).join('') +
    mcb3([60, 100, 140], 54) + small(150, 84, 'Q1', 'start') +
    wire('L1', [[60, 104], [60, 150]]) + wire('L2', [[100, 104], [100, 150]]) + wire('L3', [[140, 104], [140, 150]]) +
    wire('L3', [[140, 112], [300, 112], [300, 150]]) + dot(140, 112) +
    wire('L2', [[100, 122], [260, 122], [260, 150]]) + dot(100, 122) +
    wire('L1', [[60, 132], [220, 132], [220, 150]]) + dot(60, 132) +
    no3([60, 100, 140], 150) + small(150, 174, 'K1 ana', 'start') +
    no3([220, 260, 300], 150) + small(310, 174, 'K3 üçgen', 'start') +
    ['L1', 'L2', 'L3'].map((k, i) => wire(k, [[60 + 40 * i, 190], [60 + 40 * i, 200]])).join('') +
    th3([60, 100, 140], 200) + small(156, 224, 'F2 (In/√3)', 'start') +
    ['L1', 'L2', 'L3'].map((k, i) => wire(k, [[60 + 40 * i, 240], [60 + 40 * i, 262]])).join('') +
    [['U1', 'U2'], ['V1', 'V2'], ['W1', 'W2']].map(([a, b], i) => `<rect class="sk-s" x="${53 + 40 * i}" y="262" width="14" height="40" rx="2"/>${small(69 + 40 * i, 260, a, 'start')}${small(69 + 40 * i, 314, b, 'start')}`).join('') +
    `<rect class="sk-s hb-dash" x="40" y="250" width="124" height="70" rx="6"/>` +
    wire('L1', [[140, 302], [140, 330], [380, 330], [380, 300]]) +
    wire('L3', [[100, 302], [100, 345], [410, 345], [410, 300]]) +
    wire('L2', [[60, 302], [60, 360], [440, 360], [440, 300]]) +
    wire('L1', [[220, 190], [220, 330]]) + dot(220, 330) +
    wire('L2', [[260, 190], [260, 360]]) + dot(260, 360) +
    wire('L3', [[300, 190], [300, 345]]) + dot(300, 345) +
    no3([380, 410, 440], 260) + wire('any', [[380, 260], [380, 254], [440, 254], [440, 260]]) + wire('any', [[410, 254], [410, 260]]) +
    dot(410, 254) + small(410, 244, 'K2 yıldız'),
  480, 392,
);

// Şekil 9: yıldız-üçgen kumanda
const FIG_YD_CTL = svg(
  wire('L1', [[20, 18], [50, 18]]) + small(16, 21, 'L1', 'end') +
    wire('ctl', [[50, 18], [50, 26]]) + mcb(50, 26) + small(64, 56, 'F3', 'start') +
    wire('ctl', [[50, 76], [50, 86]]) + contactNC(50, 86) + small(64, 110, 'F2 95-96', 'start') +
    wire('ctl', [[50, 126], [50, 136]]) + push(50, 136, '', true) + small(64, 160, 'S0', 'start') +
    wire('ctl', [[50, 176], [50, 186]]) + wire('ctl', [[50, 181], [130, 181], [130, 186]]) + dot(50, 181) +
    push(50, 186) + small(64, 210, 'S1', 'start') + contactNO(130, 186) + small(142, 210, 'K1 13-14', 'start') +
    wire('ctl', [[130, 226], [130, 236], [50, 236]]) + dot(50, 236) + wire('ctl', [[50, 226], [50, 350]]) +
    wire('ctl', [[50, 245], [350, 245], [350, 255]]) + dot(50, 245) + dot(150, 245) + dot(250, 245) +
    wire('ctl', [[150, 245], [150, 350]]) + wire('ctl', [[250, 245], [250, 255]]) +
    contactNC(250, 255) + small(264, 279, 'KT 15-16 (t)', 'start') + wire('ctl', [[250, 295], [250, 300]]) +
    contactNC(250, 300) + small(264, 324, 'K3 21-22', 'start') + wire('ctl', [[250, 340], [250, 350]]) +
    contactNO(350, 255) + small(362, 279, 'KT 15-18 (t)', 'start') + wire('ctl', [[350, 295], [350, 300]]) +
    contactNC(350, 300) + small(364, 324, 'K2 21-22', 'start') + wire('ctl', [[350, 340], [350, 350]]) +
    coil(50, 350) + small(68, 374, 'K1 ana', 'start') +
    coil(150, 350) + small(168, 374, 'KT zaman', 'start') +
    coil(250, 350) + small(268, 374, 'K2 Y', 'start') +
    coil(350, 350) + small(368, 374, 'K3 Δ', 'start') +
    [50, 150, 250, 350].map((x) => wire('ctl', [[x, 390], [x, 405]]) + (x < 350 ? dot(x, 405) : '')).join('') +
    wire('N', [[20, 405], [350, 405]]) + small(16, 408, 'N', 'end'),
  460, 418,
);

// Depo dolduran pompa: seçici şalter (el-0-otomatik), şamandıra, kuru çalışma koruması
const FIG_HOA = svg(
  wire('L1', [[30, 18], [90, 18]]) + small(26, 21, 'L1', 'end') +
    wire('ctl', [[90, 18], [90, 26]]) + mcb(90, 26) + small(104, 56, 'F3', 'start') +
    wire('ctl', [[90, 76], [90, 90]]) + dot(90, 82) + contactNC(90, 90) + small(104, 114, 'F2 95-96', 'start') +
    wire('ctl', [[90, 130], [90, 138]]) + push(90, 138, '', true) + small(104, 162, 'S0 acil stop', 'start') +
    wire('ctl', [[90, 178], [90, 194]]) + wire('ctl', [[90, 186], [230, 186], [230, 194]]) + dot(90, 186) +
    contactNO(90, 194) + small(104, 218, 'SA: el', 'start') +
    contactNO(230, 194) + small(244, 218, 'SA: otomatik', 'start') +
    wire('ctl', [[230, 234], [230, 242]]) + contactNO(230, 242) + small(244, 266, 'B1 depo şamandırası', 'start') +
    wire('ctl', [[90, 234], [90, 300]]) + wire('ctl', [[230, 282], [230, 290], [90, 290]]) + dot(90, 290) +
    contactNO(90, 300) + small(104, 324, 'B2 kuyuda su var', 'start') +
    wire('ctl', [[90, 340], [90, 356]]) + wire('ctl', [[90, 348], [190, 348], [190, 365]]) + dot(90, 348) +
    coil(90, 356) + small(108, 380, 'K1 pompa', 'start') +
    lamp(190, 376) + small(206, 379, 'H1 çalışıyor', 'start') +
    wire('ctl', [[90, 82], [370, 82], [370, 90]]) + contactNO(370, 90) + small(384, 114, 'F2 97-98', 'start') +
    wire('ctl', [[370, 130], [370, 365]]) + lamp(370, 376) + small(386, 379, 'H2 arıza', 'start') +
    wire('ctl', [[90, 396], [90, 408]]) + wire('ctl', [[190, 387], [190, 408]]) + wire('ctl', [[370, 387], [370, 408]]) +
    wire('N', [[30, 408], [370, 408]]) + dot(90, 408) + dot(190, 408) + small(26, 411, 'N', 'end'),
  460, 420,
);

// Şekil 10: frekans konvertörü bağlantısı
const FIG_VFD = svg(
  ['L1', 'L2', 'L3'].map((k, i) => wire(k, [[30, 60 + 12 * i], [90, 60 + 12 * i]]) + wire(k, [[130, 60 + 12 * i], [200, 60 + 12 * i]]) + small(26, 63 + 12 * i, k, 'end')).join('') +
    wire('PE', [[30, 108], [440, 108], [440, 90]]) + small(26, 111, 'PE', 'end') +
    `<rect class="sk-s" x="90" y="50" width="40" height="44" rx="3"/>` + small(110, 44, 'sigorta') + small(110, 128, 'gerekirse B tipi RCD') +
    `<rect class="sk-s" x="200" y="40" width="90" height="60" rx="5"/>` + text(245, 66, 'VFD') + small(245, 84, 'L1-L3 → U-V-W') +
    ['U', 'V', 'W'].map((k, i) => wire('any', [[290, 60 + 12 * i], [422 + (i === 1 ? -2 : 0), 60 + 12 * i]])).join('') +
    `<rect class="sk-s hb-dash" x="318" y="52" width="80" height="40" rx="8"/>` + small(358, 44, 'blendajlı kablo') +
    wire('PE', [[322, 92], [322, 108]]) + wire('PE', [[394, 92], [394, 108]]) + dot(322, 108) + dot(394, 108) +
    small(320, 128, '360° kelepçe') + small(400, 128, '360° kelepçe') +
    motor(440, 72) + small(245, 150, 'kısa ve ayrı güzergâh: kumanda ve veri kablolarından en az 20–30 cm uzak'),
  480, 160,
);

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'uc-faz-pratik',
      title: 'Üç fazlı sistem: sahada bilmen gerekenler',
      blocks: [
        { p: 'Türkiye’de alçak gerilim dağıtımı **230/400 V, 50 Hz** üç fazlı dört (TN-S’te beş) iletkenli sistemdir. Üç faz iletkeni (L1, L2, L3) birbirine göre 120° kaydırılmış sinüs gerilimleri taşır; nötr (N) yıldız noktasından gelir. Bir faz ile nötr arasında **230 V** (faz gerilimi), iki faz arasında **400 V** (fazlar arası, hat gerilimi) ölçersin. Aradaki oran √3 ≈ 1,73’tür: 230 × 1,73 ≈ 400.' },
        { p: 'Neden üç faz? Çünkü aynı bakır kesitiyle tek faza göre çok daha fazla güç taşınır, üç fazlı yük şebekeden düzgün (titreşimsiz) güç çeker ve en önemlisi üç faz kendiliğinden **döner manyetik alan** üretir. Asenkron motorun bu kadar basit, sağlam ve ucuz olmasının sırrı budur: motorun içinde ne fırça vardır ne de kollektör.' },
        { fig: FIG_SINE, caption: 'Üç faz gerilimleri: her biri 325 V tepe değerli (230 V etkin) sinüs; aralarında 120° (6,67 ms) kayma var. Herhangi bir anda üçünün toplamı sıfırdır.' },
        { h: 'Faz sırası' },
        { p: 'Fazların tepe değere hangi sırayla ulaştığına **faz sırası** (döner alan yönü) denir. L1→L2→L3 sırası “sağ döner alan” kabul edilir ve motor klemensinde U1-V1-W1’e L1-L2-L3 bağlanınca motor mil ucundan bakıldığında saat yönünde döner. Faz sırası ölçü aletiyle (faz sırası göstergesi ya da çoğu tesisat test cihazının faz sırası fonksiyonu) kontrol edilir. Pano yenilemesi, sayaç değişimi ya da dağıtım şirketinin şebeke çalışmasından sonra faz sırası değişebilir; bu yüzden pompa, fan, kompresör gibi yönü önemli motorları devreye almadan önce **her seferinde** kontrol et.' },
        { box: 'warn', title: 'Yanlış yön pahalıya patlar', text: 'Vidalı kompresör, bazı pompa tipleri, yürüyen merdiven, vinç ve konveyörler ters dönerse birkaç saniyede hasar görür ya da insanı yaralar. Böyle makinelerde çoğu zaman pano içinde **faz sırası rölesi** bulunur; ters sıra algılanırsa kumandayı açmaz. Bu röleyi “çalışmıyor” diye köprüleme, fazları doğru sıraya getir.' },
        { h: 'Dengeli ve dengesiz yük' },
        { p: 'Üç fazın akımları eşit ve aralarındaki açılar 120° ise yük **dengelidir**; bu durumda nötrden akım geçmez. Üç fazlı motor, üç fazlı ısıtıcı ve fırın gibi yükler kendiliğinden dengelidir. Konut ve ofislerde ise yükler tek fazlıdır; linyeleri fazlara dağıtırken her fazın toplam yükünü birbirine yakın tutmaya çalışırsın (bkz. **Dağıtım panosu** bölümündeki faz dengeleme). Dengesiz yükte nötr, fazların vektörel farkını taşır. Doğrusal olmayan yüklerde (LED sürücüler, bilgisayar güç kaynakları, inverterler) üçüncü harmonik akımları nötrde toplanır; nötr akımı faz akımını bile aşabilir. Bu yüzden üç fazlı hatta nötr kesitini faz kesitinden küçük seçmek ancak yük doğrusal ve dengeliyse düşünülür.' },
        {
          table: {
            head: ['Büyüklük', 'Yıldız (Y) bağlı yük', 'Üçgen (Δ) bağlı yük'],
            rows: [
              ['Yük elemanının gerilimi', 'U faz = U / √3 (400 V şebekede 230 V)', 'U faz = U (400 V)'],
              ['Hat akımı ile eleman akımı', 'I hat = I eleman', 'I hat = √3 × I eleman'],
              ['Toplam güç (dengeli)', 'P = √3 · U · I · cos φ', 'P = √3 · U · I · cos φ'],
              ['Nötr gerekir mi?', 'Dengesiz yükte evet', 'Hayır (nötr yok)'],
              ['Aynı elemanlarla güç', '1 birim', '3 birim (her eleman √3 kat gerilim görür)'],
            ],
          },
        },
        { formula: 'P = √3 · U · I · cos φ     I = P / (√3 · U · cos φ)', where: 'U: fazlar arası gerilim (400 V), I: hat akımı (A), cos φ: güç katsayısı. Dengeli üç faz yükte geçerlidir; tek fazda P = U · I · cos φ (U = 230 V).' },
        {
          example: {
            title: 'Dengeli ve dengesiz yükte akımlar',
            q: `(a) Her biri 230 V’luk ${fmt(HEAT_P / 1000, 0)} kW’lık üç ısıtıcı rezistans yıldız bağlanıyor; faz akımı ve nötr akımı ne olur? Aynı güçte 400 V’luk üç rezistans üçgen bağlansa hat akımı ne olur? (b) Omik yüklü bir dairede faz akımları ${NA}, ${NB} ve ${NC} A; nötr akımı yaklaşık ne kadar?`,
            given: ['230/400 V', 'omik yük (cos φ = 1)'],
            steps: [
              `Yıldız: her rezistans 230 V görür → I = ${HEAT_P} / 230 = **${fmt(HEAT_IY)} A**. Yük dengeli olduğundan nötr akımı ≈ 0 A.`,
              `Üçgen: toplam güç ${fmt((3 * HEAT_P) / 1000, 0)} kW → I hat = ${3 * HEAT_P} / (1,732 × 400) = **${fmt(HEAT_IL)} A**. Güç aynı olduğu için hat akımı da yaklaşık aynıdır; yalnız nötr kullanılmaz.`,
              `Dengesiz omik yükte: I N = √(I1² + I2² + I3² − I1·I2 − I2·I3 − I3·I1) = √(${NA * NA} + ${NB * NB} + ${NC * NC} − ${NA * NB} − ${NB * NC} − ${NC * NA}) = **${fmt(IN_N)} A**.`,
            ],
            result: `Dengeli yükte nötr boşta kalır; ${NA}/${NB}/${NC} A dengesizlikte nötr ≈ ${fmt(IN_N)} A taşır (en büyük faz akımından küçük, ama sıfır değil).`,
          },
        },
        { box: 'mistake', title: 'Nötrü ortak kullanmak', text: 'İki ayrı linyenin nötrlerini buatta birleştirmek ya da üç fazlı bir linyenin nötrünü başka linyeye vermek, kaçak akım rölesinin (RCD) anlamsız açmasına ve nötr aşırı yüklenmesine yol açar. Her linyenin nötrü kendi fazıyla aynı RCD’den geçer ve kendi klemensine bağlanır.' },
        { box: 'tip', text: 'Üç fazlı bir prize ya da makineye enerji vermeden önce multimetreyle **altı ölçüm** yap: L1-L2, L2-L3, L3-L1 (≈ 400 V) ve L1-N, L2-N, L3-N (≈ 230 V). Bir faz-nötr değeri 230 V’tan çok saparsa nötr bağlantısını, fazlar arası değerlerden biri düşükse sigorta ya da kontak arızasını düşün.' },
      ],
    },
    {
      id: 'asenkron',
      title: 'Asenkron motor nasıl çalışır?',
      blocks: [
        { p: 'Sahada karşına çıkan motorların büyük çoğunluğu **üç fazlı sincap kafesli asenkron motordur**: pompa, fan, kompresör, konveyör, tezgâh motorları. Statorda (duran kısım) üç faz sargısı, rotorda (dönen kısım) kısa devre edilmiş alüminyum ya da bakır çubuklardan oluşan bir “kafes” vardır.' },
        { steps: [
          'Üç faz sargısına uygulanan, 120° kaydırılmış akımlar statorda sabit büyüklükte ve sabit hızla dönen bir manyetik alan oluşturur (**döner alan**).',
          'Döner alan rotor çubuklarını keser; çubuklarda gerilim indüklenir ve kafes kısa devre olduğu için büyük akımlar dolaşır.',
          'Rotor akımları ile döner alan etkileşir ve rotoru alanın yönünde döndüren bir moment oluşur.',
          'Rotor hiçbir zaman alanla tam aynı hıza ulaşamaz; ulaşsaydı çubuklar alanı kesmez, akım ve moment oluşmazdı. Aradaki hız farkına **kayma** denir. “Asenkron” (eşzamansız) adı buradan gelir.',
        ] },
        { formula: 'n<sub>s</sub> = 60 · f / p     s = (n<sub>s</sub> − n) / n<sub>s</sub>', where: 'n s: senkron devir (d/d), f: şebeke frekansı (50 Hz), p: kutup çifti sayısı, n: rotor (mil) devri, s: kayma (genelde %2–6; küçük motorlarda daha büyük).' },
        {
          table: {
            head: ['Kutup sayısı', 'Kutup çifti p', 'Senkron devir (50 Hz)', 'Etikette tipik anma devri', 'Tipik kullanım'],
            rows: [
              ['2', '1', `${NS[0]} d/d`, '2850–2950 d/d', 'santrifüj pompa, fan, taşlama'],
              ['4', '2', `${NS[1]} d/d`, '1420–1480 d/d', 'en yaygın: genel amaçlı, kompresör, konveyör'],
              ['6', '3', `${NS[2]} d/d`, '940–980 d/d', 'yavaş fan, karıştırıcı, vinç'],
              ['8', '4', `${NS[3]} d/d`, '700–735 d/d', 'yavaş makineler, büyük fanlar'],
            ],
          },
        },
        { p: 'Etiketi silinmiş bir motorun kaç kutuplu olduğunu, çalışırken mil devrini ölçerek (takometre) ya da kaplin/pervane hızından anlayabilirsin: 1450 civarı ölçtüysen dört kutupludur. Senkron devrin biraz altındaki değeri gör ve tablodan karşılığını bul.' },
        {
          example: {
            title: 'Kayma hesabı',
            q: `Etiketinde ${SL_N} d/d yazan 50 Hz’lik bir motor kaç kutupludur, kayması ve rotor akım frekansı nedir?`,
            given: [`n = ${SL_N} d/d`, 'f = 50 Hz'],
            steps: [
              `${SL_N} d/d’nin hemen üstündeki senkron devir ${SL_NS} d/d → p = 60 × 50 / ${SL_NS} = 2 kutup çifti, yani **4 kutuplu**.`,
              `s = (${SL_NS} − ${SL_N}) / ${SL_NS} = **%${fmt(SL_S, 2)}**.`,
              `Rotor çubuklarındaki akımın frekansı f2 = s × f = ${fmt(SL_S / 100, 4)} × 50 = **${fmt(SL_F2, 2)} Hz**.`,
            ],
            result: `4 kutuplu motor; kayma ≈ %${fmt(SL_S, 1)}. Yük arttıkça kayma da büyür; boşta motor senkron devire çok yaklaşır.`,
          },
        },
        { h: 'Moment, akım ve kalkış' },
        { p: 'Motor duruşta (devir sıfır) iken rotor alanı en hızlı keser; bu anda çekilen akım **kalkış akımıdır** ve standart motorlarda anma akımının yaklaşık **5–8 katı**dır (verimli IE3/IE4 motorlarda bu oran daha da yükselebilir). Kalkış momenti genelde anma momentinin 1,5–2,5 katıdır. Motor hızlandıkça akım düşer, moment önce bir “eyer”den geçer, sonra **devrilme momentine** (en büyük moment) ulaşır ve anma noktasına iner. Yük momenti devrilme momentini aşarsa motor durur ve kalkış akımı çekmeye devam eder; bu yüzden aşırı yüklü motor çok çabuk ısınır.' },
        { fig: FIG_TORQUE, caption: 'Tipik dört kutuplu motorun moment ve akım eğrisi (anma değerinin katı olarak, şematik). Kalkışta akım 6–7 In iken moment yalnız ~2 Mn’dir; sağdaki işaretsiz nokta anma noktasıdır (ikisi de 1).' },
        { formula: 'M = 9550 · P / n', where: 'M: mil momenti (N·m), P: mil gücü (kW), n: devir (d/d). Aynı güçte yavaş motorun momenti büyüktür.' },
        { box: 'note', title: 'Etiket gücü mil gücüdür', text: 'Motor etiketindeki kW, milden alınabilen **mekanik** güçtür. Şebekeden çekilen elektriksel güç bunun verime bölünmüş hâlidir: P şebeke = P mil / η. Akım hesabında bu yüzden hem cos φ hem η kullanılır.' },
        { box: 'life', text: 'Bir dalgıç pompanın ya da havalandırma fanının “kalkarken ışıkları bir an karartması” kalkış akımındandır. Uzun ve ince bir besleme kablosunda bu gerilim düşümü motoru kalkamaz hâle getirebilir; kesiti seçerken kalkış anını da hesaba katarsın (bkz. **Motor hattı** kısmı).' },
      ],
    },
    {
      id: 'etiket',
      title: 'Motor etiketi okuma ve etiketten akım hesabı',
      blocks: [
        { p: 'Motor etiketi (plaka) motorun kimliğidir; bağlantı şeklinden termik ayarına, kablo kesitinden yol verme yöntemine kadar her kararı buradan verirsin. İşe başlamadan etiketin fotoğrafını çek; boyalı ya da yağlı etiketi temizlerken harfleri kazımamaya dikkat et.' },
        {
          table: {
            head: ['Etiket bilgisi', 'Örnek', 'Anlamı ve sahada işe yarayışı'],
            rows: [
              ['Güç', '7,5 kW (10 HP)', 'Milden alınan mekanik anma gücü. 1 HP ≈ 0,746 kW.'],
              ['Gerilim ve bağlantı', 'Δ/Y 400/690 V ya da Δ/Y 230/400 V', 'Küçük değer üçgen, büyük değer yıldız bağlantının gerilimidir. 400 V şebekede hangisi 400 V’u gösteriyorsa o bağlantıyı yaparsın.'],
              ['Akım', '14,6/8,4 A', 'Gerilimlerle aynı sırada: 400 V’ta 14,6 A, 690 V’ta 8,4 A. Termik ayarı buradan.'],
              ['cos φ', '0,82', 'Anma yükündeki güç katsayısı; düşük yükte daha da düşer.'],
              ['Devir', '1455 d/d', 'Anma yükündeki mil devri; kutup sayısını gösterir.'],
              ['Frekans', '50 Hz', '60 Hz’de devir ~%20 artar; gerilim/akım değerleri değişir.'],
              ['Verim', 'IE3 %90,4', 'Verim sınıfı (IE1…IE4) ve anma verimi.'],
              ['Koruma sınıfı', 'IP55', 'Toz ve suya karşı gövde koruması (bkz. **Aydınlatma tesisatı** bölümündeki IP tablosu).'],
              ['İzolasyon sınıfı', 'F (155 °C)', 'Sargı yalıtımının dayandığı en yüksek sıcaklık: B 130, F 155, H 180 °C. Çoğu motor F yalıtımlı, B sınıfı ısınma ile çalışır.'],
              ['Çalışma türü', 'S1', 'S1 sürekli çalışma; S2 kısa süreli (ör. S2 30 dk), S3 aralıklı (ör. S3 %40). S3 motoru sürekli çalıştırırsan ısınır.'],
              ['Ortam / rakım', '40 °C, 1000 m', 'Bu değerlerin üstünde güç düşürmek (derating) gerekir.'],
              ['Servis faktörü (SF)', '1,15 (bazı motorlarda)', 'Kısa süreli kabul edilebilir aşırı yük payı; termik ayarını SF ile büyütme, etiket akımına ayarla.'],
            ],
          },
        },
        { h: 'Etiketten akım hesabı' },
        { p: 'Etiketin akım satırı okunmuyorsa ya da bir motorun hattını projelendirirken akımı tahmin etmen gerekiyorsa güç, gerilim, cos φ ve verimden hesaplarsın. Etiket verimi yoksa küçük motorlarda (≤ 4 kW) %80–87, orta boyda (5–30 kW) %88–93 kabul edip tahmin yürütebilirsin; ama nihai ayarı her zaman etiket değerine ya da ölçülen akıma göre yap.' },
        { formula: 'I = P<sub>mil</sub> / (√3 · U · cos φ · η)', where: 'P mil: etiket gücü (W), U: bağlantı gerilimi (V), cos φ ve η: etiket değerleri. Tek fazlı motorda √3 yerine 1 ve U = 230 V.' },
        {
          example: {
            title: 'Etiketten anma akımı',
            q: `Etiket: ${fmt(E1.P)} kW, Δ/Y 230/400 V, cos φ ${fmt(E1.cos, 2)}, verim %${fmt(E1.eta * 100)}, 1455 d/d. Motor 400 V şebekede çalışacak. Hangi bağlantı yapılır, şebekeden kaç amper çeker, mil momenti nedir?`,
            given: [`P = ${fmt(E1.P)} kW`, 'U = 400 V', `cos φ = ${fmt(E1.cos, 2)}`, `η = ${fmt(E1.eta, 3)}`],
            steps: [
              '400 V etikette yıldız (Y) bağlantıya karşılık geliyor → klemens kutusunda **yıldız köprüsü** yapılır.',
              `Şebekeden çekilen güç: P = ${fmt(E1.P)} / ${fmt(E1.eta, 3)} = ${fmt(E1_PIN, 2)} kW.`,
              `I = ${E1.P * 1000} / (1,732 × 400 × ${fmt(E1.cos, 2)} × ${fmt(E1.eta, 3)}) = **${fmt(E1_I)} A**.`,
              `Karşılaştırma: aynı motor 230 V üçgen bağlansa (eski 3 × 230 V şebekeler) ${fmt(E1_I230)} A çekerdi; etikette “${fmt(E1_I230)}/${fmt(E1_I)} A” gibi yazar.`,
              `Mil momenti: M = 9550 × ${fmt(E1.P)} / 1455 = **${fmt(E1_M, 0)} N·m**.`,
            ],
            result: `Yıldız bağlantı, I ≈ ${fmt(E1_I)} A; termik ya da motor koruma şalteri ${fmt(E1_I)} A’e ayarlanır.`,
          },
        },
        {
          calc: {
            title: 'Motor akımı hesap aracı',
            inputs: [
              { k: 'p', label: 'Mil gücü', v: 7.5, unit: 'kW' },
              { k: 'cos', label: 'cos φ', v: 0.82, unit: '' },
              { k: 'eta', label: 'Verim', v: 90, unit: '%' },
              { k: 'sys', label: 'Sistem', v: 3, options: [[3, 'Üç faz 400 V'], [1, 'Tek faz 230 V']] },
            ],
            out: (v) => {
              const { p, cos, eta, sys } = v;
              if (!(p > 0) || !(cos > 0 && cos <= 1) || !(eta > 0 && eta <= 100)) return 'Güç > 0, 0 < cos φ ≤ 1 ve 0 < verim ≤ 100 olmalı.';
              const I = sys === 1 ? (p * 1000) / (230 * cos * (eta / 100)) : (p * 1000) / (SQ3 * 400 * cos * (eta / 100));
              const yd = sys === 1 ? '' : ` · yıldız-üçgen yol vermede termik (sargı hattında) ≈ **${fmt(I / SQ3)} A**`;
              return `Anma akımı ≈ **${fmt(I)} A** · direkt yol vermede kalkış ≈ ${fmt(I * 6, 0)}–${fmt(I * 8, 0)} A${yd}`;
            },
          },
        },
        { box: 'mistake', title: 'HP’yi kW sanmak', text: 'Eski ya da ithal motorlarda güç HP (beygir) yazabilir. 10 HP = 10 × 0,746 = 7,46 kW’tır. 10 HP’yi 10 kW sanırsan termiği yüksek ayarlarsın ve motor korumasız kalır. Tersine, 10 kW’lık motoru 10 HP sanırsan kabloyu ve kontaktörü küçük seçersin.' },
        { box: 'tip', text: 'Motoru devreye aldıktan sonra pens ampermetreyle üç fazın akımını ölç. Anma yükünde akımlar etiket değerine yakın ve birbirine eşit (fark ≲ %5–10) olmalı. Bir faz belirgin düşükse gevşek bağlantı, sargı ya da şebeke dengesizliği aranır.' },
      ],
    },
    {
      id: 'klemens',
      title: 'Klemens kutusu: yıldız, üçgen ve dönüş yönü',
      blocks: [
        { p: 'Üç fazlı motorun klemens kutusunda altı uç vardır: her sargının başı (U1, V1, W1) ve sonu (U2, V2, W2). Uçlar standart olarak **alt sırada U1-V1-W1**, **üst sırada W2-U2-V2** sırasıyla dizilir; yani üst sıra bir adım kaydırılmıştır. Bu kaydırma sayesinde üç adet bakır köprü (lama) ile hem yıldız hem üçgen bağlantı düz parçalarla yapılır. Eski motorlarda U-V-W / X-Y-Z harfleri görebilirsin: X = U2, Y = V2, Z = W2.' },
        { fig: FIG_KBOX, caption: 'Klemens kutusu. Yıldızda üst sıradaki W2-U2-V2 bir köprüyle birleşir (yıldız noktası), besleme U1-V1-W1’e girer. Üçgende üç dikey köprü U1-W2, V1-U2, W1-V2’yi birleştirir; besleme yine alt sıraya girer. Koruma iletkeni (PE) kutudaki ayrı toprak vidasına bağlanır.' },
        {
          table: {
            head: ['Etiket gerilimi', 'Şebeke 400 V’ta bağlantı', 'Yıldız-üçgen yol verme?', 'Not'],
            rows: [
              ['Δ/Y 230/400 V', 'Yıldız (Y)', 'Hayır', 'Genelde ~4 kW’a kadar küçük motorlar. Üçgen bağlarsan sargı 400 V görür ve yanar.'],
              ['Δ/Y 400/690 V', 'Üçgen (Δ)', 'Evet', 'Orta ve büyük motorlar. Yıldız bağlarsan motor düşük momentle döner, yük altında akımı artar, ısınır.'],
              ['Yalnız 400 V Δ', 'Üçgen', 'Evet (uçlar 6 ise)', 'Kutuda 6 uç varsa Y-Δ yapılabilir.'],
              ['Yalnız 400 V Y (3 uç)', 'Hazır yıldız', 'Hayır', 'Yıldız noktası içeride; yumuşak yol verici ya da VFD kullanılır.'],
            ],
          },
        },
        { box: 'warn', title: 'Kural tek cümle', text: '**Motorun sargısı, etikette küçük olan gerilimi görmelidir.** 230/400 V motorda sargı 230 V’luktur: 400 V şebekede yıldızda her sargı 400/√3 = 230 V görür. 400/690 V motorda sargı 400 V’luktur: üçgende her sargı doğrudan 400 V görür.' },
        { h: 'Bağlantı adımları' },
        { steps: [
          'Enerjiyi kes, kilitle-etiketle, gerilim olmadığını üç faz ve nötr-toprak arasında ölç (bkz. **İş güvenliği ve ilk yardım** bölümü).',
          'Etiketten bağlantı şeklini belirle ve köprüleri buna göre tak; köprü somunlarını alt somunla birlikte sık, pullar eksik olmasın.',
          'Besleme kablosunu rakor (kablo girişi) ile kutuya al; rakorun IP sınıfı motorunkinden düşük olmasın, kablo dış kılıfı rakorun içinde kalsın.',
          'Pabuçları uç çapına uygun seç (M4, M5, M6 vida), pabuç pensesiyle sık; L1-U1, L2-V1, L3-W1 sırasını koru.',
          'PE iletkenini kutudaki toprak vidasına bağla. Bu vida motor gövdesine bağlıdır; gövde ayrıca kaide ya da şasiye de topraklanabilir.',
          'Conta ve kapağı yerine tak. Açık kapakla çalışan motor nem ve toz alır, etiketteki IP sınıfı geçersiz olur.',
          'İlk çalıştırmada yönü kısa bir “tık” çalıştırmayla kontrol et, sonra akımları ölç.',
        ] },
        { h: 'Dönüş yönünü değiştirme' },
        { p: 'Üç fazlı motorun yönünü değiştirmek için **herhangi iki fazın yerini değiştirmen** yeterlidir (genelde L1 ile L3). Döner alanın yönü tersine döner, motor da ters döner. Bunu ya motor klemensinde ya da panodaki çıkışta yaparsın; kalıcı ve düzenli olan, panodan çıkan kablonun renk sırasını koruyup motor klemensinde iki ucu yer değiştirmektir — ama bunu motor bağlantı şemasına ve klemens kutusu kapağının içine not et. Sürekli iki yönde çalışması gereken makinelerde bu işi iki kontaktör yapar (**ileri-geri** devresi).' },
        { box: 'mistake', title: 'Üç fazı birden kaydırmak', text: 'L1→V1, L2→W1, L3→U1 gibi “hepsini bir kaydırmak” yönü değiştirmez; faz sırası aynı kalır. Yön için **yalnız iki faz** yer değiştirir.' },
        { box: 'tip', text: 'Klemens kutusundaki köprüler kaybolduysa yerine kalınlığı ve genişliği aynı bakır lama kullan; tel parçasıyla köprü yapma. İnce tel, kalkış akımında ısınır ve somun altında gevşer.' },
      ],
    },
    {
      id: 'kumanda-elemanlari',
      title: 'Kumanda elemanları: kontaktör, termik, motor koruma şalteri',
      blocks: [
        { p: 'Motoru bir şalterle doğrudan açıp kapatabilirsin, ama uzaktan kumanda, otomatik durdurma, kilitleme ve aşırı yük koruması istiyorsan **kumanda devresi** kurarsın. Kumanda devresi düşük akımlı bir yardımcı devredir (genelde 230 V AC, bazen 24 V AC/DC); ana devrede motorun akımını taşıyan elemanları uzaktan anahtarlar.' },
        { p: 'Aşağıdaki resimlerde bu bölümde adı geçen parçaların gerçek hâlini gör; numaraları ve klemens yerlerini tanırsan şemayı panoya aktarmak kolaylaşır.' },
        { gallery: 'kumanda' },
        { h: 'Kontaktör' },
        { p: 'Kontaktör, elektromıknatısla çalışan güç anahtarıdır. Bobini (**A1-A2**) enerjilenince çekirdek çekilir, ana kontaklar kapanır. Ana kontakların numaraları **1-2, 3-4, 5-6** (çoğu zaman 1/L1–2/T1, 3/L2–4/T2, 5/L3–6/T3) şeklindedir: tek sayı giriş (şebeke), çift sayı çıkış (yük). Yardımcı kontaklar iki haneli numaralanır: **ilk hane sıra numarası**, **ikinci hane işlev**. İkinci hane 3-4 ise normalde açık (NO, ör. 13-14, 43-44), 1-2 ise normalde kapalı (NC, ör. 21-22, 31-32) kontaktır.' },
        {
          table: {
            head: ['Eleman', 'Uç numaraları', 'Görev'],
            rows: [
              ['Kontaktör bobini', 'A1 – A2', 'Kumanda gerilimi uygulanınca kontaktörü çeker. Bobin gerilimi etiketinde (ör. 230 V AC, 24 V DC) yazar.'],
              ['Ana kontaklar', '1-2, 3-4, 5-6', 'Motor akımını taşır; AC-3 sınıfı akımı motor akımından büyük olmalı.'],
              ['Yardımcı NO', '13-14, 43-44', 'Mühürleme (kendini tutma), sinyal lambası, PLC girişi.'],
              ['Yardımcı NC', '21-22, 31-32', 'Elektriksel kilitleme, “durdu” sinyali.'],
              ['Termik röle ana uçları', '1-2, 3-4, 5-6', 'Motor akımı içinden geçer, bimetaller ısınır.'],
              ['Termik yardımcı NC', '95-96', 'Aşırı yükte açılır; kumanda devresine seri bağlanır.'],
              ['Termik yardımcı NO', '97-98', 'Aşırı yükte kapanır; “arıza” lambası ya da alarm.'],
              ['Zaman rölesi (çekmede gecikmeli)', 'A1-A2, 15-16 (NC), 15-18 (NO)', 'Süre dolunca kontaklar konum değiştirir; yıldız-üçgende kullanılır.'],
            ],
          },
        },
        { p: 'Kontaktör seçerken **kullanım kategorisine** bak: motor yol verme ve durdurma için AC-3, sık kesik çalıştırma/ters akım frenleme için AC-4, omik yükler (ısıtıcı) için AC-1. Katalogda “AC-3, 400 V: 18 A / 7,5 kW” gibi yazar; motorun anma akımını karşılayan bir boy seçersin. Yüksek verimli (IE3, IE4) motorların kalkış akımı daha büyüktür; yeni kataloglarda bunlar için **AC-3e** sınıfı verilir. Sık çalış-dur yapan makinede (ör. pres, vinç) bir üst boyu seç, kontaklar daha uzun ömürlü olur.' },
        { h: 'Termik röle (aşırı akım rölesi)' },
        { p: 'Termik röle kontaktörün altına takılır; motor akımı içinden geçer ve içindeki bimetaller akımla ısınır. Akım ayar değerini uzun süre aşarsa bimetal bükülür, **95-96 NC** kontağı açılır ve kumanda devresini keserek kontaktörü bırakır. Termik **kısa devreye karşı koruma yapmaz**; yalnız aşırı yüke (zorlanan pompa, sıkışan rulman, düşük gerilim, bir fazın kopması) karşı korur. Kısa devre koruması önünde bir sigorta, MCB ya da motor koruma şalteri tarafından yapılır.' },
        { list: [
          '**Ayar akımı:** Motorun etiket akımına ayarlanır (ölçülen gerçek akıma değil). Ayar düğmesinin aralığı etiket akımını ortada kapsamalı: 14,6 A için 12–18 A aralıklı termik seçilir.',
          '**Faz kesilmesi duyarlılığı:** Modern termiklerin çoğu bir fazın kopmasını algılayıp daha hızlı açar; motor iki fazda kalırsa çok çabuk yanar.',
          '**Açma sınıfı:** Class 10 (standart kalkış, 7,2 In’de 4–10 s içinde açar), Class 20/30 (uzun kalkışlı ağır yükler: büyük fan, değirmen).',
          '**Reset:** El ile (H) ya da otomatik (A) reset seçilebilir. Otomatik resette motor soğuyunca kendiliğinden yeniden kalkabilir; tehlikeli makinelerde **el ile reset** kullan.',
          '**Test butonu:** Termiğin kontaklarının mekanik olarak açtığını devreye almada kontrol et.',
        ] },
        { h: 'Motor koruma şalteri' },
        { p: 'Motor koruma şalteri (motor koruma devre kesicisi) termik ve manyetik açmayı tek gövdede toplar: ayarlanabilir aşırı yük koruması (termik gibi) ve sabit, yüksek ayarlı kısa devre koruması (genelde ayar akımının ~12–14 katı). Küçük ve orta motorlarda “motor koruma şalteri + kontaktör” ikilisi en yaygın çözümdür; termik röleye ayrıca gerek kalmaz. Kendi başına bir el şalteri olarak da kullanılır (ör. tek bir pompanın yerel açma-kapaması).' },
        { h: 'Butonlar ve sinyal lambaları' },
        { list: [
          '**Start butonu:** Yeşil (ya da beyaz/gri), normalde açık (NO, 13-14). Tamamen gömme tip seçilir ki istemeden basılmasın.',
          '**Stop butonu:** Kırmızı, normalde kapalı (NC, 11-12 ya da 21-22). Kumanda zincirinde seri; kopan tel de motoru durdurur (güvenli arıza).',
          '**Acil stop:** Sarı zemin üzerinde kırmızı mantar başlı, kilitlemeli, zorunlu açmalı NC kontak. Çevirerek ya da çekerek bırakılır; bırakınca makine **kendiliğinden kalkmamalı**.',
          '**Sinyal lambaları:** Yeşil/beyaz çalışıyor, kırmızı ya da sarı arıza (termik 97-98), mavi müdahale gerekli. Kumanda gerilimine uygun LED’li lambalar kullan.',
          '**Seçici şalter:** El–0–otomatik (H-0-A) seçimi; otomatikte şamandıra, basınç şalteri ya da PLC kumanda eder.',
        ] },
        {
          example: {
            title: 'Termik ayarı (direkt ve yıldız-üçgen)',
            q: `15 kW, Δ/Y 400/690 V bir motorun etiket akımı 400 V’ta ${fmt(T_IN)} A. (a) Direkt yol vermede termik nereye ayarlanır? (b) Yıldız-üçgen yol vermede termik K1 ana kontaktörünün altında (sargı hattında) ise ayar ne olur?`,
            given: [`I n = ${fmt(T_IN)} A (400 V Δ)`],
            steps: [
              `(a) Termik motor hattında tüm hat akımını görür → ayar = **${fmt(T_IN)} A**; 23–32 A aralıklı bir termik seçilir.`,
              `(b) Yıldız-üçgende K1 ve termik, motorun U1-V1-W1 sargı başlarını besler. Üçgen çalışmada bu iletkenlerden **sargı (faz) akımı** geçer: I faz = I hat / √3.`,
              `Ayar = ${fmt(T_IN)} / 1,732 = **${fmt(T_IY)} A** (≈ 0,58 × I n); 14–20 A aralıklı termik seçilir.`,
              'Termik şebeke tarafına, K1’in önüne (hat akımını görecek yere) konmuşsa ayar yine etiket akımıdır. Şemaya bakmadan ayar yapma.',
            ],
            result: `Direkt: ${fmt(T_IN)} A; yıldız-üçgende sargı hattındaki termik: ${fmt(T_IY)} A.`,
          },
        },
        { box: 'mistake', title: 'Termiği büyütmek', text: 'Motor termikten atıyor diye ayarı yükseltmek, termiği köprülemek ya da reseti bantlamak sorunu çözmez, motoru yakar. Önce **nedeni** bul: gerçek akımı ölç, faz dengesini, gerilimi, mekanik sıkışmayı, pompanın çalışma noktasını, fan kapağının tıkanmasını kontrol et.' },
        { box: 'warn', text: 'Kumanda devresi de ölümcüldür: 230 V kumanda gerilimi, ana devre kesilse bile başka bir kaynaktan (ör. ayrı kumanda sigortası, UPS, PLC) gelebilir. Panoda çalışmadan önce **tüm** besleme kaynaklarını kes ve ölç.' },
      ],
    },
    {
      id: 'kumanda-devreleri',
      title: 'Kumanda devreleri: mühürleme ve ileri-geri',
      blocks: [
        { p: 'Kumanda şemaları iki parça çizilir: **ana (güç) devresi** motor akımının yolunu, **kumanda devresi** bobinleri hangi koşulda enerjilendirdiğini gösterir. Kumanda devresi “merdiven” gibi okunur: üstte faz (L1, kumanda sigortası üzerinden), altta nötr; her basamak bir koşullar zinciri ve sonunda bir bobindir. Aynı elemanın kontakları şemanın farklı yerlerinde olabilir; ad (K1, F2, S1) hepsini birbirine bağlar.' },
        { h: 'Start-stop ve mühürleme (kendini tutma)' },
        { fig: FIG_SS_MAIN, caption: 'Start-stop ana devresi: Q1 kısa devre koruması (sigorta/MCB ya da motor koruma şalteri), K1 kontaktörün ana kontakları, F2 termik, motor. Motor gövdesi PE’ye bağlı.' },
        { fig: FIG_SS_CTL, caption: 'Kumanda devresi: F3 kumanda sigortası → termik 95-96 → stop (NC) → start (NO) ve ona paralel K1 13-14 mühürleme kontağı → K1 bobini. H1 lambası bobinle paralel; motor çalışırken yanar. Turuncu çizgi kumanda hattıdır.' },
        { steps: [
          'Başlangıçta K1 bırakılmış; stop (S0) ve termik (95-96) kapalı, start (S1) ve K1 13-14 açıktır.',
          'S1’e basınca akım L1 → F3 → 95-96 → S0 → S1 → A1-A2 → N yolunu tamamlar; K1 çeker, ana kontaklar motoru çalıştırır.',
          'K1 çekince 13-14 yardımcı kontağı da kapanır. S1 bırakılsa bile akım bu paralel yoldan geçmeye devam eder: devre kendini **mühürlemiştir**.',
          'S0’a basınca zincir kopar, K1 bırakır, 13-14 de açılır; S0 bırakıldığında motor kendiliğinden kalkmaz. Aynı şekilde termik atarsa ya da elektrik kesilip gelirse motor durur ve yeniden start beklenir.',
        ] },
        { p: 'Aşağıdaki şemada **start**’a basıp bırak ve akımın 13-14 kontağına nasıl geçtiğini izle. Sonra **stop**’a bas; ardından bir arıza seçip hangi kontağın çalışmadığını bul. (Bu şemada ana sigortanın adı F1’dir; metindeki Q1 ile aynı iştir.)' },
        { live: 'start-stop' },
        { box: 'note', title: 'Neden mühürleme güvenlidir?', text: 'Elektrik kesilip geri geldiğinde mühürlemeli devre kendiliğinden çalışmaz (düşük gerilim/sıfır gerilim koruması). Basit bir pako şalterle çalışan makine ise elektrik gelince aniden kalkar; birinin eli makinedeyse kazaya yol açar. Taşlama, testere, matkap tezgâhı gibi makinelerde bu yüzden kontaktör + mühürleme kullanılır. Dikkat: kumanda ana sigortanın **önünden** besleniyorsa, ana sigorta inip kalktığında kontaktör çekili kalır ve motor kendiliğinden kalkar. Kumandayı ana sigortanın ardından al ya da ana sigortanın yardımcı kontağını kumandaya seri bağla.' },
        { p: 'Birden fazla yerden kumanda gerekiyorsa (ör. makinenin iki yanında buton) **stop butonları seri**, **start butonları paralel** bağlanır. Acil stoplar da stop zincirine seri girer.' },
        { h: 'İleri-geri (yön değiştirme) devresi' },
        { fig: FIG_FR_MAIN, caption: 'İleri-geri ana devresi: K1 fazları sırasıyla (L1-L2-L3), K2 ise L1 ile L3’ü yer değiştirerek motora verir. İki kontaktör aynı anda çekerse L1-L3 kısa devre olur.' },
        { fig: FIG_FR_CTL, caption: 'İleri-geri kumanda devresi: her yönün kendi start butonu ve mühürleme kontağı var. K1 basamağında K2’nin 21-22 NC kontağı, K2 basamağında K1’in 21-22 NC kontağı seri: biri çekmişken diğeri çekemez (elektriksel kilitleme).' },
        { p: 'Aşağıdaki şemada önce **ileri**’ye, motor dönerken **geri**’ye bas: kilitleme K2’yi çektirmez. Sonra kilitlemeyi kaldırıp aynı şeyi dene ve iki kontaktör birden çekince ne olduğunu gör.' },
        { live: 'ileri-geri' },
        { p: 'İki kontaktör aynı anda çekerse iki faz doğrudan kısa devre olur; sigorta atar, kontaklar kaynar, pano içinde ark oluşur. Bunu üç katmanla önlersin:' },
        { list: [
          '**Elektriksel kilitleme:** Her kontaktörün bobin yoluna diğerinin NC yardımcı kontağı seri bağlanır (şekildeki K2 21-22 ve K1 21-22).',
          '**Mekanik kilit:** İki kontaktörün arasına takılan mekanik kilit modülü, biri kapalıyken diğerinin çekirdeğinin hareketini fiziksel olarak engeller. Hazır “ileri-geri kontaktör seti” alıyorsan genelde bu dahildir.',
          '**Buton kilitlemesi (isteğe bağlı):** Start butonlarının NC kontakları karşı basamağa seri bağlanır; ileri çalışırken “geri”ye basmak önce K1’i bırakır. Bu, durmadan yön değiştirmeye izin verir — yük ataletliyse (büyük fan, ağır konveyör) motor ve kaplin zorlanır, bu yüzden çoğu uygulamada önce stop, sonra diğer yön istenir.',
        ] },
        { box: 'mistake', title: 'Kilitlemeyi yanlış kontağa bağlamak', text: 'Kilitleme için NO kontak (13-14) kullanmak ya da kendi kontaktörünün NC’sini kendi basamağına koymak sık görülür; ilki kilitlemez, ikincisi kontaktörü titretir (çek-bırak). Kural: **K1 basamağına K2’nin NC’si, K2 basamağına K1’in NC’si.**' },
        { box: 'tip', text: 'Kumandayı ana devreye enerji vermeden dene: Q1’i indir (ana devre kesik kalsın), yalnız kumanda sigortası F3’ü kaldır. Kumanda beslemesi Q1’in altından alınmışsa motor kablosunu K1’in çıkışından ayır. Butonlara basarak kontaktörlerin doğru sırayla çektiğini, kilitlemenin çalıştığını ve stop ile termik test butonunun kontaktörü bıraktırdığını gör; sonra ana devreye enerji ver.' },
        { box: 'warn', text: 'Kumanda devresinin bir ucu nötr, diğeri faz olmalı ve **kontaklar faz tarafında** bulunmalıdır. Kontaklar nötr tarafına konursa bobinin bir ucu sürekli fazda kalır. O zaman buton hattındaki tek bir toprak hatası bobini kendiliğinden çektirebilir ve stop butonu motoru durduramaz.' },
      ],
    },
    {
      id: 'kumanda-uygulama',
      title: 'Uygulama: kumanda panosu kurmak ve arızasını bulmak',
      blocks: [
        { p: 'Şemayı anlamak yarısıdır; öbür yarısı onu düzgün bir panoya çevirmek ve bozulunca hızla bulmaktır. Örnek iş: 4 kW’lık, etiketi 8,2 A olan bir su pompası; depo boşalınca kendisi çalışacak, istenirse elle de çalıştırılacak.' },
        { fig: FIG_HOA, caption: 'Depo dolduran pompanın kumandası. Seçici şalter SA “el”de şamandırayı atlar, “otomatik”te K1’i depo şamandırası B1 çalıştırır, “0”da iki yol da açıktır. Kuyudaki seviye kontağı B2 iki yolun ortak kısmındadır: kuyu boşalınca pompa elde de otomatikte de durur. Termik atarsa 97-98 kapanır, H2 arıza lambası yanar.' },
        { box: 'warn', title: 'Otomatik çalışan motor', text: 'Bu devrede elektrik gelince ya da depo boşalınca pompa **kendiliğinden** kalkar; bu istenen davranıştır. Bu yüzden bakımda SA’yı 0’a almak yetmez: ana şalteri indir, kilitle, etiketle, gerilim yokluğunu ölç. Pompanın yanına “otomatik çalışır” uyarısı koy.' },
        {
          table: {
            head: ['Eleman', 'Seçim', 'Neden'],
            rows: [
              ['Q1 ana devre', '3 kutuplu 16 A, D eğrisi (ya da 6–10 A motor koruma şalteri)', 'Kalkış akımında (≈ 57 A) açmasın, kısa devrede açsın'],
              ['K1 kontaktör', 'AC-3 12 A, bobin 230 V AC', '8,2 A’in bir üst boyu; sık çalış-dur'],
              ['F2 termik', '7–10 A aralıklı, 8,2 A’e ayarlı', 'Motor koruma şalteri kullanırsan ayrıca termik gerekmez; onun yardımcı kontağını 95-96 yerine bağla'],
              ['F3 kumanda sigortası', '6 A', 'İnce kumanda iletkenini korur'],
              ['Ana devre iletkeni', '2,5 mm² çok telli, yüksüklü', '16 A korumaya uygun'],
              ['Kumanda iletkeni', '1 mm² çok telli, yüksüklü', '6 A korumaya uygun, demette kolay döner'],
              ['Şamandıra, SA, S0, H1, H2', 'Kumanda gerilimine uygun', 'Suya giren şamandırada 24 V kumanda daha güvenlidir; trafo ya da güç kaynağı gerekir'],
            ],
          },
        },
        { h: 'Panoyu kurma sırası' },
        {
          steps: [
            'Ana ve kumanda şemasını çiz; her elemana ad (K1, F2, S0), her kumanda düğümüne **numara** ver. Aynı düğüme giden bütün uçlar aynı numarayı taşır.',
            'Cihazları raya diz: üstte Q1 ve F3, ortada kontaktör ve termik, altta klemensler. Isınan kontaktörlerin arasında üreticinin istediği boşluğu bırak.',
            'Önce ana devreyi bağla: Q1 → K1 → F2 → çıkış klemensi. Üç faz sırası soldan sağa L1-L2-L3 kalsın.',
            'Sonra kumandayı şemadaki yukarıdan aşağı sırayla bağla: F3 → 95-96 → S0 → … → A1. A2’leri ve lamba nötrlerini nötr klemensinde topla.',
            'Kapaktaki buton ve lambaları spiral kılıflı esnek demetle getir; kapak açılıp kapanınca iletken gerilmesin. Metal kapağı PE ile gövdeye bağla.',
            'Her ucu numaralı yüksük ya da halka ile işaretle, vidaları torkla, çekerek dene.',
            'Sahadan gelen kablolar (motor, şamandıra) yalnız klemense girsin; kontaktöre doğrudan bağlama.',
          ],
        },
        { h: 'İletken renkleri (makine panosu)' },
        {
          table: {
            head: ['Renk', 'Devre'],
            rows: [
              ['Siyah', 'Ana (güç) devresi, AC ve DC'],
              ['Kırmızı', 'AC kumanda devresi'],
              ['Mavi (koyu)', 'DC kumanda devresi'],
              ['Açık mavi', 'Nötr'],
              ['Turuncu', 'Ana şalter açıkken de enerjili kalan, dışarıdan beslenen devre'],
              ['Yeşil-sarı', 'Yalnız koruma iletkeni (PE)'],
            ],
          },
        },
        { p: 'Bu renkler makine panoları standardı TS EN 60204-1’in önerisidir. Bina tesisatındaki kahverengi-siyah-gri faz renkleriyle karıştırma; panonun içinde hangisini seçtiysen şemaya yaz ve ona sadık kal.' },
        { h: 'Enerji vermeden kumandayı sınamak' },
        { p: 'Multimetreyi ohm kademesine al; Q1 ve F3 inik, gerilim yokluğu ölçülmüş olsun. Bir ucu F3’ün **çıkışına**, öbürünü **nötr klemensine** koy. Hiçbir şeye basmadan “sonsuz” okumalısın. Start’a (ya da SA’yı “el”e) alınca kontaktör bobininin direncini görürsün: küçük kontaktörlerde genelde yüzlerce ohm. Aynı anda stop’a basınca değer yine sonsuza gitmeli. Birkaç ohm okursan kumandada kısa devre vardır, F3’ü kaldırma. Lamba bobine paralelse okuma biraz düşer.' },
        { h: 'Şunu görürsen → şunu yap' },
        {
          table: {
            head: ['Belirti', 'Büyük olasılıkla', 'Şunu yap'],
            rows: [
              ['Start’a basınca hiç ses yok', 'F3 atmış, termik atmış, acil stop basılı kalmış, bobin kopuk', 'F3 → 95-96 → S0 → S1 → A1 sırasıyla izle; ilk kesilen yer arızadır'],
              ['Start basılıyken çalışıyor, bırakınca duruyor', '13-14 mühürleme yolu', 'Kontağı ve iki telini kontrol et'],
              ['Kontaktör çekiyor, motor uğulduyor', 'Bir faz yok: sigorta, yanmış ana kontak, gevşek klemens', '**Hemen durdur**; giriş ve çıkışta üç fazı karşılaştır'],
              ['Kontaktör zırlıyor, titriyor', 'Bobin gerilimi düşük, gevşek nötr, çekirdek kirli ya da halkası kırık', 'A1-A2 gerilimini ölç; normalse kontaktörü değiştir'],
              ['Stop’a basınca durmuyor', 'Ana kontak kaynamış ya da stop köprülenmiş', 'Ana şalterden kes; kontaktörü değiştir, kaynama sebebini (kısa devre, sık kalkış) bul'],
              ['İleri çalışıyor, geri çekmiyor', 'K2 yolundaki K1 21-22 kontağı temas etmiyor', 'Kilit kontağını ölç; köprüleme'],
              ['Yıldızda kalkıyor, üçgene geçince sigorta atıyor', 'K3’ün faz eşlemesi yanlış ya da geçiş ölü zamanı yok', 'U2-L2, V2-L3, W2-L1 sırasını ve K2-K3 kilidini kontrol et'],
              ['Sabah termik atmış bulunuyor', 'Gece faz kopması, sıkışan pompa, kuru çalışma', 'Reset atıp bırakma; akımı ölç, B2’yi ve şebekeyi incele'],
            ],
          },
        },
        {
          checklist: {
            id: 'ucfaz-kumanda',
            title: 'Kumanda panosu: enerji vermeden önce',
            items: [
              'Bobin gerilimi kumanda gerilimiyle aynı (230 V AC / 24 V DC).',
              'Termik ayarı motorun etiket akımında; yıldız-üçgende yerine göre In/√3.',
              'İleri-geri ve yıldız-üçgende karşılıklı NC kilitler bağlı, mekanik kilit takılı.',
              'Stop ve acil stop kontakları NC ve kumandanın faz tarafında.',
              'Bütün uçlar numaralı, vidalar torklu, çekme denemesi yapıldı.',
              'Metal kapak ve montaj plakası PE’ye bağlı.',
              'F3 çıkışı ile nötr arasında: boşta sonsuz, start’ta bobin direnci okundu.',
              'Ana devre çıkışı ile PE arasında yalıtım direnci ölçüldü (sürücü ve elektronik ayrık).',
              'Şema panonun kapağında.',
            ],
          },
        },
      ],
    },
    {
      id: 'yol-verme',
      title: 'Yol verme yöntemleri: yıldız-üçgen, yumuşak yol verici, frekans konvertörü',
      blocks: [
        { p: `Motoru doğrudan şebekeye bağlamak (**direkt yol verme**, DOL) en basit ve en ucuz yöntemdir, ama kalkışta ${DOL_K} × In civarında akım çeker. Küçük motorlarda (konutta birkaç kW, sanayide şebekenin izin verdiği sınırlarda) bu sorun değildir. Büyük motorlarda kalkış akımı gerilim düşümüne, ışıkların titremesine, sigorta atmasına ve jeneratörlü sistemlerde jeneratörün durmasına yol açar; ayrıca kalkış darbesi mekanik aksamı (kayış, kaplin, dişli, boru hattında su darbesi) zorlar. Bu durumda azaltılmış gerilimle ya da frekansla yol verilir. Dağıtım şirketinin ya da tesis projesinin direkt yol vermeye izin verdiği güç sınırını yürürlükteki mevzuat ve bağlantı görüşünden kontrol et.` },
        { h: 'Yıldız-üçgen yol verme' },
        { p: `Normalde üçgen çalışan bir motor (400 V şebekede Δ/Y 400/690 V etiketli) önce **yıldız** bağlanarak kaldırılır. Yıldızda her sargı 400/√3 = 230 V görür; sargı akımı √3 kat, hat akımı ise **3 kat azalır**. Yani kalkış akımı ${DOL_K} In yerine yaklaşık ${fmt(YD_K)} In olur. Bedeli: moment de gerilimin karesiyle orantılı olduğu için **kalkış momenti de 1/3’e düşer**. Bu yüzden yıldız-üçgen yalnız hafif yükle kalkan makinelere (fan, santrifüj pompa — vanası kısık, boşta kalkan kompresör, testere) uygundur. Yük altında kalkan konveyör ya da pistonlu kompresörde motor yıldızda yeterince hızlanamaz.` },
        { fig: FIG_YD_MAIN, caption: 'Yıldız-üçgen ana devresi: K1 (ana) sargı başlarını (U1-V1-W1) besler; K2 (yıldız) U2-V2-W2’yi kısa devre ederek yıldız noktasını oluşturur; K3 (üçgen) U2-V2-W2’ye sırasıyla L2-L3-L1’i verir; böylece U1-W2 L1’e, V1-U2 L2’ye, W1-V2 L3’e bağlanmış olur. Kesik çizgili kutu motorun üç sargısıdır. Termik F2 sargı hattında: ayar In/√3.' },
        { fig: FIG_YD_CTL, caption: 'Yıldız-üçgen kumandası: S1’e basınca K1, KT ve (KT 15-16 kapalı olduğu için) K2 çeker → motor yıldızda kalkar. KT süresi dolunca 15-16 açılır (K2 bırakır), 15-18 kapanır; K2’nin 21-22’si kapanınca K3 çeker → üçgen. K2 ve K3 birbirini NC kontaklarıyla kilitler.' },
        { steps: [
          'Start: K2 (yıldız) ve K1 (ana) çeker; bazı şemalarda önce K2 çeker, onun yardımcı kontağı da K1’i çektirir. Böylece K2 akımsız kapanır, kalkış akımını yalnız K1 devreye alır ve K2’nin kontakları daha az aşınır.',
          'Motor yıldızda hızlanır. Zaman rölesi (KT) motorun anma devrinin yaklaşık **%80–90’ına** ulaşacağı süreye ayarlanır; tipik değer hafif yüklerde **3–10 saniye**dir. Ayarı, motor akımı pens ampermetrede düşüp sabitlendiği ana göre yap.',
          'Süre dolunca K2 bırakır; kısa bir ölü zamandan sonra (özel yıldız-üçgen zaman rölelerinde ~40–80 ms) K3 çeker. Bu ara, K2 tam açılmadan K3’ün kapanıp kısa devre yapmasını önler; çok uzun olursa motor yavaşlar ve geçişte büyük bir akım darbesi oluşur.',
          'Motor üçgende anma devrinde çalışır. Stop ya da termik zinciri koparsa üç kontaktör de bırakır.',
        ] },
        { p: 'Aşağıdaki şemada start’a bas; sargı gerilimini, motor akımını ve zaman rölesi dolunca üçgene geçişi izle. Sahada K2 ile K3’ün yeri değişmiş panolara rastlarsın; numaraya değil, kontaktörün altındaki kablolara ve etikete bak: üç çıkışı birbirine köprülü olan yıldız kontaktörüdür.' },
        { live: 'yildiz-ucgen' },
        { h: 'Yıldız-üçgen malzemesini seçmek' },
        { p: 'Üçgende çalışırken hat akımı ikiye ayrılır: bir kısmı K1’den, bir kısmı K3’ten geçer. Her biri yalnız **sargı akımını** (In / √3) taşır. Yıldız kontaktörü K2 kısa süre ve hat akımının üçte biri kadar yüklenir. Bu yüzden üç kontaktör de direkt yol vermedekinden küçük seçilebilir.' },
        {
          table: {
            head: ['Eleman', 'Taşıdığı akım', `${fmt(T_IN)} A’lik motorda (15 kW)`],
            rows: [
              ['K1 ana kontaktör', 'In / √3 ≈ 0,58 In', `${fmt(YD.faz)} A → AC-3 ${YD.k13} A`],
              ['K3 üçgen kontaktörü', 'In / √3 ≈ 0,58 In', `${fmt(YD.faz)} A → AC-3 ${YD.k13} A`],
              ['K2 yıldız kontaktörü', 'In / 3 ≈ 0,33 In', `${fmt(YD.y)} A → AC-3 ${YD.k2} A`],
              ['Termik F2 (K1’in altında)', 'In / √3', `${fmt(YD.faz)} A’e ayarlı`],
              ['Motora giden iki kablo', 'her biri In / √3', `${fmt(YD.faz)} A ve döşeme koşuluna göre kesit`],
              ['Kısa devre koruması Q1', 'In ve kalkış akımı', 'Üreticinin koordinasyon tablosundan'],
            ],
          },
        },
        {
          calc: {
            title: 'Yıldız-üçgen: kontaktör ve termik',
            inputs: [
              { k: 'i', label: 'Etiket akımı (400 V Δ)', v: 28.5, unit: 'A' },
              { k: 'k', label: 'Direkt kalkış akımı', v: 7, unit: '× In' },
              { k: 't', label: 'Termiğin yeri', v: 1, options: [[1, 'K1 altında (sargı hattı)'], [2, 'Şebeke hattında']] },
            ],
            out: (v) => {
              const i = Number(v.i);
              const k = Number(v.k);
              if (!(i > 0) || i > 200 || !(k >= 1)) return 'Etiket akımını 0 ile 200 A arasında, kalkış katını en az 1 gir.';
              const y = ydSec(i);
              return `Termik ayarı **${fmt(Number(v.t) === 2 ? i : y.faz)} A** · K1 ve K3 en az ${fmt(y.faz)} A → **${y.k13} A** (AC-3) · K2 en az ${fmt(y.y)} A → **${y.k2} A** · kalkış akımı ≈ ${fmt(i * k, 0)} A yerine **${fmt((i * k) / 3, 0)} A**. Boyları üreticinin yıldız-üçgen tablosuyla karşılaştır.`;
            },
          },
        },
        { box: 'mistake', title: 'Yanlış motor ya da kısa süre', text: '230/400 V etiketli (400 V’ta yıldız çalışan) motora yıldız-üçgen yapılamaz: üçgende sargılar 400 V görür ve yanar. Süreyi çok kısa tutmak (motor hızlanmadan üçgene geçmek) ise neredeyse direkt yol verme kadar akım çeker; çok uzun tutmak motoru yıldızda düşük momentle zorlar ve ısıtır.' },
        { box: 'tip', text: 'Yıldız-üçgende motor ile pano arasında **iki ayrı üç damarlı kablo** (U1-V1-W1 ve U2-V2-W2) ya da tek bir altı damarlı kablo çekilir; ayrıca PE. Her kablo sargı akımını (In/√3) taşır, kesiti buna göre seçilir. Uçları karıştırmamak için kablo uçlarını numaralı yüksükle işaretle.' },
        { h: 'Yumuşak yol verici (soft starter)' },
        { p: 'Yumuşak yol verici, her fazda ters paralel tristörlerle motor gerilimini kalkışta düşük bir değerden başlatıp ayarlanan rampa süresinde tam gerilime çıkarır. Kalkış akımı ve momenti kademesiz ayarlanır (tipik akım 2,5–4 In); yıldız-üçgendeki geçiş darbesi yoktur, motorun üç uçlu olması yeter. Duruşta da yumuşak durdurma yapabilir (pompalarda su darbesini azaltır). Kalkış bitince çoğu cihazda dahili bir **bypass kontaktörü** tristörleri devreden çıkarır; ısınma azalır. Devir ayarı yapmaz: motor yine şebeke frekansıyla döner.' },
        { h: 'Frekans konvertörü (VFD, sürücü, inverter)' },
        { p: 'Frekans konvertörü şebeke gerilimini önce doğrultur (DC ara devre), sonra IGBT’lerle istenen frekans ve gerilimde üç faz üretir. Motor 0 Hz’den başlayıp istenen hıza rampayla çıkar; kalkış akımı anma akımı civarında kalır, moment ise tam momente yakındır. Asıl üstünlüğü **devir ayarıdır**: pompada ve fanda debiyi vana/damper kısmak yerine devirle ayarlamak büyük enerji tasarrufu sağlar (güç kabaca devrin küpüyle değişir). Tek fazlı girişli küçük sürücülerle (genelde ~2,2 kW’a kadar) 230 V’tan 3 × 230 V motor sürmek de mümkündür; bu durumda motor üçgen (230 V) bağlanır.' },
        { fig: FIG_VFD, caption: 'Frekans konvertörü bağlantısı: giriş koruması (sigorta ya da üreticinin önerdiği kesici), sürücü, blendajlı motor kablosu. Blendaj iki uçta 360° kelepçeyle PE’ye bağlanır; motor PE’si kablonun içindeki ayrı damardan gelir.' },
        { list: [
          '**Blendajlı motor kablosu:** Sürücü çıkışı keskin kenarlı darbe gerilimidir (PWM); blendajsız kablo bunu çevreye yayar ve diğer cihazları bozar. Blendaj iki uçta, kelepçeyle 360° çevreleyerek topraklanır; blendajı burup “domuz kuyruğu” yapmak yüksek frekansta etkisizdir.',
          '**Kablo boyu:** Uzun motor kablosunda yansıyan dalga motor sargısında gerilim tepeleri oluşturur; üreticinin verdiği en uzun kablo boyunu aşma, gerekirse çıkış filtresi (du/dt ya da sinüs filtresi) kullan.',
          '**EMC:** Giriş tarafına EMC filtresi (çoğu sürücüde dahili), metal pano montaj plakasına geniş yüzeyli topraklama, güç ve kumanda kablolarını ayrı kanallarda ve dik açıyla kesiştirme.',
          '**Kaçak akım:** Sürücünün filtre kondansatörleri ve kablo kapasitesi yüksek frekanslı kaçak akım üretir; 30 mA RCD’ler anlamsız açabilir. Üç fazlı sürücüde bir toprak hatasında **düz (DC) kaçak akım** da oluşabileceği için RCD gerekiyorsa üreticinin önerdiği şekilde **B tipi** (gerekirse 300 mA, yangın koruması için) seçilir; A tipi RCD DC bileşen karşısında körleşebilir (bkz. **Sigortalar, kaçak akım ve aşırı gerilim** bölümü).',
          '**Kontaktör çıkışta değil:** Sürücü çalışırken çıkıştaki motor kablosunu kontaktörle açıp kapatma; sürücüyü durdurma komutuyla kapat. Güvenlik için çıkışta ayırıcı gerekiyorsa sürücünün buna uygun girişi (ör. “güvenli moment kapatma”) kullanılır.',
          '**Ayarlar:** Motor etiket verileri (kW, V, A, Hz, d/d, cos φ) sürücüye girilir, rampa süreleri ve en düşük/en yüksek frekans ayarlanır. Düşük devirde uzun süre çalışan motorda dahili fan yetersiz kalabilir; harici fan ya da motor termistörü (PTC) bağlanır.',
        ] },
        {
          table: {
            head: ['Yöntem', 'Kalkış akımı (In katı)', 'Kalkış momenti', 'Devir ayarı', 'Uygun olduğu yer'],
            rows: [
              ['Direkt (DOL)', `~${DOL_K} (5–8)`, 'tam (1,5–2,5 Mn)', 'yok', 'küçük motorlar, ağır yükle kalkış'],
              ['Yıldız-üçgen', `~${fmt(YD_K)} (1/3’ü)`, '1/3’üne düşer', 'yok', 'hafif yüklü kalkış: fan, pompa, boşta kompresör'],
              ['Yumuşak yol verici', '2,5–4 (ayarlı)', 'gerilimin karesiyle azalır', 'yok', 'pompa (su darbesi), fan, konveyör (yumuşak)'],
              ['Frekans konvertörü', '1–1,5', 'tam momente yakın', 'var (0–50 Hz ve üstü)', 'debisi değişen pompa/fan, hassas süreç, sık kalkış'],
            ],
          },
        },
        { box: 'note', text: 'Sürücü ve yumuşak yol verici harmonik akım üretir; çok sayıda sürücü olan tesislerde nötr ve trafo ısınması, kompanzasyon kondansatörlerinin aşırı yüklenmesi görülebilir. Büyük kurulumlarda harmonik analizi ve gerekirse harmonik filtre ya da reaktörlü kompanzasyon düşünülür.' },
      ],
    },
    {
      id: 'motor-hatti',
      title: 'Motor hattı: kablo, koruma ve tek fazlı motorlar',
      blocks: [
        { p: 'Motor hattının kablosu ve koruması üç şeye göre seçilir: (1) motorun anma akımı ve döşeme koşulları (akım taşıma kapasitesi), (2) çalışmadaki gerilim düşümü (yönetmelik sınırı) ve **kalkıştaki** gerilim düşümü, (3) kalkış akımında açmayan ama kısa devrede kabloyu koruyan bir kısa devre koruması. Aşırı yük koruması termik ya da motor koruma şalteri tarafından yapıldığı için, kısa devre korumasının değeri kablo akım kapasitesinin üzerinde olabilir — yeter ki kısa devrede kabloyu (ve kontaktör-termik grubunu) koruyabilsin; bunun için üreticinin **koordinasyon tablolarına** bakılır.' },
        { formula: 'ΔU% = √3 · I · L · cos φ / (γ · S · U) × 100', where: 'I: akım (A), L: tek yön kablo boyu (m), γ: bakır için 56 m/(Ω·mm²), S: kesit (mm²), U: 400 V. Kalkış anında I = kalkış akımı, cos φ ≈ 0,3–0,5.' },
        { p: `Sınır neden önemli? Elektrik İç Tesisleri Yönetmeliği, yapı bağlantı kutusundan **motora** kadar toplam gerilim düşümünü **%${DU_M}** ile sınırlar (aydınlatma ve prizde %1,5). IEC tabanlı TS HD 60364-5-52’nin bilgi ekinde aydınlatma dışı yükler için %5, kendi trafosu olan tesiste %8 geçer. Türkiye’de projeyi bağlayan, yönetmeliğin %${DU_M} değeridir; projede yürürlükteki metni esas al. Kendi trafon varsa trafodan yapı bağlantı kutusuna kadar da en çok %5 düşebilir. %${DU_M} **bütün yolun** payıdır: ana panodan tali panoya giden hattın düşümünü motor hattınınkine ekle.` },
        {
          example: {
            title: 'Motor hattı kablo ve koruma seçimi',
            q: `${K.P} kW, 400 V, cos φ ${fmt(K.cos, 2)}, verim %${fmt(K.eta * 100, 0)} bir pompa motoru panodan ${K.L} m uzakta, kablo duvar üzerinde kelepçeli (C döşeme yöntemi, PVC yalıtımlı bakır, 30 °C). Direkt yol verilecek (${K.ka} In). Kesit ve koruma ne olmalı?`,
            given: [`P = ${K.P} kW`, `L = ${K.L} m`, `kalkış ${K.ka} In, cos φ kalkış ≈ ${fmt(K.cosA, 1)}`],
            steps: [
              `Anma akımı: I = ${K.P * 1000} / (1,732 × 400 × ${fmt(K.cos, 2)} × ${fmt(K.eta, 2)}) = **${fmt(K_I)} A**; kalkış ≈ ${K.ka} × ${fmt(K_I)} = ${fmt(K_IA, 0)} A.`,
              `Akım kapasitesi (IEC 60364-5-52, PVC, 3 yüklü damar, C yöntemi): 2,5 mm² ≈ 24 A, 4 mm² ≈ 32 A. 2,5 mm² anma akımını taşır ama payı az.`,
              `Çalışmada gerilim düşümü: 2,5 mm² → %${fmt(K_DU25, 2)}, 4 mm² → %${fmt(K_DU4, 2)}. Sınır %${DU_M} olduğuna göre pano öncesi hatta 2,5 mm² ile %${fmt(DU_M - K_DU25, 2)}, 4 mm² ile %${fmt(DU_M - K_DU4, 2)} pay kalır.`,
              `Kalkışta: 2,5 mm² → %${fmt(K_DUA25, 1)}, 4 mm² → %${fmt(K_DUA4, 1)}. Panodaki diğer yüklerin de etkilenmemesi ve motorun rahat kalkması için kalkış düşümünü yaklaşık %5–8’in altında tutmak iyi uygulamadır.`,
              `Koruma: ayar aralığı ${fmt(K_I)} A’i kapsayan (ör. 17–23 A) **motor koruma şalteri**, ${fmt(K_I)} A’e ayarlı + AC-3 değeri yeterli kontaktör. MCB kullanılacaksa kalkış akımında açmaması için genelde D eğrisi ve ayrıca termik röle gerekir.`,
            ],
            result: `4 × 4 mm² kablo (üç faz + PE; motor nötr istemez), motor koruma şalteri ${fmt(K_I)} A ayarlı + kontaktör. Grup döşeme, yüksek ortam sıcaklığı ya da daha uzun hatta düzeltme katsayılarıyla yeniden kontrol et (bkz. **Kablolar ve kesit seçimi**).`,
          },
        },
        {
          table: {
            head: ['Motor (400 V, 4 kutup)', 'Yaklaşık anma akımı', 'Tipik motor koruma şalteri aralığı', 'Tipik kesit (kısa hat, C yöntemi)'],
            rows: [
              ['1,5 kW', '3,4 A', '2,5–4 A', '1,5 mm²'],
              ['3 kW', '6,5 A', '6–10 A', '1,5 mm²'],
              ['5,5 kW', '11 A', '9–14 A', '2,5 mm²'],
              ['7,5 kW', '15 A', '13–18 A', '2,5–4 mm²'],
              ['11 kW', '21 A', '17–23 A', '4 mm²'],
              ['15 kW', '28–29 A', '24–32 A', '6 mm²'],
              ['22 kW', '41 A', '37–50 A', '10 mm²'],
            ],
          },
        },
        { box: 'note', text: 'Tablodaki akımlar tipik IE2/IE3 motorlar için yuvarlak değerlerdir; gerçek ayar her zaman motor etiketinden yapılır. Kesitler yalnız kısa (≈ 20 m’ye kadar) ve tek döşenmiş hat içindir; uzun hatta gerilim düşümü, grup döşemede düzeltme katsayısı kesiti büyütür.' },
        {
          calc: {
            title: 'Motor hattı: çalışmada ve kalkışta gerilim düşümü',
            inputs: [
              { k: 'i', label: 'Motor anma akımı', v: 21.2, unit: 'A' },
              { k: 'c', label: 'cos φ (çalışma)', v: 0.84, unit: '' },
              { k: 'l', label: 'Hat boyu (tek yön)', v: 35, unit: 'm' },
              { k: 's', label: 'Kesit (Cu)', v: 4, options: [[1.5, '1,5 mm²'], [2.5, '2,5 mm²'], [4, '4 mm²'], [6, '6 mm²'], [10, '10 mm²'], [16, '16 mm²'], [25, '25 mm²'], [35, '35 mm²']] },
              { k: 'k', label: 'Kalkış akımı', v: 7, unit: '× In' },
              { k: 'o', label: 'Pano öncesi hattın düşümü', v: 1, unit: '%' },
            ],
            out: (v) => {
              const [i, c, l, s, k, o] = ['i', 'c', 'l', 's', 'k', 'o'].map((x) => Number(v[x]));
              if (!(i > 0) || !(l > 0) || !(k >= 1) || !(o >= 0) || !(c > 0 && c <= 1)) return 'Akım ve boy sıfırdan büyük, cos φ 0 ile 1 arasında, kalkış katı en az 1 olmalı.';
              const d = dU3(i, l, c, s);
              const kd = dU3(i * k, l, K.cosA, s);
              return `Çalışmada motor hattı %${fmt(d, 2)}, pano öncesiyle toplam **%${fmt(d + o, 2)}** → ${d + o <= DU_M ? `%${DU_M} sınırının altında` : `%${DU_M} sınırını aşıyor, kesiti büyüt`}. Kalkışta motor hattında **%${fmt(kd, 1)}** (cos φ ${fmt(K.cosA, 1)} ile)${kd > 8 ? '; motor zor kalkabilir, ışıklar kararır: kesiti büyüt ya da yol verici kullan' : ''}. Kablonun akım kapasitesini ayrıca kontrol et.`;
            },
          },
        },
        { h: 'Tek fazlı motorlar' },
        { p: 'Tek faz sargı döner alan değil, yalnız titreşen (yön değiştiren) bir alan üretir; motor kendiliğinden kalkmaz. Bu yüzden tek fazlı motorlarda ikinci bir **yardımcı sargı** ve onunla seri bir **kondansatör** bulunur; kondansatör yardımcı sargı akımını kaydırarak yapay bir döner alan oluşturur. Ev ve küçük atölyede gördüğün pompa, kompresör, fan, çamaşır makinesi motorları böyledir.' },
        { list: [
          '**Daimi kondansatörlü:** Kondansatör sürekli devrededir; fan ve küçük pompalarda. Kalkış momenti düşüktür.',
          '**Kalkış kondansatörlü:** Büyük kondansatör yalnız kalkışta devrede; devir yükselince santrifüj anahtar ya da kalkış rölesi onu ayırır. Kompresör, betoniyer gibi yükle kalkan makinelerde.',
          '**Çift kondansatörlü:** Biri kalkış, biri çalışma; hem iyi kalkış hem iyi verim.',
          '**Yön değiştirme:** Yardımcı sargının (ya da ana sargının) iki ucu yer değiştirir; şebeke L-N’sini değiştirmek yönü değiştirmez.',
          '**Kondansatör değişimi:** Aynı kapasite (µF) ve en az aynı gerilim (ör. 450 V AC) değerinde, motor kondansatörü sınıfında olmalı. Büyük kondansatör yardımcı sargıyı yakar, küçüğü motorun kalkmamasına yol açar.',
        ] },
        { h: 'Üç fazlı motoru tek fazda çalıştırmak' },
        { p: `Atölyede üç faz yoksa Δ/Y 230/400 V etiketli küçük bir motor **üçgen** bağlanıp 230 V’tan çalıştırılabilir. Üçüncü uca, L ya da N arasına bir motor kondansatörü konur; başlangıç değeri kW başına yaklaşık **${UF_KW} µF**’tır (1,1 kW için ≈ ${fmt(1.1 * UF_KW, 0)} µF, en az 400 V AC, sürekli çalışma sınıfı). Kondansatörü L yerine N’ye almak yönü değiştirir. Bedeli vardır: motor etiket gücünün ancak üçte ikisi kadarını verir, kalkış momenti çok düşer, yaklaşık 2 kW üstünde uygulanmaz. Etiketi Δ/Y 400/690 V olan motor bu yolla çalışmaz.` },
        { table: {
          head: ['Durum', 'Uygun çözüm'],
          rows: [
            ['Boşta kalkan küçük tezgâh (zımpara, küçük testere), ara sıra kullanım', 'Kondansatörlü bağlantı; akımı pensle ölç, hiçbir faz etiket akımını aşmasın'],
            ['Yükle kalkan makine, kompresör, pompa', 'Tek faz girişli frekans konvertörü (genelde 2,2 kW’a kadar)'],
            ['Sürekli çalışan ya da daha büyük motor', 'Dağıtım şirketine üç fazlı bağlantı başvurusu'],
          ],
        } },
        { box: 'warn', title: 'Kondansatör boşaltılır', text: 'Motor kondansatörü enerji kesildikten sonra da yüklü kalabilir. Sökmeden önce uçlarını uygun bir dirençle (ör. birkaç kΩ, birkaç W) boşalt; tornavidayla kısa devre ederek boşaltma — ark ve kıvılcım hem gözüne hem kondansatöre zarar verir.' },
        {
          checklist: {
            id: 'ucfaz-devreye',
            title: 'Motoru ilk kez çalıştırma',
            items: [
              'Etiketin fotoğrafı çekildi; gerilim ve bağlantı (Y ya da Δ) şebekeye uygun.',
              'Köprüler doğru, pabuçlar torklu, PE bağlı, kapak ve rakor kapalı.',
              'Sargı–gövde yalıtım direnci ölçüldü (en az 1 MΩ).',
              'Mil elle dönüyor; kaplin ve kayış koruyucusu takılı, çevrede kimse yok.',
              'Giriş gerilimleri: üç faz arası yaklaşık 400 V ve birbirine yakın.',
              'Kısa bir “tık”la yön kontrol edildi (ters dönmesi yasak makinede kaplin ayrıkken).',
              'Kalkış süresi ve sesi normal; koruma açmadı.',
              'Yükte üç fazın akımı ölçüldü: etiket akımını aşmıyor, birbirine yakın.',
              'Stop, acil stop ve termik test butonu motoru durdurdu.',
              'Yarım saat sonra gövde ve klemens sıcaklığına bakıldı; değerler yazıldı.',
            ],
          },
        },
        { box: 'mistake', title: '“Kalkmıyor, iterek çalıştırdım”', text: 'Uğuldayıp kalkmayan tek fazlı motoru elle döndürerek çalıştırmak, arızalı kondansatör ya da kalkış anahtarını gizler; motor her kalkışta zorlanır ve sargı yanar. Kondansatörü kapasite ölçen multimetreyle ölç, değer etiketin %10 kadar altına düşmüşse değiştir.' },
      ],
    },
    {
      id: 'ariza-kompanzasyon',
      title: 'Motor arızaları, ölçümler ve kompanzasyon',
      blocks: [
        { p: 'Motor arızalarının büyük kısmı ya mekanik (rulman, kaplin hizası, sıkışan yük) ya da elektriksel besleme kaynaklıdır (gevşek bağlantı, faz kopması, düşük gerilim, yanlış bağlantı). Sargı arızası çoğu zaman bunların sonucudur. Motoru söktürmeden önce aşağıdaki sırayla ölç.' },
        { steps: [
          '**Gözle ve kulakla:** Koku (yanık vernik), renk değişimi, klemens kutusunda kararmış pabuç, fan kapağında tıkanma, rulman sesi, titreşim.',
          '**Besleme:** Motor klemensinde üç fazlar arası gerilimi ölç (çalışırken ve kalkışta). Fazlar arası fark birkaç voltu geçmemeli; bir faz yoksa motor uğuldar ve kalkmaz.',
          '**Akım:** Pens ampermetreyle üç faz akımını ölç; etiket akımıyla ve birbiriyle karşılaştır. Akım dengesizliği genelde gerilim dengesizliğinin birkaç katıdır.',
          '**Sargı direnci:** Enerjiyi kes, köprüleri sök, her sargının (U1-U2, V1-V2, W1-W2) direncini düşük direnç ölçebilen bir ölçü aletiyle ölç. Üç değer birbirine çok yakın olmalı; sapma genelde **%5**’i (iyi motorda %2’yi) aşmamalı. Büyük sapma sipir kısa devresi ya da gevşek iç bağlantı gösterir.',
          '**Yalıtım direnci:** Köprüler sökülü, sargılar ile gövde arasında ve sargılar arasında yalıtım ölçerle ölç (400 V’luk motorlarda genelde 500 V DC test gerilimi). Değer 1 MΩ’un altındaysa motoru çalıştırma; nemlenmiş olabilir, kurutulur ve tekrar ölçülür. Sağlam ve kuru bir motorda değerler genelde yüzlerce MΩ’dur.',
          '**Mekanik:** Mili elle çevir (kaplini sökerek); sıkı, takılan ya da boşluklu dönüyorsa rulmana bak.',
        ] },
        { box: 'warn', title: 'Yalıtım ölçerken', text: 'Yalıtım ölçümünden önce motoru sürücüden, yumuşak yol vericiden ve elektronik kumanda kartlarından **tamamen ayır**; test gerilimi elektroniği bozar. Ölçümden sonra sargı bir kondansatör gibi yüklü kalır; ölçü aletinin boşaltmasını bekle ya da uçları toprağa boşalt.' },
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Kontrol / çözüm'],
            rows: [
              ['Uğulduyor, kalkmıyor', 'Bir faz yok; tek fazlıda kondansatör arızası; yük sıkışmış', 'Üç faz gerilimi, sigortalar, kontaktör kontakları; kondansatör; mili elle çevir'],
              ['Termik sık atıyor', 'Aşırı yük, düşük gerilim, faz dengesizliği, yanlış ayar, sık kalkış', 'Akım ve gerilim ölç; ayarı etikete göre kontrol et; makineyi incele'],
              ['Aşırı ısınıyor', 'Fan/kapak tıkalı, yanlış bağlantı (Y yerine Δ ya da tersi), aşırı yük, sürücüde düşük devir', 'Etiket-bağlantı uyumu, akım, soğutma'],
              ['Ters dönüyor', 'Faz sırası değişmiş', 'İki fazı yer değiştir; faz sırası rölesi'],
              ['Titreşim ve ses', 'Rulman, kaplin hizası, gevşek kaide, dengesiz pervane', 'Mekanik bakım; elektriksel ise faz dengesizliği'],
              ['RCD açıyor', 'Sargı-gövde yalıtım hatası, nemli klemens kutusu, sürücü kaçak akımı', 'Yalıtım ölçümü; sürücüde RCD tipi ve filtre'],
            ],
          },
        },
        { h: 'Reaktif güç ve kompanzasyon' },
        { p: 'Motorlar manyetik alan oluşturmak için şebekeden **reaktif güç** (kVAr) çeker. Reaktif güç iş yapmaz ama kablolarda, trafoda akım olarak dolaşır, kayıp ve gerilim düşümü yaratır; cos φ düşer. Sanayi ve ticari aboneliklerde endüktif ve kapasitif reaktif tüketimin aktif tüketime oranı belirli sınırları aşarsa reaktif bedel faturalanır; sınır aşılınca yalnız aşan kısım değil, o tür reaktif tüketimin tamamı bedellendirilir.' },
        {
          table: {
            head: ['Bağlantı', 'Endüktif sınır (kVArh / kWh)', 'Kapasitif sınır (kVArh / kWh)', 'Endüktif sınırın karşılığı'],
            rows: [
              ['50 kVA ve üstü', 'en çok %20', 'en çok %15', `cos φ ≈ ${fmt(Math.cos(Math.atan(0.2)), 2)} ve üstü`],
              ['50 kVA altı', 'en çok %33', 'en çok %20', `cos φ ≈ ${fmt(Math.cos(Math.atan(0.33)), 2)} ve üstü`],
              ['Tek fazlı ve 15 kW’a kadar aboneler', 'kapsam dışı', 'kapsam dışı', '—'],
            ],
          },
        },
        { p: `Oranlar bir faturalama dönemindeki toplam tüketime göre hesaplanır; güncel EPDK tarifesini ve dağıtım şirketinin uygulamasını kontrol et. Tablodan çıkan önemli sonuç: “cos φ 0,95 yeter” sözü 50 kVA üstünde **yanlıştır**. cos φ 0,95’te endüktif oran %${fmt(C_R95, 0)}’tür, %20 sınırını aşar.` },
        { p: 'Çözüm, yükün yanına kondansatör bağlayıp reaktif gücü yerinde üretmektir (**kompanzasyon**). Üç yol vardır: tek tek motorun klemensine sabit kondansatör (bireysel), bir grup yükün panosuna (grup) ya da ana panoya reaktif güç rölesiyle kademe kademe devreye giren kondansatör grupları (merkezi, otomatik). Konut abonelerinde genelde kompanzasyon gerekmez.' },
        { formula: 'Q<sub>c</sub> = P · (tan φ<sub>1</sub> − tan φ<sub>2</sub>)', where: 'P: aktif güç (kW), φ1: mevcut, φ2: hedef güç katsayısı açısı; Q c: gereken kondansatör gücü (kVAr).' },
        {
          example: {
            title: 'Kompanzasyon kondansatörü hesabı',
            q: `Bir atölyenin ortalama aktif yükü ${C.P} kW, cos φ ${fmt(C.c1, 2)}. Kurulu gücü 50 kVA’nın üstünde, yani endüktif oran %20’yi aşmamalı. Payı da düşünüp güç katsayısını ${fmt(C.c2, 2)}’a çıkarmak için kaç kVAr kondansatör gerekir? Akım ne kadar azalır?`,
            given: [`P = ${C.P} kW`, `cos φ1 = ${fmt(C.c1, 2)}`, `cos φ2 = ${fmt(C.c2, 2)}`, 'U = 400 V'],
            steps: [
              `tan φ1 = tan(arccos ${fmt(C.c1, 2)}) = ${fmt(C_T1, 3)}; tan φ2 = tan(arccos ${fmt(C.c2, 2)}) = ${fmt(C_T2, 3)}.`,
              `Şimdiki endüktif oran tan φ1 = %${fmt(C_R1, 0)}: sınırın çok üstünde.`,
              `Q c = ${C.P} × (${fmt(C_T1, 3)} − ${fmt(C_T2, 3)}) = **${fmt(C_Q, 1)} kVAr** → bir üst kademe toplamı: **${C_QS} kVAr**. Bununla kalan endüktif oran ≈ %${fmt(C_R2, 0)}.`,
              `Görünür güç ${fmt(C_S1, 1)} kVA’dan ${fmt(C_S2, 1)} kVA’ya iner; hat akımı ${fmt(C_I1, 1)} A’den ${fmt(C_I2, 1)} A’e düşer.`,
              `${C_QS} kVAr’lık üç fazlı kondansatörün akımı I = ${C_QS * 1000} / (1,732 × 400) = ${fmt(C_IC, 1)} A; üçgen bağlı bankta faz başına kapasite ≈ ${fmt(C_UF, 0)} µF.`,
            ],
            result: `≈ ${C_QS} kVAr; kademeli (ör. 5 + 10 + 10 + 15 kVAr) otomatik kompanzasyon panosuyla yük değiştikçe devreye girecek şekilde kurulur.`,
          },
        },
        {
          calc: {
            title: 'Reaktif oran denetimi (faturadaki endekslerle)',
            inputs: [
              { k: 'a', label: 'Aktif tüketim', v: 12000, unit: 'kWh' },
              { k: 'e', label: 'Endüktif', v: 3000, unit: 'kVArh' },
              { k: 'c', label: 'Kapasitif', v: 600, unit: 'kVArh' },
              { k: 's', label: 'Bağlantı', v: 1, options: [[1, '50 kVA ve üstü'], [2, '50 kVA altı']] },
              { k: 'h', label: 'Aylık çalışma', v: 240, unit: 'saat' },
            ],
            out: (v) => {
              const [a, e, c, h] = ['a', 'e', 'c', 'h'].map((x) => Number(v[x]));
              if (!(a > 0) || !(e >= 0) || !(c >= 0) || !(h > 0)) return 'Aktif tüketim ve saat sıfırdan büyük, reaktif değerler sıfır ya da pozitif olmalı.';
              const [le, lc] = Number(v.s) === 1 ? [20, 15] : [33, 20];
              const re = (e / a) * 100;
              const rc = (c / a) * 100;
              const q = Math.max(0, e - (a * le) / 100) / h;
              return `Endüktif **%${fmt(re, 1)}** (sınır %${le}) ${re > le ? `→ **aşıyor**; çalışma saatlerinde ortalama en az ${fmt(q, 1)} kVAr eksik` : '→ uygun'} · kapasitif **%${fmt(rc, 1)}** (sınır %${lc}) ${rc > lc ? '→ **aşıyor**; kademeler geç bırakıyor ya da uzun kablo, LED ve UPS yükü kapasitif' : '→ uygun'}. Güncel tarifeyi kontrol et.`;
            },
          },
        },
        { list: [
          '**Bireysel motor kompanzasyonu:** Kondansatör gücü motorun boştaki reaktif gücünü aşmamalı (yaygın kural: boştaki reaktif gücün ~%90’ı). Fazlası, motor şebekeden ayrıldığında kondansatörle **kendi kendini uyarır** ve uçlarda tehlikeli gerilim kalır; yıldız-üçgen ve sürücülü motorlarda motor klemensine kondansatör bağlanmaz.',
          '**Aşırı kompanzasyon:** Yük azaldığında kondansatörler devrede kalırsa kapasitif reaktif ceza ve gerilim yükselmesi olur; otomatik rölenin kademe ayarı bunu önler.',
          '**Harmonik:** Sürücüsü çok tesiste kondansatörler harmoniklerle rezonansa girip ısınır, şişer; reaktörlü (detuned) kompanzasyon gerekir.',
          '**Boşaltma:** Kondansatörlerde deşarj direnci bulunur; yine de bakımdan önce gerilimin sıfıra indiğini ölç.',
        ] },
        { box: 'tip', text: 'Kompanzasyon panosunu devreye alırken reaktif rölenin akım trafosu fazı ile ölçtüğü gerilim fazlarının doğru eşlendiğini kontrol et; yanlış fazdan ölçen röle kondansatörleri yanlış zamanda açar-kapatır. Akım trafosu ana şalterin şebeke tarafında, tüm yükleri ve kondansatörleri görecek yerde olmalıdır.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          '230/400 V şebekede faz-nötr 230 V, fazlar arası 400 V; dengeli üç faz yükte P = √3·U·I·cos φ ve nötr akımı ≈ 0.',
          `Senkron devir n s = 60·f/p: 50 Hz’de ${NS.join(' / ')} d/d. Rotor biraz geride döner (kayma %2–6).`,
          'Etiket akımı termik ayarının, etiket gerilimi bağlantının kaynağıdır: sargı küçük gerilimi görmeli. 230/400 V motor 400 V’ta yıldız, 400/690 V motor üçgen.',
          'Klemens kutusu: alt sıra U1-V1-W1, üst sıra W2-U2-V2. Yıldızda üst sıra tek köprü, üçgende üç dikey köprü.',
          'Yön değiştirmek için iki fazı yer değiştir; ileri-geride iki kontaktör birbirini NC kontaklarla ve mekanik kilitle kilitler.',
          'Kontaktör: A1-A2 bobin, 1-2/3-4/5-6 ana, 13-14 NO, 21-22 NC. Termik: 95-96 NC kumandaya seri, 97-98 NO arıza sinyali.',
          'Mühürleme: start’a paralel K1 13-14; stop’lar seri, start’lar paralel. Elektrik gelince motor kendiliğinden kalkmaz.',
          `Yıldız-üçgen kalkış akımını ve momentini 1/3’e düşürür (~${fmt(YD_K)} In); termik sargı hattındaysa ayar In/√3.`,
          'VFD: blendajlı kablo, 360° topraklama, gerekirse B tipi RCD; çıkışta kontaktörle anahtarlama yapılmaz.',
          'Kompanzasyon: Q c = P·(tan φ1 − tan φ2); motor klemensindeki kondansatör boştaki reaktif gücü aşmamalı. 50 kVA üstünde endüktif oran en çok %20, kapasitif en çok %15.',
          `Motor hattında toplam gerilim düşümü yapı bağlantı kutusundan motora en çok %${DU_M}; kalkıştaki düşümü ayrıca hesapla.`,
          'Otomatik çalışan pompa kendiliğinden kalkar: bakımda seçici şalter yetmez, ana şalter kilitlenir.',
        ] },
        { check: [
          { q: 'Etiketi “Δ/Y 230/400 V” olan bir motoru 400 V şebekede nasıl bağlarsın? Neden?', a: 'Yıldız. Sargı 230 V’luktur; yıldızda her sargı 400/√3 = 230 V görür. Üçgen bağlarsan sargı 400 V görür ve yanar.' },
          { q: `${fmt(E1.P)} kW, 400 V, cos φ ${fmt(E1.cos, 2)}, η %${fmt(E1.eta * 100)} motorun akımı yaklaşık kaç A?`, a: `I = ${E1.P * 1000} / (1,732 × 400 × ${fmt(E1.cos, 2)} × ${fmt(E1.eta, 3)}) ≈ ${fmt(E1_I)} A.` },
          { q: 'Mühürleme kontağı nereye bağlanır, hangi numaralı kontaktır?', a: 'Start butonuna paralel; kontaktörün normalde açık yardımcı kontağı, genelde 13-14.' },
          { q: 'İleri-geri devresinde elektriksel kilitleme nasıl yapılır?', a: 'K1 bobininin yoluna K2’nin NC (21-22) kontağı, K2 bobininin yoluna K1’in NC kontağı seri bağlanır; ayrıca mekanik kilit önerilir.' },
          { q: 'Bir motor 1460 d/d dönüyor. Kaç kutupludur, kayması yaklaşık ne kadar?', a: '4 kutuplu (senkron 1500 d/d); s = (1500 − 1460)/1500 ≈ %2,7.' },
          { q: 'Yıldız-üçgen yol vermede termik K1’in altında. Etiket akımı 40 A ise ayar ne olur?', a: `40 / √3 ≈ ${fmt(40 / SQ3)} A; termik sargı (faz) akımını görür.` },
          { q: 'Termik röle kısa devreye karşı korur mu?', a: 'Hayır. Yalnız aşırı yüke (ve faz kopmasına) karşı korur; kısa devre koruması sigorta, MCB ya da motor koruma şalterinin manyetik açmasıyla yapılır.' },
          { q: 'Frekans konvertörlü motorda 30 mA A tipi RCD sık açıyor ya da hiç açmıyor; ne düşünürsün?', a: 'Sürücünün yüksek frekanslı kaçak akımı anlamsız açmaya, DC kaçak akım ise A tipinin körleşmesine yol açabilir. Üreticinin önerisine göre B tipi (gerekirse uygun duyarlılıkta) RCD, EMC filtresi ve blendaj bağlantısı kontrol edilir.' },
          { q: 'Sargı dirençleri 2,10 Ω, 2,12 Ω ve 2,45 Ω ölçüldü. Yorumun?', a: 'Üçüncü sargı diğerlerinden ~%16 farklı; %5 sınırının çok üstünde. İç bağlantı ya da sipir arızası şüphesi; motor sargı atölyesine gönderilir.' },
          { q: `${C.P} kW yükte cos φ’yi ${fmt(C.c1, 2)}’ten ${fmt(C.c2, 2)}’a çıkarmak için kaç kVAr gerekir?`, a: `Q c = ${C.P} × (${fmt(C_T1, 3)} − ${fmt(C_T2, 3)}) ≈ ${fmt(C_Q, 1)} kVAr; pratikte ${C_QS} kVAr kademeli.` },
        ] },
      ],
    },
  ],
  quiz: [
    soru(2, 'Etiketi Δ/Y 400/690 V olan motor 400 V şebekeye nasıl bağlanır?', 'Üçgen; sargı 400 V’luktur', ['Yıldız; sargı 230 V’luktur', 'Yıldız; büyük gerilim yıldızındır', 'Bağlanamaz; 690 V şebeke gerekir'], 'Küçük değer üçgenin gerilimidir. 400 V şebekede üçgen bağlanınca her sargı kendi anma gerilimini görür.'),
    soru(0, '5,5 kW, 400 V, cos φ 0,85, verim %88 motorun anma akımı yaklaşık kaç amperdir?', `${fmt(q1)} A`, [`${fmt(q1 * SQ3)} A`, `${fmt(q1 * 0.88)} A`, `${fmt(q1 * 0.85 * 0.88)} A`], `I = 5500 / (1,732 × 400 × 0,85 × 0,88) = ${fmt(q1)} A. √3’ü unutan ${fmt(q1 * SQ3)} A, verimi unutan ${fmt(q1 * 0.88)} A bulur.`),
    soru(3, '6 kutuplu bir motor 50 Hz’de 960 d/d dönüyor. Kayması kaçtır?', '%4', ['%36', '%0,4', '%20'], '6 kutup 3 kutup çiftidir: n = 60 × 50 / 3 = 1000 d/d. s = (1000 − 960) / 1000 = %4.'),
    soru(1, 'Start’a basınca motor çalışıyor, butonu bırakınca duruyor. İlk bakacağın yer neresi?', 'K1’in 13-14 yardımcı kontağı ve telleri', ['Termiğin 95-96 kontağı', 'Kumanda sigortası F3', 'Motorun yıldız köprüsü'], 'Start basılıyken çalıştığına göre F3, 95-96, stop ve bobin sağlamdır. Eksik olan, start’a paralel mühürleme yoludur.'),
    soru(2, 'İleri-geri devresinde K1 bobininin yoluna hangi kontak seri bağlanır?', 'K2’nin NC kontağı (21-22)', ['K1’in NC kontağı (21-22)', 'K2’nin NO kontağı (13-14)', 'Termiğin NO kontağı (97-98)'], 'K2 çekiliyken kendi NC’si açılır ve K1’in yolunu keser. K1’in kendi NC’si konursa kontaktör titrer.'),
    soru(0, 'Termik röle neye karşı koruma sağlamaz?', 'Kısa devreye', ['Uzun süren aşırı yüke', 'Bir fazın kopmasına', 'Sıkışan pompanın çektiği akıma'], 'Bimetal yavaş ısınır. Kısa devreyi önündeki sigorta, MCB ya da motor koruma şalterinin manyetik açması keser.'),
    soru(3, 'Etiket akımı 22 A olan motora yıldız-üçgen yol veriliyor; termik K1’in altında. Ayar kaç amper olur?', `${fmt(22 / SQ3)} A`, ['22,0 A', `${fmt(22 * SQ3)} A`, `${fmt(22 / 3)} A`], `Termik sargı akımını görür: 22 / 1,732 = ${fmt(22 / SQ3)} A. 22 A’e ayarlanırsa motor aşırı yükte korunmaz.`),
    soru(1, 'Yıldız-üçgen yol verme hangi yük için uygun değildir?', 'Dolu kalkan konveyör', ['Vanası kısık santrifüj pompa', 'Fan', 'Boşta kalkan testere'], 'Yıldızda kalkış momenti üçte bire düşer. Yükle kalkan makine hızlanamaz, üçgene geçişte akım darbesi büyür.'),
    soru(2, '15 A çeken üç fazlı motor, 50 m uzakta, 2,5 mm² bakır, cos φ 0,85. Motor hattındaki gerilim düşümü yaklaşık yüzde kaçtır?', `%${fmt(q2, 1)}`, [`%${fmt(q2 / SQ3, 1)}`, `%${fmt(q2 * 2, 1)}`, `%${fmt(q2 / 2.5, 1)}`], `ΔU% = 1,732 × 15 × 50 × 0,85 / (56 × 2,5 × 400) × 100 = %${fmt(q2, 1)}. Üç fazda uzunluk tek yön alınır; 2 ile çarpan %${fmt(q2 * 2, 1)}, √3’ü unutan %${fmt(q2 / SQ3, 1)} bulur.`),
    soru(0, 'Üç fazlı motorun dönüş yönünü değiştirmek için ne yaparsın?', 'İki fazın yerini değiştirirsin', ['Üç fazı birer sıra kaydırırsın', 'Nötr ile bir fazı değiştirirsin', 'Yıldız köprüsünü üçgene çevirirsin'], 'Üçünü birden kaydırmak faz sırasını değiştirmez, yön aynı kalır. Köprüyü değiştirmek sargı gerilimini değiştirir, motoru yakabilir.'),
    soru(3, 'Kurulu gücü 80 kVA olan atölyenin aylık tüketimi 10 000 kWh aktif, 2400 kVArh endüktif, 900 kVArh kapasitif. Sonuç nedir?', 'Endüktif sınır aşılmış; kapasitif uygun', ['İkisi de sınırın altında', 'Kapasitif sınır aşılmış; endüktif uygun', 'İki sınır da aşılmış'], 'Endüktif oran %24, sınır %20. Kapasitif oran %9, sınır %15. 50 kVA altı olsaydı endüktif sınır %33 olurdu.'),
    soru(1, 'Üç fazlı girişli frekans konvertörünün önüne kaçak akım rölesi gerekiyorsa hangi tip düşünülür?', 'B tipi', ['AC tipi', 'A tipi', 'F tipi'], 'Üç fazlı doğrultucuda toprak hatası düz akım bileşeni taşır; A ve F tipi körleşebilir. Üreticinin belgesine de bak.'),
    soru(2, 'Sürücü ile motor arasındaki blendajlı kablonun blendajı nasıl bağlanır?', 'İki uçta, kelepçeyle çepeçevre PE’ye', ['Yalnız motor tarafında, burularak', 'Hiç bağlanmaz; yalıtılır', 'Yalnız pano tarafında, ince bir telle nötre'], 'Yüksek frekanslı akım için geniş yüzeyli, kısa bağlantı gerekir. Burulmuş “domuz kuyruğu” bu işi görmez.'),
    soru(0, 'Pompa “otomatik” konumda ve duruyor. Klemens kutusunu açmadan önce ne yaparsın?', 'Ana şalteri indirir, kilitler, gerilim yokluğunu ölçersin', ['Seçici şalteri 0’a alman yeter', 'Stop butonuna basıp hemen açarsın', 'Şamandırayı elinle kaldırırsın'], 'Seçici şalter ve stop yalnız kumandayı keser; motor klemensine giden devre ayrılmış sayılmaz, biri şalteri geri çevirebilir.'),
    soru(3, 'Kontaktör çekti ama motor uğulduyor ve dönmüyor. En olası sebep nedir?', 'Fazlardan biri motora gelmiyor', ['Mühürleme kontağı açık', 'Kumanda sigortası atmış', 'Sinyal lambası yanmış'], 'İki fazla kalan motor döner alan üretemez ve büyük akım çeker. Hemen durdur; sigorta, ana kontak ve klemensleri kontrol et.'),
    soru(1, '4 kW, 1440 d/d motorun mil momenti yaklaşık kaç N·m’dir?', `${fmt((9550 * 4) / 1440)} N·m`, [`${fmt((9550 * 4) / 1500 / SQ3)} N·m`, `${fmt((955 * 4) / 1440)} N·m`, `${fmt((9550 * 4) / 2880)} N·m`], `M = 9550 × 4 / 1440 = ${fmt((9550 * 4) / 1440)} N·m. Devir kutup sayısına göre etiketten alınır; 2880 d/d iki kutuplu motorundur.`),
  ],
};
