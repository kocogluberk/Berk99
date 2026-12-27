// 2B şema görünümü: devre, ağ listesinden otomatik yerleştirilip IEC 60617 (ya da ANSI) sembolleriyle,
// dik kablolar, bağlantı noktaları, güç sembolleri ve ağ etiketleriyle çizilir (src/schematic/*).
// Ekranda yakınlaştır/kaydır, ağ vurgusu ve canlı gerilim etiketleri; dışa aktarmada çerçeve + antetli sayfa.
import { componentValueText } from '../format.js';
import { layoutSchematic } from '../schematic/layout.js';
import { renderSchematic, sheetFor, SCH_STYLE, G } from '../schematic/render.js';
import { termKey } from '../sim/solver.js';
import { t, lang } from '../i18n.js';
import { ICON } from './icons.js';

const NS = 'http://www.w3.org/2000/svg';
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* depolama yok */
    }
  },
};

/** Gerilim yazısı: 4,98 V / 12 mV */
function fmtV(v) {
  if (v == null || !Number.isFinite(v)) return '';
  const a = Math.abs(v);
  const s = a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : a >= 0.001 ? `${(v * 1000).toFixed(0)} m` : '0,00 ';
  const txt = a >= 0.001 && a < 1 ? `${s}V` : `${s} V`;
  return lang() === 'en' ? txt.replace(',', '.') : txt.replace('.', ',');
}

/** Kütüphane küçük resimleri için eski tek çizgi semboller (library.js) */
export const SYMBOLS = {
  resistor: 'M-1 0 H-0.55 L-0.45 -0.22 L-0.3 0.22 L-0.15 -0.22 L0 0.22 L0.15 -0.22 L0.3 0.22 L0.45 -0.22 L0.55 0 H1',
  lamp: 'M-1 0 H-0.4 M0.4 0 H1 M-0.28 -0.28 L0.28 0.28 M-0.28 0.28 L0.28 -0.28',
  lampCircle: [0, 0, 0.4],
  motor: 'M-1 0 H-0.4 M0.4 0 H1',
  motorCircle: [0, 0, 0.4, 'M'],
  capacitor: 'M-1 0 H-0.1 M0.1 0 H1 M-0.1 -0.4 V0.4 M0.1 -0.4 V0.4',
  electrolytic: 'M-1 0 H-0.1 M0.15 0 H1 M-0.1 -0.4 V0.4 M0.25 -0.4 Q0.08 0 0.25 0.4 M-0.35 -0.45 h0.16 M-0.27 -0.53 v0.16',
  inductor: 'M-1 0 H-0.6 A0.15 0.15 0 0 1 -0.3 0 A0.15 0.15 0 0 1 0 0 A0.15 0.15 0 0 1 0.3 0 A0.15 0.15 0 0 1 0.6 0 H1',
  diode: 'M-1 0 H1 M-0.25 -0.3 L-0.25 0.3 L0.25 0 Z M0.25 -0.3 V0.3',
  schottky: 'M-1 0 H1 M-0.25 -0.3 L-0.25 0.3 L0.25 0 Z M0.25 -0.3 V0.3 h0.1 M0.25 0.3 h-0.1',
  zener: 'M-1 0 H1 M-0.25 -0.3 L-0.25 0.3 L0.25 0 Z M0.15 -0.38 L0.25 -0.3 V0.3 L0.35 0.38',
  led: 'M-1 0 H1 M-0.25 -0.3 L-0.25 0.3 L0.25 0 Z M0.25 -0.3 V0.3 M0 0.35 l0.25 0.25 m-0.1 0 h0.1 v-0.1 M0.2 0.3 l0.25 0.25 m-0.1 0 h0.1 v-0.1',
  battery: 'M-1 0 H-0.1 M0.1 0 H1 M-0.1 -0.45 V0.45 M0.1 -0.22 V0.22 M-0.4 -0.45 h0.16 M-0.32 -0.53 v0.16',
  dcsupply: 'M-1 0 H-0.1 M0.1 0 H1 M-0.1 -0.45 V0.45 M0.1 -0.22 V0.22',
  switch: 'M-1 0 H-0.35 M0.35 0 H1 M-0.35 0 L0.3 -0.35',
  button: 'M-1 0 H-0.35 M0.35 0 H1 M-0.35 -0.2 H0.35 M0 -0.2 V-0.45 M-0.15 -0.45 H0.15',
  fuse: 'M-1 0 H1 M-0.45 -0.18 H0.45 V0.18 H-0.45 Z',
  buzzer: 'M-1 0 H-0.25 M0.25 0 H1 M-0.25 0 V-0.4 H0.25 V0 M-0.35 -0.4 Q0 -0.75 0.35 -0.4',
  ldr: 'M-1 0 H-0.55 L-0.45 -0.22 L-0.3 0.22 L-0.15 -0.22 L0 0.22 L0.15 -0.22 L0.3 0.22 L0.45 -0.22 L0.55 0 H1 M-0.3 -0.65 l0.25 0.25 M0 -0.7 l0.25 0.25',
  ntc: 'M-1 0 H-0.55 L-0.45 -0.22 L-0.3 0.22 L-0.15 -0.22 L0 0.22 L0.15 -0.22 L0.3 0.22 L0.45 -0.22 L0.55 0 H1 M-0.45 0.4 L0.45 -0.4 h0.15',
  ammeter: 'M-1 0 H-0.4 M0.4 0 H1',
  ammeterCircle: [0, 0, 0.4, 'A'],
  voltmeter: 'M-1 0 H-0.4 M0.4 0 H1',
  voltmeterCircle: [0, 0, 0.4, 'V'],
  acsource: 'M-1 0 H-0.4 M0.4 0 H1 M-0.22 0 Q-0.11 -0.2 0 0 Q0.11 0.2 0.22 0',
  acsourceCircle: [0, 0, 0.4],
  // sinyal jeneratörü: AC kaynaktan ayırt edilsin diye kare dalga simgesi
  funcgen: 'M-1 0 H-0.4 M0.4 0 H1 M-0.24 0.12 V-0.12 H0 V0.12 H0.24 V-0.12',
  funcgenCircle: [0, 0, 0.4],
  multimeter: 'M-1 0 H-0.4 M0.4 0 H1',
  multimeterCircle: [0, 0, 0.4, 'M'],
  logicprobe: 'M-1 0 H-0.4 M0.4 0 H1',
  logicprobeCircle: [0, 0, 0.4, 'L'],
};

