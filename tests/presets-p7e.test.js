// p7e — projesi olmayan 12 üniversite dersine (l26–l29) föylü projeler. Her proje kurulur, 2 s hatasız çalışır ve
// kuramsal büyüklüğü ölçülerek doğrulanır; föydeki "Simülasyon" sütunu (P7E_SIM) ölçümle tutarlıdır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as MINE, META, UNI_META, EN, P7E_SIM as S, CHG, DIM, RINV, TRK, SRV, PSO, DEC, HOW, PAD, TRI, CT } from '../src/presets-p7e.js';
import { PROJECTS, META as ALL_META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const LOG = !!process.env.P7E_LOG;
const log = (...a) => LOG && console.log(...a);

const GROUPS = ['Üniversite: analog elektronik ve devre teorisi', 'Üniversite: güç elektroniği ve kontrol', 'Üniversite: sayısal ve gömülü sistemler'];
const LESSON_IDS = ['l26-dogrultucu', 'l26-scr', 'l26-evirici', 'l27-kalici', 'l27-ikinci', 'l27-kararlilik', 'l28-mux', 'l28-mandal', 'l29-bagimli', 'l29-ikikapili', 'l29-ucfaz', 'l29-baglasim'];

function setup(name) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const lab = (l) => {
    const x = c.components.find((q) => q.label === l);
    assert.ok(x, `${name}: ${l} etiketli parça`);
    return x;
  };
  const rep = (l) => sim.result.comp.get(lab(l).id);
  const read = (l) => rep(l).reading.value;
  const V = (l) => rep(l)?.V ?? 0;
  const I = (l) => rep(l)?.I ?? 0;
  const lit = (l) => I(l) >= 0.002;
  const set = (l, props) => {
    Object.assign(lab(l).props, props);
    sim.changed();
  };
  /** Osiloskop kaydının son `span` saniyesi: { t, a (CH1), b (CH2) } dizisi */
  const win = (span) => {
    const sc = c.components.find((x) => x.type === 'scope');
    const buf = sim.states.get(sc.id).buf;
    const t1 = buf[buf.length - 1][0];
    return buf.filter((b) => b[0] > t1 - span - 1e-9).map((b) => ({ t: b[0], a: b[1], b: b[2] }));
  };
  /** Zaman ağırlıklı ortalama ve RMS (yamuk kuralı) */
  const stats = (pts, key) => {
    let s = 0;
    let q = 0;
    let T = 0;
    for (let i = 1; i < pts.length; i++) {
      const dt = pts[i].t - pts[i - 1].t;
      const x0 = pts[i - 1][key];
      const x1 = pts[i][key];
      s += ((x0 + x1) / 2) * dt;
      q += ((x0 * x0 + x1 * x1) / 2) * dt;
      T += dt;
    }
    const v = pts.map((p) => p[key]);
    return { avg: s / T, rms: Math.sqrt(q / T), min: Math.min(...v), max: Math.max(...v) };
  };
  return { c, sim, run, lab, read, V, I, lit, set, win, stats };
}

const near = (a, b, tol, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);
const close = (a, b, abs, m) => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= abs, `${m}: ${a} ≉ ${b} (±${abs})`);
/** Tek frekanslı DFT: genlik (tepe) */
function fundamental(pts, key, f) {
  let re = 0;
  let im = 0;
  let T = 0;
  for (let i = 1; i < pts.length; i++) {
    const dt = pts[i].t - pts[i - 1].t;
    const x = (pts[i][key] + pts[i - 1][key]) / 2;
    const w = 2 * Math.PI * f * ((pts[i].t + pts[i - 1].t) / 2);
    re += x * Math.cos(w) * dt;
    im += x * Math.sin(w) * dt;
    T += dt;
  }
  return (2 / T) * Math.hypot(re, im);
}

