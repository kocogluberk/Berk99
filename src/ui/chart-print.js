// Grafik yazdırma penceresi: uygulamadaki her grafiği beyaz zeminde, veriden yeniden çizer; yazıcı, PDF, PNG, SVG ve Word çıktısı verir.
// Grafik türleri: { title, kind: 'line' | 'hist' | 'logic' | 'svg', ...çizim alanları, wave?, table?, note? }
//   wave: true → seri başına en küçük / en büyük / ortalama / RMS tablosu eklenir · table: { head, rows } → hazır ölçüm tablosu
import { lineChart, histChart, logicChart, svgToPng, PRINT, MONO, DASH } from './plot-xy.js';
import { siFmt } from './data-core.js';
import { reportDocx } from '../export/report.js';
import { makeZip, toBase64 } from '../pcb/zip.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const PAPER = { A4: [210, 297], A3: [297, 420], Letter: [216, 279] };
const PER = [1, 2, 3, 4, 6];
const U = 0.25; // bir çizim birimi (mm): yazı boyu kâğıtta hep aynı kalır
const ROW = 5.2; // tablo satırı (mm)
const KEY = 'devre3b.print';
const META = 'devre3b.eng.report'; // hazırlayan ve kurum, analiz raporuyla ortak
const LW = { thin: 1.3, normal: 2, bold: 3 };

const num = (v, unit = '', d = 4) => {
  if (v == null || !Number.isFinite(v)) return '—';
  const s = siFmt(Math.abs(v) < 5e-13 ? 0 : v, d);
  return `${s}${unit && !/[a-zµ]$/i.test(s) ? ' ' : ''}${unit}`;
};

/** Zamana göre ağırlıklı dalga ölçümleri (örnek aralığı eşit olmasa da doğru) */
export function waveMeasure(x, y) {
  let [min, max, area, sq, T] = [Infinity, -Infinity, 0, 0, 0];
  for (let i = 0; i < y.length; i++) {
    if (!Number.isFinite(y[i])) continue;
    min = Math.min(min, y[i]);
    max = Math.max(max, y[i]);
    if (!i || !Number.isFinite(y[i - 1])) continue;
    const dt = x[i] - x[i - 1];
    if (!(dt > 0)) continue;
    T += dt;
    area += ((y[i] + y[i - 1]) / 2) * dt;
    sq += ((y[i] ** 2 + y[i] * y[i - 1] + y[i - 1] ** 2) / 3) * dt;
  }
  if (min === Infinity) return null;
  return { min, max, pp: max - min, mean: T ? area / T : min, rms: T ? Math.sqrt(sq / T) : Math.abs(min) };
}

export function measureTable(c, t) {
  if (c.table) return c.table;
  if (!c.wave) return null;
  const rows = c.series
    .map((s) => [s, waveMeasure(s.x || c.x, s.y)])
    .filter(([, m]) => m)
    .map(([s, m]) => [s.name || c.yLabel, ...[m.min, m.max, m.pp, m.mean, m.rms].map((v) => num(v, c.unit))]);
  return rows.length ? { head: [t('Sinyal'), t('En küçük'), t('En büyük'), t('Tepeden tepeye'), t('Ortalama'), 'RMS'], rows } : null;
}

/** Zaman ekseni kısa ise ms ya da µs olarak yazılır ("20 m (s)" yerine "20 (ms)") */
export function scaleTime(c) {
  if (!/\(s\)$/.test(c.xLabel || '') || c.logX) return c;
  const end = c.kind === 'logic' ? c.t1 : (c.xMax ?? Math.max(...c.series.map((s) => Math.abs((s.x || c.x).at(-1) ?? 0))));
  const [k, u] = end >= 1 || !(end > 0) ? [1, 's'] : end >= 1e-3 ? [1e3, 'ms'] : [1e6, 'µs'];
  if (k === 1) return c;
  const m = (v) => (v == null ? v : v * k);
  const out = { ...c, xLabel: c.xLabel.replace(/\(s\)$/, `(${u})`) };
  if (c.kind === 'logic') return { ...out, t0: m(c.t0), t1: m(c.t1), rows: c.rows.map((r) => ({ ...r, ev: r.ev.map(([t, v]) => [t * k, v]) })) };
  const x = c.x.map(m);
  return { ...out, x, xMin: m(c.xMin), xMax: m(c.xMax), marks: c.marks?.map((q) => ({ ...q, x: m(q.x) })), series: c.series.map((s) => (s.x ? { ...s, x: s.x === c.x ? x : s.x.map(m) } : s)) };
}

