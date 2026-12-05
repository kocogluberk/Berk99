// Seviye 13 (lehim) çözüm testleri: her dersin adımları havya işlemleriyle sırayla geçilir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openLesson } from './lesson-kit.js';
import { heatHole, solderPerfect, clearJoint, isSolderable, occupants } from '../src/solder/board.js';
import { pump } from '../src/solder/joint.js';

const B = (t) => t.c.components.find(isSolderable);
const hole = (t, name) => t.c.terminalsOf(B(t)).findIndex((p) => p.name === name);
/** Gerçek teknikle (ısıt → tel → bekle) bir deliği lehimle */
function solder(t, name, { heat = 2, feed = 0.9, after = 0.5, tip = 330 } = {}) {
  const h = hole(t, name);
  const dt = 0.02;
  for (let s = 0; s < heat + feed + after; s += dt) heatHole(t.c, B(t), h, { tip, contact: true, feed: s >= heat && s < heat + feed }, dt);
  t.sim.changed();
  t.run(0.2);
}
const legs = (t) => [...occupants(t.c, B(t)).keys()];

test('13.1 havya, lehim ve güvenlik', () => {
  const t = openLesson('l13-guvenlik');
  t.not(2);
  solder(t, t.c.terminalsOf(B(t))[legs(t)[0]].name);
  t.ok(2);
});

test('13.2 iyi eklem', () => {
  const t = openLesson('l13-eklem');
  t.not(0);
  const names = legs(t).map((h) => t.c.terminalsOf(B(t))[h].name);
  assert.equal(names.length, 6);
  solder(t, names[0]);
  solder(t, names[1]);
  t.ok(0);
  t.not(2);
  // soğuk eklem: ısıtmadan tel
  solder(t, names[2], { heat: 0.05, feed: 0.3, after: 0 });
  for (const n of names.slice(3)) solder(t, n);
  t.not(2, 'soğuk eklem varken');
  solder(t, names[2], { heat: 2.2, feed: 0.4 });
  t.ok(2);
});

test('13.3 soğuk eklem ve köprü', () => {
  const t = openLesson('l13-hatalar');
  t.not(1);
  t.not(3);
  solder(t, 'E8', { heat: 2.2, feed: 0.3 });
  t.ok(1);
  t.not(2);
  clearJoint(B(t), hole(t, 'E10'));
  clearJoint(B(t), hole(t, 'G10'));
  t.sim.changed();
  t.run(0.2);
  t.ok(2);
  t.ok(3);
});

test('13.4 PCB LED kiti', () => {
  const t = openLesson('l13-kit');
  t.not(0);
  const b = B(t);
  const pads = t.c.wires.flatMap((w) => [w.a, w.b]).filter((e) => e.id === b.id).map((e) => t.c.terminalsOf(b)[e.t].name);
  for (const n of pads) solder(t, n);
  t.ok(0);
  t.not(1);
  solderPerfect(t.c, b);
  t.sim.changed();
  t.run(0.3);
  t.ok(1);
});

test('13.5 sökme ve tamir', () => {
  const t = openLesson('l13-sokme');
  t.not(0);
  const led = t.find('led');
  t.c.addWire({ id: led.id, t: 1 }, { id: B(t).id, t: hole(t, 'G5') });
  solder(t, 'G5');
  t.ok(0);
  t.not(1);
  for (const n of ['A3', 'E3']) {
    solder(t, n, { heat: 2, feed: 0, after: 0 });
    pump(B(t).props.joints[hole(t, n)]);
    clearJoint(B(t), hole(t, n));
  }
  t.sim.changed();
  t.run(0.2);
  t.ok(1);
  t.set('resistor', { resistance: 470 });
  solder(t, 'A3');
  solder(t, 'E3');
  t.ok(2);
});

test('13.6 kendi PCB’ni tasarla: yönlendir → DRC temiz → Gerber', async () => {
  const { autoPlace } = await import('../src/pcb/place.js');
  const { autoRoute } = await import('../src/pcb/route.js');
  const { pcbToJSON } = await import('../src/pcb/store.js');
  const t = openLesson('l13-pcb');
  t.not(0);
  t.not(1);
  const d = autoPlace(t.c);
  const r = autoRoute(d);
  d.tracks = r.tracks;
  d.vias = r.vias;
  t.c.pcb = pcbToJSON(d);
  t.ok(0);
  t.ok(1);
  t.not(2);
  d.exported = true;
  t.c.pcb = pcbToJSON(d);
  t.ok(2);
  // devre değişince tasarım eski sayılır
  t.c.wires.pop();
  t.not(1);
});
