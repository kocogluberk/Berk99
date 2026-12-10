// Otomatik şema düzeni: devrenin bağlantı listesinden (netlist) semboller, yerleşim, dik açılı kablolar,
// güç sembolleri, ağ etiketleri ve çakışmasız yazılar üretir. Sonuç saf veridir (DOM yok); render.js çizer.
// Birimler ızgara adımı G'dir (100 mil). Parçaların 3B'deki yeri yalnızca başlangıç sırası için kullanılır.
import { getPart } from '../parts/index.js';
import { pcbNetlist } from '../pcb/netlist.js';
import { componentValueText } from '../format.js';
import { symbolsFor, groundSymbol, supplySymbol, hasDecoration, shortTitle } from './symbols.js';

const SKIP = new Set(['junction', 'note', 'ground']);
const include = (c) => !SKIP.has(c.type) && !getPart(c.type).breadboard;

/** Yazı ölçüleri (px; G = 10 px). Eş aralıklı yazı: karakter genişliği ≈ 0,6 × boyut. */
export const FONT = { ref: 9, val: 8, pin: 6.5, pname: 7, label: 7.5, tag: 7 };
const CW = 0.06; // G / px karakter genişliği katsayısı
const textW = (s, size) => String(s).length * size * CW;
const textH = (size) => size * 0.115;

// ------------------------------------------------------------------ geometri yardımcıları
const rot = (x, y, r) => (r === 0 ? [x, y] : r === 1 ? [-y, x] : r === 2 ? [-x, -y] : [y, -x]);
const ROTD = { L: ['L', 'U', 'R', 'D'], U: ['U', 'R', 'D', 'L'], R: ['R', 'D', 'L', 'U'], D: ['D', 'L', 'U', 'R'] };
const rotD = (d, r) => ROTD[d][r];
const key = (x, y) => `${x},${y}`;
const rotBox = (b, r) => {
  const ps = [rot(b[0], b[1], r), rot(b[2], b[3], r)];
  return [Math.min(ps[0][0], ps[1][0]), Math.min(ps[0][1], ps[1][1]), Math.max(ps[0][0], ps[1][0]), Math.max(ps[0][1], ps[1][1])];
};
const overlap = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const inflate = (b, mx, my = mx) => [b[0] - mx, b[1] - my, b[2] + mx, b[3] + my];
const union = (a, b) => (a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b.slice());

const isPowerName = (n) => n === 'GND' || /^(\+|VCC|VIN|VBUS|VDD)/.test(n);

/** Bir parçanın şema ağ listesi: uçların ağ adları (kart pinine giden ağ, pin adını alır). */
export function schematicNetlist(circuit) {
  const nl = pcbNetlist(circuit, { include });
  // anlamlı ağ adları: kart pini (D4, A0, GPIO5), yoksa N1 …
  const rename = new Map();
  for (const p of nl.parts) {
    const def = getPart(p.type);
    if (!def.board) continue;
    for (const pin of p.pins) {
      if (!pin.net || !/^N\d+$/.test(pin.net) || rename.has(pin.net)) continue;
      const nm = String(pin.name).replace(/\s.*/, '');
      if (/^(D\d+|A\d+|GP\d+|GPIO\d+|\d+|TX|RX|SDA|SCL|MOSI|MISO|SCK)$/i.test(nm)) rename.set(pin.net, /^\d+$/.test(nm) ? `D${nm}` : nm);
    }
  }
  const used = new Set(nl.nets.map((n) => n.name));
  for (const [from, to] of rename) {
    let nm = to;
    for (let i = 2; used.has(nm); i++) nm = `${to}_${i}`;
    used.add(nm);
    rename.set(from, nm);
  }
  const rn = (n) => (n && rename.has(n) ? rename.get(n) : n);
  for (const p of nl.parts) for (const pin of p.pins) pin.net = rn(pin.net);
  for (const n of nl.nets) n.name = rn(n.name);
  return nl;
}

// ------------------------------------------------------------------ öğeler (sembol örnekleri)
const TITLED = new Set(['box', 'board', 'opamp', 'gate', 'tri']);
function makeItems(circuit, nl, std) {
  const items = [];
  // önce kart dışı parçalar (kart uçlarının sırası bunların uç konumlarına göre belirlenir)
  const order = [...nl.parts.filter((p) => !getPart(p.comp.type).board), ...nl.parts.filter((p) => getPart(p.comp.type).board)];
  const rankOf = (net) => {
    if (!net) return 1e9;
    let best = 1e9;
    items.forEach((it, k) => {
      if (it.power) return;
      for (const q of it.pins) if (q.net === net) best = Math.min(best, k * 1000 + q.y * 10 + q.x * 0.01);
    });
    return best;
  };
  for (const p of order) {
    const c = p.comp;
    const def = getPart(c.type);
    const terms = circuit.terminalsOf(c);
    // kartlarda aynı ağa giden ikinci uç (ör. A4 = SDA, üç GND) gizlenir: kartın içinden zaten bağlıdır
    const seen = new Set();
    const dup = new Set();
    if (def.board)
      p.pins.forEach((q) => {
        if (!q.net) return;
        if (seen.has(q.net)) dup.add(q.t);
        seen.add(q.net);
      });
    // kartın yalnız kendi uçları arasında kalan ağ (başka parçaya gitmiyor): bağlantısız say
    const lonely = (net) => !nl.parts.some((q) => q !== p && q.pins.some((x) => x.net === net));
    const netOf = (t) => {
      const net = p.pins[t]?.net ?? null;
      if (!net || dup.has(t)) return null;
      if (def.board && net !== 'GND' && lonely(net)) return null;
      return net;
    };
    const syms = symbolsFor(c, terms, std, (t) => netOf(t) != null, def.board ? (t) => rankOf(netOf(t)) : null);
    const ctr = terms.reduce((a, q) => [a[0] + q.x / terms.length, a[1] + q.z / terms.length], [0, 0]);
    const v = componentValueText(c);
    syms.forEach((s, ui) => {
      const pins = s.sym.pins.filter((q) => q.t >= 0 && !(q.opt && netOf(q.t) == null)).map((q) => ({ ...q, net: netOf(q.t) }));
      items.push({
        key: `${c.id}${s.unit}`,
        id: c.id,
        type: c.type,
        ref: `${c.label || c.id}${s.unit}`,
        val: ui === 0 && !s.power ? v || (s.sym.title || TITLED.has(s.sym.kind) ? shortTitle(def) : '') : '',
        sym: s.sym,
        pins,
        power: !!s.power,
        r: 0,
        x: ctr[0] * 3 + ui * 9,
        y: ctr[1] * 3 + (s.power ? 6 : 0),
        home: [ctr[0] * 3 + ui * 9, ctr[1] * 3 + (s.power ? 6 : 0)],
        dirHint: terms.length === 2 ? [terms[1].x - terms[0].x, terms[1].z - terms[0].z] : null,
      });
    });
  }
  // özgün sıra korunur (yerleşim kararlılığı)
  const pos = new Map(nl.parts.map((p, i) => [p.comp.id, i]));
  return items.map((it, i) => [it, i]).sort((a, b) => pos.get(a[0].id) - pos.get(b[0].id) || a[1] - b[1]).map((a) => a[0]);
}

