// Uçuş kartı (saf): durum tahmini, kademeli PID (konum → hız → açı → oran), mikser, modlar, güvenlik, kara kutu.
// 500 Hz döngü. PID değerleri Betaflight ölçeğinde gösterilir (P 45, I 80, D 30, FF 120) ve
// gövdenin ataleti, motor gecikmesi ve itki eğiminden fiziksel kazançlara çevrilir; böylece aynı
// sayılar 65 mm whoop'ta da heksada da makul uçar.
import { physicalModel, operatingPoint, throttleFor, G } from './design.js';
import { motorLayout, qRot, qMul, qNorm, qConj, qEuler, qFromEuler, V } from './dynamics.js';

export const DT = 0.002;
const D2R = Math.PI / 180;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export const MODES = {
  acro: { name: 'Akro (oran)', short: 'AKRO' },
  angle: { name: 'Açı (kendini düzelten)', short: 'AÇI' },
  alt: { name: 'İrtifa tut', short: 'İRT' },
  pos: { name: 'Konum tut (GPS)', short: 'KONUM' },
  auto: { name: 'Otomatik görev', short: 'OTO' },
  land: { name: 'İniş', short: 'İNİŞ' },
  rth: { name: 'Eve dönüş', short: 'EVE' },
};

/** Hazır PID profilleri (Betaflight ölçeği). */
export const PID_PROFILES = {
  yumusak: { name: 'Yumuşak (sinematik)', roll: { p: 35, i: 70, d: 30, ff: 60 }, pitch: { p: 38, i: 75, d: 32, ff: 60 }, yaw: { p: 35, i: 70, d: 0, ff: 40 }, rate: 360, angle: 30 },
  dengeli: { name: 'Dengeli', roll: { p: 45, i: 80, d: 30, ff: 120 }, pitch: { p: 47, i: 84, d: 32, ff: 125 }, yaw: { p: 45, i: 80, d: 0, ff: 120 }, rate: 600, angle: 45 },
  keskin: { name: 'Keskin (yarış)', roll: { p: 58, i: 90, d: 38, ff: 180 }, pitch: { p: 60, i: 95, d: 40, ff: 185 }, yaw: { p: 55, i: 90, d: 0, ff: 160 }, rate: 900, angle: 60 },
};

/** Kazanç ölçekleri (motor zaman sabitine göre). */
export const TUNE = { kp: 2, ki: 1.5, kd: 0.7, ka: 4, kaMax: 9 };


/** Birinci derece alçak geçiren süzgeç. */
class PT1 {
  constructor(hz) {
    this.k = 1 - Math.exp(-2 * Math.PI * hz * DT);
    this.y = 0;
  }
  f(x) {
    this.y += (x - this.y) * this.k;
    return this.y;
  }
}

/** Kara kutu: 100 Hz, son 30 s (halka arabellek). */
export class Blackbox {
  constructor(seconds = 30, hz = 100) {
    this.cap = seconds * hz;
    this.every = Math.round(1 / hz / DT);
    this.rows = [];
    this.n = 0;
  }
  push(row) {
    if (this.n++ % this.every) return;
    this.rows.push(row);
    if (this.rows.length > this.cap) this.rows.splice(0, this.rows.length - this.cap);
  }
  clear() {
    this.rows = [];
    this.n = 0;
  }
  csv() {
    if (!this.rows.length) return '';
    const keys = Object.keys(this.rows[0]);
    const flat = (v) => (Array.isArray(v) ? v.map((x) => +x.toFixed(4)).join(';') : typeof v === 'number' ? +v.toFixed(4) : v);
    return [keys.join(','), ...this.rows.map((r) => keys.map((k) => flat(r[k])).join(','))].join('\n');
  }
}

/**
 * Uçuş kartı. sel: tasarım seçimi. opts: { profile, pid (kısmi), gps (varsayılan: ekipmanda gps varsa) }
 */
export class FlightController {
  constructor(sel, opts = {}) {
    this.sel = sel;
    this.m = physicalModel(sel);
    this.layout = motorLayout(this.m.n, this.m.arm);
    this.hasGps = opts.gps ?? (sel.extras || []).includes('gps');
    this.hasLidar = (sel.extras || []).includes('lidar');
    this._tune();
    this.setProfile(opts.profile || 'dengeli');
    if (opts.pid) this.setPid(opts.pid);
    this.bb = new Blackbox();
    this.reset();
  }

