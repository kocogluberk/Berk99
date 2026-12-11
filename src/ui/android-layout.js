// Android yatay düzeni (html.md3 + .aland): üst çubukta 3B / Şema / Kod ve büyük "Başlat", solda büyük araç
// düğmeleri, ortada sahne kartı (görünüm küpü + yakınlaştırma), sağda Parçalar / Ölçümler paneli, altta durum çubuğu.
// Var olan öğeler yerlerinden taşınır (olay dinleyicileri korunur); masaüstü ve tarayıcı düzeni değişmez.
import { setIcon } from './icons.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (tag, attrs = {}, html = '') => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (html) e.innerHTML = html;
  return e;
};

/**
 * @param o { view, openPanel(id), closePanel(), isPanelOpen(), openCode(), setInfoTab(id), t(s) }
 */
export function initAndroidLayout(o) {
  const t = o.t || ((s) => s);
  const root = document.documentElement;
  root.classList.add('aland');
  const app = $('#app');
  o.closePanel(); // yan sayfa kapalı başlasın
  // dikey telefon kuralları ile aynı kalıplar kullanılmasın
  document.body.classList.remove('layout-phone', 'sheet-open');
  // ekran klavyesi açılınca görünür yükseklik (kod editörü ve pencereler buna göre kısalır)
  const vv = globalThis.visualViewport;
  if (vv) {
    const sync = () => root.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
    vv.addEventListener('resize', sync);
    sync();
  }

  // ------------------------------------------------ üst çubuk
  const bar = $('#appbar');
  const viewseg = $('#viewseg');
  const code = el('button', { type: 'button', id: 'btn-codeview', title: t('Kodu düzenle') });
  setIcon(code, 'code', t('Kod'));
  code.addEventListener('click', () => o.openCode());
  viewseg.appendChild(code);
  viewseg.classList.remove('small');
  $('#simmode').before(viewseg);

  const projIco = $('#btn-project > span[data-icon]');
  if (projIco) setIcon(projIco, 'edit');
  const dot = el('span', { class: 'run-dot', 'aria-hidden': 'true' });
  $('#proj-name').after(dot);

  const more = el('div', { class: 'more-wrap' });
  const moreBtn = el('button', { type: 'button', id: 'btn-more', class: 'ib', title: t('Daha fazla'), 'aria-haspopup': 'menu' });
  setIcon(moreBtn, 'more');
  const menu = el('div', { id: 'more-menu', class: 'pop menu', role: 'menu' });
  menu.hidden = true;
  const ITEMS = [
    ['palette', 'search', 'Komut paleti', () => $('#btn-palette').click()],
    ['save', 'save', 'Kaydet', () => $('#btn-save2').click()],
    ['redo', 'redo', 'Yinele', () => $('#btn-redo').click()],
    ['fit', 'home', 'Görünümü sığdır', () => $('#fit').click()],
    ['focus', 'center', 'Seçili parçaya odaklan', () => $('#btn-focus').click()],
    ['reset', 'reset', 'Simülasyonu sıfırla', () => $('#btn-reset').click()],
    null,
    ['settings', 'gear', 'Ayarlar', () => $('#btn-settings').click()],
    ['help', 'help', 'Nasıl kullanılır?', () => $('#btn-help').click()],
  ];
  for (const it of ITEMS) {
    if (!it) {
      menu.appendChild(el('hr'));
      continue;
    }
    const [id, icon, label, run] = it;
    const b = el('button', { type: 'button', role: 'menuitem', 'data-more': id });
    setIcon(b, icon, t(label));
    // menü kapandıktan sonra çalıştır: açılan başka bir pencere bu tıklamayla hemen kapanmasın
    b.addEventListener('click', () => {
      closeMenu();
      setTimeout(run, 0);
    });
    menu.appendChild(b);
  }
  const closeMenu = () => {
    menu.hidden = true;
    moreBtn.setAttribute('aria-expanded', 'false');
  };
  moreBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.hidden;
    menu.hidden = !open;
    moreBtn.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('[data-more="redo"]').disabled = $('#btn-redo').disabled;
  });
  document.addEventListener('pointerdown', (e) => {
    if (!menu.hidden && !more.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeMenu());
  more.append(moreBtn, menu);
  // etiketleri aç/kapa: sahne araç çubuğu Android'de gizli, düğme üst çubuğa taşınır
  const lbl = $('#btn-labels');
  if (lbl) bar.appendChild(lbl);
  bar.appendChild(more);

  // ------------------------------------------------ sol ray: büyük araç düğmeleri
  const modes = $('#modes');
  const undo = el('button', { type: 'button', id: 'rail-undo', title: t('Geri al') });
  setIcon(undo, 'undo', t('Geri Al'));
  undo.addEventListener('click', () => $('#btn-undo').click());
  const syncUndo = () => (undo.disabled = $('#btn-undo').disabled);
  new MutationObserver(syncUndo).observe($('#btn-undo'), { attributes: true, attributeFilter: ['disabled'] });
  syncUndo();
  const by = (s) => modes.querySelector(s);
  for (const b of [by('[data-mode="select"]'), by('[data-mode="wire"]'), by('#tool-rotate'), by('[data-mode="probe"]'), by('[data-mode="solder"]'), undo, by('[data-mode="area"]'), by('#tool-delete'), by('#tool-note')]) if (b) modes.appendChild(b);

  // ------------------------------------------------ sahne: görünüm küpü + yakınlaştırma
  const stage = $('#stage');
  const zoom = el('div', { class: 'stage-zoom' });
  zoom.append($('#btn-zoomin'), $('#btn-zoomout'));
  stage.appendChild(zoom);
  const cube = buildCube(o.view, t);
  stage.appendChild(cube);

  // ------------------------------------------------ sağ panel: Parçalar / Ölçümler
  const side = el(
    'aside',
    { id: 'side', class: 'panel' },
    `<div class="side-tabs" role="tablist">
      <button type="button" role="tab" data-side="parts" class="on">${t('Parçalar')}</button>
      <button type="button" role="tab" data-side="meas">${t('Ölçümler')}</button>
    </div>
    <div class="side-pane" data-pane="parts"></div>
    <div class="side-pane" data-pane="meas" hidden></div>`,
  );
  const parts = side.querySelector('[data-pane="parts"]');
  const meas = side.querySelector('[data-pane="meas"]');
  parts.append($('.strip-search'), $('#strip-list'));
  const all = el('button', { type: 'button', class: 'side-all' });
  setIcon(all, 'parts', t('Tüm parçalar'));
  all.addEventListener('click', () => o.openPanel('lib'));
  parts.appendChild(all);
  meas.appendChild($('#info'));
  app.appendChild(side);
  const setSide = (id) => {
    side.querySelectorAll('[data-side]').forEach((b) => {
      b.classList.toggle('on', b.dataset.side === id);
      b.setAttribute('aria-selected', String(b.dataset.side === id));
    });
    parts.hidden = id !== 'parts';
    meas.hidden = id !== 'meas';
  };
  let current = 'parts';
  const baseSetSide = setSide;
  const setSideTracked = (id) => {
    current = id;
    baseSetSide(id);
  };
  side.querySelector('.side-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-side]');
    if (b) setSideTracked(b.dataset.side);
  });
  // havya kipinde lehim istasyonu sağ panelin yerini alır (sahne kartını kapatmasın)
  const ss = $('#solder-station');
  if (ss) {
    const pane = el('div', { class: 'side-pane', 'data-pane': 'solder' });
    pane.hidden = true;
    pane.appendChild(ss);
    side.appendChild(pane);
    const sync = () => {
      const on = !ss.hidden;
      side.classList.toggle('soldering', on);
      pane.hidden = !on;
      if (on) parts.hidden = meas.hidden = true;
      else baseSetSide(current);
    };
    new MutationObserver(sync).observe(ss, { attributes: true, attributeFilter: ['hidden'] });
  }

  // ------------------------------------------------ yan sayfa (Dersler, Araçlar, Projeler, Tüm parçalar…)
  const setup = $('#setup');
  const close = el('button', { type: 'button', class: 'sheet-close ib', title: t('Kapat') });
  setIcon(close, 'close');
  close.addEventListener('click', () => o.closePanel());
  setup.prepend(close);
  $('#viewport').addEventListener('pointerdown', () => o.isPanelOpen() && o.closePanel());
  window.addEventListener('devre:close-sheet', () => o.closePanel());

  // ------------------------------------------------ alt durum çubuğu
  const sb = $('#statusbar');
  const ready = el('span', { id: 'sb-ready', class: 'sb-ready' }, `<i></i><span>${t('Hazır')}</span>`);
  const count = el('span', { id: 'sb-parts', class: 'sb-parts' });
  setIcon(count, 'layers', '');
  count.insertAdjacentHTML('beforeend', '<span class="n">0</span>');
  // sekmeler: Parçalar / Projeler / Dersler / Araçlar / Tesisat / Cihazlar / Oluştur (açık sekmeye yeniden dokununca kapanır)
  const TABS = [
    ['lib', 'parts', 'Parçalar'],
    ['presets', 'projects', 'Projeler'],
    ['lessons', 'lessons', 'Dersler'],
    ['tools', 'tools', 'Araçlar'],
    ['install', 'house', 'Tesisat'],
    ['devices', 'device', 'Cihazlar'],
    ['handbook', 'book', 'El Kitabı'],
    ['qbank', 'quiz', 'Soru Bankası'],
    ['repair', 'wrench', 'Tamir'],
    ['form', 'build', 'Oluştur'],
  ];
  const nav = el('nav', { class: 'sb-tabs', role: 'tablist', 'aria-label': t('Sekmeler') });
  for (const [id, icon, label] of TABS) {
    const b = el('button', { type: 'button', role: 'tab', id: `sb-${id}`, 'data-tab': id, title: t(label), 'aria-label': t(label) });
    setIcon(b, icon, t(label));
    b.addEventListener('click', () => {
      if (o.isPanelOpen() && $(`#tab-${id}`)?.classList.contains('active')) o.closePanel();
      else o.openPanel(id);
    });
    nav.appendChild(b);
  }
  const syncTabs = () => {
    const open = o.isPanelOpen();
    for (const b of nav.children) {
      const on = open && !!$(`#tab-${b.dataset.tab}`)?.classList.contains('active');
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    }
  };
  const mo = new MutationObserver(syncTabs);
  mo.observe(app, { attributes: true, attributeFilter: ['class'] });
  for (const [id] of TABS) {
    const tb = $(`#tab-${id}`);
    if (tb) mo.observe(tb, { attributes: true, attributeFilter: ['class'] });
  }
  syncTabs();
  sb.prepend(ready, count);
  sb.appendChild(nav);
  app.appendChild(sb);

  window.dispatchEvent(new Event('resize'));

  return {
    /** parça seçilince Ölçümler sekmesinde özellikleri göster */
    onSelect(sel) {
      if (sel && sel.kind !== 'multi') setSide('meas');
    },
    /** durum çubuğu ve proje adının yanındaki nokta */
    status({ cls, running, n }) {
      const state = cls === 'bad' ? 'bad' : running ? 'run' : 'ok';
      if (ready.dataset.s !== state) {
        ready.dataset.s = state;
        ready.lastElementChild.textContent = t(state === 'bad' ? 'Hata' : running ? 'Çalışıyor' : 'Hazır');
      }
      dot.dataset.s = state;
      const txt = `${n} ${t('parça')}`;
      const nEl = count.querySelector('.n');
      if (nEl.textContent !== txt) nEl.textContent = txt;
    },
    setSide,
  };
}

