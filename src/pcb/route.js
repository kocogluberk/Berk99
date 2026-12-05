// İki katmanlı otomatik yönlendirici: ızgara üzerinde A* labirent araması (8 yön, 45° yollar), katman değişimi
// için via. Her ağ bir ağaç olarak kurulur: ağaca en yakın ped, ağacın tüm hücrelerinden aranarak bağlanır.
// Engeller (başka ağların ped/yol/via'ları) açıklık + yol yarı genişliği kadar şişirilerek işaretlenir; böylece
// yol merkez çizgisi işaretsiz hücrelerde kaldıkça açıklık kuralı sağlanır. Bağlanamayan ağlar öne alınıp
// söküp yeniden denenir. Tamamen deterministiktir.
import { padsOf } from './place.js';
import { isPowerNet } from './netlist.js';

export const RULES = {
  grid: 0.3175,
  track: 0.4,
  power: 0.8,
  clearance: 0.3,
  via: 0.8,
  viaDrill: 0.4,
  edge: 0.5,
};

const SQ2 = Math.SQRT2;
const DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQ2],
  [1, -1, SQ2],
  [-1, 1, SQ2],
  [-1, -1, SQ2],
];

/** İkili yığın (öncelik kuyruğu) — en küçük f önce */
class Heap {
  constructor() {
    this.k = [];
    this.f = [];
  }
  get size() {
    return this.k.length;
  }
  push(key, f) {
    const K = this.k;
    const F = this.f;
    let i = K.length;
    K.push(key);
    F.push(f);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (F[p] <= f) break;
      K[i] = K[p];
      F[i] = F[p];
      i = p;
    }
    K[i] = key;
    F[i] = f;
  }
  pop() {
    const K = this.k;
    const F = this.f;
    const top = K[0];
    const lk = K.pop();
    const lf = F.pop();
    if (K.length) {
      let i = 0;
      const n = K.length;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && F[c + 1] < F[c]) c++;
        if (F[c] >= lf) break;
        K[i] = K[c];
        F[i] = F[c];
        i = c;
      }
      K[i] = lk;
      F[i] = lf;
    }
    return top;
  }
}

/** Izgara + engel haritası */
function makeGrid(design, rules) {
  const g = rules.grid;
  const nx = Math.ceil(design.board.w / g) + 1;
  const ny = Math.ceil(design.board.h / g) + 1;
  const N = nx * ny;
  const owner = [new Int32Array(N), new Int32Array(N)]; // 0 boş, >0 ağ, −1 yasak
  const core = new Int32Array(N); // ped indeksi + 1 (pedin bakırı içi; delikli ped iki katmanda)
  return { g, nx, ny, N, owner, core };
}

/** Bir diskin içindeki hücreleri ağa ayırır; başka ağa ayrılmışsa yasaklar */
function markDisk(G, L, cx, cy, r, net) {
  const { g, nx, ny } = G;
  const i0 = Math.max(0, Math.floor((cx - r) / g));
  const i1 = Math.min(nx - 1, Math.ceil((cx + r) / g));
  const j0 = Math.max(0, Math.floor((cy - r) / g));
  const j1 = Math.min(ny - 1, Math.ceil((cy + r) / g));
  const r2 = r * r;
  const O = G.owner[L];
  for (let j = j0; j <= j1; j++) {
    const dy = j * g - cy;
    for (let i = i0; i <= i1; i++) {
      const dx = i * g - cx;
      if (dx * dx + dy * dy > r2) continue;
      const k = j * nx + i;
      const o = O[k];
      if (o === 0) O[k] = net;
      else if (o !== net) O[k] = -1;
    }
  }
}

/** Kare pedin çevresindeki hücreler (Chebyshev şişirmesi) */
function markRect(G, L, cx, cy, half, r, net) {
  const { g, nx, ny } = G;
  const i0 = Math.max(0, Math.floor((cx - half - r) / g));
  const i1 = Math.min(nx - 1, Math.ceil((cx + half + r) / g));
  const j0 = Math.max(0, Math.floor((cy - half - r) / g));
  const j1 = Math.min(ny - 1, Math.ceil((cy + half + r) / g));
  const O = G.owner[L];
  for (let j = j0; j <= j1; j++) {
    const dy = Math.max(0, Math.abs(j * g - cy) - half);
    for (let i = i0; i <= i1; i++) {
      const dx = Math.max(0, Math.abs(i * g - cx) - half);
      if (dx * dx + dy * dy > r * r) continue;
      const k = j * nx + i;
      const o = O[k];
      if (o === 0) O[k] = net;
      else if (o !== net) O[k] = -1;
    }
  }
}

