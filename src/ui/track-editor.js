// Pist editörü: üstten 2B görünümde çizgi, duvar, engel, renk/kaygan bölge, rampa, başlangıç,
// kontrol noktası ve hedef çizilir; kendi pistlerim olarak saklanır, JSON ile paylaşılır.
import { sanitizeTrack, saveTrack, loadTracks, deleteTrack, exportTrack, importTrack, newTrackId, TRACK_LIMITS } from '../robot/tracks.js';
import { LINE_WIDTH } from '../robot/world.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const TOOLS = [
  ['line', ICON.edit, 'Çizgi', 'Tıkla: köşe ekle · sürükle: serbest çiz · ilk noktaya tıkla: kapat · Enter/çift tık: bitir'],
  ['wall', ICON.minus, 'Duvar', 'Sürükle: düz duvar'],
  ['box', ICON.box, 'Engel', 'Sürükle: dikdörtgen engel kutusu'],
  ['zone', ICON.palette, 'Bölge', 'Sürükle: renkli işaret ya da kaygan zemin'],
  ['ramp', ICON.scale, 'Rampa', 'Sürükle: rampa (uzun kenar yön)'],
  ['start', ICON.pin, 'Başlangıç', 'Tıkla ve sürükle: konum + bakış yönü'],
  ['check', ICON.check, 'Kontrol', 'Tıkla: sıradaki kontrol noktası'],
  ['goal', ICON.target, 'Hedef', 'Tıkla: bitiş noktası'],
  ['erase', ICON.trash, 'Sil', 'Tıkla: en yakın nesneyi sil'],
];

const ZONES = {
  red: { color: '#d2282d', label: 'kırmızı' },
  green: { color: '#28aa46', label: 'yeşil' },
  blue: { color: '#2850d2', label: 'mavi' },
  yellow: { color: '#e6c229', label: 'sarı' },
  slip: { color: '#9ed3ff', mu: 0.25, label: 'kaygan' },
};

function blank() {
  return { id: newTrackId(), name: 'Yeni pist', kind: 'line', size: { w: 300, h: 200 }, lines: [], walls: [], boxes: [], zones: [], ramps: [], start: { x: -110, z: 0, th: 0 }, goal: null, checks: [] };
}

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L)) : 0;
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
}

