import { cloudAdapters } from './platform/mobile.js';
import { wireContentButtons, fillContentInfo } from './content/ui.js';
import './ui/webgl-check.js';
import { buildCircuit, Circuit, termKey } from './circuit.js';
import { getPart, hasPart, localTerminals, allParts } from './parts/index.js';
import { CircuitView, WIRE_COLORS } from './scene.js';
import { fmt, componentValueText } from './format.js';
import { renderLibrary, partGlyph } from './ui/library.js';
import { openEditor, editorOpen, setEditorExecLine, highlight } from './ui/editor.js';
import { LiveMeter } from './ui/live-meter.js';
import { initPartsStrip, pushRecent } from './ui/parts-strip.js';
import { partThumb } from './ui/part-thumbs.js';
import { initDevicesPanel } from './ui/devices-panel.js';
import { initHandbookPanel, HB_PAGES } from './ui/handbook-panel.js';
import { initQbankPanel } from './ui/qbank-panel.js';
import { LESSONS } from './lessons/index.js';
import { CHAPTERS } from './handbook/index.js';
import { FAULTS } from './repair/index.js';
import { DEVICES } from './devices/catalog.js';
import { QB_LEVELS } from './qbank/index.js';
import { initRepairPanel } from './ui/repair-panel.js';
import { updateBuzzers, setMuted, setVolume, installUnlock, suspendAudio, click as clickSound } from './ui/audio.js';
installUnlock();
import { PRESETS } from './presets.js';
import { PROJECTS } from './projects.js';
import { initProjectsPanel } from './ui/projects-panel.js';
import { LED_COLORS } from './parts/semi.js';
import { gpioTerminals } from './mcu/boards.js';
import { pinNoise } from './mcu/noise.js';
import { DataLab } from './ui/data-lab.js';
import { History } from './ui/history.js';
import { SchematicView } from './ui/schematic.js';
import { LessonPanel } from './ui/lessons.js';
import { drawPlot } from './ui/plotter.js';
import { drawScopeCanvas } from './models/extra.js';
import { KEYPAD_KEYS, NEC_KEYS } from './parts/modules2.js';
import { FaultGame, applyFault } from './ui/faults.js';
import { runBode, cutoff, drawBode } from './ui/bode.js';
import { t, setLang, savedLang, lang, partName } from './i18n.js';
import { setIcon, ICON } from './ui/icons.js';
import { helpHTML } from './ui/help.js';
import { openContextMenu } from './ui/context-menu.js';
import { openDatasheet } from './ui/datasheet.js';
import { explainHTML } from './ui/explain.js';
import { ToolsPanel } from './ui/calculators.js';
import { Guide } from './ui/guide.js';
// Seyrek açılan pencereler ilk kullanımda yüklenir (başlangıç hızlanır; mobilde bellek azalır)
const lazy = (load) => {
  let p = null;
  return () =>
    (p ||= load().catch((e) => {
      p = null;
      toast(`${t('Yüklenemedi')}: ${e.message}`, 'bad');
      throw e;
    }));
};
const loadUpload = lazy(() => import('./ui/upload.js'));
const loadPhoto = lazy(() => import('./ui/photo.js'));
const openUpload = (...a) => loadUpload().then((m) => m.openUpload(...a));
const openPhoto = (...a) => loadPhoto().then((m) => m.openPhoto(...a));
import { PRICES } from './prices.js';
import { initPalette } from './ui/palette.js';
import { initWorkspace } from './ui/workspace.js';
import { analyzeSafety, hazardLevels } from './safety.js';
import { QUALITY, QUALITY_KEYS, AUTO, saveQuality, defaultQuality, AUTO_STEPS } from './render-quality.js';
import { initMobileLayout } from './ui/mobile-layout.js';
import { SolderTool } from './solder/solder-tool.js';
import { initAndroidLayout } from './ui/android-layout.js';
import { PhoneSensors, SENSOR_BINDINGS, SOURCE_INFO, sourceAvailable, formatSourceValue } from './ui/phone-sensors.js';
import { openGlossary, openFormulas, installTermPopovers, setGlossaryHooks } from './ui/glossary.js';
import { tidyLayout } from './layout.js';
import { pref, setPref, onPref, resetPrefs, PREF_DEFAULTS } from './prefs.js';
import { WebPanel } from './ui/web-panel.js';
import { createAccount } from './cloud/account.js';
import { CloudPanel } from './ui/cloud-panel.js';

pinNoise.on = true; // zar, refleks gibi oyunlar her çalıştırmada farklı dizi üretsin

const $ = (sel) => document.querySelector(sel);
// Arayüz ikonları (data-icon / data-text)
document.querySelectorAll('[data-icon]').forEach((el) => setIcon(el, el.dataset.icon, el.dataset.text));
// Sağ paneldeki bölümler başlığa tıklayınca katlanır
document.querySelectorAll('#info section > h2, #info section > .mini-tabs > h2').forEach((h) =>
  h.addEventListener('click', () => h.closest('section').classList.toggle('collapsed')),
);
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

let circuit = new Circuit();
let sim = circuit.sim;
let webPanel = null; // Wi-Fi tarayıcı/MQTT paneli (ilk kart paneli çiziminde kurulur)
let running = true;
let speed = 1;
let uiClock = 0;
let lastSerialKey = '';
let serialTab = 'text';
let clipboard = null;
const hist = new History();
const AUTOSAVE_KEY = 'devre3b.autosave';
let cloud = null; // Google Drive penceresi (aşağıda kurulur)

/** Değişiklikten önce geri alma noktası kaydeder. */
function record() {
  if (circuit.school) return; // robot okulunun geçici devresi geçmişe karışmasın
  hist.record(circuit.toJSON());
  updateUndoButtons();
}

// ------------------------------------------------------------------ 3B görünüm

// telefon düzeni (alt sekme çubuğu + kayan paneller); tablet/masaüstünde etkisiz
const mobileUI = initMobileLayout();

const view = new CircuitView($('#viewport'), {
  onFrame: (dt) => frame(dt),
  onContextMenu: (info) => showContextMenu(info),
  onSelect: (sel) => {
    const sb = $('#sb-sel');
    if (sb) {
      if (sel?.kind === 'comp') sb.textContent = `▸ ${circuit.getComponent(sel.id)?.label ?? ''}`;
      else if (sel?.kind === 'multi') sb.textContent = `▸ ${sel.ids.length} parça`;
      else if (sel?.kind === 'wire') sb.textContent = '▸ kablo';
      else sb.textContent = '';
    }
    updateSelbar(sel);
    syncActs(sel);
    // alan seçiminde dokunulan parça için özellik sayfası kendiliğinden açılmasın
    if (!(sel && view.mode === 'area')) mobileUI.onSelect(sel);
    if (!(sel && view.mode === 'area')) androidUI?.onSelect(sel);
    if (sel?.kind === 'comp' || sel?.kind === 'wire') {
      const c = sel.kind === 'comp' ? circuit.getComponent(sel.id) : null;
      setInfoTab?.(c && getPart(c.type).board ? 'code' : 'props');
    }
    renderProps();
    renderBoardPanel(true);
    tools?.refresh();
  },
  onToggleSwitch: (id) => toggleSwitch(id),
  onPress: (id, down) => {
    const c = circuit.getComponent(id);
    if (!c) return;
    if (down) {
      pressAt.set(id, sim.time);
      pendingRelease.delete(id);
    } else {
      // Kısa bir tık ya da dokunuş da kodun loop() içinde görebileceği kadar basılı kalsın
      const at = (pressAt.get(id) ?? -Infinity) + MIN_PRESS;
      if (sim.time < at && at - sim.time <= MIN_PRESS) return void pendingRelease.set(id, at);
    }
    c.props.pressed = down;
    changed();
  },
  onDragStart: () => record(),
  onBeforeEdit: () => record(),
  onEdited: () => changed(),
  onDragMove: (id) => {
    sim.changed();
    sim.ensureNet();
    if (id == null || getPart(circuit.getComponent(id).type).breadboard) view.refreshPositions();
    else view.refreshComponent(id);
  },
  onMoved: (id, single) => {
    changed();
    // tek parça başka bir parçanın üstüne bırakıldıysa en yakın boş yere kaydır
    // (breadboard'a/karta takılan parçalar ve kartların kendisi yerinde kalır)
    const c = single && id != null ? circuit.getComponent(id) : null;
    if (c && pref('dropNudge') && c.type !== 'junction' && c.type !== 'note' && !getPart(c.type).breadboard && !(circuit.elev.get(c.id) > 0)) {
      const p0 = { ...c.pos };
      placeFree(c, { gap: 0.3, onlyIfOverlap: true });
      if (c.pos.x !== p0.x || c.pos.z !== p0.z) {
        changed();
        setStatus(`${c.label} başka bir parçanın üstüne bırakıldı; yanındaki boş yere kaydırıldı.`);
      }
    }
    view.refreshPositions();
  },
  onConnect: (a, b) => {
    record();
    if (circuit.addWire(a, b)) {
      view.rebuild();
      changed();
    }
  },
  onCreateJunction: (pos) => {
    const j = circuit.addComponent('junction', {}, pos);
    view.rebuild();
    return j;
  },
  onDropPart: (type, pos) => addPart(type, pos),
  onSolderDown: (hit, gp) => solder?.down(hit, gp),
  onSolderMove: (hit, gp, pressing) => solder?.move(hit, gp, pressing),
  onSolderUp: () => solder?.up(),
  onSolderFeed: (on) => solder?.setFeed(on),
  canDrag: (id) => {
    const msg = solder?.dragBlock(id);
    if (msg) toast(msg, 'warn');
    return !msg;
  },
  onHover: (h) => showTooltip(h),
  onProbe: (p) => showProbe(p),
  onStatus: (msg) => setStatus(msg),
  onQualityAuto: () => {
    if (sim) sim.timeBudget = simBudget();
  },
});

// havya kipi (lehim simülatörü)
var solder = new SolderTool({ view, getCircuit: () => circuit, record: () => record(), changed: () => changed(), toast: (m, k) => toast(m, k), setStatus: (m) => setStatus(m), t, stage: $('#stage') });

let lastUIResult = null;
let panelClock = 0;
let panelKey = '';
// Butonlar: basış en az MIN_PRESS simülasyon saniyesi sürer (hızlı tıklamalar kaçmasın)
const MIN_PRESS = 0.12;
const pressAt = new Map();
const pendingRelease = new Map();
function releaseDuePresses() {
  if (!pendingRelease.size) return;
  for (const [id, at] of pendingRelease) {
    if (sim.time < at && at - sim.time <= MIN_PRESS) continue;
    pendingRelease.delete(id);
    const c = circuit.getComponent(id);
    if (c) {
      c.props.pressed = false;
      changed();
    }
  }
}

let panelForce = true;
function frame(dt) {
  if (!circuit) return;
  solder.tick(dt);
  // osiloskop / mantık analizörü tuvalleri: çalışırken 30 Hz, duraklatılmışken yalnızca bir şey değişince
  panelClock += dt;
  const pk = `${sim.time}|${view.selected?.id ?? ''}`;
  if (panelForce || (running ? panelClock >= 1 / 30 : pk !== panelKey)) {
    panelClock = 0;
    panelKey = pk;
    panelForce = false;
    drawScopePanel();
    drawLogicPanel();
  }
  checkDebugger();
  view.setLive(running && speed > 0);
  if (running) {
    if (robotWin?.active) robotWin.advance(sim, dt * speed);
    else sim.advance(dt * speed);
    releaseDuePresses();
  }
  else if (sim.needSolve || !sim.result) sim.refresh();
  const res = sim.result;
  if (!res) return;
  meter?.sample(sim);
  if (running) dataLab?.tick(sim, dt * speed);
  view.setResult(res, sim.states);
  if (res.events?.length) {
    for (const ev of res.events) {
      if (ev.includes('çekti')) clickSound();
      // tristör/triyak tetiklenmesi bilgi mesajıdır, hata değil
      else toast(ev, ev.includes('tetiklendi') ? '' : 'bad');
    }
    res.events = [];
    renderProps();
  }
  // arayüz: çalışırken 5 Hz; duraklatılmışken sonuç değişmediyse 1 Hz (pil)
  uiClock += dt;
  if (uiClock > (running || res !== lastUIResult ? 0.2 : 1)) {
    uiClock = 0;
    lastUIResult = res;
    refreshUI();
  }
}

/** Yapı veya değer değiştiğinde: yeniden derle ve anında çöz. */
function changed() {
  panelForce = true;
  sensors?.prune(circuit);
  robotWin?.refresh();
  sim.changed();
  const r = sim.refresh();
  view.setResult(r, sim.states);
  for (const ev of r.events || []) toast(ev, 'bad');
  r.events = [];
  refreshUI();
  renderProps();
  // rehberli kurulum: tamamlanan adımları denetle (yeniden giriş korumalı)
  if (guideRef?.active && !guideBusy) {
    guideBusy = true;
    try {
      guideRef.check();
    } finally {
      guideBusy = false;
    }
  }
}
let guideRef = null;
let guideBusy = false;

/** Öğe şu an ekranda görünür mü? (gizli paneller güncellenmez; açılınca 0,2 sn içinde yenilenir) */
function shown(el) {
  if (!el) return false;
  return el.checkVisibility ? el.checkVisibility() : el.offsetParent !== null;
}

/** Boş tezgâh kartı ve düzeni (bilgi sütunu yalnız devre varken) */
function syncEmpty(empty = circuit.components.length === 0) {
  $('#empty').hidden = !empty;
  if (empty) syncEmptyLesson();
  workspace.setEmpty(empty);
}

function refreshUI() {
  syncEmpty();
  renderSafety();
  renderCodeCard();
  // kart `hidden` iken de güncellenir: kanal bulununca görünür yapan renderMeter'ın kendisi
  if ($('#meter-card').hidden || shown($('#meter-card'))) renderMeter();
  view.refreshLabels();
  if (shown($('#analysis'))) renderAnalysis();
  refreshReadings();
  renderBoardPanel(false);
  // anahtarlamalı devrede zaman yavaş akar: saniyenin onda biri yerine ms
  const ms = sim.net?.switching?.length && sim.time < 1;
  $('#sim-time').textContent = ms ? `${(sim.time * 1000).toFixed(2).replace('.', ',')} ms` : `${(sim.time || 0).toFixed(1).replace('.', ',')} s`;
  updateStatusBar();
  $('#sim-time').title = sim.result?.slowed ? 'Devre çok hızlı değişiyor; simülasyon gerçek zamandan yavaş çalışıyor.' : 'Simülasyon zamanı';
  updateAudio();
  schematic.render(circuit, sim, view.selected);
  if (shown($('#bom'))) renderBOM();
  if (!$('#pane-lessons').hidden && lessons.update({ circuit, sim })) toast('✓ Ders adımı tamamlandı!');
}

/** Alt durum çubuğu: çözücü durumu, parça/düğüm sayısı. */
function updateStatusBar() {
  const r = sim.result;
  const el = $('#sb-solver');
  let cls = 'ok';
  let txt = 'Çözüm OK';
  if (!r) (cls = ''), (txt = '—');
  else if (r.noSource) (cls = ''), (txt = 'Kaynak yok');
  else if (r.ok === false) (cls = 'bad'), (txt = 'Çözülemedi');
  else if (r.converged === false) (cls = 'warn'), (txt = 'Yakınsamadı');
  else if (r.slowed) (cls = 'warn'), (txt = 'Yavaşlatıldı');
  if (el.dataset.k !== cls + txt) {
    el.dataset.k = cls + txt;
    el.className = `sb-item sb-state ${cls}`;
    el.textContent = txt;
  }
  const n = circuit.components.filter((c) => c.type !== 'junction').length;
  androidUI?.status({ cls, running, n });
  $('#sb-count').textContent = `${n} parça · ${sim.net?.nodeCount ?? 0} düğüm · ${circuit.wires.length} kablo`;
}

function simBudget() {
  const base = defaultQuality() === 'high' ? 14 : 8;
  // otomatik kalite en alt iki basamağa indiyse cihaz zorlanıyor: simülasyona daha az süre ver
  return view.auto && view.auto.step >= AUTO_STEPS.length - 2 ? Math.round(base * 0.75) : base;
}

function loadCircuit(c, { keepCamera = false, tidy = false } = {}) {
  // hazır devrelerde gerçek ölçülü iri modellerin üst üste binmesini önle
  if (tidy) tidyLayout(c);
  pressAt.clear();
  pendingRelease.clear();
  // başka bir devre yüklendi: açık rehberli kurulumu kapat
  if (guideRef?.active && !guideRef.loading) guideRef.stop();
  sensors?.stopAll();
  // başka bir devre: Drive bağlantısı kopar (yeni devre eski dosyanın üzerine yazılmasın)
  cloud?.unlink();
  circuit = c;
  sim = c.sim;
  // kare başına simülasyon süresi: masaüstünde 14 ms, dokunmatikte 8 ms (çizime ve pile pay kalsın)
  sim.timeBudget = simBudget();
  $('#proj-name').textContent = c.name || t('Adsız devre');
  revealStage();
  // önce düzen: bilgi sütunu açılıp sahne daralıyorsa kamera yeni boyuta göre kadrajlansın
  syncEmpty(c.components.length === 0);
  view._resize();
  view.setCircuit(c, { keepCamera });
  if (!infoPicked) setInfoTab(codeBoard() ? 'code' : 'meter'); // kart yoksa boş kod sekmesi yerine ölçümler
  $('#t-tol').checked = !!c.settings?.tolerances;
  changed();
  view.select(null);
}

// ------------------------------------------------------------------ sol panel: sekmeler

// raydaki sırayla: tezgâh | öğren | saha | araçlar
const TABS = ['lib', 'presets', 'form', 'lessons', 'qbank', 'devices', 'handbook', 'repair', 'tools'];
// ana 3B sahne şu an görünmüyorsa çizilmesin (şema, mekân önizlemesi, okuma düzeni, robot/drone penceresi)
const hiddenBy = new Set();
function occlude(who, on) {
  on ? hiddenBy.add(who) : hiddenBy.delete(who);
  view.setOccluded(hiddenBy.size > 0);
}
const workspace = initWorkspace({ app: $('#app'), isDrawerOpen: () => drawerOpen(), onOcclude: (on) => occlude('read', on), t });
/** Sahneye bir şey eklendi / devre yüklendi: telefonda alt sayfayı kapat, okuma düzeninde tezgâhı yanda aç. */
function revealStage() {
  mobileUI?.revealStage?.();
  // Android yatay düzen: panel sahnenin üstünde açılır, devre açılınca kapanmalı
  if (document.documentElement.classList.contains('aland') && drawerOpen()) setDrawer(false);
  if (workspace.revealBench()) view._resize(); // kamera, tezgâhın yeni boyutuna göre kadrajlansın
}
const tabScroll = {}; // sekme → panelin kaydırma konumu (her sekme kaldığı yerden açılır)
function selectTab(id) {
  const from = TABS.find((t) => !$(`#pane-${t}`).hidden);
  if (from && from !== id) tabScroll[from] = $('#setup').scrollTop;
  for (const t of TABS) {
    const on = t === id;
    $(`#tab-${t}`).classList.toggle('active', on);
    $(`#tab-${t}`).setAttribute('aria-selected', on);
    $(`#pane-${t}`).hidden = !on;
  }
  workspace.setTab(id);
  if (from !== id) $('#setup').scrollTop = tabScroll[id] || 0;
}
// masaüstü/tablet: panel çekmecesi (aynı sekmeye yeniden tıklayınca kapanır); telefonda alttan kayan sayfa (mobile-layout)
const DRAWER_KEY = 'devre3b.drawer';
function drawerOpen() {
  return $('#app').classList.contains('drawer-open');
}
function setDrawer(open) {
  $('#app').classList.toggle('drawer-open', open);
  workspace.apply();
  try {
    localStorage.setItem(DRAWER_KEY, open ? '1' : '0');
  } catch {
    /* depolama yok */
  }
  window.dispatchEvent(new Event('resize'));
}
function openPanel(id) {
  selectTab(id);
  if (mobileUI.isPhone()) mobileUI.openSetup();
  else setDrawer(true);
}
for (const t of TABS)
  $(`#tab-${t}`).addEventListener('click', () => {
    if (mobileUI.isPhone()) return selectTab(t);
    const wasActive = $(`#tab-${t}`).classList.contains('active');
    if (wasActive && drawerOpen()) setDrawer(false);
    else {
      selectTab(t);
      setDrawer(true);
    }
  });
