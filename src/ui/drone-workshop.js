// Drone atölyesi penceresi: Tasarla (parça seçimi + hesaplar), Uç (3B elle uçuş), PID ayarı (test manevraları),
// Görev (kodla otonom uçuş). Tüm fizik src/drone/* içinde saf modüllerde; bu dosya yalnızca arayüz ve çizim.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CATALOG, EXTRAS, PRESETS } from '../drone/catalog.js';
import { analyze, curves, defaultBatPos } from '../drone/design.js';
import { DroneBody, qEuler } from '../drone/dynamics.js';
import { FlightController, stepFlight, MODES, PID_PROFILES } from '../drone/fc.js';
import { MISSIONS, MISSION_API, MissionRun, rankScore } from '../drone/mission.js';
import { MANEUVERS, runManeuver } from '../drone/tune.js';
import { makePost } from './world-post.js';
import { makeWorldRenderer, applyBackdrop, shadowSize } from './world-render.js';
import { wmat } from '../models/real/textures.js';
import { buildDroneModel, buildFlyWorld, buildFieldTable, addSky, buildRover, buildVictim, buildSearchArea, buildSlung, buildParcel } from './drone-scene.js';
import { highlight } from './editor.js';
import { t } from '../i18n.js';
import { smoothDampAngle } from './follow-cam.js';
import { ICON } from './icons.js';

/** Paylaşılan (önbellekli) doku malzemelerine dokunmadan malzeme ve dokularını serbest bırakır */
function disposeMat(m) {
  if (m.userData?.shared) return;
  m.map?.dispose();
  m.dispose();
}

const W_COLORS = ['#8b7cf6', '#06b6d4', '#22c55e', '#f59e0b', '#ef4444', '#eab308', '#ec4899', '#64748b', '#94a3b8'];
const fmtShift = (v) => (v === 0 ? 'ortada' : `${Math.abs(v)} mm ${v > 0 ? 'öne' : 'geriye'}`);

const KEY = {
  design: 'devre3b.droneDesign',
  best: 'devre3b.droneBest',
  board: 'devre3b.droneBoard',
  code: 'devre3b.droneCode.',
  pid: 'devre3b.dronePid',
  lap: 'devre3b.droneLap',
};
function store() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}
const load = (k, d) => {
  try {
    const v = store()?.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  try {
    store()?.setItem(k, JSON.stringify(v));
  } catch {
    /* depolama kapalı */
  }
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const R2D = 180 / Math.PI;
const nf = (v, d = 1) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d).replace('.', ','));
const TL = (v) => `${Math.round(v).toLocaleString('tr-TR')} ₺`;

const CAT_LABEL = { frame: 'Gövde', motor: 'Motor', prop: 'Pervane', esc: 'ESC', battery: 'Pil', fc: 'Uçuş kartı' };
/** Seçili parçanın kısa teknik özeti. */
function partInfo(cat, p) {
  switch (cat) {
    case 'frame':
      return `${p.arms} kol · ${p.wheelbase} mm · ${p.weight} g · en çok ${p.maxProp}" pervane · ${p.material}`;
    case 'motor':
      return `${p.kv} KV · Rm ${nf(p.rm * 1000, 0)} mΩ · I₀ ${nf(p.i0)} A · en çok ${p.imax} A · ${p.weight} g · ${p.cells[0]}–${p.cells[1]}S · stator ${p.stator}`;
    case 'prop':
      return `${p.d}" çap · ${p.pitch}" adım · ${p.blades} kanat · ${p.weight} g`;
    case 'esc':
      return `${p.amps} A · ${p.kind === 'aio' ? 'kart üstü' : p.kind === '4in1' ? '4in1' : 'tekli (motor başına)'} · ${p.cells[0]}–${p.cells[1]}S · ${p.proto} · ${p.weight} g`;
    case 'battery':
      return `${p.cells}S ${p.chem === 'liion' ? 'Li-ion' : 'LiPo'} · ${p.mah} mAh · ${p.c}C (${nf((p.mah / 1000) * p.c, 0)} A) · ${nf(p.rcell * 1000, 1)} mΩ/hücre · ${p.weight} g`;
    case 'fc':
      return `${p.mcu} · ${p.gyro} · ${p.loop / 1000} kHz döngü · ${p.weight} g`;
    default:
      return '';
  }
}

// ------------------------------------------------------------------ grafik
/**
 * Basit çizgi grafiği. series: [{ x[], y[], color, label, dash, width }]. cursor: x (imleç).
 * Dönüş: { x2v } piksel → x dönüşümü (imleç için).
 */
function plot(cv, series, o = {}) {
  if (!cv?.isConnected) return { x2v: () => 0 };
  cv._chart = { series, o }; // yazdırma için
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.max(60, cv.clientWidth);
  const H = Math.max(60, cv.clientHeight);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const css = getComputedStyle(cv);
  const fg = css.color || '#ccc';
  const L = 44;
  const R = 10;
  const T = o.title ? 22 : 10;
  const B = 26;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const s of series)
    for (let i = 0; i < s.x.length; i++) {
      const y = s.y[i];
      if (!Number.isFinite(y)) continue;
      x0 = Math.min(x0, s.x[i]);
      x1 = Math.max(x1, s.x[i]);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  if (o.yMin != null) y0 = Math.min(y0, o.yMin);
  if (o.yMax != null) y1 = Math.max(y1, o.yMax);
  if (!Number.isFinite(x0)) {
    x0 = 0;
    x1 = 1;
    y0 = 0;
    y1 = 1;
  }
  if (y1 - y0 < 1e-9) {
    y0 -= 1;
    y1 += 1;
  }
  const pad = (y1 - y0) * 0.08;
  y0 -= pad;
  y1 += pad;
  const X = (x) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
  const Y = (y) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  // ızgara
  const nice = (span, n) => {
    const raw = span / n;
    const p = 10 ** Math.floor(Math.log10(raw));
    const m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  };
  g.font = '10.5px system-ui, sans-serif';
  g.fillStyle = fg;
  g.strokeStyle = 'rgba(128,128,128,0.18)';
  g.lineWidth = 1;
  const sy = nice(y1 - y0, 4);
  g.textAlign = 'right';
  g.textBaseline = 'middle';
  for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) {
    g.beginPath();
    g.moveTo(L, Y(v));
    g.lineTo(W - R, Y(v));
    g.stroke();
    g.globalAlpha = 0.75;
    g.fillText(Math.abs(v) < 1e-9 ? '0' : +v.toPrecision(4) + '', L - 4, Y(v));
    g.globalAlpha = 1;
  }
  const sx = nice(x1 - x0, 6);
  g.textAlign = 'center';
  g.textBaseline = 'top';
  for (let v = Math.ceil(x0 / sx) * sx; v <= x1 + 1e-9; v += sx) {
    g.beginPath();
    g.moveTo(X(v), T);
    g.lineTo(X(v), H - B);
    g.stroke();
    g.globalAlpha = 0.75;
    g.fillText(+v.toPrecision(4) + '', X(v), H - B + 4);
    g.globalAlpha = 1;
  }
  if (o.xLabel) {
    g.textAlign = 'right';
    g.globalAlpha = 0.6;
    g.fillText(t(o.xLabel), W - R, H - 12);
    g.globalAlpha = 1;
  }
  if (o.title) {
    g.textAlign = 'left';
    g.textBaseline = 'top';
    g.font = '600 11.5px system-ui, sans-serif';
    g.fillText(t(o.title), L, 4);
    g.font = '10.5px system-ui, sans-serif';
  }
  for (const b of o.bands || []) {
    g.fillStyle = b.color;
    g.fillRect(X(b.from), T, X(b.to) - X(b.from), H - T - B);
  }
  // seriler
  for (const s of series) {
    g.strokeStyle = s.color;
    g.lineWidth = s.width || 1.6;
    g.setLineDash(s.dash || []);
    g.globalAlpha = s.alpha ?? 1;
    g.beginPath();
    let pen = false;
    for (let i = 0; i < s.x.length; i++) {
      const y = s.y[i];
      if (!Number.isFinite(y)) {
        pen = false;
        continue;
      }
      if (pen) g.lineTo(X(s.x[i]), Y(y));
      else g.moveTo(X(s.x[i]), Y(y));
      pen = true;
    }
    g.stroke();
    g.globalAlpha = 1;
  }
  g.setLineDash([]);
  for (const m of o.marks || []) {
    g.fillStyle = m.color || fg;
    g.beginPath();
    g.arc(X(m.x), Y(m.y), 3.5, 0, Math.PI * 2);
    g.fill();
    if (m.label) {
      g.textAlign = 'left';
      g.textBaseline = 'bottom';
      g.fillText(t(m.label), X(m.x) + 5, Y(m.y) - 3);
    }
  }
  // gösterge
  let lx = W - R;
  g.textBaseline = 'middle';
  g.textAlign = 'right';
  for (const s of [...series].reverse()) {
    if (!s.label) continue;
    const lab = t(s.label);
    const w = g.measureText(lab).width;
    g.fillStyle = fg;
    g.fillText(lab, lx, T + 6);
    g.fillStyle = s.color;
    g.fillRect(lx - w - 14, T + 4, 10, 3);
    lx -= w + 24;
  }
  // imleç
  if (o.cursor != null && o.cursor >= x0 && o.cursor <= x1) {
    const cx = X(o.cursor);
    g.strokeStyle = fg;
    g.globalAlpha = 0.5;
    g.beginPath();
    g.moveTo(cx, T);
    g.lineTo(cx, H - B);
    g.stroke();
    g.globalAlpha = 1;
    const rows = [];
    for (const s of series) {
      if (!s.label || !s.x.length) continue;
      let k = 0;
      let best = Infinity;
      for (let i = 0; i < s.x.length; i++) {
        const d = Math.abs(s.x[i] - o.cursor);
        if (d < best) {
          best = d;
          k = i;
        }
      }
      rows.push([s.color, `${s.label}: ${nf(s.y[k], Math.abs(s.y[k]) < 10 ? 2 : 1)}`]);
    }
    const bw = 8 + Math.max(...rows.map((r) => g.measureText(r[1]).width), 40) + 16;
    const bx = cx + bw + 8 < W ? cx + 6 : cx - bw - 6;
    g.fillStyle = 'rgba(15,17,30,0.86)';
    g.fillRect(bx, T + 16, bw, 14 * rows.length + 22);
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.fillText(`${o.xLabel || 'x'} = ${nf(o.cursor, 3)}`, bx + 6, T + 26);
    rows.forEach(([c, t], i) => {
      g.fillStyle = c;
      g.fillRect(bx + 6, T + 38 + i * 14, 8, 3);
      g.fillStyle = '#fff';
      g.fillText(t, bx + 18, T + 40 + i * 14);
    });
  }
  return { x2v: (px) => x0 + ((px - L) / (W - L - R)) * (x1 - x0) };
}

