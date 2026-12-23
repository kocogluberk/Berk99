// r5b yeni parçalar: entegre devreler. Sayıcılar ve yazmaçlar (74HC161, 74HC164, 74HC574, CD4060, CD4026, CD4013),
// tampon/sürücüler (74HC245, 74HC125, ULN2803A, IR2110), analog entegreler (LM311, NE5532, CA3140, INA128, TDA2030)
// ve referans/akım kaynakları (LM334, LM385-1.2).
// Dışa aktarımlar kayıt dosyalarına bağlıdır (parts/index.js, datasheets.js, prices.js, i18n.js, ui/library.js).
import { diodeParams, diodeIV, stampDiode, stampNumeric, softmin, softmax, clamp } from './util.js';
import { dip, stampOut, supplyV, inLevel, sameOut } from './digital.js';

const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);
const FLOAT = -2;
const HC_R = 50; // Ω — 74HC standart çıkış (4,5 V'ta 4 mA → ~0,2 V)
const HC_BUS = 25; // Ω — 74HC245/574/125 yol sürücüsü (±6 mA → ~0,15 V)
/** CD4000B çıkış direnci: VDD arttıkça düşer (5 V ≈ 800 Ω, 10 V ≈ 400 Ω, 15 V ≈ 270 Ω). */
const cdR = (vdd) => 4000 / Math.max(vdd, 3);

/** Yalnız bu bacağa dokunan (hiçbir yere bağlanmamış) giriş var mı? — CMOS girişi boşta. */
function markFloat(ctx, st, e, list) {
  st.floatIn = !!ctx.uses && list.some((t) => e.nodes[t] === FLOAT || ctx.uses(e.nodes[t]) <= 1);
}
/** Giriş seviyesi: boşta ise d, eşikler arasında önceki/d. */
const lvl = (S, t, g, vcc, d) => (S.floating(t) ? d : inLevel(S, t, g, vcc, d) ?? d);
/** Kodla sürülen kenarda diğer girişlerin seviyesi (ağdaki gerilim ya da kodun yazdığı seviye). */
const edgeLv = (sim, e, t0, level, vcc) => (k, d) => (k === t0 ? level : (sim.nodeLevel(e.nodes[k], vcc) ?? d));

/**
 * Kodla sürülen hızlı kenar dizisinde (aynı adımda çok darbe) çıkış ağının gerilimini hemen günceller: kendi çıkışı
 * girişine bağlı devreler (Q̅ → D bölücü) bir sonraki kenarda yeni seviyeyi görür.
 */
function pokeNet(sim, node, V) {
  const net = sim.net;
  if (!sim.x || !net || node == null || node < 0) return;
  const w = net.netOf(node);
  for (let k = 0; k < net.nodeCount; k++) if (net.netOf(k) === w) sim.x[k] = V;
}

const hcWarn = (c, st, msg) =>
  st.vcc > 6.3 ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — 74HC serisi en fazla 6 V ister.` : st.vcc >= 2 && st.floatIn ? `${c.label}: ${msg}` : null;
const cdWarn = (c, st, msg, name) =>
  st.vcc > 18.5 ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — ${name} en fazla 18 V (mutlak 20 V).` : st.vcc >= 3 && st.floatIn ? `${c.label}: ${msg}` : null;

// ---------------------------------------------------------------- 74HC161

// 1 CLR̅, 2 CLK, 3 A, 4 B, 5 C, 6 D, 7 ENP, 8 GND, 9 LOAD̅, 10 ENT, 11 QD, 12 QC, 13 QB, 14 QA, 15 RCO, 16 VCC
const P161 = ['CLR̅', 'CLK', 'A', 'B', 'C', 'D', 'ENP', 'GND', 'LOAD̅', 'ENT', 'QD', 'QC', 'QB', 'QA', 'RCO', 'VCC'];
const Q161 = [13, 12, 11, 10]; // QA..QD
const D161 = [2, 3, 4, 5]; // A..D
/** Yükselen saat kenarı: LOAD̅ LOW → yükle, yoksa ENP·ENT → say. CLR̅ asenkron (kenar dışı da uygulanır). */
function edge161(st, L) {
  if (!L(0, 1)) {
    st.q = 0;
    return;
  }
  if (!L(8, 1)) st.q = D161.reduce((a, t, i) => a | (L(t, 0) << i), 0);
  else if (L(6, 1) && L(9, 1)) st.q = (st.q + 1) & 15;
}
const HC161 = {
  type: 'hc161',
  name: '4 bit ikili sayıcı (74HC161)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Senkron 4 bitlik ikili sayıcı: ENP ve ENT HIGH iken her CLK yükselen kenarında QA…QD bir artar (0–15). LOAD̅ LOW iken bir sonraki kenarda A…D girişleri yüklenir (ön ayarlı bölücü); CLR̅ LOW tüm çıkışları hemen sıfırlar. RCO, sayı 15 ve ENT HIGH iken HIGH olur: sonraki sayıcının ENT’sine bağlanarak 8, 12, 16 bit kurulur. Pin 16 VCC, pin 8 GND.',
  terminals: dip(P161),
  defaults: () => ({}),
  initState: () => ({ q: 0, clk: 0, vcc: 0 }),
  edgeInputs: () => [1, 0],
  onEdge(c, st, t, level, sim) {
    const e = sim.net.compNodes.get(c.id);
    if (!e) return;
    const L = edgeLv(sim, e, t, level, st.vcc || 5);
    if (t === 1) {
      if (level && !st.clk) edge161(st, L);
      st.clk = level;
    } else if (!level) st.q = 0;
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [0, 1, 2, 3, 4, 5, 6, 8, 9]);
    const n = e.nodes;
    ctx.g(n[15], n[7], 1 / 1e6);
    if (st.vcc < 2) return;
    Q161.forEach((t, i) => stampOut(ctx, n[t], n[7], n[15], (st.q >> i) & 1, HC_R));
    stampOut(ctx, n[14], n[7], n[15], st.q === 15 && st.ent ? 1 : 0, HC_R);
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, count: st.q, rco: st.q === 15 && st.ent ? 1 : 0 };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const L = (t, d) => lvl(S, t, 7, vcc, t === 1 ? st.clk : d);
    const clk = L(1, 0);
    if (clk && !st.clk) edge161(st, L);
    st.clk = clk;
    if (!L(0, 1)) st.q = 0;
    st.ent = L(9, 1);
    const key = st.q * 2 + st.ent;
    const changed = !was || st.shown !== key;
    st.shown = key;
    return changed;
  },
  warn: (c, st) => hcWarn(c, st, 'boşta giriş var — kullanılmayan A…D’yi GND’ye, CLR̅, LOAD̅, ENP ve ENT’yi VCC’ye bağla.'),
};

// ---------------------------------------------------------------- 74HC164

// 1 A, 2 B, 3 QA, 4 QB, 5 QC, 6 QD, 7 GND, 8 CLK, 9 CLR̅, 10 QE, 11 QF, 12 QG, 13 QH, 14 VCC
const P164 = ['A', 'B', 'QA', 'QB', 'QC', 'QD', 'GND', 'CLK', 'CLR̅', 'QE', 'QF', 'QG', 'QH', 'VCC'];
const Q164 = [2, 3, 4, 5, 9, 10, 11, 12];
const HC164 = {
  type: 'hc164',
  name: 'Seri giriş paralel çıkış yazmacı (74HC164)',
  prefix: 'U',
  category: 'Entegre',
  desc: '8 bitlik kaydırma yazmacı: her CLK yükselen kenarında A·B (iki veri girişinin VE’si) QA’ya girer, eski bitler QH’ye doğru kayar. 74HC595’ten farkı mandal ve OE olmamasıdır — kaydırma sırasında çıkışlar da kayar. CLR̅ LOW tümünü sıfırlar. Tek veri hattı kullanılırken diğer giriş VCC’ye bağlanır. Pin 14 VCC, pin 7 GND.',
  terminals: dip(P164),
  defaults: () => ({}),
  initState: () => ({ sr: 0, clk: 0, vcc: 0 }),
  edgeInputs: () => [7, 8],
  onEdge(c, st, t, level, sim) {
    const e = sim.net.compNodes.get(c.id);
    if (!e) return;
    const L = edgeLv(sim, e, t, level, st.vcc || 5);
    if (t === 7) {
      if (level && !st.clk && L(8, 1)) st.sr = ((st.sr << 1) | (L(0, 0) & L(1, 0))) & 0xff;
      st.clk = level;
    } else if (!level) st.sr = 0;
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [0, 1, 7, 8]);
    const n = e.nodes;
    ctx.g(n[13], n[6], 1 / 1e6);
    if (st.vcc < 2) return;
    Q164.forEach((t, i) => stampOut(ctx, n[t], n[6], n[13], (st.sr >> i) & 1, HC_R));
  },
  report(c, st, S) {
    return { V: supplyV(S, 13, 6), I: 0, P: 0, sr: st.sr };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 13, 6);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const L = (t, d) => lvl(S, t, 6, vcc, t === 7 ? st.clk : d);
    const clk = L(7, 0);
    const clr = L(8, 1);
    if (clk && !st.clk && clr) st.sr = ((st.sr << 1) | (L(0, 0) & L(1, 0))) & 0xff;
    st.clk = clk;
    if (!clr) st.sr = 0;
    const changed = !was || st.shown !== st.sr;
    st.shown = st.sr;
    return changed;
  },
  warn: (c, st) => hcWarn(c, st, 'boşta giriş var — tek veri hattında B’yi VCC’ye, CLR̅’yi VCC’ye bağla.'),
};

// ---------------------------------------------------------------- 74HC245

// 1 DIR, 2 A1 … 9 A8, 10 GND, 11 B8 … 18 B1, 19 OE̅, 20 VCC
const P245 = ['DIR', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'GND', 'B8', 'B7', 'B6', 'B5', 'B4', 'B3', 'B2', 'B1', 'OE̅', 'VCC'];
const A245 = [1, 2, 3, 4, 5, 6, 7, 8];
const B245 = [17, 16, 15, 14, 13, 12, 11, 10];
const HC245 = {
  type: 'hc245',
  name: '8 bit çift yönlü tampon (74HC245)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Sekiz kanallı üç durumlu yol alıcı-vericisi: OE̅ LOW iken DIR HIGH → A girişleri B’ye, DIR LOW → B girişleri A’ya aktarılır; OE̅ HIGH iken iki taraf da yüksek empedanstır (yoldan ayrılır). Çıkışlar ±6 mA (en çok ±35 mA) sürer: zayıf MCU pinlerini LED dizisine, uzun kabloya ya da paylaşılan veri yoluna bağlamak için. Pin 20 VCC, pin 10 GND.',
  terminals: dip(P245),
  defaults: () => ({}),
  initState: () => ({ out: Array(8).fill(null), dir: 1, oe: 1, vcc: 0 }),
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [0, 18, ...(st.dir ? A245 : B245)]);
    const n = e.nodes;
    ctx.g(n[19], n[9], 1 / 1e6);
    if (st.vcc < 2 || st.oe) return;
    const outs = st.dir ? B245 : A245;
    outs.forEach((t, i) => stampOut(ctx, n[t], n[9], n[19], st.out[i], HC_BUS));
  },
  report(c, st, S) {
    return { V: supplyV(S, 19, 9), I: 0, P: 0, dir: st.dir, oe: st.oe, out: st.out.slice() };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 19, 9);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const L = (t, d) => lvl(S, t, 9, vcc, d);
    const oe = L(18, 1);
    const dir = L(0, 1);
    const ins = dir ? A245 : B245;
    const out = ins.map((t) => (oe ? null : L(t, 0)));
    const changed = !was || oe !== st.oe || dir !== st.dir || !sameOut(out, st.out);
    Object.assign(st, { oe, dir, out });
    return changed;
  },
  warn: (c, st) => hcWarn(c, st, 'boşta giriş var — DIR ve OE̅ bir seviyeye bağlanmalı, giriş tarafındaki kullanılmayan kanalları GND’ye bağla.'),
};

