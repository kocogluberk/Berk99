// Seviye 22 (Devre Teorisi ve Ölçme Laboratuvarı) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı
// değişiklik uygulanır; görev adımlarının erken geçmediği, çözümle geçtiği ve el hesaplarının ölçümle uyuştuğu doğrulanır.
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

test('seviye 22: 5 ders, her biri 5–7 adım ve 4 soruluk sınav', () => {
  const ls = LESSONS.filter((l) => l.level === 22);
  assert.equal(ls.length, 5);
  ls.forEach((l, i) => {
    assert.ok(l.title.startsWith(`22.${i + 1} `), l.title);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.steps.some((s) => s.kind === 'calc') && l.steps.some((s) => s.kind === 'measure') && l.steps.some((s) => s.check), `${l.id} adım türleri`);
  });
});

test('22.1 yükleme etkisi: voltmetre 10 MΩ, multimetre (A) 10A jakında 0,01 Ω', () => {
  const t = open('l22-yukleme');
  near(t.ans(0), 5.7143, 0.001, 'hesap');
  near(t.ans(1), t.ans(0), 0.002, 'voltmetre = hesap');
  near(t.ans(2), 4.762, 0.002, 'yükleme hatası %');
  t.not(3);
  // eşit olmayan dirençler ya da hâlâ yüksek empedans kabul edilmez
  t.set(t.lab('R1'), { resistance: 470000 });
  t.set(t.lab('R2'), { resistance: 470000 });
  t.run(0.1);
  t.not(3);
  t.set(t.lab('R1'), { resistance: 10000 });
  t.set(t.lab('R2'), { resistance: 10000 });
  t.run(0.1);
  t.ok(3);
  near(t.ans(1), 6, 0.001, 'düşük empedansta yükleme yok');
  // ampermetre 10A jakında: 1,5 V / (1,5 Ω + 0,01 Ω + 3 mΩ kablo); 400 mA sigortası atmaz
  near(t.ans(4), 0.9914, 0.002, 'multimetre akımı');
  assert.equal(t.find('multimeter').props.blown, false, 'sigorta sağlam');
  near(t.ans(6), (0.01 / 1.51) * 100, 0.001, 'araya girme hatası %');
});

test('22.2 Wheatstone köprüsü: sıfır ve sapma yöntemi aynı direnci verir', () => {
  const t = open('l22-wheatstone');
  near(t.ans(1), t.ans(0), 0.005, 'V_AB ölçüm = hesap');
  assert.ok(t.ans(1) < 0, 'V_AB başta negatif');
  t.not(2);
  t.not(3);
  t.not(6);
  t.set(t.lab('R3 (ayarlı)'), { resistance: 10000 });
  t.run(0.1);
  t.ok(2);
  t.not(3);
  t.not(6);
  t.set(t.find('ntc'), { temperature: 40 });
  t.run(0.1);
  t.ok(3);
  t.not(6);
  // sapma yöntemi: ölçülen V_AB'den R_x
  const vab = t.ans(4);
  near(vab, 1.535, 0.005, 'V_AB @ 40 °C');
  const vb = 5 - vab;
  near((10000 * vb) / (10 - vb), t.ans(5), 0.005, 'sapmadan R_x');
  // sıfır yöntemi: R3 = R_x
  t.set(t.lab('R3 (ayarlı)'), { resistance: Math.round(t.ans(5)) });
  t.run(0.1);
  t.ok(6);
  assert.ok(Math.abs(t.ans(4)) < 0.002, 'dengede V_AB ≈ 0');
  // denge kaynak geriliminden bağımsız
  t.set(t.find('dcsupply'), { voltage: 7 });
  t.run(0.1);
  t.ok(6, 'V_s değişince denge bozulmaz');
});

