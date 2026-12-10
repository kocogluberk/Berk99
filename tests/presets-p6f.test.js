// p6f — üniversite partisi: analog, güç/kontrol ve sayısal/gömülü sekmelerine beşer deney. Her proje kurulur,
// 2 s hatasız çalışır ve kuramsal büyüklüğü ölçülerek doğrulanır; föydeki "Simülasyon" sütunu (P6F_SIM) ölçümle tutarlıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as MINE, META, EN, P6F_SIM as S, THV, DBL, SUM, TT, CS, BB, REG, PF, ONF, ID, FA, JC, ADC, FM, MAJ, onoffModel } from '../src/presets-p6f.js';
import { PROJECTS } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const LOG = !!process.env.P6F_LOG;
const log = (...a) => LOG && console.log(...a);

const GROUPS = ['Üniversite: analog elektronik ve devre teorisi', 'Üniversite: güç elektroniği ve kontrol', 'Üniversite: sayısal ve gömülü sistemler'];

function setup(name) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const run = (s, each) => {
    for (let k = 0; k < Math.round(s * 60); k++) {
      sim.advance(1 / 60);
      if (each) each();
    }
  };
  const find = (type) => c.components.find((x) => x.type === type);
  const lab = (l) => {
    const x = c.components.find((q) => q.label === l);
    assert.ok(x, `${name}: ${l} etiketli parça`);
    return x;
  };
  const read = (l) => sim.result.comp.get(lab(l).id).reading.value;
  const I = (l) => sim.result.comp.get(lab(l).id)?.I ?? 0;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const serial = () => sim.states.get(c.components[0].id)?.serial?.at(-1) || '';
  /** Osiloskop kanalının son 10 bölmelik penceresi */
  const scope = (ch) => {
    const sc = find('scope');
    const buf = sim.states.get(sc.id).buf;
    const t1 = buf[buf.length - 1][0];
    const pts = buf.filter((b) => b[0] >= t1 - sc.props.timeDiv * 10 && b[ch] != null);
    const v = pts.map((b) => b[ch]);
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    return { lo, hi, pp: hi - lo, avg: v.reduce((a, b) => a + b, 0) / v.length, pts };
  };
  const gain = () => scope(2).pp / scope(1).pp;
  return { c, sim, run, find, lab, read, I, set, serial, scope, gain };
}

const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);

test('p6f: her üniversite sekmesine 5 proje, adlar benzersiz, föy/ders/EN eksiksiz', () => {
  assert.equal(MINE.length, 15);
  for (const g of GROUPS) assert.equal(MINE.filter((p) => p.group === g).length, 5, g);
  const others = new Set(PROJECTS.filter((p) => !MINE.includes(p)).map((p) => p.name));
  for (const p of MINE) {
    assert.ok(GROUPS.includes(p.group), p.group);
    assert.ok(!others.has(p.name), `${p.name}: başka bir projeyle aynı ad`);
    assert.ok(PROJECTS.some((q) => q.name === p.name), `${p.name} projects.js’te`);
    const m = META[p.name];
    assert.ok(m, `${p.name} META`);
    assert.ok(m.desc.length > 40 && /\d/.test(m.desc), `${p.name} açıklama`);
    assert.ok(LESSONS.some((l) => l.id === m.lesson) && /^l(1[4-9]|2[2-9]|3[0-2])-/.test(m.lesson), `${p.name} ders ${m.lesson}`);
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
    assert.ok(!/NaN|undefined|Infinity/.test(all + JSON.stringify(r)), `${p.name}: hesaplanmamış değer`);
  }
});

test('p6f: hepsi 2 sn hatasız, yanmadan, masada ve aralıklı çalışır', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) {
      if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, `${p.name}: ${x.sim.states.get(k.id)?.error?.message}`);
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

// ------------------------------------------------------------------ analog

