// r4 yeni parçalar (r4b): kod çözücüler, kaydırmalı giriş yazmacı, analog çoklayıcı/anahtar, BCD→7 segment sürücü,
// ikili sayıcı, Darlington dizisi, çift 555, negatif regülatör, yük pompası, opto-triyak ve dörtlü JFET op-amp.
// Her grup kendi parça tanımlarını, temel bilgi kartlarını, fiyatlarını, İngilizce adlarını ve kütüphane simgelerini
// dışa aktarır; kayıt dosyaları bunları birleştirir.
import { diodeParams, diodeIV, stampDiode, stampNumeric, softmin, softmax, clamp } from './util.js';
import { dip, stampOut, supplyV, inLevel, sameOut } from './digital.js';
import { PARTS as ICS } from './ics.js';
import { PARTS as R3 } from './r3.js';

const byType = (list, t) => list.find((p) => p.type === t);
const snapI = (I) => (Math.abs(I) < 1e-9 ? 0 : I);
const FLOAT = -2;
const HC_R = 50; // Ω — 74HC çıkış direnci (4,5 V'ta 4 mA → ~0,2 V)
/** CD4000B serisi çıkış direnci: VDD arttıkça düşer (5 V ≈ 800 Ω, 10 V ≈ 400 Ω, 15 V ≈ 270 Ω). */
const cdR = (vdd) => 4000 / Math.max(vdd, 3);

/** Piecewise doğrusal tablo ara değeri. */
function interp(tab, x) {
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (x <= tab[i][0]) {
      const [x0, y0] = tab[i - 1];
      const [x1, y1] = tab[i];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return tab[tab.length - 1][1];
}

/**
 * Kodla sürülen bir saat kenarında (shiftIn gibi aynı satırda okuyan çağrılar) çıkış ağının gerilimini hemen günceller:
 * çözücü bir sonraki adımda aynı değeri bulur, ama program aradaki digitalRead() ile yeni biti görmelidir.
 */
/** Yalnız bu bacağa dokunan (hiçbir yere bağlanmamış) giriş var mı? — CMOS girişi boşta. */
function markFloat(ctx, st, e, list) {
  st.floatIn = !!ctx.uses && list.some((t) => e.nodes[t] === FLOAT || ctx.uses(e.nodes[t]) <= 1);
}

function pokeNet(sim, node, V) {
  const net = sim.net;
  if (!sim.x || !net || node == null || node < 0) return;
  const w = net.netOf(node);
  for (let k = 0; k < net.nodeCount; k++) if (net.netOf(k) === w) sim.x[k] = V;
}

// ---------------------------------------------------------------- 74HC138

// 1 A, 2 B, 3 C, 4 G2A̅, 5 G2B̅, 6 G1, 7 Y7, 8 GND, 9 Y6, 10 Y5, 11 Y4, 12 Y3, 13 Y2, 14 Y1, 15 Y0, 16 VCC
const P138 = ['A', 'B', 'C', 'G2A̅', 'G2B̅', 'G1', 'Y7', 'GND', 'Y6', 'Y5', 'Y4', 'Y3', 'Y2', 'Y1', 'Y0', 'VCC'];
const Y138 = [14, 13, 12, 11, 10, 9, 8, 6]; // Y0..Y7
const HC138 = {
  type: 'hc138',
  name: '3→8 kod çözücü (74HC138)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'A, B, C girişlerindeki 3 bitlik sayıya karşılık gelen tek çıkışı LOW yapar (Y0…Y7, aktif düşük); diğerleri HIGH kalır. Yalnız G1 = HIGH, G2A̅ = G2B̅ = LOW iken etkindir — yoksa hepsi HIGH. Adres çözme, 8 LED/röle seçimi. Pin 16 VCC, pin 8 GND.',
  terminals: dip(P138),
  defaults: () => ({}),
  initState: () => ({ out: [1, 1, 1, 1, 1, 1, 1, 1], vcc: 0 }),
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [0, 1, 2, 3, 4, 5]);
    if (st.vcc < 2) return;
    const n = e.nodes;
    Y138.forEach((t, i) => stampOut(ctx, n[t], n[7], n[15], st.out[i], HC_R));
    ctx.g(n[15], n[7], 1 / 1e6);
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, out: st.out.slice(), sel: st.sel ?? null };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const L = (t) => inLevel(S, t, 7, vcc, 0) ?? 0;
    const en = L(5) && !L(3) && !L(4);
    const sel = L(0) + 2 * L(1) + 4 * L(2);
    st.sel = en ? sel : null;
    const out = Y138.map((_, i) => (en && i === sel ? 0 : 1));
    if (sameOut(out, st.out) && was) return false;
    st.out = out;
    return true;
  },
  warn: (c, st) =>
    st.vcc > 6.3
      ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — 74HC serisi en fazla 6 V ister.`
      : st.vcc >= 2 && st.floatIn
        ? `${c.label}: boşta giriş var — A, B, C ve G1/G2A̅/G2B̅ bir seviyeye bağlanmalı.`
        : null,
};

// ---------------------------------------------------------------- 74HC165

// 1 SH/LD̅, 2 CLK, 3 E, 4 F, 5 G, 6 H, 7 QH̅, 8 GND, 9 QH, 10 SER, 11 A, 12 B, 13 C, 14 D, 15 CLK INH, 16 VCC
const P165 = ['SH/LD̅', 'CLK', 'E', 'F', 'G', 'H', 'QH̅', 'GND', 'QH', 'SER', 'A', 'B', 'C', 'D', 'CLK INH', 'VCC'];
const IN165 = [10, 11, 12, 13, 2, 3, 4, 5]; // A..H → bit 0..7
const T_LD = 0;
const T_CLK = 1;
const T_INH = 14;

/** Kaydırma yazmacının yeni değeri (yükleme / kaydırma); lv(t) → terminal seviyesi. */
function step165(st, lv) {
  const ld = lv(T_LD, 1);
  const gclk = lv(T_CLK, 0) || lv(T_INH, 0) ? 1 : 0; // CLK ile CLK INH içeride VEYA'lanır
  if (!ld) st.sr = IN165.reduce((a, t, i) => a | (lv(t, 0) << i), 0);
  else if (gclk && !st.gclk) st.sr = ((st.sr << 1) | lv(9, 0)) & 0xff;
  st.gclk = gclk;
}

const HC165 = {
  type: 'hc165',
  name: 'Paralel giriş kaydırma yazmacı (74HC165)',
  prefix: 'U',
  category: 'Entegre',
  desc: '8 girişi (A…H) 3 pinle okur: SH/LD̅ LOW iken girişler yazmaca yüklenir, HIGH iken her CLK yükselen kenarında bitler QH’ye doğru kayar (SER → A). QH seri çıkış, QH̅ tersi. CLK INH HIGH iken saat engellenir. Arduino shiftIn() ile okunur; zincirlemek için QH’yi sonrakinin SER’ine bağla. Pin 16 VCC, pin 8 GND.',
  terminals: dip(P165),
  defaults: () => ({}),
  initState: () => ({ sr: 0, gclk: 0, vcc: 0 }),
  edgeInputs: () => [T_LD, T_CLK, T_INH],
  onEdge(c, st, t, level, sim) {
    const e = sim.net.compNodes.get(c.id);
    if (!e) return;
    const vcc = st.vcc || 5;
    const lv = (k, def) => (k === t ? level : (sim.nodeLevel(e.nodes[k], vcc) ?? def));
    step165(st, lv);
    // shiftIn() aynı satırda QH'yi okur: çıkış ağına yeni biti hemen yaz
    if (st.vcc >= 2) {
      const vg = e.nodes[7] >= 0 ? sim.x?.[e.nodes[7]] ?? 0 : 0;
      const q = (st.sr >> 7) & 1;
      pokeNet(sim, e.nodes[8], vg + q * vcc);
      pokeNet(sim, e.nodes[6], vg + (1 - q) * vcc);
    }
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [T_LD, T_CLK, 9, ...IN165]);
    if (st.vcc < 2) return;
    const n = e.nodes;
    const q = (st.sr >> 7) & 1;
    stampOut(ctx, n[8], n[7], n[15], q, HC_R);
    stampOut(ctx, n[6], n[7], n[15], 1 - q, HC_R);
    ctx.g(n[15], n[7], 1 / 1e6);
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, sr: st.sr, qh: (st.sr >> 7) & 1 };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    if (vcc < 2) return was;
    const lv = (k, def) => {
      if (S.floating(k)) return k === T_INH ? 0 : def;
      const prev = k === T_CLK || k === T_INH ? st.gclk : def;
      return inLevel(S, k, 7, vcc, prev) ?? def;
    };
    step165(st, lv);
    const changed = !was || st.shown !== st.sr;
    st.shown = st.sr;
    return changed;
  },
  warn: (c, st) =>
    st.vcc > 6.3
      ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — 74HC serisi en fazla 6 V ister.`
      : st.vcc >= 2 && st.floatIn
        ? `${c.label}: boşta giriş var — kullanılmayan paralel girişleri ve SER’i GND/VCC’ye, anahtarlı girişleri 10 kΩ pull-down ile bağla.`
        : null,
};

