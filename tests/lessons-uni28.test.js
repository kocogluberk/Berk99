// Seviye 28 (Sayısal Elektronik) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı değişiklik uygulanır,
// görev adımlarının erken geçmediği ve çözümle geçtiği, ölçümlerin el hesabına uyduğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { L28 } from '../src/lessons/l28.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { loadAllTheory } from '../src/lessons/index.js';

await loadAllTheory(); // konu anlatımı tembel yüklenir

function open(id) {
  const l = L28.find((q) => q.id === id);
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
    run(0.1);
  };
  const ok = (i, msg) => assert.ok(l.steps[i].check(ctx), `${id} adım ${i + 1} ${msg || ''}`);
  const not = (i) => assert.ok(!l.steps[i].check(ctx), `${id} adım ${i + 1} erken geçti`);
  const ans = (i) => (typeof l.steps[i].answer === 'function' ? l.steps[i].answer(ctx) : l.steps[i].answer);
  const lit = (label) => Math.abs(sim.result.comp.get(lab(label).id)?.I ?? 0) >= 0.003;
  /** Bir kablonun (a ucu → eski uç) eski ucunu yeni terminale taşı: "kabloyu sök, şuraya bağla" */
  const rewire = (a, from, to) => {
    const same = (p, q) => p.id === q.id && p.t === q.t;
    const w = c.wires.find((q) => (same(q.a, a) && same(q.b, from)) || (same(q.b, a) && same(q.a, from)));
    assert.ok(w, `${id}: taşınacak kablo bulunamadı`);
    if (same(w.a, from)) w.a = { ...to };
    else w.b = { ...to };
    sim.changed();
    run(0.1);
  };
  run(0.1);
  return { l, c, sim, ctx, run, find, lab, set, ok, not, ans, lit, rewire };
}
const near = (a, b, rel, m = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * rel, 1e-9), `${m} ${a} ≉ ${b}`);
const pin = (u, t) => ({ id: u.id, t });

test('seviye 28: 5 ders, biçim denetimleri', () => {
  assert.equal(L28.length, 5);
  const ids = new Set();
  for (const l of L28) {
    assert.ok(!ids.has(l.id));
    ids.add(l.id);
    assert.equal(l.level, 28);
    assert.ok(l.id.startsWith('l28-') && l.title.startsWith('28.'));
    assert.ok(l.tagline && l.duration && l.parts.length && l.setupText);
    assert.ok(l.goals.length >= 3 && l.goals.length <= 4, `${l.id} hedefler`);
    assert.ok(l.theory.length >= 4, `${l.id} teori`);
    assert.ok(l.steps.length >= 5 && l.steps.length <= 7, `${l.id} adımlar`);
    assert.equal(l.quiz.length, 4, `${l.id} sınav`);
    assert.ok(l.summary.length >= 2);
    for (const q of l.quiz) assert.ok(q.answer >= 0 && q.answer < q.options.length && q.explain);
    for (const s of l.steps) {
      const k = s.kind || 'do';
      assert.ok(['do', 'measure', 'calc', 'observe', 'predict'].includes(k), `${l.id} adım türü ${k}`);
      if (k === 'do') assert.equal(typeof s.check, 'function');
      if (k === 'calc') assert.ok(Number.isFinite(s.answer), `${l.id} calc`);
      if (k === 'measure') assert.equal(typeof s.answer, 'function');
      if (k === 'predict') assert.ok(s.answer >= 0 && s.answer < s.options.length);
      assert.ok(s.why, `${l.id}: neden açıklaması yok`);
    }
    assert.ok(l.steps.some((s) => s.kind === 'calc') && l.steps.some((s) => s.kind === 'measure') && l.steps.some((s) => !s.kind), `${l.id} adım karışımı`);
    // başlangıç devresi hatasız çalışır, hiçbir görev başta geçmez, uyarı (boşta giriş vb.) yok
    const c = l.setup();
    const sim = new Simulation(c);
    for (let k = 0; k < 30; k++) sim.advance(1 / 60);
    const ctx = { circuit: c, sim };
    for (const comp of c.components) {
      assert.ok(!comp.props.burned && !comp.props.blown, `${l.id}: ${comp.label} başta yanık`);
      const def = getPart(comp.type);
      const w = def.warn?.(comp, sim.states.get(comp.id) || {}, sim.result.comp.get(comp.id) || {});
      assert.ok(!w, `${l.id}: ${w}`);
    }
    for (const s of l.steps) {
      if (s.check) assert.ok(!s.check(ctx), `${l.id}: "${s.text.slice(0, 30)}" başta geçiyor`);
      if (typeof s.answer === 'function') assert.ok(Number.isFinite(s.answer(ctx)));
    }
  }
});

