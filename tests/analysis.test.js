// Mühendislik analizleri: sonuçlar kapalı formdaki kuramla karşılaştırılır.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import Module from 'node:module';
import { Circuit } from '../src/circuit.js';
import { PROJECTS } from '../src/projects.js';
import { outputs, opTable } from '../src/analysis/core.js';
import { acSweep, acMetrics, noiseSweep } from '../src/analysis/ac.js';
import { transient, harmonics, waveStats, spectrum } from '../src/analysis/tran.js';
import { toleranceVars, monteCarlo, worstCase } from '../src/analysis/tolerance.js';
import { stress } from '../src/analysis/stress.js';
import { runErc, fill } from '../src/analysis/erc.js';
import { parseOp, parseTable, curveError } from '../src/analysis/compare.js';
import { exportData } from '../src/export/data-export.js';
import { reportHtml, reportDocx } from '../src/export/report.js';
import { kicadSch, kicadPcb, kicadRefs, kicadZip, placementCsv } from '../src/export/kicad.js';
import { spiceNetlist } from '../src/export/spice.js';
import { textStrokes } from '../src/pcb/font.js';
import { autoPlace } from '../src/pcb/place.js';

const near = (a, b, rel, msg) => assert.ok(Math.abs(a - b) <= Math.abs(b) * rel, `${msg || ''} ${a} ≈ ${b}`);
/** Seri devre: parçalar sırayla bağlanır, sonuncu ilkinin eksi ucuna döner */
function loop(...parts) {
  const c = new Circuit();
  const L = parts.map(([type, props], i) => c.addComponent(type, props || {}, { x: i * 5, z: 0 }));
  for (let i = 1; i < L.length; i++) c.addWire({ id: L[i - 1].id, t: i === 1 ? 0 : 1 }, { id: L[i].id, t: 0 });
  c.addWire({ id: L.at(-1).id, t: 1 }, { id: L[0].id, t: 1 });
  const g = c.addComponent('ground', {}, { x: 0, z: 6 });
  c.addWire({ id: L[0].id, t: 1 }, { id: g.id, t: 0 });
  return { c, L };
}
const vOf = (p) => ({ id: `V:${p.id}`, kind: 'V', comp: p.id });

test('AC: RC alçak geçiren köşe frekansı, eğimi ve fazı', () => {
  const { c, L } = loop(['funcgen', { waveform: 'sine', freq: 1000, amplitude: 1, offset: 0 }], ['resistor', { resistance: 10000 }], ['capacitor', { capacitance: 0.01 }]);
  const R = 10050; // kaynağın 50 Ω iç direnci dahil
  const f0 = 1 / (2 * Math.PI * R * 1e-8);
  const { points } = acSweep(c, { source: L[0].id, out: vOf(L[2]), f1: 1, f2: 1e6, perDec: 40 });
  const m = acMetrics(points);
  near(m.fHigh, f0, 0.01);
  for (const p of points) near(p.mag, 1 / Math.hypot(1, p.f / f0), 0.005, `f=${p.f}`);
  const at = points.reduce((a, b) => (Math.abs(Math.log(b.f / f0)) < Math.abs(Math.log(a.f / f0)) ? b : a));
  assert.ok(Math.abs(at.phase + (Math.atan(at.f / f0) * 180) / Math.PI) < 0.5);
});

test('gürültü: RC çıkışında toplam √(kT/C)', () => {
  const { c, L } = loop(['funcgen', { waveform: 'sine', freq: 1000, amplitude: 1, offset: 0 }], ['resistor', { resistance: 100000 }], ['capacitor', { capacitance: 0.001 }]);
  const n = noiseSweep(c, { source: L[0].id, out: vOf(L[2]), f1: 0.1, f2: 1e8, perDec: 20 });
  near(n.totalRms, Math.sqrt((1.380649e-23 * 300) / 1e-9), 0.03);
});

