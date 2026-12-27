import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineChart, logicChart, PRINT, MONO } from '../src/ui/plot-xy.js';
import { printHtml, waveMeasure, valueTable, monoSvg, measureTable, layout } from '../src/ui/chart-print.js';
import * as src from '../src/ui/chart-sources.js';
import { plot } from '../src/lessons/kit.js';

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

// ---------------------------------------------------------------- ders şekilleri siyah-beyaz baskıda
const CURVE = /<path\b[^>]*\sdata-s="(\d+)"[^>]*>/g;
const styleOf = (tag, k) => tag.match(new RegExp(`(?:^|[";\\s])${k}:\\s*([^;"]+)`))?.[1].trim() ?? '';
const curves = (svg) => [...svg.matchAll(CURVE)].map(([tag, id]) => ({ id, stroke: styleOf(tag, 'stroke'), dash: styleOf(tag, 'stroke-dasharray') }));
const FIG = { x0: 0, x1: 10, y0: -6, y1: 6, xlabel: 't (s)', ylabel: 'V', hlines: [{ y: 5, label: 'sınır' }], vlines: [{ x: 3, label: 'T/3' }], marks: [{ x: 2, y: 4, label: 'A' }] };
const fig = (series) => plot({ ...FIG, series });
const line = (k, o = {}) => ({ fn: (x) => Math.sin(x) * (k + 1), label: `eğri_${k}`, ...o });
const rest = (svg) => svg.replace(CURVE, '').replace(/<text\b[^>]*\sdata-s="[\s\S]*?<\/text>/g, '');

test('ders şekli: siyah-beyazda her eğri siyah ve ayrı desenli; göstergede aynı desende örnek çizgi', () => {
  const src0 = fig([0, 1, 2, 3, 4, 5].map((k) => line(k)));
  const h = monoSvg(src0);
  clean(h);
  const c = curves(h);
  assert.equal(c.length, 6);
  assert.equal(new Set(c.map((q) => q.dash)).size, 6, c.map((q) => q.dash).join(' | '));
  assert.equal(c[0].dash, 'none', 'ilk eğri düz');
  assert.ok(c.every((q) => q.stroke === 'rgb(0,0,0)'), JSON.stringify(c));
  // gösterge: yazıların önünde, eğrilerle aynı sırada ve desende örnek çizgiler
  const keys = [...h.matchAll(/<line [^>]*stroke:rgb\(0,0,0\);stroke-width:2;stroke-dasharray:([^"]+)"\/><text\b[^>]*data-s="(\d+)"[^>]*fill:rgb\(0,0,0\)[^>]*>/g)];
  assert.deepEqual(keys.map((m) => [m[2], m[1]]), c.map((q) => [q.id, q.dash]));
  assert.ok(h.lastIndexOf('<path') < h.indexOf('stroke-width:2;stroke-dasharray'), 'gösterge eğrilerin üstünde');
});

test('ders şekli: eksen, ızgara, işaret ve sınır çizgilerine dokunulmaz; tek eğri düz kalır', () => {
  const s = fig([line(0), line(1)]);
  const strip = (h) => h.replace(/<line [^>]*style="stroke:rgb\([^"]*"\/>/g, '');
  assert.equal(strip(rest(monoSvg(s))), strip(rest(s)));
  const one = monoSvg(fig([line(0)]));
  assert.deepEqual(curves(one).map((q) => q.dash), ['none']);
  assert.equal((one.match(/<line/g) || []).length, (fig([line(0)]).match(/<line/g) || []).length, 'tek eğride örnek çizgi yok');
});

test('ders şekli: kesikli çizilen eğri kesikli kalır, zarfın iki yanı aynı desendedir', () => {
  const env = { color: '#94a3b8', dash: true };
  const c = curves(monoSvg(fig([line(0), line(1, env), line(2, { ...env, label: '' }), line(3), line(4, { dash: true })])));
  assert.equal(c[1].dash, '5 4');
  assert.equal(c[2].dash, '5 4', 'zarfın öbür yanı');
  assert.equal(c[0].dash, 'none');
  assert.ok(c[4].dash !== 'none', 'ikinci kesikli eğri de kesikli');
  assert.equal(new Set([0, 1, 3, 4].map((i) => c[i].dash)).size, 4, c.map((q) => q.dash).join(' | '));
  // iki eğri de kesikliyse hiçbiri düz çizilmez
  assert.ok(curves(monoSvg(fig([line(0, { dash: true }), line(1, { dash: true })]))).every((q) => q.dash !== 'none'));
});

test('ders şekli: baskı belgesinde yalnız siyah-beyaz seçilince değişir; hesaplanmış biçemli SVG de tanınır', () => {
  const s = fig([line(0), line(1, { dash: true })]);
  const chart = { kind: 'svg', title: 'Şekil', svg: s };
  assert.ok(printHtml([chart], OPT).includes(s), 'renkli baskı aynı');
  const h = printHtml([chart], { ...OPT, mono: true });
  clean(h);
  assert.ok(!h.includes('#38bdf8') && !h.includes('#f59e0b'));
  // figureSvg çıktısı: renk rgb(), desen px birimli
  const q = '<svg viewBox="0 0 9 9"><path d="M0 0" data-s="0" style="stroke:rgb(56, 189, 248);stroke-dasharray:none"/><path d="M0 1" data-s="1" style="stroke:rgb(1, 2, 3);stroke-dasharray:5px, 4px"/></svg>';
  assert.deepEqual(curves(monoSvg(q)).map((x) => x.dash), ['none', '5 4']);
});
