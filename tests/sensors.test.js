// Telefon sensörleri: eşleme fonksiyonları, NMEA/TinyGPS, pusula, titreşim ve sensör bağlama
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tiltFromOrientation, joystickFromTilt, isTilted, shakeDetector, dbFromRms, luxFromLuma, headingFromEvent, nmeaChecksum, nmeaSentences, parseNmeaCoord } from '../src/sensors/map.js';
import { tinyGps } from '../src/mcu/libs.js';
import { PhoneSensors, SENSOR_BINDINGS } from '../src/ui/phone-sensors.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { prepareSketch } from '../src/mcu/arduinoExport.js';
import { EXAMPLES } from '../src/mcu/examples.js';

const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};

test('eğim: dikey/yatay ekran, joystick ve eğim anahtarı', () => {
  assert.deepEqual(tiltFromOrientation(10, 20, 0), { tiltX: 20, tiltY: 10 });
  assert.deepEqual(tiltFromOrientation(10, 20, 90), { tiltX: 10, tiltY: -20 });
  assert.deepEqual(tiltFromOrientation(200, -200, 0), { tiltX: -90, tiltY: 90 });
  assert.deepEqual(joystickFromTilt({ tiltX: 0, tiltY: 0 }), { x: 50, y: 50 });
  assert.deepEqual(joystickFromTilt({ tiltX: 35, tiltY: -70 }), { x: 100, y: 0 });
  assert.equal(isTilted({ tiltX: 10, tiltY: 10 }), false);
  assert.equal(isTilted({ tiltX: 50, tiltY: 0 }), true);
});

test('sallama, ses ve ışık dönüşümleri, pusula', () => {
  const sh = shakeDetector({ threshold: 4, hold: 0.5 });
  assert.equal(sh({ x: 0, y: 0, z: 9.8 }, 0), false);
  assert.equal(sh({ x: 12, y: 3, z: 9.8 }, 1), true);
  assert.equal(sh({ x: 0, y: 0, z: 9.8 }, 1.3), true, 'kısa süre tutulur');
  assert.equal(sh({ x: 0, y: 0, z: 9.8 }, 1.6), false);
  assert.ok(dbFromRms(0.0001) <= 30 + 1e-9);
  assert.ok(dbFromRms(0.3) > dbFromRms(0.01));
  assert.equal(dbFromRms(1), 100);
  assert.equal(luxFromLuma(0), 1);
  assert.equal(luxFromLuma(255), 2000);
  assert.ok(luxFromLuma(128) > 20 && luxFromLuma(128) < 100);
  assert.equal(headingFromEvent({ webkitCompassHeading: 90.4 }), 90);
  assert.equal(headingFromEvent({ absolute: true, alpha: 90 }), 270);
  assert.equal(headingFromEvent({ alpha: 90 }), null);
});

test('NMEA: sağlama toplamı, koordinat ve TinyGPSPlus ayrıştırması', () => {
  assert.equal(nmeaChecksum('GPGGA,123519,4807.038,N,01131.000,E,1,08,0.9,545.4,M,46.9,M,,'), '47');
  const date = new Date(Date.UTC(2026, 11, 2, 9, 41, 7));
  const txt = nmeaSentences({ lat: 39.9208, lon: -32.8541, speedKmh: 18.52, date, sats: 9 });
  assert.match(txt, /^\$GPRMC,094107\.00,A,3955\.2480,N,03251\.2460,W,10\.00,/);
  assert.ok(txt.split('\r\n').filter(Boolean).every((l) => l.slice(l.indexOf('*') + 1) === nmeaChecksum(l.slice(1, l.indexOf('*')))));
  assert.ok(Math.abs(parseNmeaCoord('3955.2480', 'N') - 39.9208) < 1e-6);
  const gps = tinyGps();
  let done = 0;
  for (const ch of txt) done += gps.encode([ch]);
  assert.equal(done, 2);
  assert.equal(gps.location.isValid(), 1);
  assert.ok(Math.abs(gps.location.lat() - 39.9208) < 1e-6);
  assert.ok(Math.abs(gps.location.lng() + 32.8541) < 1e-6);
  assert.equal(gps.satellites.value(), 9);
  assert.ok(Math.abs(gps.speed.kmph() - 18.52) < 0.01);
  assert.equal(gps.time.hour(), 9);
  assert.equal(gps.date.year(), 2026);
  // bozuk sağlama toplamı reddedilir
  const bad = tinyGps();
  for (const ch of txt.replace('*', '*0')) bad.encode([ch]);
  assert.ok(bad.failedChecksum() >= 1);
  assert.equal(bad.location.isValid(), 0);
});

async function preset(name) {
  const { PRESETS, buildPreset } = await import('../src/presets.js');
  return buildPreset(PRESETS.find((p) => p.name === name));
}
const serial = (s, c) => {
  const u = c.components.find((x) => x.type === 'uno');
  const st = s.states.get(u.id);
  assert.equal(st.error, null, st.error?.message);
  return st.serial.join('\n');
};

