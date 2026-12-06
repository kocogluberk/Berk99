import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeTrack, toWorldTrack, saveTrack, loadTracks, deleteTrack, exportTrack, importTrack, addResult, leaderboard, GhostRecorder, ghostAt, saveGhost, loadGhost, memoryStore, codeSummary } from '../src/robot/tracks.js';
import { registerTrack, unregisterTrack, RobotWorld, SCENES } from '../src/robot/world.js';

const SAMPLE = {
  name: 'Deneme <b>',
  kind: 'line',
  size: { w: 300, h: 200 },
  lines: [{ pts: [[-100, -50], [100, -50], [100, 50], [-100, 50]], closed: true }],
  walls: [[0, -100, 0, -80]],
  boxes: [{ x: 50, z: 0, w: 20, h: 20 }],
  zones: [{ x: 0, z: 50, w: 14, h: 14, color: '#d2282d' }, { x: -60, z: -50, w: 30, h: 20, color: '#9ed3ff', mu: 0.25 }],
  ramps: [{ x: 0, z: -50, w: 60, d: 40, h: 5, dir: 0 }],
  start: { x: -60, z: -50, th: 0 },
  checks: [{ x: 100, z: 0, r: 15 }],
};

test('pist temizleme: sınırlar, kötü değerler, HTML ayıklama', () => {
  const t = sanitizeTrack({ ...SAMPLE, size: { w: 1e6, h: 'x' }, lines: [{ pts: [[1e9, NaN], [0, 0]] }], zones: [{ color: 'javascript:1' }] }, 'u_a');
  assert.equal(t.size.w, 600);
  assert.equal(t.size.h, 200);
  assert.deepEqual(t.lines[0].pts[0], [300, 0]);
  assert.equal(t.zones[0].color, '#9ed3ff');
  assert.equal(t.name, 'Deneme b');
  assert.equal(t.id, 'u_a');
});

test('dünya pisti: çerçeve + engel duvarları, renk bölgesi RGB, kaygan bölge μ, kontrol noktalı tur', () => {
  const wt = registerTrack({ ...SAMPLE, id: 'u_test' });
  assert.equal(wt.walls.length, 4 + 1 + 4);
  assert.deepEqual(wt.zones[0].rgb, [210, 40, 45]);
  assert.equal(wt.zones[1].mu, 0.25);
  assert.ok(SCENES.u_test);
  const w = new RobotWorld('u_test');
  assert.equal(w.ground(-60, -50).mu, 0.25);
  assert.ok(w.ground(0, -50).h > 0, 'rampa');
  assert.deepEqual(w.colorAt(0, 45), [210, 40, 45]);
  // çizgiyi elle dolaş: kontrol noktasından geçmeden tur sayılmaz
  const pts = [];
  for (const [a, b] of [[[-100, -50], [100, -50]], [[100, -50], [100, 50]], [[100, 50], [-100, 50]], [[-100, 50], [-100, -50]]]) for (let i = 0; i < 20; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / 20, a[1] + ((b[1] - a[1]) * i) / 20]);
  const tour = (wd, skip) => {
    for (let k = 0; k < 2; k++)
      for (const [x, z] of pts) {
        wd.robot.x = x;
        wd.robot.z = skip && x > 80 ? z + (z > -45 && z < 45 ? 20 : 0) : z;
        wd.step(0.05, 0, 0);
      }
  };
  tour(w, false);
  assert.ok(w.stats.laps >= 1 && w.done(), JSON.stringify(w.stats));
  assert.ok(w.raceTime() > 0);
  unregisterTrack('u_test');
  assert.equal(SCENES.u_test, undefined);
  assert.match(toWorldTrack(SAMPLE).goalText, /kontrol noktasıyla bir tur/);
});

test('depolama: kaydet, listele, dışa/içe aktar, sil', () => {
  const st = memoryStore();
  const a = saveTrack(st, { ...SAMPLE, id: 'u_1' });
  saveTrack(st, { ...SAMPLE, id: 'u_2', name: 'İkinci' });
  assert.deepEqual(loadTracks(st).map((t) => t.id), ['u_2', 'u_1']);
  const json = exportTrack(a);
  const b = importTrack(json);
  assert.notEqual(b.id, a.id);
  assert.deepEqual(b.lines, a.lines);
  assert.throws(() => importTrack('{bozuk'), /JSON/);
  assert.throws(() => importTrack('{"x":1}'), /bulunamadı/);
  addResult(st, 'u_1', { time: 5 });
  deleteTrack(st, 'u_1');
  assert.deepEqual(loadTracks(st).map((t) => t.id), ['u_2']);
  assert.deepEqual(leaderboard(st, 'u_1'), []);
  const bad = { getItem: () => { throw new Error('kapalı'); }, setItem: () => { throw new Error('dolu'); } };
  assert.deepEqual(loadTracks(bad), []);
  assert.doesNotThrow(() => saveTrack(bad, SAMPLE));
});

test('skor tablosu: süreye göre sıralı ilk 10, sıra numarası', () => {
  const st = memoryStore();
  for (const t of [12, 9, 15, 11, 30, 8, 14, 13, 16, 17, 18]) addResult(st, 'oval', { time: t, code: '// x' });
  const r = addResult(st, 'oval', { time: 10.5, code: codeSummary('// Hızlı robot\nvoid setup(){}') });
  assert.equal(r.rank, 3);
  const lb = leaderboard(st, 'oval');
  assert.equal(lb.length, 10);
  assert.deepEqual(lb.slice(0, 4).map((x) => x.time), [8, 9, 10.5, 11]);
  assert.equal(lb[2].code, 'Hızlı robot');
  assert.equal(addResult(st, 'oval', { time: 99 }).rank, null);
});

test('hayalet tur: kayıt, ara değer, yalnızca daha hızlı koşu saklanır', () => {
  const rec = new GhostRecorder();
  for (let i = 0; i <= 100; i++) rec.push(i * 0.01, { x: i, z: 0, th: 0 });
  assert.equal(rec.samples.length, 21); // 0,05 s'de bir
  const p = ghostAt(rec.samples, 0.525);
  assert.ok(Math.abs(p.x - 52.5) < 0.6, JSON.stringify(p));
  assert.equal(ghostAt(rec.samples, 5).ended, true);
  assert.equal(ghostAt([], 1), null);
  // açı ara değeri en kısa yoldan (π sınırı)
  const q = ghostAt([[0, 0, 0, 3.1], [1, 0, 0, -3.1]], 0.5);
  assert.ok(Math.abs(Math.abs(q.th) - Math.PI) < 0.05, `${q.th}`);
  const st = memoryStore();
  assert.equal(saveGhost(st, 'oval', 10, rec.samples), true);
  assert.equal(saveGhost(st, 'oval', 12, rec.samples), false);
  assert.equal(saveGhost(st, 'oval', 9, rec.samples.slice(0, 5)), true);
  assert.equal(loadGhost(st, 'oval').samples.length, 5);
});
