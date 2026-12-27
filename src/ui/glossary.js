// Sözlük penceresi, terim baloncuğu (ders metnindeki bağlantılar) ve formül kartları.
import { TERMS, FORMULAS, findTerm, searchTerms } from '../lessons/glossary.js';
import { formulaHTML, inline } from './formula.js';
import { LESSONS } from '../lessons/index.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const lessonTitle = (id) => LESSONS.find((l) => l.id === id)?.title || '';

let hooks = { openLesson: null, onLookup: null };
/** main.js bağlar: openLesson(id) dersi açar; onLookup(id) rozet sayacı vb. */
export function setGlossaryHooks(h) {
  hooks = { ...hooks, ...h };
}

let modal = null;
function ensureModal() {
  if (modal) return modal;
  modal = document.createElement('div');
  modal.className = 'modal';
  modal.hidden = true;
  document.body.appendChild(modal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('.ds-close')) modal.hidden = true;
    const l = e.target.closest('[data-open-lesson]');
    if (l) {
      modal.hidden = true;
      hooks.openLesson?.(l.dataset.openLesson);
    }
    const t = e.target.closest('[data-goto-term]');
    if (t) showTermIn(t.dataset.gotoTerm);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) modal.hidden = true;
  });
  return modal;
}

function termCard(t, { full = true } = {}) {
  hooks.onLookup?.(t.id);
  return `<div class="gl-card">
    <div class="gl-head"><b>${esc(t.tr)}</b><span class="muted">${esc(t.en)}${t.unit ? ` · ${esc(t.unit)}` : ''}</span></div>
    <p>${esc(t.def)}</p>
    ${t.formula ? `<div class="fm-f">${formulaHTML(esc(t.formula))}</div>` : ''}
    ${t.example ? `<p class="gl-ex">${ICON.edit} ${esc(t.example)}</p>` : ''}
    ${
      full && t.see?.length
        ? `<p class="gl-see">İlgili: ${t.see
            .map((id) => TERMS.find((x) => x.id === id))
            .filter(Boolean)
            .map((x) => `<a href="#" data-goto-term="${x.id}">${esc(x.tr)}</a>`)
            .join(', ')}</p>`
        : ''
    }
    ${t.lesson && lessonTitle(t.lesson) ? `<button type="button" class="small" data-open-lesson="${t.lesson}">${ICON.book} ${esc(lessonTitle(t.lesson))}</button>` : ''}
  </div>`;
}

function showTermIn(id) {
  const t = TERMS.find((x) => x.id === id);
  const det = modal?.querySelector('.gl-detail');
  if (!t || !det) return;
  det.innerHTML = termCard(t);
  modal.querySelectorAll('.gl-item').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
}

/** Sözlük penceresi (isteğe bağlı başlangıç terimi) */
export function openGlossary(id) {
  const m = ensureModal();
  m.innerHTML = `<div class="modal-card gl-modal" role="dialog" aria-modal="true" aria-label="Sözlük">
    <div class="modal-head"><h2>${ICON.book} Elektronik sözlüğü <span class="muted">${TERMS.length} terim</span></h2><button class="ds-close" title="Kapat (Esc)">${ICON.close}</button></div>
    <div class="gl-wrap">
      <div class="gl-side"><input type="search" class="gl-search" placeholder="Ara: direnç, PWM, kirchhoff…" aria-label="Sözlükte ara"/><div class="gl-list"></div></div>
      <div class="gl-detail"></div>
    </div></div>`;
  const list = m.querySelector('.gl-list');
  const fill = (q) => {
    const items = searchTerms(q);
    list.innerHTML = items.map((t) => `<button type="button" class="gl-item" data-id="${t.id}">${esc(t.tr)}</button>`).join('') || '<p class="muted">Bulunamadı.</p>';
    list.querySelectorAll('.gl-item').forEach((b) => b.addEventListener('click', () => showTermIn(b.dataset.id)));
    return items;
  };
  const inp = m.querySelector('.gl-search');
  inp.addEventListener('input', () => {
    const items = fill(inp.value);
    if (items[0]) showTermIn(items[0].id);
  });
  fill('');
  showTermIn(id && TERMS.some((t) => t.id === id) ? id : TERMS[0].id);
  m.hidden = false;
  inp.focus();
}

/** Formül kartları (yazdırılabilir kopya kâğıdı) */
export function formulasHTML() {
  const groups = [...new Set(FORMULAS.map((f) => f.group))];
  return groups
    .map(
      (g) => `<section class="fm-group"><h3>${esc(g)}</h3><div class="fm-grid">${FORMULAS.filter((f) => f.group === g)
        .map((f) => `<div class="fm-card"><b>${esc(f.title)}</b><div class="fm-f">${formulaHTML(esc(f.f))}</div><span class="muted">${inline(esc(f.vars))}</span><span class="fm-ex">Örnek: ${esc(f.ex)}</span></div>`)
        .join('')}</div></section>`,
    )
    .join('');
}

export function openFormulas({ print } = {}) {
  const m = ensureModal();
  m.innerHTML = `<div class="modal-card gl-modal fm-modal" role="dialog" aria-modal="true" aria-label="Formül kartları">
    <div class="modal-head"><h2>${ICON.file} Formül kartları <span class="muted">${FORMULAS.length} formül</span></h2>
      <div><button type="button" class="small" data-print="1">${ICON.print} Yazdır / PDF</button> <button class="ds-close" title="Kapat (Esc)">${ICON.close}</button></div></div>
    <div class="fm-body">${formulasHTML()}</div></div>`;
  m.querySelector('[data-print]').addEventListener('click', () => print?.(formulasHTML()));
  m.hidden = false;
}

// ---------------------------------------------------------------- ders metnindeki bağlantılar: baloncuk

let pop = null;
function hidePop() {
  if (pop) pop.hidden = true;
}
export function installTermPopovers(root = document) {
  root.addEventListener('click', (e) => {
    const a = e.target.closest('.gl-term');
    if (!a) {
      if (pop && !e.target.closest('.gl-pop')) hidePop();
      return;
    }
    e.preventDefault();
    const t = findTerm(a.dataset.term) || findTerm(a.textContent);
    if (!t) return;
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'gl-pop';
      document.body.appendChild(pop);
      pop.addEventListener('click', (ev) => {
        const l = ev.target.closest('[data-open-lesson]');
        if (l) {
          hidePop();
          hooks.openLesson?.(l.dataset.openLesson);
        }
        if (ev.target.closest('[data-more]')) {
          hidePop();
          openGlossary(t.id);
        }
      });
      window.addEventListener('keydown', (ev) => ev.key === 'Escape' && hidePop());
    }
    pop.innerHTML = `${termCard(t, { full: false })}<button type="button" class="small link" data-more="1">Sözlükte aç</button>`;
    pop.querySelector('[data-more]').onclick = () => {
      hidePop();
      openGlossary(t.id);
    };
    pop.hidden = false;
    const r = a.getBoundingClientRect();
    const W = Math.min(320, window.innerWidth - 16);
    pop.style.width = `${W}px`;
    pop.style.left = `${Math.max(8, Math.min(window.innerWidth - W - 8, r.left))}px`;
    const below = r.bottom + 8;
    pop.style.top = `${below}px`;
    const h = pop.offsetHeight;
    if (below + h > window.innerHeight - 8) pop.style.top = `${Math.max(8, r.top - h - 8)}px`;
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.classList?.contains('gl-term')) e.target.click();
  });
}
