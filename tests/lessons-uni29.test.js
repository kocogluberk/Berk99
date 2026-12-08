// Seviye 29 (Devre Teorisi 2: ileri konular) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı değişiklik
// uygulanır; görev adımlarının erken geçmediği ve çözümle geçtiği, el hesaplarının ölçümle uyuştuğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L29 } from '../src/lessons/l29.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

function open(id) {
  const l = L29.find((q) => q.id === id);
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

test('seviye 29: 5 ders, biçim denetimleri (lessons.test.js ile aynı kurallar)', () => {
  assert.equal(L29.length, 5);
  const ids = new Set();
  L29.forEach((l, i) => {
    assert.ok(!ids.has(l.id), `yinelenen id ${l.id}`);
    ids.add(l.id);
    assert.equal(l.level, 29);
    assert.ok(l.id.startsWith('l29-'), l.id);
    assert.ok(l.title.startsWith(`29.${i + 1} `), l.title);
    assert.ok(l.tagline && l.duration && l.parts.length && l.setupText, `${l.id} alanlar`);
    assert.ok(l.goals.length >= 3 && l.goals.length <= 4, `${l.id} hedefler`);
    assert.ok(l.theory.length >= 4, `${l.id} teori`);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.summary.length >= 2, `${l.id} özet`);
    assert.ok(l.steps.some((s) => s.kind === 'calc') && l.steps.some((s) => s.kind === 'measure') && l.steps.some((s) => !s.kind && s.check), `${l.id} adım türleri`);
    for (const q of l.quiz) {
      assert.ok(q.answer >= 0 && q.answer < q.options.length && q.explain, `${l.id} cevap aralığı`);
      assert.equal(new Set(q.options).size, q.options.length, `${l.id} yinelenen seçenek`);
    }
    for (const s of l.steps) {
      const k = s.kind || 'do';
      assert.ok(['do', 'measure', 'calc', 'observe', 'predict'].includes(k), `${l.id} adım türü ${k}`);
      if (k === 'do') assert.equal(typeof s.check, 'function', `${l.id} check`);
      if (k === 'do') assert.ok(s.hint, `${l.id} ipucu`);
      if (k === 'calc') assert.ok(Number.isFinite(s.answer), `${l.id} calc`);
      if (k === 'measure') assert.equal(typeof s.answer, 'function', `${l.id} measure`);
      if (k === 'predict') assert.ok(s.answer >= 0 && s.answer < s.options.length, `${l.id} predict`);
      assert.ok(s.why, `${l.id}: "${s.text.slice(0, 30)}" neden açıklaması yok`);
    }
    for (const t of l.theory) if (t.fig) assert.ok(t.fig.startsWith('<svg') && !t.fig.includes('NaN') && !t.fig.includes('undefined'), `${l.id} şekil`);
    assert.ok(!JSON.stringify(l).includes('NaN') && !JSON.stringify(l).includes('undefined'), `${l.id} metinde NaN/undefined`);
  });
});

test('seviye 29: başlangıç devreleri kurulur, hatasız ve yakınsayarak çalışır', () => {
  for (const l of L29) {
    const c = l.setup();
    const sim = new Simulation(c);
    for (let k = 0; k < 30; k++) sim.advance(1 / 60);
    assert.notEqual(sim.result.converged, false, `${l.id} yakınsama`);
    for (const comp of c.components) {
      getPart(comp.type);
      assert.ok(!comp.props.burned && !comp.props.blown, `${l.id}: ${comp.label} başta yanık`);
    }
    const ctx = { circuit: c, sim };
    for (const s of l.steps) {
      if (s.check) assert.ok(!s.check(ctx), `${l.id}: "${s.text.slice(0, 30)}" başlangıçta geçiyor`);
      if (typeof s.answer === 'function') assert.ok(Number.isFinite(s.answer(ctx)), `${l.id} ölçüm sonlu`);
    }
  }
});

