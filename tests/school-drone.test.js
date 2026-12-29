// Uçuş okulu: kod adımlarının çözümü adımı bitirir, başlangıç programı bitirmez; elle adımlar kumandayla uçulabilir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blocksHTML } from '../src/ui/blocks.js';
import { DRONE_SCHOOL, droneContext } from '../src/school/drone.js';
import { StepRun, stepsOf, usesIn } from '../src/school/engine.js';
import { generate, lint } from '../src/blockcode/gen.js';
import { BLOCKS, cleanProgram, walk } from '../src/blockcode/blocks.js';
import { MissionRun } from '../src/drone/mission.js';
import { DroneBody } from '../src/drone/dynamics.js';
import { FlightController, stepFlight } from '../src/drone/fc.js';
import { PRESETS } from '../src/drone/catalog.js';

const SEL = PRESETS[DRONE_SCHOOL.preset];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function runCode(step, which, seed = 7) {
  const kod = step.mode === 'kod';
  const state = kod
    ? { mode: 'kod', prog: null, own: which === 'sol' ? step.solCode(step.code) : step.code }
    : { mode: 'blok', prog: which === 'sol' ? step.sol : step.start, own: null };
  const g = kod ? null : generate(state.prog, { ok: true });
  const code = kod ? state.own : g.code;
  if (g) assert.deepEqual(g.warn, [], `${step.id} ${which}`);
  const mr = new MissionRun(SEL, step.scene, code, { victimSeed: seed });
  assert.equal(mr.error, null, `${step.id} ${which}: ${mr.error?.message}\n${code}`);
  const run = new StepRun(step);
  const uses = usesIn(state, code);
  for (let t = 0; t < step.scene.limit + 5 && !run.done && !run.failed && !mr.result; t += 0.05) {
    mr.step(0.05);
    run.tick(droneContext({ body: mr.body, fc: mr.fc, run: mr, state, code, uses }));
  }
  assert.equal(mr.error, null, `${step.id} ${which}: ${mr.error?.message}`);
  // görev motoru bittiği anda son durum bir kez daha denetlenir
  if (!run.done && !run.failed) run.tick(droneContext({ body: mr.body, fc: mr.fc, run: mr, state, code, uses }));
  return { run, mr };
}

/** Konum kipinde hedefe uçan kumanda: gövde eksenindeki hız çubukları */
function toward(x, X, Y, h = 3) {
  const dx = X - x.X;
  const dy = Y - x.Y;
  const f = dx * Math.cos(x.yaw) + dy * Math.sin(x.yaw);
  const r = dx * Math.sin(x.yaw) - dy * Math.cos(x.yaw);
  return { pitch: clamp(f * 0.25, -0.6, 0.6), roll: clamp(r * 0.25, -0.6, 0.6), yaw: 0, thr: 0.5 + clamp((h - x.h) * 0.3, -0.3, 0.3) };
}

const PILOT = {
  aski: (x) => toward(x, 0, 0),
  dort: (x) => {
    const P = [[7, 0], [0, 7], [-7, 0], [0, -7]];
    const i = [0, 1, 2, 3].find((k) => !x.mem.seen?.has(k)) ?? 0;
    return toward(x, ...P[i]);
  },
  burun: (x) => ({ ...toward(x, 0, 0), yaw: 0.5 }),
  ters: (x) => {
    if (!x.mem.back || Math.abs(x.turn) < 175) return { ...toward(x, 0, 0), yaw: 0.4 };
    return toward(x, ...(x.mem.seen?.has(0) ? [-8, -6] : [-8, 6]));
  },
  inis: (x, act) => {
    if (x.d(9, 5) < 0.25 && x.vh < 0.15) act.land = true;
    return toward(x, 9, 5);
  },
  ruzgar: (x, act) => {
    if (!x.mem.drift) return { pitch: 0, roll: 0, yaw: 0, thr: 0.5 };
    act.mode = 'pos';
    return toward(x, 0, 0);
  },
  aci: (x, act, m) => {
    // gözle gaz ayarı: yükseklik ve dikey hıza bakarak askı gazının çevresinde küçük düzeltme
    m.thr = clamp(m.uh + (4 - x.h) * 0.05 - x.vz * 0.12, 0, 1);
    return { pitch: 0, roll: 0, yaw: 0, thr: m.thr };
  },
};

