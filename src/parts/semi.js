// Yarı iletkenler: diyotlar, LED'ler, 7 segment gösterge, transistörler.
import { twoTerm, diodeParams, diodeIV, stampDiode, pnjlim, vcritOf, sexp, VT, clamp } from './util.js';

export const LED_COLORS = {
  red: { name: 'Kırmızı', vf: 1.9, hex: 0xff2a2a },
  orange: { name: 'Turuncu', vf: 2.0, hex: 0xff7a1a },
  yellow: { name: 'Sarı', vf: 2.05, hex: 0xffd400 },
  green: { name: 'Yeşil', vf: 2.2, hex: 0x22ff44 },
  blue: { name: 'Mavi', vf: 3.0, hex: 0x2a6bff },
  white: { name: 'Beyaz', vf: 3.1, hex: 0xf4f7ff },
};

const ledParamCache = new Map();
export function ledParams(color) {
  if (!ledParamCache.has(color)) {
    const vf = (LED_COLORS[color] || LED_COLORS.red).vf;
    ledParamCache.set(color, diodeParams({ vf, ifwd: 0.02, n: 2 }));
  }
  return ledParamCache.get(color);
}

const LED_MAX = 0.04; // A — bunun üstünde LED yanar
const LED_NOMINAL = 0.02;

function diodePart(type, name, prefix, desc, params, extra = {}) {
  return {
    type,
    name,
    prefix,
    category: 'Yarı iletken',
    desc,
    terminals: twoTerm(1, ['Anot', 'Katot']),
    nonlinear: true,
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      stampDiode(ctx, e.nodes[0], e.nodes[1], st, 'vd', typeof params === 'function' ? params(c) : params);
    },
    current(c, st, S) {
      return diodeIV(S.v(0) - S.v(1), typeof params === 'function' ? params(c) : params).I;
    },
    ...extra,
  };
}

const D1N4007 = diodeParams({ vf: 0.72, ifwd: 0.1, n: 1.9 });
const D1N5819 = diodeParams({ vf: 0.35, ifwd: 0.1, n: 1.4 });
const zenerCache = new Map();
const zenerParams = (vz) => {
  if (!zenerCache.has(vz)) zenerCache.set(vz, diodeParams({ vf: 0.7, ifwd: 0.01, n: 1.8, bv: vz, izt: 0.005, nb: 0.025 }));
  return zenerCache.get(vz);
};