test('29.1 bağımlı kaynak: V_ad/I_kd = test kaynağı = hesap; R_f ile R_th 500 Ω', () => {
  const t = open('l29-bagimli');
  const rth = t.ans(0);
  near(rth, 1000, 1e-9, 'R_th');
  const voc = t.ans(1);
  near(voc, 1.5, 0.005, 'V_ad');
  for (const i of [2, 4, 6]) t.not(i);
  t.set(t.lab('Kısa devre'), { closed: true });
  t.run(0.1);
  t.ok(2, 'kısa devre');
  t.not(4);
  const isc = t.ans(3);
  near(isc, 1.5, 0.005, 'I_kd');
  near((voc / isc) * 1000, rth, 0.01, 'V_ad / I_kd = R_th');
  // yalnız V_s sıfırlanıp kısa devre açık bırakılmazsa geçmemeli
  t.set(t.lab('V_s'), { voltage: 0 });
  t.run(0.1);
  t.not(4);
  t.set(t.lab('Kısa devre'), { closed: false });
  t.set(t.lab('Test'), { closed: true });
  t.run(0.1);
  t.ok(4, 'test düzeni');
  t.not(2);
  t.not(6);
  const it = t.ans(5);
  near(1 / it, rth / 1000, 0.01, 'V_t / I_t = R_th');
  assert.notEqual(t.sim.result.converged, false);
  t.set(t.lab('R_f'), { resistance: 60000 });
  t.run(0.1);
  t.ok(6, 'R_th = 500 Ω');
  near(t.ans(5), 2, 0.01, 'I_t = 2 mA');
  // kazanç yerine R₃ ile oynamak kabul edilmez
  t.set(t.lab('R_f'), { resistance: 10000 });
  t.set(t.lab('R₃'), { resistance: 1428.6 });
  t.run(0.1);
  near(t.ans(5), 2, 0.01);
  t.not(6);
});

test('29.2 iki kapılı: z, h ölçümleri ve kaskadda A_top = A² + BC', () => {
  const t = open('l29-ikikapili');
  const i1 = t.ans(0);
  near(i1, 3, 0.005, 'I₁ açık');
  near(12 / i1, 4, 0.005, 'z₁₁');
  const v2 = t.sim.result.comp.get(t.lab('V₂').id).V;
  near(v2 / i1, t.ans(1), 0.005, 'z₂₁ = V₂/I₁');
  t.not(2);
  t.not(5);
  t.set(t.lab('Kısa devre'), { closed: true });
  t.run(0.1);
  t.ok(2, 'kısa devre');
  t.not(5);
  const i2 = t.ans(3);
  const i1s = t.sim.result.comp.get(t.lab('I₁').id).I;
  near(-i2 / (Math.abs(i1s) * 1000), t.ans(4), 0.005, 'h₂₁');
  near(12 / (Math.abs(i1s) * 1000), 2.2, 0.005, 'h₁₁');
  near(12 / i2, 11 / 3, 0.005, 'B (kΩ)');
  // kısa devre açılmadan kaskad kabul edilmez
  t.set(t.lab('Kaskad'), { closed: true });
  t.run(0.1);
  t.not(5);
  t.set(t.lab('Kısa devre'), { closed: false });
  t.run(0.1);
  t.ok(5, 'kaskad');
  t.not(2);
  const v3 = t.sim.result.comp.get(t.lab('V₃').id).V;
  near(12 / v3, t.ans(6), 0.005, 'A_top = V₁/V₃');
  near(t.ans(6), 3, 1e-9);
});

test('29.3 üç faz: √3, 120°, nötr akımı ve nötr kopması', () => {
  const t = open('l29-ucfaz');
  t.run(0.4);
  assert.notEqual(t.sim.result.converged, false);
  near(t.ans(1), t.ans(0), 0.01, 'V_AB = √3·V_f');
  near(t.ans(1) / t.sim.result.comp.get(t.lab('V_AN′').id).reading.value, Math.sqrt(3), 0.01, 'hat/faz oranı');
  near(t.ans(2), 120, 0.01, 'faz farkı');
  assert.ok(t.ans(3) < 0.15, `dengeli nötr akımı ${t.ans(3)} mA`);
  t.not(4);
  t.not(6);
  // nötr açıkken dengeli yük: 4. ve 7. adım geçmemeli
  t.set(t.lab('Nötr'), { closed: false });
  t.run(0.3);
  t.not(4);
  t.not(6);
  t.set(t.lab('Nötr'), { closed: true });
  t.set(t.lab('R_A'), { resistance: 500 });
  t.run(0.3);
  t.ok(4, 'dengesiz yük');
  t.not(6);
  near(t.ans(3), t.ans(5), 0.02, 'I_N ölçüm = hesap');
  near(t.sim.result.comp.get(t.lab('V_AN′').id).reading.value, 5 / Math.SQRT2, 0.01, 'nötr varken faz gerilimi sabit');
  t.set(t.lab('Nötr'), { closed: false });
  t.run(0.3);
  t.ok(6, 'nötr kopması');
  t.not(4);
  near(t.sim.result.comp.get(t.lab('V_AN′').id).reading.value, (0.75 * 5) / Math.SQRT2, 0.015, 'V_AN′ = 0,75·V_f');
});

