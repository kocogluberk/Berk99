/**
 * Mekân içinde yürüme: çarpışma ve hareket hesabı (üç boyutlu sahneden bağımsız, test edilebilir).
 * Koordinatlar metre; oda sınır kutusu orijinde ortalanmış (room-shape ile aynı düzen).
 */
import { contains, distToWall } from './room-shape.js';
import { footprint } from './room-layout.js';

export const EYE = 1.62; // göz yüksekliği (m)
export const BODY_R = 0.22; // gövde yarıçapı (m)
export const WALK_SPEED = 1.4; // normal yürüme (m/s)
export const RUN_SPEED = 2.8;

/** Üstünden geçilemeyen eşyaların zemindeki izleri (halılar ve duvara takılanlar hariç) */
export function walkBlockers(items = []) {
  const out = [];
  for (const it of items) {
    if (!it.pos || it.type !== 'floor' || !it.box) continue;
    const f = footprint(it, it.pos.x, it.pos.z, it.pos.ry || 0);
    // izler biraz küçültülür: kanepe kolçağı ya da masa kenarına sürtünerek yaklaşılabilsin
    const s = 0.03;
    if (f.x1 - f.x0 > 2 * s && f.z1 - f.z0 > 2 * s) out.push({ id: it.id, x0: f.x0 + s, x1: f.x1 - s, z0: f.z0 + s, z1: f.z1 - s });
  }
  return out;
}

/** (x, z) noktası r yarıçaplı gövdeyle serbest mi? */
export function freeAt(x, z, ctx, r = BODY_R) {
  const { L, W, shape, blocks = [] } = ctx;
  if (shape && !shape.rect) {
    if (!contains(shape, x, z) || distToWall(shape, x, z) < r) return false;
  } else if (Math.abs(x) > L / 2 - r || Math.abs(z) > W / 2 - r) return false;
  for (const b of blocks) {
    const cx = Math.max(b.x0, Math.min(x, b.x1));
    const cz = Math.max(b.z0, Math.min(z, b.z1));
    if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return false;
  }
  return true;
}

/**
 * Bir adım: önce tam hareket, olmazsa duvara/eşyaya sürtünerek tek eksende kayma.
 * Uzun adımlar küçük parçalara bölünür (ince eşyanın içinden geçilmesin).
 */
export function stepWalk(p, dx, dz, ctx, r = BODY_R) {
  let { x, z } = p;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05));
  const sx = dx / n;
  const sz = dz / n;
  let blocked = false;
  for (let i = 0; i < n; i++) {
    if (freeAt(x + sx, z + sz, ctx, r)) {
      x += sx;
      z += sz;
    } else if (freeAt(x + sx, z, ctx, r)) {
      x += sx;
      blocked = true;
    } else if (freeAt(x, z + sz, ctx, r)) {
      z += sz;
      blocked = true;
    } else {
      blocked = true;
      break;
    }
  }
  return { x, z, blocked };
}

/** Başlangıç noktası: kapıdan içeri girmiş gibi, kapının önünde ilk boş yer; yoksa odadaki en yakın boş yer */
export function startSpot(entry, ctx, r = BODY_R) {
  const ex = entry?.x ?? 0;
  const ez = entry?.z ?? ctx.W / 2;
  for (let d = 0.6; d < Math.max(ctx.L, ctx.W); d += 0.1) if (freeAt(ex, ez - d, ctx, r)) return { x: ex, z: ez - d };
  let best = null;
  for (let x = -ctx.L / 2; x <= ctx.L / 2; x += 0.1)
    for (let z = -ctx.W / 2; z <= ctx.W / 2; z += 0.1) {
      if (!freeAt(x, z, ctx, r)) continue;
      const dd = (x - ex) ** 2 + (z - ez) ** 2;
      if (!best || dd < best.dd) best = { x, z, dd };
    }
  return best ? { x: best.x, z: best.z } : { x: 0, z: 0 };
}

/** Kapıdan içeri bakış açısı (yaw): odanın ağırlık merkezine doğru */
export function startYaw(p, target = { x: 0, z: 0 }) {
  return Math.atan2(-(target.x - p.x), -(target.z - p.z));
}

/** Klavye/joystick girdisinden dünya düzleminde hareket (yaw: 0 → -z yönüne bakış) */
export function moveVector(fwd, side, yaw, speed, dt) {
  const len = Math.hypot(fwd, side);
  if (!len) return [0, 0];
  const k = (speed * dt) / Math.max(1, len);
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  // ileri: (-sin, -cos), sağ: (cos, -sin)
  return [(-sin * fwd + cos * side) * k, (-cos * fwd - sin * side) * k];
}
