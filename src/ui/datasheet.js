// Teknik bilgi kartı penceresi: pin şeması (bacak konumlarından otomatik), pin tablosu, teknik değerler, prensip, kullanım, uyarılar.
import { getPart, localTerminals } from '../parts/index.js';
import { datasheetOf } from '../parts/datasheets.js';
import { partGlyph } from './library.js';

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
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
    });
  }
  const pinRows = terms
    .map((t, i) => `<tr><td class="mono">${t.pin ?? i + 1}</td><td><b>${esc(t.name)}</b></td><td>${esc(pinDesc(ds.pins, t.name))}</td></tr>`)
    .join('');
  modal.innerHTML = `
    <div class="modal-card ds-card" role="dialog" aria-modal="true" aria-label="Teknik bilgi">
      <div class="modal-head">
        <div class="ds-title"><span class="lib-ico">${partGlyph(def)}</span><div><h2>${esc(def.name)}</h2><p class="muted">${esc(def.category)} · teknik bilgi kartı${comp ? ` · ${esc(comp.label)}` : ''}</p></div></div>
        <button class="ds-close" title="Kapat (Esc)">✕</button>
      </div>
      <div class="ds-body-wrap">
        <div class="ds-col">
          ${def.desc ? `<p class="ds-desc">${esc(def.desc)}</p>` : ''}
          ${specs.length ? `<h3>Teknik değerler</h3><table class="tbl ds-tbl"><tbody>${specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : ''}
          ${ds.principle ? `<h3>Nasıl çalışır?</h3><p>${esc(ds.principle)}</p>` : ''}
          ${ds.usage?.length ? `<h3>Tipik kullanım</h3><ul>${ds.usage.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>` : ''}
          ${ds.cautions?.length ? `<h3>Dikkat</h3><ul class="ds-warn">${ds.cautions.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>` : ''}
        </div>
        <div class="ds-col">
          ${terms.length ? `<h3>Pin şeması</h3>${pinDiagram(def, c)}` : ''}
          ${terms.length ? `<table class="tbl ds-tbl ds-pins"><thead><tr><th>#</th><th>Pin</th><th>Görev</th></tr></thead><tbody>${pinRows}</tbody></table>` : ''}
        </div>
      </div>
    </div>`;
  modal.hidden = false;
  modal.querySelector('.ds-close').focus();
}
