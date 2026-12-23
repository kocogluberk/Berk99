// KiCad 7+ dışa aktarma: şema (.kicad_sch), kart (.kicad_pcb), proje (.kicad_pro). Semboller ve kılıflar dosyanın
// içine gömülür; ayrıca kütüphane kurmak gerekmez. Ölçüler mm, y aşağı doğru artar (KiCad ile aynı).
import { layoutSchematic } from '../schematic/layout.js';
import { xform } from '../pcb/footprints.js';
import { RULES } from '../pcb/route.js';
import { getPart } from '../parts/index.js';
import { makeZip } from '../pcb/zip.js';

const G = 2.54; // mm / ızgara
const n = (v) => String(Math.round(v * 1e4) / 1e4 + 0);
const q = (s) => `"${String(s ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ')}"`;
const SUB = 'aeceaece-0000-4000-8000-';
/** Kararlı UUID: aynı tasarım aynı dosyayı üretsin (fark almaya uygun) */
function uuids() {
  let k = 0;
  return () => `${SUB}${(++k).toString(16).padStart(12, '0')}`;
}

/** KiCad referansları (harf + sayı, benzersiz): R1, C2 … Uygun olmayan etiketlere parça ön ekiyle numara verilir. */
export function kicadRefs(circuit) {
  const out = new Map();
  const used = new Set();
  const comps = circuit.components.filter((c) => !['junction', 'note', 'ground'].includes(c.type));
  for (const c of comps) {
    const l = String(c.label || '');
    if (/^[A-Za-z]{1,5}\d+$/.test(l) && !used.has(l)) out.set(c.id, l), used.add(l);
  }
  for (const c of comps) {
    if (out.has(c.id)) continue;
    const pre = (getPart(c.type).prefix || 'U').replace(/[^A-Za-z]/g, '') || 'U';
    let k = 1;
    while (used.has(pre + k)) k++;
    out.set(c.id, pre + k);
    used.add(pre + k);
  }
  return out;
}

// ---------------------------------------------------------------- şema

const rot = (x, y, r) => (r === 0 ? [x, y] : r === 1 ? [-y, x] : r === 2 ? [-x, -y] : [y, -x]);
const R2D = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };

/** SVG yayı (uç noktalı) → merkez biçimi; döner: [başlangıç, orta, bitiş] */
function arcMid(x1, y1, r, large, sweep, x2, y2) {
  const dx = (x2 - x1) / 2;
  const dy = (y2 - y1) / 2;
  const d2 = dx * dx + dy * dy;
  const R = Math.max(r, Math.sqrt(d2));
  const h = Math.sqrt(Math.max(0, R * R - d2)) / (Math.sqrt(d2) || 1);
  const s = large === sweep ? -1 : 1;
  const cx = (x1 + x2) / 2 - s * h * dy;
  const cy = (y1 + y2) / 2 + s * h * dx;
  const a1 = Math.atan2(y1 - cy, x1 - cx);
  let da = Math.atan2(y2 - cy, x2 - cx) - a1;
  if (sweep && da < 0) da += 2 * Math.PI;
  if (!sweep && da > 0) da -= 2 * Math.PI;
  return [cx + R * Math.cos(a1 + da / 2), cy + R * Math.sin(a1 + da / 2)];
}

