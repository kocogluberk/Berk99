// p7f — projesi olmayan 30–32. seviye derslerine (sayısal yöntemler, zamanlayıcı/UART, haberleşme) birer föylü
// üniversite projesi. Her proje kurulur, 2 s hatasız çalışır ve kuramsal büyüklüğü ölçülerek doğrulanır; föydeki
// "Simülasyon" sütunu (P7F_SIM) ölçümle tutarlıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as MINE, META, UNI_META, EN, P7F_SIM as S, KOK, WB, QC, LAD, FIT, SCH, UART, AMC, CH, PWMT, FSK, BER } from '../src/presets-p7f.js';
import { PROJECTS, META as ALL_META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const LOG = !!process.env.P7F_LOG;
const log = (...a) => LOG && console.log(...a);

const GROUPS = ['Üniversite: analog elektronik ve devre teorisi', 'Üniversite: sayısal ve gömülü sistemler'];
const LESSON_IDS = ['l30-kok', 'l30-gauss', 'l30-integral', 'l30-euler', 'l30-egri', 'l31-zamanlayici', 'l31-uart', 'l32-am', 'l32-kanal', 'l32-pwm', 'l32-fsk', 'l32-gurultu'];

function setup(name, edit) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  if (edit) edit(c);
  const sim = new Simulation(c);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const lab = (l) => {
    const x = c.components.find((q) => q.label === l);
    assert.ok(x, `${name}: ${l} etiketli parça`);
    return x;
  };
  const find = (type) => c.components.find((x) => x.type === type);
  const read = (l) => sim.result.comp.get(lab(l).id).reading.value;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const serial = (k = c.components[0]) => sim.states.get(k.id)?.serial || [];
  /** Seri çıktının regex'e uyan son satırındaki sayılar */
  const nums = (re, k) => {
    const l = serial(k).filter((q) => re.test(q)).at(-1);
    assert.ok(l, `${name}: ${re} satırı yok — ${serial(k).slice(-3).join(' | ')}`);
    return [...l.matchAll(/(?<![A-Za-z_])-?\d+(?:\.\d+)?/g)].map((m) => parseFloat(m[0]));
  };
  /** Osiloskobun son T saniyesindeki kanal örnekleri */
  const win = (ch, T, label) => {
    const sc = c.components.find((k) => k.type === 'scope' && (!label || k.label === label));
    const buf = sim.states.get(sc.id).buf;
    const t1 = buf[buf.length - 1][0];
    const pts = buf.filter((b) => b[0] >= t1 - T && b[ch] != null);
    const v = pts.map((b) => b[ch]);
    return { lo: Math.min(...v), hi: Math.max(...v), pts };
  };
  return { c, sim, run, lab, find, read, set, serial, nums, win };
}

const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);
const close = (a, b, d, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= d, `${m}: ${a} ≉ ${b} (±${d})`);

/** Mantık analizörü kanalının yükselen kenar anları */
function rises(x, ch) {
  const la = x.find('logic8');
  return x.sim.states
    .get(la.id)
    .ev.filter((e) => e[1] === ch && e[2] === 1)
    .map((e) => e[0]);
}

test('p7f: projesiz on iki derse birer föylü üniversite projesi, adlar benzersiz, föy/ders/EN eksiksiz', () => {
  assert.equal(MINE.length, 12);
  assert.deepEqual(Object.keys(META), []);
  assert.deepEqual(MINE.map((p) => UNI_META[p.name].lesson).sort(), [...LESSON_IDS].sort());
  const others = new Set(PROJECTS.filter((p) => !MINE.includes(p)).map((p) => p.name));
  for (const p of MINE) {
    assert.ok(GROUPS.includes(p.group), p.group);
    assert.ok(!others.has(p.name), `${p.name}: başka bir projeyle aynı ad`);
    assert.ok(PROJECTS.some((q) => q.name === p.name), `${p.name} projects.js’te`);
    assert.equal(ALL_META[p.name]?.lvl, 4, `${p.name}: üniversite düzeyi`);
    const m = UNI_META[p.name];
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
    assert.ok(!/NaN|undefined|Infinity/.test(all + JSON.stringify(r)), `${p.name}: hesaplanmamış değer`);
  }
});

/** 2 s'lik genel koşunun sonuçları: yavaş (kHz kaynaklı) projelerde özel testler aynı simülasyonu sürdürür */
const ran = new Map();
const after2s = (name) => {
  const x = ran.get(name);
  assert.ok(x, `${name}: genel koşu`);
  return x;
};

