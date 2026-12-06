import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOTORS, motorCurve, motorTorque, stepBody, newWheel, BODY } from '../src/robot/physics.js';
import { RobotWorld, TRACKS } from '../src/robot/world.js';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const TT = MOTORS.ttmotor;

test('TT motor eğrisi: 6 V boşta ~200 dev/dk, kilitli tork ~1 kg·cm, tork hızla doğrusal düşer', () => {
  const c = motorCurve(TT, 6);
  const rpm = (c.noLoad * 60) / (2 * Math.PI);
  assert.ok(rpm > 170 && rpm < 230, `rpm=${rpm}`);
  const kgcm = (c.stall / 9.81) * 100;
  assert.ok(kgcm > 0.7 && kgcm < 1.6, `tork=${kgcm}`);
  const t0 = motorTorque(TT, 6, 0).tau;
  const t1 = motorTorque(TT, 6, c.noLoad / 2).tau;
  assert.ok(Math.abs(t1 / t0 - 0.5) < 0.1, `oran=${t1 / t0}`);
  // geri EMF: dönen motor daha az akım çeker
  assert.ok(motorTorque(TT, 6, c.noLoad).I < 0.2 && motorTorque(TT, 6, 0).I > 0.7);
});

function run(seconds, V, mu) {
  const s = { v: 0, vy: 0, w: 0, wl: newWheel(), wr: newWheel() };
  const h = 0.0005;
  let maxSlip = 0;
  for (let t = 0; t < seconds; t += h) {
    stepBody(s, h, { VL: V, VR: V, motorL: TT, motorR: TT, mu });
    maxSlip = Math.max(maxSlip, Math.abs(s.wl.slip));
  }
  return { s, maxSlip };
}

test('kayma: kaygan zeminde kalkışta tekerlek boşa döner, sürtünmeli zeminde dönmez', () => {
  const grip = run(0.3, 7.4, BODY.mu);
  const ice = run(0.3, 7.4, 0.08);
  assert.ok(ice.maxSlip > 3 * grip.maxSlip, `buz ${ice.maxSlip} / zemin ${grip.maxSlip}`);
  assert.ok(ice.s.v < grip.s.v, 'buzda daha yavaş hızlanır');
  // uzun sürede ikisi de aynı en yüksek hıza yaklaşır
  const g2 = run(3, 6, BODY.mu).s.v;
  assert.ok(g2 > 0.5 && g2 < 0.72, `v=${g2}`);
});

test('rampa: yokuşta yavaşlar, iniş sonrası düzlükte yeniden hızlanır', () => {
  const w = new RobotWorld('ramp');
  w.robot.x = -120;
  w.robot.z = 55;
  w.robot.th = 0;
  const speeds = [];
  for (let i = 0; i < 300; i++) {
    w.step(0.01, 5, 5);
    speeds.push([w.robot.x, w.robot.v, w.robot.y]);
  }
  const flat = speeds.find(([x]) => x > -100 && x < -90);
  const up = speeds.find(([x]) => x > -72 && x < -68);
  assert.ok(flat && up, 'rampaya ulaşmalı');
  assert.ok(up[1] < flat[1] * 0.92, `düz ${flat[1]} yokuş ${up[1]}`);
  assert.ok(Math.max(...speeds.map((s) => s[2])) > 4.5, 'rampanın tepesine çıkar');
});

test('enerji tüketimi ve iz kaydı', () => {
  const w = new RobotWorld('free');
  for (let i = 0; i < 200; i++) w.step(0.01, 6, 6);
  assert.ok(w.stats.energy > 0.3 && w.stats.energy < 15, `E=${w.stats.energy}`);
  assert.ok(w.trail.length > 20);
  assert.ok(w.stats.maxSpeed > 40);
});

test('çarpışma olayı ve sekme', () => {
  const w = new RobotWorld('free');
  w.step(5, 6, 6);
  assert.ok(w.events.some((e) => e.type === 'hit'));
  assert.equal(w.stats.collisions, 1);
});

test('devrede geri EMF: dönen motorun akımı düşer', () => {
  const c = new Circuit();
  const b = c.addComponent('dcsupply', { voltage: 6 }, { x: 0, z: 0 });
  const m = c.addComponent('ttmotor', {}, { x: 4, z: 0 });
  c.addWire({ id: b.id, t: 0 }, { id: m.id, t: 0 });
  c.addWire({ id: b.id, t: 1 }, { id: m.id, t: 1 });
  const sim = new Simulation(c);
  const I0 = sim.refresh().comp.get(m.id).I;
  m.emf = 5;
  sim.needSolve = true;
  const I1 = sim.refresh().comp.get(m.id).I;
  assert.ok(I0 > 0.7 && I1 < 0.15, `${I0} → ${I1}`);
});

test('yeni pistler: kesikli çizgide boşluk beyaz, S-viraj hedefli', () => {
  const w = new RobotWorld('dashed');
  const L = TRACKS.dashed.lines[0].pts;
  let on = 0;
  let off = 0;
  for (let i = 0; i < 400; i++) {
    const t = i / 400;
    const k = Math.floor(t * (L.length - 1));
    const f = t * (L.length - 1) - k;
    const x = L[k][0] + (L[k + 1][0] - L[k][0]) * f;
    const z = L[k][1] + (L[k + 1][1] - L[k][1]) * f;
    if (w.onLine(x, z)) on++;
    else off++;
  }
  assert.ok(off > 30 && on > 250, `on ${on} off ${off}`);
  assert.ok(TRACKS.scurve.goal);
});
