// Videolu anlatımlar için ortak çizim parçaları (başlık kartı, özet kartı, pil, ampul, akan yükler…)
import { el, ease, fade, along, C } from '../../ui/lesson-video.js';

// ---------------------------------------------------------------- ortak çizim parçaları

export const title = (main, sub, icon = 'bolt') => ({
  d: 5.5,
  cap: `<b>${main}</b> ${sub}`,
  build(g, k) {
    k.t = el(g, 'text', { x: 640, y: 330, 'text-anchor': 'middle', fill: C.text, 'font-size': 60, 'font-weight': 700 }, main);
    k.s = el(g, 'text', { x: 640, y: 390, 'text-anchor': 'middle', fill: C.muted, 'font-size': 30 }, sub);
    k.l = el(g, 'rect', { x: 540, y: 420, width: 0, height: 5, rx: 2.5, fill: C.orange });
    k.i =
      icon === 'bolt'
        ? el(g, 'path', { d: 'M650 150 l-40 70 h34 l-22 62 l58 -84 h-36 l26 -48 z', fill: C.orange })
        : el(g, 'text', { x: 640, y: 250, 'text-anchor': 'middle', 'font-size': 90 }, icon);
  },
  draw(t, g, k) {
    const a = ease(fade(t, 0.2, 1.2));
    k.t.setAttribute('opacity', a);
    k.t.setAttribute('transform', `translate(0 ${(1 - a) * 20})`);
    k.s.setAttribute('opacity', ease(fade(t, 0.8, 1.8)));
    k.l.setAttribute('width', 200 * ease(fade(t, 1.2, 2.2)));
    k.i.setAttribute('opacity', ease(fade(t, 1.4, 2.2)) * (0.8 + 0.2 * Math.sin(t * 5)));
  },
});

/** Dikdörtgen döngü üzerinde akan yükler (u = hız·t) */
export function flow(g, loop, n, { r = 6, color = C.blue } = {}) {
  return Array.from({ length: n }, () => el(g, 'circle', { r, fill: color }));
}
export function placeFlow(dots, loop, u, opacity = 1) {
  dots.forEach((d, i) => {
    const p = along(loop, u + i / dots.length);
    d.setAttribute('cx', p[0]);
    d.setAttribute('cy', p[1]);
    // pil kutusunun (x≈330, y≈370) üstünden geçenleri gizle
    const onBattery = Math.abs(p[0] - 330) < 34 && Math.abs(p[1] - 370) < 54;
    d.setAttribute('opacity', onBattery ? 0 : opacity);
  });
}
export const battery = (g, x, y, label = '9V') => {
  el(g, 'rect', { x: x - 30, y: y - 50, width: 60, height: 100, rx: 8, fill: C.panel, stroke: C.orange, 'stroke-width': 4 });
  el(g, 'text', { x, y: y + 9, 'text-anchor': 'middle', fill: C.orange, 'font-size': 26, 'font-weight': 700 }, label);
};
export const bulb = (g, x, y) => {
  const glow = el(g, 'circle', { cx: x, cy: y, r: 90, fill: '#fde68a', opacity: 0 });
  const b = el(g, 'circle', { cx: x, cy: y, r: 42, fill: C.dim, stroke: C.text, 'stroke-width': 4 });
  el(g, 'path', { d: `M${x - 18} ${y} q9 -22 18 0 q9 22 18 0`, fill: 'none', stroke: C.amber, 'stroke-width': 4 });
  return { glow, b, set: (v, t = 0) => { glow.setAttribute('opacity', v * (0.35 + 0.05 * Math.sin(t * 8))); b.setAttribute('fill', v > 0.1 ? '#fde68a' : C.dim); } };
};
export const big = (g, x, y, size = 40, color = C.text) => el(g, 'text', { x, y, 'text-anchor': 'middle', fill: color, 'font-size': size, 'font-weight': 700 });
export const summary = (rows, cap) => ({
  d: 10,
  cap,
  build(g, k) {
    k.rows = rows.map((r, i) => {
      const gg = el(g, 'g', { opacity: 0 });
      const y = 360 - (rows.length * 120) / 2 + i * 120;
      el(gg, 'rect', { x: 240, y, width: 800, height: 96, rx: 18, fill: C.panel, stroke: r[3], 'stroke-width': 3 });
      el(gg, 'text', { x: 290, y: y + 60, 'font-size': 38, fill: r[3] }, r[0]);
      el(gg, 'text', { x: 350, y: y + 60, 'font-size': 32, 'font-weight': 700, fill: C.text }, r[1]);
      el(gg, 'text', { x: 1010, y: y + 60, 'text-anchor': 'end', 'font-size': 27, fill: C.muted }, r[2]);
      return gg;
    });
  },
  draw(t, g, k) {
    k.rows.forEach((r, i) => {
      const a = ease(fade(t, 0.3 + i * 0.6, 1 + i * 0.6));
      r.setAttribute('opacity', a);
      r.setAttribute('transform', `translate(${(1 - a) * -40} 0)`);
    });
  },
});

export const LOOP = [[330, 230], [950, 230], [950, 510], [330, 510]];

export function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}
export function mix(a, b, f) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * f)).join(',')})`;
}

/** Zikzak direnç sembolü (yatay ya da dikey), etiketiyle */
export function resistor(g, x, y, label = '', { vertical = false, color = C.text, w = 4 } = {}) {
  const gg = el(g, 'g', { transform: `translate(${x} ${y})${vertical ? ' rotate(90)' : ''}` });
  const body = el(gg, 'path', { d: 'M-50 0 H-30 L-24 -14 L-12 14 L0 -14 L12 14 L24 -14 L30 0 H50', fill: 'none', stroke: color, 'stroke-width': w, 'stroke-linejoin': 'round' });
  const lab = label ? el(g, 'text', { x: vertical ? x + 26 : x, y: vertical ? y + 8 : y - 24, 'text-anchor': vertical ? 'start' : 'middle', fill: C.text, 'font-size': 24, 'font-weight': 600 }, label) : null;
  return { gg, body, lab };
}
/** Küçük yuvarlak ölçü aleti (A ya da V) ve okuma metni */
export function meterBadge(g, x, y, letter = 'A', color = C.green, r = 40) {
  const gg = el(g, 'g');
  el(gg, 'circle', { cx: x, cy: y, r, fill: '#18181b', stroke: color, 'stroke-width': 4 });
  el(gg, 'text', { x, y: y - 6, 'text-anchor': 'middle', fill: color, 'font-size': 26, 'font-weight': 800 }, letter);
  const read = el(gg, 'text', { x, y: y + 22, 'text-anchor': 'middle', fill: C.text, 'font-size': 18, 'font-family': 'JetBrains Mono, monospace' });
  return { gg, read };
}
/** Türkçe ondalık biçim */
export const tr = (v, d = 2) => v.toFixed(d).replace('.', ',');
