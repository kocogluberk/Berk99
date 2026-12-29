// Robot penceresinin Öğren ve Kodla sekmeleri: proje kod rehberi, robot okulu, blok/C kod bölmesi.
import { CodePane } from './code-pane.js';
import { renderSchool, renderStep } from './school-view.js';
import { renderGuide } from './guide-view.js';
import { robotProfile } from '../blockcode/profile.js';
import { starterRobot } from '../blockcode/starters.js';
import { generate } from '../blockcode/gen.js';
import { emptyProgram } from '../blockcode/blocks.js';
import { ROBOT_SCHOOL, robotContext } from '../school/robot.js';
import { StepRun, loadProgress, saveProgress, stepsOf, usesIn } from '../school/engine.js';
import { schoolRobot } from '../school/robots.js';
import { loadGuide } from '../guides/index.js';
import { ICON } from './icons.js';
import { t } from '../i18n.js';

const STEPS = stepsOf(ROBOT_SCHOOL);
const ORIGINAL = new WeakMap(); // kart → projenin ilk kodu
const WIDE = '(min-width: 1000px) and (min-height: 600px)';
const isC = (c) => ['uno', 'nano', 'esp32'].includes(c.type) && c.props.lang !== 'python';

const boardOf = (win) => win.o.getCircuit().components.find((c) => typeof c.props?.code === 'string' && isC(c));

// ------------------------------------------------------------------ Kodla

export function showCode(win) {
  const host = win.$('.rw-code');
  if (win.learn) return; // okul adımının kendi kod bölmesi var
  const board = boardOf(win);
  if (!board) {
    win.pane?.destroy();
    win.pane = null;
    host.innerHTML = `<div class="rw-empty"><p>${t('Bu devrede Arduino koduyla çalışan bir kart yok.')}</p><button type="button" class="primary">${t('Robot okulunu aç')}</button></div>`;
    host.querySelector('button').onclick = () => win.setTab('ogren', { school: true });
    return;
  }
  if (!ORIGINAL.has(board)) ORIGINAL.set(board, board.props.blockcode?.orig ?? board.props.code);
  const original = ORIGINAL.get(board);
  const profile = robotProfile(win.o.getCircuit());
  const saved = board.props.blockcode;
  const state = { mode: 'kod', prog: null, own: board.props.code, ...(saved && typeof saved === 'object' ? { mode: saved.mode, prog: saved.prog, own: saved.own } : null) };
  // kod başka yerde (ana düzenleyici, asistan) değiştiyse o sürümü göster
  if (saved && board.props.code !== (state.mode === 'kod' && state.own != null ? state.own : state.prog ? generate(state.prog, profile).code : null) && board.props.code !== saved.code) {
    state.mode = 'kod';
    state.own = board.props.code;
  }
  if (win.pane && win.pane.board === board) {
    win.pane.setProfile(profile);
    if (win.pane.code !== board.props.code && win.pane.state.mode === 'kod' && win.pane.lastRun !== board.props.code) win.pane.load(state, { profile, original });
    return;
  }
  win.pane?.destroy();
  win.pane = new CodePane(host, {
    target: 'robot',
    profile,
    state,
    original,
    starter: () => starterRobot(robotProfile(win.o.getCircuit())),
    onChange: (s, code) => {
      board.props.blockcode = { ...s, code, orig: original };
    },
    onRun: (code, s) => {
      win.o.record?.();
      board.props.blockcode = { ...s, code, orig: original };
      win.pane.lastRun = code;
      win.runCode(board, code);
    },
  });
  win.pane.board = board;
  win.pane.lastRun = board.props.code;
  win.codeTick = () => tick(win);
}

/** Pencere göstergesiyle aynı hızda: çalışan satır, hata, seri ekran. */
function tick(win) {
  const p = win.pane;
  if (!p?.board) return;
  const st = win.o.getSim()?.states.get(p.board.id);
  p.error(st?.error || null);
  const same = p.lastRun === p.board.props.code;
  if (same && p.running == null) p.running = p.lastRun;
  if (win.tab === 'kodla' || win.learn) p.exec(win.o.isRunning() && same && !st?.error ? st?.rt?.line : 0);
  p.serial((st?.serial || []).map((l) => (typeof l === 'string' ? l : (l.text ?? ''))));
}