test('29.4 bağlaşımlı bobinler: M açık devreden ve L_yard − L_karşıt’tan', () => {
  const t = open('l29-baglasim');
  const w = 2 * Math.PI * 50;
  t.run(0.6);
  const i1 = t.ans(0);
  near(12 / (w * i1 * 1e-3), 2, 0.02, 'L₁');
  const v2 = t.ans(1);
  near(v2 / (w * i1 * 1e-3), t.ans(2), 0.02, 'M = V₂/(ωI₁)');
  t.not(4);
  t.not(5);
  t.set(t.lab('S_b'), { toB: false });
  t.run(0.6);
  t.ok(4, 'yardımlaşan');
  t.not(5);
  const la = 12 / (w * t.ans(0) * 1e-3);
  near(la, t.ans(3), 0.02, 'L_yard');
  t.set(t.lab('S_a'), { toB: true });
  t.run(0.6);
  t.not(4);
  t.not(5); // (B, A): yine sekonder açık
  near(t.ans(0), i1, 0.01, '(B, A) = sekonder açık');
  t.set(t.lab('S_b'), { toB: true });
  t.run(0.6);
  t.ok(5, 'karşıt');
  t.not(4);
  const lo = 12 / (w * t.ans(6) * 1e-3);
  near(lo, 0.5, 0.03, 'L_karşıt');
  near((la - lo) / 4, t.ans(2), 0.02, 'M = (L_yard − L_karşıt)/4');
  for (const comp of t.c.components) assert.ok(!comp.props.burned && !comp.props.blown, `${comp.label} yandı`);
});

test('29.5 çentik süzgeç: f₀, kesim frekansı, frekans ve empedans ölçekleme', () => {
  const t = open('l29-suzgec');
  const g = t.find('funcgen');
  t.run(0.5);
  near(t.ans(0), 50.33, 0.001, 'f₀');
  near(t.ans(1), 33.42, 0.001, 'BG');
  for (const i of [2, 4, 5]) t.not(i);
  near(t.ans(3) / 100, 0.954, 0.01, '20 Hz’de geçirme bandı');
  t.set(g, { freq: 50.3 });
  t.run(0.6);
  t.ok(2, 'çentik dibi');
  t.not(4);
  t.not(5);
  const dip = t.ans(3) / 100;
  assert.ok(Math.abs(dip - 10 / 210) <= 0.015, `dip ${dip}`);
  // alt kesim frekansı (formülle)
  const f0 = t.ans(0);
  const q = f0 / t.ans(1);
  const f1 = f0 * (Math.sqrt(1 + 1 / (4 * q * q)) - 1 / (2 * q));
  t.set(g, { freq: Math.round(f1 * 10) / 10 });
  t.run(0.6);
  t.ok(4, 'f₁');
  t.not(2);
  near(t.ans(3) / 100, Math.SQRT1_2, 0.03, '|H(f₁)|');
  // üst kesim f₂ = f₀²/f₁ aynı kazancı verir ama 5. adım f₀’ın altını ister
  t.set(g, { freq: Math.round(((f0 * f0) / f1) * 10) / 10 });
  t.run(0.6);
  near(t.ans(3) / 100, Math.SQRT1_2, 0.03, '|H(f₂)|');
  t.not(4);
  // yalnız L’yi 100’e bölmek (Q bozulur) kabul edilmez
  t.set(t.lab('L'), { inductance: 10 });
  t.set(g, { freq: 503.3 });
  t.run(0.4);
  t.not(5);
  t.set(t.lab('L'), { inductance: 100 });
  t.set(t.lab('C'), { capacitance: 1 });
  t.run(0.4);
  t.ok(5, 'frekans ölçekleme');
  t.not(2);
  const dip10 = t.ans(3) / 100;
  near(dip10, dip, 0.1, 'çentik derinliği korunur');
  // empedans ölçekleme: R = 2 kΩ, L = 1 H, C = hesap → aynı f₀ ve aynı kesim frekansı
  t.set(t.lab('R'), { resistance: 2000 });
  t.set(t.lab('L'), { inductance: 1000, resistance: 100 });
  t.set(t.lab('C'), { capacitance: t.ans(6) });
  t.set(g, { freq: Math.round(f1 * 100) / 10 });
  t.run(0.4);
  near(t.ans(3) / 100, Math.SQRT1_2, 0.03, 'empedans ölçeklemede |H(f₁)| aynı');
});
