// Robot dünyası: iki tekerlekli (diferansiyel sürüşlü) araba, pistler, sensörler.
// Saf JS — DOM/three yok. Birimler: cm, s, rad. Üstten bakış: x sağa, z aşağı (ekrana doğru);
// θ = 0 → +x yönü, θ artınca araba sağa döner.

import { stepBody, BODY, MOTORS, newWheel } from './physics.js';
import { SUMO, sumoDark, newOpponent, stepOpponent, pushContact } from './sumo.js';
import { BAL, newBalance, stepBalance } from './balance.js';
import { ArmWorld, ARM_SCENES } from './arm.js';
import { toWorldTrack } from './tracks.js';
import { TASK_TRACKS, taskInit, taskPush, taskTick, taskDone, taskColorAt, flameLevel } from './tasks.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const ROBOT = {
  radius: 9, // gövde (çarpışma) yarıçapı
  track: 13, // tekerlek açıklığı
  wheelR: 3.3,
  vmax: 60, // cm/s — nominal gerilimde (TT motor ~200 dev/dk × 2π × 3,3 cm ≈ 69 cm/s; yük altında daha az)
  vnom: 6, // V
  dead: 0.12, // gerilim/nominal oranı altında motor dönmez (sürtünme)
  tau: 0.1, // s — hız tepki süresi (atalet)
  lineAhead: 8, // çizgi sensörlerinin merkezden ileri uzaklığı
  sonarAhead: 7,
  arrayAhead: 9, // 5'li dizi
  arraySpacing: 1.6,
  irAhead: 9, // Sharp IR
  colorAt: [3, 3], // renk sensörü (ileri, yana): çizginin hemen sağında
};

/** Zemin renkleri (0–255). */
export const FLOOR_RGB = { line: [236, 239, 243], maze: [217, 201, 168], arena: [207, 214, 222], sumo: [18, 18, 20], balance: [207, 214, 222] };
export const LINE_RGB = [20, 20, 22];

/** Çizgi sensörlerinin yanal konumları (sola negatif). */
export function lineOffsets(n, span = 0) {
  if (n <= 1) return [0];
  if (span) return Array.from({ length: n }, (_, i) => (i / (n - 1) - 0.5) * span); // masa pisti: sensörler ön köşelerde
  if (n === 2) return [-2.2, 2.2];
  if (n === 3) return [-2.6, 0, 2.6];
  const s = 2.2;
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * s);
}

/** Ultrason sensörlerinin bakış yönleri (rad, araca göre): 1. ön, 2. sağ, 3. sol. */
export const SONAR_DIRS = [0, Math.PI / 2, -Math.PI / 2];

// ---------------------------------------------------------------- pistler

function stadium(len, r, n = 24) {
  const pts = [];
  const h = len / 2;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI / 2 - (i / n) * Math.PI; // sağ yarım daire: alttan üste
    pts.push([h + r * Math.cos(a), r * Math.sin(a)]);
  }
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI / 2 - (i / n) * Math.PI; // sol yarım daire: üstten alta
    pts.push([-h + r * Math.cos(a), r * Math.sin(a)]);
  }
  return pts;
}

function eight(ax, az, n = 96) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    pts.push([ax * Math.sin(t), az * Math.sin(2 * t)]);
  }
  return pts;
}

function box(x, z, w, h) {
  const a = x - w / 2;
  const b = z - h / 2;
  return [
    [a, b, a + w, b],
    [a + w, b, a + w, b + h],
    [a + w, b + h, a, b + h],
    [a, b + h, a, b],
  ];
}

function border(w, h) {
  return box(0, 0, w, h);
}

/** Izgara labirent: hücre listesi ve açık kenarlardan duvar parçaları. */
function mazeWalls(cols, rows, cell, open) {
  // open: "c,r>c2,r2" biçiminde komşu hücre geçişleri
  const isOpen = new Set();
  for (const p of open) {
    const [a, b] = p.split('>');
    isOpen.add(`${a}|${b}`);
    isOpen.add(`${b}|${a}`);
  }
  const x0 = (-cols * cell) / 2;
  const z0 = (-rows * cell) / 2;
  const walls = [];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const x = x0 + c * cell;
      const z = z0 + r * cell;
      // sağ kenar
      if (c < cols - 1 && !isOpen.has(`${c},${r}|${c + 1},${r}`)) walls.push([x + cell, z, x + cell, z + cell]);
      // alt kenar
      if (r < rows - 1 && !isOpen.has(`${c},${r}|${c},${r + 1}`)) walls.push([x, z + cell, x + cell, z + cell]);
    }
  return { walls, x0, z0 };
}

function makeMaze() {
  const cols = 4;
  const rows = 3;
  const cell = 60;
  // Çıkış sağ üst hücrenin sağ duvarında. Yol: (0,2) başlangıç (sol alt).
  const { walls, x0, z0 } = mazeWalls(cols, rows, cell, [
    '0,2>1,2',
    '1,2>2,2',
    '2,2>2,1',
    '2,1>1,1',
    '1,1>0,1',
    '0,1>0,0',
    '0,0>1,0',
    '1,0>2,0',
    '2,0>3,0',
    '3,0>3,1',
    '3,1>3,2',
    '2,2>3,2',
  ]);
  const W = cols * cell;
  const H = rows * cell;
  // dış çerçeve; sol alt köşede değil, sağ kenarın üst hücresinde çıkış boşluğu
  walls.push([x0, z0, x0 + W, z0]); // üst
  walls.push([x0, z0 + H, x0 + W, z0 + H]); // alt
  walls.push([x0, z0, x0, z0 + H]); // sol
  walls.push([x0 + W, z0 + cell, x0 + W, z0 + H]); // sağ (üst hücre açık)
  // çıkış koridoru
  walls.push([x0 + W, z0, x0 + W + 50, z0]);
  walls.push([x0 + W, z0 + cell, x0 + W + 50, z0 + cell]);
  walls.push([x0 + W + 50, z0, x0 + W + 50, z0 + cell]);
  return {
    walls,
    start: { x: x0 + cell / 2, z: z0 + H - cell / 2, th: 0 },
    goal: { x: x0 + W + 35, z: z0 + cell / 2, r: 25 },
    size: { w: W + 120, h: H + 60 },
  };
}

const MAZE = makeMaze();

export const TRACKS = {
  oval: {
    id: 'oval',
    name: 'Oval çizgi pisti',
    kind: 'line',
    size: { w: 300, h: 180 },
    lines: [{ pts: stadium(140, 55), closed: true }],
    walls: border(300, 180),
    start: { x: 0, z: 55, th: Math.PI },
    goalText: 'Çizgiyi kaybetmeden tur at',
  },
  eight: {
    id: 'eight',
    name: 'Sekiz pisti',
    kind: 'line',
    size: { w: 320, h: 200 },
    lines: [{ pts: eight(120, 70), closed: true }],
    walls: border(320, 200),
    start: { x: 0, z: 0, th: Math.atan2(140, 120) },
    goalText: 'Kesişimden düz geçerek sekizi tamamla',
  },
  obstacles: {
    id: 'obstacles',
    name: 'Engel parkuru',
    kind: 'arena',
    size: { w: 300, h: 200 },
    lines: [],
    walls: [...border(300, 200), ...box(-60, -40, 30, 30), ...box(40, 40, 36, 24), ...box(70, -55, 24, 40), ...box(-40, 60, 20, 20), ...box(110, 30, 20, 50)],
    start: { x: -115, z: 0, th: 0 },
    goalText: '60 s boyunca çarpmadan dolaş (en az 5 m)',
  },
  maze: {
    id: 'maze',
    name: 'Labirent',
    kind: 'maze',
    size: MAZE.size,
    lines: [],
    walls: MAZE.walls,
    start: MAZE.start,
    goal: MAZE.goal,
    goalText: 'Labirentin çıkışına ulaş',
  },
  free: {
    id: 'free',
    name: 'Serbest alan',
    kind: 'arena',
    size: { w: 400, h: 260 },
    lines: [],
    walls: border(400, 260),
    start: { x: 0, z: 0, th: 0 },
    goalText: 'Serbest sürüş',
  },
};

// S-viraj: açık uçlu sinüs çizgi, sonunda hedef
function sCurve() {
  const pts = [];
  for (let i = 0; i <= 80; i++) {
    const x = -150 + (300 * i) / 80;
    pts.push([x, 45 * Math.sin((x + 150) / 48)]);
  }
  return pts;
}
const SC = sCurve();

