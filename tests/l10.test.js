// Seviye 10 (güç elektroniği) çözüm testleri
import { test } from 'node:test';
import { openLesson, near } from './lesson-kit.js';

test('10.1 pil ve TP4056', () => {
  const t = openLesson('l10-pil');
  near(t.ans(0), 1, 0.05, 'şarj akımı');
  t.not(1);
  t.set('tp4056', { iset: 0.5 });
  t.run(0.2);
  t.ok(1);
  t.not(3);
  t.set('battery', { voltage: 4.2 });
  t.run(0.2);
  t.ok(3);
});

test('10.2 doğrusal ve buck', () => {
  const t = openLesson('l10-regulator');
  near(t.ans(0), 0.25, 0.02, 'A1');
  near(t.ans(1), 0.123, 0.01, 'A2');
  t.not(4);
  t.set('dcsupply', { voltage: 24 });
  t.run(0.3);
  t.ok(4);
});

test('10.3 MOSFET', () => {
  const t = openLesson('l10-mosfet');
  t.run(0.5);
  t.not(0);
  t.set('potentiometer', { position: 80 });
  t.run(0.6);
  t.ok(0);
  near(t.ans(1), 0.11, 0.02, 'fan akımı');
  if (!(t.ans(3) < 0.05)) throw new Error(`V_DS ${t.ans(3)}`);
  t.not(5);
  t.set('potentiometer', { position: 20 });
  t.run(0.6);
  t.ok(5);
});

test('10.4 H-köprü', () => {
  const t = openLesson('l10-hkopru');
  t.run(0.5);
  t.not(3);
  t.solve(3, 0.6);
  t.ok(3);
});

test('10.5 koruma', () => {
  const t = openLesson('l10-koruma');
  near(t.ans(0), 13.2, 0.6, 'akım');
  t.not(2);
  t.set('switch', { closed: true });
  t.run(0.5);
  t.ok(2);
  t.not(4);
  t.set('switch', { closed: false });
  t.set('fuse', { blown: false });
  t.run(0.3);
  t.ok(4);
});
