// Görev pistleri: uzun süren yeni robot projeleri (labirent, itfaiye, teslimat).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROBOT2_PROJECTS } from '../src/presets-robot2.js';
import { runRobot } from './robot-kit.js';

const solve = (track, secs) => runRobot(ROBOT2_PROJECTS.find((p) => p.robot.track === track).build(), track, secs);
for (const [track, secs, note] of [
  ['mikrofare', 90, 'ikinci tur birinciden kısa sürer'],
  ['yangin', 100, 'üç mumu da söndürür'],
  ['teslimat', 90, 'iki seferi kuralları çiğnemeden bitirir'],
])
  test(`${track}: ${note}`, () => {
    const x = solve(track, secs);
    assert.ok(x.w.done(), JSON.stringify(x.w.stats).slice(0, 400));
  });
