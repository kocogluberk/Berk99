// "Elektrikçinin El Kitabı" paneli: bölüm kartları, tüm kitapta arama, bölüm okuma görünümü
// (içindekiler, yer imi, not, okuma ilerlemesi, bölüm sınavı). İçerik src/handbook/ altında, araç sayfaları
// (canlı şemalar, malzeme tanıma, hesaplar, ölçüm raporu, usta sınavı) handbook-pages.js'te; hepsi açılınca yüklenir.
import { CHAPTERS, loadChapter, loadAll, sectionText } from '../handbook/index.js';
import { esc, md, blocksHTML, bindCalcs, theoryWords } from './blocks.js';
import { pdfSlot, fillPdfSlots } from '../content/ui.js';
import { ICON } from './icons.js';
import { spyToc } from './toc.js';
import { art } from './menu-art.js';
import { hbState, hbSave } from '../handbook/state.js';

/** Kitabın araç sayfaları (içerikleri handbook-pages.js) */
export const HB_PAGES = [
  { id: 'live', icon: 'bolt', title: 'Canlı şemalar', text: 'Anahtara bas, ölç, arızayı bul' },
  { id: 'gallery', icon: 'eye', title: 'Malzeme tanıma', text: 'Alet ve malzemelerin 3B resimleri' },
  { id: 'calcs', icon: 'sigma', title: 'Hesap araçları', text: 'Kesit, gerilim düşümü, motor ve diğerleri' },
  { id: 'measure', icon: 'file', title: 'Ölçüm raporu', text: 'Ölçümleri gir, sınırla karşılaştır, PDF al' },
  { id: 'exam', icon: 'exam', title: 'Usta sınavı', text: 'Bütün bölümlerden karışık sorular' },
  { id: 'marks', icon: 'star', title: 'Yer imleri ve notlar', text: 'İşaretlediklerin ve yazdıkların' },
];
const pages = () => import('./handbook-pages.js');
const extras = () => import('../handbook/blocks-extra.js');
// arama: Türkçe küçük harf + aksan katlama ("sigorta" = "SİGORTA", "kacak" = "kaçak")
const fold = (s) =>
  String(s)
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]);

/**
 * @param root #pane-handbook
 * @param o { t(s), toast(msg, kind), print(html, name), save(file) }
 */
