// El Kitabı ölçüm raporu: girilen değerlerin sınırlarla karşılaştırılması
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { num, zsLimit, judgeIso, judgeR12, judgeZs, judgeRcd, judgeRA, judge, measureBlocks, emptyReport, emptyCircuit, VISUAL } from '../src/handbook/measure.js';

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);
const good = () => {
  const r = emptyReport();
  r.vis = VISUAL.map(() => 'ok');
  r.phase = 'single';
  Object.assign(r.circuits[0], { curve: 'B', In: '10', len: '18', S: '2.5', ln: '>500', lpe: '>500', npe: '>500', r12: '0,28', zs: '0,71', pol: 'ok', rcd: '1' });
  Object.assign(r.circuits[1], { curve: 'B', In: '16', len: '22', S: '2.5', ln: '210', lpe: '180', npe: '190', r12: '0,34', zs: '0,8', pol: 'ok', rcd: '1' });
  Object.assign(r.rcds[0], { half: 'no', t1: '24', t5: '11', btn: 'ok' });
  return r;
};

test('sayı okuma: virgül, alet üst sınırı, boş ve anlamsız giriş', () => {
  assert.equal(num('0,35'), 0.35);
  assert.equal(num('>500'), 500);
  assert.equal(num(' 1 200 '), 1200);
  for (const s of ['', null, undefined, 'yok', '1,2,3', '-']) assert.equal(num(s), null, String(s));
});

test('çevrim empedansı sınırı: Zs = 230 / (kat · In)', () => {
  near(zsLimit('B', 16), 2.875, 1e-9);
  near(zsLimit('C', 16), 1.4375, 1e-9);
  near(zsLimit('B', 10), 4.6, 1e-9);
  const r = emptyReport();
  const c = (zs, o = {}) => judgeZs({ ...emptyCircuit(), zs, ...o }, r).s;
  assert.equal(c('2,2'), 'ok');
  assert.equal(c('2,5'), 'warn', '0,8 katının üstü ama sınırın altı');
  assert.equal(c('3,2'), 'bad', 'sınır üstü ve RCD yok');
  assert.equal(c('3,2', { rcd: '1' }), 'warn', 'açmayı yalnız RCD sağlıyor');
  assert.equal(c('1,5', { curve: 'C' }), 'bad');
});

test('yalıtım, iletken sürekliliği ve kaçak akım rölesi', () => {
  assert.deepEqual(['0,4', '1', '1,5', '2', '>500', ''].map((v) => judgeIso(v).s), ['bad', 'warn', 'warn', 'ok', 'ok', 'none']);
  // 22 m, 2,5 mm²: 2 · 22 · 7,41 mΩ = 0,326 Ω
  assert.equal(judgeR12({ r12: '0,34', len: '22', S: '2.5' }).s, 'ok');
  assert.equal(judgeR12({ r12: '0,9', len: '22', S: '2.5' }).s, 'warn');
  const d = (o) => judgeRcd({ IdN: '30', sel: false, half: '', t1: '', t5: '', btn: '', ...o });
  assert.equal(d({ t1: '300' }).t1.s, 'ok');
  assert.equal(d({ t1: '310' }).t1.s, 'bad');
  assert.equal(d({ t5: '41' }).t5.s, 'bad');
  assert.equal(d({ sel: true, t1: '100' }).t1.s, 'bad', 'seçici tip 130 ms’den önce açmamalı');
  assert.equal(d({ sel: true, t1: '200', t5: '90' }).t5.s, 'ok');
  assert.equal(d({ half: 'yes' }).half.s, 'bad');
});

test('TT sistemi: RA · IΔn ≤ 50 V', () => {
  const r = { ...emptyReport(), sys: 'TT' };
  assert.equal(judgeRA({ ...r, RA: '80' }).s, 'ok');
  assert.equal(judgeRA({ ...r, RA: '400' }).s, 'warn', '12 V ama 200 Ω üstü güvenilir değil');
  assert.equal(judgeRA({ ...r, RA: '1800' }).s, 'bad');
  assert.equal(judgeRA({ ...r, RA: '80', rcds: [] }).s, 'bad');
  assert.equal(judge(r).RA.s, 'none', 'TT’de topraklama direnci boş bırakılamaz');
});

test('sonuç: eksik, uygun, notlu ve uygun değil', () => {
  assert.equal(judge(emptyReport()).verdict, 'none');
  assert.equal(judge(good()).verdict, 'ok');
  const w = good();
  w.circuits[1].zs = '2,5';
  assert.equal(judge(w).verdict, 'warn');
  const b = good();
  b.circuits[1].lpe = '0,4';
  assert.equal(judge(b).verdict, 'bad');
  const e = emptyReport();
  e.circuits[0].lpe = '0,2';
  assert.equal(judge(e).verdict, 'bad', 'tek kusur, eksik ölçüm olsa da raporu olumsuz yapar');
});

test('rapor blokları: tablolar dolu, kusur sebebiyle yazılı', () => {
  const b = good();
  b.circuits[1].lpe = '0,4';
  const out = measureBlocks(b);
  const s = JSON.stringify(out);
  assert.match(s, /Prizler, yalıtım L–PE: 0,4 MΩ, sınır 1 MΩ/);
  assert.match(s, /0,4 ✗/);
  assert.doesNotMatch(s, /undefined|NaN|null/);
  for (const t of out.filter((x) => x.table)) for (const r of t.table.rows) assert.equal(r.length, t.table.head.length);
});
