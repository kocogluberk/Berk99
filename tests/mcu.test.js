import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Runtime } from '../src/mcu/runtime.js';
import { BOARDS } from '../src/mcu/boards.js';
import { EXAMPLES } from '../src/mcu/examples.js';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

function run(code, board = 'uno', seconds = 1, read = () => null) {
  const spec = BOARDS[board];
  const st = {};
  const rt = new Runtime({ code, lang: spec.lang, spec, st, startTime: 0, read });
  const trace = [];
  for (let t = 0.001; t <= seconds + 1e-9; t += 0.001) {
    rt.runUntil(t);
    const p13 = st.pins?.get(spec.builtinLed ?? 17);
    trace.push(p13 ? p13.value : 0);
  }
  rt.flushSerial();
  return { st, rt, trace };
}

test('C: Blink 500 ms aralıkla pin 13’ü değiştirir', () => {
  const { st, trace } = run(EXAMPLES.find((e) => e.id === 'blink').code, 'uno', 2);
  assert.equal(st.error, null);
  assert.equal(trace[200], 1);
  assert.equal(trace[700], 0);
  assert.equal(trace[1200], 1);
  assert.equal(st.serial[0], 'Blink basladi');
});

test('C: aritmetik, int bölme, diziler, fonksiyon, switch ve Serial', () => {
  const code = `
int kare(int x) { return x * x; }
int dizi[] = {3, 1, 4, 1, 5};
float f = 7 / 2;
float g = 7 / 2.0;
void setup() {
  Serial.begin(9600);
  int toplam = 0;
  for (int i = 0; i < 5; i++) toplam += dizi[i];
  Serial.println(toplam);
  Serial.println(kare(12));
  Serial.println(f);
  Serial.println(g);
  int x = 2;
  switch (x) { case 1: Serial.println("bir"); break; case 2: Serial.println("iki"); case 3: Serial.println("uc"); break; default: Serial.println("yok"); }
  int k = 32767; k++;
  Serial.println(k);
  Serial.println(10 % 3);
  Serial.println(String("a") + 5);
  Serial.println(255, HEX);
  Serial.println(sizeof(dizi) / sizeof(dizi[0]));
  Serial.println(map(512, 0, 1023, 0, 255));
  char c = 'A';
  Serial.println(c);
}
void loop() { delay(1000); }`;
  const { st } = run(code, 'uno', 0.1);
  assert.equal(st.error, null, st.error?.message);
  assert.deepEqual(st.serial, ['14', '144', '3.00', '3.50', 'iki', 'uc', '-32768', '1', 'a5', 'FF', '5', '127', 'A']);
});

test('C: delay olmayan sonsuz döngü arayüzü dondurmaz', () => {
  const code = `int n = 0; void setup() {} void loop() { n++; if (n > 100000000) n = 0; }`;
  const t0 = Date.now();
  const { st } = run(code, 'uno', 0.2);
  assert.equal(st.error, null);
  assert.ok(Date.now() - t0 < 3000);
});

test('C: sözdizimi hatası doğru satırı gösterir', () => {
  const code = `void setup() {\n  pinMode(13, OUTPUT)\n  digitalWrite(13, HIGH);\n}\nvoid loop() {}`;
  const { st } = run(code, 'uno', 0.01);
  assert.ok(st.error);
  assert.equal(st.error.line, 2);
  assert.match(st.error.message, /;/);
});

test('C: tanımsız değişken ve olmayan pin hata verir', () => {
  let r = run(`void setup() { x = 5; } void loop() {}`, 'uno', 0.01);
  assert.match(r.st.error.message, /tanımlı değil/);
  r = run(`void setup() { pinMode(40, OUTPUT); } void loop() {}`, 'uno', 0.01);
  assert.match(r.st.error.message, /pin yok/);
});

test('C: digitalRead INPUT_PULLUP boşta HIGH, analogRead gerilimi okur', () => {
  const code = `void setup(){ Serial.begin(9600); pinMode(2, INPUT_PULLUP); Serial.println(digitalRead(2)); Serial.println(analogRead(A0)); } void loop(){ delay(100); }`;
  const { st } = run(code, 'uno', 0.01, (g) => (g === 14 ? 2.5 : null));
  assert.deepEqual(st.serial, ['1', '512']);
});

test('Python RPi.GPIO: LED yanıp söner ve print çalışır', () => {
  const { st, trace } = run(EXAMPLES.find((e) => e.id === 'pi-led').code, 'rpi4', 1.2);
  assert.equal(st.error, null, st.error?.message);
  assert.equal(trace[200], 1);
  assert.equal(trace[700], 0);
  assert.equal(st.serial[0], 'Yanıp sönme: 1');
});

test('Python: setmode çağrılmadan setup hata verir', () => {
  const { st } = run(`import RPi.GPIO as GPIO\nGPIO.setup(17, GPIO.OUT)\n`, 'rpi4', 0.01);
  assert.match(st.error.message, /setmode/);
  assert.equal(st.error.line, 2);
});

test('Python: dil özellikleri', () => {
  const code = `
def topla(a, b=10):
    return a + b

liste = [x * 2 for x in range(5) if x != 2]
print(liste)
print(topla(1), topla(1, 2))
s = 0
for i in range(1, 4):
    s += i
print(s, 7 // 2, 7 / 2, 2 ** 10)
ad = "Pico"
print(f"Merhaba {ad}! {3.14159:.2f}")
if 1 < 2 < 3 and not False:
    print("zincir")
a, b = 1, 2
a, b = b, a
print(a, b, len("abc"), "x" * 3)
`;
  const { st } = run(code, 'pico', 0.05);
  assert.equal(st.error, null, st.error?.message);
  assert.deepEqual(st.serial, ['[0, 2, 6, 8]', '11 3', '6 3 3.5 1024', 'Merhaba Pico! 3.14', 'zincir', '2 1 3 xxx']);
});

