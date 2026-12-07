// Stüdyo ortamı (ışık düzeni, önbellek) ve gölge kamerasının devreye oturtulması.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { KEY_DIR, STUDIO_LIGHTS, studioScene, envFor, disposeEnvs, fitShadow, STUDIO_TONE_GLSL, TONE_SLOT, installStudioTone, useStudioTone, studioTone } from '../src/render-env.js';

test('anahtar ışık önden-soldan ve yukarıdan gelir (gölgeler kameradan görünen yana düşer)', () => {
  assert.ok(Math.abs(KEY_DIR.length() - 1) < 1e-9);
  assert.ok(KEY_DIR.x < -0.3, 'soldan');
  assert.ok(KEY_DIR.z > 0.2, 'önden: kameraya bakan yüzler de ışık alır');
  const el = (Math.asin(KEY_DIR.y) * 180) / Math.PI;
  assert.ok(el > 40 && el < 56, `yükseklik açısı ${el.toFixed(1)}°`);
});

test('stüdyo düzeni: ana kutu anahtar yönünde, şeritler ince ve parlak', () => {
  const names = STUDIO_LIGHTS.map((l) => l.name);
  assert.equal(new Set(names).size, names.length, 'adlar tekil');
  for (const L of STUDIO_LIGHTS) {
    assert.ok(L.power > 0 && L.w > 0 && L.h > 0 && L.dist > 0, L.name);
    assert.equal(L.dir.length, 3);
  }
  const key = STUDIO_LIGHTS.find((l) => l.name === 'key');
  const kd = new THREE.Vector3(...key.dir).normalize();
  assert.ok(kd.dot(KEY_DIR) > 0.999, 'ana kutu yönlü ışıkla aynı yönde');
  // şeritler: küçük alan, yüksek parlaklık (keskin çizgi yansıma; aydınlatmaya katkısı az)
  const strips = STUDIO_LIGHTS.filter((l) => l.name.startsWith('strip'));
  assert.ok(strips.length >= 2);
  for (const s of strips) {
    assert.ok(Math.min(s.w, s.h) <= 0.6 && s.power > key.power, s.name);
    assert.ok(s.w * s.h * s.power < key.w * key.h * key.power * 0.5, 'şeridin toplam ışığı ana kutudan az');
  }
  // kameraya bakan yüzler için önde, zayıf ve büyük bir dolgu
  const fill = STUDIO_LIGHTS.find((l) => l.name === 'fill');
  assert.ok(fill.dir[2] > 0.5 && fill.power < key.power / 3);
});

test('stüdyo sahnesi: oda + zemin + her ışık için merkeze bakan ışıyan yüzey', () => {
  const s = studioScene();
  const by = (n) => s.children.find((o) => o.name === n);
  assert.ok(by('room') && by('floor'));
  assert.equal(s.children.length, STUDIO_LIGHTS.length + 2);
  s.updateMatrixWorld(true);
  const n = new THREE.Vector3();
  for (const L of STUDIO_LIGHTS) {
    const m = by(L.name);
    assert.ok(m, L.name);
    assert.ok(m.material.isMeshBasicMaterial, 'ışıksız (kendi ışıyan) yüzey');
    assert.ok(Math.abs(m.position.length() - L.dist) < 1e-6);
    // yüzey normali merkeze bakar
    m.getWorldDirection(n);
    assert.ok(n.dot(m.position.clone().normalize()) < -0.999, `${L.name} merkeze bakmalı`);
    // renk = renk × parlaklık (HDR: 1'in üstü kırpılmaz)
    const c = new THREE.Color(L.color).multiplyScalar(L.power);
    assert.ok(Math.abs(m.material.color.g - c.g) < 1e-6);
  }
  assert.ok(by('strip1').material.color.g > 4, 'şeritler HDR');
  // ışık kaynağı ve gölge yok: yalnız ışıyan yüzeyler
  s.traverse((o) => assert.ok(!o.isLight));
});

test('açık tema: aydınlık oda, ışıklar biraz kısık; düzen ve oda dışarıdan verilebilir', () => {
  const d = studioScene();
  const l = studioScene({ light: true });
  const wall = (s) => s.children.find((o) => o.name === 'room').material.color;
  assert.ok(wall(l).g > wall(d).g * 2);
  const key = (s) => s.children.find((o) => o.name === 'key').material.color.g;
  assert.ok(key(l) < key(d));
  const custom = studioScene({ lights: [{ name: 'x', dir: [0, 1, 0.2], dist: 5, w: 1, h: 1, color: 0xffffff, power: 3, roll: Math.PI / 2 }], room: { wall: [0.3, 0.3, 0.3], floor: [0.1, 0.1, 0.1] } });
  assert.equal(custom.children.length, 3);
  assert.ok(Math.abs(wall(custom).g - 0.3) < 1e-6);
});

