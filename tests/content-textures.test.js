// HD doku paketi: içerik paketi yokken sessiz düşüş, üreticinin (scripts/content/textures.py) index biçimi.
import './helpers/canvas-stub.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hdTexture, hdAllowed, releaseHD, applyHD, restoreProcedural, _resetHD } from '../src/content/textures.js';
import { _resetContentCache } from '../src/content/index.js';
import { FLOORS, FLOOR_SIZE } from '../src/ui/room-props.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function withFetch(fn, impl) {
  const old = globalThis.fetch;
  globalThis.fetch = impl;
  _resetContentCache();
  _resetHD();
  return Promise.resolve(fn()).finally(() => {
    globalThis.fetch = old;
    _resetContentCache();
    _resetHD();
  });
}

test('paket yokken hdTexture null döner (fetch hatası ve 404)', async () => {
  await withFetch(async () => assert.equal(await hdTexture('floor', 'oak'), null), () => Promise.reject(new TypeError('yok')));
  await withFetch(async () => assert.equal(await hdTexture('floor', 'oak', { owner: 'x' }), null), async () => ({ ok: false, json: async () => ({}) }));
  releaseHD('x');
});

test('manifest var ama malzeme yoksa null (resim yüklenmeye çalışılmaz)', async () => {
  const manifest = { format: 1, texture: { floor: { oak: { albedo: 'textures/floor/oak/albedo.jpg' } } } };
  await withFetch(
    async () => {
      assert.equal(await hdTexture('floor', 'walnut'), null);
      assert.equal(await hdTexture('wall', 'plaster'), null);
      assert.equal(await hdTexture('floor', 'oak'), null, 'normal/rough eksik kayıt kullanılmaz');
    },
    async () => ({ ok: true, json: async () => manifest }),
  );
});

test('telefon / düşük kademe / tarayıcısız ortamda HD kapalı', () => {
  assert.equal(hdAllowed('high', {}), false); // document yok
  const env = { document: {}, matchMedia: () => ({ matches: true }), navigator: { userAgent: 'x' } };
  assert.equal(hdAllowed('high', env), false); // kaba işaretçi
  const desk = { document: {}, matchMedia: () => ({ matches: false }), navigator: { userAgent: 'Mozilla/5.0 (Windows NT 10.0)' } };
  assert.equal(hdAllowed('high', desk), true);
  assert.equal(hdAllowed('balanced', desk), false);
  assert.equal(hdAllowed('low', desk), false);
  assert.equal(hdAllowed('high', { ...desk, navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14)' } }), false);
});

test('applyHD / restoreProcedural malzemeyi geri döndürür', async () => {
  const THREE = await import('three');
  const proc = new THREE.Texture();
  const m = new THREE.MeshStandardMaterial({ color: 0x123456, map: proc, roughness: 0.4 });
  const set = { map: new THREE.Texture(), normalMap: new THREE.Texture(), roughnessMap: new THREE.Texture(), aoMap: null, tile_m: 2 };
  applyHD(m, set, { color: 0xe8e1d6, rough: 1 });
  assert.equal(m.map, set.map);
  assert.equal(m.roughness, 1);
  assert.equal(m.color.getHex(), 0xe8e1d6);
  restoreProcedural(m);
  assert.equal(m.map, proc);
  assert.equal(m.normalMap, null);
  assert.equal(m.roughness, 0.4);
  assert.equal(m.color.getHex(), 0x123456);
});

test('paket yokken drone dünyası ve tesisat zemin malzemeleri hatasız kurulur', async () => {
  await withFetch(async () => {
    const { setWorldTier } = await import('../src/models/real/textures.js');
    setWorldTier('high');
    const { buildFlyWorld } = await import('../src/ui/drone-scene.js');
    const w = buildFlyWorld([], [{ X: 0, Y: 0, r: 1, kind: 'home' }]);
    assert.ok(w.group.children.length > 0);
    await new Promise((r) => setTimeout(r, 20)); // bekleyen HD istekleri sessizce null'a düşer
    for (const k of Object.keys(FLOORS)) assert.ok(FLOORS[k]().isMaterial, k);
  }, () => Promise.reject(new TypeError('yok')));
});

test('textures.py: index biçimi, bütün zemin anahtarları, artımlı üretim, dikişsizlik', { timeout: 180000 }, () => {
  const tmp = mkdtempSync(join(tmpdir(), 'hdtex-'));
  const out = join(tmp, 'textures');
  const py = join(ROOT, 'scripts/content/textures.py');
  try {
    const run = (...a) => execFileSync('python3', ['-I', py, '--out', out, '--size', '64', '--jobs', '1', ...a], { encoding: 'utf8' });
    run('--only', 'floor', '--only', 'wall', '--only', 'bench/table', '--only', 'world/grass');
    const idx = JSON.parse(readFileSync(join(out, 'index.json'), 'utf8'));
    // tesisat zeminlerinin her biri birebir
    assert.deepEqual(Object.keys(idx.floor).sort(), Object.keys(FLOOR_SIZE).sort());
    for (const [k, e] of Object.entries(idx.floor)) assert.equal(e.tile_m, FLOOR_SIZE[k], `${k} tile_m = FLOOR_SIZE`);
    assert.ok(idx.wall.plaster && idx.wall.tile);
    assert.ok(idx.bench.table_dark && idx.bench.table_light, 'masa: tema başına albedo');
    assert.equal(idx.bench.table_dark.normal, idx.bench.table_light.normal, 'ortak normal');
    for (const g of Object.values(idx))
      for (const [n, e] of Object.entries(g)) {
        assert.equal(e.size, 64, n);
        assert.ok(e.tile_m > 0 && Number.isInteger(e.ver), n);
        for (const k of ['albedo', 'normal', 'rough', 'ao']) {
          if (k === 'ao' && !e.ao) continue;
          assert.match(e[k], /^textures\/[a-z]+\/[a-z_]+\/[a-z]+\.jpg$/, `${n}.${k}: content/ köküne göre yol`);
          const f = join(tmp, e[k]);
          assert.ok(existsSync(f) && statSync(f).size > 100, f);
          const b = readFileSync(f);
          assert.equal(b[0], 0xff);
          assert.equal(b[1], 0xd8, 'JPEG');
        }
      }
    // artımlı: ikinci çalıştırmada üretilecek yok
    assert.match(run('--only', 'floor'), /, 0 üretilecek/);
    // dikişsiz: sarmalı kenar farkı iç komşu sütun farkından belirgin büyük değil
    const seam = execFileSync(
      'python3',
      [
        '-I',
        '-c',
        `import sys,json,numpy as np
from PIL import Image
r=[]
for p in sys.argv[1:]:
    a=np.asarray(Image.open(p).convert('L'),float)
    inner=np.mean(np.abs(np.diff(a,axis=1)))+np.mean(np.abs(np.diff(a,axis=0)))
    edge=np.mean(np.abs(a[:,0]-a[:,-1]))+np.mean(np.abs(a[0,:]-a[-1,:]))
    r.append(edge/max(inner,1e-6))
print(json.dumps(r))`,
        ...['floor/oak', 'floor/marble', 'floor/concrete', 'wall/plaster', 'world/grass'].map((k) => join(out, k, 'albedo.jpg')),
      ],
      { encoding: 'utf8' },
    );
    for (const r of JSON.parse(seam)) assert.ok(r < 1.6, `kenar/iç oranı ${r}`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