test('Python: girinti hatası satır numarası verir', () => {
  const { st } = run(`while True:\nprint(1)\n`, 'pico', 0.01);
  assert.ok(st.error);
  assert.equal(st.error.line, 2);
});

test('Pico machine.Pin toggle', () => {
  const { st, trace } = run(EXAMPLES.find((e) => e.id === 'pico-blink').code, 'pico', 1.2);
  assert.equal(st.error, null, st.error?.message);
  assert.equal(trace[200], 1);
  assert.equal(trace[700], 0);
});

test('tüm örnek programlar listelendikleri her kartta hatasız çalışır', () => {
  const boardsOf = { arduino: ['uno', 'nano'], esp32: ['esp32'], rpi: ['rpi4'], pico: ['pico'] };
  for (const ex of EXAMPLES) {
    for (const fam of ex.boards) {
      for (const board of boardsOf[fam]) {
        const { st } = run(ex.code, board, 0.3, () => 0);
        assert.equal(st.error, null, `${ex.id} @ ${board}: ${st.error?.message} (satır ${st.error?.line})`);
      }
    }
  }
});

test('her kartın varsayılan programı hatasız çalışır', async () => {
  const { getPart } = await import('../src/parts/index.js');
  for (const key of Object.keys(BOARDS)) {
    const { st } = run(getPart(key).defaults().code, key, 0.3, () => 0);
    assert.equal(st.error, null, `${key}: ${st.error?.message}`);
  }
});

test('Simülasyon: Arduino Uno pin 13 → 220 Ω → LED → GND, LED yanıp söner', () => {
  const c = new Circuit();
  const uno = c.addComponent('uno', { code: EXAMPLES.find((e) => e.id === 'blink').code }, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: 220 }, { x: 10, z: -8 });
  const led = c.addComponent('led', { color: 'green' }, { x: 14, z: -8 });
  const pins = c.terminalsOf(uno);
  const t13 = pins.findIndex((p) => p.name === '13');
  const tg = pins.findIndex((p) => p.name === 'GND');
  c.addWire({ id: uno.id, t: t13 }, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: led.id, t: 0 });
  c.addWire({ id: led.id, t: 1 }, { id: uno.id, t: tg });
  const sim = new Simulation(c);
  const samples = [];
  for (let k = 0; k < 120; k++) {
    sim.advance(1 / 60);
    samples.push(sim.result.comp.get(led.id).I);
  }
  const on = samples.filter((i) => i > 0.008).length;
  const off = samples.filter((i) => i < 1e-5).length;
  assert.ok(on > 40 && off > 40, `on=${on} off=${off}`);
  const max = Math.max(...samples);
  assert.ok(max > 0.009 && max < 0.014, `I=${max}`);
});

test('Simülasyon: Arduino analogRead potansiyometreyi izler', () => {
  const c = new Circuit();
  const code = `int v = 0; void setup(){ Serial.begin(9600); } void loop(){ v = analogRead(A0); Serial.println(v); delay(50); }`;
  const uno = c.addComponent('uno', { code }, { x: 0, z: 0 });
  const pot = c.addComponent('potentiometer', { resistance: 10000, position: 25 }, { x: 0, z: 10 });
  const pins = c.terminalsOf(uno);
  const T = (n) => pins.findIndex((p) => p.name === n);
  c.addWire({ id: uno.id, t: T('5V') }, { id: pot.id, t: 0 });
  c.addWire({ id: pot.id, t: 2 }, { id: uno.id, t: T('GND') });
  c.addWire({ id: pot.id, t: 1 }, { id: uno.id, t: T('A0') });
  const sim = new Simulation(c);
  for (let k = 0; k < 20; k++) sim.advance(1 / 60);
  const st = sim.states.get(uno.id);
  const last = Number(st.serial[st.serial.length - 1]);
  assert.ok(Math.abs(last - 767) <= 3, `A0=${last}`);
});

test('C: fonksiyon içi static değişken çağrılar arasında değerini korur', () => {
  const code = `
int say() { static int n = 0; n++; return n; }
void setup() { Serial.begin(9600); }
void loop() {
  static int k = 10;
  k += 5;
  if (k <= 25) { Serial.print(say()); Serial.print(" "); Serial.println(k); }
  delay(50);
}`;
  const { st } = run(code, 'uno', 0.5);
  assert.equal(st.error, null);
  assert.deepEqual(st.serial.slice(0, 3), ['1 15', '2 20', '3 25']);
});

test('C: Serial.print ondalıklı değerde ikinci argümanı basamak sayısı, tam sayıda taban sayar', () => {
  const { st } = run(`void setup(){ float x = 3.14159; float y = 2; int n = 5;
    Serial.println(x, 2); Serial.println(x, 4); Serial.println(x, 0); Serial.println(y, 2);
    Serial.println(n, 2); Serial.println(255, 16); Serial.println(1.0 / 3, 3); }
  void loop(){}`, 'uno', 0.05);
  assert.deepEqual(st.serial, ['3.14', '3.1416', '3', '2.00', '101', 'FF', '0.333']);
});