/** Görev kodu renklendirme: C + drone API adları. */
const API_WORDS = new Set(
  MISSION_API.flatMap(([tr, en]) => [...tr.matchAll(/[A-Za-z_]\w*(?=\()/g)].map((m) => m[0]).concat(en.split('/'))).filter((w) => w && !/^\W/.test(w)),
);
/** Görev editörü tamamlama listesi: Türkçe ve İngilizce komut adları + Serial + C anahtar sözcükleri. */
const MISSION_COMPLETIONS = (() => {
  const out = [];
  for (const [sig, en, desc] of MISSION_API) {
    const sigs = sig.split(/,\s*(?=[a-zA-Z]+\()/);
    const ens = en.split('/');
    sigs.forEach((sg, i) => {
      const name = sg.slice(0, sg.indexOf('('));
      const args = sg.slice(sg.indexOf('('));
      out.push({ name, ins: `${name}(`, sig: sg, desc });
      const e = ens[i] || ens[0];
      if (e && e !== name) out.push({ name: e, ins: `${e}(`, sig: `${e}${args}`, desc: `${desc} (= ${name})` });
    });
  }
  out.push(
    { name: 'Serial.println', ins: 'Serial.println(', sig: 'Serial.println(x)', desc: 'Seri ekrana yaz, satır sonu ekle.' },
    { name: 'Serial.print', ins: 'Serial.print(', sig: 'Serial.print(x)', desc: 'Seri ekrana yaz.' },
  );
  for (const k of ['for', 'while', 'if', 'else', 'int', 'float', 'return', 'break', 'void']) out.push({ name: k, ins: k, sig: k, desc: 'C anahtar sözcüğü', kw: true });
  return out;
})();

/**
 * Textarea'ya hafif kod tamamlama: yazılan sözcüğe uyan komutlar imlecin altında listelenir.
 * ↑/↓ seç, Enter/Tab yerleştir, Esc kapat. Dönüş: { key(e) → olayı tükettiyse true, hide() }
 */
function attachMissionComplete(ta, onChange) {
  // gövdeye takılır (editör kutusu taşanı keser); önceki editörden kalan liste silinir
  document.querySelectorAll('body > .dw-ac').forEach((b) => b.remove());
  const box = document.createElement('div');
  box.className = 'dw-ac';
  box.setAttribute('role', 'listbox');
  box.hidden = true;
  document.body.appendChild(box);
  let items = [];
  let idx = 0;
  let from = 0;
  let charW = 0;
  const hide = () => {
    box.hidden = true;
    items = [];
  };
  const word = () => {
    const pos = ta.selectionStart;
    if (pos !== ta.selectionEnd) return null;
    const before = ta.value.slice(0, pos);
    const m = /[A-Za-z_][\w.]*$/.exec(before);
    if (!m) return null;
    // yorum ve metin içinde önerme
    const line = before.slice(before.lastIndexOf('\n') + 1);
    if (line.includes('//') || (line.split('"').length - 1) % 2) return null;
    return { text: m[0], start: pos - m[0].length };
  };
  const render = () => {
    box.innerHTML = items
      .map(
        (c, i) =>
          `<div role="option" class="dw-aci${i === idx ? ' on' : ''}" data-i="${i}" aria-selected="${i === idx}"><code>${esc(c.sig)}</code><small>${esc(c.desc)}</small></div>`,
      )
      .join('');
    box.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
  };
  const place = () => {
    const cs = getComputedStyle(ta);
    if (!charW) {
      const g = document.createElement('canvas').getContext('2d');
      g.font = `${cs.fontSize} ${cs.fontFamily}`;
      charW = g.measureText('MMMMMMMMMM').width / 10 || 7.5;
    }
    const before = ta.value.slice(0, from);
    const line = before.split('\n').length;
    const col = before.length - before.lastIndexOf('\n') - 1;
    const lh = parseFloat(cs.lineHeight) || 19;
    const r = ta.getBoundingClientRect();
    const x = r.left + parseFloat(cs.paddingLeft) + col * charW - ta.scrollLeft;
    const y = r.top + parseFloat(cs.paddingTop) + line * lh - ta.scrollTop;
    const W = innerWidth;
    const H = innerHeight;
    box.style.left = `${Math.max(4, Math.min(x, W - Math.min(300, W - 8) - 4))}px`;
    // alt kenara sığmazsa satırın üstüne aç
    if (H - y < 150 && y - lh > 150) {
      box.style.top = '';
      box.style.bottom = `${H - y + lh + 2}px`;
    } else {
      box.style.bottom = '';
      box.style.top = `${Math.min(y + 2, H - 60)}px`;
    }
  };
  const update = () => {
    const w = word();
    if (!w || w.text.length < 2) return hide();
    const q = w.text.toLowerCase();
    const list = MISSION_COMPLETIONS.filter((c) => c.name.toLowerCase().startsWith(q) && c.name !== w.text);
    const more = MISSION_COMPLETIONS.filter((c) => !c.kw && !list.includes(c) && c.name.toLowerCase().includes(q) && q.length >= 3);
    items = [...list, ...more].slice(0, 8);
    if (!items.length) return hide();
    from = w.start;
    idx = 0;
    box.hidden = false;
    render();
    place();
  };
  const accept = (c) => {
    const pos = ta.selectionStart;
    ta.setRangeText(c.ins, from, pos, 'end');
    // ()'yi tamamla: argümansız komutta kapat
    if (c.ins.endsWith('(') && /\(\)$/.test(c.sig) && ta.value[ta.selectionStart] !== ')') ta.setRangeText(')', ta.selectionStart, ta.selectionStart, 'end');
    hide();
    onChange();
    ta.focus();
  };
  box.addEventListener('mousedown', (e) => {
    const el = e.target.closest('.dw-aci');
    if (!el) return;
    e.preventDefault();
    accept(items[+el.dataset.i]);
  });
  ta.addEventListener('input', update);
  ta.addEventListener('blur', () => setTimeout(hide, 120));
  ta.addEventListener('click', hide);
  return {
    hide,
    place: () => !box.hidden && place(),
    key(e) {
      if (box.hidden || !items.length) return false;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        idx = (idx + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
        render();
      } else if (e.key === 'Enter' || e.key === 'Tab') accept(items[idx]);
      else if (e.key === 'Escape') hide();
      else return false;
      e.preventDefault();
      e.stopPropagation();
      return true;
    },
  };
}

function hlMission(code) {
  return highlight(code, 'c')
    .split(/(<span[^>]*>[\s\S]*?<\/span>)/)
    .map((part, i) => (i % 2 ? part : part.replace(/\b[A-Za-z_]\w*\b/g, (w) => (API_WORDS.has(w) ? `<span class="tk-fn dw-api">${w}</span>` : w))))
    .join('');
}

// ------------------------------------------------------------------ pencere
export class DroneWorkshop {
  /** @param modal #drone-modal  @param o { occlude(on), toast(m,k), save({name,data,mime}) } */
  constructor(modal, o = {}) {
    this.m = modal;
    this.o = o;
    this.tab = 'design';
    const def = { ...PRESETS.fs5 };
    delete def.name;
    this.sel = { ...def, ...load(KEY.design, {}) };
    this.sel.extras = [...(this.sel.extras || [])];
    this.cam = 'follow';
    this.keys = new Set();
    this.sticks = { l: { x: 0, y: 0, id: null }, r: { x: 0, y: 0, id: null } };
    this.thrStick = 0.5;
    this.wind = { speed: 0, dir: 225, gust: 0.3 };
    this.flyMode = 'alt';
    this.misId = 'halka';
    this.misSpeed = 1;
    this.pidAxis = 'roll';
    this.pidProfile = 'dengeli';
    this.pidState = load(KEY.pid, null);
    this.tuneRes = null;
    this.tunePrev = null;
    modal.innerHTML = `
      <div class="modal-card dw-card" role="dialog" aria-modal="true" aria-label="Drone atölyesi">
        <div class="modal-head dw-head">
          <div><h2>${ICON.drone} Drone atölyesi</h2><p class="muted">Parçaları seç, itkiyi ve uçuş süresini hesapla, 3B uç, PID'i ayarla, kodla otonom görev yaz.</p></div>
          <div class="dw-tabs" role="tablist">
            <button type="button" role="tab" data-tab="design">${ICON.parts} Tasarla</button>
            <button type="button" role="tab" data-tab="fly">${ICON.sliders} Uç</button>
            <button type="button" role="tab" data-tab="pid">${ICON.chart} PID ayarı</button>
            <button type="button" role="tab" data-tab="mission">${ICON.code} Görev</button>
          </div>
          <button type="button" class="ds-close" title="Kapat (Esc)">${ICON.close}</button>
        </div>
        <div class="dw-body">
          <div class="dw-main">
            <div class="dw-view"><div class="dw-canvas"></div>
              <div class="dw-hud no-i18n" hidden></div>
              <canvas class="dw-horizon" width="130" height="130" hidden></canvas>
              <div class="dw-motors no-i18n" hidden></div>
              <div class="dw-banner" hidden></div>
              <div class="dw-stick dw-stick-l" hidden><i></i></div>
              <div class="dw-stick dw-stick-r" hidden><i></i></div>
              <pre class="dw-serial no-i18n" hidden></pre>
            </div>
            <div class="dw-charts"></div>
          </div>
          <aside class="dw-side"></aside>
        </div>
      </div>`;
    const $ = (s) => modal.querySelector(s);
    this.$ = $;
    $('.ds-close').onclick = () => this.close();
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    modal.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => this.setTab(b.dataset.tab)));
    document.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.close();
        return;
      }
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (this.tab !== 'fly') return;
      const k = e.code;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(k);
      if (k === 'Space') this._toggleArm();
      if (k === 'KeyR') this._resetFlight();
      if (k === 'KeyT') this._takeoff();
      if (k === 'KeyL') this.fc?.land();
      if (k === 'KeyH') this.fc?.armed && this.fc.setMode('rth');
      if (k === 'KeyC') this.setCam({ follow: 'fpv', fpv: 'top', top: 'free', free: 'follow' }[this.cam]);
      const mk = { Digit1: 'acro', Digit2: 'angle', Digit3: 'alt', Digit4: 'pos' }[k];
      if (mk) this._setFlyMode(mk);
    });
    document.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    this._initSticks();
  }

  get isOpen() {
    return !this.m.hidden;
  }

  /** Derslerin okuduğu özet (globalThis.__droneShop.lessonStats()) */
  lessonStats() {
    const A = this.analysis || analyze(this.sel);
    return {
      sel: { ...this.sel },
      design: A,
      tune: this.tuneRes ? { kind: this.tuneRes.kind, metrics: this.tuneRes.metrics } : null,
      mission: this.lastMission || null,
      flight: this.flight ? { t: this.flight.t, maxAlt: this.flight.maxAlt || 0, modeT: this.flight.modeT || 0, rings: this.flight.rings?.size || 0, mode: this.fc?.mode } : null,
      tab: this.tab,
    };
  }

  /** Görevlerin puanladığı durum: tasarım, geçerli PID ve görev kodları */
  challengeState() {
    const ps = this.pidState || { profile: 'dengeli', pid: {} };
    const prof = PID_PROFILES[ps.profile] || PID_PROFILES.dengeli;
    const cur = (ax) => ({ ...prof[ax], ...(ps.pid?.[ax] || {}) });
    const pid = { roll: cur('roll'), pitch: cur('pitch'), yaw: cur('yaw'), rate: ps.pid?.rate ?? prof.rate, angle: ps.pid?.angle ?? prof.angle };
    const codes = {};
    for (const id of Object.keys(MISSIONS)) codes[id] = this._missionCode(id);
    return { sel: { ...this.sel, extras: [...(this.sel.extras || [])] }, pid, profile: ps.profile, codes };
  }

  /** Görev başlangıcı: tasarımı, PID'i ve görev kodunu yükle */
  applyState(st) {
    if (st.sel) {
      this.sel = { ...st.sel, extras: [...(st.sel.extras || [])] };
      this._designChanged(false);
    }
    if (st.pid) {
      this.pidState = { profile: st.profile || 'dengeli', pid: JSON.parse(JSON.stringify(st.pid)) };
      save(KEY.pid, this.pidState);
    }
    for (const [id, code] of Object.entries(st.codes || {})) store()?.setItem(KEY.code + id, code);
  }

  open({ tab, mission, preset, state } = {}) {
    globalThis.__droneShop = this;
    this.m.hidden = false;
    this.o.occlude?.(true);
    if (state) this.applyState(state);
    if (preset && PRESETS[preset]) this.applyPreset(preset, false);
    if (mission && MISSIONS[mission]) this.misId = mission;
    this._mount();
    // HD doku yüklenince boşta duran uçuş görünümü de yeniden çizilsin
    if (!this._onHD) {
      this._onHD = () => (this._dirty = Math.max(this._dirty || 0, 2));
      addEventListener('arcyra-hd-texture', this._onHD);
    }
    this.setTab(tab || this.tab);
  }

  close() {
    this.m.hidden = true;
    document.querySelectorAll('body > .dw-ac').forEach((b) => (b.hidden = true));
    this.o.occlude?.(false);
    this.keys.clear();
    this.misRun = null;
    if (this._onHD) removeEventListener('arcyra-hd-texture', this._onHD);
    this._onHD = null;
    this._unmount();
  }

  setTab(tab) {
    this.tab = tab;
    this.m.querySelectorAll('[data-tab]').forEach((b) => {
      b.classList.toggle('on', b.dataset.tab === tab);
      b.setAttribute('aria-selected', b.dataset.tab === tab);
    });
    const card = this.$('.dw-card');
    card.dataset.tab = tab;
    this.keys.clear();
    for (const s of ['.dw-hud', '.dw-horizon', '.dw-motors']) this.$(s).hidden = tab !== 'fly';
    this.$('.dw-serial').hidden = tab !== 'mission';
    this.$('.dw-banner').hidden = true;
    const touch = this.coarse || matchMedia('(pointer: coarse)').matches;
    this.$('.dw-stick-l').hidden = this.$('.dw-stick-r').hidden = !(tab === 'fly' && touch);
    if (tab === 'design') this._renderDesign();
    else if (tab === 'fly') this._renderFly();
    else if (tab === 'pid') this._renderPid();
    else this._renderMission();
    this._dirty = 3;
  }

  // ============================================================ TASARLA
  applyPreset(id, render = true) {
    const p = { ...PRESETS[id] };
    delete p.name;
    this.sel = { ...p, extras: [...p.extras] };
    this._designChanged(render);
  }

  _designChanged(render = true) {
    save(KEY.design, this.sel);
    this.selVer = (this.selVer || 0) + 1;
    this.flight = null;
    this.misRun = null;
    if (render && this.tab === 'design') this._renderDesign();
    this._buildDroneMesh();
  }

  _renderDesign() {
    const side = this.$('.dw-side');
    const sel = this.sel;
    const A = analyze(sel);
    this.analysis = A;
    const opt = (cat) =>
      Object.entries(CATALOG[cat])
        .map(([k, p]) => `<option value="${k}" ${sel[cat] === k ? 'selected' : ''}>${esc(p.name)} — ${TL(p.price || 0)}</option>`)
        .join('');
    side.innerHTML = `
      <label class="rw-field">Hazır tasarım
        <select class="dw-preset"><option value="">— seç —</option>${Object.entries(PRESETS)
          .map(([k, p]) => `<option value="${k}">${esc(p.name)}</option>`)
          .join('')}</select></label>
      ${Object.keys(CAT_LABEL)
        .map(
          (cat) => `<label class="rw-field dw-part">${CAT_LABEL[cat]}
        <select data-cat="${cat}">${opt(cat)}</select>
        <small class="dw-pinfo">${esc(partInfo(cat, CATALOG[cat][sel[cat]] || Object.values(CATALOG[cat])[0]))}</small></label>`,
        )
        .join('')}
      <h4>Ekipman</h4>
      <div class="dw-extras">${Object.entries(EXTRAS)
        .map(
          ([k, e]) =>
            `<label class="rw-check"><input type="checkbox" data-ex="${k}" ${sel.extras.includes(k) ? 'checked' : ''}> ${esc(e.name)} <span class="muted">${e.weight} g</span></label>`,
        )
        .join('')}</div>
      <label class="rw-field">Faydalı yük: <b class="dw-payv">${sel.payload || 0} g</b>
        <input type="range" class="dw-payload" min="0" max="1500" step="10" value="${sel.payload || 0}"></label>
      <h4>Pil yerleşimi</h4>
      <div class="rw-seg dw-batpos">${[
        ['top', 'Üstte'],
        ['bottom', 'Altta'],
      ]
        .map(([k, n]) => `<button type="button" data-bat="${k}" class="${(sel.batPos || defaultBatPos(sel)) === k ? 'on' : ''}">${n}</button>`)
        .join('')}</div>
      <label class="rw-field">İleri/geri kaydır: <b class="dw-bsv">${fmtShift(sel.batShift || 0)}</b>
        <input type="range" class="dw-bshift" min="-40" max="40" step="2" value="${sel.batShift || 0}"></label>
      <h4>Ağırlık dağılımı</h4>
      <div class="dw-wbars">${this._weightBars(A)}</div>
      ${this._balanceInfo(A)}
      <p class="muted dw-note">Fiyatlar yaklaşık (2026), yalnızca karşılaştırma içindir. Hesaplar deniz seviyesi, 25 °C, pil %85 dolu kabul eder.</p>`;
    side.querySelector('.dw-preset').onchange = (e) => e.target.value && this.applyPreset(e.target.value);
    side.querySelectorAll('[data-cat]').forEach(
      (s) =>
        (s.onchange = () => {
          this.sel[s.dataset.cat] = s.value;
          this._designChanged();
        }),
    );
    side.querySelectorAll('[data-ex]').forEach(
      (c) =>
        (c.onchange = () => {
          const k = c.dataset.ex;
          this.sel.extras = c.checked ? [...new Set([...this.sel.extras, k])] : this.sel.extras.filter((x) => x !== k);
          this._designChanged();
        }),
    );
    side.querySelectorAll('[data-bat]').forEach(
      (b) =>
        (b.onclick = () => {
          this.sel.batPos = b.dataset.bat;
          this._designChanged();
        }),
    );
    const bs = side.querySelector('.dw-bshift');
    bs.oninput = () => (side.querySelector('.dw-bsv').textContent = fmtShift(+bs.value));
    bs.onchange = () => {
      this.sel.batShift = +bs.value;
      this._designChanged();
    };
    this._drawDonut(side.querySelector('.dw-donut'), A);
    const pl = side.querySelector('.dw-payload');
    pl.oninput = () => (side.querySelector('.dw-payv').textContent = `${pl.value} g`);
    pl.onchange = () => {
      this.sel.payload = +pl.value;
      this._designChanged();
    };
    // ana alan: 3B önizleme + kartlar + grafikler
    const ch = this.$('.dw-charts');
    const lvl = { err: ICON.warn, warn: ICON.warn, info: ICON.info, ok: ICON.check };
    const card = (k, v, sub = '', cls = '') => `<div class="dw-stat ${cls}"><span>${k}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const twCls = A.tw < 2 ? 'bad' : A.tw < 3 ? 'warn' : 'good';
    ch.innerHTML = `
      <div class="dw-stats">
        ${card('Kalkış ağırlığı', `${Math.round(A.weight.total)} g`, A.weight.total < 250 ? '250 g altı' : '')}
        ${card('Tam gaz itki', `${Math.round((A.full.thrust / 9.81) * 1000)} g`, `motor başına ${Math.round((A.full.motor.T / 9.81) * 1000)} g`)}
        ${card('İtki / ağırlık', nf(A.tw, 1), A.tw >= 8 ? 'yarış/freestyle' : A.tw >= 4 ? 'çevik' : A.tw >= 2 ? 'sakin uçuş' : 'yetersiz', twCls)}
        ${card('Askı gazı', `%${Math.round(A.hoverThr * 100)}`, `${nf(A.hover.Ibat, 1)} A · ${Math.round(A.hover.Ibat * A.hover.V)} W`, A.hoverThr > 0.7 ? 'bad' : A.hoverThr > 0.5 ? 'warn' : '')}
        ${card('Uçuş süresi', `${nf(A.tHover, 1)} dk`, `agresif ${nf(A.tAgg, 1)} dk`)}
        ${card('Verim (askı)', `${nf(A.effHover, 1)} g/W`)}
        ${card('Tam gaz akım', `${Math.round(A.full.Ibat)} A`, `pil yükü ${nf(A.cLoad, 0)}C / ${A.parts.battery.c}C`, A.cLoad > A.parts.battery.c * 2 ? 'bad' : A.cLoad > A.parts.battery.c ? 'warn' : '')}
        ${card('Motor akımı', `${nf(A.full.motor.I, 1)} A`, `ESC ${A.parts.esc.amps} A · motor ${A.parts.motor.imax} A`, A.full.motor.I > A.parts.esc.amps ? 'bad' : '')}
        ${card('Pil sarkması', `${nf(A.full.Voc - A.full.V, 2)} V`, `${nf(A.full.V / A.parts.battery.cells, 2)} V/hücre tam gazda`)}
        ${card('En yüksek hız', `${Math.round(A.vmaxKmh)} km/s`)}
        ${card('Pervane ucu', `Mach ${nf(A.tipMach, 2)}`, `${Math.round(A.full.motor.rpm).toLocaleString('tr-TR')} dev/dk`, A.tipMach > 0.6 ? 'warn' : '')}
        ${card('Motor ısısı', `${Math.round(A.heatFull)} W`, `askıda ${nf(A.heatHover, 1)} W bakır kaybı`, A.heatFull > 2.5 * A.parts.motor.weight ? 'warn' : '')}
        ${card('Toplam fiyat', TL(A.price))}
      </div>
      <ul class="dw-warns">${A.warn.map((w) => `<li class="${w.level}">${lvl[w.level] || ''} ${esc(w.text)}</li>`).join('')}</ul>
      <div class="dw-plots">
        <canvas class="dw-plot" data-k="thrust"></canvas>
        <canvas class="dw-plot" data-k="amps"></canvas>
        <canvas class="dw-plot" data-k="eff"></canvas>
      </div>
      <button type="button" class="small dw-plotprint">${ICON.print} Grafikleri yazdır</button>`;
    ch.querySelector('.dw-plotprint').onclick = () => this._printPlots('Drone tasarım grafikleri');
    const cv = curves(sel, 24);
    const xs = cv.map((c) => c.throttle * 100);
    const hoverX = A.hoverThr * 100;
    const draw = () => {
      const w = (A.weight.total * 1) | 0;
      const [a, b, c] = ch.querySelectorAll('.dw-plot');
      plot(a, [{ x: xs, y: cv.map((c) => c.thrustG), color: '#8b7cf6', label: 'itki (g)' }, { x: [0, 100], y: [w, w], color: '#ef4444', dash: [4, 4], label: 'ağırlık' }], {
        title: 'Gaz → toplam itki',
        xLabel: 'gaz %',
        marks: [{ x: hoverX, y: w, label: 'askı', color: '#ef4444' }],
        yMin: 0,
      });
      plot(b, [{ x: xs, y: cv.map((c) => c.amps), color: '#f59e0b', label: 'pil akımı (A)' }, { x: xs, y: cv.map((c) => c.volts), color: '#22c55e', label: 'pil gerilimi (V)' }], {
        title: 'Gaz → akım ve sarkma',
        xLabel: 'gaz %',
        yMin: 0,
      });
      plot(c, [{ x: xs.slice(2), y: cv.slice(2).map((c) => c.eff), color: '#06b6d4', label: 'verim (g/W)' }], { title: 'Gaz → verim', xLabel: 'gaz %', yMin: 0 });
    };
    requestAnimationFrame(draw);
    this._redrawCharts = draw;
    this._buildDesignScene();
  }

  _weightBars(A) {
    const tot = A.weight.total;
    const rows = A.weight.items.filter(([, w]) => w > 0);
    const cols = W_COLORS;
    return `<div class="dw-wdonut"><canvas class="dw-donut" width="120" height="120" aria-label="Ağırlık pasta grafiği"></canvas>
      <ul class="dw-wlist">${rows
        .map(([n, w], i) => `<li><i style="background:${cols[i % cols.length]}"></i>${esc(n)}<span>${nf(w, w < 10 ? 1 : 0)} g · %${Math.round((w / tot) * 100)}</span></li>`)
        .join('')}</ul></div>`;
  }

  /** Halka (donut) grafik: parçaların ağırlık payları; ortada toplam. */
  _drawDonut(cv, A) {
    if (!cv) return;
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const S = 120;
    cv.width = S * dpr;
    cv.height = S * dpr;
    cv.style.width = cv.style.height = `${S}px`;
    const g = cv.getContext('2d');
    if (!g) return;
    g.scale(dpr, dpr);
    const rows = A.weight.items.filter(([, w]) => w > 0);
    const tot = A.weight.total;
    let a = -Math.PI / 2;
    rows.forEach(([, w], i) => {
      const da = (w / tot) * Math.PI * 2;
      g.beginPath();
      g.arc(S / 2, S / 2, 56, a, a + da);
      g.arc(S / 2, S / 2, 34, a + da, a, true);
      g.closePath();
      g.fillStyle = W_COLORS[i % W_COLORS.length];
      g.fill();
      a += da;
    });
    const css = getComputedStyle(cv);
    g.fillStyle = css.color || '#e5e7eb';
    g.textAlign = 'center';
    g.font = '600 15px system-ui, sans-serif';
    g.fillText(`${Math.round(tot)} g`, S / 2, S / 2 + 2);
    g.font = '10px system-ui, sans-serif';
    g.globalAlpha = 0.7;
    g.fillText('toplam', S / 2, S / 2 + 16);
  }

  /** Ağırlık merkezi ve askıda motor yükleri. */
  _balanceInfo(A) {
    const b = A.balance;
    const side = Math.abs(b.x) < 0.5 ? 'tam ortada' : `${nf(Math.abs(b.x), 1)} mm ${b.x > 0 ? 'önde' : 'arkada'}`;
    const cls = b.maxLoad > 1.12 ? 'warn' : 'good';
    const bars = b.loads
      .map((l, i) => `<span title="Motor ${i + 1}: askıda ×${nf(l, 2)}"><small>×${nf(l, 2)}</small><i style="height:${Math.round((l / b.maxLoad) * 60)}%"></i><small>M${i + 1}${b.x !== 0 ? (Math.abs(b.loads[i] - 1) < 1e-6 ? '' : l > 1 ? ' ön' : ' arka') : ''}</small></span>`)
      .join('');
    return `<div class="dw-cg ${cls}">
      <p><b>Ağırlık merkezi:</b> ${side} · ${nf(Math.abs(b.z), 0)} mm ${b.z >= 0 ? 'motor tablasının üstünde' : 'altında'}</p>
      <p class="muted">Ön motorlar yükün %${Math.round(b.front * 100)}'ini taşır; en yüklü motor eşit payın ×${nf(b.maxLoad, 2)} katını taşır.</p>
      <div class="dw-loads" aria-label="Motor başına askı yükü">${bars}</div>
    </div>`;
  }

  // ============================================================ UÇ
  _renderFly() {
    const side = this.$('.dw-side');
    this.$('.dw-charts').innerHTML = '';
    const hasGps = this.sel.extras.includes('gps');
    side.innerHTML = `
      <div class="dw-flyacts">
        <button type="button" class="primary dw-arm"></button>
        <button type="button" class="dw-to" title="Otomatik kalkış (T)">${ICON.up} Kalkış</button>
        <button type="button" class="dw-land" title="Bulunduğun yere in (L)">${ICON.down} İn</button>
        <button type="button" class="dw-rth" title="Eve dön (H)" ${hasGps ? '' : 'disabled'}>${ICON.home} Eve dön</button>
      </div>
      <div class="dw-flyacts2"><button type="button" class="dw-reset" title="Kalkış pistine al (R)">${ICON.reset} Baştan</button>
      <button type="button" class="dw-flycsv" title="Son 30 saniyenin kara kutu kaydı: hedef/ölçülen açısal hız, PID terimleri, motorlar, pil">${ICON.download} Uçuş kaydı (CSV)</button><button type="button" class="dw-flyprint" title="Uçuş kaydının grafiklerini yazdır">${ICON.print} Yazdır</button></div>
      <h4>Uçuş modu</h4>
      <div class="rw-seg dw-modes">${['acro', 'angle', 'alt', 'pos']
        .map((m, i) => `<button type="button" data-mode="${m}" title="${esc(MODES[m].name)} (${i + 1})" ${m === 'pos' && !hasGps ? 'disabled' : ''}>${MODES[m].short}</button>`)
        .join('')}</div>
      <p class="muted dw-note dw-modehelp"></p>
      <h4>Kamera</h4>
      <div class="rw-seg dw-cams">${[
        ['follow', 'Takip'],
        ['fpv', 'FPV'],
        ['top', 'Üstten'],
        ['free', 'Serbest'],
      ]
        .map(([k, n]) => `<button type="button" data-cam="${k}">${n}</button>`)
        .join('')}</div>
      <label class="rw-field">FPV kamera açısı: <b class="dw-fpvv">${this.fpvTilt ?? 25}°</b><input type="range" class="dw-fpv" min="0" max="50" value="${this.fpvTilt ?? 25}"></label>
      <h4>Rüzgâr</h4>
      <label class="rw-field">Hız: <b class="dw-wv">${nf(this.wind.speed, 1)} m/s</b><input type="range" class="dw-wind" min="0" max="12" step="0.5" value="${this.wind.speed}"></label>
      <label class="rw-field">Yönden esiyor: <b class="dw-wdv">${this.wind.dir}°</b><input type="range" class="dw-wdir" min="0" max="345" step="15" value="${this.wind.dir}"></label>
      <label class="rw-field">Hamle (türbülans): <b class="dw-gv">%${Math.round(this.wind.gust * 100)}</b><input type="range" class="dw-gust" min="0" max="1" step="0.1" value="${this.wind.gust}"></label>
      <label class="rw-check"><input type="checkbox" class="dw-trail" ${this.showTrail !== false ? 'checked' : ''}> Uçuş izi</label>
      <h4>Arıza testi</h4>
      <label class="rw-field">Motor <select class="dw-fm"></select></label>
      <div class="dw-flyacts2 dw-faults">
        <button type="button" data-fault="motor" title="Motor ya da ESC yanar: o kolun itkisi tamamen kesilir">${ICON.bolt} Motoru kes</button>
        <button type="button" data-fault="prop" title="Pervane ucu kırılır: o motorun itkisi %40 düşer">${ICON.warn} Pervaneyi kır</button>
        <button type="button" data-fault="fix" title="Bütün arızaları onar">${ICON.wrench} Onar</button>
      </div>
      <p class="muted dw-note">Quad tek motorla dengesini kaybeder; heksa bir motoru giderse uçuş kartı ESC devrinden arızayı anlar ve kalan beş motorla uçmaya devam eder. Havada dene!</p>
      <h4>Kumanda (Mode 2)</h4>
      <ul class="dw-keys muted">
        <li><kbd>W</kbd><kbd>S</kbd> gaz / tırmanma · <kbd>A</kbd><kbd>D</kbd> yaw</li>
        <li><kbd>↑</kbd><kbd>↓</kbd> pitch · <kbd>←</kbd><kbd>→</kbd> roll</li>
        <li><kbd>Boşluk</kbd> silahla/kapat · <kbd>T</kbd> kalkış · <kbd>L</kbd> in · <kbd>H</kbd> eve dön</li>
        <li><kbd>1</kbd>–<kbd>4</kbd> mod · <kbd>C</kbd> kamera · <kbd>R</kbd> baştan</li>
        <li>Oyun kumandası (gamepad) da çalışır: sol çubuk gaz/yaw, sağ çubuk pitch/roll, A silahla.</li>
      </ul>`;
    const $ = (s) => side.querySelector(s);
    $('.dw-arm').onclick = () => this._toggleArm();
    $('.dw-to').onclick = () => this._takeoff();
    $('.dw-land').onclick = () => this.fc?.land();
    $('.dw-rth').onclick = () => this.fc?.armed && this.fc.setMode('rth');
    $('.dw-reset').onclick = () => this._resetFlight();
    $('.dw-flyprint').onclick = () => this.o.print?.((q) => ({ title: t('Drone uçuş kaydı'), charts: q.flightCharts(this.fc?.bb?.rows || [], t) }));
    $('.dw-flycsv').onclick = () => {
      const csv = this.fc?.bb?.csv();
      if (!csv) return this.o.toast?.('Henüz uçuş kaydı yok: önce uç.', 'warn');
      this.o.save?.({ name: `drone-ucus-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`, data: csv, mime: 'text/csv', filters: [{ name: 'CSV', extensions: ['csv'] }] });
    };
    side.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => this._setFlyMode(b.dataset.mode)));
    side.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => this.setCam(b.dataset.cam)));
    $('.dw-fpv').oninput = (e) => {
      this.fpvTilt = +e.target.value;
      $('.dw-fpvv').textContent = `${this.fpvTilt}°`;
    };
    const wind = () => {
      this.wind.speed = +$('.dw-wind').value;
      this.wind.dir = +$('.dw-wdir').value;
      this.wind.gust = +$('.dw-gust').value;
      $('.dw-wv').textContent = `${nf(this.wind.speed, 1)} m/s`;
      $('.dw-wdv').textContent = `${this.wind.dir}°`;
      $('.dw-gv').textContent = `%${Math.round(this.wind.gust * 100)}`;
      this._applyWind();
    };
    $('.dw-wind').oninput = $('.dw-wdir').oninput = $('.dw-gust').oninput = wind;
    side.querySelectorAll('[data-fault]').forEach(
      (b) =>
        (b.onclick = () => {
          const body = this.body;
          if (!body) return;
          const i = +$('.dw-fm').value;
          const k = b.dataset.fault;
          if (k === 'motor') body.failMotor(i);
          else if (k === 'prop') body.damageProp(i, 0.6);
          else {
            body.repair();
            if (this.fc) {
              this.fc.lost.fill(false);
              this.fc._lostT.fill(0);
              for (const w of [...this.fc.warnings]) if (/^Motor \d+ arızalı/.test(w)) this.fc.warnings.delete(w);
            }
          }
          this._flash(k === 'motor' ? `M${i + 1} kesildi` : k === 'prop' ? `M${i + 1} pervanesi kırıldı (itki −%40)` : 'Arızalar onarıldı');
          this._dirty = Math.max(this._dirty || 0, 2);
        }),
    );
    $('.dw-trail').onchange = (e) => {
      this.showTrail = e.target.checked;
      if (this.world) this.world.trail.visible = this.showTrail;
    };
    if (!this.flight || this.flight.ver !== this.selVer) this._resetFlight();
    $('.dw-fm').innerHTML = this.body.u.map((_, i) => `<option value="${i}">M${i + 1}</option>`).join('');
    this._buildWorldScene('fly');
    this.setCam(this.cam);
    this._syncFlyUi();
  }

  _windVec() {
    // "yönden esiyor" (meteoroloji): 0° = kuzeyden (güneye doğru eser). Dünya: x doğu, z güney.
    const a = (this.wind.dir * Math.PI) / 180;
    const s = this.wind.speed;
    return [-Math.sin(a) * s, 0, Math.cos(a) * s];
  }

  _applyWind() {
    if (this.body) {
      this.body.opts.wind = this._windVec();
      this.body.opts.gust = this.wind.gust * (this.wind.speed > 0 ? 1 : 0);
    }
    this.world?.setWind(this._windVec());
    this._dirty = Math.max(this._dirty || 0, 2);
  }

  _resetFlight() {
    this.body = new DroneBody(this.sel, { wind: this._windVec(), gust: this.wind.speed > 0 ? this.wind.gust : 0, seed: 3 });
    this.body.obstacles = MISSIONS.halka.obstacles();
    this.fc = new FlightController(this.sel);
    if (this.pidState) {
      this.fc.setProfile(this.pidState.profile || 'dengeli');
      this.fc.setPid(this.pidState.pid || {});
    }
    this.flight = { ver: this.selVer, t: 0, rings: new Set(), nextRing: 1, lapStart: null };
    this.fc.setMode(this.flyMode === 'pos' && !this.fc.hasGps ? 'alt' : this.flyMode);
    this.thrStick = this.fc.mode === 'acro' || this.fc.mode === 'angle' ? 0 : 0.5;
    this.afterTakeoff = false;
    this.world?.trailClear();
    this._trailAt = 0;
    this._lastEv = 0;
    this.$('.dw-banner').hidden = true;
    this._syncFlyUi();
  }

  _setFlyMode(m) {
    if (!this.fc) return;
    if (!this.fc.setMode(m)) {
      this.o.toast?.('Bu mod GPS ister: Tasarla sekmesinden GPS ekle.', 'warn');
      return;
    }
    this.flyMode = m;
    this.afterTakeoff = false;
    const abs = m === 'acro' || m === 'angle';
    // mod değişiminde gaz çubuğu: irtifa modlarında orta = tut; elle modlarda askı gazından başla
    this.thrStick = abs ? (this.fc.armed ? this.fc.uh : 0) : 0.5;
    this._syncFlyUi();
  }

  _toggleArm() {
    const fc = this.fc;
    if (!fc) return;
    if (fc.armed) {
      fc.disarm('Elle');
    } else {
      if (this.body.crashed) this._resetFlight();
      if (this.fc.mode === 'acro' || this.fc.mode === 'angle') this.thrStick = 0;
      this.fc.setRC({ thr: this.thrStick });
      const r = this.fc.arm();
      if (!r.ok) this.o.toast?.(`Silahlanamadı: ${r.reason}`, 'warn');
    }
    this._syncFlyUi();
  }

  _takeoff() {
    if (!this.fc) return;
    if (this.body.crashed) this._resetFlight();
    const r = this.fc.takeoff(3);
    if (!r.ok) {
      this.o.toast?.(`Kalkış olmadı: ${r.reason}`, 'warn');
      return;
    }
    this.afterTakeoff = true;
    this.thrStick = 0.5;
    this._syncFlyUi();
  }

  _syncFlyUi() {
    this._dirty = Math.max(this._dirty || 0, 2);
    if (this.tab !== 'fly' || !this.fc) return;
    const side = this.$('.dw-side');
    const arm = side.querySelector('.dw-arm');
    if (!arm) return;
    arm.textContent = this.fc.armed ? 'Motorları kapat' : 'Silahla';
    arm.classList.toggle('danger', this.fc.armed);
    side.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === this.fc.mode));
    side.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === this.cam));
    const help = {
      acro: 'Akro: çubuk dönüş HIZINI verir; bırakınca drone o açıda kalır. Gaz tamamen sende. Ustalar için.',
      angle: 'Açı: çubuk eğim açısını verir; bırakınca düzelir. Gaz sende: askı gazını bul.',
      alt: 'İrtifa tut: barometre yüksekliği korur; W/S tırmanma hızıdır. Rüzgârda sürüklenir.',
      pos: 'Konum tut (GPS): çubuklar hız komutudur; bırakınca drone olduğu yerde durur.',
      auto: 'Otomatik: uçuş kartı hedefe uçuyor.',
      land: 'İniş: yere değince motorlar kapanır.',
      rth: 'Eve dönüş: güvenli yüksekliğe çıkar, kalkış noktasına uçar ve iner.',
    };
    side.querySelector('.dw-modehelp').textContent = help[this.fc.mode] || '';
  }

  _readInput(dt) {
    const k = this.keys;
    const b = (c) => (k.has(c) ? 1 : 0);
    let roll = b('ArrowRight') - b('ArrowLeft');
    let pitch = b('ArrowUp') - b('ArrowDown');
    let yaw = b('KeyD') - b('KeyA');
    let thrAx = b('KeyW') - b('KeyS');
    // klavye yumuşatma
    const sm = (this._sm = this._sm || { roll: 0, pitch: 0, yaw: 0 });
    const a = Math.min(1, dt * 7);
    sm.roll += (roll - sm.roll) * a;
    sm.pitch += (pitch - sm.pitch) * a;
    sm.yaw += (yaw - sm.yaw) * a;
    roll = sm.roll;
    pitch = sm.pitch;
    yaw = sm.yaw;
    const abs = this.fc.mode === 'acro' || this.fc.mode === 'angle';
    let thr = null;
    // dokunmatik çubuklar
    const S = this.sticks;
    if (S.l.id != null || S.r.id != null || this._touchUsed) {
      if (S.r.id != null) {
        roll = S.r.x;
        pitch = -S.r.y;
      }
      if (S.l.id != null) {
        yaw = S.l.x;
        thr = abs ? clamp(0.5 - S.l.y * 0.5, 0, 1) : 0.5 - S.l.y * 0.5;
        this._touchUsed = true;
      } else if (this._touchUsed && abs) thr = this.thrStick;
    }
    // oyun kumandası
    const pads = navigator.getGamepads?.() || [];
    this._padActive = S.l.id != null || S.r.id != null;
    for (const gp of pads) {
      if (!gp || !gp.connected) continue;
      const dz = (v) => (Math.abs(v) < 0.08 ? 0 : v);
      const ax = gp.axes;
      if (ax.some((v) => Math.abs(v) >= 0.08)) this._padActive = true;
      yaw = dz(ax[0]) || yaw;
      roll = dz(ax[2] ?? 0) || roll;
      pitch = -dz(ax[3] ?? 0) || pitch;
      const ly = dz(ax[1]);
      if (ly) thr = abs ? clamp((1 - ly) / 2, 0, 1) : 0.5 - ly * 0.5;
      const A = gp.buttons[0]?.pressed;
      if (A && !this._gpA) this._toggleArm();
      this._gpA = A;
      break;
    }
    if (thr == null) {
      if (abs) this.thrStick = clamp(this.thrStick + thrAx * 0.45 * dt, 0, 1);
      else this.thrStick = 0.5 + 0.5 * thrAx;
      thr = this.thrStick;
    } else this.thrStick = thr;
    return { thr, roll, pitch, yaw };
  }

  _flyStep(dt) {
    const fc = this.fc;
    const body = this.body;
    const rc = this._readInput(dt);
    // kalkış bitince elle kipe geç (kumanda geri gelir)
    if (this.afterTakeoff && fc.mode === 'auto' && fc.navDone) {
      this.afterTakeoff = false;
      fc.setMode(fc.hasGps ? 'pos' : 'alt');
      this.thrStick = 0.5;
      rc.thr = 0.5;
      this._syncFlyUi();
    }
    const auto = fc.mode === 'auto' || fc.mode === 'land' || fc.mode === 'rth';
    if (!auto) fc.setRC(rc);
    else fc.rc.t = fc.t; // otomatik kipte kumanda kaybı sayılmaz
    const n0 = body.events.length;
    const f0 = fc.events.length;
    stepFlight(body, fc, Math.min(dt, 0.05));
    this.flight.t += Math.min(dt, 0.05);
    this.flight.maxAlt = Math.max(this.flight.maxAlt || 0, body.pos[1]);
    if (fc.mode !== 'acro' && fc.mode !== 'angle' && fc.armed) this.flight.modeT = (this.flight.modeT || 0) + Math.min(dt, 0.05);
    for (let i = n0; i < body.events.length; i++) {
      const ev = body.events[i];
      if (ev.type === 'ring') this._ringLap(ev.id);
      if (ev.type === 'ring' && !this.flight.rings.has(ev.id)) {
        this.flight.rings.add(ev.id);
        if (ev.id !== 1 && ev.id !== 4) this._flash(`⭕ ${ev.id}. halkadan geçtin`);
      }
      if (ev.type === 'crash') this._banner(`${ev.reason} — <b>R</b> ya da Baştan`, 'bad');
    }
    let ui = false;
    for (let i = f0; i < fc.events.length; i++) {
      const ev = fc.events[i];
      if (ev.type === 'failsafe' || ev.type === 'warn') this._flash(`${ev.reason || ev.text || ev.kind}`);
      if (ev.type === 'motorLost') this._flash(`Uçuş kartı: M${ev.motor + 1} devri yok, mikser kalan motorlara geçti`);
      if (ev.type === 'arm-fail') this._flash(`Silahlanamadı: ${ev.reason}`);
      if (ev.type === 'disarm' && ev.reason !== 'Elle') this._flash(`Motorlar kapandı: ${ev.reason}`);
      if (/arm|disarm|mode/.test(ev.type)) ui = true;
    }
    if (ui) this._syncFlyUi();
  }

  _banner(html, cls = '') {
    const b = this.$('.dw-banner');
    b.innerHTML = html;
    b.className = `dw-banner ${cls}`;
    b.hidden = false;
  }

  /** Halka yarışı: 1 → 2 → 3 → 4 sırasıyla geçilince tur süresi; en iyi süre saklanır. */
  _ringLap(id) {
    const F = this.flight;
    if (id === 1) {
      F.nextRing = 2;
      F.lapStart = F.t;
      this._flash('Halka turu başladı: 2 → 3 → 4');
      return;
    }
    if (id !== F.nextRing || F.lapStart == null) return;
    F.nextRing++;
    if (id < 4) return;
    const lap = F.t - F.lapStart;
    F.lapStart = null;
    F.nextRing = 1;
    let best = null;
    try {
      best = Number(store()?.getItem(KEY.lap)) || null;
      if (!best || lap < best) store()?.setItem(KEY.lap, String(lap));
    } catch {
      /* depolama yok */
    }
    const rec = !best || lap < best;
    F.lastLap = lap;
    this._flash(rec ? `🏁 Halka turu ${nf(lap, 1)} s — yeni rekor!` : `🏁 Halka turu ${nf(lap, 1)} s (en iyi ${nf(best, 1)} s)`);
  }

  _flash(text) {
    clearTimeout(this._flashT);
    this._banner(esc(text));
    this._flashT = setTimeout(() => {
      if (!this.body?.crashed) this.$('.dw-banner').hidden = true;
    }, 2500);
  }

  _flyHud() {
    const fc = this.fc;
    const b = this.body;
    if (!fc) return;
    const eu = qEuler(b.q);
    const hs = Math.hypot(b.vel[0], b.vel[2]);
    const cells = this.analysis?.parts?.battery?.cells || fc.cells;
    const pct = Math.round(b.soc * 100);
    const thr = fc.out.length ? fc.out.reduce((s, x) => s + x, 0) / fc.out.length : 0;
    const mm = Math.floor(this.flight.t / 60);
    const ss = Math.floor(this.flight.t % 60);
    const warn = [...(fc.warnings || [])];
    this.$('.dw-hud').innerHTML = [
      `<span class="${fc.armed ? 'arm' : ''}">${fc.armed ? '● SİLAHLI' : '○ güvende'}</span>`,
      `<span>${MODES[fc.mode]?.short || fc.mode}</span>`,
      `<span>↕ ${nf(b.pos[1], 1)} m</span>`,
      `<span>${ICON.next} ${nf(hs, 1)} m/s</span>`,
      `<span>⇡ ${nf(b.vel[1], 1)} m/s</span>`,
      `<span class="${pct < 25 ? 'bad' : ''}">${ICON.bolt} ${nf(b.vbat, 2)} V (${nf(b.vbat / cells, 2)}/h) · %${pct}</span>`,
      `<span>${nf(b.Ibat, 1)} A · ${Math.round(b.mah)} mAh</span>`,
      `<span>gaz %${Math.round(thr * 100)}</span>`,
      `<span>${ICON.clock} ${mm}:${String(ss).padStart(2, '0')}</span>`,
      this.wind.speed ? `<span>${ICON.wind} ${nf(this.wind.speed, 1)} m/s</span>` : '',
      this.flight.rings.size ? `<span>⭕ ${this.flight.rings.size}/4</span>` : '',
      this.flight.lapStart != null ? `<span class="warn">${ICON.clock} ${nf(this.flight.t - this.flight.lapStart, 1)} s → ${this.flight.nextRing}</span>` : this.flight.lastLap != null ? `<span>🏁 ${nf(this.flight.lastLap, 1)} s</span>` : '',
      fc.failsafe ? `<span class="bad">FAILSAFE: ${esc(fc.failsafe)}</span>` : '',
      ...warn.map((w) => `<span class="warn">${ICON.warn} ${esc(w)}</span>`),
    ].join('');
    // motor çubukları
    this.$('.dw-motors').innerHTML = fc.out
      .map((u, i) => {
        const dead = this.body.motorOff[i];
        const hurt = this.body.propEff[i] < 1;
        const col = dead ? '#6b7280' : u > 0.97 ? '#ef4444' : hurt ? '#f59e0b' : '#8b7cf6';
        const h = dead ? 100 : Math.round(clamp(u, 0, 1) * 100);
        return `<div title="M${i + 1}${dead ? ' ✕' : hurt ? ' ⚠' : ''}"><i style="height:${h}%;background:${col}${dead ? ';opacity:.45' : ''}"></i><small>${dead ? '✕' : i + 1}</small></div>`;
      })
      .join('');
    this._horizon(eu);
  }

  /** Yapay ufuk (attitude indicator). */
  _horizon(eu) {
    const cv = this.$('.dw-horizon');
    const g = cv.getContext('2d');
    const W = cv.width;
    const r = W / 2 - 4;
    g.clearRect(0, 0, W, W);
    g.save();
    g.translate(W / 2, W / 2);
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.clip();
    g.rotate(-eu.roll);
    const off = eu.pitch * R2D * (r / 45);
    g.fillStyle = '#3b82f6';
    g.fillRect(-W, -W * 2 + off, W * 2, W * 2);
    g.fillStyle = '#92400e';
    g.fillRect(-W, off, W * 2, W * 2);
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-W, off);
    g.lineTo(W, off);
    g.stroke();
    g.font = '9px sans-serif';
    g.fillStyle = '#fff';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    for (const p of [-20, -10, 10, 20]) {
      const y = off - p * (r / 45);
      g.beginPath();
      g.moveTo(-14, y);
      g.lineTo(14, y);
      g.stroke();
      g.fillText(String(p), 17, y);
    }
    g.restore();
    g.strokeStyle = '#facc15';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(W / 2 - 30, W / 2);
    g.lineTo(W / 2 - 10, W / 2);
    g.lineTo(W / 2, W / 2 + 7);
    g.lineTo(W / 2 + 10, W / 2);
    g.lineTo(W / 2 + 30, W / 2);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(W / 2, W / 2, r, 0, Math.PI * 2);
    g.stroke();
    // pusula yönü
    let hdg = Math.round(90 - eu.yaw * R2D);
    hdg = ((hdg % 360) + 360) % 360;
    g.fillStyle = '#fff';
    g.font = 'bold 11px sans-serif';
    g.textAlign = 'center';
    g.fillText(`${hdg}°`, W / 2, 12);
  }

  _initSticks() {
    for (const side of ['l', 'r']) {
      const el = this.$(`.dw-stick-${side}`);
      const knob = el.querySelector('i');
      const st = this.sticks[side];
      const upd = (e) => {
        const r = el.getBoundingClientRect();
        const x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
        const y = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
        st.x = x;
        st.y = y;
        knob.style.transform = `translate(${x * 50}%, ${y * 50}%)`;
      };
      el.addEventListener('pointerdown', (e) => {
        st.id = e.pointerId;
        el.setPointerCapture(e.pointerId);
        upd(e);
        e.preventDefault();
      });
      el.addEventListener('pointermove', (e) => e.pointerId === st.id && upd(e));
      const end = (e) => {
        if (e.pointerId !== st.id) return;
        st.id = null;
        st.x = 0;
        // sol çubuk dikeyde (gaz) elle kiplerde yerinde kalır
        const abs = this.fc && (this.fc.mode === 'acro' || this.fc.mode === 'angle');
        if (!(side === 'l' && abs)) st.y = 0;
        knob.style.transform = `translate(0, ${st.y * 50}%)`;
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    }
  }

  // ============================================================ PID
  _renderPid() {
    const side = this.$('.dw-side');
    const ps = this.pidState || { profile: 'dengeli', pid: {} };
    const prof = PID_PROFILES[ps.profile] || PID_PROFILES.dengeli;
    const cur = (ax) => ({ ...prof[ax], ...(ps.pid?.[ax] || {}) });
    this.pidCur = { roll: cur('roll'), pitch: cur('pitch'), yaw: cur('yaw'), rate: ps.pid?.rate ?? prof.rate, angle: ps.pid?.angle ?? prof.angle };
    const ax = this.pidAxis;
    const g = this.pidCur[ax];
    const slider = (k, max, help) =>
      `<label class="rw-field dw-pidrow">${k.toUpperCase()} <b data-v="${k}">${g[k]}</b><input type="range" data-k="${k}" min="0" max="${max}" step="1" value="${g[k]}"><small>${help}</small></label>`;
    side.innerHTML = `
      <label class="rw-field">Hazır profil <select class="dw-prof">${Object.entries(PID_PROFILES)
        .map(([k, p]) => `<option value="${k}" ${ps.profile === k ? 'selected' : ''}>${esc(p.name)}</option>`)
        .join('')}</select></label>
      <div class="rw-seg dw-axes">${['roll', 'pitch', 'yaw'].map((a) => `<button type="button" data-ax="${a}" class="${a === ax ? 'on' : ''}">${{ roll: 'Roll', pitch: 'Pitch', yaw: 'Yaw' }[a]}</button>`).join('')}</div>
      ${slider('p', 120, 'Hata ile orantılı tepki: hız ve sertlik.')}
      ${slider('i', 200, 'Birikmiş hata: rüzgâr ve ağırlık merkezi kaymasını giderir.')}
      ${slider('d', 100, 'Değişime karşı fren: aşımı ve salınımı söndürür, gürültüyü artırır.')}
      ${slider('ff', 300, 'İleri besleme: çubuk hareketine gecikmesiz tepki.')}
      <label class="rw-field">En yüksek dönüş: <b class="dw-ratev">${this.pidCur.rate} °/s</b><input type="range" class="dw-rate" min="200" max="1200" step="20" value="${this.pidCur.rate}"></label>
      <label class="rw-field">Açı sınırı: <b class="dw-angv">${this.pidCur.angle}°</b><input type="range" class="dw-ang" min="15" max="80" step="5" value="${this.pidCur.angle}"></label>
      <h4>Test manevrası</h4>
      <div class="dw-mans">${Object.entries(MANEUVERS)
        .map(([k, m]) => `<button type="button" data-man="${k}" title="${esc(m.desc)}">${esc(m.name)}</button>`)
        .join('')}</div>
      <label class="rw-check"><input type="checkbox" class="dw-noise" checked> Gerçekçi sensör gürültüsü ve titreşim</label>
      <label class="rw-check"><input type="checkbox" class="dw-cmp" checked> Önceki denemeyi kesikli göster</label>
      <div class="dw-metrics"></div>
      <ul class="dw-tips"></ul>
      <div class="dw-pidacts"><button type="button" class="dw-csv" disabled>${ICON.download} Kara kutu (CSV)</button><button type="button" class="dw-plotprint" disabled>${ICON.print} Yazdır</button><button type="button" class="dw-pidreset">${ICON.reset} Profile dön</button></div>
      <p class="muted dw-note">Değerler Betaflight ölçeğindedir; uçuş kartı tasarımın motor zaman sabitine göre fiziksel kazanca çevirir. Uç sekmesindeki uçuş da bu ayarı kullanır.</p>`;
    const $ = (s) => side.querySelector(s);
    const persist = () => {
      const pid = { roll: this.pidCur.roll, pitch: this.pidCur.pitch, yaw: this.pidCur.yaw, rate: this.pidCur.rate, angle: this.pidCur.angle };
      this.pidState = { profile: $('.dw-prof').value, pid };
      save(KEY.pid, this.pidState);
      this.flight = null; // yeni ayar sonraki uçuşta
    };
    $('.dw-prof').onchange = (e) => {
      this.pidState = { profile: e.target.value, pid: {} };
      save(KEY.pid, this.pidState);
      this.flight = null;
      this._renderPid();
    };
    $('.dw-pidreset').onclick = () => {
      this.pidState = { profile: $('.dw-prof').value, pid: {} };
      save(KEY.pid, this.pidState);
      this._renderPid();
    };
    side.querySelectorAll('[data-ax]').forEach(
      (b) =>
        (b.onclick = () => {
          this.pidAxis = b.dataset.ax;
          this._renderPid();
        }),
    );
    side.querySelectorAll('input[data-k]').forEach((r) => {
      r.oninput = () => {
        this.pidCur[ax][r.dataset.k] = +r.value;
        side.querySelector(`[data-v="${r.dataset.k}"]`).textContent = r.value;
      };
      r.onchange = persist;
    });
    $('.dw-rate').oninput = (e) => {
      this.pidCur.rate = +e.target.value;
      $('.dw-ratev').textContent = `${e.target.value} °/s`;
    };
    $('.dw-ang').oninput = (e) => {
      this.pidCur.angle = +e.target.value;
      $('.dw-angv').textContent = `${e.target.value}°`;
    };
    $('.dw-rate').onchange = $('.dw-ang').onchange = persist;
    side.querySelectorAll('[data-man]').forEach((b) => (b.onclick = () => this._runManeuver(b.dataset.man)));
    $('.dw-plotprint').disabled = !this.tuneRes;
    $('.dw-plotprint').onclick = () => this._printPlots('PID test manevrası');
    $('.dw-csv').onclick = () => {
      if (!this.tuneRes) return;
      this.o.save?.({ name: `drone-karakutu-${this.tuneRes.kind}.csv`, data: this.tuneRes.csv, mime: 'text/csv', filters: [{ name: 'CSV', extensions: ['csv'] }] });
    };
    const ch = this.$('.dw-charts');
    ch.innerHTML = `
      <div class="dw-pidplots">
        <canvas class="dw-plot dw-p1"></canvas>
        <canvas class="dw-plot dw-p2"></canvas>
        <canvas class="dw-plot dw-p3"></canvas>
      </div>
      <p class="muted dw-pidempty">Bir test manevrası seç: drone 5 m'ye kalkar, manevrayı yapar; setpoint–ölçüm, PID terimleri ve motor çıkışları burada çizilir. Grafik üstünde imleçle değer oku.</p>`;
    ch.querySelectorAll('.dw-plot').forEach((cv) => {
      cv.addEventListener('pointermove', (e) => {
        if (!this.tuneRes || !this._x2v) return;
        const r = cv.getBoundingClientRect();
        this._cursor = this._x2v(e.clientX - r.left);
        this._drawTune();
      });
      cv.addEventListener('pointerleave', () => {
        this._cursor = null;
        this._drawTune();
      });
    });
    this._redrawCharts = () => this._drawTune();
    if (this.tuneRes) {
      this._drawTune();
      this._showMetrics();
    }
  }

  /** Ekrandaki grafikleri yazdırma penceresine gönderir */
  _printPlots(title) {
    const list = [...this.$('.dw-charts').querySelectorAll('.dw-plot')].map((cv) => cv._chart).filter(Boolean);
    this.o.print?.((q) => ({ title: t(title), charts: list.flatMap(({ series, o }) => q.canvasCharts(series, o, t)) }));
  }

  _runManeuver(kind) {
    const side = this.$('.dw-side');
    side.querySelectorAll('[data-man]').forEach((b) => (b.disabled = true));
    this.$('.dw-charts .dw-pidempty')?.remove();
    // biraz bekle ki düğme durumu çizilsin
    setTimeout(() => {
      try {
        const pid = { roll: this.pidCur.roll, pitch: this.pidCur.pitch, yaw: this.pidCur.yaw, rate: this.pidCur.rate, angle: this.pidCur.angle };
        const res = runManeuver(this.sel, kind, pid, { profile: this.pidState?.profile, noise: side.querySelector('.dw-noise').checked ? 1 : 0 });
        if (this.tuneRes && this.tuneRes.kind === kind) this.tunePrev = this.tuneRes;
        else this.tunePrev = null;
        this.tuneRes = res;
        side.querySelector('.dw-csv').disabled = side.querySelector('.dw-plotprint').disabled = false;
        this._drawTune();
        this._showMetrics();
      } finally {
        side.querySelectorAll('[data-man]').forEach((b) => (b.disabled = false));
      }
    }, 20);
  }

  _drawTune() {
    const R = this.tuneRes;
    if (!R || this.tab !== 'pid') return;
    const ch = this.$('.dw-charts');
    const [a, b, c] = ch.querySelectorAll('.dw-plot');
    if (!a) return;
    const P = this.$('.dw-side .dw-cmp')?.checked ? this.tunePrev : null;
    const u = R.unit;
    const s1 = [
      { x: R.t, y: R.sp, color: '#f59e0b', label: `${t('hedef')} (${u})`, width: 1.4 },
      { x: R.t, y: R.y, color: '#8b7cf6', label: `${t('ölçüm')} (${u})`, width: 2 },
    ];
    if (P) s1.unshift({ x: P.t, y: P.y, color: '#8b7cf6', dash: [5, 4], alpha: 0.45, label: 'önceki' });
    const bands = R.tEnd < 1e6 ? [{ from: R.t0, to: R.tEnd, color: 'rgba(139,124,246,0.07)' }] : [];
    const r1 = plot(a, s1, { title: `${t(MANEUVERS[R.kind].name)}: ${t('hedef ve tepki')}`, xLabel: 't (s)', cursor: this._cursor, bands });
    this._x2v = r1.x2v;
    plot(
      b,
      [
        { x: R.t, y: R.p, color: '#22c55e', label: 'P' },
        { x: R.t, y: R.i, color: '#06b6d4', label: 'I' },
        { x: R.t, y: R.d, color: '#ef4444', label: 'D' },
      ],
      { title: R.kind === 'alt' ? 'PID terimleri (roll iç döngü, bilgi için)' : 'PID terimleri (moment katkısı)', xLabel: 't (s)', cursor: this._cursor },
    );
    const cols = ['#8b7cf6', '#f59e0b', '#22c55e', '#ef4444', '#06b6d4', '#ec4899'];
    const n = R.motors[0]?.length || 4;
    plot(
      c,
      Array.from({ length: n }, (_, k) => ({ x: R.t, y: R.motors.map((m) => m[k] * 100), color: cols[k % cols.length], label: `M${k + 1}`, width: 1.2 })),
      { title: 'Motor çıkışları (%)', xLabel: 't (s)', cursor: this._cursor, yMin: 0, yMax: 100 },
    );
  }

  _showMetrics() {
    const R = this.tuneRes;
    const side = this.$('.dw-side');
    const m = R.metrics;
    const pm = this.tunePrev?.metrics;
    const row = (k, v, pv, unit, better = 'low') => {
      let delta = '';
      if (pv != null && v != null) {
        const d = v - pv;
        if (Math.abs(d) > 1e-3) {
          const good = better === 'low' ? d < 0 : d > 0;
          delta = `<em class="${good ? 'good' : 'bad'}">${d > 0 ? '▲' : '▼'}</em>`;
        }
      }
      return `<tr><th>${k}</th><td>${v == null ? '—' : nf(v, unit === 'ms' ? 0 : 1)} ${v == null ? '' : unit} ${delta}</td></tr>`;
    };
    side.querySelector('.dw-metrics').innerHTML = R.crashed
      ? '<p class="bad">Drone manevrada düştü.</p>'
      : m
        ? `<table class="dw-mtab">
            ${row('Yükselme (10→90%)', m.rise == null ? null : m.rise * 1000, pm?.rise == null ? null : pm.rise * 1000, 'ms')}
            ${row('Aşım', m.overshoot, pm?.overshoot, '%')}
            ${row('Oturma (±5%)', m.settle == null ? null : m.settle * 1000, pm?.settle == null ? null : pm.settle * 1000, 'ms')}
            ${row('Kalıcı hata', m.ssErr == null ? null : Math.abs(m.ssErr), pm?.ssErr == null ? null : Math.abs(pm.ssErr), '%')}
            ${row('Salınım', m.freq || 0, pm ? pm.freq || 0 : null, 'Hz')}
          </table>`
        : '';
    const lvl = { err: ICON.warn, warn: ICON.warn, info: ICON.info, ok: ICON.check };
    side.querySelector('.dw-tips').innerHTML = R.tips.map((t) => `<li class="${t.level}">${lvl[t.level]} ${esc(t.text)}</li>`).join('');
  }

  // ============================================================ GÖREV
  _missionCode(id) {
    return store()?.getItem(KEY.code + id) ?? MISSIONS[id].code;
  }

  _renderMission() {
    const side = this.$('.dw-side');
    const id = this.misId;
    const M = MISSIONS[id];
    const best = load(KEY.best, {})[id];
    side.innerHTML = `
      <label class="rw-field">Görev <select class="dw-mis">${Object.entries(MISSIONS)
        .map(([k, m]) => `<option value="${k}" ${k === id ? 'selected' : ''}>${esc(m.name)}</option>`)
        .join('')}</select></label>
      <p class="dw-goal">${esc(M.desc)}</p>
      <p class="muted dw-note dw-best">En iyi: ${best ? `${'★'.repeat(best.stars)}${'☆'.repeat(3 - best.stars)} ${best.score} puan · ${nf(best.t, 1)} s` : 'henüz yok'}</p>
      <div class="dw-misacts">
        <button type="button" class="primary dw-go">${ICON.play} Çalıştır</button>
        <button type="button" class="dw-stop" disabled>${ICON.close} Durdur</button>
      </div>
      <div class="rw-seg dw-speeds">${[1, 2, 4, 8].map((s) => `<button type="button" data-sp="${s}" class="${s === this.misSpeed ? 'on' : ''}">${s}×</button>`).join('')}</div>
      <div class="rw-seg dw-cams">${[
        ['follow', 'Takip'],
        ['top', 'Üstten'],
        ['free', 'Serbest'],
      ]
        .map(([k, n]) => `<button type="button" data-cam="${k}" class="${k === this.cam ? 'on' : ''}">${n}</button>`)
        .join('')}</div>
      <div class="dw-result" hidden></div>
      <details class="dw-board"${(load(KEY.board, {})[id] || []).length ? '' : ' hidden'}><summary>${ICON.medal} Skor tablosu (ilk 10)</summary><div class="dw-boardlist">${this._boardHtml(id)}</div></details>
      <details class="dw-api"><summary>Drone komutları</summary><table>${MISSION_API.map(
        ([tr, en, d]) => `<tr><td><code>${esc(tr)}</code><br><small class="muted">${esc(en)}</small></td><td>${esc(d)}</td></tr>`,
      ).join('')}<tr><td><code>Serial.println(x)</code></td><td>Seri ekrana yaz.</td></tr></table></details>`;
    const ch = this.$('.dw-charts');
    ch.innerHTML = `
      <div class="dw-editor">
        <div class="dw-edhead"><b>Görev kodu (C)</b><span class="muted dw-edmsg"></span><button type="button" class="dw-edreset" title="Örnek koda dön">${ICON.reset} Örnek kod</button></div>
        <div class="ed-wrap dw-edwrap"><div class="ed-hl dw-hl" aria-hidden="true"></div><pre class="ed-code dw-code" aria-hidden="true"></pre><textarea class="ed-text dw-text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Görev kodu"></textarea></div>
      </div>`;
    const ta = ch.querySelector('.dw-text');
    const pre = ch.querySelector('.dw-code');
    ta.value = this._missionCode(id);
    const paint = () => {
      pre.innerHTML = hlMission(ta.value);
      pre.scrollTop = ta.scrollTop;
      pre.scrollLeft = ta.scrollLeft;
      ch.querySelector('.dw-hl').style.transform = `translateY(${-ta.scrollTop}px)`;
    };
    ta.oninput = () => {
      paint();
      try {
        store()?.setItem(KEY.code + id, ta.value);
      } catch {
        /* */
      }
    };
    ta.onscroll = () => (paint(), ac.place());
    const ac = attachMissionComplete(ta, () => ta.oninput());
    ta.onkeydown = (e) => {
      if (ac.key(e)) return;
      if (e.key === 'Tab') {
        e.preventDefault();
        const s = ta.selectionStart;
        ta.setRangeText('  ', s, ta.selectionEnd, 'end');
        ta.oninput();
      }
    };
    paint();
    this._misPaint = paint;
    ch.querySelector('.dw-edreset').onclick = () => {
      ta.value = M.code;
      store()?.removeItem(KEY.code + id);
      paint();
    };
    const $ = (s) => side.querySelector(s);
    $('.dw-board').onclick = (e) => {
      if (!e.target.closest('.dw-boardclr')) return;
      const boards = load(KEY.board, {});
      delete boards[this.misId];
      save(KEY.board, boards);
      const bd = $('.dw-board');
      bd.querySelector('.dw-boardlist').innerHTML = this._boardHtml(this.misId);
      bd.hidden = true;
    };
    $('.dw-mis').onchange = (e) => {
      this.misId = e.target.value;
      this.misRun = null;
      this._renderMission();
    };
    $('.dw-go').onclick = () => this._startMission(ta.value);
    $('.dw-stop').onclick = () => this._stopMission();
    side.querySelectorAll('[data-sp]').forEach(
      (b) =>
        (b.onclick = () => {
          this.misSpeed = +b.dataset.sp;
          side.querySelectorAll('[data-sp]').forEach((x) => x.classList.toggle('on', x === b));
        }),
    );
    side.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => this.setCam(b.dataset.cam)));
    if (this.cam === 'fpv') this.cam = 'follow';
    this.misRun = null;
    this._serial([]);
    this._buildWorldScene(`mis:${id}`);
    this.setCam(this.cam);
  }

  _startMission(code) {
    // arama görevinde kazazede her denemede başka yerde
    this.misRun = new MissionRun(this.sel, this.misId, code, { victimSeed: (Math.random() * 1e9) | 0 });
    if (this.victim && this.misRun.victim) {
      this.victim.position.set(this.misRun.victim.X, 0, -this.misRun.victim.Y);
      this.victim.visible = true;
      this._dirty = 3;
    }
    this._serialN = -1;
    this.world?.trailClear();
    this._trailAt = 0;
    for (const r of this.world?.rings || []) r.mesh.material.color.set(0xff7a1a);
    const side = this.$('.dw-side');
    side.querySelector('.dw-go').disabled = true;
    side.querySelector('.dw-stop').disabled = false;
    side.querySelector('.dw-result').hidden = true;
    this.$('.dw-edmsg').textContent = this.misRun.notes.join(' ');
    this.$('.dw-charts .dw-errline')?.remove();
    if (this.misRun.error) this._missionDone();
  }

  _stopMission() {
    if (!this.misRun) return;
    this.misRun.done = true;
    if (!this.misRun.result) {
      this.misRun.result = { ok: false, score: 0, stars: 0, text: 'Durduruldu.', t: this.misRun.t, mah: this.misRun.body.mah };
    }
    this._missionDone();
  }

  /** Tasarımın kısa adı: hazır tasarımla aynıysa onun adı, değilse gövde + motor. */
  _designLabel() {
    const s = this.sel;
    const same = (p) => ['frame', 'motor', 'prop', 'esc', 'battery', 'fc'].every((k) => p[k] === s[k]);
    const pre = Object.values(PRESETS).find(same);
    if (pre) return pre.name;
    return `${CATALOG.frame[s.frame]?.name || s.frame} · ${CATALOG.motor[s.motor]?.name || s.motor}`;
  }

  _boardHtml(id, hi = 0) {
    const list = load(KEY.board, {})[id] || [];
    if (!list.length) return '<p class="muted">Henüz kayıt yok.</p>';
    const d = (ms) => new Date(ms).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
    return `<ol class="dw-scores">${list
      .map(
        (e, i) =>
          `<li class="${i + 1 === hi ? 'me' : ''}"><b>${e.score}</b><span>${'★'.repeat(e.stars)}${'☆'.repeat(3 - e.stars)}</span><span>${nf(e.t, 1)} s · ${e.mah} mAh</span><small title="${esc(e.design || '')}">${esc(e.design || '')} · ${d(e.date)}</small></li>`,
      )
      .join('')}</ol><button type="button" class="dw-boardclr small">Tabloyu temizle</button>`;
  }

  _missionDone() {
    const run = this.misRun;
    const side = this.$('.dw-side');
    side.querySelector('.dw-go').disabled = false;
    side.querySelector('.dw-stop').disabled = true;
    const r = run.result || { ok: false, score: 0, stars: 0, text: run.error?.message || '' };
    this.lastMission = { id: this.misId, ...r };
    const box = side.querySelector('.dw-result');
    box.hidden = false;
    box.className = `dw-result ${r.ok ? 'ok' : 'bad'}`;
    let rec = '';
    if (r.ok) {
      const boards = load(KEY.board, {});
      const entry = { score: r.score, stars: r.stars, t: r.t, mah: Math.round(r.mah || 0), date: Date.now(), design: this._designLabel() };
      const { list, rank } = rankScore(boards[this.misId], entry);
      boards[this.misId] = list;
      save(KEY.board, boards);
      if (rank) rec += `<br>${ICON.list} Skor tablosunda ${rank}. sıra`;
      const bd = side.querySelector('.dw-board');
      if (bd) {
        bd.hidden = false;
        bd.querySelector('.dw-boardlist').innerHTML = this._boardHtml(this.misId, rank);
      }
      const best = load(KEY.best, {});
      const prev = best[this.misId];
      if (!prev || r.score > prev.score || (r.score === prev.score && r.t < prev.t)) {
        best[this.misId] = { score: r.score, stars: r.stars, t: r.t, date: Date.now() };
        save(KEY.best, best);
        rec = '<br>' + ICON.medal + ' Yeni rekor!' + rec;
        side.querySelector('.dw-best').textContent = `En iyi: ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)} ${r.score} puan · ${nf(r.t, 1)} s`;
        this.o.onMission?.(this.misId, r);
      }
    }
    box.innerHTML = `<b>${r.ok ? `${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)} ${r.score} puan` : '✗ Başarısız'}</b><br>${esc(r.text)}<br><small class="muted">Süre ${nf(r.t, 1)} s · ${Math.round(r.mah || 0)} mAh</small>${rec}`;
    if (run.error?.line) {
      const ch = this.$('.dw-charts');
      const wrap = ch.querySelector('.dw-edwrap');
      const el = document.createElement('div');
      el.className = 'ed-errline dw-errline';
      el.style.top = `calc(10px + ${(run.error.line - 1) * 1.5}em)`;
      wrap.appendChild(el);
    }
  }

  _serial(lines) {
    const el = this.$('.dw-serial');
    el.textContent = lines
      .slice(-14)
      .map((l) => `[${nf(l.t, 1)}] ${l.text}`)
      .join('\n');
    el.hidden = this.tab !== 'mission' || !lines.length;
  }

  _missionStep(dt) {
    const run = this.misRun;
    if (!run || run.result) return;
    run.step(Math.min(dt, 0.05) * this.misSpeed);
    if (run.serial.length !== this._serialN) {
      this._serialN = run.serial.length;
      this._serial(run.serial);
    }
    for (const id of run.rings) {
      const r = this.world?.rings.find((x) => x.id === id);
      if (r) r.mesh.material.color.set(0x22c55e);
    }
    if (run.result) this._missionDone();
  }

  // ============================================================ 3B
  _mount() {
    if (this.renderer) return;
    const host = this.$('.dw-canvas');
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.coarse = coarse;
    const r = makeWorldRenderer(undefined, { unit: 1000 }); // drone sahnesi metre
    host.innerHTML = '';
    host.appendChild(r.domElement);
    this.renderer = r;
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.01, 600);
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.addEventListener('change', () => (this._dirty = Math.max(this._dirty, 2)));
    this.controls.addEventListener('start', () => (this._userTurn = true));
    const size = () => {
      const w = Math.max(50, host.clientWidth);
      const h = Math.max(50, host.clientHeight);
      r.setSize(w, h, false);
      this.post?.setSize(w, h);
      r.domElement.style.width = '100%';
      r.domElement.style.height = '100%';
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this._dirty = 2;
      this._redrawCharts?.();
    };
    this.ro = new ResizeObserver(size);
    this.ro.observe(host);
    this.ro.observe(this.$('.dw-charts'));
    size();
    this._last = performance.now();
    this._hudAt = 0;
    const loop = (now) => {
      if (!this.renderer) return;
      this.raf = requestAnimationFrame(loop);
      const minMs = this.coarse ? 1000 / 30 : 1000 / 60;
      if (now - this._last < minMs - 1) return;
      const dt = Math.min(0.1, (now - this._last) / 1000);
      this._last = now;
      this._frame(dt, now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  _unmount() {
    if (!this.renderer) return;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.controls.dispose();
    this._disposeScene();
    this.post?.dispose();
    this.post = null;
    this._postKey = null;
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
    this.renderer = null;
    this.scene = null;
    this.sceneKey = null;
    this.world = null;
    this.drone = null;
  }

  _disposeScene() {
    this.scene?.traverse((o) => {
      o.geometry?.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) disposeMat(m);
    });
    this._backdrop?.dispose();
    this._backdrop = null;
  }

  _buildDroneMesh() {
    if (!this.scene) return;
    if (this.drone) {
      this.drone.group.parent?.remove(this.drone.group);
      this.drone.group.traverse((o) => {
        o.geometry?.dispose();
        const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
        ms.forEach(disposeMat);
      });
    }
    this.drone = buildDroneModel(this.sel);
    this.droneVer = this.selVer;
    this.scene.add(this.drone.group);
    if (this.sceneKey === 'design') this._fitDesign();
    this._dirty = 3;
  }

  _buildDesignScene() {
    if (!this.renderer || this.sceneKey === 'design') {
      if (this.renderer && this.droneVer !== this.selVer) this._buildDroneMesh();
      return;
    }
    this._disposeScene();
    const s = new THREE.Scene();
    // açık hava: uçuş sahasında katlanır masa; gök, güneş, çim, uzakta ağaçlar ve rüzgâr çorabı
    const sky = addSky(s, this.coarse, this.renderer);
    this._backdrop = sky.backdrop;
    const key = sky.sun;
    key.shadow.bias = -0.0002;
    key.shadow.normalBias = 0.002;
    const sc = key.shadow.camera;
    sc.left = sc.bottom = -1.4;
    sc.right = sc.top = 1.4;
    sc.updateProjectionMatrix();
    // tasarımda gölgeli yüzü aydınlatan yumuşak geri ışık (gökten sekme)
    const rim = new THREE.DirectionalLight(0xcfe0ff, 0.5);
    rim.position.set(-1.5, 0.8, -1);
    s.add(rim);
    const trees = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + Math.sin(i * 7.3) * 0.2;
      const d = 26 + ((i * 37) % 30);
      const h = 7 + ((i * 13) % 7);
      trees.push({ type: 'tree', x: Math.cos(a) * d, y: 0, z: Math.sin(a) * d, r: 2.2 + ((i * 5) % 3) * 0.6, h, trunk: h * 0.28 });
    }
    this._field = new THREE.Group();
    const fw = buildFlyWorld(trees, []);
    fw.trail.visible = false;
    this._fieldWorld = fw;
    this._field.add(fw.group);
    const tbl = buildFieldTable();
    this._field.add(tbl);
    s.add(this._field);
    this.turn = new THREE.Group();
    s.add(this.turn);
    this.scene = s;
    this.sceneKey = 'design';
    this.world = null;
    this.drone = null;
    this._buildDroneMesh();
  }

  _fitDesign() {
    const d = this.drone;
    if (!d) return;
    // döner tabla: model + ölçek halkası
    const span = d.dims.span;
    this.turn.clear();
    // döner tabla: fırçalanmış alüminyum kenar + üstte kauçuk mat
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(span * 0.75, span * 0.78, span * 0.02, 96), [
      wmat('brushed', 0x8d95a3, { metal: 0.9, rough: 0.35, repeat: [6, 1] }),
      wmat('vinyl', 0x272b3d, { rough: 0.85, repeat: 3 }),
      wmat('vinyl', 0x272b3d, { rough: 0.85, repeat: 3 }),
    ]);
    plate.position.y = -span * 0.08;
    plate.receiveShadow = true;
    const grid = new THREE.PolarGridHelper(span * 0.74, 8, 4, 64, 0x4b5075, 0x3a3f5e);
    grid.position.y = -span * 0.069;
    this.turn.add(plate, grid);
    this.turn.add(d.group);
    this._userTurn = false;
    this._turnUntil = performance.now() + 12000;
    if (d.cg) d.cg.visible = true;
    d.group.position.set(0, 0, 0);
    d.group.quaternion.identity();
    // saha masası: tabla üstü döner tablanın hemen altında (tabla üstü masada y = 0.74)
    if (this._field) this._field.position.y = -span * 0.09 - 0.74;
    const cam = this.camera;
    cam.near = span * 0.02;
    cam.far = Math.max(span * 60, 220);
    cam.updateProjectionMatrix();
    cam.position.set(span * 0.62, span * 0.42, span * 0.7);
    this.controls.target.set(0, 0, 0);
    this.controls.enabled = true;
    this.controls.minDistance = span * 0.35;
    this.controls.maxDistance = span * 6;
    this.controls.update();
  }

  _buildWorldScene(key) {
    if (!this.renderer) return;
    if (this.sceneKey === key) {
      if (this.droneVer !== this.selVer) this._buildDroneMesh();
      return;
    }
    this._disposeScene();
    const s = new THREE.Scene();
    this._backdrop = addSky(s, this.coarse, this.renderer).backdrop;
    let obstacles;
    let pads;
    if (key === 'fly') {
      obstacles = MISSIONS.halka.obstacles();
      pads = [{ X: 0, Y: 0, r: 1, kind: 'home' }, ...(MISSIONS.inis.pads || []).filter((p) => p.kind !== 'home')];
    } else {
      const M = MISSIONS[key.slice(4)];
      obstacles = M.obstacles();
      pads = M.pads || [{ X: 0, Y: 0, r: 1, kind: 'home' }];
    }
    this.world = buildFlyWorld(obstacles, pads);
    s.add(this.world.group);
    this.rover = null;
    const mover = key !== 'fly' && MISSIONS[key.slice(4)].mover;
    if (mover) {
      this.rover = buildRover();
      this.rover.mover = mover;
      s.add(this.rover.group);
      this._roverAt(0);
    }
    this.victim = null;
    const search = key !== 'fly' && MISSIONS[key.slice(4)].search;
    if (search) {
      s.add(buildSearchArea(search));
      this.victim = buildVictim();
      s.add(this.victim);
    }
    this.parcelMesh = null;
    if (key !== 'fly' && MISSIONS[key.slice(4)].airdrop) {
      this.parcelMesh = buildParcel();
      s.add(this.parcelMesh.group);
    }
    this.slung = null;
    if (key !== 'fly' && MISSIONS[key.slice(4)].sling) {
      this.slung = buildSlung();
      s.add(this.slung.group);
      this.slung.set([0, 0, 0], [0.5, 0.1, 0], false);
    }
    this.world.trail.visible = this.showTrail !== false;
    if (key === 'fly') this.world.setWind(this._windVec());
    else this.world.setWind(MISSIONS[key.slice(4)].wind || [0, 0, 0]);
    // gölge kamerası drone'u izler
    this.sun = s.children.find((o) => o.isDirectionalLight);
    this.scene = s;
    this.sceneKey = key;
    this.drone = null;
    this._buildDroneMesh();
    this.camera.near = 0.02;
    this.camera.far = 400;
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = 0.2;
    this.controls.maxDistance = 120;
  }

  setCam(mode) {
    this.cam = mode;
    this.m.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === mode));
    if (!this.controls) return;
    this.controls.enabled = mode === 'free' || this.tab === 'design';
    if (mode === 'free') {
      const p = this._dronePos();
      this.controls.target.set(p[0], p[1], p[2]);
      this.camera.position.set(p[0] + 6, p[1] + 4, p[2] + 8);
      this.controls.update();
    }
    this._camInit = false;
    this._dirty = 3;
  }

  _activeBody() {
    if (this.tab === 'fly') return this.body;
    if (this.tab === 'mission') return this.misRun?.body || null;
    return null;
  }

  /** Takip görevindeki aracı görev zamanına göre yerleştir. */
  _roverAt(t) {
    const p = this.rover.mover(t);
    this.rover.set(p.X, p.Y, p.heading, Math.min(Math.max(0, t), 60) * 1.95);
  }

  _dronePos() {
    return this._activeBody()?.pos || [0, 0, 0];
  }

  _frame(dt, now) {
    if (this.tab === 'pid') return; // grafik sekmesi: 3B çizim yok
    let moving = false;
    if (this.tab === 'design') {
      // döner tabla tasarım değişince 12 s döner (ya da kullanıcı görünümü tutunca durur); sonra boşta çizim yok
      const turning = this.turn && !this._userTurn && now < (this._turnUntil || 0);
      if (turning) {
        this.turn.rotation.y += dt * 0.35;
        this.drone?.spin(this.drone.props.map(() => 30), dt);
      }
      if (this.controls.update()) this._dirty = Math.max(this._dirty, 1);
      moving = turning;
    } else {
      if (this.droneVer !== this.selVer) this._buildDroneMesh();
      if (this.tab === 'fly' && this.body) {
        this._flyStep(dt);
        // yerde, silahsız ve tuşa basılmıyorsa sahne durgun: yalnızca değişince çiz
        moving = !!(this.fc?.armed || !this.body.onGround || this.keys.size || this.body.crashed || this._padActive);
      } else if (this.tab === 'mission') {
        this._missionStep(dt);
        moving = !!this.misRun;
        if (this.rover) this._roverAt(this.misRun?.t ?? 0);
        const S = this.misRun?.body.sling;
        if (this.slung && S) this.slung.set(this.misRun.body.pos, S.p, S.attached);
        const Pc = this.misRun?.parcel;
        if (this.parcelMesh) {
          if (Pc) this.parcelMesh.set(Pc.p, Pc.landed);
          else this.parcelMesh.group.visible = false;
        }
      }
      const body = this._activeBody();
      const d = this.drone;
      if (d) {
        const pos = body?.pos || [0, 0, 0];
        const q = body?.q || [1, 0, 0, 0];
        d.group.position.set(pos[0], pos[1] + 0.005, pos[2]);
        d.group.quaternion.set(q[1], q[2], q[3], q[0]);
        d.spin(body?.omega || d.props.map(() => 0), dt);
        d.payload.visible = !!(body && body.extraMass > 0);
        if (body && this.world && now - (this._trailAt || 0) > 100 && body.pos[1] > 0.05) {
          this._trailAt = now;
          this.world.trailPush(body.pos);
        }
        if (this.sun) {
          this.sun.position.set(pos[0] + 30, 50, pos[2] + 20);
          this.sun.target.position.set(pos[0], 0, pos[2]);
        }
      }
      this._camFollow(dt);
      if (this.tab === 'fly' && now - this._hudAt > 120) {
        this._hudAt = now;
        this._flyHud();
      }
    }
    if (moving) this._dirty = Math.max(this._dirty, 1);
    if (this._dirty > 0) {
      this._dirty--;
      this._postRender();
    }
  }

  /** Son işlemeli çizim; AO yarıçapı sahne ölçeğine göre (tasarım tablası / uçuş alanı, metre) */
  _postRender() {
    if (!this.post) this.post = makePost(this.renderer, this.scene, this.camera);
    if (this.post.enabled && this._postKey !== this.sceneKey) {
      this._postKey = this.sceneKey;
      const fly = this.sceneKey !== 'design';
      this.post.setAO(fly ? { radius: 0.35, thickness: 0.6, intensity: 0.85 } : { radius: 0.03, thickness: 0.05, intensity: 0.95 });
    }
    this.post.render(this.scene, this.camera);
  }

  _camFollow(dt) {
    const body = this._activeBody();
    const cam = this.camera;
    const pos = body?.pos || [0, 0, 0];
    const span = this.drone?.dims.span || 0.3;
    if (this.cam === 'free') {
      this.controls.update();
      return;
    }
    const eu = body ? qEuler(body.q) : { yaw: 0 };
    if (this.cam === 'fpv' && body) {
      // kamera gövdeye bağlı, burundan yukarı eğik
      const q = new THREE.Quaternion(body.q[1], body.q[2], body.q[3], body.q[0]);
      const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), ((this.fpvTilt ?? 25) * Math.PI) / 180);
      const look = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2); // kamera −z → gövde +x
      const off = new THREE.Vector3(span * 0.25, span * 0.08, 0).applyQuaternion(q);
      cam.position.set(pos[0] + off.x, pos[1] + off.y, pos[2] + off.z);
      cam.quaternion.copy(q).multiply(tilt).multiply(look);
      if (cam.fov !== 100) {
        cam.fov = 100;
        cam.updateProjectionMatrix();
      }
      return;
    }
    if (cam.fov !== 55) {
      cam.fov = 55;
      cam.updateProjectionMatrix();
    }
    if (this.cam === 'top') {
      const h = Math.max(14, pos[1] + 14);
      cam.position.set(pos[0], h, pos[2] + 0.01);
      cam.lookAt(pos[0], pos[1], pos[2]);
      return;
    }
    // takip: arkadan, yaw'ı yumuşak izle
    const dist = Math.max(1.1, span * 5);
    // ham yaw ±π'de sarar: sarmalı, kritik sönümlü izle (kamera dronun içinden dönmesin, yalpada sallanmasın)
    const rate0 = this.tab === 'mission' && this.misRun && !this.misRun.result ? this.misSpeed || 1 : 1;
    if (!this._camInit || this._yawS == null) {
      this._yawS = eu.yaw;
      this._yawV = { v: 0 };
    } else this._yawS = smoothDampAngle(this._yawS, eu.yaw, this._yawV, 0.4 / rate0, dt);
    const yaw = this._yawS;
    const tx = pos[0] - Math.cos(yaw) * dist;
    const tz = pos[2] + Math.sin(yaw) * dist;
    const ty = Math.max(0.3, pos[1] + dist * 0.35);
    // görev hızlandırılmış oynatılıyorsa (2×–8×) kamera da o oranda hızlı izlemeli
    const rate = this.tab === 'mission' && this.misRun && !this.misRun.result ? this.misSpeed || 1 : 1;
    const a = this._camInit ? Math.min(1, dt * 3 * rate) : 1;
    this._camInit = true;
    cam.position.x += (tx - cam.position.x) * a;
    cam.position.y += (ty - cam.position.y) * a;
    cam.position.z += (tz - cam.position.z) * a;
    cam.lookAt(pos[0], pos[1] + span * 0.3, pos[2]);
  }
}
