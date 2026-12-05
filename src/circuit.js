// Devre modeli: parçalar, kablolar, terminal konumları, kaydetme/açma ve formdan devre üretimi.
import { getPart, hasPart, localTerminals } from './parts/index.js';
import { Simulation } from './sim/simulation.js';
import { termKey, gaussSolve, WIRE_RESISTANCE } from './sim/solver.js';
import { cleanPcb } from './pcb/store.js';

export { termKey, gaussSolve, WIRE_RESISTANCE };
export const FILE_VERSION = 3;

/** Sürüm 3: DIP entegreler 0.6" yerine gerçek 0.3" (7,62 mm) sıra aralığına geçti. */
const DIP_TYPES = new Set(['ne555', 'lm358', 'hc00', 'hc08', 'hc32', 'hc86', 'hc04', 'hc74', 'hc595', 'cd4017', 'l293d', 'pc817', 'dipswitch', 'bargraph']);

/**
 * Eski dosyalardaki DIP entegreleri, yeni bacakları eskiyle aynı breadboard şeritlerine
 * düşecek şekilde yerel z ekseninde kaydırır. Breadboard yoksa yalnızca sıra ortasına (−0,25) çeker.
 */
function migrateDipPitch(c) {
  const strip = new Map(); // "x,z" -> şerit anahtarı
  for (const b of c.components) {
    const def = getPart(b.type);
    if (!def.breadboard) continue;
    const terms = c.terminalsOf(b);
    const group = new Map();
    (def.links ? def.links(b) : []).forEach((g, gi) => g.forEach((t) => group.set(t, gi)));
    terms.forEach((p, t) => strip.set(`${p.x.toFixed(2)},${p.z.toFixed(2)}`, `${b.id}:${group.has(t) ? group.get(t) : `t${t}`}`));
  }
  const holeOf = (p) => strip.get(`${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  for (const comp of c.components) {
    if (!DIP_TYPES.has(comp.type)) continue;
    const a = (comp.rot * Math.PI) / 2;
    const ca = Math.round(Math.cos(a));
    const sa = Math.round(Math.sin(a));
    const world = (x, z, dz) => ({ x: comp.pos.x + x * ca + (z + dz) * sa, z: comp.pos.z - x * sa + (z + dz) * ca });
    const local = localTerminals(comp);
    const old = local.map((p) => holeOf(world(p.x, p.z * 2, 0)));
    let best = -0.25;
    let bestScore = -1;
    for (const dz of [-0.25, 0.25, -0.75, 0.75, -1.25, 1.25]) {
      const score = local.reduce((s, p, i) => s + (old[i] && holeOf(world(p.x, p.z, dz)) === old[i] ? 1 : 0), 0);
      if (score > bestScore) [best, bestScore] = [dz, score];
    }
    comp.pos = { x: comp.pos.x + best * sa, z: comp.pos.z + best * ca };
  }
  c._termCache?.clear?.();
}
export const WIRE_Y = 0.18;

/** Dosyadan gelen metinlerden HTML'e karışabilecek karakterleri at (etiketler arayüzde HTML olarak çizilir). */
function cleanText(v) {
  return String(v).replace(/[<>&"'`]/g, '');
}

/** Dosyadan gelen özellikleri varsayılanların türüne göre temizle (kod ve not metni olduğu gibi kalır). */
function cleanProps(defaults, props) {
  const out = { ...defaults };
  for (const [k, v] of Object.entries(props || {})) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    const d = defaults[k];
    if (typeof v === 'string' && k !== 'code' && k !== 'text') out[k] = typeof d === 'number' ? Number(v) || d : cleanText(v);
    else if (typeof d === 'number' && typeof v !== 'number') out[k] = d;
    else out[k] = v;
  }
  return out;
}

export class Circuit {
  constructor() {
    this.clear();
  }

  clear() {
    this.components = [];
    this.wires = [];
    this.nextId = 1;
    this.counters = {};
    this.settings = { tolerances: false };
    this.name = '';
    this.result = null;
    this.elev = new Map();
    this.inserted = new Map();
    this._termCache = new Map();
    this._sim = null;
  }

