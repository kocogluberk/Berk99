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

import { roomInstall, wallAt, serpentine } from '../src/ui/room-model.js';
import { FIXTURE_TYPES, FIXTURES, beamM, fixtureWarnings } from '../src/ui/fixtures.js';
import { SOCKET_MODELS } from '../src/ui/sockets.js';
import { INSTALL_CALCS } from '../src/ui/install-calcs.js';

test('roomInstall: kablolar yalnız eksen doğrultusunda ve tesisat bölgelerinde gider', () => {
  for (const [L, W, sh] of [
    [5, 4, 0.4],
    [8, 5, 1.1],
    [3.5, 3, 0.4],
  ]) {
    const H = 2.8;
    const r = roomInstall({ L, W, H, lamps: lampGrid(L, W, 3, 2), sockets: 6, socketH: sh, special: 'klima', weak: true });
    assert.equal(r.circuits.length, 4);
    for (const c of r.circuits) {
      for (const path of [c.main, ...c.branches]) {
        for (let i = 1; i < path.length; i++) {
          const [a, b] = [path[i - 1], path[i]];
          const moved = [0, 1, 2].filter((k) => Math.abs(a[k] - b[k]) > 1e-6).length;
          assert.ok(moved <= 1, `${c.id}: çapraz parça ${a} → ${b}`);
          const inCeil = a[1] > H - 1e-6 && b[1] > H - 1e-6;
          const onWall = (p) => Math.abs(Math.abs(p[0]) - L / 2) < 0.03 || Math.abs(Math.abs(p[2]) - W / 2) < 0.03;
          if (!inCeil) assert.ok(onWall(a) && onWall(b), `${c.id}: duvar dışında ${a}`);
          // duvar üstünde yatay parça: üst bölge (tavandan 15–45 cm) ya da alt bölge (yerden 15–45 cm)
          if (!inCeil && Math.abs(a[1] - b[1]) < 1e-6 && i > 0 && moved === 1) {
            const y = a[1];
            assert.ok((y >= H - 0.45 && y <= H - 0.15) || (y >= 0.15 && y <= 0.45), `${c.id}: yatay parça y=${y}`);
          }
        }
      }
      assert.ok(c.len > 2 && c.len < 80, `${c.id} len ${c.len}`);
    }
    assert.equal(r.sockets.length, 6);
    for (const s of r.sockets) {
      assert.ok(!(s.face === 'S' && s.p[0] > r.door.x0 - 0.2 && s.p[0] < r.door.x1 + 0.3), 'kapı önünde priz');
    }
    assert.equal(r.lamps.length, 6);
  }
});

test('wallAt / serpentine', () => {
  assert.deepEqual(wallAt(4, 2, 0), { x: -2, z: 1, face: 'W' });
  assert.equal(wallAt(4, 2, 3).face, 'N');
  assert.equal(wallAt(4, 2, 7).face, 'E');
  assert.equal(wallAt(4, 2, 11).face, 'S');
  const s = serpentine(lampGrid(4, 4, 2, 2));
  assert.equal(s.length, 4);
  assert.ok(s[0][1] > 0 && s[1][1] > 0 && s[2][1] < 0);
  assert.ok(s[0][0] < s[1][0] && s[2][0] > s[3][0]);
});

test('armatür ve priz katalogları eksiksiz', () => {
  assert.ok(FIXTURE_TYPES.length >= 10);
  const ids = new Set();
  for (const t of FIXTURE_TYPES) {
    assert.ok(t.desc.length > 120 && t.pros.length >= 2 && t.cons.length >= 2 && t.install.length > 60, t.id);
    assert.ok(t.models.length >= 2, t.id);
    for (const m of t.models) {
      assert.ok(!ids.has(m.id), m.id);
      ids.add(m.id);
      assert.ok(m.W > 0 && m.lm > 0 && m.beam > 0 && /^IP\d\d/.test(m.ip), m.id);
      const eff = m.lm / m.W;
      assert.ok(eff > 60 && eff < 170, `${m.id} ${eff} lm/W`);
    }
  }
  assert.ok(Math.abs(beamM(120) - 1) < 1e-9);
  assert.ok(beamM(24) > beamM(60));
  assert.ok(fixtureWarnings(FIXTURES['hb-100'], { H: 2.8, room: 'living' }).length >= 1);
  assert.ok(fixtureWarnings(FIXTURES['dl-15'], { H: 2.8, room: 'bath' }).some((w) => w.includes('IP44')));
  assert.equal(fixtureWarnings(FIXTURES['dl-ip44'], { H: 2.8, room: 'bath' }).length, 0);
  assert.ok(SOCKET_MODELS.length >= 10);
  for (const s of SOCKET_MODELS) assert.ok(s.desc.length > 80 && s.tips.length >= 2 && s.h > 0 && ['power', '3p', 'weak'].includes(s.circuit), s.id);
});

test('lümen hesaplayıcısı model seçince akı/güç alanlarını doldurur; dar ışın düzgünlüğü düşürür', () => {
  const lux = INSTALL_CALCS.find((c) => c.id === 'lux');
  const f = lux.fields.find((q) => q.k === 'fixture');
  assert.deepEqual(f.fills('pn-6060'), { flux: '3600', watt: '36' });
  assert.equal(f.fills('custom'), null);
  const base = { L: '6', W: '5', H: '2,8', room: 'living', E: '', refl: 'light', mf: '0.8' };
  const wide = lux.run({ ...base, fixture: 'dl-15', flux: '1400', watt: '15' }).sim;
  const narrow = lux.run({ ...base, fixture: 'sp-gu10-36', flux: '400', watt: '5' }).sim;
  assert.ok(narrow.m > wide.m * 5);
  const gw = luxGrid(wide);
  const gn = luxGrid({ ...narrow });
  assert.ok(gn.u0 < gw.u0);
  // dolaylı şerit: aynı hedef için daha çok armatür
  const strip = lux.run({ ...base, fixture: 'st-96', flux: '5000', watt: '48' }).sim;
  const plain = lux.run({ ...base, fixture: 'custom', flux: '5000', watt: '48' }).sim;
  assert.ok(strip.nx * strip.ny >= plain.nx * plain.ny);
  for (const id of ['fixtures', 'sockets']) {
    const c = INSTALL_CALCS.find((q) => q.id === id);
    for (const [v] of c.fields[0].options.flatMap((o) => (Array.isArray(o) ? [o] : o.options))) {
      const r = c.run({ model: v });
      assert.ok(r.html.length > 300 && !r.html.includes('undefined') && !r.html.includes('NaN'), `${id}:${v}`);
      assert.equal(r.sim.id, v);
    }
  }
});

test('tesisat: her devrede boru, damar renkleri ve nokta sayısı var', () => {
  const inst = roomInstall({ L: 5, W: 4, H: 2.8, lamps: [[-1, -1], [1, -1], [-1, 1], [1, 1]], sockets: 5, socketH: 0.3, special: 'klima', weak: true });
  assert.equal(inst.circuits.length, 4);
  for (const c of inst.circuits) {
    assert.match(c.conduit, /^Ø(16|20) mm/);
    assert.equal(c.cores.length, 3);
    assert.ok(c.points.every(([n, w]) => n >= 1 && typeof w === 'string'));
  }
  const light = inst.circuits.find((c) => c.id === 'light');
  assert.deepEqual(light.points[0], [4, 'armatür']);
  assert.deepEqual(inst.circuits.find((c) => c.id === 'socket').points[0], [5, 'priz']);
});
