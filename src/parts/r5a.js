// r5a yeni parçalar: pasifler (varikap, seramik rezonatör, toroid bobin, trimer kondansatör, X2 kondansatör,
// akım sınırlayıcı NTC, termal sigorta, ortak mod bobini, gaz deşarj tüpü) ve ayrık yarı iletkenler
// (IGBT, 2N3055, TIP125, 4N35, UJT 2N2646, PUT 2N6027).
// Dışa aktarımlar kayıt dosyalarına bağlıdır (parts/index.js, datasheets.js, prices.js, i18n.js, ui/library.js).
import { twoTerm, clamp, diodeParams, diodeIV, stampDiode, pnjlim, vcritOf, sexp, VT, stampNumeric } from './util.js';
import { capacitor } from './basic.js';
import { mosI } from './semi.js';
import { dip } from './digital.js';

const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);
const dec = (v) => String(v).replace('.', ',');
const mA = (i) => `${(Math.abs(i) * 1000).toFixed(1).replace('.', ',')} mA`;
const amp = (i) => `${Math.abs(i).toFixed(2).replace('.', ',')} A`;

/** Geri Euler kondansatör damgası: a–b arası C (F); geçmiş gerilim st[key]. */
function stampCap(ctx, a, b, C, st, key) {
  if (!ctx.dt) return;
  const G = C / ctx.dt;
  ctx.g(a, b, G);
  ctx.i(a, b, -G * (st[key] ?? 0));
}
const capI = (S, C, st, key, V) => (S.dt ? (C / S.dt) * (V - (st[key] ?? 0)) : 0);

// ---------------------------------------------------------------- ortak BJT çekirdeği (Ebers–Moll + yüksek akım dizi)

/**
 * P = { Is, bf, br, n?, ikf? }: n emisyon katsayısı, ikf yüksek akım dizi akımı (β, Ic büyüdükçe düşer:
 * Ib = Icc/βf · (1 + Icc/IKF)). pol: +1 NPN, −1 PNP.
 */
function bjtCalc(P, vbe, vbc) {
  const nVt = (P.n ?? 1) * VT;
  const ef = sexp(vbe / nVt);
  const er = sexp(vbc / nVt);
  const Icc = P.Is * (ef - 1);
  const Iec = P.Is * (er - 1);
  const gf = (P.Is * ef) / nVt + 1e-12;
  const gr = (P.Is * er) / nVt + 1e-12;
  const q = P.ikf && Icc > 0 ? Icc / P.ikf : 0;
  return {
    Ic: Icc - Iec - Iec / P.br,
    Ib: (Icc / P.bf) * (1 + q) + Iec / P.br,
    dIc_be: gf,
    dIc_bc: -gr - gr / P.br,
    dIb_be: (gf / P.bf) * (1 + 2 * q),
    dIb_bc: gr / P.br,
  };
}

function stampBjt(ctx, nc, nb, ne, st, key, P, pol) {
  const nVt = (P.n ?? 1) * VT;
  const vcrit = vcritOf(P.Is, nVt);
  const vC = ctx.v(nc);
  const vB = ctx.v(nb);
  const vE = ctx.v(ne);
  const rbe = pol * (vB - vE);
  const rbc = pol * (vB - vC);
  const vbe = pnjlim(rbe, st[`${key}be`] ?? 0, nVt, vcrit);
  const vbc = pnjlim(rbc, st[`${key}bc`] ?? 0, nVt, vcrit);
  if (Math.abs(vbe - rbe) > 1e-9 || Math.abs(vbc - rbc) > 1e-9) ctx.limited = true;
  st[`${key}be`] = vbe;
  st[`${key}bc`] = vbc;
  const r = bjtCalc(P, vbe, vbc);
  const dIe_be = -(r.dIc_be + r.dIb_be);
  const dIe_bc = -(r.dIc_bc + r.dIb_bc);
  const row = (dbe, dbc) => [-dbc, dbe + dbc, -dbe];
  const J = [row(r.dIc_be, r.dIc_bc), row(r.dIb_be, r.dIb_bc), row(dIe_be, dIe_bc)];
  const I0 = [pol * r.Ic, pol * r.Ib, -pol * (r.Ic + r.Ib)];
  const Jv0 = [pol * (r.dIc_be * vbe + r.dIc_bc * vbc), pol * (r.dIb_be * vbe + r.dIb_bc * vbc), pol * (dIe_be * vbe + dIe_bc * vbc)];
  ctx.nl([nc, nb, ne], I0, J, Jv0);
}

/** Rapor için: düğüm gerilimlerinden { Ic, Ib } (polariteye göre işaretli; NPN'de kollektöre giren) */
function bjtReport(P, pol, vC, vB, vE) {
  const r = bjtCalc(P, clamp(pol * (vB - vE), -50, 1.6), clamp(pol * (vB - vC), -50, 1.6));
  return { Ic: pol * r.Ic, Ib: pol * r.Ib };
}

/** MOSFET kanalı (kare yasası, semi.js mosI) — gerilim adımı sınırlı damga */
function stampFet(ctx, g, d, s, st, p) {
  let vG = ctx.v(g);
  let vD = ctx.v(d);
  const vS = ctx.v(s);
  const vgs = clamp(vG - vS, (st.vgs ?? 0) - 2, (st.vgs ?? 0) + 2);
  const vds = clamp(vD - vS, (st.vds ?? 0) - 4, (st.vds ?? 0) + 4);
  if (Math.abs(vgs - (vG - vS)) > 1e-9 || Math.abs(vds - (vD - vS)) > 1e-9) ctx.limited = true;
  st.vgs = vgs;
  st.vds = vds;
  vG = vS + vgs;
  vD = vS + vds;
  const r = mosI(vG, vD, vS, p);
  const J = !r.swap
    ? [[0, 0, 0], [r.gm, r.gds, -(r.gm + r.gds)], [-r.gm, -r.gds, r.gm + r.gds]]
    : [[0, 0, 0], [-r.gm, r.gm + r.gds, -r.gds], [r.gm, -(r.gm + r.gds), r.gds]];
  const v0 = [vG, vD, vS];
  ctx.nl([g, d, s], [0, r.Id, -r.Id], J, J.map((row) => row[0] * v0[0] + row[1] * v0[1] + row[2] * v0[2]));
}

// ================================================================ PASİFLER

// ---------------------------------------------------------------- varikap (onsemi MV2109)

/** C(Vr) = Cj0 / (1 + Vr/φ)^m — MV2109: C(4 V) = 33 pF, C2/C30 ≈ 2,7 */
export const VARICAP = { phi: 0.7, m: 0.4088, c4: 33e-12 };
VARICAP.cj0 = VARICAP.c4 * Math.pow(1 + 4 / VARICAP.phi, VARICAP.m);
/** Ters gerilimde kapasite (F); ileri yönde Cj0'da sabit tutulur */
export function varicapC(vr) {
  const { cj0, phi, m } = VARICAP;
  return vr <= 0 ? cj0 : cj0 / Math.pow(1 + vr / phi, m);
}
/** Eklem yükü Q(Vr) (C): dQ/dVr = C(Vr) */
function varicapQ(vr) {
  const { cj0, phi, m } = VARICAP;
  if (vr <= 0) return cj0 * vr;
  return ((cj0 * phi) / (1 - m)) * (Math.pow(1 + vr / phi, 1 - m) - 1);
}
const VARICAP_D = diodeParams({ vf: 0.75, ifwd: 0.01, n: 1.8 });

const VARICAP_PART = {
  type: 'varicap',
  name: 'Varikap diyot (MV2109, 33 pF)',
  prefix: 'D',
  category: 'Yarı iletken',
  desc: 'Gerilimle ayarlanan kondansatör: ters kutuplanan PN ekleminin tükenim bölgesi gerilim arttıkça genişler, kapasite düşer (MV2109: 4 V’ta 33 pF, 2 V → 30 V arası ~2,7 kat). LC tank devresinde frekans ayarı (VCO, FM verici, radyo ayarı). Katot (+) daha yüksek gerilime bağlanır; ileri yönde sıradan diyot gibi iletir.',
  terminals: twoTerm(0.5, ['Katot', 'Anot']),
  nonlinear: true,
  dynamic: true,
  defaults: () => ({}),
  initState: () => ({ vr: 0 }),
  pRated: () => 0.28,
  stamp(ctx, c, st, e) {
    const [k, a] = e.nodes;
    stampDiode(ctx, a, k, st, 'vd', VARICAP_D);
    if (!ctx.dt) return;
    // yük tabanlı geri Euler: i = (Q(vr) − Q(vr_eski)) / dt, K → A yönünde
    const vr = ctx.v(k) - ctx.v(a);
    const G = varicapC(vr) / ctx.dt;
    const I = (varicapQ(vr) - varicapQ(st.vr ?? 0)) / ctx.dt;
    ctx.g(k, a, G);
    ctx.i(k, a, I - G * vr);
  },
  commit(c, st, S) {
    st.vr = S.v(0) - S.v(1);
  },
  report(c, st, S) {
    const vr = S.v(0) - S.v(1);
    const id = diodeIV(-vr, VARICAP_D).I;
    const ic = S.dt ? (varicapQ(vr) - varicapQ(st.vr ?? 0)) / S.dt : 0;
    return { V: vr, I: snapI(ic - id), P: Math.abs(vr * id), C: varicapC(vr) * 1e12, fwd: id > 1e-4 };
  },
  warn: (c, st, r) => {
    if (r.V > 30) return `${c.label}: ters gerilim ${r.V.toFixed(1)} V > 30 V — MV2109 en çok 30 V.`;
    if (r.fwd) return `${c.label}: varikap ileri kutuplanmış (iletimde) — kapasite ayarı için katot anoda göre + olmalı.`;
    return null;
  },
};

// ---------------------------------------------------------------- seramik rezonatör (3 bacaklı, dahili kondansatörlü)

