// Föy partisi les-e (seviye 27–32): "Simülasyon" sütunundaki sayılar yeniden ölçülür, hücredekiyle karşılaştırılır.
// PRINT=1 node --test tests/labs-les-e.test.js → ölçülen değerleri yazar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/les-e.js';
import { labNumber } from '../src/labs/num.js';
import { openLesson } from './lesson-kit.js';
import { comps, lastNum } from '../src/lessons/kit.js';
import { laBitTime, laPeriod } from '../src/lessons/l31.js';
import { scopeWin, risingEdges, bitAgreement } from '../src/lessons/l32.js';
import { stepInfo } from '../src/lessons/l27.js';
import { scopeFit } from '../src/lessons/l16.js';
import { scopeFreq } from '../src/lessons/l18.js';

/** Dersi açar; parça etikete (ya da türe) göre bulunur */
function kit(id) {
  const t = openLesson(id);
  const part = (label, i = 0) => t.c.components.filter((k) => k.label === label)[i] ?? comps(t.ctx, label)[i];
  const set = (label, props, i = 0) => {
    const k = part(label, i);
    assert.ok(k, `${id}: parça yok: ${label}`);
    Object.assign(k.props, props);
    t.sim.changed();
  };
  const rep = (label, i = 0) => t.sim.result.comp.get(part(label, i).id);
  const scope = () => comps(t.ctx, 'scope')[0];
  const pin = (label, name) => t.c.terminalsOf(part(label)).findIndex((q) => q.name === name);
  return { ...t, part, set, rep, pin, scope, V: (label, i) => rep(label, i).V, I: (label, i) => rep(label, i).I };
}
const deg = (r) => (r * 180) / Math.PI;
/** İki kanal arasındaki genlik oranı ve faz farkı (CH2 − CH1, derece, −360…0) */
function bode(k, f) {
  const a = scopeFit(k.ctx, k.scope(), 1, f);
  const b = scopeFit(k.ctx, k.scope(), 2, f);
  let p = deg(b.phase - a.phase) % 360;
  if (p > 1) p -= 360;
  return { gain: b.amp / a.amp, phase: p };
}

/** Kabloyu taşı: a ucundaki, from'a giden kablo to'ya bağlanır (uçlar [etiket, terminal]) */
function rewire(k, a, from, to) {
  const e = ([label, t]) => ({ id: k.part(label).id, t });
  const [A, B, C] = [e(a), e(from), e(to)];
  const same = (p, q) => p.id === q.id && p.t === q.t;
  const w = k.c.wires.find((q) => (same(q.a, A) && same(q.b, B)) || (same(q.b, A) && same(q.a, B)));
  assert.ok(w, `kablo yok: ${a} – ${from}`);
  if (same(w.a, B)) w.a = C;
  else w.b = C;
  k.sim.changed();
}
/** Yeni parça ekler ve terminallerini bağlar: [[terminal, etiket, terminal]…] */
function attach(k, type, props, links) {
  const c = k.c.addComponent(type, props, { x: 40, z: 40 }, 0);
  for (const [t, label, u] of links) k.c.addWire({ id: c.id, t }, { id: k.part(label).id, t: u }, 0xffffff);
  k.sim.changed();
  return c;
}
/** Osiloskop kanalının tekrarlama frekansı ve görev oranı (yükselen kenarlardan) */
function square(k, ch = 2, scope = k.scope()) {
  const all = k.sim.states.get(scope.id).buf;
  const t0 = all.at(-1)[0] - 10 * scope.props.timeDiv; // yalnız ekrandaki pencere
  const buf = all.filter((s) => s[0] >= t0);
  const lo = Math.min(...buf.map((s) => s[ch]));
  const hi = Math.max(...buf.map((s) => s[ch]));
  const mid = (lo + hi) / 2;
  const ups = [];
  for (let i = 1; i < buf.length; i++) if (buf[i - 1][ch] < mid && buf[i][ch] >= mid) ups.push(i);
  const [a, b] = [ups[0], ups.at(-1)];
  let on = 0;
  for (let i = a; i < b; i++) if (buf[i][ch] >= mid) on += buf[i + 1][0] - buf[i][0];
  const T = buf[b][0] - buf[a][0];
  return { f: (ups.length - 1) / T, duty: (100 * on) / T, first: buf[a][0], lo, hi };
}
const lit = (k, label) => Math.abs(k.I(label)) >= 0.003;

