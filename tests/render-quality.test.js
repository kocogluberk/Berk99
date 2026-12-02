// Görüntü kalitesi ayarları
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY, QUALITY_KEYS, defaultQuality, savedQuality, saveQuality, pixelRatioFor } from '../src/render-quality.js';

const fakeEnv = (coarse, stored) => {
  const store = new Map(stored ? [['devre3b.quality', stored]] : []);
  return { matchMedia: () => ({ matches: coarse }), localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, store };
};

test('üç seviye, artan maliyet', () => {
  assert.deepEqual(QUALITY_KEYS, ['high', 'balanced', 'low']);
  assert.ok(QUALITY.high.pixelRatio >= QUALITY.balanced.pixelRatio && QUALITY.balanced.pixelRatio >= QUALITY.low.pixelRatio);
  assert.equal(QUALITY.low.shadows, false);
  assert.equal(QUALITY.low.environment, false);
  assert.ok(QUALITY.high.shadowSize > QUALITY.balanced.shadowSize);
});

test('varsayılan: dokunmatikte dengeli, masaüstünde yüksek; seçim hatırlanır', () => {
  assert.equal(defaultQuality(fakeEnv(true)), 'balanced');
  assert.equal(defaultQuality(fakeEnv(false)), 'high');
  assert.equal(savedQuality(fakeEnv(false, 'low')), 'low');
  assert.equal(savedQuality(fakeEnv(true, 'saçma')), 'balanced');
  const env = fakeEnv(false);
  saveQuality('balanced', env);
  assert.equal(savedQuality(env), 'balanced');
});

test('piksel oranı cihazı aşmaz', () => {
  assert.equal(pixelRatioFor('high', 3), 2);
  assert.equal(pixelRatioFor('balanced', 3), 1.5);
  assert.equal(pixelRatioFor('high', 1), 1);
  assert.equal(pixelRatioFor('low', 2.6), 1);
});
