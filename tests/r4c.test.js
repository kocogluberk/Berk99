// r4c: sensör / ölçüm / güç / sürücü modülleri ve Arduino kütüphane bağlamaları
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R4C } from '../src/parts/r4c.js';
import { localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';
import { ICONS } from '../src/ui/library.js';
import { buildModel, modelBounds } from '../src/models/index.js';
import { prepareSketch } from '../src/mcu/arduinoExport.js';
import { checkSheet } from './sheet-rules.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);
const T = (c, k, n) => {
  const t = c.terminalsOf(k).findIndex((q) => q.name === n);
  assert.ok(t >= 0, `${k.type}: '${n}' ucu yok`);
  return { id: k.id, t };
};
const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};
const I2C = [
  ['A4', 'SDA'],
  ['A5', 'SCL'],
  ['GND', 'GND'],
];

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
  return { c, u, m, s, run: (sec) => steps(s, sec), lines, out: () => lines().join('\n') };
}
function supply(V = 5) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.01 }, { x: -20, z: 0 });
  return { c, bat, P: { id: bat.id, t: 0 }, G: { id: bat.id, t: 1 } };
}

// ---------------------------------------------------------------- kayıt

test('r4c: 12 parça; bilgi kartı, ayrıntılı kart, fiyat, İngilizce ad, simge, 3B model', () => {
  assert.equal(R4C.length, 12);
  for (const def of R4C) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    const names = localTerminals({ type: def.type, props: def.defaults() }).map((p) => p.name);
    for (const n of names) assert.ok(ds.pins[n], `${def.type}: '${n}' ucu kartta açıklanmamış`);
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

test('r4c: her parça beslenince çözüm hatasız', () => {
  for (const def of R4C) {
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

test('r4c: gerçek kart için kütüphane başlıkları eklenir', () => {
  const want = {
    'OneWire ow(2); DallasTemperature s(&ow);': ['OneWire.h', 'DallasTemperature.h'],
    'MAX6675 tc(6, 5, 4);': ['max6675.h'],
    'Adafruit_INA219 ina;': ['Adafruit_INA219.h'],
    'Adafruit_ADS1115 ads;': ['Adafruit_ADS1X15.h'],
    'Adafruit_MCP4725 dac;': ['Adafruit_MCP4725.h'],
    'VL53L0X tof;': ['VL53L0X.h'],
    'Adafruit_MLX90614 mlx;': ['Adafruit_MLX90614.h'],
  };
  for (const [decl, headers] of Object.entries(want)) {
    const r = prepareSketch(`${decl}\nvoid setup() {}\nvoid loop() {}`, 'uno');
    for (const h of headers) assert.match(r.ino, new RegExp(`#include <${h.replace('.', '\\.')}>`), decl);
  }
});

// ---------------------------------------------------------------- DS18B20

const DS_CODE = `#include <OneWire.h>
#include <DallasTemperature.h>
OneWire oneWire(2);
DallasTemperature sensors(&oneWire);
void setup() {
  Serial.begin(9600);
  sensors.begin();
  Serial.println(sensors.getDeviceCount());
  Serial.println(sensors.getTempCByIndex(0));
}
void loop() {
  sensors.requestTemperatures();
  float t = sensors.getTempCByIndex(0);
  if (t == DEVICE_DISCONNECTED_C) Serial.println("YOK");
  else Serial.println(t, 4);
  delay(200);
}`;

test('DS18B20: 4,7 kΩ pull-up ile okunur (12 bit, 0,0625 °C), açılışta 85 °C', () => {
  const r = rig('ds18b20', [['5V', 'VDD'], ['GND', 'GND'], ['2', 'DQ']], DS_CODE, { temp: 23.3 });
  const pu = r.c.addComponent('resistor', { resistance: 4700 }, { x: 4, z: 4 });
  r.c.addWire(T(r.c, r.m, 'VDD'), { id: pu.id, t: 0 });
  r.c.addWire({ id: pu.id, t: 1 }, T(r.c, r.m, 'DQ'));
  r.run(2.5);
  const out = r.lines();
  assert.equal(out[0], '1');
  assert.equal(out[1], '85.00');
  assert.equal(out[2], '23.3125'); // 23,3 → en yakın 1/16
  assert.equal(r.s.result.comp.get(r.m.id).pulled, true);
  // requestTemperatures 750 ms bekletir: 2,5 s'de en çok 3 okuma
  assert.ok(out.length - 2 <= 3, out.join('|'));
});

test('DS18B20: pull-up yoksa okuma −127 (DEVICE_DISCONNECTED_C) ve uyarı', () => {
  const r = rig('ds18b20', [['5V', 'VDD'], ['GND', 'GND'], ['2', 'DQ']], DS_CODE);
  r.run(0.6);
  const out = r.lines();
  assert.equal(out[0], '0');
  assert.equal(out[1], '-127.00');
  assert.equal(out[2], 'YOK');
});

test('DS18B20: aynı hatta iki sensör, çözünürlük 9 bit', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', {
    code: `OneWire ow(4);
DallasTemperature ds(&ow);
void setup() {
  Serial.begin(9600);
  ds.begin();
  ds.setResolution(9);
  ds.requestTemperatures();
  Serial.println(ds.getDeviceCount());
  Serial.println(ds.getTempCByIndex(0), 3);
  Serial.println(ds.getTempCByIndex(1), 3);
  Serial.println(ds.getTempFByIndex(1), 1);
}
void loop() {}`,
  }, { x: -10, z: 6 });
  const a = c.addComponent('ds18b20', { temp: 21.8 }, { x: 4, z: 0 });
  const b = c.addComponent('ds18b20', { temp: -10.2 }, { x: 8, z: 0 });
  const pu = c.addComponent('resistor', { resistance: 4700 }, { x: 4, z: 4 });
  for (const m of [a, b]) {
    c.addWire(T(c, u, '5V'), T(c, m, 'VDD'));
    c.addWire(T(c, u, 'GND'), T(c, m, 'GND'));
    c.addWire(T(c, u, '4'), T(c, m, 'DQ'));
  }
  c.addWire(T(c, u, '5V'), { id: pu.id, t: 0 });
  c.addWire({ id: pu.id, t: 1 }, T(c, u, '4'));
  const s = new Simulation(c);
  steps(s, 0.5);
  const st = s.states.get(u.id);
  assert.equal(st.error, null, st.error?.message);
  assert.deepEqual(st.serial.join('\n').trim().split('\n').map((x) => x.trim()), ['2', '22.000', '-10.000', '14.0']);
});

// ---------------------------------------------------------------- MAX6675

const TC_CODE = `#include "max6675.h"
MAX6675 tc(6, 5, 4);
void setup() { Serial.begin(9600); delay(500); }
void loop() {
  float t = tc.readCelsius();
  if (isnan(t)) Serial.println("ACIK");
  else Serial.println(t);
  delay(300);
}`;

test('MAX6675: 0,25 °C adımla okunur; termokupl açıkken NAN', () => {
  const r = rig('max6675', [['5V', 'VCC'], ['GND', 'GND'], ['6', 'SCK'], ['5', 'CS'], ['4', 'SO']], TC_CODE, { temp: 412.6 });
  r.run(1);
  assert.equal(r.lines().at(-1), '412.50');
  r.m.props.open = true;
  r.run(0.5);
  assert.equal(r.lines().at(-1), 'ACIK');
});

test('MAX6675: SO bağlı değilse okunamaz', () => {
  const r = rig('max6675', [['5V', 'VCC'], ['GND', 'GND'], ['6', 'SCK'], ['5', 'CS']], TC_CODE);
  r.run(1);
  assert.equal(r.lines().at(-1), 'ACIK');
});

// ---------------------------------------------------------------- INA219

test('INA219: okunan akım, gerilim ve güç devredeki gerçek değerler', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', {
    code: `#include <Wire.h>
#include <Adafruit_INA219.h>
Adafruit_INA219 ina219;
void setup() {
  Serial.begin(9600);
  if (!ina219.begin()) Serial.println("YOK");
}
void loop() {
  Serial.print(ina219.getBusVoltage_V(), 3); Serial.print(" ");
  Serial.print(ina219.getShuntVoltage_mV(), 2); Serial.print(" ");
  Serial.print(ina219.getCurrent_mA(), 1); Serial.print(" ");
  Serial.println(ina219.getPower_mW(), 0);
  delay(100);
}`,
  }, { x: -10, z: 6 });
  const ina = c.addComponent('ina219', {}, { x: 6, z: 0 });
  const bat = c.addComponent('battery', { voltage: 12, internalR: 0.01 }, { x: 20, z: 0 });
  const load = c.addComponent('resistor', { resistance: 47, power: 5 }, { x: 24, z: 0 });
  for (const [a, b] of I2C) c.addWire(T(c, u, a), T(c, ina, b));
  c.addWire(T(c, u, '5V'), T(c, ina, 'VCC'));
  c.addWire({ id: bat.id, t: 0 }, T(c, ina, 'VIN+'));
  c.addWire(T(c, ina, 'VIN−'), { id: load.id, t: 0 });
  c.addWire({ id: load.id, t: 1 }, { id: bat.id, t: 1 });
  c.addWire({ id: bat.id, t: 1 }, T(c, ina, 'GND'));
  const s = new Simulation(c);
  steps(s, 0.5);
  const st = s.states.get(u.id);
  assert.equal(st.error, null, st.error?.message);
  const [bus, shunt, mA, mW] = st.serial.join('\n').trim().split('\n').at(-1).split(' ').map(Number);
  const rl = s.result.comp.get(load.id);
  const iReal = Math.abs(rl.I) * 1000;
  near(mA, iReal, 0.15, 'akım');
  near(shunt, iReal * 0.1, 0.02, 'şönt');
  near(bus, Math.abs(rl.V), 0.005, 'hat');
  near(mW, iReal * bus, 3, 'güç');
  near(iReal, (12 / 47.11) * 1000, 2, 'devre');
});

