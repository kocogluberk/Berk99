// Seviye 21 — Drone
// İtki ve pervane, motor KV ve pil, tasarım hesabı, PID ayarı, uçuş modları, otonom görev kodu, engel algılama ve keşif.
// Devre dersleri itki standıyla; tasarım/uçuş dersleri Drone atölyesinde (Araçlar → 🛩 Drone atölyesi) yapılır.
import { DRONE_PROJECTS } from '../presets-drone.js';
import { MOTORS, PROPS, BATTERIES, PRESETS as DESIGNS } from '../drone/catalog.js';
import { motorPoint, propCoeffs, cellOCV, analyze } from '../drone/design.js';
import { serialHas, lastNum, stateOf, sketch, sym, ARROW_DEF, plot } from './kit.js';

/** Drone atölyesi açıldıysa son durum (ders adımları okur). */
const drone = () => globalThis.__droneShop?.lessonStats?.() || null;
const project = (name) => DRONE_PROJECTS.find((p) => p.name.startsWith(name)).build();
const bldc = (x) => stateOf(x, 'bldc');
const escSt = (x) => stateOf(x, 'esc');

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
const gTot = (a) => (a.full.thrust / G0) * 1000; // tam gaz toplam itki (g)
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
const NAV = { a: 1.5, v: 5, leg: 8 }; // git(): planlı fren ivmesi (fc.js aNav)
const NAV_D = NAV.v ** 2 / (2 * NAV.a);
const NAV_VMAX = Math.sqrt(2 * NAV.a * NAV.leg);
const FW = { x: 3, y: 2, yon: 30, m: 6 };
const FW_X = FW.x + FW.m * Math.cos(rad(FW.yon));
const FW_Y = FW.y + FW.m * Math.sin(rad(FW.yon));

// ---- 21.7 engel algılama
const C0 = 3e8;
const A_NAV = 1.5; // git(): planlı fren (fc.js aNav)
const A_HARD = G0 * Math.tan(rad(25)); // 25° eğimle sert fren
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
const CRASH_V = 3.5; // atölyede dikey çarpma kaza sınırı (dynamics.js)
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
const CAM_K = 0.45; // yerde görülen yarıçap / yükseklik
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
const PP = { x: 5, y: 2, kp: 1.5, L: 3 }; // hat doğuya gidiyor (y = 0), drone hattın 2 m kuzeyinde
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

