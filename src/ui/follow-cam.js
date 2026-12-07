// Takip kamerası yardımcıları (saf, three.js'ye bağımlı değil; test edilebilir).
// Robot simülasyonu çizimden seyrek (≈20–60 Hz, düzensiz) ilerler. Bu yüzden:
//  1) PoseInterp: son iki simülasyon pozu arasında zamana göre ara değer → robot her karede akıcı hareket eder
//  2) FollowRig: yön (heading) ve konum kritik sönümlü yayla izlenir → yalpalayan çizgi izleyende kamera sallanmaz

const TAU = Math.PI * 2;

/** a → b en kısa yoldan açısal fark (−π..π] */
export function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d <= -Math.PI) d += TAU;
  return d;
}

/** Açı ara değeri; ±π sarmasını kısa yoldan geçer */
export const lerpAngle = (a, b, t) => a + angleDiff(a, b) * t;

/**
 * Kritik sönümlü yay (aşma yapmaz). st = { v } hız durumu; dönüş yeni değer.
 * smoothTime: hedefe ~varış süresi (s).
 */
export function smoothDamp(cur, target, st, smoothTime, dt) {
  if (!(dt > 0)) return cur;
  const T = Math.max(1e-4, smoothTime);
  const omega = 2 / T;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = cur - target;
  const temp = (st.v + omega * change) * dt;
  st.v = (st.v - omega * temp) * exp;
  let out = target + (change + temp) * exp;
  // hedefi geçmesin
  if (target - cur > 0 === out > target) {
    out = target;
    st.v = 0;
  }
  return out;
}

/** Açı için smoothDamp (sarmalı) */
export function smoothDampAngle(cur, target, st, smoothTime, dt) {
  return smoothDamp(cur, cur + angleDiff(cur, target), st, smoothTime, dt);
}

const KEYS = ['x', 'y', 'z', 'roll', 'pitch', 'tilt'];

/** İki simülasyon pozu arasında zamanla ara değer (bir adım gecikmeli, akıcı) */
export class PoseInterp {
  constructor({ snap = 30 } = {}) {
    this.snap = snap; // bu kadar (birim) sıçrama ışınlanma sayılır → ara değer yapılmaz
    this.a = null;
    this.b = null;
    this.ta = 0;
    this.tb = 0;
    this.tp = 0;
  }

  static read(R) {
    return { x: R.x, y: R.y || 0, z: R.z, th: R.th, roll: R.roll || 0, pitch: R.pitch || 0, tilt: R.tilt || 0 };
  }

  reset(R, t = 0) {
    this.a = this.b = PoseInterp.read(R);
    this.ta = this.tb = this.tp = t;
  }

  /** Yeni simülasyon pozu (dünya sürümü değiştiğinde) */
  push(R, t) {
    const p = PoseInterp.read(R);
    if (!this.b || Math.hypot(p.x - this.b.x, p.z - this.b.z) > this.snap) return this.reset(R, t);
    // ara değer o anki çizilen pozdan başlar → yeni örnek gelince geri sıçrama olmaz
    this.a = this.sample(t);
    this.b = p;
    // aralık: son iki örneğin gerçek aralığı (çok kısa/uzunsa sınırla)
    const gap = Math.min(0.12, Math.max(0.012, (t - this.tp) / 1000 || 0.05));
    this.tp = t;
    this.ta = t;
    this.tb = t + gap * 1000;
  }

  /** t anındaki çizim pozu */
  sample(t) {
    const { a, b } = this;
    if (!a) return null;
    const span = this.tb - this.ta;
    const k = span > 0 ? Math.min(1, Math.max(0, (t - this.ta) / span)) : 1;
    const o = { th: lerpAngle(a.th, b.th, k) };
    for (const key of KEYS) o[key] = a[key] + (b[key] - a[key]) * k;
    return o;
  }

  /** Ara değer hâlâ sürüyor mu (çizim gerekli) */
  busy(t) {
    return !!this.a && t < this.tb;
  }
}

/**
 * Arkadan alçak takip çekimi. Birimler sahneyle aynı (robot: cm).
 * back: robotun arkasında uzaklık, height: kamera yüksekliği, ahead: bakış noktasının öndeki uzaklığı, lookH: bakış yüksekliği
 */
export class FollowRig {
  constructor({ back = 45, height = 22, ahead = 20, lookH = 4, headingTime = 0.35, posTime = 0.18, lookTime = 0.1 } = {}) {
    Object.assign(this, { back, height, ahead, lookH, headingTime, posTime, lookTime });
    this.ready = false;
  }

  reset() {
    this.ready = false;
  }

  _target(p, th) {
    const c = Math.cos(th);
    const s = Math.sin(th);
    return {
      pos: [p.x - c * this.back, p.y + this.height, p.z - s * this.back],
      look: [p.x + c * this.ahead, p.y + this.lookH, p.z + s * this.ahead],
    };
  }

  /** p: { x, y, z, th }; dönüş { pos:[x,y,z], look:[x,y,z], moving } */
  update(p, dt) {
    if (!this.ready) {
      this.ready = true;
      this.th = p.th;
      this.thv = { v: 0 };
      const t = this._target(p, p.th);
      this.pos = t.pos;
      this.look = t.look;
      this.pv = [{ v: 0 }, { v: 0 }, { v: 0 }];
      this.lv = [{ v: 0 }, { v: 0 }, { v: 0 }];
      return { pos: [...this.pos], look: [...this.look], moving: false };
    }
    this.th = smoothDampAngle(this.th, p.th, this.thv, this.headingTime, dt);
    const t = this._target(p, this.th);
    let moving = Math.abs(angleDiff(this.th, p.th)) > 1e-3;
    for (let i = 0; i < 3; i++) {
      this.pos[i] = smoothDamp(this.pos[i], t.pos[i], this.pv[i], this.posTime, dt);
      this.look[i] = smoothDamp(this.look[i], t.look[i], this.lv[i], this.lookTime, dt);
      if (Math.abs(this.pos[i] - t.pos[i]) > 0.01 || Math.abs(this.look[i] - t.look[i]) > 0.01) moving = true;
    }
    return { pos: [...this.pos], look: [...this.look], moving };
  }
}
