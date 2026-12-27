// Teknik bilgi kartı penceresi: pin şeması (bacak konumlarından otomatik), pin tablosu, teknik değerler, prensip, kullanım, uyarılar.
import { getPart, localTerminals } from '../parts/index.js';
import { datasheetOf } from '../parts/datasheets.js';
import { partGlyph } from './library.js';
import { pdfSlot, fillPdfSlots } from '../content/ui.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Pin adı için açıklama: tam eşleşme, baştaki sayı atılmış hâli ya da aralık anahtarı (ör. "Q0–Q9"). */
export function pinDesc(pins, name) {
  if (!pins) return '';
  if (pins[name] != null) return pins[name];
  const bare = name.replace(/^\d+/, '').replace(/\s*\(.*\)$/, '');
  if (pins[bare] != null) return pins[bare];
  const short = name.split(' ')[0];
  if (pins[short] != null) return pins[short];
  for (const [k, v] of Object.entries(pins)) {
    const m = /^([A-Za-z]+)(\d+)[–-]\1?(\d+)$/.exec(k.replace(/\s/g, ''));
    if (m) {
      const n = new RegExp(`^${m[1]}(\\d+)$`).exec(name);
      if (n && +n[1] >= +m[2] && +n[1] <= +m[3]) return v;
    }
    if (k.includes('/') && k.split('/').some((p) => p.trim() === bare)) return v;
  }
  return '';
}

