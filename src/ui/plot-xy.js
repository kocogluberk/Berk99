// Mühendislik analizi grafikleri: SVG çizgi grafiği (doğrusal/logaritmik x), histogram ve yatay çubuk.
// Aynı işlev hem ekranda (CSS değişkenleriyle) hem raporda (sabit açık tema renkleriyle) kullanılır.
import { niceTicks, siFmt } from './data-core.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const SCREEN = { s: ['var(--en-s1)', 'var(--en-s2)', 'var(--en-s3)'], ink: 'var(--text)', dim: 'var(--muted)', grid: 'var(--line)', bg: 'none', bad: 'var(--en-bad)' };
export const PRINT = { s: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'], ink: '#191919', dim: '#555555', grid: '#dddddd', bg: '#ffffff', bad: '#dc3c3d' };
/** Siyah-beyaz baskı: seriler yalnız çizgi biçimiyle ayrılır */
export const MONO = { s: ['#000000'], ink: '#000000', dim: '#444444', grid: '#d4d4d4', bg: '#ffffff', bad: '#9a9a9a' };
/** Seri desenleri: düz, kesikli, noktalı, çizgi-nokta, uzun kesikli… */
export const DASH = ['', '7 4', '2 3', '10 3 2 3', '14 4', '5 2 1 2 1 2', '1 5', '12 3 4 3'];
const FONT = 'font-family="system-ui, sans-serif"';

function frame({ w, h, m, x0, x1, y0, y1, logX, xTicks, yTicks, xLabel, yLabel, c, fy = (v) => siFmt(v) }) {
  const pw = w - m.l - m.r;
  const ph = h - m.t - m.b;
  const lx = (v) => (logX ? Math.log10(v) : v);
  const X = (v) => m.l + ((lx(v) - lx(x0)) / (lx(x1) - lx(x0) || 1)) * pw;
  const Y = (v) => m.t + ph - ((v - y0) / (y1 - y0 || 1)) * ph;
  const L = [];
  const gl = c.noGrid ? 'none' : c.grid;
  for (const v of yTicks) L.push(`<line x1="${m.l}" x2="${w - m.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${gl}"/><text x="${m.l - 7}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="${c.dim}" ${FONT}>${esc(fy(v))}</text>`);
  let dx = 3;
  while (dx < 7 && new Set(xTicks.map((v) => siFmt(v, dx))).size < xTicks.length) dx++;
  for (const v of xTicks) L.push(`<line x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="${m.t}" y2="${m.t + ph}" stroke="${gl}"/><text x="${X(v).toFixed(1)}" y="${m.t + ph + 16}" text-anchor="middle" font-size="11" fill="${c.dim}" ${FONT}>${esc(siFmt(v, dx))}</text>`);
  L.push(`<text x="${m.l + pw / 2}" y="${h - 4}" text-anchor="middle" font-size="12" fill="${c.dim}" ${FONT}>${esc(xLabel)}</text>`);
  if (c.noGrid) L.push(`<path d="M${m.l} ${m.t}V${m.t + ph}H${w - m.r}" fill="none" stroke="${c.dim}"/>`);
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

/** Açıklama satırları: genişliğe göre alt satıra geçer */
function legend(series, w, l, r) {
  const items = [];
  let lx = l;
  let row = 0;
  series.forEach((s, i) => {
    if (!s.name) return;
    const need = 34 + s.name.length * 6.8;
    if (lx > l && lx + need > w - r) {
      lx = l;
      row++;
    }
    items.push({ s, i, x: lx, y: 12 + row * 17 });
    lx += need + 12;
  });
  return { items, rows: items.length ? row + 1 : 0 };
}

/**
 * @param o { x, series: { name, y, x?, step?, points?, c?, dash? }[], logX, xLabel, yLabel, w, h, marks: { x?, y?, label }[], colors, xMin, xMax, yMin, yMax, lw }
 * Seri kendi x dizisini taşıyabilir. c: renk/çizgi sırası (eğri uydurma, verisiyle aynı renkte kalsın diye).
 * marks: yalnız x → dikey çizgi, yalnız y → yatay çizgi, ikisi → nokta. Açıklama yalnız birden çok seri varken çizilir.
 */
export function lineChart({ x, series, logX = false, xLabel = '', yLabel = '', w = 860, h = 300, marks = [], colors = SCREEN, xMin, xMax, yMin, yMax, lw = 2 }) {
  const c = colors;
  const lg = series.length > 1 ? legend(series, w, 62, 18) : { items: [], rows: 0 };
  const m = { l: 62, r: 18, t: 26 + (lg.rows ? 1 + lg.rows * 17 : 0), b: 40 };
  let y0 = yMin ?? Infinity;
  let y1 = yMax ?? -Infinity;
  let x0 = xMin ?? Infinity;
  let x1 = xMax ?? -Infinity;
  for (const s of series) {
    const sx = s.x || x;
    if (sx.length) {
      x0 = Math.min(x0, sx[0]);
      x1 = Math.max(x1, sx.at(-1));
    }
    for (const v of s.y) if (Number.isFinite(v)) {
      if (v < y0) y0 = v;
      if (v > y1) y1 = v;
    }
  }
  if (!Number.isFinite(x0)) [x0, x1] = [0, 1];
  if (!Number.isFinite(y0) || !Number.isFinite(y1)) [y0, y1] = [0, 1];
  if (x1 === x0 && !logX) [x0, x1] = [x0 - 1, x1 + 1];
  // sabit eğride çözücü gürültüsü tüm ekseni doldurmasın
  const pad = Math.max((y1 - y0) * 0.06, Math.abs(y1) * 1e-4, 1e-15);
  if (yMin == null || y0 < yMin) y0 -= pad;
  if (yMax == null || y1 > yMax) y1 += pad;
  const yT = niceTicks(y0, y1, 5);
  // komşu işaretler aynı yazıya yuvarlanıyorsa (ör. 4,9998 / 5,0002) fazla basamak göster
  let dg = 3;
  while (dg < 7 && new Set(yT.map((v) => siFmt(v, dg))).size < yT.length) dg++;
  const F = frame({ w, h, m, x0, x1, y0, y1, logX, xTicks: xTicksOf(x0, x1, logX), yTicks: yT, xLabel, yLabel, c, fy: (v) => siFmt(v, dg) });
  const L = [`<rect width="${w}" height="${h}" fill="${c.bg}"/>`, F.body];
  const inX = (v) => v != null && v >= x0 && v <= x1;
  const lbl = (px, py, end, s) => `<text x="${px.toFixed(1)}" y="${py.toFixed(1)}" text-anchor="${end ? 'end' : 'start'}" font-size="11" fill="${c.ink}" ${FONT}>${esc(s)}</text>`;
  marks.forEach((k) => {
    if (k.y != null) {
      if (k.y < y0 || k.y > y1 || (k.x != null && !inX(k.x))) return;
      const Y = F.Y(k.y);
      if (k.x == null) L.push(`<line x1="${m.l}" x2="${w - m.r}" y1="${Y.toFixed(1)}" y2="${Y.toFixed(1)}" stroke="${c.dim}" stroke-dasharray="4 4"/>${lbl(w - m.r - 4, Y - 5, true, k.label)}`);
      return;
    }
    if (inX(k.x)) L.push(`<line x1="${F.X(k.x).toFixed(1)}" x2="${F.X(k.x).toFixed(1)}" y1="${m.t}" y2="${m.t + F.ph}" stroke="${c.dim}" stroke-dasharray="4 4"/>${lbl(F.X(k.x) + (F.X(k.x) > w * 0.75 ? -5 : 5), m.t + F.ph - 8, F.X(k.x) > w * 0.75, k.label)}`);
  });
  const look = (s, i) => {
    const k = s.c ?? i;
    const d = s.dash ?? DASH[k % DASH.length];
    return { col: c.s[k % c.s.length], dash: d ? `stroke-dasharray="${d}"` : '' };
  };
  series.forEach((s, i) => {
    const { col, dash } = look(s, i);
    if (s.points) {
      const sx = s.x || x;
      L.push(sx.map((a, k) => (Number.isFinite(s.y[k]) ? `<circle cx="${F.X(a).toFixed(1)}" cy="${F.Y(s.y[k]).toFixed(1)}" r="3.2" fill="${(s.c ?? i) % 2 ? c.bg : col}" stroke="${col}" stroke-width="1.5"/>` : '')).join(''));
      if (s.points === 'only') return;
    }
    let d = '';
    let py = null;
    for (const [a, b] of thin(s.x || x, s.y, Math.round(F.pw))) {
      if (!Number.isFinite(b)) {
        py = null;
        continue;
      }
      if (py != null && s.step) d += `L${F.X(a).toFixed(1)} ${F.Y(py).toFixed(1)}`;
      d += `${py != null ? 'L' : 'M'}${F.X(a).toFixed(1)} ${F.Y(b).toFixed(1)}`;
      py = b;
    }
    L.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${lw}" stroke-linejoin="round" ${dash}/>`);
  });
  // nokta işaretleri çizgilerin üstünde
  for (const k of marks) if (k.y != null && inX(k.x) && k.y >= y0 && k.y <= y1) {
    const end = F.X(k.x) > w * 0.75;
    L.push(`<circle cx="${F.X(k.x).toFixed(1)}" cy="${F.Y(k.y).toFixed(1)}" r="4.5" fill="${c.ink}" stroke="${c.bg === 'none' ? 'none' : c.bg}" stroke-width="1.5"/>${lbl(F.X(k.x) + (end ? -8 : 8), F.Y(k.y) + 16, end, k.label)}`);
  }
  for (const { s, i, x: lx, y } of lg.items) {
    const { col, dash } = look(s, i);
    L.push(`${s.points === 'only' ? `<circle cx="${lx + 11}" cy="${y}" r="3.2" fill="${(s.c ?? i) % 2 ? c.bg : col}" stroke="${col}" stroke-width="1.5"/>` : `<line x1="${lx}" x2="${lx + 22}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="2.5" ${dash}/>`}<text x="${lx + 28}" y="${y + 4}" font-size="12" fill="${c.ink}" ${FONT}>${esc(s.name)}</text>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(yLabel || series[0]?.name)}">${L.join('')}</svg>`;
}

/** Zamanlama diyagramı. rows: { name, ev: [t, 0|1][] } — ilk olay başlangıç seviyesidir */
export function logicChart({ rows, t0, t1, xLabel, w = 860, h = 300, colors = PRINT, lw = 2 }) {
  const c = colors;
  const m = { l: 92, r: 18, t: 12, b: 40 };
  const F = frame({ w, h, m, x0: t0, x1: t1, y0: 0, y1: 1, xTicks: niceTicks(t0, t1, 8), yTicks: [], xLabel, c });
  const L = [`<rect width="${w}" height="${h}" fill="${c.bg}"/>`, F.body];
  const rh = F.ph / rows.length;
  rows.forEach((r, k) => {
    const top = m.t + k * rh;
    const Y = (v) => top + (v ? rh * 0.2 : rh * 0.8);
    L.push(`<line x1="${m.l}" x2="${w - m.r}" y1="${(top + rh).toFixed(1)}" y2="${(top + rh).toFixed(1)}" stroke="${c.noGrid ? 'none' : c.grid}"/><text x="${m.l - 8}" y="${(top + rh / 2 + 4).toFixed(1)}" text-anchor="end" font-size="12" fill="${c.ink}" ${FONT}>${esc(r.name)}</text>`);
    if (!r.ev.length) return;
    let d = `M${F.X(Math.max(t0, r.ev[0][0])).toFixed(1)} ${Y(r.ev[0][1]).toFixed(1)}`;
    for (const [t, v] of r.ev.slice(1)) d += `H${F.X(Math.min(t1, t)).toFixed(1)}V${Y(v).toFixed(1)}`;
    L.push(`<path d="${d}H${(w - m.r).toFixed(1)}" fill="none" stroke="${c.s[0]}" stroke-width="${lw}" stroke-linejoin="round"/>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(xLabel)}">${L.join('')}</svg>`;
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
