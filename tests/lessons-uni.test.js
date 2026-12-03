// Üniversite dersleri (Seviye 14–19) çözüm testleri: başlangıç devresi kurulur, öğrencinin yapacağı
// değişiklik uygulanır, görev adımlarının erken geçmediği ve çözümle geçtiği, ölçümlerin teoriye uyduğu doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, LEVELS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';

function open(id) {
  const l = LESSONS.find((q) => q.id === id);
  assert.ok(l, id);
  const c = l.setup();
  const sim = new Simulation(c);
  const ctx = { circuit: c, sim };
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const lab = (label) => c.components.find((x) => x.label === label);
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const ok = (i, msg) => assert.ok(l.steps[i].check(ctx), `${id} adım ${i + 1} ${msg || ''}`);
  const not = (i) => assert.ok(!l.steps[i].check(ctx), `${id} adım ${i + 1} erken geçti`);
  const ans = (i) => (typeof l.steps[i].answer === 'function' ? l.steps[i].answer(ctx) : l.steps[i].answer);
  run(0.1);
  return { l, c, sim, ctx, run, find, lab, set, ok, not, ans };
}
const near = (a, b, rel, m = '') => assert.ok(Math.abs(a - b) <= Math.max(Math.abs(b) * rel, 1e-9), `${m} ${a} ≉ ${b}`);

test('üniversite seviyeleri ayrı bölümde ve her birinde 5 ders', () => {
  const uni = LEVELS.filter((v) => v.track === 'uni');
  assert.ok(uni.length >= 1);
  for (const lv of uni) assert.equal(LESSONS.filter((l) => l.level === lv.n).length, 5, `seviye ${lv.n}`);
});

test('14.1 düğüm gerilimleri', () => {
  const t = open('l14-dugum');
  near(t.ans(2), t.ans(1), 0.01, 'ölçüm = hesap');
  t.not(4);
  t.set(t.lab('R2'), { resistance: 885 });
  t.run(0.1);
  t.ok(4);
});

test('14.2 çevre akımları', () => {
  const t = open('l14-cevre');
  near(t.ans(1), t.ans(0), 0.01, 'A1 = I1');
  near(t.ans(2), 2.619, 0.01);
  t.not(4);
  t.set(t.lab('V2'), { voltage: 11 });
  t.run(0.1);
  t.ok(4);
});

test('14.3 süperpozisyon', () => {
  const t = open('l14-superpozisyon');
  near(t.ans(0), 6, 0.01, 'toplam');
  t.not(1);
  t.set(t.lab('V2'), { voltage: 0 });
  t.run(0.1);
  t.ok(1);
  near(t.ans(2), 4.8, 0.01, 'yalnız V1');
  t.set(t.lab('V1'), { voltage: 0 });
  t.set(t.lab('V2'), { voltage: 6 });
  t.run(0.1);
  t.ok(3);
  near(t.ans(2), 1.2, 0.01, 'yalnız V2');
  near(t.ans(4), 6, 0.001);
});

test('14.4 Thevenin', () => {
  const t = open('l14-thevenin');
  const voc = t.ans(0);
  near(voc, 8.163, 0.01, 'Voc');
  t.not(1);
  t.set(t.find('switch'), { closed: true });
  t.run(0.1);
  t.ok(1);
  near(voc / (t.ans(2) / 1000) / 1000, t.ans(3), 0.03, 'Rth = Voc / Isc');
});

test('14.5 maksimum güç', () => {
  const t = open('l14-maxguc');
  near(t.ans(0), 14.78, 0.01);
  t.not(2);
  t.set(t.lab('R_L (yük)'), { resistance: 1000 });
  t.run(0.1);
  t.ok(2);
});

test('15.1 RC adım cevabı', () => {
  const t = open('l15-rc');
  t.run(1);
  near(t.ans(2), t.ans(0), 0.01, 'τ');
  t.not(4);
  t.set(t.lab('R'), { resistance: 10000 });
  t.run(0.1);
  t.ok(4);
});

test('15.2 RL', () => {
  const t = open('l15-rl');
  t.run(1);
  near(t.ans(3), 8.9, 0.05, 'v_R tepe-tepe');
  t.not(4);
  t.set(t.lab('R'), { resistance: 1000 });
  t.run(0.1);
  t.ok(4);
});

test('15.3 seri RLC', () => {
  const t = open('l15-rlc');
  near(t.ans(1), 0.112, 0.02, 'ζ');
  t.not(5);
  t.set(t.lab('C'), { capacitance: 88 });
  t.run(0.1);
  t.ok(5);
});

