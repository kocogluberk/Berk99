import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b} (±${tol})`);

function bench(board, code) {
  const c = new Circuit();
  const b = c.addComponent(board, { code }, { x: 0, z: 12 });
  const P = (comp, name) => {
    const t = c.terminalsOf(comp).findIndex((p) => p.name === name);
    assert.ok(t >= 0, `${comp.type} ${name}`);
    return { id: comp.id, t };
  };
  const wire = (a, bb) => c.addWire(a, bb);
  const run = (sim, s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  return { c, b, P, wire, run };
}

const serial = (sim, b) => sim.states.get(b.id).serial;
const noErr = (sim, b) => assert.equal(sim.states.get(b.id).error, null, sim.states.get(b.id).error?.message);

test('Arduino Servo kütüphanesi servoyu istenen açıya döndürür', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <Servo.h>
Servo s;
void setup() { s.attach(9); s.write(30); }
void loop() { delay(1000); }`);
  const sv = c.addComponent('servo', {}, { x: 0, z: 0 });
  wire(P(b, '5V'), P(sv, '5V'));
  wire(P(b, 'GND'), P(sv, 'GND'));
  wire(P(b, '9'), P(sv, 'SİNYAL'));
  const sim = new Simulation(c);
  run(sim, 1);
  noErr(sim, b);
  near(sim.result.comp.get(sv.id).angle, 30, 1);
});

test('LCD I2C metni gösterir; bağlı değilse uyarı verir', () => {
  const code = `#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
void setup() { Serial.begin(9600); lcd.init(); lcd.backlight(); lcd.setCursor(0, 0); lcd.print("Merhaba"); lcd.setCursor(0, 1); lcd.print(3.14159); }
void loop() { delay(500); }`;
  let t = bench('uno', code);
  const lcd = t.c.addComponent('lcd', {}, { x: 0, z: 0 });
  t.wire(t.P(t.b, '5V'), t.P(lcd, 'VCC'));
  t.wire(t.P(t.b, 'GND'), t.P(lcd, 'GND'));
  t.wire(t.P(t.b, 'A4'), t.P(lcd, 'SDA'));
  t.wire(t.P(t.b, 'A5'), t.P(lcd, 'SCL'));
  let sim = new Simulation(t.c);
  t.run(sim, 0.5);
  noErr(sim, t.b);
  const rows = sim.result.comp.get(lcd.id).rows;
  assert.equal(rows[0].trimEnd(), 'Merhaba');
  assert.equal(rows[1].trimEnd(), '3.14');
  // SDA/SCL yanlış pinde
  t = bench('uno', code);
  const lcd2 = t.c.addComponent('lcd', {}, { x: 0, z: 0 });
  t.wire(t.P(t.b, '5V'), t.P(lcd2, 'VCC'));
  t.wire(t.P(t.b, 'GND'), t.P(lcd2, 'GND'));
  t.wire(t.P(t.b, '2'), t.P(lcd2, 'SDA'));
  t.wire(t.P(t.b, '3'), t.P(lcd2, 'SCL'));
  sim = new Simulation(t.c);
  t.run(sim, 0.5);
  assert.ok(serial(sim, t.b).some((l) => l.includes('LCD') && l.includes('bulunamadı')));
  assert.deepEqual(sim.result.comp.get(lcd2.id).rows, []);
});

test('HC-SR04 pulseIn mesafeyi verir', () => {
  const { c, b, P, wire, run } = bench('uno', `
const int TRIG = 9, ECHO = 10;
void setup() { Serial.begin(9600); pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); }
void loop() {
  digitalWrite(TRIG, LOW); delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW);
  long sure = pulseIn(ECHO, HIGH);
  int cm = sure / 58;
  Serial.println(cm);
  delay(100);
}`);
  const us = c.addComponent('hcsr04', { distance: 37 }, { x: 0, z: 0 });
  wire(P(b, '5V'), P(us, 'VCC'));
  wire(P(b, 'GND'), P(us, 'GND'));
  wire(P(b, '9'), P(us, 'TRIG'));
  wire(P(b, '10'), P(us, 'ECHO'));
  const sim = new Simulation(c);
  run(sim, 0.5);
  noErr(sim, b);
  const s = serial(sim, b);
  assert.equal(s[s.length - 1], '37');
});

test('DHT11 sıcaklık ve nem okunur, bağlı değilse nan', () => {
  const code = `#include <DHT.h>
DHT dht(2, DHT11);
void setup() { Serial.begin(9600); dht.begin(); }
void loop() { float t = dht.readTemperature(); float h = dht.readHumidity(); Serial.print(t); Serial.print(" "); Serial.println(h); delay(500); }`;
  const { c, b, P, wire, run } = bench('uno', code);
  const d = c.addComponent('dht11', { temperature: 27, humidity: 61 }, { x: 0, z: 0 });
  wire(P(b, '5V'), P(d, 'VCC'));
  wire(P(b, 'GND'), P(d, 'GND'));
  wire(P(b, '2'), P(d, 'DATA'));
  const sim = new Simulation(c);
  run(sim, 0.3);
  noErr(sim, b);
  assert.equal(serial(sim, b)[0], '27.00 61.00');
  const t2 = bench('uno', code);
  const sim2 = new Simulation(t2.c);
  t2.run(sim2, 0.3);
  assert.equal(serial(sim2, t2.b)[0], 'nan nan');
});