/** Dersin i. adımındaki çözüm kodu, verilen satır değişiklikleriyle yüklenir */
function code(k, i, ...edits) {
  let s = i < 0 ? k.l.setup().components.find((q) => q.props.code).props.code : k.step(i).solution; // −1: dersin başlangıç kodu
  for (const [a, b] of edits) {
    assert.ok(s.includes(a), `kodda yok: ${a}`);
    s = s.replace(a, b);
  }
  k.load(s);
}
/** Mantık analizörünün D0 kaydındaki kenarlar: [zaman, seviye] */
const laEv = (k) => k.sim.states.get(comps(k.ctx, 'logic8')[0].id).ev.filter((e) => e[1] === 0).map((e) => [e[0], e[2]]);
/** CH1’in her düşen kenarından CH2’ninkine geçen süreler */
function fallDelays(k, scope) {
  const buf = k.sim.states.get(scope.id).buf;
  const falls = (ch) => buf.filter((s, i) => i > 0 && buf[i - 1][ch] > 2.5 && s[ch] <= 2.5).map((s) => s[0]);
  const out = falls(2);
  return falls(1).map((t) => out.find((q) => q > t) - t).filter((d) => d > 0 && d < 0.04);
}
/** Seri monitörde deseni sağlayan son satırın sayısı */
const sn = (k, re) => lastNum(k.ctx, re);

