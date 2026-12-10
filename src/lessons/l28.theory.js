// Seviye 28 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l28.js içindedir.
import { plot, sketch, sym, ARROW_DEF } from './kit.js';
import { bit } from './l28.js';

// ------------------------------------------------------------------ şekiller
/** Zamanlama diyagramı: rows = [{ label, bits }], her bit bir dilim sürer (üstten alta sıralanır) */
function timing(rows, xlabel, w = 380, h = 190) {
  const n = rows[0].bits.length;
  const top = rows.length * 1.6;
  const series = rows.map((r, k) => {
    const base = top - 1.6 * (k + 1) + 0.3;
    const pts = [];
    r.bits.forEach((b, i) => pts.push([i, base + b], [i + 1, base + b]));
    return { pts, color: r.color };
  });
  const hlines = rows.map((r, k) => ({ y: top - 1.6 * (k + 1) + 0.3, label: r.label }));
  return plot({ series, x0: 0, x1: n, y0: 0, y1: top, xlabel, ylabel: '', hlines, ticksY: [], ticksX: Array.from({ length: n + 1 }, (_, i) => i).filter((i) => i % 2 === 0), w, h });
}

const adderFig = sketch(
  `${ARROW_DEF}${sym.box(285, 85, 104, 60, 'Yarım toplayıcı')}${sym.box(110, 85, 104, 60, 'Tam toplayıcı')}${sym.arrow(270, 20, 270, 54, 'A₀')}${sym.arrow(305, 20, 305, 54, 'B₀')}${sym.arrow(95, 20, 95, 54, 'A₁')}${sym.arrow(130, 20, 130, 54, 'B₁')}${sym.arrow(232, 85, 163, 85, 'C₀ (elde)')}${sym.arrow(285, 116, 285, 150)}${sym.text(285, 164, 'S₀')}${sym.arrow(110, 116, 110, 150)}${sym.text(110, 164, 'S₁')}${sym.arrow(57, 85, 22, 85)}${sym.text(8, 74, 'C', 'sk-t', 'start')}`,
  360,
  172,
);

const muxFig = sketch(
  `${ARROW_DEF}${sym.box(70, 120, 56, 30, 'NAND')}${sym.box(180, 40, 56, 30, 'NAND')}${sym.box(180, 120, 56, 30, 'NAND')}${sym.box(290, 80, 56, 30, 'NAND')}${sym.text(8, 30, 'D₀', 'sk-t', 'start')}${sym.arrow(26, 32, 152, 32)}${sym.text(8, 144, 'S', 'sk-t', 'start')}${sym.wire([[20, 140], [30, 140]])}${sym.dot(30, 140)}${sym.wire([[30, 112], [30, 128]])}${sym.arrow(30, 112, 42, 112)}${sym.arrow(30, 128, 42, 128)}${sym.wire([[30, 128], [30, 140]])}${sym.wire([[98, 120], [120, 120], [120, 48]])}${sym.arrow(120, 48, 152, 48, 'S̅')}${sym.wire([[30, 140], [30, 158], [140, 158], [140, 128]])}${sym.arrow(140, 128, 152, 128)}${sym.text(126, 104, 'D₁', 'sk-t', 'start')}${sym.arrow(128, 112, 152, 112)}${sym.wire([[208, 40], [240, 40], [240, 72]])}${sym.arrow(240, 72, 262, 72)}${sym.wire([[208, 120], [240, 120], [240, 88]])}${sym.arrow(240, 88, 262, 88)}${sym.arrow(318, 80, 356, 80)}${sym.text(362, 84, 'Y', 'sk-t', 'start')}`,
  385,
  172,
);

const dffBits = (() => {
  const clk = Array.from({ length: 16 }, (_, i) => i % 2);
  const d = [0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 1, 1, 1];
  const q = [];
  let s = 0;
  for (let i = 0; i < 16; i++) {
    if (clk[i] && !(clk[i - 1] ?? 0)) s = d[i - 1] ?? 0; // yükselen kenarda, kenardan hemen önceki D
    q.push(s);
  }
  return [
    { label: 'CLK', bits: clk, color: '#94a3b8' },
    { label: 'D', bits: d, color: '#f59e0b' },
    { label: 'Q', bits: q, color: '#38bdf8' },
  ];
})();

const dffFig = timing(dffBits, 'Zaman (yarım saat periyodu)');

const johnsonBits = (() => {
  const st = [0, 0, 0, 0];
  const rows = [[], [], [], []];
  for (let k = 0; k < 12; k++) {
    st.forEach((b, i) => rows[i].push(b));
    st.unshift(st.pop() ? 0 : 1);
  }
  return rows.map((bits, i) => ({ label: `Q${'₀₁₂₃'[i]}`, bits, color: ['#38bdf8', '#22c55e', '#f59e0b', '#f472b6'][i] }));
})();

const johnsonFig = timing(johnsonBits, 'Saat kenarı sayısı', 380, 210);

const stateC = (x, y, s) => `<circle class="sk-s" cx="${x}" cy="${y}" r="20"/>${sym.text(x, y + 4, s)}`;

const mod3Fig = sketch(
  `${ARROW_DEF}${stateC(60, 50, '00')}${stateC(200, 50, '01')}${stateC(200, 140, '10')}${stateC(330, 140, '11')}${sym.arrow(82, 50, 178, 50)}${sym.arrow(200, 72, 200, 118)}${sym.arrow(181, 132, 75, 64)}${sym.arrow(308, 140, 222, 140)}${sym.text(60, 20, 'Z = 1', 'sk-al')}${sym.text(330, 108, 'kullanılmayan', 'sk-al')}${sym.text(266, 168, 'kendiliğinden döner', 'sk-al')}`,
  380,
  172,
);

// ------------------------------------------------------------------ konu anlatımı: hesaplanan sayılar
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');

/** Tam sayıyı uzun eksiyle yaz */
const sn = (v) => (v < 0 ? `−${-v}` : String(v));

/** n bitlik ikilik yazım (negatif sayılar ikiye tümleyen olarak maskelenir) */
const toBin = (v, n) => (v & ((1 << n) - 1)).toString(2).padStart(n, '0');

/** n bitlik deseni ikiye tümleyen olarak oku */
const sval = (u, n) => (u >= 1 << (n - 1) ? u - (1 << n) : u);

const SUB = '₀₁₂₃₄₅₆₇₈₉';

/** Elde zincirli (ripple-carry) toplayıcı, bit bit: s[i] toplam, c[i] i. bite giren elde */
function ripple(a, b, n, cin = 0) {
  const s = [];
  const c = [cin];
  for (let i = 0; i < n; i++) {
    const ai = (a >> i) & 1;
    const bi = (b >> i) & 1;
    s.push(ai ^ bi ^ c[i]);
    c.push((ai & bi) | (c[i] & (ai ^ bi)));
  }
  const sum = s.reduce((t, v, i) => t + (v << i), 0);
  return { s, c, sum, cout: c[n], v: c[n] ^ c[n - 1] };
}

const rippleSteps = (a, b, n, r) =>
  r.s.map((si, i) => `Bit ${i}: ${(a >> i) & 1} + ${(b >> i) & 1} + elde ${r.c[i]} → S${SUB[i]} = ${si}, C${SUB[i + 1]} = ${r.c[i + 1]}`).join(' · ');

// 28.1 — tam toplayıcı doğruluk tablosu ve elde için Karnaugh haritası
const FA_ROWS = Array.from({ length: 8 }, (_, i) => {
  const [a, b, c] = [(i >> 2) & 1, (i >> 1) & 1, i & 1];
  return [a, b, c, a ^ b ^ c, (a & b) | (c & (a ^ b))];
});

const FA_CMIN = FA_ROWS.map((r, i) => (r[4] ? i : -1)).filter((i) => i >= 0);

const GRAY2 = [0, 1, 3, 2];

 // Karnaugh sütun sırası (BC: 00 01 11 10)
const FA_KMAP = [0, 1].map((a) => [`A = ${a}`, ...GRAY2.map((bc) => String(FA_ROWS[(a << 2) | bc][4]))]);

// Örnek 1: 5 − 7 (4 bit, A + B̅ + 1)
const E1A = 5;

const E1B = 7;

const E1R = ripple(E1A, ~E1B & 15, 4, 1);

// Örnek 2: 1011 + 0110 (işaretsiz 11 + 6, işaretli −5 + 6)
const E2A = 0b1011;

const E2B = 0b0110;

const E2R = ripple(E2A, E2B, 4);

// Örnek 3: 16 bitlik elde zincirinin gecikmesi
const TG = 9;

 // ns, 74HC kapı gecikmesi (5 V, tipik mertebe)
const E3N = 16;

const E3T = E3N * 2 * TG + TG;

 // her bit eldede 2 kapı (VE + VEYA), sonda bir XOR
const E3F = 1000 / E3T;

// 28.2 — kod çözücü, NAND’den XOR, tehlike (hazard) zamanlaması, MUX ile fonksiyon
const DEC_ROWS = [0, 1, 2, 3].map((v) => [String(v >> 1), String(v & 1), ...[0, 1, 2, 3].map((k) => (k === v ? '1' : '0'))]);

const nand = (a, b) => 1 - (a & b);

const XOR_ROWS = [0, 1, 2, 3].map((v) => {
  const [a, b] = [v >> 1, v & 1];
  const x = nand(a, b);
  const p = nand(a, x);
  const q = nand(b, x);
  return [a, b, x, p, q, nand(p, q)].map(String);
});

const XOR_OK = XOR_ROWS.every((r) => Number(r[5]) === (Number(r[0]) ^ Number(r[1])));

/** F(A,B,C) = Σm(1,2,4,7): 4→1 MUX’ta A,B seçme, C veri tarafında */
const MUX_MT = [1, 2, 4, 7];

const MUX_F = (v) => (MUX_MT.includes(v) ? 1 : 0);

const MUX_D = [0, 1, 2, 3].map((ab) => {
  const f0 = MUX_F(ab << 1);
  const f1 = MUX_F((ab << 1) | 1);
  return f0 === f1 ? String(f0) : f1 ? 'C' : 'C̅';
});

const MUX_CHECK = Array.from({ length: 8 }, (_, v) => {
  const d = MUX_D[v >> 1];
  const c = v & 1;
  return (d === 'C' ? c : d === 'C̅' ? 1 - c : Number(d)) === MUX_F(v);
}).every(Boolean);

/** Çoğunluk fonksiyonu M(A,B,C) için Shannon açılımı (A’ya göre) */
const MAJ = (a, b, c) => (a + b + c >= 2 ? 1 : 0);

const MAJ_OK = Array.from({ length: 8 }, (_, v) => {
  const [a, b, c] = [(v >> 2) & 1, (v >> 1) & 1, v & 1];
  return (a ? b | c : b & c) === MAJ(a, b, c);
}).every(Boolean);

const hazardFig = (() => {
  const s = [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1];
  const ns = s.map((_, i) => 1 - s[Math.max(0, i - 1)]); // S̅, bir dilim (bir kapı gecikmesi) geç
  const y = s.map((v, i) => v | ns[i]); // D₀ = D₁ = 1
  return timing(
    [
      { label: 'S', bits: s, color: '#94a3b8' },
      { label: 'S̅ (gecikmeli)', bits: ns, color: '#f59e0b' },
      { label: 'Y', bits: y, color: '#38bdf8' },
    ],
    'Zaman (1 dilim = 1 kapı gecikmesi)',
  );
})();

// 28.3 — NAND mandal izi, f_max, MTBF, mandal–flip-flop karşılaştırması
/** Aktif düşük NAND SR mandal: girişler (S̅, R̅), çıkış [Q, Q̅]; kapılar sırayla yerleşene kadar yinelenir */
function nandLatch(seq, q0 = 0) {
  let q = q0;
  let nq = 1 - q0;
  return seq.map(([s, r]) => {
    for (let k = 0; k < 4; k++) {
      q = nand(s, nq);
      nq = nand(r, q);
    }
    return [q, nq];
  });
}

const L_SEQ = [[1, 0], [1, 1], [0, 1], [1, 1], [1, 0], [0, 0]];

const L_OUT = nandLatch(L_SEQ);

const F_TCQ = 18;

 // ns
const F_NG = 3;

 // kapı katmanı
const F_TSU = 16;

 // ns
const F_T = F_TCQ + F_NG * TG + F_TSU;

const F_MAX = 1000 / F_T;

 // MHz
const F_SLACK = 100 - F_T;

 // 10 MHz’de pay
const M_TAU = 0.5;

 // ns
const M_TW = 0.1;

 // ns
const M_FC = 10e6;

const M_FD = 1e6;

const M_TR = 5;

 // ns
const M_MTBF = Math.exp(M_TR / M_TAU) / (M_TW * 1e-9 * M_FC * M_FD);

 // s
const M_TR2 = M_TR + 1e9 / M_FC;

 // bir periyot daha
const M_LOG2 = M_TR2 / M_TAU / Math.LN10 - Math.log10(M_TW * 1e-9 * M_FC * M_FD);

 // log10(MTBF₂)
const latchFig = (() => {
  const clk = Array.from({ length: 16 }, (_, i) => Math.floor(i / 2) % 2);
  const d = [0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0];
  const ql = [];
  const qf = [];
  let l = 0;
  let f = 0;
  for (let i = 0; i < 16; i++) {
    if (clk[i]) l = d[i]; // saydam: saat 1 iken D’yi izler
    if (clk[i] && !(clk[i - 1] ?? 0)) f = d[i - 1] ?? 0; // kenardan hemen önceki D
    ql.push(l);
    qf.push(f);
  }
  return timing(
    [
      { label: 'CLK', bits: clk, color: '#94a3b8' },
      { label: 'D', bits: d, color: '#f59e0b' },
      { label: 'Q (kapılı mandal)', bits: ql, color: '#f472b6' },
      { label: 'Q (flip-flop)', bits: qf, color: '#38bdf8' },
    ],
    'Zaman (dilim)',
    380,
    220,
  );
})();

// 28.4 — SIPO yükleme, 3 bitlik Johnson sayıcı ve kullanılmayan durumları
const SIPO_WORD = [1, 1, 0, 1];

 // hedef Q₀ Q₁ Q₂ Q₃
const SIPO_SEND = SIPO_WORD.slice().reverse();

 // önce Q₃’e gidecek bit gönderilir
const SIPO_TRACE = (() => {
  const r = [0, 0, 0, 0];
  return SIPO_SEND.map((b) => {
    r.pop();
    r.unshift(b);
    return r.slice();
  });
})();

const sipoFig = (() => {
  const n = SIPO_SEND.length * 2 + 2;
  const clk = Array.from({ length: n }, (_, i) => i % 2);
  const ser = Array.from({ length: n }, (_, i) => SIPO_SEND[Math.floor(i / 2)] ?? 0);
  const q = [[], [], [], []];
  const r = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    if (clk[i] && !(clk[i - 1] ?? 0)) {
      r.pop();
      r.unshift(ser[i - 1]);
    }
    r.forEach((b, k) => q[k].push(b));
  }
  return timing(
    [
      { label: 'CLK', bits: clk, color: '#94a3b8' },
      { label: 'SER', bits: ser, color: '#f59e0b' },
      ...q.map((bits, k) => ({ label: `Q${SUB[k]}`, bits, color: ['#38bdf8', '#22c55e', '#f472b6', '#a78bfa'][k] })),
    ],
    'Zaman (yarım saat periyodu)',
    380,
    250,
  );
})();

/** Johnson adımı: Q₀ ← Q̅ₙ₋₁, Qᵢ ← Qᵢ₋₁ (d1 verilirse Q₁’in girişi o fonksiyon) */
const jStep = (s, d1) => s.map((_, i) => (i === 0 ? 1 - s[s.length - 1] : i === 1 && d1 ? d1(s) : s[i - 1]));

const jName = (s) => s.join('');

function jCycle(start, d1, max = 10) {
  const out = [start];
  let s = start;
  for (let k = 0; k < max; k++) {
    s = jStep(s, d1);
    if (out.some((t) => jName(t) === jName(s))) return { path: out, back: jName(s) };
    out.push(s);
  }
  return { path: out, back: null };
}

const J3 = jCycle([0, 0, 0]).path;

const J3_F = 60;

 // Hz saat
const J3_FQ = J3_F / (2 * 3);

/** Her durumu döngüde tek başına seçen iki bitlik VE terimi (kaba kuvvet) */
const J3_DEC = J3.map((s) => {
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 3; j++) {
      const hit = J3.filter((t) => t[i] === s[i] && t[j] === s[j]);
      if (hit.length === 1) return `${jName(s)} → Q${s[i] ? '' : '̅'}${SUB[i]}·Q${s[j] ? '' : '̅'}${SUB[j]}`;
    }
  return `${jName(s)} → ?`;
});

const J3_ALL = Array.from({ length: 8 }, (_, v) => [(v >> 2) & 1, (v >> 1) & 1, v & 1]);

const J3_UNUSED = J3_ALL.filter((s) => !J3.some((t) => jName(t) === jName(s)));

const J3_BAD = jCycle(J3_UNUSED[0]);

const J3_FIX = (s) => s[0] & (s[1] | (1 - s[2]));

 // D₁ = Q₀·(Q₁ + Q̅₂)
const J3_FIXPATH = jCycle(J3_UNUSED[0], J3_FIX, 4).path;

const J3_FIX_MAIN = jCycle([0, 0, 0], J3_FIX).path.map(jName).join(',') === J3.map(jName).join(',');

// 28.5 — Gray sayıcı, “101” algılayıcı, mod-3 Karnaugh haritaları, ripple–senkron hız karşılaştırması
const GRAY_SEQ = [0b00, 0b01, 0b11, 0b10];

const GRAY_NEXT = (q) => GRAY_SEQ[(GRAY_SEQ.indexOf(q) + 1) % 4];

const GRAY_ROWS = GRAY_SEQ.map((q) => {
  const n = GRAY_NEXT(q);
  return [toBin(q, 2), toBin(n, 2), String(n >> 1), String(n & 1)];
});