test('geçici hal: RC dolumu ve kare dalganın THD değeri', async () => {
  const { c, L } = loop(['battery', { voltage: 5 }], ['resistor', { resistance: 1000 }], ['capacitor', { capacitance: 1 }]);
  const r = await transient(c, { tStop: 5e-3, tStep: 1e-5, outs: [vOf(L[2])] });
  for (const k of [50, 100, 200, 400]) near(r.y[0][k - 1], 5 * (1 - Math.exp(-r.t[k - 1] / 1e-3)), 0.01);
  // kare dalga: 9. harmoniğe kadar THD = √(1/9+1/25+1/49+1/81)
  const sq = Array.from({ length: 4000 }, (_, i) => (i % 400 < 200 ? 1 : -1));
  const h = harmonics(sq, 1e-5, 250, 10);
  near(h.harmonics[0].amp, 4 / Math.PI, 0.002);
  near(h.thd, Math.sqrt(1 / 9 + 1 / 25 + 1 / 49 + 1 / 81), 0.005);
  near(waveStats(sq).rms, 1, 1e-9);
  const sp = spectrum(Array.from({ length: 4096 }, (_, i) => Math.sin((2 * Math.PI * 64 * i) / 4096)), 1e-3);
  near(Math.max(...sp.map((p) => p.amp)), 1, 0.01);
});

test('en kötü durum ve Monte Carlo: gerilim bölücü', async () => {
  const { c, L } = loop(['battery', { voltage: 10, tolerance: 0.0001 }], ['resistor', { resistance: 10000 }], ['resistor', { resistance: 10000 }]);
  const vars = toleranceVars(c).filter((v) => v.id !== L[0].id).map((v) => ({ ...v, tol: 5 }));
  const nom = opTable(c).parts.find((p) => p.id === L[2].id).V;
  const w = await worstCase(c, { vars, out: vOf(L[2]) });
  assert.ok(w.exact);
  near(w.max / nom, (1.05 / 2) * 2, 0.001); // 1,05/(1,05+0,95) = 0,525
  near(w.min / nom, 0.95, 0.001);
  const a = await monteCarlo(c, { vars, out: vOf(L[2]), runs: 400, seed: 7, limits: { lo: nom * 0.98, hi: nom * 1.02 } });
  const b = await monteCarlo(c, { vars, out: vOf(L[2]), runs: 400, seed: 7 });
  assert.deepEqual(a.samples, b.samples); // aynı tohum, aynı sonuç
  // σ(V)/V = σ(R)/R·√2/2, σ(R) = 5/3 %
  near(a.std / nom, (0.05 / 3) * Math.SQRT1_2, 0.12);
  assert.ok(a.min >= w.min && a.max <= w.max && a.yield > 0.8 && a.yield < 1);
});

test('zorlanma: gücü aşan direnç yakalanır', async () => {
  const { c, L } = loop(['battery', { voltage: 9 }], ['resistor', { resistance: 100, ratedPower: 0.25 }]);
  const r = await stress(c);
  const row = r.rows.find((x) => x.id === L[1].id && x.q === 'P');
  assert.equal(row.status, 'over');
  near(row.value, 0.81, 0.05);
});

test('kural denetimi: kısa devre, boşta uç ve serbest geçiş diyotu', () => {
  const { c, L } = loop(['battery', { voltage: 5 }], ['resistor', { resistance: 1000 }]);
  assert.equal(runErc(c).filter((x) => x.level === 'error').length, 0);
  c.addWire({ id: L[1].id, t: 0 }, { id: L[1].id, t: 1 });
  c.addComponent('resistor', {}, { x: 20, z: 0 });
  const e = runErc(c);
  assert.ok(e.some((x) => x.ids?.includes(L[1].id)));
  for (const x of e) assert.equal(fill(x.tpl, x.args), x.msg);
  assert.ok(e.every((x) => !/undefined|\{\d\}/.test(x.msg)));
});

