// Drone atölyesinin Öğren (uçuş okulu) ve Görev (blok/C kod) sekmeleri.
// Geniş ekranda: solda 3B görüntü ve altında anlatım, sağda kod. Dar ekranda anlatım ve kod aynı bölmede değişir.
import { CodePane } from './code-pane.js';
import { renderSchool, renderStep } from './school-view.js';
import { renderGuide } from './guide-view.js';
import { DRONE_SCHOOL, droneContext } from '../school/drone.js';
import { StepRun, loadProgress, saveProgress, stepsOf, usesIn } from '../school/engine.js';
import { emptyProgram } from '../blockcode/blocks.js';
import { starterDrone } from '../blockcode/starters.js';
import { MISSIONS, MISSION_API } from '../drone/mission.js';
import { MODES } from '../drone/fc.js';
import { PRESETS } from '../drone/catalog.js';
import { loadGuide } from '../guides/index.js';
import { ICON } from './icons.js';
import { esc } from './blocks.js';
import { t, lang } from '../i18n.js';
import './robot-window.css';
import './drone-studio.css';

const STEPS = stepsOf(DRONE_SCHOOL);
const WIDE = '(min-width: 1000px) and (min-height: 600px)';
const nf = (v, d = 1) => v.toFixed(d).replace('.', ',');

/** Kod bölmesinin donanım profili: tasarımda olmayan sensörün bloğu soluk görünür. */
const id = (M) => Object.keys(MISSIONS).find((k) => MISSIONS[k] === M);
export function droneProfile(sel, M) {
  const has = (k) => (sel.extras || []).includes(k) || (M.needs || []).includes(k);
  return { ok: true, tof: has('tof'), lidar: has('lidar'), search: !!M.search, deck: !!M.deck, stops: !!M.stops, turbine: !!M.turbine, spray: id(M) === 'ilac', led: !!M.night };
}

// ------------------------------------------------------------------ ortak yerleşim

/**
 * Kodlu sekme yerleşimi. brief(host) anlatımı çizer; pane CodePane seçenekleridir (yoksa yalnız anlatım).
 * Dönüş: { split, show(id) }
 */
function layout(shop, { brief, pane, first = 'anlat' }) {
  const card = shop.$('.dw-card');
  const side = shop.$('.dw-side');
  const under = shop.$('.dw-charts');
  shop.pane?.destroy();
  shop.pane = null;
  under.innerHTML = '';
  const split = !!pane && matchMedia(WIDE).matches;
  card.classList.add('coding');
  card.classList.toggle('split', split);
  side.innerHTML = `${pane && !split ? `<div class="rw-tabs dw-sub" role="tablist"><button type="button" role="tab" data-p="anlat">${ICON.lessons} ${t('Anlatım')}</button><button type="button" role="tab" data-p="kod">${ICON.code} ${t('Kodla')}</button></div>` : ''}
    ${split ? '' : '<div class="rw-pane dw-learn"></div>'}${pane ? '<div class="rw-pane rw-code dw-codepane"></div>' : ''}`;
  const L = {
    split,
    host: split ? under : side.querySelector('.dw-learn'),
    show(id) {
      if (split || !pane) return;
      side.querySelectorAll('.dw-sub button').forEach((b) => {
        b.classList.toggle('on', b.dataset.p === id);
        b.setAttribute('aria-selected', b.dataset.p === id);
      });
      side.querySelector('.dw-learn').hidden = id !== 'anlat';
      side.querySelector('.dw-codepane').hidden = id !== 'kod';
      card.classList.toggle('typing', id === 'kod');
    },
  };
  side.querySelectorAll('.dw-sub button').forEach((b) => (b.onclick = () => L.show(b.dataset.p)));
  if (pane) shop.pane = new CodePane(side.querySelector('.dw-codepane'), { target: 'drone', highlight: shop.hlMission, completions: shop.completions, runLabel: t('Çalıştır'), ...pane });
  L.host.scrollTop = 0;
  brief(L.host, L);
  L.show(first);
  return L;
}

/** Sekme değişince kod yerleşimini bırak. */
export function clearLayout(shop) {
  shop.pane?.destroy();
  shop.pane = null;
  shop.$('.dw-card').classList.remove('coding', 'split', 'typing');
  shop.$('.dw-bar').hidden = true;
  shop.$('.dw-chip').hidden = true;
  shop.$('.dw-side').innerHTML = '';
  shop.$('.dw-charts').innerHTML = '';
}

const CAMS = [['follow', 'Takip'], ['site', 'Saha'], ['top', 'Üstten'], ['free', 'Serbest']];