const GRAY_OK = GRAY_SEQ.every((q) => {
  const [q1, q0] = [q >> 1, q & 1];
  return ((q0 << 1) | (1 - q1)) === GRAY_NEXT(q); // D₁ = Q₀, D₀ = Q̅₁
});

/** Mealy “101” algılayıcı (örtüşmeli): A = 00 hiçbir şey, B = 01 “1”, C = 10 “10” */
const DET = { 0: [0, 1], 1: [2, 1], 2: [0, 1] };

 // [X = 0 → , X = 1 →]
const DET_Z = (s, x) => (s === 2 && x === 1 ? 1 : 0);

const DET_NAME = ['A (00)', 'B (01)', 'C (10)'];

const DET_ROWS = [0, 1, 2].map((s) => [DET_NAME[s], `${DET_NAME[DET[s][0]]}, Z = ${DET_Z(s, 0)}`, `${DET_NAME[DET[s][1]]}, Z = ${DET_Z(s, 1)}`]);

const DET_OK = [0, 1, 2].every((s) =>
  [0, 1].every((x) => {
    const [q1, q0] = [s >> 1, s & 1];
    const n = DET[s][x];
    return (q0 & (1 - x)) === n >> 1 && x === (n & 1) && (q1 & x) === DET_Z(s, x); // D₁ = Q₀·X̅, D₀ = X, Z = Q₁·X
  }),
);

const DET_IN = [1, 0, 1, 0, 1, 1, 0, 1];

const DET_TRACE = (() => {
  let s = 0;
  return DET_IN.map((x) => {
    const z = DET_Z(s, x);
    s = DET[s][x];
    return z;
  });
})();

const M3_NEXT = { 0: 1, 1: 2, 2: 0 };

 // 11 kullanılmaz
const m3map = (bit) => [0, 1].map((q1) => [`Q₁ = ${q1}`, ...[0, 1].map((q0) => { const s = (q1 << 1) | q0; return s === 3 ? 'x' : String((M3_NEXT[s] >> bit) & 1); })]);

const RC_N = 8;

const RC_RIPPLE = RC_N * F_TCQ;

 // ns, son bitin yerleşmesi
const RC_SYNC = F_TCQ + 2 * TG + F_TSU;

 // ns, VE + XOR
const RC_RATIO = RC_RIPPLE / RC_SYNC;

// ------------------------------------------------------------------ derinleşme bölümleri
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n) => String(n).split('').map((c) => (c === '-' ? '⁻' : SUP[+c])).join('');
/** Bilimsel yazım: 1,84·10¹⁹ */
const sci = (v, d = 2) => {
  const e = Math.floor(Math.log10(v));
  return `${fmt(v / 10 ** e, d)}·10${sup(e)}`;
};

// 28.1 — elde öngörülü toplayıcı
/** Açılmış elde öngörü denklemleri: C_{i+1} = Σ_j G_j·P_{j+1}⋯P_i + P₀⋯P_i·C₀ (ripple() kullanılmaz) */
function lookahead(a, b, n, c0 = 0) {
  const g = Array.from({ length: n }, (_, i) => ((a >> i) & 1) & ((b >> i) & 1));
  const p = Array.from({ length: n }, (_, i) => ((a >> i) & 1) ^ ((b >> i) & 1));
  const c = [c0];
  for (let i = 0; i < n; i++) {
    let t = c0 && p.slice(0, i + 1).every(Boolean) ? 1 : 0;
    for (let j = 0; j <= i; j++) if (g[j] && p.slice(j + 1, i + 1).every(Boolean)) t = 1;
    c.push(t);
  }
  const s = p.map((pi, i) => pi ^ c[i]);
  return { g, p, c, s, sum: s.reduce((t, v, i) => t + (v << i), 0) + (c[n] << n) };
}

const CLA_A = 0b1011;

const CLA_B = 0b0101;

const CLA = lookahead(CLA_A, CLA_B, 4);

const msb = (arr) => arr.slice().reverse().join('');

/** 4’lü bloklarla öngörü düzeyi sayısı ⌈log₄ n⌉ */
const claLevels = (n) => Math.ceil(Math.log(n) / Math.log(4) - 1e-9);

const CLA_ROWS = [4, 8, 16, 32, 64].map((n) => {
  const r = 2 * n + 1;
  const c = 4 * claLevels(n);
  return [String(n), `${r} (${r * TG} ns)`, `${c} (${c * TG} ns)`, fmt(r / c, 1)];
});

const CLA16 = 4 * claLevels(16) * TG; // ns

// 28.2 — fonksiyon sayısı, en küçükleme, tehlike taraması
const FN_ROWS = [1, 2, 3, 4, 5, 6].map((n) => {
  const rows = 2 ** n;
  const cnt = rows <= 16 ? String(2 ** rows) : `2${sup(rows)} ≈ ${sci(2 ** rows)}`;
  return [String(n), String(rows), cnt, `${rows}→1`];
});

const KM_MT = [0, 1, 2, 3, 7, 8, 9, 11, 15];

const KM_F = (v) => (KM_MT.includes(v) ? 1 : 0);

const kmBits = (v) => ({ A: (v >> 3) & 1, B: (v >> 2) & 1, C: (v >> 1) & 1, D: v & 1 });

const kmTerm = (lits) => (v) => Object.entries(lits).every(([k, x]) => kmBits(v)[k] === x);

const KM_COVER = [{ A: 0, B: 0 }, { C: 1, D: 1 }, { B: 0, C: 0 }];

const KM_CONS = { B: 0, D: 1 };

const kmCovers = (cover) => (v) => (cover.some((t) => kmTerm(t)(v)) ? 1 : 0);

const KM_OK = Array.from({ length: 16 }, (_, v) => kmCovers(KM_COVER)(v) === KM_F(v)).every(Boolean);

const KM_SAME = Array.from({ length: 16 }, (_, v) => kmCovers([...KM_COVER, KM_CONS])(v) === KM_F(v)).every(Boolean);

/** Tek değişkende komşu 1 çiftlerinden ortak bir terimle örtülmeyenler (statik-1 tehlike adayları) */
const kmHazards = (cover) => {
  const out = [];
  for (let v = 0; v < 16; v++)
    for (let b = 0; b < 4; b++) {
      const w = v ^ (1 << b);
      if (w > v && KM_F(v) && KM_F(w) && !cover.some((t) => kmTerm(t)(v) && kmTerm(t)(w))) out.push([v, w, 'DCBA'[b]]);
    }
  return out;
};

const KM_HZ = kmHazards(KM_COVER);

const KM_HZ2 = kmHazards([...KM_COVER, KM_CONS]);

// 28.3 — saat kayması ile kurulma/tutma, MTBF eğrisi
const SK = { tcqMin: 8, tcqMax: F_TCQ, tsu: F_TSU, th: 3, nMax: 4, skew: 4 };

const SK_T = SK.tcqMax + SK.nMax * TG + SK.tsu - SK.skew;

 // ns
const SK_F = 1000 / SK_T;

 // MHz
const SK_HOLD = SK.tcqMin - (SK.th + SK.skew);

 // ns, en kısa yol doğrudan bağlantı
const SK_SKEW_MAX = SK.tcqMin - SK.th;

const mtbfLog = (tr) => tr / M_TAU / Math.LN10 - Math.log10(M_TW * 1e-9 * M_FC * M_FD);

const mtbfPlot = plot({
  series: [{ fn: mtbfLog, label: 'log₁₀ MTBF (s)' }],
  x0: 0,
  x1: 25,
  y0: -4,
  y1: 20,
  xlabel: 'Çözülmeye ayrılan süre t_r (ns)',
  ylabel: 'log₁₀ MTBF (s)',
  hlines: [{ y: Math.log10(3.156e7), label: '1 yıl' }, { y: Math.log10(4.35e17), label: 'evrenin yaşı' }],
  marks: [{ x: M_TR, y: mtbfLog(M_TR), label: 'Örnek 3' }],
});

// 28.4 — LFSR
/** Fibonacci LFSR adımı: Q₀ ← ⊕ Q_t (t: 1’den numaralı kat), Qᵢ ← Qᵢ₋₁ */
const lfsrStep = (s, taps) => [taps.reduce((x, t) => x ^ s[t - 1], 0), ...s.slice(0, -1)];

/** 100…0’dan başlayan döngü (başa dönene kadar) */
function lfsrPath(n, taps) {
  let s = Array.from({ length: n }, (_, i) => (i === 0 ? 1 : 0));
  const st = s.join('');
  const path = [s];
  for (let k = 1; k <= 1 << n; k++) {
    s = lfsrStep(s, taps);
    if (s.join('') === st) return path;
    path.push(s);
  }
  return path;
}

const poly = (n, taps) => `x${sup(n)} + ${taps.slice(1).map((t) => `x${sup(t)}`).join(' + ')} + 1`;

const LFSR_TAPS = [[3, [3, 2]], [4, [4, 3]], [5, [5, 3]], [6, [6, 5]], [7, [7, 6]], [8, [8, 6, 5, 4]], [4, [4, 2]]];

const LFSR_ROWS = LFSR_TAPS.map(([n, t], i) => [
  i === LFSR_TAPS.length - 1 ? `${n} (karşı örnek)` : String(n),
  `D₀ = ${t.map((x) => `Q${SUB[x - 1]}`).join(' ⊕ ')}`,
  poly(n, t),
  String(lfsrPath(n, t).length),
  String((1 << n) - 1),
]);

const L4 = lfsrPath(4, [4, 3]);

const L4_OUT = L4.map((s) => s[3]);

const L4_42 = lfsrPath(4, [4, 2]);

// 28.5 — durum kodlama, uyarma tabloları, mod-5 sayıcı
const ENC_ROWS = [3, 5, 8, 12, 16].map((m) => {
  const b = Math.ceil(Math.log2(m));
  return [String(m), String(b), String(m), String(2 ** b - m)];
});

const EXC_ROWS = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([q, n]) => [`${q} → ${n}`, String(n), String(q ^ n), `${q ? 'x' : n}  ${q ? 1 - n : 'x'}`]);

/** Mod-5: D₂ = Q₁Q₀, D₁ = Q₁ ⊕ Q₀, D₀ = Q̅₂Q̅₀ */
const M5_D = (s) => {
  const [q2, q1, q0] = [(s >> 2) & 1, (s >> 1) & 1, s & 1];
  return ((q1 & q0) << 2) | ((q1 ^ q0) << 1) | ((1 - q2) & (1 - q0));
};

const M5_OK = [0, 1, 2, 3, 4].every((s) => M5_D(s) === (s + 1) % 5);

const M5_UN = [5, 6, 7].map((s) => [s, M5_D(s)]);

/** En çok bir kenarda ana döngüye (0…4) giren durum sayısı */
const M5_SELF = Array.from({ length: 8 }, (_, s) => (s < 5 || M5_D(s) < 5 ? 1 : 0)).reduce((a, b) => a + b, 0);

