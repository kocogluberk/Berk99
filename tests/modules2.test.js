import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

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

test('OLED: yazı ve şekiller ekrana gelir', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);
void setup() {
  ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  ekran.clearDisplay();
  ekran.setTextSize(2);
  ekran.setTextColor(SSD1306_WHITE);
  ekran.setCursor(0, 0);
  ekran.println("Merhaba");
  ekran.drawCircle(100, 40, 10, SSD1306_WHITE);
  ekran.display();
}
void loop() { delay(100); }`);
  const o = c.addComponent('oled', {}, { x: 0, z: 0 });
  wire(P(b, '5V'), P(o, 'VCC'));
  wire(P(b, 'GND'), P(o, 'GND'));
  wire(P(b, 'A4'), P(o, 'SDA'));
  wire(P(b, 'A5'), P(o, 'SCL'));
  const sim = new Simulation(c);
  run(sim, 0.3);
  noErr(sim, b);
  const ops = sim.result.comp.get(o.id).ops;
  assert.ok(ops.some((x) => x.op === 'text' && x.s === 'Merhaba' && x.size === 2));
  assert.ok(ops.some((x) => x.op === 'circle' && x.r === 10));
});

test('Tuş takımı getKey basılan tuşu bir kez verir', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <Keypad.h>
const byte S = 4, K = 4;
char tuslar[S][K] = { {'1','2','3','A'}, {'4','5','6','B'}, {'7','8','9','C'}, {'*','0','#','D'} };
byte satir[S] = {9, 8, 7, 6};
byte sutun[K] = {5, 4, 3, 2};
Keypad tk = Keypad(makeKeymap(tuslar), satir, sutun, S, K);
void setup() { Serial.begin(9600); }
void loop() { char t = tk.getKey(); if (t) Serial.println(t); delay(10); }`);
  const kp = c.addComponent('keypad', {}, { x: 0, z: 0 });
  ['9', '8', '7', '6', '5', '4', '3', '2'].forEach((pin, i) => wire(P(b, pin), { id: kp.id, t: i }));
  const sim = new Simulation(c);
  run(sim, 0.2);
  kp.props.key = '5';
  run(sim, 0.2);
  kp.props.key = null;
  run(sim, 0.1);
  kp.props.key = '#';
  run(sim, 0.1);
  noErr(sim, b);
  assert.deepEqual(serial(sim, b), ['5', '#']);
});

test('Döner enkoder kesmeyle sayılır', () => {
  const { c, b, P, wire, run } = bench('uno', `volatile int sayac = 0;
void donus() { if (digitalRead(4) != digitalRead(2)) sayac++; else sayac--; }
void setup() { Serial.begin(9600); pinMode(2, INPUT); pinMode(4, INPUT); attachInterrupt(digitalPinToInterrupt(2), donus, FALLING); }
void loop() { Serial.println(sayac); delay(50); }`);
  const enc = c.addComponent('encoder', {}, { x: 0, z: 0 });
  wire(P(b, '5V'), P(enc, '+'));
  wire(P(b, 'GND'), P(enc, 'GND'));
  wire(P(b, '2'), P(enc, 'CLK'));
  wire(P(b, '4'), P(enc, 'DT'));
  const sim = new Simulation(c);
  run(sim, 0.2);
  const def = getPart('encoder');
  const st = sim.states.get(enc.id);
  for (let i = 0; i < 3; i++) def.turn(enc, st, 1);
  run(sim, 0.3);
  def.turn(enc, st, -1);
  run(sim, 0.3);
  noErr(sim, b);
  assert.equal(serial(sim, b).at(-1), '2');
});