test('Thevenin: V_th, I_N, R_th = V_th/I_N ve güç R_L = R_th’de en büyük', () => {
  const x = setup('Thevenin eşdeğeri ve maksimum güç aktarımı');
  x.run(0.1);
  const vl = x.read('V_AB');
  near(vl, THV.VL(THV.RL), 0.005, 'V_AB (1,2 kΩ)');
  near(vl, S.thv.vl, 0.01, 'föy V_AB');
  x.set(x.lab('Yük'), { closed: false });
  x.run(0.1);
  const vth = x.read('V_AB');
  x.set(x.lab('Kısa devre'), { closed: true });
  x.run(0.1);
  const iN = x.read('I_N (kısa devre)');
  near(vth, THV.Vth, 0.005, 'V_th');
  near(iN, THV.In, 0.005, 'I_N');
  near(vth / iN, THV.Rth, 0.01, 'R_th');
  near(vth, S.thv.vth, 0.01, 'föy V_th');
  near(iN * 1000, S.thv.iN, 0.01, 'föy I_N');
  x.set(x.lab('Kısa devre'), { closed: false });
  x.set(x.lab('Yük'), { closed: true });
  const P = {};
  for (const r of [470, 1200, 2200]) {
    x.set(x.lab('R_L'), { resistance: r });
    x.run(0.1);
    P[r] = x.read('V_AB') ** 2 / r;
    near(P[r], THV.P(r), 0.01, `P(${r})`);
  }
  assert.ok(P[1200] > P[470] && P[1200] > P[2200], 'tepe R_th yakınında');
  near(P[1200], THV.Pmax, 0.01, 'P_max');
  near(P[470] * 1000, S.thv.p470, 0.01, 'föy P470');
  near(P[1200] * 1000, S.thv.p1200, 0.01, 'föy P1200');
  near(P[2200] * 1000, S.thv.p2200, 0.01, 'föy P2200');
});

test('gerilim katlayıcı: kenet düğümü −V_D…2V_m − V_D, V_o ≈ 2(V_m − V_D), dalgalanma I/(fC)', () => {
  const x = setup('Villard–Greinacher gerilim katlayıcı');
  x.run(1.2);
  const vo = x.read('V_o');
  const a = x.scope(1);
  const b = x.scope(2);
  log('dbl', vo, a.lo, a.hi, b.pp);
  near(vo, DBL.Vo, 0.04, 'V_o');
  near(a.lo, DBL.clampMin, 0.15, 'kenet alt');
  near(a.hi, DBL.clampMax, 0.04, 'kenet üst');
  near(b.pp, DBL.dV, 0.15, 'dalgalanma');
  near(vo, S.dbl.vo, 0.01, 'föy V_o');
  near(a.lo, S.dbl.lo, 0.03, 'föy alt');
  near(a.hi, S.dbl.hi, 0.01, 'föy üst');
  near(b.pp * 1000, S.dbl.dv, 0.05, 'föy dalgalanma');
});

test('ağırlıklı toplayıcı DAC: sekiz kod, V₁ = −V_ref·R_f·Σb/R, monoton', () => {
  const x = setup('Op-amp ağırlıklı toplayıcı: 3 bitlik DAC');
  const dip = x.find('dipswitch');
  const vo = [];
  for (let n = 0; n < 8; n++) {
    x.set(dip, { s1: !!(n & 4), s2: !!(n & 2), s3: !!(n & 1) });
    x.run(0.05);
    const v1 = x.read('V₁ (toplayıcı)');
    vo.push(x.read('V_o'));
    if (n) near(v1, SUM.v1(n), 0.005, `V₁(${n})`);
    if (n) near(vo[n], SUM.vo(n), 0.005, `V_o(${n})`);
    else assert.ok(Math.abs(vo[0]) < 0.01, 'kod 0');
    if (n === 5) near(-v1, S.sum.v5, 0.002, 'föy V₁(101)');
  }
  for (let n = 1; n < 8; n++) assert.ok(vo[n] > vo[n - 1], 'monoton');
  near(vo[1], S.sum.lsb, 0.002, 'föy LSB');
  near(vo[5], S.sum.v5, 0.002, 'föy 101');
  near(vo[7], S.sum.fs, 0.002, 'föy tam ölçek');
});

