// Föy partisi les-d (seviye 22–26): Simülasyon sütunundaki sayılar her dersin kendi devresinde yeniden ölçülür.
// Satırlar aynı devre üzerinde sırayla çalışır: bir satırın ayarı sonrakilere kalır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import LABS from '../src/labs/les-d.js';
import { labNumber, labError } from '../src/labs/num.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { runBode, cutoff } from '../src/ui/bode.js';
import { transient, harmonics } from '../src/analysis/tran.js';
import { toleranceVars, monteCarlo } from '../src/analysis/tolerance.js';
import { scopeFit, phaseDeg } from '../src/lessons/l16.js';
import { riseInfo } from '../src/lessons/l24.js';
import { scopeStats } from '../src/lessons/l26.js';

function kit(id) {
  const c = LESSONS.find((l) => l.id === id).setup();
  const sim = new Simulation(c);
  sim.timeBudget = Infinity;
  const x = { circuit: c, sim };
  const el = (n) => c.components.find((k) => k.label === n) || c.components.find((k) => k.type === n);
  const run = (s) => { for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60); };
  const set = (n, props, s = 0) => { Object.assign(el(n).props, props); sim.changed(); if (s) run(s); };
  const code = (a, b, s) => { assert.ok(el('uno').props.code.includes(a), a); set('uno', { code: el('uno').props.code.replace(a, b) }, s); };
  const rep = (n) => sim.result.comp.get(el(n).id);
  const V = (n) => rep(n).V;
  const I = (n) => rep(n).I;
  const rd = (n) => rep(n).reading.value; // multimetre
  const buf = () => sim.states.get(el('scope').id).buf; // [t, CH1, CH2]
  /** Son s saniyenin (yoksa ekranın) örnekleri */
  const win = (ch, s = el('scope').props.timeDiv * 10) => { const b = buf(), t1 = b.at(-1)[0]; return b.filter((r) => r[0] >= t1 - s && r[ch] != null).map((r) => r[ch]); };
  const max = (ch, s) => Math.max(...win(ch, s));
  const pp = (ch, s) => max(ch, s) - Math.min(...win(ch, s));
  const amp = (ch, f) => scopeFit(x, el('scope'), ch, f).amp;
  const phase = (f) => Math.abs(phaseDeg(x, el('scope'), f));
  const st = (ch, f = 50) => scopeStats(x, el('scope'), ch, f);
  const bode = async () => cutoff(await runBode(c.toJSON(), { fgId: el('funcgen').id, scopeId: el('scope').id }));
  /** Mühendislik analizi → Geçici hal ve FFT: 10 periyot, periyot başına 200 nokta (arayüzün varsayılanı) */
  const fft = async (n, f) => {
    const dt = +(10 / f / 2000).toPrecision(3);
    const r = await transient(c, { tStop: +(10 / f).toPrecision(3), tStep: dt, outs: [{ kind: 'V', comp: el(n).id }] });
    return harmonics(r.y[0], dt, f);
  };
  return { c, sim, el, run, set, code, rep, V, I, rd, buf, win, max, pp, amp, phase, st, bode, fft, rise: () => riseInfo(x, el('scope')) };
}

const dB = (k) => 20 * Math.log10(k);
const gain = (k) => dB(k.rd('V_çıkış (RMS)') / k.rd('V_giriş (RMS)'));
const ratio = (k) => k.pp(2) / k.pp(1);
const serialF = (k) => +/f=(\d+)/.exec(k.sim.states.get(k.el('uno').id).serial.at(-1))[1];
const plateau = (k) => { const p = k.win(2).filter((v) => v > 0).sort((a, b) => a - b); return p[p.length >> 1] / 100; }; // A, 100 Ω

/** 22.1: kırmızı ucu multimetrenin başka jakına taşı */
function jack(k, t) {
  const m = k.el('A (multimetre)');
  const w = k.c.wires.find((q) => (q.a.id === m.id && q.a.t !== 1) || (q.b.id === m.id && q.b.t !== 1));
  (w.a.id === m.id ? w.a : w.b).t = t;
  k.sim.changed();
  k.run(0.2);
}

