// Alt "Parça ekle" şeridi: arama + gerçek 3B modelden çizilmiş küçük resimli parça kartları.
import { fuzzyScore } from './palette.js';

/** Şeritte varsayılan sıra (en sık kullanılanlar) */
export const STRIP_DEFAULTS = ['resistor', 'led', 'capacitor', 'electrolytic', 'button', 'switch', 'uno', 'nano', 'breadboard', 'potentiometer', 'buzzer', 'ldr', 'npn', 'battery', 'servo', 'lcd', 'hcsr04', 'dht11', 'relaymod', 'motor', 'rgbled', 'ne555', 'esp32', 'pico'];
const RECENT_KEY = 'devre3b.recentParts';

/** Son kullanılanlar başta, sonra varsayılanlar (tekrarsız, var olan türler) */
export function stripOrder(recents, defaults, types) {
  const ok = new Set(types);
  const out = [];
  for (const t of [...recents, ...defaults]) if (ok.has(t) && !out.includes(t)) out.push(t);
  return out;
}

/** Ada, türe ve kategoriye göre Türkçe duyarsız arama (en iyi eşleşme başta) */
export function searchParts(q, parts, nameOf = (p) => p.name) {
  if (!q.trim()) return [];
  return parts
    .map((p) => {
      const m = fuzzyScore(q, nameOf(p));
      const k = fuzzyScore(q, `${p.type} ${p.category || ''} ${p.name}`);
      const score = Math.max(m?.score ?? -Infinity, (k?.score ?? -Infinity) - 40);
      return { p, score };
    })
    .filter((x) => x.score > -Infinity)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
}

export function loadRecents(env = globalThis) {
  try {
    const v = JSON.parse(env.localStorage?.getItem(RECENT_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function pushRecent(type, env = globalThis) {
  const list = [type, ...loadRecents(env).filter((t) => t !== type)].slice(0, 8);
  try {
    env.localStorage?.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    /* depolama yok */
  }
  return list;
}

/**
 * @param root #strip bölümü
 * @param opts { parts, nameOf(def), onAdd(type), thumb(type) → Promise<dataURL> }
 */
export function initPartsStrip(root, { parts, nameOf, onAdd, thumb }) {
  const list = root.querySelector('#strip-list');
  const q = root.querySelector('#strip-q');
  const byType = new Map(parts.map((p) => [p.type, p]));
  const io =
    typeof IntersectionObserver === 'function'
      ? new IntersectionObserver((ents) => {
          for (const e of ents) {
            if (!e.isIntersecting) continue;
            io.unobserve(e.target);
            load(e.target);
          }
        }, { root: list, rootMargin: '0px 200px' })
      : null;
  const load = (card) => {
    const img = card.querySelector('img');
    if (img.dataset.loaded) return;
    img.dataset.loaded = '1';
    thumb(card.dataset.type).then((url) => {
      if (url) {
        img.src = url;
        card.classList.add('has-img');
      }
    });
  };
  const render = () => {
    const query = q.value;
    const shown = query.trim() ? searchParts(query, parts, nameOf).slice(0, 40) : stripOrder(loadRecents(), STRIP_DEFAULTS, parts.map((p) => p.type)).map((t) => byType.get(t));
    list.innerHTML = shown.length
      ? shown.map((p) => `<button type="button" class="strip-card" role="listitem" draggable="true" data-type="${p.type}" title="${nameOf(p)} — tıkla: ekle, sürükle: sahnede yerine bırak"><span class="sc-img"><img alt="" /></span><span class="sc-name">${nameOf(p)}</span></button>`).join('')
      : `<p class="strip-empty">Sonuç yok</p>`;
    list.scrollLeft = 0;
    for (const card of list.querySelectorAll('.strip-card')) {
      if (io) io.observe(card);
      else load(card);
    }
  };
  list.addEventListener('click', (e) => {
    const c = e.target.closest('.strip-card');
    if (c) onAdd(c.dataset.type);
  });
  list.addEventListener('dragstart', (e) => {
    const c = e.target.closest('.strip-card');
    if (!c) return;
    e.dataTransfer.setData('text/x-part', c.dataset.type);
    e.dataTransfer.effectAllowed = 'copy';
  });
  q.addEventListener('input', render);
  const scroll = (d) => list.scrollBy({ left: d * list.clientWidth * 0.8, behavior: 'smooth' });
  root.querySelector('#strip-prev').addEventListener('click', () => scroll(-1));
  root.querySelector('#strip-next').addEventListener('click', () => scroll(1));
  render();
  return { render };
}
