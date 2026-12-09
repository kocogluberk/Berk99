// Tamir Atölyesi şekil yardımcıları: el kitabındaki çizgi/yazı yardımcıları + elektronik semboller (IEC).
// Semboller yatay çizilir: sol uç (x, y), sağ uç (x + L, y). Etiket üstte, değer altta.
export { svg, wire, dot, text, small, arrow, box, fuse, earth, trafo, motor, legend } from '../handbook/draw.js';
import { text, small } from '../handbook/draw.js';

/** Küçük ok (çizgi + dolu uç): (x1,y1) → (x2,y2) */
export function tick(x1, y1, x2, y2, head = 4) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d, s) => `${(x2 - head * Math.cos(a) + s * d * Math.sin(a)).toFixed(1)} ${(y2 - head * Math.sin(a) - s * d * Math.cos(a)).toFixed(1)}`;
  return `<path class="sk-s" d="M${x1} ${y1} L${x2} ${y2}"/><path class="sk-d" d="M${x2} ${y2} L${p(head * 0.6, 1)} L${p(head * 0.6, -1)} Z"/>`;
}

const lbl = (x, y, a, b) => (a ? text(x, y - 13, a) : '') + (b ? small(x, y + 22, b) : '');

/** Düz iletken (tema rengine uyar). pts: [[x,y],...] */
export const line = (pts) => `<path class="sk-s" d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}"/>`;

/** Direnç (IEC dikdörtgen), uzunluk 60. burnt: kararmış çizilir. */
export const res = (x, y, name = '', val = '', burnt = false) =>
  `<path class="sk-s" d="M${x} ${y} H${x + 15} M${x + 45} ${y} H${x + 60}"/>${burnt ? `<rect class="hb-danger" x="${x + 15}" y="${y - 6}" width="30" height="12"/>` : ''}<rect class="sk-s" x="${x + 15}" y="${y - 6}" width="30" height="12"/>` + lbl(x + 30, y, name, val);

/** Kondansatör (yatay, uzunluk 40). polar: elektrolitik (+ işaretli, sağ plaka içi boş eğri). */
export const cap = (x, y, name = '', val = '', polar = false) =>
  `<path class="sk-s" d="M${x} ${y} H${x + 17} M${x + 23} ${y} H${x + 40} M${x + 17} ${y - 10} V${y + 10}"/>` +
  (polar ? `<path class="sk-s" d="M${x + 25} ${y - 10} Q${x + 21} ${y} ${x + 25} ${y + 10}"/><text x="${x + 11}" y="${y - 5}" class="hb-sm" text-anchor="middle">+</text>` : `<path class="sk-s" d="M${x + 23} ${y - 10} V${y + 10}"/>`) +
  lbl(x + 20, y, name, val);

/** Diyot (anot solda, katot sağda), uzunluk 40. kind: 'diode' | 'zener' | 'led' */
export function diode(x, y, name = '', val = '', kind = 'diode') {
  let s = `<path class="sk-s" d="M${x} ${y} H${x + 13} M${x + 27} ${y} H${x + 40}"/><path class="sk-s" d="M${x + 13} ${y - 8} L${x + 27} ${y} L${x + 13} ${y + 8} Z"/><path class="sk-s" d="M${x + 27} ${y - 8} V${y + 8}${kind === 'zener' ? ` M${x + 27} ${y - 8} h-4 M${x + 27} ${y + 8} h4` : ''}"/>`;
  if (kind === 'led') s += tick(x + 17, y - 10, x + 23, y - 18) + tick(x + 24, y - 10, x + 30, y - 18);
  return s + lbl(x + 20, y, kind === 'led' ? '' : name, val) + (kind === 'led' && name ? text(x + 20, y + 26, name) : '');
}

/** NPN transistör: baz solda (x, y), kolektör üstte (x+24, y-26), emiter altta (x+24, y+26). */
export const npn = (x, y, name = '') =>
  `<path class="sk-s" d="M${x} ${y} H${x + 12} M${x + 12} ${y - 12} V${y + 12} M${x + 12} ${y - 5} L${x + 24} ${y - 14} V${y - 26} M${x + 12} ${y + 5} L${x + 24} ${y + 14} V${y + 26}"/>${tick(x + 14, y + 6.5, x + 23, y + 13.5)}<circle class="sk-s" cx="${x + 16}" cy="${y}" r="15" fill="none"/>` +
  (name ? text(x + 38, y + 4, name, 'start') : '');

