// Seviye 21 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l21.js içindedir.
import { MOTORS, PROPS, BATTERIES, PRESETS as DESIGNS } from '../drone/catalog.js';
import { motorPoint, propCoeffs, cellOCV, analyze } from '../drone/design.js';
import { yuzde, yuzdede } from '../drone/ek.js';
import { CF as CFP, MX as MXP } from '../presets-drone2.js';
import { MISSIONS2, canyonSides, heartPt } from '../drone/missions2.js';
import { OLC21, D21H, gsd21, adim21, aralik21, DURAK21, turBoyu21, enYakin21, ikiOpt21, DUR21, durus21, DUS21, vSon21, vDus21 } from './l21.js';
import { sketch, sym, ARROW_DEF, plot } from './kit.js';

// ------------------------------------------------------------------ konu anlatımı: sayılar ve şekiller
// Örneklerdeki bütün sayılar aşağıdaki sabitlerden ve simülatörün kendi modelinden (drone/design.js) üretilir.
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');

/** Tam sayı; beş ve daha çok basamakta binlik boşluğu (29 400). */
const bin = (v) => {
  const s = String(Math.round(v));
  return (s.length > 4 ? s.replace(/\B(?=(\d{3})+$)/g, ' ') : s).replace('-', '−');
};

/** Bilimsel gösterim: 2,82·10⁻⁴ */
const sci = (v, d = 2) => {
  const [m, e] = v.toExponential(d).split('e');
  const up = { '-': '⁻', '+': '', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return `${m.replace('.', ',')}·10${[...e].map((ch) => up[ch]).join('')}`;
};

const G0 = 9.81;

const RHO0 = 1.225;

const IN = 0.0254;

const rad = (deg) => (deg * Math.PI) / 180;

const deg = (r) => (r * 180) / Math.PI;

/** İtki standı (21.1, 21.2): 2207 2450KV + 5×4,3×3, pil 16,0 V / 26 mΩ, iki güç kablosu 1 mΩ. */
const ST = { m: MOTORS.m2207a, p: PROPS.p5, E: 16.0, Rpil: 0.026, Rkablo: 0.002 };

function standAt(thr) {
  const R = ST.Rpil + ST.Rkablo;
  const at = (V) => {
    const mp = motorPoint(ST.m, ST.p, thr * V * 0.985);
    return { mp, Ibat: mp.I * thr };
  };
  let lo = ST.E * 0.5;
  let hi = ST.E;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (ST.E - at(mid).Ibat * R > mid) lo = mid;
    else hi = mid;
  }
  const V = (lo + hi) / 2;
  const { mp, Ibat } = at(V);
  return { V, Vpil: ST.E - Ibat * ST.Rpil, rpm: mp.rpm, n: mp.rpm / 60, I: mp.I, Ibat, g: (mp.T / G0) * 1000, N: mp.T, P: V * Ibat };
}

/** ESC'nin darbe genişliğinden gaz hesabı (parts/drone.js escStep ile aynı). */
const escThr = (us, min = 1000, max = 2000) => Math.max(0, Math.min(1, (us - min - 20) / (max - min - 20)));

const CT5 = propCoeffs(ST.p).ct;

const D5 = ST.p.d * IN;

const S25 = standAt(0.25);

const S50 = standAt(0.5);

const S75 = standAt(0.75);

const S100 = standAt(1);

const thrustCurve = plot({
  series: [
    { fn: (g) => standAt(g).g, label: 'itki standı (model)', color: '#38bdf8', n: 50 },
    { fn: (g) => S100.g * g * g, label: 'ideal: itki ∝ gaz²', color: '#f59e0b', dash: true },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: Math.ceil(S100.g / 200) * 200 + 200,
  xlabel: 'gaz (0–1)',
  ylabel: 'itki (g)',
  marks: [{ x: 0.5, y: S50.g, label: `%50 gaz: ${bin(S50.g)} g` }],
});

const stepFig = plot({
  series: [
    { pts: [[0, 0], [0.3, 0], [0.3, 1], [1.5, 1]], label: 'hedef', color: '#94a3b8', dash: true },
    { fn: (t) => (t < 0.3 ? 0 : 1 - Math.exp(-(t - 0.3) * 9) * Math.cos((t - 0.3) * 16) * 1), label: 'az sönümlü', color: '#f59e0b' },
    { fn: (t) => (t < 0.3 ? 0 : 1 - Math.exp(-(t - 0.3) * 14)), label: 'iyi', color: '#22c55e' },
  ],
  x0: 0,
  x1: 1.5,
  y0: -0.1,
  y1: 1.5,
  xlabel: 'zaman (s)',
  ylabel: 'açı / hedef',
});

// ---- 21.1 itki standı
const standFig = sketch(
  `${ARROW_DEF}${sym.box(38, 75, 56, 30, 'Pot A0')}${sym.arrow(66, 75, 93, 75)}${sym.box(128, 75, 70, 30, 'Arduino')}${sym.arrow(163, 75, 198, 75)}${sym.text(180, 53, '1000–2000 µs', 'sk-al')}` +
    `${sym.box(228, 75, 60, 30, 'ESC')}${sym.arrow(258, 75, 288, 75)}${sym.box(326, 75, 76, 30, 'Motor+perv.')}` +
    `${sym.box(228, 22, 64, 26, 'LiPo 4S')}${sym.wire([[228, 35], [228, 60]])}` +
    `${sym.arrow(326, 90, 326, 125)}${sym.text(334, 112, 'itki', 'sk-al', 'start')}${sym.box(326, 140, 80, 30, 'Yük hücresi')}` +
    `${sym.arrow(286, 140, 163, 140, 'mV düzeyinde fark')}${sym.box(128, 140, 70, 30, 'HX711')}${sym.arrow(128, 125, 128, 90)}${sym.text(136, 112, 'DT 3 · SCK 2', 'sk-al', 'start')}`,
  380,
  165,
);

const HX = { sifir: 84213, katsayi: 420, gram: 300 };

const HX_HAM = HX.sifir + HX.gram * HX.katsayi;

const NK = { rpm1: 8000, g1: 250, rpm2: 12000 };

const NK_G2 = NK.g1 * (NK.rpm2 / NK.rpm1) ** 2;

const T50_N = CT5 * RHO0 * S50.n ** 2 * D5 ** 4;

const TIP = Math.PI * D5 * S100.n;

const standRow = (pct, s) => [`%${pct}`, bin(s.rpm), `${bin(s.g)} g`, `${fmt(s.Ibat, 1)} A`, `${fmt(s.g / s.P, 1)} g/W`];

// ---- 21.2 KV, ESC, LiPo
/** Servo darbesi zaman diyagramı: 20 ms çerçeve içinde 1000 / 1500 / 2000 µs. */
const pwmFig = (() => {
  const x0 = 70;
  const W = 240; // 20 ms
  const k = W / 20; // px / ms
  const row = (y, ms, left, right) =>
    `<path class="sk-w" d="M${x0 - 14} ${y} H${x0} V${y - 20} H${x0 + ms * k} V${y} H${x0 + W} V${y - 20} H${x0 + W + ms * k} V${y} H${x0 + W + 50}"/>` + sym.text(x0 - 18, y - 6, left, 'sk-t', 'end') + sym.text(x0 + 46, y - 26, right, 'sk-al', 'start');
  const guide = (x) => `<path class="sk-s" style="stroke-width:.7;stroke-dasharray:2 3;opacity:.55" d="M${x} 14 V150"/>`;
  return sketch(
    `${ARROW_DEF}${guide(x0)}${guide(x0 + W)}${row(50, 1, '1000 µs', 'motor durur (silahlanma)')}${row(95, 1.5, '1500 µs', 'yaklaşık yarım gaz')}${row(140, 2, '2000 µs', 'tam gaz')}` +
      `<path class="sk-a" d="M${x0} 160 H${x0 + W}" marker-end="url(#ar)" marker-start="url(#ar)"/>${sym.text(x0 + W / 2, 174, 'çerçeve: 20 ms (50 Hz)', 'sk-al')}`,
    380,
    180,
  );
})();

const lipoFig = plot({
  series: [{ fn: (s) => 4 * cellOCV(s, 'lipo'), label: '4S LiPo, yüksüz', color: '#38bdf8' }],
  x0: 0,
  x1: 1,
  y0: 12.5,
  y1: 17,
  xlabel: 'şarj durumu (0 = boş, 1 = dolu)',
  ylabel: 'paket gerilimi (V)',
  hlines: [{ y: 14.8, label: 'nominal 14,8 V' }, { y: 13.2, label: 'boş 13,2 V' }],
});

const KV = { kv: ST.m.kv, V: ST.E };

const KV_RPM0 = KV.kv * KV.V;

const PW = { us: 1450 };

const PW_THR = escThr(PW.us);

const B4 = BATTERIES.b4s1300;

const BAT = { ah: B4.mah / 1000, c: B4.c, I: Math.round(S75.Ibat) };

const BAT_V = ST.E - BAT.I * ST.Rpil;

const BAT_C = BAT.I / BAT.ah;

const BAT_MIN = ((0.8 * BAT.ah) / BAT.I) * 60;

const usRow = (us) => [`${us} µs`, `%${bin(escThr(us) * 100)}`];

// ---- 21.3 tasarım hesabı: atölyenin kendi çözümleyicisinden (design.js analyze)
const AN = Object.fromEntries(Object.entries(DESIGNS).map(([k, s]) => [k, analyze(s)]));

const gTot = (a) => (a.full.thrust / G0) * 1000;

 // tam gaz toplam itki (g)
const designRow = (k) => [DESIGNS[k].name, `${bin(AN[k].weight.total)} g`, fmt(AN[k].tw, 1), `%${bin(AN[k].hoverThr * 100)}`, `${fmt(AN[k].tHover, 1)} dk`, `${fmt(AN[k].tAgg, 1)} dk`];

const powerFig = sketch(
  `${ARROW_DEF}${sym.box(46, 60, 72, 34, 'LiPo')}${sym.arrow(82, 60, 126, 60)}${sym.text(104, 48, 'toplam', 'sk-al')}${sym.box(176, 60, 100, 44, '4’ü 1 arada ESC')}` +
    [20, 48, 76, 104].map((y, i) => `${sym.arrow(226, 60, 290, y)}${sym.box(318, y, 52, 22, `M${i + 1}`)}`).join('') +
    `${sym.text(350, 126, 'motor başına akım', 'sk-al', 'end')}` +
    `${sym.box(176, 146, 100, 30, 'Uçuş kartı')}${sym.arrow(152, 82, 152, 131)}${sym.text(146, 110, 'BEC 5 V', 'sk-al', 'end')}${sym.arrow(200, 131, 200, 82)}${sym.text(206, 110, '4 × gaz sinyali', 'sk-al', 'start')}` +
    `${sym.box(320, 152, 80, 26, 'Alıcı, GPS')}${sym.arrow(280, 152, 226, 148)}`,
  380,
  172,
);

/** Ağırlık sarmalı: 5" gövdede aynı hücre tipinden daha büyük pil. Askı akımı ∝ kütle^1,5 (itki için gereken güç). */
const SP = { m0: AN.fs5.weight.total - BATTERIES.b4s1300.weight, k: BATTERIES.b4s1300.weight / BATTERIES.b4s1300.mah, mRef: AN.fs5.weight.total, iRef: AN.fs5.hover.Ibat };

const spiralT = (mah) => (((mah / 1000) * 0.8 * 0.9) / (SP.iRef * ((SP.m0 + SP.k * mah) / SP.mRef) ** 1.5)) * 60;

const SP_BEST = (2 * SP.m0) / SP.k;

const spiralFig = plot({
  series: [{ fn: spiralT, label: 'askı süresi (dk)', color: '#22c55e' }],
  x0: 500,
  x1: 12000,
  y0: 0,
  y1: Math.ceil(spiralT(SP_BEST) / 5) * 5 + 5,
  xlabel: 'pil kapasitesi (mAh)',
  ylabel: 'askı süresi (dk)',
  marks: [{ x: SP_BEST, y: spiralT(SP_BEST), label: `tepe ≈ ${bin(SP_BEST / 100) * 100} mAh` }],
  ticksX: [2000, 4000, 6000, 8000, 10000, 12000],
});

const HX6 = AN.hex;

const LR = AN.lr7;

const LR_B = BATTERIES.b6s4000;

const LR_T = (((LR_B.mah / 1000) * 0.85) / LR.hover.Ibat) * 60 * 0.9;

const FS = AN.fs5;

const FS_B = BATTERIES.b4s1300;

// ---- 21.4 PID
/** Dört rotorlu X düzeni (üstten): komşu pervaneler zıt, çapraz pervaneler aynı yönde döner. */
const quadFig = (() => {
  const cx = 190;
  const cy = 92;
  const M = [
    [252, 40, 'M1', 0],
    [252, 144, 'M2', 1],
    [128, 144, 'M3', 0],
    [128, 40, 'M4', 1],
  ];
  let s = ARROW_DEF;
  for (const [x, y, name, cw] of M) {
    s += `<path class="sk-s" d="M${cx} ${cy} L${x} ${y}"/><circle class="sk-s" style="stroke-dasharray:3 3;opacity:.7" cx="${x}" cy="${y}" r="34"/>`;
    s += cw ? `<path class="sk-a" d="M${x - 22} ${y} A22 22 0 0 1 ${x} ${y - 22}" marker-end="url(#ar)"/>` : `<path class="sk-a" d="M${x + 22} ${y} A22 22 0 0 0 ${x} ${y - 22}" marker-end="url(#ar)"/>`;
    s += sym.text(x, y + 14, name);
  }
  s += sym.box(cx, cy, 34, 44, '') + sym.arrow(cx, cy + 8, cx, cy - 34) + sym.text(cx, cy - 40, 'ön', 'sk-al');
  s += sym.text(318, 44, 'sağ', 'sk-t', 'start') + sym.text(62, 44, 'sol', 'sk-t', 'end');
  s += sym.text(cx, 196, 'M1, M3: saat yönünün tersi · M2, M4: saat yönü', 'sk-t');
  return sketch(s, 380, 204);
})();

const PIDX = { sp: 200, y: 150, yPrev: 140, dt: 0.002, kp: 0.002, ki: 0.01, kd: 0.00001, iPrev: 0.01 };

const PID_E = PIDX.sp - PIDX.y;

const PID_P = PIDX.kp * PID_E;

const PID_I = PIDX.iPrev + PIDX.ki * PID_E * PIDX.dt;

const PID_DR = (PIDX.y - PIDX.yPrev) / PIDX.dt;

const PID_D = -PIDX.kd * PID_DR;

const PID_U = PID_P + PID_I + PID_D;

const OVX = { sp: 198, peak: 230 };

const OV_PCT = ((OVX.peak - OVX.sp) / OVX.sp) * 100;

const MX = { thr: 0.4, roll: 0.06, pitch: 0.03 };

// işaretler: sağa yatış için sol motorlar (+), ileri yunuslama için arka motorlar (+)
const MX_OUT = [MX.thr - MX.roll - MX.pitch, MX.thr - MX.roll + MX.pitch, MX.thr + MX.roll + MX.pitch, MX.thr + MX.roll - MX.pitch];

// ---- 21.5 uçuş modları
/** Mode 2 kumanda: sol çubuk gaz + yaw, sağ çubuk pitch + roll. */
const sticksFig = (() => {
  const stick = (cx, name, up, side) =>
    `${sym.box(cx, 88, 96, 96, '')}${sym.dot(cx, 88)}${sym.arrow(cx, 82, cx, 48)}${sym.arrow(cx, 94, cx, 128)}${sym.arrow(cx + 6, 88, cx + 40, 88)}${sym.arrow(cx - 6, 88, cx - 40, 88)}` +
    `${sym.text(cx, 30, up, 'sk-al')}${sym.text(cx, 152, side, 'sk-al')}${sym.text(cx, 172, name)}`;
  return sketch(`${ARROW_DEF}${stick(105, 'sol çubuk', 'gaz: yukarı / aşağı', 'yaw: sola / sağa dön')}${stick(275, 'sağ çubuk', 'pitch: ileri / geri', 'roll: sola / sağa yat')}`, 380, 180);
})();

const tiltFig = plot({
  series: [{ fn: (a) => G0 * Math.tan(rad(a)), label: 'yatay ivme = g·tan θ', color: '#38bdf8' }],
  x0: 0,
  x1: 60,
  y0: 0,
  y1: 18,
  xlabel: 'eğim açısı θ (°)',
  ylabel: 'ivme (m/s²)',
  marks: [{ x: 45, y: G0 * Math.tan(rad(45)), label: '45°: 1 g' }],
  ticksX: [0, 15, 30, 45, 60],
});

const TL = { ang: 20, v: 10 };

const TL_A = G0 * Math.tan(rad(TL.ang));

const TH = { ang: 30 };

const TH_K = 1 / Math.cos(rad(TH.ang));

const FSX = { v: 12, t: 0.5, wind: 3, tw: 6 };

// ---- 21.6 otonom görev: halka parkurunun örnek rotası (X doğu, Y kuzey)
const HALKA_WP = [[0, 0], [4, 0], [12, 0], [16, 4], [16, 12], [12, 16], [4, 16], [0, 12], [0, 4], [0, 0]];

const HALKA_RING = [[8, 0], [16, 8], [8, 16], [0, 8]];

const pathLen = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

const HALKA_L = pathLen(HALKA_WP);

const routeFig = plot({
  series: [{ pts: HALKA_WP, label: 'git() noktaları', color: '#38bdf8' }],
  x0: -4,
  x1: 20,
  y0: -4,
  y1: 20,
  xlabel: 'X: doğu (m)',
  ylabel: 'Y: kuzey (m)',
  marks: HALKA_RING.map(([x, y], i) => ({ x, y, label: `halka ${i + 1}` })),
  ticksX: [0, 4, 8, 12, 16, 20],
  ticksY: [0, 4, 8, 12, 16, 20],
  h: 250,
});

const NAV = { a: 1.5, v: 5, leg: 8 };

 // git(): planlı fren ivmesi (fc.js aNav)
const NAV_D = NAV.v ** 2 / (2 * NAV.a);

const NAV_VMAX = Math.sqrt(2 * NAV.a * NAV.leg);

const FW = { x: 3, y: 2, yon: 30, m: 6 };

const FW_X = FW.x + FW.m * Math.cos(rad(FW.yon));

const FW_Y = FW.y + FW.m * Math.sin(rad(FW.yon));

// ---- 21.7 engel algılama
const C0 = 3e8;

const A_NAV = 1.5;

 // git(): planlı fren (fc.js aNav)
const A_HARD = G0 * Math.tan(rad(25));

 // 25° eğimle sert fren
const stopDist = (v, tr, a) => v * tr + (v * v) / (2 * a);

const stopFig = plot({
  series: [
    { fn: (v) => stopDist(v, 0.2, A_NAV), label: 'yumuşak fren 1,5 m/s²', color: '#f59e0b' },
    { fn: (v) => stopDist(v, 0.2, A_HARD), label: 'sert fren 4,6 m/s²', color: '#22c55e' },
  ],
  x0: 0,
  x1: 6,
  y0: 0,
  y1: 8,
  xlabel: 'hız (m/s)',
  ylabel: 'durma mesafesi (m)',
  hlines: [{ y: 4, label: 'sensör menzili 4 m' }],
});

/** Üstten: ön sensörün üç bakışı (0°, ±35°) ve bir sıra ağaç. */
const tofFig = (() => {
  const ox = 190;
  const oy = 160;
  const R = 110; // 4 m
  const ray = (aDeg, label, anchor) => {
    const x = ox + R * Math.sin(rad(aDeg));
    const y = oy - R * Math.cos(rad(aDeg));
    return `<path class="sk-a" style="stroke-dasharray:5 4" d="M${ox} ${oy} L${x.toFixed(1)} ${y.toFixed(1)}"/>` + sym.text(x + (aDeg ? Math.sign(aDeg) * 6 : 0), y - 6, label, 'sk-al', anchor);
  };
  const tree = (x, y) => `<circle class="sk-s" cx="${x}" cy="${y}" r="17"/>`;
  let s = ARROW_DEF + [70, 118, 166, 262, 310].map((x) => tree(x, 74)).join('');
  s += sym.text(214, 78, 'geçit') + ray(0, 'onMesafe()', 'middle') + ray(35, 'mesafeYon(35)', 'start') + ray(-35, 'mesafeYon(-35)', 'end');
  s += sym.box(ox, oy + 8, 26, 16, '') + sym.text(ox, oy + 32, 'drone (burun yukarı)');
  return sketch(s, 380, 200);
})();

const TOF = { d: 4 };

const TOF_T = (2 * TOF.d) / C0;

const SD = { v: 1.5, tr: 0.3 };

const SD_D = stopDist(SD.v, SD.tr, A_NAV);

const VM = { d: 2.5, tr: 0.2 };

const VM_V = A_NAV * (-VM.tr + Math.sqrt(VM.tr ** 2 + (2 * VM.d) / A_NAV));

// ---- 21.8 hareketli hedefe iniş
const fallV = (h) => Math.sqrt(2 * G0 * h);

const CRASH_V = 3.5;

 // atölyede dikey çarpma kaza sınırı (dynamics.js)
const DECK = { top: 0.68, L: 1.6, W: 1.0, v: 1.2 };

const dropFig = plot({
  series: [{ fn: fallV, label: 'v = √(2·g·h)', color: '#38bdf8' }],
  x0: 0,
  x1: 1.5,
  y0: 0,
  y1: 6,
  xlabel: 'bırakma yüksekliği h (m)',
  ylabel: 'çarpma hızı (m/s)',
  hlines: [{ y: CRASH_V, label: 'atölyede kaza sınırı 3,5 m/s' }],
  marks: [{ x: 0.2, y: fallV(0.2), label: '0,2 m' }],
});

/** Yandan: işaretin üstünde “koni” kuralı. */
const coneFig = sketch(
  `${ARROW_DEF}${sym.box(190, 150, 130, 22, 'güverte')}${sym.dot(190, 139)}${sym.text(190, 176, 'işaret', 'sk-al')}` +
    `<path class="sk-s" style="stroke-dasharray:5 4" d="M176 139 L120 30 M204 139 L260 30"/>` +
    `${sym.box(180, 62, 44, 14, '')}${sym.text(180, 50, 'drone')}${sym.arrow(180, 72, 180, 108)}${sym.text(172, 96, 'alçal', 'sk-al', 'end')}` +
    `${sym.box(310, 82, 44, 14, '')}${sym.arrow(310, 72, 310, 40)}${sym.text(318, 60, 'yüksel', 'sk-al', 'start')}` +
    `${sym.text(190, 22, 'koninin içinde (d < 0,4 m): alçal')}${sym.text(372, 104, 'dışında (d > 1 m)', 'sk-t', 'end')}`,
  380,
  184,
);

const FX = { h: 0.5 };

const H_MAX = CRASH_V ** 2 / (2 * G0);

const LEAD = { t: 0.6 };

const VE = { x1: 13.2, y1: 9.0, x2: 13.26, y2: 9.105, dt: 0.1 };

const VE_VX = (VE.x2 - VE.x1) / VE.dt;

const VE_VY = (VE.y2 - VE.y1) / VE.dt;

// ---- 21.9 askılı yük
const pendT = (L) => 2 * Math.PI * Math.sqrt(L / G0);

const periodFig = plot({
  series: [{ fn: pendT, label: 'T = 2π·√(L/g)', color: '#38bdf8' }],
  x0: 0.25,
  x1: 6,
  y0: 0,
  y1: 6,
  xlabel: 'ip boyu L (m)',
  ylabel: 'periyot T (s)',
  marks: [{ x: 3, y: pendT(3), label: 'görevdeki ip: 3 m' }],
  ticksX: [1, 2, 3, 4, 5, 6],
});

/** Yandan: ivmelenen drone ve geride kalan yük. */
const slingFig = sketch(
  `${ARROW_DEF}${sym.box(210, 40, 70, 18, 'drone')}${sym.arrow(250, 40, 320, 40, 'ivme a')}` +
    `<path class="sk-s" style="stroke-dasharray:3 4;opacity:.6" d="M210 49 V150"/><path class="sk-s" d="M210 49 L150 140"/>${sym.box(146, 150, 22, 20, '')}` +
    `${sym.text(190, 86, 'θ', 'sk-al')}${sym.text(166, 96, 'L', 'sk-t', 'end')}${sym.text(146, 178, 'yük')}` +
    `${sym.arrow(146, 150, 146, 196)}${sym.text(154, 196, 'm·g', 'sk-al', 'start')}${sym.text(300, 110, 'tan θ = a / g', 'sk-t')}`,
  380,
  204,
);

const PX = { L: 2 };

const AX = { a: 1, L: 3 };

const AX_TH = Math.atan(AX.a / G0);

const SW = { ang: 15, L: 3 };

const SW_V = Math.sqrt(2 * G0 * SW.L * (1 - Math.cos(rad(SW.ang))));

// ---- 21.10 yol planlama: görevdeki ızgara ve bölgeler (mission.js 'yasak' ile aynı sayılar)
const ZN = { N: 23, X0: -10, Y0: -10, H: 2, PAY: 1.5, bas: [0, 0], hedef: [26, 24] };

const ZONES = [
  ['Hastane', 5, -6, 12, 12],
  ['Trafo', 12, 4, 30, 10],
  ['Okul', 15, 19, 21, 32],
];

const yasakMi = (x, y, pay) => ZONES.some(([, X1, Y1, X2, Y2]) => x > X1 - pay && x < X2 + pay && y > Y1 - pay && y < Y2 + pay);

const zHx = (i) => ZN.X0 + (i % ZN.N) * ZN.H;

const zHy = (i) => ZN.Y0 + Math.floor(i / ZN.N) * ZN.H;

const zHucre = (x, y) => Math.floor((y - ZN.Y0) / ZN.H + 0.5) * ZN.N + Math.floor((x - ZN.X0) / ZN.H + 0.5);

/** Genişlik öncelikli arama (örnek koddaki komşu sırasıyla). Dönüş: önceki[] ve uzaklık[]. */
function bfs(W, Hh, bas, kapali) {
  const onceki = new Array(W * Hh).fill(-1);
  const uz = new Array(W * Hh).fill(-1);
  const kuyruk = [bas];
  onceki[bas] = bas;
  uz[bas] = 0;
  const dx = [1, -1, 0, 0];
  const dy = [0, 0, 1, -1];
  for (let ilk = 0; ilk < kuyruk.length; ilk++) {
    const c = kuyruk[ilk];
    for (let k = 0; k < 4; k++) {
      const cx = (c % W) + dx[k];
      const cy = Math.floor(c / W) + dy[k];
      if (cx < 0 || cy < 0 || cx >= W || cy >= Hh) continue;
      const nb = cy * W + cx;
      if (onceki[nb] !== -1 || kapali(nb)) continue;
      onceki[nb] = c;
      uz[nb] = uz[c] + 1;
      kuyruk.push(nb);
    }
  }
  return { onceki, uz };
}

const Z_BAS = zHucre(...ZN.bas);

const Z_SON = zHucre(...ZN.hedef);

const Z_YOL = (() => {
  const { onceki } = bfs(ZN.N, ZN.N, Z_BAS, (i) => yasakMi(zHx(i), zHy(i), ZN.PAY));
  const yol = [];
  for (let c = Z_SON; c !== Z_BAS; c = onceki[c]) yol.push(c);
  yol.push(Z_BAS);
  return yol; // yol[0] = hedef
})();

const hatAcik = (x1, y1, x2, y2) => {
  const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 0.5) + 1;
  for (let k = 0; k <= n; k++) if (yasakMi(x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n, ZN.PAY)) return false;
  return true;
};

/** Görüş hattıyla kısaltılmış ara noktalar (başlangıç dahil). */
const Z_ARA = (() => {
  const out = [ZN.bas];
  let [x, y] = ZN.bas;
  let i = Z_YOL.length - 1;
  while (i > 0) {
    let j = 0;
    while (j < i - 1 && !hatAcik(x, y, zHx(Z_YOL[j]), zHy(Z_YOL[j]))) j++;
    x = zHx(Z_YOL[j]);
    y = zHy(Z_YOL[j]);
    out.push([x, y]);
    i = j;
  }
  return out;
})();

const Z_GRID_L = (Z_YOL.length - 1) * ZN.H;

const Z_ARA_L = Z_ARA.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - Z_ARA[i][0], p[1] - Z_ARA[i][1]), 0);

const zoneFig = plot({
  series: [
    ...ZONES.map(([, X1, Y1, X2, Y2]) => ({ pts: [[X1, Y1], [X2, Y1], [X2, Y2], [X1, Y2], [X1, Y1]], color: '#ef4444' })),
    { pts: Z_YOL.map((c) => [zHx(c), zHy(c)]).reverse(), label: 'ızgara yolu (BFS)', color: '#94a3b8', dash: true },
    { pts: Z_ARA, label: 'görüş hattıyla kısaltılmış', color: '#22c55e' },
  ].map((s, k) => (k === 0 ? { ...s, label: 'yasak bölgeler' } : s)),
  x0: -10,
  x1: 34,
  y0: -10,
  y1: 34,
  xlabel: 'X: doğu (m)',
  ylabel: 'Y: kuzey (m)',
  marks: [{ x: 0, y: 0, label: 'kalkış' }, { x: 26, y: 24, label: 'hedef' }],
  ticksX: [-10, 0, 10, 20, 30],
  ticksY: [-10, 0, 10, 20, 30],
  h: 270,
});

/** Küçük bir ızgarada BFS dalgası: S başlangıç, # kapalı, sayılar başlangıca adım uzaklığı. */
const MINI = { W: 5, H: 4, kapali: [5, 6, 7, 8] };

const MINI_TXT = (() => {
  const { uz } = bfs(MINI.W, MINI.H, 0, (i) => MINI.kapali.includes(i));
  const rows = [];
  for (let y = MINI.H - 1; y >= 0; y--) rows.push(Array.from({ length: MINI.W }, (_, x) => (y * MINI.W + x === 0 ? 'S' : MINI.kapali.includes(y * MINI.W + x) ? '#' : String(uz[y * MINI.W + x])).padStart(2)).join('  '));
  return rows.join('\n');
})();

const MINI_FAR = bfs(MINI.W, MINI.H, 0, (i) => MINI.kapali.includes(i)).uz[(MINI.H - 1) * MINI.W];

const ZP = { x: 13, y: 12.5 };

// ---- 21.11 hat izleme
const PIPE = [[0, 6], [0, 14], [6, 20], [6, 28], [-4, 34], [-14, 30], [-18, 20]];

const PIPE_L = pathLen(PIPE);

const CAM_K = 0.45;

 // yerde görülen yarıçap / yükseklik
const pipeFig = plot({
  series: [{ pts: PIPE, label: 'boru hattı', color: '#f59e0b' }],
  x0: -22,
  x1: 14,
  y0: 0,
  y1: 38,
  xlabel: 'X: doğu (m)',
  ylabel: 'Y: kuzey (m)',
  marks: [{ x: 0, y: 6, label: 'vana (başlangıç)' }, { x: -18, y: 20, label: 'son' }],
  ticksX: [-20, -10, 0, 10],
  ticksY: [0, 10, 20, 30],
  h: 250,
});

/** Üstten: hedef = konum + KP·sapma + L·yön. */
const pursuitFig = sketch(
  `${ARROW_DEF}<path class="sk-w" d="M30 120 H350"/>${sym.text(346, 136, 'hat (yön →)', 'sk-t', 'end')}` +
    `${sym.box(110, 50, 30, 16, '')}${sym.text(110, 36, 'drone')}` +
    `<path class="sk-s" style="stroke-dasharray:3 4;opacity:.6" d="M110 58 V120"/>${sym.text(102, 94, 'sapma', 'sk-t', 'end')}` +
    `${sym.arrow(110, 58, 110, 150)}${sym.text(118, 158, 'KP·sapma', 'sk-al', 'start')}` +
    `${sym.arrow(110, 150, 250, 150)}${sym.text(180, 168, 'L: ileri bakış', 'sk-al')}` +
    `<path class="sk-a" style="stroke-dasharray:6 4" d="M124 58 L246 146" marker-end="url(#ar)"/>${sym.dot(250, 150)}${sym.text(258, 146, 'hedef', 'sk-t', 'start')}`,
  380,
  178,
);

const CM = { h: 6, sap: 4 };

const PP = { x: 5, y: 2, kp: 1.5, L: 3 };

 // hat doğuya gidiyor (y = 0), drone hattın 2 m kuzeyinde
const PP_T = [PP.x + PP.L, PP.y + PP.kp * (0 - PP.y)];

const RM = [0.2, 0.4, 0.3, 1.5];

const RM_MEAN = RM.reduce((a, b) => a + b, 0) / RM.length;

const RM_RMS = Math.sqrt(RM.reduce((a, b) => a + b * b, 0) / RM.length);

// ---- 21.12 kule denetimi
const TW = { X: 10, Y: 15, R: 7 };

const polar = (aDeg, R = TW.R) => [TW.X + R * Math.cos(rad(aDeg)), TW.Y + R * Math.sin(rad(aDeg))];

const towerFig = plot({
  series: [
    { pts: Array.from({ length: 73 }, (_, i) => polar(i * 5)), label: 'R = 7 m çemberi', color: '#94a3b8', dash: true },
    { pts: [0, 90, 180, 270, 0].map((a) => polar(a)), label: 'uçulan kirişler', color: '#38bdf8' },
    { pts: [[8.5, 13.5], [11.5, 13.5], [11.5, 16.5], [8.5, 16.5], [8.5, 13.5]], label: 'kule', color: '#ef4444' },
  ],
  x0: -2,
  x1: 22,
  y0: 3,
  y1: 27,
  xlabel: 'X: doğu (m)',
  ylabel: 'Y: kuzey (m)',
  marks: [0, 90, 180, 270].map((a) => ({ x: polar(a)[0], y: polar(a)[1], label: `${a}°` })),
  ticksX: [0, 5, 10, 15, 20],
  ticksY: [5, 10, 15, 20, 25],
  h: 270,
});

const PL = { a1: 45, a2: 225 };

const PL1 = polar(PL.a1);

const PL2 = polar(PL.a2);

const yonDeg = (dy, dx) => (deg(Math.atan2(dy, dx)) + 360) % 360;

const PL1_YON = yonDeg(TW.Y - PL1[1], TW.X - PL1[0]);

const CH = { n: [3, 4, 8] };

const chordNear = (n) => TW.R * Math.cos(Math.PI / n);

const chordLen = (n) => 2 * TW.R * Math.sin(Math.PI / n);

// ---- 21.13 çatı takibi (mission.js 'cati' ile aynı bina profili: [Y1, Y2, yükseklik])
const ROOFS = [[6, 14, 2], [14, 22, 7], [22, 30, 3], [30, 38, 8]];

const AGL0 = 3;

const roofSurface = (() => {
  const p = [[0, 0], [6, 0]];
  for (const [y1, y2, hh] of ROOFS) p.push([y1, hh], [y2, hh]);
  p.push([38, 0], [46, 0]);
  return p;
})();

const roofFig = plot({
  series: [
    { pts: roofSurface, label: 'yüzey (zemin ve çatılar)', color: '#94a3b8' },
    { pts: roofSurface.map(([y, h]) => [y, h + AGL0]), label: 'hedef: yüzey + 3 m', color: '#22c55e', dash: true },
  ],
  x0: 0,
  x1: 46,
  y0: 0,
  y1: 14,
  xlabel: 'Y: kuzey (m)',
  ylabel: 'yükseklik (m)',
  ticksX: [0, 6, 14, 22, 30, 38, 46],
  ticksY: [0, 2, 4, 6, 8, 10, 12],
});

const roofRow = ([y1, y2, hh], i) => [`Bina ${i + 1} (Y ${y1}–${y2})`, `${hh} m`, `${hh + AGL0} m`, `${AGL0} m`];

const RX = { alt: 5.4, lid: 3.4 };

const WL = { from: ROOFS[0][2], to: ROOFS[1][2], climb: 1.5 };

const TR = { v1: 1.5, v2: 3, loop: 0.1, tetik: 1.5 };

// ---- 21.14 hava ikmali (mission.js 'ikmal': iniş 4 m/s, kod t = h/4 − 0,3 kullanır)
const SINK = 4;

const T_DUZ = 0.3;

const fallT = (h) => h / SINK - T_DUZ;

const driftFig = plot({
  series: [2, 4, 6].map((w, k) => ({ fn: (h) => w * fallT(h), label: `rüzgâr ${w} m/s`, color: ['#22c55e', '#38bdf8', '#f59e0b'][k] })),
  x0: 12,
  x1: 30,
  y0: 0,
  y1: 45,
  xlabel: 'bırakma yüksekliği (m)',
  ylabel: 'sürüklenme (m)',
  ticksX: [12, 16, 20, 24, 28],
});

/** Yandan: rüzgâra karşı kaydırılmış bırakma noktası. */
const dropSketch = sketch(
  `${ARROW_DEF}<path class="sk-s" d="M20 170 H360"/>${sym.box(90, 40, 40, 14, '')}${sym.text(90, 26, 'drone (bırakma noktası)')}` +
    `<path class="sk-a" style="stroke-dasharray:6 4" d="M92 50 L288 166" marker-end="url(#ar)"/>${sym.text(206, 100, 'paket: aşağı 4 m/s, yana rüzgâr hızı', 'sk-al', 'start')}` +
    `${sym.dot(290, 170)}${sym.text(290, 188, 'hedef')}<path class="sk-s" style="stroke-dasharray:3 4;opacity:.6" d="M90 48 V170"/>` +
    `<path class="sk-a" d="M92 180 H286" marker-end="url(#ar)" marker-start="url(#ar)"/>${sym.text(150, 194, 'sürüklenme = rüzgâr × t', 'sk-al')}` +
    `${sym.arrow(250, 30, 330, 30, 'rüzgâr')}${sym.text(82, 112, 'h', 'sk-t', 'end')}`,
  380,
  200,
);

const D1 = { h: 20, w: 5 };

const D2 = { h: 14, wx: 2, wy: -1.5, tx: 0, ty: 30 };

const D2_T = fallT(D2.h);

const D2_B = [D2.tx - D2.wx * D2_T, D2.ty - D2.wy * D2_T];

const D3 = { err: 0.8, n: 40 };

const IV = { v: 5, tau: 0.6 };

// ---- 21.17 fotoğraf haritalama (missions2.js 'harita': alan 28 × 20 m, kare 0,8·h × 1,2·h)
const HR = { h: 10, onde: 0.7, yanda: 0.55, v: 4, loop: 0.05 };

const HR_A = adim21(HR.h, HR.onde);

const HR_R = aralik21(HR.h, HR.yanda);

const HR_N = Math.floor(D21H.D / HR_R) + 1;

const HR_P = D21H.D / HR_N;

/** Şerit başına kare: baştaki kare + her adımda bir */
const kare21 = (a) => Math.floor((D21H.W + 0.1) / a) + 1;

/** Yandan: algılayıcı, mercek ve yerdeki iz (benzer üçgenler). */
const izFig = sketch(
  `${ARROW_DEF}<path class="sk-s" d="M20 178 H360"/>` +
    `<path class="sk-s" style="stroke-width:3" d="M166 26 H214"/>${sym.text(224, 24, 'algılayıcı: s = 13,2 mm', 'sk-t', 'start')}` +
    `<circle class="sk-d" cx="190" cy="50" r="4"/>${sym.text(202, 54, 'mercek', 'sk-t', 'start')}` +
    '<path class="sk-s" style="stroke-dasharray:5 4" d="M166 26 L190 50 L318 178 M214 26 L190 50 L62 178"/>' +
    `<path class="sk-a" d="M150 28 V48" marker-end="url(#ar)" marker-start="url(#ar)"/>${sym.text(144, 42, 'f = 11 mm', 'sk-al', 'end')}` +
    `<path class="sk-a" d="M190 58 V174" marker-end="url(#ar)" marker-start="url(#ar)"/>${sym.text(198, 122, 'h', 'sk-al', 'start')}` +
    `<path class="sk-a" d="M64 190 H316" marker-end="url(#ar)" marker-start="url(#ar)"/>${sym.text(190, 206, 'yerdeki iz: W = h · s / f', 'sk-al')}`,
  380,
  214,
);

/** Üstten: örnek kodun şeritleri ve üç kare. */
const seritFig = (() => {
  const px = (x) => 60 + (x + 4) * 7.6;
  const py = (y) => 206 - (y + 4) * 7;
  const kare = (cx, cy, c) => `<rect x="${px(cx - 4)}" y="${py(cy + 6)}" width="${8 * 7.6}" height="${12 * 7}" style="fill:${c};fill-opacity:.14;stroke:${c};stroke-width:1.5"/>`;
  const yy = (i) => HR_P * (i + 0.5);
  let s = `<rect class="sk-s" x="${px(0)}" y="${py(20)}" width="${28 * 7.6}" height="${20 * 7}" style="stroke-width:2"/>`;
  s += kare(5, yy(0), '#38bdf8') + kare(5 + HR_A, yy(0), '#f59e0b') + kare(5 + 2 * HR_A, yy(1), '#22c55e');
  s += `<path class="sk-a" style="stroke-dasharray:4 3" d="M${px(0)} ${py(yy(0))} H${px(28)} V${py(yy(1))} H${px(0)} V${py(yy(2))} H${px(28)} V${py(yy(3))} H${px(0)}" marker-end="url(#ar)"/>`;
  s += sym.text(px(14), py(20) - 6, '28 m') + sym.text(px(28) + 6, py(10), '20 m', 'sk-t', 'start');
  return sketch(ARROW_DEF + s, 380, 232);
})();

const ondeFig = plot({
  series: [{ pts: Object.entries(OLC21.harita.onde).map(([p, o]) => [Number(p) * 100, o.c3]).sort((a, b) => a[0] - b[0]), label: 'en az 3 karede görülen alan', color: '#38bdf8' }],
  hlines: [{ y: 70, label: 'görevin alt sınırı %70' }],
  x0: 0,
  x1: 85,
  y0: 0,
  y1: 130,
  xlabel: 'önde bindirme (%)',
  ylabel: 'alanın payı (%)',
  ticksX: [0, 15, 30, 45, 60, 70, 80],
  ticksY: [0, 25, 50, 75, 100],
});

/** Yükseklik ölçümü: B taban, h yükseklik; 1 pikselin yükseklikteki karşılığı (mm) */
const zmm21 = (h, B) => (h / B) * gsd21(h);

const HX1 = { gsd: 1.5 };

const HX1_H = (HX1.gsd / 1000) * D21H.px * (D21H.f / D21H.sw);

const HX2 = { h: 8, onde: 0.75, yanda: 0.6, v: 4 };

const HX2_A = adim21(HX2.h, HX2.onde);

const HX2_R = aralik21(HX2.h, HX2.yanda);

const HX2_N = Math.floor(D21H.D / HX2_R) + 1;

const HX3 = { v: 4, h: 10, poz: 1 / 500 };

// ---- 21.18 en kısa tur (missions2.js 'dagitim'; duraklar oradan, ikinci küme l21.js DURAK21)
const DG_P = [[0, 0], ...MISSIONS2.dagitim.stops];

const DG_L = turBoyu21(DG_P, DG_P.map((_, i) => i));

const DG_N = enYakin21(DG_P);

const DG_O = ikiOpt21(DG_P, DG_N).t;

const DU_N = enYakin21(DURAK21);

const DU_A = ikiOpt21(DURAK21, DU_N).ara;

const DU_O = DU_A.at(-1);

const turPts = (P, t) => [...t, 0].map((i) => P[i]);

const turFig = (t, label, color) => plot({
  series: [{ pts: turPts(DURAK21, t), label, color }],
  marks: DURAK21.map(([x, y], i) => ({ x, y, label: i ? String(i) : 'ev' })),
  x0: -2,
  x1: 27,
  y0: -2,
  y1: 23,
  xlabel: 'X: doğu (m)',
  ylabel: 'Y: kuzey (m)',
  ticksX: [0, 5, 10, 15, 20, 25],
  ticksY: [0, 5, 10, 15, 20],
  h: 230,
});

/** Kesişen iki yolu açmak: üçgen eşitsizliği şekli */
const kesisFig = sketch(
  `<path class="sk-s" d="M60 40 L300 150 M60 150 L300 40"/><path class="sk-a" style="stroke-dasharray:6 4" d="M60 40 L300 40 M60 150 L300 150"/>` +
    `${sym.dot(60, 40)}${sym.dot(300, 150)}${sym.dot(60, 150)}${sym.dot(300, 40)}${sym.dot(180, 95)}` +
    `${sym.text(48, 38, 'A')}${sym.text(314, 156, 'B')}${sym.text(48, 156, 'C')}${sym.text(314, 38, 'D')}${sym.text(180, 84, 'X')}` +
    `${sym.text(180, 32, 'A–D', 'sk-al')}${sym.text(180, 166, 'C–B', 'sk-al')}`,
  380,
  180,
);

const fakt = (n) => (n < 2 ? 1 : n * fakt(n - 1));

const DGO = OLC21.dagitim;

/** İki uçuşun farkından: yatay hız ve durak başına süre */
const DG_V = (DGO.liste.yol - DGO.ornek.yol) / (DGO.liste.t - DGO.ornek.t);

const DG_S = (DGO.ornek.t - DGO.ornek.yol / DG_V) / 7;

const DG_I = (DGO.ornek.mah * 3.6) / DGO.ornek.t;

/** Yük sırası örneği: 2 kg drone, 0,5 kg iki paket, A 200 m, B 600 m; güç ∝ m^1,5 */
const YK = { m: 2, p: 0.5, a: 200, b: 600 };

const yukE = (bacak) => bacak.reduce((s, [n, d]) => s + (YK.m + n * YK.p) ** 1.5 * d, 0);

const YK_A = yukE([[2, YK.a], [1, YK.b - YK.a], [0, YK.b]]);

const YK_B = yukE([[2, YK.b], [1, YK.b - YK.a], [0, YK.a]]);

// ---- 21.19 parametrik eğri (missions2.js 'gosteri': kalp, ölçek 0,32; uçuş kartı düşeyde −1,2 / +1,5 m/s)
/** Eğrinin u’ya göre türevi (m / birim u) */
const kalpD = (u) => {
  const e = 1e-4;
  const [a, b] = [heartPt(u - e), heartPt(u + e)];
  return [(b[0] - a[0]) / (2 * e), (b[1] - a[1]) / (2 * e)];
};

const kalpDs = (u) => Math.hypot(...kalpD(u));

/** Örnekler: u, baştan yol s (m), düşey pay |sin θ| */
const KALP = (() => {
  const out = [];
  let s = 0;
  const n = 4000;
  for (let i = 0; i <= n; i++) {
    const u = (2 * Math.PI * i) / n;
    const ds = kalpDs(u);
    if (i) s += ((ds + out[i - 1].ds) / 2) * ((2 * Math.PI) / n);
    out.push({ u, s, ds, dik: ds > 1e-3 ? Math.abs(kalpD(u)[1]) / ds : 1 });
  }
  return out;
})();

const KALP_L = KALP.at(-1).s;

const KALP_MAX = KALP.reduce((a, b) => (b.ds > a.ds ? b : a));

const vPlan = (q) => Math.min(2, 1.2 / Math.max(q.dik, 0.01));

/** Hız planının süresi: her küçük parçanın yolu / hızı */
const KALP_T = KALP.slice(1).reduce((t, q, i) => t + (q.s - KALP[i].s) / vPlan(q), 0);

/** İki kalp yan yana: solda eşit u adımı, sağda eşit yol */
const kalpFig = (() => {
  const S = 15;
  const ciz = (cx, us, c, ad) => {
    const P = (u) => { const [x, h] = heartPt(u); return [(cx + x * S).toFixed(1), (18 + (14 - h) * S).toFixed(1)]; };
    const yol = Array.from({ length: 121 }, (_, i) => P((i / 120) * 2 * Math.PI).join(' ')).join(' L');
    return `<path d="M${yol}" style="fill:none;stroke:#94a3b8;stroke-width:1.5"/>${us.map((u) => { const [x, y] = P(u); return `<circle cx="${x}" cy="${y}" r="3" style="fill:${c}"/>`; }).join('')}${sym.text(cx, 186, ad)}`;
  };
  const N = 32;
  const esU = Array.from({ length: N }, (_, i) => (i / N) * 2 * Math.PI);
  const esS = esU.map((_, i) => KALP.find((q) => q.s >= (i / N) * KALP_L).u);
  return sketch(ciz(95, esU, '#f59e0b', 'eşit u adımı') + ciz(285, esS, '#22c55e', 'eşit yol'), 380, 196);
})();

const kalpHizFig = plot({
  series: [{ pts: KALP.filter((_, i) => i % 20 === 0).map((q) => [q.u, q.ds]), label: '|türev|: u başına yol', color: '#38bdf8' }],
  hlines: [{ y: 0.6, label: 'alt sınır 0,6' }],
  x0: 0,
  x1: 6.3,
  y0: 0,
  y1: 11,
  xlabel: 'u (radyan)',
  ylabel: 'm / birim u',
  ticksX: [0, 1, 2, 3, 4, 5, 6],
  ticksY: [0, 2, 4, 6, 8],
});

const kalpPlanFig = plot({
  series: [
    { pts: KALP.filter((_, i) => i % 20 === 0).map((q) => [q.s, vPlan(q)]), label: 'izin verilen: min(2; 1,2/|sin θ|)', color: '#22c55e' },
    { pts: [[0, 1.1], [KALP_L, 1.1]], label: 'örnek kod: 1,1 m/s', color: '#f59e0b', dash: true },
  ],
  x0: 0,
  x1: 33,
  y0: 0,
  y1: 3,
  xlabel: 'baştan alınan yol (m)',
  ylabel: 'hız (m/s)',
  ticksX: [0, 5, 10, 15, 20, 25, 30],
  ticksY: [0, 0.5, 1, 1.5, 2],
});

const GS = OLC21.gosteri;

/** Örnek 2: kodun u = 2'de bulduğu değerler */
const E2 = (() => {
  const [a, b] = [heartPt(2), heartPt(2.01)];
  const [dx, dh] = [b[0] - a[0], b[1] - a[1]];
  const ds = Math.hypot(dx, dh) / 0.01;
  const dik = Math.abs(dh) / 0.01 / ds;
  return { dx, dh, ds, dik, v: Math.min(2, 1.2 / dik) };
})();

const LX = { a: 5, b: 3, v: 1.2 };

const CX = { r: 3, v: 2 };

// ---- 21.20 GPS'siz uçuş (missions2.js 'kanyon': 5 m genişlik, ToF 4 m; ölçülenler OLC21.kanyon)
const KN = OLC21.kanyon;

/** Üstten görünüş: kanyon, drone ve beş ışın (kesişimle hesaplanır) */
const kanyonFig = (() => {
  const S = 11;
  const P = (x, y) => [40 + (x + 3) * S, 12 + (15 - y) * S];
  const [a, b] = canyonSides();
  const kes = (s) => s.slice(0, 5);
  const duvar = [kes(a), kes(b)];
  const [ox, oy, yaw] = [14.2, 0.6, 12];
  const isin = (d) => {
    const t = rad(yaw - d);
    const [dx, dy] = [Math.cos(t), Math.sin(t)];
    let r = 4;
    for (const w of duvar) {
      for (let i = 1; i < w.length; i++) {
        const [x1, y1] = w[i - 1];
        const [ex, ey] = [w[i][0] - x1, w[i][1] - y1];
        const den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue;
        const k = ((x1 - ox) * ey - (y1 - oy) * ex) / den;
        const u = ((x1 - ox) * dy - (y1 - oy) * dx) / den;
        if (k > 0 && u >= 0 && u <= 1 && k < r) r = k;
      }
    }
    return { r, uc: [ox + dx * r, oy + dy * r] };
  };
  const renk = { 90: '#38bdf8', '-90': '#38bdf8', 40: '#f59e0b', '-40': '#f59e0b', 0: '#22c55e' };
  let s = duvar.map((w) => `<polyline points="${w.map(([x, y]) => P(x, y).map((v) => v.toFixed(1)).join(',')).join(' ')}" style="fill:none;stroke:#94a3b8;stroke-width:4"/>`).join('');
  const q = P(ox, oy);
  for (const d of [90, 40, 0, -40, -90]) {
    const { uc } = isin(d);
    const e = P(...uc);
    s += `<path d="M${q[0]} ${q[1]} L${e[0].toFixed(1)} ${e[1].toFixed(1)}" style="stroke:${renk[d]};stroke-width:2"/><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="2.6" style="fill:${renk[d]}"/>`;
  }
  s += `<circle cx="${q[0]}" cy="${q[1]}" r="5" style="fill:#e11d48"/>`;
  s += `${sym.text(14, 40, 'mavi: yanlar (yer)', 'sk-al', 'start')}${sym.text(14, 60, 'turuncu: çaprazlar (yön)', 'sk-al', 'start')}${sym.text(14, 80, 'yeşil: ön (hız)', 'sk-al', 'start')}`;
  return { svg: sketch(s, 380, 214), r: Object.fromEntries([90, 40, 0, -40, -90].map((d) => [d, isin(d).r])) };
})();

/** Ortadan uzaklık e(t): ė = −K·e + b, e(0) = 0 */
const kayE = (K, t) => (K ? (KN.kayma / K) * (1 - Math.exp(-K * t)) : KN.kayma * t);

const kaymaFig = plot({
  series: [[0, '#ef4444', 'K_YAN = 0'], [0.3, '#f59e0b', 'K_YAN = 0,3'], [1.2, '#22c55e', 'K_YAN = 1,2']].map(([K, color, label]) => ({ pts: Array.from({ length: 41 }, (_, i) => [i * 0.375, kayE(K, i * 0.375)]), label, color })),
  x0: 0,
  x1: 15,
  y0: 0,
  y1: 2.6,
  xlabel: 'zaman (s)',
  ylabel: 'ortadan uzaklık (m)',
  ticksX: [0, 5, 10, 15],
  ticksY: [0, 0.5, 1, 1.5, 2],
});

const frenFig = plot({
  series: [{ pts: Array.from({ length: 41 }, (_, i) => [i * 0.11, durus21(i * 0.11)]), label: 'v · 0,45 + v² / (2 · 2,4)', color: '#38bdf8' }],
  marks: Object.entries(KN.fren).map(([v, d]) => ({ x: Number(v), y: d, label: '' })),
  hlines: [{ y: 4, label: 'sensör menzili 4 m' }],
  x0: 0,
  x1: 5.3,
  y0: 0,
  y1: 7,
  xlabel: 'hız (m/s)',
  ylabel: 'duruş yolu (m)',
  ticksX: [0, 1, 2, 3, 4, 5],
  ticksY: [0, 1, 2, 3, 4, 5, 6],
});

/** Burun kanyona göre ψ derece sola dönükken 40° çaprazların boyu (düz bölüm, yarı genişlik 2,5 m, menzil 4 m) */
const cap40 = (psi) => ({ sag: Math.min(4, 2.5 / Math.sin(rad(40 - psi))), sol: Math.min(4, 2.5 / Math.sin(rad(40 + psi))) });

const C10 = cap40(10);

/** Görüş s metre iken izin verilen en yüksek hız: v·t + v²/2a = s */
const vGorus = (s) => DUR21.a * (-DUR21.gec + Math.sqrt(DUR21.gec ** 2 + (2 * s) / DUR21.a));

// ---- 21.21 güvenlik (DUS21: simülatörün gövde modeli; ölçülen çarpma hızları OLC21.yasak.dusus)
const YS = OLC21.yasak;

const ENERJI = (m, v) => 0.5 * m * v * v;

const F5 = DUS21.fs5;

/** Hava direnci varken h metreden düşüş süresi (s) */
const tDus = (d, h) => { const v = vSon21(d); return (v / G0) * Math.acosh(Math.exp((G0 * h) / v ** 2)); };

const dususFig = plot({
  series: [
    { pts: Array.from({ length: 61 }, (_, i) => [i * 2, Math.sqrt(2 * G0 * i * 2)]), label: 'hava olmasaydı: √(2gh)', color: '#94a3b8', dash: true },
    { pts: Array.from({ length: 121 }, (_, i) => [i, vDus21(F5, i)]), label: '0,56 kg’lık 5" drone', color: '#ef4444' },
    { pts: Array.from({ length: 121 }, (_, i) => [i, vDus21(DUS21.f450, i)]), label: '0,87 kg’lık F450', color: '#38bdf8' },
  ],
  marks: [...Object.entries(YS.dusus.fs5), ...Object.entries(YS.dusus.f450)].map(([h, v]) => ({ x: Number(h), y: v, label: '' })),
  x0: 0,
  x1: 120,
  y0: 0,
  y1: 78,
  xlabel: 'düşüş yüksekliği (m)',
  ylabel: 'çarpma hızı (m/s)',
  ticksX: [0, 20, 40, 60, 80, 100, 120],
  ticksY: [0, 10, 20, 30, 40, 50],
});

/** w metre genişliğin d metreden görünen açısı (yay dakikası) */
const dakika = (w, d) => (w / d) * (180 / Math.PI) * 60;

const gorusFig = (() => {
  const g = [[70, 100], [190, 200], [310, 400]].map(([cx, d]) => {
    const k = dakika(0.35, d) * 3.2;
    const kol = (a) => `<path d="M${(cx - k * Math.cos(a)).toFixed(1)} ${(62 - k * Math.sin(a) * 0.45).toFixed(1)} L${(cx + k * Math.cos(a)).toFixed(1)} ${(62 + k * Math.sin(a) * 0.45).toFixed(1)}" style="stroke:#475569;stroke-width:${Math.max(1.2, k / 9).toFixed(1)}"/>`;
    const per = [0.7, -0.7, Math.PI - 0.7, Math.PI + 0.7].map((a) => `<ellipse cx="${(cx + k * Math.cos(a)).toFixed(1)}" cy="${(62 + k * Math.sin(a) * 0.45).toFixed(1)}" rx="${(k * 0.45).toFixed(1)}" ry="${(k * 0.16).toFixed(1)}" style="fill:#38bdf8;opacity:.75"/>`).join('');
    return kol(0.7) + kol(-0.7) + per + sym.text(cx, 122, `${d} m`) + sym.text(cx, 140, `${fmt(dakika(0.35, d), 0)}′`, 'sk-al');
  });
  return sketch(g.join(''), 380, 150);
})();

const PAYF = { gps: 1, tas: 0.4 };

const DON = { d: 900, v: 12, w: 5 };

// ---- 21.15 motor mikseri (MXP: presets-drone2.js; airmode ölçümleri OLC21.mikser)
/** Üstten bakış: motor yerleri, dönüş yönleri, PWM değerleri */
const quadUst = (cx, cy, vals, ad) => {
  const d = 34;
  const P = [[cx + d, cy - d, 1], [cx + d, cy + d, -1], [cx - d, cy + d, 1], [cx - d, cy - d, -1]];
  const k = d - 15;
  const kol = `<path d="M${cx - k} ${cy - k} L${cx + k} ${cy + k} M${cx + k} ${cy - k} L${cx - k} ${cy + k}" style="stroke:#64748b;stroke-width:5"/><path d="M${cx - 6} ${cy - 10} L${cx} ${cy - 22} L${cx + 6} ${cy - 10} Z" style="fill:#e11d48"/>`;
  const mot = P.map(([x, y, s], i) => {
    const r = 21;
    const a0 = s > 0 ? 40 : 140;
    const yay = (a) => [x + r * Math.cos(rad(a)), y - r * Math.sin(rad(a))].map((v) => v.toFixed(1)).join(' ');
    // ok ucu: s > 0 saat yönünün tersi
    const son = s > 0 ? a0 + 250 : a0 - 250;
    const [ux, uy] = yay(son).split(' ').map(Number);
    const t = rad(s > 0 ? son + 90 : son - 90);
    const ok = [[8, 0], [-3, 4.5], [-3, -4.5]].map(([u, v]) => `${(ux + u * Math.cos(t) + v * Math.sin(t)).toFixed(1)} ${(uy - u * Math.sin(t) + v * Math.cos(t)).toFixed(1)}`).join(' L');
    const renk = s > 0 ? '#38bdf8' : '#f59e0b';
    return `<path d="M${yay(a0)} A${r} ${r} 0 1 ${s > 0 ? 0 : 1} ${yay(son)}" style="fill:none;stroke:${renk};stroke-width:2.5"/><path d="M${ok} Z" style="fill:${renk}"/>${sym.text(x, y + 1, `M${i + 1}`)}${sym.text(x, y + 13, String(vals[i]), 'sk-al')}`;
  }).join('');
  return kol + mot + sym.text(cx, cy + d + 38, ad);
};

const mikserFig = sketch(quadUst(75, 66, ['', '', '', ''], 'dönüş yönleri') + quadUst(200, 66, MXP.mix({ gaz: 50, yatis: 75, yunus: 50, sapma: 50 }).m, 'sağa yat') + quadUst(325, 66, MXP.mix({ gaz: 50, yatis: 50, yunus: 50, sapma: 75 }).m, 'sağa dön'), 400, 146);

/** Doyma: istenen, kırpılan, kaydırılan motor değerleri (gaz ve yatış %100) */
const DOY = (() => {
  const h = MXP.mix({ gaz: 100, yatis: 100, yunus: 50, sapma: 50 });
  const ist = h.d.map((q) => Math.round(h.gaz + q));
  return { ist, kirp: ist.map((q) => Math.max(MXP.bosta, Math.min(MXP.tam, q))), kay: h.m, taban: h.taban, gaz: h.gaz };
})();

const doyFig = (() => {
  const S = 0.34;
  const y0 = 138;
  const grup = (x0, v, ad) => [['sol', v[3], '#38bdf8'], ['sağ', v[0], '#f59e0b']].map(([k, q, c], i) => {
    const x = x0 + i * 42;
    return `<rect x="${x}" y="${(y0 - q * S).toFixed(1)}" width="30" height="${(q * S).toFixed(1)}" style="fill:${c}"/>${sym.text(x + 15, y0 - q * S - 5, String(q))}${sym.text(x + 15, y0 + 14, k)}`;
  }).join('') + sym.text(x0 + 36, y0 + 32, ad, 'sk-al');
  return sketch(`${grup(40, DOY.ist, 'istenen')}${grup(160, DOY.kirp, 'tek tek kırpılan')}${grup(280, DOY.kay, 'gazı kaydırılan')}<path d="M24 ${y0} H376" style="stroke:#64748b;stroke-width:1.5"/><path d="M24 ${(y0 - 255 * S).toFixed(1)} H376" style="stroke:#ef4444;stroke-width:1.5;stroke-dasharray:5 4"/>${sym.text(12, y0 - 255 * S + 4, '255')}`, 390, 178);
})();

/** 5" tasarım: kol 112,5 mm, yatış atalet momenti (dynamics.js), sapma torku / itki oranı (m) */
const QD = { m: 0.551, kol: 0.1125, Ixx: 0.00107, qt: 0.01255, dT: 0.3 };
QD.kaldirac = QD.kol * Math.SQRT1_2;
QD.tork = 4 * QD.dT * QD.kaldirac;
QD.a = QD.tork / QD.Ixx;

const mikG = (gaz, y, p, s) => MXP.M.map((r) => gaz + r[0] * y + r[1] * p + r[2] * s);

// ---- 21.16 tümler filtre (CFP: presets-drone2.js; ölçümler OLC21.fuzyon)
/** Projenin döngüsü: sallanma + titreşim + jiroskop sapması. ort: jiroskop kullanılmaz; ki: sapma kestirimi */
const fuzSim = (sure, { alfa = CFP.alfa, ort = false, ki = 0, tohum = 7 } = {}) => {
  const dt = CFP.ms / 1000;
  const w = 2 * Math.PI * CFP.F;
  let s = tohum;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let [aci, jiro, b] = [0, 0, 0];
  const out = [];
  for (let n = 1; n * dt <= sure + 1e-9; n++) {
    const t = n * dt;
    const g = CFP.A * Math.sin(w * t);
    const hiz = CFP.A * w * Math.cos(w * t) + CFP.sapma;
    const ivme = g + (2 * rnd() - 1) * CFP.titre;
    jiro += hiz * dt;
    b += ki * (ivme - aci) * dt;
    aci = alfa * (aci + (ort ? 0 : hiz + b) * dt) + (1 - alfa) * ivme;
    out.push({ t, g, ivme, jiro, aci });
  }
  return out;
};
const FZS = fuzSim(12);
const fzPts = (k) => FZS.filter((q, i) => i % 6 === 5).map((q) => [q.t, q[k]]);
const fuzFig = plot({
  series: [
    { pts: fzPts('ivme'), color: '#94a3b8', label: 'ivmeölçer' },
    { pts: fzPts('jiro'), color: '#f59e0b', label: 'yalnız jiroskop' },
    { pts: fzPts('aci'), color: '#38bdf8', label: 'tümler filtre' },
    { pts: fzPts('g'), color: '#ef4444', dash: true, label: 'gerçek açı' },
  ],
  x0: 0, x1: 12, y0: -30, y1: 90, xlabel: 'zaman (s)', ylabel: 'açı (°)', h: 240,
});

/** Sürekli hâlde filtre hatası: sapmadan kalan ve titreşimden kalan bölüm */
const fzHata = (a) => { const t = CFP.tau(0.01, a) * CFP.sapma; const n = CFP.rmsAcc * Math.sqrt((1 - a) / (1 + a)); return { t, n, top: Math.hypot(t, n) }; };
const ALF = Array.from({ length: 96 }, (_, i) => 0.9 + i * 0.001);
const alfaFig = plot({
  series: [
    { pts: ALF.map((a) => [a, fzHata(a).t]), color: '#f59e0b', dash: true, label: 'jiroskop kayması' },
    { pts: ALF.map((a) => [a, fzHata(a).n]), color: '#94a3b8', dash: true, label: 'titreşim' },
    { pts: ALF.map((a) => [a, fzHata(a).top]), color: '#38bdf8', label: 'toplam (hesap)' },
  ],
  marks: Object.entries(OLC21.fuzyon.alfa).map(([a, h]) => ({ x: Number(a), y: h, label: '' })),
  x0: 0.9, x1: 1, y0: 0, y1: 5, xlabel: 'ALFA', ylabel: 'RMS hata (°)', h: 210,
});
const FZ = { w: 2 * Math.PI * CFP.F, tau: CFP.tau() };
FZ.gec = (CFP.A * FZ.w * FZ.tau) / Math.hypot(1, FZ.w * FZ.tau); // ortalamanın sallanmada bıraktığı hata genliği

export const THEORY = {
  'l21-itki': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Kargo drone’u tasarlayan bir mühendisin ilk sorusu şudur: “Bu pervane bu motorla kaç gram kaldırır ve bunun için kaç amper ister?” Katalog sayıları iyimserdir. Bu yüzden ciddi her ekip motoru bir **itki standına** bağlar ve kendi gaz–itki eğrisini çıkarır. Bu derste aynısını yapacaksın.' },
      { p: 'Drone havada asılı kalmak için tam ağırlığı kadar itki üretmelidir: 550 g’lık dört motorlu bir drone’da her pervane yaklaşık 138 g taşır. Fazlası tırmanma ve manevra payıdır. İtkinin neye bağlı olduğunu bilirsen pervane, motor ve pil seçimini deneme yanılmaya bırakmazsın.' },
      { h: 'İtki nereden gelir?' },
      { p: 'Pervane kanatları birer küçük kanat profilidir: döndükçe havayı aşağı doğru hızlandırır. Newton’un üçüncü yasası: hava aşağı itilince pervane yukarı itilir. Motor dururken (drone ilerlemiyorken) ölçülen itkiye **statik itki** denir.' },
      { formula: 'T = Ct · ρ · n² · D⁴', where: `T: itki (N), n: devir (dev/s), D: pervane çapı (m), ρ ≈ 1,225 kg/m³ hava yoğunluğu, Ct: pervaneye özgü itki katsayısı (tipik 0,08–0,2; standdaki 5,1×4,3×3 pervane için simülatörde ≈ ${fmt(CT5, 4)}). Devir burada dakikada değil **saniyede** tur olarak girilir: dev/dk ÷ 60.` },
      { p: '**Neden n² ve D⁴?** Pervanenin süpürdüğü dairenin alanı D² ile, kanat ucunun hızı n·D ile orantılıdır. Havaya verilen hız uç hızıyla orantılı olduğu için saniyede itilen hava kütlesi ρ·D²·(n·D) kadardır; her kilograma verilen hız da yine n·D’dir. İtki, kütle akışı ile hızın çarpımıdır: ρ·D²·(n·D)·(n·D) = ρ·n²·D⁴. Kanadın şekli (adım, kanat sayısı, profil) tek bir sayıda, Ct’de toplanır.' },
      { box: 'note', title: 'Benzetme: kürek', text: 'Pervaneyi suyu geriye iten bir kürek gibi düşünebilirsin: ne kadar çok suyu ne kadar hızlı itersen o kadar ileri gidersin. Benzetmenin bozulduğu yer: kürek suyu düz bir yüzeyle iter, pervane kanadı ise uçak kanadı gibi **kaldırma kuvveti** üretir. Bu yüzden kanadın açısı (adım) fazla büyürse hava kanattan ayrılır ve itki artmak yerine düşer.' },
      { fig: thrustCurve, caption: 'Standdaki motor–pervane–pil modelinin gaz–itki eğrisi (mavi) ve “devir gazla orantılı” varsayımının verdiği karesel eğri (kesikli).' },
      { p: `İtki **devrin karesiyle** artar; pervaneyi çevirmek için gereken güç ise yaklaşık **n³** ile. Devir gazla tam orantılı olsaydı yarım gaz, tam itkinin dörtte birini verirdi (kesikli eğri). Standda %50 gazda ${bin(S50.g)} g ölçersin: tam gazdaki ${bin(S100.g)} g’ın yaklaşık %${bin((S50.g / S100.g) * 100)} kadarı. Fark tam gaz tarafından gelir: akım büyüdükçe pil gerilimi sarkar ve sargı direnci devri keser, eğrinin ucu “ideal”in altında kalır.` },
      { table: { head: ['Gaz', 'Devir (dev/dk)', 'İtki', 'Pil akımı', 'Verim'], rows: [standRow(25, S25), standRow(50, S50), standRow(75, S75), standRow(100, S100)] } },
      { p: 'Tablonun son sütununa bak: gaz arttıkça her watt başına alınan itki (**g/W**) düşer. Tam gaz pahalıdır; verimli uçuş düşük gazda, büyük pervaneyle olur.' },
      { h: 'Çap, adım, kanat sayısı' },
      { table: { head: ['Değişiklik', 'İtki', 'Akım / güç', 'Not'], rows: [['Çap ↑ (5" → 6")', '× (6/5)⁴ ≈ 2,1', 'çok artar', 'gövdeye sığmalı'], ['Adım ↑ (4,3 → 5)', '↑ (ileri uçuşta daha çok)', '↑', 'daha hızlı uçar'], ['Kanat 2 → 3', '≈ %15–25 ↑', '↑', 'daha çok tutuş, daha az verim'], ['Devir ↑', '∝ n²', '∝ n³', 'uç hızı Mach 0,6’yı geçmemeli']] } },
      { p: '**Adım** (pitch), pervanenin bir turda kaymadan ilerleyeceği mesafedir: 5×4,3 pervane 5 inç çaplı, 4,3 inç adımlıdır (1 inç = 2,54 cm). Standdaki pervanenin katalog adı 51433’tür: 5,1 inç çap, 4,3 inç adım, 3 kanat. Tablodaki oranlar “aynı devirde” içindir. Gerçekte daha büyük pervane motoru daha çok yükler, motor aynı devre çıkamaz ve akım hızla artar.' },
      { h: 'İtki standı nasıl ölçer?' },
      { p: 'Motor bir **yük hücresi**nin ucuna bağlanır. Yük hücresi, üstüne yapıştırılmış gerinim ölçerlerin direnci eğilince değişen alüminyum bir çubuktur; itki kadar kuvvet, milivoltun altında bir gerilim farkı üretir. **HX711**, bu farkı yükseltip 24 bit sayıya çeviren ADC’dir. Kod önce boşta **dara** alır (tare), sonra bilinen bir ağırlıkla bulunan katsayıya bölerek gram verir.' },
      { fig: standFig, caption: 'İtki standının sinyal yolu: pot gazı belirler, ESC motoru sürer, yük hücresi itkiyi tartar.' },
      { code: `tarti.set_scale(420.0);          // katsayı: ham değer / gram
tarti.tare(10);                  // motor dururken 10 örnek ortalaması = sıfır noktası
float itki = tarti.get_units(4); // (ham − dara) / katsayı, 4 örnek ortalaması` },
      { example: { title: 'Örnek 1: Ham değerden grama', q: `HX711 motor dururken ${bin(HX.sifir)} okuyor (dara). Motor çalışırken ham değer ${bin(HX_HAM)} oldu. Katsayı ${HX.katsayi} ham/gram ise itki kaç gram?`, given: [`dara = ${bin(HX.sifir)}`, `ham = ${bin(HX_HAM)}`, `katsayı = ${HX.katsayi} ham/g`], steps: [`Daradan arındır: ${bin(HX_HAM)} − ${bin(HX.sifir)} = ${bin(HX_HAM - HX.sifir)}.`, `Katsayıya böl: ${bin(HX_HAM - HX.sifir)} / ${HX.katsayi} = ${bin((HX_HAM - HX.sifir) / HX.katsayi)} g.`], result: `İtki ${HX.gram} g. Dara alınmasaydı sonuç ${bin(HX_HAM / HX.katsayi)} g çıkardı: yük hücresinin kendi sıfır kayması itki sanılırdı.`, verify: [(HX_HAM - HX.sifir) / HX.katsayi, HX.gram, 1e-9] } },
      { example: { title: 'Örnek 2: Devir artınca itki', q: `Bir pervane ${bin(NK.rpm1)} dev/dk’da ${NK.g1} g itki veriyor. Aynı pervane ${bin(NK.rpm2)} dev/dk’da yaklaşık kaç gram verir?`, steps: [`Devir oranı: ${bin(NK.rpm2)} / ${bin(NK.rpm1)} = ${fmt(NK.rpm2 / NK.rpm1, 1)}.`, `İtki devrin karesiyle artar: ${fmt(NK.rpm2 / NK.rpm1, 1)}² = ${fmt((NK.rpm2 / NK.rpm1) ** 2, 2)}.`, `Yeni itki: ${NK.g1} × ${fmt((NK.rpm2 / NK.rpm1) ** 2, 2)} = ${fmt(NK_G2, 1)} g.`], result: `Yaklaşık ${bin(NK_G2)} g. Devir yalnızca %50 arttı ama itki iki katını geçti; gereken güç ise ${fmt((NK.rpm2 / NK.rpm1) ** 3, 2)} katına çıktı (n³).`, verify: [NK_G2, 562.5, 1e-6] } },
      { example: { title: 'Örnek 3: Formülle standdaki itki', q: `Standda %50 gazda motor ${bin(S50.rpm)} dev/dk dönüyor. Pervane 5,1 inç (D = ${fmt(D5, 4)} m), Ct ≈ ${fmt(CT5, 4)}. Statik itki kaç newton ve kaç gram?`, given: [`n = ${bin(S50.rpm)} / 60 = ${fmt(S50.n, 1)} dev/s`, `D⁴ = ${sci(D5 ** 4, 3)} m⁴`, 'ρ = 1,225 kg/m³'], steps: [`n² = ${fmt(S50.n, 1)}² ≈ ${bin(S50.n ** 2)}.`, `T = ${fmt(CT5, 4)} · 1,225 · ${bin(S50.n ** 2)} · ${sci(D5 ** 4, 3)} ≈ ${fmt(T50_N, 2)} N.`, `Grama çevir: ${fmt(T50_N, 2)} / 9,81 · 1000 ≈ ${bin((T50_N / G0) * 1000)} g.`], result: `Yaklaşık ${fmt(T50_N, 2)} N, yani ${bin((T50_N / G0) * 1000)} g: tablodaki %50 satırıyla aynı. Yük hücresi ve formül aynı şeyi iki ayrı yoldan söyler.`, verify: [T50_N, S50.N, 1e-6] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Darayı motor dönerken almak: o anki itki “sıfır” sayılır ve bütün ölçümler o kadar eksik çıkar. `tare()` her zaman motor dururken çağrılır.' },
      { box: 'mistake', text: 'Gazı itkiyle doğru orantılı sanmak: “%50 gaz = yarım itki” değildir. Askıda kalma gazını tahmin ederken eğriyi kullan, cetveli değil.' },
      { h: 'Simülatör ve gerçek stand' },
      { list: [`**Modellenir:** pilin iç direnci (${bin(ST.Rpil * 1000)} mΩ) ve gerilim sarkması, her biri 1 mΩ olan kablolar, HX711 ham değerindeki küçük gürültü (gram olarak yarım gramın altında).`, '**Modellenmez:** motorun titreşimi, yer ve duvar yakınlığının hava akışına etkisi, motor ısındıkça artan sargı direnci. Standdaki pil deney boyunca boşalmaz; şarj durumunu parça ayarından sen seçersin.', `Standdaki ESC parçası 30 A’lık ayarla gelir. Tam gazda motor yaklaşık ${bin(S100.Ibat)} A çeker ve simülatör aşırı akım uyarısı yazar; gerçek bir ESC bu akımda yanar.`] },
      { box: 'warn', text: `Gerçek standda: pervaneyi ilk denemede **takma**, motoru sağlam vidala, pervanenin dönme düzleminde durma, gözlük tak. Bu standda tam gazda kanat ucu saniyede ${bin(TIP)} m (saatte yaklaşık ${bin(TIP * 3.6)} km, Mach ${fmt(TIP / 343, 2)}) hızla döner; kırılan bir kanat mermi gibi fırlar.` },
      { recap: ['Statik itki T = Ct·ρ·n²·D⁴: devrin karesi, çapın dördüncü kuvveti.', 'Güç yaklaşık n³ ile artar; gaz yükseldikçe g/W verimi düşer.', 'Gaz–itki eğrisi doğrusal değildir; tam gaza yakın pil sarkması eğriyi yatırır.', 'İtki standı: yük hücresi + HX711; önce dara, sonra katsayı.', 'Pervane takılı motor tehlikelidir: dönme düzleminden uzak dur.'] },
      { check: [{ q: 'Aynı devirde 5 inç yerine 7 inç pervane takılırsa itki kabaca kaç katına çıkar?', a: '(7/5)⁴ ≈ 3,8 katına. İtki çapın dördüncü kuvvetiyle artar; ama motor o yükte aynı devri tutamaz.' }, { q: 'Devir %10 artarsa itki ve güç yaklaşık yüzde kaç artar?', a: 'İtki 1,1² = 1,21, yani %21; güç 1,1³ ≈ 1,33, yani %33 artar.' }, { q: 'Kod `tare()` çağırmadan `get_units()` okursa ne görürsün?', a: 'Yük hücresinin sıfır kayması da grama çevrilir; motor dururken bile yüzlerce gram okunur.' }, { q: 'Tabloda gaz arttıkça g/W neden düşüyor?', a: 'İtki n² ile, güç n³ ile arttığı için itki/güç oranı 1/n gibi azalır; ayrıca akım büyüdükçe sargı ve pil kayıpları (I²·R) artar.' }, { q: 'Yüksek rakımlı bir yerde (hava daha seyrek) aynı devirde itki ne olur?', a: 'Azalır: itki hava yoğunluğu ρ ile doğru orantılıdır.' }] },
    ],
  'l21-kv': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Aynı 2207 motor gövdesi mağazada iki ayrı KV ile satılır: 1750KV ve 2450KV. Yanlışını 6S pile takarsan pervane ucu ses hızına yaklaşır, motor dakikalar içinde yanar. Pilin üstündeki “4S 1300 mAh 100C” yazısı da süs değildir: kaç volt, ne kadar süre ve en çok kaç amper sorularının cevabıdır.' },
      { h: 'KV nedir?' },
      { p: '**KV**, fırçasız motorun yüksüz devrinin volt başına değeridir: 1750KV motor 16,8 V’ta yüksüz ~**29 400 dev/dk** döner. Yük altında (pervane) devir düşer. Düşük KV motor büyük pervaneyi yüksek gerilimle; yüksek KV motor küçük pervaneyi düşük gerilimle sürer. **Kt = 9,55 / KV** (N·m/A): düşük KV → amper başına daha çok tork.' },
      { p: '**Neden böyle?** Dönen her motor aynı zamanda bir üreteçtir: sargılarında devirle orantılı bir **ters gerilim** (ters EMK; 20. seviyedeki adıyla geri EMF) oluşur, büyüklüğü devir / KV kadardır. Sargıdan akan akımı pil gerilimi ile ters gerilimin farkı belirler. Yüksüz motor, ters gerilim pil gerilimine neredeyse eşitlenene kadar hızlanır; o noktada akım çok küçüktür. Pervane takınca motor yavaşlar, fark büyür, akım ve tork artar.' },
      { formula: 'I = (V − n / KV) / Rm', where: 'V: motora uygulanan gerilim, n: devir (dev/dk), Rm: sargı direnci (standdaki 2207 için 0,052 Ω)' },
      { box: 'note', title: 'Benzetme: bisiklet vitesi', text: 'Düşük KV düşük vitese benzer: az hız, çok tork, büyük pervaneyi rahat çevirir. Yüksek KV yüksek vitestir. Benzetmenin bozulduğu yer: vitesi yolda değiştirebilirsin, KV ise sargının tel sayısıyla fabrikada belirlenir. Hızı sen ancak gerilimle (hücre sayısı ve gaz) değiştirirsin.' },
      { table: { head: ['Drone', 'Motor', 'KV', 'Pil', 'Pervane'], rows: [['Tiny whoop', '0802', '19 000', '1S', '31 mm'], ['5" freestyle', '2207', '1750–2450', '4–6S', '5"'], ['7" uzun menzil', '2806,5', '1300', '6S', '7"'], ['F450', '2212', '920', '3S', '10"']] } },
      { h: 'ESC: elektronik hız kontrolcüsü' },
      { p: 'Fırçasız motorun üç sargısı sırayla anahtarlanmalıdır: ESC bunu MOSFET köprüleriyle yapar. Girişi servo gibi **1000–2000 µs** darbedir. Açılışta gaz en düşükteyse **silahlanır** (bip bip); açılışta gaz en yüksekteyse **kalibrasyon** kipine girer ve sonraki en düşük değeri kaydeder.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(60, 80, 80, 44, 'Arduino')}${sym.arrow(100, 80, 150, 80, '1000–2000 µs')}${sym.box(195, 80, 80, 44, 'ESC')}${sym.arrow(235, 80, 285, 80, 'A B C')}${sym.box(325, 80, 70, 44, 'BLDC')}${sym.box(195, 150, 80, 30, 'LiPo 4S')}${sym.wire([[195, 135], [195, 102]])}`, 380, 175), caption: 'Güç pilden ESC’ye, oradan üç faz kablosuyla motora gider. Arduino yalnızca ince bir sinyal teliyle “ne kadar gaz” olduğunu söyler.' },
      { fig: pwmFig, caption: 'Gaz bilgisi darbenin genişliğindedir. Arduino Servo kütüphanesi darbeyi 20 ms’de bir yineler; `writeMicroseconds()` yalnızca genişliği değiştirir.' },
      { table: { head: ['Darbe', 'ESC’nin gördüğü gaz'], rows: [usRow(1000), usRow(1020), usRow(1250), usRow(1500), usRow(1750), usRow(2000)] } },
      { p: 'Tablonun ilk iki satırı aynı: bu ESC en alttaki 20 µs’yi **ölü bölge** sayar, böylece 1000 µs’deki küçük titremeler motoru kıpırdatmaz. Silahlanma için darbenin açılıştan sonra yaklaşık 0,3 s boyunca en düşükte kalması gerekir. Sinyal kesilirse motor durur ve ESC yeniden silahlanmayı bekler: bu bir güvenlik önlemidir.' },
      { h: 'LiPo pil' },
      { p: 'Bir LiPo hücresi 4,2 V dolu, 3,7 V nominal, **3,3–3,5 V** boş sayılır (altı hücreye zarar verir). **4S** = 4 seri hücre (16,8 V dolu). **C değeri** sürekli akım sınırıdır: 1300 mAh 100C → 130 A. Gerçekte iç direnç akımla gerilimi düşürür (**sarkma**); yüksek akımda pil ısınır.' },
      { formula: 'V = E − I · R_iç', where: `E: yüksüz pil gerilimi, I: çekilen akım, R_iç: paketin iç direnci (standdaki 4S pilde ${bin(ST.Rpil * 1000)} mΩ)` },
      { fig: lipoFig, caption: 'Yüksüz 4S LiPo gerilimi şarj durumuna göre (drone atölyesindeki pil modeli). Eğri ortada yatay, sonda diktir: gerilim 14 V’un altına indiyse geriye çok az enerji kalmıştır.' },
      { box: 'tip', text: 'Kullanılabilir kapasite ~%80’dir: uçuş süresi ≈ 0,8 · kapasite (Ah) / ortalama akım (A) · 60 dk.' },
      { example: { title: 'Örnek 1: KV’den devir', q: `Standdaki 2207 motor ${KV.kv}KV. Pil ${fmt(KV.V, 1)} V iken yüksüz kaç dev/dk döner? Pervaneyle tam gazda ölçülen ${bin(S100.rpm)} dev/dk bunun yüzde kaçı?`, steps: [`Yüksüz devir = KV × V = ${KV.kv} × ${fmt(KV.V, 1)} = ${bin(KV_RPM0)} dev/dk.`, `Yük altındaki oran: ${bin(S100.rpm)} / ${bin(KV_RPM0)} = ${fmt(S100.rpm / KV_RPM0, 2)}.`], result: `Yüksüz ${bin(KV_RPM0)} dev/dk; pervaneyle bunun yaklaşık %${bin((S100.rpm / KV_RPM0) * 100)} kadarı. Aradaki fark, sargı direncinde ve sarkan pilde kaybolan gerilimdir.`, verify: [KV_RPM0, 39200, 1e-9] } },
      { example: { title: 'Örnek 2: Darbe genişliğinden gaz', q: `Kod \`esc.writeMicroseconds(${PW.us})\` gönderiyor. ESC 1000–2000 µs’ye kalibreli ve alttaki 20 µs ölü bölge. Motor yüzde kaç gaz görür?`, given: ['min = 1000 µs, max = 2000 µs', 'ölü bölge = 20 µs'], steps: [`Kullanılabilir aralık: 2000 − 1000 − 20 = 980 µs.`, `Darbenin ölü bölgeden sonraki kısmı: ${PW.us} − 1000 − 20 = ${PW.us - 1020} µs.`, `Gaz = ${PW.us - 1020} / 980 = ${fmt(PW_THR, 3)}.`], result: `Yaklaşık %${bin(PW_THR * 100)} gaz. Ölü bölge yüzünden “(µs − 1000) / 10” kestirmesi birkaç puan fazla söyler.`, verify: [PW_THR, 430 / 980, 1e-9] } },
      { example: { title: 'Örnek 3: Pil bu akıma dayanır mı?', q: `Standda %75 gazda ESC pilden yaklaşık ${BAT.I} A çekiyor. Pil 4S ${B4.mah} mAh ${BAT.c}C, yüksüz ${fmt(ST.E, 1)} V, iç direnci ${bin(ST.Rpil * 1000)} mΩ. Pil ucundaki gerilim, C yükü ve bu akımda dayanma süresi nedir?`, steps: [`Sarkma: I · R_iç = ${BAT.I} × ${fmt(ST.Rpil, 3)} = ${fmt(BAT.I * ST.Rpil, 2)} V; pil ucu ${fmt(ST.E, 1)} − ${fmt(BAT.I * ST.Rpil, 2)} = ${fmt(BAT_V, 2)} V.`, `C yükü: ${BAT.I} A / ${fmt(BAT.ah, 1)} Ah = ${bin(BAT_C)}C; sınır ${BAT.c}C (${bin(BAT.ah * BAT.c)} A).`, `Süre: 0,8 × ${fmt(BAT.ah, 1)} / ${BAT.I} × 60 = ${fmt(BAT_MIN, 1)} dk.`], result: `Pil ${fmt(BAT_V, 2)} V’a sarkar, ${bin(BAT_C)}C ile rahat çalışır ama bu gazda yalnızca ${fmt(BAT_MIN, 1)} dakika dayanır. Akım sınırı bol olsa da enerji çabuk biter.`, verify: [BAT_MIN, (0.8 * 1.3 * 60) / BAT.I, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Kalibrasyonu pervane takılıyken yapmak: kalibrasyon tam gaz darbesiyle başlar. ESC onu kalibrasyon yerine gaz sanarsa motor bir anda tam devire çıkar. Pervaneyi sök, önce Arduino’yu çalıştır, sonra pili tak.' },
      { box: 'mistake', text: 'ESC’yi pilin C değerine bakarak seçmek: ESC’nin amper değeri **motorun** tam gazda çektiği akımdan büyük olmalıdır. Pil 130 A verebiliyor diye 30 A’lık ESC 50 A’ya dayanmaz.' },
      { h: 'Simülatör ve gerçek dünya' },
      { list: ['Simülatör üç fazın tek tek anahtarlanmasını ve motorun dönüş yönünü modellemez; gerçekte iki faz kablosunun yerini değiştirmek yönü çevirir.', 'Kalibrasyon ve silahlanma sıraları ile sinyal kesilince durma modellenir. Standdaki pilin gerilimi akımla sarkar ama pil boşalmaz ve ısınmaz.', 'Simülatörün C yorumlayıcısı `int` ara sonuçlarında 16 bit taşmayı uygulamaz. Gerçek Uno’da `gaz * 1000` gibi bir çarpım 32 767’yi aşınca taşar: büyük ara sonuçlarda `long` kullan.'] },
      { box: 'warn', title: 'LiPo güvenliği', text: 'LiPo delinirse, kısa devre olursa ya da hücresi 4,2 V’un üstüne şarj edilirse alev alabilir. Yalnızca **dengeli (balance)** şarj aleti kullan, şarj sırasında başından ayrılma, pili yanmaz torbada sakla. Hücre başına 3,3 V’un altına indirme; şişmiş pili kullanma. Uzun süre bekleyecek pili hücre başına yaklaşık 3,8 V’ta bırak.' },
      { recap: ['Yüksüz devir = KV × gerilim; yük altında devir düşer, akım artar: I = (V − n/KV) / Rm.', 'Kt = 9,55 / KV: düşük KV amper başına daha çok tork verir, büyük pervane ister.', 'ESC girişi 1000–2000 µs darbedir; açılışta düşük gaz silahlar, yüksek gaz kalibrasyona sokar.', 'LiPo: hücre 4,2 V dolu, 3,3 V altı zararlı; C × Ah = akım sınırı; V = E − I·R_iç.', 'Uçuş süresi ≈ 0,8 · Ah / A · 60 dakika.'] },
      { check: [{ q: '920KV motor 3S dolu pille (12,6 V) yüksüz kaç dev/dk döner?', a: '920 × 12,6 ≈ 11 600 dev/dk. Büyük pervaneli F450 bu yüzden yavaş ama verimli döner.' }, { q: 'Motor pervaneyle yavaşlayınca akım neden artar?', a: 'Ters gerilim devirle orantılıdır; devir düşünce pil gerilimi ile ters gerilim arasındaki fark büyür ve I = (V − n/KV)/Rm artar.' }, { q: 'ESC açılışta 1500 µs görürse ne yapar?', a: 'Ne silahlanır ne kalibrasyona girer: gaz en düşükte olmadığı için bekler ve uyarı bipleri verir. Bu, motorun kazara dönmesini önler.' }, { q: '2200 mAh 40C pil sürekli en çok kaç amper verebilir?', a: '2,2 Ah × 40 = 88 A.' }, { q: 'İki pilin kapasitesi aynı, birinin iç direnci iki kat. Tam gazda fark ne olur?', a: 'İç direnci büyük olan daha çok sarkar (I·R_iç iki kat), motor daha az devir ve itki verir, pil de daha çok ısınır.' }] },
    ],
  'l21-tasarim': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'İlk drone’unu yapanların en sık yaşadığı hayal kırıklığı: parçalar tek tek iyi, ama drone ya ağır kalıyor ya üç dakikada pili bitiriyor ya da ilk tam gazda ESC yanıyor. Hepsi lehimden önce, bir sayfalık hesapla görülebilir. Atölyenin **Tasarla** sekmesi bu hesabı yapar; bu derste sayıların nereden geldiğini öğreneceksin.' },
      { h: 'İtki/ağırlık (T/W)' },
      { p: 'Tüm motorların tam gaz itkisinin kalkış ağırlığına oranıdır. **T/W = 1** ancak havada asılı kalır; **2** sakin uçuş; **4–6** kameralı/uzun menzil; **8–12** freestyle/yarış. T/W yükseldikçe manevra payı artar ama motor ve pil ağırlaşır.' },
      { formula: 'T/W = (motor sayısı × motor başına tam gaz itkisi) / kalkış ağırlığı', where: 'itki ve ağırlık aynı birimde (ikisi de gram ya da ikisi de newton)' },
      { p: '**Kalkış ağırlığı** gövde, motorlar, pervaneler, ESC, uçuş kartı, pil, kamera ve yükün toplamıdır. Atölye buna kablo, vida ve bant için %5 ekler: bu küçük kalemler gerçekte de unutulur ve drone hep hesaptan ağır çıkar. **Tam gaz itkisi** katalogdaki tek motor değeri değildir: dört motor aynı anda tam gaz çekince pil sarkar ve her motor tek başına verdiğinden azını verir.' },
      { table: { head: ['Tür', 'T/W', 'Askı gazı', 'Uçuş'], rows: [['Kameralı / F450', '3–5', '%35–45', '12–20 dk'], ['5" freestyle', '8–12', '%20–30', '3–6 dk agresif'], ['7" uzun menzil', '4–6', '%25–35', '15–30 dk'], ['Kargo heksa', '2,5–3,5', '%45–55', '10–18 dk']] } },
      { p: 'Atölyedeki üç hazır tasarımın hesaplanmış değerleri (5 inç freestyle’ı uygulamada kendin okuyacaksın):' },
      { table: { head: ['Hazır tasarım', 'Ağırlık', 'T/W', 'Askı gazı', 'Askı süresi', 'Agresif süre'], rows: [designRow('whoop'), designRow('lr7'), designRow('hex')] } },
      { h: 'Askı noktası' },
      { p: 'Askıda her motor ağırlığın 1/n’ini taşır. Atölye bu itki için motor–pervane–pil denge noktasını çözer: **V_eff = d·V_pil**, **I = (V_eff − ω/Kv)/Rm**, motor torku = pervane torku. Sonuç: askı gazı, akım, verim (g/W) ve uçuş süresi.' },
      { p: `Bu üç eşitliği sırayla oku. ESC gazı **d** oranında açık kalan bir anahtardır, motor ortalamada pil geriliminin d katını görür. Akım, bu gerilim ile motorun ters geriliminin farkından doğar (21.2). Devir, motorun torku pervanenin istediği torka eşit olana kadar değişir. **Askı gazı**, bu dengede toplam itkinin ağırlığa eşit olduğu gazdır. Kaba bir üst sınır istersen itkinin gazın karesiyle arttığını varsay: gaz ≈ 1/√(T/W). Heksa için bu %${bin(100 / Math.sqrt(HX6.tw))} verir; atölye pil sarkmasını da çözdüğü için %${bin(HX6.hoverThr * 100)} bulur.` },
      { box: 'tip', text: 'Askı gazı %50’yi geçiyorsa drone rüzgâra ve ani manevraya cevap veremez; %20’nin altındaysa gaz çubuğu çok hassaslaşır. Kameralı uçuş için %30–45 rahat bir aralıktır.' },
      { h: 'Akım bütçesi ve güç dağıtımı' },
      { fig: powerFig, caption: 'Güç dağıtımı: pil bütün motorların toplam akımını verir, her ESC kanalı kendi motorunun akımını taşır. Uçuş kartı ve alıcı ESC’nin 5 V çıkışından (BEC) beslenir.' },
      { list: ['**ESC**: amper değeri, tek motorun tam gazdaki akımından büyük olmalı. Atölye %85’in üstünde sarı, %100’ün üstünde kırmızı uyarı verir.', '**Pil**: C × Ah, bütün motorların toplam akımını karşılamalı. Kısa süreli aşım (patlama) kabul edilir, sürekli aşım pili şişirir.', '**Motor**: kendi en büyük akımı vardır; fazla büyük pervane ya da fazla hücre bu sınırı aşar ve sargıyı yakar.', '**Kablo ve konnektör**: 150 A ince kabloyu lehiminden söker. Atölye kablolar için 4 mΩ ek direnç sayar.'] },
      { h: 'Ağırlık sarmalı' },
      { p: 'Daha büyük pil daha uzun uçuş verir, ama daha ağırdır → askı akımı artar → kazanç azalır. Bir noktadan sonra pil büyütmek süreyi **kısaltır**. Uzun menzil için düşük KV + büyük pervane + yüksek enerji yoğunluklu **Li-ion** iyi bir çözümdür (ama C değeri düşüktür).' },
      { fig: spiralFig, caption: `Basit model: 5 inç gövdeye (pilsiz ${bin(SP.m0)} g) aynı hücre tipinden gittikçe büyük pil takılıyor. Askı akımı ağırlığın 1,5’inci kuvvetiyle artar; süre önce uzar, sonra kısalır.` },
      { p: `Eğrinin tepesi, pilin ağırlığı drone’un geri kalanının iki katına ulaştığı yerdedir (burada yaklaşık ${bin(SP_BEST / 100) * 100} mAh). Gerçekte oraya varılmaz: çok önce askı gazı %50’yi aşar ve drone uçulmaz hâle gelir.` },
      { example: { title: 'Örnek 1: Heksa kargonun T/W oranı', q: `Heksa kargo tasarımının kalkış ağırlığı ${bin(HX6.weight.total)} g (500 g yük dahil). Altı motor tam gazda toplam ${bin(gTot(HX6))} g itki veriyor. T/W kaç? Askıda her motor kaç gram taşır?`, steps: [`T/W = ${bin(gTot(HX6))} / ${bin(HX6.weight.total)} = ${fmt(gTot(HX6) / HX6.weight.total, 2)}.`, `Askıda motor başına: ${bin(HX6.weight.total)} / 6 = ${bin(HX6.weight.total / 6)} g.`, `Motor başına tam gaz itkisi ${bin(gTot(HX6) / 6)} g olduğundan askıda itkinin %${bin((HX6.weight.total / gTot(HX6)) * 100)} kadarı kullanılır.`], result: `T/W ≈ ${fmt(HX6.tw, 1)}: kargo için yeterli, akrobasi için az. Yükü artırırsan oran hızla 2’ye yaklaşır.`, verify: [gTot(HX6) / HX6.weight.total, HX6.tw, 1e-6] } },
      { example: { title: 'Örnek 2: 7 inç uzun menzilin askı süresi', q: `7 inç tasarım askıda pilden ${fmt(LR.hover.Ibat, 2)} A çekiyor. Pil 6S ${LR_B.mah} mAh Li-ion (kullanılabilir kapasite %85). Rüzgâr ve manevra için %10 pay bırakırsan askı süresi kaç dakika?`, given: [`kapasite = ${fmt(LR_B.mah / 1000, 1)} Ah`, 'kullanılabilir oran = 0,85 (LiPo’da 0,80)', 'pay çarpanı = 0,9'], steps: [`Kullanılabilir yük: ${fmt(LR_B.mah / 1000, 1)} × 0,85 = ${fmt((LR_B.mah / 1000) * 0.85, 2)} Ah.`, `Saat olarak süre: ${fmt((LR_B.mah / 1000) * 0.85, 2)} / ${fmt(LR.hover.Ibat, 2)} = ${fmt(((LR_B.mah / 1000) * 0.85) / LR.hover.Ibat, 3)} sa.`, `Dakika ve pay: ${fmt(((LR_B.mah / 1000) * 0.85) / LR.hover.Ibat, 3)} × 60 × 0,9 ≈ ${fmt(LR_T, 1)} dk.`], result: `Yaklaşık ${bin(LR_T)} dakika. Aynı drone agresif uçuşta ${fmt(LR.tAgg, 1)} dakika dayanır: ortalama akım iki katını geçer.`, verify: [LR_T, LR.tHover, 1e-6] } },
      { example: { title: 'Örnek 3: 5 inç freestyle’ın akım bütçesi', q: `5 inç freestyle tam gazda motor başına ${fmt(FS.full.motor.I, 1)} A, pilden toplam ${bin(FS.full.Ibat)} A çekiyor. ESC ${FS.parts.esc.amps} A, pil ${FS_B.mah} mAh ${FS_B.c}C. ESC ve pil yeterli mi?`, steps: [`ESC: ${fmt(FS.full.motor.I, 1)} / ${FS.parts.esc.amps} = %${bin((FS.full.motor.I / FS.parts.esc.amps) * 100)}. Sınırın altında ama pay az.`, `Pilin sürekli sınırı: ${fmt(FS_B.mah / 1000, 1)} Ah × ${FS_B.c} = ${bin((FS_B.mah / 1000) * FS_B.c)} A.`, `Pilin gördüğü yük: ${bin(FS.full.Ibat)} A / ${fmt(FS_B.mah / 1000, 1)} Ah = ${bin(FS.cLoad)}C.`], result: `ESC dayanır. Pil ise tam gazda ${bin(FS.cLoad)}C ile ${FS_B.c}C sınırını aşar: atölyenin sarı uyarısı budur. Freestyle’da tam gaz birkaç saniye sürdüğü için kabul edilir.`, verify: [FS.full.Ibat / (FS_B.mah / 1000), FS.cLoad, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'T/W’yi katalogdaki “tek motor, taze pil” itkisinden hesaplamak. Dört motor birlikte tam gaz çekince pil sarkar; gerçek toplam itki dört katın belirgin biçimde altında kalır.' },
      { box: 'mistake', text: 'Uçuş süresini uzatmak için durmadan pil büyütmek. Kazanç küçülür, askı gazı yükselir. Önce verimi artır: daha büyük pervane, daha düşük KV, daha hafif gövde.' },
      { box: 'warn', text: 'Atölyedeki **⛔ kırmızı** uyarılar (pervane gövdeye sığmıyor, ESC/pil aşırı akım) gerçek hayatta yanık ya da kırık demektir. **⚠ sarı** uyarılar sınırda çalışma demektir.' },
      { h: 'Atölye ve gerçek drone' },
      { p: 'Atölye pil sarkmasını, ESC kaybını ve ağırlık merkezinin kaymasını hesaba katar. Hava yoğunluğunu deniz seviyesinde sabit alır; yüksek rakım ve sıcak hava modellenmez. Pervanelerin birbirinin ve gövdenin hava akışını bozması da hesapta yoktur: gerçek drone’da itki hesabın biraz altında kalır.' },
      { recap: ['T/W = toplam tam gaz itkisi / kalkış ağırlığı.', 'Askı gazı %50’nin altında olmalı; kaba üst sınır 1/√(T/W).', 'Akım bütçesi: ESC motor akımından, pilin C × Ah değeri toplam akımdan büyük olmalı.', 'Uçuş süresi ≈ kullanılabilir Ah / ortalama akım × 60.', 'Ağırlık sarmalı: pili büyütmenin getirisi azalır, bir noktadan sonra süre kısalır.'] },
      { check: [{ q: 'Kalkış ağırlığı 1200 g, dört motorun her biri tam gazda 900 g veriyor. T/W kaç ve bu drone ne için uygun?', a: '3600 / 1200 = 3. Sakin kameralı uçuş için uygun; akrobasi için az.' }, { q: 'T/W = 4 olan bir drone için kaba askı gazı tahmini nedir?', a: '1/√4 = 0,5, yani en çok %50. Pil sarkması hesaba katılınca gerçek değer bunun altında çıkar.' }, { q: 'Tek motor tam gazda 25 A çekiyor. 20 A, 30 A ve 45 A ESC’lerden hangisi en hafif güvenli seçimdir?', a: '30 A: akım sınırın %83’ünde kalır. 20 A yanar, 45 A gereksiz ağırlıktır.' }, { q: 'Aynı kapasitede LiPo yerine Li-ion takınca neden daha uzun uçulur ama tam gaz zayıflar?', a: 'Li-ion gram başına daha çok enerji taşır ve daha derin boşaltılabilir, ama C değeri düşük, iç direnci yüksektir: yüksek akımda gerilimi çok sarkar.' }, { q: 'Drone’a 150 g’lık kamera ekledin. Hangi üç değer kötüleşir?', a: 'T/W düşer, askı gazı ve askı akımı artar, dolayısıyla uçuş süresi kısalır.' }] },
    ],
  'l21-pid': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Dört pervaneli bir drone kendi hâline bırakılırsa bir saniyeden kısa sürede devrilir: onu havada tutan, saniyede yüzlerce kez düzeltme yapan uçuş kartıdır. Aynı gövde kötü PID ayarıyla titrer, motorlarını ısıtır ve videoyu jöle gibi sallar; iyi ayarla raya oturmuş gibi uçar. Parçaları değiştirmeden, yalnızca üç dört sayıyla.' },
      { h: 'Kontrol döngüleri' },
      { p: 'Uçuş kartı saniyede binlerce kez jiroskobu okur. **Dış döngü** (açı modu) açı hatasını istenen **dönüş hızına** çevirir; **iç döngü** (oran PID) bu hıza ulaşmak için motorlara fark komutu verir. **Mikser** roll/pitch/yaw komutlarını dört motora dağıtır.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(55, 70, 70, 36, 'açı P')}${sym.arrow(90, 70, 135, 70, 'ω hedef')}${sym.box(175, 70, 70, 36, 'oran PID')}${sym.arrow(210, 70, 245, 70)}${sym.box(280, 70, 60, 36, 'mikser')}${sym.arrow(310, 70, 350, 70, 'M1–4')}${sym.text(190, 140, 'jiroskop (gyro) → iç döngü, açı tahmini → dış döngü')}`, 380, 160), caption: 'İç içe iki döngü: dıştaki “hangi hızla dönmeliyim” der, içteki o hızı tutturur.' },
      { p: '**Neden iki döngü?** Jiroskop dönüş **hızını** doğrudan ve çok az gecikmeyle ölçer; açı ise hesapla tahmin edilir ve daha yavaştır. Hızlı ölçülen büyüklüğü içte, yavaş olanı dışta denetlemek hem kararlı hem çevik bir sistem verir. Motorlar ise yalnızca itki üretebilir: bir ekseni döndürmenin tek yolu bir taraftaki motorları hızlandırıp karşı taraftakileri yavaşlatmaktır.' },
      { fig: quadFig, caption: 'Üstten X düzeni. Komşu pervaneler zıt yönde döner; böylece gövdeye verdikleri tepki torkları birbirini götürür ve drone kendi ekseninde dönmez.' },
      { table: { head: ['İstek', 'Hızlanan motorlar', 'Yavaşlayan motorlar'], rows: [['Sağa yat (roll)', 'sol: M3, M4', 'sağ: M1, M2'], ['Burnu indir, ileri git (pitch)', 'arka: M2, M3', 'ön: M1, M4'], ['Sağa dön (yaw)', 'saat tersi dönenler: M1, M3', 'saat yönü dönenler: M2, M4'], ['Yüksel', 'hepsi', 'yok']] } },
      { p: 'Yaw satırı en az sezgisel olanıdır: pervane bir yöne dönerken gövdeyi ters yöne iter. Saat yönünün tersine dönen iki pervaneyi hızlandırırsan gövde saat yönünde, yani sağa döner. Toplam itki değişmediği için drone yükselmez.' },
      { h: 'Terimler' },
      { table: { head: ['Terim', 'Etkisi', 'Fazlası'], rows: [['P', 'hataya orantılı tepki: hız', 'aşım, hızlı titreşim'], ['I', 'kalıcı hatayı ve rüzgârı siler', 'yavaş salınım, “I-windup”'], ['D', 'hatanın değişimine karşı: sönüm', 'gürültü, motor ısınması'], ['FF (ileri besleme)', 'çubuk hareketine doğrudan tepki', 'aşım (P’den bağımsız)']] } },
      { p: '**Hata**, hedef ile ölçüm arasındaki farktır. Bir benzetme: direksiyonu şeride göre çeviren sürücü. P “şeritten ne kadar uzağım” diye bakar, I “uzun süredir hep aynı yana mı kayıyorum” diye, D “şeride ne hızla yaklaşıyorum, frenlemeli miyim” diye. Benzetmenin bozulduğu yer: sürücü yolu **görür** ve virajı önceden alır; PID yalnızca geçmişe ve şimdiye bakar. Önceden davranmayı FF sağlar: çubuk oynar oynamaz, hata oluşmasını beklemeden komut verir.' },
      { code: `// Oran döngüsünün bir turu (sadeleştirilmiş), dt = 0,002 s
hata = hedef - olcum;
P = Kp * hata;
I = I + Ki * hata * dt;               // birikir: kalıcı hatayı siler
D = -Kd * (olcum - oncekiOlcum) / dt; // ölçümün değişimine karşı fren
komut = P + I + D + FF;
oncekiOlcum = olcum;` },
      { p: 'D terimi hatadan değil **ölçümden** alınır: çubuğu aniden oynattığında hedef sıçrar, hatanın türevi dev bir “tekme” üretirdi. Ölçüm ise sıçramaz. I terimi motorlar doyduğunda (tam gaz ya da rölanti) dondurulur; yoksa birikmeye devam eder ve drone hedefi geçtikten sonra da uzun süre aynı yöne iter (**windup**).' },
      { h: 'Adım cevabını okumak' },
      { fig: stepFig, caption: 'Şematik adım cevabı: hedef (kesikli) aniden değişir; az sönümlü sistem hedefi aşar ve salınır, iyi ayarlı sistem hızla oturur.' },
      { p: '**Yükselme süresi** (%10 → %90), **aşım** (% olarak hedefin ne kadar üstüne çıktı), **oturma süresi** (±%5 bandına girip kaldığı an), **salınım** sayısı. İyi bir ayar: hızlı yükselme, %10’dan az aşım, salınım yok.' },
      { steps: ['Hazır bir profille başla ve **oran darbesi**ni çalıştır: önce iç döngü ayarlanır.', 'Cevap yavaşsa P’yi artır; aşım ve hızlı titreşim başlayınca bir adım geri al.', 'Aşımı D ile söndür. D’yi gereğinden fazla açma: gürültüyü motorlara taşır.', 'Çubuk tepkisi geç geliyorsa FF ekle; aşım FF’den geliyorsa azalt.', 'Askıda yavaş kayma ya da kalıcı hata varsa I’yı artır. En son açı adımıyla dış döngüye bak.'] },
      { example: { title: 'Örnek 1: Aşım yüzdesi', q: `Oran darbesinde hedef ${OVX.sp} °/s. Grafikte cevabın tepesi ${OVX.peak} °/s. Aşım yüzde kaç? ±%5 oturma bandı hangi aralıktır?`, steps: [`Aşım = (tepe − hedef) / hedef = (${OVX.peak} − ${OVX.sp}) / ${OVX.sp} = ${fmt(OV_PCT / 100, 3)}.`, `Yüzde olarak %${fmt(OV_PCT, 1)}.`, `Oturma bandı: ${OVX.sp} ± ${fmt(OVX.sp * 0.05, 1)} → ${fmt(OVX.sp * 0.95, 1)} ile ${fmt(OVX.sp * 1.05, 1)} °/s arası.`], result: `Aşım %${fmt(OV_PCT, 1)}: uygulamadaki “%12’den az” hedefini tutturmaz. D’yi artırmak ya da P’yi biraz azaltmak gerekir.`, verify: [OV_PCT, 16.1616, 1e-4] } },
      { example: { title: 'Örnek 2: PID’in bir adımı', q: `Hedef ${PIDX.sp} °/s, jiroskop ${PIDX.y} °/s okuyor; bir önceki okuma ${PIDX.yPrev} °/s idi. dt = ${fmt(PIDX.dt, 3)} s, Kp = ${fmt(PIDX.kp, 3)}, Ki = ${fmt(PIDX.ki, 2)}, Kd = ${sci(PIDX.kd, 0)}, I’nın eski değeri ${fmt(PIDX.iPrev, 3)}. Bu turda komut kaç olur? (FF = 0)`, steps: [`Hata = ${PIDX.sp} − ${PIDX.y} = ${PID_E} °/s.`, `P = ${fmt(PIDX.kp, 3)} × ${PID_E} = ${fmt(PID_P, 3)}.`, `I = ${fmt(PIDX.iPrev, 3)} + ${fmt(PIDX.ki, 2)} × ${PID_E} × ${fmt(PIDX.dt, 3)} = ${fmt(PID_I, 3)}.`, `Ölçümün değişim hızı = (${PIDX.y} − ${PIDX.yPrev}) / ${fmt(PIDX.dt, 3)} = ${bin(PID_DR)} °/s²; D = −${sci(PIDX.kd, 0)} × ${bin(PID_DR)} = ${fmt(PID_D, 3)}.`, `Komut = ${fmt(PID_P, 3)} + ${fmt(PID_I, 3)} − ${fmt(-PID_D, 3)} = ${fmt(PID_U, 3)}.`], result: `Komut ${fmt(PID_U, 3)} (gaz farkı olarak). P tek başına ${fmt(PID_P, 2)} isterdi; ölçüm hedefe hızla yaklaştığı için D bunun yarısını geri aldı. Sönüm tam olarak budur.`, verify: [PID_U, 0.061, 1e-6] } },
      { example: { title: 'Örnek 3: Mikser', q: `Toplam gaz ${fmt(MX.thr, 2)}. PID sağa yatış için ${fmt(MX.roll, 2)}, ileri yunuslama için ${fmt(MX.pitch, 2)} istiyor (yaw 0). Dört motorun komutu ne olur?`, given: ['Sağa yatış: sol motorlar +, sağ motorlar −', 'İleri: arka motorlar +, ön motorlar −'], steps: [`M1 (ön sağ) = ${fmt(MX.thr, 2)} − ${fmt(MX.roll, 2)} − ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[0], 2)}.`, `M2 (arka sağ) = ${fmt(MX.thr, 2)} − ${fmt(MX.roll, 2)} + ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[1], 2)}.`, `M3 (arka sol) = ${fmt(MX.thr, 2)} + ${fmt(MX.roll, 2)} + ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[2], 2)}.`, `M4 (ön sol) = ${fmt(MX.thr, 2)} + ${fmt(MX.roll, 2)} − ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[3], 2)}.`], result: `Komutlar ${MX_OUT.map((v) => fmt(v, 2)).join(' / ')}. Ortalamaları yine ${fmt(MX_OUT.reduce((a, b) => a + b, 0) / 4, 2)}: toplam itki yaklaşık aynı kalır, yalnızca dağılımı değişir.`, verify: [MX_OUT.reduce((a, b) => a + b, 0) / 4, MX.thr, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Aşımı görünce yalnızca P’yi kısmak: aşım azalır ama drone hantallaşır. Önce D ile sönüm ekle; P’yi ancak hızlı titreşim varsa azalt.' },
      { box: 'mistake', text: 'İki üç değeri aynı anda değiştirmek. Hangisinin neyi düzelttiğini bilemezsin. Her denemede tek değeri değiştir, manevrayı yeniden çalıştır, metrikleri karşılaştır.' },
      { h: 'Atölye ve gerçek drone' },
      { p: 'Atölyedeki PID sayıları Betaflight’ınkine benzer bir ölçektedir (atölyenin dengeli profili: P 45, I 80, D 30, FF 120) ve gövdenin ataletine göre fiziksel kazançlara çevrilir; bu yüzden aynı sayılar küçük ve büyük drone’da makul uçar. Jiroskop gürültüsü, gazla artan gövde titreşimi ve motor gecikmesi modellenir. Eğik pervane ya da gevşek bir kol gibi mekanik arızalar modellenmez; gerçekte kötü ayarın en sık nedeni bunlardır.' },
      { box: 'tip', text: 'Gerçek drone’da D terimi gürültüyü de büyütür: D-terimi **alçak geçiren filtre**den geçer ve ölçümden (setpoint’ten değil) alınır. Motorlar sıcaksa D fazladır.' },
      { box: 'warn', text: 'Gerçek drone’da PID denemelerini pervaneler takılıyken masada yapma. Kötü bir ayar motorları bir anda tam gaza çıkarabilir; denemeyi açık alanda, drone’dan uzakta ve düşük irtifada yap.' },
      { recap: ['Dış döngü açı hatasını dönüş hızı hedefine, iç döngü (oran PID) hız hatasını motor komutuna çevirir.', 'Mikser: eksen komutları motor çiftleri arasında gaz farkı olarak dağıtılır; komşu pervaneler zıt döner.', 'P hız, D sönüm, I kalıcı hata, FF çubuk tepkisi.', 'Adım cevabı: yükselme süresi, aşım ve oturma süresiyle okunur.', 'Her denemede tek değeri değiştir; önce iç döngü, sonra dış döngü.'] },
      { check: [{ q: 'Hedef 300 °/s, tepe 318 °/s. Aşım yüzde kaç?', a: '(318 − 300) / 300 = %6. İyi ayar sınırının (%10) altında.' }, { q: 'D terimi neden hatadan değil ölçümden hesaplanır?', a: 'Çubuk aniden oynayınca hata sıçrar ve türevi çok büyük bir tekme üretir. Ölçüm sıçramaz; sönüm etkisi aynı kalır.' }, { q: 'Drone’u sola döndürmek (yaw) için hangi pervaneler hızlanır?', a: 'Saat yönünde dönenler (M2, M4): gövdeye saat yönünün tersine tepki torku verirler.' }, { q: 'Cevap hızlı ama hedef çevresinde saniyede 10–15 kez titriyor. İlk şüpheli hangisi?', a: 'P çok yüksek (ya da D çok düşük). P’yi azalt ya da D ile sönüm ekle.' }, { q: 'Askıda drone rüzgâra karşı hep birkaç derece yatık kalıyor ama düzeltmiyor. Hangi terim eksik?', a: 'I: sürekli bir dış etkiyi yalnızca biriken integral terimi tam olarak karşılar.' }] },
    ],
  'l21-mod': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Mağazadan alınan kameralı drone’un çubuklarını bırakırsın, olduğu yerde durur. Aynı şeyi bir yarış drone’unda yaparsan drone o anki eğimiyle uçup gider. İkisi de aynı fizikle uçar; fark, uçuş kartının çubuğu **neyin isteği** olarak yorumladığındadır. Buna uçuş modu denir ve yanlış modda kalkmak, ilk uçuş kazalarının en yaygın nedenidir.' },
      { h: 'Modlar' },
      { table: { head: ['Mod', 'Çubuk ne ister', 'Sensör', 'Bırakınca'], rows: [['Akro (oran)', 'dönüş hızı', 'jiroskop', 'olduğu açıda kalır'], ['Açı', 'eğim açısı', 'jiro + ivmeölçer', 'düzleşir, sürüklenir'], ['İrtifa tut', 'açı + tırmanma hızı', '+ barometre', 'yükseklik sabit'], ['Konum tut (GPS)', 'hız', '+ GPS/pusula', 'yerinde durur']] } },
      { p: 'Tabloyu yukarıdan aşağı okurken her satırda bir **döngü daha** eklendiğini gör. Akroda yalnızca iç döngü (oran PID, 21.4) çalışır. Açı modu bunun üstüne açı döngüsünü koyar. İrtifa tut, gaz çubuğunu senden alıp bir yükseklik döngüsüne verir. Konum tut en üste bir de konum ve hız döngüsü ekler: GPS “şuradan kaydın” der, döngü drone’u geri yatırır. Her yeni döngü pilotun yükünü azaltır ama yeni bir sensöre güvenir; o sensör bozulursa mod da bozulur.' },
      { list: ['**Akro**: çubuk ortada = “dönme”. Drone o anki açısını korur; düzeltmek senin işindir.', '**Açı**: çubuk ortada = “düz dur”. Çubuğu sonuna kadar itmek en büyük eğimi verir (atölyenin dengeli profilinde 45°).', '**İrtifa tut**: gaz çubuğu ortadayken yükseklik sabittir; çubuk yukarı ya da aşağı itilince drone o yönde tırmanma hızı alır.', '**Konum tut**: sağ çubuk eğim değil **yer hızı** ister; bırakınca drone durur ve rüzgâra karşı kendini yatırarak yerinde kalır.'] },
      { h: 'Drone nasıl ilerler?' },
      { p: 'Pervaneler yalnızca gövdenin “yukarı”sına doğru iter. Drone’u öne yatırırsan itkinin bir kısmı yatay olur ve drone o yöne hızlanır. Dikey bileşenin hâlâ ağırlığı taşıması gerekir; bu koşuldan yatay ivme **a = g · tan θ** çıkar. Eğimde aynı yüksekliği korumak için toplam itki de **1 / cos θ** katına çıkmalıdır: bu yüzden açı modunda keskin dönüşte gaz vermezsen drone irtifa kaybeder, irtifa tut modunda ise kart gazı kendisi artırır.' },
      { fig: tiltFig, caption: 'Eğim açısına göre yatay ivme (yüksekliği koruyarak). 45°’de drone yerçekimi ivmesi kadar hızlanır.' },
      { box: 'note', title: 'Benzetme: bisiklet', text: 'Açı modu yardımcı tekerlekli bisiklete benzer: bırakınca dik durur. Akro iki tekerlekli bisiklettir: denge sende, ama istediğin kadar yatabilirsin. Benzetmenin bozulduğu yer: bisiklet durunca devrilir; drone akroda “devrilmez”, yalnızca en son verdiğin açıda kalıp o yöne hızlanmayı sürdürür.' },
      { h: 'Mode 2 kumanda' },
      { p: 'Sol çubuk: **gaz** (yukarı/aşağı) ve **yaw** (sola/sağa dönüş). Sağ çubuk: **pitch** (ileri/geri) ve **roll** (yana yatma). Atölyede klavye: **W/S** gaz, **A/D** yaw, **oklar** pitch/roll, **Boşluk** silahla, **T** otomatik kalkış, **L** iniş, **H** eve dönüş.' },
      { fig: sticksFig, caption: 'Mode 2 düzeni. Gaz çubuğu yaysızdır, bıraktığın yerde kalır; diğer üç eksen ortaya döner.' },
      { h: 'Güvenlik' },
      { p: 'Uçuş kartı ancak gaz sıfır ve drone düzken **silahlanır**. Kumanda sinyali kesilirse (**failsafe**) ya da pil kritikse otomatik iner; GPS varsa eve döner. Drone ters dönerse ya da çarparsa motorlar kapanır.' },
      { table: { head: ['Silahlanmayı engelleyen durum', 'Neden'], rows: [['Gaz çubuğu sıfırda değil (akro, açı)', 'motorlar bir anda yüksek devirle başlamasın'], ['Gövde 25°’den fazla eğik', 'devrilmiş ya da elde tutulan drone kalkmasın'], ['Pil hücre gerilimi çok düşük', 'havada pil bitmesin'], ['Konum modunda GPS yok', 'mod dayandığı sensör olmadan çalışamaz']] } },
      { example: { title: 'Örnek 1: Eğimden ivme', q: `Açı modunda sağ çubuğu iterek drone’u ${TL.ang}° öne yatırdın ve yüksekliği koruyorsun. Yatay ivme kaç m/s²? Duran drone ${TL.v} m/s hıza kaç saniyede ulaşır (hava direncini yok say)?`, steps: [`a = g · tan θ = 9,81 × tan ${TL.ang}° = 9,81 × ${fmt(Math.tan(rad(TL.ang)), 3)} = ${fmt(TL_A, 2)} m/s².`, `t = v / a = ${TL.v} / ${fmt(TL_A, 2)} = ${fmt(TL.v / TL_A, 1)} s.`], result: `İvme ${fmt(TL_A, 2)} m/s²; ${TL.v} m/s’ye yaklaşık ${fmt(TL.v / TL_A, 1)} saniyede çıkar. Küçük bir eğim bile drone’u birkaç saniyede koşu hızının çok üstüne taşır.`, verify: [TL_A, 3.5706, 1e-3] } },
      { example: { title: 'Örnek 2: Eğimde gereken itki', q: `Drone ${TH.ang}° yatık dönüyor ve yükseklik kaybetmemesi isteniyor. Toplam itki, düz askıdakinin kaç katı olmalı?`, steps: [`Dikey bileşen T · cos θ ağırlığa eşit olmalı: T = W / cos θ.`, `1 / cos ${TH.ang}° = 1 / ${fmt(Math.cos(rad(TH.ang)), 3)} = ${fmt(TH_K, 3)}.`], result: `İtki %${bin((TH_K - 1) * 100)} artmalı. Açı modunda bunu gaz çubuğuyla sen verirsin; irtifa tut ve konum tut modlarında yükseklik döngüsü kendisi ekler.`, verify: [TH_K, 1.1547, 1e-4] } },
      { example: { title: 'Örnek 3: Sinyal kesilince', q: `Atölyede uçuş kartı kumandadan ${fmt(FSX.t, 1)} s haber alamazsa failsafe’e geçer. Drone o sırada ${FSX.v} m/s ile uzaklaşıyorsa, failsafe başlayana kadar kaç metre yol alır? Ardından açı modunda ${FSX.wind} m/s rüzgârla ${FSX.tw} s sürüklenirse ne kadar daha kayar?`, steps: [`Failsafe’e kadar: ${FSX.v} × ${fmt(FSX.t, 1)} = ${fmt(FSX.v * FSX.t, 1)} m.`, `Rüzgârla sürüklenme: ${FSX.wind} × ${FSX.tw} = ${FSX.wind * FSX.tw} m.`], result: `Karar verilene kadar ${fmt(FSX.v * FSX.t, 1)} m, sürüklenmeyle ${FSX.wind * FSX.tw} m daha. GPS’li drone bu yüzden failsafe’te inmek yerine eve döner: GPS’siz drone bulunduğu yere iner ve rüzgâr onu taşır.`, verify: [FSX.v * FSX.t + FSX.wind * FSX.tw, 24, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Akro modunda kalkıp çubuğu bırakınca drone’un düzleşmesini beklemek. Akroda bırakmak “dönmeyi bırak” demektir, “düzleş” değil: eğimi ters çubukla sen geri alırsın.' },
      { box: 'mistake', text: 'Açı modunu konum tutma sanmak. Açı modu yalnızca gövdeyi düz tutar; rüzgâr düz duran drone’u da taşır. Yerinde durmak için GPS’li konum tut gerekir.' },
      { box: 'tip', text: 'Yeni başlayan için **Konum tut** en kolayı, **Akro** en zorudur ama freestyle ve yarış pilotları akroda uçar: drone tam olarak istediğin açıda kalır.' },
      { h: 'Atölye ve gerçek uçuş' },
      { p: 'Atölyede barometre ve GPS ölçümleri gürültülüdür, rüzgâr ve hamle ayarlanabilir, pil uçtukça boşalır. Modellenmeyenler: GPS’in bina ve ağaç yanında uydu kaybetmesi, pusulanın motor akımından ve metal yapılardan etkilenmesi, kumanda menzili. Gerçekte konum tut modu bu yüzden ara sıra “kendi kendine” kayar; pilot her an açı moduna geçip elle uçurabilmelidir.' },
      { box: 'warn', text: 'Gerçek drone’da silahlanmadan önce pervanelerin çevresinde kimse olmadığından emin ol, ilk kalkışı açık alanda ve kendinden en az birkaç metre uzakta yap. Dönen pervaneye el uzatılmaz: önce motorları kapat, sonra pili çıkar.' },
      { recap: ['Mod, çubuğun neyi istediğini belirler: akroda dönüş hızı, açıda eğim, konum tutta yer hızı.', 'Her üst mod bir döngü ve bir sensör ekler: ivmeölçer, barometre, GPS.', 'İlerlemek için drone yatar: a = g·tan θ; eğimde itki 1/cos θ katına çıkmalıdır.', 'Mode 2: sol çubuk gaz ve yaw, sağ çubuk pitch ve roll.', 'Silahlanma koşulları ve failsafe, hatayı kazaya dönüşmeden yakalar.'] },
      { check: [{ q: 'Konum tut modunda sağ çubuğu yarıya kadar ileri itip tutarsan ne olur?', a: 'Drone sabit bir hızla ileri gider (çubuk hız ister). Açı modunda aynı hareket sabit eğim, yani sürekli hızlanma demektir.' }, { q: 'Kapalı bir spor salonunda hangi mod çalışmaz, neden?', a: 'Konum tut: GPS sinyali olmadan konum döngüsünün ölçümü yoktur. Açı ve irtifa tut çalışır.' }, { q: '10° eğimde yatay ivme yaklaşık kaç m/s²?', a: '9,81 × tan 10° ≈ 1,7 m/s².' }, { q: 'Drone elindeyken ve 40° eğikken neden silahlanmaz?', a: 'Kart 25°’den fazla eğimde silahlanmayı reddeder: devrilmiş ya da elde tutulan drone’un motorları çalışmasın diye.' }, { q: 'İrtifa tut modu rüzgârlı havada yatay kaymayı önler mi?', a: 'Hayır. Yalnızca yüksekliği tutar; yatayda açı modu gibi davranır ve rüzgârla sürüklenir.' }] },
    ],
  'l21-gorev': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Tarla ilaçlayan, köprü fotoğraflayan ya da paket taşıyan drone’ların çoğunu kimse çubukla uçurmaz: rota önceden yazılır, drone onu kendi başına uçar. Pilotun işi çubuk oynatmaktan **doğru sırayı düşünmeye** kayar: nereye, hangi yükseklikten, hangi hızla, ne zaman bekleyerek.' },
      { h: 'Görev kartı' },
      { p: 'Görev sekmesindeki kod Arduino’ya benzer: `setup()` bir kez çalışır. Hareket komutları **engelleyicidir**: `git(x, y, h)` drone hedefe varınca (ya da zaman aşımında) döner. Konumlar metre: **X doğu, Y kuzey, h yükseklik**. Uçuş kartı arka planda konum tutma ve PID döngülerini çalıştırır.' },
      { p: 'İki katman olduğunu aklında tut. Altta **uçuş kartı** vardır: dengeyi, yüksekliği ve konumu tutar (21.4 ve 21.5). Üstte senin kodun çalışır ve ona yalnızca hedef verir. Bir benzetme: sen yol tarifi veren yolcusun, uçuş kartı direksiyondaki sürücü. Benzetmenin bozulduğu yer: bu sürücü engelleri görmez. “Şuraya git” dediğinde arada bina varsa dümdüz içine uçar; yolu düşünmek tamamen senin işindir.' },
      { table: { head: ['Komut', 'Ne yapar'], rows: [['kalkis(h)', 'silahlan, h metreye tırman'], ['git(x, y, h)', 'noktaya uç (hizAyarla ile hız)'], ['ileri(m), don(°)', 'burnun yönüne göre hareket'], ['bekle(ms)', 'yerinde bekle'], ['in()', 'bulunduğu yere in, motorları kapat'], ['yukBirak()', 'paketi bırak'], ['irtifa(), konumX(), konumY(), yon(), pil()', 'durum oku (yon(): burnun yönü, 0° = doğu, 90° = kuzey)']] } },
      { p: '`git()` şu üç koşul birlikte sağlanınca “vardım” der: hedefe yatayda yaklaşık 0,35 m’den yakın, yükseklik farkı 0,25 m’den az ve hız 0,6 m/s’nin altında. Yani drone hedefin üstünden hızla geçerse varmış sayılmaz; yavaşlayıp oturması beklenir. Yükseklik **kalkış noktasına göredir**: `git(10, 0, 4)` “kalkış pistinden 4 m yukarı” demektir, altındaki zeminin ya da çatının yüksekliği hesaba katılmaz.' },
      { code: `void setup() {
  hizAyarla(3);        // yatay hız: 3 m/s
  kalkis(4);           // önce engelin üstüne çık
  git(10, 0, 4);       // 10 m doğuya, aynı yükseklikte
  git(10, 0, 1.5);     // hedefin üstünde alçal
  bekle(1500);         // sallanma dursun
  in();                // in ve motorları kapat
}

void loop() {}` },
      { h: 'Rota planlama' },
      { p: 'Engellerin üstünden geç: önce **yüksel**, sonra yatay git, hedefin üstünde **alçal**. Halkadan geçmek için halkanın **önündeki** ve **arkasındaki** noktaları sırayla ver: drone düz bir çizgide geçer.' },
      { fig: sketch(`${ARROW_DEF}${sym.dot(40, 130)}${sym.text(40, 150, 'ev (0,0)')}${sym.arrow(40, 130, 40, 60, 'kalkis(3)')}${sym.arrow(40, 60, 200, 60, 'git(12,0,3)')}${sym.box(130, 60, 10, 30)}${sym.arrow(200, 60, 320, 60)}${sym.arrow(320, 60, 320, 125, 'in()')}`, 380, 165), caption: 'Yandan görünüş: yüksel, yatay git, hedefin üstünde alçal. Ortadaki dikdörtgen bir halkayı temsil eder.' },
      { fig: routeFig, caption: `Halka parkurunun örnek rotası üstten. Her halkanın bir önüne, bir arkasına nokta verilmiş; rotanın toplam uzunluğu ${fmt(HALKA_L, 1)} m.` },
      { p: 'Üstten görünüşte köşelere dikkat et: drone her `git()` noktasında yavaşlayıp oturduğu için köşe sayısı süreyi belirler. Çok nokta güvenli ama yavaş, az nokta hızlı ama halkayı çapraz geçme riski taşır.' },
      { box: 'tip', text: 'Hassas inişte hedefin üstünde **alçalıp bekle** (`bekle(1500)`): drone sallanmayı bitirsin, sonra `in()`. Rüzgârlı görevde konum tutma her şeyi düzeltmez; düşük hız (`hizAyarla(2)`) daha isabetlidir.' },
      { example: { title: 'Örnek 1: Rotanın en kısa süresi', q: `Halka parkurunun örnek rotası ${fmt(HALKA_L, 1)} m. Drone hiç yavaşlamadan 4 m/s ile uçabilseydi tur kaç saniye sürerdi?`, steps: [`Düz ayaklar: 4 + 8 + 8 + 8 + 8 + 4 = 40 m; üç çapraz ayak: 3 × √(4² + 4²) = 3 × ${fmt(Math.hypot(4, 4), 2)} = ${fmt(3 * Math.hypot(4, 4), 2)} m.`, `Toplam ${fmt(HALKA_L, 1)} m; süre = ${fmt(HALKA_L, 1)} / 4 = ${fmt(HALKA_L / 4, 1)} s.`], result: `En az ${fmt(HALKA_L / 4, 1)} s. Gerçek tur bunun birkaç katı sürer: kalkış ve iniş vardır, drone dokuz noktanın her birinde yavaşlayıp oturur.`, verify: [HALKA_L, 40 + 3 * Math.sqrt(32), 1e-9] } },
      { example: { title: 'Örnek 2: Fren mesafesi ve kısa ayaklar', q: `Uçuş kartı hedefe yaklaşırken yaklaşık ${fmt(NAV.a, 1)} m/s² ile yavaşlayacak biçimde hız planlar. \`hizAyarla(${NAV.v})\` dedin. Drone hedefe kaç metre kala yavaşlamaya başlar? ${NAV.leg} m’lik bir ayakta en çok hangi hıza çıkabilir?`, steps: [`Fren mesafesi d = v² / (2a) = ${NAV.v}² / (2 × ${fmt(NAV.a, 1)}) = ${fmt(NAV_D, 2)} m.`, `${NAV.leg} m’lik ayakta, sonda durabilmek için hız √(2·a·d) = √(2 × ${fmt(NAV.a, 1)} × ${NAV.leg}) = ${fmt(NAV_VMAX, 2)} m/s’yi geçemez.`], result: `${NAV.v} m/s için ${fmt(NAV_D, 1)} m fren gerekir; ${NAV.leg} m’lik ayakta drone ${fmt(NAV_VMAX, 1)} m/s’yi bile göremez. Kısa ayaklı rotalarda hızı artırmak süreyi kısaltmaz; nokta sayısını azaltmak kısaltır.`, verify: [NAV_D, 25 / 3, 1e-9] } },
      { example: { title: 'Örnek 3: ileri() nereye götürür?', q: `Drone (${FW.x}, ${FW.y}) noktasında, burnu ${FW.yon}° yönüne bakıyor (0 = doğu, 90 = kuzey). \`ileri(${FW.m})\` komutundan sonra hangi noktada olur?`, steps: [`Doğu bileşeni: ${FW.m} × cos ${FW.yon}° = ${fmt(FW.m * Math.cos(rad(FW.yon)), 2)} m; kuzey bileşeni: ${FW.m} × sin ${FW.yon}° = ${fmt(FW.m * Math.sin(rad(FW.yon)), 2)} m.`, `x = ${FW.x} + ${fmt(FW.m * Math.cos(rad(FW.yon)), 2)} = ${fmt(FW_X, 2)}; y = ${FW.y} + ${fmt(FW.m * Math.sin(rad(FW.yon)), 2)} = ${fmt(FW_Y, 2)}.`], result: `Yaklaşık (${fmt(FW_X, 1)}, ${fmt(FW_Y, 1)}). \`git()\` haritaya göre, \`ileri()\` burna göre çalışır; ikisini karıştırırken önce \`yon()\` ile burnun nereye baktığını yazdır.`, verify: [Math.hypot(FW_X - FW.x, FW_Y - FW.y), FW.m, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: '`kalkis()` çağırmadan `git()` yazmak: drone silahlı değildir, kod “önce kalkis() çağır” hatasıyla durur. Aynı şekilde `in()` komutundan sonra yeniden uçmak için yeniden `kalkis()` gerekir.' },
      { box: 'mistake', text: 'Yatay giderken aynı komutta alçalmak: `git(18, 12, 1)` drone’u hedefe **çapraz** indirir ve yoldaki binaya çarptırır. Yüksekliği ayrı bir komutla, hedefin üstünde değiştir.' },
      { h: 'Atölye ve gerçek otopilot' },
      { p: 'Görev kodunda `int` 32 bittir; Arduino Uno’daki 16 bit sınırı burada yoktur. Görev başlarken tasarımda GPS yoksa atölye kendisi ekler. GPS konumu yaklaşık bir metre oynar ve bu kayma modellenir; `konumX()` gerçek yeri değil **tahmini** verir. Modellenmeyenler: uydu kaybı, pusula bozulması ve telemetri kopması. Gerçek otopilotlarda bu yüzden her görev için irtifa sınırı, sanal çit ve “bağlantı koparsa eve dön” kuralı tanımlanır.' },
      { box: 'warn', text: 'Gerçek drone’da otonom görevi ilk kez çalıştırırken kumanda elinde ve elle moda geçmeye hazır ol. Pilin gidiş kadar dönüşe de yetmesi gerekir: görevi pilin en çok %70’iyle planla.' },
      { recap: ['Görev kodu hedef verir; dengeyi ve konumu uçuş kartı tutar.', 'Hareket komutları engelleyicidir: drone varıp yavaşlamadan sonraki satıra geçilmez.', 'Koordinatlar: X doğu, Y kuzey, h kalkış noktasına göre yükseklik.', 'Güvenli sıra: yüksel, yatay git, hedefin üstünde alçal, bekle, in.', 'Kısa ayaklarda süreyi hız değil nokta sayısı belirler: fren mesafesi v²/(2a).'] },
      { check: [{ q: '`git(0, 20, 5)` komutu drone’u hangi yöne götürür?', a: 'Kuzeye: X doğu, Y kuzeydir. Drone kalkış noktasının 20 m kuzeyine, 5 m yüksekliğe gider.' }, { q: 'Kodda `git(8, 0, 3);` satırından hemen sonra `Serial.println(konumX());` var. Yazılan değer neden tam 8 olmayabilir?', a: 'git() hedefe yaklaşık 0,35 m yaklaşınca döner ve konumX() GPS tahminidir; ikisi de küçük sapma içerir.' }, { q: '4 m yüksekliğindeki binanın arkasındaki piste inmek için en az kaç git() gerekir?', a: 'İki: biri binadan yüksekte hedefin üstüne, diğeri aynı noktada alçalmak için. Sonra in().' }, { q: 'Hızı 3 m/s’den 6 m/s’ye çıkarınca fren mesafesi nasıl değişir?', a: 'Dört katına çıkar (v² ile orantılı): 1,5 m/s² için 3 m’den 12 m’ye.' }, { q: 'bekle(1500) hassas inişte neyi düzeltir?', a: 'Drone hedefe varırken hâlâ biraz eğik ve hareketlidir; bekleme sırasında konum döngüsü sallanmayı söndürür, iniş merkeze daha yakın olur.' }] },
    ],
  'l21-engel': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Haritada görünmeyen engeller her yerdedir: yeni dikilmiş bir direk, bir vinç, bir ağaç dalı. Orman envanteri çıkaran ya da enkaz altında arama yapan drone’un elinde harita yoktur; yolunu **o anda ölçerek** bulur. Bu derste önceden yazılmış rota yerine sensöre bakıp karar veren bir döngü kuracaksın.' },
      { h: 'ToF: ışığın gidiş-dönüş süresi' },
      { p: 'Ön engel sensörü (VL53L1X benzeri) kızılötesi bir darbe gönderir ve yansımanın dönüş süresini ölçer: **d = c·t / 2**. Menzili birkaç metredir; ölçüm tek bir çizgi değil, **dar bir koni**dir. Atölyede `onMesafe()` burnun önündeki engele uzaklığı (m, en çok 4) verir; `mesafeYon(a)` burundan **a derece** sağa (+) ya da sola (−) bakar.' },
      { p: 'İkiye bölme, ışığın yolu iki kez (gidiş ve dönüş) katetmesinden gelir. ToF, “time of flight” yani uçuş süresi demektir. Yarasanın sesle yaptığını ışıkla yapar; benzetmenin bozulduğu yer hızdır: ses 1 m’yi yaklaşık 3 milisaniyede, ışık 3 nanosaniyede alır. Bu yüzden ToF sensörü çok hızlı ölçer ama çok hassas bir saat ister.' },
      { table: { head: ['Komut', 'Değer'], rows: [['onMesafe()', 'öndeki engele uzaklık (m); engel yoksa 4'], ['mesafeYon(35)', '35° sağdaki uzaklık'], ['mesafeYon(-35)', '35° soldaki uzaklık'], ['(sensör yoksa)', '−1']] } },
      { fig: tofFig, caption: 'Üstten görünüş: sensör yalnızca baktığı doğrultuyu ölçer. Önü kapalıysa çapraz iki bakış, geçidin hangi yanda olduğunu söyler.' },
      { h: 'Durma mesafesi' },
      { p: 'Engeli gördüğün an duramazsın: önce kod döngüsü ve sensör gecikmesi (**tepki süresi t_r**), sonra fren (**a** yavaşlama). Toplam: **d = v·t_r + v² / (2a)**. Drone yatırarak fren yapar; 25° eğimle a ≈ g·tan25° ≈ 4,6 m/s². Hız iki katına çıkınca fren mesafesi **dört katına** çıkar: sık ağaçlıkta yavaş uç.' },
      { formula: 'd = v · t_r + v² / (2a)', where: 'v: hız (m/s), t_r: tepki süresi (s), a: yavaşlama ivmesi (m/s²)' },
      { p: `İkinci terim nereden gelir? Sabit a ivmesiyle yavaşlayan cisim v/a saniyede durur ve bu sürede ortalama v/2 hızla gider: (v/2)·(v/a) = v²/(2a). 4,6 m/s² bir üst sınırdır. Atölyede \`git()\` hedefe yaklaşırken daha yumuşak, yaklaşık ${fmt(A_NAV, 1)} m/s² ile yavaşlar; hesapta bunu kullanmak güvenli tarafta kalır.` },
      { fig: stopFig, caption: 'Tepki süresi 0,2 s iken durma mesafesi. Eğri kesikli çizgiyi geçtiği hızdan sonra sensör engeli gördüğünde artık çok geçtir.' },
      { h: 'Karar döngüsü: ölç, karar ver, hareket et' },
      { steps: ['Burnu gideceğin yöne çevir: sensör yalnızca oraya bakar.', '`onMesafe()` eşikten (örnekte 3 m) büyükse kısa bir adım ilerle.', 'Küçükse dur: çapraz iki bakışla (`mesafeYon(±35)`) hangi yanın daha açık olduğuna karar ver.', 'O yöne bir adım yana kay ve yeniden ölç. Önün açılınca ilerlemeye dön.'] },
      { box: 'mistake', text: 'Sensör yalnızca burnun yönüne bakar. `git()` yalnızca uzun yolda burnu hedefe çevirir; yan yana kayarken burun eski yönde kalır. Ormanda önce `don(-90)` ile burnu kuzeye çevir, sonra kısa adımlarla ilerle.' },
      { p: 'Adımların kısa olması bilinçli bir seçimdir: `git()` engelleyici olduğu için drone yoldayken kod sensöre bakamaz. Adım ne kadar uzunsa drone o kadar “kör” uçar.' },
      { h: 'Keşif rotası: diziler ve döngü' },
      { p: 'Birden çok hedef noktasını iki diziye yaz (`float hx[] = {…}`, `float hy[] = {…}`) ve `for` döngüsüyle sırayla git → bekle → `fotografCek()`. Fotoğraf yalnızca hedefin **2 m** yakınında ve **4–10 m** yükseklikte sayılır: kamera yere bakar, çok alçakta görüş alanı dar, çok yüksekte çözünürlük düşük.' },
      { code: `float hx[4] = {12, 22, 6, -10};   // hedeflerin X'leri
float hy[4] = {-6, 8, 18, 8};     // aynı sırayla Y'leri

for (int i = 0; i < 4; i++) {     // i = 0, 1, 2, 3
  git(hx[i], hy[i], 8);           // i. hedefin üstüne
  bekle(600);                     // sallanma dursun
  fotografCek();
}` },
      { box: 'tip', text: 'Görev sekmesinde 2B haritada drone’un izine bak: ormanda sıra önünde yana kaydığı “merdiven” deseni, sensörle karar verdiği yerlerdir.' },
      { example: { title: 'Örnek 1: Işığın uçuş süresi', q: `Sensörün menzili ${TOF.d} m. Bu uzaklıktaki bir engelden dönen darbenin gidiş-dönüş süresi kaç nanosaniyedir? (c = 3·10⁸ m/s)`, steps: [`d = c·t/2 → t = 2d / c = 2 × ${TOF.d} / (3·10⁸).`, `t = ${sci(TOF_T, 2)} s = ${fmt(TOF_T * 1e9, 1)} ns.`], result: `Yaklaşık ${fmt(TOF_T * 1e9, 1)} ns. 1 cm’lik fark yalnızca ${fmt((0.02 / C0) * 1e12, 0)} pikosaniyedir: sensör bu yüzden tek darbe yerine binlerce darbenin ortalamasını alır.`, verify: [TOF_T * 1e9, 26.667, 1e-3] } },
      { example: { title: 'Örnek 2: Örnek kodun durma mesafesi', q: `Orman kodu \`hizAyarla(${fmt(SD.v, 1).replace(',', '.')})\` ile uçuyor. Tepki süresi ${fmt(SD.tr, 1)} s, yavaşlama ${fmt(A_NAV, 1)} m/s² olsun. Drone engeli gördükten sonra kaç metrede durur?`, steps: [`Tepki yolu: v·t_r = ${fmt(SD.v, 1)} × ${fmt(SD.tr, 1)} = ${fmt(SD.v * SD.tr, 2)} m.`, `Fren yolu: v²/(2a) = ${fmt(SD.v ** 2, 2)} / ${fmt(2 * A_NAV, 1)} = ${fmt(SD.v ** 2 / (2 * A_NAV), 2)} m.`, `Toplam: ${fmt(SD.v * SD.tr, 2)} + ${fmt(SD.v ** 2 / (2 * A_NAV), 2)} = ${fmt(SD_D, 2)} m.`], result: `${fmt(SD_D, 1)} m. Koddaki 3 m’lik eşik bunun iki katından fazladır: pay boldur.`, verify: [SD_D, 1.2, 1e-9] } },
      { example: { title: 'Örnek 3: En yüksek güvenli hız', q: `Engelin önünde en az 0,5 m pay kalsın istiyorsun; eşik 3 m olduğuna göre durma mesafesi en çok ${fmt(VM.d, 1)} m olabilir. t_r = ${fmt(VM.tr, 1)} s ve a = ${fmt(A_NAV, 1)} m/s² için en yüksek hız kaç m/s?`, steps: [`v·t_r + v²/(2a) = d denklemini v için çöz: v = a·(−t_r + √(t_r² + 2d/a)).`, `Kök içi: ${fmt(VM.tr ** 2, 2)} + 2 × ${fmt(VM.d, 1)} / ${fmt(A_NAV, 1)} = ${fmt(VM.tr ** 2 + (2 * VM.d) / A_NAV, 3)}; karekökü ${fmt(Math.sqrt(VM.tr ** 2 + (2 * VM.d) / A_NAV), 3)}.`, `v = ${fmt(A_NAV, 1)} × (${fmt(Math.sqrt(VM.tr ** 2 + (2 * VM.d) / A_NAV), 3)} − ${fmt(VM.tr, 1)}) = ${fmt(VM_V, 2)} m/s.`], result: `Yaklaşık ${fmt(VM_V, 1)} m/s. Bundan hızlı uçmak istersen ya eşiği büyütmelisin (ama menzil 4 m) ya da daha sık ölçmelisin.`, verify: [stopDist(VM_V, VM.tr, A_NAV), VM.d, 1e-9] } },
      { h: 'Atölye ve gerçek sensör' },
      { p: 'Atölyede ön sensör, yaklaşık 0,3 m yarıçaplı bir şeridi tarayan tek bir ışındır ve 4 m’de kesilir. Ağaçların tacı gövdesinden geniştir; sensör, uçtuğun yükseklikteki genişliği görür. Modellenmeyenler: güneş ışığının kızılötesi sensörü körleştirmesi, siyah ya da parlak yüzeylerin zayıf yansıtması, ince tellerin ve dalların hiç görülmemesi. Gerçek drone’lar bu yüzden birkaç sensörü (ToF, stereo kamera, radar) birlikte kullanır.' },
      { box: 'warn', text: 'Gerçek hayatta engel sensörü bir **yardımcıdır**, garanti değildir. Elektrik tellerini, ince dalları ve camı çoğu sensör görmez; ağaçların arasında dönen pervane hem drone’a hem çevreye zarar verir. İnsanların yakınında sensöre güvenerek uçma.' },
      { recap: ['ToF: d = c·t/2; menzil birkaç metre, ölçüm yalnızca sensörün baktığı yöndedir.', 'Durma mesafesi = v·t_r + v²/(2a): hız iki kat, fren yolu dört kat.', 'Karar döngüsü: ölç, kapalıysa yana kay, açıksa kısa adımla ilerle.', 'git() engelleyicidir: uzun adım atarken kod sensörü okuyamaz.', 'Çok hedefli rotada koordinatları diziye yaz, for döngüsüyle gez.'] },
      { check: [{ q: 'Sensör 10 ns’lik gidiş-dönüş süresi ölçtü. Engel kaç metrede?', a: 'd = 3·10⁸ × 10·10⁻⁹ / 2 = 1,5 m.' }, { q: 'Drone doğuya bakarken kuzeye doğru yana kayıyor. onMesafe() neyi ölçer?', a: 'Doğudaki engeli. Sensör burna bağlıdır, hareket yönüne değil; kuzeyi görmek için burnu çevirmek ya da mesafeYon(-90) kullanmak gerekir.' }, { q: 'Tepki süresi 0,2 s’den 0,5 s’ye çıkarsa 3 m/s hızda durma mesafesi ne kadar uzar?', a: 'Yalnızca tepki yolu değişir: 3 × 0,3 = 0,9 m uzar.' }, { q: 'Keşif koduna beşinci bir hedef eklemek için nereleri değiştirirsin?', a: 'İki diziye birer eleman eklenir, dizi boyu ve for döngüsünün sınırı 5 yapılır. git/bekle/fotoğraf satırlarına dokunulmaz.' }, { q: 'mesafeYon(35) 4, mesafeYon(-35) 1,2 döndürdü. Hangi yana kaymalısın?', a: 'Sağa: sağ çapraz menzil sonuna kadar açık, sol çaprazda 1,2 m’de engel var.' }] },
    ],
  'l21-platform': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Gemiye dönen keşif drone’u, hareket hâlindeki teslimat aracının tavanına konan kargo drone’u, şarj istasyonuna inen bahçe drone’u: hepsinde hedef ya hareket eder ya da GPS’in gösterebileceğinden çok daha küçüktür. Metre hatalı bir ölçümle bir metrelik güverteye inilmez. Çözüm, yaklaşırken ölçüm kaynağını değiştirmektir.' },
      { h: 'İki aşamalı yaklaşma' },
      { p: 'Uzaktayken araç konumu GPS’ten gelir (`hedefX/Y`): metre düzeyinde doğrudur, yaklaşmaya yeter. Güvertenin 1,6 × 1,0 m olduğunu düşün: iniş için **santimetre** gerekir. Aşağı bakan kamera iniş işaretini görünce (`isaretGor()`) **göreli** konumu verir (`isaretX/Y`): drone’un kendi GPS hatası bu farkta **sadeleşir**, çünkü hedef = kendi tahminim + göreli fark.' },
      { p: '**Mutlak** ölçüm “haritada neredeyim” der, **göreli** ölçüm “hedef benden ne kadar uzakta” der. İkinci soru birincisinden çok daha kolay yanıtlanır. Bir benzetme: gözün kapalı bir odada kapıyı adım sayarak bulmaya çalışmak GPS’le inmeye benzer; gözünü açıp kapı koluna uzanmak kamerayla inmeye. Benzetmenin bozulduğu yer: kamera işareti yalnızca yakından ve aşağı bakarken görür. Uzaktan yaklaşmak için yine haritaya (GPS’e) ihtiyacın vardır.' },
      { table: { head: ['Ölçüm', 'Kaynak', 'Doğruluk', 'Ne zaman'], rows: [['hedefX/Y', 'araçtaki GPS vericisi', '~1 m', 'uzaktan yaklaşma'], ['isaretX/Y', 'kamera + işaret', '~2 cm', 'işaret görüş alanındayken'], ['mesafe()', 'alttaki lidar', '~1 cm', 'alttaki yüzeye (güverteye!) uzaklık']] } },
      { h: 'Öngörü ve alçalma' },
      { p: 'Araç 1,2 m/s gider; hedefi o an olduğu yere verirsen drone hep geride kalır. Aracın hızını iki ölçüm arasındaki farktan kestir ve **biraz ilerisini** (≈ 0,6 s) hedefle. Yalnızca işaret ortadayken (**d < 0,4 m**) alçal, kaçırırsan yüksel: bu, gerçek hassas iniş sistemlerinin de kullandığı “**koni**” kuralıdır. Gerçek sistemlerde izin verilen yatay hata yükseklikle orantılı büyür (koninin ağzı yukarıdadır); örnek kod bunu sadeleştirip her yükseklikte aynı 0,4 m sınırını kullanır, 1 m’den fazla kaçırınca da yükselir.' },
      { formula: 'hedef = ölçülen konum + hız × öngörü süresi', where: 'hız = (yeni konum − eski konum) / geçen süre; örnek kodda öngörü süresi 0,6 s' },
      { fig: coneFig, caption: 'Koni kuralı: yükseldikçe izin verilen yatay hata büyür. İşaret koninin içindeyse alçal, dışına çıktıysa yükselip yeniden ortala.' },
      { p: 'Koni neden işe yarar? Yüksekteyken kamera geniş bir alanı görür ve işareti kaybetmek zordur; alçaldıkça görüş alanı daralır. Ortalamadan alçalırsan işaret kadrajdan çıkar ve drone kör kalır. Örnek kod burada `git()` yerine `yonel()` kullanır: `yonel()` hedefi verir ama beklemez, böylece döngü saniyede on kez yeni hedef gönderebilir.' },
      { h: 'Ne zaman bırakmalı?' },
      { p: 'Güvertenin üstünde motorları kapatınca drone serbest düşer: çarpma hızı **v = √(2·g·h)**. 20 cm’den 2 m/s (iniş takımı dayanır), 1 m’den 4,4 m/s (kırılır). Uçuş kartı ayrıca, alçalma komutuna rağmen dikey hız sıfırsa (yüksek bir yüzeye değdi) kendiliğinden iner.' },
      { p: 'Formül enerji korunumundan gelir: h yüksekliğindeki m kütlesinin potansiyel enerjisi m·g·h, yere varınca kinetik enerjiye (½·m·v²) dönüşür. Kütle iki tarafta sadeleşir; ağır drone da hafif drone da aynı hızla çarpar, ama ağır olanın enerjisi daha büyüktür.' },
      { fig: dropFig, caption: 'Motorlar kapatılınca çarpma hızı. Eğri başta diktir: ilk 20 cm bile 2 m/s kazandırır.' },
      { box: 'mistake', text: 'Lidarlı tasarımda `irtifa()` güvertenin üstüne gelince **birden düşer**: lidar alttaki yüzeyi (güverteyi) ölçer. Bırakma kararını “irtifa < 0,9 m” gibi yerden bir eşikle verirsen lidarlı drone güvertenin 0,9 m üstünde motor kapatır ve çarpar. Örnek kod `mesafe() >= 0` ile lidar olup olmadığına bakar.' },
      { example: { title: 'Örnek 1: Hangi yükseklikten bırakılabilir?', q: `Drone güvertenin ${fmt(FX.h, 1)} m üstünde motorlarını kapatırsa kaç m/s ile çarpar? Atölyede ${fmt(CRASH_V, 1)} m/s’den sert dikey çarpma kaza sayılıyor; bu sınıra hangi yükseklikte ulaşılır?`, steps: [`v = √(2·g·h) = √(2 × 9,81 × ${fmt(FX.h, 1)}) = √${fmt(2 * G0 * FX.h, 2)} = ${fmt(fallV(FX.h), 2)} m/s.`, `Sınır yüksekliği: h = v² / (2g) = ${fmt(CRASH_V, 1)}² / (2 × 9,81) = ${fmt(CRASH_V ** 2, 2)} / 19,62 = ${fmt(H_MAX, 2)} m.`], result: `${fmt(FX.h, 1)} m’den ${fmt(fallV(FX.h), 1)} m/s: sınıra yakın. ${fmt(H_MAX, 2)} m’nin üstünden bırakmak kazadır. Örnek kodun 20 cm’de beklemesi bu yüzdendir.`, verify: [fallV(H_MAX), CRASH_V, 1e-9] } },
      { example: { title: 'Örnek 2: Öngörü olmazsa', q: `Araç ${fmt(DECK.v, 1)} m/s ile gidiyor. Drone’un komuta tepkisi yaklaşık ${fmt(LEAD.t, 1)} s gecikiyorsa, öngörüsüz izlemede işaretin ne kadar gerisinde kalır? Güverte ${fmt(DECK.L, 1)} m uzunluğunda; bu hata güverteye sığar mı?`, steps: [`Gecikmenin yol karşılığı: v·t = ${fmt(DECK.v, 1)} × ${fmt(LEAD.t, 1)} = ${fmt(DECK.v * LEAD.t, 2)} m.`, `Güvertenin yarı uzunluğu: ${fmt(DECK.L, 1)} / 2 = ${fmt(DECK.L / 2, 1)} m.`], result: `Drone ${fmt(DECK.v * LEAD.t, 2)} m geride kalır: güvertenin kenarına ${fmt((DECK.L / 2 - DECK.v * LEAD.t) * 100, 0)} cm kalmış demektir, işaret ise kadrajın ucundadır. ${fmt(LEAD.t, 1)} s’lik öngörü bu hatayı sıfıra yaklaştırır.`, verify: [DECK.v * LEAD.t, 0.72, 1e-9] } },
      { example: { title: 'Örnek 3: İki ölçümden hız', q: `hedefX/Y ardışık iki döngüde (${fmt(VE.x1, 2)}; ${fmt(VE.y1, 3)}) ve (${fmt(VE.x2, 2)}; ${fmt(VE.y2, 3)}) okundu, arada ${fmt(VE.dt, 1)} s var. Aracın hız bileşenleri ve büyüklüğü nedir? 0,6 s sonra nerede olur?`, steps: [`vx = (${fmt(VE.x2, 2)} − ${fmt(VE.x1, 2)}) / ${fmt(VE.dt, 1)} = ${fmt(VE_VX, 2)} m/s; vy = (${fmt(VE.y2, 3)} − ${fmt(VE.y1, 3)}) / ${fmt(VE.dt, 1)} = ${fmt(VE_VY, 2)} m/s.`, `Büyüklük: √(${fmt(VE_VX, 2)}² + ${fmt(VE_VY, 2)}²) = ${fmt(Math.hypot(VE_VX, VE_VY), 2)} m/s.`, `0,6 s sonrası: x = ${fmt(VE.x2, 2)} + ${fmt(VE_VX, 2)} × 0,6 = ${fmt(VE.x2 + VE_VX * 0.6, 2)}; y = ${fmt(VE.y2, 3)} + ${fmt(VE_VY, 2)} × 0,6 = ${fmt(VE.y2 + VE_VY * 0.6, 2)}.`], result: `Araç ${fmt(Math.hypot(VE_VX, VE_VY), 2)} m/s ile kuzeydoğuya gidiyor; hedef olarak (${fmt(VE.x2 + VE_VX * 0.6, 2)}; ${fmt(VE.y2 + VE_VY * 0.6, 2)}) verilir. Konum farkı çok küçük olduğu için ölçümdeki ufak bir gürültü hızı epey oynatır.`, verify: [Math.hypot(VE_VX, VE_VY), 1.2093, 1e-3] } },
      { h: 'Atölye ve gerçek sistem' },
      { p: 'Atölyede `hedefX/Y` aracın konumunu gürültüsüz verir; metre düzeyindeki hata drone’un kendi GPS tahminindedir. Kamera ölçümüne birkaç santimetrelik gürültü eklenir ve işaret ancak drone güverteye yeterince yakın ve üstündeyken görünür. Modellenmeyenler: kameranın güneşte ya da karanlıkta işareti kaçırması, aracın sarsılması ve güvertenin eğilmesi, iki GPS arasındaki zaman gecikmesi. Gerçek sistemler bunun için kızılötesi işaretçi ya da santimetre doğruluklu RTK GPS kullanır.' },
      { box: 'warn', text: '`motorKapat()` havada çağrılırsa drone taş gibi düşer. Gerçek drone’da motor kapatma anahtarını yalnızca acil durumda ya da drone yere değdikten sonra kullan; hareketli bir aracın üstündeki denemelerde çevrede kimse bulunmamalı.' },
      { recap: ['Uzakta mutlak ölçüm (GPS), yakında göreli ölçüm (kamera): ortak hata sadeleşir.', 'Hareketli hedefte hızı iki ölçümden kestir, öngörü süresi kadar ilerisini hedefle.', 'Koni kuralı: işaret ortadayken alçal, kaçırınca yüksel.', 'Bırakma hızı v = √(2·g·h); kütleden bağımsızdır.', 'Lidar yerden değil alttaki yüzeyden yüksekliği verir: eşikleri buna göre kur.'] },
      { check: [{ q: 'Drone’un GPS tahmini 1 m doğuya kaymışsa isaretX() değeri bundan etkilenir mi?', a: 'Hayır. Kamera işaretin drone’a göre yerini ölçer; GPS hatası bu ölçüme girmez.' }, { q: '0,3 m’den bırakılan drone kaç m/s ile çarpar?', a: '√(2 × 9,81 × 0,3) ≈ 2,4 m/s.' }, { q: 'Örnek kod neden git() yerine yonel() kullanıyor?', a: 'git() varana kadar bekler; hedef sürekli hareket ettiği için varış hiç gerçekleşmez ve döngü yeni ölçüm alamaz. yonel() beklemez.' }, { q: 'Araç aniden durursa öngörülü izleme ne yapar?', a: 'Bir iki döngü boyunca aracın önünü hedefler ve biraz ileri taşar; hız kestirimi sıfıra inince hedef yeniden aracın üstüne gelir.' }, { q: 'Lidarsız (barometreli) drone güvertenin 20 cm üstündeyken irtifa() yaklaşık kaç okur?', a: 'Güverte 0,68 m yüksekte olduğundan yaklaşık 0,88 m. Örnek koddaki taban değişkeni bu farkı taşır.' }] },
    ],
  'l21-aski': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Yangın söndürme helikopterinin altındaki su kovası, şantiyede vinçle taşınan beton kalıbı, dağa malzeme indiren kargo drone’u: hepsi ipin ucunda yük taşır. Yük ipte olunca drone’un inmesine gerek kalmaz, pervaneler insandan uzak durur. Bedeli, ipin ucundaki yükün kendi kafasına göre sallanmasıdır.' },
      { h: 'İp gergin: drone + sarkaç' },
      { p: 'Yük drone’a **ip** ile bağlı: ip yalnızca **çeker**, itemez. Kalkışta ip gevşektir; drone 3 m’yi geçince gerilir ve paketi yerden kaldırır. Havada paket, asılma noktası hareket eden bir **sarkaçtır**: küçük açılarda periyodu **T = 2π·√(L/g)**, kütleden bağımsızdır. 3 m ipte T ≈ 3,5 s.' },
      { formula: 'T = 2π · √(L / g)', where: 'T: bir gidiş-dönüşün süresi (s), L: ip boyu (m), g = 9,81 m/s²' },
      { p: '**Periyot**, yükün bir uçtan gidip aynı uca dönmesi için geçen süredir. Kütle neden yok? Ağır yükü geri çeken kuvvet daha büyüktür, ama hızlandırılması gereken kütle de aynı oranda büyüktür; ikisi sadeleşir. Geriye yalnızca ip boyu kalır: uzun ip yavaş, kısa ip hızlı sallanır. Salıncak iyi bir benzetmedir; bozulduğu yer, salıncağın bağlandığı dalın sabit olmasıdır. Drone’da “dal” hareket eder ve yük onu geri çeker: yük kalkış ağırlığının dörtte biri olduğundan her salınımda drone da sarsılır.' },
      { fig: periodFig, caption: 'Periyot ip boyunun kareköküyle artar: ipi dört kat uzatmak periyodu yalnızca iki katına çıkarır.' },
      { p: 'Drone **a** ivmesiyle hızlanınca, ipin dengede durduğu açı **tan θ = a/g** olur: 2 m/s² için ~11,5°. Hızlanma bitince yük bu açıdan geri salınır; hava sürüklemesi dışında onu durduran bir şey yoktur. Yükün kütlesi drone’un %25’i olduğundan salınım drone’u da çeker.' },
      { fig: slingFig, caption: 'Drone sağa hızlanırken yük geride kalır. İpteki kuvvetin dikey bileşeni ağırlığı taşır, yatay bileşeni yükü hızlandırır: oranları a/g’dir.' },
      { table: { head: ['Büyüklük', 'Formül', '3 m ip'], rows: [['periyot', 'T = 2π√(L/g)', '3,5 s'], ['denge açısı', 'tan θ = a/g', 'a = 2 m/s² → 11,5°'], ['düşme çarpması', 'v = √(2gh)', '1 m → 4,4 m/s']] } },
      { h: 'Yumuşak teslimat' },
      { p: 'Paketi havadan bırakmak hem hedefi ıskalatır (salınım) hem de paketi kırar. Doğru sıra: **yavaş uç** (küçük ivme, küçük salınım), hedefte **salınımın dinmesini bekle** (`salinim()` birkaç derecenin altında kalsın), **adım adım alçal**, paket yere değince (`yukYerde()`) ip gevşer: o an ipi çöz.' },
      { code: `void sakinlesmeyiBekle() {   // açı 5°'nin altında 0,5 s kalana dek
  int sakin = 0;
  while (sakin < 5) {
    if (salinim() < 5) sakin++;   // art arda sakin ölçüm sayısı
    else sakin = 0;               // bir kez aştıysa baştan say
    bekle(100);
  }
}` },
      { p: 'Bu fonksiyon tek bir ölçüme güvenmez. Sarkaç her salınımda iki kez düşeyden geçer; o anda açı sıfırdır ama yük en hızlı hâlindedir. “Art arda beş ölçüm” koşulu, bu anlık sıfırları gerçek sakinlikten ayırır.' },
      { box: 'mistake', text: 'Salınımı bekleme süresini sabit (ör. `bekle(3000)`) yazmak: rüzgârda ya da farklı bir tasarımda salınım daha uzun sürer. Sensöre bak: “5°’nin altında 0,5 s kaldıysa” devam et.' },
      { box: 'tip', text: 'Gerçek kargo dronları da aynı sorunla uğraşır: vinçlerdeki “salınım önleyici” (anti-sway) kontrol, asılma noktasını yükün hızına göre hafifçe ileri-geri oynatarak salınımı söndürür. `salinimX/Y()` ile bunu deneyebilirsin.' },
      { example: { title: 'Örnek 1: Kısa ipin periyodu', q: `İp ${PX.L} m’ye kısaltılırsa salınım periyodu kaç saniye olur? 3 m’lik ipe göre nasıl değişir?`, steps: [`T = 2π·√(L/g) = 2π × √(${PX.L} / 9,81) = 2π × ${fmt(Math.sqrt(PX.L / G0), 3)} = ${fmt(pendT(PX.L), 2)} s.`, `Oran: √(${PX.L} / 3) = ${fmt(Math.sqrt(PX.L / 3), 2)}.`], result: `${fmt(pendT(PX.L), 2)} s; 3 m’lik ipin periyodunun yaklaşık yüzde ${bin(Math.sqrt(PX.L / 3) * 100)} kadarı. Kısa ip daha hızlı sallanır ve daha çabuk söner, ama paket pervanelere yaklaşır.`, verify: [pendT(PX.L), 2.837, 1e-3] } },
      { example: { title: 'Örnek 2: Yumuşak hızlanmada yük ne kadar geride kalır?', q: `Drone ${AX.a} m/s² ile hızlanıyor, ip ${AX.L} m. İp düşeyle kaç derece yapar ve yük drone’un yatayda kaç santimetre gerisinde kalır?`, steps: [`tan θ = a/g = ${AX.a} / 9,81 = ${fmt(AX.a / G0, 3)} → θ = ${fmt(deg(AX_TH), 1)}°.`, `Yatay sapma = L·sin θ = ${AX.L} × ${fmt(Math.sin(AX_TH), 3)} = ${fmt(AX.L * Math.sin(AX_TH), 2)} m.`], result: `Yaklaşık ${fmt(deg(AX_TH), 1)}° ve ${bin(AX.L * Math.sin(AX_TH) * 100)} cm. İvmeyi yarıya indirmek açıyı da yaklaşık yarıya indirir: yavaş uçmanın nedeni budur.`, verify: [deg(AX_TH), 5.82, 1e-2] } },
      { example: { title: 'Örnek 3: Sallanan yükün hızı', q: `${SW.L} m ipteki yük ${SW.ang}° genlikle sallanıyor. En alt noktadan geçerken hızı kaç m/s’dir?`, given: ['Uçtaki yükseklik farkı: h = L·(1 − cos θ)', 'Enerji korunumu: v = √(2·g·h)'], steps: [`h = ${SW.L} × (1 − cos ${SW.ang}°) = ${SW.L} × ${fmt(1 - Math.cos(rad(SW.ang)), 4)} = ${fmt(SW.L * (1 - Math.cos(rad(SW.ang))), 3)} m.`, `v = √(2 × 9,81 × ${fmt(SW.L * (1 - Math.cos(rad(SW.ang))), 3)}) = ${fmt(SW_V, 2)} m/s.`], result: `${fmt(SW_V, 2)} m/s: yük yalnızca 10 cm kadar yükselip alçalır ama yatayda yürüme hızıyla gidip gelir. Bu hâlde yere konan paket sürüklenir ve hedeften kayar.`, verify: [SW_V, 1.416, 1e-2] } },
      { h: 'Atölye ve gerçek yük' },
      { p: 'Atölyede ip esnek ama sert bir bağ olarak, yük de hava sürüklemesi olan bir nokta kütle olarak modellenir; ip gevşeyince `salinim()` 0 döner. Modellenmeyenler: yükün kendi ekseninde dönmesi, ipin dolanması, pervane hava akımının yükü itmesi ve ipin bir engele takılması. Gerçekte en tehlikeli durum sonuncusudur: takılan ip drone’u yere çeker, bu yüzden gerçek sistemlerde ipi uzaktan ya da aşırı yükte ayıran bir kanca bulunur.' },
      { box: 'warn', text: 'Askılı yükle uçarken ipin altında ve salınım alanında kimse durmamalı. Yük, drone’un göründüğü yerden metrelerce uzağa savrulabilir; ipi dönen pervanelerin yakınında elle tutmaya çalışma.' },
      { recap: ['İpteki yük sarkaçtır: T = 2π·√(L/g); kütle periyodu değiştirmez.', 'İvmelenen drone’da ip tan θ = a/g açısıyla geride kalır: küçük ivme, küçük salınım.', 'İp yalnızca çeker; yük yere değince gevşer.', 'Sakinliği süreyle değil sensörle bekle: art arda birkaç küçük açı ölçümü.', 'Teslimat sırası: yavaş uç, bekle, adım adım alçal, yük yerdeyken ipi çöz.'] },
      { check: [{ q: 'Paketin kütlesi iki katına çıkarsa salınım periyodu nasıl değişir?', a: 'Değişmez: T yalnızca ip boyuna ve g’ye bağlıdır. Ama drone’u çeken kuvvet büyür.' }, { q: 'İp 3 m’den 12 m’ye uzatılırsa periyot kaç katına çıkar?', a: 'İki katına (√4): yaklaşık 3,5 s’den 7 s’ye.' }, { q: 'salinim() bir an 0 okudu. Hemen alçalmaya başlamak neden hatalı olabilir?', a: 'Yük düşeyden geçerken açı sıfırdır ama hız en büyüktür. Art arda birkaç küçük ölçüm görmeden sakin sayılmaz.' }, { q: 'Drone 3 m/s² ile fren yaparsa ip hangi yöne ve yaklaşık kaç derece açılır?', a: 'Yük öne doğru gider; tan θ = 3/9,81 → θ ≈ 17°.' }, { q: 'yukYerde() 1 olduktan sonra neden yarım saniye beklenip ip çözülüyor?', a: 'Paketin yerde durulması ve ipin tamamen gevşemesi için; gergin ya da sallanan ipte çözülen paket sürüklenir.' }] },
    ],
  'l21-yasak': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonundaki harita uygulaması, depoda raf arasında dolaşan robot, oyunlarda duvarın etrafından dolanan karakter ve robot süpürge aynı soruyu çözer: engellerin arasından A’dan B’ye en kısa yol hangisi? Drone için engel her zaman duvar değildir; havaalanı çevresi, hastane ya da kalabalık bir meydan gibi **uçulması yasak** bölgeler de engeldir ve üstünden geçmek çözüm sayılmaz.' },
      { h: 'Yasak bölge = kapalı hücre' },
      { p: 'Hastane, trafo merkezi ve okul gibi yerlerin üstü uçuşa yasaktır (gerçekte: havaalanı çevresi, askerî alan, kalabalık). Drone yükselerek kurtulamaz: **etrafından dolaşmak** gerekir. Bunu planlamanın en basit yolu haritayı **ızgaraya** bölmektir: her 2 m × 2 m hücre ya **açık** ya **kapalı**dır. `yasakMi(x, y, pay)` hücrenin merkezi, bölgenin **pay** kadar genişletilmiş hâlinin içindeyse 1 döndürür.' },
      { p: 'Izgaranın yaptığı iş, sonsuz sayıda olası rotayı sayılabilir bir bulmacaya çevirmektir: artık soru “hangi hücreden hangi komşuya geçeyim” olur. Kod her hücreye tek bir **numara** verir: numara = satır × 23 + sütun. Böylece iki boyutlu harita, tek boyutlu dizilerde (`onceki[529]`) saklanabilir. Sütun için `i % 23`, satır için `i / 23` (tam sayı bölmesi) kullanılır.' },
      { fig: zoneFig, caption: `Görev haritası. Kırmızı: yasak bölgeler. Kesikli: BFS’nin bulduğu ${Z_YOL.length} hücrelik basamaklı yol. Yeşil: görüş hattıyla kısaltılmış rota.` },
      { h: 'Genişlik öncelikli arama (BFS)' },
      { p: 'BFS başlangıç hücresinden başlar ve bir **kuyruk** kullanır: önce 1 adım uzaktaki komşuları, sonra 2 adım uzaktakileri… sırayla ziyaret eder. Her hücreyi ilk kez gördüğünde **nereden geldiğini** `onceki[hücre]` içine yazar. Hücreler mesafe sırasıyla çıktığı için hedefe ilk ulaşıldığında bulunan yol **en az adımlı** yoldur. Sonra hedeften başlayıp `onceki[]` zincirini izleyerek yolu geriye doğru çıkarırsın.' },
      { p: '**Kuyruk**, ilk girenin ilk çıktığı bir sıradır (market kasası gibi). Suya atılan taşın halkalarını düşün: dalga her yöne aynı hızla yayılır ve bir noktaya ilk ulaşan halka oraya en kısa yoldan gelmiştir. Benzetmenin bozulduğu yer: su dalgası çapraz da yayılır, bu ızgarada ise yalnızca dört komşuya (doğu, batı, kuzey, güney) adım atılır. Bu yüzden BFS’nin “en kısa”sı en az **adım**lı yoldur, en az metreli değil.' },
      { code: `${MINI_TXT}

S: başlangıç   #: kapalı hücre   sayı: başlangıca adım uzaklığı` },
      { p: `Yukarıdaki küçük ızgarada dalga duvara çarpınca sağdan dolanır: sol üst köşe kuş uçuşu 3 adım uzakta ama oraya ${MINI_FAR} adımda varılır. Her hücredeki sayı, komşularının en küçüğünden bir fazladır; yolu geri izlemek “sayısı bir küçük olan komşuya git” demektir. Kodda sayıları saklamaya gerek yoktur, \`onceki[]\` aynı işi görür.` },
      { table: { head: ['Adım', 'Ne yapar'], rows: [['onceki[] = −1', 'hiçbir hücre ziyaret edilmedi'], ['kuyruğa başlangıcı koy', 'onceki[bas] = bas'], ['kuyruktan al, 4 komşuya bak', 'açık ve ziyaret edilmemişse onceki[] yaz, kuyruğa ekle'], ['hedef çıkınca dur', 'onceki[] zincirini hedeften geri izle']] } },
      { h: 'Merdivenden düz çizgiye' },
      { p: 'Dört komşulu ızgara yolu basamaklıdır: 26 hücrelik yol 50 m tutar ve drone her köşede yavaşlar. **Görüş hattı** ile kısalt: bulunduğun noktadan, yolda hedefe en yakın ve arada yasak bölge olmayan hücreye **doğrudan** git. Doğru parçasını 0,5 m adımla örnekleyip her noktayı `yasakMi` ile denemek yeterlidir. Örnek kodda yol üç ara noktaya iner: (2, 14) → (26, 18) → (26, 24), toplam ~44,5 m.' },
      { box: 'tip', text: 'Daha büyük haritalarda **A\\*** algoritması BFS’nin akıllı hâlidir: kuyruğu “gidilen yol + hedefe kuş uçuşu” toplamına göre sıralar ve hedefe doğru olan hücreleri önce açar. Robot süpürgeler ve oyunlardaki karakterler yollarını böyle bulur.' },
      { box: 'mistake', text: 'Payı sıfır almak: plan bölgenin tam kenarından geçer, GPS’in ±1 m hatası ve köşelerdeki taşma drone’u bölgeye sokar. Pay en az GPS hatası + taşma kadar olmalı (örnekte 1,5 m); ama çok büyük pay dar geçitleri kapatır ve yol uzar.' },
      { box: 'mistake', text: 'Kuyruk dizisini küçük tutmak ya da `onceki[]` dizisini −1 ile doldurmayı unutmak. İlkinde program dizinin dışına yazar; ikincisinde her hücre “zaten görülmüş” sayılır ve arama hiç ilerlemez.' },
      { example: { title: 'Örnek 1: Noktadan hücre numarasına', q: `Izgara X0 = Y0 = ${bin(ZN.X0)} m’den başlıyor, hücre aralığı ${ZN.H} m, her satırda ${ZN.N} hücre var. Kalkış noktası (0, 0) ve hedef (${ZN.hedef[0]}, ${ZN.hedef[1]}) hangi hücre numaralarına düşer?`, steps: [`(0, 0): sütun = (0 − (${bin(ZN.X0)})) / ${ZN.H} = ${(0 - ZN.X0) / ZN.H}, satır = ${(0 - ZN.Y0) / ZN.H}; numara = ${(0 - ZN.Y0) / ZN.H} × ${ZN.N} + ${(0 - ZN.X0) / ZN.H} = ${Z_BAS}.`, `(${ZN.hedef[0]}, ${ZN.hedef[1]}): sütun = (${ZN.hedef[0]} + 10) / 2 = ${(ZN.hedef[0] - ZN.X0) / ZN.H}, satır = (${ZN.hedef[1]} + 10) / 2 = ${(ZN.hedef[1] - ZN.Y0) / ZN.H}; numara = ${(ZN.hedef[1] - ZN.Y0) / ZN.H} × ${ZN.N} + ${(ZN.hedef[0] - ZN.X0) / ZN.H} = ${Z_SON}.`, `Geri dönüş: ${Z_SON} % ${ZN.N} = ${Z_SON % ZN.N} → x = ${bin(ZN.X0)} + ${Z_SON % ZN.N} × ${ZN.H} = ${zHx(Z_SON)}.`], result: `Kalkış ${Z_BAS}, hedef ${Z_SON} numaralı hücre. Koddaki \`hucre()\`, \`hx()\` ve \`hy()\` fonksiyonları tam olarak bu dönüşümleri yapar.`, verify: [zHx(Z_SON), ZN.hedef[0], 1e-9] } },
      { example: { title: 'Örnek 2: Pay bir noktayı yasak yapar mı?', q: `Hastane X: 5…12 m, Y: −6…12 m aralığını kaplıyor. (${ZP.x}; ${fmt(ZP.y, 1)}) noktası pay 0 iken ve pay ${fmt(ZN.PAY, 1)} m iken yasak mı?`, steps: ['Pay 0: X = 13, bölgenin doğu kenarı 12’nin dışında → açık.', `Pay ${fmt(ZN.PAY, 1)}: bölge X: ${fmt(5 - ZN.PAY, 1)}…${fmt(12 + ZN.PAY, 1)}, Y: ${fmt(-6 - ZN.PAY, 1)}…${fmt(12 + ZN.PAY, 1)} olur.`, `${ZP.x} < ${fmt(12 + ZN.PAY, 1)} ve ${fmt(ZP.y, 1)} < ${fmt(12 + ZN.PAY, 1)} → genişletilmiş bölgenin içinde.`], result: `Paysız açık, ${fmt(ZN.PAY, 1)} m payla yasak. Pay, bölgeleri her yönde şişirerek planı kenardan uzak tutar.`, verify: [Number(yasakMi(ZP.x, ZP.y, ZN.PAY)) - Number(yasakMi(ZP.x, ZP.y, 0)), 1, 1e-9] } },
      { example: { title: 'Örnek 3: Kısaltma ne kazandırır?', q: `Kısaltılmış rota ${Z_ARA.map((p) => `(${p[0]}, ${p[1]})`).join(' → ')}. Toplam uzunluğu kaç metre? ${Z_GRID_L} m’lik basamaklı yola göre yüzde kaç kısa?`, steps: Z_ARA.slice(1).map((p, i) => `${i + 1}. parça: √(${p[0] - Z_ARA[i][0]}² + ${p[1] - Z_ARA[i][1]}²) = ${fmt(Math.hypot(p[0] - Z_ARA[i][0], p[1] - Z_ARA[i][1]), 2)} m.`).concat([`Toplam ${fmt(Z_ARA_L, 1)} m; kazanç (${Z_GRID_L} − ${fmt(Z_ARA_L, 1)}) / ${Z_GRID_L} = %${bin((1 - Z_ARA_L / Z_GRID_L) * 100)}.`]), result: `${fmt(Z_ARA_L, 1)} m, yani %${bin((1 - Z_ARA_L / Z_GRID_L) * 100)} daha kısa. Asıl kazanç sürededir: ${Z_YOL.length - 1} küçük adım yerine ${Z_ARA.length - 1} uzun ayak uçulur ve drone çok daha az yavaşlar.`, verify: [Z_ARA_L, 44.473, 1e-3] } },
      { h: 'Atölye ve gerçek planlama' },
      { p: 'Görev kodunda `int` 32 bittir ve 529 elemanlı diziler sorun olmaz; aynı kod 2 kB belleği olan bir Arduino Uno’ya sığmaz. Atölyede bölgeler dikdörtgendir ve yerinde durur, GPS kayması modellenir. Modellenmeyenler: daire ya da çokgen biçimli gerçek hava sahası sınırları, geçici yasaklar ve başka hava araçları. Gerçek drone yazılımları yasak bölgeleri güncel bir veritabanından alır ve planı uçuş sırasında da yeniden denetler.' },
      { box: 'warn', text: 'Gerçek hayatta yasak bölgeye girmek yalnızca puan kaybı değildir: havaalanı ve kalabalık alanların çevresinde izinsiz uçuş can güvenliğini tehlikeye atar ve cezası vardır. Uçmadan önce bulunduğun yerin kurallarını ve uçuşa kapalı bölgelerini kontrol et.' },
      { recap: ['Haritayı ızgaraya böl: her hücre açık ya da kapalı; numara = satır × genişlik + sütun.', 'BFS kuyrukla dalga gibi yayılır; hedefe ilk varış en az adımlı yoldur.', 'onceki[] hem “görüldü mü” hem “nereden gelindi” bilgisini taşır; yol hedeften geri izlenir.', 'Görüş hattı, basamaklı yolu birkaç düz ayağa indirir.', 'Güvenlik payı GPS hatasını karşılar; fazlası geçitleri kapatır.'] },
      { check: [{ q: '23 sütunlu ızgarada 100 numaralı hücrenin sütunu ve satırı nedir?', a: 'Sütun 100 % 23 = 8, satır 100 / 23 = 4 (tam sayı bölmesi).' }, { q: 'BFS’de kuyruk yerine “son giren ilk çıkar” (yığın) kullanılırsa ne değişir?', a: 'Arama derinlemesine gider; bir yol yine bulunur ama en az adımlı olması garanti değildir.' }, { q: 'Hücre aralığı 2 m yerine 1 m yapılırsa dizi boyu ve yol nasıl değişir?', a: 'Hücre sayısı yaklaşık dört katına çıkar (45 × 45 = 2025). Yol dar geçitleri daha iyi kullanır ama arama daha uzun sürer.' }, { q: 'Görüş hattı kontrolünde örnekleme adımı 0,5 m yerine 5 m olsaydı ne risk doğardı?', a: 'İki örnek arasında kalan dar bir bölge fark edilmez; “açık” sanılan doğru parçası yasak bölgeyi keser.' }, { q: 'Başlangıç hücresinin kendisi yasak bölgedeyse kod ne yapar?', a: 'BFS başlangıcın kapalı olup olmadığına bakmaz, komşulara yayılır; açık komşu varsa yol bulunur. Gerçek planlayıcı bunu ayrıca denetlemelidir.' }] },
    ],
  'l21-hat': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Kilometrelerce uzanan boru hatları, enerji nakil hatları, demiryolları ve sulama kanalları düzenli olarak gözle denetlenir. Bunu yürüyerek yapmak günler, drone ile yapmak dakikalar sürer. Hattın tam koordinatları çoğu zaman elde yoktur ya da eskidir; drone hattı **kamerasıyla görüp** izlemek zorundadır. Çizgi izleyen robotun (Seviye 20) havadaki hâli budur.' },
      { h: 'Kamera ne görür?' },
      { p: 'Aşağı bakan kameranın görüş açısı sabittir; yerde gördüğü dairenin yarıçapı **yükseklikle orantılı** büyür (örnekte ~0,45·h). 8 m’de ~3,6 m yarıçap: hat bu dairenin dışına çıkarsa **kaybolur**. Yüksek uçmak hattı tutmayı kolaylaştırır ama ayrıntı azalır; ağaçların (7 m) üstünde kalmak da gerekir.' },
      { formula: 'r = h · tan(α / 2) ≈ 0,45 · h', where: 'r: yerde görülen dairenin yarıçapı, h: yükseklik, α: kameranın görüş açısı (burada yaklaşık 48°)' },
      { fig: pipeFig, caption: `Görevdeki boru hattı üstten: ${fmt(PIPE_L, 1)} m uzunluğunda, altı düz parçadan oluşan kıvrımlı bir çizgi.` },
      { h: 'Hedef = düzeltme + ileri bakış' },
      { p: 'Kamera iki şey söyler: hatta en yakın noktaya vektör **(hatX, hatY)** ve hattın o noktadaki **yönü**. Hedefi şöyle kur: **hedef = konum + KP·(hatX, hatY) + L·(cos a, sin a)**. İlk terim drone’u hattın üstüne çeker (P denetimi), ikincisi hat boyunca **L metre ileriye** taşır. Yalnız ilk terimle drone hattın üstünde durur; yalnız ikincisiyle hattan uzaklaşır. Kara araçlarındaki “saf takip” (pure pursuit) da aynı fikirdir.' },
      { fig: pursuitFig, caption: 'Hedef noktanın kuruluşu: önce hatta doğru KP katı kadar düzeltme, sonra hat yönünde L kadar ileri. Drone kesikli ok boyunca çapraz yaklaşır.' },
      { p: '**P denetimi**, düzeltmeyi hatayla orantılı yapmak demektir: sapma iki katına çıkarsa düzeltme de iki katına çıkar. **Vektör**, hem büyüklüğü hem yönü olan bir oktur; (hatX, hatY) “hat şu kadar doğuda, şu kadar kuzeyde” der. Yön açısını vektöre çevirmek için kosinüs doğu, sinüs kuzey bileşenini verir. Bisiklet sürerken tekerleğin önüne değil birkaç metre ileriye bakmak gibidir; benzetmenin bozulduğu yer, drone’un gözünün ileriye değil **aşağıya** bakmasıdır. “İleri” burada görülen bir şey değil, hattın yönünden hesaplanan bir tahmindir. Hat keskin kıvrılıyorsa tahmin yanılır ve drone virajın içinden keser.' },
      { code: `while (!hatSonu()) {
  if (!hatGor()) { Serial.println("Hat kayboldu!"); break; }
  float a = hatYon() * PI / 180;                      // derece → radyan
  float hx = konumX() + KP * hatX() + ILERI * cos(a); // doğu bileşeni
  float hy = konumY() + KP * hatY() + ILERI * sin(a); // kuzey bileşeni
  yonel(hx, hy, H);                                   // hedefi ver, bekleme
  bekle(100);                                         // saniyede 10 tur
}` },
      { table: { head: ['Ayar', 'Etki'], rows: [['L büyük', 'yumuşak ama virajın içinden keser'], ['L küçük', 'virajda hatta yakın ama yavaş ve titrek'], ['hız yüksek', 'virajlarda dışa açılır, sapma artar'], ['KP büyük', 'hızlı düzeltir; çok büyükse hat üstünde salınır']] } },
      { box: 'tip', text: 'Sapmayı **karesel ortalama** (RMS) ile ölç: √(Σd²/n). Büyük sapmalar karesiyle cezalandırılır; birkaç kötü viraj ortalamayı belirgin büyütür. Görev puanı da böyle hesaplanır.' },
      { box: 'mistake', text: 'Yönü hedef olarak vermek: `yonel(konumX() + cos(a), …)` gibi çok yakın bir hedef drone’u durdurup kaldırır, GPS gürültüsü sapmayı büyütür. İleri bakışı en az 2–3 m yap ve döngüyü ~10 Hz (bekle(100)) çalıştır.' },
      { box: 'mistake', text: '`hatYon()` derece verir, `cos()` ve `sin()` radyan ister. Çevirmeyi (× PI / 180) unutursan 90° yerine 90 radyan hesaplanır ve hedef rastgele bir yöne düşer.' },
      { example: { title: 'Örnek 1: Hangi yükseklikte ne kadar görürüm?', q: `Kamera yerde ${fmt(CAM_K, 2)}·h yarıçaplı daire görüyor. ${CM.h} m’de yarıçap kaç metre? Hattan ${CM.sap} m yana sapsan bile görmeye devam etmek için en az hangi yükseklikte uçmalısın?`, steps: [`r = ${fmt(CAM_K, 2)} × ${CM.h} = ${fmt(CAM_K * CM.h, 1)} m.`, `Ters çevir: h = r / ${fmt(CAM_K, 2)} = ${CM.sap} / ${fmt(CAM_K, 2)} = ${fmt(CM.sap / CAM_K, 1)} m.`], result: `${CM.h} m’de ${fmt(CAM_K * CM.h, 1)} m; ${CM.sap} m’lik sapmayı kaldırmak için en az ${fmt(CM.sap / CAM_K, 1)} m. Yükseldikçe hat kaybolmaz ama borudaki çatlağı görmek zorlaşır.`, verify: [CM.sap / CAM_K, 8.889, 1e-3] } },
      { example: { title: 'Örnek 2: Hedef noktayı kur', q: `Hat doğuya gidiyor (yön 0°) ve Y = 0 doğrusu üzerinde. Drone (${PP.x}, ${PP.y}) noktasında, yani hattın ${PP.y} m kuzeyinde. KP = ${fmt(PP.kp, 1)}, ileri bakış ${PP.L} m. Hedef nokta neresi?`, given: [`hatX = 0, hatY = ${bin(0 - PP.y)} (hat ${PP.y} m güneyde)`, 'cos 0° = 1, sin 0° = 0'], steps: [`Doğu: ${PP.x} + ${fmt(PP.kp, 1)} × 0 + ${PP.L} × 1 = ${PP_T[0]}.`, `Kuzey: ${PP.y} + ${fmt(PP.kp, 1)} × (${bin(0 - PP.y)}) + ${PP.L} × 0 = ${bin(PP_T[1])}.`], result: `Hedef (${PP_T[0]}, ${bin(PP_T[1])}): hattın ${Math.abs(PP_T[1])} m **öbür yanında**. KP 1’den büyük olduğu için düzeltme sapmadan fazladır. Sorun olmaz: drone oraya varmadan 0,1 s sonra yeni hedef hesaplanır ve sapma küçüldükçe hedef hatta yaklaşır.`, verify: [PP_T[1], -1, 1e-9] } },
      { example: { title: 'Örnek 3: Ortalama mı, RMS mi?', q: `Dört ölçümde hatta uzaklık ${RM.map((v) => fmt(v, 1)).join('; ')} m çıktı. Aritmetik ortalama ve RMS kaçtır?`, steps: [`Ortalama: (${RM.map((v) => fmt(v, 1)).join(' + ')}) / 4 = ${fmt(RM_MEAN, 2)} m.`, `Kareler: ${RM.map((v) => fmt(v * v, 2)).join(' + ')} = ${fmt(RM.reduce((a, b) => a + b * b, 0), 2)}.`, `RMS = √(${fmt(RM.reduce((a, b) => a + b * b, 0), 2)} / 4) = √${fmt(RM.reduce((a, b) => a + b * b, 0) / 4, 3)} = ${fmt(RM_RMS, 2)} m.`], result: `Ortalama ${fmt(RM_MEAN, 2)} m, RMS ${fmt(RM_RMS, 2)} m. Tek kötü ölçüm (1,5 m) RMS’i ortalamanın belirgin biçimde üstüne taşıdı: RMS, “genelde iyiydi” savunmasını kabul etmez.`, verify: [RM_RMS, 0.7969, 1e-3] } },
      { h: 'Atölye ve gerçek denetim' },
      { p: 'Atölyede kamera hattı doğrudan “görür”: en yakın noktayı ve yönü hazır verir, ölçüme 15 cm kadar gürültü eklenir ve hat 2–16 m yükseklik aralığında algılanır. Gerçekte bu bilgiyi görüntüden çıkarmak işin en zor kısmıdır: gölge, çalı, benzer renkli yol ya da hattın toprağa gömülü kısmı kamerayı yanıltır. Görüntü işleme, gece görüşü ve hattın kısmen örtülmesi modellenmez.' },
      { box: 'warn', text: 'Gerçek enerji nakil hatlarının yakınında uçmak tehlikelidir: teller sensörlerce zor görülür, yüksek gerilim pusulayı ve elektroniği bozabilir. Hat denetimi belirli bir yatay ve dikey güvenlik mesafesiyle, izinli olarak yapılır.' },
      { recap: ['Kameranın yerde gördüğü yarıçap yükseklikle orantılıdır: r ≈ 0,45·h.', 'Hedef = konum + KP·sapma vektörü + L·hat yönü: düzeltme ve ilerleme tek hedefte birleşir.', 'L ve hız virajdaki davranışı belirler: büyük L keser, yüksek hız dışa açar.', 'Açıyı trigonometri fonksiyonlarına vermeden önce radyana çevir.', 'Sapmayı RMS ile ölç: büyük hatalar karesiyle ağırlık kazanır.'] },
      { check: [{ q: 'Drone 10 m’de uçuyor. Hat en çok kaç metre yanda olursa hâlâ görülür?', a: '0,45 × 10 = 4,5 m.' }, { q: 'Hat kuzeye gidiyor (90°), ileri bakış 4 m. L·(cos a, sin a) vektörü nedir?', a: '(4·cos 90°, 4·sin 90°) = (0, 4): 4 m kuzey.' }, { q: 'KP = 0 yaparsan drone ne yapar?', a: 'Hattın yönünde ilerler ama yana sapmayı hiç düzeltmez; ilk virajda hattan uzaklaşır ve bir süre sonra hattı kaybeder.' }, { q: 'Sapmalar 1; 1; 1; 1 m ise ortalama ve RMS kaçtır? Ne zaman eşit olurlar?', a: 'İkisi de 1 m. Bütün değerler aynıysa eşittirler; değerler dağıldıkça RMS ortalamanın üstüne çıkar.' }, { q: 'Döngüde bekle(100) yerine bekle(1000) yazarsan ne olur?', a: 'Hedef saniyede bir güncellenir; drone 2 m/s ile iki güncelleme arasında 2 m yol alır, virajları geç fark eder ve sapma büyür.' }] },
    ],
  'l21-kule': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Baz istasyonu kulesi, rüzgâr türbini, köprü ayağı, tarihî bir minare: bunları denetlemek için eskiden iple tırmanan bir teknisyen gerekirdi. Bugün drone yapının çevresinde döner ve her yandan fotoğraf çeker. İşin püf noktası iki sorudadır: çevredeki noktaları nasıl hesaplarım ve kamerayı her noktada yapıya nasıl çeviririm?' },
      { h: 'Merkez çevresinde noktalar' },
      { p: 'Kule (TX, TY)’de ise ondan **R** uzaklıkta, **a** açısındaki nokta **x = TX + R·cos a**, **y = TY + R·sin a** olur (a = 0 doğu, 90° kuzey). Dört yan için a = 0°, 90°, 180°, 270°: `for (k = 0; k < 4; k++) a = k·π/2`. Daha çok fotoğraf istersen 8 ya da 12 eşit açı kullan.' },
      { p: 'Bir noktayı “şu kadar doğu, şu kadar kuzey” diye vermeye **kartezyen**, “şu kadar uzakta, şu yönde” diye vermeye **kutupsal** koordinat denir. Kutupsal anlatım çember üzerindeki noktalar için doğaldır: R sabit kalır, yalnızca açı değişir. Saat kadranı iyi bir benzetmedir: akrebin ucu hep aynı uzaklıktadır, yalnızca yönü değişir. Benzetmenin bozulduğu yer: saatte açı tepeden başlar ve saat yönünde artar; burada açı **doğudan** başlar ve **saat yönünün tersine** artar. `cos()` ve `sin()` açıyı radyan ister: 90° = π/2.' },
      { fig: towerFig, caption: 'Üstten görünüş. Dört fotoğraf noktası çemberin üstündedir; drone aralarında çemberi değil düz kirişleri uçar ve kirişin ortasında kuleye en yakın konuma gelir.' },
      { h: 'Konum ayrı, yön ayrı' },
      { p: 'Çok rotorlu drone her yöne kayabilir: gittiği yön ile **burnunun baktığı yön** aynı olmak zorunda değil. `git()` burnu gidiş yönüne çevirir; kule için fotoğraf çekmeden önce burnu kuleye döndürmek gerekir: **bak(TX, TY)**. İçeride yapılan, hedef açıyı **atan2(TY − y, TX − x)** ile bulup yaw denetleyicisine vermektir.' },
      { p: '**atan2(dy, dx)**, “dx kadar doğu, dy kadar kuzey” giden okun yön açısını verir. Sıradan arktanjant yalnızca dy/dx oranını bilir; (1, 1) ile (−1, −1) aynı oranı verdiği için kuzeydoğuyu güneybatıdan ayıramaz. atan2 iki sayının işaretine ayrı ayrı bakar ve −180° ile +180° arasında doğru çeyreği döndürür. Negatif sonucu pusula gibi 0–360 aralığına çevirmek için 360 eklersin.' },
      { table: { head: ['Yan', 'a', 'Nokta (R = 7)', 'Burun yönü'], rows: [['Doğu', '0°', '(17, 15)', '180° (batı)'], ['Kuzey', '90°', '(10, 22)', '270° (güney)'], ['Batı', '180°', '(3, 15)', '0° (doğu)'], ['Güney', '270°', '(10, 8)', '90° (kuzey)']] } },
      { p: 'Tablodaki örüntüyü gör: burun yönü her zaman **a + 180°**’dir. Çemberin üstünde durup merkeze bakan biri, bulunduğu açının tam tersine bakar.' },
      { p: 'Bir yandan ötekine düz uçarken yol kuleye **R·cos 45° ≈ 0,71·R** kadar yaklaşır. Neden cos 45°? Dört nokta çemberi 90°’lik dilimlere böler; kirişin ortası, iki noktanın tam ortasındaki açıda, merkezden R·cos(90°/2) uzaktadır. R = 7 m’de bu ~5 m: 3 m genişliğindeki (merkezden kenarına 1,5 m) kule için güvenli. R’yi çok küçültürsen köşeden geçerken kuleye çarparsın.' },
      { code: `for (int s = 0; s < 2; s++) {          // dış döngü: iki yükseklik
  for (int k = 0; k < 4; k++) {        // iç döngü: dört yan
    float a = k * PI / 2;              // 0, 90, 180, 270 derece (radyan)
    git(TX + R * cos(a), TY + R * sin(a), seviye[s]);
    bak(TX, TY);                       // kamerayı kuleye çevir
    bekle(500);                        // dönüşten sonra sallanma dursun
    fotografCek();
  }
}` },
      { p: 'İç içe döngü 2 × 4 = 8 fotoğraf üretir. Sıra önemlidir: önce bir yükseklikte bütün yanlar, sonra öteki yükseklik. Tersini yaparsan drone her yanda bir aşağı bir yukarı gider ve tırmanmaya çok daha fazla pil harcar.' },
      { table: { head: ['Fotoğrafın geçerli sayılması için', 'Sınır'], rows: [['Kuleye uzaklık', '5–9 m'], ['Yan açısından sapma', 'en çok ±25°'], ['Kulenin kadrajdaki yeri (burun yönü hatası)', 'en çok ±20°'], ['Yükseklik (6 m ve 14 m seviyeleri)', '±1,5 m']] } },
      { box: 'tip', text: 'Fotoğraftan önce kısa bir **bekle(500)** koy: dönüşten sonra drone birkaç derece salınır; fotoğrafın geçerli olması için kule kadrajın ±20° içinde olmalı.' },
      { box: 'mistake', text: '`git()` ile noktaya varıp hemen `fotografCek()` demek: burun gidiş yönüne baktığı için kamera kuleyi değil yanındaki boşluğu çeker. Görev sonucu “0/8 geçerli fotoğraf” der.' },
      { box: 'mistake', text: 'atan2’ye parametreleri ters vermek: sıra **atan2(dy, dx)**’tir, önce kuzey farkı sonra doğu farkı. Ters yazarsan açı 45° doğrusuna göre yansır ve drone kuleye değil bambaşka bir yöne bakar.' },
      { example: { title: 'Örnek 1: Çapraz noktalar', q: `Kule (${TW.X}, ${TW.Y})’te, R = ${TW.R} m. Sekiz noktalı bir turda kullanılacak a = ${PL.a1}° ve a = ${PL.a2}° noktalarının koordinatları nedir?`, steps: [`a = ${PL.a1}°: cos = sin = ${fmt(Math.cos(rad(PL.a1)), 3)}; x = ${TW.X} + ${TW.R} × ${fmt(Math.cos(rad(PL.a1)), 3)} = ${fmt(PL1[0], 2)}, y = ${TW.Y} + ${fmt(TW.R * Math.sin(rad(PL.a1)), 2)} = ${fmt(PL1[1], 2)}.`, `a = ${PL.a2}°: cos = sin = ${fmt(Math.cos(rad(PL.a2)), 3)}; x = ${TW.X} − ${fmt(-TW.R * Math.cos(rad(PL.a2)), 2)} = ${fmt(PL2[0], 2)}, y = ${TW.Y} − ${fmt(-TW.R * Math.sin(rad(PL.a2)), 2)} = ${fmt(PL2[1], 2)}.`], result: `(${fmt(PL1[0], 2)}; ${fmt(PL1[1], 2)}) ve (${fmt(PL2[0], 2)}; ${fmt(PL2[1], 2)}). İki nokta kulenin tam karşılıklı yanlarındadır: aralarındaki uzaklık 2R = ${2 * TW.R} m.`, verify: [Math.hypot(PL1[0] - PL2[0], PL1[1] - PL2[1]), 2 * TW.R, 1e-9] } },
      { example: { title: 'Örnek 2: Kuleye bakış açısı', q: `Drone (${fmt(PL1[0], 2)}; ${fmt(PL1[1], 2)}) noktasında. Kuleye bakması için burun açısı kaç derece olmalı?`, steps: [`dx = ${TW.X} − ${fmt(PL1[0], 2)} = ${fmt(TW.X - PL1[0], 2)}; dy = ${TW.Y} − ${fmt(PL1[1], 2)} = ${fmt(TW.Y - PL1[1], 2)}.`, `atan2(${fmt(TW.Y - PL1[1], 2)}; ${fmt(TW.X - PL1[0], 2)}) = ${fmt(deg(Math.atan2(TW.Y - PL1[1], TW.X - PL1[0])), 0)}°: ikisi de negatif, yani güneybatı çeyreği.`, `0–360 aralığına çevir: ${fmt(deg(Math.atan2(TW.Y - PL1[1], TW.X - PL1[0])), 0)} + 360 = ${fmt(PL1_YON, 0)}°.`], result: `${fmt(PL1_YON, 0)}°, yani a + 180° = ${PL.a1} + 180. Sıradan arktanjant burada 45° derdi ve drone kuleye sırtını dönerdi.`, verify: [PL1_YON, PL.a1 + 180, 1e-9] } },
      { example: { title: 'Örnek 3: Kaç nokta güvenli?', q: `Drone komşu noktalar arasında düz uçuyor. R = ${TW.R} m iken nokta sayısı 3, 4 ve 8 olursa yol kuleye en çok ne kadar yaklaşır? Fotoğraf için alt sınır 5 m.`, given: ['n eşit aralıklı noktada kirişin ortası merkeze R·cos(180°/n) uzaklıktadır'], steps: CH.n.map((n) => `n = ${n}: ${TW.R} × cos ${fmt(180 / n, 1)}° = ${fmt(chordNear(n), 2)} m; kiriş boyu ${fmt(chordLen(n), 2)} m.`), result: `Üç noktada yol kuleye ${fmt(chordNear(3), 1)} m’ye kadar sokulur: 1,5 m yarı genişlikli kuleye tehlikeli biçimde yakın. Dört noktada ${fmt(chordNear(4), 2)} m, sekiz noktada ${fmt(chordNear(8), 2)} m. Nokta arttıkça yol çembere yaklaşır.`, verify: [chordNear(4), 4.9497, 1e-4] } },
      { h: 'Atölye ve gerçek denetim' },
      { p: 'Atölyede “fotoğraf”, çekildiği anın konumunu, yüksekliğini ve burun yönünü kaydeden bir işarettir; görüntünün kendisi, netliği ve ışığı modellenmez. Kamera gövdeye sabittir ve burunla birlikte döner. Gerçek denetim drone’larında kamera çoğunlukla **gimbal** üstündedir: gövdeden bağımsız yukarı aşağı bakabilir ve titreşimi söndürür. Kule çevresindeki rüzgâr girdapları ve gergi telleri de modellenmez; gerçekte yapıya yakın uçuşun asıl tehlikeleri bunlardır.' },
      { box: 'warn', text: 'Gerçek kulelerin gergi telleri ve antenleri incedir, sensörler ve kamera bunları çoğu zaman görmez. Yapıya yakın uçuşta güvenli mesafeyi büyük tut, pervane koruması kullan ve yapının altında kimse olmadığından emin ol.' },
      { recap: ['Merkez çevresindeki nokta: x = TX + R·cos a, y = TY + R·sin a; açı doğudan başlar, saat yönünün tersine artar.', 'Konum ve burun yönü ayrı denetlenir: fotoğraftan önce bak() ile kamerayı çevir.', 'Bir noktaya bakış açısı atan2(dy, dx) ile bulunur; doğru çeyreği kendisi seçer.', 'n noktalı turda kirişler merkeze R·cos(180°/n) kadar yaklaşır: R’yi buna göre seç.', 'İç içe döngüde yavaş değişmesi gereken büyüklüğü (yükseklik) dışa koy.'] },
      { check: [{ q: 'Kule (0, 0)’da, R = 10 m. a = 60° noktasının koordinatları nedir?', a: 'x = 10·cos 60° = 5, y = 10·sin 60° ≈ 8,66.' }, { q: 'Drone (4, 4)’te, hedef (1, 1)’de. Hedefe bakış açısı kaç derecedir?', a: 'atan2(1 − 4, 1 − 4) = atan2(−3, −3) = −135°, yani 225° (güneybatı).' }, { q: '12 fotoğraflık turda döngüdeki açı adımı ne olur?', a: '360° / 12 = 30°, radyan olarak k·PI/6.' }, { q: 'R = 6 m ve dört nokta kullanırsan kirişin ortasında kuleye uzaklık kaç metre olur, fotoğraf koşulunu neden zorlar?', a: '6 × cos 45° ≈ 4,2 m. Noktalar 6 m’de geçerlidir ama yol 5 m’nin altına iner; kuleye çarpma payı da azalır.' }, { q: 'bak() satırından sonra bekle(500) silinirse hangi koşul tehlikeye girer?', a: 'Kadraj koşulu (±20°): dönüş bittiği anda burun hâlâ birkaç derece salınıyor olabilir.' }] },
    ],
  'l21-cati': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Çatıdaki güneş panellerini denetleyen, tarlaya ilaç atan ya da engebeli arazinin haritasını çıkaran drone’un ortak isteği aynıdır: altındaki yüzeye **sabit uzaklıkta** kalmak. Yer düzse iş kolaydır. Altından bir bina ya da yamaç geçtiğinde “yükseklik” sözcüğü birden iki ayrı anlama gelir ve bunları karıştıran drone ya duvara çarpar ya da gökyüzüne kaçar.' },
      { h: 'İki farklı yükseklik' },
      { p: '**İrtifa** barometreyle ölçülür ve kalkış noktasına göredir; drone binanın üstünde de aynı kalır. **Yerden yükseklik (AGL)** ise altındaki yüzeye uzaklıktır: aşağı bakan **lidar** bunu ölçer ve bir çatının üstüne gelince birden küçülür. İkisinin farkı altındaki yüzeyin yüksekliğidir: **yüzey = irtifa − lidar**.' },
      { formula: 'yüzey = irtifa − lidar        hedef irtifa = yüzey + AGL', where: 'irtifa: kalkış noktasına göre (barometre), lidar: alttaki yüzeye uzaklık, AGL: istenen yerden yükseklik (örnekte 3 m)' },
      { p: 'AGL, İngilizce “above ground level” (yer seviyesinin üstü) sözünün kısaltmasıdır. Bir benzetme: apartmanda “kaçıncı kattayım” sorusu irtifadır, “tavana ne kadar var” sorusu lidardır. Benzetmenin bozulduğu yer: binada katlar yerinde durur; drone ilerledikçe altındaki “zemin” değişir, bu yüzden hesabı her döngüde yeniden yapmak gerekir. Barometre de kusursuz değildir: basınç hava durumuyla yavaşça kayar, ama kısa bir uçuş boyunca güvenilirdir.' },
      { fig: roofFig, caption: 'Görevdeki bina profili yandan (gri) ve 3 m AGL için uçulması gereken irtifa (kesikli). Hedef çizgisi her bina kenarında sıçrar: drone bu sıçramaları dik tırmanış ve alçalışla karşılamalıdır.' },
      { table: { head: ['Bölüm', 'Yüzey', 'Hedef irtifa', 'Lidarın okuması gereken'], rows: [['Zemin (Y 0–6)', '0 m', `${AGL0} m`, `${AGL0} m`], ...ROOFS.map(roofRow), ['Zemin (Y 38–46)', '0 m', `${AGL0} m`, `${AGL0} m`]] } },
      { p: 'Tablonun son sütunu hep aynıdır: doğru uçan drone’da lidar sabit kalır, değişen irtifadır. Uçuş kartı da lidarı kullanır: yere yakınken irtifa tahminini lidarla düzeltir. Ama lidar barometreyle 1 m’den fazla çelişiyorsa (bina üstü) bu düzeltmeyi bırakır; yoksa çatıya gelince “alçaldım” sanıp tırmanırdı.' },
      { h: 'Lidar yalnız aşağıyı görür' },
      { p: 'Önündeki bina senden yüksekse lidar onu ancak **üstüne geldiğinde** görür; o zaman çok geçtir: duvara çarparsın. Basamaklar için **ön sensör** (ToF, ~4 m menzil) gerekir: duvarı görünce dur ve duvarın görünmediği yüksekliğe kadar tırman. Duvarın üstü açıldığında bulunduğun yükseklik yaklaşık çatı yüksekliğidir: AGL kadar daha yüksel ve çatıya geç.' },
      { table: { head: ['Durum', 'Ne yap'], rows: [['Önde duvar (onMesafe < 1,5)', 'ilerleme, tırman'], ['Duvarın üstü açıldı', 'taban = irtifa + AGL'], ['Yükseklik hatası > 1 m', 'önce yüksekliği düzelt'], ['Yeni çatının üstündesin', 'taban’ı bırak, yüzey + AGL’yi izle']] } },
      { p: 'Aşağı basamak daha kolaydır: önünde duvar yoktur, lidar çatı bitince birden büyük bir değer okur ve hedef irtifa düşer. Yukarı basamakta ise iki sensör birlikte çalışır: ön sensör “dur ve tırman” der, lidar “artık çatının üstündesin” der. Aradaki sürede drone’un tutunacağı şey `taban` değişkenidir: duvarı gördüğü andan yeni çatıya varana kadar altına inmeyeceği yükseklik.' },
      { code: `float yuzey = irtifa() - mesafe();        // altımdaki yüzey kaç metre yüksekte?
bool duvar = onMesafe() < 1.5;            // önümde duvar var mı?
float h = max(yuzey + AGL, taban);        // hedef irtifa
float ileri = ADIM;
if (duvar || abs(irtifa() - h) > 1.0) ileri = 0;   // önce yükseklik, sonra ilerleme
yonel(0, konumY() + ileri, h);
bekle(100);` },
      { box: 'tip', text: 'Puan yol boyunca 0,5 m’lik hücrelerde ölçülür: duvar önünde durup tırmanmak tek hücre sayılır, ama tırmanırken ilerlemek birçok hücreyi bandın dışına taşır. Bu yüzden “önce yükseklik, sonra ilerleme”.' },
      { box: 'mistake', text: 'Yalnız lidarla AGL tutmak: düz zeminde ve aşağı basamakta işe yarar, ama 2 m’lik çatıdan 7 m’lik binaya geçerken drone duvara çarpar.' },
      { box: 'mistake', text: 'Ön sensörü burnu çevirmeden kullanmak. Sensör burna bağlıdır; drone doğuya bakarken kuzeye kayıyorsa `onMesafe()` kuzeydeki duvarı görmez. Örnek kod bu yüzden kalkıştan hemen sonra `don(-90)` ile burnu kuzeye çevirir.' },
      { example: { title: 'Örnek 1: Altımda ne var?', q: `irtifa() ${fmt(RX.alt, 1)} m, mesafe() ${fmt(RX.lid, 1)} m okuyor. Altındaki yüzey kaç metre yüksekte? ${AGL0} m AGL için drone ne yapmalı?`, steps: [`Yüzey = irtifa − lidar = ${fmt(RX.alt, 1)} − ${fmt(RX.lid, 1)} = ${fmt(RX.alt - RX.lid, 1)} m.`, `Hedef irtifa = yüzey + AGL = ${fmt(RX.alt - RX.lid, 1)} + ${AGL0} = ${fmt(RX.alt - RX.lid + AGL0, 1)} m.`, `Fark: ${fmt(RX.alt, 1)} − ${fmt(RX.alt - RX.lid + AGL0, 1)} = ${fmt(RX.lid - AGL0, 1)} m fazla.`], result: `Drone ${fmt(RX.alt - RX.lid, 0)} m’lik çatının (1. bina) üstünde ve ${fmt(RX.lid - AGL0, 1)} m yüksekte: ${fmt(RX.lid - AGL0, 1)} m alçalmalı. Aynı sonuca “lidar ${fmt(RX.lid, 1)}, hedef ${AGL0}” diyerek de varılır.`, verify: [RX.alt - RX.lid, 2, 1e-9] } },
      { example: { title: 'Örnek 2: Duvarın önünde ne kadar tırmanmalı?', q: `Drone ${WL.from} m’lik çatının üstünde ${AGL0} m AGL ile uçuyor. Önündeki bina ${WL.to} m. Yeni çatıda yine ${AGL0} m AGL için kaç metre tırmanmalı? Tırmanma hızı yaklaşık ${fmt(WL.climb, 1)} m/s ise bu ne kadar sürer?`, steps: [`Şimdiki irtifa: ${WL.from} + ${AGL0} = ${WL.from + AGL0} m; yeni hedef: ${WL.to} + ${AGL0} = ${WL.to + AGL0} m.`, `Tırmanış: ${WL.to + AGL0} − ${WL.from + AGL0} = ${WL.to - WL.from} m (binaların yükseklik farkı kadar).`, `Süre: ${WL.to - WL.from} / ${fmt(WL.climb, 1)} = ${fmt((WL.to - WL.from) / WL.climb, 1)} s.`], result: `${WL.to - WL.from} m, yaklaşık ${fmt((WL.to - WL.from) / WL.climb, 1)} saniye. Drone bu süre boyunca duvarın önünde bekler; ilerlemeye devam etseydi ${WL.from + AGL0} m irtifada ${WL.to} m’lik duvara çarpardı.`, verify: [WL.to - WL.from, 5, 1e-9] } },
      { example: { title: 'Örnek 3: Tetik mesafesi hıza yeter mi?', q: `Kod duvarı ${fmt(TR.tetik, 1)} m’de fark ediyor (onMesafe < 1,5). Döngü ${fmt(TR.loop, 1)} s’de bir çalışıyor, drone yaklaşık ${fmt(A_NAV, 1)} m/s² ile yavaşlıyor. ${fmt(TR.v1, 1)} m/s ve ${TR.v2} m/s hızlarda durma mesafesi nedir?`, steps: [`${fmt(TR.v1, 1)} m/s: ${fmt(TR.v1, 1)} × ${fmt(TR.loop, 1)} + ${fmt(TR.v1, 1)}² / (2 × ${fmt(A_NAV, 1)}) = ${fmt(TR.v1 * TR.loop, 2)} + ${fmt(TR.v1 ** 2 / (2 * A_NAV), 2)} = ${fmt(stopDist(TR.v1, TR.loop, A_NAV), 2)} m.`, `${TR.v2} m/s: ${TR.v2} × ${fmt(TR.loop, 1)} + ${TR.v2}² / (2 × ${fmt(A_NAV, 1)}) = ${fmt(TR.v2 * TR.loop, 2)} + ${fmt(TR.v2 ** 2 / (2 * A_NAV), 2)} = ${fmt(stopDist(TR.v2, TR.loop, A_NAV), 2)} m.`], result: `${fmt(TR.v1, 1)} m/s’de ${fmt(stopDist(TR.v1, TR.loop, A_NAV), 1)} m: ${fmt(TR.tetik, 1)} m’lik tetik yeter. ${TR.v2} m/s’de ${fmt(stopDist(TR.v2, TR.loop, A_NAV), 1)} m gerekir: tetik mesafesini büyütmezsen drone duvara çarpar. Sensörün 4 m’lik menzili hızın üst sınırını belirler.`, verify: [stopDist(TR.v1, TR.loop, A_NAV), 0.9, 1e-9] } },
      { h: 'Atölye ve gerçek arazi' },
      { p: 'Atölyede lidar yaklaşık 8 m’ye kadar ölçer ve drone yatınca ışın eğik gittiği için biraz fazla okur; barometre ve lidar gürültülüdür. Binalar düz çatılı kutulardır. Modellenmeyenler: eğimli çatı ve ağaç tepesi gibi dağınık yüzeyler, lidarın cam ya da suda yanılması, rüzgârın bina kenarında oluşturduğu girdaplar. Gerçek arazi takibinde bu yüzden lidar ölçümü süzülür ve drone önündeki araziyi önceden bilmek için yükseklik haritası da kullanır.' },
      { box: 'warn', text: 'Gerçekte çatıların ve binaların üstünde alçak uçuş, altındaki insanlar için risklidir ve çoğu yerde izne bağlıdır. Çatı kenarlarında ani rüzgâr drone’u duvara itebilir: güvenlik payını simülasyondakinden büyük tut.' },
      { recap: ['İrtifa kalkış noktasına, AGL alttaki yüzeye göredir; yüzey = irtifa − lidar.', 'Sabit AGL uçuşunda lidar sabit kalır, irtifa yüzeyle birlikte değişir.', 'Lidar yalnız aşağıyı görür: yukarı basamak için ileriye bakan sensör şarttır.', 'Önce yüksekliği düzelt, sonra ilerle.', 'Tetik mesafesi durma mesafesinden büyük olmalı; sensör menzili hızı sınırlar.'] },
      { check: [{ q: 'irtifa() 11 m, mesafe() 3 m. Hangi binanın üstündesin?', a: 'Yüzey 11 − 3 = 8 m: dördüncü bina.' }, { q: 'Drone 7 m’lik binadan 3 m’lik binaya geçti ve irtifasını değiştirmedi. Lidar ne okur?', a: 'İrtifa 10 m ise 10 − 3 = 7 m okur: AGL bandının (1,5–4,5 m) dışındadır, 4 m alçalmalıdır.' }, { q: 'Uçuş kartı bina üstünde lidarı irtifa düzeltmesinde neden kullanmaz?', a: 'Lidar barometreyle 1 m’den fazla çelişir. Kullansaydı “alçaldım” sanır ve gereksiz yere tırmanırdı.' }, { q: 'taban değişkeni olmasaydı duvarın üstü açıldığı anda ne olurdu?', a: 'Hedef yeniden “yüzey + AGL” olurdu; drone hâlâ alçak çatının üstünde olduğundan alçalmaya çalışır ve duvarla karşı karşıya kalırdı.' }, { q: 'Aşağı basamakta (yüksek çatıdan alçak çatıya) ön sensöre neden gerek kalmaz?', a: 'Önde çarpılacak duvar yoktur. Çatı bitince lidar büyük bir değer okur, yüzey + AGL hedefi düşer ve drone alçalır.' }] },
    ],
  'l21-ikmal': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Sel, deprem ya da çığ sonrası yolu kapanmış bir köye ilaç ve su ulaştırmanın en hızlı yolu havadan atmaktır. İnecek düz bir yer yoksa paket paraşütle bırakılır. İlk hava ikmallerinde paketlerin çoğu hedefin yüzlerce metre uzağına düşerdi; nedeni hep aynıydı: **rüzgâr**. Paket bırakıldıktan sonra artık kimsenin kontrolünde değildir, o yüzden bütün hesap bırakmadan **önce** yapılır.' },
      { h: 'Paket nereye düşer?' },
      { p: 'Paraşüt açılınca paket kısa sürede sabit bir iniş hızına (burada **~4 m/s**) ulaşır. **h** metreden bırakılan paket yaklaşık **t ≈ h / 4** saniyede yere iner. Bu sürede havayla birlikte hareket eder: yatayda **rüzgâr hızına** yetişir (~0,6 s) ve rüzgârla sürüklenir.' },
      { p: '**Neden sabit hız?** Paraşütün hava direnci hızın karesiyle büyür. Paket hızlandıkça direnç artar ve bir noktada ağırlığa eşitlenir; ondan sonra hız değişmez. Buna **limit hız** denir. Yatayda da aynı şey olur: hava paketi iter, paket kısa sürede havanın hızına ulaşır ve ondan sonra havayla birlikte taşınır. Nehre bırakılan bir yaprak gibidir; benzetmenin bozulduğu yer, yaprağın suya değdiği an akıntıya kapılmasıdır. Paket ise rüzgâra yetişene kadar yarım saniye kadar geride kalır, formüldeki küçük düzeltme oradan gelir.' },
      { formula: 't ≈ h / 4 − 0,3        sürüklenme ≈ rüzgâr × t', where: 'h: bırakma yüksekliği (m), 4 m/s: paraşütlü iniş hızı, h / 4: düşüş süresi (s), t: etkin sürüklenme süresi (s), yani düşüş süresinden paketin rüzgâra yetişme gecikmesi için ~0,3 s düşülmüş hâli' },
      { p: 'Paket h / 4 saniye düşer ama ilk anlarda rüzgârın gerisinde kaldığı için sürüklenmeye etkin olarak ~0,3 s daha kısa süre katılır: **sürüklenme ≈ rüzgâr × (h / 4 − 0,3 s)**. 14 m’den, 4 m/s rüzgârda: düşüş ≈ 3,5 s, etkin süre t ≈ 3,2 s → paket ~13 m sürüklenir. Kaba hesapta 0,3 s’yi atıp t = h / 4 almak da olur; sonuç birkaç metre fazla çıkar. Bu yüzden bırakma noktası hedeften rüzgârın **geldiği yöne** doğru o kadar kaydırılır: **bx = hedefX − rüzgârX · t**, **by = hedefY − rüzgârY · t**.' },
      { fig: dropSketch, caption: 'Yandan görünüş: paket dümdüz aşağı inmez, rüzgârla eğik bir yol izler. Drone hedefin üstünde değil, rüzgârın geldiği yanda durmalıdır.' },
      { fig: driftFig, caption: 'Sürüklenme, bırakma yüksekliği ve rüzgâr hızıyla doğru orantılı büyür. Yüksekten ve sert rüzgârda bırakılan paket onlarca metre taşınır.' },
      { table: { head: ['Etken', 'Etkisi'], rows: [['Daha yüksekten bırakmak', 't uzar, sürüklenme ve belirsizlik büyür'], ['Daha güçlü rüzgâr', 'sürüklenme rüzgârla doğru orantılı'], ['Drone hareket halindeyken bırakmak', 'paket drone’un hızıyla başlar, ek kayma'], ['Hamle (türbülans)', 'ölçüm oynar: birkaç saniye ortala']] } },
      { h: 'Rüzgârı ölçmek' },
      { p: 'Anemometre **ruzgarX()** ve **ruzgarY()** rüzgârın **estiği yönü** verir (doğu ve kuzey bileşen, m/s). Anlık değer hamlelerle oynar; 40 ölçümün ortalaması gerçek ortalama rüzgâra çok daha yakındır.' },
      { p: 'Rüzgâr bir **vektördür**: hem hızı hem yönü vardır ve iki bileşenle yazılır. “Estiği yön” ayrıntısı önemlidir: hava durumu raporları rüzgârın **geldiği** yönü söyler (“kuzeyden esiyor”), bu anemometre ise havanın **gittiği** yönü verir. ruzgarY() = −2 ise hava güneye gidiyor demektir; paket de güneye sürüklenir, bırakma noktası hedefin kuzeyine kayar. İşaretleri karıştırmamak için eksi işaretini formülde bırak, kafanda çevirme.' },
      { code: `float wx = 0, wy = 0;
for (int i = 0; i < 40; i++) {   // 40 ölçüm × 0,1 s = 4 s
  wx += ruzgarX();
  wy += ruzgarY();
  bekle(100);
}
wx /= 40;  wy /= 40;             // ortalama rüzgâr (m/s)
float t = irtifa() / 4.0 - 0.3;  // etkin sürüklenme süresi (s)
float bx = TX - wx * t;          // bırakma noktası: rüzgâra karşı
float by = TY - wy * t;` },
      { box: 'tip', text: 'Bıraktıktan sonra bir süre bekle: paket inmeden eve dönersen sonucu göremezsin. Sonucu Seri monitördeki 📦 satırında görürsün.' },
      { box: 'mistake', text: 'Tam hedefin üstünden bırakmak: 14 m’den, ~4 m/s rüzgârda paket hedeften ~13 m uzağa, ağaçların arasına düşer.' },
      { box: 'mistake', text: 'Bırakma noktasına varır varmaz `yukBirak()` demek. Paketin ilk yatay hızı drone’un hızıdır; drone hâlâ kayıyorsa paket o yönde fazladan yol alır. Örnek kod bu yüzden önce `bekle(1500)` ile durur.' },
      { example: { title: 'Örnek 1: Düşüş süresi ve sürüklenme', q: `Paket ${D1.h} m’den bırakılıyor, rüzgâr ${D1.w} m/s. Düzeltmeli formülle etkin sürüklenme süresi ve sürüklenme ne kadar?`, steps: [`t = h / 4 − 0,3 = ${D1.h} / 4 − 0,3 = ${fmt(fallT(D1.h), 1)} s.`, `Sürüklenme = ${D1.w} × ${fmt(fallT(D1.h), 1)} = ${fmt(D1.w * fallT(D1.h), 1)} m.`], result: `${fmt(fallT(D1.h), 1)} saniyede ${fmt(D1.w * fallT(D1.h), 1)} m. Hedef pisti 2 m yarıçaplıdır: rüzgârı hesaba katmayan bir bırakış hedefi on kat farkla ıskalar.`, verify: [D1.w * fallT(D1.h), 23.5, 1e-9] } },
      { example: { title: 'Örnek 2: Bırakma noktası', q: `Hedef (${D2.tx}, ${D2.ty}). Ortalama rüzgâr ruzgarX = ${fmt(D2.wx, 1)}, ruzgarY = ${fmt(D2.wy, 1)} m/s ölçüldü. Paket ${D2.h} m’den bırakılacak. Drone hangi noktada durmalı?`, given: ['bx = hedefX − rüzgârX · t', 'by = hedefY − rüzgârY · t'], steps: [`t = ${D2.h} / 4 − 0,3 = ${fmt(D2_T, 1)} s.`, `bx = ${D2.tx} − ${fmt(D2.wx, 1)} × ${fmt(D2_T, 1)} = ${fmt(D2_B[0], 1)}.`, `by = ${D2.ty} − (${fmt(D2.wy, 1)}) × ${fmt(D2_T, 1)} = ${D2.ty} + ${fmt(-D2.wy * D2_T, 1)} = ${fmt(D2_B[1], 1)}.`], result: `Bırakma noktası (${fmt(D2_B[0], 1)}; ${fmt(D2_B[1], 1)}): hedefin ${fmt(-D2_B[0] + D2.tx, 1)} m batısı ve ${fmt(D2_B[1] - D2.ty, 1)} m kuzeyi. Rüzgâr doğuya ve güneye estiği için drone kuzeybatıda durur; toplam kaydırma ${fmt(Math.hypot(D2_B[0] - D2.tx, D2_B[1] - D2.ty), 1)} m.`, verify: [Math.hypot(D2_B[0] - D2.tx, D2_B[1] - D2.ty), Math.hypot(D2.wx, D2.wy) * D2_T, 1e-9] } },
      { example: { title: 'Örnek 3: Ortalamanın ve durmanın değeri', q: `Tek bir anemometre okuması hamleler yüzünden ${fmt(D3.err, 1)} m/s yanılabiliyor; etkin sürüklenme süresi ${fmt(D2_T, 1)} s. Bu hata pakette kaç metre eder? ${D3.n} bağımsız ölçümün ortalaması hatayı ne kadar küçültür? Ayrıca drone ${IV.v} m/s ile hareket ederken bırakırsa paket ne kadar fazladan gider?`, steps: [`Tek ölçüm: ${fmt(D3.err, 1)} × ${fmt(D2_T, 1)} = ${fmt(D3.err * D2_T, 2)} m.`, `n bağımsız ölçümün ortalamasında rastgele hata √n kat küçülür: √${D3.n} = ${fmt(Math.sqrt(D3.n), 1)}; ${fmt(D3.err * D2_T, 2)} / ${fmt(Math.sqrt(D3.n), 1)} = ${fmt((D3.err * D2_T) / Math.sqrt(D3.n), 2)} m.`, `İlk hız: paket havaya yaklaşık ${fmt(IV.tau, 1)} s’de uyar; fazladan yol ≈ hız × bu süre = ${IV.v} × ${fmt(IV.tau, 1)} = ${fmt(IV.v * IV.tau, 1)} m.`], result: `Tek ölçümle ${fmt(D3.err * D2_T, 1)} m, ortalamayla en iyi durumda ${fmt((D3.err * D2_T) / Math.sqrt(D3.n), 1)} m hata. Hamleler birbirini izleyen ölçümlerde benzer olduğundan gerçek kazanç bundan azdır, ama yine de büyüktür. Durmadan bırakmak ise tek başına ${fmt(IV.v * IV.tau, 0)} m kaydırır.`, verify: [(D3.err * D2_T) / Math.sqrt(D3.n), 0.4048, 1e-3] } },
      { h: 'Atölye ve gerçek atış' },
      { p: 'Atölyede rüzgâr her yükseklikte aynıdır, üstüne hamleler eklenir; anemometre ölçümü de biraz gürültülüdür. Paket, düşeyde ve yatayda havaya kısa bir gecikmeyle uyan bir cisim olarak modellenir. Modellenmeyenler: rüzgârın yerden yükseldikçe hızlanması ve yön değiştirmesi, paraşütün açılma süresi ve salınması, drone’un pervane akımının anemometreyi yanıltması. Gerçekte bu yüzden mümkün olan en alçaktan bırakılır ve önce bir deneme paketi atılır.' },
      { box: 'warn', text: 'Havadan bırakılan her nesne altındakiler için tehlikedir: paraşütlü bir kilogram bile 4 m/s ile insana çarparsa yaralar. Gerçek atışlar boşaltılmış, işaretlenmiş bir alana ve izinle yapılır; hedefin çevresinde kimse bulunmamalıdır.' },
      { recap: ['Paraşütlü paket sabit hızla iner: t ≈ h / iniş hızı.', 'Yatayda havayla birlikte taşınır: sürüklenme ≈ rüzgâr × t.', 'Bırakma noktası = hedef − rüzgâr vektörü × t; işaretleri formülde bırak.', 'Rüzgârı birkaç saniye ortala; n bağımsız ölçüm rastgele hatayı √n kat küçültür.', 'Bırakmadan önce dur: paketin ilk hızı drone’un hızıdır.'] },
      { check: [{ q: 'Paket 12 m’den bırakılırsa düşüş süresi ve etkin sürüklenme süresi (düzeltmeli) kaç saniyedir?', a: 'Düşüş 12 / 4 = 3 s; etkin süre 3 − 0,3 = 2,7 s.' }, { q: 'Rüzgâr batıya 3 m/s esiyor (ruzgarX = −3). t = 3 s ise bırakma noktası hedefin neresindedir?', a: 'bx = hedefX − (−3) × 3 = hedefX + 9: hedefin 9 m doğusunda.' }, { q: 'Aynı rüzgârda bırakma yüksekliğini iki katına çıkarırsan sürüklenme nasıl değişir?', a: 'Yaklaşık iki katına çıkar (t ≈ h/4). Rüzgâr ölçümündeki hatanın etkisi de iki katına çıkar.' }, { q: 'Ölçüm sayısını 40’tan 10’a indirirsen rastgele hata kaç kat büyür?', a: '√(40/10) = 2 kat.' }, { q: 'Daha ağır bir paket aynı paraşütle daha mı az sürüklenir?', a: 'Evet: daha hızlı iner, havada daha az kalır. Ama yere çarpma hızı da artar.' }] },
    ],
  'l21-harita': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Kazı alanını, tarlayı ya da şantiyeyi elle ölçmek günler sürer. Drone aynı alanın üstünden bir kez geçer, yüzlerce fotoğraf çeker. Bir yazılım bu fotoğraflardan hem düz bir harita (**ortofoto**) hem de her noktanın yüksekliğini veren bir 3B model çıkarır. Ama yazılım, uçuşta alınmayan fotoğrafı üretemez. Yükseklik, hız ve çekim aralığı kalkmadan önce hesaplanır.' },
      { h: 'Kamera yerde ne kadar yer görür?' },
      { p: `Aşağı bakan kamera yerde bir dikdörtgen görür. Buna **iz** (İngilizcesi footprint) diyelim. Işık merceğin merkezinden düz geçer, bu yüzden merceğin üstünde ve altında birbirine benzeyen iki üçgen oluşur:` },
      { fig: izFig, caption: 'Kamera yandan. Üstteki küçük üçgenin tabanı algılayıcı, alttaki büyük üçgenin tabanı yerdeki izdir. İki üçgenin açıları aynıdır.' },
      { formula: 'W = h · s / f', where: `W: yerdeki genişlik, h: yükseklik, s: algılayıcının genişliği, f: odak uzaklığı (mercekle algılayıcı arası)` },
      { p: `Görevdeki iz yana **1,2 · h**, gidiş yönünde **0,8 · h**’dir. Bu oranlar 13,2 × 8,8 mm’lik bir algılayıcı ile 11 mm’lik bir merceğe uyar: 13,2 / 11 = 1,2 ve 8,8 / 11 = 0,8. ${HR.h} m’den bakan kamera yerde ${fmt(D21H.ky * HR.h, 0)} × ${fmt(D21H.kg * HR.h, 0)} m görür.` },
      { h: 'Bir piksel kaç milimetre?' },
      { p: `Fotoğrafın ayrıntısını piksel sayısı tek başına belirlemez. Asıl soru şudur: bir piksel yerde ne kadar yer kaplıyor? Bu boya **yer örnekleme aralığı** denir (İngilizce kısaltması GSD). İzin genişliğini piksel sayısına bölersin:` },
      { formula: 'GSD = h · s / (f · N)', where: `N: genişlikteki piksel sayısı (burada ${bin(D21H.px)}). h = ${HR.h} m için ${fmt(D21H.ky * HR.h * 1000, 0)} mm / ${bin(D21H.px)} = ${fmt(gsd21(HR.h))} mm` },
      { p: `Yarım yükseklikten çekersen piksel yarım boya iner, ayrıntı artar. Bedeli ağırdır: iz hem ende hem boyda yarılanır, aynı alan için dört kat fotoğraf gerekir. Görevdeki 11 m sınırı bu yüzden vardır: daha yüksekten çekilen karede ayrıntı yetmez, kare sayılmaz.` },
      { h: 'Neden fotoğraflar üst üste binmeli?' },
      { p: 'Bir gözünü kapat ve parmağının uzaklığını kestirmeye çalış: zorlanırsın. İki göz aynı parmağı farklı yerden görür; yakın cisim iki görüntü arasında çok, uzak cisim az kayar. 3B model de böyle kurulur. Drone iki fotoğraf arasında **B** kadar ilerler. Yüksekteki bir taş, kareler arasında yerdekinden daha çok kayar ve yüksekliği bu farktan bulunur. Tek karede görülen bir noktanın yüksekliği hesaplanamaz.' },
      { p: 'Teoride iki kare yeter. Üçüncü kare sağlama yapar: iki kare bir noktayı yanlış eşleştirirse üçüncü kare hatayı ortaya çıkarır. Görevin istediği “her nokta en az üç karede” kuralı buradan gelir.' },
      { p: 'Art arda iki karenin ortak bölümünün kare boyuna oranına **bindirme** denir. Bindirme p ise yeni görülen bölüm (1 − p) kadardır. İki yön için iki formül çıkar:' },
      { formula: 'adım = 0,8 · h · (1 − p_önde) &nbsp;&nbsp; aralık = 1,2 · h · (1 − p_yanda)', where: `adım: iki kare arası yol, aralık: iki şerit arası uzaklık. Örnek kodda ${HR.h} m, 0,70 ve 0,55: adım = ${fmt(HR_A, 1)} m, aralık = ${fmt(HR_R, 1)} m` },
      { p: `Şeridin ortasındaki bir nokta, kare boyu kadar yolda görünür kalır. O sırada kaç fotoğraf çekilir? Kare boyu / adım = **1 / (1 − p)**. %70 bindirmede ${fmt(1 / (1 - 0.7), 1)}, %50’de 2, hiç bindirme yoksa 1. Demek ki tek şeritle üç görüş için p en az 2/3 olmalıdır.` },
      { fig: seritFig, caption: `Örnek kodun planı üstten. Dört şerit yılan gibi izlenir. Mavi ve turuncu kareler art arda, yeşil kare komşu şerittedir. Üçünün ortak bölümündeki noktalar üç kez görülür.` },
      { p: `Komşu şeritler de yardım eder. Örnek kod alanı ${HR_N} eşit şeride böler, şeritler arası ${fmt(HR_P, 0)} m olur ve gerçek yan bindirme istenenden biraz büyük çıkar: 1 − ${fmt(HR_P, 0)} / 12 = %${fmt((1 - HR_P / 12) * 100, 0)}. Böylece birçok nokta iki, hatta üç şeritte görünür. Ölçüm bunu gösteriyor:` },
      { fig: ondeFig, caption: 'Önde bindirme değiştirilerek yedi uçuş yapıldı (yükseklik 10 m, yan bindirme 0,55). Alanın neredeyse tamamı hepsinde fotoğraflandı; üç görüş ise ancak %45 bindirmeden sonra alanın çoğunda sağlandı.' },
      { h: 'Yan bindirmeyi ne belirler?' },
      { p: 'Yan bindirme şerit sayısını, şerit sayısı da uçuş süresini belirler. Aynı görevi dört değerle uçurduk:' },
      { table: { head: ['YANDA', 'şerit', 'kare', '3 karede görülen alan', 'süre'], rows: Object.entries(OLC21.harita.yanda).sort((a, b) => a[0] - b[0]).map(([p, o]) => [fmt(Number(p)), String(o.serit), String(o.n), `%${fmt(o.c3, 0)}`, `${fmt(o.t, 0)} s`]) } },
      { p: `İlk satır şaşırtabilir: 0,10 ile iki şerit yetti ve görev geçti. **Görev bunu zorunlu kılmıyor, çünkü yalnız görüş sayısını sayıyor.** Gerçek haritalamada yan bindirme başka bir iş yapar. Yazılım fotoğrafları, ortak noktalarından birbirine diker. Bir şeridin kareleri kendi aralarında sıkı bağlıdır, ama iki şeridi yalnız aralarındaki ortak bant bağlar. Bant dar olursa iki şerit birbirine göre kayabilir ya da menteşe gibi bükülebilir. Rüzgâr drone’u yarım metre yana ittiğinde de arada boşluk kalmamalıdır. Haritalama yazılımlarının kılavuzları bu yüzden çoğunlukla önde %75, yanda %60 dolayında bindirme önerir.` },
      { h: 'Kod: yola bakarak çek' },
      { code: `git(xa, y, H);                     // şeridin başına gel
yonel(xb, y, H);                   // sonuna doğru yola çık, bekleme
float sonraki = 0;
float L = abs(xb - xa);
while (sonraki <= L + 0.1) {
  float yol = abs(konumX() - xa);
  if (yol >= sonraki - 0.3) { fotografCek(); sonraki += adim; }
  bekle(50);
}` },
      { list: ['`git` hedefe varana kadar bekler. `yonel` yalnız hedefi verir ve hemen döner; böylece drone uçarken döngü çalışabilir.', '`yol`: şeridin başından bu yana gidilen uzaklık. `abs` sayesinde aynı işlev gidişte de dönüşte de çalışır.', `Koşul **süreye değil yola** bakar. Rüzgâr drone’u yavaşlatırsa kareler arası süre uzar, ama kareler arası yol ${fmt(HR_A, 1)} m olarak kalır.`, `\`- 0.3\`: döngü 50 ms’de bir döner; ${HR.v} m/s ile bir turda ${fmt(HR.v * HR.loop, 1)} m gidilir. Küçük bir erken pay, karenin geç kalmasını önler.`, '`sonraki <= L + 0.1`: son karenin tam şeridin ucuna denk geldiği durumda yuvarlama hatası yüzünden atlanmasını engeller.'] },
      { box: 'mistake', text: '“Saniyede bir çek” demek. Kalkışta, dönüşte ve rüzgâra karşı giderken hız değişir; aynı saniye farklı yol demektir. Kareler bir yerde sıkışır, bir yerde seyrekleşir. Tetik yola bağlanmalıdır.' },
      { box: 'mistake', text: `Yüksekliği tam sınıra koymak. H = 11 m yazınca kural çiğnenmemiş gibi durur, ama drone irtifasını birkaç santimetre oynayarak tutar. Çekilen ${OLC21.harita.tavan.cek} karenin yalnız ${OLC21.harita.tavan.n}’si 11 m’nin altındaydı ve görev kaldı. Sınırla arana ölçüm hatası kadar pay bırak.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: ayrıntıdan yüksekliğe', q: `Çömlek parçalarının kenarını görmek için piksel en çok ${fmt(HX1.gsd, 1)} mm olsun istiyorsun. En çok kaç metreden uçabilirsin? O yükseklikte iz kaç metredir?`, given: [`s = 13,2 mm, f = 11 mm, N = ${bin(D21H.px)}`], steps: ['GSD formülünden h’yi çek: h = GSD · f · N / s.', `h = ${fmt(HX1.gsd, 1)} mm · 11 · ${bin(D21H.px)} / 13,2 = ${bin(HX1_H * 1000)} mm ≈ ${fmt(HX1_H, 1)} m.`, `İz: 1,2 · ${fmt(HX1_H, 1)} = ${fmt(1.2 * HX1_H, 1)} m ve 0,8 · ${fmt(HX1_H, 1)} = ${fmt(0.8 * HX1_H, 1)} m.`], result: `En çok ≈ ${fmt(HX1_H, 1)} m; iz ${fmt(1.2 * HX1_H, 1)} × ${fmt(0.8 * HX1_H, 1)} m.`, verify: [HX1_H, 6.84, 0.001] } },
      { example: { title: 'Örnek 2: uçuş planı', q: `28 × 20 m’lik alan ${HX2.h} m’den, önde %75 ve yanda %60 bindirmeyle taranacak. Adım, şerit sayısı, toplam kare ve şerit yolu kaçtır? ${HX2.v} m/s’de iki kare arasında kaç saniye geçer?`, steps: [`Adım: 0,8 · ${HX2.h} · 0,25 = ${fmt(HX2_A, 1)} m. Aralık: 1,2 · ${HX2.h} · 0,40 = ${fmt(HX2_R)} m.`, `Şerit: 20 / ${fmt(HX2_R)} = ${fmt(D21H.D / HX2_R)} → 5 tam, artı 1 = ${HX2_N}.`, `Şerit başına kare: 28 / ${fmt(HX2_A, 1)} = ${fmt(28 / HX2_A, 1)} → 17 tam, artı baştaki kare = ${kare21(HX2_A)}. Toplam ${HX2_N} · ${kare21(HX2_A)} = ${HX2_N * kare21(HX2_A)}.`, `Şerit yolu: ${HX2_N} · 28 = ${HX2_N * 28} m (dönüşler hariç). Kare aralığı: ${fmt(HX2_A, 1)} / ${HX2.v} = ${fmt(HX2_A / HX2.v, 1)} s.`], result: `${HX2_N} şerit, ${HX2_N * kare21(HX2_A)} kare, ${fmt(HX2_A / HX2.v, 1)} saniyede bir. Kamera bu hızda kaydedemiyorsa drone yavaşlamalıdır.`, verify: [HX2_N * kare21(HX2_A), 108, 0] } },
      { example: { title: 'Örnek 3: hareket bulanıklığı', q: `Drone ${HX3.h} m’de ${HX3.v} m/s ile uçuyor, poz süresi 1/500 s. Kamera bu sürede kaç piksel kayar? Bulanıklık bir pikseli geçmesin diye poz süresi en çok ne olmalı?`, steps: [`Kayma: ${HX3.v} m/s · 1/500 s = ${fmt(HX3.v * HX3.poz * 1000, 0)} mm.`, `Piksel ${fmt(gsd21(HX3.h))} mm: ${fmt(HX3.v * HX3.poz * 1000, 0)} / ${fmt(gsd21(HX3.h))} = ${fmt((HX3.v * HX3.poz * 1000) / gsd21(HX3.h), 1)} piksel.`, `Bir piksel için: t = ${fmt(gsd21(HX3.h))} mm / ${HX3.v} m/s = ${fmt(gsd21(HX3.h) / HX3.v)} ms ≈ 1/${bin((HX3.v / gsd21(HX3.h)) * 1000)} s.`], result: `1/500 s’de ${fmt((HX3.v * HX3.poz * 1000) / gsd21(HX3.h), 1)} piksel kayar; 1/2000 s’lik poz yeter.`, verify: [(HX3.v * HX3.poz * 1000) / gsd21(HX3.h), 3.648, 0.001] } },
      { h: 'Görevde ve gerçekte' },
      { list: ['Görev düz bir alanda görüş sayar. Gerçekte bina ve ağaç tepeleri kameraya daha yakındır; orada iz küçülür ve bindirme düşer. Engebeli yerde pay artırılır ya da araziye göre alçalıp yükselinir (21.13).', `Yüksekliğin doğruluğu tabana da bağlıdır: bir piksellik eşleştirme hatası yükseklikte (h / B) · GSD eder. Örnek planda art arda iki kare için ${fmt(HR.h / HR_A, 1)} · ${fmt(gsd21(HR.h))} ≈ ${fmt(zmm21(HR.h, HR_A), 0)} mm. Yani bindirmeyi artırmak kare sayısını artırır, ama tek bir çiftin doğruluğunu düşürür; yazılım bu yüzden aralıklı kareleri de eşleştirir.`, 'Drone’un GPS’i metrelerce yanılabilir. Harita gerçek koordinatlara, yere konan ve yeri önceden ölçülmüş işaretlerle (**yer kontrol noktası**) oturtulur.', 'Gölge ve su yüzeyi zor eşleşir. Uçuş, gölgelerin kısa olduğu öğle saatlerine ve rüzgârı az günlere konur.'] },
      { recap: ['İz h ile orantılıdır: 1,2·h × 0,8·h. Piksel boyu GSD = h·s/(f·N).', 'adım = 0,8·h·(1 − p_önde), aralık = 1,2·h·(1 − p_yanda).', 'Bir nokta aynı şeritte 1/(1 − p) karede görünür; üç görüş için p ≥ 2/3 ya da komşu şeridin yardımı gerekir.', 'Yan bindirme şeritleri birbirine bağlar. Görev bunu ölçmez, gerçek model ister.', 'Kamerayı zamana değil yola göre tetikle; sınır değerlerine pay bırak.'] },
      { check: [{ q: 'Yüksekliği 10 m’den 5 m’ye indirdin, bindirmeler aynı. Fotoğraf sayısı yaklaşık kaç katına çıkar?', a: 'İz her iki yönde yarılanır: adım ve aralık yarıya iner, yaklaşık 4 kat fotoğraf gerekir.' }, { q: 'Öndeki bindirme %50, tek şerit. Bir nokta kaç karede görünür? Üç görüş nasıl sağlanır?', a: '1/(1 − 0,5) = 2 karede. Ya bindirme %67’nin üstüne çıkarılır ya da ikinci bir şerit aynı noktayı görür.' }, { q: 'Rüzgâra karşı giderken drone yavaşladı. Yola bağlı tetikte bindirme değişir mi, zamana bağlı tetikte?', a: 'Yola bağlı tetikte değişmez. Zamana bağlıysa kareler sıklaşır, bindirme artar; rüzgâr arkadan esince de seyrekleşip düşer.' }, { q: `Örnek planda alanın her noktası ortalama ${fmt(OLC21.harita.ort, 1)} karede görüldü. Hesap (iz alanı) / (adım · şerit arası) = 96 / 12 = 8 der. Aradaki fark nereden gelir?`, a: 'Kenarlardan. Alanın sınırındaki noktaların dışında şerit ve kare yoktur; orada görüş sayısı ortadakinin yaklaşık yarısıdır.' }, { q: 'Üstünden hızlı geçmek için hızı 6 m/s’nin üstüne çıkarırsan görevde ne olur, gerçekte neden kötüdür?', a: 'Görev kareyi saymaz. Gerçekte poz süresi boyunca kamera birkaç piksel kayar ve görüntü bulanıklaşır.' }] },
    ],
  'l21-enkisa': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Kargo aracı sabah yüz kapıya uğrar. Baskı devre üreten makinenin matkabı bin deliği gezer. Depodaki robot raflardan yirmi ürün toplar. Hepsi aynı soruyu sorar: bu noktaları hangi sırayla gezersem yol en kısa olur? Sorunun adı **gezgin satıcı problemi**dir. Sorması kolaydır, tam cevabı bulmak ise durak sayısı arttıkça olağanüstü zorlaşır.' },
      { h: 'Hepsini denesek?' },
      { p: 'İlk durak için n seçenek vardır, ikinci için n − 1, sonra n − 2… Çarpımın adı **faktöriyel**dir ve n! diye yazılır. Saniyede bir milyon tur ölçebilen bir bilgisayar için sonuç:' },
      { table: { head: ['Durak', 'Sıra sayısı', 'Hepsini denemek'], rows: [[7, '0,005 s'], [10, '3,6 s'], [12, '8 dakika'], [15, '15 gün'], [20, '77 bin yıl']].map(([n, t]) => [String(n), fakt(n) < 1e10 ? bin(fakt(n)) : sci(fakt(n)), t]) } },
      { p: 'Yedi durak için denemek yeterlidir. Yirmi durak için değildir. Bu yüzden önce hızlıca iyi bir tur kurulur, sonra bu tur düzeltilir. En kısasını bulmayı garanti etmeyen ama hızlı çalışan böyle yöntemlere **sezgisel yöntem** denir.' },
      { h: '1. adım: en yakın komşu' },
      { p: 'Kural tek cümledir: bulunduğun yerden, henüz gitmediğin en yakın durağa git. Bunu altı yeni durakla deneyelim.' },
      { fig: turFig(DU_N, `en yakın komşu: ${fmt(turBoyu21(DURAK21, DU_N), 1)} m`, '#f59e0b'), caption: `Ev → ${DU_N.slice(1).join(' → ')} → ev. Ev ile 4 arası 10 m, ev ile 1 arası 10,05 m. Yöntem birkaç santimetre için doğuya gitti ve 1’i arkada bıraktı.` },
      { p: 'Yöntem **açgözlüdür**: her adımda o an en iyi görüneni seçer, geride ne bıraktığına bakmaz. Sonuç şekilde görülüyor: 1 ve 5’e gitmek için batıya dönülüyor, sonra yeniden doğuya geçiliyor. Yollar birbirini kesiyor.' },
      { h: '2. adım: kesişmeleri aç (2-opt)' },
      { p: 'A–B ve C–D yolları X noktasında kesişsin. Bunların yerine A–D ve C–B yollarını kullanalım.' },
      { fig: kesisFig, caption: 'Düz çizgiler kesişen iki yol, kesikli çizgiler onların yerine geçecek iki yol.' },
      { p: 'Bir üçgende iki kenarın toplamı üçüncüden uzundur. A–X–D üçgeninde AX + XD > AD; C–X–B üçgeninde CX + XB > CB. Taraf tarafa topla:' },
      { formula: '(AX + XB) + (CX + XD) > AD + CB &nbsp;&nbsp; yani &nbsp;&nbsp; AB + CD > AD + CB', where: 'AX + XB = AB ve CX + XD = CD, çünkü X her iki yolun da üstündedir' },
      { p: 'Demek ki **kesişen bir tur hiçbir zaman en kısa değildir**. İki yolu değiştirmek, turda bu iki yolun arasında kalan parçayı ters çevirmekle olur: … A → [B … C] → D … dizisi … A → [C … B] → D … hâline gelir. 2-opt bütün parçaları tek tek ters çevirir, tur kısaldıysa yeni hâli saklar. Bir tam geçişte hiçbir çevirme işe yaramadığında durur.' },
      { fig: turFig(DU_O, `2-opt sonrası: ${fmt(turBoyu21(DURAK21, DU_O), 1)} m`, '#22c55e'), caption: `İki çevirme yetti: ${fmt(turBoyu21(DURAK21, DU_N), 1)} → ${DU_A.map((t) => fmt(turBoyu21(DURAK21, t), 1)).join(' → ')} m. Yeni sıra: ev → ${DU_O.slice(1).join(' → ')} → ev.` },
      { h: 'Kod: bir parçayı ters çevir' },
      { code: `for (int i = 1; i < N; i++)
  for (int j = i + 1; j <= N; j++) {
    float once = turBoyu();
    for (int a = i, b = j; a < b; a++, b--) {      // i…j arasını ters çevir
      int g = tur[a]; tur[a] = tur[b]; tur[b] = g;
    }
    if (turBoyu() < once - 0.01) degisti = true;   // kısaldı: böyle kalsın
    else { /* aynı döngüyle bir kez daha çevir: eski hâl */ }
  }` },
      { list: ['`tur[0]` hep evdir, bu yüzden `i` 1’den başlar.', '`a` parçanın başından, `b` sonundan yürür. Ortada buluşana kadar iki elemanı yer değiştirirler; `g` geçici saklama yeridir.', 'İki kez ters çevrilen parça eski hâline döner. Ayrı bir yedek dizi tutmaya gerek kalmaz.', '`- 0.01`: ondalık yuvarlama yüzünden aynı uzunluktaki iki tur arasında sonsuza kadar gidip gelmeyi önler.', 'Dıştaki `while (degisti)` döngüsü, bir düzeltme yenisine yol açabileceği için bütün geçişi yineler.'] },
      { h: 'Ne kadar iyi?' },
      { table: { head: ['Yöntem', 'görevin 7 durağı', 'yeni 6 durak', '1000 rastgele küme: en kısaya oranı', 'en kısayı bulma'], rows: [['listedeki sıra', DG_L, turBoyu21(DURAK21, [0, 1, 2, 3, 4, 5, 6]), DGO.rast.liste, null], ['en yakın komşu', turBoyu21(DG_P, DG_N), turBoyu21(DURAK21, DU_N), DGO.rast.nn, DGO.rast.nnTam], ['+ 2-opt', turBoyu21(DG_P, DG_O), turBoyu21(DURAK21, DU_O), DGO.rast.opt, DGO.rast.optTam]].map(([n, a, b, r, p]) => [n, `${fmt(a, 1)} m`, `${fmt(b, 1)} m`, `${fmt(r, r < 1.01 ? 3 : 2)}`, p == null ? '–' : `%${fmt(p * 100, 0)}`]) } },
      { p: `Görevin duraklarında en yakın komşu şanslıdır, 2-opt’a yalnız ${fmt(turBoyu21(DG_P, DG_N) - turBoyu21(DG_P, DG_O), 1)} m bırakır. Yeni kümede ise ${fmt(turBoyu21(DURAK21, DU_N) - turBoyu21(DURAK21, DU_O), 1)} m kazanılır. Son iki sütun bilgisayarda 1000 rastgele kümeyle hesaplandı: 2-opt ortalamada en kısa turdan yalnız binde beş uzun kalır, ama beş kümeden birinde en kısasını bulamaz. Hiçbir tek çevirmenin kısaltmadığı, yine de en kısa olmayan bir turda durur. Buna **yerel en iyi** denir.` },
      { h: 'Yol kısaldı, süre neden az kısaldı?' },
      { p: `Listedeki sırayla uçunca yol ${DGO.liste.yol} m ve süre ${fmt(DGO.liste.t, 0)} s ölçüldü; örnek kodda ${DGO.ornek.yol} m ve ${DGO.ornek.t} s. Yol yarıya yaklaştı, süre ise yalnız %${fmt((1 - DGO.ornek.t / DGO.liste.t) * 100, 0)} azaldı. Süreyi iki parçaya ayır:` },
      { formula: 'T = L / v + n · t_durak', where: `iki uçuşun farkından v = (${DGO.liste.yol} − ${DGO.ornek.yol}) / (${fmt(DGO.liste.t, 1)} − ${DGO.ornek.t}) ≈ ${fmt(DG_V, 1)} m/s; kalan süreden t_durak = (${DGO.ornek.t} − ${DGO.ornek.yol} / ${fmt(DG_V, 1)}) / 7 ≈ ${fmt(DG_S, 1)} s (kalkış ve inişin payı içinde)` },
      { p: `Örnek uçuşta yatay yol ${fmt(DGO.ornek.yol / DG_V, 0)} s, duraklar ${fmt(7 * DG_S, 0)} s tutuyor. Sürenin %${fmt((700 * DG_S) / DGO.ornek.t, 0)}’u durakta geçiyor: 4 m alçal, dengelen, bırak, 4 m yüksel. Turdan 3 m daha kesmek yarım saniye kazandırır; her durakta 1 m az inip çıkmak ise ölçümde ${fmt(DGO.ornek.t - DGO.coz.t, 0)} saniye kazandırdı. En iyilemede ilk iş en büyük parçayı bulmaktır.` },
      { h: 'Yük ve pil sınırı' },
      { p: `Pil yolu değil süreyi sayar: havada asılı duran drone da akım çeker. Görevde ortalama akım 6,3 A’dır; bir tur ${DGO.ornek.mah} mAh harcar. Yük de önemlidir. Havada kalmak için gereken güç, itkinin 3/2’nci kuvvetiyle artar: **P ∝ m^1,5**. Paketler 20’şer gramken bu fark ölçülemeyecek kadar küçüktür. Paket drone’un dörtte biri kadarsa sıra önem kazanır: aynı uzunlukta iki turdan, yükü erken azaltanı daha az pil harcar.` },
      { p: 'Drone bütün paketleri taşıyamıyorsa duraklar birkaç tura bölünür. Birbirine yakın durakları aynı tura koymak, her turu kendi içinde 2-opt ile düzeltmek iyi bir başlangıçtır. Her turun sonunda eve dönecek kadar pil payı bırakılır.' },
      { box: 'mistake', text: '“En yakın komşu zaten iyi sonuç verdi, 2-opt gereksiz.” Tek bir durak kümesi kanıt değildir. Rastgele kümelerde en yakın komşu en kısa turu beş denemeden yalnız birinde bulur.' },
      { box: 'mistake', text: 'Tur boyunu hesaplarken eve dönüşü unutmak. Program o zaman evden en uzakta biten turu seçebilir ve pil dönüşte yetmez.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: elle en yakın komşu', q: 'Duraklar tek bir cadde üzerinde. Ev 0 noktasında; duraklar +4, −5, +14 ve −16 m’de. En yakın komşunun turunu ve en kısa turu bul.', steps: ['0 → +4 (4 m). Kalanlardan en yakını −5 (9 m), sonra −16 (11 m), sonra +14 (30 m), eve 14 m.', 'Toplam 4 + 9 + 11 + 30 + 14 = 68 m.', 'En kısa tur: bir yana git, dön, öbür yana git: 2 · 14 + 2 · 16 = 60 m.'], result: 'En yakın komşu 68 m, en kısa 60 m. Yöntem %13 uzun bir tur buldu.', verify: [turBoyu21([[0, 0], [4, 0], [-5, 0], [14, 0], [-16, 0]], enYakin21([[0, 0], [4, 0], [-5, 0], [14, 0], [-16, 0]])), 68, 0.0001] } },
      { example: { title: 'Örnek 2: yük sırası', q: `Drone ${YK.m} kg, her biri ${fmt(YK.p, 1)} kg iki paket taşıyor. A durağı ${YK.a} m, B durağı ${YK.b} m uzakta ve aynı yol üstünde. A’ya giderken mi, dönerken mi bırakmalı? (P ∝ m^1,5, hız sabit)`, given: ['harcanan enerji her bacakta m^1,5 · yol ile orantılı'], steps: [`Giderken: 3^1,5 · 200 + 2,5^1,5 · 400 + 2^1,5 · 600 = ${fmt(3 ** 1.5 * 200, 0)} + ${fmt(2.5 ** 1.5 * 400, 0)} + ${fmt(2 ** 1.5 * 600, 0)} = ${bin(YK_A)}.`, `Dönerken: 3^1,5 · 600 + 2,5^1,5 · 400 + 2^1,5 · 200 = ${fmt(3 ** 1.5 * 600, 0)} + ${fmt(2.5 ** 1.5 * 400, 0)} + ${fmt(2 ** 1.5 * 200, 0)} = ${bin(YK_B)}.`, `Oran: ${bin(YK_B)} / ${bin(YK_A)} = ${fmt(YK_B / YK_A)}.`], result: `Yol iki durumda da 1200 m, ama A’yı dönüşe bırakmak %${fmt((YK_B / YK_A - 1) * 100, 0)} fazla enerji harcatır. Yolunun üstündeki paketi giderken bırak.`, verify: [YK_B / YK_A, 1.2196, 0.001] } },
      { example: { title: 'Örnek 3: pil kaç durağa yeter?', q: `Akım 6,3 A, durak süresi ${fmt(DG_S, 1)} s, duraklar arası ortalama 60 m, hız ${fmt(DG_V, 1)} m/s. 1300 mAh pilin %70’i kullanılacak. Bir turda en çok kaç durak gezilir? (Eve dönüşü bir ara yol daha say.)`, steps: [`Kullanılabilir: 910 mAh = 910 · 3,6 = 3276 A·s → ${fmt(3276 / 6.3, 0)} s uçuş.`, `Bir ara yol: 60 / ${fmt(DG_V, 1)} = ${fmt(60 / DG_V, 1)} s. Durak ile birlikte ${fmt(60 / DG_V + DG_S, 1)} s.`, `Eve dönüşü çıkar: ${fmt(520 - 60 / DG_V, 0)} s / ${fmt(60 / DG_V + DG_S, 1)} s = ${fmt((520 - 60 / DG_V) / (60 / DG_V + DG_S), 1)}.`], result: `En çok ${Math.floor((520 - 60 / DG_V) / (60 / DG_V + DG_S))} durak. Rüzgâr varsa daha az planla.`, verify: [Math.floor((520 - 60 / DG_V) / (60 / DG_V + DG_S)), 20, 0] } },
      { h: 'Görevde ve gerçekte' },
      { list: ['Uçulan yol hesaptan uzundur (108,8 m yerine 126 m): drone durakta biraz aşar ve GPS hatasıyla gezinir.', 'Gerçekte uzaklık her yöne aynı değildir. Karşıdan rüzgâr gidişi uzatır; yasak bölgelerin çevresinden dolaşılır. O zaman iki durak arası için kuş uçuşu değil, bulunan yolun uzunluğu kullanılır (21.10).', 'Siparişlerin teslim saati olabilir. En kısa tur bir müşteriyi geç bırakıyorsa kısalık işe yaramaz; saat sınırı hesaba ek koşul olarak girer.', 'Yüzlerce duraklı problemler için 2-opt’u temel alıp yerel en iyiden çıkmayı da deneyen hazır kütüphaneler kullanılır.'] },
      { recap: ['n durağın n! sırası vardır; 15 durakta hepsini denemek günler sürer.', 'En yakın komşu hızlı ve açgözlüdür: geride bıraktığı durak turu uzatır.', 'Kesişen iki yol açılınca tur mutlaka kısalır; 2-opt bunu parçayı ters çevirerek yapar.', '2-opt yerel en iyide durabilir: 7 durakta beş kümeden birinde en kısayı bulamaz.', `T = L/v + n·t_durak. Bu görevde sürenin %${fmt((700 * DG_S) / DGO.ornek.t, 0)}’u duraklardadır.`, 'Pil süreyi ve kütleyi sayar: yükü erken bırak, dönüş payını koru.'] },
      { check: [{ q: 'Bir turda ev → A → B → C → ev sırası var. Ters yönde gezersen uzunluk değişir mi? Pil?', a: 'Uzunluk değişmez. Paketler ağırsa pil değişebilir: hangi yönde yük daha erken azalıyorsa o yön ucuzdur.' }, { q: 'Kesişmesi olmayan bir tur kesinlikle en kısa mıdır?', a: 'Hayır. Kesişen tur kesinlikle en kısa değildir, ama kesişmeyen turların da birbirinden uzunu kısası vardır.' }, { q: '`tur[]` yerine `x[]` ve `y[]` dizilerini karıştırsaydın ne sorun çıkardı?', a: 'Hangi numaranın hangi kapı olduğu kaybolurdu; `teslimEt()` yine çalışırdı ama hangi siparişin nereye gittiğini yazamazdın.' }, { q: 'Hızı 5 m/s’den 10 m/s’ye çıkarsan görev süresi yarıya iner mi?', a: `Hayır. Yalnız L/v bölümü (≈ ${fmt(DGO.ornek.yol / DG_V, 0)} s) kısalır. Duraklar arası kısa olduğundan drone 10 m/s’ye ulaşamadan frene basar; duraklarda geçen süre ise hiç değişmez.` }, { q: '8 durakta 2-opt kaç parça çevirme dener (bir tam geçişte)?', a: 'i < j olan bütün çiftler: 8 · 7 / 2 = 28. Bütün sıralar ise 40 320’dir.' }] },
    ],
  'l21-egri': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Gece gösterilerinde yüzlerce drone gökyüzüne bir atı koşturur. Lazer kesici bir harfin kenarını, robot kol bir kaynak dikişini izler, animasyonda kamera kahramanın çevresinde süzülür. Hepsi aynı işi yapar: bir eğriyi formülle tarif et, sonra o eğrinin üstünde istediğin hızla yürü. Eğriyi yazmak kolay bölümdür. Hız unutulursa makine bazı yerlerde yetişemez, bazı yerlerde bekler.' },
      { h: 'Parametrik eğri nedir?' },
      { p: 'Bir kalbi `h = f(x)` diye yazamazsın: aynı x’te hem üst hem alt kenar vardır. Bunun yerine iki koordinat da ortak bir üçüncü sayıya bağlanır. Bu sayıya **parametre** denir; burada adı u.' },
      { formula: 'x(u) = 0,32 · 16 · sin³u &nbsp;&nbsp; h(u) = 10 + 0,32 · (13·cos u − 5·cos 2u − 2·cos 3u − cos 4u)', where: 'u 0’dan 2π’ye giderken nokta kalbin çevresini bir kez dolaşır. 0,32 büyüklüğü, 10 orta yüksekliği belirler (metre).' },
      { p: 'u bir cadde üzerindeki kapı numarası gibidir: nerede olduğunu söyler, oraya kaçta varacağını söylemez. Üstelik bu caddede kapı numaraları eşit aralıklı değildir. Aşağıdaki iki kalbin üstünde de 32 nokta var.' },
      { fig: kalpFig, caption: 'Solda u eşit adımlarla artıyor: noktalar uçlarda sıkışıyor, yanlarda seyrekleşiyor. Sağda noktalar eşit yolla dizildi.' },
      { h: 'Hız = türev × parametrenin hızı' },
      { p: 'u küçücük bir Δu kadar artsın. Nokta yatayda Δx, düşeyde Δh kayar; alınan yol Pisagor’dan √(Δx² + Δh²) olur. Bunu Δu’ya bölersen “u bir birim artınca kaç metre gidilir?” sorusunun cevabını bulursun. Δu çok küçükken bu oran, eğrinin **türevinin büyüklüğüdür** ve |r′(u)| diye yazılır. Saniyedeki yol, yani hız, iki oranın çarpımıdır:' },
      { formula: 'v = |r′(u)| · du/dt &nbsp;&nbsp; öyleyse &nbsp;&nbsp; du/dt = v / |r′(u)|', where: '|r′(u)|: u başına yol (m), du/dt: u’nun saniyede ne kadar arttığı' },
      { fig: kalpHizFig, caption: `Kalpte u başına yol. En büyük değer ${fmt(KALP_MAX.ds, 1)} m (yanların alt yarısı); üstteki çentikte (u = 0) ve alt uçta (u = π) sıfır.` },
      { p: `İlk adımda u her 0,05 saniyede 0,02 arttı: du/dt = 0,4. En hızlı yerde hedef ${fmt(KALP_MAX.ds, 1)} · 0,4 = ${fmt(KALP_MAX.ds * 0.4, 1)} m/s ile kaçar. Kodun hız sınırı ise 2 m/s’dir. Drone geride kaldı ve köşeleri kesti: ortalama sapma ${fmt(GS.sabitDu.sapma)} m, çizilen pay %${GS.sabitDu.cizilen}.` },
      { h: 'Kod: türevi ölç, adımı ayarla' },
      { code: `float x = egriX(u), h = egriH(u);
float dx = egriX(u + 0.01) - x, dh = egriH(u + 0.01) - h;
float ds = sqrt(dx * dx + dh * dh) / 0.01;   // |r'(u)|
u += HIZ * 0.05 / max(ds, 0.6);              // bu turun adımı
yonel(egriX(u), DUZLEM, egriH(u));
bekle(50);` },
      { list: ['`dx`, `dh`: u’yu 0,01 artırınca noktanın kaydığı miktar. Türevi kâğıtta almak yerine bilgisayara ölçtürürüz; buna **sayısal türev** denir.', '`ds`: kaymanın boyu / 0,01. Birimi, u başına metre.', '`HIZ * 0.05`: bu 50 ms’lik turda gidilmesi gereken yol. `ds`’ye bölününce u’nun artması gereken miktar çıkar.', '`max(ds, 0.6)`: uçlarda ds sıfıra iner. Alt sınır olmasaydı bölüm çok büyür, u ileri sıçrar ve kalbin bir parçası atlanırdı. Bedeli, uçların yakınında drone’un biraz yavaşlamasıdır.', '`0.05` ile `bekle(50)` aynı süredir. Birini değiştirirsen ötekini de değiştir, yoksa hız planı bozulur.'] },
      { p: `Kalbin çevresi ${fmt(KALP_L, 1)} m’dir. 1,1 m/s ile ışık ${fmt(KALP_L / 1.1, 1)} s yanmalı; ölçülen ${fmt(GS.ornek.isik, 1)} s.` },
      { h: 'Sınır nerede?' },
      { p: `HIZ’ı büyütünce süre kısalır, ama 1,7’de çizim bozulur (sapma ${fmt(GS.hizli.sapma)} m). Drone yatayda bundan çok hızlı uçabilir. Sınır düşeydedir: uçuş kartı en çok 1,2 m/s ile alçalır, 1,5 m/s ile yükselir. Hızlı alçalan drone kendi pervanelerinin karıştırdığı havaya girer ve sallanır; sınır bunu önlemek için vardır.` },
      { p: 'Yol yatayla θ açısı yapıyorsa düşey hız v · sin θ’dır. Bu, düşey sınırı geçmemelidir. Yatay bölümde ise başka bir sınır seçeriz, örneğin 2 m/s. Her noktada ikisinden küçüğü geçerlidir:' },
      { formula: 'v(u) = min( 2 ; 1,2 / |sin θ| ) &nbsp;&nbsp; |sin θ| = |Δh| / √(Δx² + Δh²)', where: '1,2 m/s: iki düşey sınırdan küçüğü. Böylece aynı plan hem inişte hem çıkışta güvenlidir.' },
      { fig: kalpPlanFig, caption: 'Yol boyunca izin verilen hız. Dik yanlarda 1,2 m/s, tepelerde ve alt uca inen eğik bölümde daha yüksek. Kesikli çizgi örnek kodun sabit hızıdır.' },
      { p: `Süre, her küçük parçanın yolunu oradaki hıza bölüp toplayarak bulunur. Bu plan için toplam ${fmt(KALP_T, 1)} s çıkar; simülasyonda ışık ${fmt(GS.coz.isik, 1)} s yandı. Işık süresi örnek koda göre %${fmt((1 - GS.coz.isik / GS.ornek.isik) * 100, 0)} kısaldı, sapma ise ${fmt(GS.coz.sapma)} m’de kaldı.` },
      { box: 'mistake', text: '“u’yu saniye gibi kullanırım.” `u = millis() / 1000.0` yazarsan hız, eğrinin o noktasında |r′(u)| neyse o olur. Çemberde sorun çıkmaz, çünkü orada |r′| her yerde aynıdır; başka eğriye geçince bozulur.' },
      { box: 'mistake', text: 'Sınırı ortalama hızla denetlemek. Kalbi 24 saniyede dolaşmak ortalama 1,4 m/s demektir ve masum görünür. Dik yanda aynı hız, alçalma sınırının üstündedir. Sınır her noktada ayrı denetlenir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: çember', q: `Drone ${CX.r} m yarıçaplı bir çemberi ${CX.v} m/s ile çizecek: x = 3·cos u, h = 10 + 3·sin u. du/dt ne olmalı, tur kaç saniye sürer? Bu hızda düşey sınır (1,2 m/s) aşılır mı?`, steps: [`|r′(u)| = √((3·sin u)² + (3·cos u)²) = 3. Her yerde aynı.`, `du/dt = ${CX.v} / ${CX.r} = ${fmt(CX.v / CX.r)} /s. Tur 2π / ${fmt(CX.v / CX.r)} = ${fmt((2 * Math.PI * CX.r) / CX.v, 1)} s.`, 'Çemberin en sağında ve en solunda yol diktir: düşey hız 2 m/s olur, 1,2’yi aşar.'], result: `du/dt = ${fmt(CX.v / CX.r)}; tur ${fmt((2 * Math.PI * CX.r) / CX.v, 1)} s; dik yerlerde düşey sınır aşılır, orada yavaşlamak gerekir.`, verify: [(2 * Math.PI * CX.r) / CX.v, 9.425, 0.001] } },
      { example: { title: 'Örnek 2: kalbin bir noktasında', q: `u = 2’de kod dx = ${fmt(E2.dx, 4)} m ve dh = ${fmt(E2.dh, 4)} m buluyor (Δu = 0,01). |r′|, |sin θ|, izin verilen hız ve bu turdaki u adımı nedir?`, given: ['döngü 0,05 s', 'sınırlar 2 ve 1,2 m/s'], steps: [`|r′| = √(${fmt(-E2.dx, 4)}² + ${fmt(-E2.dh, 4)}²) / 0,01 = ${fmt(E2.ds, 1)} m.`, `|sin θ| = ${fmt(-E2.dh, 4)} / ${fmt(E2.ds * 0.01, 4)} = ${fmt(E2.dik)}.`, `v = min(2 ; 1,2 / ${fmt(E2.dik)}) = ${fmt(E2.v)} m/s.`, `Δu = ${fmt(E2.v)} · 0,05 / ${fmt(E2.ds, 1)} = ${fmt((E2.v * 0.05) / E2.ds, 3)}.`], result: `v ≈ ${fmt(E2.v, 1)} m/s, Δu ≈ ${fmt((E2.v * 0.05) / E2.ds, 3)}. İlk adımdaki sabit 0,02’nin yarısı kadar.`, verify: [E2.v, Math.min(2, 1.2 / (Math.abs(kalpD(2.005)[1]) / kalpDs(2.005))), 0.002] } },
      { example: { title: 'Örnek 3: elips', q: `Elips: x = ${LX.a}·cos u, h = 10 + ${LX.b}·sin u. Drone tam tepede (u = π/2) ve tam yanda (u = 0). İki noktada |r′| nedir? Eğri üstünde sabit ${fmt(LX.v, 1)} m/s için du/dt kaç olmalı?`, steps: ['x′ = −5·sin u, h′ = 3·cos u.', `Tepede: |r′| = 5, du/dt = ${fmt(LX.v, 1)} / 5 = ${fmt(LX.v / LX.a)}.`, `Yanda: |r′| = 3, du/dt = ${fmt(LX.v, 1)} / 3 = ${fmt(LX.v / LX.b)}.`], result: `Tepede ${fmt(LX.v / LX.a)}, yanda ${fmt(LX.v / LX.b)}. u sabit hızla artsaydı drone tepede yandakinden 5/3 kat hızlı giderdi.`, verify: [LX.v / LX.b / (LX.v / LX.a), 5 / 3, 0.0001] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Görevde kare yalnız ışığın geçtiği yeri sayar. Gerçek uzun pozlamada parlaklık da vardır: drone yavaşsa o noktaya daha çok ışık düşer. Sabit hız, eşit parlak çizgi demektir. Değişken hızda LED’in parlaklığı hızla birlikte artırılır.', 'Simülatörde RTK açıktır: konum hatası birkaç santimetredir. Normal GPS ile metre düzeyindeki hata kalbi tanınmaz hâle getirir.', 'Drone hedefin biraz gerisinden gelir ve keskin uçları yuvarlar. Keskin köşede yön bir anda değişir, bu sonsuz ivme ister. Gösterilerde köşede durulur ya da köşe yumuşatılır.', 'Çok drone’lu gösteride her birinin yolu ayrı hesaplanır ve herhangi iki yol arasındaki uzaklık her an denetlenir. Uçuşlar izinle, seyircinin üstünden geçmeden yapılır.'] },
      { recap: ['Parametrik eğri: x(u) ve h(u). u adrestir, zaman değildir.', 'v = |r′(u)| · du/dt. Sabit hız için u’yu v/|r′| hızıyla artır.', 'Türevi kodda küçük bir adımla ölç: iki nokta arası yol / Δu.', 'Türev sıfıra inen uçlarda bölmeyi alt sınırla koru.', 'İzin verilen hız her noktada ayrı bulunur: min(v_yatay ; v_düşey / |sin θ|).'] },
      { check: [{ q: 'Kalbi iki kat büyük çizersen (OLCEK = 0,64) sabit 1,1 m/s ile ışık kaç saniye yanar?', a: `Bütün uzunluklar iki katına çıkar: çevre ${fmt(2 * KALP_L, 1)} m, süre ${fmt((2 * KALP_L) / 1.1, 0)} s. Kodun geri kalanı değişmez, çünkü ds de iki katına çıkar.` }, { q: 'Kodda `bekle(50)` yerine `bekle(100)` yazarsan ve başka bir şeyi değiştirmezsen hız ne olur?', a: 'Yarıya iner. Kod her turda 0,055 m’lik adım atar, ama turlar iki kat uzun sürer.' }, { q: 'Yolun yatay olduğu yerde |sin θ| = 0. Kodda neden `max(dikey, 0.01)` var?', a: 'Sıfıra bölmeyi önlemek için. 1,2 / 0,01 = 120 çıkar, `min` bunu 2’ye indirir.' }, { q: 'Drone eğrinin üstünde sabit hızla gidiyor. İvmesi sıfır mıdır?', a: 'Hayır. Hızın büyüklüğü sabit, yönü değişiyor. Eğrinin keskin yerinde merkezcil ivme v²/R büyür.' }, { q: 'Uzun pozlamalı fotoğrafta çizginin bir bölümü daha parlak çıktı. Orada drone hızlı mıydı, yavaş mı?', a: 'Yavaştı. Aynı noktada daha uzun kalınca kamera oraya daha çok ışık toplar.' }] },
    ],
  'l21-gpssiz': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Deprem sonrası bir binanın içine, bir maden galerisine, bir köprünün altına ya da bir depo koridoruna drone gönderirsin. GPS uyduları buraları görmez. Telefonun da tünelde mavi noktayı kaybeder. Drone buna rağmen çarpmadan ilerlemek zorundadır: elinde yalnız kendi hızı ve çevresindeki duvarlar vardır.' },
      { h: 'Konum komutu ve hız komutu' },
      { p: 'GPS alıcısı yerini bulmak için en az **dört uydu** görmelidir. Dar bir kanyonda gökyüzünün ince bir şeridi açıktır; ayrıca sinyaller kayalardan yansıyarak yanlış uzaklık verir. Bu görevde `git()`, `konumX()` ve `eveDon()` bu yüzden kapalıdır.' },
      { table: { head: ['Soru', '`git(x, y, h)`', '`hizVer(ileri, sağ, yukarı, dönüş)`'], rows: [['Ne ister?', '“şu noktaya var”', '“şu hızla şu yöne git”'], ['Neye ihtiyaç duyar?', 'konuma (GPS)', 'hıza (optik akış, ivmeölçer)'], ['Program bekler mi?', 'varana kadar bekler', 'beklemez, hemen sonraki satıra geçer'], ['Kod durursa?', 'drone hedefte asılı kalır', 'drone son hızla gitmeyi sürdürür']] } },
      { p: '**Optik akış sensörü** yere bakan küçük bir kameradır: zemindeki desenin kaç piksel kaydığını sayar ve yükseklikle çarpıp hızı bulur. Bilgisayar faresi masada aynı işi yapar.' },
      { h: 'Hız hatası birikir' },
      { p: `Hız ölçümü hiçbir zaman kusursuz değildir. Kanyonda \`hizVer(0, 0, 0, 0)\` komutuyla bekleyen drone saniyede **${fmt(KN.kayma)} m** yana kaydı. Uçuş kartı “hızım sıfır” sanıyordu. Konum hatası, hız hatasının zamanla toplanmasıdır:` },
      { formula: 'konum hatası = hız hatası × süre', where: `${fmt(KN.kayma)} m/s ile 15 saniyede ${fmt(KN.kayma * 15, 1)} m. Kanyonun yarı genişliği 2,5 m’dir.` },
      { p: 'Çare, çevreye bakmaktır. Yan duvarlara olan uzaklık, drone’un ortadan ne kadar kaydığını her ölçümde **yeniden** söyler. Ortadan uzaklığa e diyelim ve ona orantılı bir geri dönüş hızı verelim: yan = K · e. Drone ortaya yaklaştıkça komut küçülür. Komut, kayma hızına eşit olunca drone durur:' },
      { formula: 'K · e = hız hatası &nbsp;&nbsp; → &nbsp;&nbsp; e_kalan = hız hatası / K', where: 'K_YAN’ın birimi 1/s’dir: her metre kayma için saniyede K metre geri dön.' },
      { fig: kaymaFig, caption: `Hız hatası ${fmt(KN.kayma)} m/s sabitken ortadan uzaklık. Düzeltme yoksa çizgi durmadan yükselir; düzeltme varsa bir değerde durur.` },
      { table: { head: ['K_YAN (1/s)', `hesap: ${fmt(KN.kayma)} / K`, 'simülatörde 10 s sonra'], rows: Object.entries(KN.artik).sort((a, b) => a[0] - b[0]).map(([k, v]) => [fmt(Number(k), 1), `${fmt(KN.kayma / k)} m`, `${fmt(v)} m`]) } },
      { p: 'Ölçülen değerler hesaptan küçüktür, çünkü simülatörde hız hatası sabit durmaz, zamanla azalıp artar. Eğilim aynıdır: K dört kat büyüyünce kalan uzaklık küçülür. K’yi sınırsız büyütemezsin; tepki gecikmesi yüzünden drone ortanın iki yanında sallanmaya başlar.' },
      { h: 'Beş ışın, üç karar' },
      { fig: kanyonFig.svg, caption: `Virajın başında drone (kırmızı) ve beş ölçüm. Sol çapraz ${fmt(kanyonFig.r[-40], 1)} m, sağ çapraz ${fmt(kanyonFig.r[40], 1)} m: kanyon sola kıvrılıyor.` },
      { p: `Yan ışınlar **şu anki yeri**, 40° çapraz ışınlar **biraz ilerisini** gösterir. Düz bölümde ortadaysan iki çapraz eşittir: 2,5 / sin 40° = ${fmt(cap40(0).sag, 1)} m. Burnun kanyona göre dönükse biri uzar, öteki kısalır. Drone, uzun olan tarafa döner ve burnu kanyonla hizalanır.` },
      { h: 'Hızı görüş belirler' },
      { p: 'Sıfır hız komutu verildiğinde drone hemen durmaz. Önce komutu işler ve geriye yatar; bu sürede hızı neredeyse değişmez. Sonra sabit bir ivmeyle yavaşlar:' },
      { formula: 'd = v · t_g + v² / (2 · a)', where: `t_g: tepki gecikmesi, simülatörde ${fmt(DUR21.gec)} s; a: yavaşlama ivmesi, ${fmt(DUR21.a, 1)} m/s²` },
      { fig: frenFig, caption: 'Duruş yolu: çizgi formül, noktalar simülatör ölçümü. Hız iki katına çıkınca yol iki kattan fazla uzar.' },
      { p: `Sensör 4 m görür. 4 m/s’de duruş yolu ${fmt(durus21(4), 1)} m’dir: duvarı gördüğün anda bile durman mümkün değildir. Simülatörde \`ILERI = 4\` gerçekten çarpar. Duruş yolunun görüşe eşit olduğu hız ${fmt(vGorus(4), 1)} m/s’dir ve bunda hiç pay yoktur.` },
      { h: 'Kod: ana döngü' },
      { code: `float sag = mesafeYon(90), sol = mesafeYon(-90);
float capSag = mesafeYon(40), capSol = mesafeYon(-40);
float on = onMesafe();
float yan = K_YAN * (sag - sol) / 2;
float don = K_DON * (capSag - capSol);
float v = constrain(sqrt(2 * 1.5 * max(on - 2.0, 0.0)), 0.8, 2.6);
hizVer(v, constrain(yan, -0.8, 0.8), 0, constrain(don, -70, 70));
bekle(50);` },
      { list: ['`(sag - sol) / 2`: ortadan uzaklık. Sağ uzaklık büyükse sola kaymışsındır; sonuç artıdır ve sağa komut verir.', '`K_DON * (capSag - capSol)`: K_DON’un birimi, metre fark başına saniyede derecedir. 0,5 m fark → 11 °/s.', '`max(on - 2.0, 0.0)`: önündeki boşluktan 2 m’yi pay olarak ayır. Kalan eksiyse 0 say, çünkü eksi sayının karekökü yoktur.', '`sqrt(2 * 1.5 * …)`: v² = 2·a·d bağıntısından hız. 1,5 m/s² ölçülen 2,4’ten bilerek küçüktür; hesapta olmayan gecikmeyi de karşılar.', '`constrain(…, 0.8, 2.6)`: alt sınır virajda durup kalmayı önler, üst sınır dönüşe yetişecek kadar yavaş tutar.', '`bekle(50)`: döngü saniyede 20 kez yeni komut verir. Bu döngü durursa drone son komutla uçar, o yüzden içinde uzun bekleme olmamalıdır.'] },
      { p: `Örnek kod kanyonu ${fmt(KN.ornek.t, 1)} s’de geçti. Hızı görüşe bağlayınca süre ${fmt(KN.coz.t, 1)} s oldu, duvara en yakın uzaklık ${fmt(KN.ornek.yakin, 1)} m’den ${fmt(KN.coz.yakin, 1)} m’ye indi. Sabit 3 m/s daha da hızlıdır (${fmt(KN.hizli[3].t, 1)} s), ama duvara ${fmt(KN.hizli[3].yakin, 1)} m yaklaşır.` },
      { box: 'mistake', text: '“Hız komutu sıfır, demek ki asılı kalır.” Sıfır hız yalnız ölçülen hızı sıfırlar; gerçek konum yavaşça kayar. Uzun beklemede de duvarı ölçüp düzeltmeyi sürdür.' },
      { box: 'mistake', text: 'İşareti ters yazmak: `(sol - sag)`. Drone yakın duvara doğru itilir. Yeni bir kontrol kodunu denerken önce işareti sına: drone’u elle bir yana yakın koy, komutun öteki yanı gösterdiğini Serial’de gör.' },
      { box: 'mistake', text: '4 m okumayı “duvar 4 m’de” sanmak. Sensör menzilinde hiçbir şey görmezse de 4 döndürür. 4, “en az 4 m boş” demektir. Örnek kod çıkışı bu yüzden altı ardışık okumayla doğrular.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: birikme', q: 'Bir drone maden galerisinde yalnız optik akışla 40 m ilerliyor. Hızı 2 m/s, hız ölçümünün hatası %3. Galerinin sonunda konum hatası kaç metredir? Yan duvarlar görülmüyor ve yana 0,05 m/s hata varsa yana kayma ne olur?', steps: ['Süre: 40 / 2 = 20 s.', 'İleri hata: 2 · 0,03 = 0,06 m/s; 0,06 · 20 = 1,2 m.', 'Yana: 0,05 · 20 = 1,0 m.'], result: 'İleride 1,2 m, yanda 1,0 m. Süre uzadıkça ikisi de büyür.', verify: [40 * 0.03, 1.2, 1e-9] } },
      { example: { title: 'Örnek 2: burun 10° sola dönük', q: 'Düz bölümde drone ortada, ama burnu kanyona göre 10° sola dönük. Yarı genişlik 2,5 m, menzil 4 m, K_DON = 22. Çapraz ölçümler ve dönüş komutu nedir?', steps: [`Sağ çapraz duvarla 40 − 10 = 30° yapar: 2,5 / sin 30° = 5,0 m. Menzil 4 m olduğundan okunan 4,0 m.`, `Sol çapraz 50° yapar: 2,5 / sin 50° = ${fmt(C10.sol)} m.`, `Fark 4,0 − ${fmt(C10.sol)} = ${fmt(C10.sag - C10.sol)} m; dönüş = 22 · ${fmt(C10.sag - C10.sol)} = ${fmt(22 * (C10.sag - C10.sol), 0)} °/s sağa.`], result: `${fmt(22 * (C10.sag - C10.sol), 0)} °/s sağa döner: burun yarım saniye kadar içinde kanyonla hizalanır.`, verify: [22 * (C10.sag - C10.sol), 16.2, 0.1] } },
      { example: { title: 'Örnek 3: menzil kısalınca', q: `Tozlu bir galeride sensör yalnız 2,5 m görüyor. Tepki gecikmesi 0,45 s, yavaşlama 2,4 m/s². Duruş yolunun görüşe eşit olduğu hız nedir?`, steps: ['v · 0,45 + v² / 4,8 = 2,5 → v² + 2,16·v − 12 = 0.', `v = (−2,16 + √(2,16² + 48)) / 2 = ${fmt(vGorus(2.5))} m/s.`], result: `${fmt(vGorus(2.5), 1)} m/s. Pay bırakmak için bunun epey altında, örneğin 1,5 m/s ile uçulur.`, verify: [vGorus(2.5), (-2.16 + Math.sqrt(2.16 ** 2 + 48)) / 2, 1e-6] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Buradaki ışınlar tek bir çizgidir ve her yöne aynı anda ölçer. Gerçekte bu iş için birkaç ToF sensörü ya da dönen bir **LIDAR** gerekir. Ucuz ToF sensörlerinin ışını bir koni gibi açılır; koninin içindeki en yakın yüzeyi verir.', 'Cam, siyah kumaş ve parlak yüzeyler ışığı geri göndermez. Toz ve duman menzili kısaltır. Kod “ölçüm yok” durumunu “yol açık” sanmamalıdır.', 'Optik akış desen ister. Karlı ya da karanlık zeminde hız ölçümü bozulur ve kayma büyür.', 'Duvara yakın uçarken pervanenin havası duvardan geri döner ve drone’u kendine çeker. Dar yerde pervane koruyucu takılır.', 'Gelişmiş drone’lar kamera ve LIDAR ile çevrenin haritasını çıkarırken aynı haritada kendi yerini de bulur. Buna **SLAM** denir.'] },
      { recap: ['`hizVer` yeni komuta kadar sürer; döngü sık ve kesintisiz çalışmalıdır.', 'Hız hatası konumda birikir. Duvar ölçümü birikmeyi durdurur.', 'Orantılı düzeltmeden sonra kalan uzaklık: hız hatası / K.', 'Yanlar yeri, çaprazlar yönü, ön ışın hızı belirler.', 'Duruş yolu görüş mesafesinden kısa olmalı: v = √(2·a·(görüş − pay)).'] },
      { check: [{ q: 'K_YAN 0,3 iken hız hatası 0,12 m/s. Drone ortadan ne kadar uzakta durur?', a: '0,12 / 0,3 = 0,4 m.' }, { q: 'Hız 1,5 m/s’den 3 m/s’ye çıkınca duruş yolu kaç kat artar?', a: `${fmt(durus21(1.5))} m’den ${fmt(durus21(3))} m’ye: ${fmt(durus21(3) / durus21(1.5), 1)} kat. Gecikme bölümü iki, fren bölümü dört katına çıkar.` }, { q: 'Kod neden iki yan da boş göründüğünde hemen “çıktım” demiyor?', a: 'Virajda ya da kayanın yarığında tek bir ışın bir an boşa bakabilir. Altı ardışık okuma (0,3 s) bu yanılmayı eler.' }, { q: 'Kanyonun çıkışında 4,5 m düz gitmek istiyorsun, konum yok. Nasıl yaparsın?', a: 'Hız · süre ile: 1,5 m/s’yi 3 saniye ver. Hız hatası ve hızlanma süresi yüzünden varış birkaç desimetre kayar.' }, { q: '`K_YAN` çok büyük seçilirse ne olur?', a: 'Tepki gecikmesi yüzünden komut geç kalır; drone ortayı geçer, geri döner ve salınır.' }] },
    ],
  'l21-kural': [
      { box: 'warn', title: 'Kurallar değişir', text: 'Bu derste geçen kurallar 2026’nın ikinci yarısında yayımlanan haber ve rehberlerden özetlendi. Uçmadan önce **SHGM’nin güncel talimatını** ve **İHATTYS haritasını** kendin kontrol et. Bu ders hukuki bir belge yerine geçmez.' },
      { h: 'Neden önemli?' },
      { p: 'Drone, içinde dört dönen bıçak ve yanıcı bir pil taşıyan, birkaç yüz gramlık bir cisimdir. Yerdeyken zararsızdır; havadayken altındaki herkes için bir risktir. İyi pilot, “bir şey bozulursa ne olur?” sorusunun cevabını kalkıştan **önce** bilir. Bu soruların çoğu fizikle cevaplanır.' },
      { h: 'Düşen drone: hız ve enerji' },
      { p: 'Motorlar durursa drone düşer. Hava olmasaydı, h metre düştükten sonraki hızı enerji korunumundan bulurduk: m·g·h = ½·m·v².' },
      { formula: 'v = √(2 · g · h) &nbsp;&nbsp; E = ½ · m · v²', where: `120 m için: √(2 · 9,81 · 120) = ${fmt(Math.sqrt(2 * G0 * 120), 1)} m/s, yani ${fmt(Math.sqrt(2 * G0 * 120) * 3.6, 0)} km/h` },
      { p: 'Gerçekte hava direnci vardır ve hızın karesiyle büyür. Bir süre sonra direnç ağırlığa eşit olur, drone artık hızlanmaz. Bu hıza **son hız** denir:' },
      { formula: 'v_son = √( 2·m·g / (ρ·C_d·A) ) &nbsp;&nbsp; v(h) = v_son · √(1 − e^(−2·g·h / v_son²))', where: `ρ: hava yoğunluğu, 1,225 kg/m³; C_d·A: sürükleme alanı. 5" drone: m = 0,56 kg, C_d·A = 0,032 m² → v_son = ${fmt(vSon21(F5), 1)} m/s` },
      { fig: dususFig, caption: 'Çarpma hızı. Noktalar simülatörde motorlar kapatılarak ölçüldü. Geniş gövdeli F450 daha ağır olduğu hâlde daha yavaş düşer.' },
      { table: { head: ['Drone', 'kütle', '10 m’den', '120 m’den', '120 m’de enerji'], rows: [['5" Freestyle', DUS21.fs5], ['F450', DUS21.f450], ['Yük altıgeni', DUS21.hex]].map(([ad, d]) => [ad, `${fmt(d.m)} kg`, `${fmt(vDus21(d, 10), 1)} m/s`, `${fmt(vDus21(d, 120), 1)} m/s`, `${fmt(ENERJI(d.m, vDus21(d, 120)), 0)} J`]) } },
      { p: `Tablodan iki sonuç çıkar. Birincisi: 10 metre bile “alçak” değildir; hızın büyük bölümü ilk 20 metrede kazanılır. İkincisi: enerji kütleyle büyür. 2,3 kg’lık altıgen, yerde ${fmt(ENERJI(DUS21.hex.m, vDus21(DUS21.hex, 120)) / ENERJI(F5.m, vDus21(F5, 120)), 1)} kat fazla enerji bırakır.` },
      { p: `Düşen drone tam altına da düşmez. 120 m’den düşüş ${fmt(tDus(F5, 120), 1)} saniye sürer; drone bu sürede ilk hızının bir bölümünü korur, rüzgâr da sürükler. Bu yüzden yalnız altta değil, **çevrede** de insan bulunmamalıdır.` },
      { h: 'Gözünle ne kadar uzağı görürsün?' },
      { p: 'Drone’u gözle izlemek (görüş hattı), çevredeki insanı, kuşu ve uçağı da görmek demektir; kamera ekranı bunu göstermez. Uzaklaşan cisim küçülür. Görünen açısı yaklaşık genişlik / uzaklıktır. Göz en iyi durumda **1 yay dakikalık** (1′, derecenin altmışta biri) ayrıntıyı seçer.' },
      { formula: 'açı (′) = (genişlik / uzaklık) · 3438', where: '3438: bir radyandaki yay dakikası. Örnek: 0,35 m’lik drone 400 m’de 3′ görünür.' },
      { fig: gorusFig, caption: 'Aynı 0,35 m’lik drone üç uzaklıkta. Alttaki sayı görünen açıdır. 400 m’de bir nokta görürsün, ama burnunun nereye baktığını seçemezsin.' },
      { p: 'Drone’u görmek yetmez, **yönünü** seçmek de gerekir; yoksa kumandayı ters çevirirsin. Açık renkli gövde, renkli ön kollar ve ışık bu sınırı uzatır; sis, güneşe karşı uçmak ve alacakaranlık kısaltır.' },
      { h: 'Yasak bölge ve pay' },
      { p: `Uçuşa kapalı bir alanın sınırı çizgidir, ama drone’un yolu bir şerittir. GPS metre düzeyinde yanılabilir, köşede drone taşar. Görevde \`PAY = 0\` ile plan bölgenin dışında kaldı, uçuş ${fmt(YS.pay['0.0'].ihlal, 1)} saniye içeri girdi.` },
      { table: { head: ['PAY', 'uçulan yol', 'bölgeye en yakın', 'Sonuç'], rows: Object.entries(YS.pay).sort((a, b) => a[0] - b[0]).map(([p, q]) => (q.ihlal ? [`${fmt(Number(p), 1)} m`, '—', '0 m', `Hastane bölgesine ${fmt(q.ihlal, 1)} s girildi`] : [`${fmt(Number(p), 1)} m`, `${fmt(q.yol, 1)} m`, `${fmt(q.yakin, 1)} m`, `${q.puan} puan`])) } },
      { p: 'Payı 1,5 m’den 3 m’ye çıkarmak yolu uzatmadı. 4 m’de ise iki bölge arasındaki geçit kapandı ve drone bütün bölgelerin çevresinden dolaştı. Doğru pay, hataların toplamından büyük ve gereksiz dolaştırmayacak kadar küçüktür. Gerçek drone’larda bu sınıra **geofence** (sanal çit) denir: uçuş kartı sınıra yaklaşınca durur ya da geri döner.' },
      { h: 'Dönüş payı' },
      { p: 'Drone havaya göre belli bir hızla uçar. Rüzgâr arkadansa yere göre hızlanır, karşıdansa yavaşlar. Gidişi kolaylaştıran rüzgâr dönüşü zorlaştırır:' },
      { formula: 't_dönüş = d / (v − w)', where: 'd: eve uzaklık, v: havaya göre hız, w: karşı rüzgâr. w, v’ye yaklaşırsa drone eve hiç dönemez.' },
      { p: 'Pil hesabı bu süreyle yapılır ve üstüne pay konur. Bu derslerde pilin en çok %70–80’ini planlarız: soğukta kapasite düşer, iniş için ikinci bir deneme gerekebilir ve boş pilin gerilimi bir anda çöker.' },
      { h: 'Uçuş öncesi denetim' },
      { steps: ['**Yer:** İHATTYS haritasında bölge açık mı, bildirim ya da izin gerekiyor mu?', '**Hava:** rüzgâr, yağmur, görüş. Rüzgâr, drone’un en yüksek hızının üçte birini geçiyorsa uçma (bu derslerde kullandığımız sınır).', '**Gövde:** pervanelerde çatlak, gevşek vida, sallanan kol var mı? Pervaneler doğru yönde mi?', '**Pil:** dolu mu, şişmiş mi, kayışı sıkı mı? Şişmiş pil kullanılmaz.', '**Konum:** uydu sayısı yeterli mi, ev noktası doğru kaydedildi mi, eve dönüş yüksekliği ağaçların üstünde mi?', '**Çevre:** altta ve çevrede insan, hayvan, tel var mı? Biri yaklaşırsa ne yapacaksın?', '**Kalkıştan sonra:** 2 m’de on saniye asılı kal, dört yönü dene, sonra uzaklaş.'] },
      { p: 'Listenin ölçülebilir bölümünü drone’un kendisi de denetleyebilir:' },
      { code: `bool ucusaHazir() {
  float rx = ruzgarX(), ry = ruzgarY();
  if (pil() < EN_AZ_PIL) return false;
  if (sqrt(rx * rx + ry * ry) > EN_COK_RUZGAR) return false;
  return true;
}

if (!ucusaHazir()) { Serial.println("KALKMA"); return; }` },
      { list: ['`bool`: işlev yalnız doğru ya da yanlış döndürür.', 'Her koşul tek başına ret verebilir. İlk ret bulununca `return false` ile çıkılır; `return true` satırına yalnız bütün koşullar geçince varılır.', '`sqrt(rx * rx + ry * ry)`: rüzgârın iki bileşeninden büyüklüğü. Yalnız `rx`’e bakmak kuzey rüzgârını kaçırırdı.', '`return;` setup’tan çıkar. Drone hiç kalkmaz; varsayılan davranış güvenli olandır.'] },
      { h: 'Türkiye’de kurallar: 2026 sonunda bilinenler' },
      { p: 'Türkiye’de sivil havacılığı **Sivil Havacılık Genel Müdürlüğü (SHGM)** düzenler. Aşağıdaki tablo, resmî metnin kendisinden değil, onu anlatan yayınlardan derlendi. Üçüncü sütun, bilginin ne kadar sağlam olduğunu gösterir.' },
      { table: { head: ['Konu', 'Yayınlarda anlatılan', 'Kaynak durumu'], rows: [
        ['Yeni talimat', 'SHT-İHA 30 Temmuz 2026’da yürürlüğe girdi; eski belgeler için geçiş 31 Temmuz 2027’ye kadar', 'birçok kaynak aynı'],
        ['Yetki', 'drone’un ağırlığına değil pilotun belgesine bağlı: P0 amatör, P1 ticari, P2 ileri', 'birçok kaynak aynı'],
        ['Kayıt ve bildirim', 'kayıt, bölge haritası (yeşil, turuncu, kırmızı) ve uçuş bildirimi İHATTYS üzerinden', 'birçok kaynak aynı'],
        ['Basit İHA', 'tasarımı gereği yatayda 10 m’yi, düşeyde 20 m’yi aşamayan araçlar için muafiyet', 'iki kaynak'],
        ['250 gramın altı', '“hafifse kural yok” bilgisi doğru değil; muafiyet ağırlığa göre değil', 'tek kaynak'],
        ['P0 sınırları', 'gündüz, görüş hattında, en çok 120 m', 'tek kaynak: mutlaka doğrula'],
      ] } },
      { p: 'Havalimanına ve insanlara uzaklık ile cezalar için güvenilir bir sayı bulamadığımızdan buraya yazmadık. Bunları talimattan oku.' },
      { box: 'mistake', text: '“Drone’um küçük, kural beni ilgilendirmez.” Muafiyetin ağırlığa değil tasarım sınırına bağlı olduğu yazılıyor. Oyuncak sandığın drone 10 metreden uzağa gidebiliyorsa büyük olasılıkla kapsam içindedir. Kontrol et.' },
      { box: 'mistake', text: 'Denetimi alışkanlıkla “tamam” diye geçmek. Listenin değeri, bazen “bugün uçmuyoruz” demesindedir. Bu yüzden kodun ret yolunu da sınadın.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: çarpma enerjisi', q: `F450 (0,87 kg, C_d·A = 0,09 m²) 30 m’de motorunu kaybediyor. Çarpma hızı ve enerjisi nedir? Bu enerji, 5 kg’lık bir çuvalın kaç metreden düşmesine eşittir?`, steps: [`v_son = √(2 · 0,87 · 9,81 / (1,225 · 0,09)) = ${fmt(vSon21(DUS21.f450), 1)} m/s.`, `v = ${fmt(vSon21(DUS21.f450), 1)} · √(1 − e^(−2 · 9,81 · 30 / ${fmt(vSon21(DUS21.f450), 1)}²)) = ${fmt(vDus21(DUS21.f450, 30), 1)} m/s.`, `E = 0,5 · 0,87 · ${fmt(vDus21(DUS21.f450, 30), 1)}² = ${fmt(ENERJI(0.87, vDus21(DUS21.f450, 30)), 0)} J.`, `h = E / (m·g) = ${fmt(ENERJI(0.87, vDus21(DUS21.f450, 30)), 0)} / 49,05 = ${fmt(ENERJI(0.87, vDus21(DUS21.f450, 30)) / 49.05, 1)} m.`], result: `${fmt(vDus21(DUS21.f450, 30), 1)} m/s, ${fmt(ENERJI(0.87, vDus21(DUS21.f450, 30)), 0)} J: 5 kg’lık çuvalın ${fmt(ENERJI(0.87, vDus21(DUS21.f450, 30)) / 49.05, 1)} m’den düşmesi gibi.`, verify: [vDus21(DUS21.f450, 30), YS.dusus.f450[30], 0.1] } },
      { example: { title: 'Örnek 2: ne kadar uzağa?', q: '0,35 m’lik drone’un yönünü seçebilmek için en az 6′ görünmesini istiyoruz (bizim seçimimiz). En çok kaç metre uzağa gönderebilirsin?', steps: ['açı = (0,35 / d) · 3438 = 6.', `d = 0,35 · 3438 / 6 = ${fmt((0.35 * 3438) / 6, 0)} m.`], result: `Yaklaşık 200 m. Yasal sınırdan bağımsız olarak gözünün koyduğu sınır budur.`, verify: [dakika(0.35, (0.35 * 3438) / 6), 6, 0.01] } },
      { example: { title: 'Örnek 3: dönüş kararı', q: `Drone havaya göre ${DON.v} m/s uçuyor, dönüşte ${DON.w} m/s karşı rüzgâr var. Dakikada pilin %6’sını harcıyor. ${DON.d} m uzaktayken eve %20 ile inmek istiyorsan, pil yüzde kaça inince dönmelisin?`, steps: [`Yere göre hız ${DON.v} − ${DON.w} = ${DON.v - DON.w} m/s; süre ${DON.d} / ${DON.v - DON.w} = ${fmt(DON.d / (DON.v - DON.w), 0)} s = ${fmt(DON.d / (DON.v - DON.w) / 60)} dk.`, `Harcanan: ${fmt(DON.d / (DON.v - DON.w) / 60)} · 6 = %${fmt((DON.d / (DON.v - DON.w) / 60) * 6, 0)}.`, `20 + ${fmt((DON.d / (DON.v - DON.w) / 60) * 6, 0)} = ${fmt(20 + (DON.d / (DON.v - DON.w) / 60) * 6, 0)}.`], result: `Pil %${fmt(20 + (DON.d / (DON.v - DON.w) / 60) * 6, 0)} olunca dön. Rüzgârsız havada %${fmt(20 + (DON.d / DON.v / 60) * 6, 0)} yeterdi.`, verify: [(DON.d / (DON.v - DON.w) / 60) * 6, 12.857, 0.01] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Simülatörde drone düz düşer ve sürükleme alanı sabittir. Gerçekte takla atar; çarpma hızı hesaptan biraz büyük ya da küçük çıkabilir.', 'Görevdeki yasak bölgeler haritada hazır verilir. Gerçekte bölgeler ve geçici kısıtlamalar (tören, yangın söndürme, afet) değişir; haritaya uçuş gününde bakılır.', 'Simülatördeki `ruzgarX()` drone’un bulunduğu yeri ölçer. Gerçekte yerdeki rüzgâr, 50 m yukarıdakinden çok zayıf olabilir.', 'Kod gözle görülen kusurları bilmez: çatlak pervaneyi, yaklaşan çocuğu, telin üstünü yalnız sen görürsün.'] },
      { recap: ['Hava olmasaydı v = √(2gh); gerçekte hız v_son’da durur.', 'Çarpma enerjisi ½·m·v²: kütleyle doğru orantılı.', 'Görünen açı (′) = genişlik / uzaklık · 3438. Yönünü seçemediğin drone’u kumanda edemezsin.', 'Pay = konum hatası + taşma + güvenlik.', 'Dönüş süresini karşı rüzgârla hesapla, pilden pay ayır.', 'Kuralları uçuş gününde SHGM ve İHATTYS’den doğrula.'] },
      { check: [{ q: 'Kütlesi aynı, sürükleme alanı dört kat büyük bir drone’un son hızı nasıl değişir?', a: 'Yarıya iner: v_son, alanın kareköküyle ters orantılıdır. Paraşüt bu işi yapar.' }, { q: '20 m’den düşen 5" drone için simülatör 14,5 m/s ölçtü. √(2gh) kaç verir, fark neden?', a: `${fmt(Math.sqrt(2 * G0 * 20), 1)} m/s. Aradaki enerjiyi hava direnci aldı.` }, { q: 'GPS 1,5 m yanılabiliyor, köşede drone 0,5 m taşıyor. En az pay kaç metre?', a: '2 m; üstüne bir güvenlik payı koy, örneğin 3 m.' }, { q: 'Rüzgâr 12 m/s, drone’un en yüksek hızı 12 m/s. Rüzgâr yönünde uzaklaşırsan ne olur?', a: 'Dönüşte yere göre hız sıfırdır; drone yerinde sayar ve pil biter.' }, { q: 'Arkadaşın “250 gramın altı serbest” diyor. Ne dersin?', a: 'Yayınlar, muafiyetin ağırlığa değil tasarım sınırına bağlı olduğunu yazıyor. Birlikte SHGM’nin talimatına bakmayı öner.' }] },
    ],
  'l21-mikser': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Uçakta kanatçık, dümen ve kuyruk yüzeyi vardır; her biri ayrı bir işi yapar. Dört pervaneli drone’da hareket eden hiçbir yüzey yoktur. Yükselmek, yana yatmak, ileri eğilmek ve dönmek için elindeki tek şey **dört motorun hızıdır**. Pilotun dört isteğini dört motora çeviren küçük hesaba **mikser** denir. Uçuş kartı bu hesabı saniyede yüzlerce, yeni kartlarda binlerce kez yapar.' },
      { h: 'Dört istek ve dört motor' },
      { list: ['**Gaz:** dört motor birlikte. Drone yükselir ya da alçalır.', '**Yatış** (roll): sağa ya da sola eğilme.', '**Yunuslama** (pitch): burnu aşağı ya da yukarı eğme.', '**Sapma** (yaw): düz dururken olduğu yerde dönme.'] },
      { fig: mikserFig, caption: 'Üstten bakış, kırmızı üçgen burun. Oklar pervanelerin dönüş yönü, sayılar motorların PWM değeridir. Mavi: saat yönünün tersi, turuncu: saat yönü.' },
      { p: 'Bir motoru hızlandırınca drone’un o köşesi yukarı itilir. Sağa yatmak için sol köşeler (M3, M4) kalkmalı, sağ köşeler (M1, M2) inmelidir. İleri eğilmek için arka köşeler (M2, M3) kalkar. Bunlar **kaldıraç** etkisidir: itki × motorun eksene uzaklığı.' },
      { p: 'Sapma başka türlü çalışır. Motor pervaneyi bir yöne çevirirken gövdeyi öteki yöne iter; döner sandalyede bisiklet tekerleği çevirirsen sandalyenin ters yöne dönmesi gibi. M1 ve M3 saat yönünün tersine döner. Onlar hızlanıp M2 ile M4 yavaşlarsa gövdeyi saat yönüne iten tork ağır basar: drone **sağa** döner.' },
      { h: 'Karıştırma tablosu' },
      { table: { head: ['Motor', 'Yer', 'Yatış (+ sağa)', 'Yunuslama (+ ileri)', 'Sapma (+ sağa)'], rows: ['ön sağ', 'arka sağ', 'arka sol', 'ön sol'].map((yer, i) => [`M${i + 1}`, yer, ...MXP.M[i].map((q) => (q > 0 ? '+1' : '−1'))]) } },
      { formula: 'motorᵢ = gaz + M[i][0] · yatış + M[i][1] · yunuslama + M[i][2] · sapma', where: 'M: yukarıdaki tablo. İstekler PWM birimindedir; bu devrede çubuk sonuna itilince 64 olur.' },
      { p: 'Tablonun iki güzel özelliği vardır. **Birincisi**, her sütunun toplamı sıfırdır: iki motor ne kadar hızlanırsa ikisi o kadar yavaşlar, toplam gaz değişmez. **İkincisi**, iki sütunu satır satır çarpıp toplarsan yine sıfır çıkar (yatış × yunuslama: +1, −1, +1, −1). Bu, isteklerin birbirine karışmadığını söyler: yatış istediğinde burun aşağı eğilmez.' },
      { h: 'Motor sınıra dayanınca' },
      { p: `Motor en çok 255 alabilir. En az da ${MXP.bosta} alsın istiyoruz: havada tamamen duran motorun yeniden hızlanması zaman alır. Gaz %100 iken sağa tam yatış istersen sol motorlar ${DOY.ist[3]}, sağ motorlar ${DOY.ist[0]} olmalıdır. ${DOY.ist[3]} verilemez.` },
      { fig: doyFig, caption: `Gaz ve yatış %100. Tek tek kırpınca sol–sağ farkı ${DOY.ist[3] - DOY.ist[0]}’den ${DOY.kirp[3] - DOY.kirp[0]}’e düşer. Toplu gaz kaydırılınca fark korunur.` },
      { p: `Tek tek kırpan kod yatış isteğinin yarısını siler. Doğru çözüm, dört motoru **birlikte** aşağı kaydırmaktır: toplu gaz ${DOY.gaz}’ten ${fmt(DOY.taban, 0)}’e iner, fark ${DOY.kay[3] - DOY.kay[0]} kalır. Drone bir an alçalır. Bu kabul edilir, çünkü alçalan drone toparlanır, açısını denetleyemeyen drone devrilir.` },
      { p: 'Gaz çok düşükken aynı sorun alttan yaşanır: yavaşlaması istenen motor zaten dipte olduğundan daha fazla yavaşlayamaz. O zaman bütün motorlar birlikte **yukarı** kaydırılır. Yarış drone’larındaki **airmode** budur. Simülatörün uçuş kartında ölçtük; akro modda çubuk sonuna kadar sağa itildi, 90° dönme süresi:' },
      { table: { head: ['Gaz çubuğu', 'airmode açık', 'airmode kapalı'], rows: [['dipte', 0], ['ortada', 0.5], ['sonda', 1]].map(([ad, g]) => [ad, `${fmt(OLC21.mikser.airmode[g].acik)} s`, `${fmt(OLC21.mikser.airmode[g].kapali)} s`]) } },
      { p: `Gaz ortadayken fark yoktur, çünkü hiçbir motor sınıra dayanmaz. Gaz dipteyken airmode dönüşü neredeyse iki kat hızlandırır.` },
      { h: 'Kod: pottan motora' },
      { p: 'Potun orta noktası “istek yok” demektir. `cubuk()` işlevi 0–1023 arası okumadan 512 çıkarıp 512’ye böler: potun başı −1, ortası 0, sonu +1 olur. Ortadaki %2’lik **ölü bölge** sıfır sayılır; elin tam ortaya getiremediği pot drone’u yavaşça yatırmasın diye. Sonuç `ETKI` (64) ile çarpılınca istek PWM birimine geçer.' },
      { code: `for (int i = 0; i < 4; i++) {
  fark[i] = 0;
  for (int e = 0; e < 3; e++) fark[i] += MIKS[i][e] * istek[e];
  enCok = max(enCok, fark[i]);
  enAz = min(enAz, fark[i]);
}
float olcek = 1, taban = gaz;
if (enCok - enAz > TAM - BOSTA) olcek = (TAM - BOSTA) / (enCok - enAz);
if (taban + enCok * olcek > TAM) taban = TAM - enCok * olcek;
if (taban + enAz * olcek < BOSTA) taban = BOSTA - enAz * olcek;
for (int i = 0; i < 4; i++) m[i] = gaz < 5 ? 0 : round(taban + fark[i] * olcek);` },
      { list: ['`MIKS[i][e]`: i. motorun e. isteğe verdiği işaret. İki iç içe döngü 12 çarpma yapar.', '`fark[i]`: bu motorun toplu gazdan ne kadar ayrılacağı. Gaz henüz işe karışmadı.', '`enCok`, `enAz`: dört farkın en büyüğü ve en küçüğü. Sınır denetimi için yalnız bu ikisi yeter.', '`olcek`: üç istek birden sonuna itilirse farkların kendisi 13–255 aralığına sığmaz. O zaman bütün farklar aynı oranda küçültülür; yön korunur, şiddet azalır.', '`taban`: kaydırılmış toplu gaz. İlk satır tavanı, ikinci satır tabanı korur.', '`gaz < 5 ? 0 : …`: gaz kapalıyken motorlar durur. Bu satır olmasa airmode, yerde duran drone’un motorlarını döndürürdü.'] },
      { box: 'mistake', text: 'Tabloda tek bir işareti ters yazmak. Drone o eksende hatayı düzelteceği yerde büyütür ve kalkar kalkmaz devrilir. Denetim: pervaneleri sök, her seferinde **tek** potu oynat ve hangi iki motorun hızlandığına bak.' },
      { box: 'mistake', text: 'Bu devrede `Servo` kütüphanesini de eklemek. Uno’da Servo, 9 ve 10 numaralı uçların `analogWrite` çıkışını durdurur; M1 ve M4 susar.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: üç istek birden', q: 'Gaz 120, yatış −25 (sola), yunuslama +15 (ileri), sapma −10 (sola). Dört motor kaç alır? Toplamı denetle.', steps: ['M1 = 120 + 25 − 15 − 10 = 120', 'M2 = 120 + 25 + 15 + 10 = 170', 'M3 = 120 − 25 + 15 − 10 = 100', 'M4 = 120 − 25 − 15 + 10 = 90', 'Toplam 480 = 4 · 120. Doğru.'], result: 'M1 120, M2 170, M3 100, M4 90.', verify: [mikG(120, -25, 15, -10).reduce((s, v, i) => s + v * 10 ** i, 0), 120 + 1700 + 10000 + 90000, 1e-6] } },
      { example: { title: 'Örnek 2: farkın gücü', q: `5" drone’da (kol ${fmt(QD.kol * 1000, 1)} mm, yatış atalet momenti ${fmt(QD.Ixx, 5)} kg·m²) sol motorlar 0,3 N fazla, sağ motorlar 0,3 N az itiyor. Yatış torku ve açısal ivme nedir? 0,05 saniyede dönüş hızı kaç °/s olur?`, steps: [`Motorun yatış eksenine uzaklığı: 112,5 · sin 45° = ${fmt(QD.kaldirac * 1000, 1)} mm.`, `Tork: 4 · 0,3 · ${fmt(QD.kaldirac, 4)} = ${fmt(QD.tork, 3)} N·m.`, `Açısal ivme: ${fmt(QD.tork, 3)} / ${fmt(QD.Ixx, 5)} = ${fmt(QD.a, 0)} rad/s².`, `0,05 s sonra ${fmt(QD.a * 0.05, 1)} rad/s = ${fmt(deg(QD.a * 0.05), 0)} °/s.`], result: `${fmt(QD.tork, 3)} N·m; 0,05 saniyede ${fmt(deg(QD.a * 0.05), 0)} °/s. Her motorda 30 gramlık bir fark yeter.`, verify: [deg(QD.a * 0.05), 256, 2] } },
      { example: { title: 'Örnek 3: sapma neden zayıf?', q: `Aynı pervanede motorun gövdeye verdiği dönme torku, itkinin ${fmt(QD.qt * 1000, 1)} mm katıdır (N·m = m · N). Aynı 0,3 N’luk farkla sapma torku ne olur, yatış torkunun kaçta kaçıdır?`, steps: [`Sapma torku: 4 · 0,3 · ${fmt(QD.qt, 4)} = ${fmt(4 * QD.dT * QD.qt, 4)} N·m.`, `Oran: ${fmt(QD.tork, 3)} / ${fmt(4 * QD.dT * QD.qt, 4)} = ${fmt(QD.kaldirac / QD.qt, 1)}.`], result: `Yatış torku sapma torkunun ${fmt(QD.kaldirac / QD.qt, 1)} katıdır. Drone bu yüzden yerinde dönerken ağırkanlıdır.`, verify: [QD.kaldirac / QD.qt, 6.34, 0.02] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Bu devrede motor yerine LED var. Gerçek motorda itki, PWM ile değil devrin **karesiyle** artar. +30 ve −30 PWM’in itkileri tam eşit değildir; toplam itki istek sırasında biraz değişir. Uçuş kartı bunu irtifa döngüsüyle kapatır.', 'Fırçasız motora doğrudan PWM verilmez; her motorun bir **ESC**’si vardır ve ona 1000–2000 µs’lik darbe ya da sayısal komut gider.', `Atölyedeki uçuş kartı aynı hesabı yapar, bir farkla: sapma isteğini dar bir aralıkta sınırlar. Zayıf olan sapma, motorların bütün payını yiyip yatışı kısıtlamasın diye.`, 'Altı ya da sekiz motorlu gövdede yalnız tablo uzar, kod aynı kalır. Dört motorlu gövdede bir motor durursa tablo çözümsüz kalır: üç motorla dört istek karşılanamaz.', 'Gerçek motorlarla ilk denemede pervaneler sökülü olur. İşaret hatası, pervane takılıyken yaralar.'] },
      { recap: ['Mikser: motor = gaz ± yatış ± yunuslama ± sapma.', 'Yatış ve yunuslama kaldıraçla, sapma pervanelerin tepki torkuyla çalışır.', 'Sütun toplamı sıfır: toplam gaz değişmez. Sütunlar birbirine dik: istekler karışmaz.', 'Sınırda dört motoru birlikte kaydır, farkı koru; aralığa sığmıyorsa farkları aynı oranda küçült.', 'Gaz tam kapalıyken motorlar durmalıdır.'] },
      { check: [{ q: 'Yalnız Yunuslama potunu ileri ittin. Hangi LED’ler parlar?', a: 'Arkadakiler: M2 ve M3.' }, { q: 'M1 ile M3 parladı, M2 ile M4 söndü. Hangi istek verildi?', a: 'Sağa sapma. Saat yönünün tersine dönen iki pervane hızlandı.' }, { q: 'Gaz 230, yatış isteği +40. Taban kaç olur?', a: '230 + 40 = 270 > 255; taban 255 − 40 = 215. Sol motorlar 255, sağ motorlar 175.' }, { q: 'Üç istek de +64 iken en büyük ve en küçük fark nedir? Aralığa sığar mı?', a: 'M3: +192; M1, M2, M4: −64. Aralık 256, izin verilen 242. Sığmaz, farklar 242 / 256 = 0,95 ile çarpılır.' }, { q: 'Yatış sütununda iki işareti yanlışlıkla aynı yazdın: M1 = +1, M2 = −1, M3 = +1, M4 = −1. Yatış isteği ne yapar?', a: 'Bu, sapma sütununun aynısıdır. Drone yatacağı yerde kendi çevresinde döner.' }] },
    ],
  'l21-fuzyon': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Gözünü kapatıp yavaş bir trende otur. İç kulağın dönüşleri hisseder ama birkaç dakika sonra hangi yöne baktığını karıştırırsın. Gözünü açınca pencereden bakıp düzeltirsin. Drone da böyle yapar: **jiroskop** iç kulaktır, **ivmeölçer** penceredir. İkisini birleştirmeye **sensör füzyonu** denir. Drone, denge robotu, telefon ve sanal gerçeklik gözlüğü açısını böyle bulur.' },
      { h: 'İki sensör, iki ayrı kusur' },
      { table: { head: ['Özellik', 'Jiroskop', 'İvmeölçer'], rows: [['Ne ölçer?', 'dönüş hızı (°/s)', 'ivme; dururken yerçekimi (g)'], ['Açı nasıl bulunur?', 'hız · dt toplanır (integral)', 'atan2(ay, az)'], ['Kısa sürede', 'pürüzsüz, hızlı', 'titreşimle sıçrar'], ['Uzun sürede', 'kayar', 'ortalaması doğrudur'], ['Bu derste ölçülen hata (25–30. s)', `${fmt(OLC21.fuzyon.jiro, 1)}° ve büyüyor`, `${fmt(OLC21.fuzyon.ivme, 1)}°, sabit`]] } },
      { p: '**Sapma** (bias), duran jiroskobun sıfır yerine gösterdiği küçük hızdır. Üretimden gelir ve sıcaklıkla değişir. Açı, hızın toplamı olduğu için sapma da toplanır: 1,5 °/s’lik sapma bir dakikada 90° eder.' },
      { p: 'İvmeölçer yerçekiminin yönünü bilir, o yüzden kaymaz. Ama yalnız yerçekimini ölçmez: motorun titreşimi, frenleme ve hızlanma da ölçüme karışır. Otobüs fren yapınca sen de öne eğildiğini sanırsın; ivmeölçer de öyle sanır.' },
      { fig: fuzFig, caption: `Projenin sallanma, titreşim ve sapma değerleriyle hesap. Turuncu çizgi gerçek açıdan saniyede ${fmt(CFP.sapma, 1)}° uzaklaşır, gri çizgi titrer. Mavi çizgi kırmızının üstünde kalır.` },
      { p: `Yanılmanın büyüklüğü hesaplanır. Yatayda 0,3 g ile hızlanan bir araçta sensör, aşağı 1 g ile yana 0,3 g’nin birleşimini görür: atan2(0,3; 1) = ${fmt(deg(Math.atan(0.3)), 1)}°. Araç dümdüz dururken bile ivmeölçer bu kadar eğik olduğunu söyler. Hızlanma bir saniye sürüp biterse filtre bunun küçük bir bölümünü içeri alır; dakikalarca sürerse tamamına inanır.` },
      { h: 'Ortalamak neden yetmez?' },
      { p: `Titreşimi silmenin ilk akla gelen yolu ivmeölçeri ortalamaktır. Denedik: jiroskopsuz, aynı ALFA ile. Hata ${fmt(OLC21.fuzyon.ivme, 1)}°’den **${fmt(OLC21.fuzyon.ort, 1)}°’ye çıktı**. Ortalama hep geçmişe bakar; gövde 5 saniyede bir sallanırken ortalama açı geriden gelir. Uçan drone geç gelen açıyla dengede duramaz.` },
      { h: 'Tümler filtre' },
      { formula: 'açı = α · (açı + hız · dt) + (1 − α) · ivme_açısı', where: 'α (ALFA): jiroskoba güven, 0,95–0,99 arası. hız: jiroskop, °/s. dt: iki tur arasındaki süre, s.' },
      { p: 'Parantezin içi tahmindir: “en son açım buydu, bu hızla döndüm, demek ki şimdi buradayım.” İkinci terim düzeltmedir: sonucu ivmeölçere doğru azıcık çeker. α = 0,98 ise her turda farkın %2’si kapanır. Hızlı değişim jiroskoptan, yavaş değişim ivmeölçerden gelir; ikisi birbirini **tamamlar**, adı da buradan gelir.' },
      { formula: 'τ = α · dt / (1 − α)', where: `τ: zaman sabiti. α = 0,98 ve dt = 0,01 s ise τ = ${fmt(FZ.tau)} s. Bir hatanın yaklaşık üçte ikisi bu sürede silinir.` },
      { p: 'Aynı satırı iki süzgeç gibi de okuyabilirsin. İvmeölçer bir **alçak geçiren** süzgeçten geçer: yavaş değişimler kalır, titreşim silinir. Jiroskobun açısı bir **yüksek geçiren** süzgeçten geçer: hızlı dönüşler kalır, saatler süren kayma silinir. İki süzgecin payı her frekansta toplanınca tam 1 eder; bu yüzden sallanma ne büyür ne küçülür. Terazide bir kefeden aldığını öteki kefeye koymak gibidir.' },
      { h: 'Ne kadar hata kalır?' },
      { p: 'Jiroskop her turda hatayı b · dt kadar büyütür, filtre α ile çarpar. Hata e sabitlenince bir tur sonra yine e olmalıdır:' },
      { formula: 'e = α · (e + b · dt)   →   e = b · α · dt / (1 − α) = b · τ', where: 'b: jiroskop sapması, °/s. e: kalıcı hata, °.' },
      { p: `Demek ki sapmanın yalnız τ saniyelik bölümü birikir: ${fmt(CFP.sapma, 1)} · ${fmt(FZ.tau)} = ${fmt(CFP.eFilt(), 3)}°. Titreşimden kalan bölüm ise √((1 − α)/(1 + α)) oranında küçülür: ${fmt(CFP.rmsAcc)}° · ${fmt(Math.sqrt(0.02 / 1.98), 3)} = ${fmt(CFP.nFilt)}°. İkisi bağımsız olduğundan karelerini toplayıp karekök alırız: ${fmt(CFP.rmsFilt)}°. Simülasyonda ${fmt(OLC21.fuzyon.alfa[0.98])}° ölçüldü.` },
      { fig: alfaFig, caption: 'α büyüdükçe titreşimin payı azalır, kaymanın payı hızla büyür. Turuncu noktalar simülasyonda ölçülen hatalardır (25–30 s). Bu titreşim ve sapmada en iyi yer 0,96 dolayıdır.' },
      { p: 'α tek başına bir şey söylemez; döngü süresiyle birlikte anlam kazanır. Aynı τ = 0,5 s için döngü hızlandıkça α 1’e yaklaşır. İnternetten kopyalanan “0,98” yalnız 10 ms dolayındaki döngüde bu işi görür:' },
      { table: { head: ['Döngü süresi', 'Saniyedeki tur', 'τ = 0,5 s için α', 'α = 0,98 kalırsa τ'], rows: [2, 5, 10, 20].map((q) => [`${q} ms`, `${1000 / q}`, fmt(0.5 / (0.5 + q / 1000), 3), `${fmt(CFP.tau(q / 1000, 0.98), 2)} s`]) } },
      { h: 'Sapmayı öğrenmek' },
      { p: 'α’yı ne seçersen seç, titreşim ile kayma arasında pazarlık yaparsın. Bu pazarlıktan çıkmanın yolu kaymanın **nedenini** yok etmektir. Filtre çalışırken ivmeölçerin düzeltmesine bak: titreşimden gelen düzeltmeler bir artı, bir eksidir ve toplamda birbirini götürür. Jiroskop kaymasından gelen düzeltme ise hep aynı yöndedir ve birikir. Biriken değer jiroskobun sapmasıdır; hızdan düşülür. KI bu öğrenmenin hızıdır: büyük KI çabuk öğrenir ama titreşimi de öğrenmeye kalkar.' },
      { h: 'Kod satır satır' },
      { code: `float dt = (simdi - onceki) / 1000000.0;
float ivmeAci = atan2(mpu.getAccY(), mpu.getAccZ()) * 180 / PI;
float jiroHiz = mpu.getGyroX();
sapma += KI * (ivmeAci - aci) * dt;
aci = ALFA * (aci + (jiroHiz + sapma) * dt) + (1 - ALFA) * ivmeAci;` },
      { list: ['`dt`: süre her turda `micros()` ile **ölçülür**. `delay(10)` yazmak turun 10 ms süreceği anlamına gelmez; sensörü okumak ve yazdırmak da zaman alır.', '`atan2(ay, az)`: yerçekiminin iki bileşeninden açı. `asin(ay)` da olurdu, ama titreşimde 1’i aşan değer hata verir.', '`jiroHiz`: °/s. Sensör ham bir sayı gönderir; kütüphane onu °/s’ye çevirmiş verir.', '`sapma`: ivmeölçer hep aynı yöne düzeltiyorsa fark toplanır ve jiroskobun sapması ortaya çıkar. Simülasyonda ilk 5 saniyede −1,1, sonra −1,3 ile −1,6 arasında kaldı; doğrusu −1,5.', `Son satır: tahmin ve düzeltme. Sapma kestirimiyle hata ${fmt(OLC21.fuzyon.alfa[0.98])}°’den ${fmt(OLC21.fuzyon.kest)}°’ye indi.`] },
      { box: 'mistake', text: 'Jiroskop x ekseninde dönerken açıyı `ax` ile hesaplamak ya da birinin işareti ters olmak. İki sensör birbirine karşı çalışır; açı titrer ve hep yanlış yere çekilir. Denetim: sensörü sağa eğ, iki açının da **aynı yöne** arttığını gör.' },
      { box: 'mistake', text: 'Radyan ile dereceyi karıştırmak. `atan2` radyan verir. Çevirmeyi unutursan ivmeölçer 30° yerine 0,52 söyler ve filtre açıyı sıfıra çeker.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: bir tur', q: 'Açı 8,0°. Jiroskop −40 °/s, ivmeölçer 10,5° diyor. α = 0,98 ve dt = 0,01 s. Yeni açı kaç?', steps: ['Tahmin: 8,0 + (−40) · 0,01 = 7,6°.', 'Düzeltme: 0,98 · 7,6 + 0,02 · 10,5 = 7,448 + 0,210.'], result: '7,66°. İvmeölçer 10,5° dese de açı yalnız 0,06° yukarı çekildi.', verify: [0.98 * (8 - 0.4) + 0.02 * 10.5, 7.658, 1e-6] } },
      { example: { title: 'Örnek 2: ALFA seçmek', q: 'Döngü 4 ms sürüyor ve τ = 0,5 s istiyorsun. ALFA kaç olmalı? 10 ms’lik döngüden kopyaladığın 0,98’i bırakırsan τ kaç olur?', steps: ['τ = α·dt/(1 − α) → α = τ / (τ + dt) = 0,5 / 0,504 = 0,992.', '0,98 kalırsa: 0,98 · 0,004 / 0,02 = 0,196 s.'], result: 'α = 0,992. Döngü hızlanınca aynı α daha çok titreşim geçirir; α, döngü süresiyle birlikte seçilir.', verify: [0.5 / 0.504, 0.99206, 1e-4] } },
      { example: { title: 'Örnek 3: ortalamanın gecikmesi', q: `Gövde ±${CFP.A}° ve ${fmt(CFP.F, 1)} Hz ile sallanıyor. Jiroskopsuz ortalamanın zaman sabiti ${fmt(FZ.tau)} s. Gecikmeden doğan hatanın genliği ve RMS değeri nedir?`, steps: [`ω = 2π · ${fmt(CFP.F, 1)} = ${fmt(FZ.w, 3)} rad/s; ω·τ = ${fmt(FZ.w * FZ.tau, 3)}.`, `Hata genliği: A · ωτ / √(1 + (ωτ)²) = ${CFP.A} · ${fmt((FZ.w * FZ.tau) / Math.hypot(1, FZ.w * FZ.tau), 3)} = ${fmt(FZ.gec, 1)}°.`, `RMS: ${fmt(FZ.gec, 1)} / √2 = ${fmt(FZ.gec / Math.SQRT2, 1)}°.`], result: `${fmt(FZ.gec, 1)}° genlik, ${fmt(FZ.gec / Math.SQRT2, 1)}° RMS. Simülasyonda ${fmt(OLC21.fuzyon.ort, 1)}° ölçüldü.`, verify: [FZ.gec / Math.SQRT2, OLC21.fuzyon.ort, 0.1] } },
      { h: 'Simülatörde ve gerçekte' },
      { list: ['Bu projede titreşim her okumada rastgele ve bağımsızdır. Gerçek pervane titreşimi belirli bir frekanstadır. Uçuş kartları önce sensörün kendi alçak geçiren süzgecini açar ve kartı yumuşak lastiklere bağlar.', 'Gerçekte **doğru açı bilinmez**; RMS hatasını ölçemezsin. Kod burada açıyı kendi ürettiği için ölçebiliyoruz. Gerçek kartta sensörü bilinen bir açıya (30°’lik gönye) koyup sına.', 'Uzun süre hızlanan ya da dönen araçta ivmeölçer uzun süre yanlış söyler ve filtre ona inanır. Uçuş yazılımları, ölçülen toplam ivme 1 g’den çok farklıysa düzeltmeyi o an kısar.', 'Sapma (yaw) açısını ivmeölçer düzeltemez; orada düzeltmeyi pusula ya da GPS yapar.', 'Sapma kestirimli bu filtrenin üç eksenli hâline Mahony filtresi denir. Daha büyük kartlarda **Kalman filtresi** kullanılır: α’yı sabit tutmaz, sensörlerin o anki güvenilirliğine göre her turda yeniden hesaplar.'] },
      { recap: ['Jiroskop dönüş hızını ölçer; açısı pürüzsüzdür ama kayar.', 'İvmeölçer yerçekimini ölçer; açısı kaymaz ama titrer ve hızlanmada yanılır.', 'Tümler filtre jiroskopla tahmin eder, ivmeölçerle azar azar düzeltir.', 'τ = α · dt / (1 − α); kalıcı hata = sapma · τ.', 'İntegral terimi jiroskop sapmasını öğrenir ve kalıcı hatayı siler.'] },
      { check: [{ q: 'ALFA = 1 yazarsan ne olur?', a: 'Düzeltme sıfır olur. Filtre yalnız jiroskobu toplar ve kayar.' }, { q: 'ALFA = 0 yazarsan ne olur?', a: 'Açı doğrudan ivmeölçerin açısı olur; kaymaz ama titrer.' }, { q: 'Döngü 5 ms, α = 0,99. τ kaç saniye?', a: '0,99 · 0,005 / 0,01 = 0,495 s.' }, { q: 'Sapma 0,4 °/s, τ = 0,5 s. Kalıcı hata ne kadar?', a: '0,4 · 0,5 = 0,2°.' }, { q: 'Drone havada kendi çevresinde yavaşça döndü ama kod bunu görmüyor. Hangi sensör eksik?', a: 'Pusula (manyetometre). Yerçekiminin yönü değişmediği için ivmeölçer bu dönüşü göremez.' }] },
    ],
};