const RES_FREQS = [4, 8, 12, 16, 20];
export const RES_CL = 15e-12; // F — CSTLS serisi dahili yük kondansatörü (her uçta)

const RESONATOR = {
  type: 'resonator',
  name: 'Seramik rezonatör (16 MHz, 3 bacaklı)',
  prefix: 'Y',
  category: 'Pasif',
  desc: 'Piezoseramik (PZT) titreşim elemanı ve iki yük kondansatörü tek gövdede: kristale göre ucuz ve sağlam, ama daha az hassas (±%0,5). Orta bacak GND, dış bacaklar mikrodenetleyicinin XTAL1/XTAL2 uçlarına; ayrıca 22 pF gerekmez. Simülasyonda dış uçlardan GND’ye 15 pF olarak görünür.',
  terminals: [
    { x: -0.5, z: 0, name: '1' },
    { x: 0, z: 0, name: '2 (GND)' },
    { x: 0.5, z: 0, name: '3' },
  ],
  dynamic: true,
  defaults: () => ({ freq: 16 }),
  schema: [{ key: 'freq', label: 'Frekans', kind: 'select', rebuild: true, options: RES_FREQS.map((f) => [f, `${f} MHz`]) }],
  initState: () => ({ v1: 0, v3: 0 }),
  stamp(ctx, c, st, e) {
    const [p1, g, p3] = e.nodes;
    stampCap(ctx, p1, g, RES_CL, st, 'v1');
    stampCap(ctx, p3, g, RES_CL, st, 'v3');
    ctx.g(p1, p3, 1e-9); // 1 GΩ yalıtım
  },
  commit(c, st, S) {
    st.v1 = S.v(0) - S.v(1);
    st.v3 = S.v(2) - S.v(1);
  },
  report(c, st, S) {
    const v1 = S.v(0) - S.v(1);
    const v3 = S.v(2) - S.v(1);
    const i1 = capI(S, RES_CL, st, 'v1', v1);
    return { V: v1, I: snapI(i1), P: 0, v3, i3: snapI(capI(S, RES_CL, st, 'v3', v3)), freq: c.props.freq };
  },
  warn: (c, st, r) => (Math.max(Math.abs(r.V), Math.abs(r.v3)) > 6 ? `${c.label}: uçlarda ${Math.max(Math.abs(r.V), Math.abs(r.v3)).toFixed(1)} V — rezonatör osilatör girişleri içindir (en çok ~6 V).` : null),
};

// ---------------------------------------------------------------- toroid güç bobini (demir tozu çekirdek)

export const TOROID_MODELS = {
  47: { name: '47 µH · 4 A', L: 47e-6, irated: 4, dcr: 0.025 },
  100: { name: '100 µH · 3 A', L: 100e-6, irated: 3, dcr: 0.045 },
  220: { name: '220 µH · 2 A', L: 220e-6, irated: 2, dcr: 0.09 },
};
export const toroidModel = (c) => TOROID_MODELS[c.props.uh] || TOROID_MODELS[100];
/** Yumuşak doyum: L(i) = L0 / (1 + (i / 2·Ianma)²) → anma akımında ~%80 */
export const toroidL = (m, i) => m.L / (1 + (i / (2 * m.irated)) ** 2);

const TOROID = {
  type: 'toroid',
  name: 'Toroid güç bobini (100 µH)',
  prefix: 'L',
  category: 'Pasif',
  desc: 'Halka (toroid) demir tozu çekirdeğe emaye bakır telle sarılmış güç bobini: manyetik akı halkanın içinde kapalı kalır, çevreye az parazit yayar. DC-DC dönüştürücülerde (LM2596, MT3608) enerji depolama ve LC filtre. Akım arttıkça çekirdek yumuşak doyar, endüktans azalır.',
  terminals: twoTerm(1),
  dynamic: true,
  defaults: () => ({ uh: 100 }),
  schema: [{ key: 'uh', label: 'Model', kind: 'select', rebuild: true, options: Object.entries(TOROID_MODELS).map(([k, v]) => [Number(k), v.name]) }],
  initState: () => ({ i: 0 }),
  internalNodes: () => 1,
  stamp(ctx, c, st, e) {
    const m = toroidModel(c);
    const [a, b] = e.nodes;
    const n = e.internal[0];
    ctx.g(a, n, 1 / m.dcr);
    if (ctx.dt) {
      // geri Euler: i = i_eski + v·dt / L(i_eski)
      ctx.g(n, b, ctx.dt / toroidL(m, st.i ?? 0));
      ctx.i(n, b, st.i ?? 0);
    } else ctx.g(n, b, 1e3);
  },
  current(c, st, S) {
    return (S.v(0) - S.int(0)) / toroidModel(c).dcr;
  },
  commit(c, st, S) {
    st.i = (S.v(0) - S.int(0)) / toroidModel(c).dcr;
  },
  report(c, st, S) {
    const m = toroidModel(c);
    const I = snapI((S.v(0) - S.int(0)) / m.dcr);
    return { V: S.v(0) - S.v(1), I, P: I * I * m.dcr, L: toroidL(m, I) * 1e6 };
  },
  warn: (c, st, r) => {
    const m = toroidModel(c);
    return Math.abs(r.I) > m.irated ? `${c.label}: ${amp(r.I)} > ${m.irated} A anma akımı — sargı ısınır, çekirdek doyar (L ≈ ${Math.round(r.L)} µH’ye düştü).` : null;
  },
};

// ---------------------------------------------------------------- trimer kondansatör

export const TRIMCAP_MODELS = {
  10: { name: '3 – 10 pF', cmin: 3, cmax: 10 },
  20: { name: '4,5 – 20 pF', cmin: 4.5, cmax: 20 },
  30: { name: '6,5 – 30 pF', cmin: 6.5, cmax: 30 },
  40: { name: '8,5 – 40 pF', cmin: 8.5, cmax: 40 },
};
export const trimcapModel = (c) => TRIMCAP_MODELS[c.props.range] || TRIMCAP_MODELS[30];
/** Rotor konumundan kapasite (pF): yarım daire plakalar → açıyla doğrusal */
export const trimcapPF = (c) => {
  const m = trimcapModel(c);
  return m.cmin + (m.cmax - m.cmin) * clamp((Number(c.props.position) || 0) / 100, 0, 1);
};

const TRIMCAP = {
  type: 'trimcap',
  name: 'Ayarlı kondansatör (trimer, 6 mm)',
  prefix: 'VC',
  category: 'Pasif',
  desc: 'Tornavidayla ayarlanan küçük seramik kondansatör: döner yarım daire plaka sabit plakanın üstünden geçtikçe örtüşme alanı, dolayısıyla kapasite değişir (ör. 6,5 – 30 pF). Osilatör frekansını kristale tam oturtmak, RF filtre ve anten uyumu ayarı için. Konumu özellikler panelinden ayarla.',
  terminals: twoTerm(0.5, ['Rotor', 'Stator']),
  dynamic: true,
  defaults: () => ({ range: 30, position: 50 }),
  schema: [
    { key: 'position', label: 'Ayar (rotor açısı)', kind: 'range', unit: '%', min: 0, max: 100, step: 1 },
    { key: 'range', label: 'Kapasite aralığı', kind: 'select', rebuild: true, options: Object.entries(TRIMCAP_MODELS).map(([k, v]) => [Number(k), v.name]) },
  ],
  initState: () => ({ v: 0 }),
  stamp(ctx, c, st, e) {
    stampCap(ctx, e.nodes[0], e.nodes[1], trimcapPF(c) * 1e-12, st, 'v');
    ctx.g(e.nodes[0], e.nodes[1], 1e-10); // ≥ 10 GΩ yalıtım
  },
  commit(c, st, S) {
    st.v = S.v(0) - S.v(1);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    return { V, I: snapI(capI(S, trimcapPF(c) * 1e-12, st, 'v', V)), P: 0, C: trimcapPF(c) };
  },
  warn: (c, st, r) => (Math.abs(r.V) > 100 ? `${c.label}: ${Math.abs(r.V).toFixed(0)} V > 100 V DC dayanma gerilimi.` : null),
};

// ---------------------------------------------------------------- X2 güvenlik kondansatörü (MKP, 275 V AC)

/** Kapasite → bacak aralığı (mm) ve kutu ölçüleri [uzunluk, yükseklik, kalınlık] (tipik MKP X2 serisi) */
export const X2_SIZES = {
  0.047: { pitch: 10.16, box: [13, 11, 5] },
  0.1: { pitch: 10.16, box: [13, 12, 6] },
  0.22: { pitch: 15.24, box: [18, 12.5, 7] },
  0.47: { pitch: 15.24, box: [18, 14.5, 8.5] },
  1: { pitch: 22.86, box: [26.5, 17, 10] },
};
const X2_C = [
  [0.047, '47 nF (473)'],
  [0.1, '100 nF (104)'],
  [0.22, '220 nF (224)'],
  [0.47, '470 nF (474)'],
  [1, '1 µF (105)'],
];
export const X2_VAC = 275;

const X2CAP = {
  type: 'x2cap',
  name: 'X2 güvenlik kondansatörü (275 V AC)',
  prefix: 'CX',
  category: 'Pasif',
  desc: 'Şebeke hattına (L–N arası) bağlanmak için onaylı, kendi kendini onaran metalize polipropilen (MKP) kondansatör. Gürültü filtrelerinde fark modu paraziti bastırır, kapasitif besleme devrelerinde gerilim düşürür. X2 sınıfı arıza hâlinde yangın çıkarmayacak, açık devre olacak biçimde tasarlanır. 275 V AC sürekli.',
  terminals: (c) => twoTerm((X2_SIZES[c.props.capacitance]?.pitch ?? 15.24) / 10.16),
  defaults: () => ({ capacitance: 0.1, ratedVoltage: 400, tolerance: 10 }),
  schema: [{ key: 'capacitance', label: 'Kapasite', kind: 'select', rebuild: true, options: X2_C }],
  ...capacitor(false),
  warn: (c, st, r) => (Math.abs(r.V) > X2_VAC * Math.SQRT2 * 1.1 ? `${c.label}: tepe ${Math.abs(r.V).toFixed(0)} V — 275 V AC (≈ 389 V tepe) sınırını aşıyor.` : null),
};

