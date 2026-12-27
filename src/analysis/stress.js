// Bileşen zorlanma (derating) analizi: her parçanın gerilimi, akımı ve gücü anma değerleriyle karşılaştırılır.
// Kullanım oranı = çalışma değeri / anma değeri. Yaygın mühendislik payları: direnç ve yarı iletken gücü ≤ %50,
// kondansatör gerilimi ≤ %80 (tantal ≤ %50), akım ≤ %75.
import { getPart } from '../parts/index.js';
import { DIODE_MODELS, NMOS_MODELS, bjtModel } from '../parts/semi.js';
import { ratingOf } from '../sim/thermal.js';
import { Simulation } from '../sim/simulation.js';
import { isSwitching, cloneCircuit, operatingPoint, realParts, stepper, tick } from './core.js';

export const LIMITS = { P: 0.5, V: 0.8, I: 0.75, Vtant: 0.5 };

/** Parçanın anma sınırları: [{ q: 'P'|'V'|'I', max, get(r), limit, avg }] — avg: anma değeri ortalama akım içindir (diyotta I_F(AV)) */
function ratings(c) {
  const p = c.props;
  const out = [];
  const add = (q, max, get, limit = LIMITS[q], avg = q === 'P') => max > 0 && out.push({ q, max, get, limit, avg });
  const P = ratingOf(c) || (c.type === 'lamp' ? p.ratedPower : null);
  if (P) add('P', P, (r) => Math.abs(r.P || 0));
  if (typeof p.ratedVoltage === 'number') add('V', p.ratedVoltage, (r) => Math.abs(r.V || 0), c.type === 'tantalum' ? LIMITS.Vtant : LIMITS.V);
  if (c.type === 'diode') {
    const m = DIODE_MODELS[p.model] || DIODE_MODELS['1N4007'];
    add('I', m.imax, (r) => Math.max(0, r.I || 0), LIMITS.I, true);
    add('V', m.vrrm, (r) => Math.max(0, -(r.V || 0)));
  } else if (c.type === 'schottky') {
    add('I', 1, (r) => Math.max(0, r.I || 0), LIMITS.I, true);
    add('V', 40, (r) => Math.max(0, -(r.V || 0)));
  } else if (c.type === 'led') add('I', 0.03, (r) => Math.max(0, r.I || 0));
  else if (c.type === 'npn' || c.type === 'pnp') {
    const m = bjtModel(c);
    add('I', m.icmax, (r) => Math.abs(r.I || 0));
    add('V', m.vceo, (r) => Math.abs(r.V || 0));
  } else if (c.type === 'nmos') {
    const m = NMOS_MODELS[p.model] || NMOS_MODELS.IRLZ44N;
    add('I', m.idmax, (r) => Math.abs(r.I || 0));
    add('V', m.vds, (r) => Math.abs(r.V || 0));
  } else if (c.type === 'fuse') add('I', p.rating, (r) => Math.abs(r.I || 0));
  return out;
}

/**
 * @param o { tStop } — verilirse geçici halde tepe gerilim/akım, ORTALAMA güç ve diyot akımı; yoksa DC çalışma noktası
 * @returns {{ rows: { ref, id, name, q, value, max, ratio, limit, status: 'ok'|'warn'|'over' }[], unrated: string[], warnings }}
 */
export async function stress(src, { tStop } = {}, { onProgress, cancelled } = {}) {
  let circuit;
  let warnings = [];
  const val = new Map(); // `${id}:${q}` → değer
  const read = (res, fold) => {
    for (const c of realParts(circuit)) {
      const r = res.comp.get(c.id);
      if (r) ratings(c).forEach((k) => fold(`${c.id}:${k.q}`, k.get(r), k.avg));
    }
  };
  if (tStop > 0) {
    circuit = cloneCircuit(src);
    const sim = new Simulation(circuit);
    // anahtarlamalı kaynakta periyot başına ≈ 20 örnek: tepe akımı kaçmasın, ortalama güç kaymasın
    const N = circuit.components.some(isSwitching) ? Math.min(40000, Math.ceil(tStop / 1e-6)) : Math.min(4000, Math.max(400, Math.ceil(tStop / 1e-3)));
    const h = tStop / N;
    const step = stepper(sim, h, 1);
    let t0 = performance.now();
    for (let k = 0; k < N; k++) {
      step();
      if (sim.result) read(sim.result, (key, v, avg) => val.set(key, avg ? (val.get(key) || 0) + v / N : Math.max(val.get(key) || 0, v)));
      if (performance.now() - t0 > 30) {
        onProgress?.(k / N);
        await tick();
        if (cancelled?.()) break;
        t0 = performance.now();
      }
    }
  } else {
    const op = operatingPoint(src);
    circuit = op.circuit;
    warnings = op.warnings;
    read(op.sim.result, (key, v) => val.set(key, v));
  }
  const rows = [];
  const unrated = [];
  for (const c of realParts(circuit)) {
    const def = getPart(c.type);
    if (def.board || def.category === 'Ölçü') continue;
    const R = ratings(c);
    if (!R.length) unrated.push(c.label || c.id);
    for (const k of R) {
      const v = val.get(`${c.id}:${k.q}`);
      if (!Number.isFinite(v)) continue;
      const ratio = v / k.max;
      rows.push({ ref: c.label || c.id, id: c.id, name: def.name, q: k.q, avg: k.q === 'I' && k.avg && tStop > 0, value: v, max: k.max, ratio, limit: k.limit, status: ratio > 1 ? 'over' : ratio > k.limit ? 'warn' : 'ok' });
    }
  }
  rows.sort((a, b) => b.ratio / b.limit - a.ratio / a.limit);
  return { rows, unrated, warnings };
}
