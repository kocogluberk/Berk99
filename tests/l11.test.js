// Seviye 11 (devre tasarımı) çözüm testleri
import { test } from 'node:test';
import { openLesson, near } from './lesson-kit.js';

test('11.1 tasarım süreci', () => {
  const t = openLesson('l11-surec');
  near(t.ans(0), 21.5, 0.8, 'akım');
  t.not(3);
  t.set('resistor', { resistance: 680 });
  t.run(0.2);
  t.ok(3);
});

test('11.2 datasheet ve güç payı', () => {
  const t = openLesson('l11-datasheet');
  t.not(3);
  t.set('resistor', { ratedPower: 1 });
  t.run(0.2);
  t.ok(3);
});

test('11.3 güç bütçesi', () => {
  const t = openLesson('l11-butce');
  near(t.ans(1), 85, 6, 'toplam');
  t.not(3);
  t.set('switch', { closed: false });
  t.run(0.2);
  t.ok(3);
});

test('11.4 pull-up', () => {
  const t = openLesson('l11-guvenilir');
  t.not(1);
  t.solve(1, 0.6);
  t.ok(1);
  t.set('button', { pressed: true });
  t.run(0.5);
  t.ok(2);
});

test('11.5 üretim', () => {
  const t = openLesson('l11-uretim');
  t.not(1);
  t.c.name = 'Gösterge v1';
  t.ok(1);
});