test('22.3 tolerans: en kötü durum köşesi ve metal film', () => {
  const t = open('l22-belirsizlik');
  near(t.ans(0), 5.25, 1e-6);
  near(t.ans(2), 5, 0.001, 'anma çıkışı');
  near(t.ans(3), 176.78, 0.001, 'RSS mV');
  near(t.ans(4), 9.375, 1e-6, 'k = 0,1 en kötü durum');
  t.not(1);
  t.not(5);
  t.set(t.lab('R1'), { resistance: 9500 });
  t.set(t.lab('R2'), { resistance: 10500 });
  t.run(0.1);
  t.ok(1);
  near(t.ans(2), t.ans(0), 0.001, 'ölçüm = en kötü durum hesabı');
  t.not(5);
  t.set(t.lab('R1'), { resistance: 10000, kind: 'metal', tolerance: 1 });
  t.set(t.lab('R2'), { resistance: 10000, kind: 'metal', tolerance: 1 });
  t.run(0.1);
  t.ok(5);
  // ortak sapma çıkışı değiştirmez (tahmin sorusu)
  t.set(t.lab('R1'), { resistance: 10200 });
  t.set(t.lab('R2'), { resistance: 10200 });
  t.run(0.1);
  near(t.ans(2), 5, 0.001, 'ortak sapma sadeleşir');
  assert.equal(t.l.steps[6].answer, 2);
});

test('22.4 osiloskop: zaman tabanı, periyot, RMS, faz ve DC kayma', () => {
  const t = open('l22-osiloskop');
  t.run(0.5);
  t.not(0);
  t.not(6);
  t.set(t.find('scope'), { timeDiv: 0.002 });
  t.run(0.3);
  t.ok(0);
  near(t.ans(1), 5, 0.01, 'periyot ms');
  near(t.ans(2), 2 * Math.SQRT2 * t.ans(3), 0.03, 'V_tt = 2√2·V_rms');
  near(t.ans(4), t.ans(3), 0.015, 'multimetre = hesap');
  near(t.ans(5), 51.63, 0.03, 'faz gecikmesi');
  t.not(6);
  // yalnız DC kayma: frekans değişirse kabul edilmez
  t.set(t.find('funcgen'), { freq: 100 });
  t.run(0.3);
  t.not(6);
  t.set(t.find('funcgen'), { freq: 200, offset: 2.1 });
  t.run(0.4);
  t.ok(6);
  near(t.ans(4), Math.hypot(2.1, t.ans(3)), 0.02, 'RMS² = DC² + AC²');
  near(t.ans(2), 2 * Math.SQRT2 * t.ans(3), 0.03, 'kayma V_tt’yi değiştirmez');
});

test('22.5 iki kapılı: −3 dB noktası, faz, 5 kHz kazancı ve yük etkisi', () => {
  const t = open('l22-ikikapili');
  t.run(0.3);
  near(t.ans(0), 1591.55, 0.001);
  assert.ok(Math.abs(t.ans(5)) < 0.15, `200 Hz kazancı ${t.ans(5)} dB`);
  t.not(1);
  t.not(4);
  t.not(6);
  t.set(t.find('funcgen'), { freq: 1592 });
  t.run(0.3);
  t.ok(1);
  near(t.ans(5), -3.01, 0.04, '−3 dB');
  near(t.ans(2), 45, 0.03, 'kesimde faz');
  t.not(4);
  t.set(t.find('funcgen'), { freq: 5000 });
  t.run(0.25);
  t.not(1);
  t.ok(4);
  assert.ok(Math.abs(t.ans(5) - t.ans(3)) <= 0.4, `5 kHz: ölçüm ${t.ans(5)} dB, hesap ${t.ans(3)} dB`);
  // yük bağlı ama hâlâ 5 kHz: geçmez
  t.set(t.find('switch'), { closed: true });
  t.run(0.25);
  t.not(6);
  t.not(4);
  t.set(t.find('funcgen'), { freq: 200 });
  t.run(0.3);
  t.ok(6);
  near(t.ans(5), -6.02, 0.03, 'yüklü geçirme bandı');
});
