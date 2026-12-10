// p6a projeleri (Temel, Breadboard, Ölçüm, Mini projeler): her biri kurulur, 2 s hatasız çalışır,
// hiçbir parça yanmaz ve en az bir beklenen davranışı gösterir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as MINE, META as MY_META, EN } from '../src/presets-p6a.js';
import { PROJECTS, META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const GROUPS = ['Temel', 'Breadboard', 'Ölçüm', 'Mini projeler'];

function setup(name) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const R = (comp) => sim.result.comp.get(comp.id);
  const I = (comp) => Math.abs(R(comp)?.I ?? 0);
  const V = (comp) => R(comp)?.V ?? 0;
  const ledOn = (led) => I(led) > 0.002;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const board = c.components.find((x) => getPart(x.type).board);
  const serial = () => sim.states.get(board.id).serial;
  const has = (s) => serial().some((l) => String(l).includes(s));
  const scope = (ch, span = 0.05) => {
    const buf = sim.states.get(find('scope').id).buf;
    const t1 = buf[buf.length - 1][0];
    const v = buf.filter((b) => b[0] >= t1 - span && b[ch] != null).map((b) => b[ch]);
    return { lo: Math.min(...v), hi: Math.max(...v) };
  };
  return { c, sim, run, find, R, I, V, ledOn, set, board, serial, has, scope };
}

const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b}`);

test('p6a: her gruba 5 proje, adlar benzersiz, META ve EN eksiksiz', () => {
  for (const g of GROUPS) assert.equal(MINE.filter((p) => p.group === g).length, 5, g);
  assert.equal(MINE.length, 20);
  const all = PROJECTS.map((p) => p.name);
  assert.equal(new Set(all).size, all.length, 'katalogda adlar benzersiz');
  const lessons = new Set(LESSONS.map((l) => l.id));
  for (const p of MINE) {
    assert.ok(all.includes(p.name), p.name);
    const m = MY_META[p.name];
    assert.ok(m && m.desc && [1, 2].includes(m.lvl), `${p.name} META`);
    assert.equal(META[p.name], m);
    assert.ok(lessons.has(m.lesson), `${p.name}: ders ${m.lesson}`);
    assert.ok(EN[p.name] && EN[m.desc], `${p.name} İngilizcesi`);
  }
});

test('p6a: hepsi 2 sn hatasız çalışır, hiçbir parça yanmaz', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    if (x.board) assert.equal(x.sim.states.get(x.board.id).error, null, `${p.name}: ${x.sim.states.get(x.board.id).error?.message}`);
    for (const k of x.c.components) assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.type} yandı`);
  }
});

// ---------------------------------------------------------------- Temel

test('gerilim bölücü: voltmetre 9·1/3,2 V gösterir', () => {
  const x = setup('Gerilim bölücü (voltmetreyle)');
  x.run(0.5);
  near(x.V(x.find('voltmeter')), (9 * 1000) / 3200, 0.02, 'Vout');
});

test('merdiven otomatiği: her iki anahtar lambayı değiştirir', () => {
  const x = setup('Merdiven otomatiği (iki komütatör)');
  const lamp = x.find('lamp');
  x.run(0.3);
  assert.ok(x.I(lamp) > 0.25, 'başta yanık');
  x.set(x.find('spdt', 0), { toB: true });
  x.run(0.3);
  assert.ok(x.I(lamp) < 1e-3, 'alt kattan söndü');
  x.set(x.find('spdt', 1), { toB: true });
  x.run(0.3);
  assert.ok(x.I(lamp) > 0.25, 'üst kattan yandı');
});

test('seri/paralel piller: ampullerde ≈3 V ve ≈1,5 V', () => {
  const x = setup('Pilleri seri ve paralel bağlama');
  x.run(0.5);
  near(x.V(x.find('voltmeter', 0)), 3, 0.05, 'seri');
  near(x.V(x.find('voltmeter', 1)), 1.5, 0.05, 'paralel');
  assert.ok(x.I(x.find('lamp', 0)) > 1.8 * x.I(x.find('lamp', 1)));
});

test('sigorta: normalde sağlam, kısa devrede atar ve ampul söner', () => {
  const x = setup('Sigorta ve kısa devre');
  const lamp = x.find('lamp');
  x.run(0.5);
  assert.ok(x.I(lamp) > 0.25 && !x.find('fuse').props.blown);
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  assert.ok(x.find('fuse').props.blown, 'sigorta atmalı');
  x.set(x.find('button'), { pressed: false });
  x.run(0.3);
  assert.ok(x.I(lamp) < 1e-3, 'ampul sönmeli');
});

