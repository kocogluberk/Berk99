// 3,3 V'luk karta 5 V sinyal: canlı güvenlik uyarısı, elektriksel kural denetimi ve hazır devrelerde yanlış alarm taraması
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { analyzeSafety } from '../src/safety.js';
import { runErc, fill } from '../src/analysis/erc.js';
import { getPart } from '../src/parts/index.js';
import { PROJECTS } from '../src/projects.js';
import { DEVICES } from '../src/devices/catalog.js';
import { MORE_DEVICES } from '../src/devices/more.js';
import { LESSONS } from '../src/lessons/index.js';

const T = (c, k, n) => ({ id: k.id, t: typeof n === 'number' ? n : c.terminalsOf(k).findIndex((q) => q.name === n) });
const W = (c, a, x, b, y) => c.addWire(T(c, a, x), T(c, b, y));
const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};
const live = (c, s) => analyzeSafety(c, s).filter((h) => h.key.startsWith('level:'));
const erc = (c) => runErc(c).filter((e) => e.code === 'level');
const serial = (s, k) => s.states.get(k.id).serial.join('\n');

const PI_SONAR = `from gpiozero import DistanceSensor
from time import sleep
s = DistanceSensor(echo=24, trigger=23, max_distance=4)
while True:
    print(round(s.distance * 100))
    sleep(1)`;

/** Raspberry Pi + HC-SR04; via: ECHO ile GPIO24 arasındaki bağlantı */
function sonar(via) {
  const c = new Circuit();
  const pi = c.addComponent('rpi4', { code: PI_SONAR }, { x: 0, z: 0 });
  const us = c.addComponent('hcsr04', { distance: 5 }, { x: 0, z: -14 });
  W(c, pi, '5V', us, 'VCC');
  W(c, pi, 'GND', us, 'GND');
  if (via === 'direct') {
    W(c, pi, 'GPIO23', us, 'TRIG');
    W(c, us, 'ECHO', pi, 'GPIO24');
  } else if (via === 'divider') {
    const r1 = c.addComponent('resistor', { resistance: 1000 }, { x: 10, z: -14 });
    const r2 = c.addComponent('resistor', { resistance: 2000 }, { x: 10, z: -10 });
    W(c, pi, 'GPIO23', us, 'TRIG');
    W(c, us, 'ECHO', r1, 0);
    W(c, r1, 1, pi, 'GPIO24');
    W(c, r1, 1, r2, 0);
    W(c, r2, 1, pi, 'GND');
  } else {
    const ls = c.addComponent('levelshift', {}, { x: 10, z: -14 });
    W(c, pi, '3V3', ls, 'LV');
    W(c, pi, '5V', ls, 'HV');
    W(c, pi, 'GND', ls, 'GND');
    W(c, pi, 'GPIO23', ls, 'LV1');
    W(c, ls, 'HV1', us, 'TRIG');
    W(c, us, 'ECHO', ls, 'HV2');
    W(c, ls, 'LV2', pi, 'GPIO24');
  }
  return { c, pi, us };
}

test('HC-SR04 ECHO → Raspberry Pi: kısa darbe yakalanır, uyarı titremez', () => {
  const { c, pi } = sonar('direct'); // 5 cm: 0,29 ms'lik darbe, 1 s'de bir
  const s = new Simulation(c);
  steps(s, 0.2);
  assert.match(serial(s, pi), /^5$/m);
  for (let i = 0; i < 12; i++) {
    const h = live(c, s);
    assert.equal(h.length, 1, `t = ${s.time.toFixed(2)}`);
    assert.equal(h[0].compId, pi.id);
    assert.match(h[0].title, /GPIO24: pinde 5 V ölçüldü, en çok 3,6 V olmalı/);
    assert.match(h[0].fix, /1 kΩ.*2 kΩ.*seviye dönüştürücü/);
    steps(s, 0.25);
  }
  const e = erc(c);
  assert.equal(e.length, 1);
  assert.equal(e[0].level, 'error');
  assert.match(e[0].msg, /GPIO24.*ECHO/);
});

test('gerilim bölücü ya da seviye dönüştürücü: uyarı yok, sensör okunmaya devam eder', () => {
  for (const via of ['divider', 'shifter']) {
    const { c, pi, us } = sonar(via);
    us.props.distance = 120;
    const s = new Simulation(c);
    for (let i = 0; i < 40; i++) {
      steps(s, 0.05);
      assert.deepEqual(live(c, s), [], via);
    }
    assert.match(serial(s, pi), /^120$/m, via);
    assert.deepEqual(erc(c), [], via);
  }
});

