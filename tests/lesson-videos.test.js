// Videolu anlatımlar: her video gerçek bir derse bağlı, sahneler eksiksiz, süreler makul.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIDEOS } from '../src/lessons/videos/index.js';
import { LESSONS } from '../src/lessons/index.js';
import { totalDuration, locate, along, fmtTime } from '../src/ui/lesson-video.js';

test('her video bir derse bağlı ve sahneleri eksiksiz', () => {
  assert.ok(Object.keys(VIDEOS).length >= 5);
  for (const [id, v] of Object.entries(VIDEOS)) {
    assert.ok(LESSONS.some((l) => l.id === id), `ders yok: ${id}`);
    assert.ok(v.scenes.length >= 4, `${id} sahne sayısı`);
    for (const s of v.scenes) {
      assert.ok(s.d > 2 && s.d < 30, `${id} sahne süresi ${s.d}`);
      assert.ok(typeof s.cap === 'string' && s.cap.length > 5, `${id} altyazı`);
      assert.equal(typeof s.build, 'function');
      assert.equal(typeof s.draw, 'function');
      assert.ok(!/<(?!\/?b>)/.test(s.cap), `${id} altyazıda yalnızca <b> olmalı: ${s.cap}`);
    }
    const T = totalDuration(v.scenes);
    assert.ok(T >= 40 && T <= 120, `${id} toplam süre ${T}`);
  }
});

test('zaman konumu, yol ve süre biçimi', () => {
  const sc = [{ d: 5 }, { d: 10 }, { d: 3 }];
  assert.deepEqual(locate(sc, 0), { i: 0, t: 0, start: 0 });
  assert.equal(locate(sc, 7).i, 1);
  assert.equal(locate(sc, 7).t, 2);
  assert.equal(locate(sc, 99).i, 2);
  assert.deepEqual(along([[0, 0], [10, 0], [10, 10], [0, 10]], 0.25), [10, 0]);
  assert.equal(fmtTime(76.4), '1:16');
});
