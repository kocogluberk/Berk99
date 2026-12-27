// Anahtarlamalı güç kaynağı entegrelerinin SPICE alt devreleri: netlist biçimi her ortamda, sonuçlar ngspice varsa sınanır
import { test } from 'node:test';
import assert from 'node:assert/strict';
import Module, { createRequire } from 'node:module';
import { execFile, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Circuit } from '../src/circuit.js';
import { PROJECTS, NAMES } from '../src/presets-smps.js';
import { TL, UC, UC_MODELS, LM2575_V } from '../src/parts/smps.js';
import { spiceNetlist, toSpice } from '../src/export/spice.js';
import { parseOp, parseTable } from '../src/analysis/compare.js';
import { operatingPoint } from '../src/analysis/core.js';
import { transient } from '../src/analysis/tran.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} ≉ ${b} (±${tol})`);
const project = (key) => PROJECTS.find((p) => p.name === NAMES[key]).build();
const part = (c, type) => c.components.find((x) => x.type === type);
const T = (c, t) => ({ id: c.id, t });

/** Devre kurucu: add(tür, özellik), w(uç, uç…), P(parça)(pin adı) */
function kit() {
  let k = 0;
  const c = new Circuit();
  const add = (type, props = {}) => c.addComponent(type, props, { x: (k % 12) * 4, z: Math.floor(k++ / 12) * 4 });
  const w = (...pts) => pts.slice(1).forEach((p) => c.addWire(pts[0], p));
  const P = (u) => (n) => {
    const t = c.terminalsOf(u).findIndex((p) => p.name === n);
    assert.ok(t >= 0, `${u.type}: ${n}`);
    return T(u, t);
  };
  const R = (v) => add('resistor', { resistance: v, ratedPower: 100 });
  const C = (uF) => add('capacitor', { capacitance: uF });
  return { c, add, w, P, R, C, bat: (V, r = 0.02) => add('battery', { voltage: V, internalR: r }) };
}

/** Yalnız osilatör ve çıkış: COMP / VFB sabit, doluluk en çok değerinde */
function ucBench(model) {
  const { c, add, w, P, R, C, bat } = kit();
  const b = bat(12);
  const p = P(add('uc3843', { model }));
  const [rt, ct, rl] = [R(10000), C(0.0033), R(1000)];
  w(T(b, 0), p('VCC'));
  w(T(b, 1), p('GND'), T(ct, 1), p('ISENSE'), T(rl, 1), p('VFB'));
  w(p('VREF'), T(rt, 0));
  w(p('RT/CT'), T(rt, 1), T(ct, 0));
  w(p('OUT'), T(rl, 0));
  return { c, a: rl };
}
function tlBench({ dtc = 0, pp = false } = {}) {
  const { c, add, w, P, R, C, bat } = kit();
  const [b, vd] = [bat(12), bat(Math.max(dtc, 1e-3), 0.001)];
  const p = P(add('tl494'));
  const [rt, ct, a, e] = [R(12000), C(0.0022), R(470), R(470)];
  const G = T(b, 1);
  w(T(b, 0), p('VCC'), T(a, 0), T(e, 0));
  w(G, p('GND'), T(rt, 1), T(ct, 1), p('E1'), p('E2'), T(vd, 1), p('1IN+'), p('2IN+'));
  w(p('DTC'), T(vd, 0));
  w(p('RT'), T(rt, 0));
  w(p('CT'), T(ct, 0));
  w(p('C1'), T(a, 1));
  w(p('C2'), T(e, 1));
  w(p('REF'), p('1IN−'), p('2IN−'));
  w(p('OUTPUT CTRL'), pp ? p('REF') : G);
  return { c, a, e };
}
/** MC34063A düşürücü (24 → 5 V) ve yükseltici (12 → 24 V) */
function mcBench(kind) {
  const { c, add, w, P, R, C, bat } = kit();
  const o = { buck: { V: 24, CT: 0.00047, Rsc: 0.33, L: 0.22, Rl: 10, k: 3 }, boost: { V: 12, CT: 0.0015, Rsc: 0.22, L: 0.17, Rl: 240, k: 18.2 } }[kind];
  const b = bat(o.V);
  const p = P(add('mc34063'));
  const [rsc, rl, r1, r2, rd] = [o.Rsc, o.Rl, 1200, 1200 * o.k, 180].map(R);
  const ct = C(o.CT);
  const l = add('inductor', { inductance: o.L, resistance: 0.1 });
  const d = add('schottky');
  const co = add('electrolytic', { capacitance: 100, ratedVoltage: 50 });
  const G = T(b, 1);
  w(T(b, 0), p('VCC'), T(rsc, 0));
  w(G, p('GND'), T(ct, 1), T(r1, 1), T(co, 1), T(rl, 1));
  w(p('CT'), T(ct, 0));
  w(p('FB'), T(r1, 0), T(r2, 1));
  if (kind === 'boost') {
    w(p('IPK'), T(rsc, 1), T(l, 0), T(rd, 0));
    w(p('DRC'), T(rd, 1));
    w(p('SWE'), G);
    w(p('SWC'), T(l, 1), T(d, 0));
    w(T(d, 1), T(co, 0), T(rl, 0), T(r2, 0));
  } else {
    w(p('IPK'), T(rsc, 1), p('SWC'), p('DRC'));
    w(p('SWE'), T(l, 0), T(d, 1));
    w(T(d, 0), G);
    w(T(l, 1), T(co, 0), T(rl, 0), T(r2, 0));
  }
  return { c, a: rl, V: 1.25 * (1 + o.k) };
}
/** Ayarlı LM2575 (24 → 12 V); off: ON/OFF ucu girişte */
function lmBench({ off = false, model = 'sw' } = {}) {
  const { c, add, w, P, R, bat } = kit();
  const b = bat(24);
  const p = P(add('lm2575', { vout: 'ADJ', model }));
  const l = add('inductor', { inductance: 0.33, resistance: 0.1 });
  const co = add('electrolytic', { capacitance: 220, ratedVoltage: 35 });
  const d = add('schottky');
  const [rl, r2, r1] = [R(24), R(8760), R(1000)];
  const G = T(b, 1);
  w(T(b, 0), p('VIN'));
  w(G, p('GND'), T(co, 1), T(rl, 1), T(r1, 1), T(d, 0));
  w(p('ON/OFF'), off ? T(b, 0) : G);
  w(p('OUT'), T(l, 0), T(d, 1));
  w(T(l, 1), T(co, 0), T(rl, 0), T(r2, 0));
  w(p('FB'), T(r2, 1), T(r1, 0));
  return { c, a: rl, V: 1.23 * 9.76 };
}

