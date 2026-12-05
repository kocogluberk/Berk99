// Yerleşim: parçaları 3B sahnedeki üstten görünüm konumlarından başlatır, bağlı parçaları hafifçe birbirine
// çeker, kaplama alanı (courtyard) çakışmalarını iterek çözer ve kart dış hattını belirler. Birim: mm.
import { footprintOf, courtOf, xform, UNIT_MM } from './footprints.js';
import { pcbNetlist } from './netlist.js';

export const GRID = 1.27;
const GAP = 0.8; // iki kaplama alanı arasında bırakılan boşluk
const MARGIN = 3; // parçalarla kart kenarı arası

const snap = (v, g = GRID) => Math.round(v / g) * g;

/** Yerleşmiş tasarımın bütün pedleri (kart koordinatlarında) */
export function padsOf(design) {
  const out = [];
  for (const p of design.parts) {
    for (const pad of p.fp.pads) {
      const w = xform(p, pad.x, pad.y);
      out.push({ ref: p.ref, id: p.id, t: pad.t, name: pad.name, net: p.pins[pad.t]?.net ?? null, grp: p.pins[pad.t]?.grp, x: w.x, y: w.y, size: pad.size, drill: pad.drill, shape: pad.shape, rot: p.rot | 0 });
    }
  }
  return out;
}

function overlap(a, b) {
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + GAP;
  const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + GAP;
  return ox > 0 && oy > 0 ? { ox, oy } : null;
}

/** Kaplama alanı çakışmalarını iterek çözer (deterministik) */
export function resolveOverlaps(parts, iters = 400) {
  for (let it = 0; it < iters; it++) {
    let moved = false;
    const boxes = parts.map((p) => courtOf(p, p.fp));
    for (let i = 0; i < parts.length; i++) {
      for (let j = i + 1; j < parts.length; j++) {
        const o = overlap(boxes[i], boxes[j]);
        if (!o) continue;
        const a = parts[i];
        const b = parts[j];
        const ca = { x: (boxes[i].x0 + boxes[i].x1) / 2, y: (boxes[i].y0 + boxes[i].y1) / 2 };
        const cb = { x: (boxes[j].x0 + boxes[j].x1) / 2, y: (boxes[j].y0 + boxes[j].y1) / 2 };
        // sabitlenmiş (kilitli) parça kıpırdamaz
        const wa = a.locked ? 0 : b.locked ? 1 : 0.5;
        const wb = 1 - wa;
        if (o.ox < o.oy) {
          const s = cb.x >= ca.x ? 1 : -1;
          const d = Math.ceil((o.ox + 0.01) / GRID) * GRID;
          a.x -= s * d * wa;
          b.x += s * d * wb;
          boxes[i] = courtOf(a, a.fp);
          boxes[j] = courtOf(b, b.fp);
        } else {
          const s = cb.y >= ca.y ? 1 : -1;
          const d = Math.ceil((o.oy + 0.01) / GRID) * GRID;
          a.y -= s * d * wa;
          b.y += s * d * wb;
          boxes[i] = courtOf(a, a.fp);
          boxes[j] = courtOf(b, b.fp);
        }
        moved = true;
      }
    }
    if (!moved) return true;
  }
  return false;
}

/** Kartı parçaların çevresine oturtur: sol üst köşe (0,0), kenar payı MARGIN */
export function fitBoard(design, margin = MARGIN) {
  if (!design.parts.length) {
    design.board = { w: 30, h: 20 };
    return design;
  }
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of design.parts) {
    const b = courtOf(p, p.fp);
    x0 = Math.min(x0, b.x0);
    y0 = Math.min(y0, b.y0 - 1.6); // üstte etiket yazısına yer
    x1 = Math.max(x1, b.x1);
    y1 = Math.max(y1, b.y1);
  }
  const dx = snap(margin - x0);
  const dy = snap(margin - y0);
  for (const p of design.parts) {
    p.x = Math.round((p.x + dx) * 1000) / 1000;
    p.y = Math.round((p.y + dy) * 1000) / 1000;
  }
  for (const t of design.tracks || []) for (const q of t.pts) [q[0], q[1]] = [q[0] + dx, q[1] + dy];
  for (const v of design.vias || []) [v.x, v.y] = [v.x + dx, v.y + dy];
  design.board = { w: Math.ceil((x1 - x0 + 2 * margin) * 2) / 2, h: Math.ceil((y1 - y0 + 2 * margin) * 2) / 2 };
  return design;
}