// ---------------------------------------------------------------- ADS1115

test('ADS1115: A0–A3 gerçek düğüm gerilimleri; kazanç ve ADDR adresi', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', {
    code: `#include <Adafruit_ADS1X15.h>
Adafruit_ADS1115 ads;
void setup() {
  Serial.begin(9600);
  if (!ads.begin(0x49)) Serial.println("YOK");
  ads.setGain(GAIN_ONE);
  int16_t a0 = ads.readADC_SingleEnded(0);
  int16_t a1 = ads.readADC_SingleEnded(1);
  Serial.println(a0);
  Serial.println(ads.computeVolts(a0), 4);
  Serial.println(ads.computeVolts(a1), 4);
  Serial.println(ads.readADC_Differential_0_1());
  ads.setGain(GAIN_SIXTEEN);
  Serial.println(ads.readADC_SingleEnded(0));
}
void loop() {}`,
  }, { x: -10, z: 6 });
  const ads = c.addComponent('ads1115', {}, { x: 6, z: 0 });
  for (const [a, b] of I2C) c.addWire(T(c, u, a), T(c, ads, b));
  c.addWire(T(c, u, '5V'), T(c, ads, 'VDD'));
  c.addWire(T(c, u, '5V'), T(c, ads, 'ADDR')); // 0x49
  // bölücü: 5 V → 10 k → A0 → 10 k → A1 → 10 k → GND  (A0 = 3,333 V, A1 = 1,667 V)
  const r = [0, 1, 2].map((i) => c.addComponent('resistor', { resistance: 10000 }, { x: 20, z: i * 3 }));
  c.addWire(T(c, u, '5V'), { id: r[0].id, t: 0 });
  c.addWire({ id: r[0].id, t: 1 }, T(c, ads, 'A0'));
  c.addWire(T(c, ads, 'A0'), { id: r[1].id, t: 0 });
  c.addWire({ id: r[1].id, t: 1 }, T(c, ads, 'A1'));
  c.addWire(T(c, ads, 'A1'), { id: r[2].id, t: 0 });
  c.addWire({ id: r[2].id, t: 1 }, T(c, u, 'GND'));
  const s = new Simulation(c);
  steps(s, 0.3);
  const st = s.states.get(u.id);
  assert.equal(st.error, null, st.error?.message);
  const out = st.serial.join('\n').trim().split('\n').map((x) => x.trim());
  const v0 = s.result.comp.get(ads.id).ain[0];
  near(v0, 5 * (2 / 3), 0.02, 'bölücü');
  near(Number(out[0]), (v0 / 4.096) * 32768, 1);
  near(Number(out[1]), v0, 0.0002);
  near(Number(out[2]), v0 / 2, 0.002);
  near(Number(out[3]), ((v0 / 2) / 4.096) * 32768, 2);
  assert.equal(out[4], '32767'); // ±0,256 V ölçekte doyar
  assert.ok(!out.includes('YOK'));
});

