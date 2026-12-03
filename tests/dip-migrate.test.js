import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/presets.js';
import { Circuit, FILE_VERSION } from '../src/circuit.js';

const DIP = new Set(['ne555', 'lm358', 'hc00', 'hc08', 'hc32', 'hc86', 'hc04', 'hc74', 'hc595', 'cd4017', 'l293d', 'pc817', 'dipswitch', 'bargraph']);

test('dosya sürümü 3', () => assert.equal(FILE_VERSION, 3));

test('eski (0.6") DIP yerleşimli v2 dosyaları aynı breadboard şeritlerine taşınır', () => {
  let checked = 0;
  for (const p of PRESETS.filter((x) => typeof x.build === 'function')) {
    const c = p.build();
    const dips = c.components.filter((x) => DIP.has(x.type) && x.rot === 0);
    if (!dips.length) continue;
    const json = JSON.parse(JSON.stringify(c.toJSON()));
    // v2 düzeni: gövde merkezi 0,25 birim pin-1 tarafındaydı (bacaklar ±1,5)
    for (const comp of json.components) if (DIP.has(comp.type) && comp.rot === 0) comp.pos.z += 0.25;
    json.version = 2;
    const back = Circuit.fromJSON(json);
    for (const d of dips) assert.deepEqual(back.getComponent(d.id).pos, d.pos, `${p.name}: ${d.label}`);
    checked++;
  }
  assert.ok(checked >= 4, `kontrol edilen proje: ${checked}`);
});

test('v3 dosyaları ve sürümsüz şablonlar kaydırılmaz', () => {
  const c = PRESETS.filter((x) => typeof x.build === 'function').find((p) => p.build().components.some((x) => x.type === 'ne555')).build();
  const ic = c.components.find((x) => x.type === 'ne555');
  const json = JSON.parse(JSON.stringify(c.toJSON()));
  assert.deepEqual(Circuit.fromJSON(json).getComponent(ic.id).pos, ic.pos);
  delete json.version;
  assert.deepEqual(Circuit.fromJSON(json).getComponent(ic.id).pos, ic.pos);
});