/** Öğenin döndürülmüş uçları (dünya koordinatı) */
const pinsOf = (it, r = it.r, x = it.x, y = it.y) =>
  it.pins.map((p) => {
    const [px, py] = rot(p.x, p.y, r);
    return { ...p, wx: px + x, wy: py + y, wd: rotD(p.d, r) };
  });

/**
 * Güç bayrağı geometrisi (dünya). Toprak her zaman aşağı, besleme yukarı bakar; yatay uçta önce yana sonra
 * aşağı/yukarı kısa bir dirsek yapılır.
 */
export function flagGeom(p, kind, net, sibs = null) {
  const { wx: x, wy: y, wd: d } = p;
  const [dx, dy] = DV[d];
  const pts = [[x, y]];
  let sx = x + dx;
  let sy = y + dy;
  pts.push([sx, sy]);
  // yatay uçta dirsek komşu ucun önünü kesecekse sembol uç yönünde (yatık) çizilir
  if ((d === 'L' || d === 'R') && sibs) {
    const s = kind === 'vcc' ? -1 : 1;
    const blocks = sibs.some((q) => q !== p && q.net && q.wd === d && q.wx === x && (q.wy - y) * s > 0 && (q.wy - y) * s <= 3);
    if (blocks) {
      const base = kind === 'vcc' ? 'U' : 'D';
      const r = [0, 1, 2, 3].find((k) => rotD(base, k) === d);
      const sb = kind === 'gnd' ? [-0.6, 0, 0.6, 1.4] : [-0.6, -1.4, 0.6, 0];
      const rb = rotBox(sb, r);
      const box = [rb[0] + sx, rb[1] + sy, rb[2] + sx, rb[3] + sy];
      let tbox = null;
      if (kind !== 'gnd') {
        const w = textW(net, FONT.label);
        const h = textH(FONT.label);
        tbox = d === 'L' ? [sx - 1.7 - w, sy - h / 2, sx - 1.7, sy + h / 2] : [sx + 1.7, sy - h / 2, sx + 1.7 + w, sy + h / 2];
      }
      return { pts, sx, sy, r, box: tbox ? union(box, tbox) : box, sbox: box, tbox, compact: true };
    }
  }
  let r = 0;
  if (kind === 'gnd' || kind === 'vee') {
    if (d === 'L' || d === 'R') pts.push([sx, ++sy]);
    r = d === 'U' ? 2 : 0;
  } else {
    if (d === 'L' || d === 'R') pts.push([sx, --sy]);
    r = d === 'D' ? 2 : 0;
  }
  const down = r === 0 ? kind !== 'vcc' : kind === 'vcc';
  let box;
  let tbox = null;
  if (kind === 'gnd') box = down ? [sx - 1.2, sy, sx + 1.2, sy + 2] : [sx - 1.2, sy - 2, sx + 1.2, sy];
  else {
    const w = textW(net, FONT.label);
    const h = textH(FONT.label);
    if (kind === 'vcc') {
      box = down ? [sx - 1, sy, sx + 1, sy + 1.3] : [sx - 1, sy - 1.3, sx + 1, sy];
      tbox = down ? [sx - w / 2, sy + 1.5, sx + w / 2, sy + 1.5 + h] : [sx - w / 2, sy - 1.5 - h, sx + w / 2, sy - 1.5];
    } else {
      box = down ? [sx - 1, sy, sx + 1, sy + 2] : [sx - 1, sy - 2, sx + 1, sy];
      tbox = down ? [sx - w / 2, sy + 2.2, sx + w / 2, sy + 2.2 + h] : [sx - w / 2, sy - 2.2 - h, sx + w / 2, sy - 2.2];
    }
  }
  return { pts, sx, sy, r, box: tbox ? union(box, tbox) : box, sbox: box, tbox };
}

// ------------------------------------------------------------------ ana işlev

/**
 * @param {import('../circuit.js').Circuit} circuit
 * @param {{std?: 'iec'|'ansi'}} o
 */
export function layoutSchematic(circuit, { std = 'iec' } = {}) {
  const nl = schematicNetlist(circuit);
  const items = makeItems(circuit, nl, std);
  const notes = circuit.components.filter((c) => c.type === 'note' && String(c.props.text || '').trim()).map((c) => String(c.props.text).trim());
  if (!items.length) return { items: [], wires: [], dots: [], labels: [], flags: [], texts: [], nc: [], tags: [], bbox: null, nets: nl.nets, notes, std, failed: [] };

  // ağ başına uç sayısı ve güç bayrağı kararı
  const netPins = new Map();
  for (const it of items) for (const p of it.pins) if (p.net) netPins.set(p.net, (netPins.get(p.net) || 0) + 1);
  const mainCount = items.filter((i) => !i.power).length;
  const flagged = new Set();
  const onBox = new Set();
  for (const it of items) if (it.sym.kind === 'box' || it.sym.kind === 'board') for (const p of it.pins) if (p.net) onBox.add(p.net);
  for (const [n, k] of netPins) if (isPowerName(n) && (k >= 3 || mainCount >= 4 || k === 1 || onBox.has(n))) flagged.add(n);
  for (const it of items) for (const p of it.pins) p.flag = p.net && flagged.has(p.net) ? (p.net === 'GND' ? 'gnd' : /^-|−/.test(p.net) ? 'vee' : 'vcc') : null;
  // tek uçlu kalan (başka ucu gizli) sinyal ağları: etiketle
  // birkaç aralık denemesi: en az etiketle (kablo yönlendirilemeyen ağ) ve en derli toplu sonuç seçilir
  const init = items.map((it) => ({ x: it.x, y: it.y, r: it.r }));
  let best = null;
  for (const extra of [0, 2, 4, 7, 10]) {
    items.forEach((it, i) => Object.assign(it, init[i], { fixed: false }));
    SPACE = extra;
    initialRotation(items);
    place(items);
    improve(items);
    const routed = route(items, nl, std);
    let bb = null;
    for (const it of items) bb = union(bb, extBox(it));
    const score = routed.conflicts * 60 + routed.labels.length * 12 + routed.crossings * 2 + (bb[2] - bb[0]) * (bb[3] - bb[1]) * 0.01;
    if (!best || score < best.score) best = { score, routed, pos: items.map((it) => ({ x: it.x, y: it.y, r: it.r, fixed: it.fixed })) };
    if (!routed.labels.length && routed.crossings === 0) break;
    if (!routed.conflicts && extra >= 2 && routed.labels.length && routed.labels.length === best.routed.labels.length && best.routed === routed) break;
  }
  SPACE = 0;
  items.forEach((it, i) => Object.assign(it, best.pos[i]));
  const routed = best.routed;
  const texts = placeTexts(items, routed);
  const tags = placeTags(routed, texts, items);
  let bbox = null;
  for (const it of items) bbox = union(bbox, extBox(it));
  for (const w of routed.wires) for (const [x, y] of w.pts) bbox = union(bbox, [x, y, x, y]);
  for (const t of texts) bbox = union(bbox, t.box);
  for (const l of routed.labels) bbox = union(bbox, l.box);
  for (const t of tags) bbox = union(bbox, t.box);
  return { items, wires: routed.wires, dots: routed.dots, labels: routed.labels, flags: routed.flags, nc: routed.nc, texts, tags, bbox, nets: nl.nets, notes, std, failed: routed.failed };
}