export const PARTS = [
  diodePart('diode', 'Diyot (1N4007)', 'D', 'Akımı yalnızca anottan katoda geçirir. İletimde ~0,7 V düşürür. Gri bant katot tarafıdır.', D1N4007),
  diodePart('schottky', 'Schottky diyot (1N5819)', 'D', 'Düşük ileri gerilimli (~0,3 V) hızlı diyot.', D1N5819),
  diodePart(
    'zener',
    'Zener diyot',
    'DZ',
    'Ters yönde belirli bir gerilimde (Vz) iletime geçer; gerilim sabitlemede kullanılır.',
    (c) => zenerParams(c.props.vz),
    {
      defaults: () => ({ vz: 5.1 }),
      schema: [
        {
          key: 'vz',
          label: 'Zener gerilimi',
          kind: 'select',
          options: [3.3, 4.7, 5.1, 6.2, 9.1, 12].map((v) => [v, `${String(v).replace('.', ',')} V`]),
        },
      ],
    },
  ),
  {
    type: 'led',
    handlesBurn: true,
    name: 'LED',
    prefix: 'LED',
    category: 'Yarı iletken',
    desc: 'Işık yayan diyot. Uzun bacak (+) anot. Mutlaka seri direnç ile kullan; ~40 mA üstünde yanar.',
    terminals: twoTerm(0.5, ['Anot (+)', 'Katot (−)']),
    nonlinear: true,
    defaults: () => ({ color: 'red', burned: false }),
    schema: [
      { key: 'color', label: 'Renk', kind: 'select', options: Object.entries(LED_COLORS).map(([k, v]) => [k, v.name]) },
      { kind: 'action', label: 'LED’i değiştir', action: 'repair', when: (c) => c.props.burned },
    ],
    stamp(ctx, c, st, e) {
      if (c.props.burned) return;
      stampDiode(ctx, e.nodes[0], e.nodes[1], st, 'vd', ledParams(c.props.color));
    },
    current(c, st, S) {
      return c.props.burned ? 0 : diodeIV(S.v(0) - S.v(1), ledParams(c.props.color)).I;
    },
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = c.props.burned ? 0 : snapI(diodeIV(V, ledParams(c.props.color)).I);
      return { V, I, P: Math.abs(V * I), brightness: c.props.burned ? 0 : clamp(I / LED_NOMINAL, 0, 1.6) };
    },
    check: ledCheck((c) => [c.props.burned], (c) => {
      c.props.burned = true;
    }),
    warn: (c, st, r) => (!c.props.burned && r.I > 0.025 ? `${c.label} üzerinden ${(r.I * 1000).toFixed(0)} mA geçiyor; seri direnci büyüt.` : null),
  },
  {
    type: 'rgbled',
    handlesBurn: true,
    name: 'RGB LED',
    prefix: 'RGB',
    category: 'Yarı iletken',
    desc: 'Ortak katotlu RGB LED: kırmızı, yeşil ve mavi LED tek gövdede. En uzun bacak ortak (−).',
    terminals: [
      { x: -1.5, z: 0, name: 'Kırmızı' },
      { x: -0.5, z: 0, name: 'Ortak (−)' },
      { x: 0.5, z: 0, name: 'Yeşil' },
      { x: 1.5, z: 0, name: 'Mavi' },
    ],
    nonlinear: true,
    defaults: () => ({ burned: false }),
    schema: [{ kind: 'action', label: 'LED’i değiştir', action: 'repair', when: (c) => c.props.burned }],
    stamp(ctx, c, st, e) {
      if (c.props.burned) return;
      const [r, k, g, b] = e.nodes;
      stampDiode(ctx, r, k, st, 'vr', ledParams('red'));
      stampDiode(ctx, g, k, st, 'vg', ledParams('green'));
      stampDiode(ctx, b, k, st, 'vb', ledParams('blue'));
    },
    report(c, st, S) {
      if (c.props.burned) return { V: 0, I: 0, P: 0, rgb: [0, 0, 0] };
      const ch = [
        [0, 'red'],
        [2, 'green'],
        [3, 'blue'],
      ].map(([t, col]) => {
        const V = S.v(t) - S.v(1);
        return { V, I: snapI(diodeIV(V, ledParams(col)).I) };
      });
      const I = ch.reduce((s, q) => s + q.I, 0);
      return {
        V: Math.max(...ch.map((q) => q.V)),
        I,
        maxI: Math.max(...ch.map((q) => q.I)),
        P: ch.reduce((s, q) => s + Math.abs(q.V * q.I), 0),
        rgb: ch.map((q) => clamp(q.I / LED_NOMINAL, 0, 1.6)),
      };
    },
    check: ledCheck(
      (c) => [c.props.burned],
      (c) => {
        c.props.burned = true;
      },
      'maxI',
    ),
  },
  {
    type: 'sevenseg',
    name: '7 segment gösterge',
    prefix: 'DS',
    category: 'Çıkış',
    desc: 'Ortak katotlu 7 segment LED gösterge. Her segment ayrı bir LED’dir; segment başına direnç kullan.',
    terminals: [
      // üst sıra: g f COM a b — alt sıra: e d COM c dp
      { x: -1, z: -1.5, name: 'g' },
      { x: -0.5, z: -1.5, name: 'f' },
      { x: 0, z: -1.5, name: 'COM' },
      { x: 0.5, z: -1.5, name: 'a' },
      { x: 1, z: -1.5, name: 'b' },
      { x: -1, z: 1.5, name: 'e' },
      { x: -0.5, z: 1.5, name: 'd' },
      { x: 0, z: 1.5, name: 'COM' },
      { x: 0.5, z: 1.5, name: 'c' },
      { x: 1, z: 1.5, name: 'dp' },
    ],
    links: () => [[2, 7]],
    nonlinear: true,
    defaults: () => ({ color: 'red' }),
    schema: [{ key: 'color', label: 'Renk', kind: 'select', options: [['red', 'Kırmızı'], ['green', 'Yeşil'], ['blue', 'Mavi'], ['white', 'Beyaz']] }],
    stamp(ctx, c, st, e) {
      const p = ledParams(c.props.color);
      const k = e.nodes[2];
      for (const [t, seg] of SEG_PINS) stampDiode(ctx, e.nodes[t], k, st, seg, p);
    },
    report(c, st, S) {
      const p = ledParams(c.props.color);
      const segs = {};
      let I = 0;
      let P = 0;
      for (const [t, seg] of SEG_PINS) {
        const V = S.v(t) - S.v(2);
        const i = snapI(diodeIV(V, p).I);
        segs[seg] = clamp(i / 0.01, 0, 1.5);
        I += i;
        P += Math.abs(V * i);
      }
      return { V: 0, I, P, segs };
    },
  },
  bjt('npn', 'NPN transistör (BC547)', 1, 'Küçük bir baz akımıyla büyük kollektör akımını kontrol eder. Bacaklar: C B E.'),
  bjt('pnp', 'PNP transistör (BC557)', -1, 'NPN’in tersi: baz emitere göre düşük olunca iletir. Bacaklar: C B E.'),
  {
    type: 'nmos',
    name: 'N-MOSFET (IRLZ44N)',
    prefix: 'Q',
    category: 'Yarı iletken',
    desc: 'Gerilimle kontrol edilen anahtar. Gate–Source arası ~2 V üstünde iletir. Bacaklar: G D S. Gövde diyotu vardır.',
    terminals: [
      { x: -0.5, z: 0, name: 'Gate' },
      { x: 0, z: 0, name: 'Drain' },
      { x: 0.5, z: 0, name: 'Source' },
    ],
    nonlinear: true,
    defaults: () => ({ vth: 2, k: 10 }),
    pRated: () => 3,
    stamp(ctx, c, st, e) {
      const [g, d, s] = e.nodes;
      stampMos(ctx, g, d, s, st, c.props);
      stampDiode(ctx, s, d, st, 'vbody', D1N4007);
    },
    report(c, st, S) {
      const r = mosI(S.v(0), S.v(1), S.v(2), c.props);
      const body = diodeIV(S.v(2) - S.v(1), D1N4007).I;
      const I = snapI(r.Id - body);
      const V = S.v(1) - S.v(2);
      return { V, I, P: Math.abs(V * I), vgs: S.v(0) - S.v(2), on: S.v(0) - S.v(2) > c.props.vth };
    },
  },
];

