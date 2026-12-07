import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildLab, LAB_MARGIN } from '../src/ui/robot-lab.js';
import { setWorldTier } from '../src/models/real/textures.js';

const meshes = (g) => {
  let n = 0;
  g.traverse((o) => o.isMesh && n++);
  return n;
};

test('atölye pisti çevreler ve çizim çağrısı sınırlı', () => {
  const tr = { size: { w: 300, h: 200 } };
  for (const [tier, max] of [['high', 25], ['balanced', 25], ['low', 8]]) {
    const lab = buildLab(tr, { tier });
    const n = meshes(lab.group);
    assert.ok(n <= max, `${tier}: ${n} ağ`);
    assert.ok(n >= 3);
    const box = new THREE.Box3().setFromObject(lab.group);
    assert.ok(box.min.x <= -150 - LAB_MARGIN + 1 && box.max.x >= 150 + LAB_MARGIN - 1, 'oda pistten geniş (x)');
    assert.ok(box.min.z <= -100 - LAB_MARGIN + 1 && box.max.z >= 100 + LAB_MARGIN - 1, 'oda pistten geniş (z)');
    assert.ok(box.min.y < 0 && box.max.y > 200, 'zemin pistin altında, tavan yukarıda');
    lab.dispose();
  }
});

test('ev odası (robot süpürge) duvarları pistin hemen kenarında', () => {
  const lab = buildLab({ size: { w: 400, h: 300 } }, { tier: 'balanced', home: true });
  const box = new THREE.Box3().setFromObject(lab.group);
  assert.ok(box.max.x < 210 && box.max.x >= 200);
  assert.equal(lab.group.name, 'home-room');
  lab.dispose();
});

test('robot kol tezgâhı: zemin aşağıda, ayaklar var', () => {
  const lab = buildLab({ size: { w: 60, h: 50 } }, { tier: 'balanced', floorY: -90, desk: true });
  const box = new THREE.Box3().setFromObject(lab.group);
  assert.ok(Math.abs(box.min.y + 90) < 1);
  lab.dispose();
});

test('Pil tasarrufu kademesinde (dokusuz malzemeler) atölye çökmeden kurulur', () => {
  setWorldTier('low');
  try {
    for (const opts of [{}, { home: true }, { desk: true, floorY: -90 }]) {
      const lab = buildLab({ size: { w: 300, h: 200 } }, { tier: 'low', ...opts });
      assert.ok(meshes(lab.group) >= 3);
      lab.dispose();
    }
  } finally {
    setWorldTier('high');
  }
});
