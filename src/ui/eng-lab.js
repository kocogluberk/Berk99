// Mühendislik analizi penceresi: çalışma noktası, AC/Bode + gürültü, geçici hal + FFT/THD, Monte Carlo, en kötü durum,
// zorlanma, elektriksel kural denetimi, SPICE karşılaştırması ve rapor. Hesaplar src/analysis/ altında; devrenin KOPYASI
// üzerinde çalışır, açık devre ve çalışan simülasyon değişmez.
import { outputs, isSource, isSwitching, opTable, AnalysisError, operatingPoint, readOut } from '../analysis/core.js';
import { acSweep, acMetrics, noiseSweep } from '../analysis/ac.js';
import { transient, waveStats, harmonics, spectrum, MAX_POINTS } from '../analysis/tran.js';
import { toleranceVars, monteCarlo, worstCase, histogram } from '../analysis/tolerance.js';
import { stress } from '../analysis/stress.js';
import { runErc, fill } from '../analysis/erc.js';
import { parseOp, parseTable, interp, curveError } from '../analysis/compare.js';
import { spiceNetlist } from '../export/spice.js';
import { exportData } from '../export/data-export.js';
import { reportHtml, reportDocx } from '../export/report.js';
import { lineChart, hoverLine, histChart, svgToPng, PRINT } from './plot-xy.js';
import { schematicNetlist } from '../schematic/layout.js';
import { siFmt } from './data-core.js';
import { parseSI } from './calculators.js';
import { toBase64 } from '../pcb/zip.js';
import { fileBase } from '../pcb/gerber.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Birimli değer; 0,5 pikonun altı çözücü artığıdır, 0 yazılır */
const u = (v, unit, d = 4) => {
  if (v == null || !Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  const s = a < 5e-13 ? '0' : a < 1e-9 ? `${String(Number((v * 1e12).toPrecision(d))).replace('.', ',')} p` : siFmt(v, d);
  return `${s}${/[a-zµ]$/i.test(s) ? '' : ' '}${unit}`;
};
let en = false; // yüzde işaretinin yeri dile bağlı
const pc = (s) => (en ? `${s}%` : `%${s}`);
const pct = (v, d = 1) => (v == null || !Number.isFinite(v) ? '—' : pc((v * 100).toFixed(d).replace('.', ',')));
const dec = (v, d = 2) => (v == null || !Number.isFinite(v) ? '—' : v.toFixed(d).replace(/^-(0(?:\.0*)?)$/, '$1').replace('.', ','));
const KEY = 'devre3b.eng.report';

const TABS = [
  ['op', 'volt', 'Çalışma noktası'],
  ['ac', 'sine', 'AC ve gürültü'],
  ['tran', 'pulse', 'Geçici hal ve FFT'],
  ['mc', 'dice', 'Monte Carlo'],
  ['wc', 'sliders', 'En kötü durum'],
  ['stress', 'heat', 'Zorlanma'],
  ['erc', 'checkbox', 'Kural denetimi'],
  ['spice', 'scale', 'SPICE doğrulama'],
  ['report', 'file', 'Rapor'],
];
const HINT = {
  op: 'Kondansatörler açık, bobinler kısa devre sayılır; AC kaynaklar yalnız DC bileşenleriyle hesaba girer.',
  ac: 'Devre çalışma noktası çevresinde doğrusallaştırılır ve karmaşık denklemler her frekansta çözülür. Yalnız devrende gerçekten bulunan parçalar hesaba girer; hat ve kart parazitleri yoktur.',
  tran: 'Kondansatörler boş, bobinler akımsız başlar. Temel frekans verilirse harmonikler ve THD hesaplanır.',
  mc: 'Her çalıştırmada bütün değerler toleransı içinde rastgele seçilir ve devre yeniden çözülür. Normal dağılımda tolerans 3σ kabul edilir.',
  wc: 'Her değer toleransının iki ucuna götürülüp devre yeniden çözülür. 8 ya da daha az değerde bütün köşeler denenir.',
  stress: 'Çalışma değerleri anma değerleriyle karşılaştırılır. Yaygın paylar: güç %50, gerilim %80 (tantal %50), akım %75.',
  erc: 'Bağlantı hatalarını simülasyondan bağımsız arar: boşta uç, kısa devre, bağlanmamış besleme, dekuplaj, serbest geçiş diyotu.',
  spice: 'Aynı devre bağımsız bir çözücüde (ngspice) de çözülür ve sonuçlar yan yana konur.',
  report: 'Bu pencerede yaptığın analizler, şema ve malzeme listesi tek raporda toplanır.',
};

export class EngLab {
  /**
   * @param o { ctx() → {circuit, sim}, save, toast, t, lang(), schematicSvg(), bom() → rows, print(html, name), select(id) }
   */
  constructor(modal, o) {
    this.m = modal;
    this.o = o;
    this.t = o.t;
    this.tab = 'op';
    this.form = {}; // sekme → alan değerleri
    this.res = {}; // sekme → { blocks, data? }
    this.job = 0;
    const T = this.t;
    modal.innerHTML = `
      <div class="modal-card en-card" role="dialog" aria-modal="true" aria-label="${esc(T('Mühendislik analizi'))}">
        <div class="modal-head"><div><h2>${ICON.ruler} ${esc(T('Mühendislik analizi'))}</h2><p class="muted">${esc(T('Tasarımını hesapla, doğrula ve raporla.'))}</p></div><button type="button" class="ds-close" title="${esc(T('Kapat (Esc)'))}">${ICON.close}</button></div>
        <div class="en-body">
          <nav class="en-tabs" role="tablist">${TABS.map(([k, i, n]) => `<button type="button" role="tab" data-tab="${k}"><span>${ICON[i]}</span>${esc(T(n))}</button>`).join('')}</nav>
          <main class="en-main"><p class="hint en-hint"></p><form class="en-form"></form><div class="en-prog" hidden><i></i></div><div class="en-out" aria-live="polite"></div></main>
        </div>
      </div>`;
    this.$ = (s) => modal.querySelector(s);
    this.$('.ds-close').onclick = () => this.close();
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        e.stopPropagation();
        this.close();
      }
    });
    modal.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => this.show(b.dataset.tab)));
    this.$('.en-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.run();
    });
    this.$('.en-form').addEventListener('change', () => this.read());
  }

  get isOpen() {
    return !this.m.hidden;
  }

  open(tab) {
    en = this.o.lang() === 'en';
    const c = this.o.ctx().circuit;
    const sig = JSON.stringify(c.toJSON());
    if (sig !== this.sig) {
      // devre değişti: eski sonuçlar geçersiz
      this.sig = sig;
      this.res = {};
      this.outs = null;
      if (this.circuit !== c) this.form = { report: this.form.report };
      this.circuit = c;
    }
    this.m.hidden = false;
    this.show(tab || this.tab);
  }

  close() {
    this.job++;
    this.m.hidden = true;
  }

  // ---------------------------------------------------------------- form

  /** Ölçülebilir büyüklükler ve kaynaklar (devre başına bir kez) */
  lists() {
    if (!this.outs) {
      this.outs = outputs(this.circuit);
      this.srcs = this.circuit.components.filter(isSource);
      this.vars = toleranceVars(this.circuit);
      const f = this.circuit.components.find((c) => ['funcgen', 'acsource'].includes(c.type));
      this.freq = f?.props.freq || null;
      // varsayılan çıkış: osiloskopun son bağlı ucu, yoksa son düğüm
      const nodes = this.outs.filter((o) => o.kind === 'N');
      const scope = this.circuit.components.find((c) => /scope/.test(c.type));
      let pick = nodes.at(-1);
      if (scope) {
        const nets = schematicNetlist(this.circuit).nets;
        for (const t of [1, 0]) {
          const net = nets.find((n) => n.pins.some((q) => q.id === scope.id && q.t === t));
          const hit = net && nodes.find((o) => o.id === `N:${net.name}`);
          if (hit) {
            pick = hit;
            break;
          }
        }
      }
      this.defOut = (pick || this.outs[0])?.id;
    }
    return this;
  }

  defaults(tab) {
    const f = this.freq;
    const sw = !f && this.circuit.components.some(isSwitching); // anahtarlamalı kaynak: 20 ms, 1 µs
    return {
      op: {},
      ac: { source: this.srcs.find((c) => ['funcgen', 'acsource'].includes(c.type))?.id || this.srcs[0]?.id, out: this.defOut, f1: '1', f2: '1M', noise: false },
      tran: { outs: [this.defOut], tStop: siFmt(sw ? 0.02 : f ? 10 / f : 0.1).replace(/\s/g, ''), tStep: siFmt(sw ? 1e-6 : (f ? 10 / f : 0.1) / 2000).replace(/\s/g, ''), f0: f ? siFmt(f).replace(/\s/g, '') : '' },
      mc: { out: this.defOut, mode: sw ? 'mean' : 'op', tStop: sw ? '10m' : '100m', runs: sw ? '30' : '500', dist: 'normal', lo: '', hi: '', seed: '1' },
      wc: { out: this.defOut, mode: sw ? 'mean' : 'op', tStop: sw ? '10m' : '100m' },
      stress: { mode: f || sw ? 'tran' : 'op', tStop: siFmt(sw ? 0.02 : f ? 10 / f : 0.1).replace(/\s/g, '') },
      erc: {},
      spice: { mode: 'op', out: this.defOut, source: this.srcs.find((c) => ['funcgen', 'acsource'].includes(c.type))?.id || this.srcs[0]?.id, f1: '1', f2: '1M', tStop: siFmt(f ? 6 / f : 0.05).replace(/\s/g, '') },
      report: { title: this.circuit.name || '', ...savedMeta() },
    }[tab];
  }

  show(tab) {
    this.job++;
    this.tab = tab;
    this.m.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on);
      if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    this.$('.en-hint').textContent = this.t(HINT[tab]);
    this.$('.en-prog').hidden = true;
    const F = this.$('.en-form');
    if (!this.circuit.components.length) {
      F.innerHTML = '';
      this.$('.en-out').innerHTML = `<div class="en-empty">${esc(this.t('Devre boş.'))}</div>`;
      return;
    }
    this.lists();
    this.form[tab] = { ...this.defaults(tab), ...this.form[tab] };
    this.renderForm();
    if (tab === 'report') this.paintReport();
    else if (this.res[tab]) this.paint();
    else {
      this.$('.en-out').innerHTML = '';
      if (['op', 'erc', 'ac', 'stress'].includes(tab) && !(tab === 'ac' && !this.srcs.length)) this.run();
    }
  }

  renderForm() {
    const T = this.t;
    const v = this.form[this.tab];
    const inp = (k, label, unit, w = 90) => `<label>${esc(T(label))}<span><input name="${k}" value="${esc(v[k])}" style="width:${w}px" autocomplete="off" inputmode="${unit ? 'text' : 'numeric'}"/>${unit ? `<em>${unit}</em>` : ''}</span></label>`;
    const sel = (k, label, opts) => `<label>${esc(T(label))}<select name="${k}">${opts.map(([a, b]) => `<option value="${esc(a)}" ${String(v[k]) === String(a) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
    const outOpts = (kinds) => this.outs.filter((o) => !kinds || kinds.includes(o.kind)).map((o) => [o.id, o.label]);
    const srcOpts = this.srcs.map((c) => [c.id, c.label || c.id]);
    const go = (label) => `<button type="submit" class="primary en-go">${esc(T(label))}</button>`;
    const meas = () => sel('mode', 'Ölçüm', [['op', T('DC değer')], ['mean', T('Ortalama')], ['rms', 'RMS'], ['pp', T('Tepeden tepeye')], ['max', T('En büyük')], ['min', T('En küçük')], ['end', T('Süre sonundaki değer')]]) + (v.mode !== 'op' ? inp('tStop', 'Süre', 's') : '');
    const H = {
      op: () => '',
      erc: () => '',
      ac: () => (srcOpts.length ? sel('source', 'Giriş kaynağı', srcOpts) + sel('out', 'Çıkış', outOpts(['N', 'V', 'I'])) + inp('f1', 'Başlangıç', 'Hz') + inp('f2', 'Bitiş', 'Hz') + `<label class="en-chk"><input type="checkbox" name="noise" ${v.noise ? 'checked' : ''}/>${esc(T('Gürültü analizi'))}</label>` + go('Hesapla') : ''),
      tran: () => {
        const i = [0, 1, 2].map((k) => sel(`out${k}`, k ? `${T('Çıkış')} ${k + 1}` : 'Çıkış', k ? [['', '—'], ...outOpts()] : outOpts()));
        return i.join('') + inp('tStop', 'Süre', 's') + inp('tStep', 'Kayıt adımı', 's') + inp('f0', 'Temel frekans', 'Hz') + go('Hesapla');
      },
      mc: () => sel('out', 'Çıkış', outOpts()) + meas() + inp('runs', 'Çalıştırma', '') + sel('dist', 'Dağılım', [['normal', T('Normal (3σ)')], ['uniform', T('Düzgün')]]) + inp('lo', 'Alt sınır', ' ') + inp('hi', 'Üst sınır', ' ') + inp('seed', 'Tohum', '', 60) + go('Çalıştır') + this.varTable(),
      wc: () => sel('out', 'Çıkış', outOpts()) + meas() + go('Hesapla') + this.varTable(),
      stress: () => sel('mode', 'Çalışma durumu', [['op', T('DC çalışma noktası')], ['tran', T('Süre boyunca (tepe değer, ortalama güç)')]]) + (v.mode === 'tran' ? inp('tStop', 'Süre', 's') : '') + go('Hesapla'),
      spice: () =>
        sel('mode', 'Analiz', [['op', T('Çalışma noktası')], ['ac', 'AC'], ['tran', T('Geçici hal')]]) +
        (v.mode === 'ac' ? (srcOpts.length ? sel('source', 'Giriş kaynağı', srcOpts) : '') + inp('f1', 'Başlangıç', 'Hz') + inp('f2', 'Bitiş', 'Hz') : '') +
        (v.mode === 'tran' ? inp('tStop', 'Süre', 's') : '') +
        (v.mode !== 'op' ? sel('out', 'Çıkış', outOpts(['N'])) : '') +
        go('ngspice ile karşılaştır') +
        `<button type="button" class="small" data-act="cir">${ICON.download} ${esc(T('SPICE netlist (.cir)'))}</button>`,
      report: () =>
        inp('title', 'Proje adı', ' ', 240) + inp('author', 'Hazırlayan', ' ', 180) + inp('org', 'Kurum / ders', ' ', 180) + inp('no', 'Belge no', ' ') + inp('rev', 'Revizyon', ' ', 50) +
        `<label class="en-wide">${esc(T('Amaç ve notlar'))}<textarea name="notes" rows="3">${esc(v.notes || '')}</textarea></label>` +
        `<button type="button" class="primary" data-act="pdf">${ICON.download} PDF</button><button type="button" class="primary" data-act="docx">${ICON.download} Word (.docx)</button>`,
    };
    if (this.tab === 'tran') [0, 1, 2].forEach((k) => (v[`out${k}`] = v.outs[k] ?? ''));
    const F = this.$('.en-form');
    F.innerHTML = H[this.tab]();
    F.hidden = !F.innerHTML;
    F.querySelectorAll('select[name="mode"]').forEach((s) => s.addEventListener('change', () => (this.read(), this.renderForm())));
    F.querySelector('[data-act="cir"]')?.addEventListener('click', () => this.saveCir());
    F.querySelector('[data-act="pdf"]')?.addEventListener('click', () => this.report('pdf'));
    F.querySelector('[data-act="docx"]')?.addEventListener('click', () => this.report('docx'));
  }

  varTable() {
    const T = this.t;
    if (!this.vars.length) return `<p class="hint en-wide">${esc(T('Devrede toleransı tanımlanabilen parça yok.'))}</p>`;
    return `<details class="en-wide en-vars" ${this.varsOpen ? 'open' : ''}><summary>${esc(T('Toleranslar'))} (${this.vars.length})</summary><div class="en-vargrid">${this.vars
      .map((q, i) => `<label><b>${esc(q.ref)}</b> <small>${esc(u(q.unit === 'µF' ? q.nominal * 1e-6 : q.unit === 'mH' ? q.nominal * 1e-3 : q.nominal, q.unit === 'µF' ? 'F' : q.unit === 'mH' ? 'H' : q.unit))}</small><span>± <input data-tol="${i}" value="${dec(q.tol, q.tol % 1 ? 1 : 0)}" inputmode="decimal"/> %</span></label>`)
      .join('')}</div></details>`;
  }

  read() {
    const F = this.$('.en-form');
    const v = this.form[this.tab];
    for (const e of F.elements) if (e.name) v[e.name] = e.type === 'checkbox' ? e.checked : e.value;
    if (this.tab === 'tran') v.outs = [...new Set([v.out0, v.out1, v.out2].filter(Boolean))];
    F.querySelectorAll('[data-tol]').forEach((e) => {
      const x = Number(e.value.replace(',', '.'));
      if (x >= 0 && x < 100) this.vars[e.dataset.tol].tol = x;
    });
    this.varsOpen = F.querySelector('.en-vars')?.open;
    if (this.tab === 'report') saveMeta(v);
  }

  // ---------------------------------------------------------------- çalıştırma

  num(k, label, { opt = false, neg = false } = {}) {
    const s = String(this.form[this.tab][k] ?? '').trim();
    if (!s && opt) return null;
    const x = neg && s.startsWith('-') ? -parseSI(s.slice(1)) : parseSI(s);
    if (x == null || !Number.isFinite(x) || (!neg && !(x > 0))) throw new AnalysisError(`${this.t(label)}: ${this.t('geçerli bir değer yaz (ör. 4k7, 100n, 0,5).')}`);
    return x;
  }

  async run() {
    if (this.$('.en-form').elements.length) this.read();
    const tab = this.tab;
    const job = ++this.job;
    const P = this.$('.en-prog');
    P.hidden = false;
    P.firstChild.style.width = '0';
    const cb = {
      onProgress: (k) => job === this.job && (P.firstChild.style.width = `${Math.round(k * 100)}%`),
      cancelled: () => job !== this.job,
    };
    this.$('.en-out').classList.add('busy');
    await new Promise((r) => setTimeout(r, 15));
    let res;
    try {
      res = await this[`run_${tab}`](cb);
    } catch (e) {
      if (!(e instanceof AnalysisError)) console.error(e);
      res = { error: this.msg(e.message) };
    }
    if (job !== this.job) return;
    P.hidden = true;
    this.$('.en-out').classList.remove('busy');
    if (!res) return;
    this.res[tab] = res;
    this.paint();
  }

  out(id) {
    const o = this.outs.find((q) => q.id === id);
    if (!o) throw new AnalysisError('Çıkış seç.');
    return o;
  }

  /** "R1: metin" biçimindeki iletilerde metin kısmını çevirir */
  msg(s) {
    const a = this.t(s);
    if (a !== s) return a;
    const i = s.indexOf(': ');
    return i > 0 ? s.slice(0, i + 2) + this.t(s.slice(i + 2)) : s;
  }

  warn(list) {
    return list?.length ? [{ ul: [...new Set(list)].map((w) => `⚠ ${this.msg(w)}`), cls: 'en-warn' }] : [];
  }

  run_op() {
    const T = this.t;
    const r = opTable(this.circuit);
    const reg = { active: 'aktif', sat: 'doyum', off: 'kesim', triode: 'triyot', lin: 'doğrusal' };
    return {
      blocks: [
        ...this.warn(r.warnings),
        { sub: T('Düğüm gerilimleri'), table: { head: [T('Düğüm'), T('Gerilim')], rows: r.nodes.map((n) => [n.name, u(n.v, 'V')]) } },
        { sub: T('Parçalar'), table: { head: [T('Ref.'), T('Parça'), 'V', 'I', 'P', T('Bölge')], rows: r.parts.map((p) => [p.ref, T(p.name), u(p.V, 'V'), u(p.I, 'A'), u(p.P, 'W'), p.region ? T(reg[p.region] || p.region) : '']) } },
      ],
      data: null,
    };
  }

  run_ac() {
    const T = this.t;
    const v = this.form.ac;
    const o = this.out(v.out);
    const f1 = this.num('f1', 'Başlangıç');
    const f2 = this.num('f2', 'Bitiş');
    if (f2 <= f1 || f2 > 1e10 || f1 < 1e-4) throw new AnalysisError('Frekans aralığı hatalı.');
    const spec = { source: v.source, out: o, f1, f2, perDec: 40 };
    const r = v.noise ? noiseSweep(this.circuit, spec) : acSweep(this.circuit, spec);
    const pts = v.noise ? r.ac : r.points;
    const f = pts.map((p) => p.f);
    const mag = pts.map((p) => p.db);
    // faz sürekli çizilsin
    const ph = [];
    let off = 0;
    pts.forEach((p, i) => {
      if (i && p.phase + off - ph[i - 1] > 180) off -= 360;
      else if (i && p.phase + off - ph[i - 1] < -180) off += 360;
      ph.push(p.phase + off);
    });
    const M = acMetrics(pts);
    const hz = (x) => (x == null ? '—' : u(x, 'Hz', 4));
    const unit = o.kind === 'I' ? 'dB(A/V)' : 'dB';
    const marks = [M.fLow && { x: M.fLow, label: '−3 dB' }, M.fHigh && { x: M.fHigh, label: '−3 dB' }].filter(Boolean);
    const src = this.srcs.find((c) => c.id === v.source);
    const blocks = [
      ...this.warn(r.warnings),
      { p: `${o.label} / ${src?.label || ''}` },
      { stats: [[T('Tepe kazanç'), `${dec(M.peakDb)} dB`], [T('Tepe frekansı'), hz(M.peakF)], [T('Alt köşe (−3 dB)'), hz(M.fLow)], [T('Üst köşe (−3 dB)'), hz(M.fHigh)], [T('Bant genişliği'), hz(M.bw)], ...(M.unityF ? [[T('0 dB geçişi'), hz(M.unityF)]] : [])] },
      { chart: { kind: 'line', x: f, logX: true, xLabel: `${T('Frekans')} (Hz)`, xUnit: 'Hz', yLabel: `${T('Kazanç')} (${unit})`, unit: ' dB', series: [{ name: T('Kazanç'), y: mag }], marks } },
      { chart: { kind: 'line', x: f, logX: true, xLabel: `${T('Frekans')} (Hz)`, xUnit: 'Hz', yLabel: `${T('Faz')} (°)`, unit: '°', series: [{ name: T('Faz'), y: ph }], marks, h: 240 } },
    ];
    const cols = [{ name: T('Frekans'), unit: 'Hz', data: f }, { name: T('Kazanç'), unit, data: mag }, { name: T('Faz'), unit: 'deg', data: ph }];
    if (v.noise) {
      const n = r.points;
      blocks.push(
        { sub: T('Gürültü') },
        { stats: [[T('Toplam çıkış gürültüsü'), u(r.totalRms, 'V rms')], [T('Frekans bandı'), `${u(f1, 'Hz')} – ${u(f2, 'Hz')}`]] },
        { chart: { kind: 'line', x: f, logX: true, xLabel: `${T('Frekans')} (Hz)`, xUnit: 'Hz', yLabel: `${T('Çıkış gürültü yoğunluğu')} (V/√Hz)`, unit: 'V/√Hz', series: [{ name: T('Çıkış'), y: n.map((q) => q.out) }], h: 240 } },
        { table: { head: [T('Ref.'), T('Toplam güce katkı')], rows: r.contrib.slice(0, 12).map((q) => [q.ref, pct(q.share)]) } },
        { p: T('Dirençlerde ısıl, eklemlerde atış, op-amplarda tipik beyaz gürültü hesaplanır; 1/f gürültüsü yoktur.') },
      );
      cols.push({ name: T('Çıkış gürültüsü'), unit: 'V/rtHz', data: n.map((q) => q.out) });
    }
    return { blocks, data: { cols, logX: true, name: 'ac' } };
  }

  async run_tran(cb) {
    const T = this.t;
    const outs = this.form.tran.outs.map((id) => this.out(id));
    if (!outs.length) throw new AnalysisError('Çıkış seç.');
    const units = [...new Set(outs.map((o) => o.unit))];
    const tStop = this.num('tStop', 'Süre');
    const tStep = this.num('tStep', 'Kayıt adımı');
    if (tStop / tStep > MAX_POINTS) throw new AnalysisError(`En çok ${MAX_POINTS} nokta: adımı büyüt ya da süreyi kısalt.`);
    const f0 = this.num('f0', 'Temel frekans', { opt: true });
    const r = await transient(this.circuit, { tStop, tStep, outs }, cb);
    if (cb.cancelled()) return null;
    const blocks = [...this.warn([...r.warnings, ...r.events])];
    // farklı birimler ayrı grafikte: tek eksen
    for (const unit of units) {
      const idx = outs.map((o, i) => i).filter((i) => outs[i].unit === unit);
      blocks.push({ chart: { kind: 'line', x: r.t, xLabel: `${T('Süre')} (s)`, xUnit: 's', yLabel: `(${unit})`, unit, series: idx.map((i) => ({ name: outs[i].label, y: r.y[i] })) } });
    }
    blocks.push({ table: { head: [T('Çıkış'), T('En küçük'), T('En büyük'), T('Tepeden tepeye'), T('Ortalama'), 'RMS', T('AC RMS')], rows: outs.map((o, i) => {
      const s = waveStats(r.y[i]) || {};
      return [o.label, u(s.min, o.unit), u(s.max, o.unit), u(s.pp, o.unit), u(s.mean, o.unit), u(s.rms, o.unit), u(s.ac, o.unit)];
    }) } });
    const sp = spectrum(r.y[0], tStep).filter((q) => q.f > 0);
    if (sp.length > 4) {
      const top = Math.max(...sp.map((q) => q.amp)) || 1;
      blocks.push({ sub: `${T('Genlik spektrumu (FFT)')} — ${outs[0].label}` });
      blocks.push({ chart: { kind: 'line', x: sp.map((q) => q.f), logX: true, xLabel: `${T('Frekans')} (Hz)`, xUnit: 'Hz', yLabel: `${T('Genlik')} (dB, ${T('tepeye göre')})`, unit: ' dB', series: [{ name: T('Genlik'), y: sp.map((q) => Math.max(-140, 20 * Math.log10(Math.max(q.amp, 1e-30) / top))) }], h: 240 } });
    }
    if (f0) {
      const h = harmonics(r.y[0], tStep, f0);
      if (h) {
        blocks.push({ stats: [['THD', pct(h.thd, 2)], [T('Temel bileşen'), u(h.harmonics[0].amp, outs[0].unit)], ['DC', u(h.dc, outs[0].unit)]] });
        blocks.push({ table: { head: ['n', T('Frekans'), T('Tepe genlik'), T('Temele oran')], rows: h.harmonics.map((q) => [String(q.n), u(q.f, 'Hz'), u(q.amp, outs[0].unit), pct(q.rel, 2)]) } });
      } else blocks.push(...this.warn(['THD için kayıtta en az bir tam periyot ve periyot başına en az 4 nokta gerekir.']));
    }
    return { blocks, data: { cols: [{ name: 't', unit: 's', data: r.t }, ...outs.map((o, i) => ({ name: o.label, unit: o.unit, data: r.y[i] }))], name: 'gecici-hal' } };
  }

  measure() {
    const m = this.form[this.tab].mode;
    return m === 'op' ? { mode: 'op' } : { mode: 'tran', stat: m, tStop: this.num('tStop', 'Süre') };
  }

  async run_mc(cb) {
    const T = this.t;
    const v = this.form.mc;
    const o = this.out(v.out);
    const runs = Math.round(this.num('runs', 'Çalıştırma'));
    if (runs < 10 || runs > 20000) throw new AnalysisError('Çalıştırma sayısı 10 ile 20000 arasında olmalı.');
    const limits = { lo: this.num('lo', 'Alt sınır', { opt: true, neg: true }), hi: this.num('hi', 'Üst sınır', { opt: true, neg: true }) };
    const r = await monteCarlo(this.circuit, { vars: this.vars, out: o, measure: this.measure(), runs, dist: v.dist, seed: Math.round(Number(v.seed)) || 1, limits }, cb);
    if (cb.cancelled()) return null;
    if (!r.samples.length) throw new AnalysisError('Hiçbir örnek çözülemedi.');
    const U = (x) => u(x, o.unit, 5);
    return {
      blocks: [
        ...(r.failed ? [{ ul: [`⚠ ${r.failed} ${T('örnek çözülemedi ve sayılmadı.')}`], cls: 'en-warn' }] : []),
        { stats: [[T('Nominal'), U(r.nominal)], [T('Ortalama'), U(r.mean)], [T('Standart sapma'), U(r.std)], [T('En küçük – en büyük'), `${U(r.min)} – ${U(r.max)}`], [`${pc(1)} – ${pc(99)}`, `${U(r.p01)} – ${U(r.p99)}`], ...(r.yield != null ? [[T('Üretim verimi'), pct(r.yield, 2)], ['Cpk', dec(r.cpk)]] : [])] },
        { chart: { kind: 'hist', bins: histogram(r.samples), limits, nominal: r.nominal, xLabel: `${o.label} (${o.unit})`, yLabel: T('Örnek sayısı') } },
        { p: `${r.samples.length} ${T('çalıştırma')} · ${T(v.dist === 'normal' ? 'Normal (3σ)' : 'Düzgün')} · ${T('Tohum')} ${v.seed}` },
        this.tolBlock(),
      ],
      data: { cols: [{ name: 'n', unit: '', data: r.samples.map((_, i) => i + 1) }, { name: o.label, unit: o.unit, data: r.samples }], name: 'monte-carlo' },
    };
  }

  tolBlock() {
    return { p: `${this.t('Toleranslar')}: ${this.vars.filter((q) => q.tol > 0).map((q) => `${q.ref} ±${pc(dec(q.tol, q.tol % 1 ? 1 : 0))}`).join(', ')}` };
  }

  async run_wc(cb) {
    const T = this.t;
    const o = this.out(this.form.wc.out);
    const r = await worstCase(this.circuit, { vars: this.vars, out: o, measure: this.measure() }, cb);
    if (!r || cb.cancelled()) return null;
    const U = (x) => u(x, o.unit, 5);
    const d = (x) => `${x > 0 ? '+' : ''}${u(x, o.unit)}`;
    return {
      blocks: [
        { stats: [[T('Nominal'), U(r.nominal)], [T('En düşük'), U(r.min)], [T('En yüksek'), U(r.max)], [T('İstatistiksel (RSS)'), `± ${u(r.rss, o.unit)}`]] },
        { p: `${T('En düşük köşe')}: ${r.cornerMin}` },
        { p: `${T('En yüksek köşe')}: ${r.cornerMax}` },
        { p: T(r.exact ? 'Bütün köşeler denendi.' : 'Köşe, duyarlılıkların işaretine göre seçildi; çıkış değere göre tek yönlü değişmiyorsa gerçek uç daha geniş olabilir.') },
        { sub: T('Duyarlılık'), table: { head: [T('Ref.'), T('Tolerans'), T('+ uçta değişim'), T('− uçta değişim'), T('Duyarlılık (%/%)')], rows: r.sens.map((s) => [s.ref, `±${pc(dec(s.tol, s.tol % 1 ? 1 : 0))}`, d(s.plus), d(s.minus), s.norm == null || Math.abs(r.nominal) < 1e-9 ? '—' : dec(s.norm, 3)]) } },
      ],
    };
  }

  async run_stress(cb) {
    const T = this.t;
    const v = this.form.stress;
    const r = await stress(this.circuit, v.mode === 'tran' ? { tStop: this.num('tStop', 'Süre') } : {}, cb);
    if (cb.cancelled()) return null;
    const Q = { P: ['Güç', 'W'], V: ['Gerilim', 'V'], I: ['Akım', 'A'] };
    const S = { over: '⛔ Aşıldı', warn: '⚠ Pay az', ok: '✓ Uygun' };
    const n = (k) => r.rows.filter((q) => q.status === k).length;
    return {
      blocks: [
        ...this.warn(r.warnings),
        { stats: [[T(S.over), String(n('over'))], [T(S.warn), String(n('warn'))], [T(S.ok), String(n('ok'))]] },
        { table: { head: [T('Ref.'), T('Büyüklük'), T('Çalışma'), T('Anma'), T('Kullanım'), T('Önerilen'), T('Durum')], rows: r.rows.map((q) => [q.ref, T(q.avg ? 'Ortalama akım' : Q[q.q][0]), u(q.value, Q[q.q][1]), u(q.max, Q[q.q][1]), pct(q.ratio, 0), `≤ ${pct(q.limit, 0)}`, T(S[q.status])]), cls: r.rows.map((q) => `en-${q.status}`) } },
        ...(r.unrated.length ? [{ p: `${T('Anma değeri tanımlı olmayan, denetlenmeyen parçalar')}: ${r.unrated.join(', ')}` }] : []),
      ],
    };
  }

  run_erc() {
    const T = this.t;
    const r = runErc(this.circuit);
    const S = { error: '⛔ Hata', warn: '⚠ Uyarı', info: 'ℹ Bilgi' };
    if (!r.length) return { blocks: [{ p: `✓ ${T('Kural ihlali bulunmadı.')}` }] };
    return { blocks: [{ table: { head: [T('Tür'), T('Açıklama')], rows: r.map((q) => [T(S[q.level]), fill(T(q.tpl), q.args)]), cls: r.map((q) => ({ error: 'en-over', warn: 'en-warnrow', info: '' })[q.level]), ids: r.map((q) => q.ids[0]) } }] };
  }

  netlist(o = {}) {
    return spiceNetlist(this.circuit, { title: this.circuit.name || 'Arcyra', ...o });
  }

  async saveCir() {
    this.read();
    const v = this.form.spice;
    const a = {};
    try {
      if (v.mode === 'ac') a.ac = { source: v.source, f1: this.num('f1', 'Başlangıç'), f2: this.num('f2', 'Bitiş') };
      else if (v.mode === 'tran') [a.tran, a.step] = [this.num('tStop', 'Süre'), this.num('tStop', 'Süre') / 2000];
    } catch (e) {
      return this.o.toast(this.t(e.message), 'bad');
    }
    const N = this.netlist({ ...a, analysis: v.mode });
    await this.o.save({ name: `${this.base()}.cir`, data: N.text, mime: 'text/plain', filters: [{ name: 'SPICE', extensions: ['cir', 'net', 'sp'] }] });
  }

  async run_spice() {
    const T = this.t;
    const v = this.form.spice;
    const ng = window.devre?.ngspice;
    if (!ng) return { note: true, blocks: [{ p: T('Karşılaştırma Windows uygulamasında, bilgisayarında kurulu ngspice ile yapılır. Buradan .cir dosyasını indirip LTspice ya da ngspice ile açabilirsin.') }] };
    if (!(await ng.find())) return { note: true, blocks: [{ p: T('Bu bilgisayarda ngspice bulunamadı. ngspice ücretsizdir: ngspice.sourceforge.io adresinden indirip C:\\Spice64 klasörüne aç, sonra yeniden dene. Bu arada .cir dosyasını indirip LTspice ile de açabilirsin.') }] };
    const N = this.netlist({ analysis: 'op', shunt: true, ...(v.mode === 'ac' ? { ac: { source: v.source, f1: this.num('f1', 'Başlangıç'), f2: this.num('f2', 'Bitiş') } } : {}) });
    if (N.unsupported.length) throw new AnalysisError(`${T('SPICE modeli olmayan parçalar var, karşılaştırma yapılamaz')}: ${N.unsupported.map((c) => c.label || c.id).join(', ')}`);
    const nodes = this.outs.filter((o) => o.kind === 'N').map((o) => [o, N.nodeOf(o.comp, o.t)]).filter(([, n]) => n && n !== '0');
    if (!nodes.length) throw new AnalysisError('Karşılaştırılacak düğüm yok.');
    const fail = (r) => new AnalysisError(`${T('ngspice çözemedi')}: ${(r.log.match(/.*(error|too small|singular).*/i) || [''])[0].trim() || '—'}`);
    if (v.mode === 'op') {
      const r = await ng.run({ text: N.text, nodes: nodes.map((q) => q[1]), mode: 'op' });
      const m = parseOp(r.log);
      if (!m.size) throw fail(r);
      const op = operatingPoint(this.circuit);
      const rows = nodes.map(([o, n]) => ({ o, a: readOut(o, op.sim), b: m.get(n.toUpperCase()) })).filter((q) => q.b != null);
      const worst = Math.max(...rows.map((q) => Math.abs(q.a - q.b)));
      return { blocks: [...this.warn(op.warnings), { stats: [[T('En büyük fark'), u(worst, 'V')], [T('Düğüm sayısı'), String(rows.length)]] }, { table: { head: [T('Düğüm'), 'Arcyra', 'ngspice', T('Fark')], rows: rows.map((q) => [q.o.label, u(q.a, 'V', 5), u(q.b, 'V', 5), u(q.a - q.b, 'V', 3)]) } }] };
    }
    const o = this.out(v.out);
    const n = nodes.find((q) => q[0].id === o.id)?.[1];
    if (!n) throw new AnalysisError('Çıkış seç.');
    if (v.mode === 'ac') {
      const f1 = this.num('f1', 'Başlangıç');
      const f2 = this.num('f2', 'Bitiş');
      const r = await ng.run({ text: N.text, nodes: [n], mode: 'ac', f1, f2 });
      const tb = parseTable(r.data, 1, true);
      if (!tb.x.length) throw fail(r);
      const a = acSweep(this.circuit, { source: v.source, out: o, f1, f2, perDec: 40 }).points;
      const x = a.map((p) => p.f);
      const y = a.map((p) => p.db);
      const z = x.map((f) => 20 * Math.log10(Math.max(interp(tb.x, tb.y[0], f) ?? NaN, 1e-30)));
      const d = Math.max(...y.map((q, i) => (q > -100 && Number.isFinite(z[i]) ? Math.abs(q - z[i]) : 0)));
      return { blocks: [{ stats: [[T('En büyük fark'), `${dec(d, 3)} dB`]] }, { chart: { kind: 'line', x, logX: true, xLabel: `${T('Frekans')} (Hz)`, xUnit: 'Hz', yLabel: `${o.label} (dB)`, unit: ' dB', series: [{ name: 'Arcyra', y }, { name: 'ngspice', y: z }] } }], data: { cols: [{ name: 'f', unit: 'Hz', data: x }, { name: 'Arcyra', unit: 'dB', data: y }, { name: 'ngspice', unit: 'dB', data: z }], logX: true, name: 'karsilastirma-ac' } };
    }
    const tStop = this.num('tStop', 'Süre');
    const step = tStop / 2000;
    const [a, r] = [await transient(this.circuit, { tStop, tStep: step, outs: [o] }, {}), await ng.run({ text: N.text, nodes: [n], mode: 'tran', step, stop: tStop })];
    const tb = parseTable(r.data, 1, false);
    if (!tb.x.length) throw fail(r);
    const e = curveError(a.t, a.y[0], tb.x, tb.y[0]);
    const z = a.t.map((q) => interp(tb.x, tb.y[0], q));
    return {
      blocks: [
        ...this.warn(a.warnings),
        { stats: [[T('RMS fark'), pct(e?.rms, 2)], [T('Noktaların %95’inde fark en çok'), pct(e?.p95, 2)]] },
        { chart: { kind: 'line', x: a.t, xLabel: `${T('Süre')} (s)`, xUnit: 's', yLabel: `${o.label} (V)`, unit: 'V', series: [{ name: 'Arcyra', y: a.y[0] }, { name: 'ngspice', y: z }] } },
        { p: T('Oranlar dalganın tepe değerine göredir. Kendi kendine salınan devrelerde (555 gibi) küçük periyot farkı zamanla faz kaymasına dönüşür; orada frekansları karşılaştır.') },
      ],
      data: { cols: [{ name: 't', unit: 's', data: a.t }, { name: 'Arcyra', unit: 'V', data: a.y[0] }, { name: 'ngspice', unit: 'V', data: z }], name: 'karsilastirma' },
    };
  }

  run_report() {
    return null;
  }

  // ---------------------------------------------------------------- çizim

  chart(c, colors) {
    return c.kind === 'hist' ? histChart({ ...c, names: { nominal: this.t('Nominal'), lo: this.t('Alt sınır'), hi: this.t('Üst sınır') }, ...(colors ? { colors } : {}) }) : lineChart({ ...c, ...(colors ? { colors } : {}) });
  }

  paint() {
    const T = this.t;
    const r = this.res[this.tab];
    const O = this.$('.en-out');
    if (r.error) {
      O.innerHTML = `<div class="en-err">⛔ ${esc(r.error)}</div>`;
      return;
    }
    O.innerHTML =
      r.blocks
        .map((b, i) => {
          let h = b.sub ? `<h4>${esc(b.sub)}</h4>` : '';
          if (b.stats) h += `<dl class="en-stats">${b.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
          if (b.chart) h += `<div class="en-chart" data-ch="${i}">${this.chart(b.chart)}<button type="button" class="fig-print" data-pr="${i}" title="${esc(T('Grafiği yazdır'))}" aria-label="${esc(T('Grafiği yazdır'))}">${ICON.print}</button></div>`;
          if (b.table) h += `<div class="en-tw"><table class="en-table"><thead><tr>${b.table.head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map((q, k) => `<tr class="${b.table.cls?.[k] || ''}" ${b.table.ids?.[k] ? `data-id="${esc(b.table.ids[k])}"` : ''}>${q.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
          if (b.ul) h += `<ul class="${b.cls || ''}">${b.ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
          if (b.p) h += `<p class="hint">${esc(b.p)}</p>`;
          return h;
        })
        .join('') + (r.data ? `<div class="en-exp"><span>${esc(T('Veriyi indir'))}:</span><button type="button" class="small" data-x="csv">CSV</button><button type="button" class="small" data-x="m">MATLAB / Octave (.m)</button><button type="button" class="small" data-x="py">Python (.py)</button>${r.blocks.some((b) => b.chart) ? `<button type="button" class="small" data-pr="all">${ICON.print} ${esc(T('Grafikleri yazdır'))}</button>` : ''}</div>` : '');
    O.querySelectorAll('[data-pr]').forEach((b) => (b.onclick = () => this.printCharts(b.dataset.pr)));
    O.querySelectorAll('[data-ch]').forEach((e) => {
      const c = r.blocks[e.dataset.ch].chart;
      if (c.kind === 'line') hoverLine(e, c);
    });
    O.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => this.saveData(b.dataset.x)));
    O.querySelectorAll('tr[data-id]').forEach((tr) => {
      tr.title = T('Parçayı göster');
      tr.onclick = () => {
        this.close();
        this.o.select(tr.dataset.id);
      };
    });
  }

  /** Yazdırma penceresi: tek grafik ya da sekmedeki hepsi */
  printCharts(which) {
    const T = this.t;
    const blocks = this.res[this.tab].blocks;
    const name = T(TABS.find(([k]) => k === this.tab)[2]);
    let sub = '';
    const charts = [];
    blocks.forEach((b, i) => {
      if (b.sub) sub = b.sub;
      if (!b.chart || (which !== 'all' && i !== Number(which))) return;
      const c = b.chart;
      charts.push({ ...c, title: sub || `${name}${c.kind === 'hist' ? ` — ${c.xLabel}` : ` — ${/^\(/.test(c.yLabel || '') ? c.series.map((s) => s.name).join(', ') : c.yLabel}`}`, wave: this.tab === 'tran' && !c.logX, h: undefined, w: undefined });
    });
    // Monte Carlo: özet değerler grafiğin altında
    const st = this.tab === 'mc' && blocks.find((b) => b.stats)?.stats;
    if (st) for (const c of charts) c.table = { head: st.map((q) => q[0]), rows: [st.map((q) => q[1])] };
    this.o.printCharts({ title: this.circuit.name || name, charts });
  }

  base() {
    return fileBase(this.circuit.name || 'arcyra');
  }

  async saveData(kind) {
    const { cols, logX, name } = this.res[this.tab].data;
    const data = exportData(kind, cols, { title: this.circuit.name || 'Arcyra', logX, decimal: this.o.lang() === 'en' ? '.' : ',' });
    const M = { csv: ['text/csv', 'CSV'], m: ['text/plain', 'MATLAB'], py: ['text/x-python', 'Python'] }[kind];
    // .m dosya adı geçerli bir MATLAB tanımlayıcısı olmalı
    const fn = kind === 'm' ? `${this.base()}_${name}`.replace(/[^A-Za-z0-9_]/g, '_').replace(/^(?=\d)/, 'a') : `${this.base()}-${name}`;
    await this.o.save({ name: `${fn}.${kind}`, data: kind === 'csv' ? `\ufeff${data}` : data, mime: M[0], filters: [{ name: M[1], extensions: [kind] }] });
  }

  // ---------------------------------------------------------------- rapor

  /** Rapora girecek, hatasız tamamlanmış analizler */
  done() {
    return TABS.filter(([k]) => k !== 'report' && this.res[k] && !this.res[k].error && !this.res[k].note);
  }

  paintReport() {
    const T = this.t;
    const have = this.done();
    this.$('.en-out').innerHTML = `<h4>${esc(T('Rapora girecekler'))}</h4><ul class="en-inc"><li>✓ ${esc(T('Şema'))}</li><li>✓ ${esc(T('Malzeme listesi'))}</li>${TABS.filter(([k]) => k !== 'report')
      .map(([k, , n]) => (have.some((h) => h[0] === k) ? `<li>✓ ${esc(T(n))}</li>` : `<li class="off">○ ${esc(T(n))} — <button type="button" class="link" data-go="${k}">${esc(T('henüz yapılmadı'))}</button></li>`))
      .join('')}</ul>`;
    this.$('.en-out').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => this.show(b.dataset.go)));
  }

  async report(kind) {
    this.read();
    const T = this.t;
    const v = this.form.report;
    const word = kind === 'docx';
    const blocks = [];
    let fig = 0;
    const svgBlock = async (svg, w, h, caption) => (word ? { png: await svgToPng(svg, w, h), caption } : { svg, caption });
    try {
      if (v.notes?.trim()) blocks.push({ h: T('Amaç ve notlar') }, ...v.notes.trim().split(/\n+/).map((p) => ({ p })));
      const sch = this.o.schematicSvg();
      if (sch) {
        const vb = sch.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/);
        blocks.push({ h: T('Şema') }, await svgBlock(sch, 1200, vb ? (1200 * vb[2]) / vb[1] : 850, this.circuit.name || ''));
      }
      blocks.push({ h: T('Malzeme listesi') }, { table: { head: [T('Adet'), T('Parça'), T('Değer'), T('Etiketler')], rows: this.o.bom().map((r) => [String(r.labels.length), T(r.name), r.value, r.labels.join(', ')]) } });
      for (const [k, , name] of this.done()) {
        blocks.push({ h: T(name) });
        for (const b of this.res[k].blocks) {
          if (b.sub) blocks.push({ p: b.sub });
          if (b.stats) blocks.push({ table: { head: [T('Büyüklük'), T('Değer')], rows: b.stats } });
          if (b.chart) blocks.push(await svgBlock(this.chart(b.chart, PRINT), 860, b.chart.h || (b.chart.kind === 'hist' ? 280 : 300), `${T('Şekil')} ${++fig}. ${T(name)}${b.chart.xLabel ? ` — ${b.chart.kind === 'hist' ? b.chart.xLabel : b.chart.yLabel}` : ''}`));
          if (b.table) blocks.push({ table: b.table });
          if (b.ul) blocks.push({ ul: b.ul });
          if (b.p) blocks.push({ p: b.p });
        }
      }
      blocks.push({ h: T('Yöntem ve sınırlar') }, { p: T('Sonuçlar Arcyra devre çözücüsüyle, parçaların tipik değerlerine göre hesaplandı. Kart ve kablo parazitleri, elektromanyetik girişim ve ayrıntılı ısıl davranış hesaba katılmaz. Üretimden önce üretici belgeleri ve ölçümle doğrulanmalıdır.') });
      const title = v.title?.trim() || T('Devre analiz raporu');
      const meta = {
        title,
        lang: this.o.lang(),
        rows: [[T('Hazırlayan'), v.author], [T('Kurum / ders'), v.org], [T('Belge no'), v.no], [T('Revizyon'), v.rev], [T('Tarih'), new Date().toLocaleDateString(this.o.lang() === 'en' ? 'en-GB' : 'tr-TR')]],
      };
      const name = `${fileBase(title)}-rapor`;
      if (word) await this.o.save({ name: `${name}.docx`, data: toBase64(reportDocx(meta, blocks)), encoding: 'base64', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', filters: [{ name: 'Word', extensions: ['docx'] }] });
      else await this.o.print(reportHtml(meta, blocks), `${name}.pdf`);
    } catch (e) {
      console.error(e);
      this.o.toast(`${T('Rapor oluşturulamadı')}: ${e.message}`, 'bad');
    }
  }
}

function savedMeta() {
  try {
    const { author = '', org = '', rev = 'A', no = '' } = JSON.parse(localStorage.getItem(KEY)) || {};
    return { author, org, rev, no, notes: '' };
  } catch {
    return { author: '', org: '', rev: 'A', no: '', notes: '' };
  }
}
function saveMeta({ author, org, rev, no }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ author, org, rev, no }));
  } catch {
    /* gizli kip */
  }
}
