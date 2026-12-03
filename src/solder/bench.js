// Lehim kartı kurulum yardımcıları (projeler, dersler, görevler ve testler için).
import { Circuit } from '../circuit.js';
import { Bench } from '../presets.js';
import { protoLayout } from '../parts/protoboard.js';
import { solderPerfect, applyGrade } from './board.js';

/** Kart ekleyip Bench döndürür: type 'perfboard' | 'stripboard' | 'pcbkit' */
export function protoBench(type = 'perfboard', props = {}, pos = { x: 0, z: 0 }, circuit = null) {
  const c = circuit || new Circuit();
  const board = c.addComponent(type, props, pos);
  return Bench.onBoard(c, board);
}

/** PCB kitinin parçalarını yerlerine (lehimsiz) yerleştirir: { REF: comp } */
export function placeKit(bench) {
  const L = protoLayout(bench.bb);
  const out = {};
  for (const fp of L.kit.footprints) {
    out[fp.ref] = bench.c.addComponent(fp.type, { ...fp.props }, { x: bench.bb.pos.x + fp.pos.x, z: bench.bb.pos.z + fp.pos.z }, fp.rot || 0);
  }
  return out;
}

/** Kit pedinin (+ / −) delik referansı */
export function kitPad(bench, name) {
  const L = protoLayout(bench.bb);
  const p = L.kit.pads.find((q) => q.name === name);
  return { id: bench.bb.id, t: p.hole };
}

export { solderPerfect, applyGrade };