  /** Fiziksel ölçekler: itki eğimi, motor zaman sabiti, eksen otoriteleri. */
  _tune() {
    const M = this.m;
    const P = M.P;
    const n = M.n;
    const sel = this.sel;
    const W = M.mass * G;
    const uh = throttleFor(sel, W, 0.9);
    const a = operatingPoint(sel, Math.max(0.05, uh - 0.03), 0.9);
    const b = operatingPoint(sel, Math.min(1, uh + 0.03), 0.9);
    const h = operatingPoint(sel, uh, 0.9);
    this.uh = uh;
    this.Vh = h.V;
    this.Th = h.motor.T; // motor başına
    this.kT = Math.max(1e-4, (b.motor.T - a.motor.T) / (b.throttle - a.throttle)); // N / birim gaz
    this.kQ = Math.max(1e-6, (b.motor.Q - a.motor.Q) / (b.throttle - a.throttle));
    // motor zaman sabiti: τ = Jr / (Kt²/Rm + 2Q/ω)
    const kvr = (P.motor.kv * 2 * Math.PI) / 60;
    const kt = 1 / kvr;
    const w = Math.max(50, h.motor.w);
    this.tauM = M.Jr / (kt * kt / P.motor.rm + (2 * h.motor.Q) / w);
    this.sx = this.layout.reduce((s, L) => s + L.pos[2] * L.pos[2], 0); // roll kolu (gövde z)
    this.sz = this.layout.reduce((s, L) => s + L.pos[0] * L.pos[0], 0); // pitch kolu (gövde x)
    this.armX = this.layout.reduce((s, L) => s + Math.abs(L.pos[0]), 0);
    this.armZ = this.layout.reduce((s, L) => s + Math.abs(L.pos[2]), 0);
    // temel kazançlar (Betaflight "45/80/30/120" bunlara karşılık gelir)
    const tm = clamp(this.tauM, 0.008, 0.25);
    this.base = { p: TUNE.kp / tm, i: TUNE.ki / tm, d: TUNE.kd, ff: 0.6 };
    this.aNav = 1.5; // yaklaşma frenleme ivmesi (m/s²)
    this.kVel = clamp(this.base.p / TUNE.ka / 2.2, 0.6, 1.8); // hız döngüsü, açı bant genişliğinin altında
    this.base.pYaw = 0.5 / Math.max(tm, 0.02);
    this.base.iYaw = 0.35 * this.base.pYaw;
    this.kYaw = clamp(this.base.pYaw / 4, 0.8, 3); // yaw açısı → oran
    this.kvr = kvr;
  }

  setProfile(id) {
    const p = PID_PROFILES[id] || PID_PROFILES.dengeli;
    this.profile = id;
    this.pid = { roll: { ...p.roll }, pitch: { ...p.pitch }, yaw: { ...p.yaw } };
    this.rate = p.rate; // en yüksek dönüş hızı (°/s)
    this.maxAngle = p.angle; // açı modunda en büyük eğim (°)
    this.expo = 0.25;
  }

  setPid(pid) {
    for (const ax of ['roll', 'pitch', 'yaw']) if (pid[ax]) Object.assign(this.pid[ax], pid[ax]);
    if (pid.rate) this.rate = pid.rate;
    if (pid.angle) this.maxAngle = pid.angle;
  }

  reset(home = [0, 0, 0], yaw = 0) {
    this.armed = false;
    this.mode = 'angle';
    this.est = { q: qFromEuler(0, 0, yaw), w: [0, 0, 0], z: home[1], vz: 0, x: home[0], vx: 0, zz: home[2], vzz: 0, roll: 0, pitch: 0, yaw };
    this.home = { x: home[0], z: home[2], alt: home[1], yaw };
    this.rc = { thr: 0, yaw: 0, pitch: 0, roll: 0, t: 0 };
    this.rcTimeout = 0.5;
    this.t = 0;
    this.out = new Array(this.m.n).fill(0);
    this.lost = new Array(this.m.n).fill(false); // ESC telemetrisiyle algılanan ölü motorlar
    this._lostT = new Array(this.m.n).fill(0);
    this.I = { roll: 0, pitch: 0, yaw: 0 };
    this.Dlp = { roll: new PT1(90), pitch: new PT1(90), yaw: new PT1(60) };
    this.gyroLp = [new PT1(150), new PT1(100), new PT1(150)];
    this.accLp = [new PT1(15), new PT1(15), new PT1(15)];
    this.spLp = [new PT1(10), new PT1(10), new PT1(10)];
    this.gyroBias = [0, 0, 0];
    this.gyroCalN = 0;
    this.gpsAcc = [0, 0];
    this._gv = null;
    this.prevW = [0, 0, 0];
    this.prevSp = [0, 0, 0];
    this.altI = 0;
    this.velI = [0, 0];
    this.target = null; // { x, z, alt, yaw, speed }
    this.altSp = home[1];
    this.yawSp = yaw;
    this.climb = 0;
    this.sat = false;
    this.landT = 0;
    this.flipT = 0;
    this.warnings = new Set();
    this.events = [];
    this.failsafe = null;
    this.batWarn = 0;
    this.lastTerms = null;
    this.navDone = true;
    this.cells = this.m.P.battery.cells;
    this.chem = this.m.P.battery.chem;
    this.vcellF = null;
    this.takeoffAlt = null;
    this.rcActive = false;
    this.landPt = null;
    this.vCmd = null;
  }

  // ------------------------------------------------------------- komutlar
  /** Kumanda girişi: thr 0..1, yaw/pitch/roll −1..1 (pitch +1 = ileri). */
  setRC(rc) {
    Object.assign(this.rc, rc);
    this.rc.t = this.t;
    this.rcActive = true;
  }