/** Atölyedeki elle uçuş döngüsünün aynısı: düğmeyle kalkış, kalkış bitince adımın kipine dönüş */
function fly(step) {
  const wind = step.wind ? [-Math.sin((step.wind.dir * Math.PI) / 180) * step.wind.speed, 0, Math.cos((step.wind.dir * Math.PI) / 180) * step.wind.speed] : [0, 0, 0];
  const body = new DroneBody(SEL, { wind, gust: step.wind?.gust || 0, seed: 3 });
  body.obstacles = step.scene.obstacles();
  const fc = new FlightController(SEL);
  fc.setMode(step.mode);
  const run = new StepRun(step);
  const m = {};
  let after = false;
  let flown = false;
  for (let k = 0; k < 90 / 0.02 && !run.done && !run.failed; k++) {
    const x = droneContext({ body, fc, time: k * 0.02, flown });
    x.mem = run.mem;
    x.turn = (run._turn * 180) / Math.PI;
    if (k === 50) {
      assert.ok(fc.takeoff(3).ok, step.id);
      after = flown = true;
    }
    if (after && fc.navDone) {
      after = false;
      fc.setMode(step.mode);
      m.uh = fc.uh;
    }
    const auto = ['auto', 'land', 'rth'].includes(fc.mode);
    if (!auto) {
      const act = {};
      const rc = flown ? PILOT[step.id](x, act, m) : { thr: 0.5, roll: 0, pitch: 0, yaw: 0 };
      if (act.land) fc.land();
      else {
        if (act.mode) fc.setMode(act.mode);
        fc.setRC(rc);
      }
    } else fc.rc.t = fc.t;
    stepFlight(body, fc, 0.02);
    run.tick(droneContext({ body, fc, time: k * 0.02, flown }));
  }
  return run;
}

const only = process.env.STEP;
const steps = stepsOf(DRONE_SCHOOL).filter((s) => !only || only.split(',').includes(s.id));
const info = (s, run) => s.checks.map((c, i) => `${run.got[i] ? '✓' : '✗'} ${c.t} [${run.val[i]}]`).join(' · ');

for (const step of steps) {
  test(`${step.chapter.title} → ${step.title}`, () => {
    if (step.kip === 'el') {
      const run = fly(step);
      if (only) console.log(step.id, info(step, run), run.failed || '');
      assert.ok(run.done, `${step.id}: ${run.failed || info(step, run)}`);
      return;
    }
    for (const seed of step.scene.search ? [1, 7, 23, 40] : [7]) {
      const s = runCode(step, 'sol', seed);
      if (only) console.log(step.id, 'çözüm', s.mr.t.toFixed(1), info(step, s.run), s.run.failed || '');
      assert.ok(s.run.done, `${step.id} çözümü bitirmedi (${s.mr.t.toFixed(1)} s): ${s.run.failed || info(step, s.run)}`);
    }
    const a = runCode(step, 'start');
    if (only) console.log(step.id, 'başlangıç', a.mr.t.toFixed(1), info(step, a.run), a.run.failed || '');
    assert.ok(!a.run.done, `${step.id}: başlangıç programı adımı zaten bitiriyor`);
  });
}

test('uçuş okulu: kimlikler benzersiz, metinler ve ipuçları dolu, palet çözümü kapsıyor', () => {
  const all = stepsOf(DRONE_SCHOOL);
  assert.ok(all.length >= 20, `${all.length} adım`);
  assert.equal(new Set(all.map((s) => s.id)).size, all.length);
  for (const s of all) {
    assert.ok(s.title && s.en && s.goal && s.after, `${s.id}: başlık, hedef ya da açıklama eksik`);
    assert.ok(s.text.length >= 2 && s.hints.length >= 1, `${s.id}: anlatım ya da ipucu eksik`);
    assert.ok(s.checks.every((c) => c.t && c.f), s.id);
    if (!s.only) continue;
    for (const P of [s.start, s.sol]) {
      assert.deepEqual(cleanProgram(P, 'drone').start.length, P.start.length);
      walk(P, (b) => assert.ok(s.only.includes(b.t), `${s.id}: “${b.t}” palette yok`));
    }
    for (const k of s.only) assert.ok(BLOCKS.drone[k], `${s.id}: ${k}`);
    assert.deepEqual(lint(s.sol), [], s.id);
  }
});

test('uçuş okulu: anlatım blokları ekrana çizilebiliyor', () => {
  for (const s of stepsOf(DRONE_SCHOOL)) {
    const h = blocksHTML(s.text, new Set(), 'x');
    assert.ok(h.length > 80, s.id);
    assert.doesNotMatch(h, /undefined|NaN|\[object/, s.id);
  }
});