export class SchematicView {
  constructor(container, { onSelect }) {
    this.onSelect = onSelect;
    this.visible = false;
    this.std = store.get('devre3b.schStd', 'iec');
    this.showV = store.get('devre3b.schVolt', true);
    this.showSheet = store.get('devre3b.schSheet', true);
    this.model = null;
    this.modelKey = '';
    this.vb = null; // [x, y, w, h] (px)
    this.hiNet = null;
    this.root = document.createElement('div');
    this.root.className = 'schematic';
    this.root.innerHTML = `
      <div class="sch-bar" role="toolbar">
        <button type="button" class="small sch-fit" title="${t('Şemayı ekrana sığdır (çift tıklama)')}">${ICON.fit} ${t('Sığdır')}</button>
        <div class="sch-seg" role="group" aria-label="${t('Sembol standardı')}">
          <button type="button" class="small" data-std="iec" title="IEC 60617">IEC</button>
          <button type="button" class="small" data-std="ansi" title="ANSI/IEEE 315">ANSI</button>
        </div>
        <button type="button" class="small sch-volt" title="${t('Düğüm gerilimlerini şemada göster')}">${ICON.bolt} ${t('Gerilimler')}</button>
        <button type="button" class="small sch-sheet" title="${t('Çizim çerçevesi ve antet')}">${ICON.layout} ${t('Antet')}</button>
        <span class="sch-info muted"></span>
      </div>
      <svg class="sch-svg" xmlns="${NS}"><style>${SCH_STYLE}</style><g class="sch-root"></g></svg>
      <div class="sch-tip" hidden></div>`;
    container.appendChild(this.root);
    this.svg = this.root.querySelector('svg');
    this.g = this.root.querySelector('.sch-root');
    this.info = this.root.querySelector('.sch-info');
    this.tip = this.root.querySelector('.sch-tip');
    this.syncBar();
    this.root.querySelector('.sch-fit').addEventListener('click', () => this.fit());
    this.root.querySelectorAll('[data-std]').forEach((b) =>
      b.addEventListener('click', () => {
        this.std = b.dataset.std;
        store.set('devre3b.schStd', this.std);
        this.modelKey = '';
        this.syncBar();
        this.redraw(true);
      }),
    );
    this.root.querySelector('.sch-volt').addEventListener('click', () => {
      this.showV = !this.showV;
      store.set('devre3b.schVolt', this.showV);
      this.syncBar();
      this.redraw(false);
    });
    this.root.querySelector('.sch-sheet').addEventListener('click', () => {
      this.showSheet = !this.showSheet;
      store.set('devre3b.schSheet', this.showSheet);
      this.syncBar();
      this.redraw(true);
    });
    this.bindPointer();
  }

