import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allParts, localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';

test('her parçanın teknik bilgi kartı var ve hatasız oluşuyor', () => {
  const missingPins = [];
  for (const def of allParts().filter((p) => !p.hidden)) {
    const ds = datasheetOf(def.type);
    assert.ok(ds, `${def.type}: bilgi kartı yok`);
    const c = { type: def.type, props: def.defaults(), label: def.prefix };
    const specs = typeof ds.specs === 'function' ? ds.specs(c) : ds.specs;
    assert.ok(Array.isArray(specs) && specs.length >= 1, `${def.type}: teknik değer yok`);
    for (const [k, v] of specs) assert.ok(k && v != null && !String(v).includes('undefined') && !String(v).includes('NaN'), `${def.type}: ${k} = ${v}`);
    assert.ok(ds.principle !== undefined, `${def.type}: prensip`);
    if (localTerminals(c).length && def.type !== 'note' && !ds.pins) missingPins.push(def.type);
  }
  assert.deepEqual(missingPins, []);
});

test('varyanta göre bilgi kartı değişir', () => {
  const ds = datasheetOf('npn');
  const a = ds.specs({ type: 'npn', props: { model: 'BC547' } });
  const b = ds.specs({ type: 'npn', props: { model: 'BD139' } });
  assert.notDeepEqual(a, b);
  assert.ok(b.some(([, v]) => String(v).includes('TO-126')));
});