/** N kanallı MOSFET: kapı solda (x, y), savak (D) üstte (x+24, y-26), kaynak (S) altta (x+24, y+26). */
export const nmos = (x, y, name = '') =>
  `<path class="sk-s" d="M${x} ${y} H${x + 9} M${x + 9} ${y - 10} V${y + 10} M${x + 13} ${y - 12} V${y - 6} M${x + 13} ${y - 3} V${y + 3} M${x + 13} ${y + 6} V${y + 12} M${x + 13} ${y - 9} H${x + 24} V${y - 26} M${x + 13} ${y + 9} H${x + 24} V${y + 26} M${x + 13} ${y} H${x + 24} V${y + 9}"/>${tick(x + 22, y, x + 14, y)}` +
  (name ? text(x + 32, y + 4, name, 'start') : '') + small(x + 30, y - 22, 'D', 'start') + small(x + 30, y + 26, 'S', 'start') + small(x - 2, y - 6, 'G', 'end');

/** Entegre kutusu: sol üst (x, y), w×h; pinsL/pinsR: ['VIN', 'GND', ...] eşit aralıkla. */
export function ic(x, y, w, h, name = '', pinsL = [], pinsR = []) {
  let s = `<rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>${name ? text(x + w / 2, y + h / 2 + 4, name) : ''}`;
  pinsL.forEach((p, i) => {
    const py = y + (h * (i + 1)) / (pinsL.length + 1);
    s += `<path class="sk-s" d="M${x - 14} ${py} H${x}"/>` + small(x + 4, py + 3, p, 'start');
  });
  pinsR.forEach((p, i) => {
    const py = y + (h * (i + 1)) / (pinsR.length + 1);
    s += `<path class="sk-s" d="M${x + w} ${py} H${x + w + 14}"/>` + small(x + w - 4, py + 3, p, 'end');
  });
  return s;
}

/** Pil / batarya (yatay, uzunluk 40; uzun plaka +). */
export const cell = (x, y, name = '', val = '') =>
  `<path class="sk-s" d="M${x} ${y} H${x + 16} M${x + 24} ${y} H${x + 40} M${x + 16} ${y - 12} V${y + 12}"/><path class="sk-s" d="M${x + 24} ${y - 6} V${y + 6}" stroke-width="3"/>` +
  `<text x="${x + 8}" y="${y - 6}" class="hb-sm" text-anchor="middle">+</text>` + (name ? text(x + 20, y - 17, name) : '') + (val ? small(x + 20, y + 24, val) : '');

/** Bobin (4 yay, uzunluk 60). */
export const ind = (x, y, name = '', val = '') =>
  `<path class="sk-s" d="M${x} ${y} H${x + 10} ${[0, 1, 2, 3].map((i) => `A5 5 0 0 1 ${x + 20 + i * 10} ${y}`).join(' ')} H${x + 60}"/>` + lbl(x + 30, y, name, val);

/** Ölçü aleti (daire içinde V, A, Ω). */
export const meter = (x, y, sym = 'V') => `<circle class="sk-s" cx="${x}" cy="${y}" r="13"/>${text(x, y + 5, sym)}`;

/** Ölçüm probu ucu: kırmızı (+) ya da siyah (COM). Renk sınıfı tema dostu: w-L1 kahverengi yerine dc+ / dc- kullanılır. */
export const probe = (x, y, plus = true, label = '') =>
  `<path class="w-${plus ? 'dcp' : 'dcm'}" d="M${x} ${y} l-14 -22"/><circle class="sk-d" cx="${x}" cy="${y}" r="2.6"/>${label ? small(x - 16, y - 26, label) : ''}`;

/** Toprak / şase (dikey uçtan aşağı). */
export const gnd = (x, y) => `<path class="sk-s" d="M${x} ${y} V${y + 8} M${x - 9} ${y + 8} H${x + 9} M${x - 5} ${y + 12} H${x + 5} M${x - 2} ${y + 16} H${x + 2}"/>`;
