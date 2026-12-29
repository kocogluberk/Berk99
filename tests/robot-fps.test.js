// Robotun davranışı kare hızına bağlı olmamalı: aynı program 25, 60 ve düzensiz karede aynı yolu gider.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';
import { createWorld } from '../src/robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors } from '../src/robot/bind.js';

function pose(name, track, steps, frame) {
  const c = PROJECTS.find((p) => p.name.startsWith(name)).build();
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = createWorld(track, worldOpts(map));
  applyMotors(w, c, map);
  let t = 0;
  for (let k = 0; t < steps - 1e-9; k++) {
    const dt = Math.min(frame(k), steps - t);
    t += dt;
    advanceWithRobot(sim, dt, w, c, map, { budgetMs: 1e9 });
  }
  return [w.robot.x, w.robot.z, w.robot.th];
}

for (const [name, track] of [['Duvar izleyen robot: PD', 'ada'], ['Tepede sabit hız', 'hillspeed']])
  test(`kare hızı sonucu değiştirmez: ${name}`, () => {
    const a = pose(name, track, 6, () => 0.04);
    for (const f of [() => 1 / 60, (k) => 0.02 + 0.031 * ((k * 7) % 5)]) {
      const b = pose(name, track, 6, f);
      b.forEach((v, i) => assert.ok(Math.abs(v - a[i]) < 1.5, `${name}: ${a} ≠ ${b}`)); // en çok bir dilimlik (≤ 10 ms) kayma
    }
  });
