// src/qbank/q28.js — Seviye 28: Sayısal elektronik (üniversite)
// Sayısal sonuçlar küçük benzetim fonksiyonlarıyla hesaplanır; verify bağımsız (elle bilinen) değerlerle denetler.

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',');
const bin = (v, n) => (v >>> 0).toString(2).padStart(n, '0').slice(-n);
const binS = (v, n) => bin(v, n).replace(/(.{4})(?=.)/g, '$1 ');
const toSigned = (v, n) => (v & (1 << (n - 1)) ? v - (1 << n) : v);

// ------------------------------------------------------------------ 28.1 toplayıcı
/** n bitlik ripple-carry toplayıcı: tam toplayıcılarla, bit bit */
function ripple(a, b, cin, n) {
  let c = cin;
  let s = 0;
  let cPrev = 0;
  for (let i = 0; i < n; i++) {
    const x = (a >> i) & 1;
    const y = (b >> i) & 1;
    const si = x ^ y ^ c;
    const co = (x & y) | (c & (x ^ y));
    s |= si << i;
    cPrev = c;
    c = co;
  }
  return { s, c, v: c ^ cPrev };
}
const A1 = { v: 0b11010110 };
const B1 = { x: 45 };
B1.code = (256 - B1.x) & 0xff;
const C1 = ripple(0b0111, 0b0110, 0, 4);
const D1 = ripple(0b0101, ~0b0111 & 0xf, 1, 4);
const E1 = ripple(0b10, 0b11, 0, 2);
const F1 = { n: 16, tc: 20, ts: 25 };
F1.t = (F1.n - 1) * F1.tc + F1.ts;
F1.f = 1000 / F1.t;
// elde öngörü: A = 1011, B = 0110, C0 = 1
const G1 = { a: 0b1011, b: 0b0110, c0: 1 };
G1.G = G1.a & G1.b;
G1.P = G1.a ^ G1.b;
G1.C = [G1.c0];
for (let i = 0; i < 4; i++) G1.C.push(((G1.G >> i) & 1) | (((G1.P >> i) & 1) & G1.C[i]));
G1.sum = ripple(G1.a, G1.b, G1.c0, 4);
// hatalı devre: bit 1’in elde girişi GND
const buggy = (a, b) => {
  const s0 = (a & 1) ^ (b & 1);
  const a1 = (a >> 1) & 1;
  const b1 = (b >> 1) & 1;
  return 4 * (a1 & b1) + 2 * (a1 ^ b1) + s0;
};
const H1 = { a: 0b11, b: 0b01 };
H1.shown = buggy(H1.a, H1.b);
const I1 = ripple(0b0110, ~0b1011 & 0xf, 1, 4); // 6 − (−5)
const J1 = ripple(0b1010, 0b1011, 0, 4); // −6 + −5

// ------------------------------------------------------------------ 28.2 MUX / kod çözücü
const mux = (sel, d) => d[sel];
const K2 = { f: [0, 1, 1, 0, 0, 0, 1, 1] }; // F(A,B,C) = Σm(1,2,6,7)
K2.ones = K2.f.reduce((s, v) => s + v, 0);
K2.data = [0, 1, 2, 3].map((ab) => {
  const f0 = K2.f[2 * ab];
  const f1 = K2.f[2 * ab + 1];
  return f0 === f1 ? String(f0) : f1 ? 'C' : 'C̅';
});
K2.check = K2.f.every((v, m) => {
  const ab = m >> 1;
  const c = m & 1;
  const d = K2.data.map((x) => (x === 'C' ? c : x === 'C̅' ? 1 - c : Number(x)));
  return mux(ab, d) === v;
});
const L2 = { n: 32, k: 4 };
L2.count = 0;
for (let m = L2.n; m > 1; m = Math.ceil(m / L2.k)) L2.count += Math.ceil(m / L2.k);
// BCD asal: F = B̅C + BD (A B C D, A en anlamlı)
const primeF = (v) => {
  const B = (v >> 2) & 1;
  const C = (v >> 1) & 1;
  const D = v & 1;
  return ((1 - B) & C) | (B & D);
};
const nand = (x, y) => 1 - (x & y);
const primeNand = (v) => {
  const B = (v >> 2) & 1;
  const C = (v >> 1) & 1;
  const D = v & 1;
  const nB = nand(B, B);
  return nand(nand(nB, C), nand(B, D));
};
const M2 = { ok: 0 };
for (let v = 0; v <= 9; v++) if (primeF(v) === ([2, 3, 5, 7].includes(v) ? 1 : 0) && primeNand(v) === primeF(v)) M2.ok++;
const xorNand = (a, b) => {
  const m = nand(a, b);
  return nand(nand(a, m), nand(b, m));
};
const N2 = { ok: [0, 1, 2, 3].every((v) => xorNand(v >> 1, v & 1) === ((v >> 1) ^ (v & 1))) };

// ------------------------------------------------------------------ 28.3 mandal / flip-flop
const norLatch = (seq, q0 = 0) => {
  let q = q0;
  const out = [];
  for (const [s, r] of seq) {
    q = s | ((1 - r) & q);
    out.push(q);
  }
  return out;
};
const A3 = { seq: [[0, 1], [0, 0], [1, 0], [0, 0], [0, 1]] };
A3.out = norLatch(A3.seq);
const nandLatch = (seq, q0 = 0) => {
  let q = q0;
  const out = [];
  for (const [sn, rn] of seq) {
    if (!sn && rn) q = 1;
    else if (sn && !rn) q = 0;
    out.push(q);
  }
  return out;
};
const B3 = { seq: [[1, 0], [1, 1], [0, 1], [1, 1]] };
B3.out = nandLatch(B3.seq, 1);
const C3 = { tcq: 15, tg: 9, ng: 3, tsu: 18 };
C3.T = C3.tcq + C3.tg * C3.ng + C3.tsu;
C3.f = 1000 / C3.T;
const D3 = { tcqMin: 5, tlMin: 2, th: 3, skew: 5 };
D3.slack = D3.tcqMin + D3.tlMin - (D3.th + D3.skew);
const E3 = { skew: 5 };
E3.T = C3.T - E3.skew;
E3.f = 1000 / E3.T;
const F3 = { tau: 0.5, tw: 0.1, fc: 10e6, fd: 1e6, tr: 5 };
F3.mtbf1 = Math.exp(F3.tr / F3.tau) / (F3.tw * 1e-9 * F3.fc * F3.fd);
F3.tr2 = F3.tr + 1e9 / F3.fc;
F3.log2 = F3.tr2 / F3.tau / Math.LN10 - Math.log10(F3.tw * 1e-9 * F3.fc * F3.fd);
F3.gain = F3.log2 - Math.log10(F3.mtbf1);

// ------------------------------------------------------------------ 28.4 kaydırma / Johnson
const johnStep = (q) => [1 - q[q.length - 1], ...q.slice(0, -1)];
const runJ = (q, k) => {
  for (let i = 0; i < k; i++) q = johnStep(q);
  return q;
};
const cycleLen = (q, step) => {
  const start = q.join('');
  let n = 0;
  do {
    q = step(q);
    n++;
  } while (q.join('') !== start && n < 100);
  return n;
};
const A4 = { n: 8, f: 1e6 };
A4.t = A4.n / A4.f;
const B4 = { n: 6, f: 12000 };
B4.states = cycleLen(Array(B4.n).fill(0), johnStep);
B4.fq = B4.f / B4.states;
B4.unused = 2 ** B4.n - B4.states;
const C4 = { k: 6 };
C4.q = runJ([0, 0, 0, 0], C4.k);
const D4 = { v: 23, s: 2, neg: -20 };
D4.left = (D4.v << D4.s) & 0xff;
D4.ar = (D4.neg >> D4.s) & 0xff;
const E4 = { chips: 3, f: 4e6 };
E4.bits = 8 * E4.chips;
E4.t = E4.bits / E4.f;
const F4 = { start: [0, 1, 0, 0] };
F4.len = cycleLen(F4.start, johnStep);
// kendini düzelten Johnson: D2 = Q1·(Q0 + Q2)
const fixStep = (q) => [1 - q[3], q[0], q[1] & (q[0] | q[2]), q[2]];
const VALID = new Set();
{
  let q = [0, 0, 0, 0];
  for (let i = 0; i < 8; i++) {
    VALID.add(q.join(''));
    q = johnStep(q);
  }
}
const G4 = { worst: 0, keeps: true };
{
  let q = [0, 0, 0, 0];
  for (let i = 0; i < 8; i++) {
    if (fixStep(q).join('') !== johnStep(q).join('')) G4.keeps = false;
    q = johnStep(q);
  }
  for (let m = 0; m < 16; m++) {
    let s = [0, 1, 2, 3].map((i) => (m >> i) & 1);
    let k = 0;
    while (!VALID.has(s.join('')) && k < 50) {
      s = fixStep(s);
      k++;
    }
    G4.worst = Math.max(G4.worst, k);
  }
}
const H4 = { states: 10 };
H4.ring = H4.states;
H4.john = H4.states / 2;
H4.bin = Math.ceil(Math.log2(H4.states));

// ------------------------------------------------------------------ 28.5 senkron tasarım
const ffCount = (n) => Math.ceil(Math.log2(n));
const mod3 = ([q1, q0]) => [q0, 1 - (q1 | q0)];
const gray = ([q1, q0]) => [q0, 1 - q1];
const mod5 = ([q2, q1, q0]) => [q1 & q0, q1 ^ q0, (1 - q2) & (1 - q0)];
const seqOf = (step, s, k) => {
  const out = [s.join('')];
  for (let i = 0; i < k; i++) {
    s = step(s);
    out.push(s.join(''));
  }
  return out;
};
const A5 = { f: 12e6, n: 5 };
A5.fq = A5.f / A5.n;
const B5 = { next11: mod3([1, 1]).join('') };
const C5 = { tcq: 15, txor: 10, tsu: 18, n: 4 };
C5.T = C5.tcq + C5.txor + C5.tsu;
C5.f = 1000 / C5.T;
C5.ripple = C5.n * C5.tcq;
const D5 = { seq: seqOf(mod5, [0, 0, 0], 5) };
D5.unused = ['101', '110', '111'].map((s) => [s, mod5(s.split('').map(Number)).join('')]);
D5.len = cycleLen([0, 0, 0], mod5);
const E5 = { grayLen: cycleLen([0, 0], gray), seq: seqOf(gray, [0, 0], 4) };
// "101" Mealy (çakışmalı): D1 = Q0·x̅, D0 = x, Z = x·Q1
const det101 = (bits) => {
  let q1 = 0;
  let q0 = 0;
  let cnt = 0;
  for (const x of bits) {
    if (x & q1) cnt++;
    [q1, q0] = [q0 & (1 - x), x];
  }
  return cnt;
};
const F5 = { str: '1101010110' };
F5.bits = F5.str.split('').map(Number);
F5.count = det101(F5.bits);
F5.brute = 0;
for (let i = 0; i + 3 <= F5.str.length; i++) if (F5.str.slice(i, i + 3) === '101') F5.brute++;
const G5 = { f: 8e6, n: 3 };
G5.fq = G5.f / 2 ** G5.n;

