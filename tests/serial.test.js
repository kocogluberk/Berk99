import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/mcu/runtime.js';
import { BOARDS } from '../src/mcu/boards.js';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

function rt(code, board = 'uno', read = () => null) {
  const spec = BOARDS[board];
  const st = {};
  const r = new Runtime({ code, lang: spec.lang, spec, st, startTime: 0, read });
  let t = 0;
  const run = (s) => {
    for (const end = t + s; t < end - 1e-9; ) {
      t += 0.001;
      r.runUntil(t);
    }
    r.flushSerial();
  };
  return { st, r, run };
}

test('Serial.read ile gelen karakterleri yankılar, parseInt ve readStringUntil', () => {
  const { st, run } = rt(`
String komut = "";
void setup() { Serial.begin(9600); }
void loop() {
  if (Serial.available() > 0) {
    komut = Serial.readStringUntil('\\n');
    komut.trim();
    if (komut == "merhaba") Serial.println("selam!");
    else if (komut.startsWith("sayi")) { Serial.println(komut.substring(5).toInt() * 2); }
    else { Serial.print("bilinmiyor: "); Serial.println(komut); }
  }
  delay(10);
}`);
  run(0.05);
  st.rx = 'merhaba\n';
  run(0.05);
  st.rx += 'sayi 21\n';
  run(0.05);
  st.rx += 'xyz \r\n';
  run(0.05);
  assert.deepEqual(st.serial, ['selam!', '42', 'bilinmiyor: xyz']);
});

test('Serial.parseInt', () => {
  const { st, run } = rt(`void setup(){Serial.begin(9600);} void loop(){ if (Serial.available()) { int a = Serial.parseInt(); Serial.println(a + 1); } delay(5); }`);
  run(0.02);
  st.rx = '41\n';
  run(0.02);
  assert.equal(st.serial[0], '42');
});

test('2 boyutlu dizi (tuş haritası)', () => {
  const { st, run } = rt(`
char tuslar[2][3] = { {'1','2','3'}, {'4','5','6'} };
int m[2][2];
void setup() { Serial.begin(9600); m[1][0] = 7; Serial.println(tuslar[1][2]); Serial.println(m[1][0] + tuslar[0][0]); }
void loop() { delay(100); }`);
  run(0.01);
  assert.deepEqual(st.serial, ['6', '56']);
});

test('Python input() satır bekler', () => {
  const { st, run } = rt(`ad = input("Adın? ")\nprint("Merhaba", ad)\n`, 'pico');
  run(0.05);
  assert.equal(st.serial.length, 1);
  st.rx = 'Berk\n';
  run(0.05);
  assert.deepEqual(st.serial, ['Adın? ', 'Merhaba Berk']);
});

function buttonCircuit(board, code, pinName) {
  const c = new Circuit();
  const b = c.addComponent(board, { code }, { x: 0, z: 10 });
  const btn = c.addComponent('button', {}, { x: 0, z: 0 });
  const P = (n) => ({ id: b.id, t: c.terminalsOf(b).findIndex((p) => p.name === n) });
  c.addWire(P(pinName), { id: btn.id, t: 0 });
  c.addWire({ id: btn.id, t: 1 }, P('GND'));
  const sim = new Simulation(c);
  for (let j = 0; j < 6; j++) sim.advance(1 / 60);
  const press = (k) => {
    for (let i = 0; i < k; i++) {
      btn.props.pressed = true;
      sim.changed();
      for (let j = 0; j < 3; j++) sim.advance(1 / 60);
      btn.props.pressed = false;
      sim.changed();
      for (let j = 0; j < 3; j++) sim.advance(1 / 60);
    }
  };
  return { c, b, sim, press };
}

test('Arduino attachInterrupt düşen kenarları sayar', () => {
  const { b, sim, press } = buttonCircuit(
    'uno',
    `volatile int sayac = 0;
void say() { sayac++; }
void setup() { Serial.begin(9600); pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), say, FALLING); }
void loop() { Serial.println(sayac); delay(50); }`,
    '2',
  );
  press(4);
  for (let j = 0; j < 6; j++) sim.advance(1 / 60);
  const st = sim.states.get(b.id);
  assert.equal(st.error, null, st.error?.message);
  assert.equal(st.serial.at(-1), '4');
});

test('MicroPython Pin.irq ve gpiozero when_pressed', () => {
  let t = buttonCircuit(
    'pico',
    `from machine import Pin
import time
n = 0
def isr(p):
    global n
    n += 1
b = Pin(14, Pin.IN, Pin.PULL_UP)
b.irq(trigger=Pin.IRQ_FALLING, handler=isr)
while True:
    print(n)
    time.sleep(0.05)
`,
    'GP14',
  );
  t.press(3);
  for (let j = 0; j < 6; j++) t.sim.advance(1 / 60);
  let st = t.sim.states.get(t.b.id);
  assert.equal(st.error, null, st.error?.message);
  assert.equal(st.serial.at(-1), '3');

  t = buttonCircuit(
    'rpi4',
    `from gpiozero import Button
from signal import pause
basma = 0
def bas():
    global basma
    basma += 1
    print("basıldı", basma)
b = Button(2)
b.when_pressed = bas
pause()
`,
    'GPIO2',
  );
  t.press(2);
  st = t.sim.states.get(t.b.id);
  assert.equal(st.error, null, st.error?.message);
  assert.deepEqual(st.serial, ['basıldı 1', 'basıldı 2']);
});
