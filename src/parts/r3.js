// r3 malzemeleri: CMOS/74HC kapı aileleri, op-amp ve karşılaştırıcılar, regülatörler, tristörler,
// koruma elemanları, bağlantı elemanları, yeni anahtarlar, çıkış elemanları ve sensör modülleri.
import { twoTerm, clamp, diodeParams, diodeIV, stampDiode, stampNumeric, softmin, softmax } from './util.js';
import { dip, stampOut, supplyV, inLevel, sameOut } from './digital.js';
import { PARTS as BASIC, capacitor } from './basic.js';
import { PARTS as V5 } from './v5.js';
import { PARTS as V9, row, power, drive, analogSensor } from './v9.js';

const SW_R = 1e-3;
const byType = (list, t) => list.find((p) => p.type === t);
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);

/** Mevcut bir parçanın elektriksel davranışını yeni tür/isimle kopyala. */
function clone(base, over) {
  const def = { ...base, ...over };
  if (over.defaults === undefined && over.extraDefaults) {
    const d0 = base.defaults;
    def.defaults = () => ({ ...d0(), ...over.extraDefaults });
  }
  delete def.extraDefaults;
  return def;
}

/** İki uçlu direnç davranışı (R null ise açık devre). */
function resistive(getR) {
  return {
    stamp(ctx, c, st, e) {
      const R = getR(c, st);
      if (R == null) return;
      ctx.g(e.nodes[0], e.nodes[1], 1 / Math.max(R, 1e-6));
    },
    current(c, st, S) {
      const R = getR(c, st);
      return R == null ? 0 : (S.v(0) - S.v(1)) / Math.max(R, 1e-6);
    },
  };
}

// ---------------------------------------------------------------- mantık kapıları (genel)

const QUAD74_02 = ['1Y', '1A', '1B', '2Y', '2A', '2B', 'GND', '3A', '3B', '3Y', '4A', '4B', '4Y', 'VCC'];
const HEX = ['1A', '1Y', '2A', '2Y', '3A', '3Y', 'GND', '4Y', '4A', '5Y', '5A', '6Y', '6A', 'VCC'];
const TRIPLE3 = ['1A', '1B', '2A', '2B', '2C', '2Y', 'GND', '3Y', '3A', '3B', '3C', '1Y', '1C', 'VCC'];
const CD_QUAD = ['A', 'B', 'J', 'K', 'C', 'D', 'VSS', 'E', 'F', 'L', 'M', 'G', 'H', 'VDD'];
const CD_HEX = ['1A', '1Y', '2A', '2Y', '3A', '3Y', 'VSS', '4Y', '4A', '5Y', '5A', '6Y', '6A', 'VDD'];
const G_HEX = [[0, 1], [2, 3], [4, 5], [8, 7], [10, 9], [12, 11]];
const G_02 = [[1, 2, 0], [4, 5, 3], [7, 8, 9], [10, 11, 12]];
const G_TRI3 = [[0, 1, 12, 11], [2, 3, 4, 5], [8, 9, 10, 7]];
const G_CD = [[0, 1, 2], [4, 5, 3], [7, 8, 9], [11, 12, 10]];

const NAND = (...a) => !a.every(Boolean);
const AND = (...a) => a.every(Boolean);
const NOR = (...a) => !a.some(Boolean);
const OR = (...a) => a.some(Boolean);
const XOR = (a, b) => a !== b;
const NOT = (a) => !a;

