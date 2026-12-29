// Seviye 20, yeni dersler (20.17–20.23): "yap" adımları dersin çözüm koduyla geçer; eksik kod ilk adımdaki sorunu
// gösterir ve sonraki adımları geçmez. Anlatım ve soruların okuduğu ölçülmüş değerler (OLC, IZ) yeniden ölçülür.
// ONLY=l20-rota → yalnız o ders. PRINT=1 → ölçülen değerleri yazar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { OLC, wallRms } from '../src/lessons/l20.js';
import { D17_IZ, D18_IZ, IZ } from '../src/lessons/l20.theory.js';
import { ROBOT2_CODE, ROBOT2_META } from '../src/presets-robot2.js';
import { advanceWithRobot, applyMotors, autoMap, worldOpts } from '../src/robot/bind.js';
import { createWorld } from '../src/robot/world.js';
import { Simulation } from '../src/sim/simulation.js';

const L = (id) => LESSONS.find((l) => l.id === id);
const only = process.env.ONLY;
const lessonTest = (id, name, fn) => (only && !id.startsWith(only) ? null : test(`${id}: ${name}`, async () => {
  try { await fn(L(id)); } finally { delete globalThis.__robotWorld; }
}));

/** Dersin devresini kendi pistinde çalıştırır; code verilmezse dersin başlangıç kodu. Dünya globalThis.__robotWorld olur. */
function inWorld(lesson, code, secs, until) {
  const circuit = lesson.setup();
  const uno = circuit.components.find((k) => k.type === 'uno');
  if (code) uno.props.code = code;
  const sim = new Simulation(circuit);
  const map = autoMap(circuit);
  const w = createWorld(lesson.world.robot, worldOpts(map));
  applyMotors(w, circuit, map);
  globalThis.__robotWorld = w;
  const iz = [];
  for (let k = 0; k < secs * 25; k++) {
    advanceWithRobot(sim, 1 / 25, w, circuit, map, { budgetMs: 1e9 });
    const err = sim.states.get(uno.id).error;
    assert.ok(!err, `satır ${err?.line}: ${err?.message}`);
    iz.push({ t: w.stats.time, x: w.robot.x, z: w.robot.z, v: w.robot.v });
    if (until?.(w, () => (sim.states.get(uno.id).serial || []).map(String))) break;
  }
  return { circuit, sim, w, iz, stats: w.stats, serial: (sim.states.get(uno.id).serial || []).map(String), code: uno.props.code };
}
/** Kodda parça değiştir; parça yoksa test düşer. */
const edit = (code, ...pairs) => pairs.reduce((s, [a, b]) => {
  assert.ok(s.includes(a), `kodda yok: ${a}`);
  return s.replace(a, () => b);
}, code);
const near = (got, want, tol, what) => {
  if (process.env.PRINT) console.log(what, '=', Number(got.toPrecision(5)), 'yazılan', want);
  assert.ok(Math.abs(got - want) <= tol, `${what}: ölçülen ${got}, yazılan ${want}`);
};
/** Kaydedilmiş izin her noktası, ölçülen izden en çok tol cm uzak olmalı. */
const sameTrail = (pts, iz, tol, what) => {
  const far = pts.map(([x, z]) => Math.min(...iz.map((q) => Math.hypot(q.x - x, q.z - z))));
  assert.ok(Math.max(...far) < tol, `${what}: iz ${Math.max(...far).toFixed(1)} cm kaymış`);
};
const codeSteps = (l) => l.steps.filter((s) => s.code);
/** Başlangıç kodu çözümden farklı ve eksiği işaretli olmalı (proje kodu değişip parça bulunamazsa burada anlaşılır). */
const stubOk = (l, solution) => {
  const code = l.setup().components.find((k) => k.type === 'uno').props.code;
  assert.notEqual(code, solution, 'başlangıç kodu çözümle aynı');
  assert.match(code, /TODO/, 'başlangıç kodunda TODO yok');
};

