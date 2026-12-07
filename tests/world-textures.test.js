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
  assert.equal(tierOpts('balanced').env, false);
  setWorldTier('high');
});

test('boxUV: dünya ölçekli UV (aynı doku büyük ve küçük kutuda aynı yoğunlukta)', () => {
  const g = boxUV(new THREE.BoxGeometry(40, 10, 2), 20);
  const uv = g.attributes.uv;
  let max = 0;
  for (let i = 0; i < uv.count; i++) max = Math.max(max, Math.abs(uv.getX(i)), Math.abs(uv.getY(i)));
  assert.ok(Math.abs(max - 1) < 1e-6); // 40 cm / 20 cm tekrar → ±1
});

test('doku boyutu kademeye göre: Yüksek kipte iki kat (en çok 512)', async () => {
  const T = await import('../src/models/real/textures.js');
  assert.equal(T.texSize('carbon', 'high'), 512);
  assert.equal(T.texSize('carbon', 'balanced'), 256);
  assert.equal(T.texSize('anodized', 'high'), 256);
  assert.equal(T.texSize('anodized', 'low'), 128);
});

test('yıpranma katmanı sınırlı ve döşenebilir', async () => {
  const T = await import('../src/models/real/textures.js');
  for (const type of ['scratch', 'smudge', 'dust']) {
    const N = 64;
    const w = T.wearField(type, N);
    for (let i = 0; i < N * N; i++) {
      assert.ok(w.r[i] >= 0.5 && w.r[i] <= 1.5, `${type} pürüz çarpanı ${w.r[i]}`);
      assert.ok(w.c[i] >= 0 && w.c[i] <= 0.1);
    }
  }
  const f = T.generate('brushed', 32);
  const before = Float32Array.from(f.r);
  T.applyWear(f, 'scratch');
  assert.ok(f.r.every((v, i) => v >= before[i] - 1e-6 && v <= 1), 'çizik pürüzü yalnız artırır, 1 ile sınırlı');
  assert.ok(Object.keys(T.WEAR).every((k) => T.TEXTURE_KINDS.includes(k)));
});

test('düz (dokusuz) dünya yüzeyleri yüzey sınıfı alır; birim sahneye göre', async () => {
  const { wmat, setWorldUnit, setWorldTier } = await import('../src/models/real/textures.js');
  setWorldTier('high');
  setWorldUnit(10);
  const a = wmat(null, 0xd9dce1, { metal: 1, rough: 0.2 });
  assert.equal(a.isSurfMaterial, true);
  assert.equal(a.metalness, 1);
  assert.equal(a.surf.unit, 10);
  assert.equal(a.surf.env, 1);
  assert.equal(wmat(null, 0xd9dce1, { metal: 1, rough: 0.2 }), a);
  // hafif saydam renkli plastik cam sınıfına düşmez (pervane rengi solmasın)
  const prop = wmat(null, 0xff6a3d, { rough: 0.18, opacity: 0.8, clearcoat: 1 });
  assert.notEqual(prop.surf.cls, 'glass');
  assert.equal(prop.transparent, true);
  setWorldUnit(1000);
  const b = wmat(null, 0xd9dce1, { metal: 1, rough: 0.2 });
  assert.notEqual(b, a);
  assert.equal(b.surf.unit, 1000);
  setWorldUnit(10);
});

test('atölye ışık düzeni ve gök sahnesi', async () => {
  const { WORKSHOP_LIGHTS, skyScene } = await import('../src/ui/world-render.js');
  assert.ok(WORKSHOP_LIGHTS.find((l) => l.name === 'window').dir[0] < 0); // pencere güneşle aynı tarafta (−x)
  const s = skyScene();
  const sky = s.children.find((c) => c.isSky);
  assert.ok(sky);
  assert.doesNotMatch(sky.material.fragmentShader, /\* sundisk;/); // güneş diski yansımaya pişirilmez
});
