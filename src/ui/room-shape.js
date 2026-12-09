// Oda planı: dik açılı (90° köşeli) çokgen. Dikdörtgenin yanında L, T, U ve serbest girintili çıkıntılı planlar.
// Saf mantık (three.js yok): aydınlatma hesabı, armatür yerleşimi, tesisat güzergâhı ve eşya yerleşimi bunu kullanır.
//
// Koordinatlar (metre): x sağa, z öne (kapı tarafı); planın sınır kutusu orijinde ortalanır.
// Köşeler "çevre sırası"nda tutulur: ön-sol köşeden başlar, sol duvar boyunca arkaya, arka duvar boyunca sağa…
// (dikdörtgende: (−L/2, W/2) → (−L/2, −W/2) → (L/2, −W/2) → (L/2, W/2)). Her kenarın odadan dışarı bakan yönü
// (face) N (arka), S (ön), W (sol) ya da E (sağ) olur.

export const SNAP = 0.05;
export const MIN_EDGE = 0.3;
const EPS = 1e-6;
const r5 = (v) => Math.round(v / SNAP) * SNAP + 0;

/** Hazır planlar: sınır kutusu L × W içinde */
export const SHAPE_PRESETS = [
  ['rect', 'Dikdörtgen'],
  ['L', 'L biçimli'],
  ['T', 'T biçimli'],
  ['U', 'U biçimli'],
  ['custom', 'Çizilmiş plan'],
];

export function presetPoints(kind, L, W) {
  const a = L / 2;
  const b = W / 2;
  if (kind === 'L') {
    const nx = r5(L * 0.45);
    const nz = r5(W * 0.45);
    return [[-a, b], [-a, -b], [a - nx, -b], [a - nx, -b + nz], [a, -b + nz], [a, b]];
  }
  if (kind === 'T') {
    const nx = r5(L * 0.28);
    const nz = r5(W * 0.45);
    return [[-a + nx, b], [-a + nx, b - nz], [-a, b - nz], [-a, -b], [a, -b], [a, b - nz], [a - nx, b - nz], [a - nx, b]];
  }
  if (kind === 'U') {
    const nx = r5(Math.max(0.8, L * 0.34));
    const nz = r5(W * 0.5);
    return [[-a, b], [-a, -b], [-nx / 2, -b], [-nx / 2, -b + nz], [nx / 2, -b + nz], [nx / 2, -b], [a, -b], [a, b]];
  }
  return [[-a, b], [-a, -b], [a, -b], [a, b]];
}

/** Dikdörtgen mi? (yalnız 4 köşe) */
export const isRect = (pts) => pts.length === 4;

function signedArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % pts.length];
    s += x0 * z1 - x1 * z0;
  }
  return s / 2;
}

/**
 * Köşeleri düzenle: 5 cm ızgaraya oturt, çift ve aynı doğrudaki köşeleri at, sınır kutusunu ortala,
 * yönü ve başlangıç köşesini (ön-sol) ayarla.
 */
export function normalize(pts0) {
  let pts = pts0.map(([x, z]) => [r5(x), r5(z)]);
  const clean = () => {
    let changed = true;
    while (changed && pts.length > 2) {
      changed = false;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[(i - 1 + pts.length) % pts.length];
        const q = pts[i];
        const n = pts[(i + 1) % pts.length];
        const dup = Math.abs(p[0] - q[0]) < EPS && Math.abs(p[1] - q[1]) < EPS;
        const col = (Math.abs(p[0] - q[0]) < EPS && Math.abs(q[0] - n[0]) < EPS) || (Math.abs(p[1] - q[1]) < EPS && Math.abs(q[1] - n[1]) < EPS);
        if (dup || col) {
          pts.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
  };
  clean();
  if (pts.length < 4) return pts;
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  const cx = r5((Math.min(...xs) + Math.max(...xs)) / 2);
  const cz = r5((Math.min(...zs) + Math.max(...zs)) / 2);
  pts = pts.map(([x, z]) => [r5(x - cx), r5(z - cz)]);
  if (signedArea(pts) < 0) pts.reverse();
  // ön-sol köşe: en büyük z, sonra en küçük x
  let k = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i][1] > pts[k][1] + EPS || (Math.abs(pts[i][1] - pts[k][1]) < EPS && pts[i][0] < pts[k][0])) k = i;
  return [...pts.slice(k), ...pts.slice(0, k)];
}

