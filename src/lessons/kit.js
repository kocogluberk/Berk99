// Ders yazımı için yardımcılar: devre sorguları, başlangıç devresi kurucusu, SVG şekil ve grafikler.
import { Circuit } from '../circuit.js';
import { getPart } from '../parts/index.js';
import { COLORS, PRESETS } from '../presets.js';

/** Hazır projeyi adıyla kurar. */
export function preset(name) {
  const p = PRESETS.find((q) => q.name === name);
  if (!p?.build) throw new Error(`Hazır proje yok: ${name}`);
  return p.build();
}

/** Osiloskop kaydından son pencerenin tepe-tepe gerilimi (ch: 1 ya da 2). */
export function scopePP(x, scope, ch = 1) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf?.length) return null;
  const t1 = buf[buf.length - 1][0];
  const win = scope.props.timeDiv * 10;
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of buf) {
    if (s[0] < t1 - win) continue;
    const v = s[ch];
    if (v == null) continue;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  return hi >= lo ? hi - lo : null;
}

// ---------------------------------------------------------------- devre sorguları (x = { circuit, sim })

export const comps = (x, type) => x.circuit.components.filter((c) => c.type === type);
export const first = (x, type) => comps(x, type)[0];
export const rep = (x, c) => (c ? x.sim.result?.comp.get(c.id) : null);
export const I = (x, c) => Math.abs(rep(x, c)?.I ?? 0);
export const V = (x, c) => Math.abs(rep(x, c)?.V ?? 0);
export const byLabel = (x, label) => x.circuit.components.find((c) => c.label === label);
export const st = (x, c) => (c ? x.sim.states.get(c.id) : null);
export const BOARD_TYPES = ['uno', 'nano', 'esp32', 'rpi4', 'pico'];
export const boards = (x) => x.circuit.components.filter((c) => BOARD_TYPES.includes(c.type));
export const serialOf = (x) => boards(x).flatMap((b) => x.sim.states.get(b.id)?.serial || []);
export const serialHas = (x, s) => serialOf(x).some((l) => String(l).includes(s));
export const serialLast = (x) => {
  const b = boards(x)[0];
  return b ? x.sim.states.get(b.id)?.serial?.at(-1) : undefined;
};
export const pinOf = (x, board, gpio) => x.sim.states.get(board.id)?.pins?.get(gpio);
export const codeOf = (x) => boards(x).map((b) => b.props.code || '').join('\n');
export const noError = (x) => boards(x).every((b) => !x.sim.states.get(b.id)?.error);
export const time = (x) => x.sim.time || 0;

/** Multimetre okuması (birim: V, A, Ω) — kademe verilirse yalnızca o kademedeki aletler. */
export function meter(x, mode) {
  for (const m of comps(x, 'multimeter')) {
    if (mode && m.props.mode !== mode) continue;
    const r = rep(x, m)?.reading;
    if (r && r.value != null) return r.value;
  }
  return null;
}

/** İki terminal aynı elektriksel noktada mı? (kablo, breadboard şeridi dahil) */
export function sameNet(x, a, ta, b, tb) {
  const s = x.sim;
  if (!a || !b || !s.net) return false;
  const n1 = s.netOfTerm(a, ta);
  const n2 = s.netOfTerm(b, tb);
  return n1 != null && n1 >= -1 && n1 === n2;
}

/** Parça bir LED ise yanıyor mu (≥ eşik akım). */
export const lit = (x, c, min = 0.003) => !!c && !c.props.burned && I(x, c) >= min;
export const anyLit = (x, type = 'led', min = 0.003) => comps(x, type).some((c) => lit(x, c, min));
export const burnedAny = (x) => x.circuit.components.some((c) => c.props.burned || c.props.blown);

// ---------------------------------------------------------------- başlangıç devresi kurucusu