// ---------------------------------------------------------------- 74HC4051

// 1 Y4, 2 Y6, 3 Z, 4 Y7, 5 Y5, 6 E̅, 7 VEE, 8 GND, 9 S2, 10 S1, 11 S0, 12 Y3, 13 Y0, 14 Y1, 15 Y2, 16 VCC
const P4051 = ['Y4', 'Y6', 'Z', 'Y7', 'Y5', 'E̅', 'VEE', 'GND', 'S2', 'S1', 'S0', 'Y3', 'Y0', 'Y1', 'Y2', 'VCC'];
const Y4051 = [12, 13, 14, 11, 0, 4, 1, 3]; // Y0..Y7
/** 74HC4051 açık anahtar direnci (tipik, 25 °C) — VCC − VEE’ye göre: 4,5 V ≈ 100 Ω, 6 V ≈ 90 Ω, 9 V ≈ 70 Ω. */
function ron4051(span) {
  if (span < 4.5) return 100 * Math.pow(4.5 / Math.max(span, 1.5), 1.5);
  return 70 + 30 * clamp((9 - span) / 4.5, 0, 1);
}
const HC4051 = {
  type: 'hc4051',
  name: '8 kanallı analog çoklayıcı (74HC4051)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'S0–S2 ile seçilen Yn kanalını ortak Z ucuna çift yönlü bağlar (Ron ≈ 70 – 100 Ω): tek analog girişle 8 sensör okunur ya da tek çıkış 8 yere dağıtılır. E̅ HIGH iken tüm kanallar açık. Sinyal VEE ile VCC arasında olmalı; tek beslemede VEE = GND. Pin 16 VCC, pin 8 GND, pin 7 VEE.',
  terminals: dip(P4051),
  defaults: () => ({}),
  initState: () => ({ ch: null, vcc: 0 }),
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [5, 8, 9, 10]);
    const n = e.nodes;
    ctx.g(n[15], n[7], 1 / 1e6);
    if (st.vcc < 2 || st.ch == null) return;
    ctx.g(n[2], n[Y4051[st.ch]], 1 / ron4051(st.span));
  },
  report(c, st, S) {
    const span = S.floating(6) ? supplyV(S, 15, 7) : supplyV(S, 15, 6);
    let I = 0;
    if (st.vcc >= 2 && st.ch != null) I = (S.v(2) - S.v(Y4051[st.ch])) / ron4051(st.span);
    const hi = S.v(15) + 0.5;
    const lo = (S.floating(6) ? S.v(7) : S.v(6)) - 0.5;
    const over = [2, ...Y4051].some((t) => !S.floating(t) && (S.v(t) > hi || S.v(t) < lo));
    return { V: span, I: snapI(I), P: Math.abs(I * I * ron4051(st.span || 5)), ch: st.ch, ron: ron4051(st.span || 5), over };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 2;
    st.vcc = vcc;
    st.span = S.floating(6) ? vcc : supplyV(S, 15, 6);
    if (vcc < 2) {
      const ch0 = st.ch;
      st.ch = null;
      return was || ch0 != null;
    }
    const L = (t) => inLevel(S, t, 7, vcc, 0) ?? 0;
    const ch = L(5) ? null : L(10) + 2 * L(9) + 4 * L(8);
    const changed = !was || ch !== st.ch;
    st.ch = ch;
    return changed;
  },
  warn: (c, st, r) =>
    st.span > 10.5
      ? `${c.label}: VCC − VEE = ${st.span.toFixed(1)} V — 74HC4051 en fazla 10 V ister.`
      : r?.over
        ? `${c.label}: analog sinyal VEE … VCC aralığının dışında — anahtar kutuplaması bozulur, sinyal kırpılır ve akım beslemeye kaçar.`
        : Math.abs(r?.I ?? 0) > 0.025
          ? `${c.label}: anahtardan ${(Math.abs(r.I) * 1000).toFixed(0)} mA geçiyor — kanal başına en fazla 25 mA.`
          : st.vcc >= 2 && st.floatIn
            ? `${c.label}: S0–S2 ya da E̅ boşta — seçim girişlerini bir seviyeye bağla (E̅ kullanılmıyorsa GND).`
            : null,
};

// ---------------------------------------------------------------- CD4066

// 1 A1, 2 A2, 3 B2, 4 B1, 5 CTRL B, 6 CTRL C, 7 VSS, 8 C1, 9 C2, 10 D2, 11 D1, 12 CTRL D, 13 CTRL A, 14 VDD
const P4066 = ['A1', 'A2', 'B2', 'B1', 'CTRL B', 'CTRL C', 'VSS', 'C1', 'C2', 'D2', 'D1', 'CTRL D', 'CTRL A', 'VDD'];
const SW4066 = [
  [0, 1, 12],
  [3, 2, 4],
  [7, 8, 5],
  [10, 9, 11],
]; // [uç1, uç2, kontrol]
/** CD4066B tipik açık direnci (TI): 5 V ≈ 470 Ω, 10 V ≈ 180 Ω, 15 V ≈ 125 Ω. */
const RON4066 = [[3, 1500], [5, 470], [10, 180], [15, 125], [18, 110]];
const CD4066 = {
  type: 'cd4066',
  name: 'Dörtlü analog anahtar (CD4066)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Dört bağımsız çift yönlü analog anahtar: CTRL HIGH iken iki uç birbirine ~470 Ω (5 V) … ~125 Ω (15 V) ile bağlanır, LOW iken açıktır. Ses ve analog sinyal yönlendirme, buton taklidi (başka cihazın tuşuna paralel). Sinyal VSS ile VDD arasında kalmalı. Pin 14 VDD (3 – 18 V), pin 7 VSS.',
  terminals: dip(P4066),
  defaults: () => ({}),
  initState: () => ({ on: [0, 0, 0, 0], vcc: 0 }),
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, SW4066.map((w) => w[2]));
    const n = e.nodes;
    ctx.g(n[13], n[6], 1 / 1e7);
    if (st.vcc < 3) return;
    const R = interp(RON4066, st.vcc);
    SW4066.forEach(([a, b], i) => {
      if (st.on[i]) ctx.g(n[a], n[b], 1 / R);
    });
  },
  report(c, st, S) {
    const R = interp(RON4066, st.vcc || 5);
    const Is = SW4066.map(([a, b], i) => (st.vcc >= 3 && st.on[i] ? (S.v(a) - S.v(b)) / R : 0));
    const hi = S.v(13) + 0.5;
    const lo = S.v(6) - 0.5;
    const over = SW4066.some(([a, b]) => [a, b].some((t) => !S.floating(t) && (S.v(t) > hi || S.v(t) < lo)));
    return { V: supplyV(S, 13, 6), I: snapI(Is[0]), P: Is.reduce((s, i) => s + i * i * R, 0), on: st.on.slice(), ron: R, Imax: Math.max(...Is.map(Math.abs)), over };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 13, 6);
    const was = st.vcc >= 3;
    st.vcc = vcc;
    if (vcc < 3) return was;
    const on = SW4066.map(([, , k]) => inLevel(S, k, 6, vcc, 0) ?? 0);
    if (sameOut(on, st.on) && was) return false;
    st.on = on;
    return true;
  },
  warn: (c, st, r) =>
    st.vcc > 18.5
      ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — CD4066 en fazla 18 V (mutlak 20 V).`
      : r?.over
        ? `${c.label}: anahtar ucundaki gerilim VSS … VDD dışında — iç diyotlar iletir, sinyal kırpılır.`
        : (r?.Imax ?? 0) > 0.01
          ? `${c.label}: anahtardan ${(r.Imax * 1000).toFixed(0)} mA geçiyor — CD4066 en fazla 10 mA.`
          : st.vcc >= 3 && st.floatIn
            ? `${c.label}: CTRL girişi boşta — kullanılmayan kontrol uçlarını VSS’ye bağla.`
            : null,
};

// ---------------------------------------------------------------- CD4511

// 1 B, 2 C, 3 LT̅, 4 BL̅, 5 LE, 6 D, 7 A, 8 VSS, 9 e, 10 d, 11 c, 12 b, 13 a, 14 g, 15 f, 16 VDD
const P4511 = ['B', 'C', 'LT̅', 'BL̅', 'LE', 'D', 'A', 'VSS', 'e', 'd', 'c', 'b', 'a', 'g', 'f', 'VDD'];
const SEG4511 = [12, 11, 10, 9, 8, 14, 13]; // a..g
// a b c d e f g — CD4511: 6 ve 9 kuyruksuz (6’da a, 9’da d yanmaz); 10–15 boş
const FONT4511 = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '0011111', '1110000', '1111111', '1110011'];
const VBE4511 = 0.6; // NPN emetör izleyici çıkış: HIGH ≈ VDD − 0,6 V − I·R
const ROH4511 = 50;
const ROL4511 = 600;
const CD4511 = {
  type: 'cd4511',
  name: 'BCD → 7 segment sürücü (CD4511)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'D C B A girişindeki 0–9 BCD sayısını ortak katotlu 7 segment göstergenin a…g segmentlerine çevirir; çıkışlar NPN emetör izleyicidir, segment başına 25 mA’e kadar akım verir (her segmente seri direnç). LT̅ LOW → tüm segmentler yanar (test), BL̅ LOW → söner, LE HIGH → son sayı tutulur. 10–15 boş gösterilir. Pin 16 VDD (3 – 18 V), pin 8 VSS.',
  terminals: dip(P4511),
  defaults: () => ({}),
  initState: () => ({ out: [0, 0, 0, 0, 0, 0, 0], latch: 0, vcc: 0 }),
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [0, 1, 2, 3, 4, 5, 6]);
    const n = e.nodes;
    ctx.g(n[15], n[7], 1 / 1e6);
    if (st.vcc < 3) return;
    SEG4511.forEach((t, i) => {
      if (st.out[i]) {
        const G = 1 / ROH4511;
        ctx.g(n[t], n[15], G);
        ctx.i(n[t], n[15], VBE4511 * G);
      } else ctx.g(n[t], n[7], 1 / ROL4511);
    });
  },
  report(c, st, S) {
    let I = 0;
    let Imax = 0;
    if (st.vcc >= 3) {
      SEG4511.forEach((t, i) => {
        const is = st.out[i] && !S.floating(t) ? Math.max(0, (S.v(15) - VBE4511 - S.v(t)) / ROH4511) : 0;
        I += is;
        Imax = Math.max(Imax, is);
      });
    }
    return { V: supplyV(S, 15, 7), I: snapI(I), P: 0, digit: st.shown ?? null, out: st.out.slice(), Imax };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 3;
    st.vcc = vcc;
    if (vcc < 3) return was;
    const L = (t, d) => (S.floating(t) ? d : inLevel(S, t, 7, vcc, d) ?? d);
    const lt = L(2, 1);
    const bl = L(3, 1);
    const le = L(4, 0);
    if (!le) st.latch = L(6, 0) | (L(0, 0) << 1) | (L(1, 0) << 2) | (L(5, 0) << 3);
    let out;
    if (!lt) out = [1, 1, 1, 1, 1, 1, 1];
    else if (!bl || st.latch > 9) out = [0, 0, 0, 0, 0, 0, 0];
    else out = [...FONT4511[st.latch]].map(Number);
    st.shown = !lt ? 8 : !bl || st.latch > 9 ? null : st.latch;
    if (sameOut(out, st.out) && was) return false;
    st.out = out;
    return true;
  },
  warn: (c, st, r) =>
    st.vcc > 18.5
      ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — CD4511 en fazla 18 V.`
      : (r?.Imax ?? 0) > 0.025
        ? `${c.label}: bir segmentten ${(r.Imax * 1000).toFixed(0)} mA çekiliyor — her segmente seri direnç kullan (segment başına ≤ 25 mA).`
        : st.vcc >= 3 && st.floatIn
          ? `${c.label}: boşta giriş var — LT̅ ve BL̅’yi VDD’ye, LE’yi VSS’ye bağla.`
          : null,
};

