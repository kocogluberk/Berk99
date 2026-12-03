// Veri analizi çekirdeği (DOM yok): ölçülebilir büyüklükler, okuma, değer taraması, eğri uydurma,
// istatistik ve CSV. Arayüz: src/ui/data-lab.js
import { meterChannels, pinVoltage } from './meter-math.js';

const SKIP = new Set(['breadboard', 'perfboard', 'stripboard', 'pcbkit', 'junction', 'note', 'ground']);
const QTY = [
  ['V', 'Gerilim', 'V'],
  ['I', 'Akım', 'A'],
  ['P', 'Güç', 'W'],
];

/**
 * Devrede ölçülebilir büyüklükler: her parçanın gerilimi/akımı/gücü ve kart pinlerinin gerilimi.
 * @returns [{ id, label, unit, compId, kind: 'V'|'I'|'P'|'pin', gpio? }]
 */
export function quantities(circuit, states, getPart, gpioTerminals) {
  const out = [];
  for (const ch of meterChannels(circuit, states, getPart, gpioTerminals)) {
    if (ch.kind === 'pin') {
      out.push({ id: `pin:${ch.id}`, label: `${ch.label} · Gerilim`, unit: 'V', compId: ch.compId, kind: 'pin', gpio: ch.gpio });
      continue;
    }
    const c = circuit.getComponent(ch.compId);
    if (!c || SKIP.has(c.type) || getPart(c.type).board) continue;
    for (const [k, name, unit] of QTY) out.push({ id: `${k}:${c.id}`, label: `${c.label} · ${name}`, unit, compId: c.id, kind: k });
  }
  return out;
}

/** Bir büyüklüğün şu anki değeri (yoksa null) */
export function readQuantity(q, sim) {
  if (q.kind === 'pin') {
    const st = sim.states.get(q.compId);
    const vcc = st?.vcc ?? 5;
    return pinVoltage(st?.pins?.get(q.gpio), vcc);
  }
  const r = sim.result?.comp.get(q.compId);
  if (!r) return null;
  const v = q.kind === 'V' ? r.V : q.kind === 'I' ? r.I : r.P ?? (r.V != null && r.I != null ? r.V * r.I : null);
  return Number.isFinite(v) ? Math.abs(v) : null;
}

/** Taranabilir (sayısal) özellikler: [{ compId, key, label, unit, min, max, value }] */
export function sweepProps(circuit, getPart) {
  const out = [];
  for (const c of circuit.components) {
    if (SKIP.has(c.type)) continue;
    const def = getPart(c.type);
    if (def.board) continue;
    for (const s of def.schema || []) {
      if (!s.key || (s.kind !== 'number' && s.kind !== 'range')) continue;
      if (s.when && !s.when(c)) continue;
      if (typeof c.props[s.key] !== 'number') continue;
      if (out.some((o) => o.compId === c.id && o.key === s.key)) continue;
      out.push({ compId: c.id, key: s.key, label: `${c.label} · ${s.label}`, unit: s.unit || '', min: s.min ?? 0, max: s.max ?? null, value: c.props[s.key] });
    }
  }
  return out;
}

/** n eşit adım (log = logaritmik) */
export function sweepValues(from, to, steps, log = false) {
  const n = Math.max(2, Math.min(200, Math.round(steps)));
  if (log && from > 0 && to > 0) return Array.from({ length: n }, (_, i) => from * Math.pow(to / from, i / (n - 1)));
  return Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
}

/**
 * Değer taraması: özelliği adım adım değiştir, devrenin oturmasını bekle, büyüklükleri ölç.
 * Özellik sonunda eski değerine döner.
 * @param ctx { circuit, sim }  spec { compId, key, values[], settle (s) }  qs: quantities
 * @returns { cols: ['x', ...q.id], rows: number[][] }
 */
export function runSweep(ctx, spec, qs) {
  const c = ctx.circuit.getComponent(spec.compId);
  const old = c.props[spec.key];
  const rows = [];
  const frames = Math.max(3, Math.round((spec.settle ?? 0.3) * 60));
  try {
    for (const x of spec.values) {
      c.props[spec.key] = x;
      ctx.sim.changed();
      for (let k = 0; k < frames; k++) ctx.sim.advance(1 / 60);
      rows.push([x, ...qs.map((q) => readQuantity(q, ctx.sim))]);
    }
  } finally {
    c.props[spec.key] = old;
    ctx.sim.changed();
  }
  return rows;
}

// ---------------------------------------------------------------- istatistik ve eğri uydurma

