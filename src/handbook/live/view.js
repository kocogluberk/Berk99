// Canlı şemanın ekranı: şema, multimetre, "Şunları dene" listesi, arıza avı. blocks-extra.js açılınca yükler.
import './live.css';
import { LiveSim, DT } from './engine.js';
import { SCENES, sceneById } from './scenes.js';
import { LIVE } from '../live-list.js';
import { KINDS, sceneSVG, partHTML, wireState, wirePoints, pathOf } from './draw.js';
import { fmt } from './parts.js';
import { ICON } from '../../ui/icons.js';
import { esc, md } from '../../ui/blocks.js';

const KEY = 'devre3b.hb.live';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};
const store = (v) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* depolama yok */
  }
};
const ohm = (r) => (!Number.isFinite(r) ? 'O.L' : r >= 1e6 ? `${fmt(r / 1e6, 2)} MΩ` : r >= 1e3 ? `${fmt(r / 1e3, 2)} kΩ` : `${fmt(r, r < 10 ? 1 : 0)} Ω`);

/** Durağan çizim (PDF ve baskı) */
export function staticHTML(id) {
  const sc = sceneById(id);
  const info = LIVE.find((x) => x.id === id);
  if (!sc || !info) return '';
  return `<div class="hl hl-static"><b class="hl-title">${esc(info.title)}</b><div class="hl-stage">${sceneSVG(new LiveSim(sc), { title: info.title })}</div>${legend(sc)}<p class="hint">${md(info.text)} Uygulamada bu şema canlıdır: anahtarlara basılır, ölçüm yapılır, arıza aranır.</p><ol>${sc.tasks.map((t) => `<li>${md(t.text)}</li>`).join('')}</ol></div>`;
}

const legend = (sc) =>
  `<div class="hl-legend">${[...new Set(sc.wires.map((w) => w.kind))].map((k) => `<span><svg class="hbf" viewBox="0 0 22 6" width="22" height="6" aria-hidden="true">${k === 'PE' ? '<path class="w-PEy" d="M1 3 H21"/>' : ''}<path class="${KINDS[k][0]}" d="M1 3 H21"/></svg>${KINDS[k][1]}</span>`).join('')}</div>`;

