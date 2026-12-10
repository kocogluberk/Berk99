// Üniversite (A) — analog elektronik ve devre teorisi deneyleri: her proje hatasız çalışır, kuramsal büyüklük
// ölçülür ve doğrulanır; META'daki föyün "Simülasyon" sütunu bu testte ölçülen değerlerle tutarlıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNI_A_PROJECTS, UNI_A_META, UNI_A_SIM as S, CE, INA, SK, RLX, RLC, INT } from '../src/presets-uni-a.js';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';

const GROUP = 'Üniversite: analog elektronik ve devre teorisi';

function setup(name) {
  const p = UNI_A_PROJECTS.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const find = (type) => c.components.find((x) => x.type === type);
  const lab = (l) => {
    const x = c.components.find((q) => q.label === l);
    assert.ok(x, `${name}: ${l} etiketli parça`);
    return x;
  };
  const read = (l) => sim.result.comp.get(lab(l).id).reading.value;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  /** Osiloskop kanalının son 10 bölmelik penceresi: en küçük, en büyük, tepe-tepe, ortalama, örnekler */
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
  return { c, sim, run, find, lab, read, set, scope, gain };
}

/** Göreli yakınlık */
const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);
/** Ölçülen değer föydeki "Simülasyon" değerine (yuvarlama payıyla) uyuyor mu */
const sim = (a, key, tol = 0.03) => near(a, S[key], tol, `föy (${key})`);

test('üniversite A: 6 proje, doğru grupta, adlar benzersiz, föyler eksiksiz', () => {
  assert.equal(UNI_A_PROJECTS.length, 6);
  const mine = UNI_A_PROJECTS.map((p) => p.name);
  assert.equal(new Set(mine).size, mine.length, 'adlar kendi içinde benzersiz');
  const others = new Set(PROJECTS.filter((p) => p.group !== GROUP).map((p) => p.name));
  for (const n of mine) assert.ok(!others.has(n), `${n}: başka bir projeyle aynı ad`);
  for (const p of UNI_A_PROJECTS) {
    assert.equal(p.group, GROUP);
    const m = UNI_A_META[p.name];
    assert.ok(m, `${p.name} META`);
    assert.equal(m.lvl, 3);
    assert.ok(m.desc.length > 40 && /\d/.test(m.desc), `${p.name} açıklama`);
    assert.match(m.lesson, /^l\d+-/);
    const r = m.report;
    assert.ok(r.aim.length > 30, `${p.name} amaç`);
    assert.ok(r.theory.length >= 3 && r.theory.length <= 6, `${p.name} kuram`);
    assert.ok(r.design.length >= 3 && r.design.length <= 8 && r.design.every((row) => row.length === 3 && row.every((s) => s.length)), `${p.name} tasarım`);
    assert.ok(r.procedure.length >= 5 && r.procedure.length <= 8, `${p.name} yöntem`);
    assert.ok(r.expected.length >= 2 && r.expected.every((row) => row.length === 3), `${p.name} beklenen`);
    assert.ok(r.questions.length >= 4 && r.questions.length <= 6, `${p.name} sorular`);
    // ondalık nokta değil virgül (sayılar içinde)
    const all = JSON.stringify([r.theory, r.design, r.expected, m.desc]);
    assert.ok(!/\d\.\d/.test(all), `${p.name}: ondalık virgül kullanılmalı`);
  }
});

