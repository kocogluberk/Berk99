// Mühendislik analizi grafikleri: SVG çizgi grafiği (doğrusal/logaritmik x), histogram ve yatay çubuk.
// Aynı işlev hem ekranda (CSS değişkenleriyle) hem raporda (sabit açık tema renkleriyle) kullanılır.
import { niceTicks, siFmt } from './data-core.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const SCREEN = { s: ['var(--en-s1)', 'var(--en-s2)', 'var(--en-s3)'], ink: 'var(--text)', dim: 'var(--muted)', grid: 'var(--line)', bg: 'none', bad: 'var(--en-bad)' };
export const PRINT = { s: ['#257de0', '#f47230', '#00b894'], ink: '#191919', dim: '#555555', grid: '#dddddd', bg: '#ffffff', bad: '#dc3c3d' };
const DASH = ['', '7 4', '2 3'];
const FONT = 'font-family="system-ui, sans-serif"';

function frame({ w, h, m, x0, x1, y0, y1, logX, xTicks, yTicks, xLabel, yLabel, c, fy = (v) => siFmt(v) }) {
  const pw = w - m.l - m.r;
  const ph = h - m.t - m.b;
  const lx = (v) => (logX ? Math.log10(v) : v);
  const X = (v) => m.l + ((lx(v) - lx(x0)) / (lx(x1) - lx(x0) || 1)) * pw;
  const Y = (v) => m.t + ph - ((v - y0) / (y1 - y0 || 1)) * ph;
  const L = [];
  for (const v of yTicks) L.push(`<line x1="${m.l}" x2="${w - m.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${c.grid}"/><text x="${m.l - 7}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${c.dim}" ${FONT}>${esc(fy(v))}</text>`);
  let dx = 3;
  while (dx < 7 && new Set(xTicks.map((v) => siFmt(v, dx))).size < xTicks.length) dx++;
  for (const v of xTicks) L.push(`<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="${m.t}" y2="${m.t + ph}" stroke="${c.grid}"/><text x="${X(v).toFixed(1)}" y="${m.t + ph + 16}" text-anchor="middle" font-size="11" fill="${c.dim}" ${FONT}>${esc(siFmt(v, dx))}</text>`);
  L.push(`<text x="${m.l + pw / 2}" y="${h - 4}" text-anchor="middle" font-size="12" fill="${c.dim}" ${FONT}>${esc(xLabel)}</text>`);
  if (yLabel) L.push(`<text x="${m.l}" y="${m.t - 8}" font-size="12" fill="${c.dim}" ${FONT}>${esc(yLabel)}</text>`);
  return { X, Y, pw, ph, body: L.join('') };
}

function xTicksOf(x0, x1, logX) {
  if (!logX) return niceTicks(x0, x1, 7);
  const d0 = Math.ceil(Math.log10(x0) - 1e-9);
  const d1 = Math.floor(Math.log10(x1) + 1e-9);
  const st = Math.max(1, Math.ceil((d1 - d0) / 8));
  const out = [];
  for (let d = d0; d <= d1; d += st) out.push(10 ** d);
  if (out.length < 2) return [x0, Math.sqrt(x0 * x1), x1];
  return out;
}

/** Uzun kayıtta her piksel için en küçük/en büyük korunur (tepeler kaybolmaz) */
function thin(x, y, max) {
  const n = x.length;
  if (n <= max * 2) return x.map((v, i) => [v, y[i]]);
  const out = [];
  const st = n / max;
  for (let k = 0; k < max; k++) {
    let lo = -1;
    let hi = -1;
    for (let i = Math.floor(k * st); i < Math.min(n, Math.floor((k + 1) * st)); i++) {
      if (!Number.isFinite(y[i])) continue;
      if (lo < 0 || y[i] < y[lo]) lo = i;
      if (hi < 0 || y[i] > y[hi]) hi = i;
    }
    if (lo < 0) continue;
    for (const i of lo < hi ? [lo, hi] : lo === hi ? [lo] : [hi, lo]) out.push([x[i], y[i]]);
  }
  return out;
}

/**
 * @param o { x, series: { name, y, dash? }[], logX, xLabel, yLabel, w, h, marks: { x?, y?, label }[], colors }
 * Açıklama yalnız birden çok seri varken çizilir.
 */
