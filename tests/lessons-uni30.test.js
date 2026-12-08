// Seviye 30 (Nümerik Analiz ve Bilgisayar Programlama) çözüm testleri: başlangıç kodu ve devresi kurulur, çözüm
// kodu karta yüklenir / devre değiştirilir; görev adımlarının erken geçmediği, çözümle geçtiği ve programın
// bulduğu sayıların simülasyon ölçümüyle uyuştuğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L30, IS, NVT, newtonD, nodal, rk4V, adcOf, lsq } from '../src/lessons/l30.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { DIODE_MODELS } from '../src/parts/semi.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

function open(id) {
  const l = L30.find((q) => q.id === id);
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
  const uno = find('uno');
  const start = uno.props.code;
  /** Karta kod yükle (i verilirse o adımın çözümü) ve s saniye çalıştır */
  const load = (code, s = 1) => {
    assert.notEqual(code, uno.props.code, `${id}: yüklenen kod öncekiyle aynı`);
    uno.props.code = code;
    sim.changed();
    run(s);
    assert.equal(sim.states.get(uno.id)?.error ?? null, null, `${id}: program hatası`);
  };
  const sol = (i) => {
    assert.ok(l.steps[i].code && l.steps[i].solution, `${id} adım ${i + 1} çözüm kodu`);
    return l.steps[i].solution;
  };
  const serial = () => (sim.states.get(uno.id)?.serial || []).join('');
  const num = (re) => {
    const m = [...serial().matchAll(re)].at(-1);
    return m ? parseFloat(m[1]) : null;
  };
  run(0.5);
  return { l, c, sim, ctx, run, find, lab, set, ok, not, ans, uno, start, load, sol, serial, num };
}
const near = (a, b, rel, m = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * rel, 1e-9), `${m} ${a} ≉ ${b}`);
const within = (a, b, abs, m = '') => assert.ok(Math.abs(a - b) <= abs, `${m} ${a} ≉ ${b} (±${abs})`);

test('seviye 30: 5 ders, biçim denetimleri (tests/lessons.test.js ile aynı kurallar)', () => {
  assert.equal(L30.length, 5);
  assert.equal(new Set(L30.map((l) => l.id)).size, 5);
  L30.forEach((l, i) => {
    assert.equal(l.level, 30);
    assert.ok(l.id.startsWith('l30-'), l.id);
    assert.ok(l.title.startsWith(`30.${i + 1} `), l.title);
    assert.ok(l.tagline && l.duration && l.parts.length && l.setupText, `${l.id} alanlar`);
    assert.ok(l.goals.length >= 3 && l.goals.length <= 4, `${l.id} hedefler`);
    assert.ok(l.theory.length >= 4, `${l.id} teori`);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.summary.length >= 2, `${l.id} özet`);
    for (const q of l.quiz) assert.ok(q.answer >= 0 && q.answer < q.options.length && q.explain, `${l.id} cevap aralığı`);
    assert.ok(l.steps.some((s) => s.kind === 'calc') && l.steps.some((s) => s.kind === 'measure') && l.steps.some((s) => s.check), `${l.id} adım türleri`);
    assert.ok(l.steps.filter((s) => s.code).length >= 2, `${l.id} kod görevi`);
    for (const s of l.steps) {
      const k = s.kind || 'do';
      assert.ok(['do', 'measure', 'calc', 'observe', 'predict'].includes(k), `${l.id} adım türü ${k}`);
      if (k === 'do') assert.equal(typeof s.check, 'function', `${l.id} check`);
      if (k === 'calc') assert.ok(Number.isFinite(s.answer), `${l.id} calc`);
      if (k === 'measure') assert.equal(typeof s.answer, 'function', `${l.id} measure`);
      if (k === 'predict') assert.ok(s.answer >= 0 && s.answer < s.options.length, `${l.id} predict`);
      if (s.code) assert.ok(typeof s.solution === 'string' && s.solution.length > 200, `${l.id} çözüm kodu`);
      assert.ok(s.why, `${l.id}: "${s.text.slice(0, 30)}" neden açıklaması yok`);
    }
  });
});