const worldBox = (it, b = it.sym.box, r = it.r, x = it.x, y = it.y) => {
  const rb = rotBox(b, r);
  return [rb[0] + x, rb[1] + y, rb[2] + x, rb[3] + y];
};
/** Sembol + güç bayrakları kapsama kutusu (dünya) */
const extBox = (it, r = it.r, x = it.x, y = it.y) => {
  let b = worldBox(it, it.sym.box, r, x, y);
  {
    const ps = pinsOf(it, r, x, y);
    for (const p of ps) if (p.flag) b = union(b, flagGeom(p, p.flag, p.net, ps).box);
  }
  return b;
};

// ------------------------------------------------------------------ yön ve yerleşim
const ROTATABLE = new Set(['two', 'tri']);
const ANCHOR = new Set(['box', 'board', 'opamp', 'gate']);
function initialRotation(items) {
  for (const it of items) {
    if (!ROTATABLE.has(it.sym.kind)) continue;
    if (it.dirHint) {
      const [dx, dz] = it.dirHint;
      it.r = Math.abs(dz) > Math.abs(dx) * 1.2 ? (dz > 0 ? 1 : 3) : dx >= 0 ? 0 : 2;
    }
    // güç bayraklı uçlar: toprak aşağı, besleme yukarı bakacak yönü tercih et
    let best = it.r;
    let bestS = -1;
    for (const r of [it.r, 0, 1, 2, 3]) {
      let s = 0;
      for (const p of it.pins) {
        const d = rotD(p.d, r);
        if (p.flag === 'gnd' && d === 'D') s += 2;
        if (p.flag === 'vcc' && d === 'U') s += 2;
        if (p.flag && (d === 'L' || d === 'R')) s -= 1;
      }
      if (s > bestS) (bestS = s), (best = r);
    }
    it.r = best;
  }
}

// yerleşim kutusu: kapsama + yazılar için pay
const MARGIN = 1.5;
let SPACE = 0; // deneme başına ek aralık
const placeBox = (it, r = it.r, x = it.x, y = it.y) => inflate(placeBox0(it, r, x, y), SPACE / 2);
const placeBox0 = (it, r, x, y) => {
  const b = extBox(it, r, x, y);
  const s = worldBox(it, it.sym.box, r, x, y);
  const vertical = (it.sym.kind === 'two' || it.sym.kind === 'tri') && s[3] - s[1] > s[2] - s[0];
  const lw = Math.max(textW(it.ref, FONT.ref), textW(it.val, FONT.val)) + 0.6;
  // yazı payı: yatay ikili sembolde üstte, dikeyde sağda; kutularda üstte ve altta
  if (it.sym.kind === 'two' || it.sym.kind === 'tri') return vertical ? [b[0] - 1, b[1], Math.max(b[2], s[2] + lw) + 1, b[3]] : [b[0], Math.min(b[1], s[1] - 2.4), b[2], b[3] + 0.5];
  return [b[0] - MARGIN, b[1] - MARGIN - 1.2, b[2] + MARGIN, b[3] + MARGIN + 1.2];
};

/** Sinyal ağları: [öğe, uç] grupları (güç bayrakları hariç) */
function netGroups(items) {
  const g = new Map();
  items.forEach((it, i) =>
    it.pins.forEach((p, k) => {
      if (!p.net || p.flag) return;
      if (!g.has(p.net)) g.set(p.net, []);
      g.get(p.net).push([i, k]);
    }),
  );
  return g;
}

// İki uçlu sembolde giriş ucunu istenen yöne çeviren dönüş
const faceRot = (p, want) => [0, 1, 2, 3].find((r) => rotD(p.d, r) === want);

/**
 * Kümeler: entegre/kart (çapa) ve uçlarına zincir hâlinde bağlı iki uçlu parçalar (direnç → LED → GND).
 * Zincirler ucun hizasında, sütunlar hâlinde dizilir; geri kalanlar tek başına küme olur.
 */
function buildClusters(items, groups) {
  const used = new Set();
  const clusters = [];
  const netList = (net) => groups.get(net) || [];
  const other = (net, i) => {
    const l = netList(net);
    if (l.length !== 2) return null;
    const o = l.find(([j]) => j !== i);
    return o || null;
  };
  // büyükten küçüğe çapalar
  const anchors = items.map((it, i) => i).filter((i) => ANCHOR.has(items[i].sym.kind) || items[i].power);
  anchors.sort((a, b) => boxArea(items[b].sym.box) - boxArea(items[a].sym.box) || a - b);
  for (const ai of anchors) used.add(ai);
  for (const ai of anchors) {
    const A = items[ai];
    A.x = 0;
    A.y = 0;
    A.r = 0;
    const members = [ai];
    const ab = worldBox(A);
    const sides = { L: [], R: [], U: [], D: [] };
    pinsOf(A).forEach((p) => {
      if (!p.net || p.flag) return;
      const chain = [];
      let cur = other(p.net, ai);
      let entryNet = p.net;
      while (cur) {
        const [j, k] = cur;
        const B = items[j];
        if (used.has(j) || B.sym.kind !== 'two' || chain.length >= 4) break;
        const exitP = B.pins.find((_, kk) => kk !== k);
        chain.push({ j, entry: k, exit: B.pins.indexOf(exitP) });
        used.add(j);
        if (!exitP?.net || exitP.flag) break;
        entryNet = exitP.net;
        cur = other(entryNet, j);
      }
      if (chain.length) sides[p.wd].push({ p, chain });
    });
    for (const d of ['L', 'R', 'U', 'D']) {
      const list = sides[d];
      if (!list.length) continue;
      const horizSide = d === 'L' || d === 'R';
      const sgn = d === 'L' || d === 'U' ? -1 : 1;
      if (list.length === 1) {
        // tek zincir: ucun doğrultusunda düz devam
        const { p, chain } = list[0];
        let ex = p.wx + DV[d][0] * 2;
        let ey = p.wy + DV[d][1] * 2;
        for (const c of chain) {
          const B = items[c.j];
          const ep = B.pins[c.entry];
          B.r = faceRot(ep, OPP[d]);
          const [lx, ly] = rot(ep.x, ep.y, B.r);
          B.x = ex - lx;
          B.y = ey - ly;
          const xp = pinsOf(B)[c.exit];
          ex = xp.wx + DV[d][0];
          ey = xp.wy + DV[d][1];
          members.push(c.j);
        }
        continue;
      }
      // çok zincir: yan yana sütunlar (yatay kenarda) ya da satırlar (dikey kenarda)
      list.sort((a, b) => (horizSide ? a.p.wy - b.p.wy : a.p.wx - b.p.wx));
      const flow = horizSide ? 'D' : 'R'; // zincirlerin ilerleme yönü
      const step = horizSide ? 7 : 4;
      list.forEach(({ p, chain }, idx) => {
        const col = horizSide ? list.length - 1 - idx : idx;
        // sütun konumu çapanın kenarından uzaklaşır
        // kartta uçların önü ağ etiketlerine ayrılır: ilk sütun etiket payı kadar uzakta başlar
        const gap = A.sym.kind === 'board' ? 6 : 3;
        const base = horizSide ? (sgn > 0 ? ab[2] : ab[0]) + sgn * (gap + col * step) : (sgn > 0 ? ab[3] : ab[1]) + sgn * (gap + col * step);
        let ex = horizSide ? Math.round(base) : p.wx + 2;
        let ey = horizSide ? p.wy + 2 : Math.round(base);
        for (const c of chain) {
          const B = items[c.j];
          const ep = B.pins[c.entry];
          B.r = faceRot(ep, OPP[flow]);
          const [lx, ly] = rot(ep.x, ep.y, B.r);
          B.x = ex - lx;
          B.y = ey - ly;
          const xp = pinsOf(B)[c.exit];
          ex = xp.wx + DV[flow][0];
          ey = xp.wy + DV[flow][1];
          members.push(c.j);
        }
      });
    }
    clusters.push({ members, fixed: true });
  }
  items.forEach((it, i) => !used.has(i) && clusters.push({ members: [i], fixed: false }));
  return clusters;
}

