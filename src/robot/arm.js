// Masaüstü robot kol (4 servo: taban, omuz, dirsek, kıskaç). Saf JS, birimler cm, s, derece.
// Paralel bağlantılı kol (MeArm tipi): kıskaç her zaman dik aşağı bakar.
//   taban:  90° → kol +x yönüne bakar; açı artınca +z'ye döner
//   omuz:   üst kolun yatayla açısı (0° ileri yatay, 90° dik, 180° geri yatay)
//   dirsek: ön kolun yatayla açısı + 90 (90° → ön kol yatay; küçüldükçe aşağı eğilir)
//   kıskaç: 90° tam açık (çene aralığı 4,2 cm), 30° ve altı kapalı

const D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const ARM = {
  H0: 7.5, // omuz ekseni masa üstünden yüksekliği
  L1: 10.5, // üst kol
  L2: 10, // ön kol (bilek eksenine)
  L3: 5.5, // bilekten kıskaç ucuna (dik aşağı)
  gapMax: 4.2, // açık çene aralığı
  cube: 3, // küp kenarı
  limits: { base: [0, 180], shoulder: [15, 170], elbow: [10, 170], grip: [20, 100] },
  rate: 600, // servo hızı (°/s) — servo parçasında da aynı
};

/** Servo açılarından (derece) eklem konumları ve kıskaç ucu. */
export function armFK(a, P = ARM) {
  const yaw = ((a.base ?? 90) - 90) * D2R;
  const s = (a.shoulder ?? 90) * D2R;
  const e = ((a.elbow ?? 90) - 90) * D2R;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const r1 = P.L1 * Math.cos(s);
  const y1 = P.H0 + P.L1 * Math.sin(s);
  const r2 = r1 + P.L2 * Math.cos(e);
  const y2 = y1 + P.L2 * Math.sin(e);
  const pt = (r, y) => [r * cy, y, r * sy];
  return { shoulder: pt(0, P.H0), elbow: pt(r1, y1), wrist: pt(r2, y2), tip: pt(r2, y2 - P.L3), yaw, reach: r2 };
}

/** Ters kinematik: kıskaç ucunu (x, y, z) noktasına götüren servo açıları ya da null (erişilemez). */
export function armIK(x, y, z, P = ARM) {
  const yaw = Math.atan2(z, x);
  const r = Math.hypot(x, z);
  const ty = y + P.L3 - P.H0;
  const d2 = r * r + ty * ty;
  const c = (d2 - P.L1 * P.L1 - P.L2 * P.L2) / (2 * P.L1 * P.L2);
  if (c < -1 || c > 1) return null;
  const q = Math.acos(c); // dirsek bükümü
  const a1 = Math.atan2(ty, r) + Math.atan2(P.L2 * Math.sin(q), P.L1 + P.L2 * Math.cos(q));
  const phi2 = a1 - q;
  const out = { base: 90 + yaw / D2R, shoulder: a1 / D2R, elbow: phi2 / D2R + 90 };
  const L = P.limits;
  if (out.base < L.base[0] - 1e-6 || out.base > L.base[1] + 1e-6) return null;
  if (out.shoulder < L.shoulder[0] - 1e-6 || out.shoulder > L.shoulder[1] + 1e-6) return null;
  if (out.elbow < L.elbow[0] - 1e-6 || out.elbow > L.elbow[1] + 1e-6) return null;
  return out;
}

/** Kıskaç açısından çene aralığı (cm). */
export function gripGap(deg, P = ARM) {
  return clamp((deg - 30) / 60, 0, 1) * P.gapMax;
}

export const ARM_SCENES = {
  arm: {
    id: 'arm',
    name: 'Robot kol masası',
    kind: 'arm',
    size: { w: 70, h: 56 },
    cubes: [
      { id: 'red', color: 0xd9363e, x: 16, z: 5 },
      { id: 'green', color: 0x2eaa55, x: 15, z: -6 },
      { id: 'blue', color: 0x2f6fd6, x: 11, z: -13 },
    ],
    boxes: [
      { id: 'red', color: 0xd9363e, x: 3, z: 16, w: 8, d: 8, h: 3 },
      { id: 'green', color: 0x2eaa55, x: 3, z: -16, w: 8, d: 8, h: 3 },
    ],
    goalText: 'Kırmızı küpü kırmızı kutuya, yeşil küpü yeşil kutuya taşı',
  },
  armsort: {
    id: 'armsort',
    name: 'Renk ayıklama bandı',
    kind: 'arm',
    size: { w: 70, h: 56 },
    cubes: [],
    // besleme noktası: küpler sırayla gelir, altındaki renk sensörü (TCS34725) rengi okur
    feed: { x: 17, z: 0, seq: ['red', 'blue', 'green', 'blue', 'red', 'green'] },
    boxes: [
      { id: 'red', color: 0xd9363e, x: 3, z: 16, w: 8, d: 8, h: 3 },
      { id: 'green', color: 0x2eaa55, x: 3, z: -16, w: 8, d: 8, h: 3 },
      { id: 'blue', color: 0x2f6fd6, x: 13, z: -12, w: 8, d: 8, h: 3 },
    ],
    goalText: 'Besleme noktasına gelen 6 küpün rengini sensörle oku ve her birini kendi rengindeki kutuya koy',
  },
};