/** Serbest yerleşimli laboratuvar masası. */
export function lab() {
  const c = new Circuit();
  const add = (type, props = {}, x = 0, z = 0, rot = 0) => c.addComponent(type, props, { x, z }, rot);
  const T = (comp, nameOrIdx) => {
    if (typeof nameOrIdx === 'number') return { id: comp.id, t: nameOrIdx };
    const t = c.terminalsOf(comp).findIndex((p) => p.name === nameOrIdx || p.name.startsWith(nameOrIdx));
    if (t < 0) throw new Error(`${comp.type}: ${nameOrIdx} yok`);
    return { id: comp.id, t };
  };
  const wire = (a, b, color = 'yellow') => c.addWire(a, b, COLORS[color] ?? color);
  const note = (text, x, z, color = 'yellow') => add('note', { text, color }, x, z);
  return { c, add, T, wire, note };
}

export const isBoard = (type) => !!getPart(type).board;

// ---------------------------------------------------------------- SVG şekiller

// Şekil yazıları: kaçış + X_ab / X_(a b) → SVG alt simge (yalnız <text> içeriğinde kullanılır)
const esc = (s) =>
  String(s)
    .replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch])
    .replace(/([\p{L}\p{N}′)])_(\([^()]{1,30}\)|[\p{L}\p{N}]+(?:,\p{L}+)*)/gu, (m, b, sub) => `${b}<tspan dy="0.3em" font-size="78%">${sub.replace(/^\((.*)\)$/, '$1')}</tspan><tspan dy="-0.3em">&#8203;</tspan>`);

/**
 * Fonksiyon grafiği. series: [{ fn, color, label }] veya [{ pts:[[x,y]...] }].
 * Eksenler: x0..x1, y0..y1. marks: [{ x, y, label }], vlines: [{x,label}], hlines: [{y,label}].
 */
