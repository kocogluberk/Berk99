// "Soru Bankası" paneli: seviye kartları (ilerlemeyle), tüm kitapta arama, seviye okuma görünümü
// (konu özeti + çözümlü sorular, zorluk/tür süzgeci, "çözdüm" işareti). İçerik src/qbank/ altında, açılınca yüklenir.
import { QB_LEVELS, KINDS, DIFF, loadQLevel, loadAllQ, qid, questionText } from '../qbank/index.js';
import { esc, md, blocksHTML, bindCalcs, FIG_PRINT } from './blocks.js';
import { pdfSlot, fillPdfSlots } from '../content/ui.js';
import { initExamView } from './exam-view.js';
import { ICON } from './icons.js';
import { spyToc } from './toc.js';
import { art } from './menu-art.js';

const KEY = 'devre3b.qbank';
const fold = (s) =>
  String(s)
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]);
const uni = (lv) => lv.track === 'uni';

/** Bir sorunun HTML'i (panel ve PDF ortak). no: "14.1-3" gibi görünen numara. */
export function questionHTML(q, id, no, done = false, t = (s) => s) {
  const [, kname] = KINDS[q.kind] || KINDS.kavram;
  const d = Math.min(3, Math.max(1, q.diff || 1));
  return `<article class="qb-q" data-qid="${esc(id)}" data-kind="${esc(q.kind)}" data-diff="${d}">
    <header class="qb-qh"><span class="qb-no">${esc(t('Soru'))} ${esc(no)}</span><span class="qb-kind">${esc(t(kname))}</span><span class="qb-diff d${d}" title="${esc(t(DIFF[d]))}"><i></i><i></i><i></i>${esc(t(DIFF[d]))}</span>
      <button type="button" class="small ghost qb-done ${done ? 'on' : ''}" aria-pressed="${done}">${done ? ICON.checkbox : ICON.box} ${esc(t('Çözdüm'))}</button></header>
    <div class="qb-text">${md(q.q)}</div>
    ${q.fig ? `<figure class="ls-fig">${q.fig}${FIG_PRINT}</figure>` : ''}
    ${q.given?.length ? `<div class="qb-given"><b>${esc(t('Verilenler'))}</b><ul>${q.given.map((g) => `<li>${md(g)}</li>`).join('')}</ul></div>` : ''}
    ${q.hint ? `<details class="qb-hint"><summary>${ICON.bulb} ${esc(t('İpucu'))}</summary><div>${md(q.hint)}</div></details>` : ''}
    <details class="qb-sol"><summary>${ICON.check} ${esc(t('Çözüm'))}</summary><ol>${(q.solution || []).map((s) => `<li>${md(s)}</li>`).join('')}</ol><div class="qb-ans"><b>${esc(t('Sonuç'))}:</b> ${md(q.answer)}</div></details>
  </article>`;
}

/** Bir seviyenin tamamı (konu özetleri + sorular). PDF üreticisi de kullanır. */
export function levelHTML(lv, d, doneSet = new Set(), t = (s) => s) {
  const seen = new Set();
  return d.lessons
    .map((L) => {
      const les = lv.lessons.find((l) => l.id === L.id);
      const title = les?.title || L.id;
      const num = (title.match(/^\d+\.\d+/) || [`${lv.n}`])[0];
      return `<section class="qb-sec" id="qb-${esc(L.id)}">
        <h2 class="hb-h">${md(title)}</h2>
        ${L.intro?.length ? `<details class="qb-intro" open><summary>${ICON.book} ${esc(t('Konu özeti'))}</summary><div class="ls-theory">${blocksHTML(L.intro, seen, `qb-${L.id}-`)}</div></details>` : ''}
        <div class="qb-list">${L.questions.map((q, k) => questionHTML(q, qid(L.id, k), `${num}-${k + 1}`, doneSet.has(qid(L.id, k)), t)).join('')}</div>
      </section>`;
    })
    .join('');
}

/**
 * @param root #pane-qbank
 * @param o { t(s), toast(msg, kind), openLesson(id), print(html, name), lang() }
 */
