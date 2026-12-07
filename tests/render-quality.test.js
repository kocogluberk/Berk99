// Görüntü kalitesi ayarları
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  QUALITY,
  QUALITY_KEYS,
  AUTO,
  AUTO_STEPS,
  AutoQuality,
  RefreshMeter,
  expectedInterval,
  gpuClass,
  autoRange,
  autoStart,
  savedAutoStep,
  saveAutoStep,
  setLiveStep,
  liveStep,
  worldStep,
  defaultQuality,
  savedQuality,
  saveQuality,
  pixelRatioFor,
} from '../src/render-quality.js';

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

test('varsayılan: otomatik; seçim hatırlanır', () => {
  assert.equal(defaultQuality(fakeEnv(true)), 'balanced');
  assert.equal(defaultQuality(fakeEnv(false)), 'high');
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

test('piksel oranı basamak sınırına uyar; ışık sayısı kaliteyle azalır; basamaklar gittikçe ucuzlar', () => {
  assert.equal(pixelRatioFor('balanced', 3, 1.25), 1.25);
  assert.equal(pixelRatioFor('balanced', 1, 1.25), 1);
  assert.equal(pixelRatioFor('high', 3, 1.5), 1.5);
  assert.ok(QUALITY.high.lights > QUALITY.balanced.lights && QUALITY.balanced.lights > QUALITY.low.lights);
  assert.equal(QUALITY.low.antialias, false);
  assert.deepEqual(AUTO_STEPS.map((s) => s.q), ['high', 'high', 'balanced', 'balanced', 'low']);
  for (let i = 1; i < AUTO_STEPS.length; i++) {
    assert.ok(AUTO_STEPS[i].pr <= AUTO_STEPS[i - 1].pr);
    assert.ok(QUALITY_KEYS.indexOf(AUTO_STEPS[i].q) >= QUALITY_KEYS.indexOf(AUTO_STEPS[i - 1].q));
    assert.ok(AUTO_STEPS[i].pr <= QUALITY[AUTO_STEPS[i].q].pixelRatio);
  }
  assert.equal(QUALITY.high.transmission, true);
  assert.equal(QUALITY.balanced.transmission, false);
  assert.ok(QUALITY.low.aniso <= QUALITY.balanced.aniso && QUALITY.balanced.aniso <= QUALITY.high.aniso);
});

test('ekran kartı sınıfı addan çıkarılır', () => {
  const C = {
    strong: [
      'ANGLE (Qualcomm, Adreno (TM) 740, OpenGL ES 3.2)',
      'Adreno (TM) 650',
      'Adreno (TM) 830',
      'Mali-G78 MP14',
      'Mali-G710 MC10',
      'Mali-G615 MC6',
      'Immortalis-G720 MC12',
      'ANGLE (Samsung Xclipse 940) on Vulkan 1.3.279',
      'Apple GPU',
      'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)',
      'ANGLE (AMD, AMD Radeon RX 6600 Direct3D11 vs_5_0 ps_5_0, D3D11)',
    ],
    mid: ['Adreno (TM) 618', 'Adreno (TM) 610', 'Mali-G57 MC2', 'Mali-G76 MP10', 'Mali-G68 MC4', 'Samsung Xclipse 540', 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'PowerVR B-Series BXM-8-256', '', 'Bilinmeyen GPU'],
    weak: ['Adreno (TM) 506', 'Adreno (TM) 308', 'Mali-G52 MC2', 'Mali-G31', 'Mali-T830', 'Mali-400 MP', 'PowerVR Rogue GE8320', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'Microsoft Basic Render Driver'],
  };
  for (const [cls, names] of Object.entries(C)) for (const n of names) assert.equal(gpuClass(n), cls, n);
});

test('otomatik aralık: masaüstü en üstten; telefon/tablet ekran kartına göre, güçlü olan Yüksek kipe çıkabilir', () => {
  const touch = fakeEnv(true);
  const desk = fakeEnv(false);
  assert.deepEqual(autoRange(desk, 'NVIDIA GeForce RTX 3060'), { cap: 0, start: 0 });
  assert.deepEqual(autoRange(desk, 'Intel(R) UHD Graphics 620'), { cap: 0, start: 0 });
  assert.deepEqual(autoRange(desk, 'SwiftShader'), { cap: 0, start: 2 });
  assert.deepEqual(autoRange(touch, 'Adreno (TM) 740'), { cap: 0, start: 1 });
  assert.deepEqual(autoRange(touch, 'Mali-G57 MC2'), { cap: 1, start: 2 });
  assert.deepEqual(autoRange(touch, 'Mali-G52'), { cap: 2, start: 3 });
  // güçlü telefon Yüksek kipte, zayıf telefon Dengeli'de başlar; hiçbiri Pil tasarrufunda başlamaz
  assert.equal(AUTO_STEPS[autoRange(touch, 'Adreno (TM) 740').start].q, 'high');
  assert.equal(AUTO_STEPS[autoRange(touch, 'Mali-G52').start].q, 'balanced');
  // Capacitor uygulaması da aynı kurala uyar (eski sabit 1,25 sınırı yok)
  const native = { ...fakeEnv(true), Capacitor: { isNativePlatform: () => true } };
  assert.deepEqual(autoRange(native, 'Adreno (TM) 740'), { cap: 0, start: 1 });
});

test('oturan basamak ekran kartı başına hatırlanır', () => {
  const env = fakeEnv(true);
  const gpu = 'Adreno (TM) 740';
  assert.equal(savedAutoStep(gpu, env), null);
  assert.deepEqual(autoStart(env, gpu), { cap: 0, step: 1 });
  saveAutoStep(0, gpu, env);
  assert.equal(savedAutoStep(gpu, env), 0);
  assert.deepEqual(autoStart(env, gpu), { cap: 0, step: 0 });
  saveAutoStep(3, gpu, env);
  assert.deepEqual(autoStart(env, gpu), { cap: 0, step: 3 });
  // başka ekran kartı (başka cihaza taşınan kayıt): yok sayılır
  assert.equal(savedAutoStep('Mali-G52', env), null);
  // sınırın üstündeki kayıt sınıra çekilir
  saveAutoStep(0, 'Mali-G52', env);
  assert.deepEqual(autoStart(env, 'Mali-G52'), { cap: 2, step: 2 });
  // bozuk kayıt
  env.store.set('devre3b.quality.auto', '{bozuk');
  assert.equal(savedAutoStep(gpu, env), null);
  env.store.set('devre3b.quality.auto', JSON.stringify({ g: gpu, s: 99 }));
  assert.equal(savedAutoStep(gpu, env), null);
  // depolama yok
  assert.equal(savedAutoStep(gpu, {}), null);
  saveAutoStep(1, gpu, {});
});

test('robot/drone penceresi: sabit seçim ya da ana sahnenin o anki basamağı', () => {
  assert.deepEqual(worldStep(fakeEnv(true, 'low')), { q: 'low', pr: 1 });
  assert.deepEqual(worldStep(fakeEnv(true, 'high')), { q: 'high', pr: 2 });
  setLiveStep(1);
  assert.equal(liveStep(), 1);
  assert.deepEqual(worldStep(fakeEnv(true)), AUTO_STEPS[1]);
  setLiveStep(4);
  assert.equal(worldStep(fakeEnv(true)).q, 'low');
  // sabit seçim canlı basamaktan önce gelir
  assert.equal(worldStep(fakeEnv(true, 'balanced')).q, 'balanced');
  setLiveStep(null);
  assert.equal(liveStep(), null);
});

const run = (aq, ms, sec, expect, climb) => {
  const out = [];
  for (let t = 0; t < sec * 1000; t += ms) {
    const s = aq.sample(ms, expect, climb);
    if (s != null) out.push(s);
  }
  return out;
};

test('otomatik kalite: yavaş karede iner, hızlı karede (sınırı aşmadan) çıkar', () => {
  const aq = new AutoQuality({ cap: 2 });
  assert.equal(aq.step, 2);
  assert.deepEqual(run(aq, 16, 10), []); // 60 fps: zaten sınırda, çıkmaz
  assert.deepEqual(run(aq, 30, 1.5), []); // kısa takılma: inmez
  assert.deepEqual(run(aq, 30, 1), [3]); // toplam 2 sn'yi aşan yavaşlık: bir basamak iner
  assert.deepEqual(run(aq, 30, 2.5), [4]);
  assert.deepEqual(run(aq, 40, 5), []); // en alt basamakta kalır
  // hızlanınca geri çıkar; inilen basamağa dönmek ek bekleme ister
  assert.deepEqual(run(aq, 10, 9), []);
  const up = run(aq, 10, 60);
  assert.ok(up.length >= 1 && up[0] === 3);
  assert.ok(up.every((s) => s >= 2));
});

test('otomatik kalite: başlangıç basamağı aralığa çekilir', () => {
  assert.equal(new AutoQuality({ cap: 1, step: 0 }).step, 1);
  assert.equal(new AutoQuality({ cap: 0, step: 9 }).step, AUTO_STEPS.length - 1);
  assert.equal(new AutoQuality({ cap: 0, step: 1 }).step, 1);
  assert.equal(new AutoQuality(autoStart(fakeEnv(true), 'Adreno (TM) 740')).step, 1);
});

test('otomatik kalite: duraklama boşlukları ölçülmez, salınım sınırlanır', () => {
  const aq = new AutoQuality({ cap: 0 });
  assert.equal(aq.sample(5000), null);
  assert.equal(aq.sample(0), null);
  assert.equal(aq.step, 0);
  // 2 dk boyunca "yükseklik yavaş, bir alt basamak hızlı" döngüsü: değişim sayısı az kalmalı
  let changes = 0;
  for (let t = 0; t < 120000; ) {
    const ms = aq.step === 0 ? 30 : 12;
    if (aq.sample(ms) != null) changes++;
    t += ms;
  }
  assert.ok(changes <= 8, `çok sık basamak değişimi: ${changes}`);
});

test('beklenen kare aralığı ekranın yenileme hızına göre', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.05, `${a} ≠ ${b}`);
  near(expectedInterval(1000 / 60, 1000 / 60), 16.67);
  near(expectedInterval(1000 / 60, 1000 / 90), 22.22); // 90 Hz ekranda 60 sınırı: iki yenilemede bir
  near(expectedInterval(1000 / 60, 1000 / 120), 16.67);
  near(expectedInterval(1000 / 60, 1000 / 144), 20.83);
  near(expectedInterval(1000 / 60, 1000 / 75), 26.67);
  near(expectedInterval(1000 / 30, 1000 / 60), 33.33);
  near(expectedInterval(1000 / 30, 1000 / 90), 33.33);
  near(expectedInterval(1000 / 30, 1000 / 120), 33.33);
  near(expectedInterval(1000 / 60, 1000 / 30), 33.33); // 30 kareye sınırlı ekran
  // rAF zamanlaması titrese de 60 Hz ekranda kare atlanmış sayılmaz
  near(expectedInterval(1000 / 60, 15.4), 15.4);
});

