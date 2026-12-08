// Seviye 31 (Mikroişlemciler ve Gömülü Sistemler) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı
// kod/devre değişikliği uygulanır; görevlerin erken geçmediği, çözümle geçtiği ve el hesaplarının ölçümle uyuştuğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L31, laPeriod, laBitTime, uartFrames } from '../src/lessons/l31.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

function open(id) {
  const l = L31.find((q) => q.id === id);
  assert.ok(l, id);
  const c = l.setup();
  const sim = new Simulation(c);
  const ctx = { circuit: c, sim };
  const board = c.components.find((k) => k.type === 'uno');
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const load = (code) => {
    board.props.code = code;
    sim.changed();
  };
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const lab = (label) => c.components.find((x) => x.label === label);
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const info = () => {
    const st = sim.states.get(board.id);
    return `${st?.error ? `HATA: ${st.error.message}` : ''} son: ${st?.serial?.slice(-2).join(' | ')}`;
  };
  const ok = (i, msg) => assert.ok(l.steps[i].check(ctx), `${id} adım ${i + 1} ${msg || ''} ${info()}`);
  const not = (i) => assert.ok(!l.steps[i].check(ctx), `${id} adım ${i + 1} erken geçti ${info()}`);
  const ans = (i) => (typeof l.steps[i].answer === 'function' ? l.steps[i].answer(ctx) : l.steps[i].answer);
  const solve = (i, secs = 1.5) => {
    load(l.steps[i].solution);
    run(secs);
    ok(i);
  };
  run(0.1);
  return { l, c, sim, ctx, board, run, load, find, lab, set, ok, not, ans, solve };
}
const near = (a, b, rel, m = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * rel, 1e-9), `${m} ${a} ≉ ${b}`);

test('seviye 31: 5 ders, biçim denetimleri', () => {
  assert.equal(L31.length, 5);
  const ids = new Set();
  L31.forEach((l, i) => {
    assert.ok(!ids.has(l.id));
    ids.add(l.id);
    assert.equal(l.level, 31);
    assert.ok(l.title.startsWith(`31.${i + 1} `), l.title);
    assert.ok(l.tagline && l.duration && l.parts.length && l.setupText);
    assert.ok(l.goals.length >= 3 && l.goals.length <= 4, `${l.id} hedefler`);
    assert.ok(l.theory.length >= 4, `${l.id} teori`);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.summary.length >= 2);
    assert.ok(l.steps.some((s) => s.kind === 'calc') && l.steps.some((s) => s.kind === 'measure') && l.steps.some((s) => s.check), `${l.id} adım türleri`);
    for (const q of l.quiz) assert.ok(q.answer >= 0 && q.answer < q.options.length && q.explain, `${l.id} cevap aralığı`);
    for (const s of l.steps) {
      const k = s.kind || 'do';
      assert.ok(['do', 'measure', 'calc', 'observe', 'predict'].includes(k), `${l.id} adım türü ${k}`);
      if (k === 'do') assert.equal(typeof s.check, 'function', `${l.id} check`);
      if (k === 'calc') assert.ok(Number.isFinite(s.answer) || typeof s.answer === 'function', `${l.id} calc`);
      if (k === 'measure') assert.equal(typeof s.answer, 'function', `${l.id} measure`);
      if (k === 'predict') assert.ok(s.answer >= 0 && s.answer < s.options.length, `${l.id} predict`);
      if (s.code) assert.ok(typeof s.solution === 'string' && s.solution.length > 50, `${l.id} çözüm kodu`);
      assert.ok(s.why, `${l.id}: "${s.text.slice(0, 30)}" neden açıklaması yok`);
    }
  });
});

