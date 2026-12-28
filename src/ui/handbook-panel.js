// "Elektrikçinin El Kitabı" paneli: bölüm kartları, tüm kitapta arama, bölüm okuma görünümü
// (içindekiler, bölüm bölüm anlatım, önceki/sonraki bölüm). İçerik src/handbook/ altında, açılınca yüklenir.
import { CHAPTERS, loadChapter, loadAll, sectionText } from '../handbook/index.js';
import { esc, md, blocksHTML, bindCalcs, theoryWords } from './blocks.js';
import { pdfSlot, fillPdfSlots } from '../content/ui.js';
import { ICON } from './icons.js';
import { spyToc } from './toc.js';
import { art } from './menu-art.js';

const KEY = 'devre3b.handbook';
// arama: Türkçe küçük harf + aksan katlama ("sigorta" = "SİGORTA", "kacak" = "kaçak")
const fold = (s) =>
  String(s)
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]);

/**
 * @param root #pane-handbook
 * @param o { t(s), toast(msg, kind) }
 */
export function initHandbookPanel(root, o = {}) {
  const t = o.t || ((s) => s);
  const st = { open: null, q: '' };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (v.open && CHAPTERS.some((c) => c.id === v.open)) st.open = v.open;
  } catch {
    /* depolama yok */
  }
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ open: st.open }));
    } catch {
      /* depolama yok */
    }
  };

  root.innerHTML = '<div class="hb"></div>';
  const host = root.querySelector('.hb');
  let searchTimer = 0;
  let searchSeq = 0;

  function home() {
    host.innerHTML = `
      <div class="dv-hero hb-hero">
        <div class="pj-title"><h2>${esc(t('Elektrikçinin El Kitabı'))}</h2><span class="pj-count">${CHAPTERS.length} ${esc(t('bölüm'))}</span></div>
        <p class="hint">${esc(t('Sahada elektrik işleri: güvenlik, kablo ve sigorta seçimi, topraklama, tesisat, pano, motorlar, test ve arıza bulma. Uygulamada ne yapılır, nasıl yapılır, nelere dikkat edilir?'))}</p>
        <label class="pj-search"><span aria-hidden="true">${ICON.search}</span><input type="search" class="hb-q" placeholder="${esc(t('Kitapta ara… (ör. vavien, kaçak akım, 2,5 mm²)'))}" autocomplete="off" value="${esc(st.q)}"/></label>
      </div>
      <div class="ls-box warn hb-legal"><b>${ICON.warn} ${esc(t('Önce güvenlik'))}</b><div>${esc(t('Şebekeye bağlı tesisatta çalışmak hayati tehlike taşır. Bina tesisatında iş yapmak, ilgili mevzuata göre yetki belgesi gerektirir. Bu kitap bilgi ve eğitim içindir; uygulamada yürürlükteki yönetmelik ve standartlar esas alınır.'))}</div></div>
      <div class="hb-results" hidden></div>
      <div class="hb-grid hb-index">${CHAPTERS.map(
        (c, i) => `<button type="button" class="dv-card hb-card" data-id="${c.id}">
          ${art(`hb-${c.id}`)}<span class="hb-num">${i + 1}</span><span class="dv-name">${esc(t(c.title))}</span>
          <span class="dv-sum">${esc(t(c.summary))}</span></button>`,
      ).join('')}</div>`;
    host.querySelectorAll('.hb-card').forEach((b) => b.addEventListener('click', () => openChapter(b.dataset.id)));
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
    st.open = id;
    save();
    host.innerHTML = `<div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(t('Tüm bölümler'))}</button></div><p class="hint">${esc(t('Bölüm yükleniyor…'))}</p>`;
    host.querySelector('.hb-back').addEventListener('click', back);
    let d;
    try {
      d = await loadChapter(id);
    } catch {
      host.querySelector('p.hint').textContent = t('Bölüm yüklenemedi. Yeniden açmayı dene.');
      return;
    }
    if (st.open !== id) return;
    const seen = new Set();
    const words = d.sections.reduce((a, s) => a + theoryWords(s.blocks), 0);
    const prev = CHAPTERS[idx - 1];
    const next = CHAPTERS[idx + 1];
    host.innerHTML = `
      <div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(t('Tüm bölümler'))}</button><span class="hint">${idx + 1} / ${CHAPTERS.length}</span></div>
      <div class="hb-head"><div><h2 class="ls-title">${idx + 1}. ${esc(t(c.title))}</h2><p class="hint">${esc(t(c.summary))}</p></div></div>
      <div class="cp-bar">${pdfSlot('handbook', c.id, 'Bölümü PDF olarak aç')}</div>
      <nav class="ls-toc hb-toc" lang="tr"><span class="t">${ICON.clock} ≈ ${Math.max(1, Math.round(words / 160))} ${esc(t('dk okuma'))}</span>${d.sections
        .map((s) => `<button type="button" data-s="${s.id}">${esc(s.title)}</button>`)
        .join('')}</nav>
      <div class="ls-theory hb-body">${d.sections
        .map((s, k) => `<section class="hb-sec" id="hb-${c.id}-${s.id}"><h2 class="hb-h"><span>${idx + 1}.${k + 1}</span> ${md(s.title)}</h2>${blocksHTML(s.blocks, seen, `hb-${c.id}-${s.id}-`)}</section>`)
        .join('')}</div>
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
    spyToc(host.querySelector('.hb-toc'), d.sections.map((s) => host.querySelector(`#hb-${c.id}-${s.id}`)));
    if (sectionId) host.querySelector(`#hb-${c.id}-${sectionId}`)?.scrollIntoView({ block: 'start' });
    else root.scrollTop = 0;
  }

  function back() {
    st.open = null;
    save();
    home();
    root.scrollTop = 0;
  }

  if (st.open) openChapter(st.open);
  else home();
  return { openChapter, home };
}