/** 3B görüntünün altındaki denetimler: kod koşusunda durdur + hız, elle uçuşta uçuş düğmeleri. */
function bar(shop, manual) {
  const el = shop.$('.dw-bar');
  el.hidden = false;
  const cams = `<div class="rw-seg dw-cams">${CAMS.map(([k, n]) => `<button type="button" data-cam="${k}" class="${k === shop.cam ? 'on' : ''}">${t(n)}</button>`).join('')}</div>`;
  if (manual) el.innerHTML = cams;
  else {
    el.innerHTML = `<button type="button" class="rw-reset dw-stop" disabled title="${t('Uçuşu durdur')}">${ICON.stop || ICON.close} ${t('Durdur')}</button>
      <div class="rw-seg dw-speeds" role="group" aria-label="${t('Oynatma hızı')}">${[1, 2, 4, 8].map((s) => `<button type="button" data-sp="${s}" class="${s === shop.misSpeed ? 'on' : ''}">${s}×</button>`).join('')}</div>${cams}`;
    el.querySelector('.dw-stop').onclick = () => shop._stopMission();
    el.querySelectorAll('[data-sp]').forEach((b) => (b.onclick = () => {
      shop.misSpeed = +b.dataset.sp;
      el.querySelectorAll('[data-sp]').forEach((x) => x.classList.toggle('on', x === b));
    }));
  }
  el.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => shop.setCam(b.dataset.cam)));
}

/** Pencere boyutu değişince yerleşimi yeniden kur. */
function onResize(shop, redo) {
  shop._mq?.off();
  const mq = matchMedia(WIDE);
  const f = () => redo();
  mq.addEventListener('change', f);
  shop._mq = { off: () => (mq.removeEventListener('change', f), (shop._mq = null)) };
}

// ------------------------------------------------------------------ Görev

export function showMission(shop) {
  const id = shop.misId;
  const M = MISSIONS[id];
  shop.misRun = null;
  onResize(shop, () => shop.tab === 'mission' && showMission(shop));
  const profile = droneProfile(shop.sel, M);
  const pane = {
    profile,
    state: shop.missionState(id),
    original: M.code,
    starter: starterDrone,
    onChange: (s, code) => shop.saveMissionState(id, s, code),
    onRun: (code) => shop._startMission(code),
  };
  const L = layout(shop, {
    pane,
    brief: (host, lay) => {
      const best = shop.best(id);
      host.innerHTML = `<div class="dw-mb"><div class="dw-mb-main">
          <label class="rw-field"><span class="no-i18n">${lang() === 'en' ? 'Mission' : 'Görev'}</span> <select class="dw-mis">${Object.entries(MISSIONS).map(([k, m]) => `<option value="${k}" ${k === id ? 'selected' : ''}>${esc(t(m.name))}</option>`).join('')}</select></label>
          <p class="dw-goal">${esc(t(M.desc))}</p>
          ${lay.split ? '' : `<button type="button" class="primary dw-tocode">${ICON.code} ${t('Kodlamaya geç')}</button>`}
          <div class="dw-guide"></div>
        </div><div class="dw-mb-side">
          <div class="dw-result" hidden></div>
          <p class="muted dw-note dw-best">${t('En iyi')}: ${best ? `${'★'.repeat(best.stars)}${'☆'.repeat(3 - best.stars)} ${best.score} ${t('puan')} · ${nf(best.t)} s` : t('henüz yok')}</p>
          <details class="dw-board"${shop.hasBoard(id) ? '' : ' hidden'}><summary>${ICON.medal} ${t('Skor tablosu (ilk 10)')}</summary><div class="dw-boardlist">${shop._boardHtml(id)}</div></details>
          <details class="dw-api"><summary>${t('Drone komutları')}</summary><table>${MISSION_API.map(([tr, en, d]) => `<tr><td><code>${esc(tr)}</code><br><small class="muted">${esc(en)}</small></td><td>${esc(t(d))}</td></tr>`).join('')}<tr><td><code>Serial.println(x)</code></td><td>${t('Seri ekrana yaz.')}</td></tr></table></details>
        </div></div>`;
      const $ = (s) => host.querySelector(s);
      $('.dw-mis').onchange = (e) => {
        shop.misId = e.target.value;
        shop.setCam(MISSIONS[shop.misId].view ? 'site' : shop.cam === 'site' ? 'follow' : shop.cam);
        shop._renderMission();
      };
      $('.dw-tocode')?.addEventListener('click', () => lay.show('kod'));
      $('.dw-board').onclick = (e) => {
        if (!e.target.closest('.dw-boardclr')) return;
        shop.clearBoard(id);
        $('.dw-boardlist').innerHTML = shop._boardHtml(id);
        $('.dw-board').hidden = true;
      };
      void loadGuide(`mis:${id}`).then((g) => {
        if (!g || shop.misId !== id || !host.isConnected) return;
        renderGuide($('.dw-guide'), g, {
          code: M.code,
          kind: 'drone',
          onShow: (from, to) => {
            lay.show('kod');
            shop.pane.load({ ...shop.pane.state, mode: 'kod', own: M.code });
            setTimeout(() => shop.pane?.showLines(from, to), 60);
          },
          onTry: (d) => {
            const own = d ? M.code.replace(d.find, d.to) : M.code;
            const s = { mode: 'kod', prog: shop.pane.state.prog, own };
            shop.pane.load(s);
            shop.saveMissionState(id, s, own);
            shop.pane.run();
            shop.o.toast?.(d ? t('Değişiklik yüklendi. Uçuşu izle ve sonucu karşılaştır.') : t('İlk kod geri yüklendi.'), 'ok');
          },
        });
      });
    },
  });
  shop.lay = L;
  bar(shop, false);
  if (shop.cam === 'fpv') shop.cam = 'follow';
  shop._serial([]);
  shop._buildWorldScene(`mis:${id}`);
  shop.setCam(shop.cam);
}

