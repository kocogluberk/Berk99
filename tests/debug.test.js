import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/mcu/runtime.js';
import { BOARDS } from '../src/mcu/boards.js';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

function rt(code, board = 'uno') {
  const spec = BOARDS[board];
  const st = {};
  const r = new Runtime({ code, lang: spec.lang, spec, st, startTime: 0, read: () => null });
  let t = 0;
  const run = (s) => {
    for (const end = t + s; t < end - 1e-9; ) {
      t += 0.001;
      r.runUntil(t);
    }
  };
  return { st, r, run };
}

const CODE = `int sayac = 0;
void setup() {
  Serial.begin(9600);
}
void loop() {
  int iki = sayac * 2;
  sayac++;
  delay(100);
}`;

test('kesme noktasında durur, değişkenler okunur, adım ve devam', () => {
  const { r, run } = rt(CODE);
  r.breakpoints = new Set([7]);
  run(0.05);
  assert.equal(r.paused, true);
  assert.equal(r.pauseLine, 7);
  let vars = Object.fromEntries(r.snapshotVars().map((v) => [v.name, v]));
  assert.equal(vars.sayac.value, '0');
  assert.equal(vars.iki.scope, 'yerel');
  // adım: bir sonraki satır (8)
  r.paused = false;
  r.stepping = true;
  run(0.002);
  assert.equal(r.pauseLine, 8);
  vars = Object.fromEntries(r.snapshotVars().map((v) => [v.name, v]));
  assert.equal(vars.sayac.value, '1');
  // devam: bir sonraki döngüde yine 7'de durur
  r.paused = false;
  run(0.3);
  assert.equal(r.pauseLine, 7);
  assert.equal(Object.fromEntries(r.snapshotVars().map((v) => [v.name, v])).sayac.value, '1');
});

test('Python hata ayıklama değişkenleri', () => {
  const { r, run } = rt(`import time\nx = 5\nwhile True:\n    x += 1\n    time.sleep(0.1)\n`, 'pico');
  r.breakpoints = new Set([5]);
  run(0.05);
  assert.equal(r.pauseLine, 5);
  const v = r.snapshotVars().find((q) => q.name === 'x');
  assert.equal(v.value, '6');
  assert.equal(v.type, 'int');
});

test('mantık analizörü shiftOut kenarlarını yakalar', () => {
  const c = new Circuit();
  const uno = c.addComponent('uno', { code: `void setup(){ pinMode(2, OUTPUT); pinMode(3, OUTPUT); shiftOut(2, 3, MSBFIRST, 0b10110000); } void loop(){ delay(100); }` }, { x: 0, z: 10 });
  const la = c.addComponent('logic8', {}, { x: 0, z: 0 });
  const P = (comp, n) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === n) });
  c.addWire(P(uno, '2'), P(la, 'D0'));
  c.addWire(P(uno, '3'), P(la, 'D1'));
  c.addWire(P(uno, 'GND'), P(la, 'GND'));
  const sim = new Simulation(c);
  for (let k = 0; k < 6; k++) sim.advance(1 / 60);
  const ev = sim.states.get(la.id).ev;
  const clkRises = ev.filter((e) => e[1] === 1 && e[2] === 1).length;
  assert.equal(clkRises, 8);
  assert.ok(ev.filter((e) => e[1] === 0).length >= 3);
});
