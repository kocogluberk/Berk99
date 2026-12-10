// r5e: güç modülleri (XL6009, XL4015, MP1584, BMS, MB102, CN3791, panel voltmetre) ve
// haberleşme modülleri (USB-TTL, MAX485, HC-12, Ra-02 LoRa, ESP-01, SIM800L, BSS138, TCA9548A, PCF8574, MCP2515)
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R5E, loraAirtime, loraLink, voltDigits } from '../src/parts/r5e.js';
import { getPart, localTerminals } from '../src/parts/index.js';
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
const W = (c, a, an, b, bn) => c.addWire(T(c, a, an), T(c, b, bn));
const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};
const serial = (s, u) => {
  const st = s.states.get(u.id);
  assert.equal(st.error, null, st.error && `${st.error.message} (satır ${st.error.line})`);
  return st.serial.join('\n');
};
const bat = (c, V, x = -20, z = 0, r = 0.01) => c.addComponent('battery', { voltage: V, internalR: r }, { x, z });
const P = (b) => ({ id: b.id, t: 0 });
const N = (b) => ({ id: b.id, t: 1 });

// ---------------------------------------------------------------- kayıt

test('r5e: 17 parça; bilgi kartı, ayrıntılı kart, fiyat, İngilizce ad, simge, 3B model', () => {
  assert.equal(R5E.length, 17);
  for (const def of R5E) {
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
    g.traverse((o) => o.isMesh && o.name !== 'terminal' && meshes++);
    assert.ok(meshes >= 5 && meshes <= 40, `${def.type}: ${meshes} ağ`);
    const b = modelBounds(g);
    assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), `${def.type}: sınır`);
  }
});

test('r5e: her parça tek başına ve beslenince hatasız çözülür', () => {
  for (const def of R5E) {
    const c = new Circuit();
    const m = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const r = c.solve();
    const rep = r.comp.get(m.id);
    assert.ok(rep && Number.isFinite(rep.V), `${def.type}: tek başına rapor`);
    // ilk iki ucu 5 V kaynağa bağla
    const c2 = new Circuit();
    const b = bat(c2, 5);
    const m2 = c2.addComponent(def.type, {}, { x: 0, z: 0 });
    c2.addWire(P(b), { id: m2.id, t: 0 });
    c2.addWire(N(b), { id: m2.id, t: 1 });
    const r2 = c2.solve();
    assert.ok(Object.values(r2.comp.get(m2.id)).every((v) => typeof v !== 'number' || Number.isFinite(v)), `${def.type}: sonlu değerler`);
  }
});

// ---------------------------------------------------------------- güç modülleri