test('28.1 iki bitlik toplayıcı: elde zinciri onarılınca doğru toplar', () => {
  const t = open('l28-toplayici');
  const dip = t.find('dipswitch');
  near(t.ans(2), t.ans(1), 0, '01 + 10 = 3');
  t.not(3);
  t.set(dip, { s3: false, s4: true });
  t.ok(3);
  assert.equal(t.ans(2), 0, 'elde kopukken 1 + 1 = 0 görünür');
  t.not(5);
  const an = t.lab('U2 (VE)');
  // yalnız kablo eklemek yetmez (GND kablosu duruyor)
  const extra = t.c.addWire(pin(an, 2), pin(an, 9), 0xffffff);
  t.sim.changed();
  t.run(0.1);
  t.not(5);
  t.c.removeWire(extra.id);
  t.rewire(pin(an, 9), pin(t.find('ground'), 0), pin(an, 2));
  t.ok(5);
  assert.equal(t.ans(2), 2);
  t.not(6);
  // bütün 16 giriş birleşimi doğru toplanır
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      t.set(dip, { s1: !!(a & 2), s2: !!(a & 1), s3: !!(b & 2), s4: !!(b & 1) });
      assert.equal(t.ans(2), a + b, `${a} + ${b}`);
    }
  }
  t.ok(6);
  assert.equal(t.ans(0), 0b1011);
});

test('28.2 NAND çoklayıcı ve 2→4 kod çözücü', () => {
  const t = open('l28-mux');
  const dip = t.find('dipswitch');
  assert.ok(t.lit('Y'), 'S = 0 → Y = D0 = 1');
  t.not(1);
  t.set(dip, { s3: true });
  t.ok(1);
  t.not(2);
  t.set(dip, { s1: false, s2: true });
  t.ok(2);
  t.not(4);
  t.set(dip, { s3: false, s4: true });
  t.ok(4);
  near(t.ans(5), t.ans(3), 0, 'etkin çıkış = 2');
  // tam doğruluk tablosu: Y = S ? D1 : D0, kod çözücü = 2·A1 + A0
  for (let v = 0; v < 16; v++) {
    const [d0, d1, s, a1] = [1, 2, 4, 8].map((m) => !!(v & m));
    t.set(dip, { s1: d0, s2: d1, s3: s, s4: a1 });
    assert.equal(t.lit('Y'), s ? d1 : d0, `mux ${v}`);
    assert.equal(t.ans(5), 2 * a1 + (s ? 1 : 0), `kod çözücü ${v}`);
  }
  assert.equal(t.c.components.filter((k) => k.type === 'hc00').length, 1);
  assert.equal(t.ans(6), 4);
});

test('28.3 SR mandal tutar, D flip-flop yalnız kenarda örnekler', () => {
  const t = open('l28-mandal');
  const dip = t.find('dipswitch');
  assert.ok(!t.lit('Q') && t.lit('Q̅'), 'R = 1 → Q = 0');
  t.set(dip, { s2: false });
  assert.ok(!t.lit('Q') && t.lit('Q̅'), '00: 0’ı tutar');
  t.not(0);
  t.not(2);
  t.set(dip, { s1: true });
  t.ok(0);
  t.not(2);
  t.set(dip, { s1: false });
  t.ok(2);
  assert.equal(t.lit('Q') ? 1 : 0, t.ans(1), 'Q⁺ = S + R̅Q');
  t.run(1);
  t.ok(2, 'kalıcı');
  // yasak giriş: iki çıkış da 0; tek tek bırakınca belirli duruma döner
  t.set(dip, { s1: true, s2: true });
  assert.ok(!t.lit('Q') && !t.lit('Q̅'), 'S = R = 1 → Q = Q̅ = 0');
  assert.equal(t.l.steps[3].answer, 1);
  t.set(dip, { s1: false });
  t.set(dip, { s2: false });
  assert.ok(!t.lit('Q') && t.lit('Q̅'));
  // D flip-flop
  t.not(4);
  t.set(dip, { s3: true });
  t.ok(4);
  t.not(5);
  t.set(dip, { s4: true });
  t.ok(5);
  t.set(dip, { s3: false });
  assert.equal(t.ans(6), 1, 'CLK = 1 iken D değişse de Q kalır');
  t.set(dip, { s4: false });
  assert.equal(t.ans(6), 1, 'düşen kenarda değişmez');
  t.set(dip, { s4: true });
  assert.equal(t.ans(6), 0, 'sonraki yükselen kenarda D = 0 alınır');
});

