// Devre modeli, bileşen tanımları ve düğüm gerilimi analizi (MNA) çözücüsü.

export const WIRE_RESISTANCE = 1e-3; // Ω — kablolar çok küçük dirençler olarak modellenir
export const SWITCH_RESISTANCE = 1e-3; // Ω — kapalı anahtar
const GMIN = 1e-11; // her düğümden toprağa küçük iletkenlik (yüzen düğümler için)
const I_EPS = 1e-9; // bunun altındaki akımlar sıfır kabul edilir
const SHORT_CIRCUIT_CURRENT = 20; // A

export const TYPES = {
  battery: { name: 'Pil', prefix: 'V', len: 2.4, terms: 2 },
  resistor: { name: 'Direnç', prefix: 'R', len: 2, terms: 2 },
  lamp: { name: 'Ampul', prefix: 'L', len: 2, terms: 2 },
  motor: { name: 'Motor', prefix: 'M', len: 2, terms: 2 },
  switch: { name: 'Anahtar', prefix: 'S', len: 2, terms: 2 },
  junction: { name: 'Bağlantı noktası', prefix: 'J', len: 0, terms: 1 },
};

export const DEFAULT_PROPS = {
  battery: () => ({ voltage: 9, internalR: 0 }),
  resistor: () => ({ resistance: 100, ratedPower: 0.5 }),
  lamp: () => ({ resistance: 30, ratedPower: 3, burned: false }),
  motor: () => ({ resistance: 20, ratedPower: 5 }),
  switch: () => ({ closed: true }),
  junction: () => ({}),
};

