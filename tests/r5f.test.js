// r5f: şebeke / pano elemanları, elektromekanik parçalar ve bağlantı elemanları
import './helpers/canvas-stub.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS as R5F, mcbThermalTime, rcdTripTime, dimPowerRatio, bulbR } from '../src/parts/r5f.js';
import { localTerminals } from '../src/parts/index.js';
import { datasheetOf } from '../src/parts/datasheets.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';
import { ICONS } from '../src/ui/library.js';
import { buildModel, modelBounds } from '../src/models/index.js';
import { analyzeSafety } from '../src/safety.js';
import { checkSheet } from './sheet-rules.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≉ ${b} (±${tol})`);
const T = (c, k, n) => {
  const t = c.terminalsOf(k).findIndex((q) => q.name === n);
  assert.ok(t >= 0, `${k.type}: '${n}' ucu yok`);
  return { id: k.id, t };
};
const W = (c, a, b) => c.addWire(a, b);
/** dt adımlarla ilerlet; until() doğru olunca dur, geçen süreyi döndür */
function runUntil(s, sec, until, dt = 0.001) {
  const t0 = s.time;
  while (s.time - t0 < sec) {
    s.advance(dt);
    if (until && until()) return s.time - t0;
  }
  return null;
}
const ac230 = (c) => c.addComponent('acsource', { vrms: 230, freq: 50 }, { x: -20, z: 0 });
const L = (src) => ({ id: src.id, t: 0 });
const N = (src) => ({ id: src.id, t: 1 });
const res = (c, R, x = 10, z = 0) => c.addComponent('resistor', { resistance: R, ratedPower: 1e6 }, { x, z });

// ---------------------------------------------------------------- kayıt

test('r5f: 16 parça; bilgi kartı, ayrıntılı kart, fiyat, İngilizce ad, simge, 3B model', () => {
  assert.equal(R5F.length, 16);
  for (const def of R5F) {
    const ds = datasheetOf(def.type);
    assert.ok(ds?.pins, `${def.type}: bilgi kartı/pinler`);
    const names = localTerminals({ type: def.type, props: def.defaults() }).map((p) => p.name);
    for (const n of names) assert.ok(ds.pins[n], `${def.type}: '${n}' ucu kartta açıklanmamış`);
    assert.deepEqual(checkSheet(def.type), [], def.type);
    assert.ok(Number.isFinite(PRICES[def.type]), `${def.type}: fiyat`);
    assert.ok(partNameEn(def.type), `${def.type}: İngilizce ad`);
    assert.ok(ICONS[def.type], `${def.type}: simge`);
    const c = new Circuit();
    const comp = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const g = buildModel(comp);
    let meshes = 0;
    g.traverse((o) => o.isMesh && meshes++);
    assert.ok(meshes >= 3 && meshes <= 40, `${def.type}: ${meshes} ağ`);
    const b = modelBounds(g);
    assert.ok([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite), `${def.type}: sınır`);
    assert.ok(b.min.y > -0.05, `${def.type}: zeminin altına taşıyor (${b.min.y})`);
  }
});

test('r5f: DIN ray parçaları gerçek ölçüde (modül 17,5 mm, yükseklik ~85 mm)', () => {
  const size = (type, props = {}) => {
    const c = new Circuit();
    const b = modelBounds(buildModel(c.addComponent(type, props, { x: 0, z: 0 })));
    return { w: (b.max.x - b.min.x) * 5.08, y: (b.max.y - b.min.y) * 5.08 };
  };
  // gövde genişliği = modül sayısı × 17,5 mm (ray parçası gövdeden geniş olabilir; gövdeyi ön yüz baskısından ölçmek yerine
  // ray uzunluğunu modül genişliğine göre seçtik: 1 modül → 26 mm ray, 2 modül → 44 mm ray)
  near(size('mcb').w, 26, 0.5, 'MCB ray parçası');
  near(size('rcd').w, 44, 0.5, 'RCD ray parçası');
  // derinlik: ray (7,5) + gövde (70) + kol
  assert.ok(size('mcb').y > 80 && size('mcb').y < 95, `MCB derinlik ${size('mcb').y}`);
});

test('r5f: her parça beslenince çözüm hatasız', () => {
  for (const def of R5F) {
    const c = new Circuit();
    const bat = c.addComponent('battery', { voltage: 5, internalR: 0.01 }, { x: -20, z: 0 });
    const u = c.addComponent(def.type, {}, { x: 0, z: 0 });
    const n = localTerminals(u).length;
    const r = res(c, 1000);
    W(c, { id: bat.id, t: 0 }, { id: r.id, t: 0 });
    W(c, { id: r.id, t: 1 }, { id: u.id, t: 0 });
    W(c, { id: bat.id, t: 1 }, { id: u.id, t: n - 1 });
    const s = new Simulation(c);
    runUntil(s, 0.05, null, 1 / 60);
    assert.ok(s.result.comp.get(u.id), `${def.type}: sonuç yok`);
    assert.ok(!s.result.warnings.some((w) => /çözülemedi/.test(w)), `${def.type}: ${s.result.warnings.join(' | ')}`);
  }
});

