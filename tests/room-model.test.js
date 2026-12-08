import { test } from 'node:test';
import assert from 'node:assert/strict';
import { luxGrid, lampGrid, lineLayout, shareByArea, APARTMENT, apartmentLayout, lampsOn, onHoursUntil, clockText, daylight, pathLength } from '../src/ui/room-model.js';

test('luxGrid: ortalama lümen yöntemi sonucuna eşit, min ≤ ort ≤ maks', () => {
  const g = luxGrid({ L: 5, W: 4, H: 2.8, nx: 3, ny: 2, flux: 1000, Eact: 195 });
  assert.ok(Math.abs(g.avg - 195) < 1e-6);
  const mean = g.vals.reduce((s, v) => s + v, 0) / g.vals.length;
  assert.ok(Math.abs(mean - 195) < 1e-3);
  assert.ok(g.min <= g.avg && g.avg <= g.max);
  assert.ok(g.u0 > 0 && g.u0 <= 1);
  assert.equal(lampGrid(5, 4, 3, 2).length, 6);
});

test('luxGrid: daha çok armatür daha düzgün dağılım verir', () => {
  const a = luxGrid({ L: 6, W: 6, H: 3, nx: 1, ny: 1, flux: 4000, Eact: 200 });
  const b = luxGrid({ L: 6, W: 6, H: 3, nx: 4, ny: 4, flux: 250, Eact: 200 });
  assert.ok(b.u0 > a.u0);
});

test('lineLayout: nokta sayısı ve güzergâh', () => {
  for (const type of ['light', 'socket', 'special']) {
    const r = lineLayout({ type, n: 6, len: 18 });
    assert.equal(r.points.length, type === 'special' ? 1 : 6);
    assert.ok(pathLength(r.path) > 0);
    for (const q of r.points) {
      assert.ok(Math.abs(q.p[0]) <= r.L / 2 + 1e-9 && Math.abs(q.p[2]) <= r.W / 2 + 1e-9);
    }
  }
});

test('shareByArea: toplam tam n, n ≥ oda sayısında her odaya en az bir', () => {
  for (const n of [0, 3, 5, 7, 12, 31]) {
    const s = shareByArea(n);
    const sum = Object.values(s).reduce((a, b) => a + b, 0);
    assert.equal(sum, n);
    if (n >= APARTMENT.length) assert.ok(Object.values(s).every((v) => v >= 1));
  }
  const rooms = apartmentLayout({ lamps: 12, sockets: 20, fixed: 6000 });
  assert.equal(rooms.reduce((s, r) => s + r.lampsAt.length, 0), 12);
  assert.equal(rooms.reduce((s, r) => s + r.socketsAt.length, 0), 20);
  const fx = rooms.flatMap((r) => r.appliances).reduce((s, a) => s + a.W, 0);
  assert.ok(Math.abs(fx - 6000) < 1e-6);
});

test('lampsOn / onHoursUntil: günlük süre tutarlı', () => {
  for (const h of [0, 3, 5.5, 12, 23.5, 24]) {
    assert.ok(Math.abs(onHoursUntil(24, h) - h) < 1e-9, `h=${h}`);
    let on = 0;
    const N = 24 * 60;
    for (let i = 0; i < N; i++) if (lampsOn((i + 0.5) / 60, h)) on++;
    assert.ok(Math.abs(on / 60 - h) < 0.05, `h=${h} on=${on / 60}`);
  }
  assert.equal(lampsOn(23.6, 5), false);
  assert.equal(lampsOn(22, 5), true);
  assert.equal(clockText(6.5), '06:30');
  assert.equal(daylight(3), 0);
  assert.ok(daylight(13) > 0.9);
});
