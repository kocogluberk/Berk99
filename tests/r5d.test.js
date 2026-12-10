import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R5D } from '../src/parts/r5d.js';
import { localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { MORE } from '../src/parts/sheets/r5d.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';
import { ICONS } from '../src/ui/library.js';
import { buildModel, modelBounds } from '../src/models/index.js';
import { checkSheet } from './sheet-rules.js';

const T = (c, k, n) => {
  const t = c.terminalsOf(k).findIndex((q) => q.name === n);
  assert.ok(t >= 0, `${k.type}: '${n}' ucu yok`);
  return { id: k.id, t };
};
const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};

/** Uno + modül: wiring [[kart pini, modül ucu], ...] */
function rig(mod, wiring, code, props) {
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -10, z: 6 });
  const m = c.addComponent(mod, props || {}, { x: 6, z: 0 });
  for (const [a, b] of wiring) c.addWire(T(c, u, a), T(c, m, b));
  const s = new Simulation(c);
  const lines = () => {
    const st = s.states.get(u.id);
    assert.equal(st.error, null, st.error && `${st.error.message} (satır ${st.error.line})`);
    return st.serial.join('\n').trim().split('\n');
  };
  return { c, u, m, s, run: (sec) => steps(s, sec), lines, r: () => s.result.comp.get(m.id) };
}
function supply(V = 5) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.01 }, { x: -20, z: 0 });
  return { c, bat, P: { id: bat.id, t: 0 }, G: { id: bat.id, t: 1 } };
}

// ---------------------------------------------------------------- kayıt

test('r5d: 14 parça; bilgi kartı, ayrıntılı kart, fiyat, İngilizce ad, simge, 3B model', () => {
  assert.equal(R5D.length, 14);
  for (const def of R5D) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    const names = localTerminals({ type: def.type, props: def.defaults() }).map((p) => p.name);
    for (const n of names) assert.ok(ds.pins[n], `${def.type}: '${n}' ucu kartta açıklanmamış`);
    assert.ok(MORE[def.type], `${def.type}: ayrıntılı kart`);
    assert.deepEqual(checkSheet(def.type), [], def.type);
    assert.ok(Number.isFinite(PRICES[def.type]), `${def.type}: fiyat`);
    assert.ok(partNameEn(def.type), `${def.type}: İngilizce ad`);
    assert.ok(ICONS[def.type], `${def.type}: simge`);
    const c = new Circuit();
    const comp = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const g = buildModel(comp);
    let meshes = 0;
    g.traverse((o) => o.isMesh && meshes++);
    assert.ok(meshes >= 3 && meshes <= 40, `${def.type}: ${meshes} ağ`);
    const b = modelBounds(g);
    assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), `${def.type}: sınır`);
  }
});