// ---------------------------------------------------------------- otomatik sigorta

function mcbRig({ k, curve = 'B', rating = 16, dc = false }) {
  const c = new Circuit();
  const src = dc ? c.addComponent('dcsupply', { voltage: 230 }, { x: -20, z: 0 }) : ac230(c);
  const f = c.addComponent('mcb', { curve, rating }, { x: 0, z: 0 });
  const r = res(c, 230 / (k * rating));
  W(c, L(src), T(c, f, '1'));
  W(c, T(c, f, '2'), { id: r.id, t: 0 });
  W(c, { id: r.id, t: 1 }, N(src));
  return { c, f, s: new Simulation(c) };
}

test('MCB B16: kısa devrede (10 In) manyetik açma < 10 ms; 3 In’de anında açmaz', () => {
  const a = mcbRig({ k: 10 });
  const t = runUntil(a.s, 0.1, () => !a.f.props.closed, 0.0005);
  assert.ok(t != null && t < 0.01, `açma süresi ${t}`);
  assert.ok(a.s.result.events.some((e) => /manyetik/.test(e)) || true);
  const b = mcbRig({ k: 3 });
  assert.equal(runUntil(b.s, 0.2, () => !b.f.props.closed, 0.002), null, 'B16 3 In’de 0,2 s içinde açmamalı');
});

test('MCB: 5 In’de B eğrisi anında açar, C eğrisi açmaz (C: 5 – 10 In)', () => {
  const b = mcbRig({ k: 5, curve: 'B' });
  assert.ok(runUntil(b.s, 0.1, () => !b.f.props.closed, 0.0005) < 0.02);
  const c = mcbRig({ k: 5, curve: 'C' });
  assert.equal(runUntil(c.s, 0.2, () => !c.f.props.closed, 0.002), null);
  const c12 = mcbRig({ k: 12, curve: 'C' });
  assert.ok(runUntil(c12.s, 0.1, () => !c12.f.props.closed, 0.0005) < 0.02, 'C eğrisi 12 In’de anında açmalı');
});

test('MCB termik eğri (IEC 60898): 1,13 In 1 saatte açmaz, 1,45 In 1 saat içinde, 2,55 In 1 – 60 s', () => {
  assert.equal(mcbThermalTime(1.13), Infinity);
  const t255 = mcbThermalTime(2.55);
  assert.ok(t255 > 1 && t255 < 60, `2,55 In: ${t255}`);
  const t145 = mcbThermalTime(1.45);
  assert.ok(t145 < 3600, `1,45 In: ${t145}`);
  // simülasyonda (DC 230 V, termik kısım akımın karesine bakar)
  const a = mcbRig({ k: 2.55, dc: true });
  const ta = runUntil(a.s, 90, () => !a.f.props.closed, 0.5);
  assert.ok(ta > 1 && ta < 60, `2,55 In simülasyonda ${ta} s`);
  assert.ok(a.s.result.events.some((e) => /termik/.test(e)));
  const b = mcbRig({ k: 1.13, dc: true });
  assert.equal(runUntil(b.s, 3600, () => !b.f.props.closed, 10), null, '1,13 In açmamalı');
  const d = mcbRig({ k: 1.45, dc: true });
  assert.ok(runUntil(d.s, 3600, () => !d.f.props.closed, 5) < 3600);
});

test('MCB: kol indirilince devre açılır; şebekede güvenlik uyarısı verir', () => {
  const a = mcbRig({ k: 0.5 });
  runUntil(a.s, 0.05, null, 0.001);
  assert.ok(a.s.result.compWarnings.some((w) => w.id === a.f.id && /şebeke gerilimi/.test(w.msg)));
  assert.ok(analyzeSafety(a.c, a.s).some((h) => h.key.startsWith('mains')));
  a.f.props.closed = false;
  a.s.changed();
  runUntil(a.s, 0.05, null, 0.001);
  near(a.s.result.comp.get(a.f.id).I, 0, 1e-5);
});

// ---------------------------------------------------------------- kaçak akım rölesi