  addComponent(type, props = {}, pos = { x: 0, z: 0 }, rot = 0) {
    const def = getPart(type);
    // Aynı ön eki paylaşan türler (ör. tüm entegreler "U") ortak sayaç kullanır
    const key = `#${def.prefix}`;
    const used = new Set(this.components.map((c) => c.label));
    let n = Math.max(this.counters[key] || 0, this.counters[type] || 0) + 1;
    while (used.has(`${def.prefix}${n}`)) n++;
    this.counters[key] = n;
    this.counters[type] = n;
    const comp = {
      id: `c${this.nextId++}`,
      type,
      label: `${def.prefix}${n}`,
      props: { ...def.defaults(), ...props },
      pos: { x: pos.x, z: pos.z },
      rot: ((rot % 4) + 4) % 4,
    };
    this.components.push(comp);
    return comp;
  }

  addWire(a, b, color) {
    if (a.id === b.id && a.t === b.t) return null;
    for (const e of [a, b]) {
      const c = this.getComponent(e.id);
      if (!c || !(e.t >= 0 && e.t < localTerminals(c).length)) throw new Error(`Geçersiz kablo ucu: ${e.id}:${e.t}`);
    }
    const same = (p, q) => p.id === q.id && p.t === q.t;
    if (this.wires.some((w) => (same(w.a, a) && same(w.b, b)) || (same(w.a, b) && same(w.b, a)))) return null;
    const wire = { id: `w${this.nextId++}`, a: { id: a.id, t: a.t }, b: { id: b.id, t: b.t } };
    if (color) wire.color = color;
    this.wires.push(wire);
    return wire;
  }

  getComponent(id) {
    return this.components.find((c) => c.id === id) || null;
  }

  getWire(id) {
    return this.wires.find((w) => w.id === id) || null;
  }

  removeComponent(id) {
    this.components = this.components.filter((c) => c.id !== id);
    this.wires = this.wires.filter((w) => w.a.id !== id && w.b.id !== id);
    this._termCache.delete(id);
  }

  removeWire(id) {
    this.wires = this.wires.filter((w) => w.id !== id);
  }

  wiresOf(id) {
    return this.wires.filter((w) => w.a.id === id || w.b.id === id);
  }

  /** Parçanın tüm terminallerinin dünya konumları [{x, z, name}]. */
  terminalsOf(comp) {
    const local = localTerminals(comp);
    const key = `${comp.pos.x},${comp.pos.z},${comp.rot},${local.length}`;
    const hit = this._termCache.get(comp.id);
    if (hit && hit.key === key && hit.local === local) return hit.list;
    const a = (comp.rot * Math.PI) / 2;
    const ca = Math.round(Math.cos(a));
    const sa = Math.round(Math.sin(a));
    // three.js Y ekseni etrafında dönüş: x' = x cos a + z sin a, z' = −x sin a + z cos a
    const list = local.map((p) => ({
      ...p,
      x: comp.pos.x + p.x * ca + p.z * sa,
      z: comp.pos.z - p.x * sa + p.z * ca,
    }));
    this._termCache.set(comp.id, { key, local, list });
    return list;
  }

  terminalPos(comp, t) {
    return this.terminalsOf(comp)[t];
  }

  /** Terminalin kablo bağlantı yüksekliği. */
  terminalY(comp, t) {
    const def = getPart(comp.type);
    const base = this.elev.get(comp.id) || 0;
    return base + (def.termY ?? WIRE_Y);
  }

  terminalName(comp, t) {
    return this.terminalsOf(comp)[t]?.name ?? String(t + 1);
  }

  get sim() {
    if (!this._sim) this._sim = new Simulation(this);
    return this._sim;
  }

  /** Anlık (DC) çözüm; eski API ile uyumlu. */
  solve() {
    const sim = this.sim;
    sim.changed();
    const r = sim.refresh();
    this.result = r;
    return r;
  }

  toJSON() {
    return {
      version: FILE_VERSION,
      components: this.components,
      wires: this.wires,
      nextId: this.nextId,
      counters: this.counters,
      settings: this.settings,
      name: this.name || undefined,
      pcb: this.pcb || undefined,
    };
  }