function conv(type, props, vin, rload) {
  const c = new Circuit();
  const b = bat(c, vin);
  const m = c.addComponent(type, props, { x: 0, z: 0 });
  c.addWire(P(b), T(c, m, 'IN+'));
  c.addWire(N(b), T(c, m, 'IN−'));
  const r = c.addComponent('resistor', { resistance: rload }, { x: 8, z: 0 });
  c.addWire(T(c, m, 'OUT+'), { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, T(c, m, 'OUT−'));
  const res = c.solve();
  return { rep: res.comp.get(m.id), warn: res.warnings.join(' | ') };
}

test('XL6009: 5 → 12 V / 0,5 A ≈ %93 verim, anahtar akımı ve yükseltmeme sınırları', () => {
  let { rep, warn } = conv('xl6009', { vout: 12 }, 5, 24);
  near(rep.vout, 12, 0.05, 'çıkış');
  near(rep.eff, 0.93, 0.02, 'verim');
  near(rep.iin, 6 / (0.93 * 5), 0.05, 'giriş akımı');
  ({ rep, warn } = conv('xl6009', { vout: 24 }, 5, 10)); // 2,4 A isterdi
  assert.ok(rep.vout < 13 && rep.vout > 11, `akım sınırı: ${rep.vout}`);
  near(rep.iin, 3.5, 0.15, 'giriş ≈ anahtar sınırı');
  assert.match(warn, /anahtar akımı sınırında/);
  ({ rep, warn } = conv('xl6009', { vout: 5 }, 12, 100));
  near(rep.vout, 12 - 0.45, 0.1, 'yükseltmez');
  assert.match(warn, /düşüremez/);
  ({ rep, warn } = conv('xl6009', { vout: 12 }, 2, 100));
  assert.ok(rep.vout < 2);
  assert.match(warn, /en az ≈ 3 V/);
});

test('XL4015: CV 12 → 5 V / 2 A ≈ %89, CC 3 A sınırı, düşüm', () => {
  let { rep } = conv('xl4015', { vout: 5, iset: 3 }, 12, 2.5);
  near(rep.vout, 5, 0.05);
  near(rep.eff, 0.89, 0.02, 'verim');
  assert.equal(rep.mode, 'CV');
  ({ rep } = conv('xl4015', { vout: 5, iset: 3 }, 12, 1));
  assert.equal(rep.mode, 'CC');
  near(rep.iout, 3, 0.05, 'sabit akım');
  near(rep.vout, 3, 0.1);
  ({ rep } = conv('xl4015', { vout: 12, iset: 3 }, 12, 10));
  assert.ok(rep.vout < 11.7 && rep.vout > 11.3, `düşüm: ${rep.vout}`);
});

test('MP1584: 12 → 5 V / 1 A ≈ %90, 3,5 A sınırı, %92 görev oranı', () => {
  let { rep } = conv('mp1584', { vout: 5 }, 12, 5);
  near(rep.vout, 5, 0.03);
  near(rep.eff, 0.9, 0.02);
  near(rep.iin, 0.46, 0.02, 'giriş akımı');
  let warn;
  ({ rep, warn } = conv('mp1584', { vout: 5 }, 12, 0.5));
  near(rep.iout, 3.5, 0.05, 'akım sınırı');
  assert.match(warn, /akım sınırında/);
  ({ rep, warn } = conv('mp1584', { vout: 5 }, 5.2, 10));
  assert.ok(rep.vout < 4.4 && rep.vout > 3.9, `düşüm: ${rep.vout}`);
  assert.match(warn, /yetersiz/);
});

function bms(cells, rload) {
  const c = new Circuit();
  const m = c.addComponent('bms', { cells: cells.length }, { x: 0, z: 0 });
  const bs = cells.map((v, i) => bat(c, v, -10, i * 3, 0.05));
  bs.forEach((b, i) => {
    c.addWire(N(b), { id: m.id, t: i });
    c.addWire(P(b), { id: m.id, t: i + 1 });
  });
  const r = c.addComponent('resistor', { resistance: rload }, { x: 8, z: 0 });
  c.addWire(T(c, m, 'P+'), { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, T(c, m, 'P−'));
  const s = new Simulation(c);
  steps(s, 0.1);
  return s.result.comp.get(m.id);
}

test('BMS: normal deşarj, aşırı akım, aşırı deşarj ve aşırı şarj korumaları', () => {
  let r = bms([3.7, 3.7], 10);
  assert.equal(r.state, 'ok');
  near(r.out, 7.3, 0.1);
  r = bms([3.7, 3.7], 0.5);
  assert.equal(r.state, 'ocp');
  near(r.out, 0, 0.05);
  r = bms([3.7, 2.6], 10);
  assert.equal(r.state, 'uvp');
  r = bms([3.7, 3.7, 3.7], 10);
  assert.equal(r.state, 'ok');
  near(r.out, 10.9, 0.1);
  r = bms([4.3, 3.9], 10);
  assert.equal(r.state, 'ovp'); // şarj kesik, deşarj sürer
  assert.ok(r.out > 7);
});

function mb(props, r5 = 25, r33 = 33) {
  const c = new Circuit();
  const m = c.addComponent('mb102', props, { x: 0, z: 0 });
  const ra = c.addComponent('resistor', { resistance: r5 }, { x: 6, z: -4 });
  c.addWire(T(c, m, 'A+'), { id: ra.id, t: 0 });
  c.addWire({ id: ra.id, t: 1 }, T(c, m, 'A−'));
  const rb = c.addComponent('resistor', { resistance: r33 }, { x: 6, z: 4 });
  c.addWire(T(c, m, 'B+'), { id: rb.id, t: 0 });
  c.addWire({ id: rb.id, t: 1 }, T(c, m, 'B−'));
  const res = c.solve();
  return { rep: res.comp.get(m.id), warn: res.warnings.join(' | ') };
}

test('MB102: 9 V jak → 5 V / 3,3 V raylar; düşük adaptör, yüksek kayıp, USB, kapalı', () => {
  let { rep, warn } = mb({ input: 9, railA: 5, railB: 3.3, on: true });
  near(rep.vA, 5, 0.05);
  near(rep.vB, 3.3, 0.03);
  ({ rep, warn } = mb({ input: 6.5, railA: 5, railB: 3.3, on: true }));
  assert.ok(rep.vA < 4.75 && rep.vA > 4.2, `düşüm: ${rep.vA}`);
  assert.match(warn, /en az ≈ 7 V/);
  ({ rep, warn } = mb({ input: 12, railA: 5, railB: 3.3, on: true }, 10));
  assert.ok(rep.p5 > 3, `kayıp ${rep.p5}`);
  assert.match(warn, /AMS1117-5.0/);
  ({ rep } = mb({ input: 0, railA: 5, railB: 3.3, on: true }));
  near(rep.vA, 4.93, 0.05, 'USB');
  ({ rep } = mb({ input: 9, railA: 5, railB: 0, on: false }));
  near(rep.vA, 0, 0.01);
  ({ rep } = mb({ input: 9, railA: 5, railB: 3.3, on: true }));
});

function cn(props, { voc = 12, watts = 5, irr = 1000, vbat = 3.7 } = {}) {
  const c = new Circuit();
  const pv = c.addComponent('solar', { voc, watts, irradiance: irr }, { x: -12, z: 0 });
  const m = c.addComponent('cn3791', props, { x: 0, z: 0 });
  const b = bat(c, vbat, 12, 0, 0.05);
  c.addWire({ id: pv.id, t: 0 }, T(c, m, 'PV+'));
  c.addWire({ id: pv.id, t: 1 }, T(c, m, 'PV−'));
  c.addWire(P(b), T(c, m, 'BAT+'));
  c.addWire(N(b), T(c, m, 'BAT−'));
  const s = new Simulation(c);
  steps(s, 0.1);
  return s.result.comp.get(m.id);
}

test('CN3791: MPPT paneli 9 V’ta tutar, CC sınırı, ön şarj, CV, zayıf ışık', () => {
  let r = cn({ vmppt: 9, icc: 2 });
  assert.equal(r.mode, 'mppt');
  near(r.vin, 9, 0.15, 'panel MPPT');
  near(r.ich, 1.1, 0.1, 'şarj akımı');
  near(r.pout / r.pin, 0.87, 0.03, 'verim');
  r = cn({ vmppt: 9, icc: 2 }, { irr: 400 });
  near(r.vin, 9, 0.15);
  assert.ok(r.ich < 0.6 && r.ich > 0.3);
  r = cn({ vmppt: 9, icc: 0.5 });
  assert.equal(r.mode, 'cc');
  near(r.ich, 0.5, 0.02);
  r = cn({ vmppt: 9, icc: 2 }, { vbat: 2.5 });
  assert.equal(r.mode, 'pre');
  near(r.ich, 0.35, 0.02, 'ön şarj %17,5');
  r = cn({ vmppt: 9, icc: 2 }, { vbat: 4.15 });
  assert.equal(r.mode, 'cv');
});

test('Panel voltmetre: biçim, giriş yükü ve besleme sınırı', () => {
  assert.equal(voltDigits(3.3), '3.30');
  assert.equal(voltDigits(24.37), '24.4');
  assert.equal(voltDigits(0), '0.00');
  const c = new Circuit();
  const b = bat(c, 12);
  const m2 = bat(c, 12.6, -20, 8);
  const v = c.addComponent('panelvolt', {}, { x: 0, z: 0 });
  c.addWire(P(b), T(c, v, 'V+'));
  c.addWire(N(b), T(c, v, 'GND'));
  c.addWire(N(m2), N(b));
  c.addWire(P(m2), T(c, v, 'ÖLÇ'));
  const r = c.solve().comp.get(v.id);
  assert.equal(r.text, '12.6');
  near(r.I, 0.016, 0.001);
  const c2 = new Circuit();
  const b2 = bat(c2, 3);
  const v2 = c2.addComponent('panelvolt', {}, { x: 0, z: 0 });
  c2.addWire(P(b2), T(c2, v2, 'V+'));
  c2.addWire(N(b2), T(c2, v2, 'GND'));
  const res = c2.solve();
  assert.equal(res.comp.get(v2.id).text, '');
  assert.match(res.warnings.join(' '), /besleme 3,0 V/);
});

// ---------------------------------------------------------------- haberleşme modülleri

const RS_TX = `#include <SoftwareSerial.h>
SoftwareSerial rs(2, 3);
int n = 0;
void setup(){ pinMode(4, OUTPUT); digitalWrite(4, HIGH); rs.begin(9600); }
void loop(){ rs.print("SAYI "); rs.println(n++); delay(500); }`;
const RS_RX = `#include <SoftwareSerial.h>
SoftwareSerial rs(2, 3);
void setup(){ pinMode(4, OUTPUT); digitalWrite(4, LOW); rs.begin(9600); Serial.begin(9600); }
void loop(){ if (rs.available()) { String s = rs.readStringUntil('\\n'); Serial.print("ALINDI: "); Serial.println(s); } }`;

function rs485(swap) {
  const c = new Circuit();
  const a = c.addComponent('uno', { code: RS_TX }, { x: -20, z: 0 });
  const b = c.addComponent('uno', { code: RS_RX }, { x: 20, z: 0 });
  const m1 = c.addComponent('max485', {}, { x: -5, z: 0 });
  const m2 = c.addComponent('max485', {}, { x: 5, z: 0 });
  for (const [u, m] of [[a, m1], [b, m2]]) {
    W(c, u, '2', m, 'RO');
    W(c, u, '3', m, 'DI');
    W(c, u, '4', m, 'DE');
    W(c, u, '4', m, 'RE');
    W(c, u, '5V', m, 'VCC');
    W(c, u, 'GND', m, 'GND');
  }
  W(c, m1, 'A', m2, swap ? 'B' : 'A');
  W(c, m1, 'B', m2, swap ? 'A' : 'B');
  const s = new Simulation(c);
  steps(s, 1.6);
  return { out: serial(s, b), r1: s.result.comp.get(m1.id), warn: s.result.warnings.join(' | ') };
}

test('MAX485: iki Arduino arasında RS-485 verisi; A/B ters bağlanınca çöp', () => {
  const ok = rs485(false);
  assert.match(ok.out, /ALINDI: SAYI 0/);
  assert.match(ok.out, /ALINDI: SAYI 2/);
  assert.ok(ok.r1.vd > 1.5, `diferansiyel ${ok.r1.vd}`); // boşta 1: A − B > 1,5 V (60 Ω)
  const bad = rs485(true);
  assert.doesNotMatch(bad.out, /SAYI/);
  assert.match(bad.warn, /ters bağlı/);
});

function pcfRig(code) {
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -20, z: 0 });
  const p = c.addComponent('pcf8574', {}, { x: 0, z: 0 });
  W(c, u, '5V', p, 'VCC');
  W(c, u, 'GND', p, 'GND');
  W(c, u, 'A4', p, 'SDA');
  W(c, u, 'A5', p, 'SCL');
  const r = c.addComponent('resistor', { resistance: 330 }, { x: 5, z: 5 });
  const led = c.addComponent('led', {}, { x: 8, z: 5 });
  c.addWire(T(c, u, '5V'), { id: r.id, t: 0 });
  c.addWire({ id: r.id, t: 1 }, { id: led.id, t: 0 });
  c.addWire({ id: led.id, t: 1 }, T(c, p, 'P0'));
  const btn = c.addComponent('button', {}, { x: 8, z: -5 });
  c.addWire({ id: btn.id, t: 0 }, T(c, p, 'P7'));
  c.addWire({ id: btn.id, t: 1 }, T(c, u, 'GND'));
  return { c, u, p, led, btn, s: new Simulation(c) };
}