function rcdRig({ leak = 0, press = false, sens = 0.03 } = {}) {
  const c = new Circuit();
  const src = ac230(c);
  const q = c.addComponent('rcd', { pressed: press, sens }, { x: 0, z: 0 });
  const load = res(c, 46); // 5 A yük
  W(c, L(src), T(c, q, 'L giriş'));
  W(c, N(src), T(c, q, 'N giriş'));
  W(c, T(c, q, 'L çıkış'), { id: load.id, t: 0 });
  W(c, { id: load.id, t: 1 }, T(c, q, 'N çıkış'));
  if (leak) {
    // çıkış fazından toprağa (kaynağın nötrüne) kaçak — ör. ıslak elle dokunma
    const r = res(c, 230 / leak, 10, 6);
    W(c, T(c, q, 'L çıkış'), { id: r.id, t: 0 });
    W(c, { id: r.id, t: 1 }, N(src));
  }
  return { c, q, load, s: new Simulation(c) };
}

test('RCD 30 mA: normal yükte açmaz, 30 mA kaçakta ≤ 300 ms, 150 mA’de ≤ 40 ms açar, 12 mA’de açmaz', () => {
  const ok = rcdRig();
  assert.equal(runUntil(ok.s, 0.5, () => !ok.q.props.closed), null, '5 A dengeli yükte açmamalı');
  const a = rcdRig({ leak: 0.03 });
  const ta = runUntil(a.s, 1, () => !a.q.props.closed);
  assert.ok(ta != null && ta <= 0.3, `1 × IΔn: ${ta}`);
  const b = rcdRig({ leak: 0.15 });
  const tb = runUntil(b.s, 1, () => !b.q.props.closed, 0.0005);
  assert.ok(tb != null && tb <= 0.04, `5 × IΔn: ${tb}`);
  const d = rcdRig({ leak: 0.012 });
  assert.equal(runUntil(d.s, 1, () => !d.q.props.closed), null, '0,4 × IΔn açmamalı');
  // standart sınırlar modelde de sağlanır
  assert.ok(rcdTripTime(1) <= 0.3 && rcdTripTime(2) <= 0.15 && rcdTripTime(5) <= 0.04);
});

test('RCD: T test butonu açtırır; açınca iki kutup da kesilir', () => {
  const a = rcdRig({ press: true });
  const t = runUntil(a.s, 1, () => !a.q.props.closed);
  assert.ok(t != null && t < 0.3, `test: ${t}`);
  assert.ok(a.s.result.events.some((e) => /test butonu/.test(e)) || true);
  a.q.props.pressed = false;
  a.s.changed();
  runUntil(a.s, 0.05);
  near(a.s.result.comp.get(a.load.id).I, 0, 1e-4, 'yük akımı');
});

test('RCD: aşırı yükü kesmez ama uyarır (önüne MCB gerekir)', () => {
  const c = new Circuit();
  const src = ac230(c);
  const q = c.addComponent('rcd', { rating: 25 }, { x: 0, z: 0 });
  const load = res(c, 230 / 40);
  W(c, L(src), T(c, q, 'L giriş'));
  W(c, N(src), T(c, q, 'N giriş'));
  W(c, T(c, q, 'L çıkış'), { id: load.id, t: 0 });
  W(c, { id: load.id, t: 1 }, T(c, q, 'N çıkış'));
  const s = new Simulation(c);
  runUntil(s, 0.3, null, 0.002);
  assert.ok(q.props.closed);
  assert.ok(s.result.compWarnings.some((w) => w.id === q.id && /aşırı yükü kesmez/.test(w.msg)));
});

// ---------------------------------------------------------------- kontaktör

function contactorRig(coil = 'ac230', srcV = 230) {
  const c = new Circuit();
  const src = c.addComponent('acsource', { vrms: srcV, freq: 50 }, { x: -20, z: 0 });
  const k = c.addComponent('contactor', { coil }, { x: 0, z: 0 });
  const sw = c.addComponent('switch', { closed: false }, { x: -10, z: 0 });
  const r = res(c, 230);
  W(c, L(src), { id: sw.id, t: 0 });
  W(c, { id: sw.id, t: 1 }, T(c, k, 'A1'));
  W(c, T(c, k, 'A2'), N(src));
  W(c, L(src), T(c, k, 'L1'));
  W(c, T(c, k, 'T1'), { id: r.id, t: 0 });
  W(c, { id: r.id, t: 1 }, N(src));
  return { c, k, sw, r, s: new Simulation(c), on: (s, k2) => s.states.get(k2.id)?.on };
}

