// Hazır devreler (projeler, dersler, cihazlar) gerçek ölçülü modellerle yüklendiğinde
// iri parçalar (masa güç kaynağı, LCD, RC522…) komşularının üstüne binebiliyor.
// tidyLayout breadboard'a takılı olmayan parçaları model sınırlarına göre itip ayırır;
// kablolar uçlara bağlı olduğundan devre değişmez, yalnızca masadaki yerleşim düzelir.
import { getPart } from './parts/index.js';
import { buildModel, modelBounds } from './models/index.js';

const boundsCache = new Map();
const GAP = 0.35; // parçalar arasında bırakılacak boşluk (birim)
const STEP = 0.5; // ızgara adımı

function localBounds(comp) {
  const { code: _code, text: _text, ...rest } = comp.props || {};
  const key = comp.type + JSON.stringify(rest);
  let b = boundsCache.get(key);
  if (!b) {
    const obj = buildModel({ ...comp, pos: { x: 0, z: 0 }, rot: 0 });
    obj.updateMatrixWorld(true);
    const box = modelBounds(obj);
    obj.traverse((o) => {
      if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose?.();
    });
    b = box.isEmpty() ? null : { x0: box.min.x, x1: box.max.x, z0: box.min.z, z1: box.max.z };
    boundsCache.set(key, b);
  }
  return b;
}

/** Yerel sınırları parçanın dönüşü ve konumuyla masa (XZ) kutusuna çevirir. */
function worldBox(comp, b) {
  const a = ((comp.rot || 0) * Math.PI) / 2;
  const ca = Math.round(Math.cos(a));
  const sa = Math.round(Math.sin(a));
  const xs = [];
  const zs = [];
  for (const x of [b.x0, b.x1]) {
    for (const z of [b.z0, b.z1]) {
      xs.push(comp.pos.x + x * ca + z * sa);
      zs.push(comp.pos.z - x * sa + z * ca);
    }
  }
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}

function range(a, b) {
  const out = [];
  for (let v = a; v <= b + 1e-9; v += STEP) out.push(v);
  return out;
}

const key = (p) => `${Math.round(p.x * 100)},${Math.round(p.z * 100)}`;

/**
 * Üst üste binen parçaları ayırır. Breadboard'a/delikli karta takılı parçalar ve kartların
 * kendileri yerinde kalır; serbest parçalar en az kaydırma yönünde ızgaraya oturtularak itilir.
 * @returns {number} kaydırılan parça sayısı
 */
export function tidyLayout(circuit, { maxRounds = 6 } = {}) {
  const holes = new Set();
  const fixed = new Set();
  for (const c of circuit.components) {
    if (getPart(c.type).breadboard) {
      fixed.add(c.id);
      for (const p of circuit.terminalsOf(c)) holes.add(key(p));
    }
  }
  const items = [];
  for (const c of circuit.components) {
    if (c.type === 'junction' || c.type === 'note') continue;
    let b;
    try {
      b = localBounds(c);
    } catch {
      b = null;
    }
    if (!b) continue;
    const seated = !fixed.has(c.id) && circuit.terminalsOf(c).some((p) => holes.has(key(p)));
    items.push({ c, b, movable: !fixed.has(c.id) && !seated, moved: false });
  }
  const overlap = (A, B) => {
    const dx = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0) + GAP;
    const dz = Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0) + GAP;
    return dx > 0 && dz > 0 ? { dx, dz } : null;
  };
  const boxOf = (it) => worldBox(it.c, it.b);
  const hits = (it, box) => items.some((o) => o !== it && overlap(box, boxOf(o)));
  /** Parçayı, hiçbir komşuya değmeyen en yakın ızgara noktasına taşı (önce eksenler boyunca). */
  const relocate = (it) => {
    const base = it.c.pos;
    for (let r = STEP; r <= 40; r += STEP) {
      let best = null;
      for (let dx = -r; dx <= r + 1e-9; dx += STEP) {
        for (const dz of Math.abs(Math.abs(dx) - r) < 1e-9 ? range(-r, r) : [-r, r]) {
          it.c.pos = { x: base.x + dx, z: base.z + dz };
          const d = Math.hypot(dx, dz) + (dx && dz ? 0.01 : 0);
          if ((!best || d < best.d) && !hits(it, boxOf(it))) best = { d, pos: it.c.pos };
        }
      }
      if (best) {
        it.c.pos = best.pos;
        return true;
      }
    }
    it.c.pos = base;
    return false;
  };
  for (let round = 0; round < maxRounds; round++) {
    let any = false;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const P = items[i];
        const Q = items[j];
        if (!P.movable && !Q.movable) continue;
        const A = boxOf(P);
        const B = boxOf(Q);
        if (!overlap(A, B)) continue;
        const area = (X) => (X.x1 - X.x0) * (X.z1 - X.z0);
        // taşınacak olan: yalnızca biri serbestse o; ikisi de serbestse küçük olan (eşitse sonra eklenen)
        const mover = !Q.movable || (P.movable && area(A) < area(B)) ? P : Q;
        if (relocate(mover)) {
          mover.moved = true;
          any = true;
        }
      }
    }
    if (!any) break;
  }
  const moved = items.filter((it) => it.moved);
  if (moved.length) {
    // taşınan parçalara bağlı kabloların elle büküm noktaları artık yanlış yerde: düz yola dön
    const ids = new Set(moved.map((it) => it.c.id));
    for (const w of circuit.wires) if (w.via && (ids.has(w.a.id) || ids.has(w.b.id))) delete w.via;
    circuit._termCache?.clear?.();
  }
  return moved.length;
}
