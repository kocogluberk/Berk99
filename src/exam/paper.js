// Basılı sınav: soru kâğıdı (antet, puanlar, cevap boşluğu) ve ayrı cevap anahtarı. A4 dikey HTML üretir.
import { esc, md } from '../ui/blocks.js';
import { TYPES } from './core.js';

const letter = (k) => String.fromCharCode(65 + k);
const CSS = `
  @page { size: A4 portrait; margin: 14mm 14mm 15mm; }
  * { box-sizing: border-box; }
  body { font: 11.5pt/1.45 'Segoe UI', system-ui, sans-serif; color: #111; margin: 0; background: #fff; }
  .hd { display: grid; grid-template-columns: 1fr auto; border: 1.4px solid #111; margin-bottom: 5mm; }
  .hd > div { padding: 2.2mm 3mm; } .hd h1 { font-size: 14pt; margin: 0 0 1mm; } .hd p { margin: 0; font-size: 10pt; }
  .hd .bk { border-left: 1.4px solid #111; display: grid; place-items: center; font-size: 24pt; font-weight: 700; min-width: 20mm; }
  .hd .who { grid-column: 1 / -1; border-top: 1.4px solid #111; display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 4mm; font-size: 10.5pt; padding: 3mm; }
  .hd .who span { border-bottom: 1px dotted #555; padding-bottom: 1mm; }
  .rules { font-size: 9.5pt; margin: 0 0 4mm; padding-left: 5mm; }
  h2 { font-size: 12pt; margin: 5mm 0 2mm; border-bottom: 1.2px solid #111; padding-bottom: 1mm; break-after: avoid; }
  .q { break-inside: avoid; margin: 0 0 4.5mm; } .q > .t { display: grid; grid-template-columns: 8mm 1fr auto; gap: 1mm; }
  .q .n { font-weight: 700; } .q .p { font-size: 9.5pt; color: #444; white-space: nowrap; }
  .q p { margin: 0 0 1mm; } .q ul { margin: 1mm 0; padding-left: 5mm; font-size: 10.5pt; }
  .op { display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 5mm; margin: 1.5mm 0 0 8mm; } .op.long { grid-template-columns: 1fr; }
  .sp { margin: 2mm 0 0 8mm; border: 1px solid #bbb; border-radius: 1mm; } .num { margin: 2mm 0 0 8mm; }
  figure { margin: 2mm 0 2mm 8mm; } figure svg { max-width: 120mm; max-height: 62mm; height: auto; width: 100%; } .fig-print { display: none; }
  .key { border-collapse: collapse; margin: 2mm 0 4mm; font-size: 10.5pt; } .key td, .key th { border: 1px solid #888; padding: 1mm 2.4mm; text-align: center; }
  .sol { margin: 1mm 0 0 8mm; font-size: 10.5pt; } .sol ol { margin: 1mm 0; padding-left: 5mm; } .ans { font-weight: 600; }
  pre, code { font-family: Consolas, monospace; font-size: 9.5pt; } pre { white-space: pre-wrap; border: 1px solid #ccc; padding: 2mm; margin: 1.5mm 0; }
  .brk { break-before: page; } .ft { margin-top: 6mm; text-align: center; font-size: 10pt; }`;

function head(o, title, booklet, t, who) {
  return `<header class="hd"><div><h1>${esc(o.title)}</h1><p>${[o.org, o.teacher, o.date, `${t('Süre')}: ${o.minutes} ${t('dk')}`].filter(Boolean).map(esc).join(' · ')}</p><p><b>${esc(title)}</b></p></div>
    ${booklet ? `<div class="bk">${booklet}</div>` : ''}${who ? `<div class="who"><span>${esc(t('Ad soyad'))}:</span><span>${esc(t('Numara'))}:</span><span>${esc(t('Puan'))}:</span></div>` : ''}</header>`;
}

