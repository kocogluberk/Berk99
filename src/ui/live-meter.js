// Canlı Ölçümler kartı: seçili kanalın gerilimini zaman içinde çizer; gerilim / akım / frekans kutucukları.
import { lang } from '../i18n.js';
import { frequency, niceMax, trimWindow, fmtFreq, meterChannels, pinVoltage } from './meter-math.js';
import { ICON } from './icons.js';

const SPAN = 2; // saniye
const SPAN_FAST = 0.02; // anahtarlamalı devrede (yavaş çekim)

export class LiveMeter {
  constructor(root, { getPart, gpioTerminals, fmt, t = (s) => s }) {
    this.root = root;
    this.getPart = getPart;
    this.gpioTerminals = gpioTerminals;
    this.fmt = fmt;
    this.t = t;
    this.buf = [];
    this.span = SPAN;
    this.channel = null;
    this.userPicked = false;
    root.innerHTML = `<div class="card-head"><h2 class="card-title"><span class="ci-pulse"></span>${t('Canlı Ölçümler')}</h2>
      <label class="meter-ch"><select id="meter-ch" aria-label="${t('Ölçüm kanalı')}"></select></label><button type="button" class="small ghost ic-print" id="meter-print" title="${t('Grafiği yazdır')}" aria-label="${t('Grafiği yazdır')}">${ICON.print}</button></div>
      <canvas id="meter-canvas" width="720" height="300" aria-label="${t('Gerilim grafiği')}"></canvas>
      <div class="meter-tiles">
        <div class="mt"><span class="mt-k"><i class="mt-ico v"></i>${t('Gerilim')}</span><b id="mt-v">—</b></div>
        <div class="mt"><span class="mt-k"><i class="mt-ico i"></i>${t('Akım')}</span><b id="mt-i">—</b></div>
        <div class="mt"><span class="mt-k"><i class="mt-ico f"></i>${t('Frekans')}</span><b id="mt-f">—</b></div>
      </div>`;
    this.sel = root.querySelector('#meter-ch');
    this.cv = root.querySelector('#meter-canvas');
    this.sel.addEventListener('change', () => {
      this.channel = this.sel.value;
      this.userPicked = true;
      this.buf = [];
    });
  }

  /** Kanal listesini güncelle; seçili parça varsa ona geç (kullanıcı seçmediyse) */
  sync(circuit, sim, selectedId) {
    const list = meterChannels(circuit, sim.states, this.getPart, this.gpioTerminals);
    const key = list.map((c) => `${c.id}=${c.label}`).join('|');
    if (key !== this.key) {
      this.key = key;
      this.sel.innerHTML = list.map((c) => `<option value="${c.id}">${c.label}</option>`).join('') || `<option value="">—</option>`;
    }
    this.list = list;
    if (selectedId && list.some((c) => c.id === selectedId && c.kind === 'comp') && selectedId !== this.lastSel) {
      this.lastSel = selectedId;
      this.channel = selectedId;
      this.userPicked = true;
      this.buf = [];
    }
    const cur = list.find((c) => c.id === this.channel);
    const outs = list.filter((c) => c.kind === 'pin' && sim.states.get(c.compId)?.pins?.get(c.gpio)?.mode === 'out');
    // tercih: kartın dahili LED pini (Uno'da D13), yoksa ilk çıkış pini
    const outPinNow = outs.find((c) => c.gpio === this.getPart(circuit.getComponent(c.compId)?.type)?.spec?.builtinLed) || outs[0];
    if (!this.userPicked && outPinNow && cur?.kind !== 'pin') this.channel = null; // program pin açınca ona geç
    if (!list.some((c) => c.id === this.channel)) {
      // varsayılan: çıkış yapan ilk pin (ör. D13), yoksa ilk kanal
      this.channel = (outPinNow || list[0])?.id ?? null;
      this.buf = [];
    }
    if (this.sel.value !== this.channel && this.channel) this.sel.value = this.channel;
    this.root.hidden = !list.length;
  }

