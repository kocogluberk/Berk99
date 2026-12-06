import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RobotWorld, TRACKS, TRACK_IDS, ROBOT, lineOffsets } from '../src/robot/world.js';
import { autoMap, writeSensors, advanceWithRobot, motorVolts } from '../src/robot/bind.js';
import { ROBOT_PROJECTS } from '../src/presets-robot.js';
import { Simulation } from '../src/sim/simulation.js';

test('eşit gerilim: düz gider, ters gerilim: yerinde döner', () => {
  const w = new RobotWorld('free');
  w.step(2, 6, 6);
  assert.ok(w.robot.x > 80 && Math.abs(w.robot.z) < 1e-6, `x=${w.robot.x}`);
  assert.ok(Math.abs(w.robot.th) < 1e-9);
  w.reset();
  w.step(1, 6, -6);
  assert.ok(Math.hypot(w.robot.x, w.robot.z) < 1, 'yerinde dönmeli');
  assert.ok(w.robot.th > 1, 'sol tekerlek ileri → sağa (θ artar)');
});

test('ölü bölge: düşük gerilimde motor dönmez, işaret yönü belirler', () => {
  const w = new RobotWorld('free');
  w.step(1, 0.5, 0.5);
  assert.equal(w.robot.x, 0);
  w.step(1, -6, -6);
  assert.ok(w.robot.x < -20);
});

test('ultrason: önündeki duvara uzaklık', () => {
  const w = new RobotWorld('free'); // 400 × 260, başlangıç merkezde, +x yönünde
  const d = w.sonar(0);
  assert.ok(Math.abs(d - (200 - ROBOT.sonarAhead)) < 1, `d=${d}`);
  w.robot.th = Math.PI / 2; // +z'ye (aşağı) bakıyor
  assert.ok(Math.abs(w.sonar(0) - (130 - ROBOT.sonarAhead)) < 1);
  // sağ sensör (yön +90°): θ=0'da +z duvarı
  w.robot.th = 0;
  assert.ok(Math.abs(w.sonar(1) - (130 - (ROBOT.radius - 3))) < 1);
});

test('çizgi sensörleri: başlangıçta iki sensör çizginin iki yanında (beyaz)', () => {
  const w = new RobotWorld('oval', { lines: 2 });
  assert.deepEqual(w.lineSensors(), [false, false]);
  assert.deepEqual(lineOffsets(3), [-2.6, 0, 2.6]);
  assert.deepEqual(w.lineSensors(3), [false, true, false]);
  w.robot.z -= 2.2; // θ=π: araç sağa (−z) kayar → sol sensör çizgiye gelir
  assert.deepEqual(w.lineSensors(2), [true, false]);
});

test('çarpışma: duvarın içine giremez, bir kez sayılır', () => {
  const w = new RobotWorld('free');
  w.step(6, 6, 6);
  assert.ok(w.robot.x <= 200 - ROBOT.radius + 0.01, `x=${w.robot.x}`);
  assert.equal(w.stats.collisions, 1);
});

test('tur sayacı ve labirent hedefi', () => {
  const w = new RobotWorld('oval');
  // çizgiyi elle takip ettir: noktaları sırayla ziyaret
  const pts = TRACKS.oval.lines[0].pts;
  for (let k = 0; k < 2; k++)
    for (const [x, z] of pts) {
      w.robot.x = x;
      w.robot.z = z;
      w.step(0.05, 0, 0);
    }
  assert.ok(w.stats.laps >= 1, `tur=${w.stats.laps}`);
  const m = new RobotWorld('maze');
  m.robot.x = TRACKS.maze.goal.x;
  m.robot.z = TRACKS.maze.goal.z;
  m.step(0.01, 0, 0);
  assert.ok(m.stats.goal && m.done());
  assert.ok(TRACK_IDS.includes('eight'));
});

test('eşleme ve sensör yazma', () => {
  const c = ROBOT_PROJECTS[0].build();
  const map = autoMap(c);
  assert.ok(map.left && map.right && map.left !== map.right);
  assert.equal(map.lines.length, 2);
  const w = new RobotWorld('oval', { lines: 2 });
  w.robot.z -= 2.2;
  assert.equal(writeSensors(w, c, map), true);
  assert.equal(c.components.find((x) => x.id === map.lines[0]).props.obstacle, false); // siyah → OUT HIGH
  assert.equal(writeSensors(w, c, map), false);
  assert.equal(motorVolts(null, map.left), 0);
});

function runProject(i, secs) {
  const p = ROBOT_PROJECTS[i];
  const c = p.build();
  const sim = new Simulation(c);
  const map = autoMap(c);
  const w = new RobotWorld(p.robot.track, { lines: map.lines.length, sonars: map.sonars.length });
  for (let k = 0; k < secs * 30 && !(w.done() && w.track.id !== 'obstacles'); k++) advanceWithRobot(sim, 1 / 30, w, c, map, { budgetMs: 1e9 });
  const st = sim.states.get(c.components[0].id);
  assert.equal(st?.error ?? null, null, `${p.name}: ${st?.error?.message}`);
  return w;
}

test('çizgi izleyen robot ovali 40 s içinde turlar', () => {
  const w = runProject(0, 40);
  assert.ok(w.done(), JSON.stringify(w.stats));
  assert.equal(w.stats.collisions, 0);
});

test('labirent çözen robot çıkışa ulaşır', () => {
  const w = runProject(2, 40);
  assert.ok(w.stats.goal, JSON.stringify(w.stats));
  assert.equal(w.stats.collisions, 0);
});

test('engelden kaçan robot 60 s çarpmadan dolaşır', () => {
  const w = runProject(1, 61);
  assert.ok(w.done(), JSON.stringify(w.stats));
});
