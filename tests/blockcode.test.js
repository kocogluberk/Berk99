// Blok kodlama: her blok geçerli C üretir, üretilen kod simülatörde çalışır, bozuk program süzülür.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKS, CAT_ORDER, CATS, make, emptyProgram, cleanProgram, countBlocks, usable, walk } from '../src/blockcode/blocks.js';
import { generate, blockAtLine, lint, ident, bare } from '../src/blockcode/gen.js';
import { robotProfile } from '../src/blockcode/profile.js';
import { starterRobot, starterDrone } from '../src/blockcode/starters.js';
import { schoolRobot } from '../src/school/robots.js';
import { parseC } from '../src/mcu/cparser.js';
import { MissionRun } from '../src/drone/mission.js';
import { PRESETS } from '../src/drone/catalog.js';
import { PROJECTS } from '../src/projects.js';
import { runRobot } from './robot-kit.js';

const FULL = {
  ok: true, board: 'uno',
  left: { en: '5', fwd: '7', back: '8' }, right: { en: '6', fwd: '9', back: '10' },
  lines: ['A0', 'A1'], array: ['A0', 'A1', 'A2', 'A3', 'A4'],
  sonars: [{ dir: 'on', trig: '12', echo: '13' }, { dir: 'sag', trig: '4', echo: '11' }, { dir: 'sol', trig: 'A4', echo: 'A5' }],
  encoders: ['2', '3'], ldrs: ['A2', 'A3'], bumpers: ['4', '11'], buttons: ['12'], leds: [], buzzer: '4', servo: '9', color: false, ir: null,
};

/** Tek bloğu uygun yere koyan program */
function wrap(target, t) {
  const d = BLOCKS[target][t];
  const P = emptyProgram(target);
  P.vars = ['x'];
  P.fns = [{ name: 'kare çiz', body: [] }];
  const over = {};
  for (const [k, s] of Object.entries(d.args)) if (s.type === 'fn') over[k] = 'kare çiz';
  const b = make(target, t, over);
  if (d.kind === 'num') P.loop = [make(target, 'ata', { v: 'x', x: b })];
  else if (d.kind === 'bool') P.loop = [make(target, 'eger', { k: b, b: [make(target, 'bekle')] })];
  else if (t === 'cik') P.loop = [make(target, 'tekrar', { b: [b] })];
  else P.loop = [b];
  return P;
}