test('seviye 31: başlangıç devreleri hatasız çalışır, görevler başta geçmez', () => {
  for (const l of L31) {
    const c = l.setup();
    const sim = new Simulation(c);
    for (let k = 0; k < 90; k++) sim.advance(1 / 60);
    for (const comp of c.components) {
      if (getPart(comp.type).board) {
        const st = sim.states.get(comp.id);
        assert.equal(st?.error ?? null, null, `${l.id}: ${st?.error?.message}`);
      }
      assert.ok(!comp.props.burned && !comp.props.blown, `${l.id}: ${comp.label} başta yanık`);
    }
    const ctx = { circuit: c, sim };
    for (const s of l.steps) {
      if (s.check) assert.ok(!s.check(ctx), `${l.id}: "${s.text.slice(0, 30)}" başta geçti`);
      if (typeof s.answer === 'function') assert.ok(Number.isFinite(s.answer(ctx)), `${l.id} cevap`);
    }
    assert.equal(sim.result?.warnings?.length ?? 0, 0, `${l.id} uyarı: ${sim.result?.warnings}`);
  }
});

test('31.1 port: çıkış direnci, maskeler, pull-up', () => {
  const t = open('l31-port');
  t.run(0.5);
  near(t.ans(0), 4.681, 0.002, 'V_pin8');
  const iLed = Math.abs(t.sim.result.comp.get(t.lab('LED0').id).I) * 1000;
  near(t.ans(1), iLed, 0.02, 'pin akımı = LED akımı');
  near(t.ans(1), ((5 - t.ans(0)) / 25) * 1000, 0.02, 'I = (5 − V)/25');
  t.not(2);
  t.not(3);
  // doğrudan atama (maskesiz) kabul edilmez
  t.load(t.l.steps[2].solution.replace(/portb \|=[^\n]*\n\s*portb &=[^\n]*\n/, 'portb = 0b1010;\n'));
  t.run(0.8);
  t.not(2);
  t.solve(2, 0.8);
  t.not(3);
  t.solve(3, 1.6);
  // pull-up bölücüsü
  near(t.ans(4), (5 * 10) / 45, 0.005, 'V_pin4');
  near((10 * (5 - t.ans(4))) / t.ans(4), t.ans(5), 0.01, 'R_pu');
  t.not(6);
  t.set(t.lab('R_test'), { resistance: 47000 });
  t.run(0.6);
  t.not(6); // 2,87 V: belirsiz bölge
  t.set(t.lab('R_test'), { resistance: 56000 });
  t.run(0.6);
  t.ok(6);
});

test('31.2 zamanlayıcı: gecikme kayması ve kesin periyot', () => {
  const t = open('l31-zamanlayici');
  t.run(0.4);
  near(t.ans(0), 999, 1e-9);
  near(t.ans(1), 1.024, 1e-9);
  near(t.ans(2), 1028, 0.001, 'başlangıç periyodu');
  near(t.ans(3), (t.ans(2) - 1000) / 10, 0.02, 'hata %');
  const ser = t.sim.states.get(t.board.id).serial;
  near(parseFloat(ser.at(-1).split(':')[1]), t.ans(2), 0.002, 'seri porttaki periyot');
  t.not(4);
  t.not(6);
  // "onceki = micros()" kalıbı kayar: kabul edilmez
  t.load(t.l.steps[4].solution.replace('sonraki += YARIM;', 'sonraki = micros() + YARIM;'));
  t.run(0.4);
  near(laPeriod(t.ctx) * 1e6, 1016, 0.004, 'kayan sürüm');
  t.not(4);
  t.solve(4, 0.5);
  near(laPeriod(t.ctx) * 1e6, 1000, 0.001);
  t.not(6);
  t.solve(6, 0.8);
  near(1 / laPeriod(t.ctx), 250, 0.001);
  near(16e6 / (2 * 64 * 500), 250, 1e-9);
  t.not(4);
});