function place(items) {
  const groups = netGroups(items);
  const clusters = buildClusters(items, groups);
  // küme içi göreli konumlar; tek öğeli kümelerde 3B sırası başlangıç
  for (const c of clusters) {
    if (c.members.length === 1 && !c.fixed) {
      const it = items[c.members[0]];
      c.x = it.x;
      c.y = it.y;
      it.x = 0;
      it.y = 0;
    } else {
      c.x = 0;
      c.y = 0;
    }
    c.box = c.members.reduce((b, i) => union(b, placeBox(items[i])), null);
    c.local = c.members.map((i) => pinsOf(items[i]));
  }
  // 3B konumlarından başlangıç (çapalı kümeler: çapanın 3B yeri)
  const n = clusters.length;
  const P = clusters.map((c) => {
    const it = items[c.members[0]];
    return c.fixed ? [it.x0 ?? 0, it.y0 ?? 0] : [c.x, c.y];
  });
  items.forEach((it) => {
    it.cl = null;
  });
  clusters.forEach((c, ci) => c.members.forEach((i, k) => (items[i].cl = [ci, k])));
  // çapa kümelerinin başlangıcı: üyelerin 3B konum ortalaması
  clusters.forEach((c, ci) => {
    if (!c.fixed) return;
    const ps = c.members.map((i) => items[i].home);
    P[ci] = ps[0] || [0, 0];
  });
  const area = clusters.reduce((a, c) => a + boxArea(c.box), 0);
  const cx = P.reduce((a, p) => a + p[0], 0) / n;
  const cy = P.reduce((a, p) => a + p[1], 0) / n;
  const spread = Math.max(1, Math.sqrt(P.reduce((a, p) => a + (p[0] - cx) ** 2 + (p[1] - cy) ** 2, 0) / n));
  const want = Math.sqrt(area) * 0.5 + 3;
  for (const p of P) (p[0] = ((p[0] - cx) / spread) * want), (p[1] = ((p[1] - cy) / spread) * want * 0.7);
  const glist = [...groups.values()].filter((l) => l.length > 1);
  for (let iter = 0; iter < 260; iter++) {
    const F = clusters.map(() => [0, 0]);
    const ka = iter < 200 ? 0.05 : 0.01;
    for (const g of glist) {
      const pts = g.map(([i, k]) => {
        const [ci, m] = items[i].cl;
        const lp = clusters[ci].local[m][k];
        // uç yerine ucun 3 birim önündeki nokta çekilir: karşılıklı uçlar birbirine dönük yerleşir
        const [dx, dy] = DV[lp.wd];
        return [ci, P[ci][0] + lp.wx + dx * 3, P[ci][1] + lp.wy + dy * 3];
      });
      if (new Set(pts.map((q) => q[0])).size < 2) continue;
      const mx = pts.reduce((a, q) => a + q[1], 0) / pts.length;
      const my = pts.reduce((a, q) => a + q[2], 0) / pts.length;
      const w = 1 / Math.sqrt(g.length - 1);
      for (const [ci, x, y] of pts) (F[ci][0] += (mx - x) * ka * w), (F[ci][1] += (my - y) * ka * w);
    }
    for (let i = 0; i < n; i++) {
      const a = clusters[i].box;
      for (let j = i + 1; j < n; j++) {
        const b = clusters[j].box;
        const ox = Math.min(a[2] + P[i][0], b[2] + P[j][0]) - Math.max(a[0] + P[i][0], b[0] + P[j][0]);
        const oy = Math.min(a[3] + P[i][1], b[3] + P[j][1]) - Math.max(a[1] + P[i][1], b[1] + P[j][1]);
        if (ox <= 0 || oy <= 0) continue;
        const ci = [P[i][0] + (a[0] + a[2]) / 2, P[i][1] + (a[1] + a[3]) / 2];
        const cj = [P[j][0] + (b[0] + b[2]) / 2, P[j][1] + (b[1] + b[3]) / 2];
        // büyük kümeler daha az kımıldar
        const wi = boxArea(b) / (boxArea(a) + boxArea(b));
        const wj = 1 - wi;
        if (ox < oy) {
          const s = (ci[0] < cj[0] || (ci[0] === cj[0] && i < j) ? -1 : 1) * ox;
          F[i][0] += s * wi;
          F[j][0] -= s * wj;
        } else {
          const s = (ci[1] < cj[1] || (ci[1] === cj[1] && i < j) ? -1 : 1) * oy;
          F[i][1] += s * wi;
          F[j][1] -= s * wj;
        }
      }
    }
    // zayıf merkez çekimi: hiçbir sinyal ağıyla bağlı olmayan kümeler (pil, dekuplaj kondansatörü) uzağa savrulmasın
    {
      const mx = P.reduce((a, p) => a + p[0], 0) / n;
      const my = P.reduce((a, p) => a + p[1], 0) / n;
      for (let i = 0; i < n; i++) (F[i][0] += (mx - P[i][0]) * 0.01), (F[i][1] += (my - P[i][1]) * 0.01);
    }
    for (let i = 0; i < n; i++) {
      P[i][0] += Math.max(-3, Math.min(3, F[i][0]));
      P[i][1] += Math.max(-3, Math.min(3, F[i][1]));
    }
  }
  // ızgaraya oturt: büyükler önce, çakışırsa en yakın boş yere (sarmal arama)
  const order = clusters.map((_, i) => i).sort((a, b) => boxArea(clusters[b].box) - boxArea(clusters[a].box) || a - b);
  const placed = [];
  for (const ci of order) {
    const c = clusters[ci];
    const bx = Math.round(P[ci][0]);
    const by = Math.round(P[ci][1]);
    let done = false;
    for (let rad = 0; rad < 300 && !done; rad++) {
      for (const [dx, dy] of ring(rad)) {
        const x = bx + dx;
        const y = by + dy;
        const b = [c.box[0] + x, c.box[1] + y, c.box[2] + x, c.box[3] + y];
        if (placed.some((q) => overlap(b, q) > 0)) continue;
        for (const i of c.members) {
          items[i].x += x;
          items[i].y += y;
          items[i].fixed = c.fixed;
        }
        placed.push(b);
        done = true;
        break;
      }
    }
  }
}
const boxArea = (b) => (b[2] - b[0]) * (b[3] - b[1]);
function ring(r) {
  if (r === 0) return [[0, 0]];
  const out = [];
  for (let i = -r; i <= r; i++) out.push([i, -r], [i, r]);
  for (let i = -r + 1; i <= r - 1; i++) out.push([-r, i], [r, i]);
  return out.sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) - (Math.abs(b[0]) + Math.abs(b[1])));
}