test('seviye 30: başlangıç devreleri kurulur, başlangıç kodu hatasız çalışır, hiçbir görev baştan geçmez', () => {
  for (const l of L30) {
    const c = l.setup();
    const sim = new Simulation(c);
    for (let k = 0; k < 180; k++) sim.advance(1 / 60);
    for (const comp of c.components) {
      if (getPart(comp.type).board) {
        const st = sim.states.get(comp.id);
        assert.equal(st?.error ?? null, null, `${l.id}: ${st?.error?.message}`);
        assert.ok(comp.props.code.includes('GÖREV'), `${l.id}: başlangıç kodu iskelet değil`);
        assert.ok(st.serial.length > 0, `${l.id}: seri çıktı yok`);
      }
      assert.ok(!comp.props.burned && !comp.props.blown, `${l.id}: ${comp.label} başta yanık`);
    }
    const ctx = { circuit: c, sim };
    for (const s of l.steps) {
      if (s.check) assert.ok(!s.check(ctx), `${l.id}: "${s.text.slice(0, 40)}" başlangıçta geçiyor`);
      if (typeof s.answer === 'function') assert.ok(Number.isFinite(s.answer(ctx)), `${l.id} measure`);
    }
  }
});

test('30.1 kök bulma: ikiye bölme ve Newton, voltmetreyle aynı çalışma noktası', () => {
  // koddaki diyot parametreleri simülatörün 1N4007 modeliyle aynı
  near(IS, DIODE_MODELS['1N4007'].p.Is, 1e-9, 'Is');
  near(NVT, DIODE_MODELS['1N4007'].p.nVt, 1e-9, 'nVT');
  const t = open('l30-kok');
  assert.ok(t.start.includes(`Is = ${IS.toExponential(4)}`));
  assert.equal(t.ans(0), 10);
  assert.equal(t.num(/Ikiye bolme: Vd = [\d.]+ V, adim = (\d+)/g), 10);
  within(t.ans(1), t.ans(2), 0.001, 'ikiye bölme = voltmetre');
  within(t.ans(2), newtonD(1000).v, 0.0005, 'voltmetre = el Newton');
  within(t.num(/Olcum \(A0\) = ([\d.]+)/g), t.ans(2), 0.005, 'ADC ölçümü');
  [3, 4, 6].forEach((i) => t.not(i));
  t.load(t.sol(3));
  t.ok(3);
  within(t.num(/Newton: Vd = ([\d.]+)/g), t.ans(2), 0.0005, 'Newton = voltmetre');
  assert.equal(t.num(/Newton: Vd = [\d.]+ V, adim = (\d+)/g), newtonD(1000).k);
  t.not(4);
  t.not(6);
  // kötü başlangıç: aynı köke çok daha fazla adımda varır
  t.load(t.sol(4));
  t.ok(4);
  t.not(3);
  assert.equal(t.num(/Newton: Vd = [\d.]+ V, adim = (\d+)/g), newtonD(1000, 0.3).k);
  // R = 220 Ω: yalnız devre ya da yalnız kod değişirse geçmez
  t.set(t.lab('R'), { resistance: 220 });
  t.run(0.5);
  t.not(6);
  t.not(4);
  t.load(t.sol(6));
  t.ok(6);
  within(t.ans(2), newtonD(220).v, 0.0005, 'R = 220 Ω çalışma noktası');
  const q = open('l30-kok');
  q.load(q.sol(6));
  q.not(6);
});

test('30.2 Gauss eleme: programın düğüm gerilimleri voltmetrelerle aynı', () => {
  const t = open('l30-gauss');
  const n = nodal();
  near(t.ans(0), 1 + 1 / 2.2 + 1 / 4.7, 1e-9, 'G11');
  t.not(2);
  t.not(5);
  t.load(t.sol(2));
  t.ok(2);
  ['VM1', 'VM2', 'VM3'].forEach((m, i) => {
    const vm = Math.abs(t.sim.result.comp.get(t.lab(m).id).V);
    within(vm, n.v[i], 0.001, `${m} = el çözümü`);
    within(t.num(new RegExp(`V${i + 1} = ([\\d.]+)`, 'g')), vm, 0.001, `V${i + 1} seri = voltmetre`);
  });
  near(t.ans(3), n.v[1], 0.001, 'VM2');
  near(t.ans(4), n.v[1], 1e-9, 'KCL sağlaması');
  near(t.ans(4), (n.v[0] / 2.2 + n.v[2] / 1) / n.G[1][1], 1e-9, 'KCL formülü');
  // ADC ile ölçülen düğümler (4,9 mV adım)
  const m = [...t.serial().matchAll(/Olcum: ([\d.]+) ([\d.]+) ([\d.]+)/g)].at(-1);
  [1, 2, 3].forEach((k) => within(parseFloat(m[k]), n.v[k - 1], 0.006, `A${k - 1}`));
  // R5 değişir: yalnız devre → hesap tutmaz; yalnız kod → tutmaz
  t.not(5);
  t.set(t.lab('R5'), { resistance: 1000 });
  t.run(0.3);
  t.not(5);
  t.not(2);
  t.load(t.sol(5));
  t.ok(5);
  const nb = nodal([1, 2.2, 1, 4.7, 1, 2.2, 4.7]);
  near(t.ans(3), nb.v[1], 0.001, 'yeni V2');
  const q = open('l30-gauss');
  q.load(q.sol(5));
  q.not(5);
  q.not(2);
});