export function initQbankPanel(root, o = {}) {
  const t = o.t || ((s) => s);
  const st = { open: null, q: '', diff: 0, kind: '', todo: false, done: new Set() };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (QB_LEVELS.some((l) => l.n === v.open)) st.open = v.open;
    st.done = new Set(Array.isArray(v.done) ? v.done : []);
  } catch {
    /* depolama yok */
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ open: st.open, done: [...st.done] }));
    } catch {
      /* depolama yok */
    }
  };
  const doneIn = (lv) => lv.lessons.reduce((a, l) => a + [...st.done].filter((x) => x.startsWith(`${l.id}#`)).length, 0);

  root.innerHTML = '<div class="hb qb"></div>';
  const host = root.querySelector('.qb');
  const examView = initExamView(host, { t, toast: o.toast, openLesson: o.openLesson, print: o.print, lang: o.lang || (() => 'tr'), exit: () => home() });
  let searchTimer = 0;
  let searchSeq = 0;

  function card(lv) {
    const n = doneIn(lv);
    return `<button type="button" class="dv-card hb-card qb-card" data-n="${lv.n}">
      ${art(`lvl-${lv.n}`)}<span class="hb-num">${lv.n}</span><span class="dv-name">${esc(t(lv.title))}</span>
      <span class="dv-sum">${lv.lessons.length} ${esc(t('ders'))}${n ? ` · ${ICON.checkbox} ${n} ${esc(t('çözüldü'))}` : ''}</span></button>`;
  }

  function home() {
    examView.stop();
    const school = QB_LEVELS.filter((l) => !uni(l));
    const univ = QB_LEVELS.filter(uni);
    host.innerHTML = `
      <div class="dv-hero hb-hero">
        <div class="pj-title"><h2>${esc(t('Soru Bankası'))}</h2><span class="pj-count">${QB_LEVELS.length} ${esc(t('bölüm'))} · ${QB_LEVELS.reduce((a, l) => a + l.lessons.length, 0)} ${esc(t('ders'))}</span></div>
        <p class="hint">${esc(t('Derslerin sırasıyla: her derste kısa konu özeti, ardından kolaydan zora açık uçlu ve hesap soruları. Her sorunun adım adım çözümü var; önce kendin çöz, sonra aç.'))}</p>
        <label class="pj-search"><span aria-hidden="true">${ICON.search}</span><input type="search" class="hb-q" placeholder="${esc(t('Sorularda ara… (ör. Thevenin, zener, PID)'))}" autocomplete="off" value="${esc(st.q)}"/></label>
        <button type="button" class="primary xm-open">${ICON.exam} ${esc(t(examView.hasRun() ? 'Yarım kalan sınava dön' : 'Sınav hazırla'))}</button>
      </div>
      <div class="hb-results" hidden></div>
      <div class="qb-home">
        <h3 class="qb-track">${esc(t('Temel, orta ve atölye'))}</h3><div class="hb-grid hb-index">${school.map(card).join('')}</div>
        <h3 class="qb-track">${esc(t('Üniversite'))}</h3><div class="hb-grid hb-index">${univ.map(card).join('')}</div>
      </div>`;
    host.querySelectorAll('.qb-card').forEach((b) => b.addEventListener('click', () => openLevel(Number(b.dataset.n))));
    host.querySelector('.xm-open').addEventListener('click', () => examView.open());
    const q = host.querySelector('.hb-q');
    q.addEventListener('input', () => {
      st.q = q.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(runSearch, 160);
    });
    if (st.q.trim().length >= 2) runSearch();
  }

  async function runSearch() {
    const res = host.querySelector('.hb-results');
    const grid = host.querySelector('.qb-home');
    if (!res) return;
    const raw = st.q.trim();
    if (raw.length < 2) {
      res.hidden = true;
      grid.hidden = false;
      return;
    }
    const seq = ++searchSeq;
    res.hidden = false;
    grid.hidden = true;
    res.innerHTML = `<p class="hint">${esc(t('Aranıyor…'))}</p>`;
    const all = await loadAllQ();
    if (seq !== searchSeq) return;
    const words = fold(raw).split(/\s+/).filter(Boolean);
    const hits = [];
    for (const [lv, d] of all) {
      if (!d) continue;
      for (const L of d.lessons) {
        const les = lv.lessons.find((l) => l.id === L.id);
        L.questions.forEach((q, k) => {
          const f = fold(questionText(q));
          if (!words.every((w) => f.includes(w))) return;
          hits.push({ lv, L, k, title: les?.title || L.id, snip: String(q.q).replace(/<[^>]*>|[*`]/g, '').slice(0, 160) });
        });
      }
    }
    res.innerHTML = hits.length
      ? `<p class="hint">${hits.length} ${esc(t('soru'))}</p>${hits
          .slice(0, 60)
          .map((h) => `<button type="button" class="hb-hit" data-n="${h.lv.n}" data-q="${esc(qid(h.L.id, h.k))}"><span class="hb-hit-t">${esc(h.title)} › <b>${esc(t('Soru'))} ${h.k + 1}</b></span><span class="hb-hit-s">${esc(h.snip)}…</span></button>`)
          .join('')}`
      : `<p class="hint dv-empty">${esc(t('Sonuç bulunamadı. Başka bir kelime dene.'))}</p>`;
    res.querySelectorAll('.hb-hit').forEach((b) => b.addEventListener('click', () => openLevel(Number(b.dataset.n), b.dataset.q)));
  }

  function applyFilter() {
    let shown = 0;
    host.querySelectorAll('.qb-q').forEach((a) => {
      const ok = (!st.diff || Number(a.dataset.diff) === st.diff) && (!st.kind || a.dataset.kind === st.kind) && (!st.todo || !st.done.has(a.dataset.qid));
      a.hidden = !ok;
      if (ok) shown++;
    });
    host.querySelectorAll('.qb-sec').forEach((s) => s.classList.toggle('qb-empty', !s.querySelector('.qb-q:not([hidden])')));
    const c = host.querySelector('.qb-shown');
    if (c) c.textContent = `${shown} ${t('soru')}`;
  }

  async function openLevel(n, focusQ) {
    const idx = QB_LEVELS.findIndex((l) => l.n === n);
    const lv = QB_LEVELS[idx];
    if (!lv) return home();
    st.open = n;
    save();
    host.innerHTML = `<div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(t('Tüm bölümler'))}</button></div><p class="hint">${esc(t('Bölüm yükleniyor…'))}</p>`;
    host.querySelector('.hb-back').addEventListener('click', back);
    let d;
    try {
      d = await loadQLevel(n);
    } catch {
      host.querySelector('p.hint').textContent = t('Bu bölümün soruları henüz hazır değil.');
      return;
    }
    if (st.open !== n) return;
    const total = d.lessons.reduce((a, L) => a + L.questions.length, 0);
    const prev = QB_LEVELS[idx - 1];
    const next = QB_LEVELS[idx + 1];
    const kinds = [...new Set(d.lessons.flatMap((L) => L.questions.map((q) => q.kind)))];
    host.innerHTML = `
      <div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(t('Tüm bölümler'))}</button><span class="hint">${idx + 1} / ${QB_LEVELS.length}</span></div>
      <div class="hb-head"><div><h2 class="ls-title">${esc(t('Seviye'))} ${lv.n}: ${esc(t(lv.title))}</h2><p class="hint">${d.lessons.length} ${esc(t('ders'))} · ${total} ${esc(t('soru'))}</p></div></div>
      <div class="cp-bar"><button type="button" class="small xm-lvl">${ICON.exam} ${esc(t('Bu seviyeden sınav'))}</button> ${pdfSlot('qbank', `q${lv.n}`, 'Bölümü PDF olarak aç')}</div>
      <div class="qb-filter" role="group" aria-label="${esc(t('Süzgeç'))}">
        <div class="pj-seg">${[0, 1, 2, 3].map((k) => `<button type="button" data-diff="${k}" class="${st.diff === k ? 'on' : ''}">${esc(t(k ? DIFF[k] : 'Tümü'))}</button>`).join('')}</div>
        <select class="qb-kindsel" aria-label="${esc(t('Soru türü'))}"><option value="">${esc(t('Bütün türler'))}</option>${kinds
          .map((k) => `<option value="${k}" ${st.kind === k ? 'selected' : ''}>${esc(t(KINDS[k]?.[1] || k))}</option>`)
          .join('')}</select>
        <label class="qb-todo"><input type="checkbox" ${st.todo ? 'checked' : ''}/> ${esc(t('Yalnız çözmediklerim'))}</label>
        <span class="hint qb-shown"></span>
      </div>
      <nav class="ls-toc hb-toc" lang="tr">${d.lessons
        .map((L) => {
          const les = lv.lessons.find((l) => l.id === L.id);
          const m = /^(\d+\.\d+)\s+(.*)$/.exec(les?.title || L.id);
          return `<button type="button" data-l="${esc(L.id)}" title="${esc(les?.title || L.id)}">${m ? `<b>${m[1]}</b><span> ${esc(m[2])}</span>` : esc(L.id)}</button>`;
        })
        .join('')}</nav>
      <div class="qb-body">${levelHTML(lv, d, st.done, t)}</div>
      <div class="hb-nav">${prev ? `<button type="button" class="small hb-go" data-n="${prev.n}">${ICON.back} ${esc(t('Seviye'))} ${prev.n}</button>` : '<span></span>'}${
        next ? `<button type="button" class="small primary hb-go" data-n="${next.n}">${esc(t('Seviye'))} ${next.n}</button>` : ''
      }</div>`;
    host.querySelector('.hb-back').addEventListener('click', back);
    host.querySelector('.xm-lvl').addEventListener('click', () => exam(lv.lessons.map((l) => l.id)));
    fillPdfSlots(host);
    host.querySelectorAll('.hb-go').forEach((b) => b.addEventListener('click', () => openLevel(Number(b.dataset.n))));
    spyToc(host.querySelector('.hb-toc'), [...host.querySelectorAll('.hb-toc button')].map((b) => host.querySelector(`#qb-${CSS.escape(b.dataset.l)}`)));
    host.querySelectorAll('.hb-toc button').forEach((b) => b.addEventListener('click', () => host.querySelector(`#qb-${CSS.escape(b.dataset.l)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
    host.querySelectorAll('.qb-filter [data-diff]').forEach((b) =>
      b.addEventListener('click', () => {
        st.diff = Number(b.dataset.diff);
        host.querySelectorAll('.qb-filter [data-diff]').forEach((x) => x.classList.toggle('on', x === b));
        applyFilter();
      }),
    );
    host.querySelector('.qb-kindsel').addEventListener('change', (e) => {
      st.kind = e.target.value;
      applyFilter();
    });
    host.querySelector('.qb-todo input').addEventListener('change', (e) => {
      st.todo = e.target.checked;
      applyFilter();
    });
    host.querySelector('.qb-body').addEventListener('click', (e) => {
      const b = e.target.closest('.qb-done');
      if (!b) return;
      const id = b.closest('.qb-q').dataset.qid;
      const on = !st.done.has(id);
      if (on) st.done.add(id);
      else st.done.delete(id);
      save();
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
      b.innerHTML = `${on ? ICON.checkbox : ICON.box} ${esc(t('Çözdüm'))}`;
      if (st.todo) applyFilter();
    });
    d.lessons.forEach((L) => {
      const el = host.querySelector(`#qb-${CSS.escape(L.id)}`);
      if (el && L.intro) bindCalcs(el, L.intro);
    });
    applyFilter();
    if (focusQ) {
      const a = host.querySelector(`.qb-q[data-qid="${CSS.escape(focusQ)}"]`);
      if (a) {
        a.hidden = false;
        a.scrollIntoView({ block: 'start' });
        a.classList.add('qb-flash');
      }
    } else root.scrollTop = 0;
  }

  function back() {
    st.open = null;
    save();
    home();
    root.scrollTop = 0;
  }

  function exam(lessons) {
    st.open = null;
    save();
    examView.open(lessons);
  }

  if (st.open) openLevel(st.open);
  else home();
  return { openLevel, home, exam };
}