test('GPS projesi: uydu yokken bekler, NEO-6M NMEA gönderince TinyGPS konumu yazar', async () => {
  const c = await preset('GPS konum');
  const g = c.components.find((x) => x.type === 'neo6m');
  g.props.fix = false;
  const s = new Simulation(c);
  steps(s, 1.6);
  assert.match(serial(s, c), /Konum yok/);
  g.props.fix = true;
  steps(s, 2.2);
  assert.match(serial(s, c), /Enlem: 39\.920800 {2}Boylam: 32\.854100 {2}Uydu: 8/);
});

test('Dijital pusula: yön LCD’ye yazılır', async () => {
  const c = await preset('Dijital pusula');
  const s = new Simulation(c);
  steps(s, 0.8);
  const lcd = c.components.find((x) => x.type === 'lcd');
  const text = (s.states.get(lcd.id)?.rows || []).join('|');
  assert.match(text, /Yon: 30/);
  assert.match(text, /KD/);
});

test('Sallayınca alarm ve alkışla LED', async () => {
  const c = await preset('Sallayınca alarm');
  const s = new Simulation(c);
  steps(s, 0.3);
  c.components.find((x) => x.type === 'sw420').props.vibrating = true;
  s.changed();
  steps(s, 0.6);
  assert.match(serial(s, c), /Sarsinti! #1/);

  const c2 = await preset('Alkışla LED (mikrofon)');
  const s2 = new Simulation(c2);
  steps(s2, 0.3);
  c2.components.find((x) => x.type === 'soundsensor').props.db = 95;
  s2.changed();
  steps(s2, 0.3);
  assert.match(serial(s2, c2), /Isik acik/);
});

test('sensör bağlama: kaynak değeri parçaya yazılır, değişince bildirilir', async () => {
  const c = await preset('Eğimle servo (telefonu yatır)');
  const m = c.components.find((x) => x.type === 'mpu6050');
  const changed = [];
  const ps = new PhoneSensors({ getCircuit: () => c, onChange: (l) => changed.push(...l) });
  ps.bound.set(m.id, 'mpu6050');
  ps.values.motion = { tiltX: 30, tiltY: -5 };
  ps._apply();
  assert.equal(m.props.tiltX, 30);
  assert.equal(changed.length, 1);
  ps._apply();
  assert.equal(changed.length, 1, 'değişmeyen değer yeniden bildirilmez');
  // her bağlanabilir türün parçası ve şemasında uygulanan alan var
  for (const [type, b] of Object.entries(SENSOR_BINDINGS)) {
    const def = getPart(type);
    const props = def.defaults();
    assert.ok(typeof b.apply === 'function' && def, type);
    assert.ok(Object.keys(props).length > 0, type);
  }
  // simülasyon: eğim servo açısına yansır
  const s = new Simulation(c);
  steps(s, 0.5);
  assert.match(serial(s, c), /Egim: 30\.00 {2}Servo: 135/);
  ps.prune({ getComponent: () => null });
  assert.equal(ps.bound.size, 0);
});

test('gerçek karta aktarım: pusula ve GPS kütüphaneleri', () => {
  const get = (id) => EXAMPLES.find((e) => e.id === id).code;
  assert.ok(prepareSketch(get('compass-lcd'), 'uno').libs.includes('QMC5883LCompass'));
  const g = prepareSketch(get('gps-serial'), 'uno');
  assert.ok(g.libs.includes('TinyGPSPlus'));
  assert.ok(g.ino.includes('#include <SoftwareSerial.h>'));
});

test('arka plana geçiş: sensör akışları bırakılır, bağlar korunur, dönüşte yeniden başlar', async () => {
  const ps = new PhoneSensors({ getCircuit: () => null });
  let stopped = 0;
  let started = 0;
  ps._ensure = async (src) => {
    started++;
    ps.stops[src] = () => stopped++;
  };
  ps.bound.set('a', 'mpu6050');
  await ps._ensure('motion');
  ps.pause();
  assert.equal(stopped, 1);
  assert.equal(ps.bound.size, 1, 'bağ korunur');
  assert.equal(Object.keys(ps.stops).length, 0);
  await ps.resume();
  assert.equal(started, 2);
  assert.ok(ps.stops.motion);
  clearInterval(ps.timer);
});

test('GPS: konumun yaşı kart saatine göre artar, yeni konumda sıfırlanır', () => {
  let ms = 1000;
  const gps = tinyGps(() => ms);
  assert.equal(gps.location.age(), 4294967295);
  const txt = nmeaSentences({ lat: 39.9, lon: 32.8, speedKmh: 0, date: new Date(Date.UTC(2026, 11, 2)), sats: 9 });
  for (const ch of txt) gps.encode([ch]);
  assert.equal(gps.location.age(), 0);
  ms = 3500;
  assert.equal(gps.location.age(), 2500);
  for (const ch of txt) gps.encode([ch]);
  assert.equal(gps.location.age(), 0);
});
