// İçerik paketinin arayüz parçaları: proje önizleme videosu ve "PDF olarak aç" düğmeleri.
// Paket yoksa hiçbir şey eklenmez (web ve Android sürümü eskisi gibi görünür).
import { contentManifest, contentURL, openContentPDF, contentKey } from './index.js';
import { t as T } from '../i18n.js';
import { ICON } from '../ui/icons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Belge için PDF düğmesi (paket varsa ve belge üretilmişse). */
export async function pdfButtonHTML(kind, key, { label = 'PDF', cls = 'small ghost' } = {}) {
  const m = await contentManifest();
  const it = m?.pdf?.[kind]?.[key];
  if (!it) return '';
  const pages = it.pages ? ` · ${it.pages} ${T('sayfa')}` : '';
  return `<button type="button" class="${cls} cp-pdf" data-cpdf="${esc(it.file)}" title="${esc(T('Çevrimdışı PDF olarak aç'))}${esc(pages)}">${ICON.file} ${esc(T(label))}</button>`;
}

/** Bir kapsayıcıya PDF düğmesi ekle (yer tutucu: [data-cp-kind][data-cp-key]). */
export async function fillPdfSlots(root) {
  for (const el of root.querySelectorAll('[data-cp-kind]:not([data-cp-done])')) {
    el.dataset.cpDone = '1';
    el.innerHTML = await pdfButtonHTML(el.dataset.cpKind, el.dataset.cpKey, { label: el.dataset.cpLabel || 'PDF' });
  }
}

/** Projenin önizleme videosu ve föy PDF'si (yer tutucu: .cp-media[data-ck]). */
export async function fillProjectMedia(root) {
  const m = await contentManifest();
  if (!m) return;
  for (const el of root.querySelectorAll('.cp-media[data-ck]:not([data-cp-done])')) {
    el.dataset.cpDone = '1';
    const k = el.dataset.ck;
    const v = m.video?.projects?.[k];
    let html = '';
    if (v) html += `<video class="cp-video" controls playsinline preload="none" poster="${esc(contentURL(v.poster))}" src="${esc(contentURL(v.file))}" aria-label="${esc(T('Proje önizleme videosu'))}"></video>`;
    const lab = m.pdf?.labs?.[k];
    if (lab) html += `<button type="button" class="small ghost cp-pdf" data-cpdf="${esc(lab.file)}">${ICON.file} ${esc(T('Föyü PDF olarak aç'))}${lab.pages ? ` · ${lab.pages} ${esc(T('sayfa'))}` : ''}</button>`;
    el.innerHTML = html;
    el.hidden = !html;
  }
}

/** Proje kartındaki yer tutucu */
export const projectMediaSlot = (name) => `<div class="cp-media" data-ck="${esc(contentKey(name))}" hidden></div>`;
/** Belge yer tutucusu */
export const pdfSlot = (kind, key, label) => `<span class="cp-slot" data-cp-kind="${esc(kind)}" data-cp-key="${esc(key)}"${label ? ` data-cp-label="${esc(label)}"` : ''}></span>`;

let wired = false;
/** PDF düğmelerinin tıklaması (belgede bir kez bağlanır). */
export function wireContentButtons(toast) {
  if (wired) return;
  wired = true;
  document.addEventListener('click', async (e) => {
    const b = e.target.closest?.('[data-cpdf]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    const ok = await openContentPDF(b.dataset.cpdf);
    if (ok === false) toast?.(T('PDF açılamadı.'), 'bad');
  });
}

/** Ayarlar'daki "İçerik paketi" satırı */
export async function fillContentInfo(el) {
  if (!el) return;
  const m = await contentManifest();
  if (!m) {
    el.textContent = T('Yüklü değil. Proje videoları, çevrimdışı PDF’ler ve yüksek çözünürlüklü dokular yalnız masaüstü (Windows) sürümüyle gelir.');
    return;
  }
  const n = (o) => Object.values(o || {}).reduce((a, g) => a + Object.keys(g || {}).length, 0);
  const vids = Object.keys(m.video?.projects || {}).length;
  el.textContent = `${vids} ${T('video')} · ${n(m.pdf)} PDF · ${n(m.texture)} ${T('doku')} · ${(m.bytes / 1e6).toFixed(0)} MB`;
}