// ---------------------------------------------------------------- 74HC125

// 1 1OE̅, 2 1A, 3 1Y, 4 2OE̅, 5 2A, 6 2Y, 7 GND, 8 3Y, 9 3A, 10 3OE̅, 11 4Y, 12 4A, 13 4OE̅, 14 VCC
const P125 = ['1OE̅', '1A', '1Y', '2OE̅', '2A', '2Y', 'GND', '3Y', '3A', '3OE̅', '4Y', '4A', '4OE̅', 'VCC'];
const G125 = [[0, 1, 2], [3, 4, 5], [9, 8, 7], [12, 11, 10]]; // [OE̅, A, Y]
const HC125 = {
  type: 'hc125',
  name: 'Üç durumlu dörtlü tampon (74HC125)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Dört bağımsız üç durumlu tampon: OE̅ LOW iken Y = A, OE̅ HIGH iken Y yüksek empedanstır (hattan kopar). Aynı hatta birden çok kaynağı sırayla bağlamak (paylaşılan yol, tek kablolu UART yarı çift yönlü), seviye uyarlama ve SPI MISO paylaşımı için. Pin 14 VCC, pin 7 GND.',
  terminals: dip(P125),
  defaults: () => ({}),
  initState: () => ({ out: [null, null, null, null], vcc: 0 }),
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, G125.flatMap((g) => [g[0], g[1]]));
    const n = e.nodes;
    ctx.g(n[13], n[6], 1 / 1e6);
    if (st.vcc < 2) return;
    G125.forEach(([, , y], i) => stampOut(ctx, n[y], n[6], n[13], st.out[i], HC_BUS));
  },
  report(c, st, S) {
    return { V: supplyV(S, 13, 6), I: 0, P: 0, out: st.out.slice() };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 13, 6);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const out = G125.map(([oe, a]) => (lvl(S, oe, 6, vcc, 1) ? null : lvl(S, a, 6, vcc, 0)));
    if (was && sameOut(out, st.out)) return false;
    st.out = out;
    return true;
  },
  warn: (c, st) => hcWarn(c, st, 'boşta giriş var — kullanılmayan tamponun OE̅’sini VCC’ye, A’sını GND’ye bağla.'),
};

// ---------------------------------------------------------------- 74HC574

// 1 OE̅, 2 1D … 9 8D, 10 GND, 11 CLK, 12 8Q … 19 1Q, 20 VCC
const P574 = ['OE̅', '1D', '2D', '3D', '4D', '5D', '6D', '7D', '8D', 'GND', 'CLK', '8Q', '7Q', '6Q', '5Q', '4Q', '3Q', '2Q', '1Q', 'VCC'];
const D574 = [1, 2, 3, 4, 5, 6, 7, 8];
const Q574 = [18, 17, 16, 15, 14, 13, 12, 11];
const HC574 = {
  type: 'hc574',
  name: '8 bit D flip-flop yazmacı (74HC574)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Sekiz D flip-flop ortak saatle: CLK yükselen kenarında 1D…8D girişleri yakalanır ve bir sonraki kenara kadar 1Q…8Q’da tutulur. OE̅ HIGH iken çıkışlar yüksek empedanstır (içerik korunur). Girişler bir yanda, çıkışlar karşı yanda olduğundan (akış düzeni) veri yolu tutucusu, port genişletici ve LED/gösterge mandalı olarak kart çizimini kolaylaştırır. Pin 20 VCC, pin 10 GND.',
  terminals: dip(P574),
  defaults: () => ({}),
  initState: () => ({ q: 0, clk: 0, oe: 0, vcc: 0 }),
  edgeInputs: () => [10],
  onEdge(c, st, t, level, sim) {
    const e = sim.net.compNodes.get(c.id);
    if (!e) return;
    const L = edgeLv(sim, e, t, level, st.vcc || 5);
    if (level && !st.clk) st.q = D574.reduce((a, k, i) => a | (L(k, 0) << i), 0);
    st.clk = level;
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [0, 10, ...D574]);
    const n = e.nodes;
    ctx.g(n[19], n[9], 1 / 1e6);
    if (st.vcc < 2 || st.oe) return;
    Q574.forEach((t, i) => stampOut(ctx, n[t], n[9], n[19], (st.q >> i) & 1, HC_BUS));
  },
  report(c, st, S) {
    return { V: supplyV(S, 19, 9), I: 0, P: 0, q: st.q, oe: st.oe };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 19, 9);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const L = (t, d) => lvl(S, t, 9, vcc, t === 10 ? st.clk : d);
    const clk = L(10, 0);
    if (clk && !st.clk) st.q = D574.reduce((a, k, i) => a | (L(k, 0) << i), 0);
    st.clk = clk;
    st.oe = L(0, 0);
    const key = st.q * 2 + st.oe;
    const changed = !was || key !== st.shown;
    st.shown = key;
    return changed;
  },
  warn: (c, st) => hcWarn(c, st, 'boşta giriş var — OE̅’yi GND’ye, kullanılmayan D girişlerini GND’ye bağla.'),
};

// ---------------------------------------------------------------- CD4060

// 1 Q12, 2 Q13, 3 Q14, 4 Q6, 5 Q5, 6 Q7, 7 Q4, 8 VSS, 9 CTC (φO), 10 RTC (φO̅), 11 RS (φI), 12 MR, 13 Q9, 14 Q8, 15 Q10, 16 VDD
const P4060 = ['Q12', 'Q13', 'Q14', 'Q6', 'Q5', 'Q7', 'Q4', 'VSS', 'CTC', 'RTC', 'RS', 'MR', 'Q9', 'Q8', 'Q10', 'VDD'];
const Q4060 = { 4: 6, 5: 4, 6: 3, 7: 5, 8: 13, 9: 12, 10: 14, 12: 0, 13: 1, 14: 2 }; // kademe → terminal
const OSC_TH = 0.5; // RS girişi eşiği (VDD oranı) — gerçek CMOS evirici eşiği ≈ VDD/2
const OSC_HYS = 0.01;
const CD4060 = {
  type: 'cd4060',
  name: 'Osilatörlü 14 kademeli sayıcı (CD4060)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Dahili osilatör katlı 14 kademeli ikili sayıcı: RS–RTC–CTC uçlarına bir direnç ve kondansatör (ya da kristal) bağlanınca kendi saatini üretir, f ≈ 1 / (2,2·Rt·Ct). Sayı RS’deki her düşen kenarda bir artar; Q4 = f/16 … Q14 = f/16384 (Q1–Q3 ve Q11 dışarı çıkmaz). MR HIGH sayıcıyı sıfırlar. Saniyelerden saatlere uzun zamanlayıcı ya da 32 768 Hz kristalden 2 Hz üretmek için. Pin 16 VDD (3 – 18 V), pin 8 VSS.',
  terminals: dip(P4060),
  defaults: () => ({}),
  initState: () => ({ n: 0, ck: 0, mr: 0, vcc: 0 }),
  edgeInputs: () => [10, 11],
  onEdge(c, st, t, level) {
    if (t === 11) {
      st.mr = level;
      if (level) st.n = 0;
      return;
    }
    if (!level && st.ck && !st.mr) st.n = (st.n + 1) & 0x3fff;
    st.ck = level;
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [10, 11]);
    const n = e.nodes;
    ctx.g(n[15], n[7], 1 / 1e7);
    if (st.vcc < 3) return;
    const R = cdR(st.vcc);
    for (const [k, t] of Object.entries(Q4060)) stampOut(ctx, n[t], n[7], n[15], (st.n >> (k - 1)) & 1, R);
    // osilatör evirici çıkışları: RTC = RS’nin tersi, CTC = RS ile aynı fazda
    stampOut(ctx, n[9], n[7], n[15], st.ck ? 0 : 1, R);
    stampOut(ctx, n[8], n[7], n[15], st.ck, R);
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, count: st.n, osc: st.ck };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 3;
    st.vcc = vcc;
    if (vcc < 3) return was;
    st.mr = lvl(S, 11, 7, vcc, 0);
    if (!S.floating(10)) {
      const v = (S.v(10) - S.v(7)) / vcc;
      const ck = st.ck ? (v < OSC_TH - OSC_HYS ? 0 : 1) : v > OSC_TH + OSC_HYS ? 1 : 0;
      if (!ck && st.ck && !st.mr) st.n = (st.n + 1) & 0x3fff;
      st.ck = ck;
    }
    if (st.mr) st.n = 0;
    const key = st.n * 2 + st.ck;
    const changed = !was || st.shown !== key;
    st.shown = key;
    return changed;
  },
  warn: (c, st) => cdWarn(c, st, 'RS ya da MR boşta — MR kullanılmıyorsa VSS’ye bağla; osilatör için RS–RTC–CTC’ye R ve C bağla.', 'CD4060'),
};

// ---------------------------------------------------------------- CD4026

// 1 CLK, 2 CLK INH, 3 DEI, 4 DEO, 5 CO, 6 f, 7 g, 8 VSS, 9 d, 10 a, 11 e, 12 b, 13 c, 14 UCS, 15 RESET, 16 VDD
const P4026 = ['CLK', 'CLK INH', 'DEI', 'DEO', 'CO', 'f', 'g', 'VSS', 'd', 'a', 'e', 'b', 'c', 'UCS', 'RESET', 'VDD'];
const SEG4026 = [9, 11, 12, 8, 10, 5, 6]; // a..g
// a b c d e f g — CD4026B: 6 ve 9 kuyruklu (6’da a, 9’da d yanar)
const FONT4026 = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'];
const seg4026 = (n, i) => FONT4026[n][i] === '1';
function edge4026(st) {
  if (!st.rst && !st.inh) st.n = (st.n + 1) % 10;
}
const CD4026 = {
  type: 'cd4026',
  name: 'Onluk sayıcı + 7 segment sürücü (CD4026)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Onluk (0–9) sayıcı ve 7 segment kod çözücü tek pakette: her CLK yükselen kenarında sayı bir artar, a…g çıkışları ortak katotlu göstergeyi doğrudan sürer (CD4511’e gerek yok). CLK INH HIGH sayma durdurur, RESET HIGH sıfırlar, DEI LOW segmentleri söndürür (sayma sürer). CO onda bir kare dalgadır (0–4 HIGH, 5–9 LOW): sonraki CD4026’nın CLK’sine bağlanarak çok haneli sayaç kurulur. Pin 16 VDD (3 – 18 V), pin 8 VSS.',
  terminals: dip(P4026),
  defaults: () => ({}),
  initState: () => ({ n: 0, clk: 0, rst: 0, inh: 0, dei: 1, vcc: 0 }),
  edgeInputs: () => [0, 1, 14],
  onEdge(c, st, t, level) {
    if (t === 0) {
      if (level && !st.clk) edge4026(st);
      st.clk = level;
    } else if (t === 1) st.inh = level;
    else {
      st.rst = level;
      if (level) st.n = 0;
    }
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [0, 1, 2, 14]);
    const n = e.nodes;
    ctx.g(n[15], n[7], 1 / 1e7);
    if (st.vcc < 3) return;
    const R = cdR(st.vcc);
    SEG4026.forEach((t, i) => stampOut(ctx, n[t], n[7], n[15], st.dei && seg4026(st.n, i) ? 1 : 0, R));
    stampOut(ctx, n[13], n[7], n[15], seg4026(st.n, 2) ? 1 : 0, R);
    stampOut(ctx, n[4], n[7], n[15], st.n < 5 ? 1 : 0, R);
    stampOut(ctx, n[3], n[7], n[15], st.dei, R);
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, digit: st.n, co: st.n < 5 ? 1 : 0 };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 3;
    st.vcc = vcc;
    if (vcc < 3) return was;
    st.rst = lvl(S, 14, 7, vcc, 0);
    st.inh = lvl(S, 1, 7, vcc, 0);
    st.dei = lvl(S, 2, 7, vcc, 1);
    const clk = lvl(S, 0, 7, vcc, st.clk);
    if (clk && !st.clk) edge4026(st);
    st.clk = clk;
    if (st.rst) st.n = 0;
    const key = st.n * 2 + st.dei;
    const changed = !was || st.shown !== key;
    st.shown = key;
    return changed;
  },
  warn: (c, st) => cdWarn(c, st, 'boşta giriş var — CLK INH ve RESET’i VSS’ye, DEI’yi VDD’ye bağla.', 'CD4026'),
};