test('kondansatörlü LED: anahtar açılınca bir süre yanar, sonra söner', () => {
  const x = setup('Kondansatörle yavaş sönen LED');
  const led = x.find('led');
  x.run(2);
  assert.ok(x.ledOn(led));
  x.set(x.find('switch'), { closed: false });
  x.run(1);
  assert.ok(x.ledOn(led), '1 s sonra hâlâ yanık');
  x.run(12);
  assert.ok(x.I(led) < 5e-4, 'sonunda söner');
});

// ---------------------------------------------------------------- Breadboard

test('potansiyometreyle LED: akım ~1 mA ile ~20 mA arasında', () => {
  const x = setup('Potansiyometreyle LED parlaklığı');
  const led = x.find('led');
  x.set(x.find('potentiometer'), { position: 0 });
  x.run(0.3);
  const hi = x.I(led);
  x.set(x.find('potentiometer'), { position: 100 });
  x.run(0.3);
  const lo = x.I(led);
  assert.ok(hi > 0.015 && hi < 0.025, `en parlak ${hi}`);
  assert.ok(lo > 0.0003 && lo < 0.0012, `en sönük ${lo}`);
});

test('diyot yönü: yalnız doğru yöndeki LED yanar', () => {
  const x = setup('Diyotun iletim yönü (iki LED)');
  x.run(0.5);
  assert.ok(x.ledOn(x.find('led', 0)));
  assert.ok(x.I(x.find('led', 1)) < 1e-5);
});

test('VE / VEYA: doğruluk tablosu', () => {
  const x = setup('Butonlarla VE / VEYA');
  const [a1, a2, o1, o2] = [0, 1, 2, 3].map((i) => x.find('button', i));
  const andLed = x.find('led', 0);
  const orLed = x.find('led', 1);
  for (const [A, B] of [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ]) {
    x.set(a1, { pressed: A });
    x.set(a2, { pressed: B });
    x.set(o1, { pressed: A });
    x.set(o2, { pressed: B });
    x.run(0.2);
    assert.equal(x.ledOn(andLed), A && B, `VE ${A} ${B}`);
    assert.equal(x.ledOn(orLed), A || B, `VEYA ${A} ${B}`);
  }
});

test('transistörlü evirici: buton basılınca LED söner', () => {
  const x = setup('Transistörlü evirici (DEĞİL kapısı)');
  const led = x.find('led');
  x.run(0.3);
  assert.ok(x.ledOn(led), 'giriş 0 → çıkış 1');
  x.set(x.find('button'), { pressed: true });
  x.run(0.3);
  assert.ok(x.I(led) < 1e-4, 'giriş 1 → çıkış 0');
});

test('RGB + DIP: her anahtar kendi rengini açar', () => {
  const x = setup('DIP anahtarla RGB renk karıştırma');
  const rgb = x.find('rgbled');
  const dip = x.find('dipswitch');
  x.run(0.3);
  let c = x.R(rgb).rgb;
  assert.ok(c[0] > 0.3 && c[1] === 0 && c[2] > 0.3, `mor: ${c}`);
  x.set(dip, { s1: false, s2: true, s3: false });
  x.run(0.3);
  c = x.R(rgb).rgb;
  assert.ok(c[0] === 0 && c[1] > 0.3 && c[2] === 0, `yeşil: ${c}`);
});

// ---------------------------------------------------------------- Ölçüm

test('pil iç direnci: ölçümlerden r ≈ 1,5 Ω', () => {
  const x = setup('Pilin iç direncini ölç');
  const mm = x.find('multimeter');
  x.run(0.3);
  const E = x.R(mm).reading.value;
  near(E, 9, 0.01, 'yüksüz');
  x.set(x.find('switch'), { closed: true });
  x.run(0.3);
  const Vl = x.R(mm).reading.value;
  const I = x.I(x.find('ammeter'));
  near(Vl, 8.72, 0.01, 'yüklü');
  near(I, 0.186, 0.02, 'akım');
  near((E - Vl) / I, 1.5, 0.05, 'r');
});

test('LED I–V: akım 20 kat artarken gerilim 0,5 V’tan az artar', () => {
  const x = setup('LED akım–gerilim ölçümü');
  const pot = x.find('potentiometer');
  const am = x.find('ammeter');
  const vm = x.find('voltmeter');
  x.set(pot, { position: 0 });
  x.run(0.3);
  const [I1, V1] = [x.I(am), x.V(vm)];
  x.set(pot, { position: 70 });
  x.run(0.3);
  const [I2, V2] = [x.I(am), x.V(vm)];
  assert.ok(I1 > 0.02 && I2 < 0.0012 && I2 > 0.0008, `${I1} ${I2}`);
  assert.ok(V1 - V2 > 0.05 && V1 - V2 < 0.5, `${V1} ${V2}`);
  assert.ok(V2 > 1.5 && V1 < 2.4);
});