test('yedi yeni proje kendi dersine bağlı', () => {
  const want = { 'Duvar izleyen': 'l20-duvar', 'Yamuk hız profili': 'l20-profil', 'Izgarada koordinata': 'l20-izgara' };
  for (const [p, id] of Object.entries(want)) {
    const name = Object.keys(ROBOT2_META).find((n) => n.startsWith(p));
    assert.equal(ROBOT2_META[name].lesson, id, name);
    assert.ok(L(id), id);
  }
});

lessonTest('l20-duvar', 'eksik kod çarpar, iki kod görevi geçer, ölçülen değerler tutar', (l) => {
  const [c1, c2] = codeSteps(l);
  stubOk(l, c1.solution);
  assert.notEqual(c2.solution, c1.solution);
  const s = inWorld(l, null, 12);
  assert.ok(l.steps[0].check(s), 'eksik kod ilk köşede çarpmalı');
  assert.ok(!c1.check(s) && !c2.check(s));
  const a = inWorld(l, c1.solution, 18, (w) => w.stats.goal);
  assert.ok(c1.check(a), 'KD = 90 ile tur çarpmadan bitmeli');
  assert.ok(!c2.check(a), 'KD = 90, 3 cm’lik son görevi geçmemeli');
  near(wallRms(a.w), OLC.duvar.rms[90], 0.15, 'KD = 90 sapma');
  const b = inWorld(l, c2.solution, 19, (w) => w.stats.goal);
  assert.ok(c2.check(b), 'KD = 600 son görevi geçmeli');
  near(wallRms(b.w), OLC.duvar.rms[600], 0.15, 'KD = 600 sapma');
  sameTrail(IZ.ada600, b.iz, 3, 'KD = 600');
  const wall = (iz) => iz.filter((q) => q.z < -49 && q.x > -5 && q.x < 65);
  const same = (kd, iz) => {
    for (const [x, d] of D17_IZ[kd]) {
      const q = wall(iz).reduce((p, r) => (Math.abs(r.x - x) < Math.abs(p.x - x) ? r : p));
      near(-46 - q.z, d, 1.5, `KD = ${kd}, x = ${x}: sonar`);
    }
  };
  same(90, a.iz);
  same(600, b.iz);
  for (const kd of [0, 200, 300, 450, 850]) {
    const r = inWorld(l, edit(c1.solution, ['KD = 90', `KD = ${kd}`]), 12, (w) => w.robot.z < -49 && w.robot.x > 62);
    near(wallRms(r.w), OLC.duvar.rms[kd], 0.15, `KD = ${kd} sapma`);
    if (kd) continue;
    same(0, r.iz);
    const p = wall(r.iz);
    const lo = p.filter((q) => q.x < 30).reduce((m, q) => (q.z > m.z ? q : m));
    const hi = p.filter((q) => q.t > lo.t).reduce((m, q) => (q.z < m.z ? q : m));
    near(lo.t, OLC.duvar.dip, 0.05, 'dip anı');
    near(hi.t, OLC.duvar.tepe, 0.05, 'tepe anı');
  }
});

