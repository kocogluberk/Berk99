import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contains, distToWall, edgeFor, lampLayout, largestRect, makeShape, normalize, offsetPts, parsePlan, perimAt, perimOf, perimRun, presetPoints, rectInside, rectangles, validate } from '../src/ui/room-shape.js';
import { planOps } from '../src/ui/plan-editor.js';
import { clearances, check, roomGeo, resolveLayout } from '../src/ui/room-layout.js';
import { luxGrid, roomInstall } from '../src/ui/room-model.js';
import { lumenMethod, roomShapeFrom } from '../src/ui/install-calcs.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

test('hazır planlar: geçerli, dik açılı, alan ve çevre doğru', () => {
  const r = makeShape(presetPoints('rect', 5, 4));
  assert.equal(r.rect, true);
  assert.ok(near(r.A, 20) && near(r.P, 18));
  assert.deepEqual(r.edges.map((e) => e.face).join(''), 'WNES');
  for (const k of ['L', 'T', 'U']) {
    const sh = makeShape(presetPoints(k, 6, 5));
    assert.equal(validate(sh.pts), null, k);
    assert.equal(sh.rect, false);
    assert.ok(near(sh.L, 6) && near(sh.W, 5), `${k} sınır kutusu`);
    assert.ok(sh.A < 30 && sh.A > 15, `${k} alanı ${sh.A}`);
    // her kenar yatay ya da dikey; dış normal yüzle uyumlu
    for (const e of sh.edges) assert.ok(e.d[0] === 0 || e.d[1] === 0);
    // çevre = kenar boyları toplamı; ilk köşe ön-sol
    assert.ok(near(sh.P, sh.edges.reduce((t, e) => t + e.len, 0)));
    assert.equal(sh.edges[sh.edges.length - 1].face, 'S');
  }
  // L: 6×5 kutudan 2,7×2,25 köşe çıkar
  assert.ok(near(makeShape(presetPoints('L', 6, 5)).A, 30 - 2.7 * 2.25, 1e-6));
});

test('normalize: ızgaraya oturtur, aynı doğrudaki köşeleri atar, yönü düzeltir', () => {
  const pts = normalize([
    [0, 0],
    [3, 0],
    [3, 2],
    [3, 4],
    [0, 4],
  ]);
  assert.equal(pts.length, 4);
  const sh = makeShape([...pts].reverse());
  assert.equal(sh.edges.map((e) => e.face).join(''), 'WNES');
  assert.ok(near(sh.A, 12));
});

test('validate: eğik duvar, kesişen duvar, çok kısa duvar ve küçük alan reddedilir', () => {
  assert.match(validate([[0, 0], [2, 1], [2, 3], [0, 3]]), /dik|yatay/);
  assert.match(validate([[0, 0], [0.2, 0], [0.2, 3], [0, 3]]), /en az/);
  // kendini kesen (papyon) plan
  assert.match(validate([[0, 0], [4, 0], [4, 2], [1, 2], [1, -1], [3, -1], [3, 3], [0, 3]]), /kesiyor/);
  assert.match(validate([[0, 0], [1, 0], [1, 1], [0, 1]]), /alan/);
});

test('contains / rectInside: L planın girintisi dışarıda sayılır', () => {
  const sh = makeShape(presetPoints('L', 6, 5));
  // girinti arka-sağda
  assert.equal(contains(sh, 2.5, -2), false);
  assert.equal(contains(sh, -2, 0), true);
  assert.equal(rectInside(sh, { x0: -2.9, x1: -1, z0: -2.4, z1: 2.4 }), true);
  assert.equal(rectInside(sh, { x0: 0, x1: 2.9, z0: -2.4, z1: -1 }), false);
  const f = largestRect(sh);
  assert.ok(rectInside(sh, f));
  assert.ok((f.x1 - f.x0) * (f.z1 - f.z0) >= 6 * (5 - 2.25) - 1e-6);
});

test('çevre parametresi: duvar üstünde gidiş-dönüş ve köşelerden dönen yol', () => {
  for (const k of ['rect', 'L', 'T', 'U']) {
    const sh = makeShape(presetPoints(k, 6, 5));
    for (let s = 0.1; s < sh.P; s += 0.7) {
      const q = perimAt(sh, s);
      assert.ok(near(perimOf(sh, q.x, q.z), s, 1e-6), `${k} s=${s}`);
    }
    const run = perimRun(sh, 0.3, sh.P - 0.3, 2.5, -0.015, false);
    // yalnız eksen doğrultusunda parçalar ve tüm köşelerden geçer
    for (let i = 1; i < run.length; i++) assert.ok(near(run[i][0], run[i - 1][0]) || near(run[i][2], run[i - 1][2]));
    assert.equal(run.length, sh.pts.length + 1);
  }
});

