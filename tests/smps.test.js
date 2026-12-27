import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';
import { PARTS, TL, ucVth } from '../src/parts/smps.js';
import { checkSheet } from './sheet-rules.js';
import { PRICES } from '../src/prices.js';
import { partNameEn } from '../src/i18n.js';
import { explain } from '../src/ui/explain.js';
import { transient } from '../src/analysis/tran.js';
import { operatingPoint } from '../src/analysis/core.js';

const near = (a, b, tol, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} ≉ ${b} (±${tol})`);
const T = (c, t) => ({ id: c.id, t });
let k = 0;
/** Devre kurucu: add(tür, özellik), w(uç, uç), P(parça)(pin adı) */
function kit() {
  const c = new Circuit();
  const add = (type, props = {}) => c.addComponent(type, props, { x: (k % 12) * 4, z: Math.floor((k++ % 144) / 12) * 4 });
  const w = (...pts) => pts.slice(1).forEach((p) => c.addWire(pts[0], p));
  const P = (u) => (n) => {
    const t = c.terminalsOf(u).findIndex((p) => p.name === n);
    assert.ok(t >= 0, `${u.type}: ${n}`);
    return T(u, t);
  };
  const R = (v) => add('resistor', { resistance: v, ratedPower: 100 });
  const C = (uF) => add('capacitor', { capacitance: uF });
  const bat = (V, r = 0.02) => add('battery', { voltage: V, internalR: r });
  return { c, add, w, P, R, C, bat };
}
/** ms kadar çöz; son `tail` ms'nin ölçümleri (zaman ağırlıklı ortalama) */
function run(c, ms, probes, tail = 1) {
  const sim = new Simulation(c);
  sim.timeBudget = Infinity;
  sim.advance((ms - tail) * 1e-3);
  const acc = probes.map(() => ({ s: 0, min: Infinity, max: -Infinity }));
  const n = 4000;
  for (let i = 0; i < n; i++) {
    sim.advance((tail * 1e-3) / n);
    probes.forEach((f, j) => {
      const v = f(sim);
      acc[j].s += v / n;
      acc[j].min = Math.min(acc[j].min, v);
      acc[j].max = Math.max(acc[j].max, v);
    });
  }
  return { sim, r: acc.map((a) => ({ mean: a.s, min: a.min, max: a.max })) };
}
const rep = (sim, x) => sim.result.comp.get(x.id);
const VR = (x) => (s) => rep(s, x).V;

function buck2575({ Vg = 12, Rl = 5, props = {}, diode = true, on = 'GND', div = null } = {}) {
  const q = kit();
  const { c, add, w, P, R } = q;
  const b = q.bat(Vg);
  const u = add('lm2575', { vout: '5', model: 'sw', ...props });
  const p = P(u);
  const l = add('inductor', { inductance: 0.33, resistance: 0.1 });
  const co = add('electrolytic', { capacitance: 220, ratedVoltage: 35 });
  const rl = R(Rl);
  const G = T(b, 1);
  w(T(b, 0), p('VIN'));
  w(G, p('GND'), T(co, 1), T(rl, 1));
  w(p('ON/OFF'), on === 'GND' ? G : T(b, 0));
  w(p('OUT'), T(l, 0));
  w(T(l, 1), T(co, 0), T(rl, 0));
  if (div) {
    const [r2, r1] = [R(div[0]), R(div[1])];
    w(T(l, 1), T(r2, 0));
    w(p('FB'), T(r2, 1), T(r1, 0));
    w(T(r1, 1), G);
  } else w(T(l, 1), p('FB'));
  let d = null;
  if (diode) {
    d = add('schottky');
    w(T(d, 0), G);
    w(T(d, 1), p('OUT'));
  }
  return { c, b, u, l, co, rl, d };
}

test('smps: dört entegre; bilgi kartı, fiyat, İngilizce ad ve pin açıklamaları tam', () => {
  assert.deepEqual(PARTS.map((d) => d.type), ['lm2575', 'uc3843', 'tl494', 'mc34063']);
  for (const d of PARTS) {
    assert.deepEqual(checkSheet(d.type), [], d.type);
    assert.ok(PRICES[d.type] > 0, d.type);
    assert.notEqual(partNameEn(d), d.name);
  }
});

test('LM2575 12 → 5 V: çıkış, doluluk, frekans, dalgalanma kurama uyuyor; enerji dengesi tutuyor', () => {
  const x = buck2575();
  const { sim, r } = run(x.c, 14, [VR(x.rl), (s) => rep(s, x.l).I, (s) => rep(s, x.u).duty, (s) => 12 * Math.abs(rep(s, x.b).I), (s) => x.c.components.filter((q) => q !== x.b).reduce((a, q) => a + (['inductor', 'electrolytic'].includes(q.type) ? 0 : rep(s, q).P || 0), 0)]);
  near(r[0].mean, 5, 0.03, 'Vç');
  const D = (5 + 0.1 + 0.4) / (12 - 0.9 + 0.4);
  near(r[2].mean, D, 0.02, 'D');
  near(rep(sim, x.u).fsw, 52000, 1, 'f');
  const dI = ((12 - 0.9 - 5.1) * D) / (52000 * 330e-6);
  near(r[1].max - r[1].min, dI, 0.03, 'ΔI');
  near(r[1].mean, 1, 0.02, 'IL');
  // giren güç = yük + entegre + diyot + (bobin ve pil iç direnci: 0,1 Ω · I² + 0,02 Ω · Ig²)
  near(r[4].mean + 0.1 * (1 + dI ** 2 / 12) + 0.02 * D, r[3].mean, 0.12, 'enerji');
  assert.ok((r[0].mean ** 2 / 5) / r[3].mean > 0.8, 'verim');
});

test('LM2575: ortalama model aynı çıkışı verir; 24 V giriş ve hafif yükte de tutar; ayarlı ve 12 V’luk tür', () => {
  const m = (o, ms) => {
    const x = buck2575(o);
    return run(x.c, ms, [VR(x.rl)], 1).r[0].mean;
  };
  near(m({ props: { model: 'avg' } }, 20), 5, 0.03, 'ortalama');
  near(m({ props: { model: 'avg' }, Vg: 24, Rl: 50 }, 20), 5, 0.04, 'ortalama 24 V');
  near(m({ Vg: 24, Rl: 100 }, 40), 5, 0.05, '24 V, 50 mA (kesikli akım)');
  near(m({ Vg: 24, Rl: 12, props: { vout: '12' } }, 16), 12, 0.1, '12 V tür');
  near(m({ Vg: 24, Rl: 9, props: { vout: 'ADJ' }, div: [6300, 1000] }, 16), 1.23 * 7.3, 0.1, 'ADJ');
});

test('LM2575: ON/OFF kapatır, çıkış kısa devrede akım sınırlanır, diyotsuz ve boşta FB uyarı verir', () => {
  const off = buck2575({ on: 'VIN' });
  const a = run(off.c, 3, [VR(off.rl), (s) => Math.abs(rep(s, off.b).I)]);
  near(a.r[0].mean, 0, 0.01, 'kapalı');
  assert.ok(a.r[1].mean < 2e-4, `bekleme ${a.r[1].mean}`);
  const sc = buck2575({ Rl: 0.05 });
  const b = run(sc.c, 4, [(s) => rep(s, sc.l).I]);
  assert.ok(b.r[0].max < 2.4 && b.r[0].max > 1.8, `tepe ${b.r[0].max}`);
  near(rep(b.sim, sc.u).fsw, 18000, 1, 'kısa devrede frekans düşer');
  const nd = buck2575({ diode: false });
  const sim = new Simulation(nd.c);
  sim.timeBudget = Infinity;
  const seen = new Set();
  for (let i = 0; i < 400; i++) for (const s of sim.advance(1e-6).warnings) seen.add(s);
  assert.ok([...seen].some((s) => /yakalama diyodu/.test(s)), [...seen].join('|'));
});

function ucOsc(props, { V = 12, RT = 10000, CT = 0.0033, fbLow = true } = {}) {
  const { c, add, w, P, R, C, bat } = kit();
  const b = bat(V);
  const u = add('uc3843', props);
  const p = P(u);
  const [rt, ct, rl] = [R(RT), C(CT), R(1000)];
  const G = T(b, 1);
  w(T(b, 0), p('VCC'));
  w(G, p('GND'), T(ct, 1), p('ISENSE'), T(rl, 1));
  w(p('VREF'), T(rt, 0));
  w(p('RT/CT'), T(rt, 1), T(ct, 0));
  w(p('OUT'), T(rl, 0));
  w(p('VFB'), fbLow ? G : p('VREF'));
  return { c, u, rl, b };
}

test('UC384x: osilatör 1,72/(RT·CT), düşük gerilim kilidi, %50 sınırı, VFB yüksekken darbe yok', () => {
  for (const [RT, CT] of [[10000, 0.0033], [22000, 0.001]]) {
    const x = ucOsc({}, { RT, CT });
    const { sim, r } = run(x.c, 2.5, [VR(x.rl)], 0.5);
    const f = 1.72 / (RT * CT * 1e-6);
    near(rep(sim, x.u).fsw / f, 1, 0.05, `f (${RT}, ${CT})`);
    assert.ok(rep(sim, x.u).duty > 0.9, `D ${rep(sim, x.u).duty}`);
    assert.ok(r[0].max > 10 && r[0].max < 11.2, `VOH ${r[0].max}`);
  }
  const h = ucOsc({ model: 'UC3845' });
  const { sim } = run(h.c, 2.5, [VR(h.rl)], 0.5);
  assert.ok(rep(sim, h.u).duty < 0.5 && rep(sim, h.u).duty > 0.45, `3845 D ${rep(sim, h.u).duty}`);
  near(rep(sim, h.u).fsw, 1.72 / (1e4 * 3.3e-9) / 2, 1500, '3845 çıkış frekansı yarısı');
  const uv = ucOsc({ model: 'UC3842' });
  const q = run(uv.c, 1.2, [VR(uv.rl)], 0.2);
  assert.equal(rep(q.sim, uv.u).run, 0);
  assert.ok(q.sim.result.warnings.some((s) => /16,0 V’ta kalkar/.test(s)), q.sim.result.warnings.join('|'));
  const hi = ucOsc({}, { fbLow: false });
  near(run(hi.c, 1.5, [VR(hi.rl)], 0.3).r[0].max, 0, 0.05, 'VFB = 5 V');
  near(ucVth(2.9), 0.5, 1e-9);
  assert.equal(ucVth(5), 1);
  assert.equal(ucVth(1), 0);
});

test('UC3843 yükseltici 12 → 18 V: çıkış ±%1, akım tepesi ISENSE eşiğinde kesilir', () => {
  const { c, add, w, P, R, C, bat } = kit();
  const b = bat(12);
  const u = add('uc3843');
  const p = P(u);
  const q = add('nmos', { model: 'IRF540N', vth: 4, k: 8 });
  const n = P(q);
  const l = add('inductor', { inductance: 0.15, resistance: 0.08 });
  const d = add('schottky');
  const co = add('electrolytic', { capacitance: 220, ratedVoltage: 35 });
  const [rl, rs, rt, rg, r1, r2, rc] = [36, 0.15, 10000, 10, 62000, 10000, 47000].map(R);
  const [ct, cc] = [C(0.0033), C(0.01)];
  const G = T(b, 1);
  w(T(b, 0), p('VCC'), T(l, 0));
  w(G, p('GND'), T(ct, 1), T(co, 1), T(rl, 1), T(rs, 1), T(r2, 1));
  w(p('VREF'), T(rt, 0));
  w(p('RT/CT'), T(rt, 1), T(ct, 0));
  w(n('Drain'), T(l, 1), T(d, 0));
  w(n('Source'), T(rs, 0), p('ISENSE'));
  w(p('OUT'), T(rg, 0));
  w(T(rg, 1), n('Gate'));
  w(T(d, 1), T(co, 0), T(rl, 0), T(r1, 0));
  w(p('VFB'), T(r1, 1), T(r2, 0), T(cc, 1));
  w(p('COMP'), T(rc, 0));
  w(T(rc, 1), T(cc, 0));
  const { sim, r } = run(c, 9, [VR(rl), (s) => rep(s, l).I, (s) => rep(s, rs).V, (s) => ucVth(rep(s, u).vcomp)], 0.5);
  near(r[0].mean, 18, 0.18, 'Vç');
  near(r[2].max, r[3].mean, 0.012, 'ISENSE tepe = (V_COMP − 1,4)/3');
  near(rep(sim, u).duty, 1 - (12 - 0.1) / (18 + 0.4), 0.04, 'D');
});

function tlOsc({ dtc = 0, pp = false, V = 12 } = {}) {
  const { c, add, w, P, R, C, bat } = kit();
  const b = bat(V);
  const vd = bat(Math.max(dtc, 1e-3), 0.001);
  const u = add('tl494');
  const p = P(u);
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
  return { c, u, a, e };
}

test('TL494: osilatör 1,1/(RT·CT), doluluk DTC ile ayarlanır, push-pull çıkışlar üst üste binmez', () => {
  const f = 1.1 / (12000 * 2.2e-9);
  const duty = (dtc) => {
    const x = tlOsc({ dtc });
    const { sim } = run(x.c, 1.2, [VR(x.a)], 0.3);
    near(rep(sim, x.u).fsw / f, 1, 0.04, 'f');
    return rep(sim, x.u).duty;
  };
  const d0 = duty(0);
  assert.ok(d0 > 0.9 && d0 < 0.98, `D(0) = ${d0}`);
  near(duty(1.5), (TL.hi - 1.5 - TL.dtOff) / (TL.hi - TL.lo) * 0.955, 0.03, 'D(1,5 V)');
  assert.equal(duty(3.2), 0);
  const x = tlOsc({ pp: true });
  const { sim, r } = run(x.c, 1.2, [VR(x.a), VR(x.e), (s) => Math.min(rep(s, x.a).V, rep(s, x.e).V)], 0.4);
  near(rep(sim, x.u).fsw, f / 2, f * 0.03, 'push-pull frekansı');
  assert.ok(r[0].max > 10 && r[1].max > 10);
  assert.ok(r[2].max < 0.1, `aynı anda açık: ${r[2].max}`);
  near(r[0].mean / r[0].max, 0.45, 0.02, 'çıkış başına doluluk (üretici tablosu: %45)');
});

function mc(kind) {
  const { c, add, w, P, R, C, bat } = kit();
  const o = { buck: { V: 24, CT: 0.00047, Rsc: 0.33, L: 0.22, Rl: 10, k: 3 }, boost: { V: 12, CT: 0.0015, Rsc: 0.22, L: 0.17, Rl: 240, k: 18.2 }, inv: { V: 5, CT: 0.0015, Rsc: 0.24, L: 0.088, Rl: 240, k: 8.6 } }[kind];
  const b = bat(o.V);
  const u = add('mc34063');
  const p = P(u);
  const [rsc, rl, r1, r2, rd] = [o.Rsc, o.Rl, 1200, 1200 * o.k, 180].map(R);
  const ct = C(o.CT);
  const l = add('inductor', { inductance: o.L, resistance: 0.1 });
  const d = add('schottky');
  const co = add('electrolytic', { capacitance: 100, ratedVoltage: 50 });
  const G = T(b, 1);
  const N = kind === 'inv' ? T(co, 1) : G; // entegrenin toprağı
  w(T(b, 0), p('VCC'), T(rsc, 0));
  w(N, p('GND'), T(ct, 1), T(r1, 1));
  w(p('CT'), T(ct, 0));
  w(p('FB'), T(r1, 0), T(r2, 1));
  if (kind === 'boost') {
    w(p('IPK'), T(rsc, 1), T(l, 0), T(rd, 0));
    w(p('DRC'), T(rd, 1));
    w(p('SWE'), G);
    w(p('SWC'), T(l, 1), T(d, 0));
    w(T(d, 1), T(co, 0), T(rl, 0), T(r2, 0));
    w(G, T(co, 1), T(rl, 1));
  } else {
    w(p('IPK'), T(rsc, 1), p('SWC'), p('DRC'));
    w(p('SWE'), T(l, 0), T(d, 1));
    w(T(d, 0), N);
    if (kind === 'buck') {
      w(T(l, 1), T(co, 0), T(rl, 0), T(r2, 0));
      w(G, T(co, 1), T(rl, 1));
    } else {
      w(G, T(l, 1), T(co, 0), T(rl, 0), T(r2, 0));
      w(N, T(rl, 1));
    }
  }
  return { c, u, l, rl, rsc, k: o.k, Ipk: 0.3 / o.Rsc };
}

test('MC34063A: düşürücü, yükseltici ve ters çeviren düzen; tepe akımı 0,3 V / RSC’de sınırlı', () => {
  for (const [kind, ms] of [['buck', 5], ['boost', 6], ['inv', 9]]) {
    const x = mc(kind);
    const { sim, r } = run(x.c, ms, [VR(x.rl), (s) => rep(s, x.l).I], 0.8);
    near(r[0].mean, 1.25 * (1 + x.k), 1.25 * (1 + x.k) * 0.015, kind);
    assert.ok(r[1].max < x.Ipk * 1.05, `${kind} tepe ${r[1].max} > ${x.Ipk}`);
    assert.ok(rep(sim, x.u).run === 1);
  }
});

test('MC34063A: CT = 1 nF’ta ≈ 33 kHz; açık kalma süresi CT / 4·10⁻⁵', () => {
  const { c, add, w, P, R, C, bat } = kit();
  const b = bat(12);
  const u = add('mc34063');
  const p = P(u);
  const [ct, rl] = [C(0.001), R(1000)];
  const G = T(b, 1);
  w(T(b, 0), p('VCC'), p('IPK'), T(rl, 0));
  w(T(rl, 1), p('SWC'), p('DRC'));
  w(G, p('GND'), p('SWE'), T(ct, 1), p('FB'));
  w(p('CT'), T(ct, 0));
  const { sim } = run(c, 1.5, [VR(rl)], 0.3);
  const f = rep(sim, u).fsw;
  assert.ok(f > 28000 && f < 38000, `f ${f}`);
  near(rep(sim, u).duty / f, 0.001e-6 / 4e-5, 1.5e-6, 't_açık');
});

test('olaya kilitli adım: süre bütçesi aşılınca yavaş çekim bildirilir, sonuç bütçeden bağımsızdır', () => {
  const a = buck2575();
  const s1 = new Simulation(a.c);
  s1.timeBudget = 0; // her çağrıda birkaç adım
  s1.advance(1 / 60);
  assert.equal(s1.result.slowed, true);
  assert.ok(s1.time > 0 && s1.time < 1 / 60, `t ${s1.time}`);
  const one = (n) => {
    const x = buck2575();
    const s = new Simulation(x.c);
    s.timeBudget = Infinity;
    for (let i = 0; i < n; i++) s.advance(2e-3 / n);
    return rep(s, x.rl).V;
  };
  near(one(1), one(700), 0.02, 'parçalı ilerleme');
});

test('Neden? paneli ve mühendislik analizleri anahtarlamalı entegreyi tanır', async () => {
  const x = ucOsc({});
  const { sim } = run(x.c, 1, [VR(x.rl)], 0.2);
  const e = explain(x.u, { circuit: x.c, sim });
  assert.ok(e.lines.some((l) => /1,72 \/ \(RT · CT\)/.test(l.f || '')), JSON.stringify(e.lines));
  assert.ok(!/NaN|undefined/.test(JSON.stringify(e.lines)));
  const y = buck2575();
  assert.ok(operatingPoint(y.c).warnings.some((s) => /Geçici hal/.test(s)));
  const tr = await transient(y.c, { tStop: 2e-3, tStep: 1e-6, outs: [{ kind: 'V', comp: y.rl.id }] });
  assert.equal(tr.t.length, 2000);
  assert.ok(tr.y[0].at(-1) > 1.5 && tr.y[0].at(-1) < 5.2);
  const co = await transient(y.c, { tStop: 2e-3, tStep: 2e-5, outs: [{ kind: 'V', comp: y.rl.id }] });
  assert.ok(co.warnings.some((s) => /kHz’te anahtarlıyor/.test(s)), co.warnings.join('|'));
});

test('aletler ekran karesinde ortalamayı gösterir; küçük adımda anlık değer kalır', () => {
  const x = buck2575();
  const am = x.c.addComponent('ammeter', {}, { x: 50, z: 50 });
  const first = x.c.wires.find((k) => [k.a, k.b].some((t) => t.id === x.b.id && t.t === 0));
  const other = first.a.id === x.b.id ? first.b : first.a;
  for (const k of x.c.wires.filter((v) => [v.a, v.b].some((t) => t.id === x.b.id && t.t === 0))) x.c.removeWire(k.id);
  x.c.addWire({ id: x.b.id, t: 0 }, { id: am.id, t: 0 });
  x.c.addWire({ id: am.id, t: 1 }, other);
  const s = new Simulation(x.c);
  s.timeBudget = Infinity;
  for (let i = 0; i < 10; i++) s.advance(2e-3);
  const D = rep(s, x.u).duty;
  near(rep(s, am).I, D + 0.005, 0.02, 'ortalama');
  near(s.result.summary.power, 12 * (D + 0.005), 0.25, 'toplam güç ortalaması');
  let lo = Infinity;
  let hi = 0;
  for (let i = 0; i < 100; i++) {
    s.advance(5e-7);
    lo = Math.min(lo, rep(s, am).I);
    hi = Math.max(hi, rep(s, am).I);
  }
  assert.ok(lo < 0.05 && hi > 0.9, `anlık ${lo} … ${hi}`);
});