const segCross = (a, b, c, d) => {
  // iki eksene paralel parçanın kesişmesi (uç noktalar dahil değil, değme sayılmaz)
  const h1 = Math.abs(a[1] - b[1]) < EPS;
  const h2 = Math.abs(c[1] - d[1]) < EPS;
  if (h1 === h2) {
    // paralel: aynı doğru üstünde örtüşme
    if (h1 && Math.abs(a[1] - c[1]) < EPS) return Math.min(Math.max(a[0], b[0]), Math.max(c[0], d[0])) - Math.max(Math.min(a[0], b[0]), Math.min(c[0], d[0])) > EPS;
    if (!h1 && Math.abs(a[0] - c[0]) < EPS) return Math.min(Math.max(a[1], b[1]), Math.max(c[1], d[1])) - Math.max(Math.min(a[1], b[1]), Math.min(c[1], d[1])) > EPS;
    return false;
  }
  const [hA, hB, vA, vB] = h1 ? [a, b, c, d] : [c, d, a, b];
  const x = vA[0];
  const z = hA[1];
  return x >= Math.min(hA[0], hB[0]) - EPS && x <= Math.max(hA[0], hB[0]) + EPS && z >= Math.min(vA[1], vB[1]) - EPS && z <= Math.max(vA[1], vB[1]) + EPS;
};

/** Plan geçerli mi? Geçersizse nedeni (Türkçe) döner, geçerliyse null */
export function validate(pts) {
  if (!Array.isArray(pts) || pts.length < 4) return 'Plan en az 4 köşeli olmalı.';
  if (pts.length % 2) return 'Duvarlar yalnız dik açıyla birleşebilir.';
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const ax = Math.abs(a[0] - b[0]) < EPS;
    const az = Math.abs(a[1] - b[1]) < EPS;
    if (ax === az) return 'Duvarlar yalnız yatay ya da dikey olabilir (90° köşeler).';
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < MIN_EDGE - EPS) return `Duvar en az ${String(MIN_EDGE * 100)} cm olmalı.`;
  }
  const n = pts.length;
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return 'Duvarlar birbirini kesiyor.';
    }
  const A = Math.abs(signedArea(pts));
  if (A < 3) return 'Oda alanı en az 3 m² olmalı.';
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  if (Math.max(...xs) - Math.min(...xs) > 40 || Math.max(...zs) - Math.min(...zs) > 40) return 'Plan 40 m’den büyük olamaz.';
  return null;
}

const FACE_OF = (nx, nz) => (nx < -0.5 ? 'W' : nx > 0.5 ? 'E' : nz < -0.5 ? 'N' : 'S');

/**
 * Plan nesnesi: kenarlar ve çevre parametresi.
 * edges[i] = { i, a, b, face, c (sabit koordinat), a0, a1 (eksen boyunca aralık), len, s0, s1, n:[nx,nz] dışa normal, d:[dx,dz] }
 */
export function makeShape(pts0) {
  const pts = normalize(pts0);
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  const L = Math.max(...xs) - Math.min(...xs);
  const W = Math.max(...zs) - Math.min(...zs);
  const edges = [];
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n = [d[1], -d[0]];
    const face = FACE_OF(n[0], n[1]);
    const ns = face === 'N' || face === 'S';
    edges.push({ i, a, b, face, len, d, n, c: ns ? a[1] : a[0], a0: ns ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]), a1: ns ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]), s0: s, s1: s + len });
    s += len;
  }
  // köşe dışbükey mi (odadan bakınca 90°) yoksa içbükey mi (270°)
  const convex = pts.map((_, i) => {
    const e0 = edges[(i - 1 + pts.length) % pts.length];
    const e1 = edges[i];
    return e0.d[0] * e1.d[1] - e0.d[1] * e1.d[0] > 0;
  });
  return { pts, edges, convex, L, W, P: s, A: Math.abs(signedArea(pts)), rect: isRect(pts) };
}

