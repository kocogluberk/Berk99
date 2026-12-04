// Küçük resim kuyruğu: bir çizim başarısız olsa bile sonraki istekler beklemede kalmamalı.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { partThumb } from '../src/ui/part-thumbs.js';

const within = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('kuyruk takıldı')), ms))]);

test('çizilemeyen küçük resimler null döner ve kuyruk ilerler', async () => {
  // düğüm ortamında WebGL yok: her çizim başarısız olur
  const a = await within(partThumb('resistor'), 2000);
  const b = await within(partThumb('nosuchpart'), 2000);
  const c = await within(partThumb('led'), 2000);
  assert.equal(a, null);
  assert.equal(b, null);
  assert.equal(c, null);
  // önbellekteki sonuç hemen döner
  assert.equal(await within(partThumb('resistor'), 50), null);
});
