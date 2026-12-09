// El kitabı şekil yardımcıları: tesisat ve kumanda şemaları için semboller ve renkli iletkenler.
// Renkler TS HD 308'e göre: L1 kahverengi, L2 siyah, L3 gri, N mavi, PE yeşil-sarı; kumanda hattı turuncu.
// Tüm koordinatlar SVG birimi; semboller dikey çizilir (akım yukarıdan aşağı), aksi belirtilmedikçe.
import { ARROW_DEF } from '../lessons/kit.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const path = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');

/** Şekil kabı (sketch sınıfı: lesson şekilleriyle aynı stil). */
export const svg = (inner, w = 400, h = 220) => `<svg class="fig sketch hbf" viewBox="0 0 ${w} ${h}" role="img">${ARROW_DEF}${inner}</svg>`;

/** Renkli iletken. kind: L | L1 | L2 | L3 | N | PE | ctl | dc+ | dc- | any */
export function wire(kind, pts) {
  const d = path(pts);
  if (kind === 'PE') return `<path class="w-PEy" d="${d}"/><path class="w-PE" d="${d}"/>`;
  return `<path class="w-${kind === 'L' ? 'L1' : kind.replace('+', 'p').replace('-', 'm')}" d="${d}"/>`;
}
export const dot = (x, y) => `<circle class="sk-d" cx="${x}" cy="${y}" r="2.6"/>`;
export const text = (x, y, s, anchor = 'middle', cls = 'sk-t') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${esc(s)}</text>`;
export const small = (x, y, s, anchor = 'middle') => text(x, y, s, anchor, 'hb-sm');
export const arrow = (x1, y1, x2, y2, label = '') =>
  `<path class="sk-a" d="M${x1} ${y1} L${x2} ${y2}" marker-end="url(#ar)"/>${label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 5}" text-anchor="middle" class="sk-al">${esc(label)}</text>` : ''}`;
export const box = (x, y, w, h, label = '', dashed = false) =>
  `<rect class="sk-s${dashed ? ' hb-dash' : ''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>${label ? text(x + w / 2, y + 13, label) : ''}`;

// ---------------------------------------------------------------- tesisat sembolleri
/** Lamba (IEC: daire içinde çarpı). */
export const lamp = (x, y, label = '') =>
  `<circle class="sk-s" cx="${x}" cy="${y}" r="11"/><path class="sk-s" d="M${x - 7.8} ${y - 7.8} L${x + 7.8} ${y + 7.8} M${x - 7.8} ${y + 7.8} L${x + 7.8} ${y - 7.8}"/>${label ? text(x, y - 16, label) : ''}`;
/** Buat (bağlantı kutusu): kesik çizgili daire. */
export const jbox = (x, y, r = 22, label = '') => `<circle class="sk-s hb-dash" cx="${x}" cy="${y}" r="${r}"/>${label ? small(x, y - r - 4, label) : ''}`;
/** Klemens (vidalı ya da yaylı bağlantı noktası). */
export const term = (x, y, label = '') => `<rect class="hb-term" x="${x - 4}" y="${y - 4}" width="8" height="8" rx="1.5"/>${label ? small(x, y - 7, label) : ''}`;
/** Priz: yarım daire + toprak çizgisi (IEC 60617). */
export const socket = (x, y, label = '', earthed = true) =>
  `<path class="sk-s" d="M${x - 12} ${y} A12 12 0 0 1 ${x + 12} ${y} M${x - 12} ${y} H${x + 12} M${x} ${y} V${y + 10}"/>${earthed ? `<path class="sk-s" d="M${x - 12} ${y - 15} H${x + 12}"/>` : ''}${label ? text(x, y - 20, label) : ''}`;

/**
 * Anahtar kontağı (dikey): üst uç (x, y), alt uç (x, y+40). on: kapalı çizilir.
 * Adi anahtar = 1 kontak; komütatör = 2 kontak yan yana.
 */