test('30.3 sayısal integral: yamuk/Simpson sınaması, örneklerden ortalama ve RMS = multimetre', () => {
  const t = open('l30-integral');
  t.run(1);
  near(t.ans(0), (Math.PI / 4) * (1 + Math.SQRT2), 1e-9, 'yamuk n = 4');
  within(t.num(/Yamuk\(4\) = ([\d.]+)/g), t.ans(0), 1e-5, 'seri yamuk');
  within(t.ans(1), 2.5, 0.01, 'ortalama');
  near(t.ans(3), Math.sqrt(8.25), 1e-9, 'kuramsal RMS');
  near(t.ans(4), t.ans(3), 0.005, 'multimetre = kuram');
  [2, 5, 6].forEach((i) => t.not(i));
  t.load(t.sol(2));
  t.ok(2);
  within(t.num(/Simpson\(4\) = ([\d.]+)/g), 2.00456, 1e-5, 'Simpson n = 4');
  near(t.num(/RMS = ([\d.]+)/g), t.ans(4), 0.003, 'örneklerden RMS = multimetre');
  t.not(5);
  t.load(t.sol(5));
  t.ok(5);
  t.not(2);
  // hata oranları: yamuk ≈ 4, Simpson ≈ 16
  const e = (re) => Math.abs(t.num(re) - 2);
  near((2 - (Math.PI / 4) * (1 + Math.SQRT2)) / e(/Yamuk\(8\) = ([\d.]+)/g), 4, 0.05, 'yamuk h²');
  near(0.00456 / e(/Simpson\(8\) = ([\d.]+)/g), 16, 0.1, 'Simpson h⁴');
  // genlik 1 V
  t.not(6);
  t.set(t.find('funcgen'), { amplitude: 1 });
  t.run(0.02);
  t.not(6); // multimetre penceresi henüz eski sinyali içeriyor
  t.run(1);
  t.ok(6);
  near(t.num(/RMS = ([\d.]+)/g), Math.sqrt(6.75), 0.003, 'yeni RMS');
  near(t.ans(4), Math.sqrt(6.75), 0.003, 'multimetre yeni RMS');
  within(t.ans(1), 2.5, 0.01, 'ortalama değişmedi');
  // kayma da değişirse görev geçmez
  t.set(t.find('funcgen'), { offset: 2 });
  t.run(1);
  t.not(6);
});

