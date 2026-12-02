// Stüdyo arayüzü: ölçüm hesapları, parça şeridi sırası/araması, devre adı
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { frequency, niceMax, trimWindow, fmtFreq, meterChannels, pinVoltage } from '../src/ui/meter-math.js';
import { stripOrder, searchParts, STRIP_DEFAULTS, loadRecents, pushRecent } from '../src/ui/parts-strip.js';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart, allParts } from '../src/parts/index.js';
import { gpioTerminals } from '../src/mcu/boards.js';

const square = (hz, sec, dt = 1 / 120) => {
  const out = [];
  for (let t = 0; t <= sec; t += dt) out.push({ t, v: Math.floor(t * hz * 2) % 2 ? 0 : 5 });
  return out;
};

test('frekans: kare dalga, düz sinyal, tek kenar', () => {
  assert.ok(Math.abs(frequency(square(0.5, 4.2)) - 0.5) < 0.02);
  assert.ok(Math.abs(frequency(square(5, 2)) - 5) < 0.2);
  assert.equal(frequency(Array.from({ length: 50 }, (_, i) => ({ t: i / 60, v: 3.3 }))), null);
  assert.equal(frequency(square(0.25, 1.5)), null, 'tek yükselen kenar yetmez');
  assert.equal(fmtFreq(0.5), '0.50 Hz');
  assert.equal(fmtFreq(1250), '1.25 kHz');
  assert.equal(fmtFreq(null), '—');
  assert.equal(pinVoltage({ v: null, mode: 'out', value: 1 }, 5), 5);
  assert.equal(pinVoltage({ v: null, mode: 'out', duty: 0.5, value: 1 }, 5), 2.5);
  assert.equal(pinVoltage({ v: 3.1, mode: 'in' }, 5), 3.1);
  assert.equal(pinVoltage({ v: null, mode: 'in' }, 5), null);
});

test('eksen ölçeği ve zaman penceresi', () => {
  assert.equal(niceMax(4.7), 5);
  assert.equal(niceMax(0.2), 1);
  assert.equal(niceMax(11), 20);
  const b = [{ t: 0 }, { t: 1 }, { t: 2.5 }, { t: 3 }];
  trimWindow(b, 3, 2);
  assert.deepEqual(b.map((x) => x.t), [1, 2.5, 3]);
});

test('ölçüm kanalları: kart pinleri ve parçalar; Uno blink → D13', () => {
  const c = new Circuit();
  const u = c.addComponent('uno', { code: 'void setup(){ pinMode(13, OUTPUT); }\nvoid loop(){ digitalWrite(13, HIGH); delay(500); digitalWrite(13, LOW); delay(500); }' }, { x: 0, z: 0 });
  c.addComponent('resistor', {}, { x: 8, z: 0 });
  const s = new Simulation(c);
  for (let i = 0; i < 30; i++) s.advance(1 / 60);
  const ch = meterChannels(c, s.states, getPart, gpioTerminals);
  assert.ok(ch.some((x) => x.kind === 'pin' && x.label === 'D13' && x.compId === u.id));
  assert.ok(ch.some((x) => x.kind === 'comp' && x.label === 'R1'));
  // D13 örnekleri ile frekans ≈ 1 Hz
  const buf = [];
  const pin = ch.find((x) => x.label === 'D13');
  for (let i = 0; i < 60 * 3.2; i++) {
    s.advance(1 / 60);
    buf.push({ t: s.time, v: pinVoltage(s.result.comp.get(u.id).pins.get(pin.gpio), 5) });
  }
  assert.ok(Math.abs(frequency(buf) - 1) < 0.1, String(frequency(buf)));
});

test('parça şeridi: son kullanılanlar başta, arama Türkçe duyarsız', () => {
  const types = allParts().map((p) => p.type);
  const o = stripOrder(['servo', 'led', 'yok-boyle'], STRIP_DEFAULTS, types);
  assert.equal(o[0], 'servo');
  assert.equal(o[1], 'led');
  assert.ok(!o.includes('yok-boyle'));
  assert.equal(new Set(o).size, o.length);
  const parts = allParts().filter((p) => !p.hidden);
  assert.equal(searchParts('direnc', parts)[0].type, 'resistor');
  assert.ok(searchParts('arduino', parts).slice(0, 3).some((p) => p.type === 'uno'));
  assert.deepEqual(searchParts('', parts), []);
  const store = new Map();
  const env = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } };
  pushRecent('led', env);
  pushRecent('uno', env);
  pushRecent('led', env);
  assert.deepEqual(loadRecents(env), ['led', 'uno']);
});

test('devre adı kaydet/aç ile korunur', () => {
  const c = new Circuit();
  c.addComponent('led', {}, { x: 0, z: 0 });
  c.name = 'Trafik ışığı <b>';
  const c2 = Circuit.fromJSON(JSON.parse(JSON.stringify(c.toJSON())));
  assert.equal(c2.name.includes('<'), false);
  assert.match(c2.name, /^Trafik ışığı/);
  const c3 = Circuit.fromJSON(JSON.parse(JSON.stringify(new Circuit().toJSON())));
  assert.equal(c3.name, '');
});