try {
  if (localStorage.getItem(DRAWER_KEY) === '1') $('#app').classList.add('drawer-open');
} catch {
  /* depolama yok */
}
const lessons = new LessonPanel($('#pane-lessons'), {
  loadCircuit: (c) => {
    record();
    loadCircuit(c, { tidy: true });
    view.select(null);
  },
  getCtx: () => ({ circuit, sim }),
  toast: (m, k) => toast(m, k),
  openRobot: (o) => robotWorld.open(o),
  openDrone: (o) => droneShop.open(o),
  setLibraryFilter: (types, label) => library.setFilter(types, label),
  printCertificate: (html) => printDocument(html, 'devre3b-sertifika.pdf'),
  openReport: (id) => labReport.lesson(id),
  openProject: (name) => {
    const p = PROJECTS.find((q) => q.name === name);
    if (p) loadProject(p);
    revealStage();
  },
  openQuestions: (l) => openQuestions(l.id),
  openExam: (ids) => {
    openPanel('qbank');
    qbank.exam(ids);
  },
  // kodlama dersleri: devredeki ilk kartın kodunu değiştir / düzenleyiciyi aç
  setCode: (code) => {
    const b = circuit.components.find((c) => getPart(c.type).board);
    if (!b) return false;
    record();
    loadBoardCode(b, code);
    return true;
  },
  editCode: () => {
    const b = circuit.components.find((c) => getPart(c.type).board);
    if (!b) return toast('Devrede kart yok: önce başlangıç devresini kur.', 'bad');
    view.select({ kind: 'comp', id: b.id });
    editCode(b);
  },
});
// Araçlar: hesaplayıcılar (seçili parçaya uygula)
var tools = new ToolsPanel($('#pane-tools'), {
  openGlossary: () => openGlossary(),
  openPhoto: () => openPhotoWindow(),
  openData: () => dataLab.open(),
  openEng: () => engLab.open(),
  openPcb: () => pcbEditor.open(),
  openRobot: () => robotWorld.open(),
  openDrone: () => droneShop.open(),
  openFormulas: () => openFormulas({ print: (body) => printDocument(printPage('Arcyra — formül kartları', body), 'formul-kartlari.pdf') }),
  selected: () => {
    const s = view.selected;
    return s?.kind === 'comp' ? circuit.getComponent(s.id) : null;
  },
  apply: (c, props) => {
    record();
    Object.assign(c.props, props);
    view.rebuildComponent(c.id);
    view.select({ kind: 'comp', id: c.id });
    changed();
    toast(`${c.label} güncellendi.`);
  },
});
// Rehberli kurulum
const guide = new Guide({
  view,
  loadCircuit: (c) => {
    loadCircuit(c);
    view.select(null);
  },
  getCtx: () => ({ circuit, sim }),
  record: () => record(),
  toast: (m, k) => toast(m, k),
  changed: (rebuild) => {
    if (rebuild) view.setCircuit(circuit, { keepCamera: true });
    changed();
  },
  render: (st) => renderGuideCard(st),
  onDone: (name, helped) => lessons.bump('guide', !helped),
});
guideRef = guide;
function renderGuideCard(st) {
  const el = $('#guide-card');
  if (!st) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  const pct = Math.round((st.i / Math.max(1, st.n)) * 100);
  el.innerHTML = `<div class="gc-head"><b>${ICON.compass} ${esc(st.name)}</b><span class="muted">${st.done ? 'Bitti' : `Adım ${st.i + 1} / ${st.n}`}</span></div>
    <div class="gc-bar"><div style="width:${pct}%"></div></div>
    ${st.done ? '<p>Devreyi baştan sona kendin kurdun! Simülasyonu izleyebilir, Neden? panelinden parçaları inceleyebilirsin.</p>' : `<p class="gc-title">${esc(st.title)}</p><p>${mdInline(st.text)}</p>${st.why ? `<p class="gc-why">${ICON.bulb} ${esc(st.why)}</p>` : ''}`}
    <div class="gc-actions">${st.done ? '' : '<button type="button" class="small" data-gc="do" title="Bu adımı benim yerime yap">' + ICON.eye + ' Göster / yap</button>'}<button type="button" class="small" data-gc="stop">${st.done ? 'Kapat' : 'Rehberi bitir'}</button></div>`;
  el.querySelector('[data-gc="do"]')?.addEventListener('click', () => guide.doStep());
  el.querySelector('[data-gc="stop"]').addEventListener('click', () => guide.stop());
}
function mdInline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
}

// Fotoğraftan devre kur
function openPhotoWindow() {
  openPhoto({
    load: (c) => {
      record();
      loadCircuit(c);
      view.select(null);
    },
    toast: (m, k) => toast(m, k),
  });
}
$('#btn-photo').addEventListener('click', openPhotoWindow);

installTermPopovers(document);
setGlossaryHooks({
  openLesson: (id) => {
    openPanel('lessons');
    lessons.open(id);
  },
  onLookup: (id) => lessons.bump('lookup', id),
});
window.addEventListener('devre3b:achievement', (e) => {
  if (e.detail?.kind === 'fault') lessons.bump('fault');
});
const schematic = new SchematicView($('#viewport'), { onSelect: (sel) => view.select(sel) });

const library = renderLibrary($('#pane-lib'), {
  onAdd: (type) => {
    addPart(type);
    revealStage();
  },
});

// ------------------------------------------------------------------ form

const ROW_TYPES = {
  resistor: { name: 'Direnç', param: { kind: 'num', unit: 'Ω', def: 220 }, power: 0.25 },
  lamp: { name: 'Ampul', param: { kind: 'num', unit: 'Ω', def: 30 }, power: 3 },
  motor: { name: 'Motor', param: { kind: 'num', unit: 'Ω', def: 20 }, power: 5 },
  led: { name: 'LED', param: { kind: 'select', options: Object.entries(LED_COLORS).map(([k, v]) => [k, v.name]), def: 'red' } },
  diode: { name: 'Diyot' },
  zener: { name: 'Zener diyot', param: { kind: 'select', options: [3.3, 4.7, 5.1, 6.2, 9.1, 12].map((v) => [v, `${v} V`]), def: 5.1 } },
  capacitor: { name: 'Kondansatör', param: { kind: 'num', unit: 'µF', def: 100 } },
  electrolytic: { name: 'Elektrolitik kond.', param: { kind: 'num', unit: 'µF', def: 470 } },
  inductor: { name: 'Bobin', param: { kind: 'num', unit: 'mH', def: 10 } },
  fuse: { name: 'Sigorta', param: { kind: 'num', unit: 'A', def: 0.5 } },
  buzzer: { name: 'Buzzer' },
};

function paramHTML(type, value) {
  const d = ROW_TYPES[type];
  if (!d.param) return '<span class="r-param r-none">—</span>';
  if (d.param.kind === 'select') {
    return `<select class="r-param" aria-label="Değer">${d.param.options.map(([v, n]) => `<option value="${v}" ${String(v) === String(value ?? d.param.def) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  }
  return `<label class="r-num"><input class="r-param" type="number" min="0.000001" step="any" value="${value ?? d.param.def}" aria-label="Değer (${d.param.unit})" /><span>${d.param.unit}</span></label>`;
}

function addRow(row = { type: 'resistor', value: 220, power: 0.25, branch: 0 }) {
  const div = document.createElement('div');
  div.className = 'row';
  const draw = (type, value, power) => {
    const d = ROW_TYPES[type];
    div.innerHTML = `
      <select class="r-type" aria-label="Bileşen türü">
        ${Object.entries(ROW_TYPES).map(([k, v]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${v.name}</option>`).join('')}
      </select>
      ${paramHTML(type, value)}
      ${d.power ? `<label class="r-num"><input class="r-power" type="number" min="0.001" step="any" value="${power ?? d.power}" aria-label="Anma gücü (W)" /><span>W</span></label>` : '<span class="r-none"></span>'}
      <select class="r-branch" aria-label="Konum">
        <option value="0">Ana hat (seri)</option>
        ${[1, 2, 3, 4, 5].map((i) => `<option value="${i}" ${row.branch === i ? 'selected' : ''}>Paralel kol ${i}</option>`).join('')}
      </select>
      <button type="button" class="r-del icon" title="Satırı sil" aria-label="Satırı sil">${ICON.close}</button>`;
    div.querySelector('.r-type').addEventListener('change', (e) => {
      row.branch = parseInt(div.querySelector('.r-branch').value, 10);
      draw(e.target.value);
    });
    div.querySelector('.r-del').addEventListener('click', () => div.remove());
  };
  draw(row.type, row.value, row.power);
  $('#rows').appendChild(div);
  updateTopologyUI();
}

const topology = () => document.querySelector('input[name="topology"]:checked').value;

function updateTopologyUI() {
  const t = topology();
  document.body.dataset.topology = t;
  $('#topology-hint').textContent = {
    series: 'Tüm bileşenler tek bir yol üzerinde art arda bağlanır; aynı akım hepsinden geçer.',
    parallel: 'Her bileşen ayrı bir kolda; hepsinin uçlarındaki gerilim aynıdır.',
    mixed: 'Her bileşen için konum seçin: ana hat (seri) ya da bir paralel kol. Aynı kol numarası o kolda seri demektir.',
  }[t];
}

function readSpec() {
  const voltage = parseFloat($('#f-voltage').value);
  const internalR = parseFloat($('#f-internal').value) || 0;
  if (!(voltage > 0)) throw new Error('Gerilim 0’dan büyük olmalı.');
  if (internalR < 0) throw new Error('İç direnç negatif olamaz.');
  const t = topology();
  const rows = [...document.querySelectorAll('#rows .row')];
  const components = rows.map((r, i) => {
    const type = r.querySelector('.r-type').value;
    const d = ROW_TYPES[type];
    let value = null;
    if (d.param) {
      const raw = r.querySelector('.r-param').value;
      value = d.param.kind === 'num' || type === 'zener' ? parseFloat(raw) : raw;
      if (d.param.kind === 'num' && !(value > 0)) throw new Error(`${i + 1}. bileşenin değeri 0’dan büyük olmalı.`);
    }
    let ratedPower;
    if (d.power) {
      ratedPower = parseFloat(r.querySelector('.r-power').value);
      if (!(ratedPower > 0)) throw new Error(`${i + 1}. bileşenin anma gücü 0’dan büyük olmalı.`);
    }
    let branch = 0;
    if (t === 'parallel') branch = i + 1;
    else if (t === 'mixed') branch = parseInt(r.querySelector('.r-branch').value, 10);
    return { type, value, ratedPower, branch };
  });
  if (components.length === 0) throw new Error('En az bir bileşen ekleyin (aksi halde pil kısa devre olur).');
  if (components.length > 30) throw new Error('En fazla 30 bileşen eklenebilir.');
  return { voltage, internalR, hasSwitch: $('#f-switch').checked, components };
}

function generate(name) {
  $('#form-error').textContent = '';
  let spec;
  try {
    spec = readSpec();
  } catch (e) {
    $('#form-error').textContent = e.message;
    return;
  }
  record();
  const built = buildCircuit(spec);
  if (name) built.name = name;
  loadCircuit(built);
  setStatus('Devre oluşturuldu. Parçaları sürükleyebilir, anahtara iki kez tıklayabilirsiniz.');
}

function fillForm(f) {
  $('#f-voltage').value = f.voltage;
  $('#f-internal').value = f.internalR;
  document.querySelector(`input[name="topology"][value="${f.topology}"]`).checked = true;
  $('#f-switch').checked = f.hasSwitch;
  $('#rows').innerHTML = '';
  f.rows.forEach((r) => addRow({ ...r }));
}

$('#spec-form').addEventListener('submit', (e) => {
  e.preventDefault();
  generate();
});
$('#add-row').addEventListener('click', () => addRow());
document.querySelectorAll('input[name="topology"]').forEach((r) => r.addEventListener('change', updateTopologyUI));

// ------------------------------------------------------------------ projeler

function loadProject(p) {
  if (p.form) {
    fillForm(p.form);
    generate(p.name);
    setStatus(`“${p.name}” projesi yüklendi.`);
    return;
  }
  record();
  const built = p.build();
  built.name = p.name;
  loadCircuit(built, { tidy: true });
  setStatus(`“${p.name}” projesi yüklendi.`);
  if (p.robot) robotWorld.open({ track: p.robot.track, project: p.name });
}

const projectsPanel = initProjectsPanel($('#preset-list'), {
  projects: PROJECTS,
  onOpen: (p) => {
    loadProject(p);
    revealStage();
  },
  onGuide: (p) => {
    record();
    guide.start(p.name, () => {
      const c = p.build();
      tidyLayout(c);
      return c;
    });
    setStatus(`Rehberli kurulum: “${p.name}”. Sahnedeki işaretleri takip et.`);
    revealStage();
  },
  onLesson: (id) => {
    openPanel('lessons');
    lessons.open(id);
  },
  onReport: (name) => labReport.project(name),
  onQuestions: (id) => openQuestions(id),
  onSchool: (k) => (k === 'robot' ? robotWorld.open({ tab: 'ogren' }) : droneShop.open({ tab: k === 'mission' ? 'mission' : 'learn' })),
  thumb: (type) => partThumb(type),
  snapshot: () => {
    if (!circuit.components.length) {
      toast('Devre boş: önce bir şeyler kur.', 'bad');
      return null;
    }
    return { name: circuit.name || '', json: circuit.toJSON(), parts: circuit.components.filter((c) => !['breadboard', 'perfboard', 'stripboard', 'pcbkit', 'junction', 'note'].includes(c.type)).length };
  },
  loadJSON: (json, name) => {
    record();
    const c = Circuit.fromJSON(json);
    c.name = name;
    loadCircuit(c);
    setStatus(`“${name}” açıldı.`);
    revealStage();
  },
  toast: (m, k) => toast(m, k),
});
void projectsPanel;

// içerik paketi (masaüstü): PDF düğmelerinin tıklaması
wireContentButtons((m, k) => toast(m, k));
fillContentInfo(document.getElementById('content-info'));

// Elektrikçinin El Kitabı: sahada elektrik işleri (bölümler açılınca yüklenir)
const handbook = initHandbookPanel($('#pane-handbook'), { t, toast: (m, k) => toast(m, k), print: (h, n) => printPaper(h, n), save: (f) => saveBlob(f) });
const qbank = initQbankPanel($('#pane-qbank'), {
  t,
  toast: (m, k) => toast(m, k),
  lang: () => $('#lang').value,
  print: (html, name) => printPaper(html, name),
  openLesson: (id) => {
    openPanel('lessons');
    lessons.open(id);
  },
});
/** Soru Bankası'nda dersin sorularını aç */
function openQuestions(id) {
  const l = LESSONS.find((q) => q.id === id);
  if (!l) return;
  openPanel('qbank');
  qbank.openLevel(l.level, `${id}#1`);
}


// Tamir Atölyesi: arıza türleri, 3B tezgâhta tamir canlandırması; "Simülatörde dene" arızayı devrede gizler
const repair = initRepairPanel($('#pane-repair'), {
  t,
  toast: (m, k) => toast(m, k),
  trySim: (spec, f) => {
    const p = PROJECTS.find((q) => q.name === spec.preset);
    if (!p) return toast(t('Bu arızanın devresi bulunamadı.'), 'bad');
    record();
    const c = p.build();
    c.name = `${p.name} — ${t('arızalı')}`;
    if (!applyFault(c, spec)) return toast(t('Arıza oluşturulamadı.'), 'bad');
    loadCircuit(c, { tidy: true });
    setStatus(`${t(f.title)}: “${p.name}” ${t('devresinde gizli bir arıza var. Multimetreyle ölçerek bul.')}`);
    toast(`${t('Devrede gizli bir arıza var: ölçerek bul. İpucu:')} ${t(f.title)}`);
    revealStage();
  },
});

// Cihazlar nasıl çalışır?: günlük cihazların içindeki parçalar ve sadeleştirilmiş devreleri
const devices = initDevicesPanel($('#pane-devices'), {
  t,
  thumb: (type) => partThumb(type),
  onDatasheet: (type) => openDatasheet(type),
  onOpen: (d) => {
    record();
    const c = d.build();
    c.name = d.name;
    loadCircuit(c, { tidy: true });
    setStatus(`“${d.name}” devresi yüklendi: ${d.summary}`);
    revealStage();
  },
  onProject: (name) => {
    const p = PROJECTS.find((q) => q.name === name);
    if (!p) return;
    loadProject(p);
    revealStage();
  },
  toast: (m, k) => toast(m, k),
});

// ------------------------------------------------------------------ parça ekleme

/**
 * Yeni eklenen parçayı, gerçek kapladığı alana göre başka bir parçayla
 * çakışmayan en yakın boş yere taşır (hedef noktadan dışa doğru arar).
 */
function placeFree(comp, { gap = 0.8, onlyIfOverlap = false } = {}) {
  const own = view.footprint(comp.id);
  if (!own) return;
  const GAP = gap; // parçalar arasında bırakılan boşluk
  const rel = { x0: own.x0 - comp.pos.x - GAP, x1: own.x1 - comp.pos.x + GAP, z0: own.z0 - comp.pos.z - GAP, z1: own.z1 - comp.pos.z + GAP };
  const others = circuit.components
    .filter((c) => c !== comp && c.type !== 'junction' && c.type !== 'note')
    .map((c) => view.footprint(c.id))
    .filter(Boolean);
  if (!others.length) return;
  const free = (x, z) => others.every((o) => x + rel.x1 <= o.x0 || x + rel.x0 >= o.x1 || z + rel.z1 <= o.z0 || z + rel.z0 >= o.z1);
  const { x: cx, z: cz } = comp.pos;
  // sürükle-bırak: yalnız gerçekten üst üste binince (yakın durmak serbest)
  const touching = () => others.some((o) => Math.min(own.x1, o.x1) - Math.max(own.x0, o.x0) > 0.05 && Math.min(own.z1, o.z1) - Math.max(own.z0, o.z0) > 0.05);
  if (onlyIfOverlap ? !touching() : free(cx, cz)) return;
  // halka halka dışa doğru: önce sağ/sol (yan yana dizilsin), sonra yukarı/aşağı
  for (let r = 1; r <= 80; r++) {
    const cand = [];
    for (let i = -r; i <= r; i++) cand.push([i, -r], [i, r], [-r, i], [r, i]);
    cand.sort((a, b) => Math.hypot(a[0], a[1] * 1.3) - Math.hypot(b[0], b[1] * 1.3));
    for (const [dx, dz] of cand) {
      const x = cx + dx * 0.5;
      const z = cz + dz * 0.5;
      if (free(x, z)) {
        comp.pos = { x, z };
        view.rebuildComponent(comp.id);
        return;
      }
    }
  }
}

function addPart(type, pos, props = {}, rot = 0, { avoid = false } = {}) {
  pushRecent(type);
  record();
  const def = getPart(type);
  const auto = !pos || avoid;
  if (!pos) {
    const t = view.controls.target;
    pos = { x: Math.round(t.x * 2) / 2, z: Math.round(t.z * 2) / 2 };
  }
  const comp = circuit.addComponent(type, structuredClone(props), pos, rot);
  syncEmpty(false);
  view.rebuild();
  if (auto && pref('avoidOverlap')) placeFree(comp);
  changed();
  view.select({ kind: 'comp', id: comp.id });
  const hint = def.board
    ? 'Kartı seçip “Kodu düzenle” ile programlayabilirsin.'
    : def.breadboard
      ? 'Parçaları deliklere sürükleyerek tak; aynı sütundaki 5 delik birbirine bağlıdır.'
      : 'Bağlamak için “Kablo” aracını kullan ya da breadboard’a tak.';
  setStatus(`${comp.label} eklendi. ${hint}`);
}

// ------------------------------------------------------------------ analiz paneli

// ------------------------------------------------------------------ sağ sütun: kod kartı ve canlı ölçümler

/** Kod kartında gösterilecek kart: seçili kart, yoksa devredeki ilk kart */
function codeBoard() {
  const sel = view.selected?.kind === 'comp' ? circuit.getComponent(view.selected.id) : null;
  if (sel && getPart(sel.type).board) return sel;
  return circuit.components.find((c) => getPart(c.type).board) || null;
}
function renderCodeCard() {
  const card = $('#code-card');
  const b = codeBoard();
  card.hidden = !b;
  $('#code-empty').hidden = !!b;
  if (!b) return;
  const spec = getPart(b.type).spec;
  const py = spec.lang === 'py';
  $('#code-file').textContent = py ? 'main.py' : 'main.ino';
  const st = sim.states.get(b.id);
  const errLine = st?.error?.line || 0;
  const code = String(b.props.code || '');
  const key = `${b.id}|${code.length}|${code.slice(0, 64)}|${errLine}`;
  if (card.dataset.key === key) return;
  card.dataset.key = key;
  const n = code.split('\n').length;
  $('#code-gutter').innerHTML = Array.from({ length: n }, (_, i) => `<span class="${i + 1 === errLine ? 'err' : ''}">${i + 1}</span>`).join('\n');
  $('#code-src').innerHTML = highlight(code, py ? 'py' : 'c');
  $('#code-upload').hidden = !(b.type === 'uno' || b.type === 'nano');
}
$('#code-view').addEventListener('click', () => {
  const b = codeBoard();
  if (b) editCode(b);
});
$('#code-edit').addEventListener('click', () => {
  const b = codeBoard();
  if (b) editCode(b);
});
popup($('#code-more'), $('#code-menu'));
$('#code-upload').addEventListener('click', () => {
  $('#code-menu').hidden = true;
  const b = codeBoard();
  if (b) openUpload(b, { toast: (m, k) => toast(m, k) });
});
$('#code-reset').addEventListener('click', () => {
  $('#code-menu').hidden = true;
  $('#btn-reset').click();
});

