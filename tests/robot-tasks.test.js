// Görev pistleri: kurallar (ışık, düşme, itme, söndürme) ve kısa süren yeni robot projeleri.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, TRACKS } from '../src/robot/world.js';
import { TASK_TRACKS, lightState } from '../src/robot/tasks.js';
import { MAZE, floodDist } from '../src/robot/maze-cells.js';
import { ROBOT2_PROJECTS, ROBOT2_META } from '../src/presets-robot2.js';
import { PROJECTS } from '../src/projects.js';
import { runRobot } from './robot-kit.js';

const proj = (track) => ROBOT2_PROJECTS.find((p) => p.robot.track === track);
const solve = (track, secs, opt) => runRobot(proj(track).build(), track, secs, opt);
const code = (c, from, to) => {
  const u = c.components.find((x) => x.type === 'uno');
  assert.ok(u.props.code.includes(from), `kodda yok: ${from}`);
  u.props.code = u.props.code.replace(from, to);
  return c;
};

test('görev pistleri: her pistin bir projesi, bilgisi ve hedef metni var', () => {
  for (const [id, tr] of Object.entries(TASK_TRACKS)) {
    assert.equal(TRACKS[id], tr);
    assert.ok(tr.goalText.length > 30, id);
    const p = proj(id);
    assert.ok(p, `${id}: proje yok`);
    assert.ok(PROJECTS.includes(p), `${p.name}: katalogda yok`);
    assert.ok(ROBOT2_META[p.name]?.desc.length > 60, p.name);
    const w = createWorld(id, {});
    w.reset();
    assert.equal(w.done(), false, `${id}: başlamadan bitmiş görünüyor`);
  }
});

test('trafik ışığı: yeşil → sarı → kırmızı sırası ve kırmızıda geçiş ihlali', () => {
  const L = { times: [6, 2, 6], phase: 0 };
  assert.deepEqual([0, 5.9, 6.1, 7.9, 8.1, 13.9, 14.1].map((t) => lightState(L, t)), ['green', 'green', 'yellow', 'yellow', 'red', 'red', 'green']);
  // ışığa bakmayan robot: dur komutu kaldırılınca ihlal sayılır, görev tamamlanmaz
  const w = createWorld('trafik', { lines: 2 });
  w.reset();
  const A = w.track.lights[0];
  w.stats.time = 9; // A kırmızı
  Object.assign(w.robot, { x: A.x + 5, z: A.z, th: 0, v: 0 });
  w.step(0.01);
  w.robot.x = A.x + 9.5;
  w.step(0.01);
  assert.equal(w.stats.violations, 1);
});

test('masa: kenarı geçen robot düşer ve donar', () => {
  const w = createWorld('masa', { lines: 2 });
  w.reset();
  w.robot.x = 84;
  w.step(0.01);
  assert.equal(w.fell, true);
  const x = w.robot.x;
  for (let i = 0; i < 20; i++) w.step(0.01);
  assert.equal(w.robot.x, x);
  assert.equal(w.done(), false);
});

test('mum: fan yakın ve tam karşıdayken söndürür, uzaktan söndürmez', () => {
  const w = createWorld('yangin', { flames: 2, fan: true });
  w.reset();
  const f = w.flames[0];
  const blow = (d, off, secs) => {
    f.lit = true;
    f.heat = 1;
    Object.assign(w.robot, { x: f.x - d, z: f.z, th: off, v: 0, w: 0 });
    w.act.fan = true;
    for (let i = 0; i < secs * 100; i++) w.step(0.01);
    return f.lit;
  };
  assert.equal(blow(60, 0, 2), true, 'uzaktan');
  assert.equal(blow(28, 0.8, 2), true, 'yan bakarken');
  assert.equal(blow(28, 0, 1.5), false, 'karşıda');
});

test('mikro fare labirenti: her hücre hedefe bağlı, en kısa yol keşiften kısa', () => {
  const D = floodDist();
  const all = D.flat ? D.flat() : [...D];
  assert.equal(all.length, MAZE.n * MAZE.n);
  assert.ok(all.every((d) => d < 60), 'ulaşılamayan hücre');
});

test('düz gitme: enkoderle eşitlenen robot koridoru geçer; eşitleme kapalıyken duvara çarpar', () => {
  const x = solve('kosu', 12);
  assert.ok(x.w.done(), JSON.stringify(x.w.stats));
  const c = code(proj('kosu').build(), 'const bool ESITLE = true;', 'const bool ESITLE = false;');
  const y = runRobot(c, 'kosu', 10);
  assert.ok(y.w.stats.collisions > 0 && !y.w.done());
});

test('yamuk profil: 200 cm’de ≤ 2,5 cm hatayla durur; sert ivme cilalı zeminde ölçümü bozar', () => {
  const x = solve('cetvel', 10);
  assert.ok(x.w.done(), JSON.stringify(x.w.stats));
  assert.ok(Math.abs(x.w.stats.stopErr) <= 2.5);
  const src = proj('cetvel').build().components.find((k) => k.type === 'uno').props.code;
  const m = src.match(/IVME = (\d+)/);
  const y = runRobot(code(proj('cetvel').build(), m[0], 'IVME = 200'), 'cetvel', 10);
  assert.ok(!y.w.done(), JSON.stringify(y.w.stats));
});

test('duvar izleme: L adanın çevresini çarpmadan dolaşır', () => {
  const x = solve('ada', 30);
  assert.ok(x.w.done(), JSON.stringify(x.w.stats));
});

test('saf takip: çizgisiz rotayı 6 cm’den az sapmayla bitirir', () => {
  const x = solve('rota', 20);
  assert.ok(x.w.done(), JSON.stringify(x.w.stats));
  assert.ok(x.w.stats.pathErr < 6);
});

test('ringi boşalt: altı kutu da çizginin dışına çıkar', () => {
  const x = solve('kutular', 50);
  assert.ok(x.w.done(), JSON.stringify(x.w.stats));
});

test('kendi kendine ayar: tur hatası ilk turun %70’ine iner', () => {
  const x = solve('ayar', 60);
  assert.ok(x.w.done(), JSON.stringify(x.w.stats));
});

test('depo: şeritleri sayar, 3 → 1 → 4 siparişini götürür', () => {
  const x = solve('depo', 45);
  assert.ok(x.w.done(), JSON.stringify(x.w.stats));
});
