import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepMetrics, suggest, runManeuver, MANEUVERS } from '../src/drone/tune.js';
import { PRESETS } from '../src/drone/catalog.js';

test('PID tezgâhı: basamak metrikleri (ikinci derece sistem)', () => {
  // ζ = 0,3, ωn = 20 rad/s → aşım ≈ %37, salınımlı
  const z = 0.3;
  const wn = 20;
  const wd = wn * Math.sqrt(1 - z * z);
  const t = [];
  const y = [];
  for (let i = 0; i <= 800; i++) {
    const tt = i * 0.0025;
    t.push(tt);
    const s = tt - 0.1;
    y.push(s < 0 ? 0 : 1 - Math.exp(-z * wn * s) * (Math.cos(wd * s) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * s)));
  }
  const m = stepMetrics(t, y, 0.1, 0, 1);
  assert.ok(Math.abs(m.overshoot - 37.2) < 1.5, `aşım ${m.overshoot}`);
  assert.ok(m.rise > 0.04 && m.rise < 0.09);
  assert.ok(Math.abs(m.freq - wd / (2 * Math.PI)) < 0.5, `frekans ${m.freq}`);
  assert.ok(Math.abs(m.ssErr) < 1);
  assert.ok(suggest(m, 'rate').some((s) => /D'yi/.test(s.text)));
});

test('PID tezgâhı: varsayılan ayar iyi, bozuk ayar uyarı verir', () => {
  for (const k of Object.keys(MANEUVERS)) {
    const r = runManeuver(PRESETS.fs5, k);
    assert.ok(!r.crashed && r.metrics, k);
    assert.ok(r.metrics.overshoot < 20, `${k} aşım ${r.metrics.overshoot}`);
    assert.ok(r.t.length > 300 && r.motors[0].length === 4);
  }
  const bad = runManeuver(PRESETS.fs5, 'rate', { roll: { p: 110, d: 5 } });
  assert.ok(bad.metrics.overshoot > 40);
  assert.ok(bad.tips.some((s) => s.level !== 'ok' && /P'yi|D'yi/.test(s.text)));
  const good = runManeuver(PRESETS.fs5, 'roll');
  assert.equal(good.tips[0].level, 'ok');
  assert.match(good.csv.split('\n')[0], /^t,mode/);
});
