// Rehberli kurulum: her hazır projenin her adımı tamamlanabilir; sonunda devre hedefle elektriksel olarak aynı olur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Guide } from '../src/ui/guide.js';
import { PRESETS } from '../src/presets.js';
import { Simulation } from '../src/sim/simulation.js';

function harness() {
  let circuit = null;
  let sim = null;
  const toasts = [];
  const g = new Guide({
    view: { setGuide: () => {} },
    loadCircuit: (c) => {
      circuit = c;
      sim = new Simulation(c);
    },
    getCtx: () => ({ circuit, sim }),
    render: () => {},
    toast: (m) => toasts.push(m),
    changed: () => sim.changed(),
  });
  return { g, ctx: () => ({ circuit, sim }), toasts };
}

/** Bir devrenin bağlantı imzası: her parça ucunun hangi uçlarla aynı ağda olduğu (etiket bağımsız) */
function signature(c, idOf) {
  const sim = new Simulation(c);
  sim.ensureNet();
  const groups = new Map();
  for (const comp of c.components) {
    if (comp.type === 'note' || comp.type === 'breadboard') continue;
    const n = c.terminalsOf(comp).length;
    for (let t = 0; t < n; t++) {
      const net = sim.netOfTerm(comp, t);
      if (net == null || net < -1) continue;
      if (!groups.has(net)) groups.set(net, []);
      groups.get(net).push(`${idOf(comp)}:${t}`);
    }
  }
  return [...groups.values()].map((g) => g.sort().join(',')).filter((s) => s.includes(',')).sort();
}

for (const p of PRESETS.filter((q) => q.build)) {
  test(`rehberli kurulum: ${p.name}`, () => {
    const h = harness();
    h.g.start(p.name, p.build);
    assert.ok(h.g.steps.length > 0 || h.g.target.components.every((c) => ['breadboard', 'battery', 'dcsupply', 'note'].includes(c.type)));
    // başlangıçta ilk adım tamamlanmış sayılmamalı
    h.g.check();
    let guard = 0;
    while (h.g.step && guard++ < 500) h.g.doStep();
    assert.equal(h.g.step, null, 'tüm adımlar bitmeli');
    const target = h.g.target;
    const inv = new Map([...h.g.map].map(([t, u]) => [u, t]));
    const a = signature(target, (c) => c.id);
    const b = signature(h.ctx().circuit, (c) => inv.get(c.id) || c.id);
    assert.deepEqual(b, a);
  });
}

test('rehberli kurulum: kullanıcı parçayı hedefe koyarsa adım kendiliğinden geçer, ters koyarsa uyarı', () => {
  const h = harness();
  const p = PRESETS.find((q) => q.name === 'LED + direnç');
  h.g.start(p.name, p.build);
  const s = h.g.step;
  assert.equal(s.kind, 'part');
  const { circuit } = h.ctx();
  const polar = !['resistor', 'capacitor', 'switch'].includes(s.comp.type);
  const wrong = circuit.addComponent(s.comp.type, {}, { ...s.comp.pos }, (s.comp.rot + 2) % 4);
  h.ctx().sim.changed();
  h.g.check();
  if (polar) {
    assert.equal(h.g.i, 0);
    assert.ok(h.toasts.some((m) => /yönü ters/.test(m)));
  }
  circuit.removeComponent(wrong.id);
  circuit.addComponent(s.comp.type, {}, { x: s.comp.pos.x + 0.2, z: s.comp.pos.z }, s.comp.rot);
  h.ctx().sim.changed();
  h.g.check();
  assert.ok(h.g.i >= 1, 'doğru yerleştirme adımı geçmeli');
});
