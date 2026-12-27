// Komut paleti (Ctrl+K / ⌘K): komutlar, parçalar, projeler ve paneller arasında yazarak arama.
// Bulanık eşleşme saf fonksiyondur (test edilir); arayüz tek bir kalıcı öğeyle çalışır.

const FOLD = { ı: 'i', İ: 'i', ş: 's', Ş: 's', ğ: 'g', Ğ: 'g', ü: 'u', Ü: 'u', ö: 'o', Ö: 'o', ç: 'c', Ç: 'c', â: 'a', î: 'i', û: 'u' };
/** Türkçe karakterleri sadeleştirip küçük harfe çevirir (arama için) */
export function fold(s) {
  return String(s ?? '')
    .replace(/[ıİşŞğĞüÜöÖçÇâîû]/g, (ch) => FOLD[ch])
    .toLowerCase();
}

/**
 * Bulanık puan: sorgu harfleri metinde sırayla geçmeli. Kelime başı, ardışık harf ve
 * baştan eşleşme ödüllendirilir. Eşleşmezse null; eşleşirse { score, hits } (hits: vurgulanacak indeksler).
 */
export function fuzzyScore(query, text) {
  const q = fold(query).replace(/\s+/g, ' ').trim();
  if (!q) return { score: 0, hits: [] };
  const t = fold(text);
  // önce düz alt dize (en güçlü eşleşme)
  const at = t.indexOf(q);
  if (at >= 0) {
    const wordStart = at === 0 || /[\s(/+\-–·:]/.test(t[at - 1]);
    return { score: 1000 - at * 2 + (wordStart ? 200 : 0) - t.length * 0.1, hits: [...q].map((_, i) => at + i) };
  }
  // kelime kelime: her sorgu kelimesi metinde bir yerde geçmeli
  const words = q.split(' ');
  if (words.length > 1) {
    const hits = [];
    let score = 400;
    for (const w of words) {
      const i = t.indexOf(w);
      if (i < 0) return subseq(q.replace(/ /g, ''), t);
      for (let k = 0; k < w.length; k++) hits.push(i + k);
      score -= i;
    }
    return { score, hits };
  }
  return subseq(q, t);
}

function subseq(q, t) {
  let ti = 0;
  let score = 0;
  let prev = -2;
  const hits = [];
  for (const ch of q) {
    const i = t.indexOf(ch, ti);
    if (i < 0) return null;
    hits.push(i);
    score += i === prev + 1 ? 8 : 1;
    if (i === 0 || /[\s(/+\-–·:]/.test(t[i - 1])) score += 6;
    prev = i;
    ti = i + 1;
  }
  return { score: score - (hits[hits.length - 1] - hits[0]) * 0.5 - t.length * 0.05, hits };
}

/** Öğeleri sorguya göre süzüp sıralar. Boş sorguda grup sırası korunur. */
export function rankItems(items, query, limit = 60) {
  if (!query.trim()) return items.filter((it) => !it.hiddenUntilSearch).slice(0, limit).map((it) => ({ it, hits: [] }));
  const out = [];
  for (const it of items) {
    const m = fuzzyScore(query, it.label);
    const k = it.keywords ? fuzzyScore(query, it.keywords) : null;
    if (!m && !k) continue;
    const score = Math.max(m?.score ?? -Infinity, (k?.score ?? -Infinity) - 50) + (it.boost || 0);
    out.push({ it, hits: m?.hits || [], score });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit);
}

const escHTML = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
function highlight(label, hits) {
  if (!hits.length) return escHTML(label);
  const set = new Set(hits);
  return [...label].map((ch, i) => (set.has(i) ? `<mark>${escHTML(ch)}</mark>` : escHTML(ch))).join('');
}

/**
 * Paleti kurar. getItems(): [{ group, icon, label, hint, keywords, run, hiddenUntilSearch, boost }]
 * Dönüş: { open, close, isOpen }
 */
export function initPalette({ getItems, placeholder = 'Komut, parça, proje veya ders ara…', recentLabel = 'Son kullanılanlar', recentKey = 'devre3b.palette' }) {
  const keyOf = (it) => `${it.group}|${it.label}`;
  const recents = () => {
    try {
      const a = JSON.parse(localStorage.getItem(recentKey) || '[]');
      return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  };
  const remember = (it) => {
    try {
      localStorage.setItem(recentKey, JSON.stringify([keyOf(it), ...recents().filter((k) => k !== keyOf(it))].slice(0, 6)));
    } catch {
      /* depolama yok */
    }
  };
  const root = document.createElement('div');
  root.className = 'cmdk';
  root.hidden = true;
  root.innerHTML = `<div class="cmdk-card" role="dialog" aria-modal="true" aria-label="Komut paleti">
    <div class="cmdk-in"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 10.5 14 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      <input type="text" role="combobox" aria-expanded="true" aria-controls="cmdk-list" autocomplete="off" spellcheck="false" placeholder="${escHTML(placeholder)}" /></div>
    <ul class="cmdk-list" id="cmdk-list" role="listbox"></ul>
    <div class="cmdk-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> gez</span><span><kbd>Enter</kbd> çalıştır</span><span><kbd>Esc</kbd> kapat</span></div>
  </div>`;
  document.body.appendChild(root);
  const input = root.querySelector('input');
  const list = root.querySelector('.cmdk-list');
  let items = [];
  let shown = [];
  let sel = 0;
  let lastFocus = null;
  let recentItems = [];

  function render() {
    shown = rankItems(items, input.value);
    if (!input.value.trim()) shown = [...recentItems, ...shown];
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    if (!shown.length) {
      list.innerHTML = `<li class="cmdk-empty">Sonuç yok</li>`;
      return;
    }
    let html = '';
    let grp = null;
    const searching = !!input.value.trim();
    shown.forEach(({ it, hits }, i) => {
      if (!searching && it.group !== grp) {
        grp = it.group;
        html += `<li class="cmdk-group" role="presentation">${escHTML(grp)}</li>`;
      }
      html += `<li class="cmdk-item${i === sel ? ' on' : ''}" role="option" id="cmdk-o${i}" aria-selected="${i === sel}" data-i="${i}"><span class="ci">${it.icon || '›'}</span><span>${highlight(it.label, hits)}</span><span class="cd">${escHTML(searching ? it.group + (it.hint ? ` · ${it.hint}` : '') : it.hint || '')}</span></li>`;
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', `cmdk-o${sel}`);
    list.querySelector('.cmdk-item.on')?.scrollIntoView({ block: 'nearest' });
  }

  function move(d) {
    if (!shown.length) return;
    sel = (sel + d + shown.length) % shown.length;
    list.querySelectorAll('.cmdk-item').forEach((el) => {
      const on = Number(el.dataset.i) === sel;
      el.classList.toggle('on', on);
      el.setAttribute('aria-selected', on);
    });
    input.setAttribute('aria-activedescendant', `cmdk-o${sel}`);
    list.querySelector('.cmdk-item.on')?.scrollIntoView({ block: 'nearest' });
  }

  function exec(i) {
    const r = shown[i];
    if (!r) return;
    close();
    remember(r.orig || r.it);
    // paleti kapattıktan sonra çalıştır (odak ve kısayollar normale dönsün)
    setTimeout(() => r.it.run(), 0);
  }

  function open() {
    if (!root.hidden) return;
    lastFocus = document.activeElement;
    const all = getItems();
    // boş sorguda önce son kullanılanlar (aynı öğe altta kendi grubunda da durur)
    const byKey = new Map(all.map((it) => [keyOf(it), it]));
    const last = recents().map((k) => byKey.get(k)).filter(Boolean).slice(0, 5);
    recentItems = last.map((it) => ({ it: { ...it, group: recentLabel, hiddenUntilSearch: false }, orig: it, hits: [] }));
    items = all;
    input.value = '';
    sel = 0;
    root.hidden = false;
    render();
    input.focus();
  }
  function close() {
    if (root.hidden) return;
    root.hidden = true;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus?.();
  }

  input.addEventListener('input', () => {
    sel = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') move(1);
    else if (e.key === 'ArrowUp') move(-1);
    else if (e.key === 'Enter') exec(sel);
    else if (e.key === 'Escape') close();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  list.addEventListener('mousemove', (e) => {
    const li = e.target.closest('.cmdk-item');
    if (li && Number(li.dataset.i) !== sel) move(Number(li.dataset.i) - sel);
  });
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.cmdk-item');
    if (li) exec(Number(li.dataset.i));
  });
  root.addEventListener('mousedown', (e) => {
    if (e.target === root) close();
  });
  window.addEventListener(
    'keydown',
    (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopPropagation();
        if (root.hidden) open();
        else close();
      }
    },
    true,
  );
  return { open, close, isOpen: () => !root.hidden };
}