test('ortam önbelleği: çizici ve anahtar başına bir kez pişirilir, pencere kapanınca bırakılır', () => {
  const r1 = {};
  const r2 = {};
  let built = 0;
  let disposed = 0;
  const build = () => {
    built++;
    return { texture: { id: built }, dispose: () => disposed++ };
  };
  const a = envFor(r1, 'studio-dark', build);
  assert.equal(envFor(r1, 'studio-dark', build), a, 'aynı doku');
  assert.equal(built, 1);
  const b = envFor(r1, 'studio-light', build);
  assert.notEqual(a, b);
  envFor(r2, 'studio-dark', build);
  assert.equal(built, 3, 'başka çizici kendi dokusunu pişirir');
  disposeEnvs(r1);
  assert.equal(disposed, 2);
  disposeEnvs(r1);
  assert.equal(disposed, 2, 'iki kez bırakma zararsız');
  disposeEnvs({});
  envFor(r1, 'studio-dark', build);
  assert.equal(built, 4, 'bırakıldıktan sonra yeniden pişirilir');
});

function sun(size = 2048) {
  const L = new THREE.DirectionalLight(0xffffff, 1);
  L.position.copy(KEY_DIR).multiplyScalar(36);
  L.shadow.mapSize.set(size, size);
  return L;
}

/** Kutunun köşeleri ve tepesinden zemine düşen gölge uçları gölge kamerasının içinde mi? (NDC en uç değeri) */
function worstNdc(L, box) {
  L.shadow.updateMatrices(L);
  const M = L.shadow.camera.projectionMatrix.clone().multiply(L.shadow.camera.matrixWorldInverse);
  let worst = 0;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    const q = p.clone().applyMatrix4(M);
    worst = Math.max(worst, Math.abs(q.x), Math.abs(q.y), Math.abs(q.z));
    const g = p.clone().addScaledVector(KEY_DIR, -p.y / KEY_DIR.y).applyMatrix4(M); // zemindeki gölgesi
    worst = Math.max(worst, Math.abs(g.x), Math.abs(g.y), Math.abs(g.z));
  }
  return worst;
}

test('gölge kamerası devreye oturur: kare, basamaklı, ışık yönü değişmez, gölgeler içeride', () => {
  const boxes = [
    new THREE.Box3(new THREE.Vector3(-12, 0, -6), new THREE.Vector3(14, 3.5, 8)),
    new THREE.Box3(new THREE.Vector3(-2, 0, -1), new THREE.Vector3(2, 1, 1)), // tek küçük parça
    new THREE.Box3(new THREE.Vector3(-38, -0.3, -27), new THREE.Vector3(39, 9, 27)), // masa dolusu, uzun parçalar
    new THREE.Box3(new THREE.Vector3(24, 0, 14), new THREE.Vector3(39, 8, 27)), // masanın köşesinde
    new THREE.Box3(new THREE.Vector3(-39, 0, 18), new THREE.Vector3(-30, 8, 27)), // ışığa en yakın köşe
  ];
  for (const box of boxes) {
    const L = sun();
    const { half, texel } = fitShadow(L, box, { dir: KEY_DIR });
    const c = L.shadow.camera;
    assert.equal(c.right - c.left, c.top - c.bottom, 'kare kesit');
    assert.ok(Math.abs(c.right - c.left - 2 * half) < 1e-9);
    assert.equal(half % 2, 0, 'kenar basamaklı');
    assert.ok(half >= 6 && half <= 64);
    assert.ok(Math.abs(texel - (2 * half) / 2048) < 1e-12);
    assert.ok(c.near > 0 && c.far > c.near);
    const d = L.position.clone().sub(L.target.position).normalize();
    assert.ok(d.dot(KEY_DIR) > 1 - 1e-9, 'ışık yönü korunur');
    const w = worstNdc(L, box);
    assert.ok(w <= 1.0001, `görüş hacmi dışına taşma: ${w.toFixed(3)}`);
  }
  // sabit ±40'lık eski kameraya göre tipik devrede en az 2 kat ince doku
  const L = sun();
  const { texel } = fitShadow(L, boxes[0], { dir: KEY_DIR });
  assert.ok(80 / 2048 / texel >= 2);
});

test('gölge dokusu dünyaya kilitli: parça sürüklenirken ızgara kaymaz, boş sahne güvenli', () => {
  const box = new THREE.Box3(new THREE.Vector3(-12, 0, -6), new THREE.Vector3(14, 3.5, 8));
  const L = sun();
  const { texel, half } = fitShadow(L, box, { dir: KEY_DIR });
  // ışık kamerasının eksenleri
  const r = new THREE.Vector3().crossVectors(L.shadow.camera.up, KEY_DIR).normalize();
  const u = new THREE.Vector3().crossVectors(KEY_DIR, r);
  const onGrid = (v) => Math.abs(v / texel - Math.round(v / texel)) < 1e-6;
  assert.ok(onGrid(L.position.dot(r)) && onGrid(L.position.dot(u)), 'merkez doku pikselinde');
  // çok küçük bir kayma: merkez aynı ızgara noktasında kalır ya da tam piksel adımıyla atlar
  for (const dx of [0.003, 0.011, 0.37, 1.234]) {
    const b2 = box.clone().translate(new THREE.Vector3(dx, 0, dx * 0.4));
    const L2 = sun();
    const f2 = fitShadow(L2, b2, { dir: KEY_DIR });
    assert.equal(f2.half, half, 'küçük kaymada boyut değişmez');
    assert.ok(onGrid(L2.position.dot(r)) && onGrid(L2.position.dot(u)), `kayma ${dx}`);
  }
  // harita büyüdükçe doku incelir
  const big = fitShadow(sun(4096), box, { dir: KEY_DIR });
  assert.ok(Math.abs(big.texel - texel / 2) < 1e-12);
  // boş sahne
  const E = sun();
  const e = fitShadow(E, new THREE.Box3(), { dir: KEY_DIR });
  assert.equal(e.half, 6);
  for (const v of [E.position.x, E.position.y, E.position.z, E.shadow.camera.near, E.shadow.camera.far]) assert.ok(Number.isFinite(v));
  // yön verilmezse ışığın kendi yönü kullanılır
  const N = sun();
  fitShadow(N, box);
  assert.ok(N.position.clone().sub(N.target.position).normalize().dot(KEY_DIR) > 1 - 1e-9);
});

