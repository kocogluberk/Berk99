// Kart üzerindeki eklemleri yöneten DOM'suz yardımcılar: hangi delikte bacak var, ısıtma adımı, soğuma,
// değerlendirme, özet ve ders/görev/testler için "kusursuz lehimle" ve "şu kusuru uygula" kısayolları.
import { getPart } from '../parts/index.js';
import { protoLayout } from '../parts/protoboard.js';
import { makeJoint, stepJoint, gradeJoint, runSequence, GOOD_SEQ, HEAT_LIMITS, ALLOYS, AMBIENT, QUALITY } from './joint.js';

export const isSolderable = (c) => !!c && !!getPart(c.type).solderable;
export const boardKind = (c) => protoLayout(c).kind;

const pk = (x, z) => `${Math.round(x * 100)},${Math.round(z * 100)}`;

/** Kartın deliklerinde ne var: Map(delik -> [{ kind:'leg'|'wire', id, t }]) */
export function occupants(circuit, board) {
  const terms = circuit.terminalsOf(board);
  const byPos = new Map(terms.map((p, i) => [pk(p.x, p.z), i]));
  const out = new Map();
  const push = (h, o) => {
    if (!out.has(h)) out.set(h, []);
    out.get(h).push(o);
  };
  for (const c of circuit.components) {
    if (c.id === board.id || getPart(c.type).breadboard) continue;
    circuit.terminalsOf(c).forEach((p, t) => {
      const h = byPos.get(pk(p.x, p.z));
      if (h !== undefined) push(h, { kind: 'leg', id: c.id, t });
    });
  }
  for (const w of circuit.wires) for (const e of [w.a, w.b]) if (e.id === board.id) push(e.t, { kind: 'wire', id: w.id, t: e.t });
  return out;
}

/** Komşu (4 yön) delikler */
export function neighborsOf(board, hole) {
  const L = protoLayout(board);
  const { row, col } = L.terms[hole];
  const out = [];
  for (const [dc, dr] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const c = col + dc;
    const r = row + dr;
    if (c >= 0 && r >= 0 && c < L.cols && r < L.rows) out.push(L.idx(c, r));
  }
  return out;
}

/** Aynı bakır şeritte / izde olan komşuya köprü zararsızdır (zaten bağlı) */
function sameCopper(board, a, b) {
  const L = protoLayout(board);
  if (L.kind === 'strip') {
    const ta = L.terms[a];
    const tb = L.terms[b];
    if (ta.row !== tb.row) return false;
    const cuts = new Set(board.props.cuts || []);
    for (let col = Math.min(ta.col, tb.col); col <= Math.max(ta.col, tb.col); col++) if (cuts.has(L.idx(col, ta.row))) return false;
    return true;
  }
  if (L.kind === 'pcb') return L.nets.some((g) => g.includes(a) && g.includes(b));
  return false;
}

function joints(board) {
  if (!board.props.joints) board.props.joints = {};
  return board.props.joints;
}

export function getJoint(board, hole, legPresent = true) {
  const js = joints(board);
  if (!js[hole]) js[hole] = makeJoint(legPresent);
  return js[hole];
}

/** Eklemi değerlendir ve sonucu ekleme yaz (q, to) */
export function regrade(board, hole) {
  const j = board.props.joints?.[hole];
  if (!j) return null;
  const nb = neighborsOf(board, hole).map((h) => ({ hole: h, v: board.props.joints[h]?.v || 0 }));
  const g = gradeJoint(j, nb);
  j.q = g.q;
  if (g.q === 'bridge') {
    j.to = g.bridgeTo;
    g.harmless = sameCopper(board, hole, g.bridgeTo);
  } else delete j.to;
  return g;
}

/**
 * Havyanın bir delikteki etkisi (bir zaman adımı).
 * opts: { tip, contact, feed, alloy, tipSize } · dönüş: { j, grade, damaged: [compId] }
 */
export function heatHole(circuit, board, hole, opts, dt) {
  const occ = occupants(circuit, board).get(hole) || [];
  const j = getJoint(board, hole, occ.length > 0);
  j.leg = occ.length > 0;
  stepJoint(j, { ...opts, board: boardKind(board) }, dt);
  const grade = regrade(board, hole);
  // komşudaki eklemin köprü durumu da değişebilir
  for (const h of neighborsOf(board, hole)) if (board.props.joints[h]) regrade(board, h);
  const damaged = [];
  for (const o of occ) {
    if (o.kind !== 'leg') continue;
    const c = circuit.getComponent(o.id);
    const lim = HEAT_LIMITS[c.type];
    if (lim && j.legDose > lim && !c.props.burned && 'burned' in c.props) {
      c.props.burned = true;
      damaged.push(c.id);
    }
  }
  return { j, grade, damaged };
}