  static fromJSON(data) {
    const c = new Circuit();
    c.components = data.components.map((x) => {
      if (!hasPart(x.type)) throw new Error(`bilinmeyen parça türü: ${x.type}`);
      const def = getPart(x.type);
      if (!/^[\w-]{1,64}$/.test(String(x.id))) throw new Error(`geçersiz parça kimliği: ${String(x.id).slice(0, 20)}`);
      return {
        id: String(x.id),
        type: x.type,
        label: cleanText(x.label ?? x.id).slice(0, 24) || def.prefix,
        props: cleanProps(def.defaults(), x.props),
        pos: { x: x.pos.x, z: x.pos.z },
        rot: (((x.rot | 0) % 4) + 4) % 4,
      };
    });
    c.wires = data.wires.map((w) => {
      if (![w.id, w.a?.id, w.b?.id].every((v) => /^[\w-]{1,64}$/.test(String(v)))) throw new Error('geçersiz kablo kaydı');
      const o = { id: String(w.id), a: { id: String(w.a.id), t: w.a.t | 0 }, b: { id: String(w.b.id), t: w.b.t | 0 } };
      if (typeof w.color === 'number') o.color = w.color;
      if (Number.isFinite(w.h)) o.h = Math.max(0.3, Math.min(4, w.h));
      if (Array.isArray(w.via)) o.via = w.via.filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.z)).map((p) => ({ x: p.x, z: p.z }));
      return o;
    });
    const maxId = Math.max(0, ...[...c.components, ...c.wires].map((o) => parseInt(String(o.id).slice(1), 10) || 0));
    c.nextId = Math.max(Number(data.nextId) || 0, maxId + 1);
    c.counters = { ...(data.counters || {}) };
    c.settings = { tolerances: !!data.settings?.tolerances };
    c.name = cleanText(data.name ?? '').slice(0, 60);
    const pcb = cleanPcb(data.pcb);
    if (pcb) c.pcb = pcb;
    const ver = Number(data.version);
    if (ver > 0 && ver < 3) migrateDipPitch(c);
    return c;
  }
}

/**
 * Kablonun üstten görünüşteki yolu: uçlar ve büküm noktaları (via) arasında
 * önce x sonra z boyunca giden dik açılı parçalar. [{x, z}] döner.
 */
export function wirePath2D(circuit, w) {
  const a = circuit.terminalPos(circuit.getComponent(w.a.id), w.a.t);
  const b = circuit.terminalPos(circuit.getComponent(w.b.id), w.b.t);
  const stops = [a, ...(w.via || []), b].map((p) => ({ x: p.x, z: p.z }));
  const out = [stops[0]];
  const push = (p) => {
    const q = out[out.length - 1];
    if (Math.abs(q.x - p.x) > 1e-6 || Math.abs(q.z - p.z) > 1e-6) out.push(p);
  };
  for (let i = 1; i < stops.length; i++) {
    push({ x: stops[i].x, z: stops[i - 1].z });
    push(stops[i]);
  }
  return out;
}

/** Form satırından parça özellikleri. */
export function rowProps(s) {
  if (s.props) return { ...s.props };
  const p = {};
  switch (s.type) {
    case 'resistor':
    case 'lamp':
    case 'motor':
      if (s.value != null) p.resistance = s.value;
      break;
    case 'capacitor':
    case 'electrolytic':
      if (s.value != null) p.capacitance = s.value;
      break;
    case 'inductor':
      if (s.value != null) p.inductance = s.value;
      break;
    case 'fuse':
      if (s.value != null) p.rating = s.value;
      break;
    case 'zener':
      if (s.value != null) p.vz = s.value;
      break;
    case 'led':
      if (s.value != null) p.color = s.value;
      break;
    default:
      break;
  }
  if (s.ratedPower != null) p.ratedPower = s.ratedPower;
  return p;
}

/**
 * Form bilgilerinden devre oluşturur.
 * spec = { voltage, internalR, hasSwitch, components: [{ type, value, ratedPower?, branch }] }
 * branch 0 = ana hat (seri), 1..n = paralel kollar. Kutuplu parçalar anot pil + tarafına bakacak şekilde yerleşir.
 */