Object.assign(TRACKS, {
  scurve: {
    id: 'scurve',
    name: 'S-viraj',
    kind: 'line',
    size: { w: 360, h: 180 },
    lines: [{ pts: SC, closed: false }],
    walls: border(360, 180),
    start: { x: SC[0][0] + 4, z: SC[0][1], th: Math.atan2(SC[1][1] - SC[0][1], SC[1][0] - SC[0][0]) },
    goal: { x: SC[SC.length - 1][0], z: SC[SC.length - 1][1], r: 14 },
    goalText: 'Keskin virajlardan çıkmadan sona ulaş',
  },
  dashed: {
    id: 'dashed',
    name: 'Kesikli çizgi',
    kind: 'line',
    size: { w: 300, h: 180 },
    lines: [{ pts: stadium(140, 55), closed: true, dash: [22, 6] }],
    walls: border(300, 180),
    start: { x: 0, z: 55, th: Math.PI },
    goalText: 'Çizgideki boşluklarda yolunu kaybetmeden tur at',
  },
  ramp: {
    id: 'ramp',
    name: 'Rampa parkuru',
    kind: 'line',
    size: { w: 300, h: 180 },
    lines: [{ pts: stadium(140, 55), closed: true }],
    walls: border(300, 180),
    ramps: [{ x: -50, z: 55, dir: 0, w: 66, d: 44, h: 5 }],
    zones: [{ x: 50, z: -55, w: 60, h: 40, mu: 0.25, color: '#9ed3ff', label: 'kaygan' }],
    start: { x: 30, z: 55, th: Math.PI },
    goalText: 'Rampayı ve kaygan zemini geçerek tur at',
  },
  colors: {
    id: 'colors',
    name: 'Renkli kavşak',
    kind: 'line',
    size: { w: 300, h: 180 },
    lines: [{ pts: stadium(140, 55), closed: true }],
    walls: border(300, 180),
    // çizginin iki yanını kaplayan renkli işaretler (renk sensörü çizginin sağında okur)
    zones: [
      { x: -40, z: 55, w: 14, h: 14, rgb: [210, 40, 45], color: '#d2282d', name: 'kırmızı' },
      { x: 60, z: -55, w: 14, h: 14, rgb: [40, 170, 70], color: '#28aa46', name: 'yeşil' },
      { x: -195 + 70, z: 0, w: 14, h: 14, rgb: [40, 80, 210], color: '#2850d2', name: 'mavi' },
    ],
    start: { x: 30, z: 55, th: Math.PI },
    goalText: 'Renkli işaretleri say: kırmızıda 2 s dur, yeşilde hızlan, mavide korna çal',
  },
});

// Çizgi labirenti: 50 cm ızgarada düz çizgilerden kavşaklar ve çıkmaz yollar (ağaç: döngü yok)
function lineMaze() {
  const G = 50;
  const P = (c, r) => [-100 + c * G, 75 - r * G];
  const E = [
    [[0, 0], [1, 0]], [[1, 0], [2, 0]], [[2, 0], [3, 0]],
    [[1, 0], [1, 1]], [[1, 1], [0, 1]], [[1, 1], [1, 2]],
    [[1, 2], [2, 2]], [[2, 2], [2, 3]], [[2, 2], [3, 2]],
    [[3, 2], [3, 1]], [[3, 1], [2, 1]], [[3, 1], [4, 1]],
    [[4, 1], [4, 0]], [[4, 1], [4, 2]], [[4, 2], [4, 3]],
  ];
  const lines = E.map(([a, b]) => ({ pts: [P(...a), P(...b)], closed: false }));
  const s = P(0, 0);
  lines.unshift({ pts: [[s[0] - 40, s[1]], s], closed: false }); // giriş
  const g = P(4, 0);
  return { lines, start: { x: s[0] - 34, z: s[1], th: 0 }, goal: { x: g[0], z: g[1], r: 10 } };
}
const LM = lineMaze();

Object.assign(TRACKS, {
  linemaze: {
    id: 'linemaze',
    name: 'Çizgi labirenti',
    kind: 'line',
    size: { w: 320, h: 230 },
    lines: LM.lines,
    walls: border(320, 230),
    start: LM.start,
    goal: LM.goal,
    goalText: 'Kavşaklarda karar vererek labirentin bitişine (sağ alttaki daire) ulaş',
  },
  convoy: {
    id: 'convoy',
    name: 'Konvoy (lider robot)',
    kind: 'line',
    size: { w: 300, h: 180 },
    lines: [{ pts: stadium(140, 55), closed: true }],
    walls: border(300, 180),
    start: { x: 40, z: 55, th: Math.PI },
    // lider: çizgide 45 cm önde; hız profili (s sonu, cm/s), 24 s'de bir tekrarlar
    leader: { r: 8, gap0: 45, target: 30, warm: 4, accel: 60, decel: 90, period: 24, profile: [[6, 25], [10, 40], [13, 12], [15, 0], [20, 35], [24, 20]] },
    goalText: 'Öndeki lider robotu çizgide 30 cm arayla 40 s takip et: o hızlanınca hızlan, durunca dur, çarpma',
  },
  odometry: {
    id: 'odometry',
    name: 'Odometri: üç nokta ve eve dönüş',
    kind: 'arena',
    size: { w: 300, h: 220 },
    lines: [],
    walls: border(300, 220),
    start: { x: -100, z: -30, th: 0 },
    // robotun başlangıç çerçevesinde (x ileri, y sağ): A (80, 0), B (120, 60), C (40, 90), sonra eve
    checks: [
      { x: -20, z: -30, r: 10, label: 'A' },
      { x: 20, z: 30, r: 10, label: 'B' },
      { x: -60, z: 60, r: 10, label: 'C' },
    ],
    goal: { x: -100, z: -30, r: 8 },
    goalText: 'Yalnız tekerlek enkoderleriyle konumunu hesapla: A (80, 0) → B (120, 60) → C (40, 90) noktalarından geç ve başlangıca dön (x ileri, y sağ, cm)',
  },
  gyrosquare: {
    id: 'gyrosquare',
    name: 'Kaygan zeminde kare',
    kind: 'arena',
    size: { w: 260, h: 220 },
    lines: [],
    walls: border(260, 220),
    zones: [{ x: 0, z: 0, w: 250, h: 210, mu: 0.3, color: '#bfe3ff', label: 'kaygan zemin (μ 0,3)' }],
    start: { x: -50, z: -50, th: 0 },
    // 100 cm’lik kare, sağa dönüşlerle: A → B → C → başlangıç
    checks: [
      { x: 50, z: -50, r: 10, label: 'A' },
      { x: 50, z: 50, r: 10, label: 'B' },
      { x: -50, z: 50, r: 10, label: 'C' },
    ],
    goal: { x: -50, z: -50, r: 10 },
    goalText: 'Kaygan zeminde kenarı 100 cm olan kareyi çiz: A, B, C köşelerinden geç ve başlangıçta dur (dönüşlerde tekerlekler kayar)',
  },
  light: {
    id: 'light',
    name: 'Işığa git',
    kind: 'arena',
    size: { w: 300, h: 220 },
    lines: [],
    walls: [...border(300, 220), ...box(0, 0, 24, 24)],
    start: { x: -110, z: 70, th: -0.4 },
    // sırayla yanan üç lamba: robot yanan lambaya varınca o söner, sıradaki yanar
    checks: [
      { x: 90, z: 60, r: 14, label: 'A', lamp: true },
      { x: 80, z: -70, r: 14, label: 'B', lamp: true },
      { x: -100, z: -55, r: 14, label: 'C', lamp: true },
    ],
    lamp: { h: 12, k: 400, ambient: 20 },
    goalText: 'İki LDR ile yanan lambaya git: varınca o söner, sıradaki yanar. A, B ve C lambalarına ortadaki kutuya çarpmadan ulaş',
  },
  hillspeed: {
    id: 'hillspeed',
    name: 'Tepede sabit hız',
    kind: 'arena',
    size: { w: 360, h: 90 },
    lines: [],
    walls: border(360, 90),
    // 60 cm çıkış (~9,5°), 60 cm düz tepe, 60 cm iniş
    ramps: [{ x: 10, z: 0, dir: 0, w: 180, d: 70, h: 10, up: 60 }],
    start: { x: -160, z: 0, th: 0 },
    goal: { x: 150, z: 0, r: 15 },
    speed: { target: 30, x0: -130, x1: 130 },
    goalText: 'Enkoderle hızını ölç ve rampanın her yerinde 30 cm/s’te kal (yokuşta yavaşlama, inişte hızlanma), sonda hedefte dur',
  },
  vacuum: (() => {
    // 3 × 2,4 m oda: kanepe, bacaklı masa (robot altından geçer), dolap, saksı. Zemin 5 cm hücrelere bölünür.
    const furn = [
      { kind: 'sofa', x: -85, z: -98, w: 130, h: 44, color: 0x64748b },
      { kind: 'cabinet', x: 127, z: 70, w: 46, h: 80, color: 0xa16207 },
      { kind: 'pot', x: -128, z: 98, w: 24, h: 24, color: 0xb45309 },
      { kind: 'leg', x: -2, z: -4, w: 5, h: 5 },
      { kind: 'leg', x: 82, z: -4, w: 5, h: 5 },
      { kind: 'leg', x: -2, z: 54, w: 5, h: 5 },
      { kind: 'leg', x: 82, z: 54, w: 5, h: 5 },
    ];
    const vis = border(300, 240);
    return {
      id: 'vacuum',
      name: 'Robot süpürge: oda',
      kind: 'arena',
      size: { w: 300, h: 240 },
      lines: [],
      walls: [...vis, ...furn.flatMap((f) => box(f.x, f.z, f.w, f.h))],
      visWalls: vis.length,
      furniture: furn,
      table: { x: 40, z: 25, w: 92, h: 66, y: 22 },
      clean: { cell: 5, limit: 90, target: 0.55 },
      start: { x: -110, z: 20, th: 0 },
      goalText: 'Tampon anahtarlarıyla mobilyalara çarpınca dön: 90 saniyede odanın en az %55’ini süpür (masanın altından da geçebilirsin)',
    };
  })(),
  parking: (() => {
    // Kaldırım (z = 45) boyunca park etmiş üç araç; aralarında 30 cm (dar) ve 50 cm (uygun) boşluk.
    // Robot z = 0 şeridinde +x yönünde ilerler, sağ yan sonarla boşlukları ölçer.
    const cars = [
      { x: -110, z: 35, w: 40, h: 20, color: 0xdc2626 },
      { x: -40, z: 35, w: 40, h: 20, color: 0x16a34a },
      { x: 50, z: 35, w: 40, h: 20, color: 0xf59e0b },
    ];
    const vis = [...border(340, 150), [-170, 45, 170, 45]];
    return {
      id: 'parking',
      name: 'Paralel park',
      kind: 'arena',
      size: { w: 340, h: 150 },
      lines: [],
      walls: [...vis, ...cars.flatMap((c) => box(c.x, c.z, c.w, c.h))],
      visWalls: vis.length,
      cars,
      slot: { x: 5, z: 35, w: 50, h: 20 },
      start: { x: -150, z: 0, th: 0 },
      goalText: 'Sağ yan sonarla park boşluklarını ölç: 30 cm’lik dar boşluğu geç, 50 cm’lik boşluğa çarpmadan gir ve kaldırıma paralel dur',
    };
  })(),
  lineblock: {
    id: 'lineblock',
    name: 'Çizgide engel',
    kind: 'line',
    size: { w: 300, h: 200 },
    lines: [{ pts: stadium(140, 55), closed: true }],
    walls: [...border(300, 200), ...box(30, -55, 14, 14)],
    start: { x: 0, z: 55, th: Math.PI },
    goalText: 'Çizginin üstündeki kutuya çarpmadan etrafından dolaş, çizgiye geri dön ve turu tamamla',
  },
  linemaze2: {
    id: 'linemaze2',
    name: 'Çizgi labirenti: iki tur',
    kind: 'line',
    size: { w: 320, h: 230 },
    lines: LM.lines,
    spots: [{ x: LM.goal.x, z: LM.goal.z, r: 8 }],
    walls: border(320, 230),
    start: LM.start,
    goal: LM.goal,
    runs: 2,
    goalText: '1. turda labirenti öğren, siyah bitiş diskinde dur (robot başa taşınır); 2. turda kısa yoldan bitişe git',
  },
});