export function initHandbookPanel(root, o = {}) {
  const t = o.t || ((s) => s);
  const S = hbState();
  if (S.open && !CHAPTERS.some((c) => c.id === S.open)) S.open = null;
  const st = { open: S.open, page: null, q: '' };
  const save = () => {
    S.open = st.open;
    hbSave();
  };
  // okuma düzeninde kaydırılan öğe panelin kendisi değil, üst kabıdır
  const toTop = () => {
    for (let e = root; e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0;
  };
  let ex = null; // blocks-extra.js (yüklendiyse)
  const chapNo = (id) => CHAPTERS.findIndex((c) => c.id === id) + 1;
  const readPct = (id) => (S.size[id] ? Math.min(1, (S.read[id]?.length || 0) / S.size[id]) : 0);

  root.innerHTML = '<div class="hb"></div>';
  const host = root.querySelector('.hb');
  let searchTimer = 0;
  let searchSeq = 0;

  function home() {
    ex?.stopLive();
    st.page = null;
    const last = S.last && CHAPTERS.find((c) => c.id === S.last.c);
    const done = CHAPTERS.filter((c) => readPct(c.id) === 1).length;
    host.innerHTML = `
      <div class="dv-hero hb-hero">
        <div class="pj-title"><h2>${esc(t('Elektrikçinin El Kitabı'))}</h2><span class="pj-count">${CHAPTERS.length} ${esc(t('bölüm'))}</span></div>
        <p class="hint">${esc(t('Sahada elektrik işleri: güvenlik, kablo ve sigorta seçimi, topraklama, tesisat, pano, motorlar, test ve arıza bulma. Uygulamada ne yapılır, nasıl yapılır, nelere dikkat edilir?'))}</p>
        <label class="pj-search"><span aria-hidden="true">${ICON.search}</span><input type="search" class="hb-q" placeholder="${esc(t('Kitapta ara… (ör. vavien, kaçak akım, 2,5 mm²)'))}" autocomplete="off" value="${esc(st.q)}"/></label>
      </div>
      <div class="ls-box warn hb-legal"><b>${ICON.warn} ${esc(t('Önce güvenlik'))}</b><div>${esc(t('Şebekeye bağlı tesisatta çalışmak hayati tehlike taşır. Bina tesisatında iş yapmak, ilgili mevzuata göre yetki belgesi gerektirir. Bu kitap bilgi ve eğitim içindir; uygulamada yürürlükteki yönetmelik ve standartlar esas alınır.'))}</div></div>
      <div class="hb-results" hidden></div>
      <div class="hb-start">
        ${last ? `<button type="button" class="hb-cont"><span>${esc(t('Kaldığın yer'))}</span><b>${chapNo(last.id)}. ${esc(t(last.title))}</b>${S.last.t ? `<em>${esc(S.last.t)}</em>` : ''}${ICON.next}</button>` : ''}
        <div class="hb-tools">${HB_PAGES.map((p) => `<button type="button" data-p="${p.id}">${ICON[p.icon]}<b>${esc(t(p.title))}</b><span>${esc(t(p.text))}</span></button>`).join('')}</div>
        ${done ? `<p class="hint hb-done">${ICON.check} ${done} / ${CHAPTERS.length} ${esc(t('bölüm okundu'))}</p>` : ''}
      </div>
      <div class="hb-grid hb-index">${CHAPTERS.map((c, i) => {
        const pct = readPct(c.id);
        const best = S.quiz[c.id]?.best;
        return `<button type="button" class="dv-card hb-card" data-id="${c.id}">
          ${art(`hb-${c.id}`)}<span class="hb-num">${i + 1}</span><span class="dv-name">${esc(t(c.title))}</span>
          <span class="dv-sum">${esc(t(c.summary))}</span>${
            pct || best !== undefined
              ? `<span class="hb-meta">${pct ? `<i aria-hidden="true"><u style="width:${pct * 100}%"></u></i><span>${pct === 1 ? `${ICON.check} ${esc(t('Okundu'))}` : `%${Math.round(pct * 100)} ${esc(t('okundu'))}`}</span>` : ''}${best !== undefined ? `<span>${esc(t('Sınav'))} %${best}</span>` : ''}</span>`
              : ''
          }</button>`;
      }).join('')}</div>`;
    host.querySelectorAll('.hb-card').forEach((b) => b.addEventListener('click', () => openChapter(b.dataset.id)));
    host.querySelectorAll('.hb-tools button').forEach((b) => b.addEventListener('click', () => openPage(b.dataset.p)));
    host.querySelector('.hb-cont')?.addEventListener('click', () => openChapter(S.last.c, S.last.s));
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
    const grid = host.querySelector('.hb-grid');
    const start = host.querySelector('.hb-start');
    if (!res) return;
    const raw = st.q.trim();
    if (raw.length < 2) {
      res.hidden = true;
      grid.hidden = false;
      start.hidden = false;
      return;
    }
    const seq = ++searchSeq;
    res.hidden = false;
    grid.hidden = true;
    start.hidden = true;
    res.innerHTML = `<p class="hint">${esc(t('Aranıyor…'))}</p>`;
    let all;
    try {
      all = await loadAll();
    } catch {
      res.innerHTML = `<p class="hint">${esc(t('Bölümler yüklenemedi.'))}</p>`;
      return;
    }
    if (seq !== searchSeq) return;
    const words = fold(raw).split(/\s+/).filter(Boolean);
    const hits = [];
    for (const [c, d] of all) {
      for (const s of d.sections) {
        const txt = sectionText(s);
        const f = fold(txt);
        if (!words.every((w) => f.includes(w))) continue;
        const score = words.reduce((a, w) => a + (fold(s.title).includes(w) ? 10 : 0) + f.split(w).length - 1, 0);
        const at = Math.max(0, f.indexOf(words[0]) - 60);
        const snip = (at ? '…' : '') + txt.slice(at, at + 170) + '…';
        hits.push({ c, s, score, snip });
      }
    }
    hits.sort((a, b) => b.score - a.score);
    const mark = (s) => {
      let h = esc(s);
      const fh = fold(h);
      // eşleşen yerleri işaretle (katlanmış metinde bulunan konumlar asıl metinde de aynı uzunluktadır)
      const spans = [];
      for (const w of words) {
        let i = fh.indexOf(w);
        while (i >= 0) {
          spans.push([i, i + w.length]);
          i = fh.indexOf(w, i + w.length);
        }
      }
      spans.sort((a, b) => b[0] - a[0]);
      let last = Infinity;
      for (const [a, b] of spans) {
        if (b > last) continue;
        h = `${h.slice(0, a)}<mark>${h.slice(a, b)}</mark>${h.slice(b)}`;
        last = a;
      }
      return h;
    };
    res.innerHTML = hits.length
      ? `<p class="hint">${hits.length} ${esc(t('sonuç'))}</p>${hits
          .slice(0, 40)
          .map((h) => `<button type="button" class="hb-hit" data-c="${h.c.id}" data-s="${h.s.id}"><span class="hb-hit-t">${esc(t(h.c.title))} › <b>${esc(h.s.title)}</b></span><span class="hb-hit-s">${mark(h.snip)}</span></button>`)
          .join('')}`
      : `<p class="hint dv-empty">${esc(t('Sonuç bulunamadı. Başka bir kelime dene.'))}</p>`;
    res.querySelectorAll('.hb-hit').forEach((b) => b.addEventListener('click', () => openChapter(b.dataset.c, b.dataset.s)));
  }

  async function openChapter(id, sectionId) {
    const idx = CHAPTERS.findIndex((c) => c.id === id);
    const c = CHAPTERS[idx];
    if (!c) return home();
    ex?.stopLive();
    st.open = id;
    st.page = null;
    save();
    host.innerHTML = `<div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(t('Tüm bölümler'))}</button></div><p class="hint">${esc(t('Bölüm yükleniyor…'))}</p>`;
    host.querySelector('.hb-back').addEventListener('click', back);
    let d;
    try {
      [d, ex] = await Promise.all([loadChapter(id), extras()]);
    } catch {
      if (st.open !== id) return;
      host.querySelector('p.hint').textContent = t('Bölüm yüklenemedi. Yeniden açmayı dene.');
      return;
    }
    if (st.open !== id) return;
    S.size[id] = d.sections.length;
    const key = (s) => `${id}/${s.id}`;
    const isRead = (s) => !!S.read[id]?.includes(s.id);
    const seen = new Set();
    const words = d.sections.reduce((a, s) => a + theoryWords(s.blocks), 0);
    const prev = CHAPTERS[idx - 1];
    const next = CHAPTERS[idx + 1];
    host.innerHTML = `
      <div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(t('Tüm bölümler'))}</button><span class="hint">${idx + 1} / ${CHAPTERS.length}</span></div>
      <div class="hb-head"><div><h2 class="ls-title">${idx + 1}. ${esc(t(c.title))}</h2><p class="hint">${esc(t(c.summary))}</p></div></div>
      <div class="cp-bar">${pdfSlot('handbook', c.id, 'Bölümü PDF olarak aç')}</div>
      <nav class="ls-toc hb-toc" lang="tr"><span class="t">${ICON.clock} ≈ ${Math.max(1, Math.round(words / 160))} ${esc(t('dk okuma'))}</span>${d.sections
        .map((s) => `<button type="button" data-s="${s.id}"${isRead(s) ? ' class="read"' : ''}>${esc(s.title)}</button>`)
        .join('')}</nav>
      <div class="ls-theory hb-body">${d.sections
        .map((s, k) => `<section class="hb-sec" id="hb-${c.id}-${s.id}"><div class="hb-hrow"><h2 class="hb-h"><span>${idx + 1}.${k + 1}</span> ${md(s.title)}</h2><button type="button" class="ghost hb-star" title="${esc(t('Yer imi'))}" aria-label="${esc(t('Yer imi'))}: ${esc(s.title)}" aria-pressed="${S.marks.includes(key(s))}">${ICON.star}${ICON.starfill}</button><button type="button" class="ghost hb-pen${S.notes[key(s)] ? ' on' : ''}" title="${esc(t('Not yaz'))}" aria-label="${esc(t('Not yaz'))}: ${esc(s.title)}" aria-expanded="${!!S.notes[key(s)]}">${ICON.edit}</button></div><div class="hb-note"${S.notes[key(s)] ? '' : ' hidden'}><textarea rows="2" aria-label="${esc(t('Notun'))}: ${esc(s.title)}" placeholder="${esc(t('Bu kısımla ilgili notun…'))}">${esc(S.notes[key(s)] || '')}</textarea></div>${blocksHTML(s.blocks, seen, `hb-${c.id}-${s.id}-`)}</section>`)
        .join('')}</div>
      ${d.quiz ? '<section class="hb-quiz"></section>' : ''}
      <div class="hb-nav">${prev ? `<button type="button" class="small hb-go" data-id="${prev.id}">${ICON.back} ${esc(t(prev.title))}</button>` : '<span></span>'}${
        next ? `<button type="button" class="small primary hb-go" data-id="${next.id}">${esc(t(next.title))}</button>` : ''
      }</div>`;
    host.querySelector('.hb-back').addEventListener('click', back);
    fillPdfSlots(host);
    host.querySelectorAll('.hb-go').forEach((b) => b.addEventListener('click', () => openChapter(b.dataset.id)));
    host.querySelectorAll('.hb-toc button').forEach((b) =>
      b.addEventListener('click', () => host.querySelector(`#hb-${c.id}-${b.dataset.s}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })),
    );
    d.sections.forEach((s) => {
      const el = host.querySelector(`#hb-${c.id}-${s.id}`);
      if (el) bindCalcs(el, s.blocks);
    });
    const secs = d.sections.map((s) => host.querySelector(`#hb-${c.id}-${s.id}`));
    bindSections(id, d, secs);
    if (d.quiz) quizCard(c, d);
    ex.bindChecks(host);
    ex.bindLive(host, { t });
    spyToc(host.querySelector('.hb-toc'), secs, (k) => {
      if (st.open !== id || !root.offsetParent) return;
      S.last = { c: id, s: d.sections[k].id, t: d.sections[k].title };
      hbSave();
    });
    if (sectionId) host.querySelector(`#hb-${c.id}-${sectionId}`)?.scrollIntoView({ block: 'start' });
    else toTop();
  }

  /** Yer imi, not ve "okundu" işareti (kısmın sonu ekranda 1,5 sn kalınca). */
  function bindSections(id, d, secs) {
    const wait = new Map();
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const i = secs.indexOf(e.target.parentElement);
        clearTimeout(wait.get(i));
        if (!e.isIntersecting || i < 0) continue;
        wait.set(
          i,
          setTimeout(() => {
            if (st.open !== id || !e.target.isConnected || !root.offsetParent) return;
            io.unobserve(e.target);
            const r = (S.read[id] ||= []);
            if (!r.includes(d.sections[i].id)) r.push(d.sections[i].id);
            hbSave();
            host.querySelector(`.hb-toc [data-s="${d.sections[i].id}"]`)?.classList.add('read');
          }, 1500),
        );
      }
    });
    d.sections.forEach((s, i) => {
      const el = secs[i];
      const k = `${id}/${s.id}`;
      const star = el.querySelector('.hb-star');
      const pen = el.querySelector('.hb-pen');
      const note = el.querySelector('.hb-note');
      const ta = note.querySelector('textarea');
      star.addEventListener('click', () => {
        const on = !S.marks.includes(k);
        S.marks = on ? [...S.marks, k] : S.marks.filter((m) => m !== k);
        star.setAttribute('aria-pressed', String(on));
        hbSave();
      });
      pen.addEventListener('click', () => {
        note.hidden = !note.hidden;
        pen.setAttribute('aria-expanded', String(!note.hidden));
        if (!note.hidden) ta.focus();
      });
      ta.addEventListener('input', () => {
        if (ta.value.trim()) S.notes[k] = ta.value;
        else delete S.notes[k];
        pen.classList.toggle('on', !!S.notes[k]);
        hbSave();
      });
      if (!S.read[id]?.includes(s.id)) {
        const end = document.createElement('div');
        end.className = 'hb-end';
        el.append(end);
        io.observe(end);
      }
    });
  }

  function quizCard(c, d) {
    const el = host.querySelector('.hb-quiz');
    const best = S.quiz[c.id]?.best;
    el.innerHTML = `<h2 class="hb-h">${ICON.exam} ${esc(t('Bölüm sınavı'))}</h2><p class="hint">${d.quiz.length} ${esc(t('soru. Her cevaptan sonra açıklaması gösterilir; geçme notu %70.'))}${best !== undefined ? ` ${esc(t('En iyi sonucun'))}: %${best}` : ''}</p><button type="button" class="primary">${esc(t(best === undefined ? 'Sınava başla' : 'Yeniden çöz'))}</button>`;
    const start = async () => {
      const { runQuiz, shuffle } = await import('./handbook-quiz.js');
      if (!el.isConnected) return;
      runQuiz(el, {
        title: t('Bölüm sınavı'),
        items: shuffle(d.quiz),
        t,
        onDone: (pct) => {
          S.quiz[c.id] = { best: Math.max(pct, S.quiz[c.id]?.best ?? 0), n: (S.quiz[c.id]?.n || 0) + 1 };
          hbSave();
        },
        onExit: () => quizCard(c, d),
        again: start,
      });
    };
    el.querySelector('button').addEventListener('click', start);
  }

  /** Araç sayfası: live | gallery | calcs | measure | exam | marks */
  async function openPage(id, arg) {
    if (!HB_PAGES.some((p) => p.id === id)) return home();
    ex?.stopLive();
    st.open = null;
    st.page = id;
    save();
    toTop();
    host.innerHTML = `<p class="hint">${esc(t('Bölüm yükleniyor…'))}</p>`;
    try {
      const [{ PAGES }, e] = await Promise.all([pages(), extras()]);
      ex = e;
      if (st.page !== id) return;
      await PAGES[id](host, { t, fold, toast: o.toast || (() => {}), print: o.print, save: o.save, back, openChapter }, arg);
    } catch (err) {
      console.error(err);
      if (st.page === id) {
        home();
        o.toast?.(t('Sayfa açılamadı. Yeniden dene.'), 'bad');
      }
    }
  }

  function back() {
    st.open = null;
    save();
    home();
    toTop();
  }

  if (st.open) openChapter(st.open);
  else home();
  return { openChapter, openPage, home };
}
