// Seviye 25 (Elektrik Makineleri) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı değişiklik
// uygulanır; görev adımlarının erken geçmediği ve çözümle geçtiği, el hesaplarının ölçümle uyuştuğu doğrulanır.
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
  const rep = (comp) => sim.result.comp.get(comp.id);
  run(0.1);
  return { l, c, sim, ctx, run, find, lab, set, ok, not, ans, rep };
}
const near = (a, b, rel, m = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * rel, 1e-9), `${m} ${a} ≉ ${b}`);

test('seviye 25: 5 ders, sıralı başlıklar', () => {
  const ls = LESSONS.filter((l) => l.level === 25);
  assert.equal(ls.length, 5);
  ls.forEach((l, i) => {
    assert.ok(l.title.startsWith(`25.${i + 1} `), l.title);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
  });
});

test('25.1 trafo: boşta akım, yükte gerilim ve verim', () => {
  const t = open('l25-trafo');
  t.not(2);
  t.not(5);
  t.run(6); // mıknatıslanma akımındaki DC bileşen sönsün
  const i0 = t.ans(0) / 1000;
  near(i0, 0.0191, 0.03, 'I0');
  near(12 / (2 * Math.PI * 50 * i0), t.ans(1), 0.03, 'L_m = V/(ω·I0)');
  near(t.rep(t.lab('V₂ (RMS)')).reading.value, 6, 0.01, 'boşta V2 = n·V1');
  t.not(2);
  t.set(t.lab('Yük şalteri'), { closed: true });
  t.run(2);
  t.ok(2);
  t.not(5);
  const v2 = t.ans(3);
  near(v2, 5.647, 0.01, 'V2 (10 Ω)');
  const i1 = t.rep(t.lab('I₁ (V/1 Ω)')).reading.value;
  const i2 = v2 / 10;
  near(i1, 0.5 * i2, 0.02, 'I1 ≈ n·I2');
  const eta = ((v2 * i2) / (v2 * i2 + i1 * i1 * 0.5 + i2 * i2 * 0.2)) * 100;
  near(eta, t.ans(4), 0.005, 'verim');
  t.set(t.lab('R_yük'), { resistance: 5 });
  t.run(2);
  t.ok(5);
  near(t.ans(6), 5.333, 0.01, 'V2 (5 Ω)');
  assert.ok(!t.lab('R_yük').props.burned);
});

test('25.2 DC makine: kalkış akımı, kararlı hal ve yol verme direnci', () => {
  const t = open('l25-zitemk');
  const am = t.lab('I_a');
  const E = () => t.rep(t.lab('E (zıt EMK)')).V;
  near(t.ans(0), 2, 1e-9);
  t.not(1);
  t.not(6);
  assert.equal(t.rep(am).I, 0);
  t.set(t.lab('Şalter'), { closed: true });
  t.sim.advance(1 / 60);
  near(t.rep(am).I, t.ans(0), 0.04, 'ilk andaki akım = V/R_a');
  assert.ok(E() < 0.1, 'kalkışta E ≈ 0');
  t.not(1);
  // mekanik zaman sabiti: τ sonra E ≈ %63
  t.run(1.116 - 1 / 60);
  near(E(), 4.75 * (1 - Math.exp(-1)), 0.08, 'E(τ_m)');
  t.run(12);
  t.ok(1);
  near(t.ans(3), t.ans(2), 0.01, 'ölçülen kararlı akım = hesap');
  near(t.ans(4), 5 - (t.ans(3) / 1000) * 2.5, 0.005, 'E = V − I·R_a');
  near(t.ans(4), 4.75, 0.005);
  near(t.ans(5), 7.5, 1e-9);
  t.not(6);
  t.set(t.lab('Baypas'), { closed: false });
  t.run(25);
  t.ok(6);
  near(E(), (5 * 47.5) / 57.5, 0.01, 'R_yol devredeyken E');
  // R_yol ile yeniden yol verme: kalkış akımı 0,5 A
  t.set(t.lab('Şalter'), { closed: false });
  t.run(200);
  assert.ok(E() < 0.05, 'motor durdu');
  t.set(t.lab('Şalter'), { closed: true });
  t.sim.advance(1 / 60);
  near(t.rep(am).I, 0.5, 0.03, 'R_yol ile kalkış akımı');
  assert.ok(!t.find('supercap').props.blown);
});