const feed = (rm, dt, n, idle = false) => {
  for (let i = 0; i < n; i++) rm.tick((feed.t += dt), idle);
  return rm.period;
};
feed.t = 0;

test('yenileme ölçeri: 60 / 90 / 120 Hz ekranı tanır; yavaş GPU yavaş ekran sanılmaz', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.2, `${a} ≠ ${b}`);
  near(feed(new RefreshMeter(), 1000 / 60, 60), 16.67);
  near(feed(new RefreshMeter(), 1000 / 90, 60), 11.11);
  near(feed(new RefreshMeter(), 1000 / 120, 60), 8.33);
  // 60 Hz ekranda her kare 33 ms süren çizim: ekran yine 60 Hz sayılır (kareler "yavaş" görünür)
  const slowGpu = new RefreshMeter();
  near(feed(slowGpu, 33.3, 60), 16.67);
  assert.equal(slowGpu.slow, false);
  // boştayken de 33 ms: ekran gerçekten 30 kareye sınırlı (pil tasarrufu); kalite düşürülmez, yükseltilmez
  const capped = new RefreshMeter();
  near(feed(capped, 33.3, 60, true), 33.3);
  assert.equal(capped.slow, true);
  // boştayken yavaşlayıp çizerken 60 Hz'e çıkan ekran (LTPO): çizim sırasındaki hız geçerli
  const ltpo = new RefreshMeter();
  feed(ltpo, 33.3, 48, true);
  near(feed(ltpo, 1000 / 60, 60), 16.67);
  assert.equal(ltpo.slow, false);
  // titrek rAF (±2 ms): ortanca sabit kalır
  const jit = new RefreshMeter();
  for (let i = 0; i < 120; i++) jit.tick((feed.t += 1000 / 60 + (i % 2 ? 2 : -2)));
  assert.ok(expectedInterval(1000 / 60, jit.period) < 20);
  // duraklamadan sonra gelen uzun aralık ölçülmez
  const p = new RefreshMeter();
  feed(p, 1000 / 60, 48);
  p.tick((feed.t += 5000));
  near(p.period, 16.67);
});

