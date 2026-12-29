// Seviye 21, yeni dersler (21.15–21.21): "yap" adımları çözüm koduyla geçer; ilk adımdaki bozuk kod sorunu gösterir;
// çözülmemiş örnek kod son görevi geçmez. Anlatım ve soruların okuduğu ölçülmüş değerler (OLC21) yeniden ölçülür.
// ONLY=l21-harita → yalnız o ders. PRINT=1 → ölçülen değerleri yazar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import { OLC21, COZ21, DURAK21, turBoyu21, enYakin21, ikiOpt21 } from '../src/lessons/l21.js';
import { PRESETS } from '../src/drone/catalog.js';
import { MISSIONS, MissionRun } from '../src/drone/mission.js';
import { shortestTour } from '../src/drone/missions2.js';

const L = (id) => LESSONS.find((l) => l.id === id);
const only = process.env.ONLY;
const lessonTest = (id, name, fn) => (only && !id.startsWith(only) ? null : test(`${id}: ${name}`, async () => {
  try { await fn(L(id)); } finally { delete globalThis.__droneShop; }
}));

/** Kodda parça değiştir; parça yoksa test düşer. */
const edit = (code, pairs) => pairs.reduce((s, [a, b]) => {
  assert.ok(s.includes(a), `kodda yok: ${a}`);
  return s.replace(a, () => b);
}, code);
const near = (got, want, tol, what) => {
  if (process.env.PRINT) return console.log(what, '=', Number(got.toPrecision(5)), 'yazılan', want);
  assert.ok(Math.abs(got - want) <= tol, `${what}: ölçülen ${got}, yazılan ${want}`);
};

/** Örnek kodu değiştirip görevi bitene dek uçurur; drone atölyesi globalThis.__droneShop olarak görünür (ders adımları okur). */
function ucur(id, pairs = [], sel = 'fs5') {
  const code = edit(MISSIONS[id].code, pairs);
  const run = new MissionRun(PRESETS[sel], id, code);
  while (!run.result && run.t < 300) run.step(0.1);
  assert.ok(run.result, `${id}: görev bitmedi`);
  const mission = { id, ...run.result };
  globalThis.__droneShop = { misRun: run, lessonStats: () => ({ mission }), challengeState: () => ({ codes: { [id]: code } }) };
  return run;
}
const yap = (l) => l.steps.filter((s) => s.check);
const TASARIM = ['fs5', 'f450', 'hex', 'lr7'];

lessonTest('l21-harita', 'az bindirme kalır, üç şeritli plan geçer, ölçülen değerler tutar', (l) => {
  const [ilk, son] = yap(l);
  const o = OLC21.harita;
  const pay = (r) => (100 * r.map.v.filter((v) => v >= 3).length) / r.map.v.length;
  const ornek = ucur('harita');
  assert.ok(ornek.result.ok && !ilk.check() && !son.check(), 'örnek kod iki adımı da geçmemeli');
  near(ornek.map.v.reduce((s, v) => s + v, 0) / ornek.map.v.length, o.ort, 0.1, 'ortalama görüş');
  for (const [p, w] of Object.entries(o.onde)) {
    const r = ucur('harita', [['ONDE = 0.70', `ONDE = ${p}`]]);
    assert.equal(r.shots.length, w.n, `ONDE ${p}: kare`);
    near(pay(r), w.c3, 0.5, `ONDE ${p}: üç görüş`);
    if (p === '0.30') assert.ok(ilk.check() && !son.check(), 'ONDE = 0.30 ilk adımın sorununu göstermeli');
  }
  for (const [p, w] of Object.entries(o.yanda)) {
    const r = ucur('harita', [['YANDA = 0.55', `YANDA = ${p}`]]);
    assert.equal(r.shots.length, w.n, `YANDA ${p}: kare`);
    assert.ok(r.serial.some((q) => q.text.startsWith(`${w.serit} serit`)), `YANDA ${p}: şerit`);
    near(pay(r), w.c3, 0.5, `YANDA ${p}: üç görüş`);
    near(r.result.t, w.t, 1, `YANDA ${p}: süre`);
    assert.ok(!son.check(), `YANDA ${p} son görevi geçmemeli`);
  }
  for (const t of TASARIM) {
    ucur('harita', COZ21.harita, t);
    assert.ok(son.check(), `çözüm ${t} ile geçmeli`);
  }
  const c = ucur('harita', COZ21.harita);
  assert.equal(c.shots.length, o.coz.n);
  near(pay(c), o.coz.c3, 0.5, 'çözüm: üç görüş');
  near(c.result.t, o.coz.t, 1, 'çözüm: süre');
  const t = ucur('harita', [['H = 10;', 'H = 11;'], ...COZ21.harita.slice(1)]);
  assert.equal(t.serial.filter((q) => q.text.includes('Fotoğraf ')).length, o.tavan.cek);
  assert.equal(t.shots.length, o.tavan.n);
  near(pay(t), o.tavan.c3, 0.5, 'H = 11: üç görüş');
  assert.ok(!t.result.ok && !son.check());
});

