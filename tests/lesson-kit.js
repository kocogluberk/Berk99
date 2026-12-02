// Ders çözüm testleri için ortak yardımcı: dersi kur, adımları uygula, kontrolleri doğrula.
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

export function openLesson(id) {
  const l = LESSONS.find((q) => q.id === id);
  assert.ok(l, id);
  const c = l.setup();
  const sim = new Simulation(c);
  const ctx = { circuit: c, sim };
  const boards = () => c.components.filter((k) => getPart(k.type).board);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const find = (type, i = 0) => c.components.filter((k) => k.type === type)[i];
  const set = (type, props, i = 0) => {
    Object.assign(find(type, i).props, props);
    sim.changed();
  };
  const load = (code, i = 0) => {
    const b = boards()[i];
    b.props.code = code;
    const st = sim.states.get(b.id);
    if (st) {
      st.rt = null;
      st.serial = [];
      st.error = null;
    }
    sim.changed();
  };
  const step = (i) => l.steps[i];
  const why = () => {
    const b = boards()[0];
    const st = b && sim.states.get(b.id);
    return st ? `${st.error ? `HATA: ${st.error.message} ` : ''}son: ${(st.serial || []).slice(-3).join(' | ')}` : '';
  };
  const ok = (i, msg = '') => assert.ok(step(i).check(ctx), `${id} adım ${i + 1} ${msg} ${why()}`);
  const not = (i, msg = '') => assert.ok(!step(i).check(ctx), `${id} adım ${i + 1} erken geçti ${msg}`);
  const ans = (i) => (typeof step(i).answer === 'function' ? step(i).answer(ctx) : step(i).answer);
  const solve = (i, secs = 2.5) => {
    load(step(i).solution);
    run(secs);
  };
  /** Kodlu adımların çözümü dersin diğer kodlu adımlarıyla tutarlı mı (derleme hatası yok) */
  run(0.3);
  return { l, c, sim, ctx, run, find, set, load, ok, not, ans, solve, step };
}

export const near = (a, b, tol, m = '') => assert.ok(a != null && Math.abs(a - b) <= tol, `${m} ${a} ≉ ${b}`);
