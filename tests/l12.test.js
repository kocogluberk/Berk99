// Seviye 12 (mini projeler) çözüm testleri
import { test } from 'node:test';
import { openLesson, near } from './lesson-kit.js';

const send = (t, text) => {
  const b = t.c.components.find((k) => k.type === 'uno');
  const st = t.sim.states.get(b.id);
  st.rx = (st.rx || '') + text;
};

test('12.1 park sensörü', () => {
  const t = openLesson('l12-park');
  t.run(0.5);
  t.not(0);
  t.solve(0, 1);
  t.ok(0);
  t.set('hcsr04', { distance: 35 });
  t.run(1);
  t.ok(1);
  t.set('hcsr04', { distance: 10 });
  t.run(1);
  t.ok(2);
});

test('12.2 akıllı ev ışığı', () => {
  const t = openLesson('l12-ev');
  t.solve(0, 0.3);
  t.set('ldr', { lux: 5 });
  t.set('pir', { motion: true });
  t.run(1);
  t.ok(0);
  near(t.ans(1), 4.8, 0.3, 'lamba gücü');
  t.set('ldr', { lux: 1000 });
  t.run(1);
  t.ok(2);
  t.set('ldr', { lux: 5 });
  t.set('pir', { motion: false });
  t.run(3);
  t.ok(3);
});

test('12.3 hava istasyonu', () => {
  const t = openLesson('l12-hava');
  t.run(1.5);
  t.not(1);
  t.solve(1, 1.5);
  t.ok(1);
  t.set('bmp280', { pressure: 990 });
  t.run(1.5);
  t.ok(2);
});

test('12.4 hırsız alarmı', () => {
  const t = openLesson('l12-alarm');
  t.not(0);
  t.set('sw420', { vibrating: true });
  t.run(0.5);
  t.ok(0);
  t.set('sw420', { vibrating: false });
  t.run(0.3);
  send(t, '1234\n');
  t.run(0.5);
  t.ok(1);
  t.solve(3, 0.3);
  send(t, '0000\n');
  t.run(0.5);
  t.ok(3);
  send(t, 'kur\n');
  t.run(0.5);
  t.ok(4);
});
