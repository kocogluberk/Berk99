// PCB tasarım penceresi: devreden baskı devre kartı. SVG kanvasta yerleşim, yollar, via'lar, ipek baskı ve
// bağlanmamış bağlantılar (ratsnest) görünür. Otomatik yerleştir/yönlendir, parça sürükle-döndür, elle yol çiz,
// DRC listesi, ağ listesi, Gerber (.zip) ve SVG çıktısı, 3B önizleme. Tasarım circuit.pcb'de saklanır.
import { toBase64 } from '../pcb/zip.js';
import { autoPlace, loadDesign, padsOf, resolveOverlaps, fitBoard } from '../pcb/place.js';
import { autoRoute, RULES } from '../pcb/route.js';
import { runDrc } from '../pcb/drc.js';
import { gerberZip, silkLines, fileBase } from '../pcb/gerber.js';
import { mountPcb3d } from './pcb-3d.js';
import { pcbToJSON } from '../pcb/store.js';
import { courtOf } from '../pcb/footprints.js';
import { isPowerNet } from '../pcb/netlist.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const f2 = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');
const MASK = { green: '#1d5a37', blue: '#173e7a', red: '#8c1c1c', black: '#141414', white: '#e9e9e4', purple: '#4b2a7a', yellow: '#b9a21a' };
const COLOR_NAMES = { green: 'Yeşil', blue: 'Mavi', red: 'Kırmızı', black: 'Siyah', white: 'Beyaz', purple: 'Mor', yellow: 'Sarı' };
const CU = { F: '#e0533d', B: '#3f7be0' };
const SNAP = 0.635;
const snap = (v, g = SNAP) => Math.round(v / g) * g;

/** Bir pedin SVG'si */
function padSvg(p, fill) {
  const h = p.size / 2;
  const shape = p.shape === 'rect' ? `<rect x="${p.x - h}" y="${p.y - h}" width="${p.size}" height="${p.size}" fill="${fill}"/>` : `<circle cx="${p.x}" cy="${p.y}" r="${h}" fill="${fill}"/>`;
  return `${shape}<circle cx="${p.x}" cy="${p.y}" r="${p.drill / 2}" fill="#0b0f0c"/>`;
}

