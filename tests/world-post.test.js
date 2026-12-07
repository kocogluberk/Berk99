import test from 'node:test';
import assert from 'node:assert/strict';
import { postFor, frameGuard, makePost } from '../src/ui/world-post.js';

test('son işleme yalnız Yüksek kipte açık', () => {
  assert.equal(postFor('high'), true);
  assert.equal(postFor('balanced'), false);
  assert.equal(postFor('low'), false);
});

test('Yüksek dışı kademede makePost doğrudan çizer', () => {
  let calls = 0;
  const renderer = { userData: { world: { tier: 'balanced' } }, render: () => calls++ };
  const p = makePost(renderer, {}, {});
  assert.equal(p.enabled, false);
  p.render();
  p.setSize(10, 10);
  p.dispose();
  assert.equal(calls, 1);
});

test('kare bütçesi aşılırsa önce AO, sonra bloom kapanır', () => {
  const g = frameGuard({ budget: 40, window: 5 });
  let t = 0;
  const run = (dt, n) => {
    let dropped = 0;
    for (let i = 0; i < n; i++) dropped += g.tick((t += dt)) ? 1 : 0;
    return dropped;
  };
  assert.equal(run(16, 20), 0);
  assert.equal(g.level, 0);
  assert.equal(run(60, 6), 1);
  assert.equal(g.level, 1);
  run(60, 6);
  assert.equal(g.level, 2);
  run(60, 20);
  assert.equal(g.level, 2, 'en fazla 2 düzey');
});

test('seyrek (isteğe bağlı) çizimler ölçülmez', () => {
  const g = frameGuard({ budget: 40, window: 5 });
  let t = 0;
  for (let i = 0; i < 30; i++) g.tick((t += 3000), 5);
  assert.equal(g.level, 0);
  // çok yavaş cihaz: kareler seyrek görünür ama her çizimin kendisi bütçeyi aşar
  for (let i = 0; i < 6; i++) g.tick((t += 700), 600);
  assert.equal(g.level, 1);
  g.reset();
  // isteğe bağlı çizim: uzun bekleme + hızlı kare çiftleri ortancayı bozmaz
  for (let i = 0; i < 20; i++) {
    g.tick((t += 1200), 3);
    g.tick((t += 16), 3);
    g.tick((t += 16), 3);
  }
  assert.equal(g.level, 0);
  assert.equal(g.level, 0);
});

test('alan derinliği varken üç düzey: önce DOF, sonra AO, sonra bloom', () => {
  const g = frameGuard({ budget: 40, window: 5, levels: 3 });
  let t = 0;
  for (let k = 1; k <= 3; k++) {
    for (let i = 0; i < 6; i++) g.tick((t += 60));
    assert.equal(g.level, k);
  }
  for (let i = 0; i < 20; i++) g.tick((t += 60));
  assert.equal(g.level, 3);
});