/** Sembol yolu (M L Q A Z) → KiCad çizim öğeleri. pt: yerel ızgara → sembol mm (y yukarı) */
function pathItems(d, pt, fill) {
  const tok = d.match(/[MLQAZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
  const out = [];
  let poly = [];
  let cur = [0, 0];
  let start = [0, 0];
  const f = fill ? 'outline' : 'none';
  const flush = () => {
    if (poly.length > 1) out.push(`(polyline (pts ${poly.map((p) => `(xy ${pt(...p)})`).join(' ')}) (stroke (width 0) (type default)) (fill (type ${f})))`);
    poly = [];
  };
  let i = 0;
  const num = () => Number(tok[i++]);
  let c = 'M';
  while (i < tok.length) {
    if (/[MLQAZ]/i.test(tok[i])) c = tok[i++].toUpperCase();
    if (c === 'Z') {
      poly.push(start);
      cur = start;
      flush();
      c = 'M';
    } else if (c === 'M') {
      flush();
      cur = start = [num(), num()];
      poly = [cur];
      c = 'L';
    } else if (c === 'L') {
      cur = [num(), num()];
      poly.push(cur);
    } else if (c === 'Q') {
      const k = [num(), num()];
      const e = [num(), num()];
      for (let t = 1; t <= 8; t++) {
        const u = t / 8;
        poly.push([(1 - u) ** 2 * cur[0] + 2 * u * (1 - u) * k[0] + u * u * e[0], (1 - u) ** 2 * cur[1] + 2 * u * (1 - u) * k[1] + u * u * e[1]]);
      }
      cur = e;
    } else if (c === 'A') {
      const r = num();
      num();
      num();
      const la = num();
      const sw = num();
      const e = [num(), num()];
      flush();
      const m = arcMid(cur[0], cur[1], r, !!la, !!sw, e[0], e[1]);
      out.push(`(arc (start ${pt(...cur)}) (mid ${pt(...m)}) (end ${pt(...e)}) (stroke (width 0) (type default)) (fill (type none)))`);
      cur = e;
      poly = [cur];
    } else i++;
  }
  flush();
  return out;
}

const FONT = '(effects (font (size 1.27 1.27)))';
const HIDE = '(effects (font (size 1.27 1.27)) hide)';

/** Sembol gövdesi (birim): çizimler + uçlar; dönüş r sembole gömülür */
function unitBody(s, r, pins) {
  const pt = (x, y) => {
    const [a, b] = rot(x, y, r);
    return `${n(a * G)} ${n(-b * G)}`;
  };
  const L = [];
  for (const d of s.lines || []) L.push(...pathItems(d, pt, false));
  for (const d of s.fills || []) L.push(...pathItems(d, pt, true));
  for (const [cx, cy, rr, filled] of s.circles || []) L.push(`(circle (center ${pt(cx, cy)}) (radius ${n(rr * G)}) (stroke (width 0) (type default)) (fill (type ${filled ? 'outline' : 'none'})))`);
  for (const [x, y, str, size] of s.texts || []) L.push(`(text ${q(str)} (at ${pt(x, y - 0.3)} 0) (effects (font (size ${n(size * 0.13)} ${n(size * 0.13)}))))`);
  for (const p of pins) {
    // uç çizgisi sembolün kendi çiziminde olduğundan KiCad ucu sıfır uzunlukludur
    const [dx, dy] = R2D[p.d] || [-1, 0];
    const [ex, ey] = rot(dx, dy, r);
    const ang = ex < 0 ? 0 : ex > 0 ? 180 : ey < 0 ? 270 : 90;
    L.push(`(pin passive line (at ${pt(p.x, p.y)} ${ang}) (length 0) (name ${q(p.name || p.num)} ${FONT}) (number ${q(p.num)} ${FONT}))`);
  }
  return L;
}

/**
 * Şemayı KiCad biçiminde üretir.
 * @returns {string} .kicad_sch içeriği
 */
export function kicadSch(circuit, { title = 'Arcyra', std = 'iec', date = '' } = {}) {
  const m = layoutSchematic(circuit, { std });
  const id = uuids();
  const root = id();
  // sayfa: en küçük A boyu
  const [bx0, by0, bx1, by1] = Array.isArray(m.bbox) ? m.bbox : [m.bbox.x0, m.bbox.y0, m.bbox.x1, m.bbox.y1];
  const W = (bx1 - bx0) * G + 40;
  const H = (by1 - by0) * G + 60;
  const [paper] = [['A4', 297, 210], ['A3', 420, 297], ['A2', 594, 420], ['A1', 841, 594], ['A0', 1189, 841]].find(([, w, h]) => W <= w && H <= h) || ['A0'];
  const ox = Math.ceil(20 / G) - Math.floor(bx0);
  const oy = Math.ceil(20 / G) - Math.floor(by0);
  const at = (x, y) => `${n((x + ox) * G)} ${n((y + oy) * G)}`;

  const libs = new Map(); // parça → { name, units: [{ body }] }
  const inst = [];
  const spot = new Map(); // nokta → ağ
  for (const it of m.items) {
    const c = circuit.getComponent(it.id);
    const def = getPart(c.type);
    const key = it.id;
    if (!libs.has(key)) libs.set(key, { name: `Arcyra:${c.type}_${it.id}`, ref: String(c.label || c.id).replace(/\s+/g, '_'), val: '', desc: def.name, units: [] });
    const lib = libs.get(key);
    if (it.val && !lib.val) lib.val = it.val;
    const u = lib.units.length + 1;
    // bağlantısız iki uç aynı noktaya denk gelirse KiCad bunları birleştirir: ikincisi yazılmaz
    const free = it.sym.pins.filter((p, i) => {
      const [x, y] = rot(p.x, p.y, it.r);
      const k = `${n(it.x + x)},${n(it.y + y)}`;
      const dup = spot.has(k) && (it.pins[i]?.net == null || spot.get(k) == null);
      if (!spot.has(k)) spot.set(k, it.pins[i]?.net ?? null);
      return !dup;
    });
    const pins = free.map((p, i) => ({ ...p, num: String(p.t + 1), name: p.name || circuit.terminalName?.(c, p.t) || String(p.t + 1), i }));
    lib.units.push(unitBody(it.sym, it.r, pins));
    inst.push({ it, lib, u, pins });
  }
  const refs = kicadRefs(circuit);
  for (const [cid, l] of libs) {
    const r = refs.get(cid);
    // kullanıcının verdiği serbest ad (ör. "R yük") değer alanında korunur
    if (r !== l.ref) l.val = [l.ref.replace(/_/g, ' '), l.val].filter(Boolean).join(' · ');
    l.ref = r;
  }

  const powers = new Map(); // `${net}:${r}` → sembol
  const flags = [];
  for (const f of m.flags) {
    const key = `${f.net}:${f.r}`;
    if (!powers.has(key)) powers.set(key, { name: `Arcyra:PWR_${f.net.replace(/[^A-Za-z0-9]/g, '_')}_${f.r}_${powers.size}`, net: f.net, body: unitBody(f.sym, f.r, []) });
    flags.push({ f, p: powers.get(key) });
  }

  const O = [];
  O.push('(kicad_sch (version 20230121) (generator arcyra)', `  (uuid ${root})`, `  (paper ${q(paper)})`);
  O.push(`  (title_block (title ${q(title)})${date ? ` (date ${q(date)})` : ''} (comment 1 "Arcyra ile oluşturuldu"))`);
  O.push('  (lib_symbols');
  for (const l of libs.values()) {
    const base = l.name.split(':')[1];
    O.push(`    (symbol ${q(l.name)} (pin_numbers hide) (pin_names hide) (in_bom yes) (on_board yes)`);
    O.push(`      (property "Reference" ${q(l.ref.replace(/\d+$/, '') || 'U')} (at 0 0 0) ${FONT})`, `      (property "Value" ${q(l.val || l.desc)} (at 0 0 0) ${FONT})`, `      (property "Footprint" "" (at 0 0 0) ${HIDE})`, `      (property "Datasheet" "" (at 0 0 0) ${HIDE})`);
    l.units.forEach((b, i) => O.push(`      (symbol ${q(`${base}_${i + 1}_1`)}`, ...b.map((x) => `        ${x}`), '      )'));
    O.push('    )');
  }
  for (const p of powers.values()) {
    const base = p.name.split(':')[1];
    O.push(`    (symbol ${q(p.name)} (power) (pin_numbers hide) (pin_names (offset 0) hide) (in_bom no) (on_board yes)`);
    O.push(`      (property "Reference" "#PWR" (at 0 0 0) ${HIDE})`, `      (property "Value" ${q(p.net)} (at 0 0 0) ${FONT})`, `      (property "Footprint" "" (at 0 0 0) ${HIDE})`, `      (property "Datasheet" "" (at 0 0 0) ${HIDE})`);
    O.push(`      (symbol ${q(`${base}_1_1`)}`, ...p.body.map((x) => `        ${x}`), `        (pin power_in line (at 0 0 90) (length 0) hide (name ${q(p.net)} ${FONT}) (number "1" ${FONT}))`, '      )', '    )');
  }
  O.push('  )');

  // KiCad'de tel ortasına değen uç bağlı sayılmaz: teller, aynı ağın uç/köşe noktalarında bölünür; ≥ 3 kolda düğüm
  const K = (x, y) => `${n(x)},${n(y)}`;
  const ptsOf = new Map(); // ağ → noktalar
  const addPt = (net, x, y) => {
    if (!ptsOf.has(net)) ptsOf.set(net, new Map());
    ptsOf.get(net).set(K(x, y), [x, y]);
  };
  const arms = new Map();
  const arm = (x, y, net) => {
    const k = K(x, y);
    if (!arms.has(k)) arms.set(k, { x, y, n: 0, net });
    arms.get(k).n++;
  };
  for (const it of m.items)
    for (const p of it.pins || []) {
      const [x, y] = rot(p.x, p.y, it.r);
      addPt(p.net, it.x + x, it.y + y);
      arm(it.x + x, it.y + y, p.net);
    }
  for (const f of m.flags) addPt(f.net, f.x, f.y), arm(f.x, f.y, f.net);
  for (const l of m.labels) addPt(l.net, l.x, l.y);
  for (const w of m.wires) for (const [x, y] of w.pts) addPt(w.net, x, y);
  const done = new Set();
  for (const w of m.wires)
    for (let i = 0; i + 1 < w.pts.length; i++) {
      const [a, b] = [w.pts[i], w.pts[i + 1]];
      const on = [...ptsOf.get(w.net).values()].filter(([x, y]) => {
        const cross = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
        return Math.abs(cross) < 1e-6 && x >= Math.min(a[0], b[0]) - 1e-6 && x <= Math.max(a[0], b[0]) + 1e-6 && y >= Math.min(a[1], b[1]) - 1e-6 && y <= Math.max(a[1], b[1]) + 1e-6;
      });
      on.sort((p, r) => (p[0] - r[0]) * Math.sign(b[0] - a[0] || 1) + (p[1] - r[1]) * Math.sign(b[1] - a[1] || 1));
      for (let k = 0; k + 1 < on.length; k++) {
        const key = [K(...on[k]), K(...on[k + 1])].sort().join('|');
        if (done.has(key)) continue;
        done.add(key);
        arm(...on[k], w.net);
        arm(...on[k + 1], w.net);
        O.push(`  (wire (pts (xy ${at(...on[k])}) (xy ${at(...on[k + 1])})) (stroke (width 0) (type default)) (uuid ${id()}))`);
      }
    }
  for (const g of arms.values()) if (g.n >= 3) O.push(`  (junction (at ${at(g.x, g.y)}) (diameter 0) (color 0 0 0 0) (uuid ${id()}))`);
  for (const [x, y] of m.nc) O.push(`  (no_connect (at ${at(x, y)}) (uuid ${id()}))`);
  for (const l of m.labels) {
    const a = { R: 0, L: 180, U: 90, D: 270 }[l.d] ?? 0;
    O.push(`  (global_label ${q(l.net)} (shape passive) (at ${at(l.x, l.y)} ${a}) (effects (font (size 1.27 1.27)) (justify ${l.d === 'L' || l.d === 'D' ? 'right' : 'left'})) (uuid ${id()}))`);
  }

  const syms = [];
  for (const { it, lib, u, pins } of inst) {
    const b = it.sym.box;
    const c1 = rot(b[0], b[1], it.r);
    const c2 = rot(b[2], b[3], it.r);
    const top = Math.min(c1[1], c2[1]);
    const right = Math.max(c1[0], c2[0]);
    const vert = Math.abs(c2[1] - c1[1]) > Math.abs(c2[0] - c1[0]);
    const pr = vert ? [it.x + right + 0.4, it.y - 0.4, 'left'] : [it.x, it.y + top - 1.3, ''];
    const pv = vert ? [it.x + right + 0.4, it.y + 0.6, 'left'] : [it.x, it.y + top - 0.4, ''];
    const eff = (j, hide) => `(effects (font (size 1.27 1.27))${j ? ` (justify ${j})` : ''}${hide ? ' hide' : ''})`;
    const sid = id();
    O.push(`  (symbol (lib_id ${q(lib.name)}) (at ${at(it.x, it.y)} 0) (unit ${u}) (in_bom yes) (on_board yes) (dnp no) (uuid ${sid})`);
    O.push(`    (property "Reference" ${q(lib.ref)} (at ${at(pr[0], pr[1])} 0) ${eff(pr[2])})`, `    (property "Value" ${q(lib.val || lib.desc)} (at ${at(pv[0], pv[1])} 0) ${eff(pv[2], it.power || !it.val)})`);
    O.push(`    (property "Footprint" "" (at ${at(it.x, it.y)} 0) ${HIDE})`, `    (property "Datasheet" "" (at ${at(it.x, it.y)} 0) ${HIDE})`);
    for (const p of pins) O.push(`    (pin ${q(p.num)} (uuid ${id()}))`);
    O.push(`    (instances (project "arcyra" (path "/${root}" (reference ${q(lib.ref)}) (unit ${u}))))`, '  )');
    syms.push(sid);
  }
  flags.forEach(({ f, p }, i) => {
    const r = `#PWR${String(i + 1).padStart(3, '0')}`;
    const [tx, ty] = rot(0, f.kind === 'gnd' ? 2.6 : -2.2, f.r);
    O.push(`  (symbol (lib_id ${q(p.name)}) (at ${at(f.x, f.y)} 0) (unit 1) (in_bom no) (on_board yes) (dnp no) (uuid ${id()})`);
    O.push(`    (property "Reference" ${q(r)} (at ${at(f.x, f.y)} 0) ${HIDE})`, `    (property "Value" ${q(f.net)} (at ${at(f.x + tx, f.y + ty)} 0) ${FONT})`, `    (property "Footprint" "" (at ${at(f.x, f.y)} 0) ${HIDE})`, `    (property "Datasheet" "" (at ${at(f.x, f.y)} 0) ${HIDE})`);
    O.push(`    (pin "1" (uuid ${id()}))`, `    (instances (project "arcyra" (path "/${root}" (reference ${q(r)}) (unit 1))))`, '  )');
  });
  O.push('  (sheet_instances (path "/" (page "1")))', ')', '');
  return O.join('\n');
}

// ---------------------------------------------------------------- kart

/** PCB tasarımını KiCad biçiminde üretir. @returns {string} .kicad_pcb içeriği */
export function kicadPcb(design, { title = 'Arcyra', refs = null } = {}) {
  const id = uuids();
  const OX = 40;
  const OY = 40;
  const X = (v) => n(v + OX);
  const Y = (v) => n(v + OY);
  const used = new Set();
  for (const p of design.parts) for (const pin of p.pins) if (pin.net) used.add(pin.net);
  for (const t of [...design.tracks, ...design.vias]) if (t.net) used.add(t.net);
  const names = [...used].sort((a, b) => (a === 'GND' ? -1 : b === 'GND' ? 1 : a < b ? -1 : 1));
  const no = new Map(names.map((s, i) => [s, i + 1]));
  const net = (s) => (no.has(s) ? ` (net ${no.get(s)} ${q(s)})` : '');
  const O = ['(kicad_pcb (version 20221018) (generator arcyra)', '  (general (thickness 1.6))', '  (paper "A4")', `  (title_block (title ${q(title)}))`];
  O.push('  (layers (0 "F.Cu" signal) (31 "B.Cu" signal) (36 "B.SilkS" user "B.Silkscreen") (37 "F.SilkS" user "F.Silkscreen") (38 "B.Mask" user) (39 "F.Mask" user) (44 "Edge.Cuts" user) (46 "B.CrtYd" user "B.Courtyard") (47 "F.CrtYd" user "F.Courtyard") (48 "B.Fab" user) (49 "F.Fab" user))');
  O.push('  (setup (pad_to_mask_clearance 0.05))', '  (net 0 "")');
  for (const s of names) O.push(`  (net ${no.get(s)} ${q(s)})`);
  for (const p of design.parts) {
    const def = getPart(p.type);
    // KiCad açısı saat yönünün tersine artar; bizde rot saat yönünde 90°'lik adım
    const a0 = xform({ x: 0, y: 0, rot: p.rot | 0 }, 1, 0);
    const ang = Math.round((Math.atan2(-a0.y, a0.x) * 180) / Math.PI + 360) % 360;
    O.push(`  (footprint ${q(`Arcyra:${p.type}`)} (layer "F.Cu") (tstamp ${id()}) (at ${X(p.x)} ${Y(p.y)}${ang ? ` ${ang}` : ''}) (descr ${q(def.name)}) (attr through_hole)`);
    O.push(`    (fp_text reference ${q(refs?.get(p.id) || p.ref)} (at ${n(p.fp.label.x)} ${n(p.fp.label.y)} ${ang}) (layer "F.SilkS") (effects (font (size 1 1) (thickness 0.15))) (tstamp ${id()}))`);
    O.push(`    (fp_text value ${q(def.name)} (at 0 0 ${ang}) (layer "F.Fab") hide (effects (font (size 1 1) (thickness 0.15))) (tstamp ${id()}))`);
    for (const [x1, y1, x2, y2] of p.fp.silk) O.push(`    (fp_line (start ${n(x1)} ${n(y1)}) (end ${n(x2)} ${n(y2)}) (stroke (width 0.15) (type solid)) (layer "F.SilkS") (tstamp ${id()}))`);
    const c = p.fp.court;
    O.push(`    (fp_rect (start ${n(c.x0)} ${n(c.y0)}) (end ${n(c.x1)} ${n(c.y1)}) (stroke (width 0.05) (type solid)) (fill none) (layer "F.CrtYd") (tstamp ${id()}))`);
    for (const d of p.fp.pads) O.push(`    (pad ${q(d.t + 1)} thru_hole ${d.shape === 'rect' ? 'rect' : 'circle'} (at ${n(d.x)} ${n(d.y)}${ang ? ` ${ang}` : ''}) (size ${n(d.size)} ${n(d.size)}) (drill ${n(d.drill)}) (layers "*.Cu" "*.Mask")${net(p.pins[d.t]?.net)} (tstamp ${id()}))`);
    O.push('  )');
  }
  O.push(`  (gr_rect (start ${X(0)} ${Y(0)}) (end ${X(design.board.w)} ${Y(design.board.h)}) (stroke (width 0.1) (type default)) (fill none) (layer "Edge.Cuts") (tstamp ${id()}))`);
  for (const t of design.tracks)
    for (let i = 0; i + 1 < t.pts.length; i++) {
      const [a, b] = [t.pts[i], t.pts[i + 1]];
      if (a[0] === b[0] && a[1] === b[1]) continue;
      O.push(`  (segment (start ${X(a[0])} ${Y(a[1])}) (end ${X(b[0])} ${Y(b[1])}) (width ${n(t.w)}) (layer "${t.layer === 'B' ? 'B.Cu' : 'F.Cu'}") (net ${no.get(t.net) || 0}) (tstamp ${id()}))`);
    }
  for (const v of design.vias) O.push(`  (via (at ${X(v.x)} ${Y(v.y)}) (size ${n(v.size ?? RULES.via)}) (drill ${n(v.drill ?? RULES.viaDrill)}) (layers "F.Cu" "B.Cu") (net ${no.get(v.net) || 0}) (tstamp ${id()}))`);
  O.push(')', '');
  return O.join('\n');
}

const kicadPro = (name) =>
  JSON.stringify(
    {
      board: { design_settings: { rules: { min_clearance: 0.2, min_track_width: 0.2, min_via_diameter: 0.6, min_through_hole_diameter: 0.3, min_copper_edge_clearance: 0.3 } } },
      meta: { filename: `${name}.kicad_pro`, version: 1 },
      net_settings: { classes: [{ name: 'Default', clearance: RULES.clearance - 0.01, track_width: RULES.track, via_diameter: RULES.via, via_drill: RULES.viaDrill, wire_width: 6, bus_width: 12, line_style: 0 }], meta: { version: 3 } },
      schematic: { meta: { version: 1 } },
      sheets: [],
      text_variables: {},
    },
    null,
    2,
  );

/** KiCad projesi tek ZIP: .kicad_pro + .kicad_sch (+ tasarım varsa .kicad_pcb) */
export function kicadZip(circuit, design, { name = 'devre', title, std } = {}) {
  const files = [
    { name: `${name}/${name}.kicad_pro`, data: kicadPro(name) },
    { name: `${name}/${name}.kicad_sch`, data: kicadSch(circuit, { title: title || name, std }).replaceAll('(project "arcyra"', `(project ${q(name)}`) },
  ];
  if (design?.parts?.length) files.push({ name: `${name}/${name}.kicad_pcb`, data: kicadPcb(design, { title: title || name, refs: kicadRefs(circuit) }) });
  return makeZip(files);
}

/** Dizgi (pick and place) CSV'si: KiCad/JLCPCB başlıkları, mm, y yukarı */
export function placementCsv(design) {
  const e = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const rows = design.parts.map((p) => [e(p.ref), e(getPart(p.type).name), e(p.fp.kind), n(p.x), n(design.board.h - p.y), ((4 - (p.rot | 0)) % 4) * 90, 'Top'].join(','));
  return ['Designator,Val,Package,Mid X,Mid Y,Rotation,Layer', ...rows, ''].join('\r\n');
}