test('KiCad: dosyalar dengeli, adlar benzersiz, netler PCB’ye yazılır', () => {
  for (const i of [68, 142, 251]) {
    const c = PROJECTS[i].build();
    const refs = [...kicadRefs(c).values()];
    assert.equal(new Set(refs).size, refs.length);
    assert.ok(refs.every((r) => /^#?[A-Z]+\d+$/.test(r)), refs.join(' '));
    const d = autoPlace(c);
    for (const s of [kicadSch(c, { title: 'a "b" (c' }), kicadPcb(d)]) {
      let depth = 0;
      for (const ch of s.replace(/"(?:[^"\\]|\\.)*"/g, '')) {
        depth += ch === '(' ? 1 : ch === ')' ? -1 : 0;
        assert.ok(depth >= 0);
      }
      assert.equal(depth, 0);
      assert.ok(!/NaN|undefined/.test(s));
    }
    assert.match(kicadPcb(d), /\(net 1 "/);
    assert.equal(String.fromCharCode(...kicadZip(c, d, { name: 'x' }).slice(0, 2)), 'PK');
    assert.equal(placementCsv(d).trim().split('\n').length - 1, d.parts.length);
  }
});

test('ngspice köprüsü: komut içeren netlist reddedilir, tablo okunur', () => {
  const load = Module._load;
  Module._load = (r, ...a) => (r === 'electron' ? { ipcMain: { handle() {} } } : load(r, ...a));
  const { deck } = createRequire(import.meta.url)('../electron/ngspice.cjs');
  Module._load = load;
  const { c } = loop(['battery', { voltage: 5 }], ['resistor', { resistance: 1000 }]);
  const text = spiceNetlist(c, { title: 'x\n.control\nshell calc', analysis: 'op' }).text;
  assert.ok(!/^\.control/m.test(text));
  assert.match(deck({ text, nodes: ['N001'], mode: 'op' }), /print v\(N001\)/);
  for (const bad of ['.control\nshell calc\n.endc', '.include /etc/passwd', 'R1 1 0 1\n  .LIB x', 'shell rm']) assert.throws(() => deck({ text: bad, nodes: ['N001'], mode: 'op' }));
  assert.throws(() => deck({ text, nodes: ['n1; shell x'], mode: 'op' }));
  assert.throws(() => deck({ text, nodes: ['N001'], mode: 'tran', step: 1e-9, stop: 10 }));
  assert.equal(parseOp('v(n001) = 1.5e+00\n').get('N001'), 1.5);
  const t = parseTable(' 1 3 4\n 2 0 1\n', 1, true);
  assert.deepEqual(t.y[0], [5, 1]);
  near(curveError([0, 1, 2], [1, 1, 1.1], [0, 2], [1, 1]).max, 0.1, 1e-9);
});

test('veri ve rapor çıktıları', () => {
  const cols = [{ name: 'Süre', unit: 's', data: [0, 0.5] }, { name: 'V(N1)', unit: 'V', data: [1.25, null] }];
  const csv = exportData('csv', cols, {});
  assert.match(csv, /1,25/);
  for (const k of ['m', 'py']) assert.ok(!/undefined|null/.test(exportData(k, cols, { title: "a'b" })));
  const meta = { title: 'A <b> & "c"', lang: 'tr', rows: [['Hazırlayan', 'x<y']] };
  const blocks = [{ h: 'Bölüm' }, { p: 'a & b' }, { ul: ['x'] }, { table: { head: ['A'], rows: [['1 < 2']] } }];
  assert.match(reportHtml(meta, blocks), /A &lt;b&gt; &amp;/);
  const z = reportDocx(meta, blocks);
  assert.ok(z instanceof Uint8Array && z[0] === 0x50 && z[1] === 0x4b);
});

test('hazır projelerde analizler hatasız biter', () => {
  for (let i = 5; i < PROJECTS.length; i += 23) {
    const c = PROJECTS[i].build();
    assert.ok(outputs(c).length, PROJECTS[i].name);
    runErc(c);
    for (const n of opTable(c).nodes) assert.ok(n.v === null || Number.isFinite(n.v), `${PROJECTS[i].name} ${n.name}`);
  }
});

test('kart üstü yazı: alt simgeli adlar ayırt edilebilir basılır', () => {
  assert.deepEqual(textStrokes('R₁', 0, 0), textStrokes('R1', 0, 0));
  assert.notDeepEqual(textStrokes('R₁', 0, 0), textStrokes('R₂', 0, 0));
});
