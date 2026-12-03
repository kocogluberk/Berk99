import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../src/solder/joint.js';
import { protoBench, placeKit, kitPad } from '../src/solder/bench.js';
import { solderPerfect, applyGrade, boardSummary, heatHole, occupants, solderedLegs, coolBoard } from '../src/solder/board.js';
import { protoLayout } from '../src/parts/protoboard.js';
import { Simulation } from '../src/sim/simulation.js';
import { KITS } from '../src/solder/kits.js';

const grade = (j, nb = []) => J.gradeJoint(j, nb).q;

test('doğru teknik (ısıt → tel ver → teli çek → havyayı çek) iyi eklem verir', () => {
  const j = J.runSequence(J.makeJoint(), { tip: 330 });
  assert.equal(grade(j), 'good');
  assert.ok(j.wet > 0.9 && j.v > 0.8 && j.v < 1.3);
});

test('soğuk pede tel vermek soğuk eklem verir; yeniden ısıtmak düzeltir', () => {
  const j = J.runSequence(J.makeJoint(), { tip: 330 }, J.COLD_SEQ);
  assert.equal(grade(j), 'cold');
  assert.equal(J.gradeJoint(j).connects, false);
  J.fluxPen(j);
  J.runSequence(j, { tip: 330 }, [
    [2.2, { contact: true }],
    [0.6, { contact: true, feed: true }],
    [0.4, { contact: true }],
    [2, {}],
  ]);
  assert.equal(grade(j), 'good');
});

test('düşük uç sıcaklığı (200 °C) bacağı yeterince ısıtamaz → soğuk eklem', () => {
  const j = J.runSequence(J.makeJoint(), { tip: 200 });
  assert.equal(grade(j), 'cold');
});

test('kurşunsuz SAC305 217 °C’de erir: 210 °C uçla eklem oluşmaz', () => {
  assert.equal(J.ALLOYS.sac305.melt, 217);
  const j = J.runSequence(J.makeJoint(), { tip: 210, alloy: 'sac305' });
  assert.equal(j.v, 0, 'erime noktasının altındaki uç teli eritmez');
  const k = J.runSequence(J.makeJoint(), { tip: 360, alloy: 'sac305' });
  assert.equal(grade(k), 'good');
});

test('az / fazla lehim ve komşu pede köprü', () => {
  const little = J.runSequence(J.makeJoint(), { tip: 330 }, [
    [2, { contact: true }],
    [0.25, { contact: true, feed: true }],
    [0.3, { contact: true }],
  ]);
  assert.equal(grade(little), 'little');
  const much = J.runSequence(J.makeJoint(), { tip: 330 }, [
    [2, { contact: true }],
    [1.8, { contact: true, feed: true }],
  ]);
  assert.equal(grade(much), 'much');
  const lots = J.runSequence(J.makeJoint(), { tip: 330 }, [
    [2, { contact: true }],
    [2.8, { contact: true, feed: true }],
  ]);
  assert.equal(grade(lots), 'much', 'komşuda lehim yoksa köprü olmaz');
  const g = J.gradeJoint(lots, [{ hole: 7, v: 1 }]);
  assert.equal(g.q, 'bridge');
  assert.equal(g.bridgeTo, 7);
});

test('aşırı ısı pedi kaldırır ve LED bacağına zarar verir', () => {
  const j = J.runSequence(J.makeJoint(), { tip: 430 }, [
    [2, { contact: true }],
    [0.9, { contact: true, feed: true }],
    [10, { contact: true }],
  ]);
  assert.equal(grade(j), 'burnt');
  assert.ok(j.legDose > J.HEAT_LIMITS.led);
});

test('pompa ve fitil yalnız eriyik lehimi alır', () => {
  const j = J.runSequence(J.makeJoint(), { tip: 330 });
  assert.equal(J.pump(j).ok, false, 'soğuk lehim pompalanamaz');
  J.runSequence(j, { tip: 330 }, [[2, { contact: true }]]);
  assert.equal(J.pump(j).ok, true);
  assert.equal(j.v, 0);
  const k = J.runSequence(J.makeJoint(), { tip: 330 }, [
    [2, { contact: true }],
    [2.6, { contact: true, feed: true }],
  ]);
  const v0 = k.v;
  J.wick(k, 1);
  assert.ok(k.v < v0 - 0.8);
});

