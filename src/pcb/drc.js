// Tasarım kuralı denetimi (DRC): farklı ağlara ait bakırlar arası açıklık, kısa devre, kart kenarına taşma ve
// bağlanmamış (yönlendirilmemiş) ağlar. Geometri tam hesaplanır (ped daire/kare, yol kapsül, via daire).
import { padsOf } from './place.js';
import { RULES } from './route.js';

// ---------------------------------------------------------------- geometri

function segPointDist(ax, ay, bx, by, px, py) {
  const dx = bx - ax;
  const dy = by - ay;
  const L = dx * dx + dy * dy;
  let t = L ? ((px - ax) * dx + (py - ay) * dy) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(ax + t * dx - px, ay + t * dy - py);
}

function segsIntersect(a, b, c, d) {
  const cr = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const d1 = cr(c, d, a);
  const d2 = cr(c, d, b);
  const d3 = cr(a, b, c);
  const d4 = cr(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function segSegDist(a, b, c, d) {
  if (segsIntersect(a, b, c, d)) return 0;
  return Math.min(
    segPointDist(a[0], a[1], b[0], b[1], c[0], c[1]),
    segPointDist(a[0], a[1], b[0], b[1], d[0], d[1]),
    segPointDist(c[0], c[1], d[0], d[1], a[0], a[1]),
    segPointDist(c[0], c[1], d[0], d[1], b[0], b[1]),
  );
}

/** Şekil: {kind:'seg', a, b, r} (daire = a===b) ya da {kind:'rect', cx, cy, h} (eksene hizalı kare) */
function rectSegDist(R, a, b) {
  const x0 = R.cx - R.h;
  const x1 = R.cx + R.h;
  const y0 = R.cy - R.h;
  const y1 = R.cy + R.h;
  const inside = (p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
  if (inside(a) || inside(b)) return 0;
  const cs = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  let m = Infinity;
  for (let i = 0; i < 4; i++) m = Math.min(m, segSegDist(a, b, cs[i], cs[(i + 1) % 4]));
  return m;
}

/** İki bakır şekil arasındaki boşluk (kenardan kenara); ≤ 0 temas/çakışma */
export function gap(A, B) {
  if (A.kind === 'rect' && B.kind === 'rect') {
    const dx = Math.max(0, Math.abs(A.cx - B.cx) - A.h - B.h);
    const dy = Math.max(0, Math.abs(A.cy - B.cy) - A.h - B.h);
    return Math.hypot(dx, dy) - (dx === 0 && dy === 0 ? Math.min(A.h + B.h - Math.abs(A.cx - B.cx), A.h + B.h - Math.abs(A.cy - B.cy)) : 0);
  }
  if (A.kind === 'rect') return rectSegDist(A, B.a, B.b) - B.r;
  if (B.kind === 'rect') return rectSegDist(B, A.a, A.b) - A.r;
  return segSegDist(A.a, A.b, B.a, B.b) - A.r - B.r;
}

function bbox(s) {
  if (s.kind === 'rect') return [s.cx - s.h, s.cy - s.h, s.cx + s.h, s.cy + s.h];
  return [Math.min(s.a[0], s.b[0]) - s.r, Math.min(s.a[1], s.b[1]) - s.r, Math.max(s.a[0], s.b[0]) + s.r, Math.max(s.a[1], s.b[1]) + s.r];
}

/** Tasarımdaki tüm bakır şekiller: [{net, layers:[0,1], shape, what, x, y}] */
export function copperShapes(design) {
  const out = [];
  for (const p of padsOf(design)) {
    const shape = p.shape === 'rect' ? { kind: 'rect', cx: p.x, cy: p.y, h: p.size / 2 } : { kind: 'seg', a: [p.x, p.y], b: [p.x, p.y], r: p.size / 2 };
    out.push({ net: p.net, layers: [0, 1], shape, what: `${p.ref}.${p.name}`, x: p.x, y: p.y, pad: true, grp: p.grp });
  }
  for (const v of design.vias || []) out.push({ net: v.net, layers: [0, 1], shape: { kind: 'seg', a: [v.x, v.y], b: [v.x, v.y], r: (v.size ?? RULES.via) / 2 }, what: 'via', x: v.x, y: v.y });
  for (const t of design.tracks || []) {
    const L = t.layer === 'B' ? 1 : 0;
    for (let i = 0; i + 1 < t.pts.length; i++) {
      const a = t.pts[i];
      const b = t.pts[i + 1];
      out.push({ net: t.net, layers: [L], shape: { kind: 'seg', a, b, r: t.w / 2 }, what: `yol ${t.net}`, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 });
    }
  }
  return out;
}

/**
 * @returns {{ type: 'short'|'clearance'|'edge'|'unrouted', msg: string, x: number, y: number, nets?: string[] }[]}
 */
export function runDrc(design, rules = RULES) {
  const shapes = copperShapes(design);
  const out = [];
  const boxes = shapes.map((s) => bbox(s.shape));
  const cl = rules.clearance - 1e-3;
  const seen = new Set();
  // kaba ızgara ile aday çiftleri bul
  const cell = 4;
  const bins = new Map();
  shapes.forEach((s, i) => {
    const [x0, y0, x1, y1] = boxes[i];
    for (let gx = Math.floor((x0 - cl) / cell); gx <= Math.floor((x1 + cl) / cell); gx++) {
      for (let gy = Math.floor((y0 - cl) / cell); gy <= Math.floor((y1 + cl) / cell); gy++) {
        const k = `${gx},${gy}`;
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push(i);
      }
    }
  });
  for (const list of bins.values()) {
    for (let x = 0; x < list.length; x++) {
      for (let y = x + 1; y < list.length; y++) {
        const i = list[x];
        const j = list[y];
        const A = shapes[i];
        const B = shapes[j];
        if (A.net && A.net === B.net) continue;
        if (!A.layers.some((L) => B.layers.includes(L))) continue;
        const key = i < j ? `${i}:${j}` : `${j}:${i}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const d = gap(A.shape, B.shape);
        if (d < cl) {
          const x0 = (A.x + B.x) / 2;
          const y0 = (A.y + B.y) / 2;
          const nets = [A.net || '—', B.net || '—'];
          if (d <= 0) out.push({ type: 'short', msg: `Kısa devre: ${A.what} ↔ ${B.what} (${nets.join(' / ')})`, x: x0, y: y0, nets });
          else out.push({ type: 'clearance', msg: `Açıklık ${d.toFixed(2)} mm < ${rules.clearance} mm: ${A.what} ↔ ${B.what}`, x: x0, y: y0, nets });
        }
      }
    }
  }
  // kart kenarı
  const W = design.board.w;
  const H = design.board.h;
  const e = rules.edge - 1e-3;
  shapes.forEach((s, i) => {
    const [x0, y0, x1, y1] = boxes[i];
    if (x0 < e || y0 < e || x1 > W - e || y1 > H - e) out.push({ type: 'edge', msg: `Kart kenarına çok yakın: ${s.what}`, x: s.x, y: s.y });
  });
  // bağlantı: aynı ağın birbirine değen bakırları birleşir; tüm pedler tek parçada olmalı
  const par = shapes.map((_, i) => i);
  const find = (i) => {
    while (par[i] !== i) i = par[i] = par[par[i]];
    return i;
  };
  const byNet = new Map();
  shapes.forEach((s, i) => {
    if (!s.net) return;
    if (!byNet.has(s.net)) byNet.set(s.net, []);
    byNet.get(s.net).push(i);
  });
  for (const [net, idx] of byNet) {
    for (let x = 0; x < idx.length; x++) {
      for (let y = x + 1; y < idx.length; y++) {
        const A = shapes[idx[x]];
        const B = shapes[idx[y]];
        if (!A.layers.some((L) => B.layers.includes(L))) continue;
        const a = boxes[idx[x]];
        const b = boxes[idx[y]];
        if (a[0] > b[2] + 0.01 || b[0] > a[2] + 0.01 || a[1] > b[3] + 0.01 || b[1] > a[3] + 0.01) continue;
        if (gap(A.shape, B.shape) <= 0.01) {
          const ra = find(idx[x]);
          const rb = find(idx[y]);
          if (ra !== rb) par[ra] = rb;
        }
      }
    }
    const padIdx = idx.filter((i) => shapes[i].pad);
    // parça içinden bağlı pedler
    const grpRoot = new Map();
    for (const i of padIdx) {
      const gk = shapes[i].grp;
      if (!gk) continue;
      if (grpRoot.has(gk)) {
        const ra = find(i);
        const rb = find(grpRoot.get(gk));
        if (ra !== rb) par[ra] = rb;
      } else grpRoot.set(gk, i);
    }
    const groups = new Map();
    for (const i of padIdx) {
      const r = find(i);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(i);
    }
    if (groups.size > 1) {
      const gs = [...groups.values()];
      const a = shapes[gs[0][0]];
      const b = shapes[gs[1][0]];
      out.push({ type: 'unrouted', msg: `Bağlanmamış ağ ${net}: ${gs.length} ayrı parça (ör. ${a.what} – ${b.what})`, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, nets: [net], a: [a.x, a.y], b: [b.x, b.y] });
    }
  }
  return out;
}
