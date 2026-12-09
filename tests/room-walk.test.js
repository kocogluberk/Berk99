import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freeAt, stepWalk, startSpot, startYaw, moveVector, walkBlockers, BODY_R } from '../src/ui/room-walk.js';
import { makeShape, presetPoints } from '../src/ui/room-shape.js';

const rect = { L: 5, W: 4, shape: null, blocks: [] };

test('yürüme: duvardan geçilmez, duvar boyunca kayılır', () => {
  assert.ok(freeAt(0, 0, rect));
  assert.ok(!freeAt(2.45, 0, rect));
  const r = stepWalk({ x: 2.0, z: 0 }, 1, 0.5, rect);
  assert.ok(r.x <= 2.5 - BODY_R + 1e-9, 'duvarı geçti');
  assert.ok(r.z > 0.4, 'duvar boyunca kaymadı');
  assert.ok(r.blocked);
});

test('yürüme: eşyanın içinden geçilmez, halı engel değildir', () => {
  const items = [
    { id: 'sofa', type: 'floor', box: { x0: -1, x1: 1, z0: -0.45, z1: 0.45, h: 0.8 }, pos: { x: 0, z: 0, ry: 0 } },
    { id: 'rug', type: 'rug', box: { x0: -1, x1: 1, z0: -1, z1: 1, h: 0.01 }, pos: { x: 0, z: 1.2, ry: 0 } },
  ];
  const ctx = { ...rect, blocks: walkBlockers(items) };
  assert.equal(ctx.blocks.length, 1);
  assert.ok(!freeAt(0, 0, ctx));
  assert.ok(freeAt(0, 1.2, ctx));
  const r = stepWalk({ x: 0, z: 1.5 }, 0, -1.5, ctx);
  assert.ok(r.z > 0.45 + BODY_R - 0.04, 'kanepenin içine girdi');
});

test('yürüme: L planda girintinin dışına çıkılmaz; başlangıç kapının önünde', () => {
  const sh = makeShape(presetPoints('L', 6, 5));
  const ctx = { L: 6, W: 5, shape: sh, blocks: [] };
  for (let x = -3; x <= 3; x += 0.25) for (let z = -2.5; z <= 2.5; z += 0.25) if (freeAt(x, z, ctx)) {
    let p = { x, z };
    for (let i = 0; i < 40; i++) p = stepWalk(p, 0.17, -0.11, ctx);
    assert.ok(freeAt(p.x, p.z, ctx), 'plan dışına çıktı');
  }
  const s = startSpot({ x: -2, z: 2.5 }, ctx);
  assert.ok(freeAt(s.x, s.z, ctx));
  assert.ok(Math.abs(s.x + 2) < 1e-9 && s.z < 2.5);
});

test('yürüme: yön hesabı', () => {
  const [dx, dz] = moveVector(1, 0, 0, 1, 1);
  assert.ok(Math.abs(dx) < 1e-9 && Math.abs(dz + 1) < 1e-9); // yaw 0 → -z
  const y = startYaw({ x: 0, z: 2 });
  const [fx, fz] = moveVector(1, 0, y, 1, 1);
  assert.ok(fz < -0.99 && Math.abs(fx) < 1e-6);
  const [sx] = moveVector(0, 1, 0, 1, 1);
  assert.ok(sx > 0.99); // sağ: +x
});
