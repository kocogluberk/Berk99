// Şema modelini (layout.js) SVG'ye çevirir: semboller, kablolar, güç sembolleri, ağ etiketleri, yazılar,
// çerçeve (bölge işaretli) ve antet. Hem ekranda hem dışa aktarmada (SVG/PDF) aynı çıktı kullanılır.
import { FONT } from './layout.js';

export const G = 10; // px / ızgara adımı (100 mil)
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const n = (v) => Math.round(v * 100) / 100;
const rot = (x, y, r) => (r === 0 ? [x, y] : r === 1 ? [-y, x] : r === 2 ? [-x, -y] : [y, -x]);

/** Sembol yolunu döndür + taşı + ölçekle (yalnız mutlak M L Q A Z komutları) */
export function xformPath(d, r, ox, oy) {
  const tok = d.match(/[MLQAZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
  let out = '';
  let i = 0;
  const pt = () => {
    const x = Number(tok[i++]);
    const y = Number(tok[i++]);
    const [a, b] = rot(x, y, r);
    return `${n((a + ox) * G)} ${n((b + oy) * G)}`;
  };
  while (i < tok.length) {
    const c = tok[i++];
    if (c === 'M' || c === 'L') out += `${c}${pt()} `;
    else if (c === 'Q') out += `Q${pt()} ${pt()} `;
    else if (c === 'A') {
      const rx = Number(tok[i++]);
      const ry = Number(tok[i++]);
      const xr = tok[i++];
      const la = tok[i++];
      const sw = tok[i++];
      out += `A${n(rx * G)} ${n(ry * G)} ${xr} ${la} ${sw} ${pt()} `;
    } else if (c === 'Z' || c === 'z') out += 'Z ';
    else i++; // beklenmeyen: atla
  }
  return out.trim();
}

function symbolSVG(s, r, x, y, cls = '') {
  let o = '';
  const lines = s.lines.filter((l) => !(s.dashed || []).includes(l));
  if (lines.length) o += `<path class="s-line" d="${lines.map((l) => xformPath(l, r, x, y)).join(' ')}"/>`;
  for (const l of s.dashed || []) o += `<path class="s-dash" d="${xformPath(l, r, x, y)}"/>`;
  if (s.fills.length) o += `<path class="s-fill" d="${s.fills.map((l) => xformPath(l, r, x, y)).join(' ')}"/>`;
  for (const [cx, cy, rr, filled] of s.circles) {
    const [a, b] = rot(cx, cy, r);
    o += `<circle class="${filled ? 's-fill' : 's-line'}" cx="${n((a + x) * G)}" cy="${n((b + y) * G)}" r="${n(rr * G)}"/>`;
  }
  for (const [tx, ty, str, size, anchor, tc] of s.texts) {
    // yazı dik kalır: konum döner, yazı dönmez; yatay hizalama dönüşe göre ayarlanır
    const [a, b] = rot(tx, ty - 0.3, r);
    const anc = r === 2 && anchor !== 'middle' ? (anchor === 'start' ? 'end' : 'start') : anchor;
    o += `<text class="s-txt ${tc || ''}" x="${n((a + x) * G)}" y="${n((b + y + 0.3) * G)}" font-size="${size}" text-anchor="${anc}">${esc(str)}</text>`;
  }
  return o;
}

/**
 * @param {ReturnType<import('./layout.js').layoutSchematic>} m
 * @param {{selected?: string|null, sheet?: object|null, voltages?: boolean, hiNet?: string|null}} o
 */
export function renderSchematic(m, o = {}) {
  let out = '';
  if (o.sheet) out += sheetSVG(o.sheet);
  if (o.grid && o.sheet) out += `<rect class="s-grid" x="${o.sheet.x0 * G}" y="${o.sheet.y0 * G}" width="${o.sheet.w * G}" height="${o.sheet.h * G}" fill="url(#sgrid)"/>`;
  // kablolar
  const byNet = new Map();
  for (const w of m.wires) {
    if (!byNet.has(w.net)) byNet.set(w.net, []);
    byNet.get(w.net).push(`M${w.pts.map(([x, y]) => `${n(x * G)} ${n(y * G)}`).join(' L')}`);
  }
  for (const [net, ds] of byNet) out += `<path class="s-wire${o.hiNet === net ? ' hi' : ''}" data-net="${esc(net)}" d="${ds.join(' ')}"/>`;
  for (const [x, y] of m.dots) out += `<circle class="s-dot" cx="${x * G}" cy="${y * G}" r="2.6"/>`;
  for (const [x, y] of m.nc) out += `<path class="s-nc" d="M${x * G - 3} ${y * G - 3} L${x * G + 3} ${y * G + 3} M${x * G - 3} ${y * G + 3} L${x * G + 3} ${y * G - 3}"/>`;
  // güç sembolleri
  for (const f of m.flags) {
    out += `<g class="s-flag" data-net="${esc(f.net)}">${symbolSVG(f.sym, f.r, f.x, f.y)}`;
    if (f.tbox) {
      const tb = f.tbox;
      out += `<text class="s-ptxt" x="${n(((tb[0] + tb[2]) / 2) * G)}" y="${n((tb[3] - 0.25) * G)}" font-size="${FONT.label}" text-anchor="middle">${esc(f.net)}</text>`;
    }
    out += '</g>';
  }
  // ağ etiketleri (bayrak biçimli)
  for (const l of m.labels) {
    const b = l.box;
    const horiz = l.d === 'L' || l.d === 'R';
    const pts = horiz
      ? l.d === 'R'
        ? [[b[0], (b[1] + b[3]) / 2], [b[0] + 0.5, b[1]], [b[2], b[1]], [b[2], b[3]], [b[0] + 0.5, b[3]]]
        : [[b[2], (b[1] + b[3]) / 2], [b[2] - 0.5, b[1]], [b[0], b[1]], [b[0], b[3]], [b[2] - 0.5, b[3]]]
      : l.d === 'U'
        ? [[(b[0] + b[2]) / 2, b[3]], [b[2], b[3] - 0.5], [b[2], b[1]], [b[0], b[1]], [b[0], b[3] - 0.5]]
        : [[(b[0] + b[2]) / 2, b[1]], [b[2], b[1] + 0.5], [b[2], b[3]], [b[0], b[3]], [b[0], b[1] + 0.5]];
    out += `<g class="s-label" data-net="${esc(l.net)}"><path d="M${pts.map(([x, y]) => `${n(x * G)} ${n(y * G)}`).join(' L')} Z"/>`;
    if (horiz) out += `<text x="${n(((b[0] + b[2]) / 2 + (l.d === 'R' ? 0.25 : -0.25)) * G)}" y="${n(((b[1] + b[3]) / 2 + 0.32) * G)}" font-size="${FONT.label}" text-anchor="middle">${esc(l.text)}</text>`;
    else out += `<text x="${n(((b[0] + b[2]) / 2 + 0.3) * G)}" y="${n(((b[1] + b[3]) / 2) * G)}" font-size="${FONT.label}" text-anchor="middle" transform="rotate(-90 ${n(((b[0] + b[2]) / 2) * G)} ${n(((b[1] + b[3]) / 2) * G)})">${esc(l.text)}</text>`;
    out += '</g>';
  }
  // semboller
  for (const it of m.items) {
    const sel = o.selected && o.selected === it.id ? ' sel' : '';
    out += `<g class="s-part${sel}" data-id="${esc(it.id)}"><rect class="s-hit" x="${n(boxOf(it)[0] * G)}" y="${n(boxOf(it)[1] * G)}" width="${n((boxOf(it)[2] - boxOf(it)[0]) * G)}" height="${n((boxOf(it)[3] - boxOf(it)[1]) * G)}"/>${symbolSVG(it.sym, it.r, it.x, it.y)}</g>`;
  }
  // yazılar
  for (const t of m.texts) {
    const cls = t.kind === 'ref' ? 's-ref' : t.kind === 'val' ? 's-val' : 's-pin';
    out += `<text class="${cls}" data-id="${esc(t.id)}" x="${n(t.box[0] * G)}" y="${n((t.box[3] - (t.kind === 'pin' ? 0.12 : 0.22)) * G)}" font-size="${t.size}">${esc(t.str)}</text>`;
  }
  // canlı gerilim etiketleri (değer çalışma anında doldurulur)
  if (o.voltages)
    for (const t of m.tags) out += `<text class="s-tag" data-tag="${esc(t.net)}" x="${n(t.box[0] * G)}" y="${n((t.box[3] - 0.15) * G)}" font-size="${FONT.tag}"></text>`;
  return out;
}
const boxOf = (it) => {
  const b = it.sym.box;
  const a = rot(b[0], b[1], it.r);
  const c = rot(b[2], b[3], it.r);
  return [Math.min(a[0], c[0]) + it.x, Math.min(a[1], c[1]) + it.y, Math.max(a[0], c[0]) + it.x, Math.max(a[1], c[1]) + it.y];
};

// ------------------------------------------------------------------ sayfa, çerçeve ve antet
// Sayfa boyları ızgara adımında (100 mil): A4 yatay 297 × 210 mm ≈ 117 × 83
const SHEETS = [
  ['A4', 117, 83],
  ['A3', 165, 117],
  ['A2', 234, 165],
  ['A1', 331, 234],
];
const TB_W = 64;
const TB_H = 14;
const BORDER = 4;

/** İçeriğe göre sayfa boyu ve içeriğin sayfadaki kaydırması */
export function sheetFor(m, meta = {}) {
  const b = m.bbox || [0, 0, 10, 10];
  const cw = b[2] - b[0];
  const ch = b[3] - b[1];
  const notesH = m.notes?.length ? Math.min(12, m.notes.length * 1.6 + 2) : 0;
  let pick = null;
  for (const [name, w, h] of SHEETS) {
    const iw = w - 2 * BORDER - 6;
    const ih = h - 2 * BORDER - TB_H - 6 - notesH;
    if (cw <= iw && ch <= ih) {
      pick = [name, w, h];
      break;
    }
  }
  if (!pick) {
    const w = Math.ceil(Math.max(cw + 2 * BORDER + 8, (ch + TB_H + 2 * BORDER + 8 + notesH) * 1.414));
    pick = ['—', w, Math.ceil(w / 1.414)];
  }
  const [name, w, h] = pick;
  const areaH = h - 2 * BORDER - TB_H - notesH;
  // içerik ızgarada kalsın diye tam sayı kaydırma
  const x0 = Math.round(b[0] - (w - cw) / 2);
  const y0 = Math.round(b[1] - BORDER - (areaH - ch) / 2);
  return { name, w, h, x0, y0, notesH, ...meta, notes: m.notes || [], std: m.std, nParts: new Set(m.items.map((i) => i.id)).size, nNets: m.nets.filter((x) => x.pins.length > 1).length };
}

function sheetSVG(s) {
  const X = (v) => n((s.x0 + v) * G);
  const Y = (v) => n((s.y0 + v) * G);
  let o = `<rect class="s-paper" x="${X(0)}" y="${Y(0)}" width="${s.w * G}" height="${s.h * G}"/>`;
  o += `<rect class="s-frame" x="${X(BORDER)}" y="${Y(BORDER)}" width="${(s.w - 2 * BORDER) * G}" height="${(s.h - 2 * BORDER) * G}"/>`;
  o += `<rect class="s-frame2" x="${X(BORDER / 2)}" y="${Y(BORDER / 2)}" width="${(s.w - BORDER) * G}" height="${(s.h - BORDER) * G}"/>`;
  // bölge işaretleri: sütunlar 1…, satırlar A…
  const cols = Math.max(4, Math.round((s.w - 2 * BORDER) / 25));
  const rows = Math.max(3, Math.round((s.h - 2 * BORDER) / 25));
  const cw = (s.w - 2 * BORDER) / cols;
  const rh = (s.h - 2 * BORDER) / rows;
  for (let i = 0; i <= cols; i++) {
    const x = BORDER + i * cw;
    if (i > 0 && i < cols) o += `<path class="s-tick" d="M${X(x)} ${Y(BORDER / 2)} V${Y(BORDER)} M${X(x)} ${Y(s.h - BORDER)} V${Y(s.h - BORDER / 2)}"/>`;
    if (i < cols) {
      const cx = X(x + cw / 2);
      o += `<text class="s-zone" x="${cx}" y="${Y(BORDER / 2 + 1.3)}" text-anchor="middle">${i + 1}</text><text class="s-zone" x="${cx}" y="${Y(s.h - BORDER / 2 + 0.7) - 6}" text-anchor="middle">${i + 1}</text>`;
    }
  }
  for (let j = 0; j <= rows; j++) {
    const y = BORDER + j * rh;
    if (j > 0 && j < rows) o += `<path class="s-tick" d="M${X(BORDER / 2)} ${Y(y)} H${X(BORDER)} M${X(s.w - BORDER)} ${Y(y)} H${X(s.w - BORDER / 2)}"/>`;
    if (j < rows) {
      const cy = Y(y + rh / 2) + 3;
      const L = String.fromCharCode(65 + j);
      o += `<text class="s-zone" x="${X(BORDER / 4 + 0.6)}" y="${cy}" text-anchor="middle">${L}</text><text class="s-zone" x="${X(s.w - BORDER / 4 - 0.6)}" y="${cy}" text-anchor="middle">${L}</text>`;
    }
  }
  // antet (sağ alt)
  const tx = s.w - BORDER - TB_W;
  const ty = s.h - BORDER - TB_H;
  const t = s.t || ((v) => v);
  const cell = (x, y, w, h, label, value, big = false) =>
    `<rect class="s-tb" x="${X(x)}" y="${Y(y)}" width="${w * G}" height="${h * G}"/><text class="s-tbl" x="${X(x + 0.5)}" y="${Y(y + 1.1)}">${esc(label)}</text><text class="${big ? 's-tbv big' : 's-tbv'}" x="${X(x + 0.5)}" y="${Y(y + h - 0.6)}">${esc(value)}</text>`;
  o += `<g class="s-titleblock">`;
  o += cell(tx, ty, TB_W, 5, t('Başlık'), s.title || t('Adsız devre'), true);
  o += cell(tx, ty + 5, 22, 4.5, t('Çizim no'), s.docNo || '—');
  o += cell(tx + 22, ty + 5, 14, 4.5, t('Tarih'), s.date || '');
  o += cell(tx + 36, ty + 5, 10, 4.5, t('Rev.'), s.rev || 'A');
  o += cell(tx + 46, ty + 5, 18, 4.5, t('Sayfa'), `1 / 1 · ${s.name}`);
  o += cell(tx, ty + 9.5, 22, 4.5, t('Çizen'), s.author || 'Arcyra');
  o += cell(tx + 22, ty + 9.5, 24, 4.5, t('Sembol standardı'), s.std === 'ansi' ? 'ANSI/IEEE 315' : 'IEC 60617');
  o += cell(tx + 46, ty + 9.5, 18, 4.5, t('Parça / ağ'), `${s.nParts} / ${s.nNets}`);
  o += '</g>';
  // notlar (devredeki not parçaları)
  if (s.notes.length) {
    const nx = BORDER + 1.5;
    const ny = s.h - BORDER - TB_H - s.notesH + 1;
    o += `<text class="s-tbl" x="${X(nx)}" y="${Y(ny + 0.8)}">${esc(t('NOTLAR'))}</text>`;
    s.notes.slice(0, 6).forEach((line, i) => {
      o += `<text class="s-note" x="${X(nx)}" y="${Y(ny + 2.4 + i * 1.6)}">${i + 1}. ${esc(line.replace(/\s+/g, ' ').slice(0, 120))}</text>`;
    });
  }
  return o;
}

/** Ekran ve dosya için ortak stiller (açık kâğıt). */
export const SCH_STYLE = `
.s-paper { fill: #fffdf7; stroke: none; }
.s-frame { fill: none; stroke: #6b4b2a; stroke-width: 1.4; }
.s-frame2 { fill: none; stroke: #6b4b2a; stroke-width: 0.6; }
.s-tick { stroke: #6b4b2a; stroke-width: 0.6; }
.s-zone { fill: #6b4b2a; font: 8px ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-tb { fill: none; stroke: #6b4b2a; stroke-width: 0.8; }
.s-tbl { fill: #8a6a48; font: 6px ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; text-transform: uppercase; letter-spacing: 0.04em; }
.s-tbv { fill: #1d2433; font: 9px ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-tbv.big { font-size: 13px; font-weight: 700; }
.s-note { fill: #1d2433; font: 8px ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-line { fill: none; stroke: #8b1d1d; stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; }
.s-dash { fill: none; stroke: #8b1d1d; stroke-width: 1; stroke-dasharray: 3 2; }
.s-fill { fill: #8b1d1d; stroke: #8b1d1d; stroke-width: 0.6; }
.s-txt { fill: #8b1d1d; font-family: ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-txt.pname { fill: #2f3a4f; }
.s-txt.ttl { font-weight: 700; fill: #8b1d1d; }
.s-txt.pol { font-weight: 700; }
.s-wire { fill: none; stroke: #13622b; stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round; }
.s-wire.hi { stroke: #0b63d6; stroke-width: 2.6; }
.s-dot { fill: #13622b; }
.s-nc { stroke: #1d4ed8; stroke-width: 1.2; }
.s-flag .s-line, .s-flag .s-fill { stroke: #13622b; }
.s-flag .s-fill { fill: #13622b; }
.s-ptxt { fill: #13622b; font-weight: 700; font-family: ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-label path { fill: #f3f8f2; stroke: #13622b; stroke-width: 1; }
.s-label text { fill: #13622b; font-weight: 700; font-family: ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-ref { fill: #0b3a73; font-weight: 700; font-family: ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-val { fill: #2f3a4f; font-family: ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-pin { fill: #6b7280; font-family: ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-tag { fill: #b45309; font-weight: 700; font-family: ui-monospace, 'JetBrains Mono', Menlo, Consolas, monospace; }
.s-hit { fill: transparent; stroke: none; }
`;