  syncBar() {
    this.root.querySelectorAll('[data-std]').forEach((b) => b.classList.toggle('on', b.dataset.std === this.std));
    this.root.querySelector('.sch-volt').classList.toggle('on', this.showV);
    this.root.querySelector('.sch-sheet').classList.toggle('on', this.showSheet);
  }

  setVisible(v) {
    this.visible = v;
    this.root.style.display = v ? 'block' : 'none';
    if (!v) this.tip.hidden = true;
  }

  /** Yerleşim yalnız devrenin bağlantıları, etiketleri ya da değerleri değişince yeniden hesaplanır. */
  layout(circuit) {
    const key = `${this.std}#${circuit.components.map((c) => `${c.id}:${c.type}:${c.label || ''}:${componentValueText(c)}:${Math.round((c.pos?.x || 0) * 50)},${Math.round((c.pos?.z || 0) * 50)},${c.rot || 0}`).join('|')}#${circuit.wires.map((w) => `${w.a?.id}.${w.a?.t}-${w.b?.id}.${w.b?.t}`).join('|')}`;
    if (key !== this.modelKey || !this.model) {
      this.model = layoutSchematic(circuit, { std: this.std });
      this.modelKey = key;
      return true;
    }
    return false;
  }

  render(circuit, sim, selected) {
    if (!this.visible) return;
    this.circuit = circuit;
    this.sim = sim;
    this.selected = selected?.kind === 'comp' ? selected.id : null;
    const changed = this.layout(circuit);
    this.redraw(changed);
  }

  redraw(refit) {
    const m = this.model;
    if (!m) return;
    if (!m.items.length) {
      this.g.innerHTML = `<text x="0" y="0" text-anchor="middle" class="s-val" font-size="12">${esc(t('Şema boş — parça ekle.'))}</text>`;
      this.vb = [-150, -60, 300, 120];
      this.applyVB();
      this.info.textContent = '';
      return;
    }
    const sheet = this.showSheet ? this.sheet() : null;
    const html = renderSchematic(m, { selected: this.selected, sheet, voltages: this.showV, hiNet: this.hiNet });
    if (html !== this.lastHtml) {
      this.g.innerHTML = html;
      this.lastHtml = html;
    }
    this.updateTags();
    const nP = new Set(m.items.map((i) => i.id)).size;
    const nN = m.nets.filter((x) => x.pins.length > 1).length;
    this.info.textContent = `${nP} ${t('parça')} · ${nN} ${t('ağ')}${m.labels.length ? ` · ${m.labels.length} ${t('ağ etiketi')}` : ''}`;
    if (refit || !this.vb) this.fit();
  }

  sheet() {
    const name = this.circuit?.name || this.circuit?.title || '';
    const d = new Date();
    return sheetFor(this.model, {
      title: name || t('Adsız devre'),
      date: d.toLocaleDateString(lang() === 'en' ? 'en-GB' : 'tr-TR'),
      docNo: 'ARC-001',
      rev: 'A',
      author: 'Arcyra',
      t,
    });
  }