test('armatür yerleşimi: hepsi planın içinde, dar girintiye armatür düşmez', () => {
  for (const k of ['L', 'T', 'U']) {
    const sh = makeShape(presetPoints(k, 6, 5));
    for (const N of [1, 3, 6, 11]) {
      const lay = lampLayout(sh, N);
      assert.ok(lay.pts.length >= N, `${k} N=${N}`);
      for (const [x, z] of lay.pts) assert.ok(contains(sh, x, z), `${k} armatür (${x}, ${z}) plan dışında`);
    }
  }
  // 0,6 m'lik niş: kendi armatürü yok
  const sh = makeShape(planOps.addNotch(presetPoints('rect', 6, 4), 3));
  const lay = lampLayout(sh, 6);
  for (const [, z] of lay.pts) assert.ok(z < 2 - 0.6, 'niş içinde armatür');
  assert.equal(rectangles(sh).length, 3);
});

test('lümen yöntemi: dikdörtgen planda eski sonuçla aynı, çokgende alan ve çevreden', () => {
  const base = { L: 6, W: 5, H: 2.8, E: 300, flux: 1500, refl: 'light', mf: 0.8 };
  const a = lumenMethod(base);
  const b = lumenMethod({ ...base, shape: makeShape(presetPoints('rect', 6, 5)) });
  assert.equal(a.N, b.N);
  const sh = makeShape(presetPoints('L', 6, 5));
  const c = lumenMethod({ ...base, shape: sh });
  assert.ok(near(c.A, sh.A));
  assert.ok(near(c.k, (2 * sh.A) / (2.05 * sh.P), 1e-9));
  assert.ok(c.N < a.N, 'daha küçük alan daha az armatür');
  assert.equal(c.lamps.length, c.N);
});

test('aydınlık haritası: plan dışındaki hücreler boş, ortalama hedefe eşit', () => {
  const sh = makeShape(presetPoints('U', 6, 5));
  const lamps = lampLayout(sh, 6).pts;
  const g = luxGrid({ L: 6, W: 5, H: 2.8, nx: 6, ny: 1, flux: 1500, Eact: 250, lamps, shape: sh });
  let nan = 0;
  let sum = 0;
  let n = 0;
  for (const v of g.vals) {
    if (Number.isNaN(v)) nan++;
    else {
      sum += v;
      n++;
    }
  }
  assert.ok(nan > 0);
  assert.ok(near(sum / n, 250, 1e-3));
  assert.ok(g.min > 0 && g.min <= g.avg && g.avg <= g.max);
});

test('hesaplayıcı: hazır plan ve çizilmiş plan, ölçüye göre ölçeklenir', () => {
  assert.equal(roomShapeFrom({ shape: 'rect' }, 5, 4).sh, null);
  const L = roomShapeFrom({ shape: 'L' }, 5, 4).sh;
  assert.ok(L && !L.rect);
  const plan = JSON.stringify({ kind: 'custom', pts: makeShape(presetPoints('T', 10, 8)).pts });
  const c = roomShapeFrom({ shape: 'custom', plan }, 5, 4).sh;
  assert.ok(near(c.L, 5, 0.06) && near(c.W, 4, 0.06));
  assert.ok(roomShapeFrom({ shape: 'U' }, 1.4, 1.2).err, 'sığmayan plan hata verir');
  assert.equal(parsePlan('bozuk'), null);
});

test('kapı, pencere ve tablo çokgen planın duvarlarında', () => {
  for (const k of ['L', 'T', 'U']) {
    const sh = makeShape(presetPoints(k, 6, 5));
    const g = roomGeo('corridor', 6, 5, 2.8, sh);
    const dE = sh.edges[g.door.edge];
    assert.equal(dE.face, 'S');
    assert.ok(g.door.x0 >= dE.a0 - 1e-9 && g.door.x1 <= dE.a1 + 1e-9, `${k} kapı duvarda`);
    assert.ok(g.sw.along > dE.a0 && g.sw.along < dE.a1, `${k} anahtar kapı duvarında`);
    const wE = sh.edges[g.win.edge];
    assert.equal(wE.face, 'N');
    assert.ok(g.win.x0 >= wE.a0 && g.win.x1 <= wE.a1, `${k} pencere duvarda`);
    assert.ok(edgeFor(sh, g.panel.face, g.panel.along), `${k} tablo duvarda`);
  }
});

