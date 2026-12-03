// Ölçü ve test aletleri: sinyal jeneratörü, AC kaynak, transformatör, köprü diyot, multimetre, osiloskop.
import { twoTerm, diodeParams, diodeIV, stampDiode } from './util.js';

const BRIDGE_D = diodeParams({ vf: 0.75, ifwd: 0.5, n: 1.9 });

export function wave(kind, phase, duty = 0.5) {
  const p = phase - Math.floor(phase);
  switch (kind) {
    case 'square':
      return p < duty ? 1 : -1;
    case 'triangle':
      return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
    case 'saw':
      return 2 * p - 1;
    default:
      return Math.sin(2 * Math.PI * p);
  }
}

function snapI(I) {
  return Math.abs(I) < 1e-9 ? 0 : I;
}

/** Zamana bağlı voltaj kaynağı (+ uç 0, − uç 1), seri iç dirençli. */
function timeSource({ value, freq, rInt }) {
  return {
    dynamic: true,
    branches: () => 1,
    internalNodes: () => 1,
    sourceNeg: 1,
    maxFreq: (c) => freq(c),
    source: (c) => value(c, 0.25 / Math.max(freq(c), 1e-9)),
    stamp(ctx, c, st, e) {
      const [p, n] = e.nodes;
      const inner = e.internal[0];
      ctx.g(p, inner, 1 / rInt(c));
      ctx.vsrc(e.branches[0], inner, n, value(c, ctx.time || 0));
    },
    report(c, st, S) {
      const out = snapI(-S.br(0));
      const V = S.v(0) - S.v(1);
      return { V, I: -out, P: V * out, output: out };
    },
  };
}


