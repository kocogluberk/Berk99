// Yüzey kütüphanesi: mikro dokular, sınıflar, sınıflandırma kuralı, gölgelendirici katmanı ve kademe.
import './helpers/canvas-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const S = await import('../src/models/real/surface.js');
const { pbr, M } = await import('../src/models/real/kit.js');
const { mat } = await import('../src/models/common.js');

test('mikro dokular döşenebilir, ortalama pürüz çarpanı 1', () => {
  for (const kind of S.MICRO_KINDS) {
    const f = S.generateMicro(kind, 64);
    let rm = 0;
    for (const v of f.r) rm += v;
    assert.ok(Math.abs(rm / f.r.length - 1) < 0.03, `${kind}: ortalama pürüz ${rm / f.r.length}`);
    // kenar dikişi: son sütun ile ilk sütun arasındaki fark, komşu sütun farklarından büyük değil
    let seam = 0;
    let inner = 0;
    for (let y = 0; y < 64; y++) {
      seam += Math.abs(f.h[y * 64 + 63] - f.h[y * 64]);
      inner += Math.abs(f.h[y * 64 + 31] - f.h[y * 64 + 32]);
    }
    assert.ok(seam <= inner * 3 + 0.5, `${kind}: dikiş ${seam} / iç ${inner}`);
    for (const v of f.c) assert.ok(v >= 0 && v <= 1);
  }
  assert.throws(() => S.generateMicro('yok'));
});

test('mip zinciri 1×1e iner; kaybolan kabartı pürüze eklenir', () => {
  const mips = S.microMips(S.generateMicro('grit', 64));
  assert.equal(mips.length, 7);
  assert.equal(mips.at(-1).width, 1);
  const meanB = (m) => {
    let s = 0;
    for (let i = 2; i < m.data.length; i += 4) s += m.data[i];
    return s / (m.data.length / 4);
  };
  assert.ok(meanB(mips.at(-1)) > meanB(mips[0]), 'küçük seviyede pürüz artmalı');
  // en küçük seviyede normal düz
  assert.ok(Math.abs(mips.at(-1).data[0] - 128) <= 2 && Math.abs(mips.at(-1).data[1] - 128) <= 2);
  // düz dokuda (leke) artış olmaz
  const sm = S.microMips(S.generateMicro('smudge', 32));
  assert.ok(Math.abs(meanB(sm.at(-1)) - meanB(sm[0])) < 3);
});

test('sınıflar: metaller tam metal, alanlar geçerli', () => {
  assert.ok(S.SURFACE_CLASSES.length >= 30);
  for (const [k, c] of Object.entries(S.SURFACES)) {
    assert.ok(c.metal === undefined || c.metal === 1, `${k}: yarım metal`);
    assert.ok(c.rough > 0 && c.rough <= 1, k);
    assert.ok(S.MICRO_KINDS.includes(c.micro), `${k}: doku ${c.micro}`);
    assert.ok(c.tile > 0, k);
    const m = S.surf(k);
    assert.ok(m.isSurfMaterial && m.isMeshStandardMaterial, k);
    assert.equal(m.metalness, c.metal ?? 0);
    assert.equal(!!m.isMeshPhysicalMaterial, !!(c.cc || c.tx), `${k}: fiziksel`);
    if (c.opacity) assert.ok(m.transparent);
  }
  assert.throws(() => S.surf('yok'));
});

test('önbellek kimliği, kendi örneği, kopya', () => {
  assert.equal(S.surf('tin'), S.surf('tin'));
  assert.notEqual(S.surf('abs', 0xff0000), S.surf('abs', 0x00ff00));
  assert.notEqual(S.surf('abs', 0xff0000, { rough: 0.3 }), S.surf('abs', 0xff0000));
  const own = S.surfOwn('tin');
  assert.notEqual(own, S.surfOwn('tin'));
  assert.ok(!own.userData.shared && S.surf('tin').userData.shared);
  const c = S.surf('fr4').clone();
  assert.ok(c.isSurfMaterial);
  assert.equal(c.surf.cls, 'fr4');
  assert.equal(c.surf.micro, 'weave');
  assert.notEqual(c.surf, S.surf('fr4').surf);
  assert.equal(c.type, 'MeshStandardMaterial');
});

test('sınıflandırma kuralı', () => {
  const cl = S.classify;
  assert.equal(cl({ color: 0xd9dce1, metal: 1, rough: 0.28 }), 'tin');
  assert.equal(cl({ color: 0xe8c66a, metal: 1, rough: 0.22 }), 'gold');
  assert.equal(cl({ color: 0xc8773c, metal: 1, rough: 0.32 }), 'copper');
  assert.equal(cl({ color: 0xc9a44a, metal: 1, rough: 0.35 }), 'brass');
  assert.equal(cl({ color: 0x9aa1a9, metal: 0.95, rough: 0.4 }), 'steel');
  assert.equal(cl({ color: 0x111111, metal: 1, rough: 0.5 }), 'anodized');
  assert.equal(cl({ color: 0x101012, rough: 0.9 }), 'rubber');
  assert.equal(cl({ color: 0xe8e4da, rough: 0.9 }), 'ceramic');
  assert.equal(cl({ color: 0x1b1c1f, rough: 0.62 }), 'epoxy');
  assert.equal(cl({ color: 0xff0000, rough: 0.2 }), 'absGloss');
  assert.equal(cl({ color: 0xff0000, rough: 0.5, clearcoat: 1 }), 'lacquer');
  assert.equal(cl({ color: 0xffffff, transmission: 0.9, rough: 0.1 }), 'ledClear');
  assert.equal(cl({ color: 0xffffff, opacity: 0.4 }), 'glass');
  assert.equal(cl({ color: 0x3355ff, rough: 0.6 }), 'abs');
  for (const a of [{ metal: 1 }, { rough: 0.1 }, {}, { transmission: 1 }]) assert.ok(S.SURFACES[cl(a)]);
});