export const rectShape = (L, W) => makeShape(presetPoints('rect', L, W));

/** Nokta planın içinde mi (sınır üstü belirsiz) */
export function contains(sh, x, z) {
  let inside = false;
  const p = sh.pts;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i];
    const [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Eksene paralel dikdörtgen { x0, x1, z0, z1 } tamamen planın içinde mi */
export function rectInside(sh, r, eps = 1e-6) {
  if (!contains(sh, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2)) return false;
  for (const e of sh.edges) {
    if (e.face === 'W' || e.face === 'E') {
      if (e.c > r.x0 + eps && e.c < r.x1 - eps && e.a0 < r.z1 - eps && e.a1 > r.z0 + eps) return false;
    } else if (e.c > r.z0 + eps && e.c < r.z1 - eps && e.a0 < r.x1 - eps && e.a1 > r.x0 + eps) return false;
  }
  return true;
}

/** Noktanın en yakın duvara uzaklığı */
export function distToWall(sh, x, z) {
  let best = Infinity;
  for (const e of sh.edges) {
    const ns = e.face === 'N' || e.face === 'S';
    const t = Math.max(e.a0, Math.min(e.a1, ns ? x : z));
    const d = ns ? Math.hypot(x - t, z - e.c) : Math.hypot(x - e.c, z - t);
    best = Math.min(best, d);
  }
  return best;
}

// ---------------------------------------------------------------- çevre parametresi (tesisat güzergâhı)

/** Çevre boyunca s'deki nokta; e > 0 odanın içine, e < 0 duvarın içine kaydırır */
export function perimAt(sh, s, e = 0) {
  const P = sh.P;
  const t = ((s % P) + P) % P;
  let k = sh.edges.findIndex((ed) => t <= ed.s1 + 1e-9);
  if (k < 0) k = sh.edges.length - 1;
  const ed = sh.edges[k];
  const u = t - ed.s0;
  return { x: ed.a[0] + ed.d[0] * u - ed.n[0] * e, z: ed.a[1] + ed.d[1] * u - ed.n[1] * e, face: ed.face, edge: k };
}

/** Köşenin kaydırılmış konumu (iki duvardan da e kadar) */
function cornerAt(sh, i, e) {
  const n = sh.pts.length;
  const e0 = sh.edges[(i - 1 + n) % n];
  const e1 = sh.edges[i];
  const p = sh.pts[i];
  return [p[0] - (e0.n[0] + e1.n[0]) * e, p[1] - (e0.n[1] + e1.n[1]) * e];
}

/** Duvardaki noktanın s parametresi (en yakın kenar) */
export function perimOf(sh, x, z) {
  let best = null;
  for (const ed of sh.edges) {
    const ns = ed.face === 'N' || ed.face === 'S';
    const along = Math.max(ed.a0, Math.min(ed.a1, ns ? x : z));
    const d = ns ? Math.hypot(x - along, z - ed.c) : Math.hypot(x - ed.c, z - along);
    if (!best || d < best.d - 1e-9) {
      const from = ns ? ed.a[0] : ed.a[1];
      best = { d, s: ed.s0 + Math.abs(along - from) };
    }
  }
  return best.s;
}

/** Çevre boyunca s0 → s1 yatay yol (köşeler dahil), y yüksekliğinde */
export function perimRun(sh, s0, s1, y, e = 0, shortest = true) {
  const P = sh.P;
  if (shortest && Math.abs(s1 - s0) > P / 2) s1 += s1 > s0 ? -P : P;
  const dir = s1 >= s0 ? 1 : -1;
  const corners = [];
  for (const k of [-1, 0, 1, 2]) sh.edges.forEach((ed, i) => corners.push({ s: k * P + ed.s0, i }));
  const inner = corners.filter((c) => (dir > 0 ? c.s > s0 + 1e-9 && c.s < s1 - 1e-9 : c.s < s0 - 1e-9 && c.s > s1 + 1e-9));
  inner.sort((a, b) => (a.s - b.s) * dir);
  const pts = [];
  const q0 = perimAt(sh, s0, e);
  pts.push([q0.x, y, q0.z]);
  for (const c of inner) {
    const [x, z] = cornerAt(sh, c.i, e);
    pts.push([x, y, z]);
  }
  const q1 = perimAt(sh, s1, e);
  pts.push([q1.x, y, q1.z]);
  return pts;
}

// ---------------------------------------------------------------- parçalara ayırma, armatür yerleşimi

/** Planı eksene paralel dikdörtgenlere böl (yatay şeritler, aynı aralıktakiler birleştirilir) */
export function rectangles(sh) {
  const zs = [...new Set(sh.pts.map((p) => +p[1].toFixed(4)))].sort((a, b) => a - b);
  const out = [];
  let open = [];
  for (let k = 0; k < zs.length - 1; k++) {
    const z0 = zs[k];
    const z1 = zs[k + 1];
    const zm = (z0 + z1) / 2;
    const xs = sh.edges.filter((e) => (e.face === 'W' || e.face === 'E') && e.a0 < zm && e.a1 > zm).map((e) => e.c).sort((a, b) => a - b);
    const ivs = [];
    for (let i = 0; i + 1 < xs.length; i += 2) ivs.push([xs[i], xs[i + 1]]);
    const next = [];
    for (const [x0, x1] of ivs) {
      const o = open.find((r) => Math.abs(r.x0 - x0) < EPS && Math.abs(r.x1 - x1) < EPS);
      if (o) {
        o.z1 = z1;
        next.push(o);
      } else {
        const r = { x0, x1, z0, z1 };
        out.push(r);
        next.push(r);
      }
    }
    open = next;
  }
  return out;
}

/** Plana sığan en büyük eksene paralel dikdörtgen (eşya yerleşimi için ana bölge) */
export function largestRect(sh) {
  if (sh.rect) return { x0: -sh.L / 2, x1: sh.L / 2, z0: -sh.W / 2, z1: sh.W / 2 };
  const xs = [...new Set(sh.pts.map((p) => p[0]))].sort((a, b) => a - b);
  const zs = [...new Set(sh.pts.map((p) => p[1]))].sort((a, b) => a - b);
  let best = null;
  for (let i = 0; i < xs.length; i++)
    for (let j = i + 1; j < xs.length; j++)
      for (let k = 0; k < zs.length; k++)
        for (let l = k + 1; l < zs.length; l++) {
          const r = { x0: xs[i], x1: xs[j], z0: zs[k], z1: zs[l] };
          const a = (r.x1 - r.x0) * (r.z1 - r.z0);
          if ((!best || a > best.a + EPS) && rectInside(sh, r)) best = { ...r, a };
        }
  const { a: _a, ...r } = best;
  return r;
}

/** N armatürü L×W alana en düzgün dağıtan ızgara (install-calcs.gridFor ile aynı ölçüt) */
function gridFor(N, L, W) {
  let best = null;
  for (let nx = 1; nx <= N; nx++) {
    const ny = Math.ceil(N / nx);
    const score = Math.abs(Math.log(L / nx / (W / ny))) + (nx * ny - N) * 0.35;
    if (!best || score < best.score - 1e-9) best = { nx, ny, score };
  }
  return best;
}

/**
 * Armatür konumları: plan dikdörtgenlere bölünür, armatürler alanla orantılı paylaştırılır,
 * her parçada düzgün ızgara kurulur. Dönen: { pts: [[x, z]], parts: [{ r, nx, ny }] }
 */
export function lampLayout(sh, N) {
  const all = rectangles(sh).map((r) => ({ r, A: (r.x1 - r.x0) * (r.z1 - r.z0) }));
  // dar şeritler (girinti, niş: < 1 m) kendi armatürünü almaz; komşu bölümün ışığı yeter
  let parts = all.filter((p) => Math.min(p.r.x1 - p.r.x0, p.r.z1 - p.r.z0) >= 1);
  if (!parts.length) parts = [all.reduce((a, b) => (b.A > a.A ? b : a))];
  const A = parts.reduce((t, p) => t + p.A, 0);
  // en büyük kalan yöntemi: alanla orantılı tam sayı paylar
  parts.forEach((p) => {
    p.q = (N * p.A) / A;
    p.n = Math.floor(p.q);
  });
  let left = N - parts.reduce((t, p) => t + p.n, 0);
  for (const p of [...parts].sort((a, b) => b.q - b.n - (a.q - a.n) || b.A - a.A)) {
    if (left <= 0) break;
    p.n++;
    left--;
  }
  const pts = [];
  const out = [];
  for (const p of parts) {
    if (!p.n) continue;
    const { r } = p;
    const l = r.x1 - r.x0;
    const w = r.z1 - r.z0;
    const g = gridFor(p.n, l, w);
    out.push({ r, nx: g.nx, ny: g.ny });
    for (let i = 0; i < g.nx; i++) for (let j = 0; j < g.ny; j++) pts.push([r.x0 + ((i + 0.5) / g.nx) * l, r.z0 + ((j + 0.5) / g.ny) * w]);
  }
  return { pts, parts: out };
}

/** Kaydedilmiş plan metnini oku: { kind, pts } ; geçersizse null */
export function parsePlan(txt) {
  if (!txt) return null;
  try {
    const o = typeof txt === 'string' ? JSON.parse(txt) : txt;
    if (!Array.isArray(o?.pts)) return null;
    const pts = normalize(o.pts.map((p) => [Number(p[0]), Number(p[1])]));
    return validate(pts) ? null : { kind: o.kind || 'custom', pts };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- duvar seçimi

const OUTER = { N: (a, b) => a.c < b.c, S: (a, b) => a.c > b.c, W: (a, b) => a.c < b.c, E: (a, b) => a.c > b.c };

/** face yönündeki duvarlardan [a0, a1] aralığını kapsayanı (birden çoksa dıştakini) */
export function edgeFor(sh, face, a0, a1 = a0, tol = 1e-6) {
  let best = null;
  for (const e of sh.edges) {
    if (e.face !== face || e.a0 > a0 + tol || e.a1 < a1 - tol) continue;
    if (!best || OUTER[face](e, best)) best = e;
  }
  return best;
}

/** face yönündeki duvarlardan (x, z) noktasına en yakını */
export function edgeNear(sh, face, x, z) {
  let best = null;
  let bd = Infinity;
  for (const e of sh.edges) {
    if (e.face !== face) continue;
    const ns = face === 'N' || face === 'S';
    const al = ns ? x : z;
    const cr = ns ? z : x;
    const d = Math.abs(cr - e.c) + Math.max(0, e.a0 - al, al - e.a1) * 2;
    if (d < bd - 1e-9) {
      bd = d;
      best = e;
    }
  }
  return best;
}

/** face yönündeki en dış ve en uzun duvar (kapı: en öndeki ön duvar, pencere: en arkadaki arka duvar) */
export function mainEdge(sh, face) {
  let best = null;
  for (const e of sh.edges) {
    if (e.face !== face) continue;
    if (!best || (Math.abs(e.c - best.c) < 1e-6 ? e.len > best.len : OUTER[face](e, best))) best = e;
  }
  return best;
}

/** face yönündeki en uzun duvar */
export function longestEdge(sh, face) {
  let best = null;
  for (const e of sh.edges) if (e.face === face && (!best || e.len > best.len + 1e-9)) best = e;
  return best;
}

/** Duvar kenarı boyunca koordinatın (along) çevre parametresi */
export function sOnEdge(e, along) {
  const ns = e.face === 'N' || e.face === 'S';
  const from = ns ? e.a[0] : e.a[1];
  return e.s0 + Math.abs(along - from);
}

/** Çokgeni d kadar dışarı (d > 0) ya da içeri (d < 0) kaydır (dik açılı köşelerde tam) */
export function offsetPts(sh, d) {
  const n = sh.pts.length;
  return sh.pts.map((p, i) => {
    const e0 = sh.edges[(i - 1 + n) % n];
    const e1 = sh.edges[i];
    return [p[0] + (e0.n[0] + e1.n[0]) * d, p[1] + (e0.n[1] + e1.n[1]) * d];
  });
}