// ------------------------------------------------------------------ Öğren

export function showSchool(shop) {
  shop._mq?.off();
  shop.learn?.leave();
  const L = layout(shop, {
    brief: (host) => renderSchool(host, { school: DRONE_SCHOOL, steps: STEPS, progress: loadProgress('drone'), onStep: (id) => openStep(shop, id) }),
  });
  shop.lay = L;
  shop.$('.dw-bar').hidden = true;
  shop.$('.dw-chip').hidden = true;
  shop._syncOverlays();
  shop._buildWorldScene('fly');
  shop.setCam('follow');
}

const isManual = (s) => s.kip === 'el';
const stepState = (s, saved) => saved || (s.code ? { mode: 'kod', prog: null, own: s.code } : { mode: 'blok', prog: s.start, own: null });

export function openStep(shop, id) {
  const i = Math.max(0, STEPS.findIndex((s) => s.id === id));
  const step = STEPS[i];
  const manual = isManual(step);
  const progress = loadProgress('drone');
  progress.last = step.id;
  saveProgress('drone', progress);

  // okul kendi drone'unu kullanır; kullanıcının tasarımı, rüzgârı ve kipi çıkışta geri gelir
  const own = shop.learn?.own || { sel: shop.sel, wind: { ...shop.wind }, flyMode: shop.flyMode, pidState: shop.pidState, cam: shop.cam };
  shop.learn = null;
  const { name: _n, ...preset } = PRESETS[DRONE_SCHOOL.preset];
  shop.pidState = null;
  shop.wind = { speed: 0, dir: 270, gust: 0, ...step.wind };
  shop.flyMode = step.mode === 'kod' || !step.mode ? 'pos' : step.mode;
  shop.misRun = null;
  shop.misSpeed = shop.misSpeed || 1;

  const L = (shop.learn = {
    step, own, manual,
    run: new StepRun(step),
    ran: null,
    view: null,
    modes: step.modes || [step.mode],
    /** Her uçuş adımından sonra */
    tick() {
      if (this.run.done || this.run.failed) return;
      const mr = shop.misRun;
      if (!manual && !mr) return;
      const x = manual
        ? droneContext({ body: shop.body, fc: shop.fc, time: shop.flight.t, flown: shop.flight.flown })
        : droneContext({ body: mr.body, fc: mr.fc, run: mr, ...this.ran });
      if (this.run.tick(x)) finished(shop, step);
      const now = performance.now();
      if (now - (this._ui || 0) > 120 || this.run.done || this.run.failed) this.paint(now);
    },
    /** Görev motoru bitti: hedef eksik kaldıysa nedenini söyle */
    ended(mr) {
      this.tick();
      if (!this.run.done && !this.run.failed) {
        this.run.failed = mr.error ? `${t('Kod hatası')}: ${mr.error.message}` : mr.result?.stopped ? t('Uçuş durduruldu.') : t('Program bitti ama hedefin tamamı sağlanmadı. İşaretlenmeyen koşula bak.');
        this.paint();
      }
    },
    paint(now = performance.now()) {
      this._ui = now;
      this.view?.checks(this.run);
      chip(shop, this.run);
    },
    restarted() {
      this.run.reset();
      this.paint();
    },
    leave() {
      shop._mq?.off();
      shop.learn = null;
      shop.sel = own.sel;
      shop.wind = own.wind;
      shop.flyMode = own.flyMode;
      shop.pidState = own.pidState;
      shop.cam = own.cam;
      shop.misRun = null;
      shop._selChanged();
      shop.sceneKey = null;
    },
  });
  shop.sel = { ...preset, extras: [...preset.extras] };
  shop._selChanged();

  const save = (s) => {
    const p = loadProgress('drone');
    p.prog[step.id] = s;
    saveProgress('drone', p);
  };
  const profile = droneProfile(shop.sel, step.scene);
  const loadProg = (s) => {
    shop.pane.load(s, { profile, only: step.only });
    save(s);
  };
  const draw = () => {
    const kept = shop.pane?.state;
    shop.lay = layout(shop, {
      pane: manual ? null : {
        profile, only: step.only,
        state: kept || stepState(step, progress.prog[step.id]),
        starter: () => step.start || emptyProgram('drone'),
        onChange: save,
        onRun: (code, state) => {
          L.ran = { code, state, uses: usesIn(state, code) };
          L.restarted();
          shop._startMission(code);
        },
      },
      brief: (host, lay) => {
        L.view = renderStep(host, {
          step, i, n: STEPS.length,
          onBack: () => showSchool(shop),
          onStep: (d) => openStep(shop, STEPS[i + d].id),
          onSolution: manual ? null : () => loadProg(step.solCode ? { mode: 'kod', prog: null, own: step.solCode(step.code) } : { mode: 'blok', prog: step.sol, own: null }),
          onStart: manual ? () => shop._resetFlight() : () => loadProg(stepState(step)),
          onCode: manual || lay.split ? null : () => lay.show('kod'),
          tools: manual ? flyTools(step) : '',
        });
        if (manual) bindFly(shop, host);
        L.view.checks(L.run);
      },
    });
    bar(shop, manual);
    chip(shop, L.run);
  };
  draw();
  if (!manual) onResize(shop, () => shop.learn === L && draw());
  shop._syncOverlays();
  shop.cam = step.cam || (manual ? 'follow' : 'follow');
  shop._buildWorldScene(`mis:okul:${step.id}`);
  shop.setCam(shop.cam);
  if (manual) {
    shop._resetFlight();
    shop.world?.setWind(shop._windVec());
    shop._syncFlyUi();
  }
  // düğmelerde kalan odak boşluk ve ok tuşlarını yutmasın
  if (manual) document.activeElement?.blur?.();
}

