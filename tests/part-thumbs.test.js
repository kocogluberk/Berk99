// Parça küçük resimleri önceden üretilmiş dosyalardır; eski sürümlerin yerel depodaki resimleri temizlenir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partThumb, purgeOldThumbs } from '../src/ui/part-thumbs.js';

test('küçük resim adresi: bilinen parça dosyayı, bilinmeyen null verir', async () => {
  assert.match(await partThumb('resistor'), /assets\/menu\/part-resistor\.webp$/);
  assert.equal(await partThumb('nosuchpart'), null);
  assert.equal(await partThumb('junction'), null);
});

test('eski küçük resim kayıtları silinir, öteki kayıtlar kalır', () => {
  const m = new Map([['devre3b.thumb.v8.led', 'x'], ['devre3b.projects', 'p'], ['devre3b.thumb.v7.led', 'y'], ['devre3b.theme', 'dark']]);
  purgeOldThumbs({ get length() { return m.size; }, key: (i) => [...m.keys()][i], removeItem: (k) => m.delete(k) });
  assert.deepEqual([...m.keys()], ['devre3b.projects', 'devre3b.theme']);
});
