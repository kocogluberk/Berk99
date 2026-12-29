// El Kitabı'na özgü bloklar: işaretlenebilen kontrol listesi, malzeme galerisi, canlı bağlantı şeması.
// Canlı şemanın motoru ve çizimi ancak şema ekrana yaklaşınca yüklenir (açılış paketine girmez).
import { EXTRA_BLOCKS, esc, md } from '../ui/blocks.js';
import { ICON } from '../ui/icons.js';
import { artUrl } from '../ui/menu-art.js';
import { LIVE } from './live-list.js';
import { GALLERY } from './gallery.js';
import { hbState, hbSave } from './state.js';
import '../ui/handbook.css';

EXTRA_BLOCKS.checklist = ({ checklist: c }) =>
  `<div class="hb-check" data-check="${esc(c.id)}"><div class="hb-check-h"><b>${ICON.checkbox} ${esc(c.title)}</b><span class="hb-check-n"></span><button type="button" class="small ghost hb-check-0">Temizle</button></div><ul>${c.items
    .map((x, i) => `<li><label class="chk"><input type="checkbox" data-i="${i}"/> <span>${md(x)}</span></label></li>`)
    .join('')}</ul></div>`;

EXTRA_BLOCKS.gallery = ({ gallery }) => {
  const g = GALLERY[gallery];
  if (!g) return '';
  return `<div class="hb-gal"><b class="hb-gal-t">${esc(g.title)}</b><div class="hb-gal-g">${g.items
    .map((x) => {
      const u = artUrl(x.id);
      return `<figure>${u ? `<img src="${u}" alt="" loading="lazy" decoding="async" width="240" height="180"/>` : ''}<figcaption><b>${esc(x.name)}</b><span>${md(x.text)}</span></figcaption></figure>`;
    })
    .join('')}</div></div>`;
};

EXTRA_BLOCKS.live = ({ live }) => {
  const s = LIVE.find((x) => x.id === live);
  return s ? `<div class="hl-mount hl hl-wait" data-live="${s.id}"><b class="hl-title">${esc(s.title)}</b><p class="hint">${md(s.text)}</p></div>` : '';
};

/** Kontrol listelerini kayda bağlar. */
export function bindChecks(root) {
  const S = hbState();
  root.querySelectorAll('.hb-check').forEach((el) => {
    const id = el.dataset.check;
    const boxes = [...el.querySelectorAll('input')];
    const upd = () => {
      const n = boxes.filter((b) => b.checked).length;
      el.querySelector('.hb-check-n').textContent = `${n}/${boxes.length}`;
      el.classList.toggle('all', n === boxes.length);
      el.querySelector('.hb-check-0').hidden = !n;
    };
    const saved = new Set(S.checks[id] || []);
    boxes.forEach((b, i) => (b.checked = saved.has(i)));
    const save = () => {
      const on = boxes.flatMap((b, i) => (b.checked ? [i] : []));
      if (on.length) S.checks[id] = on;
      else delete S.checks[id];
      hbSave();
      upd();
    };
    el.addEventListener('change', save);
    el.querySelector('.hb-check-0').addEventListener('click', () => {
      boxes.forEach((b) => (b.checked = false));
      save();
      boxes[0].focus();
    });
    upd();
  });
}

let mounted = [];
/** Önceki sayfanın canlı şemalarını durdur. */
export function stopLive() {
  mounted.forEach((m) => m?.stop());
  mounted = [];
}
/** Canlı şemaları ekrana yaklaştıkça kurar. */
export function bindLive(root, o) {
  const els = [...root.querySelectorAll('.hl-mount')];
  if (!els.length) return;
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        import('./live/view.js').then(
          ({ mountLive }) => e.target.isConnected && mounted.push(mountLive(e.target, e.target.dataset.live, o)),
          () => (e.target.querySelector('.hint').textContent = 'Canlı şema yüklenemedi. Bölümü yeniden açmayı dene.'),
        );
      }
    },
    { rootMargin: '600px 0px' },
  );
  els.forEach((e) => io.observe(e));
}
/** PDF ve baskı: yer tutucuların yerine durağan çizim koyar. */
export async function fillStatic(root) {
  const els = [...root.querySelectorAll('.hl-mount')];
  root.querySelectorAll('.hb-check-0, .hb-check-n').forEach((x) => x.remove());
  if (!els.length) return;
  const { staticHTML } = await import('./live/view.js');
  els.forEach((e) => (e.outerHTML = staticHTML(e.dataset.live)));
}
