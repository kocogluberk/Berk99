import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICES, DEVICE_CATS, filterDevices } from '../src/devices/catalog.js';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';
import { hasPart, getPart } from '../src/parts/index.js';

function open(id) {
  const d = DEVICES.find((q) => q.id === id);
  assert.ok(d?.build, id);
  const c = d.build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const r = (comp) => sim.result.comp.get(comp.id);
  const I = (comp) => Math.abs(r(comp)?.I ?? 0);
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const burned = () => c.components.filter((k) => k.props.burned || k.props.blown).map((k) => k.type);
  return { c, sim, find, run, r, I, set, burned };
}

test('cihaz kataloğu: alanlar, kimlikler, parça ve proje başvuruları geçerli', () => {
  assert.ok(DEVICES.length >= 16);
  const ids = new Set();
  const cats = new Set(DEVICE_CATS.map((x) => x[0]));
  for (const d of DEVICES) {
    assert.ok(!ids.has(d.id), `yinelenen ${d.id}`);
    ids.add(d.id);
    assert.ok(cats.has(d.cat), `${d.id} kategori`);
    for (const k of ['name', 'icon', 'summary', 'safety', 'fact']) assert.ok(d[k], `${d.id}.${k}`);
    assert.ok(d.steps.length >= 3, `${d.id} adımlar`);
    assert.ok(d.blocks.length >= 3, `${d.id} blok şeması`);
    assert.ok(d.parts.length >= 4, `${d.id} parçalar`);
    for (const p of d.parts) {
      assert.ok(p.name && p.role, `${d.id} parça adı/görevi`);
      if (p.type) assert.ok(hasPart(p.type), `${d.id}: ${p.type}`);
    }
    for (const [, type] of d.blocks) if (type) assert.ok(hasPart(type), `${d.id} blok: ${type}`);
    assert.ok(d.build || d.project, `${d.id} simülasyonu`);
    if (d.project) assert.ok(PROJECTS.some((p) => p.name === d.project), `${d.id}: ${d.project}`);
  }
  assert.ok(DEVICES.filter((d) => d.build).length >= 10);
});

test('cihaz araması: kategori ve Türkçe duyarsız arama', () => {
  assert.ok(filterDevices(DEVICES, { cat: 'home' }).every((d) => d.cat === 'home'));
  assert.ok(filterDevices(DEVICES, { q: 'BUZDOLABI' }).some((d) => d.id === 'buzdolabi'));
  assert.ok(filterDevices(DEVICES, { q: 'kopru diyot' }).some((d) => d.id === 'led-ampul'));
  assert.equal(filterDevices(DEVICES, { q: 'zzzz' }).length, 0);
});

test('cihaz devreleri: hepsi 2 sn yanık parça olmadan çalışır', () => {
  for (const d of DEVICES.filter((q) => q.build)) {
    const x = open(d.id);
    x.run(2);
    assert.deepEqual(x.burned(), [], d.id);
    const b = x.c.components.find((k) => getPart(k.type).board);
    if (b) assert.equal(x.sim.states.get(b.id).error, null, d.id);
  }
});

test('LED ampul: şebekeden LED dizisi yanar', () => {
  const x = open('led-ampul');
  x.run(1);
  assert.ok(x.I(x.find('led', 3)) > 0.005, String(x.I(x.find('led', 3))));
});

test('şarj adaptörü: çıkış 5 V', () => {
  const x = open('sarj-aleti');
  x.run(1);
  const v = Math.abs(x.r(x.find('voltmeter')).V);
  assert.ok(Math.abs(v - 5) < 0.2, String(v));
});

test('kumanda: tuşa basınca IR LED ışık verir', () => {
  const x = open('kumanda');
  x.run(0.1);
  assert.ok(x.I(x.find('irled')) < 1e-4);
  x.set(x.find('button'), { pressed: true });
  x.run(0.1);
  assert.ok(x.I(x.find('irled')) > 0.01);
});

test('buzdolabı: soğukta kompresör durur, ısınınca çalışır', () => {
  const x = open('buzdolabi');
  x.set(x.find('ntc'), { temperature: 2 });
  x.run(0.5);
  assert.ok(x.I(x.find('motor')) < 0.01, 'soğukta durmalı');
  x.set(x.find('ntc'), { temperature: 12 });
  x.run(0.5);
  assert.ok(x.I(x.find('motor')) > 0.1, 'ısınınca çalışmalı');
});

test('saç kurutma: anahtar kapanınca ısıtıcı ve fan akım çeker, sigorta atmaz', () => {
  const x = open('sac-kurutma');
  x.run(0.2);
  assert.ok(x.I(x.find('motor')) < 1e-4);
  x.set(x.find('switch'), { closed: true });
  x.run(1);
  assert.ok(x.I(x.find('motor')) > 0.3 && x.I(x.find('resistor')) > 0.8);
  assert.deepEqual(x.burned(), []);
});

test('duman dedektörü: gaz yükselince alarm', () => {
  const x = open('duman-dedektoru');
  x.run(0.3);
  assert.ok(x.I(x.find('led')) < 0.003, 'temiz havada sessiz');
  x.set(x.find('mq2'), { ppm: 5000 });
  x.run(0.3);
  assert.ok(x.I(x.find('led')) > 0.003, 'dumanda alarm');
});

test('hareket lambası: hareket olunca lamba yanar', () => {
  const x = open('hareket-lambasi');
  x.run(0.2);
  assert.ok(x.I(x.find('lamp')) < 0.01);
  x.set(x.find('pir'), { motion: true });
  x.run(0.3);
  assert.ok(x.I(x.find('lamp')) > 0.2);
});

test('kapı zili: düğmeye basınca öter', () => {
  const x = open('kapi-zili');
  x.run(0.1);
  assert.ok(!x.r(x.find('buzzer')).sounding);
  x.set(x.find('button'), { pressed: true });
  x.run(0.1);
  assert.ok(x.I(x.find('buzzer')) > 0.005);
});

test('otomatik kapı: hareket olunca açılır', () => {
  const x = open('otomatik-kapi');
  x.run(0.3);
  x.set(x.find('pir'), { motion: true });
  x.run(0.6);
  const b = x.find('uno');
  assert.ok(x.sim.states.get(b.id).serial.some((l) => l.includes('aciliyor')));
  assert.ok(x.r(x.find('servo')).angle > 60);
});

test('bahçe lambası: gündüz söner, gece yanar', () => {
  const x = open('bahce-lambasi');
  x.run(0.3);
  assert.ok(x.I(x.find('led')) < 0.003, 'gündüz sönük');
  x.set(x.find('ldr'), { lux: 1 });
  x.set(x.find('solar'), { irradiance: 0 });
  x.run(0.3);
  assert.ok(x.I(x.find('led')) > 0.005, 'gece yanık');
});