export function buildCircuit(spec) {
  const circuit = new Circuit();
  const SLOT = 3;
  const zT = -4;

  const series = spec.components.filter((c) => !c.branch);
  const branchMap = new Map();
  for (const c of spec.components) {
    if (!c.branch) continue;
    if (!branchMap.has(c.branch)) branchMap.set(c.branch, []);
    branchMap.get(c.branch).push(c);
  }
  const branches = [...branchMap.keys()].sort((a, b) => a - b).map((k) => branchMap.get(k));
  if (branches.length === 1) {
    series.push(...branches[0]);
    branches.length = 0;
  }

  const BR_GAP = 3;
  const zB = Math.max(4, zT + (branches.length - 1) * BR_GAP + 4);

  const battery = circuit.addComponent('battery', { voltage: spec.voltage, internalR: spec.internalR || 0 }, { x: 0, z: (zT + zB) / 2 }, 3);
  const c0 = circuit.addComponent('junction', {}, { x: 0, z: zT });
  circuit.addWire({ id: battery.id, t: 0 }, { id: c0.id, t: 0 });
  let prev = { id: c0.id, t: 0 };
  let x = 0;

  const makePart = (s, px, pz) => circuit.addComponent(s.type, rowProps(s), { x: px, z: pz }, 0);

  const seriesItems = [...series];
  if (spec.hasSwitch) seriesItems.unshift({ type: 'switch' });
  for (const s of seriesItems) {
    x += SLOT;
    const comp = makePart(s, x, zT);
    circuit.addWire(prev, { id: comp.id, t: 0 });
    prev = { id: comp.id, t: 1 };
  }

  let xEnd;
  if (branches.length > 0) {
    const xA = x + SLOT;
    const maxLen = Math.max(...branches.map((b) => b.length));
    const xB = xA + maxLen * SLOT + 0.5;
    let prevA = null;
    let prevB = null;
    branches.forEach((items, i) => {
      const z = zT + i * BR_GAP;
      const ja = circuit.addComponent('junction', {}, { x: xA, z });
      const jb = circuit.addComponent('junction', {}, { x: xB, z });
      circuit.addWire(prevA ? { id: prevA.id, t: 0 } : prev, { id: ja.id, t: 0 });
      if (prevB) circuit.addWire({ id: prevB.id, t: 0 }, { id: jb.id, t: 0 });
      const start = Math.round((xA + (xB - xA - items.length * SLOT) / 2 + SLOT / 2) * 2) / 2;
      let bprev = { id: ja.id, t: 0 };
      items.forEach((s, k) => {
        const comp = makePart(s, start + k * SLOT, z);
        circuit.addWire(bprev, { id: comp.id, t: 0 });
        bprev = { id: comp.id, t: 1 };
      });
      circuit.addWire(bprev, { id: jb.id, t: 0 });
      prevA = ja;
      prevB = jb;
    });
    prev = { id: prevB.id, t: 0 };
    xEnd = xB;
  } else {
    xEnd = x + SLOT;
    const cr = circuit.addComponent('junction', {}, { x: xEnd, z: zT });
    circuit.addWire(prev, { id: cr.id, t: 0 });
    prev = { id: cr.id, t: 0 };
  }

  const c1 = circuit.addComponent('junction', {}, { x: xEnd, z: zB });
  const c2 = circuit.addComponent('junction', {}, { x: 0, z: zB });
  circuit.addWire(prev, { id: c1.id, t: 0 });
  circuit.addWire({ id: c1.id, t: 0 }, { id: c2.id, t: 0 });
  circuit.addWire({ id: c2.id, t: 0 }, { id: battery.id, t: 1 });

  // Orijin etrafında ortala (0,5 ızgarasında kalacak şekilde)
  const cx = Math.round(xEnd / 2 / 0.5) * 0.5;
  const cz = Math.round((zT + zB) / 2 / 0.5) * 0.5;
  for (const c of circuit.components) {
    c.pos.x -= cx;
    c.pos.z -= cz;
  }
  return circuit;
}
