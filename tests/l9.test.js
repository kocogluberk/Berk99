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

test('9.6 Wi-Fi ve web sunucu', async () => {
  const { request, listServers } = await import('../src/mcu/wifi.js');
  const t = openLesson('l9-wifi');
  t.not(0);
  t.run(2.5);
  t.ok(0);
  const get = async (path) => {
    const [srv] = listServers(t.sim);
    let res = null;
    request(t.sim, { ip: srv.ip, path }).then((r) => (res = r));
    for (let k = 0; k < 120 && !res; k++) {
      t.run(1 / 60);
      await Promise.resolve();
    }
    return res;
  };
  t.not(2);
  const r = await get('/ac');
  if (r.code !== 200) throw new Error(JSON.stringify(r));
  t.ok(2);
  t.not(3);
  const nf = await get('/kapa');
  if (nf.code !== 404) throw new Error(`başlangıçta /kapa olmamalı: ${nf.code}`);
  t.solve(3, 3);
  t.ok(3);
  await get('/ac');
  const off = await get('/kapa');
  if (off.code !== 200 || !/KAPALI/.test(off.body)) throw new Error(off.body);
});