test('PCF8574: yazma (LED, LOW sürer) ve okuma (buton); xreef API; yanlış adres', () => {
  const code = `#include <Wire.h>
#include <PCF8574.h>
PCF8574 pcf(0x20);
void setup(){ Serial.begin(9600); Wire.begin(); Serial.println(pcf.begin() ? "hazir" : "yok"); pcf.write(0, LOW); }
void loop(){ Serial.print("P7="); Serial.println(pcf.read(7)); delay(200); }`;
  const { s, u, p, led, btn } = pcfRig(code);
  steps(s, 0.5);
  assert.match(serial(s, u), /hazir/);
  assert.ok(s.result.comp.get(led.id).I > 0.008, 'LED yanmalı');
  assert.match(serial(s, u), /P7=1/);
  btn.props.pressed = true;
  steps(s, 0.5);
  assert.equal(s.result.comp.get(p.id).inByte & 0x80, 0, 'P7 LOW okunur');
  assert.match(serial(s, u).split('\n').slice(-1)[0], /P7=0/);
  // xreef API: pinMode / digitalWrite (LED söner)
  const x = pcfRig(`#include <PCF8574.h>
PCF8574 pcf(0x20);
void setup(){ pcf.pinMode(P0, OUTPUT); pcf.pinMode(P7, INPUT); pcf.begin(); pcf.digitalWrite(P0, HIGH); }
void loop(){}`);
  steps(x.s, 0.3);
  assert.ok(x.s.result.comp.get(x.led.id).I < 0.001);
  // yanlış adres: begin() 0
  const y = pcfRig(`#include <PCF8574.h>
PCF8574 pcf(0x27);
void setup(){ Serial.begin(9600); Serial.println(pcf.begin()); }
void loop(){}`);
  steps(y.s, 0.2);
  assert.equal(serial(y.s, y.u).trim(), '0');
});