export const swContact = (x, y, label = '', on = false) =>
  `<path class="sk-s" d="M${x} ${y} V${y + 12} M${x} ${y + 28} V${y + 40}"/>${on ? `<path class="sk-s" d="M${x} ${y + 12} L${x} ${y + 28}"/>` : `<path class="sk-s" d="M${x} ${y + 28} L${x - 10} ${y + 13}"/>`}${dot(x, y + 12)}${dot(x, y + 28)}${label ? text(x + 10, y + 24, label, 'start') : ''}`;
/**
 * Vavien (değiştirici) anahtar: ortak uç (x, y) üstte, iki gezgin uç (x-14, y+36) ve (x+14, y+36).
 * pos: 0 → sol, 1 → sağ.
 */
export const swChange = (x, y, label = '', pos = 0) =>
  `<path class="sk-s" d="M${x} ${y} V${y + 10} M${x - 14} ${y + 26} V${y + 36} M${x + 14} ${y + 26} V${y + 36} M${x} ${y + 10} L${pos ? x + 14 : x - 14} ${y + 26}"/>${dot(x, y + 10)}${dot(x - 14, y + 26)}${dot(x + 14, y + 26)}${label ? text(x + 22, y + 22, label, 'start') : ''}`;
/** Ara (kronik) anahtar: 4 uç; üst (x-14,y) (x+14,y), alt (x-14,y+40) (x+14,y+40). cross: çapraz konum. */
export const swInter = (x, y, label = '', cross = false) =>
  `<path class="sk-s" d="M${x - 14} ${y} V${y + 10} M${x + 14} ${y} V${y + 10} M${x - 14} ${y + 30} V${y + 40} M${x + 14} ${y + 30} V${y + 40}"/>${
    cross ? `<path class="sk-s" d="M${x - 14} ${y + 10} L${x + 14} ${y + 30} M${x + 14} ${y + 10} L${x - 14} ${y + 30}"/>` : `<path class="sk-s" d="M${x - 14} ${y + 10} V${y + 30} M${x + 14} ${y + 10} V${y + 30}"/>`
  }${[dot(x - 14, y + 10), dot(x + 14, y + 10), dot(x - 14, y + 30), dot(x + 14, y + 30)].join('')}<rect class="sk-s hb-dash" x="${x - 22}" y="${y + 4}" width="44" height="32" rx="3"/>${label ? text(x + 28, y + 24, label, 'start') : ''}`;

// ---------------------------------------------------------------- koruma ve kumanda (dikey; üst uç y, alt uç y+50)
/** Otomatik sigorta (MCB): üst (x,y), alt (x,y+50). */
export const mcb = (x, y, label = '') =>
  `<path class="sk-s" d="M${x} ${y} V${y + 15} M${x} ${y + 35} V${y + 50} M${x} ${y + 35} L${x - 9} ${y + 17}"/><path class="sk-s" d="M${x - 5} ${y + 12} L${x + 5} ${y + 18} M${x + 5} ${y + 12} L${x - 5} ${y + 18}"/><rect class="sk-s" x="${x - 4}" y="${y + 22}" width="8" height="6"/>${label ? text(x + 12, y + 30, label, 'start') : ''}`;
/** Eriyen sigorta: üst (x,y), alt (x,y+50). */
export const fuse = (x, y, label = '') => `<path class="sk-s" d="M${x} ${y} V${y + 50}"/><rect class="sk-s" x="${x - 6}" y="${y + 12}" width="12" height="26"/>${label ? text(x + 12, y + 30, label, 'start') : ''}`;
/** Kaçak akım rölesi (2 kutuplu, L ve N): sol kutup x, sağ kutup x+30; üst y, alt y+50. */
export const rcd = (x, y, label = '') =>
  `<path class="sk-s" d="M${x} ${y} V${y + 15} M${x} ${y + 35} V${y + 50} M${x} ${y + 35} L${x - 9} ${y + 17} M${x + 30} ${y} V${y + 15} M${x + 30} ${y + 35} V${y + 50} M${x + 30} ${y + 35} L${x + 21} ${y + 17}"/><path class="sk-s hb-dash" d="M${x - 6} ${y + 26} H${x + 36}"/><ellipse class="sk-s" cx="${x + 15}" cy="${y + 44}" rx="22" ry="5"/>${label ? text(x + 42, y + 30, label, 'start') : ''}`;