export const L21 = [
  // ------------------------------------------------------------------ 21.1 itki
  {
    id: 'l21-itki',
    level: 21,
    title: '21.1 İtki ve pervane',
    tagline: 'Pervane havayı aşağı iter, hava drone’u yukarı',
    duration: '35 dk',
    parts: ['Arduino Uno', '4S LiPo', '30 A ESC', '2207 2450KV fırçasız motor + 5" pervane', 'HX711 + yük hücresi', 'Potansiyometre'],
    goals: ['Statik itkinin devrin karesiyle arttığını ölçmek', 'Pervane çapı ve adımının etkisini bilmek', 'İtki standında gaz–itki eğrisi çıkarmak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Kargo drone’u tasarlayan bir mühendisin ilk sorusu şudur: “Bu pervane bu motorla kaç gram kaldırır ve bunun için kaç amper ister?” Katalog sayıları iyimserdir. Bu yüzden ciddi her ekip motoru bir **itki standına** bağlar ve kendi gaz–itki eğrisini çıkarır. Bu derste aynısını yapacaksın.' },
      { p: 'Drone havada asılı kalmak için tam ağırlığı kadar itki üretmelidir: 550 g’lık dört motorlu bir drone’da her pervane yaklaşık 138 g taşır. Fazlası tırmanma ve manevra payıdır. İtkinin neye bağlı olduğunu bilirsen pervane, motor ve pil seçimini deneme yanılmaya bırakmazsın.' },
      { h: 'İtki nereden gelir?' },
      { p: 'Pervane kanatları birer küçük kanat profilidir: döndükçe havayı aşağı doğru hızlandırır. Newton’un üçüncü yasası: hava aşağı itilince pervane yukarı itilir. Motor dururken (drone ilerlemiyorken) ölçülen itkiye **statik itki** denir.' },
      { formula: 'T = Ct · ρ · n² · D⁴', where: `T: itki (N), n: devir (dev/s), D: pervane çapı (m), ρ ≈ 1,225 kg/m³ hava yoğunluğu, Ct: pervaneye özgü itki katsayısı (tipik 0,08–0,2; standdaki 5×4,3×3 pervane için simülatörde ${fmt(CT5, 3)})` },
      { p: '**Neden n² ve D⁴?** Pervanenin süpürdüğü dairenin alanı D² ile, kanat ucunun hızı n·D ile orantılıdır. Havaya verilen hız uç hızıyla orantılı olduğu için saniyede itilen hava kütlesi ρ·D²·(n·D) kadardır; her kilograma verilen hız da yine n·D’dir. İtki, kütle akışı ile hızın çarpımıdır: ρ·D²·(n·D)·(n·D) = ρ·n²·D⁴. Kanadın şekli (adım, kanat sayısı, profil) tek bir sayıda, Ct’de toplanır.' },
      { box: 'note', title: 'Benzetme: kürek', text: 'Pervaneyi suyu geriye iten bir kürek gibi düşünebilirsin: ne kadar çok suyu ne kadar hızlı itersen o kadar ileri gidersin. Benzetmenin bozulduğu yer: kürek suyu düz bir yüzeyle iter, pervane kanadı ise uçak kanadı gibi **kaldırma kuvveti** üretir. Bu yüzden kanadın açısı (adım) fazla büyürse hava kanattan ayrılır ve itki artmak yerine düşer.' },
      { fig: thrustCurve, caption: 'Standdaki motor–pervane–pil modelinin gaz–itki eğrisi (mavi) ve “devir gazla orantılı” varsayımının verdiği karesel eğri (kesikli).' },
      { p: `İtki **devrin karesiyle** artar; pervaneyi çevirmek için gereken güç ise yaklaşık **n³** ile. Devir gazla tam orantılı olsaydı yarım gaz, tam itkinin dörtte birini verirdi (kesikli eğri). Standda %50 gazda ${bin(S50.g)} g ölçersin: tam gazdaki ${bin(S100.g)} g’ın yaklaşık %${bin((S50.g / S100.g) * 100)} kadarı. Fark tam gaz tarafından gelir: akım büyüdükçe pil gerilimi sarkar ve sargı direnci devri keser, eğrinin ucu “ideal”in altında kalır.` },
      { table: { head: ['Gaz', 'Devir (dev/dk)', 'İtki', 'Pil akımı', 'Verim'], rows: [standRow(25, S25), standRow(50, S50), standRow(75, S75), standRow(100, S100)] } },
      { p: 'Tablonun son sütununa bak: gaz arttıkça her watt başına alınan itki (**g/W**) düşer. Tam gaz pahalıdır; verimli uçuş düşük gazda, büyük pervaneyle olur.' },
      { h: 'Çap, adım, kanat sayısı' },
      { table: { head: ['Değişiklik', 'İtki', 'Akım / güç', 'Not'], rows: [['Çap ↑ (5" → 6")', '× (6/5)⁴ ≈ 2,1', 'çok artar', 'gövdeye sığmalı'], ['Adım ↑ (4,3 → 5)', '↑ (ileri uçuşta daha çok)', '↑', 'daha hızlı uçar'], ['Kanat 2 → 3', '≈ %15–25 ↑', '↑', 'daha çok tutuş, daha az verim'], ['Devir ↑', '∝ n²', '∝ n³', 'uç hızı Mach 0,6’yı geçmemeli']] } },
      { p: '**Adım** (pitch), pervanenin bir turda kaymadan ilerleyeceği mesafedir: 5×4,3 pervane 5 inç çaplı, 4,3 inç adımlıdır. Tablodaki oranlar “aynı devirde” içindir. Gerçekte daha büyük pervane motoru daha çok yükler, motor aynı devre çıkamaz ve akım hızla artar.' },
      { h: 'İtki standı nasıl ölçer?' },
      { p: 'Motor bir **yük hücresi**nin ucuna bağlanır. Yük hücresi, üstüne yapıştırılmış gerinim ölçerlerin direnci eğilince değişen alüminyum bir çubuktur; itki kadar kuvvet, milivoltun altında bir gerilim farkı üretir. **HX711**, bu farkı yükseltip 24 bit sayıya çeviren ADC’dir. Kod önce boşta **dara** alır (tare), sonra bilinen bir ağırlıkla bulunan katsayıya bölerek gram verir.' },
      { fig: standFig, caption: 'İtki standının sinyal yolu: pot gazı belirler, ESC motoru sürer, yük hücresi itkiyi tartar.' },
      { code: `tarti.set_scale(420.0);          // katsayı: ham değer / gram
tarti.tare(10);                  // motor dururken 10 örnek ortalaması = sıfır noktası
float itki = tarti.get_units(4); // (ham − dara) / katsayı, 4 örnek ortalaması` },
      { example: { title: 'Örnek 1: Ham değerden grama', q: `HX711 motor dururken ${bin(HX.sifir)} okuyor (dara). Motor çalışırken ham değer ${bin(HX_HAM)} oldu. Katsayı ${HX.katsayi} ham/gram ise itki kaç gram?`, given: [`dara = ${bin(HX.sifir)}`, `ham = ${bin(HX_HAM)}`, `katsayı = ${HX.katsayi} ham/g`], steps: [`Daradan arındır: ${bin(HX_HAM)} − ${bin(HX.sifir)} = ${bin(HX_HAM - HX.sifir)}.`, `Katsayıya böl: ${bin(HX_HAM - HX.sifir)} / ${HX.katsayi} = ${bin((HX_HAM - HX.sifir) / HX.katsayi)} g.`], result: `İtki ${HX.gram} g. Dara alınmasaydı sonuç ${bin(HX_HAM / HX.katsayi)} g çıkardı: yük hücresinin kendi sıfır kayması itki sanılırdı.`, verify: [(HX_HAM - HX.sifir) / HX.katsayi, HX.gram, 1e-9] } },
      { example: { title: 'Örnek 2: Devir artınca itki', q: `Bir pervane ${bin(NK.rpm1)} dev/dk’da ${NK.g1} g itki veriyor. Aynı pervane ${bin(NK.rpm2)} dev/dk’da yaklaşık kaç gram verir?`, steps: [`Devir oranı: ${bin(NK.rpm2)} / ${bin(NK.rpm1)} = ${fmt(NK.rpm2 / NK.rpm1, 1)}.`, `İtki devrin karesiyle artar: ${fmt(NK.rpm2 / NK.rpm1, 1)}² = ${fmt((NK.rpm2 / NK.rpm1) ** 2, 2)}.`, `Yeni itki: ${NK.g1} × ${fmt((NK.rpm2 / NK.rpm1) ** 2, 2)} = ${fmt(NK_G2, 1)} g.`], result: `Yaklaşık ${bin(NK_G2)} g. Devir yalnızca %50 arttı ama itki iki katını geçti; gereken güç ise ${fmt((NK.rpm2 / NK.rpm1) ** 3, 2)} katına çıktı (n³).`, verify: [NK_G2, 562.5, 1e-6] } },
      { example: { title: 'Örnek 3: Formülle standdaki itki', q: `Standda %50 gazda motor ${bin(S50.rpm)} dev/dk dönüyor. Pervane 5,1 inç (D = ${fmt(D5, 4)} m), Ct = ${fmt(CT5, 3)}. Statik itki kaç newton ve kaç gram?`, given: [`n = ${bin(S50.rpm)} / 60 = ${fmt(S50.n, 1)} dev/s`, `D⁴ = ${sci(D5 ** 4, 3)} m⁴`, 'ρ = 1,225 kg/m³'], steps: [`n² = ${fmt(S50.n, 1)}² ≈ ${bin(S50.n ** 2)}.`, `T = ${fmt(CT5, 3)} · 1,225 · ${bin(S50.n ** 2)} · ${sci(D5 ** 4, 3)} ≈ ${fmt(T50_N, 2)} N.`, `Grama çevir: ${fmt(T50_N, 2)} / 9,81 · 1000 ≈ ${bin((T50_N / G0) * 1000)} g.`], result: `Yaklaşık ${fmt(T50_N, 2)} N, yani ${bin((T50_N / G0) * 1000)} g: tablodaki %50 satırıyla aynı. Yük hücresi ve formül aynı şeyi iki ayrı yoldan söyler.`, verify: [T50_N, S50.N, 1e-6] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Darayı motor dönerken almak: o anki itki “sıfır” sayılır ve bütün ölçümler o kadar eksik çıkar. `tare()` her zaman motor dururken çağrılır.' },
      { box: 'mistake', text: 'Gazı itkiyle doğru orantılı sanmak: “%50 gaz = yarım itki” değildir. Askıda kalma gazını tahmin ederken eğriyi kullan, cetveli değil.' },
      { h: 'Simülatör ve gerçek stand' },
      { list: [`**Modellenir:** pilin iç direnci (${bin(ST.Rpil * 1000)} mΩ) ve gerilim sarkması, her biri 1 mΩ olan kablolar, HX711 ham değerindeki küçük gürültü (gram olarak yarım gramın altında).`, '**Modellenmez:** motorun titreşimi, yer ve duvar yakınlığının hava akışına etkisi, motor ısındıkça artan sargı direnci. Standdaki pil deney boyunca boşalmaz; şarj durumunu parça ayarından sen seçersin.', `Standdaki ESC parçası 30 A’lık ayarla gelir. Tam gazda motor yaklaşık ${bin(S100.Ibat)} A çeker ve simülatör aşırı akım uyarısı yazar; gerçek bir ESC bu akımda yanar.`] },
      { box: 'warn', text: `Gerçek standda: pervaneyi ilk denemede **takma**, motoru sağlam vidala, pervanenin dönme düzleminde durma, gözlük tak. Bu standda tam gazda kanat ucu saniyede ${bin(TIP)} m (saatte yaklaşık ${bin(TIP * 3.6)} km, Mach ${fmt(TIP / 343, 2)}) hızla döner; kırılan bir kanat mermi gibi fırlar.` },
      { recap: ['Statik itki T = Ct·ρ·n²·D⁴: devrin karesi, çapın dördüncü kuvveti.', 'Güç yaklaşık n³ ile artar; gaz yükseldikçe g/W verimi düşer.', 'Gaz–itki eğrisi doğrusal değildir; tam gaza yakın pil sarkması eğriyi yatırır.', 'İtki standı: yük hücresi + HX711; önce dara, sonra katsayı.', 'Pervane takılı motor tehlikelidir: dönme düzleminden uzak dur.'] },
      { check: [{ q: 'Aynı devirde 5 inç yerine 7 inç pervane takılırsa itki kabaca kaç katına çıkar?', a: '(7/5)⁴ ≈ 3,8 katına. İtki çapın dördüncü kuvvetiyle artar; ama motor o yükte aynı devri tutamaz.' }, { q: 'Devir %10 artarsa itki ve güç yaklaşık yüzde kaç artar?', a: 'İtki 1,1² = 1,21, yani %21; güç 1,1³ ≈ 1,33, yani %33 artar.' }, { q: 'Kod `tare()` çağırmadan `get_units()` okursa ne görürsün?', a: 'Yük hücresinin sıfır kayması da grama çevrilir; motor dururken bile yüzlerce gram okunur.' }, { q: 'Tabloda gaz arttıkça g/W neden düşüyor?', a: 'İtki n² ile, güç n³ ile arttığı için itki/güç oranı 1/n gibi azalır; ayrıca akım büyüdükçe sargı ve pil kayıpları (I²·R) artar.' }, { q: 'Yüksek rakımlı bir yerde (hava daha seyrek) aynı devirde itki ne olur?', a: 'Azalır: itki hava yoğunluğu ρ ile doğru orantılıdır.' }] },
    ],
    setup: () => project('Drone motoru itki'),
    setupText: 'İtki standı hazır: pot **A0** → gaz (1000–2000 µs) → ESC (pin 9) → 2207 motor + 5" pervane; HX711 DT 3, SCK 2. Pot başta en düşükte: ESC silahlanır.',
    steps: [
      { text: 'Simülasyonu başlat, ESC silahlansın; sonra **Gaz** potunu yaklaşık **%40**’a çevir. Motor en az **10 000 dev/dk** dönsün.', check: (x) => escSt(x)?.phase === 'armed' && (bldc(x)?.rpm ?? 0) > 10000, why: 'ESC açılışta gazı en düşük görünce silahlanır; pot darbe genişliğini artırınca motor hızlanır.' },
      { kind: 'measure', text: 'Bu gazda itki kaç gram? (Seri çizicideki **itki_g** ya da motor kartındaki itki)', unit: 'g', answer: (x) => bldc(x)?.thrustG ?? 0, tol: 0.1, abs: 15, why: 'Yük hücresi motorun itkisini doğrudan ölçer; değer birkaç gram titrer (4 örnek ortalaması).' },
      { kind: 'calc', text: '10 000 dev/dk’da itki **400 g**. Aynı pervanede **20 000 dev/dk**’da yaklaşık kaç g?', unit: 'g', answer: 1600, tol: 0.03, why: 'T ∝ n²: devir 2 katı → itki 4 katı = 1600 g.' },
      { kind: 'predict', text: 'Aynı devirde 5" yerine **6"** pervane takarsan itki yaklaşık ne olur?', options: ['%20 artar', '~2 katına çıkar', 'Değişmez', 'Azalır'], answer: 1, why: 'T ∝ D⁴: (6/5)⁴ ≈ 2,07. Ama motor aynı devri bu yükte veremez: akım çok artar.' },
      { kind: 'calc', text: 'Ct = **0,1**, ρ = 1,225 kg/m³, n = **400 dev/s**, D = **0,127 m**. Statik itki kaç N?', unit: 'N', answer: 5.1, tol: 0.03, why: 'T = 0,1 · 1,225 · 400² · 0,127⁴ ≈ 5,1 N ≈ 520 g.' },
      { text: 'Gazı **tam**a aç: itki **1200 g**’ın üzerine çıksın. Seri porttaki `itki_g` değerini izle.', check: (x) => (bldc(x)?.thrustG ?? 0) > 1200 && (lastNum(x, /itki_g:(-?\d+)/) ?? 0) > 1000, why: '2207 2450KV + 5" pervane 4S’de standda ~1,6 kg itki verir; pil sarkması bunu biraz düşürür.' },
    ],
    quiz: [
      { q: 'Devir iki katına çıkarsa itki?', options: ['2 kat', '4 kat', '8 kat', 'Değişmez'], answer: 1, explain: 'T ∝ n².' },
      { q: 'HX711’in görevi nedir?', options: ['Motoru sürmek', 'Yük hücresinin mikrovolt seviyesindeki sinyalini sayıya çevirmek', 'Pili şarj etmek', 'PWM üretmek'], answer: 1, explain: '24 bit ADC + kazanç yükselteci.' },
      { q: 'Pervane uç hızı neden sınırlanır?', options: ['Renk değiştirir', 'Ses hızına yaklaşınca verim düşer, gürültü artar', 'Pil patlar', 'ESC yanar'], answer: 1, explain: 'Mach 0,6 üstünde sıkıştırılabilirlik etkileri başlar.' },
    ],
    summary: ['T = Ct·ρ·n²·D⁴: itki devrin karesi, çapın dördüncü kuvveti.', 'Güç ∝ n³: tam gaz çok pahalıdır.', 'İtki standı: yük hücresi + HX711, dara ve katsayı.'],
    further: 'Gazı %10 adımlarla artırıp her adımda itkiyi ve pil akımını (ESC kartı) not et; **g/W verim**inin gaz arttıkça nasıl düştüğünü çiz.',
  },

  // ------------------------------------------------------------------ 21.2 KV ve pil
  {
    id: 'l21-kv',
    level: 21,
    title: '21.2 Motor KV, ESC ve LiPo pil',
    tagline: 'KV × gerilim = devir; C × kapasite = akım',
    duration: '35 dk',
    parts: ['Arduino Uno', '4S 1300 mAh LiPo', '30 A ESC', '2207 2450KV motor', 'Buton'],
    goals: ['KV değerinden boşta devri hesaplamak', 'LiPo C değeri ve hücre sayısını okumak', 'ESC kalibrasyonunu ve silahlanmayı anlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Aynı 2207 motor gövdesi mağazada iki ayrı KV ile satılır: 1750KV ve 2450KV. Yanlışını 6S pile takarsan pervane ucu ses hızına yaklaşır, motor dakikalar içinde yanar. Pilin üstündeki “4S 1300 mAh 100C” yazısı da süs değildir: kaç volt, ne kadar süre ve en çok kaç amper sorularının cevabıdır.' },
      { h: 'KV nedir?' },
      { p: '**KV**, fırçasız motorun yüksüz devrinin volt başına değeridir: 1750KV motor 16,8 V’ta yüksüz ~**29 400 dev/dk** döner. Yük altında (pervane) devir düşer. Düşük KV motor büyük pervaneyi yüksek gerilimle; yüksek KV motor küçük pervaneyi düşük gerilimle sürer. **Kt = 9,55 / KV** (N·m/A): düşük KV → amper başına daha çok tork.' },
      { p: '**Neden böyle?** Dönen her motor aynı zamanda bir üreteçtir: sargılarında devirle orantılı bir **ters gerilim** (ters EMK) oluşur, büyüklüğü devir / KV kadardır. Sargıdan akan akımı pil gerilimi ile ters gerilimin farkı belirler. Yüksüz motor, ters gerilim pil gerilimine neredeyse eşitlenene kadar hızlanır; o noktada akım çok küçüktür. Pervane takınca motor yavaşlar, fark büyür, akım ve tork artar.' },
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
    setup: () => project('ESC kalibrasyonu'),
    setupText: 'ESC kalibrasyon devresi: kod açılışta 2000 µs, sonra 1000 µs gönderir; butona (pin 4) her basışta gaz %10 artar.',
    steps: [
      { text: 'Simülasyonu başlat. ESC kalibrasyonu bitsin ve silahlansın (seri port: **“Hazir”**).', check: (x) => serialHas(x, 'Hazir') && escSt(x)?.phase === 'armed', why: 'Açılışta 2000 µs → kalibrasyon kipi; ardından 1000 µs en düşük olarak kaydedilir ve ESC silahlanır.' },
      { kind: 'calc', text: '**1750KV** motor dolu 4S pille (**16,8 V**) yüksüz kaç dev/dk döner?', unit: 'dev/dk', answer: 29400, tol: 0.02, why: '1750 × 16,8 = 29 400 dev/dk. Pervaneyle yük altında ~%70’i kadar.' },
      { text: 'Butona basarak gazı **%30**’a çıkar; motor dönsün.', check: (x) => (lastNum(x, /Gaz: %(\d+)/) ?? 0) >= 30 && (bldc(x)?.rpm ?? 0) > 5000, why: 'writeMicroseconds(1000 + gaz·10): %30 → 1300 µs.' },
      { kind: 'measure', text: 'ESC’nin pilden çektiği akım kaç A? (ESC kartında **I**)', unit: 'A', answer: (x) => Math.abs(escSt(x)?.I ?? 0), tol: 0.12, abs: 0.3, why: 'Akım gazla hızla artar: güç ∝ n³.' },
      { kind: 'calc', text: '**1300 mAh 100C** pilin izin verdiği sürekli akım kaç A?', unit: 'A', answer: 130, tol: 0.01, why: '1,3 Ah × 100 = 130 A. 4 motor × 30 A tam gaz = 120 A: sınıra yakın.' },
      { kind: 'calc', text: 'Ortalama **15 A** çeken drone, 1300 mAh pilin %80’ini kullanırsa kaç dakika uçar?', unit: 'dk', answer: 4.16, tol: 0.03, why: '0,8 · 1,3 / 15 · 60 ≈ 4,2 dk. Freestyle uçuşları bu yüzden kısadır.' },
      { kind: 'predict', text: '2207 motora **2450KV** yerine aynı pil ve pervaneyle takarsan?', options: ['Daha az akım', 'Daha çok devir ve akım; motor ve pil daha çok ısınır', 'Değişmez', 'Motor dönmez'], answer: 1, why: 'Aynı gerilimde daha yüksek devir → itki ve güç (∝ n³) artar.' },
    ],
    quiz: [
      { q: 'KV değeri neyi gösterir?', options: ['Volt başına yüksüz devir', 'Kilovolt', 'Kilogram itki', 'Verim'], answer: 0, explain: 'dev/dk/V.' },
      { q: 'Bir LiPo hücresi hangi gerilimin altına düşürülmemeli?', options: ['4,2 V', '3,7 V', '~3,3–3,5 V', '1,5 V'], answer: 2, explain: 'Aşırı boşalma hücreyi kalıcı bozar, şişirir.' },
      { q: 'ESC açılışta tam gaz görürse?', options: ['Silahlanır', 'Kalibrasyon kipine girer', 'Yanar', 'Ters döner'], answer: 1, explain: 'Sonraki en düşük değeri de kaydedip aralığı öğrenir.' },
    ],
    summary: ['Yüksüz devir = KV × V; Kt = 9,55/KV.', 'C × kapasite = sürekli akım; uçuş süresi ≈ 0,8·Ah/A·60.', 'ESC: 1000–2000 µs; açılışta düşük → silahlanma, yüksek → kalibrasyon.'],
    further: 'İtki standı projesinde pot tam gazdayken LiPo kartında gerilimin ne kadar sarktığına bak: V = E − I·R_iç.',
  },

  // ------------------------------------------------------------------ 21.3 tasarım
  {
    id: 'l21-tasarim',
    level: 21,
    title: '21.3 Drone tasarım hesabı',
    tagline: 'İtki/ağırlık, askı gazı, uçuş süresi',
    duration: '40 dk',
    parts: ['Drone atölyesi (Tasarla)'],
    goals: ['İtki/ağırlık oranını ve askı gazını yorumlamak', 'Uçuş süresi–ağırlık dengesini kurmak', 'Uyarıları okuyup tasarımı düzeltmek'],
    theory: [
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
    world: { drone: { tab: 'design' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Tasarla** sekmesi.',
    steps: [
      { text: 'Drone atölyesinde **Tasarla** sekmesini aç ve **5" Freestyle (4S)** hazır tasarımını seç.', check: () => drone()?.sel?.frame === 'fs5', why: 'Hazır tasarım gerçekçi bir başlangıçtır: 2207 motor, 5" pervane, 4S 1300 mAh.' },
      { kind: 'measure', text: 'Kartlarda **itki/ağırlık** oranı kaç?', unit: '', answer: () => drone()?.design?.tw ?? 8.5, tol: 0.05, why: '4 × ~1,85 kg itki / ~0,55 kg ≈ 8,5: freestyle için tipik.' },
      { kind: 'calc', text: 'Kalkış ağırlığı **870 g**, dört motorun toplam tam gaz itkisi **3490 g**. T/W kaç?', unit: '', answer: 4.01, tol: 0.02, why: '3490 / 870 ≈ 4,0: kameralı drone için uygun, akrobasi için az.' },
      { kind: 'predict', text: '5" tasarıma **4S 1300** yerine çok daha büyük bir pil takarsan askı gazı ne olur?', options: ['Düşer', 'Artar (ağırlık arttı)', 'Değişmez', 'Sıfır olur'], answer: 1, why: 'Ağırlık arttıkça askıda gereken itki ve gaz artar; manevra payı azalır.' },
      { text: '**Tasarım görevi:** Parçaları değiştirerek **T/W ≥ 4** ve **agresif uçuş süresi ≥ 8 dk** olan, kırmızı uyarısı olmayan bir tasarım yap.', check: () => { const A = drone()?.design; return !!A && A.tw >= 4 && A.tAgg >= 8 && !A.warn.some((w) => w.level === 'err'); }, why: 'Düşük KV motor + büyük pervane + Li-ion pil: verim (g/W) yükselir, uçuş süresi uzar.' },
    ],
    quiz: [
      { q: 'T/W = 1 olan drone?', options: ['Hızla tırmanır', 'Ancak tam gazda asılı kalır', 'Uçamaz', 'Ters uçar'], answer: 1, explain: 'Hiç manevra payı yok.' },
      { q: 'Askı gazı %75 çıktı. Ne yapılmalı?', options: ['Daha ağır pil', 'Daha güçlü motor/pervane ya da daha hafif gövde', 'PID artır', 'Hiçbir şey'], answer: 1, explain: 'Askı gazı ~%50’nin altında olmalı ki manevra ve rüzgâr payı kalsın.' },
    ],
    summary: ['T/W: manevra payı; askı gazı ≤ %50.', 'Uçuş süresi ≈ 0,8·Ah / I_ort; ağırlık sarmalına dikkat.', 'Kırmızı uyarı = gerçek hayatta arıza.'],
    further: 'Heksa kargo tasarımında yükü 500 g’dan 900 g’a çıkar; T/W hangi değerin altına düşünce atölye uyarı veriyor?',
  },

  // ------------------------------------------------------------------ 21.4 PID
  {
    id: 'l21-pid',
    level: 21,
    title: '21.4 Uçuş kartı ve PID ayarı',
    tagline: 'Hedef açıya hızlı, aşmadan, salınmadan',
    duration: '45 dk',
    parts: ['Drone atölyesi (PID ayarı)'],
    goals: ['Çift döngülü (açı → oran) kontrolü anlamak', 'Adım cevabında yükselme, aşım ve oturma süresini okumak', 'P, D ve FF ile cevabı düzeltmek'],
    theory: [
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
      { example: { title: 'Örnek 1: Aşım yüzdesi', q: `Oran darbesinde hedef ${OVX.sp} °/s. Grafikte cevabın tepesi ${OVX.peak} °/s. Aşım yüzde kaç? ±%5 oturma bandı hangi aralıktır?`, steps: [`Aşım = (tepe − hedef) / hedef = (${OVX.peak} − ${OVX.sp}) / ${OVX.sp} = ${fmt(OV_PCT / 100, 3)}.`, `Yüzde olarak %${fmt(OV_PCT, 1)}.`, `Oturma bandı: ${OVX.sp} ± ${fmt(OVX.sp * 0.05, 1)} → ${fmt(OVX.sp * 0.95, 1)} ile ${fmt(OVX.sp * 1.05, 1)} °/s arası.`], result: `Aşım %${fmt(OV_PCT, 1)}: “%12’den az” hedefini tutturmaz. D’yi artırmak ya da P’yi biraz azaltmak gerekir.`, verify: [OV_PCT, 16.1616, 1e-4] } },
      { example: { title: 'Örnek 2: PID’in bir adımı', q: `Hedef ${PIDX.sp} °/s, jiroskop ${PIDX.y} °/s okuyor; bir önceki okuma ${PIDX.yPrev} °/s idi. dt = ${fmt(PIDX.dt, 3)} s, Kp = ${fmt(PIDX.kp, 3)}, Ki = ${fmt(PIDX.ki, 2)}, Kd = ${sci(PIDX.kd, 0)}, I’nın eski değeri ${fmt(PIDX.iPrev, 3)}. Bu turda komut kaç olur? (FF = 0)`, steps: [`Hata = ${PIDX.sp} − ${PIDX.y} = ${PID_E} °/s.`, `P = ${fmt(PIDX.kp, 3)} × ${PID_E} = ${fmt(PID_P, 3)}.`, `I = ${fmt(PIDX.iPrev, 3)} + ${fmt(PIDX.ki, 2)} × ${PID_E} × ${fmt(PIDX.dt, 3)} = ${fmt(PID_I, 3)}.`, `Ölçümün değişim hızı = (${PIDX.y} − ${PIDX.yPrev}) / ${fmt(PIDX.dt, 3)} = ${bin(PID_DR)} °/s²; D = −${sci(PIDX.kd, 0)} × ${bin(PID_DR)} = ${fmt(PID_D, 3)}.`, `Komut = ${fmt(PID_P, 3)} + ${fmt(PID_I, 3)} − ${fmt(-PID_D, 3)} = ${fmt(PID_U, 3)}.`], result: `Komut ${fmt(PID_U, 3)} (gaz farkı olarak). P tek başına ${fmt(PID_P, 2)} isterdi; ölçüm hedefe hızla yaklaştığı için D bunun yarısını geri aldı. Sönüm tam olarak budur.`, verify: [PID_U, 0.061, 1e-6] } },
      { example: { title: 'Örnek 3: Mikser', q: `Toplam gaz ${fmt(MX.thr, 2)}. PID sağa yatış için ${fmt(MX.roll, 2)}, ileri yunuslama için ${fmt(MX.pitch, 2)} istiyor (yaw 0). Dört motorun komutu ne olur?`, given: ['Sağa yatış: sol motorlar +, sağ motorlar −', 'İleri: arka motorlar +, ön motorlar −'], steps: [`M1 (ön sağ) = ${fmt(MX.thr, 2)} − ${fmt(MX.roll, 2)} − ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[0], 2)}.`, `M2 (arka sağ) = ${fmt(MX.thr, 2)} − ${fmt(MX.roll, 2)} + ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[1], 2)}.`, `M3 (arka sol) = ${fmt(MX.thr, 2)} + ${fmt(MX.roll, 2)} + ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[2], 2)}.`, `M4 (ön sol) = ${fmt(MX.thr, 2)} + ${fmt(MX.roll, 2)} − ${fmt(MX.pitch, 2)} = ${fmt(MX_OUT[3], 2)}.`], result: `Komutlar ${MX_OUT.map((v) => fmt(v, 2)).join(' / ')}. Ortalamaları yine ${fmt(MX_OUT.reduce((a, b) => a + b, 0) / 4, 2)}: toplam itki yaklaşık aynı kalır, yalnızca dağılımı değişir.`, verify: [MX_OUT.reduce((a, b) => a + b, 0) / 4, MX.thr, 1e-9] } },
      { h: 'Sık yapılan hatalar' },
      { box: 'mistake', text: 'Aşımı görünce yalnızca P’yi kısmak: aşım azalır ama drone hantallaşır. Önce D ile sönüm ekle; P’yi ancak hızlı titreşim varsa azalt.' },
      { box: 'mistake', text: 'İki üç değeri aynı anda değiştirmek. Hangisinin neyi düzelttiğini bilemezsin. Her denemede tek değeri değiştir, manevrayı yeniden çalıştır, metrikleri karşılaştır.' },
      { h: 'Atölye ve gerçek drone' },
      { p: 'Atölyedeki PID sayıları Betaflight ölçeğindedir (dengeli profil: P 45, I 80, D 30, FF 120) ve gövdenin ataletine göre fiziksel kazançlara çevrilir; bu yüzden aynı sayılar küçük ve büyük drone’da makul uçar. Jiroskop gürültüsü, gazla artan gövde titreşimi ve motor gecikmesi modellenir. Eğik pervane ya da gevşek bir kol gibi mekanik arızalar modellenmez; gerçekte kötü ayarın en sık nedeni bunlardır.' },
      { box: 'tip', text: 'Gerçek drone’da D terimi gürültüyü de büyütür: D-terimi **alçak geçiren filtre**den geçer ve ölçümden (setpoint’ten değil) alınır. Motorlar sıcaksa D fazladır.' },
      { box: 'warn', text: 'Gerçek drone’da PID denemelerini pervaneler takılıyken masada yapma. Kötü bir ayar motorları bir anda tam gaza çıkarabilir; denemeyi açık alanda, drone’dan uzakta ve düşük irtifada yap.' },
      { recap: ['Dış döngü açı hatasını dönüş hızı hedefine, iç döngü (oran PID) hız hatasını motor komutuna çevirir.', 'Mikser: eksen komutları motor çiftleri arasında gaz farkı olarak dağıtılır; komşu pervaneler zıt döner.', 'P hız, D sönüm, I kalıcı hata, FF çubuk tepkisi.', 'Adım cevabı: yükselme süresi, aşım ve oturma süresiyle okunur.', 'Her denemede tek değeri değiştir; önce iç döngü, sonra dış döngü.'] },
      { check: [{ q: 'Hedef 300 °/s, tepe 318 °/s. Aşım yüzde kaç?', a: '(318 − 300) / 300 = %6. İyi ayar sınırının (%10) altında.' }, { q: 'D terimi neden hatadan değil ölçümden hesaplanır?', a: 'Çubuk aniden oynayınca hata sıçrar ve türevi çok büyük bir tekme üretir. Ölçüm sıçramaz; sönüm etkisi aynı kalır.' }, { q: 'Drone’u sola döndürmek (yaw) için hangi pervaneler hızlanır?', a: 'Saat yönünde dönenler (M2, M4): gövdeye saat yönünün tersine tepki torku verirler.' }, { q: 'Cevap hızlı ama hedef çevresinde saniyede 10–15 kez titriyor. İlk şüpheli hangisi?', a: 'P çok yüksek (ya da D çok düşük). P’yi azalt ya da D ile sönüm ekle.' }, { q: 'Askıda drone rüzgâra karşı hep birkaç derece yatık kalıyor ama düzeltmiyor. Hangi terim eksik?', a: 'I: sürekli bir dış etkiyi yalnızca biriken integral terimi tam olarak karşılar.' }] },
    ],
    world: { drone: { tab: 'pid' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **PID ayarı** sekmesi.',
    steps: [
      { text: 'PID sekmesinde **Oran darbesi (akro)** manevrasını çalıştır.', check: () => drone()?.tune?.kind === 'rate', why: 'Oran adımı iç döngüyü doğrudan dener: çubuk aniden tam sağa.' },
      { kind: 'measure', text: 'Metrik tablosunda **aşım** yüzde kaç?', unit: '%', answer: () => drone()?.tune?.metrics?.overshoot ?? 0, tol: 0.1, abs: 1, why: 'Dengeli profilde aşım ~%10: FF ve P birlikte hızlı tepki verir.' },
      { kind: 'predict', text: 'Roll **D**’yi 30’dan 5’e düşürürsen oran darbesinde ne görürsün?', options: ['Daha az aşım', 'Büyük aşım ve salınım', 'Hiç tepki yok', 'Daha yavaş yükselme, aşımsız'], answer: 1, why: 'Sönüm (D) azalınca P’nin itişini frenleyen kuvvet kalmaz.' },
      { text: 'Roll **P**’yi **110**’a, **D**’yi **5**’e çek ve oran darbesini yeniden çalıştır: **aşım %30’u aşsın**.', check: () => (drone()?.tune?.kind === 'rate' && (drone()?.tune?.metrics?.overshoot ?? 0) > 30) || false, why: 'Az sönümlü sistem: cevap hedefi aşar ve birkaç kez salınır (grafikte ~12 Hz titreşim).' },
      { text: '**Ayar görevi:** P, D ve FF’yi düzelt; oran darbesinde **aşım < %12**, salınım **≤ 1** olsun.', check: () => { const t = drone()?.tune; return t?.kind === 'rate' && t.metrics && t.metrics.overshoot < 12 && t.metrics.osc <= 1; }, why: 'D sönüm ekler, P’yi azaltmak itişi yumuşatır; FF çubuk tepkisini P’ye yük bindirmeden hızlandırır.' },
    ],
    quiz: [
      { q: 'Drone’un motorları uçuştan sonra çok sıcak ve titreşimli. Olası neden?', options: ['D çok yüksek', 'I çok düşük', 'Pil dolu', 'Pervane büyük'], answer: 0, explain: 'D gürültüyü büyütür: motorlar yüksek frekansta sürekli düzeltir.' },
      { q: 'Rüzgârda drone yavaşça bir yana kayıyor (açı modunda). Hangi terim düzeltir?', options: ['P', 'I', 'D', 'FF'], answer: 1, explain: 'Sürekli dış etkiye karşı integral birikir.' },
      { q: 'FF neye tepki verir?', options: ['Hataya', 'Çubuk (setpoint) değişimine', 'Pile', 'GPS’e'], answer: 1, explain: 'İleri besleme hatayı beklemeden komut verir.' },
    ],
    summary: ['Açı döngüsü → oran PID → mikser → motorlar.', 'Yükselme, aşım, oturma, salınım: adım cevabının dili.', 'P hız, D sönüm, I kalıcı hata, FF çubuk tepkisi.'],
    further: 'Gürültü kutusunu aç; D’yi 45’e çıkarınca motor komutlarındaki titreşim grafikte nasıl değişiyor?',
  },

  // ------------------------------------------------------------------ 21.5 uçuş modları
  {
    id: 'l21-mod',
    level: 21,
    title: '21.5 Uçuş modları',
    tagline: 'Akro, açı, irtifa tut, konum tut',
    duration: '35 dk',
    parts: ['Drone atölyesi (Uç)'],
    goals: ['Modların hangi sensörü ve döngüyü kullandığını bilmek', 'Klavye/joystick ile kalkış, askı ve iniş yapmak', 'Rüzgârda konum tutmayı gözlemek'],
    theory: [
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
    world: { drone: { tab: 'fly' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Uç** sekmesi.',
    steps: [
      { text: '**Uç** sekmesinde silahla ve kalk (**T** otomatik kalkış ya da W): drone en az **2 m** yükselsin.', check: () => (drone()?.flight?.maxAlt ?? 0) >= 2, why: 'Otomatik kalkış irtifa döngüsüyle 2–3 m’ye çıkar, sonra kumandayı sana bırakır.' },
      { kind: 'predict', text: '**Açı** modunda sağ çubuğu bırakırsan drone ne yapar?', options: ['Olduğu eğimde kalır', 'Düzleşir ama rüzgârla sürüklenebilir', 'Yere iner', 'Ters döner'], answer: 1, why: 'Açı modu hedef eğimi sıfıra çeker; konum tutmadığı için rüzgâr onu sürükler.' },
      { text: '**İrtifa tut** ya da **Konum tut** kipinde **10 saniye** uç.', check: () => (drone()?.flight?.modeT ?? 0) >= 10, why: 'Barometre ve (varsa) GPS döngüleri gazı ve eğimi senin yerine ayarlar.' },
      { kind: 'calc', text: 'Drone 5 m/s rüzgârda açı modunda bırakıldı ve 4 s boyunca rüzgârla aynı hızda sürüklendi. Ne kadar kaydı?', unit: 'm', answer: 20, tol: 0.02, why: '5 × 4 = 20 m. Konum tut modu bu kaymayı GPS ile sıfıra çeker.' },
    ],
    quiz: [
      { q: 'Hangi modda çubuğu bırakınca drone olduğu açıda kalır?', options: ['Açı', 'Akro', 'Konum tut', 'İrtifa tut'], answer: 1, explain: 'Akro yalnızca dönüş hızını kontrol eder; hız sıfır → açı sabit.' },
      { q: 'İrtifa tutma için hangi sensör gerekir?', options: ['GPS', 'Barometre (ya da lidar)', 'Kamera', 'Pusula'], answer: 1, explain: 'Hava basıncı yükseklikle düşer.' },
    ],
    summary: ['Akro: oran; Açı: eğim; İrtifa: + barometre; Konum: + GPS.', 'Mode 2: sol gaz/yaw, sağ pitch/roll.', 'Silahlanma koşulları ve failsafe güvenlik içindir.'],
    further: 'Rüzgârı 6 m/s yap ve sırasıyla açı, irtifa ve konum modlarında askıda kal; hangisinde ne kadar sürüklendiğini karşılaştır.',
  },

  // ------------------------------------------------------------------ 21.6 otonom görev
  {
    id: 'l21-gorev',
    level: 21,
    title: '21.6 Otonom görev kodu',
    tagline: 'kalkis(), git(), in(): drone’u kodla uçur',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)'],
    goals: ['Görev API’sini (kalkis, git, bekle, in, yukBirak) kullanmak', 'Koordinat sisteminde rota planlamak', 'Halka parkurunu ve hassas inişi kodla bitirmek'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Tarla ilaçlayan, köprü fotoğraflayan ya da paket taşıyan drone’ların çoğunu kimse çubukla uçurmaz: rota önceden yazılır, drone onu kendi başına uçar. Pilotun işi çubuk oynatmaktan **doğru sırayı düşünmeye** kayar: nereye, hangi yükseklikten, hangi hızla, ne zaman bekleyerek.' },
      { h: 'Görev kartı' },
      { p: 'Görev sekmesindeki kod Arduino’ya benzer: `setup()` bir kez çalışır. Hareket komutları **engelleyicidir**: `git(x, y, h)` drone hedefe varınca (ya da zaman aşımında) döner. Konumlar metre: **X doğu, Y kuzey, h yükseklik**. Uçuş kartı arka planda konum tutma ve PID döngülerini çalıştırır.' },
      { p: 'İki katman olduğunu aklında tut. Altta **uçuş kartı** vardır: dengeyi, yüksekliği ve konumu tutar (21.4 ve 21.5). Üstte senin kodun çalışır ve ona yalnızca hedef verir. Bir benzetme: sen yol tarifi veren yolcusun, uçuş kartı direksiyondaki sürücü. Benzetmenin bozulduğu yer: bu sürücü engelleri görmez. “Şuraya git” dediğinde arada bina varsa dümdüz içine uçar; yolu düşünmek tamamen senin işindir.' },
      { table: { head: ['Komut', 'Ne yapar'], rows: [['kalkis(h)', 'silahlan, h metreye tırman'], ['git(x, y, h)', 'noktaya uç (hizAyarla ile hız)'], ['ileri(m), don(°)', 'burnun yönüne göre hareket'], ['bekle(ms)', 'yerinde bekle'], ['in()', 'bulunduğu yere in, motorları kapat'], ['yukBirak()', 'paketi bırak'], ['irtifa(), konumX(), pil()', 'durum oku']] } },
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
    world: { drone: { tab: 'mission', mission: 'halka' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi.',
    steps: [
      { text: '**Görev** sekmesinde **Halka parkuru**nu seç ve örnek kodu çalıştır: dört halkadan sırayla geç.', check: () => { const m = drone()?.mission; return m?.id === 'halka' && m.ok; }, why: 'git() komutları her halkanın önünden ve arkasından geçen bir çizgi çizer.' },
      { kind: 'calc', text: 'Drone (0, 0)’dan (12, 16)’ya **4 m/s** ile düz uçuyor. Kaç saniye sürer?', unit: 's', answer: 5, tol: 0.03, why: 'Uzaklık √(12² + 16²) = 20 m; 20 / 4 = 5 s (hızlanma/yavaşlama hariç).' },
      { kind: 'predict', text: 'Hassas inişte `git()` ile hedefe varır varmaz `in()` dersen ne olur?', options: ['Tam merkeze iner', 'Sallanma bitmeden indiği için merkezden kayar', 'İnmez', 'Kalkış noktasına döner'], answer: 1, why: 'Drone hedefe varırken hâlâ biraz hızlıdır ve eğimlidir; kısa bekleme salınımı söndürür.' },
      { text: '**Kod görevi:** **Hassas iniş** görevini en az **★★** ile bitir (merkeze yakın in).', check: () => { const m = drone()?.mission; return m?.id === 'inis' && m.ok && m.stars >= 2; }, why: 'Yüksekten git → hedefin üstünde alçal → bekle → in: endüstriyel teslimat dronlarının iniş sırası.' },
      { text: '**Paket teslimatı** görevini bitir: paketi alana bırak ve eve dön.', check: () => { const m = drone()?.mission; return m?.id === 'teslimat' && m.ok; }, why: 'yukBirak() sonrası drone hafifler: askı gazı düşer, uçuş kartı I terimiyle bunu düzeltir.' },
    ],
    quiz: [
      { q: 'git(x, y, h) neden “engelleyici”dir?', options: ['Kod hata verir', 'Drone hedefe varmadan sonraki satıra geçilmez', 'Motoru durdurur', 'GPS’i kapatır'], answer: 1, explain: 'Sıralı görev mantığı basitleşir.' },
      { q: 'Bir binanın arkasındaki hedefe en güvenli rota?', options: ['Doğrudan alçak uçuş', 'Önce binadan yükseğe çık, sonra git, sonra alçal', 'Binanın içinden', 'Geri geri'], answer: 1, explain: 'Dikey ayırma çarpışmayı önler.' },
    ],
    summary: ['kalkis → git … → in; konumlar X doğu, Y kuzey, h yükseklik.', 'Yüksel → yatay git → alçal → bekle → in.', 'Görev kodu uçuş kartının üstünde çalışır; PID ve konum döngüleri arka planda.'],
    further: '**Kare çiz** görevinde köşelere `bekle(500)` ekleyerek ortalama sapmayı düşürmeyi dene; **Rüzgârlı gün**de hızı düşürmenin etkisini ölç.',
  },

  // ------------------------------------------------------------------ 21.7 engelden kaçınma ve keşif
  {
    id: 'l21-engel',
    level: 21,
    title: '21.7 Engel algılama ve keşif uçuşu',
    tagline: 'onMesafe() ile ağaçların arasından geç, hedefleri fotoğrafla',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)', 'Ön engel sensörü (ToF)'],
    goals: ['ToF mesafe sensörünün ölçüm ışınını ve sınırlarını anlamak', 'Durma mesafesini hıza göre hesaplamak', 'Sensörle karar veren bir döngü kurmak (ara → kay → ilerle)', 'Nokta listesiyle keşif rotası yazmak'],
    theory: [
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
    world: { drone: { tab: 'mission', mission: 'orman' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi. Orman görevi tasarıma ön engel sensörünü (ToF) kendisi ekler.',
    steps: [
      { text: '**Görev** sekmesinde **Orman geçidi**ni seç ve örnek kodu çalıştır: drone taçların altında kalarak açıklığa insin.', check: () => { const m = drone()?.mission; return m?.id === 'orman' && m.ok; }, why: 'Her sıranın önünde onMesafe() < 3 olunca drone yana kayar; geçidi bulunca ileri devam eder.' },
      { kind: 'calc', text: 'Drone **2 m/s** ile uçuyor, tepki süresi **0,2 s**, fren yavaşlaması **4 m/s²**. Engeli gördükten sonra kaç metrede durur?', unit: 'm', answer: 0.9, tol: 0.05, why: 'd = v·t_r + v²/(2a) = 2·0,2 + 4/8 = 0,4 + 0,5 = 0,9 m. Sensör eşiği (3 m) bunun epey üstünde: güvenli.' },
      { kind: 'predict', text: 'Aynı kodda `hizAyarla(1.5)` yerine `hizAyarla(6)` yazarsan en olası sonuç?', options: ['Daha hızlı ve aynı güvenlikte biter', 'Fren mesafesi ~16 kat artar; drone ağaca çarpabilir', 'Sensör daha uzağı görür', 'Drone yükselir'], answer: 1, why: 'v²/(2a): hız 4 kat → fren mesafesi 16 kat. Üstelik adımlar uzayınca sensör seyrek okunur.' },
      { text: '**Keşif görevi:** **Fotoğraf keşfi** görevini bitir: dört hedefin fotoğrafını çek ve eve in (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'kesif' && m.ok && m.stars >= 2; }, why: 'Dizi + for döngüsü: aynı git → bekle → fotoğraf sırası her hedefe uygulanır; sabit noktalar yerine liste kullanmak rotayı değiştirmeyi kolaylaştırır.' },
      { kind: 'predict', text: 'Ormanda drone sıranın önünde **iki ağacın arasındaki dar boşluğu** (gövdeden biraz geniş) geçit sanıp girmeye çalışıyor. Hangi düzeltme en doğru?', options: ['Daha hızlı uç', 'Işını “şişir”: tek çizgi yerine gövde genişliği kadar şeridi ya da birkaç açıyı (±10°) kontrol et', 'Sensörü kapat', 'Daha yüksekten uç'], answer: 1, why: 'Tek çizgi ışın dar boşluğu açık görür; gövdenin kendisi + pervaneler sığmaz. Gerçek sistemler çoklu ışın ya da derinlik haritası kullanır.' },
    ],
    quiz: [
      { q: 'ToF sensörü 20 ns’lik gidiş-dönüş süresi ölçtü. Engel kaç metrede? (c = 3·10⁸ m/s)', options: ['6 m', '3 m', '1,5 m', '0,3 m'], answer: 1, explain: 'd = c·t/2 = 3·10⁸ · 20·10⁻⁹ / 2 = 3 m.' },
      { q: 'Hız iki katına çıkarsa fren (yavaşlama) mesafesi?', options: ['Aynı kalır', 'İki katına çıkar', 'Dört katına çıkar', 'Yarıya iner'], answer: 2, explain: 'v²/(2a): karesel.' },
      { q: 'Orman görevinde neden taçların üstünden uçmak yasak?', options: ['Pil biter', 'Görev, sensörle engelden kaçınmayı öğretmek için 4,5 m tavan koyar (gerçekte: GPS’siz orman altı, kablo, tavan vb.)', 'Rüzgâr yok', 'Kamera çalışmaz'], answer: 1, explain: 'Gerçek uygulamalarda (orman envanteri, bina içi, köprü altı) yükselmek her zaman mümkün değildir.' },
    ],
    summary: ['ToF: d = c·t/2; ölçüm dar bir konidir, burnun yönüne bakar.', 'Durma mesafesi = v·t_r + v²/(2a): sık engelde yavaş uç.', 'Karar döngüsü: ölç → (kapalıysa) yana kay → (açıksa) ilerle; hedef listesi için dizi + for.'],
    further: 'Orman kodunda yana kayma adımını 1,5 m’den 1 m’ye düşür ve süreyi karşılaştır; ardından mesafeYon(±20) ile iki açıyı daha kontrol ederek dar boşluklara hiç girmeyen bir sürüm yaz.',
  },
  {
    id: 'l21-platform',
    level: 21,
    title: '21.8 Hareketli hedefe hassas iniş',
    tagline: 'GPS ile yaklaş, kamerayla kilitlen, göreli konumla in',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)', 'Aşağı bakan kamera (iniş işareti)'],
    goals: ['GPS ile göreli (kamera) konum ölçümünün farkını anlamak', 'Hareketli hedefe öngörüyle yaklaşmak', 'Güvenli bırakma yüksekliğini düşme hızından hesaplamak', 'Lidarın alttaki yüzeyi ölçtüğünü hesaba katmak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Gemiye dönen keşif drone’u, hareket hâlindeki teslimat aracının tavanına konan kargo drone’u, şarj istasyonuna inen bahçe drone’u: hepsinde hedef ya hareket eder ya da GPS’in gösterebileceğinden çok daha küçüktür. Metre hatalı bir ölçümle bir metrelik güverteye inilmez. Çözüm, yaklaşırken ölçüm kaynağını değiştirmektir.' },
      { h: 'İki aşamalı yaklaşma' },
      { p: 'Uzaktayken araç konumu GPS’ten gelir (`hedefX/Y`): metre düzeyinde doğrudur, yaklaşmaya yeter. Güvertenin 1,6 × 1,0 m olduğunu düşün: iniş için **santimetre** gerekir. Aşağı bakan kamera iniş işaretini görünce (`isaretGor()`) **göreli** konumu verir (`isaretX/Y`): drone’un kendi GPS hatası bu farkta **sadeleşir**, çünkü hedef = kendi tahminim + göreli fark.' },
      { p: '**Mutlak** ölçüm “haritada neredeyim” der, **göreli** ölçüm “hedef benden ne kadar uzakta” der. İkinci soru birincisinden çok daha kolay yanıtlanır. Bir benzetme: gözün kapalı bir odada kapıyı adım sayarak bulmaya çalışmak GPS’le inmeye benzer; gözünü açıp kapı koluna uzanmak kamerayla inmeye. Benzetmenin bozulduğu yer: kamera işareti yalnızca yakından ve aşağı bakarken görür. Uzaktan yaklaşmak için yine haritaya (GPS’e) ihtiyacın vardır.' },
      { table: { head: ['Ölçüm', 'Kaynak', 'Doğruluk', 'Ne zaman'], rows: [['hedefX/Y', 'araçtaki GPS vericisi', '~1 m', 'uzaktan yaklaşma'], ['isaretX/Y', 'kamera + işaret', '~2 cm', 'işaret görüş alanındayken'], ['mesafe()', 'alttaki lidar', '~1 cm', 'alttaki yüzeye (güverteye!) uzaklık']] } },
      { h: 'Öngörü ve alçalma' },
      { p: 'Araç 1,2 m/s gider; hedefi o an olduğu yere verirsen drone hep geride kalır. Aracın hızını iki ölçüm arasındaki farktan kestir ve **biraz ilerisini** (≈ 0,6 s) hedefle. Yalnızca işaret ortadayken (**d < 0,4 m**) alçal, kaçırırsan yüksel: bu, gerçek hassas iniş sistemlerinin de kullandığı “**koni**” kuralıdır.' },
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
    world: { drone: { tab: 'mission', mission: 'platform' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Hareketli araca iniş**.',
    steps: [
      { text: '**Hareketli araca iniş** görevini örnek kodla çalıştır: drone güvertedeki işarete insin (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'platform' && m.ok && m.stars >= 2; }, why: 'GPS ile aracın üstüne gelir, işaret görününce göreli konumla kilitlenir, ortadayken alçalır ve güvertenin ~20 cm üstünde motorları kapatır.' },
      { kind: 'calc', text: 'Drone güvertenin **0,2 m** üstünde motorları kapattı. Güverteye çarpma hızı kaç m/s? (g = 9,81 m/s²)', unit: 'm/s', answer: 1.98, tol: 0.05, why: 'v = √(2·9,81·0,2) = √3,92 ≈ 1,98 m/s: iniş takımının dayanacağı bir hız.' },
      { kind: 'predict', text: 'Drone’un GPS’i 0,8 m kuzeye kaymış. Hedefi `konumX() + isaretX()` ile verdiğinde ne olur?', options: ['Drone da 0,8 m kuzeye iner', 'Kayma sadeleşir: hedef de aynı tahmin çerçevesinde olduğu için drone işarete iner', 'Drone hiç alçalmaz', 'İşaret görünmez olur'], answer: 1, why: 'Kendi tahmini konumuna, kamerayla ölçülen göreli farkı ekler; sonra yine aynı tahmine göre uçar. Ortak hata iki tarafta da vardır ve birbirini götürür.' },
      { kind: 'predict', text: 'Araç **daha hızlı** (3 m/s) gitseydi, öngörü süresini (0,6 s) ne yapmak gerekirdi?', options: ['Kısaltmak', 'Aynı bırakmak ya da biraz uzatmak; asıl sorun drone’un hızlanma gecikmesi', 'Sıfır yapmak', 'Negatif yapmak'], answer: 1, why: 'Öngörü, drone’un tepki gecikmesini telafi eder; hedef hızlandıkça gecikmenin yol karşılığı (v·t) büyür, kalan hata da artar.' },
    ],
    quiz: [
      { q: 'İşaret kamerası neden GPS’ten daha iyi iniş sağlar?', options: ['Daha uzaktan görür', 'Göreli konum verir; iki taraftaki ortak GPS hatası sadeleşir', 'Rüzgârı ölçer', 'Pil harcamaz'], answer: 1, explain: 'Hassas iniş göreli konumla yapılır (IR-LOCK, ArUco işaretleri, RTK GPS).' },
      { q: '1 m yükseklikten motor kapatan drone güverteye kaç m/s ile çarpar?', options: ['~1 m/s', '~2 m/s', '~4,4 m/s', '~10 m/s'], answer: 2, explain: 'v = √(2·9,81·1) ≈ 4,43 m/s: iniş takımının sınırının üstünde.' },
      { q: 'Lidarlı drone güvertenin üstüne gelince irtifa ölçümü neden aniden azalır?', options: ['Lidar bozulur', 'Lidar alttaki yüzeye uzaklığı ölçer; güverte yerden 0,68 m yüksek', 'Barometre karışır', 'GPS kopar'], answer: 1, explain: 'Menzil sensörü “yerden yükseklik” değil “alttaki yüzeye uzaklık” verir.' },
    ],
    summary: ['Uzakta GPS, yakında kamera: göreli ölçüm ortak hatayı sadeleştirir.', 'Hareketli hedefte hızı kestir, ilerisini hedefle; yalnızca ortadayken alçal.', 'Bırakma yüksekliği: v = √(2gh); lidar alttaki yüzeyi ölçer.'],
    further: 'Örnek kodda öngörü süresini 0 ve 1,2 s yapıp iniş süresini ve işarete uzaklığı karşılaştır; ardından alçalma hızını işaretin merkezden uzaklığına göre kademeli yap (yakında hızlı, kenarda yavaş).',
  },
  {
    id: 'l21-aski',
    level: 21,
    title: '21.9 Askılı yük: drone ve sarkaç',
    tagline: 'İpteki yük bir sarkaçtır: yavaş hızlan, salınımı bekle, yere koy',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', '3 m ip + paket'],
    goals: ['Askılı yükün sarkaç gibi davrandığını ve periyodunu hesaplamak', 'İvmenin yükü ne kadar açılandırdığını bulmak', 'Yükü havadan bırakmanın çarpma hızını hesaplamak', 'Sensörle (salınım, yukYerde) karar veren bir teslimat yazmak'],
    theory: [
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
    world: { drone: { tab: 'mission', mission: 'aski' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Askılı yük**.',
    steps: [
      { text: '**Askılı yük** görevini örnek kodla çalıştır: paket alana yumuşakça konsun (en az ★★).', check: () => { const m = drone()?.mission; return m?.id === 'aski' && m.ok && m.stars >= 2; }, why: 'Yavaş seyir, hedefte salınımı bekleme ve 0,25 m’lik alçalma adımları paketi ~0,5 m/s ile yere koyar.' },
      { kind: 'calc', text: '3 m ipteki paketin salınım periyodu kaç saniye? (g = 9,81 m/s²)', unit: 's', answer: 3.47, tol: 0.05, why: 'T = 2π·√(3/9,81) = 2π·0,553 ≈ 3,47 s.' },
      { kind: 'calc', text: 'Drone yatayda **2 m/s²** ile hızlanıyor. İp düşeyle kaç derece açı yapar?', unit: '°', answer: 11.5, tol: 0.3, why: 'tan θ = a/g = 2/9,81 = 0,204 → θ ≈ 11,5°.' },
      { kind: 'predict', text: 'Paketi yerden **1 m** yüksekte bırakırsan ne olur?', options: ['Yumuşakça konar', 'Yere ~4,4 m/s ile çarpar; üstelik salınıyorsa hedeften kayar', 'Havada kalır', 'Drone düşer'], answer: 1, why: 'v = √(2·9,81·1) ≈ 4,4 m/s: hassas yük için fazla. Örnek kod paket yere değdikten sonra ipi çözer.' },
    ],
    quiz: [
      { q: 'Askılı yükün salınım periyodu neye bağlıdır?', options: ['Yükün kütlesine', 'İpin boyuna (ve g’ye)', 'Drone’un hızına', 'Pil gerilimine'], answer: 1, explain: 'T = 2π√(L/g): kütle sadeleşir. Uzun ip daha yavaş salınır.' },
      { q: 'Salınımı azaltmanın en basit yolu nedir?', options: ['Daha hızlı uçmak', 'Yavaş ve yumuşak hızlanmak, hedefte beklemek', 'İpi kısaltıp hızlı dönmek', 'Motorları kapatmak'], answer: 1, explain: 'Denge açısı ivmeyle orantılı: küçük ivme küçük salınım demektir.' },
      { q: 'Paket yere değince ip neden gevşer?', options: ['Paket hafifler', 'Yer paketi taşır; ip artık çekmek zorunda değildir', 'İp kopar', 'Drone yükselir'], answer: 1, explain: 'İp yalnızca çeker; zemin tepkisi ağırlığı karşılayınca gerilme sıfıra iner, salinim() de 0 olur.' },
    ],
    summary: ['İpteki yük sarkaçtır: T = 2π√(L/g), kütleden bağımsız.', 'İvme a → denge açısı tan θ = a/g; yavaş uç.', 'Salınımı sensörle bekle, yere koy, sonra ipi çöz.'],
    further: 'hizAyarla(2) yerine 6 ile uç: en büyük salınım ve bekleme süresi nasıl değişti? Sonra hedefte `yonel(14 − k·salinimX(), …)` gibi küçük düzeltmelerle salınımı söndürmeyi dene; k’nin işareti önemli.',
  },
  {
    id: 'l21-yasak',
    level: 21,
    title: '21.10 Yol planlama: yasak bölgeler ve BFS',
    tagline: 'Haritayı ızgaraya böl, genişlik öncelikli ara, ara noktaları kısalt',
    duration: '45 dk',
    parts: ['Drone atölyesi (Görev)'],
    goals: ['Haritayı hücrelere bölüp engelleri “kapalı hücre” olarak işaretlemek', 'Genişlik öncelikli aramanın (BFS) en kısa ızgara yolunu neden bulduğunu anlamak', 'onceki[] dizisiyle yolu hedeften geri izlemek', 'Görüş hattı kontrolüyle ızgara yolunu birkaç ara noktaya indirmek', 'GPS hatası için güvenlik payı bırakmak'],
    theory: [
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
    world: { drone: { tab: 'mission', mission: 'yasak' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Yasak bölgeler**.',
    steps: [
      { text: '**Yasak bölgeler** görevini örnek kodla çalıştır: drone bölgelere girmeden (26, 24) pistine insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'yasak' && m.ok && m.stars >= 3; }, why: 'BFS en kısa ızgara yolunu bulur, görüş hattı onu üç ara noktaya indirir; 1,5 m pay GPS hatasını karşılar.' },
      { kind: 'calc', text: 'Izgara X ve Y’de **−10 … 34 m** aralığını **2 m** adımla kaplıyor (iki uç dahil). Toplam kaç hücre var?', unit: 'hücre', answer: 529, tol: 0.5, why: 'Her eksende (34 − (−10)) / 2 + 1 = 23 hücre; 23 × 23 = 529. Bu yüzden diziler 529 elemanlı.' },
      { kind: 'calc', text: 'BFS yolu **26 hücre** (başlangıç ve hedef dahil), hücreler 2 m arayla. Drone bu basamaklı yolu aynen uçsa kaç metre yol alır?', unit: 'm', answer: 50, tol: 0.5, why: '26 hücre arasında 25 adım vardır: 25 × 2 = 50 m. Görüş hattıyla kısaltılmış yol ~44,5 m.' },
      { kind: 'predict', text: 'Hedefe hiç yol yoksa (tüm geçitler kapalı) BFS ne yapar?', options: ['Sonsuza dek döner', 'Kuyruk boşalır ve onceki[hedef] −1 kalır: “yol yok” denebilir', 'En yakın bölgeden geçen bir yol döndürür', 'Rastgele bir yol bulur'], answer: 1, why: 'Her hücre en çok bir kez kuyruğa girer; açık hücreler bitince arama durur. Örnek kod bu durumda “Yol bulunamadı!” yazar ve kalkmaz.' },
    ],
    quiz: [
      { q: 'BFS neden en kısa (en az adımlı) ızgara yolunu bulur?', options: ['Rastgele denediği için', 'Hücreleri başlangıca uzaklık sırasıyla ziyaret ettiği için: hedefe ilk varış en kısa yoldandır', 'Her yolu sonuna kadar denediği için', 'Hedefe doğru baktığı için'], answer: 1, explain: 'Kuyruk “önce yakınlar” sırasını korur; bu, kenar ağırlıkları eşit olan ızgaralarda en kısa yolu verir.' },
      { q: 'onceki[] dizisi ne işe yarar?', options: ['Ziyaret sayısını tutar', 'Her hücreye hangi hücreden gelindiğini saklar; yol hedeften geri izlenir', 'Yasak hücreleri işaretler', 'Hızı saklar'], answer: 1, explain: '−1 = henüz ziyaret edilmedi; aynı dizi hem “görüldü mü” hem “nereden” bilgisini taşır.' },
      { q: 'Güvenlik payı neden gerekir?', options: ['Pil tasarrufu için', 'GPS hatası ve köşelerdeki taşma drone’u planlanan çizgiden saptırır', 'Yasak bölgeler hareket ettiği için', 'BFS daha hızlı çalışsın diye'], answer: 1, explain: 'Plan bölgelerin pay kadar dışından geçer; gerçek uçuştaki sapma bu payın içinde kalır.' },
    ],
    summary: ['Engeller → kapalı hücreler; pay GPS hatasını karşılar.', 'BFS + onceki[] → en kısa ızgara yolu, hedeften geri izlenir.', 'Görüş hattıyla basamakları birkaç ara noktaya indir.'],
    further: 'PAY’ı 0,5 ve 3 yap: hangisinde yol bulunamıyor, hangisinde bölgeye giriliyor? Ardından 8 komşulu ızgara dene (çapraz adımlar √2·H): görüş hattı kısaltması olmadan yol ne kadar kısalır?',
  },
  {
    id: 'l21-hat',
    level: 21,
    title: '21.11 Hat izleme: P denetimi ve ileri bakış',
    tagline: 'Hatta olan sapmayı düzelt, hat boyunca ileriye bak, virajda yavaşla',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', 'Aşağı bakan kamera'],
    goals: ['Kameranın yerde gördüğü alanın yükseklikle büyüdüğünü hesaplamak', 'Hedef noktayı “yana düzeltme + ileri bakış” olarak kurmak', 'İleri bakış mesafesi ve hızın viraj kesmeye etkisini görmek', 'Sapmayı karesel ortalamayla ölçmek'],
    theory: [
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
    world: { drone: { tab: 'mission', mission: 'hat' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Boru hattı denetimi**.',
    steps: [
      { text: '**Boru hattı denetimi** görevini örnek kodla çalıştır: drone hattın %90’ından fazlasını izleyip eve insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'hat' && m.ok && m.stars >= 3; }, why: 'Yana düzeltme (KP = 1,5) drone’u hattın üstünde tutar, 3 m ileri bakış hat boyunca taşır; 2 m/s’de virajlarda açılmaz.' },
      { kind: 'calc', text: 'Kamera yerde **0,45·h** yarıçaplı daire görüyor. Drone **8 m**’deyse hattı görmek için en çok kaç metre yana sapabilir?', unit: 'm', answer: 3.6, tol: 0.05, why: '0,45 × 8 = 3,6 m. 4 m’de bu 1,8 m’ye iner: alçak uçuşta hat kolayca kaybolur.' },
      { kind: 'calc', text: 'Drone hattın **1 m** solunda; hat tam kuzeye gidiyor. KP = 1,5, ileri bakış 3 m. Hedef nokta drone’dan kaç metre uzakta? (doğu 1,5 m, kuzey 3 m)', unit: 'm', answer: 3.35, tol: 0.05, why: '√(1,5² + 3²) = √11,25 ≈ 3,35 m. Hedef hem hatta doğru hem ileride: drone çapraz yaklaşır.' },
      { kind: 'predict', text: 'Hızı 2 m/s’den **3 m/s**’ye çıkarırsan sapma ne olur?', options: ['Değişmez', 'Virajlarda drone dışa açılır, ortalama sapma büyür', 'Azalır, çünkü daha az zaman geçer', 'Drone hattı hiç göremez'], answer: 1, why: 'Hızlı giden drone’un yönünü değiştirmesi için daha büyük ivme gerekir; konum denetimi gecikir ve virajın dışına taşar (örnekte 0,6 m → ~1,1 m).' },
    ],
    quiz: [
      { q: 'İleri bakış (L) terimi olmadan ne olur?', options: ['Drone daha hızlı gider', 'Drone hattın üstüne gelir ve orada durur; hat boyunca ilerlemez', 'Hattı kaybeder', 'Hiçbir şey'], answer: 1, explain: 'Yalnız düzeltme terimi hatta en yakın noktayı hedefler: varınca hedef konumla aynı olur.' },
      { q: 'Kamera neden yükseklikle daha geniş alan görür?', options: ['Daha parlak olduğu için', 'Görüş açısı sabit: yarıçap ≈ h·tan(açı/2), yükseklikle orantılı', 'Pil daha çok harcandığı için', 'Görmez'], answer: 1, explain: 'Aynı açı daha uzaktaki yerde daha büyük daire kaplar.' },
      { q: 'Sapmayı RMS ile ölçmek neyi öne çıkarır?', options: ['Küçük sapmaları', 'Büyük sapmaları (kareleri alındığı için)', 'Süreyi', 'Pil tüketimini'], answer: 1, explain: 'Birkaç kötü viraj RMS’i belirgin artırır; puan buna göre düşer.' },
    ],
    summary: ['Kamera alanı yükseklikle büyür: 0,45·h.', 'Hedef = konum + KP·sapma + L·yön (saf takip).', 'Hız ve L virajda kesmeyi belirler; RMS ile ölç.'],
    further: 'ILERI’yi 1,5 / 3 / 5 m ve hızı 2 / 3 m/s yap; görev sonucu yazan sapmayı bir tabloya geçir. Hangi birleşim en kısa sürede en az sapmayı veriyor?',
  },
  {
    id: 'l21-kule',
    level: 21,
    title: '21.12 Kule denetimi: kutupsal koordinat ve yönelim',
    tagline: 'Bir yapının çevresinde eşit aralıklı noktalar üret, kamerayı yapıya çevir',
    duration: '35 dk',
    parts: ['Drone atölyesi (Görev)', 'GPS + pusula', 'Ön kamera'],
    goals: ['Bir merkez çevresindeki noktaları kutupsal koordinatla (R, a) hesaplamak', 'Konum ile yönelimi (burun yönü) ayrı ayrı denetlemek', 'Bir noktaya dönmek için atan2 ile yön açısını bulmak', 'İç içe döngülerle (yükseklik × yan) denetim planı kurmak'],
    theory: [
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
      { p: 'Bir yandan ötekine düz uçarken yol kuleye **R·cos 45° ≈ 0,71·R** kadar yaklaşır. R = 7 m’de bu ~5 m: 3 m’lik kule için güvenli. R’yi çok küçültürsen köşeden geçerken kuleye çarparsın.' },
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
    world: { drone: { tab: 'mission', mission: 'kule' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Kule denetimi**.',
    steps: [
      { text: '**Kule denetimi** görevini örnek kodla çalıştır: drone 8 geçerli fotoğrafı çekip eve insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'kule' && m.ok && m.stars >= 3; }, why: 'İç döngü dört yanı (a = k·90°), dış döngü iki yüksekliği dolaşır; bak() her fotoğraftan önce kamerayı kuleye çevirir.' },
      { kind: 'calc', text: 'Kule (10, 15)’te, R = 7 m. **a = 90°** (kuzey) noktasının **y** koordinatı kaç?', unit: 'm', answer: 22, tol: 0.05, why: 'y = 15 + 7·sin 90° = 22; x = 10 + 7·cos 90° = 10.' },
      { kind: 'calc', text: 'Drone (17, 15)’te, kule (10, 15)’te. Kuleye bakmak için burun açısı kaç derece olmalı? (0 = doğu, 90 = kuzey)', unit: '°', answer: 180, tol: 0.5, why: 'atan2(15 − 15, 10 − 17) = atan2(0, −7) = 180°: batıya bak.' },
      { kind: 'predict', text: 'Koddan **bak(TX, TY)** satırını silersen ne olur?', options: ['Hiçbir şey; drone zaten kuleye bakar', 'Fotoğraflar gidiş yönüne bakar; geçerli fotoğraf sayısı düşer (0/8)', 'Drone kuleye çarpar', 'Fotoğraf çekilmez'], answer: 1, why: 'git() burnu gidiş yönüne çevirir: doğudan kuzeye giderken burun kuzeybatıya bakar, kule güneyde kalır.' },
    ],
    quiz: [
      { q: 'Merkezden R uzaklıkta, a açısındaki noktanın x’i nedir?', options: ['TX + R·sin a', 'TX + R·cos a', 'R·a', 'TX·cos a'], answer: 1, explain: 'Kutupsal → kartezyen: x = R·cos a, y = R·sin a (merkeze eklenerek).' },
      { q: 'Çok rotorlu drone için “gittiği yön” ile “baktığı yön” arasındaki ilişki?', options: ['Her zaman aynı', 'Bağımsız: yaw ayrı denetlenir', 'Her zaman zıt', 'Baktığı yön değiştirilemez'], answer: 1, explain: 'Drone yatma ile her yöne kayar; yaw ayrı bir eksendir.' },
      { q: 'İki komşu yan noktası arasında düz uçarken kuleye en çok ne kadar yaklaşılır (R = 7)?', options: ['7 m', '~5 m (R·cos 45°)', '0 m', '3,5 m'], answer: 1, explain: 'Kirişin ortası merkeze R·cos(45°) uzaklıktadır.' },
    ],
    summary: ['Merkez çevresi: x = TX + R·cos a, y = TY + R·sin a.', 'Konum ve yaw ayrıdır: fotoğraftan önce bak() ile kameraya yön ver.', 'Kirişler kuleye 0,71·R kadar yaklaşır: R’yi güvenli seç.'],
    further: 'Dört yan yerine 8 eşit açı ve üç yükseklik (5, 10, 15 m) kullan; 24 fotoğraflık bir “sarmal” plan yap. Süre ve pil (mAh) nasıl değişiyor?',
  },
  {
    id: 'l21-cati',
    level: 21,
    title: '21.13 Çatı takibi: lidar, ön sensör ve yerden yükseklik',
    tagline: 'Altındaki yüzeyi lidarla, öndeki duvarı ön sensörle gör; önce yüksel, sonra ilerle',
    duration: '40 dk',
    parts: ['Drone atölyesi (Görev)', 'Alt lidar', 'Ön ToF sensörü'],
    goals: ['İrtifa (kalkış noktasına göre) ile yerden yüksekliği (AGL) ayırmak', 'Altındaki yüzeyin yüksekliğini irtifa − lidar ile bulmak', 'Lidarın yalnız aşağıyı gördüğünü, basamaklar için ileriye bakmak gerektiğini anlamak', '“Önce yükseklik, sonra ilerleme” kuralıyla güvenli denetim yazmak'],
    theory: [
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
    world: { drone: { tab: 'mission', mission: 'cati' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Çatı takibi**.',
    steps: [
      { text: '**Çatı takibi** görevini örnek kodla çalıştır: drone yolun %75’inden fazlasında 1,5–4,5 m AGL’de kalsın ve piste insin (★★★).', check: () => { const m = drone()?.mission; return m?.id === 'cati' && m.ok && m.stars >= 3; }, why: 'Lidar yüzeyi, ön sensör basamağı gösterir; yükseklik hatası büyükken ilerlemeyen drone kenarlarda bile bandın içinde kalır.' },
      { kind: 'calc', text: 'İrtifa **10 m**, lidar **3 m** okuyor. Altındaki çatı kaç metre yüksekliğinde?', unit: 'm', answer: 7, tol: 0.05, why: 'Yüzey = irtifa − lidar = 10 − 3 = 7 m (2. bina).' },
      { kind: 'predict', text: 'Koddan ön sensör (onMesafe) kısmını silip yalnız “yüzey + 3” yüksekliğinde uçarsan ne olur?', options: ['Aynı başarıyla biter', '2 m’lik çatıda 5 m’de uçarken 7 m’lik binanın duvarına çarpar', 'Daha hızlı ve daha iyi biter', 'Kalkamaz'], answer: 1, why: 'Lidar yeni binayı ancak üstüne gelince görür; 5 m’deki drone 7 m’lik duvara o andan önce çarpar.' },
    ],
    quiz: [
      { q: 'İrtifa ile yerden yükseklik (AGL) arasındaki fark nedir?', options: ['Aynı şeydir', 'İrtifa kalkış noktasına, AGL altındaki yüzeye göredir', 'AGL her zaman büyüktür', 'İrtifa lidarla ölçülür'], answer: 1, explain: 'Bina üstünde AGL küçülür, irtifa değişmez.' },
      { q: 'Neden ön sensör gerekir?', options: ['Lidar pahalı olduğu için', 'Lidar yalnız aşağıyı görür; yüksek bir basamağı ancak üstüne gelince fark eder', 'GPS için', 'Gerekmez'], answer: 1, explain: 'Basamağı önceden görmek için ileriye bakan bir sensör gerekir.' },
      { q: '“Önce yükseklik, sonra ilerleme” kuralı neyi önler?', options: ['Pil tüketimini', 'Tırmanırken/inerken ilerleyip AGL bandının dışına çıkmayı (ve çarpmayı)', 'GPS hatasını', 'Rüzgârı'], answer: 1, explain: 'Yükseklik hatası büyükken ilerlemek, kenarlarda bandın dışında yol almak demektir.' },
    ],
    summary: ['AGL = irtifa − yüzey; yüzey = irtifa − lidar.', 'Lidar aşağıyı, ön sensör ileriyi görür: basamak için ikisi birlikte.', 'Yükseklik hatası büyükken ilerleme.'],
    further: 'ADIM’ı 1,5’ten 3’e, hızı 1,5’ten 3 m/s’ye çıkar: yolun yüzde kaçı bantta kalıyor, süre ne kadar kısalıyor? Sonra AGL’yi 2 m yap; ön sensörün tetik mesafesini neden büyütmen gerekir?',
  },
  {
    id: 'l21-ikmal',
    level: 21,
    title: '21.14 Rüzgârda hava ikmali: sürüklenmeyi hesapla',
    tagline: 'Paket rüzgârla birlikte düşer: bırakma noktasını rüzgâra karşı kaydır',
    duration: '35 dk',
    parts: ['Drone atölyesi (Görev)', 'Anemometre (ruzgarX/Y)', 'Paraşütlü yük'],
    goals: ['Paraşütlü yükün düşüş süresini yükseklik ve iniş hızından hesaplamak', 'Sürüklenme = rüzgâr × süre bağıntısını kullanmak', 'Türbülanslı ölçümü ortalamayla yumuşatmak', 'Bırakmadan önce durmanın (ilk hız) önemini görmek'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Sel, deprem ya da çığ sonrası yolu kapanmış bir köye ilaç ve su ulaştırmanın en hızlı yolu havadan atmaktır. İnecek düz bir yer yoksa paket paraşütle bırakılır. İlk hava ikmallerinde paketlerin çoğu hedefin yüzlerce metre uzağına düşerdi; nedeni hep aynıydı: **rüzgâr**. Paket bırakıldıktan sonra artık kimsenin kontrolünde değildir, o yüzden bütün hesap bırakmadan **önce** yapılır.' },
      { h: 'Paket nereye düşer?' },
      { p: 'Paraşüt açılınca paket kısa sürede sabit bir iniş hızına (burada **~4 m/s**) ulaşır. **h** metreden bırakılan paket yaklaşık **t ≈ h / 4** saniyede yere iner. Bu sürede havayla birlikte hareket eder: yatayda **rüzgâr hızına** yetişir (~0,6 s) ve rüzgârla sürüklenir.' },
      { p: '**Neden sabit hız?** Paraşütün hava direnci hızın karesiyle büyür. Paket hızlandıkça direnç artar ve bir noktada ağırlığa eşitlenir; ondan sonra hız değişmez. Buna **limit hız** denir. Yatayda da aynı şey olur: hava paketi iter, paket kısa sürede havanın hızına ulaşır ve ondan sonra havayla birlikte taşınır. Nehre bırakılan bir yaprak gibidir; benzetmenin bozulduğu yer, yaprağın suya değdiği an akıntıya kapılmasıdır. Paket ise rüzgâra yetişene kadar yarım saniye kadar geride kalır, formüldeki küçük düzeltme oradan gelir.' },
      { formula: 't ≈ h / 4 − 0,3        sürüklenme ≈ rüzgâr × t', where: 'h: bırakma yüksekliği (m), 4 m/s: paraşütlü iniş hızı, 0,3 s: paketin rüzgâra yetişme gecikmesinin düzeltmesi' },
      { p: '**Sürüklenme ≈ rüzgâr × (t − 0,3 s)**. 14 m’den, 4 m/s rüzgârda: t ≈ 3,5 s → paket ~13 m sürüklenir. Bu yüzden bırakma noktası hedeften rüzgârın **geldiği yöne** doğru o kadar kaydırılır: **bx = hedefX − rüzgârX · t**, **by = hedefY − rüzgârY · t**.' },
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
float t = irtifa() / 4.0 - 0.3;  // düşüş süresi (s)
float bx = TX - wx * t;          // bırakma noktası: rüzgâra karşı
float by = TY - wy * t;` },
      { box: 'tip', text: 'Bıraktıktan sonra bir süre bekle: paket inmeden eve dönersen sonucu göremezsin. Sonucu Seri monitördeki 📦 satırında görürsün.' },
      { box: 'mistake', text: 'Tam hedefin üstünden bırakmak: 14 m’den, ~4 m/s rüzgârda paket hedeften ~13 m uzağa, ağaçların arasına düşer.' },
      { box: 'mistake', text: 'Bırakma noktasına varır varmaz `yukBirak()` demek. Paketin ilk yatay hızı drone’un hızıdır; drone hâlâ kayıyorsa paket o yönde fazladan yol alır. Örnek kod bu yüzden önce `bekle(1500)` ile durur.' },
      { example: { title: 'Örnek 1: Düşüş süresi ve sürüklenme', q: `Paket ${D1.h} m’den bırakılıyor, rüzgâr ${D1.w} m/s. Düzeltmeli formülle düşüş süresi ve sürüklenme ne kadar?`, steps: [`t = h / 4 − 0,3 = ${D1.h} / 4 − 0,3 = ${fmt(fallT(D1.h), 1)} s.`, `Sürüklenme = ${D1.w} × ${fmt(fallT(D1.h), 1)} = ${fmt(D1.w * fallT(D1.h), 1)} m.`], result: `${fmt(fallT(D1.h), 1)} saniyede ${fmt(D1.w * fallT(D1.h), 1)} m. Hedef pisti 2 m yarıçaplıdır: rüzgârı hesaba katmayan bir bırakış hedefi on kat farkla ıskalar.`, verify: [D1.w * fallT(D1.h), 23.5, 1e-9] } },
      { example: { title: 'Örnek 2: Bırakma noktası', q: `Hedef (${D2.tx}, ${D2.ty}). Ortalama rüzgâr ruzgarX = ${fmt(D2.wx, 1)}, ruzgarY = ${fmt(D2.wy, 1)} m/s ölçüldü. Paket ${D2.h} m’den bırakılacak. Drone hangi noktada durmalı?`, given: ['bx = hedefX − rüzgârX · t', 'by = hedefY − rüzgârY · t'], steps: [`t = ${D2.h} / 4 − 0,3 = ${fmt(D2_T, 1)} s.`, `bx = ${D2.tx} − ${fmt(D2.wx, 1)} × ${fmt(D2_T, 1)} = ${fmt(D2_B[0], 1)}.`, `by = ${D2.ty} − (${fmt(D2.wy, 1)}) × ${fmt(D2_T, 1)} = ${D2.ty} + ${fmt(-D2.wy * D2_T, 1)} = ${fmt(D2_B[1], 1)}.`], result: `Bırakma noktası (${fmt(D2_B[0], 1)}; ${fmt(D2_B[1], 1)}): hedefin ${fmt(-D2_B[0] + D2.tx, 1)} m batısı ve ${fmt(D2_B[1] - D2.ty, 1)} m kuzeyi. Rüzgâr doğuya ve güneye estiği için drone kuzeybatıda durur; toplam kaydırma ${fmt(Math.hypot(D2_B[0] - D2.tx, D2_B[1] - D2.ty), 1)} m.`, verify: [Math.hypot(D2_B[0] - D2.tx, D2_B[1] - D2.ty), Math.hypot(D2.wx, D2.wy) * D2_T, 1e-9] } },
      { example: { title: 'Örnek 3: Ortalamanın ve durmanın değeri', q: `Tek bir anemometre okuması hamleler yüzünden ${fmt(D3.err, 1)} m/s yanılabiliyor; düşüş süresi ${fmt(D2_T, 1)} s. Bu hata pakette kaç metre eder? ${D3.n} bağımsız ölçümün ortalaması hatayı ne kadar küçültür? Ayrıca drone ${IV.v} m/s ile hareket ederken bırakırsa paket ne kadar fazladan gider?`, steps: [`Tek ölçüm: ${fmt(D3.err, 1)} × ${fmt(D2_T, 1)} = ${fmt(D3.err * D2_T, 2)} m.`, `n bağımsız ölçümün ortalamasında rastgele hata √n kat küçülür: √${D3.n} = ${fmt(Math.sqrt(D3.n), 1)}; ${fmt(D3.err * D2_T, 2)} / ${fmt(Math.sqrt(D3.n), 1)} = ${fmt((D3.err * D2_T) / Math.sqrt(D3.n), 2)} m.`, `İlk hız: paket havaya yaklaşık ${fmt(IV.tau, 1)} s’de uyar; fazladan yol ≈ hız × bu süre = ${IV.v} × ${fmt(IV.tau, 1)} = ${fmt(IV.v * IV.tau, 1)} m.`], result: `Tek ölçümle ${fmt(D3.err * D2_T, 1)} m, ortalamayla en iyi durumda ${fmt((D3.err * D2_T) / Math.sqrt(D3.n), 1)} m hata. Hamleler birbirini izleyen ölçümlerde benzer olduğundan gerçek kazanç bundan azdır, ama yine de büyüktür. Durmadan bırakmak ise tek başına ${fmt(IV.v * IV.tau, 0)} m kaydırır.`, verify: [(D3.err * D2_T) / Math.sqrt(D3.n), 0.4048, 1e-3] } },
      { h: 'Atölye ve gerçek atış' },
      { p: 'Atölyede rüzgâr her yükseklikte aynıdır, üstüne hamleler eklenir; anemometre ölçümü de biraz gürültülüdür. Paket, düşeyde ve yatayda havaya kısa bir gecikmeyle uyan bir cisim olarak modellenir. Modellenmeyenler: rüzgârın yerden yükseldikçe hızlanması ve yön değiştirmesi, paraşütün açılma süresi ve salınması, drone’un pervane akımının anemometreyi yanıltması. Gerçekte bu yüzden mümkün olan en alçaktan bırakılır ve önce bir deneme paketi atılır.' },
      { box: 'warn', text: 'Havadan bırakılan her nesne altındakiler için tehlikedir: paraşütlü bir kilogram bile 4 m/s ile insana çarparsa yaralar. Gerçek atışlar boşaltılmış, işaretlenmiş bir alana ve izinle yapılır; hedefin çevresinde kimse bulunmamalıdır.' },
      { recap: ['Paraşütlü paket sabit hızla iner: t ≈ h / iniş hızı.', 'Yatayda havayla birlikte taşınır: sürüklenme ≈ rüzgâr × t.', 'Bırakma noktası = hedef − rüzgâr vektörü × t; işaretleri formülde bırak.', 'Rüzgârı birkaç saniye ortala; n bağımsız ölçüm rastgele hatayı √n kat küçültür.', 'Bırakmadan önce dur: paketin ilk hızı drone’un hızıdır.'] },
      { check: [{ q: 'Paket 12 m’den bırakılırsa düşüş süresi (düzeltmeli) kaç saniyedir?', a: '12 / 4 − 0,3 = 2,7 s.' }, { q: 'Rüzgâr batıya 3 m/s esiyor (ruzgarX = −3). t = 3 s ise bırakma noktası hedefin neresindedir?', a: 'bx = hedefX − (−3) × 3 = hedefX + 9: hedefin 9 m doğusunda.' }, { q: 'Aynı rüzgârda bırakma yüksekliğini iki katına çıkarırsan sürüklenme nasıl değişir?', a: 'Yaklaşık iki katına çıkar (t ≈ h/4). Rüzgâr ölçümündeki hatanın etkisi de iki katına çıkar.' }, { q: 'Ölçüm sayısını 40’tan 10’a indirirsen rastgele hata kaç kat büyür?', a: '√(40/10) = 2 kat.' }, { q: 'Daha ağır bir paket aynı paraşütle daha mı az sürüklenir?', a: 'Evet: daha hızlı iner, havada daha az kalır. Ama yere çarpma hızı da artar.' }] },
    ],
    world: { drone: { tab: 'mission', mission: 'ikmal' } },
    setupText: 'Bu ders devre kurmaz: **🛩 Drone atölyesini aç** → **Görev** sekmesi → **Rüzgârda hava ikmali**.',
    steps: [
      { text: '**Rüzgârda hava ikmali** görevini örnek kodla çalıştır: paket hedefe 3 m’den yakın insin ve drone eve dönsün.', check: () => { const m = drone()?.mission; return m?.id === 'ikmal' && m.ok; }, why: 'Kod rüzgârı 4 s ortalayarak ölçer, düşüş süresini irtifa / 4 ile hesaplar ve bırakma noktasını rüzgâra karşı kaydırır.' },
      { kind: 'calc', text: 'Paket **16 m**’den bırakılıyor, paraşütle **4 m/s** iniyor. Rüzgâr doğuya **3 m/s**. Paket yaklaşık kaç metre doğuya sürüklenir? (t = h/4 al)', unit: 'm', answer: 12, tol: 0.05, why: 't = 16 / 4 = 4 s; sürüklenme = 3 × 4 = 12 m. Bırakma noktası hedefin 12 m batısı olmalı.' },
      { kind: 'predict', text: 'Rüzgâr kuzeye 2 m/s esiyor. Bırakma noktasını hedefin hangi yanına koymalısın?', options: ['Kuzeyine', 'Güneyine', 'Doğusuna', 'Tam üstüne'], answer: 1, why: 'Paket kuzeye sürüklenir; rüzgârın geldiği yöne, yani güneye kaydırarak bırakılır.' },
    ],
    quiz: [
      { q: 'Paraşütlü paketin sürüklenmesi neye bağlıdır?', options: ['Yalnız paketin ağırlığına', 'Rüzgâr hızı × düşüş süresine', 'Drone’un pilinin dolu olmasına', 'Hiçbir şeye'], answer: 1, explain: 'Paket havayla birlikte hareket eder: d ≈ w · t.' },
      { q: 'Anemometre okumasını neden ortalarız?', options: ['Hız için', 'Hamleler (türbülans) anlık değeri oynatır', 'Pil tasarrufu için', 'Gerekmez'], answer: 1, explain: 'Ortalama, gerçek ortalama rüzgâra yaklaşır.' },
      { q: 'Neden bırakmadan önce drone durdurulur?', options: ['Paket drone’un hızıyla başlar; hareket ek kayma yaratır', 'Motor soğusun diye', 'GPS için', 'Gerekmez'], answer: 0, explain: 'Paketin ilk yatay hızı drone’un hızıdır.' },
    ],
    summary: ['t ≈ h / iniş hızı; sürüklenme ≈ rüzgâr × t.', 'Bırakma noktası = hedef − rüzgâr · t (rüzgâra karşı).', 'Ölçümü ortala, bırakmadan önce dur.'],
    further: 'H’yi 12 ve 20 m yap: isabet nasıl değişiyor? Ortalama sayısını 40’tan 5’e indir: sonuçlar neden dağılıyor? Rüzgârı ölçmeyi bırakma noktasında tekrarlayıp ikinci bir düzeltme yap.',
  },
];
