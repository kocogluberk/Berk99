// Görev pistleri: uzun süren yeni robot projeleri (çizim, masa, trafik, ızgara).
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROBOT2_PROJECTS } from '../src/presets-robot2.js';
import { runRobot } from './robot-kit.js';

const solve = (track, secs) => runRobot(ROBOT2_PROJECTS.find((p) => p.robot.track === track).build(), track, secs);
for (const [track, secs, note] of [
  ['kalem', 50, 'evin en az %92’sini çizer'],
  ['masa', 80, 'düşmeden masanın %60’ını süpürür'],
  ['trafik', 70, 'iki turda kırmızıda hiç geçmez'],
  ['izgara', 50, 'üç koordinatı gezip (0,0)’a döner'],
])
  test(`${track}: ${note}`, () => {
    const x = solve(track, secs);
    assert.ok(x.w.done(), JSON.stringify(x.w.stats).slice(0, 400));
  });
