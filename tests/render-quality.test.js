// Görüntü kalitesi ayarları
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY, QUALITY_KEYS, AUTO, AUTO_STEPS, AutoQuality, autoCap, defaultQuality, savedQuality, saveQuality, pixelRatioFor } from '../src/render-quality.js';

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

test('varsayılan: otomatik; üst sınır dokunmatikte dengeli, masaüstünde yüksek; seçim hatırlanır', () => {
  assert.equal(defaultQuality(fakeEnv(true)), 'balanced');
  assert.equal(defaultQuality(fakeEnv(false)), 'high');
  assert.equal(AUTO_STEPS[autoCap(fakeEnv(true))].q, 'balanced');
  assert.equal(AUTO_STEPS[autoCap(fakeEnv(false))].q, 'high');
  assert.equal(savedQuality(fakeEnv(false)), AUTO);
  assert.equal(savedQuality(fakeEnv(false, 'low')), 'low');
  assert.equal(savedQuality(fakeEnv(false, 'auto')), AUTO);
  assert.equal(savedQuality(fakeEnv(true, 'saçma')), AUTO);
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

test('piksel oranı kademe sınırına uyar; ışık sayısı kaliteyle azalır', () => {
  assert.equal(pixelRatioFor('balanced', 3, 1.25), 1.25);
  assert.equal(pixelRatioFor('balanced', 1, 1.25), 1);
  assert.ok(QUALITY.high.lights > QUALITY.balanced.lights && QUALITY.balanced.lights > QUALITY.low.lights);
  assert.equal(QUALITY.low.antialias, false);
  // kademeler gittikçe ucuzlar
  for (let i = 1; i < AUTO_STEPS.length; i++) assert.ok(AUTO_STEPS[i].pr <= AUTO_STEPS[i - 1].pr);
});

const run = (aq, ms, sec) => {
  const out = [];
  for (let t = 0; t < sec * 1000; t += ms) {
    const s = aq.sample(ms);
    if (s != null) out.push(s);
  }
  return out;
};

test('otomatik kalite: yavaş karede iner, hızlı karede (sınırı aşmadan) çıkar', () => {
  const aq = new AutoQuality({ cap: 1 });
  assert.equal(aq.step, 1);
  assert.deepEqual(run(aq, 16, 10), []); // 60 fps: zaten sınırda, çıkmaz
  assert.deepEqual(run(aq, 30, 1.5), []); // kısa takılma: inmez
  assert.deepEqual(run(aq, 30, 1), [2]); // toplam 2 sn'yi aşan yavaşlık: bir kademe iner
  assert.deepEqual(run(aq, 30, 2.5), [3]);
  assert.deepEqual(run(aq, 40, 5), []); // en alt kademede kalır
  // hızlanınca geri çıkar; inilen kademeye dönmek ek bekleme ister
  assert.deepEqual(run(aq, 10, 9), []);
  const up = run(aq, 10, 60);
  assert.ok(up.length >= 1 && up[0] === 2);
  assert.ok(up.every((s) => s >= 1));
});

test('otomatik kalite: duraklama boşlukları ölçülmez, salınım sınırlanır', () => {
  const aq = new AutoQuality({ cap: 0 });
  assert.equal(aq.sample(5000), null);
  assert.equal(aq.sample(0), null);
  assert.equal(aq.step, 0);
  // 2 dk boyunca "yükseklik yavaş, bir alt kademe hızlı" döngüsü: değişim sayısı az kalmalı
  let changes = 0;
  for (let t = 0; t < 120000; ) {
    const ms = aq.step === 0 ? 30 : 12;
    if (aq.sample(ms) != null) changes++;
    t += ms;
  }
  assert.ok(changes <= 8, `çok sık kademe değişimi: ${changes}`);
});

test('Android/iOS uygulaması otomatik kipte 1,25 piksel oranından başlar; yüksek dışı kademelerde geçirgenlik kapalı', () => {
  const env = { Capacitor: { isNativePlatform: () => true }, matchMedia: () => ({ matches: true }) };
  assert.equal(autoCap(env), 2);
  assert.equal(AUTO_STEPS[autoCap(env)].pr, 1.25);
  assert.equal(autoCap({ matchMedia: () => ({ matches: false }) }), 0);
  assert.equal(QUALITY.high.transmission, true);
  assert.equal(QUALITY.balanced.transmission, false);
  assert.ok(QUALITY.low.aniso <= QUALITY.balanced.aniso && QUALITY.balanced.aniso <= QUALITY.high.aniso);
});
