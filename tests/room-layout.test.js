import { test } from 'node:test';
import assert from 'node:assert/strict';
import { check, clearances, footprint, resolveLayout, snapFloor, wallSpan, windowFor, kitchenRun, GAP } from '../src/ui/room-layout.js';

// room-props.js dokuları canvas ile çizer: Node'da boş bir 2B bağlam yeter
const ctx2d = new Proxy(
  {},
  {
    get: (_, k) =>
      k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'getImageData' || k === 'createImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {},
  },
);
globalThis.document ??= { createElement: () => ({ getContext: () => ctx2d }) };
const warn = console.warn;
console.warn = () => {};
const { furnishItems } = await import('../src/ui/room-props.js');
console.warn = warn;

const ROOMS = ['living', 'kitchen', 'bed', 'bath', 'child', 'study', 'class', 'corridor', 'shop', 'workshop', 'store'];
const SIZES = [
  [5, 4],
  [4, 3],
  [6, 5],
  [8, 6],
];
const H = 2.8;
const ov = (a, b) => a.x0 < b.x1 - 1e-6 && a.x1 > b.x0 + 1e-6 && a.z0 < b.z1 - 1e-6 && a.z1 > b.z0 + 1e-6;

for (const room of ROOMS)
  for (const [L, W] of SIZES)
    test(`mobilya yerleşimi: ${room} ${L}×${W} m — çakışma yok, kapı/pano önü boş, pencere kapanmıyor`, () => {
      const items = furnishItems(room, L, W, H);
      assert.ok(items.length > 0);
      const zones = clearances(room, L, W, H);
      const pos = resolveLayout(items, { L, W, H, room, zones });
      const placed = items.filter((i) => pos[i.id]).map((i) => ({ ...i, pos: pos[i.id] }));
      // büyük eşyaların çoğu odaya girer
      assert.ok(placed.length >= items.length - 1, `${room}: yerleşmeyen ${items.filter((i) => !pos[i.id]).map((i) => i.id)}`);
      const floor = placed.filter((i) => i.type === 'floor');
      for (const a of floor) {
        const ra = footprint(a, a.pos.x, a.pos.z, a.pos.ry);
        // oda içinde
        assert.ok(ra.x0 >= -L / 2 - 1e-6 && ra.x1 <= L / 2 + 1e-6 && ra.z0 >= -W / 2 - 1e-6 && ra.z1 <= W / 2 + 1e-6, `${a.id} oda dışında`);
        // kapı ve pano önü (kesin kurallar)
        for (const z of zones.floor.filter((z) => !z.soft)) if (a.box.h > z.maxH && !a.fixed) assert.ok(!ov(ra, z), `${a.id} → ${z.id} önünde`);
        for (const b of floor) if (a !== b) assert.ok(!ov(ra, footprint(b, b.pos.x, b.pos.z, b.pos.ry)), `${a.id} ↔ ${b.id} çakışıyor`);
      }
      // duvar eşyaları pencerenin, kapının, panonun üstüne binmez
      for (const w of placed.filter((i) => i.type === 'wall')) {
        const s = wallSpan(w, w.pos.along);
        for (const z of zones.wall) if (z.face === w.pos.face) assert.ok(!(s.a0 < z.a1 && s.a1 > z.a0 && s.y0 < z.y1 && s.y1 > z.y0), `${w.id} → ${z.id}`);
      }
      // her şey tekrar kontrol edildiğinde geçerli (pencere önü yalnız sığmayan küçük odalarda serbest)
      for (const it of placed) if (!it.fixed) assert.equal(check(it, it.pos, placed.filter((o) => o !== it), { L, W, zones, soft: true }), null, it.id);
    });

