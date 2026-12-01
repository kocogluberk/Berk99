// Ders çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı işlem uygulanır, adım kontrolü doğrulanır.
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
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const ok = (i, msg) => assert.ok(l.steps[i].check(ctx), `${id} adım ${i + 1} ${msg || ''}`);
  const not = (i) => assert.ok(!l.steps[i].check(ctx), `${id} adım ${i + 1} erken geçti`);
  const ans = (i) => (typeof l.steps[i].answer === 'function' ? l.steps[i].answer(ctx) : l.steps[i].answer);
  const wire = (a, ta, b, tb) => c.addWire({ id: a.id, t: ta }, { id: b.id, t: tb });
  const unwire = (pred) => {
    c.wires = c.wires.filter((w) => !pred(w));
    sim.changed();
  };
  run(0.1);
  return { l, c, sim, ctx, run, find, set, ok, not, ans, wire, unwire };
}
const near = (a, b, tol, m = '') => assert.ok(Math.abs(a - b) <= tol, `${m} ${a} ≉ ${b}`);

test('1.1 elektrik nedir', () => {
  const t = open('l1-elektrik');
  t.not(0);
  t.set(t.find('switch'), { closed: true });
  t.run(0.1);
  t.ok(0);
  near(t.ans(2), 300, 3, 'ampermetre');
  t.set(t.find('battery'), { voltage: 4.5 });
  t.run(0.1);
  t.ok(4);
});

test('1.2 kısa devre ve sigorta', () => {
  const t = open('l1-kisadevre');
  const [s1, s2] = t.c.components.filter((x) => x.type === 'switch');
  t.set(s1, { closed: true });
  t.run(0.1);
  t.ok(0);
  t.set(s1, { closed: false });
  t.run(0.1);
  t.ok(1);
  t.set(s1, { closed: true });
  t.set(s2, { closed: true });
  t.run(0.2);
  t.ok(3, 'sigorta attı');
  t.set(s2, { closed: false });
  t.set(t.find('fuse'), { blown: false });
  t.run(0.1);
  t.ok(4);
});

test('1.3 multimetre', () => {
  const t = open('l1-multimetre');
  const mm = t.find('multimeter');
  const b = t.find('battery');
  t.wire(mm, 0, b, 0);
  t.wire(mm, 1, b, 1);
  t.sim.changed();
  t.run(0.2);
  t.ok(0);
  near(t.ans(1), 9 * 2200 / 3200, 0.05);
});

test('2.1 Ohm yasası', () => {
  const t = open('l2-ohm');
  near(t.ans(0), (3 / 220) * 1000, 0.2);
  t.set(t.find('dcsupply'), { voltage: 6 });
  t.run(0.1);
  t.ok(1);
  t.set(t.find('resistor'), { resistance: 600 });
  t.run(0.1);
  t.ok(4);
  near(t.ans(5), 6, 0.05);
});

test('2.2 seri, 2.3 paralel, 2.6 güç', () => {
  const s = open('l2-seri');
  const [, r2] = s.c.components.filter((x) => x.type === 'resistor');
  const mm = s.find('multimeter');
  s.wire(mm, 0, r2, 0);
  s.wire(mm, 1, r2, 1);
  s.sim.changed();
  s.run(0.2);
  s.ok(2);
  near(s.ans(3), 6, 0.05);
  s.set(r2, { resistance: 600 });
  s.run(0.1);
  s.ok(5);

  const p = open('l2-paralel');
  near(p.ans(0), 0.5 + 0.25 + 1 / 6, 0.01);
  const last = p.c.components.filter((x) => x.type === 'lamp')[2];
  p.c.removeComponent(last.id);
  p.sim.changed();
  p.run(0.1);
  p.ok(4);

  const g = open('l2-guc');
  g.set(g.find('dcsupply'), { voltage: 10 });
  g.run(6);
  g.ok(3, 'direnç yandı');
  g.set(g.find('resistor'), { burned: false, ratedPower: 2 });
  g.run(0.5);
  g.ok(4);
});