// ---------------------------------------------------------------- CD4040

// 1 Q12, 2 Q6, 3 Q5, 4 Q7, 5 Q4, 6 Q3, 7 Q2, 8 VSS, 9 Q1, 10 CLK, 11 RESET, 12 Q9, 13 Q8, 14 Q10, 15 Q11, 16 VDD
const P4040 = ['Q12', 'Q6', 'Q5', 'Q7', 'Q4', 'Q3', 'Q2', 'VSS', 'Q1', 'CLK', 'RESET', 'Q9', 'Q8', 'Q10', 'Q11', 'VDD'];
const Q4040 = [8, 6, 5, 4, 2, 1, 3, 12, 11, 13, 14, 0]; // Q1..Q12
const CD4040 = {
  type: 'cd4040',
  name: '12 kademeli ikili sayıcı (CD4040)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Her CLK düşen kenarında bir artan 12 bitlik ikili sayıcı: Q1 = giriş/2, Q2 = /4 … Q12 = /4096. RESET HIGH iken tüm çıkışlar 0 olur ve sayma durur. Frekans bölücü, uzun zamanlayıcı (555 ile), adres sayıcı. Pin 16 VDD (3 – 18 V), pin 8 VSS.',
  terminals: dip(P4040),
  defaults: () => ({}),
  initState: () => ({ n: 0, clk: 0, rst: 0, vcc: 0 }),
  edgeInputs: () => [9],
  onEdge(c, st, t, level) {
    if (t !== 9) return;
    if (!level && st.clk && !st.rst) st.n = (st.n + 1) & 0xfff;
    st.clk = level;
  },
  stamp(ctx, c, st, e) {
    markFloat(ctx, st, e, [9, 10]);
    const n = e.nodes;
    ctx.g(n[15], n[7], 1 / 1e7);
    if (st.vcc < 3) return;
    const R = cdR(st.vcc);
    Q4040.forEach((t, i) => stampOut(ctx, n[t], n[7], n[15], (st.n >> i) & 1, R));
  },
  report(c, st, S) {
    return { V: supplyV(S, 15, 7), I: 0, P: 0, count: st.n };
  },
  check(c, st, r, S) {
    const vcc = supplyV(S, 15, 7);
    const was = st.vcc >= 3;
    st.vcc = vcc;
    if (vcc < 3) return was;
    st.rst = S.floating(10) ? 0 : inLevel(S, 10, 7, vcc, st.rst) ?? 0;
    const clk = inLevel(S, 9, 7, vcc, st.clk) ?? 0;
    if (!clk && st.clk && !st.rst) st.n = (st.n + 1) & 0xfff;
    st.clk = clk;
    if (st.rst) st.n = 0;
    const changed = !was || st.shown !== st.n;
    st.shown = st.n;
    return changed;
  },
  warn: (c, st) =>
    st.vcc > 18.5
      ? `${c.label}: besleme ${st.vcc.toFixed(1)} V — CD4040 en fazla 18 V.`
      : st.vcc >= 3 && st.floatIn
        ? `${c.label}: CLK ya da RESET boşta — RESET kullanılmıyorsa VSS’ye bağla.`
        : null,
};

// ---------------------------------------------------------------- ULN2003A