test('ADS1115: yanlış adres → begin false', () => {
  const r = rig('ads1115', [...I2C, ['5V', 'VDD']], `Adafruit_ADS1115 ads;
void setup() { Serial.begin(9600); Serial.println(ads.begin(0x48) ? "VAR" : "YOK"); Serial.println(ads.begin(0x4A) ? "VAR" : "YOK"); }
void loop() {}`);
  r.run(0.2);
  assert.deepEqual(r.lines(), ['VAR', 'YOK']);
});

// ---------------------------------------------------------------- MCP4725

test('MCP4725: setVoltage OUT ucunu gerçek gerilim kaynağı gibi sürer; analogRead ile geri okunur', () => {
  const r = rig('mcp4725', [...I2C, ['5V', 'VDD'], ['A0', 'OUT']], `#include <Adafruit_MCP4725.h>
Adafruit_MCP4725 dac;
void setup() {
  Serial.begin(9600);
  Serial.println(dac.begin(0x62) ? "VAR" : "YOK");
  dac.setVoltage(1024, false);
  delay(50);
  Serial.println(analogRead(A0));
  dac.setVoltage(3072, false);
  delay(50);
  Serial.println(analogRead(A0));
}
void loop() {}`);
  const load = r.c.addComponent('resistor', { resistance: 1000 }, { x: 12, z: 4 });
  r.c.addWire(T(r.c, r.m, 'OUT'), { id: load.id, t: 0 });
  r.c.addWire({ id: load.id, t: 1 }, T(r.c, r.m, 'GND'));
  r.run(0.4);
  const out = r.lines();
  assert.equal(out[0], 'VAR');
  near(Number(out[1]), 256, 3);
  near(Number(out[2]), 767, 3);
  const rep = r.s.result.comp.get(r.m.id);
  near(rep.out, (3072 / 4096) * 5, 0.01, '1 kΩ yükte çıkış');
  assert.equal(rep.code, 3072);
});

