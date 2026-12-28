// "Tamir Atölyesi" paneli: arıza türleri (gruplu kartlar), tümünde arama, arıza görünümü:
// üstte 3B tezgâhta adım adım teşhis/tamir canlandırması, altında ayrıntılı anlatım, simülatörde deneme düğmesi.
import { FAULTS, GROUPS, loadFault, loadAllFaults } from '../repair/index.js';
import { sectionText } from '../handbook/index.js';
import { esc, md, blocksHTML, bindCalcs, theoryWords } from './blocks.js';
import { pdfSlot, fillPdfSlots } from '../content/ui.js';
import { ICON } from './icons.js';
import { spyToc } from './toc.js';
import { art } from './menu-art.js';

const KEY = 'devre3b.repair';
const fold = (s) =>
  String(s)
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' })[c]);

/**
 * @param root #pane-repair
 * @param o { t(s), toast(msg, kind), trySim(spec, fault) }
 */
export function initRepairPanel(root, o = {}) {
  const t = o.t || ((s) => s);
  const st = { open: null, q: '' };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (v.open && FAULTS.some((c) => c.id === v.open)) st.open = v.open;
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
  root.innerHTML = '<div class="hb rp"></div>';
  const host = root.querySelector('.rp');
  let sim = null; // RepairSim (Three.js) yalnız bir arıza açılınca yüklenir
  let simMod = null;
  let searchTimer = 0;
  let searchSeq = 0;

  function home() {
    if (sim) sim.stop();
    host.innerHTML = `
      <div class="dv-hero hb-hero">
        <div class="pj-title"><h2>${esc(t('Tamir Atölyesi'))}</h2><span class="pj-count">${FAULTS.length} ${esc(t('arıza türü'))}</span></div>
        <p class="hint">${esc(t('Elektronik cihazlar nasıl bozulur, arıza nasıl bulunur ve nasıl tamir edilir? Her arıza türünde 3B tezgâhta adım adım ölçüm ve tamir canlandırması, ardından ayrıntılı anlatım.'))}</p>
        <label class="pj-search"><span aria-hidden="true">${ICON.search}</span><input type="search" class="hb-q" placeholder="${esc(t('Arızalarda ara… (ör. şişmiş kondansatör, ESR, soğuk lehim)'))}" autocomplete="off" value="${esc(st.q)}"/></label>
      </div>
      <div class="ls-box warn hb-legal"><b>${ICON.warn} ${esc(t('Önce güvenlik'))}</b><div>${esc(t('Şebekeye bağlı cihazların içinde fiş çekildikten sonra bile ölümcül gerilim kalabilir (yüklü kondansatörler). Lityum piller delinince ya da kısa devre olunca yanar. Emin olmadığın işi yapma; bu bölüm bilgi ve eğitim içindir.'))}</div></div>
      <div class="hb-results" hidden></div>
      <div class="rp-groups">${GROUPS.map(
        ([g, name]) => `<h3 class="rp-gh">${esc(t(name))}</h3><div class="hb-grid">${FAULTS.filter((f) => f.group === g)
          .map(
            (c) => `<button type="button" class="dv-card hb-card" data-id="${c.id}">
          ${art(`rp-${c.id}`, 'art-photo')}<span class="dv-name">${esc(t(c.title))}</span>
          <span class="dv-sum">${esc(t(c.summary))}</span><span class="rp-tags"><span>${ICON.cube} 3B</span>${c.sim ? `<span>${ICON.play} ${esc(t('Simülatör'))}</span>` : ''}</span></button>`,
          )
          .join('')}</div>`,
      ).join('')}</div>`;
    host.querySelectorAll('.hb-card').forEach((b) => b.addEventListener('click', () => openFault(b.dataset.id)));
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
    const groups = host.querySelector('.rp-groups');
    if (!res) return;
    const raw = st.q.trim();
    if (raw.length < 2) {
      res.hidden = true;
      groups.hidden = false;
      return;
    }
    const seq = ++searchSeq;
    res.hidden = false;
    groups.hidden = true;
    res.innerHTML = `<p class="hint">${esc(t('Aranıyor…'))}</p>`;
    const all = await loadAllFaults();
    if (seq !== searchSeq) return;
    const words = fold(raw).split(/\s+/).filter(Boolean);
    const hits = [];
    for (const f of FAULTS) {
      const d = all[f.id];
      const secs = d ? d.sections : [{ id: '', title: f.title, blocks: [{ p: f.summary }] }];
      for (const s of secs) {
        const txt = `${f.title} ${sectionText(s)}`;
        const fl = fold(txt);
        if (!words.every((w) => fl.includes(w))) continue;
        const score = words.reduce((a, w) => a + (fold(s.title + f.title).includes(w) ? 10 : 0) + fl.split(w).length - 1, 0);
        const body = sectionText(s);
        const at = Math.max(0, fold(body).indexOf(words[0]) - 60);
        hits.push({ f, s, score, snip: (at ? '…' : '') + body.slice(at, at + 170) + '…' });
      }
    }
    hits.sort((a, b) => b.score - a.score);
    res.innerHTML = hits.length
      ? `<p class="hint">${hits.length} ${esc(t('sonuç'))}</p>${hits
          .slice(0, 40)
          .map((h) => `<button type="button" class="hb-hit" data-c="${h.f.id}" data-s="${h.s.id}"><span class="hb-hit-t">${ICON[h.f.icon]} ${esc(t(h.f.title))} › <b>${esc(h.s.title)}</b></span><span class="hb-hit-s">${esc(h.snip)}</span></button>`)
          .join('')}`
      : `<p class="hint dv-empty">${esc(t('Sonuç bulunamadı. Başka bir kelime dene.'))}</p>`;
    res.querySelectorAll('.hb-hit').forEach((b) => b.addEventListener('click', () => openFault(b.dataset.c, b.dataset.s)));
  }

  async function openFault(id, sectionId) {
    const idx = FAULTS.findIndex((c) => c.id === id);
    const f = FAULTS[idx];
    if (!f) return home();
    st.open = id;
    save();
    const prev = FAULTS[idx - 1];
    const next = FAULTS[idx + 1];
    host.innerHTML = `
      <div class="hb-top"><button type="button" class="small ghost hb-back">${ICON.back} ${esc(t('Tüm arızalar'))}</button><span class="hint">${idx + 1} / ${FAULTS.length}</span></div>
      <div class="hb-head"><span class="dv-icon big">${ICON[f.icon]}</span><div><h2 class="ls-title">${esc(t(f.title))}</h2><p class="hint">${esc(t(f.summary))}</p></div></div>
      <div class="rp-simhost"><p class="hint">${esc(t('3B tezgâh hazırlanıyor…'))}</p></div>
      ${f.sim ? `<div class="rp-try"><button type="button" class="small rp-trysim">${ICON.play} ${esc(t('Simülatörde dene'))}</button><span class="hint">${esc(t('Bu arızayı devrede gizli olarak oluşturur; multimetreyle ölçerek bulmaya çalış.'))}</span></div>` : ''}
      <div class="rp-text"><p class="hint">${esc(t('Anlatım yükleniyor…'))}</p></div>
      <div class="hb-nav">${prev ? `<button type="button" class="small hb-go" data-id="${prev.id}">${ICON.back} ${esc(t(prev.title))}</button>` : '<span></span>'}${
        next ? `<button type="button" class="small primary hb-go" data-id="${next.id}">${esc(t(next.title))} ${ICON.chevr}</button>` : ''
      }</div>`;
    host.querySelector('.hb-back').addEventListener('click', back);
    host.querySelectorAll('.hb-go').forEach((b) => b.addEventListener('click', () => openFault(b.dataset.id)));
    host.querySelector('.rp-trysim')?.addEventListener('click', () => o.trySim?.(f.sim, f));
    root.scrollTop = 0;
    // 3B tezgâh (Three.js ayrı parça olarak yüklenir)
    const simHost = host.querySelector('.rp-simhost');
    try {
      simMod = simMod || (await import('./repair-sim.js'));
      if (st.open !== id || !simHost.isConnected) return;
      if (!sim) sim = new simMod.RepairSim(simHost, { t });
      simHost.innerHTML = '';
      simHost.appendChild(sim.el);
      sim.open(id);
    } catch (e) {
      simHost.innerHTML = `<p class="hint">${esc(t('3B tezgâh açılamadı.'))}</p>`;
      console.warn(e);
    }
    // anlatım
    let d;
    try {
      d = await loadFault(id);
    } catch {
      const box = host.querySelector('.rp-text');
      if (box) box.innerHTML = `<p class="hint">${esc(t('Anlatım yüklenemedi. Yeniden açmayı dene.'))}</p>`;
      return;
    }
    if (st.open !== id) return;
    const box = host.querySelector('.rp-text');
    if (!box) return;
    const seen = new Set();
    const words = d.sections.reduce((a, s) => a + theoryWords(s.blocks), 0);
    box.innerHTML = `
      <div class="cp-bar">${pdfSlot('repair', f.id, 'Anlatımı PDF olarak aç')}</div>
      <nav class="ls-toc hb-toc" lang="tr"><span class="t">${ICON.clock} ≈ ${Math.max(1, Math.round(words / 160))} ${esc(t('dk okuma'))}</span>${d.sections
        .map((s) => `<button type="button" data-s="${s.id}">${esc(s.title)}</button>`)
        .join('')}</nav>
      <div class="ls-theory hb-body">${d.sections
        .map((s, k) => `<section class="hb-sec" id="rp-${f.id}-${s.id}"><h2 class="hb-h"><span>${k + 1}</span> ${md(s.title)}</h2>${blocksHTML(s.blocks, seen, `rp-${f.id}-${s.id}-`)}</section>`)
        .join('')}</div>`;
    fillPdfSlots(box);
    box.querySelectorAll('.hb-toc button').forEach((b) =>
      b.addEventListener('click', () => box.querySelector(`#rp-${f.id}-${b.dataset.s}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })),
    );
    d.sections.forEach((s) => {
      const el = box.querySelector(`#rp-${f.id}-${s.id}`);
      if (el) bindCalcs(el, s.blocks);
    });
    spyToc(box.querySelector('.hb-toc'), d.sections.map((s) => box.querySelector(`#rp-${f.id}-${s.id}`)));
    if (sectionId) box.querySelector(`#rp-${f.id}-${sectionId}`)?.scrollIntoView({ block: 'start' });
  }

  function back() {
    st.open = null;
    save();
    home();
    root.scrollTop = 0;
  }

  if (st.open) openFault(st.open);
  else home();
  return { openFault, home };
}
