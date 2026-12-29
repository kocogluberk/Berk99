// Anlatım blokları: dersler ve Elektrikçinin El Kitabı aynı içerik biçimini kullanır.
// Blok türleri: h, p, list, steps, code, formula(+where), fig(+caption), box(+title,text), table{head,rows},
// example{title,q,given,steps,result}, recap[], check[{q,a}], calc{title,inputs[{k,label,v,unit}],out(vals)}
import { ICON } from './icons.js';
import { autoLink } from '../lessons/glossary.js';
import { formulaHTML, inline, whereList } from './formula.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Metin biçimi: **kalın**, *italik*, `kod`, satır sonu; HTML etiketlerine izin verilir (içerik bize ait). */
export function md(s) {
  return String(s)
    // [[terim]] ya da [[terim|görünen yazı]] → sözlük bağlantısı
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, id, txt) => `<a class="gl-term" data-term="${esc(id.trim())}" tabindex="0">${esc((txt || id).trim())}</a>`)
    .replace(/`(.+?)`/g, (m, c) => `<code>${esc(c)}</code>`)
    // X_ab, x^2 → alt/üst simge (kod ve etiketlerin dışında)
    .split(/(<code>[\s\S]*?<\/code>|<[^>]+>)/)
    .map((part, i) => (i % 2 ? part : inline(part)))
    .join('')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s.,;:)!?]|$)/g, '$1<i>$2</i>')
    .replace(/\n/g, '<br>');
}

/** Çözümlü örnek: soru ve verilenler açık, çözüm "Çözümü göster" ile açılır */
function exampleHTML(e, seen) {
  const given = e.given ? `<div class="g"><b>Verilenler:</b> ${md(Array.isArray(e.given) ? e.given.join(' · ') : e.given)}</div>` : '';
  return `<div class="ls-ex"><b>${ICON.edit} ${esc(e.title || 'Çözümlü örnek')}</b><div class="q">${autoLink(md(e.q || ''), seen)}</div>${given}<details><summary>Çözümü göster</summary><ol>${(e.steps || []).map((x) => `<li>${md(x)}</li>`).join('')}</ol>${e.result ? `<div class="r"><b>Sonuç:</b> ${md(e.result)}</div>` : ''}</details></div>`;
}

/** Anlatımın kelime sayısı (okuma süresi tahmini için) */
export function theoryWords(theory) {
  const txt = [];
  const add = (v) => {
    if (typeof v === 'string') txt.push(v.replace(/<[^>]*>/g, ' '));
    else if (Array.isArray(v)) v.forEach(add);
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'fig') add(x);
  };
  add(theory);
  return txt.join(' ').split(/\s+/).filter(Boolean).length;
}

export const BOX = {
  tip: [ICON.bulb, 'İpucu'],
  warn: [ICON.warn, 'Dikkat'],
  life: [ICON.home, 'Günlük hayatta'],
  note: [ICON.note, 'Not'],
  example: [ICON.edit, 'Çözümlü örnek'],
  history: [ICON.clock, 'Biraz tarih'],
  mistake: [ICON.close, 'Sık yapılan hata'],
  design: [ICON.ruler, 'Tasarım problemi'],
  read: [ICON.book, 'İleri okuma'],
};

/** Blok dizisini HTML'e çevirir. idp: başlık kimliği öneki (içindekiler bağlantıları için). */
/** Şeklin köşesindeki yazdır düğmesi (tıklamayı main.js dinler; baskı ve PDF'te gizli) */
/** Ek blok türleri: { ad: (blok, sıra) → HTML }. El Kitabı kontrol listesi, malzeme galerisi ve canlı şemayı burada kaydeder. */
export const EXTRA_BLOCKS = {};
export const FIG_PRINT = '<button type="button" class="fig-print" title="Grafiği yazdır" aria-label="Grafiği yazdır">' + ICON.print + '</button>';