  arm(force = false) {
    const e = this.est;
    const tilt = Math.acos(clamp(qRot(e.q, [0, 1, 0])[1], -1, 1)) / D2R;
    let reason = null;
    if (this.failsafe === 'crash') reason = 'Kaza sonrası: sıfırla';
    else if (!force && this.rc.thr > 0.05 && (this.mode === 'acro' || this.mode === 'angle')) reason = 'Gaz sıfırda değil';
    else if (tilt > 25) reason = `Eğim ${tilt.toFixed(0)}° > 25°`;
    else if (this.vcell() < (this.chem === 'liion' ? 3.1 : 3.45)) reason = 'Pil çok düşük';
    else if ((this.mode === 'pos' || this.mode === 'auto' || this.mode === 'rth') && !this.hasGps) reason = 'GPS yok';
    if (reason) {
      this.events.push({ type: 'arm-fail', reason, t: this.t });
      return { ok: false, reason };
    }
    this.armed = true;
    this.I = { roll: 0, pitch: 0, yaw: 0 };
    this.altI = 0;
    this.velI = [0, 0];
    this.home = { x: e.x, z: e.zz, alt: e.z, yaw: e.yaw };
    this.altSp = e.z;
    this.yawSp = e.yaw;
    this.failsafe = null;
    this.events.push({ type: 'arm', t: this.t });
    return { ok: true };
  }

  disarm(reason = 'Elle') {
    if (!this.armed) return;
    this.armed = false;
    this.out.fill(0);
    this.events.push({ type: 'disarm', reason, t: this.t });
  }

  setMode(mode) {
    if (!MODES[mode]) return false;
    if ((mode === 'pos' || mode === 'auto' || mode === 'rth') && !this.hasGps) {
      this.events.push({ type: 'mode-fail', reason: 'GPS yok', t: this.t });
      return false;
    }
    const e = this.est;
    if (mode !== this.mode) {
      if (mode === 'alt' || mode === 'pos' || mode === 'auto') {
        this.altSp = e.z;
        this.altI = 0;
      }
      if (mode === 'pos' || mode === 'auto') this.target = { x: e.x, z: e.zz, alt: e.z, yaw: e.yaw, speed: 3 };
      if (mode === 'rth') this._rthStage = 0;
      if (mode === 'land') this.landPt = { x: e.x, z: e.zz };
      this.yawSp = e.yaw;
      this.velI = [0, 0];
      this.vCmd = null;
      this.mode = mode;
      this.events.push({ type: 'mode', mode, t: this.t });
    }
    return true;
  }

  /** Otomatik kalkış: silahla, h metreye çık. */
  takeoff(h = 2) {
    if (!this.armed) {
      const m0 = this.mode;
      this.mode = this.hasGps ? 'auto' : 'alt';
      const r = this.arm(true);
      if (!r.ok) {
        this.mode = m0;
        return r;
      }
    } else this.mode = this.hasGps ? 'auto' : 'alt';
    const e = this.est;
    this.rcActive = false; // görev kodu sürüyor: kumanda kaybı denetimi yok
    this.target = { x: e.x, z: e.zz, alt: e.z + h, yaw: e.yaw, speed: 3 };
    this.altSp = e.z;
    this.takeoffAlt = e.z + h;
    this.navDone = false;
    this.events.push({ type: 'takeoff', h, t: this.t });
    return { ok: true };
  }

  /** Hedefe git (dünya x, z; irtifa alt; hız m/s). */
  goto(x, z, alt, speed = 3, yaw = null) {
    if (this.mode !== 'auto') this.setMode('auto');
    const e = this.est;
    this.target = { x, z, alt: alt ?? this.target?.alt ?? e.z, yaw: yaw ?? Math.atan2(-(z - e.zz), x - e.x), speed, keepYaw: yaw != null };
    if (Math.hypot(x - e.x, z - e.zz) < 0.5 && yaw == null) this.target.yaw = this.yawSp;
    this.navDone = false;
  }

  land(at = null) {
    const e = this.est;
    this.stallT = 0;
    this.landPt = at || { x: e.x, z: e.zz };
    this.mode = 'land';
    this.events.push({ type: 'mode', mode: 'land', t: this.t });
  }

  rth() {
    if (!this.hasGps) return this.land();
    this.mode = 'rth';
    this._rthStage = 0;
    this.events.push({ type: 'mode', mode: 'rth', t: this.t });
  }

  vcell() {
    return this.vcellF ?? 4.2;
  }

