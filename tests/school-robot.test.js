// Robot okulu: her adımın çözümü simülatörde adımı bitirir, başlangıç programı bitirmez.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blocksHTML } from '../src/ui/blocks.js';
import { ROBOT_SCHOOL, robotContext } from '../src/school/robot.js';
import { StepRun, stepsOf, usesIn } from '../src/school/engine.js';
import { schoolRobot } from '../src/school/robots.js';
import { robotProfile } from '../src/blockcode/profile.js';
import { generate, lint } from '../src/blockcode/gen.js';
import { BLOCKS, cleanProgram, walk } from '../src/blockcode/blocks.js';
import { runRobot } from './robot-kit.js';

export function runStep(step, which) {
  const c = schoolRobot(step.bot);
  if (step.volts) c.components.find((x) => x.type === 'battery').props.voltage = step.volts;
  const prof = robotProfile(c);
  const board = c.components.find((x) => x.type === 'uno');
  let code;
  let state = { mode: step.mode === 'kod' ? 'kod' : 'blok', prog: which === 'sol' ? step.sol : step.start, own: null };
  if (step.code) {
    code = which === 'sol' ? step.solCode(step.code) : step.code;
    state = { mode: 'kod', prog: null, own: code };
  } else {
    const g = generate(state.prog, prof);
    if (which === 'sol') assert.deepEqual(g.warn, [], `${step.id}: eksik parça`);
    code = g.code;
  }
  board.props.code = code;
  const run = new StepRun(step);
  const uses = usesIn(state, code);
  const r = runRobot(c, step.track, step.secs, {
    each: (x) => run.tick(robotContext({ w: x.w, sim: x.sim, board, map: x.map, state, code, uses })),
    until: () => run.done || run.failed,
  });
  return { run, t: r.t, r };
}

const only = process.env.STEP;
const steps = stepsOf(ROBOT_SCHOOL).filter((s) => !only || only.split(',').includes(s.id));

for (const step of steps) {
  test(`${step.chapter.title} → ${step.title}`, () => {
    const s = runStep(step, 'sol');
    const info = step.checks.map((c, i) => `${s.run.got[i] ? '✓' : '✗'} ${c.t} [${s.run.val[i]}]`).join(' · ');
    if (only) console.log(step.id, 'çözüm', s.t.toFixed(2), info, s.run.failed || '');
    assert.ok(s.run.done, `${step.id} çözümü bitirmedi (${s.t.toFixed(1)} s): ${s.run.failed || info}`);
    const a = runStep({ ...step, secs: Math.min(step.secs, 45) }, 'start');
    if (only) console.log(step.id, 'başlangıç', a.t.toFixed(2), a.run.val.join(' | '), a.run.failed || '');
    assert.ok(!a.run.done, `${step.id}: başlangıç programı adımı zaten bitiriyor`);
  });
}

test('robot okulu: kimlikler benzersiz, metinler ve ipuçları dolu, palet çözümü kapsıyor', () => {
  const all = stepsOf(ROBOT_SCHOOL);
  assert.ok(all.length >= 20, `${all.length} adım`);
  assert.equal(new Set(all.map((s) => s.id)).size, all.length);
  for (const s of all) {
    assert.ok(s.title && s.en && s.goal && s.after, `${s.id}: başlık, hedef ya da açıklama eksik`);
    assert.ok(s.text.length >= 2 && s.hints.length >= 1, `${s.id}: anlatım ya da ipucu eksik`);
    assert.ok(s.checks.every((c) => c.t && c.f), s.id);
    if (!s.only) continue;
    for (const P of [s.start, s.sol]) {
      assert.deepEqual(cleanProgram(P, 'robot').loop.length, P.loop.length);
      walk(P, (b) => assert.ok(s.only.includes(b.t), `${s.id}: “${b.t}” palette yok`));
    }
    for (const k of s.only) assert.ok(BLOCKS.robot[k], `${s.id}: ${k}`);
    assert.deepEqual(lint(s.sol), [], s.id);
  }
});

test('robot okulu: anlatım blokları ekrana çizilebiliyor', () => {
  for (const s of stepsOf(ROBOT_SCHOOL)) {
    const h = blocksHTML(s.text, new Set(), 'x');
    assert.ok(h.length > 80, s.id);
    assert.doesNotMatch(h, /undefined|NaN|\[object/, s.id);
  }
});
