// p7b — projesi olmayan 14 üniversite dersine (seviye 14–17) föylü deneyler. Her proje kurulur, 2 s hatasız
// çalışır, kuramsal büyüklük ölçülerek doğrulanır; föydeki "Simülasyon" sütunu (P7B_SIM) ölçümle tutarlıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as MINE, UNI_META, META, EN, P7B_SIM as S, WB, BAT, LS, LD, DL, SOL, RD, CD, LP, PS, TV, TR, DI, BJ, stepMetrics } from '../src/presets-p7b.js';
import { PROJECTS } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const LOG = !!process.env.P7B_LOG;
const log = (...a) => LOG && console.log(...a);

const GROUPS = ['Üniversite: analog elektronik ve devre teorisi', 'Üniversite: güç elektroniği ve kontrol'];
const TARGET = ['l14-dugum', 'l14-cevre', 'l14-superpozisyon', 'l14-thevenin', 'l15-rc', 'l15-rl', 'l15-rlc', 'l15-sonum', 'l15-laplace', 'l16-fazor', 'l16-guc', 'l16-trafo', 'l17-diyot', 'l17-bjt-kutup'];

function setup(name, before) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const lab = (l) => {
    const x = c.components.find((q) => q.label === l);
    assert.ok(x, `${name}: ${l} etiketli parça`);
    return x;
  };
  if (before) before(lab);
  const sim = new Simulation(c);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  /** t saniye boyunca 0,5 ms'lik tek adımlarla ilerle; her adımda cb(göreli zaman) */
  const fine = (s, cb) => {
    const t0 = sim.time;
    while (sim.time - t0 < s - 1e-9) {
      sim.advance(5e-4);
      if (cb && cb(sim.time - t0) === false) break;
    }
    return sim.time - t0;
  };
  const find = (type) => c.components.find((x) => x.type === type);
  const res = (l) => sim.result.comp.get(lab(l).id);
  const read = (l) => {
    const r = res(l);
    const t = lab(l).type;
    return t === 'voltmeter' ? r.V : t === 'ammeter' ? r.I : r.reading.value;
  };
  const volt = (l) => res(l).V;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  /** Osiloskop kanalının son 10 bölmelik penceresi */
  const scope = (ch, span) => {
    const sc = find('scope');
    const buf = sim.states.get(sc.id).buf;
    const t1 = buf[buf.length - 1][0];
    const pts = buf.filter((b) => b[0] >= t1 - (span ?? sc.props.timeDiv * 10) && b[ch] != null);
    const v = pts.map((b) => b[ch]);
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    return { lo, hi, pp: hi - lo, avg: v.reduce((a, b) => a + b, 0) / v.length, pts };
  };
  return { c, sim, run, fine, find, lab, read, volt, set, scope };
}

const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);
/** Ölçülen değer föydeki "Simülasyon" değerine uyuyor mu (ölçek: föydeki birim) */
const sim = (a, key, tol = 0.01) => {
  const [k1, k2] = key.split('.');
  log(`  ${key} = ${a}`);
  const v = S[k1]?.[k2];
  if (LOG && v === undefined) return;
  near(a, v, tol, `föy (${key})`);
};

test('p7b: 14 proje, hedef derslerin her birine bir föylü üniversite projesi', () => {
  assert.equal(MINE.length, 14);
  assert.deepEqual(Object.keys(META), []);
  assert.deepEqual(MINE.map((p) => UNI_META[p.name]?.lesson).sort(), [...TARGET].sort());
  const others = new Set(PROJECTS.filter((p) => !MINE.includes(p)).map((p) => p.name));
  for (const p of MINE) {
    assert.ok(GROUPS.includes(p.group), p.group);
    assert.ok(!others.has(p.name), `${p.name}: başka bir projeyle aynı ad`);
    assert.ok(PROJECTS.some((q) => q.name === p.name), `${p.name} projects.js’te`);
    const m = UNI_META[p.name];
    assert.ok(m, `${p.name} META`);
    assert.ok(m.desc.length > 40 && /\d/.test(m.desc), `${p.name} açıklama`);
    assert.ok(LESSONS.some((l) => l.id === m.lesson), `${p.name} ders ${m.lesson}`);
    assert.ok(EN[p.name] && EN[m.desc], `${p.name} İngilizce`);
    const r = m.report;
    assert.ok(r.aim.length > 30, `${p.name} amaç`);
    assert.ok(r.theory.length >= 3 && r.theory.length <= 6, `${p.name} kuram`);
    assert.ok(r.design.length >= 3 && r.design.length <= 8 && r.design.every((row) => row.length === 3 && row.every((s) => s.length)), `${p.name} tasarım`);
    assert.ok(r.procedure.length >= 5 && r.procedure.length <= 8, `${p.name} yöntem`);
    assert.ok(r.expected.length >= 3 && r.expected.every((row) => row.length === 3 && row.every((s) => s.length)), `${p.name} beklenen`);
    assert.deepEqual(r.expected[0], ['Ölçüm', 'Kuram', 'Simülasyon']);
    assert.ok(r.questions.length >= 4 && r.questions.length <= 6, `${p.name} sorular`);
    const all = JSON.stringify([r.theory, r.design, r.expected, m.desc]);
    assert.ok(!/\d\.\d/.test(all), `${p.name}: ondalık virgül kullanılmalı`);
    assert.ok(!/NaN|undefined|Infinity/.test(all + JSON.stringify(r) + EN[m.desc]), `${p.name}: hesaplanmamış değer`);
  }
});