/** Yerel iyileştirme: döndürme ve küçük kaydırmalarla kablo boyu, kıvrım ve hizalamayı azalt. */
function improve(items) {
  const groups = netGroups(items);
  const world = items.map((it) => pinsOf(it));
  const cost = (i, r, x, y) => {
    const it = items[i];
    const ps = pinsOf(it, r, x, y);
    let c = 0;
    ps.forEach((p) => {
      if (p.flag) {
        if (p.flag === 'gnd' && p.wd !== 'D') c += p.wd === 'U' ? 12 : 1;
        if (p.flag === 'vcc' && p.wd !== 'U') c += p.wd === 'D' ? 12 : 1;
        return;
      }
      const g = p.net && groups.get(p.net);
      if (!g) return;
      let best = Infinity;
      for (const [j, kk] of g) {
        if (j === i) continue;
        const q = world[j][kk];
        const dx = q.wx - p.wx;
        const dy = q.wy - p.wy;
        let d = Math.abs(dx) + Math.abs(dy) + (dx && dy ? 2.5 : 0);
        // uç yönü: hedef ucun arkasında kalıyorsa ek kıvrım
        const [ux, uy] = DV[p.wd];
        if (dx * ux + dy * uy < 0) d += 3;
        best = Math.min(best, d);
      }
      if (best < Infinity) c += best;
    });
    // ışık okları aşağı bakmasın
    if (hasDecoration(it.type) && r === 2) c += 1.5;
    return c;
  };
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    const boxes = items.map((it) => placeBox(it));
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.fixed) continue;
      const others = boxes.filter((_, j) => j !== i);
      let best = [cost(i, it.r, it.x, it.y), it.r, it.x, it.y];
      const rots = ROTATABLE.has(it.sym.kind) ? [0, 1, 2, 3] : [it.r];
      const span = 4;
      for (const r of rots)
        for (let dx = -span; dx <= span; dx++)
          for (let dy = -span; dy <= span; dy++) {
            const x = it.x + dx;
            const y = it.y + dy;
            const c = cost(i, r, x, y) + (Math.abs(dx) + Math.abs(dy)) * 0.05 + (r !== it.r ? 0.2 : 0);
            if (c >= best[0] - 0.01) continue;
            const b = placeBox(it, r, x, y);
            if (others.some((q) => overlap(b, q) > 0)) continue;
            best = [c, r, x, y];
          }
      if (best[1] !== it.r || best[2] !== it.x || best[3] !== it.y) {
        [, it.r, it.x, it.y] = best;
        world[i] = pinsOf(it);
        boxes[i] = placeBox(it);
        moved = true;
      }
    }
    if (!moved) break;
  }
}


class Heap {
  constructor() {
    this.a = [];
  }
  push(n) {
    const a = this.a;
    a.push(n);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].f <= n.f) break;
      a[i] = a[p];
      i = p;
    }
    a[i] = n;
  }
  pop() {
    const a = this.a;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= a.length) break;
        const c = l + 1 < a.length && a[l + 1].f < a[l].f ? l + 1 : l;
        if (a[c].f >= last.f) break;
        a[i] = a[c];
        i = c;
      }
      a[i] = last;
    }
    return top;
  }
  get size() {
    return this.a.length;
  }
}
const DV = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
const OPP = { L: 'R', R: 'L', U: 'D', D: 'U' };
const DIRS = ['L', 'R', 'U', 'D'];
const ek = (x, y, x2, y2) => (x < x2 || (x === x2 && y < y2) ? `${x},${y}|${x2},${y2}` : `${x2},${y2}|${x},${y}`);