// Virajlı koridor: orta çizgi düz/yay parçalarından üretilir, duvarlar ±genişlik/2 uzakta.
// Yay açısı + = sağa (th artar). Koridor ortası tr.center (sapma ölçümü için).
function corridor() {
  const W = 50;
  const segs = [[70], [Math.PI / 2, 55], [30], [-Math.PI / 2, 55], [40], [-(2 * Math.PI) / 3, 50], [25], [(2 * Math.PI) / 3, 50], [60]];
  let x = 0;
  let z = 0;
  let th = 0;
  const pts = [[x, z, th]];
  for (const [a, r] of segs) {
    if (r == null) {
      x += Math.cos(th) * a;
      z += Math.sin(th) * a;
      pts.push([x, z, th]);
      continue;
    }
    const n = Math.ceil(Math.abs(a) / (Math.PI / 12));
    for (let i = 0; i < n; i++) {
      const mid = th + a / n / 2;
      const ch = 2 * r * Math.sin(Math.abs(a) / n / 2);
      x += Math.cos(mid) * ch;
      z += Math.sin(mid) * ch;
      th += a / n;
      pts.push([x, z, th]);
    }
  }
  // ortala
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  pts.forEach((p) => {
    p[0] -= cx;
    p[1] -= cz;
  });
  const off = (p, s) => [p[0] - Math.sin(p[2]) * s, p[1] + Math.cos(p[2]) * s];
  const walls = [];
  for (const s of [-W / 2, W / 2])
    for (let i = 1; i < pts.length; i++) walls.push([...off(pts[i - 1], s), ...off(pts[i], s)]);
  const a = pts[0];
  const b = pts[pts.length - 1];
  walls.push([...off(a, -W / 2), ...off(a, W / 2)]);
  walls.push([...off(b, -W / 2), ...off(b, W / 2)]);
  const gx = b[0] - Math.cos(b[2]) * 20;
  const gz = b[1] - Math.sin(b[2]) * 20;
  return {
    walls,
    center: pts.map((p) => [p[0], p[1]]),
    start: { x: a[0] + 15, z: a[1], th: 0 },
    goal: { x: gx, z: gz, r: 18 },
    size: { w: Math.ceil(Math.max(...xs) - Math.min(...xs) + W + 40), h: Math.ceil(Math.max(...zs) - Math.min(...zs) + W + 40) },
  };
}
const CORR = corridor();

Object.assign(TRACKS, {
  corridor: {
    id: 'corridor',
    name: 'Virajlı koridor',
    kind: 'maze',
    size: CORR.size,
    lines: [],
    walls: CORR.walls,
    center: CORR.center,
    start: CORR.start,
    goal: CORR.goal,
    goalText: '50 cm genişliğindeki virajlı koridorun sonuna duvarlara çarpmadan ulaş; ortadan ne kadar az saparsan o kadar iyi',
  },
  sumo: {
    id: 'sumo',
    name: 'Sumo ringi',
    kind: 'sumo',
    size: { w: 200, h: 200 },
    lines: [],
    walls: [],
    ring: { r: SUMO.ring, edge: SUMO.edge },
    start: { x: -30, z: 0, th: 0 },
    opponent: { x: 30, z: 0, th: Math.PI },
    goalText: 'Rakibi ringin dışına it: 3 rauntta 2 galibiyet (beyaz kenarı gör, düşme)',
  },
  balance: {
    id: 'balance',
    name: 'Denge alanı',
    kind: 'balance',
    size: { w: 300, h: 200 },
    lines: [{ pts: [[-100, 0], [100, 0]], closed: false }],
    walls: border(300, 200),
    start: { x: 0, z: 0, th: 0 },
    goalText: 'İki tekerlek üstünde 30 s düşmeden dur (MPU6050 + PID)',
  },
});

Object.assign(TRACKS, TASK_TRACKS);

export const TRACK_IDS = Object.keys(TRACKS);

/** Pencerede seçilebilen tüm sahneler (araba pistleri + robot kol masası). */
export const SCENES = { ...TRACKS, ...ARM_SCENES };
export const SCENE_IDS = Object.keys(SCENES);

/** Kullanıcı pistini (editör verisi) dünyaya kaydet; pist nesnesini döndürür. */
export function registerTrack(t) {
  const wt = toWorldTrack(t);
  TRACKS[wt.id] = wt;
  SCENES[wt.id] = wt;
  return wt;
}