export class TrackEditor {
  /** o: { store, onSaved(track), onTest(track), toast(m,k) } */
  constructor(o) {
    this.o = o;
    this.tool = 'line';
    this.zone = 'red';
    this.rampH = 5;
    this.snap = true;
    this.undo = [];
    this.t = blank();
    const m = document.createElement('div');
    m.className = 'modal te-modal';
    m.hidden = true;
    m.innerHTML = `
      <div class="modal-card te-card" role="dialog" aria-modal="true" aria-label="Pist editörü">
        <div class="modal-head"><div><h2>${ICON.edit} Pist editörü</h2><p class="muted te-hint"></p></div><button type="button" class="ds-close" title="Kapat (Esc)">${ICON.close}</button></div>
        <div class="te-body">
          <div class="te-tools" role="toolbar" aria-label="Araçlar">${TOOLS.map(([id, ic, name, tip]) => `<button type="button" data-tool="${id}" title="${esc(tip)}"><span>${ic}</span>${esc(name)}</button>`).join('')}</div>
          <div class="te-stage"><canvas class="te-canvas"></canvas><div class="te-pos no-i18n"></div></div>
          <aside class="te-side">
            <label class="rw-field">Ad <input class="te-name" maxlength="40"></label>
            <div class="te-row">
              <label class="rw-field">Genişlik (cm) <input class="te-w" type="number" min="${TRACK_LIMITS.minSize}" max="${TRACK_LIMITS.maxSize}" step="10"></label>
              <label class="rw-field">Derinlik (cm) <input class="te-h" type="number" min="${TRACK_LIMITS.minSize}" max="${TRACK_LIMITS.maxSize}" step="10"></label>
            </div>
            <label class="rw-field">Zemin <select class="te-kind"><option value="line">Beyaz (çizgi pisti)</option><option value="arena">Gri (arena)</option></select></label>
            <label class="rw-check"><input type="checkbox" class="te-snap" checked> Izgaraya yapış (5 cm)</label>
            <div class="te-opt" data-for="line"><label class="rw-check"><input type="checkbox" class="te-dash"> Kesikli çizgi</label></div>
            <div class="te-opt" data-for="zone"><label class="rw-field">Bölge türü <select class="te-zone">${Object.entries(ZONES).map(([k, z]) => `<option value="${k}">${esc(z.label[0].toUpperCase() + z.label.slice(1))}${z.mu ? ' (μ 0,25)' : ''}</option>`).join('')}</select></label></div>
            <div class="te-opt" data-for="ramp"><label class="rw-field">Rampa yüksekliği (cm) <input class="te-rh" type="number" min="1" max="15" step="0.5" value="5"></label></div>
            <div class="te-stats muted"></div>
            <h4>Kendi pistlerim</h4>
            <ul class="te-list"></ul>
          </aside>
        </div>
        <div class="modal-foot">
          <div class="actions">
            <button type="button" class="te-undo" title="Geri al (Ctrl+Z)">${ICON.undo} Geri al</button>
            <button type="button" class="te-new">＋ Yeni</button>
            <button type="button" class="te-export">${ICON.download} Dışa aktar</button>
            <button type="button" class="te-import">${ICON.export} İçe aktar</button>
            <input type="file" class="te-file" accept=".json,application/json" hidden>
          </div>
          <div class="actions">
            <button type="button" class="te-save">${ICON.save} Kaydet</button>
            <button type="button" class="primary te-test">${ICON.play} Kaydet ve dene</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(m);
    this.m = m;
    const $ = (s) => m.querySelector(s);
    this.$ = $;
    this.cv = $('.te-canvas');
    $('.ds-close').onclick = () => this.close();
    m.addEventListener('click', (e) => e.target === m && this.close());
    m.querySelectorAll('[data-tool]').forEach((b) => (b.onclick = () => this.setTool(b.dataset.tool)));
    $('.te-name').oninput = (e) => (this.t.name = e.target.value);
    const size = () => {
      this._push();
      this.t.size = { w: +$('.te-w').value || 300, h: +$('.te-h').value || 200 };
      this.t = sanitizeTrack(this.t, this.t.id);
      this._layout();
    };
    $('.te-w').onchange = size;
    $('.te-h').onchange = size;
    $('.te-kind').onchange = (e) => {
      this.t.kind = e.target.value;
      this.draw();
    };
    $('.te-snap').onchange = (e) => (this.snap = e.target.checked);
    $('.te-zone').onchange = (e) => (this.zone = e.target.value);
    $('.te-rh').onchange = (e) => (this.rampH = Math.max(1, Math.min(15, +e.target.value || 5)));
    $('.te-undo').onclick = () => this.doUndo();
    $('.te-new').onclick = () => this.load(blank());
    $('.te-save').onclick = () => this.save();
    $('.te-test').onclick = () => {
      const t = this.save();
      if (t) {
        this.close();
        this.o.onTest?.(t);
      }
    };
    $('.te-export').onclick = () => {
      const blob = new Blob([exportTrack(this.t)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${(this.t.name || 'pist').replace(/[^\p{L}\p{N}_-]+/gu, '_')}.pist.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $('.te-import').onclick = () => $('.te-file').click();
    $('.te-file').onchange = async (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      try {
        this.load(importTrack(await f.text()));
        this.o.toast?.('Pist içe aktarıldı — kaydetmeyi unutma.', 'ok');
      } catch (err) {
        this.o.toast?.(`İçe aktarılamadı: ${err.message}`, 'warn');
      }
    };
    this._keys = (e) => {
      if (this.m.hidden) return;
      if (e.key === 'Escape') {
        if (this.cur) {
          this.cur = null;
          this.draw();
        } else this.close();
        e.stopPropagation();
      } else if (e.key === 'Enter' && this.cur?.kind === 'line') {
        this._finishLine(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !/INPUT|SELECT/.test(e.target.tagName)) {
        e.preventDefault();
        this.doUndo();
      }
    };
    document.addEventListener('keydown', this._keys, true);
    this._bindCanvas();
    this.ro = new ResizeObserver(() => this._layout());
    this.ro.observe($('.te-stage'));
  }

  open(track) {
    this.m.hidden = false;
    this.load(track ? sanitizeTrack(track, track.id) : this.t);
    this.setTool(this.tool);
  }

  close() {
    this.m.hidden = true;
    this.cur = null;
  }

  load(t) {
    this.t = JSON.parse(JSON.stringify(t));
    this.undo = [];
    this.cur = null;
    const $ = this.$;
    $('.te-name').value = this.t.name;
    $('.te-w').value = this.t.size.w;
    $('.te-h').value = this.t.size.h;
    $('.te-kind').value = this.t.kind;
    this._renderList();
    this._layout();
  }

  setTool(id) {
    this.tool = id;
    this.cur = null;
    this.m.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === id));
    this.m.querySelectorAll('.te-opt').forEach((d) => (d.hidden = d.dataset.for !== id));
    this.$('.te-hint').textContent = TOOLS.find((x) => x[0] === id)?.[3] || '';
    this.draw();
  }

  save() {
    const t = saveTrack(this.o.store, this.t);
    this.t.id = t.id;
    this._renderList();
    this.o.onSaved?.(t);
    this.o.toast?.(`“${t.name}” kaydedildi.`, 'ok');
    return t;
  }

  doUndo() {
    if (!this.undo.length) return;
    this.t = this.undo.pop();
    this.cur = null;
    this.draw();
  }

  _push() {
    this.undo.push(JSON.parse(JSON.stringify(this.t)));
    if (this.undo.length > 60) this.undo.shift();
  }

  _renderList() {
    const list = loadTracks(this.o.store);
    const ul = this.$('.te-list');
    ul.innerHTML = list.length
      ? list.map((t) => `<li class="${t.id === this.t.id ? 'on' : ''}"><button type="button" data-open="${esc(t.id)}">${esc(t.name)}</button><span class="muted">${t.size.w}×${t.size.h}</span><button type="button" class="te-del" data-del="${esc(t.id)}" title="Sil">${ICON.close}</button></li>`).join('')
      : '<li class="muted">Henüz kayıtlı pist yok.</li>';
    ul.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => this.load(list.find((t) => t.id === b.dataset.open))));
    ul.querySelectorAll('[data-del]').forEach(
      (b) =>
        (b.onclick = () => {
          const t = list.find((x) => x.id === b.dataset.del);
          if (!t || !confirm(`“${t.name}” silinsin mi? Skor tablosu ve hayalet tur da silinir.`)) return;
          deleteTrack(this.o.store, t.id);
          this.o.onDeleted?.(t.id);
          if (t.id === this.t.id) this.load(blank());
          else this._renderList();
        }),
    );
  }

  _stats() {
    const t = this.t;
    const pts = t.lines.reduce((n, l) => n + l.pts.length, 0);
    const len = t.lines.reduce((s, l) => {
      let a = 0;
      for (let i = 1; i < l.pts.length; i++) a += Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]);
      if (l.closed && l.pts.length > 2) a += Math.hypot(l.pts[0][0] - l.pts.at(-1)[0], l.pts[0][1] - l.pts.at(-1)[1]);
      return s + a;
    }, 0);
    this.$('.te-stats').textContent = `${t.lines.length} çizgi (${pts} nokta, ${(len / 100).toFixed(1).replace('.', ',')} m) · ${t.walls.length + t.boxes.length} duvar/engel · ${t.zones.length} bölge · ${t.ramps.length} rampa · ${t.checks.length} kontrol${t.goal ? ' · hedef var' : ''}`;
  }

  // ---------------------------------------------------------------- tuval

  _layout() {
    const st = this.$('.te-stage');
    const W = Math.max(100, st.clientWidth);
    const H = Math.max(100, st.clientHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = W * dpr;
    this.cv.height = H * dpr;
    this.cv.style.width = `${W}px`;
    this.cv.style.height = `${H}px`;
    const { w, h } = this.t.size;
    this.k = Math.min((W - 24) / w, (H - 24) / h);
    this.ox = W / 2;
    this.oz = H / 2;
    this.dpr = dpr;
    this.draw();
  }

  /** ekran → dünya (cm) */
  _world(e) {
    const r = this.cv.getBoundingClientRect();
    let x = (e.clientX - r.left - this.ox) / this.k;
    let z = (e.clientY - r.top - this.oz) / this.k;
    const { w, h } = this.t.size;
    x = Math.max(-w / 2, Math.min(w / 2, x));
    z = Math.max(-h / 2, Math.min(h / 2, z));
    if (this.snap) {
      x = Math.round(x / 5) * 5;
      z = Math.round(z / 5) * 5;
    }
    return [x, z];
  }

  _bindCanvas() {
    const cv = this.cv;
    let down = null;
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      const p = this._world(e);
      down = p;
      const t = this.t;
      switch (this.tool) {
        case 'line': {
          if (!this.cur) {
            this._push();
            this.cur = { kind: 'line', pts: [p], free: false };
          } else {
            const f = this.cur.pts[0];
            if (this.cur.pts.length > 2 && Math.hypot(p[0] - f[0], p[1] - f[1]) < 8) {
              this._finishLine(true);
              down = null;
              return;
            }
            this.cur.pts.push(p);
          }
          break;
        }
        case 'wall':
        case 'box':
        case 'zone':
        case 'ramp':
          this._push();
          this.cur = { kind: this.tool, a: p, b: p };
          break;
        case 'start':
          this._push();
          t.start = { x: p[0], z: p[1], th: t.start.th };
          this.cur = { kind: 'start' };
          break;
        case 'check':
          if (t.checks.length >= TRACK_LIMITS.maxChecks) break;
          this._push();
          t.checks.push({ x: p[0], z: p[1], r: 15 });
          break;
        case 'goal':
          this._push();
          t.goal = { x: p[0], z: p[1], r: 14 };
          break;
        case 'erase':
          this._erase(p);
          break;
      }
      this.draw();
    });
    cv.addEventListener('pointermove', (e) => {
      const p = this._world(e);
      this.$('.te-pos').textContent = `x ${Math.round(p[0])} · z ${Math.round(p[1])} cm`;
      if (!down || !this.cur) {
        if (this.cur?.kind === 'line') {
          this.cur.hover = p;
          this.draw();
        }
        return;
      }
      if (this.cur.kind === 'line') {
        // basılıyken sürükleme: serbest çizim (her 4 cm'de bir nokta)
        const last = this.cur.pts.at(-1);
        const raw = this._rawWorld(e);
        if (Math.hypot(raw[0] - last[0], raw[1] - last[1]) >= 4 && this.cur.pts.length < TRACK_LIMITS.maxPts) {
          this.cur.pts.push(raw);
          this.cur.free = true;
        }
      } else if (this.cur.kind === 'start') {
        const s = this.t.start;
        const raw = this._rawWorld(e);
        if (Math.hypot(raw[0] - s.x, raw[1] - s.z) > 3) s.th = Math.atan2(raw[1] - s.z, raw[0] - s.x);
      } else this.cur.b = p;
      this.draw();
    });
    const up = () => {
      if (!down) return;
      down = null;
      const c = this.cur;
      if (!c) return;
      if (c.kind === 'line') {
        if (c.free) this._finishLine(false);
        return;
      }
      if (c.kind === 'start') {
        this.cur = null;
        this.draw();
        return;
      }
      const [ax, az] = c.a;
      const [bx, bz] = c.b;
      const w = Math.abs(bx - ax);
      const h = Math.abs(bz - az);
      const cx = (ax + bx) / 2;
      const cz = (az + bz) / 2;
      const t = this.t;
      const n0 = t.walls.length + t.boxes.length + t.zones.length + t.ramps.length;
      if (c.kind === 'wall' && Math.hypot(bx - ax, bz - az) >= 5) t.walls.push([ax, az, bx, bz]);
      if (c.kind === 'box' && w >= 4 && h >= 4) t.boxes.push({ x: cx, z: cz, w, h });
      if (c.kind === 'zone' && w >= 4 && h >= 4) {
        const z = ZONES[this.zone];
        t.zones.push({ x: cx, z: cz, w, h, color: z.color, label: z.label, ...(z.mu ? { mu: z.mu } : {}) });
      }
      if (c.kind === 'ramp' && w >= 10 && h >= 10) {
        const along = w >= h;
        t.ramps.push({ x: cx, z: cz, w: along ? w : h, d: along ? h : w, h: this.rampH, dir: along ? 0 : Math.PI / 2 });
      }
      if (t.walls.length + t.boxes.length + t.zones.length + t.ramps.length === n0) this.undo.pop(); // çok küçük: bir şey eklenmedi
      this.cur = null;
      this.draw();
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', () => this.cur?.kind === 'line' && this._finishLine(false));
  }

  _rawWorld(e) {
    const r = this.cv.getBoundingClientRect();
    const { w, h } = this.t.size;
    return [Math.max(-w / 2, Math.min(w / 2, (e.clientX - r.left - this.ox) / this.k)), Math.max(-h / 2, Math.min(h / 2, (e.clientY - r.top - this.oz) / this.k))];
  }

  _finishLine(closed) {
    const c = this.cur;
    this.cur = null;
    if (!c) return;
    // çift tıklama son noktayı iki kez ekler: tekrarları at
    const pts = c.pts.filter((p, i) => !i || Math.hypot(p[0] - c.pts[i - 1][0], p[1] - c.pts[i - 1][1]) > 0.5);
    if (pts.length >= 2 && this.t.lines.length < TRACK_LIMITS.maxLines) this.t.lines.push({ pts, closed: closed && pts.length > 2, ...(this.$('.te-dash').checked ? { dash: [22, 6] } : {}) });
    else this.undo.pop();
    this.draw();
  }

  _erase([x, z]) {
    const t = this.t;
    const cand = [];
    t.lines.forEach((l, i) => {
      let d = Infinity;
      for (let k = 1; k < l.pts.length; k++) d = Math.min(d, segDist(x, z, l.pts[k - 1], l.pts[k]));
      if (l.closed) d = Math.min(d, segDist(x, z, l.pts.at(-1), l.pts[0]));
      cand.push([d, () => t.lines.splice(i, 1)]);
    });
    t.walls.forEach((w, i) => cand.push([segDist(x, z, [w[0], w[1]], [w[2], w[3]]), () => t.walls.splice(i, 1)]));
    const inRect = (o, w, h) => (Math.abs(x - o.x) <= w / 2 && Math.abs(z - o.z) <= h / 2 ? 0 : Math.hypot(Math.max(0, Math.abs(x - o.x) - w / 2), Math.max(0, Math.abs(z - o.z) - h / 2)));
    t.boxes.forEach((b, i) => cand.push([inRect(b, b.w, b.h), () => t.boxes.splice(i, 1)]));
    t.zones.forEach((b, i) => cand.push([inRect(b, b.w, b.h) + 0.5, () => t.zones.splice(i, 1)]));
    t.ramps.forEach((r, i) => cand.push([inRect(r, r.dir ? r.d : r.w, r.dir ? r.w : r.d) + 0.5, () => t.ramps.splice(i, 1)]));
    t.checks.forEach((c, i) => cand.push([Math.max(0, Math.hypot(x - c.x, z - c.z) - c.r), () => t.checks.splice(i, 1)]));
    if (t.goal) cand.push([Math.max(0, Math.hypot(x - t.goal.x, z - t.goal.z) - t.goal.r), () => (t.goal = null)]);
    cand.sort((a, b) => a[0] - b[0]);
    if (cand.length && cand[0][0] < 8) {
      this._push();
      cand[0][1]();
    }
  }

  draw() {
    const cv = this.cv;
    if (!cv.width || !this.k) return;
    const g = cv.getContext('2d');
    const { k, ox, oz, dpr } = this;
    const t = this.t;
    const X = (x) => ox + x * k;
    const Z = (z) => oz + z * k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    const { w, h } = t.size;
    g.fillStyle = t.kind === 'line' ? '#eceff3' : '#cfd6de';
    g.fillRect(X(-w / 2), Z(-h / 2), w * k, h * k);
    g.strokeStyle = 'rgba(0,0,0,0.07)';
    g.lineWidth = 1;
    for (let x = -w / 2; x <= w / 2 + 0.01; x += 10) {
      g.beginPath();
      g.moveTo(X(x), Z(-h / 2));
      g.lineTo(X(x), Z(h / 2));
      g.stroke();
    }
    for (let z = -h / 2; z <= h / 2 + 0.01; z += 10) {
      g.beginPath();
      g.moveTo(X(-w / 2), Z(z));
      g.lineTo(X(w / 2), Z(z));
      g.stroke();
    }
    for (const zn of t.zones) {
      g.fillStyle = zn.color;
      g.globalAlpha = zn.mu ? 0.55 : 0.9;
      g.fillRect(X(zn.x - zn.w / 2), Z(zn.z - zn.h / 2), zn.w * k, zn.h * k);
      g.globalAlpha = 1;
    }
    for (const r of t.ramps) {
      const rw = r.dir ? r.d : r.w;
      const rh = r.dir ? r.w : r.d;
      g.fillStyle = 'rgba(176,128,72,0.55)';
      g.fillRect(X(r.x - rw / 2), Z(r.z - rh / 2), rw * k, rh * k);
      g.strokeStyle = '#8b6b45';
      g.strokeRect(X(r.x - rw / 2), Z(r.z - rh / 2), rw * k, rh * k);
      g.fillStyle = '#5b3d1e';
      g.font = `${Math.max(10, 5 * k)}px sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`◭ ${String(r.h).replace('.', ',')} cm`, X(r.x), Z(r.z));
    }
    const poly = (pts, closed, dash) => {
      g.strokeStyle = '#111';
      g.lineWidth = Math.max(2, LINE_WIDTH * k);
      g.lineJoin = 'round';
      g.lineCap = dash ? 'butt' : 'round';
      g.setLineDash(dash ? dash.map((d) => d * k) : []);
      g.beginPath();
      pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      if (closed) g.closePath();
      g.stroke();
      g.setLineDash([]);
    };
    for (const l of t.lines) poly(l.pts, l.closed, l.dash);
    g.strokeStyle = '#475569';
    g.lineWidth = Math.max(3, 2 * k);
    g.lineCap = 'round';
    for (const wl of t.walls) {
      g.beginPath();
      g.moveTo(X(wl[0]), Z(wl[1]));
      g.lineTo(X(wl[2]), Z(wl[3]));
      g.stroke();
    }
    g.fillStyle = '#64748b';
    for (const b of t.boxes) g.fillRect(X(b.x - b.w / 2), Z(b.z - b.h / 2), b.w * k, b.h * k);
    // kontrol noktaları
    t.checks.forEach((c, i) => {
      g.strokeStyle = '#f97316';
      g.lineWidth = 2;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.arc(X(c.x), Z(c.z), c.r * k, 0, Math.PI * 2);
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#f97316';
      g.font = `bold ${Math.max(11, 6 * k)}px sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(i + 1), X(c.x), Z(c.z));
    });
    if (t.goal) {
      g.fillStyle = 'rgba(34,197,94,0.45)';
      g.beginPath();
      g.arc(X(t.goal.x), Z(t.goal.z), t.goal.r * k, 0, Math.PI * 2);
      g.fill();
      g.font = `${Math.max(12, 8 * k)}px sans-serif`;
      g.fillText('🏁', X(t.goal.x), Z(t.goal.z));
    }
    // başlangıç: robot dairesi + yön oku
    const s = t.start;
    g.fillStyle = 'rgba(99,102,241,0.35)';
    g.strokeStyle = '#6366f1';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(X(s.x), Z(s.z), 9 * k, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(X(s.x), Z(s.z));
    g.lineTo(X(s.x + Math.cos(s.th) * 16), Z(s.z + Math.sin(s.th) * 16));
    g.stroke();
    // dış çerçeve
    g.strokeStyle = '#3b4261';
    g.lineWidth = 3;
    g.strokeRect(X(-w / 2), Z(-h / 2), w * k, h * k);
    // çizilmekte olan
    const c = this.cur;
    if (c?.kind === 'line') {
      poly(c.hover && !c.free ? [...c.pts, c.hover] : c.pts, false, null);
      g.fillStyle = '#6366f1';
      for (const [x, z] of c.pts.length < 60 ? c.pts : [c.pts[0]]) {
        g.beginPath();
        g.arc(X(x), Z(z), 3, 0, Math.PI * 2);
        g.fill();
      }
    } else if (c?.a) {
      g.strokeStyle = '#6366f1';
      g.lineWidth = 2;
      g.setLineDash([6, 4]);
      if (c.kind === 'wall') {
        g.beginPath();
        g.moveTo(X(c.a[0]), Z(c.a[1]));
        g.lineTo(X(c.b[0]), Z(c.b[1]));
        g.stroke();
      } else g.strokeRect(X(Math.min(c.a[0], c.b[0])), Z(Math.min(c.a[1], c.b[1])), Math.abs(c.b[0] - c.a[0]) * k, Math.abs(c.b[1] - c.a[1]) * k);
      g.setLineDash([]);
    }
    this._stats();
  }
}