export function blocksHTML(blocks, seen = new Set(), idp = 'ls-h') {
  return blocks
    .map((b, i) => {
      if (b.h) return `<h3 id="${idp}${i}">${md(b.h)}</h3>`;
      if (b.example) return exampleHTML(b.example, seen);
      if (b.recap) return `<div class="ls-recap"><b>${ICON.list} Özet</b><ul>${b.recap.map((x) => `<li>${autoLink(md(x), seen)}</li>`).join('')}</ul></div>`;
      if (b.check) return `<div class="ls-self"><b>${ICON.help} Kendini sına</b><div class="hint">Önce kendin cevapla, sonra aç. Puanlanmaz.</div>${b.check.map((c, k) => `<details><summary><span class="n">${k + 1}</span>${md(c.q)}</summary><div class="a">${md(c.a)}</div></details>`).join('')}</div>`;
      if (b.p) return `<p>${autoLink(md(b.p), seen)}</p>`;
      if (b.list) return `<ul>${b.list.map((x) => `<li>${autoLink(md(x), seen)}</li>`).join('')}</ul>`;
      if (b.steps) return `<ol>${b.steps.map((x) => `<li>${md(x)}</li>`).join('')}</ol>`;
      if (b.code) return `<pre class="ls-code">${esc(b.code)}</pre>`;
      if (b.formula) return `<div class="ls-formula"><div class="f">${formulaHTML(b.formula)}</div>${b.where ? whereList(b.where, md) || `<div class="w">${md(b.where)}</div>` : ''}</div>`;
      if (b.fig) return `<figure class="ls-fig">${b.fig}${FIG_PRINT}${b.caption ? `<figcaption>${md(b.caption)}</figcaption>` : ''}</figure>`;
      if (b.caption) return `<p class="ls-cap">${md(b.caption)}</p>`; // tablo/kod altı açıklama (tek başına)
      if (b.box) {
        const [ico, ttl] = BOX[b.box] || BOX.note;
        return `<div class="ls-box ${b.box}"><b>${ico} ${esc(b.title || ttl)}</b><div>${md(b.text)}</div></div>`;
      }
      if (b.table)
        return `<div class="ls-tablewrap"><table class="tbl ls-table"><thead><tr>${b.table.head.map((h) => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows
          .map((r) => `<tr>${r.map((c) => `<td>${md(String(c))}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`;
      if (b.calc)
        return `<div class="ls-calc" data-calc="${i}"><b>${ICON.build} ${esc(b.calc.title || 'Hesap aracı')}</b><div class="ls-calc-in">${b.calc.inputs
          .map((p) =>
            p.options
              ? `<label>${esc(p.label)}<span><select data-k="${p.k}">${p.options.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(p.v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></span></label>`
              : `<label>${esc(p.label)}<span><input type="number" step="any" data-k="${p.k}" value="${p.v}"/> ${esc(p.unit || '')}</span></label>`,
          )
          .join('')}</div><div class="ls-calc-out"></div></div>`;
      for (const k in EXTRA_BLOCKS) if (b[k]) return EXTRA_BLOCKS[k](b, i);
      return '';
    })
    .join('');
}

/** Hesap araçlarını canlandırır (girdi değişince sonucu yeniden yazar). */
export function bindCalcs(root, blocks) {
  root.querySelectorAll('.ls-calc').forEach((el) => {
    const b = blocks[Number(el.dataset.calc)]?.calc;
    if (!b) return;
    const upd = () => {
      const vals = {};
      el.querySelectorAll('input,select').forEach((inp) => (vals[inp.dataset.k] = inp.tagName === 'SELECT' ? (isNaN(Number(inp.value)) ? inp.value : Number(inp.value)) : parseFloat(inp.value)));
      let out;
      try {
        out = b.out(vals);
      } catch {
        out = '—';
      }
      el.querySelector('.ls-calc-out').innerHTML = md(out);
    };
    el.querySelectorAll('input,select').forEach((inp) => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', upd));
    upd();
  });
}
