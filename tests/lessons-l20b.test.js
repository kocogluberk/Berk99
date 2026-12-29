// Seviye 20, yeni dersler (20.17–20.23): "yap" adımları dersin çözüm koduyla geçer; eksik kod ilk adımdaki sorunu
// gösterir ve sonraki adımları geçmez. Anlatım ve soruların okuduğu ölçülmüş değerler (OLC, IZ) yeniden ölçülür.
// ONLY=l20-rota → yalnız o ders. PRINT=1 → ölçülen değerleri yazar. OLCUM=1 → ölçer ve yazar ama karşılaştırmaz
// (simülasyon çekirdeği değişince OLC ve IZ değerlerini yenilemek için).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { OLC, twiddle23, wallRms } from '../src/lessons/l20.js';
import { D17_IZ, D18_IZ, D22_ADIM, IZ } from '../src/lessons/l20.theory.js';
import { ROBOT2_CODE, ROBOT2_META } from '../src/presets-robot2.js';
import { advanceWithRobot, applyMotors, autoMap, worldOpts } from '../src/robot/bind.js';
import { hasWall } from '../src/robot/maze-cells.js';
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
  if (process.env.PRINT || process.env.OLCUM) console.log(what, '=', Number(got.toPrecision(5)), 'yazılan', want);
  if (process.env.OLCUM) return;
  assert.ok(Math.abs(got - want) <= tol, `${what}: ölçülen ${got}, yazılan ${want}`);
};
/** Kaydedilmiş izin her noktası, ölçülen izden en çok tol cm uzak olmalı. */
const sameTrail = (pts, iz, tol, what) => {
  const far = pts.map(([x, z]) => Math.min(...iz.map((q) => Math.hypot(q.x - x, q.z - z))));
  if (process.env.OLCUM) return void console.log(`${what}: iz en çok ${Math.max(...far).toFixed(1)} cm kaymış (sınır ${tol})`);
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
  const want = { 'Duvar izleyen': 'l20-duvar', 'Yamuk hız profili': 'l20-profil', 'Izgarada koordinata': 'l20-izgara', 'Mikro fare': 'l20-fare', 'Saf takip': 'l20-rota', 'Final: teslimat': 'l20-durum', 'Kendi kendine PID': 'l20-twiddle' };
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

/** Keşfin saf mantığı (sonar ve motor olmadan): her hücrede varınca ve duvarlar yazılınca uzaklık. */
function kesif() {
  const N = 6;
  const DX = [0, 1, 0, -1];
  const DY = [1, 0, -1, 0];
  const hedef = (x, y) => (x === 2 || x === 3) && (y === 2 || y === 3);
  const seen = new Set();
  const kapali = (x, y, d) => x + DX[d] < 0 || y + DY[d] < 0 || x + DX[d] >= N || y + DY[d] >= N || seen.has(`${x},${y},${d}`);
  const koy = (x, y, d) => (seen.add(`${x},${y},${d}`), seen.add(`${x + DX[d]},${y + DY[d]},${(d + 2) % 4}`));
  const tasma = () => {
    const u = {};
    const q = [];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if (hedef(x, y)) (u[`${x},${y}`] = 0), q.push([x, y]);
    while (q.length) {
      const [x, y] = q.shift();
      for (let d = 0; d < 4; d++) {
        const k = `${x + DX[d]},${y + DY[d]}`;
        if (kapali(x, y, d) || u[k] != null) continue;
        u[k] = u[`${x},${y}`] + 1;
        q.push([x + DX[d], y + DY[d]]);
      }
    }
    return u;
  };
  koy(0, 0, 1);
  let [x, y, yon] = [0, 0, 0];
  const out = [];
  while (!hedef(x, y) && out.length < 60) {
    const once = tasma()[`${x},${y}`];
    for (const r of [0, 1, 3]) if (hasWall(x, y, (yon + r) % 4)) koy(x, y, (yon + r) % 4);
    const u = tasma();
    const sira = [0, 1, 3, 2].map((r) => (yon + r) % 4).filter((d) => !kapali(x, y, d));
    const d = sira.reduce((p, q) => (u[`${x + DX[q]},${y + DY[q]}`] < u[`${x + DX[p]},${y + DY[p]}`] ? q : p));
    out.push([`${x},${y}`, once, u[`${x},${y}`], `${x + DX[d]},${y + DY[d]}`, d !== yon]);
    [x, y, yon] = [x + DX[d], y + DY[d], d];
  }
  return out;
}

lessonTest('l20-fare', 'duvarsız taşma iki hücre arasında kalır, iki kod görevi geçer, süreler tutar', (l) => {
  const [c1, c2] = codeSteps(l);
  stubOk(l, c1.solution);
  assert.notEqual(c2.solution, c1.solution);
  const F = OLC.fare;
  const s = inWorld(l, null, 22);
  assert.ok(l.steps[0].check(s), 'eksik taşma hedefi bulamamalı');
  assert.ok(s.serial.filter((q) => q.startsWith('1,2') || q.startsWith('1,3')).length > 6, '(1,2)–(1,3) arasında gidip gelmeli');
  assert.ok(!c1.check(s) && !c2.check(s));
  const a = inWorld(l, c1.solution, 55, (w, ser) => w.done() && ser().some((q) => q.startsWith('Hizli tur')));
  assert.ok(c1.check(a), 'duvar denetimiyle iki tur bitmeli');
  assert.ok(!c2.check(a), 'proje hızı 14 s’lik görevi geçmemeli');
  assert.equal(a.stats.collisions, 0);
  near(a.stats.run1, F.kesif, 0.3, 'keşif süresi');
  near(a.stats.run2, F.hizli, 0.3, 'hızlı tur süresi');
  sameTrail([...IZ.kesif, ...IZ.hizli], a.iz, 2.5, 'mikro fare');
  const hucre = (ad) => Number(a.serial.find((q) => q.startsWith(ad)).match(/(\d+) hucre/)[1]);
  assert.deepEqual([hucre('Kesif'), hucre('Hizli tur')], [F.h1, F.h2]);
  // robotun yazdığı hücre sırası saf mantıkla aynı; anlatımdaki tablo da oradan
  const K = kesif();
  assert.deepEqual(a.serial.filter((q) => q.includes('uzaklik')).slice(0, F.h1).map((q) => q.split(' ')[0]), K.map((q) => q[3]));
  assert.equal(K.filter((q) => q[4]).length, F.d1, 'dönüş sayısı');
  assert.deepEqual(K.filter((q) => D22_ADIM.some((r) => r[0] === q[0])).map((q) => q.slice(0, 4)), D22_ADIM);
  near(F.h1 * F.duz + F.d1 * F.donus, a.stats.run1, 1, 'süre modeli');
  const b = inWorld(l, c2.solution, 55, (w) => w.done());
  assert.ok(c2.check(b), 'bakarak ve PWM 255 ile hızlı tur 14 s’den kısa sürmeli');
  near(b.stats.run2, F.guvenli, 0.25, 'güvenli hızlı tur');
});

lessonTest('l20-rota', 'eğriliksiz robot çarpar, iki kod görevi geçer, L–sapma tablosu tutar', (l) => {
  const [c1, c2] = codeSteps(l);
  stubOk(l, c1.solution);
  assert.notEqual(c2.solution, c1.solution);
  const s = inWorld(l, null, 12, (w) => w.stats.collisions > 0);
  assert.ok(l.steps[0].check(s), 'düz giden robot duvara çarpmalı');
  assert.ok(!c1.check(s) && !c2.check(s));
  const same = (r, L) => {
    near(r.stats.pathErr, OLC.rota[L].err, 0.08, `L = ${L}: ortalama sapma`);
    near(r.stats.pathMax, OLC.rota[L].max, 0.25, `L = ${L}: en büyük sapma`);
    near(r.stats.goalTime, OLC.rota[L].t, 0.12, `L = ${L}: varış`);
  };
  const run = (L) => inWorld(l, edit(c1.solution, ['ILERI = 22', `ILERI = ${L}`]), 14, (w) => w.stats.goal);
  const a = inWorld(l, c1.solution, 14, (w) => w.stats.goal);
  assert.ok(c1.check(a), 'L = 22 rotayı izlemeli');
  assert.ok(!c2.check(a), 'L = 22, 1,2 cm’lik görevi geçmemeli');
  same(a, 22);
  sameTrail(IZ.rota22, a.iz, 2, 'L = 22');
  const b = inWorld(l, c2.solution, 14, (w) => w.stats.goal);
  assert.ok(c2.check(b), 'L = 15 ikinci görevi geçmeli');
  same(b, 15);
  same(run(10), 10);
  same(run(30), 30);
  const u = run(45);
  same(u, 45);
  sameTrail(IZ.rota45, u.iz, 2, 'L = 45');
  const k = run(6);
  assert.ok(!k.stats.goal, 'L = 6 hedefe varmamalı');
  sameTrail(IZ.rota6, k.iz, 2.5, 'L = 6');
});

lessonTest('l20-durum', 'geçişsiz robot kırmızıda geçer ve çarpar, üç kod görevi geçer, geçiş anları tutar', (l) => {
  const [c1, c2, c3] = codeSteps(l);
  stubOk(l, c1.solution);
  assert.equal(new Set([c1, c2, c3].map((c) => c.solution)).size, 3);
  const M = OLC.durum;
  const an = {};
  const s = inWorld(l, null, 14, (w) => {
    if (w.stats.violations && an.ihlal == null) an.ihlal = w.stats.time;
    if (w.stats.collisions && an.carp == null) an.carp = w.stats.time;
    return an.carp != null;
  });
  assert.ok(l.steps[0].check(s), 'eksik kod kırmızıda geçip yayaya çarpmalı');
  assert.ok(![c1, c2, c3].some((c) => c.check(s)));
  near(an.ihlal, M.ihlal, 0.15, 'ilk ihlal');
  near(an.carp, M.carp, 0.25, 'ilk çarpma');
  const kos = (kod, secs, stop) => {
    const G = [];
    const r = inWorld(l, kod, secs, (w, ser) => {
      const k = ser().filter((q) => q.startsWith('→'));
      while (G.length < k.length) G.push([w.stats.time, k[G.length].slice(2)]);
      return stop(w, G);
    });
    return { ...r, G };
  };
  const a = kos(c1.solution, 30, (w, G) => w.stats.served >= 2 && G.at(-1)[1] === 'SUR');
  assert.ok(c1.check(a), 'yaya geçişiyle ikinci istasyona çarpmadan varmalı');
  assert.ok(!c2.check(a), 'ışıksız kod son görevi geçmemeli');
  assert.ok(a.stats.violations > 0, 'ışık geçişi yokken ihlal olmalı');
  const b = kos(c2.solution, 60, (w) => w.done());
  assert.ok(c2.check(b), 'tam kod iki seferi bitirmeli');
  assert.ok(!c3.check(b), 'uyarısız kod zaman aşımı görevini geçmemeli');
  assert.deepEqual(b.G.slice(0, 8).map((q) => q[1]), M.gecis.map((q) => q[1]));
  b.G.slice(0, 8).forEach(([t, d], i) => near(t, M.gecis[i][0], i < 6 ? 0.12 : 0.4, `${i + 1}. geçiş (${d})`));
  near(b.stats.time, M.sure, 1.2, 'görev süresi');
  near(b.stats.distance, M.yolu, 15, 'gidilen yol');
  const c = kos(c3.solution, 30, (w, G) => w.stats.served >= 2 && G.at(-1)[1] === 'SUR');
  assert.ok(c3.check(c), 'zaman aşımı uyarısı görevi geçmeli');
  assert.equal(c.serial.filter((q) => q.includes('UYARI')).length, 1, 'uyarı bir kez');
});

lessonTest('l20-twiddle', 'karar vermeyen kod iyileşmez, iki kod görevi geçer, denenen kazançlar kurala uyar', (l) => {
  const [c1, c2] = codeSteps(l);
  stubOk(l, c1.solution);
  assert.notEqual(c2.solution, c1.solution);
  const A = OLC.ayar;
  const turlar = (r) => r.serial.filter((q) => q.startsWith('KP=')).map((q, i) => [...q.match(/KP=([\d.]+) KD=(\d+) hata=([\d.]+)/).slice(1).map(Number), r.stats.lapRms[i]]);
  const kos = (kod, n, secs) => inWorld(l, kod, secs, (w, ser) => ser().filter((q) => q.startsWith('KP=')).length >= n && (w.stats.lapRms || []).length >= n);
  const same = (T, want, ad) => want.forEach((q, i) => {
    assert.deepEqual(T[i].slice(0, 2), q.slice(0, 2), `${ad}, ${i + 1}. tur: denenen kazançlar`);
    near(T[i][2], q[2], Math.max(0.012, 0.06 * q[2]), `${ad}, ${i + 1}. tur: hata`);
    near(T[i][3], q[3], Math.max(0.05, 0.05 * q[3]), `${ad}, ${i + 1}. tur: HUD sapması`);
  });
  // robotun denediği kazançlar, aynı hatalarla saf kuralın verdiği sırayla aynı
  const kural = (T, K0) => assert.deepEqual(twiddle23(K0, [20, 200], T.map((q) => q[2])).denenen.map((k) => k.map((v) => Math.round(v * 10) / 10)), T.map((q) => q.slice(0, 2)));

  const s = kos(null, 2, 34);
  assert.ok(l.steps[0].check(s), 'karar yokken ikinci tur da kötü olmalı');
  assert.ok(!c1.check(s) && !c2.check(s));
  same(turlar(s), A.bos, 'kararsız');

  const a = kos(c1.solution, 5, 74);
  assert.ok(c1.check(a), 'iyiyi tutan kod ilk görevi geçmeli');
  assert.ok(!c2.check(a), 'ilk çözüm 200’den başlayan görevi geçmemeli');
  same(turlar(a), A.b18, 'KP = 18');
  kural(turlar(a), [18, 0]);

  const b = kos(c2.solution, 5, 90);
  assert.ok(c2.check(b), 'geri alan kod ikinci görevi geçmeli');
  same(turlar(b), A.b200, 'KP = 200');
  kural(turlar(b), [200, 0]);

  const t = kos(edit(c1.solution, ['K[] = {18, 0}', 'K[] = {200, 0}']), 3, 64);
  assert.ok(!c2.check(t), 'geri alma yokken KP 220’de takılmalı');
  same(turlar(t), A.takil, 'takılan');
});
