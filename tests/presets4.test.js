import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/presets.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

function setup(name) {
  const p = PRESETS.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const board = c.components.find((x) => getPart(x.type).board);
  const serial = () => sim.states.get(board.id).serial;
  const noErr = () => assert.equal(sim.states.get(board.id).error, null, sim.states.get(board.id).error?.message);
  const ledOn = (led) => sim.result.comp.get(led.id).I > 0.003;
  return { c, sim, find, run, board, serial, noErr, ledOn };
}

test('OLED sıcaklık göstergesi sıcaklığı yazar', () => {
  const { find, run, sim, noErr } = setup('OLED sıcaklık göstergesi');
  run(1.3);
  noErr();
  const ops = sim.result.comp.get(find('oled').id).ops;
  assert.ok(ops.some((o) => o.op === 'text' && /24/.test(o.s)), JSON.stringify(ops.filter((o) => o.op === 'text')));
});

test('Şifreli kilit: doğru şifre servoyu açar', () => {
  const { find, run, sim, serial, noErr, ledOn } = setup('Tuş takımı şifreli kilit');
  const kp = find('keypad');
  run(0.2);
  assert.ok(ledOn(find('led', 1)), 'kırmızı LED yanmalı');
  for (const k of ['1', '2', '3', '4', '#']) {
    kp.props.key = k;
    run(0.1);
    kp.props.key = null;
    run(0.1);
  }
  run(0.3);
  noErr();
  assert.ok(serial().some((l) => l.includes('Kapi acildi!')), serial().join('|'));
  assert.ok(ledOn(find('led', 0)), 'yeşil LED yanmalı');
  assert.ok(sim.result.comp.get(find('servo').id).angle > 60);
});

test('Enkoder LED parlaklığını değiştirir', () => {
  const { find, run, sim, serial, noErr } = setup('Enkoderle LED parlaklığı');
  run(0.3);
  const enc = find('encoder');
  const st = sim.states.get(enc.id);
  for (let i = 0; i < 3; i++) getPart('encoder').turn(enc, st, 1);
  run(0.4);
  noErr();
  assert.equal(serial().at(-1), '8');
});

test('IR kumanda 1 tuşu kırmızı LED’i yakar', () => {
  const { find, run, sim, noErr, ledOn } = setup('IR kumandayla LED');
  run(0.2);
  sim.states.get(find('irrecv').id).queue.push(0x0c);
  run(0.3);
  noErr();
  assert.ok(ledOn(find('led', 0)));
  assert.ok(!ledOn(find('led', 1)));
});

test('TM1637 sayaç ilerler', () => {
  const { find, run, sim, noErr } = setup('TM1637 saat / sayaç');
  run(2.2);
  noErr();
  const segs = sim.result.comp.get(find('tm1637').id).segs;
  assert.equal(segs[3] & 0x7f, 0x5b, JSON.stringify(segs)); // "2"
});

test('LED matris deseni çizer', () => {
  const { find, run, sim, noErr } = setup('LED matris kayan kalp');
  run(1);
  noErr();
  assert.ok(sim.result.comp.get(find('max7219').id).rows.some((r) => r !== 0));
});

test('Su terazisi eğimi gösterir', () => {
  const { find, run, noErr, ledOn } = setup('MPU6050 su terazisi');
  run(0.4);
  noErr();
  assert.ok(ledOn(find('led', 2)) && !ledOn(find('led', 1)));
  find('mpu6050').props.tiltX = 0;
  run(0.4);
  assert.ok(ledOn(find('led', 1)));
});

test('Bluetooth ile LED', () => {
  const { find, run, sim, noErr, ledOn } = setup('Bluetooth ile LED (HC-05)');
  run(0.2);
  sim.states.get(find('hc05').id).outbox.push('1');
  run(0.3);
  noErr();
  assert.ok(ledOn(find('led')));
});

test('Seri porttan komut', () => {
  const { find, run, sim, board, serial, noErr, ledOn } = setup('Seri porttan komut');
  run(0.2);
  const st = sim.states.get(board.id);
  st.rt.rxSet ? st.rt.rxSet('ac\n') : st.rx.push(...'ac\n');
  run(0.3);
  noErr();
  assert.ok(ledOn(find('led')), serial().join('|'));
  assert.ok(serial().includes('LED acildi'));
});

test('Güneş paneli pili şarj eder', () => {
  const { find, run, sim } = setup('Güneş paneli ile pil şarjı');
  const bat = find('battery');
  const soc0 = bat.props.soc;
  run(3);
  sim.timeBudget = 1e9;
  const am = sim.result.comp.get(find('ammeter').id);
  assert.ok(Math.abs(am.I) > 0.02, `şarj akımı ${am.I}`);
  assert.ok(bat.props.soc >= soc0);
});
