// Seviye 26 (Güç Elektroniği) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı değişiklik uygulanır,
// görev adımlarının erken geçmediği ve çözümle geçtiği, el hesaplarının simülasyon ölçümüyle uyuştuğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { scopeStats } from '../src/lessons/l26.js';
import { scopeFit } from '../src/lessons/l16.js';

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
const clean = (t) => assert.ok(t.c.components.every((k) => !k.props.burned && !k.props.blown), `${t.l.id}: yanan parça var`);

test('seviye 26: 5 ders, her biri osiloskoplu ve dörder sınav sorulu', () => {
  const ls = LESSONS.filter((l) => l.level === 26);
  assert.equal(ls.length, 5);
  ls.forEach((l, i) => {
    assert.ok(l.title.startsWith(`26.${i + 1} `), l.title);
    assert.ok(l.setup().components.some((c) => c.type === 'scope'), `${l.id} osiloskop`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.ok(l.goals.length >= 3 && l.goals.length <= 4, `${l.id} hedefler`);
  });
});

test('26.1 kontrolsüz doğrultucu: yarım → tam dalga', () => {
  const t = open('l26-dogrultucu');
  const sc = t.find('scope');
  t.not(2);
  t.run(6);
  t.not(2);
  // yarım dalga: ideal V_m/π, iki diyot düşümüyle ≈ 0,7 V eksik
  near(t.ans(0), 10.804, 0.001, 'V_m/π');
  near(t.ans(1), t.ans(0) - 0.7, 0.02, 'yarım dalga ortalama');
  near(t.ans(1), scopeStats(t.ctx, sc, 1, 50).avg, 0.02, 'RC ortalama = osiloskop ortalaması');
  assert.equal(t.ans(5), 50);
  near(t.ans(6), 1.211, 0.05, 'yarım dalga dalgalanma faktörü');
  t.set(t.find('switch'), { closed: true });
  t.run(7);
  t.ok(2);
  near(t.ans(3), 2 * t.ans(0), 1e-9, '2V_m/π');
  near(t.ans(4), t.ans(3) - 1.4, 0.02, 'tam dalga ortalama');
  near(t.ans(4), scopeStats(t.ctx, sc, 1, 50).avg, 0.01);
  near(scopeStats(t.ctx, sc, 1, 50).rms, 24, 0.07, 'tam dalga RMS ≈ V_m/√2');
  assert.equal(t.ans(5), 100);
  near(t.ans(6), 0.483, 0.08, 'tam dalga dalgalanma faktörü');
  clean(t);
});

test('26.2 kondansatör filtresi: dalgalanma ve tepe akımı', () => {
  const t = open('l26-filtre');
  t.run(1.5);
  near(t.ans(0), 15, 0.02, 'tepe gerilim');
  near(scopeStats(t.ctx, t.find('scope'), 1, 50).avg / 100, 0.14, 0.02, 'yük akımı');
  const pp = t.ans(2);
  assert.ok(pp < t.ans(1) && pp > 0.6 * t.ans(1), `basit bağıntı üst sınır: ${pp} < ${t.ans(1)}`);
  near(t.ans(3), pp, 0.12, 'iletim süresiyle düzeltilmiş ΔV');
  // diyot akımı darbeli: tepe, ortalamanın en az 4 katı
  assert.ok(t.ans(4) > 4 * 0.14 && t.ans(4) < 1.2, `tepe akım ${t.ans(4)}`);
  t.not(5);
  t.set(t.lab('C'), { capacitance: 1000 });
  t.run(2);
  t.not(5);
  t.set(t.lab('C'), { capacitance: 2200 });
  t.run(2);
  t.ok(5);
  const pp1 = t.ans(2);
  // yük akımı iki katına çıkınca dalgalanma yaklaşık iki katı (tahmin sorusu)
  t.set(t.lab('R_yük'), { resistance: 50 });
  t.run(2);
  t.not(5);
  const k = t.ans(2) / pp1;
  assert.ok(k > 1.6 && k < 2.2, `dalgalanma oranı ${k}`);
  assert.equal(t.l.steps[6].answer, 1);
  clean(t);
});

test('26.3 tristörle faz kontrolü: α = 45° → 90°', () => {
  const t = open('l26-scr');
  const sc = t.find('scope');
  t.not(2);
  t.run(6);
  t.not(2);
  near(t.ans(0), 9.222, 0.001, 'α = 45° ideal');
  near(t.ans(1), t.ans(0), 0.06, 'α = 45° ölçüm');
  near(t.ans(1), scopeStats(t.ctx, sc, 2, 50).avg, 0.02);
  t.set(t.find('funcgen'), { offset: 1.0 });
  t.run(7);
  t.ok(2);
  near(t.ans(3), 5.402, 0.08, 'α = 90° ortalama');
  near(t.ans(4), 12, 0.001, 'α = 90° ideal RMS');
  near(t.ans(5), t.ans(4), 0.05, 'α = 90° RMS ölçüm');
  // tetikleme açısı osiloskop kaydında: yük gerilimi alternansın ortasında başlıyor
  const buf = t.sim.states.get(sc.id).buf;
  const t1 = buf.at(-1)[0];
  const on = buf.filter((b) => b[0] > t1 - 0.02 + 1e-9 && b[2] > 2).length / buf.filter((b) => b[0] > t1 - 0.02 + 1e-9).length;
  near(on, 0.25, 0.12, 'iletim oranı (90°/360°)');
  // α ≥ 180°: tetikleme yok (tahmin sorusu)
  t.set(t.find('funcgen'), { offset: -4 });
  t.run(1);
  t.not(2);
  assert.ok(scopeStats(t.ctx, sc, 2, 50).max < 0.5, 'α > 180° çıkış sıfır');
  assert.equal(t.l.steps[6].answer, 1);
  // α = 0: kontrolsüz yarım dalga
  t.set(t.find('funcgen'), { offset: 5.6 });
  t.run(1);
  near(scopeStats(t.ctx, sc, 2, 50).avg, 10.804, 0.05, 'α = 0 → V_m/π');
  clean(t);
});

test('26.4 doğrusal regülatör: kayıp, verim, düşüm', () => {
  const t = open('l26-isil');
  const u = t.lab('LM317');
  const sc = t.find('scope');
  t.run(1.5);
  t.not(4);
  near(t.ans(0), 31.5, 0.01, 'V_g ortalama');
  const s1 = scopeStats(t.ctx, sc, 1, 50);
  near(s1.max - s1.pp / 2, t.ans(0), 0.01, 'V_maks − Vpp/2');
  near(scopeStats(t.ctx, sc, 2, 50).avg, 5, 0.01, 'çıkış 5 V');
  near(t.sim.result.comp.get(u.id).P, t.ans(1), 0.04, 'P_D = (V_g − V_ç)·I');
  near(t.ans(2), 25 + t.ans(1) * 50, 1e-9, 'T_J');
  near(t.ans(3), 100 / t.ans(1) - 6, 1e-9, 'θ_SA');
  t.set(t.lab('Trafo'), { vrms: 12 });
  t.run(2);
  t.ok(4);
  near(t.sim.result.comp.get(u.id).P, 2, 0.1, '12 V’ta kayıp');
  near(t.ans(5), (5 / 14.7) * 100, 0.02, 'verim');
  // 6 V: düşüm bölgesi, dalgalanma çıkışa geçer (tahmin sorusu)
  t.set(t.lab('Trafo'), { vrms: 6 });
  t.run(2);
  t.not(4);
  const o = scopeStats(t.ctx, sc, 2, 50);
  assert.ok(o.avg < 4.8 && o.pp > 0.5, `düşümde çıkış ${o.avg} V, dalgalanma ${o.pp} V`);
  assert.equal(t.l.steps[6].answer, 1);
  clean(t);
});

test('26.5 H-köprü evirici: RMS, harmonikler, iletim kaybı, endüktif yük', () => {
  const t = open('l26-evirici');
  const sc = t.find('scope');
  t.run(1);
  t.not(4);
  near(t.ans(0), 12, 0.01, 'kare dalga RMS = V_DC');
  const s = scopeStats(t.ctx, sc, 1, 50);
  near(s.max, 12, 0.01);
  near(s.min, -12, 0.01);
  near(scopeFit(t.ctx, sc, 1, 50).amp, t.ans(1), 0.01, 'temel bileşen 4V/π');
  near(scopeFit(t.ctx, sc, 1, 150).amp, t.ans(2), 0.06, '3. harmonik');
  // iletimdeki N-MOSFET'in kaybı I²·R_DS(on)
  const pn = Math.max(...['Q2', 'Q4'].map((q) => t.sim.result.comp.get(t.lab(q).id).P)) * 1000;
  near(pn, t.ans(3), 0.03, 'iletim kaybı (mW)');
  // gerilim THD'si ≈ %48
  const v1 = scopeFit(t.ctx, sc, 1, 50).amp / Math.SQRT2;
  near(Math.sqrt(s.rms ** 2 - v1 ** 2) / v1, 0.483, 0.02, 'kare dalga THD');
  t.set(t.lab('L'), { inductance: 10 });
  t.run(1);
  t.not(4);
  t.set(t.lab('L'), { inductance: 100 });
  t.run(1);
  t.ok(4);
  // akım tepesi: (V/R)·tanh(T/4τ)
  const tau = 0.1 / 24.5;
  near(t.ans(5), 24 * (12 / 24.5) * Math.tanh(0.02 / (4 * tau)), 0.03, 'akım tepesi');
  // 500 Hz: akım küçülür (tahmin sorusu)
  t.set(t.find('funcgen'), { freq: 500 });
  t.run(1);
  assert.ok(scopeStats(t.ctx, sc, 2, 500).max < 2, 'yüksek frekansta akım küçük');
  assert.equal(t.l.steps[6].answer, 1);
  clean(t);
});