const meter = new LiveMeter($('#meter-card'), { getPart, gpioTerminals, fmt, t });
// Veri analizi: kayıt, tarama, grafik, eğri uydurma
// Grafik yazdırma: her ekrandaki grafik aynı pencereye gelir (yazıcı, PDF, PNG, SVG, Word)
const loadPrint = lazy(() =>
  Promise.all([import('./ui/chart-print.js'), import('./ui/chart-sources.js'), import('./pcb/gerber.js')]).then(([P, src, { fileBase }]) => ({
    src,
    figureSvg: P.figureSvg,
    win: new P.ChartPrint($('#print-modal'), { save: (o) => saveBlob(o), toast: (m, k) => toast(m, k), t, lang: () => $('#lang').value, fileBase }),
  })),
);
/** @param job { title?, charts } ya da kaynak işlevlerini alıp onu döndüren işlev */
async function printCharts(job) {
  const p = await loadPrint();
  const j = typeof job === 'function' ? job(p.src, p) : job;
  p.win.open({ ...j, title: j.title || circuit.name || 'Arcyra' });
}
document.addEventListener('click', (e) => {
  const fig = e.target.closest?.('figure.ls-fig .fig-print')?.closest('figure');
  const svg = fig?.querySelector('svg');
  if (!svg) return;
  const cap = fig.querySelector('figcaption')?.textContent.trim() || svg.getAttribute('aria-label') || '';
  const head = fig.closest('.modal-card, .ls-page, section, article')?.querySelector('h1, h2, h3')?.textContent.trim();
  void printCharts((_, p) => ({ title: head || t('Grafik'), charts: [{ kind: 'svg', title: cap, svg: p.figureSvg(svg) }] }));
});
// Laboratuvar raporu: föyden doldurulan ölçüm tablosu, şekiller ve sorular (PDF / Word)
const loadLab = lazy(() =>
  Promise.all([import('./ui/lab-report.js'), loadPrint(), import('./ui/chart-print.js'), import('./pcb/gerber.js')]).then(([{ LabReport }, { src }, { renderChart }, { fileBase }]) => {
    const draw = (charts) => charts.map((c) => ({ svg: renderChart(c, { grid: true }, 860, 320, t), caption: c.title || '' }));
    const first = (type) => selectedOf(type) || circuit.components.find((c) => c.type === type);
    return new LabReport($('#lab-modal'), {
      ctx: () => ({ circuit, sim }),
      openProject: (p) => {
        loadProject(p);
        revealStage();
      },
      openLesson: (id) => {
        const l = LESSONS.find((q) => q.id === id);
        record();
        loadCircuit(l.setup(), { tidy: true });
        revealStage();
      },
      figures: () => [
        { icon: ICON.schematic, name: 'Şema', get: () => (circuit.components.length ? [{ svg: schematicSVG(), caption: `${circuit.name || ''} ${t('devre şeması')}`.trim() }] : []) },
        { icon: ICON.sine, name: 'Osiloskop', get: () => { const sc = first('scope'); return sc ? draw(src.scopeCharts(sc, sim.states.get(sc.id), t)) : []; } },
        { icon: ICON.pulse, name: 'Canlı Ölçümler', get: () => draw(src.meterCharts([...meter.buf], meter.list?.find((c) => c.id === meter.channel)?.label || t('Canlı Ölçümler'), t)) },
        { icon: '💬', name: 'Seri grafik', get: () => draw(src.serialCharts(sim.states.get(selectedBoard()?.id)?.serial || [], t)) },
        { icon: ICON.camera, name: '3B görüntü', get: () => (circuit.components.length ? [scenePhoto()] : []) },
      ],
      print: (html, name) => printPaper(html, name),
      save: (o) => saveBlob(o),
      toast: (m, k) => toast(m, k),
      t,
      lang: () => $('#lang').value,
      fileBase,
    });
  }),
);
const labReport = { project: (name) => loadLab().then((l) => l.openProject(name)), lesson: (id) => loadLab().then((l) => l.openLesson(id)) };
/** Sahnenin beyaz zeminli, küçültülmüş fotoğrafı (rapor kaydı şişmesin diye en çok 800 px) */
function scenePhoto() {
  view.screenshot();
  const src = view.renderer.domElement;
  const k = Math.min(1, 800 / src.width);
  const cv = document.createElement('canvas');
  cv.width = Math.round(src.width * k);
  cv.height = Math.round(src.height * k);
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  return { png: cv.toDataURL('image/png').split(',')[1], w: cv.width, h: cv.height, caption: `${circuit.name || ''} ${t('3B görünüm')}`.trim() };
}
var dataLab = new DataLab($('#data-modal'), {
  ctx: () => ({ circuit, sim }),
  getPart,
  gpioTerminals,
  changed: () => sim.changed(),
  save: (o) => saveBlob(o),
  toast: (m, k) => toast(m, k),
  isRunning: () => running,
  t,
  print: (job) => printCharts(job),
});
// Mühendislik analizi: çalışma noktası, AC, geçici hal, tolerans, zorlanma, ERC, SPICE karşılaştırması, rapor
const loadEng = lazy(() =>
  import('./ui/eng-lab.js').then(
    ({ EngLab }) =>
      new EngLab($('#eng-modal'), {
        ctx: () => ({ circuit, sim }),
        save: (o) => saveBlob(o),
        toast: (m, k) => toast(m, k),
        t,
        lang: () => $('#lang').value,
        schematicSvg: () => schematicSVG(),
        bom: () => bomRows(),
        print: (html, name) => printDocument(html, name),
        printCharts: (job) => printCharts(job),
        select: (id) => view.select({ kind: 'comp', id }),
      }),
  ),
);
var engLab = { open: (tab) => loadEng().then((e) => e.open(tab)) };
// PCB tasarımı: yerleşim, otomatik yönlendirme, DRC, Gerber
const loadPcb = lazy(() =>
  import('./ui/pcb-editor.js').then(
    ({ PcbEditor }) =>
      new PcbEditor($('#pcb-modal'), {
        getCircuit: () => circuit,
        record: () => record(),
        save: (o) => saveBlob(o),
        kicad: () => exportKicad(),
        toast: (m, k) => toast(m, k),
        t,
      }),
  ),
);
var pcbEditor = { open: () => loadPcb().then((e) => e.open()) };
// Robot dünyası: motorlar tekerlekleri, sensörler pisti görür (ayrı 3B sahne, ilk açılışta yüklenir)
var robotWin = null;
const loadRobot = lazy(() =>
  import('./ui/robot-world.js').then(({ RobotWindow }) => {
    robotWin = new RobotWindow($('#robot-modal'), {
      getCircuit: () => circuit,
      getSim: () => sim,
      isRunning: () => running,
      toggleRun: () => $('#btn-run').click(),
      resetSim: () => $('#btn-reset').click(),
      occlude: (on) => occlude('robot', on),
      toast: (m, k) => toast(m, k),
      save: (o) => saveBlob(o),
      print: (job) => printCharts(job),
      record: () => record(),
      loadCode: (c, code) => loadBoardCode(c, code),
      enterSchool,
      leaveSchool,
    });
    return robotWin;
  }),
);
var robotWorld = { open: (o) => loadRobot().then((w) => w.open(o)) };
/** Robot okulu kendi robotuyla çalışır: kullanıcının devresi (ve Drive bağlantısı) saklanır, çıkışta geri gelir. */
var beforeSchool = null;
function enterSchool(c) {
  beforeSchool ||= { circuit, link: cloud?.link, running };
  c.school = true;
  running = false;
  loadCircuit(c);
  updateRunButton();
}
function leaveSchool() {
  const b = beforeSchool;
  if (!b) return;
  beforeSchool = null;
  loadCircuit(b.circuit);
  if (b.link) cloud?.setLink(b.link);
  running = b.running;
  updateRunButton();
}
// Drone atölyesi: tasarım hesapları, 3B uçuş, PID ayarı, kodla görev (ayrı 3B sahne, ilk açılışta yüklenir)
const loadDrone = lazy(() =>
  import('./ui/drone-workshop.js').then(
    ({ DroneWorkshop }) =>
      new DroneWorkshop($('#drone-modal'), {
        occlude: (on) => occlude('drone', on),
        toast: (m, k) => toast(m, k),
        save: (o) => saveBlob(o),
        print: (job) => printCharts(job),
      }),
  ),
);
var droneShop = { open: (o) => loadDrone().then((w) => w.open(o)) };
// Yapay zekâ asistanı (Claude): devreyi görür, açıklar, araçlarla düzeltir; ilk açılışta yüklenir
let aiPanel = null;
const loadAssistant = lazy(() =>
  Promise.all([import('./ui/assistant.js'), import('./assistant/context.js'), import('./assistant/drone.js')]).then(([{ AssistantPanel }, { summarizeCircuit }, { droneSummary }]) => {
    const summary = () => {
      const sel = view.selected?.kind === 'comp' ? circuit.getComponent(view.selected.id)?.label : null;
      const txt = summarizeCircuit(circuit, sim, { hazards: sim.result ? analyzeSafety(circuit, sim) : [], selected: sel });
      const ds = globalThis.__droneShop;
      return ds && droneSummary ? `${txt}\n\n${droneSummary(ds.sel, ds.lessonStats())}` : txt;
    };
    aiPanel = new AssistantPanel($('#ai-panel'), {
      app: {
        get circuit() {
          return circuit;
        },
        record: () => record(),
        changed: () => changed(),
        load: (c) => loadCircuit(c, { tidy: true }),
        loadCode: (c, code) => loadBoardCode(c, code),
        run: (secs) => runSimFor(secs).then(summary),
        select: (ids) => view.select(ids.length === 1 ? { kind: 'comp', id: ids[0] } : { kind: 'multi', ids }),
        summary,
        droneDesign: () => (globalThis.__droneShop ? { ...globalThis.__droneShop.sel } : null),
        setDrone: (sel) =>
          loadDrone().then((w) => {
            w.applyState({ sel });
            w.open({ tab: 'design' });
          }),
      },
      summary,
      lang: () => lang(),
      undo: () => undo(),
      toast: (m, k) => toast(m, k),
      onShow: () => {
        setInfoTab('ai');
        androidUI?.setSide('meas');
        mobileUI.openInfo?.();
      },
      onHide: () => {
        if (infoTab === 'ai') setInfoTab('code');
      },
    });
    return aiPanel;
  }),
);
const assistant = {
  open: (prompt) => loadAssistant().then((p) => p.open(prompt)),
  toggle: () => (aiPanel && !aiPanel.el.hidden ? aiPanel.close() : assistant.open()),
};
/** Simülasyonu (durdurulmuş olsa da) secs saniye ilerlet; arayüz donmasın diye parça parça. */
async function runSimFor(secs) {
  const end = sim.time + secs;
  const t0 = performance.now();
  while (sim.time < end - 1e-9 && performance.now() - t0 < 20000) {
    const s0 = sim.time;
    sim.advance(Math.min(0.05, end - sim.time));
    if (sim.time <= s0) break;
    if (performance.now() - t0 > 30) await new Promise((r) => setTimeout(r, 0));
  }
  view.setResult(sim.result, sim.states);
  refreshUI();
}
function renderMeter() {
  meter.sync(circuit, sim, view.selected?.kind === 'comp' ? view.selected.id : null);
  meter.draw();
}

// ------------------------------------------------------------------ dar ekran: sağ sütun sekmeleri

const INFO_TABS = [
  ['code', 'Kod', ['code-card', 'code-empty']],
  ['meter', 'Ölçüm', ['meter-card']],
  ['props', 'Özellikler', ['safety-panel', 'props', 'debug-panel', 'la-panel', 'scope-panel', 'board-panel', 'net-panel']],
  ['analysis', 'Analiz', ['analysis', 'bom']],
  ['ai', 'Asistan', ['ai-panel']],
];
let infoTab = 'code';
let infoPicked = false; // kullanıcı sekmeyi kendisi seçti
{
  const nav = document.createElement('nav');
  nav.id = 'info-tabs';
  nav.setAttribute('role', 'tablist');
  nav.innerHTML = INFO_TABS.map(([id, label]) => `<button type="button" role="tab" data-itab="${id}">${t(label)}</button>`).join('');
  $('#info').prepend(nav);
  nav.addEventListener('click', (e) => {
    const b = e.target.closest('[data-itab]');
    if (b?.dataset.itab === 'ai') assistant.open();
    else if (b) {
      infoPicked = true;
      setInfoTab(b.dataset.itab);
    }
  });
}
function setInfoTab(id) {
  infoTab = id;
  for (const [tid, , secs] of INFO_TABS) for (const sid of secs) document.getElementById(sid)?.classList.toggle('tab-hidden', tid !== id);
  document.querySelectorAll('#info-tabs [data-itab]').forEach((b) => b.classList.toggle('on', b.dataset.itab === id));
}
setInfoTab(infoTab);

// ------------------------------------------------------------------ alt "Parça ekle" şeridi

const strip = initPartsStrip($('#strip'), {
  parts: allParts().filter((p) => !p.hidden && p.type !== 'junction'),
  nameOf: (p) => partName(p).replace(/\s*\([^)]*\)\s*$/, ''),
  onAdd: (type) => {
    addPart(type);
    revealStage();
  },
  thumb: partThumb,
});

// ------------------------------------------------------------------ Google hesabı ve Drive

const cloudIo = cloudAdapters();
const account = createAccount(cloudIo);
const cloudFileText = () => JSON.stringify({ app: 'devre-3b', version: 2, circuit: circuit.toJSON() }, null, 2);
cloud = new CloudPanel({
  account,
  t,
  toast: (m, k) => toast(m, k),
  openUrl: cloudIo.openUrl,
  getText: cloudFileText,
  getName: () => circuit.name || '',
  isEmpty: () => !circuit.components.length,
  load: (text, name) => {
    const loaded = parseCircuitFile(text);
    if (name) loaded.name = name;
    record();
    loadCircuit(loaded);
  },
  onState: (b) => {
    const el = $('#cloud-badge');
    el.hidden = !b;
    if (b) {
      el.className = `cloud-badge ${b.kind}`;
      el.title = b.text;
    }
  },
});
account.init().catch(() => {});

// ------------------------------------------------------------------ stüdyo arayüzü: proje menüsü, kip, araçlar, görünüm, ayarlar

/** Açılır pencereler: dışarı tıklayınca / Esc ile kapanır */
function popup(btn, pop) {
  const close = () => {
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = pop.hidden;
    document.querySelectorAll('.pop:not([hidden])').forEach((p) => (p.hidden = true));
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });
  pop.addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', close);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pop.hidden) close();
  });
  return close;
}
const closeProj = popup($('#btn-project'), $('#proj-menu'));
popup($('#btn-settings'), $('#settings-pop'));
$('#proj-menu').addEventListener('click', (e) => {
  if (e.target.closest('button')) closeProj();
});
$('#btn-open').addEventListener('click', openCircuit);
$('#btn-cloud').addEventListener('click', () => cloud.open());
$('#btn-save').addEventListener('click', saveCircuit);
$('#btn-save2').addEventListener('click', saveCircuit);
$('#btn-rename').addEventListener('click', () => {
  const n = prompt(t('Devrenin adı'), circuit.name || '');
  if (n == null) return;
  circuit.name = n.trim().slice(0, 60);
  $('#proj-name').textContent = circuit.name || t('Adsız devre');
});
$('#btn-goto-projects').addEventListener('click', () => openPanel('presets'));
$('#btn-photo2').addEventListener('click', () => $('#btn-photo').click());

// Düzenle / Simüle Et
document.querySelectorAll('#simmode button').forEach((b) =>
  b.addEventListener('click', () => {
    const run = b.dataset.sim === 'run';
    if (run !== running) $('#btn-run').click();
    if (!run) setMode('select');
    setStatus(run ? t('Simülasyon çalışıyor: butonlara bas, anahtarları değiştir, ölç.') : t('Düzenleme: simülasyon durdu; parçaları rahatça yerleştir ve bağla.'));
  }),
);

// ray araçları
$('#tool-rotate').addEventListener('click', () => rotateSelected());
$('#tool-delete').addEventListener('click', () => deleteSelected());
$('#tool-note').addEventListener('click', () => addPart('note'));

// sahne görünüm düğmeleri
$('#btn-3d').addEventListener('click', () => {
  if (schematic.visible) toggleSchematic();
});
$('#btn-focus').addEventListener('click', () => view.focusSelected());
$('#btn-zoomin').addEventListener('click', () => view.zoomBy(0.8));
$('#btn-zoomout').addEventListener('click', () => view.zoomBy(1.25));
$('#btn-full').addEventListener('click', () => {
  const st = $('#stage');
  if (document.fullscreenElement) document.exitFullscreen?.();
  else st.requestFullscreen?.().catch(() => {});
});

// yardım penceresi: fare, dokunma ve klavye kısayolları
{
  $('#help-body').innerHTML = helpHTML(t, matchMedia('(pointer: coarse)').matches || document.documentElement.classList.contains('md3'));
  const m = $('#help-modal');
  $('#btn-help').addEventListener('click', () => (m.hidden = false));
  m.querySelector('.ds-close').addEventListener('click', () => (m.hidden = true));
  m.addEventListener('click', (e) => {
    if (e.target === m) m.hidden = true;
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !m.hidden) m.hidden = true;
  });
}

// ------------------------------------------------------------------ telefon sensörleri

const SENSOR_STATE_TEXT = { starting: 'izin isteniyor…', on: 'bağlı', denied: 'izin yok', error: 'kullanılamıyor', off: 'kapalı' };
const sensors = new PhoneSensors({
  getCircuit: () => circuit,
  touchHost: $('#stage'),
  onChange(comps) {
    sim.needSolve = true;
    const sel = view.selected?.kind === 'comp' ? view.selected.id : null;
    for (const c of comps) if (c.id === sel) syncFields(c);
  },
  onStatus(src, state, msg) {
    if (state === 'denied' || state === 'error') toast(`${t(SOURCE_INFO[src].name)}: ${t(msg || SENSOR_STATE_TEXT[state])}`, 'bad');
    const c = view.selected?.kind === 'comp' ? circuit.getComponent(view.selected.id) : null;
    if (c && SENSOR_BINDINGS[c.type]?.source === src) renderProps();
    renderSensorTools();
  },
});

/** Seçili parçanın panelindeki değerleri, sensörden gelen yeni değerlerle eşitle (paneli yeniden kurmadan) */
function syncFields(c) {
  const body = $('#props-body');
  const schema = (getPart(c.type).schema || []).filter((f) => !f.when || f.when(c));
  schema.forEach((f, i) => {
    const v = c.props[f.key];
    if (f.kind === 'range') {
      const rv = body.querySelector(`.rv[data-i="${i}"]`);
      if (rv) rv.textContent = `${v} ${f.unit || ''}`;
      const sl = body.querySelector(`input[type=range][data-i="${i}"]`);
      if (sl && document.activeElement !== sl) sl.value = v;
    } else if (f.kind === 'number') {
      const inp = body.querySelector(`input[type=number][data-i="${i}"]`);
      if (inp && document.activeElement !== inp) inp.value = v;
    } else if (f.kind === 'toggle') {
      const b = body.querySelector(`button[data-toggle][data-i="${i}"]`);
      if (b) b.textContent = v ? f.on : f.off;
    }
  });
}

function sensorHTML(c) {
  const b = SENSOR_BINDINGS[c.type];
  if (!b) return '';
  const on = sensors.isBound(c.id);
  const st = sensors.state[b.source];
  const avail = sourceAvailable(b.source);
  const note = on ? `<span class="muted">${t(SENSOR_STATE_TEXT[st] || '')}</span>` : avail ? '' : `<span class="muted">${t('bu cihazda olmayabilir')}</span>`;
  return `<div class="sensor-bind ${on ? 'on' : ''}"><button type="button" class="small wide sensor-btn">${on ? ICON.close : ICON.phone} ${on ? t('Telefon sensörünü bırak') : `${t('Telefonun sensörünü kullan')}: ${t(b.label)}`}</button>${note}</div>`;
}

function bindSensor(body, c) {
  const btn = body.querySelector('.sensor-btn');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    if (sensors.isBound(c.id)) sensors.unbind(c.id);
    else {
      record();
      await sensors.bind(c);
    }
    renderProps();
    renderSensorTools();
  });
}

// Araçlar sekmesi: tüm kaynaklar, canlı değerler
const sensorBox = document.createElement('section');
sensorBox.className = 'sensor-tools';
$('#pane-tools').append(sensorBox);
function renderSensorTools() {
  const bound = [...sensors.bound.entries()];
  const rows = Object.entries(SOURCE_INFO)
    .map(([src, info]) => {
      const parts = bound.filter(([, ty]) => SENSOR_BINDINGS[ty].source === src).map(([id]) => circuit.getComponent(id)?.label).filter(Boolean);
      const st = sensors.state[src] || 'off';
      const avail = sourceAvailable(src);
      return `<div class="st-row ${st}"><span class="st-ico">${ICON[info.icon] || ''}</span><span class="st-name">${t(info.name)}${avail ? '' : ` <span class="muted">· ${t('yok')}</span>`}</span><span class="st-val mono">${st === 'on' ? esc(formatSourceValue(src, sensors.values[src])) : t(SENSOR_STATE_TEXT[st])}</span><span class="st-parts muted">${parts.join(', ')}</span></div>`;
    })
    .join('');
  const html = `<h3>${ICON.phone} ${t('Telefon sensörleri')}</h3><p class="hint">${t('Bir sensör parçasını seç (MPU6050, LDR, ses sensörü, joystick, eğim, dokunmatik, SW-420, pusula, GPS) ve “Telefonun sensörünü kullan”a bas. Kamera görüntüsü ve ses kaydedilmez, yalnız ortalama parlaklık ve ses düzeyi okunur; konum cihazdan çıkmaz.')}</p><div class="st-list">${rows}</div>`;
  if (sensorBox.dataset.html !== html) {
    sensorBox.innerHTML = html;
    sensorBox.dataset.html = html;
  }
}
setInterval(() => {
  if (!document.hidden && !$('#pane-tools').hidden) renderSensorTools();
}, 400);
renderSensorTools();

// ------------------------------------------------------------------ görüntü kalitesi

