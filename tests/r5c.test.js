// r5c: sensör modülleri ve Arduino kütüphane bağlamaları
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R5C, turbidityV, ntuOf, phVolt, mq3Frac } from '../src/parts/r5c.js';
import { spo2Ratio } from '../src/mcu/r5c-libs.js';
import { localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';
import { ICONS } from '../src/ui/library.js';
import { buildModel, modelBounds } from '../src/models/index.js';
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
  return { c, u, m, s, run: (sec) => steps(s, sec), lines, out: () => lines().join('\n'), rep: () => s.result.comp.get(m.id) };
}

// ---------------------------------------------------------------- kayıt

test('r5c: 16 parça; bilgi kartı, ayrıntılı kart, fiyat, İngilizce ad, simge, 3B model', () => {
  assert.equal(R5C.length, 16);
  for (const def of R5C) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    const names = localTerminals({ type: def.type, props: def.defaults() }).map((p) => p.name);
    assert.equal(new Set(names).size, names.length, `${def.type}: uç adları tekil olmalı`);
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

test('r5c: her parça beslenince çözüm hatasız', () => {
  for (const def of R5C) {
    const c = new Circuit();
    const bat = c.addComponent('battery', { voltage: 5, internalR: 0.01 }, { x: -20, z: 0 });
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const names = localTerminals(u).map((p) => p.name);
    const vi = names.findIndex((n) => /^(VCC|VIN|5V|\+|V\+|I\+)$/.test(n));
    const gi = names.findIndex((n) => /^(GND|−|S-GND|I−)$/.test(n));
    const r = c.addComponent('resistor', { resistance: 1000 }, { x: 10, z: 0 });
    c.addWire({ id: bat.id, t: 0 }, { id: r.id, t: 0 });
    c.addWire({ id: r.id, t: 1 }, { id: u.id, t: vi });
    c.addWire({ id: bat.id, t: 1 }, { id: u.id, t: gi });
    const s = new Simulation(c);
    steps(s, 0.05);
    const res = s.result;
    assert.ok(res.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!res.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${res.warnings.join(' | ')}`);
  }
});

// ---------------------------------------------------------------- BME280

const BME_CODE = (beg) => `#include <Adafruit_BME280.h>
Adafruit_BME280 bme;
void setup() {
  Serial.begin(9600);
  if (!bme.begin(${beg})) { Serial.println("YOK"); while (1) delay(10); }
  Serial.println(bme.readTemperature(), 1);
  Serial.println(bme.readHumidity(), 1);
  Serial.println(bme.readPressure() / 100.0, 1);
  Serial.println(bme.readAltitude(1013.25), 0);
}
void loop() {}`;

test('BME280: kart 0x76 (SDO boşta); begin(0x76) okur, begin() (0x77) bulamaz; SDO → VCC ile 0x77', () => {
  const W = [['3V3', 'VCC'], ...I2C];
  const a = rig('bme280', W, BME_CODE('0x76'), { temp: 24.5, hum: 61, pressure: 900 });
  a.run(0.3);
  const [t, h, p, alt] = a.lines().map(Number);
  near(t, 24.5, 0.05, 'sıcaklık');
  assert.equal(h, 61);
  near(p, 900, 0.05, 'basınç');
  near(alt, 44330 * (1 - Math.pow(900 / 1013.25, 1 / 5.255)), 1, 'yükseklik'); // ≈ 988 m
  const b = rig('bme280', W, BME_CODE(''));
  b.run(0.2);
  assert.equal(b.lines()[0], 'YOK');
  const c = rig('bme280', [...W, ['3V3', 'SDO']], BME_CODE(''), { temp: 20 });
  c.run(0.2);
  assert.equal(c.lines()[0], '20.0');
  assert.equal(c.rep().addr, 0x77);
});

test('BME280: 5 V besleme ve CSB LOW uyarısı', () => {
  const a = rig('bme280', [['5V', 'VCC'], ...I2C], 'void setup(){} void loop(){}');
  a.run(0.1);
  assert.ok(a.s.result.warnings.some((w) => /3,6 V/.test(w)), a.s.result.warnings.join('|'));
  const b = rig('bme280', [['3V3', 'VCC'], ...I2C, ['GND', 'CSB']], BME_CODE('0x76'));
  b.run(0.2);
  assert.equal(b.lines()[0], 'YOK');
  assert.ok(b.s.result.warnings.some((w) => /SPI/.test(w)));
});

// ---------------------------------------------------------------- SHT31

test('SHT31: 0x44 okuma, ısıtıcı durumu, ADR → VIN ile 0x45', () => {
  const code = (a) => `#include "Adafruit_SHT31.h"
Adafruit_SHT31 sht = Adafruit_SHT31();
void setup() {
  Serial.begin(9600);
  if (!sht.begin(${a})) { Serial.println("YOK"); return; }
  sht.heater(true);
  Serial.println(sht.readTemperature());
  Serial.println(sht.readHumidity());
  Serial.println(sht.isHeaterEnabled());
}
void loop() {}`;
  const a = rig('sht31', [['5V', 'VIN'], ...I2C], code('0x44'), { temp: -5.3, hum: 87.5 });
  a.run(0.3);
  assert.deepEqual(a.lines(), ['-5.30', '87.50', '1']);
  const b = rig('sht31', [['5V', 'VIN'], ...I2C], code('0x45'));
  b.run(0.2);
  assert.equal(b.lines()[0], 'YOK');
  const c = rig('sht31', [['5V', 'VIN'], ...I2C, ['5V', 'ADR']], code('0x45'), { temp: 30 });
  c.run(0.2);
  assert.equal(c.lines()[0], '30.00');
});

// ---------------------------------------------------------------- AHT20

test('AHT20: Adafruit_AHTX0 getEvent(&nem, &sıcaklık) ve SparkFun AHT20', () => {
  const a = rig('aht20', [['5V', 'VIN'], ...I2C], `#include <Adafruit_AHTX0.h>
Adafruit_AHTX0 aht;
void setup() {
  Serial.begin(9600);
  if (!aht.begin()) { Serial.println("YOK"); return; }
  sensors_event_t humidity, temp;
  aht.getEvent(&humidity, &temp);
  float t = temp.temperature;
  float h = humidity.relative_humidity;
  Serial.println(t);
  Serial.println(h);
}
void loop() {}`, { temp: 27.4, hum: 33.5 });
  a.run(0.4);
  assert.deepEqual(a.lines(), ['27.40', '33.50']);
  const b = rig('aht20', [['5V', 'VIN'], ...I2C], `AHT20 s;
void setup() {
  Serial.begin(9600);
  Serial.println(s.begin());
  Serial.println(s.getTemperature(), 1);
  Serial.println(s.getHumidity(), 1);
}
void loop() {}`, { temp: 18, hum: 70 });
  b.run(0.3);
  assert.deepEqual(b.lines(), ['1', '18.0', '70.0']);
  // I2C bağlı değilse begin() başarısız
  const c = rig('aht20', [['5V', 'VIN'], ['GND', 'GND']], `Adafruit_AHTX0 aht;
void setup() { Serial.begin(9600); Serial.println(aht.begin()); }
void loop() {}`);
  c.run(0.2);
  assert.equal(c.lines()[0], '0');
});

// ---------------------------------------------------------------- BMP180

test('BMP180 (Adafruit_BMP085): Pa cinsinden basınç, yükseklik, deniz seviyesi basıncı', () => {
  const r = rig('bmp180', [['5V', 'VIN'], ...I2C], `#include <Adafruit_BMP085.h>
Adafruit_BMP085 bmp;
void setup() {
  Serial.begin(9600);
  if (!bmp.begin()) { Serial.println("YOK"); return; }
  Serial.println(bmp.readTemperature(), 1);
  long p = bmp.readPressure();
  Serial.println(p);
  Serial.println(bmp.readAltitude(101325), 1);
  long p0 = bmp.readSealevelPressure(500);
  Serial.println(p0);
}
void loop() {}`, { temp: 19.3, pressure: 950.5 });
  r.run(0.3);
  const [t, p, alt, p0] = r.lines().map(Number);
  assert.equal(t, 19.3);
  assert.equal(p, 95050);
  near(alt, 44330 * (1 - Math.pow(95050 / 101325, 1 / 5.255)), 0.1, 'yükseklik'); // ≈ 538 m
  near(p0, 95050 / Math.pow(1 - 500 / 44330, 5.255), 2, 'deniz seviyesi');
});

// ---------------------------------------------------------------- MAX30102

test('MAX30102: parmakta IR > 50000 ve atım aralığından nabız; R oranı SpO₂’yi verir; parmak yokken IR düşük', () => {
  const r = rig('max30102', [['5V', 'VIN'], ['A4', 'SDA'], ['A5', 'SCL'], ['GND', 'GND']], `#include "MAX30105.h"
MAX30105 ps;
long onceki = 0;
bool artiyor = false;
long tepeZamani = 0;
long enIR = 0;
void setup() {
  Serial.begin(115200);
  if (!ps.begin(Wire, I2C_SPEED_FAST)) { Serial.println("YOK"); while (1); }
  ps.setup();
}
void loop() {
  long ir = ps.getIR();
  if (ir > enIR) enIR = ir;
  if (ir < onceki && artiyor && ir > 50000) {
    long t = millis();
    if (tepeZamani > 0 && t - tepeZamani > 300) { Serial.print(60000 / (t - tepeZamani)); Serial.print(" "); Serial.println(enIR); }
    if (t - tepeZamani > 300) tepeZamani = t;
  }
  artiyor = ir > onceki;
  onceki = ir;
}`, { bpm: 75, spo2: 96 });
  r.run(4);
  const last = r.lines().at(-1).split(' ').map(Number);
  near(last[0], 75, 3, 'BPM');
  assert.ok(last[1] > 50000, `IR ${last[1]}`);
  // R = (ACr/DCr)/(ACir/DCir) → SpO₂ eğrisi
  const R = spo2Ratio(96);
  near(-45.06 * R * R + 30.354 * R + 94.845, 96, 0.01, 'SpO₂ eğrisi');
  const b = rig('max30102', [['5V', 'VIN'], ['A4', 'SDA'], ['A5', 'SCL'], ['GND', 'GND']], `MAX30105 ps;
void setup() { Serial.begin(9600); ps.begin(); ps.setup(); Serial.println(ps.getIR()); }
void loop() {}`, { finger: false });
  b.run(0.2);
  assert.ok(Number(b.lines()[0]) < 50000, b.lines()[0]);
});

// ---------------------------------------------------------------- MPU9250

test('MPU9250: setup(0x68) → yalpa/yunuslama/yön; sapma açısı eklenir; AD0 → VCC ile 0x69', () => {
  const code = (a) => `#include "MPU9250.h"
MPU9250 mpu;
void setup() {
  Serial.begin(115200);
  Wire.begin();
  if (!mpu.setup(${a})) { Serial.println("YOK"); return; }
  mpu.setMagneticDeclination(6.0);
}
void loop() {
  if (mpu.update()) {
    Serial.print(mpu.getRoll(), 1); Serial.print(" ");
    Serial.print(mpu.getPitch(), 1); Serial.print(" ");
    Serial.print(mpu.getYaw(), 1); Serial.print(" ");
    Serial.println(mpu.getAccZ(), 3);
  }
  delay(100);
}`;
  const a = rig('mpu9250', [['5V', 'VCC'], ...I2C], code('0x68'), { roll: 30, pitch: -10, yaw: 178 });
  a.run(0.5);
  const [ro, pi, ya, az] = a.lines().at(-1).split(' ').map(Number);
  assert.equal(ro, 30);
  assert.equal(pi, -10);
  assert.equal(ya, -176); // 178 + 6 = 184 → −176
  near(az, Math.cos(Math.PI / 6) * Math.cos(Math.PI / 18), 0.002, 'ivme Z');
  const b = rig('mpu9250', [['5V', 'VCC'], ...I2C], code('0x69'));
  b.run(0.3);
  assert.equal(b.lines()[0], 'YOK');
  const c = rig('mpu9250', [['5V', 'VCC'], ...I2C, ['5V', 'AD0']], code('0x69'), { roll: 5 });
  c.run(0.3);
  assert.equal(c.lines().at(-1).split(' ')[0], '5.0');
});

// ---------------------------------------------------------------- AS5600

test('AS5600: OUT analog gerilimi açıyla orantılı; readAngle 12 bit; DIR → VCC yönü çevirir; mıknatıs durumu', () => {
  const code = `#include "AS5600.h"
AS5600 as5600;
void setup() {
  Serial.begin(115200);
  Wire.begin();
  as5600.begin();
  Serial.println(as5600.isConnected());
}
void loop() {
  Serial.print(as5600.readAngle()); Serial.print(" ");
  Serial.print(as5600.readAngle() * AS5600_RAW_TO_DEGREES, 1); Serial.print(" ");
  Serial.print(analogRead(A0)); Serial.print(" ");
  Serial.println(as5600.magnetTooWeak());
  delay(100);
}`;
  const W = [['5V', 'VCC'], ['GND', 'GND'], ['A4', 'SDA'], ['A5', 'SCL'], ['A0', 'OUT']];
  const a = rig('as5600', W, code, { angle: 90 });
  a.run(0.4);
  assert.equal(a.lines()[0], '1');
  let [raw, deg, adc, weak] = a.lines().at(-1).split(' ').map(Number);
  assert.equal(raw, 1024);
  assert.equal(deg, 90);
  near(adc, 256, 2, 'OUT = 90/360 × VCC');
  assert.equal(weak, 0);
  near(a.rep().out, 1.25, 0.02, 'OUT gerilimi');
  const b = rig('as5600', [...W, ['5V', 'DIR']], code, { angle: 90, magnet: 'weak' });
  b.run(0.4);
  [raw, deg, adc, weak] = b.lines().at(-1).split(' ').map(Number);
  assert.equal(raw, 3072);
  near(adc, 767, 2, 'ters yön');
  assert.equal(weak, 1);
});

// ---------------------------------------------------------------- APDS9960

test('APDS-9960: yakınlık, el hareketi bir kez okunur, renk verisi', () => {
  const r = rig('apds9960', [['3V3', 'VCC'], ['GND', 'GND'], ['A4', 'SDA'], ['A5', 'SCL']], `#include "Adafruit_APDS9960.h"
Adafruit_APDS9960 apds;
void setup() {
  Serial.begin(115200);
  if (!apds.begin()) { Serial.println("YOK"); return; }
  apds.enableProximity(true);
  apds.enableGesture(true);
  apds.enableColor(true);
  Serial.println(apds.readProximity());
  Serial.println(apds.readGesture());
  Serial.println(apds.readGesture());
  uint16_t r, g, b, c;
  while (!apds.colorDataReady()) delay(5);
  apds.getColorData(&r, &g, &b, &c);
  Serial.print(r); Serial.print(" "); Serial.print(g); Serial.print(" "); Serial.print(b); Serial.print(" "); Serial.println(c);
}
void loop() {}`, { proximity: 180, gesture: 'left', color: 'red' });
  r.run(0.5);
  const out = r.lines();
  assert.equal(out[0], '180');
  assert.equal(out[1], '3'); // APDS9960_LEFT
  assert.equal(out[2], '0'); // aynı hareket ikinci kez okunmaz
  const [cr, cg, cb] = out[3].split(' ').map(Number);
  assert.ok(cr > 3 * cg && cr > 3 * cb, out[3]);
});

test('APDS-9960: 5 V besleme uyarısı', () => {
  const r = rig('apds9960', [['5V', 'VCC'], ['GND', 'GND']], 'void setup(){} void loop(){}');
  r.run(0.1);
  assert.ok(r.s.result.warnings.some((w) => /3,3 V/.test(w)));
});

// ---------------------------------------------------------------- GP2Y1010

test('GP2Y1010: LED darbeli sürülürken VO = 0,9 V + 5 V/(mg/m³); LED sürülmezse çıkış yok', () => {
  const code = `int ledPin = 2;
void setup() { Serial.begin(9600); pinMode(ledPin, OUTPUT); }
void loop() {
  digitalWrite(ledPin, LOW);
  delayMicroseconds(280);
  int v = analogRead(A0);
  delayMicroseconds(40);
  digitalWrite(ledPin, HIGH);
  delayMicroseconds(9680);
  float volt = v * 5.0 / 1024.0;
  float toz = 0.17 * volt - 0.1;
  Serial.println(volt, 2);
}`;
  const r = rig('gp2y1010', [['5V', 'VCC'], ['GND', 'S-GND'], ['GND', 'LED-GND'], ['2', 'LED'], ['A0', 'VO']], code, { dust: 0.2 });
  const res = r.c.addComponent('resistor', { resistance: 150 }, { x: 4, z: 5 });
  r.c.addWire(T(r.c, r.u, '5V'), { id: res.id, t: 0 });
  r.c.addWire({ id: res.id, t: 1 }, T(r.c, r.m, 'V-LED'));
  r.run(0.5);
  near(Number(r.lines().at(-1)), 1.9, 0.03, 'VO');
  assert.ok(!r.s.result.warnings.some((w) => /GP|PM1/.test(w)), r.s.result.warnings.join('|'));
  // LED boşta: uyarı, çıkış ≈ 0
  const b = rig('gp2y1010', [['5V', 'VCC'], ['GND', 'S-GND'], ['A0', 'VO'], ['5V', 'V-LED']], 'void setup(){} void loop(){}', { dust: 0.2 });
  b.run(0.2);
  assert.ok(b.rep().vo < 0.2, `vo ${b.rep().vo}`);
  assert.ok(b.s.result.warnings.some((w) => /LED ucu sürülmüyor|150 Ω/.test(w)), b.s.result.warnings.join('|'));
  near(5 * 0.17 * (0.9 + 5 * 0.2) / 5 - 0.1, 0.223, 0.001, 'Sharp uygulama notu dönüşümü');
});

// ---------------------------------------------------------------- MQ-3

test('MQ-3: AO alkol arttıkça yükselir; DO eşiği aşınca LOW', () => {
  const r = rig('mq3', [['5V', 'VCC'], ['GND', 'GND'], ['A0', 'AO'], ['7', 'DO']], `void setup() { Serial.begin(9600); pinMode(7, INPUT); }
void loop() { Serial.print(analogRead(A0)); Serial.print(" "); Serial.println(digitalRead(7)); delay(100); }`, { alcohol: 0.1 });
  r.run(0.3);
  const [lo, d1] = r.lines().at(-1).split(' ').map(Number);
  near(lo, Math.round(mq3Frac(0.1) * 1023), 4, 'temiz');
  assert.equal(d1, 1);
  r.m.props.alcohol = 4;
  r.run(0.3);
  const [hi, d2] = r.lines().at(-1).split(' ').map(Number);
  assert.ok(hi > lo + 300, `${lo} → ${hi}`);
  assert.equal(d2, 0);
  // datasheet eğrisi: Rs/R0 0,1 mg/L’de ≈ 2,4; 10 mg/L’de ≈ 0,13 (oran 0,4 mg/L’ye göre)
  const rs = (c) => 1 / mq3Frac(c) - 1;
  near(rs(0.1) / rs(0.4), 2.43, 0.05, 'Rs/R0 @ 0,1');
  near(rs(10) / rs(0.4), 0.127, 0.01, 'Rs/R0 @ 10');
});

// ---------------------------------------------------------------- JSN-SR04T

test('JSN-SR04T: NewPing ile cm; 25 cm kör bölge 0; HC-SR04 ile de çalışır', () => {
  const code = `#include <NewPing.h>
NewPing sonar(9, 10, 500);
void setup() { Serial.begin(9600); }
void loop() { Serial.println(sonar.ping_cm()); delay(60); }`;
  const W = [['5V', '5V'], ['GND', 'GND'], ['9', 'TRIG'], ['10', 'ECHO']];
  const a = rig('jsnsr04t', W, code, { distance: 180 });
  a.run(0.4);
  near(Number(a.lines().at(-1)), Math.round((180 * 58.2) / 57), 1, 'NewPing cm');
  a.m.props.distance = 15;
  a.run(0.3);
  assert.equal(a.lines().at(-1), '0');
  assert.ok(a.s.result.warnings.some((w) => /kör bölge/.test(w)));
  a.m.props.distance = 480; // 450 cm üstü: yankı yok
  a.run(0.3);
  assert.equal(a.lines().at(-1), '0');
  const h = rig('hcsr04', [['5V', 'VCC'], ['GND', 'GND'], ['9', 'TRIG'], ['10', 'ECHO']], code, { distance: 15 });
  h.run(0.3);
  near(Number(h.lines().at(-1)), 15, 1, 'HC-SR04');
});

// ---------------------------------------------------------------- SEN0189

test('SEN0189: temiz suda ≈ 4,2 V, 3000 NTU’da ≈ 2,6 V; DFRobot formülü geri verir; dijital kip', () => {
  near(turbidityV(0), 4.2, 0.01, '0 NTU');
  near(turbidityV(3000), 2.63, 0.02, '3000 NTU');
  near(ntuOf(turbidityV(1200)), 1200, 0.5, 'ters formül');
  const r = rig('sen0189', [['5V', '+'], ['GND', '−'], ['A0', 'A']], `void setup() { Serial.begin(9600); }
void loop() {
  float v = analogRead(A0) * 5.0 / 1023.0;
  float ntu = -1120.4 * v * v + 5742.3 * v - 4352.9;
  Serial.println(ntu, 0);
  delay(100);
}`, { ntu: 800 });
  r.run(0.3);
  near(Number(r.lines().at(-1)), 800, 40, 'NTU (10 bit ADC)');
  r.m.props.mode = 'digital';
  r.m.props.threshold = 500;
  r.run(0.2);
  assert.ok(r.rep().out < 0.2, 'bulanık → LOW');
  r.m.props.ntu = 100;
  r.run(0.2);
  assert.ok(r.rep().out > 4.8, 'temiz → HIGH');
});

// ---------------------------------------------------------------- PH-4502C

test('PH-4502C: PO pH 7’de 2,5 V, −0,1775 V/pH; sıcaklıkla eğim (Nernst) değişir; DO sınırı', () => {
  const r = rig('ph4502c', [['5V', 'V+'], ['GND', 'GND'], ['A0', 'PO'], ['7', 'DO']], `void setup() { Serial.begin(9600); }
void loop() {
  float v = analogRead(A0) * 5.0 / 1024.0;
  float ph = 7 + (2.5 - v) / 0.1775;
  Serial.print(ph, 2); Serial.print(" "); Serial.println(digitalRead(7));
  delay(100);
}`, { ph: 4, temp: 25, limit: 10 });
  r.run(0.3);
  near(r.rep().po, 2.5 + 3 * 0.1775, 0.01, 'pH 4 → 3,03 V');
  const [ph, d] = r.lines().at(-1).split(' ').map(Number);
  near(ph, 4, 0.05, 'okunan pH');
  assert.equal(d, 1);
  r.m.props.ph = 11.5;
  r.run(0.2);
  near(r.rep().po, phVolt(11.5, 25), 0.01, 'bazik');
  assert.equal(r.lines().at(-1).split(' ')[1], '0');
  // 50 °C’de eğim (323,15 / 298,15) kat büyür
  near((phVolt(4, 50) - 2.5) / (phVolt(4, 25) - 2.5), 323.15 / 298.15, 1e-9, 'Nernst');
});

// ---------------------------------------------------------------- ZMPT101B

test('ZMPT101B: 230 V şebekede OUT = VCC/2 ± kazanç × 325 V; ADC ile RMS hesaplanır', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', {
    code: `void setup() { Serial.begin(9600); }
void loop() {
  long top = 0; int n = 0;
  unsigned long t0 = millis();
  while (millis() - t0 < 100) { int a = analogRead(A0) - 512; top += (long)a * a; n++; delayMicroseconds(400); }
  float vrms = sqrt((float)top / n) * 5.0 / 1024.0;
  Serial.println(vrms, 3);
}`,
  }, { x: -10, z: 6 });
  const m = c.addComponent('zmpt101b', { gain: 3 }, { x: 6, z: 0 });
  const ac = c.addComponent('acsource', { vrms: 230, freq: 50 }, { x: 6, z: -8 });
  c.addWire(T(c, u, '5V'), T(c, m, 'VCC'));
  c.addWire(T(c, u, 'GND'), T(c, m, 'GND'));
  c.addWire(T(c, u, 'A0'), T(c, m, 'OUT'));
  c.addWire({ id: ac.id, t: 0 }, T(c, m, 'L'));
  c.addWire({ id: ac.id, t: 1 }, T(c, m, 'N'));
  const s = new Simulation(c);
  let lo = 9;
  let hi = -9;
  for (let i = 0; i < 400; i++) {
    s.advance(1 / 4000);
    const o = s.result.comp.get(m.id).out;
    lo = Math.min(lo, o);
    hi = Math.max(hi, o);
  }
  near((hi + lo) / 2, 2.5, 0.05, 'ofset VCC/2');
  near((hi - lo) / 2, 230 * Math.SQRT2 * 0.003, 0.06, 'tepe = kazanç × 325 V');
  assert.ok(!s.result.warnings.some((w) => /kırpılıyor/.test(w)), s.result.warnings.join('|'));
  m.props.gain = 8; // 2,6 V tepe: LM358 kırpar
  for (let i = 0; i < 100; i++) s.advance(1 / 4000);
  assert.ok(s.result.warnings.some((w) => /kırpılıyor/.test(w)), s.result.warnings.join('|'));
});

// ---------------------------------------------------------------- SCT-013

function ctRig(model, burden) {
  const c = new Circuit();
  const ac = c.addComponent('acsource', { vrms: 12, freq: 50 }, { x: -6, z: 0 });
  const load = c.addComponent('resistor', { resistance: 1.2 }, { x: 0, z: -6 });
  const ct = c.addComponent('sct013', { model }, { x: 6, z: 0 });
  c.addWire({ id: ac.id, t: 0 }, T(c, ct, 'I+'));
  c.addWire(T(c, ct, 'I−'), { id: load.id, t: 0 });
  c.addWire({ id: load.id, t: 1 }, { id: ac.id, t: 1 });
  if (burden) {
    const rb = c.addComponent('resistor', { resistance: burden }, { x: 6, z: 6 });
    c.addWire(T(c, ct, 'OUT'), { id: rb.id, t: 0 });
    c.addWire({ id: rb.id, t: 1 }, T(c, ct, 'COM'));
  }
  const s = new Simulation(c);
  let peakI = 0;
  let peakV = 0;
  for (let i = 0; i < 400; i++) {
    s.advance(1 / 4000);
    const r = s.result.comp.get(ct.id);
    peakI = Math.max(peakI, Math.abs(r.I));
    peakV = Math.max(peakV, Math.abs(r.out));
  }
  return { s, peakI, peakV };
}

test('SCT-013-030: 10 A RMS → 0,333 V RMS (30 A / 1 V); -000 + 33 Ω yük: 10 A → 0,165 V RMS', () => {
  const a = ctRig('030');
  near(a.peakI / Math.SQRT2, 12 / (1.2 + 0.2), 0.3, 'primer akım (kaynak iç direnci 0,2 Ω)');
  near(a.peakV / a.peakI, 1 / 30, 0.0005, 'V/A');
  const b = ctRig('000', 33);
  near(b.peakV / b.peakI, 33 / 2000, 0.0005, '-000 + 33 Ω');
  const open = ctRig('000');
  assert.ok(open.peakV > 15, `açık sekonder ${open.peakV}`);
  assert.ok(open.s.result.warnings.some((w) => /yük direnci/.test(w)), open.s.result.warnings.join('|'));
});

// ---------------------------------------------------------------- CCS811

test('CCS811: WAK boşta → begin() başarısız ve uyarı; WAK GND → 1 s’de bir veri, ısınma sonrası değerler', () => {
  const code = `#include "Adafruit_CCS811.h"
Adafruit_CCS811 ccs;
void setup() {
  Serial.begin(9600);
  if (!ccs.begin()) { Serial.println("YOK"); while (1) delay(10); }
  while (!ccs.available());
}
void loop() {
  if (ccs.available()) {
    if (!ccs.readData()) { Serial.print(ccs.geteCO2()); Serial.print(" "); Serial.println(ccs.getTVOC()); }
  }
  delay(100);
}`;
  const W = [['3V3', 'VCC'], ...I2C];
  const a = rig('ccs811', W, code, { eco2: 1200, tvoc: 300 });
  a.run(0.3);
  assert.equal(a.lines()[0], 'YOK');
  assert.ok(a.s.result.warnings.some((w) => /WAK/.test(w)));
  const b = rig('ccs811', [...W, ['GND', 'WAK']], code, { eco2: 1200, tvoc: 300 });
  b.run(4.2);
  const n = b.lines().length;
  assert.ok(n >= 3 && n <= 5, `1 s kip: ${n} okuma`);
  b.run(62);
  assert.equal(b.lines().at(-1), '1200 300');
});

// ---------------------------------------------------------------- paylaşılan kancalar

test('I2C taraması r5c modüllerini görür; JSN-SR04T pulseIn ile ölçülür', () => {
  const scan = `#include <Wire.h>
void setup(){ Serial.begin(9600); Wire.begin();
  for (byte a = 1; a < 127; a++) { Wire.beginTransmission(a); if (Wire.endTransmission() == 0) Serial.println(a, HEX); }
  Serial.println("SON"); }
void loop(){}`;
  const b = rig('bme280', [['5V', 'VCC'], ...I2C], scan);
  b.run(0.3);
  assert.ok(b.lines().includes('76'), 'BME280 0x76 taramada: ' + b.lines().join(','));
  const a = rig('as5600', [['5V', 'VCC'], ['GND', 'GND'], ['A4', 'SDA'], ['A5', 'SCL']], scan);
  a.run(0.3);
  assert.ok(a.lines().includes('36'), 'AS5600 0x36 taramada: ' + a.lines().join(','));
  const code = `void setup(){ Serial.begin(9600); pinMode(9, OUTPUT); pinMode(10, INPUT); }
void loop(){ digitalWrite(9, HIGH); delayMicroseconds(10); digitalWrite(9, LOW);
  Serial.println(pulseIn(10, HIGH) / 58); delay(60); }`;
  const j = rig('jsnsr04t', [['5V', '5V'], ['GND', 'GND'], ['9', 'TRIG'], ['10', 'ECHO']], code, { distance: 200 });
  j.run(0.4);
  assert.equal(j.lines().at(-1), '200');
});