  // ------------------------------------------------------------- tahmin
  _estimate(s) {
    const e = this.est;
    // jiroskop süzgeci
    // jiroskop kalibrasyonu: silahlanmamış ve yerdeyken sıfır kaymasını öğren (Betaflight açılış kalibrasyonu gibi)
    if (!this.armed && V.len(s.gyro) < 0.15) {
      const k = this.gyroCalN < 500 ? 1 / ++this.gyroCalN : 0.002;
      this.gyroBias = this.gyroBias.map((b, i) => b + (s.gyro[i] - b) * k);
    }
    const w = s.gyro.map((x, i) => this.gyroLp[i].f(x - this.gyroBias[i]));
    e.w = w;
    // açı: kuaterniyon integrali + ivmeölçerle düzeltme (yalnız |a| ≈ g iken)
    let corr = [0, 0, 0];
    // ivmeölçer ancak dünya ivmesi biliniyorsa doğru "yukarı"yı gösterir: GPS hız türevi ile düzelt
    if (this.hasGps && s.gps && s.gps.fresh) {
      if (this._gv) {
        const ax = (s.gps.vx - this._gv[0]) / 0.2;
        const az = (s.gps.vz - this._gv[1]) / 0.2;
        this.gpsAcc = [this.gpsAcc[0] * 0.5 + ax * 0.5, this.gpsAcc[1] * 0.5 + az * 0.5];
      }
      this._gv = [s.gps.vx, s.gps.vz];
    }
    const accF = s.acc.map((x, i) => this.accLp[i].f(x));
    const an = V.len(accF);
    const ref = [this.gpsAcc[0], G, this.gpsAcc[1]];
    const rn = V.len(ref);
    if (Math.abs(an - rn) < 0.06 * G) {
      const meas = V.mul(accF, 1 / an); // gövde ekseninde ölçülen özgül kuvvet yönü
      const pred = V.mul(qRot(qConj(e.q), ref), 1 / rn); // tahminden beklenen
      corr = V.mul(V.cross(meas, pred), this.hasGps ? 0.3 : 0.2);
    }
    // pusula ile yaw
    const ey = qEuler(e.q);
    const yawErr = s.mag != null ? wrap(s.mag - ey.yaw) : 0;
    const upB = qRot(qConj(e.q), [0, 1, 0]);
    corr = V.add(corr, V.mul(upB, yawErr * 0.6));
    const wc = V.add(w, corr);
    const dq = qMul(e.q, [0, wc[0], wc[1], wc[2]]);
    e.q = qNorm(e.q.map((x, i) => x + 0.5 * dq[i] * DT));
    const eu = qEuler(e.q);
    e.roll = eu.roll;
    e.pitch = eu.pitch;
    e.yaw = eu.yaw;
    // dünya ivmesi
    const aw = qRot(e.q, s.acc);
    aw[1] -= G;
    // irtifa: baro (yakında lidar) + ivme. Lidar altındaki yüzeye (çatı da olabilir) uzaklığı ölçer:
    // barometreyle 1 m’den fazla çelişiyorsa (bina üstü) irtifa için kullanılmaz.
    let zm = s.baro;
    if (this.hasLidar && s.lidar < 6) {
      const zl = s.lidar * Math.max(0.3, qRot(e.q, [0, 1, 0])[1]);
      if (Math.abs(zl - s.baro) < 1) zm = zl;
    }
    const k1 = 2 * 0.9 * 3 * DT;
    const k2 = 9 * DT;
    e.vz += aw[1] * DT;
    e.z += e.vz * DT;
    const ez = zm - e.z;
    e.z += k1 * ez;
    e.vz += k2 * ez;
    // yatay: GPS + ivme
    e.vx += aw[0] * DT;
    e.vzz += aw[2] * DT;
    e.x += e.vx * DT;
    e.zz += e.vzz * DT;
    if (this.hasGps && s.gps && s.gps.fresh) {
      const kp = 0.25;
      const kv = 0.35;
      e.x += (s.gps.x - e.x) * kp;
      e.zz += (s.gps.z - e.zz) * kp;
      e.vx += (s.gps.vx - e.vx) * kv;
      e.vzz += (s.gps.vz - e.vzz) * kv;
    } else if (!this.hasGps) {
      // GPS yok: yatay hız sönümlenir (sürüklenme tahmini yok)
      e.vx *= 0.999;
      e.vzz *= 0.999;
    }
    // pil
    // sarkma telafili hücre gerilimi (≈ açık devre): V + I·R_paket
    const b = this.m.P.battery;
    const vc = (s.vbat + (s.ibat || 0) * (b.rcell * b.cells + 0.004)) / this.cells;
    this.vcellF = this.vcellF == null ? vc : this.vcellF + (vc - this.vcellF) * 0.002;
  }

  // ------------------------------------------------------------- denetim
  _stick(x) {
    const a = clamp(x, -1, 1);
    return a * (1 - this.expo) + a * a * a * this.expo;
  }