test('30.4 Euler ve RK4: doğruluk, kararlılık sınırı ve devredeki ölçüm', () => {
  const t = open('l30-euler');
  t.run(2.5);
  const exact = 5 * (1 - Math.exp(-1));
  near(t.ans(0), 3.75, 1e-9, 'Euler 2 adım');
  within(t.num(/Euler: v = (-?[\d.]+)/g), 3.75, 1e-4, 'seri Euler');
  near(t.ans(1), exact, 1e-9, 'tam çözüm');
  within(t.ans(2), exact, 0.02, 'ölçüm = tam çözüm');
  within(t.num(/Tam: v = ([\d.]+)/g), exact, 1e-4, 'seri tam çözüm');
  [3, 4, 5, 6].forEach((i) => t.not(i));
  // doğruluk: küçük adım
  t.load(t.sol(3), 0.5);
  t.ok(3);
  [4, 5, 6].forEach((i) => t.not(i));
  // kararlılık: h = 2,5τ ıraksar; h = 1,5τ salınır ama sönümlenir (görev geçmez)
  t.load(t.start.replace('float adim = 0.05; ', 'float adim = 0.15; ').replace('float tSon = 0.1; ', 'float tSon = 1.5; '), 0.5);
  t.not(4);
  t.load(t.sol(4), 0.5);
  t.ok(4);
  within(t.num(/Euler: v = (-?[\d.]+)/g), 5 * (1 - (-1.5) ** 4), 1e-3, 'ıraksayan Euler');
  [3, 5, 6].forEach((i) => t.not(i));
  // RK4, aynı iri adımla
  t.load(t.sol(5), 3);
  t.ok(5);
  within(t.num(/RK4: v = ([\d.]+)/g), rk4V(0.05, 0.1, 0.1), 1e-4, 'seri RK4');
  within(t.num(/RK4: v = ([\d.]+)/g), exact, 0.002, 'RK4 = tam çözüm');
  within(t.ans(2), exact, 0.02, 'ölçüm');
  t.not(3);
  t.not(6);
  // R = 22 kΩ: yalnız devre değişirse RK4 (eski τ) tutmaz
  t.set(t.lab('R'), { resistance: 22000 });
  t.run(2.5);
  t.not(6);
  t.not(5);
  t.load(t.sol(6), 0.5);
  t.not(6); // ölçüm henüz gelmedi
  t.run(2.5);
  t.ok(6);
  const e2 = 5 * (1 - Math.exp(-0.1 / 0.22));
  within(t.num(/RK4: v = ([\d.]+)/g), e2, 0.001, 'RK4 τ = 0,22 s');
  within(t.ans(2), e2, 0.02, 'ölçüm τ = 0,22 s');
  // voltmetre de kondansatör gerilimini izler (boşalma evresinde 0'a iner)
  const q = open('l30-euler');
  q.load(q.sol(6), 3);
  q.not(6);
});

test('30.5 eğri uydurma: en küçük kareler doğrusu, dışdeğerleme hatası ve Beta doğrusallaştırması', () => {
  const t = open('l30-egri');
  const TK = [20, 25, 30, 35, 40];
  const AK = TK.map(adcOf);
  assert.ok(t.start.includes(`{${AK.join(', ')}}`), 'tablo kodda');
  // tablodaki ADC değerleri simülatörün NTC bölücüsünden gerçekten okunur
  for (const T of [...TK, 32]) {
    t.set(t.find('ntc'), { temperature: T });
    t.run(1);
    assert.equal(t.num(/ADC = (\d+)/g), adcOf(T), `ADC @ ${T} °C`);
  }
  near(t.ans(0), 32, 0.005, 'elle interpolasyon ≈ gerçek sıcaklık');
  within(t.ans(1), t.ans(0), 0.006, 'T_interp');
  const fit = lsq(AK, TK);
  near(t.ans(6), fit.a, 1e-9, 'a1');
  [2, 4, 5].forEach((i) => t.not(i));
  t.load(t.sol(2));
  t.ok(2);
  within(t.num(/Dogru: a1 = ([\d.]+)/g), fit.a, 1e-5, 'a1 seri');
  within(t.num(/b1 = (-?[\d.]+)/g), fit.b, 1e-3, 'b1 seri');
  within(t.num(/T_dogru = (-?[\d.]+)/g), 32, 0.5, 'doğru modeli 32 °C');
  t.not(4);
  t.not(5);
  // 60 °C: doğru modeli birkaç derece düşük kalır
  t.set(t.find('ntc'), { temperature: 60 });
  t.run(1);
  t.ok(4);
  t.not(2);
  const td = t.num(/T_dogru = (-?[\d.]+)/g);
  assert.ok(td < 57 && td > 50, `dışdeğerleme ${td}`);
  within(td, fit.a * adcOf(60) + fit.b, 0.01, 'doğru @ 60 °C');
  t.not(5);
  t.load(t.sol(5));
  t.ok(5);
  near(t.num(/Beta: B = ([\d.]+)/g), 3950, 0.01, 'B');
  within(t.num(/T_beta = (-?[\d.]+)/g), 60, 0.3, 'Beta modeli 60 °C');
  // Beta modeli geniş aralıkta doğru
  for (const T of [0, 45, 80]) {
    t.set(t.find('ntc'), { temperature: T });
    t.run(1);
    within(t.num(/T_beta = (-?[\d.]+)/g), T, 0.6, `Beta @ ${T} °C`);
  }
  // doğru uydurulmadan sıcaklığı değiştirmek 2. görevi geçirmez
  const q = open('l30-egri');
  q.set(q.find('ntc'), { temperature: 60 });
  q.run(1);
  q.not(4);
});