export function plot({ series, x0, x1, y0, y1, xlabel = '', ylabel = '', marks = [], vlines = [], hlines = [], w = 380, h = 200, ticksX, ticksY }) {
  const L = 44;
  const B = 30;
  const Tp = 12;
  const R = 12;
  const px = (x) => L + ((x - x0) / (x1 - x0)) * (w - L - R);
  const py = (y) => h - B - ((y - y0) / (y1 - y0)) * (h - B - Tp);
  let out = `<rect x="${L}" y="${Tp}" width="${w - L - R}" height="${h - B - Tp}" class="fig-bg"/>`;
  const tx = ticksX || niceTicks(x0, x1);
  const ty = ticksY || niceTicks(y0, y1);
  for (const t of tx) out += `<line x1="${px(t)}" y1="${Tp}" x2="${px(t)}" y2="${h - B}" class="fig-grid"/><text x="${px(t)}" y="${h - B + 13}" text-anchor="middle" class="fig-tick">${fmtTick(t)}</text>`;
  for (const t of ty) out += `<line x1="${L}" y1="${py(t)}" x2="${w - R}" y2="${py(t)}" class="fig-grid"/><text x="${L - 4}" y="${py(t) + 3}" text-anchor="end" class="fig-tick">${fmtTick(t)}</text>`;
  // sağ üstteki açıklama satırlarıyla çakışan yatay çizgi yazısı sola alınır
  const legBottom = Tp + 14 + series.filter((s) => s.label).length * 13;
  for (const v of hlines) {
    const ly = py(v.y) - 3;
    const left = series.some((s) => s.label) && ly < legBottom + 2;
    out += `<line x1="${L}" y1="${py(v.y)}" x2="${w - R}" y2="${py(v.y)}" class="fig-ref"/>${v.label ? `<text x="${left ? L + 4 : w - R - 2}" y="${ly}" text-anchor="${left ? 'start' : 'end'}" class="fig-reflbl">${esc(v.label)}</text>` : ''}`;
  }
  for (const v of vlines) out += `<line x1="${px(v.x)}" y1="${Tp}" x2="${px(v.x)}" y2="${h - B}" class="fig-ref"/>${v.label ? `<text x="${px(v.x) + 3}" y="${Tp + 10}" class="fig-reflbl">${esc(v.label)}</text>` : ''}`;
  // data-s: eğri numarası; siyah-beyaz baskı çizgi desenini buna göre seçer (ui/chart-print.js). Etiketsiz ve aynı renkli
  // eğriler (zarfın iki yanı gibi) tek eğrinin parçasıdır, aynı numarayı alır.
  const ids = [];
  series.forEach((s, k) => {
    const twin = s.label || !s.color ? -1 : series.findIndex((q, i) => i < k && q.color === s.color && !q.dash === !s.dash);
    ids.push(twin < 0 ? k : ids[twin]);
    let pts = s.pts;
    if (!pts) {
      pts = [];
      const n = s.n || 160;
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n;
        pts.push([x, s.fn(x)]);
      }
    }
    const d = pts
      .map(([x, y], i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(Math.max(y0 - (y1 - y0) * 0.05, Math.min(y1 + (y1 - y0) * 0.05, y))).toFixed(1)}`)
      .join(' ');
    out += `<path d="${d}" class="fig-line" data-s="${ids[k]}" style="stroke:${s.color || ['#38bdf8', '#f59e0b', '#22c55e', '#f472b6'][k % 4]}${s.dash ? ';stroke-dasharray:5 4' : ''}"/>`;
    if (s.label) out += `<text x="${w - R - 4}" y="${Tp + 14 + k * 13}" text-anchor="end" class="fig-leg" data-s="${ids[k]}" style="fill:${s.color || ['#38bdf8', '#f59e0b', '#22c55e', '#f472b6'][k % 4]}">${esc(s.label)}</text>`;
  });
  for (const m of marks) out += `<circle cx="${px(m.x)}" cy="${py(m.y)}" r="3.5" class="fig-mark"/>${m.label ? `<text x="${px(m.x) + 6}" y="${py(m.y) - 5}" class="fig-mlbl">${esc(m.label)}</text>` : ''}`;
  out += `<text x="${(L + w - R) / 2}" y="${h - 3}" text-anchor="middle" class="fig-axis">${esc(xlabel)}</text>`;
  out += `<text x="11" y="${(Tp + h - B) / 2}" text-anchor="middle" transform="rotate(-90 11 ${(Tp + h - B) / 2})" class="fig-axis">${esc(ylabel)}</text>`;
  return `<svg class="fig" viewBox="0 0 ${w} ${h}" role="img">${out}</svg>`;
}

function niceTicks(a, b) {
  const span = b - a;
  const raw = span / 5;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= 6) || raw;
  const out = [];
  for (let t = Math.ceil(a / step) * step; t <= b + 1e-9; t += step) out.push(Number(t.toPrecision(6)));
  return out;
}

function fmtTick(t) {
  const a = Math.abs(t);
  if (a >= 1000) return `${t / 1000}k`;
  if (a > 0 && a < 0.01) return t.toExponential(0);
  return String(Number(t.toPrecision(3))).replace('.', ',');
}

/** Basit devre şekli: yerel sembol çizimleri. items: SVG iç metni; w,h boyut. */
export function sketch(inner, w = 380, h = 170) {
  return `<svg class="fig sketch" viewBox="0 0 ${w} ${h}" role="img">${inner}</svg>`;
}

// Şekil sembolleri (x, y merkez; yatay)
export const sym = {
  wire: (pts) => `<path class="sk-w" d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}"/>`,
  resistor: (x, y, label = '', vertical = false) =>
    `<g transform="translate(${x} ${y})${vertical ? ' rotate(90)' : ''}"><path class="sk-s" d="M-25 0 H-15 L-12 -7 L-6 7 L0 -7 L6 7 L12 -7 L15 0 H25"/></g>${label ? `<text x="${x + (vertical ? 12 : 0)}" y="${y + (vertical ? 4 : -12)}" ${vertical ? '' : 'text-anchor="middle"'} class="sk-t">${esc(label)}</text>` : ''}`,
  battery: (x, y, label = '', vertical = true) =>
    `<g transform="translate(${x} ${y})${vertical ? ' rotate(90)' : ''}"><path class="sk-s" d="M-25 0 H-4 M4 0 H25 M-4 -14 V14 M4 -8 V8"/></g>${label ? `<text x="${x - 14}" y="${y + 4}" text-anchor="end" class="sk-t">${esc(label)}</text>` : ''}<text x="${x + 10}" y="${y - 8}" class="sk-p">+</text>`,
  lamp: (x, y, label = '') => `<circle class="sk-s" cx="${x}" cy="${y}" r="12"/><path class="sk-s" d="M${x - 8} ${y - 8} L${x + 8} ${y + 8} M${x - 8} ${y + 8} L${x + 8} ${y - 8}"/>${label ? `<text x="${x}" y="${y - 17}" text-anchor="middle" class="sk-t">${esc(label)}</text>` : ''}`,
  led: (x, y, label = '', vertical = false) =>
    `<g transform="translate(${x} ${y})${vertical ? ' rotate(90)' : ''}"><path class="sk-s" d="M-25 0 H-8 M8 0 H25 M-8 -9 V9 L8 0 Z M8 -9 V9 M0 -12 l6 -7 m-3 0 h3 v3 M7 -10 l6 -7 m-3 0 h3 v3"/></g>${label ? `<text x="${x + (vertical ? 14 : 0)}" y="${y + (vertical ? 4 : -16)}" ${vertical ? '' : 'text-anchor="middle"'} class="sk-t">${esc(label)}</text>` : ''}`,
  diode: (x, y, label = '', vertical = false) =>
    `<g transform="translate(${x} ${y})${vertical ? ' rotate(90)' : ''}"><path class="sk-s" d="M-25 0 H-8 M8 0 H25 M-8 -9 V9 L8 0 Z M8 -9 V9"/></g>${label ? `<text x="${x + (vertical ? 14 : 0)}" y="${y + (vertical ? 4 : -14)}" ${vertical ? '' : 'text-anchor="middle"'} class="sk-t">${esc(label)}</text>` : ''}`,
  cap: (x, y, label = '', vertical = false) =>
    `<g transform="translate(${x} ${y})${vertical ? ' rotate(90)' : ''}"><path class="sk-s" d="M-25 0 H-4 M4 0 H25 M-4 -11 V11 M4 -11 V11"/></g>${label ? `<text x="${x + (vertical ? 14 : 0)}" y="${y + (vertical ? 4 : -15)}" ${vertical ? '' : 'text-anchor="middle"'} class="sk-t">${esc(label)}</text>` : ''}`,
  switch: (x, y, label = '') => `<path class="sk-s" d="M${x - 25} ${y} H${x - 10} L${x + 10} ${y - 10} M${x + 10} ${y} H${x + 25}"/><circle class="sk-d" cx="${x - 10}" cy="${y}" r="2.5"/><circle class="sk-d" cx="${x + 10}" cy="${y}" r="2.5"/>${label ? `<text x="${x}" y="${y - 15}" text-anchor="middle" class="sk-t">${esc(label)}</text>` : ''}`,
  meter: (x, y, letter, label = '') => `<circle class="sk-s" cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="sk-m">${letter}</text>${label ? `<text x="${x}" y="${y - 17}" text-anchor="middle" class="sk-t">${esc(label)}</text>` : ''}`,
  ground: (x, y) => `<path class="sk-s" d="M${x} ${y} V${y + 8} M${x - 10} ${y + 8} H${x + 10} M${x - 6} ${y + 12} H${x + 6} M${x - 2} ${y + 16} H${x + 2}"/>`,
  dot: (x, y) => `<circle class="sk-d" cx="${x}" cy="${y}" r="3"/>`,
  text: (x, y, s, cls = 'sk-t', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`,
  arrow: (x1, y1, x2, y2, label = '') => `<path class="sk-a" d="M${x1} ${y1} L${x2} ${y2}" marker-end="url(#ar)"/>${label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}" text-anchor="middle" class="sk-al">${esc(label)}</text>` : ''}`,
  box: (x, y, w, h, label = '') => `<rect class="sk-s" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="4"/>${label ? `<text x="${x}" y="${y + 4}" text-anchor="middle" class="sk-t">${esc(label)}</text>` : ''}`,
};
export const ARROW_DEF = '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="sk-ah"/></marker></defs>';

/** Basit seri döngü şekli: kaynak solda, parçalar üst kolda. */
export function loopSketch(parts, srcLabel = '9 V', { meter: m } = {}) {
  const top = 35;
  const bot = 140;
  let s = ARROW_DEF + sym.battery(40, (top + bot) / 2, srcLabel);
  s += sym.wire([[40, (top + bot) / 2 - 25], [40, top], [70, top]]);
  let x = 70;
  for (const p of parts) {
    s += sym.wire([[x, top], [x + 15, top]]);
    s += (sym[p.kind] || sym.resistor)(x + 40, top, p.label);
    x += 80;
    s += sym.wire([[x - 15, top], [x, top]]);
  }
  s += sym.wire([[x, top], [x + 10, top], [x + 10, bot], [40, bot], [40, (top + bot) / 2 + 25]]);
  if (m) s += sym.arrow(x - 70, top + 25, x - 40, top + 25, m);
  return sketch(s, x + 30, 170);
}

// ---------------------------------------------------------------- kodlu dersler (Seviye 7 ve sonrası)

/** Hazır projeyi kur, ilk karttaki programı değiştir (code verilmezse projenin kendi kodu kalır) */
export function withCode(name, code) {
  const c = preset(name);
  const b = c.components.find((k) => BOARD_TYPES.includes(k.type));
  if (code != null && b) b.props.code = code;
  return c;
}
/** i. karttaki pin durumu */
export const pinAt = (x, g, i = 0) => {
  const b = boards(x)[i];
  return b ? pinOf(x, b, g) : undefined;
};
export const high = (x, g, i = 0) => pinAt(x, g, i)?.mode === 'out' && pinAt(x, g, i)?.value === 1;
export const low = (x, g, i = 0) => pinAt(x, g, i)?.mode === 'out' && pinAt(x, g, i)?.value === 0;
export const hasCode = (x, re) => re.test(codeOf(x));
/** Seri çıktıda deseni sağlayan son satırın ilk yakalanan sayısı */
export function lastNum(x, re) {
  const lines = serialOf(x);
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = String(lines[i]).match(re);
    if (m) return parseFloat(String(m[1]).replace(',', '.'));
  }
  return null;
}
/** Parçanın simülasyon durumu (servo açısı, LCD satırları, röle…) */
export const stateOf = (x, type, i = 0) => st(x, comps(x, type)[i]);
/** LCD'de görünen metin (iki satır birleşik) */
export const lcdText = (x) => (stateOf(x, 'lcd')?.rows || []).join('\n');
/** OLED'de yazılı metinler */
export function oledText(x) {
  const rows = new Map();
  for (const o of stateOf(x, 'oled')?.ops || []) if (o.op === 'text') rows.set(o.y, (rows.get(o.y) || '') + o.s);
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map((r) => r[1]).join('\n');
}
/** Seri çıktıda deseni sağlayan son satır (yoksa null) */
export function lastLine(x, re) {
  const lines = serialOf(x);
  for (let i = lines.length - 1; i >= 0; i--) if (re.test(String(lines[i]))) return String(lines[i]);
  return null;
}