// 1–7 giriş (1B…7B), 8 E (GND), 9 COM, 10 7C … 16 1C
const PULN = ['1B', '2B', '3B', '4B', '5B', '6B', '7B', 'E', 'COM', '7C', '6C', '5C', '4C', '3C', '2C', '1C'];
const ULN_CLAMP = diodeParams({ vf: 1.0, ifwd: 0.1, n: 2 });
const ULN_HFE = 1000;
/** Bir Darlington kanalı: elemana giren akımlar [B, E, C]. Giriş 2,7 kΩ + iki VBE (≈1,35 V); VCE(sat) ≈ 0,75 V + 1,15 Ω·I. */
function ulnCurrents(vb, ve, vc) {
  const vbe = vb - ve;
  const Iin = softmax(vbe - 1.35, 0, 0.03) / 2700 + 1e-7 * vbe;
  const vce = vc - ve;
  const sat = softmax(vce - 0.75, 0, 0.03) / 1.15;
  const Ic = Math.max(0, softmin(ULN_HFE * Iin, sat, 0.002)) + 1e-9 * vce;
  return [Iin, -Iin - Ic, Ic];
}
const ULN2003 = {
  type: 'uln2003',
  name: 'Darlington dizisi (ULN2003A)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Yedi açık kollektörlü Darlington anahtar: giriş HIGH (5 V/3,3 V mantık) olunca çıkış yükü GND’ye çeker, kanal başına 500 mA’e kadar. Yük (röle, step motor bobini, lamba) + besleme ile çıkış arasına bağlanır; COM ucunu yük beslemesine bağlarsan dahili diyotlar bobin geri tepmesini söndürür. Çıkış LOW iken ~0,9 – 1,2 V kalır. Pin 8 GND, pin 9 COM.',
  terminals: dip(PULN),
  nonlinear: true,
  defaults: () => ({}),
  pRated: () => 1.0,
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    for (let i = 0; i < 7; i++) {
      const b = n[i];
      const col = n[15 - i];
      if (col === FLOAT || (ctx.uses && ctx.uses(col) <= 1)) continue; // kullanılmayan kanal
      stampDiode(ctx, col, n[8], st, `d${i}`, ULN_CLAMP);
      if (b === FLOAT) {
        ctx.g(col, n[7], 1e-9);
        continue;
      }
      stampNumeric(ctx, [b, n[7], col], (v) => ulnCurrents(v[0], v[1], v[2]));
    }
  },
  report(c, st, S) {
    const Ic = [];
    let P = 0;
    for (let i = 0; i < 7; i++) {
      const col = 15 - i;
      if (S.floating(col) || S.floating(i)) {
        Ic.push(0);
        continue;
      }
      const [, , ic] = ulnCurrents(S.v(i), S.v(7), S.v(col));
      Ic.push(snapI(ic));
      P += ic * (S.v(col) - S.v(7));
    }
    return { V: 0, I: Ic[0], P: Math.max(0, P), Ic, Itot: Ic.reduce((a, b) => a + b, 0) };
  },
  warn: (c, st, r) => {
    const imax = Math.max(...(r?.Ic ?? [0]));
    if (imax > 0.5) return `${c.label}: kanal akımı ${(imax * 1000).toFixed(0)} mA — ULN2003A kanal başına en fazla 500 mA.`;
    if ((r?.P ?? 0) > 1.0) return `${c.label}: ${r.P.toFixed(2)} W ısı — DIP-16 kılıf ~1 W’ı geçmemeli (aynı anda açık kanal sayısını ya da akımı azalt).`;
    return null;
  },
};

// ---------------------------------------------------------------- NE556 (iki NE555)

const NE555 = byType(ICS, 'ne555');
// 1 DIS1, 2 THR1, 3 CV1, 4 RESET1, 5 OUT1, 6 TRIG1, 7 GND, 8 TRIG2, 9 OUT2, 10 RESET2, 11 CV2, 12 THR2, 13 DIS2, 14 VCC
const P556 = ['DIS1', 'THR1', 'CV1', 'RESET1', 'OUT1', 'TRIG1', 'GND', 'TRIG2', 'OUT2', 'RESET2', 'CV2', 'THR2', 'DIS2', 'VCC'];
// 555 terminal sırası: GND, TRIG, OUT, RESET, CTRL, THR, DIS, VCC → 556 indeksleri
const MAP556 = [
  [6, 5, 4, 3, 2, 1, 0, 13],
  [6, 7, 8, 9, 10, 11, 12, 13],
];
const half = (S, k) => ({ ...S, v: (t) => S.v(MAP556[k][t]), floating: (t) => S.floating(MAP556[k][t]), int: (j) => S.int(j + k) });
const NE556 = {
  type: 'ne556',
  name: 'Çift 555 zamanlayıcı (NE556)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Tek kılıfta iki bağımsız 555: yalnız VCC (pin 14) ve GND (pin 7) ortaktır. Her yarı astable ya da monostable kurulur (f ≈ 1,44 / ((R1 + 2·R2)·C)); biri diğerini tetikleyerek gecikmeli darbe, siren, iki tonlu ses yapılır. Besleme 4,5 – 16 V.',
  terminals: dip(P556),
  defaults: () => ({}),
  initState: () => ({ a: NE555.initState(), b: NE555.initState() }),
  internalNodes: () => 2,
  stamp(ctx, c, st, e) {
    for (let k = 0; k < 2; k++) NE555.stamp(ctx, c, k ? st.b : st.a, { nodes: MAP556[k].map((t) => e.nodes[t]), internal: [e.internal[k]] });
  },
  report(c, st, S) {
    const ra = NE555.report(c, st.a, half(S, 0));
    const rb = NE555.report(c, st.b, half(S, 1));
    return { V: ra.V, V2: rb.V, I: 0, P: 0, q: ra.q, q2: rb.q, vcc: ra.vcc, upper: ra.upper, lower: ra.lower, upper2: rb.upper, lower2: rb.lower };
  },
  check(c, st, r, S) {
    const a = NE555.check(c, st.a, { vcc: r.vcc, upper: r.upper, lower: r.lower }, half(S, 0));
    const b = NE555.check(c, st.b, { vcc: r.vcc, upper: r.upper2, lower: r.lower2 }, half(S, 1));
    return a || b;
  },
  warn: (c, st, r) => (r?.vcc > 16.5 ? `${c.label}: besleme ${r.vcc.toFixed(1)} V — NE556 en fazla 16 V.` : null),
};

// ---------------------------------------------------------------- LM7905 (negatif regülatör)

const VNEG = 5;
const DROP_NEG = 1.1;
/** Pozitif eşdeğer: elemana giren akımlar [GİRİŞ, GND, ÇIKIŞ] (gerilimler işaretçe ters çevrilmiş). */
function posReg(vin, vg, vout) {
  const avail = vin - vg - DROP_NEG;
  const target = vg + Math.max(0, softmin(VNEG, softmax(avail, 0)));
  const Iout = (vout - target) / 0.05;
  const q = vin - vg > 0 ? 0.003 * Math.tanh((vin - vg) / 0.5) : 0;
  return [Math.max(0, -Iout) + q, -Math.max(0, Iout) - q, Iout];
}
/** LM7905 terminalleri GND, GİRİŞ, ÇIKIŞ — elemana giren akımlar. */
function negReg(vg, vin, vout) {
  const [iin, ig, io] = posReg(-vin, -vg, -vout);
  return [-ig, -iin, -io];
}
const LM7905 = {
  type: 'lm7905',
  name: '−5 V regülatör (LM7905)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Sabit −5 V negatif regülatör, 1,5 A. Girişe GND’ye göre en az −7 V (en çok −35 V) uygulanır. Dikkat: bacak sırası 7805’ten farklıdır — önden GND – GİRİŞ – ÇIKIŞ ve metal sekme GİRİŞ’e bağlıdır. Op-amp ve ses devrelerinde ±5 V simetrik besleme kurmak için 7805 ile birlikte kullanılır.',
  terminals: [
    { x: -0.5, z: 0, name: 'GND' },
    { x: 0, z: 0, name: 'GİRİŞ' },
    { x: 0.5, z: 0, name: 'ÇIKIŞ' },
  ],
  nonlinear: true,
  defaults: () => ({}),
  pRated: () => 1.5,
  stamp(ctx, c, st, e) {
    const [g, vin, vout] = e.nodes;
    if (vin === FLOAT || vout === FLOAT) return;
    stampNumeric(ctx, [g, vin, vout], (v) => negReg(v[0], v[1], v[2]));
  },
  report(c, st, S) {
    const vin = S.v(1) - S.v(0);
    const vo = S.v(2) - S.v(0);
    const I = snapI(negReg(S.v(0), S.v(1), S.v(2))[2]);
    return { V: vo, I, P: Math.max(0, (vo - vin) * I), vin };
  },
  warn: (c, st, r) =>
    r.vin > 0.5
      ? `${c.label}: girişe pozitif gerilim (${r.vin.toFixed(1)} V) uygulanmış — LM7905 negatif giriş ister (GİRİŞ, GND’ye göre −7 … −35 V).`
      : r.P > 1.5
        ? `${c.label} çok ısınıyor (${r.P.toFixed(1)} W) — soğutucu gerekir ya da giriş gerilimini küçült.`
        : r.vin < -35.5
          ? `${c.label}: giriş ${r.vin.toFixed(1)} V — en fazla −35 V.`
          : r.vin < -0.5 && r.vin > -(VNEG + DROP_NEG) + 0.05
            ? `${c.label}: giriş (${r.vin.toFixed(1)} V) regülasyon için yetersiz — en az −${(VNEG + DROP_NEG).toFixed(1)} V (önerilen −7 V).`
            : null,
};

// ---------------------------------------------------------------- ICL7660 / MAX1044