export function unregisterTrack(id) {
  if (!TRACKS[id]?.custom) return;
  delete TRACKS[id];
  delete SCENES[id];
}

/** Sahneye uygun dünya: robot kol masası için ArmWorld, diğerleri için RobotWorld. */
export function createWorld(id, opts = {}) {
  return ARM_SCENES[id] ? new ArmWorld(id) : new RobotWorld(id, opts);
}

// ---------------------------------------------------------------- geometri

function segDist2(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const L = dx * dx + dz * dz;
  let t = L > 0 ? ((px - ax) * dx + (pz - az) * dz) / L : 0;
  t = clamp(t, 0, 1);
  const qx = ax + t * dx;
  const qz = az + t * dz;
  return { d2: (px - qx) ** 2 + (pz - qz) ** 2, t, qx, qz };
}

/** Işın-doğru parçası kesişimi: ışın başlangıcından uzaklık ya da Infinity. */
function rayHit(ox, oz, dx, dz, s) {
  const [ax, az, bx, bz] = s;
  const ex = bx - ax;
  const ez = bz - az;
  const den = dx * ez - dz * ex;
  if (Math.abs(den) < 1e-9) return Infinity;
  const t = ((ax - ox) * ez - (az - oz) * ex) / den;
  const u = ((ax - ox) * dz - (az - oz) * dx) / den;
  return t >= 0 && u >= 0 && u <= 1 ? t : Infinity;
}

/** Işın–daire kesişimi (hareketli engeller: sumo rakibi vb.). */
function circleHit(ox, oz, dx, dz, cx, cz, r) {
  const fx = ox - cx;
  const fz = oz - cz;
  const b = fx * dx + fz * dz;
  const c = fx * fx + fz * fz - r * r;
  const disc = b * b - c;
  if (disc < 0) return Infinity;
  const t = -b - Math.sqrt(disc);
  return t >= 0 ? t : c < 0 ? 0 : Infinity;
}

/** Kapalı/açık çoklu çizginin parça listesi ve kümülatif uzunlukları. */
function prepLine(line) {
  const p = line.pts;
  const segs = [];
  let acc = 0;
  const n = line.closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, s0: acc, len });
    acc += len;
  }
  return { segs, length: acc, closed: !!line.closed, dash: line.dash || null };
}

// ---------------------------------------------------------------- dünya

export const LINE_WIDTH = 2.5; // cm — siyah bant

export class RobotWorld {
  constructor(trackId = 'oval', opts = {}) {
    this.opts = { lines: 2, sonars: 1, ...opts };
    this.setTrack(trackId);
  }

  setTrack(id) {
    this.track = TRACKS[id] || TRACKS.oval;
    this._lines = this.track.lines.map(prepLine);
    this.reset();
  }

  reset() {
    const s = this.track.start;
    this.robot = { x: s.x, z: s.z, y: 0, th: s.th, vl: 0, vr: 0, v: 0, vy: 0, w: 0, wl: newWheel(), wr: newWheel(), pitch: 0, roll: 0 };
    this.stats = { time: 0, distance: 0, collisions: 0, laps: 0, lapTimes: [], bestLap: null, offLine: 0, goal: false, goalTime: null, energy: 0, maxSpeed: 0, checkpoints: 0 };
    this.events = [];
    this.trail = [[s.x, s.z]];
    this.occ = null; // doluluk ızgarası (mapRay ile dolar)
    this.clean = this.track.clean ? this._cleanInit() : null;
    this._mapT = null;
    this._contact = false;
    this._sinceContact = 1;
    this._prog = null;
    this._accum = 0;
    this._lapStart = 0;
    this.obstacles = [];
    this.opp = null;
    this.bal = null;
    const tr = this.track;
    if (tr.kind === 'sumo') {
      this.opp = newOpponent(tr.opponent, this.oppLevel || 'orta');
      this.obstacles = [{ x: this.opp.x, z: this.opp.z, r: SUMO.oppR }];
      this.stats.sumo = { round: 1, wins: 0, losses: 0, draws: 0, state: 'fight', pause: 0, roundTime: 0, results: [] };
    }
    if (tr.kind === 'balance') {
      this.bal = newBalance(this.balTilt0 ?? (3 * Math.PI) / 180);
      this.robot.wl = this.bal.wl;
      this.robot.wr = this.bal.wr;
      this.robot.tilt = this.bal.th;
      this.robot.tiltRate = 0;
      this.stats.upright = 0;
      this.stats.fallen = false;
    }
    this.lead = null;
    if (tr.leader && this._lines[0]) {
      // lider robot: çizgi üstünde, bizim robotun gideceği yönde gap0 cm önde
      const L = this._lines[0];
      const n0 = this._nearest(s.x, s.z);
      const n1 = this._nearest(s.x + Math.cos(s.th) * 3, s.z + Math.sin(s.th) * 3);
      let ds = n1.s - n0.s;
      if (Math.abs(ds) > L.length / 2) ds -= Math.sign(ds) * L.length;
      const dir = ds >= 0 ? 1 : -1;
      this.lead = { s: n0.s + dir * tr.leader.gap0, dir, v: 0, t: 0, x: 0, z: 0, th: 0 };
      this._leadPlace();
      this.stats.follow = { gap: 0, sq: 0, T: 0, rms: null, min: Infinity };
    }
    if (tr.task) taskInit(this);
    this.version = (this.version || 0) + 1;
  }

  /** Lider robotu çizgideki yerine koy (konum, yön) ve engel olarak kaydet. */
  _leadPlace() {
    const P = this.lead;
    const L = this._lines[0];
    const sv = ((P.s % L.length) + L.length) % L.length;
    const sg = L.segs.find((g) => sv >= g.s0 && sv <= g.s0 + g.len) || L.segs[L.segs.length - 1];
    const u = sg.len ? (sv - sg.s0) / sg.len : 0;
    P.x = sg.a[0] + (sg.b[0] - sg.a[0]) * u;
    P.z = sg.a[1] + (sg.b[1] - sg.a[1]) * u;
    P.th = Math.atan2(sg.b[1] - sg.a[1], sg.b[0] - sg.a[0]) + (P.dir < 0 ? Math.PI : 0);
    this.obstacles = [{ x: P.x, z: P.z, r: this.track.leader.r }];
  }

  /** Lider: hız profilini sınırlı ivmeyle izler; takip aralığı istatistiği. */
  _leadStep(h) {
    const P = this.lead;
    const ld = this.track.leader;
    P.t += h;
    const tp = P.t % ld.period;
    const vt = (ld.profile.find((q) => tp < q[0]) || ld.profile[ld.profile.length - 1])[1];
    P.v += clamp((vt - P.v) / 0.3, -ld.decel, ld.accel) * h;
    P.s += P.dir * P.v * h;
    this._leadPlace();
    const R = this.robot;
    const f = this.stats.follow;
    // temas: robot liderin içine giremez; ilk değişte çarpma sayılır
    const dcc = Math.hypot(P.x - R.x, P.z - R.z);
    const minD = ROBOT.radius + ld.r;
    const touching = dcc < minD;
    if (touching) {
      const ux = (R.x - P.x) / (dcc || 1e-6);
      const uz = (R.z - P.z) / (dcc || 1e-6);
      R.x += ux * (minD - dcc);
      R.z += uz * (minD - dcc);
      if (!P.touch) {
        this.stats.collisions++;
        this.events.push({ type: 'hit', x: P.x + ux * ld.r, z: P.z + uz * ld.r, speed: 0.3, t: this.stats.time });
      }
    }
    P.touch = touching;
    f.gap = Math.hypot(P.x - R.x, P.z - R.z) - ROBOT.sonarAhead - ld.r;
    if (P.t > ld.warm) {
      f.sq += (f.gap - ld.target) ** 2 * h;
      f.T += h;
      f.rms = Math.sqrt(f.sq / f.T);
      f.min = Math.min(f.min, f.gap);
    }
  }

  /** Sumo rakibinin zorluğu: kolay | orta | zor (sonraki raunttan geçerli). */
  setOpponent(level) {
    this.oppLevel = level;
    if (this.opp) this.opp.level = level;
  }

  /** Raunt sonrası robotları başlangıca koy. */
  _sumoReset() {
    const tr = this.track;
    const R = this.robot;
    Object.assign(R, { x: tr.start.x, z: tr.start.z, th: tr.start.th, v: 0, vy: 0, w: 0 });
    R.wl.w = 0;
    R.wr.w = 0;
    this.opp = newOpponent(tr.opponent, this.oppLevel || this.opp?.level || 'orta');
    this.trail = [[R.x, R.z]];
  }

