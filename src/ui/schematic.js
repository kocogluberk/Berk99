// 2B şema görünümü: devreyi standart sembollerle SVG olarak çizer (yukarıdan, parça konumlarına göre).
import { wrapText, paperColor, inkColor } from '../parts/note-style.js';
import { getPart } from '../parts/index.js';
import { componentValueText } from '../format.js';
import { wirePath2D } from '../circuit.js';

const S = 26; // piksel / birim
const NS = 'http://www.w3.org/2000/svg';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

/** Yerel [-1,1] x ekseninde tanımlı iki uçlu sembol yolları (y yukarı). */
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

const SVG_STYLE = `
.sch-bg { fill: #ffffff; stroke: none; }
path, circle, rect { fill: none; stroke: #0f172a; stroke-width: 2; }
.sch-wire { stroke: #2563eb; stroke-width: 2.2; }
.sch-net { stroke: #16a34a; stroke-dasharray: 5 4; stroke-width: 1.8; }
.sch-bb { stroke: #cbd5e1; stroke-dasharray: 3 3; fill: #f1f5f9; }
.sch-dot, .sch-pin { fill: #0f172a; stroke: none; }
text { fill: #0f172a; font: 11px system-ui, sans-serif; stroke: none; }
.sch-lbl { font-weight: 700; }
.sch-val { fill: #475569; }
.sch-sym { font-weight: 700; font-size: 11px; fill: #334155; }
.sch-pinname { font-size: 8px; fill: #64748b; }
.sch-note rect { fill: #fef3c7; stroke: #d97706; }
.sch-note text { fill: #1f2937; }
.sch-bg { fill: #ffffff; stroke: none; }`;

export class SchematicView {
  constructor(container, { onSelect }) {
    this.container = container;
    this.onSelect = onSelect;
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.classList.add('schematic');
    container.appendChild(this.svg);
    this.visible = false;
    this.svg.addEventListener('click', (e) => {
      const el = e.target.closest('[data-id]');
      if (!el) return this.onSelect(null);
      this.onSelect(el.dataset.kind === 'wire' ? { kind: 'wire', id: el.dataset.id } : { kind: 'comp', id: el.dataset.id });
    });
  }

  setVisible(v) {
    this.visible = v;
    this.svg.style.display = v ? 'block' : 'none';
  }

  render(circuit, sim, selected) {
    if (!this.visible) return;
    const m = this.markup(circuit, sim, selected);
    if (!m) {
      this.svg.removeAttribute('viewBox');
      this.svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle" fill="#6b7280">Şema boş</text>';
      return;
    }
    this.svg.setAttribute('viewBox', m.viewBox);
    this.svg.innerHTML = m.out;
  }