test('eski yardımcılar kütüphaneye bağlı: pbr, M, mat', () => {
  for (const k of Object.keys(M)) assert.ok(M[k]().isSurfMaterial, k);
  assert.equal(M.tin(), S.surf('tin'));
  const p = pbr(0x224466, { rough: 0.5 });
  assert.ok(p.isSurfMaterial);
  assert.equal(p, pbr(0x224466, { rough: 0.5 }));
  assert.equal(p.roughness, 0.5);
  assert.equal(pbr(0x999999, { metal: 0.9 }).metalness, 1);
  assert.equal(pbr(0x999999, { metal: 0.15 }).metalness, 0);
  assert.equal(pbr(0x224466, { surf: 'rubber' }).surf.cls, 'rubber');
  assert.ok(pbr(0xffffff, { transmission: 0.8 }).isMeshPhysicalMaterial);
  const m = mat(0xc9ccd1, 0.9, 0.3);
  assert.ok(m.isSurfMaterial);
  assert.equal(m.metalness, 1);
  assert.equal(m, mat(0xc9ccd1, 0.9, 0.3));
  assert.equal(mat(0x333333, 0.1, 0.6, { surf: 'rubber' }).surf.cls, 'rubber');
  assert.equal(mat(0x333333, 0.1, 0.6, { emissive: 0x112233 }).emissive.getHex(), 0x112233);
});

test('gölgelendirici katmanı: ekleme noktaları gerçek three metninde tam bir kez', () => {
  for (const lib of ['standard', 'physical']) {
    const { vertexShader: v, fragmentShader: f } = THREE.ShaderLib[lib];
    for (const h of S.HOOKS.vertex) assert.equal(v.split(h).length - 1, 1, `${lib} köşe: ${h}`);
    for (const h of S.HOOKS.fragment) assert.equal(f.split(h).length - 1, 1, `${lib} parça: ${h}`);
    for (const tier of [0, 1, 2]) {
      const p = S.patchShader(v, f, tier);
      assert.ok(p.fragmentShader.includes(`#define SURF_TIER ${tier}`));
      assert.ok(p.vertexShader.includes('vSurfPos = position;'));
      assert.ok(p.fragmentShader.indexOf('surfAO = 1.0 -') < p.fragmentShader.indexOf('reflectedLight.indirectDiffuse *= surfAO'));
    }
  }
  assert.throws(() => S.patchShader('void main(){}', 'void main(){}'));
  // parça gölgelendiricide normalMatrix yalnız nesne uzayı normal haritasında tanımlı (katman o durumda yeniden tanımlamaz)
  const withNM = Object.entries(THREE.ShaderChunk).filter(([, c]) => /uniform mat3 normalMatrix/.test(c)).map(([k]) => k);
  assert.deepEqual(withNM, ['normalmap_pars_fragment']);
  assert.ok(/USE_NORMALMAP_OBJECTSPACE[\s\S]{0,40}uniform mat3 normalMatrix/.test(THREE.ShaderChunk.normalmap_pars_fragment));
});

test('kademe: program anahtarı ve yeniden derleme işareti', () => {
  S.setSurfaceTier('high');
  const m = S.surfOwn('epoxy');
  assert.equal(m.customProgramCacheKey(), 'surf2');
  const v0 = m.version;
  m.onBeforeRender();
  assert.equal(m.version, v0, 'kademe değişmeden yeniden derleme yok');
  S.setSurfaceTier('balanced');
  assert.equal(S.surfaceTier(), 'balanced');
  assert.equal(m.customProgramCacheKey(), 'surf1');
  m.onBeforeRender();
  assert.equal(m.version, v0 + 1);
  m.onBeforeRender();
  assert.equal(m.version, v0 + 1);
  S.setSurfaceTier('low');
  assert.equal(m.customProgramCacheKey(), 'surf0');
  S.setSurfaceTier('bilinmeyen');
  assert.equal(S.surfaceTier(), 'low');
  S.setSurfaceTier('high');
  // derleme: uniform'lar bağlanır, döşeme sıklığı mm'den birime çevrilir
  const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  m.onBeforeCompile(sh);
  assert.ok(sh.uniforms.surfTex.value.isDataTexture);
  assert.equal(sh.uniforms.surfTex.value.mipmaps.length, 8);
  assert.ok(Math.abs(sh.uniforms.surfP.value.x - 5.08 / S.SURFACES.epoxy.tile) < 1e-6);
  assert.equal(sh.uniforms.surfE.value.y, S.METAL_CAP);
});

