// Robot dünyası / drone atölyesi prosedürel dokuları ve kalite kademesi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { generate, heightToNormal, packColor, TEXTURE_KINDS, mapsForTier, setWorldTier, wmat, boxUV, vnoise, fbm, _resetTextureCache } from '../src/models/real/textures.js';
import { tierOpts } from '../src/ui/world-render.js';
import * as THREE from 'three';

test('dokular: her tür üretilir, değerler sınırlı ve kenarlarda döşenebilir', () => {
  assert.ok(TEXTURE_KINDS.length >= 14);
  for (const k of TEXTURE_KINDS) {
    const N = 64;
    const f = generate(k, N);
    assert.equal(f.h.length, N * N, k);
    assert.equal(f.c.length, N * N * 3, k);
    for (const x of f.r) assert.ok(x >= 0 && x <= 1.0001, `${k} pürüz ${x}`);
    let mc = 0;
    for (const x of f.c) mc += x;
    mc /= f.c.length;
    assert.ok(mc > 0.4 && mc < 1.05, `${k} renk ortalaması ${mc}`);
  }
  // gürültü periyodik: u=0 ile u=1 aynı
  for (const v of [0, 0.3, 0.77]) {
    assert.ok(Math.abs(vnoise(0, v, 8, 3) - vnoise(1, v, 8, 3)) < 1e-9);
    assert.ok(Math.abs(fbm(v, 0, 4, 3, 1) - fbm(v, 1, 4, 3, 1)) < 1e-9);
  }
});

test('heightToNormal: birim vektörler, düz alanda +Z', () => {
  const N = 16;
  const flat = new Float32Array(N * N).fill(0.5);
  const n = heightToNormal(flat, N, 3);
  assert.equal(n.length, N * N * 4);
  for (let i = 0; i < N * N; i++) {
    assert.equal(n[i * 4], 128);
    assert.equal(n[i * 4 + 1], 128);
    assert.equal(n[i * 4 + 2], 255);
  }
  const h = generate('tread', N).h;
  const m = heightToNormal(h, N, 3);
  for (let i = 0; i < N * N; i++) {
    const x = m[i * 4] / 127.5 - 1;
    const y = m[i * 4 + 1] / 127.5 - 1;
    const z = m[i * 4 + 2] / 127.5 - 1;
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 0.03);
    assert.ok(z > 0);
  }
});

test('packColor: renk tonu çarpılır, sRGB baytları', () => {
  const c = new Float32Array([1, 1, 1]);
  assert.deepEqual([...packColor(c, 1, 0xff0000)], [255, 0, 0, 255]);
  assert.deepEqual([...packColor(c, 1)], [255, 255, 255, 255]);
});

test('kalite kademesi: low dokusuz, balanced yalnız renk, high + pürüz + normal', () => {
  assert.deepEqual(mapsForTier('low'), { color: false, rough: false, normal: false });
  assert.deepEqual(mapsForTier('balanced'), { color: true, rough: false, normal: false });
  assert.deepEqual(mapsForTier('high'), { color: true, rough: true, normal: true });
  _resetTextureCache();
  setWorldTier('low');
  const a = wmat('wood', 0x996633, { rough: 0.5 });
  assert.equal(a.map, null);
  assert.equal(a.normalMap, null);
  setWorldTier('balanced');
  const b = wmat('wood', 0x996633, { rough: 0.5 });
  assert.ok(b.map);
  assert.equal(b.roughnessMap, null);
  assert.equal(b.normalMap, null);
  setWorldTier('high');
  const c = wmat('wood', 0x996633, { rough: 0.5 });
  assert.ok(c.map && c.roughnessMap && c.normalMap);
  // önbellek: aynı istek aynı malzeme; parlatma (clearcoat) yalnız high'da fiziksel
  assert.equal(wmat('wood', 0x996633, { rough: 0.5 }), c);
  assert.ok(wmat(null, 0x123456, { clearcoat: 1 }).isMeshPhysicalMaterial);
  setWorldTier('balanced');
  assert.ok(!wmat(null, 0x123456, { clearcoat: 1 }).isMeshPhysicalMaterial);
  assert.equal(tierOpts('low').env, false);
  assert.equal(tierOpts('high').env, true);
  setWorldTier('high');
});

test('boxUV: dünya ölçekli UV (aynı doku büyük ve küçük kutuda aynı yoğunlukta)', () => {
  const g = boxUV(new THREE.BoxGeometry(40, 10, 2), 20);
  const uv = g.attributes.uv;
  let max = 0;
  for (let i = 0; i < uv.count; i++) max = Math.max(max, Math.abs(uv.getX(i)), Math.abs(uv.getY(i)));
  assert.ok(Math.abs(max - 1) < 1e-6); // 40 cm / 20 cm tekrar → ±1
});