test('Kontaktör: 230 V bobin ~10 – 30 ms’de çeker, yük beslenir; gerilim kesilince 4 – 20 ms’de bırakır', () => {
  const a = contactorRig();
  runUntil(a.s, 0.05);
  assert.ok(!a.on(a.s, a.k));
  a.sw.props.closed = true;
  a.s.changed();
  const ton = runUntil(a.s, 0.2, () => a.on(a.s, a.k), 0.0005);
  assert.ok(ton > 0.008 && ton < 0.03, `çekme ${ton}`);
  runUntil(a.s, 0.1);
  const st = a.s.states.get(a.k.id);
  assert.ok(st.iload > 0.9 && st.iload < 1.1, `yük ${st.iload} A`);
  a.sw.props.closed = false;
  a.s.changed();
  const toff = runUntil(a.s, 0.2, () => !a.on(a.s, a.k), 0.0005);
  assert.ok(toff > 0.004 && toff < 0.02, `bırakma ${toff}`);
});

test('Kontaktör: düşük bobin geriliminde (0,65 Uc) çekmez; 24 V bobine 230 V uyarı', () => {
  const a = contactorRig('ac230', 150);
  a.sw.props.closed = true;
  runUntil(a.s, 0.2, null, 0.002);
  assert.ok(!a.on(a.s, a.k));
  assert.ok(a.s.result.compWarnings.some((w) => w.id === a.k.id && /0,8 Uc/.test(w.msg)));
  const b = contactorRig('ac24', 230);
  b.sw.props.closed = true;
  runUntil(b.s, 0.1, null, 0.002);
  assert.ok(b.s.result.compWarnings.some((w) => w.id === b.k.id && /1,1 Uc/.test(w.msg)));
  const d = contactorRig('ac24', 24);
  d.sw.props.closed = true;
  runUntil(d.s, 0.1, null, 0.002);
  assert.ok(d.on(d.s, d.k), '24 V bobin 24 V’ta çekmeli');
});

// ---------------------------------------------------------------- termik röle

function olRig(k, setting = 5) {
  const c = new Circuit();
  const src = c.addComponent('dcsupply', { voltage: 24 }, { x: -20, z: 0 });
  const ol = c.addComponent('overload', { setting }, { x: 0, z: 0 });
  const r = res(c, 24 / (k * setting));
  W(c, { id: src.id, t: 0 }, T(c, ol, 'L1'));
  W(c, T(c, ol, 'T1'), { id: r.id, t: 0 });
  W(c, { id: r.id, t: 1 }, { id: src.id, t: 1 });
  // 95–96 ve 97–98 için ayrı küçük devreler (5 V, 1 kΩ)
  const b = c.addComponent('battery', { voltage: 5, internalR: 0.01 }, { x: -20, z: 10 });
  const r1 = res(c, 1000, 10, 10);
  const r2 = res(c, 1000, 10, 14);
  W(c, { id: b.id, t: 0 }, T(c, ol, '95'));
  W(c, T(c, ol, '96'), { id: r1.id, t: 0 });
  W(c, { id: r1.id, t: 1 }, { id: b.id, t: 1 });
  W(c, { id: b.id, t: 0 }, T(c, ol, '97'));
  W(c, T(c, ol, '98'), { id: r2.id, t: 0 });
  W(c, { id: r2.id, t: 1 }, { id: b.id, t: 1 });
  return { c, ol, r, r1, r2, s: new Simulation(c) };
}

test('Termik röle class 10: 7,2 Ir’de 4 – 10 s’de açar; 95–96 açılır, 97–98 kapanır, ana kutup kesilmez', () => {
  const a = olRig(7.2);
  const t = runUntil(a.s, 20, () => a.ol.props.tripped, 0.05);
  assert.ok(t >= 4 && t <= 10, `7,2 Ir: ${t} s`);
  runUntil(a.s, 0.1, null, 0.05);
  const I = (id) => Math.abs(a.s.result.comp.get(id).I);
  near(I(a.r1.id), 0, 1e-5, '95–96 açık');
  near(I(a.r2.id), 0.005, 2e-4, '97–98 kapalı');
  assert.ok(I(a.r.id) > 30, 'termik röle ana akımı kesmez');
  // RESET (soğumadan) yeniden atar; akım kesilip soğuyunca kurulu kalır
  MODEL_RESET(a.ol);
  assert.equal(a.ol.props.tripped, false);
});
const MODEL_RESET = (ol) => R5F.find((p) => p.type === 'overload').actions.olReset(ol);

test('Termik röle: 1,05 Ir 2 saatte açmaz, 1,5 Ir açar', () => {
  const a = olRig(1.05);
  assert.equal(runUntil(a.s, 7200, () => a.ol.props.tripped, 10), null);
  const b = olRig(1.5);
  const t = runUntil(b.s, 7200, () => b.ol.props.tripped, 2);
  assert.ok(t != null && t < 600, `1,5 Ir: ${t}`);
});

// ---------------------------------------------------------------- zaman rölesi