// 1 BOOST/NC, 2 CAP+, 3 GND, 4 CAP−, 5 VOUT, 6 LV, 7 OSC, 8 V+
const P7660 = ['NC', 'CAP+', 'GND', 'CAP−', 'VOUT', 'LV', 'OSC', 'V+'];
const ROUT7660 = 55;
/** Çıkış direnci besleme düştükçe artar (5 V ≈ 55 Ω). */
const rout7660 = (vs) => Math.min(400, ROUT7660 * Math.max(1, 5 / Math.max(vs, 0.5)));
/** Elemana giren akımlar [V+, GND, VOUT]. */
function pump(vp, vg, vo, ok) {
  const vs = vp - vg;
  const f = ok ? 0.5 * (1 + Math.tanh((vs - 1.5) / 0.1)) : 0;
  const target = vg - f * Math.max(vs, 0);
  const Io = f > 1e-6 ? ((vo - target) * f) / rout7660(vs) + 1e-9 * (vo - vg) : 1e-9 * (vo - vg);
  const iq = vs > 0 ? 80e-6 * Math.tanh(vs) : 0;
  const ip = Io * f;
  return [ip + iq, -Io - ip - iq, Io];
}
/** Pompa kondansatörü bağlı mı: CAP+ ve CAP− başka bir şeye bağlı ve birbirine kısa devre değil. */
const linked = (ctx, k) => k !== FLOAT && (!ctx.uses || ctx.uses(k) > 1);
const pumpOk = (ctx, n) => linked(ctx, n[1]) && linked(ctx, n[3]) && n[1] !== n[3];
const ICL7660 = {
  type: 'icl7660',
  name: 'Gerilim çevirici (ICL7660 / MAX1044)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Yük pompalı gerilim çevirici: V+ (1,5 – 10 V) beslemesinden −V+ üretir. CAP+ ile CAP− arasına 10 µF pompa, VOUT ile GND arasına 10 µF depo kondansatörü gerekir (elektrolitikte + uçlar CAP+ ve GND’ye). Çıkış direnci ≈ 55 Ω: yük akımı arttıkça çıkış sıfıra yaklaşır, ~20 mA’e kadar uygundur. V+ < 3,5 V ise LV ucu GND’ye bağlanır.',
  terminals: dip(P7660),
  nonlinear: true,
  defaults: () => ({}),
  initState: () => ({ pump: false, lvFloat: true }),
  stamp(ctx, c, st, e) {
    const n = e.nodes;
    if (n[7] === FLOAT || n[2] === FLOAT) return;
    const ok = pumpOk(ctx, n);
    st.pump = ok;
    st.lvFloat = !linked(ctx, n[5]);
    // pompa kondansatörü ortalamada V+ ’ya dolar: CAP+ ≈ V+, CAP− ≈ GND (1 MΩ’luk ortalama bağlantı)
    if (ok) {
      ctx.g(n[1], n[7], 1e-6);
      ctx.g(n[3], n[2], 1e-6);
    }
    if (n[4] === FLOAT) return;
    stampNumeric(ctx, [n[7], n[2], n[4]], (v) => pump(v[0], v[1], v[2], ok));
  },
  report(c, st, S) {
    const ok = st.pump ?? false;
    const vs = S.v(7) - S.v(2);
    const vo = S.v(4) - S.v(2);
    const I = S.floating(4) || S.floating(7) ? 0 : snapI(pump(S.v(7), S.v(2), S.v(4), ok)[2]);
    return { V: vo, I, P: Math.max(0, I * I * rout7660(vs)), vs, pump: ok, lvFloat: st.lvFloat ?? true };
  },
  warn: (c, st, r) =>
    r.vs > 10.5
      ? `${c.label}: besleme ${r.vs.toFixed(1)} V — ICL7660 en fazla 10,5 V (MAX1044 11 V).`
      : r.vs > 1.5 && !r.pump
        ? `${c.label}: CAP+ ile CAP− arasına pompa kondansatörü (10 µF) bağlı değil — çıkış üretilmez.`
        : r.I > 0.045
          ? `${c.label}: çıkıştan ${(r.I * 1000).toFixed(0)} mA çekiliyor — çıkış çok düşer, en fazla ~20 mA önerilir.`
          : r.vs > 1.5 && r.vs < 3.5 && r.lvFloat
            ? `${c.label}: V+ ${r.vs.toFixed(1)} V — 3,5 V altında LV ucunu GND’ye bağla.`
            : null,
};

// ---------------------------------------------------------------- MOC3021 (opto-triyak)

const MOC_LED = diodeParams({ vf: 1.15, ifwd: 0.01, n: 1.8 });
const MOC_TM = diodeParams({ vf: 1.8, ifwd: 0.1, n: 2.5 });
const MOC_IFT = 0.015; // tetikleme için gereken LED akımı (garanti edilen en büyük değer)
const MOC_IH = 100e-6; // tutma akımı
const MOC3021 = {
  type: 'moc3021',
  name: 'Opto-triyak (MOC3021)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Işıkla yalıtılmış triyak sürücü (rastgele faz, sıfır geçiş algılamasız): LED’den ≥15 mA geçince çıkış triyakı iki yönde iletir ve akım tutma değerinin (~100 µA) altına inene kadar iletimde kalır. Güç triyakının (BT136) kapısını 220 V şebekeden yalıtarak sürer; dimmer ve katı hal rölesi. Çıkış en fazla 100 mA, 400 V. Pin 1 anot, 2 katot, 4 ve 6 triyak uçları.',
  terminals: dip(['Anot', 'Katot', 'NC', 'MT1', 'SUB', 'MT2']),
  nonlinear: true,
  defaults: () => ({}),
  initState: () => ({ on: false }),
  stamp(ctx, c, st, e) {
    const [a, k, , m1, , m2] = e.nodes;
    stampDiode(ctx, a, k, st, 'vd', MOC_LED);
    if (m1 === FLOAT || m2 === FLOAT) return;
    if (st.on) {
      stampDiode(ctx, m2, m1, st, 'vf', MOC_TM);
      stampDiode(ctx, m1, m2, st, 'vr', MOC_TM);
    } else ctx.g(m1, m2, 1e-9);
  },
  report(c, st, S) {
    const If = S.floating(0) || S.floating(1) ? 0 : diodeIV(S.v(0) - S.v(1), MOC_LED).I;
    const V = S.v(5) - S.v(3);
    const I = st.on ? diodeIV(V, MOC_TM).I - diodeIV(-V, MOC_TM).I : V * 1e-9;
    return { V, I: snapI(I), P: Math.abs(V * I), If: snapI(If), on: st.on };
  },
  check(c, st, r, S, env) {
    if (!st.on && r.If >= MOC_IFT && Math.abs(r.V) > 1) {
      st.on = true;
      // ilk tetiklemede bir kez (AC'de her yarım periyotta tekrarlanmasın)
      if (!st.told) env?.events?.push(`${c.label} tetiklendi (LED ${(r.If * 1000).toFixed(1)} mA).`);
      st.told = true;
      return true;
    }
    if (st.on && Math.abs(r.I) < MOC_IH && r.If < MOC_IFT) {
      st.on = false;
      return true;
    }
    return false;
  },
  warn: (c, st, r) =>
    r.If > 0.06
      ? `${c.label}: LED akımı ${(r.If * 1000).toFixed(0)} mA — en fazla 60 mA (seri direnci büyüt).`
      : Math.abs(r.I) > 0.1
        ? `${c.label}: çıkış akımı ${(Math.abs(r.I) * 1000).toFixed(0)} mA — MOC3021 en fazla 100 mA; yükü doğrudan değil güç triyakı üzerinden sür.`
        : Math.abs(r.V) > 400
          ? `${c.label}: çıkış uçlarında ${Math.abs(r.V).toFixed(0)} V — en fazla 400 V (VDRM).`
          : r.If > 0.003 && r.If < MOC_IFT && !r.on
            ? `${c.label}: LED akımı ${(r.If * 1000).toFixed(1)} mA — tetikleme için en az 15 mA gerekir.`
            : null,
};

// ---------------------------------------------------------------- TL074 (iki TL072 yarısı)