test('TCA9548A: aynı adresli iki PCF8574 ayrı kanallarda; ham Wire ile adres ACK', () => {
  const code = `#include <Wire.h>
#include <TCA9548A.h>
#include <PCF8574.h>
TCA9548A mux;
PCF8574 pcf(0x20);
void setup(){ Serial.begin(9600); Wire.begin(); mux.begin(Wire); mux.closeAll();
  Serial.println(pcf.isConnected());
  mux.openChannel(0); Serial.println(pcf.isConnected()); pcf.write8(0xFE); mux.closeChannel(0);
  mux.openChannel(3); pcf.write8(0xFF); mux.closeAll();
  Wire.beginTransmission(0x70); Serial.println(Wire.endTransmission());
  Wire.beginTransmission(0x21); Serial.println(Wire.endTransmission());
}
void loop(){}`;
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -20, z: 0 });
  const m = c.addComponent('tca9548a', {}, { x: 0, z: 0 });
  W(c, u, '5V', m, 'VIN');
  W(c, u, 'GND', m, 'GND');
  W(c, u, 'A4', m, 'SDA');
  W(c, u, 'A5', m, 'SCL');
  const leds = [0, 3].map((ch) => {
    const p = c.addComponent('pcf8574', {}, { x: 10 * ch, z: 10 });
    W(c, u, '5V', p, 'VCC');
    W(c, u, 'GND', p, 'GND');
    W(c, m, `SD${ch}`, p, 'SDA');
    W(c, m, `SC${ch}`, p, 'SCL');
    const r = c.addComponent('resistor', { resistance: 330 }, { x: 10 * ch, z: 15 });
    const led = c.addComponent('led', {}, { x: 10 * ch + 3, z: 15 });
    c.addWire(T(c, u, '5V'), { id: r.id, t: 0 });
    c.addWire({ id: r.id, t: 1 }, { id: led.id, t: 0 });
    c.addWire({ id: led.id, t: 1 }, T(c, p, 'P0'));
    return led;
  });
  const s = new Simulation(c);
  steps(s, 0.5);
  assert.deepEqual(serial(s, u).trim().split('\n'), ['0', '1', '0', '2']);
  assert.ok(s.result.comp.get(leds[0].id).I > 0.005, 'kanal 0 LED yanık');
  assert.ok(s.result.comp.get(leds[1].id).I < 0.001, 'kanal 3 LED sönük');
  assert.equal(s.result.comp.get(m.id).mask, 0);
});