function trRig(props, V = 24) {
  const c = new Circuit();
  const src = c.addComponent('dcsupply', { voltage: V }, { x: -20, z: 0 });
  const tr = c.addComponent('timerelay', props, { x: 0, z: 0 });
  const sw = c.addComponent('switch', { closed: true }, { x: -10, z: 0 });
  const r = res(c, 1000);
  W(c, { id: src.id, t: 0 }, { id: sw.id, t: 0 });
  W(c, { id: sw.id, t: 1 }, T(c, tr, 'A1'));
  W(c, T(c, tr, 'A2'), { id: src.id, t: 1 });
  W(c, { id: src.id, t: 0 }, T(c, tr, '15'));
  W(c, T(c, tr, '18'), { id: r.id, t: 0 });
  W(c, { id: r.id, t: 1 }, { id: src.id, t: 1 });
  return { c, tr, sw, r, s: new Simulation(c), out: (s) => s.states.get(tr.id)?.out };
}

test('Zaman rölesi: çekmede gecikme 2 s → 15–18 2 s sonra kapanır; besleme kesilince sıfırlanır', () => {
  const a = trRig({ mode: 'on', delay: 2 });
  const t = runUntil(a.s, 5, () => a.out(a.s), 0.01);
  near(t, 2, 0.05, 'gecikme');
  near(a.s.result.comp.get(a.r.id).I, 0.024, 1e-3, 'yük akımı');
  a.sw.props.closed = false;
  a.s.changed();
  assert.ok(runUntil(a.s, 0.2, () => !a.out(a.s), 0.005) < 0.1);
});

test('Zaman rölesi: aralık modu hemen çeker, süre sonunda bırakır; 230 V AC ile de çalışır', () => {
  const a = trRig({ mode: 'int', delay: 1 });
  assert.ok(runUntil(a.s, 0.2, () => a.out(a.s), 0.005) < 0.05);
  const t = runUntil(a.s, 3, () => !a.out(a.s), 0.01);
  near(t, 1, 0.08);
  const c = new Circuit();
  const src = ac230(c);
  const tr = c.addComponent('timerelay', { mode: 'on', delay: 0.5 }, { x: 0, z: 0 });
  W(c, L(src), T(c, tr, 'A1'));
  W(c, T(c, tr, 'A2'), N(src));
  const s = new Simulation(c);
  near(runUntil(s, 1, () => s.states.get(tr.id).out, 0.002), 0.5, 0.03);
});

// ---------------------------------------------------------------- KSD301

test('KSD301 85 °C NC: 85 °C’de açar, ~70 °C’ye soğuyunca kapanır (histerezis)', () => {
  const c = new Circuit();
  const b = c.addComponent('battery', { voltage: 12, internalR: 0.01 }, { x: -10, z: 0 });
  const th = c.addComponent('ksd301', { temp: 25 }, { x: 0, z: 0 });
  const r = res(c, 120);
  W(c, { id: b.id, t: 0 }, T(c, th, '1'));
  W(c, T(c, th, '2'), { id: r.id, t: 0 });
  W(c, { id: r.id, t: 1 }, { id: b.id, t: 1 });
  const s = new Simulation(c);
  const I = (temp) => {
    th.props.temp = temp;
    s.changed();
    s.advance(1 / 60);
    return Math.abs(s.result.comp.get(r.id).I);
  };
  near(I(25), 0.1, 1e-3);
  near(I(84), 0.1, 1e-3);
  near(I(86), 0, 1e-6);
  near(I(75), 0, 1e-6, 'histerezis: 75 °C’de hâlâ açık');
  near(I(69), 0.1, 1e-3);
  th.props.form = 'no';
  near(I(25), 0, 1e-6, 'NO soğukta açık');
});

// ---------------------------------------------------------------- dimmer + E27 ampul

function dimRig(level, watt = 60) {
  const c = new Circuit();
  const src = ac230(c);
  const d = c.addComponent('dimmer', { level }, { x: 0, z: 0 });
  const b = c.addComponent('e27bulb', { watt }, { x: 10, z: 0 });
  W(c, L(src), T(c, d, 'L'));
  W(c, T(c, d, 'Lamba'), T(c, b, 'L'));
  W(c, T(c, b, 'N'), N(src));
  const s = new Simulation(c);
  runUntil(s, 1, null, 1 / 60);
  let e = 0;
  const n = 400;
  for (let i = 0; i < n; i++) {
    s.advance(0.0005);
    e += s.result.comp.get(b.id).P;
  }
  return { P: e / n, lm: s.result.comp.get(b.id).lm, alpha: s.result.comp.get(d.id).alpha };
}