  /** Bir örnek al (her karede) */
  sample(sim) {
    const ch = this.list?.find((c) => c.id === this.channel);
    const res = sim.result;
    if (!ch || !res) return;
    const comp = sim.circuit.getComponent(ch.compId);
    if (!comp) return; // yeni devre açıldı, kanal listesi daha yenilenmedi
    const r = res.comp.get(ch.compId);
    let v = null;
    let i = null;
    if (ch.kind === 'pin') {
      const p = r?.pins?.get(ch.gpio);
      v = pinVoltage(p, this.getPart(comp.type).spec?.vcc ?? 5);
      i = p?.i ?? null;
    } else if (r) {
      v = r.V ?? null;
      i = r.I ?? null;
    }
    if (v == null) return;
    const t = sim.time;
    this.fast = sim.net?.switching?.length > 0;
    const span = this.fast ? SPAN_FAST : SPAN;
    if (span !== this.span) {
      this.span = span;
      this.buf = [];
    }
    this.fsw = this.fast ? r?.fsw || null : null;
    if (this.buf.length && t < this.buf[this.buf.length - 1].t) this.buf = []; // sıfırlandı
    if (this.buf.length && t - this.buf[this.buf.length - 1].t < span / 480) return;
    this.buf.push({ t, v, i });
    trimWindow(this.buf, t, span);
  }

  draw() {
    const cv = this.cv;
    // değişiklik yoksa yeniden çizme (getComputedStyle + tuval maliyeti)
    const tail = this.buf[this.buf.length - 1];
    const key = `${this.channel}|${this.buf.length}|${tail?.t}|${cv.width}|${document.documentElement.className}`;
    if (key === this._drawKey) return;
    this._drawKey = key;
    const g = cv.getContext('2d');
    const W = cv.width;
    const H = cv.height;
    const css = getComputedStyle(this.root);
    const col = (n, d) => css.getPropertyValue(n).trim() || d;
    const accent = col('--accent', '#5b5cf0');
    const grid = col('--line', '#2c2c30');
    const muted = col('--muted', '#9a9aa2');
    g.clearRect(0, 0, W, H);
    const R = 10;
    const T = 12;
    const B = 40;
    const buf = this.buf;
    const vmax = niceMax(Math.max(1, ...buf.map((s) => Math.abs(s.v))));
    const vmin = buf.some((s) => s.v < -0.05) ? -vmax : 0;
    // eksen yazıları: devredeki basamak sayısına göre sol pay ("−10,0 V" kırpılmasın)
    const loc = lang() === 'en' ? 'en-GB' : 'tr-TR';
    const tick = (v) => `${v.toLocaleString(loc, { minimumFractionDigits: vmax < 100 ? 1 : 0, maximumFractionDigits: vmax < 100 ? 1 : 0 })} V`;
    g.font = '22px Inter Variable, Inter, sans-serif';
    const L = Math.ceil(Math.max(g.measureText(tick(vmax)).width, g.measureText(tick(vmin)).width)) + 14;
    const x = (t) => L + ((t - (buf.length ? buf[buf.length - 1].t - this.span : 0)) / this.span) * (W - L - R);
    const y = (v) => T + (1 - (v - vmin) / (vmax - vmin)) * (H - T - B);
    g.fillStyle = muted;
    g.strokeStyle = grid;
    g.lineWidth = 1.5;
    const steps = 5;
    for (let k = 0; k <= steps; k++) {
      const v = vmin + ((vmax - vmin) * k) / steps;
      const yy = Math.round(y(v)) + 0.5;
      g.beginPath();
      g.moveTo(L, yy);
      g.lineTo(W - R, yy);
      g.stroke();
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      g.fillText(tick(v), L - 8, yy);
    }
    g.textAlign = 'center';
    g.textBaseline = 'top';
    for (let k = 0; k <= 4; k++) {
      const xx = L + ((W - L - R) * k) / 4;
      const s = `${Math.round((this.span * 1000 * k) / 4).toLocaleString(loc)} ms`;
      const half = g.measureText(s).width / 2;
      g.fillText(s, Math.max(L + half, Math.min(W - 2 - half, xx)), H - B + 14); // ilk yazı "0,0 V"un altına girmesin
    }
    if (buf.length > 1) {
      g.strokeStyle = accent;
      g.lineWidth = 3.5;
      g.lineJoin = 'round';
      g.beginPath();
      buf.forEach((s, k) => {
        const xx = x(s.t);
        const yy = y(s.v);
        if (k === 0) g.moveTo(xx, yy);
        else {
          g.lineTo(xx, y(buf[k - 1].v)); // basamak (dijital sinyaller keskin görünsün)
          g.lineTo(xx, yy);
        }
      });
      g.stroke();
    }
    const last = buf[buf.length - 1];
    this.root.querySelector('#mt-v').textContent = last ? this.fmt(last.v, 'V') : '—';
    this.root.querySelector('#mt-i').textContent = last?.i != null ? this.fmt(Math.abs(last.i), 'A') : '—';
    this.root.querySelector('#mt-f').textContent = fmtFreq(this.fast ? this.fsw : frequency(buf));
  }
}