export const THEORY = {
  'l28-toplayici': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonundaki işlemci saniyede milyarlarca toplama yapar; adres hesaplamak, piksel karıştırmak, döngü sayacını artırmak hep toplamadır. Çıkarma, karşılaştırma (A < B mi?) ve hatta çarpma da aynı toplayıcı donanımının üstüne kurulur. Bu derste o donanımın en küçük parçasını, tam toplayıcıyı, doğruluk tablosundan başlayarak kendin türeteceksin.' },
      { h: 'Konumsal sayı sistemleri' },
      { p: 'r tabanında bir sayının değeri basamakların ağırlıklı toplamıdır: **N = Σ dᵢ·rⁱ**. İkilikte (r = 2) ağırlıklar 1, 2, 4, 8…; 1011₂ = 8 + 2 + 1 = 11. Onaltılık (r = 16) dört biti tek basamakta toplar: 1011 0110₂ = B6₁₆ = 182. n bit ile işaretsiz olarak 0 … 2ⁿ − 1 arası gösterilir.' },
      { p: 'Donanım neden ikilik kullanır? Bir telin yalnız iki durumu (düşük / yüksek) güvenle ayırt edilir; gürültü 0,3 V oynatsa bile 0 ile 5 V karışmaz. Onaltılık ise yalnız insan içindir: 32 bitlik bir adresi 8 basamakla okunur kılar, donanımda karşılığı yoktur.' },
      { h: 'İkiye tümleyen: negatif sayılar neden böyle?' },
      { p: 'n bitlik bir yazmaç sayıları **modülo 2ⁿ** tutar: 1111 + 1 = 0000 olur, çünkü beşinci bit sığmaz. Bu halkada “−x”, x’e eklendiğinde 0 veren sayıdır. Türetme: x + x̅ her bitte 1 verir, yani x + x̅ = 2ⁿ − 1. Her iki tarafa 1 ekle: x + (x̅ + 1) = 2ⁿ ≡ 0 (mod 2ⁿ). Demek ki x̅ + 1, x’in toplamaya göre tersidir.' },
      { formula: 'İkiye tümleyen:   −x  ≡  x̅ + 1   (mod 2ⁿ)\nAralık:   −2ⁿ⁻¹ … +2ⁿ⁻¹ − 1', where: 'x̅: bütün bitlerin tersi (bire tümleyen). 4 bitte +3 = 0011 → tersi 1100 → +1 → **1101 = −3**. En soldaki bit işareti taşır ve ağırlığı −2ⁿ⁻¹’dir: 1101 = −8 + 4 + 1 = −3.' },
      { p: 'Bu gösterimin güzelliği: toplayıcı sayının işaretli mi işaretsiz mi olduğunu **bilmez**. Saat kadranı benzetmesi işe yarar: 4 bitte 16 saatlik bir kadran düşün; 3’ten 5 saat geri gitmek ile 11 saat ileri gitmek aynı yere (14 ≡ −2) varır. İkiye tümleyen, “geri gitmeyi” “ileri gitme” ile yapmanın yoludur. Aynı bit deseni (ör. 1101) işaretsiz okunursa 13, ikiye tümleyen okunursa −3’tür; toplama kuralı ikisinde de aynıdır. Sıfırın tek gösterimi vardır (bire tümleyende +0 ve −0 vardı), bu yüzden karşılaştırma da kolaylaşır.' },
      { p: '**Çıkarma = toplama:** A − B = A + B̅ + 1. Aynı toplayıcı donanımı, B’yi XOR kapılarıyla (B ⊕ M) koşullu tersleyip ilk elde girişine M = 1 vererek çıkarıcıya dönüşür. **Taşma (overflow)** yalnız aynı işaretli iki sayı toplanıp sonuç ters işaretli çıkınca olur: V = C_n ⊕ C_(n−1). Nedeni: en üst bite giren elde (C_(n−1)) ile çıkan elde (C_n) farklıysa, işaret biti “yanlış yöne” itilmiştir. Elde çıkışı C_n ise **işaretsiz** taşmayı gösterir; ikisi farklı şeylerdir.' },
      { box: 'tip', text: '**İşaret genişletme:** ikiye tümleyen bir sayıyı daha çok bite taşırken boşalan üst bitlere işaret biti kopyalanır, 0 değil. 4 bitte −3 = 1101 → 8 bitte 1111 1101 (−128 + 125 = −3); +5 = 0101 → 0000 0101. Üst bitleri 0 ile doldurmak 1101’i 0000 1101 = +13 yapardı. Farklı genişlikteki sayıları toplamadan önce kısa olan böyle genişletilir.' },
      { h: 'Yarım ve tam toplayıcı' },
      { p: 'Tek bitlik toplamada iki çıkış vardır: o basamakta kalan **toplam** S ve bir üst basamağa giden **elde** C. En düşük bitte yalnız A ve B toplanır (**yarım toplayıcı**). Diğer bütün bitlerde alttan gelen elde de eklenir (**tam toplayıcı**, üç giriş). Tam doğruluk tablosu:' },
      { table: { head: ['A', 'B', 'C_gir', 'Toplam S', 'Elde C_çık'], rows: FA_ROWS.map((r) => r.map(String)) } },
      { p: `**Türetme.** S sütunu, girişlerdeki 1 sayısı tek iken 1’dir: bu tam olarak üç girişli XOR’dur. C_çık sütununda 1 olan satırlar (minterm) m${FA_CMIN.join(', m')}: C = A̅BC + AB̅C + ABC̅ + ABC. Son iki terim ortak AB içerir: ABC̅ + ABC = AB(C̅ + C) = AB. İlk iki terim C(A̅B + AB̅) = C(A ⊕ B) olur. Sonuç C_çık = AB + C(A ⊕ B). Karnaugh haritasında aynı fonksiyon üç ikili grup verir: AB + AC + BC.` },
      { table: { head: ['C_çık', 'BC = 00', '01', '11', '10'], rows: FA_KMAP } },
      { formula: 'Yarım toplayıcı:   S = A ⊕ B        C = A·B\nTam toplayıcı:     S = A ⊕ B ⊕ C_gir     C_çık = A·B + C_gir·(A ⊕ B)', where: 'S, 1’lerin sayısı **tek** ise 1’dir (eşlik); elde, en az iki giriş 1 ise 1’dir (çoğunluk fonksiyonu, 19.1). A ⊕ B ara sinyali (P, “yay”) iki yerde kullanılır: tam toplayıcı = iki yarım toplayıcı + bir VEYA. AB + AC + BC biçimi yerine bunun seçilmesinin nedeni de budur: XOR zaten S için yapılmıştır, tekrar kullanılır.' },
      { fig: adderFig, caption: 'İki bitlik **elde zincirli (ripple-carry)** toplayıcı: en düşük bitte elde girişi olmadığından yarım toplayıcı yeter; C₀ bir üst bitin elde girişidir.' },
      { p: 'Uygulamadaki devre tam bu yapıdadır: 74HC86’nın bir XOR’u S₀’ı, 74HC08’in bir VE’si C₀’ı üretir; ikinci bit için XOR → XOR zinciri S₁’i, iki VE ve bir VEYA (74HC32) C’yi verir. Kullanılmayan kapıların girişleri boşta kalmasın diye GND’ye bağlanmıştır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: Toplayıcıyla çıkarma',
          q: '4 bitlik ikiye tümleyen toplayıcı–çıkarıcıda 5 − 7 işlemini bit bit yap. Sonuç hangi desendir, onluk değeri nedir, taşma var mı?',
          given: [`A = ${E1A} = ${toBin(E1A, 4)}`, `B = ${E1B} = ${toBin(E1B, 4)}`, 'M = 1 (çıkarma)'],
          steps: [`B, XOR kapılarından M = 1 ile geçer: B̅ = ${toBin(~E1B, 4)}. İlk elde girişi C₀ = M = 1.`, rippleSteps(E1A, ~E1B & 15, 4, E1R), `Desen ${toBin(E1R.sum, 4)}: işaret biti ${E1R.s[3]}, değer −8·${E1R.s[3]} + ${E1R.sum & 7} = ${sn(sval(E1R.sum, 4))}.`, `V = C₄ ⊕ C₃ = ${E1R.cout} ⊕ ${E1R.c[3]} = ${E1R.v}.`],
          result: `5 − 7 = ${sn(sval(E1R.sum, 4))} (${toBin(E1R.sum, 4)}); V = ${E1R.v}, sonuç geçerli. Elde çıkışının ${E1R.cout} olması çıkarmada “ödünç alındı” anlamına gelir, hata değildir.`,
          verify: [sval(E1R.sum, 4), E1A - E1B, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: Elde var ama taşma yok',
          q: `4 bitlik toplayıcıya A = ${toBin(E2A, 4)}, B = ${toBin(E2B, 4)} uygulanıyor. Sonuç desenini, C₄ ve V bayraklarını bul; sonucu hem işaretsiz hem işaretli yorumla.`,
          steps: [rippleSteps(E2A, E2B, 4, E2R), `Desen ${toBin(E2R.sum, 4)}, C₄ = ${E2R.cout}, V = C₄ ⊕ C₃ = ${E2R.cout} ⊕ ${E2R.c[3]} = ${E2R.v}.`, `İşaretsiz: ${E2A} + ${E2B} = ${E2A + E2B} > 15, bu yüzden C₄ = 1 ve 4 bitte ${E2R.sum} kalır.`, `İşaretli: ${sn(sval(E2A, 4))} + ${E2B} = ${sn(sval(E2R.sum, 4))}; aralığın içinde, V = 0.`],
          result: `Aynı desen işaretsiz okunursa yanlış (taşmış), işaretli okunursa doğrudur (${sn(sval(E2R.sum, 4))}). Hangi bayrağa bakılacağını yazılım, sayıları nasıl yorumladığına göre seçer.`,
          verify: [sval(E2R.sum, 4), sval(E2A, 4) + E2B, 0],
        },
      },
      {
        example: {
          title: 'Örnek 3: Elde zincirinin hızı',
          q: `${E3N} bitlik elde zincirli toplayıcıda her bitin elde yolu bir VE ve bir VEYA kapısından geçer; son bitte S için bir XOR daha vardır. Kapı başına ${TG} ns alırsan en kötü gecikme ve bu toplayıcıyla saniyede yapılabilecek en çok toplama sayısı nedir?`,
          given: [`n = ${E3N}`, `t_kapı = ${TG} ns`],
          steps: ['En kötü durum: en alt bitte üretilen elde bütün zinciri dolaşır (ör. 0111…1 + 0000…1).', `Elde gecikmesi n · 2 · t_kapı = ${E3N} · 2 · ${TG} = ${E3N * 2 * TG} ns; son XOR ile ${E3T} ns.`, `f = 1 / ${E3T} ns ≈ ${fmt(E3F, 2)} MHz.`],
          result: `Yaklaşık ${E3T} ns, yani saniyede en çok ≈ ${fmt(E3F, 1)} milyon toplama. Gecikme n ile doğrusal büyür; 64 bitte dört katına çıkar.`,
          verify: [E3T, 297, 0],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Elde çıkışını bir üst bite taşımayı unutmak. O zaman her bit kendi başına “modulo 2” toplar: 01 + 01 = 00 çıkar. Bu derste başlangıç devresinde tam olarak bu hata var.' },
      { box: 'mistake', text: 'C_n’i (elde çıkışı) işaretli taşma sanmak. İşaretli sayılarda geçerlilik V = C_n ⊕ C_(n−1) ile denetlenir; Örnek 2’de C₄ = 1 olduğu hâlde sonuç doğrudur. Bir başka sık hata: −x’i yalnız bitleri tersleyerek bulmak; +1 unutulursa bire tümleyen elde edilir ve sonuç bir eksik çıkar.' },
      { box: 'tip', text: 'Gerçek kapılarda elde zincir boyunca **dalga gibi** ilerler: n bitlik toplayıcının en kötü gecikmesi ≈ n·t_elde’dir (74HC’de kapı başına ~10 ns). 32–64 bitlik işlemcilerde bu yüzden **elde öngörülü (carry-lookahead)** yapı kullanılır: her bit için G = A·B (üret) ve P = A ⊕ B (yay) hesaplanır, C₂ = G₁ + P₁G₀ + P₁P₀C₀ gibi ifadeler bütün eldeleri iki-üç kapı düzeyinde paralel verir.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Kapı gecikmesi **modellenmez**: simülatör, bir girişi değiştirdiğinde bütün kapı çıkışlarını aynı zaman adımında yeniden hesaplar ve sonuç yerleşene kadar yineler; elde dalgası ve ara hatalı toplamlar ekranda görünmez. Modellenenler: 74HC girişleri gerilim eşikleriyle okunur (0,7·VCC üstü 1, 0,3·VCC altı 0, arada önceki değer korunur), çıkış yaklaşık 40 Ω iç dirençle VCC’ye ya da GND’ye bağlanır. Boşta bırakılan bir kapı girişi 0 sayılır ve uyarı verilir; gerçek CMOS girişinde boşta giriş belirsizdir, salınabilir ve akım çeker.' },
      { h: 'Derinleşme: elde öngörüsü ve gecikmenin ölçeklenmesi' },
      { p: 'Tam toplayıcının elde denklemini iki yeni ara sinyalle yeniden yazalım: **üret** (generate) Gᵢ = AᵢBᵢ ve **yay** (propagate) Pᵢ = Aᵢ ⊕ Bᵢ. Gᵢ = 1 ise i. bit, gelen eldeden bağımsız olarak bir elde üretir; Pᵢ = 1 ise gelen eldeyi bir üst bite aynen iletir. Böylece Cᵢ₊₁ = Gᵢ + Pᵢ·Cᵢ olur. Bu özyinelemeyi yerine koyarak açarsak her elde yalnız G, P ve C₀ cinsinden, yani **toplayıcının girişlerinden doğrudan** yazılır:' },
      { formula: 'C₁ = G₀ + P₀C₀\nC₂ = G₁ + P₁G₀ + P₁P₀C₀\nC₃ = G₂ + P₂G₁ + P₂P₁G₀ + P₂P₁P₀C₀\nC₄ = G₃ + P₃G₂ + P₃P₂G₁ + P₃P₂P₁G₀ + P₃P₂P₁P₀C₀', where: 'Her satır iki katlı VE–VEYA (SOP) biçimindedir: Gᵢ ve Pᵢ hazır olduktan sonra bütün eldeler aynı anda, iki kapı gecikmesinde çıkar. Bedeli: C₄ için 5 girişli VE ve VEYA kapıları gerekir; kapı giriş sayısı bit sayısıyla doğrusal büyür.' },
      { steps: ['**Taban:** C₁ = G₀ + P₀C₀, tam toplayıcının C_çık = AB + C(A ⊕ B) denkleminin kendisidir.', '**Varsayım:** Cᵢ = Σ_{j<i} G_j·P_{j+1}⋯P_{i−1} + P₀⋯P_{i−1}·C₀ olsun.', '**Adım:** Cᵢ₊₁ = Gᵢ + Pᵢ·Cᵢ. Pᵢ’yi toplamın içine dağıtınca her terimin çarpım zincirine Pᵢ eklenir, başa yeni terim Gᵢ gelir; biçim korunur.', '**Yorum:** “j. bitte üretilen elde, j’nin üstündeki bütün bitler yaydığı sürece i + 1. bite ulaşır.” Toplam yine Sᵢ = Pᵢ ⊕ Cᵢ ile alınır.'] },
      { p: 'Kapı giriş sayısını sınırlamak için **bloklar** kurulur. Dört bitlik bir grup için grup sinyalleri G* = G₃ + P₃G₂ + P₃P₂G₁ + P₃P₂P₁G₀ ve P* = P₃P₂P₁P₀ hesaplanır; dört blok, aynı öngörü biriminin bir üst kopyasına bağlanır ve bu düzen ağaç gibi sürer. Her düzey bit sayısını 4 katına çıkardığından düzey sayısı ⌈log₄ n⌉’dir. Basit bir gecikme modeliyle (her kapı, giriş sayısından bağımsız olarak bir t_kapı): G/P üretimi 1; her düzeyde yukarı (G*, P*) 2, aşağı (blok eldeleri) 2; en üst düzeyde tek geçiş; sonda XOR 1. Toplam t ≈ 4·⌈log₄ n⌉ kapı gecikmesidir. Elde zincirli toplayıcıda ise t = 2n + 1 (Örnek 3). Aşağıdaki tablo bu iki ifadeden, kapı başına 9 ns ile kodla üretildi:' },
      { table: { head: ['n (bit)', 'Elde zincirli: 2n + 1', 'Öngörülü: 4·⌈log₄ n⌉', 'Hız oranı'], rows: CLA_ROWS } },
      { p: 'Model iyimserdir: gerçek CMOS’ta 4–5 girişli bir kapı 2 girişliden yavaştır ve yelpaze (fan-out) büyüdükçe gecikme artar. Yine de eğilim doğrudur: elde zincirli toplayıcının gecikmesi **O(n)**, öngörülü toplayıcınınki **O(log n)** büyür. Arada başka seçenekler de vardır. **Elde seçmeli** (carry-select) toplayıcı her bloğu C = 0 ve C = 1 için iki kez hesaplar, gelen elde gelince doğru sonucu bir çoklayıcıyla seçer; alanı yaklaşık iki katına çıkarır, uygun blok boyutlarıyla gecikme ≈ √n ile büyür. **Elde atlamalı** (carry-skip) toplayıcı, bloğun P* = 1 olduğu durumda eldeyi bloğun üstünden atlatır. FPGA’lerde ise mantık hücrelerinin yanına ayrılmış, çok hızlı bir elde zinciri (carry chain) konur; küçük ve orta genişliklerde elde zincirli yapı bu yüzden yine en iyi seçimdir. Kapı gecikmesi simülatörde modellenmez: burada yalnız mantığın doğruluğu sınanabilir, hız farkı görülemez.' },
      {
        example: {
          title: 'Örnek 4: Öngörü denklemleriyle toplama ve 16 bitlik gecikme',
          q: `4 bitlik elde öngörülü toplayıcıya A = ${toBin(CLA_A, 4)}, B = ${toBin(CLA_B, 4)}, C₀ = 0 uygulanıyor. Her bitin G ve P sinyallerini, öngörü denklemleriyle C₁…C₄’ü ve toplamı bul. Sonra yapıyı 4’lü bloklarla iki düzeyli olarak 16 bite genişlet; kapı başına ${TG} ns ile en kötü gecikmeyi Örnek 3’teki 16 bitlik elde zincirli toplayıcıyla karşılaştır.`,
          given: [`A = ${toBin(CLA_A, 4)} (${CLA_A}), B = ${toBin(CLA_B, 4)} (${CLA_B})`, `t_kapı = ${TG} ns`],
          steps: [
            `G = A·B (G₃G₂G₁G₀) = ${msb(CLA.g)}; P = A ⊕ B (P₃P₂P₁P₀) = ${msb(CLA.p)}.`,
            `C₁ = G₀ + P₀C₀ = ${CLA.c[1]}; C₂ = G₁ + P₁G₀ + P₁P₀C₀ = ${CLA.c[2]}; C₃ = G₂ + P₂G₁ + P₂P₁G₀ + … = ${CLA.c[3]}; C₄ = G₃ + P₃G₂ + P₃P₂G₁ + P₃P₂P₁G₀ + … = ${CLA.c[4]}.`,
            `Bütün eldeleri P₃P₂P₁G₀ türü tek bir terim taşıyor: bit 0’da üretilen elde, üstteki üç bitin hepsi yaydığı için en üste kadar gidiyor. Bu, elde zincirli toplayıcı için **en kötü** girdidir; öngörülü yapıda ise yine iki kapı düzeyinde biter.`,
            `Sᵢ = Pᵢ ⊕ Cᵢ: S₃S₂S₁S₀ = ${msb(CLA.s)}, C₄ = ${CLA.c[4]} ⇒ sonuç ${CLA.c[4]}${msb(CLA.s)}₂ = ${CLA.sum}.`,
            `16 bit, iki düzey: t ≈ 4·2 = 8 kapı = ${CLA16} ns. Elde zincirli: 2·16 + 1 = 33 kapı = ${E3T} ns. Oran ≈ ${fmt(E3T / CLA16, 1)}.`,
          ],
          result: `${CLA_A} + ${CLA_B} = ${CLA.sum} (C₄ = 1, S = ${msb(CLA.s)}); öngörü denklemleri eldeyi zincir boyunca beklemeden verdi. 16 bitte gecikme ${E3T} ns’den ≈ ${CLA16} ns’ye iner; bedeli daha çok ve daha geniş kapıdır.`,
          verify: [CLA.sum, CLA_A + CLA_B, 0],
        },
      },
      { box: 'design', title: '32 bitlik toplayıcı–çıkarıcı', text: 'İster: 32 bitlik ikiye tümleyen toplayıcı–çıkarıcı; en kötü gecikme ≤ 120 ns; işaretli taşma bayrağı V de üretilecek. Kısıtlar: kapı başına 9 ns, kapılar en çok 4 girişli, kapı sayısı olabildiğince az. Elde zincirli yapı (≈ 65 kapı = 585 ns) yetmez; üç düzeyli tam öngörü sığar ama en çok kapıyı harcar. İpucu: 4 bitlik öngörülü blokları elde seçmeli ya da iki düzeyli öngörüyle birleştiren karma yapıları bir gecikme–kapı sayısı tablosunda karşılaştır. V = C₃₂ ⊕ C₃₁ için C₃₁’in de çıkarılması gerektiğini, çıkarmada B’yi tersleyen XOR katmanının da gecikmeye eklendiğini unutma.' },
      { box: 'read', text: 'M. Morris Mano, Michael D. Ciletti — *Digital Design*: ikilik toplayıcı–çıkarıcı, elde öngörü üreteci. John F. Wakerly — *Digital Design: Principles and Practices*: ikiye tümleyen aritmetik ve toplayıcı yapıları. David M. Harris, Sarah L. Harris — *Digital Design and Computer Architecture*: elde zincirli, öngörülü ve önek (prefix) toplayıcıların gecikme karşılaştırması.' },
      { recap: ['N = Σ dᵢ·rⁱ; n bit işaretsiz 0…2ⁿ − 1, ikiye tümleyen −2ⁿ⁻¹…2ⁿ⁻¹ − 1.', '−x = x̅ + 1, çünkü x + x̅ = 2ⁿ − 1; çıkarma A + B̅ + 1 ile aynı toplayıcıda yapılır.', 'Tam toplayıcı: S = A ⊕ B ⊕ C_gir (eşlik), C_çık = AB + C_gir(A ⊕ B) (çoğunluk).', 'C_n işaretsiz taşmayı, V = C_n ⊕ C_(n−1) işaretli taşmayı gösterir.', 'Elde zincirinde gecikme bit sayısıyla doğrusal artar; simülatörde bu gecikme yoktur.', 'Elde öngörüsü: Gᵢ = AᵢBᵢ, Pᵢ = Aᵢ ⊕ Bᵢ, Cᵢ₊₁ = Gᵢ + PᵢCᵢ açılarak eldeler paralel çıkar; gecikme O(n) yerine O(log n) büyür.'] },
      {
        check: [
          { q: '4 bitte −6 hangi desenle gösterilir?', a: `+6 = 0110 → tersi 1001 → +1 → ${toBin(-6, 4)}. Denetim: −8 + 2 = −6.` },
          { q: 'Tam toplayıcının C_çık ifadesi neden AB + AC + BC yerine AB + C(A ⊕ B) biçiminde kurulur?', a: 'A ⊕ B zaten toplam için üretilir; onu ikinci kez kullanmak kapı sayısını azaltır (iki yarım toplayıcı + bir VEYA). İki ifade aynı fonksiyondur.' },
          { q: '8 bitte 100 + 50 toplanıyor. İşaretli yorumda V kaç olur?', a: `150, +127 sınırını aşar; iki pozitifin toplamı negatif desen (${toBin(150, 8)} = ${sn(sval(150, 8))}) verir, V = 1.` },
          { q: 'Simülatörde iki bitlik toplayıcının girişini değiştirince LED’lerde bir an yanlış bir sonuç görür müsün?', a: 'Hayır. Kapı gecikmesi modellenmediği için çıkışlar aynı adımda son değerine yerleşir; gerçek devrede nanosaniyelik ara durumlar olur ama gözle de görülmez.' },
          { q: 'Elde öngörüsünde Pᵢ = Aᵢ ⊕ Bᵢ yerine Pᵢ = Aᵢ + Bᵢ (VEYA) kullanılsa eldeler değişir mi? Toplam?', a: 'Eldeler değişmez: Aᵢ = Bᵢ = 1 iken Gᵢ = 1 zaten elde üretir, VEYA’nın fazladan verdiği 1 sonucu etkilemez. Ama toplam Sᵢ = Aᵢ ⊕ Bᵢ ⊕ Cᵢ için XOR gerekir; VEYA ile kurulan P toplamda kullanılamaz.' },
          { q: '64 bitlik toplayıcıda basit gecikme modeliyle elde zincirli ve üç düzeyli öngörülü yapı kaçar kapı gecikmesi verir?', a: `Elde zincirli 2·64 + 1 = 129, öngörülü 4·⌈log₄ 64⌉ = 12 kapı gecikmesi; yaklaşık ${fmt(129 / 12, 1)} kat fark.` },
        ],
      },
    ],
  'l28-mux': [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Bir işlemcinin bellekten okuduğu her bayt, binlerce hücreden biri **adres kod çözücüsüyle** seçildiği için gelir. Bir FPGA’nın içindeki milyonlarca mantık hücresinin her biri aslında küçük bir **çoklayıcıdır**. Yonga üreticileri ise bütün bu mantığı birkaç temel hücreden, çoğunlukla NAND’den kurar. Bu ders üçünü birbirine bağlar.' },
      { h: 'Çoklayıcı (MUX): veri seçici' },
      { p: '2ⁿ veri girişinden birini n bitlik **seçme** girişine göre çıkışa aktarır. En küçüğü 2→1: S = 0 iken Y = D₀, S = 1 iken Y = D₁. Veri yolu paylaşımı, seri–paralel dönüşüm ve FPGA’lerin “arama tablosu” (LUT) hep çoklayıcıdır. Benzetme: tren makası. Makas (S) hangi raya dönükse o raydaki tren geçer. Benzetmenin bozulduğu yer: çoklayıcı veriyi “taşımaz”, çıkışı seçilen girişin mantık değerine **zorlar**; seçilmeyen girişler çıkışı hiç etkilemez.' },
      { p: '**İfadenin türetilmesi.** Y’nin 1 olduğu durumlar: (S = 0 ve D₀ = 1) ya da (S = 1 ve D₁ = 1). Her “ve” bir çarpım, “ya da” toplam olur: Y = S̅·D₀ + S·D₁. Bu bir çarpımlar toplamıdır (SOP). De Morgan kuralı (X + Y)̅ = X̅·Y̅’yi iki kez uygula: Y = ((Y)̅)̅ = ((S̅D₀)̅ · (SD₁)̅)̅. Yani her çarpım bir NAND, onları toplayan VEYA da bir NAND olur.' },
      { formula: 'Y = S̅·D₀ + S·D₁\n  = ( (D₀·S̅)̅ · (D₁·S)̅ )̅        (De Morgan)', where: 'İkinci satır yalnız NAND içerir: iki NAND çarpımları üretir, üçüncüsü bunları “VEYA”lar, dördüncüsü (girişleri birleştirilmiş) S̅’yi verir. Toplam **4 NAND = tek 74HC00**.' },
      { fig: muxFig, caption: 'NAND–NAND çoklayıcı. Çarpımların toplamı (SOP) biçimindeki her ifade, VE ve VEYA kapılarının tümü NAND ile değiştirilerek kurulabilir.' },
      { h: 'NAND evrenseldir' },
      { table: { head: ['İstenen', 'NAND ile', 'Kapı sayısı'], rows: [['DEĞİL A', '(A·A)̅', '1'], ['A·B', '((A·B)̅)̅: NAND + DEĞİL', '2'], ['A + B', '(A̅·B̅)̅: girişler terslenmiş NAND', '3'], ['A ⊕ B', 'ortak (A·B)̅ terimiyle', '4']] } },
      { p: '{DEĞİL, VE, VEYA} kümesi her Boole fonksiyonunu kurabildiğine ve üçü de NAND’den türetilebildiğine göre NAND **işlevsel olarak tamdır** (NOR da öyle). CMOS’ta NAND, VE’den daha az transistörle (4’e karşı 6) ve tek kademede yapılır; bu yüzden standart hücre kitaplıklarının temel taşıdır. VE’nin kendisi aslında NAND + evirici olarak üretilir: CMOS’ta doğal kapılar hep **tersleyen** kapılardır.' },
      { p: 'Her kombinasyonel fonksiyonun bir SOP biçimi vardır (doğruluk tablosundaki 1’lerin mintermlerini topla). SOP’u NAND–NAND’e çevirmek mekanik bir işlemdir: iki katlı VE–VEYA yapısında **bütün** kapıları NAND yap; tek harfli terimler (ör. + C) ikinci kata tersleyerek (C̅) girer. Tersi de geçerlidir: çarpımların toplamı yerine toplamların çarpımı (POS) yazılırsa NOR–NOR olur.' },
      { h: 'Kod çözücü (decoder)' },
      { formula: 'Y₀ = A̅₁·A̅₀    Y₁ = A̅₁·A₀    Y₂ = A₁·A̅₀    Y₃ = A₁·A₀', where: 'n giriş → 2ⁿ çıkış; her an **yalnız biri** etkindir ve çıkış numarası girişteki ikilik sayıya eşittir. Her çıkış bir **minterm**dir: kod çözücü + VEYA kapısı ile her fonksiyon kurulur. Bellek adres çözme ve 7 parçalı gösterge sürme tipik uygulamalardır.' },
      { table: { head: ['A₁', 'A₀', 'Y₀', 'Y₁', 'Y₂', 'Y₃'], rows: DEC_ROWS } },
      { p: 'Neden “yalnız biri”? İki farklı minterm en az bir değişkende ters değer ister; aynı anda ikisini de 1 yapacak giriş yoktur. Gerçek entegrelerde (74HC138, 74HC139) çıkışlar çoğunlukla **aktif düşüktür** (seçilen çıkış 0 olur) ve bir **etkinleştirme** (enable) girişi bulunur; etkinleştirme girişleri sayesinde iki 2→4 çözücüden bir 3→8 çözücü yapılır. Bu dersteki çözücü 74HC04 + 74HC08 ile kurulmuş aktif yüksek bir çözücüdür.' },
      { box: 'tip', text: '**Shannon açılımı:** F(S, x…) = S̅·F(0, x…) + S·F(1, x…). 2→1 çoklayıcının veri girişlerine sabit ya da değişken vererek her iki değişkenli fonksiyon elde edilir: D₀ = 1, D₁ = 0 → Y = S̅ (evirici); D₀ = 0, D₁ = B → Y = S·B (VE); D₀ = B, D₁ = 1 → Y = S + B (VEYA).' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: NAND’den XOR',
          q: 'Yalnız 2 girişli NAND kullanarak A ⊕ B kur ve doğruluk tablosuyla denetle. Neden 4 kapı yeter?',
          steps: ['Ortak terim: X = (A·B)̅. Bu terim A ve B’nin ikisi de 1 değilken 1’dir.', 'P = (A·X)̅, Q = (B·X)̅, Y = (P·Q)̅. De Morgan: Y = (A·X) + (B·X) = X·(A + B).', 'X·(A + B) = (A·B)̅·(A + B): “en az biri 1, ama ikisi birden değil” → XOR.', `Tablo (A B | X P Q Y): ${XOR_ROWS.map((r) => `${r[0]}${r[1]} | ${r.slice(2).join(' ')}`).join(' · ')}.`],
          result: `Y sütunu ${XOR_OK ? 'A ⊕ B ile birebir aynı' : 'XOR ile uyuşmuyor'}. Ortak X terimi hem P’ye hem Q’ya girdiği için ayrı iki evirici gerekmez: 4 NAND = tek 74HC00.`,
          verify: [XOR_OK ? 1 : 0, 1, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: 4→1 çoklayıcıyla üç değişkenli fonksiyon',
          q: `F(A, B, C) = Σm(${MUX_MT.join(', ')}) fonksiyonunu tek bir 4→1 çoklayıcıyla kur: seçme girişleri A (yüksek) ve B, C ise veri tarafına sabit, C ya da C̅ olarak verilecek.`,
          steps: ['A ve B sabitken F yalnız C’ye bağlı kalır; her seçme değeri için F(C = 0) ve F(C = 1) bulunur.', `AB = 00: m0, m1 → D₀ = ${MUX_D[0]}. AB = 01: m2, m3 → D₁ = ${MUX_D[1]}.`, `AB = 10: m4, m5 → D₂ = ${MUX_D[2]}. AB = 11: m6, m7 → D₃ = ${MUX_D[3]}.`, `Sekiz satırın hepsi denetlendi: ${MUX_CHECK ? 'uyuşuyor' : 'uyuşmuyor'}.`],
          result: `D₀…D₃ = ${MUX_D.join(', ')}. Bu, üç girişli XOR’dur (tam toplayıcının S çıkışı); n değişkenli fonksiyon 2ⁿ⁻¹→1 çoklayıcı ve bir eviriciyle kurulur.`,
          verify: [MUX_CHECK ? 1 : 0, 1, 0],
        },
      },
      {
        example: {
          title: 'Örnek 3: Shannon açılımıyla çoğunluk fonksiyonu',
          q: 'Üç girişli çoğunluk fonksiyonu M(A, B, C) (en az iki giriş 1 ise 1) 2→1 çoklayıcının seçmesine A verilerek kuruluyor. D₀ ve D₁’e hangi ifadeler bağlanmalı?',
          steps: ['A = 0 iken çoğunluk için B ile C’nin ikisi de 1 olmalı: M(0, B, C) = B·C.', 'A = 1 iken bir oy zaten var; B ya da C’den biri yeter: M(1, B, C) = B + C.', 'Shannon: M = A̅·(B·C) + A·(B + C). Sekiz satır tek tek denetlenir.'],
          result: `D₀ = B·C, D₁ = B + C; açılım sekiz satırda ${MAJ_OK ? 'doğrudur' : 'hatalıdır'}. Bu da tam toplayıcının elde çıkışıdır.`,
          verify: [MAJ_OK ? 1 : 0, 1, 0],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'De Morgan’da yalnız işlemi değiştirip değişkenleri terslememek: (A·B)̅ = A̅ + B̅’dir, A̅·B̅ değil. NAND–NAND dönüşümünde tek harfli bir terimi (ör. F = AB + C’deki C) ikinci kata terslemeden bağlamak da aynı hatadır.' },
      { box: 'mistake', text: 'Çoklayıcıda **statik tehlike (hazard)**: D₀ = D₁ = 1 iken S değişince, S̅ yolu bir kapı gecikmesi geç kaldığından çıkışta nanosaniyelik bir 0 darbesi oluşabilir. Çaresi fazlalık terim (D₀·D₁) eklemek ya da çıkışı saatle örneklemektir.' },
      { fig: hazardFig, caption: 'D₀ = D₁ = 1 iken S 1’den 0’a inince S·D₁ terimi hemen düşer, S̅·D₀ terimi ise eviricinin gecikmesi kadar geç yükselir: Y’de bir dilimlik 0 darbesi. S 0’dan 1’e çıkarken iki terim üst üste bindiğinden darbe yoktur. Gecikme ölçeği abartılmıştır.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Kapı gecikmesi **modellenmez**: bir giriş değişince bütün kapılar aynı adımda yeniden hesaplanır, bu yüzden yukarıdaki tehlike darbesi bu simülatörde oluşmaz ve osiloskopta görülmez. Gerçek bir 74HC00’da darbe yaklaşık bir kapı gecikmesi (5 V’ta ~10 ns) sürer; LED’de görülmez ama aynı sinyal bir flip-flop’un saat girişine giderse yanlış bir kenar sayılabilir. Simülatördeki kod çözücü de yeni girişe tek adımda yerleşir; gerçekte geçiş sırasında kısa süre iki çıkış birden etkin görünebilir.' },
      { h: 'Derinleşme: kanonik biçimler, en küçükleme ve tehlikesiz örtü' },
      { p: 'n değişkenli bir doğruluk tablosunun 2ⁿ satırı vardır; her satırın çıkışına 0 ya da 1 yazılabildiğinden **2^(2ⁿ)** farklı Boole fonksiyonu vardır. Kanonik SOP, çıkışın 1 olduğu mintermlerin toplamıdır (Σm); kanonik POS, çıkışın 0 olduğu maxtermlerin çarpımıdır (ΠM). İkisi de tektir ve doğruluk tablosunun birebir yazımıdır. Bu sayım, FPGA’lerin temel hücresini de açıklar: k girişli bir **arama tablosu** (LUT) 2ᵏ bitlik bir bellek ile 2ᵏ→1 çoklayıcıdan oluşur; bellek bitleri doğruluk tablosunun çıkış sütunu, girişler çoklayıcının seçme hatlarıdır. Bir LUT, k değişkenli fonksiyonların **hepsini** aynı gecikmeyle gerçekler.' },
      { table: { head: ['n (giriş)', 'Tablo satırı = LUT biti', 'Fonksiyon sayısı 2^(2ⁿ)', 'Eşdeğer MUX'], rows: FN_ROWS } },
      { p: '**Shannon açılımının ispatı.** F(S, x) = S̅·F(0, x) + S·F(1, x) eşitliğinde S yalnız iki değer alabilir. S = 0 konunca sağ taraf 1·F(0, x) + 0·F(1, x) = F(0, x), S = 1 konunca F(1, x) olur; iki durumda da sol tarafla aynıdır. Bir değişkenin bütün olası değerlerinde eşit olan iki Boole ifadesi özdeştir (tam tümevarım, perfect induction). Açılımı her değişkene art arda uygulamak kanonik SOP’u verir; çoklayıcı ağacı da bu açılımın donanımıdır.' },
      { p: '**En küçükleme.** Karnaugh haritası, tek bitte farklı iki mintermin XY + XY̅ = X ile birleşmesinin görsel biçimidir. Daha fazla büyütülemeyen gruplara **asal çarpan** (prime implicant), bir mintermi tek başına örten asal çarpana **zorunlu** (essential) denir. En küçük SOP, zorunlu asal çarpanlar ile kalan mintermleri en az terimle örten bir seçimden oluşur. Beş-altı değişkenden sonra harita kullanışsızlaşır; aynı işi tablolar üzerinde sistematik yapan **Quine–McCluskey** yöntemi ve onun sezgisel devamı Espresso, sentez araçlarının temelidir.' },
      { steps: ['**Statik-1 tehlike:** haritada komşu iki 1 hücresi **farklı** terimlerle örtülmüşse, aradaki değişken değişirken bir terim düşer, öteki bir kapı gecikmesi sonra yükselir; çıkışta kısa bir 0 darbesi oluşabilir.', '**Tarama:** her komşu 1 çifti için, ikisini birden örten bir terim var mı diye bakılır.', '**Çare:** açıkta kalan çifti örten asal çarpan eklenir. Bu, iki terimin **uzlaşma** terimidir: XY + X̅Z için YZ. Uzlaşma teoremi XY + X̅Z + YZ = XY + X̅Z olduğundan fonksiyon değişmez.', '**Sınır:** yöntem yalnız **tek** değişkenin değiştiği geçişleri korur. İki giriş aynı anda değişirse oluşan fonksiyon tehlikesi fazlalık terimle giderilemez; çözüm çıkışı saatle örneklemektir.'] },
      {
        example: {
          title: 'Örnek 4: Dört değişkenli en küçükleme ve tehlikesiz NAND–NAND',
          q: `F(A, B, C, D) = Σm(${KM_MT.join(', ')}) fonksiyonunu en küçük SOP biçimine indir, yalnız NAND kapılarıyla gerçekle (girişlerin yalnız doğru hâlleri mevcut) ve tek değişkenli geçişlerde statik-1 tehlike olup olmadığını denetle. Tehlike varsa gider; kapı sayısı nasıl değişir?`,
          steps: [
            'Haritada dörtlü gruplar: m0–m3 (A = B = 0) → A̅B̅; m3, m7, m11, m15 (C = D = 1) → CD; m0, m1, m8, m9 (B = C = 0) → B̅C̅. B̅D (m1, m3, m9, m11) de asal çarpandır, ama mintermleri öteki gruplarca zaten örtülür.',
            'Zorunluluk: m2 yalnız A̅B̅ ile, m7 ve m15 yalnız CD ile, m8 yalnız B̅C̅ ile örtülür; üç terim de zorunludur.',
            `Örtü F = A̅B̅ + CD + B̅C̅; 16 satırın hepsi denetlendi: ${KM_OK ? 'uyuşuyor' : 'uyuşmuyor'}.`,
            'NAND–NAND: A̅, B̅, C̅ için 3 evirici (girişleri birleştirilmiş NAND), her terim için bir 2 girişli NAND (3 kapı), toplayan bir 3 girişli NAND: toplam 7 kapı.',
            `Komşu 1 çiftleri tarandı; ortak terimi olmayan çift: ${KM_HZ.map(([v, w, x]) => `${toBin(v, 4)} ↔ ${toBin(w, 4)} (${x} değişirken)`).join(', ')}. Birinci hücreyi B̅C̅, ikincisini CD örtüyor.`,
            `B̅C̅ ile CD’nin uzlaşma terimi (C’ye göre) B̅D’dir. Eklenince açıkta kalan çift sayısı ${KM_HZ2.length}; fonksiyon ${KM_SAME ? 'değişmedi' : 'değişti'}. Kapı sayısı: 3 evirici + 4 iki girişli NAND + 1 dört girişli NAND = 8.`,
          ],
          result: 'En küçük biçim F = A̅B̅ + CD + B̅C̅ (7 NAND); tehlikesiz biçim F = A̅B̅ + CD + B̅C̅ + B̅D (8 NAND). Tek kapılık bedel, A = 1, B = 0, D = 1 iken C değişirken oluşabilecek 0 darbesini ortadan kaldırır.',
          verify: [KM_HZ.length - KM_HZ2.length, 1, 0],
        },
      },
      { box: 'design', title: 'BCD asal sayı göstergesi', text: 'İster: 4 bitlik BCD giriş (0–9) 2, 3, 5 ya da 7 ise yanan bir LED. Kısıtlar: yalnız 74HC00 (dört 2 girişli NAND) ve 74HC20 (iki 4 girişli NAND) kullanılacak; 10–15 kodları hiç gelmez; tek değişkenli geçişlerde statik-1 tehlike olmamalı; entegre sayısı en az olmalı. İpucu: önce farketmezleri gruplara katarak en küçük örtüyü bul, sonra komşu 1 çiftlerini tara; tehlikesiz örtünün entegre sayısını artırıp artırmadığına ve evirici olarak kaç NAND harcadığına bak.' },
      { box: 'read', text: 'M. Morris Mano, Michael D. Ciletti — *Digital Design*: Boole cebiri, Karnaugh haritaları, kod çözücüler ve çoklayıcılar. John F. Wakerly — *Digital Design: Principles and Practices*: Quine–McCluskey yöntemi, zamanlama tehlikeleri (hazards). Stephen Brown, Zvonko Vranesic — *Fundamentals of Digital Logic with VHDL Design*: FPGA arama tabloları ve mantık sentezi.' },
      { recap: ['2→1 MUX: Y = S̅·D₀ + S·D₁; 2ⁿ→1 için n seçme hattı.', 'SOP ifadesi De Morgan ile NAND–NAND biçimine çevrilir; NAND (ve NOR) işlevsel olarak tamdır.', 'n→2ⁿ kod çözücünün her çıkışı bir mintermdir; aynı anda yalnız biri etkindir.', 'Shannon açılımı: her fonksiyon bir değişkene göre iki alt fonksiyona bölünüp çoklayıcıyla birleştirilir.', 'Gecikme farkları statik tehlike doğurur; simülatörde gecikme olmadığından görülmez.', 'n değişkenin 2^(2ⁿ) fonksiyonu vardır; k girişli LUT = 2ᵏ bitlik bellek + 2ᵏ→1 MUX. En küçük SOP zorunlu asal çarpanlardan kurulur, statik-1 tehlike uzlaşma terimiyle giderilir.'] },
      {
        check: [
          { q: '4→1 çoklayıcının ifadesini yaz.', a: 'Y = S̅₁S̅₀·D₀ + S̅₁S₀·D₁ + S₁S̅₀·D₂ + S₁S₀·D₃: her veri girişi, seçme hatlarının bir mintermiyle çarpılır.' },
          { q: 'Yalnız NOR kapılarıyla A·B nasıl elde edilir, kaç kapı gerekir?', a: 'A·B = (A̅ + B̅)̅: iki NOR evirici olarak A̅ ve B̅’yi üretir, üçüncü NOR bunları birleştirir. 3 kapı.' },
          { q: 'Bir 2→4 kod çözücü ve bir VEYA kapısıyla F = A ⊕ B nasıl kurulur?', a: 'XOR’un 1 olduğu mintermler 01 ve 10’dur: F = Y₁ + Y₂.' },
          { q: 'Statik tehlikeyi gidermek için eklenen D₀·D₁ terimi fonksiyonu değiştirir mi?', a: 'Hayır. D₀·D₁ = 1 olan her durumda diğer terimlerden biri de zaten 1’dir (uzlaşma teoremi); terim yalnız S değişirken çıkışı 1’de tutar.' },
          { q: 'Üç değişkenli kaç farklı Boole fonksiyonu vardır? 3 girişli bir LUT bunlardan kaçını gerçekleyebilir?', a: '2^(2³) = 256. LUT’un 8 bellek biti doğruluk tablosunun çıkış sütunu olduğundan 256’sının hepsini, aynı gecikmeyle.' },
          { q: 'F = AB + A̅C’de B = C = 1 iken A değişirse statik-1 tehlike oluşabilir mi? Nasıl giderilir?', a: 'Evet: A = 1’de AB, A = 0’da A̅C örter; geçişi örten ortak terim yoktur. Uzlaşma terimi BC eklenir: F = AB + A̅C + BC; fonksiyon aynı kalır, geçiş boyunca BC = 1 çıkışı tutar.' },
        ],
      },
    ],
  'l28-mandal': [
      { h: 'Neden önemli?' },
      { p: 'Şimdiye kadarki devrelerin çıkışı yalnız **o anki** girişlere bağlıydı (kombinasyonel mantık). Ama bir hesap makinesi, bastığın ilk rakamı ikincisini yazarken hatırlamak zorundadır; bir sayacın bir önceki değeri bilmesi gerekir. Bellek gerekir. Bilgisayarındaki her yazmaç, işlemcinin önbelleğindeki her SRAM hücresi, bu derste kuracağın çapraz bağlı iki kapının bir türevidir.' },
      { h: 'SR mandal: iki kapı, bir bit' },
      { p: 'Bir kapının çıkışı diğerinin girişine **çapraz** bağlanırsa devre artık yalnız girişlerine değil **geçmişine** de bağlıdır. İki NOR ile: Q = (R + Q̅)̅, Q̅ = (S + Q)̅. S = R = 0 iken iki ayrı çözüm kendini destekler (Q = 1, Q̅ = 0 ya da tersi): devre **iki kararlıdır** (bistable).' },
      { p: '**Neden iki kararlı?** S = R = 0 iken her NOR bir evirici gibi davranır: Q = Q̅’nin tersi, Q̅ = Q’nun tersi. Art arda iki evirici bir halka kurar; halkada bir sinyal iki kez terslenip kendine döner ve kendini **destekler**. Q = 1 varsayımı Q̅ = 0 verir, bu da Q = 1’i doğrular; Q = 0 varsayımı da aynı şekilde tutarlıdır. Üçüncü bir çözüm (iki çıkış da yarı gerilimde) matematiksel olarak vardır ama dengesizdir: tepedeki bir bilye gibi en küçük itmeyle iki vadiden birine yuvarlanır. Bu dengesiz nokta aşağıda yarı kararlılığın kaynağıdır.' },
      { table: { head: ['S', 'R', 'Q⁺', 'Açıklama'], rows: [['0', '0', 'Q', 'Tut (bellek)'], ['1', '0', '1', 'Kur (set)'], ['0', '1', '0', 'Sil (reset)'], ['1', '1', 'Q = Q̅ = 0', '**Yasak**: tümleyenlik bozulur']] } },
      { p: '**Karakteristik denklemin türetilmesi.** Tablodaki Q⁺ sütununu S, R, Q’nun fonksiyonu olarak Karnaugh haritasına yaz; yasak satırlar (S = R = 1) farketmez sayılır. 1’ler: S = 1 olan iki satır ve S = 0, R = 0, Q = 1 satırı. Farketmezleri kullanarak S grubu büyür, geriye R̅·Q grubu kalır.' },
      { formula: 'Q⁺ = S + R̅·Q        (S·R = 0 koşuluyla)', where: 'Karakteristik denklem: sonraki durumu şimdiki durum ve girişler cinsinden verir. NAND ile kurulan mandalda girişler **aktif düşüktür** (S̅, R̅); yasak giriş 00’dır ve o durumda iki çıkış da 1 olur.' },
      { box: 'mistake', text: 'S = R = 1’den **aynı anda** 00’a dönmek. İki kapı da çıkışını 1 yapmak ister, sonra ikisi de 0…; gerçek devrede hangi kapı biraz hızlıysa o kazanır ve sonuç öngörülemez. Bu yüzden SR mandal tek başına nadiren kullanılır; D girişi S = D, R = D̅ yaparak yasak durumu yapısal olarak engeller.' },
      { h: 'Seviyeden kenara: D flip-flop' },
      { p: '**Kapılı D mandal** saat 1 iken **saydamdır** (Q, D’yi izler), 0 iken tutar. Saydamlık geri beslemeli devrelerde yarışa yol açar: Q’dan D’ye bir evirici bağlarsan, saat 1 olduğu sürece çıkış kapı gecikmesi hızında salınır. **Kenar tetiklemeli D flip-flop** ters fazda çalışan iki mandaldan oluşur (ana–uydu): ana mandal saat 0 iken D’yi izler, yükselen kenarda kilitlenir ve uydu o değeri Q’ya aktarır. Sonuç: Q yalnız **yükselen kenar anındaki** D’yi alır.' },
      { fig: dffFig, caption: 'Kenar tetiklemeli D flip-flop: D saat periyodu içinde değişse de Q yalnız her yükselen kenarda güncellenir (Q⁺ = D).' },
      { fig: latchFig, caption: 'Aynı D ve saat için kapılı mandal ile flip-flop: mandal saat 1 iken D’deki her değişikliği geçirir (pembe), flip-flop yalnız yükselen kenardan hemen önceki değeri alır ve bir sonraki kenara kadar tutar (mavi).' },
      { p: 'Benzetme: flip-flop, fotoğraf makinesinin deklanşörüdür; yalnız tıklandığı anı kaydeder. Kapılı mandal ise açık kalan bir penceredir; açık olduğu sürece dışarıda olan her şey içeri girer. Benzetmenin bozulduğu yer: deklanşör anı sıfır sürelidir, flip-flop ise kenar çevresinde kısa bir pencere boyunca D’nin **sabit** kalmasını ister.' },
      { formula: 't_kur (setup):  D kenardan ÖNCE en az bu kadar sabit kalmalı\nt_tut (hold):   D kenardan SONRA en az bu kadar sabit kalmalı\nf_max = 1 / (t_cq + t_mantık + t_kur)', where: 't_cq: saat kenarından Q’nun değişmesine kadar geçen süre; t_mantık: iki flip-flop arasındaki kapıların toplam gecikmesi. 74HC74 (≈ 5 V) için mertebeler: t_kur ≈ 15–20 ns ve t_tut ≈ 0–3 ns (veri sayfasının garanti ettiği en küçük değerler; tipik değerler daha küçüktür), saat→Q gecikmesi tipik t_cq ≈ 15–20 ns (en kötü durumda bunun iki katından fazla). İki flip-flop arasındaki kombinasyonel mantık ne kadar uzunsa saat o kadar yavaş olmak zorundadır.' },
      { p: '**f_max’ın türetilmesi.** Bir kenarda kaynak flip-flop’un çıkışı t_cq sonra değişir; bu değişiklik mantıktan t_mantık sonra hedef flip-flop’un D girişine varır; hedef de bir sonraki kenardan t_kur önce sabit veri ister. Bu üç süre bir saat periyoduna sığmalıdır: T ≥ t_cq + t_mantık + t_kur. Tutma koşulu ise ters yöndedir: aynı kenarın yol açtığı yeni veri, hedefe t_tut’tan önce varmamalıdır (t_cq + t_mantık,min ≥ t_tut); bu koşul saat frekansından **bağımsızdır**, saati yavaşlatmak tutma ihlalini düzeltmez.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: NAND mandalda giriş dizisi',
          q: `Aktif düşük NAND SR mandal başlangıçta Q = 0’dır. Girişlere sırayla (S̅, R̅) = ${L_SEQ.map(([s, r]) => `${s}${r}`).join(', ')} uygulanıyor. Her adımdan sonra Q ve Q̅ ne olur?`,
          given: ['Q = (S̅·Q̅)̅', 'Q̅ = (R̅·Q)̅'],
          steps: ['NAND’in bir girişi 0 ise çıkışı kesin 1’dir; bu yüzden aktif düşük girişlerde 0 “komut”, 1 “dokunma” demektir.', ...L_SEQ.map(([s, r], i) => `Adım ${i + 1}: S̅R̅ = ${s}${r} → Q = ${L_OUT[i][0]}, Q̅ = ${L_OUT[i][1]}${s && r ? ' (tut)' : !s && !r ? ' (yasak giriş)' : !s ? ' (kur)' : ' (sil)'}.`)],
          result: `Son adımda Q = ${L_OUT.at(-1)[0]}, Q̅ = ${L_OUT.at(-1)[1]}: iki çıkış eşit, tümleyenlik bozuldu. Bu durumdan iki giriş aynı anda 1’e dönerse sonuç kapıların hız farkına kalır.`,
          verify: [L_OUT.at(-1)[0] + L_OUT.at(-1)[1], 2, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: Saat hızı sınırı',
          q: `İki 74HC74 arasında ${F_NG} kapı katmanı var (her biri ${TG} ns). t_cq = ${F_TCQ} ns, t_kur = ${F_TSU} ns. En yüksek saat frekansı nedir? 10 MHz’de ne kadar zaman payı kalır?`,
          given: [`t_cq = ${F_TCQ} ns`, `t_mantık = ${F_NG} · ${TG} ns`, `t_kur = ${F_TSU} ns`],
          steps: [`t_mantık = ${F_NG} · ${TG} = ${F_NG * TG} ns.`, `T_min = ${F_TCQ} + ${F_NG * TG} + ${F_TSU} = ${F_T} ns.`, `f_max = 1 / ${F_T} ns ≈ ${fmt(F_MAX, 1)} MHz.`, `10 MHz’de T = 100 ns; pay = 100 − ${F_T} = ${F_SLACK} ns.`],
          result: `f_max ≈ ${fmt(F_MAX, 1)} MHz; 10 MHz güvenlidir ve ${F_SLACK} ns pay kalır. Mantığa bir katman daha eklemek payı ${F_SLACK - TG} ns’ye indirir.`,
          verify: [F_MAX, 1000 / 61, 1e-9],
        },
      },
      {
        example: {
          title: 'Örnek 3: Yarı kararlılık ve eşzamanlayıcı',
          q: `Saatle ilişkisiz bir sinyal tek bir flip-flop’a giriyor. Örnek değerler: τ = ${fmt(M_TAU, 1)} ns, pencere T_w = ${fmt(M_TW, 1)} ns, saat ${M_FC / 1e6} MHz, veri değişimi ${M_FD / 1e6} MHz, çözülmeye ayrılan süre ${M_TR} ns. Arızalar arası ortalama süre (MTBF) nedir? İkinci bir flip-flop eklenince ne olur?`,
          given: ['MTBF = e^(t_r/τ) / (T_w · f_saat · f_veri)'],
          steps: [`Payda: T_w · f_saat · f_veri = ${fmt(M_TW, 1)}·10⁻⁹ · 10⁷ · 10⁶ = ${fmt(M_TW * 1e-9 * M_FC * M_FD, 0)} s⁻¹: saniyede bu kadar örnekleme pencerenin içine düşer.`, `Pay: e^(${M_TR} / ${fmt(M_TAU, 1)}) = e^${M_TR / M_TAU} ≈ ${fmt(Math.exp(M_TR / M_TAU), 0)}.`, `MTBF ≈ ${fmt(M_MTBF, 1)} s.`, `İkinci flip-flop çözülmeye bir saat periyodu (${1e9 / M_FC} ns) daha ekler: üs ${M_TR2 / M_TAU} olur.`],
          result: `Tek flip-flop’la yaklaşık her ${fmt(M_MTBF, 0)} s’de bir arıza; eşzamanlayıcıyla MTBF ≈ 10^${Math.round(M_LOG2)} s, evrenin yaşından çok büyük. Değerler gösterim içindir; gerçek τ ve T_w veri sayfasından ya da ölçümden alınır.`,
          verify: [M_MTBF, Math.exp(10) / 1000, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Flip-flop’u “saat 1 iken çalışır” sanmak. Kenar tetiklemeli flip-flop saat **seviyesiyle** ilgilenmez; saat 1’de beklerken D’yi değiştirmek hiçbir şey yapmaz. Diğer yaygın hata: kullanılmayan CLR̅ ve PRE̅ girişlerini boşta bırakmak. Bunlar aktif düşüktür; gürültü onları 0’a çekerse flip-flop kendiliğinden silinir ya da kurulur, bu yüzden VCC’ye bağlanırlar.' },
      { box: 'tip', text: '**Yarı kararlılık (metastability):** D, kurulma–tutma penceresinde değişirse ana mandal iki kararlı nokta arasındaki dengesiz noktaya düşebilir; çıkış bir süre geçersiz seviyede kalır ve üstel olarak birine çözülür (zaman sabiti τ aileye göre onlarca ps ile birkaç ns arasıdır). Saatle ilişkisiz (asenkron) girişler bu yüzden art arda **iki flip-flop’tan** (eşzamanlayıcı) geçirilir: MTBF ∝ e^(t_bekleme/τ).' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Simülatördeki 74HC74 idealdir: yükselen kenarda D’nin kenardan hemen önceki çözümdeki seviyesini alır; kurulma/tutma süreleri, saat→Q gecikmesi ve yarı kararlılık **modellenmez**. Kapılar da gecikmesizdir; NOR mandalda iki kapının hız farkı olmadığından S = R = 1’den aynı anda çıkışın rastgele sonucu gerçekçi biçimde canlandırılmaz, bu yüzden anahtarları tek tek değiştir. Boşta bırakılan CLR̅/PRE̅ simülatörde etkisiz (1) sayılır, gerçekte sayılmaz. CLR̅ ve PRE̅ birlikte 0 olursa simülatör CLR̅’ye öncelik verip Q = 0 yapar; gerçek 74HC74’te bu durumda Q ve Q̅ ikisi de 1 olur.' },
      { h: 'Derinleşme: saat kayması, tutma payı ve yarı kararlılığın dinamiği' },
      { p: 'Gerçek bir yongada saat kenarı bütün flip-flop’lara aynı anda ulaşmaz; iki flip-flop arasındaki varış farkına **saat kayması** (clock skew) δ denir. δ > 0, yakalayan (hedef) flip-flop’un saatinin gönderenden daha geç geldiğini gösterir. f_max türetmesindeki periyot ve tutma koşulları bu durumda şöyle genelleşir:' },
      { formula: 'Kurulma:  T ≥ t_cq,max + t_mantık,max + t_kur − δ\nTutma:    t_cq,min + t_mantık,min ≥ t_tut + δ', where: 'δ: yakalayan flip-flop’un saatinin, gönderenin saatine göre gecikmesi. En kötü durum çözümlemesi kurulmada en **uzun**, tutmada en **kısa** yolu kullanır.' },
      { p: '**Türetme.** Gönderen kenar t = 0’da, yakalayan kenar T + δ’da olur. Yeni veri en geç t_cq,max + t_mantık,max anında varır ve T + δ − t_kur’dan önce oturmuş olmalıdır: birinci eşitsizlik. Aynı t = 0 kenarının tetiklediği yeni veri ise en erken t_cq,min + t_mantık,min anında varır; yakalayan flip-flop’un o kenarı δ anındadır ve eski verinin δ + t_tut’a kadar korunması gerekir: ikinci eşitsizlik. Pozitif kayma kurulmaya **yardım eder**, tutmaya **zarar verir**. Kaydırmalı yazmaç gibi arada hiç mantık bulunmayan zincirler bu yüzden tutma ihlaline en yatkın yollardır. Statik zamanlama çözümlemesi (STA) araçları bu iki eşitsizliği yongadaki milyonlarca yol için kurar ve her yolun payını (slack) raporlar.' },
      { p: '**Yarı kararlılığın üstel çözülmesi.** Çapraz bağlı iki evirici, dengesiz noktanın çevresinde doğrusallaştırılırsa her biri geçiş iletkenliği g_m ve yük sığası C olan bir kazanç katıdır. İki çıkış arasındaki küçük fark v için pozitif geri besleme C·dv/dt = g_m·v verir; çözümü v(t) = v₀·e^(t/τ), τ = C/g_m’dir. Çıkışın geçerli bir mantık seviyesine (V_e) ulaşması t = τ·ln(V_e/v₀) sürer: başlangıç farkı v₀ ne kadar küçükse, yani veri kenara ne kadar yakın değiştiyse çözülme o kadar uzar. v₀ kabaca veri değişimi ile kenar arasındaki zaman farkıyla orantılı olduğundan, t_r süresi içinde çözülmeme olasılığı ∝ e^(−t_r/τ) çıkar; saniyedeki “pencereye düşen” örnekleme sayısı T_w·f_saat·f_veri ile çarpılınca Örnek 3’teki MTBF = e^(t_r/τ)/(T_w·f_saat·f_veri) bulunur. Logaritmik eksende bu bir doğrudur:' },
      { fig: mtbfPlot, caption: `Örnek 3’ün değerleriyle (τ = ${fmt(M_TAU, 1)} ns, T_w = ${fmt(M_TW, 1)} ns, ${M_FC / 1e6} MHz saat, ${M_FD / 1e6} MHz veri) log₁₀ MTBF, t_r’nin doğrusal fonksiyonudur: her τ·ln 10 ≈ ${fmt(M_TAU * Math.LN10, 2)} ns ek süre MTBF’yi 10 kat büyütür.` },
      { p: 'τ teknolojiye bağlıdır: küçük transistörlerde C küçülüp g_m büyüdüğünden τ onlarca pikosaniyeye iner, ama saat frekansı da yükseldiği için eşzamanlayıcı ihtiyacı ortadan kalkmaz. Kurulma/tutma pencereleri, saat kayması ve yarı kararlılık simülatörde modellenmez; bu bölümdeki hesaplar kâğıt üzerindedir.' },
      {
        example: {
          title: 'Örnek 4: Saat kaymasıyla kurulma ve tutma payı',
          q: `Gönderen flip-flop’un saat→Q gecikmesi ${SK.tcqMin}–${SK.tcqMax} ns; hedefte t_kur = ${SK.tsu} ns, t_tut = ${SK.th} ns. Aradaki mantığın en uzun yolu ${SK.nMax} kapı (kapı başına ${TG} ns), en kısa yolu doğrudan bir bağlantıdır (0 ns). Hedefin saati ${SK.skew} ns geç geliyor. En yüksek saat frekansını ve tutma payını bul; kayma en çok kaç ns olabilir?`,
          given: [`t_cq = ${SK.tcqMin}…${SK.tcqMax} ns`, `t_kur = ${SK.tsu} ns, t_tut = ${SK.th} ns`, `δ = +${SK.skew} ns`],
          steps: [
            `En uzun yol: t_cq,max + t_mantık,max = ${SK.tcqMax} + ${SK.nMax}·${TG} = ${SK.tcqMax + SK.nMax * TG} ns.`,
            `Kurulma: T ≥ ${SK.tcqMax + SK.nMax * TG} + ${SK.tsu} − ${SK.skew} = ${SK_T} ns ⇒ f_max ≈ ${fmt(SK_F, 2)} MHz. Kayma olmasaydı T ≥ ${SK_T + SK.skew} ns, f_max ≈ ${fmt(1000 / (SK_T + SK.skew), 2)} MHz.`,
            `Tutma: t_cq,min + 0 = ${SK.tcqMin} ns ≥ t_tut + δ = ${SK.th + SK.skew} ns ⇒ pay ${SK_HOLD} ns.`,
            `Sınır: δ ≤ t_cq,min − t_tut = ${SK_SKEW_MAX} ns. Daha büyük kaymada kısa yola tampon (gecikme) eklenir; saati yavaşlatmak tutma ihlalini düzeltmez.`,
          ],
          result: `f_max ≈ ${fmt(SK_F, 1)} MHz, tutma payı yalnız ${SK_HOLD} ns. Kayma kurulma koşulunu ${SK.skew} ns rahatlattı, aynı ${SK.skew} ns’yi tutma payından aldı.`,
          verify: [SK_T, 66, 0],
        },
      },
      { box: 'design', title: 'Asenkron girişler için eşzamanlayıcı', text: 'İster: 16 MHz saatli bir mikrodenetleyiciye bir mekanik buton ve 1 kHz’e kadar değişen asenkron bir sensör sinyali girecek; her giriş için MTBF ≥ 1000 yıl olmalı. Kısıtlar: veri sayfası τ = 0,3 ns ve T_w = 0,05 ns veriyor; flip-flop başına t_cq + t_kur ≈ 10 ns harcanıyor. İpucu: MTBF formülünde t_r’yi “periyot − (t_cq + t_kur)” al ve kaç flip-flop gerektiğini bul; sonra sıcaklık ve besleme gerilimiyle τ’nun büyüyebileceğini hesaba katarak pay bırak. Butonun sıçramasını (bounce) eşzamanlamadan ayrı bir sorun olarak çöz.' },
      { box: 'read', text: 'John F. Wakerly — *Digital Design: Principles and Practices*: mandallar, flip-flop’lar, zamanlama parametreleri, eşzamanlayıcı hatası ve yarı kararlılık. M. Morris Mano, Michael D. Ciletti — *Digital Design*: mandal ve flip-flop yapıları. Jan M. Rabaey, Anantha Chandrakasan, Borivoje Nikolić — *Digital Integrated Circuits: A Design Perspective*: ardışıl devrelerin zamanlaması ve saat kayması.' },
      { recap: ['Çapraz bağlı iki NOR/NAND iki kararlıdır: iki evirici halkası kendini destekler, 1 bit saklar.', 'SR mandal: Q⁺ = S + R̅·Q; NOR’da 11, NAND’de 00 yasaktır.', 'Kapılı D mandal saat seviyesi boyunca saydam, D flip-flop yalnız kenardaki D’yi alır: Q⁺ = D.', 'T ≥ t_cq + t_mantık + t_kur; tutma koşulu saat frekansından bağımsızdır.', 'Kurulma/tutma penceresi çiğnenirse yarı kararlılık; asenkron girişler çift flip-flop’la eşzamanlanır. Simülatörde bu etkiler yoktur.', 'Saat kaymasıyla T ≥ t_cq + t_mantık + t_kur − δ ve t_cq,min + t_mantık,min ≥ t_tut + δ; yarı kararlılık e^(t/τ) ile, τ = C/g_m zaman sabitiyle çözülür.'] },
      {
        check: [
          { q: 'NOR mandalda S = 0, R = 0 iken Q’nun değeri neye bağlıdır?', a: 'Yalnız geçmişe: en son hangi giriş etkin olduysa (S ise 1, R ise 0) o değer tutulur. Q⁺ = S + R̅·Q = Q.' },
          { q: 'Bir D flip-flop’un Q̅ çıkışı D’ye bağlanıyor. Saat 2 kHz ise Q’nun frekansı kaç olur, neden?', a: '1 kHz. Her yükselen kenarda Q terslenir; iki kenarda bir tam periyot oluşur. Kapılı mandalla aynı bağlantı saat 1 iken salınırdı.' },
          { q: 'Tutma (hold) ihlali olan bir devrede saat frekansını yarıya indirmek sorunu çözer mi?', a: 'Hayır. Tutma koşulu aynı kenarın tetiklediği yolun en kısa gecikmesiyle ilgilidir, periyot denklemde yoktur. Çözüm yola gecikme eklemektir.' },
          { q: 'Eşzamanlayıcıdaki ikinci flip-flop MTBF’yi neden toplama değil çarpma etkisiyle büyütür?', a: 'Çözülme süresi bir periyot uzar ve MTBF bu süreye üstel bağlıdır: e^((t + T)/τ) = e^(t/τ)·e^(T/τ).' },
          { q: 'Yakalayan flip-flop’un saati gönderenden 3 ns önce gelirse (δ = −3 ns) kurulma ve tutma koşulları nasıl etkilenir?', a: 'Kurulmada −δ terimi +3 ns olur: gereken periyot 3 ns uzar, f_max düşer. Tutma koşulu t_cq,min + t_mantık,min ≥ t_tut − 3 ns olur, yani rahatlar. Negatif kayma tutmaya yardım eder, kurulmaya zarar verir.' },
          { q: 'τ = 0,5 ns iken MTBF’yi 1000 kat büyütmek için çözülmeye kaç ns daha ayırmak gerekir?', a: `MTBF ∝ e^(t_r/τ): Δt = τ·ln 1000 = 0,5 × ${fmt(Math.log(1000), 2)} ≈ ${fmt(0.5 * Math.log(1000), 2)} ns.` },
        ],
      },
    ],
  'l28-kaydirma': [
      { h: 'Neden önemli?' },
      { p: 'Bir Arduino’nun 20 kadar bacağı vardır; 64 LED’li bir matrisi ya da 16 röleyi doğrudan süremez. Çözüm, veriyi **tek tel üzerinden bit bit** gönderip karşı tarafta paralel bir bayta çevirmektir: kaydırmalı yazmaç. USB, SPI, UART, Ethernet gibi bütün seri haberleşme hatlarının iki ucunda da bu yapı vardır. Aynı zincir, çıkışı girişine geri bağlanınca da hiç kapı harcamadan sayıcıya dönüşür.' },
      { h: 'Kaydırmalı yazmaç' },
      { p: 'n flip-flop **aynı saate** bağlanır ve her birinin Q çıkışı bir sonrakinin D girişine verilir: Dᵢ = Qᵢ₋₁. Her yükselen kenarda bütün bitler aynı anda bir kat ilerler; seri girişteki bit Q₀’a girer, Qₙ₋₁’deki bit dışarı düşer. Bütün katlar kenardan **önceki** değerleri örneklediği için veri tek kenarda yalnız bir kat ilerler.' },
      { p: '**Neden bir kenarda yalnız bir kat?** Kenar anında Q₀ yeni değerini almaya başlar, ama bu değişiklik Q₁’in D girişine ancak t_cq sonra ulaşır. Q₁ ise kenardan sonra yalnız t_tut kadar sabit veri ister. t_cq > t_tut olduğu sürece Q₁ eski Q₀’ı yakalar ve veri “iki kat birden” atlamaz. Kapılı mandallarla aynı zincir kurulsaydı, saat 1 olduğu sürece veri bütün katlardan süzülüp geçerdi: kaydırma yazmacı kenar tetiklemeli flip-flop gerektirir.' },
      { table: { head: ['Tür', 'Giriş → çıkış', 'Kullanım'], rows: [['SISO', 'seri → seri', 'Gecikme hattı (n saat)'], ['SIPO', 'seri → paralel', 'Çıkış çoğaltma: 74HC595, UART alıcı'], ['PISO', 'paralel → seri', 'Giriş çoğaltma: 74HC165, UART verici'], ['PIPO', 'paralel → paralel', 'Yazmaç (register)']] } },
      { p: '**74HC595** 8 bitlik SIPO yazmaç + 8 bitlik **çıkış mandalıdır**: SRCLK her kenarda kaydırır, RCLK kenarı kaydırılan baytı çıkışlara aktarır; böylece kaydırma sürerken çıkışlar titremez. n bitin yüklenmesi n saat kenarı sürer. İkilik sayıda sola kaydırma ×2, sağa kaydırma ÷2 demektir.' },
      { fig: sipoFig, caption: `Dört bitlik SIPO yükleme: seri girişe sırayla ${SIPO_SEND.join(', ')} verilir, SER her bit için saat 0 iken değişir. Dört yükselen kenardan sonra paralel çıkışlar Q₀…Q₃ = ${SIPO_TRACE.at(-1).join(' ')} olur: ilk gönderilen bit en uzağa (Q₃) gider.` },
      { h: 'Geri beslemeli yazmaç: halka ve Johnson sayıcı' },
      { p: 'Seri giriş yerine zincirin kendi çıkışı geri verilirse yazmaç dışarıdan veri almadan durumlar arasında döner: bir **sayıcı** olur. Geri beslenen sinyal Qₙ₋₁ ise içerideki desen olduğu gibi dolaşır (**halka sayıcı**). Qₙ₋₁’in **tersi** verilirse desen her turda terslenir ve tur iki katına çıkar (**Johnson**, bükülü halka).' },
      { formula: 'Halka sayıcı:    D₀ = Qₙ₋₁     →  n durum (tek 1 dolaşır)\nJohnson sayıcı:  D₀ = Q̅ₙ₋₁    →  2n durum,   f_Q = f_saat / (2n)', where: 'Johnson (bükülü halka) sayıcıda önce 1’ler sonra 0’lar dolar: 0000 → 1000 → 1100 → 1110 → 1111 → 0111 → 0011 → 0001 → 0000 (soldan sağa Q₀ Q₁ Q₂ Q₃). Her çıkış %50 görev oranlı kare dalgadır ve komşu çıkışlar bir saat periyodu (360°/2n) kaymıştır.' },
      { p: '**2n’nin türetilmesi.** 0…0’dan başla. D₀ = Q̅ₙ₋₁ = 1 olduğu sürece her kenarda soldan bir 1 girer; n kenar sonra yazmaç 1…1 olur. Artık Q̅ₙ₋₁ = 0 ve n kenar boyunca 0’lar girer; yazmaç yeniden 0…0’a döner. Tur n + n = 2n kenar sürer. Her çıkış n kenar 1, n kenar 0 kaldığından görev oranı tam %50’dir ve frekansı f_saat / 2n’dir.' },
      { fig: johnsonFig, caption: '4 bitlik Johnson sayıcı: 8 saat kenarında bir tur. Ardışık durumlar yalnız **bir bitte** farklıdır; her durum iki girişli tek bir VE kapısıyla hatasız çözülür.' },
      { box: 'tip', text: 'n flip-flop ile ikilik sayıcı 2ⁿ, Johnson 2n, halka n durum sayar. Johnson ve halka sayıcılar durum başına daha çok flip-flop harcar ama çözme mantığı çok basittir ve çıkışlarında kısa hatalı darbe (glitch) olmaz. CD4017, çözücüsü içinde 5 katlı bir Johnson sayıcıdır.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: SIPO’ya bir nibble yüklemek',
          q: `Dört katlı SIPO yazmaç boş (0000). Yükleme bitince paralel çıkışlarda Q₀ Q₁ Q₂ Q₃ = ${SIPO_WORD.join(' ')} görmek istiyorsun. Bitleri hangi sırayla göndermelisin, her kenardan sonra yazmaçta ne vardır?`,
          steps: ['İlk giren bit her kenarda bir kat ilerler ve en çok yolu o gider; dördüncü kenarda Q₃’e varır. Demek ki ilk önce Q₃’e gidecek bit gönderilir.', `Gönderim sırası: ${SIPO_SEND.join(', ')} (Q₃, Q₂, Q₁, Q₀ için).`, ...SIPO_TRACE.map((r, i) => `${i + 1}. kenardan sonra Q₀…Q₃ = ${r.join(' ')}.`)],
          result: `Dört kenar sonra yazmaç ${SIPO_TRACE.at(-1).join(' ')}. Ara kenarlarda çıkışlar anlamsız desenlerden geçer; 74HC595’teki çıkış mandalı (RCLK) tam bu ara durumları gizlemek içindir.`,
          verify: [SIPO_TRACE.at(-1).join('') === SIPO_WORD.join('') ? 1 : 0, 1, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: Üç bitlik Johnson sayıcı',
          q: `Üç flip-flop’la Johnson sayıcı kuruluyor, saat ${J3_F} Hz. Durum sırasını yaz, bir çıkışın frekansını bul ve her durumu tek başına seçen iki girişli VE terimini belirle.`,
          steps: [`Durumlar (Q₀Q₁Q₂): ${J3.map(jName).join(' → ')} → ${jName(J3[0])}; toplam ${J3.length} = 2·3 durum.`, `f_Q = ${J3_F} / (2·3) = ${J3_FQ} Hz.`, 'Ardışık iki durum tek bitte farklı olduğundan, her durumu döngüdeki diğerlerinden ayırmaya iki bit yeter.', `Çözücü terimleri: ${J3_DEC.join(' · ')}.`],
          result: `Altı durum, her çıkış ${J3_FQ} Hz ve %50 görev oranında; her durum iki girişli tek bir VE kapısıyla çözülür (ikilik sayıcıda üç bitin hepsine bakmak gerekirdi).`,
          verify: [J3_FQ, 10, 0],
        },
      },
      {
        example: {
          title: 'Örnek 3: Kullanılmayan durumlar ve kendini düzeltme',
          q: `Üç bitlik Johnson sayıcının 8 olası durumundan ${J3_UNUSED.length} tanesi döngüde yok. Gürültü sayıcıyı ${jName(J3_UNUSED[0])} durumuna atarsa ne olur? D₁ = Q₀ yerine D₁ = Q₀·(Q₁ + Q̅₂) kullanılırsa ne değişir?`,
          steps: [`Kullanılmayanlar: ${J3_UNUSED.map(jName).join(', ')}.`, `Standart geri beslemeyle: ${J3_BAD.path.map(jName).join(' → ')} → ${J3_BAD.back}: ${J3_BAD.path.length} durumluk asalak döngü, ana döngüye hiç dönmez.`, `Değiştirilmiş D₁ ile ana döngü ${J3_FIX_MAIN ? 'aynen korunur' : 'bozulur'} (her ana durumda Q₁ + Q̅₂ = 1 ya da Q₀ = 0).`, `Değiştirilmiş D₁ ile: ${J3_FIXPATH.map(jName).join(' → ')}.`],
          result: `Düzeltilmiş sayıcı en çok iki kenarda ana döngüye girer: tek bir VE ve bir VEYA kapısı (Q̅₂ için Q₂’nin Q̅ çıkışı hazırdır) ile kendini düzelten Johnson sayıcı elde edilir.`,
          verify: [J3_FIX_MAIN && J3_FIXPATH.some((s) => jName(s) === '000') ? 1 : 0, 1, 0],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Kullanılmayan durumları unutmak. 4 bitlik Johnson sayıcının 16 durumundan 8’i döngü dışındadır (ör. 0101); gürültüyle oraya düşen sayıcı **ikinci bir 8’li döngüde** kalır. Gerçek tasarımda sıfırlama girişi ya da kendini düzelten geri besleme eklenir. Ayrıca gerçek zincirde t_cq > t_tut olmalıdır; saat katlara farklı zamanda ulaşırsa (saat kayması) veri bir kenarda iki kat atlayabilir. Simülatörde saat ideal olduğundan bu görülmez.' },
      { box: 'mistake', text: 'Bit sırasını ters göndermek. SIPO’da ilk gönderilen bit en son kata gider; Arduino’nun shiftOut() fonksiyonunda MSBFIRST / LSBFIRST seçimi tam olarak budur. Halka sayıcıyı 0000’dan başlatmak da yaygın bir hatadır: dolaşacak 1 yoktur, önce bir bit ön yüklenmelidir (PRE̅ ile).' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Dört 74HC74 ideal flip-flop’tur: aynı kenarda hepsi kenardan önceki çözümdeki D seviyesini alır, yani simülatörde t_cq ile t_tut yarışı ve saat kayması **yoktur**; zincir her zaman doğru kaydırır. Saat, sinyal jeneratörünün kare dalgasıdır ve kenarlar simülasyonun zaman adımında algılanır. Flip-flop’lar açılışta 0 ile başlar; gerçek entegre açılışta rastgele bir durumda uyanabilir, bu yüzden gerçek devrede CLR̅ ile sıfırlama yapılır. Parça listesinde ayrıca hazır bir 74HC595 de bulunur.' },
      { h: 'Derinleşme: doğrusal geri beslemeli kaydırmalı yazmaç (LFSR)' },
      { p: 'Johnson sayıcı geri beslemede yalnız bir evirici kullanıyordu. Geri beslemeye birkaç katın **XOR**’u verilirse yazmaç, n flip-flop’la **2ⁿ − 1** uzunlukta, rastgele görünen bir bit dizisi üretebilir. Bu yapıya doğrusal geri beslemeli kaydırmalı yazmaç (LFSR, linear feedback shift register) denir. Sözde rastgele dizi (PRBS) üreteçleri, CRC hata denetimi, haberleşmedeki veri karıştırıcılar (scrambler) ve yonga içi kendi kendini sınama (BIST) devrelerinin hepsi LFSR’dir; üstelik tek bir XOR kapısıyla 4 bitte 15, 16 bitte 65 535 durumlu bir sayıcı elde edilir.' },
      { p: '**Doğrusallık ve durum matrisi.** XOR, yalnız 0 ve 1’den oluşan GF(2) cisminde toplamadır (çarpma VE’dir). Kaydırma ve XOR doğrusal işlemler olduğundan sonraki durum, şimdiki durum vektörünün sabit bir matrisle çarpımıdır: s⁺ = M·s (mod 2). Doğrusal bir dönüşüm sıfırı sıfıra götürür (M·0 = 0): yazmaç 0…0 durumuna düşerse orada **kilitlenir**. Geriye 2ⁿ − 1 sıfırdan farklı durum kalır; en uzun döngü bunların hepsini dolaşır.' },
      { formula: 'D₀ = Q_{t₁} ⊕ Q_{t₂} ⊕ …        s⁺ = M·s  (mod 2)\nEn uzun periyot 2ⁿ − 1   ⇔   geri besleme çokterimlisi ilkel (primitive)', where: 'Geri besleme konumları (tap) bir çokterimliyle gösterilir: dört katta 4. ve 3. katların XOR’u x⁴ + x³ + 1’e karşılık gelir (ters sıralı yazım x⁴ + x + 1 aynı periyodu verir). Çokterimli **ilkel** ise dizi en uzun dizidir (m-dizisi); değilse daha kısa ve başlangıç durumuna bağlı döngüler oluşur.' },
      { steps: ['En son kat geri beslemeye girdiği sürece M tersinirdir: her durumun tek bir öncülü vardır; durum grafiği yalnız kapalı döngülerden oluşur, döngüye giden “kuyruk” yoktur.', '0…0 kendi başına bir döngüdür; kalan 2ⁿ − 1 durum bir ya da daha çok döngüye bölünür.', 'Çokterimli p(x) ilkel ise x’in p(x)’e göre mertebesi (x^L ≡ 1 olan en küçük L) 2ⁿ − 1’dir ve sıfırdan farklı her başlangıç durumunun periyodu bu mertebedir: tek bir büyük döngü vardır.', 'p(x) indirgenebilirse (ör. x⁴ + x² + 1 = (x² + x + 1)²) mertebe küçülür ve durumlar birkaç kısa döngüye dağılır; hangi döngüye girileceği başlangıç durumuna bağlıdır.'] },
      { p: 'Aşağıdaki tablodaki periyotlar, her geri besleme için yazmaç 100…0’dan başlatılıp başa dönene kadar kodla adım adım çalıştırılarak bulundu:' },
      { table: { head: ['n', 'Geri besleme', 'Çokterimli', 'Benzetimle periyot', '2ⁿ − 1'], rows: LFSR_ROWS } },
      { p: 'm-dizilerinin istatistiği gürültüye benzer: bir periyotta 2ⁿ⁻¹ adet 1 ve 2ⁿ⁻¹ − 1 adet 0 vardır (denge); dizinin kendi kaydırılmış kopyasıyla uyuşan ve uyuşmayan bit sayılarının farkı, sıfır dışındaki her kaymada −1’dir (iki değerli öz ilinti). Bu yüzden haberleşme hatlarının bit hata oranı ölçümünde PRBS7 (x⁷ + x⁶ + 1) gibi diziler sınama verisi olarak gönderilir. Ama dizi **kriptografik olarak güvenli değildir**: 2n ardışık çıkış biti görülünce Berlekamp–Massey algoritması geri beslemeyi bulur. CRC hesaplayıcı da aynı yazmaçtır; yalnız gelen seri veri geri beslemeye XOR’lanır ve sonunda yazmaçta kalan değer bölme kalanıdır. Simülatörde 74HC74 ve 74HC86 ile bu yapı kurulabilir; ancak flip-flop’lar açılışta 0 ile başladığından XOR’lu LFSR kilitli başlar, önce bir bit ön yüklenmelidir (PRE̅ ile).' },
      {
        example: {
          title: 'Örnek 4: Dört bitlik en uzun LFSR',
          q: 'Dört katlı yazmaçta geri besleme D₀ = Q₂ ⊕ Q₃ (x⁴ + x³ + 1), başlangıç Q₀Q₁Q₂Q₃ = 1000. Durum dizisini çıkar, periyodu ve bir periyotta Q₃ çıkışındaki 1 ve 0 sayısını bul. Geri besleme D₀ = Q₁ ⊕ Q₃ (x⁴ + x² + 1) yapılırsa ne olur? Saat 1 MHz ise dizi ne kadar sürede tekrarlanır?',
          steps: [
            'Her kenarda yeni Q₀ = Q₂ ⊕ Q₃ hesaplanır, öteki bitler bir kat kayar (Qᵢ ← Qᵢ₋₁).',
            `Durumlar (Q₀Q₁Q₂Q₃): ${L4.map((s) => s.join('')).join(' → ')} → ${L4[0].join('')}.`,
            `Periyot ${L4.length} = 2⁴ − 1: 0000 dışındaki bütün durumlar tam bir kez görüldü.`,
            `Q₃ dizisi (bir periyot): ${L4_OUT.join('')}; ${L4_OUT.filter(Boolean).length} adet 1, ${L4_OUT.filter((b) => !b).length} adet 0 (denge özelliği: 2³ bir, 2³ − 1 sıfır).`,
            `D₀ = Q₁ ⊕ Q₃ ile 1000’dan başlayan döngü yalnız ${L4_42.length} durum sürer: ${L4_42.map((s) => s.join('')).join(' → ')} → 1000. Kalan durumlar başka kısa döngülerdedir.`,
            `1 MHz’de tekrar süresi: ${L4.length} µs.`,
          ],
          result: `x⁴ + x³ + 1 ilkel olduğu için periyot ${L4.length}; x⁴ + x² + 1 ilkel olmadığından ${L4_42.length} durumluk kısa bir döngü elde edilir. Aynı dört flip-flop ikilik sayıcı olarak 16, Johnson olarak 8 durum sayardı; LFSR tek XOR ile 15 durum verir.`,
          verify: [L4.length, 15, 0],
        },
      },
      { box: 'design', title: 'PRBS7 üreteci ve denetleyicisi', text: 'İster: bir UART bağlantısının bit hata oranını ölçmek için verici tarafta PRBS7 üreteci, alıcı tarafta hata sayan bir denetleyici. Kısıtlar: yalnız 74HC74, 74HC86 ve 74HC02 kullanılacak; açılışta ya da gürültüyle tüm-sıfır durumuna düşen üreteç kendiliğinden kurtulmalı; alıcı kendi kopyasını gelen veriyle eşzamanlayabilmeli. İpucu: tüm-sıfır durumunu bir NOR ağacıyla algılayıp geri beslemeye 1 zorlayabilir ya da XOR yerine XNOR kullanarak kilit durumunu tüm-birlere taşıyabilirsin; alıcı için, gelen bitlerin kendisini yazmaca kaydıran “kendi kendini eşzamanlayan” yapıyı araştır ve bir bit hatasının kaç hata sayımı ürettiğini hesapla.' },
      { box: 'read', text: 'John F. Wakerly — *Digital Design: Principles and Practices*: kaydırmalı yazmaç sayıcıları, halka, Johnson ve LFSR sayıcılar. M. Morris Mano, Michael D. Ciletti — *Digital Design*: yazmaçlar ve sayıcılar. Solomon W. Golomb — *Shift Register Sequences*: m-dizilerinin kuramı ve rastgelelik özellikleri.' },
      { recap: ['Kaydırmalı yazmaç: ortak saat, Dᵢ = Qᵢ₋₁; her kenarda bir kat ilerler, çünkü t_cq > t_tut.', 'SIPO/PISO seri ↔ paralel dönüşüm yapar; n bit n saat sürer, ilk giren bit en uzağa gider.', 'Halka sayıcı n, Johnson sayıcı 2n durum; Johnson’da f_Q = f_saat / (2n), %50 görev oranı.', 'Johnson durumları iki girişli VE ile hatasız çözülür; ardışık durumlar tek bitte farklıdır.', 'Kullanılmayan durumlar asalak döngü kurar: sıfırlama ya da kendini düzelten geri besleme gerekir.', 'LFSR: XOR geri beslemeli yazmaç; ilkel çokterimliyle 2ⁿ − 1 uzunluklu m-dizisi üretir, 0…0 kilit durumudur.'] },
      {
        check: [
          { q: '8 bitlik SIPO yazmaca 1 MHz saatle bir bayt yüklemek ne kadar sürer?', a: '8 kenar × 1 µs = 8 µs. Çıkışların titrememesi için ardından tek bir RCLK kenarı verilir.' },
          { q: 'Dört katlı halka sayıcı 1000 ile başlatılıyor. Altı kenar sonra durum nedir?', a: 'Tek 1 her kenarda bir kat ilerler ve dört kenarda başa döner: altı kenar = 4 + 2 → 0010 (Q₂ = 1).' },
          { q: 'Johnson sayıcıda neden ikilik sayıcıdaki gibi çözücü darbeleri (glitch) oluşmaz?', a: 'Ardışık iki durum tek bitte farklıdır; iki bitin farklı anlarda değişip ara bir hatalı durumdan geçme olasılığı yoktur.' },
          { q: 'Kapılı mandallardan kaydırmalı yazmaç yapılsa ne olurdu?', a: 'Saat 1 olduğu sürece bütün mandallar saydam olur, veri tek saat darbesinde zincirin sonuna kadar süzülür; kaydırma tanımsızlaşır.' },
          { q: 'XOR geri beslemeli bir LFSR neden 0…0 durumundan hiç çıkamaz? İki girişli XNOR kullanılırsa kilit durumu ne olur?', a: 'Sıfır durumunda bütün XOR’lar 0 verir, giren bit de 0 olur: doğrusal sistemde 0 sabit noktadır. XNOR’la tüm-birler durumu kilitlenir (1 XNOR 1 = 1); o zaman 0…0 dizinin içinde yer alır.' },
          { q: '16 bitlik en uzun LFSR 1 MHz saatle kaç sürede kendini tekrarlar?', a: '2¹⁶ − 1 = 65 535 kenar × 1 µs ≈ 65,5 ms.' },
        ],
      },
    ],
  'l28-senkron': [
      { h: 'Neden önemli?' },
      { p: 'Trafik ışığı denetleyicisi, çamaşır makinesinin programı, bir USB denetleyicisinin paket alıcısı: hepsi belirli sayıda **durumdan** oluşan ve saat kenarlarında bir durumdan diğerine geçen makinelerdir (sonlu durum makinesi, FSM). Bu derste sözlü bir tanımdan kapı ve flip-flop bağlantılarına giden yolu adım adım izleyecek, aynı donanımı yalnız iki kabloyu değiştirerek başka bir sayıcıya çevireceksin.' },
      { h: 'Senkron tasarım akışı' },
      { p: 'Senkron ardışıl devrede **bütün flip-flop’lar aynı saati** alır; durum yalnız saat kenarında değişir. Sonraki durumu, şimdiki durum ve girişlerden hesaplayan kombinasyonel mantık (**uyarma mantığı**) tasarlanır. Ripple sayıcıdaki (19.2) kat kat gecikme ve ara hatalı durumlar burada yoktur.' },
      { table: { head: ['Adım', 'Yapılan iş'], rows: [['1', 'Sözlü tanımdan **durum diyagramı** (Moore: çıkış durumda; Mealy: çıkış geçişte)'], ['2', '**Durum tablosu**: her (durum, giriş) için sonraki durum ve çıkış'], ['3', 'Durum atama: m durum için en az ⌈log₂ m⌉ flip-flop'], ['4', 'Flip-flop türü seç; D için uyarma tablosu doğrudan **D = Q⁺**'], ['5', 'Her D girişi için Karnaugh haritası → **uyarma denklemleri**'], ['6', 'Kullanılmayan durumları denetle (kendiliğinden başlama), devreyi kur']] } },
      { p: '**Neden D = Q⁺?** D flip-flop’un karakteristik denklemi Q⁺ = D’dir: kenardan sonra Q, kenardan önceki D olur. Öyleyse bir sonraki durumun ne olmasını istiyorsan, kenardan önce D’ye onu koyarsın. Durum tablosunun “sonraki durum” sütunu, hiçbir dönüşüm yapmadan D’lerin doğruluk tablosudur. JK ya da T flip-flop’ta bu adım bir **uyarma tablosu** ister (T’de T = Q ⊕ Q⁺), D ise tasarımı en kısa yoldan götürür.' },
      { h: 'Başlangıç devresi: mod-4 ikilik sayıcı' },
      { formula: 'D₀ = Q̅₀        D₁ = Q₁ ⊕ Q₀', where: 'Q₀ her kenarda döner; Q₁ yalnız Q₀ = 1 iken döner (ikilik artırmada elde). Durumlar 00 → 01 → 10 → 11 → 00 (Q₁Q₀); f_Q₁ = f_saat / 4.' },
      { p: 'Bu denklemler de aynı akıştan çıkar: sonraki durum = şimdiki + 1 (mod 4). Q₀⁺ her satırda Q₀’ın tersidir. Q₁⁺, artırmada bit 1’in toplam çıkışıdır: Q₁ ⊕ (bit 0’dan gelen elde) = Q₁ ⊕ Q₀. 28.1’deki yarım toplayıcının S denklemiyle aynıdır, çünkü sayıcı “kendine 1 ekleyen” bir yazmaçtır.' },
      { h: 'Örnek tasarım: mod-3 sayıcı (00 → 01 → 10 → 00)' },
      { table: { head: ['Q₁ Q₀', 'Q₁⁺ Q₀⁺', 'D₁', 'D₀'], rows: [['0 0', '0 1', '0', '1'], ['0 1', '1 0', '1', '0'], ['1 0', '0 0', '0', '0'], ['1 1', 'x x', 'x', 'x']] } },
      { p: 'Durum tablosunun D₁ ve D₀ sütunları iki değişkenli Karnaugh haritalarına yazılır (satır Q₁, sütun Q₀). Haritada x, “bu hücre hiç kullanılmayacak, istediğin değeri seç” demektir:' },
      { table: { head: ['D₁', 'Q₀ = 0', 'Q₀ = 1'], rows: m3map(1) } },
      { table: { head: ['D₀', 'Q₀ = 0', 'Q₀ = 1'], rows: m3map(0) } },
      { formula: 'D₁ = Q₀            (x = 1 seçildi: Q̅₁·Q₀ + Q₁·Q₀)\nD₀ = Q̅₁·Q̅₀ = (Q₁ + Q₀)̅     (x = 0 seçildi: tek NOR kapısı)', where: '11 durumu hiç kullanılmadığından haritada **farketmez (x)** yazılır ve en büyük grubu verecek biçimde seçilir. Çıkış Z = Q̅₁·Q̅₀ (durum 00) Moore tipi çıkıştır: aynı NOR kapısı hem Z’yi hem D₀’ı üretir.' },
      { fig: mod3Fig, caption: 'Mod-3 sayıcının durum diyagramı. Seçilen farketmezlerle 11 durumu D₁ = 1, D₀ = 0 verir → 10’a gider: sayıcı **kendiliğinden başlar** (kilitlenme yok).' },
      { box: 'tip', text: 'Aynı akış **dizi algılayıcı** için de geçerlidir: “101” dizisini arayan Mealy makinesinde durumlar “hiçbir şey”, “1 geldi”, “10 geldi”dir; giriş X durum tablosuna ikinci bir sütun ekler ve D denklemleri Q’larla birlikte X’i de içerir. Moore gerçeklemesi “101 bulundu” için dördüncü bir durum ister; Mealy bir durum az kullanır ama çıkışı girişe doğrudan bağlı olduğundan girişteki gürültü çıkışa geçebilir.' },
      { h: 'Çözümlü örnekler' },
      {
        example: {
          title: 'Örnek 1: İki bitlik Gray sayıcı',
          q: 'Q₁Q₀ = 00 → 01 → 11 → 10 → 00 sırasını izleyen (her adımda tek bit değişen) senkron sayıcıyı D flip-flop’larla tasarla. Uyarma denklemleri nedir?',
          steps: [`Durum tablosu (Q₁Q₀ → Q₁⁺Q₀⁺): ${GRAY_ROWS.map((r) => `${r[0]} → ${r[1]}`).join(', ')}.`, `D₁ sütunu (00, 01, 11, 10 sırasıyla): ${GRAY_ROWS.map((r) => r[2]).join(', ')}. 1’ler Q₀ = 1 olan iki hücrede: D₁ = Q₀.`, `D₀ sütunu: ${GRAY_ROWS.map((r) => r[3]).join(', ')}. 1’ler Q₁ = 0 olan iki hücrede: D₀ = Q̅₁.`, `Dört durumun hepsi denklemlerle denetlendi: ${GRAY_OK ? 'uyuşuyor' : 'uyuşmuyor'}.`],
          result: 'D₁ = Q₀, D₀ = Q̅₁: hiç kapı gerekmez, yalnız kablo. Bu aslında iki katlı bir Johnson sayıcıdır; dört durumun hepsi kullanıldığı için kendiliğinden başlama sorunu yoktur.',
          verify: [GRAY_OK ? 1 : 0, 1, 0],
        },
      },
      {
        example: {
          title: 'Örnek 2: “101” algılayan Mealy makinesi',
          q: 'Seri giriş X’te “101” dizisi her tamamlandığında (örtüşmeye izin vererek) Z = 1 veren makineyi üç durumla tasarla: A = 00 (hiçbir şey), B = 01 (“1” geldi), C = 10 (“10” geldi). Uyarma ve çıkış denklemlerini bul.',
          steps: ['C durumunda X = 1 gelirse dizi tamamlanır (Z = 1) ve son gelen 1 yeni bir dizinin başı olabileceğinden B’ye gidilir (örtüşme).', 'Durum tablosu aşağıdaki tablodadır. D₁ = 1 olan tek geçiş B’den X = 0 ile C’ye gidiştir: D₁ = Q₀·X̅ (11 durumu farketmez).', 'D₀ = 1 olan geçişler, X = 1 olan bütün geçişlerdir (hepsi B’ye gider): D₀ = X.', `Z yalnız C’de X = 1 iken 1: Z = Q₁·X. Altı geçişin hepsi denklemlerle denetlendi: ${DET_OK ? 'uyuşuyor' : 'uyuşmuyor'}.`, `Deneme: X = ${DET_IN.join('')} dizisi için Z = ${DET_TRACE.join('')}.`],
          result: `D₁ = Q₀·X̅, D₀ = X, Z = Q₁·X: iki flip-flop ve iki VE kapısı. Denemede Z, biri öncekiyle örtüşen dizilerin sonunda ${DET_TRACE.filter(Boolean).length} kez 1 oldu.`,
          verify: [DET_TRACE.filter(Boolean).length, 3, 0],
        },
      },
      { table: { head: ['Durum', 'X = 0 → sonraki, Z', 'X = 1 → sonraki, Z'], rows: DET_ROWS } },
      {
        example: {
          title: 'Örnek 3: Ripple mi senkron mu?',
          q: `${RC_N} bitlik bir sayıcının değeri her kenardan sonra bir kod çözücüyle okunacak. Ripple (asenkron) sayıcıda her kat bir öncekinin çıkışıyla saatlenir; senkron sayıcıda bütün flip-flop’lar aynı saati alır ve her bitin girişinde bir VE + bir XOR vardır. t_cq = ${F_TCQ} ns, kapı ${TG} ns, t_kur = ${F_TSU} ns için iki yapının en kısa güvenli saat periyodunu karşılaştır.`,
          steps: [`Ripple: en kötü durumda (0111 1111 → 1000 0000) değişiklik ${RC_N} flip-flop’tan sırayla geçer: ${RC_N} · ${F_TCQ} = ${RC_RIPPLE} ns sonra değer doğrudur.`, 'Bu süre boyunca sayıcı ara değerlerden geçer (ör. 0111 1110, 0111 1100…); çözücü o anda okursa yanlış değer görür.', `Senkron: t_cq + VE + XOR + t_kur = ${F_TCQ} + ${TG} + ${TG} + ${F_TSU} = ${RC_SYNC} ns; bit sayısı artınca yalnız VE kapılarının giriş sayısı büyür, süre pek değişmez.`, `Oran: ${RC_RIPPLE} / ${RC_SYNC} ≈ ${fmt(RC_RATIO, 1)}.`],
          result: `Senkron sayıcı yaklaşık ${fmt(RC_RATIO, 1)} kat daha hızlı saatlenebilir ve hiç ara durum göstermez; ripple sayıcı yalnız sonucun gecikmeli okunabildiği yavaş işlerde (ör. saat bölme) uygundur.`,
          verify: [RC_RATIO, 144 / 52, 1e-9],
        },
      },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Farketmezleri seçtikten sonra kullanılmayan durumun nereye gittiğine bakmamak. Seçim 11 → 11 verseydi, açılışta ya da bir gürültü darbesinde 11’e düşen sayıcı sonsuza dek orada kalırdı. Ayrıca saat periyodu T ≥ t_cq + t_mantık + t_kur olmalıdır (28.3); simülatörde gecikmeler sıfır olduğundan bu sınır görülmez.' },
      { box: 'mistake', text: 'Durum tablosunda D yerine “değişim” yazmak: D flip-flop’ta D sütununa Q⁺’nın kendisi yazılır, Q ⊕ Q⁺ değil (o T flip-flop içindir). Bir başka hata da Mealy çıkışını saatle örneklemeden dışarı vermektir; çıkış girişle birlikte değiştiğinden kenarlar arasında kısa darbeler taşıyabilir.' },
      { box: 'note', title: 'Simülatör neyi modeller?', text: 'Simülatörde flip-flop’lar ve kapılar gecikmesizdir; iki flip-flop aynı kenarda, kenardan önceki çözümdeki D değerlerini alır, bu yüzden saat ne kadar hızlı olursa olsun senkron devre doğru çalışır ve T ≥ t_cq + t_mantık + t_kur sınırı denenemez. 74HC74 açılışta Q = 0 ile başlar (sayıcı 00’dan başlar); gerçek entegre açılışta herhangi bir durumda uyanabilir, kullanılmayan durum denetiminin gerçek hayattaki anlamı budur. Osiloskopun ölçtüğü frekans, kare dalga saatin simülasyon adımlarında algılanan kenarlarından gelir.' },
      { h: 'Derinleşme: durum indirgeme, durum kodlama ve flip-flop seçimi' },
      { p: 'Sözlü bir tanımdan çıkarılan durum diyagramı çoğu zaman gereğinden fazla durum içerir. İki durum, **her olası giriş dizisi** için aynı çıkış dizisini üretiyorsa **eşdeğerdir** ve tek bir durumda birleştirilebilir; bir durum az olması bazen bir flip-flop, çoğu zaman da birkaç kapı kazandırır. Eşdeğerliği sınamanın pratik yolu bölümleme (partition) yöntemidir:' },
      { steps: ['**P₀:** durumları çıkışlarına göre gruplara ayır (Moore’da durum çıkışı, Mealy’de her giriş değeri için çıkış sütunu aynı olanlar bir grupta).', '**Pₖ₊₁:** aynı gruptaki iki durum, her giriş değeri için gittikleri sonraki durumlar da Pₖ’de aynı gruptaysa birlikte kalır; değilse ayrılır.', '**Dur:** bölümleme değişmediğinde her grup tek bir durumdur. m durumlu makinede en çok m − 1 adımda biter.', '**Gerekçe:** k adım sonra ayrılmamış iki durum, k uzunluklu hiçbir giriş dizisiyle ayırt edilemez; bölümleme durunca hiçbir uzunlukta ayırt edilemezler (tümevarım).'] },
      { p: '**Durum kodlama.** m durum için en az ⌈log₂ m⌉ flip-flop gerekir (ikilik ya da Gray kodlama). Ama en az flip-flop, en az **mantık** demek değildir. **Bir-sıcak** (one-hot) kodlamada her duruma bir flip-flop ayrılır ve her an yalnız biri 1’dir. Uyarma denklemleri “bu duruma hangi geçişlerle gelinir?” sorusunun doğrudan yazımı olur (Dᵢ = Σ önceki durum · geçiş koşulu), çıkış için çözücü gerekmez ve her denklem az girişlidir. Flip-flop’un bol, geniş kapının pahalı olduğu FPGA’lerde sentez araçları bu yüzden çoğu zaman bir-sıcak seçer. Gray kodlama ise sırayla dolaşılan durumlarda her geçişte tek bit değiştirerek çözücü tehlikelerini ve anahtarlama gücünü azaltır. Kullanılmayan kod sayısı da önemlidir: her kullanılmayan kod bir kendiliğinden başlama denetimi ister; bir-sıcakta geçersiz desen sayısı 2^m − m’dir.' },
      { table: { head: ['Durum sayısı m', 'İkilik / Gray: ⌈log₂ m⌉ FF', 'Bir-sıcak: m FF', 'İkilikte kullanılmayan kod'], rows: ENC_ROWS } },
      { p: '**Flip-flop seçimi.** Aynı durum tablosu T ya da JK flip-flop ile de gerçeklenebilir. Her biri için istenen Q → Q⁺ geçişini sağlayan girişler, karakteristik denklemi tersine çeviren **uyarma tablosundan** okunur (aşağıda kodla üretildi). JK’nin her satırdaki “farketmez” hücresi haritada daha büyük gruplar sağlar ve çoğu zaman daha az kapı verir; karşılığında flip-flop başına iki giriş bağlanır. Günümüz tasarımında hemen her zaman D kullanılır: zamanlama çözümlemesi en basit olan ve standart hücre kitaplıklarının temel elemanı olan odur.' },
      { formula: 'D:  Q⁺ = D        T:  Q⁺ = T ⊕ Q        JK:  Q⁺ = J·Q̅ + K̅·Q', where: 'JK’de J = K = 1 iken Q⁺ = Q̅ (T gibi), J = K = 0 iken Q⁺ = Q (tut) olur; SR’deki yasak giriş burada “terslemeye” dönüşmüştür.' },
      { table: { head: ['Q → Q⁺', 'D', 'T', 'J  K'], rows: EXC_ROWS } },
      {
        example: {
          title: 'Örnek 4: Kendiliğinden başlayan mod-5 sayıcı',
          q: 'Üç D flip-flop’la 000 → 001 → 010 → 011 → 100 → 000 sayan senkron sayıcıyı tasarla (Q₂Q₁Q₀). Kullanılmayan 101, 110, 111 durumlarını farketmez alıp en basit uyarma denklemlerini bul; sonra bu seçimlerle sayıcının kendiliğinden başlayıp başlamadığını denetle.',
          steps: [
            'Durum tablosu: 000 → 001, 001 → 010, 010 → 011, 011 → 100, 100 → 000; 101, 110, 111 → xxx.',
            'D₂ (Q₂⁺): yalnız 011’de 1. Farketmez 111 ile birlikte Q₁Q₀ = 11 sütunu ⇒ D₂ = Q₁·Q₀.',
            'D₁ (Q₁⁺): 001 ve 010’da 1; 011, 100, 000’da 0. Farketmez 101 ve 110 da 1, 111 de 0 seçilirse D₁ Q₂’den bağımsızlaşır ⇒ D₁ = Q₁ ⊕ Q₀.',
            'D₀ (Q₀⁺): 000 ve 010’da 1 (Q₂ = 0, Q₀ = 0); 100’de 0 olmalı ⇒ D₀ = Q̅₂·Q̅₀ = (Q₂ + Q₀)̅, tek bir NOR.',
            `Beş ana durum denklemlerle denetlendi: ${M5_OK ? 'uyuşuyor' : 'uyuşmuyor'}. Kullanılmayan durumların gidişi: ${M5_UN.map(([s, n]) => `${toBin(s, 3)} → ${toBin(n, 3)}`).join(', ')}.`,
            `En çok bir kenarda ana döngüye giren durum sayısı: ${M5_SELF} / 8.`,
          ],
          result: 'D₂ = Q₁Q₀, D₁ = Q₁ ⊕ Q₀, D₀ = (Q₂ + Q₀)̅: bir VE, bir XOR, bir NOR. Seçilen farketmezlerle kullanılmayan üç durumun hepsi tek kenarda ana döngüye döner; sayıcı kendiliğinden başlar.',
          verify: [M5_SELF, 8, 0],
        },
      },
      { box: 'design', title: 'Yaya butonlu trafik ışığı', text: 'İster: ana yol varsayılan olarak yeşil; yaya butona basınca (ana yol en az 30 s yeşil kaldıysa) ana yol 3 s sarı, sonra kırmızı olur, yaya 8 s yeşil alır, ardından ana yol yeniden yeşile döner. Kısıtlar: 1 Hz saat, D flip-flop’lar, bir yüklenebilir aşağı sayıcı (zamanlayıcı) kullanılabilir; ışık çıkışları titremesin (Moore). İpucu: devreyi “veri yolu” (zamanlayıcı) ve “denetim birimi” (FSM) olarak ayır; ikilik ve bir-sıcak kodlamanın flip-flop ve kapı sayılarını karşılaştır; kullanılmayan bütün kodların güvenli bir duruma (ör. her yön kırmızı) gittiğinden emin ol ve butonun eşzamanlanmasını (28.3) unutma.' },
      { box: 'read', text: 'M. Morris Mano, Michael D. Ciletti — *Digital Design*: senkron ardışıl devrelerin çözümlenmesi ve tasarımı, durum indirgeme ve atama. John F. Wakerly — *Digital Design: Principles and Practices*: durum makinesi tasarımı ve bir-sıcak kodlama. Randy H. Katz, Gaetano Borriello — *Contemporary Logic Design*: sonlu durum makineleri ve durum kodlama.' },
      { recap: ['Akış: durum diyagramı → durum tablosu → durum atama → uyarma denklemleri → devre.', 'D flip-flop’ta D = Q⁺; durum tablosunun sonraki durum sütunu doğrudan D haritasıdır.', 'Kullanılmayan durumlar farketmezdir, ama seçimden sonra döngüye döndükleri mutlaka denetlenir.', 'Mod-4: D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀ (kendine 1 ekleyen yazmaç); Gray: D₁ = Q₀, D₀ = Q̅₁.', 'Mealy makinesi bir durum az kullanır, çıkışı girişe bağlıdır; Moore çıkışı yalnız duruma bağlıdır.', 'Eşdeğer durumlar bölümlemeyle birleştirilir; ikilik, Gray ve bir-sıcak kodlama flip-flop sayısı ile mantık arasında bir takastır; T ve JK için uyarma tablosu kullanılır.'] },
      {
        check: [
          { q: '5 durumlu bir makinenin kaç durumu farketmez olarak kullanılabilir?', a: '⌈log₂ 5⌉ = 3 flip-flop 8 durum kodlar; 8 − 5 = 3 kullanılmayan durum farketmez olur.' },
          { q: 'Mod-4 sayıcıda D₁ = Q₁ ⊕ Q₀ yerine yanlışlıkla D₁ = Q₀ bağlanırsa (D₀ = Q̅₀ kalsın) 00’dan başlayan sayıcı hangi durumlardan geçer?', a: '00 → 01 → 10 → 01 → 10 …: Q₁ her kenarda bir önceki Q₀’ı alır, Q₀ döner; 01 ile 10 arasında iki durumlu bir döngü oluşur.' },
          { q: 'T flip-flop’la mod-4 sayıcı kurulsa T₀ ve T₁ ne olurdu?', a: 'T = Q ⊕ Q⁺: Q₀ her kenarda değiştiği için T₀ = 1, Q₁ yalnız Q₀ = 1 iken değiştiği için T₁ = Q₀.' },
          { q: 'Bir Moore makinesinin çıkışı neden girişteki kısa bir darbeden etkilenmez?', a: 'Moore çıkışı yalnız flip-flop’ların durumundan üretilir; durum ancak saat kenarında değişir. Kenarlar arasındaki giriş darbeleri çıkışa ulaşamaz.' },
          { q: '12 durumlu bir makine ikilik ve bir-sıcak kodlamayla kaçar flip-flop ister?', a: 'İkilik: ⌈log₂ 12⌉ = 4 flip-flop, 4 kod kullanılmaz. Bir-sıcak: 12 flip-flop; geçerli desenler yalnız tek 1 içeren 12 desendir, 2¹² − 12 desen geçersizdir.' },
          { q: 'JK flip-flop’ta Q = 1 iken Q⁺ = 1 isteniyorsa J ve K ne olmalı?', a: 'J = x (farketmez), K = 0. Q⁺ = J·Q̅ + K̅·Q’da Q = 1 için Q⁺ = K̅ olur: K = 0 yeter, J’nin etkisi yoktur.' },
        ],
      },
    ],
};
