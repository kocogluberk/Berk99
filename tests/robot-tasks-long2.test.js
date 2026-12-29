// Görev pistleri: uzun süren yeni robot projeleri (labirent, itfaiye, teslimat).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROBOT2_PROJECTS } from '../src/presets-robot2.js';
import { runRobot } from './robot-kit.js';

const solve = (track, secs, opt) => runRobot(ROBOT2_PROJECTS.find((p) => p.robot.track === track).build(), track, secs, opt);
/** Projeye özel denetimler: [her karede, koşu bitince] */
const EK = {
  mikrofare: () => {
    let son = 0;
    return [
      (x) => {
        const n = x.c.components.find((k) => k.type === 'wheelenc').encEdges || 0;
        assert.ok(n - son < 40, `enkoder ${x.w.stats.time.toFixed(2)}. saniyede ${n - son} kenar sıçradı`); // başa taşınırken de
        son = n;
      },
    ];
  },
  yangin: () => [null, (x) => assert.equal(x.w.stats.collisions, 0, 'muma ya da duvara çarptı')],
  teslimat: () => [
    null,
    (x) => {
      for (const d of ['ISTASYON', 'ISIK', 'YAYA']) assert.ok(x.serial().some((s) => s.includes(d)), `${d} durumu hiç görülmedi`);
      assert.equal(x.w.stats.collisions, 0);
    },
  ],
};
for (const [track, secs, note] of [
  ['mikrofare', 90, 'ikinci tur birinciden kısa sürer'],
  ['yangin', 100, 'üç mumu da çarpmadan söndürür'],
  ['teslimat', 90, 'iki seferi bitirir; kırmızıda ve yaya önünde durur'],
])
  test(`${track}: ${note}`, () => {
    const [each, son] = EK[track]();
    const x = solve(track, secs, { each });
    assert.ok(x.w.done(), JSON.stringify(x.w.stats).slice(0, 400));
    son?.(x);
  });