const SEG_PINS = [
  [3, 'a'],
  [4, 'b'],
  [8, 'c'],
  [6, 'd'],
  [5, 'e'],
  [1, 'f'],
  [0, 'g'],
  [9, 'dp'],
];

function ledCheck(isBurned, burn, key = 'I') {
  return (c, st, r, S, env) => {
    if (isBurned(c)[0]) return false;
    if ((r[key] ?? 0) > LED_MAX) {
      burn(c);
      env.events.push(`${c.label} YANDI: ${(r[key] * 1000).toFixed(0)} mA çok fazla. LED’e seri direnç ekle (ör. 220 Ω).`);
      return true;
    }
    return false;
  };
}

function snapI(I) {
  return Math.abs(I) < 1e-9 ? 0 : I;
}

// ---------------------------------------------------------------- BJT (Ebers–Moll taşıma modeli)

function bjt(type, name, pol, desc) {
  const pRated = () => 0.5;
  const P = { Is: 1e-14, bf: 250, br: 3 };
  const vcrit = vcritOf(P.Is, VT);
  const calc = (vbe, vbc) => {
    const ef = sexp(vbe / VT);
    const er = sexp(vbc / VT);
    const Icc = P.Is * (ef - 1);
    const Iec = P.Is * (er - 1);
    const gf = (P.Is * ef) / VT + 1e-12;
    const gr = (P.Is * er) / VT + 1e-12;
    return {
      Ic: Icc - Iec - Iec / P.br,
      Ib: Icc / P.bf + Iec / P.br,
      dIc_be: gf,
      dIc_bc: -gr - gr / P.br,
      dIb_be: gf / P.bf,
      dIb_bc: gr / P.br,
    };
  };
  return {
    type,
    name,
    prefix: 'Q',
    category: 'Yarı iletken',
    desc,
    terminals: [
      { x: -0.5, z: 0, name: 'C (kollektör)' },
      { x: 0, z: 0, name: 'B (baz)' },
      { x: 0.5, z: 0, name: 'E (emiter)' },
    ],
    nonlinear: true,
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const [nc, nb, ne] = e.nodes;
      const vC = ctx.v(nc);
      const vB = ctx.v(nb);
      const vE = ctx.v(ne);
      const rbe = pol * (vB - vE);
      const rbc = pol * (vB - vC);
      const vbe = pnjlim(rbe, st.vbe ?? 0, VT, vcrit);
      const vbc = pnjlim(rbc, st.vbc ?? 0, VT, vcrit);
      if (Math.abs(vbe - rbe) > 1e-9 || Math.abs(vbc - rbc) > 1e-9) ctx.limited = true;
      st.vbe = vbe;
      st.vbc = vbc;
      const r = calc(vbe, vbc);
      const Ie = -(r.Ic + r.Ib);
      const dIe_be = -(r.dIc_be + r.dIb_be);
      const dIe_bc = -(r.dIc_bc + r.dIb_bc);
      // düğüm gerilimlerine göre türevler (C, B, E sırası); p² = 1
      const row = (dbe, dbc) => [-dbc, dbe + dbc, -dbe];
      const J = [row(r.dIc_be, r.dIc_bc), row(r.dIb_be, r.dIb_bc), row(dIe_be, dIe_bc)];
      const I0 = [pol * r.Ic, pol * r.Ib, pol * Ie];
      const Jv0 = [
        pol * (r.dIc_be * vbe + r.dIc_bc * vbc),
        pol * (r.dIb_be * vbe + r.dIb_bc * vbc),
        pol * (dIe_be * vbe + dIe_bc * vbc),
      ];
      ctx.nl([nc, nb, ne], I0, J, Jv0);
    },
    report(c, st, S) {
      const vbe = pol * (S.v(1) - S.v(2));
      const vbc = pol * (S.v(1) - S.v(0));
      const r = calc(clamp(vbe, -50, 1.2), clamp(vbc, -50, 1.2));
      const Ic = snapI(pol * r.Ic);
      const Ib = snapI(pol * r.Ib);
      const Vce = S.v(0) - S.v(2);
      let region = 'kesim';
      if (Math.abs(Ib) > 1e-7) region = pol * Vce < 0.3 ? 'doyum' : 'aktif';
      return { V: Vce, I: Ic, Ib, P: Math.abs(Vce * Ic) + Math.abs(vbe * Ib), region };
    },
    pRated,
    warn: (c, st, r) => (r.P > 0.5 ? `${c.label} aşırı ısınıyor (${r.P.toFixed(2)} W > 0,5 W).` : null),
  };
}