test('AC: osiloskopta ≈10 V tepe-tepe, multimetre ≈3,54 V RMS', () => {
  const x = setup('AC gerilim: tepe, tepe-tepe ve RMS');
  x.run(2);
  const s = x.scope(1);
  near(s.hi - s.lo, 10, 0.03, 'Vpp');
  near(x.R(x.find('multimeter')).reading.value, 5 / Math.SQRT2, 0.03, 'RMS');
});

test('yarım dalga: çıkış negatife inmez, tepe ~5,2 V', () => {
  const x = setup('Yarım dalga doğrultma (osiloskop)');
  x.run(2);
  const inp = x.scope(1);
  const out = x.scope(2);
  assert.ok(inp.lo < -5.5, 'giriş negatif yarım dalgayı içerir');
  assert.ok(out.lo > -0.05, `çıkış negatife inmez (${out.lo})`);
  near(out.hi, 5.2, 0.05, 'çıkış tepesi');
});

test('multimetre Ω: 2,1 kΩ okur', () => {
  const x = setup('Multimetreyle eşdeğer direnç');
  x.run(0.3);
  near(x.R(x.find('multimeter')).reading.value, 2100, 0.01, 'Req');
});

// ---------------------------------------------------------------- Mini projeler

test('kapı açık uyarısı: 2 s’den uzun açık kalınca uyarır', () => {
  const x = setup('Kapı açık uyarısı (reed + buzzer)');
  x.run(1);
  assert.ok(!x.has('UYARI'));
  x.set(x.find('reed'), { magnet: false });
  x.run(1);
  assert.ok(x.has('Kapi acildi') && !x.has('UYARI'), 'hemen uyarmaz');
  x.run(2);
  assert.ok(x.has('UYARI: kapi acik kaldi!'));
  let on = false;
  for (let k = 0; k < 30; k++) {
    x.run(1 / 60);
    on ||= x.ledOn(x.find('led'));
  }
  assert.ok(on, 'LED yanıp söner');
  x.set(x.find('reed'), { magnet: true });
  x.run(1);
  assert.ok(x.has('Kapi kapandi'));
});

test('ziyaretçi sayacı: 5 geçişte DOLU, kırmızı LED yanar', () => {
  const x = setup('Ziyaretçi sayacı (IR engel sensörü)');
  const ir = x.find('irobstacle');
  x.run(0.5);
  for (let k = 0; k < 5; k++) {
    x.set(ir, { obstacle: true });
    x.run(0.4);
    x.set(ir, { obstacle: false });
    x.run(0.4);
  }
  assert.ok(x.has('Ziyaretci: 5'));
  assert.ok(!x.has('Ziyaretci: 6'));
  assert.ok(x.has('DOLU'));
  assert.ok(x.ledOn(x.find('led', 1)), 'kırmızı LED');
});

test('gece lambası: karanlıkta yanar, aydınlıkta söner', () => {
  const x = setup('Otomatik gece lambası (LDR + PWM)');
  const led = x.find('led');
  x.run(1);
  assert.ok(x.ledOn(led), 'karanlıkta yanık');
  x.set(x.find('ldr'), { lux: 800 });
  x.run(1);
  assert.ok(x.I(led) < 1e-4, 'aydınlıkta sönük');
  assert.match(String(x.serial().at(-1)), /Parlaklik: 0$/);
});

test('kapı zili: butona basınca ding-dong ve sayaç', () => {
  const x = setup('Kapı zili (buton + melodi)');
  const btn = x.find('button');
  x.run(0.5);
  for (let k = 0; k < 2; k++) {
    x.set(btn, { pressed: true });
    x.run(0.3);
    x.set(btn, { pressed: false });
    x.run(1);
  }
  assert.ok(x.has('Ding-dong! Zil sayisi: 2'));
  assert.ok(!x.has('Zil sayisi: 3'));
});

test('su deposu: seviye arttıkça LED çubuğu dolar, doluyken uyarır', () => {
  const x = setup('Su deposu seviye göstergesi');
  const [g, y, r] = [0, 1, 2].map((i) => x.find('led', i));
  x.set(x.find('waterlevel'), { depth: 0 });
  x.run(1);
  assert.ok(!x.ledOn(g) && !x.ledOn(y) && !x.ledOn(r));
  assert.ok(x.has('BOS'));
  x.set(x.find('waterlevel'), { depth: 15 });
  x.run(1);
  assert.ok(x.ledOn(g) && x.ledOn(y) && !x.ledOn(r));
  x.set(x.find('waterlevel'), { depth: 38 });
  x.run(1);
  assert.ok(x.ledOn(g) && x.ledOn(y) && x.ledOn(r));
  assert.ok(x.has('DOLU'));
});