function qualityText() {
  const cur = t(QUALITY[view.quality].label);
  return view.qualityMode === AUTO ? `${t('Otomatik')} (${cur})` : cur;
}
function setQuality(q) {
  view.setQuality(q);
  saveQuality(view.qualityMode);
  $('#quality').value = view.qualityMode;
}
$('#quality').value = view.qualityMode;
$('#quality').addEventListener('change', (e) => {
  setQuality(e.target.value);
  setStatus(`${t('Görüntü kalitesi')}: ${qualityText()}`);
});

// ------------------------------------------------------------------ güvenlik modu

const SAFETY_KEY = 'devre3b.safety';
let safetyOn = true;
try {
  safetyOn = localStorage.getItem(SAFETY_KEY) !== '0';
} catch {
  /* depolama yok */
}
$('#t-safety').checked = safetyOn;
$('#t-safety').addEventListener('change', (e) => {
  safetyOn = e.target.checked;
  try {
    localStorage.setItem(SAFETY_KEY, safetyOn ? '1' : '0');
  } catch {
    /* depolama yok */
  }
  setStatus(safetyOn ? t('Güvenlik modu açık: gerçek hayattaki tehlikeler uyarılır.') : t('Güvenlik modu kapalı.'));
  refreshUI();
});
// parça toleransları: devrenin kendi ayarı (circuit.settings, devreyle kaydedilir; geri alınabilir)
$('#t-tol').addEventListener('change', (e) => {
  record();
  circuit.settings.tolerances = e.target.checked;
  changed();
  setStatus(e.target.checked ? t('Parça toleransları açık: direnç ve kondansatörler tolerans içinde sapıyor.') : t('Parça toleransları kapalı: ideal değerler.'));
});
const seenDanger = new Set();
const SAFETY_ICON = { danger: ICON.warn, warn: ICON.warn, info: ICON.info };
const SAFETY_LEVEL = { danger: 'Tehlike', warn: 'Dikkat', info: 'Bilgi' };

function renderSafety() {
  const panel = $('#safety-panel');
  const hazards = safetyOn && sim.result ? analyzeSafety(circuit, sim) : [];
  view.hazards = safetyOn ? hazardLevels(hazards) : null;
  const serious = hazards.filter((h) => h.level !== 'info').length;
  const tab = document.getElementById('tab-info');
  if (tab) tab.dataset.count = serious ? String(serious) : '';
  panel.hidden = hazards.length === 0;
  // yeni bir ciddi tehlike: bir kez bildir
  for (const h of hazards) {
    if (h.level === 'danger' && !seenDanger.has(h.key)) {
      seenDanger.add(h.key);
      toast(`⛔ ${h.title}`, 'bad');
    }
  }
  const html = hazards
    .map(
      (h) => `<div class="haz ${h.level}" data-id="${esc(h.compId || '')}" role="button" tabindex="0">
      <div class="haz-head"><span class="haz-ico">${SAFETY_ICON[h.level]}</span><span class="haz-lv">${t(SAFETY_LEVEL[h.level])}</span><b>${esc(h.title)}</b></div>${
        isDamaged(circuit.getComponent(h.compId)) ? `<button type="button" class="primary small wide haz-fix" data-repair="${esc(h.compId)}">${ICON.wrench} ${esc(t(repairLabel(circuit.getComponent(h.compId))))}</button>` : ''
      }
      <p><span class="muted">${t('Gerçekte')}:</span> ${esc(h.risk)}</p>
      <p><span class="muted">${t('Önlem')}:</span> ${esc(h.fix)}</p></div>`,
    )
    .join('');
  const body = $('#safety-body');
  if (body.dataset.html !== html) {
    body.innerHTML = html;
    body.dataset.html = html;
  }
}
$('#safety-body').addEventListener('click', (e) => {
  const rep = e.target.closest('[data-repair]')?.dataset.repair;
  if (rep) return repairComp(circuit.getComponent(rep));
  const id = e.target.closest('.haz')?.dataset.id;
  if (id && circuit.getComponent(id)) view.select({ kind: 'comp', id });
});

function renderAnalysis() {
  const res = sim.result;
  const body = $('#analysis-body');
  if (!res || circuit.components.length === 0) {
    body.className = 'muted';
    body.textContent = 'Devre kurulduğunda hesaplamalar burada görünür.';
    return;
  }
  body.className = '';
  const s = res.summary;
  const warn = [...new Set(res.warnings)].map((w) => `<div class="warn">${ICON.warn} ${esc(w)}</div>`).join('');
  const rows = circuit.components
    .filter((c) => c.type !== 'junction' && !getPart(c.type).breadboard && c.type !== 'ground')
    .map((c) => {
      const def = getPart(c.type);
      const r = res.comp.get(c.id) || { V: 0, I: 0, P: 0 };
      const st = statusTag(c, r);
      const sel = view.selected?.kind === 'comp' && view.selected.id === c.id ? ' class="sel"' : '';
      const I = def.source ? r.output ?? 0 : r.I;
      return `<tr data-id="${c.id}"${sel}><td><b>${c.label}</b></td><td>${esc(componentValueText(c))}</td><td>${def.board ? '' : fmt(Math.abs(r.V), 'V')}</td><td>${fmt(Math.abs(I), 'A')}</td><td>${fmt(Math.abs(r.P), 'W')}</td><td>${st}</td></tr>`;
    })
    .join('');
  const html = `${warn}${
    s
      ? `<div class="stats">
      <div><span>Kaynak (${esc(s.source)})</span><b>${fmt(s.voltage, 'V')}</b></div>
      <div><span>Toplam akım</span><b>${fmt(Math.abs(s.current), 'A')}</b></div>
      <div><span>Eşdeğer direnç</span><b>${Number.isFinite(s.Req) && s.Req > 0 ? fmt(s.Req, 'Ω') : '∞ (açık)'}</b></div>
      <div><span>Toplam güç</span><b>${fmt(s.power, 'W')}</b></div></div>`
      : ''
  }
    <table class="tbl"><thead><tr><th>Ad</th><th>Değer</th><th>V</th><th>I</th><th>P</th><th></th></tr></thead><tbody>${rows}</tbody></table>
    <p class="hint">Düğüm gerilimi yöntemi (Ohm + Kirchhoff), doğrusal olmayan parçalar için Newton-Raphson, kondansatör/bobin için zaman adımlı çözüm. Akım yönü geleneksel yöndür (+ → −).</p>`;
  if (body.dataset.html !== html) {
    body.innerHTML = html;
    body.dataset.html = html;
    body.querySelectorAll('tr[data-id]').forEach((tr) => tr.addEventListener('click', () => view.select({ kind: 'comp', id: tr.dataset.id })));
  }
}

function statusTag(c, r) {
  if (c.props.burned) return '<span class="tag bad">yandı</span>';
  if (c.props.blown) return `<span class="tag bad">${c.type === 'fuse' ? 'attı' : 'patladı'}</span>`;
  switch (c.type) {
    case 'lamp':
      return r.P > 0.01 ? `<span class="tag ok">%${Math.round(Math.min(160, (r.P / c.props.ratedPower) * 100))}</span>` : '<span class="tag">sönük</span>';
    case 'led':
      return r.brightness > 0.02 ? `<span class="tag ok">%${Math.round(Math.min(160, r.brightness * 100))}</span>` : '<span class="tag">sönük</span>';
    case 'switch':
      return c.props.closed ? '<span class="tag ok">kapalı</span>' : '<span class="tag">açık</span>';
    case 'button':
    case 'bigbutton':
      return c.props.pressed ? '<span class="tag ok">basılı</span>' : '<span class="tag">bırakıldı</span>';
    case 'relay':
      return r.on ? '<span class="tag ok">çekti</span>' : '<span class="tag">bıraktı</span>';
    case 'npn':
    case 'pnp':
      return `<span class="tag">${r.region}</span>`;
    case 'buzzer':
      return r.sounding ? '<span class="tag ok">ötüyor</span>' : '';
    case 'electrolytic':
    case 'capacitor':
      return `<span class="tag">${fmt(r.V, 'V')}</span>`;
    default:
      if (getPart(c.type).board) {
        const st = sim.states.get(c.id);
        return st?.error ? '<span class="tag bad">hata</span>' : c.props.running ? '<span class="tag ok">çalışıyor</span>' : '<span class="tag">durdu</span>';
      }
      if ((c.type === 'resistor' || c.type === 'motor') && r.P > c.props.ratedPower) return '<span class="tag bad">sıcak</span>';
      return '';
  }
}

// ------------------------------------------------------------------ özellik paneli (şemadan)

/** Yanmış / atmış parça (LED, direnç, sigorta, ampul…) */
function isDamaged(c) {
  return !!(c && (c.props.burned || c.props.blown));
}
/** Parçanın kendi onarım etiketi ("Sigortayı değiştir"…) ya da genel etiket */
function repairLabel(c) {
  return (getPart(c.type).schema || []).find((f) => f.action === 'repair')?.label || 'Yenisiyle değiştir';
}
/** Zarar gören parçayı yenisiyle değiştir (geri alınabilir) */
function repairComp(c) {
  if (!isDamaged(c)) return;
  record();
  c.props.burned = false;
  c.props.blown = false;
  toast(`${c.label} yenisiyle değiştirildi.`);
  changed();
}

function renderProps() {
  const body = $('#props-body');
  const sel = view.selected;
  if (!sel) {
    body.className = 'muted';
    body.textContent = 'Bir parçaya ya da kabloya tıklayın.';
    return;
  }
  body.className = '';
  if (sel.kind === 'wire') return renderWireProps(body, sel.id);
  if (sel.kind === 'multi') return renderMultiProps(body, sel.ids);
  const c = circuit.getComponent(sel.id);
  if (!c) return view.select(null);
  const def = getPart(c.type);
  const r = sim.result?.comp.get(c.id) || { V: 0, I: 0, P: 0 };
  const fields = (def.schema || []).filter((f) => !f.when || f.when(c)).map((f, i) => (f.action === 'repair' ? '' : fieldHTML(f, c, i))).join(''); // onarım düğmesi en üstte
  const I = def.source ? r.output ?? 0 : r.I;
  const showReadings = !def.breadboard && c.type !== 'junction' && c.type !== 'ground' && c.type !== 'note';
  body.innerHTML = `
    <div class="ptitle"><span class="pico lib-ico">${partGlyph(def)}</span><b>${c.label}</b><span>${esc(def.name)}</span></div>
    ${isDamaged(c) ? `<button type="button" class="primary small wide" data-generic-repair="1">${ICON.wrench} ${esc(repairLabel(c))}</button>` : ''}
    ${def.desc ? `<p class="hint desc">${esc(def.desc)}</p>` : ''}
    ${c.type !== 'junction' ? '<button type="button" class="small ds-open" data-ds="1">' + ICON.file + ' Teknik bilgi kartı</button>' : ''}
    ${
      showReadings
        ? `<div class="readings">
      <div><span>${def.board ? 'Besleme' : 'Gerilim'}</span><b>${fmt(Math.abs(r.V), 'V')}</b></div>
      <div><span>Akım</span><b>${fmt(Math.abs(I), 'A')}</b></div>
      <div><span>Güç</span><b>${fmt(Math.abs(r.P), 'W')}</b></div></div>`
        : ''
    }
    ${c.type !== 'ground' && c.type !== 'note' && !def.breadboard ? `<details class="why" ${whyOpen ? 'open' : ''}><summary>Neden? <span class="muted">— canlı formüller</span></summary><div id="why-body">${explainHTML(c, { circuit, sim }, wireEndLabel)}</div></details>` : ''}
    ${c.type === 'multimeter' || c.type === 'logicprobe' ? '<div class="big-reading" id="big-read">—</div>' : ''}
    ${c.type === 'battery' && c.props.realistic ? `<div class="big-reading" id="soc-read">${ICON.bolt} %${Math.round((c.props.soc ?? 1) * 100)}</div>` : ''}
    <div class="pfields">${fields}</div>
    ${sensorHTML(c)}
    ${modulePanelHTML(c)}
    <div class="actions">
      ${c.type !== 'junction' ? '<button id="p-rot" title="R">' + ICON.rotate + ' Döndür</button>' : ''}
      <button id="p-del" class="danger" title="Del">Sil</button>
    </div>`;
  bindFields(body, c, def);
  bindWhy(body);
  body.querySelector('[data-ds]')?.addEventListener('click', () => openDatasheet(c.type, c));
  $('#p-rot')?.addEventListener('click', rotateSelected);
  body.querySelector('[data-generic-repair]')?.addEventListener('click', () => repairComp(c));
  bindModulePanel(body, c);
  bindSensor(body, c);
  $('#p-del').addEventListener('click', deleteSelected);
}

// "Neden?" bölümü: açık/kapalı durumu hatırlanır, ders bağlantısı ilgili dersi açar
let whyOpen = true;
let whyAt = 0;
function wireEndLabel(w) {
  return `${view.termName(w.a)} → ${view.termName(w.b)}`;
}
function bindWhy(body) {
  const d = body.querySelector('details.why');
  if (!d) return;
  d.addEventListener('toggle', () => (whyOpen = d.open));
  d.addEventListener('click', (e) => {
    const b = e.target.closest('[data-lesson]');
    if (!b) return;
    openPanel('lessons');
    lessons.open(b.dataset.lesson);
  });
}
function refreshWhy(c) {
  const el = document.getElementById('why-body');
  if (!el || !whyOpen) return;
  const now = performance.now();
  if (now - whyAt < 300) return;
  whyAt = now;
  const html = explainHTML(c, { circuit, sim }, wireEndLabel);
  if (el.innerHTML !== html) el.innerHTML = html;
}

function renderMultiProps(body, ids) {
  const comps = ids.map((id) => circuit.getComponent(id)).filter(Boolean);
  body.innerHTML = `
    <div class="ptitle"><span class="pico">▣</span><b>${comps.length} parça seçili</b></div>
    <p class="hint desc">${comps.map((c) => esc(c.label)).join(', ')}</p>
    <p class="hint">Seçili parçalardan birini sürükleyerek grubu taşı. Shift+tık ile seçime ekle/çıkar, Shift+sürükle ile kutu seç.</p>
    <div class="actions">
      <button id="p-rot" title="R">${ICON.rotate} Döndür</button>
      <button id="p-dup" title="Ctrl+D">${ICON.copy} Çoğalt</button>
      <button id="p-del" class="danger" title="Del">Sil</button>
    </div>`;
  $('#p-rot').addEventListener('click', rotateSelected);
  $('#p-dup').addEventListener('click', () => {
    copySelected();
    paste();
  });
  $('#p-del').addEventListener('click', deleteSelected);
}

function fieldHTML(f, c, i) {
  const v = c.props[f.key];
  switch (f.kind) {
    case 'number': {
      let slider = '';
      if (f.log) slider = `<input type="range" class="slider" data-i="${i}" data-log="1" min="${f.log[0]}" max="${f.log[1]}" step="0.01" value="${Math.log10(Math.max(v, 1e-9))}" aria-label="${f.label} kaydırıcı" />`;
      else if (f.slider) slider = `<input type="range" class="slider" data-i="${i}" min="${f.slider[0]}" max="${f.slider[1]}" step="${f.slider[2]}" value="${v}" aria-label="${f.label} kaydırıcı" />`;
      return `<label class="pfield">${f.label}<span class="r-num"><input type="number" data-i="${i}" min="${f.min ?? ''}" max="${f.max ?? ''}" step="any" value="${v}" /><span>${f.unit || ''}</span></span></label>${slider}`;
    }
    case 'range':
      return `<label class="pfield wide">${f.label}: <b class="rv" data-i="${i}">${v} ${f.unit || ''}</b><input type="range" class="slider" data-i="${i}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}" /></label>`;
    case 'select':
      return `<label class="pfield">${f.label}<select data-i="${i}">${f.options.map(([ov, on]) => `<option value="${ov}" ${String(ov) === String(v) ? 'selected' : ''}>${on}</option>`).join('')}${
        f.options.some(([ov]) => String(ov) === String(v)) ? '' : `<option value="" selected>—</option>`
      }</select></label>`;
    case 'text':
      return `<label class="pfield wide">${f.label}<textarea data-i="${i}" rows="5" class="note-text" placeholder="${esc(f.placeholder || '')}">${esc(v ?? '')}</textarea><span class="muted note-count" data-count="${i}">${String(v ?? '').length} karakter</span></label>`;
    case 'swatch': {
      const cur = v ?? f.options[0][0];
      const dots = f.options
        .map(([ov, on, hex]) => `<button type="button" class="swatch${String(ov) === String(cur) ? ' on' : ''}${hex ? '' : ' auto'}" data-i="${i}" data-v="${ov}" title="${on}" aria-label="${on}" aria-pressed="${String(ov) === String(cur)}" style="${hex ? `--sw:${hex}` : ''}">${hex ? '' : 'A'}</button>`)
        .join('');
      const name = (f.options.find(([ov]) => String(ov) === String(cur)) || f.options[0])[1];
      return `<div class="pfield wide">${f.label}: <b class="sw-name">${name}</b><div class="swatches" role="group" aria-label="${f.label}">${dots}</div></div>`;
    }
    case 'toggle':
      return `<button type="button" class="primary small wide" data-i="${i}" data-toggle="1">${v ? f.on : f.off}</button>`;
    case 'action':
      return `<button type="button" class="wide ${f.action === 'editCode' ? 'primary small' : ''}" data-i="${i}" data-action="${f.action}">${f.label}</button>`;
    default:
      return '';
  }
}

function bindFields(body, c, def) {
  const schema = (def.schema || []).filter((f) => !f.when || f.when(c));
  const set = (f, v, { rebuild = false } = {}) => {
    record();
    c.props[f.key] = v;
    if (f.apply) f.apply(c, v);
    if (f.custom && c.props.model && c.props.model !== 'custom') c.props.model = 'custom';
    if (rebuild || f.rebuild || f.key === 'color' || f.key === 'size') {
      view.rebuildComponent(c.id);
      view.select({ kind: 'comp', id: c.id });
    }
    changed();
  };
  body.querySelectorAll('input[type=number][data-i]').forEach((inp) =>
    inp.addEventListener('change', () => {
      const f = schema[inp.dataset.i];
      const v = parseFloat(inp.value);
      if (!Number.isFinite(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max)) return renderProps();
      set(f, v);
    }),
  );
  body.querySelectorAll('select[data-i]').forEach((s) =>
    s.addEventListener('change', () => {
      const f = schema[s.dataset.i];
      if (s.value === '') return;
      const numeric = typeof f.options[0][0] === 'number';
      set(f, numeric ? parseFloat(s.value) : s.value);
    }),
  );
  body.querySelectorAll('textarea[data-i]').forEach((ta) => {
    // yazarken kart canlı güncellensin (sahne her karede modeli yeniler); geri al için ilk tuşta bir kez kaydet
    let typing = false;
    const count = body.querySelector(`[data-count="${ta.dataset.i}"]`);
    ta.addEventListener('input', () => {
      if (!typing) record();
      typing = true;
      c.props[schema[ta.dataset.i].key] = ta.value;
      if (count) count.textContent = `${ta.value.length} karakter`;
    });
    ta.addEventListener('change', () => {
      const f = schema[ta.dataset.i];
      if (!typing) record();
      typing = false;
      c.props[f.key] = ta.value;
      changed();
    });
  });
  body.querySelectorAll('.swatch[data-i]').forEach((b) => {
    // metin kutusundan odak çalınmasın: blur → panel yenilenir → tıklama kaybolurdu
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      const f = schema[b.dataset.i];
      if (String(c.props[f.key]) === b.dataset.v) return;
      set(f, b.dataset.v);
      renderProps();
    });
  });
  body.querySelectorAll('input.slider').forEach((inp) => {
    inp.addEventListener('pointerdown', () => record());
    inp.addEventListener('keydown', () => record());
    inp.addEventListener('input', () => {
      const f = schema[inp.dataset.i];
      let v = parseFloat(inp.value);
      if (inp.dataset.log) v = Number((10 ** v).toPrecision(3));
      c.props[f.key] = v;
      if (f.custom && c.props.model) c.props.model = 'custom';
      const num = body.querySelector(`input[type=number][data-i="${inp.dataset.i}"]`);
      if (num) num.value = v;
      const rv = body.querySelector(`.rv[data-i="${inp.dataset.i}"]`);
      if (rv) rv.textContent = `${v} ${f.unit || ''}`;
      sim.needSolve = true;
      if (!sim.dynamic) sim.refresh();
      refreshUI();
    });
    inp.addEventListener('change', () => changed());
  });
  body.querySelectorAll('[data-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const f = schema[b.dataset.i];
      if (c.type === 'switch') return toggleSwitch(c.id);
      set(f, !c.props[f.key]);
    }),
  );
  body.querySelectorAll('[data-action]').forEach((b) => {
    const act = b.dataset.action;
    if (act === 'press') {
      const down = () => {
        c.props.pressed = true;
        changed();
      };
      const up = () => {
        if (!c.props.pressed) return;
        c.props.pressed = false;
        changed();
      };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointerleave', up);
      return;
    }
    b.addEventListener('click', () => {
      if (act === 'encLeft' || act === 'encRight') {
        const st = sim.states.get(c.id);
        if (st) def.turn(c, st, act === 'encRight' ? 1 : -1);
        return;
      }
      if (act === 'encStep' || act === 'encTurn') {
        def.turn(c, sim.states.get(c.id), act === 'encTurn' ? c.props.slots || 20 : 1);
        return;
      }
      if (def.actions?.[act]) {
        record();
        def.actions[act](c, sim.states.get(c.id));
        changed();
        return;
      }
      if (act === 'freshBattery') {
        record();
        c.props.soc = 1;
        changed();
        return;
      }
      if (act === 'repair') repairComp(c);
      else if (act === 'editCode') editCode(c);
      else if (act === 'uploadReal') openUpload(c, { toast: (m, k) => toast(m, k) });
      else if (act === 'resetBoard') {
        const st = sim.states.get(c.id);
        if (st) {
          st.rt = null;
          st.serial = [];
        }
        lastSerialKey = '';
        setStatus(`${c.label} sıfırlandı; program baştan başlıyor.`);
        changed();
      }
    });
  });
}

