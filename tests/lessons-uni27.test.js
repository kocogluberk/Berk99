// Seviye 27 (Kontrol Sistemleri) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı değişiklik uygulanır,
// görev adımlarının erken geçmediği ve çözümle geçtiği, ölçümlerin el hesabına uyduğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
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

test('seviye 27: 5 ders', () => {
  assert.equal(LESSONS.filter((l) => l.level === 27).length, 5);
});

test('27.1 geri besleme ve duyarlılık', () => {
  const t = open('l27-geribesleme');
  const vg = t.sim.result.comp.get(t.lab('v_g').id).V;
  near(vg, 1e-4, 0.01, 'giriş 0,1 mV');
  near(t.ans(0), 10001, 1e-6);
  near(t.ans(2) / 1000 / vg, t.ans(1), 0.01, 'ölçülen kazanç = A/(1+Aβ)');
  near(1 - t.ans(2) / 1000 / vg / t.ans(0), t.ans(3) / 100, 0.03, 'bağıl sapma = 1/(1+T)');
  t.not(4);
  t.set(t.lab('R_f'), { resistance: 10000 });
  t.run(0.1);
  t.ok(4);
  near(t.ans(5) / 1000 / vg, 1e5 / (1 + 1e5 / 101), 0.005, 'kazanç ≈ 100,9');
});

test('27.2 birinci derece tanılama', () => {
  const t = open('l27-birinci');
  t.run(3.2);
  near(t.ans(0), 5 * t.ans(1), 0.01, 'son değer = K·5 V');
  near(t.ans(3), t.ans(2), 0.02, 't63 = τ');
  near(t.ans(4), Math.log(9) * t.ans(2), 0.02, 't_r = 2,2τ');
  near(t.ans(5), 4 * t.ans(2), 1e-6);
  t.not(6);
  t.set(t.lab('C'), { capacitance: 39 });
  t.ok(6);
  t.run(4);
  near(t.ans(3), 20, 0.03, 'yeni τ');
  near(t.ans(0), 5 * t.ans(1), 0.01, 'K değişmedi');
});

test('27.3 kalıcı durum hatası, P ve PI', () => {
  const t = open('l27-kalici');
  t.run(1);
  near(t.ans(1), 1 - t.ans(0), 0.01, 'y = r − e_ss');
  t.not(2);
  t.not(4);
  t.set(t.lab('R_f'), { resistance: 200000 });
  t.run(1);
  t.ok(2);
  near(t.ans(1), 20 / 21, 0.005, 'K = 20');
  t.not(4);
  t.set(t.find('switch'), { closed: false });
  t.run(2);
  t.ok(4);
  near(t.ans(5), 1, 0.01, 'u = 1 V');
  near(t.ans(6), 20, 1e-6);
  // özgün kazançla (K = 4) da integral hatayı sıfırlar
  const q = open('l27-kalici');
  q.run(0.5);
  q.set(q.find('switch'), { closed: false });
  q.run(2);
  q.ok(4);
});

test('27.4 ikinci derece: sönüm ve aşım', () => {
  const t = open('l27-ikinci');
  t.not(5);
  t.run(3.2);
  near(t.ans(0), 0.5, 1e-6);
  near(t.ans(2), t.ans(1), 0.03, 'ölçülen aşım = M_p');
  near(t.ans(3), (Math.PI * 100) / Math.sqrt(3), 0.03, 't_p');
  near(t.ans(4), 375, 0.01, 'y_ss');
  t.not(5);
  t.set(t.lab('R_f'), { resistance: 70000 });
  t.run(0.3);
  t.not(5);
  t.run(3.8);
  t.ok(5);
  near(t.ans(6), Math.exp(-Math.PI / Math.sqrt(8)) * 100, 0.03, 'K = 8 aşımı');
  near(t.ans(4), 500 * (8 / 9), 0.01, 'y_ss K = 8');
});

test('27.5 kararlılık: kritik kazanç ve sürekli salınım', () => {
  const t = open('l27-kararlilik');
  t.run(0.4);
  t.not(1);
  t.set(t.find('funcgen'), { freq: 27.6 });
  t.ok(1);
  t.run(1);
  near(t.ans(2), 0.125, 0.03, '|G(jω180)| = 1/8');
  near(t.ans(3), 8, 1e-6);
  t.not(5);
  t.set(t.find('switch'), { closed: true });
  t.set(t.find('funcgen'), { amplitude: 0.1 });
  t.run(1);
  t.not(5);
  // K = 7,5: sınırın altında, salınım büyümez
  t.set(t.lab('R_f'), { resistance: 75000 });
  t.run(3);
  t.not(5);
  t.set(t.lab('R_f'), { resistance: 100000 });
  t.run(3);
  t.ok(5);
  near(t.ans(6), t.ans(0), 0.05, 'salınım frekansı ≈ f180');
  // bozucu tamamen kaldırılınca da salınım sürer (kendi kendini besler)
  t.set(t.find('funcgen'), { amplitude: 0 });
  t.run(2);
  t.ok(5, 'genlik 0');
  near(t.ans(6), t.ans(0), 0.05, 'serbest salınım frekansı');
  // kazanç sınırın altına inince söner
  t.set(t.lab('R_f'), { resistance: 60000 });
  t.run(3);
  t.not(5);
});