function route(items, nl, std) {
  const blocked = new Set();
  const pinAt = new Map(); // nokta → {net, d}
  const all = items.map((it) => pinsOf(it));
  let bounds = null;
  items.forEach((it, i) => {
    const b = worldBox(it);
    bounds = union(bounds, worldBox(it, it.ext));
    for (let x = Math.ceil(b[0]); x <= Math.floor(b[2]); x++) for (let y = Math.ceil(b[1]); y <= Math.floor(b[3]); y++) blocked.add(key(x, y));
    for (const p of all[i]) pinAt.set(key(p.wx, p.wy), { net: p.net, d: p.wd, item: i });
  });
  for (const k of pinAt.keys()) blocked.delete(k);
  bounds = inflate(bounds, 8);
  // kart uçlarının önü: olası ağ etiketi için ayrılır (başka ağın kablosu buradan geçmez)
  const reserved = new Map();
  items.forEach((it, i) => {
    for (const p of all[i]) {
      if (!p.net || p.flag) continue;
      const [dx, dy] = DV[p.wd];
      // her ucun hemen önü kendi ağına (etiket saplaması için); kart uçlarında etiketin tamamı
      const len = it.sym.kind === 'board' ? Math.ceil(textW(p.net, FONT.label) + 2.4) : 1;
      for (let j = 1; j <= len; j++) {
        const kk = key(p.wx + dx * j, p.wy + dy * j);
        if (!reserved.has(kk)) reserved.set(kk, p.net);
      }
    }
  });

  const edges = new Map(); // "x,y|x2,y2" → net
  const nodeNets = new Map(); // nokta → Map(net → Set(dir))
  const addEdge = (x, y, x2, y2, net) => {
    edges.set(ek(x, y, x2, y2), net);
    const d = x2 > x ? 'R' : x2 < x ? 'L' : y2 > y ? 'D' : 'U';
    for (const [px, py, dd] of [
      [x, y, d],
      [x2, y2, OPP[d]],
    ]) {
      const k = key(px, py);
      if (!nodeNets.has(k)) nodeNets.set(k, new Map());
      const m = nodeNets.get(k);
      if (!m.has(net)) m.set(net, new Set());
      m.get(net).add(dd);
    }
  };
  const g0 = { crossings: 0, conflicts: 0 };
  const wires = [];
  const labels = [];
  const flags = [];
  const nc = [];
  const failed = [];

  // güç bayrakları: uçtan kısa saplama (+ dirsek) + sembol
  items.forEach((it, i) =>
    all[i].forEach((p) => {
      if (!p.flag) return;
      const fg = flagGeom(p, p.flag, p.net, all[i]);
      for (let k = 1; k < fg.pts.length; k++) addEdge(fg.pts[k - 1][0], fg.pts[k - 1][1], fg.pts[k][0], fg.pts[k][1], p.net);
      wires.push({ net: p.net, pts: fg.pts });
      const s = p.flag === 'gnd' ? groundSymbol(std, false, fg.compact ? 0.55 : 1) : supplySymbol(p.flag === 'vee', fg.compact ? 0.55 : 1);
      for (const [x, y] of fg.pts.slice(1)) blocked.add(key(x, y));
      const box = fg.box;
      for (let x = Math.ceil(box[0]); x <= Math.floor(box[2]); x++) for (let y = Math.ceil(box[1]); y <= Math.floor(box[3]); y++) blocked.add(key(x, y));
      flags.push({ net: p.net, kind: p.flag, x: fg.sx, y: fg.sy, r: fg.r, sym: s, box, tbox: fg.tbox });
    }),
  );
  // bağlantısız entegre uçları: × işareti
  items.forEach((it, i) => all[i].forEach((p) => !p.net && (it.sym.kind === 'box' || it.sym.kind === 'gate' || it.sym.kind === 'opamp' || it.sym.kind === 'pwr') && nc.push([p.wx, p.wy])));

  // yönlendirilecek ağlar: küçük ve kısa olanlar önce
  const nets = new Map();
  items.forEach((it, i) =>
    all[i].forEach((p) => {
      if (!p.net || p.flag) return;
      if (!nets.has(p.net)) nets.set(p.net, []);
      nets.get(p.net).push(p);
    }),
  );
  const span = (ps) => {
    const xs = ps.map((p) => p.wx);
    const ys = ps.map((p) => p.wy);
    return Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys);
  };
  const order = [...nets.entries()].filter(([, ps]) => ps.length > 1).sort((a, b) => a[1].length - b[1].length || span(a[1]) - span(b[1]) || a[0].localeCompare(b[0]));

  const labelled = new Set();
  const addLabel = (p, net) => {
    const [dx, dy] = DV[p.wd];
    const w = textW(net, FONT.label) + 1.2;
    const h = 0.9; // bir ızgara adımından az: alt alta uçların etiketleri çakışmaz
    const boxAt = (ex, ey) => (p.wd === 'R' ? [ex, ey - h / 2, ex + w, ey + h / 2] : p.wd === 'L' ? [ex - w, ey - h / 2, ex, ey + h / 2] : p.wd === 'U' ? [ex - h / 2, ey - w, ex + h / 2, ey] : [ex - h / 2, ey, ex + h / 2, ey + w]);
    // saplama boyu: etiket başka kabloya, etikete ya da uca binmeyecek ilk uzunluk
    const stubFree = (k) => {
      for (let j = 1; j <= k; j++) {
        const kk = key(p.wx + dx * j, p.wy + dy * j);
        if (blocked.has(kk) || pinAt.has(kk) || nodeNets.has(kk)) return false;
      }
      return true;
    };
    const free = (k) => {
      if (!stubFree(k)) return false;
      const b = boxAt(p.wx + dx * k, p.wy + dy * k);
      for (let x = Math.ceil(b[0]); x <= Math.floor(b[2]); x++)
        for (let y = Math.ceil(b[1] - 0.01); y <= Math.floor(b[3] + 0.01); y++) {
          const kk = key(x, y);
          if (blocked.has(kk) || pinAt.has(kk) || nodeNets.has(kk)) return false;
        }
      return !labels.some((l) => overlap(l.box, b) > 0);
    };
    let k = 1;
    while (k < 6 && !free(k)) k++;
    if (k === 6) {
      // yazı başka bir şeye değebilir ama saplama asla başka ağa değmemeli (yanlış bağlantı görünür)
      g0.conflicts++;
      k = 1;
      while (k < 12 && !stubFree(k)) k++;
      if (k === 12) k = 1;
    }
    const ex = p.wx + dx * k;
    const ey = p.wy + dy * k;
    for (let j = 1; j <= k; j++) addEdge(p.wx + dx * (j - 1), p.wy + dy * (j - 1), p.wx + dx * j, p.wy + dy * j, net);
    wires.push({ net, pts: [[p.wx, p.wy], [ex, ey]] });
    const box = boxAt(ex, ey);
    for (let x = Math.ceil(box[0]); x <= Math.floor(box[2]); x++) for (let y = Math.ceil(box[1]); y <= Math.floor(box[3]); y++) if (!(x === ex && y === ey)) blocked.add(key(x, y));
    labels.push({ net, x: ex, y: ey, d: p.wd, box, text: net });
  };

  for (const [net, ps] of order) {
    const tree = new Set();
    const treePins = new Map(); // nokta → uç (çıplak uç: varış yönü kısıtlı)
    // başlangıç: ağın ağırlık merkezine en yakın uç
    const cx = ps.reduce((a, p) => a + p.wx, 0) / ps.length;
    const cy = ps.reduce((a, p) => a + p.wy, 0) / ps.length;
    const rest = ps.slice().sort((a, b) => Math.abs(a.wx - cx) + Math.abs(a.wy - cy) - (Math.abs(b.wx - cx) + Math.abs(b.wy - cy)));
    const first = rest.shift();
    tree.add(key(first.wx, first.wy));
    const treePts = [[first.wx, first.wy]];
    treePins.set(key(first.wx, first.wy), first);
    let useLabels = false;
    const boardNet = ps.some((q) => items[pinAt.get(key(q.wx, q.wy))?.item]?.sym.kind === 'board');
    while (rest.length) {
      // ağaca en yakın uç
      let bi = 0;
      let bd = Infinity;
      rest.forEach((p, i) => {
        for (const [x, y] of treePts) {
          const d = Math.abs(x - p.wx) + Math.abs(y - p.wy);
          if (d < bd) (bd = d), (bi = i);
        }
      });
      const p = rest.splice(bi, 1)[0];
      const path = useLabels ? null : astar(p, net, tree, treePts, treePins, { blocked, pinAt, edges, nodeNets, bounds, reserved, stat: g0, maxG: (boardNet ? 2 : 4) * bd + 30 });
      // mikrodenetleyici kartının uzun bağlantıları dolambaçlı kablo yerine ağ etiketiyle (mühendislik çizim alışkanlığı)
      const lim = boardNet ? bd + 8 : 3 * bd + 20;
      if (!path || path.length - 1 > lim || (boardNet && bends(path) > 2)) {
        // uzun dolambaç ya da yol yok: ağ etiketi (iki tarafa da)
        if (!labelled.has(net)) {
          labelled.add(net);
          const anchor = treePins.get(key(first.wx, first.wy)) && tree.size === 1 ? first : first;
          if (!anchorHasLabel(labels, anchor, net)) addLabel(anchor, net);
        }
        addLabel(p, net);
        if (!path) failed.push(net);
        continue;
      }
      for (let i = 1; i < path.length; i++) addEdge(path[i - 1][0], path[i - 1][1], path[i][0], path[i][1], net);
      for (const [x, y] of path) if (!tree.has(key(x, y))) tree.add(key(x, y)), treePts.push([x, y]);
      treePins.set(key(p.wx, p.wy), p);
      wires.push({ net, pts: simplify(path) });
    }
  }

  // bağlantı noktaları: üç ve daha çok kol (uç da bir kol sayılır)
  const dots = [];
  for (const [k, m] of nodeNets) {
    for (const [net, ds] of m) {
      const pinHere = pinAt.get(k);
      const deg = ds.size + (pinHere && pinHere.net === net ? 1 : 0);
      if (deg >= 3) {
        const [x, y] = k.split(',').map(Number);
        dots.push([x, y]);
      }
    }
  }
  return { wires, labels, flags, nc, dots, failed, edges, nodeNets, crossings: g0.crossings, conflicts: g0.conflicts };
}
const anchorHasLabel = (labels, p, net) => labels.some((l) => l.net === net && Math.abs(l.x - p.wx) + Math.abs(l.y - p.wy) <= 1);

