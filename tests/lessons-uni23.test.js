// Seviye 23 (Lineer Sistem Teorisi) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı değişiklik
// uygulanır; görev adımlarının erken geçmediği ve çözümle geçtiği, ölçümlerin el hesabına uyduğu doğrulanır.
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

test('seviye 23: 5 ders, her derste el hesabı + ölçüm + görev', () => {
  const ls = LESSONS.filter((l) => l.level === 23);
  assert.equal(ls.length, 5);
  for (const l of ls) {
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.steps.some((s) => s.kind === 'calc'), `${l.id} calc`);
    assert.ok(l.steps.some((s) => s.kind === 'measure'), `${l.id} measure`);
    assert.ok(l.steps.some((s) => !s.kind && s.check), `${l.id} görev`);
  }
});

test('23.1 dürtü cevabı: tepe ≈ alan/τ, ölçekleme ve alan sınaması', () => {
  const t = open('l23-lti');
  near(t.ans(0), 105, 0.001, 'τ');
  near(t.ans(1), 47.62, 0.001, 'eğim');
  t.not(4);
  t.not(5);
  t.run(2.2);
  const pk = t.ans(3);
  near(pk, 5 * (1 - Math.exp(-0.01 / 0.105)), 0.03, 'tepe = tam değer');
  near(pk, t.ans(2), 0.08, 'tepe ≈ dürtü yaklaşımı');
  t.not(4);
  t.not(5);
  const g = t.find('funcgen');
  t.set(g, { amplitude: 5, offset: 5 });
  t.run(2.2);
  t.ok(4, 'ölçekleme');
  near(t.ans(3), 2 * pk, 0.01, 'çıkış tam 2 katı');
  t.not(5);
  t.set(g, { amplitude: 1.25, offset: 1.25, duty: 2 });
  t.run(2.2);
  t.ok(5, 'eşit alan');
  near(t.ans(3), pk, 0.08, 'aynı alan → yakın tepe');
});

test('23.2 Fourier: temel bileşen 4/π ve 8/π², çift harmonik yok', () => {
  const t = open('l23-fourier');
  t.run(0.4);
  const vs = t.ans(1);
  near(vs, t.ans(0), 0.03, 'sinüs V_R = hesap');
  near(t.ans(2), 6.366, 0.001, '4A/π');
  t.not(3);
  t.not(5);
  t.not(6);
  const g = t.find('funcgen');
  t.set(g, { waveform: 'square' });
  t.run(0.4);
  t.ok(3, 'kare');
  near(t.ans(4) / vs, 4 / Math.PI, 0.02, 'kare / sinüs = 4/π');
  t.not(5);
  t.not(6);
  t.set(g, { waveform: 'triangle' });
  t.run(0.4);
  t.ok(5, 'üçgen');
  near(t.ans(4) / vs, 8 / Math.PI ** 2, 0.02, 'üçgen / sinüs = 8/π²');
  t.not(6);
  t.set(g, { waveform: 'square', freq: 251.6 });
  t.run(0.4);
  t.ok(6, 'f₀/2: çift harmonik yok');
  // %25 görev oranında 2. harmonik ortaya çıkar (sınav sorusundaki iddia)
  t.set(g, { duty: 25 });
  t.run(0.4);
  assert.ok(t.ans(4) > 0.3, `%25 karede 2. harmonik ${t.ans(4)}`);
});

test('23.3 Bode: düzlük −20 dB, kutupta −3 dB, en büyük faz gecikmesi', () => {
  const t = open('l23-bode');
  near(t.ans(0), 15.915, 0.001, 'f_p');
  near(t.ans(1), 159.15, 0.001, 'f_z');
  t.run(0.3);
  near(t.ans(2), 0.1, 0.03, '1 kHz kazancı ≈ R2/(R1+R2)');
  t.not(3);
  t.not(4);
  t.not(6);
  const g = t.find('funcgen');
  t.set(g, { freq: 15.9 });
  t.run(0.8);
  t.ok(3, 'kutup');
  near(t.ans(2), Math.SQRT1_2, 0.03, '−3 dB');
  t.not(4);
  t.set(g, { freq: 50.3 });
  t.run(0.8);
  t.ok(4, 'f_m');
  near(t.ans(5), 54.9, 0.02, 'φ_max');
  t.not(6);
  t.set(t.lab('R2'), { resistance: 9000 });
  t.run(0.5);
  t.not(6); // frekans hâlâ 50 Hz
  t.set(g, { freq: 1000 });
  t.run(0.4);
  t.ok(6, '−6 dB');
  near(t.ans(2), 0.5, 0.03, 'yeni düzlük');
});

test('23.4 ikinci derece: |H(jω₀)| = Q, aşım = M_p, Butterworth', () => {
  const t = open('l23-ikinci');
  near(t.ans(0), 0.253, 0.002, 'ζ');
  t.run(1.5);
  near(t.ans(2), t.ans(1), 0.03, 'v_C tepe-tepe = 5·Q');
  t.not(3);
  t.not(6);
  const g = t.find('funcgen');
  t.set(g, { waveform: 'square', freq: 5 });
  t.run(1.5);
  t.ok(3, 'adım cevabı');
  near(t.ans(4), 44, 0.01, 'M_p %');
  near(t.ans(5), 5 * (1 + t.ans(4) / 100), 0.02, 'ilk tepe = 5(1 + M_p)');
  t.not(6);
  t.set(t.lab('R'), { resistance: 390 });
  t.run(1.5);
  t.ok(6, 'ζ ≈ 0,707');
  near(t.ans(5), 5 * 1.043, 0.02, 'Butterworth aşımı ≈ %4,3');
});

test('23.5 örnekleme: 90 Hz, f_s = 100 Hz’de 10 Hz görünür; f_s artınca düzelir', () => {
  const t = open('l23-ornekleme');
  t.run(2.5);
  near(t.ans(1), 10, 0.1, '10 Hz doğru ölçülür');
  t.not(3);
  t.not(5);
  const g = t.find('funcgen');
  t.set(g, { freq: 60 });
  t.run(3);
  near(t.ans(1), 40, 0.05, '60 Hz → 40 Hz (tahmin sorusu)');
  t.not(3);
  t.set(g, { freq: 90 });
  t.run(3);
  t.ok(3, 'örtüşme');
  near(t.ans(1), 10, 0.1, '90 Hz → 10 Hz');
  t.not(5);
  const b = t.find('uno');
  b.props.code = t.l.steps[5].solution;
  t.sim.changed();
  t.run(3);
  t.ok(5, 'f_s = 500 Hz');
  near(t.ans(1), 90, 0.03, '90 Hz doğru');
  // Ts = 5 ms (f_s = 200 Hz) de yeterli
  b.props.code = b.props.code.replace(/Ts = 2;/, 'Ts = 5;');
  t.sim.changed();
  t.run(3);
  t.ok(5, 'f_s = 200 Hz');
});