// ------------------------------------------------------------------ Öğren

export function showLearn(win, opt = {}) {
  if (opt.step) return openStep(win, opt.step);
  if (win.learn && !win.learn.split && !opt.home) return; // telefonda adım anlatımı bu bölmede açık
  const host = win.$('.rw-learn');
  if (win.project && !win.learn && !opt.school) return void showGuide(win, host);
  renderList(win, host);
}

function renderList(win, host) {
  const progress = loadProgress('robot');
  host.innerHTML = `${win.learn ? `<button type="button" class="rw-exit">${ICON.back} ${t('Kendi robotuma dön')}</button>` : ''}${win.project && !win.learn ? `<button type="button" class="rw-toguide">${ICON.back} ${t('Proje rehberi')}</button>` : ''}<div class="rw-list-host"></div>`;
  host.querySelector('.rw-toguide')?.addEventListener('click', () => void showGuide(win, host));
  host.querySelector('.rw-exit')?.addEventListener('click', () => {
    win.learn.leave();
    win.setTrack(win.trackId);
    win.setTab(win.project ? 'ogren' : 'pist');
  });
  renderSchool(host.querySelector('.rw-list-host'), { school: ROBOT_SCHOOL, steps: STEPS, progress, onStep: (id) => openStep(win, id) });
}

async function showGuide(win, host) {
  const key = win.project;
  const g = await loadGuide(key);
  if (win.project !== key || win.learn) return;
  if (!g) return renderList(win, host);
  const board = boardOf(win);
  if (board && !ORIGINAL.has(board)) ORIGINAL.set(board, board.props.blockcode?.orig ?? board.props.code);
  const code = board ? ORIGINAL.get(board) : '';
  host.innerHTML = `<div class="rw-gh"><h2>${t(key)}</h2><button type="button" class="rw-toschool">${ICON.lessons} ${t('Robot okulu')}</button></div><div class="rw-gb"></div>`;
  host.querySelector('.rw-toschool').onclick = () => renderList(win, host);
  const setOwn = (own) => {
    win.setTab('kodla');
    void Promise.resolve().then(() => {
      showCode(win);
      win.pane.load({ mode: 'kod', prog: win.pane.state.prog, own }, {});
    });
  };
  renderGuide(host.querySelector('.rw-gb'), g, {
    code,
    onShow: board && ((from, to) => {
      setOwn(win.pane?.board === board && win.pane.state.own === code ? code : code);
      setTimeout(() => win.pane?.showLines(from, to), 60);
    }),
    onTry: board && ((d) => {
      const c2 = d ? code.replace(d.find, d.to) : code;
      board.props.blockcode = { mode: 'kod', prog: board.props.blockcode?.prog ?? null, own: c2, code: c2, orig: code };
      if (win.pane?.board === board) {
        win.pane.load({ mode: 'kod', prog: win.pane.state.prog, own: c2 }, {});
        win.pane.lastRun = c2;
      }
      win.runCode(board, c2);
      win.o.toast?.(d ? t('Değişiklik yüklendi. Robotu izle ve sonucu karşılaştır.') : t('İlk kod geri yüklendi.'), 'ok');
    }),
  });
}

// ------------------------------------------------------------------ Robot okulu

function stepState(step, saved) {
  if (saved) return saved;
  return step.code ? { mode: 'kod', prog: null, own: step.code } : { mode: step.mode === 'kod' ? 'kod' : 'blok', prog: step.start, own: null };
}

