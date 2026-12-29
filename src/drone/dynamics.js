// 6 serbestlik dereceli çok rotorlu fiziği (saf). Dünya ekseni: x doğu, y yukarı, z güney (three.js ile aynı).
// Gövde ekseni: x ileri (burun), y yukarı (itki), z sağ. Kuaterniyon gövde → dünya.
// Motor: I = (u·V − ω/Kv)/Rm, Jr·ω̇ = Kt·(I − I0) − Q(ω); pervane T = Ct·ρ·n²·D⁴, Q = Cq·ρ·n²·D⁵.
// Pil: OCV(SOC)·hücre − I·Rpaket; yer etkisi, sürükleme, rüzgâr + türbülans, çarpışma.
import { physicalModel, cellOCV, RHO, G } from './design.js';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------- küçük vektör/kuaterniyon yardımcıları
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
};

/** q = [w, x, y, z] ile vektör döndür (gövde → dünya). */
export function qRot(q, v) {
  const [w, x, y, z] = q;
  const t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [v[0] + w * t[0] + (y * t[2] - z * t[1]), v[1] + w * t[1] + (z * t[0] - x * t[2]), v[2] + w * t[2] + (x * t[1] - y * t[0])];
}
export const qConj = (q) => [q[0], -q[1], -q[2], -q[3]];
export function qMul(a, b) {
  return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
}
export function qNorm(q) {
  const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}
/** Eksen-açıdan kuaterniyon. */
export function qAxis(ax, a) {
  const s = Math.sin(a / 2);
  return [Math.cos(a / 2), ax[0] * s, ax[1] * s, ax[2] * s];
}
/**
 * Euler açıları (rad): roll (gövde x etrafında, + sağ kanat aşağı), pitch (gövde z etrafında, + burun yukarı),
 * yaw (dünya y etrafında, + sola dönüş — üstten saat yönü tersi). Sıra: yaw → pitch → roll.
 */
export function qEuler(q) {
  const f = qRot(q, [1, 0, 0]); // burun
  const r = qRot(q, [0, 0, 1]); // sağ kanat
  const u = qRot(q, [0, 1, 0]);
  const pitch = Math.asin(Math.max(-1, Math.min(1, f[1])));
  const yaw = Math.atan2(-f[2], f[0]);
  const roll = Math.atan2(-r[1], u[1]);
  return { roll, pitch, yaw };
}
export function qFromEuler(roll, pitch, yaw) {
  return qNorm(qMul(qMul(qAxis([0, 1, 0], yaw), qAxis([0, 0, 1], pitch)), qAxis([1, 0, 0], roll)));
}

// ---------------------------------------------------------------- rastgele (tekrarlanabilir)
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  const u = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  return { u, n: () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(TAU * u()) };
}

/** Motor yerleşimi: konum (gövde, m) ve dönüş yönü (+1 saat yönü tersi üstten). Quad X / Hexa X. */
export function motorLayout(n, arm) {
  const out = [];
  for (let i = 0; i < n; i++) {
    // quad: 45°, 135°… (ön-sağ, arka-sağ, arka-sol, ön-sol); hexa: 30°, 90°…
    const a = (n === 4 ? Math.PI / 4 : Math.PI / 6) + (i * TAU) / n;
    out.push({ pos: [arm * Math.cos(a), 0, arm * Math.sin(a)], dir: i % 2 === 0 ? 1 : -1 });
  }
  return out;
}

/**
 * Drone gövdesi. sel: tasarım seçimi (catalog). opts: { wind:[x,y,z] m/s, gust (0..1), seed, noise (1 = gerçekçi) }.
 */
/** (px, pz) noktasının (x1, z1)–(x2, z2) doğru parçasına uzaklığı. */
function segDist(px, pz, x1, z1, x2, z2) {
  const ex = x2 - x1;
  const ez = z2 - z1;
  const k = Math.max(0, Math.min(1, ((px - x1) * ex + (pz - z1) * ez) / (ex * ex + ez * ez || 1)));
  return Math.hypot(px - x1 - k * ex, pz - z1 - k * ez);
}

