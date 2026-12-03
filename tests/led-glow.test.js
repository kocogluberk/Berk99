import { test } from 'node:test';
import assert from 'node:assert/strict';
import { perceived } from '../src/models/common.js';

test('LED algısal parlaklık: sönükken 0, tam akımda 1', () => {
  assert.equal(perceived(0), 0);
  assert.equal(perceived(0.001), 0);
  assert.ok(Math.abs(perceived(1) - 1) < 1e-9);
  assert.ok(Math.abs(perceived(1.6) - 1) < 1e-9);
});

test('LED algısal parlaklık: 1 mA bile açıkça yanar', () => {
  assert.ok(perceived(0.05) >= 0.55);
});

test('LED algısal parlaklık: tekdüze artar', () => {
  let prev = 0;
  for (let b = 0.004; b <= 1.2; b += 0.01) {
    const v = perceived(b);
    assert.ok(v >= prev);
    prev = v;
  }
});