test('BSS138 seviye dönüştürücü: 3,3 V ↔ 5 V iki yönlü', () => {
  const c = new Circuit();
  const b5 = bat(c, 5);
  const b3 = bat(c, 3.3, -20, 8);
  const ls = c.addComponent('levelshift', {}, { x: 0, z: 0 });
  c.addWire(P(b5), T(c, ls, 'HV'));
  c.addWire(P(b3), T(c, ls, 'LV'));
  c.addWire(N(b5), T(c, ls, 'GND'));
  c.addWire(N(b3), N(b5));
  const s1 = c.addComponent('button', {}, { x: 5, z: 5 });
  c.addWire({ id: s1.id, t: 0 }, T(c, ls, 'LV1'));
  c.addWire({ id: s1.id, t: 1 }, N(b5));
  const s2 = c.addComponent('button', {}, { x: 5, z: -5 });
  c.addWire({ id: s2.id, t: 0 }, T(c, ls, 'HV2'));
  c.addWire({ id: s2.id, t: 1 }, N(b5));
  const r1 = c.addComponent('resistor', { resistance: 1e6 }, { x: 9, z: 5 }); // HV1 ölçüm yükü
  c.addWire(T(c, ls, 'HV1'), { id: r1.id, t: 0 });
  c.addWire({ id: r1.id, t: 1 }, N(b5));
  const r2 = c.addComponent('resistor', { resistance: 1e6 }, { x: 9, z: -5 });
  c.addWire(T(c, ls, 'LV2'), { id: r2.id, t: 0 });
  c.addWire({ id: r2.id, t: 1 }, N(b5));
  const ch = () => c.solve().comp.get(ls.id).ch;
  let v = ch();
  near(v[0][1], 5 * (1e6 / 1.01e6), 0.08, 'HV1 boşta HIGH (5 V)');
  near(v[1][0], 3.3 * (1e6 / 1.01e6), 0.05, 'LV2 boşta HIGH (3,3 V)');
  s1.props.pressed = true;
  v = ch();
  assert.ok(v[0][1] < 0.1, `LV1 LOW → HV1 LOW (${v[0][1]})`);
  s1.props.pressed = false;
  s2.props.pressed = true;
  v = ch();
  assert.ok(v[1][0] < 0.1, `HV2 LOW → LV2 LOW (${v[1][0]})`);
});

const HC_TX = `#include <SoftwareSerial.h>
SoftwareSerial hc(2, 3);
void setup(){ Serial.begin(9600); hc.begin(9600); pinMode(4, OUTPUT); digitalWrite(4, LOW); delay(50);
  hc.println("AT+RX"); delay(200); while (hc.available()) Serial.write(hc.read());
  hc.print("AT+C005\\r\\n"); delay(100); while (hc.available()) Serial.write(hc.read());
  digitalWrite(4, HIGH); delay(100); }
int n = 0;
void loop(){ hc.print("T="); hc.println(n++); delay(1000); }`;
const HC_RX = `#include <SoftwareSerial.h>
SoftwareSerial hc(2, 3);
void setup(){ Serial.begin(9600); hc.begin(9600); }
void loop(){ while (hc.available()) Serial.write(hc.read()); }`;

function hc12(dist, ch2 = 5) {
  const c = new Circuit();
  const a = c.addComponent('uno', { code: HC_TX }, { x: -20, z: 0 });
  const b = c.addComponent('uno', { code: HC_RX }, { x: 20, z: 0 });
  const m1 = c.addComponent('hc12', { dist }, { x: -5, z: 0 });
  const m2 = c.addComponent('hc12', { dist, ch: ch2 }, { x: 5, z: 0 });
  for (const [u, m] of [[a, m1], [b, m2]]) {
    W(c, u, '2', m, 'TXD');
    W(c, u, '3', m, 'RXD');
    W(c, u, '5V', m, 'VCC');
    W(c, u, 'GND', m, 'GND');
  }
  W(c, a, '4', m1, 'SET');
  const s = new Simulation(c);
  steps(s, 2.5);
  return { a: serial(s, a), b: serial(s, b), m1 };
}

test('HC-12: AT kipi (AT+RX, AT+C005) ve kanal / menzil kontrollü iletim', () => {
  const r = hc12(200);
  assert.match(r.a, /OK\+B9600/);
  assert.match(r.a, /OK\+RC001/);
  assert.match(r.a, /OK\+RP:\+20dBm/);
  assert.match(r.a, /OK\+C005/);
  assert.equal(r.m1.props.ch, 5, 'AT+C005 kanalı değiştirir');
  assert.match(r.b, /T=0/);
  assert.match(r.b, /T=1/);
  assert.equal(hc12(5000).b, '', 'menzil dışı');
  assert.equal(hc12(200, 1).b, '', 'farklı kanal');
});

