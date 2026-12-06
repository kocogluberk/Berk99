// Robot dünyası: iki tekerlekli (diferansiyel sürüşlü) araba, pistler, sensörler.
// Saf JS — DOM/three yok. Birimler: cm, s, rad. Üstten bakış: x sağa, z aşağı (ekrana doğru);
// θ = 0 → +x yönü, θ artınca araba sağa döner.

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
};

/** Çizgi sensörlerinin yanal konumları (sola negatif). */
export function lineOffsets(n) {
  if (n <= 1) return [0];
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

export const TRACK_IDS = Object.keys(TRACKS);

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
  return { segs, length: acc, closed: !!line.closed };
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
    this.robot = { x: s.x, z: s.z, th: s.th, vl: 0, vr: 0 };
    this.stats = { time: 0, distance: 0, collisions: 0, laps: 0, lapTimes: [], bestLap: null, offLine: 0, goal: false, goalTime: null };
    this._contact = false;
    this._prog = null;
    this._accum = 0;
    this._lapStart = 0;
    this.version = (this.version || 0) + 1;
  }

  /** dt saniye ilerlet; VL/VR sol/sağ motor gerilimi (V, + ileri). */
  step(dt, VL, VR) {
    if (!(dt > 0)) return;
    const R = this.robot;
    const target = (V) => {
      const f = (V || 0) / ROBOT.vnom;
      const a = Math.abs(f);
      return a < ROBOT.dead ? 0 : Math.sign(f) * ROBOT.vmax * clamp((a - ROBOT.dead) / (1 - ROBOT.dead), 0, 1.4);
    };
    // alt adımlar: hızlı dönüşlerde ve çarpışmada kararlı kalsın
    const n = Math.max(1, Math.ceil(dt / 0.004));
    const h = dt / n;
    const k = 1 - Math.exp(-h / ROBOT.tau);
    const tl = target(VL);
    const tr = target(VR);
    for (let i = 0; i < n; i++) {
      R.vl += (tl - R.vl) * k;
      R.vr += (tr - R.vr) * k;
      const v = (R.vl + R.vr) / 2;
      const w = (R.vl - R.vr) / ROBOT.track;
      const th = R.th + w * h * 0.5;
      const x0 = R.x;
      const z0 = R.z;
      R.x += Math.cos(th) * v * h;
      R.z += Math.sin(th) * v * h;
      R.th = (((R.th + w * h) % TAU) + TAU) % TAU;
      this._collide();
      this.stats.distance += Math.hypot(R.x - x0, R.z - z0);
    }
    this.stats.time += dt;
    this._progress(dt);
    this.version++;
  }

  _collide() {
    const R = this.robot;
    let hit = false;
    for (let pass = 0; pass < 2; pass++)
      for (const s of this.track.walls) {
        const q = segDist2(R.x, R.z, s[0], s[1], s[2], s[3]);
        if (q.d2 < ROBOT.radius * ROBOT.radius) {
          const d = Math.sqrt(q.d2) || 1e-6;
          const push = ROBOT.radius - d;
          R.x += ((R.x - q.qx) / d) * push;
          R.z += ((R.z - q.qz) / d) * push;
          hit = true;
        }
      }
    if (hit && !this._contact) this.stats.collisions++;
    if (hit) {
      // duvara sürtünme: hız kaybı
      R.vl *= 0.9;
      R.vr *= 0.9;
    }
    this._contact = hit;
  }

  /** Çizgi üzerindeki ilerleme (tur sayacı) ve hedef. */
  _progress(dt) {
    const R = this.robot;
    const st = this.stats;
    if (this.track.goal && !st.goal) {
      const g = this.track.goal;
      if (Math.hypot(R.x - g.x, R.z - g.z) < g.r) {
        st.goal = true;
        st.goalTime = st.time;
      }
    }
    const L = this._lines[0];
    if (!L) return;
    const near = this._nearest(R.x, R.z);
    if (near.d > 6) st.offLine += dt;
    if (near.d > 15 || !L.closed) {
      this._prog = null;
      return;
    }
    if (this._prog != null) {
      let ds = near.s - this._prog;
      if (ds > L.length / 2) ds -= L.length;
      if (ds < -L.length / 2) ds += L.length;
      this._accum += ds;
      const laps = Math.floor(Math.abs(this._accum) / L.length);
      if (laps > st.laps) {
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

  /** Dünya koordinatında, araca göre (ileri, yana) ofsetli nokta. */
  local(ahead, side) {
    const R = this.robot;
    const c = Math.cos(R.th);
    const s = Math.sin(R.th);
    return [R.x + c * ahead - s * side, R.z + s * ahead + c * side];
  }

  /** Bir noktanın altında siyah çizgi var mı? */
  onLine(x, z) {
    return this._lines.length > 0 && this._nearest(x, z).d <= LINE_WIDTH / 2;
  }

  /** Çizgi sensörleri (soldan sağa): true = altında siyah çizgi. */
  lineSensors(n = this.opts.lines) {
    return lineOffsets(n).map((o) => {
      const [x, z] = this.local(ROBOT.lineAhead, o);
      return this.onLine(x, z);
    });
  }

  /** i. ultrason sensörünün ölçtüğü mesafe (cm, 2–400). Yön: 0 ön, 1 sağ, 2 sol. */
  sonar(i = 0) {
    const R = this.robot;
    const dir = SONAR_DIRS[i] ?? 0;
    const ahead = i === 0 ? ROBOT.sonarAhead : 0;
    const side = i === 1 ? ROBOT.radius - 3 : i === 2 ? -(ROBOT.radius - 3) : 0;
    const [ox, oz] = this.local(ahead, side);
    let best = Infinity;
    const cone = (15 * Math.PI) / 180;
    for (let k = -3; k <= 3; k++) {
      const a = R.th + dir + (k / 3) * cone;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      for (const s of this.track.walls) {
        const t = rayHit(ox, oz, dx, dz, s);
        if (t < best) best = t;
      }
    }
    return clamp(best, 2, 400);
  }

  /** Görev başarıldı mı? (parkura göre) */
  done() {
    const st = this.stats;
    switch (this.track.id) {
      case 'oval':
      case 'eight':
        return st.laps >= 1;
      case 'maze':
        return st.goal;
      case 'obstacles':
        return st.time >= 60 && st.collisions === 0 && st.distance >= 500;
      default:
        return false;
    }
  }
}