/** Havyanın değmediği eklemler oda sıcaklığına soğur. Değişen var mı? */
export function coolBoard(board, dt, except = -1) {
  let any = false;
  for (const [h, j] of Object.entries(board.props.joints || {})) {
    if (+h === except || (j.Tp < AMBIENT + 1 && j.Tl < AMBIENT + 1)) continue;
    stepJoint(j, { contact: false }, dt);
    any = true;
  }
  return any;
}

/** Eriyik mi (pompa / fitil için) */
export const isMolten = (j, alloy = 'sn63') => !!j && Math.max(j.Tp, j.Tl) >= ALLOYS[alloy].melt;

/** Kart özeti: { total, good, cold, little, much, bridge, burnt, none, unsoldered } — dolu deliklere göre */
export function boardSummary(circuit, board) {
  const occ = occupants(circuit, board);
  const s = { total: 0, good: 0, cold: 0, little: 0, much: 0, bridge: 0, burnt: 0, none: 0, harmlessBridge: 0 };
  const holes = new Set([...occ.keys(), ...Object.keys(board.props.joints || {}).map(Number)]);
  for (const h of holes) {
    const j = board.props.joints?.[h];
    if (!occ.has(h) && (!j || j.v < 0.05)) continue;
    s.total++;
    const g = j ? regrade(board, h) : { q: 'none' };
    if (g.q === 'bridge' && g.harmless) s.harmlessBridge++;
    s[g.q]++;
  }
  s.ok = s.good + s.little + s.much + s.harmlessBridge;
  s.problems = s.cold + s.none + s.burnt + (s.bridge - s.harmlessBridge);
  return s;
}

export function summaryText(s) {
  const parts = [`${s.total} eklem`];
  for (const q of ['good', 'little', 'much', 'cold', 'bridge', 'burnt', 'none']) if (s[q]) parts.push(`${s[q]} ${QUALITY[q].label.toLocaleLowerCase('tr')}`);
  return parts.join(' · ');
}

/** Dolu (ya da verilen) delikleri doğru teknikle lehimle — ders kurulumları, görev çözümleri ve testler için */
export function solderPerfect(circuit, board, holes = null) {
  const list = holes || [...occupants(circuit, board).keys()];
  for (const h of list) {
    const j = getJoint(board, h, true);
    Object.assign(j, makeJoint(j.leg), { leg: j.leg });
    runSequence(j, { tip: 330, board: boardKind(board) }, GOOD_SEQ);
  }
  for (const h of list) regrade(board, h);
  return board;
}

/** Bir eklemi doğrudan belirli bir kusurla oluştur (arızalı kart projeleri ve testler) */
export function applyGrade(board, hole, q, to) {
  const js = joints(board);
  const base = { ...makeJoint(true), Tp: AMBIENT, Tl: AMBIENT };
  const S = {
    good: { v: 1, wet: 1 },
    little: { v: 0.3, wet: 1 },
    much: { v: 2, wet: 1 },
    bridge: { v: 2.8, wet: 1 },
    cold: { v: 0.9, wet: 0.1, ox: 0.4 },
    burnt: { v: 0.8, wet: 1, lifted: true, dose: 9 },
    none: { v: 0 },
  }[q];
  js[hole] = { ...base, ...S, q };
  if (q === 'bridge') {
    const n = to ?? neighborsOf(board, hole)[0];
    js[hole].to = n;
    if (!js[n] || js[n].v < 0.3) js[n] = { ...base, v: 1, wet: 1, q: 'good' };
  }
  return js[hole];
}

/** Eklemi tamamen temizle (pompa + fitil sonrası) */
export function clearJoint(board, hole) {
  if (board.props.joints) delete board.props.joints[hole];
}

/** Parçanın bacaklarından herhangi biri lehimli mi (sökmeden taşınamaz) */
export function solderedLegs(circuit, comp) {
  const out = [];
  for (const b of circuit.components) {
    if (!isSolderable(b) || b.id === comp.id) continue;
    const occ = occupants(circuit, b);
    for (const [h, list] of occ) {
      const j = b.props.joints?.[h];
      if (j && j.v >= 0.05 && !j.lifted && list.some((o) => o.kind === 'leg' && o.id === comp.id)) out.push({ board: b.id, hole: h });
    }
  }
  return out;
}