test('2.4 gerilim bölücü (potansiyometre)', () => {
  const t = open('l2-bolucu');
  near(t.ans(1), (9 * 4.7) / 14.7, 0.05);
  const pot = t.find('potentiometer');
  const vm = t.find('voltmeter');
  const b = t.find('battery');
  t.unwire((w) => w.a.id === vm.id || w.b.id === vm.id);
  for (const r of t.c.components.filter((x) => x.type === 'resistor')) t.c.removeComponent(r.id);
  t.wire(pot, 0, b, 1);
  t.wire(pot, 2, b, 0);
  t.wire(vm, 0, pot, 1);
  t.wire(vm, 1, b, 1);
  t.sim.changed();
  t.run(0.1);
  t.ok(3);
  t.set(pot, { position: 36.7 });
  t.run(0.1);
  t.ok(4);
});

test('3.3 LED, 3.4 kondansatör, 3.5 bobin', () => {
  const led = open('l3-led');
  led.set(led.find('resistor'), { resistance: 390 });
  led.run(0.1);
  led.ok(1);
  led.set(led.find('resistor'), { resistance: 10 });
  led.run(0.2);
  led.ok(4);
  led.set(led.find('resistor'), { resistance: 470 });
  led.set(led.find('led'), { burned: false });
  led.run(0.1);
  led.ok(5);

  const k = open('l3-kondansator');
  k.not(1);
  k.set(k.find('spdt'), { toB: false });
  k.run(5);
  k.ok(1);
  k.set(k.find('spdt'), { toB: true });
  k.run(12);
  k.ok(4);

  const b = open('l3-bobin');
  b.set(b.find('switch'), { closed: true });
  b.run(0.3);
  b.not(2);
  b.run(3);
  b.ok(2);
  b.run(3);
  near(b.ans(3), 455, 10);
});

test('3.6 sensörler, 3.7 anahtarlar', () => {
  const s = open('l3-sensor');
  s.set(s.find('ldr'), { lux: 5 });
  s.run(0.1);
  s.ok(0);
  s.set(s.find('ldr'), { lux: 1200 });
  s.run(0.1);
  s.ok(1);
  s.set(s.find('lm35'), { temperature: 37 });
  s.run(0.1);
  s.ok(3);
  near(s.ans(4), 0.37, 0.01);

  const a = open('l3-anahtar');
  const [s1, s2] = a.c.components.filter((x) => x.type === 'spdt');
  a.not(0);
  a.set(s1, { toB: false });
  a.run(0.1);
  a.ok(0);
  a.set(s2, { toB: true });
  a.run(0.1);
  a.ok(1);
  a.set(a.find('reed'), { magnet: true });
  a.run(0.1);
  a.ok(3);
  a.set(a.find('tilt'), { tilted: true });
  a.run(0.1);
  a.ok(4);
});

test('4.1 transistör anahtar, 4.2 kazanç', () => {
  const t = open('l4-transistor-anahtar');
  t.not(1);
  t.set(t.find('switch'), { closed: true });
  t.run(0.1);
  t.ok(1);
  near(t.ans(3), 14.5, 1.2);
  t.set(t.c.components.find((x) => x.type === 'resistor' && x.props.resistance === 10000), { resistance: 1e6 });
  t.run(0.1);
  t.ok(5);

  const k = open('l4-kazanc');
  near(k.ans(0), 38, 3, 'Ib');
  const beta = k.ans(2);
  assert.ok(beta > 150 && beta < 350, `β ${beta}`);
  const rb = k.c.components.find((x) => x.type === 'resistor' && x.props.resistance === 220000);
  k.set(rb, { resistance: 440000 });
  k.run(0.1);
  k.ok(4);
  k.set(rb, { resistance: 22000 });
  k.run(0.1);
  k.ok(5);
});

test('4.3 motor, 4.4 regülatör', () => {
  const m = open('l4-motor');
  m.set(m.find('switch'), { closed: true });
  m.run(0.3);
  m.ok(0);
  near(m.ans(1), 0.55, 0.05);
  const p = m.ans(2);
  assert.ok(p > 0.2 && p < 1, `P ${p}`);
  m.set(m.find('switch'), { closed: false });
  m.run(0.3);
  m.ok(5);

  const r = open('l4-regulator');
  near(r.ans(0), 5, 0.1);
  r.set(r.find('dcsupply'), { voltage: 9 });
  r.run(0.1);
  r.ok(1);
  r.set(r.find('dcsupply'), { voltage: 6 });
  r.run(0.1);
  r.ok(4);
});

