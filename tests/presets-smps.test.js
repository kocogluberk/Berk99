// Anahtarlamalı güç kaynağı projeleri: föylerdeki "Simülasyon" sütunu devre çalıştırılarak yeniden ölçülür.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS, NAMES, SIM_SMPS, UNI_META, LMB, MCI, UCB, TLB, tlVo } from '../src/presets-smps.js';
import { META } from '../src/projects.js';
import { loadProjectLab } from '../src/labs/index.js';
import { labNumber } from '../src/labs/num.js';
import { Simulation } from '../src/sim/simulation.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ölçülen ${a}, yazılan ${b} (±${tol})`);

/** Projeyi `ms` ms çalıştırıp son 1 ms'nin ortalama / en küçük / en büyük değerlerini verir */
function measure(key, ms, set = {}) {
  const c = PROJECTS.find((p) => p.name === NAMES[key]).build();
  const L = (n) => c.components.find((x) => x.label === n || x.type === n);
  for (const [n, v] of Object.entries(set)) Object.assign(L(n).props, v);
  const s = new Simulation(c);
  s.timeBudget = Infinity;
  const g = (n) => s.result.comp.get(L(n).id);
  const ic = { lm: 'lm2575', mc: 'mc34063', uc: 'uc3843', tl: 'tl494' }[key];
  const warn = new Set();
  let peak = 0;
  while (s.time < (ms - 1) * 1e-3) {
    s.advance(1e-4).warnings.forEach((w) => warn.add(w));
    peak = Math.max(peak, Math.abs(g('V_o').V));
  }
  const q = { vo: () => g('V_o').V, ig: () => g('I_g').I, il: () => g('L1').I, D: () => g(ic).duty, f: () => g(ic).fsw, vs: () => (key === 'uc' ? g('R_S').V : 0) };
  const m = Object.fromEntries(Object.keys(q).map((k) => [k, { s: 0, min: Infinity, max: -Infinity }]));
  const N = 4000;
  for (let i = 0; i < N; i++) {
    s.advance(1e-3 / N).warnings.forEach((w) => warn.add(w));
    for (const k in q) {
      const v = q[k]();
      m[k].s += v / N;
      m[k].min = Math.min(m[k].min, v);
      m[k].max = Math.max(m[k].max, v);
    }
  }
  const eta = (100 * m.vo.s ** 2) / L('R_yük').props.resistance / (L('dcsupply').props.voltage * m.ig.s);
  for (const x of c.components) assert.ok(!x.props.burned && !x.props.blown, `${x.label} yandı`);
  return { vo: m.vo.s, dv: (m.vo.max - m.vo.min) * 1e3, ig: m.ig.s, dI: m.il.max - m.il.min, ipk: m.il.max, D: m.D.s * 100, f: m.f.s / 1e3, vs: m.vs.max, eta, peak, warn: [...warn] };
}

test('LM2575 projesi: çıkış, görev oranı, verim; 24 V ve hafif yük', () => {
  const S = SIM_SMPS.lm;
  const a = measure('lm', 14);
  assert.deepEqual(a.warn, []);
  near(a.vo, S.vo, 0.02, 'V_o');
  near(a.D, S.D, 0.5, 'D');
  near(a.dI, S.dI, 0.005, 'ΔI');
  near(a.ig, S.ig, 0.005, 'I_g');
  near(a.eta, S.eta, 0.8, 'η');
  near(a.D / 100, LMB.D, 0.01, 'D kuram');
  const b = measure('lm', 22, { dcsupply: { voltage: 24 } });
  near(b.D, S.d24, 0.5, 'D 24 V');
  near(b.eta, S.eta24, 0.8, 'η 24 V');
  near(measure('lm', 22, { R_yük: { resistance: 50 } }).eta, S.etaL, 1.5, 'η 0,1 A');
});

test('MC34063A projesi: −12 V, tepe akımı, verim', () => {
  const S = SIM_SMPS.mc;
  const a = measure('mc', 13);
  assert.deepEqual(a.warn, []);
  near(a.vo, S.vo, 0.05, 'V_o');
  near(a.vo, -MCI.Vo, 0.05, 'V_o kuram');
  near(a.ipk, S.ipk, 0.02, 'tepe');
  near(a.eta, S.eta, 3, 'η');
  near(a.dv, S.dv, 12, 'dalgalanma');
  near(measure('mc', 13, { R_yük: { resistance: 1200 } }).eta, S.etaL, 4, 'η 10 mA');
});

test('UC3843 projesi: 18 V, frekans, akım algılama; aşırı yükte sınır; UC3842 kalkmaz', () => {
  const S = SIM_SMPS.uc;
  const a = measure('uc', 7);
  assert.ok(a.warn.every((w) => /akım sınırında/.test(w)), a.warn.join('|')); // yalnız kalkışta
  near(a.vo, S.vo, 0.05, 'V_o');
  near(a.f, S.f, 0.3, 'f');
  near(a.D, S.D, 0.8, 'D');
  near(a.dI, S.dI, 0.02, 'ΔI');
  near(a.vs, S.vs, 0.008, 'V_RS');
  near(a.eta, S.eta, 1, 'η');
  near(a.vs / UCB.Rs, UCB.Ipk, 0.06, 'tepe akımı kuram');
  near(measure('uc', 7, { dcsupply: { voltage: 15 } }).D, S.d15, 0.8, 'D 15 V');
  const o = measure('uc', 5, { R_yük: { resistance: 8 } });
  near(o.ipk, S.ipkOver, 0.05, 'sınırda tepe');
  near(o.vo, S.voOver, 0.3, 'aşırı yükte V_o');
  const k = measure('uc', 3, { uc3843: { model: 'UC3842' } });
  near(k.vo, 11.6, 0.15, 'UC3842');
  assert.equal(k.D, 0);
});

test('TL494 projesi: ayar aralığı, frekans, yumuşak kalkış', () => {
  const S = SIM_SMPS.tl;
  const a = measure('tl', 17);
  assert.deepEqual(a.warn, []);
  near(a.vo, S.vo, 0.03, 'V_o');
  near(a.f, S.f, 0.2, 'f');
  near(a.D, S.D, 0.8, 'D');
  near(a.dI, S.dI, 0.025, 'ΔI');
  near(a.eta, S.eta, 1.5, 'η');
  near(a.peak, S.peak, 0.3, 'aşım');
  near(a.f, TLB.f / 1e3, 1, 'f kuram');
  near(measure('tl', 14, { 'V_o ayarı': { position: 0 } }).vo, S.voMin, 0.05, 'en az');
  near(tlVo(0), 5, 1e-9, 'kuram');
  near(measure('tl', 20, { 'V_o ayarı': { position: 100 } }).vo, S.voMax, 0.08, 'en çok');
});

test('föylerde kuram ile simülasyon %6 içinde; üniversite projeleri föylü', async () => {
  for (const n of Object.values(NAMES)) {
    const r = await loadProjectLab(n);
    for (const [ad, k, s] of r.expected.slice(1)) {
      const [a, b] = [labNumber(k), labNumber(s)];
      if (a && b) near(b.v, a.v, 0.06 * Math.abs(a.v), `${n} / ${ad}`);
    }
  }
  for (const n of Object.keys(UNI_META)) assert.equal(META[n].lvl, 4);
});