export const PARTS = [
  {
    type: 'funcgen',
    name: 'Sinyal jeneratörü',
    prefix: 'FG',
    category: 'Ölçü',
    desc: 'Sinüs, kare, üçgen veya testere dişi sinyal üretir (50 Ω çıkış). Osiloskopla birlikte filtre ve kondansatör deneyleri için idealdir.',
    terminals: twoTerm(1.5, ['Çıkış', 'GND']),
    defaults: () => ({ waveform: 'sine', freq: 50, amplitude: 5, offset: 0, duty: 50 }),
    schema: [
      { key: 'waveform', label: 'Dalga', kind: 'select', options: [['sine', 'Sinüs'], ['square', 'Kare'], ['triangle', 'Üçgen'], ['saw', 'Testere']] },
      { key: 'freq', label: 'Frekans', kind: 'number', unit: 'Hz', min: 0.1, max: 5000, log: [-1, 3.7] },
      { key: 'amplitude', label: 'Genlik (tepe)', kind: 'number', unit: 'V', min: 0, max: 20, slider: [0, 20, 0.1] },
      { key: 'offset', label: 'DC kayma', kind: 'number', unit: 'V', min: -20, max: 20, slider: [-10, 10, 0.1] },
      { key: 'duty', label: 'Görev oranı', kind: 'number', unit: '%', min: 1, max: 99, slider: [1, 99, 1], when: (c) => c.props.waveform === 'square' },
    ],
    ...timeSource({
      value: (c, t) => c.props.offset + c.props.amplitude * wave(c.props.waveform, c.props.freq * t, (c.props.duty ?? 50) / 100),
      freq: (c) => c.props.freq,
      rInt: () => 50,
    }),
  },
  {
    type: 'acsource',
    name: 'AC kaynak (şebeke)',
    prefix: 'AC',
    category: 'Kaynaklar',
    desc: 'Alternatif akım kaynağı (50 Hz sinüs). 12/24 V güvenli trafo çıkışı ya da 230 V şebeke. 230 V gerçek hayatta tehlikelidir!',
    terminals: twoTerm(1.5, ['L', 'N']),
    defaults: () => ({ vrms: 12, freq: 50 }),
    schema: [
      { key: 'vrms', label: 'Gerilim (RMS)', kind: 'select', options: [[6, '6 V'], [12, '12 V'], [24, '24 V'], [230, '230 V (şebeke)']] },
      { key: 'freq', label: 'Frekans', kind: 'select', options: [[50, '50 Hz'], [60, '60 Hz']] },
    ],
    ...timeSource({
      value: (c, t) => c.props.vrms * Math.SQRT2 * Math.sin(2 * Math.PI * c.props.freq * t),
      freq: (c) => c.props.freq,
      rInt: () => 0.2,
    }),
    source: (c) => c.props.vrms,
    warn: (c) => (c.props.vrms >= 230 ? `${c.label}: 230 V şebeke gerilimi gerçek hayatta öldürücüdür — yalnızca simülasyonda dene!` : null),
  },
  {
    type: 'transformer',
    name: 'Transformatör',
    prefix: 'T',
    category: 'Pasif',
    desc: 'AC gerilimi sarım oranıyla düşürür/yükseltir. DC’yi geçirmez (primer kısa devre gibi davranır).',
    terminals: [
      { x: -1.5, z: -1, name: 'Primer 1' },
      { x: -1.5, z: 1, name: 'Primer 2' },
      { x: 1.5, z: -1, name: 'Sekonder 1' },
      { x: 1.5, z: 1, name: 'Sekonder 2' },
    ],
    dynamic: true,
    defaults: () => ({ ratio: 0.1 }),
    schema: [
      {
        key: 'ratio',
        label: 'Sarım oranı (Ns/Np)',
        kind: 'select',
        options: [
          [0.0261, '230 V → 6 V'],
          [0.0522, '230 V → 12 V'],
          [0.1, '10:1'],
          [0.5, '2:1'],
          [1, '1:1 (yalıtım)'],
          [2, '1:2 (yükseltici)'],
        ],
      },
    ],
    internalNodes: () => 2,
    branches: () => 1,
    initState: () => ({ im: 0 }),
    stamp(ctx, c, st, e) {
      const [p1, p2, s1, s2] = e.nodes;
      const [pi, si] = e.internal;
      const k = c.props.ratio;
      ctx.g(p1, pi, 1 / 0.5);
      ctx.g(s1, si, 1 / 0.2);
      // sargılar arası yalıtım direnci (~100 MΩ): yalıtık sekonderin ortak mod gerilimi tanımlı olsun
      // (yoksa yalnızca sızıntılarla belirlenir ve Newton yuvarlama gürültüsünde gezinir)
      ctx.g(s2, p2, 1e-8);
      // mıknatıslanma endüktansı (2 H) primerde
      if (ctx.dt) {
        const G = ctx.dt / 2;
        ctx.g(pi, p2, G);
        ctx.i(pi, p2, st.im);
      } else ctx.g(pi, p2, 1e3);
      // ideal trafo: V(si) − V(s2) = k (V(pi) − V(p2)); Ip = −k Is
      const br = e.branches[0];
      ctx.addA(br, si, 1);
      ctx.addA(br, s2, -1);
      ctx.addA(br, pi, -k);
      ctx.addA(br, p2, k);
      ctx.addA(si, br, 1);
      ctx.addA(s2, br, -1);
      ctx.addA(pi, br, -k);
      ctx.addA(p2, br, k);
    },
    commit(c, st, S, dt) {
      st.im += (dt / 2) * (S.int(0) - S.v(1));
    },
    report(c, st, S) {
      const Vp = S.v(0) - S.v(1);
      const Vs = S.v(2) - S.v(3);
      const Is = snapI(-S.br(0));
      return { V: Vs, I: Is, P: Math.abs(Vs * Is), Vp };
    },
  },
  {
    type: 'bridge',
    name: 'Köprü diyot',
    prefix: 'BR',
    category: 'Yarı iletken',
    desc: 'Dört diyotlu tam dalga doğrultucu: AC girişi tek yönlü (+/−) gerilime çevirir.',
    terminals: [
      { x: -1, z: 0, name: '+' },
      { x: -0.5, z: 0, name: '~' },
      { x: 0.5, z: 0, name: '~' },
      { x: 1, z: 0, name: '−' },
    ],
    nonlinear: true,
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const [pos, a1, a2, neg] = e.nodes;
      stampDiode(ctx, a1, pos, st, 'd1', BRIDGE_D);
      stampDiode(ctx, a2, pos, st, 'd2', BRIDGE_D);
      stampDiode(ctx, neg, a1, st, 'd3', BRIDGE_D);
      stampDiode(ctx, neg, a2, st, 'd4', BRIDGE_D);
    },
    report(c, st, S) {
      const I = diodeIV(S.v(1) - S.v(0), BRIDGE_D).I + diodeIV(S.v(2) - S.v(0), BRIDGE_D).I;
      const V = S.v(0) - S.v(3);
      return { V, I: snapI(I), P: Math.abs(I) * 1.5 };
    },
  },
  {
    type: 'multimeter',
    name: 'Multimetre',
    prefix: 'MM',
    category: 'Ölçü',
    desc: 'Dijital multimetre: DC/AC gerilim, akım (seri bağla), direnç (devre enerjisizken) ve süreklilik (bip) ölçer.',
    terminals: twoTerm(1, ['V/Ω/mA (+)', 'COM (−)']),
    dynamic: true,
    defaults: () => ({ mode: 'vdc' }),
    schema: [
      {
        key: 'mode',
        label: 'Kademe',
        kind: 'select',
        options: [
          ['vdc', 'V ⎓ (DC gerilim)'],
          ['vac', 'V ∿ (AC gerilim, RMS)'],
          ['a', 'A (akım — seri bağla)'],
          ['ohm', 'Ω (direnç)'],
          ['cont', '🔊 Süreklilik'],
        ],
      },
    ],
    initState: () => ({ sq: [], rms: 0 }),
    stamp(ctx, c, st, e) {
      const [p, n] = e.nodes;
      const m = c.props.mode;
      if (m === 'a') ctx.g(p, n, 1 / 0.1);
      else if (m === 'ohm' || m === 'cont') {
        ctx.g(p, n, 1e-8);
        ctx.i(n, p, 1e-3); // ölçüm akımı + uçtan dışarı çıkar
      } else ctx.g(p, n, 1e-7);
    },
    commit(c, st, S, dt) {
      const v = S.v(0) - S.v(1);
      st.sq.push([v * v, dt]);
      let T = 0;
      for (const [, d] of st.sq) T += d;
      while (T > 0.1 && st.sq.length > 1) T -= st.sq.shift()[1];
      st.rms = Math.sqrt(st.sq.reduce((s, [q, d]) => s + q * d, 0) / Math.max(T, 1e-12));
    },
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const m = c.props.mode;
      let reading;
      let I = 0;
      if (m === 'vdc') reading = { value: V, unit: 'V' };
      else if (m === 'vac') reading = { value: st.rms, unit: 'V~' };
      else if (m === 'a') {
        I = snapI(V / 0.1);
        reading = { value: I, unit: 'A' };
      } else {
        const R = V / 1e-3;
        reading = R > 2e6 || R < -1 ? { value: null, unit: 'Ω' } : { value: Math.max(0, R), unit: 'Ω' };
      }
      return { V, I, P: 0, reading, beep: m === 'cont' && V >= 0 && V / 1e-3 < 50 };
    },
    warn: (c, st, r) => (c.props.mode === 'ohm' && r.V < -0.05 ? `${c.label}: direnç ölçerken devrede enerji var — ölçüm yanlış olur.` : null),
  },
  {
    type: 'scope',
    name: 'Osiloskop',
    prefix: 'OSC',
    category: 'Ölçü',
    desc: 'İki kanallı osiloskop: gerilimin zamanla değişimini çizer. CH1/CH2 ölçülecek noktalara, GND devrenin eksi ucuna bağlanır. Seçince büyük ekran açılır.',
    terminals: [
      { x: -1.5, z: 1.5, name: 'CH1' },
      { x: 0, z: 1.5, name: 'CH2' },
      { x: 1.5, z: 1.5, name: 'GND' },
    ],
    dynamic: true,
    prunable: true,
    defaults: () => ({ timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }),
    schema: [
      { key: 'timeDiv', label: 'Zaman / bölme', kind: 'select', options: [[0.0005, '0,5 ms'], [0.001, '1 ms'], [0.002, '2 ms'], [0.005, '5 ms'], [0.01, '10 ms'], [0.02, '20 ms'], [0.05, '50 ms'], [0.1, '100 ms'], [0.2, '200 ms'], [0.5, '0,5 s']] },
      { key: 'vDiv1', label: 'CH1 V / bölme', kind: 'select', options: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].map((v) => [v, `${String(v).replace('.', ',')} V`]) },
      { key: 'vDiv2', label: 'CH2 V / bölme', kind: 'select', options: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].map((v) => [v, `${String(v).replace('.', ',')} V`]) },
    ],
    initState: () => ({ buf: [], head: 0 }),
    stamp(ctx, c, st, e) {
      const [a, b, g] = e.nodes;
      ctx.g(a, g, 1e-6);
      ctx.g(b, g, 1e-6);
    },
    commit(c, st, S, dt) {
      const t = (st.t || 0) + dt;
      st.t = t;
      const v1 = S.floating(0) ? null : S.v(0) - S.v(2);
      const v2 = S.floating(1) ? null : S.v(1) - S.v(2);
      st.buf.push([t, v1, v2]);
      // 10 bölmelik pencerenin 3 katını tut
      const keep = c.props.timeDiv * 30;
      while (st.buf.length > 2 && (t - st.buf[0][0] > keep || st.buf.length > 30000)) st.buf.shift();
    },
    report(c, st, S) {
      return { V: S.v(0) - S.v(2), I: 0, P: 0, V2: S.v(1) - S.v(2) };
    },
  },
];