const TL072 = byType(R3, 'tl072');
// 1 OUT1, 2 IN1−, 3 IN1+, 4 VCC+, 5 IN2+, 6 IN2−, 7 OUT2, 8 OUT3, 9 IN3−, 10 IN3+, 11 VCC−, 12 IN4+, 13 IN4−, 14 OUT4
const P074 = ['OUT1', 'IN1−', 'IN1+', 'VCC+', 'IN2+', 'IN2−', 'OUT2', 'OUT3', 'IN3−', 'IN3+', 'VCC−', 'IN4+', 'IN4−', 'OUT4'];
// TL072 sırası: OUT1, IN1−, IN1+, GND(V−), IN2+, IN2−, OUT2, VCC(V+)
const MAP074 = [
  [0, 1, 2, 10, 4, 5, 6, 3],
  [7, 8, 9, 10, 11, 12, 13, 3],
];
const sub074 = (S, k) => ({ ...S, v: (t) => S.v(MAP074[k][t]), floating: (t) => S.floating(MAP074[k][t]) });
const TL074 = {
  type: 'tl074',
  name: 'JFET op-amp (TL074, dörtlü)',
  prefix: 'U',
  category: 'Entegre',
  desc: 'Dört düşük gürültülü JFET girişli op-amp (TL072’nin dörtlüsü): giriş akımı ~30 pA, 3 MHz, 13 V/µs. Simetrik besleme (±5 … ±18 V); çıkış raylara ~1,5 V yaklaşır, girişler negatif raya yaklaşmamalı. Aktif filtre, ses mikseri, ekolayzer. Pin 4 VCC+, pin 11 VCC− — LM324 ile aynı bacak dizilimi.',
  terminals: dip(P074),
  nonlinear: true,
  defaults: () => ({}),
  initState: () => ({ a: {}, b: {} }),
  stamp(ctx, c, st, e) {
    for (let k = 0; k < 2; k++) TL072.stamp(ctx, c, k ? st.b : st.a, { nodes: MAP074[k].map((t) => e.nodes[t]) });
  },
  report(c, st, S) {
    const ra = TL072.report(c, st.a, sub074(S, 0));
    const rb = TL072.report(c, st.b, sub074(S, 1));
    return { V: ra.V, I: ra.I, P: 0, vs: ra.vs, V2: ra.V2, V3: rb.V, V4: rb.V2 };
  },
  warn: (c, st, r) => (r.vs > 36.5 ? `${c.label}: besleme ${r.vs.toFixed(1)} V — TL074 en fazla 36 V (±18 V).` : null),
};

export const PARTS = [HC138, HC165, HC4051, CD4066, CD4511, CD4040, ULN2003, NE556, LM7905, ICL7660, MOC3021, TL074];

// ---------------------------------------------------------------- temel bilgi kartları

const S = (specs, pins, principle, usage, cautions) => ({ specs, pins, principle, usage, cautions });
const HC_CAUT = ['Kullanılmayan girişleri GND ya da VCC’ye bağla.', 'VCC–GND arasına 100 nF dekuplaj kondansatörü.'];
const CD_CAUT = ['CMOS: statik elektriğe duyarlı, bacaklara dokunmadan tak.', 'Boşta giriş bırakma; VDD–VSS arasına 100 nF.'];

