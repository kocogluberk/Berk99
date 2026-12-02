// Seviye 8 (sensörler ve modüller) çözüm testleri
import { test } from 'node:test';
import { openLesson, near } from './lesson-kit.js';

test('8.1 mesafe sensörü', () => {
  const t = openLesson('l8-mesafe');
  t.run(1);
  near(t.ans(0), 60, 2, 'mesafe');
  t.not(2);
  t.set('hcsr04', { distance: 25 });
  t.run(1.5);
  t.ok(2);
  t.not(4);
  t.solve(4);
  t.ok(4);
});

test('8.2 DHT11 ve LM35', () => {
  const t = openLesson('l8-sicaklik');
  t.run(1.5);
  near(t.ans(0), 45, 1, 'nem');
  t.not(1);
  t.set('dht11', { temperature: 30 });
  t.run(1.5);
  t.ok(1);
  t.set('lm35', { temperature: 30 });
  t.run(1.5);
  t.ok(3);
});

test('8.3 PIR + LDR', () => {
  const t = openLesson('l8-hareket');
  t.not(0);
  t.set('pir', { motion: true });
  t.run(0.6);
  t.ok(0);
  const v = t.ans(1);
  if (!(v > 50 && v < 1000)) throw new Error(`Isik okuması ${v}`);
  t.solve(2);
  t.set('ldr', { lux: 5 });
  t.run(0.8);
  t.ok(2);
  t.set('ldr', { lux: 1000 });
  t.run(0.8);
  t.ok(3);
});

test('8.4 LCD', () => {
  const t = openLesson('l8-lcd');
  t.set('dht11', { temperature: 30 });
  t.run(2);
  t.ok(1);
  t.not(3);
  t.solve(3);
  t.ok(3);
  t.set('dht11', { humidity: 75 });
  t.run(2);
  t.ok(4);
});

test('8.5 servo', () => {
  const t = openLesson('l8-servo');
  t.set('potentiometer', { position: 50 });
  t.run(1.5);
  t.ok(0);
  t.solve(2);
  t.set('potentiometer', { position: 0 });
  t.run(1.5);
  t.ok(2);
});

test('8.6 röle', () => {
  const t = openLesson('l8-role');
  t.run(1.5);
  t.not(1);
  t.set('mq2', { ppm: 3000 });
  t.run(2);
  t.ok(1);
  t.set('mq2', { ppm: 200 });
  t.run(2);
  t.ok(4);
});