const LORA_TX = `#include <SPI.h>
#include <LoRa.h>
int n = 0;
void setup(){ Serial.begin(9600); if (!LoRa.begin(433E6)) { Serial.println("yok"); while (1); } LoRa.setSpreadingFactor(SF); Serial.println("hazir"); }
void loop(){ unsigned long t0 = millis(); LoRa.beginPacket(); LoRa.print("merhaba "); LoRa.print(n++); LoRa.endPacket(); Serial.print("ToA "); Serial.println(millis() - t0); delay(1000); }`;
const LORA_RX = `#include <SPI.h>
#include <LoRa.h>
void setup(){ Serial.begin(9600); if (!LoRa.begin(433E6)) { Serial.println("yok"); while (1); } LoRa.setSpreadingFactor(SF); }
void loop(){ int n = LoRa.parsePacket(); if (n) { String s = ""; while (LoRa.available()) s += (char)LoRa.read(); Serial.print(s); Serial.print(" RSSI "); Serial.println(LoRa.packetRssi()); } }`;

function lora(dist, sf = 7, vcc = '3V3') {
  const c = new Circuit();
  const a = c.addComponent('uno', { code: LORA_TX.replace('SF', sf) }, { x: -20, z: 0 });
  const b = c.addComponent('uno', { code: LORA_RX.replace('SF', sf) }, { x: 20, z: 0 });
  const m1 = c.addComponent('sx1278', { dist }, { x: -5, z: 0 });
  const m2 = c.addComponent('sx1278', { dist }, { x: 5, z: 0 });
  for (const [u, m] of [[a, m1], [b, m2]]) {
    W(c, u, '10', m, 'NSS');
    W(c, u, '11', m, 'MOSI');
    W(c, u, '12', m, 'MISO');
    W(c, u, '13', m, 'SCK');
    W(c, u, '9', m, 'RST');
    W(c, u, '2', m, 'DIO0');
    W(c, u, vcc, m, '3.3V');
    W(c, u, 'GND', m, 'GND');
  }
  const s = new Simulation(c);
  steps(s, 3.2);
  return { a: serial(s, a), b: serial(s, b), warn: s.result.warnings.join(' | ') };
}

test('LoRa Ra-02: paket, RSSI, hava süresi; menzil SF ile artar; 5 V uyarısı', () => {
  near(loraAirtime(8, { sf: 7 }) * 1000, 36.1, 0.2); // Semtech hesaplayıcı: 8 bayt, SF7/125 kHz/CR4:5
  near(loraAirtime(9, { sf: 7 }) * 1000, 41.2, 0.2);
  near(loraAirtime(10, { sf: 12 }) * 1000, 991.2, 1);
  assert.equal(loraLink(5000).rssi, -119);
  let r = lora(500);
  assert.match(r.a, /hazir/);
  assert.match(r.a, /ToA 36/); // 'merhaba 0' = 9 bayt, LoRa kütüphanesinde CRC varsayılan kapalı → 36,1 ms
  near(loraAirtime(9, { sf: 7, crc: false }) * 1000, 36.1, 0.2);
  assert.match(r.b, /merhaba 0 RSSI -89/);
  r = lora(10000);
  assert.equal(r.b, '', 'SF7 10 km’de yetmez');
  assert.match(r.warn, /duyarlılığın altında/);
  r = lora(10000, 12);
  assert.match(r.b, /merhaba \d RSSI -128/);
  r = lora(500, 7, '5V');
  assert.match(r.warn, /3,7 V/);
});

const CAN_TX = `#include <mcp_can.h>
#include <SPI.h>
MCP_CAN CAN0(10);
byte data[8] = {0, 1, 2, 3, 4, 5, 6, 7};
void setup(){ Serial.begin(115200); if (CAN0.begin(MCP_ANY, CAN_500KBPS, CLK) == CAN_OK) Serial.println("hazir"); else Serial.println("hata"); MODE }
void loop(){ data[0]++; byte r = CAN0.sendMsgBuf(0x100, 0, 8, data); Serial.print("r="); Serial.println(r); delay(300); }`;
const CAN_RX = `#include <mcp_can.h>
#include <SPI.h>
long unsigned int rxId; unsigned char len = 0; unsigned char rxBuf[8];
MCP_CAN CAN0(10);
void setup(){ Serial.begin(115200); CAN0.begin(MCP_ANY, CAN_500KBPS, MCP_8MHZ); CAN0.setMode(MCP_NORMAL); pinMode(2, INPUT); }
void loop(){ if (!digitalRead(2)) { CAN0.readMsgBuf(&rxId, &len, rxBuf); Serial.print("ID 0x"); Serial.print(rxId, HEX); Serial.print(" len "); Serial.print(len); Serial.print(" b0 "); Serial.println(rxBuf[0]); } }`;