test('5 V sinyal bölücüyle düzeltilince uyarı hemen kalkar', () => {
  const { c, pi, us } = sonar('direct');
  const s = new Simulation(c);
  steps(s, 0.3);
  assert.equal(live(c, s).length, 1);
  c.wires = c.wires.filter((w) => !(w.a.id === us.id && w.b.id === pi.id));
  s.changed();
  s.refresh();
  assert.deepEqual(live(c, s), []);
});

const UNO = (body, pre = '') => `${pre}void setup(){ pinMode(9, OUTPUT); ${pre ? '' : body} }\nvoid loop(){ ${pre ? body : ''} }`;
function unoTo(board, pin, code, via) {
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -20, z: 0 });
  const b = c.addComponent(board, { code: getPart(board).spec.lang === 'c' ? 'void setup(){}\nvoid loop(){}' : 'x = 1' }, { x: 10, z: 0 });
  W(c, u, 'GND', b, 'GND');
  if (via) {
    const r1 = c.addComponent('resistor', { resistance: 1000 }, { x: 0, z: 12 });
    const r2 = c.addComponent('resistor', { resistance: 2000 }, { x: 0, z: 16 });
    W(c, u, '9', r1, 0);
    W(c, r1, 1, b, pin);
    W(c, r1, 1, r2, 0);
    W(c, r2, 1, b, 'GND');
  } else W(c, u, '9', b, pin);
  return { c, u, b };
}

test('Arduino Uno pini → ESP32 / Pico: sürekli HIGH, PWM ve adımdan kısa darbe', () => {
  for (const [name, code] of [
    ['HIGH', UNO('digitalWrite(9, HIGH);')],
    ['PWM %4', UNO('analogWrite(9, 10);')],
    ['20 µs darbe', 'void setup(){ pinMode(9, OUTPUT); }\nvoid loop(){ digitalWrite(9, HIGH); delayMicroseconds(20); digitalWrite(9, LOW); delay(300); }'],
  ])
    for (const [board, pin] of [['esp32', 'D34'], ['pico', 'GP26']]) {
      const { c } = unoTo(board, pin, code);
      const s = new Simulation(c);
      steps(s, 0.1);
      for (let i = 0; i < 10; i++) {
        const h = live(c, s);
        assert.equal(h.length, 1, `${name} ${board} t = ${s.time.toFixed(2)}`);
        assert.match(h[0].title, new RegExp(`${pin}: pinde 5 V`));
        steps(s, 0.07);
      }
      const e = erc(c);
      assert.equal(e.length, 1);
      assert.equal(e[0].level, 'warn');
      const d = unoTo(board, pin, code, 'divider');
      const sd = new Simulation(d.c);
      steps(sd, 0.4);
      assert.deepEqual(live(d.c, sd), [], `bölücü ${name}`);
      assert.deepEqual(erc(d.c), []);
    }
});

test('yalnız LOW duran 5 V kart pini canlı uyarı vermez', () => {
  const { c } = unoTo('esp32', 'D4', UNO('digitalWrite(9, LOW);'));
  const s = new Simulation(c);
  steps(s, 0.3);
  assert.deepEqual(live(c, s), []);
});

test('5 V besleme hattı → GPIO: hata; besleme pinleri (VIN, 5V, VBUS) uyarılmaz', () => {
  for (const [board, pin, sup] of [['rpi4', 'GPIO17', '5V'], ['pico', 'GP15', 'VBUS']]) {
    const c = new Circuit();
    const b = c.addComponent(board, { code: 'x = 1' }, { x: 0, z: 0 });
    W(c, b, sup, b, pin);
    const s = new Simulation(c);
    steps(s, 0.1);
    assert.equal(live(c, s).length, 1, board);
    assert.match(erc(c)[0].msg, new RegExp(`${pin} pini doğrudan 5 V besleme`));
    assert.equal(erc(c)[0].level, 'error');
  }
  // dış kaynak: 5 V VIN'e → uyarı yok, GPIO'ya → uyarı
  for (const [pin, n] of [['VIN', 0], ['D4', 1]]) {
    const c = new Circuit();
    const b = c.addComponent('esp32', { code: 'void setup(){}\nvoid loop(){}' }, { x: 0, z: 0 });
    const v = c.addComponent('dcsupply', { voltage: 5 }, { x: -14, z: 0 });
    W(c, v, '+', b, pin);
    W(c, v, '−', b, 'GND');
    const s = new Simulation(c);
    steps(s, 0.1);
    assert.equal(live(c, s).length, n, pin);
    assert.equal(erc(c).length, n, pin);
    // kaynak 3,3 V'a indirilince uyarı kalkar
    if (!n) continue;
    v.props.voltage = 3.3;
    s.changed();
    steps(s, 2.5);
    assert.deepEqual(live(c, s), []);
    assert.deepEqual(erc(c), []);
  }
});