test('25.3 hız–moment: yük ve gerilimle çalışma noktası', () => {
  const t = open('l25-hizmoment');
  t.run(1);
  const K = 0.05;
  near(t.ans(0), 240, 1e-9);
  near(t.ans(1), 0.5, 0.01, 'I_a (22 Ω)');
  near(K * t.ans(1) * 1000, t.ans(2), 0.01, 'T = K·I');
  near(t.ans(3), 11, 0.005, 'E');
  near(t.ans(3) / K, 240 - (2 / (K * K)) * (K * t.ans(1)), 0.005, 'ω karakteristik üzerinde');
  t.not(4);
  t.not(6);
  t.set(t.lab('R_yük'), { resistance: 10 });
  t.run(1);
  t.ok(4);
  t.not(6);
  near(t.ans(3) / K, t.ans(5), 0.005, 'ω = E/K = 200');
  t.set(t.lab('V'), { voltage: 6 });
  t.run(1);
  t.ok(6);
  near(t.ans(3) / K, 100, 0.01, 'yarı gerilimde yarı hız');
  near(t.ans(1), 0.5, 0.01, 'akım da yarıya');
  // seri dirençle aynı hız kabul edilmez (R_a değişmemeli)
  t.set(t.lab('V'), { voltage: 12 });
  t.set(t.lab('R_a'), { resistance: 14 });
  t.run(1);
  near(t.ans(3), 5, 0.01);
  t.not(6);
});

test('25.4 PWM + H-köprü: ortalama gerilim D·V_on, yön değiştirme', () => {
  const t = open('l25-pwm');
  t.run(1);
  const b = t.find('uno');
  assert.equal(t.sim.states.get(b.id).error ?? null, null);
  near(t.ans(0), 50.2, 0.001);
  near(t.ans(1), 10.345, 0.001);
  near(t.ans(2), (t.ans(0) / 100) * t.ans(1), 0.005, 'V_ort = D·V_on');
  t.not(3);
  t.not(6);
  const sol = (i) => {
    assert.ok(t.l.steps[i].solution);
    b.props.code = t.l.steps[i].solution;
    t.sim.changed();
    t.run(1);
  };
  sol(3);
  t.ok(3);
  t.not(6);
  near(t.ans(2), 7.75, 0.01, 'V_ort (hiz = 191)');
  near(t.ans(4), (t.ans(2) / 20) * 1000, 0.005, 'I_ort = V_ort/R_a');
  near(t.rep(t.lab('M')).P, t.ans(5), 0.01, 'P = D·V_on²/R');
  sol(6);
  t.ok(6);
  assert.ok(t.rep(t.lab('V_ort')).reading.value < -7.5);
  assert.deepEqual(t.sim.result.warnings, []);
});

test('25.5 BLDC + ESC: E = n/KV, I = (V_m − E)/R_m, I_pil = D·I', () => {
  const t = open('l25-bldc');
  t.run(2.5);
  const esc = t.find('esc');
  const mot = t.find('bldc');
  assert.equal(t.rep(esc).phase, 'armed');
  t.not(0);
  t.not(5);
  t.set(t.lab('Gaz'), { position: 50 });
  t.run(2);
  t.ok(0);
  t.not(5);
  const n = t.ans(1);
  const E = t.ans(2);
  const I = t.ans(3);
  near(n, 16347, 0.01, 'devir');
  near(E, n / 2450, 1e-9);
  const D = t.rep(esc).throttle;
  const Vm = 0.985 * D * t.rep(esc).V;
  near((Vm - E) / 0.052, I, 0.01, 'I = (V_m − E)/R_m');
  near(t.ans(4), D * I, 0.01, 'I_pil ≈ D·I');
  near(t.rep(esc).V * t.ans(4), Vm * I, 0.03, 'güç dengesi');
  t.set(mot, { prop: 'p6' });
  t.run(2);
  t.ok(5);
  assert.ok(t.ans(1) < n && t.ans(3) > I, 'büyük pervane: devir düşer, akım artar');
  near(t.ans(6), ((1500 - 1440) / 1500) * 100, 1e-9);
  assert.deepEqual(t.sim.result.warnings, []);
});