  /** Sumo: rakip, itişme, raunt hakemi (alt adım içinde). */
  _sumoStep(s, h) {
    const sm = this.stats.sumo;
    const o = this.opp;
    const R = this.robot;
    if (sm.state === 'pause' || sm.state === 'over') {
      sm.pause -= h;
      s.v = 0;
      s.vy = 0;
      s.w = 0;
      if (sm.state === 'pause' && sm.pause <= 0) {
        this._sumoReset();
        sm.state = 'fight';
        sm.roundTime = 0;
        sm.round++;
      }
      return;
    }
    stepOpponent(o, R, h);
    const hit = pushContact(R, s, o, ROBOT.radius);
    if (hit && hit.j > 0.4 * 100 * 0.38 * 0.1 && this._sinceContact > 0.2) this.events.push({ type: 'hit', x: R.x + hit.nx * ROBOT.radius, z: R.z + hit.nz * ROBOT.radius, speed: hit.j / 40, t: this.stats.time });
    if (hit) this._sinceContact = 0;
    this.obstacles[0] = { x: o.x, z: o.z, r: SUMO.oppR };
    sm.roundTime += h;
    const meOut = Math.hypot(R.x, R.z) > SUMO.ring + 2;
    const oppOut = o.out;
    let res = null;
    if (meOut && !oppOut) res = 'L';
    else if (oppOut && !meOut) res = 'W';
    else if ((meOut && oppOut) || sm.roundTime >= SUMO.roundTime) res = 'D';
    if (!res) return;
    sm.results.push(res);
    if (res === 'W') sm.wins++;
    else if (res === 'L') sm.losses++;
    else sm.draws++;
    this.events.push({ type: 'round', result: res, t: this.stats.time });
    const over = sm.wins >= 2 || sm.losses >= 2 || sm.results.length >= SUMO.rounds;
    sm.state = over ? 'over' : 'pause';
    sm.pause = SUMO.pause;
  }

  /** Denge robotu adımı (ters sarkaç dinamiği). */
  _stepBalance(dt, VL, VR) {
    const R = this.robot;
    const b = this.bal;
    const n = Math.max(1, Math.ceil(dt / 0.0005));
    const h = dt / n;
    const mL = this.motorL || MOTORS.ttmotor;
    const mR = this.motorR || MOTORS.ttmotor;
    for (let i = 0; i < n; i++) {
      const x0 = b.x;
      stepBalance(b, h, VL || 0, VR || 0, mL, mR);
      const dx = (b.x - x0) * 100;
      const th = b.yaw;
      R.x += Math.cos(th) * dx;
      R.z += Math.sin(th) * dx;
      R.th = (((th % TAU) + TAU) % TAU);
      this._collide({ v: b.v, vy: 0 }, h);
      if (this._contact) b.v *= 0.5; // duvara dayandı: tekerlek ilerleyemez
      this.stats.distance += Math.abs(dx);
      this.stats.energy += (Math.abs((VL || 0) * b.wl.I) + Math.abs((VR || 0) * b.wr.I)) * h;
      if (!b.fallen) this.stats.upright += h;
    }
    R.v = b.v * 100;
    R.vy = 0;
    R.w = b.wy;
    R.vl = (b.v - (b.wy * BAL.track) / 2) * 100;
    R.vr = (b.v + (b.wy * BAL.track) / 2) * 100;
    R.tilt = b.th;
    R.tiltRate = b.om;
    R.pitch = -b.th;
    R.roll = 0;
    R.y = 0;
    this.stats.fallen = b.fallen;
    this.stats.time += dt;
    this.stats.maxSpeed = Math.max(this.stats.maxSpeed, Math.abs(R.v));
    const last = this.trail[this.trail.length - 1];
    if (Math.hypot(R.x - last[0], R.z - last[1]) > 2) this.trail.push([R.x, R.z]);
    this.version++;
  }

  /** Motor parametrelerini ayarla (bind.js devredeki motor türü/direncinden verir). */
  setMotors(left, right) {
    this.motorL = left || MOTORS.ttmotor;
    this.motorR = right || MOTORS.ttmotor;
  }

  /** dt saniye ilerlet; VL/VR sol/sağ motor uç gerilimi (V, + ileri). Fizik 0,5 ms alt adımlarla. */
  step(dt, VL, VR) {
    if (!(dt > 0)) return;
    this.lastV = [VL || 0, VR || 0]; // telemetri için
    if (this.bal) return this._stepBalance(dt, VL, VR);
    if (this.fell) {
      this.stats.time += dt; // masadan düştü: yeniden başlatılana dek yerde
      this.version++;
      return;
    }
    const R = this.robot;
    const n = Math.max(1, Math.ceil(dt / 0.0005));
    const h = dt / n;
    const inp = { VL: VL || 0, VR: VR || 0, motorL: this.motorL || MOTORS.ttmotor, motorR: this.motorR || MOTORS.ttmotor, body: this.body || BODY, slope: [0, 0], mu: BODY.mu };
    const s = { v: R.v / 100, vy: R.vy / 100, w: R.w, wl: R.wl, wr: R.wr };
    for (let i = 0; i < n; i++) {
      const gnd = this.ground(R.x, R.z);
      const c = Math.cos(R.th);
      const sn = Math.sin(R.th);
      inp.slope[0] = gnd.gx * c + gnd.gz * sn;
      inp.slope[1] = -gnd.gx * sn + gnd.gz * c;
      inp.mu = gnd.mu;
      stepBody(s, h, inp);
      const th = R.th + s.w * h * 0.5;
      const x0 = R.x;
      const z0 = R.z;
      const ct = Math.cos(th);
      const st = Math.sin(th);
      R.x += (ct * s.v - st * s.vy) * 100 * h;
      R.z += (st * s.v + ct * s.vy) * 100 * h;
      R.th = (((R.th + s.w * h) % TAU) + TAU) % TAU;
      this._collide(s, h);
      if (this.opp) this._sumoStep(s, h);
      if (this.lead) this._leadStep(h);
      if (this.track.task) taskPush(this, s, h);
      this.stats.distance += Math.hypot(R.x - x0, R.z - z0);
      this.stats.energy += (Math.abs(inp.VL * R.wl.I) + Math.abs(inp.VR * R.wr.I)) * h;
    }
    R.v = s.v * 100;
    R.vy = s.vy * 100;
    R.w = s.w;
    R.vl = R.wl.w * BODY.wheelR * 100;
    R.vr = R.wr.w * BODY.wheelR * 100;
    const gnd = this.ground(R.x, R.z);
    R.y = gnd.h;
    const c = Math.cos(R.th);
    const sn = Math.sin(R.th);
    R.pitch = Math.atan(gnd.gx * c + gnd.gz * sn);
    R.roll = Math.atan(-gnd.gx * sn + gnd.gz * c);
    this.stats.maxSpeed = Math.max(this.stats.maxSpeed, Math.abs(R.v));
    const last = this.trail[this.trail.length - 1];
    if (Math.hypot(R.x - last[0], R.z - last[1]) > 2) {
      this.trail.push([R.x, R.z]);
      if (this.trail.length > 3000) this.trail.splice(0, 1000);
    }
    this.stats.time += dt;
    this._progress(dt);
    if (this.track.task) taskTick(this, dt);
    this.version++;
  }

  /** Zemin: yükseklik (cm), eğim (dh/dx, dh/dz) ve sürtünme katsayısı. */
  ground(x, z) {
    let h = 0;
    let gx = 0;
    let gz = 0;
    let mu = BODY.mu;
    const tr = this.track;
    if (tr.ramps)
      for (const r of tr.ramps) {
        const c = Math.cos(r.dir || 0);
        const s = Math.sin(r.dir || 0);
        const dx = x - r.x;
        const dz = z - r.z;
        const u = dx * c + dz * s; // rampa boyunca
        const v = -dx * s + dz * c; // enine
        if (Math.abs(v) > r.d / 2 || Math.abs(u) > r.w / 2) continue;
        const L = r.w / 2;
        const up = r.up ?? r.w / 3; // çıkış uzunluğu
        const flat = L - up;
        let hh;
        let dh;
        if (r.oneWay) {
          // tek yön: -L'den +L'ye düzgün yükselen eğik düzlem
          hh = (r.h * (u + L)) / (2 * L);
          dh = r.h / (2 * L);
        } else if (u < -flat) {
          hh = (r.h * (u + L)) / up;
          dh = r.h / up;
        } else if (u > flat) {
          hh = (r.h * (L - u)) / up;
          dh = -r.h / up;
        } else {
          hh = r.h;
          dh = 0;
        }
        if (hh > h) {
          h = hh;
          gx = dh * c;
          gz = dh * s;
        }
      }
    if (tr.zones)
      for (const zn of tr.zones) {
        if (zn.mu == null) continue;
        if (Math.abs(x - zn.x) <= zn.w / 2 && Math.abs(z - zn.z) <= zn.h / 2) mu = zn.mu;
      }
    return { h, gx, gz, mu };
  }