test('üniversite A: hepsi 1 sn hatasız, yanmadan ve kısa devresiz çalışır', () => {
  for (const p of UNI_A_PROJECTS) {
    const x = setup(p.name);
    x.run(1);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.type} yandı`);
    const bad = (r.warnings || []).filter((w) => /çözülemedi|Kısa devre|zarar|aşırı|besleme/.test(w));
    assert.deepEqual(bad, [], p.name);
    for (const k of x.c.components) {
      assert.ok(Math.abs(k.pos.x) <= 16 && Math.abs(k.pos.z) <= 10, `${p.name}: ${k.label} masada`);
      for (const o of x.c.components) if (o !== k) assert.ok(Math.hypot(k.pos.x - o.pos.x, k.pos.z - o.pos.z) >= 3, `${p.name}: ${k.label} ↔ ${o.label} çok yakın`);
    }
  }
});

test('ortak emetör: DC çalışma noktası, baypaslı ve baypassız kazanç', () => {
  const x = setup('Ortak emetörlü BJT yükselteç (BC547)');
  x.set(x.find('funcgen'), { amplitude: 0 });
  x.run(1);
  const ic = x.read('I_C');
  const vce = x.read('V_CE');
  near(ic, CE.Ic, 0.03, 'I_C');
  near(vce, CE.Vce, 0.03, 'V_CE');
  sim(ic * 1000, 'ceIc');
  sim(vce, 'ceVce');
  x.set(x.find('funcgen'), { amplitude: CE.vin });
  x.run(0.6);
  const av = x.gain();
  near(av, CE.Av, 0.15, 'baypaslı |A_v|');
  sim(av, 'ceAv', 0.05);
  // evirici: girişin tepesinde çıkış dipte (çapraz ilinti negatif)
  const pts = x.scope(1).pts;
  const corr = pts.reduce((a, b) => a + b[1] * b[2], 0);
  assert.ok(corr < 0, 'faz 180°');
  x.set(x.lab('Baypas'), { closed: false });
  x.run(0.6);
  const av0 = x.gain();
  near(av0, CE.Av0, 0.1, 'baypassız |A_v|');
  sim(av0, 'ceAv0');
});

test('enstrümantasyon yükselteci: dengede sıfır, ortak mod bastırılır, fark kazancı 1 + 2R/R_G', () => {
  const x = setup('Enstrümantasyon yükselteci ve NTC köprüsü');
  x.run(0.3);
  assert.ok(Math.abs(x.read('V_çıkış')) < 0.005, `dengede çıkış ${x.read('V_çıkış')}`);
  // ortak mod: köprü beslemesini iki katına çıkar (V_cm 2,5 → 5 V), denge bozulmaz → çıkış ≈ 0
  x.set(x.lab('V_köprü'), { voltage: 2 * INA.Vs });
  x.run(0.2);
  const vcm = x.read('V_çıkış');
  assert.ok(Math.abs(vcm) < 0.005, `ortak modda çıkış ${vcm}`);
  x.set(x.lab('V_köprü'), { voltage: INA.Vs });
  x.set(x.lab('R_x (NTC)'), { temperature: INA.T1 });
  x.run(0.3);
  const vd = x.read('V_d');
  const vo = x.read('V_çıkış');
  near(vd, INA.Vd1, 0.02, 'V_d');
  near(vo / vd, INA.G, 0.05, 'fark kazancı');
  sim(vd * 1000, 'inaVd');
  sim(vo, 'inaVo');
  sim(vo / vd, 'inaG');
});

test('Sallen–Key: geçiş bandında 1, f_c’de −3 dB, 2·f_c’de Butterworth söndürmesi', () => {
  const x = setup('Sallen–Key Butterworth alçak geçiren süzgeç');
  const at = (f) => {
    x.set(x.find('funcgen'), { freq: f });
    x.set(x.find('scope'), { timeDiv: f < 300 ? 0.002 : 0.0005 });
    x.run(0.25);
    return x.gain();
  };
  const g100 = at(100);
  near(g100, 1, 0.03, '100 Hz');
  const gc = at(SK.fc);
  near(gc, Math.SQRT1_2, 0.05, 'f_c');
  near(gc, SK.H(SK.fc), 0.05, 'f_c kuram');
  const g2 = at(2 * SK.fc);
  near(g2, SK.H(2 * SK.fc), 0.1, '2·f_c');
  const g4 = at(4 * SK.fc);
  near(g4, SK.H(4 * SK.fc), 0.15, '4·f_c');
  // ikinci derece: bir oktavda ≈ −12 dB (kazanç ≈ 1/4)
  near(g4 / g2, 0.25, 0.15, 'oktav başına −12 dB');
  sim(g100, 'skG100');
  sim(gc, 'skGc');
  sim(g2, 'skG2');
  sim(g4, 'skG4', 0.05);
});

test('gevşemeli osilatör: f = 1/(2RC·ln((1+β)/(1−β))), kondansatör ±β·V_sat arasında', () => {
  const x = setup('Op-amp gevşemeli osilatör (Schmitt + RC)');
  x.run(1.5);
  const out = x.scope(1);
  const ups = [];
  for (let i = 1; i < out.pts.length; i++) if (out.pts[i - 1][1] < 0 && out.pts[i][1] >= 0) ups.push(out.pts[i][0]);
  assert.ok(ups.length >= 3, 'en az üç periyot');
  const f = (ups.length - 1) / (ups[ups.length - 1] - ups[0]);
  near(f, RLX.f, 0.05, 'frekans');
  const cap = x.scope(2);
  near(cap.pp, 2 * RLX.vth, 0.05, 'kondansatör tepe-tepe');
  near(out.pp, 2 * RLX.Vsat, 0.03, 'kare dalga tepe-tepe');
  sim(f, 'rlxF');
  sim(cap.pp, 'rlxCap');
  sim(out.pp, 'rlxOut');
});

test('seri RLC: rezonansta akım en büyük, yarı güç noktaları ve V_C = Q·E', () => {
  const x = setup('Seri RLC rezonans: Q ve bant genişliği');
  const at = (f) => {
    x.set(x.find('funcgen'), { freq: f });
    x.run(0.3);
    return { vr: x.read('V_R (RMS)'), vc: x.read('V_C (RMS)') };
  };
  const lo = at(0.85 * RLC.f0).vr;
  const p0 = at(RLC.f0);
  const hi = at(1.15 * RLC.f0).vr;
  assert.ok(p0.vr > lo && p0.vr > hi, 'tepe f₀’da');
  near(p0.vr, RLC.vr(RLC.f0), 0.05, 'V_R(f₀)');
  near(p0.vc, RLC.vc0, 0.08, 'V_C(f₀) = Q·E');
  const v1 = at(RLC.f1).vr;
  const v2 = at(RLC.f2).vr;
  near(v1 / p0.vr, Math.SQRT1_2, 0.07, 'f₁ yarı güç');
  near(v2 / p0.vr, Math.SQRT1_2, 0.07, 'f₂ yarı güç');
  sim(p0.vr, 'rlcVr');
  sim(p0.vc, 'rlcVc');
  sim(v1, 'rlcV1');
  sim(v2, 'rlcV2');
});

test('integratör: kare dalgadan üçgen, Δv = V·(T/2)/RC, frekansla ters orantılı', () => {
  const x = setup('Op-amp integratör: kareden üçgen dalga');
  x.run(0.8);
  const a = x.scope(2);
  near(a.pp, INT.pp, 0.08, 'üçgen tepe-tepe (200 Hz)');
  assert.ok(Math.abs(a.avg) < 0.1, `DC kayma ${a.avg}`);
  // eğim: girişin pozitif yarısında çıkış −V/RC ile iner
  const pts = a.pts;
  const i = pts.findIndex((p, k) => k > 2 && p[1] > 0 && pts[k - 1][1] > 0 && pts[k - 2][1] < 0);
  const slope = (pts[i + 6][2] - pts[i + 2][2]) / (pts[i + 6][0] - pts[i + 2][0]);
  near(-slope, INT.slope, 0.05, 'eğim');
  x.set(x.find('funcgen'), { freq: 2 * INT.f });
  x.run(0.4);
  const b = x.scope(2);
  near(b.pp, INT.pp / 2, 0.08, 'üçgen tepe-tepe (400 Hz)');
  sim(a.pp, 'intPp');
  sim(-slope / 1000, 'intSlope');
  sim(b.pp, 'intPp2');
});