// ---------------------------------------------------------------- mantık analizörü

const LA_CH = 8;
PARTS.push({
  type: 'logic8',
  name: 'Mantık analizörü (8 kanal)',
  prefix: 'LA',
  category: 'Ölçü',
  desc: '8 dijital kanalın zamanla değişimini çizer. Kodla yazılan hızlı sinyaller (shiftOut, servo darbeleri) bile kaydedilir. Seçince zamanlama diyagramı açılır.',
  terminals: [...Array.from({ length: LA_CH }, (_, i) => ({ x: -2 + i * 0.5, z: 1.5, name: `D${i}` })), { x: 2.5, z: 1.5, name: 'GND' }],
  dynamic: true,
  prunable: true,
  defaults: () => ({ timeDiv: 0.01 }),
  schema: [
    {
      key: 'timeDiv',
      label: 'Zaman / bölme',
      kind: 'select',
      options: [[0.0001, '0,1 ms'], [0.0005, '0,5 ms'], [0.001, '1 ms'], [0.005, '5 ms'], [0.01, '10 ms'], [0.05, '50 ms'], [0.1, '100 ms'], [0.5, '0,5 s']],
    },
  ],
  initState: () => ({ ev: [], lv: Array(LA_CH).fill(null) }),
  edgeInputs: () => Array.from({ length: LA_CH }, (_, i) => i),
  onEdge(c, st, t, level, sim, time) {
    record(st, t, level, time ?? sim.time);
  },
  stamp(ctx, c, st, e) {
    for (let i = 0; i < LA_CH; i++) ctx.g(e.nodes[i], e.nodes[LA_CH], 1e-7);
  },
  commit(c, st, S, dt) {
    st.t = (st.t || 0) + dt;
    for (let i = 0; i < LA_CH; i++) {
      if (S.floating(i)) continue;
      const v = S.v(i) - S.v(LA_CH);
      const lv = v > 2 ? 1 : v < 0.8 ? 0 : st.lv[i];
      record(st, i, lv, st.simTime ?? st.t);
    }
  },
  tick(c, st, sim, t) {
    st.simTime = t;
  },
  report(c, st) {
    return { V: 0, I: 0, P: 0, levels: st.lv.slice() };
  },
});

function record(st, ch, lv, time) {
  if (lv == null || st.lv[ch] === lv) return;
  st.lv[ch] = lv;
  st.ev.push([time, ch, lv]);
  if (st.ev.length > 20000) st.ev.splice(0, st.ev.length - 20000);
}
