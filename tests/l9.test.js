// Seviye 9 (haberleşme ve IoT) çözüm testleri
import { test } from 'node:test';
import { openLesson, near } from './lesson-kit.js';

const phone = (t, text) => t.sim.states.get(t.find('hc05').id).outbox.push(text);

test('9.1 UART / Bluetooth', () => {
  const t = openLesson('l9-uart');
  t.run(0.5);
  t.not(0);
  phone(t, '1');
  t.run(0.5);
  t.ok(0);
  t.solve(3, 0.5);
  phone(t, '1');
  t.run(0.3);
  phone(t, '?');
  t.run(0.5);
  t.ok(3);
});

test('9.2 I2C hava istasyonu', () => {
  const t = openLesson('l9-i2c');
  t.run(2.5);
  near(t.ans(0), 1013, 2, 'basınç');
  t.set('bh1750', { lux: 1000 });
  t.run(2.5);
  t.ok(2);
  t.solve(4, 0.5);
  t.set('bmp280', { pressure: 990 });
  t.run(2.5);
  t.ok(4);
});

test('9.3 SPI / RFID', () => {
  const t = openLesson('l9-spi');
  t.set('rc522', { card: 'DE AD BE EF' });
  t.run(1);
  t.ok(0);
  t.set('rc522', { card: 'none' });
  t.run(2);
  t.set('rc522', { card: 'A3 5F 1C 0B' });
  t.run(1);
  t.ok(1);
  t.not(3);
  t.solve(3, 1);
  t.ok(3);
});

test('9.4 SD kayıt', () => {
  const t = openLesson('l9-kayit');
  t.run(3.5);
  t.ok(0);
  t.set('sdcard', { files: {} });
  t.solve(3, 3);
  t.ok(3);
});

test('9.5 nRF24', () => {
  const t = openLesson('l9-kablosuz');
  t.run(3);
  t.ok(0);
  t.not(3);
  t.solve(3, 3);
  t.ok(3);
});
