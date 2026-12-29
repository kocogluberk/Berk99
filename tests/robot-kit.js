// Robot testleri için ortak yardımcı: devreyi robot dünyasında başsız çalıştırır.
import { createWorld } from '../src/robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors } from '../src/robot/bind.js';
import { Simulation } from '../src/sim/simulation.js';

/** Devreyi pistte çalıştır. until(x) doğru olunca ya da secs dolunca durur. x = { w, sim, map, c, t, serial() } */
export function runRobot(c, track, secs, { until = (x) => x.w.done(), each, prep } = {}) {
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(track, worldOpts(map));
  if (!w.isArm) applyMotors(w, c, map);
  const board = c.components.find((k) => ['uno', 'nano', 'esp32'].includes(k.type));
  const x = { w, sim, map, c, board, t: 0, serial: () => (sim.states.get(board.id)?.serial || []).map(String) };
  prep?.(x);
  for (let k = 0; k < secs * 25; k++) {
    x.t = k / 25;
    each?.(x);
    if (until?.(x)) break;
    advanceWithRobot(sim, 1 / 25, w, c, map, { budgetMs: 1e9 });
    const err = sim.states.get(board.id)?.error;
    if (err) throw new Error(`satır ${err.line}: ${err.message}`);
  }
  x.t = w.stats.time;
  return x;
}