// ------------------------------------------------------------------ modül panelleri (tuş takımı, kumanda, telefon)

function modulePanelHTML(c) {
  if (c.type === 'keypad') {
    return `<div class="keygrid" aria-label="Tuş takımı">${KEYPAD_KEYS.map((k) => `<button type="button" data-key="${k}" class="${'ABCD'.includes(k) ? 'kred' : '*#'.includes(k) ? 'kblue' : ''}">${k}</button>`).join('')}</div><p class="hint">Tuşa basılı tutunca tuş basılı kalır.</p>`;
  }
  if (c.type === 'irrecv') {
    return `<div class="remote" aria-label="IR kumanda">${NEC_KEYS.map(([n, code]) => `<button type="button" data-ir="${code}" title="0x${code.toString(16).toUpperCase().padStart(2, '0')}">${n}</button>`).join('')}</div><p class="hint" id="ir-last">Son tuş: —</p>`;
  }
  if (c.type === 'hc05') {
    return `<div class="phone"><div class="phone-head">${ICON.phone} Telefon (Bluetooth terminal)</div><div class="phone-log" id="phone-log"></div><div class="phone-in"><input id="phone-text" placeholder="Mesaj yaz… (ör. 1 veya 0)" /><button type="button" id="phone-send" class="primary small">Gönder</button></div></div>`;
  }
  if (c.type === 'sdcard') {
    return `<div class="sdpanel"><div class="sd-head">${ICON.save} Kartın içeriği</div><div id="sd-files" class="sd-files"></div><pre id="sd-view" class="sd-view" hidden></pre></div>`;
  }
  return '';
}

function bindModulePanel(body, c) {
  if (c.type === 'keypad') {
    body.querySelectorAll('[data-key]').forEach((b) => {
      const down = () => {
        c.props.key = b.dataset.key;
        sim.needSolve = true;
      };
      const up = () => {
        if (c.props.key === b.dataset.key) c.props.key = null;
      };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up);
      b.addEventListener('pointerleave', up);
    });
  }
  if (c.type === 'irrecv') {
    body.querySelectorAll('[data-ir]').forEach((b) =>
      b.addEventListener('click', () => {
        const st = sim.states.get(c.id) || {};
        if (!sim.states.has(c.id)) sim.states.set(c.id, st);
        (st.queue ||= []).push(Number(b.dataset.ir));
        st.flash = 0.25;
        st.last = b.textContent;
        $('#ir-last').textContent = `Son tuş: ${b.textContent} (0x${Number(b.dataset.ir).toString(16).toUpperCase()})`;
      }),
    );
  }
  if (c.type === 'hc05') {
    const send = () => {
      const inp = $('#phone-text');
      const text = inp.value;
      if (!text) return;
      const st = sim.states.get(c.id);
      if (!st) return;
      st.outbox.push(text);
      (st.log ||= []).push({ dir: 'out', text });
      inp.value = '';
      renderPhone(c);
    };
    $('#phone-send').addEventListener('click', send);
    $('#phone-text').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') send();
    });
    renderPhone(c);
  }
  if (c.type === 'sdcard') {
    body.querySelector('#sd-files').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-f]');
      if (!b) return;
      const name = b.dataset.f;
      const text = String(c.props.files?.[name] ?? '');
      if (b.dataset.act === 'view') {
        const v = $('#sd-view');
        v.hidden = v.dataset.f === name && !v.hidden;
        v.dataset.f = name;
        v.textContent = text.length > 20000 ? `${text.slice(-20000)}\n… (son 20 000 karakter)` : text || '(boş dosya)';
      } else if (b.dataset.act === 'dl') {
        saveBlob({ name: name.split('/').pop() || 'dosya.txt', data: text, mime: 'text/plain' });
      } else if (b.dataset.act === 'del') {
        record();
        delete c.props.files[name];
        renderSd(c);
      }
    });
    renderSd(c);
  }
}

function renderSd(c) {
  const el = document.getElementById('sd-files');
  if (!el) return;
  const files = Object.entries(c.props.files || {});
  const html =
    c.props.inserted === false
      ? '<div class="muted">Kart takılı değil.</div>'
      : files.length
        ? files
            .map(
              ([n, t]) =>
                `<div class="sd-row"><span class="sd-name">${ICON.file} ${esc(n)}</span><span class="muted">${String(t).length} B</span><button type="button" class="ghost small" data-f="${esc(n)}" data-act="view">Gör</button><button type="button" class="ghost small" data-f="${esc(n)}" data-act="dl">İndir</button><button type="button" class="ghost small" data-f="${esc(n)}" data-act="del" title="Sil">${ICON.close}</button></div>`,
            )
            .join('')
        : '<div class="muted">Kart boş. Kodunla SD.open("log.txt", FILE_WRITE) ile dosya yaz.</div>';
  if (el.dataset.html !== html) {
    el.innerHTML = html;
    el.dataset.html = html;
  }
  const v = document.getElementById('sd-view');
  if (v && !v.hidden && v.dataset.f) {
    const t = String(c.props.files?.[v.dataset.f] ?? '');
    const s = t.length > 20000 ? `${t.slice(-20000)}\n… (son 20 000 karakter)` : t || '(boş dosya)';
    if (v.textContent !== s) {
      v.textContent = s;
      v.scrollTop = v.scrollHeight;
    }
  }
}

function renderPhone(c) {
  const el = document.getElementById('phone-log');
  if (!el) return;
  const log = sim.states.get(c.id)?.log || [];
  const html = log.slice(-60).map((l) => `<div class="msg ${l.dir}">${esc(l.text)}</div>`).join('') || '<div class="muted">Bağlantı bekleniyor… Kartın kodunda Serial/SoftwareSerial ile yazdıkları burada görünür.</div>';
  if (el.dataset.html !== html) {
    el.innerHTML = html;
    el.dataset.html = html;
    el.scrollTop = el.scrollHeight;
  }
}

function renderWireProps(body, id) {
  const w = circuit.getWire(id);
  if (!w) return view.select(null);
  const a = view.termName(w.a);
  const b = view.termName(w.b);
  const I = sim.result?.wire.get(w.id) ?? 0;
  const cur = view.wireColor(w);
  body.innerHTML = `
    <div class="ptitle"><span class="pico">〰</span><b>Kablo</b><span>${esc(a)} ↔ ${esc(b)}</span></div>
    <div class="readings"><div><span>Akım</span><b>${fmt(Math.abs(I), 'A')}</b></div></div>
    <div class="swatches" role="radiogroup" aria-label="Kablo rengi">
      ${WIRE_COLORS.map((col) => `<button type="button" class="sw ${col === cur ? 'on' : ''}" data-c="${col}" style="background:#${col.toString(16).padStart(6, '0')}" aria-label="Renk"></button>`).join('')}
    </div>
    <label class="wire-h">Yükseklik <input type="range" id="p-wh" min="0.3" max="4" step="0.1" value="${Number.isFinite(w.h) ? w.h : 0.34}"><output id="p-wh-o"></output></label>
    <div class="readings"><div><span>Uzunluk</span><b id="p-wlen">–</b></div></div>
    <p class="hint">Yeşil uç tutamaklarını sürükleyip başka bir pine ya da deliğe bırak: kablo oraya bağlanır. Kabloyu gövdesinden sürükle: güzergâhı taşınır. Çift tıkla: büküm noktası ekle; mavi tutamakları sürükle, seçili tutamağı Del ile sil.</p>
    <div class="actions">${w.via?.length ? '<button id="p-straight">Düz çek (bükümleri kaldır)</button>' : ''}${Number.isFinite(w.h) ? '<button id="p-hauto">Otomatik yükseklik</button>' : ''}<button id="p-del" class="danger">Kabloyu sil</button></div>`;
  const showLen = () => {
    const mm = view.wireLength(w.id) * 5.08;
    $('#p-wlen').textContent = mm >= 100 ? `${(mm / 10).toFixed(1).replace('.', ',')} cm` : `${Math.round(mm)} mm`;
    $('#p-wh-o').textContent = `${Math.round((Number.isFinite(w.h) ? w.h : 0.34) * 5.08)} mm`;
  };
  showLen();
  const wh = $('#p-wh');
  let whRecorded = false;
  wh.addEventListener('input', () => {
    if (!whRecorded) {
      record();
      whRecorded = true;
    }
    w.h = Number(wh.value);
    view.refreshPositions();
    showLen();
  });
  wh.addEventListener('change', () => {
    whRecorded = false;
    changed();
  });
  $('#p-hauto')?.addEventListener('click', () => {
    record();
    delete w.h;
    view.refreshPositions();
    changed();
  });
  $('#p-straight')?.addEventListener('click', () => {
    record();
    delete w.via;
    view.selectedVia = null;
    view.refreshPositions();
    changed();
  });
  body.querySelectorAll('.sw').forEach((s) =>
    s.addEventListener('click', () => {
      record();
      w.color = Number(s.dataset.c);
      view.refreshLabels();
      renderProps();
    }),
  );
  $('#p-del').onclick = deleteSelected;
}

function refreshReadings() {
  const sel = view.selected;
  if (!sel || sel.kind !== 'comp') return;
  const c = circuit.getComponent(sel.id);
  const r = sim.result?.comp.get(sel.id);
  const soc = document.getElementById('soc-read');
  if (soc && c?.type === 'battery') {
    const h = r?.hoursLeft;
    soc.textContent = `%${Math.round((c.props.soc ?? 1) * 100)}${Number.isFinite(h) ? ` · ~${h >= 1 ? `${h.toFixed(1)} saat` : `${Math.round(h * 60)} dk`} kaldı` : ''}`;
  }
  if (c?.type === 'hc05') renderPhone(c);
  if (c?.type === 'sdcard') renderSd(c);
  if (c) refreshWhy(c);
  const big = document.getElementById('big-read');
  if (big && r) {
    if (c?.type === 'logicprobe') big.textContent = r.level === 1 ? 'HIGH (1)' : r.level === 0 ? 'LOW (0)' : 'belirsiz / boşta';
    else if (r.reading) {
      const { value, unit } = r.reading;
      big.textContent = r.reading.text ? `${r.reading.text} (sigorta atık)` : value == null ? 'OL' : unit === 'Ω' ? fmt(value, 'Ω') : unit === 'V~' ? `${fmt(value, 'V')} AC` : fmt(value, unit);
      if (r.beep) big.textContent += ' 🔊';
    }
  }
  const vals = document.querySelectorAll('#props-body .readings b');
  if (!c || !r || vals.length < 3) return;
  const def = getPart(c.type);
  vals[0].textContent = fmt(Math.abs(r.V), 'V');
  vals[1].textContent = fmt(Math.abs(def.source ? r.output ?? 0 : r.I), 'A');
  vals[2].textContent = fmt(Math.abs(r.P), 'W');
}

// ------------------------------------------------------------------ kart paneli: seri port + pinler

function selectedBoard() {
  const s = view.selected;
  if (s?.kind !== 'comp') return null;
  const c = circuit.getComponent(s.id);
  return c && getPart(c.type).board ? c : null;
}

function renderBoardPanel(force) {
  const c = selectedBoard();
  const panel = $('#board-panel');
  panel.hidden = !c;
  (webPanel ||= new WebPanel($('#net-panel'), { getSim: () => sim, t })).update(c);
  if (!c) return;
  const st = sim.states.get(c.id);
  const lines = st?.serial || [];
  const key = `${c.id}:${lines.length}:${lines[lines.length - 1] ?? ''}`;
  if (force || key !== lastSerialKey) {
    lastSerialKey = key;
    if (serialTab === 'plot') drawPlot($('#plotter'), lines);
    const pre = $('#serial');
    pre.textContent = lines.length ? lines.slice(-200).join('\n') : '(henüz çıktı yok — Serial.println / print kullan)';
    pre.scrollTop = pre.scrollHeight;
    pre.classList.toggle('has-error', !!st?.error);
  }
  const spec = getPart(c.type).spec;
  const rep = sim.result?.comp.get(c.id);
  const used = [...(st?.pins?.keys() || [])].sort((a, b) => a - b);
  const gt = gpioTerminals(spec);
  const rows = used
    .map((g) => {
      const p = rep?.pins?.get(g);
      const ps = st.pins.get(g);
      const name = spec.pins[gt.get(g)]?.name ?? (g === spec.builtinLed ? 'LED' : g);
      const mode = { out: 'ÇIKIŞ', in: 'GİRİŞ', pullup: 'GİRİŞ (pull-up)', pulldown: 'GİRİŞ (pull-down)' }[ps.mode];
      const state = ps.mode === 'out' ? (ps.tone ? `♪ ${ps.tone} Hz` : ps.duty != null ? `PWM %${Math.round(ps.duty * 100)}` : ps.value ? 'HIGH' : 'LOW') : '';
      return `<tr><td>${esc(name)}</td><td>${mode}</td><td>${state}</td><td>${p?.v == null ? '—' : fmt(p.v, 'V')}</td><td>${p?.i ? fmt(Math.abs(p.i), 'A') : ''}</td></tr>`;
    })
    .join('');
  const html = used.length
    ? `<table class="tbl"><thead><tr><th>Pin</th><th>Mod</th><th>Durum</th><th>V</th><th>I</th></tr></thead><tbody>${rows}</tbody></table>`
    : '<p class="muted">Program henüz pin kullanmadı.</p>';
  const pinsEl = $('#pins');
  if (pinsEl.dataset.html !== html) {
    pinsEl.innerHTML = html;
    pinsEl.dataset.html = html;
  }
}

function editCode(c) {
  const def = getPart(c.type);
  const st = sim.states.get(c.id);
  openEditor({
    title: `${c.label} (${def.name})`,
    spec: def.spec,
    code: c.props.code,
    error: st?.error,
    breakpoints: c.props.breakpoints || [],
    execLine: st?.rt?.paused ? st.rt.pauseLine : null,
    onBreakpoints: (lines) => {
      c.props.breakpoints = lines;
    },
    onRun: (code) => {
      record();
      loadBoardCode(c, code);
    },
  });
}

/** Karta yeni program yükle ve baştan çalıştır. */
function loadBoardCode(c, code) {
  c.props.code = code;
  c.props.running = true;
  const s2 = sim.states.get(c.id);
  if (s2) {
    s2.rt = null;
    s2.serial = [];
    s2.error = null;
  }
  lastSerialKey = '';
  running = true;
  updateRunButton();
  changed();
  setStatus(`${c.label} programı yüklendi ve çalışıyor.`);
}

// ------------------------------------------------------------------ ses

/**
 * Buzzer'ı süren kart pinindeki tone() frekansını bul: buzzer uçlarından başlayıp
 * aradaki parçaların (direnç, transistör, sürücü…) üzerinden en çok 3 adım gidilir;
 * toprak, kaynaklar ve kartın kendisi atlanır (aksi hâlde her pin her buzzer'a "bağlı" görünür).
 */
function toneFor(c) {
  const net = sim.net;
  if (!net) return 0;
  const tones = new Map(); // düğüm → frekans
  for (const b of circuit.components) {
    const def = getPart(b.type);
    if (!def.board) continue;
    const st = sim.states.get(b.id);
    const gt = gpioTerminals(def.spec);
    for (const [g, ps] of st?.pins || []) {
      if (!ps.tone || !gt.has(g)) continue;
      const n = net.nodeOfKey(termKey(b.id, gt.get(g)));
      if (n >= 0) tones.set(n, ps.tone);
    }
  }
  if (!tones.size) return 0;
  const nodesOf = (k) => circuit.terminalsOf(k).map((_, t) => net.nodeOfKey(termKey(k.id, t)));
  const parts = circuit.components.filter((k) => {
    const def = getPart(k.type);
    return k.id !== c.id && !def.board && !def.breadboard && !def.source && k.type !== 'junction' && k.type !== 'note';
  });
  // kablolar ayrı eleman (akımı ölçülür): iki ucu aynı noktadır, adım saymadan birleştir
  const wireEdges = circuit.wires.filter((w) => !w.broken).map((w) => [net.nodeOfKey(termKey(w.a.id, w.a.t)), net.nodeOfKey(termKey(w.b.id, w.b.t))]);
  const closeOverWires = (set) => {
    let grew = true;
    while (grew) {
      grew = false;
      for (const [x, y] of wireEdges) {
        if (x < 0 || y < 0) continue;
        if (set.has(x) && !set.has(y)) set.add(y), (grew = true);
        else if (set.has(y) && !set.has(x)) set.add(x), (grew = true);
      }
    }
    return set;
  };
  let frontier = closeOverWires(new Set(nodesOf(c).filter((n) => n >= 0)));
  const seen = new Set(frontier);
  for (let depth = 0; depth <= 3 && frontier.size; depth++) {
    for (const n of frontier) if (tones.has(n)) return tones.get(n);
    const next = new Set();
    for (const k of parts) {
      const ns = nodesOf(k);
      if (!ns.some((n) => frontier.has(n))) continue;
      for (const n of ns) if (n >= 0 && !seen.has(n)) {
        seen.add(n);
        next.add(n);
      }
    }
    for (const n of closeOverWires(new Set(next))) if (!seen.has(n) || next.has(n)) {
      seen.add(n);
      next.add(n);
    }
    frontier = next;
  }
  return 0;
}

function updateAudio() {
  const active = new Map();
  const res = sim.result;
  if (res && running) {
    for (const c of circuit.components) {
      if ((c.type !== 'buzzer' && c.type !== 'speaker' && c.type !== 'piezo') || !res.comp.get(c.id)?.sounding) continue;
      // tone() ile sürülüyorsa o nota; değilse aktif buzzer'ın kendi sesi (~2,3 kHz) / hoparlör 440 Hz
      active.set(c.id, toneFor(c) || (c.type === 'speaker' ? 440 : 2300));
    }
  }
  updateBuzzers(active);
}

// ------------------------------------------------------------------ düzenleme işlemleri

function toggleSwitch(id) {
  record();
  const c = circuit.getComponent(id);
  const key = getPart(c.type).toggleKey;
  if (key) {
    c.props[key] = !c.props[key];
    changed();
    setStatus(`${c.label}: ${componentValueText(c)}`);
    return;
  }
  c.props.closed = !c.props.closed;
  changed();
  setStatus(`${c.label} ${c.props.closed ? 'kapatıldı — akım geçebilir.' : 'açıldı — devre kesildi.'}`);
}

function rotateSelected() {
  const s = view.selected;
  if (s?.kind === 'multi') {
    // grup, merkezi etrafında 90° döner
    const comps = s.ids.map((id) => circuit.getComponent(id)).filter(Boolean);
    if (!comps.length) return;
    record();
    const cx = Math.round((comps.reduce((a, c) => a + c.pos.x, 0) / comps.length) * 2) / 2;
    const cz = Math.round((comps.reduce((a, c) => a + c.pos.z, 0) / comps.length) * 2) / 2;
    const rot = (p) => ({ x: cx + (p.z - cz), z: cz - (p.x - cx) });
    const set = new Set(s.ids);
    for (const c of comps) {
      Object.assign(c.pos, rot(c.pos));
      if (c.type !== 'junction') c.rot = (c.rot + 1) % 4;
    }
    for (const w of circuit.wires) if (w.via && set.has(w.a.id) && set.has(w.b.id)) w.via = w.via.map(rot);
    sim.changed();
    sim.ensureNet();
    view.refreshPositions();
    changed();
    return;
  }
  if (s?.kind !== 'comp') return;
  const c = circuit.getComponent(s.id);
  if (!c || c.type === 'junction') return;
  record();
  // breadboard / delikli kart: üstüne takılı parçalar da kartın merkezi etrafında onunla döner
  const riders = getPart(c.type).breadboard && pref('carryRiders') ? view._withRiders([c.id]).filter((id) => id !== c.id).map((id) => circuit.getComponent(id)) : [];
  if (riders.length) {
    const { x: cx, z: cz } = c.pos;
    const rot = (p) => ({ x: cx + (p.z - cz), z: cz - (p.x - cx) });
    const set = new Set([c.id, ...riders.map((r) => r.id)]);
    for (const r of riders) {
      Object.assign(r.pos, rot(r.pos));
      if (r.type !== 'junction') r.rot = (r.rot + 1) % 4;
    }
    for (const w of circuit.wires) if (w.via && set.has(w.a.id) && set.has(w.b.id)) w.via = w.via.map(rot);
  }
  c.rot = (c.rot + 1) % 4;
  sim.changed();
  sim.ensureNet();
  view.refreshPositions();
  changed();
}

function deleteSelected() {
  const s = view.selected;
  if (!s) return;
  record();
  if (s.kind === 'comp') circuit.removeComponent(s.id);
  else if (s.kind === 'multi') s.ids.forEach((id) => circuit.removeComponent(id));
  else circuit.removeWire(s.id);
  view.selected = null;
  sim.changed();
  sim.ensureNet();
  view.rebuild();
  changed();
  view.select(null);
  syncEmpty();
}

// ------------------------------------------------------------------ sağ tık menüsü

function labelsOn() {
  return $('#t-labels').checked;
}