test('r5d: her parça beslenince çözüm hatasız', () => {
  for (const def of R5D) {
    const { c, P, G } = supply(5);
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const n = localTerminals(u).length;
    const r = c.addComponent('resistor', { resistance: 1000 }, { x: 10, z: 0 });
    c.addWire(P, { id: r.id, t: 0 });
    c.addWire({ id: r.id, t: 1 }, { id: u.id, t: 0 });
    c.addWire(G, { id: u.id, t: n - 1 });
    const s = new Simulation(c);
    steps(s, 0.05);
    const res = s.result;
    assert.ok(res.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!res.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${res.warnings.join(' | ')}`);
  }
});

test('r5d: ayrıntılı karttaki örnek kodlar hatasız çalışır', () => {
  for (const [type, m] of Object.entries(MORE)) {
    if (!m.code) continue;
    const c = new Circuit();
    const u = c.addComponent('uno', { code: m.code.src ?? m.code }, { x: -10, z: 6 });
    c.addComponent(type, {}, { x: 6, z: 0 });
    const s = new Simulation(c);
    steps(s, 0.3);
    const st = s.states.get(u.id);
    assert.equal(st.error, null, `${type}: ${st.error?.message} (satır ${st.error?.line})`);
  }
});

// ---------------------------------------------------------------- ekranlar

const TFT_WIRES = [
  ['5V', 'VCC'],
  ['GND', 'GND'],
  ['10', 'CS'],
  ['8', 'RESET'],
  ['9', 'A0'],
  ['11', 'SDA'],
  ['13', 'SCK'],
  ['3V3', 'LED'],
];

test('ST7735: Adafruit_GFX çizimleri ekran listesine düşer, arka ışık LED ucundan', () => {
  const code = `#include <Adafruit_GFX.h>
#include <Adafruit_ST7735.h>
Adafruit_ST7735 tft = Adafruit_ST7735(10, 9, 8);
void setup() {
  Serial.begin(9600);
  tft.initR(INITR_BLACKTAB);
  tft.setRotation(1);
  tft.fillScreen(ST77XX_BLACK);
  tft.setTextColor(ST77XX_YELLOW);
  tft.setTextSize(2);
  tft.setCursor(4, 4);
  tft.print("Merhaba");
  tft.fillCircle(80, 80, 20, tft.color565(255, 0, 0));
  Serial.println(tft.width());
}
void loop() {}`;
  const r = rig('st7735', TFT_WIRES, code);
  r.run(0.3);
  assert.equal(r.lines()[0], '160'); // döndürülmüş: 160 × 128
  const res = r.r();
  assert.equal(res.on, true);
  assert.equal(res.rot, 1);
  assert.ok(res.bl > 0.9);
  assert.deepEqual(
    res.ops.map((o) => o.op),
    ['fill', 'text', 'fcirc'],
  );
  assert.equal(res.ops[1].s, 'Merhaba');
  assert.equal(res.ops[1].fg, '#ffff00');
  assert.equal(res.ops[2].color, '#ff0000');
});

test('ST7735: CS bağlı değilse begin uyarır, ekran beyaz kalır', () => {
  const code = `#include <Adafruit_ST7735.h>
Adafruit_ST7735 tft = Adafruit_ST7735(10, 9, 8);
void setup() { Serial.begin(9600); tft.initR(INITR_BLACKTAB); tft.fillScreen(0); }
void loop() {}`;
  const r = rig(
    'st7735',
    TFT_WIRES.filter(([a]) => a !== '10'),
    code,
  );
  r.run(0.2);
  assert.match(r.lines().join('\n'), /⚠/);
  assert.equal(r.r().on, false);
});

test('ILI9341: 240 × 320, metin ve dikdörtgen', () => {
  const code = `#include <Adafruit_ILI9341.h>
Adafruit_ILI9341 tft = Adafruit_ILI9341(10, 9, 8);
void setup() {
  Serial.begin(9600);
  tft.begin();
  tft.fillScreen(ILI9341_BLUE);
  tft.fillRect(10, 10, 100, 40, ILI9341_WHITE);
  tft.setCursor(0, 60);
  tft.println("ILI9341");
  Serial.println(tft.height());
}
void loop() {}`;
  const r = rig(
    'ili9341',
    [
      ['5V', 'VCC'],
      ['GND', 'GND'],
      ['10', 'CS'],
      ['8', 'RESET'],
      ['9', 'DC'],
      ['11', 'SDI'],
      ['13', 'SCK'],
      ['5V', 'LED'],
    ],
    code,
  );
  r.run(0.3);
  assert.equal(r.lines()[0], '320');
  const res = r.r();
  assert.equal(res.on, true);
  assert.equal(res.ops[0].color, '#0000ff');
  assert.ok(res.ops.some((o) => o.op === 'text' && o.s === 'ILI9341'));
});

test('Nokia 5110: yazılım SPI, display() ile görünür, kontrast', () => {
  const code = `#include <Adafruit_PCD8544.h>
Adafruit_PCD8544 lcd = Adafruit_PCD8544(7, 6, 5, 4, 3);
void setup() {
  lcd.begin();
  lcd.setContrast(55);
  lcd.clearDisplay();
  lcd.setTextColor(BLACK);
  lcd.setCursor(0, 0);
  lcd.print("Nokia");
  lcd.drawLine(0, 20, 83, 20, BLACK);
}
void loop() { delay(100); }`;
  const r = rig(
    'nokia5110',
    [
      ['3V3', 'VCC'],
      ['GND', 'GND'],
      ['7', 'CLK'],
      ['6', 'DIN'],
      ['5', 'DC'],
      ['4', 'CE'],
      ['3', 'RST'],
    ],
    code,
  );
  r.run(0.3);
  let res = r.r();
  assert.equal(res.on, true);
  assert.equal(res.contrast, 55);
  assert.equal(res.ops.length, 0, 'display() çağrılmadan tampon görünmez');
  r.u.props.code = code.replace('drawLine(0, 20, 83, 20, BLACK);', 'drawLine(0, 20, 83, 20, BLACK); lcd.display();');
  const r2 = rig(
    'nokia5110',
    [
      ['3V3', 'VCC'],
      ['GND', 'GND'],
      ['7', 'CLK'],
      ['6', 'DIN'],
      ['5', 'DC'],
      ['4', 'CE'],
      ['3', 'RST'],
    ],
    r.u.props.code,
  );
  r2.run(0.3);
  res = r2.r();
  assert.ok(res.ops.some((o) => o.op === 'text' && o.s === 'Nokia' && o.fg === 1));
  assert.ok(res.ops.some((o) => o.op === 'line'));
});

test('Nokia 5110: 5 V besleme uyarısı', () => {
  const { c, P, G } = supply(5);
  const u = c.addComponent('nokia5110', {}, { x: 0, z: 0 });
  c.addWire(P, T(c, u, 'VCC'));
  c.addWire(G, T(c, u, 'GND'));
  const s = new Simulation(c);
  steps(s, 0.05);
  assert.ok(s.result.warnings.some((w) => /3,6|3\.6|5110/.test(w)), s.result.warnings.join(' | '));
});

test('SH1106: I2C (0x3C) ile bulunur, Adafruit_SH1106G çizer', () => {
  const code = `#include <Wire.h>
#include <Adafruit_SH110X.h>
Adafruit_SH1106G oled = Adafruit_SH1106G(128, 64, &Wire, -1);
void setup() {
  Serial.begin(9600);
  Serial.println(oled.begin(0x3C, true));
  oled.clearDisplay();
  oled.setTextColor(SH110X_WHITE);
  oled.setTextSize(1);
  oled.setCursor(0, 0);
  oled.println("SH1106");
  oled.drawRect(0, 20, 128, 44, SH110X_WHITE);
  oled.display();
}
void loop() {}`;
  const r = rig(
    'sh1106',
    [
      ['5V', 'VCC'],
      ['GND', 'GND'],
      ['A4', 'SDA'],
      ['A5', 'SCL'],
    ],
    code,
  );
  r.run(0.3);
  assert.equal(r.lines()[0], '1');
  const res = r.r();
  assert.equal(res.on, true);
  assert.ok(res.ops.some((o) => o.op === 'text' && o.s === 'SH1106'));
  assert.ok(res.ops.some((o) => o.op === 'rect'));
});

test('1088AS matris: sütun (anot) + direnç → satır (katot) noktayı yakar', () => {
  const { c, P, G } = supply(5);
  const m = c.addComponent('matrix1088', {}, { x: 0, z: 0 });
  const r = c.addComponent('resistor', { resistance: 220 }, { x: 10, z: 0 });
  c.addWire(P, { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, T(c, m, 'C3'));
  c.addWire(G, T(c, m, 'R2'));
  const s = new Simulation(c);
  steps(s, 0.1);
  const res = s.result.comp.get(m.id);
  assert.ok(res.lit[1 * 8 + 2] > 0.5, `R2C3: ${res.lit[10]}`);
  assert.equal(res.lit.filter((v) => v > 0.05).length, 1);
  assert.ok(res.I > 0.01 && res.I < 0.02, `I = ${res.I}`);
});

// ---------------------------------------------------------------- motorlar

test('FS90R: 1500 µs durur, 1000 / 2000 µs zıt yönlerde tam hız', () => {
  const code = (us) => `#include <Servo.h>
Servo s;
void setup() { s.attach(9); s.writeMicroseconds(${us}); }
void loop() {}`;
  const rpm = (us) => {
    const r = rig(
      'fs90r',
      [
        ['5V', '5V'],
        ['GND', 'GND'],
        ['9', 'SİNYAL'],
      ],
      code(us),
    );
    r.run(0.4);
    return r.r().rpm;
  };
  assert.ok(Math.abs(rpm(1500)) < 1);
  const f = rpm(2000);
  const b = rpm(1000);
  assert.ok(Math.abs(f) > 90 && Math.abs(f) < 130, `rpm ${f}`); // 5 V ≈ 113 dev/dk
  assert.ok(Math.sign(f) === -Math.sign(b) && Math.abs(b) > 90);
});

test('N20: 6 V ile döner, enkoder kesmeyle sayılır, yön işareti', () => {
  const code = `volatile long n = 0;
void enc() { if (digitalRead(3)) n--; else n++; }
void setup() { Serial.begin(9600); attachInterrupt(digitalPinToInterrupt(2), enc, RISING); }
void loop() { delay(500); noInterrupts(); long k = n; interrupts(); Serial.println(k); }`;
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -10, z: 6 });
  const m = c.addComponent('n20enc', {}, { x: 6, z: 0 });
  const bat = c.addComponent('battery', { voltage: 6, internalR: 0.05 }, { x: 20, z: 0 });
  c.addWire(T(c, u, '5V'), T(c, m, 'VCC'));
  c.addWire(T(c, u, 'GND'), T(c, m, 'GND'));
  c.addWire(T(c, u, '2'), T(c, m, 'C1'));
  c.addWire(T(c, u, '3'), T(c, m, 'C2'));
  c.addWire({ id: bat.id, t: 0 }, T(c, m, 'M1'));
  c.addWire({ id: bat.id, t: 1 }, T(c, m, 'M2'));
  c.addWire({ id: bat.id, t: 1 }, T(c, u, 'GND'));
  const s = new Simulation(c);
  steps(s, 1.1);
  const res = s.result.comp.get(m.id);
  assert.ok(res.rpm > 100 && res.rpm < 200, `rpm ${res.rpm}`);
  const st = s.states.get(u.id);
  assert.equal(st.error, null);
  const out = st.serial.join('\n').trim().split('\n').map(Number);
  // 1 s'de ≈ 150/60 tur × 700 darbe ≈ 1750 yükselen kenar (yarım saniyede ≈ 875)
  assert.ok(out[0] > 300, `sayım ${out}`);
  assert.ok(out[1] > out[0]);
});

const STEP_CODE = `#include <AccelStepper.h>
AccelStepper m(AccelStepper::DRIVER, 3, 4);
void setup() {
  Serial.begin(9600);
  m.setMaxSpeed(800);
  m.setAcceleration(1600);
  m.moveTo(200);
}
void loop() {
  m.run();
  if (m.distanceToGo() == 0 && millis() > 100) { Serial.println(m.currentPosition()); while (1) {} }
}`;

function stepRig(drv, code = STEP_CODE, extra = []) {
  const isA = drv === 'a4988';
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -14, z: 6 });
  const d = c.addComponent(drv, {}, { x: 4, z: 0 });
  const mot = c.addComponent('nema17', {}, { x: 14, z: 0 });
  const bat = c.addComponent('battery', { voltage: 12, internalR: 0.05 }, { x: 24, z: 0 });
  const w = (a, b) => c.addWire(a, b);
  w(T(c, u, '3'), T(c, d, 'STEP'));
  w(T(c, u, '4'), T(c, d, 'DIR'));
  w(T(c, u, 'GND'), T(c, d, 'GND2'));
  if (isA) {
    w(T(c, u, '5V'), T(c, d, 'VDD'));
    w(T(c, d, 'RST'), T(c, d, 'SLP'));
  } else {
    w(T(c, u, '5V'), T(c, d, 'RST'));
    w(T(c, u, '5V'), T(c, d, 'SLP'));
  }
  w({ id: bat.id, t: 0 }, T(c, d, 'VMOT'));
  w({ id: bat.id, t: 1 }, T(c, d, 'GND'));
  w({ id: bat.id, t: 1 }, T(c, u, 'GND'));
  const coil = isA ? ['1A', '1B', '2A', '2B'] : ['A1', 'A2', 'B1', 'B2'];
  ['A+', 'A−', 'B+', 'B−'].forEach((n, i) => w(T(c, d, coil[i]), T(c, mot, n)));
  for (const [a, b] of extra) w(T(c, u, a), T(c, d, b));
  return { c, u, d, mot, s: new Simulation(c) };
}

for (const drv of ['a4988', 'drv8825']) {
  test(`${drv} + NEMA17: AccelStepper 200 tam adım → 360°`, () => {
    const { s, u, d, mot } = stepRig(drv);
    steps(s, 1.5);
    const st = s.states.get(u.id);
    assert.equal(st.error, null, st.error?.message);
    assert.equal(st.serial.join('\n').trim(), '200');
    const rd = s.result.comp.get(d.id);
    assert.equal(rd.active, true, rd.why);
    assert.equal(rd.steps, 200);
    const rm = s.result.comp.get(mot.id);
    assert.ok(Math.abs(Math.abs(rm.angle) - 360) < 0.5, `açı ${rm.angle}`);
    assert.ok(Math.abs(rm.I) > 0.3, `akım ${rm.I}`);
  });
}

test('A4988: MS1–MS3 yüksek → 1/16 adım (200 darbe = 22,5°)', () => {
  const { s, d, mot } = stepRig('a4988', STEP_CODE, [
    ['5V', 'MS1'],
    ['5V', 'MS2'],
    ['5V', 'MS3'],
  ]);
  steps(s, 1.5);
  assert.equal(s.result.comp.get(d.id).res, 16);
  assert.ok(Math.abs(Math.abs(s.result.comp.get(mot.id).angle) - 22.5) < 0.3);
});

test('A4988: RST boşta → sürücü kapalı ve uyarı', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', { code: 'void setup(){} void loop(){}' }, { x: -14, z: 6 });
  const d = c.addComponent('a4988', {}, { x: 4, z: 0 });
  const bat = c.addComponent('battery', { voltage: 12, internalR: 0.05 }, { x: 24, z: 0 });
  c.addWire(T(c, u, '5V'), T(c, d, 'VDD'));
  c.addWire(T(c, u, 'GND'), T(c, d, 'GND2'));
  c.addWire({ id: bat.id, t: 0 }, T(c, d, 'VMOT'));
  c.addWire({ id: bat.id, t: 1 }, T(c, d, 'GND'));
  c.addWire({ id: bat.id, t: 1 }, T(c, u, 'GND'));
  const s = new Simulation(c);
  steps(s, 0.1);
  assert.equal(s.result.comp.get(d.id).active, false);
  assert.ok(s.result.warnings.some((w) => /RST/.test(w)), s.result.warnings.join(' | '));
});

// ---------------------------------------------------------------- H köprüleri

function bridge(type, pins, inputs, V = 6) {
  const { c, P, G } = supply(V);
  const d = c.addComponent(type, {}, { x: 0, z: 0 });
  const mot = c.addComponent('resistor', { resistance: 10 }, { x: 12, z: 0 });
  c.addWire(P, T(c, d, pins.vcc));
  c.addWire(G, T(c, d, pins.gnd));
  if (pins.vm) c.addWire(P, T(c, d, pins.vm));
  if (pins.vmg) c.addWire(G, T(c, d, pins.vmg));
  c.addWire(T(c, d, pins.o1), { id: mot.id, t: 0 });
  c.addWire(T(c, d, pins.o2), { id: mot.id, t: 1 });
  for (const [n, v] of Object.entries(inputs)) c.addWire(v ? P : G, T(c, d, n));
  const s = new Simulation(c);
  steps(s, 0.05);
  return { r: s.result.comp.get(d.id), vm: s.result.comp.get(mot.id), s };
}

test('DRV8833: AIN1/AIN2 yön; 00 boşta (coast)', () => {
  const pins = { vcc: 'VCC', gnd: 'GND', o1: 'AO1', o2: 'AO2' };
  const f = bridge('drv8833', pins, { AIN1: 1, AIN2: 0 });
  const b = bridge('drv8833', pins, { AIN1: 0, AIN2: 1 });
  const z = bridge('drv8833', pins, { AIN1: 0, AIN2: 0 });
  assert.ok(f.r.motorA > 5, `ileri ${f.r.motorA}`);
  assert.ok(b.r.motorA < -5, `geri ${b.r.motorA}`);
  assert.ok(Math.abs(z.r.iA) < 1e-3);
});

test('L9110S: A-IA/A-IB yön ve fren', () => {
  const pins = { vcc: 'VCC', gnd: 'GND', o1: 'MA1', o2: 'MA2' };
  const f = bridge('l9110s', pins, { 'A-IA': 1, 'A-IB': 0 });
  const b = bridge('l9110s', pins, { 'A-IA': 0, 'A-IB': 1 });
  assert.ok(f.r.motorA > 4);
  assert.ok(b.r.motorA < -4);
  assert.ok(Math.abs(f.r.iA) > 0.4 && Math.abs(f.r.iA) < 0.6, `iA ${f.r.iA}`);
});

test('BTS7960: R_EN/L_EN + RPWM ileri, IS akım ölçüm çıkışı', () => {
  const pins = { vcc: 'VCC', gnd: 'GND', vm: 'B+', vmg: 'B−', o1: 'M+', o2: 'M−' };
  const f = bridge('bts7960', pins, { R_EN: 1, L_EN: 1, RPWM: 1, LPWM: 0 }, 12);
  assert.ok(f.r.motor > 11, `motor ${f.r.motor}`);
  assert.ok(f.r.I > 1 && f.r.I < 1.3, `I ${f.r.I}`);
  const off = bridge('bts7960', pins, { R_EN: 0, L_EN: 0, RPWM: 1, LPWM: 0 }, 12);
  assert.ok(Math.abs(off.r.motor) < 0.5);
});

// ---------------------------------------------------------------- DFPlayer

test('DFPlayer Mini: begin, play, BUSY düşük, parça bitince olay', () => {
  const code = `#include <SoftwareSerial.h>
#include <DFRobotDFPlayerMini.h>
SoftwareSerial ss(10, 11);
DFRobotDFPlayerMini mp3;
void setup() {
  Serial.begin(9600);
  ss.begin(9600);
  Serial.println(mp3.begin(ss));
  mp3.volume(20);
  mp3.play(2);
  Serial.println(mp3.readState());
  Serial.println(digitalRead(4));
}
void loop() {
  if (mp3.available() && mp3.readType() == DFPlayerPlayFinished) { Serial.print("bitti "); Serial.println(mp3.read()); while (1) {} }
}`;
  const r = rig(
    'dfplayer',
    [
      ['5V', 'VCC'],
      ['GND', 'GND'],
      ['11', 'RX'],
      ['10', 'TX'],
      ['4', 'BUSY'],
    ],
    code,
    { tracks: 3, length: 1 },
  );
  r.run(2);
  const out = r.lines();
  assert.equal(out[0], '1');
  assert.equal(out[1], String(0x201));
  assert.equal(out[2], '0'); // BUSY çalarken düşük
  assert.equal(out[3], 'bitti 2');
  assert.equal(r.r().playing, false);
});

test('N20: DRV8833 üzerinden PWM ile sürülünce döner (faz harmanlı gerilim)', async () => {
  const { PROJECTS } = await import('../src/projects.js');
  const { Simulation } = await import('../src/sim/simulation.js');
  const p = PROJECTS.find((q) => q.name.startsWith('Enkoderli motor devir'));
  const c = p.build();
  const b = c.components.find((k) => k.props.code != null);
  b.props.code = b.props.code.replace(/digitalWrite\(\s*5\s*,\s*HIGH\s*\)/, 'analogWrite(5, 200)');
  const sim = new Simulation(c);
  for (let i = 0; i < 120; i++) sim.advance(1 / 60);
  const m = c.components.find((k) => k.type === 'n20enc');
  const assert = (await import('node:assert/strict')).default;
  assert.ok(sim.result.comp.get(m.id).rpm > 100, `rpm ${sim.result.comp.get(m.id).rpm}`);
});