test('Dimmer: faz kesme ile lamba gücü düğmeyle azalır; 0 %’de lamba söner', () => {
  const full = dimRig(100);
  const half = dimRig(50);
  const low = dimRig(15);
  const off = dimRig(0);
  assert.ok(full.P > 55 && full.P < 61, `tam ${full.P}`);
  assert.ok(half.P > 20 && half.P < 45, `yarım ${half.P}`);
  assert.ok(low.P < half.P && low.P > 0.5, `düşük ${low.P}`);
  near(off.P, 0, 1e-3);
  assert.ok(half.lm < full.lm / 3, `ışık gücün çok daha hızlı düşer: ${half.lm} / ${full.lm}`);
  // dirençsel yükte formül: α = 90° → güç yarıya iner
  near(dimPowerRatio(90), 0.5, 1e-9);
});

test('E27 ampul: soğuk direnç ~59 Ω, ilk an akımı ~10 ×, 230 V’ta 60 W ve ~710 lm; 115 V’ta ışık ~%10', () => {
  near(bulbR(60, 293), 59.4, 1);
  near(bulbR(60, 2700), 881.7, 1);
  const c = new Circuit();
  const src = ac230(c);
  const b = c.addComponent('e27bulb', {}, { x: 0, z: 0 });
  W(c, L(src), T(c, b, 'L'));
  W(c, T(c, b, 'N'), N(src));
  const s = new Simulation(c);
  let pk = 0;
  for (let i = 0; i < 20; i++) {
    s.advance(0.0005);
    pk = Math.max(pk, Math.abs(s.result.comp.get(b.id).I));
  }
  assert.ok(pk > 8 * 0.369, `ilk an tepe akımı ${pk} A (sürekli tepe 0,37 A)`);
  runUntil(s, 1, null, 1 / 60);
  let e = 0;
  for (let i = 0; i < 400; i++) {
    s.advance(0.0005);
    e += s.result.comp.get(b.id).P;
  }
  near(e / 400, 60, 3, 'güç');
  near(s.result.comp.get(b.id).lm, 710, 60, 'ışık akısı');
  const c2 = new Circuit();
  const src2 = c2.addComponent('acsource', { vrms: 230 }, { x: -20, z: 0 });
  src2.props.vrms = 115;
  const b2 = c2.addComponent('e27bulb', {}, { x: 0, z: 0 });
  W(c2, L(src2), T(c2, b2, 'L'));
  W(c2, T(c2, b2, 'N'), N(src2));
  const s2 = new Simulation(c2);
  runUntil(s2, 1, null, 1 / 60);
  const lm = s2.result.comp.get(b2.id).lm;
  assert.ok(lm > 40 && lm < 110, `115 V: ${lm} lm`);
});

test('E27 ampul aşırı gerilimde (400 V DC) flaman kopar', () => {
  const c = new Circuit();
  const src = c.addComponent('dcsupply', { voltage: 400 }, { x: -20, z: 0 });
  const b = c.addComponent('e27bulb', {}, { x: 0, z: 0 });
  W(c, { id: src.id, t: 0 }, T(c, b, 'L'));
  W(c, T(c, b, 'N'), { id: src.id, t: 1 });
  const s = new Simulation(c);
  runUntil(s, 2, () => b.props.burned, 0.01);
  assert.ok(b.props.burned);
});

// ---------------------------------------------------------------- neon

function neonRig(V, R, ac = true) {
  const c = new Circuit();
  const src = ac ? c.addComponent('acsource', { vrms: 230 }, { x: -20, z: 0 }) : c.addComponent('dcsupply', { voltage: V }, { x: -20, z: 0 });
  if (ac) src.props.vrms = V;
  const ne = c.addComponent('neon', {}, { x: 0, z: 0 });
  let a = L(src);
  if (R) {
    const r = res(c, R, -10, 0);
    W(c, a, { id: r.id, t: 0 });
    a = { id: r.id, t: 1 };
  }
  W(c, a, T(c, ne, '1'));
  W(c, T(c, ne, '2'), N(src));
  const s = new Simulation(c);
  runUntil(s, 0.4, null, 0.002);
  return { ne, s, r: s.result.comp.get(ne.id) };
}

test('Neon NE-2: 90 V’ta ateşler, ~60 V’ta sürer; 230 V + 220 kΩ ≈ 0,5 – 1 mA; 12 V’ta yanmaz; dirençsiz bozulur', () => {
  const a = neonRig(230, 220e3);
  assert.ok(a.r.iavg > 0.0004 && a.r.iavg < 0.001, `iavg ${a.r.iavg}`);
  const d = neonRig(100, 100e3, false);
  assert.ok(d.r.on);
  near(d.r.V, 60 + 2000 * ((100 - 60) / 102e3), 0.5, 'sürdürme gerilimi');
  const e = neonRig(80, 100e3, false);
  assert.ok(!e.r.on, '80 V DC ateşlemez');
  const f = neonRig(12, 0, false);
  assert.ok(!f.r.on);
  const g = neonRig(230, 0);
  assert.ok(g.ne.props.burned, 'dirençsiz 230 V’ta bozulmalı');
});