  /** Bağımsız SVG dosyası metni (stiller gömülü). */
  toSVGString(circuit, sim, title = 'Arcyra şema') {
    const m = this.markup(circuit, sim, null);
    if (!m) return null;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" class="schematic" viewBox="${m.viewBox}" width="${Math.round(m.W)}" height="${Math.round(m.H)}">
<title>${esc(title)}</title>
<style>${SVG_STYLE}</style>
<rect class="sch-bg" x="${m.viewBox.split(' ')[0]}" y="${m.viewBox.split(' ')[1]}" width="${m.W}" height="${m.H}"/>
${m.out}
</svg>`;
  }

  markup(circuit, sim, selected) {
    const comps = circuit.components.filter((c) => !getPart(c.type).breadboard);
    const bbs = circuit.components.filter((c) => getPart(c.type).breadboard);
    const pts = [];
    for (const c of circuit.components) {
      for (const p of circuit.terminalsOf(c)) pts.push(p);
      if (c.type === 'note') pts.push(c.pos);
    }
    for (const w of circuit.wires) for (const p of w.via || []) pts.push(p);
    if (!pts.length) return null;
    const minX = Math.min(...pts.map((p) => p.x)) - 3;
    const maxX = Math.max(...pts.map((p) => p.x)) + 3;
    const minZ = Math.min(...pts.map((p) => p.z)) - 3;
    const maxZ = Math.max(...pts.map((p) => p.z)) + 3;
    const W = (maxX - minX) * S;
    const H = (maxZ - minZ) * S;
    const viewBox = `${minX * S} ${minZ * S} ${W} ${H}`;
    const sel = selected?.kind === 'comp' ? selected.id : null;
    const selW = selected?.kind === 'wire' ? selected.id : null;
    let out = '';
    // breadboard: soluk çerçeve
    for (const b of bbs) {
      const t = circuit.terminalsOf(b);
      const xs = t.map((p) => p.x);
      const zs = t.map((p) => p.z);
      out += `<rect class="sch-bb" x="${(Math.min(...xs) - 0.4) * S}" y="${(Math.min(...zs) - 0.4) * S}" width="${(Math.max(...xs) - Math.min(...xs) + 0.8) * S}" height="${(Math.max(...zs) - Math.min(...zs) + 0.8) * S}" rx="6"/>`;
    }
    // breadboard üzerinden bağlantılar: aynı ağdaki takılı uçlar arasında kesikli çizgi
    if (bbs.length && sim?.net) {
      const groups = new Map();
      for (const c of comps) {
        circuit.terminalsOf(c).forEach((p, t) => {
          if (!circuit.inserted?.has(`${c.id}:${t}`)) return;
          const n = sim.netOfTerm(c, t);
          if (n == null || n === -2) return;
          if (!groups.has(n)) groups.set(n, []);
          groups.get(n).push(p);
        });
      }
      for (const g of groups.values()) {
        if (g.length < 2) continue;
        g.sort((a, b) => a.x - b.x || a.z - b.z);
        for (let i = 1; i < g.length; i++) out += `<path class="sch-net" d="M${g[i - 1].x * S} ${g[i - 1].z * S} L${g[i].x * S} ${g[i].z * S}"/>`;
      }
    }
    // kablolar
    for (const w of circuit.wires) {
      const d = wirePath2D(circuit, w)
        .map((p, i) => `${i ? 'L' : 'M'}${p.x * S} ${p.z * S}`)
        .join(' ');
      out += `<path class="sch-wire${w.id === selW ? ' sel' : ''}" data-id="${w.id}" data-kind="wire" d="${d}"/>`;
    }
    // parçalar
    for (const c of comps) out += this.part(c, circuit, c.id === sel);
    // bağlantı noktaları
    const count = new Map();
    for (const w of circuit.wires) for (const e of [w.a, w.b]) count.set(`${e.id}:${e.t}`, (count.get(`${e.id}:${e.t}`) || 0) + 1);
    for (const [k, n] of count) {
      const [id, t] = k.split(':');
      const c = circuit.getComponent(id);
      if (!c) continue;
      if (n < 2 && c.type !== 'junction') continue;
      const p = circuit.terminalPos(c, Number(t));
      out += `<circle class="sch-dot" cx="${p.x * S}" cy="${p.z * S}" r="3.5"/>`;
    }
    return { viewBox, W, H, out };
  }

  part(c, circuit, selected) {
    const def = getPart(c.type);
    const terms = circuit.terminalsOf(c);
    const cls = `sch-part${selected ? ' sel' : ''}`;
    const label = `<tspan class="sch-lbl">${esc(c.label)}</tspan> <tspan class="sch-val">${esc(componentValueText(c))}</tspan>`;
    if (c.type === 'junction') return '';
    if (c.type === 'note') {
      const x = c.pos.x * S;
      const y = c.pos.z * S;
      let lines = wrapText((t) => t.length, c.props.text || '', 28);
      if (lines.length > 10) lines = [...lines.slice(0, 9), lines[9] + '…'];
      const w = Math.max(60, Math.max(...lines.map((l) => l.length)) * 6.2 + 16);
      const h = lines.length * 14 + 12;
      const fill = paperColor(c.props.color);
      const ink = inkColor(c.props.ink, c.props.color);
      return `<g class="${cls} sch-note" data-id="${c.id}"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="3" style="fill:${fill}"/>${lines.map((l, i) => `<text x="${x - w / 2 + 8}" y="${y - h / 2 + 18 + i * 14}" style="fill:${ink}${c.props.bold === false ? '' : ';font-weight:600'}">${esc(l)}</text>`).join('')}</g>`;
    }
    if (c.type === 'ground') {
      const p = terms[0];
      return `<g class="${cls}" data-id="${c.id}"><path d="M${p.x * S} ${p.z * S} v10 M${p.x * S - 10} ${p.z * S + 10} h20 M${p.x * S - 6} ${p.z * S + 15} h12 M${p.x * S - 2} ${p.z * S + 20} h4"/></g>`;
    }
    if (terms.length === 2 && SYMBOLS[c.type]) {
      const [a, b] = terms;
      const mx = ((a.x + b.x) / 2) * S;
      const mz = ((a.z + b.z) / 2) * S;
      const len = (Math.hypot(b.x - a.x, b.z - a.z) * S) / 2;
      const ang = (Math.atan2(b.z - a.z, b.x - a.x) * 180) / Math.PI;
      const circ = SYMBOLS[`${c.type}Circle`];
      const k = Math.max(len, 18);
      let inner = `<path d="${SYMBOLS[c.type]}" transform="scale(${k} ${Math.min(k, 26)})" vector-effect="non-scaling-stroke"/>`;
      if (circ) inner += `<circle cx="0" cy="0" r="${circ[2] * Math.min(k, 26)}"/>${circ[3] ? `<text class="sch-sym" x="0" y="5" text-anchor="middle" transform="rotate(${-ang})">${circ[3]}</text>` : ''}`;
      const ty = Math.abs(ang) > 45 && Math.abs(ang) < 135 ? 0 : -16;
      const tx = ty === 0 ? 16 : 0;
      // alet ve kaynak uçlarının kutbu / adı (+, −, L, N, ÇIKIŞ, GND): simgenin altında/yanında, uçların hemen içinde
      const tags = [a, b]
        .map((p, i) => {
          if (!p.tag) return '';
          const s = i ? -1 : 1;
          const ux = (b.x - a.x) / (Math.hypot(b.x - a.x, b.z - a.z) || 1);
          const uz = (b.z - a.z) / (Math.hypot(b.x - a.x, b.z - a.z) || 1);
          return `<text class="sch-pinname" x="${p.x * S + s * ux * 9 - uz * (ty ? -12 : 12)}" y="${p.z * S + s * uz * 9 + (ty ? 13 : 4)}" text-anchor="middle">${esc(p.tag)}</text>`;
        })
        .join('');
      return `<g class="${cls}" data-id="${c.id}"><g transform="translate(${mx} ${mz}) rotate(${ang})">${inner}</g>${tags}<text x="${mx + tx}" y="${mz + ty}" text-anchor="${tx ? 'start' : 'middle'}">${label}</text></g>`;
    }
    if (c.type === 'npn' || c.type === 'pnp' || c.type === 'nmos') {
      const cx = (terms.reduce((s, p) => s + p.x, 0) / terms.length) * S;
      const cz = (terms.reduce((s, p) => s + p.z, 0) / terms.length) * S - 22;
      const legs = terms.map((p) => `M${p.x * S} ${p.z * S} L${cx + (p.x * S - cx) * 0.35} ${cz + 8}`).join(' ');
      return `<g class="${cls}" data-id="${c.id}"><circle cx="${cx}" cy="${cz}" r="16"/><path d="${legs}"/><text x="${cx}" y="${cz - 22}" text-anchor="middle">${label}</text><text class="sch-sym" x="${cx}" y="${cz + 4}" text-anchor="middle">${c.type === 'nmos' ? 'FET' : c.type.toUpperCase()}</text></g>`;
    }
    // genel kutu: entegreler, modüller, kartlar
    const xs = terms.map((p) => p.x);
    const zs = terms.map((p) => p.z);
    const x0 = Math.min(...xs) * S - 10;
    const x1 = Math.max(...xs) * S + 10;
    const z0 = Math.min(...zs) * S - 10;
    const z1 = Math.max(...zs) * S + 10;
    const h = Math.max(z1 - z0, 28);
    const showPins = terms.length <= 20;
    const pins = showPins
      ? terms.map((p) => `<circle class="sch-pin" cx="${p.x * S}" cy="${p.z * S}" r="2.2"/><text class="sch-pinname" x="${p.x * S}" y="${p.z * S + (p.z * S - (z0 + z1) / 2 > 0 ? -5 : 11)}" text-anchor="middle">${esc(p.tag ?? p.name)}</text>`).join('')
      : '';
    return `<g class="${cls}" data-id="${c.id}"><rect x="${x0}" y="${(z0 + z1) / 2 - h / 2}" width="${x1 - x0}" height="${h}" rx="4"/>${pins}<text x="${(x0 + x1) / 2}" y="${z0 - 6}" text-anchor="middle">${label}</text><text class="sch-sym" x="${(x0 + x1) / 2}" y="${(z0 + z1) / 2 + 4}" text-anchor="middle">${esc(def.name.replace(/\s*\(.*\)/, ''))}</text></g>`;
  }
}
