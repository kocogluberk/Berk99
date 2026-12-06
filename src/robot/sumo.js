// Mini sumo: siyah ring (Ø154 cm), 5 cm beyaz kenar, kural tabanlı rakip robot ve itişme fiziği.
// Birimler cm, s. Rakip kinematik ama kütleli: kendi çekişi sınırlı, çarpışmada momentum paylaşılır.

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const SUMO = {
  ring: 77, // yarıçap (cm)
  edge: 5, // beyaz kenar bandı
  oppR: 9.5, // rakip gövde yarıçapı
  oppMass: 0.4, // kg
  myMass: 0.38,
  roundTime: 60, // s: süre dolarsa berabere
  pause: 1.5, // raunt arası bekleme
  rounds: 3,
};

/** Rakip zorluk düzeyleri: en yüksek hız (cm/s), çekiş ivmesi (cm/s²), görüş açısı. */
export const OPP_LEVELS = {
  kolay: { vmax: 22, accel: 110, view: 0.45, turn: 1.6 },
  orta: { vmax: 30, accel: 170, view: 0.55, turn: 2.1 },
  zor: { vmax: 45, accel: 650, view: 0.75, turn: 2.8 },
};

/** Ring zemininde bir noktanın koyuluğu: true = siyah (yansıma yok). Ring dışı da yansımaz. */
export function sumoDark(x, z) {
  const d = Math.hypot(x, z);
  if (d < SUMO.ring - SUMO.edge) return true;
  return d > SUMO.ring;
}

export function newOpponent(start, level = 'orta') {
  return { x: start.x, z: start.z, th: start.th, vx: 0, vz: 0, w: 0, mode: 'ara', t: 0, level, out: false, pushed: 0 };
}

/**
 * Rakibin karar ve hareket adımı (h s). me: oyuncu robotu {x,z}. Sabit (rastgele olmayan) davranış:
 * kenara yaklaşınca geri kaç, oyuncu görüş konisindeyse saldır, değilse yerinde dönerek ara.
 */
export function stepOpponent(o, me, h) {
  const L = OPP_LEVELS[o.level] || OPP_LEVELS.orta;
  o.t += h;
  const dc = Math.hypot(o.x, o.z);
  const toMe = Math.atan2(me.z - o.z, me.x - o.x);
  const err = wrap(toMe - o.th);
  const dist = Math.hypot(me.x - o.x, me.z - o.z);
  // karar
  if (o.mode !== 'kac' && dc > SUMO.ring - SUMO.edge - 6) {
    o.mode = 'kac';
    o.t = 0;
  }
  if (o.mode === 'kac' && o.t > 0.45 && dc < SUMO.ring - 18) {
    o.mode = 'ara';
    o.t = 0;
  }
  if (o.mode !== 'kac') o.mode = Math.abs(err) < L.view && dist < 90 ? 'saldir' : 'ara';
  let vWant = 0;
  let wWant = 0;
  if (o.mode === 'kac') {
    // merkeze dön ve geri çekil
    const toC = wrap(Math.atan2(-o.z, -o.x) - o.th);
    vWant = Math.abs(toC) < 0.6 ? L.vmax * 0.7 : -L.vmax * 0.5;
    wWant = clamp(toC * 3, -L.turn, L.turn);
  } else if (o.mode === 'saldir') {
    vWant = L.vmax;
    wWant = clamp(err * 4, -L.turn, L.turn);
  } else {
    vWant = 0;
    wWant = L.turn * 0.8 * (err >= 0 ? 1 : -1);
  }
  // açısal hız: hızlı yanıt
  o.w += clamp(wWant - o.w, -8 * h, 8 * h) * 1;
  o.th = (((o.th + o.w * h) % TAU) + TAU) % TAU;
  // ileri bileşen: sınırlı çekişle hedef hıza; yanal bileşen lastik sürtünmesiyle söner
  const c = Math.cos(o.th);
  const s = Math.sin(o.th);
  let vf = o.vx * c + o.vz * s;
  let vl = -o.vx * s + o.vz * c;
  vf += clamp(vWant - vf, -L.accel * h, L.accel * h);
  const lat = 520 * h; // ~0,55 g yanal sürtünme
  vl = Math.abs(vl) <= lat ? 0 : vl - Math.sign(vl) * lat;
  o.vx = c * vf - s * vl;
  o.vz = s * vf + c * vl;
  o.x += o.vx * h;
  o.z += o.vz * h;
  if (Math.hypot(o.x, o.z) > SUMO.ring + 1) o.out = true;
  return o;
}

/**
 * İki robot temas ediyorsa ayır ve tamamen plastik itme dürtüsü uygula.
 * R: oyuncu {x,z,th}; s: fizik durumu {v, vy} (m/s, gövde ekseni); o: rakip.
 * Dönen: temas varsa { nx, nz, j } (j: dürtü, kg·cm/s), yoksa null.
 */
export function pushContact(R, s, o, rMe) {
  const dx = o.x - R.x;
  const dz = o.z - R.z;
  const d = Math.hypot(dx, dz) || 1e-6;
  const min = rMe + SUMO.oppR;
  if (d >= min) return null;
  const nx = dx / d;
  const nz = dz / d;
  const mA = SUMO.myMass;
  const mB = SUMO.oppMass;
  const pen = min - d;
  R.x -= nx * pen * (mB / (mA + mB));
  R.z -= nz * pen * (mB / (mA + mB));
  o.x += nx * pen * (mA / (mA + mB));
  o.z += nz * pen * (mA / (mA + mB));
  const c = Math.cos(R.th);
  const sn = Math.sin(R.th);
  const vx = (c * s.v - sn * s.vy) * 100;
  const vz = (sn * s.v + c * s.vy) * 100;
  const rel = (vx - o.vx) * nx + (vz - o.vz) * nz; // yaklaşma hızı (+ = yaklaşıyor)
  if (rel <= 0) return { nx, nz, j: 0 };
  const j = rel / (1 / mA + 1 / mB);
  const nvx = vx - (j / mA) * nx;
  const nvz = vz - (j / mA) * nz;
  o.vx += (j / mB) * nx;
  o.vz += (j / mB) * nz;
  s.v = (c * nvx + sn * nvz) / 100;
  s.vy = (-sn * nvx + c * nvz) / 100;
  o.pushed += j;
  return { nx, nz, j };
}
