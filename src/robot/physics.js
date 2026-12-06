// Robot araba fiziği (saf, SI birimleri): redüktörlü DC motor (geri EMF, sürtünme, ölü bölge),
// tekerlek ataleti, lastik kayması (boyuna + yanal), yuvarlanma direnci, eğimli zemin.
// Dünya (world.js) cm kullanır; bu modül m, s, rad, N, V, A ile çalışır.

export const G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Motor parametreleri. TT redüktörlü motor (1:48): 6 V'ta ~200 dev/dk boşta, ~0,12 A boşta akım,
 * sargı ~7,5 Ω → kilitli akım ~0,8 A, kilitli tork ~1,2 kg·cm.
 */
export const MOTORS = {
  ttmotor: { R: 7.5, Ke: 0.00507, gear: 48, eta: 0.65, Jrot: 4e-8, tauF: 6.1e-4, staticK: 1.25 },
  motor: { R: 20, Ke: 0.0095, gear: 30, eta: 0.7, Jrot: 6e-8, tauF: 8e-4, staticK: 1.25 },
};

/** Araba gövdesi (Uno + L298N + 2×18650 + şasi). */
export const BODY = {
  mass: 0.38, // kg
  Iz: 2.0e-3, // kg·m² (dikey eksen)
  wheelR: 0.033, // m
  track: 0.13, // m (tekerlek açıklığı)
  Jwheel: 1.2e-5, // kg·m² (tekerlek + lastik)
  driveShare: 0.8, // ağırlığın tahrik tekerleklerine düşen payı (gerisi sarhoş tekerde)
  mu: 0.9, // lastik–kâğıt sürtünme katsayısı
  Ct: 40, // N/(m/s): kayma sertliği (doğrusal bölge)
  Clat: 60, // N/(m/s): yanal kayma sertliği
  Crr: 0.03, // yuvarlanma direnci katsayısı
};

/** Motorun çıkış milinde ürettiği tork (N·m) ve çektiği akım (A). ω: çıkış mili açısal hızı. */
export function motorTorque(m, V, omegaOut) {
  const wm = omegaOut * m.gear;
  const I = (V - m.Ke * wm) / m.R;
  const tau = m.gear * m.eta * m.Ke * I;
  return { I, tau, emf: m.Ke * wm };
}

/** Sürtünmesiz boşta hız (rad/s, çıkış mili) ve kilitli tork (N·m, çıkış mili) — grafikler/testler için. */
export function motorCurve(m, V) {
  const noLoad = (V - (m.tauF / m.Ke) * m.R) / m.Ke / m.gear;
  const stall = m.gear * m.eta * m.Ke * (V / m.R) - m.gear * m.tauF;
  return { noLoad: Math.max(0, noLoad), stall: Math.max(0, stall) };
}

/** Bir tekerleğin durumu: ω (rad/s, çıkış mili). */
export function newWheel() {
  return { w: 0, I: 0, tau: 0, slip: 0, F: 0 };
}

/**
 * Gövde + iki tekerlek tek alt adım (h ≤ 1 ms).
 * s: { v, vy, w, wl:{}, wr:{} } (v ileri m/s, vy yana (+sağ) m/s, w yaw rad/s; θ artınca sağa)
 * inp: { VL, VR, motorL, motorR, mu, slope:[gx, gy] (gövde ekseninde eğim: ileri, sağ), body }
 */
export function stepBody(s, h, inp) {
  const B = inp.body || BODY;
  const mu = inp.mu ?? B.mu;
  const [gf, gs] = inp.slope || [0, 0];
  const cosA = 1 / Math.sqrt(1 + gf * gf + gs * gs);
  const Nw = (B.mass * G * cosA * B.driveShare) / 2; // tekerlek başına normal kuvvet
  const half = B.track / 2;
  const forces = [];
  for (const [wh, V, m, side] of [
    [s.wl, inp.VL, inp.motorL, 1],
    [s.wr, inp.VR, inp.motorR, -1],
  ]) {
    const J = m.Jrot * m.gear * m.gear + B.Jwheel;
    const mt = motorTorque(m, V || 0, wh.w);
    // temas noktasının ileri hızı (sol tekerlek: v + w·b/2, θ artınca sol hızlıdır)
    const vc = s.v + side * s.w * half;
    const slip = wh.w * B.wheelR - vc;
    const Fmax = mu * Nw;
    const F = clamp(B.Ct * slip, -Fmax, Fmax);
    const fric = m.gear * m.tauF;
    let net = mt.tau - F * B.wheelR;
    if (Math.abs(wh.w) < 1e-3) {
      // durgun sürtünme: yenemezse tekerlek kilitli kalır
      if (Math.abs(net) <= fric * m.staticK) {
        wh.w = 0;
        net = 0;
      } else net -= Math.sign(net) * fric;
    } else {
      net -= Math.sign(wh.w) * fric;
    }
    const w0 = wh.w;
    wh.w += (net / J) * h;
    wh.ang = (wh.ang || 0) + wh.w * h;
    if (w0 !== 0 && Math.sign(wh.w) !== Math.sign(w0) && Math.abs(mt.tau - F * B.wheelR) < fric * m.staticK) wh.w = 0;
    wh.I = mt.I;
    wh.tau = mt.tau;
    wh.slip = slip;
    wh.F = F;
    wh.emf = m.Ke * wh.w * m.gear;
    forces.push(F);
  }
  const [FL, FR] = forces;
  // yuvarlanma direnci + eğim (yerçekimi bileşeni)
  const roll = Math.abs(s.v) > 1e-4 ? -Math.sign(s.v) * B.Crr * B.mass * G * cosA : 0;
  const gravF = -B.mass * G * gf * cosA;
  const gravS = -B.mass * G * gs * cosA;
  // yanal: lastikler kaymaya direnir (sınır μ·N)
  const latMax = mu * B.mass * G * cosA;
  let Fy = clamp(-B.Clat * s.vy, -latMax, latMax) + gravS;
  if (Math.abs(s.vy) < 1e-4 && Math.abs(gravS) <= latMax) Fy = 0;
  const Fx = FL + FR + roll + gravF;
  const Mz = (FL - FR) * half;
  const ax = Fx / B.mass;
  const ay = Fy / B.mass;
  // dönen eksen takımında hız bileşenleri
  const v = s.v + (ax + s.w * s.vy) * h;
  const vy = s.vy + (ay - s.w * s.v) * h;
  s.v = v;
  s.vy = vy;
  s.w += (Mz / B.Iz) * h;
  // dönerken sarhoş teker ve lastik ovalanması: küçük yaw sönümü
  s.w *= 1 - Math.min(0.5, 2.5 * h);
  return s;
}

/** Enerji ölçümü: iki motorun elektrik gücü (W). */
export function motorPower(s, VL, VR) {
  return Math.abs(VL * s.wl.I) + Math.abs(VR * s.wr.I);
}