// ---------------------------------------------------------------- akım sınırlayıcı NTC (MF72 5D-9)

/** MF72 5D-9: R25 = 5 Ω, B ≈ 3000 K, ısı yayma δ ≈ 11 mW/°C, ısıl zaman sabiti ≈ 35 s, en çok 2 A */
export const INRUSH = { r25: 5, B: 3000, delta: 0.011, tau: 35, imax: 2 };
export const inrushR = (tc) => INRUSH.r25 * Math.exp(INRUSH.B * (1 / (tc + 273.15) - 1 / 298.15));
const inrushT = (c, st) => st.T ?? Number(c.props.ambient ?? 25);

const INRUSHNTC = {
  type: 'inrushntc',
  name: 'Akım sınırlayıcı NTC (5D-9)',
  prefix: 'RT',
  category: 'Pasif',
  desc: 'Güç girişine seri bağlanan disk NTC: soğukken 5 Ω olduğundan açılıştaki ani şarj akımını (elektrolitik dolarken) sınırlar; akım geçtikçe kendi kendini ~100 – 150 °C’ye ısıtır ve direnci ~0,3 Ω’a düşer. Kapatıp hemen açınca sıcak kaldığı için korumaz (soğuma ~1 dk). En çok 2 A sürekli.',
  terminals: twoTerm(0.5),
  dynamic: true,
  defaults: () => ({ ambient: 25 }),
  schema: [{ key: 'ambient', label: 'Ortam sıcaklığı', kind: 'range', unit: '°C', min: -20, max: 60, step: 1 }],
  initState: () => ({}),
  stamp(ctx, c, st, e) {
    ctx.g(e.nodes[0], e.nodes[1], 1 / inrushR(inrushT(c, st)));
  },
  current(c, st, S) {
    return (S.v(0) - S.v(1)) / inrushR(inrushT(c, st));
  },
  commit(c, st, S, dt) {
    const T = inrushT(c, st);
    const V = S.v(0) - S.v(1);
    const P = (V * V) / inrushR(T);
    const Cth = INRUSH.delta * INRUSH.tau;
    const Ta = Number(c.props.ambient ?? 25);
    // açık (ileri) Euler; adım ısıl zaman sabitinden çok küçük
    const k = Math.min(1, (dt * INRUSH.delta) / Cth);
    st.T = clamp(T + (dt * P) / Cth - k * (T - Ta), -40, 250);
  },
  onReset(c, st) {
    if (st) delete st.T;
  },
  report(c, st, S) {
    const T = inrushT(c, st);
    const R = inrushR(T);
    const V = S.v(0) - S.v(1);
    return { V, I: snapI(V / R), P: (V * V) / R, R, T };
  },
  warn: (c, st, r) => {
    if (Math.abs(r.I) > INRUSH.imax) return `${c.label}: ${amp(r.I)} > 2 A sürekli akım — daha büyük disk (ör. 5D-11, 5D-13) seç.`;
    if (r.T > 180) return `${c.label}: gövde ~${Math.round(r.T)} °C — NTC aşırı ısındı.`;
    return null;
  },
};

// ---------------------------------------------------------------- termal sigorta (Tf 115 °C)

const TFUSE_R = 0.003; // Ω

const THERMALFUSE = {
  type: 'thermalfuse',
  name: 'Termal sigorta (Tf 115 °C, 10 A)',
  prefix: 'TF',
  category: 'Pasif',
  desc: 'Sıcaklıkla bir kez açan sigorta: içindeki ergiyen organik pelet (ya da alaşım) anma sıcaklığında (Tf) erir, yay kontağı ayırır ve devre kalıcı olarak açılır — soğuyunca geri kapanmaz. Saç kurutma makinesi, kettle, motor sargısı ve trafolarda yangın koruması. Akımla değil sıcaklıkla atar (10 A’e kadar taşır). Sıcaklığı özellikler panelinden ayarla.',
  terminals: twoTerm(2),
  defaults: () => ({ temperature: 25, tf: 115, blown: false }),
  schema: [
    { key: 'temperature', label: 'Gövde sıcaklığı', kind: 'range', unit: '°C', min: 0, max: 250, step: 1 },
    { key: 'tf', label: 'Açma sıcaklığı (Tf)', kind: 'select', rebuild: true, options: [102, 115, 130, 152, 192].map((t) => [t, `${t} °C`]) },
    { kind: 'action', label: 'Sigortayı değiştir', action: 'repair', when: (c) => c.props.blown },
  ],
  stamp(ctx, c, st, e) {
    if (!c.props.blown) ctx.g(e.nodes[0], e.nodes[1], 1 / TFUSE_R);
  },
  current(c, st, S) {
    return c.props.blown ? 0 : (S.v(0) - S.v(1)) / TFUSE_R;
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const I = c.props.blown ? 0 : snapI(V / TFUSE_R);
    return { V, I, P: I * I * TFUSE_R, open: !!c.props.blown };
  },
  check(c, st, r, S, env) {
    if (!c.props.blown && Number(c.props.temperature) >= Number(c.props.tf)) {
      c.props.blown = true;
      env.events.push(`${c.label} AÇTI: gövde ${c.props.temperature} °C ≥ Tf ${c.props.tf} °C. Termal sigorta kendini sıfırlamaz — sebebi bul, yenisini tak.`);
      return true;
    }
    return false;
  },
  warn: (c, st, r) => {
    if (Math.abs(r.I) > 10) return `${c.label}: ${amp(r.I)} > 10 A anma akımı — kontak ısınır, sigorta erken açabilir.`;
    if (!c.props.blown && Number(c.props.temperature) > Number(c.props.tf) - 25) return `${c.label}: gövde Tf’ye yakın (${c.props.temperature} °C) — tutma sıcaklığı (Th ≈ Tf − 25 °C) aşıldı, uzun sürede açabilir.`;
    return null;
  },
};

// ---------------------------------------------------------------- ortak mod bobini (2 sargılı)

export const CMCHOKE_MODELS = {
  1: { name: '2 × 1 mH · 2 A', L: 1e-3, irated: 2, dcr: 0.04 },
  10: { name: '2 × 10 mH · 1 A', L: 10e-3, irated: 1, dcr: 0.25 },
  27: { name: '2 × 27 mH · 0,5 A', L: 27e-3, irated: 0.5, dcr: 0.8 },
};
export const CM_K = 0.99; // bağlaşım katsayısı (kaçak endüktans ≈ %1)
export const cmModel = (c) => CMCHOKE_MODELS[c.props.mh] || CMCHOKE_MODELS[10];

const CMCHOKE = {
  type: 'cmchoke',
  name: 'Ortak mod bobini (2 × 10 mH)',
  prefix: 'L',
  category: 'Pasif',
  desc: 'Tek ferrit halka üzerine aynı yönde sarılmış iki sargı: hat (L) ve nötr (N) akımları ters yönde aktığından manyetik akıları birbirini götürür — yük akımı neredeyse engelsiz geçer. İki hatta aynı yönde akan ortak mod gürültüsü ise tam endüktansı görür ve bastırılır. Şebeke filtreleri, USB / CAN / RS-485 hatları. Sol bacak çifti A1–A2 bir sargı, sağ çift B1–B2 öbürü; noktalı (aynı yönlü) uçlar önde: A1 ve B1.',
  terminals: [
    { x: -1, z: 0.75, name: 'A1 (•)' },
    { x: -1, z: -0.75, name: 'A2' },
    { x: 1, z: 0.75, name: 'B1 (•)' },
    { x: 1, z: -0.75, name: 'B2' },
  ],
  dynamic: true,
  defaults: () => ({ mh: 10 }),
  schema: [{ key: 'mh', label: 'Model', kind: 'select', rebuild: true, options: Object.entries(CMCHOKE_MODELS).map(([k, v]) => [Number(k), v.name]) }],
  initState: () => ({ ia: 0, ib: 0 }),
  internalNodes: () => 2,
  stamp(ctx, c, st, e) {
    const m = cmModel(c);
    const [a1, a2, b1, b2] = e.nodes;
    const [ma, mb] = e.internal;
    ctx.g(a1, ma, 1 / m.dcr);
    ctx.g(b1, mb, 1 / m.dcr);
    if (!ctx.dt) {
      ctx.g(ma, a2, 1e3);
      ctx.g(mb, b2, 1e3);
      return;
    }
    // [va, vb] = [[L, M], [M, L]] · d[ia, ib]/dt  →  i = i_eski + dt · Γ · v (geri Euler)
    const g0 = ctx.dt / (m.L * (1 - CM_K * CM_K));
    const gs = g0;
    const gm = -CM_K * g0;
    const nodes = [ma, a2, mb, b2];
    const v = nodes.map((n) => ctx.v(n));
    const va = v[0] - v[1];
    const vb = v[2] - v[3];
    const ia = (st.ia ?? 0) + gs * va + gm * vb;
    const ib = (st.ib ?? 0) + gm * va + gs * vb;
    const J = [
      [gs, -gs, gm, -gm],
      [-gs, gs, -gm, gm],
      [gm, -gm, gs, -gs],
      [-gm, gm, -gs, gs],
    ];
    ctx.nl(nodes, [ia, -ia, ib, -ib], J, J.map((row) => row.reduce((s, x, j) => s + x * v[j], 0)));
  },
  current(c, st, S) {
    return (S.v(0) - S.int(0)) / cmModel(c).dcr;
  },
  commit(c, st, S) {
    const m = cmModel(c);
    st.ia = (S.v(0) - S.int(0)) / m.dcr;
    st.ib = (S.v(2) - S.int(1)) / m.dcr;
  },
  report(c, st, S) {
    const m = cmModel(c);
    const ia = snapI((S.v(0) - S.int(0)) / m.dcr);
    const ib = snapI((S.v(2) - S.int(1)) / m.dcr);
    return { V: S.v(0) - S.v(1), I: ia, ib, P: (ia * ia + ib * ib) * m.dcr, icm: snapI((ia + ib) / 2), idm: snapI((ia - ib) / 2) };
  },
  warn: (c, st, r) => {
    const m = cmModel(c);
    const i = Math.max(Math.abs(r.I), Math.abs(r.ib));
    return i > m.irated ? `${c.label}: sargı akımı ${amp(i)} > ${dec(m.irated)} A — sargı ısınır.` : null;
  },
};