// ---------------------------------------------------------------- MOSFET (kare yasası)

export function mosI(vG, vD, vS, p) {
  let swap = false;
  if (vD < vS) {
    [vD, vS] = [vS, vD];
    swap = true;
  }
  const vgs = vG - vS;
  const vds = vD - vS;
  const vov = vgs - p.vth;
  const lam = 0.01;
  let Id = 0;
  let gm = 0;
  let gds = 0;
  if (vov > 0) {
    if (vds < vov) {
      Id = p.k * (vov * vds - (vds * vds) / 2) * (1 + lam * vds);
      gm = p.k * vds * (1 + lam * vds);
      gds = p.k * (vov - vds) * (1 + lam * vds) + p.k * (vov * vds - (vds * vds) / 2) * lam;
    } else {
      Id = (p.k / 2) * vov * vov * (1 + lam * vds);
      gm = p.k * vov * (1 + lam * vds);
      gds = (p.k / 2) * vov * vov * lam;
    }
  }
  gds += 1e-9;
  return swap ? { Id: -Id, gm, gds, swap } : { Id, gm, gds, swap };
}

function stampMos(ctx, g, d, s, st, p) {
  let vG = ctx.v(g);
  let vD = ctx.v(d);
  let vS = ctx.v(s);
  // basit gerilim sınırlaması
  const vgs = clamp(vG - vS, (st.vgs ?? 0) - 2, (st.vgs ?? 0) + 2);
  const vds = clamp(vD - vS, (st.vds ?? 0) - 4, (st.vds ?? 0) + 4);
  if (Math.abs(vgs - (vG - vS)) > 1e-9 || Math.abs(vds - (vD - vS)) > 1e-9) ctx.limited = true;
  st.vgs = vgs;
  st.vds = vds;
  vG = vS + vgs;
  vD = vS + vds;
  const r = mosI(vG, vD, vS, p);
  // I_D = Id (düğümden elemana), I_S = −Id
  let J;
  if (!r.swap) {
    // Id = f(vG − vS, vD − vS)
    J = [
      [0, 0, 0],
      [r.gm, r.gds, -(r.gm + r.gds)],
      [-r.gm, -r.gds, r.gm + r.gds],
    ];
  } else {
    // kaynak ve akaç yer değiştirdi: Id = −f(vG − vD, vS − vD)
    J = [
      [0, 0, 0],
      [-r.gm, r.gm + r.gds, -r.gds],
      [r.gm, -(r.gm + r.gds), r.gds],
    ];
  }
  const I0 = [0, r.Id, -r.Id];
  const v0 = [vG, vD, vS];
  const Jv0 = J.map((row) => row[0] * v0[0] + row[1] * v0[1] + row[2] * v0[2]);
  ctx.nl([g, d, s], I0, J, Jv0);
}
