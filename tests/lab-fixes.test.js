// Föyler yazılırken bulunan simülatör hatalarının regresyon testleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const run = (sim, s) => {
  for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
};
const project = (name, code) => {
  const c = PROJECTS.find((p) => p.name === name).build();
  const board = c.components.find((x) => getPart(x.type).board);
  if (code) board.props.code = code(board.props.code);
  return { c, board, sim: new Simulation(c) };
};

test('LiPo: normal motor yükü kısa devre sayılmaz, ESC uyarısı motor akımına bakar', () => {
  const c = LESSONS.find((l) => l.id === 'l25-bldc').setup();
  const sim = new Simulation(c);
  const pot = c.components.find((x) => x.type === 'potentiometer');
  const at = (p) => {
    pot.props.position = p;
    sim.changed();
    run(sim, 2.5);
    return sim.result.warnings.join('\n');
  };
  run(sim, 2.5);
  assert.equal(at(35), '');
  const w = at(70);
  assert.doesNotMatch(w, /Kısa devre/);
  assert.match(w, /30\.\d A > 30 A/);
});

test('gpiozero: MotionSensor.when_motion / when_no_motion çağrılır', () => {
  const { c, board, sim } = project('Pi hareket alarmı (PIR + buzzer)', () => 'from gpiozero import MotionSensor\nfrom signal import pause\n\npir = MotionSensor(4)\n\ndef basla():\n    print("HAREKET")\n\ndef bitti():\n    print("SAKIN")\n\npir.when_motion = basla\npir.when_no_motion = bitti\npause()\n');
  const pir = c.components.find((x) => x.type === 'pir');
  run(sim, 1);
  pir.props.motion = true;
  sim.changed();
  run(sim, 1);
  pir.props.motion = false;
  sim.changed();
  run(sim, 8);
  const st = sim.states.get(board.id);
  assert.equal(st.error, null, st.error?.message);
  const out = st.serial.join('\n');
  assert.match(out, /HAREKET/);
  assert.match(out, /SAKIN/);
});

test('RPLCD: ikinci konumsal argüman I2C adresidir; yanlış adres LCD’ye yazmaz', () => {
  const { board, sim } = project('Pi LCD termometre (DHT11 + RPLCD)', (s) => s.replaceAll('0x27', '0x3F'));
  run(sim, 1);
  const lcd = sim.states.get(board.id).lcd;
  assert.ok(lcd.has(0x3f) && !lcd.has(0x27));
  assert.match(sim.states.get(board.id).serial.join('\n'), /0x3F\) bulunamadı/);
});

test('Park sensörü: D13 yükselince LED yanar (anot dirence bakar)', () => {
  const { c, sim } = project('Park sensörü');
  const led = c.components.find((x) => x.type === 'led');
  let max = 0;
  for (let k = 0; k < 180; k++) {
    sim.advance(1 / 60);
    max = Math.max(max, sim.result.comp.get(led.id)?.I ?? 0);
  }
  assert.ok(max > 0.008, `LED akımı ${(max * 1000).toFixed(2)} mA`);
});

test('BMS deşarjı kesince çıkış 0 V civarına iner, anlamsız gerilim oluşmaz', () => {
  const { c, sim } = project('2S Li-ion paket + BMS + 12 V yükseltici');
  run(sim, 1);
  const by = (t) => sim.result.comp.get(c.components.find((x) => x.type === t).id);
  assert.ok(Math.abs(by('xl6009').vout - 12) < 0.1);
  c.components.find((x) => x.type === 'battery').props.voltage = 2.4;
  sim.changed();
  run(sim, 2);
  assert.equal(by('bms').state, 'uvp');
  assert.ok(Math.abs(by('bms').out) < 2, `BMS çıkışı ${by('bms').out} V`);
  assert.ok(by('bms').P < 0.01);
  assert.ok(by('fan').I < 0.002);
});

const stepperTurns = (order) => {
  const name = PROJECTS.find((p) => p.build && p.build().components.some((x) => x.type === 'stepper')).name;
  const { c, board, sim } = project(name, () => `#include <Stepper.h>\nStepper m(2048, ${order});\nvoid setup() { m.setSpeed(12); }\nvoid loop() { m.step(64); }`);
  run(sim, 2);
  assert.equal(sim.states.get(board.id).error, null);
  return sim.states.get(c.components.find((x) => x.type === 'stepper').id).steps;
};
test('28BYJ-48: doğru sırada döner, yanlış sırada (8, 9, 10, 11) yalnız titrer', () => {
  assert.ok(Math.abs(stepperTurns('8, 10, 9, 11')) > 600);
  assert.ok(Math.abs(stepperTurns('8, 9, 10, 11')) < 20);
});

test('AccelStepper: motor hedefe tam varır (yavaşlarken takılmaz)', () => {
  const p = PROJECTS.find((q) => /AccelStepper/.test(q.name));
  for (const [v, a] of [[400, 3200], [800, 400], [1000, 5000], [300, 777]]) {
    const { board, sim } = project(p.name, (s) => s.replace(/setMaxSpeed\([\d.]+\)/, `setMaxSpeed(${v})`).replace(/setAcceleration\([\d.]+\)/, `setAcceleration(${a})`));
    run(sim, 8);
    assert.match(sim.states.get(board.id).serial.join('\n'), /Konum: 200/, `${v} adım/s, ${a} adım/s²`);
  }
});

test('RC522: SPI hattı kopuksa kart okunmaz', () => {
  const name = PROJECTS.find((p) => p.build && p.build().components.some((x) => x.type === 'rc522')).name;
  const { c, board, sim } = project(name);
  const rf = c.components.find((x) => x.type === 'rc522');
  const w = c.wires.find((q) => [q.a, q.b].some((e) => e.id === rf.id && e.t === 3));
  assert.ok(w, 'MISO kablosu');
  c.removeWire(w.id);
  sim.changed();
  run(sim, 1);
  assert.match(sim.states.get(board.id).serial.join('\n'), /RC522 bulunamadı/);
});

test('randomSeed(analogRead(boş pin)): uygulamada her çalıştırma farklı, testte yinelenebilir', async () => {
  const { pinNoise } = await import('../src/mcu/noise.js');
  const seq = () => {
    const { sim, board } = project('Mors kodu çalıcı', () => 'void setup() { Serial.begin(9600); randomSeed(analogRead(A0)); for (int i = 0; i < 6; i++) Serial.println(random(0, 1000000)); }\nvoid loop() {}');
    run(sim, 0.5);
    return sim.states.get(board.id).serial.join(',');
  };
  assert.equal(seq(), seq());
  pinNoise.on = true;
  try {
    assert.notEqual(seq(), seq());
  } finally {
    pinNoise.on = false;
  }
});
