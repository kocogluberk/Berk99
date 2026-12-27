// Mühendislik analizleri için ortak çekirdek (DOM yok). Bütün analizler devrenin bir KOPYASI üzerinde çalışır;
// sahnedeki devreye ve süren simülasyona dokunulmaz.
import { Circuit } from '../circuit.js';
import { Simulation } from '../sim/simulation.js';
import { termKey, FLOAT } from '../sim/solver.js';
import { getPart } from '../parts/index.js';
import { schematicNetlist } from '../schematic/layout.js';

export const SKIP = new Set(['breadboard', 'perfboard', 'stripboard', 'pcbkit', 'junction', 'note', 'ground']);
const AC_TYPES = new Set(['funcgen', 'acsource']);

/** Devrenin bağımsız kopyası (json ya da Circuit) */
export function cloneCircuit(src) {
  const json = typeof src?.toJSON === 'function' ? src.toJSON() : src;
  return Circuit.fromJSON(JSON.parse(JSON.stringify(json)));
}

/** Analizde anlamlı parçalar */
export const realParts = (circuit) => circuit.components.filter((c) => !SKIP.has(c.type) && !getPart(c.type).breadboard);

/** Adımı anahtarlama anına kilitleyen parça (anahtarlamalı güç kaynağı denetleyicisi, ayrıntılı benzetim) */
export const isSwitching = (c) => {
  const def = getPart(c.type);
  return !!def.nextStep && (!def.switching || def.switching(c));
};

/** Küçük sinyal kaynağı olabilecek parçalar */
export const isSource = (c) => AC_TYPES.has(c.type) || !!getPart(c.type).source;

/**
 * Ölçülebilir büyüklükler. Düğüm gerilimleri şemadaki ağ adlarıyla: V(N1); parçalar: V(R1), I(R1), P(R1).
 * @returns {{ id, label, unit, kind: 'N'|'V'|'I'|'P', comp, t? }[]}
 */
export function outputs(circuit) {
  const out = [];
  for (const n of schematicNetlist(circuit).nets) {
    if (n.name === 'GND' || n.pins.length < 2) continue;
    const p = n.pins[0];
    out.push({ id: `N:${n.name}`, label: `V(${n.name})`, unit: 'V', kind: 'N', comp: p.id, t: p.t });
  }
  for (const c of realParts(circuit)) {
    if (getPart(c.type).board) continue;
    const L = c.label || c.id;
    out.push({ id: `V:${c.id}`, label: `V(${L})`, unit: 'V', kind: 'V', comp: c.id });
    if (getPart(c.type).category === 'Ölçü') continue;
    out.push({ id: `I:${c.id}`, label: `I(${L})`, unit: 'A', kind: 'I', comp: c.id });
    out.push({ id: `P:${c.id}`, label: `P(${L})`, unit: 'W', kind: 'P', comp: c.id });
  }
  return out;
}

/** Büyüklüğün işaretli değeri (yoksa null) */
export function readOut(o, sim) {
  if (o.kind === 'N') return nodeV(sim, o.comp, o.t);
  const r = sim.result?.comp.get(o.comp);
  if (!r) return null;
  const v = o.kind === 'V' ? r.V : o.kind === 'I' ? r.I : (r.P ?? Math.abs(r.V * r.I));
  return Number.isFinite(v) ? v : null;
}

function nodeV(sim, id, t) {
  const n = sim.net.nodeOfKey(termKey(id, t));
  return n === FLOAT ? null : n >= 0 ? sim.x[n] : 0;
}

export class AnalysisError extends Error {}

/**
 * DC çalışma noktası: kondansatörler açık devre, bobinler kısa devre, AC kaynaklar DC bileşenlerinde.
 * @returns {{ circuit, sim, warnings: string[] }}
 */
export function operatingPoint(src) {
  const circuit = cloneCircuit(src);
  const warnings = [];
  for (const c of circuit.components) {
    if (c.type === 'funcgen') {
      c.props.amplitude = 0;
      c.props.waveform = 'sine';
    } else if (c.type === 'acsource') c.props.vrms = 0;
    if (isSwitching(c)) warnings.push(`${c.label}: anahtarlamalı denetleyici; DC çalışma noktasında anahtarlama başlamaz. Çıkış gerilimi için Geçici hal analizini kullan.`);
    if (getPart(c.type).board && c.props.running) warnings.push(`${c.label}: kart programı çalıştırılmaz; pinler kart enerjilendiği andaki durumdadır.`);
  }
  const sim = new Simulation(circuit);
  const events = [];
  let r;
  // mantık/koruma durumları (555, regülatör…) oturana kadar birkaç kez
  for (let k = 0; k < 4; k++) {
    r = sim._solve(null, true);
    events.push(...(r.events || []));
    if (!r.ok) break;
  }
  if (!sim.x) throw new AnalysisError(r.warnings?.[0] || 'Devre çözülemedi.');
  if (r.converged === false) warnings.push('Çalışma noktası tam yakınsamadı; sonuçlar yaklaşıktır.');
  warnings.push(...new Set(events));
  return { circuit, sim, warnings };
}

/** Çalışma noktası tabloları: düğümler ve parçalar */
export function opTable(src) {
  const { circuit, sim, warnings } = operatingPoint(src);
  const outs = outputs(circuit);
  const nodes = outs.filter((o) => o.kind === 'N').map((o) => ({ name: o.label, v: readOut(o, sim) }));
  const parts = [];
  for (const c of realParts(circuit)) {
    const def = getPart(c.type);
    if (def.board || def.category === 'Ölçü') continue;
    const r = sim.result.comp.get(c.id) || {};
    // çok uçlu parçada akım/güç bildirilmiyorsa 0 değil, bilinmiyor demektir
    const none = !r.I && !r.P && def.terminals?.length > 3;
    parts.push({ id: c.id, ref: c.label || c.id, name: def.name, V: r.V, I: none ? null : r.I, P: none ? null : r.P, region: r.region });
  }
  return { nodes, parts, warnings };
}

/**
 * Çözümleme adımlayıcısı: gerçek zaman bütçesi ve adım sınırı olmadan tam dt ilerler. İç adım, kayıt adımının en çok
 * 1/div'i ve en hızlı kaynağın periyodunun 1/80'idir (geri Euler hatası küçük kalsın).
 */
export function stepper(sim, dt, div = 4) {
  sim.timeBudget = Infinity;
  if (sim.circuit.components.some(isSwitching)) div = 1; // iç adımı entegreler belirler
  const fmax = Math.max(0, ...sim.circuit.components.map((p) => getPart(p.type).maxFreq?.(p) || 0));
  const m = Math.max(1, Math.ceil(dt / Math.min(dt / div, 0.5e-3, fmax ? 1 / (80 * fmax) : Infinity) - 1e-9));
  sim.h = dt / m;
  return (each) => {
    let r;
    for (let i = 0; i < m; i++) {
      r = sim.advance(sim.h);
      each?.(r);
    }
    return r;
  };
}

export const fromDb = (d) => 10 ** (d / 20);
export const db = (v) => 20 * Math.log10(Math.max(v, 1e-30));
export const tick = () => new Promise((r) => setTimeout(r, 0));