function question(q, i, t) {
  const fig = q.fig ? `<figure>${q.fig}</figure>` : '';
  const given = q.given?.length ? `<ul>${q.given.map((g) => `<li>${md(g)}</li>`).join('')}</ul>` : '';
  let area = '';
  if (q.type === 'test') area = `<div class="op ${q.options.some((x) => String(x).length > 38) ? 'long' : ''}">${q.options.map((x, k) => `<div><b>${letter(k)})</b> ${md(x)}</div>`).join('')}</div>`;
  else area = `<div class="sp" style="height:${q.type === 'num' ? 32 : 48}mm"></div>${q.type === 'num' ? `<div class="num">${esc(t('Cevap'))}: ${q.num.sym ? `${md(q.num.sym)} = ` : ''}………………… ${esc(q.num.unit)}</div>` : ''}`;
  return `<article class="q"><div class="t"><span class="n">${i + 1}.</span><div>${md(q.q)}${given}</div><span class="p">(${q.pts} ${esc(t('puan'))})</span></div>${fig}${area}</article>`;
}

const byType = (qs, f, t) =>
  Object.keys(TYPES)
    .map((k) => {
      const list = qs.map((q, i) => [q, i]).filter(([q]) => q.type === k);
      return list.length ? `<h2>${esc(t(TYPES[k]))} — ${list.length} ${esc(t('soru'))}</h2>${f(list, k)}` : '';
    })
    .join('');

function sheet(qs, o, booklet, t) {
  return `${head(o, t('Soru kâğıdı'), booklet, t, true)}
    <ul class="rules"><li>${esc(t('Sorular toplam 100 puandır. İşlemlerini boşluklara yaz; yalnız sonuç yazılan çözümler tam puan almaz.'))}</li>${
      o.penalty ? `<li>${esc(t('Testte yanlış cevap doğruyu götürür'))}: ${o.penalty} → 1</li>` : ''
    }</ul>
    ${byType(qs, (l) => l.map(([q, i]) => question(q, i, t)).join(''), t)}<p class="ft">${esc(t('Başarılar'))}</p>`;
}

function key(qs, o, booklet, t) {
  return `${head(o, t('Cevap anahtarı'), booklet, t, false)}
    ${byType(
      qs,
      (l, k) =>
        k === 'test'
          ? `<table class="key"><tr>${l.map(([, i]) => `<th>${i + 1}</th>`).join('')}</tr><tr>${l.map(([q]) => `<td><b>${letter(q.answer)}</b></td>`).join('')}</tr></table>${l.map(([q, i]) => `<div class="sol"><b>${i + 1}.</b> ${md(q.explain)}</div>`).join('')}`
          : l
              .map(([q, i]) => `<article class="q"><div class="t"><span class="n">${i + 1}.</span><div>${md(q.q)}</div><span class="p">(${q.pts} ${esc(t('puan'))})</span></div><div class="sol"><ol>${(q.solution || []).map((s) => `<li>${md(s)}</li>`).join('')}</ol><div class="ans">${esc(t('Sonuç'))}: ${md(q.answer)}</div></div></article>`)
              .join(''),
      t,
    )}`;
}

/**
 * @param sets [[kitapçık adı ya da '', sorular]]
 * @param o { title, org, teacher, date, minutes, penalty, lang, fxCss }
 * @param what 'sheet' | 'key'
 */
export function paperHtml(sets, o, what, t = (s) => s) {
  const f = what === 'key' ? key : sheet;
  return `<!doctype html><html lang="${esc(o.lang || 'tr')}"><head><meta charset="utf-8"><title>${esc(o.title)}</title><style>:root{--text-strong:#111;--muted:#555;--line:#bbb;--accent:#1d4ed8;--ui:'Segoe UI',system-ui,sans-serif}${o.fxCss || ''}${CSS}</style></head><body>${sets
    .map(([b, qs], i) => `<section${i ? ' class="brk"' : ''}>${f(qs, o, b, t)}</section>`)
    .join('')}</body></html>`;
}

/** Uygulamanın formül ve şekil biçimlerini baskıya taşır (tarayıcıda) */
export function formulaCss() {
  const out = [];
  for (const sh of document.styleSheets) {
    let rules;
    try {
      rules = sh.cssRules;
    } catch {
      continue; // başka kökten gelen biçim dosyası
    }
    for (const r of rules) if (/^\.(fx-|ls-formula)/.test(r.selectorText || '')) out.push(r.cssText);
  }
  return out.join('\n');
}