/** 23.1: son darbenin tepesi ve sonrası */
function pulse(k) {
  const b = k.buf(), w = b.filter((r) => r[0] >= b.at(-1)[0] - 1);
  return w.slice(w.reduce((m, r, j) => (r[2] > w[m][2] ? j : m), 0));
}

/** 23.4: yükselen kenardan ilk tepeye süre */
function peakTime(k) {
  const b = k.buf();
  let i = b.length - 1;
  while (i > 0 && !(b[i - 1][1] < 2.5 && b[i][1] >= 2.5 && b.at(-1)[0] - b[i][0] > 0.05)) i--;
  let m = i;
  for (let j = i; j < b.length && b[j][0] < b[i][0] + 0.05; j++) if (b[j][2] > b[m][2]) m = j;
  return (b[m][0] - b[i - 1][0]);
}

/** 26.1: CH1'in orta seviyeyi yukarı kesme sıklığı */
function ripFreq(k) {
  const b = k.buf(), w = b.filter((r) => r[0] >= b.at(-1)[0] - 0.1), v = w.map((r) => r[1]);
  const mid = (Math.max(...v) + Math.min(...v)) / 2, c = [];
  for (let i = 1; i < w.length; i++) if (w[i - 1][1] < mid && w[i][1] >= mid) c.push(w[i][0]);
  return (c.length - 1) / (c.at(-1) - c[0]);
}

const eff = (k, R) => { const v = k.rd('V₂ (RMS)'), i2 = v / R, i1 = k.rd('I₁ (V/1 Ω)'); return (100 * v * i2) / (v * i2 + i1 * i1 * 0.5 + i2 * i2 * 0.2); };
const loss = (k) => { const vc = k.st(2).avg; return (k.st(1).avg - vc) * (vc / 50 + 1.25 / 240); };
const share = (k, C2, R2, s) => { k.sim.reset(); k.set('S', { toB: false }); k.set('R2', { resistance: R2 }); k.set('C2', { capacitance: C2 }, 1); k.set('S', { toB: true }, s); return k.V('V_C2'); };