test('4.5 gece lambası, 4.6 555', () => {
  const g = open('l4-opamp');
  g.set(g.find('ldr'), { lux: 5 });
  g.run(0.2);
  g.ok(1);
  g.set(g.find('ldr'), { lux: 300 });
  g.run(0.2);
  g.ok(3);
  g.set(g.find('potentiometer'), { position: 97 });
  g.run(0.2);
  g.ok(5);

  const t = open('l4-555');
  t.run(2);
  t.set(t.find('electrolytic'), { capacitance: 22 });
  t.run(0.2);
  t.ok(4);
  t.set(t.c.components.find((x) => x.type === 'resistor' && x.props.resistance === 47000), { resistance: 10000 });
  t.run(0.2);
  t.ok(5);
});

test('5.1 AC, 5.2 osiloskop', () => {
  const a = open('l5-ac');
  a.run(0.3);
  near(a.ans(0), 12, 0.3, 'RMS');
  a.set(a.find('scope'), { timeDiv: 0.005 });
  a.run(0.1);
  a.ok(2);
  near(a.ans(3), 33.94, 1.5, 'Vpp');

  const o = open('l5-osiloskop');
  o.set(o.find('scope'), { timeDiv: 0.0005 });
  o.run(0.1);
  o.ok(0);
  near(o.ans(2), 4, 0.2, 'Vpp');
  o.set(o.find('funcgen'), { waveform: 'square' });
  o.ok(3);
  o.set(o.find('funcgen'), { offset: 2 });
  o.ok(4);
});

test('5.3 doğrultma, 5.4 filtre', () => {
  const d = open('l5-dogrultma');
  d.run(1);
  near(d.ans(1), 15.6, 1, 'Vdc');
  d.set(d.find('electrolytic'), { capacitance: 47 });
  d.run(0.5);
  d.ok(4);

  const f = open('l5-filtre');
  f.run(0.05);
  near(f.ans(1), 1.69, 0.12, 'CH2');
  f.set(f.find('funcgen'), { freq: 1592 });
  f.run(0.05);
  f.ok(2);
  near(f.ans(3), 0.707, 0.04, 'oran');
});

const pressBtn = (t, btn) => {
  t.set(btn, { pressed: true });
  t.run(0.08);
  t.set(btn, { pressed: false });
  t.run(0.08);
};
const setCode = (t, fn) => {
  const b = t.c.components.find((x) => ['uno', 'rpi4', 'pico', 'nano', 'esp32'].includes(x.type));
  b.props.code = fn(b.props.code);
  t.sim.changed();
  return b;
};

test('6.1 kapılar, 6.2 flip-flop', () => {
  const g = open('l6-kapilar');
  const [a, b] = g.c.components.filter((x) => x.type === 'switch');
  g.set(a, { closed: true });
  g.run(0.1);
  g.ok(1);
  g.set(b, { closed: true });
  g.run(0.1);
  g.ok(2);

  const f = open('l6-flipflop');
  f.set(f.find('switch'), { closed: true });
  f.run(0.1);
  f.ok(0);
  pressBtn(f, f.find('button'));
  f.ok(1);
  f.set(f.find('switch'), { closed: false });
  f.run(0.1);
  f.ok(2);
  pressBtn(f, f.find('button'));
  f.ok(3);
});

test('6.3 sayıcı', () => {
  const t = open('l6-sayici');
  const u = t.find('cd4017');
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    t.run(0.1);
    seen.add(t.sim.result.comp.get(u.id).count);
  }
  assert.ok(seen.size >= 8, `sayılar ${[...seen]}`);
  const bat = t.find('battery');
  t.unwire((w) => (w.a.id === u.id && (w.a.t === 14 || w.a.t === 0)) || (w.b.id === u.id && (w.b.t === 14 || w.b.t === 0)));
  t.wire(u, 0, u, 14);
  t.sim.changed();
  t.run(0.2);
  t.ok(3);
  const seen2 = new Set();
  for (let i = 0; i < 30; i++) {
    t.run(0.1);
    seen2.add(t.sim.result.comp.get(u.id).count);
  }
  assert.ok([...seen2].every((n) => n < 5), `5 adım ${[...seen2]}`);
  t.set(t.find('electrolytic'), { capacitance: 4.7 });
  t.ok(4);
  void bat;
});

