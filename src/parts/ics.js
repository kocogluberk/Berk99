// Entegre devreler: 555, LM358, 74HC mantık kapıları, 74HC595, regülatörler, optokuplör, mantık probu.
import { twoTerm, tagTerms, POST_Y, diodeParams, diodeIV, stampDiode, stampNumeric, softmin, softmax, clamp } from './util.js';
import { dip, stampOut, supplyV, inLevel, sameOut } from './digital.js';

function snapI(I) {
  return Math.abs(I) < 1e-9 ? 0 : I;
}

// ---------------------------------------------------------------- NE555

const P555 = dip(['GND', 'TRIG', 'OUT', 'RESET', 'CTRL', 'THR', 'DIS', 'VCC']);
const NE555 = {
  type: 'ne555',
  name: '555 zamanlayıcı',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Klasik zamanlayıcı entegresi. Astable (yanıp sönen) veya monostable (tek atım) devrelerde kullanılır. f ≈ 1,44 / ((R1 + 2·R2)·C).',
  terminals: P555,
  defaults: () => ({}),
  initState: () => ({ q: 0 }),
  internalNodes: () => 1,
  stamp(ctx, c, st, e) {
    const [gnd, , out, , ctrl, , dis, vcc] = e.nodes;
    const m = e.internal[0];
    ctx.g(vcc, ctrl, 1 / 5000);
    ctx.g(ctrl, m, 1 / 5000);
    ctx.g(m, gnd, 1 / 5000);
    ctx.g(vcc, gnd, 1 / 1500); // ~3 mA iç tüketim (5 V'ta)
    ctx.g(out, st.q ? vcc : gnd, 1 / 8);
    if (!st.q) ctx.g(dis, gnd, 1 / 8);
  },
  report(c, st, S) {
    const vcc = S.v(7) - S.v(0);
    const vout = S.v(2) - S.v(0);
    return { V: vout, I: 0, P: 0, q: st.q, vcc, upper: S.v(4) - S.v(0), lower: S.int(0) - S.v(0) };
  },
  check(c, st, r, S) {
    if (r.vcc < 3) {
      if (st.q) {
        st.q = 0;
        return true;
      }
      return false;
    }
    const trig = S.v(1) - S.v(0);
    const thr = S.v(5) - S.v(0);
    const reset = S.floating(3) ? r.vcc : S.v(3) - S.v(0);
    let q = st.q;
    if (reset < 0.7) q = 0;
    else if (trig < r.lower) q = 1;
    else if (thr > r.upper) q = 0;
    if (q !== st.q) {
      st.q = q;
      return true;
    }
    return false;
  },
};

// ---------------------------------------------------------------- LM358

const PLM = dip(['OUT1', 'IN1−', 'IN1+', 'GND', 'IN2+', 'IN2−', 'OUT2', 'VCC']);
const A_OL = 2e4;
const R_OUT = 20;

function opampCurrents(vout, vp, vn, vcc, vgnd) {
  const hi = vcc - 1.5;
  const lo = vgnd + 0.02;
  const span = Math.max(hi - lo, 0.1);
  const u = (A_OL * (vp - vn)) / span;
  const target = lo + span * 0.5 * (1 + Math.tanh(u));
  const Iout = (vout - target) / R_OUT; // çıkıştan elemana giren
  const src = Math.max(0, -Iout);
  const sink = Math.max(0, Iout);
  const iq = (vcc - vgnd) / 10000; // ~0,5 mA
  return [Iout, 0, 0, src + iq, -sink - iq];
}