test('MCP4725: kısa devrede çıkış akımı ≤ 24 mA ile sınırlı', () => {
  const { c, P, G } = supply(5);
  const d = c.addComponent('mcp4725', { eeprom: 4095 }, { x: 0, z: 0 });
  c.addWire(P, T(c, d, 'VDD'));
  c.addWire(G, T(c, d, 'GND'));
  const sh = c.addComponent('ammeter', {}, { x: 6, z: 0 });
  c.addWire(T(c, d, 'OUT'), { id: sh.id, t: 0 });
  c.addWire({ id: sh.id, t: 1 }, G);
  const s = new Simulation(c);
  steps(s, 0.05);
  near(Math.abs(s.result.comp.get(sh.id).I), 0.024, 0.002, 'kısa devre akımı');
});

// ---------------------------------------------------------------- VL53L0X

const TOF_CODE = `#include <Wire.h>
#include <VL53L0X.h>
VL53L0X sensor;
void setup() {
  Serial.begin(9600);
  Wire.begin();
  sensor.setTimeout(500);
  if (!sensor.init()) Serial.println("YOK");
}
void loop() {
  int d = sensor.readRangeSingleMillimeters();
  if (sensor.timeoutOccurred()) Serial.println("ZAMAN ASIMI");
  else Serial.println(d);
  delay(50);
}`;

test('VL53L0X: mesafe mm; menzil dışında 8190; uzun menzil ayarı', () => {
  const r = rig('vl53l0x', [...I2C, ['5V', 'VIN']], TOF_CODE, { distance: 437 });
  r.run(0.4);
  assert.equal(r.lines().at(-1), '437');
  r.m.props.distance = 1500;
  r.run(0.3);
  assert.equal(r.lines().at(-1), '8190');
  r.m.props.target = false;
  r.m.props.distance = 300;
  r.run(0.3);
  assert.equal(r.lines().at(-1), '8190');
  assert.ok(!r.lines().includes('YOK'));
});