/** scene.js _tick döngüsünün ölçüm kısmı: rAF her `period` ms'de gelir, çizim `cost` ms sürer */
function simulate({ period, budget = 1000 / 60, cost = 4, seconds = 30, aq }) {
  const rm = new RefreshMeter();
  const changes = [];
  let tickAt = -1e9;
  let lastRender = 0;
  let prev = false;
  let since = 0;
  let busyUntil = 0; // GPU bu ana kadar meşgul: rAF gecikir
  for (let t = 1000; t < 1000 + seconds * 1000; t += period) {
    const now = Math.max(t, Math.ceil(busyUntil / period) * period);
    t = now;
    const p = rm.tick(now, since >= 2);
    since++;
    if (now - tickAt < budget - 1.5) continue;
    tickAt = now;
    if (prev) {
      const s = aq.sample(now - lastRender, expectedInterval(budget, p), budget <= 1000 / 60 + 0.5 && !rm.slow);
      if (s != null) changes.push(s);
    }
    lastRender = now;
    prev = true;
    since = 0;
    busyUntil = now + (typeof cost === 'function' ? cost(aq.step) : cost);
  }
  return changes;
}

test('90 Hz ekranda (kareler 22 ms arayla gelir) otomatik kalite düşmez, yükselebilir', () => {
  const aq = new AutoQuality({ cap: 0, step: 2 });
  const ch = simulate({ period: 1000 / 90, aq, seconds: 40 });
  assert.ok(ch.length >= 1, 'hızlı cihaz yukarı çıkar');
  assert.ok(ch.every((s, i) => s < (i ? ch[i - 1] : 2)), `yalnız yukarı: ${ch}`);
  // aynı ekranda gerçekten yavaş çizim (her kare 30 ms): iner
  const slow = new AutoQuality({ cap: 0, step: 1 });
  const down = simulate({ period: 1000 / 90, aq: slow, cost: 30, seconds: 10 });
  assert.ok(down.length >= 1 && down[0] === 2, `yavaşta iner: ${down}`);
});