test('stüdyo ton eğrisi: 0,8\'e kadar birebir, koyular ezilmez, parlaklar yumuşakça sıkışır', () => {
  // koyu renkler olduğu gibi geçer (Khronos Neutral burada 0,04\'e kadar pay düşer: siyah gövdeler ezilirdi)
  for (const c of [[0.008, 0.01, 0.037], [0.02, 0.02, 0.02], [0.3, 0.1, 0.05], [0.79, 0.4, 0.2]]) assert.deepEqual(studioTone(c), c);
  // eşikte süreklilik
  const a = studioTone([0.7999, 0.4, 0.2]);
  const b = studioTone([0.8001, 0.4, 0.2]);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-3);
  // tekdüze artar, 1\'i aşmaz
  let prev = 0;
  for (let v = 0.05; v < 60; v *= 1.3) {
    const [r, g, bl] = studioTone([v, v, v]);
    assert.ok(Math.abs(r - g) < 1e-12 && Math.abs(g - bl) < 1e-12, 'gri gri kalır');
    assert.ok(r > prev && r < 1, `v=${v}`);
    prev = r;
  }
  // çok parlak doygun renk beyaza yaklaşır ama sırası bozulmaz (LED kırmızısı turuncuya kaymaz)
  const red = studioTone([8, 0.4, 0.3]);
  assert.ok(red[0] > red[1] && red[1] > red[2]);
  assert.ok(red[1] > 0.2, 'parlakta beyaza yaklaşır');
  const mid = studioTone([0.6, 0.03, 0.02]);
  assert.deepEqual(mid, [0.6, 0.03, 0.02], 'eşiğin altında doygunluk korunur');
  // pozlama çarpanı
  assert.deepEqual(studioTone([0.2, 0.1, 0.05], 2), [0.4, 0.2, 0.1]);
  // JS karşılığı ile GLSL aynı sabitleri kullanır
  assert.match(STUDIO_TONE_GLSL, /StartCompression = 0\.8;/);
  assert.match(STUDIO_TONE_GLSL, /Desaturation = 0\.15;/);
  assert.match(STUDIO_TONE_GLSL, /^vec3 CustomToneMapping\( vec3 color \) \{/);
});

test('ton eğrisi three\'nin özel yuvasına bir kez yerleşir; yuva yoksa Neutral\'a düşülür', () => {
  const src = THREE.ShaderChunk.tonemapping_pars_fragment;
  assert.equal(src.split(TONE_SLOT).length - 1, 1, 'three sürümünde özel ton eşleme yuvası tam bir kez bulunmalı');
  // yuvası olmayan (değişmiş) bir three: yerleşmez, çizici Neutral\'da kalır
  const none = { tonemapping_pars_fragment: 'vec3 Baska( vec3 c ) { return c; }' };
  assert.equal(installStudioTone(none), false);
  assert.equal(none.tonemapping_pars_fragment, 'vec3 Baska( vec3 c ) { return c; }');
  // kopya üzerinde: yerleşir, ikinci çağrı değiştirmez
  const copy = { tonemapping_pars_fragment: src };
  assert.equal(installStudioTone(copy), true);
  assert.ok(copy.tonemapping_pars_fragment.includes(STUDIO_TONE_GLSL));
  assert.ok(!copy.tonemapping_pars_fragment.includes(TONE_SLOT));
  assert.equal(copy.tonemapping_pars_fragment.split('vec3 CustomToneMapping(').length - 1, 1, 'tek tanım');
  const once = copy.tonemapping_pars_fragment;
  assert.equal(installStudioTone(copy), true);
  assert.equal(copy.tonemapping_pars_fragment, once);
  // diğer eğriler (robot/drone ACES kullanır) yerinde durur
  assert.ok(copy.tonemapping_pars_fragment.includes('vec3 ACESFilmicToneMapping( vec3 color )'));
  // çiziciye uygulama
  const r = {};
  useStudioTone(r, 1.1);
  assert.equal(r.toneMapping, THREE.CustomToneMapping);
  assert.equal(r.toneMappingExposure, 1.1);
  assert.ok(THREE.ShaderChunk.tonemapping_pars_fragment.includes(STUDIO_TONE_GLSL));
});
