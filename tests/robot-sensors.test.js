import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RobotWorld, TRACKS, ROBOT, LINE_RGB } from '../src/robot/world.js';
import { autoMap, writeSensors, advanceWithRobot, scanAngle } from '../src/robot/bind.js';
import { sharpVolts, colorOf } from '../src/parts/robot.js';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { Runtime } from '../src/mcu/runtime.js';

test("5'li dizi: ortadaki sensör çizgide tam siyah, kenarlar beyaz; kayınca ağırlık merkezi kayar", () => {
  const w = new RobotWorld('oval');
  w.robot.x = 0;
  w.robot.z = 55;
  w.robot.th = Math.PI;
  const a = w.lineArray(5);
  assert.ok(a[2] > 0.95 && a[0] < 0.05 && a[4] < 0.05, a.join());
  const pos = (v) => v.reduce((s, x, i) => s + x * (i - 2), 0) / v.reduce((s, x) => s + x, 0);
  w.robot.z += 1.6; // θ=π: +z robotun soluna (−yan) kayar → çizgi robotun sağında görünür
  const b = w.lineArray(5);
  assert.ok(pos(b) > 0.5, `konum ${pos(b)} ${b.join()}`);
});

test('Sharp IR: eğri ve dünya ölçümü', () => {
  assert.ok(Math.abs(sharpVolts(10) - 2.33) < 0.05);
  assert.ok(Math.abs(sharpVolts(80) - 0.41) < 0.05);
  assert.ok(sharpVolts(5) < sharpVolts(10), '10 cm altında gerilim düşer');
  const w = new RobotWorld('free'); // önünde 200 cm
  w.robot.x = 150;
  assert.ok(Math.abs(w.irDistance() - (50 - ROBOT.irAhead)) < 1, `${w.irDistance()}`);
});

test('renk sensörü: işaretin üstünde rengini, çizgide siyahı görür', () => {
  const w = new RobotWorld('colors');
  const z = TRACKS.colors.zones[0];
  // sensör (ileri 3, yana 3) noktası işaretin içine düşsün: θ=π → yan +3 → −z
  w.robot.x = z.x + 3; // robot çizginin üstünde, sensör çizginin 3 cm sağında
  w.robot.z = z.z;
  w.robot.th = Math.PI;
  assert.deepEqual(w.color(), z.rgb);
  assert.deepEqual(w.colorAt(0, 55), LINE_RGB);
  assert.deepEqual(colorOf({ props: { color: 'blue' } }), [40, 80, 210]);
});

test('tampon: duvara sağ önden değince sağ basılı', () => {
  const w = new RobotWorld('free');
  w.robot.x = 200 - ROBOT.radius - 0.3;
  w.robot.z = 0;
  w.robot.th = -0.8; // duvar robotun sağ önünde (θ<0 → duvar +yan)
  const [l, r] = w.bumpers();
  assert.equal(r, true);
  assert.equal(l, false);
  w.robot.x = 0;
  assert.deepEqual(w.bumpers(), [false, false]);
});

function encCircuit() {
  const c = new Circuit();
  const uno = c.addComponent('uno', {
    code: `volatile long n = 0;
void say() { n++; }
void setup() { pinMode(2, INPUT); attachInterrupt(digitalPinToInterrupt(2), say, RISING); Serial.begin(9600); }
void loop() { Serial.println(n); delay(100); }`,
  }, { x: 0, z: 0 });
  const e = c.addComponent('wheelenc', {}, { x: 6, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  c.addWire(P(uno, '5V'), P(e, 'VCC'));
  c.addWire(P(uno, 'GND'), P(e, 'GND'));
  c.addWire(P(uno, '2'), P(e, 'D0'));
  return { c, uno, e };
}

test('tekerlek enkoderi: bir tur = 20 darbe, kesmeyle sayılır', () => {
  const { c, uno, e } = encCircuit();
  const sim = new Simulation(c);
  sim.advance(0.05);
  e.encEdges = 40; // bir tam tur
  for (let i = 0; i < 30; i++) sim.advance(0.01);
  const st = sim.states.get(uno.id);
  const last = st.serial.join('\n').trim().split(/\s+/).pop();
  assert.equal(+last, 20, st.serial.join('|'));
});

test('robot dünyasında enkoder: 1 m yolda ~97 darbe (Ø6,6 cm, 20 delik)', () => {
  const { c, e } = encCircuit();
  const w = new RobotWorld('free');
  const map = { left: null, right: null, lines: [], sonars: [], arrays: [], encoders: [e.id], irs: [], colors: [], bumpers: [], imus: [], scan: null };
  w.robot.wl.ang = 0;
  writeSensors(w, c, map);
  w.robot.wl.ang = 100 / 3.3; // 1 m yuvarlanma (rad)
  writeSensors(w, c, map);
  const pulses = e.encEdges / 2;
  assert.ok(Math.abs(pulses - 96.5) < 1, `${pulses}`);
});

test('eşleme: yeni sensörler ve servolu sonar', () => {
  const c = new Circuit();
  c.addComponent('ttmotor', {}, { x: 0, z: 0 });
  c.addComponent('ttmotor', {}, { x: 4, z: 0 });
  c.addComponent('linearray5', {}, { x: 8, z: 0 });
  c.addComponent('wheelenc', {}, { x: 12, z: 0 });
  c.addComponent('wheelenc', {}, { x: 16, z: 0 });
  c.addComponent('hcsr04', {}, { x: 20, z: 0 });
  const sv = c.addComponent('servo', {}, { x: 24, z: 0 });
  c.addComponent('microswitch', {}, { x: 28, z: 0 });
  const m = autoMap(c);
  assert.equal(m.arrays.length, 1);
  assert.equal(m.encoders.length, 2);
  assert.equal(m.bumpers.length, 1);
  assert.equal(m.scan, sv.id);
  const sim = new Simulation(c);
  sim.states.set(sv.id, { angle: 0 });
  assert.ok(Math.abs(scanAngle(sim, m) - Math.PI / 2) < 1e-9, 'servo 0° → sağa bakar');
  const w = new RobotWorld('free');
  writeSensors(w, c, m, sim);
  const us = c.components.find((x) => x.type === 'hcsr04');
  assert.ok(Math.abs(us.props.distance - (130 - 0)) < 12, `sağa bakan sonar ${us.props.distance}`);
});

test('TCS34725 kütüphanesi robot rengini okur', () => {
  const c = new Circuit();
  const uno = c.addComponent('uno', {
    code: `Adafruit_TCS34725 tcs;
void setup() { Serial.begin(9600); if (tcs.begin()) Serial.println("ok"); }
void loop() { Serial.print(tcs.red8()); Serial.print(","); Serial.println(tcs.blue8()); delay(50); }`,
  }, { x: 0, z: 0 });
  const t = c.addComponent('tcs34725', {}, { x: 6, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  c.addWire(P(uno, '5V'), P(t, 'VIN'));
  c.addWire(P(uno, 'GND'), P(t, 'GND'));
  c.addWire(P(uno, 'A4'), P(t, 'SDA'));
  c.addWire(P(uno, 'A5'), P(t, 'SCL'));
  t.rgb = [210, 40, 45];
  const sim = new Simulation(c);
  for (let i = 0; i < 20; i++) sim.advance(0.01);
  const out = sim.states.get(uno.id).serial.join('');
  assert.match(out, /ok/);
  assert.match(out, /210,45/);
});
void Runtime;
void advanceWithRobot;
