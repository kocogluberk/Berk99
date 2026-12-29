// Drone görev sahasının parçaları: koordinat çevirme, engeller, hat geometrisi.
const D2R = Math.PI / 180;

/** Kullanıcı (X doğu, Y kuzey) → dünya (x, z güney). */
export const toW = (X, Y) => ({ x: X, z: -Y });

// ---------------------------------------------------------------- görev haritaları
export const ring = (id, X, Y, h, headingDeg, r = 1.5) => {
  const a = headingDeg * D2R; // 0 = doğu, 90 = kuzey
  return { type: 'ring', id, c: [X, h, -Y], n: [Math.cos(a), 0, -Math.sin(a)], r, tube: 0.07, X, Y, h };
};
export const tree = (X, Y, h = 6, r = 1.6) => ({ type: 'tree', x: X, z: -Y, h, r, trunk: h * 0.35 });
export const box = (X, Y, w, d, h, name) => ({ type: 'box', x: X, z: -Y, w, d, h, name });

/** Uçuşa yasak bölge (dikdörtgen, her yükseklikte): X1..X2 doğu, Y1..Y2 kuzey. */
export const zone = (name, X1, Y1, X2, Y2) => ({ type: 'zone', name, X1, Y1, X2, Y2, x: (X1 + X2) / 2, z: -(Y1 + Y2) / 2, w: X2 - X1, d: Y2 - Y1, h: 14 });
export const inZone = (o, X, Y, pay = 0) => X > o.X1 - pay && X < o.X2 + pay && Y > o.Y1 - pay && Y < o.Y2 + pay;

/** Yerdeki hat (boru hattı): kırık çizgi, X doğu / Y kuzey. */
export const pipe = (pts) => ({ type: 'pipe', pts });
/** Kırık çizgide (X, Y)'ye en yakın nokta: uzaklık d, nokta (qx, qy), baştan yay uzunluğu s, yön (rad). */
export function nearestOnPath(pts, X, Y) {
  let best = { d: Infinity, qx: 0, qy: 0, s: 0, dir: 0 };
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const dx = bx - ax;
    const dy = by - ay;
    const L = Math.hypot(dx, dy);
    const t = Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / (L * L)));
    const qx = ax + dx * t;
    const qy = ay + dy * t;
    const d = Math.hypot(X - qx, Y - qy);
    if (d < best.d) best = { d, qx, qy, s: acc + L * t, dir: Math.atan2(dy, dx) };
    acc += L;
  }
  best.total = acc;
  return best;
}

export const SCENERY = [tree(-14, 10), tree(-18, -6, 7), tree(22, 18, 8), tree(26, -14), tree(-6, -22, 5), tree(8, 26, 7)];

/** Dik kaya / tünel duvarı: (X1, Y1)–(X2, Y2) doğru parçası, h yüksekliğinde. */
export const wall = (X1, Y1, X2, Y2, h = 9, name = 'Kaya duvarına çarptı') => ({ type: 'wall', x1: X1, z1: -Y1, x2: X2, z2: -Y2, h, name });

/** Eğik silindir (türbin kanadı, direk): a → b arası, yarıçap r. Noktalar (X, Y, h). */
export const capsule = (a, b, r, name, style) => ({ type: 'capsule', a: [a[0], a[2], -a[1]], b: [b[0], b[2], -b[1]], r, name, style });