test('three biçimli parametrelerle yüzey: surfStd / surfPhys; yazılar ve ekranlar ışıklı', async () => {
  const a = S.surfStd({ color: 0xd8dce2, metalness: 0.92, roughness: 0.28 });
  assert.ok(a.isSurfMaterial && a.metalness === 1 && a.surf.cls === 'tin');
  assert.notEqual(a, S.surfStd({ color: 0xd8dce2, metalness: 0.92, roughness: 0.28 }));
  assert.equal(S.surfStd({ color: 0x333333, metalness: 0.05, surf: 'esd' }).surf.cls, 'esd');
  assert.equal(S.surfStd({ color: 0x333333, metalness: 0.05 }).metalness, 0);
  const p = S.surfPhys({ color: 0xff0000, clearcoat: 0.4, surf: 'pvc' });
  assert.ok(p.isMeshPhysicalMaterial && p.clearcoat === 0.4);
  assert.equal(S.surfStd({ color: 0xffffff, transparent: true, opacity: 0.4 }).surf.cls, 'glass');
  const { printText, decal } = await import('../src/models/real/kit.js');
  const { screen, textPlane } = await import('../src/models/common.js');
  for (const m of [printText('ABC', 1, 0.5), decal(1, 1, () => {}), textPlane('x', 1, 1)]) {
    assert.ok(m.material.isMeshStandardMaterial, 'baskı ışıklı olmalı');
    assert.equal(m.material.surf.cls, 'ink');
    assert.ok(m.material.map);
  }
  const sc = screen(1, 0.5);
  assert.ok(sc.material.isMeshPhysicalMaterial && sc.material.emissiveMap && sc.material.clearcoat === 1);
  assert.equal(sc.material.surf.cls, 'screenGlass');
  assert.equal(typeof sc.userData.draw, 'function');
});

test('kart malzeme haritası: ped metal, serigrafi mat ve kabarık, maske parlak, delik çukur', () => {
  const W = 8;
  const H = 4;
  const px = new Uint8ClampedArray(W * H * 4);
  const fill = (x0, x1, [r, g, b]) => {
    for (let y = 0; y < H; y++) for (let x = x0; x < x1; x++) px.set([r, g, b, 255], (y * W + x) * 4);
  };
  fill(0, 2, [15, 107, 58]); // maske
  fill(2, 4, [212, 215, 220]); // ped
  fill(4, 6, [242, 242, 238]); // serigrafi
  fill(6, 8, [42, 42, 42]); // delik
  const f = S.pcbFields(px, W, H, { pads: ['#d4d7dc'], silk: '#f2f2ee' });
  assert.equal(f.width, 4);
  assert.equal(f.height, 2);
  const at = (x) => [...f.data.slice(x * 4, x * 4 + 3)].map((v) => v / 255);
  const [mask, pad, silk, hole] = [at(0), at(1), at(2), at(3)];
  assert.ok(pad[2] > 0.95 && mask[2] === 0 && silk[2] === 0 && hole[2] === 0, 'yalnız ped metal');
  assert.ok(silk[1] > 0.8 && pad[1] < mask[1] && hole[1] > 0.8, 'pürüz sırası');
  assert.ok(silk[0] > pad[0] && pad[0] > mask[0] && mask[0] > hole[0], 'yükseklik sırası');
  // tuval okunamazsa (tarayıcısız) malzeme olduğu gibi kalır
  const m = S.surfOwn('mask');
  assert.equal(S.applyPcbMaps(m, null), m);
  assert.equal(m.metalnessMap, null);
});

test('pahlı kutu: 44 üçgen, kapalı ağ, dış ölçü korunur', async () => {
  const { chamferBox, box } = await import('../src/models/common.js');
  const g = chamferBox(1, 0.5, 0.3, 0.03);
  assert.equal(g.index.count / 3, 44);
  assert.equal(g.attributes.position.count, 24);
  assert.ok(g.attributes.uv && g.attributes.normal);
  g.computeBoundingBox();
  assert.ok(Math.abs(g.boundingBox.max.x - 0.5) < 1e-6 && Math.abs(g.boundingBox.min.y + 0.25) < 1e-6);
  const edges = new Map();
  const ix = g.index.array;
  for (let i = 0; i < ix.length; i += 3) for (let k = 0; k < 3; k++) edges.set(`${ix[i + k]}>${ix[i + ((k + 1) % 3)]}`, 1);
  for (const k of edges.keys()) assert.ok(edges.has(k.split('>').reverse().join('>')), 'açık kenar');
  // çok küçük kutu ve çok malzemeli kutu düz kalır
  assert.equal(chamferBox(0.005, 0.005, 0.005).type, 'BoxGeometry');
  assert.equal(box(1, 1, 1, [S.surf('abs'), S.surf('tin')]).geometry.type, 'BoxGeometry');
  assert.equal(box(1, 1, 1, S.surf('abs')).geometry.index.count / 3, 44);
});