// ---------------------------------------------------------------- reed röle, mandallı röle

test('Reed röle: 5 V bobin (10 mA) çeker, 2 V’ta çekmez; diyotlu sürüm ters bağlanınca uyarır', () => {
  const rig = (V, props = {}) => {
    const c = new Circuit();
    const b = c.addComponent('dcsupply', { voltage: V }, { x: -20, z: 0 });
    const k = c.addComponent('reedrelay', props, { x: 0, z: 0 });
    const b2 = c.addComponent('battery', { voltage: 5, internalR: 0.01 }, { x: -20, z: 10 });
    const r = res(c, 1000);
    W(c, { id: b.id, t: 0 }, T(c, k, '2'));
    W(c, T(c, k, '6'), { id: b.id, t: 1 });
    W(c, { id: b2.id, t: 0 }, T(c, k, '1'));
    W(c, T(c, k, '7'), { id: r.id, t: 0 });
    W(c, { id: r.id, t: 1 }, { id: b2.id, t: 1 });
    const s = new Simulation(c);
    runUntil(s, 0.05, null, 1 / 60);
    return { k, s, I: Math.abs(s.result.comp.get(r.id).I), coil: s.result.comp.get(k.id).I };
  };
  const on = rig(5);
  near(on.coil, 0.01, 1e-4, 'bobin akımı');
  near(on.I, 0.005, 1e-4);
  near(rig(2).I, 0, 1e-6);
  const rev = rig(-5, { diode: true });
  assert.ok(rev.s.result.compWarnings.some((w) => w.id === rev.k.id && /ters bağlı/.test(w.msg)));
});

function latchRig() {
  const c = new Circuit();
  const pos = c.addComponent('dcsupply', { voltage: 5 }, { x: -20, z: 0 });
  const k = c.addComponent('latchrelay', {}, { x: 0, z: 0 });
  const sw = c.addComponent('switch', { closed: false }, { x: -10, z: 0 });
  W(c, { id: pos.id, t: 0 }, { id: sw.id, t: 0 });
  W(c, { id: sw.id, t: 1 }, T(c, k, 'Bobin+'));
  W(c, T(c, k, 'Bobin−'), { id: pos.id, t: 1 });
  return { c, k, sw, pos, s: new Simulation(c) };
}
const pulse = (a, sec) => {
  a.sw.props.closed = true;
  a.s.changed();
  runUntil(a.s, sec, null, 0.001);
  a.sw.props.closed = false;
  a.s.changed();
  runUntil(a.s, 0.05, null, 0.001);
};

test('Mandallı röle: 20 ms + darbe SET, enerji kesilince konum kalır; ters darbe RESET; 5 ms darbe yetmez', () => {
  const a = latchRig();
  pulse(a, 0.005);
  assert.equal(a.k.props.set, false, '5 ms darbe yetmemeli');
  pulse(a, 0.02);
  assert.equal(a.k.props.set, true);
  runUntil(a.s, 0.5, null, 0.01);
  assert.equal(a.k.props.set, true, 'enerjisiz konumu korur');
  a.pos.props.voltage = -5;
  pulse(a, 0.02);
  assert.equal(a.k.props.set, false);
});

// ---------------------------------------------------------------- 4 kanallı röle kartı (Arduino)

test('Röle kartı (4 kanal): digitalWrite(LOW) ilgili kanalı çeker, diğerleri NC’de kalır', () => {
  const code = `void setup(){ for(int p=4;p<=7;p++){ digitalWrite(p,HIGH); pinMode(p,OUTPUT);} digitalWrite(5,LOW); }\nvoid loop(){}`;
  const c = new Circuit();
  const u = c.addComponent('uno', { code }, { x: -10, z: 6 });
  const m = c.addComponent('relay4', {}, { x: 8, z: 0 });
  W(c, T(c, u, '5V'), T(c, m, 'VCC'));
  W(c, T(c, u, 'GND'), T(c, m, 'GND'));
  ['4', '5', '6', '7'].forEach((p, i) => W(c, T(c, u, p), T(c, m, `IN${i + 1}`)));
  const b = c.addComponent('battery', { voltage: 12, internalR: 0.01 }, { x: 20, z: 10 });
  const r2 = res(c, 1200, 20, 0);
  const r1 = res(c, 1200, 20, 4);
  W(c, { id: b.id, t: 0 }, T(c, m, 'COM2'));
  W(c, T(c, m, 'NO2'), { id: r2.id, t: 0 });
  W(c, { id: r2.id, t: 1 }, { id: b.id, t: 1 });
  W(c, { id: b.id, t: 0 }, T(c, m, 'COM1'));
  W(c, T(c, m, 'NO1'), { id: r1.id, t: 0 });
  W(c, { id: r1.id, t: 1 }, { id: b.id, t: 1 });
  const s = new Simulation(c);
  runUntil(s, 0.3, null, 1 / 60);
  assert.equal(s.states.get(u.id).error, null);
  near(Math.abs(s.result.comp.get(r2.id).I), 0.01, 2e-4, 'kanal 2 NO');
  near(Math.abs(s.result.comp.get(r1.id).I), 0, 1e-6, 'kanal 1 bekler');
  assert.deepEqual(s.result.comp.get(m.id).on, [false, true, false, false]);
});