test('mutfak: pencere evyenin üstünde, fırın kolonuyla çakışmıyor', () => {
  for (const L of [3, 4, 5, 6]) {
    const k = kitchenRun(L);
    const w = windowFor('kitchen', L, H);
    assert.ok(w.x0 - 0.1 <= k.sinkX && k.sinkX <= w.x1 + 0.1, `L=${L}`);
    assert.ok(w.x1 < L / 2 - 0.92, 'fırın kolonu');
    assert.ok(k.stoveX - 0.3 >= w.x1 || k.stoveX + 0.3 <= w.x0, `ocak L=${L}`);
  }
});

test('kullanıcının taşıdığı yer korunur; geçersizse en yakın uygun yere kayar', () => {
  const L = 5;
  const W = 4;
  const items = furnishItems('living', L, W, H);
  const zones = clearances('living', L, W, H);
  // TV ünitesini sağ arka köşeye taşı (geçerli)
  const good = { tv: { x: 1.4, z: 0.2, ry: -Math.PI / 2 } };
  const p1 = resolveLayout(items, { L, W, H, room: 'living', saved: good, zones });
  assert.deepEqual(p1.tv, good.tv);
  // kapının önüne taşınmış (geçersiz) → kapı alanından çıkar
  const bad = { tv: { x: -L / 2 + 0.65, z: W / 2 - 0.3, ry: Math.PI } };
  const p2 = resolveLayout(items, { L, W, H, room: 'living', saved: bad, zones });
  const tv = items.find((i) => i.id === 'tv');
  const door = zones.floor.find((z) => z.id === 'door');
  assert.ok(!ov(footprint(tv, p2.tv.x, p2.tv.z, p2.tv.ry), door));
});

test('sürükleme: duvara yakın eşya duvara yaslanır, 5 cm ızgara', () => {
  const it = { box: { x0: -0.5, x1: 0.5, z0: -0.2, z1: 0.2, h: 1 } };
  const p = snapFloor(it, 0.03, -1.69, 0, 5, 4);
  assert.ok(Math.abs(footprint(it, p.x, p.z, 0).z0 - -2) < 1e-9);
  assert.ok(Math.abs(p.x - 0.05) < 1e-9);
  assert.ok(GAP > 0);
});

test('sigorta kutusu yalnız antrede ve tek mekânlı işyerinde (ETİY md. 51); diğer odalara hat antreden gelir', async () => {
  const { roomInstall } = await import('../src/ui/room-model.js');
  const { hasPanel, clearances: cl } = await import('../src/ui/room-layout.js');
  for (const r of ['living', 'bed', 'child', 'study', 'kitchen', 'bath', 'class']) {
    assert.equal(hasPanel(r), false, r);
    assert.ok(!cl(r, 5, 4, 2.8).floor.some((z) => z.id === 'panel' || z.id === 'weak'), r);
  }
  for (const r of ['corridor', 'shop', 'workshop', 'store']) assert.ok(hasPanel(r), r);
  const lamps = [[0, 0]];
  const a = roomInstall({ L: 5, W: 4, H: 2.8, lamps, sockets: 4, special: 'klima', weak: true, panel: false });
  assert.equal(a.panel, null);
  assert.equal(a.weakBox, null);
  assert.ok(a.feed && a.feed.p[1] > 2.3, 'geçiş buatı üst tesisat bölgesinde');
  for (const c of a.circuits) assert.ok(c.main[0][0] < -2.5, `${c.id} duvarın dışından (antreden) gelir`);
  const b = roomInstall({ L: 5, W: 4, H: 2.8, lamps, sockets: 4, weak: true });
  assert.ok(b.panel && !b.feed && b.weakBox);
});