  /** Oran PID'i: hedef oran (rad/s, gövde) → açısal ivme isteği (rad/s²) → tork. */
  _rate(sp, dtSp) {
    const e = this.est;
    const axes = [
      ['roll', 0, this.m.Ixx],
      ['yaw', 1, this.m.Izz],
      ['pitch', 2, this.m.Iyy],
    ];
    const tq = [0, 0, 0];
    const terms = {};
    for (const [ax, k, I] of axes) {
      const g = this.pid[ax];
      const isYaw = ax === 'yaw';
      const Kp = ((isYaw ? this.base.pYaw : this.base.p) * g.p) / 45;
      const Ki = ((isYaw ? this.base.iYaw : this.base.i) * g.i) / 80;
      const Kd = (this.base.d * g.d) / 30;
      const Kf = (this.base.ff * g.ff) / 120;
      const err = sp[k] - e.w[k];
      // D ölçümden (setpoint sıçramasında tekme yok), süzgeçli
      const dRaw = -(e.w[k] - this.prevW[k]) / DT;
      const dTerm = Kd * this.Dlp[ax].f(dRaw);
      const ff = (Kf * dtSp[k]) * 0.02;
      // I-term relax: hedef hızla değişirken I birikmez (aşımı önler)
      const spHp = Math.abs(sp[k] - this.spLp[k].f(sp[k]));
      const relax = 1 - clamp(spHp / (30 * D2R), 0, 1);
      let iNew = this.I[ax] + Ki * err * DT * relax;
      // anti-windup: doymada ve yerdeyken I donar, sınır
      // sınır: eksenin kontrol otoritesinin ~%15'i (ağırlık merkezi kaymasını tutabilsin), en az 12 rad/s²
      const iLim = isYaw ? 12 : Math.max(12, (0.15 * this.kT * 0.5 * (k === 0 ? this.armZ : this.armX)) / I);
      if (this.sat && Math.sign(err) === Math.sign(this.I[ax])) iNew = this.I[ax];
      if (this._grounded) iNew *= 0.98;
      this.I[ax] = clamp(iNew, -iLim, iLim);
      const alpha = Kp * err + this.I[ax] + dTerm + ff * (1 / Math.max(this.tauM, 0.01));
      tq[k] = alpha * I;
      terms[ax] = { p: Kp * err, i: this.I[ax], d: dTerm, ff, sp: sp[k], gyro: e.w[k] };
    }
    this.prevW = e.w.slice();
    this.lastTerms = terms;
    return tq;
  }

  /**
   * Motor kaybı algılama (ESC devir telemetrisi): komut verildiği hâlde devir beklenenin
   * çok altındaysa 0,15 s sonra motor "ölü" sayılır; mikser onu doyma hesabından çıkarır.
   */
  _motorWatch(s) {
    if (!s.rpm || !this.armed) return;
    const v = this.vbatF || this.Vh;
    for (let i = 0; i < this.m.n; i++) {
      const u = this.out[i];
      if (this.lost[i]) continue;
      const bad = u > 0.25 && s.rpm[i] < 0.2 * u * v * this.kvr;
      this._lostT[i] = bad ? this._lostT[i] + DT : 0;
      if (this._lostT[i] > 0.15) {
        this.lost[i] = true;
        const left = this.lost.filter((x) => !x).length;
        this.events.push({ type: 'motorLost', motor: i, t: this.t });
        this.warnings.add(`Motor ${i + 1} arızalı (ESC devri yok)`);
        if (this.m.n <= 4 || left < this.m.n - 1) this.events.push({ type: 'warn', text: 'Motor kaybı: bu gövde dengeyi koruyamaz', t: this.t });
      }
    }
  }

  /** Mikser: toplam gaz (0..1) + tork → motor komutları. Airmode: doymada eksen otoritesi korunur. */
  _mix(thr, tq) {
    const n = this.m.n;
    const u = new Array(n);
    for (let i = 0; i < n; i++) {
      const L = this.layout[i];
      const r = (tq[0] * -L.pos[2]) / (this.kT * this.sx);
      const p = (tq[2] * L.pos[0]) / (this.kT * this.sz);
      const y = clamp((tq[1] * -L.dir) / (this.kQ * n), -0.25, 0.25);
      u[i] = r + p + y;
    }
    // ölü motorlar doyma hesabına girmez (yoksa sürekli "tam gaz" isteği toplam gazı keser)
    const live = u.filter((_, i) => !this.lost[i]);
    const mn = Math.min(...(live.length ? live : u));
    const mx = Math.max(...(live.length ? live : u));
    const span = mx - mn;
    let scale = 1;
    if (span > 1) scale = 1 / span;
    let base = thr;
    const idle = 0.04;
    if (this.airmode !== false) {
      if (base + mx * scale > 1) base = 1 - mx * scale;
      // motor kaybında karşı motor rölantiye iner; toplam gazı yükseltmek drone'u tırmandırır
      if (base + mn * scale < idle && !this.lost.some(Boolean)) base = idle - mn * scale;
    }
    this.sat = span > 1 || base + mx * scale > 1.001 || base + mn * scale < idle - 1e-3;
    for (let i = 0; i < n; i++) u[i] = this.lost[i] ? 0 : clamp(base + u[i] * scale, idle, 1);
    return u;
  }

  /** Toplam itki (N) → gaz (pil gerilimi ve eğimle düzeltilmiş). */
  _thrustToU(T) {
    const per = Math.max(0, T / Math.max(1, this.m.n - this.lost.filter(Boolean).length));
    const v = Math.max(0.5, this.vbatF || this.Vh);
    return clamp(this.uh * Math.sqrt(per / this.Th) * (this.Vh / v), 0.04, 1);
  }

  /** Dikey: irtifa hedefi → dikey hız → ivme → toplam itki. */
  _altCtrl(climbCmd) {
    const e = this.est;
    if (climbCmd != null) {
      this.altSp += climbCmd * DT;
      this.altSp = clamp(this.altSp, Math.min(e.z, 0) - 0.5, 120);
    }
    let vzSp = clamp(1.6 * (this.altSp - e.z), -this.descMax || -2.5, this.climbMax || 3);
    if (climbCmd != null && Math.abs(climbCmd) > 0.05) vzSp = climbCmd;
    const ev = vzSp - e.vz;
    this.altI = clamp(this.altI + ev * 1.2 * DT, -4, 4);
    const az = clamp(3.2 * ev + this.altI, -0.8 * G, 1.5 * G);
    const up = qRot(e.q, [0, 1, 0]);
    const T = (this.m.mass * (G + az)) / Math.max(0.5, up[1]);
    return this._thrustToU(T);
  }