  updateTags() {
    const res = this.sim?.result;
    for (const el of this.g.querySelectorAll('[data-tag]')) {
      const tag = this.model.tags.find((x) => x.net === el.dataset.tag);
      let v = null;
      if (res?.nodeV && tag) {
        try {
          v = res.nodeV.get(termKey(tag.id, tag.t));
        } catch {
          v = null;
        }
      }
      const s = fmtV(v);
      if (el.textContent !== s) el.textContent = s;
    }
  }

  // ---------------------------------------------------------------- görünüm (yakınlaştır / kaydır)
  contentBox(whole = false) {
    const m = this.model;
    if (this.showSheet && whole) {
      const s = this.sheet();
      return [s.x0 * G, s.y0 * G, s.w * G, s.h * G];
    }
    // çizim alanı (+ alttaki araç çubuğu için pay)
    const b = m.bbox;
    return [(b[0] - 4) * G, (b[1] - 4) * G, (b[2] - b[0] + 8) * G, (b[3] - b[1] + 11) * G];
  }

  fit() {
    if (!this.model?.items.length) return;
    const [x, y, w, h] = this.contentBox();
    const r = this.svg.getBoundingClientRect();
    const ar = r.width > 0 && r.height > 0 ? r.width / r.height : w / h;
    // araç çubukları şemanın üstünde (telefonda altında) durur: çizim onların kapattığı şeride girmesin
    const k = r.height > 0 ? this.barInset(r) : { top: 0, bottom: 0 };
    const H0 = h / (1 - k.top - k.bottom);
    let W = w;
    let H = H0;
    if (W / H < ar) W = H * ar;
    else H = W / ar;
    const free = H * (1 - k.top - k.bottom);
    this.vb = [x - (W - w) / 2, y - (free - h) / 2 - H * k.top, W, H];
    this.applyVB();
  }

  /** Araç çubuğunun kapattığı üst / alt pay (yüksekliğe oran, en çok 0,3) */
  barInset(r) {
    const b = this.root.querySelector('.sch-bar')?.getBoundingClientRect();
    if (!b?.height) return { top: 0, bottom: 0 };
    const up = (b.top + b.bottom) / 2 < (r.top + r.bottom) / 2;
    const px = up ? b.bottom - r.top : r.bottom - b.top;
    const f = Math.min(0.3, Math.max(0, px / r.height));
    return up ? { top: f, bottom: 0 } : { top: 0, bottom: f };
  }

  applyVB() {
    const [x, y, w, h] = this.vb;
    this.svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
  }

  zoomAt(cx, cy, k) {
    const r = this.svg.getBoundingClientRect();
    if (!this.vb || !r.width) return;
    const [x, y, w, h] = this.vb;
    const px = x + ((cx - r.left) / r.width) * w;
    const py = y + ((cy - r.top) / r.height) * h;
    const full = this.contentBox(true);
    const nw = Math.min(Math.max(w * k, 160), Math.max(full[2], full[3]) * 4);
    const s = nw / w;
    this.vb = [px - (px - x) * s, py - (py - y) * s, w * s, h * s];
    this.applyVB();
  }

