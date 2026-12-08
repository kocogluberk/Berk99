// Seviye 28 — Sayısal Elektronik (üniversite)
// Toplayıcılar ve ikiye tümleyen, çoklayıcı / kod çözücü ve NAND evrenselliği, mandal ve flip-flop,
// kaydırmalı yazmaç ve Johnson sayıcı, senkron ardışıl devre tasarımı (mod-3 sayıcı).
import { lab, first, lit, sameNet, byLabel, plot, sketch, sym, ARROW_DEF } from './kit.js';
import { scopeFreq } from './l18.js';

// ------------------------------------------------------------------ yardımcılar
/** DIP anahtarın dört kolu (1…4) — açık mı? */
const dipBits = (x) => {
  const d = first(x, 'dipswitch');
  return [1, 2, 3, 4].map((k) => !!d?.props[`s${k}`]);
};
const on = (x, label) => lit(x, byLabel(x, label));
const bit = (x, label) => (on(x, label) ? 1 : 0);
const gnd = (x) => first(x, 'ground');
/** DIP anahtarın k. kolunun (0…3) sinyal tarafındaki bacağı */
const dipOut = (k) => 7 - k;
/** Osiloskop CH2 frekansı */
const f2 = (x) => scopeFreq(x, first(x, 'scope'), 2);

// 28.1 — toplayıcının LED'lerinden okunan sonuç (onluk)
const sumOf = (x) => 4 * bit(x, 'C') + 2 * bit(x, 'S₁') + bit(x, 'S₀');
// 28.2 — kod çözücünün etkin çıkışının numarası (tek çıkış yanıyorsa), yoksa −1
const decOf = (x) => {
  const l = ['Y₀', 'Y₁', 'Y₂', 'Y₃'].map((n) => on(x, n));
  return l.filter(Boolean).length === 1 ? l.indexOf(true) : -1;
};

/** 5 V’luk sayısal tezgâh: kaynak, toprak ve sık kullanılan bağlantı kısayolları */
function bench() {
  const L = lab();
  const ps = L.add('dcsupply', { voltage: 5 }, -19, 0, 1);
  const g = L.add('ground', {}, -19, 7);
  L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
  const VCC = L.T(ps, '+');
  const GND = L.T(g, 0);
  const pin = (u, t) => ({ id: u.id, t });
  /** Entegreyi yerleştir, beslemesini bağla (VCC = 14. bacak, GND = 7. bacak) */
  const chip = (type, label, x, z) => {
    const u = L.add(type, {}, x, z);
    u.label = label;
    L.wire(pin(u, 13), VCC, 'red');
    L.wire(pin(u, 6), GND, 'black');
    return u;
  };
  /** DIP anahtarın k. kolu (0…3): bir ucu +5 V, diğer ucu 10 kΩ ile GND’ye çekili giriş sinyali */
  const input = (dip, k) => {
    const color = ['yellow', 'green', 'blue', 'purple'][k];
    L.wire(L.T(dip, k), VCC, 'red');
    const pd = L.add('resistor', { resistance: 10000 }, -15 + 3 * k, 7, 1);
    L.wire(L.T(dip, dipOut(k)), L.T(pd, 0), color);
    L.wire(L.T(pd, 1), GND, 'black');
    return L.T(dip, dipOut(k));
  };
  /** Çıkış göstergesi: 330 Ω + LED → GND */
  const led = (from, label, x, z, color = 'green') => {
    const r = L.add('resistor', { resistance: 330 }, x, z);
    const d = L.add('led', { color }, x + 4, z + 2, 1);
    d.label = label;
    L.wire(from, L.T(r, 0), 'orange');
    L.wire(L.T(r, 1), L.T(d, 'Anot'), 'orange');
    L.wire(L.T(d, 'Katot'), GND, 'black');
    return d;
  };
  const tie = (u, pins, to) => pins.forEach((t) => L.wire(pin(u, t), to, to === VCC ? 'red' : 'black'));
  return { ...L, ps, g, VCC, GND, pin, chip, input, led, tie };
}

// 74HC00/08/32/86 bacak indeksleri (dörtlü 2 girişli kapı)
const Q = { A1: 0, B1: 1, Y1: 2, A2: 3, B2: 4, Y2: 5, Y3: 7, A3: 8, B3: 9, Y4: 10, A4: 11, B4: 12 };
// 74HC02 (NOR): çıkışlar girişlerden önce
const N = { Y1: 0, A1: 1, B1: 2, Y2: 3, A2: 4, B2: 5, A3: 7, B3: 8, Y3: 9, A4: 10, B4: 11, Y4: 12 };
// 74HC74 (çift D flip-flop)
const F = { CLR1: 0, D1: 1, CLK1: 2, PRE1: 3, Q1: 4, NQ1: 5, NQ2: 7, Q2: 8, PRE2: 9, CLK2: 10, D2: 11, CLR2: 12 };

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
const GRAY2 = [0, 1, 3, 2]; // Karnaugh sütun sırası (BC: 00 01 11 10)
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
const TG = 9; // ns, 74HC kapı gecikmesi (5 V, tipik mertebe)
const E3N = 16;
const E3T = E3N * 2 * TG + TG; // her bit eldede 2 kapı (VE + VEYA), sonda bir XOR
const E3F = 1000 / E3T; // MHz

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
const F_TCQ = 18; // ns
const F_NG = 3; // kapı katmanı
const F_TSU = 16; // ns
const F_T = F_TCQ + F_NG * TG + F_TSU;
const F_MAX = 1000 / F_T; // MHz
const F_SLACK = 100 - F_T; // 10 MHz’de pay
const M_TAU = 0.5; // ns
const M_TW = 0.1; // ns
const M_FC = 10e6;
const M_FD = 1e6;
const M_TR = 5; // ns
const M_MTBF = Math.exp(M_TR / M_TAU) / (M_TW * 1e-9 * M_FC * M_FD); // s
const M_TR2 = M_TR + 1e9 / M_FC; // bir periyot daha
const M_LOG2 = M_TR2 / M_TAU / Math.LN10 - Math.log10(M_TW * 1e-9 * M_FC * M_FD); // log10(MTBF₂)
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
const SIPO_WORD = [1, 1, 0, 1]; // hedef Q₀ Q₁ Q₂ Q₃
const SIPO_SEND = SIPO_WORD.slice().reverse(); // önce Q₃’e gidecek bit gönderilir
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
const J3_F = 60; // Hz saat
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
const J3_FIX = (s) => s[0] & (s[1] | (1 - s[2])); // D₁ = Q₀·(Q₁ + Q̅₂)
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
const DET = { 0: [0, 1], 1: [2, 1], 2: [0, 1] }; // [X = 0 → , X = 1 →]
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
const M3_NEXT = { 0: 1, 1: 2, 2: 0 }; // 11 kullanılmaz
const m3map = (bit) => [0, 1].map((q1) => [`Q₁ = ${q1}`, ...[0, 1].map((q0) => { const s = (q1 << 1) | q0; return s === 3 ? 'x' : String((M3_NEXT[s] >> bit) & 1); })]);
const RC_N = 8;
const RC_RIPPLE = RC_N * F_TCQ; // ns, son bitin yerleşmesi
const RC_SYNC = F_TCQ + 2 * TG + F_TSU; // ns, VE + XOR
const RC_RATIO = RC_RIPPLE / RC_SYNC;