test('28.4 kaydırmalı yazmaç her kenarda bir kat kaydırır, Johnson f/8 verir', () => {
  const t = open('l28-kaydirma');
  const dip = t.find('dipswitch');
  const pat = () => ['Q₀', 'Q₁', 'Q₂', 'Q₃'].map((n) => (t.lit(n) ? 1 : 0)).join('');
  t.run(1);
  assert.equal(pat(), '0000');
  t.not(1);
  Object.assign(dip.props, { s1: true });
  t.sim.changed();
  // 4 Hz: her 0,25 s’de bir kat
  const seen = [];
  for (let k = 0; k < 90; k++) {
    t.sim.advance(1 / 60);
    const p = pat();
    if (seen.at(-1) !== p) seen.push(p);
  }
  assert.deepEqual(seen.filter((p) => p !== '0000'), ['1000', '1100', '1110', '1111'], 'tek kenarda tek kat');
  near(seen.filter((p) => p !== '0000').length, t.ans(0), 0, '4 kenar');
  t.ok(1);
  t.not(3);
  const [u1, u2] = [t.lab('U1 (Q₀, Q₁)'), t.lab('U2 (Q₂, Q₃)')];
  t.rewire(pin(u1, 1), pin(dip, 7), pin(u2, 7));
  t.ok(3);
  const cyc = [];
  for (let k = 0; k < 60 * 4; k++) {
    t.sim.advance(1 / 60);
    const p = pat();
    if (cyc.at(-1) !== p) cyc.push(p);
  }
  assert.equal(new Set(cyc).size, 8, `Johnson 8 durum: ${cyc.join(' ')}`);
  t.run(6);
  near(t.ans(5), t.ans(4), 0.03, 'Q₃ frekansı = 4/8 Hz');
  assert.equal(t.ans(6), 16 - new Set(cyc).size);
});

test('28.5 senkron mod-4 sayıcı → mod-3 sayıcı', () => {
  const t = open('l28-senkron');
  const st = () => `${t.lit('Q₁') ? 1 : 0}${t.lit('Q₀') ? 1 : 0}`;
  const cycle = (secs) => {
    const s = [];
    for (let k = 0; k < 60 * secs; k++) {
      t.sim.advance(1 / 60);
      if (s.at(-1) !== st()) s.push(st());
    }
    return s;
  };
  const a = cycle(3).join(' ');
  assert.ok(a.includes('00 01 10 11 00 01 10 11'), `mod-4: ${a}`);
  t.run(4);
  near(t.ans(1), t.ans(0), 0.03, 'Q₁ = 3/4 Hz');
  assert.equal(t.l.steps[2].answer, 0);
  t.not(3);
  t.not(4);
  const ff = t.find('hc74');
  t.rewire(pin(ff, 11), pin(t.find('hc86'), 2), pin(ff, 4));
  t.ok(3);
  t.not(4);
  t.rewire(pin(ff, 1), pin(ff, 5), pin(t.find('hc02'), 0));
  t.ok(4);
  const b = cycle(4).join(' ');
  assert.ok(b.includes('00 01 10 00 01 10 00'), `mod-3: ${b}`);
  assert.ok(!b.slice(6).includes('11'), 'kullanılmayan durum döngüde yok');
  // Z yalnız 00 durumunda yanar
  for (let k = 0; k < 60; k++) {
    t.sim.advance(1 / 60);
    assert.equal(t.lit('Z'), st() === '00');
  }
  t.run(6);
  near(t.ans(6), t.ans(5), 0.03, 'Q₁ = 3/3 Hz');
});