lessonTest('l20-profil', 'profilsiz robot çizgiyi aşar, iki kod görevi geçer, ölçülen değerler tutar', (l) => {
  const [c1, c2] = codeSteps(l);
  stubOk(l, c1.solution);
  assert.notEqual(c2.solution, c1.solution);
  const dur = (w) => w.stats.still > 0.7 && w.stats.distance > 100;
  const P = OLC.profil;
  const same = (r, o, what) => {
    near(r.stats.stopErr, o.err, 0.1, `${what}: durma hatası`);
    near(r.stats.time - r.stats.still, o.t, 0.05, `${what}: durma süresi`);
  };
  const s = inWorld(l, null, 9, dur);
  assert.ok(l.steps[0].check(s), 'profilsiz robot 2,5 cm’den fazla aşmalı');
  assert.ok(!c1.check(s) && !c2.check(s));
  same(s, P.ani, 'profilsiz');
  const at = (t) => s.iz.reduce((p, q) => (Math.abs(q.t - t) < Math.abs(p.t - t) ? q : p)).v;
  for (const [t, v] of D18_IZ.govde) near(at(t), v, t ? 1 : 9, `profilsiz gövde hızı ${t} s`);
  const a = inWorld(l, c1.solution, 9, dur);
  assert.ok(c1.check(a), 'ilk çözüm ilk görevi geçmeli');
  assert.ok(!c2.check(a), 'ilk çözüm 5,2 s’lik görevi geçmemeli');
  same(a, P.i45, 'İVME 45');
  for (const [t, v] of D18_IZ.v45.slice(1)) near(a.iz.reduce((p, q) => (Math.abs(q.t - t) < Math.abs(p.t - t) ? q : p)).v, v, 2.5, `İVME 45 gövde hızı ${t} s`);
  const b = inWorld(l, c2.solution, 9, dur);
  assert.ok(c2.check(b), 'İVME 100 + KS 10 ikinci görevi geçmeli');
  same(b, P.k10i100, 'İVME 100, KS 10');
  same(inWorld(l, ROBOT2_CODE.cetvel, 9, dur), P.proje, 'proje kodu');
  for (const [k, iv, ks] of [['i25', 25, 45], ['i100', 100, 45], ['i200', 200, 45], ['k10', 45, 10], ['k10i200', 200, 10]]) {
    const r = inWorld(l, edit(c1.solution, ['IVME = 45', `IVME = ${iv}`], ['KS = 45', `KS = ${ks}`]), 9, dur);
    same(r, P[k], `İVME ${iv}, KS ${ks}`);
    if (k === 'i100') assert.ok(!c2.check(r), 'yalnız ivmeyi büyütmek yetmemeli');
  }
});

lessonTest('l20-izgara', '% 4’süz yön yanlış sayar, iki kod görevi geçer, süreler tutar', (l) => {
  const [c1, c2] = codeSteps(l);
  stubOk(l, c1.solution);
  assert.notEqual(c2.solution, c1.solution);
  const s = inWorld(l, null, 16);
  assert.ok(l.steps[0].check(s), 'yön taşınca (-1,0) sayılmalı');
  assert.ok(!c1.check(s) && !c2.check(s));
  const Z = OLC.izgara;
  const a = inWorld(l, c1.solution, 29, (w) => w.done());
  assert.ok(c1.check(a), 'düzeltilmiş yön dört hedefi gezmeli');
  assert.ok(!c2.check(a), 'duruşlu kod 26 s’lik görevi geçmemeli');
  near(a.stats.goalTime, Z.sure, 0.15, 'görev süresi');
  sameTrail(IZ.izgara, a.iz, 2, 'ızgara');
  const b = inWorld(l, c2.solution, 27, (w) => w.done());
  assert.ok(c2.check(b), 'duruşsuz kod 26 s’den kısa sürmeli');
  near(b.stats.goalTime, Z.akici, 0.15, 'duruşsuz görev süresi');
  // aralık süresi: ilk düz bölümde x = −40 ile x = 40 arasında iki aralık
  const at = (iz, x) => iz.find((q) => q.z > 50 && q.x >= x).t;
  near((at(a.iz, 38) - at(a.iz, -42)) / 2, Z.blok, 0.03, 'duruşlu aralık');
  near((at(b.iz, 38) - at(b.iz, -42)) / 2, Z.akiciBlok, 0.03, 'duruşsuz aralık');
  // çevre turu: 14 aralık, 3 dönüş
  const c = inWorld(l, edit(c1.solution, ['{ {3, 1}, {1, 3}, {4, 2}, {0, 0} }', '{ {4, 0}, {4, 3}, {0, 3}, {0, 0} }']), 22, (w, ser) => String(ser().at(-1)).startsWith('HEDEF 0,0'));
  near(c.stats.time, Z.cevre, 0.2, 'çevre turu');
  near((c.stats.time - 0.8 - 14 * Z.blok - 3 * 0.6) / 3, Z.donus, 0.08, 'bir dönüşün eklediği süre');
});