/** x ekseni boyunca eşit aralıklı en çok n satırlık değer tablosu */
export function valueTable(c, n) {
  if (c.kind && c.kind !== 'line') return null;
  c = scaleTime(c);
  const list = c.series.filter((s) => s.points !== false && !s.fit);
  if (!list.length) return null;
  const base = list[0].x || c.x;
  const cols = list.filter((s) => (s.x || c.x) === base);
  const N = base.length;
  if (!N) return null;
  const pick = [...new Set(Array.from({ length: Math.min(n, N) }, (_, k) => Math.round((k * (N - 1)) / Math.max(1, Math.min(n, N) - 1))))];
  const cell = (v) => (v == null || !Number.isFinite(v) ? '—' : String(Number(v.toPrecision(5))).replace('.', ','));
  return { head: [c.xLabel || 'x', ...cols.map((s) => s.name || c.yLabel || 'y')], rows: pick.map((i) => [cell(base[i]), ...cols.map((s) => cell(s.y[i]))]) };
}

/**
 * Ders şekillerindeki eğriler (data-s: eğri numarası, bkz. lessons/kit.js plot): renk yerine çizgi deseniyle ayrılır.
 * Zaten kesikli çizilen ilk eğri kendi desenini korur; göstergenin soluna aynı desende örnek çizgi konur.
 */
function monoCurves(svg) {
  const dashOf = (tag) => (tag.match(/stroke-dasharray\s*[:=]\s*"?\s*([\d.][^;"]*)/)?.[1] ?? '').replace(/px|,/g, ' ').trim().replace(/\s+/g, ' ');
  const own = new Map(); // eğri → özgün desen
  for (const [tag, id] of svg.matchAll(/<path\b[^>]*?\sdata-s="(\d+)"[^>]*>/g)) if (!own.has(id)) own.set(id, dashOf(tag));
  if (!own.size) return svg;
  const look = new Map();
  for (const [id, d] of own) if (d && ![...look.values()].includes(d)) look.set(id, d);
  // özgün kesikli çizgi varsa ona çok benzeyen "7 4" atlanır
  const free = DASH.filter((d) => !look.size || d !== DASH[1]);
  // önce düz çizilenler (ilki düz kalır), sonra deseni başka eğriyle çakışan kesikliler
  const rest = [...own.keys()].filter((id) => !look.has(id)).sort((a, b) => !!own.get(a) - !!own.get(b));
  if (own.get(rest[0])) free.shift();
  rest.forEach((id, i) => look.set(id, free[i % free.length]));
  const restyle = (tag, css) => {
    const drop = Object.keys(css).join('|');
    const keep = (tag.match(/\sstyle="([^"]*)"/)?.[1] ?? '').split(';').filter((q) => q.trim() && !new RegExp(`^\\s*(${drop})\\s*:`).test(q));
    const style = [...keep, ...Object.entries(css).map(([k, v]) => `${k}:${v}`)].join(';');
    return tag.replace(/\sstyle="[^"]*"/, '').replace(/\s*(\/?)>$/, ` style="${style}"$1>`);
  };
  const under = [];
  const legend = [];
  const body = svg
    .replace(/<path\b[^>]*?\sdata-s="(\d+)"[^>]*>/g, (tag, id) => restyle(tag, { stroke: '#000000', 'stroke-dasharray': look.get(id) || 'none' }))
    .replace(/(<text\b[^>]*?\sdata-s="(\d+)"[^>]*>)([\s\S]*?)<\/text>/g, (all, tag, id, inner) => {
      const x = Number(tag.match(/\sx="([-\d.]+)"/)?.[1]);
      const y = Number(tag.match(/\sy="([-\d.]+)"/)?.[1]);
      if (own.size < 2 || !Number.isFinite(x + y)) return `${restyle(tag, { fill: '#000000' })}${inner}</text>`;
      // gösterge en üste taşınır, altına beyaz gölgesi çizilir: siyah eğriler yazının ve örnek çizginin içinden geçmesin
      const write = (css) => `${restyle(tag.replace(/\sx="[-\d.]+"/, ` x="${x - 28}"`), css)}${inner.replace(/<tspan\b[^>]*>/g, (q) => restyle(q, css))}</text>`;
      const line = (w, c, d) => `<line x1="${x - 24}" x2="${x}" y1="${y - 3.5}" y2="${y - 3.5}" style="stroke:${c};stroke-width:${w};stroke-dasharray:${d}"/>`;
      under.push(line(10, '#ffffff', 'none') + write({ fill: '#ffffff', stroke: '#ffffff', 'stroke-width': 8, 'stroke-linejoin': 'round' }));
      legend.push(line(2, '#000000', look.get(id) || 'none') + write({ fill: '#000000' }));
      return '';
    });
  return body.replace(/<\/svg>\s*$/, `${under.join('')}${legend.join('')}</svg>`);
}