  /** Yatay: hedef konum/hız → istenen ivme → roll/pitch hedefi (rad). */
  _posCtrl(vSp) {
    const e = this.est;
    const ev = [vSp[0] - e.vx, vSp[1] - e.vzz];
    this.velI = this.velI.map((x, i) => clamp(x + ev[i] * 0.6 * DT, -3, 3));
    const kv = this.kVel;
    const a = [clamp(kv * ev[0] + this.velI[0], -8, 8), clamp(kv * ev[1] + this.velI[1], -8, 8)];
    const yaw = e.yaw;
    const f = [Math.cos(yaw), -Math.sin(yaw)];
    const r = [Math.sin(yaw), Math.cos(yaw)];
    const af = a[0] * f[0] + a[1] * f[1];
    const ar = a[0] * r[0] + a[1] * r[1];
    const lim = Math.min(this.mode === 'pos' ? 35 : 25, this.maxAngle) * D2R;
    return { roll: clamp(Math.atan(ar / G), -lim, lim), pitch: clamp(-Math.atan(af / G), -lim, lim) };
  }

  /** Hedefe doğru hız isteği (yaklaşırken yavaşlar). */
  /** Hız komutu (gövde ekseninde m/s, dönüş rad/s): yeni hedef gelene dek sürer. */
  setVel(f, r, u, w) {
    if (this.mode !== 'auto') this.setMode('auto');
    const e = this.est;
    const alt = this.target?.vel ? this.target.alt : this.altSp ?? e.z;
    this.target = { x: e.x, z: e.zz, alt, speed: 3, vel: { f, r, u, w } };
    this.navDone = true;
  }

  stopVel() {
    if (!this.target?.vel || this.mode !== 'auto') return;
    const e = this.est;
    this.target = { x: e.x, z: e.zz, alt: this.target.alt, yaw: this.yawSp, speed: 3, keepYaw: true };
  }

  _navVel(t) {
    const e = this.est;
    if (t.vel) {
      const c = Math.cos(e.yaw);
      const s = Math.sin(e.yaw);
      return this._rampVel([t.vel.f * c + t.vel.r * s, -t.vel.f * s + t.vel.r * c]);
    }
    const dx = t.x - e.x;
    const dz = t.z - e.zz;
    const d = Math.hypot(dx, dz);
    const sp = d < 1e-3 ? 0 : Math.min(t.speed || 3, Math.sqrt(2 * this.aNav * d), this.kVel * 0.9 * d);
    const want = d < 1e-3 ? [0, 0] : [(dx / d) * sp, (dz / d) * sp];
    return this._rampVel(want);
  }

  /** İvme sınırlı rampa: hız isteği aniden sıçramaz (yumuşak kalkış/duruş). */
  _rampVel(want) {
    const e = this.est;
    const v = this.vCmd || [e.vx, e.vzz];
    const ddx = want[0] - v[0];
    const ddz = want[1] - v[1];
    const dl = Math.hypot(ddx, ddz);
    const maxd = this.aNav * 1.6 * DT;
    this.vCmd = dl > maxd ? [v[0] + (ddx / dl) * maxd, v[1] + (ddz / dl) * maxd] : want;
    return this.vCmd;
  }

  /** Açı hedefi (rad) → oran hedefi (gövde, rad/s). */
  _angleToRate(rollSp, pitchSp, yawRate) {
    const e = this.est;
    const Ka = clamp((this.base.p * this.pid.roll.p) / 45 / TUNE.ka, 1.5, TUNE.kaMax);
    const max = this.rate * D2R;
    const wr = clamp(Ka * (rollSp - e.roll), -max, max);
    const wp = clamp(Ka * (pitchSp - e.pitch), -max, max);
    // gövde eksenine dönüştürme (küçük açı): yaw oranı dünya dikeyinde
    const cr = Math.cos(e.roll);
    const sr = Math.sin(e.roll);
    return [wr, yawRate * cr + wp * sr * 0, wp * cr - yawRate * sr];
  }