  _collide(s, h = 0.001) {
    const R = this.robot;
    let hit = false;
    let nx = 0;
    let nz = 0;
    for (let pass = 0; pass < 2; pass++)
      for (const sg of this.track.walls) {
        const q = segDist2(R.x, R.z, sg[0], sg[1], sg[2], sg[3]);
        if (q.d2 < ROBOT.radius * ROBOT.radius) {
          const d = Math.sqrt(q.d2) || 1e-6;
          const push = ROBOT.radius - d;
          const ux = (R.x - q.qx) / d;
          const uz = (R.z - q.qz) / d;
          R.x += ux * push;
          R.z += uz * push;
          nx += ux;
          nz += uz;
          hit = true;
        }
      }
    if (hit && s) {
      const L = Math.hypot(nx, nz) || 1;
      nx /= L;
      nz /= L;
      const c = Math.cos(R.th);
      const sn = Math.sin(R.th);
      let vx = c * s.v - sn * s.vy;
      let vz = sn * s.v + c * s.vy;
      const vn = vx * nx + vz * nz;
      if (vn < 0) {
        const e = 0.15; // çarpma sekmesi
        vx -= (1 + e) * vn * nx;
        vz -= (1 + e) * vn * nz;
        // duvar boyunca sürtünme (zamana bağlı)
        const f = Math.exp(-6 * h);
        vx *= f;
        vz *= f;
        s.v = c * vx + sn * vz;
        s.vy = -sn * vx + c * vz;
        if (-vn > 0.08 && this._sinceContact > 0.05) this.events.push({ type: 'hit', x: R.x - nx * ROBOT.radius, z: R.z - nz * ROBOT.radius, speed: -vn, t: this.stats.time });
      }
    }
    if (hit && !this._contact && this._sinceContact > 0.3) this.stats.collisions++;
    this._sinceContact = hit ? 0 : this._sinceContact + h;
    this._contact = hit;
  }

