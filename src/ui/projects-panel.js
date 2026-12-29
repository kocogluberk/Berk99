// Projeler paneli: arama, zorluk/kart filtreleri, favoriler, son açılanlar, kendi projelerin,
// küçük resimli proje kartları ve açılır ayrıntılar (açıklama, öğrenecekler, malzeme listesi, ilgili ders).
import { projectInfo, filterProjects, LEVEL_NAMES } from '../projects.js';
import { LESSONS } from '../lessons/index.js';
import { whenVisible } from './part-thumbs.js';
import { projectMediaSlot, fillProjectMedia } from '../content/ui.js';
import { loadProjectLab } from '../labs/index.js';
import { steps } from '../labs/num.js';
import { ICON } from './icons.js';
import { t as tr, lang } from '../i18n.js';

const FAV_KEY = 'devre3b.favProjects';
const RECENT_KEY = 'devre3b.recentProjects';
const MINE_KEY = 'devre3b.myProjects';
const OPEN_KEY = 'devre3b.projectGroupsOpen';
const MINE_MAX = 30;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const read = (k, d) => {
  try {
    const v = JSON.parse(localStorage.getItem(k) || 'null');
    return v ?? d;
  } catch {
    return d;
  }
};
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

/** Son açılanlar listesi (en yeni başta, tekrarsız) */
export function pushRecentProject(list, name, max = 6) {
  return [name, ...list.filter((n) => n !== name)].slice(0, max);
}

/** Kendi projelerim listesine ekle / güncelle (aynı ad varsa üstüne yazar) */
export function upsertMine(list, entry, max = MINE_MAX) {
  return [entry, ...list.filter((e) => e.name !== entry.name)].slice(0, max);
}