// ---------------------------------------------------------------- gaz deşarj tüpü (GDT, 90 V)

export const GDT = { vs: 90, varc: 15, ron: 0.5, ihold: 0.02 };
const GDT_PART = {
  type: 'gdt',
  name: 'Gaz deşarj tüpü (GDT, 90 V)',
  prefix: 'GDT',
  category: 'Pasif',
  desc: 'Seramik tüp içinde soy gazla ayrılmış iki elektrot: normalde neredeyse sonsuz direnç ve < 1 pF kapasite. Gerilim ateşleme değerini (90 V DC) aşınca gaz iyonlaşır, ark oluşur ve gerilim ~15 V’a çöker — binlerce amperlik yıldırım darbesini toprağa akıtır. Telefon/Ethernet hatları, anten ve şebeke girişleri (MOV ile seri). Akım küçülünce söner.',
  terminals: twoTerm(1),
  nonlinear: true,
  defaults: () => ({}),
  initState: () => ({ on: false }),
  stamp(ctx, c, st, e) {
    const [a, b] = e.nodes;
    if (!st.on) {
      ctx.g(a, b, 1e-10);
      return;
    }
    // ark: |V| ≈ Varc + I·Ron (yön, açıldığı andaki gerilimin işaretinden)
    const s = st.sign ?? 1;
    ctx.g(a, b, 1 / GDT.ron);
    ctx.i(a, b, (-s * GDT.varc) / GDT.ron);
  },
  report(c, st, S) {
    const V = S.v(0) - S.v(1);
    const s = st.sign ?? 1;
    const I = st.on ? (V - s * GDT.varc) / GDT.ron : V * 1e-10;
    return { V, I: snapI(I), P: Math.abs(V * I), on: !!st.on };
  },
  check(c, st, r, S, env) {
    if (!st.on && Math.abs(r.V) >= GDT.vs) {
      st.on = true;
      st.sign = Math.sign(r.V) || 1;
      env.events.push(`${c.label} ateşlendi: ${Math.abs(r.V).toFixed(0)} V ≥ ${GDT.vs} V — ark gerilimi ~${GDT.varc} V.`);
      return true;
    }
    if (st.on && r.I * (st.sign ?? 1) < GDT.ihold) {
      st.on = false;
      return true;
    }
    return false;
  },
  warn: (c, st, r) => (r.on && Math.abs(r.I) > 0.5 ? `${c.label}: sürekli ${amp(r.I)} ark akımı — GDT darbe içindir; besleme kaynağı arkı söndürmüyor (sigorta / PTC ekle).` : null),
};

// ================================================================ YARI İLETKENLER

// ---------------------------------------------------------------- IGBT (IRG4BC30U)

/** IRG4BC30U: VGE(th) 3 – 6 V, VCE(on) 1,95 V tipik @ 12 A / 15 V; PNP enjeksiyon eklemi + MOS kanal */
export const IGBT = { vth: 4.5, k: 0.994, vces: 600, ic: 23, pRated: 2 };
const IGBT_J = diodeParams({ vf: 0.8, ifwd: 12, n: 1.5 });