function markCore(G, pi, cx, cy, half, rect) {
  const { g, nx, ny } = G;
  const i0 = Math.max(0, Math.floor((cx - half) / g));
  const i1 = Math.min(nx - 1, Math.ceil((cx + half) / g));
  const j0 = Math.max(0, Math.floor((cy - half) / g));
  const j1 = Math.min(ny - 1, Math.ceil((cy + half) / g));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const dx = i * g - cx;
      const dy = j * g - cy;
      const inside = rect ? Math.abs(dx) <= half && Math.abs(dy) <= half : dx * dx + dy * dy <= half * half;
      if (inside) G.core[j * nx + i] = pi + 1;
    }
  }
  // merkez hücresi her durumda pede ait
  const ci = Math.min(nx - 1, Math.max(0, Math.round(cx / g)));
  const cj = Math.min(ny - 1, Math.max(0, Math.round(cy / g)));
  G.core[cj * nx + ci] = pi + 1;
}

/**
 * Tasarımı yönlendirir. Mevcut yollar silinir (sabitlenmiş "locked" yollar korunur).
 * @returns {{ tracks, vias, unrouted: {net, a, b}[], stats: {nets, routed, connections, failed, ms} }}
 */
export function autoRoute(design, opts = {}) {
  const rules = { ...RULES, ...(opts.rules || {}) };
  const t0 = Date.now();
  const pads = padsOf(design);
  const netNames = [...new Set(pads.map((p) => p.net).filter(Boolean))];
  const netId = new Map(netNames.map((n, i) => [n, i + 1]));
  const nets = netNames
    .map((name) => {
      const ps = pads.map((p, i) => (p.net === name ? i : -1)).filter((i) => i >= 0);
      const xs = ps.map((i) => pads[i].x);
      const ys = ps.map((i) => pads[i].y);
      const hpwl = Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys);
      return { name, id: netId.get(name), pads: ps, hpwl, power: isPowerNet(name) };
    })
    .filter((n) => n.pads.length >= 2);
  const kept = (design.tracks || []).filter((t) => t.locked);
  const keptVias = (design.vias || []).filter((v) => v.locked);

  let order = [...nets].sort((a, b) => a.hpwl - b.hpwl || a.name.localeCompare(b.name));
  let best = null;
  const passes = opts.passes ?? 4;
  for (let pass = 0; pass < passes; pass++) {
    const res = routeOnce(design, pads, order, rules, kept, keptVias);
    if (!best || res.failedNets.length < best.failedNets.length || (res.failedNets.length === best.failedNets.length && res.len < best.len)) best = res;
    if (!res.failedNets.length) break;
    // başarısızları öne al
    const failed = new Set(res.failedNets);
    order = [...order.filter((n) => failed.has(n.name)), ...order.filter((n) => !failed.has(n.name))];
  }
  return {
    tracks: [...kept, ...best.tracks],
    vias: [...keptVias, ...best.vias],
    unrouted: best.unrouted,
    stats: { nets: nets.length, routed: nets.length - best.failedNets.length, connections: best.connections, failed: best.unrouted.length, ms: Date.now() - t0 },
  };
}