test('p7e: 12 föylü üniversite projesi, her biri projesiz bir derse bağlı; ad/föy/EN eksiksiz', () => {
  assert.equal(MINE.length, 12);
  assert.deepEqual(Object.keys(META), []);
  const others = new Set(PROJECTS.filter((p) => !MINE.includes(p)).map((p) => p.name));
  const lessons = [];
  for (const p of MINE) {
    assert.ok(GROUPS.includes(p.group), p.group);
    assert.ok(!others.has(p.name), `${p.name}: başka bir projeyle aynı ad`);
    assert.ok(PROJECTS.some((q) => q.name === p.name), `${p.name} projects.js’te`);
    assert.equal(ALL_META[p.name]?.lvl, 4, `${p.name} üniversite düzeyi`);
    const m = UNI_META[p.name];
    assert.ok(m, `${p.name} UNI_META`);
    assert.ok(m.desc.length > 40 && /\d/.test(m.desc), `${p.name} açıklama`);
    assert.ok(LESSONS.some((l) => l.id === m.lesson), `${p.name} ders ${m.lesson}`);
    lessons.push(m.lesson);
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
  assert.deepEqual([...lessons].sort(), [...LESSON_IDS].sort());
});

test('p7e: hepsi 2 sn hatasız, yanmadan, masada ve aralıklı çalışır', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    const r = x.sim.result;
    assert.equal(r.ok, true, `${p.name} çözüldü`);
    for (const k of x.c.components) {
      if (getPart(k.type).board) assert.equal(x.sim.states.get(k.id)?.error ?? null, null, `${p.name}: ${x.sim.states.get(k.id)?.error?.message}`);
      assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.label || k.type} yandı`);
    }
    const bad = (r.warnings || []).filter((w) => /çözülemedi|yakınsamadı|Kısa devre|zarar|aşırı|besleme|sigorta|en fazla/.test(w));
    assert.deepEqual(bad, [], p.name);
    for (const k of x.c.components) {
      assert.ok(Math.abs(k.pos.x) <= 16 && Math.abs(k.pos.z) <= 10, `${p.name}: ${k.label} masada`);
      for (const o of x.c.components) if (o !== k) assert.ok(Math.hypot(k.pos.x - o.pos.x, k.pos.z - o.pos.z) >= 3, `${p.name}: ${k.label} ↔ ${o.label} çok yakın`);
    }
  }
});

// ------------------------------------------------------------------ güç elektroniği ve kontrol

test('Akü şarjı: ortalama/tepe akım ve iletim açısı kuramla uyuşur', () => {
  const x = setup('Doğrultuculu akü şarj cihazı: iletim açısı ve şarj akımı');
  x.run(2);
  const w = x.win(0.04);
  const st = x.stats(w, 'b');
  const iavg = st.avg / CHG.R;
  const ipk = st.max / CHG.R;
  const irms = st.rms / CHG.R;
  const on = w.filter((p) => p.b > 0.02 * st.max).length / w.length;
  const cond = on * 180;
  log('chg', { iavg, ipk, irms, cond, mm: x.read('V_Rs (ortalama)') / CHG.R, rmsM: x.read('V_Rs (RMS)') / CHG.R });
  near(iavg, CHG.Iavg, 0.06, 'I_ort');
  near(ipk, CHG.Ipk, 0.06, 'I_tepe');
  near(irms, CHG.Irms, 0.06, 'I_rms');
  near(cond, CHG.cond, 0.08, 'iletim açısı');
  near(x.read('V_Rs (ortalama)') / CHG.R, iavg, 0.04, 'ortalama alıcı');
  near(iavg, S.chg.iavg, 0.02, 'föy I_ort');
  near(ipk, S.chg.ipk, 0.02, 'föy I_tepe');
  near(cond, S.chg.cond, 0.03, 'föy iletim');
});

test('Tristör dimmer: α, ortalama ve RMS gerilim ayarla değişir', () => {
  const x = setup('RC faz kaydırmalı tristör dimmer (ısıtıcı güç ayarı)');
  const meas = () => {
    const w = x.win(0.04);
    const st = x.stats(w, 'b');
    // tetikleme açısı: kaynağın pozitif sıfır geçişinden yükte gerilim belirene kadar
    let a = null;
    for (let i = 1; i < w.length && a == null; i++) {
      if (w[i - 1].a < 0 && w[i].a >= 0) {
        const t0 = w[i - 1].t + (-w[i - 1].a / (w[i].a - w[i - 1].a)) * (w[i].t - w[i - 1].t);
        const k = w.findIndex((p, j) => j >= i && p.b > 3);
        if (k > 0 && w[k].t - t0 < 0.01) a = ((w[k].t - t0) / 0.02) * 360;
      }
    }
    return { a, avg: st.avg, rms: st.rms };
  };
  x.run(2);
  const A = meas();
  x.set('Güç ayarı (pot)', { position: DIM.posB });
  x.run(1);
  const B = meas();
  log('dim', A, B, DIM.aA, DIM.aB);
  close(A.a, DIM.aA, 10, 'α (açık)');
  close(B.a, DIM.aB, 10, 'α (kısık)');
  near(A.avg, DIM.avg(DIM.aA), 0.1, 'V_ort A');
  near(B.avg, DIM.avg(DIM.aB), 0.1, 'V_ort B');
  near(A.rms, DIM.rms(DIM.aA), 0.06, 'V_rms A');
  near(B.rms, DIM.rms(DIM.aB), 0.06, 'V_rms B');
  assert.ok(B.avg < A.avg - 1, 'pot büyüyünce güç azalır');
  near(A.avg, S.dim.avgA, 0.02, 'föy A');
  near(B.avg, S.dim.avgB, 0.02, 'föy B');
  near(A.a, S.dim.aA, 0.04, 'föy αA');
  near(B.a, S.dim.aB, 0.04, 'föy αB');
});

test('Rezonans evirici: yük gerilimi sinüse yakın (düşük THD), RMS kuramla aynı', () => {
  const x = setup('Rezonans süzgeçli H-köprü evirici: kareden sinüse');
  x.run(2);
  const w = x.win(0.04);
  const st = x.stats(w, 'b');
  const v1 = fundamental(w, 'b', RINV.f);
  let h = 0;
  for (let n = 3; n <= 15; n += 2) h += fundamental(w, 'b', n * RINV.f) ** 2;
  const thd = Math.sqrt(h) / v1;
  const sq = x.stats(w, 'a');
  log('rinv', { rms: x.read('V_yük (RMS)'), v1, thd, sq });
  near(x.read('V_yük (RMS)'), RINV.Vrms, 0.03, 'V_yük RMS');
  near(v1, RINV.V1, 0.03, 'temel bileşen');
  near(thd, RINV.THD, 0.25, 'THD');
  assert.ok(thd < RINV.THDsq / 5, `THD ${thd}`);
  near(sq.rms, RINV.Vdc, 0.02, 'köprü çıkışı kare ±12 V');
  near(x.read('V_yük (RMS)'), S.rinv.vrms, 0.02, 'föy V_rms');
  close(thd * 100, S.rinv.thd, 0.8, 'föy THD');
});

test('İzleme sistemi: rampada sabit hata v/K_v, basamakta sıfır hata', () => {
  const x = setup('Tip 1 izleme sistemi: rampa hatası ve K_v');
  x.run(2.5); // ikinci periyodun yükselen rampası ortası
  const eUp = x.V('e = r − y');
  x.run(1); // inen rampa ortası
  const eDn = x.V('e = r − y');
  x.set('Referans r (üçgen)', { waveform: 'square' });
  x.run(1.4); // t = 4,9 s: yükselen kenardan 0,9 s sonra
  const eStep = x.V('e = r − y');
  log('trk', { eUp, eDn, eStep });
  near(eUp, TRK.ess, 0.06, 'rampa hatası (çıkan)');
  near(-eDn, TRK.ess, 0.06, 'rampa hatası (inen)');
  close(eStep, 0, 0.005, 'basamak hatası');
  near(eUp * 1000, S.trk.eUp, 0.02, 'föy e_rampa');
});

test('Konum servosu: hız geri beslemesi ζ’yi ayarlar; aşım ve t_p kuramla', () => {
  const x = setup('Takometre geri beslemeli konum servosu: ζ ayarı');
  const step = () => {
    const w = x.win(2.4);
    let i0 = -1;
    // referans −r: CH1 0 → −0,5 V düşen kenar = r’nin yükselen basamağı
    for (let i = w.length - 1; i > 0 && i0 < 0; i--) if (w[i - 1].a > -SRV.r / 2 && w[i].a <= -SRV.r / 2 && w[w.length - 1].t - w[i].t > 0.95) i0 = i;
    assert.ok(i0 > 0, 'basamak kenarı');
    const t0 = w[i0].t;
    const seg = w.filter((p) => p.t >= t0 && p.t < t0 + 0.98);
    const y0 = w[i0 - 1].b;
    const yf = seg[seg.length - 1].b;
    let pk = -Infinity;
    let tp = 0;
    for (const p of seg) if (p.b > pk) [pk, tp] = [p.b, p.t - t0];
    return { mp: ((pk - yf) / (yf - y0)) * 100, tp, yf };
  };
  x.run(4);
  const A = step();
  x.set('R_v (hız)', { resistance: SRV.Rv2 });
  x.run(3); // t = 7 s: 6. saniyedeki basamak tamamen ζ₂ ile
  const B = step();
  log('srv', A, B, SRV.mp(SRV.z1), SRV.tp(SRV.z1), SRV.mp(SRV.z2), SRV.tp(SRV.z2));
  near(A.mp, SRV.mp(SRV.z1), 0.08, 'M_p (ζ₁)');
  near(A.tp, SRV.tp(SRV.z1), 0.08, 't_p (ζ₁)');
  near(B.mp, SRV.mp(SRV.z2), 0.12, 'M_p (ζ₂)');
  near(B.tp, SRV.tp(SRV.z2), 0.08, 't_p (ζ₂)');
  near(A.yf, SRV.r, 0.02, 'son değer (tip 2: hata yok)');
  near(A.mp, S.srv.mp1, 0.03, 'föy M_p1');
  near(B.mp, S.srv.mp2, 0.05, 'föy M_p2');
  near(A.tp * 1000, S.srv.tp1, 0.03, 'föy t_p1');
});

test('Faz kaydırmalı osilatör: K > 29’da kendini sürdürür, frekans kuramla; K < 29’da söner', () => {
  const x = setup('Faz kaydırmalı RC osilatör: kritik kazanç 29');
  const freq = () => {
    const w = x.win(0.8);
    const ups = [];
    for (let i = 1; i < w.length; i++) if (w[i - 1].a < 0 && w[i].a >= 0) ups.push(w[i].t);
    return { f: (ups.length - 1) / (ups.at(-1) - ups[0]), pp: x.stats(w, 'a').max - x.stats(w, 'a').min };
  };
  x.run(0.1);
  x.set('Dürt', { pressed: true });
  x.run(0.05);
  x.set('Dürt', { pressed: false });
  x.run(2);
  const A = freq();
  const fK = PSO.r.w / (2 * Math.PI);
  near(A.f, fK, 0.04, 'salınım frekansı');
  assert.ok(A.pp > 10, `genlik ${A.pp}`);
  // K = 27: söner
  x.set('R_f', { resistance: 270000 });
  x.run(0.5);
  const a0 = x.stats(x.win(0.4), 'b').max;
  x.run(1);
  const a1 = x.stats(x.win(0.4), 'b').max;
  const sig = Math.log(a1 / a0);
  log('pso', A, fK, { a0, a1, sig, th: PSO.roots(27).sigma });
  near(sig, PSO.roots(27).sigma, 0.2, 'sönüm hızı σ');
  near(A.f, S.pso.f, 0.02, 'föy f');
  near(sig, S.pso.sig27, 0.05, 'föy σ');
});

// ------------------------------------------------------------------ sayısal

test('74HC138 tam toplayıcı: 8 birleşimin hepsi doğru', () => {
  const x = setup('74HC138 kod çözücüyle tam toplayıcı');
  x.run(0.1);
  let tab = '';
  for (let n = 0; n < 8; n++) {
    const a = n & 1;
    const b = (n >> 1) & 1;
    const ci = (n >> 2) & 1;
    x.set('A B Cᵢ', { s1: !!a, s2: !!b, s3: !!ci });
    x.run(0.05);
    const f = DEC.f(a, b, ci);
    assert.equal(x.lit('S') ? 1 : 0, f.s, `S (${ci}${b}${a})`);
    assert.equal(x.lit('C_o') ? 1 : 0, f.co, `C_o (${ci}${b}${a})`);
    tab += `${x.lit('C_o') ? 1 : 0}${x.lit('S') ? 1 : 0} `;
  }
  log('dec', tab);
  assert.equal(tab.trim(), S.dec.table);
});

test('Yarışma butonu: ilk basan yanar, ikincisi kilitli; sunucu sıfırlar', () => {
  const x = setup('Yarışma butonu: ilk basan kilitler (74HC74)');
  const press = (l) => {
    x.set(l, { pressed: true });
    x.run(0.05);
    x.set(l, { pressed: false });
    x.run(0.05);
  };
  x.run(0.1);
  assert.ok(!x.lit('Işık 1') && !x.lit('Işık 2'), 'başta ikisi de sönük');
  press('2. yarışmacı');
  assert.ok(x.lit('Işık 2') && !x.lit('Işık 1'), '2 önce bastı');
  press('1. yarışmacı');
  assert.ok(x.lit('Işık 2') && !x.lit('Işık 1'), '1 kilitli');
  press('Sunucu: sıfırla');
  assert.ok(!x.lit('Işık 1') && !x.lit('Işık 2'), 'sıfırlandı');
  press('1. yarışmacı');
  press('2. yarışmacı');
  assert.ok(x.lit('Işık 1') && !x.lit('Işık 2'), '1 önce bastı');
});

// ------------------------------------------------------------------ analog / devre teorisi

test('Howland: yükten bağımsız 1 mA; R4 bozulunca sonlu (±) çıkış direnci', () => {
  const x = setup('Howland akım kaynağı: op-amp ile GKAK');
  const I = {};
  for (const RL of [1000, 2200, 4700]) {
    x.set('R_L (yük)', { resistance: RL });
    x.run(0.2);
    I[RL] = x.I('I_L');
    near(I[RL], HOW.In(), 0.01, `I_L (${RL} Ω)`);
  }
  x.set('R_L (yük)', { resistance: 2200 });
  x.set('R4', { resistance: HOW.R4b });
  x.run(0.2);
  const ib = x.I('I_L');
  x.set('R4', { resistance: 1100 });
  x.run(0.2);
  const ic = x.I('I_L');
  log('how', I, ib, ic, x.sim.result.warnings);
  near(ib, HOW.IL(2200, { ...HOW, R4: HOW.R4b }), 0.02, 'R4 = 900 Ω');
  near(ic, HOW.IL(2200, { ...HOW, R4: 1100 }), 0.03, 'R4 = 1,1 kΩ (negatif R_o)');
  near(I[4700] * 1000, S.how.i47, 0.005, 'föy');
  near(ib * 1000, S.how.ib, 0.01, 'föy R4b');
  near(ic * 1000, S.how.ic, 0.01, 'föy R4c');
});

test('T zayıflatıcı: 6 dB, giriş direnci ≈ 50 Ω; kaskadda 12 dB (ABCD çarpımı)', () => {
  const x = setup('50 Ω T zayıflatıcı (6 dB) ve kaskad bağlantı');
  x.run(0.1);
  const v1 = x.V('V₁');
  const v2 = x.V('V₂');
  const i1 = x.I('I₁');
  x.set('Kaskad (B)', { toB: true });
  x.run(0.1);
  const v1c = x.V('V₁');
  const v3 = x.V('V₃');
  log('pad', { v1, v2, i1, zin: v1 / i1, v1c, v3 });
  near(v1, PAD.V1, 0.005, 'V₁');
  near(v2, PAD.V2, 0.005, 'V₂');
  near(v1 / i1, PAD.zin(PAD.Z0), 0.01, 'Z_giriş');
  near(20 * Math.log10(v1 / v2), PAD.dB1, 0.01, 'tek kat dB');
  near(20 * Math.log10(v1c / v3), PAD.dB2, 0.01, 'iki kat dB');
  near(v3, S.pad.v3, 0.01, 'föy V₃');
});

test('3 darbeli doğrultucu: ortalama 3√3/2π·V_p, dalgalanma 150 Hz', () => {
  const x = setup('Üç fazlı yarım dalga (3 darbeli) doğrultucu');
  x.run(2);
  const w = x.win(0.04);
  const st = x.stats(w, 'b');
  // dalgalanma tepeleri: yerel en büyükler
  let peaks = 0;
  for (let i = 2; i < w.length - 2; i++) if (w[i].b > w[i - 1].b && w[i].b >= w[i + 1].b && w[i].b > st.avg) peaks++;
  log('tri', { st, peaks, mm: x.read('V_ort (DC)') });
  near(st.avg, TRI.avg, 0.06, 'V_ort');
  near(st.min, TRI.min, 0.12, 'V_min');
  assert.equal(peaks, 6, '40 ms’de 6 tepe = 150 Hz');
  near(x.read('V_ort (DC)'), st.avg, 0.05, 'ortalama alıcı');
  near(st.avg, S.tri.avg, 0.02, 'föy');
});

test('Orta uçlu doğrultucu: yardımlaşan bağlantıda 2nV ve tam dalga, karşıt bağlantıda 0 V ve yarım dalga', () => {
  const x = setup('Nokta kuralı: iki sekonderle orta uçlu tam dalga doğrultucu');
  const meas = () => {
    const w = x.win(0.04);
    const st = x.stats(w, 'b');
    let peaks = 0;
    for (let i = 2; i < w.length - 2; i++) if (w[i].b > w[i - 1].b && w[i].b >= w[i + 1].b && w[i].b > 0.8 * st.max) peaks++;
    return { avg: st.avg, peaks, vend: x.read('V_uç-uç') };
  };
  x.run(2);
  const A = meas();
  x.set('S_a', { toB: true });
  x.set('S_b', { toB: true });
  x.run(1);
  const B = meas();
  log('ct', A, B, CT.avgFull, CT.avgHalf);
  near(A.vend, CT.Vend, 0.02, 'uç-uç (yardımlaşan)');
  near(A.avg, CT.avgFull, 0.05, 'V_ort tam dalga');
  assert.equal(A.peaks, 4, '40 ms’de 4 tepe = 100 Hz');
  close(B.vend, 0, 0.1, 'uç-uç (karşıt)');
  near(B.avg, CT.avgHalf, 0.08, 'V_ort yarım dalga');
  assert.equal(B.peaks, 2, '40 ms’de 2 tepe = 50 Hz');
  near(A.avg, S.ct.avgF, 0.02, 'föy tam');
  near(B.avg, S.ct.avgH, 0.02, 'föy yarım');
  near(A.vend, S.ct.vend, 0.01, 'föy uç-uç');
});