function astar(src, net, tree, treePts, treePins, g) {
  const { blocked, pinAt, edges, nodeNets, bounds, reserved, stat, maxG = Infinity } = g;
  const goals = treePts;
  const h = (x, y) => {
    let m = Infinity;
    for (const [gx, gy] of goals) {
      const d = Math.abs(gx - x) + Math.abs(gy - y);
      if (d < m) m = d;
    }
    return m;
  };
  const open = new Heap();
  const best = new Map();
  const start = { x: src.wx, y: src.wy, d: src.wd, g: 0, f: h(src.wx, src.wy), prev: null, forced: true };
  open.push(start);
  let expanded = 0;
  const otherNetAt = (k) => {
    const m = nodeNets.get(k);
    if (!m) return null;
    for (const [n, ds] of m) if (n !== net) return ds;
    return null;
  };
  while (open.size && expanded < 12000) {
    const cur = open.pop();
    const ck = `${cur.x},${cur.y},${cur.d}`;
    if (best.has(ck) && best.get(ck) < cur.g) continue;
    expanded++;
    const curKey = key(cur.x, cur.y);
    if (cur.prev && tree.has(curKey)) {
      // ağaca varış: çıplak uca yalnız ucun yönünden girilir; üç kollu noktaya dördüncü kol eklenmez
      const tp = treePins.get(curKey);
      const m = nodeNets.get(curKey)?.get(net);
      const deg = (m ? m.size : 0) + (pinAt.get(curKey)?.net === net ? 1 : 0);
      const okPin = !tp || (m && m.size) || cur.d === OPP[tp.wd];
      if (okPin && deg < 3) {
        const out = [];
        for (let n = cur; n; n = n.prev) {
          out.push([n.x, n.y]);
          if (n.prev && otherNetAt(key(n.x, n.y))) stat.crossings++;
        }
        return out.reverse();
      }
    }
    const crossing = cur.prev && otherNetAt(curKey);
    for (const d of DIRS) {
      if (cur.forced && d !== cur.d) continue;
      if (crossing && d !== cur.d) continue; // başka ağın üstünden geçerken dönülmez
      if (cur.prev && d === OPP[cur.d]) continue;
      const [dx, dy] = DV[d];
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < bounds[0] || nx > bounds[2] || ny < bounds[1] || ny > bounds[3]) continue;
      const nk = key(nx, ny);
      const pa = pinAt.get(nk);
      if (pa && pa.net !== net) continue;
      if (pa && pa.net === net && !tree.has(nk)) continue; // ağın henüz bağlanmamış başka ucu: üstünden geçme
      if (blocked.has(nk) && !(pa && pa.net === net)) continue;
      const rv = reserved.get(nk);
      if (rv && rv !== net) continue;
      if (edges.has(ek(cur.x, cur.y, nx, ny))) continue;
      const od = otherNetAt(nk);
      let step = 1;
      if (od) {
        // dik geçiş: karşı ağ bu noktadan düz geçmeli (köşe/uç değil) ve aynı eksende olmamalı
        const horiz = d === 'L' || d === 'R';
        const straight = horiz ? od.has('U') && od.has('D') && od.size === 2 : od.has('L') && od.has('R') && od.size === 2;
        if (!straight) continue;
        step += 4;
      }
      if (cur.prev && d !== cur.d) step += 2;
      const ng = cur.g + step;
      if (ng + h(nx, ny) > maxG) continue; // zaten reddedilecek dolambaç
      const sk = `${nx},${ny},${d}`;
      if (best.has(sk) && best.get(sk) <= ng) continue;
      best.set(sk, ng);
      open.push({ x: nx, y: ny, d, g: ng, f: ng + h(nx, ny), prev: cur, forced: false });
    }
  }
  return null;
}

const bends = (path) => simplify(path).length - 2;

function simplify(path) {
  const out = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, ay] = out[out.length - 1];
    const [bx, by] = path[i];
    const [cx, cy] = path[i + 1];
    if ((ax === bx && bx === cx) || (ay === by && by === cy)) continue;
    out.push(path[i]);
  }
  out.push(path[path.length - 1]);
  return out;
}