test('p7f: hepsi 2 sn hatasız, yanmadan, masada ve aralıklı çalışır', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) {
      if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, `${p.name}: ${x.sim.states.get(k.id)?.error?.message}`);
      assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.label || k.type} yandı`);
    }
    assert.deepEqual(r.warnings || [], [], p.name);
    for (const k of x.c.components) {
      assert.ok(Math.abs(k.pos.x) <= 16 && Math.abs(k.pos.z) <= 10, `${p.name}: ${k.label} masada`);
      for (const o of x.c.components) if (o !== k) assert.ok(Math.hypot(k.pos.x - o.pos.x, k.pos.z - o.pos.z) >= 3, `${p.name}: ${k.label} ↔ ${o.label} çok yakın`);
    }
    ran.set(p.name, x);
  }
});

// ------------------------------------------------------------------ sayısal yöntemler

test('kök bulma: Newton 4, ikiye bölme 14 adımda aynı köke; ampermetre ve voltmetre doğrular', () => {
  const x = after2s('Newton–Raphson ile diyot–LED zincirinin akımı');
  const [iN, kN] = x.nums(/^Newton: I = /);
  const [iB, kB] = x.nums(/^Ikiye bolme: I = /);
  const [iM, vdM, vlM] = x.nums(/^Olcum: I = /);
  const I = x.read('I') * 1000;
  const vled = x.read('V_LED');
  const vd = x.sim.result.comp.get(x.lab('D1 (1N4148)').id).V;
  log('kok', { iN, kN, iB, kB, iM, vdM, vlM, I, vled, vd });
  near(iN, KOK.I * 1000, 0.001, 'Newton I');
  near(iB, KOK.I * 1000, 0.001, 'ikiye bölme I');
  assert.equal(kN, KOK.kN, 'Newton adımı');
  assert.equal(kB, KOK.kB, 'ikiye bölme adımı');
  assert.ok(kN < kB / 3, 'Newton çok daha hızlı');
  near(I, KOK.I * 1000, 0.003, 'ampermetre');
  near(vled, KOK.V2, 0.003, 'V_LED');
  near(vd, KOK.V1, 0.005, 'V_D');
  near(iM, I, 0.01, 'ADC akımı');
  close(vlM, vled, 0.006, 'ADC V_LED');
  near(I, S.kok.I, 0.002, 'föy I');
  near(vd, S.kok.vd, 0.003, 'föy V_D');
  near(vled, S.kok.vled, 0.002, 'föy V_LED');
  assert.equal(S.kok.kN, kN);
  assert.equal(S.kok.kB, kB);
});

test('Gauss eleme: düğüm gerilimleri ADC ve ampermetreyle tutar; R2 = 2,2 kΩ’da köprü dengelenir', () => {
  const x = after2s('Gauss eleme ile dengesiz Wheatstone köprüsü');
  const [va, vb, vc, ig] = x.nums(/^Gauss: VA = /);
  const [ma, mb, mc] = x.nums(/^Olcum: VA = /);
  const igA = x.read('Ig') * 1e6;
  log('wb', { va, vb, vc, ig, ma, mb, mc, igA });
  [va, vb, vc].forEach((v, i) => near(v, WB.v[i], 0.001, `V${i}`));
  [ma, mb, mc].forEach((v, i) => close(v, WB.v[i], 0.006, `ADC V${i}`));
  near(ig, WB.Ig * 1e6, 0.01, 'Gauss I_g');
  near(igA, WB.Ig * 1e6, 0.005, 'ampermetre I_g');
  near(va, S.wb.va, 0.002, 'föy V_A');
  near(vb, S.wb.vb, 0.002, 'föy V_B');
  near(vc, S.wb.vc, 0.002, 'föy V_C');
  near(igA, S.wb.ig, 0.005, 'föy I_g');
  x.set(x.lab('R2'), { resistance: WB.R2bal });
  x.run(0.1);
  const ig0 = x.read('Ig') * 1e6;
  log('wb denge', ig0);
  close(ig0, 0, 0.5, 'denge I_g');
  close(ig0, S.wb.igBal, 0.5, 'föy denge');
});

test('coulomb sayacı: yamuk ve Simpson Q’su C·v_C ve kapalı çözümle %1 içinde', () => {
  const x = setup('Sayısal integralle coulomb sayacı (yamuk ve Simpson)');
  x.run(1.6);
  const [trap, simp, cv] = x.nums(/^Yamuk: Q = /);
  log('qc', { trap, simp, cv });
  near(trap, QC.Q * 1e6, 0.01, 'yamuk');
  near(simp, QC.Q * 1e6, 0.01, 'Simpson');
  near(cv, QC.Q * 1e6, 0.01, 'C·v_C');
  assert.ok(Math.abs(simp - cv) <= Math.abs(trap - cv), 'Simpson daha yakın');
  near(trap, S.qc.trap, 0.002, 'föy yamuk');
  near(simp, S.qc.simp, 0.002, 'föy Simpson');
  near(cv, S.qc.cv, 0.002, 'föy C·v_C');
});

test('RC merdiveni: Euler ve RK4 programda doğru, ölçülen v1/v2 kapalı çözümle %1 içinde', () => {
  const x = setup('RK4 ile iki katlı RC merdiveninin basamak cevabı');
  x.run(2.4);
  const eu = x.nums(/^Euler: /);
  const rk = x.nums(/^RK4: /);
  const [v1, v2] = x.nums(/^Olcum: /);
  log('lad', { eu, rk, v1, v2 });
  close(eu[0], LAD.eu[0], 0.002, 'Euler v1');
  close(eu[1], LAD.eu[1], 0.002, 'Euler v2');
  close(rk[1], LAD.rk[1], 0.002, 'RK4 v2');
  assert.ok(Math.abs(rk[1] - LAD.ex[1]) < Math.abs(eu[1] - LAD.ex[1]) / 10, 'RK4 Euler’den çok daha doğru');
  near(v1, LAD.ex[0], 0.01, 'ölçülen v1');
  near(v2, LAD.ex[1], 0.01, 'ölçülen v2');
  near(v1, S.lad.v1, 0.002, 'föy v1');
  near(v2, S.lad.v2, 0.002, 'föy v2');
  close(eu[1], S.lad.eu, 0.001, 'föy Euler');
  close(rk[1], S.lad.rk, 0.001, 'föy RK4');
});

test('LED eğri uydurma: n ≈ 2, V_F(20 mA) ≈ 1,9 V; nicelenmiş veriden beklenen değerler', () => {
  const x = after2s('En küçük karelerle LED diyot modeli: n ve I_s');
  const [n, Is, , vf] = x.nums(/^Uydurma: n = /);
  const [, i470] = x.nums(/^R = 470 ohm/);
  log('fit', { n, Is, vf, i470 });
  near(n, FIT.q.n, 0.003, 'n (nicelenmiş)');
  near(n, FIT.n, 0.05, 'n (model)');
  near(vf, FIT.vf20, 0.01, 'V_F(20 mA)');
  near(Is, FIT.q.Is * 1e18, 0.02, 'I_s (nicelenmiş)');
  near(i470, FIT.pts[0].I * 1000, 0.01, 'I(470 Ω)');
  near(n, S.fit.n, 0.002, 'föy n');
  near(Is, S.fit.Is, 0.01, 'föy I_s');
  near(vf, S.fit.vf20, 0.002, 'föy V_F');
  near(i470, S.fit.i470, 0.003, 'föy I(470 Ω)');
});

// ------------------------------------------------------------------ zamanlayıcı ve UART

test('üç görevli zaman tabanı: periyotlar kesin, seğirme ≤ 40 µs, 50 periyot = 1 s', () => {
  const x = setup('Tek zaman tabanıyla üç frekanslı kaymasız üreteç');
  x.run(3.2);
  const T = [];
  let jit = 0;
  SCH.f.forEach((f, ch) => {
    const up = rises(x, ch).slice(-11);
    assert.ok(up.length === 11, `kanal ${ch}`);
    const avg = ((up[10] - up[0]) / 10) * 1e6;
    T.push(avg);
    near(avg, 1e6 / f, 0.001, `T(${f} Hz)`);
    for (let i = 1; i < up.length; i++) jit = Math.max(jit, Math.abs((up[i] - up[i - 1]) * 1e6 - 1e6 / f));
  });
  const s50 = x.nums(/^50 periyot/).at(-1);
  log('sch', { T, jit, s50 });
  assert.ok(jit <= 40, `seğirme ${jit}`);
  close(s50, 1e6, 50, '50 periyot');
  T.forEach((t, i) => near(t, S.sch.T[i], 0.001, `föy T${i}`));
  assert.ok(jit <= S.sch.jit + 8, 'föy seğirme');
  close(s50, S.sch.s50, 50, 'föy 50 periyot');
});

test('yazılımsal UART: alıcı MERHABA’yı eşlik hatasız okur, bit süresi 833 µs; %9 hızlı verici hata üretir', () => {
  const x = after2s('İki Arduino arasında yazılımsal UART (8E1, 1200 baud)');
  const rx = x.lab('Alıcı');
  const lines = x.serial(rx).filter((l) => /karakter/.test(l));
  assert.ok(lines.length >= 5, 'satırlar');
  for (const l of lines) assert.equal(l, `${UART.msg}  (${UART.msg.length} karakter, eslik hatasi: 0)`);
  const la = x.find('logic8');
  const ev = x.sim.states.get(la.id).ev.filter((e) => e[1] === 0);
  const d = [];
  for (let i = 1; i < ev.length; i++) if (ev[i][0] - ev[i - 1][0] < 0.95e-3) d.push((ev[i][0] - ev[i - 1][0]) * 1e6);
  d.sort((a, b) => a - b);
  const bit = d[Math.floor(d.length / 2)];
  log('uart', { bit, n: d.length });
  near(bit, UART.Tbit, 0.01, 'bit süresi');
  near(bit, S.uart.bit, 0.005, 'föy bit');
  assert.equal(S.uart.text, UART.msg);
  assert.equal(S.uart.err, 0);
  const y = setup('İki Arduino arasında yazılımsal UART (8E1, 1200 baud)', (c) => {
    c.components[0].props.code = c.components[0].props.code.replace(`BIT_US = ${UART.wait};`, 'BIT_US = 760;');
  });
  y.run(1);
  const out = y.serial(y.lab('Alıcı')).join('');
  assert.ok(/HATA/.test(out) && !out.includes(`${UART.msg}  (`), `hızlı verici: ${out.slice(0, 80)}`);
});

// ------------------------------------------------------------------ haberleşme

test('AM: tank zarfından m ≈ 0,4; dedektör çıkışından Arduino’nun m’si V_D yüzünden büyük', () => {
  const x = after2s('Anahtarlamalı AM modülatör (CD4066) ve zarf dedektörü');
  const w = x.win(1, 0.04);
  // her taşıyıcı periyodunun (0,5 ms) tepesi = zarf
  const peaks = [];
  const t0 = w.pts[0][0];
  for (const p of w.pts) {
    const k = Math.floor((p[0] - t0) * AMC.fc);
    peaks[k] = Math.max(peaks[k] ?? -Infinity, p[1]);
  }
  const env = peaks.filter((v) => Number.isFinite(v)).slice(1, -1);
  const emax = Math.max(...env);
  const emin = Math.min(...env);
  const m = (emax - emin) / (emax + emin);
  const [, , mDet] = x.nums(/^Emax = /);
  log('amc', { emax, emin, m, mDet });
  near(m, AMC.m, 0.06, 'm (tank)');
  near(emax, AMC.k1 * AMC.gain * (AMC.Vo + AMC.Am), 0.08, 'E_max');
  near(emin, AMC.k1 * AMC.gain * (AMC.Vo - AMC.Am), 0.08, 'E_min');
  assert.ok(mDet > m, 'dedektör m’yi büyütür');
  near(mDet, AMC.mDet, 0.08, 'm (dedektör)');
  near(emax, S.amc.emax, 0.02, 'föy E_max');
  near(emin, S.amc.emin, 0.03, 'föy E_min');
  near(m, S.amc.m, 0.03, 'föy m');
  near(mDet, S.amc.mDet, 0.02, 'föy m dedektör');
});

test('LC tank kanal seçimi: istenen kanal ve komşu kanal sızıntısı kuramla tutar, bastırma > 18 dB', () => {
  const x = setup('LC tanklı iki kanallı alıcı ve S-metre');
  const ga = x.lab('İstasyon A (1 kHz)');
  const gb = x.lab('İstasyon B (2 kHz)');
  const amp = () => {
    x.run(0.35);
    const w = x.win(2, 0.01);
    return (w.hi - w.lo) / 2;
  };
  const meas = {};
  for (const ch of ['A', 'B']) {
    x.set(x.lab('Kanal (A/B)'), { toB: ch === 'B' });
    const [own, other] = ch === 'A' ? [ga, gb] : [gb, ga];
    x.set(own, { amplitude: CH.amp });
    x.set(other, { amplitude: 0 });
    const want = amp();
    x.set(own, { amplitude: 0 });
    x.set(other, { amplitude: CH.amp });
    const leak = amp();
    meas[ch] = { want, leak };
    near(want, CH.sel[ch].want, 0.04, `${ch} istenen`);
    near(leak, CH.sel[ch].leak, 0.12, `${ch} sızıntı`);
    assert.ok(20 * Math.log10(want / leak) > 18, `${ch} bastırma`);
  }
  log('ch', meas);
  near(meas.A.want, S.ch.aWant, 0.01, 'föy A');
  near(meas.A.leak, S.ch.aLeak, 0.03, 'föy A sızıntı');
  near(meas.B.want, S.ch.bWant, 0.01, 'föy B');
  near(meas.B.leak, S.ch.bLeak, 0.03, 'föy B sızıntı');
  // iki istasyon açıkken S-metre seçilen kanalı gösterir (dedektör ≈ tepe − V_D)
  x.set(ga, { amplitude: CH.amp });
  x.set(gb, { amplitude: CH.amp });
  x.run(0.5);
  const [lv] = x.nums(/^Seviye: /);
  assert.ok(lv > CH.sel.B.want - 0.4 && lv < CH.sel.B.want + CH.sel.B.leak, `S-metre ${lv}`);
});

test('PWM telemetri: D = (V_m − 0,5)/4; sayısal ve RC demodülasyonu V_m’yi geri verir', () => {
  const x = setup('PWM telemetri: karşılaştırıcıyla modülasyon, Arduino ile demodülasyon');
  const msg = x.lab('Mesaj');
  const D = [];
  const vRC = [];
  for (const v of PWMT.Vm) {
    x.set(msg, { amplitude: 0, offset: v });
    x.run(0.4);
    const [T, d, vs, vr] = x.nums(/^T = /);
    near(T, 1e6 / PWMT.f, 0.002, 'T');
    close(d, PWMT.D(v), 0.004, `D(${v})`);
    close(vs, v, 0.02, `V_m sayısal (${v})`);
    close(vr, v, 0.03, `V_m RC (${v})`);
    D.push(d);
    vRC.push(vr);
  }
  log('pwm', { D, vRC });
  D.forEach((d, i) => close(d, S.pwm.D[i], 0.002, `föy D${i}`));
  vRC.forEach((v, i) => close(v, S.pwm.vRC[i], 0.01, `föy V_RC${i}`));
});

test('FSK modem: mark/space kenar sayıları, saniyede 50 bit geçişi, veriyle çıkış %93’ten çok uyumlu', () => {
  const x = after2s('Bell 202 tonlarıyla FSK modem (periyot ölçen demodülatör)');
  const [g, mk, sp] = x.nums(/^Gecis\/s: /);
  const w = x.win(1, 0.2, 'Veri / Çıkış');
  let same = 0;
  let n = 0;
  for (const p of w.pts) {
    if (p[2] == null) continue;
    n++;
    if (p[1] > 2.5 === p[2] > 2.5) same++;
  }
  const agree = (same / n) * 100;
  log('fsk', { g, mk, sp, agree });
  close(g, FSK.rate, 1, 'geçiş');
  close(mk, FSK.fM / 2, 3, 'mark');
  close(sp, FSK.fS / 2, 3, 'space');
  assert.ok(agree > 93, `uyum ${agree}`);
  close(agree, S.fsk.agree, 1, 'föy uyum');
  assert.equal(S.fsk.mark, mk);
  assert.equal(S.fsk.space, sp);
  assert.equal(S.fsk.gecis, g);
});

test('BER: A = 2 V’ta hatasız, 3,3 V ve 4 V’ta BER ≈ acos(r)/π', () => {
  const x = setup('Gürültülü kanalda bit hata oranı (BER) ölçümü');
  const gn = x.lab('Gürültü (309 Hz)');
  const out = [];
  for (const A of BER.A) {
    x.set(gn, { amplitude: A });
    x.run(3.1);
    const bl = x.serial().filter((l) => /^Bit: /.test(l)).slice(-2).map((l) => parseFloat(l.match(/BER: ([\d.]+)/)[1]));
    const p = (bl[0] + bl[1]) / 2;
    out.push(p);
    if (BER.p(A) === 0) assert.equal(p, 0, `A = ${A}`);
    else near(p, BER.p(A), 0.07, `BER(${A})`);
  }
  log('ber', out);
  assert.ok(out[0] < out[1] && out[1] < out[2], 'BER gürültüyle artar');
  out.forEach((p, i) => close(p, S.ber.p[i], 0.012, `föy BER${i}`));
});