export const SHEETS = {
  hc138: S(
    [['Besleme (VCC)', '2 – 6 V'], ['İşlev', '3 → 8 kod çözücü / veri dağıtıcı'], ['Çıkışlar', 'Y0…Y7, aktif düşük, ±25 mA (en çok)'], ['Etkinleştirme', 'G1 = H, G2A̅ = G2B̅ = L'], ['Gecikme (4,5 V)', '~12 – 18 ns'], ['Kılıf', 'DIP-16']],
    { A: 'Adres biti 0 (pin 1)', B: 'Adres biti 1 (pin 2)', C: 'Adres biti 2 (pin 3)', 'G2A̅': 'Etkinleştirme, aktif düşük (pin 4)', 'G2B̅': 'Etkinleştirme, aktif düşük (pin 5)', G1: 'Etkinleştirme, aktif yüksek (pin 6)', Y0: 'Çıkış 0, seçilince LOW (pin 15)', Y1: 'Çıkış 1 (pin 14)', Y2: 'Çıkış 2 (pin 13)', Y3: 'Çıkış 3 (pin 12)', Y4: 'Çıkış 4 (pin 11)', Y5: 'Çıkış 5 (pin 10)', Y6: 'Çıkış 6 (pin 9)', Y7: 'Çıkış 7 (pin 7)', GND: 'Toprak (pin 8)', VCC: 'Besleme (pin 16)' },
    'C·4 + B·2 + A sayısının gösterdiği tek çıkış LOW olur, diğer yedisi HIGH kalır. Üç etkinleştirme girişinden biri uygun değilse tüm çıkışlar HIGH’tır; bu girişlerle iki 74HC138 tek 4→16 çözücüye genişletilir.',
    ['3 pinle 8 cihazdan birini seçme (SPI CS, LED, röle)', 'Bellek/adres çözme', 'Çoğullanmış gösterge hane seçimi'],
    [...HC_CAUT, 'Çıkışlar aktif düşüktür: LED’i VCC → direnç → LED → Yn yönünde bağla.'],
  ),
  hc165: S(
    [['Besleme (VCC)', '2 – 6 V'], ['İşlev', '8 bit paralel giriş / seri çıkış'], ['Saat', 'yükselen kenar, ~25 MHz (4,5 V)'], ['Yükleme', 'SH/LD̅ = L (asenkron)'], ['Çıkış', 'QH ve tümleyeni QH̅, ±25 mA'], ['Kılıf', 'DIP-16']],
    { 'SH/LD̅': 'LOW: paralel yükle · HIGH: kaydır (pin 1)', CLK: 'Kaydırma saati, yükselen kenar (pin 2)', A: 'Paralel giriş A (pin 11)', B: 'Paralel giriş B (pin 12)', C: 'Paralel giriş C (pin 13)', D: 'Paralel giriş D (pin 14)', E: 'Paralel giriş E (pin 3)', F: 'Paralel giriş F (pin 4)', G: 'Paralel giriş G (pin 5)', H: 'Paralel giriş H — QH’de ilk görünen bit (pin 6)', 'QH̅': 'Seri çıkışın tersi (pin 7)', QH: 'Seri çıkış → MCU veri girişi / sonraki SER (pin 9)', SER: 'Seri giriş (zincirleme), A’ya kayar (pin 10)', 'CLK INH': 'Saat engelle, HIGH’ta kaydırma durur (pin 15)', GND: 'Toprak (pin 8)', VCC: 'Besleme (pin 16)' },
    'SH/LD̅ LOW iken A…H girişleri iç flip-floplara yüklenir. HIGH’a çekilince her saat kenarında bitler bir basamak QH yönüne kayar; QH’de sırasıyla H, G, … A okunur, boşalan basamaklara SER girer.',
    ['3 pinle 8 (zincirle 16, 24…) buton/anahtar okuma', 'Arduino shiftIn()', 'DIP anahtar ile adres/ayar okuma'],
    [...HC_CAUT, 'Anahtar girişlerine 10 kΩ pull-down (ya da pull-up) koy; boşta giriş rastgele okunur.', 'shiftIn() öncesi saat HIGH’ta bekletilmeli; yoksa ilk bit (H) kaybolur.'],
  ),
  hc4051: S(
    [['Besleme (VCC − GND)', '2 – 6 V'], ['VCC − VEE', '2 – 10 V'], ['Kanal', '8 → 1, çift yönlü analog'], ['Açık direnç (4,5 V)', '≈ 100 Ω (±4,5 V’ta ≈ 70 Ω)'], ['Kanal akımı', '±25 mA (en çok)'], ['Kılıf', 'DIP-16']],
    { Y0: 'Kanal 0 (pin 13)', Y1: 'Kanal 1 (pin 14)', Y2: 'Kanal 2 (pin 15)', Y3: 'Kanal 3 (pin 12)', Y4: 'Kanal 4 (pin 1)', Y5: 'Kanal 5 (pin 5)', Y6: 'Kanal 6 (pin 2)', Y7: 'Kanal 7 (pin 4)', Z: 'Ortak giriş/çıkış → ADC (pin 3)', 'E̅': 'Etkinleştirme, aktif düşük (pin 6)', VEE: 'Analog negatif besleme; tek beslemede GND (pin 7)', GND: 'Mantık toprağı (pin 8)', S2: 'Seçim biti 2 (pin 9)', S1: 'Seçim biti 1 (pin 10)', S0: 'Seçim biti 0 (pin 11)', VCC: 'Besleme (pin 16)' },
    'Her kanal bir CMOS iletim kapısıdır (paralel N ve P MOSFET). S2·4 + S1·2 + S0 sayısının gösterdiği kapı iletir ve o Yn ucunu Z’ye düşük dirençle bağlar; diğerleri yüksek empedanstadır. Sinyal her iki yönde geçer.',
    ['Tek analog pinle 8 sensör/potansiyometre okuma', 'Ses kaynağı seçici', 'Analog sinyal dağıtma (demux)'],
    ['Sinyal VEE … VCC dışına çıkmamalı.', 'Ron seri direnç gibi davranır: düşük empedanslı yüklerde gerilim böler.', ...HC_CAUT],
  ),
  cd4066: S(
    [['Besleme (VDD)', '3 – 18 V'], ['İşlev', '4 × SPST çift yönlü analog anahtar'], ['Açık direnç', '≈ 470 Ω (5 V) · 180 Ω (10 V) · 125 Ω (15 V)'], ['Kapalı kaçak', '±0,1 nA (tipik)'], ['Anahtar akımı', '≤ 10 mA'], ['Kılıf', 'DIP-14']],
    { A1: 'Anahtar A ucu (pin 1)', A2: 'Anahtar A ucu (pin 2)', B2: 'Anahtar B ucu (pin 3)', B1: 'Anahtar B ucu (pin 4)', 'CTRL B': 'Anahtar B kontrol, HIGH = kapalı (pin 5)', 'CTRL C': 'Anahtar C kontrol (pin 6)', VSS: 'Toprak / negatif besleme (pin 7)', C1: 'Anahtar C ucu (pin 8)', C2: 'Anahtar C ucu (pin 9)', D2: 'Anahtar D ucu (pin 10)', D1: 'Anahtar D ucu (pin 11)', 'CTRL D': 'Anahtar D kontrol (pin 12)', 'CTRL A': 'Anahtar A kontrol (pin 13)', VDD: 'Besleme (pin 14)' },
    'Her anahtar bir CMOS iletim kapısıdır: kontrol HIGH iken N ve P kanallı MOSFET birlikte iletir, iki uç arasında sinyal her iki yönde geçer. Açık direnç VDD arttıkça azalır.',
    ['Analog/ses sinyali yönlendirme', 'Başka bir cihazın düğmesine paralel “elektronik buton”', 'Örnekle-tut, programlanabilir kazanç'],
    ['Sinyal VSS … VDD arasında kalmalı.', 'Kullanılmayan CTRL uçlarını VSS’ye bağla.', ...CD_CAUT],
  ),
  cd4511: S(
    [['Besleme (VDD)', '3 – 18 V'], ['İşlev', 'BCD → 7 segment kod çözücü, mandal, sürücü'], ['Çıkış', 'NPN emetör izleyici, ≤ 25 mA/segment'], ['Gösterge', 'Ortak katot'], ['Geçersiz kod (10–15)', 'Boş'], ['Kılıf', 'DIP-16']],
    { A: 'BCD bit 0 (pin 7)', B: 'BCD bit 1 (pin 1)', C: 'BCD bit 2 (pin 2)', D: 'BCD bit 3 (pin 6)', 'LT̅': 'Lamba testi, LOW → hepsi yanar (pin 3)', 'BL̅': 'Karartma, LOW → hepsi söner (pin 4)', LE: 'Mandal, HIGH → son sayıyı tut (pin 5)', VSS: 'Toprak (pin 8)', a: 'Segment a (pin 13)', b: 'Segment b (pin 12)', c: 'Segment c (pin 11)', d: 'Segment d (pin 10)', e: 'Segment e (pin 9)', f: 'Segment f (pin 15)', g: 'Segment g (pin 14)', VDD: 'Besleme (pin 16)' },
    'Dört bitlik BCD girişi bir mandaldan geçer, kod çözücü hangi segmentlerin yanacağını belirler ve her segment bir NPN emetör izleyiciyle VDD’den akım kaynaklar. 6 ve 9 kuyruksuz gösterilir.',
    ['Sayıcı (CD4510/CD4518) çıkışını göstermek', 'Arduino’dan 4 pinle tek hane', 'Zar, skor tabelası'],
    ['Her segmente seri direnç (ör. 5 V’ta 330 Ω).', 'Ortak anotlu göstergeyle çalışmaz.', 'LT̅ ve BL̅’yi VDD’ye, LE’yi VSS’ye bağlamayı unutma.', ...CD_CAUT],
  ),
  cd4040: S(
    [['Besleme (VDD)', '3 – 18 V'], ['İşlev', '12 kademeli ikili sayıcı (÷2 … ÷4096)'], ['Saat', 'düşen kenar; ~3,5 MHz (5 V) · 8 MHz (10 V)'], ['RESET', 'aktif yüksek, asenkron'], ['Çıkış akımı (5 V)', '~0,5 – 1 mA'], ['Kılıf', 'DIP-16']],
    { Q1: 'Çıkış ÷2 (pin 9)', Q2: 'Çıkış ÷4 (pin 7)', Q3: 'Çıkış ÷8 (pin 6)', Q4: 'Çıkış ÷16 (pin 5)', Q5: 'Çıkış ÷32 (pin 3)', Q6: 'Çıkış ÷64 (pin 2)', Q7: 'Çıkış ÷128 (pin 4)', Q8: 'Çıkış ÷256 (pin 13)', Q9: 'Çıkış ÷512 (pin 12)', Q10: 'Çıkış ÷1024 (pin 14)', Q11: 'Çıkış ÷2048 (pin 15)', Q12: 'Çıkış ÷4096 (pin 1)', CLK: 'Saat girişi, düşen kenar (pin 10)', RESET: 'Sıfırla, HIGH (pin 11)', VSS: 'Toprak (pin 8)', VDD: 'Besleme (pin 16)' },
    'Zincirlenmiş 12 T flip-flop: her basamak bir öncekinin düşen kenarında durum değiştirir, böylece Qn çıkışı giriş frekansını 2ⁿ’e böler. Saat girişi Schmitt tetiklidir.',
    ['Frekans bölücü (32 768 Hz → 8 Hz)', '555 ile dakikalar/saatler süren zamanlayıcı', 'EPROM adres sayıcı'],
    ['Çıkışlar zayıftır: LED’e ≥ 1 kΩ ya da transistör.', 'RESET boşta bırakılmamalı (kullanılmıyorsa VSS).', ...CD_CAUT],
  ),
  uln2003: S(
    [['Kanal', '7 Darlington, açık kollektör'], ['Çıkış akımı', '500 mA/kanal (tepe)'], ['Çıkış gerilimi', '≤ 50 V'], ['Giriş', '5 V TTL/CMOS uyumlu (seri 2,7 kΩ dahili)'], ['VCE(sat)', '≈ 0,9 V (100 mA) · 1,2 V (350 mA)'], ['Kılıf', 'DIP-16']],
    { '1B': 'Giriş 1 → çıkış 1C (pin 1)', '2B': 'Giriş 2 (pin 2)', '3B': 'Giriş 3 (pin 3)', '4B': 'Giriş 4 (pin 4)', '5B': 'Giriş 5 (pin 5)', '6B': 'Giriş 6 (pin 6)', '7B': 'Giriş 7 (pin 7)', E: 'Ortak emetör = GND (pin 8)', COM: 'Koruma diyotlarının ortak katodu → yük beslemesi (pin 9)', '7C': 'Çıkış 7 (pin 10)', '6C': 'Çıkış 6 (pin 11)', '5C': 'Çıkış 5 (pin 12)', '4C': 'Çıkış 4 (pin 13)', '3C': 'Çıkış 3 (pin 14)', '2C': 'Çıkış 2 (pin 15)', '1C': 'Çıkış 1 (pin 16)' },
    'Her kanal iki transistörlü bir Darlington çiftidir: girişteki 2,7 kΩ direnç taban akımını sınırlar, çıkış yükü GND’ye çeker (yalnız akım yutar). Her çıkıştan COM’a bir diyot vardır; COM yük beslemesine bağlanınca bobinlerin ters EMK’si bu diyotla söner.',
    ['Step motor (28BYJ-48) sürme', 'Röle, solenoid, lamba ve LED şeridi anahtarlama', 'Mikrodenetleyici pininden yüksek akım/yüksek gerilim'],
    ['Yükü besleme ile çıkış arasına bağla; çıkış akım kaynaklamaz.', 'Endüktif yükte COM’u yük beslemesine bağla.', 'Toplam güç ~1 W’ı aşmasın: aynı anda açık kanal × akım × VCE(sat).'],
  ),
  ne556: S(
    [['Besleme', '4,5 – 16 V'], ['İçerik', '2 × 555 (yalnız VCC/GND ortak)'], ['Çıkış akımı', '±200 mA (her çıkış)'], ['Besleme akımı (5 V)', '~6 mA (iki zamanlayıcı)'], ['Eşikler', '⅔ VCC ve ⅓ VCC'], ['Kılıf', 'DIP-14']],
    { DIS1: 'Deşarj 1 (pin 1)', THR1: 'Eşik 1 (pin 2)', CV1: 'Kontrol gerilimi 1 (pin 3)', RESET1: 'Sıfırla 1, aktif düşük (pin 4)', OUT1: 'Çıkış 1 (pin 5)', TRIG1: 'Tetik 1 (pin 6)', GND: 'Ortak toprak (pin 7)', TRIG2: 'Tetik 2 (pin 8)', OUT2: 'Çıkış 2 (pin 9)', RESET2: 'Sıfırla 2 (pin 10)', CV2: 'Kontrol gerilimi 2 (pin 11)', THR2: 'Eşik 2 (pin 12)', DIS2: 'Deşarj 2 (pin 13)', VCC: 'Ortak besleme (pin 14)' },
    'İki özdeş 555 zamanlayıcı: her birinde iki karşılaştırıcı (⅔ VCC eşik, ⅓ VCC tetik), bir SR flip-flop, deşarj transistörü ve çıkış katı vardır. Bacak dizilimi iki 555’i 14 pine yerleştirir.',
    ['İki bağımsız astable/monostable', 'Gecikmeli tetik (1. yarı 2. yarıyı başlatır)', 'İki tonlu siren, PWM üreteci'],
    ['Pin dizilimi 555 ile aynı değildir — her yarının numaralarını tablodan kontrol et.', 'Kullanılmayan RESET uçlarını VCC’ye bağla.', 'CV uçlarına 10 nF koy; VCC–GND arasına 100 nF + 10 µF.'],
  ),
  lm7905: S(
    [['Çıkış', '−5 V ±%4'], ['Giriş', '−7 … −35 V'], ['Akım', '1,5 A (soğutuculu)'], ['Düşüm gerilimi', '~1,1 V (1 A)'], ['Kılıf', 'TO-220'], ['Pin sırası (önden)', 'GND – GİRİŞ – ÇIKIŞ']],
    { GND: 'Ortak toprak (pin 1)', GİRİŞ: 'Negatif regülesiz giriş, sekmeye bağlı (pin 2)', ÇIKIŞ: '−5 V regüleli çıkış (pin 3)' },
    'Negatif doğrusal regülatör: GND’ye göre çıkışı −5 V’ta tutar, fazla gerilimi seri transistörde ısıya çevirir. 7805’in ayna görüntüsüdür.',
    ['±5 V simetrik besleme (7805 ile)', 'Op-amp ve ADC negatif beslemesi', 'Ses devreleri'],
    ['Bacak sırası 7805’ten farklı: GND – GİRİŞ – ÇIKIŞ.', 'Sekme GİRİŞ’e bağlıdır; ortak soğutucuda 7805 ile yalıtkan pul kullan.', 'Girişe 2,2 µF, çıkışa 1 µF (tantal) kondansatör.'],
  ),
  icl7660: S(
    [['Besleme (V+)', '1,5 – 10 V (MAX1044: 1,5 – 10 V)'], ['Çıkış', '≈ −V+'], ['Çıkış direnci', '≈ 55 Ω (5 V)'], ['Osilatör', '~10 kHz (ICL7660)'], ['Verim', '~%98 (hafif yük)'], ['Kılıf', 'DIP-8']],
    { NC: 'Bağlantısız (MAX1044’te BOOST) (pin 1)', 'CAP+': 'Pompa kondansatörü + ucu (pin 2)', GND: 'Toprak (pin 3)', 'CAP−': 'Pompa kondansatörü − ucu (pin 4)', VOUT: 'Negatif çıkış; 10 µF depo kondansatörü (pin 5)', LV: 'Düşük gerilim; V+ < 3,5 V ise GND (pin 6)', OSC: 'Osilatör; boş bırak ya da kondansatörle yavaşlat (pin 7)', 'V+': 'Pozitif besleme (pin 8)' },
    'İç anahtarlar pompa kondansatörünü önce V+ ile GND arasında doldurur, sonra artı ucunu GND’ye bağlayıp eksi ucunu çıkışa aktarır. Böylece depo kondansatörü −V+ ’ya dolar; çıkış bir kaynak gibi değil, ≈ 55 Ω iç dirençli bir gerilim olarak davranır.',
    ['Op-amp için tek pilden negatif besleme', 'LCD kontrast ve RS-232 negatif gerilimi', 'Küçük sensör devrelerinde ±5 V'],
    ['Elektrolitik kondansatörlerin yönüne dikkat: CAP+ ve GND tarafı +.', 'Yük ~20 mA’i geçerse çıkış belirgin düşer.', 'V+ 10,5 V’u aşmasın; çıkışı GND’ye kısa devre etme.'],
  ),
  moc3021: S(
    [['LED Vf', '1,15 V (10 mA)'], ['Tetikleme akımı IFT', '≤ 15 mA (MOC3021)'], ['Çıkış', 'Triyak, 400 V, 100 mA RMS'], ['Tutma akımı', '~100 µA'], ['Yalıtım', '7500 V tepe'], ['Kılıf', 'DIP-6']],
    { Anot: 'LED anot (pin 1)', Katot: 'LED katot (pin 2)', NC: 'Bağlantısız (pin 3)', MT1: 'Triyak ana ucu 1 (pin 4)', SUB: 'Triyak alt tabanı — bağlama (pin 5)', MT2: 'Triyak ana ucu 2 (pin 6)' },
    'Kızılötesi LED, yalıtkan bir pencere üzerinden ışığa duyarlı küçük bir triyakı tetikler. Triyak her iki yönde iletir ve akım sıfıra yaklaşınca kendiliğinden söner; LED yanık kaldıkça her yarım dalgada yeniden tetiklenir.',
    ['Mikrodenetleyiciden 220 V triyak (BT136) kapısı sürme', 'Katı hal rölesi', 'Faz açısı dimmeri (rastgele faz olduğu için)'],
    ['Şebeke tarafında çalışmak tehlikelidir: yalıtım mesafesini koru.', 'LED’e seri direnç (5 V’ta ~220 Ω).', 'Çıkışı yalnız güç triyakının kapısına bağla; yükü doğrudan sürme.'],
  ),
  tl074: S(
    [['Besleme', '±4 … ±18 V (8 – 36 V tek)'], ['Kanal', '4 op-amp, JFET giriş'], ['Giriş akımı', '~30 pA'], ['Kazanç-bant genişliği', '3 MHz'], ['Eğim hızı', '13 V/µs'], ['Kılıf', 'DIP-14']],
    { OUT1: 'Op-amp 1 çıkışı (pin 1)', 'IN1−': 'Op-amp 1 eviren giriş (pin 2)', 'IN1+': 'Op-amp 1 evirmeyen giriş (pin 3)', 'VCC+': 'Pozitif besleme (pin 4)', 'IN2+': 'Op-amp 2 evirmeyen giriş (pin 5)', 'IN2−': 'Op-amp 2 eviren giriş (pin 6)', OUT2: 'Op-amp 2 çıkışı (pin 7)', OUT3: 'Op-amp 3 çıkışı (pin 8)', 'IN3−': 'Op-amp 3 eviren giriş (pin 9)', 'IN3+': 'Op-amp 3 evirmeyen giriş (pin 10)', 'VCC−': 'Negatif besleme / GND (pin 11)', 'IN4+': 'Op-amp 4 evirmeyen giriş (pin 12)', 'IN4−': 'Op-amp 4 eviren giriş (pin 13)', OUT4: 'Op-amp 4 çıkışı (pin 14)' },
    'JFET giriş katı sayesinde giriş akımı pikoamper düzeyindedir; yüksek empedanslı kaynakları (piezo, gitar manyetiği) yüklemez. Dört özdeş op-amp ortak beslemeyi paylaşır.',
    ['Dört kanallı ses mikseri / ekolayzer', 'Aktif filtreler (Sallen-Key)', 'Gitar efekt pedalları'],
    ['Girişler negatif raya ~4 V’tan fazla yaklaşırsa faz terslenmesi olabilir.', 'Çıkış raylara ~1,5 V yaklaşır: raydan raya değildir.', 'Kullanılmayan op-amp’ı izleyici bağla (OUT→IN−, IN+→orta nokta).'],
  ),
};

