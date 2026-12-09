import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { allParts } from '../src/parts/index.js';
import { checkSheet } from './sheet-rules.js';

test('her parçanın ayrıntılı teknik bilgi kartı eksiksiz', () => {
  const problems = [];
  for (const def of allParts().filter((p) => !p.hidden)) {
    const p = checkSheet(def.type);
    if (p.length) problems.push(`${def.type}: ${p.join('; ')}`);
  }
  assert.deepEqual(problems, []);
});

test('ayrıntılı kartlar tek dosyada tanımlı ve var olan parçalara ait', async () => {
  const dir = new URL('../src/parts/sheets/', import.meta.url);
  const types = new Set(allParts().map((p) => p.type));
  const seen = new Map();
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'index.js')) {
    const { MORE } = await import(new URL(f, dir));
    for (const k of Object.keys(MORE)) {
      assert.ok(types.has(k), `${f}: bilinmeyen parça ${k}`);
      assert.ok(!seen.has(k), `${k}: hem ${seen.get(k)} hem ${f}`);
      seen.set(k, f);
    }
  }
  assert.ok(readFileSync(new URL('index.js', dir), 'utf8').includes('moreOf'));
});