/** Normalde açık kontak (NO): üst (x,y), alt (x,y+40). */
export const contactNO = (x, y, label = '') =>
  `<path class="sk-s" d="M${x} ${y} V${y + 12} M${x} ${y + 28} V${y + 40} M${x} ${y + 28} L${x - 9} ${y + 12}"/>${label ? text(x + 8, y + 24, label, 'start') : ''}`;
/** Normalde kapalı kontak (NC): üst (x,y), alt (x,y+40). */
export const contactNC = (x, y, label = '') =>
  `<path class="sk-s" d="M${x} ${y} V${y + 12} M${x} ${y + 28} V${y + 40} M${x} ${y + 28} L${x + 9} ${y + 10} M${x} ${y + 12} H${x + 10}"/>${label ? text(x + 14, y + 24, label, 'start') : ''}`;
/** Buton (NO ya da NC): kontak + basma işareti. */
export const push = (x, y, label = '', nc = false) =>
  `${nc ? contactNC(x, y) : contactNO(x, y)}<path class="sk-s" d="M${x - 5} ${y + 20} H${x - 18} M${x - 18} ${y + 15} V${y + 25}"/>${label ? text(x + 14, y + 24, label, 'start') : ''}`;
/** Kontaktör / röle bobini: üst (x,y), alt (x,y+40). */
export const coil = (x, y, label = '') => `<path class="sk-s" d="M${x} ${y} V${y + 12} M${x} ${y + 28} V${y + 40}"/><rect class="sk-s" x="${x - 12}" y="${y + 12}" width="24" height="16"/>${label ? text(x + 18, y + 24, label, 'start') : ''}`;
/** Termik röle (aşırı akım) elemanı: üst (x,y), alt (x,y+40). */
export const thermal = (x, y, label = '') =>
  `<path class="sk-s" d="M${x} ${y} V${y + 10} M${x} ${y + 30} V${y + 40}"/><rect class="sk-s" x="${x - 9}" y="${y + 10}" width="18" height="20"/><path class="sk-s" d="M${x} ${y + 10} V${y + 16} H${x + 5} V${y + 24} H${x} V${y + 30}"/>${label ? text(x + 14, y + 24, label, 'start') : ''}`;
/** Motor: daire içinde M ve faz sayısı. */
export const motor = (x, y, label = 'M', sub = '3~') =>
  `<circle class="sk-s" cx="${x}" cy="${y}" r="18"/><text x="${x}" y="${y + 1}" text-anchor="middle" class="sk-m">${esc(label)}</text><text x="${x}" y="${y + 12}" text-anchor="middle" class="hb-sm">${esc(sub)}</text>`;
/** Topraklama sembolü (x,y üst uç). */
export const earth = (x, y) => `<path class="sk-s" d="M${x} ${y} V${y + 8} M${x - 10} ${y + 8} H${x + 10} M${x - 6} ${y + 12} H${x + 6} M${x - 2} ${y + 16} H${x + 2}"/>`;
/** Transformatör sargısı çifti (yatay): sol sargı merkez x, y. */
export const trafo = (x, y, label = '') => `<circle class="sk-s" cx="${x - 8}" cy="${y}" r="13"/><circle class="sk-s" cx="${x + 8}" cy="${y}" r="13"/>${label ? text(x, y - 18, label) : ''}`;

/** İletken renk açıklaması (x,y sol üst). kinds: ['L1','N','PE', ...] */
export function legend(x, y, kinds = ['L1', 'N', 'PE']) {
  const names = { L1: 'L / L1 kahverengi', L2: 'L2 siyah', L3: 'L3 gri', N: 'N mavi', PE: 'PE yeşil-sarı', ctl: 'kumanda', 'dc+': 'DC +', 'dc-': 'DC −' };
  return kinds.map((k, i) => `${wire(k, [[x, y + i * 13], [x + 18, y + i * 13]])}${small(x + 22, y + i * 13 + 3, names[k] || k, 'start')}`).join('');
}