export function lineChart({ x, series, logX = false, xLabel = '', yLabel = '', w = 860, h = 300, marks = [], colors = SCREEN }) {
  const c = colors;
  const m = { l: 62, r: 18, t: series.length > 1 ? 44 : 26, b: 40 };
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const s of series) for (const v of s.y) if (Number.isFinite(v)) {
    if (v < y0) y0 = v;
    if (v > y1) y1 = v;
  }
  if (!Number.isFinite(y0)) [y0, y1] = [0, 1];
  // sabit eğride çözücü gürültüsü tüm ekseni doldurmasın
  const pad = Math.max((y1 - y0) * 0.06, Math.abs(y1) * 1e-4, 1e-15);
  y0 -= pad;
  y1 += pad;
  const x0 = x[0];
  const x1 = x.at(-1);
  const yT = niceTicks(y0, y1, 5);
  // komşu işaretler aynı yazıya yuvarlanıyorsa (ör. 4,9998 / 5,0002) fazla basamak göster
  let dg = 3;
  while (dg < 7 && new Set(yT.map((v) => siFmt(v, dg))).size < yT.length) dg++;
  const F = frame({ w, h, m, x0, x1, y0, y1, logX, xTicks: xTicksOf(x0, x1, logX), yTicks: yT, xLabel, yLabel, c, fy: (v) => siFmt(v, dg) });
  const L = [`<rect width="${w}" height="${h}" fill="${c.bg}"/>`, F.body];
  marks.forEach((k) => {
    if (k.x != null && k.x >= x0 && k.x <= x1) L.push(`<line x1="${F.X(k.x).toFixed(1)}" x2="${F.X(k.x).toFixed(1)}" y1="${m.t}" y2="${m.t + F.ph}" stroke="${c.dim}" stroke-dasharray="4 4"/><text x="${(F.X(k.x) + (F.X(k.x) > w * 0.75 ? -5 : 5)).toFixed(1)}" y="${m.t + F.ph - 8}" text-anchor="${F.X(k.x) > w * 0.75 ? 'end' : 'start'}" font-size="11" fill="${c.ink}" ${FONT}>${esc(k.label)}</text>`);
  });
  series.forEach((s, i) => {
    const pts = thin(x, s.y, Math.round(F.pw));
    let d = '';
    let pen = false;
    for (const [a, b] of pts) {
      if (!Number.isFinite(b)) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${F.X(a).toFixed(1)} ${F.Y(b).toFixed(1)}`;
      pen = true;
    }
    L.push(`<path d="${d}" fill="none" stroke="${c.s[i % 3]}" stroke-width="2" stroke-linejoin="round" ${DASH[i] ? `stroke-dasharray="${DASH[i]}"` : ''}/>`);
  });
  if (series.length > 1) {
    let lx = m.l;
    series.forEach((s, i) => {
      L.push(`<line x1="${lx}" x2="${lx + 20}" y1="12" y2="12" stroke="${c.s[i % 3]}" stroke-width="2.5" ${DASH[i] ? `stroke-dasharray="${DASH[i]}"` : ''}/><text x="${lx + 26}" y="16" font-size="12" fill="${c.ink}" ${FONT}>${esc(s.name)}</text>`);
      lx += 46 + s.name.length * 7.2;
    });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(yLabel || series[0]?.name)}">${L.join('')}</svg>`;
}

/** Çizginin üstüne imleç ve değer kutusu ekler (kap: position relative) */
export function hoverLine(box, { x, series, logX, xUnit = '', unit = '', w = 860, h = 300 }) {
  const svg = box.querySelector('svg');
  if (!svg) return;
  const tip = document.createElement('div');
  tip.className = 'en-tip';
  tip.hidden = true;
  const cur = document.createElement('div');
  cur.className = 'en-cur';
  cur.hidden = true;
  box.append(cur, tip);
  const ml = 62;
  const pw = w - ml - 18;
  const lx = (v) => (logX ? Math.log10(v) : v);
  const move = (e) => {
    const r = svg.getBoundingClientRect();
    const u = Math.min(1, Math.max(0, (((e.clientX - r.left) / r.width) * w - ml) / pw));
    const v = lx(x[0]) + u * (lx(x.at(-1)) - lx(x[0]));
    let lo = 0;
    let hi = x.length - 1;
    while (hi - lo > 1) {
      const k = (lo + hi) >> 1;
      if (lx(x[k]) <= v) lo = k;
      else hi = k;
    }
    const i = v - lx(x[lo]) < lx(x[hi]) - v ? lo : hi;
    const px = ((ml + ((lx(x[i]) - lx(x[0])) / (lx(x.at(-1)) - lx(x[0]) || 1)) * pw) / w) * r.width;
    cur.hidden = tip.hidden = false;
    cur.style.left = `${px}px`;
    cur.style.height = `${r.height * (1 - 40 / h)}px`;
    tip.innerHTML = `<b>${esc(siFmt(x[i], 4))}${esc(xUnit)}</b>${series.map((s, k) => `<span><i style="background:var(--en-s${(k % 3) + 1})"></i>${series.length > 1 ? `${esc(s.name)} ` : ''}<em>${esc(siFmt(s.y[i], 4))}${esc(s.unit ?? unit)}</em></span>`).join('')}`;
    tip.style.left = `${px > r.width * 0.65 ? px - tip.offsetWidth - 10 : px + 10}px`;
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', move);
  box.addEventListener('pointerleave', () => (cur.hidden = tip.hidden = true));
}

/** Histogram + sınır çizgileri. bins: histogram() çıktısı */
export function histChart({ bins, limits = {}, nominal, xLabel, yLabel, names = {}, w = 860, h = 280, colors = SCREEN }) {
  const c = colors;
  const m = { l: 62, r: 18, t: 30, b: 40 };
  const vals = [bins[0].x0, bins.at(-1).x1, nominal, limits.lo, limits.hi].filter((v) => v != null && Number.isFinite(v));
  let x0 = Math.min(...vals);
  let x1 = Math.max(...vals);
  const p = (x1 - x0) * 0.04 || 1e-12;
  x0 -= p;
  x1 += p;
  const y1 = Math.max(...bins.map((b) => b.n)) * 1.08;
  const F = frame({ w, h, m, x0, x1, y0: 0, y1, xTicks: niceTicks(x0, x1, 7), yTicks: niceTicks(0, y1, 4).filter(Number.isInteger), xLabel, yLabel, c, fy: String });
  const L = [`<rect width="${w}" height="${h}" fill="${c.bg}"/>`, F.body];
  for (const b of bins) {
    if (!b.n) continue;
    const a = F.X(b.x0) + 1;
    const e = F.X(b.x1) - 1;
    const y = F.Y(b.n);
    const mid = (b.x0 + b.x1) / 2;
    const out = (limits.lo != null && mid < limits.lo) || (limits.hi != null && mid > limits.hi);
    L.push(`<rect x="${a.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1, e - a).toFixed(1)}" height="${(m.t + F.ph - y).toFixed(1)}" rx="2" fill="${out ? c.bad : c.s[0]}"><title>${esc(`${siFmt(b.x0, 4)} … ${siFmt(b.x1, 4)}: ${b.n}`)}</title></rect>`);
  }
  let row = 0;
  for (const [v, label] of [[nominal, names.nominal || 'Nominal'], [limits.lo, names.lo || 'Alt sınır'], [limits.hi, names.hi || 'Üst sınır']]) {
    if (v == null) continue;
    const X = F.X(v);
    const end = X > w * 0.75;
    L.push(`<line x1="${X.toFixed(1)}" x2="${X.toFixed(1)}" y1="${m.t}" y2="${m.t + F.ph}" stroke="${c.ink}" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${(X + (end ? -5 : 5)).toFixed(1)}" y="${m.t + 12 + 14 * row++}" text-anchor="${end ? 'end' : 'start'}" font-size="11" fill="${c.ink}" ${FONT}>${esc(label)}</text>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(xLabel)}">${L.join('')}</svg>`;
}

/** SVG → PNG (rapor/Word için). @returns {Promise<{ b64, w, h }>} */
export async function svgToPng(svg, w, h, scale = 2) {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * scale);
  cv.height = Math.round(h * scale);
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(img, 0, 0, cv.width, cv.height);
  return { b64: cv.toDataURL('image/png').split(',')[1], w: cv.width, h: cv.height };
}