test('VL53L0X: XSHUT LOW iken sensör yok (init false, zaman aşımı)', () => {
  const r = rig('vl53l0x', [...I2C, ['5V', 'VIN'], ['GND', 'XSHUT']], TOF_CODE);
  r.run(0.3);
  assert.equal(r.lines()[0], 'YOK');
  assert.equal(r.lines().at(-1), 'ZAMAN ASIMI');
});

// ---------------------------------------------------------------- MLX90614

test('MLX90614: cisim ve ortam sıcaklığı (0,02 °C)', () => {
  const r = rig('mlx90614', [...I2C, ['5V', 'VIN']], `#include <Adafruit_MLX90614.h>
Adafruit_MLX90614 mlx = Adafruit_MLX90614();
void setup() {
  Serial.begin(9600);
  if (!mlx.begin()) Serial.println("YOK");
  Serial.println(mlx.readObjectTempC());
  Serial.println(mlx.readAmbientTempC());
  Serial.println(mlx.readObjectTempF(), 1);
}
void loop() {}`, { object: 36.9, ambient: 22.5 });
  r.run(0.2);
  assert.deepEqual(r.lines(), ['36.90', '22.50', '98.4']);
});

// ---------------------------------------------------------------- MT3608

function boost(vin, vout, rload) {
  const { c, P, G, bat } = supply(vin);
  const m = c.addComponent('mt3608', { vout }, { x: 0, z: 0 });
  c.addWire(P, T(c, m, 'VIN+'));
  c.addWire(G, T(c, m, 'VIN−'));
  const r = c.addComponent('resistor', { resistance: rload, power: 50 }, { x: 8, z: 0 });
  c.addWire(T(c, m, 'VOUT+'), { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, T(c, m, 'VOUT−'));
  const res = c.solve();
  return { rep: res.comp.get(m.id), rl: res.comp.get(r.id), bat: res.comp.get(bat.id), res, m };
}

test('MT3608: 3,7 V → 12 V; giriş akımı = Pçıkış / (η·Vgiriş)', () => {
  const { rep } = boost(3.7, 12, 120);
  near(rep.vout, 12, 0.02, 'çıkış');
  const pout = (rep.vout ** 2) / 120;
  near(rep.iin, pout / (0.93 * 3.7) + 0.0015, 0.005, 'giriş akımı');
  assert.ok(rep.iin > rep.iout * 3, 'yükseltici: giriş akımı çıkıştan büyük');
});

test('MT3608: ayar girişten düşükse çıkış ≈ giriş − 0,4 V ve uyarı', () => {
  const { rep, res } = boost(12, 5, 100);
  near(rep.vout, 11.6, 0.1, 'diyot üzerinden geçiş');
  assert.ok(res.warnings.some((w) => /düşüremez/.test(w)), res.warnings.join('|'));
});

test('MT3608: aşırı yükte ~2 A anahtar akımı uyarısı', () => {
  const { rep, res } = boost(3.7, 12, 20);
  assert.ok(rep.iin > 2);
  assert.ok(res.warnings.some((w) => /2 A/.test(w)), res.warnings.join('|'));
});

// ---------------------------------------------------------------- TB6612FNG

function tbRig(code, vm = 9) {
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -10, z: 6 });
  const d = c.addComponent('tb6612', {}, { x: 6, z: 0 });
  const bat = c.addComponent('battery', { voltage: vm, internalR: 0.01 }, { x: 20, z: 0 });
  const ma = c.addComponent('resistor', { resistance: 10, power: 20 }, { x: 24, z: 0 }); // motor yerine 10 Ω
  c.addWire({ id: bat.id, t: 0 }, T(c, d, 'VM'));
  c.addWire({ id: bat.id, t: 1 }, T(c, d, 'GND'));
  c.addWire(T(c, u, 'GND'), T(c, d, 'GND'));
  c.addWire(T(c, u, '5V'), T(c, d, 'VCC'));
  for (const [p, n] of [['7', 'AIN1'], ['8', 'AIN2'], ['9', 'STBY']]) c.addWire(T(c, u, p), T(c, d, n));
  c.addWire(T(c, d, 'AO1'), { id: ma.id, t: 0 });
  c.addWire({ id: ma.id, t: 1 }, T(c, d, 'AO2'));
  return { c, u, d, ma, s: new Simulation(c) };
}

