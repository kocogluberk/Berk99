// Tolerans analizi: Monte Carlo (dağılım, verim, Cpk), duyarlılık ve en kötü durum (köşe) hesabı.
import { Simulation } from '../sim/simulation.js';
import { getPart } from '../parts/index.js';
import { isSwitching, cloneCircuit, realParts, operatingPoint, readOut, stepper, AnalysisError, tick } from './core.js';
import { waveStats } from './tran.js';

// tür → [özellik, varsayılan tolerans %, birim çarpanı, birim]
const VARS = {
  resistor: ['resistance', 5, 'Ω'], shunt: ['resistance', 1, 'Ω'], potentiometer: ['resistance', 20, 'Ω'], trimpot: ['resistance', 10, 'Ω'], slidepot: ['resistance', 20, 'Ω'],
  capacitor: ['capacitance', 10, 'µF'], electrolytic: ['capacitance', 20, 'µF'], filmcap: ['capacitance', 5, 'µF'], tantalum: ['capacitance', 10, 'µF'], supercap: ['capacitance', 20, 'µF'], x2cap: ['capacitance', 10, 'µF'],
  inductor: ['inductance', 10, 'mH'], battery: ['voltage', 5, 'V'], dcsupply: ['voltage', 1, 'V'], zener: ['vz', 5, 'V'], nmos: ['vth', 20, 'V'], funcgen: ['amplitude', 2, 'V'], acsource: ['vrms', 10, 'V'], lamp: ['resistance', 10, 'Ω'],
};

/** Değişebilen parça değerleri ve varsayılan toleransları */
export function toleranceVars(circuit) {
  const out = [];
  for (const c of realParts(circuit)) {
    const d = VARS[c.type];
    if (!d || typeof c.props[d[0]] !== 'number') continue;
    out.push({ id: c.id, key: d[0], ref: c.label || c.id, name: getPart(c.type).name, nominal: c.props[d[0]], tol: Number(c.props.tolerance) || d[1], unit: d[2] });
  }
  return out;
}

/** Tekrarlanabilir rastgele sayı üreteci (mulberry32) */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** −1…1 arasında sapma: düzgün ya da ±3σ'da kesilmiş normal */
function draw(r, dist) {
  if (dist === 'uniform') return 2 * r() - 1;
  for (;;) {
    const z = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    if (Math.abs(z) <= 3) return z / 3;
  }
}

/**
 * Devreyi verilen sapmalarla çözüp ölçer.
 * @param measure { mode: 'op' } | { mode: 'tran', tStop, stat: 'end'|'mean'|'max'|'min'|'pp'|'rms' }
 */
export function evaluate(json, vars, dev, out, measure) {
  const c = cloneCircuit(json);
  c.settings.tolerances = false;
  vars.forEach((v, i) => {
    c.getComponent(v.id).props[v.key] = v.nominal * (1 + (v.tol / 100) * dev[i]);
  });
  if (measure.mode !== 'tran') return readOut(out, operatingPoint(c).sim);
  const sim = new Simulation(c);
  const N = c.components.some(isSwitching) ? 4000 : 400;
  const h = measure.tStop / N;
  const step = stepper(sim, h, 1);
  const y = [];
  for (let k = 0; k < N; k++) {
    step();
    y.push(readOut(out, sim));
  }
  if (!measure.stat || measure.stat === 'end') return y.at(-1);
  return waveStats(y.slice(N / 2))?.[measure.stat] ?? null; // son yarı: devre oturduktan sonra
}

/** Monte Carlo. limits: { lo?, hi? } → verim ve Cpk */
export async function monteCarlo(src, { vars, out, measure = { mode: 'op' }, runs = 500, dist = 'normal', seed = 1, limits = {} }, { onProgress, cancelled } = {}) {
  const json = src.toJSON ? src.toJSON() : src;
  const use = vars.filter((v) => v.tol > 0);
  if (!use.length) throw new AnalysisError('Toleransı olan parça yok.');
  const nominal = evaluate(json, use, use.map(() => 0), out, measure);
  const r = rng(seed);
  const samples = [];
  let failed = 0;
  let t0 = performance.now();
  for (let k = 0; k < runs; k++) {
    const dev = use.map(() => draw(r, dist));
    let v = null;
    try {
      v = evaluate(json, use, dev, out, measure);
    } catch {
      /* bu örnek çözülemedi */
    }
    if (Number.isFinite(v)) samples.push(v);
    else failed++;
    if (performance.now() - t0 > 30) {
      onProgress?.((k + 1) / runs);
      await tick();
      if (cancelled?.()) break;
      t0 = performance.now();
    }
  }
  return { nominal, samples, failed, ...summary(samples, limits) };
}