/** Bacak yerleşiminden üstten görünüş pin şeması (SVG). */
export function pinDiagram(def, comp) {
  const terms = localTerminals(comp);
  if (!terms.length || terms.length > 40) return '';
  const xs = terms.map((t) => t.x);
  const zs = terms.map((t) => t.z);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const z0 = Math.min(...zs);
  const z1 = Math.max(...zs);
  // küçük parçaları büyüt: bacaklar arası en az ~70 px
  const S = Math.min(140, Math.max(46, 300 / Math.max(x1 - x0, 0.5)));
  const pad = 70;
  const W = (x1 - x0) * S + pad * 2;
  const H = Math.max((z1 - z0) * S, 30) + pad * 1.6;
  const X = (x) => (x - x0) * S + pad;
  const Z = (z) => (z - z0) * S + pad * 0.8 + (z1 === z0 ? 15 : 0);
  let body = '';
  if (terms.length === 2 && z1 === z0) {
    body = `<g transform="translate(${(X(x0) + X(x1)) / 2} ${Z(z0)}) scale(${Math.max(30, ((x1 - x0) * S) / 2 - 6)})" class="ds-sym">${partGlyph(def).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  } else {
    const bx0 = X(x0) - 22;
    const bx1 = X(x1) + 22;
    const bz0 = Z(z0) - (z1 === z0 ? 34 : 10);
    const bz1 = Z(z1) + 10;
    const dip = terms.some((t) => t.pin);
    body = `<rect class="ds-body" x="${bx0}" y="${bz0 + (dip ? 18 : 0)}" width="${bx1 - bx0}" height="${Math.max(24, bz1 - bz0 - (dip ? 36 : 0))}" rx="4"/>`;
    if (dip) body += `<path class="ds-notch" d="M${bx0} ${(bz0 + bz1) / 2 - 8} a8 8 0 0 1 0 16"/>`;
    body += `<text class="ds-name" x="${(bx0 + bx1) / 2}" y="${(bz0 + bz1) / 2 + 4}" text-anchor="middle">${esc(comp.type === 'junction' ? '' : comp.label || def.prefix)}</text>`;
  }
  const below = (t) => t.z >= (z0 + z1) / 2;
  const pins = terms
    .map((t, i) => {
      const x = X(t.x);
      const z = Z(t.z);
      const label = / \(/.test(t.name) || t.name.length > 10 ? t.name.split(' ')[0] : t.name;
      const ty = z1 === z0 ? z + 22 : below(t) ? z + 20 : z - 12;
      const num = t.pin ?? i + 1;
      return `<circle class="ds-pin" cx="${x}" cy="${z}" r="5"/><text class="ds-pinname" x="${x}" y="${ty}" text-anchor="middle" transform="rotate(${terms.length > 8 && z1 !== z0 ? (below(t) ? 40 : -40) : 0} ${x} ${ty})">${esc(label)}</text>${t.pin || terms.length > 3 ? `<text class="ds-pinnum" x="${x}" y="${z1 === z0 ? z - 10 : below(t) ? z - 9 : z + 15}" text-anchor="middle">${num}</text>` : ''}`;
    })
    .join('');
  return `<svg class="ds-diagram" viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Pin şeması">${body}${pins}</svg>`;
}

let modal = null;
let moreMod = null;
let tab = 'gen';
const loadMore = () => (moreMod ??= import('../parts/sheets/index.js').catch(() => null));

const kv = (rows) => `<table class="tbl ds-tbl"><tbody>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
const list = (arr, cls = '') => `<ul${cls ? ` class="${cls}"` : ''}>${arr.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>`;
const sec = (title, html) => (html ? `<h3>${esc(title)}</h3>${html}` : '');

/** Sekme içerikleri: temel kart (ds) + ayrıntılı kart (more). */
export function sheetSections(ds, more, specs) {
  const m = more || {};
  const allSpecs = [...specs, ...(m.specsMore || [])];
  const usage = [...(ds.usage || []), ...(m.usageMore || [])];
  const cautions = [...(ds.cautions || []), ...(m.cautionsMore || [])];
  const elec = m.elec?.length
    ? `<div class="ds-scroll"><table class="tbl ds-tbl ds-elec"><thead><tr><th>Parametre</th><th>Koşul</th><th>min</th><th>tip</th><th>maks</th><th>Birim</th></tr></thead><tbody>${m.elec
        .map((r) => `<tr>${r.map((v, i) => (i === 0 ? `<th>${esc(v)}</th>` : `<td>${esc(v)}</td>`)).join('')}</tr>`)
        .join('')}</tbody></table></div>`
    : '';
  const formulas = m.formulas?.length
    ? `<div class="ds-formulas">${m.formulas.map((f) => `<div class="ds-f"><div class="ds-f-name">${esc(f.name)}</div><div class="ds-f-expr">${esc(f.expr)}</div>${f.note ? `<div class="ds-f-note">${esc(f.note)}</div>` : ''}</div>`).join('')}</div>`
    : '';
  const ex = m.example;
  const example = ex
    ? `<div class="ds-ex"><div class="ds-ex-title">${esc(ex.title)}</div>${ex.given?.length ? `<div class="ds-ex-h">Verilenler</div>${list(ex.given)}` : ''}${ex.steps?.length ? `<div class="ds-ex-h">Çözüm</div><ol>${ex.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${ex.result ? `<div class="ds-ex-res">${esc(ex.result)}</div>` : ''}</div>`
    : '';
  const code = m.code ? `${m.code.title ? `<p class="muted">${esc(m.code.title)}</p>` : ''}<pre class="ds-code"><code>${esc(m.code.src)}</code></pre>` : '';
  const trouble = m.trouble?.length
    ? `<table class="tbl ds-tbl ds-trouble"><thead><tr><th>Belirti</th><th>Olası neden ve çözüm</th></tr></thead><tbody>${m.trouble.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`
    : '';
  const equiv = m.equiv?.length
    ? `<table class="tbl ds-tbl ds-trouble"><thead><tr><th>Parça</th><th>Fark</th></tr></thead><tbody>${m.equiv.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>`
    : '';
  return {
    gen: [
      (m.overview || []).map((p) => `<p>${esc(p)}</p>`).join(''),
      sec('Nasıl çalışır?', ds.principle ? `<p>${esc(ds.principle)}</p>` : ''),
      sec('Tipik kullanım', usage.length ? list(usage) : ''),
    ].join(''),
    tech: [
      sec('Teknik değerler', allSpecs.length ? kv(allSpecs) : ''),
      sec('Mutlak en yüksek değerler', m.absmax?.length ? `<p class="muted ds-note">Bu değerler kısa süre için bile aşılmamalıdır; aşılırsa parça kalıcı hasar görebilir.</p>${kv(m.absmax)}` : ''),
      sec('Elektriksel karakteristikler', elec),
      sec('Kılıf ve ölçüler', m.package?.length ? kv(m.package) : ''),
      sec('Formüller', formulas),
    ].join(''),
    app: [sec('Çözümlü örnek', example), sec('Kod örneği', code), sec('Dikkat', cautions.length ? list(cautions, 'ds-warn') : '')].join(''),
    test: [
      sec('Sağlamlık testi', m.test?.length ? `<ol>${m.test.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''),
      sec('Sorun giderme', trouble),
      sec('Eşdeğerler ve alternatifler', equiv),
      sec('Simülatörde', m.sim ? `<p>${esc(m.sim)}</p>` : ''),
    ].join(''),
  };
}

const TABS = [
  ['gen', 'Genel'],
  ['tech', 'Teknik'],
  ['app', 'Uygulama'],
  ['test', 'Test ve sorunlar'],
];

/** Baskı/PDF için kartın tamamı (sekmesiz): bütün bölümler ve pin şeması alt alta. */
export async function datasheetPrintHTML(type) {
  const def = getPart(type);
  const c = { type, props: def.defaults(), label: def.prefix };
  const ds = datasheetOf(type) || {};
  const specs = typeof ds.specs === 'function' ? ds.specs(c) : ds.specs || [];
  const terms = localTerminals(c);
  const more = (await loadMore())?.moreOf(type) || null;
  const S = sheetSections(ds, more, specs);
  const pinRows = terms.map((t, i) => `<tr><td class="mono">${t.pin ?? i + 1}</td><td><b>${esc(t.name)}</b></td><td>${esc(pinDesc(ds.pins, t.name))}</td></tr>`).join('');
  const pins = terms.length ? `<h2>Pin şeması</h2>${pinDiagram(def, c)}<table class="tbl ds-tbl ds-pins"><thead><tr><th>#</th><th>Pin</th><th>Görev</th></tr></thead><tbody>${pinRows}</tbody></table>` : '';
  return `<div class="ds-print">${def.desc ? `<p class="ds-desc">${esc(def.desc)}</p>` : ''}${TABS.filter(([k]) => S[k]).map(([k, l]) => `<h2>${esc(l)}</h2>${S[k]}`).join('')}${pins}</div>`;
}

export function openDatasheet(type, comp) {
  const def = getPart(type);
  const c = comp || { type, props: def.defaults(), label: def.prefix };
  const ds = datasheetOf(type) || {};
  const specs = typeof ds.specs === 'function' ? ds.specs(c) : ds.specs || [];
  const terms = localTerminals(c);
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'modal';
    modal.hidden = true;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal || e.target.closest('.ds-close')) modal.hidden = true;
      const tb = e.target.closest('[data-dstab]');
      if (tb) {
        tab = tb.dataset.dstab;
        modal.querySelectorAll('[data-dstab]').forEach((b) => b.setAttribute('aria-selected', String(b === tb)));
        modal.querySelectorAll('[data-dspane]').forEach((p) => (p.hidden = p.dataset.dspane !== tab));
        const main = modal.querySelector('.ds-main');
        if (main) main.dataset.tab = tab;
        modal.querySelector('.ds-main')?.scrollTo?.(0, 0);
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
    });
  }
  const pinRows = terms
    .map((t, i) => `<tr><td class="mono">${t.pin ?? i + 1}</td><td><b>${esc(t.name)}</b></td><td>${esc(pinDesc(ds.pins, t.name))}</td></tr>`)
    .join('');
  const pinCol = terms.length ? `<h3>Pin şeması</h3>${pinDiagram(def, c)}<table class="tbl ds-tbl ds-pins"><thead><tr><th>#</th><th>Pin</th><th>Görev</th></tr></thead><tbody>${pinRows}</tbody></table>` : '';
  const render = (more) => {
    const S = sheetSections(ds, more, specs);
    const tabs = TABS.filter(([k]) => S[k]);
    if (!tabs.some(([k]) => k === tab)) tab = 'gen';
    return `<div class="ds-tabs" role="tablist">${tabs.map(([k, l]) => `<button type="button" role="tab" data-dstab="${k}" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
      <div class="ds-body-wrap ds-main" data-tab="${tab}">
        <div class="ds-col">
          ${tabs.map(([k]) => `<div data-dspane="${k}"${k === tab ? '' : ' hidden'}>${k === 'gen' && def.desc ? `<p class="ds-desc">${esc(def.desc)}</p>` : ''}${S[k]}</div>`).join('')}
        </div>
        <div class="ds-col">${pinCol}</div>
      </div>`;
  };
  modal.innerHTML = `
    <div class="modal-card ds-card" role="dialog" aria-modal="true" aria-label="Teknik bilgi">
      <div class="modal-head">
        <div class="ds-title"><span class="lib-ico">${partGlyph(def)}</span><div><h2>${esc(def.name)}</h2><p class="muted">${esc(def.category)} · teknik bilgi kartı${comp ? ` · ${esc(comp.label)}` : ''}</p></div></div>
        ${pdfSlot('parts', type, 'PDF')}
        <button class="ds-close" title="Kapat (Esc)">${ICON.close}</button>
      </div>
      <div class="ds-content">${render(null)}</div>
    </div>`;
  modal.hidden = false;
  fillPdfSlots(modal);
  modal.querySelector('.ds-close').focus();
  const token = {};
  modal._token = token;
  loadMore().then((mod) => {
    const more = mod?.moreOf(type);
    if (!more || modal._token !== token || modal.hidden) return;
    modal.querySelector('.ds-content').innerHTML = render(more);
  });
}