lessonTest('l21-enkisa', 'liste sırası puanı düşürür, yeni duraklarda 2-opt kazandırır, alçaktan uçan plan süreye yetişir', (l) => {
  const [ilk, yeni, son] = yap(l);
  const o = OLC21.dagitim;
  const ornek = ucur('dagitim');
  assert.ok(!ilk.check() && !yeni.check() && !son.check(), 'örnek kod hiçbir adımı geçmemeli');
  const olc = (r, w, ad) => { near(r.result.t, w.t, 1, `${ad}: süre`); near(r.path, w.yol, 1.5, `${ad}: yol`); near(r.result.mah, w.mah, 3, `${ad}: mAh`); };
  olc(ornek, o.ornek, 'örnek');
  assert.equal(ornek.result.score, o.ornek.puan);
  const liste = ucur('dagitim', [['int d = tur[k];', 'int d = k;']]);
  assert.ok(ilk.check() && !son.check(), 'liste sırası ilk adımın sorununu göstermeli');
  olc(liste, o.liste, 'liste');
  assert.equal(liste.result.score, o.liste.puan);
  // yeni duraklar: yalnız hesap; return’den sonra süre dolana dek yerde bekler
  const y = ucur('dagitim', [['const int N = 7;', 'const int N = 6;\nfloat yeniX[6] = {1, 24, 13, 10, 5, 22};\nfloat yeniY[6] = {10, 10, 11, 0, 18, 5};'], ['x[i + 1] = durakX(i); y[i + 1] = durakY(i);', 'x[i + 1] = yeniX[i]; y[i + 1] = yeniY[i];'], ['  hizAyarla(5);', '  return;\n  hizAyarla(5);']]);
  assert.ok(yeni.check() && !son.check(), 'yeni duraklar adımı geçmeli');
  assert.ok(y.serial.some((q) => q.text.includes('93.95')));
  assert.deepEqual(DURAK21.slice(1), [[1, 10], [24, 10], [13, 11], [10, 0], [5, 18], [22, 5]]);
  assert.ok(Math.abs(shortestTour(DURAK21.slice(1)) - turBoyu21(DURAK21, ikiOpt21(DURAK21, enYakin21(DURAK21)).t)) < 1e-6, '2-opt yeni kümede en kısayı bulmalı');
  for (const t of TASARIM) {
    ucur('dagitim', COZ21.dagitim, t);
    assert.ok(son.check(), `çözüm ${t} ile geçmeli`);
  }
  olc(ucur('dagitim', COZ21.dagitim), o.coz, 'çözüm');
  // 1000 rastgele küme
  let s = 1;
  const R = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const top = { liste: 0, nn: 0, nnTam: 0, opt: 0, optTam: 0 };
  for (let k = 0; k < 1000; k++) {
    const P = [[0, 0], ...Array.from({ length: 7 }, () => [R() * 40 - 20, R() * 40 - 20])];
    const best = shortestTour(P.slice(1));
    const t = enYakin21(P);
    const [a, b, c] = [P.map((_, i) => i), t, ikiOpt21(P, t).t].map((q) => turBoyu21(P, q));
    top.liste += a / best; top.nn += b / best; top.opt += c / best;
    top.nnTam += b < best + 0.01; top.optTam += c < best + 0.01;
  }
  for (const [k, v] of Object.entries(top)) near(v / 1000, o.rast[k], 0.001, `rastgele ${k}`);
});

lessonTest('l21-egri', 'sabit u adımı kalbi bozar, sabit hız yetişmez, düşey sınırlı plan geçer', (l) => {
  const [ilk, son] = yap(l);
  const o = OLC21.gosteri;
  const U = '    u += HIZ * 0.05 / max(ds, 0.6);';
  const olc = (r, w, ad) => {
    near(r.result.t, w.t, 1, `${ad}: süre`);
    near(r.light.length * 0.05, w.isik, 0.3, `${ad}: ışık`);
    near(r.shapeErr, w.sapma, 0.012, `${ad}: sapma`);
    near(Number(r.result.text.match(/%(\d+)/)[1]), w.cizilen, 1.5, `${ad}: çizilen`);
  };
  olc(ucur('gosteri'), o.ornek, 'örnek');
  assert.ok(!ilk.check() && !son.check(), 'örnek kod iki adımı da geçmemeli');
  olc(ucur('gosteri', [[U, '    u += 0.02;']]), o.sabitDu, 'du = 0,02');
  assert.ok(ilk.check() && !son.check(), 'sabit u adımı ilk adımın sorununu göstermeli');
  const y = ucur('gosteri', [[U, '    u += 0.01;']]);
  near(y.light.length * 0.05, o.yavasDu.isik, 0.3, 'du = 0,01: ışık');
  near(y.result.score, o.yavasDu.puan, 1, 'du = 0,01: puan');
  assert.ok(!son.check());
  for (const [v, e] of Object.entries(o.hiz)) {
    const r = ucur('gosteri', [['HIZ = 1.1', `HIZ = ${v}`]]);
    near(r.shapeErr, e, 0.012, `HIZ ${v}: sapma`);
    assert.ok(!son.check(), `sabit ${v} m/s son görevi geçmemeli`);
    if (v === '1.7') olc(r, o.hizli, 'HIZ 1,7');
  }
  for (const t of TASARIM) {
    ucur('gosteri', COZ21.gosteri, t);
    assert.ok(son.check(), `çözüm ${t} ile geçmeli`);
  }
  olc(ucur('gosteri', COZ21.gosteri), o.coz, 'çözüm');
});