test('twin-T: f₀’da derin çentik, iki yanda düğüm analiziyle hesaplanan |H|', () => {
  const x = setup('Twin-T çentik süzgeci');
  const at = (k) => {
    const f = TT.f0 * k;
    x.set(x.find('funcgen'), { freq: f });
    x.set(x.find('scope'), { timeDiv: Math.min(0.01, 0.2 / f) });
    x.run(0.3);
    return x.gain();
  };
  const g = { g025: at(0.25), g05: at(0.5), g1: at(1), g2: at(2), g4: at(4) };
  log('tt', g);
  assert.ok(g.g1 < 0.01, `çentik derinliği ${g.g1}`);
  for (const [key, k] of [['g025', 0.25], ['g05', 0.5], ['g2', 2], ['g4', 4]]) {
    near(g[key], TT.H(TT.f0 * k), 0.03, `|H(${k}·f₀)|`);
    near(g[key], S.tt[key], 0.02, `föy ${key}`);
  }
  assert.ok(Math.abs(g.g1 - S.tt.g1) < 0.002, 'föy çentik');
});

test('ortak kaynak MOSFET: Q noktası kare yasasıyla, baypaslı ve baypassız kazanç', () => {
  const x = setup('Ortak kaynaklı MOSFET yükselteç (2N7000)');
  x.set(x.find('funcgen'), { amplitude: 0 });
  x.run(2.5);
  const id = x.read('I_D');
  const vds = x.read('V_DS');
  near(id, CS.Id, 0.02, 'I_D');
  near(vds, CS.Vds, 0.02, 'V_DS');
  near(id * 1000, S.cs.id, 0.01, 'föy I_D');
  near(vds, S.cs.vds, 0.01, 'föy V_DS');
  x.set(x.find('funcgen'), { amplitude: CS.vin });
  x.run(0.5);
  const av = x.gain();
  const pts = x.scope(1).pts;
  assert.ok(pts.reduce((a, b) => a + b[1] * b[2], 0) < 0, 'faz 180°');
  x.set(x.lab('Baypas'), { closed: false });
  x.run(0.5);
  const av0 = x.gain();
  log('cs', id, vds, av, av0);
  near(av, CS.Av, 0.05, 'baypaslı |A_v|');
  near(av0, CS.Av0, 0.06, 'baypassız |A_v|');
  near(av, S.cs.av, 0.02, 'föy A_v');
  near(av0, S.cs.av0, 0.02, 'föy A_v0');
});

// ------------------------------------------------------------------ güç ve kontrol

test('buck-boost: V_o negatif, kayıplı modelle (±%2) ve D = 0,6’da |V_o| > V_g', () => {
  const x = setup('Ters çeviren buck-boost dönüştürücü (5 kHz)');
  x.run(1.2);
  const v40 = x.read('V_o');
  const d40 = x.scope(2).pp;
  x.set(x.find('funcgen'), { duty: BB.D2 * 100 });
  x.run(1.2);
  const v60 = x.read('V_o');
  const d60 = x.scope(2).pp;
  log('bb', v40, d40, v60, d60);
  near(-v40, BB.vo(BB.D), 0.02, 'V_o (D = 0,4)');
  near(-v60, BB.vo(BB.D2), 0.02, 'V_o (D = 0,6)');
  assert.ok(-v40 < BB.ideal(BB.D) && -v60 < BB.ideal(BB.D2), 'kayıplar ideali aşağı çeker');
  assert.ok(-v40 < BB.Vg && -v60 > BB.Vg, 'D < 0,5 düşürür, D > 0,5 yükseltir');
  near(d40, BB.dV(BB.D), 0.15, 'dalgalanma (0,4)');
  near(d60, BB.dV(BB.D2), 0.15, 'dalgalanma (0,6)');
  near(v40, S.bb.vo40, 0.01, 'föy V_o 0,4');
  near(v60, S.bb.vo60, 0.01, 'föy V_o 0,6');
  near(d40 * 1000, S.bb.dv40, 0.05, 'föy ΔV 0,4');
  near(d60 * 1000, S.bb.dv60, 0.05, 'föy ΔV 0,6');
});