Object.assign(ARM_SCENES, {
  armstack: {
    id: 'armstack',
    name: 'Kule yapma',
    kind: 'arm',
    size: { w: 70, h: 56 },
    cubes: [
      { id: 'red', color: 0xd9363e, x: 16, z: 5 },
      { id: 'green', color: 0x2eaa55, x: 15, z: -6 },
      { id: 'blue', color: 0x2f6fd6, x: 11, z: -13 },
    ],
    boxes: [],
    // kule noktası: altta kırmızı, ortada yeşil, üstte mavi
    tower: { x: 6, z: 12, order: ['red', 'green', 'blue'] },
    goalText: 'Üç küpü işaretli noktaya üst üste koy: altta kırmızı, ortada yeşil, üstte mavi',
  },
});

const CUBE_HEX = { red: 0xd9363e, green: 0x2eaa55, blue: 0x2f6fd6 };
const CUBE_RGB = { red: [210, 40, 45], green: [40, 170, 70], blue: [40, 80, 210] };
const TABLE_RGB = [120, 112, 100];

export class ArmWorld {
  constructor(sceneId = 'arm') {
    this.isArm = true;
    this.track = ARM_SCENES[sceneId] || ARM_SCENES.arm;
    this.opts = {};
    this.reset();
  }

  reset() {
    const tr = this.track;
    this.angles = { base: 90, shoulder: 90, elbow: 90, grip: 90 };
    this.cubes = tr.cubes.map((c) => ({ ...c, y: 0, vy: 0, held: false, rest: true }));
    this.stats = { time: 0, picks: 0, drops: 0, placed: 0, wrong: 0, goal: false, goalTime: null, distance: 0, collisions: 0, energy: 0 };
    this.events = [];
    this._feedN = 0;
    this._feedWait = 0;
    if (tr.feed) this._spawn(0);
    this.trail = [];
    this.held = null;
    this.version = (this.version || 0) + 1;
    this.robot = { x: 0, z: 0, th: 0, v: 0, w: 0, wl: { I: 0 }, wr: { I: 0 } };
    this.fk = armFK(this.angles);
  }

  setMotors() {}

  /** Besleme noktasına sıradaki küpü bırak (y yüksekten düşer). */
  _spawn(y = 4) {
    const f = this.track.feed;
    const id = f.seq[this._feedN++];
    this.cubes.push({ id, color: CUBE_HEX[id], x: f.x, z: f.z, y, vy: 0, held: false, rest: y === 0, n: this._feedN });
    this.events.push({ type: 'feed', id, n: this._feedN, t: this.stats.time });
  }

  /** Besleme noktasında duran (tutulmayan) küp. */
  _atFeed() {
    const f = this.track.feed;
    if (!f) return null;
    return this.cubes.find((c) => !c.held && Math.hypot(c.x - f.x, c.z - f.z) < 1.8 && c.y < 1) || null;
  }

  /** Renk sensörü (besleme noktasının altında): küp varsa onun rengi, yoksa masa. */
  color() {
    const c = this._atFeed();
    return c ? CUBE_RGB[c.id] || [200, 200, 200] : TABLE_RGB;
  }