/** Yer tutucuyu canlandırır. Dönen değer: { sim, stop } */
export function mountLive(el, id, { t = (s) => s } = {}) {
  const sc = sceneById(id);
  const info = LIVE.find((x) => x.id === id);
  if (!sc) return null;
  const sim = new LiveSim(sc);
  const done = new Set();
  const ui = { hot: true, meter: '', probes: [null, null], next: 0, hunt: null, full: false, readings: null };
  const T = (s) => esc(t(s));

  el.className = 'hl';
  el.innerHTML = `
    <div class="hl-bar"><b class="hl-title">${esc(info.title)}</b><div class="hl-tools">
      <button type="button" class="small ghost" data-c="hot" aria-pressed="true">${ICON.bolt}<span>${T('Gerilimi göster')}</span></button>
      <button type="button" class="small ghost" data-c="meter" aria-pressed="false">${ICON.gauge}<span>${T('Multimetre')}</span></button>
      ${sc.faults ? `<button type="button" class="small ghost" data-c="hunt" aria-pressed="false">${ICON.bug}<span>${T('Arıza avı')}</span></button>` : ''}
      <button type="button" class="small ghost" data-c="reset">${ICON.reset}<span>${T('Sıfırla')}</span></button>
      <button type="button" class="small ghost" data-c="full" aria-pressed="false">${ICON.full}<span>${T('Büyüt')}</span></button>
    </div></div>
    <div class="hl-main">
      <div class="hl-left">
        <div class="hl-stage"></div>
        ${legend(sc)}
        <div class="hl-msg" role="status" aria-live="polite"></div>
      </div>
      <div class="hl-side">
        <div class="hl-meter" hidden></div>
        <div class="hl-hunt" hidden></div>
        ${sc.opts ? `<div class="hl-opts">${sc.opts.map((o) => `<label class="chk"><input type="checkbox" data-o="${o.id}"/> <span>${esc(o.label)}</span></label>`).join('')}</div>` : ''}
        ${sc.readouts ? `<table class="hl-read"><tbody>${sc.readouts.map((r) => `<tr><th scope="row">${esc(r.label)}</th><td></td></tr>`).join('')}</tbody></table>` : ''}
        <div class="hl-tasks"><b>${T('Şunları dene')}</b><ol>${sc.tasks.map((x) => `<li><span class="hl-tick">${ICON.check}</span><span>${md(x.text)}</span></li>`).join('')}</ol></div>
      </div>
    </div>`;
  const $ = (q) => el.querySelector(q);
  const stage = $('.hl-stage');
  const cache = new Map();
  stage.style.setProperty('--hl-w', `${sc.w}px`);
  let svg;

  function draw() {
    stage.innerHTML = sceneSVG(sim, { live: true, title: info.title });
    svg = stage.firstElementChild;
    cache.clear();
    for (const p of sc.parts) cache.set(p.id, partHTML(sim, p));
    marks();
  }

  function marks() {
    // arıza bulununca kopuk/yanlış tel ve parça işaretlenir
    const f = ui.hunt?.solved ? sim.fault : null;
    const g = svg.querySelector('.hl-marks');
    if (!f) return (g.innerHTML = '');
    const wires = [...(f.open || []), ...Object.keys(f.swap || {})];
    const pids = [...Object.keys(f.set || {}), ...sc.parts.filter((p) => f.dev?.[p.dev]).map((p) => p.id), ...(f.short ? [f.short[0].split('.')[0]] : [])];
    g.innerHTML =
      wires.map((id) => `<path class="hl-bad" d="${pathOf(wirePoints(sc, sc.wires.find((w) => w.id === id)))}"/>`).join('') +
      pids
        .map((id) => {
          const b = svg.querySelector(`[data-p="${id}"]`).getBBox();
          const p = sim.byId[id];
          return `<rect class="hl-bad" x="${p.x + b.x - 5}" y="${p.y + b.y - 5}" width="${b.width + 10}" height="${b.height + 10}" rx="8"/>`;
        })
        .join('');
  }

  function probes() {
    const g = svg.querySelector('.hl-probes');
    const at = ui.probes.map((n) => {
      const c = n && svg.querySelector(`[data-t="${n}"] .hl-tdot`);
      return c && [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))];
    });
    const flip = at[0] && at[1] && at[0][0] > at[1][0] ? -1 : 1; // proplar çaprazlanmasın
    g.innerHTML = ui.meter
      ? at
          .map((c, i) => {
            if (!c) return '';
            const [x, y] = c;
            const dx = (i ? 1 : -1) * flip;
            return `<g class="hl-probe ${i ? 'com' : 'red'}"><path d="M${x} ${y} L${x + dx * 13} ${y - 22}"/><path class="h" d="M${x + dx * 13} ${y - 22} L${x + dx * 22} ${y - 38}"/></g>`;
          })
          .join('')
      : '';
    svg.querySelector('.hl-terms').toggleAttribute('hidden', !ui.meter);
    svg.querySelectorAll('.hl-term').forEach((x) => x.setAttribute('tabindex', ui.meter ? '0' : '-1'));
  }

  function meter() {
    const m = $('.hl-meter');
    m.hidden = !ui.meter;
    sim.last = null;
    if (!ui.meter) return;
    const [a, b] = ui.probes;
    let out = '– – –';
    let note = !a ? t('Kırmızı probu koymak için şemada bir uca dokun.') : !b ? t('Siyah probu (COM) koymak için ikinci uca dokun.') : t('Bir uca daha dokunursan probun yeri değişir.');
    if (a && b) {
      const r = sim.measure(a, b, ui.meter);
      sim.last = { a, b, ...r };
      if (r.live) {
        out = '⚡';
        note = t('Uçlarda gerilim var! Ω kademesinde ölçmeden önce enerjiyi kes.');
      } else out = ui.meter === 'V' ? `${fmt(r.value, r.value < 10 ? 1 : 0)} V~` : ohm(r.value);
    }
    if (!m.firstElementChild)
      m.innerHTML = `<div class="hl-mrow"><div class="hl-seg" role="group" aria-label="${T('Kademe')}"><button type="button" data-m="V">V~</button><button type="button" data-m="R">Ω</button></div><output class="hl-lcdn"></output></div>
        <div class="hl-mrow"><button type="button" class="hl-pb red" data-pr="0"></button><button type="button" class="hl-pb com" data-pr="1"></button></div><p class="hint"></p>`;
    m.querySelectorAll('[data-m]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.m === ui.meter)));
    m.querySelectorAll('[data-pr]').forEach((x, i) => {
      x.setAttribute('aria-pressed', String(ui.next === i));
      x.textContent = `${i ? t('Siyah') : t('Kırmızı')}: ${ui.probes[i] ? ui.probes[i].replace('.', ' ') : '—'}`;
    });
    m.querySelector('output').textContent = out;
    m.querySelector('output').classList.toggle('bad', !!sim.last?.live);
    m.querySelector('.hint').textContent = note;
  }

  let logN = -1;
  function refresh() {
    for (const p of sc.parts) {
      const h = partHTML(sim, p);
      if (cache.get(p.id) === h) continue;
      cache.set(p.id, h);
      const g = svg.querySelector(`[data-p="${p.id}"]`);
      const f = g.contains(document.activeElement) ? document.activeElement.dataset.act : null;
      g.innerHTML = h;
      if (f) g.querySelector(`[data-act="${f}"]`)?.focus({ preventScroll: true });
    }
    for (const w of sc.wires) {
      const s = wireState(sim, w);
      svg.querySelector(`[data-g="${w.id}"]`).classList.toggle('on', s.hot);
      svg.querySelector(`[data-f="${w.id}"]`).classList.toggle('on', s.flow);
    }
    sc.readouts?.forEach((r, i) => {
      const c = el.querySelectorAll('.hl-read td')[i];
      const v = r.v(sim, fmt);
      if (c.textContent !== v) c.textContent = v;
    });
    sc.opts?.forEach((o) => ($(`[data-o="${o.id}"]`).checked = !!o.get(sim)));
    meter();
    sc.watch?.(sim);
    if (!sim.fault)
      sc.tasks.forEach((x, i) => {
        if (done.has(i) || !x.ok(sim)) return;
        done.add(i);
        el.querySelectorAll('.hl-tasks li')[i].classList.add('ok');
      });
    if (logN !== sim.events) {
      logN = sim.events;
      const L = sim.log.slice(-2);
      $('.hl-msg').innerHTML = L.length ? L.map((x, i) => `<div class="${x.kind ? `k-${x.kind}` : ''}${i < L.length - 1 ? ' k-old' : ''}">${esc(x.msg)}</div>`).join('') : `<div class="k-old">${md(info.text)}</div>`;
    }
  }

  // ---- zaman döngüsü: yalnız bir şey değişirken çalışır
  let raf = 0;
  let last = 0;
  function tick(now) {
    raf = 0;
    if (!el.isConnected) return;
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (; dt > 0; dt -= DT) sim.step(DT);
    refresh();
    if (sim.busy()) raf = requestAnimationFrame(tick);
    else {
      sim.settle();
      refresh();
    }
  }
  function kick() {
    refresh();
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }

  // ---- fare, dokunma, klavye
  let hold = null;
  let down = null;
  const release = () => {
    if (!hold) return;
    sim.act(hold, 'up');
    hold = null;
    kick();
  };
  const actOf = (n) => {
    const h = n.closest?.('[data-act]');
    return h && { pid: h.closest('[data-p]').dataset.p, act: h.dataset.act, v: h.dataset.v, hold: !!h.dataset.hold };
  };
  const doAct = (a) => {
    sim.act(a.pid, a.act, a.v);
    kick();
  };
  const putProbe = (n) => {
    ui.probes[ui.next] = n;
    ui.next = ui.next ? 0 : 1;
    probes();
    refresh();
  };
  stage.addEventListener('pointerdown', (e) => {
    const tm = ui.meter && e.target.closest('.hl-term');
    if (tm) {
      down = { term: tm.dataset.t, x: e.clientX, y: e.clientY };
      return;
    }
    const a = actOf(e.target);
    down = a && { ...a, x: e.clientX, y: e.clientY };
    if (a?.hold) {
      hold = a.pid;
      sim.act(a.pid, 'down');
      kick();
    }
  });
  const up = (e) => {
    release();
    const d = down;
    down = null;
    if (!d || d.hold || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    if (d.term) putProbe(d.term);
    else doAct(d);
  };
  stage.addEventListener('pointerup', up);
  const winUp = () => {
    release();
    down = null;
  };
  window.addEventListener('pointerup', winUp);
  window.addEventListener('pointercancel', winUp);
  window.addEventListener('blur', winUp);
  stage.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const tm = e.target.closest('.hl-term');
    const a = !tm && actOf(e.target);
    if (!tm && !a) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (tm) return putProbe(tm.dataset.t);
    if (a.hold) {
      hold = a.pid;
      sim.act(a.pid, 'down');
      kick();
    } else doAct(a);
  });
  stage.addEventListener('keyup', (e) => (e.key === 'Enter' || e.key === ' ') && release());
  // ekran okuyucu / program tıklaması (işaretçi olayı olmadan)
  stage.addEventListener('click', (e) => {
    if (e.detail !== 0) return;
    const a = actOf(e.target);
    if (!a) return;
    if (a.hold) {
      sim.act(a.pid, 'down');
      sim.run(0.2);
      sim.act(a.pid, 'up');
      kick();
    } else doAct(a);
  });
  stage.addEventListener('pointerover', (e) => {
    const id = e.target.dataset?.w;
    if (!id) return;
    const w = sc.wires.find((x) => x.id === id);
    const s = wireState(sim, w);
    e.target.innerHTML = `<title>${KINDS[w.kind][1]} · ${ui.hunt ? '' : `${fmt(s.V, 0)} V · ${fmt(s.I, 2)} A`}</title>`;
  });

  // ---- arıza avı
  function hunt() {
    const h = $('.hl-hunt');
    const H = ui.hunt;
    h.hidden = !H;
    $('.hl-tasks').hidden = !!H;
    if ($('.hl-opts')) $('.hl-opts').hidden = !!H;
    if (!H) return;
    const f = sim.fault;
    const all = load();
    const n = all[id]?.found?.length || 0;
    h.innerHTML = `<b>${ICON.bug} ${T('Arıza avı')}</b> <span class="hint">${n}/${sc.faults.length} ${T('arıza bulundu')}</span>
      <p>${H.solved ? md(`**${f.name}.** ${f.fix}`) : `<b>${T('Müşteri diyor ki')}:</b> ${md(f.sym)}`}</p>
      ${H.solved ? '' : `<p class="hint">${T('Anahtarları dene, multimetreyle ölç, sonra nedeni seç.')}</p><div class="hl-ans">${H.list.map((x) => `<button type="button" data-a="${x.id}"${H.wrong.has(x.id) ? ' disabled class="no"' : ''}>${esc(x.name)}</button>`).join('')}</div>`}
      <div class="hl-mrow">${H.solved ? `<button type="button" class="small primary" data-h="new">${T('Yeni arıza')}</button>` : `<button type="button" class="small ghost" data-h="show">${T('Cevabı göster')}</button>`}<button type="button" class="small ghost" data-h="end">${T('Avı bitir')}</button></div>`;
  }
  function newHunt() {
    const all = load();
    const found = new Set(all[id]?.found || []);
    const pool = sc.faults.filter((f) => f.id !== ui.hunt?.id && !found.has(f.id));
    const src = pool.length ? pool : sc.faults.filter((f) => f.id !== ui.hunt?.id);
    const f = src[Math.floor(Math.random() * src.length)] || sc.faults[0];
    const list = [...sc.faults].sort(() => Math.random() - 0.5);
    ui.hunt = { id: f.id, list, wrong: new Set(), solved: false };
    sim.quiet = true;
    sim.reset();
    sim.setFault(f.id);
    sim.solve();
    sim.say(t('Devreye gizli bir arıza kondu.'));
    draw();
    probes();
    hunt();
    kick();
  }
  function endHunt() {
    ui.hunt = null;
    sim.quiet = false;
    press('hunt', false);
    sim.reset();
    draw();
    probes();
    hunt();
    logN = -1;
    kick();
  }
  $('.hl-hunt').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.h === 'new') return newHunt();
    if (b.dataset.h === 'end') return endHunt();
    const H = ui.hunt;
    if (b.dataset.h === 'show') H.solved = true;
    else if (b.dataset.a === H.id) {
      H.solved = true;
      const all = load();
      const s = (all[id] ??= { found: [] });
      if (!s.found.includes(H.id)) s.found.push(H.id);
      store(all);
      sim.say(t('Doğru! Arızayı buldun.'), 'good');
    } else {
      H.wrong.add(b.dataset.a);
      sim.say(t('Bu değil. Ölçtüğün gerilimin nerede kaybolduğuna yeniden bak.'), 'warn');
    }
    sim.quiet = !H.solved;
    hunt();
    refresh();
    marks();
  });

  // ---- araç çubuğu
  const press = (c, v) => $(`[data-c="${c}"]`)?.setAttribute('aria-pressed', String(!!v));
  const full = (v) => {
    ui.full = v;
    el.classList.toggle('hl-full', v);
    document.documentElement.classList.toggle('hl-lock', v);
    press('full', v);
  };
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && ui.full) {
      e.stopPropagation();
      full(false);
      $('[data-c="full"]').focus();
    }
  });
  $('.hl-tools').addEventListener('click', (e) => {
    const c = e.target.closest('button')?.dataset.c;
    if (c === 'hot') {
      ui.hot = !ui.hot;
      el.classList.toggle('nohot', !ui.hot);
      press('hot', ui.hot);
    }
    if (c === 'meter') {
      ui.meter = ui.meter ? '' : 'V';
      press('meter', ui.meter);
      probes();
      refresh();
    }
    if (c === 'hunt') {
      if (ui.hunt) return endHunt();
      press('hunt', true);
      if (ui.hot) $('[data-c="hot"]').click(); // gizli arızayı renkler ele vermesin
      newHunt();
    }
    if (c === 'reset') {
      sim.reset(!!ui.hunt);
      ui.probes = [null, null];
      ui.next = 0;
      if (!ui.hunt) {
        done.clear();
        el.querySelectorAll('.hl-tasks li').forEach((x) => x.classList.remove('ok'));
      }
      draw();
      probes();
      logN = -1;
      kick();
    }
    if (c === 'full') full(!ui.full);
  });
  $('.hl-meter').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.m) ui.meter = b.dataset.m;
    if (b?.dataset.pr) ui.next = Number(b.dataset.pr);
    probes();
    refresh();
  });
  $('.hl-opts')?.addEventListener('change', (e) => {
    const o = sc.opts.find((x) => x.id === e.target.dataset.o);
    o.set(sim, e.target.checked);
    sim.solve();
    kick();
  });

  draw();
  probes();
  refresh();
  return {
    sim,
    stop() {
      if (raf) cancelAnimationFrame(raf);
      if (ui.full) full(false);
      window.removeEventListener('pointerup', winUp);
      window.removeEventListener('pointercancel', winUp);
      window.removeEventListener('blur', winUp);
    },
  };
}
export { SCENES };