test('LM317: V_o = 1,25(1 + R2/R1), kayıp ve verim, düşüş geriliminde regülasyon kaybı', () => {
  const x = setup('LM317 regülatör: kayıp, verim ve soğutucu');
  x.run(0.3);
  const vo = x.read('V_o');
  const iin = x.read('I_giriş');
  const vin = x.read('V_giriş');
  const pd = (vin - vo) * iin;
  const eta = (100 * (vo * vo)) / REG.RL / (vin * iin);
  log('reg', vo, iin, vin, pd, eta);
  near(vo, REG.Vo, 0.02, 'V_o');
  near(iin, REG.Iin, 0.02, 'I_giriş');
  near(pd, REG.Pd, 0.03, 'P_D');
  near(eta, REG.eta * 100, 0.02, 'η');
  assert.ok((x.sim.result.warnings || []).some((w) => /ısınıyor/.test(w)), 'ısınma uyarısı');
  near(vo, S.reg.vo, 0.01, 'föy V_o');
  near(iin, S.reg.iin, 0.01, 'föy I');
  near(pd, S.reg.pd, 0.02, 'föy P_D');
  near(eta, S.reg.eta, 0.01, 'föy η');
  x.set(x.lab('R2'), { resistance: REG.R2b });
  x.run(0.3);
  const vo2 = x.read('V_o');
  near(vo2, REG.Vo2, 0.025, 'V_o (1,5 kΩ)');
  near(vo2, S.reg.vo2, 0.01, 'föy V_o2');
  x.set(x.lab('R2'), { resistance: REG.R2 });
  x.set(x.find('dcsupply'), { voltage: 6 });
  x.run(0.3);
  const vd = x.read('V_o');
  assert.ok(vd < REG.Vo - 0.5, `düşüşte regülasyon kaybı ${vd}`);
  near(vd, 6 - 1.6, 0.03, 'düşüş gerilimi');
  near(vd, S.reg.vdrop, 0.01, 'föy düşüş');
});

test('güç faktörü: düzeltmeyle kaynak akımı düşer, yük akımı ve aktif güç değişmez', () => {
  const x = setup('Güç faktörü düzeltme (RL yük + kondansatör)');
  const meas = (withC) => {
    x.set(x.lab('Düzeltme'), { closed: withC });
    x.run(0.5);
    const I = x.read('I (şönt, V≙A)') / PF.Rsh;
    const V = x.read('V_yük');
    const IR = x.read('V_R') / PF.R;
    const P = IR * IR * (PF.R + PF.rL);
    return { I, V, IR, P, pf: P / (V * I) };
  };
  const a = meas(false);
  const b = meas(true);
  log('pf', a, b);
  near(a.I, PF.calc(false, a.V).I, 0.01, 'I düzeltmesiz');
  near(b.I, PF.calc(true, b.V).I, 0.01, 'I düzeltmeli');
  near(a.V, PF.a.V, 0.01, 'V_yük');
  near(a.pf, PF.a.pf, 0.02, 'PF düzeltmesiz');
  assert.ok(b.pf > 0.98, `PF düzeltmeli ${b.pf}`);
  near(b.IR, a.IR, 0.005, 'yük akımı değişmez');
  near(b.P, a.P, 0.01, 'aktif güç değişmez');
  near(a.I, S.pf.ia, 0.01, 'föy I_a');
  near(b.I, S.pf.ib, 0.01, 'föy I_b');
  near(a.pf, S.pf.pfa, 0.01, 'föy PF_a');
  near(b.pf, S.pf.pfb, 0.01, 'föy PF_b');
  near(a.V, S.pf.v, 0.005, 'föy V');
});