function can({ clk = 'MCP_8MHZ', term = true, mode = 'CAN0.setMode(MCP_NORMAL);' } = {}) {
  const c = new Circuit();
  const a = c.addComponent('uno', { code: CAN_TX.replace('CLK', clk).replace('MODE', mode) }, { x: -20, z: 0 });
  const b = c.addComponent('uno', { code: CAN_RX }, { x: 20, z: 0 });
  const m1 = c.addComponent('mcp2515', { term }, { x: -5, z: 0 });
  const m2 = c.addComponent('mcp2515', { term }, { x: 5, z: 0 });
  for (const [u, m] of [[a, m1], [b, m2]]) {
    W(c, u, '10', m, 'CS');
    W(c, u, '11', m, 'SI');
    W(c, u, '12', m, 'SO');
    W(c, u, '13', m, 'SCK');
    W(c, u, '2', m, 'INT');
    W(c, u, '5V', m, 'VCC');
    W(c, u, 'GND', m, 'GND');
  }
  W(c, m1, 'H', m2, 'H');
  W(c, m1, 'L', m2, 'L');
  const s = new Simulation(c);
  steps(s, 1.3);
  return { a: serial(s, a), b: serial(s, b), warn: s.result.warnings.join(' | ') };
}

test('MCP2515: CAN mesajı, INT ile okuma; kristal uyuşmazlığı, sonlandırmasız hat, geri döngü kipi', () => {
  let r = can();
  assert.match(r.a, /hazir/);
  assert.match(r.a, /r=0/);
  assert.match(r.b, /ID 0x100 len 8 b0 \d/);
  r = can({ clk: 'MCP_16MHZ' });
  assert.doesNotMatch(r.a, /r=0/);
  assert.equal(r.b, '');
  assert.match(r.warn, /bit hızları uyuşmuyor/);
  r = can({ term: false });
  assert.match(r.a, /r=7/);
  assert.match(r.warn, /sonlandırma yok/);
  r = can({ mode: '' }); // setMode(MCP_NORMAL) unutulursa geri döngüde kalır
  assert.equal(r.b, '');
});

test('ESP-01: AT komutları, sanal Wi-Fi’ye bağlanma ve ESP32 sunucusuna HTTP isteği', async () => {
  const srv = `#include <WiFi.h>
#include <WebServer.h>
WebServer server(80);
void kok(){ server.send(200, "text/plain", "sicaklik=24"); }
void setup(){ WiFi.begin("Arcyra-WiFi", "arcyra123"); while (WiFi.status() != WL_CONNECTED) delay(100); server.on("/", kok); server.begin(); }
void loop(){ server.handleClient(); }`;
  const code = `#include <SoftwareSerial.h>
SoftwareSerial esp(2, 3);
void komut(const char* k, int ms) { esp.print(k); esp.print("\\r\\n"); unsigned long t = millis(); while (millis() - t < ms) { while (esp.available()) Serial.write(esp.read()); } }
void setup(){ Serial.begin(9600); esp.begin(115200); delay(1500); while (esp.available()) esp.read();
  komut("AT", 200); komut("AT+CWJAP=\\"Arcyra-WiFi\\",\\"arcyra123\\"", 4000); komut("AT+CIFSR", 300);
  komut("AT+CIPSTART=\\"TCP\\",\\"192.168.4.10\\",80", 500); komut("AT+CIPSEND=18", 200);
  esp.print("GET / HTTP/1.1\\r\\n\\r\\n"); }
void loop(){ while (esp.available()) Serial.write(esp.read()); }`;
  const c = new Circuit();
  const e32 = c.addComponent('esp32', { code: srv }, { x: 0, z: -30 });
  const u = c.addComponent('uno', { code }, { x: -20, z: 0 });
  const m = c.addComponent('esp01', {}, { x: 0, z: 0 });
  const ps = bat(c, 3.3, 0, 10);
  W(c, u, '2', m, 'TXD');
  W(c, u, '3', m, 'RXD');
  c.addWire(P(ps), T(c, m, 'VCC'));
  c.addWire(N(ps), T(c, m, 'GND'));
  W(c, u, 'GND', m, 'GND');
  const s = new Simulation(c);
  for (let i = 0; i < 600; i++) {
    s.advance(1 / 60);
    await new Promise((r) => setImmediate(r)); // web isteği Promise'le çözülür
  }
  void e32;
  const out = serial(s, u);
  assert.match(out, /AT\r\r\n\r\nOK/);
  assert.match(out, /WIFI GOT IP/);
  assert.match(out, /\+CIFSR:STAIP,"192\.168\.4\.\d+"/);
  assert.match(out, /CONNECT/);
  assert.match(out, /SEND OK/);
  assert.match(out, /\+IPD,\d+:HTTP\/1\.1 200 OK[\s\S]*sicaklik=24/);
  assert.ok(out.indexOf('SEND OK') < out.indexOf('+IPD'), 'yanıt SEND OK’tan sonra');
});