/** Laboratuvar föyü (proje ve ders): amaç, kuram, tasarım hesabı, adımlar, beklenen sonuçlar, hatalar, rapor soruları */
export function reportHTML(r) {
  const ul = (h, xs) => (xs?.length ? `<h5>${h}</h5><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  const tbl = (rows) =>
    rows?.length > 1
      ? `<div class="pj-rtbl"><table><thead><tr>${rows[0].map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows
          .slice(1)
          .map((row) => `<tr>${row.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
      : '';
  const ol = (xs) => (xs?.length ? `<ol>${steps(xs).map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : '');
  return `<details class="pj-report" open><summary>${ICON.flask} Laboratuvar föyü</summary>
    ${r.aim ? `<h5>Amaç</h5><p>${esc(r.aim)}</p>` : ''}
    ${ul('Güvenlik', r.safety)}
    ${r.theory?.length ? `<h5>Kuram</h5><ul>${r.theory.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${r.design?.length ? `<h5>Tasarım hesabı</h5>${tbl(r.design)}` : ''}
    ${r.procedure?.length ? `<h5>Deneyin yapılışı</h5>${ol(r.procedure)}` : ''}
    ${r.expected?.length ? `<h5>Beklenen sonuçlar</h5>${tbl(r.expected)}` : ''}
    ${ul('Sık yapılan hatalar', r.errors)}
    ${r.questions?.length ? `<h5>Rapor soruları</h5>${ol(r.questions)}` : ''}
    ${r.answers?.length ? `<details class="pj-ans"><summary>Örnek cevaplar</summary>${ol(r.answers)}</details>` : ''}
    ${ul('Projeyi geliştir', r.extend)}
  </details>`;
}

const GUIDED = new Set(['Robotlar', 'Drone']); // kod rehberi olan gruplar (src/guides)

/** Grup başındaki kısa yol şeridi: okul ve atölye pencereleri. */
const SCHOOLS = {
  Robotlar: { text: 'Robotikte yeniysen önce Robot okulu: sıfırdan, adım adım ve ekranda denetlenen dersler.', go: [['robot', 'Robot okulunu aç']] },
  Drone: { text: 'Bu projeler masa üstü devreleridir. Uçmayı ve otonom görev yazmayı Drone atölyesinde öğrenirsin.', go: [['drone', 'Uçuş okulunu aç'], ['mission', 'Uçuş görevleri']] },
};
const schoolBar = (g) => (SCHOOLS[g] ? `<div class="pj-school"><p>${SCHOOLS[g].text}</p><div>${SCHOOLS[g].go.map(([k, n]) => `<button type="button" class="small" data-school="${k}">${n}</button>`).join('')}</div></div>` : '');

/** Kod rehberini ilk açılışta doldur. */
async function fillGuide(el, p) {
  const [{ loadGuide }, { renderGuide }] = await Promise.all([import('../guides/index.js'), import('./guide-view.js'), import('./school.css')]);
  const g = await loadGuide(p.name);
  if (!g) return void (el.closest('.pj-gd').hidden = true);
  const code = p.build().components.find((c) => c.props.code)?.props.code || '';
  renderGuide(el, g, { code, kind: p.group === 'Drone' ? 'bench' : 'robot' });
}

/**
 * @param root #preset-list
 * @param o { projects, onOpen(p), onGuide(p), onLesson(id), onReport(name), onQuestions(lessonId), thumb(type), snapshot() → {name, json}, loadJSON(json, name), toast(msg) }
 */
export function initProjectsPanel(root, o) {
  const byName = new Map(o.projects.map((p) => [p.name, p]));
  const groups = [...new Set(o.projects.map((p) => p.group))];
  const st = { q: '', lvl: 0, board: 'all', fav: false };
  const arr = (v) => (Array.isArray(v) ? v : []);
  let favs = new Set(arr(read(FAV_KEY, [])).filter((n) => typeof n === 'string'));
  let recent = arr(read(RECENT_KEY, [])).filter((n) => byName.has(n));
  let mine = arr(read(MINE_KEY, [])).filter((e) => e && typeof e.name === 'string' && e.json && typeof e.json === 'object');
  let openGroups = read(OPEN_KEY, null);
  if (!Array.isArray(openGroups)) openGroups = groups.slice(0, 2);
  const expanded = new Set();

  root.innerHTML = `
    <div class="pj-hero">
      <div class="pj-title"><h2>Projeler</h2><span class="pj-count"></span></div>
      <label class="pj-search"><span aria-hidden="true">${ICON.search}</span><input type="search" id="pj-q" placeholder="Proje ara… (ör. servo, sensör, motor)" autocomplete="off" /></label>
      <div class="pj-filters">
        <div class="pj-seg" role="group" aria-label="Zorluk">${[0, 1, 2, 3, 4].map((l) => `<button type="button" data-lvl="${l}" class="${l === 0 ? 'on' : ''}">${l ? LEVEL_NAMES[l] : 'Tümü'}</button>`).join('')}</div>
        <select id="pj-board" aria-label="Kart"><option value="all">Tüm kartlar</option><option value="none">Kartsız</option><option value="Arduino">Arduino</option><option value="Raspberry Pi">Raspberry Pi</option><option value="Pico">Pico</option></select>
        <button type="button" id="pj-fav" class="pj-favbtn" aria-pressed="false" title="Yalnızca favoriler">${ICON.star} Favoriler</button>
      </div>
    </div>
    <div class="pj-recent"></div>
    <section class="pj-mine"></section>
    <div class="pj-groups"></div>`;
  const $ = (s) => root.querySelector(s);

  const card = (p) => {
    const info = projectInfo(p);
    const m = info.meta;
    const fav = favs.has(p.name);
    const open = expanded.has(p.name);
    const lesson = m.lesson && LESSONS.find((l) => l.id === m.lesson);
    return `<article class="pj-card ${open ? 'open' : ''}" data-name="${esc(p.name)}">
      <div class="pj-main">
        <span class="pj-thumb" data-hero="${info.hero}"><img alt="" /></span>
        <div class="pj-body">
          <b class="pj-name">${esc(p.name)}</b>
          <span class="pj-desc">${esc(m.desc)}</span>
          <span class="pj-tags"><em class="pj-lvl l${m.lvl}">${LEVEL_NAMES[m.lvl]}</em>${info.board ? `<em class="pj-board">${esc(info.board)}</em>` : ''}<em>${info.total} parça</em>${info.code ? '<em>kodlu</em>' : ''}</span>
        </div>
      </div>
      <div class="pj-actions">
        <button type="button" class="primary small pj-open">Aç</button>
        ${p.build ? '<button type="button" class="small pj-guide" title="Adım adım kendin kur (rehberli)">' + ICON.compass + ' Rehberli</button>' : ''}
        <button type="button" class="small ib pj-star ${fav ? 'on' : ''}" title="${fav ? 'Favorilerden çıkar' : 'Favorilere ekle'}" aria-pressed="${fav}">${fav ? ICON.starfill : ICON.star}</button>
        <button type="button" class="small ib pj-more" title="Ayrıntılar" aria-expanded="${open}">${ICON.info}</button>
      </div>
      ${
        open
          ? `<div class="pj-detail">
        ${projectMediaSlot(p.name)}
        ${lesson?.goals?.length ? `<h4>Bu projede öğrenirsin</h4><ul>${lesson.goals.map((g) => `<li>${esc(g.replace(/\*\*|`/g, ''))}</li>`).join('')}</ul>` : ''}
        <button type="button" class="small primary pj-rep">${ICON.flask} Laboratuvar raporu yaz</button>
        <div class="pj-lab" data-lab="${esc(p.name)}"><p class="hint">Föy yükleniyor…</p></div>
        ${GUIDED.has(p.group) ? `<details class="pj-report pj-gd" data-gd="${esc(p.name)}"><summary>${ICON.code} Kod rehberi: nasıl çalışır, akış, değiştir ve ölç</summary><div class="pj-gdb"><p class="hint">Yükleniyor…</p></div></details>` : ''}
        <h4>Malzeme listesi</h4>
        <div class="pj-parts">${info.parts.map((x) => `<span><b>${x.n}×</b> ${esc(x.name)}</span>`).join('')}</div>
        ${lesson ? `<button type="button" class="small pj-lesson" data-lesson="${lesson.id}">${ICON.lessons} İlgili ders: ${esc(lesson.title)}</button><button type="button" class="small pj-qs" data-lesson="${lesson.id}">${ICON.exam} Bu konunun soruları</button>` : ''}
      </div>`
          : ''
      }
    </article>`;
  };

  const loadThumbs = () => {
    for (const s of root.querySelectorAll('.pj-thumb:not(.has-img)')) {
      const img = s.querySelector('img');
      if (img.dataset.req) continue;
      img.dataset.req = '1';
      whenVisible(s, () =>
        o.thumb?.(s.dataset.hero)?.then((url) => {
          if (url) {
            img.src = url;
            s.classList.add('has-img');
          }
        }),
      );
    }
  };

  const fillLabs = () => {
    for (const el of root.querySelectorAll('.pj-lab'))
      loadProjectLab(el.dataset.lab).then(
        (r) => {
          if (r) el.innerHTML = reportHTML(r);
          else el.remove();
        },
        () => (el.innerHTML = '<p class="hint">Föy yüklenemedi.</p>'),
      );
  };

  function renderRecent() {
    const el = $('.pj-recent');
    el.innerHTML = recent.length ? `<span class="pj-label">Son açılanlar</span>${recent.map((n) => `<button type="button" class="chip pj-rchip" data-name="${esc(n)}">${esc(n)}</button>`).join('')}` : '';
  }

  function renderMine() {
    const el = $('.pj-mine');
    el.innerHTML = `<div class="pj-mine-head"><h3>Projelerim</h3><button type="button" class="small primary" id="pj-save">Bu devreyi kaydet</button></div>
      ${
        mine.length
          ? `<div class="pj-mine-list">${mine
              .map(
                (e, i) => `<div class="pj-mrow"><button type="button" class="pj-mopen" data-i="${i}"><b>${esc(e.name)}</b><small>${new Date(e.date).toLocaleDateString('tr-TR')} · ${e.parts ?? '?'} parça</small></button><button type="button" class="small ib pj-mdel" data-i="${i}" title="Sil">${ICON.trash}</button></div>`,
              )
              .join('')}</div>`
          : '<p class="hint">Kurduğun devreleri buraya kaydet; tek tıkla geri aç. (Bu cihazda saklanır.)</p>'
      }`;
  }

  function renderGroups() {
    const list = filterProjects(o.projects, { q: st.q, lvl: st.lvl, board: st.board, favs: st.fav ? favs : null, tr: lang() === 'en' ? tr : null });
    $('.pj-count').textContent = `${list.length} / ${o.projects.length} proje`;
    const filtering = !!(st.q || st.lvl || st.board !== 'all' || st.fav);
    const html = groups
      .map((g) => {
        const items = list.filter((p) => p.group === g);
        if (!items.length) return '';
        const isOpen = filtering || openGroups.includes(g);
        return `<details class="pj-group" data-group="${esc(g)}" ${isOpen ? 'open' : ''}><summary><b>${esc(g)}</b><span class="pj-gcount">${items.length}</span><span class="ls-chev" aria-hidden="true">›</span></summary>${filtering ? '' : schoolBar(g)}<div class="pj-cards">${items.map(card).join('')}</div></details>`;
      })
      .join('');
    $('.pj-groups').innerHTML = html || '<p class="hint pj-empty">Bu filtreyle proje bulunamadı.</p>';
    loadThumbs();
    fillProjectMedia(root);
    fillLabs();
  }

  const render = () => {
    renderRecent();
    renderMine();
    renderGroups();
  };

  const open = (p) => {
    recent = pushRecentProject(recent, p.name);
    write(RECENT_KEY, recent);
    o.onOpen(p);
    renderRecent();
  };

  // ---------------------------------------------------------------- olaylar
  $('#pj-q').addEventListener('input', (e) => {
    st.q = e.target.value;
    renderGroups();
  });
  root.querySelectorAll('[data-lvl]').forEach((b) =>
    b.addEventListener('click', () => {
      st.lvl = Number(b.dataset.lvl);
      root.querySelectorAll('[data-lvl]').forEach((x) => x.classList.toggle('on', x === b));
      renderGroups();
    }),
  );
  $('#pj-board').addEventListener('change', (e) => {
    st.board = e.target.value;
    renderGroups();
  });
  $('#pj-fav').addEventListener('click', (e) => {
    st.fav = !st.fav;
    e.currentTarget.classList.toggle('on', st.fav);
    e.currentTarget.setAttribute('aria-pressed', String(st.fav));
    e.currentTarget.innerHTML = `${st.fav ? ICON.starfill : ICON.star} Favoriler`;
    renderGroups();
  });
  root.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d.matches?.('details.pj-gd[open]:not([data-ok])')) {
      d.dataset.ok = '1';
      fillGuide(d.querySelector('.pj-gdb'), byName.get(d.dataset.gd)).catch(() => (d.querySelector('.pj-gdb').innerHTML = '<p class="hint">Rehber yüklenemedi.</p>'));
      return;
    }
    if (!d.matches?.('details.pj-group') || st.q || st.lvl || st.board !== 'all' || st.fav) return;
    openGroups = [...root.querySelectorAll('details.pj-group[open]')].map((x) => x.dataset.group);
    write(OPEN_KEY, openGroups);
  }, true);
  root.addEventListener('click', (e) => {
    const t = e.target;
    const cardEl = t.closest('.pj-card');
    const p = cardEl && byName.get(cardEl.dataset.name);
    const sc = t.closest('[data-school]');
    if (sc) return o.onSchool?.(sc.dataset.school);
    if (t.closest('.pj-open') && p) return open(p);
    if (t.closest('.pj-guide') && p) {
      recent = pushRecentProject(recent, p.name);
      write(RECENT_KEY, recent);
      renderRecent();
      return o.onGuide(p);
    }
    if (t.closest('.pj-star') && p) {
      favs.has(p.name) ? favs.delete(p.name) : favs.add(p.name);
      write(FAV_KEY, [...favs]);
      return renderGroups();
    }
    if (t.closest('.pj-more') && p) {
      expanded.has(p.name) ? expanded.delete(p.name) : expanded.add(p.name);
      return renderGroups();
    }
    if (t.closest('.pj-rep') && p) return o.onReport(p.name);
    const qs = t.closest('.pj-qs');
    if (qs) return o.onQuestions(qs.dataset.lesson);
    const les = t.closest('.pj-lesson');
    if (les) return o.onLesson(les.dataset.lesson);
    const rc = t.closest('.pj-rchip');
    if (rc && byName.get(rc.dataset.name)) return open(byName.get(rc.dataset.name));
    if (t.closest('#pj-save')) {
      const snap = o.snapshot();
      if (!snap) return;
      let name = prompt('Projenin adı', snap.name || 'Projem');
      if (name == null) return;
      name = name.trim().slice(0, 60) || 'Projem';
      if (mine.some((m) => m.name === name) && !confirm(`“${name}” zaten var. Üzerine yazılsın mı?`)) return;
      mine = upsertMine(mine, { name, json: snap.json, date: Date.now(), parts: snap.parts });
      if (!write(MINE_KEY, mine)) {
        mine = arr(read(MINE_KEY, []));
        o.toast?.('Kaydedilemedi: depolama alanı dolu.', 'bad');
      } else o.toast?.(`“${name}” projelerine kaydedildi.`, 'ok');
      return renderMine();
    }
    const mo = t.closest('.pj-mopen');
    if (mo) {
      const e2 = mine[Number(mo.dataset.i)];
      if (e2) {
        try {
          o.loadJSON(e2.json, e2.name);
        } catch (err) {
          o.toast?.(`“${e2.name}” açılamadı: kayıt bozuk (${err.message}).`, 'bad');
        }
      }
      return;
    }
    const md = t.closest('.pj-mdel');
    if (md) {
      const e2 = mine[Number(md.dataset.i)];
      if (e2 && confirm(`“${e2.name}” silinsin mi?`)) {
        mine = mine.filter((x) => x !== e2);
        write(MINE_KEY, mine);
        renderMine();
      }
    }
  });

  render();
  return { render };
}