function setLabels(v) {
  $('#t-labels').checked = v;
  view.setLabelsVisible(v);
  const b = $('#btn-labels');
  if (b) {
    b.classList.toggle('on', v);
    b.setAttribute('aria-pressed', String(v));
    b.title = v ? 'Parça etiketlerini gizle (L)' : 'Parça etiketlerini göster (L)';
  }
  try {
    localStorage.setItem('devre3b.labels', v ? '1' : '0');
  } catch {
    /* depolama yok */
  }
}

const labelsItem = () => ({ icon: 'label', label: 'Parça etiketleri', kbd: 'L', checked: labelsOn(), run: () => setLabels(!labelsOn()) });

/** Sağ tık / uzun basma: tıklanan parçaya, kabloya ya da boşluğa göre seçenekler */
function showContextMenu({ hit, x, y }) {
  if (view.mode === 'solder') return;
  // tıklanan zemin noktası (boşluğa not eklemek için)
  const gp = view._groundPoint?.();
  const notePos = () => (gp ? { x: Math.round(gp.x * 2) / 2, z: Math.round(gp.z * 2) / 2 } : undefined);
  const items = [];
  const sel = view.selected;
  if (hit?.kind === 'comp' && sel?.kind === 'multi' && sel.ids.includes(hit.id) && sel.ids.length > 1) {
    const n = sel.ids.length;
    items.push(
      { head: `${n} parça seçili` },
      { icon: 'rotate', label: 'Grubu döndür', kbd: 'R', run: rotateSelected },
      { icon: 'copy', label: 'Kopyala', kbd: 'Ctrl+C', run: copySelected },
      {
        icon: 'layers',
        label: 'Çoğalt',
        kbd: 'Ctrl+D',
        run: () => {
          copySelected();
          paste();
        },
      },
      { sep: true },
      { icon: 'trash', label: `${n} parçayı sil`, kbd: 'Del', danger: true, run: deleteSelected },
    );
  } else if (hit?.kind === 'comp') {
    const c = circuit.getComponent(hit.id);
    if (!c) return;
    const def = getPart(c.type);
    view.select({ kind: 'comp', id: c.id });
    const fixed = c.type === 'junction';
    items.push({ head: c.label, sub: def.name });
    if (isDamaged(c)) items.push({ icon: 'bolt', label: repairLabel(c), run: () => repairComp(c) });
    if (c.type === 'switch' || def.toggleKey) items.push({ icon: 'bolt', label: c.type === 'switch' ? (c.props.closed ? 'Anahtarı aç' : 'Anahtarı kapat') : 'Aç / kapat', run: () => toggleSwitch(c.id) });
    if (def.board) items.push({ icon: 'code', label: 'Kodu düzenle', run: () => editCode(c) });
    items.push(
      { icon: 'edit', label: 'Özellikler', run: () => openProps() },
      { icon: 'rotate', label: 'Döndür', kbd: 'R', disabled: fixed, run: rotateSelected },
      { icon: 'copy', label: 'Kopyala', kbd: 'Ctrl+C', disabled: fixed, run: copySelected },
      {
        icon: 'layers',
        label: 'Çoğalt',
        kbd: 'Ctrl+D',
        disabled: fixed,
        run: () => {
          copySelected();
          paste();
        },
      },
      { icon: 'center', label: 'Odakla', run: () => view.focusSelected() },
    );
    if (!fixed) items.push({ icon: 'note', label: 'Teknik bilgi kartı', run: () => openDatasheet(c.type, c) });
    if (!fixed) items.push({ icon: 'spark', label: 'Asistana sor', run: () => assistant.open(`${c.label}: `) });
    items.push({ sep: true }, labelsItem(), { sep: true }, { icon: 'trash', label: 'Sil', kbd: 'Del', danger: true, run: deleteSelected });
  } else if (hit?.kind === 'wire') {
    const w = circuit.getWire(hit.id);
    if (!w) return;
    view.select({ kind: 'wire', id: w.id });
    items.push(
      { head: 'Kablo', sub: wireEndLabel(w) },
      {
        swatches: WIRE_COLORS.map((col) => ({
          color: `#${col.toString(16).padStart(6, '0')}`,
          title: 'Kablo rengi',
          on: col === w.color,
          run: () => {
            record();
            w.color = col;
            view.refreshLabels();
            renderProps();
            changed();
          },
        })),
      },
      { icon: 'edit', label: 'Özellikler (yükseklik, uzunluk)', run: () => openProps() },
    );
    if (w.via?.length)
      items.push({
        icon: 'wire',
        label: 'Düz çek (bükümleri kaldır)',
        run: () => {
          record();
          delete w.via;
          view.selectedVia = null;
          view.refreshPositions();
          changed();
          renderProps();
        },
      });
    items.push({ sep: true }, { icon: 'trash', label: 'Kabloyu sil', kbd: 'Del', danger: true, run: deleteSelected });
  } else {
    items.push(
      { icon: 'note', label: 'Buraya not ekle', run: () => addPart('note', notePos()) },
      { icon: 'copy', label: 'Yapıştır', kbd: 'Ctrl+V', disabled: !clipboard, run: paste },
      { icon: 'area', label: 'Tümünü seç', kbd: 'Ctrl+A', disabled: !circuit.components.length, run: () => view.selectAll() },
      { sep: true },
      labelsItem(),
      { icon: 'home', label: 'Görünümü sığdır', kbd: 'F', run: () => view.fitView() },
    );
  }
  openContextMenu(x, y, items);
}

/** Seçili parçanın özellik panelini görünür yap (tablet/Android'de sekme) */
function openProps() {
  androidUI?.onSelect(view.selected);
  mobileUI.onSelect?.(view.selected);
  const d = document.querySelector('#props')?.closest('details');
  if (d) d.open = true;
  document.querySelector('#props')?.scrollIntoView({ block: 'nearest' });
}

// ------------------------------------------------------------------ ipuçları & bildirimler

function showTooltip(h) {
  const tip = $('#tooltip');
  if (!h || !sim.result) {
    tip.hidden = true;
    return;
  }
  const rect = $('#stage').getBoundingClientRect();
  let html = '';
  if (h.kind === 'wire') {
    const w = circuit.getWire(h.id);
    html = `<b>Kablo</b> · ${fmt(Math.abs(sim.result.wire.get(h.id) ?? 0), 'A')}${w ? `<br><small>${esc(wireEndLabel(w))}</small>` : ''}`;
  } else {
    const c = circuit.getComponent(h.id);
    if (!c) return;
    const def = getPart(c.type);
    const r = sim.result.comp.get(c.id) || {};
    if (def.breadboard) html = `<b>${c.label}</b> Breadboard`;
    else if (c.type === 'junction') html = `<b>${c.label}</b> · bağlantı noktası`;
    else if (def.board) html = `<b>${c.label}</b> ${esc(def.name)}`;
    else html = `<b>${c.label}</b> ${esc(def.name)} · ${fmt(Math.abs(r.V ?? 0), 'V')} · ${fmt(Math.abs(def.source ? r.output ?? 0 : r.I ?? 0), 'A')}`;
    if (h.term != null) {
      const tid = h.termId || c.id;
      const v = sim.result.nodeV.get(termKey(tid, h.term));
      html += `<br><small>${esc(view.termName({ id: tid, t: h.term }))}${v == null ? ' · bağlı değil' : ` · ${fmt(v, 'V')}`}</small>`;
    }
  }
  tip.innerHTML = html;
  tip.style.left = `${Math.min(h.clientX - rect.left + 14, rect.width - 220)}px`;
  tip.style.top = `${h.clientY - rect.top + 14}px`;
  tip.hidden = false;
}

function showProbe(p) {
  const box = $('#probe-readout');
  if (!p) {
    box.hidden = view.mode !== 'probe';
    box.innerHTML = '<b>Voltmetre</b><span>Kırmızı probu koymak için bir noktaya tıklayın.</span>';
    return;
  }
  box.hidden = false;
  if (p.stage === 1) box.innerHTML = '<b>Voltmetre</b><span>Şimdi siyah probu (referans) koyun.</span>';
  else
    box.innerHTML = `<b>Voltmetre</b><span class="big">${p.V == null ? '— (bağlı değil)' : fmt(p.V, 'V')}</span><span>${esc(p.a.name)} (kırmızı) − ${esc(p.b.name)} (siyah)</span>`;
}

let statusTimer;
function setStatus(msg) {
  const s = $('#status');
  s.textContent = msg;
  s.classList.add('show');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => s.classList.remove('show'), 4500);
}

const recentToasts = new Map();
function toast(msg, kind = '') {
  const now = Date.now();
  if (recentToasts.has(msg) && now - recentToasts.get(msg) < 3000) return;
  recentToasts.set(msg, now);
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove();
  setTimeout(() => t.remove(), 6000);
}

const MODE_BTNS = '#modes button[data-mode], #stage-modes button[data-mode]';

function setMode(mode) {
  view.setMode(mode);
  document.querySelectorAll(MODE_BTNS).forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  updateSelbar(view.selected);
  $('#sb-mode').textContent = { select: 'Seç / Taşı', area: 'Alan seç', wire: 'Kablo', probe: 'Ölç', solder: 'Havya' }[mode];
  setStatus(
    {
      select: 'Seç / Taşı: parçaya tıkla veya sürükle. Butonlara basılı tut.',
      area: 'Alan seç: parmağını ya da fareyi sürükleyerek kutu çiz; içindeki parçalar seçilir. Dokunarak parça ekle/çıkar, sonra Sil.',
      wire: 'Kablo: ilk uca (metal uç, breadboard deliği veya kart pini) tıkla.',
      probe: 'Ölç: iki noktaya sırayla tıkla, aradaki gerilimi gör.',
      solder: 'Havya: pede/bacağa basılı tut, sonra tel ver.',
    }[mode],
  );
  solder.setActive(mode === 'solder');
  showProbe(null);
}

/** Döndür / Sil yalnız bir şey seçiliyken etkin */
function syncActs(sel = view.selected) {
  $('#tool-delete').disabled = !sel;
  $('#tool-rotate').disabled = !(sel?.kind === 'comp' || sel?.kind === 'multi');
}

/** Çoklu seçim çubuğu: kaç parça seçili, tümünü seç, döndür, sil */
function updateSelbar(sel) {
  const bar = document.getElementById('selbar');
  if (!bar) return;
  const n = sel?.kind === 'multi' ? sel.ids.length : 0;
  const areaOn = !!document.querySelector('#modes [data-mode="area"].active, #stage-modes [data-mode="area"].active');
  bar.hidden = !(n > 1 || (areaOn && sel?.kind === 'comp'));
  $('#selbar-n').textContent = `${sel?.kind === 'multi' ? n : 1} ${t('parça seçili')}`;
}
$('#selbar-all').addEventListener('click', () => view.selectAll());
$('#selbar-rot').addEventListener('click', () => rotateSelected());
$('#selbar-del').addEventListener('click', () => deleteSelected());
$('#selbar-x').addEventListener('click', () => view.select(null));

function updateRunButton() {
  const b = $('#btn-run');
  setIcon(b, running ? 'pause' : 'play', running ? t('Duraklat') : t('Başlat'));
  if (circuit && sim) updateStatusBar();
  b.title = running ? 'Simülasyonu duraklat (Boşluk)' : 'Simülasyonu çalıştır (Boşluk)';
  b.classList.toggle('paused', !running);
  document.querySelectorAll('#simmode button').forEach((x) => x.classList.toggle('on', (x.dataset.sim === 'run') === running));
}

// ------------------------------------------------------------------ araç çubuğu ve kısayollar

document.querySelectorAll(MODE_BTNS).forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('#t-flow').addEventListener('change', (e) => view.setFlowVisible(e.target.checked));
$('#t-labels').addEventListener('change', (e) => setLabels(e.target.checked));
$('#btn-labels').addEventListener('click', () => setLabels(!labelsOn()));
try {
  if (localStorage.getItem('devre3b.labels') === '0') setLabels(false);
  else setLabels(true);
} catch {
  setLabels(true);
}
$('#t-volt').addEventListener('change', (e) => view.setVoltageColors(e.target.checked));
$('#t-sound').addEventListener('change', (e) => setMuted(!e.target.checked));
{
  const vol = $('#vol');
  let v0 = 50;
  try {
    v0 = Number(localStorage.getItem('devre3b.vol') ?? 50);
  } catch {
    /* depolama yok */
  }
  vol.value = String(v0);
  setVolume(v0 / 100);
  vol.addEventListener('input', () => {
    setVolume(vol.value / 100);
    try {
      localStorage.setItem('devre3b.vol', vol.value);
    } catch {
      /* depolama yok */
    }
  });
}
$('#fit').addEventListener('click', () => view.fitView());
$('#btn-run').addEventListener('click', () => {
  running = !running;
  updateRunButton();
  if (!running) updateBuzzers(new Map());
});
$('#sim-speed').addEventListener('change', (e) => {
  speed = parseFloat(e.target.value);
  $('#p-speed').value = e.target.value;
});

// ------------------------------------------------------------------ ayarlar: açılır bölümler ve tercihler

{
  // simülasyon hızı: üst çubuktaki seçimin aynası (Android'de üst çubukta yer yok)
  const sp = $('#p-speed');
  sp.innerHTML = $('#sim-speed').innerHTML;
  sp.value = $('#sim-speed').value;
  sp.addEventListener('change', () => {
    $('#sim-speed').value = sp.value;
    $('#sim-speed').dispatchEvent(new Event('change'));
  });
  // bölümlerin açık/kapalı durumu hatırlanır
  const SEC_KEY = 'devre3b.settingsOpen';
  let open = null;
  try {
    open = JSON.parse(localStorage.getItem(SEC_KEY) || 'null');
  } catch {
    open = null;
  }
  const secs = [...document.querySelectorAll('#settings-pop .set-sec')];
  if (open) for (const d of secs) d.open = open.includes(d.dataset.sec);
  for (const d of secs)
    d.addEventListener('toggle', () => {
      try {
        localStorage.setItem(SEC_KEY, JSON.stringify(secs.filter((x) => x.open).map((x) => x.dataset.sec)));
      } catch {
        /* yok */
      }
    });
  // tercih kontrolleri: id="p-<anahtar>"
  const sync = () => {
    for (const k of Object.keys(PREF_DEFAULTS)) {
      const el = document.getElementById(`p-${k}`);
      if (!el) continue;
      if (el.type === 'checkbox') el.checked = pref(k);
      else el.value = pref(k);
    }
  };
  for (const k of Object.keys(PREF_DEFAULTS)) {
    const el = document.getElementById(`p-${k}`);
    el?.addEventListener('change', () => setPref(k, el.type === 'checkbox' ? el.checked : el.value));
  }
  const apply = () => {
    const root = document.documentElement;
    root.dataset.labelSize = pref('labelSize');
    root.classList.toggle('no-view-cube', !pref('viewCube'));
    view.controls.enableDamping = pref('damping');
    view.prefs = { declutter: pref('declutter'), carryRiders: pref('carryRiders'), haptics: pref('haptics') };
    view.invalidate?.();
  };
  onPref(() => {
    sync();
    apply();
  });
  sync();
  apply();
  $('#p-reset').addEventListener('click', () => {
    resetPrefs();
    toast(t('Ayarlar varsayılana döndü.'));
  });
}
$('#btn-reset').addEventListener('click', () => {
  sim.reset();
  lastSerialKey = '';
  changed();
  setStatus('Simülasyon sıfırlandı: kondansatörler boşaldı, programlar baştan başladı.');
});
$('#btn-new').addEventListener('click', () => {
  if (circuit.components.length && !confirm('Mevcut devre silinsin ve boş tezgâh açılsın mı? (Ctrl+Z ile geri alabilirsin)')) return;
  record();
  loadCircuit(new Circuit());
  selectTab('lib');
});

window.addEventListener('keydown', (e) => {
  if (editorOpen() || e.target.closest('input, select, textarea')) return;
  // açık bir pencere (teknik bilgi kartı vb.) varken arkadaki sahneye kısayol gitmesin (Delete parçayı silerdi)
  if (document.querySelector('.modal:not([hidden])')) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod) {
    const k = e.key.toLowerCase();
    if (k === 'i') assistant.toggle();
    else if (k === 'z' && !e.shiftKey) undo();
    else if (k === 'y' || (k === 'z' && e.shiftKey)) redo();
    else if (k === 'c') copySelected();
    else if (k === 'v') paste();
    else if (k === 'd') {
      copySelected();
      paste();
    } else if (k === 'a') view.selectAll();
    else return;
    e.preventDefault();
    return;
  }
  if (e.key === 'Tab') {
    e.preventDefault();
    toggleSchematic();
    return;
  }
  if (e.key === 'Escape') {
    view.cancel();
    if (view.mode === 'select' || view.mode === 'area') view.select(null);
  } else if (e.key === 'Delete' || e.key === 'Backspace') {
    if (view.selectedVia != null) {
      record();
      if (view.removeSelectedVia()) changed();
      return;
    }
    deleteSelected();
  }
  else if (e.key === 'r' || e.key === 'R') rotateSelected();
  else if (e.key === 'f' || e.key === 'F') view.fitView();
  else if (e.key === 'l' || e.key === 'L') setLabels(!labelsOn());
  else if (e.key === '?') $('#btn-help').click();
  else if (e.key === '1') setMode('select');
  else if (e.key === '2') setMode('wire');
  else if (e.key === '3') setMode('probe');
  else if (e.key === '4') setMode('area');
  else if (e.key === '5') setMode('solder');
  else if ((e.key === 's' || e.key === 'S') && view.mode === 'solder') {
    if (!e.repeat) solder.setFeed(true);
  }
  else if (e.key === ' ') {
    e.preventDefault();
    $('#btn-run').click();
  }
});

window.addEventListener('keyup', (e) => {
  if ((e.key === 's' || e.key === 'S') && solder.feeding) solder.setFeed(false);
});
window.addEventListener('blur', () => solder.feeding && solder.setFeed(false));

// ------------------------------------------------------------------ geri al / yinele, kopyala / yapıştır

function updateUndoButtons() {
  $('#btn-undo').disabled = !hist.canUndo();
  $('#btn-redo').disabled = !hist.canRedo();
}

function restoreSnapshot(snap) {
  if (!snap) return;
  const sel = view.selected;
  loadCircuit(Circuit.fromJSON(snap), { keepCamera: true });
  if (sel?.kind === 'comp' && circuit.getComponent(sel.id)) view.select(sel);
  updateUndoButtons();
}

function undo() {
  const snap = hist.undo(circuit.toJSON());
  if (!snap) return setStatus('Geri alınacak işlem yok.');
  restoreSnapshot(snap);
  setStatus('Geri alındı.');
}

function redo() {
  const snap = hist.redo(circuit.toJSON());
  if (!snap) return setStatus('Yinelenecek işlem yok.');
  restoreSnapshot(snap);
  setStatus('Yinelendi.');
}

function copySelected() {
  const s = view.selected;
  if (s?.kind === 'multi') {
    const set = new Set(s.ids);
    const comps = s.ids.map((id) => circuit.getComponent(id)).filter(Boolean);
    clipboard = {
      group: comps.map((c) => ({ id: c.id, type: c.type, props: structuredClone(c.props), rot: c.rot, pos: { ...c.pos } })),
      wires: circuit.wires.filter((w) => set.has(w.a.id) && set.has(w.b.id)).map((w) => structuredClone(w)),
      off: 0,
    };
    setStatus(`${comps.length} parça kopyalandı. Ctrl+V ile yapıştır.`);
    return;
  }
  if (s?.kind !== 'comp') return;
  const c = circuit.getComponent(s.id);
  if (!c || c.type === 'junction') return;
  // breadboard'a takılı parça: aynı adımla kaydırılır ki yine deliklere otursun
  clipboard = { type: c.type, props: structuredClone(c.props), rot: c.rot, pos: { ...c.pos }, plugged: (circuit.elev.get(c.id) || 0) > 0 };
  setStatus(`${c.label} kopyalandı. Ctrl+V ile yapıştır.`);
}

function paste() {
  if (!clipboard) return;
  if (clipboard.group) {
    record();
    // kopya, grubun genişliği kadar yana kayar (delik adımına yuvarlanır): asıl grupla iç içe geçmez
    if (clipboard.box === undefined) {
      const fps = clipboard.group.map((g) => view.footprint(g.id)).filter(Boolean);
      clipboard.box = fps.length ? { x0: Math.min(...fps.map((f) => f.x0)), x1: Math.max(...fps.map((f) => f.x1)), z0: Math.min(...fps.map((f) => f.z0)), z1: Math.max(...fps.map((f) => f.z1)) } : null;
    }
    const box = clipboard.box;
    const step = box ? Math.max(2, Math.ceil(box.x1 - box.x0 + 1.5)) : 2;
    const others = box ? circuit.components.map((c) => view.footprint(c.id)).filter(Boolean) : [];
    const clear = (dx) => others.every((o) => box.x1 + dx + 0.8 <= o.x0 || box.x0 + dx - 0.8 >= o.x1 || box.z1 + 0.8 <= o.z0 || box.z0 - 0.8 >= o.z1);
    let d = clipboard.off + step;
    for (let k = 0; k < 40 && box && !clear(d); k++) d += step;
    clipboard.off = d;
    const map = new Map();
    for (const g of clipboard.group) {
      const props = structuredClone(g.props);
      delete props.burned;
      delete props.blown;
      const c = circuit.addComponent(g.type, props, { x: g.pos.x + d, z: g.pos.z }, g.rot);
      map.set(g.id, c.id);
    }
    for (const w of clipboard.wires) {
      const nw = circuit.addWire({ id: map.get(w.a.id), t: w.a.t }, { id: map.get(w.b.id), t: w.b.t }, w.color);
      if (nw && w.via) nw.via = w.via.map((p) => ({ x: p.x + d, z: p.z }));
    }
    syncEmpty(false);
    view.rebuild();
    changed();
    view.select({ kind: 'multi', ids: [...map.values()] });
    return;
  }
  const props = structuredClone(clipboard.props);
  delete props.burned;
  delete props.blown;
  if (!clipboard.plugged) return addPart(clipboard.type, { ...clipboard.pos }, props, clipboard.rot, { avoid: true });
  const pos = { x: clipboard.pos.x + 2, z: clipboard.pos.z + 2 };
  clipboard.pos = pos;
  addPart(clipboard.type, pos, props, clipboard.rot);
}

