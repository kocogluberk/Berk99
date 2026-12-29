// İçerik paketi üreticisinin sayfa tarafı (yalnız `npm run content` sırasında yüklenir; uygulama açılışına girmez).
// Electron sürücüsü (scripts/content/gen.cjs) bu modülü window.__app.contentGen() ile alır ve işleri tek tek ister:
//  - video: projeyi kur, simülasyonu sabit adımla ilerlet, her kareyi JPEG olarak döndür (ffmpeg MP4 yapar)
//  - pdf:   belgeyi (#print-root) baskı düzeninde kur; sürücü printToPDF ile kaydeder
import { contentKey } from './index.js';
import { loadProjectLab, loadLessonExtra } from '../labs/index.js';
import { blocksHTML, bindCalcs, esc, md } from '../ui/blocks.js';

export const GEN_VER = 1;
/** PDF görünümü (ör. formül dizgisi) değişince artır (yalnız PDF'ler yeniden üretilir). */
export const PDF_VER = 3;
/** Video kurgusu değişince artır (yalnız videolar yeniden üretilir). */
export const VIDEO_VER = 2;

/** Kısa, kararlı özet (FNV-1a, 32 bit → 8 hex) */
export function hash(s) {
  let h = 0x811c9dc5;
  const str = String(s);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const A = () => window.__app;

// ---------------------------------------------------------------------------------------------- iş listesi

export async function listJobs() {
  const { PROJECTS, META } = await import('../projects.js');
  const { LESSONS, LEVELS, loadAllTheory } = await import('../lessons/index.js');
  const { CHAPTERS, loadAll } = await import('../handbook/index.js');
  const { FAULTS, loadAllFaults } = await import('../repair/index.js');
  const { allParts } = await import('../parts/index.js');
  const { datasheetOf } = await import('../parts/datasheets.js');
  await loadAllTheory();
  const chapters = await loadAll();
  const faults = await loadAllFaults();
  const videos = [];
  for (const p of PROJECTS) {
    if (p.form) continue;
    let json;
    try {
      const c = p.build();
      json = JSON.stringify(c.toJSON ? c.toJSON() : c);
    } catch {
      continue;
    }
    videos.push({ key: contentKey(p.name), name: p.name, group: p.group, hash: hash(`${GEN_VER}.${VIDEO_VER}|v|${json}`) });
  }
  const pdfs = [];
  for (const d of allParts()) {
    if (['junction', 'note'].includes(d.type)) continue;
    const ds = datasheetOf(d.type);
    pdfs.push({ kind: 'parts', key: d.type, title: d.name || d.type, hash: hash(`${GEN_VER}.2|p|${d.type}|${d.name}|${JSON.stringify(ds, fnReplacer)}`) });
  }
  for (const l of LESSONS) {
    const lv = LEVELS.find((v) => v.n === l.level);
    pdfs.push({ kind: 'lessons', key: l.id, title: `${lv ? lv.n + '. ' : ''}${l.title}`, hash: hash(`${GEN_VER}.${PDF_VER}|l|${JSON.stringify(l.theory, fnReplacer)}|${l.title}|${JSON.stringify(await loadLessonExtra(l.id))}`) });
  }
  const [{ SCENES }, { GALLERY }] = await Promise.all([import('../handbook/live/scenes.js'), import('../handbook/gallery.js')]);
  for (const [c, d] of chapters) {
    // bölümde gösterilen canlı şema ve galeri değişince de PDF yenilensin
    const used = d.sections.flatMap((s) => s.blocks).map((b) => (b.live ? SCENES.find((x) => x.id === b.live) : b.gallery ? GALLERY[b.gallery] : 0)).filter(Boolean);
    pdfs.push({ kind: 'handbook', key: c.id, title: c.title, hash: hash(`${GEN_VER}.${PDF_VER}|h2|${JSON.stringify([d, used], fnReplacer)}`) });
  }
  for (const f of FAULTS) if (faults[f.id]) pdfs.push({ kind: 'repair', key: f.id, title: f.title, hash: hash(`${GEN_VER}.${PDF_VER}|r|${JSON.stringify(faults[f.id], fnReplacer)}`) });
  const { loadAllQ } = await import('../qbank/index.js');
  for (const [lv, d] of await loadAllQ()) if (d) pdfs.push({ kind: 'qbank', key: `q${lv.n}`, title: `Soru Bankası · Seviye ${lv.n}: ${lv.title}`, hash: hash(`${GEN_VER}.${PDF_VER}|q|${JSON.stringify(d, fnReplacer)}`) });
  for (const p of PROJECTS) {
    const r = await loadProjectLab(p.name);
    if (r) pdfs.push({ kind: 'labs', key: contentKey(p.name), title: p.name, hash: hash(`${GEN_VER}.${PDF_VER}|f|${JSON.stringify(r, fnReplacer)}`) });
  }
  return { videos, pdfs };
}

function fnReplacer(_k, v) {
  return typeof v === 'function' ? String(v) : v;
}

// ---------------------------------------------------------------------------------------------- video

let vid = null;

/** Sahneyi video kaydı için hazırla: tuval sabit boyutta, arayüz gizli, döngü durmuş. */
function stageForVideo(w, h) {
  const view = A().view;
  if (!document.getElementById('cg-style')) {
    const st = document.createElement('style');
    st.id = 'cg-style';
    st.textContent = `body.cg-video #viewport{position:fixed!important;left:0;top:0;width:${w}px!important;height:${h}px!important;z-index:99999;background:#000}
      body.cg-video .css2d-label, body.cg-video .lbl, body.cg-video #toast-wrap{display:none!important}`;
    document.head.appendChild(st);
  }
  document.body.classList.add('cg-video');
  view._setLoop(false);
  view._setLoop = () => {};
  view._resize();
  return view;
}

/** Projeyi kur; kare sayısını döndür. */
export async function videoStart(name, { w = 1280, h = 720, fps = 30, seconds = 10, quality = 'high' } = {}) {
  const { PROJECTS } = await import('../projects.js');
  const { tidyLayout } = await import('../layout.js');
  const p = PROJECTS.find((q) => q.name === name);
  if (!p) throw new Error(`Proje yok: ${name}`);
  const view = stageForVideo(w, h);
  view.setQuality?.(quality);
  const c = p.build();
  c.name = p.name;
  tidyLayout(c);
  A().load(c);
  view.fitView();
  // kadraj: fitView kenarlarda pay bırakır; yörüngede yana dönünce uçtaki parçalar kesilmesin diye biraz daha uzaklaş
  {
    const tg = view.controls.target;
    view.camera.position.sub(tg).multiplyScalar(1.08).add(tg);
  }
  const sim = A().sim;
  // butonlu projeler bir şey göstersin: ilk butona 1. saniyede kısa basış
  const btn = A().circuit.components.find((x) => x.type === 'button');
  sim.timeBudget = 1e9; // kayıt gerçek zamanda değil: her kare tam hesaplansın
  sim.refresh();
  // anahtarlamalı güç kaynağı gerçek zamanda çözülemez (kare başına binlerce adım): yavaş çekim, kare başına 1 ms
  const dt = sim.net?.switching?.length ? 1e-3 : 1 / fps;
  const target = view.controls.target.clone();
  const off = view.camera.position.clone().sub(target);
  vid = { btn, view, sim, dt, fps, frames: Math.round(fps * seconds), target, r: Math.hypot(off.x, off.z), y: off.y, a0: Math.atan2(off.x, off.z) };
  return { frames: vid.frames };
}

/** i. kareyi ilerlet, çiz ve JPEG (base64) döndür. */
export function videoFrame(i) {
  const { btn, view, sim, dt, fps, frames, target, r, y, a0 } = vid;
  if (btn) {
    const t = i / fps;
    const want = t >= 1 && t < 1.25;
    if (!!btn.props.pressed !== want) {
      btn.props.pressed = want;
      sim.changed();
    }
  }
  if (i > 0) {
    try {
      sim.advance(dt);
    } catch {
      /* çözülemeyen adım: görüntü yine de kaydedilir */
    }
  }
  if (sim.result) view.setResult(sim.result, sim.states);
  // yavaş yörünge: ±13° salınım, hafif yükselip alçalma
  const t = i / Math.max(1, frames - 1);
  const a = a0 + Math.sin(t * Math.PI * 2) * 0.22;
  view.camera.position.set(target.x + Math.sin(a) * r, y * (1 + 0.05 * Math.cos(t * Math.PI * 2)), target.z + Math.cos(a) * r);
  view.camera.lookAt(target);
  view.renderer.shadowMap.needsUpdate = true;
  const t0 = performance.now();
  view._syncWireEnds();
  if (view.renderer.shadowMap.enabled) view._fitShadow();
  view._renderFrame();
  const t1 = performance.now();
  // WebGL tuvalini aynı görevde 2B tuvale kopyala → JPEG (PNG kodlaması atlanır)
  const src = view.renderer.domElement;
  if (!cvs) cvs = document.createElement('canvas');
  if (cvs.width !== src.width || cvs.height !== src.height) {
    cvs.width = src.width;
    cvs.height = src.height;
  }
  cvs.getContext('2d').drawImage(src, 0, 0);
  const out = cvs.toDataURL('image/jpeg', 0.9).split(',')[1];
  vid.tRender = (vid.tRender || 0) + (t1 - t0);
  vid.tEnc = (vid.tEnc || 0) + (performance.now() - t1);
  return out;
}

let cvs = null;

export function videoStats() {
  return vid ? { render: Math.round(vid.tRender || 0), enc: Math.round(vid.tEnc || 0) } : null;
}

export function videoEnd() {
  vid = null;
}

// ---------------------------------------------------------------------------------------------- PDF

const PRINT_CSS = `
@page { size: A4; margin: 16mm 14mm 18mm 14mm; }
body.cg-print { background:#fff !important; }
body.cg-print > *:not(#print-root) { display:none !important; }
#print-root { display:block; color:#16182a; font: 10.5pt/1.5 Inter, system-ui, sans-serif; }
#print-root h1 { font-size: 20pt; margin: 0 0 4mm; color:#2b2f6b; }
#print-root .pr-sub { color:#555; margin: 0 0 6mm; font-size: 10pt; }
#print-root .pr-brand { color:#6b5bd6; font-weight:700; letter-spacing:.04em; font-size:9pt; text-transform:uppercase; }
#print-root h2 { font-size: 14pt; margin: 7mm 0 2mm; color:#2b2f6b; break-after: avoid; }
#print-root h3 { font-size: 12pt; break-after: avoid; }
#print-root table { border-collapse: collapse; width: 100%; margin: 2mm 0; font-size: 9.5pt; break-inside: avoid; }
#print-root th, #print-root td { border: 0.3mm solid #c9cbe0; padding: 1.2mm 2mm; text-align: left; vertical-align: top; }
#print-root th { background: #eef0fb; }
#print-root svg { max-width: 100%; height: auto; break-inside: avoid; }
#print-root figure, #print-root .ls-fig, #print-root .ls-box, #print-root .ls-ex, #print-root pre { break-inside: avoid; }
#print-root details > summary { display: none; }
#print-root .ls-self details > summary { display: block; margin-top: 2mm; break-after: avoid; }
#print-root .ls-self > .hint { display: none; }
#print-root .ls-self details, #print-root .hl-static { break-inside: avoid; }
#print-root .hl-static .hl-stage svg { max-height: 165mm; }
#print-root .calc, #print-root .ls-calc { border: 0.3mm dashed #c9cbe0; padding: 2mm; }
#print-root input { border: none; background: transparent; font: inherit; width: 5em; }
#print-root button { display: none; }
#print-root .pr-hero { width: 100%; max-height: 70mm; object-fit: contain; border-radius: 3mm; background: #eef0fb; margin-bottom: 4mm; }
`;

function printRoot() {
  let root = document.getElementById('print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'print-root';
    document.body.appendChild(root);
    const st = document.createElement('style');
    st.textContent = PRINT_CSS;
    document.head.appendChild(st);
  }
  document.documentElement.dataset.theme = 'light';
  document.body.classList.add('cg-print');
  document.body.classList.remove('cg-video');
  return root;
}

const head = (title, sub) => `<div class="pr-brand">Arcyra</div><h1>${esc(title)}</h1>${sub ? `<p class="pr-sub">${sub}</p>` : ''}`;

/** Belgeyi #print-root içine kur; { title } döndür. */
export async function printPrepare(kind, key) {
  const root = printRoot();
  let html = '';
  let title = key;
  let bind = null;
  if (kind === 'lessons') {
    const { LESSONS, LEVELS, loadTheory } = await import('../lessons/index.js');
    const l = LESSONS.find((x) => x.id === key);
    await loadTheory(l.level);
    const lv = LEVELS.find((v) => v.n === l.level);
    title = l.title;
    html = head(l.title, lv ? `Seviye ${lv.n} · ${esc(lv.title || '')}` : '') + `<div class="ls-theory">${blocksHTML(l.theory || [])}</div>`;
    if (l.steps?.length) html += `<h2>Uygulama adımları</h2><ol>${l.steps.map((s) => `<li>${md(s.text || s.title || '')}</li>`).join('')}</ol>`;
    const x = await loadLessonExtra(key);
    const ul = (h, xs) => (xs?.length ? `<h2>${h}</h2><ul>${xs.map((q) => `<li>${esc(q)}</li>`).join('')}</ul>` : '');
    if (x) {
      const { reportHTML } = await import('../ui/projects-panel.js');
      html += `${ul('Nerede kullanılır?', x.uses)}<h2>Laboratuvar föyü</h2>${reportHTML(x.lab)}${ul('Daha ileri', x.extend)}`;
    }
    bind = (r) => bindCalcs(r.querySelector('.ls-theory'), l.theory || []);
  } else if (kind === 'handbook') {
    const [{ CHAPTERS, loadChapter }, { fillStatic }] = await Promise.all([import('../handbook/index.js'), import('../handbook/blocks-extra.js')]);
    const c = CHAPTERS.find((x) => x.id === key);
    const d = await loadChapter(key);
    title = c.title;
    html = head(c.title, 'Elektrikçinin El Kitabı · ' + esc(c.summary)) + `<div class="ls-theory hb-body">${d.sections.map((s, k) => `<section class="hb-sec" data-i="${k}"><h2>${k + 1}. ${md(s.title)}</h2>${blocksHTML(s.blocks)}</section>`).join('')}</div>`;
    if (d.quiz) html += `<h2>Bölüm sınavı</h2><ol class="hb-qp">${d.quiz.map((q) => `<li><b>${md(q.q)}</b><ul>${q.o.map((x, i) => `<li>${'ABCD'[i]}) ${md(x)}</li>`).join('')}</ul></li>`).join('')}</ol><h2>Cevap anahtarı</h2><ol class="hb-qa">${d.quiz.map((q) => `<li><b>${'ABCD'[q.a]}.</b> ${md(q.why)}</li>`).join('')}</ol>`;
    bind = async (r) => {
      d.sections.forEach((s, k) => bindCalcs(r.querySelector(`.hb-sec[data-i="${k}"]`), s.blocks));
      await fillStatic(r);
    };
  } else if (kind === 'qbank') {
    const { QB_LEVELS, loadQLevel } = await import('../qbank/index.js');
    const { levelHTML } = await import('../ui/qbank-panel.js');
    const lv = QB_LEVELS.find((x) => `q${x.n}` === key);
    const d = await loadQLevel(lv.n);
    title = `Soru Bankası · Seviye ${lv.n}`;
    html = head(`Soru Bankası · Seviye ${lv.n}: ${esc(lv.title)}`, `${d.lessons.length} ders · ${d.lessons.reduce((a, L) => a + L.questions.length, 0)} soru · çözümler açık`) + `<div class="hb-body qb-print">${levelHTML(lv, d)}</div>`;
    bind = (r) => {
      r.querySelectorAll('details').forEach((x) => (x.open = true));
      d.lessons.forEach((L) => {
        const el = r.querySelector(`#qb-${CSS.escape(L.id)}`);
        if (el && L.intro) bindCalcs(el, L.intro);
      });
    };
  } else if (kind === 'repair') {
    const { faultById, loadFault } = await import('../repair/index.js');
    const f = faultById(key);
    const d = await loadFault(key);
    title = f.title;
    html = head(f.title, 'Tamir Atölyesi · ' + esc(f.summary || '')) + `<div class="ls-theory hb-body">${d.sections.map((s, k) => `<section class="hb-sec" data-i="${k}"><h2>${k + 1}. ${md(s.title)}</h2>${blocksHTML(s.blocks)}</section>`).join('')}</div>`;
    bind = (r) => d.sections.forEach((s, k) => bindCalcs(r.querySelector(`.hb-sec[data-i="${k}"]`), s.blocks));
  } else if (kind === 'parts') {
    const { datasheetPrintHTML } = await import('../ui/datasheet.js');
    const { getPart } = await import('../parts/index.js');
    const def = getPart(key);
    title = def.name || key;
    let img = '';
    try {
      const { partImage } = await import('../ui/part-thumbs.js');
      const u = partImage(key);
      if (u) img = `<img class="pr-hero" src="${u}" alt="">`;
    } catch {
      /* küçük resim üretilemedi */
    }
    html = head(title, `Teknik bilgi kartı · ${esc(def.category || '')}`) + img + (await datasheetPrintHTML(key));
  } else if (kind === 'labs') {
    const { PROJECTS, META } = await import('../projects.js');
    const { reportHTML } = await import('../ui/projects-panel.js');
    const p = PROJECTS.find((q) => contentKey(q.name) === key);
    title = p.name;
    html = head(p.name, 'Laboratuvar föyü') + (META[p.name]?.desc ? `<p>${esc(META[p.name].desc)}</p>` : '') + reportHTML(await loadProjectLab(p.name));
  } else throw new Error(`Bilinmeyen tür: ${kind}`);
  root.innerHTML = html;
  root.querySelectorAll('details').forEach((d) => (d.open = true));
  try {
    await bind?.(root);
  } catch {
    /* hesap aracı bağlanamadı: girişler yine görünür */
  }
  // görseller yüklensin (tembel yüklenen görsel ekrana girmeden hiç yüklenmez, beklemek sonsuza kadar sürer)
  const imgs = [...root.querySelectorAll('img')];
  imgs.forEach((im) => (im.loading = 'eager'));
  const all = Promise.all(imgs.map((im) => (im.complete ? 0 : new Promise((r) => ((im.onload = r), (im.onerror = r))))));
  await Promise.race([all, new Promise((r) => setTimeout(r, 20000))]);
  await document.fonts?.ready;
  return { title };
}

export function printEnd() {
  document.body.classList.remove('cg-print');
  const r = document.getElementById('print-root');
  if (r) r.innerHTML = '';
}