const IGBT_PART = {
  type: 'igbt',
  name: 'IGBT (IRG4BC30U, 600 V)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'Yalıtılmış kapılı bipolar transistör: MOSFET gibi kapı gerilimiyle (≥ 15 V önerilir) sürülür, BJT gibi düşük iletim düşümüyle yüksek gerilim anahtarlar (600 V, 23 A). İletimde C–E arası ~0,7 V eklem + direnç (12 A’de ~2 V). Gövde diyotu yoktur: ters akım geçirmez. İndüksiyon ocağı, motor inverteri, kaynak makinesi. Bacaklar: G C E.',
  terminals: [
    { x: -0.5, z: 0, name: 'G (kapı)' },
    { x: 0, z: 0, name: 'C (kollektör)' },
    { x: 0.5, z: 0, name: 'E (emiter)' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  internalNodes: () => 1,
  pRated: () => IGBT.pRated,
  stamp(ctx, c, st, e) {
    const [g, col, em] = e.nodes;
    const m = e.internal[0];
    stampDiode(ctx, col, m, st, 'vj', IGBT_J);
    stampFet(ctx, g, m, em, st, IGBT);
  },
  report(c, st, S) {
    const vge = S.v(0) - S.v(2);
    const I = snapI(diodeIV(S.v(1) - S.int(0), IGBT_J).I);
    const V = S.v(1) - S.v(2);
    const on = vge > IGBT.vth;
    return { V, I, P: Math.abs(V * I), vge, on, region: !on ? 'kesim' : V > vge - IGBT.vth + 0.8 ? 'aktif (doyum akımı)' : 'iletim' };
  },
  warn: (c, st, r) => {
    if (r.V > IGBT.vces) return `${c.label}: VCE ${r.V.toFixed(0)} V > 600 V.`;
    if (Math.abs(r.I) > IGBT.ic) return `${c.label}: ${amp(r.I)} > 23 A (25 °C).`;
    if (Math.abs(r.vge) > 20) return `${c.label}: VGE ${r.vge.toFixed(1)} V — kapı oksidi en çok ±20 V.`;
    if (r.on && r.vge < 10 && Math.abs(r.I) > 1) return `${c.label}: VGE ${r.vge.toFixed(1)} V düşük — IGBT tam iletime girmiyor, ısınır (15 V ile sür).`;
    return null;
  },
};

// ---------------------------------------------------------------- 2N3055 (TO-3 metal kılıf, NPN güç)

/** 2N3055: hFE 20 – 70 @ 4 A, VBE(on) ≤ 1,5 V @ 4 A, VCE(sat) ≤ 1,1 V @ 4 A / 0,4 A */
export const Q2N3055 = { Is: 5e-11, bf: 70, br: 5, n: 1.5, ikf: 4, rb: 1, re: 0.08, rc: 0.08, icmax: 15, vceo: 60, pRated: 5 };

const Q2N3055_PART = {
  type: 'q2n3055',
  name: 'Güç transistörü (2N3055, TO-3)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'Klasik NPN güç transistörü: 15 A, 60 V, 115 W (soğutucuyla). Metal TO-3 kılıfta yalnız iki bacak vardır (B ve E); kollektör kılıfın kendisidir — vidalardan biri C ucu olur. Kazancı düşüktür (4 A’de hFE 20 – 70), bu yüzden genelde bir sürücü transistörle (Darlington ya da BD139) sürülür. Lineer güç kaynakları, ses amfisi çıkış katı.',
  terminals: [
    { x: -1, z: 0.5, name: 'B (baz)' },
    { x: 1, z: 0.5, name: 'E (emiter)' },
    { x: 3, z: 0, name: 'C (kılıf)' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  internalNodes: () => 3,
  pRated: () => Q2N3055.pRated,
  stamp(ctx, c, st, e) {
    const [b, em, col] = e.nodes;
    const [bi, ei, ci] = e.internal;
    const P = Q2N3055;
    ctx.g(b, bi, 1 / P.rb);
    ctx.g(em, ei, 1 / P.re);
    ctx.g(col, ci, 1 / P.rc);
    stampBjt(ctx, ci, bi, ei, st, 'q', P, 1);
  },
  report(c, st, S) {
    const P = Q2N3055;
    const r = bjtReport(P, 1, S.int(2), S.int(0), S.int(1));
    const Ic = snapI(r.Ic);
    const Ib = snapI(r.Ib);
    const Vce = S.v(2) - S.v(1);
    let region = 'kesim';
    if (Ib > 1e-6) region = Vce < 1.2 && Ic < P.bf * Ib * 0.5 ? 'doyum' : 'aktif';
    return { V: Vce, I: Ic, Ib, vbe: S.v(0) - S.v(1), hfe: Ib > 1e-6 ? Ic / Ib : 0, P: Math.abs(Vce * Ic) + Math.abs((S.v(0) - S.v(1)) * Ib), region };
  },
  warn: (c, st, r) => {
    if (Math.abs(r.I) > Q2N3055.icmax) return `${c.label}: Ic ${amp(r.I)} > 15 A.`;
    if (r.V > Q2N3055.vceo) return `${c.label}: VCE ${r.V.toFixed(0)} V > 60 V (VCEO).`;
    if (r.P > 2 * Q2N3055.pRated) return `${c.label}: ${r.P.toFixed(1)} W — 2N3055 soğutucusuz ~5 W taşır; soğutucuya vidala (izolasyon pulu + termal macun).`;
    return null;
  },
};

// ---------------------------------------------------------------- TIP125 (PNP Darlington, TO-220)

/** İç yapı (datasheet eşdeğer devresi): Q1 sürücü, Q2 çıkış, R1 ≈ 8 kΩ (B–Q2 bazı), R2 ≈ 120 Ω (Q2 bazı–E), C–E koruma diyodu */
export const TIP125 = {
  q1: { Is: 1e-14, bf: 120, br: 3 },
  q2: { Is: 2e-12, bf: 40, br: 3, ikf: 4 },
  r1: 8000,
  r2: 120,
  re: 0.08,
  icmax: 5,
  vceo: 60,
  pRated: 2,
};
const TIP125_D = diodeParams({ vf: 0.85, ifwd: 1, n: 1.9 });

const TIP125_PART = {
  type: 'tip125',
  name: 'PNP Darlington (TIP125)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'TIP120’nin PNP eşi: iki PNP transistör tek kılıfta art arda bağlı, kazanç ≥ 1000, 5 A, 60 V. Yükü artı (+) taraftan anahtarlar (high-side): emiter +V’a, yük kollektörden GND’ye; baz emitere göre ~1,5 – 2,5 V aşağı çekilince iletir. Doyumda C–E ~1 – 2 V düşer. İçinde C–E koruma diyodu vardır. Bacaklar: B C E (sekme = C).',
  terminals: [
    { x: -0.5, z: 0, name: 'B (baz)' },
    { x: 0, z: 0, name: 'C (kollektör)' },
    { x: 0.5, z: 0, name: 'E (emiter)' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  internalNodes: () => 2,
  pRated: () => TIP125.pRated,
  stamp(ctx, c, st, e) {
    const [b, col, em] = e.nodes;
    const [m, ei] = e.internal;
    const P = TIP125;
    stampBjt(ctx, col, b, m, st, 'q1', P.q1, -1);
    stampBjt(ctx, col, m, ei, st, 'q2', P.q2, -1);
    ctx.g(b, m, 1 / P.r1);
    ctx.g(m, em, 1 / P.r2);
    ctx.g(ei, em, 1 / P.re);
    stampDiode(ctx, col, em, st, 'vd', TIP125_D);
  },
  report(c, st, S) {
    const P = TIP125;
    const [vB, vC, vE, vM, vEi] = [S.v(0), S.v(1), S.v(2), S.int(0), S.int(1)];
    const q1 = bjtReport(P.q1, -1, vC, vB, vM);
    const q2 = bjtReport(P.q2, -1, vC, vM, vEi);
    // PNP: emiterden kollektöre akan akım pozitif gösterilir
    const Ic = snapI(-(q1.Ic + q2.Ic));
    const Ib = snapI(-(q1.Ib + (vB - vM) / P.r1));
    const Vec = vE - vC;
    let region = 'kesim';
    if (Ib > 1e-6) region = Vec < 2 ? 'doyum' : 'aktif';
    return { V: Vec, I: Ic, Ib, veb: vE - vB, hfe: Ib > 1e-6 ? Ic / Ib : 0, P: Math.abs(Vec * Ic), region };
  },
  warn: (c, st, r) => {
    if (Math.abs(r.I) > TIP125.icmax) return `${c.label}: ${amp(r.I)} > 5 A.`;
    if (r.V > TIP125.vceo) return `${c.label}: VEC ${r.V.toFixed(0)} V > 60 V.`;
    return null;
  },
};

// ---------------------------------------------------------------- 4N35 optokuplör (baz bacaklı)

const OPTO_LED = diodeParams({ vf: 1.3, ifwd: 0.05, n: 1.8 });
/** Fototransistör: Iph = k·IF (C–B fotodiyot), β = 450 → CTR ≈ k·(β+1) ≈ %135 (baz açık) */
export const OPTO4N35 = { k: 0.003, q: { Is: 2e-14, bf: 450, br: 6 } };

const OPTO4N35_PART = {
  type: 'opto4n35',
  name: 'Optokuplör (4N35, bazlı)',
  prefix: 'U',
  category: 'Entegre',
  desc: '6 bacaklı DIP optokuplör: IR LED’in ışığı fototransistörün baz bölgesine düşer, giriş ve çıkış arasında 5 kV yalıtım vardır. PC817’den farkı baz ucunun dışarı çıkmasıdır: B–E arasına direnç (100 kΩ – 1 MΩ) takılırsa yavaş sızıntılar bastırılır, hız artar ama kazanç düşer. CTR ≥ %100 (IF = 10 mA). Bacaklar: 1 A, 2 K, 3 boş, 4 E, 5 C, 6 B.',
  terminals: dip(['Anot', 'Katot', 'NC', 'Emiter', 'Kollektör', 'Baz']),
  nonlinear: true,
  defaults: () => ({}),
  pRated: () => 0.25,
  // iç baz düğümü: baz bacağı boşta bırakılabilir (en yaygın kullanım)
  internalNodes: () => 1,
  stamp(ctx, c, st, e) {
    const [a, k, , em, col, bp] = e.nodes;
    const b = e.internal[0];
    stampDiode(ctx, a, k, st, 'vd', OPTO_LED);
    const If = Math.max(0, diodeIV(st.vd ?? 0, OPTO_LED).I);
    ctx.g(bp, b, 100);
    ctx.g(col, b, 1e-11);
    ctx.g(b, em, 1e-11);
    // ışıkla üretilen C → B akımı (LED akımından tek yönlü bağlaşım)
    ctx.i(col, b, OPTO4N35.k * If);
    stampBjt(ctx, col, b, em, st, 'q', OPTO4N35.q, 1);
    if (Math.abs(If - (st.ifPrev ?? -1)) > 1e-9 + 1e-6 * If) ctx.limited = true;
    st.ifPrev = If;
  },
  report(c, st, S) {
    const If = Math.max(0, diodeIV(S.v(0) - S.v(1), OPTO_LED).I);
    const [vE, vC, vB] = [S.v(3), S.v(4), S.int(0)];
    const q = bjtReport(OPTO4N35.q, 1, vC, vB, vE);
    const Ic = snapI(q.Ic + OPTO4N35.k * If);
    return { V: vC - vE, I: Ic, If: snapI(If), ctr: If > 1e-5 ? Ic / If : 0, P: Math.abs((vC - vE) * Ic) + Math.abs((S.v(0) - S.v(1)) * If) };
  },
  warn: (c, st, r) => {
    if (r.If > 0.06) return `${c.label}: LED akımı ${mA(r.If)} > 60 mA — seri direnci büyüt.`;
    if (Math.abs(r.I) > 0.1) return `${c.label}: çıkış akımı ${mA(r.I)} > 100 mA.`;
    if (r.V > 30) return `${c.label}: VCE ${r.V.toFixed(0)} V > 30 V.`;
    return null;
  },
};

// ---------------------------------------------------------------- UJT (2N2646)

/** 2N2646: RBB 4,7 – 9,1 kΩ (tipik 7), η 0,56 – 0,75 (tipik 0,65), Ip ≤ 5 µA, Iv ≥ 4 mA */
export const UJT = { rbb: 7000, eta: 0.65, i0: 3.3e-4, rs: 20 };
const UJT_D = diodeParams({ vf: 0.7, ifwd: 0.001, n: 1.6 });
/** B1 tarafı direnç: emiter akımı arttıkça iletkenlik kiplenir (deliklerle dolar) */
const ujtRb1 = (ie) => (UJT.rbb * UJT.eta) / (1 + Math.max(0, ie) / UJT.i0) + UJT.rs;

const UJT_PART = {
  type: 'ujt',
  name: 'Tek eklemli transistör (UJT, 2N2646)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'N tipi silisyum çubuğun iki ucu B1 ve B2, ortaya yakın bir P eklemi emiter (E). B2–B1 arası gerilim çubukta η oranında bölünür (η ≈ 0,65). Emiter gerilimi tepe değerini (Vp ≈ η·VBB + 0,5 V) aşınca emiter iletir, B1 tarafı deliklerle dolup direnci çöker ve kondansatör hızla boşalır (negatif direnç). Tek transistörlü gevşemeli osilatör, testere dişi üreteci, tristör tetikleme. Bacaklar: E B1 B2.',
  terminals: [
    { x: -0.5, z: 0, name: 'E (emiter)' },
    { x: 0, z: 0, name: 'B1' },
    { x: 0.5, z: 0, name: 'B2' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  internalNodes: () => 1,
  pRated: () => 0.3,
  stamp(ctx, c, st, e) {
    const [em, b1, b2] = e.nodes;
    const n = e.internal[0];
    ctx.g(b2, n, 1 / (UJT.rbb * (1 - UJT.eta)));
    const vn = ctx.v(n);
    const raw = ctx.v(em) - vn;
    const vd = pnjlim(raw, st.vd ?? 0, UJT_D.nVt, UJT_D.vcrit);
    if (Math.abs(vd - raw) > 1e-9) ctx.limited = true;
    st.vd = vd;
    stampNumeric(
      ctx,
      [em, n, b1],
      (v) => {
        const ie = diodeIV(v[0] - v[1], UJT_D).I;
        const ir = (v[1] - v[2]) / ujtRb1(ie);
        return [ie, ir - ie, -ir];
      },
      [vn + vd, vn, ctx.v(b1)],
    );
  },
  report(c, st, S) {
    const [vE, vB1, vB2, vN] = [S.v(0), S.v(1), S.v(2), S.int(0)];
    const ie = diodeIV(vE - vN, UJT_D).I;
    const ib2 = (vB2 - vN) / (UJT.rbb * (1 - UJT.eta));
    const veb1 = vE - vB1;
    return { V: veb1, I: snapI(ie), ib2: snapI(ib2), vbb: vB2 - vB1, P: Math.abs(veb1 * ie) + Math.abs((vB2 - vB1) * ib2), on: ie > 1e-4 };
  },
  warn: (c, st, r) => {
    if (r.vbb > 35) return `${c.label}: B2–B1 ${r.vbb.toFixed(0)} V > 35 V.`;
    if (r.I > 0.05) return `${c.label}: sürekli emiter akımı ${mA(r.I)} > 50 mA — darbe akımı ancak 2 A (10 µs) olabilir.`;
    if (r.I < -1e-5) return `${c.label}: emiter ters kutuplu (E–B2 ters gerilimi en çok 30 V).`;
    return null;
  },
};

// ---------------------------------------------------------------- PUT (2N6027)

/** 2N6027: VT (A–G kayması) ≈ 0,7 V, Ip ≈ 4 µA, Iv ≈ 70 µA (RG = 10 kΩ), VF ≈ 0,8 V @ 50 mA */
export const PUT = { ip: 4e-6, iv: 70e-6 };
const PUT_AG = diodeParams({ vf: 0.55, ifwd: 4e-6, n: 1.8 });
const PUT_ON = diodeParams({ vf: 0.8, ifwd: 0.05, n: 2 });

const PUT_PART = {
  type: 'put',
  name: 'Programlanabilir UJT (PUT, 2N6027)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'Anot kapılı küçük tristör: kapı gerilimi iki dirençle istenen değere “programlanır”. Anot, kapıdan ~0,7 V yükseğe çıkıp tepe akımı (Ip ≈ 4 µA) aşılınca anottan katoda iletir ve akım vadi akımının (Iv ≈ 70 µA) altına inene kadar iletimde kalır. UJT’nin yerine: η ve RBB dirençlerle seçilir, çok düşük akımla çalışır. Gevşemeli osilatör, uzun süreli zamanlayıcı, SCR tetikleme. Bacaklar: A G K.',
  terminals: [
    { x: -0.5, z: 0, name: 'A (anot)' },
    { x: 0, z: 0, name: 'G (kapı)' },
    { x: 0.5, z: 0, name: 'K (katot)' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  initState: () => ({ on: false }),
  pRated: () => 0.3,
  stamp(ctx, c, st, e) {
    const [a, g, k] = e.nodes;
    stampDiode(ctx, a, g, st, 'vag', PUT_AG);
    if (st.on) stampDiode(ctx, a, k, st, 'vak', PUT_ON);
    else ctx.g(a, k, 1e-10);
  },
  report(c, st, S) {
    const [vA, vG, vK] = [S.v(0), S.v(1), S.v(2)];
    const iag = diodeIV(vA - vG, PUT_AG).I;
    const iak = st.on ? diodeIV(vA - vK, PUT_ON).I : (vA - vK) * 1e-10;
    return { V: vA - vK, I: snapI(iag + iak), iag: snapI(iag), iak: snapI(iak), vag: vA - vG, P: Math.abs((vA - vK) * iak), on: !!st.on };
  },
  check(c, st, r, S, env) {
    if (!st.on && r.iag > PUT.ip && r.V > 0.5) {
      st.on = true;
      return true;
    }
    if (st.on && r.iak < PUT.iv) {
      st.on = false;
      return true;
    }
    return false;
  },
  warn: (c, st, r) => {
    if (r.iak > 0.15) return `${c.label}: sürekli anot akımı ${mA(r.iak)} > 150 mA.`;
    if (r.V > 40) return `${c.label}: A–K ${r.V.toFixed(0)} V > 40 V.`;
    return null;
  },
};

export const PARTS = [VARICAP_PART, RESONATOR, TOROID, TRIMCAP, X2CAP, INRUSHNTC, THERMALFUSE, CMCHOKE, GDT_PART, IGBT_PART, Q2N3055_PART, TIP125_PART, OPTO4N35_PART, UJT_PART, PUT_PART];

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });

export const SHEETS = {
  varicap: S(
    (c) => [['Model', 'MV2109 (onsemi)'], ['Kapasite', '33 pF ±%10 (VR = 4 V, 1 MHz)'], ['Ayar oranı C2/C30', '2,5 – 3,2'], ['Ters gerilim', 'en çok 30 V'], ['Kalite faktörü Q', '≥ 150 (4 V, 50 MHz)'], ['Kılıf', 'TO-92 (2 bacak)']],
    { Katot: 'Katot — ayar gerilimi (+) buraya, genelde 47 – 100 kΩ üzerinden', Anot: 'Anot — GND ya da tank devresinin soğuk ucu' },
    'Ters kutuplu PN ekleminin tükenim bölgesi, iki plaka arasındaki yalıtkan gibidir. Ters gerilim büyüdükçe bölge genişler ve kapasite C = Cj0 / (1 + VR/φ)^m bağıntısıyla küçülür (MV2109: hiperabrupt olmayan, m ≈ 0,4).',
    ['VCO ve PLL’de frekans ayarı (LC tank)', 'FM vericide modülasyon (ses sinyali ayar gerilimine eklenir)', 'Radyo alıcısında elektronik istasyon ayarı'],
    ['İleri kutuplanırsa sıradan diyot gibi iletir; ayar gerilimi her zaman katot tarafında + olmalı.', 'Ayar gerilimini büyük dirençle (≥ 47 kΩ) ver; RF sinyal kaynağa kaçmasın.', 'Ayar gerilimindeki gürültü doğrudan frekans gürültüsüne dönüşür: iyi filtrele.'],
  ),
  resonator: S(
    (c) => [['Frekans', `${c.props.freq} MHz`], ['Başlangıç toleransı', '±%0,5'], ['Sıcaklıkla kayma', '±%0,2 (−20 … +80 °C)'], ['Dahili yük kapasitesi', '2 × 15 pF'], ['Kılıf', 'Daldırma epoksi, 3 bacak, 2,5 mm aralık']],
    { 1: 'Osilatör girişi/çıkışı (XTAL1)', '2 (GND)': 'Orta bacak — dahili kondansatörlerin ortak ucu, GND’ye', 3: 'Osilatör çıkışı/girişi (XTAL2)' },
    'PZT seramik plaka elektrotlarla uyarılınca mekanik rezonansında titreşir ve elektriksel olarak bir seri LC gibi davranır. Mikrodenetleyicinin evirici osilatör katı ile birlikte Pierce osilatörü oluşur; iki yük kondansatörü gövdenin içindedir.',
    ['ATmega328P (Arduino Uno / Nano klonları) 16 MHz saat', 'UART zamanlaması ve uzaktan kumanda çipleri', 'Kristalin gerekmediği ucuz zamanlama devreleri'],
    ['Hassas zaman (saat, USB) için kristal kullan: ±%0,5 = günde ~7 dakika sapma.', 'Orta bacağı mutlaka GND’ye bağla.', 'Dış uçlara ayrıca 22 pF ekleme; frekans kayar, osilatör çalışmayabilir.'],
  ),
  toroid: S(
    (c) => {
      const m = toroidModel(c);
      return [['Endüktans', `${Math.round(m.L * 1e6)} µH (sıfır akımda)`], ['Anma akımı', `${dec(m.irated)} A`], ['DC direnci', `≈ ${dec(Math.round(m.dcr * 1000))} mΩ`], ['Çekirdek', 'Demir tozu toroid (T80-26 sınıfı, sarı/beyaz)'], ['Anma akımında L', '≈ %80 (yumuşak doyum)'], ['Montaj', 'Dikey, 10,16 mm bacak aralığı']];
    },
    { 1: 'Sargı ucu 1', 2: 'Sargı ucu 2 (kutupsuz)' },
    'Faraday yasası: v = L·di/dt. Kapalı halka çekirdek akıyı içinde tutar; demir tozundaki dağıtılmış hava aralığı enerji depolar ve doyumu yumuşatır — akım arttıkça endüktans ani değil, yavaş yavaş düşer.',
    ['Buck / boost DC-DC dönüştürücü enerji bobini', 'Ses amfisi ve güç kaynağında LC filtre', 'Arduino projelerinde LM2596 modülü yedeği'],
    ['Akım anma değerini aşarsa endüktans düşer, dalgalanma akımı artar ve dönüştürücü ısınır.', 'Emaye teli kazıyıp kalaylamadan lehimleme: emaye iletmez.', 'Manyetik alan çok az dışarı taşar ama demir vida/kutu yakınında L değişir.'],
  ),
  trimcap: S(
    (c) => [['Kapasite aralığı', trimcapModel(c).name], ['Şu an', `${dec(trimcapPF(c).toFixed(1))} pF`], ['Dayanma gerilimi', '100 V DC'], ['Ayar açısı', '180° (yarım tur, sonsuz döner)'], ['Q', '≥ 300 (1 MHz)'], ['Gövde', '6 mm, seramik dielektrik']],
    { Rotor: 'Döner plaka (vida ile aynı uç) — GND’ye bağla', Stator: 'Sabit plaka — sıcak (sinyal) uca' },
    'Yarım daire biçimli döner (rotor) ve sabit (stator) metal plakalar ince seramik dielektrikle ayrılır. Rotor dönünce örtüşme alanı değişir: C = ε·A/d. Plaka yarım daire olduğundan 180° dönüşte en küçükten en büyük kapasiteye gidilir.',
    ['Kristal osilatör frekansını tam ayarlamak (saat, RTC)', 'RF filtre, anten uyum ve IF trafosu ayarı', 'Osiloskop probu dengeleme kondansatörü'],
    ['Rotor (vida) ucunu GND’ye bağla: tornavida değince frekans kaymaz.', 'Ayarı metal olmayan (plastik/seramik uçlu) tornavidayla yap.', 'Kapasite pF düzeyindedir; breadboard ve kabloların kaçak kapasitesi (≈ 2 – 5 pF) hesaba girer.'],
  ),
  x2cap: S(
    (c) => [['Kapasite', X2_C.find(([v]) => v === c.props.capacitance)?.[1] ?? `${dec(c.props.capacitance)} µF`], ['Sınıf', 'X2 (IEC 60384-14), darbe 2,5 kV'], ['Anma gerilimi', '275 V AC (≈ 310 V AC kısa süre)'], ['Dielektrik', 'Metalize polipropilen (MKP), kendini onaran'], ['Tolerans', '±%10 (K)'], ['Bacak aralığı', `${dec(X2_SIZES[c.props.capacitance]?.pitch ?? 15.24)} mm`]],
    { 1: 'Uç 1 — L (faz) hattı (kutupsuz)', 2: 'Uç 2 — N (nötr) hattı (kutupsuz)' },
    'Polipropilen film üzerine buharla çöktürülmüş ince metal tabakalar sarılır. Şebeke darbesiyle bir noktada delinme olursa çevredeki metal anında buharlaşır ve kısa devre kalmaz (kendini onarma). X sınıfı hatlar arasına (L–N) bağlanır: arızası elektrik çarpmasına yol açmaz, yalnız sigortayı attırabilir.',
    ['EMI filtresi: L–N arasına 100 – 470 nF', 'Kapasitif besleme (transformatörsüz LED lamba): Xc = 1/(2πfC)', 'Triyak dimmer ve motor kontrolünde parazit bastırma (RC söndürücü)'],
    ['230 V hayati tehlike! Yalnızca simülasyonda dene; gerçek bağlantıyı yetkili kişi yapmalı.', 'Şebekeye asla sıradan MKT / seramik kondansatör bağlama: delinince yanar.', 'Fiş çekildikten sonra kondansatör dolu kalır: paralel 470 kΩ – 1 MΩ boşaltma direnci koy.', 'Gövdeye (toprak/koruma) Y sınıfı kondansatör bağlanır, X2 değil.'],
  ),
  inrushntc: S(
    (c) => [['Model', 'MF72 5D-9'], ['R (25 °C)', '5 Ω ±%20'], ['B sabiti', '≈ 3000 K'], ['En büyük sürekli akım', '2 A'], ['Sıcakken direnç', '≈ 0,2 – 0,3 Ω (2 A’de)'], ['Isıl zaman sabiti', '≈ 35 s'], ['Disk çapı', '≈ 10 mm (9 mm sınıfı)']],
    { 1: 'Uç 1 (kutupsuz) — giriş hattına seri', 2: 'Uç 2 (kutupsuz)' },
    'NTC seramiğin direnci sıcaklıkla üstel düşer: R(T) = R25·e^(B·(1/T − 1/298 K)). Açılışta soğuk ve yüksek dirençli olduğundan ani şarj akımını sınırlar; ardından yük akımı I²·R ısısıyla diski ısıtır ve direnç birkaç yüz miliohma iner.',
    ['Anahtarlamalı güç kaynağı girişi (köprüden önce, L hattına seri)', 'Büyük elektrolitik kondansatörlü doğrultucular', 'Akkor lamba ve motor açılış akımı yumuşatma'],
    ['Gövde 100 – 150 °C’ye ısınır: plastiğe değdirme, bacakları uzun bırak.', 'Kısa kesintide sıcak kalır ve korumaz; gerekiyorsa röleyle köprüle.', 'Sıcaklık ölçmek için değil, güç devresi içindir (sensör NTC’si ayrı parça).'],
  ),
  thermalfuse: S(
    (c) => [['Açma sıcaklığı Tf', `${c.props.tf} °C (+0 / −4 °C)`], ['Tutma sıcaklığı Th', `≈ ${c.props.tf - 25} °C (bu sıcaklıkta yıllarca açmaz)`], ['Anma akımı / gerilimi', '10 A / 250 V AC'], ['İç direnç', '≈ 3 mΩ'], ['En yüksek sıcaklık Tm', '≈ 200 °C (açıkken)'], ['Kılıf', 'Eksenel metal, Ø 4 × 11 mm']],
    { 1: 'Metal kılıf ucu', 2: 'Seramik burçlu (yalıtılmış) uç' },
    'Kılıfın içinde, yay basıncıyla kontağa bastırılmış ergiyen organik bir pelet vardır. Tf sıcaklığında pelet erir ve yaylar hareketli kontağı ayırır; devre kalıcı olarak açılır. Isı, bacaklardan ve gövdeden iletimle gelir.',
    ['Saç kurutma makinesi, kettle, tost makinesi ısıtıcı koruması', 'Transformatör ve motor sargısına gömülü aşırı ısı koruması', 'Pil paketi ve şarj cihazı'],
    ['Lehimleme sıcağı sigortayı açabilir: bacağı gövdeden en az 10 mm uzakta lehimle, pense ile ısıyı tut. Mümkünse sıkma (krimp) bağlantı kullan.', 'Bacağı gövde dibinden bükme; 3 mm’den uzakta bük.', 'Açan sigortayı köprüleme: önce aşırı ısınmanın nedenini bul.'],
  ),
  cmchoke: S(
    (c) => {
      const m = cmModel(c);
      return [['Endüktans (her sargı)', `${Math.round(m.L * 1000)} mH (1 kHz)`], ['Anma akımı', `${dec(m.irated)} A`], ['DC direnci (her sargı)', `≈ ${dec(Math.round(m.dcr * 1000))} mΩ`], ['Kaçak (fark modu) endüktans', '≈ %1 · L'], ['Çekirdek', 'MnZn ferrit toroid, plastik ayırıcılı taban'], ['Yalıtım (sargılar arası)', '≥ 1500 V AC']];
    },
    { 'A1 (•)': '1. sargı girişi (nokta: sargı başlangıcı)', A2: '1. sargı çıkışı', 'B1 (•)': '2. sargı girişi (nokta: sargı başlangıcı)', B2: '2. sargı çıkışı' },
    'İki sargı aynı çekirdeğe aynı yönde sarılır. Fark modu (yük) akımı birinde girip diğerinden döner: akılar birbirini götürür, yalnız küçük kaçak endüktans kalır. Ortak modda akımlar aynı yönde akar, akılar toplanır ve bobin L(1 + k) kadar endüktans gösterir.',
    ['Şebeke EMI filtresi (X2 + Y kondansatörlerle birlikte)', 'SMPS girişi, USB / CAN / RS-485 veri hatları', 'Motor sürücü kablolarında yayılan gürültüyü azaltma'],
    ['Sargı yönü önemli: noktalı uçlar aynı tarafa (ikisi de girişe) gelmeli; ters bağlanırsa yük akımı tam endüktansı görür ve çekirdek doyar.', 'Anma akımını aşma: ferrit doyunca filtre çalışmaz.', 'Sargılar arası yalıtım şebeke için yeterli olmalı.'],
  ),
  gdt: S(
    [['Model', 'Bourns 2027-09 tipi (2 elektrotlu)'], ['DC ateşleme gerilimi', '90 V ±%20 (100 V/s)'], ['Darbe ateşleme', '≤ 500 V (100 V/µs)'], ['Ark gerilimi', '≈ 10 – 20 V'], ['Yalıtım direnci', '≥ 1 GΩ (50 V)'], ['Kapasite', '< 1 pF'], ['Darbe akımı', '10 kA (8/20 µs)']],
    { 1: 'Elektrot 1 (kutupsuz) — korunan hat', 2: 'Elektrot 2 — toprak (GND / PE)' },
    'Seramik tüpteki soy gaz normalde yalıtkandır. Elektrotlar arası gerilim ateşleme değerini aşınca gaz iyonlaşır (Townsend çığı), önce ışıma sonra ark boşalması başlar; ark gerilimi düşük olduğundan büyük akım az ısıyla taşınır. Akım küçülünce ark söner ve tüp yalıtkana döner.',
    ['Telefon / ADSL / Ethernet hattı yıldırım koruması', 'Anten girişleri (çok düşük kapasite RF’yi bozmaz)', 'Şebekede MOV ile seri: MOV’un kaçak akımını sıfırlar'],
    ['DC beslemeye doğrudan paralel bağlama: ark sönmez (follow-on akımı), tüp ısınır. Seri sigorta / PTC kullan.', 'Tepki süresi (µs) yavaştır: hassas girişlerde arkasına TVS diyot koy.', 'Ömrü darbe sayısıyla sınırlıdır; büyük darbeden sonra ateşleme gerilimi kayabilir.'],
  ),
  igbt: S(
    [['Model', 'IRG4BC30U (Infineon/IR, UltraFast)'], ['VCES', '600 V'], ['IC', '23 A (25 °C) · 12 A (100 °C)'], ['VCE(on)', '1,95 V tipik (12 A, VGE = 15 V)'], ['VGE(th)', '3,0 – 6,0 V'], ['Güç', '100 W (soğutuculu, TC = 25 °C)'], ['Kılıf', 'TO-220AB']],
    { 'G (kapı)': 'Kapı — 15 V sürücüyle, 10 – 47 Ω seri direnç', 'C (kollektör)': 'Kollektör (metal sekme de C’dir)', 'E (emiter)': 'Emiter — sürücü GND’si buraya' },
    'Kapı gerilimi MOS kanalını açar; kanal akımı, kollektör tarafındaki P+ katmanından N bölgeye delik enjekte eden bir PNP transistörün bazını sürer. Enjekte edilen taşıyıcılar sürüklenme bölgesinin direncini düşürür (iletkenlik kiplemesi): yüksek gerilimde bile iletim düşümü küçük kalır, ama ~0,7 V eklem gerilimi hiç kaybolmaz.',
    ['İndüksiyon ocağı, kaynak makinesi, UPS inverteri', 'Motor sürücü (frekans konvertörü) köprüleri', 'Elektronik ateşleme, flaş devreleri'],
    ['Kapıyı 15 V ile sür; 5 V’luk Arduino pini yetmez (sürücü entegre ya da transistörlü kat kullan).', 'Gövde diyotu yoktur (U tipi): endüktif yükte dışarıdan hızlı diyot (UF4007, ultra hızlı) ekle ya da UD (diyotlu) modeli seç.', 'Kapıyı boşta bırakma: 10 kΩ G–E direnci kaçak gerilimle kendiliğinden açılmayı önler.'],
  ),
  q2n3055: S(
    [['Model', '2N3055 (ST / onsemi)'], ['VCEO', '60 V'], ['IC', '15 A'], ['hFE', '20 – 70 (IC = 4 A, VCE = 4 V)'], ['VCE(sat)', '≤ 1,1 V (IC = 4 A, IB = 0,4 A)'], ['VBE(on)', '≤ 1,5 V (IC = 4 A, VCE = 4 V)'], ['Güç', '115 W (TC = 25 °C)'], ['Kılıf', 'TO-3 (TO-204AA) metal']],
    { 'B (baz)': 'Baz pimi', 'E (emiter)': 'Emiter pimi', 'C (kılıf)': 'Kollektör = metal kılıf (vida / montaj deliği)' },
    'Çok difüzyonlu, epitaksiyel tabanlı NPN güç transistörü: geniş çip, büyük kollektör akımlarını taşır ama baz bölgesi kalın olduğundan kazancı düşüktür ve yüksek akımda daha da azalır. Kollektör çipin altına, dolayısıyla doğrudan çelik kılıfa bağlıdır.',
    ['Seri regülatörlü (lineer) güç kaynağı geçiş transistörü', 'Ses amfisi çıkış katı (MJ2955 PNP eşiyle)', 'Akım kaynağı, elektronik yük, motor sürme'],
    ['Kılıf kollektördür: soğutucuya mika/silikon pul ve yalıtım burcuyla bağla.', 'Kazanç düşük: 4 A için ~100 – 200 mA baz akımı gerekir; sürücü transistör kullan.', 'İkinci kırılma (güvenli çalışma alanı) sınırına dikkat: yüksek gerilim + yüksek akım birlikte yasak.'],
  ),
  tip125: S(
    [['Model', 'TIP125 (PNP Darlington, TIP120 eşi)'], ['VCEO', '−60 V'], ['IC', '−5 A (darbe −8 A)'], ['hFE', '≥ 1000 (IC = −3 A, VCE = −3 V)'], ['VCE(sat)', '≤ 2 V (IC = −3 A, IB = −12 mA)'], ['VBE(on)', '≤ 2,5 V (IC = −3 A)'], ['Güç', '2 W (soğutucusuz) · 65 W (soğutuculu)']],
    { 'B (baz)': 'Baz — emitere göre aşağı çekilince iletir (1 – 4,7 kΩ ile)', 'C (kollektör)': 'Kollektör (metal sekme) — yüke', 'E (emiter)': 'Emiter — +V beslemeye' },
    'Sürücü PNP’nin emiter akımı çıkış PNP’nin bazını besler, kazançlar çarpılır (β1·β2). İçteki ~8 kΩ ve ~120 Ω dirençler kapanışı hızlandırır ve kaçak akımı bastırır; C–E arasında endüktif geri teptirmeye karşı bir diyot bulunur.',
    ['High-side yük anahtarı (+12 V’tan LED şerit, motor, solenoid)', 'H köprüsünde TIP120 ile tamamlayıcı çift', 'Lineer regülatör geçiş elemanı'],
    ['Emiter 5 V’tan yüksek bir beslemedeyse Arduino pini doğrudan sürmez: bazı NPN transistörle GND’ye çek.', 'Doyum düşümü 1 – 2 V: 3 A’de 3 – 6 W ısı → soğutucu.', 'Endüktif yükte dahili diyot var ama yüke paralel serbest geçiş diyodu yine önerilir.'],
  ),
  opto4n35: S(
    [['Model', '4N35 (Vishay / onsemi)'], ['LED VF', '1,3 V tipik (IF = 50 mA), en çok 1,5 V'], ['LED akımı', 'en çok 60 mA'], ['CTR', '≥ %100 (IF = 10 mA, VCE = 10 V)'], ['VCEO', '30 V'], ['Yalıtım', '5000 V RMS'], ['Kılıf', 'DIP-6']],
    { Anot: '1 · LED anodu', Katot: '2 · LED katodu', NC: '3 · bağlantısız', Emiter: '4 · fototransistör emiteri', Kollektör: '5 · fototransistör kollektörü', Baz: '6 · fototransistör bazı (boş bırakılabilir)' },
    'GaAs IR LED (≈ 940 nm) ışığı saydam yalıtkan üzerinden silisyum fototransistörün kollektör–baz eklemine düşer. Üretilen foto akım baz akımı gibi davranır ve β ile çarpılır. Baz ucu dışarı çıktığından B–E arasına direnç bağlanarak hız ve gürültü bağışıklığı kazanç pahasına artırılır.',
    ['Mikrodenetleyici ile 12 – 24 V endüstriyel giriş/çıkış yalıtımı', 'MIDI girişi (standart devre), şebeke sıfır geçiş algılama', 'Anahtarlamalı güç kaynağında geri besleme yalıtımı'],
    ['LED’e seri direnç: 5 V → 330 Ω (≈ 11 mA).', 'Çıkışta pull-up kullan (1 – 10 kΩ); yükselme süresi RL ile uzar.', 'Baz–emiter direnci çok küçükse (≤ 10 kΩ) transistör hiç açmaz.'],
  ),
  ujt: S(
    [['Model', '2N2646 (tek eklemli transistör)'], ['RBB (taban arası direnç)', '4,7 – 9,1 kΩ'], ['η (iç oran)', '0,56 – 0,75'], ['Tepe akımı Ip', '≤ 5 µA (VB2B1 = 25 V)'], ['Vadi akımı Iv', '≥ 4 mA'], ['VB2B1', 'en çok 35 V'], ['Kılıf', 'TO-18 metal']],
    { 'E (emiter)': 'Emiter — zamanlama kondansatörüne', B1: 'Taban 1 — çıkış darbesi (küçük direnç üzerinden GND’ye)', B2: 'Taban 2 — +V’a (sıcaklık dengeleme direnciyle)' },
    'Hafif katkılı N çubuğun direnci (RBB) B2–B1 gerilimini η oranında böler. Emiter gerilimi Vp = η·VBB + VD’yi geçince PN eklemi iletir, B1 bölgesine delik enjekte edilir ve bu bölgenin direnci çöker: emiter gerilimi düşerken akım artar (negatif direnç). Akım vadi değerinin altına inince eleman kapanır.',
    ['Gevşemeli osilatör: f ≈ 1 / (R·C·ln(1/(1 − η)))', 'Tristör / triyak tetikleme darbesi (B1 direnci üzerinden)', 'Testere dişi üreteci, zamanlayıcı'],
    ['Zamanlama direnci R, tepe akımını (Ip) sağlayacak kadar küçük, vadi akımından (Iv) az akım verecek kadar büyük olmalı: (V − Vp)/Ip > R > (V − Vv)/Iv.', 'Emiter darbe akımı en çok 2 A (10 µs); büyük kondansatörde seri direnç ekle.', 'Bacak sırası üreticiye göre değişebilir; ohmmetreyle B1–B2 (≈ 7 kΩ, iki yönde aynı) bul.'],
  ),
  put: S(
    [['Model', '2N6027 (onsemi)'], ['Kayma gerilimi VT', '0,2 – 1,6 V (tipik 0,7 V, RG = 10 kΩ)'], ['Tepe akımı Ip', '≈ 4 µA (RG = 10 kΩ) · ≈ 1,25 µA (RG = 1 MΩ)'], ['Vadi akımı Iv', '≈ 70 µA (RG = 10 kΩ)'], ['İleri gerilim VF', '0,8 V tipik (IF = 50 mA)'], ['Gerilim', 'en çok 40 V'], ['Kılıf', 'TO-92']],
    { 'A (anot)': 'Anot — zamanlama kondansatörüne', 'G (kapı)': 'Kapı — R1/R2 gerilim bölücüsüne (η = R2/(R1+R2))', 'K (katot)': 'Katot — çıkış darbesi (direnç üzerinden GND’ye)' },
    'Dört katmanlı (PNPN) anot kapılı tristördür. Anot, kapıdan bir diyot düşümü yükseğe çıkınca A–G eklemi iletir, iç PNP–NPN çifti birbirini besleyerek mandallanır ve kondansatör katottan boşalır. Kapı gerilimi dış dirençlerle seçildiğinden tepe gerilimi “programlanabilir”.',
    ['Çok düşük akımlı gevşemeli osilatör ve uzun zamanlayıcı (saniyeler – dakikalar)', 'SCR / triyak tetikleme', 'Düşük güçlü flaşör, pil ömrü uzun alarm devreleri'],
    ['Zamanlama direnci üzerinden gelen akım Ip’den büyük, Iv’den küçük olmalı; yoksa osilatör tetiklenmez ya da iletimde kalır.', 'Kapı bölücüsünün eşdeğer direnci (RG) Ip ve Iv’yi belirler.', 'Sürekli anot akımı en çok 150 mA.'],
  ),
};

export const PRICES = { varicap: 12, resonator: 4, toroid: 25, trimcap: 6, x2cap: 8, inrushntc: 6, thermalfuse: 5, cmchoke: 22, gdt: 18, igbt: 45, q2n3055: 35, tip125: 20, opto4n35: 10, ujt: 40, put: 15 };

export const EN = {
  varicap: 'Varactor diode (MV2109, 33 pF)',
  resonator: 'Ceramic resonator (3-pin)',
  toroid: 'Toroidal power inductor',
  trimcap: 'Trimmer capacitor (6 mm)',
  x2cap: 'X2 safety capacitor (275 VAC)',
  inrushntc: 'Inrush current limiter NTC (5D-9)',
  thermalfuse: 'Thermal fuse (Tf 115 °C)',
  cmchoke: 'Common mode choke',
  gdt: 'Gas discharge tube (GDT, 90 V)',
  igbt: 'IGBT (IRG4BC30U)',
  q2n3055: 'Power transistor (2N3055, TO-3)',
  tip125: 'PNP Darlington (TIP125)',
  opto4n35: 'Optocoupler (4N35)',
  ujt: 'Unijunction transistor (2N2646)',
  put: 'Programmable UJT (2N6027)',
};

export const GLYPHS = { varicap: '🎚', resonator: '〰️', toroid: '🍩', trimcap: '🪛', x2cap: '🟨', inrushntc: '🔥', thermalfuse: '🌡️', cmchoke: '🧲', gdt: '⚡', igbt: '🔲', q2n3055: '🪙', tip125: '💪', opto4n35: '🔆', ujt: '📈', put: '⏱️' };