test('31.3 kesme: sıçrama sayım hatası, RC ve yazılımla giderme', () => {
  const t = open('l31-kesme');
  t.run(3.2);
  near(t.ans(0), 20, 1e-9);
  near(t.ans(1), 25, 0.05, 'ham sayım');
  near(t.ans(1) / 5, t.ans(2), 0.05, 'kenar/basış');
  near(t.ans(3), 1, 1e-9);
  t.not(4);
  t.not(5);
  t.set(t.lab('C_f'), { capacitance: 0.1 });
  t.run(2.2);
  t.not(4); // τ = 1 ms yetmez
  t.set(t.lab('C_f'), { capacitance: 10 });
  t.run(2.2);
  t.not(4); // τ = 100 ms basışı da yutar
  t.set(t.lab('C_f'), { capacitance: 1 });
  t.run(2.2);
  t.ok(4);
  t.not(5); // ham hat hâlâ 25 sayıyor
  t.solve(5, 3.2);
  t.ok(4);
});

test('31.4 ADC: kod, niceleme ve tam periyot ortalaması', () => {
  const t = open('l31-adc');
  t.run(1.5);
  near(t.ans(0), 4.8828, 0.001);
  assert.equal(t.ans(1), 327);
  assert.equal(t.ans(2), t.ans(1), 'ölçülen kod = hesap');
  const vm = t.sim.result.comp.get(t.lab('V_A0').id).reading.value;
  assert.ok(Math.abs(vm - t.ans(2) * (5 / 1024)) < 5 / 1024, 'niceleme hatası < 1 LSB');
  near(t.ans(3), 104, 1e-9);
  near(t.ans(4), 0.4 / (5 / 1024), 0.03, 'uğultu tepe-tepe');
  t.not(5);
  t.not(6);
  // beklemesiz 16 örnek uğultuyu bastırmaz
  t.load(t.l.steps[5].solution.replace(/\s*delayMicroseconds\(1234\);[^\n]*/, ''));
  t.run(1.5);
  t.not(5);
  t.solve(5, 3);
  // uğultuyu kısarak geçilemez
  const q = open('l31-adc');
  q.set(q.find('funcgen'), { amplitude: 0 });
  q.run(1.5);
  q.not(5);
  t.set(t.lab('R2'), { resistance: 10000 });
  t.run(2.5);
  t.ok(6);
});

test('31.5 UART: bit süresi, baud hatası, 8N1 ve 8E1 çerçeve', () => {
  const t = open('l31-uart');
  t.run(0.4);
  near(t.ans(0), 104.167, 0.001);
  assert.equal(t.ans(1), 103);
  near(t.ans(2), 116, 0.005, 'başlangıç bit süresi');
  near(t.ans(3), ((t.ans(2) - t.ans(0)) / t.ans(0)) * 100, 0.02, 'baud hatası');
  near(t.ans(4), 5.263, 0.001);
  const ser = t.sim.states.get(t.board.id).serial;
  near(parseFloat(ser.at(-1).split(':')[1]), t.ans(2), 0.015, 'seri porttaki bit süresi');
  // başlangıç programını 9600 baud alıcı yanlış okur
  assert.ok(uartFrames(t.ctx).slice(-3).every((f) => !f.ok || f.b !== 0x55));
  t.not(5);
  t.not(6);
  // %3,7 hata: alıcı okur ama ± %2 koşulu sağlanmaz
  t.load(t.l.steps[5].solution.replace('BIT_US = 92', 'BIT_US = 96'));
  t.run(0.4);
  assert.ok(uartFrames(t.ctx).slice(-3).every((f) => f.ok && f.b === 0x55));
  t.not(5);
  t.solve(5, 0.5);
  near(laBitTime(t.ctx) * 1e6, 104, 0.002);
  t.not(6);
  // eşlik biti atlanırsa 'K' çerçevesi eşlik hatası verir
  t.load(t.l.steps[6].solution.replace(/  digitalWrite\(TX, eslik\);[^\n]*\n  delayMicroseconds\(BIT_US\);\n/, ''));
  t.run(0.5);
  t.not(6);
  t.solve(6, 0.5);
  const f = uartFrames(t.ctx, { parity: true }).slice(-2);
  assert.deepEqual(f.map((q) => String.fromCharCode(q.b)).sort(), ['K', 'O']);
});