const LM358 = {
  type: 'lm358',
  name: 'Op-amp (LM358, çift)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Çift işlemsel yükselteç. Karşılaştırıcı, evirmeyen/eviren yükselteç ve filtre devrelerinde kullanılır. Çıkış 0 V ile VCC−1,5 V arasında salınır.',
  terminals: PLM,
  nonlinear: true,
  amp: { amps: [[0, 1, 2], [6, 5, 4]], vcc: 7, gnd: 3, aol: A_OL, rout: R_OUT, hiDrop: 1.5, loDrop: 0.02, kind: 'amp', iq: 0, rq: 10000, inR: 0 },
  defaults: () => ({}),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    for (const [o, m, p] of [
      [0, 1, 2],
      [6, 5, 4],
    ]) {
      if (n[o] === -2) continue;
      // tamamen kullanılmayan yarı (çıkış ve iki giriş de boşta): boşta girişler Newton'u kilitlemesin
      if (ctx.uses && ctx.uses(n[o]) <= 1 && ctx.uses(n[p]) <= 1 && ctx.uses(n[m]) <= 1) continue;
      const nodes = [n[o], n[p], n[m], n[7], n[3]];
      const v0 = nodes.map((k) => ctx.v(k));
      // Newton sınırlaması: tanh'ın argümanı (u) bir yinelemede en fazla ±2 değişsin;
      // yoksa yüksek açık çevrim kazancı yüzünden çıkış iki değer arasında gidip gelir.
      const span = Math.max(v0[3] - 1.5 - (v0[4] + 0.02), 0.1);
      const key = `u${o}`;
      // |u| > 20'de tanh tamamen düz: bu bölgeyi kırpmak sonucu değiştirmez, sınırlamayı hızlandırır
      const uRaw = clamp((A_OL * (v0[1] - v0[2])) / span, -20, 20);
      const uOld = clamp(st[key] ?? 0, -20, 20);
      let u = uRaw;
      if (Math.abs(uRaw - uOld) > 2) {
        u = uOld + Math.sign(uRaw - uOld) * 2;
        ctx.limited = true;
      }
      st[key] = u;
      v0[1] = v0[2] + (u * span) / A_OL;
      stampNumeric(ctx, nodes, (v) => opampCurrents(v[0], v[1], v[2], v[3], v[4]), v0);
    }
  },
  report(c, st, S) {
    const v1 = S.v(0) - S.v(3);
    const v2 = S.v(6) - S.v(3);
    const i1 = opampCurrents(S.v(0), S.v(2), S.v(1), S.v(7), S.v(3))[0];
    return { V: v1, V2: v2, I: snapI(-i1), P: 0 };
  },
};

// ---------------------------------------------------------------- 74HC mantık kapıları

const QUAD = ['1A', '1B', '1Y', '2A', '2B', '2Y', 'GND', '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'];
const HEX = ['1A', '1Y', '2A', '2Y', '3A', '3Y', 'GND', '4Y', '4A', '5Y', '5A', '6Y', '6A', 'VCC'];
const QUAD_GATES = [
  [0, 1, 2],
  [3, 4, 5],
  [8, 9, 7],
  [11, 12, 10],
];
const HEX_GATES = [
  [0, 1],
  [2, 3],
  [4, 5],
  [8, 7],
  [10, 9],
  [12, 11],
];