// ------------------------------------------------------------ çözücü entegrasyonu

/** Şeritli pertinaks: pil + → A şeridi, direnç A3–E3, LED E8 (anot) – G8, pil − → G şeridi */
function stripLed() {
  const b = protoBench('stripboard', {}, { x: 0, z: 0 });
  const bat = b.c.addComponent('battery', { voltage: 5 }, { x: -8, z: 0 }, 1);
  const r = b.put('resistor', { resistance: 470 }, 'A3', 'E3');
  const led = b.put('led', { color: 'red' }, 'E8', 'G8');
  b.wire({ id: bat.id, t: 0 }, 'A1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'G1', 'black');
  return { b, bat, r, led, h: (n) => b.hole(n).ref.t };
}

test('lehimsiz kart: bacaklar deliklerde ama devre çalışmaz', () => {
  const { b, led } = stripLed();
  assert.equal(b.c.solve().comp.get(led.id).I, 0);
  assert.ok(b.c.elev.get(led.id) > 0, 'parça kartın üstünde durur');
});

test('tüm eklemler iyi → LED yanar; tek soğuk eklem → akım kesilir', () => {
  const { b, led, h } = stripLed();
  solderPerfect(b.c, b.bb);
  const I = b.c.solve().comp.get(led.id).I;
  assert.ok(I > 0.005 && I < 0.01, `LED akımı ${I}`);
  applyGrade(b.bb, h('E8'), 'cold');
  assert.ok(Math.abs(b.c.solve().comp.get(led.id).I) < 1e-6);
});

test('lehimsiz kablo ucu kopuk sayılır', () => {
  const { b, led, h } = stripLed();
  solderPerfect(b.c, b.bb);
  applyGrade(b.bb, h('G1'), 'none');
  assert.ok(Math.abs(b.c.solve().comp.get(led.id).I) < 1e-6);
});

test('şerit kesici şeridi ayırır', () => {
  const { b, led, h } = stripLed();
  solderPerfect(b.c, b.bb);
  b.bb.props.cuts = [h('A2')];
  assert.ok(Math.abs(b.c.solve().comp.get(led.id).I) < 1e-6);
});

test('lehim köprüsü (E–F–G) LED’i kısa devre eder, direnç akımı artar', () => {
  const { b, led, r, h } = stripLed();
  solderPerfect(b.c, b.bb);
  const ir0 = b.c.solve().comp.get(r.id).I;
  applyGrade(b.bb, h('E10'), 'bridge', h('F10'));
  applyGrade(b.bb, h('G10'), 'bridge', h('F10'));
  const res = b.c.solve();
  assert.ok(Math.abs(res.comp.get(led.id).I) < 1e-4);
  assert.ok(Math.abs(res.comp.get(r.id).I) > Math.abs(ir0) * 1.3);
  const s = boardSummary(b.c, b.bb);
  assert.equal(s.bridge, 2);
});

test('kalkmış ped şeritten kopar; bacağa jumper kablo ile tamir edilir', () => {
  const { b, led, h } = stripLed();
  solderPerfect(b.c, b.bb);
  applyGrade(b.bb, h('G8'), 'burnt');
  assert.ok(Math.abs(b.c.solve().comp.get(led.id).I) < 1e-6);
  // LED katot bacağından G5 pedine kablo (G5 lehimli)
  b.wire({ id: led.id, t: 1 }, 'G5', 'blue');
  solderPerfect(b.c, b.bb, [h('G5')]);
  assert.ok(b.c.solve().comp.get(led.id).I > 0.005);
});

test('ısıtma adımı: delikteki bacak + LED aşırı ısıda yanar', () => {
  const { b, led, h } = stripLed();
  let res;
  for (let t = 0; t < 14; t += 0.05) res = heatHole(b.c, b.bb, h('E8'), { tip: 450, contact: true, feed: t > 2 && t < 3 }, 0.05);
  assert.equal(res.j.lifted, true);
  assert.ok(led.props.burned, 'LED bacağı aşırı ısındı');
  assert.ok(solderedLegs(b.c, led).length === 0, 'kalkmış ped lehimli sayılmaz');
  coolBoard(b.bb, 30);
  assert.ok(b.bb.props.joints[h('E8')].Tp < 40);
});

test('lehimli parça "sökülmeden" taşınamaz', () => {
  const { b, r } = stripLed();
  assert.equal(solderedLegs(b.c, r).length, 0);
  solderPerfect(b.c, b.bb);
  assert.equal(solderedLegs(b.c, r).length, 2);
});

test('PCB kitleri: bacaklar ızgaraya oturur, deliği paylaşan bacak yok', () => {
  for (const kit of Object.keys(KITS)) {
    const b = protoBench('pcbkit', { kit });
    const parts = placeKit(b);
    const occ = occupants(b.c, b.bb);
    let legs = 0;
    for (const p of Object.values(parts)) legs += b.c.terminalsOf(p).length;
    assert.equal(occ.size, legs, `${kit}: tüm bacaklar deliklerde`);
    for (const [, list] of occ) assert.equal(list.length, 1);
    const L = protoLayout(b.bb);
    for (const net of L.nets) assert.ok(net.length >= 2);
  }
});

test('555 flaşör kiti lehimlenince LED yanıp söner', () => {
  const b = protoBench('pcbkit', { kit: 'flasher' });
  const p = placeKit(b);
  const bat = b.c.addComponent('battery', { voltage: 9 }, { x: -8, z: 0 }, 1);
  b.c.addWire({ id: bat.id, t: 0 }, kitPad(b, '+'));
  b.c.addWire({ id: bat.id, t: 1 }, kitPad(b, '−'));
  const run = () => {
    const sim = new Simulation(b.c);
    let on = 0;
    let off = 0;
    for (let k = 0; k < 2500; k++) {
      sim.advance(1e-3);
      if (k % 25) continue;
      const I = sim.result?.comp.get(p.D1.id)?.I || 0;
      if (I > 0.003) on++;
      else off++;
    }
    return { on, off };
  };
  assert.equal(run().on, 0, 'lehimsiz kit çalışmaz');
  solderPerfect(b.c, b.bb);
  const r = run();
  assert.ok(r.on > 5 && r.off > 5, `LED yanıp sönmeli (${r.on}/${r.off})`);
});

test('lehim kartlarının delikleri sahne ızgarasında (0,5): ızgaraya bırakılan parça deliklere oturur', async () => {
  const { Circuit } = await import('../src/circuit.js');
  const boards = [
    ['perfboard', { size: '20x14' }],
    ['perfboard', { size: '30x20' }],
    ['stripboard', { size: '20x14' }],
    ...Object.keys(KITS).map((k) => ['pcbkit', { kit: k }]),
  ];
  const onGrid = (v) => Math.abs(v / 0.5 - Math.round(v / 0.5)) < 1e-9;
  for (const [type, props] of boards) {
    const L = protoLayout({ type, props });
    assert.ok(L.terms.every((t) => onGrid(t.x) && onGrid(t.z)), `${type} ${JSON.stringify(props)} ızgara dışı delik`);
    for (const part of ['resistor', 'led', 'capacitor']) {
      const c = new Circuit();
      c.addComponent(type, props, { x: 0, z: 0 });
      const p = c.addComponent(part, {}, { x: 0.5, z: -0.5 });
      new Simulation(c).ensureNet();
      const n = [...c.inserted.keys()].filter((k) => k.startsWith(`${p.id}`)).length;
      assert.equal(n, c.terminalsOf(p).length, `${part} → ${type}`);
      assert.ok(c.elev.get(p.id) > 0, `${part} kartın üstünde durmalı`);
    }
  }
});
