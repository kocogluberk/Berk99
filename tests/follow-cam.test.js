import test from 'node:test';
import assert from 'node:assert/strict';
import { angleDiff, lerpAngle, smoothDamp, smoothDampAngle, PoseInterp, FollowRig } from '../src/ui/follow-cam.js';

test('açı farkı ve ara değeri ±π sarmasını kısa yoldan geçer', () => {
  assert.ok(Math.abs(angleDiff(3.1, -3.1) - (2 * Math.PI - 6.2)) < 1e-9);
  const m = lerpAngle(3.1, -3.1, 0.5);
  assert.ok(Math.abs(Math.abs(Math.atan2(Math.sin(m), Math.cos(m))) - Math.PI) < 0.01, 'ortası π çevresinde olmalı');
});

test('smoothDamp hedefi aşmaz ve yakınsar', () => {
  const st = { v: 0 };
  let x = 0;
  let max = 0;
  for (let i = 0; i < 200; i++) {
    x = smoothDamp(x, 10, st, 0.3, 1 / 60);
    max = Math.max(max, x);
  }
  assert.ok(max <= 10 + 1e-9);
  assert.ok(Math.abs(x - 10) < 1e-3);
  // sarmalı açı: −π'ye yakın hedefe kısa yoldan
  const sa = { v: 0 };
  let a = 3.0;
  for (let i = 0; i < 120; i++) a = smoothDampAngle(a, -3.0, sa, 0.2, 1 / 60);
  assert.ok(Math.abs(angleDiff(a, -3.0)) < 1e-3);
  assert.ok(a > 3.0, 'artarak (kısa yol) gitmeli');
});

test('PoseInterp: seyrek örnekler arasında akıcı, ışınlanmada anında', () => {
  const ip = new PoseInterp({ snap: 30 });
  ip.reset({ x: 0, z: 0, th: 0 }, 0);
  ip.push({ x: 1, z: 0, th: 0 }, 50);
  const xs = [60, 70, 80, 90, 100].map((t) => ip.sample(t).x);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] >= xs[i - 1] - 1e-9, 'geri gitmez');
  assert.ok(xs[0] > 0 && xs[0] < 1, 'ara değer');
  assert.equal(ip.sample(200).x, 1);
  ip.push({ x: 500, z: 0, th: 0 }, 210);
  assert.equal(ip.sample(210).x, 500, 'büyük sıçrama ışınlanmadır');
});

test('FollowRig: yalpalayan robotta kamera titremez (kare başı küçük değişim)', () => {
  const rig = new FollowRig();
  const dt = 1 / 60;
  let prev = null;
  let maxJump = 0;
  let maxTurn = 0;
  let prevDir = null;
  for (let i = 0; i < 600; i++) {
    const t = i * dt;
    // ileri gider, yön ±0.25 rad hızla yalpalar (çizgi izleyen gibi), simülasyon 20 Hz'de güncellenir
    const step = Math.floor(t * 20) / 20;
    const p = { x: step * 30, y: 0, z: 0, th: 0.25 * Math.sign(Math.sin(step * 25)) };
    const f = rig.update(p, dt);
    const dir = Math.atan2(f.look[2] - f.pos[2], f.look[0] - f.pos[0]);
    if (prev) {
      maxJump = Math.max(maxJump, Math.hypot(f.pos[0] - prev[0], f.pos[1] - prev[1], f.pos[2] - prev[2]));
      maxTurn = Math.max(maxTurn, Math.abs(angleDiff(prevDir, dir)));
    }
    prev = f.pos;
    prevDir = dir;
  }
  assert.ok(maxJump < 1.5, `kare başı konum ${maxJump.toFixed(2)} cm`);
  assert.ok((maxTurn * 180) / Math.PI < 1.5, `kare başı dönüş ${((maxTurn * 180) / Math.PI).toFixed(2)}°`);
});