const M = {
  'l22-yukleme': {
    'V_çıkış, R1 = R2 = 470 kΩ': (k) => { k.set('R1', { resistance: 470e3 }); k.set('R2', { resistance: 470e3 }, 0.1); return k.V('V_çıkış'); },
    'V_çıkış, R1 = R2 = 4,7 MΩ': (k) => { k.set('R1', { resistance: 4.7e6 }); k.set('R2', { resistance: 4.7e6 }, 0.1); return k.V('V_çıkış'); },
    'V_çıkış, 470 kΩ + osiloskop ×1': (k) => {
      k.set('R1', { resistance: 470e3 });
      k.set('R2', { resistance: 470e3 });
      const s = k.c.addComponent('scope', {}, { x: 5, z: 9 });
      k.c.addWire({ id: s.id, t: 0 }, { id: k.el('R2').id, t: 0 });
      k.c.addWire({ id: s.id, t: 2 }, { id: k.el('R2').id, t: 1 });
      k.sim.changed();
      k.run(0.2);
      return k.V('V_çıkış');
    },
    'V_çıkış, 470 kΩ + osiloskop ×10': (k) => { k.set('scope', { probe1: 10 }, 0.2); return k.V('V_çıkış'); },
    'Akım, 4,7 Ω, 10A jakı': (k) => { k.set('R_yük', { resistance: 4.7 }, 0.2); return Math.abs(k.rd('A (multimetre)')); },
    'Akım, 4,7 Ω, VΩmA jakı': (k) => { jack(k, 0); return Math.abs(k.rd('A (multimetre)')); },
  },
  'l22-wheatstone': {
    'V_AB, 26 °C (R3 = 10 kΩ)': (k) => { k.set('R3 (ayarlı)', { resistance: 10000 }); k.set('ntc', { temperature: 26 }, 0.1); return k.V('V_AB'); },
    'V_AB, 0 °C': (k) => { k.set('ntc', { temperature: 0 }, 0.1); return k.V('V_AB'); },
    'V_AB, 60 °C, V_s = 10 V': (k) => { k.set('ntc', { temperature: 60 }, 0.1); return k.V('V_AB'); },
    'V_AB, 60 °C, V_s = 5 V': (k) => { k.set('V_s', { voltage: 5 }, 0.1); return k.V('V_AB'); },
    'Denge R3 değeri, 60 °C': (k) => {
      let lo = 100, hi = 1e4;
      for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; k.set('R3 (ayarlı)', { resistance: m }, 0.04); if (k.V('V_AB') > 0) hi = m; else lo = m; }
      return lo;
    },
  },
  'l22-belirsizlik': {
    'V_çıkış, 9,8 kΩ + 10,2 kΩ': (k) => { k.set('R1', { resistance: 9800 }); k.set('R2', { resistance: 10200 }, 0.1); return k.V('V_çıkış'); },
    'V_çıkış, 10,5 kΩ + 10,5 kΩ': (k) => { k.set('R1', { resistance: 10500 }); k.set('R2', { resistance: 10500 }, 0.1); return k.V('V_çıkış'); },
    'V_çıkış, k = 0,25 anma': (k) => { k.set('R1', { resistance: 30000 }); k.set('R2', { resistance: 10000 }, 0.1); return k.V('V_çıkış'); },
    'V_çıkış, k = 0,25, ±%5 köşesi': (k) => { k.set('R1', { resistance: 28500 }); k.set('R2', { resistance: 10500 }, 0.1); return k.V('V_çıkış'); },
    'Monte Carlo standart sapması (±%5, düzgün)': async (k) => {
      k.set('R1', { resistance: 10000 });
      k.set('R2', { resistance: 10000 });
      const vars = toleranceVars(k.c).map((v) => (v.ref === 'V_s' ? { ...v, tol: 0 } : v));
      return (await monteCarlo(k.c, { vars, out: { kind: 'V', comp: k.el('V_çıkış').id }, runs: 500, seed: 1, dist: 'uniform' })).std;
    },
  },
  'l22-osiloskop': {
    'CH2 tepeden tepeye, 400 Hz': (k) => { k.set('scope', { timeDiv: 0.001 }); k.set('funcgen', { freq: 400 }, 0.6); return k.pp(2); },
    'V_C (RMS), kayma 0': (k) => k.rd('V_C (RMS)'),
    'Faz gecikmesi, 400 Hz': (k) => k.phase(400),
    'V_C (RMS), kayma 3 V': (k) => { k.set('funcgen', { offset: 3 }, 0.8); return k.rd('V_C (RMS)'); },
    'CH2 tepeden tepeye, kayma 3 V': (k) => k.pp(2),
  },
  'l22-ikikapili': {
    'Kazanç, yüksüz, 723 Hz': (k) => { k.set('C', { capacitance: 0.22 }); k.set('funcgen', { freq: 723 }, 0.5); return gain(k); },
    'Faz gecikmesi, yüksüz, 723 Hz': (k) => k.phase(723),
    'Kazanç, yüksüz, 1447 Hz': (k) => { k.set('funcgen', { freq: 1447 }, 0.5); return gain(k); },
    'Kazanç, R_yük bağlı, 100 Hz': (k) => { k.set('switch', { closed: true }); k.set('funcgen', { freq: 100 }, 0.5); return gain(k); },
    'Kazanç, R_yük bağlı, 1447 Hz': (k) => { k.set('funcgen', { freq: 1447 }, 0.5); return gain(k); },
    'Bode taraması −3 dB frekansı, yüksüz': (k) => { k.set('switch', { closed: false }); return k.bode(); },
    'Bode taraması −3 dB frekansı, R_yük bağlı': (k) => { k.set('switch', { closed: true }); return k.bode(); },
  },

  'l23-lti': {
    'CH2 tepe değeri, 5 V darbe': (k) => { k.set('C', { capacitance: 47 }, 3.2); return k.max(2, 1); },
    'Tepeden 1/e’ye iniş süresi': (k) => { const p = pulse(k); return (p.find((r) => r[2] <= p[0][2] / Math.E)[0] - p[0][0]); },
    'Tepeden 50 ms sonraki değer': (k) => { const p = pulse(k); return p.find((r) => r[0] >= p[0][0] + 0.05)[2]; },
    'CH2 tepe değeri, 15 V darbe': (k) => { k.set('funcgen', { amplitude: 7.5, offset: 7.5 }, 3); return k.max(2, 1); },
    'Adım cevabının son değeri': (k) => { k.set('funcgen', { amplitude: 2.5, offset: 2.5, duty: 50 }, 3); return k.max(2, 1); },
  },
  'l23-fourier': {
    'V_R (RMS), 3 V sinüs, 503,3 Hz': (k) => { k.set('funcgen', { amplitude: 3 }, 0.6); return k.rd('V_R (RMS)'); },
    '1. harmonik tepesi, kare 100,7 Hz': async (k) => { k.set('funcgen', { amplitude: 5, waveform: 'square', freq: 100.7 }); k.h = (await k.fft('R', 100.7)).harmonics; return k.h[0].amp; },
    '3. harmonik tepesi, kare 100,7 Hz': (k) => k.h[2].amp,
    '5. harmonik tepesi, kare 100,7 Hz': (k) => k.h[4].amp,
    '2. harmonik tepesi, %25 darbe, 251,6 Hz': async (k) => { k.set('funcgen', { freq: 251.6, duty: 25 }); return (await k.fft('R', 251.6)).harmonics[1].amp; },
  },
  'l23-bode': {
    'Kazanç, 5 Hz': (k) => { k.set('scope', { timeDiv: 0.05 }); k.set('funcgen', { freq: 5 }, 1.5); return ratio(k); },
    'Kazanç, 30 Hz': (k) => { k.set('scope', { timeDiv: 0.01 }); k.set('funcgen', { freq: 30 }, 1); return ratio(k); },
    'Faz gecikmesi, 30 Hz': (k) => k.phase(30),
    'Kazanç, 300 Hz': (k) => { k.set('scope', { timeDiv: 0.002 }); k.set('funcgen', { freq: 300 }, 0.6); return ratio(k); },
    'Faz gecikmesi, 300 Hz': (k) => k.phase(300),
    'Kazanç, 1 kHz, R2 = 4,7 kΩ': (k) => { k.set('scope', { timeDiv: 0.001 }); k.set('R2', { resistance: 4700 }); k.set('funcgen', { freq: 1000 }, 0.6); return ratio(k); },
  },
  'l23-ikinci': {
    'CH2 tepeden tepeye, 50,3 Hz': (k) => { k.set('R', { resistance: 220 }, 1.5); return k.pp(2); },
    'CH2 tepeden tepeye, 100 Hz': (k) => { k.set('funcgen', { freq: 100 }, 1.5); return k.pp(2); },
    'Adım cevabının ilk tepesi': (k) => { k.set('scope', { timeDiv: 0.02 }); k.set('funcgen', { freq: 5, waveform: 'square' }, 1.5); return k.max(2, 0.4); },
    'İlk tepeye varış süresi': peakTime,
    'CH2 en büyük değeri, R = 1 kΩ, kare': (k) => { k.set('R', { resistance: 1000 }, 1.5); return k.max(2, 0.4); },
  },
  'l23-ornekleme': {
    'Görünen f, 35 Hz, Ts = 10 ms': (k) => { k.set('funcgen', { freq: 35 }, 3.2); return serialF(k); },
    'Görünen f, 85 Hz, Ts = 10 ms': (k) => { k.set('funcgen', { freq: 85 }, 3); return serialF(k); },
    'Görünen f, 120 Hz, Ts = 10 ms': (k) => { k.set('funcgen', { freq: 120 }, 3); return serialF(k); },
    'Görünen f, 120 Hz, Ts = 4 ms': (k) => { k.code('Ts = 10', 'Ts = 4', 3); return serialF(k); },
    'Görünen f, 190 Hz, Ts = 4 ms': (k) => { k.set('funcgen', { freq: 190 }, 3); return serialF(k); },
  },

  'l24-gauss': {
    'V_C1, dolu': (k) => { k.set('V', { voltage: 12 }, 1); return k.V('V_C1'); },
    'V_son, C2 = 47 µF': (k) => share(k, 47, 470, 1),
    'V_son, C2 = 220 µF': (k) => share(k, 220, 470, 1.5),
    'Isıya dönüşen enerji, C2 = 220 µF': (k) => 0.5 * 100e-6 * 144 - 0.5 * 320e-6 * k.V('V_C2') ** 2,
    'CH2’nin %63’e çıkış süresi, R2 = 4,7 kΩ': (k) => {
      const s = k.c.addComponent('scope', { timeDiv: 0.1, probe1: 10, probe2: 10 }, { x: 5, z: 9 });
      k.c.addWire({ id: s.id, t: 0 }, { id: k.el('C1').id, t: 0 });
      k.c.addWire({ id: s.id, t: 1 }, { id: k.el('C2').id, t: 0 });
      k.c.addWire({ id: s.id, t: 2 }, { id: k.el('C1').id, t: 1 });
      k.sim.reset();
      k.set('S', { toB: false });
      k.set('R2', { resistance: 4700 }, 1);
      const t0 = k.sim.time;
      k.set('S', { toB: true }, 2.2);
      const v = k.max(2, 0.5) * (1 - Math.exp(-1));
      return (k.buf().find((r) => r[0] >= t0 && r[2] >= v)[0] - t0);
    },
  },
  'l24-ampere': {
    'v_R son değeri': (k) => { k.set('R', { resistance: 220 }, 1.2); return k.rise().v1; },
    'τ, L = 2 H': (k) => k.rise().tau,
    'τ, L = 4 H': (k) => { k.set('L', { inductance: 4000 }, 1.2); return k.rise().tau; },
    'τ’dan bulunan endüktans, L = 4 H': (k) => k.rise().tau * 280,
    'Depolanan enerji, L = 4 H': (k) => 0.5 * 4 * (k.rise().v1 / 220) ** 2,
  },
  'l24-faraday': {
    'I_DC, R_s = 220 Ω': (k) => { k.set('R_s', { resistance: 220 }, 1.5); return k.I('I_DC'); },
    'V_s, DC kararlı hâl': (k) => k.rd('V_s (RMS)'),
    'V_s, n = 1, 1 kΩ yük': (k) => { k.set('S', { toB: true }); k.set('transformer', { ratio: 1 }, 2); return k.rd('V_s (RMS)'); },
    'V_s, n = 0,1, 1 kΩ yük': (k) => { k.set('transformer', { ratio: 0.1 }, 2); return k.rd('V_s (RMS)'); },
    'V_s, n = 1, 22 Ω yük': (k) => { k.set('R_yük', { resistance: 22, ratedPower: 10 }); k.set('transformer', { ratio: 1 }, 2); return k.rd('V_s (RMS)'); },
  },
  'l24-lorentz': {
    'I_bobin, 5 V': (k) => { k.set('V_bobin', { voltage: 5 }); k.set('V_güç', { voltage: 9 }, 0.3); return k.I('I_bobin'); },
    'I_EM, V_güç = 9 V': (k) => k.I('I_EM'),
    'Elektromıknatısın gücü, 9 V': (k) => k.rep('EM').P,
    'Rölenin bıraktığı V_bobin': (k) => { let v = 2; for (; v > 1; v = +(v - 0.02).toFixed(2)) { k.set('V_bobin', { voltage: v }, 0.05); if (k.I('I_EM') < 0.01) break; } return v; },
    'V_Hall, mıknatıs yakın': (k) => {
      // eşik satırı: 6 V'ta akım 0,15 A'in hemen altında, mıknatıs tutmaz
      k.set('V_bobin', { voltage: 5 });
      k.set('V_güç', { voltage: 6 }, 0.3);
      assert.equal(k.rep('EM').holding, false);
      k.set('V_güç', { voltage: 9 });
      k.set('Hall', { magnet: true }, 0.3);
      assert.equal(k.rep('EM').holding, true);
      return k.V('V_Hall');
    },
  },
  'l24-maxwell': {
    'Akımın tepe değeri, sinüs 500 Hz, 220 nF': (k) => { k.set('C', { capacitance: 0.22 }); k.set('scope', { timeDiv: 0.001 }); k.set('funcgen', { freq: 500 }, 0.3); return k.amp(2, 500) / 100; },
    'Faz (CH2, CH1’den önde), 500 Hz, 220 nF': (k) => k.phase(500),
    'Akım basamağı, üçgen 500 Hz, 100 nF': (k) => { k.set('C', { capacitance: 0.1 }); k.set('funcgen', { waveform: 'triangle' }, 0.4); return plateau(k); },
    'Akım basamağı, üçgen 250 Hz, 100 nF': (k) => { k.set('funcgen', { freq: 250 }, 0.4); return plateau(k); },
  },

  'l25-trafo': {
    'Boşta I₀, 60 Hz': (k) => { k.set('acsource', { freq: 60 }, 9); return k.rd('I₁ (V/1 Ω)'); },
    'Boşta V₂': (k) => k.rd('V₂ (RMS)'),
    'V₂, R_yük = 22 Ω': (k) => { k.set('acsource', { freq: 50 }); k.set('R_yük', { resistance: 22 }); k.set('switch', { closed: true }, 9); return k.rd('V₂ (RMS)'); },
    'I₁, R_yük = 22 Ω': (k) => k.rd('I₁ (V/1 Ω)'),
    'Verim, R_yük = 22 Ω': (k) => eff(k, 22),
    'V₂, R_yük = 3,3 Ω': (k) => { k.set('R_yük', { resistance: 3.3 }, 5); return k.rd('V₂ (RMS)'); },
    'Verim, R_yük = 3,3 Ω': (k) => eff(k, 3.3),
  },
  'l25-zitemk': {
    'Kalkış akımı': (k) => { k.set('V', { voltage: 3 }); k.set('Şalter', { closed: true }); k.t0 = k.sim.time; k.sim.advance(1 / 60); return k.I('I_a'); },
    'Mekanik zaman sabiti': (k) => { while (k.V('E (zıt EMK)') < 2.85 * (1 - Math.exp(-1))) k.sim.advance(1 / 60); return k.sim.time - k.t0; },
    'Kararlı I_a, R_B = 47,5 Ω': (k) => { k.run(9); return k.I('I_a'); },
    'Zıt EMK, R_B = 47,5 Ω': (k) => k.V('E (zıt EMK)'),
    'Kararlı I_a, R_B = 22 Ω': (k) => { k.set('R_B', { resistance: 22 }, 9); return k.I('I_a'); },
    'Zıt EMK, R_B = 22 Ω': (k) => k.V('E (zıt EMK)'),
  },
  'l25-hizmoment': {
    'I_a, 9 V, R_yük = 15 Ω': (k) => { k.set('V', { voltage: 9 }); k.set('R_yük', { resistance: 15 }, 1.5); return k.I('I_a'); },
    'E, 9 V, R_yük = 15 Ω': (k) => k.V('E (zıt EMK)'),
    'I_a, 9 V, R_yük = 6,8 Ω': (k) => { k.set('R_yük', { resistance: 6.8 }, 1.5); return k.I('I_a'); },
    'E, 9 V, R_yük = 6,8 Ω': (k) => k.V('E (zıt EMK)'),
    'E, 9 V, 6,8 Ω, R_a = 4 Ω': (k) => { k.set('R_a', { resistance: 4 }, 1.5); return k.V('E (zıt EMK)'); },
    'Mekanik güç, 6 V, R_yük = 2 Ω': (k) => { k.set('R_a', { resistance: 2 }); k.set('V', { voltage: 6 }); k.set('R_yük', { resistance: 2 }, 1.5); return k.V('E (zıt EMK)') * k.I('I_a'); },
    'Mekanik güç, 6 V, R_yük = 4 Ω': (k) => { k.set('R_yük', { resistance: 4 }, 1.5); return k.V('E (zıt EMK)') * k.I('I_a'); },
  },
  'l25-pwm': {
    'V_ort, hiz = 64': (k) => { k.set('M', { resistance: 10 }); k.code('hiz = 128', 'hiz = 64', 1); return k.rd('V_ort'); },
    'I_ort, hiz = 64': (k) => k.I('I_ort'),
    'V_ort, hiz = 230': (k) => { k.code('hiz = 64', 'hiz = 230', 1.2); return k.rd('V_ort'); },
    'I_ort, hiz = 230': (k) => k.I('I_ort'),
    'Motorda ortalama güç, hiz = 230': (k) => k.rep('M').P,
  },
  'l25-bldc': {
    'Devir, %35 gaz': (k) => { k.run(2.5); k.set('Gaz', { position: 35 }, 2.5); return k.rep('bldc').rpm; },
    'Motor akımı, %35 gaz': (k) => k.rep('bldc').I,
    'Pil akımı, %35 gaz': (k) => k.rep('esc').I,
    'Devir, %70 gaz': (k) => { k.set('Gaz', { position: 70 }, 2.5); return k.rep('bldc').rpm; },
    'Motor akımı, %70 gaz': (k) => k.rep('bldc').I,
    'Motor akımı, %35 gaz, 3×3×3 pervane': (k) => { k.set('bldc', { prop: 'p3' }); k.set('Gaz', { position: 35 }, 2.5); return k.rep('bldc').I; },
    'Devir, %35 gaz, 1750KV': (k) => { k.set('bldc', { prop: 'p5', motor: 'm2207b' }, 2.5); return k.rep('bldc').rpm; },
    'Motor akımı, %35 gaz, 1750KV': (k) => k.rep('bldc').I,
  },

  'l26-dogrultucu': {
    'V_ort, yarım dalga, 50 Hz': (k) => { k.set('acsource', { vrms: 12 }, 7); return k.rd('V_ort (DC)'); },
    'V_rms, yarım dalga': (k) => k.rd('V_rms (true-RMS)'),
    'CH1 en büyük değer': (k) => k.max(1),
    'V_ort, tam dalga, 60 Hz': (k) => { k.set('switch', { closed: true }); k.set('acsource', { freq: 60 }, 7); return k.rd('V_ort (DC)'); },
    'V_rms, tam dalga': (k) => k.rd('V_rms (true-RMS)'),
    'Dalgalanma frekansı, 60 Hz kaynak': ripFreq,
  },
  'l26-filtre': {
    'V_maks, 220 Ω, 470 µF': (k) => { k.set('R_yük', { resistance: 220 }, 2); return k.max(1); },
    'ΔV (osiloskop), 220 Ω, 470 µF': (k) => k.pp(1),
    'ΔV (Geçici hal, 100 µs adım), 220 Ω, 470 µF': async (k) => {
      const y = (await transient(k.c, { tStop: 0.4, tStep: 1e-4, outs: [{ kind: 'V', comp: k.el('C').id }] })).y[0].slice(-400);
      return Math.max(...y) - Math.min(...y);
    },
    'Köprü akımının tepesi, 220 Ω, 470 µF': (k) => k.pp(2),
    'V_maks, 100 Ω, 1000 µF': (k) => { k.set('R_yük', { resistance: 100 }); k.set('C', { capacitance: 1000 }, 2); return k.max(1); },
    'Köprü akımının tepesi, 100 Ω, 1000 µF': (k) => k.pp(2),
  },
  'l26-scr': {
    'V_ort, α = 30°': (k) => { k.set('funcgen', { offset: 4 }, 8); return k.rd('V_ort (DC)'); },
    'V_rms, α = 30°': (k) => k.rd('V_rms (true-RMS)'),
    'V_ort, α = 60°': (k) => { k.set('funcgen', { offset: 2.5 }, 8); return k.rd('V_ort (DC)'); },
    'V_rms, α = 60°': (k) => k.rd('V_rms (true-RMS)'),
    'V_ort, α = 120°': (k) => { k.set('funcgen', { offset: -0.5 }, 8); return k.rd('V_ort (DC)'); },
    'V_rms, α = 120°': (k) => k.rd('V_rms (true-RMS)'),
  },
  'l26-isil': {
    'V_ç, R2 = 1,5 kΩ': (k) => { k.set('R2', { resistance: 1500 }); k.set('R_yük', { resistance: 50 }, 2); return k.st(2).avg; },
    'V_g ortalaması, 24 V trafo': (k) => k.st(1).avg,
    'Regülatör kaybı, 24 V trafo': loss,
    'V_g ortalaması, 12 V trafo': (k) => { k.set('acsource', { vrms: 12 }, 2); return k.st(1).avg; },
    'Regülatör kaybı, 12 V trafo': loss,
    'V_g’nin en küçük değeri, 12 V trafo': (k) => k.st(1).min,
  },
  'l26-evirici': {
    'V_yük (RMS), V_DC = 9 V': (k) => { k.set('V_DC', { voltage: 9 }, 1); return k.rd('V_yük (RMS)'); },
    'v_R 1. harmonik tepesi, L = 1 mH': async (k) => { k.h = (await k.fft('R_yük', 50)).harmonics; return k.h[0].amp; },
    'v_R 3. harmonik tepesi, L = 1 mH': (k) => k.h[2].amp,
    'v_R 5. harmonik tepesi, L = 1 mH': (k) => k.h[4].amp,
    'v_R en büyük değer, L = 200 mH': (k) => { k.set('L', { inductance: 200 }, 1.2); return k.st(2).max; },
    'Akım THD’si, L = 200 mH': async (k) => (await k.fft('R_yük', 50)).thd * 100,
  },
};

