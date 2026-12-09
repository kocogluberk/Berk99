import { test } from 'node:test';
import assert from 'node:assert/strict';
import { num, roomIndex, utilization, gridFor, lumenMethod, loadCurrent, voltageDropPct, pickMCB, cableSize, residentialDemand, energyCost, ledEquivalentW, INSTALL_CALCS } from '../src/ui/install-calcs.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`);

test('virgüllü sayı', () => {
  assert.equal(num('2,5'), 2.5);
  assert.ok(Number.isNaN(num('')));
});

test('oda indeksi ve kullanım faktörü', () => {
  near(roomIndex(5, 4, 2.05), 20 / (2.05 * 9), 1e-9);
  near(utilization(1, 'medium'), 0.51, 1e-9);
  near(utilization(1.125, 'medium'), 0.54, 1e-9); // 1 ile 1,25 arası
  assert.equal(utilization(0.2, 'light'), 0.45);
  assert.equal(utilization(9, 'dark'), 0.75);
  assert.ok(utilization(2, 'light') > utilization(2, 'dark'));
});

test('ızgara yerleşimi odaya uyar', () => {
  assert.deepEqual(gridFor(6, 6, 4), { nx: 3, ny: 2, total: 6 });
  assert.deepEqual(gridFor(1, 3, 3), { nx: 1, ny: 1, total: 1 });
  const g = gridFor(5, 10, 2);
  assert.equal(g.ny, 1);
  assert.ok(g.total >= 5);
});

test('lümen yöntemi: 5×4 salon, 150 lx, 1000 lm', () => {
  const r = lumenMethod({ L: 5, W: 4, H: 2.8, E: 150, flux: 1000, watt: 10, refl: 'light', mf: 0.8 });
  near(r.hm, 2.05, 1e-9);
  // N = 150·20 / (1000·UF·0,8)
  near(r.Nexact, 3000 / (800 * r.uf), 1e-9);
  // hedefin %90'ı kabul edilir; armatürler sıralar hâlinde
  assert.ok(r.N >= Math.ceil(r.Nexact * 0.9 - 1e-9) && r.N <= Math.ceil(r.Nexact));
  assert.equal(r.N, r.lamps.length);
  assert.ok(r.Eact >= 0.9 * 150);
  assert.equal(r.P, r.N * 10);
});

test('akım ve gerilim düşümü', () => {
  near(loadCurrent(2300), 10, 1e-9);
  near(loadCurrent(6928, { phase: 3 }), 10, 0.01);
  // 2000 W, 20 m, 2,5 mm², 230 V → %1,08
  near(voltageDropPct(2000, 20, 2.5), 1.08, 0.01);
  near(voltageDropPct(2000, 20, 2.5, { phase: 3 }), (100 * 20 * 2000) / (56 * 2.5 * 160000), 1e-9);
});

test('sigorta seçimi', () => {
  assert.equal(pickMCB(9.2), 10);
  assert.equal(pickMCB(16), 16);
  assert.equal(pickMCB(16.1), 20);
  assert.equal(pickMCB(500), null);
});

test('kablo kesiti: sigorta ve gerilim düşümü birlikte', () => {
  // 3500 W tek faz → 15,2 A → 16 A sigorta → 1,5 mm² taşımaz (17,5 ≥ 16 taşır ama %e kontrolü)
  const c = cableSize({ P: 3500, L: 25, limit: 3 });
  assert.equal(c.In, 16);
  assert.ok(c.drop <= 3);
  assert.ok(c.Iz >= c.In);
  // uzun hat kesiti büyütür
  const far = cableSize({ P: 3500, L: 80, limit: 3 });
  assert.ok(far.S > c.S);
  // asgari kesit
  assert.ok(cableSize({ P: 300, L: 5, minS: 2.5 }).S >= 2.5);
  // alüminyumda daha kalın
  assert.ok(cableSize({ P: 9000, L: 30, mat: 'al' }).S >= cableSize({ P: 9000, L: 30 }).S);
});

test('konut talep gücü', () => {
  near(residentialDemand(5), 3, 1e-9);
  near(residentialDemand(12), 8 * 0.6 + 4 * 0.4, 1e-9);
  assert.equal(residentialDemand(0), 0);
});

test('enerji ve LED karşılığı', () => {
  const e = energyCost({ W: 60, count: 8, hours: 5, price: 3 });
  near(e.kWhDay, 2.4, 1e-9);
  near(e.kWhMonth, 72, 1e-9);
  near(e.costMonth, 216, 1e-9);
  near(ledEquivalentW(60, 'incandescent'), 7.2, 1e-9);
});

test('tüm hesaplayıcılar varsayılan değerlerle sonuç verir, boş girişte uyarır', () => {
  for (const c of INSTALL_CALCS) {
    const def = Object.fromEntries(c.fields.map((f) => [f.k, f.def]));
    const r = c.run(def);
    assert.ok(r.html.length > 50, c.id);
    assert.ok(!r.html.includes('NaN'), `${c.id} NaN`);
    const empty = Object.fromEntries(c.fields.map((f) => [f.k, f.kind === 'select' ? f.def : '']));
    assert.doesNotThrow(() => c.run(empty), c.id);
  }
});