/** Tasarımın bağımsız SVG çizimi (dışa aktarma ve ders ekran görüntüsü için) */
export function pcbSvg(design, { layer = 'both', ratsnest = [], drc = [], hiNet = null, selTrack = -1 } = {}) {
  const W = design.board.w;
  const H = design.board.h;
  const mask = MASK[design.color] || MASK.green;
  const silk = design.color === 'white' || design.color === 'yellow' ? '#1a1a1a' : '#f2f2ee';
  const op = (L) => (layer === 'both' ? (L === 'F' ? 0.95 : 0.75) : layer === L ? 1 : 0.18);
  const out = [];
  out.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="0.6" fill="${mask}" stroke="#e8d36b" stroke-width="0.15"/>`);
  const tracks = design.tracks || [];
  for (const L of layer === 'F' ? ['B', 'F'] : layer === 'B' ? ['F', 'B'] : ['B', 'F']) {
    out.push(`<g opacity="${op(L)}" fill="none" stroke-linecap="round" stroke-linejoin="round">`);
    tracks.forEach((t, i) => {
      if (t.layer !== L) return;
      const hi = (hiNet && t.net === hiNet) || i === selTrack;
      out.push(`<polyline data-track="${i}" points="${t.pts.map((q) => q.join(',')).join(' ')}" stroke="${hi ? '#fde68a' : CU[L]}" stroke-width="${t.w}"/>`);
    });
    out.push('</g>');
  }
  out.push('<g>');
  for (const v of design.vias || []) out.push(`<circle cx="${v.x}" cy="${v.y}" r="${(v.size ?? 0.8) / 2}" fill="#c9cdd3"/><circle cx="${v.x}" cy="${v.y}" r="${(v.drill ?? 0.4) / 2}" fill="#0b0f0c"/>`);
  for (const p of padsOf(design)) out.push(padSvg(p, hiNet && p.net === hiNet ? '#fde68a' : '#d4b45a'));
  out.push('</g>');
  out.push(`<g stroke="${silk}" stroke-width="0.15" fill="none" stroke-linecap="round" opacity="0.92">`);
  for (const pl of silkLines(design)) out.push(`<polyline points="${pl.map((q) => q.map((v) => Math.round(v * 1000) / 1000).join(',')).join(' ')}"/>`);
  out.push('</g>');
  if (ratsnest.length) {
    out.push('<g stroke="#facc15" stroke-width="0.18" stroke-dasharray="0.6 0.4">');
    for (const r of ratsnest) out.push(`<line x1="${r.a[0]}" y1="${r.a[1]}" x2="${r.b[0]}" y2="${r.b[1]}"/>`);
    out.push('</g>');
  }
  for (const d of drc) {
    if (d.type === 'unrouted') continue;
    out.push(`<circle cx="${d.x}" cy="${d.y}" r="1.1" fill="none" stroke="#ff3b3b" stroke-width="0.3"/>`);
  }
  return out.join('');
}

export class PcbEditor {
  /**
   * @param {HTMLElement} modal #pcb-modal
   * @param {{ getCircuit: () => any, record: () => void, save: (o) => Promise<void>, toast: (m: string, k?: string) => void, t?: (s: string) => string, onChange?: () => void }} o
   */
  constructor(modal, o) {
    this.m = modal;
    this.o = o;
    this.t = o.t || ((s) => s);
    this.layer = 'both';
    this.tool = 'select';
    this.sel = null; // { kind: 'part', id } | { kind: 'track', i }
    this.hiNet = null;
    this.draft = null;
    this.view = null;
    this.busy = false;
    const t = this.t;
    modal.innerHTML = `
      <div class="modal-card pcb-card" role="dialog" aria-modal="true" aria-label="${t('PCB tasarımı')}">
        <div class="modal-head"><div><h2>${ICON.pcb} ${t('PCB tasarımı')}</h2><p class="muted">${t('Devreni üretilebilir baskı devre kartına dönüştür: yerleştir, yönlendir, denetle, Gerber indir.')}</p></div><button type="button" class="ds-close" title="${t('Kapat (Esc)')}">${ICON.close}</button></div>
        <div class="pcb-bar">
          <button type="button" class="small pcb-place" title="${t('Parçaları bağlantılarına göre yeniden yerleştir')}">${ICON.layout} ${t('Otomatik yerleştir')}</button>
          <button type="button" class="small primary pcb-route" title="${t('İki katmanlı otomatik yönlendirme')}">${ICON.wire} ${t('Otomatik yönlendir')}</button>
          <button type="button" class="small pcb-clear" title="${t('Bütün yolları ve via’ları sil')}">${ICON.close} ${t('Yolları sil')}</button>
          <span class="pcb-sep"></span>
          <div class="pcb-seg" role="group" aria-label="${t('Araç')}">
            <button type="button" data-tool="select" title="${t('Seç / taşı (parçayı sürükle, R ile döndür)')}">${ICON.select} ${t('Seç')}</button>
            <button type="button" data-tool="track" title="${t('Elle yol çiz: pedden başla, tıklayarak ilerle; V katman değiştirir, Esc bitirir')}">${ICON.edit} ${t('Yol çiz')}</button>
          </div>
          <div class="pcb-seg" role="group" aria-label="${t('Katman')}">
            <button type="button" data-layer="both">${t('İkisi')}</button>
            <button type="button" data-layer="F" title="${t('Üst bakır (kırmızı)')}">${t('Üst')}</button>
            <button type="button" data-layer="B" title="${t('Alt bakır (mavi)')}">${t('Alt')}</button>
          </div>
          <button type="button" class="small pcb-rot" title="${t('Seçili parçayı döndür (R)')}">${ICON.rotate}</button>
          <button type="button" class="small pcb-fit" title="${t('Kartı sığdır')}">${ICON.fit}</button>
        </div>
        <div class="pcb-body">
          <div class="pcb-canvas">
            <svg class="pcb-svg" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg>
            <div class="pcb-stale" hidden></div>
            <div class="pcb-hint muted"></div>
            <div class="pcb-3d" hidden><div class="pcb-3d-view"></div><button type="button" class="small pcb-3d-close">${ICON.close} ${t('2B’ye dön')}</button></div>
          </div>
          <aside class="pcb-side">
            <div class="pcb-stats"></div>
            <div class="pcb-out">
              <button type="button" class="small primary pcb-gerber" title="${t('Üreticiye (JLCPCB, PCBWay …) yüklenebilir Gerber + delik dosyaları')}">${ICON.download} ${t('Gerber indir (.zip)')}</button>
              <button type="button" class="small pcb-svgout">${ICON.download} ${t('PCB SVG')}</button>
              <button type="button" class="small pcb-kicad" title="${t('Şema ve kart KiCad 7 ve üstünde açılır')}">${ICON.download} ${t('KiCad projesi (.zip)')}</button>
              <button type="button" class="small pcb-pnp" title="${t('Dizgi makinesi için parça konumları')}">${ICON.download} ${t('Dizgi dosyası (CSV)')}</button>
              <button type="button" class="small pcb-3dbtn">${ICON.cube} ${t('3B önizleme')}</button>
            </div>
            <label class="pcb-color">${t('Lehim maskesi')} <select class="pcb-mask">${Object.keys(MASK)
              .map((k) => `<option value="${k}">${t(COLOR_NAMES[k])}</option>`)
              .join('')}</select></label>
            <h4>${t('Tasarım kuralı denetimi (DRC)')}</h4>
            <ul class="pcb-drc"></ul>
            <h4>${t('Ağlar')}</h4>
            <ul class="pcb-nets"></ul>
          </aside>
        </div>
      </div>`;
    const $ = (s) => modal.querySelector(s);
    this.$ = $;
    this.svg = $('.pcb-svg');
    $('.ds-close').onclick = () => this.close();
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    $('.pcb-place').onclick = () => this.replace();
    $('.pcb-route').onclick = () => this.route();
    $('.pcb-clear').onclick = () => this.clearTracks();
    $('.pcb-rot').onclick = () => this.rotateSel();
    $('.pcb-fit').onclick = () => this.fit();
    $('.pcb-gerber').onclick = () => this.exportGerber();
    $('.pcb-svgout').onclick = () => this.exportSvg();
    $('.pcb-kicad').onclick = () => this.o.kicad();
    $('.pcb-pnp').onclick = () => this.exportPlacement();
    $('.pcb-3dbtn').onclick = () => this.show3d();
    $('.pcb-3d-close').onclick = () => this.hide3d();
    $('.pcb-mask').onchange = (e) => {
      this.o.record();
      this.design.color = e.target.value;
      this.commit();
    };
    modal.querySelectorAll('[data-tool]').forEach((b) => (b.onclick = () => this.setTool(b.dataset.tool)));
    modal.querySelectorAll('[data-layer]').forEach((b) => (b.onclick = () => this.setLayer(b.dataset.layer)));
    $('.pcb-drc').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-i]');
      if (li) this.focusDrc(Number(li.dataset.i));
    });
    $('.pcb-nets').addEventListener('click', (e) => {
      const li = e.target.closest('li[data-net]');
      if (!li) return;
      this.hiNet = this.hiNet === li.dataset.net ? null : li.dataset.net;
      this.render();
    });
    this.bindCanvas();
    document.addEventListener('keydown', (e) => this.onKey(e), true);
  }

  get isOpen() {
    return !this.m.hidden;
  }

  /** Pencereyi açar; kayıtlı tasarım varsa yükler, yoksa otomatik yerleştirir */
  open() {
    const c = this.o.getCircuit();
    if (!c.components.length) return this.o.toast(this.t('Devre boş.'), 'bad');
    this.circuit = c;
    this.design = c.pcb ? loadDesign(c, c.pcb) : autoPlace(c);
    if (!c.pcb) this.persist();
    this.sel = null;
    this.hiNet = null;
    this.draft = null;
    this.view = null;
    this.m.hidden = false;
    this.setTool('select');
    this.setLayer('both');
    this.$('.pcb-mask').value = this.design.color || 'green';
    this.hide3d();
    this.refresh();
    this.fit();
    if (!this.design.parts.length) this.o.toast(this.t('Karta yerleştirilecek parça yok (breadboard ve ölçü aletleri karta girmez).'), 'bad');
  }

  close() {
    this.hide3d();
    this.m.hidden = true;
    this.draft = null;
  }

  setTool(tool) {
    if (tool === 'track' && this.tool !== 'track') this.o.toast(this.t('Yol çiz: bir pede dokun ve aynı ağdaki pede sürükle ya da dokun. Aradaki boşluğa dokunarak köşe ekleyebilirsin.'));
    this.tool = tool;
    this.draft = null;
    this.m.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
    this.hint();
    this.render();
  }

  setLayer(L) {
    this.layer = L;
    this.m.querySelectorAll('[data-layer]').forEach((b) => b.classList.toggle('on', b.dataset.layer === L));
    this.render();
  }

  hint() {
    const t = this.t;
    this.$('.pcb-hint').textContent =
      this.tool === 'track'
        ? t('Yol çiz: bir pedden başla, aynı ağın pedine sürükle ya da tıkla; boşluğa tıklayarak köşe ekle. V: katman değiştir (via), Esc: bitir.')
        : t('Parçayı sürükle, R ile döndür. Yolu seçip Delete ile sil. Tekerlek: yakınlaştır, boş alanı sürükle: kaydır.');
  }

  /** Tasarımı devreye yazar (otomatik kayıt ve geri al bunu kullanır) */
  persist() {
    this.circuit.pcb = pcbToJSON(this.design);
    this.o.onChange?.();
  }

  commit() {
    this.persist();
    this.refresh();
  }

  /** DRC + ratsnest yeniden hesaplanır, çizilir */
  refresh() {
    this.drc = runDrc(this.design);
    this.ratsnest = this.drc.filter((d) => d.type === 'unrouted').flatMap((d) => this.unroutedLines(d.nets[0]));
    this.render();
    this.renderSide();
  }

  /** Bir ağın birbirine bağlı olmayan parçaları arasındaki en kısa çizgiler */
  unroutedLines(net) {
    const pads = padsOf(this.design).filter((p) => p.net === net);
    if (pads.length < 2) return [];
    // bakır bağlantısını DRC ile aynı mantıkla bul: ped gruplarını, aynı ağın yol uçları üzerinden birleştir
    const groups = this.netGroups(net, pads);
    const lines = [];
    const rest = groups.slice(1);
    const tree = [...groups[0]];
    while (rest.length) {
      let best = null;
      rest.forEach((g, gi) => {
        for (const a of tree)
          for (const b of g) {
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (!best || d < best.d) best = { d, gi, a, b };
          }
      });
      lines.push({ a: [best.a.x, best.a.y], b: [best.b.x, best.b.y] });
      tree.push(...rest[best.gi]);
      rest.splice(best.gi, 1);
    }
    return lines;
  }

  netGroups(net, pads) {
    const items = [
      ...pads.map((p) => ({ kind: 'pad', p, L: [0, 1], pts: [[p.x, p.y]], r: p.size / 2 })),
      ...(this.design.vias || []).filter((v) => v.net === net).map((v) => ({ kind: 'via', L: [0, 1], pts: [[v.x, v.y]], r: (v.size ?? 0.8) / 2 })),
      ...(this.design.tracks || []).filter((t) => t.net === net).map((t) => ({ kind: 'track', L: [t.layer === 'B' ? 1 : 0], pts: t.pts, r: t.w / 2 })),
    ];
    const par = items.map((_, i) => i);
    const find = (i) => (par[i] === i ? i : (par[i] = find(par[i])));
    const near = (A, B) => {
      if (!A.L.some((l) => B.L.includes(l))) return false;
      for (const a of A.pts) for (const b of B.pts) if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= A.r + B.r + 0.01) return true;
      // uç noktası diğer yolun bir parçasının üzerindeyse
      const onSeg = (p, T) => {
        for (let i = 0; i + 1 < T.pts.length; i++) {
          const [ax, ay] = T.pts[i];
          const [bx, by] = T.pts[i + 1];
          const dx = bx - ax;
          const dy = by - ay;
          const L2 = dx * dx + dy * dy || 1;
          const u = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L2));
          if (Math.hypot(ax + u * dx - p[0], ay + u * dy - p[1]) <= T.r + 0.01) return true;
        }
        return false;
      };
      return A.pts.some((p) => onSeg(p, B)) || B.pts.some((p) => onSeg(p, A));
    };
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (near(items[i], items[j])) par[find(i)] = find(j);
    pads.forEach((p, i) => {
      if (!p.grp) return;
      const j = pads.findIndex((q) => q.grp === p.grp);
      par[find(i)] = find(j);
    });
    const g = new Map();
    pads.forEach((p, i) => {
      const r = find(i);
      if (!g.has(r)) g.set(r, []);
      g.get(r).push(p);
    });
    return [...g.values()];
  }

  // ------------------------------------------------------------------ çizim

  render() {
    if (!this.design || this.m.hidden) return;
    const d = this.design;
    const v = this.view || { x: -2, y: -2, w: d.board.w + 4, h: d.board.h + 4 };
    this.view = v;
    this.svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
    const selTrack = this.sel?.kind === 'track' ? this.sel.i : -1;
    const parts = d.parts
      .map((p) => {
        const b = courtOf(p, p.fp);
        const on = this.sel?.kind === 'part' && this.sel.id === p.id;
        return `<rect class="pcb-part${on ? ' on' : ''}" data-part="${esc(p.id)}" x="${b.x0}" y="${b.y0}" width="${b.x1 - b.x0}" height="${b.y1 - b.y0}"/>`;
      })
      .join('');
    let draft = '';
    if (this.draft) {
      const pts = [...this.draft.pts, ...(this.draft.cursor ? [this.draft.cursor] : [])];
      draft = `<polyline points="${pts.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${CU[this.draft.layer]}" stroke-width="${this.draft.w}" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>`;
    }
    this.svg.innerHTML = `${pcbSvg(d, { layer: this.layer, ratsnest: this.ratsnest || [], drc: this.drc || [], hiNet: this.hiNet, selTrack })}<g class="pcb-hits">${parts}</g>${draft}`;
    const st = this.$('.pcb-stale');
    st.hidden = !d.stale;
    if (d.stale) st.innerHTML = `${ICON.warn} ${esc(this.t('Devre değişti: yerleşimi koru ve yeniden yönlendir.'))} <button type="button" class="small">${esc(this.t('Yeniden yönlendir'))}</button>`;
    st.querySelector('button')?.addEventListener('click', () => this.route());
  }

  renderSide() {
    const t = this.t;
    const d = this.design;
    const pads = padsOf(d);
    const len = (d.tracks || []).reduce((s, tr) => s + tr.pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - tr.pts[i][0], q[1] - tr.pts[i][1]), 0), 0);
    const nets = d.nets.filter((n) => n.pins.length >= 2);
    const bad = new Set(this.drc.filter((x) => x.type === 'unrouted').map((x) => x.nets[0]));
    const viol = this.drc.filter((x) => x.type !== 'unrouted').length;
    const small = d.board.w <= 100 && d.board.h <= 100;
    this.$('.pcb-stats').innerHTML = `
      <div class="pcb-kv"><span>${t('Kart')}</span><b>${f2(d.board.w)} × ${f2(d.board.h)} mm</b></div>
      <div class="pcb-kv"><span>${t('Parça / ped')}</span><b>${d.parts.length} / ${pads.length}</b></div>
      <div class="pcb-kv"><span>${t('Bağlı ağ')}</span><b class="${bad.size ? 'warn' : 'ok'}">${nets.length - bad.size} / ${nets.length}</b></div>
      <div class="pcb-kv"><span>${t('Yol uzunluğu')}</span><b>${f2(len / 10)} cm</b></div>
      <div class="pcb-kv"><span>${t('Via')}</span><b>${(d.vias || []).length}</b></div>
      <div class="pcb-kv"><span>${t('DRC')}</span><b class="${viol || bad.size ? 'warn' : 'ok'}">${viol || bad.size ? `${viol + bad.size} ${t('sorun')}` : `✓ ${t('temiz')}`}</b></div>
      <p class="muted pcb-price">${small ? t('Kart 100×100 mm içinde: çoğu üretici 5 adet 2 katlı kartı birkaç dolara basar (kargo hariç, tahmini).') : t('Kart 100×100 mm’den büyük: üretim fiyatı belirgin artar; parçaları sıkıştırmayı dene.')}</p>`;
    const drcList = this.drc
      .map((x, i) => `<li data-i="${i}" class="${x.type}"><span class="pcb-dot"></span>${esc(t(x.msg))}</li>`)
      .slice(0, 200)
      .join('');
    this.$('.pcb-drc').innerHTML = drcList || `<li class="ok">✓ ${esc(t('Sorun yok: kart üretime hazır.'))}</li>`;
    this.$('.pcb-nets').innerHTML = nets
      .map((n) => `<li data-net="${esc(n.name)}" class="${this.hiNet === n.name ? 'on' : ''}"><b>${esc(n.name)}</b> <span class="muted">${n.pins.length} ${t('pin')}</span>${bad.has(n.name) ? ' <span class="warn">' + ICON.warn + '</span>' : ' <span class="ok">✓</span>'}</li>`)
      .join('');
  }

  fit() {
    const d = this.design;
    if (!d) return;
    this.view = { x: -2, y: -2, w: d.board.w + 4, h: d.board.h + 4 };
    this.render();
  }

  focusDrc(i) {
    const x = this.drc[i];
    if (!x) return;
    const w = Math.min(30, this.design.board.w + 4);
    const h = (w * this.view.h) / this.view.w;
    this.view = { x: x.x - w / 2, y: x.y - h / 2, w, h };
    if (x.nets?.[0]) this.hiNet = x.nets[0];
    this.render();
  }

  // ------------------------------------------------------------------ işlemler

  replace() {
    this.o.record();
    const color = this.design.color;
    this.design = autoPlace(this.circuit);
    this.design.color = color;
    this.sel = null;
    this.commit();
    this.fit();
    this.o.toast(this.t('Parçalar yeniden yerleştirildi. Şimdi “Otomatik yönlendir”.'));
  }

  clearTracks() {
    if (!this.design.tracks.length && !this.design.vias.length) return;
    this.o.record();
    this.design.tracks = [];
    this.design.vias = [];
    this.sel = null;
    this.commit();
  }

  async route() {
    if (this.busy) return;
    this.busy = true;
    const btn = this.$('.pcb-route');
    btn.disabled = true;
    btn.textContent = `⏳ ${this.t('Yönlendiriliyor…')}`;
    try {
      // arayüz önce güncellensin
      await new Promise((r) => setTimeout(r, 30));
      this.o.record();
      const d = this.design;
      d.tracks = [];
      d.vias = [];
      const res = await routeAsync(d);
      d.tracks = res.tracks;
      d.vias = res.vias;
      d.stale = false;
      this.sel = null;
      this.commit();
      const s = res.stats;
      if (s.failed) this.o.toast(`${this.t('Yönlendirme')}: ${s.routed}/${s.nets} ${this.t('ağ bağlandı')}. ${this.t('Sarı kesikli çizgiler bağlanamayanlar: parçaları aralayıp yeniden dene ya da elle çiz.')}`, 'bad');
      else this.o.toast(`✓ ${this.t('Bütün ağlar bağlandı')} (${s.ms} ms, ${res.vias.length} via).`);
    } finally {
      this.busy = false;
      btn.disabled = false;
      btn.textContent = `⤳ ${this.t('Otomatik yönlendir')}`;
    }
  }

  /** Parça taşındı/döndü: o parçaya dokunan ağların yolları geçersiz → sil */
  dropNetsOf(part) {
    const nets = new Set(part.pins.map((p) => p.net).filter(Boolean));
    const before = this.design.tracks.length + this.design.vias.length;
    this.design.tracks = this.design.tracks.filter((t) => !nets.has(t.net));
    this.design.vias = this.design.vias.filter((v) => !nets.has(v.net));
    return before !== this.design.tracks.length + this.design.vias.length;
  }

  rotateSel() {
    const p = this.sel?.kind === 'part' && this.design.parts.find((q) => q.id === this.sel.id);
    if (!p) return this.o.toast(this.t('Önce bir parça seç.'));
    this.o.record();
    p.rot = ((p.rot | 0) + 1) % 4;
    const dropped = this.dropNetsOf(p);
    this.afterMove(p, dropped);
  }

  afterMove(p, dropped) {
    p.locked = true; // elle konan parça otomatik itmede yerinde kalsın
    resolveOverlaps(this.design.parts);
    // kart dışına taştıysa kartı büyüt (yollar da kayar)
    const b = courtOf(p, p.fp);
    if (b.x0 < 1 || b.y0 < 2.5 || b.x1 > this.design.board.w - 1 || b.y1 > this.design.board.h - 1) fitBoard(this.design);
    this.commit();
    if (dropped) this.o.toast(this.t('Parçanın bağlı olduğu ağların yolları silindi: yeniden yönlendir.'));
  }

  deleteSel() {
    if (this.sel?.kind !== 'track') return;
    this.o.record();
    this.design.tracks.splice(this.sel.i, 1);
    this.sel = null;
    this.commit();
  }

  async exportGerber() {
    const d = this.design;
    const viol = this.drc.filter((x) => x.type !== 'unrouted').length;
    const open = this.drc.filter((x) => x.type === 'unrouted').length;
    if ((viol || open) && !confirm(`${this.t('DRC sorunları var')} (${viol + open}). ${this.t('Yine de Gerber indirilsin mi?')}`)) return;
    const name = this.circuit.name || 'arcyra-pcb';
    const zip = gerberZip(d, { name, title: name });
    const file = `${fileBase(name)}-gerber.zip`;
    await this.o.save({ name: file, data: toBase64(zip), encoding: 'base64', mime: 'application/zip', filters: [{ name: 'Gerber ZIP', extensions: ['zip'] }] });
    d.exported = true;
    this.persist();
  }

  async exportPlacement() {
    const { placementCsv } = await import('../export/kicad.js');
    await this.o.save({ name: `${fileBase(this.circuit.name || 'arcyra')}-dizgi.csv`, data: placementCsv(this.design), mime: 'text/csv', filters: [{ name: 'CSV', extensions: ['csv'] }] });
  }

  async exportSvg() {
    const d = this.design;
    const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${d.board.w}mm" height="${d.board.h}mm" viewBox="0 0 ${d.board.w} ${d.board.h}">${pcbSvg(d)}</svg>`;
    await this.o.save({ name: `${fileBase(this.circuit.name || 'arcyra')}-pcb.svg`, data: svg, mime: 'image/svg+xml', filters: [{ name: 'SVG', extensions: ['svg'] }] });
  }

  async show3d() {
    const box = this.$('.pcb-3d');
    box.hidden = false;
    try {
      this.dispose3d?.();
      this.dispose3d = mountPcb3d(this.$('.pcb-3d-view'), this.design, this.circuit);
    } catch (e) {
      box.hidden = true;
      this.o.toast(`${this.t('3B önizleme açılamadı')}: ${e.message}`, 'bad');
    }
  }

  hide3d() {
    this.dispose3d?.();
    this.dispose3d = null;
    this.$('.pcb-3d').hidden = true;
  }

  // ------------------------------------------------------------------ fare / dokunma

  toMm(e) {
    const pt = this.svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = this.svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = pt.matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  }

  /** Noktaya en yakın ped; parmakla da tutturulabilsin diye ekranda en az ~16 px'lik yakalama yarıçapı */
  padAt(x, y) {
    const r = this.svg?.getBoundingClientRect?.();
    const mmPerPx = r?.width ? this.view.w / r.width : 0;
    let best = null;
    let bd = Infinity;
    for (const p of padsOf(this.design)) {
      const d = Math.hypot(p.x - x, p.y - y);
      const tol = Math.max(p.size / 2 + 0.15, 16 * mmPerPx);
      if (d <= tol && d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  }

  bindCanvas() {
    const svg = this.svg;
    const pointers = new Map();
    let drag = null;
    let pinch = null;
    let trackDown = null;
    svg.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const p = this.toMm(e);
        const k = Math.exp(Math.sign(e.deltaY) * 0.15);
        const v = this.view;
        const w = Math.min(600, Math.max(4, v.w * k));
        const h = (v.h * w) / v.w;
        this.view = { x: p.x - ((p.x - v.x) * w) / v.w, y: p.y - ((p.y - v.y) * h) / v.h, w, h };
        this.render();
      },
      { passive: false },
    );
    svg.addEventListener('pointerdown', (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      svg.setPointerCapture(e.pointerId);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), view: { ...this.view } };
        drag = null;
        return;
      }
      const p = this.toMm(e);
      if (this.tool === 'track') {
        trackDown = { x: e.clientX, y: e.clientY };
        return this.trackClick(p, e);
      }
      const partEl = e.target.closest?.('[data-part]');
      const trackEl = e.target.closest?.('[data-track]');
      if (partEl) {
        const part = this.design.parts.find((q) => q.id === partEl.dataset.part);
        this.sel = { kind: 'part', id: part.id };
        drag = { kind: 'part', part, start: p, x0: part.x, y0: part.y, moved: false };
      } else if (trackEl) {
        this.sel = { kind: 'track', i: Number(trackEl.dataset.track) };
        this.hiNet = null;
        drag = null;
      } else {
        this.sel = null;
        drag = { kind: 'pan', cx: e.clientX, cy: e.clientY, view: { ...this.view } };
      }
      this.render();
    });
    svg.addEventListener('pointermove', (e) => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const k = pinch.d / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y));
        const v = pinch.view;
        const w = Math.min(600, Math.max(4, v.w * k));
        const h = (v.h * w) / v.w;
        this.view = { x: v.x + (v.w - w) / 2, y: v.y + (v.h - h) / 2, w, h };
        this.render();
        return;
      }
      if (this.tool === 'track' && this.draft) {
        const p = this.toMm(e);
        this.draft.cursor = this.constrain(this.draft.pts[this.draft.pts.length - 1], [snap(p.x), snap(p.y)]);
        this.render();
        return;
      }
      if (!drag) return;
      if (drag.kind === 'pan') {
        const r = svg.getBoundingClientRect();
        const s = drag.view.w / Math.max(1, r.width);
        this.view = { ...drag.view, x: drag.view.x - (e.clientX - drag.cx) * s, y: drag.view.y - (e.clientY - drag.cy) * s };
        this.render();
      } else if (drag.kind === 'part') {
        const p = this.toMm(e);
        const nx = snap(drag.x0 + p.x - drag.start.x, 1.27);
        const ny = snap(drag.y0 + p.y - drag.start.y, 1.27);
        if (nx === drag.part.x && ny === drag.part.y) return;
        if (!drag.moved) this.o.record();
        drag.moved = true;
        drag.part.x = nx;
        drag.part.y = ny;
        this.render();
      }
    });
    const up = (e) => {
      // yol çizerken pedden sürükleyip bırakmak da çizer: bırakılan nokta tıklama sayılır
      if (this.tool === 'track' && trackDown && this.draft && e.type === 'pointerup' && Math.hypot(e.clientX - trackDown.x, e.clientY - trackDown.y) > 8) {
        this.trackClick(this.toMm(e), e);
      }
      trackDown = null;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (drag?.kind === 'part' && drag.moved) {
        const dropped = this.dropNetsOf(drag.part);
        this.afterMove(drag.part, dropped);
      }
      drag = null;
    };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('dblclick', () => this.tool === 'track' && this.finishDraft());
  }

  /** 45°'lik doğrultulara kilitle */
  constrain(a, b) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    if (Math.abs(dx) > 2 * Math.abs(dy)) return [b[0], a[1]];
    if (Math.abs(dy) > 2 * Math.abs(dx)) return [a[0], b[1]];
    const m = (Math.abs(dx) + Math.abs(dy)) / 2;
    return [a[0] + Math.sign(dx) * m, a[1] + Math.sign(dy) * m];
  }

  trackClick(p) {
    const pad = this.padAt(p.x, p.y);
    if (!this.draft) {
      if (!pad || !pad.net) return this.o.toast(this.t('Yol bir pedden başlamalı (bağlantısı olan bir pede tıkla).'));
      const L = this.layer === 'B' ? 'B' : 'F';
      this.draft = { net: pad.net, layer: L, w: isPowerNet(pad.net) ? RULES.power : RULES.track, pts: [[pad.x, pad.y]], segs: [], vias: [] };
      this.hiNet = pad.net;
      this.render();
      return;
    }
    const last = this.draft.pts[this.draft.pts.length - 1];
    if (pad) {
      if (pad.net !== this.draft.net) return this.o.toast(`${this.t('Bu ped başka bir ağda')} (${pad.net || '—'}). ${this.t('Kısa devre olur.')}`, 'bad');
      const mid = this.constrain(last, [pad.x, pad.y]);
      if (Math.hypot(mid[0] - last[0], mid[1] - last[1]) > 0.01 && Math.hypot(mid[0] - pad.x, mid[1] - pad.y) > 0.01) this.draft.pts.push(mid);
      this.draft.pts.push([pad.x, pad.y]);
      this.finishDraft();
      return;
    }
    const q = this.constrain(last, [snap(p.x), snap(p.y)]);
    if (Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.01) this.draft.pts.push(q);
    this.render();
  }

  /** V: katman değiştir (son noktaya via) */
  switchLayer() {
    const d = this.draft;
    if (!d || d.pts.length < 2) return;
    const at = d.pts[d.pts.length - 1];
    d.segs.push({ layer: d.layer, pts: d.pts });
    d.vias.push({ x: at[0], y: at[1] });
    d.layer = d.layer === 'F' ? 'B' : 'F';
    d.pts = [at];
    this.render();
  }

  finishDraft() {
    const d = this.draft;
    if (!d) return;
    this.draft = null;
    const segs = [...d.segs, { layer: d.layer, pts: d.pts }].filter((s) => s.pts.length >= 2);
    if (!segs.length) return this.render();
    this.o.record();
    for (const s of segs) this.design.tracks.push({ net: d.net, layer: s.layer, w: d.w, pts: s.pts.map((q) => [Math.round(q[0] * 1e4) / 1e4, Math.round(q[1] * 1e4) / 1e4]) });
    for (const v of d.vias) this.design.vias.push({ net: d.net, x: v.x, y: v.y, size: RULES.via, drill: RULES.viaDrill });
    this.commit();
  }

  onKey(e) {
    if (!this.isOpen) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      if (this.draft) this.finishDraft();
      else if (!this.$('.pcb-3d').hidden) this.hide3d();
      else this.close();
    } else if (e.key === 'r' || e.key === 'R') {
      e.stopPropagation();
      this.rotateSel();
    } else if ((e.key === 'v' || e.key === 'V') && this.draft) {
      e.stopPropagation();
      this.switchLayer();
    } else if (e.key === 'Enter' && this.draft) {
      e.stopPropagation();
      this.finishDraft();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.stopPropagation();
      e.preventDefault();
      this.deleteSel();
    }
  }
}

/** Yönlendirmeyi mümkünse Web Worker'da çalıştırır; olmazsa ana iş parçacığında */
async function routeAsync(design) {
  const plain = { board: design.board, parts: design.parts.map((p) => ({ id: p.id, ref: p.ref, x: p.x, y: p.y, rot: p.rot, fp: p.fp, pins: p.pins })), tracks: [], vias: [] };
  try {
    if (typeof Worker === 'undefined' || !import.meta.url.startsWith('http')) throw new Error('worker yok');
    const w = new Worker(new URL('../pcb/route-worker.js', import.meta.url), { type: 'module' });
    return await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('zaman aşımı')), 60000);
      w.onmessage = (e) => {
        clearTimeout(to);
        w.terminate();
        if (e.data?.error) reject(new Error(e.data.error));
        else resolve(e.data);
      };
      w.onerror = (e) => {
        clearTimeout(to);
        w.terminate();
        reject(e);
      };
      w.postMessage(plain);
    });
  } catch {
    return autoRoute(plain);
  }
}