function routeOnce(design, pads, order, rules, kept, keptVias) {
  const G = makeGrid(design, rules);
  const { g, nx, ny, N } = G;
  const sigHalf = rules.track / 2;
  const margin = g * 0.55; // ızgara örnekleme payı
  const netId = new Map(order.map((n) => [n.name, n.id]));
  const idOf = (name) => netId.get(name) ?? 1e6 + (name ? name.length : 0);

  // kart kenarı
  const edge = rules.edge + sigHalf;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const x = i * g;
      const y = j * g;
      if (x < edge || y < edge || x > design.board.w - edge || y > design.board.h - edge) {
        G.owner[0][j * nx + i] = -1;
        G.owner[1][j * nx + i] = -1;
      }
    }
  }
  // pedler (delikli: iki katmanda)
  pads.forEach((p, pi) => {
    const id = p.net ? idOf(p.net) : 2e6 + pi; // bağlantısız ped: kimse yaklaşmasın
    const half = p.size / 2;
    const r = rules.clearance + sigHalf + margin;
    for (const L of [0, 1]) {
      if (p.shape === 'rect') markRect(G, L, p.x, p.y, half, r, id);
      else markDisk(G, L, p.x, p.y, half + r, id);
    }
    markCore(G, pi, p.x, p.y, half, p.shape === 'rect');
  });
  const padNet = pads.map((p) => (p.net ? idOf(p.net) : -9));
  const markTrackCells = (L, pts, w, id) => {
    const r = w / 2 + rules.clearance + sigHalf + margin;
    for (let s = 0; s + 1 < pts.length; s++) {
      const [x1, y1] = pts[s];
      const [x2, y2] = pts[s + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (g * 0.5)));
      for (let q = 0; q <= n; q++) markDisk(G, L, x1 + ((x2 - x1) * q) / n, y1 + ((y2 - y1) * q) / n, r, id);
    }
  };
  for (const t of kept) markTrackCells(t.layer === 'B' ? 1 : 0, t.pts, t.w, idOf(t.net));
  for (const v of keptVias) for (const L of [0, 1]) markDisk(G, L, v.x, v.y, rules.via / 2 + rules.clearance + sigHalf + margin, idOf(v.net));

  const ok = (L, k, id) => {
    const o = G.owner[L][k];
    if (o === 0 || o === id) return true;
    const c = G.core[k];
    return c > 0 && padNet[c - 1] === id;
  };
  // geniş yol / via için çevre halkası da uygun olmalı
  const okWide = (L, k, id, ring) => {
    if (!ok(L, k, id)) return false;
    if (!ring) return true;
    const i = k % nx;
    const j = (k / nx) | 0;
    for (let dj = -ring; dj <= ring; dj++) {
      for (let di = -ring; di <= ring; di++) {
        const ii = i + di;
        const jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) return false;
        if (!ok(L, jj * nx + ii, id)) return false;
      }
    }
    return true;
  };

  const gArr = new Float64Array(2 * N);
  const came = new Int32Array(2 * N);
  const dirA = new Int8Array(2 * N);
  const stamp = new Int32Array(2 * N);
  let epoch = 0;
  const cellOf = (x, y) => Math.min(ny - 1, Math.max(0, Math.round(y / g))) * nx + Math.min(nx - 1, Math.max(0, Math.round(x / g)));

  const maxPops = Math.min(1500000, 12 * N);
  const viaRing = Math.ceil((rules.via / 2 - sigHalf) / g);

  /** sources: durum indeksleri; hedef ped indeksi */
  const search = (sources, target, id, ring) => {
    epoch++;
    const tp = pads[target];
    const ti = tp.x / g;
    const tj = tp.y / g;
    const h = (k) => {
      const dx = Math.abs((k % nx) - ti);
      const dy = Math.abs(((k / nx) | 0) - tj);
      return Math.max(dx, dy) + (SQ2 - 1) * Math.min(dx, dy);
    };
    const heap = new Heap();
    for (const s of sources) {
      stamp[s] = epoch;
      gArr[s] = 0;
      came[s] = -1;
      dirA[s] = -1;
      heap.push(s, h(s % N));
    }
    let pops = 0;
    while (heap.size) {
      const s = heap.pop();
      if (++pops > maxPops) return null;
      const L = s >= N ? 1 : 0;
      const k = s - L * N;
      if (G.core[k] === target + 1) return s;
      const gs = gArr[s];
      const i = k % nx;
      const j = (k / nx) | 0;
      for (let d = 0; d < 8; d++) {
        const [di, dj, c] = DIRS[d];
        const ii = i + di;
        const jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
        const kk = jj * nx + ii;
        if (!okWide(L, kk, id, ring)) continue;
        // çapraz adımda köşe kesilmesin
        if (di && dj && (!ok(L, j * nx + ii, id) || !ok(L, jj * nx + i, id))) continue;
        let cost = c * (L === 1 ? 1.12 : 1);
        if (dirA[s] >= 0 && dirA[s] !== d) cost += 0.35;
        const ns = L * N + kk;
        const ng = gs + cost;
        if (stamp[ns] === epoch && gArr[ns] <= ng) continue;
        stamp[ns] = epoch;
        gArr[ns] = ng;
        came[ns] = s;
        dirA[ns] = d;
        heap.push(ns, ng + h(kk));
      }
      // katman değişimi (via): her iki katmanda via çevresi uygun olmalı; ped içinde via açılmaz
      if (!G.core[k] && okWide(0, k, id, Math.max(ring, viaRing)) && okWide(1, k, id, Math.max(ring, viaRing))) {
        const ns = (1 - L) * N + k;
        const ng = gs + 9;
        if (!(stamp[ns] === epoch && gArr[ns] <= ng)) {
          stamp[ns] = epoch;
          gArr[ns] = ng;
          came[ns] = s;
          dirA[ns] = -1;
          heap.push(ns, ng + h(k));
        }
      }
    }
    return null;
  };

  const tracks = [];
  const vias = [];
  const unrouted = [];
  const failedNets = [];
  let connections = 0;
  let len = 0;

  for (const net of order) {
    const id = net.id;
    const wide = net.power ? rules.power : rules.track;
    // ağaç: başlangıç pedi = sol üstteki
    const ps = [...net.pads].sort((a, b) => pads[a].x + pads[a].y - (pads[b].x + pads[b].y));
    const inTree = new Set();
    const treeStates = [];
    // parça içinden bağlı pedler (aynı grp) ağaca birlikte girer
    const addPadStates = (pi) => {
      for (const qi of ps) {
        if (qi !== pi && !(pads[pi].grp && pads[qi].grp === pads[pi].grp)) continue;
        if (qi !== pi && inTree.has(qi)) continue;
        inTree.add(qi);
        const k = cellOf(pads[qi].x, pads[qi].y);
        treeStates.push(k, N + k);
      }
    };
    addPadStates(ps[0]);
    let failed = false;
    while (inTree.size < ps.length) {
      // ağaca en yakın bağlanmamış ped
      let bestP = -1;
      let bestD = Infinity;
      for (const pi of ps) {
        if (inTree.has(pi)) continue;
        for (const qi of inTree) {
          const d = Math.abs(pads[pi].x - pads[qi].x) + Math.abs(pads[pi].y - pads[qi].y);
          if (d < bestD) [bestD, bestP] = [d, pi];
        }
      }
      connections++;
      let w = wide;
      let end = search(treeStates, bestP, id, net.power ? Math.ceil((rules.power / 2 - sigHalf) / g) : 0);
      if (end == null && net.power) {
        w = rules.track;
        end = search(treeStates, bestP, id, 0);
      }
      if (end == null) {
        failed = true;
        const near = [...inTree].sort((a, b) => Math.hypot(pads[a].x - pads[bestP].x, pads[a].y - pads[bestP].y) - Math.hypot(pads[b].x - pads[bestP].x, pads[b].y - pads[bestP].y))[0];
        unrouted.push({ net: net.name, a: { x: pads[near].x, y: pads[near].y, ref: pads[near].ref }, b: { x: pads[bestP].x, y: pads[bestP].y, ref: pads[bestP].ref } });
        addPadStates(bestP);
        continue;
      }
      // yolu geri izle
      const path = [];
      for (let s = end; s >= 0; s = came[s]) path.push(s);
      path.reverse();
      // katman koşularına böl
      let run = [];
      let runL = path[0] >= N ? 1 : 0;
      const flush = () => {
        if (run.length >= 2) {
          const pts = simplify(run.map((k) => [(k % nx) * g, ((k / nx) | 0) * g]));
          tracks.push({ net: net.name, layer: runL ? 'B' : 'F', w, pts });
          markTrackCells(runL, pts, w, id);
          for (let q = 0; q + 1 < pts.length; q++) len += Math.hypot(pts[q + 1][0] - pts[q][0], pts[q + 1][1] - pts[q][1]);
        }
      };
      for (let q = 0; q < path.length; q++) {
        const s = path[q];
        const L = s >= N ? 1 : 0;
        const k = s - L * N;
        if (L !== runL) {
          flush();
          vias.push({ net: net.name, x: (k % nx) * g, y: ((k / nx) | 0) * g, size: rules.via, drill: rules.viaDrill });
          for (const LL of [0, 1]) markDisk(G, LL, (k % nx) * g, ((k / nx) | 0) * g, rules.via / 2 + rules.clearance + sigHalf + margin, id);
          run = [];
          runL = L;
        }
        run.push(k);
        treeStates.push(s);
      }
      flush();
      addPadStates(bestP);
    }
    if (failed) failedNets.push(net.name);
  }
  // uç noktaları ped merkezine çek (yol pede tam ortadan girsin)
  for (const t of tracks) {
    for (const atEnd of [false, true]) {
      const [x, y] = atEnd ? t.pts[t.pts.length - 1] : t.pts[0];
      const c = G.core[cellOf(x, y)];
      if (!(c > 0 && pads[c - 1].net === t.net)) continue;
      const q = [pads[c - 1].x, pads[c - 1].y];
      if (Math.hypot(q[0] - x, q[1] - y) < 1e-6) continue;
      // ped dışbükey: kenar hücresinden merkeze uzanan parça ped bakırının içinde kalır
      if (atEnd) t.pts.push(q);
      else t.pts.unshift(q);
    }
    t.pts = t.pts.map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]);
  }
  for (const v of vias) [v.x, v.y] = [Math.round(v.x * 1e4) / 1e4, Math.round(v.y * 1e4) / 1e4];
  return { tracks, vias, unrouted, failedNets, connections, len };
}

/** Aynı doğrultudaki ara noktaları atar */
function simplify(pts) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = out[out.length - 1];
    const b = pts[i];
    const c = pts[i + 1];
    const d1x = Math.sign(Math.round((b[0] - a[0]) * 1e4));
    const d1y = Math.sign(Math.round((b[1] - a[1]) * 1e4));
    const d2x = Math.sign(Math.round((c[0] - b[0]) * 1e4));
    const d2y = Math.sign(Math.round((c[1] - b[1]) * 1e4));
    if (d1x !== d2x || d1y !== d2y) out.push(b);
  }
  out.push(pts[pts.length - 1]);
  return out;
}