test('IR kumanda komutu okunur', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <IRremote.hpp>
void setup() { Serial.begin(9600); IrReceiver.begin(11, ENABLE_LED_FEEDBACK); }
void loop() {
  if (IrReceiver.decode()) { Serial.println(IrReceiver.decodedIRData.command, HEX); IrReceiver.resume(); }
  delay(20);
}`);
  const ir = c.addComponent('irrecv', {}, { x: 0, z: 0 });
  wire(P(b, '5V'), P(ir, 'VCC'));
  wire(P(b, 'GND'), P(ir, 'GND'));
  wire(P(b, '11'), P(ir, 'OUT'));
  const sim = new Simulation(c);
  run(sim, 0.2);
  sim.states.get(ir.id).queue.push(0x18, 0x45);
  run(sim, 0.3);
  noErr(sim, b);
  assert.deepEqual(serial(sim, b), ['18', '45']);
});

test('TM1637 sayı gösterir, MAX7219 satır yakar', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <TM1637Display.h>
#include <LedControl.h>
TM1637Display ekran(2, 3);
LedControl lc = LedControl(12, 11, 10, 1);
void setup() {
  ekran.setBrightness(5);
  ekran.showNumberDec(42);
  lc.shutdown(0, false);
  lc.setIntensity(0, 8);
  lc.clearDisplay(0);
  lc.setRow(0, 2, 0b10101010);
  lc.setLed(0, 7, 0, true);
}
void loop() { delay(100); }`);
  const tm = c.addComponent('tm1637', {}, { x: -5, z: 0 });
  const mx = c.addComponent('max7219', {}, { x: 5, z: 0 });
  wire(P(b, '5V'), P(tm, 'VCC'));
  wire(P(b, 'GND'), P(tm, 'GND'));
  wire(P(b, '2'), P(tm, 'CLK'));
  wire(P(b, '3'), P(tm, 'DIO'));
  wire(P(b, '5V'), P(mx, 'VCC'));
  wire(P(b, 'GND'), P(mx, 'GND'));
  wire(P(b, '12'), P(mx, 'DIN'));
  wire(P(b, '11'), P(mx, 'CLK'));
  wire(P(b, '10'), P(mx, 'CS'));
  const sim = new Simulation(c);
  run(sim, 0.3);
  noErr(sim, b);
  assert.deepEqual(sim.result.comp.get(tm.id).segs, [0, 0, 0x66, 0x5b]);
  const rows = sim.result.comp.get(mx.id).rows;
  assert.equal(rows[2], 0b10101010);
  assert.equal(rows[7], 0x80);
});

test('MPU6050 açıları okunur', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <MPU6050_light.h>
MPU6050 mpu(Wire);
void setup() { Serial.begin(9600); Wire.begin(); byte s = mpu.begin(); Serial.println(s); }
void loop() { mpu.update(); Serial.println((int)mpu.getAngleX()); delay(100); }`);
  const m = c.addComponent('mpu6050', { tiltX: -30 }, { x: 0, z: 0 });
  wire(P(b, '5V'), P(m, 'VCC'));
  wire(P(b, 'GND'), P(m, 'GND'));
  wire(P(b, 'A4'), P(m, 'SDA'));
  wire(P(b, 'A5'), P(m, 'SCL'));
  const sim = new Simulation(c);
  run(sim, 0.3);
  noErr(sim, b);
  assert.equal(serial(sim, b)[0], '0');
  assert.equal(serial(sim, b).at(-1), '-30');
});

test('HC-05: telefondan gelen komut ve karta yanıt', () => {
  const { c, b, P, wire, run } = bench('uno', `#include <SoftwareSerial.h>
SoftwareSerial bt(10, 11);
void setup() { bt.begin(9600); pinMode(13, OUTPUT); }
void loop() {
  if (bt.available()) {
    char k = bt.read();
    if (k == '1') { digitalWrite(13, HIGH); bt.println("LED acik"); }
    if (k == '0') { digitalWrite(13, LOW); bt.println("LED kapali"); }
  }
  delay(10);
}`);
  const h = c.addComponent('hc05', {}, { x: 0, z: 0 });
  wire(P(b, '5V'), P(h, 'VCC'));
  wire(P(b, 'GND'), P(h, 'GND'));
  wire(P(b, '10'), P(h, 'TXD'));
  wire(P(b, '11'), P(h, 'RXD'));
  const sim = new Simulation(c);
  run(sim, 0.2);
  sim.states.get(h.id).outbox.push('1');
  run(sim, 0.2);
  noErr(sim, b);
  assert.equal(sim.states.get(b.id).pins.get(13).value, 1);
  assert.deepEqual(sim.states.get(h.id).log.map((l) => l.text), ['LED acik']);
});

test('Pico MicroPython ssd1306', () => {
  const { c, b, P, wire, run } = bench(
    'pico',
    `from machine import Pin, I2C
import ssd1306
i2c = I2C(0, sda=Pin(4), scl=Pin(5))
oled = ssd1306.SSD1306_I2C(128, 64, i2c)
oled.fill(0)
oled.text("Pico", 0, 0)
oled.rect(10, 20, 30, 15, 1)
oled.show()
`,
  );
  const o = c.addComponent('oled', {}, { x: 0, z: 0 });
  wire(P(b, '3V3'), P(o, 'VCC'));
  wire(P(b, 'GND'), P(o, 'GND'));
  wire(P(b, 'GP4'), P(o, 'SDA'));
  wire(P(b, 'GP5'), P(o, 'SCL'));
  const sim = new Simulation(c);
  run(sim, 0.3);
  noErr(sim, b);
  const ops = sim.result.comp.get(o.id).ops;
  assert.ok(ops.some((x) => x.op === 'text' && x.s === 'Pico'));
  assert.ok(ops.some((x) => x.op === 'rect' && x.w === 30));
});