// ---------------------------------------------------------------- CD4013

// 1 Q1, 2 Q̅1, 3 CLK1, 4 RESET1, 5 D1, 6 SET1, 7 VSS, 8 SET2, 9 D2, 10 RESET2, 11 CLK2, 12 Q̅2, 13 Q2, 14 VDD
const P4013 = ['Q1', 'Q̅1', 'CLK1', 'RESET1', 'D1', 'SET1', 'VSS', 'SET2', 'D2', 'RESET2', 'CLK2', 'Q̅2', 'Q2', 'VDD'];
const FF4013 = [
  { q: 0, nq: 1, clk: 2, r: 3, d: 4, s: 5 },
  { q: 12, nq: 11, clk: 10, r: 9, d: 8, s: 7 },
];
/** Asenkron SET/RESET (aktif yüksek, ikisi birden HIGH → Q = Q̅ = 1). */
function sr4013(st, k, s, r) {
  st.s[k] = s;
  st.r[k] = r;
  if (s || r) st.q[k] = s ? 1 : 0;
}
const CD4013 = {
  type: 'cd4013',
  name: 'Çift D flip-flop (CD4013)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'İki bağımsız D flip-flop: CLK yükselen kenarında D girişi Q’ya aktarılır, Q̅ tersidir. SET ve RESET aktif yüksek ve asenkrondur (kullanılmıyorsa VSS’ye bağlanır); ikisi birden HIGH olursa Q ve Q̅ ikisi de HIGH olur. Q̅’yi D’ye bağlamak frekansı ikiye böler (T flip-flop), buton ile “bas-aç / bas-kapa” anahtarı kurulur. Pin 14 VDD (3 – 18 V), pin 7 VSS.',
  terminals: dip(P4013),
  defaults: () => ({}),
  initState: () => ({ q: [0, 0], clk: [0, 0], s: [0, 0], r: [0, 0], vcc: 0 }),
  edgeInputs: () => FF4013.flatMap((f) => [f.clk, f.s, f.r]),
  onEdge(c, st, t, level, sim) {
    const e = sim.net.compNodes.get(c.id);
    if (!e) return;
    const L = edgeLv(sim, e, t, level, st.vcc || 5);
    FF4013.forEach((f, k) => {
      if (t === f.clk) {
        if (level && !st.clk[k] && !st.s[k] && !st.r[k]) {
          st.q[k] = L(f.d, 0);
          if (st.vcc >= 3) {
            const vg = e.nodes[6] >= 0 ? sim.x?.[e.nodes[6]] ?? 0 : 0;
            pokeNet(sim, e.nodes[f.q], vg + st.q[k] * st.vcc);
            pokeNet(sim, e.nodes[f.nq], vg + (1 - st.q[k]) * st.vcc);
          }
        }
        st.clk[k] = level;
      } else if (t === f.s || t === f.r) sr4013(st, k, L(f.s, 0), L(f.r, 0));
    });
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, FF4013.flatMap((f) => [f.clk, f.r, f.d, f.s]));
    const n = e.nodes;
    ctx.g(n[13], n[6], 1 / 1e7);
    if (st.vcc < 3) return;
    const R = cdR(st.vcc);
    FF4013.forEach((f, k) => {
      const both = st.s[k] && st.r[k];
      stampOut(ctx, n[f.q], n[6], n[13], both ? 1 : st.q[k], R);
      stampOut(ctx, n[f.nq], n[6], n[13], both ? 1 : 1 - st.q[k], R);
    });
  },
  report(c, st, S) {
    return { V: supplyV(S, 13, 6), I: 0, P: 0, q: st.q.slice() };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 13, 6);
    const was = st.vcc >= 3;
    st.vcc = vcc;
    if (vcc < 3) return was;
    FF4013.forEach((f, k) => {
      const clk = lvl(S, f.clk, 6, vcc, st.clk[k]);
      const s = lvl(S, f.s, 6, vcc, 0);
      const rr = lvl(S, f.r, 6, vcc, 0);
      if (clk && !st.clk[k] && !s && !rr) st.q[k] = lvl(S, f.d, 6, vcc, 0);
      st.clk[k] = clk;
      sr4013(st, k, s, rr);
    });
    const key = st.q.join('') + st.s.join('') + st.r.join('');
    const changed = !was || st.shown !== key;
    st.shown = key;
    return changed;
  },
  warn: (c, st) => cdWarn(c, st, 'boşta giriş var — kullanılmayan SET/RESET’i VSS’ye bağla; boşta CLK rastgele tetikler.', 'CD4013'),
};

// ---------------------------------------------------------------- op-amp / karşılaştırıcı çekirdeği

/**
 * amps: [[out, in−, in+], …] terminal indeksleri; vcc/gnd: besleme indeksleri.
 * kind 'amp' (itme-çekme, raylara hiDrop/loDrop yaklaşır) ya da 'oc' (açık kollektör; emit verilirse çıkış transistörünün
 * emetörü o bacağa gider — LM311). ilim: çıkış akım sınırı (A).
 */
function amplifierIC({ type, name, desc, pins, terminals, amps, vcc, gnd, emit, aol = 2e4, rout = 20, hiDrop = 1.5, loDrop = 0.02, kind = 'amp', iq = 0.0005, inR = 0, vmax = 32, ilim = 0.04, rsat = 30, extra = {} }) {
  const minSpan = kind === 'oc' ? 1 : 0.1;
  const currents = (vo, vpIn, vnIn, vs, vg, ve) => {
    const hi = vs - hiDrop;
    const lo = vg + loDrop;
    const span = Math.max(hi - lo, minSpan);
    const u = (aol * (vpIn - vnIn)) / span;
    const iqv = vs - vg > 0 ? iq * Math.tanh((vs - vg) / 1) : 0;
    if (kind === 'oc') {
      const ref = emit == null ? vg : ve;
      const sink = (vo - ref) * ((0.5 * (1 - Math.tanh(u))) / rsat + 1e-8);
      const lim = ilim * Math.tanh(sink / ilim);
      return emit == null ? [lim, 0, 0, iqv, -lim - iqv, 0] : [lim, 0, 0, iqv, -iqv, -lim];
    }
    const target = lo + span * 0.5 * (1 + Math.tanh(u));
    const Iout = (vo - target) / rout;
    return [Iout, 0, 0, Math.max(0, -Iout) + iqv, -Math.max(0, Iout) - iqv, 0];
  };
  return {
    type,
    name,
    prefix: 'U',
    category: 'Entegre',
    desc,
    terminals: terminals || dip(pins),
    nonlinear: true,
    amp: { amps, vcc, gnd, emit, aol, rout, hiDrop, loDrop, kind, iq, inR, rsat }, // analiz ve SPICE dışa aktarımı için model değerleri
    defaults: () => ({}),
    stamp(ctx, c, st, e) {
      const n = e.nodes;
      const ne = emit == null ? n[gnd] : n[emit];
      for (const [o, m, p] of amps) {
        if (n[o] === FLOAT) continue;
        if (ctx.uses && ctx.uses(n[o]) <= 1 && ctx.uses(n[p]) <= 1 && ctx.uses(n[m]) <= 1) continue;
        if (inR) {
          ctx.g(n[p], n[gnd], 1 / inR);
          ctx.g(n[m], n[gnd], 1 / inR);
        }
        const nodes = [n[o], n[p], n[m], n[vcc], n[gnd], ne];
        const v0 = nodes.map((k) => ctx.v(k));
        const sp = (v) => Math.max(v[3] - hiDrop - (v[4] + loDrop), minSpan);
        const key = `u${o}`;
        const uRaw = clamp((aol * (v0[1] - v0[2])) / sp(v0), -20, 20);
        const uOld = clamp(st[key] ?? 0, -20, 20);
        let u = uRaw;
        if (Math.abs(uRaw - uOld) > 4) {
          u = uOld + Math.sign(uRaw - uOld) * 4;
          ctx.limited = true;
        }
        st[key] = u;
        if (u === uRaw && Math.abs(uRaw) < 20) stampNumeric(ctx, nodes, (v) => currents(v[0], v[1], v[2], v[3], v[4], v[5]), v0);
        else stampNumeric(ctx, nodes, (v) => currents(v[0], v[2] + (u * sp(v)) / aol, v[2], v[3], v[4], v[5]), v0);
      }
    },
    report(c, st, S) {
      const [o, m, p] = amps[0];
      const ve = emit == null ? S.v(gnd) : S.v(emit);
      // beslenmeyen ya da çıkışı bağlı olmayan entegre akım vermez (stamp da atlar)
      const live = !S.floating(o) && S.v(vcc) - S.v(gnd) > hiDrop + loDrop + 0.2;
      const I = live ? currents(S.v(o), S.v(p), S.v(m), S.v(vcc), S.v(gnd), ve)[0] : 0;
      const out = { V: S.v(o) - S.v(gnd), I: snapI(-I), P: 0, vs: S.v(vcc) - S.v(gnd) };
      amps.slice(1).forEach(([oo], i) => (out[`V${i + 2}`] = S.v(oo) - S.v(gnd)));
      if (kind === 'amp') out.P = Math.abs(I) * (I < 0 ? S.v(vcc) - S.v(o) : S.v(o) - S.v(gnd));
      return out;
    },
    warn: (c, st, r) => (r.vs > vmax + 0.5 ? `${c.label}: besleme ${r.vs.toFixed(1)} V, en fazla ${vmax} V.` : null),
    ...extra,
  };
}

const DUAL = ['OUT1', 'IN1−', 'IN1+', 'V−', 'IN2+', 'IN2−', 'OUT2', 'V+'];
const DUAL_A = [[0, 1, 2], [6, 5, 4]];

const LM311 = amplifierIC({
  type: 'lm311',
  name: 'Karşılaştırıcı (LM311)',
  desc: 'Tek kanallı hızlı gerilim karşılaştırıcı: IN+ > IN− iken çıkış transistörü kapalı (çıkış pull-up ile HIGH), IN+ < IN− iken çıkış GND (emetör) ucuna çekilir. Çıkış transistörünün hem kollektörü (OUT) hem emetörü (GND ucu) dışarıdadır: 50 mA’e kadar röle/LED sürer, emetör V−’den farklı bir toprağa bağlanarak ±15 V analog sinyal 5 V mantığa çevrilir. Besleme tek 5 – 30 V ya da ±15 V. Pin 8 V+, pin 4 V−.',
  pins: ['GND', 'IN+', 'IN−', 'V−', 'BAL', 'BAL/STB', 'OUT', 'V+'],
  amps: [[6, 2, 1]],
  vcc: 7,
  gnd: 3,
  emit: 0,
  aol: 2e5,
  kind: 'oc',
  iq: 0.0051,
  rsat: 15,
  ilim: 0.06,
  vmax: 36,
  extra: {
    warn: (c, st, r) =>
      r.vs > 36.5 ? `${c.label}: besleme ${r.vs.toFixed(1)} V — LM311 en fazla 36 V (±18 V).` : Math.abs(r.I) > 0.05 ? `${c.label}: çıkıştan ${(Math.abs(r.I) * 1000).toFixed(0)} mA yutuluyor — en fazla 50 mA.` : null,
  },
});