/** ders → (kit üretici) → { ölçüm adı: sayı (SI) } */
const M = {
  'l27-geribesleme': (open) => {
    const k = open();
    const out = {};
    k.set('R_f', { resistance: 100000 });
    k.run(0.1);
    out['v_çıkış (R_f = 100 kΩ, R_g = 100 Ω)'] = k.V('v_çıkış');
    out['Kazancın idealden sapması (R_f = 100 kΩ)'] = (1 - k.V('v_çıkış') / k.V('v_g') / 1001) * 100;
    k.set('R_f', { resistance: 330000 });
    k.run(0.1);
    out['v_çıkış (R_f = 330 kΩ, R_g = 100 Ω)'] = k.V('v_çıkış');
    k.set('R_f', { resistance: 220000 });
    k.set('R_g', { resistance: 1000 });
    k.run(0.1);
    out['v_çıkış (R_f = 220 kΩ, R_g = 1 kΩ)'] = k.V('v_çıkış');
    return out;
  },
  'l27-birinci': (open) => {
    const out = {};
    let k = open();
    k.set('R2', { resistance: 2200 });
    k.run(4.2);
    let s = stepInfo(k.ctx, k.scope());
    out['Son değer y(∞) (R2 = 2,2 kΩ)'] = s.yf;
    out['t₆₃ (R2 = 2,2 kΩ)'] = s.t63;
    out['%10–%90 yükselme süresi (R2 = 2,2 kΩ)'] = s.tr;
    k = open();
    k.set('C', { capacitance: 220 });
    k.run(4.2);
    s = stepInfo(k.ctx, k.scope());
    out['t₆₃ (R2 = 1 kΩ, C = 220 µF)'] = s.t63;
    return out;
  },
  'l27-kalici': (open) => {
    const out = {};
    const k = open();
    k.set('R_f', { resistance: 100000 });
    k.run(1.5);
    out['y (P, R_f = 100 kΩ, r = 1 V)'] = k.V('y');
    k.set('Referans (−r)', { voltage: 2 });
    k.run(1.5);
    out['e = r − y (P, R_f = 100 kΩ, r = 2 V)'] = 2 - k.V('y');
    k.set('Referans (−r)', { voltage: 1 });
    k.set('R_y', { resistance: 20000 });
    k.set('switch', { closed: false });
    k.run(4);
    out['y (PI, R_y = 20 kΩ, r = 1 V)'] = k.V('y');
    out['u (PI, R_y = 20 kΩ, r = 1 V)'] = k.V('u');
    return out;
  },
  'l27-ikinci': (open) => {
    const out = {};
    let k = open();
    k.set('R_f', { resistance: 40000 });
    k.run(4.2);
    let s = stepInfo(k.ctx, k.scope());
    out['Yüzde aşım (K = 5)'] = s.mp;
    out['Tepe zamanı t_p (K = 5)'] = s.tp;
    out['Son değer y_ss (K = 5)'] = s.yf;
    k = open();
    k.set('R_f', { resistance: 10000 });
    k.run(4.2);
    s = stepInfo(k.ctx, k.scope());
    out['Yüzde aşım (K = 2)'] = s.mp;
    return out;
  },
  'l27-kararlilik': (open) => {
    const out = {};
    let k = open();
    k.run(1);
    let b = bode(k, 10);
    out['Süreç kazancı |y|/|u| (10 Hz)'] = b.gain;
    out['Süreç fazı (10 Hz)'] = b.phase;
    k.set('funcgen', { freq: 19.6 });
    k.run(1.5);
    b = bode(k, 19.6);
    out['Faz payı (K = 4, f = 19,6 Hz)'] = 180 + b.phase;
    k = open();
    k.set('R1', { resistance: 22000 });
    k.set('switch', { closed: true });
    k.set('funcgen', { amplitude: 0.1 });
    k.set('R_f', { resistance: 85000 });
    k.run(4);
    const w = k.sim.states.get(k.scope().id).buf.map((q) => q[2]);
    assert.ok(Math.max(...w) - Math.min(...w) < 0.1, 'R1 = 22 kΩ, K = 8,5: salınım büyümez');
    k.set('R_f', { resistance: 100000 });
    k.run(5);
    out['Salınım frekansı (R1 = 22 kΩ, K = 10)'] = scopeFreq(k.ctx, k.scope(), 2);
    return out;
  },
  'l28-toplayici': (open) => {
    const out = {};
    const k = open();
    const sum = () => 4 * lit(k, 'C') + 2 * lit(k, 'S₁') + 1 * lit(k, 'S₀');
    const dip = (a, b) => {
      k.set('dipswitch', { s1: !!(a & 2), s2: !!(a & 1), s3: !!(b & 2), s4: !!(b & 1) });
      k.run(0.1);
    };
    dip(3, 1);
    out['Görünen toplam (A = 11, B = 01, elde kopuk)'] = sum();
    rewire(k, ['U2 (VE)', 9], ['ground', 0], ['U2 (VE)', 2]);
    dip(3, 1);
    out['Toplam (A = 11, B = 01, elde bağlı)'] = sum();
    out['C LED’inin akımı'] = k.I('C');
    out['Kaynak akımı (A = 11, B = 01, elde bağlı)'] = Math.abs(k.I('PS1'));
    dip(2, 3);
    out['Toplam (A = 10, B = 11, elde bağlı)'] = sum();
    return out;
  },
  'l28-mux': (open) => {
    const out = {};
    const k = open();
    out['Y LED’inin akımı (mavi)'] = k.I('Y');
    out['Kaynak akımı (D₀ = 1, diğer kollar kapalı)'] = Math.abs(k.I('PS1'));
    const dec = () => ['Y₀', 'Y₁', 'Y₂', 'Y₃'].map((q) => lit(k, q));
    k.set('dipswitch', { s1: true, s2: true, s3: true, s4: true });
    k.run(0.1);
    out['Etkin kod çözücü çıkışı (A₁A₀ = 11)'] = dec().indexOf(true);
    out['Aynı anda yanan kod çözücü LED’i (A₁A₀ = 11)'] = dec().filter(Boolean).length;
    out['Y çıkışının gerilimi (LED yükünde)'] = k.V('R5') + k.V('Y');
    assert.ok(lit(k, 'Y'), 'D₀ = D₁ = 1, S = 1');
    k.set('dipswitch', { s3: false });
    k.run(0.1);
    assert.ok(lit(k, 'Y'), 'D₀ = D₁ = 1, S = 0');
    return out;
  },
  'l28-mandal': (open) => {
    const out = {};
    const k = open();
    k.set('dipswitch', { s1: true, s2: false });
    k.run(0.1);
    out['Q LED’inin akımı (Q = 1)'] = k.I('Q');
    out['Q çıkışının gerilimi (LED yükünde)'] = k.V('R5') + k.V('Q');
    const fg = attach(k, 'funcgen', { waveform: 'square', freq: 10, amplitude: 2.5, offset: 2.5, duty: 50 }, [[1, 'ground', 0]]);
    fg.label = 'Saat';
    rewire(k, ['U2 (D-FF)', 2], ['dipswitch', 4], ['Saat', 0]);
    rewire(k, ['U2 (D-FF)', 1], ['dipswitch', 5], ['U2 (D-FF)', 5]);
    const sc = attach(k, 'scope', { timeDiv: 0.2, vDiv1: 5, vDiv2: 5, probe1: 1, probe2: 1 }, [[0, 'Saat', 0], [1, 'U2 (D-FF)', 4], [2, 'ground', 0]]);
    k.run(3);
    const q = square(k, 2, sc);
    out['Q_D frekansı (D = Q̅, saat 10 Hz)'] = q.f;
    out['Q_D görev oranı'] = q.duty;
    k.set('Saat', { duty: 20 });
    k.run(3);
    assert.ok(Math.abs(square(k, 2, sc).duty - 50) < 2, 'saat görev oranı %20: Q_D değişmez');
    return out;
  },
  'l28-kaydirma': (open) => {
    const out = {};
    const h = open();
    rewire(h, ['U1 (Q₀, Q₁)', 1], ['dipswitch', 7], ['U2 (Q₂, Q₃)', 8]);
    h.run(2);
    assert.ok(!['Q₀', 'Q₁', 'Q₂', 'Q₃'].some((q) => lit(h, q)), 'boş halka sayıcı başlamaz');
    const k = open();
    k.set('Saat', { freq: 10 });
    const [u1, u2] = ['U1 (Q₀, Q₁)', 'U2 (Q₂, Q₃)'];
    rewire(k, [u1, 1], ['dipswitch', 7], [u2, 7]);
    k.run(8);
    let q = square(k);
    out['Q₃ frekansı (Johnson, saat 10 Hz)'] = q.f;
    out['Q₃ görev oranı (Johnson)'] = q.duty;
    rewire(k, ['scope', 0], ['Saat', 0], [u2, 4]);
    k.run(6);
    q = square(k, 1);
    const q3 = square(k, 2);
    out['Q₂ → Q₃ gecikmesi (saat 10 Hz)'] = (((q3.first - q.first) * q.f + 10) % 1) / q.f;
    rewire(k, [u1, 1], [u2, 7], [u2, 5]);
    k.run(8);
    out['Q₃ frekansı (D₀ = Q̅₂, saat 10 Hz)'] = square(k).f;
    return out;
  },
  'l28-senkron': (open) => {
    const out = {};
    const k = open();
    k.set('Saat', { freq: 10 });
    const ff = 'U1 (D-FF)';
    k.run(6);
    out['Q₁ frekansı (mod-4, saat 10 Hz)'] = square(k).f;
    rewire(k, ['scope', 1], [ff, 8], [ff, 4]);
    k.run(6);
    out['Q₀ frekansı (mod-4, saat 10 Hz)'] = square(k).f;
    rewire(k, ['scope', 1], [ff, 4], [ff, 8]);
    rewire(k, [ff, 11], ['U2 (XOR)', 2], [ff, 4]);
    rewire(k, [ff, 1], [ff, 5], ['U3 (NOR)', 0]);
    k.run(6.5);
    const q = square(k);
    out['Q₁ frekansı (mod-3, saat 10 Hz)'] = q.f;
    out['Q₁ görev oranı (mod-3)'] = q.duty;
    return out;
  },
  'l29-bagimli': (open) => {
    const out = {};
    const k = open();
    k.set('R_f', { resistance: 20000 });
    k.run(0.1);
    out['V_ad (R_f = 20 kΩ, V_s = 3 V)'] = k.V('V_a');
    k.set('V_s', { voltage: 6 });
    k.set('Kısa devre', { closed: true });
    k.run(0.1);
    out['I_kd (R_f = 20 kΩ, V_s = 6 V)'] = Math.abs(k.I('I_kd'));
    k.set('Kısa devre', { closed: false });
    k.set('V_s', { voltage: 0 });
    k.set('Test', { closed: true });
    k.run(0.1);
    out['I_t (R_f = 20 kΩ, V_t = 1 V)'] = Math.abs(k.I('I_t'));
    k.set('R_f', { resistance: 30000 });
    k.run(0.1);
    out['R_th = V_t/I_t (R_f = 30 kΩ)'] = 1 / Math.abs(k.I('I_t'));
    return out;
  },
  'l29-ikikapili': (open) => {
    const out = {};
    const k = open();
    k.set('R_c', { resistance: 1000 });
    k.run(0.1);
    out['I₁ (kapı 2 açık)'] = Math.abs(k.I('I₁'));
    out['V₂ (kapı 2 açık)'] = k.V('V₂');
    k.set('Kısa devre', { closed: true });
    k.run(0.1);
    out['|I₂| (kapı 2 kısa devre)'] = Math.abs(k.I('I₂'));
    k.set('Kısa devre', { closed: false });
    k.set('Kaskad', { closed: true });
    k.run(0.1);
    out['V₃ (kaskad, R_c2 = 3 kΩ)'] = k.V('V₃');
    return out;
  },
  'l29-ucfaz': (open) => {
    const out = {};
    const k = open();
    const mm = (q) => k.rep(q).reading.value;
    k.set('R_A', { resistance: 2000 });
    k.run(0.5);
    out['I_N (R_A = 2 kΩ, nötr bağlı)'] = mm('I_N (V/1 Ω)');
    k.set('Nötr', { closed: false });
    k.run(0.5);
    out['V_AN′ (R_A = 2 kΩ, nötr kopuk)'] = mm('V_AN′');
    k.set('Nötr', { closed: true });
    k.set('R_A', { resistance: 500 });
    k.set('R_B', { resistance: 2000 });
    k.run(0.5);
    out['I_N (500 Ω, 2 kΩ, 1 kΩ)'] = mm('I_N (V/1 Ω)');
    k.set('FG1', { amplitude: 4 });
    k.run(0.5);
    out['V_AB (jeneratör genliği 4 V)'] = mm('V_AB');
    return out;
  },
  'l29-baglasim': (open) => {
    const out = {};
    const k = open();
    const I = () => k.rep('I (V/10 Ω)').reading.value / 10;
    k.set('T', { ratio: 0.1 });
    k.run(1);
    out['V₂ (sekonder açık, n = 0,1)'] = k.rep('V₂').reading.value;
    k.set('S_b', { toB: false });
    k.run(1);
    const a = I();
    out['Yardımlaşan seri akım (n = 0,1)'] = a;
    k.set('S_a', { toB: true });
    k.set('S_b', { toB: true });
    k.run(1);
    const b = I();
    out['Karşıt seri akım (n = 0,1)'] = b;
    out['M = (L_yard − L_karşıt)/4'] = (12 / (2 * Math.PI * 50)) * (1 / a - 1 / b) / 4;
    return out;
  },
  'l29-suzgec': (open) => {
    const out = {};
    const k = open();
    const H = (f) => {
      k.set('funcgen', { freq: f });
      k.run(1.2);
      return k.rep('V_çıkış').reading.value / k.rep('V_giriş').reading.value;
    };
    k.set('R', { resistance: 100 });
    out['|H| (30 Hz, R = 100 Ω)'] = H(30);
    out['|H| (42,3 Hz, R = 100 Ω)'] = H(42.3);
    k.set('C', { capacitance: 4.7 });
    let best = [0, 9];
    for (let f = 72; f <= 75; f += 0.2) {
      const h = H(f);
      if (h < best[1]) best = [f, h];
    }
    out['Çentik merkezi (C = 4,7 µF)'] = best[0];
    out['Çentik dibi |H| (C = 4,7 µF)'] = best[1] * 100;
    return out;
  },
  'l30-kok': (open) => {
    const out = {};
    const k = open();
    k.set('R', { resistance: 470 });
    code(k, 3, ['float R = 1000.0;', 'float R = 470.0;'], ['b - a > 0.001', 'b - a > 0.0001'], ['float v0 = 0.7;', 'float v0 = 0.8;']);
    k.run(1.5);
    out['V_D, voltmetre (R = 470 Ω)'] = k.V('VM');
    out['V_D, Newton (R = 470 Ω)'] = sn(k, /Newton: Vd = ([\d.]+)/);
    out['Diyot akımı (R = 470 Ω)'] = k.I('D');
    out['Newton adımı (v₀ = 0,8 V)'] = sn(k, /Newton: .*adim = (\d+)/);
    out['İkiye bölme adımı (durma 0,1 mV)'] = sn(k, /Ikiye bolme: .*adim = (\d+)/);
    return out;
  },
  'l30-gauss': (open) => {
    const out = {};
    const k = open();
    k.set('R6', { resistance: 1000 });
    code(k, 2, ['float R6 = 2.2;', 'float R6 = 1.0;']);
    k.run(1.5);
    out['V1 (VM1, R6 = 1 kΩ)'] = k.V('VM1');
    out['V2 (VM2, R6 = 1 kΩ)'] = k.V('VM2');
    out['V3 (VM3, R6 = 1 kΩ)'] = k.V('VM3');
    out['V3, seri monitör (Gauss)'] = sn(k, /V3 = ([\d.]+)/);
    return out;
  },
  'l30-integral': (open) => {
    const out = {};
    const k = open();
    code(k, 2, ['int NA = 4;', 'int NA = 6;']);
    k.set('FG1', { amplitude: 1.5 });
    k.run(1.5);
    out['Yamuk(6) = ∫ sin x dx'] = sn(k, /Yamuk\(6\) = ([\d.]+)/);
    out['Simpson(6) = ∫ sin x dx'] = sn(k, /Simpson\(6\) = ([\d.]+)/);
    out['RMS, seri monitör (sinüs, genlik 1,5 V)'] = sn(k, /RMS = ([\d.]+)/);
    k.set('FG1', { waveform: 'triangle', amplitude: 2 });
    k.run(1.5);
    out['RMS, multimetre (üçgen, genlik 2 V)'] = k.rep('MM1').reading.value;
    return out;
  },
  'l30-euler': (open) => {
    const out = {};
    const k = open();
    const go = (h, t) => code(k, 5, ['float adim = 0.05; ', `float adim = ${h}; `], ['float tSon = 0.1; ', `float tSon = ${t}; `]);
    go(0.02, 0.2);
    k.run(3);
    out['Euler (h = 0,02 s, t = 0,2 s)'] = sn(k, /Euler: v = (-?[\d.]+)/);
    out['Devrede ölçüm (t = 0,2 s)'] = sn(k, /Olcum: v = ([\d.]+)/);
    go(0.1, 0.2);
    k.run(0.5);
    out['RK4 (h = 0,1 s, t = 0,2 s)'] = sn(k, /RK4: v = (-?[\d.]+)/);
    go(0.16, 0.48);
    k.run(0.5);
    out['Euler (h = 0,16 s, t = 0,48 s)'] = sn(k, /Euler: v = (-?[\d.]+)/);
    return out;
  },
  'l30-egri': (open) => {
    const out = {};
    const k = open();
    k.set('NTC', { temperature: 37 });
    code(k, 5);
    k.run(1.2);
    out['ADC (NTC 37 °C)'] = sn(k, /ADC = (\d+)/);
    out['T_interp (NTC 37 °C)'] = sn(k, /T_interp = (-?[\d.]+)/);
    k.set('NTC', { temperature: 10 });
    k.run(1.2);
    out['T_dogru (NTC 10 °C)'] = sn(k, /T_dogru = (-?[\d.]+)/);
    out['T_beta (NTC 10 °C)'] = sn(k, /T_beta = (-?[\d.]+)/);
    return out;
  },
  'l31-port': (open) => {
    const out = {};
    const k = open();
    k.set('R0', { resistance: 470 });
    k.set('R_test', { resistance: 22000 });
    k.run(0.6);
    out['V_pin8 (R0 = 470 Ω, LED0 yanık)'] = k.rep('V_pin8').reading.value;
    out['LED0 akımı (R0 = 470 Ω)'] = k.I('LED0');
    out['V_pin4 (R_test = 22 kΩ)'] = k.rep('V_pin4').reading.value;
    k.set('R_test', { resistance: 4700 });
    code(k, -1, ['portb = 0b0001;', 'portb = 0b1100;'], ['  // GÖREV 1', '  portb ^= 0b0101;\n  // GÖREV 1']);
    k.run(0.6);
    out['V_pin4 (R_test = 4,7 kΩ)'] = k.rep('V_pin4').reading.value;
    out['PORTB (0b1100 ^ 0b0101)'] = sn(k, /PORTB = (\d+)/);
    assert.deepEqual(['LED0', 'LED1', 'LED2', 'LED3'].map((l) => lit(k, l)), [true, false, false, true]);
    return out;
  },
  'l31-zamanlayici': (open) => {
    const out = {};
    const k = open();
    const T = () => sn(k, /Periyot \(us\): ([\d.]+)/) * 1e-6;
    code(k, -1, ['delayMicroseconds(500)', 'delayMicroseconds(200)'], ['delayMicroseconds(500)', 'delayMicroseconds(200)']);
    k.run(1);
    out['Periyot (delayMicroseconds(200) ile)'] = T();
    const e = laEv(k).slice(-20);
    const i = e.findIndex((q) => q[1] === 1);
    out['Yüksek seviyede kalma süresi (analizör)'] = e[i + 1][0] - e[i][0];
    out['Alçak seviyede kalma süresi (analizör)'] = e[i + 2][0] - e[i + 1][0];
    code(k, 4, ['YARIM = 500', 'YARIM = 250']);
    k.run(1);
    out['Periyot (planlanan ana ekleme, YARIM = 250)'] = T();
    code(k, 4, ['YARIM = 500', 'YARIM = 100']);
    k.run(1);
    out['Frekans (planlanan ana ekleme, YARIM = 100)'] = 1 / laPeriod(k.ctx);
    return out;
  },
  'l31-kesme': (open) => {
    const out = {};
    const k = open();
    k.set('C_f', { capacitance: 2.2 });
    const sc = attach(k, 'scope', { timeDiv: 0.05, vDiv1: 1, vDiv2: 1, probe1: 10, probe2: 10 }, [[0, 'Buton emülatörü', k.pin('Buton emülatörü', '8')], [1, 'UNO (ölçen)', k.pin('UNO (ölçen)', '2')], [2, 'UNO (ölçen)', k.pin('UNO (ölçen)', 'GND')]]);
    k.run(3.3);
    out['Suzgec sayacı (C_f = 2,2 µF, 1 s)'] = sn(k, /Suzgec: (\d+)/);
    const buf = k.sim.states.get(sc.id).buf;
    // basışın ilk düşen kenarı: öncesinde en az 50 ms boyunca hat 1
    const i0 = buf.findIndex((s, i) => i > 0 && s[1] < 2.5 && buf[i - 1][1] >= 2.5 && s[2] > 4.8);
    const t0 = buf[i0][0];
    const first = buf.filter((s) => s[0] >= t0 && s[0] <= t0 + 0.0035);
    out['D2’nin ilk sıçramadaki dibi'] = Math.min(...first.map((s) => s[2]));
    out['İlk kenardan D2’nin 1,5 V’a inmesine kadar'] = buf.find((s) => s[0] > t0 && s[2] <= 1.5)[0] - t0;
    code(k, 5, ['BEKLE = 10', 'BEKLE = 5']);
    k.run(3.3);
    out['Ham sayacı (yazılımla, BEKLE = 5 ms, 1 s)'] = sn(k, /Ham: (\d+)/);
    return out;
  },
  'l31-adc': (open) => {
    const out = {};
    const k = open();
    k.set('R2', { resistance: 2200 });
    k.set('Sensör + uğultu', { amplitude: 0.1 });
    k.run(1.5);
    out['V_A0 (R2 = 2,2 kΩ)'] = k.rep('V_A0').reading.value;
    out['Kod (R2 = 2,2 kΩ)'] = sn(k, /Kod: (\d+)/);
    out['Tepe-tepe (uğultu 0,1 V, tek örnek)'] = sn(k, /Tepe-tepe: (\d+)/);
    k.set('R2', { resistance: 15000 });
    k.run(1.5);
    out['Kod (R2 = 15 kΩ)'] = sn(k, /Kod: (\d+)/);
    k.set('Sensör + uğultu', { amplitude: 0.5 });
    code(k, 5);
    k.run(3);
    assert.ok(sn(k, /Tepe-tepe: (\d+)/) <= 3, 'tam periyot ortalaması');
    return out;
  },
  'l31-uart': (open) => {
    const out = {};
    const k = open();
    const T = () => laBitTime(k.ctx);
    code(k, -1, ['BIT_US = 104', 'BIT_US = 208']);
    k.run(1);
    out['Bit süresi (BIT_US = 208)'] = T();
    out['Hız hatası (hedef 4800 baud, BIT_US = 208)'] = (T() * 4800 - 1) * 100;
    code(k, -1, ['BIT_US = 104', 'BIT_US = 196']);
    k.run(1);
    out['Bit süresi (BIT_US = 196)'] = T();
    out['Çerçeve süresi (8N1, BIT_US = 196)'] = sn(k, /Bit \(us\): ([\d.]+)/) * 10 * 1e-6;
    return out;
  },
  'l32-am': (open) => {
    const out = {};
    const k = open();
    k.set('Taşıyıcı', { amplitude: 3 });
    k.set('Alt yan bant', { amplitude: 0.6 });
    k.set('Üst yan bant', { amplitude: 0.6 });
    k.set('C', { capacitance: 0.33 });
    k.run(0.4);
    const w1 = scopeWin(k.ctx, k.scope(), 1, 0.08);
    const w2 = scopeWin(k.ctx, k.scope(), 2, 0.08);
    out['CH1 negatif tepe (A_c = 3 V, yan bant 0,6 V)'] = -w1.lo;
    out['CH1 pozitif tepe (dedektör bağlıyken)'] = w1.hi;
    out['CH2 tepe-tepe (C = 0,33 µF)'] = w2.hi - w2.lo;
    k.set('Alt yan bant', { amplitude: 0 });
    k.run(0.4);
    const w3 = scopeWin(k.ctx, k.scope(), 1, 0.08);
    out['CH1 negatif tepe (alt yan bant kapalı)'] = -w3.lo;
    return out;
  },
  'l32-kanal': (open) => {
    const out = {};
    const k = open();
    const amp = (l, f) => scopeFit(k.ctx, k.scope(), 2, f).amp;
    k.set('R', { resistance: 390 });
    k.set('C', { capacitance: 0.12 });
    k.set('İstasyon B', { amplitude: 0 });
    for (const f of [460, 500, 550]) {
      k.set('İstasyon A', { freq: f });
      k.run(0.3);
      out[`V_R tepe, ${f} Hz (C = 0,12 µF)`] = amp('R', f);
    }
    k.set('C', { capacitance: 0.068 });
    k.set('İstasyon A', { freq: 610 });
    k.run(0.3);
    out['V_R tepe, 610 Hz (C = 68 nF)'] = amp('R', 610);
    return out;
  },
  'l32-pwm': (open) => {
    const out = {};
    const k = open();
    k.set('C', { capacitance: 0.47 });
    k.set('Mesaj', { offset: 2 });
    k.run(0.5);
    const w = scopeWin(k.ctx, k.scope(), 1, 0.1);
    out['CH1 doluluk oranı (mesaj 2,0 V)'] = (w.pts.filter((s) => s[1] > 2.5).length / w.pts.length) * 100;
    const r = scopeWin(k.ctx, k.scope(), 2, 0.1);
    out['CH2 ortalaması (mesaj 2,0 V)'] = r.avg;
    k.scope().props.timeDiv = 0.0005;
    k.run(0.1);
    const q = scopeWin(k.ctx, k.scope(), 2, 0.005);
    out['CH2 dalgacığı, tepe-tepe (C = 0,47 µF)'] = q.hi - q.lo;
    k.scope().props.timeDiv = 0.02;
    k.set('Mesaj', { offset: 2.5, amplitude: 1.6, freq: 10 });
    k.run(0.8);
    out['CH2’de 10 Hz genliği (mesaj 1,6 V)'] = scopeFit(k.ctx, k.scope(), 2, 10).amp;
    return out;
  },
  'l32-fsk': (open) => {
    const out = {};
    const k = open();
    const s1 = k.part('Veri / Çıkış');
    const s2 = k.part('Tank / Zarf');
    k.set('C_t', { capacitance: 0.047 });
    k.set('Mark', { freq: 2322 });
    k.set('C_e', { capacitance: 0.1 });
    // Gecikme, kesilme anının taşıyıcı fazına göre 5 kenarlık bir döngüyle oynar: beş kenarın ortalaması alınır
    k.run(0.22);
    const d = fallDelays(k, s1);
    k.run(0.28);
    d.push(...fallDelays(k, s1).slice(-3));
    assert.equal(d.length, 5);
    const w = scopeWin(k.ctx, s2, 2, 0.2);
    const t = scopeWin(k.ctx, s2, 1, 0.2);
    out['Tank tepe gerilimi (mark, C_t = 47 nF)'] = t.hi;
    out['Zarf tepe değeri (mark, C_t = 47 nF)'] = w.hi;
    out['Düşen kenar gecikmesi (C_e = 0,1 µF)'] = d.reduce((a, x) => a + x, 0) / 5;
    assert.ok(bitAgreement(k.ctx, s1, 0.2) > 0.9, 'alıcı bitleri çözüyor');
    k.set('Veri', { amplitude: 0, offset: 0 });
    k.run(0.15);
    out['Tank tepe gerilimi (veri sürekli 0, space 900 Hz)'] = scopeWin(k.ctx, s2, 1, 0.05).hi;
    return out;
  },
  'l32-gurultu': (open) => {
    const out = {};
    const k = open();
    k.set('Sinyal', { amplitude: 1 });
    k.set('Gürültü', { amplitude: 0.2 });
    k.set('R_f', { resistance: 100000 });
    code(k, -1, ['VERI = 0x5A', 'VERI = 0x57']);
    k.run(0.15);
    const vn = k.rep('V_gürültü (RMS)').reading.value;
    out['Gürültü RMS (tepe 0,2 V)'] = vn;
    out['SNR (sinyal tepe 1 V, gürültü tepe 0,2 V)'] = 20 * Math.log10(1 / Math.SQRT2 / vn);
    out['CH2 yükselen kenar, 100 ms (R_f = 100 kΩ)'] = risingEdges(k.ctx, k.scope(), 2, 0.1);
    out['Eşlik biti (VERI = 0x57)'] = sn(k, /eslik biti: (\d)/);
    k.set('Gürültü', { amplitude: 0 });
    k.run(0.06);
    const { pts } = scopeWin(k.ctx, k.scope(), 1, 0.05);
    out['Üst eşik V_ÜE (R_f = 100 kΩ)'] = pts.find((s, i) => i > 0 && pts[i - 1][2] < 2.5 && s[2] >= 2.5)[1];
    out['Alt eşik V_AE (R_f = 100 kΩ)'] = pts.find((s, i) => i > 0 && pts[i - 1][2] >= 2.5 && s[2] < 2.5)[1];
    return out;
  },
};

// Bağıl hoşgörü; varsayılan %3
const TOL = {};

for (const [id, measure] of Object.entries(M)) {
  test(`föy ölçümleri: ${id}`, () => {
    const got = measure(() => kit(id));
    if (process.env.PRINT) console.log(id, got);
    const rows = LABS[id]?.lab.expected.slice(1) ?? [];
    if (process.env.PRINT && !rows.length) return;
    for (const name of Object.keys(got)) assert.ok(rows.some((r) => r[0] === name), `${id}: tabloda satır yok: ${name}`);
    for (const [name, , sim] of rows) {
      const cell = labNumber(sim);
      if (!cell) continue;
      assert.ok(name in got, `${id}: denetlenmeyen sayısal satır: ${name}`);
      const v = got[name];
      const tol = TOL[id]?.[name] ?? 0.03;
      assert.ok(Math.abs(v - cell.v) <= Math.abs(cell.v) * tol, `${id} "${name}": ölçülen ${v}, föyde ${sim}`);
    }
  });
}