test('tesisat çokgen planda: kablolar eksen doğrultusunda, tavan yolu plan içinde, prizler duvarda', () => {
  for (const k of ['L', 'T', 'U']) {
    const sh = makeShape(presetPoints(k, 6, 5));
    const lamps = lampLayout(sh, 6).pts;
    for (const room of ['living', 'kitchen', 'corridor']) {
      const inst = roomInstall({ L: 6, W: 5, H: 2.8, room, shape: sh, lamps, sockets: 6, special: room === 'kitchen' ? 'firin' : 'klima', weak: true, panel: room === 'corridor' });
      assert.equal(inst.circuits.length, 4, `${k}/${room}`);
      for (const c of inst.circuits)
        for (const path of [c.main, ...c.branches])
          for (let i = 1; i < path.length; i++) {
            const [a, b] = [path[i - 1], path[i]];
            const moves = [a[0] !== b[0], a[1] !== b[1], a[2] !== b[2]].filter(Boolean).length;
            assert.ok(moves <= 1 || Math.hypot(a[0] - b[0], a[2] - b[2]) < 0.2, `${k}/${room} ${c.id} çapraz parça`);
          }
      // tavandaki parçalar planın içinde
      const light = inst.circuits.find((c) => c.id === 'light');
      for (const p of light.main) if (p[1] > 2.8) assert.ok(contains(sh, p[0], p[2]) || distToWall(sh, p[0], p[2]) < 0.05, `${k}/${room} tavan yolu plan dışında`);
      for (const s of inst.sockets) assert.ok(edgeFor(sh, s.face, s.face === 'N' || s.face === 'S' ? s.p[0] : s.p[2]), 'priz duvarda');
    }
  }
});

test('eşya yerleşimi çokgen planda: her eşya planın içinde ve kurallara uygun', async () => {
  const ctx2d = new Proxy({}, { get: (_, k) => (k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {}) });
  globalThis.document ??= { createElement: () => ({ getContext: () => ctx2d }) };
  const warn = console.warn;
  console.warn = () => {};
  const { furnishItems } = await import('../src/ui/room-props.js');
  console.warn = warn;
  for (const k of ['L', 'T', 'U'])
    for (const room of ['living', 'bed', 'study', 'child']) {
      const sh = makeShape(presetPoints(k, 6, 5));
      const items = furnishItems(room, 6, 5, 2.8);
      const zones = clearances(room, 6, 5, 2.8, { shape: sh });
      const pos = resolveLayout(items, { L: 6, W: 5, H: 2.8, room, zones, shape: sh });
      const placed = [];
      let n = 0;
      for (const it of items) {
        const p = pos[it.id];
        if (!p) continue;
        n++;
        assert.equal(check(it, p, placed, { L: 6, W: 5, zones, shape: sh }), null, `${k}/${room}/${it.id}`);
        placed.push({ ...it, pos: p });
      }
      assert.ok(n >= items.length - 1, `${k}/${room}: ${n}/${items.length} eşya`);
    }
});

test('plan düzenleme: duvar taşı, boy değiştir, girinti ekle ve düzle', () => {
  const r = presetPoints('rect', 5, 4);
  const m = planOps.moveEdge(r, 2, 0.5); // sağ duvar 50 cm dışarı
  assert.ok(near(makeShape(m).L, 5.5));
  const l = planOps.setLength(r, 3, 6); // ön duvar 6 m
  assert.ok(near(makeShape(l).L, 6));
  const n = planOps.addNotch(r, 1); // arka duvara girinti
  assert.equal(n.length, 8);
  assert.equal(validate(n), null);
  assert.ok(makeShape(n).A < 20);
  const f = planOps.flatten(n, 3); // girintinin dibini düzle
  assert.equal(f.length, 4);
  assert.ok(near(makeShape(f).A, 20));
  assert.equal(planOps.flatten(r, 0), null, 'dikdörtgen daha fazla düzlenemez');
  assert.ok(offsetPts(makeShape(r), 0.1).every(([x, z]) => near(Math.abs(x), 2.6) && near(Math.abs(z), 2.1)));
});