  bindPointer() {
    const svg = this.svg;
    const pts = new Map();
    let drag = null;
    let moved = false;
    svg.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
      },
      { passive: false },
    );
    svg.addEventListener('pointerdown', (e) => {
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved = false;
      if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, vb: this.vb?.slice() };
      else drag = null;
    });
    svg.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return this.hover(e);
      const prev = pts.get(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const r = svg.getBoundingClientRect();
      if (pts.size === 2) {
        // iki parmakla yakınlaştır
        const [a, b] = [...pts.values()];
        const other = [...pts.entries()].find(([id]) => id !== e.pointerId)[1];
        const d0 = Math.hypot(prev[0] - other[0], prev[1] - other[1]);
        const d1 = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d0 > 0 && d1 > 0) this.zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d0 / d1);
        moved = true;
        return;
      }
      if (!drag || !drag.vb) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) svg.setPointerCapture?.(e.pointerId);
      moved = true;
      const k = drag.vb[2] / r.width;
      this.vb = [drag.vb[0] - dx * k, drag.vb[1] - dy * k, drag.vb[2], drag.vb[3]];
      this.applyVB();
    });
    const up = (e) => {
      const had = pts.delete(e.pointerId);
      if (!had) return;
      if (pts.size === 0) {
        if (!moved && e.type === 'pointerup') this.click(e);
        drag = null;
      }
    };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('pointerleave', () => {
      if (!pts.size) this.tip.hidden = true;
    });
    svg.addEventListener('dblclick', () => this.fit());
  }

  click(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const part = el?.closest?.('.s-part, [data-id]');
    const net = el?.closest?.('[data-net]');
    if (net && !part) {
      this.hiNet = this.hiNet === net.dataset.net ? null : net.dataset.net;
      this.redraw(false);
      return;
    }
    this.hiNet = null;
    if (part?.dataset.id) this.onSelect({ kind: 'comp', id: part.dataset.id });
    else this.onSelect(null);
  }

  hover(e) {
    const el = e.target;
    const net = el?.closest?.('[data-net]');
    const part = el?.closest?.('.s-part');
    let html = '';
    if (net) {
      const name = net.dataset.net;
      const info = this.model.nets.find((x) => x.name === name);
      const tag = this.model.tags.find((x) => x.net === name);
      let v = '';
      if (tag && this.sim?.result?.nodeV) {
        try {
          v = fmtV(this.sim.result.nodeV.get(termKey(tag.id, tag.t)));
        } catch {
          v = '';
        }
      }
      html = `<b>${esc(name)}</b>${v ? ` · ${esc(v)}` : ''}<br><span>${esc(t('Bağlı uçlar'))}: ${esc((info?.pins || []).map((p) => `${p.ref || p.id}.${p.t + 1}`).slice(0, 8).join(', '))}${(info?.pins.length || 0) > 8 ? '…' : ''}</span>`;
    } else if (part) {
      const it = this.model.items.find((i) => i.id === part.dataset.id);
      if (it) html = `<b>${esc(it.ref)}</b>${it.val ? ` · ${esc(it.val)}` : ''}`;
    }
    if (!html) {
      this.tip.hidden = true;
      return;
    }
    const r = this.root.getBoundingClientRect();
    this.tip.innerHTML = html;
    this.tip.hidden = false;
    this.tip.style.left = `${Math.min(e.clientX - r.left + 14, r.width - 240)}px`;
    this.tip.style.top = `${e.clientY - r.top + 14}px`;
  }

  /** Bağımsız SVG dosyası metni: çerçeve ve antetli sayfa (stiller gömülü). */
  toSVGString(circuit, sim, title = t('Arcyra şema')) {
    const m = layoutSchematic(circuit, { std: this.std });
    if (!m.items.length) return null;
    this.sim = sim;
    const s = sheetFor(m, {
      title: circuit.name || title,
      date: new Date().toLocaleDateString(lang() === 'en' ? 'en-GB' : 'tr-TR'),
      docNo: 'ARC-001',
      rev: 'A',
      author: 'Arcyra',
      t,
    });
    let body = renderSchematic(m, { sheet: s, voltages: false });
    // dosyada gerilimler: simülasyon sonucu varsa sabit yazı olarak eklenir
    if (sim?.result?.nodeV && this.showV) {
      for (const tag of m.tags) {
        let v = null;
        try {
          v = sim.result.nodeV.get(termKey(tag.id, tag.t));
        } catch {
          v = null;
        }
        const str = fmtV(v);
        if (str) body += `<text class="s-tag" x="${tag.box[0] * G}" y="${(tag.box[3] - 0.15) * G}" font-size="7">${esc(str)}</text>`;
      }
    }
    // 1 ızgara (100 mil = 2,54 mm) = 10 px → milimetre ölçekli dosya
    const mm = (v) => Math.round(v * 2.54 * 100) / 100;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="${NS}" viewBox="${s.x0 * G} ${s.y0 * G} ${s.w * G} ${s.h * G}" width="${mm(s.w)}mm" height="${mm(s.h)}mm">
<title>${esc(circuit.name || title)}</title>
<style>${SCH_STYLE}</style>
${body}
</svg>`;
  }
}