test('15.4 sönüm rejimleri: kritikte aşma yok', () => {
  const t = open('l15-sonum');
  t.run(2);
  assert.ok(t.ans(0) > 8, `az sönümde aşma ${t.ans(0)}`);
  t.not(2);
  t.set(t.lab('R'), { resistance: 1300 });
  t.run(2.2);
  t.ok(2);
  const pp = t.ans(3);
  assert.ok(pp > 4.6 && pp < 5.3, `kritik tepe-tepe ${pp}`);
  t.not(4);
  t.set(t.lab('R'), { resistance: 4700 });
  t.run(0.1);
  t.ok(4);
});

test('15.5 Laplace: anahtar kapanınca son değer', () => {
  const t = open('l15-laplace');
  t.not(3);
  t.set(t.find('switch'), { closed: true });
  t.run(1);
  t.ok(3);
  assert.ok(t.ans(4) < 2, 'son durumda akım ~0');
});

test('16.1 fazör: faz farkı ve RMS teoriye uyuyor', () => {
  const t = open('l16-fazor');
  t.run(1);
  near(t.ans(2), t.ans(1), 0.06, 'faz farkı');
  near(t.ans(3), ((5 / Math.SQRT2) * 1000) / Math.hypot(1050, t.ans(0)), 0.03, 'V_R rms');
  t.not(4);
  t.set(t.find('funcgen'), { freq: 152 });
  t.run(0.2);
  t.ok(4);
  near(Math.abs(t.ans(2)), 45, 0.08, 'köşe frekansında 45°');
});

test('16.2 rezonans: V_C ≈ Q·V', () => {
  const t = open('l16-rezonans');
  t.not(3);
  t.set(t.find('funcgen'), { freq: 503 });
  t.run(1);
  t.ok(3);
  near(t.ans(4), t.ans(1) * (5 / Math.SQRT2), 0.04, 'V_C');
});

test('16.3 güç: ortalama anlık güç = I²R', () => {
  const t = open('l16-guc');
  t.run(1);
  near(t.ans(4), t.ans(3), 0.04, 'P');
  t.not(5);
  t.set(t.lab('R'), { resistance: 33 });
  t.run(0.1);
  t.ok(5);
});

test('16.4 güç faktörü düzeltme kaynak akımını düşürür', () => {
  const t = open('l16-pf');
  t.run(0.5);
  const i0 = t.ans(0);
  t.not(3);
  t.set(t.lab('C_pf'), { capacitance: 71 });
  t.set(t.find('switch'), { closed: true });
  t.run(0.5);
  t.ok(3);
  const i1 = t.ans(4);
  assert.ok(i1 < i0 * 0.6, `akım ${i0} → ${i1}`);
});

test('16.5 trafo ile empedans uydurma gücü artırır', () => {
  const t = open('l16-trafo');
  t.run(0.5);
  const v0 = t.ans(0);
  t.not(2);
  t.set(t.find('transformer'), { ratio: 0.5 });
  t.run(0.5);
  t.ok(2);
  const v1 = t.ans(3);
  assert.ok((v1 * v1) / 10 > ((v0 * v0) / 10) * 1.4, `güç ${(v0 * v0) / 10} → ${(v1 * v1) / 10}`);
});

test('17.1 diyot çalışma noktası', () => {
  const t = open('l17-diyot');
  near(t.ans(1), 0.679, 0.01, 'V_D');
  t.not(4);
  t.set(t.find('dcsupply'), { voltage: 10.72 });
  t.run(0.1);
  t.ok(4);
});

test('17.2 kırpıcı seviyesi V_bias ile ayarlanır', () => {
  const t = open('l17-kirpici');
  t.run(0.3);
  near(t.ans(1), 1.35, 0.05, 'iki diyot düşümü');
  t.not(2);
  t.set(t.lab('V_bias'), { voltage: 3 });
  t.run(0.3);
  t.ok(2);
});

test('17.3 BJT kutuplama β’dan az etkilenir', () => {
  const t = open('l17-bjt-kutup');
  near(t.ans(2), t.ans(1), 0.01, 'I_C');
  const ic = t.ans(2);
  t.not(4);
  t.set(t.find('npn'), { model: '2N2222' });
  t.run(0.1);
  t.ok(4);
  assert.ok(Math.abs(t.ans(2) / ic - 1) < 0.05, 'β değişti, I_C neredeyse aynı');
});

test('17.4 ortak emetör kazancı ve baypas', () => {
  const t = open('l17-ce');
  t.run(0.5);
  near(t.ans(2), t.ans(1), 0.06, 'baypaslı kazanç');
  t.not(4);
  t.set(t.find('switch'), { closed: false });
  t.run(0.4);
  t.ok(4);
  near(t.ans(5), 2200 / (470 + 1 / (t.ans(0) / 1000)), 0.08, 'baypassız kazanç');
});

test('17.5 MOSFET ortak kaynak', () => {
  const t = open('l17-mosfet');
  t.run(0.5);
  near(t.ans(2), t.ans(1), 0.03, 'I_D');
  t.not(4);
  t.set(t.find('funcgen'), { amplitude: 0.01 });
  t.run(0.3);
  t.ok(4);
  near(t.ans(5), t.ans(3), 0.08, 'kazanç ≈ g_m R_D');
  t.not(6);
  t.set(t.lab('R_D'), { resistance: 510 });
  t.run(0.2);
  t.ok(6);
});