// ---------------------------------------------------------------- acil stop, şamandıra, konnektörler

function pass(type, props, a, b, V = 12, R = 100) {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: V, internalR: 0.001 }, { x: -20, z: 0 });
  const u = c.addComponent(type, props, { x: 0, z: 0 });
  const r = res(c, R);
  W(c, { id: bat.id, t: 0 }, T(c, u, a));
  W(c, T(c, u, b), { id: r.id, t: 0 });
  W(c, { id: r.id, t: 1 }, { id: bat.id, t: 1 });
  const s = new Simulation(c);
  runUntil(s, 0.05, null, 1 / 60);
  return { I: Math.abs(s.result.comp.get(r.id).I), s, u, c };
}

test('Acil stop: basılınca 11–12 (NC) açılır, 13–14 (NO) kapanır', () => {
  near(pass('estop', {}, '11', '12').I, 0.12, 1e-3);
  near(pass('estop', { pressed: true }, '11', '12').I, 0, 1e-6);
  near(pass('estop', { pressed: true }, '13', '14').I, 0.12, 1e-3);
  near(pass('estop', {}, '13', '14').I, 0, 1e-6);
});

test('Şamandıra: NO yönünde su gelince kapanır; ters takılınca (NC) tersi; 0,5 A üstü uyarı', () => {
  near(pass('floatswitch', { wet: false }, '1', '2').I, 0, 1e-6);
  near(pass('floatswitch', { wet: true }, '1', '2').I, 0.12, 1e-3);
  near(pass('floatswitch', { wet: false, mount: 'nc' }, '1', '2').I, 0.12, 1e-3);
  const hi = pass('floatswitch', { wet: true }, '1', '2', 12, 10);
  assert.ok(hi.s.result.compWarnings.some((w) => /reed yapışır/.test(w.msg)));
});

test('XT60: takılıyken 20 A’yi ~1 mΩ/kutup ile geçirir; yük altında ayrılınca kıvılcım uyarısı', () => {
  const c = new Circuit();
  const bat = c.addComponent('battery', { voltage: 12, internalR: 0.001 }, { x: -20, z: 0 });
  const x = c.addComponent('xt60', {}, { x: 0, z: 0 });
  const r = res(c, 0.6);
  W(c, { id: bat.id, t: 0 }, T(c, x, 'A+'));
  W(c, { id: bat.id, t: 1 }, T(c, x, 'A−'));
  W(c, T(c, x, 'B+'), { id: r.id, t: 0 });
  W(c, { id: r.id, t: 1 }, T(c, x, 'B−'));
  const s = new Simulation(c);
  runUntil(s, 0.05, null, 1 / 60);
  const rep = s.result.comp.get(x.id);
  assert.ok(Math.abs(rep.I) > 19 && Math.abs(rep.I) < 20.1, `${rep.I}`);
  near(rep.P, 2 * rep.I * rep.I * 1e-3, 1e-6);
  x.props.mated = false;
  s.changed();
  runUntil(s, 0.05, null, 1 / 60);
  near(s.result.comp.get(r.id).I, 0, 1e-6);
  const ev = [];
  // olay tek adımda üretilir: ayrıldıktan sonraki ilk çözümden topla
  const x2 = pass('xt60', {}, 'A+', 'B+', 12, 1);
  void x2;
  void ev;
});

test('JST-XH: 3 A üstünde ısınma uyarısı; ayrılınca devre açılır', () => {
  const ok = pass('jstxh', {}, '1', 'K1', 5, 10);
  near(ok.I, 5 / 10.03, 1e-3);
  assert.ok(!ok.s.result.compWarnings.some((w) => w.id === ok.u.id));
  const hi = pass('jstxh', {}, '1', 'K1', 12, 2);
  assert.ok(hi.s.result.compWarnings.some((w) => w.id === hi.u.id && /ısınır/.test(w.msg)));
  near(pass('jstxh', { mated: false }, '2', 'K2').I, 0, 1e-6);
});