test('5 V’luk entegre çıkışı → ESP32: canlı uyarı', () => {
  const c = new Circuit();
  const b = c.addComponent('esp32', { code: 'void setup(){}\nvoid loop(){}' }, { x: 0, z: 0 });
  const v = c.addComponent('dcsupply', { voltage: 5 }, { x: -20, z: 0 });
  const u = c.addComponent('hc04', {}, { x: 0, z: 14 });
  W(c, v, '+', u, 'VCC');
  W(c, v, '−', u, 'GND');
  W(c, v, '−', b, 'GND');
  W(c, u, '1A', u, 'GND');
  W(c, u, '1Y', b, 'D4');
  const s = new Simulation(c);
  steps(s, 0.1);
  assert.match(live(c, s)[0].title, /D4: pinde 5 V/);
});

test('5 V’luk kartta ve 3,3 V’luk kartlar arasında uyarı yok', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', { code: UNO('digitalWrite(9, HIGH);') }, { x: -20, z: 0 });
  W(c, u, '9', u, 'A0');
  W(c, u, '5V', u, 'A1');
  const a = c.addComponent('esp32', { code: 'void setup(){ pinMode(4, OUTPUT); digitalWrite(4, HIGH); }\nvoid loop(){}' }, { x: 5, z: 0 });
  const p = c.addComponent('pico', { code: 'x = 1' }, { x: 25, z: 0 });
  W(c, a, 'GND', p, 'GND');
  W(c, a, 'D4', p, 'GP2');
  W(c, a, 'D5', p, '3V3');
  const s = new Simulation(c);
  steps(s, 0.2);
  assert.deepEqual(live(c, s), []);
  assert.deepEqual(erc(c), []);
});

test('uyarı metinlerinin İngilizcesi var', async () => {
  globalThis.localStorage ??= { getItem() {}, setItem() {} };
  globalThis.document ??= { documentElement: {}, body: { childNodes: [], nodeType: 1, tagName: 'BODY', closest: () => null, hasAttribute: () => false } };
  globalThis.MutationObserver ??= class { observe() {} disconnect() {} };
  const i18n = await import('../src/i18n.js');
  i18n.setLang('en');
  await i18n.ready();
  const { c } = sonar('direct');
  const s = new Simulation(c);
  steps(s, 0.1);
  const h = live(c, s)[0];
  for (const x of [h.title, h.risk, h.fix]) assert.notEqual(i18n.t(x), x, x);
  assert.equal(i18n.t(h.title), 'RPI1 GPIO24: 5 V measured at the pin, the limit is 3.6 V');
  const pw = new Circuit();
  const b = pw.addComponent('rpi4', {}, { x: 0, z: 0 });
  W(pw, b, '5V', b, 'GPIO17');
  for (const e of [...erc(c), ...erc(pw), ...erc(unoTo('esp32', 'D4', UNO('')).c)]) {
    assert.notEqual(i18n.t(e.tpl), e.tpl);
    assert.doesNotMatch(fill(i18n.t(e.tpl), e.args), /\{\d\}/);
  }
  i18n.setLang('tr');
});

test('hazır projeler, cihazlar ve dersler: yanlış alarm yok', () => {
  const items = [
    ...PROJECTS.map((p) => [p.name, p.build]),
    ...[...DEVICES, ...MORE_DEVICES].map((d) => [d.name, d.build]),
    ...LESSONS.map((l) => [l.id, l.setup && (() => l.setup())]),
  ];
  const bad = [];
  let boards = 0;
  for (const [name, build] of items) {
    const c = build?.();
    if (!c?.components?.some((k) => getPart(k.type).board && getPart(k.type).spec.vcc < 4)) continue;
    boards++;
    const found = erc(c).map((e) => e.msg);
    const s = new Simulation(c);
    for (let i = 0; i < 10; i++) {
      steps(s, 0.2);
      found.push(...live(c, s).map((h) => h.title));
    }
    bad.push(...found.map((f) => `${name}: ${f}`));
  }
  assert.ok(boards > 20, `${boards}`);
  assert.deepEqual([...new Set(bad)], []);
});