/** Sağ üstte kamerayı izleyen küp; yüze dokununca o yönden bakar */
function buildCube(view, t) {
  const wrap = el('div', { class: 'view-cube', title: t('Görünüm: bir yüze dokun') });
  const FACES = [
    ['front', 'Ön'],
    ['back', 'Arka'],
    ['right', 'Sağ'],
    ['left', 'Sol'],
    ['top', 'Üst'],
    ['bottom', 'Alt'],
  ];
  wrap.innerHTML = `<div class="vc-cube">${FACES.map(([d, l]) => `<button type="button" class="vc-face vc-${d}" data-dir="${d}" tabindex="-1">${t(l)}</button>`).join('')}</div>`;
  const cubeEl = wrap.firstElementChild;
  wrap.addEventListener('click', (e) => {
    const f = e.target.closest('[data-dir]');
    if (!f) return;
    view.snapView(f.dataset.dir === 'bottom' ? 'iso' : f.dataset.dir);
  });
  let last = '';
  const tick = () => {
    if (view.viewAngles && !wrap.hidden) {
      const { az, el: e } = view.viewAngles();
      const k = `rotateX(${(-e).toFixed(1)}deg) rotateY(${(-az).toFixed(1)}deg)`;
      if (k !== last) cubeEl.style.transform = last = k;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return wrap;
}