  /** dt s ilerlet; angles: servo açıları (derece) {base, shoulder, elbow, grip}. */
  step(dt, angles) {
    if (!(dt > 0)) return;
    const L = ARM.limits;
    const A = this.angles;
    for (const k of ['base', 'shoulder', 'elbow', 'grip']) if (angles?.[k] != null) A[k] = clamp(angles[k], L[k][0], L[k][1]);
    const fk = armFK(A);
    const tip0 = this.fk.tip;
    // kıskaç masanın içine giremez: uç masaya dayanırsa dirsek orada kalır (görsel olarak masaya değer)
    if (fk.tip[1] < 0) fk.tip[1] = 0;
    this.stats.distance += Math.hypot(fk.tip[0] - tip0[0], fk.tip[1] - tip0[1], fk.tip[2] - tip0[2]);
    this.fk = fk;
    const gap = gripGap(A.grip);
    this.gap = gap;
    const [tx, ty, tz] = fk.tip;
    // tutma / bırakma
    if (this.held) {
      const c = this.held;
      if (gap > ARM.cube + 0.35) {
        c.held = false;
        c.rest = false;
        c.vy = 0;
        this.held = null;
        this.stats.drops++;
        this.events.push({ type: 'drop', id: c.id, t: this.stats.time });
      } else {
        c.x = tx;
        c.z = tz;
        c.y = Math.max(0, ty - ARM.cube / 2 - 0.6);
      }
    } else if (gap <= ARM.cube + 0.1) {
      for (const c of this.cubes) {
        if (c.held) continue;
        const dh = Math.hypot(c.x - tx, c.z - tz);
        const midY = c.y + ARM.cube / 2;
        if (dh < 1.6 && Math.abs(ty - (midY + 0.6)) < 1.6) {
          // çene kapanırken küp ortalanır
          c.held = true;
          c.rest = false;
          this.held = c;
          this.stats.picks++;
          this.events.push({ type: 'pick', id: c.id, t: this.stats.time });
          break;
        }
      }
    }
    // serbest küpler: düşme ve yığılma
    for (const c of this.cubes) {
      if (c.held || c.rest) continue;
      c.vy -= 981 * dt;
      c.y += c.vy * dt;
      const floor = this._floorUnder(c);
      if (c.y <= floor) {
        c.y = floor;
        c.vy = 0;
        c.rest = true;
      }
    }
    // kutudaki küpler
    let placed = 0;
    let wrong = 0;
    for (const c of this.cubes) {
      const b = this.boxOf(c);
      if (b && c.rest && b.id === c.id) placed++;
      else if (b && c.rest) wrong++;
    }
    this.stats.placed = placed;
    this.stats.wrong = wrong;
    // besleme: nokta boşalınca 1 s sonra sıradaki küp gelir
    const f = this.track.feed;
    if (f && this._feedN < f.seq.length) {
      this._feedWait = this._atFeed() ? 0 : this._feedWait + dt;
      if (this._feedWait > 1) {
        this._feedWait = 0;
        this._spawn();
      }
    }
    const tw = this.track.tower;
    if (tw) {
      // kule: noktanın üstünde duran küpler, alttan sıralı; doğru renk ve düzgün istif sayılır
      const st = this.cubes.filter((c) => c.rest && !c.held && Math.hypot(c.x - tw.x, c.z - tw.z) < 1.5).sort((a, b) => a.y - b.y);
      let k = 0;
      while (k < st.length && k < tw.order.length && st[k].id === tw.order[k] && Math.abs(st[k].y - k * ARM.cube) < 0.3) k++;
      this.stats.placed = k;
      this.stats.wrong = st.length - k;
      this.stats.height = st.length ? Math.max(...st.map((c) => c.y)) + ARM.cube : 0;
    }
    const need = f ? f.seq.length : tw ? tw.order.length : this.track.boxes.length;
    if (!this.stats.goal && (tw ? this.stats.placed : placed) >= need) {
      this.stats.goal = true;
      this.stats.goalTime = this.stats.time;
    }
    this.stats.time += dt;
    this.version++;
  }

  /** Küpün altında kalan yüzey yüksekliği (masa, kutu tabanı ya da başka küp). */
  _floorUnder(c) {
    let f = 0;
    const b = this.boxOf(c);
    if (b) f = 0.3; // kutu tabanı
    for (const o of this.cubes) {
      if (o === c || o.held || !o.rest) continue;
      if (Math.abs(o.x - c.x) < ARM.cube * 0.9 && Math.abs(o.z - c.z) < ARM.cube * 0.9) f = Math.max(f, o.y + ARM.cube);
    }
    return f;
  }

  /** Küp hangi kutunun içinde (merkezi kutu tabanında)? */
  boxOf(c) {
    for (const b of this.track.boxes) if (Math.abs(c.x - b.x) <= b.w / 2 - 0.5 && Math.abs(c.z - b.z) <= b.d / 2 - 0.5) return b;
    return null;
  }

  done() {
    return this.stats.goal;
  }
}
