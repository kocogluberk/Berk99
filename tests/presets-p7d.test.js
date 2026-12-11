// p7d — projesi olmayan üniversite dersleri (l23 sinyaller ve sistemler, l24 elektromanyetik, l25 elektrik makineleri)
// için föylü projeler. Her proje kurulur, 2 s hatasız çalışır ve kuramsal büyüklüğü ölçülerek doğrulanır;
// föydeki "Simülasyon" sütunu (P7D_SIM) ölçümle tutarlıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as MINE, META, UNI_META, EN, P7D_SIM as S, FIR, SQF, LEAD, SUS, AAF, LVL, COIL, CT, HAL, CAPD, IMP, BRK, SPD, PWM, KV } from '../src/presets-p7d.js';
import { PROJECTS, META as ALL_META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const LOG = !!process.env.P7D_LOG;
const log = (...a) => LOG && console.log(...a);

const GROUPS = ['Üniversite: analog elektronik ve devre teorisi', 'Üniversite: güç elektroniği ve kontrol', 'Üniversite: sayısal ve gömülü sistemler'];
const LESSON_IDS = ['l23-lti', 'l23-fourier', 'l23-bode', 'l23-ikinci', 'l23-ornekleme', 'l24-gauss', 'l24-ampere', 'l24-faraday', 'l24-lorentz', 'l24-maxwell', 'l25-trafo', 'l25-zitemk', 'l25-hizmoment', 'l25-pwm', 'l25-bldc'];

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
  const rep = (l) => sim.result.comp.get(lab(l).id);
  const read = (l) => rep(l).reading?.value ?? rep(l).V;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const serial = () => sim.states.get(c.components[0].id)?.serial || [];
  /** Osiloskop kanalının son T saniyelik penceresi */
  const win = (ch, T) => {
    const buf = sim.states.get(find('scope').id).buf;
    const t1 = buf[buf.length - 1][0];
    return buf.filter((b) => b[0] >= t1 - T && b[ch] != null);
  };
  /** En küçük kareler: y = a·sin(ωt) + b·cos(ωt) + d → genlik ve faz (derece) */
  const fit = (ch, f, T) => {
    const M = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    for (const p of win(ch, T)) {
      const w = 2 * Math.PI * f * p[0];
      const r = [Math.sin(w), Math.cos(w), 1];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) M[i][j] += r[i] * r[j];
        M[i][3] += r[i] * p[ch];
      }
    }
    for (let i = 0; i < 3; i++)
      for (let r = 0; r < 3; r++) {
        if (r === i) continue;
        const k = M[r][i] / M[i][i];
        for (let j = i; j < 4; j++) M[r][j] -= k * M[i][j];
      }
    const a = M[0][3] / M[0][0];
    const b = M[1][3] / M[1][1];
    return { amp: Math.hypot(a, b), ph: (Math.atan2(b, a) * 180) / Math.PI };
  };
  return { c, sim, run, find, lab, rep, read, set, serial, win, fit };
}

const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);
const nm = (i) => MINE[i].name;