export class DroneBody {
  constructor(sel, opts = {}) {
    this.sel = sel;
    this.m = physicalModel(sel);
    // itki momentleri ağırlık merkezine göre: AM öndeyse motorlar ona göre geride kalır
    this.layout = motorLayout(this.m.n, this.m.arm).map((L) => ({ ...L, pos: [L.pos[0] - (this.m.cgX || 0), 0, L.pos[2]] }));
    this.opts = { wind: [0, 0, 0], gust: 0, noise: 1, seed: 7, ...opts };
    this.reset();
  }

  reset(pos = [0, 0, 0], yaw = 0) {
    const n = this.m.n;
    this.pos = pos.slice();
    this.vel = [0, 0, 0];
    this.q = qFromEuler(0, 0, yaw);
    this.w = [0, 0, 0]; // gövde açısal hızı (rad/s)
    this.omega = new Array(n).fill(0); // motor hızları (rad/s)
    this.u = new Array(n).fill(0); // ESC komutu 0..1
    this.I = new Array(n).fill(0);
    this.T = new Array(n).fill(0);
    this.soc = 1;
    this.mah = 0;
    this.Ibat = 0;
    this.vbat = this._ocv();
    this.t = 0;
    this.onGround = pos[1] <= 0.001;
    this.crashed = false;
    this.crashReason = null;
    this.extraMass = 0; // yük bırakma vb.
    this.platform = null; // hareketli iniş platformu: (t) => {x, z, top, vx, vz, heading, hx, hz}
    this.onPlatform = false;
    this.sling = null; // askılı yük: attachSling() ile
    this.turb = [0, 0, 0];
    this.R = rng(this.opts.seed);
    this.events = [];
    this.obstacles = this.obstacles || [];
    this.maxG = 0;
    // arıza senaryoları: motor kesik (ESC/motor arızası), pervane verimi (kırık uç → < 1)
    this.motorOff = new Array(n).fill(false);
    this.propEff = new Array(n).fill(1);
  }

  /** Şu anki rüzgâr (ortalama + türbülans), dünya ekseninde m/s. */
  windNow() {
    return this._wind || V.add(this.opts.wind, this.turb || [0, 0, 0]);
  }

  /** Arıza: i. motor kesilir (on=true) ya da onarılır. */
  failMotor(i, on = true) {
    if (i >= 0 && i < this.motorOff.length) this.motorOff[i] = on;
  }

  /** Arıza: i. pervanenin itki verimi (0,3..1; kırık uç ≈ 0,6). */
  damageProp(i, eff = 0.6) {
    if (i >= 0 && i < this.propEff.length) this.propEff[i] = Math.max(0.3, Math.min(1, eff));
  }

  /**
   * Askılı yük: L metre ipin ucunda m kg'lık paket. İp yalnızca gerilince çeker (yay + sönüm);
   * paket yerçekimi, hava sürüklemesi ve zeminle etkileşir. Başlangıçta paket drone'un yanında yerde.
   */
  attachSling(L = 3, m = 0.3) {
    this.sling = { L, m, p: [this.pos[0] + 0.5, 0.1, this.pos[2]], v: [0, 0, 0], k: 4000, c: 10, cda: 0.05, tension: 0, onGround: true, impact: 0, maxSwing: 0, attached: true };
    return this.sling;
  }

  /** İpi bırak: paket serbest kalır (yere düşer). */
  releaseSling() {
    if (this.sling) this.sling.attached = false;
  }