const NE5532 = amplifierIC({
  type: 'ne5532',
  name: 'Düşük gürültülü op-amp (NE5532, çift)',
  desc: 'Ses için tasarlanmış düşük gürültülü (5 nV/√Hz) çift bipolar op-amp. 600 Ω yükü doğrudan ±10 V sürer; kazanç-bant genişliği 10 MHz, eğim hızı 9 V/µs. Mikser, ön yükselteç, ekolayzer ve kulaklık katlarının klasiği. LM358/TL072 ile aynı bacaklar; simetrik besleme ±3 – ±20 V, çıkış raylara ~1,5 – 2 V yaklaşır.',
  pins: DUAL,
  amps: DUAL_A,
  vcc: 7,
  gnd: 3,
  aol: 2e4,
  rout: 0.3,
  hiDrop: 1.8,
  loDrop: 1.8,
  iq: 0.008,
  ilim: 0.038,
  vmax: 44,
});

const CA3140 = amplifierIC({
  type: 'ca3140',
  name: 'MOSFET girişli op-amp (CA3140)',
  desc: 'PMOS giriş katlı tek op-amp: giriş akımı ≈ 10 pA olduğundan megaohm’luk kaynakları (pH elektrodu, fotodiyot, uzun RC zamanlayıcı) yüklemez. Giriş ortak mod aralığı negatif rayın 0,5 V altına iner, çıkış da negatif raya ~0,1 V yaklaşır: tek beslemeli (4 – 36 V) devrelerde 0 V’a yakın sinyalleri işler. Kazanç-bant genişliği 4,5 MHz, eğim hızı 9 V/µs. µA741 bacak dizilimi: pin 7 V+, pin 4 V−, pin 6 çıkış.',
  pins: ['OFS1', 'IN−', 'IN+', 'V−', 'OFS2', 'OUT', 'V+', 'STROBE'],
  amps: [[5, 1, 2]],
  vcc: 6,
  gnd: 3,
  aol: 2e4,
  rout: 60,
  hiDrop: 2.5,
  loDrop: 0.1,
  iq: 0.004,
  ilim: 0.02,
  vmax: 36,
});

// TDA2030: Pentawatt-5 — 1 IN+, 2 IN−, 3 −VS, 4 OUT, 5 +VS. Bacaklar iki sıra: 1-3-5 önde, 2-4 arkada (2,54 mm ızgaraya açılır).
const TDA_T = [
  { x: -1, z: 0, name: 'IN+' },
  { x: -0.5, z: -0.5, name: 'IN−' },
  { x: 0, z: 0, name: '−VS' },
  { x: 0.5, z: -0.5, name: 'OUT' },
  { x: 1, z: 0, name: '+VS' },
];
const TDA2030 = amplifierIC({
  type: 'tda2030',
  name: 'Güç ses yükselteci (TDA2030A)',
  desc: 'Pentawatt kılıflı 18 W’lık AB sınıfı ses güç yükselteci: büyük bir op-amp gibi geri beslemeyle kullanılır (kazanç = 1 + Rf/R, tipik 22 kΩ / 680 Ω → ≈ 30 dB). ±6 – ±22 V simetrik ya da 12 – 44 V tek beslemeyle 4 – 8 Ω hoparlör sürer; çıkış akımı 3,5 A’e kadar, kısa devre ve aşırı sıcaklık korumalı. Metal sekme −VS’ye bağlıdır: soğutucuya yalıtkan pul olmadan takılırsa soğutucu −VS’de olur. Bacaklar: 1 IN+, 2 IN−, 3 −VS, 4 OUT, 5 +VS.',
  terminals: TDA_T,
  amps: [[3, 1, 0]],
  vcc: 4,
  gnd: 2,
  aol: 1e4,
  rout: 0.05,
  hiDrop: 1.6,
  loDrop: 1.6,
  iq: 0.05,
  ilim: 3.5,
  vmax: 44,
  extra: {
    pRated: () => 20,
    warn: (c, st, r) =>
      r.vs > 44.5
        ? `${c.label}: besleme ${r.vs.toFixed(1)} V — TDA2030A en fazla 44 V (±22 V).`
        : Math.abs(r.I) > 3.4
          ? `${c.label}: çıkış akım sınırında (${Math.abs(r.I).toFixed(1)} A) — hoparlör empedansı çok düşük ya da çıkış kısa devre.`
          : r.P > 2
            ? `${c.label}: ${r.P.toFixed(1)} W ısı — soğutucu gerekir (sekme −VS’de: yalıtkan pul kullan).`
            : null,
  },
});

// ---------------------------------------------------------------- INA128

// 1 RG, 2 V−IN, 3 V+IN, 4 V−, 5 REF, 6 VO, 7 V+, 8 RG′
const PINA = ['RG', 'V−IN', 'V+IN', 'V−', 'REF', 'VO', 'V+', 'RG′'];
const INA_RF = 25000; // iç geri besleme dirençleri → G = 1 + 50 kΩ / RG
const INA_RB = 1e-3; // Ω — giriş tamponlarının RG uçlarını sürdüğü çıkış direnci (ideal izleyici)
const INA_SW = 1.2; // V — çıkış raylara yaklaşma
/** Elemana giren akımlar [VO, RG, RG′, V−IN, V+IN, REF, V+, V−]. */
function inaCurrents(vo, r1, r8, vn, vp, vref, vs, vm) {
  // giriş tamponları: RG ucu V−IN’e, RG′ ucu V+IN’e eşitlenir (iletkenlik INA_RB)
  const i1 = (r1 - vn) / INA_RB;
  const i8 = (r8 - vp) / INA_RB;
  // RG’den akan akım = RG′ ucunun tampona geri verdiği akım
  const iRG = -i8;
  const vd = r8 - r1 + 2 * INA_RF * iRG;
  const hi = vs - INA_SW;
  const lo = vm + INA_SW;
  const mid = (hi + lo) / 2;
  const half = Math.max((hi - lo) / 2, 0.05);
  const target = mid + half * Math.tanh((vref + vd - mid) / half);
  const Io = 0.025 * Math.tanh((vo - target) / 10 / 0.025); // Rout ≈ 10 Ω, ±25 mA sınırı
  const iq = vs - vm > 0 ? 0.0007 * Math.tanh(vs - vm) : 0;
  const tot = Io + i1 + i8;
  const fromVp = Math.max(0, -tot) + iq;
  return [Io, i1, i8, 0, 0, 0, fromVp, -tot - fromVp];
}
const INA128 = {
  type: 'ina128',
  name: 'Enstrümantasyon yükselteci (INA128)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Üç op-amplı hassas fark yükselteci: VO = (V+IN − V−IN)·G + VREF, G = 1 + 50 kΩ / RG. RG (pin 1–8 arası tek direnç) bağlanmazsa G = 1; 50 Ω ile G ≈ 1000. Ortak mod bastırma ≥ 120 dB (G ≥ 100), giriş akımı ≈ 2 nA: köprü tipi yük hücresi, gerinim ölçer, termokupl ve EKG gibi küçük fark sinyallerini gürültülü ortak gerilimden ayırır. Besleme ±2,25 – ±18 V; çıkış raylara ~1,2 V yaklaşır. REF ucu çıkışın sıfır noktasıdır (genellikle GND ya da VS/2).',
  terminals: dip(PINA),
  nonlinear: true,
  defaults: () => ({}),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    if (n[5] === FLOAT || n[6] === FLOAT || n[3] === FLOAT) return;
    const nodes = [n[5], n[0], n[7], n[1], n[2], n[4], n[6], n[3]];
    // boştaki giriş/REF: sabit bir noktaya bağla ki tekil olmasın
    for (const k of [1, 2, 4]) if (n[k] !== FLOAT) ctx.g(n[k], n[3], 1e-10);
    stampNumeric(ctx, nodes, (v) => inaCurrents(...v));
  },
  report(c, st, S) {
    const vals = [5, 0, 7, 1, 2, 4, 6, 3].map((t) => S.v(t));
    const live = S.v(6) - S.v(3) > 2 * INA_SW + 0.2;
    const I = live ? inaCurrents(...vals) : [0, 0, 0];
    const iRG = -I[2];
    const vin = S.v(2) - S.v(1);
    const G = Math.abs(vin) > 1e-6 ? 1 + (2 * INA_RF * iRG) / vin : null;
    const vo = S.v(5);
    const sat = S.v(6) - S.v(3) > 2 && (vo > S.v(6) - INA_SW - 0.3 || vo < S.v(3) + INA_SW + 0.3);
    return { V: vo - S.v(4), I: snapI(-I[0]), P: 0, vin, gain: G, vs: S.v(6) - S.v(3), sat };
  },
  warn: (c, st, r) =>
    r.vs > 36.5
      ? `${c.label}: besleme ${r.vs.toFixed(1)} V — INA128 en fazla 36 V (±18 V).`
      : r.sat
        ? `${c.label}: çıkış besleme rayına dayandı (doyum) — kazancı (RG’yi büyüterek) düşür ya da REF’i kaydır.`
        : null,
};

// ---------------------------------------------------------------- LM334 (ayarlı akım kaynağı)