test('p7d: 15 föylü proje, her biri projesi olmayan bir derse bağlı; adlar benzersiz, föy/EN eksiksiz', () => {
  assert.equal(MINE.length, 15);
  assert.deepEqual(META, {});
  const others = new Set(PROJECTS.filter((p) => !MINE.includes(p)).map((p) => p.name));
  for (const [i, p] of MINE.entries()) {
    assert.ok(GROUPS.includes(p.group), p.group);
    assert.ok(!others.has(p.name), `${p.name}: başka bir projeyle aynı ad`);
    assert.ok(PROJECTS.some((q) => q.name === p.name), `${p.name} projects.js’te`);
    const m = UNI_META[p.name];
    assert.ok(m, `${p.name} UNI_META`);
    assert.equal(m.lesson, LESSON_IDS[i], `${p.name} ders`);
    assert.ok(LESSONS.some((l) => l.id === m.lesson), `${p.name} ders ${m.lesson}`);
    assert.equal(ALL_META[p.name]?.lvl, 4, `${p.name} üniversite düzeyi`);
    assert.ok(m.desc.length > 40 && /\d/.test(m.desc), `${p.name} açıklama`);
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
  // her derse tam bir proje
  assert.deepEqual(MINE.map((p) => UNI_META[p.name].lesson).sort(), [...LESSON_IDS].sort());
});

test('p7d: hepsi 2 sn hatasız, yanmadan, masada ve aralıklı çalışır', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) {
      if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, `${p.name}: ${x.sim.states.get(k.id)?.error?.message}`);
      assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.label || k.type} yandı`);
    }
    const bad = (r.warnings || []).filter((w) => /çözülemedi|Kısa devre|zarar|aşırı|besleme|sigorta|yanar|kırpılıyor/.test(w));
    assert.deepEqual(bad, [], p.name);
    for (const k of x.c.components) {
      assert.ok(Math.abs(k.pos.x) <= 16 && Math.abs(k.pos.z) <= 10, `${p.name}: ${k.label} masada`);
      for (const o of x.c.components) if (o !== k) assert.ok(Math.hypot(k.pos.x - o.pos.x, k.pos.z - o.pos.z) >= 3, `${p.name}: ${k.label} ↔ ${o.label} çok yakın`);
    }
  }
});

// ------------------------------------------------------------------ l23

test('FIR hareketli ortalama: adım cevabı 8 basamaklı rampa, farkı 1/8’lik dürtü cevabı', () => {
  const x = setup(nm(0));
  x.run(2.2);
  const lines = x.serial();
  const step = lines.findLast((l) => l.startsWith('adim:'));
  const imp = lines.findLast((l) => l.startsWith('durtu:'));
  log('fir', step, imp);
  assert.equal(step, `adim: ${FIR.step.join(' ')}`);
  assert.equal(imp, `durtu: ${FIR.imp.join(' ')}`);
  assert.equal(step.slice(6), S.fir.step);
  assert.equal(imp.slice(7), S.fir.imp);
  // dürtü cevabının toplamı = son adım değeri (DC kazanç 1)
  assert.equal(FIR.imp.reduce((a, b) => a + b, 0), FIR.full);
});

test('Fourier: kare dalganın temel bileşeni b₁·|H(f)| ile geçer, çıkış tepe-tepe değeri harmonik toplamıyla uyuşur', () => {
  const x = setup(nm(1));
  x.run(0.5);
  const T = 10 / SQF.f;
  const a1 = x.fit(2, SQF.f, T).amp;
  const v = x.win(2, T).map((p) => p[2]);
  const pp = Math.max(...v) - Math.min(...v);
  const rms = x.read('V_çıkış (RMS)');
  log('sqf', a1, pp, rms);
  near(a1, SQF.a1, 0.02, 'temel bileşen');
  near(pp, SQF.pp, 0.02, 'tepe-tepe');
  near(rms, (SQF.a1 / Math.SQRT2) * Math.sqrt(1 + SQF.thdOut ** 2), 0.02, 'RMS (Parseval)');
  near(a1, S.sqf.a1, 0.01, 'föy b₁');
  near(pp, S.sqf.pp, 0.01, 'föy pp');
  near(rms, S.sqf.rms, 0.01, 'föy RMS');
  assert.ok(SQF.thdOut < SQF.thdIn / 3, 'süzgeç THD’yi düşürür');
});

test('Lead ağ: |H| ve faz üç frekansta kuramla, en büyük faz f_m’de', () => {
  const x = setup(nm(2));
  const g = [];
  const ph = [];
  for (const f of LEAD.fs) {
    x.set(x.find('funcgen'), { freq: f });
    x.set(x.find('scope'), { timeDiv: Math.min(0.01, 0.2 / f) });
    x.run(f < 100 ? 0.4 : 0.15);
    const T = 5 / f;
    const i = x.fit(1, f, T);
    const o = x.fit(2, f, T);
    g.push(o.amp / i.amp);
    ph.push(o.ph - i.ph);
  }
  log('lead', g, ph);
  LEAD.fs.forEach((f, k) => {
    near(g[k], LEAD.mag(f), 0.02, `|H(${f})|`);
    assert.ok(Math.abs(ph[k] - LEAD.ph(f)) < 1, `φ(${f}) ${ph[k]} ≉ ${LEAD.ph(f)}`);
    near(g[k], S.lead.g[k], 0.01, `föy |H(${f})|`);
    assert.ok(Math.abs(ph[k] - S.lead.ph[k]) < 0.3, `föy φ(${f})`);
  });
  assert.ok(ph[1] > ph[0] && ph[1] > ph[2], 'faz tepe f_m’de');
  near(ph[1], LEAD.phm, 0.02, 'φ_max');
});

test('Süspansiyon RLC: yumuşak ve sert ayarda aşım exp(−πζ/√(1−ζ²)), tepe zamanı π/ω_d', () => {
  const x = setup(nm(3));
  const meas = () => {
    const buf = x.sim.states.get(x.find('scope').id).buf;
    let i0 = -1;
    for (let i = buf.length - 1; i > 0; i--)
      if (buf[i - 1][1] < 2.5 && buf[i][1] >= 2.5) {
        i0 = i;
        break;
      }
    assert.ok(i0 > 0, 'yükselen kenar');
    const t0 = buf[i0][0];
    let mx = -1;
    let tm = 0;
    for (let i = i0; i < buf.length && buf[i][0] < t0 + 0.1; i++)
      if (buf[i][2] > mx) {
        mx = buf[i][2];
        tm = buf[i][0] - t0;
      }
    return { mp: ((mx - SUS.V) / SUS.V) * 100, tp: tm * 1000 };
  };
  x.run(1.6);
  const soft = meas();
  x.set(x.lab('Yumuşak (R_b baypas)'), { closed: false });
  x.run(1);
  const hard = meas();
  log('sus', soft, hard);
  near(soft.mp, SUS.Mp(SUS.zs) * 100, 0.06, 'yumuşak aşım');
  near(hard.mp, SUS.Mp(SUS.zh) * 100, 0.12, 'sert aşım');
  assert.ok(Math.abs(soft.tp - SUS.tp(SUS.zs) * 1000) < 1.5 && Math.abs(hard.tp - SUS.tp(SUS.zh) * 1000) < 1.5, 'tepe zamanı');
  near(soft.mp, S.sus.mpS, 0.02, 'föy yumuşak');
  near(hard.mp, S.sus.mpH, 0.05, 'föy sert');
  assert.ok(Math.abs(soft.tp - S.sus.tpS) <= 1 && Math.abs(hard.tp - S.sus.tpH) <= 1, 'föy t_p');
});

test('Örtüşme: 93 Hz 7 Hz görünür; RC süzgeç genliği |H(93 Hz)| kadar bastırır, gerçek 7 Hz geçer', () => {
  const x = setup(nm(4));
  const last = () => {
    const m = x.serial().at(-1).match(/f=(\d+) Hz {2}pp=(\d+)/);
    assert.ok(m, x.serial().at(-1));
    return { f: +m[1], pp: +m[2] };
  };
  x.run(3.1);
  const filt = last();
  x.set(x.lab('Süzgeç baypas'), { closed: true });
  x.run(2.1);
  const byp = last();
  x.set(x.lab('Süzgeç baypas'), { closed: false });
  x.set(x.find('funcgen'), { freq: 7 });
  x.run(2.1);
  const sig = last();
  log('aaf', filt, byp, sig);
  assert.equal(filt.f, AAF.alias);
  assert.equal(byp.f, AAF.alias);
  assert.equal(sig.f, 7);
  near(filt.pp, AAF.pp(AAF.f), 0.05, 'süzgeçli pp');
  near(byp.pp, AAF.pp(AAF.f, 0), 0.02, 'süzgeçsiz pp');
  near(sig.pp, AAF.pp(7), 0.02, '7 Hz pp');
  assert.equal(filt.pp, S.aaf.filt);
  assert.equal(byp.pp, S.aaf.byp);
  assert.equal(sig.pp, S.aaf.sig);
});

// ------------------------------------------------------------------ l24

test('Kapasitif seviye: V_R üç seviyede kuramla, ölçümden C ve h geri bulunur', () => {
  const x = setup(nm(5));
  LVL.hs.forEach((h, k) => {
    x.set(x.lab('C_x (seviye sensörü)'), { capacitance: +(LVL.C(h) * 1e6).toFixed(6) });
    x.run(0.3);
    const v = x.read('V_R (RMS)');
    log('lvl', h, v);
    near(v, LVL.VR(LVL.C(h)), 0.01, `V_R(h = ${h})`);
    near(v, S.lvl.v[k], 0.005, `föy V_R(${h})`);
    near(LVL.Cof(v), LVL.C(h), 0.01, `C(${h})`);
    assert.ok(Math.abs(LVL.hOf(LVL.Cof(v)) - h) < 0.01, `h(${h})`);
  });
});

test('Ferrit bobin: |Z| = V_L/I ve L = √(|Z|² − R_w²)/ω tasarım değerini verir', () => {
  const x = setup(nm(6));
  x.run(0.4);
  const vl = x.read('V_L (RMS)');
  const vs = x.read('V_şönt (RMS)');
  const Z = vl / (vs / COIL.Rsh);
  const L = Math.sqrt(Z * Z - COIL.Rwr ** 2) / (2 * Math.PI * COIL.f);
  log('coil', vl, vs, Z, L);
  near(vl, COIL.VL, 0.01, 'V_L');
  near(vs, COIL.Vsh, 0.01, 'V_şönt');
  near(Z, COIL.Z, 0.02, '|Z|');
  near(L, COIL.L, 0.02, 'L');
  near(vl, S.coil.vl, 0.005, 'föy V_L');
  near(Z, S.coil.z, 0.005, 'föy |Z|');
  near(L * 1000, S.coil.L, 0.005, 'föy L');
});

test('Akım trafosu: V_b = I₁·R_b/N, R_b ve I₁ ile orantılı', () => {
  const x = setup(nm(7));
  x.run(0.5);
  const ip = x.read('I_p (1 mV = 10 mA)') / CT.Rsh;
  const v33 = x.read('V_b (RMS)');
  x.set(x.lab('R_b (yük direnci)'), { resistance: 100 });
  x.run(0.3);
  const v100 = x.read('V_b (RMS)');
  x.set(x.lab('R_yük'), { resistance: 8 });
  x.run(0.3);
  const ip8 = x.read('I_p (1 mV = 10 mA)') / CT.Rsh;
  const v8 = x.read('V_b (RMS)');
  log('ct', ip, v33, v100, ip8, v8);
  near(ip, CT.Ip(), 0.01, 'I₁');
  near(v33, CT.Vb(33), 0.01, 'V_b 33');
  near(v100, CT.Vb(100), 0.01, 'V_b 100');
  near(ip8, CT.Ip(8), 0.01, 'I₁ 8 Ω');
  near(v8, CT.Vb(100, 8), 0.01, 'V_b 8 Ω');
  near(ip / (v33 / 33), CT.N, 0.01, 'sarım oranı');
  near(ip, S.ct.ip, 0.005, 'föy I₁');
  near(v33 * 1000, S.ct.vb33, 0.005, 'föy V_b33');
  near(v100 * 1000, S.ct.vb100, 0.005, 'föy V_b100');
  near(ip8, S.ct.ip8, 0.005, 'föy I₁ 8');
  near(v8 * 1000, S.ct.vb8, 0.005, 'föy V_b8');
});

test('ACS712: sıfırda 0 A, bir ve iki elektromıknatısta 0,3 / 0,6 A ± 1 LSB', () => {
  const x = setup(nm(8));
  const last = () => {
    const m = x.serial().at(-1).match(/ham=([\d.]+) I=(-?[\d.]+) A/);
    assert.ok(m, x.serial().at(-1));
    return { n: +m[1], I: +m[2] };
  };
  x.run(1.5);
  const z = last();
  assert.ok(Math.abs(z.I) < 0.001, 'sıfır');
  assert.equal(z.n, S.hal.zero);
  x.set(x.lab('EM1 şalteri'), { closed: true });
  x.run(0.8);
  const a = last();
  const va = x.read('V_OUT');
  x.set(x.lab('EM2 şalteri'), { closed: true });
  x.run(0.8);
  const b = last();
  const vb = x.read('V_OUT');
  log('hal', z, a, va, b, vb);
  assert.ok(Math.abs(a.I - HAL.I(1)) <= HAL.lsb, `I₁ ${a.I}`);
  assert.ok(Math.abs(b.I - HAL.I(2)) <= HAL.lsb, `I₂ ${b.I}`);
  near(va - 2.5, HAL.out(HAL.I(1)) - 2.5, 0.1, 'OUT − VCC/2 (1)');
  near(vb - 2.5, HAL.out(HAL.I(2)) - 2.5, 0.07, 'OUT − VCC/2 (2)');
  assert.equal(a.n, S.hal.n1);
  assert.equal(b.n, S.hal.n2);
  near(a.I, S.hal.i1, 0.005, 'föy I₁');
  near(b.I, S.hal.i2, 0.005, 'föy I₂');
  near(va, S.hal.v1, 0.001, 'föy V_OUT1');
  near(vb, S.hal.v2, 0.001, 'föy V_OUT2');
  assert.ok(x.rep('EM1 (40 Ω)').I > 0.29, 'elektromıknatıs çalışıyor');
});

test('Kapasitif besleme: LED akımı 4fC(V_p − V_dc′), kondansatör akımı (RMS) iletim açısıyla', () => {
  const x = setup(nm(9));
  x.run(2);
  let s = 0;
  const n = 60;
  for (let k = 0; k < n; k++) {
    x.run(1 / 60);
    s += x.read('I_LED');
  }
  const idc = s / n;
  const vdc = x.read('V_dc');
  const ic = x.read('V_Rs (RMS, 1 mV = 10 µA)') / CAPD.Rs;
  log('capd', idc, vdc, ic);
  near(idc, CAPD.Idc(vdc + 2 * CAPD.VD), 0.03, 'I_dc (ölçülen V_dc ile)');
  near(idc, CAPD.IdcTh, 0.03, 'I_dc (tasarım)');
  near(vdc, CAPD.VdcTh, 0.03, 'V_dc');
  near(ic, CAPD.Irms(vdc + 2 * CAPD.VD), 0.03, 'I_C RMS');
  near(idc * 1000, S.capd.idc, 0.01, 'föy I_dc');
  near(vdc, S.capd.vdc, 0.01, 'föy V_dc');
  near(ic * 1000, S.capd.ic, 0.01, 'föy I_C');
  assert.ok(x.c.components.filter((k) => k.type === 'led').every((k) => x.sim.result.comp.get(k.id).I > 0.01), 'LED’ler yanıyor');
});

// ------------------------------------------------------------------ l25

test('Empedans uydurma: P(n) kuramla, en büyük güç n_opt yakınında, trafosuzdan iki kat', () => {
  const x = setup(nm(10));
  const P = {};
  for (const n of [1, 0.5, 0.4, 0.1]) {
    x.set(x.find('transformer'), { ratio: n });
    x.run(0.25);
    P[n] = x.read('V_hoparlör (RMS)') ** 2 / IMP.RL;
    near(P[n], IMP.P(n), 0.01, `P(${n})`);
  }
  log('imp', P);
  assert.ok(P[0.4] > P[0.5] && P[0.5] > P[1] && P[0.5] > P[0.1], 'tepe n_opt yakınında');
  assert.ok(P[0.5] > 1.9 * IMP.Pdirect, 'trafo gücü artırır');
  near(P[1] * 1000, S.imp.p1, 0.01, 'föy P1');
  near(P[0.5] * 1000, S.imp.p05, 0.01, 'föy P0,5');
  near(P[0.4] * 1000, S.imp.p04, 0.01, 'föy P0,4');
  near(P[0.1] * 1000, S.imp.p01, 0.01, 'föy P0,1');
});

test('Dinamik fren: kalıcı E, fren anında I = −E/(R_a + R_fren), E üstel azalır; serbest durma çok yavaş', () => {
  const x = setup(nm(11));
  x.run(20);
  const e0 = x.read('E (zıt EMK)');
  near(e0, BRK.E0, 0.005, 'E₀');
  near(x.rep('I_a').I, BRK.I0, 0.01, 'I₀');
  x.set(x.lab('Sür / Fren'), { toB: true });
  x.run(1 / 60);
  const ib = x.rep('I_a').I;
  x.run(2 - 1 / 60);
  const e2 = x.read('E (zıt EMK)');
  x.run(3);
  const e5 = x.read('E (zıt EMK)');
  const y = setup(nm(11));
  y.run(20);
  y.set(y.lab('Fren direnci bağlı'), { closed: false });
  y.set(y.lab('Sür / Fren'), { toB: true });
  y.run(5);
  const c5 = y.read('E (zıt EMK)');
  log('brk', e0, ib, e2, e5, c5);
  near(ib, BRK.Ib0, 0.02, 'ilk fren akımı');
  near(e2, BRK.E(2, BRK.tauBrake), 0.02, 'E(2 s)');
  near(e5, BRK.E(5, BRK.tauBrake), 0.03, 'E(5 s)');
  near(c5, BRK.E(5, BRK.tauCoast), 0.01, 'serbest E(5 s)');
  near(Math.log(e2 / e5) / 3, 1 / BRK.tauBrake, 0.03, '1/τ_fren');
  assert.ok(c5 > 2.5 * e5, 'fren serbest durmadan çok hızlı');
  near(e0, S.brk.e0, 0.002, 'föy E₀');
  near(ib, S.brk.ib, 0.005, 'föy I_fren');
  near(e2, S.brk.e2, 0.005, 'föy E2');
  near(e5, S.brk.e5, 0.005, 'föy E5');
  near(c5, S.brk.c5, 0.005, 'föy serbest');
});

test('Hız denetimi: aynı başlangıç hızında reostatik yöntem yükte çok, gerilimle yöntem az yavaşlar', () => {
  const x = setup(nm(12));
  const E = () => x.read('E (hız: ω = E/K)');
  x.run(1.5);
  const al = E();
  x.set(x.lab('Ağır yük'), { closed: true });
  x.run(1.5);
  const ah = E();
  x.set(x.lab('R_seri baypas'), { closed: true });
  x.set(x.find('dcsupply'), { voltage: SPD.VB });
  x.run(1.5);
  const bh = E();
  x.set(x.lab('Ağır yük'), { closed: false });
  x.run(1.5);
  const bl = E();
  log('spd', al, ah, bl, bh);
  near(al, SPD.A.light, 0.005, 'A hafif');
  near(ah, SPD.A.heavy, 0.005, 'A ağır');
  near(bl, SPD.B.light, 0.005, 'B hafif');
  near(bh, SPD.B.heavy, 0.005, 'B ağır');
  near(al, bl, 0.005, 'aynı başlangıç hızı');
  assert.ok((al - ah) / al > 3 * ((bl - bh) / bl), 'reostatik daha yumuşak');
  near(al, S.spd.al, 0.005, 'föy A hafif');
  near(ah, S.spd.ah, 0.005, 'föy A ağır');
  near(bl, S.spd.bl, 0.005, 'föy B hafif');
  near(bh, S.spd.bh, 0.005, 'föy B ağır');
});

test('PWM motor: ortalama akım D ile doğrusal, dalgalanma D(1 − D) ile; kesimde akım diyottan döner', () => {
  const x = setup(nm(13));
  const at = (D) => {
    x.set(x.find('funcgen'), { duty: (1 - D) * 100 });
    x.run(0.3);
    const v = x.win(2, 0.005).map((p) => p[2]);
    return { lo: Math.min(...v), hi: Math.max(...v), avg: v.reduce((a, b) => a + b, 0) / v.length };
  };
  const m50 = at(0.5);
  const d = x.win(1, 0.002).map((p) => p[1]);
  const m25 = at(0.25);
  const m75 = at(0.75);
  log('pwm', m50, m25, m75, Math.min(...d));
  near(m50.avg, PWM.d50.avg, 0.02, 'I_ort 0,5');
  near(m25.avg, PWM.d25.avg, 0.04, 'I_ort 0,25');
  near(m75.avg, PWM.d75.avg, 0.02, 'I_ort 0,75');
  near(m50.lo, PWM.d50.imin, 0.02, 'i_min');
  near(m50.hi, PWM.d50.imax, 0.02, 'i_max');
  near(m50.hi - m50.lo, PWM.d50.dI, 0.08, 'ΔI 0,5');
  near(m25.hi - m25.lo, PWM.d25.dI, 0.08, 'ΔI 0,25');
  assert.ok(m50.hi - m50.lo > m25.hi - m25.lo && m50.hi - m50.lo > m75.hi - m75.lo, 'ΔI en büyük D = 0,5’te');
  assert.ok(m50.lo > 0.5, 'akım sürekli');
  assert.ok(Math.min(...d) < -0.2 && Math.min(...d) > -0.8, 'kesimde drain ≈ −V_D');
  near(m50.lo, S.pwm.min50, 0.01, 'föy i_min');
  near(m50.hi, S.pwm.max50, 0.01, 'föy i_max');
  near(m50.avg, S.pwm.avg50, 0.01, 'föy I_ort 0,5');
  near(m25.avg, S.pwm.avg25, 0.01, 'föy I_ort 0,25');
  near(m75.avg, S.pwm.avg75, 0.01, 'föy I_ort 0,75');
  near((m25.hi - m25.lo) * 1000, S.pwm.dI25, 0.03, 'föy ΔI 0,25');
  near((m75.hi - m75.lo) * 1000, S.pwm.dI75, 0.03, 'föy ΔI 0,75');
});

test('BLDC KV: üç gaz kademesinde devir ve akım kuramla, KV = n/(V_m − I·R_m) ≈ 920', () => {
  const x = setup(nm(14));
  const mot = x.find('bldc');
  const esc = x.find('esc');
  for (const k of [0, 1, 2]) {
    x.run(k ? 3 : 4);
    const r = x.sim.result.comp.get(mot.id);
    const e = x.sim.result.comp.get(esc.id);
    assert.equal(e.us, KV.us[k], 'gaz kademesi');
    const Vm = e.throttle * e.V * 0.985;
    const kv = r.rpm / (Vm - r.I * KV.m.rm);
    log('kv', k, r.rpm, r.I, e.V, kv);
    near(r.rpm, KV.pts[k].rpm, 0.01, `n(${KV.us[k]})`);
    near(r.I, KV.pts[k].I, 0.01, `I(${KV.us[k]})`);
    near(kv, KV.m.kv, 0.01, `KV(${KV.us[k]})`);
    near(r.rpm, S.kv.rpm[k], 0.005, `föy n(${KV.us[k]})`);
    near(r.I, S.kv.I[k], 0.005, `föy I(${KV.us[k]})`);
  }
  assert.ok(x.serial().includes('gaz_us=1700'), 'seri çıktı');
});