test('NeoPixel renkleri ve akım çekişi', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <Adafruit_NeoPixel.h>
Adafruit_NeoPixel strip(8, 6, NEO_GRB + NEO_KHZ800);
void setup() { strip.begin(); strip.setPixelColor(0, strip.Color(255, 0, 0)); strip.setPixelColor(7, 0, 0, 255); strip.show(); }
void loop() { delay(100); }`);
  const np = c.addComponent('neopixel', { count: 8 }, { x: 0, z: 0 });
  wire(P(b, '5V'), P(np, '5V'));
  wire(P(b, 'GND'), P(np, 'GND'));
  wire(P(b, '6'), P(np, 'DIN'));
  const sim = new Simulation(c);
  run(sim, 0.3);
  noErr(sim, b);
  const r = sim.result.comp.get(np.id);
  assert.deepEqual(r.colors[0], [255, 0, 0]);
  assert.deepEqual(r.colors[7], [0, 0, 255]);
  near(r.I, 0.004 + 0.04, 0.005);
});

test('Stepper kütüphanesi motoru döndürür', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <Stepper.h>
Stepper m(2048, 8, 10, 9, 11);
void setup() { m.setSpeed(10); m.step(512); }
void loop() { delay(100); }`);
  const st = c.addComponent('stepper', {}, { x: 0, z: 0 });
  wire(P(b, '5V'), P(st, '+5V'));
  wire(P(b, 'GND'), P(st, 'GND'));
  wire(P(b, '8'), P(st, 'IN1'));
  wire(P(b, '9'), P(st, 'IN2'));
  wire(P(b, '10'), P(st, 'IN3'));
  wire(P(b, '11'), P(st, 'IN4'));
  const sim = new Simulation(c);
  // güç gelsin diye önce bir adım çöz
  run(sim, 4);
  noErr(sim, b);
  near(Math.abs(sim.result.comp.get(st.id).angle), 90, 2);
});

test('Joystick analog eksenleri ve PIR çıkışı', () => {
  const { c, b, P, wire, run } = bench('uno', `void setup(){ Serial.begin(9600); pinMode(7, INPUT); } void loop(){ Serial.print(analogRead(A0)); Serial.print(" "); Serial.println(digitalRead(7)); delay(100); }`);
  const j = c.addComponent('joystick', { x: 80, y: 50 }, { x: -5, z: 0 });
  const pir = c.addComponent('pir', { motion: true }, { x: 5, z: 0 });
  wire(P(b, '5V'), P(j, '5V'));
  wire(P(b, 'GND'), P(j, 'GND'));
  wire(P(b, 'A0'), P(j, 'VRx'));
  wire(P(b, '5V'), P(pir, 'VCC'));
  wire(P(b, 'GND'), P(pir, 'GND'));
  wire(P(b, '7'), P(pir, 'OUT'));
  const sim = new Simulation(c);
  run(sim, 0.5);
  noErr(sim, b);
  const [a, d] = serial(sim, b).at(-1).split(' ').map(Number);
  near(a, 818, 5);
  assert.equal(d, 1);
});

test('Pico: DHT11 ve NeoPixel (MicroPython)', () => {
  const { c, b, P, wire, run } = bench(
    'pico',
    `from machine import Pin
import dht, neopixel, time
d = dht.DHT11(Pin(15))
np = neopixel.NeoPixel(Pin(16), 8)
while True:
    d.measure()
    print(d.temperature(), d.humidity())
    np[0] = (0, 255, 0)
    np.write()
    time.sleep(0.5)
`,
  );
  const d = c.addComponent('dht11', { temperature: 21, humidity: 40 }, { x: -5, z: 0 });
  const np = c.addComponent('neopixel', {}, { x: 5, z: 0 });
  wire(P(b, 'VBUS'), P(d, 'VCC'));
  wire(P(b, 'GND'), P(d, 'GND'));
  wire(P(b, 'GP15'), P(d, 'DATA'));
  wire(P(b, 'VBUS'), P(np, '5V'));
  wire(P(b, 'GND'), P(np, 'GND'));
  wire(P(b, 'GP16'), P(np, 'DIN'));
  const sim = new Simulation(c);
  run(sim, 0.5);
  noErr(sim, b);
  assert.equal(serial(sim, b)[0], '21 40');
  assert.deepEqual(sim.result.comp.get(np.id).colors[0], [0, 255, 0]);
});

test('Raspberry Pi: gpiozero DistanceSensor ve AngularServo', () => {
  const { c, b, P, wire, run } = bench(
    'rpi4',
    `from gpiozero import DistanceSensor, AngularServo
from time import sleep
sensor = DistanceSensor(echo=24, trigger=23)
servo = AngularServo(18, min_angle=-90, max_angle=90)
servo.angle = 45
while True:
    print(round(sensor.distance * 100))
    sleep(0.2)
`,
  );
  const us = c.addComponent('hcsr04', { distance: 25 }, { x: -5, z: 0 });
  const sv = c.addComponent('servo', {}, { x: 5, z: 0 });
  wire(P(b, '5V'), P(us, 'VCC'));
  wire(P(b, 'GND'), P(us, 'GND'));
  wire(P(b, 'GPIO23'), P(us, 'TRIG'));
  wire(P(b, 'GPIO24'), P(us, 'ECHO'));
  wire(P(b, '5V'), P(sv, '5V'));
  wire(P(b, 'GND'), P(sv, 'GND'));
  wire(P(b, 'GPIO18'), P(sv, 'SİNYAL'));
  const sim = new Simulation(c);
  run(sim, 0.6);
  noErr(sim, b);
  assert.equal(serial(sim, b).at(-1), '25');
  near(sim.result.comp.get(sv.id).angle, 135, 1);
});