// ---------------------------------------------------------------- netlist biçimi
/** Alt devreler: ad → { pins, body } */
function subckts(text) {
  const out = new Map();
  for (const m of text.matchAll(/^\.subckt (\S+) (.*)\n([\s\S]*?)^\.ends(?: (\S+))?$/gim)) {
    assert.ok(!out.has(m[1]), `${m[1]} iki kez tanımlı`);
    if (m[4]) assert.equal(m[4], m[1]);
    out.set(m[1], { pins: m[2].trim().split(/\s+/), body: m[3].trim().split('\n') });
  }
  return out;
}
function checkFormat(text, msg) {
  assert.doesNotMatch(text, /NaN|undefined|Infinity|null|\[object/, msg);
  const subs = subckts(text);
  for (const [name, { pins, body }] of subs) {
    const id = `${msg} ${name}`;
    assert.equal(new Set(pins).size, pins.length, `${id}: uç adları`);
    // ngspice "gnd" adını alt devre içinde bile 0 sayar: entegrenin toprağı devrenin toprağı olmak zorunda değildir
    assert.ok(![...pins, ...body].some((l) => /\bgnd\b/i.test(l)), `${id}: gnd düğümü`);
    const lines = body.filter((l) => !/^[*+]/.test(l));
    const names = lines.map((l) => l.split(/\s+/)[0].toLowerCase());
    assert.equal(new Set(names).size, names.length, `${id}: eleman adları tekil (${names.filter((x, i) => names.indexOf(x) !== i)})`);
    for (const l of lines) {
      assert.match(l, /^[BRCEGVILDSX]\w+ /i, `${id}: ${l}`);
      assert.equal((l.match(/\(/g) || []).length, (l.match(/\)/g) || []).length, `${id}: parantez: ${l}`);
      assert.doesNotMatch(l, /--|\+-|\+\+/, `${id}: işaret: ${l}`);
    }
    // ifadede geçen her düğüm bir elemana bağlı
    const nodes = new Set([...pins, '0', ...lines.flatMap((l) => l.split(/\s+/).slice(1, 3))]);
    for (const l of lines) for (const [, a, b] of l.matchAll(/V\((\w+)(?:,(\w+))?\)/g)) for (const q of [a, b]) assert.ok(!q || nodes.has(q), `${id}: tanımsız düğüm ${q}: ${l}`);
  }
  for (const l of text.split('\n').filter((q) => /^X/i.test(q) && !/^\.|^XU?\w*$/.test(q))) {
    const f = l.trim().split(/\s+/);
    const s = subs.get(f.at(-1));
    assert.ok(s, `${msg}: ${f.at(-1)} tanımı yok`);
    assert.equal(f.length - 2, s.pins.length, `${msg}: ${l}`);
  }
  return subs;
}

test('netlist: dört güç kaynağı projesinde entegre alt devresiyle yazılır, modelsiz parça kalmaz', () => {
  const want = { lm: 'X_LM2575_5_SW', mc: 'X_MC34063', uc: 'X_UC3843', tl: 'X_TL494' };
  for (const key of Object.keys(want)) {
    for (const o of [{}, { analysis: 'op', shunt: true }]) {
      const N = spiceNetlist(project(key), o);
      assert.deepEqual(N.unsupported.map((x) => x.label), [], key);
      const subs = checkFormat(N.text, key);
      assert.ok(subs.has(want[key]), `${key}: ${[...subs.keys()]}`);
      assert.equal(N.text.split('\n').filter((l) => new RegExp(`^XU\\S* .* ${want[key]}$`).test(l)).length, 1, key);
    }
  }
});

test('netlist: alt devre parçanın özelliklerinden beslenir (tür, benzetim kipi, bağlanış)', () => {
  for (const [id, m] of Object.entries(UC_MODELS)) {
    const s = checkFormat(toSpice(ucBench(id).c), id).get(`X_${id}`).body.join('\n');
    assert.ok(s.includes(`-${m.on})/`) && s.includes(`(${m.off}-V(vcc,com))`), `${id}: kilit eşikleri ${m.on} / ${m.off}`);
    assert.equal(/^Bff /m.test(s), !!m.half, `${id}: %50 flip-flop'u`);
    assert.ok(s.includes(`${UC.lo}-V(ct,com)`) && s.includes(`V(ct,com)-${UC.hi}`), `${id}: osilatör eşikleri`);
  }
  for (const [vout, V] of Object.entries(LM2575_V))
    for (const model of ['avg', 'sw']) {
      const c = project('lm');
      Object.assign(part(c, 'lm2575').props, { vout, model });
      const subs = checkFormat(toSpice(c), `${vout} ${model}`);
      const s = subs.get(`X_LM2575_${vout.replace('.', 'V')}_${model.toUpperCase()}`);
      assert.ok(s, `${vout} ${model}: ${[...subs.keys()]}`);
      assert.ok(s.body.join('\n').includes(`V(fb,com)/${V}`), `${vout}: referans`);
    }
  const tl = (o) => checkFormat(toSpice(tlBench(o).c), 'tl');
  assert.ok(tl({}).has('X_TL494') && !/^Bff /m.test(tl({}).get('X_TL494').body.join('\n')));
  assert.ok(tl({ pp: true }).has('X_TL494_PP') && /^Bff /m.test(tl({ pp: true }).get('X_TL494_PP').body.join('\n')));
  for (const k of ['buck', 'boost']) assert.ok(checkFormat(toSpice(mcBench(k).c), k).has('X_MC34063'));
});

test('netlist: aynı devrede iki ayrı tür iki alt devre, aynı tür tek alt devre yazar', () => {
  const c = project('uc');
  for (const [i, model] of ['UC3844', 'UC3843'].entries()) {
    const x = c.addComponent('uc3843', { model }, { x: 60 + i * 6, z: 60 });
    for (const t of [4, 6]) c.addWire(T(x, t), T(part(c, 'uc3843'), t)); // GND, VCC
  }
  const text = toSpice(c);
  const subs = checkFormat(text, 'iki tür');
  assert.ok(subs.has('X_UC3843') && subs.has('X_UC3844'));
  assert.equal((text.match(/^XU.* X_UC3843$/gm) || []).length, 2);
});

test('netlist: 78xx ve 555 alt devrelerinde de toprak ucu "gnd" adını taşımaz', () => {
  const { c, add, w, P, R, bat } = kit();
  const [b, u, q, rl] = [bat(15), add('lm7812'), add('ne555'), R(100)];
  const p = P(q);
  c.addWire(T(b, 0), T(u, 0));
  w(T(b, 1), T(rl, 1), p('GND'), p('TRIG'), p('THR'));
  w(p('VCC'), p('RESET'), T(b, 0));
  w(T(u, 2), T(rl, 0));
  w(T(u, 1), T(b, 1));
  const subs = checkFormat(toSpice(c), '7812 + 555');
  assert.equal(subs.size, 2, [...subs.keys()].join());
});

// ---------------------------------------------------------------- ngspice ile karşılaştırma
const exe = spawnSync('ngspice', ['--version']).error ? null : 'ngspice';
const SKIP = exe ? false : 'ngspice kurulu değil';
const load = Module._load;
Module._load = (r, ...a) => (r === 'electron' ? { ipcMain: { handle() {} } } : load(r, ...a));
const { deck } = createRequire(import.meta.url)('../electron/ngspice.cjs');
Module._load = load;

/** Uygulamanın yazdığı dosyayı çalıştırır (yalnız süre sınırı daha gevşek: takım yüklü makinede de koşar) */
async function spice(req) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spice-smps-'));
  try {
    fs.writeFileSync(path.join(dir, 'a.cir'), deck(req));
    const log = await new Promise((ok) => execFile(exe, ['-b', 'a.cir'], { cwd: dir, timeout: 240e3, maxBuffer: 1 << 26 }, (_, out, err) => ok(`${out}\n${err}`)));
    const f = path.join(dir, 'out.txt');
    assert.doesNotMatch(log, /timestep too small|singular matrix|no such|error/i, log.slice(-1500));
    return { log, data: fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '' };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
/** Son `tail` saniyenin zaman ağırlıklı ortalaması, tepeden tepeye değeri ve yükselen kenar frekansı */
function measure(t, y, tail) {
  const t0 = t.at(-1) - tail;
  let i = t.findIndex((q) => q >= t0);
  const o = { s: 0, min: Infinity, max: -Infinity };
  const from = t[i];
  for (const v of y.slice(i)) [o.min, o.max] = [Math.min(o.min, v), Math.max(o.max, v)];
  const mid = (o.min + o.max) / 2;
  const up = [];
  for (i++; i < t.length; i++) {
    o.s += ((y[i] + y[i - 1]) / 2) * (t[i] - t[i - 1]);
    if (y[i - 1] < mid && y[i] >= mid) up.push(t[i - 1] + ((mid - y[i - 1]) / (y[i] - y[i - 1])) * (t[i] - t[i - 1]));
  }
  return { mean: o.s / (t.at(-1) - from), pp: o.max - o.min, max: o.max, f: (up.length - 1) / (up.at(-1) - up[0]) };
}
/** Aynı geçici hal iki çözücüde; ölçü: parçaların uç gerilimi */
async function both(c, parts, ms, tail, step = (ms * 1e-3) / 2000) {
  const N = spiceNetlist(c, { analysis: 'op', shunt: true });
  assert.deepEqual(N.unsupported.map((x) => x.label), []);
  const nodes = parts.flatMap((p) => [N.nodeOf(p.id, 0), N.nodeOf(p.id, 1)]);
  const uniq = [...new Set(nodes)].filter((q) => q !== '0');
  const { data } = await spice({ text: N.text, nodes: uniq, mode: 'tran', step, stop: ms * 1e-3 });
  const g = parseTable(data, uniq.length, false);
  assert.ok(g.x.at(-1) > ms * 0.999e-3, `ngspice ${g.x.at(-1)} s'de durdu`);
  const at = (q, i) => (q === '0' ? 0 : g.y[uniq.indexOf(q)][i]);
  const a = await transient(c, { tStop: ms * 1e-3, tStep: Math.max(step / 4, (ms * 1e-3) / 19000), outs: parts.map((p) => ({ kind: 'V', comp: p.id })) });
  const ng = parts.map((_, k) => measure(g.x, g.x.map((_x, i) => at(nodes[2 * k], i) - at(nodes[2 * k + 1], i)), tail));
  return { us: parts.map((_, k) => measure([...a.t], [...a.y[k]], tail)), ng };
}

for (const [key, ms, V] of [['lm', 12, 5], ['mc', 12, -12.1], ['uc', 6, 18], ['tl', 16, 12]])
  test(`ngspice: ${NAMES[key]} — ortalama çıkış ve dalgalanma bizim çözücüyle uyuşur`, { skip: SKIP }, async () => {
    const c = project(key);
    const { us: [a], ng: [b] } = await both(c, [c.components.find((x) => x.label === 'V_o')], ms, 1e-3);
    near(a.mean, V, Math.abs(V) * 0.02, 'biz');
    near(b.mean, a.mean, Math.abs(V) * 0.01, 'ngspice');
    assert.ok(b.pp < Math.max(2 * a.pp, 0.01 * Math.abs(V)), `dalgalanma: ngspice ${b.pp}, biz ${a.pp}`);
  });

test('ngspice: UC384x osilatörü, en büyük doluluk ve düşük gerilim kilidi', { skip: SKIP }, async () => {
  for (const model of ['UC3843', 'UC3845', 'UC3844']) {
    const x = ucBench(model);
    const { us: [a], ng: [b] } = await both(x.c, [x.a], 1, 0.6e-3, 0.5e-6);
    if (model === 'UC3844') {
      // 12 V, 16 V'luk kalkış eşiğinin altında: çıkış açılmaz
      near(a.max, 0, 0.01, model);
      near(b.max, 0, 0.01, model);
      continue;
    }
    near(b.f / a.f, 1, 0.02, `${model} f`);
    near(b.max, a.max, 0.2, `${model} VOH`);
    near(b.mean / b.max, a.mean / a.max, 0.01, `${model} D`);
    near(b.f * (model === 'UC3845' ? 2 : 1), 1.72 / (1e4 * 3.3e-9), 2500, `${model} f kuramsal`);
  }
});

test('ngspice: TL494 ölü zaman ve sırayla (push-pull) çalışma', { skip: SKIP }, async () => {
  for (const o of [{ dtc: 0 }, { dtc: 1.5 }, { pp: true }]) {
    const x = tlBench(o);
    const { us, ng } = await both(x.c, [x.a, x.e], 1, 0.5e-3, 0.5e-6);
    us.forEach((a, k) => {
      near(ng[k].f / a.f, 1, 0.02, `${JSON.stringify(o)} f${k + 1}`);
      near(ng[k].mean, a.mean, 0.12, `${JSON.stringify(o)} ortalama ${k + 1}`);
    });
    near(ng[0].f * (o.pp ? 2 : 1), 1.1 / (12e3 * 2.2e-9), 2500, 'f kuramsal');
    if (o.dtc) near(ng[0].mean / ng[0].max, ((TL.hi - o.dtc - TL.dtOff) / (TL.hi - TL.lo)) * 0.955, 0.03, 'D(1,5 V)');
  }
});

test('ngspice: MC34063A düşürücü ve yükseltici, ayarlı LM2575 (iki kip) ve kapatma ucu', { skip: SKIP }, async () => {
  for (const [name, x, ms] of [['buck', mcBench('buck'), 4], ['boost', mcBench('boost'), 5], ['ADJ sw', lmBench(), 10], ['ADJ avg', lmBench({ model: 'avg' }), 10]]) {
    const { us: [a], ng: [b] } = await both(x.c, [x.a], ms, 0.8e-3);
    near(b.mean, x.V, x.V * 0.02, name);
    near(b.mean, a.mean, x.V * 0.01, name);
  }
  const x = lmBench({ off: true });
  const { ng: [b] } = await both(x.c, [x.a], 1, 0.5e-3);
  near(b.mean, 0, 0.05, 'ON/OFF yüksek');
});

test('ngspice: toprak ucu 0 V olmayan regülatör (7812 + 5 V) doğru çözülür', { skip: SKIP }, async () => {
  const { c, w, add, R, bat } = kit();
  const [b, v, u, rl] = [bat(24), bat(5), add('lm7812'), R(1000)];
  const pin = (re) => T(u, c.terminalsOf(u).findIndex((q) => re.test(q.name)));
  w(T(b, 0), pin(/^(IN|GİRİŞ|VIN)/i));
  w(pin(/GND/i), T(v, 0));
  w(T(b, 1), T(v, 1), T(rl, 1));
  w(pin(/^(OUT|ÇIKIŞ|VOUT)/i), T(rl, 0));
  const N = spiceNetlist(c, { analysis: 'op', shunt: true });
  const node = N.nodeOf(rl.id, 0);
  near(parseOp((await spice({ text: N.text, nodes: [node], mode: 'op' })).log).get(node.toUpperCase()), 17, 0.05, 'Vç');
});

test('ngspice: çalışma noktası (.op) yakınsar ve bizimkiyle aynıdır', { skip: SKIP }, async () => {
  for (const key of ['lm', 'mc', 'uc', 'tl']) {
    const c = project(key);
    const N = spiceNetlist(c, { analysis: 'op', shunt: true });
    const vm = c.components.find((x) => x.label === 'V_o');
    const node = N.nodeOf(vm.id, 0);
    const v = parseOp((await spice({ text: N.text, nodes: [node], mode: 'op' })).log).get(node.toUpperCase());
    near(v, operatingPoint(c).sim.result.comp.get(vm.id).V, 0.02, key);
  }
});