export const PRICES = { hc138: 15, hc165: 18, hc4051: 18, cd4066: 15, cd4511: 20, cd4040: 18, uln2003: 12, ne556: 15, lm7905: 15, icl7660: 45, moc3021: 15, tl074: 25 };

export const EN = {
  hc138: '3-to-8 decoder (74HC138)',
  hc165: 'Parallel-in shift register (74HC165)',
  hc4051: '8-channel analog multiplexer (74HC4051)',
  cd4066: 'Quad analog switch (CD4066)',
  cd4511: 'BCD to 7-segment driver (CD4511)',
  cd4040: '12-stage binary counter (CD4040)',
  uln2003: 'Darlington array (ULN2003A)',
  ne556: 'Dual 555 timer (NE556)',
  lm7905: '−5 V regulator (LM7905)',
  icl7660: 'Voltage converter (ICL7660 / MAX1044)',
  moc3021: 'Opto-triac (MOC3021)',
  tl074: 'JFET op-amp (TL074, quad)',
};

export const GLYPHS = { hc138: '⤨', hc165: '⇇', hc4051: '🔀', cd4066: '⎇', cd4511: '8️⃣', cd4040: '🔢', uln2003: '💪', ne556: '⏱️', lm7905: '⎓', icl7660: '±', moc3021: '💡', tl074: '△' };