export function summary(samples, { lo = null, hi = null } = {}) {
  const n = samples.length;
  if (!n) return { mean: null, std: null, min: null, max: null, yield: null, cpk: null };
  const mean = samples.reduce((a, b) => a + b, 0) / n;
  const std = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  const s = [...samples].sort((a, b) => a - b);
  const q = (p) => s[Math.min(n - 1, Math.max(0, Math.round(p * (n - 1))))];
  const has = lo != null || hi != null;
  const pass = has ? samples.filter((v) => (lo == null || v >= lo) && (hi == null || v <= hi)).length : null;
  const cp = [lo != null ? (mean - lo) / (3 * std) : Infinity, hi != null ? (hi - mean) / (3 * std) : Infinity];
  return { mean, std, min: s[0], max: s[n - 1], p01: q(0.01), p99: q(0.99), yield: has ? pass / n : null, cpk: has && std > 0 ? Math.min(...cp) : null };
}

export function histogram(samples, bins = 24) {
  const min = Math.min(...samples);
  const max = Math.max(...samples);
  const w = (max - min) / bins || Math.abs(max) * 1e-6 || 1e-12;
  const n = new Array(bins).fill(0);
  for (const v of samples) n[Math.min(bins - 1, Math.floor((v - min) / w))]++;
  return n.map((c, i) => ({ x0: min + i * w, x1: min + (i + 1) * w, n: c }));
}

/**
 * Duyarlılık ve en kötü durum. Her değer tek tek ±toleransa götürülür; en kötü durum, her parçanın çıkışı aynı
 * yöne iten köşesinde DEVRE YENİDEN ÇÖZÜLEREK bulunur. ≤ 8 değişkende bütün 2ⁿ köşe denenir (exact = true).
 */
export async function worstCase(src, { vars, out, measure = { mode: 'op' } }, { onProgress, cancelled } = {}) {
  const json = src.toJSON ? src.toJSON() : src;
  const use = vars.filter((v) => v.tol > 0);
  if (!use.length) throw new AnalysisError('Toleransı olan parça yok.');
  const run = (d) => evaluate(json, use, d, out, measure);
  const zero = use.map(() => 0);
  const nominal = run(zero);
  const sens = [];
  for (let i = 0; i < use.length; i++) {
    const p = run(zero.map((_, k) => (k === i ? 1 : 0)));
    const m = run(zero.map((_, k) => (k === i ? -1 : 0)));
    const dy = (p - m) / 2;
    sens.push({ ref: use[i].ref, tol: use[i].tol, plus: p - nominal, minus: m - nominal, norm: nominal ? dy / nominal / (use[i].tol / 100) : null, dy });
    onProgress?.((i + 1) / (use.length * 2));
    await tick();
    if (cancelled?.()) return null;
  }
  let min = nominal;
  let max = nominal;
  let dMin = zero;
  let dMax = zero;
  const test = (d) => {
    const v = run(d);
    if (!Number.isFinite(v)) return;
    if (v < min) (min = v), (dMin = d);
    if (v > max) (max = v), (dMax = d);
  };
  const exact = use.length <= 8 && measure.mode !== 'tran';
  if (exact) for (let m = 0; m < 1 << use.length; m++) test(use.map((_, i) => (m & (1 << i) ? 1 : -1)));
  else {
    const up = sens.map((s) => Math.sign(s.dy) || 0);
    test(up);
    test(up.map((v) => -v));
  }
  onProgress?.(1);
  const rss = Math.sqrt(sens.reduce((a, s) => a + s.dy ** 2, 0));
  const corner = (d) => use.map((v, i) => `${v.ref}${d[i] > 0 ? '↑' : d[i] < 0 ? '↓' : '·'}`).join(' ');
  return { nominal, min, max, exact, rss, sens: sens.sort((a, b) => Math.abs(b.dy) - Math.abs(a.dy)), cornerMin: corner(dMin), cornerMax: corner(dMax) };
}
