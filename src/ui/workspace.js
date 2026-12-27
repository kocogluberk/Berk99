// Çalışma alanı düzeni (geniş ekran): hangi sekmede sahnenin, parça şeridinin ve bilgi sütununun görüneceğine karar verir.
//  - Tezgâh:  Parçalar, Projeler, Oluştur, Araçlar → panel + sahne + şerit + bilgi sütunu
//  - Okuma:   El Kitabı, Sorular, Cihazlar, Tamir → panel bütün genişliği kaplar; "Tezgâhı yanda göster" ile bölünür
//  - Dersler: bölünmüş başlar (uygulama sahnede yapılır), istenirse bütün genişliğe açılır
//  - Tesisat: panel + mekân önizlemesi (devre şeridi ve bilgi sütunu gizli)
import { ICON } from './icons.js';

const KEY = 'devre3b.workspace';
/** sekme → açılışta bütün genişlik mi? */
export const READING = { lessons: false, devices: true, handbook: true, qbank: true, repair: true };

/** Sekme ve tercihe göre #app sınıfları (saf; test edilir). */
export function workspaceClasses(tab, { full = {}, drawer = true, empty = false } = {}) {
  const readable = tab in READING;
  const isFull = readable && drawer && (full[tab] ?? READING[tab]);
  return {
    'wide-left': readable || tab === 'install',
    'install-open': tab === 'install',
    'ws-read': isFull,
    'ws-split': readable && drawer && !isFull,
    'ws-lib': tab === 'lib' && drawer,
    'ws-empty': empty,
  };
}

/**
 * @param o { app, isDrawerOpen(), onOcclude(on), t(s) }
 */
export function initWorkspace(o) {
  const t = o.t || ((s) => s);
  const wide = matchMedia('(min-width: 1101px)');
  let tab = 'lib';
  let empty = true;
  let full = {};
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const k of Object.keys(READING)) if (typeof v[k] === 'boolean') full[k] = v[k];
  } catch {
    /* depolama yok */
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'ws-toggle';
  btn.className = 'ws-toggle';
  o.app.appendChild(btn);

  let last = '';
  function apply() {
    const cls = workspaceClasses(tab, { full, drawer: o.isDrawerOpen(), empty });
    for (const [k, v] of Object.entries(cls)) o.app.classList.toggle(k, v);
    const read = cls['ws-read'];
    btn.hidden = !(read || cls['ws-split']);
    btn.innerHTML = read ? ICON.chevl : ICON.chevr;
    btn.title = t(read ? 'Tezgâhı yanda göster' : 'Okuma alanını genişlet');
    btn.setAttribute('aria-label', btn.title);
    o.onOcclude(read && wide.matches);
    // sahne boyutu değiştiyse tuval yeniden ölçülsün
    const key = JSON.stringify(cls);
    if (key !== last) {
      last = key;
      window.dispatchEvent(new Event('resize'));
    }
  }
  const setFull = (on, remember = true) => {
    if (!(tab in READING)) return;
    full = { ...full, [tab]: on };
    if (remember)
      try {
        localStorage.setItem(KEY, JSON.stringify(full));
      } catch {
        /* depolama yok */
      }
    apply();
  };
  btn.addEventListener('click', () => setFull(!o.app.classList.contains('ws-read')));
  wide.addEventListener('change', apply);
  // dil değişince düğmenin ipucu da değişsin diye ilk çizim çağırana bırakılır
  return {
    setTab(id) {
      tab = id;
      apply();
    },
    setEmpty(on) {
      if (on === empty) return;
      empty = on;
      apply();
    },
    apply,
    /** Devre yüklendi / parça eklendi: okuma görünümündeyse tezgâhı yanda aç (tercih olarak saklanmaz). */
    revealBench() {
      if (!o.app.classList.contains('ws-read')) return false;
      setFull(false, false);
      return true;
    },
    toggle: () => setFull(!o.app.classList.contains('ws-read')),
    get reading() {
      return o.app.classList.contains('ws-read');
    },
    get canToggle() {
      return wide.matches && tab in READING && o.isDrawerOpen();
    },
  };
}