/** Bağlı parçaları birbirine yaklaştırır (yay modeli, birkaç tur) */
function compact(parts, nets, rounds = 40) {
  const byId = new Map(parts.map((p) => [p.id, p]));
  for (let r = 0; r < rounds; r++) {
    const pull = new Map(parts.map((p) => [p.id, { x: 0, y: 0, n: 0 }]));
    for (const net of nets) {
      if (net.pins.length < 2 || net.pins.length > 8) continue; // GND gibi büyük ağlar her şeyi tek noktaya çekmesin
      const ps = [...new Set(net.pins.map((q) => q.id))].map((id) => byId.get(id)).filter(Boolean);
      if (ps.length < 2) continue;
      const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length;
      const cy = ps.reduce((s, p) => s + p.y, 0) / ps.length;
      for (const p of ps) {
        const a = pull.get(p.id);
        a.x += cx - p.x;
        a.y += cy - p.y;
        a.n++;
      }
    }
    for (const p of parts) {
      const a = pull.get(p.id);
      if (!a.n || p.locked) continue;
      p.x += (a.x / a.n) * 0.15;
      p.y += (a.y / a.n) * 0.15;
    }
    resolveOverlaps(parts, 60);
  }
}

/**
 * Kayıtlı tasarımı (circuit.pcb) devreyle birlikte yeniden kurar. Kayıtta olmayan yeni parçalar kartın sağına
 * eklenir; ağ listesi değiştiyse stale = true (yollar yeniden yönlendirilmeli).
 */
export function loadDesign(circuit, saved) {
  const nl = pcbNetlist(circuit);
  let nx = saved.board.w + 4;
  const parts = nl.parts.map((p) => {
    const fp = footprintOf(p.comp);
    const k = saved.place[p.id];
    const part = { id: p.id, ref: p.ref, type: p.type, pins: p.pins, fp, x: k ? k.x : 0, y: k ? k.y : 0, rot: k ? k.rot : 0, locked: !!k?.locked };
    if (!k) {
      // yeni parça: kartın sağına
      part.x = nx - fp.court.x0;
      part.y = 4 - fp.court.y0;
      nx += fp.court.x1 - fp.court.x0 + 2;
    }
    return part;
  });
  const design = { board: { ...saved.board }, parts, tracks: saved.tracks.map((t) => ({ ...t, pts: t.pts.map((q) => [...q]) })), vias: saved.vias.map((v) => ({ ...v })), nets: nl.nets, sig: nl.sig, color: saved.color || 'green', exported: !!saved.exported };
  design.stale = saved.sig !== nl.sig;
  if (nx > saved.board.w + 4) fitBoard(design);
  return design;
}

/**
 * Devreden yeni bir PCB tasarımı kurar: ağ listesi + otomatik yerleşim. Yol yoktur.
 * @param {*} circuit
 * @param {{ keep?: Record<string, {x, y, rot, locked?}> }} [opts] önceki yerleşim (aynı parçalar korunur)
 */
export function autoPlace(circuit, { keep } = {}) {
  const nl = pcbNetlist(circuit);
  const parts = nl.parts.map((p) => {
    const fp = footprintOf(p.comp);
    const k = keep?.[p.id];
    return {
      id: p.id,
      ref: p.ref,
      type: p.type,
      pins: p.pins,
      fp,
      x: k ? k.x : snap(p.comp.pos.x * UNIT_MM),
      y: k ? k.y : snap(p.comp.pos.z * UNIT_MM),
      rot: k ? k.rot | 0 : fp.kind === 'conn' ? 0 : p.comp.rot | 0,
      locked: !!k?.locked,
    };
  });
  // aynı noktada üst üste başlayan parçalar (ör. kablo ile uzağa bağlı kaynaklar) kayarak ayrışsın
  if (!keep) compact(parts, nl.nets);
  resolveOverlaps(parts);
  for (const p of parts) {
    p.x = snap(p.x);
    p.y = snap(p.y);
  }
  resolveOverlaps(parts);
  const design = { board: { w: 0, h: 0 }, parts, tracks: [], vias: [], nets: nl.nets, sig: nl.sig, color: 'green' };
  return fitBoard(design);
}