test('aç-kapa denetim: y histerezis bandında salınır, periyot ayrık modelle (±%5) uyuşur', () => {
  const x = setup('Histerezisli aç-kapa denetim (Arduino + RC tesis)');
  const ups = [];
  let last = 0;
  let lo = Infinity;
  let hi = -Infinity;
  x.run(12, () => {
    const m = /y:(\d+) u:(\d)/.exec(x.serial());
    if (!m) return;
    const y = +m[1];
    const u = +m[2];
    if (x.sim.time > 4) {
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
    if (u && !last) ups.push(x.sim.time);
    last = u;
  });
  const late = ups.filter((t) => t > 4);
  const T = (late.at(-1) - late[0]) / (late.length - 1);
  const mdl = onoffModel();
  log('onf', T, lo, hi, mdl, ONF.T);
  assert.ok(late.length >= 10, 'kalıcı salınım');
  near(T, mdl.T, 0.05, 'periyot (ayrık model)');
  near(T, ONF.T, 0.2, 'periyot (sürekli model)');
  assert.ok(lo < ONF.lo && lo >= ONF.lo - 15 && hi > ONF.hi && hi <= ONF.hi + 15, `bant ${lo}…${hi}`);
  assert.ok(Math.abs(lo - mdl.lo) <= 3 && Math.abs(hi - mdl.hi) <= 3, 'bant (ayrık model)');
  near(T, S.onf.T, 0.03, 'föy T');
  assert.ok(Math.abs(lo - S.onf.lo) <= 2 && Math.abs(hi - S.onf.hi) <= 2, 'föy bant');
});

test('tanılama: basamak cevabından K ve τ, devre elemanlarından hesaplananla (±%4)', () => {
  const x = setup('Birinci derece tesis tanılama: K ve τ');
  const ys = [];
  x.run(ID.t0 + 3, () => {
    const m = /t:(\d+) u:(\d+) y:(\d+)/.exec(x.serial());
    if (m) ys.push([+m[1] / 1000, +m[2], +m[3]]);
  });
  const before = ys.filter(([t]) => t < ID.t0 - 0.1).map((a) => a[2]);
  assert.ok(Math.max(...before) <= 1, 'basamak öncesi y ≈ 0');
  const yinf = ys.at(-1)[2];
  const t63 = ys.find(([t, , y]) => t >= ID.t0 && y >= 0.632 * yinf)[0] - ID.t0;
  log('id', yinf, t63, ID.yinf, ID.tau);
  near(yinf, ID.yinf, 0.03, 'y_∞');
  near(yinf / ID.u, ID.K, 0.03, 'K');
  near(t63, ID.tau, 0.04, 'τ');
  assert.ok(Math.abs(yinf - S.id.yinf) <= 2, 'föy y_∞');
  near(t63, S.id.tau, 0.04, 'föy τ');
});

// ------------------------------------------------------------------ sayısal ve gömülü

/** DIP anahtarlarla sekiz birleşimi sırayla uygular; her LED için 8 karakterlik doğruluk dizisi döner */
function truth(x, leds) {
  const dip = x.find('dipswitch');
  const out = leds.map(() => '');
  const cur = leds.map(() => []);
  for (let n = 0; n < 8; n++) {
    x.set(dip, { s1: !!(n & 4), s2: !!(n & 2), s3: !!(n & 1) });
    x.run(0.05);
    leds.forEach((l, i) => {
      const I = x.I(l);
      out[i] += I > 0.003 ? '1' : '0';
      if (I > 0.003) cur[i].push(I);
    });
  }
  return { out, cur };
}

test('tam toplayıcı: sekiz birleşimde S ve C_o doğruluk tablosu', () => {
  const x = setup('1 bitlik tam toplayıcı (74HC86/08/32)');
  const { out, cur } = truth(x, ['S (toplam)', 'C_o (elde)']);
  const bits = (f) => [0, 1, 2, 3, 4, 5, 6, 7].map((n) => f((n >> 2) & 1, (n >> 1) & 1, n & 1)).join('');
  assert.equal(out[0], bits(FA.sum));
  assert.equal(out[1], bits(FA.cout));
  assert.equal(out[0], '01101001');
  assert.equal(out[1], '00010111');
  const iS = cur[0][0] * 1000;
  const iC = cur[1][0] * 1000;
  near(iS, ((4.7 - FA.VF) / FA.Rled) * 1000, 0.15, 'I_LED (S)');
  near(iC, ((4.7 - FA.VF) / FA.Rled) * 1000, 0.15, 'I_LED (C_o)');
  near(iS, S.fa.iS, 0.03, 'föy I_S');
  near(iC, S.fa.iC, 0.03, 'föy I_C');
});

test('çoğunluk devresi: NAND–NAND çıkışı AB + BC + AC', () => {
  const x = setup('Karnaugh ile çoğunluk devresi (yalnız NAND)');
  const { out } = truth(x, ['F (karar)']);
  assert.equal(out[0], [0, 1, 2, 3, 4, 5, 6, 7].map((n) => MAJ.f((n >> 2) & 1, (n >> 1) & 1, n & 1)).join(''));
  assert.equal(out[0], S.maj.table);
});

test('Johnson sayıcı: 8 durumlu dizi birebir, saat 555 formülüyle, Q_D = f/8', () => {
  const x = setup('4 bitlik Johnson sayıcı (74HC164)');
  const leds = ['QA', 'QB', 'QC', 'QD'];
  const seq = [];
  x.run(9, () => {
    const v = leds.reduce((s, l, i) => s + ((Math.abs(x.I(l)) > 0.003 ? 1 : 0) << i), 0);
    if (seq.at(-1) !== v) seq.push(v);
  });
  log('jc', seq.join(' '));
  assert.ok(seq.length >= 17, 'iki tam tur');
  for (let i = 1; i < seq.length; i++) {
    const k = JC.seq.indexOf(seq[i - 1]);
    assert.ok(k >= 0, `geçersiz durum ${seq[i - 1]}`);
    assert.equal(seq[i], JC.seq[(k + 1) % JC.states], `geçiş ${seq[i - 1]} → ${seq[i]}`);
  }
  const buf = x.sim.states.get(x.find('scope').id).buf;
  const rises = (ch) => {
    const out = [];
    for (let i = 1; i < buf.length; i++) if (buf[i - 1][ch] < 2.5 && buf[i][ch] >= 2.5) out.push(buf[i][0]);
    return (out.length - 1) / (out.at(-1) - out[0]);
  };
  const f = rises(1);
  log('jc f', f);
  near(f, JC.f, 0.1, 'saat');
  near(f, S.jc.f, 0.02, 'föy saat');
  const bits = (v) => [0, 1, 2, 3].map((i) => (v >> i) & 1).join('');
  assert.equal(S.jc.seq, JC.seq.map(bits).concat('0000').join('→'));
  // Q_D yalnız bir kez (8 saat darbesinde) yükselir: art arda iki yükselme arası 8 saat periyodu
  const ups = [];
  for (let i = 1; i < buf.length; i++) if (buf[i - 1][2] < 2.5 && buf[i][2] >= 2.5) ups.push(buf[i][0]);
  if (ups.length >= 2) near(ups.at(-1) - ups.at(-2), 8 / f, 0.05, 'Q_D periyodu');
});

test('ADC: ham kod ⌊1024·V/5⌋ ile en çok 1 LSB farklı, mV hesabı multimetreyle uyuşur', () => {
  const x = setup('Arduino ADC: niceleme ve çözünürlük');
  ADC.pos.forEach((p, i) => {
    x.set(x.find('potentiometer'), { position: p });
    x.run(0.5);
    const v = x.read('V_A0');
    const m = /N:(\d+) mV:(\d+)/.exec(x.serial());
    assert.ok(m, x.serial());
    const n = +m[1];
    log('adc', p, v, n, ADC.N(v));
    near(v, ADC.v(p), 0.005, `V(%${p})`);
    assert.ok(Math.abs(n - ADC.N(ADC.v(p))) <= 1, `N(%${p}) = ${n}`);
    assert.ok(Math.abs(+m[2] / 1000 - v) <= 2 * ADC.lsb, 'mV hesabı');
    assert.equal(n, S.adc.n[i], 'föy N');
  });
});

test('frekans ölçer: kesmeyle sayılan kenarlar 1 s kapıda frekansı ±1 Hz verir', () => {
  const x = setup('Kesme ile frekans ölçer (attachInterrupt)');
  const f = () => +(/f:(\d+)/.exec(x.serial()) || [])[1];
  x.run(2.2);
  const f1 = f();
  x.set(x.find('funcgen'), { freq: FM.f2 });
  x.run(2.2);
  const f2 = f();
  log('fm', f1, f2);
  assert.ok(Math.abs(f1 - FM.f1) <= 1, `f1 = ${f1}`);
  assert.ok(Math.abs(f2 - FM.f2) <= 1, `f2 = ${f2}`);
  assert.equal(f1, S.fm.f1);
  assert.equal(f2, S.fm.f2);
});