test('TB6612: ileri / geri / fren / bekleme; MOSFET düşümü L298N’den çok küçük', () => {
  const { c, u, d, ma, s } = tbRig(`void setup() { pinMode(7, OUTPUT); pinMode(8, OUTPUT); pinMode(9, OUTPUT); pinMode(3, OUTPUT); }
int faz = 0;
void loop() {
  int a1[] = {1, 0, 1, 1};
  int a2[] = {0, 1, 1, 0};
  int sb[] = {1, 1, 1, 0};
  digitalWrite(7, a1[faz]); digitalWrite(8, a2[faz]); digitalWrite(9, sb[faz]);
  faz = (faz + 1) % 4;
  delay(500);
}`);
  // PWMA boşta: dahili çekme LOW → fren; PWMA'yı 5 V'a bağla (tam hız)
  c.addWire(T(c, u, '5V'), T(c, d, 'PWMA'));
  const vAt = (t) => {
    steps(s, t);
    return s.result.comp.get(ma.id).V;
  };
  const fwd = vAt(0.25);
  near(fwd, 9 * (10 / 10.5), 0.1, 'ileri: 9 V · 10/(10 + 0,5)');
  assert.ok(9 - fwd < 0.6, `düşüm ${9 - fwd}`);
  near(vAt(0.5), -fwd, 0.1, 'geri');
  near(vAt(0.5), 0, 0.01, 'fren');
  const sb = vAt(0.5);
  near(sb, 0, 0.01, 'bekleme');
  assert.deepEqual(s.result.comp.get(d.id).modes, ['stop', 'stop']);
});

test('TB6612: PWMA %50 → ortalama motor gerilimi yarıya yakın', () => {
  const { c, u, ma, d, s } = tbRig(`void setup() { pinMode(7, OUTPUT); pinMode(8, OUTPUT); pinMode(9, OUTPUT); digitalWrite(7, HIGH); digitalWrite(8, LOW); digitalWrite(9, HIGH); analogWrite(3, 128); }
void loop() {}`);
  c.addWire(T(c, u, '3'), T(c, d, 'PWMA'));
  let sum = 0;
  let n = 0;
  steps(s, 0.2);
  for (let i = 0; i < 60; i++) {
    s.advance(1 / 600);
    sum += s.result.comp.get(ma.id).V;
    n++;
  }
  near(sum / n, 9 * (10 / 10.5) * (128 / 255), 0.6, 'ortalama');
});

// ---------------------------------------------------------------- RCWL-0516

test('RCWL-0516: hareket → OUT 3,3 V, hareket bitince ~2 s tutar; 3V3 regülatör çıkışı; CDS LOW kapatır', () => {
  const { c, P, G } = supply(9);
  const m = c.addComponent('rcwl0516', {}, { x: 0, z: 0 });
  c.addWire(P, T(c, m, 'VIN'));
  c.addWire(G, T(c, m, 'GND'));
  const led = c.addComponent('resistor', { resistance: 10000 }, { x: 8, z: 0 });
  c.addWire(T(c, m, 'OUT'), { id: led.id, t: 0 });
  c.addWire({ id: led.id, t: 1 }, G);
  const s = new Simulation(c);
  const out = () => s.result.comp.get(m.id).out;
  steps(s, 0.2);
  near(out(), 0, 0.01, 'boşta');
  m.props.motion = true;
  steps(s, 0.3);
  near(out(), 3.3, 0.05, 'hareket');
  m.props.motion = false;
  steps(s, 1.5);
  near(out(), 3.3, 0.05, 'tutma süresi içinde');
  steps(s, 0.8);
  near(out(), 0, 0.01, '~2 s sonra');
  // 3V3 ucu bir çıkıştır
  const v33 = c.addComponent('voltmeter', {}, { x: 4, z: 6 });
  c.addWire(T(c, m, '3V3'), { id: v33.id, t: 0 });
  c.addWire({ id: v33.id, t: 1 }, G);
  // CDS toprağa çekilince algılama kapanır
  c.addWire(T(c, m, 'CDS'), G);
  const s2 = new Simulation(c);
  m.props.motion = true;
  steps(s2, 0.3);
  near(s2.result.comp.get(v33.id).V, 3.3, 0.05, '3V3 çıkışı');
  near(s2.result.comp.get(m.id).out, 0, 0.01, 'CDS LOW');
});

