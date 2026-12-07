// Seviye 24 (Elektromanyetik alan ve dalga teorisi) çözüm testleri: başlangıç devresi kurulur, öğrencinin
// yapacağı değişiklik uygulanır; görevlerin erken geçmediği, çözümle geçtiği ve ölçümlerin el hesabına uyduğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { riseInfo } from '../src/lessons/l24.js';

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

test('seviye 24: 5 ders, biçim', () => {
  const ls = LESSONS.filter((l) => l.level === 24);
  assert.equal(ls.length, 5);
  for (const l of ls) {
    assert.ok(l.id.startsWith('l24-'), l.id);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.steps.some((s) => s.kind === 'calc') && l.steps.some((s) => s.kind === 'measure') && l.steps.some((s) => s.check), `${l.id} adım türleri`);
  }
});

test('24.1 Gauss yasası ve kapasitans: yük paylaşımı', () => {
  const t = open('l24-gauss');
  near(t.ans(0), 885.4, 0.005, 'C = ε₀A/d');
  t.run(1);
  near(t.ans(2), 10, 0.005, 'C1 kaynak gerilimine dolar');
  near(t.ans(1), 100e-6 * t.ans(2) * 1000, 0.005, 'Q = C·V');
  t.not(4);
  t.not(6);
  t.set(t.lab('S'), { toB: true });
  t.run(1);
  t.ok(4);
  // yük korunumu: C1·10 V = (C1 + C2)·V_son
  near(t.ans(2), 5, 0.01, 'V_son = C1·V/(C1 + C2)');
  // enerji: önce 5 mJ, sonra 2,5 mJ → kayıp hesabı ölçülen gerilimle uyuşur
  near(5 - 0.5 * 200e-6 * t.ans(2) ** 2 * 1000, t.ans(5), 0.03, 'enerji kaybı');
  t.not(6);
  // C2’yi boşaltmadan değiştirmek yetmez
  t.set(t.lab('C2'), { capacitance: 300 });
  t.run(0.5);
  t.not(6);
  t.sim.reset();
  t.set(t.lab('S'), { toB: false });
  t.run(1);
  t.not(6);
  t.set(t.lab('S'), { toB: true });
  t.run(1);
  t.ok(6);
  near(t.ans(2), 2.5, 0.01, '1 mC / 400 µF');
});

test('24.2 Ampère yasası ve endüktans: τ = L/R ölçümü', () => {
  const t = open('l24-ampere');
  near(t.ans(0), 2, 0.01, 'solenoid ≈ 2 H');
  t.run(1);
  const r = riseInfo(t.ctx, t.find('scope'));
  assert.ok(r, 'osiloskop kaydında yükselen kenar bulunmalı');
  near(t.ans(2), t.ans(1), 0.05, 'ölçülen τ = L/R');
  near(t.ans(2) * 1e-3 * 160, 2, 0.05, 'L = τ·R');
  near(t.ans(3), 3.125, 0.01, 'v_R son değer');
  // enerji ve B hesapları ölçülen akımla uyuşur
  const i = t.ans(3) / 100;
  near(0.5 * 2 * i * i * 1000, t.ans(4), 0.02, '½LI²');
  near(((4e-7 * Math.PI * 400 * 1000 * i) / 0.1) * 1000, t.ans(5), 0.02, 'B = μNI/l');
  t.not(6);
  t.set(t.lab('L'), { inductance: 500 });
  t.run(1);
  t.ok(6);
  near(t.ans(2), 3.125, 0.15, 'yeni τ ≈ 3,1 ms');
  // yanlış değer (L yarıya) geçmez
  t.set(t.lab('L'), { inductance: 1000 });
  t.run(1);
  t.not(6);
});

test('24.3 Faraday yasası: DC’de çıkış yok, AC’de n·V', () => {
  const t = open('l24-faraday');
  // pil bağlandığı anda sekonderde tek darbe (akı değişimi)
  const buf = t.sim.states.get(t.find('scope').id).buf;
  near(buf[0][1], 4.3, 0.05, 'açılış darbesi');
  t.run(1);
  near(t.ans(0), (9 / 100.5) * 1000, 0.01, 'DC akımı R_s belirler');
  assert.ok(Math.abs(t.ans(4)) < 0.01, 'DC kararlı halde sekonder 0 V');
  assert.equal(t.l.steps[1].answer, 1);
  t.not(3);
  t.not(6);
  t.set(t.lab('S'), { toB: true });
  t.run(1);
  t.ok(3);
  near(t.ans(4), t.ans(2), 0.02, 'V_s = n·V_p');
  near(t.ans(5), (12 / (4.44 * 50 * 500)) * 1e6, 1e-9, 'Φ_max');
  t.not(6);
  t.set(t.find('transformer'), { ratio: 2 });
  t.run(1);
  t.ok(6);
  near(t.ans(4), 24, 0.02, 'yükseltici');
  t.not(3);
  assert.ok(!t.lab('R_yük').props.burned && !t.lab('R_s').props.burned);
});

test('24.4 röle histerezisi, elektromıknatıs ve Hall sensörü', () => {
  const t = open('l24-lorentz');
  near(t.ans(0), 6.242, 0.005, 'V_H');
  t.not(2);
  t.not(4);
  t.not(5);
  // çekme eşiğinin hemen altı ve üstü: hesaplanan 3,15 V
  t.set(t.lab('V_bobin'), { voltage: t.ans(1) - 0.05 });
  t.run(0.3);
  t.not(2);
  t.set(t.lab('V_bobin'), { voltage: t.ans(1) + 0.05 });
  t.run(0.3);
  t.ok(2);
  near(t.ans(3), 0.3, 0.01, 'I_EM = 12/40');
  t.not(4);
  // histerezis: 2 V başta çekmiyordu, şimdi tutuyor
  t.set(t.lab('V_bobin'), { voltage: 2 });
  t.run(0.3);
  t.ok(4);
  t.ok(2);
  t.set(t.lab('Hall'), { magnet: true });
  t.run(0.3);
  t.ok(5);
  near(t.ans(6), (12 * 20 * 1000) / 10020, 0.01, 'Hall LOW seviyesi');
  // bırakma eşiğinin (1,4 V) altı: röle bırakır
  t.set(t.lab('V_bobin'), { voltage: 1.3 });
  t.run(0.3);
  t.not(2);
});

test('24.5 yer değiştirme akımı i = C·dv/dt', () => {
  const t = open('l24-maxwell');
  t.run(0.3);
  near(t.ans(1), t.ans(0), 0.02, 'ölçülen I_d = ωCV');
  near(t.ans(2), 86.4, 0.02, 'akım ≈ 90° önde');
  t.not(4);
  t.set(t.find('funcgen'), { freq: 2000 });
  t.run(0.3);
  t.ok(4);
  near(t.ans(1), 2 * t.ans(0), 0.03, 'frekans iki kat → akım iki kat');
  t.set(t.find('funcgen'), { freq: 3000 });
  t.run(0.3);
  t.not(4);
  near(t.ans(5), 12.49, 0.005, 'λ');
  near(t.ans(6), 50, 1e-9, 'Z₀');
});