  /** Çizgi üzerindeki ilerleme (tur sayacı) ve hedef. */
  _progress(dt) {
    const R = this.robot;
    const st = this.stats;
    if ((this.track.id === 'odometry' || this.track.id === 'gyrosquare') && st.goal) {
      // eve dönüş: robot durduğunda başlangıca kalan uzaklık
      st.homeErr = Math.hypot(R.x - this.track.start.x, R.z - this.track.start.z);
      st.homeStill = Math.abs(R.v) < 1 && Math.abs(R.w) < 0.2 ? (st.homeStill || 0) + dt : 0;
    }
    const SP = this.track.speed;
    if (SP && R.x > SP.x0 && R.x < SP.x1) {
      // hız denetimi: ölçüm bölgesinde hedef hızdan sapmanın karekök ortalaması
      const e = Math.abs(R.v) - SP.target;
      const S = (st.speedLog ||= { sq: 0, t: 0, min: Infinity, max: 0 });
      S.sq += e * e * dt;
      S.t += dt;
      S.min = Math.min(S.min, Math.abs(R.v));
      S.max = Math.max(S.max, Math.abs(R.v));
      st.speedRms = Math.sqrt(S.sq / S.t);
    }
    if (this.clean) {
      // robot süpürge: gövdenin altındaki hücreler temizlenir (fırça çapı = gövde çapı)
      const C = this.clean;
      const r = ROBOT.radius;
      const i0 = Math.max(0, Math.floor((R.x - r - C.x0) / C.cell));
      const i1 = Math.min(C.nx - 1, Math.floor((R.x + r - C.x0) / C.cell));
      const j0 = Math.max(0, Math.floor((R.z - r - C.z0) / C.cell));
      const j1 = Math.min(C.nz - 1, Math.floor((R.z + r - C.z0) / C.cell));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const k = j * C.nx + i;
          if (C.g[k] !== 1) continue;
          const cx = C.x0 + (i + 0.5) * C.cell;
          const cz = C.z0 + (j + 0.5) * C.cell;
          if ((cx - R.x) ** 2 + (cz - R.z) ** 2 <= r * r) {
            C.g[k] = 2;
            C.done++;
            C.version++;
          }
        }
      st.cleaned = C.done / C.total;
    }
    const slot = this.track.slot;
    if (slot) {
      // park: robot gövdesi boşluğun içinde mi, kaldırıma paralel mi, durdu mu?
      const a = Math.abs(((R.th % Math.PI) + Math.PI) % Math.PI);
      st.parkAng = (Math.min(a, Math.PI - a) * 180) / Math.PI;
      st.parkErr = Math.hypot(R.x - slot.x, R.z - slot.z);
      st.parkIn = Math.abs(R.x - slot.x) <= slot.w / 2 - ROBOT.radius + 2 && R.z >= slot.z - slot.h / 2 + ROBOT.radius - 4;
      st.parkStill = st.parkIn && Math.abs(R.v) < 1 && Math.abs(R.w) < 0.2 ? (st.parkStill || 0) + dt : 0;
    }
    const checks = this.track.checks || [];
    if (checks.length && st.checkpoints < checks.length) {
      const c = checks[st.checkpoints];
      if (Math.hypot(R.x - c.x, R.z - c.z) < c.r) {
        st.checkpoints++;
        this.events.push({ type: 'check', n: st.checkpoints, of: checks.length, t: st.time });
      }
    }
    if (this.track.goal && !st.goal) {
      const g = this.track.goal;
      if (Math.hypot(R.x - g.x, R.z - g.z) < g.r && st.checkpoints >= checks.length) {
        if (this.track.runs === 2 && st.run1 == null) {
          // 1. tur (keşif): robot bitişte durunca başlangıca taşınır, 2. tur başlar
          this._still = Math.abs(R.v) < 1.5 && Math.abs(R.w) < 0.3 ? (this._still || 0) + dt : 0;
          if (this._still > 1) this._nextRun();
        } else {
          st.goal = true;
          st.goalTime = st.time;
          if (st.run1 != null) st.run2 = st.time - st.run2Start;
        }
      } else this._still = 0;
    }
    const cen = this.track.center;
    if (cen && !st.goal) {
      // koridor ortasından sapma (cm): karesel ortalama ve en büyüğü
      let q = Infinity;
      for (let i = 1; i < cen.length; i++) q = Math.min(q, segDist2(R.x, R.z, cen[i - 1][0], cen[i - 1][1], cen[i][0], cen[i][1]).d2);
      const d = Math.sqrt(q);
      st.centerSq = (st.centerSq || 0) + d * d * dt;
      st.centerT = (st.centerT || 0) + dt;
      st.centerErr = Math.sqrt(st.centerSq / st.centerT);
      st.centerMax = Math.max(st.centerMax || 0, d);
    }
    const L = this._lines[0];
    if (!L) return;
    const near = this._nearest(R.x, R.z);
    if (near.d > 6) st.offLine += dt;
    if (!L.closed) {
      this._prog = null;
      return;
    }
    // çizgiden uzaklaşınca son konum saklanır: kısa bir dolaşmadan (engel) dönünce aradaki yol sayılır,
    // pistin içinden kestirme (yarım tur) sayılmaz
    if (near.d > 15) return;
    if (this._prog != null) {
      let ds = near.s - this._prog;
      if (ds > L.length / 2) ds -= L.length;
      if (ds < -L.length / 2) ds += L.length;
      if (Math.abs(ds) < 100) this._accum += ds;
      const laps = Math.floor(Math.abs(this._accum) / L.length);
      if (laps > st.laps && st.checkpoints < checks.length) {
        // kontrol noktaları atlandı: tur sayılmaz
        this._accum -= Math.sign(this._accum) * L.length;
      } else if (laps > st.laps) {
        st.checkpoints = 0;
        st.laps = laps;
        const lt = st.time - this._lapStart;
        this._lapStart = st.time;
        st.lapTimes.push(lt);
        st.bestLap = st.bestLap == null ? lt : Math.min(st.bestLap, lt);
      }
    }
    this._prog = near.s;
  }

  _nearest(x, z) {
    let best = { d: Infinity, s: 0 };
    for (const L of this._lines)
      for (const sg of L.segs) {
        const q = segDist2(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]);
        if (q.d2 < best.d * best.d) best = { d: Math.sqrt(q.d2), s: sg.s0 + q.t * sg.len };
      }
    return best;
  }

  /** İki turlu pist: 1. tur süresini yaz, robotu başlangıca taşı (kod çalışmaya devam eder). */
  _nextRun() {
    const st = this.stats;
    const s = this.track.start;
    const R = this.robot;
    st.run1 = st.time;
    st.run2Start = st.time;
    Object.assign(R, { x: s.x, z: s.z, y: 0, th: s.th, vl: 0, vr: 0, v: 0, vy: 0, w: 0, wl: newWheel(), wr: newWheel(), pitch: 0, roll: 0 });
    this._encL = this._encR = 0; // tekerlek açısı sıfırlandı: enkoder sayacı sıçramasın
    this.trail1 = this.trail;
    this.trail = [[s.x, s.z]];
    this._still = 0;
    this.events.push({ type: 'run', n: 2, run1: st.run1, t: st.time });
  }

  /** Dünya koordinatında, araca göre (ileri, yana) ofsetli nokta. */
  local(ahead, side) {
    const R = this.robot;
    const c = Math.cos(R.th);
    const s = Math.sin(R.th);
    return [R.x + c * ahead - s * side, R.z + s * ahead + c * side];
  }

  /** Bir noktanın altında siyah çizgi var mı? (kesikli çizgilerde boşluklar beyaz) */
  onLine(x, z) {
    if (this.track.ring) return sumoDark(x, z);
    if (this._offTable(x, z)) return true; // boşluk: yansıma yok (siyah gibi okunur)
    for (const sp of this.track.spots || []) if ((x - sp.x) ** 2 + (z - sp.z) ** 2 <= sp.r * sp.r) return true;
    if (!this._lines.length) return false;
    for (const L of this._lines) {
      for (const sg of L.segs) {
        const q = segDist2(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]);
        if (q.d2 > (LINE_WIDTH / 2) ** 2) continue;
        if (!L.dash) return true;
        const per = L.dash[0] + L.dash[1];
        if ((sg.s0 + q.t * sg.len) % per < L.dash[0]) return true;
      }
    }
    return false;
  }

  /** Masa pistinde nokta tablanın dışında mı? */
  _offTable(x, z) {
    const T = this.track.table;
    return !!T?.y && !this.track.furniture && (Math.abs(x) > T.w / 2 || Math.abs(z) > T.h / 2);
  }

  /** Işın yönündeki ilk duvarın uzaklığı (hareketli engeller sayılmaz). */
  wallDistance(ox, oz, a) {
    let best = Infinity;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    for (const s of this.track.walls) best = Math.min(best, rayHit(ox, oz, dx, dz, s));
    return best;
  }

  /** Alev sensörleri (soldan sağa): 0–100. */
  flameSensors(n = this.opts.flames || 1) {
    return Array.from({ length: n }, (_, i) => (this.flames ? flameLevel(this, i, n) : 0));
  }

  /** Çizgi sensörleri (soldan sağa): true = altında siyah çizgi. */
  lineSensors(n = this.opts.lines) {
    return lineOffsets(n, this.track.sensorSpan).map((o) => {
      const [x, z] = this.local(ROBOT.lineAhead, o);
      return this.onLine(x, z);
    });
  }

  /**
   * Robotun önündeki iki LDR'nin gördüğü ışık (lx): [sol, sağ]. Sensörler ±30° dışa bakar;
   * yanan lambadan gelen ışık uzaklığın karesiyle azalır, açıyla (1+cosθ)²/4 kadar zayıflar.
   */
  ldrLux(n = 2) {
    const L = this.track.lamp;
    const amb = L?.ambient ?? 300;
    const lamp = L ? this.track.checks?.[this.stats.checkpoints] : null;
    const R = this.robot;
    const sides = n === 1 ? [0] : [-1, 1];
    return sides.map((s) => {
      if (!lamp) return amb;
      const [x, z] = this.local(8, 4 * s);
      const a = R.th + s * 0.52;
      const dx = lamp.x - x;
      const dz = lamp.z - z;
      const d = Math.hypot(dx, dz, L.h);
      const cos = (Math.cos(a) * dx + Math.sin(a) * dz) / d;
      const g = ((1 + cos) / 2) ** 2;
      return Math.round(Math.min(5000, amb + (L.k * g) / (d / 100) ** 2));
    });
  }

  /** Süpürge: bir dikdörtgenin içindeki temizlenebilir hücrelerin temizlenen oranı (0..1). */
  cleanedIn(r) {
    const C = this.clean;
    if (!C) return 0;
    let n = 0;
    let d = 0;
    for (let j = 0; j < C.nz; j++)
      for (let i = 0; i < C.nx; i++) {
        const g = C.g[j * C.nx + i];
        if (!g) continue;
        const cx = C.x0 + (i + 0.5) * C.cell;
        const cz = C.z0 + (j + 0.5) * C.cell;
        if (Math.abs(cx - r.x) < r.w / 2 && Math.abs(cz - r.z) < r.h / 2) {
          n++;
          if (g === 2) d++;
        }
      }
    return n ? d / n : 0;
  }

  /** Süpürge ızgarası: 0 = mobilya altı (temizlenemez), 1 = kirli, 2 = temiz. */
  _cleanInit() {
    const { w, h } = this.track.size;
    const cell = this.track.clean.cell;
    const nx = Math.round(w / cell);
    const nz = Math.round(h / cell);
    const g = new Uint8Array(nx * nz).fill(1);
    const x0 = -w / 2;
    const z0 = -h / 2;
    let total = nx * nz;
    for (const f of this.track.furniture || []) {
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          const cx = x0 + (i + 0.5) * cell;
          const cz = z0 + (j + 0.5) * cell;
          if (g[j * nx + i] && Math.abs(cx - f.x) < f.w / 2 && Math.abs(cz - f.z) < f.h / 2) {
            g[j * nx + i] = 0;
            total--;
          }
        }
    }
    return { cell, nx, nz, x0, z0, g, total, done: 0, version: 0 };
  }

  /** Bir noktanın altındaki çizgiye uzaklık (kesikli çizginin boşluğu uzak sayılır). */
  lineDist(x, z) {
    if (this._offTable(x, z)) return 0;
    let best = Infinity;
    for (const sp of this.track.spots || []) best = Math.min(best, Math.max(0, Math.hypot(x - sp.x, z - sp.z) - sp.r));
    for (const L of this._lines)
      for (const sg of L.segs) {
        const q = segDist2(x, z, sg.a[0], sg.a[1], sg.b[0], sg.b[1]);
        if (q.d2 >= best * best) continue;
        if (L.dash && (sg.s0 + q.t * sg.len) % (L.dash[0] + L.dash[1]) >= L.dash[0]) continue;
        best = Math.sqrt(q.d2);
      }
    return best;
  }

  /** 5'li (n'li) analog çizgi dizisi: her sensörün altındaki siyahlık oranı 0..1 (soldan sağa). */
  lineArray(n = 5) {
    const spot = 0.9; // sensörün gördüğü leke yarıçapı (cm)
    const out = [];
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * ROBOT.arraySpacing;
      const [x, z] = this.local(ROBOT.arrayAhead, o);
      if (this.track.ring) {
        out.push(sumoDark(x, z) ? 1 : 0);
        continue;
      }
      const d = this.lineDist(x, z);
      out.push(clamp((LINE_WIDTH / 2 + spot - d) / (2 * spot), 0, 1));
    }
    return out;
  }

  /** Bir ışın demetinin ilk duvara uzaklığı (cm). */
  _ray(ox, oz, a, cone, rays) {
    let best = Infinity;
    for (let k = -rays; k <= rays; k++) {
      const b = a + (rays ? (k / rays) * cone : 0);
      const dx = Math.cos(b);
      const dz = Math.sin(b);
      for (const s of this.track.walls) {
        const t = rayHit(ox, oz, dx, dz, s);
        if (t < best) best = t;
      }
      for (const o of this.obstacles || []) {
        const t = circleHit(ox, oz, dx, dz, o.x, o.z, o.r);
        if (t < best) best = t;
      }
    }
    return best;
  }

  /** Sharp IR mesafe sensörü (dar ışın, ±2°): cm, 3–150. */
  irDistance(dir = 0) {
    const [ox, oz] = this.local(ROBOT.irAhead, 0);
    return clamp(this._ray(ox, oz, this.robot.th + dir, (2 * Math.PI) / 180, 1), 3, 150);
  }

  /** Bir noktanın zemin rengi (0–255). */
  colorAt(x, z) {
    if (this.track.ring) return sumoDark(x, z) ? FLOOR_RGB.sumo : [240, 240, 240];
    const lit = this.track.lights ? taskColorAt(this, x, z) : null;
    if (lit) return lit;
    if (this.lineDist(x, z) <= LINE_WIDTH / 2) return LINE_RGB;
    for (const zn of this.track.zones || []) if (zn.rgb && Math.abs(x - zn.x) <= zn.w / 2 && Math.abs(z - zn.z) <= zn.h / 2) return zn.rgb;
    return FLOOR_RGB[this.track.kind] || FLOOR_RGB.arena;
  }

  /** Renk sensörünün altındaki renk. */
  color() {
    const [x, z] = this.local(...ROBOT.colorAt);
    return this.colorAt(x, z);
  }

  /** Tamponlar [sol, sağ]: ön yarıda duvar/engel teması. */
  bumpers() {
    const R = this.robot;
    const out = [false, false];
    const touch = (qx, qz) => {
      const a = Math.atan2(qz - R.z, qx - R.x) - R.th;
      const rel = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(rel) > (100 * Math.PI) / 180) return;
      if (rel <= 0.25) out[0] = true; // sol (−yan) ve tam ön
      if (rel >= -0.25) out[1] = true;
    };
    const lim = (ROBOT.radius + 0.6) ** 2;
    for (const s of this.track.walls) {
      const q = segDist2(R.x, R.z, s[0], s[1], s[2], s[3]);
      if (q.d2 < lim) touch(q.qx, q.qz);
    }
    for (const o of this.obstacles || []) {
      const d = Math.hypot(o.x - R.x, o.z - R.z);
      if (d < ROBOT.radius + o.r + 0.6) touch(o.x, o.z);
    }
    return out;
  }

  /** i. ultrason sensörünün ölçtüğü mesafe (cm, 2–400). Yön: 0 ön, 1 sağ, 2 sol. extra: servo açısı (rad, + sağa). */
  sonar(i = 0, extra = 0) {
    const R = this.robot;
    const dir = (SONAR_DIRS[i] ?? 0) + extra;
    const ahead = i === 0 ? ROBOT.sonarAhead : 0;
    const side = i === 1 ? ROBOT.radius - 3 : i === 2 ? -(ROBOT.radius - 3) : 0;
    const [ox, oz] = this.local(ahead, side);
    return clamp(this._ray(ox, oz, R.th + dir, (15 * Math.PI) / 180, 3), 2, 400);
  }

  /**
   * Doluluk ızgarası (haritalama): i. sonarın ölçümü d ile ışın boyunca hücreler "boş", uçtaki hücre "dolu"
   * olarak log-olasılıkla güncellenir. Konum robotun kendi bildiği (odometri) kabul edilir. 20 Hz'e kısılır.
   */
  mapRay(i, extra, d) {
    const st = this.stats;
    const last = (this._mapT ||= []);
    if (last[i] != null && st.time - last[i] < 0.05) return;
    last[i] = st.time;
    const M = this.occ || this._occInit();
    const R = this.robot;
    const ahead = i === 0 ? ROBOT.sonarAhead : 0;
    const side = i === 1 ? ROBOT.radius - 3 : i === 2 ? -(ROBOT.radius - 3) : 0;
    const [ox, oz] = this.local(ahead, side);
    const a = R.th + (SONAR_DIRS[i] ?? 0) + extra;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const hit = d < 390;
    const end = Math.min(d, 390);
    const cellOf = (x, z) => {
      const cx = Math.floor((x - M.x0) / M.cell);
      const cz = Math.floor((z - M.z0) / M.cell);
      return cx >= 0 && cz >= 0 && cx < M.nx && cz < M.nz ? cz * M.nx + cx : -1;
    };
    const endCell = hit ? cellOf(ox + ca * end, oz + sa * end) : -2;
    let prev = -1;
    for (let r = 0; r < end - M.cell * 0.5; r += M.cell * 0.5) {
      const k = cellOf(ox + ca * r, oz + sa * r);
      if (k < 0 || k === prev || k === endCell) continue;
      prev = k;
      M.lo[k] = Math.max(-3, M.lo[k] - 0.4);
    }
    if (endCell >= 0) M.lo[endCell] = Math.min(4, M.lo[endCell] + 0.9);
    M.version++;
  }

  _occInit() {
    const cell = 5;
    const { w, h } = this.track.size;
    const nx = Math.ceil(w / cell) + 2; // kenar duvarları için birer hücre pay
    const nz = Math.ceil(h / cell) + 2;
    this.occ = { cell, nx, nz, x0: -(nx * cell) / 2, z0: -(nz * cell) / 2, lo: new Float32Array(nx * nz), version: 0 };
    return this.occ;
  }

  /** Haritanın özeti: keşfedilen alan oranı, dolu hücre sayısı ve dolu hücrelerin gerçek duvara yakınlığı (isabet). */
  mapStats() {
    const M = this.occ;
    if (!M) return { known: 0, occupied: 0, precision: 0 };
    let known = 0;
    let occ = 0;
    let good = 0;
    for (let k = 0; k < M.lo.length; k++) {
      const v = M.lo[k];
      if (Math.abs(v) > 0.5) known++;
      if (v > 1) {
        occ++;
        const x = M.x0 + ((k % M.nx) + 0.5) * M.cell;
        const z = M.z0 + (Math.floor(k / M.nx) + 0.5) * M.cell;
        if (this._wallDist(x, z) < M.cell * 1.5) good++;
      }
    }
    return { known: known / M.lo.length, occupied: occ, precision: occ ? good / occ : 0 };
  }

  _wallDist(x, z) {
    let q = Infinity;
    for (const w of this.track.walls || []) q = Math.min(q, segDist2(x, z, w[0], w[1], w[2], w[3]).d2);
    return Math.sqrt(q);
  }

  /** Görev başarıldı mı? (parkura göre) */
  done() {
    if (this.track.task) return taskDone(this);
    const st = this.stats;
    switch (this.track.id) {
      case 'oval':
      case 'eight':
      case 'dashed':
      case 'ramp':
      case 'colors':
        return st.laps >= 1;
      case 'maze':
      case 'scurve':
      case 'linemaze':
      case 'linemaze2':
        return st.goal;
      case 'sumo':
        return (st.sumo?.wins || 0) >= 2;
      case 'balance':
        return st.upright >= 30 && !st.fallen;
      case 'lineblock':
        return st.laps >= 1 && st.collisions === 0;
      case 'corridor':
        return st.goal && st.collisions === 0;
      case 'odometry':
        return st.goal && st.collisions === 0 && st.homeStill > 0.5;
      case 'gyrosquare':
        return st.goal && st.collisions === 0 && st.homeStill > 0.5;
      case 'light':
        return st.checkpoints >= 3 && st.collisions === 0;
      case 'hillspeed':
        return st.goal && st.collisions === 0 && (st.speedRms ?? 99) < 6.5;
      case 'vacuum':
        return (st.cleaned || 0) >= this.track.clean.target && st.time <= this.track.clean.limit;
      case 'parking':
        return !!st.parkIn && st.collisions === 0 && st.parkAng < 12 && st.parkStill > 0.5;
      case 'convoy':
        return st.time >= 40 && st.collisions === 0 && st.follow?.rms != null && st.follow.rms < 10;
      case 'obstacles':
        return st.time >= 60 && st.collisions === 0 && st.distance >= 500;
      default:
        if (this.track.custom) {
          if (this.track.goal) return st.goal;
          if (this._lines.some((l) => l.closed)) return st.laps >= 1;
        }
        return false;
    }
  }

  /** Yarış süresi: hedefe varış ya da ilk tur (yoksa null). */
  raceTime() {
    const st = this.stats;
    if (st.goal) return st.run2 ?? st.goalTime;
    if (st.lapTimes?.length) return st.lapTimes[0];
    return null;
  }
}