// ------------------------------------------------------------------ yazı yerleşimi (çakışmasız)
function placeTexts(items, routed) {
  const obst = [];
  for (const it of items) {
    if (!it.sym.body) {
      obst.push({ b: inflate(worldBox(it, it.sym.box), 0.1), w: 30 });
      continue;
    }
    // gövdeli sembol: gövde + her uç çizgisi ayrı engel (uçların arası boş kalır)
    obst.push({ b: inflate(worldBox(it, it.sym.body), 0.1), w: 30 });
    for (const p of pinsOf(it)) {
      const [dx, dy] = DV[p.wd];
      const ex = p.wx - dx * 2;
      const ey = p.wy - dy * 2;
      obst.push({ b: [Math.min(p.wx, ex) - 0.2, Math.min(p.wy, ey) - 0.2, Math.max(p.wx, ex) + 0.2, Math.max(p.wy, ey) + 0.2], w: 30 });
    }
  }
  for (const w of routed.wires)
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, ay] = w.pts[i - 1];
      const [bx, by] = w.pts[i];
      obst.push({ b: [Math.min(ax, bx) - 0.15, Math.min(ay, by) - 0.15, Math.max(ax, bx) + 0.15, Math.max(ay, by) + 0.15], w: 8 });
    }
  for (const l of routed.labels) obst.push({ b: l.box, w: 30 });
  for (const f of routed.flags) obst.push({ b: f.box, w: 30 });
  for (const [x, y] of routed.nc) obst.push({ b: [x - 0.5, y - 0.5, x + 0.5, y + 0.5], w: 10 });
  // uç numaraları: kutu sembollerde uç çizgisinin üstünde (yerleşik; engel olarak sayılır)
  const texts = [];
  for (const it of items) {
    for (const p of pinsOf(it)) {
      if (!p.num || it.sym.kind === 'two') continue;
      const w = textW(p.num, FONT.pin);
      const h = textH(FONT.pin);
      const horiz = p.wd === 'L' || p.wd === 'R';
      const [dx, dy] = DV[p.wd];
      const stub = it.sym.kind === 'tri' ? 1 : 1;
      let box;
      if (horiz) {
        const cx = p.wx - dx * stub;
        box = [cx - w / 2, p.wy - h - 0.1, cx + w / 2, p.wy - 0.1];
      } else {
        const cy = p.wy - dy * stub;
        box = [p.wx + 0.2, cy - h / 2, p.wx + 0.2 + w, cy + h / 2];
      }
      texts.push({ id: it.id, kind: 'pin', str: p.num, size: FONT.pin, box, anchor: 'start' });
      obst.push({ b: box, w: 10 });
    }
  }
  for (const it of items) {
    const lines = [
      { str: it.ref, size: FONT.ref, cls: 'ref' },
      ...(it.val ? [{ str: it.val, size: FONT.val, cls: 'val' }] : []),
    ];
    const w = Math.max(...lines.map((l) => textW(l.str, l.size)));
    const lh = lines.map((l) => textH(l.size) + 0.15);
    const h = lh.reduce((a, b) => a + b, 0);
    const b = worldBox(it, it.sym.body || it.sym.box);
    const cands = [];
    const gap = 0.35;
    const cxm = (b[0] + b[2]) / 2;
    const cym = (b[1] + b[3]) / 2;
    const add = (x0, y0, pref) => cands.push({ box: [x0, y0, x0 + w, y0 + h], pref });
    const vertical = it.sym.kind === 'two' && (it.r === 1 || it.r === 3);
    if (it.sym.kind === 'box' || it.sym.kind === 'board') {
      // kutu: gövdenin üst sol köşesinin üstü (KiCad/Altium alışkanlığı), sonra alt sol
      add(b[0], b[1] - gap - h, 0);
      add(b[2] - w, b[1] - gap - h, 0.3);
      add(b[0], b[3] + gap, 0.5);
      add(b[2] - w, b[3] + gap, 0.7);
    }
    if (vertical) {
      add(b[2] + gap, cym - h / 2, 0);
      add(b[0] - gap - w, cym - h / 2, 0.5);
    } else {
      add(cxm - w / 2, b[1] - gap - h, 0);
      add(cxm - w / 2, b[3] + gap, 0.6);
      add(b[2] + gap, cym - h / 2, 0.8);
      add(b[0] - gap - w, cym - h / 2, 1);
    }
    add(b[2] + gap, b[1] - gap - h, 1.2);
    add(b[0] - gap - w, b[1] - gap - h, 1.3);
    add(b[2] + gap, b[3] + gap, 1.4);
    add(b[0] - gap - w, b[3] + gap, 1.5);
    // gerekirse uzaklaş
    for (const s of [1.2, 2.4, 3.6]) {
      add(cxm - w / 2, b[1] - gap - h - s, 2 + s);
      add(cxm - w / 2, b[3] + gap + s, 2.2 + s);
      add(b[2] + gap + s, cym - h / 2, 2.4 + s);
      add(b[0] - gap - w - s, cym - h / 2, 2.6 + s);
    }
    let best = null;
    for (const c of cands) {
      let s = c.pref;
      for (const o of obst) s += overlap(c.box, o.b) * o.w * 10;
      if (!best || s < best.s) best = { ...c, s };
    }
    let y = best.box[1];
    lines.forEach((l, i) => {
      const lb = [best.box[0], y, best.box[0] + textW(l.str, l.size), y + lh[i]];
      texts.push({ id: it.id, kind: l.cls, str: l.str, size: l.size, box: lb, anchor: 'start' });
      y += lh[i];
    });
    obst.push({ b: best.box, w: 40 });
  }
  routed.obst = obst;
  return texts;
}

/** Canlı gerilim etiketleri için yer: ağın en uzun yatay parçasının üstü (çakışmayan aday). */
function placeTags(routed, texts, items) {
  const obst = routed.obst.slice();
  for (const t of texts) obst.push({ b: t.box, w: 40 });
  const firstPin = new Map();
  for (const it of items) for (const p of it.pins) if (p.net && !firstPin.has(p.net)) firstPin.set(p.net, { id: it.id, t: p.t });
  const segs = new Map();
  for (const w of routed.wires) {
    if (w.net === 'GND') continue;
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, ay] = w.pts[i - 1];
      const [bx, by] = w.pts[i];
      const len = Math.abs(bx - ax) + Math.abs(by - ay);
      const cur = segs.get(w.net);
      if (!cur || len > cur.len) segs.set(w.net, { ax, ay, bx, by, len });
    }
  }
  const tags = [];
  const wv = textW('−12,34 V', FONT.tag);
  const hv = textH(FONT.tag);
  for (const [net, s] of segs) {
    const fp = firstPin.get(net);
    if (!fp) continue;
    const mx = (s.ax + s.bx) / 2;
    const my = (s.ay + s.by) / 2;
    const horiz = s.ay === s.by;
    const cands = horiz
      ? [[mx - wv / 2, my - hv - 0.2], [mx - wv / 2, my + 0.2], [Math.min(s.ax, s.bx) + 0.3, my - hv - 0.2], [Math.max(s.ax, s.bx) - wv - 0.3, my - hv - 0.2]]
      : [[mx + 0.3, my - hv / 2], [mx - wv - 0.3, my - hv / 2], [mx + 0.3, Math.min(s.ay, s.by) + 0.3]];
    let best = null;
    for (const [x, y] of cands) {
      const box = [x, y, x + wv, y + hv];
      let sc = 0;
      for (const o of obst) sc += overlap(box, o.b) * o.w;
      if (!best || sc < best.sc) best = { box, sc };
    }
    if (best.sc > 2) continue;
    obst.push({ b: best.box, w: 40 });
    tags.push({ net, box: best.box, id: fp.id, t: fp.t });
  }
  return tags;
}