  /**
   * Bir döngü (2 ms). s: sensörler. Dönüş: motor komutları (0..1).
   */
  update(s) {
    this.t += DT;
    this._estimate(s);
    this.vbatF = this.vbatF == null ? s.vbat : this.vbatF + (s.vbat - this.vbatF) * 0.01;
    const e = this.est;
    this._safety(s);
    this._motorWatch(s);
    const up = qRot(e.q, [0, 1, 0]);
    if (!this.armed) {
      this.out.fill(0);
      this._log(s, [0, 0, 0], 0);
      return this.out;
    }
    const rcLost = this.rcActive && this.t - this.rc.t > this.rcTimeout && (this.mode === 'acro' || this.mode === 'angle' || this.mode === 'alt' || this.mode === 'pos');
    if (rcLost && !this.failsafe) {
      this.failsafe = 'rc';
      this.events.push({ type: 'failsafe', reason: 'Kumanda sinyali kesildi', t: this.t });
      if (this.hasGps) this.rth();
      else this.land();
    }
    const rc = this.rc;
    const max = this.rate * D2R;
    let rateSp;
    let thr;
    const yawStick = this._stick(-rc.yaw) * max * 0.6; // sağa yaw = saat yönü (−)
    let rollSp;
    let pitchSp;
    let yawRate = yawStick;
    const mode = this.mode;
    if (mode === 'acro') {
      rateSp = [this._stick(rc.roll) * max, yawStick, this._stick(-rc.pitch) * max];
      thr = rc.thr;
    } else {
      if (mode === 'angle') {
        rollSp = this._stick(rc.roll) * this.maxAngle * D2R;
        pitchSp = -this._stick(rc.pitch) * this.maxAngle * D2R;
        thr = rc.thr;
      } else if (mode === 'alt') {
        rollSp = this._stick(rc.roll) * this.maxAngle * D2R;
        pitchSp = -this._stick(rc.pitch) * this.maxAngle * D2R;
        const c = this.rcActive ? (rc.thr - 0.5) * 2 : 0;
        thr = this._altCtrl(this.takeoffAlt != null ? null : Math.abs(c) > 0.1 ? c * 2.5 : 0);
        if (this.takeoffAlt != null) {
          this.altSp = Math.min(this.takeoffAlt, this.altSp + 1.2 * DT);
          if (Math.abs(e.z - this.takeoffAlt) < 0.15) {
            this.takeoffAlt = null;
            this.navDone = true;
          }
        }
      } else if (mode === 'pos') {
        const c = this.rcActive ? (rc.thr - 0.5) * 2 : 0;
        thr = this._altCtrl(Math.abs(c) > 0.1 ? c * 2.5 : 0);
        const vmax = 6;
        const f = [Math.cos(e.yaw), -Math.sin(e.yaw)];
        const r = [Math.sin(e.yaw), Math.cos(e.yaw)];
        let v;
        if (Math.abs(rc.pitch) > 0.05 || Math.abs(rc.roll) > 0.05) {
          v = [(f[0] * rc.pitch + r[0] * rc.roll) * vmax, (f[1] * rc.pitch + r[1] * rc.roll) * vmax];
          this.target = { x: e.x, z: e.zz, alt: this.altSp, speed: 3 };
        } else v = this._navVel(this.target);
        ({ roll: rollSp, pitch: pitchSp } = this._posCtrl(v));
      } else if (mode === 'auto' || mode === 'rth') {
        let t = this.target || { x: e.x, z: e.zz, alt: e.z, speed: 3 };
        if (mode === 'rth') t = this._rthTarget();
        if (t.vel) {
          // hız kipi: irtifa ve burun yönü komutla sürekli kayar, konum hedefi drone ile gider
          t.x = e.x;
          t.z = e.zz;
          t.alt = Math.max(this.home.alt + 0.5, t.alt + t.vel.u * DT);
          this.yawSp = wrap(this.yawSp + t.vel.w * DT);
          t.yaw = this.yawSp;
          t.keepYaw = true;
        }
        // irtifa hedefe rampa ile yaklaşır
        const da = t.alt - this.altSp;
        this.altSp += clamp(da, -1.2 * DT, 1.5 * DT);
        thr = this._altCtrl(null);
        const v = this._navVel(t);
        ({ roll: rollSp, pitch: pitchSp } = this._posCtrl(v));
        const dist = Math.hypot(t.x - e.x, t.z - e.zz);
        // burun yolculuk yönüne döner (uzaktayken); yakında sabit kalır (aşımda dönüp durmaz)
        if (t.keepYaw && t.yaw != null) this.yawSp = t.yaw;
        else if (dist > 3) this.yawSp = Math.atan2(-(t.z - e.zz), t.x - e.x);
        yawRate = clamp(this.kYaw * wrap(this.yawSp - e.yaw), -2, 2);
        if (!this.navDone && dist < 0.35 && Math.abs(t.alt - e.z) < 0.25 && Math.hypot(e.vx, e.vzz) < 0.6 && Math.abs(wrap(this.yawSp - e.yaw)) < 0.15) {
          this.navDone = true;
          this.takeoffAlt = null;
          this.events.push({ type: 'arrived', t: this.t });
        }
      } else if (mode === 'land') {
        // yere yakınsa yavaş
        const agl = e.z - this.home.alt;
        const vz = agl > 1.5 ? -1.0 : -0.4;
        this.altSp = e.z + vz * 0.6;
        this.descMax = 1.2;
        thr = this._altCtrl(vz);
        this.descMax = null;
        if (this.hasGps) ({ roll: rollSp, pitch: pitchSp } = this._posCtrl(this._navVel({ ...(this.landPt || { x: e.x, z: e.zz }), speed: 1.5 })));
        else {
          rollSp = 0;
          pitchSp = 0;
        }
        // iniş algılama: yere yakın ve durgun — ya da alçalma komutuna rağmen dikey hız yok
        // (yüksek bir yüzeye, ör. hareketli platforma değdi)
        this.stallT = agl < 2.5 && e.vz > -0.1 ? (this.stallT || 0) + DT : 0;
        if ((agl < 0.15 && Math.abs(e.vz) < 0.3) || this.stallT > 1.2) {
          this.landT += DT;
          if (this.landT > 0.6 || this.stallT > 1.2) {
            this.stallT = 0;
            this.disarm('İndi');
            this.events.push({ type: 'landed', t: this.t });
            this.landT = 0;
            this._log(s, [0, 0, 0], 0);
            return this.out;
          }
        } else this.landT = 0;
      }
      if (mode === 'alt' || mode === 'pos' || mode === 'land') {
        if (Math.abs(rc.yaw) > 0.05 && !this.failsafe) this.yawSp = e.yaw;
        else yawRate = mode === 'alt' && Math.abs(rc.yaw) > 0.05 ? yawStick : clamp(this.kYaw * wrap(this.yawSp - e.yaw), -2, 2);
        if (Math.abs(rc.yaw) > 0.05 && !this.failsafe) yawRate = yawStick;
      }
      rateSp = this._angleToRate(rollSp, pitchSp, yawRate);
      this.spAngle = { roll: rollSp, pitch: pitchSp };
    }
    this._grounded = thr < 0.08 && e.z - this.home.alt < 0.05;
    const dSp = rateSp.map((x, i) => (x - this.prevSp[i]) / DT);
    this.prevSp = rateSp.slice();
    const tq = this._rate(rateSp, dSp);
    this.thr = thr;
    this.out = this._mix(thr, tq);
    this._log(s, rateSp, thr, up);
    return this.out;
  }