for (const target of ['robot', 'drone']) {
  test(`${target}: her blok derlenen C üretir, adı ve İngilizcesi var`, () => {
    for (const [t, d] of Object.entries(BLOCKS[target])) {
      assert.ok(CATS[d.cat] && CAT_ORDER[target].includes(d.cat), `${t}: kategori ${d.cat}`);
      assert.ok(d.label && d.en, `${t}: ad`);
      const slots = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
      assert.equal(slots(d.label), slots(d.en), `${t}: Türkçe ve İngilizce girişler aynı olmalı`);
      assert.equal(slots(d.label), Object.keys(d.args).sort().join(), `${t}: girişler`);
      const r = generate(wrap(target, t), FULL);
      assert.doesNotThrow(() => parseC(r.code, { intBits: target === 'drone' ? 32 : 16 }), `${t}:\n${r.code}`);
      assert.deepEqual(r.warn, [], t);
      assert.ok(!/undefined|NaN|\[object/.test(r.code), `${t}:\n${r.code}`);
    }
  });
}

test('C satırı en içteki bloğa eşlenir', () => {
  const ic = make('robot', 'ileri', { v: 40 });
  const P = emptyProgram('robot');
  const dis = make('robot', 'tekrar', { n: 3, b: [ic, make('robot', 'bekle', { s: 1 })] });
  P.start = [dis, make('robot', 'dur')];
  const r = generate(P, FULL);
  const rows = r.code.split('\n');
  const no = (re) => rows.findIndex((s) => re.test(s)) + 1;
  assert.equal(blockAtLine(r, no(/motorlar\(40, 40\)/)), ic);
  assert.equal(blockAtLine(r, no(/for \(/)), dis);
  assert.equal(blockAtLine(r, no(/void setup/)), null);
  assert.equal(countBlocks(P), 4);
});

test('iç içe işlemlerde öncelik parantezle korunur', () => {
  const P = emptyProgram('drone');
  P.vars = ['a'];
  const h = (a, op, b) => make('drone', 'hesap', { a, op, b });
  P.start = [make('drone', 'ata', { v: 'a', x: h(h(2, '+', 3), '*', h(10, '-', 4)) }), make('drone', 'yaz', { m: 'a=', x: make('drone', 'deger', { v: 'a' }) })];
  const run = new MissionRun(PRESETS.f450, 'halka', generate(P).code);
  run.step(0.3);
  assert.equal(run.error, null, run.error?.message);
  assert.match(run.serial.map((s) => s.text).join(' '), /a= ?30/);
  assert.equal(bare('(a) + (b)'), '(a) + (b)');
  assert.equal(bare('((a) + (b))'), '(a) + (b)');
});

test('Türkçe adlar geçerli ve çakışmayan C adına döner', () => {
  assert.equal(ident('düzelt hızı'), 'duzelt_hizi');
  assert.equal(ident('int'), 'int_');
  assert.equal(ident('3. tur'), '_3_tur');
  assert.equal(ident('…'), 'x');
});

test('bozuk ya da yabancı program süzülür', () => {
  assert.equal(cleanProgram(null, 'robot'), null);
  assert.equal(cleanProgram({ target: 'drone' }, 'robot'), null);
  const P = cleanProgram(
    {
      target: 'robot',
      vars: ['x', '<img src=x onerror=alert(1)>'],
      fns: 'yok',
      start: [{ t: '__proto__' }, { t: 'constructor' }, { t: 'ileri', a: { v: 'abc' } }, { t: 'mesafe', a: {} }, null],
      loop: [{ t: 'eger', a: { k: { t: 'mesafe', a: { y: 'on' } } }, b: [{ t: 'dur' }] }],
    },
    'robot',
  );
  assert.deepEqual(P.start.map((b) => b.t), ['ileri']);
  assert.equal(P.start[0].a.v, 60);
  assert.equal(P.loop[0].a.k, null, 'sayı bloğu koşul yuvasına giremez');
  assert.equal(P.loop[0].b[0].t, 'dur');
  assert.doesNotThrow(() => parseC(generate(P, FULL).code, { intBits: 16 }));
  assert.equal(lint(P).length, 1);
});

test('program JSON’a yazılıp okununca değişmez', () => {
  const P = starterRobot(FULL);
  assert.deepEqual(cleanProgram(JSON.parse(JSON.stringify(P)), 'robot'), P);
  const D = starterDrone();
  assert.deepEqual(cleanProgram(JSON.parse(JSON.stringify(D)), 'drone'), D);
});

test('okul robotlarının donanımı doğru okunur', () => {
  const p = robotProfile(schoolRobot('okul', 'void setup(){}void loop(){}'));
  assert.ok(p.ok && p.left && p.right, p.why);
  assert.ok(p.lines.length >= 2 && p.sonars.length >= 1 && p.encoders.length === 2);
  const q = robotProfile(schoolRobot('dizi', 'void setup(){}void loop(){}'));
  assert.equal(q.array.length, 5);
  const none = robotProfile({ components: [], terminalsOf: () => [] });
  assert.equal(none.ok, false);
});

test('devrede olmayan parça için uyarı verilir, kod yine derlenir', () => {
  const P = emptyProgram('robot');
  P.loop = [make('robot', 'servo', { d: 90 }), make('robot', 'eger', { k: make('robot', 'karsilastir', { a: make('robot', 'mesafe'), op: '<', b: 20 }), b: [make('robot', 'dur')] })];
  const r = generate(P, { ...FULL, servo: null, sonars: [] });
  assert.ok(r.warn.length >= 1);
  assert.doesNotThrow(() => parseC(r.code, { intBits: 16 }));
});

test('başlangıç programı okul robotunu çizgide yürütür', () => {
  const c = schoolRobot('okul', '');
  const board = c.components.find((k) => k.type === 'uno');
  const r = generate(starterRobot(robotProfile(c)), robotProfile(c));
  assert.deepEqual(r.warn, []);
  board.props.code = r.code;
  const x = runRobot(c, 'oval', 12, { until: () => false });
  assert.ok(x.w.stats.distance > 60, `yol ${x.w.stats.distance}`);
});

test('drone başlangıç programı kalkar, dolaşır ve iner', () => {
  const run = new MissionRun(PRESETS.f450, 'halka', generate(starterDrone()).code);
  for (let t = 0; t < 90 && !run.result; t += 0.5) run.step(0.5);
  assert.equal(run.error, null);
  assert.ok(run.flown && !run.fc.armed && !run.body.crashed);
});

test('Arduino’lu tekerlekli robot projelerinde blok kodlama kullanılabilir', () => {
  const list = PROJECTS.filter((p) => /robot/i.test(p.group) && !/drone/i.test(p.group));
  let ok = 0;
  const no = [];
  for (const p of list) {
    const c = p.build();
    const prof = robotProfile(c);
    if (!prof.ok || !prof.left || !prof.right) {
      no.push(`${p.name}: ${prof.why}`);
      continue;
    }
    ok++;
    const P = starterRobot(prof);
    walk(P, (b) => assert.ok(usable(BLOCKS.robot[b.t], prof), `${p.name}: ${b.t}`));
    assert.deepEqual(generate(P, prof).warn, [], p.name);
  }
  if (process.env.LIST) console.log(ok, '/', list.length, '\n', no.join('\n'));
  assert.ok(ok >= 20, `${ok}/${list.length}`);
});