export default {
  level: 28,
  lessons: [
    // ================================================================ 28.1
    {
      id: 'l28-toplayici',
      intro: [
        { h: 'Konumsal sayı sistemleri' },
        { p: 'Bir sayı N = Σ dᵢ·rⁱ ile yazılır (r: taban). İkilikte her bit 2’nin bir kuvvetidir; onaltılık (hex) her 4 biti tek bir haneyle (0–F) gösterir: 1101 0110₂ = D6₁₆ = 214. n bit işaretsiz olarak 0 … 2ⁿ − 1 aralığını gösterir.' },
        { h: 'İkiye tümleyen' },
        { formula: '−x ≡ x̅ + 1  (mod 2ⁿ)        Aralık: −2ⁿ⁻¹ … +2ⁿ⁻¹ − 1\nA − B = A + B̅ + 1', where: 'x̅: bütün bitlerin tersi. En soldaki bitin ağırlığı −2ⁿ⁻¹’dir: 1101 = −8 + 4 + 1 = −3. Tek bir sıfır vardır ve toplama donanımı işaretli/işaretsiz için aynıdır.' },
        { h: 'Yarım ve tam toplayıcı' },
        { formula: 'Yarım toplayıcı:  S = A ⊕ B,   C = A·B\nTam toplayıcı:    S = A ⊕ B ⊕ C_gir,   C_çık = A·B + C_gir·(A ⊕ B) = AB + AC_gir + BC_gir', where: 'S tek eşliktir (1’lerin sayısı tekse 1); elde çoğunluk fonksiyonudur. Tam toplayıcı = iki yarım toplayıcı + bir VEYA.' },
        { table: { head: ['A', 'B', 'C_gir', 'S', 'C_çık'], rows: Array.from({ length: 8 }, (_, m) => { const a = (m >> 2) & 1; const b = (m >> 1) & 1; const c = m & 1; return [a, b, c, a ^ b ^ c, (a & b) | (c & (a ^ b))].map(String); }) } },
        { h: 'Çok bitli toplama ve taşma' },
        { p: '**Ripple-carry** toplayıcıda her bitin eldesi bir üst bitin girişidir; en kötü gecikme ≈ (n − 1)·t_elde + t_toplam, bit sayısıyla doğrusal büyür. **Elde öngörüsü** (carry lookahead) G = A·B (üret) ve P = A ⊕ B (yay) ile C_{i+1} = G_i + P_i·C_i’yi açarak bütün eldeleri iki kapı katmanında hesaplar. İşaretli toplamada **taşma** V = C_n ⊕ C_{n−1}: iki pozitifin toplamı negatif ya da iki negatifin toplamı pozitif çıkarsa V = 1.' },
        { box: 'mistake', text: 'Elde çıkışını (C_n) işaretli taşma sanmak: işaretsiz sayılarda C_n taşmayı gösterir, ikiye tümleyende ise taşma V = C_n ⊕ C_{n−1}’dir. Örnek: −1 + −1 = 1111 + 1111 → C₄ = 1 ama sonuç 1110 = −2 doğrudur (V = 0).' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: '1101 0110₂ sayısının onluk ve onaltılık karşılığı nedir?',
          solution: ['Ağırlıklar: 128 + 64 + 16 + 4 + 2.', `Toplam = ${A1.v}.`, 'Dörtlü gruplar: 1101 = D, 0110 = 6 → D6₁₆.'],
          answer: `${A1.v} = 0x${A1.v.toString(16).toUpperCase()}.`,
          verify: [[A1.v, 0xd6, 0], [A1.v, 214, 0]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '−45 sayısını 8 bitlik ikiye tümleyende yaz; bit dizisi işaretsiz okunursa kaç olur?',
          solution: ['+45 = 0010 1101.', 'Tersi: 1101 0010; +1 → 1101 0011.', `İşaretsiz okuma: ${B1.code} (= 256 − 45).`],
          answer: `${binS(B1.code, 8)} (işaretsiz ${B1.code}).`,
          verify: [[B1.code, 0b11010011, 0], [toSigned(B1.code, 8), -45, 0]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Negatif sayılar için işaret–büyüklük gösterimi yerine neden ikiye tümleyen kullanılır? İki somut üstünlük söyle.',
          solution: ['İşaret–büyüklükte iki sıfır vardır (+0 ve −0) ve toplama için işaretlere göre ayrı karşılaştırma/çıkarma devresi gerekir.', 'İkiye tümleyende tek sıfır vardır ve aynı ikilik toplayıcı işaretli ve işaretsiz sayıları değiştirmeden toplar (mod 2ⁿ aritmetiği).', 'Çıkarma da toplamaya indirgenir: A − B = A + B̅ + 1; yalnız XOR’larla B terslenir ve elde girişi 1 yapılır.'],
          answer: 'Tek sıfır; aynı toplayıcı işaretli/işaretsiz çalışır; çıkarma A + B̅ + 1 ile toplamaya indirgenir.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Tam toplayıcının doğruluk tablosundan S = A ⊕ B ⊕ C_gir ve C_çık = AB + C_gir(A ⊕ B) ifadelerini türet; C_çık’ın üç girişin çoğunluk fonksiyonu olduğunu göster.',
          solution: ['S, girişlerdeki 1 sayısı tekken 1’dir (mintermler 1, 2, 4, 7): bu tanım gereği üç girişin XOR’udur.', 'C_çık mintermleri 3, 5, 6, 7 (en az iki giriş 1): SOP = A̅BC + AB̅C + ABC̅ + ABC.', 'ABC̅ + ABC = AB; kalan A̅BC + AB̅C = C(A̅B + AB̅) = C(A ⊕ B). Böylece C_çık = AB + C(A ⊕ B).', 'Karnaugh ile en küçük biçim AB + AC + BC: her terim “iki giriş 1” durumudur → çoğunluk fonksiyonu.', 'AB + C(A ⊕ B) biçimi seçilir çünkü A ⊕ B zaten S için üretilmiştir: iki yarım toplayıcı + bir VEYA.'],
          answer: 'S = A ⊕ B ⊕ C; C_çık = AB + C(A ⊕ B) = AB + AC + BC (çoğunluk).',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '4 bitlik toplayıcıda 0111 + 0110 işlemini yap. Sonucu işaretsiz ve ikiye tümleyen olarak yorumla; taşma bayrağı V ne olur?',
          solution: [`Toplam: ${bin(C1.s, 4)}, C₄ = ${C1.c}.`, `İşaretsiz: 7 + 6 = ${C1.s} — doğru (C₄ = 0).`, `İşaretli: ${bin(C1.s, 4)} = ${toSigned(C1.s, 4)}; iki pozitifin toplamı negatif çıktı → taşma.`, `V = C₄ ⊕ C₃ = ${C1.v}.`],
          answer: `${bin(C1.s, 4)}: işaretsiz 13 doğru; işaretli −3 yanlış, V = 1.`,
          verify: [[C1.s, 13, 0], [toSigned(C1.s, 4), -3, 0], [C1.v, 1, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '4 bitlik toplayıcı–çıkarıcıyla 5 − 7 işlemini A + B̅ + 1 yöntemiyle yap. Sonuç ve elde çıkışı nedir?',
          solution: ['B = 0111 → B̅ = 1000; C₀ = 1.', `0101 + 1000 + 1 = ${bin(D1.s, 4)}, C₄ = ${D1.c}.`, `${bin(D1.s, 4)} = ${toSigned(D1.s, 4)}. Çıkarmada C₄ = 0 “ödünç alındı” (A < B) demektir.`],
          answer: `${bin(D1.s, 4)} = −2; C₄ = 0.`,
          verify: [[toSigned(D1.s, 4), -2, 0], [D1.c, 0, 0]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: 'Dersin (onarılmış) iki bitlik toplayıcısında A = 10₂, B = 11₂ uygulanıyor. Hangi LED’ler (C = 4, S₁ = 2, S₀ = 1) yanar?',
          solution: ['Bit 0: 0 + 1 = 1 → S₀ = 1, C₀ = 0.', 'Bit 1: 1 + 1 + 0 = 10₂ → S₁ = 0, C = 1.', `Sonuç ${bin(E1.s | (E1.c << 2), 3)}₂ = ${E1.s + 4 * E1.c}: kırmızı C ve yeşil S₀ yanar.`],
          answer: 'C ve S₀ yanar (101₂ = 5).',
          verify: [[E1.s + 4 * E1.c, 5, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '16 bitlik ripple-carry toplayıcıda her tam toplayıcının elde gecikmesi 20 ns, toplam (S) gecikmesi 25 ns. En kötü durum gecikmesi ve bu toplayıcıyı içeren bir yolun izin verdiği kabaca en yüksek frekans nedir?',
          given: ['n = 16', 't_elde = 20 ns', 't_S = 25 ns'],
          solution: ['En kötü durum: elde 0. bitten 15. bite kadar dalgalanır, son bitin S’si eldeyi bekler.', `t = (n − 1)·t_elde + t_S = 15·20 + 25 = ${F1.t} ns.`, `f ≈ 1/${F1.t} ns ≈ ${fmt(F1.f, 2)} MHz (flip-flop süreleri hariç).`, 'Gecikme bit sayısıyla doğrusal: 32 bitte ≈ 645 ns. Elde öngörüsü bunu logaritmik yapar.'],
          answer: `${F1.t} ns; ≈ ${fmt(F1.f, 1)} MHz.`,
          verify: [[F1.t, 325, 0]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'A = 1011, B = 0110, C₀ = 1 için üret (G) ve yay (P) bitlerini bul, elde öngörü denklemleriyle C₁…C₄’ü hesapla ve toplamı doğrula.',
          given: ['G_i = A_i·B_i', 'P_i = A_i ⊕ B_i', 'C_{i+1} = G_i + P_i·C_i'],
          solution: [`G = ${bin(G1.G, 4)}, P = ${bin(G1.P, 4)} (soldan bit 3 … bit 0).`, `C₁ = G₀ + P₀C₀ = ${G1.C[1]}; C₂ = G₁ + P₁C₁ = ${G1.C[2]}; C₃ = G₂ + P₂C₂ = ${G1.C[3]}; C₄ = G₃ + P₃C₃ = ${G1.C[4]}.`, `S_i = P_i ⊕ C_i → S = ${bin(G1.sum.s, 4)}.`, `Doğrulama: 11 + 6 + 1 = 18 = 1 0010₂ → C₄ = 1, S = 0010.`],
          answer: `C₁…C₄ = ${G1.C.slice(1).join(', ')}; S = ${bin(G1.sum.s, 4)}, C₄ = ${G1.C[4]} (18).`,
          verify: [[G1.sum.s + 16 * G1.sum.c, 18, 0], [G1.C[4], G1.sum.c, 0]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin başlangıcındaki hatalı devrede ikinci bitin elde girişi C₀ yerine GND’ye bağlıydı. A = 11₂, B = 01₂ uygulanırsa LED’ler ne gösterir? Bu ölçüm hatayı nasıl ele verir?',
          solution: ['Bit 0: 1 + 1 → S₀ = 0, C₀ = 1; ama C₀ ikinci bite ulaşmıyor.', 'Bit 1: 1 + 0 + 0 (GND) → S₁ = 1, C = 0.', `Gösterilen: ${bin(H1.shown, 3)} = ${H1.shown}; doğrusu 3 + 1 = 4 = 100₂.`, 'Hata imzası: yalnız bit 0’da elde doğan toplamlarda sonuç tam 2 eksik çıkar (kayıp elde = 2¹). Elde doğmayan toplamlar (ör. 1 + 2) doğru görünür; bu yüzden test vektörleri eldeyi zorlayacak biçimde seçilmelidir.'],
          answer: `${H1.shown} gösterir (doğrusu 4): bit 0 eldesi kayıp, sonuç 2 eksik.`,
          verify: [[H1.shown, 2, 0]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '4 bitlik ikiye tümleyen toplayıcı–çıkarıcı tasarla: bir M girişi 0 iken A + B, 1 iken A − B hesaplansın; işaretli taşma bayrağı V üretilsin. Devreyi tanımla ve 6 − (−5) işlemiyle sına.',
          solution: ['Dört tam toplayıcı ripple zinciri; her B_i bir XOR’dan geçer: B_i′ = B_i ⊕ M (M = 1’de terslenir).', 'İlk elde girişi C₀ = M: M = 1’de A + B̅ + 1 = A − B.', 'Taşma: V = C₄ ⊕ C₃ (son tam toplayıcının elde girişi ve çıkışı) — bir XOR daha.', 'Parça: 4 XOR (B tersleme) + 1 XOR (V) + 4 tam toplayıcı (ör. 74HC283).', `Sınama: A = 0110 (6), B = 1011 (−5), M = 1 → 0110 + 0100 + 1 = ${bin(I1.s, 4)}, V = ${I1.v}.`, 'Gerçek sonuç +11, 4 bitlik aralığın (−8…+7) dışında: V = 1 doğru biçimde taşmayı bildiriyor.'],
          answer: `B ⊕ M, C₀ = M, V = C₄ ⊕ C₃; 6 − (−5) → ${bin(I1.s, 4)} ve V = 1 (taşma).`,
          verify: [[I1.v, 1, 0], [I1.s, (6 + 5) & 0xf, 0]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Onaltılık gösterim neden yaygındır? 8, 16 ve 32 bitlik işaretsiz ve ikiye tümleyen aralıkları yaz.',
          solution: ['16 = 2⁴: her hex hane tam 4 bite karşılık gelir, dönüşüm hesap gerektirmez; uzun bit dizileri kısa ve okunur olur (bellek adresleri, renk kodları, yazmaç değerleri).', '8 bit: işaretsiz 0…255, işaretli −128…127.', '16 bit: 0…65 535; −32 768…32 767.', '32 bit: 0…4 294 967 295; −2 147 483 648…2 147 483 647.'],
          answer: 'Bir hex hane = 4 bit; aralıklar 0…2ⁿ − 1 ve −2ⁿ⁻¹…2ⁿ⁻¹ − 1.',
        },
        {
          kind: 'hesap',
          diff: 3,
          q: '4 bitlik ikiye tümleyende (−6) + (−5) işlemini yap. Taşmayı hem işaret kuralıyla hem V = C₄ ⊕ C₃ ile denetle.',
          solution: ['−6 = 1010, −5 = 1011.', `1010 + 1011 = ${J1.c}${bin(J1.s, 4)} → sonuç ${bin(J1.s, 4)} = +${toSigned(J1.s, 4)}, C₄ = ${J1.c}.`, 'İşaret kuralı: iki negatifin toplamı pozitif → taşma.', `Elde kuralı: C₃ = 0, C₄ = 1 → V = ${J1.v}.`, '−11 aralığın (−8…+7) dışında olduğu için taşma beklenir.'],
          answer: `${bin(J1.s, 4)} (+5 görünür), V = 1: taşma.`,
          verify: [[J1.v, 1, 0], [toSigned(J1.s, 4), 5, 0]],
        },
      ],
    },

    // ================================================================ 28.2
    {
      id: 'l28-mux',
      intro: [
        { h: 'Çoklayıcı (MUX)' },
        { p: 'Çoklayıcı, seçme girişlerinin gösterdiği veri girişini çıkışa aktaran bir **veri seçicidir**. 2ⁿ → 1 çoklayıcının n seçme hattı vardır. 2 → 1 için Y = S̅·D₀ + S·D₁. Veri girişlerine sabitler ya da değişkenler bağlanarak her fonksiyon üretilebilir (**Shannon açılımı**: F = x̅·F(x = 0) + x·F(x = 1)); FPGA’lardaki arama tabloları (LUT) bu fikirdir.' },
        { formula: 'Y = S̅·D₀ + S·D₁ = ( (D₀·S̅)̅ · (D₁·S)̅ )̅', where: 'İkinci satır yalnız NAND içerir: S̅ için 1, iki çarpım için 2, birleştirme için 1 → 4 NAND = tek 74HC00.' },
        { h: 'Kod çözücü' },
        { formula: 'Y₀ = A̅₁A̅₀   Y₁ = A̅₁A₀   Y₂ = A₁A̅₀   Y₃ = A₁A₀', where: 'n → 2ⁿ kod çözücünün her çıkışı bir **mintermdir**; aynı anda yalnız biri etkindir ve numarası girişteki ikilik sayıdır. Kod çözücü + VEYA ile her fonksiyon kurulur; bellek adres çözme tipik uygulamadır.' },
        { h: 'NAND evrenseldir' },
        { table: { head: ['İşlev', 'NAND ile', 'Kapı sayısı'], rows: [['DEĞİL', '(A·A)̅', '1'], ['VE', '((A·B)̅)̅', '2'], ['VEYA', '(A̅·B̅)̅ (De Morgan)', '3'], ['XOR', 'M = (AB)̅; ((A·M)̅·(B·M)̅)̅', '4']] } },
        { p: 'Her SOP (çarpımlar toplamı) ifadesi iki katlı VE–VEYA yapısıdır; De Morgan ile NAND–NAND yapısına doğrudan çevrilir: VE’ler NAND, VEYA da NAND olur. NOR da aynı biçimde evrenseldir (POS için).' },
        { box: 'mistake', text: 'Kapı gecikmeleri hesaba katılmadığında çoklayıcı kusursuz görünür; gerçekte D₀ = D₁ = 1 iken S değişirse S̅ yolunun gecikmesi yüzünden çıkışta kısa bir 0 darbesi (**statik-1 tehlike**, glitch) oluşabilir. Çözüm uzlaşma (consensus) terimi D₀·D₁’i eklemektir.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: '16 → 1 çoklayıcının kaç seçme girişi vardır? 3 → 8 kod çözücünün kaç çıkışı vardır ve 101 girişinde hangi çıkış etkin olur?',
          solution: ['2ⁿ = 16 → n = 4 seçme hattı.', '3 giriş → 2³ = 8 çıkış.', '101₂ = 5 → Y₅ = A₂·A̅₁·A₀ etkin.'],
          answer: '4 seçme hattı; 8 çıkış; Y₅.',
          verify: [[Math.log2(16), 4, 0], [0b101, 5, 0]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Bir kod çözücünün her çıkışının neden bir minterm olduğunu ve aynı anda neden yalnız bir çıkışın etkin olabildiğini açıkla.',
          solution: ['Her çıkış, bütün giriş değişkenlerinin (düz ya da tersi) VE’sidir: tanım gereği bir mintermdir ve yalnız tek bir giriş birleşiminde 1’dir.', 'Farklı iki minterm en az bir değişkende ayrılır (birinde x, ötekinde x̅ var); aynı girişte ikisi birden 1 olamaz.', 'Bu yüzden kod çözücü + VEYA kapısı (istenen mintermlerin VEYA’sı) her Boole fonksiyonunu kurar.'],
          answer: 'Her çıkış tüm girişlerin VE’sidir (minterm); farklı mintermler en az bir değişkende çeliştiği için yalnız biri 1 olur.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: '2 → 1 çoklayıcı ifadesini Y = S̅·D₀ + S·D₁’den başlayarak De Morgan ile yalnız 2 girişli NAND’lerden oluşan biçime çevir; kaç kapı gerektiğini göster.',
          solution: ['Çift tersleme: Y = ((S̅D₀ + SD₁)̅)̅.', 'İçteki tersi De Morgan ile aç: (X + Y)̅ = X̅·Y̅ → Y = ((S̅D₀)̅ · (SD₁)̅)̅.', '(S̅D₀)̅ ve (SD₁)̅ birer NAND; dıştaki çarpımın tersi de bir NAND.', 'S̅ için girişleri birleştirilmiş bir NAND: (S·S)̅ = S̅.', 'Toplam 4 NAND: tek bir 74HC00. VE–VEYA–DEĞİL ile aynı devre üç ayrı entegre isterdi.'],
          answer: 'Y = ((D₀·S̅)̅·(D₁·S)̅)̅, S̅ = (S·S)̅: 4 NAND.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Yalnız NAND kapılarıyla DEĞİL, VE ve VEYA nasıl elde edilir? Bu özellik neden “işlevsel tamlık” olarak adlandırılır?',
          solution: ['DEĞİL: girişleri birleştirilmiş NAND, (A·A)̅ = A̅ (1 kapı).', 'VE: NAND’in çıkışını bir NAND-DEĞİL ile tersle (2 kapı).', 'VEYA: girişleri terslenmiş NAND, (A̅·B̅)̅ = A + B (De Morgan; 3 kapı).', 'VE, VEYA ve DEĞİL ile her Boole fonksiyonu (SOP) yazılabildiğine göre, bunların hepsini üretebilen NAND tek başına her fonksiyonu kurabilir: işlevsel olarak tamdır. Üretimde tek tip kapı kullanmak ucuz ve düzenlidir.'],
          answer: 'DEĞİL 1, VE 2, VEYA 3 NAND; VE/VEYA/DEĞİL tam bir küme olduğu için NAND da tamdır.',
        },
        {
          kind: 'devre',
          diff: 1,
          q: 'Dersin kod çözücüsünde A₁ = 0 (4. kol kapalı), A₀ = S = 1 (3. kol açık). Hangi LED yanar ve bu çıkışın VE kapısına hangi sinyaller gelir?',
          solution: ['A₁A₀ = 01₂ = 1 → Y₁.', 'Y₁ = A̅₁·A₀: VE kapısının bir girişi 74HC04’ün A̅₁ çıkışı (= 1), diğeri doğrudan S = A₀ (= 1).', 'Diğer üç VE kapısının en az bir girişi 0’dır.'],
          answer: 'Y₁ yanar; girişleri A̅₁ = 1 ve A₀ = 1.',
          verify: [[0b01, 1, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'XOR fonksiyonunu yalnız 2 girişli NAND’lerle kurmak için en az kaç kapı gerekir? Devreyi yaz ve dört giriş birleşimiyle doğrula.',
          solution: ['M = (A·B)̅.', 'X = (A·M)̅, Y = (B·M)̅.', 'Çıkış = (X·Y)̅.', `Doğrulama: 00 → M = 1, X = 1, Y = 1 → 0; 01 → 1; 10 → 1; 11 → M = 0 → X = Y = 1 → 0 ${N2.ok ? '✓' : '✗'}.`, 'Toplam 4 NAND (tek 74HC00).'],
          answer: '4 NAND: M = (AB)̅, çıkış ((AM)̅(BM)̅)̅.',
          verify: [[N2.ok ? 4 : 0, 4, 0]],
        },
        {
          kind: 'tasarim',
          diff: 2,
          q: 'F(A, B, C) = Σm(1, 2, 6, 7) fonksiyonunu tek bir 4 → 1 çoklayıcı ile kur: A ve B seçme girişleri olsun, veri girişlerine 0, 1, C ya da C̅ bağla. Gerekçelendir.',
          solution: ['Shannon açılımı: AB’nin her değeri için F yalnız C’ye bağlı kalır.', 'AB = 00: m0 = 0, m1 = 1 → D₀ = C.', 'AB = 01: m2 = 1, m3 = 0 → D₁ = C̅.', 'AB = 10: m4 = m5 = 0 → D₂ = 0. AB = 11: m6 = m7 = 1 → D₃ = 1.', `Sonuç: D₀…D₃ = ${K2.data.join(', ')}; sekiz birleşimin hepsinde doğruluk tablosuyla aynı ${K2.check ? '✓' : '✗'}.`, 'Kod çözücüyle yapılsaydı 3 → 8 kod çözücü + 4 girişli VEYA gerekirdi; MUX + bir evirici daha ekonomik.'],
          answer: `D₀ = C, D₁ = C̅, D₂ = 0, D₃ = 1.`,
          verify: [[K2.check ? K2.ones : -1, 4, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '32 → 1 çoklayıcıyı yalnız 4 → 1 çoklayıcılardan bir ağaç olarak kurmak için en az kaç tane gerekir?',
          solution: ['1. kat: 32/4 = 8 MUX (en düşük iki seçme biti).', '2. kat: 8/4 = 2 MUX.', '3. kat: 2 çıkışı seçmek için 1 MUX (iki girişi kullanılır).', `Toplam ${L2.count}.`],
          answer: `${L2.count} adet 4 → 1 çoklayıcı.`,
          verify: [[L2.count, 11, 0]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Etkinleştirme (enable) girişli 2 → 4 kod çözücülerden 4 → 16 kod çözücü kurmak için kaç tane gerekir? Bağlantıyı açıkla.',
          solution: ['Çıkış katı: 16 çıkış için 4 kod çözücü; hepsinin adres girişleri A₁A₀’a ortak bağlı.', 'Seçme katı: bir kod çözücü A₃A₂’yi çözer; her çıkışı çıkış katındaki bir kod çözücünün enable girişini sürer.', 'Toplam 4 + 1 = 5. Herhangi bir anda yalnız bir çıkış kod çözücüsü etkin, onun da yalnız bir çıkışı 1.'],
          answer: '5 kod çözücü (1 seçici + 4 çıkış).',
          verify: [[4 + 1, 5, 0]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin çoklayıcısında D₀ = 1, D₁ = 0 bağlıyken çıkış S̅’yi, D₀ = 0, D₁ = 1 iken S’yi izliyor. Bu gözlemi Shannon açılımıyla yorumla ve üç değişkenli çoğunluk fonksiyonunun 2 → 1 MUX ile nasıl kurulacağını göster.',
          solution: ['Y = S̅·D₀ + S·D₁: D₀ = 1, D₁ = 0 → Y = S̅ (evirici); D₀ = 0, D₁ = 1 → Y = S (tampon). Aynı donanım veri girişlerine göre farklı fonksiyon üretir.', 'Shannon: F = A̅·F(A = 0) + A·F(A = 1).', 'Çoğunluk M(A, B, C) = AB + AC + BC: A = 0 → BC; A = 1 → B + C.', 'Dolayısıyla S = A, D₀ = B·C, D₁ = B + C olan bir 2 → 1 MUX çoğunluğu verir.'],
          answer: 'Veri girişleri fonksiyonu belirler (LUT); çoğunluk: S = A, D₀ = BC, D₁ = B + C.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Gerçek kapılarla kurulmuş 2 → 1 çoklayıcıda D₀ = D₁ = 1 iken S 1’den 0’a geçince çıkışta birkaç ns’lik bir 0 darbesi ölçülüyor. Bunu açıkla ve gidermenin yolunu göster.',
          solution: ['Mantıksal olarak Y = S̅·1 + S·1 = 1 olmalı. Ama S·D₁ terimi S düşer düşmez 0 olurken, S̅·D₀ terimi S̅’nin evirici gecikmesi kadar geç 1 olur.', 'Arada kısa bir an iki terim de 0’dır: çıkışta **statik-1 tehlike** (glitch).', 'Karnaugh haritasında iki komşu grup (S̅D₀ ve SD₁) arasında geçiş, örtülmemiş bir sınırdır.', 'Çözüm: uzlaşma terimi D₀·D₁’i ekle: Y = S̅D₀ + SD₁ + D₀D₁. D₀ = D₁ = 1 iken bu terim S’den bağımsız 1’dir.', 'Senkron sistemlerde çıkış saat kenarında örneklendiği için çoğu zaman zararsızdır; ama saat, asenkron sıfırlama ya da kesme hattı süren mantıkta tehlikelidir.'],
          answer: 'Statik-1 tehlike: S̅ yolunun gecikmesi; D₀·D₁ uzlaşma terimi eklenerek giderilir.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '4 bitlik BCD girişi (ABCD, A en anlamlı; 0–9) 2, 3, 5 ya da 7 ise yanan bir LED’i yalnız 2 girişli NAND kapılarıyla tasarla. 10–15 kullanılmayan girişleri farketmez al; en küçük ifadeyi ve kapı sayısını gerekçelendir.',
          solution: ['Mintermler: 2 (0010), 3 (0011), 5 (0101), 7 (0111); farketmez 10–15.', '2, 3 grubu farketmez 10, 11 ile B̅C olur (A ve D’den bağımsız).', '5, 7 grubu farketmez 13, 15 ile B·D olur.', 'F = B̅C + BD. Kontrol: 6 (0110) → B̅C = 0, BD = 0 ✓; 9 (1001) → 0 ✓; 1 (0001) → 0 ✓.', 'NAND–NAND: F = ((B̅·C)̅·(B·D)̅)̅; B̅ = (B·B)̅.', `Toplam 4 NAND = tek 74HC00. 0–9 arasındaki 10 girişin ${M2.ok}’unda doğru.`],
          answer: 'F = B̅C + BD → 4 NAND (tek 74HC00).',
          verify: [[M2.ok, 10, 0]],
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '8 → 1 çoklayıcıda S₂S₁S₀ = 110 uygulanıyor. Hangi veri girişi çıkışa aktarılır?',
          solution: ['Seçme kodu ikilik sayı olarak okunur: 110₂ = 4 + 2 = 6.', 'Çıkış D₆’yı izler.'],
          answer: 'D₆.',
          verify: [[0b110, 6, 0]],
        },
      ],
    },

    // ================================================================ 28.3
    {
      id: 'l28-mandal',
      intro: [
        { h: 'SR mandal: iki kapı, bir bit' },
        { p: 'Çapraz bağlı iki NOR (ya da NAND) kapısı **iki kararlı** duruma sahiptir: Q = 1, Q̅ = 0 ya da tersi. Her kapının çıkışı diğerini o durumda tutar; bu pozitif geri besleme belleği doğurur. NOR mandalda S = 1 kurar, R = 1 siler, S = R = 0 tutar; **S = R = 1 yasaktır** (iki çıkış da 0, bırakılınca sonuç kapı hızına kalır). NAND mandal aktif düşüktür; yasak giriş S̅ = R̅ = 0’dır.' },
        { formula: 'Q⁺ = S + R̅·Q        (S·R = 0 koşuluyla)', where: 'Karakteristik denklem: sonraki durumu girişler ve şimdiki durum cinsinden verir.' },
        { h: 'Seviyeden kenara: D flip-flop' },
        { p: 'Kapılı D mandal saat 1 iken **saydamdır** (Q, D’yi izler). Ters fazlı iki mandal art arda bağlanınca (ana–uydu) yalnız saat kenarındaki D değeri alınır: **kenar tetiklemeli D flip-flop**, Q⁺ = D. Senkron sistemlerde bütün durum değişiklikleri aynı kenarda olur.' },
        { formula: 'Kurulma:  T ≥ t_cq + t_mantık + t_kur  (− δ)\nTutma:    t_cq,min + t_mantık,min ≥ t_tut (+ δ)        f_max = 1/T_min', where: 't_cq: saat→Q gecikmesi; t_kur/t_tut: D’nin kenardan önce/sonra sabit kalması gereken süre; δ: yakalayan flip-flop’un saatinin gecikmesi (saat kayması). Pozitif kayma kurulmaya yardım eder, tutmaya zarar verir.' },
        { h: 'Yarı kararlılık' },
        { p: 'D, kurulma–tutma penceresinde değişirse flip-flop bir süre geçersiz seviyede kalıp üstel olarak (zaman sabiti τ) bir duruma çözülür. Saatle ilişkisiz girişler art arda **iki flip-flop’tan** (eşzamanlayıcı) geçirilir.' },
        { formula: 'MTBF = e^(t_r/τ) / (T_w · f_saat · f_veri)', where: 't_r: çözülmeye ayrılan süre; T_w: kritik pencere. İkinci flip-flop t_r’ye bir saat periyodu ekler: MTBF üstel artar.' },
        { box: 'mistake', text: 'Flip-flop’u “saat 1 iken çalışır” sanmak: kenar tetiklemeli flip-flop saat seviyesiyle ilgilenmez. Bir diğer hata, kullanılmayan aktif düşük CLR̅/PRE̅ girişlerini boşta bırakmaktır; gürültü flip-flop’u silebilir ya da kurabilir, VCC’ye bağlanmalıdır.' },
      ],
      questions: [
        {
          kind: 'kavram',
          diff: 1,
          q: 'Çapraz bağlı iki NOR kapısı neden iki kararlı duruma sahiptir ve neden “bellek” olarak çalışır?',
          solution: ['S = R = 0 iken her NOR diğerinin çıkışının tersini verir: Q = (Q̅)̅ ve Q̅ = (Q)̅.', 'Q = 1, Q̅ = 0 tutarlıdır: üst kapının girişi Q̅ = 0 → Q = 1; alt kapının girişi Q = 1 → Q̅ = 0. Q = 0, Q̅ = 1 de aynı biçimde tutarlıdır.', 'Girişler pasifken devre hangi durumdaysa orada kalır: çıkış geçmişe bağlıdır, yani 1 bit saklar. S veya R kısa bir darbeyle durumu değiştirir.'],
          answer: 'Pozitif geri besleme iki tutarlı durum yaratır; girişler pasifken son durum korunur.',
        },
        {
          kind: 'devre',
          diff: 1,
          q: 'Başlangıçta Q = 0 olan NOR SR mandala sırayla (S, R) = 01, 00, 10, 00, 01 uygulanıyor. Her adımdan sonra Q nedir?',
          given: ['Q⁺ = S + R̅·Q'],
          solution: A3.seq.map(([s, r], i) => `Adım ${i + 1}: SR = ${s}${r} → Q = ${A3.out[i]}${s ? ' (kur)' : r ? ' (sil)' : ' (tut)'}.`),
          answer: `Q dizisi: ${A3.out.join(', ')}.`,
          verify: [[A3.out.reduce((a, b) => a + b, 0), 2, 0], [A3.out[4], 0, 0]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'NOR SR mandalın durum tablosundan (S, R, Q → Q⁺) karakteristik denklemi Q⁺ = S + R̅·Q’yu Karnaugh haritasıyla türet; S = R = 1 girişinin neden farketmez alındığını açıkla.',
          solution: ['Tablo: SR = 00 → Q⁺ = Q; 01 → 0; 10 → 1; 11 → yasak (×).', 'Q⁺ = 1 olan satırlar: (S, R, Q) = (0, 0, 1), (1, 0, 0), (1, 0, 1); (1, 1, ×) farketmez.', 'S = 1 sütunu (farketmezlerle birlikte) tamamen 1 → S terimi.', 'Kalan (0, 0, 1) → R̅·Q (S = 0 bölgesinde R = 0, Q = 1).', 'Q⁺ = S + R̅·Q. SR = 11 tasarımda hiç uygulanmayacağı için farketmezdir; denklem bu yüzden S·R = 0 koşuluyla geçerlidir.'],
          answer: 'Q⁺ = S + R̅Q (S·R = 0).',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'İki flip-flop arasında her biri 9 ns gecikmeli 3 kapı katmanı var. t_cq = 15 ns, t_kur = 18 ns. En yüksek saat frekansı nedir?',
          given: ['t_cq = 15 ns', 't_mantık = 3 · 9 ns', 't_kur = 18 ns'],
          solution: [`t_mantık = 27 ns.`, `T_min = 15 + 27 + 18 = ${C3.T} ns.`, `f_max = 1/${C3.T} ns ≈ ${fmt(C3.f, 2)} MHz.`],
          answer: `T_min = ${C3.T} ns, f_max ≈ ${fmt(C3.f, 1)} MHz.`,
          verify: [[C3.f, 1000 / 60, 1e-9]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Aynı yolda en kısa gecikmeler t_cq,min = 5 ns, t_mantık,min = 2 ns; hedef flip-flop’ta t_tut = 3 ns ve hedefin saati 5 ns geç geliyor (δ = +5 ns). Tutma koşulu sağlanıyor mu? Pay kaç ns?',
          given: ['Tutma: t_cq,min + t_mantık,min ≥ t_tut + δ'],
          solution: [`Sol: 5 + 2 = ${D3.tcqMin + D3.tlMin} ns; sağ: 3 + 5 = ${D3.th + D3.skew} ns.`, `Pay = ${D3.slack} ns < 0: **tutma ihlali**.`, 'Yeni veri, hedef eski veriyi yakalamadan önce gelir. Tutma ihlali saat yavaşlatılarak düzeltilemez; yola gecikme (tampon) eklenir ya da saat kayması azaltılır.'],
          answer: `Pay ${D3.slack} ns: ihlal var (saat frekansıyla düzelmez).`,
          verify: [[D3.slack, -1, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 't_cq = 15 ns, t_mantık = 27 ns, t_kur = 18 ns olan yolda hedefin saati 5 ns geç geliyorsa kurulma koşuluna göre en yüksek frekans ne olur?',
          given: ['T ≥ t_cq + t_mantık + t_kur − δ', 'δ = +5 ns'],
          solution: [`T ≥ 60 − 5 = ${E3.T} ns.`, `f_max ≈ ${fmt(E3.f, 2)} MHz (kaymasız ${fmt(C3.f, 2)} MHz).`, 'Pozitif kayma kurulmaya yardım eder ama bir önceki sorudaki gibi tutma payını tüketir.'],
          answer: `≈ ${fmt(E3.f, 1)} MHz.`,
          verify: [[E3.f, 1000 / 55, 1e-9]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: 'Aktif düşük NAND SR mandal başlangıçta Q = 1. Girişlere sırayla (S̅, R̅) = 10, 11, 01, 11 uygulanıyor. Her adımdan sonra Q nedir?',
          solution: ['NAND’in bir girişi 0 ise çıkışı 1’dir: aktif düşük girişlerde 0 “komut”tur.', ...B3.seq.map(([s, r], i) => `Adım ${i + 1}: S̅R̅ = ${s}${r} → Q = ${B3.out[i]}${s && r ? ' (tut)' : !s ? ' (kur)' : ' (sil)'}.`)],
          answer: `Q: ${B3.out.join(', ')}.`,
          verify: [[B3.out[3], 1, 0], [B3.out[1], 0, 0]],
        },
        {
          kind: 'hesap',
          diff: 3,
          q: 'Saatle ilişkisiz bir sinyal tek bir flip-flop’a giriyor: τ = 0,5 ns, T_w = 0,1 ns, saat 10 MHz, veri değişimi 1 MHz, çözülmeye ayrılan süre 5 ns. MTBF nedir? İkinci bir flip-flop eklenince MTBF kaç basamak (10’un kuvveti) artar?',
          given: ['MTBF = e^(t_r/τ)/(T_w·f_saat·f_veri)'],
          solution: [`Payda: 0,1·10⁻⁹ · 10⁷ · 10⁶ = ${fmt(F3.tw * 1e-9 * F3.fc * F3.fd, 0)} s⁻¹.`, `Pay: e^(5/0,5) = e¹⁰ ≈ ${fmt(Math.exp(10), 0)}.`, `MTBF ≈ ${fmt(F3.mtbf1, 1)} s: yaklaşık her 22 saniyede bir arıza.`, `İkinci flip-flop t_r’ye bir periyot (100 ns) ekler: t_r = 105 ns, üs 210 → log₁₀ MTBF ≈ ${fmt(F3.log2, 1)}; artış ≈ ${fmt(F3.gain, 1)} basamak.`],
          answer: `≈ ${fmt(F3.mtbf1, 0)} s; eşzamanlayıcıyla ≈ 10^${Math.round(F3.log2)} s.`,
          verify: [[F3.mtbf1, Math.exp(10) / 1000, 1e-9], [F3.gain, 100 / 0.5 / Math.LN10, 1e-9]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin 74HC74 deneyinde saat 1’de dururken D 1’den 0’a çekiliyor ve Q_D’nin 1 kaldığı görülüyor. Aynı deney kapılı bir D mandalla yapılsaydı ne görülürdü? Ölçümü yorumla.',
          solution: ['Kenar tetiklemeli flip-flop yalnız yükselen kenar anındaki D’yi alır; kenardan sonra saat 1 de olsa D’deki değişiklik içeri girmez: Q_D = 1 kalır.', 'Kapılı D mandal saat 1 boyunca saydamdır: Q, D’yi izler ve hemen 0’a düşerdi.', 'Bu fark ana–uydu yapısından gelir: saat 1 iken ana mandal kapalı, uydu açık; yeni D ancak saat 0 olunca ana mandala, sonraki yükselen kenarda çıkışa geçer.', 'Senkron tasarımda kenar tetikleme, bir çıkışın aynı saat periyodunda zincir boyunca “yarışmasını” önler.'],
          answer: 'Flip-flop kenarda örnekler (Q_D = 1 kalır); mandal saydam olduğu için Q hemen 0 olurdu.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Gerçek bir NOR mandalda S = R = 1 uygulanıp ardından iki giriş aynı anda 0’a bırakılıyor. Osiloskopta bazen Q = 1, bazen Q = 0 ve nadiren bir süre ara seviyede kalan çıkış görülüyor. Açıkla.',
          solution: ['S = R = 1’de iki NOR’un çıkışı da 0’dır (Q = Q̅ = 0): tümleyenlik bozulur.', 'İkisi birden bırakılınca iki kapı da 1’e yönelir; hangisinin önce 1 olup diğerini 0’a ittiği kapıların gecikme farkına ve gürültüye bağlıdır: **yarış** (race).', 'Gecikmeler neredeyse eşitse devre iki kararlı nokta arasındaki dengesiz noktaya yakın kalabilir: **yarı kararlılık**; çıkış bir süre ara seviyede durup üstel olarak bir tarafa çözülür.', 'Bu yüzden 11 girişi yasaktır; tasarımda S·R = 0 garanti edilir ya da JK/D flip-flop kullanılır.'],
          answer: 'Yasak giriş bırakılınca yarış: sonuç kapı hız farkına kalır, eşit hızda yarı kararlılık görülür.',
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '16 MHz saatli bir mikrodenetleyiciye mekanik bir buton bağlanacak. Sinyal yolunu (sıçrama giderme ve eşzamanlama) tasarla ve her katın gerekçesini yaz. Eşzamanlayıcının ikinci flip-flop’u MTBF’yi hangi çarpanla büyütür (τ = 0,5 ns kabul)?',
          given: ['f_saat = 16 MHz → T = 62,5 ns', 'τ = 0,5 ns'],
          solution: ['1) Pull-up + RC süzgeç (ör. 10 kΩ, 100 nF; τ = 1 ms) ve Schmitt girişli tampon: kontak sıçramalarını (≈ 1–10 ms) yumuşatır, yavaş kenarı temiz bir kenara çevirir.', '2) İki flip-flop’lu eşzamanlayıcı: buton saatle ilişkisizdir; ilk flip-flop yarı kararlı kalsa bile bir saat periyodu içinde çözülür, ikincisi temiz bir senkron sinyal verir.', '3) Senkron sayaçla yazılım/donanım sıçrama süzgeci: sinyal ardışık N örnek (ör. 10 ms) boyunca aynıysa kabul et.', `4) MTBF çarpanı: ikinci flip-flop t_r’ye T = 62,5 ns ekler → e^(62,5/0,5) = e¹²⁵ ≈ 10^${fmt(125 / Math.LN10, 0)}.`, 'Asenkron sinyal asla birden çok flip-flop’a paralel dağıtılmamalı; önce tek noktada eşzamanlanmalıdır.'],
          answer: `RC + Schmitt → 2 FF eşzamanlayıcı → sayaçla sıçrama süzgeci; ikinci FF MTBF’yi ≈ e¹²⁵ ≈ 10^${fmt(125 / Math.LN10, 0)} kat büyütür.`,
          verify: [[62.5 / 0.5, 125, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Ana–uydu (master–slave) yapısı kenar tetiklemeli bir D flip-flop’u nasıl oluşturur? Saat 0 ve 1 iken her mandalın durumunu açıkla.',
          solution: ['İki kapılı D mandal art arda bağlanır; ana mandal saatin tersiyle, uydu mandal saatle etkinleşir.', 'Saat 0: ana mandal saydam (D’yi izler), uydu kapalı (çıkış eski değerini tutar).', 'Yükselen kenar: ana mandal kapanır ve kenardan hemen önceki D’yi saklar; uydu açılır ve bu değeri çıkışa aktarır.', 'Saat 1: ana kapalı olduğu için D’deki değişiklik içeri giremez. Sonuç: çıkış yalnız yükselen kenarda değişir.'],
          answer: 'Saat 0’da ana izler, uydu tutar; kenarda ana kilitlenir, uydu aktarır → yalnız kenarda değişim.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: 'Bir D flip-flop’un Q̅ çıkışı kendi D girişine bağlanıyor ve 10 MHz saat uygulanıyor. Q çıkışının frekansı ve görev oranı nedir?',
          solution: ['D = Q̅ → her yükselen kenarda Q⁺ = Q̅: flip-flop her kenarda durum değiştirir (T flip-flop gibi).', 'Q’nun bir periyodu iki saat periyodudur.', `f_Q = 10/2 = ${fmt(5, 0)} MHz, görev oranı %50.`],
          answer: '5 MHz, %50.',
          verify: [[10e6 / 2, 5e6, 0]],
        },
      ],
    },

    // ================================================================ 28.4
    {
      id: 'l28-kaydirma',
      intro: [
        { h: 'Kaydırmalı yazmaç' },
        { p: 'Ortak saatli D flip-flop’lar zincirlenir: D₀ = seri giriş, Dᵢ = Qᵢ₋₁. Her yükselen kenarda veri bir kat ilerler. Kenar tetikleme şarttır: saydam mandallarla veri bir saat içinde zincirin sonuna kadar “akardı”. **SIPO** (seri giriş–paralel çıkış) n biti n saatte alır; **PISO** tersini yapar (UART, SPI). 74HC595 bir SIPO yazmacına ek olarak bir çıkış mandalı içerir: kaydırma sırasında çıkışlar değişmez, RCLK kenarında hepsi birlikte güncellenir.' },
        { p: 'İkilik sayıyı bir bit sola kaydırmak 2 ile çarpar, sağa kaydırmak 2’ye böler (işaretli sayıda **aritmetik kaydırma** işaret bitini kopyalar).' },
        { h: 'Halka ve Johnson sayıcı' },
        { formula: 'Halka sayıcı:   D₀ = Qₙ₋₁   → n durum (tek 1 dolaşır, ön yükleme gerekir)\nJohnson sayıcı:  D₀ = Q̅ₙ₋₁   → 2n durum,  f_Q = f_saat/(2n), görev oranı %50', where: 'Johnson (4 bit, Q₀Q₁Q₂Q₃): 0000 → 1000 → 1100 → 1110 → 1111 → 0111 → 0011 → 0001 → 0000. Her durum yalnız iki komşu biti inceleyen 2 girişli bir VE ile çözülür.' },
        { table: { head: ['Sayıcı', 'Flip-flop', 'Durum', 'Kullanılmayan (n = 4)'], rows: [['İkilik', 'n', '2ⁿ', '0'], ['Johnson', 'n', '2n', '8'], ['Halka', 'n', 'n', '12']] } },
        { box: 'mistake', text: 'Kullanılmayan durumları unutmak: 4 bitlik Johnson sayıcının 8 kullanılmayan durumu kendi aralarında ikinci bir 8 durumlu döngü kurar. Gürültü ya da açılış sayıcıyı oraya düşürürse asla geri dönmez. Çözüm: sıfırlama ya da **kendini düzelten** geri besleme (örneğin D₂ = Q₁·(Q₀ + Q₂)).' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: '8 bitlik bir SIPO yazmacına bir baytı 1 MHz saatle yüklemek kaç saat kenarı ve ne kadar süre gerektirir?',
          solution: ['Her kenar bir bit: n bit için n kenar.', `Süre = 8 / 1 MHz = ${fmt(A4.t * 1e6, 0)} µs.`],
          answer: '8 kenar, 8 µs.',
          verify: [[A4.t, 8e-6, 1e-9]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Kaydırmalı yazmaçta neden kenar tetiklemeli flip-flop’lar ve ortak saat kullanılır? Saydam mandallarla kurulsaydı ne olurdu?',
          solution: ['Kenar tetiklemede bütün flip-flop’lar aynı anda, kenardan hemen önceki D değerlerini alır: her bit tam bir kat ilerler.', 'Saydam mandallarla saat 1 olduğu sürece her kat bir öncekini izler; veri bir saat seviyesi içinde zincir boyunca birden çok kat ilerler (“yarış”), hatta tümüyle sona kadar akar.', 'Ortak saat, kayma yönünde tutma ihlali olmaması için saat kaymasının küçük tutulmasını gerektirir: aralarında mantık olmayan bu zincirler tutma ihlaline en yatkın yollardır.'],
          answer: 'Kenar tetikleme her kenarda tam bir kat kaydırır; mandallarla veri bir saatte birden çok kat ilerlerdi.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '6 flip-flop’lu bir Johnson sayıcıya 12 kHz saat uygulanıyor. Kaç durumdan geçer, çıkış frekansı ve kullanılmayan durum sayısı nedir?',
          solution: [`Durum sayısı 2n = ${B4.states}.`, `f_Q = 12 000/${B4.states} = ${fmt(B4.fq, 0)} Hz (%50 görev oranı).`, `Kullanılmayan: 2⁶ − 12 = ${B4.unused}.`],
          answer: `${B4.states} durum, ${fmt(B4.fq, 0)} Hz, ${B4.unused} kullanılmayan.`,
          verify: [[B4.fq, 1000, 1e-9], [B4.unused, 52, 0]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: 'Dersin Johnson sayıcısı (D₀ = Q̅₃) 0000 durumundan başlıyor. 6 saat kenarından sonra Q₀Q₁Q₂Q₃ nedir?',
          solution: ['Dizi: 0000 → 1000 → 1100 → 1110 → 1111 → 0111 → 0011.', `6. kenardan sonra: ${C4.q.join('')}.`],
          answer: `${C4.q.join('')}.`,
          verify: [[C4.q.reduce((a, b) => a + b, 0), 2, 0], [C4.q[3], 1, 0]],
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'n flip-flop’lu Johnson sayıcının 0’dan başlayınca tam 2n durumdan geçtiğini, her çıkışın %50 görev oranlı ve frekansının f_saat/(2n) olduğunu göster.',
          solution: ['Durum hep “soldan dolan 1’ler” biçimindedir. 0…0’dan başlayınca D₀ = Q̅ₙ₋₁ = 1: her kenarda soldan bir 1 girer; n kenar sonra 1…1.', 'Artık Qₙ₋₁ = 1 → D₀ = 0: her kenarda soldan bir 0 girer; n kenar sonra yeniden 0…0.', 'Toplam 2n farklı durum; ilk duruma dönüldüğü için periyot 2n saattir.', 'Her Qᵢ bu döngüde n saat 1, n saat 0’dır → görev oranı %50, frekans f_saat/(2n).', 'Komşu çıkışlar bir saat periyodu (360°/2n) kaymıştır: çok fazlı saat üretiminde kullanılır.'],
          answer: '1’ler n kenarda dolar, n kenarda boşalır: 2n durum; her çıkış n/n → %50, f/(2n).',
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Onluk (10 durumlu) bir sayıcı için halka sayıcı, Johnson sayıcı ve ikilik sayıcı kaçar flip-flop gerektirir? Durum çözme açısından karşılaştır.',
          solution: [`Halka: n = 10 → ${H4.ring} FF; her durum tek bir bit (çözücü gerekmez).`, `Johnson: 2n = 10 → ${H4.john} FF; her durum 2 girişli bir VE ile çözülür.`, `İkilik: ⌈log₂ 10⌉ = ${H4.bin} FF; her durum 4 girişli bir VE ister ve geçişlerde birden çok bit değiştiği için çözme tehlikesi (glitch) olabilir.`],
          answer: `Halka ${H4.ring}, Johnson ${H4.john}, ikilik ${H4.bin} FF.`,
          verify: [[H4.john, 5, 0], [H4.bin, 4, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '8 bitte 23 sayısı iki bit sola kaydırılınca ne olur? −20 (ikiye tümleyen) iki bit aritmetik sağa kaydırılınca ne olur?',
          solution: [`23 = 0001 0111 → iki sola: ${binS(D4.left, 8)} = ${D4.left} (= 23·4).`, '−20 = 1110 1100.', `Aritmetik sağa 2 (işaret biti kopyalanır): ${binS(D4.ar, 8)} = ${toSigned(D4.ar, 8)} (= −20/4).`, 'Mantıksal sağa kaydırma soldan 0 sokardı ve sonucu büyük bir pozitif sayıya çevirirdi.'],
          answer: `${D4.left}; ${toSigned(D4.ar, 8)}.`,
          verify: [[D4.left, 92, 0], [toSigned(D4.ar, 8), -5, 0]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: 'Üç adet 74HC595 zincirlenerek (QH′ → SER) 24 LED sürülüyor. SCK 4 MHz ise bütün LED’leri güncellemek ne kadar sürer? RCLK’nin rolü nedir?',
          solution: [`Bit sayısı: 3·8 = ${E4.bits}; her bit bir SCK kenarı.`, `Süre: 24/4 MHz = ${fmt(E4.t * 1e6, 0)} µs (+ bir RCLK darbesi).`, 'Kaydırma sırasında çıkış mandalı eski değerleri tutar; 24 bit yerleşince tek bir RCLK kenarı hepsini aynı anda çıkışa aktarır: LED’lerde kayan ara desenler görülmez.'],
          answer: `≈ ${fmt(E4.t * 1e6, 0)} µs; RCLK çıkışları birlikte günceller.`,
          verify: [[E4.t, 6e-6, 1e-9]],
        },
        {
          kind: 'devre',
          diff: 3,
          q: 'Dersin 4 bitlik Johnson sayıcısı bir gürültü darbesiyle Q₀Q₁Q₂Q₃ = 0100 durumuna düşüyor. Sonraki durumları yaz; sayıcı geçerli döngüye döner mi, döngünün uzunluğu nedir?',
          solution: ['D₀ = Q̅₃, Dᵢ = Qᵢ₋₁ uygula: 0100 → 1010 → 1101 → 0110 → 1011 → 0101 → 0010 → 1001 → 0100.', `Hiçbiri geçerli (dolan 1’ler biçiminde) değil: sayıcı kendi ${F4.len} durumlu ikinci döngüsünde kalır.`, '16 = 8 (geçerli) + 8 (geçersiz döngü): sıfırlama ya da kendini düzelten geri besleme gerekir.'],
          answer: `Dönmez; ${F4.len} durumlu ikinci bir döngüde kalır.`,
          verify: [[F4.len, 8, 0]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin kaydırmalı yazmacının saati sinyal üreteci yerine mekanik bir anahtarla elle verilseydi, seri girişe 1 verip bir kez basınca 1’in bazen iki ya da üç kat birden ilerlediği görülürdü. Yorumla.',
          solution: ['Mekanik kontak kapanırken birkaç ms boyunca sıçrar (bounce): tek bir basış saat girişinde birden çok yükselen kenar üretir.', 'Her kenar yazmacı bir kat kaydırır; seri giriş 1 kaldığı için 1’ler birden çok kat dolar.', 'Çözüm: RC + Schmitt tetikleyici, SR mandallı (iki konumlu) anahtar ya da senkron sıçrama süzgeci. Saat girişleri asla doğrudan mekanik kontaktan sürülmemelidir.'],
          answer: 'Kontak sıçraması birden çok saat kenarı üretir; sıçrama giderme gerekir.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Kendini düzelten bir 4 bitlik Johnson sayıcı için D₂ = Q₁ yerine D₂ = Q₁·(Q₀ + Q₂) öneriliyor. Bu değişikliğin (a) geçerli 8 durumlu döngüyü bozmadığını, (b) her durumdan geçerli döngüye dönüş sağladığını gerekçelendir.',
          solution: ['(a) Geçerli durumlar “dolan 1’ler” biçimindedir: Q₁ = 1 olan her geçerli durumda Q₀ = 1 ya da Q₂ = 1’dir (1’ler bitişiktir). Bu yüzden Q₁·(Q₀ + Q₂) = Q₁: geçerli döngüde davranış değişmez.', '(b) Geçersiz durumların ortak özelliği bitişik olmayan, yalnız başına duran 1’lerdir (ör. 0100, 0101). Yalnız başına duran bir Q₁ = 1 (Q₀ = Q₂ = 0) artık Q₂’ye kopyalanmaz: tekil 1’ler silinir ve desen birkaç kenarda dolan 1’ler biçimine girer.', `16 durumun hepsi benzetimle denendiğinde geçerli döngü ${G4.keeps ? 'korunuyor' : 'bozuluyor'} ve en kötü durumda ${G4.worst} kenarda geçerli döngüye giriliyor.`, 'Bedel: bir VE ve bir VEYA kapısı (ya da iki NAND) — sıfırlama devresinden ucuz ve açılışta da çalışır.'],
          answer: `Geçerli döngü korunur; tekil 1’ler silinir, her durum en çok ${G4.worst} kenarda düzelir.`,
          verify: [[G4.keeps ? 1 : 0, 1, 0], [G4.worst, 5, 0]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '8 LED’li bir “yürüyen ışık” her 0,25 s’de bir adım ilerleyecek. 8 flip-flop’lu halka sayıcı ile 4 flip-flop’lu Johnson sayıcı + kod çözücü seçeneklerini karşılaştırıp birini seç; saat frekansını, tur süresini ve kod çözme mantığını belirt.',
          solution: ['Saat: adım 0,25 s → f = 4 Hz; tur 8 adım → 2 s.', 'Halka sayıcı: 8 FF (dört 74HC74), her LED doğrudan bir Q’dan sürülür, çözücü yok; ama açılışta tek 1’in yüklenmesi (PRE/CLR) gerekir, aksi hâlde 0000 0000’da kilitlenir.', 'Johnson: 4 FF (iki 74HC74); 8 durumun her biri komşu iki bitin VE’siyle çözülür: 1000 → Q₀Q̅₁, 1100 → Q₁Q̅₂, 1110 → Q₂Q̅₃, 1111 → Q₀Q₃, 0111 → Q̅₀Q₁, 0011 → Q̅₁Q₂, 0001 → Q̅₂Q₃, 0000 → Q̅₀Q̅₃. 8 iki girişli VE gerekir.', 'Johnson’ın her geçişte yalnız bir biti değiştiği için kod çözme glitch’siz olur.', 'Seçim: parça sayısı önemliyse Johnson (2 FF entegresi + 2 VE entegresi; kendini düzeltme eklenmeli); en basit kablolama ve ek mantık istemiyorsak halka sayıcı + açılış ön yüklemesi.'],
          answer: 'f = 4 Hz, tur 2 s. Johnson: 4 FF + 8 iki girişli VE (glitch’siz); halka: 8 FF, çözücüsüz ama ön yükleme şart.',
          verify: [[8 / 4, 2, 0], [cycleLen([0, 0, 0, 0], johnStep), 8, 0]],
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'SIPO ve PISO kaydırmalı yazmaçların tipik kullanım yerlerini açıkla. Bir mikrodenetleyici neden az bacakla çok çıkışı 74HC595 ile sürebilir?',
          solution: ['PISO: paralel veriyi tek hattan sırayla göndermek (UART vericisi, buton dizilerini okumak için 74HC165).', 'SIPO: seri hattan gelen bitleri paralel bir kelimeye toplamak (UART alıcısı, LED/röle sürme).', '74HC595 yalnız 3 hatla (SER, SCK, RCLK) 8 çıkış sürer; zincirlemeyle (QH′ → SER) çıkış sayısı bacak sayısı artmadan büyür.', 'Bedel: hız (n bit için n saat) ve yazılımda kaydırma işlemi.'],
          answer: 'PISO paraleli seriye, SIPO seriyi paralele çevirir; 595 üç hatla zincirlenebilir çok çıkış sağlar.',
        },
      ],
    },

    // ================================================================ 28.5
    {
      id: 'l28-senkron',
      intro: [
        { h: 'Senkron tasarım akışı' },
        { steps: ['Durum diyagramı: durumlar, geçişler, çıkışlar (Moore: çıkış yalnız duruma; Mealy: duruma ve girişe bağlı).', 'Durum tablosu: şimdiki durum + giriş → sonraki durum (+ çıkış).', 'Durum atama: k durum için ⌈log₂ k⌉ flip-flop; her duruma bir kod.', 'Uyarma denklemleri: D flip-flop’ta D = Q⁺; her D için Karnaugh haritası, kullanılmayan kodlar farketmez (×).', 'Devre ve **kullanılmayan durum denetimi**: × seçimlerinin bu durumları döngüye geri götürdüğünü doğrula (kendiliğinden başlama).'] },
        { formula: 'Mod-4:  D₀ = Q̅₀,   D₁ = Q₁ ⊕ Q₀\nMod-3:  D₁ = Q₀,   D₀ = Q̅₁·Q̅₀ = (Q₁ + Q₀)̅', where: 'Mod-3’te 11 farketmez alınır; seçimle 11 → 10’a gider, sayıcı kendiliğinden başlar. Z = Q̅₁Q̅₀ (durum 00) bir Moore çıkışıdır ve D₀ ile aynı NOR kapısından gelir.' },
        { table: { head: ['Flip-flop', 'Karakteristik', 'Uyarma (Q → Q⁺)'], rows: [['D', 'Q⁺ = D', 'D = Q⁺'], ['T', 'Q⁺ = T ⊕ Q', 'T = Q ⊕ Q⁺'], ['JK', 'Q⁺ = JQ̅ + K̅Q', '0→0: J = 0, ×; 0→1: J = 1, ×; 1→0: ×, K = 1; 1→1: ×, K = 0']] } },
        { h: 'Senkron mu ripple mi?' },
        { p: 'Senkron sayıcıda bütün flip-flop’lar aynı saati alır; en kötü gecikme t_cq + t_mantık + t_kur’dur ve bit sayısıyla az değişir. Ripple (asenkron) sayıcıda her kat bir öncekinin çıkışıyla saatlenir: gecikmeler toplanır ve çıkışlar kısa süre yanlış ara durumlardan geçer, bu durumların çözülmesi glitch üretir.' },
        { box: 'mistake', text: 'Farketmezleri seçtikten sonra kullanılmayan durumun nereye gittiğine bakmamak: seçim 11 → 11 verseydi, açılışta ya da bir gürültü darbesinde 11’e düşen sayıcı orada kilitlenirdi. Bir başka hata, D sütununa Q⁺ yerine “değişim” (Q ⊕ Q⁺) yazmaktır; o T flip-flop içindir.' },
      ],
      questions: [
        {
          kind: 'hesap',
          diff: 1,
          q: '6 durumlu ve 10 durumlu birer makine için en az kaç flip-flop gerekir? Her birinde kaç kod kullanılmaz?',
          solution: [`6 durum: ⌈log₂ 6⌉ = ${ffCount(6)} FF; 8 − 6 = 2 kullanılmaz.`, `10 durum: ⌈log₂ 10⌉ = ${ffCount(10)} FF; 16 − 10 = 6 kullanılmaz.`],
          answer: '3 FF (2 boş kod); 4 FF (6 boş kod).',
          verify: [[ffCount(6), 3, 0], [ffCount(10), 4, 0]],
        },
        {
          kind: 'kavram',
          diff: 1,
          q: 'Moore ve Mealy makinelerini karşılaştır: çıkış neye bağlıdır, hangisi daha hızlı tepki verir, hangisinin çıkışı daha “temiz”dir?',
          solution: ['Moore: çıkış yalnız şimdiki duruma bağlıdır; giriş değişikliği çıkışa ancak bir sonraki kenarda yansır. Çıkış saatle eşzamanlı değişir, glitch’e daha az yatkındır.', 'Mealy: çıkış duruma ve girişe bağlıdır; giriş değişince çıkış aynı saat periyodunda değişir (bir kenar daha hızlı) ve genellikle daha az durum gerekir.', 'Bedel: Mealy çıkışı girişle birlikte kenarlar arasında da değişebilir, kısa darbeler taşıyabilir; gerekirse bir flip-flop’la örneklenir.'],
          answer: 'Moore: yalnız durum, temiz ama bir kenar gecikmeli; Mealy: durum + giriş, hızlı ama girişle birlikte dalgalanabilir.',
        },
        {
          kind: 'turetme',
          diff: 2,
          q: 'Mod-4 ikilik sayıcı (00 → 01 → 10 → 11 → 00) için D flip-flop uyarma denklemlerini durum tablosundan türet: D₀ = Q̅₀ ve D₁ = Q₁ ⊕ Q₀.',
          solution: ['Tablo (Q₁Q₀ → Q₁⁺Q₀⁺): 00 → 01, 01 → 10, 10 → 11, 11 → 00.', 'D flip-flop’ta D = Q⁺.', 'Q₀⁺ sütunu: 1, 0, 1, 0 → Q₀ = 0 iken 1: D₀ = Q̅₀ (en düşük bit her kenarda döner).', 'Q₁⁺ sütunu: 0, 1, 1, 0 → Q₁ ve Q₀ farklıyken 1: D₁ = Q₁ ⊕ Q₀.', 'Yorum: Q₁ yalnız Q₀ = 1 iken döner, yani ikilik artırmadaki elde.'],
          answer: 'D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀.',
        },
        {
          kind: 'tasarim',
          diff: 2,
          q: '2 bitlik Gray sayıcı (00 → 01 → 11 → 10 → 00) tasarla: D flip-flop uyarma denklemlerini bul ve Gray kodunun bir sayıcıda neden tercih edilebileceğini gerekçelendir.',
          solution: ['Tablo: 00 → 01, 01 → 11, 11 → 10, 10 → 00.', 'Q₁⁺: 0, 1, 0, 1 (sırasıyla 00, 01, 10, 11 için) → Q₁⁺ = Q₀ → D₁ = Q₀.', 'Q₀⁺: 1, 1, 0, 0 → Q₀⁺ = Q̅₁ → D₀ = Q̅₁.', `Benzetim: ${E5.seq.join(' → ')} (döngü uzunluğu ${E5.grayLen}).`, 'Gerekçe: her geçişte yalnız bir bit değişir; durum çözülürken iki bitin aynı anda değişmesinden doğan geçici yanlış kodlar (glitch) oluşmaz. Asenkron saat bölgeleri arasında sayaç aktarırken (FIFO işaretçileri) bu yüzden Gray kullanılır. Bonus: hiç kapı gerekmez (Q̅₁ zaten flip-flop’ta var).'],
          answer: 'D₁ = Q₀, D₀ = Q̅₁; her geçişte tek bit değişir.',
          verify: [[E5.grayLen, 4, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: '12 MHz saatle çalışan senkron mod-5 sayıcının en anlamlı çıkışının frekansı nedir? Dersin mod-3 sayıcısı 3 Hz’te hangi frekansı verir?',
          solution: [`Mod-5: 12/5 = ${fmt(A5.fq / 1e6, 1)} MHz (görev oranı 1/5 ya da 2/5, kodlamaya göre).`, 'Mod-3: 3/3 = 1 Hz; Q₁ yalnız 10 durumunda 1 → görev oranı 1/3.'],
          answer: `${fmt(A5.fq / 1e6, 1)} MHz; 1 Hz.`,
          verify: [[A5.fq, 2.4e6, 1e-9]],
        },
        {
          kind: 'devre',
          diff: 2,
          q: 'Dersin mod-3 sayıcısı (D₁ = Q₀, D₀ = (Q₁ + Q₀)̅) açılışta 11 durumunda uyanırsa bir kenar sonra hangi duruma geçer? Kendiliğinden başlar mı?',
          solution: ['Q₁Q₀ = 11: D₁ = Q₀ = 1; D₀ = (1 + 1)̅ = 0.', `Sonraki durum ${B5.next11}: geçerli döngünün (00 → 01 → 10) bir durumu.`, 'Evet, kendiliğinden başlar.'],
          answer: `11 → ${B5.next11}; kendiliğinden başlar.`,
          verify: [[parseInt(B5.next11, 2), 2, 0]],
        },
        {
          kind: 'hesap',
          diff: 2,
          q: 'Dersin mod-4 senkron sayıcısında t_cq = 15 ns, XOR gecikmesi 10 ns, t_kur = 18 ns. En yüksek saat frekansı nedir? Aynı flip-flop’larla 4 bitlik ripple sayıcının son bitinin oturma süresi nedir?',
          solution: [`Senkron: T_min = 15 + 10 + 18 = ${C5.T} ns → f_max ≈ ${fmt(C5.f, 2)} MHz.`, `Ripple: her kat bir öncekinin çıkışını bekler: 4·15 = ${C5.ripple} ns; bu sürede ara yanlış durumlar görülür.`],
          answer: `≈ ${fmt(C5.f, 1)} MHz; ripple ≈ ${C5.ripple} ns.`,
          verify: [[C5.f, 1000 / 43, 1e-9], [C5.ripple, 60, 0]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: '3 flip-flop’la 000 → 001 → 010 → 011 → 100 → 000 sayan, kendiliğinden başlayan bir mod-5 sayıcı tasarla. Farketmezleri kullanarak D denklemlerini bul ve kullanılmayan durumları denetle.',
          solution: ['Tablo (Q₂Q₁Q₀ → sonraki): 000 → 001, 001 → 010, 010 → 011, 011 → 100, 100 → 000; 101, 110, 111 farketmez.', 'D₂: yalnız 011’de 1 → farketmez 111 ile D₂ = Q₁Q₀.', 'D₁: 001 ve 010’da 1 → D₁ = Q₁ ⊕ Q₀ (011’de 0, 100’de 0 ✓).', 'D₀: 000 ve 010’da 1 → farketmezlerle D₀ = Q̅₂·Q̅₀.', `Benzetim: ${D5.seq.join(' → ')} (döngü ${D5.len}).`, `Kullanılmayan durumlar: ${D5.unused.map(([a, b]) => `${a} → ${b}`).join(', ')}: hepsi bir kenarda geçerli döngüye girer, sayıcı kendiliğinden başlar.`],
          answer: 'D₂ = Q₁Q₀, D₁ = Q₁ ⊕ Q₀, D₀ = Q̅₂Q̅₀; 101/110 → 010, 111 → 100.',
          verify: [[D5.len, 5, 0], [D5.unused.filter(([, b]) => ['000', '001', '010', '011', '100'].includes(b)).length, 3, 0]],
        },
        {
          kind: 'tasarim',
          diff: 3,
          q: 'Seri bir girişte (x) “101” dizisini çakışmalı olarak algılayan Mealy makinesini tasarla: durumları tanımla, 2 flip-flop’la kodla, D denklemlerini ve çıkışı bul. 1101010110 dizisinde kaç algılama olur?',
          solution: ['Durumlar: S0 = başlangıç/“0” (00), S1 = “1” görüldü (01), S2 = “10” görüldü (10). 11 kullanılmaz.', 'Geçişler: S0: x = 1 → S1, x = 0 → S0. S1: x = 1 → S1, x = 0 → S2. S2: x = 1 → S1 ve Z = 1 (çakışma: son “1” yeni dizinin başı), x = 0 → S0.', 'Q₀⁺ = 1 yalnız sonraki durum S1 iken, yani her durumda x = 1 → D₀ = x.', 'Q₁⁺ = 1 yalnız S1’den x = 0 ile → D₁ = Q₀·x̅ (11 farketmez).', 'Çıkış (Mealy): Z = Q₁·x.', `Dizi 1101010110: benzetim ${F5.count} algılama verir; alt dize sayımı da ${F5.brute} (konumlar 2–4, 4–6, 6–8).`],
          answer: `D₁ = Q₀x̅, D₀ = x, Z = Q₁x; ${F5.count} algılama.`,
          verify: [[F5.count, F5.brute, 0], [F5.count, 3, 0]],
        },
        {
          kind: 'yorum',
          diff: 2,
          q: 'Dersin uygulamasında yalnız D₁ = Q₀ yapılıp D₀ hâlâ Q̅₀ iken LED’lerin 01 ↔ 10 arasında gidip geldiği görüldü. Bu ara davranışı uyarma denklemleriyle açıkla.',
          solution: ['Ara devre: D₁ = Q₀, D₀ = Q̅₀.', '00 → (D₁, D₀) = (0, 1) → 01; 01 → (1, 0) → 10; 10 → (0, 1) → 01; 11 → (1, 0) → 10.', 'Böylece 01 ↔ 10 iki durumlu bir döngü oluşur; 00 ve 11 yalnız başlangıçta bir kez görülebilir.', 'D₀ = (Q₁ + Q₀)̅ yapılınca 10’dan sonra 00 gelir ve 00 → 01 → 10 → 00 mod-3 döngüsü tamamlanır.'],
          answer: 'D₀ = Q̅₀ iken 01 ↔ 10 döngüsü oluşur; D₀ = (Q₁ + Q₀)̅ ile 00 döngüye katılır.',
        },
        {
          kind: 'yorum',
          diff: 3,
          q: 'Bir öğrenci 3 bitlik yukarı sayan ripple sayıcının çıkışlarından 100 durumunu 3 girişli bir VE ile (Q₂·Q̅₁·Q̅₀) çözüyor; osiloskopta gerçek 100 durumunun yanı sıra 101 → 110 ve 111 → 000 geçişlerinde de kısa darbeler görülüyor. Bunu yorumla ve senkron çözüm öner.',
          solution: ['Ripple sayıcıda Q₀ önce, Q₁ ondan t_cq sonra, Q₂ ondan da sonra değişir: geçişler ara kodlardan geçer.', '101 → 110 geçişi: 101 → 100 → 110; 111 → 000 geçişi: 111 → 110 → 100 → 000 (Q₂Q₁Q₀). İki geçiş de birkaç ns boyunca 100 kodundan geçer; çözücü bu anlarda ≈ t_cq genişliğinde yanlış bir darbe üretir.', 'Diğer geçişlerin ara kodları (000, 010, 110 …) 100 değildir; bu yüzden darbeler yalnız bu iki geçişte görülür.', 'Senkron sayıcıda bütün bitler aynı kenarda değişir; kalan küçük çarpıklığa karşı çözücü çıkışı bir flip-flop’la saatlenir (kayıtlı çıkış) ya da Gray/Johnson kodlama kullanılır.'],
          answer: 'Ripple geçişleri ara kodlardan geçer, çözücü glitch üretir; senkron sayıcı + kayıtlı çıkış ya da tek bit değişen kodlama.',
        },
        {
          kind: 'kavram',
          diff: 2,
          q: 'Karnaugh haritasında kullanılmayan durumları farketmez almak neden faydalıdır, ama tasarımın sonunda neden mutlaka ayrıca denetlenmelidir?',
          solution: ['Farketmezler grupları büyütür: daha az değişkenli terimler, daha az kapı (mod-3’te D₁ = Q₀ tek bir kablo oldu).', 'Ama her × için 0 ya da 1 seçilmiş olur; bu seçim kullanılmayan durumun sonraki durumunu belirler.', 'Seçim bir kullanılmayan durumu kendine (ya da başka kullanılmayan durumlara) bağlarsa makine açılışta ya da gürültüyle oraya düşünce kilitlenir.', 'Bu yüzden son adım: her kullanılmayan kodu denklemlere sok, geçerli döngüye ulaştığını doğrula; gerekmezse sıfırlama ekle.'],
          answer: 'Kapıyı azaltır, ama seçim kullanılmayan durumların gidişini belirler; kilitlenme olmadığını denetlemek gerekir.',
        },
        {
          kind: 'hesap',
          diff: 1,
          q: '8 MHz saatle çalışan 3 bitlik senkron ikilik (mod-8) sayıcının en anlamlı biti Q₂ hangi frekansta değişir?',
          solution: ['Mod-2ⁿ sayıcıda en anlamlı bit f/2ⁿ frekanslı kare dalgadır.', `f_Q₂ = 8 MHz/8 = ${fmt(G5.fq / 1e6, 0)} MHz.`],
          answer: '1 MHz.',
          verify: [[G5.fq, 1e6, 0]],
        },
      ],
    },
  ],
};