test('RCWL-0516: Arduino hareketi okur', () => {
  const r = rig('rcwl0516', [['5V', 'VIN'], ['GND', 'GND'], ['7', 'OUT']], `void setup() { Serial.begin(9600); pinMode(7, INPUT); }
void loop() { Serial.println(digitalRead(7)); delay(100); }`);
  r.run(0.3);
  assert.equal(r.lines().at(-1), '0');
  r.m.props.motion = true;
  r.run(0.3);
  assert.equal(r.lines().at(-1), '1');
});

// ---------------------------------------------------------------- YF-S201

test('YF-S201: F = 7,5·Q darbeleri attachInterrupt ile sayılır → debi geri hesaplanır', () => {
  const r = rig('yfs201', [['5V', 'VCC'], ['GND', 'GND'], ['2', 'OUT']], `volatile long darbe = 0;
void say() { darbe++; }
void setup() { Serial.begin(9600); pinMode(2, INPUT); attachInterrupt(digitalPinToInterrupt(2), say, FALLING); }
void loop() {
  delay(1000);
  noInterrupts(); long n = darbe; darbe = 0; interrupts();
  float debi = n / 7.5;
  Serial.print(n); Serial.print(" "); Serial.println(debi);
}`, { flow: 12 });
  r.run(3.1);
  const [n, q] = r.lines().at(-1).split(' ').map(Number);
  near(n, 90, 1, 'darbe/s');
  near(q, 12, 0.15, 'L/dk');
});

test('YF-S201: 1 L/dk altında çark dönmez', () => {
  const r = rig('yfs201', [['5V', 'VCC'], ['GND', 'GND']], 'void setup(){} void loop(){}', { flow: 0.5 });
  r.run(1);
  assert.equal(r.s.result.comp.get(r.m.id).pulses, 0);
});

// ---------------------------------------------------------------- PulseSensor

test('PulseSensor: analog nabız dalgası; eşik geçişlerinden BPM doğru bulunur', () => {
  const r = rig('pulsesensor', [['5V', '+'], ['GND', '−'], ['A0', 'S']], `unsigned long son = 0;
bool ustte = false;
int enb = 0, enk = 1023;
void setup() { Serial.begin(9600); }
void loop() {
  int v = analogRead(A0);
  if (v > enb) enb = v;
  if (v < enk) enk = v;
  if (!ustte && v > 600) {
    ustte = true;
    unsigned long t = millis();
    if (son > 0) { Serial.print(60000 / (t - son)); Serial.print(" "); Serial.print(enk); Serial.print(" "); Serial.println(enb); }
    son = t;
  }
  if (ustte && v < 540) ustte = false;
  delay(5);
}`, { bpm: 90 });
  r.run(4);
  const last = r.lines().at(-1).split(' ').map(Number);
  near(last[0], 90, 2, 'BPM');
  assert.ok(last[1] > 450 && last[1] < 512, `en düşük ${last[1]}`);
  assert.ok(last[2] > 650 && last[2] < 720, `tepe ${last[2]}`);
  r.m.props.finger = false;
  r.run(0.3);
  near(r.s.result.comp.get(r.m.id).s, 2.5, 0.02, 'parmak yok → VCC/2');
});

test('r4c: ayrıntılı karttaki Arduino örnekleri simülatörde hatasız çalışır', async () => {
  const { MORE } = await import('../src/parts/sheets/r4c.js');
  for (const [type, m] of Object.entries(MORE)) {
    if (m.code?.lang !== 'cpp') continue;
    const c = new Circuit();
    const u = c.addComponent('uno', { code: m.code.src }, { x: -10, z: 6 });
    c.addComponent(type, {}, { x: 6, z: 0 });
    const s = new Simulation(c);
    steps(s, 0.3);
    const st = s.states.get(u.id);
    assert.equal(st.error, null, `${type}: ${st.error?.message} (satır ${st.error?.line})`);
  }
});
