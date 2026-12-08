// Seviye 32 (Haberleşme Teorisi) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı değişiklik
// uygulanır; görev adımlarının erken geçmediği ve çözümle geçtiği, ölçümlerin el hesabına uyduğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L32, scopeWin, risingEdges, bitAgreement } from '../src/lessons/l32.js';
import { scopeFit } from '../src/lessons/l16.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

function open(id) {
  const l = L32.find((q) => q.id === id);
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

test('seviye 32: 5 ders, biçim denetimleri, her derste el hesabı + ölçüm + görev', () => {
  assert.equal(L32.length, 5);
  const ids = new Set();
  for (const l of L32) {
    assert.ok(!ids.has(l.id), `yinelenen id ${l.id}`);
    ids.add(l.id);
    assert.equal(l.level, 32);
    assert.match(l.title, /^32\.[1-5] /);
    for (const k of ['tagline', 'duration', 'setupText']) assert.equal(typeof l[k], 'string', `${l.id} ${k}`);
    assert.ok(l.parts.length >= 3 && l.goals.length >= 3 && l.goals.length <= 4, `${l.id} parça/hedef`);
    assert.ok(l.theory.length >= 4, `${l.id} teori`);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adım sayısı`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.summary.length >= 2, `${l.id} özet`);
    assert.ok(l.steps.some((s) => s.kind === 'calc'), `${l.id} calc`);
    assert.ok(l.steps.some((s) => s.kind === 'measure'), `${l.id} measure`);
    assert.ok(l.steps.some((s) => !s.kind && s.check), `${l.id} görev`);
    for (const q of l.quiz) assert.ok(q.answer >= 0 && q.answer < q.options.length && q.explain, `${l.id} cevap aralığı`);
    for (const s of l.steps) {
      const k = s.kind || 'do';
      assert.ok(['do', 'measure', 'calc', 'observe', 'predict'].includes(k), `${l.id} adım türü ${k}`);
      if (k === 'do') assert.equal(typeof s.check, 'function', `${l.id} check`);
      if (k === 'calc') assert.ok(Number.isFinite(s.answer), `${l.id} calc`);
      if (k === 'measure') assert.equal(typeof s.answer, 'function', `${l.id} measure`);
      if (k === 'predict') assert.ok(s.answer >= 0 && s.answer < s.options.length, `${l.id} predict`);
      assert.ok(s.why, `${l.id}: "${s.text.slice(0, 30)}" neden açıklaması yok`);
    }
    // başlangıç devresi hatasız çalışır; kontrol ve cevap fonksiyonları hata fırlatmaz
    const c = l.setup();
    const sim = new Simulation(c);
    for (let k = 0; k < 30; k++) sim.advance(1 / 60);
    for (const comp of c.components) {
      if (getPart(comp.type).board) assert.equal(sim.states.get(comp.id)?.error ?? null, null, `${l.id} kart hatası`);
      assert.ok(!comp.props.burned && !comp.props.blown, `${l.id}: ${comp.label} başta yanık`);
    }
    const ctx = { circuit: c, sim };
    for (const s of l.steps) {
      if (s.check) s.check(ctx);
      if (typeof s.answer === 'function') assert.ok(Number.isFinite(s.answer(ctx)), `${l.id} ölçüm sonlu`);
    }
  }
});

test('32.1 AM: m = 0,5, zarf dedektöründe RC seçimi, %100 modülasyon', () => {
  const t = open('l32-am');
  const sc = t.find('scope');
  near(t.ans(0), 0.5, 0.001, 'm');
  near(t.ans(1), 6, 0.001, 'V_max');
  t.run(0.3);
  near(t.ans(2), 2 * t.ans(1), 0.03, 'tepe-tepe = 2·V_max');
  near(-scopeWin(t.ctx, sc, 1, 0.04).lo, t.ans(1), 0.01, 'negatif tepe = V_max');
  // RC çok küçük: çıkış taşıyıcıyı izler, sıfıra iner
  assert.ok(scopeWin(t.ctx, sc, 2, 0.04).lo < 0.2, 'başta taşıyıcı dalgacığı');
  t.not(3);
  t.not(5);
  t.set(t.lab('C'), { capacitance: 0.47 });
  t.run(0.4);
  t.ok(3, 'RC = 4,7 ms');
  const w = scopeWin(t.ctx, sc, 2, 0.04);
  near(t.ans(4), w.hi - w.lo, 0.02, 'CH2 tepe-tepe');
  near(t.ans(4), 4, 0.12, 'tepe-tepe ≈ 2·m·A_c');
  near(scopeFit(t.ctx, sc, 2, 25).amp, 2, 0.18, '25 Hz bileşeni ≈ m·A_c');
  near((w.hi - w.lo) / (w.hi + w.lo), 0.5, 0.15, 'zarftan m');
  t.not(5);
  t.set(t.lab('Alt yan bant'), { amplitude: 2 });
  t.not(5);
  t.set(t.lab('Üst yan bant'), { amplitude: 2 });
  t.run(0.3);
  t.ok(5, 'm = 1');
  assert.ok(scopeWin(t.ctx, sc, 2, 0.04).lo < 0.4, 'zarf sıfıra iniyor');
  // RC çok büyük: köşegen kırpılma (tahmin sorusu)
  t.set(t.lab('Alt yan bant'), { amplitude: 1 });
  t.set(t.lab('Üst yan bant'), { amplitude: 1 });
  t.set(t.lab('C'), { capacitance: 4.7 });
  t.run(0.5);
  assert.ok(!t.l.steps[3].check(t.ctx), 'RC = 47 ms kabul edilmez');
  assert.ok(scopeFit(t.ctx, sc, 2, 25).amp < 1.1, 'köşegen kırpılma mesajı zayıflatır');
  assert.equal(t.l.steps[6].answer, 1);
});

test('32.2 kanal seçimi: f₀, Q, bastırma, bant genişliği ve yeniden ayar', () => {
  const t = open('l32-kanal');
  const sc = t.find('scope');
  near(t.ans(0), 503.29, 0.001, 'f₀');
  near(t.ans(1), 9.583, 0.001, 'Q');
  near(t.ans(3), 23.07, 0.005, 'bastırma dB');
  t.run(0.4);
  const a = t.ans(2);
  const hA = 1 / Math.hypot(1, t.ans(1) * (500 / t.ans(0) - t.ans(0) / 500));
  near(a, ((2 * 220) / 330) * hA, 0.02, 'A genliği = hesap');
  const b0 = scopeFit(t.ctx, sc, 2, 1000).amp;
  assert.ok(Math.abs(20 * Math.log10(a / b0) - t.ans(3)) < 2.5, `bastırma ölçümü ${20 * Math.log10(a / b0)} dB`);
  t.not(4);
  t.not(5);
  t.set(t.lab('R'), { resistance: 560 });
  t.run(0.3);
  t.ok(4, 'BW ≈ 107 Hz');
  t.not(5);
  t.set(t.lab('R'), { resistance: 2200 });
  t.not(4);
  t.set(t.lab('R'), { resistance: 560 });
  t.set(t.lab('C'), { capacitance: 0.0253 });
  t.run(0.4);
  t.ok(4);
  t.ok(5, 'B’ye ayarlı');
  near(t.ans(6), (2 * 560) / 670, 0.08, 'B genliği ≈ 2·R/R_t');
  assert.ok(t.ans(6) > 5 * scopeFit(t.ctx, sc, 2, 500).amp, 'A bastırıldı');
  t.set(t.lab('C'), { capacitance: 0.047 });
  t.not(5);
});

test('32.3 PWM: D = %25, ortalama = D·V, mesajın geri kazanılması ve süzgeç seçimi', () => {
  const t = open('l32-pwm');
  const sc = t.find('scope');
  near(t.ans(0), 25, 0.001, 'D');
  near(t.ans(1), 1.25, 0.001, 'ortalama');
  t.run(0.5);
  near(t.ans(2), t.ans(1), 0.03, 'ölçülen ortalama = D·V');
  near(scopeWin(t.ctx, sc, 1, 0.2).avg, 1.25, 0.03, 'PWM ortalaması');
  for (const i of [3, 4, 6]) t.not(i);
  const m = t.lab('Mesaj');
  t.set(m, { offset: 2.9 });
  t.run(0.5);
  t.ok(3, 'ortalama 3 V');
  near(t.ans(2), 3, 0.03, '3 V');
  t.not(4);
  t.set(m, { amplitude: 1, offset: 2.5, freq: 5 });
  t.run(0.8);
  t.not(3);
  t.ok(4, '5 Hz mesaj');
  near(t.ans(5), 1.25, 0.07, 'geri kazanılan genlik ≈ 1,25 V');
  t.not(6);
  const ripple0 = scopeWin(t.ctx, sc, 2, 0.002);
  assert.ok(ripple0.hi - ripple0.lo > 0.4, 'başta dalgacık büyük');
  t.set(t.lab('C'), { capacitance: 1 });
  t.run(0.8);
  t.ok(6, 'C = 1 µF');
  const ripple1 = scopeWin(t.ctx, sc, 2, 0.002);
  assert.ok(ripple1.hi - ripple1.lo < 0.22, `dalgacık ${ripple1.hi - ripple1.lo}`);
  assert.ok(t.ans(5) > 1.05, 'mesaj zayıflamadı');
  t.set(t.lab('C'), { capacitance: 4.7 });
  t.not(6);
});

test('32.4 FSK: tank ayarı, zarf gecikmesi ve bit hızı', () => {
  const t = open('l32-fsk');
  const s1 = t.lab('Veri / Çıkış');
  near(t.ans(0), 1591.5, 0.001, 'f₀');
  near(t.ans(3), 50, 0.001, 'T_b');
  near(t.ans(4), 4.43, 0.02, 'gecikme hesabı');
  t.run(0.35);
  t.not(1);
  t.not(6);
  assert.equal(risingEdges(t.ctx, s1, 2, 0.2), 0, 'başta bit çözülmüyor');
  t.set(t.lab('Mark'), { freq: 1592 });
  t.run(0.45);
  t.ok(1, 'mark = f₀');
  near(t.ans(2), 1.69, 0.04, 'zarf tepe');
  near(t.ans(5), t.ans(4), 0.08, 'ölçülen gecikme = hesap');
  t.not(6);
  t.set(t.lab('Veri'), { freq: 25 });
  t.run(0.4);
  t.not(6);
  t.set(t.lab('C_e'), { capacitance: 0.047 });
  t.run(0.4);
  t.ok(6, '50 bit/s, C_e = 47 nF');
  assert.ok(bitAgreement(t.ctx, s1, 0.2) > 0.85);
});

test('32.5 gürültü: SNR, histerezis çoklu geçişi önler, eşlik biti hatayı sezer', () => {
  const t = open('l32-gurultu');
  const sc = t.find('scope');
  t.run(0.35);
  near(t.ans(0), 0.4 / Math.SQRT2, 0.01, 'gürültü RMS');
  near(t.ans(1), 20 * Math.log10(1.5 / t.ans(0) / Math.SQRT2), 0.01, 'SNR ölçümle uyumlu');
  near(t.ans(1), 11.48, 0.002, 'SNR dB');
  near(t.ans(3), 52.5, 0.001, 'R_f sınırı');
  near(t.ans(5), 29.9, 0.002, 'Shannon');
  assert.ok(t.ans(2) >= 8, `gürültülü kenar sayısı ${t.ans(2)}`);
  t.not(4);
  t.not(6);
  const rf = t.lab('R_f');
  t.set(rf, { resistance: 220000 });
  t.not(4); // histerezis gürültünün tepe-tepe değerinden küçük
  t.set(rf, { resistance: 10000 });
  t.not(4); // histerezis sinyali aşıyor
  t.set(rf, { resistance: 47000 });
  t.run(0.35);
  t.ok(4, 'R_f = 47 kΩ');
  assert.equal(t.ans(2), 5, 'temiz 5 darbe');
  assert.equal(risingEdges(t.ctx, sc, 2, 0.1), 5);
  // eşlik biti
  const b = t.find('uno');
  const serial = () => t.sim.states.get(b.id).serial.map(String);
  assert.ok(!serial().some((s) => s.includes('Hata')), 'başta alıcı denetimi yok');
  b.props.code = t.l.steps[6].solution;
  t.sim.changed();
  t.run(0.3);
  t.ok(6, 'tek bit hatası sezildi');
  // iki bit hatası sezilemez
  b.props.code = t.l.steps[6].solution.replace('0x04', '0x06');
  t.sim.changed();
  t.run(0.3);
  assert.equal(serial().at(-1), 'Hata yok', `iki bit: ${serial().slice(-3).join('|')}`);
});