  _rthTarget() {
    const e = this.est;
    const h = this.home;
    const safeAlt = Math.max(h.alt + 10, e.z);
    if (this._rthStage === 0) {
      this._rthAlt = safeAlt;
      this._rthStage = 1;
    }
    const d = Math.hypot(h.x - e.x, h.z - e.zz);
    if (this._rthStage === 1 && e.z > this._rthAlt - 0.5) this._rthStage = 2;
    if (this._rthStage === 2 && d < 0.8) {
      this._rthStage = 3;
      this.land({ x: h.x, z: h.z });
    }
    if (this._rthStage === 1) return { x: e.x, z: e.zz, alt: this._rthAlt, speed: 0 };
    return { x: h.x, z: h.z, alt: this._rthAlt, speed: 6 };
  }

  _safety(s) {
    const e = this.est;
    const up = qRot(e.q, [0, 1, 0]);
    const vc = this.vcell();
    const low = this.chem === 'liion' ? 3.3 : 3.6;
    const crit = this.chem === 'liion' ? 3.1 : 3.45;
    if (vc < low) this.warnings.add('Pil düşük');
    else this.warnings.delete('Pil düşük');
    if (this.armed && vc < crit && this.failsafe !== 'bat' && this.mode !== 'land') {
      this.failsafe = 'bat';
      this.events.push({ type: 'failsafe', reason: `Pil kritik (${vc.toFixed(2)} V/hücre): iniş`, t: this.t });
      this.land();
    }
    // ters dönme / kontrol kaybı: 0,4 s'den uzun ters → disarm
    if (this.armed && up[1] < -0.2) {
      this.flipT += DT;
      if (this.flipT > 0.4 && this.mode !== 'acro') {
        this.failsafe = 'crash';
        this.disarm('Ters döndü (kontrol kaybı)');
      }
    } else this.flipT = 0;
  }

  _log(s, sp, thr) {
    const t = this.lastTerms;
    const e = this.est;
    this.bb.push({
      t: this.t,
      mode: this.mode,
      armed: this.armed ? 1 : 0,
      spRoll: sp[0] / D2R,
      spPitch: sp[2] / D2R,
      spYaw: sp[1] / D2R,
      gyroRoll: e.w[0] / D2R,
      gyroPitch: e.w[2] / D2R,
      gyroYaw: e.w[1] / D2R,
      roll: e.roll / D2R,
      pitch: e.pitch / D2R,
      yaw: e.yaw / D2R,
      pRoll: t ? t.roll.p : 0,
      iRoll: t ? t.roll.i : 0,
      dRoll: t ? t.roll.d : 0,
      pPitch: t ? t.pitch.p : 0,
      iPitch: t ? t.pitch.i : 0,
      dPitch: t ? t.pitch.d : 0,
      thr,
      motors: this.out.slice(),
      alt: e.z,
      vz: e.vz,
      vbat: s.vbat,
      ibat: s.ibat ?? 0,
    });
  }
}

/** Gövde + uçuş kartını birlikte ilerlet (2 ms adımlarla). */
export function stepFlight(body, fc, dt) {
  const n = Math.max(1, Math.round(dt / DT));
  for (let i = 0; i < n; i++) {
    const s = body.sensors(DT);
    const u = fc.update(s);
    body.setMotors(fc.armed ? u : u.map(() => 0));
    body.step(DT);
    if (body.crashed && fc.armed) fc.disarm('Kaza: ' + body.crashReason);
  }
}