$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);

// ------------------------------------------------------------------ 2B şema, ekran görüntüsü, malzeme listesi

function toggleSchematic() {
  const on = !schematic.visible;
  schematic.setVisible(on);
  $('#btn-2d').classList.toggle('on', on);
  $('#btn-3d').classList.toggle('on', !on);
  $('#stage').classList.toggle('s2d', on);
  view.labelRenderer.domElement.style.visibility = on ? 'hidden' : '';
  occlude('schematic', on);
  if (on) schematic.render(circuit, sim, view.selected);
  setStatus(on ? '2B şema görünümü. Parçaya tıklayarak seçebilirsin; 3B’ye dönmek için Tab.' : '3B görünüm.');
}
$('#btn-2d').addEventListener('click', toggleSchematic);

async function saveBlob({ name, data, encoding = 'utf8', mime, filters }) {
  if (window.devre?.saveFile) {
    const r = await window.devre.saveFile({ defaultPath: name, data, encoding, filters });
    if (!r.canceled) toast(`Kaydedildi: ${r.filePath}`);
    return;
  }
  const a = document.createElement('a');
  const body = encoding === 'base64' ? Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0)) : data;
  a.href = URL.createObjectURL(new Blob([body], { type: mime }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

$('#btn-shot').addEventListener('click', async () => {
  const url = view.screenshot();
  await saveBlob({ name: 'devre-3b.png', data: url.split(',')[1], encoding: 'base64', mime: 'image/png', filters: [{ name: 'PNG resmi', extensions: ['png'] }] });
});

const PRICE_KEY = 'devre3b.prices';
let priceOverrides = {};
try {
  priceOverrides = JSON.parse(localStorage.getItem(PRICE_KEY) || '{}') || {};
} catch {
  priceOverrides = {};
}
function priceOf(r) {
  const o = priceOverrides[r.key];
  return Number.isFinite(o) ? o : PRICES[r.type] ?? 0;
}

function bomRows() {
  const map = new Map();
  for (const c of circuit.components) {
    if (c.type === 'junction') continue;
    const def = getPart(c.type);
    const val = componentValueText(c);
    const key = `${c.type}|${val}`;
    if (!map.has(key)) map.set(key, { key, type: c.type, name: def.name, value: val, labels: [] });
    map.get(key).labels.push(c.label);
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

let bomKey = '';
function renderBOM() {
  const rows = bomRows();
  const key = JSON.stringify(rows);
  if (key === bomKey) return;
  bomKey = key;
  const body = $('#bom-body');
  if (!rows.length) {
    body.className = 'muted';
    body.textContent = '—';
    return;
  }
  body.className = '';
  const total = rows.reduce((a, r) => a + r.labels.length * priceOf(r), 0);
  body.innerHTML = `<table class="tbl"><thead><tr><th>Adet</th><th>Parça</th><th>Değer</th><th>Etiketler</th><th title="Tahmini birim fiyat — düzenlenebilir">TL</th></tr></thead><tbody>${rows
    .map(
      (r) =>
        `<tr><td>${r.labels.length}</td><td>${esc(r.name)}</td><td>${esc(r.value)}</td><td>${esc(r.labels.join(', '))}</td><td><input class="bom-price" type="number" min="0" step="0.5" data-key="${esc(r.key)}" value="${priceOf(r)}" aria-label="Birim fiyat" /></td></tr>`,
    )
    .join('')}</tbody></table><p class="bom-total hint">Toplam (tahmini): <b>${total.toFixed(2)} TL</b> — fiyatlar tahminidir, değişebilir.</p>`;
  body.querySelectorAll('.bom-price').forEach((inp) =>
    inp.addEventListener('change', () => {
      const v = parseFloat(inp.value);
      if (Number.isFinite(v) && v >= 0) priceOverrides[inp.dataset.key] = v;
      else delete priceOverrides[inp.dataset.key];
      try {
        localStorage.setItem(PRICE_KEY, JSON.stringify(priceOverrides));
      } catch {
        /* depolama yok */
      }
      bomKey = '';
      renderBOM();
    }),
  );
}

function bomText(sep) {
  const rows = bomRows();
  const total = rows.reduce((a, r) => a + r.labels.length * priceOf(r), 0);
  const num = (v) => (sep === ';' ? v.toFixed(2).replace('.', ',') : v.toFixed(2));
  return [
    ['Adet', 'Parça', 'Değer', 'Etiketler', 'Birim fiyat (TL, tahmini)', 'Tutar (TL)'],
    ...rows.map((r) => [r.labels.length, r.name, r.value, r.labels.join(' '), num(priceOf(r)), num(priceOf(r) * r.labels.length)]),
    ['', '', '', '', 'Toplam', num(total)],
  ]
    .map((cols) => cols.map((v) => (sep === ';' ? `"${String(v).replace(/"/g, '""')}"` : v)).join(sep))
    .join('\n');
}
$('#bom-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(bomText('\t'));
    toast('Malzeme listesi panoya kopyalandı.');
  } catch {
    toast('Panoya kopyalanamadı.', 'bad');
  }
});
$('#bom-csv').addEventListener('click', () =>
  saveBlob({ name: 'malzeme-listesi.csv', data: '\ufeff' + bomText(';'), mime: 'text/csv', filters: [{ name: 'CSV', extensions: ['csv'] }] }),
);

// ------------------------------------------------------------------ dışa aktarma (SVG / PDF / SPICE)

function schematicSVG() {
  sim.ensureNet();
  return schematic.toSVGString(circuit, sim, t('Arcyra şema'));
}

async function exportAs(kind) {
  if (!circuit.components.length) return toast(t('Devre boş.'), 'bad');
  if (kind === 'svg') {
    const svg = schematicSVG();
    if (svg) await saveBlob({ name: 'devre-sema.svg', data: svg, mime: 'image/svg+xml', filters: [{ name: 'SVG', extensions: ['svg'] }] });
  } else if (kind === 'pcb') {
    pcbEditor.open();
  } else if (kind === 'report') {
    engLab.open('report');
  } else if (kind === 'kicad') {
    await exportKicad();
  } else if (kind === 'spice') {
    const { toSpice } = await import('./export/spice.js');
    await saveBlob({ name: 'devre.cir', data: toSpice(circuit), mime: 'text/plain', filters: [{ name: 'SPICE netlist', extensions: ['cir', 'net', 'sp'] }] });
  } else if (kind === 'pdf') {
    const svg = schematicSVG().replace(/^<\?xml[^>]*>\s*/, '');
    const rows = bomRows();
    const total = rows.reduce((a, r) => a + r.labels.length * priceOf(r), 0);
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(t('Arcyra şema'))}</title><style>
      body { font: 12px system-ui, sans-serif; color: #0f172a; margin: 0; }
      h1 { font-size: 18px; margin: 0 0 8px; }
      .sheet { page-break-after: always; }
      @page { size: A4 landscape; margin: 8mm; }
      .sheet svg { width: 100%; height: auto; max-height: 190mm; display: block; }
      table { border-collapse: collapse; width: 100%; }
      th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; }
      th { background: #f1f5f9; }
      .foot { color: #64748b; margin-top: 6px; }
    </style></head><body>
    <div class="sheet">${svg}</div>
    <h1>${esc(t('Malzeme listesi'))}</h1>
    <table><thead><tr><th>${t('Adet')}</th><th>${t('Parça')}</th><th>${t('Değer')}</th><th>${t('Etiketler')}</th><th>${t('Birim fiyat (TL)')}</th><th>${t('Tutar (TL)')}</th></tr></thead><tbody>
    ${rows.map((r) => `<tr><td>${r.labels.length}</td><td>${esc(r.name)}</td><td>${esc(r.value)}</td><td>${esc(r.labels.join(', '))}</td><td>${priceOf(r).toFixed(2)}</td><td>${(priceOf(r) * r.labels.length).toFixed(2)}</td></tr>`).join('')}
    </tbody></table>
    <p class="foot">${t('Toplam (tahmini)')}: <b>${total.toFixed(2)} TL</b> — ${t('fiyatlar tahminidir, değişebilir.')}</p>
    </body></html>`;
    await printDocument(html, 'devre-sema.pdf');
  }
}

/** KiCad projesi: şema + (kartı tasarlanmışsa ya da otomatik yerleşimle) PCB */
async function exportKicad() {
  const [{ kicadZip }, { fileBase }, { toBase64 }, { autoPlace, loadDesign }] = await Promise.all([import('./export/kicad.js'), import('./pcb/gerber.js'), import('./pcb/zip.js'), import('./pcb/place.js')]);
  const name = fileBase(circuit.name || 'arcyra');
  const zip = kicadZip(circuit, circuit.pcb ? loadDesign(circuit, circuit.pcb) : autoPlace(circuit), { name, title: circuit.name || name });
  await saveBlob({ name: `${name}-kicad.zip`, data: toBase64(zip), encoding: 'base64', mime: 'application/zip', filters: [{ name: 'KiCad ZIP', extensions: ['zip'] }] });
}

/** Tam HTML belgesini PDF olarak kaydet (Electron) ya da tarayıcıda yazdır. */
async function printDocument(html, name) {
  if (window.devre?.mobile) {
    // telefonda yazdırma penceresi yok: belge HTML olarak paylaşılır (tarayıcıda açıp PDF'e yazdırılabilir)
    await saveBlob({ name: name.replace(/\.pdf$/i, '.html'), data: html, mime: 'text/html' });
    return;
  }
  if (window.devre?.htmlToPdf) {
    try {
      const b64 = await window.devre.htmlToPdf(html);
      await saveBlob({ name, data: b64, encoding: 'base64', mime: 'application/pdf', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    } catch (err) {
      toast(`PDF: ${err.message}`, 'bad');
    }
  } else {
    const w = window.open('', '_blank');
    if (!w) return toast(t('Açılır pencere engellendi.'), 'bad');
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  }
}

/** Kâğıt düzeni belgenin @page kuralında olan belge: PDF (masaüstü), sistem yazdırma penceresi (Android, tarayıcı). */
async function printPaper(html, name) {
  const base = name.replace(/[\\/:*?"<>|]+/g, '-');
  if (window.devre?.mobile && window.devre.printHtml) {
    const r = await window.devre.printHtml(html, { paper: 'A4', landscape: false, name: base });
    if (r?.error) toast(`${t('Yazdırılamadı')}: ${r.error}`, 'bad');
    return;
  }
  if (window.devre?.htmlToPdf) {
    try {
      const b64 = await window.devre.htmlToPdf(html, { css: true });
      await saveBlob({ name: `${base}.pdf`, data: b64, encoding: 'base64', mime: 'application/pdf', filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    } catch (err) {
      toast(`PDF: ${err.message}`, 'bad');
    }
    return;
  }
  await printDocument(html, `${base}.pdf`);
}

/** Yazdırma için sade A4 sayfa şablonu */
function printPage(title, body, css = '') {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body { font: 12px system-ui, sans-serif; color: #0f172a; margin: 14mm; }
    h1 { font-size: 20px; margin: 0 0 10px; } h3 { font-size: 14px; margin: 14px 0 6px; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; }
    .fm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .fm-card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 8px; display: flex; flex-direction: column; gap: 2px; break-inside: avoid; }
    .fm-f { white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 12.5px; background: #eff6ff; padding: 3px 5px; border-radius: 4px; }
    .muted, .fm-ex { color: #475569; font-size: 11px; }
    ${css}
  </style></head><body><h1>${esc(title)}</h1>${body}<p class="muted">Arcyra · ${new Date().toLocaleDateString('tr-TR')}</p></body></html>`;
}
$('#export-menu').addEventListener('change', (e) => {
  const v = e.target.value;
  e.target.value = '';
  if (v) exportAs(v);
});

// ------------------------------------------------------------------ arıza oyunu ve Bode

const faultGame = new FaultGame($('#fault-game'), {
  presets: PRESETS,
  load: (c) => {
    record();
    loadCircuit(c, { tidy: true });
  },
  toast: (m, k) => toast(m, k),
  getSelection: () => view.selected,
  onChange: () => changed(),
});
void faultGame;

let lastBode = null; // son tarama (yazdırma için)
$('#scope-print').addEventListener('click', () => {
  const sc = selectedOf('scope');
  if (!sc) return;
  const bode = lastBode && lastBode.scope === sc.id && !$('#bode-canvas').hidden ? lastBode : null;
  void printCharts((q) => ({ charts: [...q.scopeCharts(sc, sim.states.get(sc.id), t), ...(bode ? q.bodeCharts(bode.pts, bode.fc, t) : [])] }));
});
$('#la-print').addEventListener('click', () => {
  const c = selectedOf('logic8');
  if (!c) return;
  const ev = sim.states.get(c.id)?.ev || [];
  void printCharts((q) => ({ charts: q.logicCharts(ev, logicNames(c), { timeDiv: c.props.timeDiv, tEnd: Math.max(sim.time, ev.at(-1)?.[0] ?? 0), label: c.label }, t) }));
});
$('#plot-print').addEventListener('click', () => {
  const lines = sim.states.get(selectedBoard()?.id)?.serial || [];
  void printCharts((q) => ({ charts: q.serialCharts(lines, t) }));
});
$('#meter-print').addEventListener('click', () => {
  const label = meter.list?.find((c) => c.id === meter.channel)?.label || t('Canlı Ölçümler');
  const buf = [...meter.buf];
  void printCharts((q) => ({ charts: q.meterCharts(buf, label, t) }));
});

$('#bode-run').addEventListener('click', async () => {
  const sc = selectedOf('scope');
  const fg = circuit.components.find((x) => x.type === 'funcgen');
  if (!sc || !fg) return toast('Bode taraması için devrede bir sinyal jeneratörü ve osiloskop gerekir (CH1: giriş, CH2: çıkış).', 'bad');
  if (sim.ensureNet().switching.length) return toast('Bu devre darbe darbe hesaplanıyor; tarama çıkışın oturmasını bekleyemez. LM2575 kullanıyorsan Benzetim ayarını “Hızlı” yap ya da Araçlar → Mühendislik analizi → Geçici hal kullan.', 'bad');
  const btn = $('#bode-run');
  btn.disabled = true;
  const cv = $('#bode-canvas');
  cv.hidden = false;
  try {
    const pts = await runBode(circuit.toJSON(), {
      fgId: fg.id,
      scopeId: sc.id,
      fmin: 10,
      fmax: 5000,
      points: 24,
      onProgress: (p) => ($('#bode-prog').textContent = `%${Math.round(p * 100)}`),
    });
    const fc = cutoff(pts);
    drawBode(cv, pts, fc);
    lastBode = { pts, fc, scope: sc.id };
    $('#bode-prog').textContent = fc ? `−3 dB ≈ ${fmt(fc, 'Hz')}` : 'tamamlandı';
  } catch (e) {
    toast(`Tarama başarısız: ${e.message}`, 'bad');
  } finally {
    btn.disabled = false;
  }
});

// ------------------------------------------------------------------ hata ayıklayıcı

let debugBoard = null;
function pausedBoard() {
  for (const c of circuit.components) {
    if (!getPart(c.type).board) continue;
    const rt = sim.states.get(c.id)?.rt;
    if (rt?.paused) return { c, rt };
  }
  return null;
}

function checkDebugger() {
  const p = pausedBoard();
  const panel = $('#debug-panel');
  if (!p) {
    if (!panel.hidden) {
      panel.hidden = true;
      setEditorExecLine(null);
    }
    debugBoard = null;
    return;
  }
  if (debugBoard !== p.c.id || panel.hidden) {
    debugBoard = p.c.id;
    if (running) {
      running = false;
      updateRunButton();
      updateBuzzers(new Map());
    }
    panel.hidden = false;
    setStatus(`${p.c.label}: satır ${p.rt.pauseLine}’de durdu. F10 adım, F8 devam.`);
  }
  const key = `${p.c.id}:${p.rt.pauseLine}:${p.rt.time}`;
  if (panel.dataset.key === key) return;
  panel.dataset.key = key;
  $('#debug-info').textContent = `${p.c.label} · satır ${p.rt.pauseLine} · ${(p.rt.millis() / 1000).toFixed(3).replace('.', ',')} s`;
  const vars = p.rt.snapshotVars();
  $('#debug-vars').innerHTML = vars.length
    ? `<table class="tbl"><thead><tr><th>Değişken</th><th>Tür</th><th>Değer</th><th></th></tr></thead><tbody>${vars
        .map((v) => `<tr><td><b>${esc(v.name)}</b></td><td>${esc(v.type)}</td><td>${esc(String(v.value))}</td><td class="muted">${v.scope}</td></tr>`)
        .join('')}</tbody></table>`
    : '<p class="muted">Görünür değişken yok.</p>';
  setEditorExecLine(p.rt.pauseLine);
}

function debugResume(step) {
  const p = pausedBoard();
  if (!p) return;
  p.rt.paused = false;
  p.rt.stepping = !!step;
  if (step) {
    // bir sonraki deyime kadar simülasyonu ilerlet (delay varsa onu da bekler)
    for (let i = 0; i < 2000 && !p.rt.paused && !p.rt.done && !sim.states.get(p.c.id)?.error; i++) sim.advance(i < 50 ? sim.h : 0.01);
    view.setResult(sim.result, sim.states);
    refreshUI();
  } else {
    running = true;
    updateRunButton();
  }
  $('#debug-panel').dataset.key = '';
}

$('#dbg-continue').addEventListener('click', () => debugResume(false));
$('#dbg-step').addEventListener('click', () => debugResume(true));
$('#dbg-code').addEventListener('click', () => {
  const p = pausedBoard();
  if (p) editCode(p.c);
});
$('#dbg-clear').addEventListener('click', () => {
  const p = pausedBoard();
  if (!p) return;
  p.c.props.breakpoints = [];
  debugResume(false);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'F8' || e.key === 'F10') {
    if (!pausedBoard()) return;
    e.preventDefault();
    debugResume(e.key === 'F10');
  }
});

// ------------------------------------------------------------------ mantık analizörü paneli

function logicNames(c) {
  return Array.from({ length: 8 }, (_, i) => {
    const pins = sim.net ? sim.boardPinsOnNet(sim.netOfTerm(c, i)) : [];
    return pins.length ? `D${i} ${pins[0].spec.pins[pins[0].t]?.name ?? ''}` : `D${i}`;
  });
}

function drawLogicPanel() {
  const c = selectedOf('logic8');
  const panel = $('#la-panel');
  panel.hidden = !c;
  if (!c) return;
  const cv = $('#la-canvas');
  const ctx = cv.getContext('2d');
  const W = cv.width;
  const H = cv.height;
  ctx.fillStyle = '#05080c';
  ctx.fillRect(0, 0, W, H);
  const st = sim.states.get(c.id);
  const ev = st?.ev || [];
  const span = c.props.timeDiv * 10;
  const tEnd = Math.max(sim.time, ev.at(-1)?.[0] ?? 0);
  const t0 = tEnd - span;
  const left = 54;
  const rowH = (H - 24) / 8;
  const X = (t) => left + ((t - t0) / span) * (W - left - 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i <= 10; i++) {
    const x = left + (i / 10) * (W - left - 8);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H - 20);
    ctx.stroke();
  }
  // kanal adları: kart pinine bağlıysa pin adı
  const names = logicNames(c);
  ctx.font = '11px ui-monospace, monospace';
  for (let ch = 0; ch < 8; ch++) {
    const yHi = 8 + ch * rowH + 4;
    const yLo = 8 + (ch + 1) * rowH - 6;
    ctx.fillStyle = '#9ca3af';
    ctx.fillText(names[ch], 4, (yHi + yLo) / 2 + 4);
    const list = ev.filter((e) => e[1] === ch);
    let lv = null;
    for (const e of list) if (e[0] <= t0) lv = e[2];
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    let x = left;
    const y = (v) => (v ? yHi : yLo);
    if (lv != null) ctx.moveTo(x, y(lv));
    for (const e of list) {
      if (e[0] <= t0) continue;
      const xe = X(e[0]);
      if (lv != null) ctx.lineTo(xe, y(lv));
      ctx.moveTo(xe, y(lv ?? e[2]));
      ctx.lineTo(xe, y(e[2]));
      lv = e[2];
      x = xe;
    }
    if (lv != null) ctx.lineTo(W - 8, y(lv));
    ctx.stroke();
  }
  ctx.fillStyle = '#6b7280';
  ctx.fillText(`${(c.props.timeDiv * 1000).toString().replace('.', ',')} ms/bölme · son ${(span * 1000).toFixed(1).replace('.', ',')} ms`, left, H - 6);
}

// ------------------------------------------------------------------ osiloskop paneli ve seri çizici

function selectedOf(type) {
  const s = view.selected;
  if (s?.kind !== 'comp') return null;
  const c = circuit.getComponent(s.id);
  return c && c.type === type ? c : null;
}

function drawScopePanel() {
  const c = selectedOf('scope');
  const panel = $('#scope-panel');
  panel.hidden = !c;
  if (!c) return;
  const cv = $('#scope-canvas');
  const st = sim.states.get(c.id);
  drawScopeCanvas(cv.getContext('2d'), cv.width, cv.height, c, st, true);
  if ((uiClock || 0) > 0.15) return;
  const buf = st?.buf || [];
  const span = c.props.timeDiv * 10;
  const tEnd = buf.at(-1)?.[0] ?? 0;
  const stats = (ch) => {
    const vs = buf.filter((b) => b[0] >= tEnd - span && b[ch] != null).map((b) => b[ch]);
    if (!vs.length) return null;
    const mx = Math.max(...vs);
    const mn = Math.min(...vs);
    const mid = (mx + mn) / 2;
    let cross = [];
    const win = buf.filter((b) => b[0] >= tEnd - span && b[ch] != null);
    for (let i = 1; i < win.length; i++) if (win[i - 1][ch] < mid && win[i][ch] >= mid) cross.push(win[i][0]);
    const f = cross.length > 1 && mx - mn > 0.05 ? (cross.length - 1) / (cross.at(-1) - cross[0]) : null;
    return { mx, mn, f };
  };
  const a = stats(1);
  const b = stats(2);
  const cell = (n, s2) =>
    s2 ? `<div><span>${n} Vpp / Vmaks</span><b>${fmt(s2.mx - s2.mn, 'V')} / ${fmt(s2.mx, 'V')}</b></div><div><span>${n} frekans</span><b>${s2.f ? fmt(s2.f, 'Hz') : '—'}</b></div>` : `<div><span>${n}</span><b>bağlı değil</b></div>`;
  $('#scope-stats').innerHTML = cell('CH1', a) + cell('CH2', b);
}

$('#serial-send').addEventListener('click', sendSerial);
$('#serial-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendSerial();
});
function sendSerial() {
  const c = selectedBoard();
  if (!c) return;
  const inp = $('#serial-input');
  const st = sim.states.get(c.id);
  if (!st) return;
  st.rx = (st.rx || '') + inp.value + $('#serial-eol').value.replace('\\n', '\n').replace('\\r', '\r');
  inp.value = '';
}
$('#st-text').addEventListener('click', () => setSerialTab('text'));
$('#st-plot').addEventListener('click', () => setSerialTab('plot'));
function setSerialTab(t) {
  serialTab = t;
  $('#st-text').classList.toggle('active', t === 'text');
  $('#st-plot').classList.toggle('active', t === 'plot');
  $('#serial').hidden = t !== 'text';
  $('#plotter').hidden = $('#plot-print').hidden = t !== 'plot';
  renderBoardPanel(true);
}

// ------------------------------------------------------------------ otomatik kayıt

function autosave() {
  try {
    const c = beforeSchool?.circuit || circuit;
    if (!c.components.length) return;
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({ app: 'devre-3b', version: 2, circuit: c.toJSON(), at: Date.now(), cloud: (beforeSchool ? beforeSchool.link : cloud?.link) || null }));
  } catch {
    /* depolama kapalı olabilir */
  }
}
setInterval(() => document.hidden || autosave(), 10000);
window.addEventListener('beforeunload', autosave);
// Arka plana geçiş (Android: uygulama değiştirme, ekran kilidi): hemen kaydet; kamera, mikrofon,
// hareket sensörleri ve ses bırakılır (pil ve gizlilik), dönüşte kaldığı yerden sürer
const onBackground = (hidden) => {
  if (hidden) {
    autosave();
    sensors.pause();
    suspendAudio(true);
  } else {
    sensors.resume();
    suspendAudio(false);
  }
};
document.addEventListener('visibilitychange', () => onBackground(document.hidden));
document.addEventListener('pause', () => onBackground(true));
document.addEventListener('resume', () => onBackground(false));