const signedV = (t, label) => t.sim.result.comp.get(t.lab(label).id).V;

test('18.1 evirici yükselteç ve doyma', () => {
  const t = open('l18-opamp');
  near(t.ans(1), -2.35, 0.01);
  assert.ok(Math.abs(t.ans(2)) < 1, 'sanal toprak');
  t.not(3);
  t.set(t.lab('R_f'), { resistance: 100000 });
  t.run(0.1);
  t.ok(3);
  t.set(t.lab('v_g'), { voltage: 2 });
  t.run(0.1);
  assert.ok(signedV(t, 'v_çıkış') > -9.01 && signedV(t, 'v_çıkış') < -8.5, 'negatif doyum');
});

test('18.2 toplayıcı ve fark yükselteci', () => {
  const t = open('l18-toplayici');
  near(t.ans(1), -1.25, 0.01);
  near(t.ans(4), 0.5, 0.02);
  t.not(2);
  t.set(t.lab('v₂'), { voltage: 2 });
  t.run(0.1);
  t.ok(2);
});

test('18.3 integratör üçgen üretir', () => {
  const t = open('l18-integrator');
  t.run(0.8);
  near(t.ans(2), 5, 0.07, 'üçgen tepe-tepe');
  t.not(4);
  t.set(t.lab('C'), { capacitance: 0.2 });
  t.run(0.8);
  t.ok(4);
});

test('18.4 Sallen–Key köşe frekansında −3 dB', () => {
  const t = open('l18-sallenkey');
  t.run(0.3);
  near(t.ans(2), 1, 0.02, 'geçiş bandı');
  t.not(3);
  t.set(t.find('funcgen'), { freq: 1125 });
  t.run(0.3);
  t.ok(3);
});

test('18.5 relaksasyon osilatörü frekansı', () => {
  const t = open('l18-osilator');
  t.run(1);
  near(t.ans(2), t.ans(1), 0.04, 'frekans');
  t.not(4);
  t.set(t.lab('R'), { resistance: 22000 });
  t.run(0.1);
  t.ok(4);
});

test('19.1 çoğunluk fonksiyonu kapılarla', () => {
  const t = open('l19-karnaugh');
  const dip = t.find('dipswitch');
  t.not(2);
  t.set(dip, { s1: true, s2: false, s3: true });
  t.run(0.1);
  t.ok(2);
  t.not(3);
  t.set(dip, { s1: false, s2: true, s3: false });
  t.run(0.1);
  t.ok(3);
  t.set(dip, { s1: false, s2: true, s3: true });
  t.run(0.1);
  t.not(3);
});

test('19.2 ripple sayıcı f/4 böler, Q bağlantısıyla aşağı sayar', () => {
  const t = open('l19-sayici');
  t.run(6);
  near(t.ans(2), 0.5, 0.06, 'Q₂ frekansı');
  t.not(4);
  const ff = t.find('hc74');
  const w = t.c.wires.find((q) => (q.a.id === ff.id && q.a.t === 5 && q.b.t === 10) || (q.b.id === ff.id && q.b.t === 5 && q.a.t === 10));
  assert.ok(w, '1Q̅ → 2CLK kablosu');
  if (w.a.t === 5) w.a.t = 4;
  else w.b.t = 4;
  t.sim.changed();
  t.run(0.1);
  t.ok(4);
});

test('19.3 buck: V_ç ≈ D·V_g, görev oranıyla 5 V', () => {
  const t = open('l19-buck');
  t.run(1);
  const v = t.ans(1);
  assert.ok(v > 2.4 && v < 3, `D=0,25 çıkış ${v}`);
  t.not(3);
  t.set(t.find('funcgen'), { duty: 45 });
  t.run(1);
  t.ok(3, `çıkış ${t.ans(1)}`);
});

test('19.4 boost: V_ç ≈ V_g/(1−D), 18 V görevi', () => {
  const t = open('l19-boost');
  t.run(1);
  near(t.ans(1), 24, 0.05, 'D=0,5');
  t.not(3);
  t.set(t.find('funcgen'), { duty: 35 });
  t.run(1.2);
  t.ok(3, `çıkış ${t.ans(1)}`);
});

test('19.5 P kontrol kalıcı hata bırakır, PI sıfırlar', () => {
  const t = open('l19-pid');
  t.run(3);
  near(t.ans(1), 320, 0.02, 'y_ss (yalnız P)');
  t.not(3);
  const b = t.find('uno');
  b.props.code = b.props.code.replace('float Ki = 0.0;', 'float Ki = 5.0;');
  t.sim.changed();
  t.run(4);
  t.ok(3);
});
