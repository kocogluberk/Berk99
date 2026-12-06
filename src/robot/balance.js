// İki tekerlekli denge robotu (ters sarkaç). Saf, SI birimleri.
// Durum: x (m, ileri), v (m/s), th (rad, eğim; + ileri devrilme), om (rad/s), yaw (rad), wy (rad/s).
// Tekerlek açısı φ = x / r. Motor gövdeye bağlıdır: motor mili hızı = φ̇ − θ̇.
// Lagrange denklemleri (iki tekerlek birlikte, sürtünmesiz yuvarlanma):
//   (M + 2m + 2Jw/r²)·ẍ + M·l·cosθ·θ̈ = M·l·sinθ·θ̇² + 2τ/r − b·v
//   M·l·cosθ·ẍ + (Jb + M·l²)·θ̈ = M·g·l·sinθ − 2τ
// τ: bir motorun tekerleğe verdiği tork (gövdeye tepkisi −τ).
import { G, motorTorque } from './physics.js';

export const BAL = {
  M: 0.55, // gövde (Uno + L298N + pil + MPU), kg
  l: 0.075, // tekerlek ekseninden ağırlık merkezine, m
  Jb: 0.0011, // gövdenin kendi ağırlık merkezi etrafında ataleti, kg·m²
  m: 0.035, // tekerlek kütlesi
  r: 0.033, // tekerlek yarıçapı
  Jw: 1.9e-5, // tekerlek ataleti (motor rotoru dahil değil)
  track: 0.15, // tekerlek açıklığı
  Iz: 1.6e-3, // dikey eksen ataleti
  b: 0.02, // yuvarlanma sönümü (N·s/m)
  fall: (48 * Math.PI) / 180, // bu açıdan sonra yere yatar
};

export function newBalance(th0 = (3 * Math.PI) / 180) {
  return { x: 0, v: 0, th: th0, om: 0, yaw: 0, wy: 0, fallen: false, wl: { w: 0, I: 0, ang: 0, emf: 0 }, wr: { w: 0, I: 0, ang: 0, emf: 0 } };
}

/** Tek alt adım (h ≤ 0,5 ms). VL, VR: motor uç gerilimleri; motor: physics MOTORS kaydı. */
export function stepBalance(s, h, VL, VR, mL, mR, P = BAL) {
  if (s.fallen) {
    // yatmış: tekerlekler boşta döner, gövde hareketsiz
    for (const [wh, V, m] of [
      [s.wl, VL, mL],
      [s.wr, VR, mR],
    ]) {
      const t = motorTorque(m, V, wh.w);
      const J = m.Jrot * m.gear * m.gear + P.Jw;
      wh.w += ((t.tau - Math.sign(wh.w) * m.gear * m.tauF) / J) * h;
      if (Math.abs(wh.w) < 0.05 && Math.abs(t.tau) < m.gear * m.tauF * 1.2) wh.w = 0;
      wh.ang += wh.w * h;
      wh.I = t.I;
      wh.emf = m.Ke * wh.w * m.gear;
    }
    s.v = 0;
    s.om = 0;
    s.wy = 0;
    return s;
  }
  const phiDot = s.v / P.r;
  const torques = [];
  for (const [wh, V, m] of [
    [s.wl, VL, mL],
    [s.wr, VR, mR],
  ]) {
    // tekerleğin gövdeye göre hızı (motor milinin gördüğü), sol/sağ yaw farkı eklenir
    const rel = wh.w;
    const t = motorTorque(m, V || 0, rel);
    let tau = t.tau;
    const fric = m.gear * m.tauF;
    if (Math.abs(rel) < 1e-3) tau = Math.abs(tau) <= fric * m.staticK ? 0 : tau - Math.sign(tau) * fric;
    else tau -= Math.sign(rel) * fric;
    wh.I = t.I;
    wh.emf = t.emf;
    torques.push(tau);
  }
  const [tL, tR] = torques;
  const tau = (tL + tR) / 2; // tekerlek başına ortalama (ileri)
  const { M, l, Jb, m, r, Jw } = P;
  const sn = Math.sin(s.th);
  const cs = Math.cos(s.th);
  // rotor ataleti dişliyle yansır: tekerleğin efektif ataleti
  const Jrot = (mL.Jrot * mL.gear * mL.gear + mR.Jrot * mR.gear * mR.gear) / 2;
  const a11 = M + 2 * m + (2 * (Jw + Jrot)) / (r * r);
  const a12 = M * l * cs;
  const a21 = M * l * cs;
  const a22 = Jb + M * l * l;
  const b1 = M * l * sn * s.om * s.om + (2 * tau) / r - P.b * s.v;
  const b2 = M * G * l * sn - 2 * tau;
  const det = a11 * a22 - a12 * a21;
  const xdd = (b1 * a22 - a12 * b2) / det;
  const thdd = (a11 * b2 - a21 * b1) / det;
  s.v += xdd * h;
  s.om += thdd * h;
  s.x += s.v * h;
  s.th += s.om * h;
  // yaw: tork farkı (tekerlek kuvvetleri ±τ/r, kol yarısı track/2)
  const Mz = ((tL - tR) / r) * (P.track / 2);
  s.wy += (Mz / P.Iz) * h;
  s.wy *= 1 - Math.min(0.5, 3 * h);
  s.yaw += s.wy * h;
  // tekerlek hızları (gövdeye göre): φ̇ − θ̇ ± yaw katkısı
  const phiDot2 = s.v / P.r;
  const yawW = (s.wy * P.track) / 2 / P.r;
  s.wl.w = phiDot2 - s.om + yawW;
  s.wr.w = phiDot2 - s.om - yawW;
  s.wl.ang += (phiDot2 + yawW) * h;
  s.wr.ang += (phiDot2 - yawW) * h;
  void phiDot;
  if (Math.abs(s.th) > P.fall) {
    s.fallen = true;
    s.th = Math.sign(s.th) * (80 * Math.PI) / 180;
  }
  return s;
}