const flyTools = (step) => `<div class="dw-ft">
  <button type="button" class="primary dw-to">${ICON.up} ${t('Kalkış')}</button><button type="button" class="dw-land">${ICON.down} ${t('İn')}</button><button type="button" class="dw-arm">${t('Silahla')}</button>
  ${step.modes ? `<div class="rw-seg dw-modes">${step.modes.map((m) => `<button type="button" data-mode="${m}" title="${esc(MODES[m].name)}">${MODES[m].short}</button>`).join('')}</div>` : ''}</div>`;

function bindFly(shop, host) {
  const $ = (s) => host.querySelector(s);
  $('.dw-to').onclick = () => shop._takeoff();
  $('.dw-land').onclick = () => shop.fc?.land();
  $('.dw-arm').onclick = () => shop._toggleArm();
  host.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => shop._setFlyMode(b.dataset.mode)));
}

function finished(shop, step) {
  const p = loadProgress('drone');
  p.done[step.id] = 1;
  saveProgress('drone', p);
  shop.o.toast?.(`${t('Adım tamam!')} ${t(step.title)}`, 'ok');
}

/** Hedefin durumu 3B görüntünün üstünde (dar ekranda ve elle uçuşta). */
function chip(shop, run) {
  const c = shop.$('.dw-chip');
  c.hidden = !!shop.lay?.split;
  c.className = `rw-chip dw-chip ${run.done ? 'ok' : run.failed ? 'bad' : ''}`;
  const n = run.got.filter(Boolean).length;
  const txt = run.done ? t('Adım tamam!') : run.failed ? t(run.failed) : `${t('Hedef')}: ${n} / ${run.got.length}`;
  if (c.textContent !== txt) c.textContent = txt;
  c.onclick = () => shop.lay?.show('anlat');
}

export const schoolScene = (key) => STEPS.find((s) => s.id === key)?.scene;