// Kuram ile simülasyonun %5'ten çok ayrıldığı satırlar; nedeni föyün kuram bölümünde yazılı (0,5 ms'lik zaman adımı)
const WIDE = { 'l26-filtre': ['ΔV (osiloskop), 220 Ω, 470 µF'] };

test('les-d: 25 ders tam', () => {
  const want = LESSONS.filter((l) => /^l2[2-6]-/.test(l.id)).map((l) => l.id);
  assert.equal(want.length, 25);
  assert.deepEqual(Object.keys(LABS).sort(), [...want].sort());
  assert.deepEqual(Object.keys(M).sort(), [...want].sort());
});

for (const [id, rows] of Object.entries(M)) {
  test(`${id}: Simülasyon sütunu yeniden ölçülür`, async () => {
    const table = LABS[id].lab.expected.slice(1);
    const numeric = table.filter((r) => labNumber(r[2]) != null);
    assert.deepEqual(Object.keys(rows), numeric.map((r) => r[0]), 'her sayısal satırın ölçümü var, sıra aynı');
    const k = kit(id);
    for (const [name, theory, cell] of numeric) {
      const v = await rows[name](k);
      const want = labNumber(cell).v; // temel birimde
      if (want === 0) assert.ok(Math.abs(v) < 0.005, `${name}: föyde 0, ölçülen ${v}`);
      else assert.ok(Math.abs(v / want - 1) <= 0.015, `${name}: föyde ${cell}, ölçülen ${v}`);
      const e = labError(theory, cell);
      if (e != null && !WIDE[id]?.includes(name)) assert.ok(Math.abs(e) <= 5, `${name}: kuram ${theory} – simülasyon ${cell} farkı %${e.toFixed(1)}`);
    }
  });
}
