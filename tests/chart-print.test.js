import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineChart, logicChart, PRINT, MONO } from '../src/ui/plot-xy.js';
import { printHtml, waveMeasure, valueTable, monoSvg, measureTable, layout } from '../src/ui/chart-print.js';
import * as src from '../src/ui/chart-sources.js';

const T = Array.from({ length: 401 }, (_, i) => i * 1e-4); // 40 ms
const sine = (a, f = 50) => T.map((t) => a * Math.sin(2 * Math.PI * f * t));
const OPT = { title: 'Deneme <1>', author: 'A', org: 'B', note: '', date: '1.1.2026', paper: 'A4', landscape: false, per: 2, mono: false, grid: true, lw: 'normal', measures: true, values: 0 };
const clean = (h) => assert.doesNotMatch(h, /NaN|undefined|Infinity|\[object/);

test('dalga ölçümü: sinüsün RMS ve ortalaması, eşit olmayan örnekleme', () => {
  const m = waveMeasure(T, sine(10));
  assert.ok(Math.abs(m.rms - 7.0711) < 0.01 && Math.abs(m.mean) < 1e-9 && Math.abs(m.pp - 20) < 0.01);
  const q = waveMeasure([0, 1, 1, 4], [0, 0, 4, 4]); // 1 s 0 V, 3 s 4 V
  assert.ok(Math.abs(q.mean - 3) < 1e-12 && Math.abs(q.rms - Math.sqrt(12)) < 1e-12);
});

test('baskı belgesi: sayfa sayısı, kâğıt ölçüsü, kaçış, ölçüm ve değer tablosu', () => {
  const c = { kind: 'line', title: 'V', x: T, series: [{ name: 'CH1', y: sine(5) }], xLabel: 's', yLabel: 'V', unit: 'V', wave: true };
  const h = printHtml([c, c, c], { ...OPT, values: 50 });
  clean(h);
  assert.equal((h.match(/class="page"/g) || []).length, 2 + 3 * Math.ceil(50 / layout(OPT).tableRows));
  assert.match(h, /@page \{ size: 210mm 297mm/);
  assert.match(printHtml([c], { ...OPT, paper: 'A3', landscape: true }), /@page \{ size: 420mm 297mm/);
  assert.match(h, /Deneme &lt;1&gt;/);
  assert.match(h, /3,53\d V/); // 5/√2
  assert.equal(valueTable(c, 20).rows.length, 20);
  assert.equal(valueTable(c, 20).rows.at(-1)[0], '0,04');
  assert.equal(measureTable({ ...c, wave: false }, String), null);
  assert.match(printHtml([{ ...c, xLabel: 'Zaman (s)' }], OPT), /Zaman \(ms\)/);
});

test('grafik ve tablo her düzende kutusuna sığar', () => {
  for (const paper of ['A4', 'A3', 'Letter']) for (const landscape of [true, false]) for (const per of [1, 2, 3, 4, 6]) {
    const L = layout({ paper, landscape, per });
    assert.ok(L.ch > 35 && L.cw > 60, `${paper} ${landscape} ${per}`);
    assert.ok(L.rows * L.ch + (L.rows - 1) * L.gap + 2 * L.M + 19 <= L.ph);
    const s = Array.from({ length: 8 }, (_, k) => ({ name: `M${k}`, y: sine(k + 1) }));
    const h = printHtml([{ kind: 'line', title: 'x', x: T, series: s, wave: true, note: 'n' }], { ...OPT, paper, landscape, per });
    const gh = +h.match(/class="g" style="height:([\d.]+)mm/)[1];
    const rows = (h.match(/class="m">.*?<\/table>/s)?.[0].match(/<tr>/g) || []).length;
    assert.ok(gh + 6 + (rows ? rows * 5.2 + 2 : 0) + 5 <= L.ch + 0.01, `${paper} ${landscape} ${per}: ${gh} ${rows} ${L.ch}`);
  }
});

test('siyah-beyaz: hiçbir renkli değer kalmaz, seriler çizgi biçimiyle ayrılır', () => {
  const grey = (s) => [...s.matchAll(/#([0-9a-f]{6})/gi)].every(([, x]) => x.slice(0, 2) === x.slice(2, 4) && x.slice(2, 4) === x.slice(4));
  const s = lineChart({ x: T, series: Array.from({ length: 8 }, (_, k) => ({ name: `s${k}`, y: sine(k + 1) })), colors: MONO });
  assert.ok(grey(s));
  assert.equal(new Set([...s.matchAll(/<path d="[^"]+" fill="none"[^>]*?(stroke-dasharray="[^"]+")?\/>/g)].map((m) => m[1])).size, 8);
  assert.ok(new Set(PRINT.s).size === 8);
  assert.equal(monoSvg('<path style="stroke:rgb(255, 0, 0);fill:#ffffff"/><a href="#abcdef1"/>').includes('255, 0, 0'), false);
});

test('mantık analizörü: başlangıç seviyesi ve kenarlar', () => {
  const [c] = src.logicCharts([[0, 0, 0], [0.5, 0, 1], [0.95, 0, 0], [0.99, 3, 1]], ['D0', 'D1', 'D2', 'D3'], { timeDiv: 0.01, tEnd: 1 });
  assert.deepEqual(c.rows.map((r) => r.name), ['D0', 'D3']);
  assert.equal(c.rows[0].ev[0][1], 1);
  assert.ok(Math.abs(c.rows[0].ev[1][0] - 0.05) < 1e-9);
  clean(logicChart({ ...c, colors: PRINT }));
  assert.deepEqual(src.logicCharts([], ['D0'], { timeDiv: 0.01, tEnd: 1 }), []);
});

test('osiloskop: pencere, frekans notu; çok farklı genlikte kanallar ayrılır', () => {
  const comp = { label: 'OSC1', props: { timeDiv: 0.002, vDiv1: 1, vDiv2: 1 } };
  const buf = (b) => ({ buf: T.map((t, i) => [t, sine(5, 200)[i], sine(b, 200)[i]]) });
  const one = src.scopeCharts(comp, buf(3));
  assert.equal(one.length, 1);
  assert.match(one[0].note, /CH1\) = 200 Hz/);
  assert.ok(one[0].x.at(-1) <= 0.02 + 1e-9);
  assert.equal(src.scopeCharts(comp, buf(0.05)).length, 2);
  assert.deepEqual(src.scopeCharts(comp, undefined), []);
});

test('diğer kaynaklar: seri port, canlı ölçüm, Bode, telemetri, uçuş kaydı, tuval grafikleri', () => {
  const ser = src.serialCharts(['a:1, b:2', 'başlangıç', 'a:3, b:4', 'a:5']);
  assert.deepEqual(ser[0].series[0].y, [1, 3, 5]);
  const met = src.meterCharts([{ t: 1, v: 0, i: null }, { t: 1.1, v: 5, i: 0.01 }], 'D13');
  assert.equal(met.length, 2);
  const bode = src.bodeCharts([{ f: 10, gainDb: 0, phaseDeg: 170 }, { f: 100, gainDb: -3, phaseDeg: -170 }], 100);
  assert.deepEqual(bode[1].series[0].y, [170, 190]);
  const tele = src.telemetryCharts([{ t: 0, VL: 1, VR: 2, v: 3, s: null }, { t: 1, VL: 1, VR: 2, v: 3, s: 4 }], 'çizgi');
  assert.equal(tele.length, 3);
  const fl = src.flightCharts([0, 1].map((t) => ({ t, spRoll: 1, gyroRoll: 2, roll: 0, pitch: 0, alt: 1, vbat: 16, ibat: 3, motors: [0.1, 0.2, 0.3, 0.4] })));
  assert.equal(fl.at(-1).series.length, 4);
  assert.ok(fl.some((c) => c.title === 'Pil akımı'));
  const cv = src.canvasCharts([{ x: [0, 1], y: [1, 2], label: 'akım (A)' }, { x: [0, 1], y: [16, 15], label: 'gerilim (V)' }], { title: 'G' });
  assert.equal(cv.length, 2); // iki birim, iki ayrı eksen
  clean(printHtml([...ser, ...met, ...bode, ...tele, ...fl, ...cv], { ...OPT, per: 4, values: 20 }));
});