test('eşya kataloğu: her model kurulur, odaya yerleşir; kaldırılan eşya gizli kalır', async () => {
  const { FURNITURE_CATALOG, catalogItem } = await import('../src/ui/room-props.js');
  const { findSpot } = await import('../src/ui/room-layout.js');
  assert.ok(FURNITURE_CATALOG.length >= 30);
  const L = 6;
  const W = 5;
  const zones = clearances('living', L, W, H);
  for (const c of FURNITURE_CATALOG) {
    const it = catalogItem(c.kind, `add-${c.kind}`, L, W);
    assert.ok(it && it.obj, c.kind);
    if (it.type !== 'wall') {
      const b = it.box;
      assert.ok(b.x1 - b.x0 > 0.1 && b.x1 - b.x0 < 2.6 && b.z1 - b.z0 > 0.1 && b.z1 - b.z0 < 2.6 && b.h > 0.005 && b.h < 2.4, `${c.kind} ölçü`);
    }
    const want = it.type === 'wall' ? { face: it.face, along: it.along } : { x: it.x, z: it.z, ry: 0 };
    assert.ok(findSpot(it, want, [], { L, W, zones }), `${c.kind} boş odaya sığar`);
  }
  const items = furnishItems('living', 5, 4, H);
  const pos = resolveLayout(items, { L: 5, W: 4, H, room: 'living', saved: { sofa: { hidden: 1 } } });
  assert.equal(pos.sofa, null);
  assert.ok(pos.tv);
});

test('eşya düzenleme: renk eşyaya özel, boyut ayak izini ölçekler; kaydedilen renk/boyut yerleşimi bozmaz', async () => {
  const { FURNITURE_CATALOG, catalogItem, applyItemEdit, itemColor, catalogKindOf, roomFinish, FLOORS, FLOOR_SIZE, FLOOR_OPTIONS } = await import('../src/ui/room-props.js');
  assert.ok(FURNITURE_CATALOG.length >= 70);
  assert.equal(new Set(FURNITURE_CATALOG.map((c) => c.kind)).size, FURNITURE_CATALOG.length, 'tür adları tekil');
  const a = catalogItem('sofa', 'a', 6, 5);
  const b = catalogItem(a.kind, 'b', 6, 5);
  const w0 = a.box.x1 - a.box.x0;
  const c0 = itemColor(b);
  applyItemEdit(a, { color: '#ff0000', scale: 1.3 });
  assert.equal(itemColor(a), '#ff0000');
  assert.equal(itemColor(b), c0, 'diğer eşyanın rengi değişmez');
  assert.ok(Math.abs(a.box.x1 - a.box.x0 - w0 * 1.3) < 1e-6);
  applyItemEdit(a, { scale: 5 });
  assert.equal(a.scale, 1.6, 'boyut sınırlı');
  applyItemEdit(a, { color: null, scale: 1 });
  assert.equal(a.color, undefined);
  assert.equal(a.scale, undefined);
  assert.ok(Math.abs(a.box.x1 - a.box.x0 - w0) < 1e-6);
  const art = catalogItem(FURNITURE_CATALOG.find((c) => c.type === 'wall').kind, 'w', 6, 5);
  const h0 = art.h;
  applyItemEdit(art, { scale: 1.5 });
  assert.ok(Math.abs(art.h - h0 * 1.5) < 1e-6);
  assert.equal(catalogKindOf({ label: 'Kanepe' }) !== undefined, true);
  // odanın kendi eşyası da kaydedilmiş renk/boyutla yerleşir
  const items = furnishItems('living', 5, 4, H);
  const pos = resolveLayout(items, { L: 5, W: 4, H, room: 'living', saved: { sofa: { color: '#336699', scale: 0.8 } } });
  assert.ok(pos.sofa && Number.isFinite(pos.sofa.x));
  // zemin ve duvar seçimi
  for (const [k] of FLOOR_OPTIONS) assert.ok(FLOORS[k] && FLOOR_SIZE[k], k);
  const f = roomFinish('bath', { floor: 'marble', wall: '#334455' });
  assert.equal(f.floor, 'marble');
  assert.equal(f.wall, 0x334455);
  assert.equal(f.wallTile, false);
  assert.equal(roomFinish('living', { wall: 'tile' }).wallTile, true);
  assert.equal(roomFinish('living', { floor: 'yok', wall: 'kırmızı' }).floor, roomFinish('living').floor, 'geçersiz seçim yok sayılır');
});
