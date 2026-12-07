import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Telemetry } from '../src/robot/telemetry.js';

test('robot telemetrisi: 10 s pencere, baştan alınca temizlenir, salınım frekansı ve CSV', () => {
  const T = new Telemetry(10);
  for (let i = 0; i <= 1500; i++) {
    const t = i * 0.01;
    T.push(t, 5, 3, 40, Math.sin(2 * Math.PI * 2 * t)); // 2 Hz salınım
  }
  assert.ok(T.rows[0].t >= 5 - 1e-9 && T.rows.at(-1).t === 15, 'yalnızca son 10 s tutulur');
  assert.ok(T.rows.length < 700, '~60 Hz üstü örnek atılır');
  const S = T.stats();
  assert.ok(Math.abs(S.freq - 2) < 0.15, `frekans ${S.freq}`);
  assert.ok(Math.abs(S.sRms - Math.SQRT1_2) < 0.05, `rms ${S.sRms}`);
  assert.equal(S.dV, 2);
  T.sensorLabel = 'çizgi konumu (−2…2)';
  const csv = T.csv().split('\n');
  assert.match(csv[0], /^t_s,sol_V,sag_V,hiz_cm_s,çizgi_konumu_2_2_?$/);
  assert.equal(csv.length, T.rows.length + 1);
  T.push(0.5, 0, 0, 0, null);
  assert.equal(T.rows.length, 1, 'zaman geri gidince tampon sıfırlanır');
  assert.equal(T.stats().freq, null);
});