const LM334_VR = 0.0677; // V — 25 °C’de ISET·RSET (227 µV/K · 298 K)
const LM334_RATIO = 18; // ISET / IBIAS (V− ucundan akan pay ≈ 1/18)
/** Elemana giren akımlar [V+, R, V−]: toplam akım V+’dan girer, 17/18’i R, 1/18’i V− ucundan çıkar. */
function lm334Currents(vp, vr, vm) {
  const vset = vr - vm;
  const vreg = LM334_VR * (LM334_RATIO - 1) / LM334_RATIO; // R direnci üzerindeki gerilim
  const err = softmax((vreg - vset) * 30, 0, 1e-4); // regülasyon kaynağı (yüksek geçiş iletkenliği)
  const comp = softmax(vp - vm - 0.8, 0, 0.05); // uyum gerilimi ≈ 0,8 – 1 V altında akım çöker
  const I = softmin(err, comp * 0.05, 1e-5) + 1e-9 * (vp - vm);
  const ir = (I * (LM334_RATIO - 1)) / LM334_RATIO;
  return [I, -ir, -(I - ir)];
}
const LM334 = {
  type: 'lm334',
  name: 'Ayarlı akım kaynağı (LM334)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Üç uçlu ayarlı akım kaynağı: R ile V− arasına bağlanan tek direnç akımı belirler, ISET ≈ 67,7 mV / RSET (25 °C), 1 µA – 10 mA. Akım V+’dan girer, V−’den çıkar; uçlar arasında 1 V ile 40 V arası herhangi bir gerilimde akım sabit kalır. LED’i besleme geriliminden bağımsız parlaklıkta sürmek, köprü/termistör uyarmak; ISET mutlak sıcaklıkla orantılı (+%0,336/°C) olduğundan sıcaklık algılayıcı olarak da kullanılır. TO-92, düz yüz önde: V+ – R – V−.',
  terminals: [
    { x: -0.5, z: 0, name: 'V+' },
    { x: 0, z: 0, name: 'R' },
    { x: 0.5, z: 0, name: 'V−' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  stamp(ctx, c, st, e) {
    const [p, r, m] = e.nodes;
    if (p === FLOAT || m === FLOAT) return;
    if (r === FLOAT || (ctx.uses && ctx.uses(p) <= 1 && ctx.uses(m) <= 1)) {
      ctx.g(p, m, 1e-9);
      return;
    }
    stampNumeric(ctx, [p, r, m], (v) => lm334Currents(v[0], v[1], v[2]));
  },
  report(c, st, S) {
    const I = S.floating(1) ? 0 : lm334Currents(S.v(0), S.v(1), S.v(2))[0];
    const V = S.v(0) - S.v(2);
    return { V, I: snapI(I), P: Math.abs(V * I) };
  },
  warn: (c, st, r) =>
    r.V > 40.5
      ? `${c.label}: uçlar arası ${r.V.toFixed(1)} V — LM334 en fazla 40 V.`
      : r.I > 0.01
        ? `${c.label}: akım ${(r.I * 1000).toFixed(1)} mA — en fazla 10 mA (RSET ≥ 6,8 Ω).`
        : r.V < 0.95 && r.V > 0.1
          ? `${c.label}: uçlar arasında yalnız ${r.V.toFixed(2)} V — akım kaynağı en az ~1 V ister, akım ayarlanan değerin altında.`
          : null,
};

// ---------------------------------------------------------------- LM385-1.2 (şönt referans)

const VREF385 = 1.235;
/** Ters kırılma modeli (ANOT → KATOT yönü diyot): 1,235 V’ta 100 µA, eğim 0,5 mV/e-kat → 15 µA’de −0,9 mV, 10 mA’de +2,3 mV. */
const P385 = diodeParams({ vf: 0.65, ifwd: 0.01, n: 1.8, bv: VREF385, izt: 1e-4, nb: 0.0005 });
/** KATOT → ANOT akımı (pozitif = referans yönünde). */
const lm385I = (v) => -diodeIV(-v, P385).I;
const LM385 = {
  type: 'lm385',
  name: 'Mikroakım gerilim referansı (LM385-1.2)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'İki uçlu 1,235 V bant aralığı (band-gap) referansı: zener diyot gibi seri dirençle beslenir, ama 15 µA gibi çok küçük akımda bile gerilimi ±%1 içinde tutar (dinamik direnç ≈ 0,6 Ω). Pille çalışan ölçü aletlerinde ADC referansı, pil gerilimi izleme ve hassas eşik devreleri için. Akım 15 µA – 20 mA arasında olmalı: R = (VS − 1,235) / I. TO-92, düz yüz önde: NC – KATOT (+) – ANOT (−).',
  terminals: [
    { x: -0.5, z: 0, name: 'NC' },
    { x: 0, z: 0, name: 'KATOT' },
    { x: 0.5, z: 0, name: 'ANOT' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  stamp(ctx, c, st, e) {
    const [, k, a] = e.nodes;
    if (k === FLOAT || a === FLOAT) return;
    stampDiode(ctx, a, k, st, 'vd', P385);
  },
  report(c, st, S) {
    const V = S.v(1) - S.v(2);
    // Newton’un son doğrusallaştırması (KCL ile tutarlı akım): I(vd) + G·(v − vd)
    const vd = st.vd ?? -V;
    const d = diodeIV(vd, P385);
    const I = -(d.I + d.G * (-V - vd));
    return { V, I: snapI(I), P: Math.abs(V * I) };
  },
  warn: (c, st, r) =>
    r.I > 0.02
      ? `${c.label}: akım ${(r.I * 1000).toFixed(1)} mA — LM385 en fazla 20 mA (seri direnci büyüt).`
      : r.V > 0.3 && r.I < 15e-6
        ? `${c.label}: akım ${(r.I * 1e6).toFixed(1)} µA — regülasyon için en az 15 µA gerekir (seri direnci küçült).`
        : r.V < -0.3
          ? `${c.label}: ters bağlı — KATOT (+) pozitif tarafa gelmeli.`
          : null,
};

// ---------------------------------------------------------------- ULN2803A

// 1–8 giriş (1B…8B), 9 GND, 10 COM, 11 8C … 18 1C
const PULN8 = ['1B', '2B', '3B', '4B', '5B', '6B', '7B', '8B', 'GND', 'COM', '8C', '7C', '6C', '5C', '4C', '3C', '2C', '1C'];
const ULN_CLAMP = diodeParams({ vf: 1.0, ifwd: 0.1, n: 2 });
/** Bir Darlington kanalı: elemana giren akımlar [B, E, C]. Giriş 2,7 kΩ + iki VBE (≈1,35 V); VCE(sat) ≈ 0,75 V + 1,15 Ω·I. */
function ulnCurrents(vb, ve, vc) {
  const vbe = vb - ve;
  const Iin = softmax(vbe - 1.35, 0, 0.03) / 2700 + 1e-7 * vbe;
  const vce = vc - ve;
  const sat = softmax(vce - 0.75, 0, 0.03) / 1.15;
  const Ic = Math.max(0, softmin(1000 * Iin, sat, 0.002)) + 1e-9 * vce;
  return [Iin, -Iin - Ic, Ic];
}
const ULN2803 = {
  type: 'uln2803',
  name: '8 kanallı Darlington dizisi (ULN2803A)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Sekiz açık kollektörlü Darlington anahtar (ULN2003A’nın 8 kanallı, 18 bacaklı kardeşi): giriş HIGH (5 V/3,3 V mantık) olunca çıkış yükü GND’ye çeker, kanal başına 500 mA’e kadar. Girişler bir yanda, çıkışlar tam karşıda olduğundan 74HC595 ile 8 röle, solenoid ya da yüksek akımlı LED şeridi sürmek için idealdir. COM ucu yük beslemesine bağlanırsa dahili diyotlar bobin geri tepmesini söndürür. Pin 9 GND, pin 10 COM.',
  terminals: dip(PULN8),
  nonlinear: true,
  defaults: () => ({}),
  pRated: () => 1.0,
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    for (let i = 0; i < 8; i++) {
      const b = n[i];
      const col = n[17 - i];
      if (col === FLOAT || (ctx.uses && ctx.uses(col) <= 1)) continue;
      stampDiode(ctx, col, n[9], st, `d${i}`, ULN_CLAMP);
      if (b === FLOAT) {
        ctx.g(col, n[8], 1e-9);
        continue;
      }
      stampNumeric(ctx, [b, n[8], col], (v) => ulnCurrents(v[0], v[1], v[2]));
    }
  },
  report(c, st, S) {
    const Ic = [];
    let P = 0;
    for (let i = 0; i < 8; i++) {
      const col = 17 - i;
      if (S.floating(col) || S.floating(i)) {
        Ic.push(0);
        continue;
      }
      const ic = ulnCurrents(S.v(i), S.v(8), S.v(col))[2];
      Ic.push(snapI(ic));
      P += ic * (S.v(col) - S.v(8));
    }
    return { V: 0, I: Ic[0], P: Math.max(0, P), Ic, Itot: Ic.reduce((a, b) => a + b, 0) };
  },
  warn: (c, st, r) => {
    const imax = Math.max(...(r?.Ic ?? [0]));
    if (imax > 0.5) return `${c.label}: kanal akımı ${(imax * 1000).toFixed(0)} mA — ULN2803A kanal başına en fazla 500 mA.`;
    if ((r?.P ?? 0) > 1.0) return `${c.label}: ${r.P.toFixed(2)} W ısı — DIP-18 kılıf ~1 W’ı geçmemeli (aynı anda açık kanal sayısını ya da akımı azalt).`;
    return null;
  },
};

// ---------------------------------------------------------------- IR2110

// 1 LO, 2 COM, 3 VCC, 4 NC, 5 VS, 6 VB, 7 HO, 8 NC, 9 VDD, 10 HIN, 11 SD, 12 LIN, 13 VSS, 14 NC
const P2110 = ['LO', 'COM', 'VCC', 'NC4', 'VS', 'VB', 'HO', 'NC8', 'VDD', 'HIN', 'SD', 'LIN', 'VSS', 'NC14'];
const IR_R = 7.5; // Ω — 15 V’ta ≈ 2 A tepe akım
const UVLO_CC = [8.2, 8.6]; // V — VCC düşük gerilim kilidi (kapanma / açılma)
const UVLO_BS = [7.9, 8.5]; // V — VBS kilidi
const IR2110 = {
  type: 'ir2110',
  name: 'Yarım köprü MOSFET sürücü (IR2110)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Yüksek ve alçak taraf kapı sürücüsü: HIN → HO (VS’ye göre VB’ye kadar, 500 V’a kadar yüzen), LIN → LO (COM’a göre VCC’ye kadar). 2 A tepe akımla N kanallı MOSFET/IGBT kapılarını hızla şarj eder. Üst taraf beslemesi bootstrap ile kurulur: VCC → hızlı diyot → VB, VB–VS arasına 0,1 – 1 µF. Mantık girişleri VDD’ye göre (3,3 / 5 V uyumlu); SD HIGH iki çıkışı da kapatır. VCC ve VB–VS 8,6 V’un altına inerse çıkışlar kapalı tutulur (UVLO). VCC 10 – 20 V.',
  terminals: dip(P2110),
  defaults: () => ({}),
  initState: () => ({ ho: 0, lo: 0, okCC: 0, okBS: 0, vdd: 0 }),
  edgeInputs: () => [9, 10, 11],
  onEdge(c, st, t, level, sim) {
    const e = sim.net.compNodes.get(c.id);
    if (!e) return;
    const vdd = st.vdd || 5;
    const L = edgeLv(sim, e, t, level, vdd);
    const sd = L(10, 0);
    st.lo = st.okCC && !sd && L(11, 0) ? 1 : 0;
    st.ho = st.okCC && st.okBS && !sd && L(9, 0) ? 1 : 0;
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [9, 10, 11]);
    const n = e.nodes;
    ctx.g(n[2], n[1], 1 / 50000); // VCC sükunet akımı ≈ 0,2 – 0,3 mA
    ctx.g(n[5], n[4], 1 / 100000);
    ctx.g(n[8], n[12], 1 / 1e6);
    stampOut(ctx, n[0], n[1], n[2], st.lo, IR_R);
    stampOut(ctx, n[6], n[4], n[5], st.ho, IR_R);
  },
  report(c, st, S) {
    const vcc = supplyV(S, 2, 1);
    const vbs = supplyV(S, 5, 4);
    return { V: vcc, I: 0, P: 0, vbs, ho: st.ho, lo: st.lo, vHO: S.v(6) - S.v(4), vLO: S.v(0) - S.v(1) };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 2, 1);
    const vbs = supplyV(S, 5, 4);
    const vdd = supplyV(S, 8, 12);
    st.vdd = vdd;
    st.vcc = vcc;
    st.vbs = vbs;
    st.okCC = vcc > (st.okCC ? UVLO_CC[0] : UVLO_CC[1]) ? 1 : 0;
    st.okBS = vbs > (st.okBS ? UVLO_BS[0] : UVLO_BS[1]) ? 1 : 0;
    const L = (t) => (vdd < 2.5 ? 0 : lvl(S, t, 12, vdd, 0));
    const sd = vdd < 2.5 ? 1 : L(10);
    const lo = st.okCC && !sd && L(11) ? 1 : 0;
    const ho = st.okCC && st.okBS && !sd && L(9) ? 1 : 0;
    if (lo === st.lo && ho === st.ho) return false;
    st.lo = lo;
    st.ho = ho;
    return true;
  },
  warn: (c, st) =>
    st.vcc > 20.5
      ? `${c.label}: VCC ${st.vcc.toFixed(1)} V — IR2110 en fazla 20 V (önerilen 10 – 20 V).`
      : st.vcc > 1 && !st.okCC
        ? `${c.label}: VCC ${st.vcc.toFixed(1)} V — düşük gerilim kilidi (UVLO, ≈ 8,6 V) çıkışları kapalı tutuyor.`
        : st.okCC && st.vbs < 8.5 && !st.okBS && st.floatIn === false
          ? `${c.label}: VB − VS ${st.vbs.toFixed(1)} V — üst taraf kilitli; bootstrap diyotu ve kondansatörünü kontrol et.`
          : st.floatIn && st.vdd > 2.5
            ? `${c.label}: HIN, LIN ya da SD boşta — kullanılmayan girişi VSS’ye bağla.`
            : null,
};

// ---------------------------------------------------------------- kayıt

export const PARTS = [HC161, HC164, HC245, HC125, HC574, CD4060, CD4026, CD4013, LM311, NE5532, CA3140, INA128, TDA2030, LM334, LM385, ULN2803, IR2110];

// ---------------------------------------------------------------- temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });
const HC_CAUT = ['Kullanılmayan girişleri GND ya da VCC’ye bağla; CMOS girişi boşta kalmamalı.', 'VCC–GND arasına, bacaklara yakın 100 nF dekuplaj kondansatörü.'];
const CD_CAUT = ['CMOS: statik elektriğe duyarlı, bacaklara dokunmadan tak.', 'Boşta giriş bırakma; VDD–VSS arasına 100 nF.'];
const OP_CAUT = ['Her besleme ucuna 100 nF (ve 10 µF) dekuplaj kondansatörü.', 'Girişler besleme raylarının dışına çıkmamalı.'];

export const SHEETS = {
  hc161: S(
    [['Besleme (VCC)', '2 – 6 V'], ['İşlev', '4 bit senkron ikili sayıcı, senkron yükleme'], ['Saat', 'yükselen kenar, ≈ 30 MHz (4,5 V)'], ['Temizleme', 'CLR̅ = L, asenkron'], ['Çıkışlar', 'QA…QD, RCO; ±4 mA'], ['Kılıf', 'DIP-16']],
    { 'CLR̅': 'Temizle, aktif düşük, asenkron (pin 1)', CLK: 'Saat, yükselen kenar (pin 2)', A: 'Yükleme verisi bit 0 (pin 3)', B: 'Yükleme verisi bit 1 (pin 4)', C: 'Yükleme verisi bit 2 (pin 5)', D: 'Yükleme verisi bit 3 (pin 6)', ENP: 'Sayma izni P (pin 7)', GND: 'Toprak (pin 8)', 'LOAD̅': 'Yükle, aktif düşük, senkron (pin 9)', ENT: 'Sayma izni T — RCO’yu da geçitler (pin 10)', QD: 'Çıkış bit 3, MSB (pin 11)', QC: 'Çıkış bit 2 (pin 12)', QB: 'Çıkış bit 1 (pin 13)', QA: 'Çıkış bit 0, LSB (pin 14)', RCO: 'Taşma çıkışı: sayı 15 ve ENT = H iken HIGH (pin 15)', VCC: 'Besleme (pin 16)' },
    'Dört flip-flop aynı saatle tetiklenir (senkron): tüm çıkışlar aynı anda değişir, dalgalı sayıcıdaki ara değerler oluşmaz. LOAD̅ LOW iken saat kenarı A…D’yi yükler; bu yüzden RCO bir eviriciyle LOAD̅’a bağlanırsa sayıcı 15’ten sonra ön ayar değerine döner ve 16 − N’ye bölen programlanabilir bölücü olur.',
    ['Programlanabilir frekans bölücü', 'Adres/adım sayıcı, durum makinesi', 'RCO→ENT zinciriyle 8/12/16 bit sayıcı'],
    [...HC_CAUT, 'CLR̅ ve LOAD̅ kullanılmıyorsa VCC’ye bağla.'],
  ),
  hc164: S(
    [['Besleme (VCC)', '2 – 6 V'], ['İşlev', '8 bit seri giriş, paralel çıkış'], ['Veri', 'A · B (VE kapısı)'], ['Saat', 'yükselen kenar, ≈ 30 MHz (4,5 V)'], ['Çıkışlar', 'QA…QH, ±4 mA (mandalsız)'], ['Kılıf', 'DIP-14']],
    { A: 'Seri veri girişi 1 (pin 1)', B: 'Seri veri girişi 2 — kullanılmıyorsa VCC (pin 2)', QA: 'Çıkış 0 — ilk giren bit (pin 3)', QB: 'Çıkış 1 (pin 4)', QC: 'Çıkış 2 (pin 5)', QD: 'Çıkış 3 (pin 6)', GND: 'Toprak (pin 7)', CLK: 'Kaydırma saati, yükselen kenar (pin 8)', 'CLR̅': 'Temizle, aktif düşük (pin 9)', QE: 'Çıkış 4 (pin 10)', QF: 'Çıkış 5 (pin 11)', QG: 'Çıkış 6 (pin 12)', QH: 'Çıkış 7 — zincirleme için sonraki A’ya (pin 13)', VCC: 'Besleme (pin 14)' },
    'Her yükselen saat kenarında A ve B girişlerinin VE’si QA’ya yazılır, QA → QB → … → QH yönünde bir basamak kayar. Çıkışlar doğrudan flip-flop çıkışlarıdır: kaydırma sırasında da değişirler (74HC595’teki gibi bir mandal yoktur).',
    ['2 pinle 8 çıkış (LED, gösterge segmenti)', 'Gecikme hattı / basit seri-paralel çevirici', 'Kayan ışık (QH → A geri besleme)'],
    [...HC_CAUT, 'Kaydırma sırasında çıkışlar titreşir: LED’lerde fark edilmez, röle/motor için 74HC595 seç.'],
  ),
  hc245: S(
    [['Besleme (VCC)', '2 – 6 V'], ['İşlev', '8 kanal çift yönlü üç durumlu tampon'], ['Yön', 'DIR = H: A → B, L: B → A'], ['Etkinleştirme', 'OE̅ = L'], ['Çıkış akımı', '±6 mA (sürekli en çok ±35 mA)'], ['Kılıf', 'DIP-20']],
    { DIR: 'Yön seçimi (pin 1)', A1: 'A yolu bit 1 (pin 2)', A2: 'A yolu bit 2 (pin 3)', A3: 'A yolu bit 3 (pin 4)', A4: 'A yolu bit 4 (pin 5)', A5: 'A yolu bit 5 (pin 6)', A6: 'A yolu bit 6 (pin 7)', A7: 'A yolu bit 7 (pin 8)', A8: 'A yolu bit 8 (pin 9)', GND: 'Toprak (pin 10)', B8: 'B yolu bit 8 (pin 11)', B7: 'B yolu bit 7 (pin 12)', B6: 'B yolu bit 6 (pin 13)', B5: 'B yolu bit 5 (pin 14)', B4: 'B yolu bit 4 (pin 15)', B3: 'B yolu bit 3 (pin 16)', B2: 'B yolu bit 2 (pin 17)', B1: 'B yolu bit 1 (pin 18)', 'OE̅': 'Çıkış etkin, aktif düşük (pin 19)', VCC: 'Besleme (pin 20)' },
    'Her kanalda zıt yönlü iki üç durumlu tampon vardır; DIR hangisinin etkin olacağını, OE̅ ikisinin de kapanıp kapanmayacağını seçer. Kapalı tampon yüksek empedanslıdır: aynı yola birden çok cihaz bağlanabilir, sırası gelen sürer.',
    ['Veri yolu tamponu (mikroişlemci, bellek)', 'Zayıf pinlerle LED dizisi/kablo sürme', 'İki cihazın paylaştığı 8 bitlik yol'],
    [...HC_CAUT, 'Yön değiştirirken iki tarafın aynı anda sürülmediğinden emin ol (önce OE̅ HIGH).'],
  ),
  hc125: S(
    [['Besleme (VCC)', '2 – 6 V'], ['İşlev', '4 × üç durumlu tampon'], ['Etkinleştirme', 'nOE̅ = L (kanal başına)'], ['Çıkış akımı', '±6 mA (en çok ±35 mA)'], ['Gecikme (4,5 V)', '≈ 10 – 20 ns'], ['Kılıf', 'DIP-14']],
    { '1OE̅': 'Tampon 1 etkin, aktif düşük (pin 1)', '1A': 'Tampon 1 girişi (pin 2)', '1Y': 'Tampon 1 çıkışı (pin 3)', '2OE̅': 'Tampon 2 etkin (pin 4)', '2A': 'Tampon 2 girişi (pin 5)', '2Y': 'Tampon 2 çıkışı (pin 6)', GND: 'Toprak (pin 7)', '3Y': 'Tampon 3 çıkışı (pin 8)', '3A': 'Tampon 3 girişi (pin 9)', '3OE̅': 'Tampon 3 etkin (pin 10)', '4Y': 'Tampon 4 çıkışı (pin 11)', '4A': 'Tampon 4 girişi (pin 12)', '4OE̅': 'Tampon 4 etkin (pin 13)', VCC: 'Besleme (pin 14)' },
    'Her tampon OE̅ LOW iken girişini olduğu gibi çıkışa verir; OE̅ HIGH iken çıkış transistörlerinin ikisi de kapanır ve çıkış hattı başka bir kaynağa bırakılır. 74HC126 aynı işi aktif yüksek OE ile yapar.',
    ['Paylaşılan hat / veri yolu seçimi', 'SPI MISO’yu kart seçilmeyince bırakma', 'Tek telli yarı çift yönlü UART'],
    [...HC_CAUT, 'Aynı hatta iki tamponu aynı anda etkin bırakma: çakışma akımı çıkışları ısıtır.'],
  ),
  hc574: S(
    [['Besleme (VCC)', '2 – 6 V'], ['İşlev', '8 × D flip-flop, üç durumlu çıkış'], ['Saat', 'yükselen kenar, ≈ 35 MHz (4,5 V)'], ['Çıkış etkin', 'OE̅ = L'], ['Çıkış akımı', '±6 mA (en çok ±35 mA)'], ['Kılıf', 'DIP-20']],
    { 'OE̅': 'Çıkış etkin, aktif düşük (pin 1)', '1D': 'Veri girişi 1 (pin 2)', '2D': 'Veri girişi 2 (pin 3)', '3D': 'Veri girişi 3 (pin 4)', '4D': 'Veri girişi 4 (pin 5)', '5D': 'Veri girişi 5 (pin 6)', '6D': 'Veri girişi 6 (pin 7)', '7D': 'Veri girişi 7 (pin 8)', '8D': 'Veri girişi 8 (pin 9)', GND: 'Toprak (pin 10)', CLK: 'Saat, yükselen kenar (pin 11)', '8Q': 'Çıkış 8 (pin 12)', '7Q': 'Çıkış 7 (pin 13)', '6Q': 'Çıkış 6 (pin 14)', '5Q': 'Çıkış 5 (pin 15)', '4Q': 'Çıkış 4 (pin 16)', '3Q': 'Çıkış 3 (pin 17)', '2Q': 'Çıkış 2 (pin 18)', '1Q': 'Çıkış 1 (pin 19)', VCC: 'Besleme (pin 20)' },
    'Kenar tetiklemeli yazmaç: yalnız CLK’nin LOW → HIGH geçişi anında D girişleri örneklenir, arada D ne yaparsa yapsın Q değişmez. 74HC573 ise aynı bacaklarla saydam mandaldır (LE HIGH iken Q = D). OE̅ yalnız çıkış sürücülerini kapatır, içerik kaybolmaz.',
    ['Veri yolu yakalama, port genişletme', 'Çoğullanmış gösterge/LED mandalı', 'Senkron durum yazmacı'],
    [...HC_CAUT, 'OE̅ kullanılmıyorsa GND’ye bağla, yoksa çıkışlar sürülmez.'],
  ),
  cd4060: S(
    [['Besleme (VDD)', '3 – 18 V'], ['İşlev', '14 kademe ikili sayıcı + osilatör'], ['RC osilatör', 'f ≈ 1 / (2,2·Rt·Ct), Rs ≈ 10·Rt'], ['Çıkışlar', 'Q4–Q10, Q12–Q14 (Q1–Q3, Q11 yok)'], ['Saat', 'RS düşen kenarı'], ['Kılıf', 'DIP-16']],
    { Q12: 'Kademe 12, f/4096 (pin 1)', Q13: 'Kademe 13, f/8192 (pin 2)', Q14: 'Kademe 14, f/16384 (pin 3)', Q6: 'Kademe 6, f/64 (pin 4)', Q5: 'Kademe 5, f/32 (pin 5)', Q7: 'Kademe 7, f/128 (pin 6)', Q4: 'Kademe 4, f/16 (pin 7)', VSS: 'Toprak (pin 8)', CTC: 'Osilatör çıkışı φO — Ct buraya (pin 9)', RTC: 'Osilatör çıkışı φO̅ — Rt buraya (pin 10)', RS: 'Osilatör/saat girişi φI — Rs buraya (pin 11)', MR: 'Sıfırla, aktif yüksek (pin 12)', Q9: 'Kademe 9, f/512 (pin 13)', Q8: 'Kademe 8, f/256 (pin 14)', Q10: 'Kademe 10, f/1024 (pin 15)', VDD: 'Besleme (pin 16)' },
    'RS → iki evirici → RTC/CTC zinciri, dışarıdaki Rt ve Ct ile bir RC osilatör oluşturur: kondansatörün bir ucu evirici çıkışıyla zıplayınca ortak düğüm eşiği (≈ VDD/2) aşar ve çıkışlar devrilir. Osilatör çıkışı 14 kademeli dalgalı sayıcıyı sürer; Qn = f / 2ⁿ. Kristal ile 32 768 Hz’ten Q14’te 2 Hz alınır.',
    ['Uzun süreli zamanlayıcı (dakika – saat)', '32 768 Hz kristalle saat tabanı', 'LED flaşör, frekans bölücü'],
    [...CD_CAUT, 'MR kullanılmıyorsa VSS’ye bağla; RC osilatörde Ct için polyester/seramik (kutupsuz) kullan.'],
  ),
  cd4026: S(
    [['Besleme (VDD)', '3 – 18 V'], ['İşlev', 'Onluk sayıcı + 7 segment kod çözücü'], ['Saat', 'yükselen kenar, ≈ 2,5 MHz (10 V)'], ['Segment çıkışı', 'aktif yüksek, ortak katot; 5 V’ta ≈ 1 mA'], ['Taşma', 'CO: 0–4 HIGH, 5–9 LOW'], ['Kılıf', 'DIP-16']],
    { CLK: 'Saat, yükselen kenar (pin 1)', 'CLK INH': 'Saat engelle, HIGH’ta sayma durur (pin 2)', DEI: 'Gösterge etkin girişi, HIGH = yanar (pin 3)', DEO: 'Gösterge etkin çıkışı — sonraki haneye (pin 4)', CO: 'Taşma çıkışı ÷10 — sonraki CLK’ye (pin 5)', f: 'Segment f (pin 6)', g: 'Segment g (pin 7)', VSS: 'Toprak (pin 8)', d: 'Segment d (pin 9)', a: 'Segment a (pin 10)', e: 'Segment e (pin 11)', b: 'Segment b (pin 12)', c: 'Segment c (pin 13)', UCS: 'Geçitsiz c segmenti — DEI’den bağımsız (pin 14)', RESET: 'Sıfırla, aktif yüksek (pin 15)', VDD: 'Besleme (pin 16)' },
    'İçerideki 5 kademeli Johnson sayıcı her yükselen saat kenarında bir ilerler; kod çözücü durumu doğrudan a…g segment çıkışlarına çevirir. DEI LOW segmentleri söndürür ama sayma sürer (çoğullama ve güç tasarrufu). CO, 9 → 0 geçişinde yükselir ve sonraki CD4026’yı bir artırır.',
    ['Buton/sensör olay sayacı', 'Çok haneli sayaç (CO → CLK zinciri)', 'Zar, skor tabelası, tur sayacı'],
    [...CD_CAUT, 'Segment çıkışları zayıftır (5 V’ta ≈ 1 mA): parlak gösterge için 9 – 12 V besleme ya da transistör kullan.'],
  ),
  cd4013: S(
    [['Besleme (VDD)', '3 – 18 V'], ['İşlev', '2 × D flip-flop, SET/RESET’li'], ['Saat', 'yükselen kenar, ≈ 8 MHz (10 V)'], ['SET/RESET', 'aktif yüksek, asenkron'], ['Çıkış', 'Q ve Q̅, 5 V’ta ≈ ±1 mA'], ['Kılıf', 'DIP-14']],
    { Q1: 'FF1 çıkışı (pin 1)', 'Q̅1': 'FF1 ters çıkışı (pin 2)', CLK1: 'FF1 saati (pin 3)', RESET1: 'FF1 sıfırla, aktif yüksek (pin 4)', D1: 'FF1 veri girişi (pin 5)', SET1: 'FF1 kur, aktif yüksek (pin 6)', VSS: 'Toprak (pin 7)', SET2: 'FF2 kur (pin 8)', D2: 'FF2 veri girişi (pin 9)', RESET2: 'FF2 sıfırla (pin 10)', CLK2: 'FF2 saati (pin 11)', 'Q̅2': 'FF2 ters çıkışı (pin 12)', Q2: 'FF2 çıkışı (pin 13)', VDD: 'Besleme (pin 14)' },
    'Ana-uydu (master-slave) yapısı sayesinde yalnız yükselen saat kenarındaki D seviyesi Q’ya geçer. SET ya da RESET HIGH iken saat dikkate alınmaz; ikisi birlikte HIGH ise iki çıkış da HIGH olur (geçersiz durum). 74HC74’ten farkı: SET/RESET aktif yüksek, besleme 18 V’a kadar ve bacak dizilimi farklıdır.',
    ['Bas-aç / bas-kapa (toggle) anahtar', 'Frekansı ikiye bölme', 'Senkronlayıcı, 1 bit bellek'],
    [...CD_CAUT, 'Kullanılmayan SET/RESET’i VSS’ye bağla; buton saatte sıçrama (bounce) için RC + Schmitt kullan.'],
  ),
  lm311: S(
    [['Besleme', '5 – 30 V tek ya da ±15 V (en çok 36 V)'], ['Çıkış', 'açık kollektör + emetör ucu, ≤ 50 mA'], ['Tepki süresi', '≈ 200 ns'], ['Giriş kayma gerilimi', '≈ 2 mV (en çok 7,5 mV)'], ['Gerilim kazancı', '≈ 200 V/mV'], ['Kılıf', 'DIP-8']],
    { GND: 'Çıkış transistörü emetörü (pin 1)', 'IN+': 'Evirmeyen giriş (pin 2)', 'IN−': 'Eviren giriş (pin 3)', 'V−': 'Negatif besleme / toprak (pin 4)', BAL: 'Kayma dengeleme (pin 5)', 'BAL/STB': 'Dengeleme / strobe — GND’ye çekilince çıkış kapanır (pin 6)', OUT: 'Çıkış transistörü kollektörü (pin 7)', 'V+': 'Pozitif besleme (pin 8)' },
    'Yüksek kazançlı fark katı iki girişi karşılaştırır ve bir NPN çıkış transistörünü sürer. IN+ < IN− iken transistör iletir ve OUT’u GND ucuna çeker; IN+ > IN− iken kapalıdır, çıkış pull-up direnciyle HIGH olur. Emetör ayrı olduğu için çıkış hangi mantık seviyesine çekilirse o gerilimde çalışır.',
    ['Analog → dijital seviye çevirme (±15 V → 5 V)', 'Sıfır geçiş dedektörü, pencere karşılaştırıcı', 'Röle/LED’i doğrudan sürme (50 mA)'],
    ['Çıkışa pull-up direnci gerekir.', 'Yavaş sinyallerde salınım olur: IN+ ile OUT arasına histerezis direnci koy.', 'Kullanılmayan BAL uçlarını boş bırak ya da birbirine bağla.'],
  ),
  ne5532: S(
    [['Besleme', '±3 – ±20 V (en çok ±22 V)'], ['Gürültü', '5 nV/√Hz (1 kHz)'], ['Kazanç-bant genişliği', '10 MHz'], ['Eğim hızı', '9 V/µs'], ['Çıkış', '600 Ω’da ±12 V (±15 V besleme)'], ['Kılıf', 'DIP-8']],
    { OUT1: 'Çıkış 1 (pin 1)', 'IN1−': 'Eviren giriş 1 (pin 2)', 'IN1+': 'Evirmeyen giriş 1 (pin 3)', 'V−': 'Negatif besleme (pin 4)', 'IN2+': 'Evirmeyen giriş 2 (pin 5)', 'IN2−': 'Eviren giriş 2 (pin 6)', OUT2: 'Çıkış 2 (pin 7)', 'V+': 'Pozitif besleme (pin 8)' },
    'Bipolar giriş katlı, iç kompanzasyonlu iki op-amp. Düşük gerilim gürültüsü ve güçlü çıkış katı sayesinde düşük empedanslı ses kaynakları ve hatları sürmek için tercih edilir. Bipolar girişten ≈ 200 nA kutuplama akımı akar: yüksek empedanslı kaynaklarda kayma yaratır.',
    ['Mikrofon/ses ön yükselteci, mikser', 'Kulaklık ve hat sürücü', 'Aktif ton kontrolü ve filtreler'],
    [...OP_CAUT, 'Gerilim izleyici (×1) ve küçük kazançta salınabilir: kazancı ≥ 3 tut ya da çıkışa küçük seri direnç koy.'],
  ),
  ca3140: S(
    [['Besleme', '4 – 36 V tek ya da ±2 – ±18 V'], ['Giriş akımı', '≈ 10 pA'], ['Giriş direnci', '≈ 1,5 TΩ'], ['Kazanç-bant genişliği', '4,5 MHz'], ['Eğim hızı', '9 V/µs'], ['Kılıf', 'DIP-8']],
    { OFS1: 'Kayma ayarı (pin 1)', 'IN−': 'Eviren giriş (pin 2)', 'IN+': 'Evirmeyen giriş (pin 3)', 'V−': 'Negatif besleme / toprak (pin 4)', OFS2: 'Kayma ayarı (pin 5)', OUT: 'Çıkış (pin 6)', 'V+': 'Pozitif besleme (pin 7)', STROBE: 'Çıkışı kapatma (strobe) (pin 8)' },
    'Giriş katı PMOS transistörlerdir: kapıdan akım akmadığı için giriş akımı pikoamper düzeyindedir. Giriş ortak mod aralığı negatif raya kadar, çıkış katı da negatif raya çok yakın iner; pozitif tarafta ise çıkış V+’ya ≈ 2 – 3 V yaklaşabilir.',
    ['pH ve iyon elektrodu, fotodiyot yükselteci', 'Uzun süreli RC zamanlayıcı ve örnekle-tut', 'Tek beslemeli tepe dedektörü'],
    [...OP_CAUT, 'MOSFET giriş statik elektriğe çok duyarlı: topraklı bileklikle tak.'],
  ),
  ina128: S(
    [['Besleme', '±2,25 – ±18 V'], ['Kazanç', 'G = 1 + 50 kΩ / RG (1 – 10 000)'], ['CMRR', '≥ 120 dB (G ≥ 100)'], ['Giriş akımı', '≈ 2 nA'], ['Kayma gerilimi', '≈ 10 – 50 µV'], ['Kılıf', 'DIP-8']],
    { RG: 'Kazanç direnci ucu 1 (pin 1)', 'V−IN': 'Eviren giriş (pin 2)', 'V+IN': 'Evirmeyen giriş (pin 3)', 'V−': 'Negatif besleme (pin 4)', REF: 'Çıkış referansı — genellikle GND (pin 5)', VO: 'Çıkış (pin 6)', 'V+': 'Pozitif besleme (pin 7)', 'RG′': 'Kazanç direnci ucu 2 (pin 8)' },
    'İki giriş tamponu RG üzerinden birbirine bağlanır: fark gerilimi RG’den bir akım akıtır, bu akım 25 kΩ’luk iç dirençlerde büyür. Üçüncü op-amp (fark yükselteci) bu farkı tek uçlu çıkışa çevirip REF’e ekler. Ortak mod gerilimi tamponlarda kazanç almaz, fark katında da birbirini götürür.',
    ['Yük hücresi / gerinim ölçer köprüsü', 'Termokupl, RTD, basınç sensörü', 'Biyopotansiyel (EKG/EMG) ön katı'],
    [...OP_CAUT, 'Girişlerin toprağa bir DC yolu olmalı (yüzen kaynakta 1 MΩ ile GND’ye bağla).', 'REF ucunu düşük empedanslı kaynakla sür; seri direnç CMRR’yi bozar.'],
  ),
  tda2030: S(
    [['Besleme', '±6 – ±22 V ya da 12 – 44 V'], ['Çıkış gücü', '≈ 14 W (4 Ω, ±14 V, %0,5 THD)'], ['Çıkış akımı', '3,5 A tepe (dahili sınırlama)'], ['Açık çevrim kazancı', '≈ 80 dB'], ['Korumalar', 'kısa devre, termal kapanma'], ['Kılıf', 'Pentawatt-5 (TO-220-5)']],
    { 'IN+': 'Evirmeyen giriş (pin 1)', 'IN−': 'Eviren giriş — geri besleme (pin 2)', '−VS': 'Negatif besleme / tek beslemede GND; sekmeye bağlı (pin 3)', OUT: 'Hoparlör çıkışı (pin 4)', '+VS': 'Pozitif besleme (pin 5)' },
    'Fark girişli, AB sınıfı tamamlayıcı güç çıkış katlı monolitik yükselteç; davranışı yüksek akımlı bir op-amp gibidir. Kazanç dış geri besleme dirençleriyle belirlenir (Rf / R). Çıkış akımı sınırlanır ve kılıf ısındığında yükselteç kendini kapatır.',
    ['Aktif hoparlör, PC hoparlörü', 'Subwoofer ve bas yükselteci', 'DC motor / aktüatör sürücüsü (güç op-amp)'],
    ['Soğutucu şart; sekme −VS’dedir, yalıtkan pul kullan.', 'Çıkışa 1 Ω + 220 nF (Zobel) ve beslemelere 100 µF + 100 nF koy.', 'Tek beslemede çıkışa seri 2200 µF kondansatör gerekir.'],
  ),
  lm334: S(
    [['Akım aralığı', '1 µA – 10 mA'], ['Ayar', 'ISET ≈ 67,7 mV / RSET (25 °C)'], ['Çalışma gerilimi', '1 – 40 V'], ['Sıcaklık katsayısı', '+%0,336/°C (mutlak sıcaklıkla orantılı)'], ['Ters gerilim', '20 V’a kadar dayanır'], ['Kılıf', 'TO-92']],
    { 'V+': 'Akımın girdiği uç (pin 1)', R: 'Ayar direnci ucu (pin 2)', 'V−': 'Akımın çıktığı uç; RSET R ile V− arasına (pin 3)' },
    'İç devre R ile V− arasındaki gerilimi mutlak sıcaklıkla orantılı (227 µV/K) bir değerde tutar; bu yüzden tek direnç akımı belirler. Akım iki uç arasındaki gerilimden neredeyse bağımsızdır; düşük akımda yük hattı boyunca sabit kalır.',
    ['LED’i besleme değişse de aynı parlaklıkta sürme', 'Köprü ve termistör uyarma, sabit akım ölçümü', 'Sıcaklık algılayıcı (≈ 10 mV/K, seri direnç ile)'],
    ['RSET’i entegreye yakın ve düşük sıcaklık katsayılı (metal film) seç.', 'Uçlar arası 1 V’un altında akım ayarlanamaz.', 'Akım sıcaklıkla değişir: sabit akım için sıcaklık dengeleme diyotu ekle.'],
  ),
  lm385: S(
    [['Referans gerilimi', '1,235 V (±%1 ya da ±%2)'], ['Çalışma akımı', '15 µA – 20 mA'], ['Dinamik direnç', '≈ 0,6 Ω (100 µA)'], ['Sıcaklık katsayısı', '≈ 20 ppm/°C'], ['Uzun süreli kararlılık', '≈ 20 ppm/1000 saat'], ['Kılıf', 'TO-92']],
    { NC: 'Bağlantı yok (pin 1)', KATOT: 'Pozitif uç (+): seri direnç üzerinden beslemeye (pin 2)', ANOT: 'Negatif uç (−): toprağa (pin 3)' },
    'Bant aralığı (band-gap) çekirdeği, iki transistörün baz-emetör gerilim farkının (PTAT) VBE’ye eklenmesiyle sıcaklığa duyarsız ≈ 1,235 V üretir. Şönt regülatör gibi çalışır: fazla akımı kendi üzerinden geçirerek uçlarındaki gerilimi sabit tutar.',
    ['ADC ve karşılaştırıcı referansı', 'Pille çalışan ölçü aletleri (çok az akım)', 'Pil düşük uyarısı eşiği'],
    ['Seri direnç zorunlu: R = (VS − 1,235) / I.', 'Çıkışa büyük kondansatör bağlama (100 µF’tan büyük salınım yapabilir); gerekirse 1 µF’ı geçme.', 'Ters bağlanırsa diyot gibi iletir.'],
  ),
  uln2803: S(
    [['Kanal', '8 × NPN Darlington, açık kollektör'], ['Çıkış akımı', '500 mA/kanal (tepe 600 mA)'], ['Çıkış gerilimi', 'en çok 50 V'], ['Giriş', '5 V TTL/CMOS uyumlu (2,7 kΩ seri)'], ['VCE(sat)', '≈ 0,9 V @ 100 mA, ≈ 1,3 V @ 350 mA'], ['Kılıf', 'DIP-18']],
    { '1B': 'Giriş 1 (pin 1)', '2B': 'Giriş 2 (pin 2)', '3B': 'Giriş 3 (pin 3)', '4B': 'Giriş 4 (pin 4)', '5B': 'Giriş 5 (pin 5)', '6B': 'Giriş 6 (pin 6)', '7B': 'Giriş 7 (pin 7)', '8B': 'Giriş 8 (pin 8)', GND: 'Ortak emetör / toprak (pin 9)', COM: 'Söndürme diyotlarının ortak katodu → yük beslemesi (pin 10)', '8C': 'Çıkış 8 (pin 11)', '7C': 'Çıkış 7 (pin 12)', '6C': 'Çıkış 6 (pin 13)', '5C': 'Çıkış 5 (pin 14)', '4C': 'Çıkış 4 (pin 15)', '3C': 'Çıkış 3 (pin 16)', '2C': 'Çıkış 2 (pin 17)', '1C': 'Çıkış 1 (pin 18)' },
    'Her kanal bir Darlington çifti ve tabanda 2,7 kΩ seri dirençtir: 5 V girişte ≈ 1,3 mA baz akımı 500 mA’e kadar kollektör akımını doyuma götürür. Her çıkıştan COM’a bir diyot vardır; endüktif yüklerin kapanma gerilimini besleme + 1 V’ta sınırlar.',
    ['8 röle/solenoid sürme (74HC595 ile)', 'Step motor ve yüksek akımlı LED', 'Lamba ve gösterge matrisi'],
    ['Toplam ısı DIP-18’de ≈ 1 W: hepsi açıkken kanal akımını düşür.', 'Endüktif yükte COM’u yük beslemesine bağla.', 'Daha fazla akım için iki kanal paralel bağlanabilir.'],
  ),
  ir2110: S(
    [['VCC (alçak taraf)', '10 – 20 V'], ['VB − VS (yüksek taraf)', '10 – 20 V, VS en çok 500 V'], ['Mantık (VDD)', '3,3 – 20 V; girişler Schmitt'], ['Çıkış akımı', '2 A tepe (kaynak/yutma)'], ['Gecikme', '≈ 120 / 94 ns (açma/kapama)'], ['Kılıf', 'DIP-14']],
    { LO: 'Alçak taraf kapı çıkışı (pin 1)', COM: 'Alçak taraf dönüşü — alt MOSFET kaynağı (pin 2)', VCC: 'Alçak taraf besleme 10 – 20 V (pin 3)', NC4: 'Bağlantı yok (pin 4)', VS: 'Yüksek taraf dönüşü — köprü orta noktası (pin 5)', VB: 'Yüksek taraf yüzen besleme — bootstrap (pin 6)', HO: 'Yüksek taraf kapı çıkışı (pin 7)', NC8: 'Bağlantı yok (pin 8)', VDD: 'Mantık beslemesi (pin 9)', HIN: 'Yüksek taraf girişi (pin 10)', SD: 'Kapatma, aktif yüksek (pin 11)', LIN: 'Alçak taraf girişi (pin 12)', VSS: 'Mantık toprağı (pin 13)', NC14: 'Bağlantı yok (pin 14)' },
    'Mantık girişleri seviye kaydırıcılarla iki ayrı çıkış katına aktarılır. Alçak taraf COM’a göre, yüksek taraf ise köprü orta noktası VS’ye göre yüzer; yüksek taraf beslemesi, alt MOSFET iletirken bir diyot üzerinden şarj olan bootstrap kondansatöründen (VB–VS) gelir. Düşük gerilim kilidi (UVLO), kapı gerilimi yetersizken MOSFET’i yarı iletimde bırakmamak için çıkışları kapatır.',
    ['Yarım/tam köprü motor sürücü, invertör', 'Senkron buck/boost dönüştürücü', 'Sınıf D yükselteç çıkış katı'],
    ['Bootstrap diyotu hızlı (UF4007) olmalı; VB–VS’ye 0,1 – 1 µF seramik.', 'HIN ve LIN aynı anda HIGH olmamalı: köprüde ölü zaman bırak (yoksa üst-alt kısa devre).', 'Kapı ile HO/LO arasına 10 – 22 Ω seri direnç koy.'],
  ),
};

export const PRICES = { hc161: 18, hc164: 15, hc245: 20, hc125: 15, hc574: 20, cd4060: 15, cd4026: 25, cd4013: 12, lm311: 12, ne5532: 20, ca3140: 35, ina128: 280, tda2030: 30, lm334: 35, lm385: 30, uln2803: 18, ir2110: 70 };

export const EN = {
  hc161: '4-bit binary counter (74HC161)',
  hc164: 'Serial-in parallel-out shift register (74HC164)',
  hc245: 'Octal bus transceiver (74HC245)',
  hc125: 'Quad 3-state buffer (74HC125)',
  hc574: 'Octal D flip-flop register (74HC574)',
  cd4060: '14-stage counter with oscillator (CD4060)',
  cd4026: 'Decade counter with 7-segment output (CD4026)',
  cd4013: 'Dual D flip-flop (CD4013)',
  lm311: 'Comparator (LM311)',
  ne5532: 'Low-noise op-amp (NE5532, dual)',
  ca3140: 'MOSFET-input op-amp (CA3140)',
  ina128: 'Instrumentation amplifier (INA128)',
  tda2030: 'Audio power amplifier (TDA2030A)',
  lm334: 'Adjustable current source (LM334)',
  lm385: 'Micropower voltage reference (LM385-1.2)',
  uln2803: '8-channel Darlington array (ULN2803A)',
  ir2110: 'Half-bridge MOSFET driver (IR2110)',
};

export const GLYPHS = { hc161: '🔢', hc164: '⇉', hc245: '⇄', hc125: '▷', hc574: '🗄️', cd4060: '⏲️', cd4026: '8️⃣', cd4013: '🔁', lm311: '⋗', ne5532: '🎚️', ca3140: '△', ina128: '📏', tda2030: '🔊', lm334: '⤓', lm385: '📌', uln2803: '💪', ir2110: '🌉' };