/** Bileşenin elektriksel direnci (yoksa null). */
export function resistanceOf(comp) {
  switch (comp.type) {
    case 'resistor':
    case 'motor':
      return comp.props.resistance;
    case 'lamp':
      return comp.props.burned ? null : comp.props.resistance;
    case 'switch':
      return comp.props.closed ? SWITCH_RESISTANCE : null;
    default:
      return null;
  }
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
    this.result = null;
  }

  addComponent(type, props = {}, pos = { x: 0, z: 0 }, rot = 0) {
    if (!TYPES[type]) throw new Error(`Bilinmeyen bileşen türü: ${type}`);
    this.counters[type] = (this.counters[type] || 0) + 1;
    const comp = {
      id: `c${this.nextId++}`,
      type,
      label: `${TYPES[type].prefix}${this.counters[type]}`,
      props: { ...DEFAULT_PROPS[type](), ...props },
      pos: { x: pos.x, z: pos.z },
      rot: ((rot % 4) + 4) % 4,
    };
    this.components.push(comp);
    return comp;
  }

  addWire(a, b) {
    if (a.id === b.id && a.t === b.t) return null;
    const exists = this.wires.some(
      (w) =>
        (sameTerm(w.a, a) && sameTerm(w.b, b)) || (sameTerm(w.a, b) && sameTerm(w.b, a)),
    );
    if (exists) return null;
    const wire = { id: `w${this.nextId++}`, a: { ...a }, b: { ...b } };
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
  }

  removeWire(id) {
    this.wires = this.wires.filter((w) => w.id !== id);
  }

  wiresOf(id) {
    return this.wires.filter((w) => w.a.id === id || w.b.id === id);
  }

  /** Bir terminalin tahta üzerindeki konumu {x, z}. Terminal 0 yerel -x, terminal 1 yerel +x tarafındadır. */
  terminalPos(comp, t) {
    const len = TYPES[comp.type].len;
    if (len === 0) return { x: comp.pos.x, z: comp.pos.z };
    const lx = t === 0 ? -len / 2 : len / 2;
    const a = (comp.rot * Math.PI) / 2;
    // three.js Y ekseni etrafında dönüşle aynı: x' = x cos a, z' = -x sin a
    return { x: comp.pos.x + lx * Math.cos(a), z: comp.pos.z - lx * Math.sin(a) };
  }

  /** Devreyi çözer; aşırı güçteki ampuller yanar ve devre yeniden çözülür. */
  solve() {
    const events = [];
    let result;
    for (let iter = 0; iter < 20; iter++) {
      result = this._solveOnce();
      let changed = false;
      for (const c of this.components) {
        if (c.type !== 'lamp' || c.props.burned) continue;
        const r = result.comp.get(c.id);
        if (r && r.P > 2 * c.props.ratedPower) {
          c.props.burned = true;
          changed = true;
          events.push(`${c.label} aşırı güç nedeniyle yandı (${r.P.toFixed(2)} W > ${c.props.ratedPower} W anma gücü).`);
        }
      }
      if (!changed) break;
    }
    result.events = events;
    this.result = result;
    return result;
  }

  _solveOnce() {
    const result = {
      ok: true,
      nodeV: new Map(),
      comp: new Map(),
      wire: new Map(),
      warnings: [],
      summary: null,
    };

    const batteries = this.components.filter((c) => c.type === 'battery');
    if (batteries.length === 0) {
      result.ok = false;
      result.warnings.push('Devrede güç kaynağı (pil) yok.');
      for (const c of this.components) result.comp.set(c.id, { V: 0, I: 0, P: 0 });
      for (const w of this.wires) result.wire.set(w.id, 0);
      return result;
    }

    // Düğüm numaralandırma: her terminal ayrı bir düğümdür; kablolar küçük dirençlerdir.
    const groundKey = termKey(batteries[0].id, 1);
    const nodeIndex = new Map(); // anahtar -> indeks (toprak = -1)
    nodeIndex.set(groundKey, -1);
    let n = 0;
    const nodeOf = (key) => {
      if (!nodeIndex.has(key)) nodeIndex.set(key, n++);
      return nodeIndex.get(key);
    };
    for (const c of this.components) {
      for (let t = 0; t < TYPES[c.type].terms; t++) nodeOf(termKey(c.id, t));
    }

    const resistors = []; // {n1, n2, R, ref, kind}
    const sources = []; // {np, nn, V, ref}
    for (const w of this.wires) {
      resistors.push({ n1: nodeOf(termKey(w.a.id, w.a.t)), n2: nodeOf(termKey(w.b.id, w.b.t)), R: WIRE_RESISTANCE, ref: w.id, kind: 'wire' });
    }
    for (const c of this.components) {
      const n1 = nodeOf(termKey(c.id, 0));
      if (c.type === 'battery') {
        const n2 = nodeOf(termKey(c.id, 1));
        if (c.props.internalR > 0) {
          const inner = nodeOf(`${c.id}:inner`);
          resistors.push({ n1, n2: inner, R: c.props.internalR, ref: c.id, kind: 'internal' });
          sources.push({ np: inner, nn: n2, V: c.props.voltage, ref: c.id });
        } else {
          sources.push({ np: n1, nn: n2, V: c.props.voltage, ref: c.id });
        }
        continue;
      }
      if (TYPES[c.type].terms !== 2) continue;
      const R = resistanceOf(c);
      if (R == null) continue; // açık devre
      resistors.push({ n1, n2: nodeOf(termKey(c.id, 1)), R: Math.max(R, 1e-6), ref: c.id, kind: 'comp' });
    }

    const size = n + sources.length;
    const A = Array.from({ length: size }, () => new Float64Array(size));
    const z = new Float64Array(size);
    for (let i = 0; i < n; i++) A[i][i] += GMIN;
    for (const r of resistors) {
      const g = 1 / r.R;
      if (r.n1 >= 0) A[r.n1][r.n1] += g;
      if (r.n2 >= 0) A[r.n2][r.n2] += g;
      if (r.n1 >= 0 && r.n2 >= 0) {
        A[r.n1][r.n2] -= g;
        A[r.n2][r.n1] -= g;
      }
    }
    sources.forEach((s, k) => {
      const row = n + k;
      if (s.np >= 0) {
        A[s.np][row] += 1;
        A[row][s.np] += 1;
      }
      if (s.nn >= 0) {
        A[s.nn][row] -= 1;
        A[row][s.nn] -= 1;
      }
      z[row] = s.V;
    });

    const x = gaussSolve(A, z);
    if (!x) {
      result.ok = false;
      result.warnings.push('Devre çözülemedi (birbirine kısa devre edilmiş kaynaklar olabilir).');
      for (const c of this.components) result.comp.set(c.id, { V: 0, I: 0, P: 0 });
      for (const w of this.wires) result.wire.set(w.id, 0);
      return result;
    }

    const volt = (idx) => (idx < 0 ? 0 : x[idx]);
    for (const [key, idx] of nodeIndex) result.nodeV.set(key, volt(idx));

    for (const r of resistors) {
      const I = snapZero((volt(r.n1) - volt(r.n2)) / r.R);
      if (r.kind === 'wire') result.wire.set(r.ref, I);
      else if (r.kind === 'comp') {
        const V = volt(r.n1) - volt(r.n2);
        result.comp.set(r.ref, { V, I, P: Math.abs(V * I) });
      }
    }
    sources.forEach((s, k) => {
      const c = this.getComponent(s.ref);
      const I = snapZero(-x[n + k]); // + uçtan dış devreye çıkan akım
      const Vterm = result.nodeV.get(termKey(c.id, 0)) - result.nodeV.get(termKey(c.id, 1));
      // Pil içinde akım - uçtan + uca akar; terminal 0'dan 1'e yön için -I
      result.comp.set(c.id, { V: Vterm, I: -I, P: Vterm * I, output: I });
    });
    for (const c of this.components) {
      if (!result.comp.has(c.id)) result.comp.set(c.id, { V: termV(result, c, 0) - termV(result, c, 1), I: 0, P: 0 });
    }

    const main = batteries[0];
    const mr = result.comp.get(main.id);
    const Iout = mr.output;
    const Req = Iout !== 0 ? main.props.voltage / Iout - (main.props.internalR || 0) : Infinity;
    const totalP = [...result.comp.entries()]
      .filter(([id]) => {
        const c = this.getComponent(id);
        return c && c.type !== 'battery';
      })
      .reduce((s, [, r]) => s + r.P, 0);
    result.summary = { voltage: main.props.voltage, current: Iout, Req, power: totalP };

    if (Math.abs(Iout) > SHORT_CIRCUIT_CURRENT) {
      result.warnings.push(`Kısa devre! Pilden ${Iout.toFixed(1)} A çekiliyor. Bir direnç veya yük ekleyin.`);
      result.shortCircuit = true;
    } else if (Iout === 0) {
      result.warnings.push('Devreden akım geçmiyor: devre açık (anahtar açık, kopuk kablo ya da yanmış ampul olabilir).');
    }
    for (const c of this.components) {
      const r = result.comp.get(c.id);
      if ((c.type === 'resistor' || c.type === 'motor') && r.P > c.props.ratedPower) {
        result.warnings.push(`${c.label} aşırı ısınıyor: ${r.P.toFixed(2)} W > ${c.props.ratedPower} W anma gücü.`);
      }
    }
    return result;
  }

  toJSON() {
    return { components: this.components, wires: this.wires, nextId: this.nextId, counters: this.counters };
  }

  static fromJSON(data) {
    const c = new Circuit();
    c.components = data.components.map((x) => ({
      id: x.id,
      type: x.type,
      label: String(x.label ?? x.id),
      props: { ...DEFAULT_PROPS[x.type](), ...x.props },
      pos: { x: x.pos.x, z: x.pos.z },
      rot: (((x.rot | 0) % 4) + 4) % 4,
    }));
    c.wires = data.wires.map((w) => ({ id: w.id, a: { id: w.a.id, t: w.a.t | 0 }, b: { id: w.b.id, t: w.b.t | 0 } }));
    const maxId = Math.max(0, ...[...c.components, ...c.wires].map((o) => parseInt(String(o.id).slice(1), 10) || 0));
    c.nextId = Math.max(Number(data.nextId) || 0, maxId + 1);
    c.counters = { ...(data.counters || {}) };
    return c;
  }
}