test('p7b: hepsi 2 sn hatasız, yanmadan, masada ve aralıklı çalışır', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) {
      if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, p.name);
      assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.label || k.type} yandı`);
    }
    const bad = (r.warnings || []).filter((w) => /çözülemedi|Kısa devre|zarar|aşırı|besleme|sigorta/.test(w));
    assert.deepEqual(bad, [], p.name);
    for (const k of x.c.components) {
      assert.ok(Math.abs(k.pos.x) <= 16 && Math.abs(k.pos.z) <= 10, `${p.name}: ${k.label} masada`);
      for (const o of x.c.components) if (o !== k) assert.ok(Math.hypot(k.pos.x - o.pos.x, k.pos.z - o.pos.z) >= 3, `${p.name}: ${k.label} ↔ ${o.label} çok yakın`);
    }
  }
});

// ------------------------------------------------------------------ seviye 14

test('Wheatstone/PT100: düğüm gerilimleri, galvanometre akımı, dengede I_g = 0', () => {
  const x = setup('Wheatstone köprüsüyle PT100 ölçümü: düğüm analizi');
  x.run(0.1);
  const va = x.read('V_A');
  const vb = x.read('V_B');
  const ig = x.read('I_g');
  near(va, WB.s.VA, 0.002, 'V_A');
  near(vb, WB.s.VB, 0.002, 'V_B');
  near(ig, WB.s.Ig, 0.005, 'I_g');
  sim(va, 'wb.va');
  sim(vb, 'wb.vb');
  sim(ig * 1000, 'wb.ig');
  // köprü dengesi: R3 = R_x
  x.set(x.lab('R3'), { resistance: x.lab('PT100 (50 °C)').props.resistance });
  x.run(0.1);
  assert.ok(Math.abs(x.read('I_g')) < 2e-6, `denge: ${x.read('I_g')}`);
});

test('paralel aküler: çevre akımları, yük kalkınca dolaşım akımı', () => {
  const x = setup('Paralel iki akü: çevre akımlarıyla akım paylaşımı');
  x.run(0.1);
  near(x.read('I_A'), BAT.on.iA, 0.005, 'I_A');
  near(x.read('I_B'), BAT.on.iB, 0.02, 'I_B');
  near(x.read('I_L'), BAT.on.iL, 0.005, 'I_L');
  assert.ok(x.read('I_B') > 0, 'B yükte akım verir');
  sim(x.read('I_A') * 1000, 'bat.ia');
  sim(x.read('I_B') * 1000, 'bat.ib', 0.03);
  sim(x.read('I_L') * 1000, 'bat.il');
  x.set(x.lab('Yük anahtarı'), { closed: false });
  x.run(0.1);
  near(x.read('I_A'), BAT.off.iA, 0.005, 'dolaşım I_A');
  near(x.read('I_B'), BAT.off.iB, 0.005, 'dolaşım I_B');
  assert.ok(Math.abs(x.read('I_L')) < 1e-6);
  sim(x.read('I_A') * 1000, 'bat.ic');
});

test('seviye kaydırıcı: ±10 V → 0–5 V, katkılar ayrı ayrı toplanır', () => {
  const x = setup('Süperpozisyonla ADC seviye kaydırıcı (±10 V → 0–5 V)');
  x.run(0.3);
  const s = x.scope(2);
  near(s.lo + 1, LS.lo + 1, 0.01, 'en küçük (+1 V)');
  near(s.hi, LS.hi, 0.01, 'en büyük');
  near((s.hi + s.lo) / 2, LS.b, 0.01, 'orta nokta');
  sim(s.lo, 'ls.lo', 0.5);
  sim(s.hi, 'ls.hi');
  // yalnız V_ref
  x.set(x.find('funcgen'), { amplitude: 0 });
  x.run(0.2);
  const b = (x.scope(2).hi + x.scope(2).lo) / 2;
  near(b, LS.b, 0.003, 'V_ref katkısı');
  sim(b, 'ls.b');
  // yalnız giriş
  x.set(x.find('funcgen'), { amplitude: LS.A });
  x.set(x.lab('V_ref'), { voltage: 0 });
  x.run(0.2);
  const a = x.scope(2).pp / 2 / LS.A;
  near(a, LS.a, 0.01, 'giriş kazancı');
  assert.ok(Math.abs(x.scope(2).hi + x.scope(2).lo) < 0.01, 'giriş katkısı sıfır ortalamalı');
  sim(a, 'ls.a');
});

test('yükleme hatası: Thevenin modeli ve iki yük yöntemi', () => {
  const x = setup('Bölücü çıkışında yükleme hatası: Thevenin ile iki yük yöntemi');
  x.run(0.1);
  const v0 = x.read('V_çıkış');
  near(v0, LD.V(), 0.002, 'açık devre (voltmetreyle)');
  sim(v0, 'ld.v0');
  const V = {};
  LD.loads.forEach((R, i) => {
    const sw = x.c.components.find((q) => q.type === 'switch' && q.label.startsWith(`S${i + 1} `));
    x.set(sw, { closed: true });
    x.run(0.1);
    V[R] = x.read('V_çıkış');
    near(V[R], LD.V(R), 0.003, `V(${R})`);
    x.set(sw, { closed: false });
  });
  sim(V[10000], 'ld.v10k');
  sim(V[100000], 'ld.v100k');
  sim(V[1000000], 'ld.v1m');
  const eff = (R) => (R * 1e7) / (R + 1e7);
  const t = LD.twoLoad(eff(100000), V[100000], eff(10000), V[10000]);
  near(t.Rth, LD.Rth, 0.01, 'R_th (iki yük)');
  near(t.Vth, LD.Vth, 0.005, 'V_th (iki yük)');
  sim(t.Rth / 1000, 'ld.rth');
});

// ------------------------------------------------------------------ seviye 15

test('tavan lambası: τ = R·C, LED kapanma anı τ·ln(V₀/V_th)', () => {
  const x = setup('Araç tavan lambası gecikmesi: RC deşarjı ve MOSFET eşiği');
  x.run(1);
  const v0 = x.read('V_C');
  const i0 = x.read('I_LED');
  near(v0, DL.V0, 0.003, 'V₀');
  near(i0, DL.Iled, 0.03, 'LED akımı');
  sim(i0 * 1000, 'dl.iled', 0.02);
  x.set(x.lab('Kapı anahtarı'), { closed: false });
  let tTau = null;
  let tOff = null;
  const t0 = x.sim.time;
  for (let k = 0; k < 60 * 10 && tOff == null; k++) {
    x.sim.advance(1 / 60);
    const t = x.sim.time - t0;
    if (tTau == null && x.read('V_C') <= v0 / Math.E) tTau = t;
    if (tOff == null && x.read('I_LED') < 1e-5) tOff = t;
  }
  near(tTau, DL.tau, 0.01, 'τ');
  near(tOff, DL.tOff, 0.01, 't_kapanma');
  sim(tTau, 'dl.tau');
  sim(tOff, 'dl.toff');
});

test('solenoit: τ = L/R yükselişi; R_f ile hızlı söndürme, daha yüksek ters gerilim', () => {
  const x = setup('Solenoit sürücü: RL akım yükselişi ve serbest geçiş diyotu');
  x.run(0.1);
  x.set(x.lab('Sürücü anahtarı'), { closed: true });
  let tOn = null;
  x.fine(0.8, (t) => {
    if (tOn == null && x.read('I_bobin') >= SOL.Iinf * (1 - Math.exp(-1))) tOn = t;
  });
  near(x.read('I_bobin'), SOL.Iinf, 0.005, 'I∞');
  near(tOn, SOL.tauOn, 0.02, 'τ_açma');
  sim(tOn * 1000, 'sol.ton', 0.02);
  const decay = () => {
    const i0 = x.read('I_bobin');
    x.set(x.lab('Sürücü anahtarı'), { closed: false });
    let t63 = null;
    x.fine(0.4, (t) => {
      if (t63 == null && x.read('I_bobin') <= i0 * Math.exp(-1)) t63 = t;
    });
    return { t63, vmin: x.scope(1, 0.45).lo };
  };
  const slow = decay();
  near(slow.t63, SOL.slow.t63, 0.03, 't63 yavaş');
  near(slow.vmin, SOL.slow.Vpk, 0.05, 'V_X yavaş');
  sim(slow.t63 * 1000, 'sol.tslow', 0.02);
  // hızlı söndürme
  x.set(x.lab('Sürücü anahtarı'), { closed: true });
  x.fine(0.8);
  x.set(x.lab('R_f köprüsü (yavaş)'), { closed: false });
  const fast = decay();
  near(fast.t63, SOL.fast.t63, 0.04, 't63 hızlı');
  near(fast.vmin, SOL.fast.Vpk, 0.03, 'V_X hızlı');
  sim(fast.t63 * 1000, 'sol.tfast', 0.03);
  sim(fast.vmin, 'sol.vfast', 0.02);
  assert.ok(fast.t63 < slow.t63 / 2.5 && fast.vmin < slow.vmin * 20);
});

test('sönümlü salınım: f_d, logaritmik azalma → L ve R', () => {
  const x = setup('Sönümlü salınımdan bobin ölçümü: L ve sargı direnci');
  x.run(0.1);
  x.set(x.lab('Basamak anahtarı'), { closed: true });
  const pts = [];
  x.fine(1.2, (t) => pts.push([t, x.volt('C (22 µF, %5)') - RD.vf]));
  // tepe noktaları (parabolik ara değerleme)
  const peaks = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1][1], pts[i][1], pts[i + 1][1]];
    if (b > a && b >= c && b > 0.05) {
      const d = (a - c) / (2 * (a - 2 * b + c));
      const h = pts[i + 1][0] - pts[i][0];
      peaks.push([pts[i][0] + d * h, b - ((a - c) * d) / 4]);
    }
  }
  assert.ok(peaks.length >= 5, `tepe sayısı ${peaks.length}`);
  const n = 4;
  const Td = (peaks[n][0] - peaks[0][0]) / n;
  const delta = Math.log(peaks[0][1] / peaks[n][1]) / n;
  near(Td, RD.Td, 0.005, 'T_d');
  near(delta, RD.delta, 0.03, 'Δ');
  const m = RD.fromMeas(Td, delta);
  near(m.L, RD.L, 0.01, 'L');
  near(m.R, RD.R, 0.05, 'R');
  sim(Td * 1000, 'rd.td', 0.005);
  sim(delta, 'rd.delta', 0.02);
  sim(m.L, 'rd.l', 0.005);
  sim(m.R, 'rd.r', 0.02);
});

test('kritik sönüm: 200 Ω aşar, 2 kΩ aşmadan en hızlı oturur, 10 kΩ yavaş', () => {
  const M = {};
  for (const R of CD.Rs) {
    const x = setup('Kritik sönüm tasarımı: aşmasız en hızlı oturma', (lab) => (lab('R (sönüm)').props.resistance = R));
    x.run(0.05);
    x.set(x.lab('Basamak anahtarı'), { closed: true });
    const pts = [];
    x.fine(1.5, (t) => pts.push([t, x.volt('C (10 µF)')]));
    M[R] = stepMetrics(pts, CD.vf(R));
    log(R, M[R], CD.m[R]);
  }
  near(M[200].os, CD.m[200].os, 0.02, 'aşma 200 Ω');
  assert.ok(M[2000].os < 0.5 && M[10000].os < 0.1, 'kritik/aşırı sönüm aşmaz');
  near(M[2000].ts, CD.m[2000].ts, 0.03, 't_s kritik');
  near(M[200].ts, CD.m[200].ts, 0.05, 't_s az');
  near(M[10000].ts, CD.m[10000].ts, 0.03, 't_s aşırı');
  assert.ok(M[2000].ts < M[200].ts / 4 && M[2000].ts < M[10000].ts / 4);
  sim(M[200].os, 'cd.os200', 0.02);
  sim(M[2000].ts * 1000, 'cd.ts2k', 0.03);
  sim(M[200].ts * 1000, 'cd.ts200', 0.03);
  sim(M[10000].ts * 1000, 'cd.ts10k', 0.03);
});

test('Laplace: iki kutuplu basamak cevabı kısmi kesirlerle', () => {
  const x = setup('Laplace ile iki katlı RC süzgeç: kutuplar ve kısmi kesirler');
  x.run(0.1);
  x.set(x.lab('Basamak anahtarı'), { closed: true });
  const got = {};
  let t63 = null;
  let k = 0;
  x.fine(0.62, (t) => {
    if (t63 == null && x.read('v₂ (çıkış)') >= 0.632 * LP.V) t63 = t;
    if (k < LP.ts.length && t >= LP.ts[k] - 1e-9) {
      got[LP.ts[k]] = [x.read('v₁'), x.read('v₂ (çıkış)'), t];
      k++;
    }
  });
  for (const ts of LP.ts) {
    const [v1, v2, t] = got[ts];
    near(v2, LP.v2(t), 0.01, `v₂(${ts})`);
    near(v1, LP.v1(t), 0.01, `v₁(${ts})`);
  }
  near(t63, LP.t63, 0.01, 't63');
  sim(got[0.1][1], 'lp.v2a');
  sim(got[0.3][1], 'lp.v2b');
  sim(got[0.1][0], 'lp.v1a');
  sim(t63 * 1000, 'lp.t63');
});

// ------------------------------------------------------------------ seviye 16

/** f frekansında tek bileşenli DFT: genlik ve faz (derece) */
function dft(pts, ch, f) {
  let re = 0;
  let im = 0;
  for (let i = 1; i < pts.length; i++) {
    const dt = pts[i][0] - pts[i - 1][0];
    const w = 2 * Math.PI * f * pts[i][0];
    re += pts[i][ch] * Math.cos(w) * dt;
    im += pts[i][ch] * Math.sin(w) * dt;
  }
  const T = pts.at(-1)[0] - pts[0][0];
  return { amp: (2 * Math.hypot(re, im)) / T, ph: (Math.atan2(re, im) * 180) / Math.PI };
}

test('faz kaydırıcı: f₀’da kazanç ≈ 1/29, faz ≈ 180°', () => {
  const x = setup('Fazörle RC faz kaydırma ağı: 180° ve 1/29');
  x.run(0.15);
  const meas = (f) => {
    const s = x.scope(1, 4 / f);
    const n = s.pts.length;
    const T = s.pts[n - 1][0] - s.pts[0][0];
    const k = Math.floor(T * f);
    const pts = s.pts.filter((p) => p[0] >= s.pts[n - 1][0] - k / f);
    const a = dft(pts, 1, f);
    const b = dft(pts, 2, f);
    let ph = b.ph - a.ph;
    while (ph > 180) ph -= 360;
    while (ph <= -180) ph += 360;
    return { g: b.amp / a.amp, ph };
  };
  const m0 = meas(PS.fset);
  log(m0, PS.g(PS.fset), PS.ph(PS.fset));
  // 650 Hz'de adım periyodun 1/40'ı: Gear-2 ayrıklaştırması üç kademeli ağda kazancı ≈ %1,6 büyütür
  near(m0.g, PS.g(PS.fset), 0.03, 'kazanç f₀');
  assert.ok(Math.abs(Math.abs(m0.ph) - Math.abs(PS.ph(PS.fset))) < 2, `faz ${m0.ph}`);
  sim(1 / m0.g, 'ps.inv');
  sim(Math.abs(m0.ph), 'ps.ph', 0.01);
  x.set(x.find('funcgen'), { freq: 2 * PS.fset });
  x.run(0.1);
  const m2 = meas(2 * PS.fset);
  log(m2, PS.g(2 * PS.fset), PS.ph(2 * PS.fset));
  near(m2.g, PS.g(2 * PS.fset), 0.03, 'kazanç 2f₀');
  assert.ok(Math.abs(m2.ph - PS.ph(2 * PS.fset)) < 2, `faz 2f₀ ${m2.ph} / ${PS.ph(2 * PS.fset)}`);
  sim(m2.g, 'ps.g2');
  sim(m2.ph, 'ps.ph2', 0.02);
});

test('üç voltmetre: P = (V² − V_R² − V_Z²)/2R bobinin I²r gücüne eşit', () => {
  const x = setup('Üç voltmetre yöntemiyle bobinin aktif gücü');
  x.run(0.6);
  const V = x.read('V');
  const VR = x.read('V_R');
  const VZ = x.read('V_Z');
  near(V, TV.Vt, 0.005, 'V');
  near(VR, TV.VR, 0.005, 'V_R');
  near(VZ, TV.VZ, 0.005, 'V_Z');
  const P = TV.power(V, VR, VZ);
  near(P, TV.P, 0.02, 'P');
  const pf = P / (VZ * (VR / TV.R));
  near(pf, TV.pf, 0.02, 'güç faktörü');
  sim(V, 'tv.v');
  sim(VR, 'tv.vr');
  sim(VZ, 'tv.vz');
  sim(P, 'tv.p');
  sim(pf, 'tv.pf');
});

test('trafo uydurma: N_s/N_p = 0,1’de yük gücü P_max’a ulaşır', () => {
  const x = setup('Trafo ile hoparlör empedans uydurma (800 Ω → 8 Ω)');
  const P = {};
  for (const k of TR.ratios) {
    x.set(x.lab('T (N_s/N_p)'), { ratio: k });
    x.run(0.3);
    const vl = x.read('V_L');
    P[k] = (vl * vl) / TR.RL;
    near(vl, TR.r[k].VL, 0.01, `V_L (${k})`);
    near(x.read('V_P'), TR.r[k].Vp, 0.01, `V_P (${k})`);
    sim(P[k] * 1000, `tr.p${String(k).replace('.', '')}`);
  }
  assert.ok(P[0.1] > 20 * P[1] && P[0.1] > 5 * P[0.5]);
  near(P[0.1], TR.Pmax, 0.04, 'P_max');
});

// ------------------------------------------------------------------ seviye 17

test('1N4148: üç akımda V_D, n ve I_S çıkarımı', () => {
  const x = setup('1N4148 I–V karakterizasyonu: I_S, n ve dinamik direnç');
  const M = [];
  DI.Rs.forEach((R, i) => {
    x.set(x.lab('R_s'), { resistance: R });
    x.run(0.05);
    const v = x.read('V_D');
    const I = x.read('I_D');
    near(v, DI.pts[i].V, 0.002, `V_D (${R})`);
    near(I, DI.pts[i].I, 0.005, `I_D (${R})`);
    M.push({ v, I });
    sim(v, `di.v${i}`, 0.002);
  });
  const n = (M[2].v - M[0].v) / (0.02585 * Math.log(M[2].I / M[0].I));
  near(n, DI.n, 0.01, 'n');
  const Is = M[1].I / Math.exp(M[1].v / (n * 0.02585));
  near(Is, DI.Is, 0.05, 'I_S');
  sim(n, 'di.n', 0.005);
  sim(Is * 1e9, 'di.is', 0.05);
});

test('LED sürücü: I_C LED sayısından ve β’dan (neredeyse) bağımsız', () => {
  const x = setup('BJT sabit akımlı LED sürücü: β’dan bağımsız Q noktası');
  x.run(0.1);
  const ic3 = x.read('I_C');
  near(ic3, BJ.a.Ic, 0.01, 'I_C (3 LED)');
  near(x.read('V_CE'), BJ.a.Vce, 0.02, 'V_CE (3 LED)');
  sim(ic3 * 1000, 'bj.ic');
  sim(x.read('V_CE'), 'bj.vce', 0.02);
  x.set(x.lab('LED3 köprüsü'), { closed: true });
  x.run(0.1);
  const ic2 = x.read('I_C');
  near(ic2, BJ.b.Ic, 0.01, 'I_C (2 LED)');
  near(x.read('V_CE'), BJ.b.Vce, 0.02, 'V_CE (2 LED)');
  assert.ok(Math.abs(ic2 - ic3) / ic3 < 0.005, 'yükten bağımsız');
  sim(x.read('V_CE'), 'bj.vce2', 0.02);
  x.set(x.lab('LED3 köprüsü'), { closed: false });
  x.set(x.lab('Q (BC547)'), { model: '2N2222' });
  x.run(0.1);
  const icb = x.read('I_C');
  near(icb, BJ.c.Ic, 0.01, 'I_C (2N2222)');
  assert.ok(Math.abs(icb - ic3) / ic3 < 0.07, 'β 250 → 150: I_C %7’den az değişir');
  sim(icb * 1000, 'bj.ic2');
});