test('120 Hz ve 60 Hz ekranda hızlı cihaz düşmez; yavaş kademede iner, hızlı kademede kalır', () => {
  for (const hz of [60, 120, 144]) {
    const aq = new AutoQuality({ cap: 1, step: 1 });
    assert.deepEqual(simulate({ period: 1000 / hz, aq, seconds: 30 }), [], `${hz} Hz`);
  }
  // Yüksek kip 28 ms, Dengeli 9 ms süren cihaz: Dengeli'ye iner ve orada kalır (kısa sürede geri çıkmaz)
  const aq = new AutoQuality({ cap: 0, step: 0 });
  const ch = simulate({ period: 1000 / 60, aq, seconds: 25, cost: (step) => (step <= 1 ? 28 : 9) });
  assert.deepEqual(ch, [1, 2]);
});

test('bilerek 30 kareye sınırlanan kareler (dokunmatikte simülasyon sürerken) kaliteyi düşürmez', () => {
  for (const hz of [60, 90, 120]) {
    const aq = new AutoQuality({ cap: 0, step: 1 });
    assert.deepEqual(simulate({ period: 1000 / hz, budget: 1000 / 30, aq, seconds: 60 }), [], `${hz} Hz: sınırlı karede basamak değişmemeli`);
    assert.equal(aq.step, 1);
    assert.equal(aq.settled, true);
  }
  // sınırı da tutturamayan cihaz (her kare 45 ms): iner
  const aq = new AutoQuality({ cap: 0, step: 1 });
  const ch = simulate({ period: 1000 / 60, budget: 1000 / 30, aq, cost: 45, seconds: 10 });
  assert.ok(ch.length >= 1 && ch[0] === 2, `sınırı tutturamayınca iner: ${ch}`);
  // doğrudan: sınırlı kare ne iyi ne kötü
  const n = new AutoQuality({ cap: 0, step: 2 });
  assert.deepEqual(run(n, 33.3, 60, 33.3, false), []);
  assert.equal(n.good, 0);
});

test('30 kareye sınırlı ekranda (pil tasarrufu) kalite boşuna düşmez', () => {
  const aq = new AutoQuality({ cap: 0, step: 1 });
  // önce boşta ölçüm (ekran 30 Hz), sonra sürekli çizim
  const rm = new RefreshMeter();
  let t = 0;
  for (let i = 0; i < 40; i++) rm.tick((t += 33.3), true);
  assert.equal(rm.slow, true);
  const out = [];
  for (let i = 0; i < 600; i++) {
    const p = rm.tick((t += 33.3), false);
    const s = aq.sample(33.3, expectedInterval(1000 / 60, p), !rm.slow);
    if (s != null) out.push(s);
  }
  assert.deepEqual(out, []);
});

test('basamak bir süre değişmeyince "oturdu" sayılır; değişince sayaç sıfırlanır', () => {
  const aq = new AutoQuality({ cap: 0, step: 1, settle: 20 });
  run(aq, 20, 10);
  assert.equal(aq.settled, false);
  run(aq, 20, 11);
  assert.equal(aq.settled, true);
  assert.deepEqual(run(aq, 40, 3), [2]);
  assert.equal(aq.settled, false);
});