export function stats(arr) {
  const v = arr.filter((x) => Number.isFinite(x));
  if (!v.length) return { n: 0, min: null, max: null, mean: null, std: null };
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const std = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, v.length - 1));
  return { n: v.length, min: Math.min(...v), max: Math.max(...v), mean, std };
}

const pairs = (xs, ys) => xs.map((x, i) => [x, ys[i]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));

/** En küçük kareler doğrusu y = a·x + b; r2 belirlilik katsayısı */
export function linearFit(xs, ys) {
  const p = pairs(xs, ys);
  if (p.length < 2) return null;
  const n = p.length;
  const sx = p.reduce((s, [x]) => s + x, 0);
  const sy = p.reduce((s, [, y]) => s + y, 0);
  const sxx = p.reduce((s, [x]) => s + x * x, 0);
  const sxy = p.reduce((s, [x, y]) => s + x * y, 0);
  const d = n * sxx - sx * sx;
  if (Math.abs(d) < 1e-300) return null;
  const a = (n * sxy - sx * sy) / d;
  const b = (sy - a * sx) / n;
  return { a, b, r2: r2(p, (x) => a * x + b), f: (x) => a * x + b };
}

/** Üstel y = A·e^(k·x) (yalnız pozitif y’ler) */
export function expFit(xs, ys) {
  const p = pairs(xs, ys).filter(([, y]) => y > 0);
  if (p.length < 2) return null;
  const lf = linearFit(
    p.map(([x]) => x),
    p.map(([, y]) => Math.log(y)),
  );
  if (!lf) return null;
  const A = Math.exp(lf.b);
  const k = lf.a;
  const f = (x) => A * Math.exp(k * x);
  return { A, k, r2: r2(p, f), f };
}

/** İkinci derece y = a·x² + b·x + c */
export function quadFit(xs, ys) {
  const p = pairs(xs, ys);
  if (p.length < 3) return null;
  const S = (e) => p.reduce((s, [x]) => s + x ** e, 0);
  const T = (e) => p.reduce((s, [x, y]) => s + y * x ** e, 0);
  const M = [
    [S(4), S(3), S(2), T(2)],
    [S(3), S(2), S(1), T(1)],
    [S(2), S(1), p.length, T(0)],
  ];
  // Gauss eleme
  for (let i = 0; i < 3; i++) {
    let m = i;
    for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[m][i])) m = r;
    [M[i], M[m]] = [M[m], M[i]];
    if (Math.abs(M[i][i]) < 1e-300) return null;
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const f = M[r][i] / M[i][i];
      for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c];
    }
  }
  const [a, b, c] = [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
  const f = (x) => a * x * x + b * x + c;
  return { a, b, c, r2: r2(p, f), f };
}

function r2(p, f) {
  const mean = p.reduce((s, [, y]) => s + y, 0) / p.length;
  const tot = p.reduce((s, [, y]) => s + (y - mean) ** 2, 0);
  const res = p.reduce((s, [x, y]) => s + (y - f(x)) ** 2, 0);
  return tot > 0 ? 1 - res / tot : 1;
}

/** Eksen için “güzel” bölme noktaları */
export function niceTicks(min, max, count = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) {
    const d = Math.abs(min) || 1;
    min -= d * 0.5;
    max += d * 0.5;
  }
  const span = max - min;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count + 1) || raw;
  const out = [];
  for (let t = Math.ceil(min / step - 1e-9) * step; t <= max + step * 1e-9; t += step) out.push(Number(t.toPrecision(10)));
  return out;
}

/** SI önekli kısa sayı biçimi: 0.0042 → "4,2 m" */
export function siFmt(v, digits = 3) {
  if (v == null || !Number.isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  const P = [
    [1e9, 'G'],
    [1e6, 'M'],
    [1e3, 'k'],
    [1, ''],
    [1e-3, 'm'],
    [1e-6, 'µ'],
    [1e-9, 'n'],
  ];
  const [m, s] = P.find(([m]) => a >= m * 0.9995) || [1e-9, 'n'];
  return `${Number((v / m).toPrecision(digits))
    .toString()
    .replace('.', ',')} ${s}`.trim();
}

/**
 * CSV: Türkçe Excel uyumu için ; ayırıcı ve ondalık virgül (decimal = ',') ya da evrensel , ve nokta.
 */
export function toCSV(head, rows, decimal = ',') {
  const sep = decimal === ',' ? ';' : ',';
  const cell = (v) => {
    if (v == null || (typeof v === 'number' && !Number.isFinite(v))) return '';
    if (typeof v === 'number') return String(Number(v.toPrecision(10))).replace('.', decimal);
    const s = String(v);
    return /[;,"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [head.map(cell).join(sep), ...rows.map((r) => r.map(cell).join(sep))].join('\n');
}
