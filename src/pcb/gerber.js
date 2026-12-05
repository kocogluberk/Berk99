// Gerber RS-274X (X2 öznitelikli) ve Excellon delik dosyaları: üretici (JLCPCB, PCBWay …) bu paketle kartı basar.
// Koordinatlar mm, %FSLAX46Y46% biçimi; kartın sol alt köşesi (0,0). Tasarımda y aşağı doğru olduğundan Y çevrilir.
import { padsOf } from './place.js';
import { xform } from './footprints.js';
import { textStrokes, textWidth } from './font.js';
import { makeZip } from './zip.js';

export const MASK_EXPAND = 0.05;
export const SILK_W = 0.15;

const num = (v) => String(Math.round(v * 1e6));
const mm3 = (v) => (Math.round(v * 1000) / 1000).toFixed(3);

class GerberWriter {
  constructor(func, comment) {
    this.head = [`G04 Arcyra PCB — ${comment}*`, '%TF.GenerationSoftware,Arcyra,Arcyra,1*%', `%TF.FileFunction,${func}*%`, '%FSLAX46Y46*%', '%MOMM*%', '%LPD*%'];
    this.aps = new Map();
    this.body = [];
    this.cur = null;
  }
  ap(def) {
    if (!this.aps.has(def)) this.aps.set(def, 10 + this.aps.size);
    const d = this.aps.get(def);
    if (this.cur !== d) {
      this.body.push(`D${d}*`);
      this.cur = d;
    }
  }
  flash(def, x, y) {
    this.ap(def);
    this.body.push(`X${num(x)}Y${num(y)}D03*`);
  }
  line(w, pts) {
    if (pts.length < 2) return;
    this.ap(`C,${mm3(w)}`);
    this.body.push(`X${num(pts[0][0])}Y${num(pts[0][1])}D02*`);
    for (let i = 1; i < pts.length; i++) this.body.push(`X${num(pts[i][0])}Y${num(pts[i][1])}D01*`);
  }
  toString() {
    const defs = [...this.aps].map(([def, d]) => `%ADD${d}${def}*%`);
    return [...this.head, ...defs, 'G01*', ...this.body, 'M02*', ''].join('\n');
  }
}

const padAp = (p, grow = 0) => (p.shape === 'rect' ? `R,${mm3(p.size + 2 * grow)}X${mm3(p.size + 2 * grow)}` : `C,${mm3(p.size + 2 * grow)}`);

/** Dosya adı için ASCII taban (Türkçe harfler sadeleşir, boşluk/simge → _) */
export function fileBase(name) {
  return (
    String(name)
      .replace(/ı/g, 'i')
      .replace(/İ/g, 'I')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40) || 'arcyra'
  );
}

/** İpek baskı çizgileri (kart koordinatlarında, y aşağı) */
export function silkLines(design) {
  const out = [];
  for (const p of design.parts) {
    for (const [x1, y1, x2, y2] of p.fp.silk) {
      const a = xform(p, x1, y1);
      const b = xform(p, x2, y2);
      out.push([
        [a.x, a.y],
        [b.x, b.y],
      ]);
    }
    // etiket: kaplama kutusunun üstünde, yatay
    const xs = p.fp.pads.map((q) => xform(p, q.x, q.y));
    const box = [p.fp.court.x0, p.fp.court.y0, p.fp.court.x1, p.fp.court.y1];
    const c1 = xform(p, box[0], box[1]);
    const c2 = xform(p, box[2], box[3]);
    const top = Math.min(c1.y, c2.y);
    const cx = (c1.x + c2.x) / 2;
    const h = 1.0;
    const label = p.ref;
    if (xs.length) out.push(...textStrokes(label, cx - textWidth(label, h) / 2, top - h - 0.35, h));
  }
  return out;
}

/** Kart adı/künyesi (sol alt köşe) */
function titleLines(design, title) {
  const h = 0.9;
  return textStrokes(String(title || 'ARCYRA').slice(0, 24), 1.2, design.board.h - 1.1 - h, h);
}

/**
 * @returns {{ name: string, data: string }[]} katman dosyaları
 */
export function gerberFiles(design, { name = 'arcyra', title } = {}) {
  const H = design.board.h;
  const W = design.board.w;
  const fy = (y) => H - y;
  const pads = padsOf(design);
  const base = fileBase(name);

  const cu = (side) => {
    const g = new GerberWriter(`Copper,L${side === 'F' ? 1 : 2},${side === 'F' ? 'Top' : 'Bot'}`, side === 'F' ? 'üst bakır' : 'alt bakır');
    for (const t of design.tracks || []) if (t.layer === side) g.line(t.w, t.pts.map(([x, y]) => [x, fy(y)]));
    for (const p of pads) g.flash(padAp(p), p.x, fy(p.y));
    for (const v of design.vias || []) g.flash(`C,${mm3(v.size ?? 0.8)}`, v.x, fy(v.y));
    return g.toString();
  };
  const mask = (side) => {
    const g = new GerberWriter(`Soldermask,${side === 'F' ? 'Top' : 'Bot'}`, side === 'F' ? 'üst lehim maskesi' : 'alt lehim maskesi');
    for (const p of pads) g.flash(padAp(p, MASK_EXPAND), p.x, fy(p.y));
    return g.toString();
  };
  const silk = () => {
    const g = new GerberWriter('Legend,Top', 'üst ipek baskı');
    for (const pl of [...silkLines(design), ...titleLines(design, title ?? name)]) g.line(SILK_W, pl.map(([x, y]) => [x, fy(y)]));
    return g.toString();
  };
  const edge = () => {
    const g = new GerberWriter('Profile,NP', 'kart dış hattı');
    g.line(0.1, [
      [0, 0],
      [W, 0],
      [W, H],
      [0, H],
      [0, 0],
    ]);
    return g.toString();
  };
  const drill = () => {
    const tools = new Map();
    const add = (d, x, y) => {
      const k = mm3(d);
      if (!tools.has(k)) tools.set(k, []);
      tools.get(k).push([x, y]);
    };
    for (const p of pads) add(p.drill, p.x, fy(p.y));
    for (const v of design.vias || []) add(v.drill ?? 0.4, v.x, fy(v.y));
    const keys = [...tools.keys()].sort((a, b) => Number(a) - Number(b));
    const out = ['M48', '; Arcyra PCB — kaplamalı delikler (PTH)', 'FMAT,2', 'METRIC,TZ'];
    keys.forEach((k, i) => out.push(`T${i + 1}C${k}`));
    out.push('%', 'G90', 'G05');
    keys.forEach((k, i) => {
      out.push(`T${i + 1}`);
      for (const [x, y] of tools.get(k)) out.push(`X${mm3(x)}Y${mm3(y)}`);
    });
    out.push('T0', 'M30', '');
    return out.join('\n');
  };
  return [
    { name: `${base}-F_Cu.gtl`, data: cu('F') },
    { name: `${base}-B_Cu.gbl`, data: cu('B') },
    { name: `${base}-F_Mask.gts`, data: mask('F') },
    { name: `${base}-B_Mask.gbs`, data: mask('B') },
    { name: `${base}-F_Silkscreen.gto`, data: silk() },
    { name: `${base}-Edge_Cuts.gko`, data: edge() },
    { name: `${base}-PTH.drl`, data: drill() },
  ];
}

/** Tüm üretim dosyalarını tek ZIP olarak döndürür */
export function gerberZip(design, opts = {}) {
  return makeZip(gerberFiles(design, opts));
}
