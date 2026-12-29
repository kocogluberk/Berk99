// "Cihazlar nasıl çalışır?" paneli: kategori çipleri + arama, cihaz kartları ve ayrıntı görünümü
// (çalışma adımları, blok şeması, içindeki parçalar ızgarası, güvenlik notu, simülatörde aç).
import { DEVICES, DEVICE_CATS, filterDevices } from '../devices/catalog.js';
import { getPart, hasPart } from '../parts/index.js';
import { whenVisible } from './part-thumbs.js';
import { ICON } from './icons.js';
import { art } from './menu-art.js';
import { t as tr, lang } from '../i18n.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const KEY = 'devre3b.devicesOpen';

/**
 * @param root #pane-devices
 * @param o { t(s), thumb(type) → Promise<url|null>, onDatasheet(type), onOpen(device), onProject(name), toast(msg) }
 */
export function initDevicesPanel(root, o) {
  const t = o.t || ((s) => s);
  const st = { q: '', cat: 'all', open: null };
  try {
    const id = localStorage.getItem(KEY);
    if (id && DEVICES.some((d) => d.id === id)) st.open = id;
  } catch {
    /* depolama yok */
  }

  root.innerHTML = `
    <div class="dv-hero">
      <div class="pj-title"><h2>${esc(t('Cihazlar nasıl çalışır?'))}</h2><span class="pj-count"></span></div>
      <p class="hint">${esc(t('Evdeki ve cebindeki cihazların içinde hangi elektronik parçalar var, nasıl birlikte çalışıyorlar? Bir cihaz seç; çoğunun sadeleştirilmiş devresini simülatörde açıp deneyebilirsin.'))}</p>
      <label class="pj-search"><span aria-hidden="true">${ICON.search}</span><input type="search" id="dv-q" placeholder="${esc(t('Cihaz ya da parça ara… (ör. buzdolabı, röle)'))}" autocomplete="off" /></label>
      <div class="dv-cats" role="group" aria-label="${esc(t('Kategori'))}"></div>
    </div>
    <div class="dv-body"></div>`;
  const count = root.querySelector('.pj-count');
  const cats = root.querySelector('.dv-cats');
  const body = root.querySelector('.dv-body');
  const input = root.querySelector('#dv-q');
  const scroller = root.closest('#setup') || root;
  let listTop = 0; // listeye dönünce kaldığı yer

  for (const [id, label] of [['all', 'Tümü'], ...DEVICE_CATS]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dv-chip';
    b.dataset.cat = id;
    b.textContent = t(label);
    b.addEventListener('click', () => {
      st.cat = id;
      st.open = null;
      render();
    });
    cats.appendChild(b);
  }
  input.addEventListener('input', () => {
    st.q = input.value;
    st.open = null;
    render();
  });

  const remember = () => {
    try {
      if (st.open) localStorage.setItem(KEY, st.open);
      else localStorage.removeItem(KEY);
    } catch {
      /* depolama yok */
    }
  };

  function fillThumbs(scope) {
    scope.querySelectorAll('[data-thumb]').forEach((img) => {
      const type = img.dataset.thumb;
      whenVisible(img, () =>
        Promise.resolve(o.thumb?.(type))
          .then((url) => {
            if (url) {
              img.src = url;
              img.classList.add('ok');
            }
          })
          .catch(() => {}),
      );
    });
  }

  function listView() {
    const list = filterDevices(DEVICES, { q: st.q, cat: st.cat, tr: lang() === 'en' ? tr : null });
    count.textContent = `${list.length} / ${DEVICES.length}`;
    if (!list.length) return `<p class="hint dv-empty">${esc(t('Aramana uyan cihaz yok.'))}</p>`;
    return `<div class="dv-grid">${list
      .map(
        (d) => `<button type="button" class="dv-card" data-dev="${esc(d.id)}">
          ${art(`dev-${d.id}`)}
          <span class="dv-name">${esc(t(d.name))}</span>
          <span class="dv-sum">${esc(t(d.summary))}</span>
          <span class="dv-meta">${d.parts.length} ${esc(t('parça'))}${d.build || d.project ? `<b>${ICON.play} ${esc(t('simülasyon'))}</b>` : ''}</span>
        </button>`,
      )
      .join('')}</div>`;
  }

  function blockDiagram(d) {
    return `<div class="dv-flow" role="list">${d.blocks
      .map(([label, type], i) => {
        const known = type && hasPart(type);
        return `${i ? '<span class="dv-arrow" aria-hidden="true">→</span>' : ''}<span role="listitem" class="dv-block${known ? ' has-part' : ''}"${known ? ` data-hl="${esc(type)}" title="${esc(t('İçindeki parçalarda göster'))}" tabindex="0"` : ''}>${esc(t(label))}</span>`;
      })
      .join('')}</div>`;
  }

  function detailView(d) {
    count.textContent = '';
    const sim = d.build
      ? `<button type="button" class="primary dv-open">${ICON.play} ${esc(t('Simülatörde aç'))}</button>`
      : d.project
        ? `<button type="button" class="primary dv-open">${ICON.play} ${esc(t('Benzer devreyi aç'))}</button>`
        : '';
    return `<article class="dv-detail">
      <button type="button" class="ghost dv-back">${ICON.back} ${esc(t('Tüm cihazlar'))}</button>
      <header class="dv-head">${art(`dev-${d.id}`, 'art-head')}<div><h3>${esc(t(d.name))}</h3><p>${esc(t(d.summary))}</p></div></header>
      <div class="dv-actions">${sim}${d.simNote ? `<span class="hint">${esc(t(d.simNote))}</span>` : ''}</div>
      <div class="dv-cols"><div class="dv-main">
      <section><h4>${esc(t('Nasıl çalışır?'))}</h4><ol class="dv-steps">${d.steps.map((s) => `<li>${esc(t(s))}</li>`).join('')}</ol></section>
      ${d.detail?.length ? `<section class="dv-more"><h4>${esc(t('Ayrıntılı anlatım'))}</h4>${d.detail.map((x) => `<p>${esc(t(x))}</p>`).join('')}</section>` : ''}
      <section><h4>${esc(t('Blok şeması'))}</h4>${blockDiagram(d)}</section>
      ${d.faults?.length ? `<section class="dv-s2"><h4>${esc(t('Sık arızalar'))}</h4><div class="dv-faults">${d.faults.map(([sym, why]) => `<div class="dv-fault"><b>${esc(t(sym))}</b><span>${esc(t(why))}</span></div>`).join('')}</div></section>` : ''}
      ${d.tips?.length ? `<section class="dv-s2"><h4>${esc(t('Bilinçli kullanım'))}</h4><ul class="dv-tips">${d.tips.map((x) => `<li>${esc(t(x))}</li>`).join('')}</ul></section>` : ''}
      </div><div class="dv-side">
      <section class="dv-s1"><h4>${esc(t('İçindeki elektronik parçalar'))}</h4><div class="dv-parts">${d.parts
        .map((p) => {
          const known = p.type && hasPart(p.type);
          return `<div class="dv-part${known ? '' : ' other'}"${known ? ` data-type="${esc(p.type)}"` : ''}>
            <div class="dv-thumb">${known ? `<img alt="" data-thumb="${esc(p.type)}" />` : '<span aria-hidden="true">' + ICON.gear + '</span>'}</div>
            <div class="dv-ptext"><b>${esc(t(p.name))}</b><span>${esc(t(p.role))}</span>${known ? `<small>${esc(getPart(p.type).name)}</small>` : ''}</div>
            ${known ? `<button type="button" class="ghost dv-ds" data-ds="${esc(p.type)}" title="${esc(t('Teknik bilgi kartı'))}">${ICON.info}</button>` : ''}
          </div>`;
        })
        .join('')}</div></section>
      ${d.specs?.length ? `<section class="dv-s1"><h4>${esc(t('Tipik değerler'))}</h4><table class="dv-specs"><tbody>${d.specs.map(([k, v]) => `<tr><th>${esc(t(k))}</th><td>${esc(t(v))}</td></tr>`).join('')}</tbody></table></section>` : ''}
      <aside class="dv-safety dv-s2"><b>${ICON.warn} ${esc(t('Güvenlik'))}</b><span>${esc(t(d.safety))}</span></aside>
      <aside class="dv-fact dv-s2"><b>${ICON.bulb} ${esc(t('Biliyor muydun?'))}</b><span>${esc(t(d.fact))}</span></aside>
      </div></div>
    </article>`;
  }

  function render() {
    cats.querySelectorAll('.dv-chip').forEach((b) => {
      const on = b.dataset.cat === st.cat;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    const d = st.open && DEVICES.find((x) => x.id === st.open);
    root.classList.toggle('open', !!d);
    body.innerHTML = d ? detailView(d) : listView();
    remember();
    if (d) {
      fillThumbs(body);
      body.querySelector('.dv-back').addEventListener('click', () => {
        const id = st.open;
        st.open = null;
        render();
        scroller.scrollTop = listTop;
        body.querySelector(`[data-dev="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
      });
      body.querySelector('.dv-open')?.addEventListener('click', () => (d.build ? o.onOpen?.(d) : o.onProject?.(d.project)));
      body.querySelectorAll('[data-ds]').forEach((b) => b.addEventListener('click', () => o.onDatasheet?.(b.dataset.ds)));
      const hl = (type) => {
        body.querySelectorAll('.dv-part').forEach((p) => p.classList.toggle('hl', p.dataset.type === type));
        body.querySelector(`.dv-part[data-type="${CSS.escape(type)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      };
      body.querySelectorAll('[data-hl]').forEach((b) => {
        b.addEventListener('click', () => hl(b.dataset.hl));
        b.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            hl(b.dataset.hl);
          }
        });
      });
      scroller.scrollTop = 0;
    } else {
      body.querySelectorAll('[data-dev]').forEach((b) =>
        b.addEventListener('click', () => {
          listTop = scroller.scrollTop;
          st.open = b.dataset.dev;
          render();
        }),
      );
    }
  }

  render();
  return {
    open(id) {
      if (!DEVICES.some((d) => d.id === id)) return;
      st.open = id;
      render();
    },
  };
}
