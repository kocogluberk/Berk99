// Üniversite dersleri (Seviye 14–19) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı
// değişiklik uygulanır, görev adımlarının erken geçmediği ve çözümle geçtiği, ölçümlerin teoriye uyduğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, LEVELS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';

function open(id) {
  const l = LESSONS.find((q) => q.id === id);
  assert.ok(l, id);
  const c = l.setup();
  const sim = new Simulation(c);
  const ctx = { circuit: c, sim };
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const lab = (label) => c.components.find((x) => x.label === label);
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const ok = (i, msg) => assert.ok(l.steps[i].check(ctx), `${id} adım ${i + 1} ${msg || ''}`);
  const not = (i) => assert.ok(!l.steps[i].check(ctx), `${id} adım ${i + 1} erken geçti`);
  const ans = (i) => (typeof l.steps[i].answer === 'function' ? l.steps[i].answer(ctx) : l.steps[i].answer);
  run(0.1);
  return { l, c, sim, ctx, run, find, lab, set, ok, not, ans };
}
const near = (a, b, rel, m = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * rel, 1e-9), `${m} ${a} ≉ ${b}`);

test('üniversite seviyeleri ayrı bölümde ve her birinde 5 ders', () => {
  const uni = LEVELS.filter((v) => v.track === 'uni');
  assert.ok(uni.length >= 1);
  for (const lv of uni) assert.equal(LESSONS.filter((l) => l.level === lv.n).length, 5, `seviye ${lv.n}`);
});

test('14.1 düğüm gerilimleri', () => {
  const t = open('l14-dugum');
  near(t.ans(2), t.ans(1), 0.01, 'ölçüm = hesap');
  t.not(4);
  t.set(t.lab('R2'), { resistance: 885 });
  t.run(0.1);
  t.ok(4);
});

test('14.2 çevre akımları', () => {
  const t = open('l14-cevre');
  near(t.ans(1), t.ans(0), 0.01, 'A1 = I1');
  near(t.ans(2), 2.619, 0.01);
  t.not(4);
  t.set(t.lab('V2'), { voltage: 11 });
  t.run(0.1);
  t.ok(4);
});

test('14.3 süperpozisyon', () => {
  const t = open('l14-superpozisyon');
  near(t.ans(0), 6, 0.01, 'toplam');
  t.not(1);
  t.set(t.lab('V2'), { voltage: 0 });
  t.run(0.1);
  t.ok(1);
  near(t.ans(2), 4.8, 0.01, 'yalnız V1');
  t.set(t.lab('V1'), { voltage: 0 });
  t.set(t.lab('V2'), { voltage: 6 });
  t.run(0.1);
  t.ok(3);
  near(t.ans(2), 1.2, 0.01, 'yalnız V2');
  near(t.ans(4), 6, 0.001);
});

test('14.4 Thevenin', () => {
  const t = open('l14-thevenin');
  const voc = t.ans(0);
  near(voc, 8.163, 0.01, 'Voc');
  t.not(1);
  t.set(t.find('switch'), { closed: true });
  t.run(0.1);
  t.ok(1);
  near(voc / (t.ans(2) / 1000) / 1000, t.ans(3), 0.03, 'Rth = Voc / Isc');
});

test('14.5 maksimum güç', () => {
  const t = open('l14-maxguc');
  near(t.ans(0), 14.78, 0.01);
  t.not(2);
  t.set(t.lab('R_L (yük)'), { resistance: 1000 });
  t.run(0.1);
  t.ok(2);
});