/** Hazır SVG'deki renkleri griye çevirir (açık tonlar açık kalır, çizgi ve yazılar koyulaşır); şekil eğrileri desenle ayrılır */
export function monoSvg(svg) {
  const grey = (r, g, b, a) => {
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const v = Math.round(L > 215 ? L : L * 0.55);
    return a == null ? `rgb(${v},${v},${v})` : `rgba(${v},${v},${v},${a})`;
  };
  return monoCurves(svg)
    .replace(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/g, (_, r, g, b, a) => grey(+r, +g, +b, a))
    .replace(/(["':\s])#([0-9a-f]{6})\b/gi, (_, p, h) => p + grey(...[0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))));
}

/** Grafiği baskı renkleriyle çizer. w, h: çizim birimi (0,25 mm) */
export function renderChart(c, o, w, h, t = (s) => s) {
  const colors = { ...(o.mono ? MONO : PRINT), noGrid: !o.grid };
  const lw = LW[o.lw] || LW.normal;
  if (c.kind === 'svg') return o.mono ? monoSvg(c.svg) : c.svg;
  c = scaleTime(c);
  if (c.kind === 'hist') return histChart({ ...c, w, h, colors, names: { nominal: t('Nominal'), lo: t('Alt sınır'), hi: t('Üst sınır') } });
  if (c.kind === 'logic') return logicChart({ ...c, w, h, colors, lw });
  return lineChart({ ...c, w, h, colors, lw });
}

const sizeOf = (svg) => {
  const m = svg.match(/viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
  return m ? [+m[1], +m[2]] : [860, 300];
};

/** Sayfa düzeni: kutu ölçüleri mm */
export function layout(o) {
  let [pw, ph] = PAPER[o.paper] || PAPER.A4;
  if (o.landscape) [pw, ph] = [ph, pw];
  const M = 12;
  const n = o.per;
  const cols = n === 6 ? (o.landscape ? 3 : 2) : n === 4 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const head = 19;
  const gap = 6;
  const cw = (pw - 2 * M - gap * (cols - 1)) / cols;
  const ch = (ph - 2 * M - head - 6 - gap * (rows - 1)) / rows;
  return { pw, ph, M, cols, rows, gap, cw, ch, tableRows: Math.floor((ph - 2 * M - head - 22) / ROW) };
}

const table = (T, cls = '') => `<table class="${cls}"><thead><tr>${T.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${T.rows.map((r) => `<tr>${r.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

/**
 * Yazdırılacak tam HTML belgesi. Her .page bir kâğıttır.
 * @param charts seçili grafikler
 * @param o { title, author, org, note, date, paper, landscape, per, mono, grid, lw, measures, values, lang }
 */
export function printHtml(charts, o, t = (s) => s) {
  const L = layout(o);
  const pages = [];
  const nameOf = (c, i) => `${t('Grafik')} ${i + 1}. ${c.title || ''}`;
  for (let k = 0; k < charts.length; k += o.per) {
    const cells = charts.slice(k, k + o.per).map((c, j) => {
      const mt = o.measures ? measureTable(c, t) : null;
      // çok satırlı tablo grafiği ezmesin: grafik en az kutunun %45'i kalır, sığmayan satır sayısı yazılır
      const room = Math.max(0, Math.floor((L.ch * 0.55 - 9) / ROW) - 1);
      const T = mt && room > 0 ? { head: mt.head, rows: mt.rows.length > room ? [...mt.rows.slice(0, room - 1), [`… +${mt.rows.length - room + 1}`]] : mt.rows } : null;
      const free = L.ch - 7 - (T ? (T.rows.length + 1) * ROW + 3 : 0) - (c.note ? 5 : 0);
      const gh = Math.max(20, Math.min(free, L.cw * 0.72));
      const svg = renderChart(c, o, Math.round(L.cw / U), Math.round(gh / U), t).replace(/^<\?xml[^>]*>\s*/, '');
      return `<figure><figcaption>${esc(nameOf(c, k + j))}</figcaption><div class="g" style="height:${gh.toFixed(1)}mm">${svg}</div>${T ? table(T, 'm') : ''}${c.note ? `<p class="n">${esc(c.note)}</p>` : ''}</figure>`;
    });
    pages.push(`<div class="grid">${cells.join('')}</div>`);
  }
  if (o.values)
    charts.forEach((c, i) => {
      const T = valueTable(c, o.values);
      if (!T) return;
      for (let k = 0; k < T.rows.length; k += L.tableRows) pages.push(`<h2>${esc(nameOf(c, i))} — ${esc(t('Değer tablosu'))}</h2>${table({ head: T.head, rows: T.rows.slice(k, k + L.tableRows) }, 'v')}`);
    });
  const sub = [o.author, o.org, o.date].filter(Boolean).map(esc).join(' · ');
  const head = `<header><div><h1>${esc(o.title)}</h1><p>${esc(o.note || '')}</p></div><span>${sub}</span></header>`;
  return `<!doctype html><html lang="${esc(o.lang || 'tr')}"><head><meta charset="utf-8"><title>${esc(o.title)}</title><style>
@page { size: ${L.pw}mm ${L.ph}mm; margin: 0; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font: 10.5px/1.35 system-ui, sans-serif; color: #191919; background: #fff; }
.page { position: relative; width: ${L.pw}mm; height: ${L.ph - 0.6}mm; padding: ${L.M}mm; overflow: hidden; break-after: page; background: #fff; }
.page:last-child { break-after: auto; }
header { display: flex; justify-content: space-between; align-items: flex-end; gap: 8mm; height: 15mm; margin-bottom: 4mm; padding-bottom: 2mm; border-bottom: 0.4mm solid #191919; }
header div { min-width: 0; flex: 1; } header span { color: #444; text-align: right; max-width: 45%; }
h1 { font-size: 17px; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } h2 { font-size: 13px; margin: 0 0 3mm; }
header p { margin: 0.5mm 0 0; color: #444; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; height: 4.2mm; }
.grid { display: grid; grid-template-columns: repeat(${L.cols}, ${L.cw.toFixed(2)}mm); grid-auto-rows: ${L.ch.toFixed(2)}mm; gap: ${L.gap}mm; }
figure { margin: 0; overflow: hidden; } figcaption { height: 6mm; font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.g svg { display: block; width: 100%; height: 100%; border: 0; background: #fff; }
table { border-collapse: collapse; font-variant-numeric: tabular-nums; } .m { width: 100%; margin-top: 2mm; }
th, td { height: ${ROW}mm; padding: 0 2mm; border-bottom: 0.2mm solid #bbb; text-align: left; white-space: nowrap; } th { color: #444; border-bottom-color: #444; }
.v { min-width: 45%; } .n { margin: 1mm 0 0; color: #444; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
footer { position: absolute; left: ${L.M}mm; right: ${L.M}mm; bottom: 6mm; display: flex; justify-content: space-between; color: #666; font-size: 9px; }
@media screen { body { background: #6b6f76; padding: 5mm; width: ${L.pw + 10}mm; } .page { margin: 0 0 5mm; box-shadow: 0 1mm 4mm rgba(0,0,0,.4); } }
</style></head><body>${pages.map((p, i) => `<section class="page">${head}${p}<footer><span>Arcyra</span><span>${t('Sayfa')} ${i + 1} / ${pages.length}</span></footer></section>`).join('')}</body></html>`;
}

/**
 * Sayfadaki SVG şekli (ders grafikleri) kendi başına durabilen, açık temalı bir SVG'ye çevirir.
 * Stiller CSS'ten geldiği için hesaplanmış değerler öğelere yazılır; tema ölçüm anında açık olur, ekranda görünmez.
 */
export function figureSvg(svg) {
  const root = document.documentElement;
  const old = root.dataset.theme;
  const still = document.createElement('style');
  still.textContent = '* { transition: none !important; animation: none !important; }';
  document.head.append(still);
  root.dataset.theme = 'light';
  const clone = svg.cloneNode(true);
  try {
    const A = [svg, ...svg.querySelectorAll('*')];
    const B = [clone, ...clone.querySelectorAll('*')];
    A.forEach((e, i) => {
      if (i && !['defs', 'marker', 'title', 'desc'].includes(e.localName)) {
        const s = getComputedStyle(e);
        const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity'];
        if (/^(text|tspan)$/.test(e.localName)) props.push('font-size', 'font-weight', 'font-style', 'text-anchor');
        B[i].setAttribute('style', props.map((p) => `${p}:${s.getPropertyValue(p)}`).join(';') + (props.includes('font-size') ? ';font-family:system-ui, sans-serif' : ''));
      }
      B[i].removeAttribute('class');
    });
  } finally {
    if (old == null) delete root.dataset.theme;
    else root.dataset.theme = old;
    still.remove();
  }
  const [w, h] = sizeOf(svg.outerHTML);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', w);
  clone.setAttribute('height', h);
  return new XMLSerializer().serializeToString(clone);
}

const load = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch {
    return {};
  }
};
const store = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* gizli kip */
  }
};

export class ChartPrint {
  /** @param o { save, toast, t, lang(), fileBase } */
  constructor(modal, o) {
    this.m = modal;
    this.o = o;
    this.kept = []; // sonraki baskılara da girecek grafikler
    // alttaki pencereler de Esc dinliyor: yalnız en üstteki kapansın
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape' || modal.hidden) return;
        e.stopImmediatePropagation();
        this.close();
      },
      true,
    );
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    window.addEventListener('resize', () => !modal.hidden && this.fit());
  }

  /** @param job { title, charts } */
  open({ title, charts }) {
    const t = this.o.t;
    if (!charts?.length) return this.o.toast(t('Yazdırılacak grafik yok: önce ölçüm yap ya da simülasyonu çalıştır.'), 'bad');
    const kept = this.kept.filter((c) => !charts.includes(c));
    this.charts = [...kept, ...charts].map((c) => ({ c, on: true, title: c.printTitle ?? c.title ?? '' }));
    const n = this.charts.length;
    const p = load(KEY);
    const m = load(META);
    this.v = {
      paper: PAPER[p.paper] ? p.paper : 'A4',
      landscape: n === 1,
      per: PER.find((k) => k >= Math.min(n, 3)) || 1,
      mono: !!p.mono,
      grid: p.grid !== false,
      lw: LW[p.lw] ? p.lw : 'normal',
      measures: p.measures !== false,
      values: [20, 50].includes(p.values) ? p.values : 0,
      title: title || 'Arcyra',
      author: m.author || '',
      org: m.org || '',
      note: '',
    };
    this.render();
    this.m.hidden = false;
    this.preview();
  }

  close() {
    this.m.hidden = true;
    this.m.innerHTML = '';
  }

  render() {
    const t = this.o.t;
    const v = this.v;
    const sel = (k, label, opts) => `<label>${esc(t(label))}<select name="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(v[k]) === String(a) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
    const inp = (k, label) => `<label class="pr-w">${esc(t(label))}<input name="${k}" value="${esc(v[k])}" autocomplete="off"/></label>`;
    const chk = (k, label) => `<label class="pr-c"><input type="checkbox" name="${k}" ${v[k] ? 'checked' : ''}/>${esc(t(label))}</label>`;
    const pdf = !!window.devre?.htmlToPdf;
    this.m.innerHTML = `<div class="modal-card pr-card" role="dialog" aria-modal="true" aria-label="${esc(t('Grafik yazdır'))}">
      <div class="modal-head"><h2>${ICON.print} ${esc(t('Grafik yazdır'))}</h2><button type="button" class="ds-close" title="${esc(t('Kapat (Esc)'))}">${ICON.close}</button></div>
      <div class="pr-body">
        <form class="pr-form">
          <h4>${esc(t('Grafikler'))}</h4>
          <ul class="pr-list">${this.charts
            .map((q, i) => `<li><input type="checkbox" data-on="${i}" ${q.on ? 'checked' : ''} aria-label="${esc(t('Baskıya al'))}"/><input data-title="${i}" value="${esc(q.title)}" aria-label="${esc(t('Grafik başlığı'))}"/><button type="button" data-keep="${i}" aria-pressed="${this.kept.includes(q.c)}" title="${esc(t('Listede tut: sonraki grafiklerle aynı baskıya girer'))}">${ICON.pin}</button></li>`)
            .join('')}</ul>
          <h4>${esc(t('Sayfa'))}</h4>
          <div class="pr-row">${sel('paper', 'Kâğıt', [['A4', 'A4'], ['A3', 'A3'], ['Letter', 'Letter']])}${sel('landscape', 'Yön', [['true', t('Yatay')], ['false', t('Dikey')]])}${sel('per', 'Sayfa başına grafik', PER.map((n) => [n, n]))}</div>
          <h4>${esc(t('Görünüm'))}</h4>
          <div class="pr-row">${sel('mono', 'Renk', [['false', t('Renkli')], ['true', t('Siyah-beyaz')]])}${sel('lw', 'Çizgi', [['thin', t('İnce')], ['normal', t('Normal')], ['bold', t('Kalın')]])}${sel('values', 'Değer tablosu', [[0, t('Yok')], [20, `20 ${t('nokta')}`], [50, `50 ${t('nokta')}`]])}</div>
          <div class="pr-row">${chk('grid', 'Izgara')}${chk('measures', 'Ölçüm tablosu')}</div>
          <h4>${esc(t('Antet'))}</h4>
          ${inp('title', 'Başlık')}<div class="pr-row pr-2">${inp('author', 'Hazırlayan')}${inp('org', 'Kurum / ders')}</div>${inp('note', 'Not')}
        </form>
        <div class="pr-view"><iframe title="${esc(t('Baskı önizleme'))}" sandbox="allow-same-origin allow-modals"></iframe></div>
      </div>
      <div class="modal-foot pr-foot"><span class="muted" aria-live="polite"></span><div class="actions">
        <button type="button" data-out="svg">SVG</button><button type="button" data-out="png">PNG</button><button type="button" data-out="docx">Word</button>
        ${pdf ? `<button type="button" data-out="pdf">${ICON.download} PDF</button>` : ''}<button type="button" class="primary" data-out="print">${ICON.print} ${esc(t(pdf ? 'Yazdır' : 'Yazdır / PDF'))}</button></div></div>
    </div>`;
    const F = this.m.querySelector('.pr-form');
    this.m.querySelector('.ds-close').onclick = () => this.close();
    F.addEventListener('submit', (e) => e.preventDefault());
    const read = () => {
      const E = F.elements;
      for (const k of ['paper', 'lw', 'title', 'author', 'org', 'note']) v[k] = E[k].value;
      for (const k of ['landscape', 'mono']) v[k] = E[k].value === 'true';
      for (const k of ['per', 'values']) v[k] = Number(E[k].value);
      for (const k of ['grid', 'measures']) v[k] = E[k].checked;
      F.querySelectorAll('[data-on]').forEach((e) => (this.charts[e.dataset.on].on = e.checked));
      F.querySelectorAll('[data-title]').forEach((e) => {
        const q = this.charts[e.dataset.title];
        q.title = e.value;
        q.c.printTitle = e.value;
      });
      store(KEY, { paper: v.paper, mono: v.mono, grid: v.grid, lw: v.lw, measures: v.measures, values: v.values });
      store(META, { ...load(META), author: v.author, org: v.org });
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.preview(), 180);
    };
    F.addEventListener('input', read);
    F.querySelectorAll('[data-keep]').forEach((b) => {
      b.onclick = () => {
        const c = this.charts[b.dataset.keep].c;
        this.kept = this.kept.includes(c) ? this.kept.filter((q) => q !== c) : [...this.kept, c];
        b.setAttribute('aria-pressed', this.kept.includes(c));
      };
    });
    this.m.querySelectorAll('[data-out]').forEach((b) => {
      b.onclick = async () => {
        if (!this.sel().length) return this.o.toast(t('En az bir grafik seç.'), 'bad');
        b.disabled = true;
        try {
          await this.output(b.dataset.out);
        } catch (e) {
          console.error(e);
          this.o.toast(`${t('Çıktı alınamadı')}: ${e.message}`, 'bad');
        } finally {
          b.disabled = false;
        }
      };
    });
  }

  sel() {
    return this.charts.filter((q) => q.on).map((q) => ({ ...q.c, title: q.title }));
  }

  opts() {
    return { ...this.v, title: this.v.title.trim() || 'Arcyra', lang: this.o.lang(), date: new Date().toLocaleDateString(this.o.lang() === 'en' ? 'en-GB' : 'tr-TR') };
  }

  html() {
    return printHtml(this.sel(), this.opts(), this.o.t);
  }

  preview() {
    if (this.m.hidden) return;
    const f = this.m.querySelector('iframe');
    const list = this.sel();
    f.onload = () => this.fit();
    f.srcdoc = list.length ? this.html() : '';
    const n = list.length ? Math.ceil(list.length / this.v.per) + (this.v.values ? list.reduce((a, c) => a + Math.ceil((valueTable(c, this.v.values)?.rows.length || 0) / layout(this.v).tableRows), 0) : 0) : 0;
    this.m.querySelector('.pr-foot .muted').textContent = `${n} ${this.o.t('sayfa')}`;
  }

  /** Önizleme sayfası kutunun enine sığsın (yalnız ekranda) */
  fit() {
    const f = this.m.querySelector('iframe');
    const d = f?.contentDocument;
    if (!d?.head || !d.querySelector('.page')) return;
    let s = d.getElementById('fit');
    if (!s) {
      s = d.createElement('style');
      s.id = 'fit';
      d.head.append(s);
    }
    const mm = 96 / 25.4;
    s.textContent = `@media screen { body { zoom: ${(f.clientWidth - 16) / ((layout(this.v).pw + 10) * mm)}; } }`;
  }

  async output(kind) {
    const { t, save, toast } = this.o;
    const o = this.opts();
    const list = this.sel();
    const base = this.o.fileBase(o.title) || 'grafik';
    if (kind === 'pdf') {
      const b64 = await window.devre.htmlToPdf(this.html(), { css: true });
      return save({ name: `${base}.pdf`, data: b64, encoding: 'base64', mime: 'application/pdf', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    }
    if (kind === 'print') {
      if (window.devre?.printHtml) {
        const r = await window.devre.printHtml(this.html(), { paper: o.paper, landscape: o.landscape, name: base });
        if (r?.error) toast(`${t('Yazdırılamadı')}: ${r.error}`, 'bad');
        return;
      }
      const w = this.m.querySelector('iframe').contentWindow;
      clearTimeout(this.timer);
      this.preview();
      await new Promise((r) => this.m.querySelector('iframe').addEventListener('load', r, { once: true }));
      w.focus();
      w.print();
      return;
    }
    const W = 1092;
    const H = 560;
    const svgs = list.map((c) => {
      const s = renderChart(c, o, W, H, t);
      const [w, h] = sizeOf(s);
      return { c, s, w, h, png: () => svgToPng(s, w, h, 3276 / w) };
    });
    if (kind === 'docx') {
      const blocks = [];
      for (const [i, q] of svgs.entries()) {
        blocks.push({ png: await q.png(), caption: `${t('Grafik')} ${i + 1}. ${q.c.title || ''}` });
        const T = o.measures && measureTable(q.c, t);
        if (T) blocks.push({ table: T });
        if (q.c.note) blocks.push({ p: q.c.note });
        const V = o.values && valueTable(q.c, o.values);
        if (V) blocks.push({ p: t('Değer tablosu') }, { table: V });
      }
      if (o.note) blocks.unshift({ p: o.note });
      const doc = reportDocx({ title: o.title, lang: o.lang, rows: [[t('Hazırlayan'), o.author], [t('Kurum / ders'), o.org], [t('Tarih'), o.date]] }, blocks);
      return save({ name: `${base}.docx`, data: toBase64(doc), encoding: 'base64', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', filters: [{ name: 'Word', extensions: ['docx'] }] });
    }
    const png = kind === 'png';
    const files = [];
    for (const [i, q] of svgs.entries()) {
      const name = `${svgs.length > 1 ? `${i + 1}-` : ''}${this.o.fileBase(q.c.title || base)}.${kind}`;
      files.push({ name, data: png ? Uint8Array.from(atob((await q.png()).b64), (c) => c.charCodeAt(0)) : q.s });
    }
    if (files.length > 1) return save({ name: `${base}-${kind}.zip`, data: toBase64(makeZip(files)), encoding: 'base64', mime: 'application/zip', filters: [{ name: 'ZIP', extensions: ['zip'] }] });
    return save({ name: files[0].name, data: png ? toBase64(files[0].data) : files[0].data, ...(png ? { encoding: 'base64' } : {}), mime: png ? 'image/png' : 'image/svg+xml', filters: [{ name: kind.toUpperCase(), extensions: [kind] }] });
  }
}