function openStep(win, id) {
  const i = Math.max(0, STEPS.findIndex((s) => s.id === id));
  const step = STEPS[i];
  const progress = loadProgress('robot');
  progress.last = step.id;
  saveProgress('robot', progress);

  if (!win.learn) win.ownTrack = win.trackId;
  const circuit = schoolRobot(step.bot);
  if (step.volts) circuit.components.find((c) => c.type === 'battery').props.voltage = step.volts;
  const board = circuit.components.find((c) => c.type === 'uno');
  win.pane?.destroy();
  win.pane = null;
  win.o.enterSchool(circuit);
  win.trackId = step.track;
  win._renderTrackSelect();
  win._rebind(true);
  win._buildScene();
  win.setCam(step.cam || 'top');

  const L = (win.learn = {
    step,
    split: matchMedia(WIDE).matches,
    run: new StepRun(step),
    /** Ana döngüden, her simülasyon adımından sonra */
    tick() {
      if (!this.ran) return;
      const x = robotContext({ w: win.world, sim: win.o.getSim(), board, map: win.map, state: this.ran.state, code: this.ran.code, uses: this.ran.uses });
      if (this.run.tick(x)) finished(win, step);
      const now = performance.now();
      if (now - (this._ui || 0) > 120 || this.run.done || this.run.failed) {
        this._ui = now;
        this.view?.checks(this.run);
        chip(win, step, this.run);
      }
    },
    restarted() {
      this.run.reset();
      this.view?.checks(this.run);
      chip(win, step, this.run);
    },
    leave() {
      mq.removeEventListener('change', relayout);
      win.learn = null;
      win.pane?.destroy();
      win.pane = null;
      win.codeTick = null;
      win.$('.rw-body').classList.remove('split', 'school');
      win.$('.rw-brief').innerHTML = '';
      win.$('.rw-chip').hidden = true;
      win.o.leaveSchool();
      win.trackId = win.ownTrack || 'oval';
      win._renderTrackSelect();
      return true;
    },
  });
  const mq = matchMedia(WIDE);
  const relayout = () => {
    if (win.learn !== L) return mq.removeEventListener('change', relayout);
    L.split = mq.matches;
    layout();
  };
  mq.addEventListener('change', relayout);

  const save = (s) => {
    const p = loadProgress('robot');
    p.prog[step.id] = s;
    saveProgress('robot', p);
  };
  const profile = robotProfile(circuit);
  const pane = new CodePane(win.$('.rw-code'), {
    target: 'robot',
    profile,
    state: stepState(step, progress.prog[step.id]),
    only: step.only,
    starter: () => step.start || emptyProgram('robot'),
    onChange: save,
    onRun: (code, state) => {
      L.ran = { code, state, uses: usesIn(state, code) };
      pane.lastRun = code;
      win.runCode(board, code);
    },
  });
  pane.board = board;
  win.pane = pane;
  win.codeTick = () => tick(win);
  const loadProg = (s) => {
    pane.load(s, { profile, only: step.only });
    save(s);
  };

  function layout() {
    const body = win.$('.rw-body');
    body.classList.add('school');
    body.classList.toggle('split', L.split);
    const host = L.split ? win.$('.rw-brief') : win.$('.rw-learn');
    (L.split ? win.$('.rw-learn') : win.$('.rw-brief')).innerHTML = '';
    L.view = renderStep(host, {
      step, i, n: STEPS.length,
      onBack: () => {
        if (L.split) win.setTab('ogren', { home: true });
        else renderList(win, win.$('.rw-learn'));
      },
      onStep: (d) => openStep(win, STEPS[i + d].id),
      onSolution: () => loadProg(step.solCode ? { mode: 'kod', prog: null, own: step.solCode(step.code) } : { mode: step.mode === 'kod' ? 'kod' : 'blok', prog: step.sol, own: null }),
      onStart: () => loadProg(stepState(step)),
      onCode: L.split ? null : () => win.setTab('kodla'),
    });
    host.scrollTop = 0;
    L.view.checks(L.run);
    chip(win, step, L.run);
    win.setTab(L.split ? 'kodla' : 'ogren');
  }
  layout();
}

function finished(win, step) {
  const p = loadProgress('robot');
  p.done[step.id] = 1;
  saveProgress('robot', p);
  win.o.toast?.(`${t('Adım tamam!')} ${t(step.title)}`, 'ok');
}

/** Telefonda kod yazarken hedefin durumu 3B görüntünün üstünde kalır. */
function chip(win, step, run) {
  const c = win.$('.rw-chip');
  const n = run.got.filter(Boolean).length;
  c.hidden = false;
  c.className = `rw-chip ${run.done ? 'ok' : run.failed ? 'bad' : ''}`;
  const txt = run.done ? t('Adım tamam!') : run.failed ? t(run.failed) : `${t('Hedef')}: ${n} / ${run.got.length}`;
  if (c.textContent !== txt) c.textContent = txt;
  c.onclick = () => win.setTab(win.learn?.split ? 'kodla' : 'ogren');
}
