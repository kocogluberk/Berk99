// Veri analizi penceresi: ölçümleri kaydet (zamanla / değer taraması / elle), grafikte çiz, eğri uydur,
// tabloyu ve istatistiği göster, CSV ve PNG olarak dışa aktar. Hesaplar: ./data-core.js
import { quantities, readQuantity, sweepProps, sweepValues, runSweep, stats, linearFit, expFit, quadFit, niceTicks, siFmt, toCSV } from './data-core.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const COLORS = ['#8b8cff', '#38bdf8', '#22c55e', '#f472b6', '#a78bfa', '#f87171'];
const MAX_ROWS = 5000;
const num = (s) => {
  const v = parseFloat(String(s).replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};
const fmtN = (v) => (v == null || !Number.isFinite(v) ? '—' : Math.abs(v) < 1e-12 ? '0' : String(Number(v.toPrecision(5))).replace('.', ','));

export class DataLab {
  /**
   * @param modal #data-modal
   * @param o { ctx() → {circuit, sim}, getPart, gpioTerminals, record(), changed(), save({name,data,encoding,mime,filters}), toast(m,k), isRunning() }
   */
  constructor(modal, o) {
    this.m = modal;
    this.o = o;
    this.mode = 'sweep';
    this.cols = [];
    this.rows = [];
    this.sel = new Set();
    this.xCol = 0;
    this.yCols = new Set([1]);
    this.fit = 'linear';
    this.rec = null;
    modal.innerHTML = `
      <div class="modal-card data-card" role="dialog" aria-modal="true" aria-label="Veri analizi">
        <div class="modal-head"><div><h2>${ICON.chart} Veri analizi</h2><p class="muted">Ölç, kaydet, grafiğini çiz ve formülünü bul.</p></div><button type="button" class="ds-close" title="Kapat (Esc)">${ICON.close}</button></div>
        <div class="dl-body">
          <aside class="dl-side">
            <div class="dl-seg" role="tablist">
              <button type="button" data-mode="sweep" title="Bir parçanın değerini adım adım değiştirip ölç">${ICON.sliders} Tarama</button>
              <button type="button" data-mode="time" title="Simülasyon çalışırken belirli aralıklarla kaydet">${ICON.clock} Zamanla</button>
              <button type="button" data-mode="manual" title="Düğmeye her bastığında bir satır ekle">${ICON.hand} Elle</button>
            </div>
            <div class="dl-mode"></div>
            <h4>Ölçülecek büyüklükler</h4>
            <div class="dl-qs"></div>
          </aside>
          <main class="dl-main">
            <div class="dl-chartbar">
              <label>X <select class="dl-x"></select></label>
              <span class="dl-ys"></span>
              <label>Eğri <select class="dl-fit"><option value="none">Yok</option><option value="linear">Doğrusal</option><option value="quad">2. derece</option><option value="exp">Üstel</option></select></label>
            </div>
            <div class="dl-chart"></div>
            <div class="dl-fitout"></div>
            <div class="dl-actions">
              <button type="button" class="small dl-csv">${ICON.download} CSV</button>
              <button type="button" class="small dl-copy">${ICON.copy} Tabloyu kopyala</button>
              <button type="button" class="small dl-png">${ICON.camera} Grafiği kaydet</button>
              <button type="button" class="small dl-print">${ICON.print} Yazdır</button>
              <button type="button" class="small danger dl-clear">${ICON.trash} Temizle</button>
              <span class="dl-count muted"></span>
            </div>
            <div class="dl-tablewrap"></div>
          </main>
        </div>
      </div>`;
    const $ = (s) => modal.querySelector(s);
    this.$ = $;
    $('.ds-close').onclick = () => this.close();
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        e.stopPropagation();
        this.close();
      }
    });
    modal.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => this.setMode(b.dataset.mode)));
    $('.dl-x').onchange = (e) => {
      this.xCol = Number(e.target.value);
      this.yCols.delete(this.xCol);
      if (!this.yCols.size) this.yCols.add(this.cols.findIndex((_, i) => i !== this.xCol));
      this.renderResults();
    };
    $('.dl-fit').onchange = (e) => {
      this.fit = e.target.value;
      this.renderResults();
    };
    $('.dl-csv').onclick = () => this.exportCSV();
    $('.dl-copy').onclick = () => this.copyTable();
    $('.dl-png').onclick = () => this.exportPNG();
    $('.dl-print').onclick = () => this.o.print({ charts: [this.printChart()] });
    $('.dl-clear').onclick = () => {
      if (this.rows.length && !confirm('Kaydedilen tüm ölçümler silinsin mi?')) return;
      this.stopRec();
      this.rows = [];
      this.renderResults();
    };
  }

  // ---------------------------------------------------------------- açma / kapama
  open() {
    this.m.hidden = false;
    this.refreshSources();
    this.setMode(this.mode);
    this.renderResults();
    this.m.querySelector('.data-card').focus?.();
  }
  close() {
    this.m.hidden = true;
  }
  get isOpen() {
    return !this.m.hidden;
  }

  /** Devredeki büyüklükleri ve taranabilir özellikleri yeniden oku */
  refreshSources() {
    const { circuit, sim } = this.o.ctx();
    this.qs = quantities(circuit, sim.states, this.o.getPart, this.o.gpioTerminals);
    this.sp = sweepProps(circuit, this.o.getPart);
    // geçerliliğini yitirenleri at; ilk açılışta mantıklı varsayılan seç
    for (const id of [...this.sel]) if (!this.qs.some((q) => q.id === id)) this.sel.delete(id);
    if (!this.sel.size) {
      const pick = this.qs.find((q) => q.kind === 'I') || this.qs[0];
      if (pick) this.sel.add(pick.id);
      const v = this.qs.find((q) => q.kind === 'V' && q.compId === pick?.compId);
      if (v) this.sel.add(v.id);
    }
    const box = this.$('.dl-qs');
    box.innerHTML = this.qs.length
      ? this.qs.map((q) => `<label class="dl-q"><input type="checkbox" value="${esc(q.id)}" ${this.sel.has(q.id) ? 'checked' : ''}/> ${esc(q.label)} <small>(${esc(q.unit)})</small></label>`).join('')
      : '<p class="hint">Devrede ölçülecek parça yok.</p>';
    box.querySelectorAll('input').forEach((c) =>
      c.addEventListener('change', () => {
        c.checked ? this.sel.add(c.value) : this.sel.delete(c.value);
      }),
    );
  }

  selectedQs() {
    return this.qs.filter((q) => this.sel.has(q.id));
  }

  // ---------------------------------------------------------------- kipler
  setMode(mode) {
    if (this.rec && mode !== 'time') this.stopRec();
    this.mode = mode;
    this.m.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
    const box = this.$('.dl-mode');
    if (mode === 'sweep') {
      const opts = this.sp.map((p, i) => `<option value="${i}">${esc(p.label)}${p.unit ? ` (${esc(p.unit)})` : ''}</option>`).join('');
      const p0 = this.sp[0];
      box.innerHTML = this.sp.length
        ? `<label class="pfield">Değiştirilecek değer<select class="dl-sp">${opts}</select></label>
          <div class="dl-row"><label class="pfield">Başlangıç<input type="text" class="dl-from" value="${fmtN(p0?.min ?? 0)}"/></label><label class="pfield">Bitiş<input type="text" class="dl-to" value="${fmtN(p0 ? Math.max(p0.value * 2, (p0.min ?? 0) + 1) : 1)}"/></label></div>
          <div class="dl-row"><label class="pfield">Adım sayısı<input type="number" class="dl-steps" value="11" min="2" max="200"/></label><label class="pfield">Oturma süresi (s)<input type="text" class="dl-settle" value="0,3"/></label></div>
          <label class="dl-chk"><input type="checkbox" class="dl-log"/> Logaritmik adımlar</label>
          <button type="button" class="primary dl-run">${ICON.play} Taramayı çalıştır</button>
          <p class="hint">Örnek: pil gerilimini 0 → 9 V tarayıp LED’in akımını ölç: diyot eğrisi çıkar.</p>`
        : '<p class="hint">Devrede değiştirilebilir sayısal değer yok (ör. pil gerilimi, direnç, potansiyometre konumu).</p>';
      const spSel = box.querySelector('.dl-sp');
      spSel?.addEventListener('change', () => {
        const p = this.sp[Number(spSel.value)];
        box.querySelector('.dl-from').value = fmtN(p.min ?? 0);
        box.querySelector('.dl-to').value = fmtN(Math.max(p.value * 2, (p.min ?? 0) + 1));
      });
      box.querySelector('.dl-run')?.addEventListener('click', () => this.runSweep());
    } else if (mode === 'time') {
      box.innerHTML = `<div class="dl-row"><label class="pfield">Aralık<select class="dl-int"><option value="0.05">0,05 s</option><option value="0.1" selected>0,1 s</option><option value="0.25">0,25 s</option><option value="0.5">0,5 s</option><option value="1">1 s</option></select></label>
        <label class="pfield">En fazla süre<select class="dl-dur"><option value="5">5 s</option><option value="10" selected>10 s</option><option value="30">30 s</option><option value="60">60 s</option><option value="300">5 dk</option></select></label></div>
        <button type="button" class="primary dl-rec">${this.rec ? `${ICON.stop} Kaydı durdur` : `${ICON.rec} Kaydı başlat`}</button>
        <p class="hint">Simülasyon çalışırken seçili büyüklükler simülasyon zamanına göre kaydedilir. Örnek: RC devresinde kondansatörün dolma eğrisi → üstel uydurma τ’yu verir.</p>`;
      box.querySelector('.dl-rec').onclick = () => (this.rec ? this.stopRec() : this.startRec());
    } else {
      box.innerHTML = `<label class="pfield">X değeri (isteğe bağlı)<input type="text" class="dl-mx" placeholder="boşsa sıra numarası"/></label>
        <button type="button" class="primary dl-add">＋ Ölçüm ekle</button>
        <p class="hint">Devrede bir şeyi değiştir (ışık, sıcaklık, anahtar…), sonra “Ölçüm ekle” ile o anki değerleri tabloya yaz.</p>`;
      box.querySelector('.dl-add').onclick = () => this.addManual();
    }
  }

  /** Yeni veri kümesi başlatılırken sütunları kur */
  begin(xLabel, xUnit) {
    const qs = this.selectedQs();
    if (!qs.length) {
      this.o.toast?.('Önce ölçülecek en az bir büyüklük seç.', 'bad');
      return null;
    }
    this.cols = [{ label: xLabel, unit: xUnit }, ...qs.map((q) => ({ label: q.label, unit: q.unit, id: q.id }))];
    this.rows = [];
    this.xCol = 0;
    this.yCols = new Set(qs.map((_, i) => i + 1).slice(0, 3));
    return qs;
  }

  runSweep() {
    const box = this.$('.dl-mode');
    const p = this.sp[Number(box.querySelector('.dl-sp').value)];
    const from = num(box.querySelector('.dl-from').value);
    const to = num(box.querySelector('.dl-to').value);
    const steps = Number(box.querySelector('.dl-steps').value) || 11;
    const settle = Math.min(5, Math.max(0.05, num(box.querySelector('.dl-settle').value) ?? 0.3));
    if (from == null || to == null || from === to) return this.o.toast?.('Başlangıç ve bitiş değerlerini kontrol et.', 'bad');
    if (this.o.ctx().sim.ensureNet().switching.length) return this.o.toast?.('Bu devre darbe darbe hesaplanıyor; tarama çıkışın oturmasını bekleyemez. LM2575 kullanıyorsan Benzetim ayarını “Hızlı” yap ya da Araçlar → Mühendislik analizi → Geçici hal kullan.', 'bad');
    const qs = this.begin(p.label, p.unit);
    if (!qs) return;
    const values = sweepValues(from, to, steps, box.querySelector('.dl-log').checked);
    try {
      this.rows = runSweep(this.o.ctx(), { compId: p.compId, key: p.key, values, settle }, qs);
    } catch (e) {
      this.o.toast?.(`Tarama yapılamadı: ${e.message}`, 'bad');
    }
    this.o.changed?.();
    this.renderResults();
    this.o.toast?.(`${this.rows.length} ölçüm alındı.`);
  }

  startRec() {
    const box = this.$('.dl-mode');
    const qs = this.begin('Zaman', 's');
    if (!qs) return;
    const { sim } = this.o.ctx();
    // t: kayıt saati. Dinamik devrede simülasyon zamanını izler; durağan (DC) devrede sim.time ilerlemez, kare süresiyle sayılır.
    this.rec = { qs, t: 0, next: 0, last: sim.time || 0, dt: Number(box.querySelector('.dl-int').value), dur: Number(box.querySelector('.dl-dur').value) };
    box.querySelector('.dl-rec').innerHTML = `${ICON.stop} Kaydı durdur`;
    if (!this.o.isRunning?.()) this.o.toast?.('Simülasyon duraklatılmış: kayıt için Başlat’a bas.');
    this.renderResults();
  }
  stopRec() {
    if (!this.rec) return;
    this.rec = null;
    const b = this.$('.dl-rec');
    if (b) b.textContent = '● Kaydı başlat';
    this.renderResults();
  }

  /** Her karede çağrılır (simülasyon çalışırken): zamanla kayıt. dt: bu karede istenen simülasyon süresi */
  tick(sim, dt = 0) {
    const r = this.rec;
    if (!r) return;
    const st = sim.time || 0;
    r.t += st !== r.last ? Math.max(0, st - r.last) : dt;
    r.last = st;
    let added = false;
    while (r.t + 1e-9 >= r.next && r.next <= r.dur + 1e-9 && this.rows.length < MAX_ROWS) {
      this.rows.push([Number(r.next.toFixed(6)), ...r.qs.map((q) => readQuantity(q, sim))]);
      r.next += r.dt;
      added = true;
    }
    if (r.t >= r.dur || this.rows.length >= MAX_ROWS) {
      this.stopRec();
      this.o.toast?.(`Kayıt bitti: ${this.rows.length} ölçüm.`);
    } else if (added && this.isOpen && (!this._lastR || performance.now() - this._lastR > 250)) {
      this._lastR = performance.now();
      this.renderResults();
    }
  }

  addManual() {
    const { sim } = this.o.ctx();
    if (!this.rows.length || this.cols[0]?.label !== 'Ölçüm') {
      if (!this.begin('Ölçüm', '')) return;
    }
    const qs = this.cols.slice(1).map((c) => this.qs.find((q) => q.id === c.id));
    const xv = num(this.$('.dl-mx').value);
    this.rows.push([xv ?? this.rows.length + 1, ...qs.map((q) => (q ? readQuantity(q, sim) : null))]);
    this.$('.dl-mx').value = '';
    this.renderResults();
  }

  // ---------------------------------------------------------------- sonuçlar
  renderResults() {
    const has = this.rows.length > 0;
    const xs = this.$('.dl-x');
    xs.innerHTML = this.cols.map((c, i) => `<option value="${i}" ${i === this.xCol ? 'selected' : ''}>${esc(c.label)}${c.unit ? ` (${esc(c.unit)})` : ''}</option>`).join('');
    this.$('.dl-ys').innerHTML = this.cols
      .map((c, i) =>
        i === this.xCol
          ? ''
          : `<label class="dl-ychip" style="--c:${COLORS[(i - 1) % COLORS.length]}"><input type="checkbox" data-y="${i}" ${this.yCols.has(i) ? 'checked' : ''}/>${esc(c.label)}</label>`,
      )
      .join('');
    this.$('.dl-ys')
      .querySelectorAll('[data-y]')
      .forEach((c) =>
        c.addEventListener('change', () => {
          const i = Number(c.dataset.y);
          c.checked ? this.yCols.add(i) : this.yCols.delete(i);
          this.renderResults();
        }),
      );
    this.$('.dl-fit').value = this.fit;
    this.$('.dl-count').textContent = has ? `${this.rows.length} satır${this.rec ? ' · kaydediliyor…' : ''}` : '';
    this.$('.dl-chart').innerHTML = has ? this.chartSVG() : `<div class="dl-empty">${ICON.chart}<b>Henüz veri yok</b><span>Soldan bir kip seç ve ölçüme başla.</span></div>`;
    this.$('.dl-fitout').innerHTML = has ? this.fitHTML() : '';
    this.$('.dl-tablewrap').innerHTML = has ? this.tableHTML() : '';
    for (const b of this.m.querySelectorAll('.dl-csv, .dl-copy, .dl-png, .dl-print, .dl-clear')) b.disabled = !has;
  }

  fitFor(i) {
    const xs = this.rows.map((r) => r[this.xCol]);
    const ys = this.rows.map((r) => r[i]);
    if (this.fit === 'linear') return linearFit(xs, ys);
    if (this.fit === 'quad') return quadFit(xs, ys);
    if (this.fit === 'exp') return expFit(xs, ys);
    return null;
  }

  chartSVG() {
    const W = 720;
    const H = 360;
    const L = 64;
    const R = 16;
    const T = 16;
    const B = 44;
    const ys = [...this.yCols].filter((i) => i < this.cols.length);
    const X = this.rows.map((r) => r[this.xCol]).filter(Number.isFinite);
    const Y = ys.flatMap((i) => this.rows.map((r) => r[i])).filter(Number.isFinite);
    if (!X.length || !Y.length) return '<div class="dl-empty"><b>Çizilecek sayısal veri yok</b></div>';
    let [x0, x1] = [Math.min(...X), Math.max(...X)];
    let [y0, y1] = [Math.min(0, ...Y), Math.max(...Y)];
    if (x0 === x1) [x0, x1] = [x0 - 1, x1 + 1];
    if (y0 === y1) [y0, y1] = [y0 - 1, y1 + 1];
    const tx = niceTicks(x0, x1, 6);
    const ty = niceTicks(y0, y1 + (y1 - y0) * 0.05, 5);
    [x0, x1] = [Math.min(x0, tx[0]), Math.max(x1, tx.at(-1))];
    [y0, y1] = [Math.min(y0, ty[0]), Math.max(y1, ty.at(-1))];
    const px = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
    const py = (y) => H - B - ((y - y0) / (y1 - y0)) * (H - B - T);
    let s = '';
    for (const t of tx) s += `<line x1="${px(t)}" y1="${T}" x2="${px(t)}" y2="${H - B}" class="dl-grid"/><text x="${px(t)}" y="${H - B + 16}" text-anchor="middle" class="dl-tick">${siFmt(t)}</text>`;
    for (const t of ty) s += `<line x1="${L}" y1="${py(t)}" x2="${W - R}" y2="${py(t)}" class="dl-grid"/><text x="${L - 6}" y="${py(t) + 4}" text-anchor="end" class="dl-tick">${siFmt(t)}</text>`;
    const xc = this.cols[this.xCol];
    s += `<text x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle" class="dl-axis">${esc(xc.label)}${xc.unit ? ` (${esc(xc.unit)})` : ''}</text>`;
    const units = [...new Set(ys.map((i) => this.cols[i].unit))].join(', ');
    s += `<text x="14" y="${(T + H - B) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(T + H - B) / 2})" class="dl-axis">${esc(units)}</text>`;
    const order = this.rows.map((r, k) => k).sort((a, b) => this.rows[a][this.xCol] - this.rows[b][this.xCol]);
    ys.forEach((i, n) => {
      const color = COLORS[(i - 1) % COLORS.length];
      const pts = order.map((k) => this.rows[k]).filter((r) => Number.isFinite(r[this.xCol]) && Number.isFinite(r[i]));
      if (pts.length > 1) s += `<path d="${pts.map((r, k) => `${k ? 'L' : 'M'}${px(r[this.xCol]).toFixed(1)} ${py(r[i]).toFixed(1)}`).join(' ')}" class="dl-line" style="stroke:${color}"/>`;
      if (pts.length <= 120) for (const r of pts) s += `<circle cx="${px(r[this.xCol]).toFixed(1)}" cy="${py(r[i]).toFixed(1)}" r="3.5" style="fill:${color}"/>`;
      const f = this.fitFor(i);
      if (f) {
        const N = 80;
        const d = Array.from({ length: N + 1 }, (_, k) => {
          const x = x0 + ((x1 - x0) * k) / N;
          const y = Math.max(y0 - (y1 - y0), Math.min(y1 + (y1 - y0), f.f(x)));
          return `${k ? 'L' : 'M'}${px(x).toFixed(1)} ${py(y).toFixed(1)}`;
        }).join(' ');
        s += `<path d="${d}" class="dl-fitline" style="stroke:${color}"/>`;
      }
      s += `<text x="${W - R - 4}" y="${T + 14 + n * 16}" text-anchor="end" class="dl-leg" style="fill:${color}">${esc(this.cols[i].label)}</text>`;
    });
    return `<svg class="dl-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik">${s}</svg>`;
  }

  fitHTML() {
    if (this.fit === 'none') return '';
    const xc = this.cols[this.xCol];
    return [...this.yCols]
      .filter((i) => i < this.cols.length)
      .map((i) => {
        const f = this.fitFor(i);
        const yc = this.cols[i];
        const color = COLORS[(i - 1) % COLORS.length];
        if (!f) return `<div class="dl-fitrow" style="--c:${color}"><b>${esc(yc.label)}</b> uydurulamadı (yetersiz ya da uygunsuz veri)</div>`;
        let eq = '';
        let hint = '';
        if (this.fit === 'linear') {
          eq = `y = ${fmtN(f.a)}·x ${f.b < 0 ? '−' : '+'} ${fmtN(Math.abs(f.b))}`;
          if (xc.unit === 'V' && yc.unit === 'A' && f.a > 0) hint = `Eğim = 1/R → <b>R ≈ ${siFmt(1 / f.a)}Ω</b>`;
          else if (xc.unit === 'A' && yc.unit === 'V' && f.a > 0) hint = `Eğim = R → <b>R ≈ ${siFmt(f.a)}Ω</b>`;
          else hint = `Eğim: ${siFmt(f.a)}${yc.unit}${xc.unit ? `/${xc.unit}` : ''}`;
        } else if (this.fit === 'quad') {
          eq = `y = ${fmtN(f.a)}·x² ${f.b < 0 ? '−' : '+'} ${fmtN(Math.abs(f.b))}·x ${f.c < 0 ? '−' : '+'} ${fmtN(Math.abs(f.c))}`;
          if (xc.unit === 'V' && yc.unit === 'W' && f.a > 0) hint = `P = V²/R → <b>R ≈ ${siFmt(1 / f.a)}Ω</b>`;
        } else {
          eq = `y = ${fmtN(f.A)}·e^(${fmtN(f.k)}·x)`;
          if (xc.unit === 's' && f.k < 0) hint = `Zaman sabiti <b>τ = −1/k ≈ ${siFmt(-1 / f.k)}s</b>`;
          else if (xc.unit === 's') hint = `Katlanma süresi ≈ ${siFmt(Math.log(2) / f.k)}s`;
        }
        const good = f.r2 > 0.99 ? 'çok iyi' : f.r2 > 0.9 ? 'iyi' : 'zayıf';
        return `<div class="dl-fitrow" style="--c:${color}"><b>${esc(yc.label)}</b><code>${eq}</code><span>R² = ${fmtN(f.r2)} (${good} uyum)</span>${hint ? `<span>${hint}</span>` : ''}</div>`;
      })
      .join('');
  }

  tableHTML() {
    const st = this.cols.map((_, i) => stats(this.rows.map((r) => r[i])));
    const shown = this.rows.slice(-200);
    const head = this.cols.map((c) => `<th>${esc(c.label)}${c.unit ? `<small>${esc(c.unit)}</small>` : ''}</th>`).join('');
    const body = shown.map((r) => `<tr>${r.map((v) => `<td>${fmtN(v)}</td>`).join('')}</tr>`).join('');
    const foot = ['En küçük', 'En büyük', 'Ortalama'].map((name, k) => `<tr class="dl-stat"><th>${name}</th>${st.slice(1).map((s) => `<td>${fmtN([s.min, s.max, s.mean][k])}</td>`).join('')}</tr>`).join('');
    return `${this.rows.length > shown.length ? `<p class="hint">Son 200 satır gösteriliyor (toplam ${this.rows.length}); CSV’de hepsi var.</p>` : ''}<table class="tbl dl-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody><tfoot>${foot}</tfoot></table>`;
  }

  // ---------------------------------------------------------------- dışa aktarma
  head() {
    return this.cols.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label));
  }
  exportCSV() {
    this.o.save({ name: 'olcumler.csv', data: '﻿' + toCSV(this.head(), this.rows, ','), mime: 'text/csv', filters: [{ name: 'CSV', extensions: ['csv'] }] });
  }
  async copyTable() {
    const text = toCSV(this.head(), this.rows, ',').replace(/;/g, '\t');
    try {
      await navigator.clipboard.writeText(text);
      this.o.toast?.('Tablo kopyalandı: Excel ya da E-Tablolar’a yapıştırabilirsin.');
    } catch {
      this.o.toast?.('Panoya kopyalanamadı.', 'bad');
    }
  }
  /** Yazdırma penceresi için: ölçüm noktaları + uydurulan eğriler */
  printChart() {
    const T = this.o.t || ((s) => s);
    const name = (c) => `${T(c.label)}${c.unit ? ` (${c.unit})` : ''}`;
    const rows = this.rows.filter((r) => Number.isFinite(r[this.xCol])).sort((a, b) => a[this.xCol] - b[this.xCol]);
    const x = rows.map((r) => r[this.xCol]);
    const ys = [...this.yCols].filter((i) => i < this.cols.length);
    const series = [];
    ys.forEach((i, k) => {
      series.push({ name: name(this.cols[i]), y: rows.map((r) => r[i] ?? NaN), c: k, points: rows.length <= 120 ? (this.fit === 'none' ? true : 'only') : false });
      const f = this.fitFor(i);
      if (!f || !x.length) return;
      const fx = Array.from({ length: 81 }, (_, q) => x[0] + ((x.at(-1) - x[0]) * q) / 80);
      series.push({ name: `${T(this.cols[i].label)} — ${T('eğri')}`, x: fx, y: fx.map(f.f), c: k, dash: '7 4', fit: true });
    });
    const one = new Set(ys.map((i) => this.cols[i].unit)).size === 1;
    const text = document.createElement('div');
    text.innerHTML = this.fitHTML().replace(/<\/(b|code|span)>/g, ' ').replace(/<\/div>/g, ' · ');
    return {
      kind: 'line',
      title: `${ys.map((i) => T(this.cols[i].label)).join(', ')} – ${T(this.cols[this.xCol].label)}`,
      x,
      xLabel: name(this.cols[this.xCol]),
      yLabel: ys.length === 1 ? name(this.cols[ys[0]]) : one ? `(${this.cols[ys[0]].unit})` : T('Değer'),
      series,
      wave: this.cols[this.xCol].label === 'Zaman',
      note: text.textContent.replace(/\s+/g, ' ').replace(/[ ·]+$/, '').trim() || undefined,
    };
  }
  exportPNG() {
    const svg = this.m.querySelector('.dl-svg');
    if (!svg) return;
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '1440');
    clone.setAttribute('height', '720');
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = `.dl-grid{stroke:#3f3f46;stroke-width:1}.dl-tick{fill:#a1a1aa;font:12px sans-serif}.dl-axis{fill:#d4d4d8;font:13px sans-serif}.dl-line{fill:none;stroke-width:2.5}.dl-fitline{fill:none;stroke-width:2;stroke-dasharray:6 5;opacity:.8}.dl-leg{font:600 13px sans-serif}`;
    clone.prepend(style);
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    bg.setAttribute('width', '100%');
    bg.setAttribute('height', '100%');
    bg.setAttribute('fill', '#141414');
    clone.prepend(bg);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 1440;
      c.height = 720;
      c.getContext('2d').drawImage(img, 0, 0, 1440, 720);
      this.o.save({ name: 'grafik.png', data: c.toDataURL('image/png').split(',')[1], encoding: 'base64', mime: 'image/png', filters: [{ name: 'PNG', extensions: ['png'] }] });
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
  }
}