test('6.4 blink, 6.5 buton, 6.6 ADC', () => {
  const b = open('l6-blink');
  setCode(b, (c) => c.replace(/delay\(500\)/g, 'delay(100)'));
  b.run(0.5);
  b.ok(2);
  setCode(b, (c) => c.replace('delay(100);                       // yarım saniye bekle', 'delay(900);'));
  b.run(0.5);
  b.ok(4);

  const k = open('l6-buton');
  k.set(k.find('button'), { pressed: true });
  k.run(0.1);
  k.ok(1);
  k.set(k.find('button'), { pressed: false });
  k.run(0.1);
  pressBtn(k, k.find('button'));
  pressBtn(k, k.find('button'));
  k.ok(2);

  const a = open('l6-adc');
  a.run(0.5);
  near(a.ans(1), 511.5, 2, 'A0');
  a.set(a.find('potentiometer'), { position: 20 });
  a.run(0.5);
  a.ok(2);
});

test('6.7 PWM, 6.8 seri, 6.9 kesme', () => {
  const p = open('l6-pwm');
  p.run(0.3);
  near(p.ans(1), 1.25, 0.15, 'PWM ort');
  setCode(p, (c) => c.replace('analogWrite(9, 64)', 'analogWrite(9, 191)'));
  p.run(0.3);
  p.ok(2);

  const s = open('l6-seri');
  s.run(0.2);
  const b = s.c.components.find((x) => x.type === 'uno');
  const st = s.sim.states.get(b.id);
  st.rt.rxSet ? st.rt.rxSet('ac\n') : st.rx.push(...'ac\n');
  s.run(0.3);
  s.ok(0);
  st.rt.rxSet ? st.rt.rxSet('parlak 40\n') : st.rx.push(...'parlak 40\n');
  s.run(0.3);
  s.ok(1);

  const e = open('l6-kesme');
  e.run(0.3);
  const enc = e.find('encoder');
  const est = e.sim.states.get(enc.id);
  for (let i = 0; i < 4; i++) getPartTurn(enc, est);
  e.run(0.5);
  e.ok(1);
  e.set(enc, { pressed: true });
  e.run(0.3);
  e.ok(2);
});

import { getPart } from '../src/parts/index.js';
function getPartTurn(enc, st) {
  getPart('encoder').turn(enc, st, 1);
}

test('6.10 sensör, 6.11 hata ayıklama, 6.12 Raspberry Pi', () => {
  const t = open('l6-sensor');
  t.set(t.find('lm35'), { temperature: 30 });
  t.run(1.2);
  t.ok(1);
  setCode(t, (c) => c.replace('  delay(500);\n}', '  if (sicaklik > 40) digitalWrite(ALARM, HIGH); else digitalWrite(ALARM, LOW);\n  delay(500);\n}'));
  t.set(t.find('lm35'), { temperature: 45 });
  t.run(1.2);
  t.ok(3);
  t.set(t.find('lm35'), { temperature: 35 });
  t.run(1.2);
  t.ok(4);

  const d = open('l6-debug');
  const uno = d.find('uno');
  const ln = uno.props.code.split('\n').findIndex((l) => /analogWrite/.test(l)) + 1;
  d.set(uno, { breakpoints: [ln] });
  d.ok(0);
  d.run(0.5);
  d.ok(1);
  d.set(uno, { breakpoints: [] });
  const rt = d.sim.states.get(uno.id).rt;
  rt.paused = false;
  d.run(0.3);
  d.ok(3);

  const r = open('l6-rpi');
  r.set(r.find('button'), { pressed: true });
  r.run(0.2);
  r.ok(0);
  r.set(r.find('button'), { pressed: false });
  setCode(r, () => 'from gpiozero import LED, Button\nfrom signal import pause\n\nled = LED(17)\nbuton = Button(2)\n\nbuton.when_pressed = led.on\nbuton.when_released = led.off\npause()\n');
  r.run(0.3);
  r.ok(1);
  r.set(r.find('button'), { pressed: true });
  r.run(0.3);
  r.ok(2);
});