  /** İpin düşeyle açısı (rad) ve doğu/güney bileşenleri; ip gevşekse 0. */
  slingAngle() {
    const S = this.sling;
    if (!S || !S.attached || S.tension <= 0) return { a: 0, ax: 0, az: 0 };
    const d = V.sub(S.p, this.pos);
    const dn = -d[1] || 1e-6;
    return { a: Math.atan2(Math.hypot(d[0], d[2]), dn), ax: Math.atan2(d[0], dn), az: Math.atan2(d[2], dn) };
  }

  /** Bütün arızaları temizle. */
  repair() {
    this.motorOff.fill(false);
    this.propEff.fill(1);
  }

  _ocv() {
    const b = this.m.P.battery;
    return cellOCV(this.soc, b.chem) * b.cells;
  }

  get mass() {
    return this.m.mass + this.extraMass;
  }

  /** Motor komutlarını ayarla (0..1). */
  setMotors(u) {
    for (let i = 0; i < this.u.length; i++) this.u[i] = Math.max(0, Math.min(1, u[i] || 0));
  }

  /** dt s ilerlet (iç adım 0,5 ms). */
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.0005 - 1e-9));
    const h = dt / n;
    for (let i = 0; i < n; i++) this._sub(h);
  }

  _sub(h) {
    const M = this.m;
    const P = M.P;
    const b = P.battery;
    const kvr = (P.motor.kv * TAU) / 60;
    const kt = 1 / kvr;
    const D = M.D;
    const duct = P.frame.duct || 1;
    const Rp = b.rcell * b.cells + 0.004;
    const Voc = this._ocv();
    // pil gerilimi: Itot = A + B·Vb doğrusal → Vb = (Voc − Rp·A)/(1 + Rp·B) (örtük, kararlı)
    let A = 0.35;
    let B = 0;
    for (let i = 0; i < this.omega.length; i++) {
      const u = this.motorOff[i] ? 0 : this.u[i];
      A -= (u * this.omega[i]) / kvr / P.motor.rm;
      B += (u * u * 0.985) / P.motor.rm;
    }
    const Vb = Math.min(Voc, Math.max(0.5 * Voc, (Voc - Rp * A) / (1 + Rp * B)));
    this.vbat = Vb;
    let Itot = 0.35;
    let thrust = 0;
    let yawT = 0;
    const tq = [0, 0, 0];
    // yer etkisi (Cheeseman–Bennett): h < 2R'de itki artar
    const Rr = D / 2;
    const hh = Math.max(Rr * 0.5, this.pos[1] + 0.03);
    const ge = hh < 4 * Rr ? Math.min(1.35, 1 / (1 - (Rr / (4 * hh)) ** 2)) : 1;
    for (let i = 0; i < this.omega.length; i++) {
      const off = this.motorOff[i];
      const ui = off ? 0 : this.u[i];
      const Veff = ui * Vb * 0.985;
      const w = this.omega[i];
      let I = off ? 0 : (Veff - w / kvr) / P.motor.rm;
      if (I < 0) I = Math.max(I, -2); // sınırlı geri besleme (aktif fren)
      const nrev = w / TAU;
      const pe = this.propEff[i];
      const Q = M.cq * RHO * nrev * nrev * D ** 5 * (0.5 + 0.5 * pe);
      const tauM = kt * (I - Math.sign(w || I) * P.motor.i0);
      this.omega[i] = Math.max(0, w + ((tauM - Q) / M.Jr) * h);
      const T = M.ct * duct * RHO * nrev * nrev * D ** 4 * ge * pe;
      this.T[i] = T;
      this.I[i] = I;
      Itot += Math.max(0, I) * ui;
      thrust += T;
      const L = this.layout[i];
      // r × (0, T, 0) = (−rz·T, 0, rx·T)
      tq[0] += -L.pos[2] * T;
      tq[2] += L.pos[0] * T;
      // pervane reaksiyon torku: dönüş yönünün tersine
      yawT += -L.dir * (Q + M.Jr * 0); // (ivme torku ihmal)
    }
    tq[1] += yawT;
    this.Ibat = Itot;
    // pil
    const dmah = (Itot * h * 1000) / 3600;
    this.mah += dmah;
    this.soc = Math.max(0, this.soc - dmah / b.mah);
    // rüzgâr + türbülans (Ornstein–Uhlenbeck)
    const gs = this.opts.gust * 2.5;
    for (let k = 0; k < 3; k++) this.turb[k] += (-this.turb[k] / 1.5) * h + gs * Math.sqrt(2 * h / 1.5) * this.R.n() * (k === 1 ? 0.4 : 1);
    const wind = V.add(this.opts.wind, this.turb);
    this._wind = wind;
    const vAir = V.sub(this.vel, wind);
    const sp = V.len(vAir);
    // kuvvetler (dünya): itki + yerçekimi + sürükleme (karesel gövde + doğrusal rotor sürüklemesi)
    const mass = this.mass;
    const up = qRot(this.q, [0, 1, 0]);
    let F = V.mul(up, thrust);
    F = V.add(F, [0, -mass * G, 0]);
    F = V.add(F, V.mul(vAir, -0.5 * RHO * M.cda * sp));
    const rotorDrag = 0.012 * thrust; // N/(m/s): pervane düzlemine paralel hava rotor sürüklemesi
    const vPar = V.sub(vAir, V.mul(up, V.dot(vAir, up)));
    F = V.add(F, V.mul(vPar, -rotorDrag));
    // açısal: I ω̇ = τ − ω × Iω − sönüm
    const Iv = [M.Ixx, M.Izz, M.Iyy]; // gövde x, y(dikey), z
    const w = this.w;
    const Iw = [Iv[0] * w[0], Iv[1] * w[1], Iv[2] * w[2]];
    const gyro = V.cross(w, Iw);
    const damp = [0.4 * Iv[0] * w[0], 0.8 * Iv[1] * w[1], 0.4 * Iv[2] * w[2]]; // hava sönümü (zaman sabiti ~1–2 s)
    for (let k = 0; k < 3; k++) w[k] += ((tq[k] - gyro[k] - damp[k]) / Iv[k]) * h;
    // kuaterniyon: q̇ = ½ q ⊗ (0, ω)
    const dq = qMul(this.q, [0, w[0], w[1], w[2]]);
    this.q = qNorm([this.q[0] + 0.5 * dq[0] * h, this.q[1] + 0.5 * dq[1] * h, this.q[2] + 0.5 * dq[2] * h, this.q[3] + 0.5 * dq[3] * h]);
    if (this.sling) F = V.add(F, this._slingStep(h, wind));
    // öteleme
    const acc = V.mul(F, 1 / mass);
    this.acc = acc;
    this.vel = V.add(this.vel, V.mul(acc, h));
    this.pos = V.add(this.pos, V.mul(this.vel, h));
    this.thrust = thrust;
    this.t += h;
    this._ground(h);
    this._obstacles();
  }

  /** Askılı yükü h kadar ilerlet; drone'a etkiyen ip kuvvetini döndür. */
  _slingStep(h, wind) {
    const S = this.sling;
    let Fd = [0, 0, 0];
    let Fl = [0, -S.m * G, 0];
    S.tension = 0;
    if (S.attached) {
      const d = V.sub(S.p, this.pos);
      const len = V.len(d);
      if (len > S.L) {
        const u = V.mul(d, 1 / len);
        const vr = V.dot(V.sub(S.v, this.vel), u);
        const T = Math.max(0, S.k * (len - S.L) + S.c * vr);
        S.tension = T;
        Fd = V.mul(u, T);
        Fl = V.add(Fl, V.mul(u, -T));
      }
    }
    const va = V.sub(S.v, wind);
    Fl = V.add(Fl, V.mul(va, -0.5 * RHO * S.cda * V.len(va)));
    S.v = V.add(S.v, V.mul(Fl, h / S.m));
    S.p = V.add(S.p, V.mul(S.v, h));
    if (S.p[1] <= 0.1) {
      if (!S.onGround && S.v[1] < 0) {
        S.impact = Math.max(S.impact, -S.v[1]);
        this.events.push({ type: 'load', speed: -S.v[1], t: this.t });
      }
      S.onGround = true;
      S.p[1] = 0.1;
      if (S.v[1] < 0) S.v[1] = 0;
      const k = Math.exp(-12 * h);
      S.v[0] *= k;
      S.v[2] *= k;
    } else S.onGround = false;
    if (S.attached && S.tension > 0 && !S.onGround) S.maxSwing = Math.max(S.maxSwing, this.slingAngle().a);
    return Fd;
  }

  /** Zemin teması: iniş takımı yayı, sürtünme, sert inişte kırılma. */
  /** Drone hareketli platformun üstünde mi? {p, gh} (gh: zemin yüksekliği) */
  _platformAt() {
    if (!this.platform) return null;
    const p = this.platform(this.t);
    const dx = this.pos[0] - p.x;
    const dz = this.pos[2] - p.z;
    // araç çerçevesi: yerel x burun yönü (dünyada (cos h, -sin h))
    const lx = dx * Math.cos(p.heading) - dz * Math.sin(p.heading);
    const lz = dx * Math.sin(p.heading) + dz * Math.cos(p.heading);
    return { p, inside: Math.abs(lx) < p.hx && Math.abs(lz) < p.hz };
  }

  _ground(h) {
    const pf = this._platformAt();
    let gh = 0;
    this.onPlatform = false;
    if (pf?.inside) {
      // yanından girerse çarpma; üstten gelirse güverte zemin olur
      if (this.pos[1] >= pf.p.top - 0.2) gh = pf.p.top;
      else if (!this.crashed) this._crash('Araca çarptı');
    }
    if (this.pos[1] > gh) {
      this.onGround = false;
      return;
    }
    if (gh > 0) this.onPlatform = true;
    const vy = this.vel[1];
    const up = qRot(this.q, [0, 1, 0]);
    if (!this.onGround && !this.crashed) {
      const impact = -vy;
      if (impact > 0.3) this.events.push({ type: 'touch', speed: impact, t: this.t });
      if (impact > 3.5 || (impact > 0.6 && up[1] < 0.5)) this._crash(impact > 3.5 ? `Sert çarpma (${impact.toFixed(1)} m/s)` : 'Yan yattı');
    }
    this.onGround = true;
    this.pos[1] = gh;
    if (this.vel[1] < 0) this.vel[1] = 0;
    // yatay sürtünme (platformdaysa onun hızına doğru)
    const k = Math.exp(-8 * h);
    const pvx = this.onPlatform ? pf.p.vx : 0;
    const pvz = this.onPlatform ? pf.p.vz : 0;
    this.vel[0] = pvx + (this.vel[0] - pvx) * k;
    this.vel[2] = pvz + (this.vel[2] - pvz) * k;
    // ayaklar gövdeyi düzeltir (itki ağırlıktan azsa)
    if (this.thrust < this.mass * G * 0.9) {
      const e = qEuler(this.q);
      const kk = Math.exp(-10 * h);
      this.q = qFromEuler(e.roll * kk, e.pitch * kk, e.yaw);
      this.w = this.w.map((x, i) => (i === 1 ? x * Math.exp(-20 * h) : x * kk));
    }
  }

  _obstacles() {
    for (const o of this.obstacles) {
      if (o.type === 'box') {
        const [x, y, z] = this.pos;
        if (Math.abs(x - o.x) < o.w / 2 + 0.05 && Math.abs(z - o.z) < o.d / 2 + 0.05 && y < o.h && y >= 0) this._crash(o.name || 'Engele çarptı');
      } else if (o.type === 'tree') {
        const d = Math.hypot(this.pos[0] - o.x, this.pos[2] - o.z);
        if (this.pos[1] < o.h && d < (this.pos[1] < o.trunk ? 0.18 : o.r * (1 - (this.pos[1] - o.trunk) / (o.h - o.trunk + 0.01))) + 0.08) this._crash('Ağaca çarptı');
      } else if (o.type === 'ring') {
        // halka: düzlemi (normal n, merkez c) geçişi; tüp çarpması
        const rel = V.sub(this.pos, o.c);
        const dn = V.dot(rel, o.n);
        const inPlane = V.sub(rel, V.mul(o.n, dn));
        const rr = V.len(inPlane);
        const tube = Math.hypot(rr - o.r, dn);
        if (tube < o.tube + this.m.arm * 0.6) this._crash('Halkaya çarptı');
        const side = Math.sign(dn) || 1;
        if (o._side != null && side !== o._side && rr < o.r) this.events.push({ type: 'ring', id: o.id, t: this.t });
        o._side = side;
      } else if (o.type === 'wall') {
        if (this.pos[1] < o.h && segDist(this.pos[0], this.pos[2], o.x1, o.z1, o.x2, o.z2) < 0.12 + this.m.arm * 0.7) this._crash(o.name);
      } else if (o.type === 'capsule') {
        const ab = V.sub(o.b, o.a);
        const k = Math.max(0, Math.min(1, V.dot(V.sub(this.pos, o.a), ab) / V.dot(ab, ab)));
        if (V.len(V.sub(this.pos, V.add(o.a, V.mul(ab, k)))) < o.r + this.m.arm * 0.7) this._crash(o.name || 'Engele çarptı');
      }
    }
  }

  /**
   * Öne bakan ToF mesafe sensörü: burun yönünde yatay ışın, engellerin bu yükseklikteki
   * kesitine (ağaç: gövde ya da taç dairesi, kutu: dikdörtgen) uzaklık. Menzil maxD (m).
   * Sensörün görüş konisi, engeller `beam` (m) kadar şişirilerek yaklaşıklanır.
   */
  rayFront(maxD = 4, yawOff = 0, beam = 0.3) {
    const yaw = qEuler(this.q).yaw + yawOff;
    const dx = Math.cos(yaw);
    const dz = -Math.sin(yaw);
    const [px, y, pz] = this.pos;
    let best = maxD;
    for (const o of this.obstacles) {
      if (o.type === 'tree') {
        if (y >= o.h) continue;
        const r = (y < o.trunk ? 0.18 : o.r * (1 - (y - o.trunk) / (o.h - o.trunk + 0.01))) + beam;
        const ox = o.x - px;
        const oz = o.z - pz;
        const tc = ox * dx + oz * dz;
        const d2 = ox * ox + oz * oz - tc * tc;
        if (d2 > r * r) continue;
        const th = Math.sqrt(r * r - d2);
        const t = tc - th >= 0 ? tc - th : tc + th >= 0 ? 0 : -1;
        if (t >= 0 && t < best) best = t;
      } else if (o.type === 'box') {
        if (y >= o.h || y < 0) continue;
        let t0 = 0;
        let t1 = best;
        for (const [p, d, c, half] of [[px, dx, o.x, o.w / 2 + beam], [pz, dz, o.z, o.d / 2 + beam]]) {
          if (Math.abs(d) < 1e-9) {
            if (Math.abs(p - c) > half) t0 = Infinity;
            continue;
          }
          let a = (c - half - p) / d;
          let b = (c + half - p) / d;
          if (a > b) [a, b] = [b, a];
          t0 = Math.max(t0, a);
          t1 = Math.min(t1, b);
        }
        if (t0 <= t1 && t0 < best) best = t0;
      } else if (o.type === 'wall') {
        // düşey duvar: ışın–doğru parçası kesişimi
        if (y >= o.h) continue;
        const ex = o.x2 - o.x1;
        const ez = o.z2 - o.z1;
        const den = dx * ez - dz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = ((o.x1 - px) * ez - (o.z1 - pz) * ex) / den;
        const u = ((o.x1 - px) * dz - (o.z1 - pz) * dx) / den;
        if (t >= 0 && u >= 0 && u <= 1 && t < best) best = t;
      }
    }
    return best >= maxD ? maxD : Math.max(0, best + this.R.n() * 0.01 * this.opts.noise);
  }

  _crash(reason) {
    if (this.crashed) return;
    this.crashed = true;
    this.crashReason = reason;
    this.u.fill(0);
    this.events.push({ type: 'crash', reason, t: this.t });
  }

  /** Sensör okumaları (gürültülü). */
  sensors(dt = 0.002) {
    const nz = this.opts.noise;
    const R = this.R;
    const P = this.m.P;
    const meanRpm = this.omega.reduce((s, x) => s + x, 0) / this.omega.length;
    const uAvg = this.u.reduce((s, x) => s + x, 0) / this.u.length;
    const vib = meanRpm > 1 ? nz * 0.004 * (0.3 + uAvg) * (P.fc.noise / 0.18) : 0; // gövde titreşimi (gazla artar)
    this._gb ||= [R.n() * 0.004 * nz, R.n() * 0.004 * nz, R.n() * 0.004 * nz];
    const gyro = this.w.map((x, i) => x + this._gb[i] + R.n() * (P.fc.noise * 0.0175 * nz + vib * 3));
    // ivmeölçer: özgül kuvvet (gövde ekseni) = R⁻¹(a − g)
    const a = this.acc || [0, 0, 0];
    const fw = this.onGround && this.thrust < this.mass * G ? [0, G, 0] : [a[0], a[1] + G, a[2]];
    const acc = qRot(qConj(this.q), fw).map((x) => x + R.n() * (0.05 * nz + vib * 50));
    // barometre (alçak geçiren + gürültü), GPS 5 Hz ±1 m
    this._baro = this._baro == null ? this.pos[1] : this._baro + (this.pos[1] - this._baro) * Math.min(1, dt / 0.05);
    const baro = this._baro + R.n() * 0.08 * nz;
    this._gpsT = (this._gpsT ?? 0) - dt;
    if (this._gpsT <= 0 || !this._gps) {
      this._gpsT = 0.2;
      this._gpsErr = (this._gpsErr || [0, 0]).map((e) => e * 0.98 + R.n() * 0.12 * nz * (this.opts.gpsErr ?? 1)); // RTK: 0,05
      this._gps = { x: this.pos[0] + this._gpsErr[0], z: this.pos[2] + this._gpsErr[1], vx: this.vel[0] + R.n() * 0.05 * nz, vz: this.vel[2] + R.n() * 0.05 * nz, fresh: true };
    } else this._gps.fresh = false;
    // alt lidar: altındaki en yüksek yüzey (zemin, hareketli platform ya da bir binanın çatısı)
    let floor = this._platformAt()?.inside ? this.platform(this.t).top : 0;
    for (const o of this.obstacles || []) {
      if (o.type === 'box' && o.h <= this.pos[1] + 0.05 && o.h > floor && Math.abs(this.pos[0] - o.x) < o.w / 2 && Math.abs(this.pos[2] - o.z) < o.d / 2) floor = o.h;
    }
    const agl = this.pos[1] - floor;
    const lidar = agl < 8 ? agl / Math.max(0.3, qRot(this.q, [0, 1, 0])[1]) + R.n() * 0.01 * nz : 12;
    const mag = qEuler(this.q).yaw + R.n() * 0.01 * nz + 0.02 * nz; // pusula (küçük sapma)
    // ESC telemetrisi (çift yönlü DShot): motor devri, rad/s
    const rpm = this.omega.slice();
    return { gyro, acc, baro, gps: this._gps, lidar, mag, vbat: this.vbat, ibat: this.Ibat, mah: this.mah, rpm };
  }
}