function gateChip(type, chip, name, fn, symbol) {
  const quad = fn.length === 2;
  const pins = dip(quad ? QUAD : HEX);
  const gates = quad ? QUAD_GATES : HEX_GATES;
  return {
    type,
    name: `${name} (${chip})`,
    prefix: 'U',
    category: 'Entegre',
    desc: `${quad ? 'Dört adet 2 girişli' : 'Altı adet'} ${name} kapısı. Pin 14 = VCC (2–6 V), pin 7 = GND. Boşta bırakılan girişler belirsizdir; kullanılmayanları GND'ye bağla.`,
    symbol,
    terminals: pins,
    defaults: () => ({}),
    initState: () => ({ out: gates.map(() => 0), vcc: 0 }),
    stamp(ctx, c, st, e) {
      if (st.vcc < 2) return;
      const n = e.nodes;
      gates.forEach((g, i) => stampOut(ctx, n[g[g.length - 1]], n[6], n[13], st.out[i]));
      ctx.g(n[13], n[6], 1 / 50000);
    },
    report(c, st, S) {
      return { V: supplyV(S, 13, 6), I: 0, P: 0, out: st.out.slice() };
    },
    check(c, st, r, S) {
      const vcc = supplyV(S, 13, 6);
      const powered = vcc >= 2;
      const prevPowered = st.vcc >= 2;
      st.vcc = vcc;
      if (!powered) return prevPowered;
      st.floatIn = false;
      const out = gates.map((g, i) => {
        const ins = g.slice(0, -1).map((t) => {
          const l = inLevel(S, t, 6, vcc, 0);
          if (l == null) st.floatIn = true;
          return l ?? 0;
        });
        return fn(...ins) ? 1 : 0;
      });
      if (sameOut(out, st.out) && prevPowered) return false;
      st.out = out;
      return true;
    },
    warn: (c, st) =>
      st.vcc > 6.3
        ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — 74HC serisi en fazla 6 V ister.`
        : st.vcc >= 2 && st.floatIn
          ? `${c.label}: bağlı olmayan (boşta) giriş var — CMOS girişleri boşta bırakılmamalı.`
          : null,
  };
}

// ---------------------------------------------------------------- 74HC595

const P595 = dip(['QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH', 'GND', "QH'", 'SRCLR', 'SRCLK', 'RCLK', 'OE', 'SER', 'QA', 'VCC']);
const Q_PINS = [14, 0, 1, 2, 3, 4, 5, 6]; // QA..QH
const SR = {
  type: 'hc595',
  name: 'Kaydırma yazmacı (74HC595)',
  prefix: 'U',
  category: 'Entegre',
  desc: '3 pinle 8 çıkış: SER veri, SRCLK kaydırma saati, RCLK mandal saati. Arduino shiftOut() ile kullanılır. OE ve SRCLR aktif düşüktür (OE→GND, SRCLR→VCC).',
  terminals: P595,
  defaults: () => ({}),
  initState: () => ({ sr: 0, latch: 0, clk: 0, rclk: 0, vcc: 0 }),
  edgeInputs: () => [10, 11],
  onEdge(c, st, t, level, sim) {
    const e = sim.net.compNodes.get(c.id);
    if (!e) return;
    const vcc = st.vcc || 5;
    if (t === 10) {
      if (level && !st.clk) {
        const ser = sim.nodeLevel(e.nodes[13], vcc) ?? 0;
        st.sr = ((st.sr << 1) | ser) & 0xff;
      }
      st.clk = level;
    } else if (t === 11) {
      if (level && !st.rclk) st.latch = st.sr;
      st.rclk = level;
    }
  },
  stamp(ctx, c, st, e) {
    if (st.vcc < 2) return;
    const n = e.nodes;
    const oe = st.oe ?? 0;
    for (let i = 0; i < 8; i++) stampOut(ctx, n[Q_PINS[i]], n[7], n[15], oe ? null : (st.latch >> i) & 1);
    stampOut(ctx, n[8], n[7], n[15], (st.sr >> 7) & 1);
    ctx.g(n[15], n[7], 1 / 50000);
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, latch: st.latch, sr: st.sr };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    let changed = !was;
    const clk = inLevel(S, 10, 7, vcc, st.clk) ?? 0;
    const rclk = inLevel(S, 11, 7, vcc, st.rclk) ?? 0;
    const clr = S.floating(9) ? 1 : inLevel(S, 9, 7, vcc, 1) ?? 1;
    const oe = S.floating(12) ? 0 : inLevel(S, 12, 7, vcc, 0) ?? 0;
    if (clk && !st.clk) st.sr = ((st.sr << 1) | (inLevel(S, 13, 7, vcc, 0) ?? 0)) & 0xff;
    st.clk = clk;
    if (!clr) st.sr = 0;
    if (rclk && !st.rclk && st.latch !== st.sr) {
      st.latch = st.sr;
      changed = true;
    }
    st.rclk = rclk;
    if (oe !== (st.oe ?? 0)) {
      st.oe = oe;
      changed = true;
    }
    if (st.lastLatch !== st.latch) {
      st.lastLatch = st.latch;
      changed = true;
    }
    return changed;
  },
};

// ---------------------------------------------------------------- regülatörler

function regulator(type, name, vnom, drop, desc) {
  /** Elemana giren akımlar [GİRİŞ, GND, ÇIKIŞ]. */
  const currents = (vin, vg, vout) => {
    const avail = vin - vg - drop;
    const target = vg + Math.max(0, softmin(vnom, softmax(avail, 0)));
    const Iout = (vout - target) / 0.05;
    const src = Math.max(0, -Iout);
    const sink = Math.max(0, Iout);
    const iq = vin - vg > 0 ? 0.005 * Math.tanh((vin - vg) / 0.5) : 0;
    return [src + iq, -sink - iq, Iout];
  };
  return {
    type,
    name,
    prefix: 'U',
    category: 'Entegre',
    desc,
    terminals: [
      { x: -0.5, z: 0, name: 'GİRİŞ' },
      { x: 0, z: 0, name: 'GND' },
      { x: 0.5, z: 0, name: 'ÇIKIŞ' },
    ],
    nonlinear: true,
    reg: { vnom, drop, iq: 0.005, pins: [0, 1, 2] },
    defaults: () => ({}),
    pRated: () => 2,
    stamp(ctx, c, st, e) {
      const [vin, g, vout] = e.nodes;
      if (vin === -2 || vout === -2) return;
      // akımlar: GİRİŞ, GND, ÇIKIŞ (elemana giren)
      stampNumeric(ctx, [vin, g, vout], (v) => currents(v[0], v[1], v[2]));
    },
    report(c, st, S) {
      const vin = S.v(0) - S.v(1);
      const vo = S.v(2) - S.v(1);
      const [, , iOut] = currents(S.v(0), S.v(1), S.v(2));
      const I = snapI(-iOut);
      return { V: vo, I, P: Math.max(0, (vin - vo) * I), vin };
    },
    warn: (c, st, r) =>
      r.P > 1.5
        ? `${c.label} çok ısınıyor (${r.P.toFixed(1)} W) — soğutucu gerekir ya da giriş gerilimini düşür.`
        : r.vin > 0.5 && r.vin < vnom + drop - 0.05
          ? `${c.label}: giriş gerilimi (${r.vin.toFixed(1)} V) regülasyon için yetersiz (en az ${(vnom + drop).toFixed(1)} V).`
          : null,
  };
}

// ---------------------------------------------------------------- optokuplör

const OPTO_LED = diodeParams({ vf: 1.2, ifwd: 0.02, n: 1.8 });
const OPTO = {
  type: 'pc817',
  name: 'Optokuplör (PC817)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Işıkla yalıtım: girişteki LED yanınca çıkıştaki fototransistör iletir. İki devreyi elektriksel olarak ayırır.',
  terminals: dip(['Anot', 'Katot', 'Emiter', 'Kollektör']),
  nonlinear: true,
  defaults: () => ({ ctr: 1 }),
  stamp(ctx, c, st, e) {
    const [a, k, em, col] = e.nodes;
    stampDiode(ctx, a, k, st, 'vd', OPTO_LED);
    if (col === -2 || em === -2) return;
    // LED akımı bu Newton adımındaki sınırlanmış diyot geriliminden (tek yönlü bağlaşım)
    const If = Math.max(0, diodeIV(st.vd ?? 0, OPTO_LED).I);
    const raw = ctx.v(col) - ctx.v(em);
    const prev = st.vce ?? 0;
    const vce = clamp(raw, prev - 0.3, prev + 0.3);
    if (Math.abs(vce - raw) > 1e-9) ctx.limited = true;
    st.vce = vce;
    const kc = c.props.ctr * If;
    const th = Math.tanh(vce / 0.15);
    const I0 = kc * th + 1e-9 * vce;
    const g = (kc * (1 - th * th)) / 0.15 + 1e-9;
    ctx.g(col, em, g);
    ctx.i(col, em, I0 - g * vce);
    if (Math.abs(If - (st.ifPrev ?? -1)) > 1e-9 + 1e-6 * If) ctx.limited = true;
    st.ifPrev = If;
  },
  report(c, st, S) {
    const If = Math.max(0, diodeIV(S.v(0) - S.v(1), OPTO_LED).I);
    const vce = S.v(3) - S.v(2);
    const Ic = c.props.ctr * If * Math.tanh(vce / 0.15);
    return { V: vce, I: snapI(Ic), If: snapI(If), P: Math.abs(vce * Ic) };
  },
};

// ---------------------------------------------------------------- mantık probu

const PROBE = {
  type: 'logicprobe',
  name: 'Mantık probu',
  prefix: 'LP',
  category: 'Ölçü',
  desc: 'Ucu dokunduğu noktanın mantık seviyesini gösterir: kırmızı HIGH (>2 V), yeşil LOW (<0,8 V), sarı belirsiz/boşta.',
  terminals: tagTerms(twoTerm(1, ['Uç', 'GND']), [['yellow', 'UÇ'], ['black', 'GND']]),
  termY: POST_Y,
  prunable: true,
  defaults: () => ({}),
  stamp(ctx, c, st, e) {
    ctx.g(e.nodes[0], e.nodes[1], 1e-6);
  },
  report(c, st, S) {
    if (S.floating(0)) return { V: 0, I: 0, P: 0, level: null };
    const V = S.v(0) - S.v(1);
    return { V, I: 0, P: 0, level: V > 2 ? 1 : V < 0.8 ? 0 : null };
  },
};

export const PARTS = [
  NE555,
  LM358,
  gateChip('hc00', '74HC00', 'NAND', (a, b) => !(a && b), 'NAND'),
  gateChip('hc08', '74HC08', 'AND', (a, b) => a && b, 'AND'),
  gateChip('hc32', '74HC32', 'OR', (a, b) => a || b, 'OR'),
  gateChip('hc86', '74HC86', 'XOR', (a, b) => a !== b, 'XOR'),
  gateChip('hc04', '74HC04', 'NOT', (a) => !a, 'NOT'),
  SR,
  regulator('lm7805', 'Regülatör 7805 (5 V)', 5, 2, '5 V sabit gerilim regülatörü. Giriş en az 7 V olmalı. Bacaklar: GİRİŞ, GND, ÇIKIŞ.'),
  regulator('ams1117', 'Regülatör AMS1117 (3,3 V)', 3.3, 1.1, '3,3 V düşük kayıplı regülatör. Giriş en az 4,4 V olmalı.'),
  OPTO,
  PROBE,
];

export { clamp };