test('ESP-01: 5 V besleme, EN boşta (mavi ESP-01) ve baud uyuşmazlığı', () => {
  const c = new Circuit();
  const b = bat(c, 5);
  const m = c.addComponent('esp01', {}, { x: 0, z: 0 });
  c.addWire(P(b), T(c, m, 'VCC'));
  c.addWire(N(b), T(c, m, 'GND'));
  assert.match(c.solve().warnings.join(' '), /en çok 3,6 V/);
  const c2 = new Circuit();
  const b2 = bat(c2, 3.3);
  const m2 = c2.addComponent('esp01', { ver: 'esp01' }, { x: 0, z: 0 });
  c2.addWire(P(b2), T(c2, m2, 'VCC'));
  c2.addWire(N(b2), T(c2, m2, 'GND'));
  const s = new Simulation(c2);
  steps(s, 0.5);
  assert.equal(s.result.comp.get(m2.id).on, false);
  assert.match(s.result.warnings.join(' '), /EN \(CH_PD\)/);
  // 9600 baud'la 115200'deki modüle yazmak: yanıt yok / çöp
  const c3 = new Circuit();
  const u = c3.addComponent('uno', { code: `#include <SoftwareSerial.h>\nSoftwareSerial esp(2, 3);\nvoid setup(){ Serial.begin(9600); esp.begin(9600); delay(800); esp.print("AT\\r\\n"); delay(300); while (esp.available()) Serial.write(esp.read()); }\nvoid loop(){}` }, { x: -20, z: 0 });
  const m3 = c3.addComponent('esp01', {}, { x: 0, z: 0 });
  const b3 = bat(c3, 3.3, 0, 10);
  W(c3, u, '2', m3, 'TXD');
  W(c3, u, '3', m3, 'RXD');
  c3.addWire(P(b3), T(c3, m3, 'VCC'));
  c3.addWire(N(b3), T(c3, m3, 'GND'));
  W(c3, u, 'GND', m3, 'GND');
  const s3 = new Simulation(c3);
  steps(s3, 1.5);
  assert.doesNotMatch(serial(s3, u), /OK/);
});

test('SIM800L: şebeke kaydı, AT+CSQ / CREG, SMS gönderme ve gelen SMS (+CMT); besleme sınırları', () => {
  const code = `#include <SoftwareSerial.h>
SoftwareSerial gsm(2, 3);
void yaz() { delay(500); while (gsm.available()) Serial.write(gsm.read()); }
void setup(){ Serial.begin(9600); gsm.begin(9600); delay(7000);
  gsm.println("AT+CSQ"); yaz(); gsm.println("AT+CREG?"); yaz();
  gsm.println("AT+CMGF=1"); yaz(); gsm.println("AT+CMGS=\\"+905551112233\\""); yaz(); gsm.print("Merhaba"); gsm.write(26); delay(3000); yaz();
  gsm.println("AT+CNMI=1,2,0,0,0"); yaz(); }
void loop(){ while (gsm.available()) Serial.write(gsm.read()); }`;
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -20, z: 0 });
  const m = c.addComponent('sim800l', {}, { x: 0, z: 0 });
  const b = bat(c, 4, 0, 10, 0.05);
  W(c, u, '2', m, 'TXD');
  W(c, u, '3', m, 'RXD');
  c.addWire(P(b), T(c, m, 'VCC'));
  c.addWire(N(b), T(c, m, 'GND'));
  W(c, u, 'GND', m, 'GND');
  const s = new Simulation(c);
  steps(s, 13.5);
  getPart('sim800l').actions.sms(m, s.states.get(m.id));
  steps(s, 0.5);
  const out = serial(s, u);
  assert.match(out, /SMS Ready/);
  assert.match(out, /\+CSQ: 20,0/);
  assert.match(out, /\+CREG: 0,1/);
  assert.match(out, /> /);
  assert.match(out, /\+CMGS: 1/);
  assert.match(out, /\+CMT: "\+905551234567"[\s\S]*LED AC/);
  assert.equal(s.result.comp.get(m.id).last, '+905551112233: Merhaba');
  // 5 V: aşırı gerilim
  const c2 = new Circuit();
  const b2 = bat(c2, 5);
  const m2 = c2.addComponent('sim800l', {}, { x: 0, z: 0 });
  c2.addWire(P(b2), T(c2, m2, 'VCC'));
  c2.addWire(N(b2), T(c2, m2, 'GND'));
  const s2 = new Simulation(c2);
  steps(s2, 0.3);
  assert.equal(s2.result.comp.get(m2.id).on, false);
  assert.match(s2.result.warnings.join(' '), /3,4 – 4,4 V/);
});

test('USB-TTL: bilgisayardan gönder → Arduino Serial → geri kayda', () => {
  const code = `void setup(){ Serial.begin(9600); }
void loop(){ if (Serial.available()) { String s = Serial.readStringUntil('\\n'); Serial.print("Arduino aldi: "); Serial.println(s); } }`;
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -20, z: 0 });
  const t = c.addComponent('usbttl', { text: 'LED1 ON' }, { x: 0, z: 0 });
  W(c, u, '0', t, 'TXD');
  W(c, u, '1', t, 'RXD');
  W(c, u, 'GND', t, 'GND');
  const s = new Simulation(c);
  steps(s, 0.3);
  getPart('usbttl').actions.send(t, s.states.get(t.id));
  steps(s, 0.5);
  assert.match(serial(s, u), /Arduino aldi: LED1 ON/);
  const log = s.states.get(t.id).log;
  assert.deepEqual(log.map((l) => l.dir), ['out', 'in']);
  assert.equal(log[1].text, 'Arduino aldi: LED1 ON');
  near(s.result.comp.get(t.id).rxv, 5, 0.1, 'RXD boşta HIGH');
});

test('r5e: ayrıntılı kartlardaki Arduino örnekleri simülatörde hatasız çalışır', async () => {
  const { MORE } = await import('../src/parts/sheets/r5e.js');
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