/** Kapı entegresi: pins (isimler), gates [[giriş…, çıkış]], besleme indeksleri. */
function gateIC({ type, name, desc, pins, gates, fn, vcc = 13, gnd = 6, vmin = 2, vmax = 6, outR = 40, cmos4000 = false, schmitt = false }) {
  return {
    type,
    name,
    prefix: 'U',
    category: 'Entegre',
    desc,
    terminals: dip(pins),
    defaults: () => ({}),
    initState: () => ({ out: gates.map(() => 0), vcc: 0 }),
    stamp(ctx, c, st, e) {
      if (st.vcc < vmin) return;
      const n = e.nodes;
      gates.forEach((g, i) => stampOut(ctx, n[g[g.length - 1]], n[gnd], n[vcc], st.out[i], outR));
      ctx.g(n[vcc], n[gnd], 1 / 50000);
    },
    report(c, st, S) {
      return { V: supplyV(S, vcc, gnd), I: 0, P: 0, out: st.out.slice() };
    },
    check(c, st, r, S) {
      const v = supplyV(S, vcc, gnd);
      const was = st.vcc >= vmin;
      st.vcc = v;
      if (v < vmin) return was;
      st.floatIn = false;
      const out = gates.map((g) => {
        const ins = g.slice(0, -1).map((t) => {
          // Schmitt girişi: eşikler arasında önceki seviyeyi korur (histerezis)
          const l = inLevel(S, t, gnd, v, schmitt ? (st.inl?.[t] ?? 0) : 0);
          if (schmitt && l != null) (st.inl ??= {})[t] = l;
          if (l == null) st.floatIn = true;
          return l ?? 0;
        });
        return fn(...ins) ? 1 : 0;
      });
      if (sameOut(out, st.out) && was) return false;
      st.out = out;
      return true;
    },
    warn: (c, st) =>
      st.vcc > vmax + 0.3
        ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — ${cmos4000 ? 'CD4000 serisi en fazla 18 V' : '74HC serisi en fazla 6 V'} ister.`
        : st.vcc >= vmin && st.floatIn
          ? `${c.label}: boşta giriş var — CMOS girişleri boşta bırakılmamalı.`
          : null,
  };
}

const HC = (o) => gateIC({ vmin: 2, vmax: 6, ...o });
const CD = (o) => gateIC({ vmin: 3, vmax: 18, outR: 400, cmos4000: true, ...o });

const LOGIC = [
  HC({ type: 'hc02', name: 'NOR kapısı (74HC02)', desc: 'Dört adet 2 girişli NOR kapısı. Dikkat: pin sırası 74HC00’dan farklıdır — çıkışlar (1Y, 2Y) girişlerden önce gelir. Pin 14 VCC, pin 7 GND.', pins: QUAD74_02, gates: G_02, fn: NOR }),
  HC({ type: 'hc14', name: 'Schmitt tetikli DEĞİL (74HC14)', desc: 'Altı adet histerezisli evirici. Yavaş değişen ya da gürültülü sinyalleri temiz kare dalgaya çevirir; RC ile osilatör kurulur. Pin 14 VCC, pin 7 GND.', pins: HEX, gates: G_HEX, fn: NOT, schmitt: true }),
  HC({ type: 'hc10', name: '3 girişli NAND (74HC10)', desc: 'Üç adet 3 girişli NAND kapısı. Üç koşul birden sağlanınca çıkış LOW olur. Pin 14 VCC, pin 7 GND.', pins: TRIPLE3, gates: G_TRI3, fn: NAND }),
  HC({ type: 'hc11', name: '3 girişli AND (74HC11)', desc: 'Üç adet 3 girişli AND kapısı. Pin 14 VCC, pin 7 GND.', pins: TRIPLE3, gates: G_TRI3, fn: AND }),
  HC({ type: 'hc27', name: '3 girişli NOR (74HC27)', desc: 'Üç adet 3 girişli NOR kapısı. Pin 14 VCC, pin 7 GND.', pins: TRIPLE3, gates: G_TRI3, fn: NOR }),
  CD({ type: 'cd4001', name: 'NOR kapısı (CD4001)', desc: 'CMOS dört adet 2 girişli NOR. 3–18 V ile çalışır, çok az akım çeker. Pin 14 VDD, pin 7 VSS.', pins: CD_QUAD, gates: G_CD, fn: NOR }),
  CD({ type: 'cd4011', name: 'NAND kapısı (CD4011)', desc: 'CMOS dört adet 2 girişli NAND. 3–18 V; flip-flop ve osilatör deneylerinin klasiği. Pin 14 VDD, pin 7 VSS.', pins: CD_QUAD, gates: G_CD, fn: NAND }),
  CD({ type: 'cd4069', name: 'DEĞİL kapısı (CD4069)', desc: 'CMOS altı adet evirici. 3–18 V. Kristal ve RC osilatörlerinde kullanılır. Pin 14 VDD, pin 7 VSS.', pins: CD_HEX, gates: G_HEX, fn: NOT }),
  CD({ type: 'cd4070', name: 'XOR kapısı (CD4070)', desc: 'CMOS dört adet 2 girişli özel VEYA. 3–18 V. Pin 14 VDD, pin 7 VSS.', pins: CD_QUAD, gates: G_CD, fn: XOR }),
  CD({ type: 'cd4071', name: 'OR kapısı (CD4071)', desc: 'CMOS dört adet 2 girişli VEYA. 3–18 V. Pin 14 VDD, pin 7 VSS.', pins: CD_QUAD, gates: G_CD, fn: OR }),
  CD({ type: 'cd4081', name: 'AND kapısı (CD4081)', desc: 'CMOS dört adet 2 girişli VE. 3–18 V. Pin 14 VDD, pin 7 VSS.', pins: CD_QUAD, gates: G_CD, fn: AND }),
  CD({ type: 'cd4093', name: 'Schmitt NAND (CD4093)', desc: 'CMOS dört adet Schmitt tetikli NAND. Tek kapı + RC ile osilatör, gürültülü buton girişlerini temizleme. Pin 14 VDD, pin 7 VSS.', pins: CD_QUAD, gates: G_CD, fn: NAND, schmitt: true }),
];

// ---------------------------------------------------------------- op-amp / karşılaştırıcı (genel)

/**
 * amps: [[out, in−, in+], …] terminal indeksleri; vp/vn: besleme indeksleri.
 * kind 'amp' (push-pull, rails: hiDrop/loDrop) ya da 'oc' (açık kollektör karşılaştırıcı).
 */
function amplifierIC({ type, name, desc, pins, amps, vcc, gnd, aol = 2e4, rout = 20, hiDrop = 1.5, loDrop = 0.02, kind = 'amp', iq = 0.0005, inR = 0, vmax = 32, extra = {} }) {
  // açık kollektörde ilk Newton adımında besleme 0 V iken aol/span devasa olup matrisi bozmasın
  const minSpan = kind === 'oc' ? 1 : 0.1;
  const currents = (vo, vpIn, vnIn, vs, vg) => {
    const hi = vs - hiDrop;
    const lo = vg + loDrop;
    const span = Math.max(hi - lo, minSpan);
    const u = (aol * (vpIn - vnIn)) / span;
    const iqv = vs - vg > 0 ? iq * Math.tanh((vs - vg) / 1) : 0;
    if (kind === 'oc') {
      // kapalı çıkışta gerçek entegredeki gibi küçük kaçak (≈10 nA/V): LED katodu gibi yalnızca çıkışa bağlı düğüm boşta kalıp matrisi tekil yapmasın
      const sink = (vo - vg) * ((0.5 * (1 - Math.tanh(u))) / 30 + 1e-8);
      return [sink, 0, 0, iqv, -sink - iqv];
    }
    const target = lo + span * 0.5 * (1 + Math.tanh(u));
    const Iout = (vo - target) / rout;
    return [Iout, 0, 0, Math.max(0, -Iout) + iqv, -Math.max(0, Iout) - iqv];
  };
  return {
    type,
    name,
    prefix: 'U',
    category: 'Entegre',
    desc,
    terminals: dip(pins),
    nonlinear: true,
    amp: { amps, vcc, gnd, aol, rout, hiDrop, loDrop, kind, iq, inR }, // analiz ve SPICE dışa aktarımı için model değerleri
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      for (const [o, m, p] of amps) {
        if (n[o] === -2) continue;
        if (ctx.uses && ctx.uses(n[o]) <= 1 && ctx.uses(n[p]) <= 1 && ctx.uses(n[m]) <= 1) continue;
        if (inR) {
          ctx.g(n[p], n[gnd], 1 / inR);
          ctx.g(n[m], n[gnd], 1 / inR);
        }
        const nodes = [n[o], n[p], n[m], n[vcc], n[gnd]];
        const v0 = nodes.map((k) => ctx.v(k));
        const span = Math.max(v0[3] - hiDrop - (v0[4] + loDrop), minSpan);
        const key = `u${o}`;
        const uRaw = clamp((aol * (v0[1] - v0[2])) / span, -20, 20);
        const uOld = clamp(st[key] ?? 0, -20, 20);
        let u = uRaw;
        // Adım sınırı: u bir Newton adımında en çok `step` kadar değişir. Sınırlı adımda girişlere türev verilmediği için
        // (aşağıda) karma geri beslemeli devrelerde (Howland: hem + hem − geri besleme) sabit ±2'lik adım çözümün iki
        // yanında 2-çevrime kilitleniyordu (u: 0 → 2 → 0 …; LM741 Howland 1,5–4 kΩ yükte yakınsamıyordu). Yön her
        // döndüğünde adım yarıya iner (ikiye bölme); üst üste iki kez aynı yönde gidince yeniden büyür (doyuma giden
        // karşılaştırıcı yavaşlamasın); serbest (sınırsız) adımda sıfırlanır.
        const sk = `s${o}`;
        const dk = `d${o}`;
        const ck = `c${o}`;
        if (Math.abs(uRaw - uOld) > 2) {
          const dir = Math.sign(uRaw - uOld);
          let step = st[sk] ?? 2;
          if (st[dk] && st[dk] !== dir) {
            step = Math.max(step / 2, 1e-5);
            st[ck] = 0;
          } else if (st[dk] === dir && ++st[ck] >= 2) step = Math.min(step * 2, 2);
          st[sk] = step;
          st[dk] = dir;
          u = uOld + dir * step;
          ctx.limited = true;
        } else {
          st[sk] = 2;
          st[dk] = 0;
          st[ck] = 0;
        }
        st[key] = u;
        if (u === uRaw && Math.abs(uRaw) < 20) {
          stampNumeric(ctx, nodes, (v) => currents(v[0], v[1], v[2], v[3], v[4]), v0);
        } else {
          // Sınırlanmış ya da doymuş adım: u sabit tutulur, girişlere türev sıfır. Gerçek girişlerden uzak sahte bir nokta
          // etrafında dev kazançla doğrusallaştırmak Newton'u ıraksatıyordu (LM339 çubuk göstergesi).
          const sp = (v) => Math.max(v[3] - hiDrop - (v[4] + loDrop), minSpan);
          stampNumeric(ctx, nodes, (v) => currents(v[0], v[2] + (u * sp(v)) / aol, v[2], v[3], v[4]), v0);
        }
      }
    },
    report(c, st, S) {
      const [o, m, p] = amps[0];
      const I = currents(S.v(o), S.v(p), S.v(m), S.v(vcc), S.v(gnd))[0];
      const out = { V: S.v(o) - S.v(gnd), I: snapI(-I), P: 0, vs: S.v(vcc) - S.v(gnd) };
      amps.slice(1).forEach(([oo], i) => (out[`V${i + 2}`] = S.v(oo) - S.v(gnd)));
      return out;
    },
    warn: (c, st, r) => (r.vs > vmax + 0.5 ? `${c.label}: besleme ${r.vs.toFixed(1)} V, en fazla ${vmax} V.` : null),
    ...extra,
  };
}

const DUAL = ['OUT1', 'IN1−', 'IN1+', 'GND', 'IN2+', 'IN2−', 'OUT2', 'VCC'];
const DUAL_A = [[0, 1, 2], [6, 5, 4]];

const ANALOG = [
  amplifierIC({
    type: 'lm741',
    name: 'Op-amp (µA741)',
    desc: 'Tek kanallı klasik işlemsel yükselteç. Simetrik besleme (±5…±18 V) ister; çıkış raylara ~2 V’tan fazla yaklaşamaz. Pin 7 V+, pin 4 V−, pin 2 eviren, pin 3 evirmeyen giriş, pin 6 çıkış.',
    pins: ['NULL1', 'IN−', 'IN+', 'V−', 'NULL2', 'OUT', 'V+', 'NC'],
    amps: [[5, 1, 2]],
    vcc: 6,
    gnd: 3,
    aol: 2e5,
    rout: 75,
    hiDrop: 2,
    loDrop: 2,
    iq: 0.0017,
    vmax: 36,
  }),
  amplifierIC({ type: 'tl072', name: 'JFET op-amp (TL072, çift)', desc: 'Düşük gürültülü, JFET girişli çift op-amp. Ses ön yükselteçleri ve aktif filtreler için. LM358 ile aynı bacak dizilimi; çıkış raylara ~1,5 V yaklaşır.', pins: DUAL, amps: DUAL_A, vcc: 7, gnd: 3, aol: 2e5, rout: 50, hiDrop: 1.5, loDrop: 1.5, iq: 0.0014, vmax: 36 }),
  amplifierIC({
    type: 'lm324',
    name: 'Op-amp (LM324, dörtlü)',
    desc: 'Dört op-amp tek pakette (LM358’in dörtlüsü). Tek besleme 3–32 V; çıkış 0 V’a kadar iner, VCC−1,5 V’a kadar çıkar. Pin 4 VCC, pin 11 GND.',
    pins: ['OUT1', 'IN1−', 'IN1+', 'VCC', 'IN2+', 'IN2−', 'OUT2', 'OUT3', 'IN3−', 'IN3+', 'GND', 'IN4+', 'IN4−', 'OUT4'],
    amps: [[0, 1, 2], [6, 5, 4], [7, 8, 9], [13, 12, 11]],
    vcc: 3,
    gnd: 10,
    iq: 0.0007,
  }),
  amplifierIC({ type: 'lm393', name: 'Karşılaştırıcı (LM393, çift)', desc: 'Çift gerilim karşılaştırıcı. Çıkışı açık kollektördür: yalnızca GND’ye çeker, HIGH için çıkıştan VCC’ye pull-up direnci (ör. 10 kΩ) gerekir. Sensör modüllerindeki eşik devresi budur.', pins: DUAL, amps: DUAL_A, vcc: 7, gnd: 3, aol: 2e5, kind: 'oc', iq: 0.0004, vmax: 36 }),
  amplifierIC({
    type: 'lm339',
    name: 'Karşılaştırıcı (LM339, dörtlü)',
    desc: 'Dört açık kollektör karşılaştırıcı. Pil seviye göstergesi, pencere karşılaştırıcı. Her çıkışa pull-up direnci gerekir. Pin 3 VCC, pin 12 GND.',
    pins: ['OUT2', 'OUT1', 'VCC', 'IN1−', 'IN1+', 'IN2−', 'IN2+', 'IN3−', 'IN3+', 'IN4−', 'IN4+', 'GND', 'OUT4', 'OUT3'],
    amps: [[1, 3, 4], [0, 5, 6], [13, 7, 8], [12, 9, 10]],
    vcc: 2,
    gnd: 11,
    aol: 2e5,
    kind: 'oc',
    iq: 0.0008,
    vmax: 36,
  }),
  amplifierIC({ type: 'mcp6002', name: 'Raydan raya op-amp (MCP6002)', desc: 'Düşük gerilimli (1,8–6 V) çift op-amp; çıkış her iki raya ~20 mV yaklaşır. 3,3 V mikrodenetleyici devrelerine uygundur. LM358 bacak dizilimi.', pins: DUAL, amps: DUAL_A, vcc: 7, gnd: 3, aol: 1e5, rout: 100, hiDrop: 0.025, loDrop: 0.025, iq: 0.0001, vmax: 6 }),
  amplifierIC({
    type: 'lm386',
    name: 'Ses yükselteci (LM386)',
    desc: 'Küçük hoparlör sürücü. Kazanç 20 (pin 1–8 arasına 10 µF ile 200). Çıkış VS/2 etrafında salınır: hoparlöre 220 µF üzerinden bağla. Pin 6 VS (4–12 V), pin 4 GND, pin 3 (+) giriş.',
    pins: ['GAIN', 'IN−', 'IN+', 'GND', 'OUT', 'VS', 'BYP', 'GAIN′'],
    amps: [[4, 1, 2]],
    vcc: 5,
    gnd: 3,
    aol: 40,
    rout: 1,
    hiDrop: 0.6,
    loDrop: 0.6,
    iq: 0.004,
    inR: 50000,
    vmax: 12,
  }),
];

// ---------------------------------------------------------------- regülatörler ve referans

/** order: terminallerin sırası ('IN' | 'GND' | 'OUT'), soldan sağa. */
function regulator({ type, name, desc, vnom, drop, order = ['IN', 'GND', 'OUT'], pmax = 1.5, iq = 0.005 }) {
  const iIn = order.indexOf('IN');
  const iG = order.indexOf('GND');
  const iO = order.indexOf('OUT');
  const currents = (vin, vg, vout) => {
    const avail = vin - vg - drop;
    const target = vg + Math.max(0, softmin(vnom, softmax(avail, 0)));
    const Iout = (vout - target) / 0.05;
    const src = Math.max(0, -Iout);
    const sink = Math.max(0, Iout);
    const q = vin - vg > 0 ? iq * Math.tanh((vin - vg) / 0.5) : 0;
    return [src + q, -sink - q, Iout];
  };
  const names = { IN: 'GİRİŞ', GND: 'GND', OUT: 'ÇIKIŞ' };
  return {
    type,
    name,
    prefix: 'U',
    category: 'Entegre',
    desc,
    terminals: order.map((k, i) => ({ x: (i - 1) * 0.5, z: 0, name: names[k] })),
    nonlinear: true,
    reg: { vnom, drop, iq, pins: [iIn, iG, iO] },
    defaults: () => ({}),
    pRated: () => pmax,
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      if (n[iIn] === -2 || n[iO] === -2) return;
      const nodes = [n[iIn], n[iG], n[iO]];
      const I = (v) => currents(v[0], v[1], v[2]);
      stampNumeric(ctx, nodes, I);
    },
    report(c, st, S) {
      const vin = S.v(iIn) - S.v(iG);
      const vo = S.v(iO) - S.v(iG);
      const I = snapI(-currents(S.v(iIn), S.v(iG), S.v(iO))[2]);
      return { V: vo, I, P: Math.max(0, (vin - vo) * I), vin };
    },
    warn: (c, st, r) =>
      r.P > pmax
        ? `${c.label} çok ısınıyor (${r.P.toFixed(1)} W) — soğutucu gerekir ya da giriş gerilimini düşür.`
        : r.vin > 0.5 && r.vin < vnom + drop - 0.05
          ? `${c.label}: giriş gerilimi (${r.vin.toFixed(1)} V) regülasyon için yetersiz (en az ${(vnom + drop).toFixed(1)} V).`
          : null,
  };
}

const TL431_VREF = 2.495;
function tl431Currents(vr, va, vk) {
  const vka = vk - va;
  const on = 0.5 * (1 + Math.tanh((vr - va - TL431_VREF) / 0.004));
  const Ik = on * 0.4 * softmax(vka - 1.2, 0, 0.05) + 1e-9 * vka;
  return [0, -Ik, Ik];
}

const REGS = [
  regulator({ type: 'lm7809', name: '9 V regülatör (L7809)', desc: 'Sabit 9 V pozitif regülatör, 1,5 A. Girişe en az 11 V gerekir (2 V düşüm). Bacaklar (önden): GİRİŞ – GND – ÇIKIŞ.', vnom: 9, drop: 2 }),
  regulator({ type: 'lm7812', name: '12 V regülatör (L7812)', desc: 'Sabit 12 V pozitif regülatör, 1,5 A. Girişe en az 14 V gerekir. Bacaklar (önden): GİRİŞ – GND – ÇIKIŞ.', vnom: 12, drop: 2 }),
  regulator({ type: 'l78l05', name: '5 V küçük regülatör (78L05)', desc: 'TO-92 kılıfta 5 V, 100 mA regülatör. Dikkat: bacak sırası 7805’in tersidir — düz yüz önde: ÇIKIŞ – GND – GİRİŞ.', vnom: 5, drop: 1.7, order: ['OUT', 'GND', 'IN'], pmax: 0.5, iq: 0.003 }),
  regulator({ type: 'lp2950', name: '3,3 V LDO (LP2950-3.3)', desc: 'Düşük düşümlü (0,4 V) 3,3 V / 100 mA regülatör, TO-92. ESP ve sensör beslemeleri için. Düz yüz önde: ÇIKIŞ – GND – GİRİŞ.', vnom: 3.3, drop: 0.4, order: ['OUT', 'GND', 'IN'], pmax: 0.5, iq: 0.0001 }),
  regulator({ type: 'lm2940', name: '5 V LDO (LM2940)', desc: 'Düşük düşümlü (0,5 V) 5 V / 1 A regülatör; araç elektroniğinde ters bağlanmaya ve gerilim sıçramalarına dayanıklı. Bacaklar: GİRİŞ – GND – ÇIKIŞ. Çıkışa ≥22 µF gerekir.', vnom: 5, drop: 0.5, iq: 0.01 }),
  {
    type: 'tl431',
    name: 'Ayarlı referans (TL431)',
    prefix: 'U',
    category: 'Entegre',
    desc: 'Programlanabilir şönt regülatör: REF ucu 2,495 V’u aşınca katottan anoda akım çeker. İki dirençle 2,5–36 V arası hassas referans ya da regülatör kurulur: Vka = 2,495·(1 + R1/R2). Düz yüz önde: REF – ANOT – KATOT.',
    terminals: [
      { x: -0.5, z: 0, name: 'REF' },
      { x: 0, z: 0, name: 'ANOT' },
      { x: 0.5, z: 0, name: 'KATOT' },
    ],
    nonlinear: true,
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const [r, a, k] = e.nodes;
      if (a === -2 || k === -2) return;
      ctx.g(r, a, 1e-9);
      stampNumeric(ctx, [r, a, k], (v) => tl431Currents(v[0], v[1], v[2]));
    },
    report(c, st, S) {
      const I = tl431Currents(S.v(0), S.v(1), S.v(2))[2];
      const V = S.v(2) - S.v(1);
      return { V, I: snapI(I), P: Math.abs(V * I), vref: S.v(0) - S.v(1) };
    },
    warn: (c, st, r) => (r.I > 0.1 ? `${c.label}: katot akımı ${(r.I * 1000).toFixed(0)} mA — en fazla 100 mA (seri direnci büyüt).` : null),
  },
];

// ---------------------------------------------------------------- tristörler ve koruma elemanları

const GATE_D = diodeParams({ vf: 0.65, ifwd: 0.001, n: 1.8 });
const SCR_D = diodeParams({ vf: 0.95, ifwd: 0.5, n: 2 });
const TRIAC_D = diodeParams({ vf: 1.1, ifwd: 1, n: 2.2 });

const SCR = {
  type: 'scr',
  name: 'Tristör (SCR, 2N5060)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'Kapıya kısa bir akım darbesi (≥200 µA) gelince anottan katoda iletir ve akım tutma değerinin (5 mA) altına inene kadar iletimde KALIR — kapı sinyali kesilse bile. Alarm mandalı, dimmer, aşırı gerilim koruması (crowbar). Düz yüz önde: KATOT – KAPI – ANOT.',
  terminals: [
    { x: -0.5, z: 0, name: 'K' },
    { x: 0, z: 0, name: 'G' },
    { x: 0.5, z: 0, name: 'A' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  initState: () => ({ on: false }),
  stamp(ctx, c, st, e) {
    const [k, g, a] = e.nodes;
    stampDiode(ctx, g, k, st, 'vg', GATE_D);
    if (st.on) stampDiode(ctx, a, k, st, 'va', SCR_D);
    else ctx.g(a, k, 1e-9);
  },
  report(c, st, S) {
    const V = S.v(2) - S.v(0);
    const Ia = st.on ? diodeIV(st.va ?? V, SCR_D).I : V * 1e-9;
    const Ig = diodeIV(S.v(1) - S.v(0), GATE_D).I;
    return { V, I: snapI(Ia), P: Math.abs(V * Ia), ig: Ig, on: st.on };
  },
  check(c, st, r, S, env) {
    if (!st.on && r.ig > 200e-6 && r.V > 0.5) {
      st.on = true;
      if (!st.told) env.events.push(`${c.label} tetiklendi: kapı akımı ${(r.ig * 1000).toFixed(2)} mA.`); // ilk tetiklemede bir kez (AC'de her yarım periyotta tekrarlanmasın)
      st.told = true;
      return true;
    }
    if (st.on && r.I < 0.005 && r.ig < 200e-6) {
      st.on = false;
      return true;
    }
    return false;
  },
  warn: (c, st, r) => (r.I > 0.8 ? `${c.label}: ${r.I.toFixed(2)} A — 2N5060 en fazla 0,8 A.` : null),
};

const TRIAC = {
  type: 'triac',
  name: 'Triyak (BT136)',
  prefix: 'Q',
  category: 'Yarı iletken',
  desc: 'İki yönlü tristör: kapı akımı (≥10 mA, iki yönde de) ile tetiklenir, akım sıfıra yaklaşana kadar her iki yönde iletir. AC lamba/motor dimmerleri ve katı hal röleleri (MOC3021 ile). Önden: MT1 – MT2 – KAPI; metal sekme MT2’ye bağlıdır.',
  terminals: [
    { x: -0.5, z: 0, name: 'MT1' },
    { x: 0, z: 0, name: 'MT2' },
    { x: 0.5, z: 0, name: 'G' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  initState: () => ({ on: false }),
  stamp(ctx, c, st, e) {
    const [m1, m2, g] = e.nodes;
    stampDiode(ctx, g, m1, st, 'vg1', GATE_D);
    stampDiode(ctx, m1, g, st, 'vg2', GATE_D);
    if (st.on) {
      stampDiode(ctx, m2, m1, st, 'vf', TRIAC_D);
      stampDiode(ctx, m1, m2, st, 'vr', TRIAC_D);
    } else ctx.g(m1, m2, 1e-9);
  },
  report(c, st, S) {
    const V = S.v(1) - S.v(0);
    const I = st.on ? diodeIV(V, TRIAC_D).I - diodeIV(-V, TRIAC_D).I : V * 1e-9;
    const vg = S.v(2) - S.v(0);
    const ig = Math.abs(diodeIV(vg, GATE_D).I - diodeIV(-vg, GATE_D).I);
    return { V, I: snapI(I), P: Math.abs(V * I), ig, on: st.on };
  },
  check(c, st, r, S, env) {
    if (!st.on && r.ig > 0.01 && Math.abs(r.V) > 0.5) {
      st.on = true;
      if (!st.told) env.events.push(`${c.label} tetiklendi (kapı ${(r.ig * 1000).toFixed(1)} mA).`); // ilk tetiklemede bir kez (AC'de her yarım periyotta tekrarlanmasın)
      st.told = true;
      return true;
    }
    if (st.on && Math.abs(r.I) < 0.01 && r.ig < 0.01) {
      st.on = false;
      return true;
    }
    return false;
  },
  warn: (c, st, r) => (Math.abs(r.I) > 4 ? `${c.label}: ${Math.abs(r.I).toFixed(1)} A — BT136 en fazla 4 A (RMS).` : null),
};

/** İki yönlü kırılma elemanı (TVS, varistör): iç düğümde sırt sırta iki zener. */
function bidirClamp({ type, name, prefix, desc, vbr, nb, imax, defaultsV, schemaOpts }) {
  const cache = new Map();
  const P = (v) => {
    if (!cache.has(v)) cache.set(v, diodeParams({ vf: 0.6, ifwd: 0.01, n: 1.8, bv: v, izt: 0.001, nb }));
    return cache.get(v);
  };
  const vOf = (c) => c.props.vbr ?? vbr;
  return {
    type,
    name,
    prefix,
    category: 'Yarı iletken',
    desc,
    terminals: twoTerm(defaultsV ?? 1),
    nonlinear: true,
    defaults: () => ({ vbr }),
    schema: schemaOpts ? [{ key: 'vbr', label: 'Kırılma gerilimi', kind: 'select', options: schemaOpts.map((v) => [v, `${String(v).replace('.', ',')} V`]) }] : undefined,
    internalNodes: () => 1,
    stamp(ctx, c, st, e) {
      const [a, b] = e.nodes;
      const m = e.internal[0];
      const p = P(vOf(c) - 0.6);
      stampDiode(ctx, a, m, st, 'v1', p);
      stampDiode(ctx, b, m, st, 'v2', p);
    },
    current(c, st, S) {
      return diodeIV(S.v(0) - S.int(0), P(vOf(c) - 0.6)).I;
    },
    warn: (c, st, r) => (Math.abs(r.I) > imax ? `${c.label}: ${Math.abs(r.I).toFixed(2)} A darbe — sürekli bu akımda kalırsa yanar.` : null),
  };
}

const PHOTO_D = diodeParams({ vf: 0.55, ifwd: 0.001, n: 1.6 });

const PROTECT = [
  SCR,
  TRIAC,
  bidirClamp({ type: 'tvs', name: 'TVS diyot (P6KE, çift yönlü)', prefix: 'D', desc: 'Geçici gerilim bastırıcı: normalde akım çekmez, gerilim kırılma değerini aşınca nanosaniyede iletip sıçramayı keser. USB, veri hattı ve besleme girişlerini korur. Çift yönlüdür (CA): bantsız takılabilir.', vbr: 6.8, nb: 0.03, imax: 0.5, schemaOpts: [6.8, 12, 15, 18, 24, 33] }),
  bidirClamp({ type: 'mov', name: 'Varistör (MOV, 07D)', prefix: 'RV', desc: 'Metal oksit varistör: gerilime bağlı direnç. Anma geriliminin altında yalıtkan, üstünde direnci hızla düşer. Şebeke girişlerinde yıldırım/sıçrama koruması (sigortadan sonra, paralel).', vbr: 22, nb: 0.6, imax: 1, schemaOpts: [18, 22, 27, 33, 47, 68] }),
  {
    type: 'photodiode',
    name: 'Fotodiyot (BPW34)',
    prefix: 'D',
    category: 'Yarı iletken',
    desc: 'Işıkla orantılı akım üretir (~50 µA / 1000 lx). Ters kutuplanarak kullanılır: katot +’ya, anottan bir dirençle GND’ye — direnç üzerindeki gerilim ışıkla doğrusal artar. LDR’den çok daha hızlıdır.',
    terminals: twoTerm(0.5, ['Anot', 'Katot']),
    nonlinear: true,
    defaults: () => ({ lux: 300 }),
    schema: [{ key: 'lux', label: 'Ortam ışığı', kind: 'range', unit: 'lx', min: 0, max: 5000, step: 10 }],
    stamp(ctx, c, st, e) {
      const [a, k] = e.nodes;
      stampDiode(ctx, a, k, st, 'vd', PHOTO_D);
      ctx.i(k, a, (Math.max(0, c.props.lux) / 1000) * 50e-6);
    },
    current(c, st, S) {
      return diodeIV(S.v(0) - S.v(1), PHOTO_D).I - (Math.max(0, c.props.lux) / 1000) * 50e-6;
    },
  },
  {
    type: 'polyfuse',
    name: 'Resetlenebilir sigorta (PTC, 0,5 A)',
    prefix: 'F',
    category: 'Pasif',
    desc: 'Polimer PTC: aşırı akımda ısınıp direnci binlerce kat artar, akımı keser; gerilim kalkınca soğuyup kendiliğinden eski haline döner (Arduino’nun USB girişinde bundan vardır). Tutma 0,5 A, atma 1 A.',
    terminals: twoTerm(0.5),
    defaults: () => ({ hold: 0.5 }),
    schema: [{ key: 'hold', label: 'Tutma akımı', kind: 'select', options: [[0.1, '0,1 A'], [0.25, '0,25 A'], [0.5, '0,5 A'], [1.1, '1,1 A'], [2.5, '2,5 A']] }],
    initState: () => ({ tripped: false }),
    ...resistive((c, st) => (st.tripped ? 200 : 0.3 / Math.max(c.props.hold, 0.05))),
    report(c, st, S) {
      const R = st.tripped ? 200 : 0.3 / Math.max(c.props.hold, 0.05);
      const V = S.v(0) - S.v(1);
      const I = V / R;
      return { V, I: snapI(I), P: Math.abs(V * I), tripped: st.tripped };
    },
    check(c, st, r, S, env) {
      if (!st.tripped && Math.abs(r.I) > 2 * c.props.hold) {
        st.tripped = true;
        env.events.push(`${c.label} attı (ısınıp yüksek dirence geçti): ${Math.abs(r.I).toFixed(2)} A.`);
        return true;
      }
      if (st.tripped && Math.abs(r.V) < 0.3) {
        st.tripped = false;
        env.events.push(`${c.label} soğudu ve kendini sıfırladı.`);
        return true;
      }
      return false;
    },
  },
];

// ---------------------------------------------------------------- pasifler

const INDUCTOR = byType(BASIC, 'inductor');
const PASSIVES = [
  {
    type: 'crystal',
    name: 'Kristal (16 MHz, HC-49)',
    prefix: 'Y',
    category: 'Pasif',
    desc: 'Kuvars kristal: mikrodenetleyicinin saatini çok kararlı (±20 ppm) bir frekansta tutar. XTAL1/XTAL2 uçlarına bağlanır, her ucundan 22 pF ile GND’ye. Simülasyonda yalnızca uçlar arası ~5 pF kapasite olarak görünür.',
    terminals: twoTerm(0.5),
    defaults: () => ({ capacitance: 0.000005, freq: 16 }),
    schema: [{ key: 'freq', label: 'Frekans', kind: 'select', rebuild: true, options: [[8, '8 MHz'], [12, '12 MHz'], [16, '16 MHz'], [20, '20 MHz'], [0.032768, '32,768 kHz (saat)']] }],
    ...capacitor(false),
  },
  {
    type: 'tantalum',
    name: 'Tantal kondansatör',
    prefix: 'C',
    category: 'Pasif',
    desc: 'Küçük hacimde büyük kapasite, düşük kaçak. Kutupludur (gövdedeki + çizgisi artı uç) ve ters bağlanırsa ya da gerilimi aşılırsa kısa devre olup yanar. Gerilim payı bırak: 5 V hatta 10 V’luk seç.',
    terminals: twoTerm(0.5, ['+', '−']),
    defaults: () => ({ capacitance: 10, ratedVoltage: 16, blown: false, tolerance: 10 }),
    schema: [
      { key: 'capacitance', label: 'Kapasite', kind: 'select', rebuild: true, options: [[1, '1 µF (105)'], [2.2, '2,2 µF (225)'], [4.7, '4,7 µF (475)'], [10, '10 µF (106)'], [22, '22 µF (226)'], [47, '47 µF (476)']] },
      { key: 'ratedVoltage', label: 'Dayanma gerilimi', kind: 'select', rebuild: true, options: [6.3, 10, 16, 25, 35].map((v) => [v, `${String(v).replace('.', ',')} V`]) },
      { kind: 'action', label: 'Yenisiyle değiştir', action: 'repair', when: (c) => c.props.blown },
    ],
    ...capacitor(true),
  },
  {
    type: 'resnet',
    name: 'Direnç dizisi (SIP-9, 8×10 kΩ)',
    prefix: 'RN',
    category: 'Pasif',
    desc: 'Tek pakette 8 direnç; hepsinin bir ucu ortak pin 1’e (gövdedeki nokta) bağlı. 8 butona pull-up/pull-down ya da 8 LED’e akım sınırlama için yer kazandırır. Gövde kodu: 103 = 10 kΩ.',
    terminals: ['COM', '1', '2', '3', '4', '5', '6', '7', '8'].map((name, i) => ({ x: (i - 4) * 0.5, z: 0, name, pin: i + 1 })),
    defaults: () => ({ resistance: 10000 }),
    schema: [{ key: 'resistance', label: 'Her direnç', kind: 'select', rebuild: true, options: [[220, '220 Ω (221)'], [330, '330 Ω (331)'], [1000, '1 kΩ (102)'], [4700, '4,7 kΩ (472)'], [10000, '10 kΩ (103)'], [100000, '100 kΩ (104)']] }],
    stamp(ctx, c, st, e) {
      for (let i = 1; i <= 8; i++) ctx.g(e.nodes[0], e.nodes[i], 1 / c.props.resistance);
    },
    report(c, st, S) {
      let I = 0;
      let P = 0;
      for (let i = 1; i <= 8; i++) {
        const v = S.v(i) - S.v(0);
        I += v / c.props.resistance;
        P += (v * v) / c.props.resistance;
      }
      return { V: 0, I: snapI(I), P };
    },
    warn: (c, st, r) => (r.P > 1 ? `${c.label}: toplam ${r.P.toFixed(2)} W — paket en fazla ~1 W (direnç başına 0,125 W).` : null),
  },
  clone(INDUCTOR, {
    type: 'ferrite',
    name: 'Ferrit boncuk',
    prefix: 'FB',
    desc: 'Teli saran ferrit halka: DC’yi neredeyse kayıpsız geçirir, yüksek frekanslı gürültüyü ısıya çevirir. Besleme hatlarında ve kablo uçlarında parazit bastırma. Simülasyonda ~1 µH, 0,05 Ω.',
    terminals: twoTerm(0.5),
    defaults: () => ({ inductance: 0.001, resistance: 0.05 }),
    schema: undefined,
  }),
];

// ---------------------------------------------------------------- anahtarlar

const SWITCH = byType(BASIC, 'switch');
const BUTTON = byType(BASIC, 'button');
const SPDT = byType(V5, 'spdt');

const SWITCHES = [
  clone(SPDT, { type: 'toggle', name: 'Kollu anahtar (MTS-102)', prefix: 'S', desc: 'Metal kollu, 3 bacaklı çift yönlü (SPDT) anahtar: kol hangi taraftaysa orta uç (COM) karşı taraftaki uca bağlanır. 6 mm panel deliğine somunla takılır. Çift tıkla: kolu çevir.' }),
  clone(SWITCH, { type: 'rocker', name: 'Rocker anahtar (KCD1)', prefix: 'S', toggleKey: 'closed', desc: 'Cihazların arkasındaki tahterevalli tipi açma-kapama anahtarı (I/O). 250 V 6 A’e kadar. Çift tıkla: aç/kapat.' }),
  {
    type: 'microswitch',
    name: 'Mikro switch (KW11, makaralı)',
    prefix: 'S',
    category: 'Giriş',
    desc: 'Limit/sınır anahtarı: kola bastırılınca COM–NO kapanır, bırakınca COM–NC. 3D yazıcı sınır anahtarı, kapı algılama, robot tamponu. Basılı tut ya da çift tıkla.',
    terminals: [
      { x: -0.5, z: 0, name: 'COM' },
      { x: 0, z: 0, name: 'NC' },
      { x: 0.5, z: 0, name: 'NO' },
    ],
    pressable: true,
    toggleKey: 'pressed',
    defaults: () => ({ pressed: false }),
    schema: [{ key: 'pressed', label: 'Kol', kind: 'toggle', on: 'Basılı (COM–NO) — bırak', off: 'Serbest (COM–NC) — bas' }],
    stamp(ctx, c, st, e) {
      const [com, nc, no] = e.nodes;
      ctx.g(com, c.props.pressed ? no : nc, 1 / SW_R);
    },
    report(c, st, S) {
      const t = c.props.pressed ? 2 : 1;
      const V = S.v(0) - S.v(t);
      return { V, I: snapI(V / SW_R), P: 0, pos: c.props.pressed ? 'NO' : 'NC' };
    },
  },
  clone(BUTTON, { type: 'bigbutton', name: 'Büyük buton (12×12 mm, kapaklı)', prefix: 'BTN', pressable: true, desc: 'Renkli yuvarlak kapaklı 12×12 mm tact buton. Dört bacağı vardır ama karşılıklı ikişer bacak içeriden bağlıdır; breadboard ortasına takılır. Basılı tut.', extraDefaults: { capColor: 'red' }, schema: [{ kind: 'action', label: 'Basılı tut', action: 'press' }, { key: 'capColor', label: 'Kapak rengi', kind: 'select', rebuild: true, options: [['red', 'Kırmızı'], ['blue', 'Mavi'], ['yellow', 'Sarı'], ['green', 'Yeşil'], ['black', 'Siyah'], ['white', 'Beyaz']] }] }),
];

// ---------------------------------------------------------------- kaynaklar ve bağlantı elemanları

const DCS = byType(BASIC, 'dcsupply');
function terminalBlock(n) {
  return {
    type: `term${n}`,
    name: `Vidalı klemens (${n}’li, 5,08 mm)`,
    prefix: 'J',
    category: 'Montaj',
    desc: `${n} kutuplu vidalı klemens: kabloyu tornavidayla sıkıştırıp karta bağlar. Her vida yalnızca altındaki bacağa bağlıdır. Perfboard/PCB’de güç ve motor kabloları için.`,
    terminals: Array.from({ length: n }, (_, i) => ({ x: (i - (n - 1) / 2) * 1, z: 0, name: String(i + 1), pin: i + 1 })),
    defaults: () => ({ color: 'blue' }),
    schema: [{ key: 'color', label: 'Renk', kind: 'select', rebuild: true, options: [['blue', 'Mavi'], ['green', 'Yeşil'], ['black', 'Siyah']] }],
  };
}

const POWER = [
  clone(DCS, {
    type: 'barreljack',
    name: 'DC jak + adaptör',
    prefix: 'J',
    desc: '5,5×2,1 mm DC güç jakı ve priz adaptörü. Orta pim artı (+) — adaptörün etiketindeki ⊖–◖–⊕ simgesini kontrol et. Arduino UNO’nun jakı 7–12 V ister.',
    terminals: twoTerm(0.5, ['+', '−']),
    termY: undefined,
    defaults: () => ({ voltage: 12, internalR: 0.3 }),
    schema: [{ key: 'voltage', label: 'Adaptör', kind: 'select', options: [[5, '5 V 2 A'], [9, '9 V 1 A'], [12, '12 V 2 A']] }],
  }),
  clone(DCS, {
    type: 'usbc',
    name: 'USB-C güç girişi (5 V)',
    prefix: 'J',
    desc: 'USB-C dişi konnektörlü küçük kart: telefon şarj aletinden 5 V alır. CC uçlarındaki 5,1 kΩ dirençler sayesinde USB-C şarj aletleri de 5 V verir.',
    terminals: twoTerm(0.5, ['VBUS', 'GND']),
    termY: undefined,
    defaults: () => ({ voltage: 5, internalR: 0.15 }),
    schema: undefined,
  }),
  clone(DCS, {
    type: 'lipo',
    name: 'LiPo pil (1S, 3,7 V)',
    prefix: 'BAT',
    desc: 'Lityum polimer yassı pil (ör. 503035, 500 mAh), JST-PH konnektörlü, koruma devreli. Dolu 4,2 V, boş 3,0 V. TP4056 ile şarj edilir; ESP32 ve küçük robotlar için.',
    terminals: twoTerm(0.5, ['+', '−']),
    termY: undefined,
    defaults: () => ({ voltage: 3.7, internalR: 0.1 }),
    schema: [{ key: 'voltage', label: 'Şarj durumu', kind: 'select', options: [[4.2, '4,2 V (dolu)'], [3.7, '3,7 V (nominal)'], [3.3, '3,3 V (azalmış)']] }],
  }),
  terminalBlock(2),
  terminalBlock(3),
];

// ---------------------------------------------------------------- çıkış elemanları

const BUZZER = byType(BASIC, 'buzzer');
const MOTOR = byType(BASIC, 'motor');
const LASER_D = diodeParams({ vf: 2.2, ifwd: 0.02, n: 2 });

const OUTPUTS = [
  {
    ...BUZZER,
    type: 'piezo',
    name: 'Pasif piezo (27 mm disk)',
    prefix: 'BZ',
    desc: 'Pirinç disk üzerine piezo seramik: içinde osilatör yoktur, DC verince yalnızca tık sesi çıkar — Arduino tone() ile her frekansta ses çalar. Ayrıca vurmaya duyarlı sensör olarak da kullanılır.',
    ...resistive(() => 1000),
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = snapI(V / 1000);
      return { V, I, P: V * I, sounding: V > 1.5 };
    },
  },
  clone(MOTOR, { type: 'pump', name: 'Mini su pompası (3–6 V)', prefix: 'M', desc: 'Dalgıç tip mini DC su pompası: ~120 L/saat, 130–220 mA. Bitki sulama projelerinde röle ya da MOSFET ile sürülür. Kuru çalıştırılmamalıdır.', defaults: () => ({ resistance: 22, ratedPower: 1.5 }) }),
  clone(MOTOR, { type: 'ttmotor', name: 'TT redüktörlü motor (1:48)', prefix: 'M', desc: 'Sarı plastik dişli kutulu DC motor: 3–6 V, ~200 dev/dk çıkış, yüksek tork. Robot arabaların tekerlek motoru; L298N/L293D ile sürülür.', defaults: () => ({ resistance: 7.5, ratedPower: 2 }) }),
  {
    type: 'laser',
    name: 'Lazer modülü (KY-008, 650 nm)',
    prefix: 'LSR',
    category: 'Çıkış',
    desc: '5 mW kırmızı lazer diyot ve akım sınırlama direnci. S ucuna 5 V (ya da Arduino pini), − ucuna GND. Göze tutma! Işık bariyeri ve lazer alarm projelerinde LDR ile birlikte.',
    terminals: row(['S', 'VCC', '−']),
    nonlinear: true,
    defaults: () => ({}),
    internalNodes: () => 1,
    stamp(ctx, c, st, e) {
      const [s, , g] = e.nodes;
      const m = e.internal[0];
      stampDiode(ctx, s, m, st, 'vd', LASER_D);
      ctx.g(m, g, 1 / 82);
    },
    report(c, st, S) {
      const I = Math.max(0, (S.int(0) - S.v(2)) / 82);
      return { V: S.v(0) - S.v(2), I: snapI(I), P: I * (S.v(0) - S.v(2)), brightness: clamp(I / 0.03, 0, 1.5) };
    },
  },
  clone(MOTOR, {
    type: 'peltier',
    name: 'Peltier (TEC1-12706)',
    prefix: 'TEC',
    desc: 'Termoelektrik soğutucu: akım geçince bir yüzü soğur, diğeri ısınır (ΔT ≈ 60 °C). 12 V’ta ~5 A çeker; sıcak yüz mutlaka soğutucuya bağlanmalı. Yazılı yüz sıcak taraftır.',
    defaults: () => ({ resistance: 2.2, ratedPower: 70 }),
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = snapI(V / c.props.resistance);
      return { V, I, P: V * I, dT: clamp(Math.abs(I) * 12, 0, 68) };
    },
  }),
  clone(MOTOR, {
    type: 'electromagnet',
    name: 'Elektromıknatıs (12 V, 2,5 kg)',
    prefix: 'EM',
    desc: 'Bobinli tutucu mıknatıs (KK-P20/15): enerji verilince demir parçayı ~2,5 kg kuvvetle tutar. Bobin olduğu için uçlarına ters paralel serbest geçiş diyotu bağla.',
    defaults: () => ({ resistance: 40, ratedPower: 5 }),
    report(c, st, S) {
      const V = S.v(0) - S.v(1);
      const I = snapI(V / c.props.resistance);
      return { V, I, P: V * I, holding: Math.abs(I) > 0.15 };
    },
  }),
];

// ---------------------------------------------------------------- sensör modülleri

/** 3 bacaklı analog sensör: sig = sinyal, vcc/gnd indeksleri, frac(değer) → çıkış/VCC. */
function analog3({ type, name, prefix, desc, pins, sig, vcc, gnd, prop, label, unit, min, max, step, def, frac, current = 0.003, R = 2000 }) {
  return {
    type,
    name,
    prefix,
    category: 'Modüller',
    desc,
    terminals: row(pins),
    defaults: () => ({ [prop]: def }),
    schema: [{ key: prop, label, kind: 'range', unit, min, max, step }],
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      ctx.g(n[vcc], n[gnd], current / 5);
      drive(ctx, n[sig], n[gnd], n[vcc], frac(c.props[prop]), R);
    },
    report(c, st, S) {
      const pw = power(S, vcc, gnd);
      return { V: pw, I: pw > 0 ? current : 0, P: 0, ao: S.v(sig) - S.v(gnd) };
    },
  };
}

const pct = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const IROBS = byType(V9, 'irobstacle');

const SENSORS = [
  clone(IROBS, {
    type: 'tcrt5000',
    name: 'Çizgi izleme sensörü (TCRT5000)',
    prefix: 'LN',
    desc: 'Yansımalı IR sensör: açık renk (beyaz) zemin ışığı yansıtınca OUT LOW, siyah çizgi üzerinde HIGH olur. Çizgi izleyen robotların gözü; 1–8 mm yüksekte çalışır. Çift tıkla: zemini değiştir.',
    schema: [{ key: 'obstacle', label: 'Zemin', kind: 'toggle', on: '⬜ Beyaz zemin (yansıma var) — siyaha çek', off: '⬛ Siyah çizgi — beyaza çek' }],
    defaults: () => ({ obstacle: true, threshold: 50 }),
  }),
  analog3({ type: 'waterlevel', name: 'Su seviye sensörü', prefix: 'WL', desc: 'Paralel bakır izler suya battıkça S çıkışı yükselir (kuru: ~0 V, tam batık: ~VCC’nin %70’i). Depo seviyesi ve taşma alarmı. Korozyonu azaltmak için yalnızca okurken besle.', pins: ['S', '+', '−'], sig: 0, vcc: 1, gnd: 2, prop: 'depth', label: 'Batma derinliği', unit: 'mm', min: 0, max: 40, step: 1, def: 0, frac: (v) => 0.02 + 0.68 * Math.sqrt(pct(v, 0, 40)) }),
  analogSensor({ type: 'mq135', name: 'Hava kalitesi sensörü (MQ-135)', prefix: 'MQ', desc: 'CO₂, amonyak, benzen, duman gibi kirleticilere duyarlı. AO kirlilikle artar; DO eşik aşılınca LOW. Isıtıcısı ~150 mA çeker, 24 saat ön ısıtma önerilir.', prop: 'ppm', label: 'Kirletici (CO₂ eşdeğeri)', unit: 'ppm', min: 400, max: 5000, step: 10, def: 450, aoFrac: (v) => 0.1 + 0.8 * Math.sqrt(pct(v, 400, 5000)), trig: (v, th) => pct(v, 400, 5000) * 100 > th, current: 0.15 }),
  analogSensor({ type: 'mq7', name: 'Karbon monoksit sensörü (MQ-7)', prefix: 'MQ', desc: 'CO (karbon monoksit) algılar. Gerçek ölçüm için ısıtıcısı 5 V / 1,4 V arasında döngüyle sürülür; modül sürekli 5 V ile kaba algılama yapar. DO eşikte LOW.', prop: 'ppm', label: 'CO yoğunluğu', unit: 'ppm', min: 0, max: 2000, step: 5, def: 10, aoFrac: (v) => 0.06 + 0.86 * Math.sqrt(pct(v, 0, 2000)), trig: (v, th) => pct(v, 0, 2000) * 100 > th, current: 0.15 }),
  analog3({ type: 'ldrmod', name: 'Işık sensörü modülü (KY-018)', prefix: 'LDR', desc: 'LDR + 10 kΩ gerilim bölücü tek kartta: S ucu doğrudan analogRead() ile okunur. Aydınlık arttıkça S gerilimi düşer (karanlık → yüksek).', pins: ['S', '+', '−'], sig: 0, vcc: 1, gnd: 2, prop: 'lux', label: 'Ortam ışığı', unit: 'lx', min: 0, max: 2000, step: 10, def: 300, frac: (lux) => {
    const r = 10000 * Math.pow(Math.max(lux, 0.05) / 10, -0.7); // GL5528: ~10 kΩ @ 10 lx
    const rr = Math.min(r, 1e6);
    return rr / (rr + 10000);
  } }),
  analog3({ type: 'max4466', name: 'Mikrofon yükselteci (MAX4466)', prefix: 'MIC', desc: 'Elektret mikrofon + ayarlı kazançlı (25–125×) op-amp. OUT, sessizlikte VCC/2’de durur; ses dalgası bunun etrafında salınır. Ses seviyesi ölçmek için tepe-tepe değeri hesapla.', pins: ['OUT', 'GND', 'VCC'], sig: 0, vcc: 2, gnd: 1, prop: 'db', label: 'Ses şiddeti', unit: 'dB', min: 30, max: 110, step: 1, def: 45, frac: (v) => 0.5 + 0.45 * pct(v, 30, 110), R: 200 }),
  analog3({ type: 'uvsensor', name: 'UV sensörü (GY-ML8511)', prefix: 'UV', desc: 'UV-A/B ışık şiddetine doğrusal analog çıkış: karanlıkta ~1 V, güçlü güneşte ~2,8 V (3,3 V beslemeyle). UV indeksi uygulamaları.', pins: ['VIN', 'GND', 'OUT'], sig: 2, vcc: 0, gnd: 1, prop: 'uv', label: 'UV şiddeti', unit: 'mW/cm²', min: 0, max: 15, step: 0.1, def: 0, frac: (v) => 0.3 + 0.55 * pct(v, 0, 15) }),
  {
    type: 'adxl335',
    name: 'İvmeölçer (ADXL335, analog)',
    prefix: 'ACC',
    category: 'Modüller',
    desc: 'Üç eksenli ±3 g analog ivmeölçer (GY-61). Her eksen çıkışı 0 g’de VCC/2, eksen başına ~VCC/10 per g değişir. Eğim ölçmek için analogRead() ile okunur; dünyanın yerçekimi düz dururken Z’de +1 g gösterir.',
    terminals: row(['VCC', 'X', 'Y', 'Z', 'GND']),
    defaults: () => ({ ax: 0, ay: 0, az: 1 }),
    schema: ['ax', 'ay', 'az'].map((k, i) => ({ key: k, label: `${'XYZ'[i]} ivmesi`, kind: 'range', unit: 'g', min: -3, max: 3, step: 0.05 })),
    stamp(ctx, c, st, e) {
      const [vcc, x, y, z, gnd] = e.nodes;
      ctx.g(vcc, gnd, 0.00035 / 3.3);
      [x, y, z].forEach((n, i) => drive(ctx, n, gnd, vcc, 0.5 + 0.1 * clamp(c.props[['ax', 'ay', 'az'][i]], -3, 3), 32000));
    },
    report(c, st, S) {
      const pw = power(S, 0, 4);
      return { V: pw, I: pw > 0 ? 0.00035 : 0, P: 0, ax: c.props.ax, ay: c.props.ay, az: c.props.az };
    },
  },
  {
    type: 'flex',
    name: 'Esneklik sensörü (Flex 2,2")',
    prefix: 'FLX',
    category: 'Modüller',
    desc: 'Büküldükçe direnci artan şerit: düz ~25 kΩ, 90° bükülünce ~100 kΩ. 47 kΩ ile gerilim bölücü kurulup analogRead() ile okunur. Robot el eldivenleri, parmak hareketi algılama.',
    terminals: twoTerm(0.25),
    defaults: () => ({ bend: 0 }),
    schema: [{ key: 'bend', label: 'Bükülme açısı', kind: 'range', unit: '°', min: 0, max: 90, step: 1 }],
    ...resistive((c) => 25000 + (75000 * clamp(c.props.bend, 0, 90)) / 90),
  },
  {
    type: 'fsr',
    name: 'Kuvvet sensörü (FSR402)',
    prefix: 'FSR',
    category: 'Modüller',
    desc: 'Basınca duyarlı direnç: dokunulmadığında >10 MΩ, bastırdıkça düşer (~10 kg’da ~250 Ω). 10 kΩ ile gerilim bölücü; ağırlık algılama, dokunmatik tuş. Hassas tartı için uygun değildir (±%10).',
    terminals: twoTerm(0.25),
    defaults: () => ({ force: 0 }),
    schema: [{ key: 'force', label: 'Kuvvet', kind: 'range', unit: 'N', min: 0, max: 100, step: 0.5 }],
    ...resistive((c) => (c.props.force < 0.2 ? 1e7 : clamp(30000 / Math.pow(c.props.force, 1.05), 250, 1e7))),
  },
];

export const PARTS = [...LOGIC, ...ANALOG, ...REGS, ...PROTECT, ...PASSIVES, ...SWITCHES, ...POWER, ...OUTPUTS, ...SENSORS];