export const L28 = [
  // ------------------------------------------------------------------ 28.1
  {
    id: 'l28-toplayici',
    level: 28,
    title: '28.1 Sayı sistemleri ve toplayıcı devreler',
    tagline: 'XOR toplar, VE eldeyi üretir',
    duration: '35 dk',
    parts: ['74HC86 (XOR)', '74HC08 (VE)', '74HC32 (VEYA)', 'DIP anahtar', '10 kΩ çekme dirençleri', 'LED × 3'],
    goals: ['İkilik, onaltılık ve ikiye tümleyen gösterimler arasında dönüşüm yapmak', 'Yarım ve tam toplayıcının Boole ifadelerini doğruluk tablosundan türetmek', 'Elde zinciriyle çok bitli (ripple-carry) toplayıcı kurmak ve sonucu doğrulamak', 'Çıkarmanın ikiye tümleyenle toplamaya indirgendiğini açıklamak'],
    theory: [
      { h: 'Neden önemli?' },
      { box: 'life', text: 'Telefonundaki işlemci saniyede milyarlarca toplama yapar; adres hesaplamak, piksel karıştırmak, döngü sayacını artırmak hep toplamadır. Çıkarma, karşılaştırma (A < B mi?) ve hatta çarpma da aynı toplayıcı donanımının üstüne kurulur. Bu derste o donanımın en küçük parçasını, tam toplayıcıyı, doğruluk tablosundan başlayarak kendin türeteceksin.' },
      { h: 'Konumsal sayı sistemleri' },
      { p: 'r tabanında bir sayının değeri basamakların ağırlıklı toplamıdır: **N = Σ dᵢ·rⁱ**. İkilikte (r = 2) ağırlıklar 1, 2, 4, 8…; 1011₂ = 8 + 2 + 1 = 11. Onaltılık (r = 16) dört biti tek basamakta toplar: 1011 0110₂ = B6₁₆ = 182. n bit ile işaretsiz olarak 0 … 2ⁿ − 1 arası gösterilir.' },
      { p: 'Donanım neden ikilik kullanır? Bir telin yalnız iki durumu (düşük / yüksek) güvenle ayırt edilir; gürültü 0,3 V oynatsa bile 0 ile 5 V karışmaz. Onaltılık ise yalnız insan içindir: 32 bitlik bir adresi 8 basamakla okunur kılar, donanımda karşılığı yoktur.' },
      { h: 'İkiye tümleyen: negatif sayılar neden böyle?' },
      { p: 'n bitlik bir yazmaç sayıları **modülo 2ⁿ** tutar: 1111 + 1 = 0000 olur, çünkü beşinci bit sığmaz. Bu halkada “−x”, x’e eklendiğinde 0 veren sayıdır. Türetme: x + x̅ her bitte 1 verir, yani x + x̅ = 2ⁿ − 1. Her iki tarafa 1 ekle: x + (x̅ + 1) = 2ⁿ ≡ 0 (mod 2ⁿ). Demek ki x̅ + 1, x’in toplamaya göre tersidir.' },
      { formula: 'İkiye tümleyen:   −x  ≡  x̅ + 1   (mod 2ⁿ)\nAralık:   −2ⁿ⁻¹ … +2ⁿ⁻¹ − 1', where: 'x̅: bütün bitlerin tersi (bire tümleyen). 4 bitte +3 = 0011 → tersi 1100 → +1 → **1101 = −3**. En soldaki bit işareti taşır ve ağırlığı −2ⁿ⁻¹’dir: 1101 = −8 + 4 + 1 = −3.' },
      { p: 'Bu gösterimin güzelliği: toplayıcı sayının işaretli mi işaretsiz mi olduğunu **bilmez**. Aynı bit deseni (ör. 1101) işaretsiz okunursa 13, ikiye tümleyen okunursa −3’tür; toplama kuralı ikisinde de aynıdır. Sıfırın tek gösterimi vardır (bire tümleyende +0 ve −0 vardı), bu yüzden karşılaştırma da kolaylaşır.' },
      { p: '**Çıkarma = toplama:** A − B = A + B̅ + 1. Aynı toplayıcı donanımı, B’yi XOR kapılarıyla (B ⊕ M) koşullu tersleyip ilk elde girişine M = 1 vererek çıkarıcıya dönüşür. **Taşma (overflow)** yalnız aynı işaretli iki sayı toplanıp sonuç ters işaretli çıkınca olur: V = C_n ⊕ C_(n−1). Nedeni: en üst bite giren elde (C_(n−1)) ile çıkan elde (C_n) farklıysa, işaret biti “yanlış yöne” itilmiştir. Elde çıkışı C_n ise **işaretsiz** taşmayı gösterir; ikisi farklı şeylerdir.' },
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
      { recap: ['N = Σ dᵢ·rⁱ; n bit işaretsiz 0…2ⁿ − 1, ikiye tümleyen −2ⁿ⁻¹…2ⁿ⁻¹ − 1.', '−x = x̅ + 1, çünkü x + x̅ = 2ⁿ − 1; çıkarma A + B̅ + 1 ile aynı toplayıcıda yapılır.', 'Tam toplayıcı: S = A ⊕ B ⊕ C_gir (eşlik), C_çık = AB + C_gir(A ⊕ B) (çoğunluk).', 'C_n işaretsiz taşmayı, V = C_n ⊕ C_(n−1) işaretli taşmayı gösterir.', 'Elde zincirinde gecikme bit sayısıyla doğrusal artar; simülatörde bu gecikme yoktur.'] },
      {
        check: [
          { q: '4 bitte −6 hangi desenle gösterilir?', a: `+6 = 0110 → tersi 1001 → +1 → ${toBin(-6, 4)}. Denetim: −8 + 2 = −6.` },
          { q: 'Tam toplayıcının C_çık ifadesi neden AB + AC + BC yerine AB + C(A ⊕ B) biçiminde kurulur?', a: 'A ⊕ B zaten toplam için üretilir; onu ikinci kez kullanmak kapı sayısını azaltır (iki yarım toplayıcı + bir VEYA). İki ifade aynı fonksiyondur.' },
          { q: '8 bitte 100 + 50 toplanıyor. İşaretli yorumda V kaç olur?', a: `150, +127 sınırını aşar; iki pozitifin toplamı negatif desen (${toBin(150, 8)} = ${sn(sval(150, 8))}) verir, V = 1.` },
          { q: 'Simülatörde iki bitlik toplayıcının girişini değiştirince LED’lerde bir an yanlış bir sonuç görür müsün?', a: 'Hayır. Kapı gecikmesi modellenmediği için çıkışlar aynı adımda son değerine yerleşir; gerçek devrede nanosaniyelik ara durumlar olur ama gözle de görülmez.' },
        ],
      },
    ],
    setup() {
      const B = bench();
      const dip = B.add('dipswitch', { s2: true, s3: true }, -11, 0);
      const [A1, A0, B1, B0] = [0, 1, 2, 3].map((k) => B.input(dip, k));
      const xr = B.chip('hc86', 'U1 (XOR)', 0, -7);
      const an = B.chip('hc08', 'U2 (VE)', 0, 0);
      const orr = B.chip('hc32', 'U3 (VEYA)', 0, 7);
      // bit 0: yarım toplayıcı
      B.wire(A0, B.pin(xr, Q.A1), 'green');
      B.wire(B0, B.pin(xr, Q.B1), 'purple');
      B.wire(A0, B.pin(an, Q.A1), 'green');
      B.wire(B0, B.pin(an, Q.B1), 'purple');
      // bit 1: tam toplayıcı (P = A1 ⊕ B1)
      B.wire(A1, B.pin(xr, Q.A2), 'yellow');
      B.wire(B1, B.pin(xr, Q.B2), 'blue');
      B.wire(B.pin(xr, Q.Y2), B.pin(xr, Q.A3), 'white');
      B.wire(A1, B.pin(an, Q.A2), 'yellow');
      B.wire(B1, B.pin(an, Q.B2), 'blue');
      B.wire(B.pin(xr, Q.Y2), B.pin(an, Q.A3), 'white');
      // elde girişi düğümü: U1 3B ↔ U2 3B; başlangıçta C₀ yerine GND’ye bağlı (hata)
      B.wire(B.pin(xr, Q.B3), B.pin(an, Q.B3), 'blue');
      B.wire(B.pin(an, Q.B3), B.GND, 'black');
      B.wire(B.pin(an, Q.Y2), B.pin(orr, Q.A1), 'orange');
      B.wire(B.pin(an, Q.Y3), B.pin(orr, Q.B1), 'orange');
      B.tie(xr, [Q.A4, Q.B4], B.GND);
      B.tie(an, [Q.A4, Q.B4], B.GND);
      B.tie(orr, [Q.A2, Q.B2, Q.A3, Q.B3, Q.A4, Q.B4], B.GND);
      B.led(B.pin(orr, Q.Y1), 'C', 8, -6, 'red');
      B.led(B.pin(xr, Q.Y3), 'S₁', 8, 0, 'yellow');
      B.led(B.pin(xr, Q.Y1), 'S₀', 8, 6, 'green');
      B.note('Anahtar 1 = A₁, 2 = A₀, 3 = B₁, 4 = B₀ · Sonuç = C S₁ S₀ (4-2-1)', 0, -13);
      B.note('Elde girişi (U1 3B / U2 3B) → GND ?', -6, 12, 'red');
      return B.c;
    },
    setupText: '**İki bitlik toplayıcı**: A = A₁A₀ ve B = B₁B₀ DIP anahtardan (10 kΩ pull-down), sonuç üç LED’de: kırmızı **C** (4), sarı **S₁** (2), yeşil **S₀** (1). Bit 0 yarım, bit 1 tam toplayıcı. Başlangıçta A = 01, B = 10. Dikkat: ikinci bitin **elde girişi** C₀’a değil GND’ye bağlanmış.',
    steps: [
      { kind: 'calc', text: '1011₂ sayısının onluk karşılığı kaçtır?', unit: '', answer: 11, tol: 0, abs: 0.01, why: '8 + 0 + 2 + 1 = 11 (onaltılık B).' },
      { kind: 'calc', text: 'Anahtarlarda A = 01₂ ve B = 10₂ var. A + B toplamı onluk olarak kaçtır?', unit: '', answer: 3, tol: 0, abs: 0.01, why: '1 + 2 = 3 = 011₂: hiçbir bitte iki 1 üst üste gelmediğinden elde oluşmaz.' },
      { kind: 'measure', text: 'LED’lerden sonucu oku (C = 4, S₁ = 2, S₀ = 1; yananların ağırlıklarını topla).', unit: '', answer: (x) => sumOf(x), tol: 0, abs: 0.01, why: 'S₁ ve S₀ yanıyor: 011₂ = 3. Elde gerekmediği için devredeki hata henüz görünmüyor.' },
      { text: 'Şimdi **A = 01, B = 01** yap (yalnız 2. ve 4. kollar açık). Beklenen 1 + 1 = 2; LED’ler ne gösteriyor?', hint: 'DIP anahtarı seç: 3. kolu kapat, 4. kolu aç.', check: (x) => { const [a1, a0, b1, b0] = dipBits(x); return !a1 && a0 && !b1 && b0; }, why: 'Bit 0’da 1 + 1 = 10₂: S₀ = 0, C₀ = 1. Elde üst bite ulaşmıyorsa sonuç 00 görünür.' },
      { kind: 'predict', text: 'Sonuç neden 2 değil de 0 çıktı?', options: ['XOR kapısı arızalı', 'C₀ eldesi ikinci bitin elde girişine bağlı değil', 'LED dirençleri büyük', 'İkilikte 1 + 1 = 0’dır'], answer: 1, why: 'S₁ = A₁ ⊕ B₁ ⊕ C_gir; C_gir GND’ye bağlı olduğundan C₀ = 1 bilgisi kayboluyor.' },
      { text: 'Hatayı onar: elde girişini GND’ye bağlayan siyah kabloyu sil, **U2’nin 1Y çıkışını (C₀)** elde girişine (U2 3B / U1 3B) bağla. Sonuç 2 olmalı.', hint: 'U2 (74HC08) 3. bacak = 1Y, 10. bacak = 3B. GND kablosu kalırsa C₀ çıkışı kısa devre olur.', check: (x) => { const an = byLabel(x, 'U2 (VE)'); return !!an && sameNet(x, an, Q.Y1, an, Q.B3) && !sameNet(x, an, Q.B3, gnd(x), 0) && sumOf(x) === 2; }, why: 'Elde zinciri tamamlandı: S₁ = 0 ⊕ 0 ⊕ 1 = 1 → 010₂ = 2.' },
      { text: 'En büyük toplamı dene: **A = 11, B = 11** (dört kol da açık). Üç LED’den 6 okunmalı.', check: (x) => dipBits(x).every(Boolean) && sumOf(x) === 6, why: '3 + 3 = 6 = 110₂. Bit 1’de 1 + 1 + 1 = 11₂: hem S₁ hem C 1. İki bitlik toplam en çok 6 olduğundan üç çıkış biti yeter.' },
    ],
    quiz: [
      { q: '8 bitlik ikiye tümleyende 1111 1010₂ hangi sayıdır?', options: ['250', '−6', '−5', '−122'], answer: 1, explain: 'Tersi 0000 0101, +1 → 0000 0110 = 6 → sayı −6. (İşaretsiz okunursa 250.)' },
      { q: 'Tam toplayıcının elde çıkışı hangi fonksiyondur?', options: ['Üç girişin XOR’u', 'Üç girişin çoğunluğu', 'Üç girişin VE’si', 'Üç girişin VEYA’sı'], answer: 1, explain: 'C_çık = AB + C_gir(A ⊕ B) = AB + BC + AC: en az iki giriş 1.' },
      { q: '4 bitlik ikiye tümleyende 0110 + 0101 işleminin sonucu?', options: ['11, sorun yok', '1011 = −5: taşma oldu', '0001', 'Elde 1, sonuç 0'], answer: 1, explain: '6 + 5 = 11 aralığın (−8…+7) dışında; iki pozitifin toplamı negatif göründü → V = 1.' },
      { q: 'Toplayıcıyı çıkarıcıya çevirmek için ne yapılır?', options: ['A terslenir', 'B terslenir ve ilk elde girişi 1 yapılır', 'Elde zinciri kesilir', 'Çıkışlar terslenir'], answer: 1, explain: 'A − B = A + B̅ + 1.' },
    ],
    summary: ['N = Σ dᵢ·rⁱ; n bit işaretsiz 0…2ⁿ − 1, ikiye tümleyen −2ⁿ⁻¹…2ⁿ⁻¹ − 1.', '−x = x̅ + 1; çıkarma A + B̅ + 1 ile yapılır.', 'Yarım toplayıcı: S = A ⊕ B, C = AB. Tam toplayıcı: S = A ⊕ B ⊕ C_gir, C_çık = AB + C_gir(A ⊕ B).', 'Çok bitli toplamada her bitin eldesi bir üst bitin girişidir (ripple-carry); gecikme bit sayısıyla artar.'],
  },

  // ------------------------------------------------------------------ 28.2
  {
    id: 'l28-mux',
    level: 28,
    title: '28.2 Çoklayıcı, kod çözücü ve NAND’in evrenselliği',
    tagline: 'Seç, çöz, tek kapıyla kur',
    duration: '35 dk',
    parts: ['74HC00 (NAND)', '74HC04 (DEĞİL)', '74HC08 (VE)', 'DIP anahtar', '10 kΩ çekme dirençleri', 'LED × 5'],
    goals: ['2→1 çoklayıcının ifadesini yazıp De Morgan ile NAND–NAND biçimine çevirmek', '2→4 kod çözücünün her çıkışının bir minterm olduğunu göstermek', 'Yalnız NAND kullanarak DEĞİL, VE, VEYA elde etmek', 'Çoklayıcıyı genel amaçlı fonksiyon üreteci olarak kullanmak'],
    theory: [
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
      { recap: ['2→1 MUX: Y = S̅·D₀ + S·D₁; 2ⁿ→1 için n seçme hattı.', 'SOP ifadesi De Morgan ile NAND–NAND biçimine çevrilir; NAND (ve NOR) işlevsel olarak tamdır.', 'n→2ⁿ kod çözücünün her çıkışı bir mintermdir; aynı anda yalnız biri etkindir.', 'Shannon açılımı: her fonksiyon bir değişkene göre iki alt fonksiyona bölünüp çoklayıcıyla birleştirilir.', 'Gecikme farkları statik tehlike doğurur; simülatörde gecikme olmadığından görülmez.'] },
      {
        check: [
          { q: '4→1 çoklayıcının ifadesini yaz.', a: 'Y = S̅₁S̅₀·D₀ + S̅₁S₀·D₁ + S₁S̅₀·D₂ + S₁S₀·D₃: her veri girişi, seçme hatlarının bir mintermiyle çarpılır.' },
          { q: 'Yalnız NOR kapılarıyla A·B nasıl elde edilir, kaç kapı gerekir?', a: 'A·B = (A̅ + B̅)̅: iki NOR evirici olarak A̅ ve B̅’yi üretir, üçüncü NOR bunları birleştirir. 3 kapı.' },
          { q: 'Bir 2→4 kod çözücü ve bir VEYA kapısıyla F = A ⊕ B nasıl kurulur?', a: 'XOR’un 1 olduğu mintermler 01 ve 10’dur: F = Y₁ + Y₂.' },
          { q: 'Statik tehlikeyi gidermek için eklenen D₀·D₁ terimi fonksiyonu değiştirir mi?', a: 'Hayır. D₀·D₁ = 1 olan her durumda diğer terimlerden biri de zaten 1’dir (uzlaşma teoremi); terim yalnız S değişirken çıkışı 1’de tutar.' },
        ],
      },
    ],
    setup() {
      const B = bench();
      const dip = B.add('dipswitch', { s1: true }, -11, 0);
      const [D0, D1, S, A1] = [0, 1, 2, 3].map((k) => B.input(dip, k));
      const nd = B.chip('hc00', 'U1 (NAND)', 0, -8);
      const inv = B.chip('hc04', 'U2 (DEĞİL)', 0, 1);
      const an = B.chip('hc08', 'U3 (VE)', 0, 9);
      // çoklayıcı: N1 = S̅, N2 = (D0·S̅)̅, N3 = (D1·S)̅, N4 = Y
      B.wire(S, B.pin(nd, Q.A1), 'blue');
      B.wire(S, B.pin(nd, Q.B1), 'blue');
      B.wire(D0, B.pin(nd, Q.A2), 'yellow');
      B.wire(B.pin(nd, Q.Y1), B.pin(nd, Q.B2), 'white');
      B.wire(D1, B.pin(nd, Q.A3), 'green');
      B.wire(S, B.pin(nd, Q.B3), 'blue');
      B.wire(B.pin(nd, Q.Y2), B.pin(nd, Q.A4), 'orange');
      B.wire(B.pin(nd, Q.Y3), B.pin(nd, Q.B4), 'orange');
      B.led(B.pin(nd, Q.Y4), 'Y', 8, -9, 'blue');
      // kod çözücü: A0 = S, A1 = 4. kol; U2: 1Y = A̅0, 2Y = A̅1
      const nA0 = B.pin(inv, 1);
      const nA1 = B.pin(inv, 3);
      B.wire(S, B.pin(inv, 0), 'blue');
      B.wire(A1, B.pin(inv, 2), 'purple');
      B.tie(inv, [4, 8, 10, 12], B.GND);
      const dec = [
        [nA1, nA0, Q.A1, Q.B1, Q.Y1],
        [nA1, S, Q.A2, Q.B2, Q.Y2],
        [A1, nA0, Q.A3, Q.B3, Q.Y3],
        [A1, S, Q.A4, Q.B4, Q.Y4],
      ];
      dec.forEach(([hi, lo, a, b, y], i) => {
        B.wire(hi, B.pin(an, a), hi === A1 ? 'purple' : 'white');
        B.wire(lo, B.pin(an, b), lo === S ? 'blue' : 'white');
        B.led(B.pin(an, y), `Y${'₀₁₂₃'[i]}`, 8 + (i % 2) * 8, -2 + 5 * Math.floor(i / 2), ['green', 'yellow', 'red', 'white'][i]);
      });
      B.note('Anahtar 1 = D₀, 2 = D₁, 3 = S (= A₀), 4 = A₁', 0, -14);
      B.note('Üst: NAND çoklayıcı → Y · Alt: 2→4 kod çözücü → Y₀…Y₃', 4, 14, 'blue');
      return B.c;
    },
    setupText: 'Üstte **yalnız NAND** ile kurulmuş 2→1 çoklayıcı (tek 74HC00): veri girişleri D₀, D₁ (1. ve 2. kollar), seçme S (3. kol), çıkış mavi LED **Y**. Altta 74HC04 + 74HC08 ile **2→4 kod çözücü**: A₁A₀ = (4. kol, 3. kol), çıkışlar Y₀…Y₃. Başlangıçta D₀ = 1, diğerleri 0.',
    steps: [
      { kind: 'predict', text: 'Şu anda D₀ = 1, D₁ = 0, S = 0 ve Y yanıyor. S = 1 yapılırsa ne olur?', options: ['Y yanmaya devam eder', 'Y söner: çıkış artık D₁’i izler', 'İki giriş toplanır', 'Çıkış belirsiz olur'], answer: 1, why: 'Y = S̅·D₀ + S·D₁ → S = 1 iken Y = D₁ = 0.' },
      { text: 'Dene: **S = 1** yap (3. kol), D₀ = 1 ve D₁ = 0 kalsın. Y sönmeli.', check: (x) => { const [d0, d1, s] = dipBits(x); return d0 && !d1 && s && !on(x, 'Y'); }, why: 'D₀ = 1, D₁ = 0 bağlantısıyla çoklayıcı bir **evirici** gibi davranır: Y = S̅ (Shannon açılımı).' },
      { text: 'Veri girişlerini değiş tokuş et: **D₀ = 0, D₁ = 1** (S = 1 kalsın). Y yeniden yanmalı.', check: (x) => { const [d0, d1, s] = dipBits(x); return !d0 && d1 && s && on(x, 'Y'); }, why: 'Şimdi Y = S: aynı donanım, veri girişlerine göre başka bir fonksiyon — arama tablosu (LUT) fikri.' },
      { kind: 'calc', text: 'Kod çözücüde A₁A₀ = 10₂ uygulanırsa kaç numaralı çıkış etkin olur?', unit: '', answer: 2, tol: 0, abs: 0.01, why: 'Çıkış numarası = girişteki ikilik sayı: Y₂ = A₁·A̅₀.' },
      { text: 'Uygula: **A₁ = 1 (4. kol açık), A₀ = S = 0 (3. kol kapalı)**. Yalnız bir kod çözücü LED’i yanmalı.', check: (x) => { const b = dipBits(x); return b[3] && !b[2] && decOf(x) >= 0; }, why: 'Dört mintermden yalnız biri 1 olabilir; diğer üç VE kapısının en az bir girişi 0’dır.' },
      { kind: 'measure', text: 'Yanan kod çözücü çıkışının numarasını oku (Y₀ → 0 … Y₃ → 3).', unit: '', answer: (x) => decOf(x), tol: 0, abs: 0.01, why: 'A₁A₀ = 10₂ = 2 → kırmızı Y₂ yanar: hesapla aynı.' },
      { kind: 'calc', text: 'Üstteki çoklayıcı Y = S̅·D₀ + S·D₁ ifadesini yalnız 2 girişli NAND ile kuruyor. Toplam kaç NAND kapısı kullanıldı?', unit: '', answer: 4, tol: 0, abs: 0.01, why: 'S̅ için 1, iki çarpım için 2, birleştirme için 1: tam bir 74HC00. VE–VEYA–DEĞİL ile aynı devre üç ayrı entegre isterdi.' },
    ],
    quiz: [
      { q: '8→1 çoklayıcının kaç seçme girişi vardır?', options: ['2', '3', '4', '8'], answer: 1, explain: '2ⁿ = 8 → n = 3.' },
      { q: 'Girişleri birbirine bağlanmış 2 girişli NAND hangi kapıdır?', options: ['VE', 'VEYA', 'DEĞİL', 'Tampon'], answer: 2, explain: '(A·A)̅ = A̅.' },
      { q: '3→8 kod çözücünün Y₅ çıkışı hangi mintermdir?', options: ['A₂·A̅₁·A₀', 'A̅₂·A₁·A̅₀', 'A₂·A₁·A̅₀', 'A₂·A₁·A₀'], answer: 0, explain: '5 = 101₂ → A₂ = 1, A₁ = 0, A₀ = 1.' },
      { q: '2→1 çoklayıcıda D₀ = 0, D₁ = B bağlanırsa Y hangi fonksiyondur?', options: ['S + B', 'S·B', 'S ⊕ B', 'S̅·B'], answer: 1, explain: 'Y = S̅·0 + S·B = S·B.' },
    ],
    summary: ['2→1 MUX: Y = S̅·D₀ + S·D₁; 2ⁿ→1 için n seçme hattı.', 'SOP ifadesi De Morgan ile NAND–NAND biçimine çevrilir; NAND (ve NOR) işlevsel olarak tamdır.', 'n→2ⁿ kod çözücünün her çıkışı bir mintermdir; aynı anda yalnız biri etkindir.', 'Çoklayıcı, veri girişlerine verilenlere göre her fonksiyonu üretir (Shannon açılımı, LUT).'],
  },

  // ------------------------------------------------------------------ 28.3
  {
    id: 'l28-mandal',
    level: 28,
    title: '28.3 Mandallar ve flip-flop’lar',
    tagline: 'Geri besleme belleği doğurur',
    duration: '35 dk',
    parts: ['74HC02 (NOR)', '74HC74 (D flip-flop)', 'DIP anahtar', '10 kΩ çekme dirençleri', 'LED × 3'],
    goals: ['Çapraz bağlı iki NOR kapısının neden iki kararlı durumu olduğunu açıklamak', 'SR mandalın karakteristik denklemini yazmak ve yasak girişi tanımak', 'Seviye duyarlı mandal ile kenar tetiklemeli flip-flop’u ayırt etmek', 'Kurulma/tutma sürelerini ve yarı kararlılığı (metastability) açıklamak'],
    theory: [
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
      { formula: 't_kur (setup):  D kenardan ÖNCE en az bu kadar sabit kalmalı\nt_tut (hold):   D kenardan SONRA en az bu kadar sabit kalmalı\nf_max = 1 / (t_cq + t_mantık + t_kur)', where: '74HC74 (5 V): t_kur ≈ 15–20 ns, t_tut ≈ 0–3 ns, saat→Q gecikmesi t_cq ≈ 15–20 ns. İki flip-flop arasındaki kombinasyonel mantık ne kadar uzunsa saat o kadar yavaş olmak zorundadır.' },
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
      { recap: ['Çapraz bağlı iki NOR/NAND iki kararlıdır: iki evirici halkası kendini destekler, 1 bit saklar.', 'SR mandal: Q⁺ = S + R̅·Q; NOR’da 11, NAND’de 00 yasaktır.', 'Kapılı D mandal saat seviyesi boyunca saydam, D flip-flop yalnız kenardaki D’yi alır: Q⁺ = D.', 'T ≥ t_cq + t_mantık + t_kur; tutma koşulu saat frekansından bağımsızdır.', 'Kurulma/tutma penceresi çiğnenirse yarı kararlılık; asenkron girişler çift flip-flop’la eşzamanlanır. Simülatörde bu etkiler yoktur.'] },
      {
        check: [
          { q: 'NOR mandalda S = 0, R = 0 iken Q’nun değeri neye bağlıdır?', a: 'Yalnız geçmişe: en son hangi giriş etkin olduysa (S ise 1, R ise 0) o değer tutulur. Q⁺ = S + R̅·Q = Q.' },
          { q: 'Bir D flip-flop’un Q̅ çıkışı D’ye bağlanıyor. Saat 2 kHz ise Q’nun frekansı kaç olur, neden?', a: '1 kHz. Her yükselen kenarda Q terslenir; iki kenarda bir tam periyot oluşur. Kapılı mandalla aynı bağlantı saat 1 iken salınırdı.' },
          { q: 'Tutma (hold) ihlali olan bir devrede saat frekansını yarıya indirmek sorunu çözer mi?', a: 'Hayır. Tutma koşulu aynı kenarın tetiklediği yolun en kısa gecikmesiyle ilgilidir, periyot denklemde yoktur. Çözüm yola gecikme eklemektir.' },
          { q: 'Eşzamanlayıcıdaki ikinci flip-flop MTBF’yi neden toplama değil çarpma etkisiyle büyütür?', a: 'Çözülme süresi bir periyot uzar ve MTBF bu süreye üstel bağlıdır: e^((t + T)/τ) = e^(t/τ)·e^(T/τ).' },
        ],
      },
    ],
    setup() {
      const B = bench();
      const dip = B.add('dipswitch', { s2: true }, -11, 0);
      const [S, R, D, CLK] = [0, 1, 2, 3].map((k) => B.input(dip, k));
      const nr = B.chip('hc02', 'U1 (NOR)', 0, -6);
      const ff = B.chip('hc74', 'U2 (D-FF)', 0, 5);
      // Q = NOR(R, Q̅), Q̅ = NOR(S, Q)
      B.wire(R, B.pin(nr, N.A1), 'green');
      B.wire(B.pin(nr, N.Y2), B.pin(nr, N.B1), 'white');
      B.wire(S, B.pin(nr, N.A2), 'yellow');
      B.wire(B.pin(nr, N.Y1), B.pin(nr, N.B2), 'orange');
      B.tie(nr, [N.A3, N.B3, N.A4, N.B4], B.GND);
      B.led(B.pin(nr, N.Y1), 'Q', 8, -9, 'green');
      B.led(B.pin(nr, N.Y2), 'Q̅', 8, -4, 'red');
      B.wire(D, B.pin(ff, F.D1), 'blue');
      B.wire(CLK, B.pin(ff, F.CLK1), 'purple');
      B.tie(ff, [F.CLR1, F.PRE1, F.CLR2, F.PRE2], B.VCC);
      B.tie(ff, [F.D2, F.CLK2], B.GND);
      B.led(B.pin(ff, F.Q1), 'Q_D', 8, 4, 'blue');
      B.note('Anahtar 1 = S, 2 = R (NOR mandal) · 3 = D, 4 = CLK (74HC74)', 0, -12);
      return B.c;
    },
    setupText: 'Üstte 74HC02’nin iki NOR kapısından **SR mandal**: S = 1. kol, R = 2. kol; yeşil LED Q, kırmızı LED Q̅. Altta bir **74HC74 D flip-flop**: D = 3. kol, saat = 4. kol (elle), mavi LED Q_D. Başlangıçta R = 1 (mandal silinmiş: Q = 0, Q̅ = 1).',
    steps: [
      { text: 'Önce **R = 0** yap (mandal 0’ı tutar, LED’ler değişmez), sonra **S = 1** yap: Q yanmalı, Q̅ sönmeli.', hint: '2. kolu kapat, 1. kolu aç.', check: (x) => { const [s, r] = dipBits(x); return s && !r && on(x, 'Q') && !on(x, 'Q̅'); }, why: 'S = 1 alttaki NOR’u 0’a zorlar (Q̅ = 0); üstteki NOR’un iki girişi de 0 olur → Q = 1.' },
      { kind: 'calc', text: 'Karakteristik denklem Q⁺ = S + R̅·Q. Şimdi S’yi 0 yaparsan (S = 0, R = 0, Q = 1) Q⁺ kaç olur?', unit: '', answer: 1, tol: 0, abs: 0.01, why: 'Q⁺ = 0 + 1·1 = 1: girişler pasifken mandal durumunu korur.' },
      { text: 'Doğrula: **S = 0** yap. S ve R ikisi de 0 iken Q yanık kalmalı.', check: (x) => { const [s, r] = dipBits(x); return !s && !r && on(x, 'Q') && !on(x, 'Q̅'); }, why: 'Aynı giriş (00) az önce Q = 0 verirken şimdi Q = 1 veriyor: çıkış geçmişe bağlı → 1 bitlik bellek.' },
      { kind: 'predict', text: 'NOR mandalda S = R = 1 yapılırsa LED’ler ne gösterir?', options: ['İkisi de yanar', 'İkisi de söner (Q = Q̅ = 0)', 'Q yanar, Q̅ söner', 'Hızla yanıp sönerler'], answer: 1, why: 'Girişi 1 olan NOR’un çıkışı kesinlikle 0’dır; iki çıkış birbirinin tümleyeni olmaktan çıkar. İstersen dene — sonra S ve R’yi **tek tek** bırak.' },
      { text: 'Flip-flop’a geç: saat 0 iken **D = 1** yap (3. kol). Q_D hâlâ sönük olmalı.', check: (x) => { const b = dipBits(x); return b[2] && !b[3] && !on(x, 'Q_D'); }, why: 'Kenar gelmeden veri içeri alınmaz: flip-flop saydam değildir.' },
      { text: 'Şimdi **CLK’yi 0 → 1** yap (4. kol): yükselen kenarda Q_D yanmalı.', check: (x) => { const b = dipBits(x); return b[2] && b[3] && on(x, 'Q_D'); }, why: 'Q⁺ = D: yükselen kenar anındaki D = 1 Q’ya kopyalandı.' },
      { kind: 'measure', text: 'CLK = 1 dururken **D’yi yeniden 0** yap ve Q_D’yi oku (yanık = 1, sönük = 0).', unit: '', answer: (x) => bit(x, 'Q_D'), tol: 0, abs: 0.01, why: 'Q_D = 1 kalır: saat seviyesi 1 olsa da flip-flop D’yi izlemez; yeni değer ancak bir sonraki yükselen kenarda alınır. Kapılı mandal olsaydı Q hemen 0’a düşerdi.' },
    ],
    quiz: [
      { q: 'NAND kapılarıyla kurulan SR mandalda yasak giriş hangisidir?', options: ['S̅ = R̅ = 1', 'S̅ = R̅ = 0', 'S̅ = 0, R̅ = 1', 'Yasak giriş yoktur'], answer: 1, explain: 'NAND mandal aktif düşüktür; 00’da iki çıkış da 1 olur. 11 “tut” durumudur.' },
      { q: 't_cq = 20 ns, t_mantık = 25 ns, t_kur = 5 ns ise en yüksek saat frekansı?', options: ['50 MHz', '40 MHz', '20 MHz', '22 MHz'], answer: 2, explain: 'T_min = 20 + 25 + 5 = 50 ns → 20 MHz.' },
      { q: 'Kapılı D mandal ile D flip-flop’un farkı?', options: ['Mandal saat seviyesi boyunca saydam, flip-flop yalnız kenarda örnekler', 'Mandal daha çok bit saklar', 'Flip-flop saatsiz çalışır', 'Fark yoktur'], answer: 0, explain: 'Flip-flop = ters fazlı iki mandal (ana–uydu).' },
      { q: 'Asenkron bir buton sinyali senkron sisteme nasıl alınmalı?', options: ['Doğrudan mantığa', 'Art arda iki flip-flop’tan (eşzamanlayıcı) geçirilerek', 'Bir VE kapısından', 'Saat hattına bağlanarak'], answer: 1, explain: 'İlk flip-flop yarı kararlı kalsa bile bir saat periyodu içinde çözülür; MTBF üstel artar.' },
    ],
    summary: ['Çapraz bağlı iki NOR/NAND iki kararlıdır: 1 bit saklar.', 'SR mandal: Q⁺ = S + R̅·Q; NOR’da 11, NAND’de 00 yasaktır.', 'D flip-flop yalnız saat kenarındaki D’yi alır: Q⁺ = D.', 'Kurulma/tutma penceresi çiğnenirse yarı kararlılık; asenkron girişler çift flip-flop’la eşzamanlanır.'],
  },

  // ------------------------------------------------------------------ 28.4
  {
    id: 'l28-kaydirma',
    level: 28,
    title: '28.4 Kaydırmalı yazmaçlar ve Johnson sayıcı',
    tagline: 'Her kenarda bir adım sağa',
    duration: '35 dk',
    parts: ['74HC74 × 2 (dört D flip-flop)', 'Sinyal jeneratörü (4 Hz saat)', 'DIP anahtar (seri giriş)', 'LED × 4', 'Osiloskop'],
    goals: ['Ortak saatli D flip-flop zincirinin veriyi her kenarda bir kat kaydırdığını göstermek', 'Seri–paralel (SIPO) dönüşümde gereken saat sayısını hesaplamak', 'Halka ve Johnson sayıcının durum sayılarını ve çıkış frekansını türetmek', 'Kullanılmayan durumları ve kendiliğinden başlama sorununu açıklamak'],
    theory: [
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
      { recap: ['Kaydırmalı yazmaç: ortak saat, Dᵢ = Qᵢ₋₁; her kenarda bir kat ilerler, çünkü t_cq > t_tut.', 'SIPO/PISO seri ↔ paralel dönüşüm yapar; n bit n saat sürer, ilk giren bit en uzağa gider.', 'Halka sayıcı n, Johnson sayıcı 2n durum; Johnson’da f_Q = f_saat / (2n), %50 görev oranı.', 'Johnson durumları iki girişli VE ile hatasız çözülür; ardışık durumlar tek bitte farklıdır.', 'Kullanılmayan durumlar asalak döngü kurar: sıfırlama ya da kendini düzelten geri besleme gerekir.'] },
      {
        check: [
          { q: '8 bitlik SIPO yazmaca 1 MHz saatle bir bayt yüklemek ne kadar sürer?', a: '8 kenar × 1 µs = 8 µs. Çıkışların titrememesi için ardından tek bir RCLK kenarı verilir.' },
          { q: 'Dört katlı halka sayıcı 1000 ile başlatılıyor. Altı kenar sonra durum nedir?', a: 'Tek 1 her kenarda bir kat ilerler ve dört kenarda başa döner: altı kenar = 4 + 2 → 0010 (Q₂ = 1).' },
          { q: 'Johnson sayıcıda neden ikilik sayıcıdaki gibi çözücü darbeleri (glitch) oluşmaz?', a: 'Ardışık iki durum tek bitte farklıdır; iki bitin farklı anlarda değişip ara bir hatalı durumdan geçme olasılığı yoktur.' },
          { q: 'Kapılı mandallardan kaydırmalı yazmaç yapılsa ne olurdu?', a: 'Saat 1 olduğu sürece bütün mandallar saydam olur, veri tek saat darbesinde zincirin sonuna kadar süzülür; kaydırma tanımsızlaşır.' },
        ],
      },
    ],
    setup() {
      const B = bench();
      const dip = B.add('dipswitch', {}, -11, 0);
      const SER = B.input(dip, 0);
      const u1 = B.chip('hc74', 'U1 (Q₀, Q₁)', -2, 0);
      const u2 = B.chip('hc74', 'U2 (Q₂, Q₃)', 6, 0);
      const fg = B.add('funcgen', { waveform: 'square', freq: 4, amplitude: 2.5, offset: 2.5 }, -6, -9);
      fg.label = 'Saat';
      B.wire(B.T(fg, 'GND'), B.GND, 'black');
      for (const u of [u1, u2]) {
        B.tie(u, [F.CLR1, F.PRE1, F.CLR2, F.PRE2], B.VCC);
        B.wire(B.T(fg, 'Çıkış'), B.pin(u, F.CLK1), 'yellow');
        B.wire(B.T(fg, 'Çıkış'), B.pin(u, F.CLK2), 'yellow');
      }
      B.wire(SER, B.pin(u1, F.D1), 'blue'); // seri giriş → D₀
      B.wire(B.pin(u1, F.Q1), B.pin(u1, F.D2), 'green'); // Q₀ → D₁
      B.wire(B.pin(u1, F.Q2), B.pin(u2, F.D1), 'green'); // Q₁ → D₂
      B.wire(B.pin(u2, F.Q1), B.pin(u2, F.D2), 'green'); // Q₂ → D₃
      const outs = [B.pin(u1, F.Q1), B.pin(u1, F.Q2), B.pin(u2, F.Q1), B.pin(u2, F.Q2)];
      outs.forEach((o, i) => B.led(o, `Q${'₀₁₂₃'[i]}`, -6 + 7 * i, 7, ['green', 'yellow', 'red', 'blue'][i]));
      const sc = B.add('scope', { timeDiv: 0.5, vDiv1: 5, vDiv2: 5 }, 8, -10);
      B.wire(B.T(sc, 'CH1'), B.T(fg, 'Çıkış'), 'yellow');
      B.wire(B.T(sc, 'CH2'), B.pin(u2, F.Q2), 'blue');
      B.wire(B.T(sc, 'GND'), B.GND, 'black');
      B.note('4 bit kaydırmalı yazmaç: SER (anahtar 1) → Q₀ → Q₁ → Q₂ → Q₃', 0, -14);
      return B.c;
    },
    setupText: 'İki 74HC74’ün dört D flip-flop’u **ortak 4 Hz saatle** zincirlenmiş: seri giriş (DIP 1. kol, pull-down) → Q₀ → Q₁ → Q₂ → Q₃. Her çıkışta bir LED var; osiloskop CH1 saat, CH2 Q₃. Başlangıçta seri giriş 0, yazmaç boş.',
    steps: [
      { kind: 'calc', text: 'Seri girişi 1 yaptıktan sonra bu 1’in Q₃’e ulaşması için kaç yükselen saat kenarı gerekir?', unit: '', answer: 4, tol: 0, abs: 0.01, why: 'Her kenar bir kat: Q₀, Q₁, Q₂, Q₃ → 4 kenar (4 Hz’de 1 s). n bitlik seri–paralel dönüşüm n saat sürer.' },
      { text: '**Seri girişi 1 yap** (1. kol) ve LED’lerin soldan sağa birer birer yanışını izle; dördü de yanana kadar bekle.', check: (x) => dipBits(x)[0] && ['Q₀', 'Q₁', 'Q₂', 'Q₃'].every((n) => on(x, n)), why: '1000 → 1100 → 1110 → 1111: veri saatle eşzamanlı ilerledi; dört bit artık paralel olarak okunabilir (SIPO).' },
      { kind: 'predict', text: 'Seri giriş yerine D₀’a **Q̅₃** bağlanırsa (Johnson sayıcı) devre kaç farklı durumdan geçer?', options: ['4', '8', '15', '16'], answer: 1, why: '2n = 8: dört kenarda 1’ler dolar, dört kenarda boşalır.' },
      { text: 'Johnson sayıcıya çevir: U1’in **1D** girişine (2. bacak) giden mavi kabloyu DIP anahtardan söküp **U2’nin 2Q̅** çıkışına (8. bacak) bağla.', hint: 'Kabloyu sil ve U2 8. bacak ↔ U1 2. bacak arasına yenisini çek. Seri giriş anahtarı artık devrede olmamalı.', check: (x) => { const u1 = byLabel(x, 'U1 (Q₀, Q₁)'); const u2 = byLabel(x, 'U2 (Q₂, Q₃)'); return !!u1 && !!u2 && sameNet(x, u1, F.D1, u2, F.NQ2) && !sameNet(x, u1, F.D1, first(x, 'dipswitch'), dipOut(0)); }, why: 'D₀ = Q̅₃: son kat 0 iken zincire 1, 1 iken 0 girer — bükülü halka.' },
      { kind: 'calc', text: 'Saat 4 Hz. Johnson sayıcının Q₃ çıkışının frekansı kaç Hz olmalı?', unit: 'Hz', answer: 0.5, tol: 0.01, why: 'f = f_saat / (2n) = 4 / 8 = 0,5 Hz, görev oranı %50.' },
      { kind: 'measure', text: 'Osiloskop CH2’den Q₃’ün frekansını ölç (5 s’lik pencerenin dolmasını bekle).', unit: 'Hz', answer: (x) => f2(x), tol: 0.06, abs: 0.03, why: '8 saat periyodunda bir tur: ölçüm 0,5 Hz ile hesabı doğrular.' },
      { kind: 'calc', text: '4 flip-flop 16 durum kodlayabilir. Johnson sayıcı bunların kaçını **kullanmaz**?', unit: '', answer: 8, tol: 0, abs: 0.01, why: '16 − 2n = 8. Kullanılmayan durumlar kendi aralarında ikinci bir döngü kurar; gerçek tasarımda sıfırlama ya da kendini düzelten mantık gerekir.' },
    ],
    quiz: [
      { q: '74HC595’te RCLK (mandal saati) ne işe yarar?', options: ['Veriyi kaydırır', 'Kaydırılan 8 biti çıkış bacaklarına aynı anda aktarır', 'Yazmacı sıfırlar', 'Çıkışları yüksek empedansa alır'], answer: 1, explain: 'Kaydırma sırasında çıkışlar eski değerinde kalır; RCLK kenarında hep birlikte güncellenir.' },
      { q: '5 flip-flop’lu Johnson sayıcı 1 kHz saatle hangi frekansta çıkış verir?', options: ['200 Hz', '100 Hz', '31,25 Hz', '500 Hz'], answer: 1, explain: '1000 / (2·5) = 100 Hz.' },
      { q: '0000 0110₂ sayısı bir bit sola kaydırılırsa?', options: ['3', '6', '12', '24'], answer: 2, explain: '0000 1100₂ = 12: sola kaydırma 2 ile çarpar.' },
      { q: 'Halka sayıcının (D₀ = Qₙ₋₁) doğru çalışması için başlangıçta ne gerekir?', options: ['Tüm bitler 0', 'Tek bir bit 1 (ön yükleme)', 'Saat durdurulmalı', 'Hiçbir şey'], answer: 1, explain: '0000 durumunda dolaşacak 1 yoktur; halka sayıcı kendiliğinden başlamaz.' },
    ],
    summary: ['Kaydırmalı yazmaç: ortak saat, Dᵢ = Qᵢ₋₁; her kenarda bir kat.', 'SIPO/PISO seri ↔ paralel dönüşüm yapar; n bit n saat sürer (74HC595: SIPO + çıkış mandalı).', 'Halka sayıcı n, Johnson sayıcı 2n durum; f_Q = f_saat / (2n), %50 görev oranı.', 'Kullanılmayan durumlar için sıfırlama ya da kendini düzelten tasarım gerekir.'],
  },

  // ------------------------------------------------------------------ 28.5
  {
    id: 'l28-senkron',
    level: 28,
    title: '28.5 Senkron ardışıl devre tasarımı',
    tagline: 'Durum diyagramından kapılara',
    duration: '40 dk',
    parts: ['74HC74 (çift D flip-flop)', '74HC86 (XOR)', '74HC02 (NOR)', 'Sinyal jeneratörü (3 Hz saat)', 'LED × 3', 'Osiloskop'],
    goals: ['Durum diyagramı → durum tablosu → uyarma denklemleri tasarım akışını uygulamak', 'D flip-flop için uyarma denklemlerini Karnaugh haritasıyla (farketmez durumlarla) sadeleştirmek', 'Mod-4 senkron sayıcıyı mod-3 sayıcıya dönüştürüp frekansını ölçmek', 'Kullanılmayan durumun kendiliğinden döngüye döndüğünü denetlemek'],
    theory: [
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
      { recap: ['Akış: durum diyagramı → durum tablosu → durum atama → uyarma denklemleri → devre.', 'D flip-flop’ta D = Q⁺; durum tablosunun sonraki durum sütunu doğrudan D haritasıdır.', 'Kullanılmayan durumlar farketmezdir, ama seçimden sonra döngüye döndükleri mutlaka denetlenir.', 'Mod-4: D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀ (kendine 1 ekleyen yazmaç); Gray: D₁ = Q₀, D₀ = Q̅₁.', 'Mealy makinesi bir durum az kullanır, çıkışı girişe bağlıdır; Moore çıkışı yalnız duruma bağlıdır.'] },
      {
        check: [
          { q: '5 durumlu bir makinenin kaç durumu farketmez olarak kullanılabilir?', a: '⌈log₂ 5⌉ = 3 flip-flop 8 durum kodlar; 8 − 5 = 3 kullanılmayan durum farketmez olur.' },
          { q: 'Mod-4 sayıcıda D₁ = Q₁ ⊕ Q₀ yerine yanlışlıkla D₁ = Q₀ bağlanırsa (D₀ = Q̅₀ kalsın) 00’dan başlayan sayıcı hangi durumlardan geçer?', a: '00 → 01 → 10 → 01 → 10 …: Q₁ her kenarda bir önceki Q₀’ı alır, Q₀ döner; 01 ile 10 arasında iki durumlu bir döngü oluşur.' },
          { q: 'T flip-flop’la mod-4 sayıcı kurulsa T₀ ve T₁ ne olurdu?', a: 'T = Q ⊕ Q⁺: Q₀ her kenarda değiştiği için T₀ = 1, Q₁ yalnız Q₀ = 1 iken değiştiği için T₁ = Q₀.' },
          { q: 'Bir Moore makinesinin çıkışı neden girişteki kısa bir darbeden etkilenmez?', a: 'Moore çıkışı yalnız flip-flop’ların durumundan üretilir; durum ancak saat kenarında değişir. Kenarlar arasındaki giriş darbeleri çıkışa ulaşamaz.' },
        ],
      },
    ],
    setup() {
      const B = bench();
      const ff = B.chip('hc74', 'U1 (D-FF)', -4, 0);
      const xr = B.chip('hc86', 'U2 (XOR)', 5, -6);
      const nr = B.chip('hc02', 'U3 (NOR)', 5, 6);
      const fg = B.add('funcgen', { waveform: 'square', freq: 3, amplitude: 2.5, offset: 2.5 }, -11, -8);
      fg.label = 'Saat';
      B.wire(B.T(fg, 'GND'), B.GND, 'black');
      B.tie(ff, [F.CLR1, F.PRE1, F.CLR2, F.PRE2], B.VCC);
      B.wire(B.T(fg, 'Çıkış'), B.pin(ff, F.CLK1), 'yellow');
      B.wire(B.T(fg, 'Çıkış'), B.pin(ff, F.CLK2), 'yellow');
      // FF1 = Q₀, FF2 = Q₁
      B.wire(B.pin(ff, F.NQ1), B.pin(ff, F.D1), 'green'); // D₀ = Q̅₀
      B.wire(B.pin(ff, F.Q2), B.pin(xr, Q.A1), 'purple');
      B.wire(B.pin(ff, F.Q1), B.pin(xr, Q.B1), 'orange');
      B.wire(B.pin(xr, Q.Y1), B.pin(ff, F.D2), 'blue'); // D₁ = Q₁ ⊕ Q₀
      B.tie(xr, [Q.A2, Q.B2, Q.A3, Q.B3, Q.A4, Q.B4], B.GND);
      B.wire(B.pin(ff, F.Q2), B.pin(nr, N.A1), 'purple');
      B.wire(B.pin(ff, F.Q1), B.pin(nr, N.B1), 'orange');
      B.tie(nr, [N.A2, N.B2, N.A3, N.B3, N.A4, N.B4], B.GND);
      B.led(B.pin(ff, F.Q2), 'Q₁', 12, -8, 'red');
      B.led(B.pin(ff, F.Q1), 'Q₀', 12, -3, 'yellow');
      B.led(B.pin(nr, N.Y1), 'Z', 12, 5, 'green');
      const sc = B.add('scope', { timeDiv: 0.5, vDiv1: 5, vDiv2: 5 }, -6, 11);
      B.wire(B.T(sc, 'CH1'), B.T(fg, 'Çıkış'), 'yellow');
      B.wire(B.T(sc, 'CH2'), B.pin(ff, F.Q2), 'red');
      B.wire(B.T(sc, 'GND'), B.GND, 'black');
      B.note('Senkron mod-4 sayıcı: D₀ = Q̅₀ (yeşil), D₁ = Q₁ ⊕ Q₀ (mavi) · Z = (Q₁ + Q₀)̅', 0, -13);
      return B.c;
    },
    setupText: '**Senkron mod-4 sayıcı**: 74HC74’ün iki flip-flop’u aynı 3 Hz saati alıyor. Yeşil kablo D₀ = Q̅₀, mavi kablo D₁ = Q₁ ⊕ Q₀ (74HC86). 74HC02’nin bir NOR kapısı 00 durumunu çözüyor (yeşil LED **Z**). Kırmızı LED Q₁, sarı LED Q₀; osiloskop CH1 saat, CH2 Q₁.',
    steps: [
      { kind: 'calc', text: 'Mod-4 sayıcıda saat 3 Hz iken Q₁’in frekansı kaç Hz olmalı?', unit: 'Hz', answer: 0.75, tol: 0.01, why: 'Dört durumda bir tur: 3 / 4 = 0,75 Hz.' },
      { kind: 'measure', text: 'Osiloskop CH2’den Q₁’in frekansını ölç (5 s’lik pencere dolsun).', unit: 'Hz', answer: (x) => f2(x), tol: 0.06, abs: 0.04, why: 'Q₁ iki saat 0, iki saat 1: periyot 4 saat = 1,33 s.' },
      { kind: 'predict', text: 'Mod-3 sayıcı (00 → 01 → 10 → 00) için Karnaugh haritaları, 11 durumu farketmez alınarak hangi uyarma denklemlerini verir?', options: ['D₁ = Q₀,  D₀ = (Q₁ + Q₀)̅', 'D₁ = Q₁ ⊕ Q₀,  D₀ = Q̅₀', 'D₁ = Q̅₀,  D₀ = Q₁', 'D₁ = Q₁·Q₀,  D₀ = Q₁ + Q₀'], answer: 0, why: 'D₁ sütunu yalnız 01’de 1 (11 farketmez → Q₀); D₀ yalnız 00’da 1 → Q̅₁·Q̅₀.' },
      { text: 'Önce D₁’i değiştir: U1’in **2D** girişine (12. bacak) gelen mavi kabloyu XOR çıkışından söküp **1Q**’ya (Q₀, 5. bacak) bağla.', hint: 'Mavi kabloyu sil; U1 5. bacak ↔ U1 12. bacak arasına yeni kablo çek.', check: (x) => { const ff = first(x, 'hc74'); const xr = first(x, 'hc86'); return !!ff && sameNet(x, ff, F.D2, ff, F.Q1) && !(xr && sameNet(x, ff, F.D2, xr, Q.Y1)); }, why: 'D₁ = Q₀: Q₁, bir önceki kenardaki Q₀’ı alır.' },
      { text: 'Şimdi D₀: U1’in **1D** girişine (2. bacak) gelen yeşil kabloyu 1Q̅’dan söküp **NOR çıkışına** (U3 1Y, 1. bacak) bağla. LED’ler 00 → 01 → 10 → 00 saymalı.', hint: 'Yeşil kabloyu sil; U3 1. bacak ↔ U1 2. bacak arasına yeni kablo çek. Z LED’i zaten aynı çıkışa bağlı.', check: (x) => { const ff = first(x, 'hc74'); const nr = first(x, 'hc02'); return !!ff && !!nr && sameNet(x, ff, F.D1, nr, N.Y1) && !sameNet(x, ff, F.D1, ff, F.NQ1) && sameNet(x, ff, F.D2, ff, F.Q1); }, why: 'D₀ = (Q₁ + Q₀)̅: Q₀ yalnız 00 durumundan sonra 1 olur. Tasarım tamam — XOR kapısına artık gerek yok.' },
      { kind: 'calc', text: 'Mod-3 sayıcıda (saat 3 Hz) Q₁’in frekansı kaç Hz olmalı?', unit: 'Hz', answer: 1, tol: 0.01, why: 'Üç durumda bir tur: 3 / 3 = 1 Hz. Q₁ yalnız 10 durumunda 1 → görev oranı 1/3.' },
      { kind: 'measure', text: 'Osiloskop CH2’den Q₁’in yeni frekansını ölç (pencerenin yenilenmesi için 5–6 s bekle).', unit: 'Hz', answer: (x) => f2(x), tol: 0.06, abs: 0.05, why: 'Ölçüm 1 Hz: iki kablo değişikliğiyle sayıcının modu 4’ten 3’e indi — donanım aynı, uyarma denklemleri farklı.' },
    ],
    quiz: [
      { q: '6 durumlu bir makine için en az kaç flip-flop gerekir?', options: ['2', '3', '4', '6'], answer: 1, explain: '⌈log₂ 6⌉ = 3 (8 durumdan 2’si kullanılmaz).' },
      { q: 'D flip-flop’la tasarımda uyarma denklemi neye eşittir?', options: ['D = Q', 'D = Q⁺ (sonraki durum)', 'D = Q ⊕ Q⁺', 'D = Q̅'], answer: 1, explain: 'Q⁺ = D olduğundan sonraki durum tablosu doğrudan D haritasıdır. (T flip-flop’ta T = Q ⊕ Q⁺.)' },
      { q: 'Bu dersteki mod-3 sayıcı açılışta 11 durumunda uyanırsa ne olur?', options: ['Orada kilitlenir', 'Bir kenar sonra 10’a geçer ve döngüye girer', '00 ↔ 11 arasında gider gelir', 'Flip-flop’lar zarar görür'], answer: 1, explain: 'D₁ = Q₀ = 1, D₀ = (1 + 1)̅ = 0 → 10; kendiliğinden başlar.' },
      { q: 'Senkron sayıcının ripple sayıcıya üstünlüğü?', options: ['Daha az kapı kullanır', 'Bütün bitler aynı kenarda değişir; ara hatalı durum oluşmaz', 'Saat gerektirmez', 'Daha az güç harcar'], answer: 1, explain: 'Ripple’da her kat bir öncekini bekler; senkronda gecikme tek flip-flop + mantık kadardır.' },
    ],
    summary: ['Akış: durum diyagramı → durum tablosu → durum atama → uyarma denklemleri → devre.', 'D flip-flop’ta D = Q⁺; her D için bir Karnaugh haritası, kullanılmayan durumlar farketmez.', 'Mod-4: D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀. Mod-3: D₁ = Q₀, D₀ = (Q₁ + Q₀)̅.', 'Farketmez seçiminden sonra kullanılmayan durumların döngüye döndüğü mutlaka denetlenir.'],
  },
];