function offerRestore() {
  let saved = null;
  try {
    saved = localStorage.getItem(AUTOSAVE_KEY);
  } catch {
    return;
  }
  if (!saved) return;
  let loaded;
  try {
    loaded = parseCircuitFile(saved);
  } catch {
    return;
  }
  if (!loaded.components.length) return;
  // boş tezgâh kartındaki ilk seçenek: kaldığın yerden devam et
  const btn = $('#empty-restore');
  btn.hidden = false;
  $('#empty-projects').classList.remove('primary');
  setIcon(btn, 'undo', t('Son çalışmaya dön'));
  btn.title = loaded.name || t('Adsız devre');
  btn.onclick = () => {
    btn.hidden = true;
    $('#empty-projects').classList.add('primary');
    record();
    loadCircuit(loaded);
    try {
      cloud?.setLink(JSON.parse(saved).cloud);
    } catch {
      /* bağlantı yok */
    }
    setStatus('Son çalışman geri yüklendi.');
  };
}
$('#empty-projects').addEventListener('click', () => openPanel('presets'));
$('#empty-parts').addEventListener('click', () => openPanel('lib'));
$('#empty-lesson').addEventListener('click', () => {
  if (openLesson()) lessons.loadSetup();
  else openPanel('lessons');
});
/** Yanda açık olan, hazır devresi bulunan ders */
function openLesson() {
  const l = lessons.view === 'lesson' && !$('#pane-lessons').hidden ? lessons.lesson : null;
  return l?.setup ? l : null;
}
/** Bir ders açıkken boş tezgâhın ilk seçeneği o dersin devresi olur. */
function syncEmptyLesson() {
  const l = openLesson();
  const b = $('#empty-lesson');
  const key = l?.id || '';
  if (b.dataset.for === key) return;
  b.dataset.for = key;
  setIcon(b, l ? 'bolt' : 'lessons', t(l ? 'Başlangıç devresini kur' : 'Derse başla'));
  b.classList.toggle('primary', !!l);
  $('#empty').classList.toggle('for-lesson', !!l);
}

// ------------------------------------------------------------------ masaüstü (Electron): kaydet / aç

async function saveCircuit() {
  if (!circuit || circuit.components.length === 0) return toast('Kaydedilecek bir devre yok.', 'bad');
  try {
    const json = JSON.stringify({ app: 'devre-3b', version: 2, circuit: circuit.toJSON() }, null, 2);
    if (!window.devre?.saveCircuit) {
      // tarayıcı: dosyayı indir
      const base = (circuit.name || 'devre').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'devre';
      return saveBlob({ name: `${base}.devre`, data: json, mime: 'application/json' });
    }
    const r = await window.devre.saveCircuit(json);
    if (!r.canceled) toast(`Kaydedildi: ${r.filePath}`);
  } catch (e) {
    toast(`Kaydedilemedi: ${e.message}`, 'bad');
  }
}

async function openCircuit() {
  try {
    const r = window.devre?.openCircuit ? await window.devre.openCircuit() : await pickCircuitFile();
    if (r.canceled) return;
    const loaded = parseCircuitFile(r.content);
    record();
    loadCircuit(loaded);
    toast(`Açıldı: ${r.filePath}`);
  } catch (e) {
    toast(`Dosya açılamadı: ${e.message}`, 'bad');
  }
}

/** Tarayıcıda devre dosyası seçtirir */
function pickCircuitFile() {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.devre,.json,application/json';
    inp.addEventListener('change', async () => {
      const f = inp.files?.[0];
      resolve(f ? { canceled: false, filePath: f.name, content: await f.text() } : { canceled: true });
    });
    inp.addEventListener('cancel', () => resolve({ canceled: true }));
    inp.click();
  });
}

export function parseCircuitFile(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('dosya geçerli bir devre dosyası değil');
  }
  const c = data?.circuit;
  if (data?.app !== 'devre-3b' || !c || !Array.isArray(c.components) || !Array.isArray(c.wires)) throw new Error('dosya geçerli bir devre dosyası değil');
  const ids = new Set();
  for (const comp of c.components) {
    if (!hasPart(comp?.type) || typeof comp.id !== 'string' || !comp.pos || !Number.isFinite(comp.pos.x) || !Number.isFinite(comp.pos.z)) {
      throw new Error('bileşen verisi bozuk');
    }
    ids.add(comp.id);
  }
  for (const w of c.wires) if (!ids.has(w?.a?.id) || !ids.has(w?.b?.id)) throw new Error('kablo verisi bozuk');
  const loaded = Circuit.fromJSON(c);
  for (const w of loaded.wires) {
    for (const e of [w.a, w.b]) {
      const comp = loaded.getComponent(e.id);
      if (!(e.t >= 0 && e.t < localTerminals(comp).length)) throw new Error('kablo verisi bozuk');
    }
  }
  return loaded;
}

if (window.devre) {
  window.devre.onMenu((action) => {
    if (action === 'save') saveCircuit();
    else if (action === 'open') openCircuit();
    else if (action === 'fit') view.fitView();
    else if (action === 'check-update') manualUpdateCheck = true;
    else if (action.startsWith('export-')) exportAs(action.slice(7));
  });
}

// ------------------------------------------------------------------ otomatik güncelleme

let manualUpdateCheck = false;
let updateState = null;
function showUpdate(s) {
  updateState = s;
  const pill = $('#btn-update');
  const v = s.version ? `v${s.version}` : '';
  pill.hidden = !['downloading', 'ready', 'available-portable'].includes(s.state);
  if (s.state === 'downloading') {
    pill.textContent = `${t('Güncelleme indiriliyor')} ${v} · %${s.percent ?? 0}`;
    pill.title = t('Yeni sürüm arka planda indiriliyor; bitince yeniden başlatman istenecek.');
  } else if (s.state === 'ready') {
    pill.textContent = `${v} ${t('hazır — yeniden başlat')}`;
    pill.title = t('Tıkla: uygulama kapanır, güncellenir ve yeniden açılır. (Kapatırken de kendiliğinden kurulur.)');
  } else if (s.state === 'available-portable') {
    pill.textContent = `${t('Yeni sürüm')} ${v}`;
    pill.title = t('Taşınabilir sürüm kendini güncelleyemez: tıkla, yeni sürümü indir ve eskisinin yerine kullan.');
  }
  if (s.state === 'ready') toast(`${t('Güncelleme hazır')}: ${v}. ${t('Üst çubuktaki düğmeyle yeniden başlatabilirsin.')}`);
  if (manualUpdateCheck && ['none', 'error', 'disabled'].includes(s.state)) {
    manualUpdateCheck = false;
    toast(s.state === 'none' ? `${t('Güncelsin')} (v${s.current}).` : s.message || t('Güncelleme denetlenemedi.'), s.state === 'error' ? 'bad' : '');
  }
}
if (window.devre?.update) {
  window.devre.update.onStatus(showUpdate);
  window.devre.update.status().then(showUpdate);
  $('#btn-update').addEventListener('click', () => window.devre.update.install());
}

// ------------------------------------------------------------------ tema ve dil

const THEME_KEY = 'devre3b.theme';
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  view.setTheme(theme);
  $('#btn-theme').title = theme === 'light' ? 'Koyu tema' : 'Açık tema';
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* depolama yok */
  }
}
$('#btn-theme').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));
try {
  applyTheme(localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark');
} catch {
  applyTheme('dark');
}
$('#lang').value = savedLang();
$('#lang').addEventListener('change', (e) => {
  setLang(e.target.value);
  bomKey = '';
  renderBOM();
  strip.render();
});

// ------------------------------------------------------------------ başlangıç

fillForm(PRESETS.find((p) => p.name === 'Karma devre').form);
updateTopologyUI();
updateRunButton();
// ilk açılış boş tezgâhla: parça sürükle, proje aç ya da formu kullan
loadCircuit(new Circuit());
selectTab('lib');
setStatus('Hoş geldin! Projeler’den birini aç, Parçalar’dan parça sürükle ya da Dersler ile adım adım öğren.');
hist.clear();
updateUndoButtons();
offerRestore();
if (savedLang() === 'en') {
  setLang('en');
  strip.render();
}
// ------------------------------------------------------------------ komut paleti (Ctrl+K)

const palette = initPalette({
  placeholder: t('Komut, parça, proje veya ders ara…'),
  recentLabel: t('Son kullanılanlar'),
  getItems() {
    const items = [];
    const visible = (el) => el && !el.hidden && !el.disabled && el.offsetParent !== null;
    const strip = (s) => String(s || '').replace(/\s*\(([^)]*)\)\s*$/, '');
    const keyOf = (s) => /\(([^)]*)\)\s*$/.exec(String(s || ''))?.[1] || '';
    // üst çubuktaki komutlar
    for (const b of document.querySelectorAll('#appbar button[title]')) {
      if (!visible(b) || b.id === 'btn-palette' || b.id === 'btn-ai') continue;
      items.push({ group: t('Komutlar'), icon: ICON[b.dataset.icon] || ICON.play, label: strip(b.title), hint: keyOf(b.title), run: () => b.click() });
    }
    for (const l of document.querySelectorAll('#appbar label.tgl')) {
      const inp = l.querySelector('input');
      items.push({
        group: t('Komutlar'),
        icon: inp.checked ? ICON.checkbox : ICON.box,
        label: `${l.title}: ${inp.checked ? t('kapat') : t('aç')}`,
        run: () => {
          inp.checked = !inp.checked;
          inp.dispatchEvent(new Event('change', { bubbles: true }));
        },
      });
    }
    const exp = $('#export-menu');
    for (const o of exp.options) {
      if (!o.value) continue;
      items.push({
        group: t('Komutlar'),
        icon: ICON.export,
        label: `${exp.options[0].textContent.replace('…', '')}: ${o.textContent}`,
        run: () => {
          exp.value = o.value;
          exp.dispatchEvent(new Event('change', { bubbles: true }));
        },
      });
    }
    items.push({ group: t('Komutlar'), icon: ICON.chart, label: t('Veri analizi ve grafik çizici'), run: () => dataLab.open() });
    items.push({ group: t('Komutlar'), icon: ICON.ruler, label: t('Mühendislik analizi'), run: () => engLab.open() });
    items.push({ group: t('Komutlar'), icon: ICON.pcb, label: t('PCB tasarla (Gerber)'), run: () => pcbEditor.open() });
    items.push({ group: t('Komutlar'), icon: ICON.robot, label: t('Robot dünyası'), run: () => robotWorld.open() });
    items.push({ group: t('Komutlar'), icon: ICON.drone, label: t('Drone atölyesi'), run: () => droneShop.open() });
    items.push({ group: t('Komutlar'), icon: ICON.spark, label: t('Yapay zekâ asistanı'), hint: 'Ctrl+I', run: () => assistant.open() });
    const lng = $('#lang');
    items.push({
      group: t('Komutlar'),
      icon: ICON.globe,
      label: lng.value === 'tr' ? 'Language: English' : 'Dil: Türkçe',
      run: () => {
        lng.value = lng.value === 'tr' ? 'en' : 'tr';
        lng.dispatchEvent(new Event('change', { bubbles: true }));
      },
    });
    if (window.devre?.update) {
      items.push({
        group: t('Komutlar'),
        icon: ICON.reset,
        label: updateState?.state === 'ready' ? t('Yeniden başlat ve güncelle') : t('Güncellemeleri denetle'),
        run: () => {
          if (updateState?.state === 'ready' || updateState?.state === 'available-portable') window.devre.update.install();
          else {
            manualUpdateCheck = true;
            toast(t('Güncellemeler denetleniyor…'));
            window.devre.update.check();
          }
        },
      });
    }
    for (const q of [AUTO, ...QUALITY_KEYS]) {
      items.push({ group: t('Komutlar'), icon: q === view.qualityMode ? ICON.checkbox : ICON.box, label: `${t('Görüntü kalitesi')}: ${t(q === AUTO ? 'Otomatik' : QUALITY[q].label)}`, run: () => setQuality(q) });
    }
    // paneller
    for (const id of TABS) {
      const b = $(`#tab-${id}`);
      items.push({ group: t('Paneller'), icon: ICON[b.dataset.icon] || ICON.layout, label: b.dataset.text ? t(b.dataset.text) : b.title || b.textContent, run: () => b.click() });
    }
    // projeler
    for (const p of PROJECTS) {
      items.push({
        group: t('Projeler'),
        icon: ICON.projects,
        label: p.name,
        hint: p.group,
        keywords: p.group,
        hiddenUntilSearch: true,
        run: () => {
          if (p.form) {
            fillForm(p.form);
            generate();
          } else {
            record();
            const built = p.build();
            built.name = p.name;
            loadCircuit(built, { tidy: true });
          }
          setStatus(`“${p.name}” ${t('projesi yüklendi.')}`);
        },
      });
    }
    // parçalar (sahneye ekle)
    for (const p of allParts()) {
      if (p.hidden || p.type === 'junction') continue;
      items.push({
        group: t('Parça ekle'),
        icon: ICON.plus,
        label: partName(p),
        hint: p.category,
        keywords: `${p.type} ${p.prefix || ''} ${p.name}`,
        hiddenUntilSearch: true,
        run: () => addPart(p.type),
      });
    }
    // öğrenme içerikleri: adı yazınca doğrudan açılır
    const find = (group, icon, label, run, hint = '', keywords = '') => items.push({ group: t(group), icon, label, hint, keywords, hiddenUntilSearch: true, boost: -20, run });
    for (const l of LESSONS) {
      find('Dersler', ICON.lessons, t(l.title), () => {
        openPanel('lessons');
        lessons.open(l.id);
      }, `${t('Seviye')} ${l.level}`, l.tagline || '');
    }
    for (const c of CHAPTERS) find('El Kitabı', ICON.book, t(c.title), () => (openPanel('handbook'), handbook.openChapter(c.id)), '', c.summary);
    for (const p of HB_PAGES) find('El Kitabı', ICON[p.icon], t(p.title), () => (openPanel('handbook'), handbook.openPage(p.id)), '', p.text);
    for (const f of FAULTS) find('Tamir', ICON.wrench, t(f.title), () => (openPanel('repair'), repair.openFault(f.id)), '', f.summary);
    for (const d of DEVICES) find('Cihazlar', ICON.device, t(d.name), () => (openPanel('devices'), devices.open(d.id)), '', d.summary);
    for (const lv of QB_LEVELS) find('Sorular', ICON.quiz, `${t('Seviye')} ${lv.n}: ${t(lv.title)}`, () => (openPanel('qbank'), qbank.openLevel(lv.n)));
    for (const c of tools.calcs) find('Hesaplayıcılar', ICON[c.icon] || ICON.sigma, t(c.title), () => (openPanel('tools'), tools.show(c.id)));
    items.push({ group: t('Komutlar'), icon: ICON.sigma, label: t('Formül kartları'), run: () => tools.opts.openFormulas() });
    items.push({ group: t('Komutlar'), icon: ICON.book, label: t('Sözlük'), run: () => openGlossary() });
    if (workspace.canToggle) items.push({ group: t('Komutlar'), icon: ICON.layout, label: t(workspace.reading ? 'Tezgâhı yanda göster' : 'Okuma alanını genişlet'), run: () => workspace.toggle() });
    return items;
  },
});
$('#btn-palette').addEventListener('click', () => palette.open());
$('#btn-ai').addEventListener('click', () => assistant.toggle());

// Android: yalnız yatay, görseldeki stüdyo düzeni (üst çubuk, araç rayı, sahne, Parçalar / Ölçümler, durum çubuğu)
var androidUI = document.documentElement.classList.contains('md3')
  ? initAndroidLayout({
      view,
      t,
      openPanel: (id) => openPanel(id),
      closePanel: () => setDrawer(false),
      isPanelOpen: () => drawerOpen(),
      openCode: () => {
        const b = circuit.components.find((c) => getPart(c.type).board);
        if (!b) return toast('Devrede kart yok: önce kartlı bir devre kur (ör. Projeler → Trafik ışığı).', 'bad');
        view.select({ kind: 'comp', id: b.id });
        editCode(b);
      },
    })
  : null;
updateStatusBar();

// Masaüstü / tablet: çizim araçları ve seçili parça işlemleri sahnenin üst araç çubuğunda durur.
// Telefonda sahnenin üstündeki çip satırında (#modes) kalır; Android yatay düzeni bunları kendi rayına yerleştirir.
if (!androidUI) {
  const modes = $('#modes');
  const bars = [
    [$('#stage-modes'), ['select', 'wire', 'area', 'probe', 'solder'].map((m) => modes.querySelector(`[data-mode="${m}"]`))],
    [$('#stage-acts'), ['#tool-rotate', '#tool-delete', '#tool-note'].map((q) => $(q))],
  ];
  const phoneMq = matchMedia('(max-width: 700px)');
  const placeModes = () => {
    for (const [bar, btns] of bars) {
      bar.hidden = phoneMq.matches;
      (phoneMq.matches ? modes : bar).append(...btns);
    }
  };
  placeModes();
  phoneMq.addEventListener('change', placeModes);
} else {
  $('#stage-modes').remove();
  $('#stage-acts').remove();
}
syncActs();

window.__app = {
  get circuit() {
    return circuit;
  },
  get sim() {
    return sim;
  },
  view,
  Circuit,
  lessons,
  load: (c) => loadCircuit(c),
  addPart: (...a) => addPart(...a),
  // denetim betikleri için pencere açıcılar
  ui: {
    eng: (tab) => engLab.open(tab),
    pcb: () => pcbEditor.open(),
    robot: (o) => robotWorld.open(o),
    drone: (o) => droneShop.open(o),
    data: () => dataLab.open(),
    glossary: () => openGlossary(),
    palette: () => palette.open(),
    ai: (p) => assistant.open(p),
    code: (c) => editCode(c),
  },
  solder,
  allParts,
  // içerik paketi üreticisi (npm run content): yalnız istendiğinde yüklenir
  contentGen: () => import('./content/gen-page.js'),
};