function snapZero(I) {
  return Math.abs(I) < I_EPS ? 0 : I;
}

function sameTerm(p, q) {
  return p.id === q.id && p.t === q.t;
}

export function termKey(id, t) {
  return `${id}:${t}`;
}

function termV(result, comp, t) {
  return result.nodeV.get(termKey(comp.id, t)) ?? 0;
}

/** Kısmi pivotlamalı Gauss eliminasyonu. Tekil matriste null döner. */
export function gaussSolve(A, b) {
  const n = b.length;
  const M = A.map((row) => Float64Array.from(row));
  const x = Float64Array.from(b);
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r][col]);
      if (v > best) {
        best = v;
        piv = r;
      }
    }
    if (best < 1e-15) return null;
    if (piv !== col) {
      [M[piv], M[col]] = [M[col], M[piv]];
      [x[piv], x[col]] = [x[col], x[piv]];
    }
    const d = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / d;
      if (f === 0) continue;
      const Mr = M[r];
      const Mc = M[col];
      for (let k = col; k < n; k++) Mr[k] -= f * Mc[k];
      x[r] -= f * x[col];
    }
  }
  for (let r = n - 1; r >= 0; r--) {
    let s = x[r];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}

/**
 * Form bilgilerinden devre oluşturur.
 * spec = { voltage, internalR, hasSwitch, components: [{ type, value, ratedPower?, branch }] }
 * branch 0 = ana hat (seri), 1..n = paralel kollar.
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
  // Tek kollu "paralel" blok aslında seridir
  if (branches.length === 1) {
    series.push(...branches[0]);
    branches.length = 0;
  }

  const BR_GAP = 3;
  const zB = Math.max(4, zT + (branches.length - 1) * BR_GAP + 4);

  const battery = circuit.addComponent(
    'battery',
    { voltage: spec.voltage, internalR: spec.internalR || 0 },
    { x: 0, z: (zT + zB) / 2 },
    3,
  );
  const c0 = circuit.addComponent('junction', {}, { x: 0, z: zT });
  circuit.addWire({ id: battery.id, t: 0 }, { id: c0.id, t: 0 });
  let prev = { id: c0.id, t: 0 };
  let x = 0;

  const makePart = (s, px, pz) => {
    const props = {};
    if (s.type !== 'switch' && s.value != null) props.resistance = s.value;
    if (s.ratedPower != null) props.ratedPower = s.ratedPower;
    return circuit.addComponent(s.type, props, { x: px, z: pz }, 0);
  };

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
    const xA = x + SLOT * 0.85;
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
      // Kolun bileşenlerini kol içinde ortala
      const start = xA + (xB - xA - items.length * SLOT) / 2 + SLOT / 2;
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
    xEnd = x + SLOT * 0.85;
    const cr = circuit.addComponent('junction', {}, { x: xEnd, z: zT });
    circuit.addWire(prev, { id: cr.id, t: 0 });
    prev = { id: cr.id, t: 0 };
  }

  const c1 = circuit.addComponent('junction', {}, { x: xEnd, z: zB });
  const c2 = circuit.addComponent('junction', {}, { x: 0, z: zB });
  circuit.addWire(prev, { id: c1.id, t: 0 });
  circuit.addWire({ id: c1.id, t: 0 }, { id: c2.id, t: 0 });
  circuit.addWire({ id: c2.id, t: 0 }, { id: battery.id, t: 1 });

  // Devreyi orijin etrafında ortala
  const cx = xEnd / 2;
  const cz = (zT + zB) / 2;
  for (const c of circuit.components) {
    c.pos.x -= cx;
    c.pos.z -= cz;
  }
  return circuit;
}
