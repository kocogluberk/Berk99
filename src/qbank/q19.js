// Soru bankası — Seviye 19: sayısal devreler, güç elektroniği ve kontrol (üniversite)
// Bütün sayılar aşağıdaki sabit ve fonksiyonlardan hesaplanır; mantık sorularında ifadeler doğruluk tablosuyla denetlenir.

/** Ondalık virgül ve tipografik eksi */
const fmt = (x, d = 2) => {
  const s = x.toFixed(d).replace('.', ',');
  return /^-0(,0*)?$/.test(s) ? s.slice(1) : s.replace('-', '−');
};
const pct = (x, d = 1) => fmt(x * 100, d);

// ---------------------------------------------------------------- mantık yardımcıları
/** n değişkenli f(…bitler) ile g’nin uyuşmadığı satır sayısı (yalnız care kümesinde) */
const mismatch = (n, f, g, care = () => true) => {
  let c = 0;
  for (let m = 0; m < 2 ** n; m++) {
    const b = Array.from({ length: n }, (_, k) => (m >> (n - 1 - k)) & 1);
    if (care(m) && !!f(...b, m) !== !!g(...b, m)) c++;
  }
  return c;
};
const ones = (n, f) => {
  let c = 0;
  for (let m = 0; m < 2 ** n; m++) if (f(...Array.from({ length: n }, (_, k) => (m >> (n - 1 - k)) & 1))) c++;
  return c;
};
const inSet = (arr) => (a, b, c, d, m) => arr.includes(m);
const maj = (a, b, c) => a + b + c >= 2;
const nand = (...x) => !x.every(Boolean);

const L1 = {};
L1.majOnes = ones(3, maj);
L1.canon = 4 * 3 + 4;
L1.simp = 3 * 2 + 2 * 2;
L1.save = (L1.canon - L1.simp) / L1.canon;
L1.m1 = mismatch(3, (a, b, c, m) => [0, 2, 4, 6].includes(m), (a, b, c) => !c);
L1.m2 = mismatch(4, inSet([0, 2, 5, 7, 8, 10, 13, 15]), (a, b, c, d) => (!b && !d) || (b && d));
const careDC = (m) => ![0, 2, 5].includes(m);
L1.m3a = mismatch(4, inSet([1, 3, 7, 11, 15]), (a, b, c, d) => (c && d) || (!a && !b), careDC);
L1.m3b = mismatch(4, inSet([1, 3, 7, 11, 15]), (a, b, c, d) => (c && d) || (!a && d), careDC);
L1.mNand = mismatch(3, maj, (a, b, c) => nand(nand(a, b), nand(b, c), nand(a, c)));
L1.mHaz = mismatch(3, (a, b, c) => (a && b) || (!a && c), (a, b, c) => (a && b) || (!a && c) || (b && c));
// 2 bitlik karşılaştırıcı A1A0 > B1B0
L1.mCmp = mismatch(
  4,
  (a1, a0, b1, b0) => a1 * 2 + a0 > b1 * 2 + b0,
  (a1, a0, b1, b0) => (a1 && !b1) || (a0 && !b1 && !b0) || (a1 && a0 && !b0),
);
L1.cmpOnes = ones(4, (a1, a0, b1, b0) => a1 * 2 + a0 > b1 * 2 + b0);
L1.par = ones(3, (a, b, c) => a ^ b ^ c);
L1.mPar = mismatch(3, (a, b, c) => a ^ b ^ c, (a, b, c) => (!a && !b && c) || (!a && b && !c) || (a && !b && !c) || (a && b && c));

// ---------------------------------------------------------------- 19.2
const C = {};
C.q2 = 2 / 2 ** 2;
C.q4 = 1000 / 2 ** 4;
C.ff10 = Math.ceil(Math.log2(10));
C.ripple = 4 * 20e-9;
C.fRipple = 1 / C.ripple;
C.Tmin = 15e-9 + 20e-9 + 5e-9;
C.fSync = 1 / C.Tmin;
C.hold = 5e-9 + 3e-9; // t_cq,min + t_mantık,min
const mod3 = (s) => (((s & 1) << 1) | (!(s >> 1) && !(s & 1) ? 1 : 0)); // D₂ = Q₁, D₁ = Q̅₂·Q̅₁
C.cycle3 = (() => { let s = 0; let n = 0; do { s = mod3(s); n++; } while (s !== 0 && n < 10); return n; })();
C.from3 = mod3(3);
const sync4 = (s) => { const q0 = s & 1; const q1 = (s >> 1) & 1; return ((q1 ^ q0) << 1) | (1 - q0); };
C.cycle4 = (() => { let s = 0; let n = 0; const seq = []; do { s = sync4(s); seq.push(s); n++; } while (s !== 0 && n < 10); return { n, seq }; })();

// ---------------------------------------------------------------- 19.3 buck (ders tezgâhı)
const BK = { Vg: 12, L: 0.047, f: 500, C: 470e-6, R: 10 };
const B = {};
B.v25 = 0.25 * BK.Vg;
B.d33 = 3.3 / 24;
B.etaLin = (5 * 0.5) / (12 * 0.5);
B.iinBuck = (5 / 12) * 0.5;
B.D = 0.75;
B.Vo = B.D * BK.Vg;
B.Io = B.Vo / BK.R;
B.dI = (BK.Vg * B.D * (1 - B.D)) / (BK.L * BK.f);
B.dIalt = ((BK.Vg - B.Vo) * (B.D / BK.f)) / BK.L; // açık süresinde (V_g − V_ç)·t_on/L
B.dV = B.dI / (8 * BK.f * BK.C);
B.dValt = (B.Vo * (1 - B.D)) / (8 * BK.L * BK.C * BK.f ** 2);
B.Rkr = (2 * BK.L * BK.f) / (1 - B.D);
B.lap = { Vg: 19, Vo: 5, Io: 2 };
B.lap.D = B.lap.Vo / B.lap.Vg;
B.lap.Ig = B.lap.D * B.lap.Io;
B.loss = { Vo: 5, Io: 2, VF: 0.4, rL: 0.05, D: 5 / 19 };
B.loss.Pd = B.loss.VF * B.loss.Io * (1 - B.loss.D);
B.loss.PL = B.loss.Io ** 2 * B.loss.rL;
B.loss.Po = B.loss.Vo * B.loss.Io;
B.loss.eta = B.loss.Po / (B.loss.Po + B.loss.Pd + B.loss.PL);
B.des = { Vg: 12, Vo: 5, Io: 1, f: 100e3 };
B.des.D = B.des.Vo / B.des.Vg;
B.des.Lmin = ((B.des.Vg - B.des.Vo) * B.des.D) / (B.des.f * 0.2 * B.des.Io);
B.des.dI = ((B.des.Vg - B.des.Vo) * B.des.D) / (B.des.f * 150e-6);
B.des.Cmin = B.des.dI / (8 * B.des.f * 0.01);

// ---------------------------------------------------------------- 19.4 boost (ders tezgâhı)
const BS = { Vg: 12, L: 0.047, f: 500, C: 470e-6, R: 68, rL: 0.2 };
const X = {};
X.v50 = BS.Vg / (1 - 0.5);
X.d512 = 1 - 5 / 12;
X.P = 24 ** 2 / 68;
X.Ig = X.P / 12;
X.li = { Vg: 3.7, Vo: 5, Io: 1 };
X.li.D = 1 - X.li.Vg / X.li.Vo;
X.li.Ig = X.li.Io / (1 - X.li.D);
X.D4 = 0.4;
X.Vo4 = BS.Vg / (1 - X.D4);
X.Io4 = X.Vo4 / BS.R;
X.IL4 = X.Io4 / (1 - X.D4);
X.dI4 = (BS.Vg * X.D4) / (BS.L * BS.f);
X.dV4 = (X.Io4 * X.D4) / (BS.f * BS.C);
const Mloss = (D) => (1 / (1 - D)) / (1 + BS.rL / ((1 - D) ** 2 * BS.R));
X.M8 = Mloss(0.8);
X.V8 = BS.Vg * X.M8;
X.V8alt = BS.Vg / ((1 - 0.8) + BS.rL / (BS.R * (1 - 0.8)));
X.a = BS.rL / BS.R;
X.Dstar = 1 - Math.sqrt(X.a);
X.Mmax = 1 / (2 * Math.sqrt(X.a));
X.MmaxScan = (() => { let m = 0; for (let D = 0; D < 0.9999; D += 1e-5) m = Math.max(m, Mloss(D)); return m; })();
X.bb = -12 * (0.6 / (1 - 0.6));
X.des = { Vg: 5, Vo: 12, Io: 0.5, f: 200e3 };
X.des.D = 1 - X.des.Vg / X.des.Vo;
X.des.IL = X.des.Io / (1 - X.des.D);
X.des.dI = 0.3 * X.des.IL;
X.des.Lmin = (X.des.Vg * X.des.D) / (X.des.f * X.des.dI);
X.des.Cmin = (X.des.Io * X.des.D) / (X.des.f * 0.05);

// ---------------------------------------------------------------- 19.5 PI (ders tesisi)
const PL = { R: 10000, C: 47e-6, dt: 0.02, r: 400 };
PL.tau = (PL.R / 2) * PL.C;
PL.K = (5 / 255) * 0.5 * (1023 / 5);
PL.a = Math.exp(-PL.dt / PL.tau);
PL.b = PL.K * (1 - PL.a);
PL.kpMax = (1 + PL.a) / PL.b;
const P = {};
P.y2 = (2 * 2) / (1 + 2 * 2) * PL.r;
P.e2 = PL.r / (1 + 2 * 2);
P.e5 = PL.r / (1 + 5 * PL.K);
P.uSS = PL.r / PL.K;
P.iSS = P.uSS / 5;
P.kpNeed = (PL.r / 4 - 1) / PL.K;
P.ki = 2 / PL.tau;
P.tcl = PL.tau / (2 * PL.K);
P.int05 = (() => { let i = 0; for (let k = 0; k < 25; k++) i += 80 * 0.02; return i; })();
// P kontrollü ayrık döngü benzetimi (denetim): y[k+1] = a·y[k] + b·u[k]
P.simE5 = (() => { let y = 0; for (let k = 0; k < 2000; k++) { const u = Math.min(255, Math.max(0, 5 * (PL.r - y))); y = PL.a * y + PL.b * u; } return PL.r - y; })();

export default {
  level: 19,
  lessons: [
    // ======================================================== 19.1
    {
      id: 'l19-karnaugh',
      intro: [
        { h: 'Boole cebrinin temel kuralları' },
        { p: 'Sayısal devreler yalnız iki değer (0/1) üzerinde çalışır. Üç temel işlem VE (·), VEYA (+) ve DEĞİL (¯)’dir. Sadeleştirmede en çok kullanılan özdeşlikler:' },
        { table: { head: ['Kural', 'VE biçimi', 'VEYA biçimi'], rows: [['Tümleyen', 'A·A̅ = 0', 'A + A̅ = 1'], ['Yutma', 'A·(A + B) = A', 'A + A·B = A'], ['Birleştirme', 'A·B + A·B̅ = A', '(A + B)(A + B̅) = A'], ['De Morgan', '(A·B)¯ = A̅ + B̅', '(A + B)¯ = A̅·B̅'], ['Uzlaşma', 'AB + A̅C + BC = AB + A̅C', '—']] } },
        { h: 'Doğruluk tablosundan kanonik ifadeye' },
        { p: 'Çıkışı 1 olan her satır bir **minterm**dir (tüm değişkenlerin VE’si; 0 olan değişken tümleyenli yazılır). Fonksiyon bu mintermlerin VEYA’sıdır: **kanonik çarpımlar toplamı** (SOP), kısaca F = Σm(…). Doğrudur ama pahalıdır.' },
        { h: 'Karnaugh haritası' },
        { list: [
          'Satır ve sütunlar **Gray kodu** sırasındadır (00, 01, 11, 10): yan yana hücreler tek bitte farklıdır, kenarlar da komşudur (harita silindir/simit gibi sarılır).',
          'Komşu 1’ler 2ᵏ’lık dikdörtgen gruplar halinde toplanır; 2ᵏ hücrelik grup **k değişkeni** yok eder.',
          'Gruplar olabildiğince **büyük** ve olabildiğince **az** seçilir; her 1 en az bir grupta olmalı, gruplar örtüşebilir.',
          '“Fark etmez” (X, don’t care) hücreleri işine yararsa 1, yaramazsa 0 sayılır.',
        ] },
        { formula: 'Çoğunluk: F = Σm(3, 5, 6, 7) = AB + BC + AC', where: 'Üç girişten en az ikisi 1 ise çıkış 1. Kanonik biçim 4 adet 3-girişli VE + 4-girişli VEYA (16 kapı girişi); sade biçim 3 adet 2-girişli VE + iki 2-girişli VEYA (10 kapı girişi).' },
        { box: 'mistake', text: 'Haritayı ikilik sırayla (00, 01, 10, 11) çizmek: 01 ile 10 komşu görünür ama iki bitte farklıdır, yanlış gruplanır. Ayrıca CMOS girişlerini boşta bırakmak: yüzen giriş rastgele 0/1 okur; her giriş bir pull-up/pull-down ile tanımlı seviyede tutulmalıdır.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Karnaugh haritasında satır ve sütunlar neden 00, 01, 11, 10 sırasıyla yazılır? Bu sıralamanın sadeleştirmeyle ilişkisini açıkla.',
          solution: [
            'Bu sıra **Gray kodudur**: ardışık iki kod yalnız bir bitte farklıdır; ilk ve son (00 ile 10) da tek bitte farklıdır.',
            'Böylece haritada yan yana (ve kenarlardan sarılan) hücreler tek değişkende farklı mintermlerdir.',
            'İki komşu 1 birleştirme kuralıyla (X·A + X·A̅ = X) o değişkeni yok eder; gruplama görsel olarak bu cebirsel adımı yapar.',
          ],
          answer: 'Gray kodu: komşu hücreler tek bitte farklı olsun, gruplama X·A + X·A̅ = X kuralını uygulasın diye.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Üç girişli çoğunluk fonksiyonunun doğruluk tablosunda kaç satır 1 verir? Bu mintermleri yaz.',
          given: ['F = 1 ⇔ en az iki giriş 1'],
          solution: [
            'İki ya da üç birli satırlar: 011, 101, 110, 111.',
            `Sayı: ${L1.majOnes} → F = Σm(3, 5, 6, 7).`,
          ],
          answer: `${L1.majOnes} satır: m3, m5, m6, m7`,
          verify: [[L1.majOnes, 4, 0]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Çoğunluk fonksiyonunun kanonik biçimi ve sadeleşmiş biçimi (AB + BC + AC) toplam kaç kapı girişi kullanır? Sadeleştirme maliyeti yüzde kaç azaltır?',
          given: ['Kanonik: 4 adet 3-girişli VE + 1 adet 4-girişli VEYA', 'Sade: 3 adet 2-girişli VE + 2 adet 2-girişli VEYA'],
          solution: [
            `Kanonik: 4·3 + 4 = ${L1.canon} giriş.`,
            `Sade: 3·2 + 2·2 = ${L1.simp} giriş.`,
            `Azalma: (16 − 10)/16 = %${pct(L1.save)}. Ayrıca standart 2-girişli entegrelere (74HC08, 74HC32) sığar.`,
          ],
          answer: `16 → 10 kapı girişi (%${pct(L1.save)} azalma)`,
          verify: [[L1.save, 0.375, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'F(A, B, C) = Σm(0, 2, 4, 6) fonksiyonunu Karnaugh haritasıyla sadeleştir.',
          given: ['m0 = 000, m2 = 010, m4 = 100, m6 = 110'],
          solution: [
            'Dört mintermin hepsinde C = 0; A ve B her dört kombinasyonu alıyor.',
            'Haritada C = 0 sütunlarının tamamı 4’lü bir grup oluşturur: A ve B elenir.',
            `F = C̅. Doğruluk tablosu denetimi: uyuşmayan satır sayısı = ${L1.m1}.`,
          ],
          answer: 'F = C̅',
          verify: [[L1.m1, 0, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'F(A, B, C, D) = Σm(0, 2, 5, 7, 8, 10, 13, 15) fonksiyonunu sadeleştir.',
          given: ['4 değişkenli harita, satırlar AB, sütunlar CD (Gray sırası)'],
          hint: 'Dört köşe birbirine komşudur.',
          solution: [
            'm0, m2, m8, m10: B = 0, D = 0 (dört köşe) → 4’lü grup: B̅D̅.',
            'm5, m7, m13, m15: B = 1, D = 1 (ortadaki kare) → 4’lü grup: BD.',
            'F = B̅D̅ + BD = (B ⊕ D)¯ (XNOR).',
            `Denetim: tablo karşılaştırmasında uyuşmayan satır = ${L1.m2}.`,
          ],
          answer: 'F = B̅D̅ + BD (B XNOR D)',
          verify: [[L1.m2, 0, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'F(A, B, C, D) = Σm(1, 3, 7, 11, 15) + d(0, 2, 5) fonksiyonunu fark etmez terimlerden yararlanarak sadeleştir.',
          given: ['d: fark etmez (X) hücreleri'],
          solution: [
            'm3, m7, m11, m15: C = D = 1 → 4’lü grup CD.',
            'Geriye m1 kaldı. m1’i 4’lü gruba katmak için X’ler kullanılır: m0, m1, m2, m3 (d0, d2 ile) → A̅B̅; ya da m1, m3, m5, m7 (d5 ile) → A̅D.',
            'F = CD + A̅B̅ (eşdeğer en sade çözüm: F = CD + A̅D).',
            `Denetim (yalnız tanımlı satırlarda): uyuşmayan = ${L1.m3a} ve ${L1.m3b}.`,
          ],
          answer: 'F = CD + A̅B̅ (veya CD + A̅D)',
          verify: [[L1.m3a, 0, 0], [L1.m3b, 0, 0]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Çoğunluk fonksiyonu F = AB + BC + AC yalnız NAND kapılarıyla nasıl gerçeklenir? Kaç kapı gerekir?',
          solution: [
            'İki kez tümleme: F = ((AB + BC + AC)¯)¯.',
            'De Morgan: (AB + BC + AC)¯ = (AB)¯·(BC)¯·(AC)¯ → F = [(AB)¯·(BC)¯·(AC)¯]¯.',
            'Bu, üç adet 2-girişli NAND (AB, BC, AC) ve bunların çıkışlarını alan bir 3-girişli NAND demektir: **4 kapı**.',
            `Doğruluk tablosu denetimi: uyuşmayan satır = ${L1.mNand}. (Genel kural: iki seviyeli VE–VEYA ↔ NAND–NAND.)`,
          ],
          answer: '3 × NAND2 + 1 × NAND3 = 4 kapı',
          verify: [[L1.mNand, 0, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Üç girişli tek eşlik (parite) fonksiyonu F = A ⊕ B ⊕ C kaç minterm içerir? Karnaugh haritasında neden sadeleşmez; kanonik biçim kaç kapı girişi ister?',
          solution: [
            `1 sayısı tek olan satırlar: 001, 010, 100, 111 → ${L1.par} minterm.`,
            'Haritada bu 1’ler satranç tahtası gibi dizilir: hiçbir iki 1 komşu değildir (komşular tek bitte farklı, dolayısıyla pariteleri zıttır). Grup kurulamaz.',
            `SOP: 4 adet 3-girişli VE + 4-girişli VEYA = 16 kapı girişi; tabloyla uyuşmayan satır = ${L1.mPar}. Pratikte iki 2-girişli XOR kapısı kullanılır.`,
          ],
          answer: '4 minterm, satranç deseni; sadeleşmez (16 giriş), XOR ile kurulur',
          verify: [[L1.par, 4, 0], [L1.mPar, 0, 0]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'F = AB + A̅C devresinde B = C = 1 iken A 1’den 0’a geçince çıkışta kısa bir 0 darbesi (glitch) gözleniyor. Nedenini açıkla ve mantıksal olarak gereksiz görünen bir terimle nasıl giderileceğini göster.',
          solution: [
            'B = C = 1 iken F = A + A̅ = 1 olmalıdır. Ancak A̅, bir DEĞİL kapısının gecikmesiyle oluşur: A düştüğünde AB terimi hemen 0 olur, A̅C terimi ise evirici gecikmesi kadar geç 1 olur. Bu aralıkta iki terim de 0 → **statik-1 hazard**.',
            'Haritada AB ve A̅C grupları komşu ama örtüşmeyen iki gruptur; geçiş bu sınırdan atlar.',
            `Çözüm: iki grubu köprüleyen **uzlaşma terimi** BC eklenir: F = AB + A̅C + BC. B = C = 1 iken BC sürekli 1’dir. Mantık değişmez (tablo denetiminde uyuşmayan satır = ${L1.mHaz}).`,
            'Örnek tam cevap: farklı yol gecikmesi + örtüşmeyen komşu gruplar + uzlaşma terimi.',
          ],
          answer: 'Evirici gecikmesinden statik-1 hazard; uzlaşma terimi BC eklenir (F = AB + A̅C + BC).',
          verify: [[L1.mHaz, 0, 0]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Boole cebri kurallarıyla (harita kullanmadan) gösteriniz: (a) A + A̅B = A + B; (b) uzlaşma teoremi AB + A̅C + BC = AB + A̅C.',
          solution: [
            '(a) A + A̅B = (A + A̅)(A + B) (VEYA’nın VE üzerine dağılması) = 1·(A + B) = A + B.',
            '(b) BC = BC·(A + A̅) = ABC + A̅BC.',
            'AB + A̅C + ABC + A̅BC = AB(1 + C) + A̅C(1 + B) = AB + A̅C.',
            'Yorum: BC terimi AB ve A̅C tarafından tümüyle örtülür; mantıksal olarak gereksizdir (ama hazard gidermede işe yarar).',
          ],
          answer: '(a) Dağılma ile A + B; (b) BC = ABC + A̅BC, yutma ile AB + A̅C.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'İki bitlik iki sayıyı (A = A₁A₀, B = B₁B₀) karşılaştıran ve A > B iken 1 veren bir devre tasarla: doğruluk tablosunu yaz, Karnaugh haritasıyla sadeleştir, kapı sayısını gerekçelendir.',
          solution: [
            `16 satırdan A > B olanlar: ${L1.cmpOnes} satır (ör. A = 01 iken yalnız B = 00; A = 11 iken B = 00, 01, 10).`,
            'Haritada (satır A₁A₀, sütun B₁B₀) gruplar: A₁B̅₁ (4’lü: A₁ = 1, B₁ = 0, diğerleri serbest); A₀B̅₁B̅₀ (2’li); A₁A₀B̅₀ (2’li).',
            'F = A₁B̅₁ + A₀B̅₁B̅₀ + A₁A₀B̅₀.',
            `Denetim: tablo karşılaştırmasında uyuşmayan satır = ${L1.mCmp}.`,
            'Maliyet: 2 evirici (B̅₁, B̅₀), bir 2-girişli VE, iki 3-girişli VE ve bir 3-girişli VEYA. Değerlendirme: doğru tablo, doğru gruplar, en büyük grup ilkesi, sonuç denetimi.',
          ],
          answer: 'F = A₁B̅₁ + A₀B̅₁B̅₀ + A₁A₀B̅₀',
          verify: [[L1.mCmp, 0, 0], [L1.cmpOnes, 6, 0]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Çoğunluk devresinde A, B, C girişleri DIP anahtardan 10 kΩ pull-down dirençleriyle alınıyor. Pull-down dirençleri çıkarılıp anahtar yalnız 5 V’a bağlanırsa (anahtar açıkken giriş boşta) ne olur? CMOS girişinin bu davranışını açıkla.',
          solution: [
            'CMOS giriş, MOSFET kapısıdır: çok yüksek giriş direnci ve küçük bir kapasitans. Boştaki (yüzen) giriş tanımsız bir gerilimde kalır; çevredeki parazit ve kaçaklarla rastgele 0 ya da 1 okunur.',
            'Giriş eşik bölgesinde (≈ V_DD/2) kalırsa hem üst hem alt transistör kısmen iletir: fazla akım çekilir, çıkış salınabilir, entegre ısınabilir.',
            'Pull-down, anahtar açıkken girişi kesin 0’a çeker; anahtar kapanınca 5 V baskın gelir (10 kΩ’dan 0,5 mA akar).',
            'Kural: kullanılmayan CMOS girişleri de V_DD’ye ya da toprağa bağlanır.',
          ],
          answer: 'Giriş yüzer: rastgele seviye, eşik bölgesinde fazla akım ve salınım. Pull-down kesin 0 sağlar.',
        },
      ],
    },

    // ======================================================== 19.2
    {
      id: 'l19-sayici',
      intro: [
        { h: 'Kombinasyonel ve ardışık devre' },
        { p: 'Kombinasyonel devrenin çıkışı yalnız o anki girişlere bağlıdır. **Ardışık** devre ise bir **durum** (bellek) taşır: çıkış hem girişlere hem geçmişe bağlıdır. Durum, saat kenarlarında güncellenen flip-flop’larda saklanır. Böyle bir sistem **sonlu durum makinesidir** (FSM): durum kaydı + sonraki durum mantığı + çıkış mantığı.' },
        { h: 'D flip-flop ve T davranışı' },
        { list: [
          '**Kenar tetiklemeli D flip-flop:** saatin yükselen kenarında Q ← D; diğer zamanlarda Q değişmez.',
          '**Q̅ → D bağlantısı:** her kenarda Q(n+1) = Q̅(n): flip-flop **T (toggle)** gibi davranır ve saat frekansını ikiye böler.',
          '**Ripple (asenkron) sayıcı:** T katlarının her biri bir öncekinin çıkışıyla saatlenir. Yükselen kenar tetiklemeli katlarda Q̅ zinciri **yukarı**, Q zinciri **aşağı** sayar.',
          '**Senkron sayıcı:** bütün flip-flop’lar aynı saati alır; sonraki durum kombinasyonel mantıkla hesaplanır (örn. mod-4: D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀).',
        ] },
        { formula: 'n katlı ikili sayıcı: f_son = f_CLK / 2ⁿ      n flip-flop ile en çok 2ⁿ durum', where: 'Mod-N sayıcı için gereken flip-flop sayısı ⌈log₂N⌉; kullanılmayan durumlar devrenin “kendini düzeltip düzeltmediğine” göre denetlenmelidir.' },
        { h: 'Zamanlama' },
        { formula: 'T_CLK ≥ t_cq + t_mantık,max + t_kurulma      t_cq,min + t_mantık,min ≥ t_tutma', where: 't_cq: saat kenarından çıkışa gecikme, t_kurulma (setup): kenardan önce D’nin kararlı kalması gereken süre, t_tutma (hold): kenardan sonra kararlı kalması gereken süre.' },
        { table: { head: ['Makine', 'Çıkış neye bağlı?', 'Özellik'], rows: [['Moore', 'Yalnız duruma', 'Çıkış saatle değişir, sorunsuz (glitch’siz) kodlanabilir'], ['Mealy', 'Durum + giriş', 'Daha az durum, girişe saatten önce tepki verir']] } },
        { box: 'mistake', text: 'Ripple sayıcının çıkışlarını kod çözmede (ör. “sayı = 2 iken LED yak”) doğrudan kullanmak. Katlar sırayla döndüğü için 01 → 10 geçişinde kısa süre 00 ya da 11 görülür; kod çözücü yanlış darbeler (glitch) üretir. Hızlı ya da kod çözülen tasarımlarda senkron sayıcı kullanılır.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Kombinasyonel ve ardışık devreyi tanımla; bir trafik ışığı denetleyicisinin neden kombinasyonel devreyle yapılamayacağını açıkla.',
          solution: [
            'Kombinasyonel: çıkış = f(o anki girişler); bellek yok (toplayıcı, kod çözücü, çoğunluk devresi).',
            'Ardışık: çıkış = f(girişler, durum); durum flip-flop’larda saklanır ve saatle güncellenir.',
            'Trafik ışığında girişler (saat dışında) sabitken çıkış kırmızı → yeşil → sarı diye değişir: aynı girişe farklı çıkış verir. Bu ancak “şu an hangi aşamadayım” bilgisini saklayan bir durumla mümkündür.',
          ],
          answer: 'Ardışık devre durum saklar; trafik ışığı aynı girişe zamana göre farklı çıkış verdiği için durum (bellek) gerekir.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'T moduna bağlanmış iki D flip-flop’tan oluşan ripple sayıcının ilk katı 2 Hz saatle sürülüyor. Q₁ ve Q₂’nin frekansları kaç Hz’dir?',
          given: ['f_CLK = 2 Hz', '2 kat'],
          solution: [
            'Her T katı frekansı ikiye böler.',
            'Q₁: 2/2 = 1 Hz.',
            `Q₂: 2/2² = ${fmt(C.q2, 1)} Hz.`,
          ],
          answer: `Q₁ = 1 Hz, Q₂ = ${fmt(C.q2, 1)} Hz`,
          verify: [[C.q2, 0.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '4 bitlik ripple sayıcı 1 kHz saatle sürülüyor. En anlamlı bitin frekansı ve sayıcının kaç durumdan geçtiği nedir?',
          given: ['f_CLK = 1 kHz', 'n = 4'],
          solution: [
            `f_MSB = 1000/2⁴ = ${fmt(C.q4, 1)} Hz.`,
            'Durum sayısı 2⁴ = 16 (0000 → 1111 → 0000).',
          ],
          answer: `${fmt(C.q4, 1)} Hz; 16 durum`,
          verify: [[C.q4, 62.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Onluk (mod-10, BCD) sayıcı için en az kaç flip-flop gerekir? Kaç durum kullanılmaz kalır?',
          solution: [
            `2ⁿ ≥ 10 → n = ⌈log₂10⌉ = ${C.ff10}.`,
            `Kullanılmayan durumlar: 2⁴ − 10 = ${2 ** C.ff10 - 10} (1010 … 1111).`,
            'Tasarımda bu durumların bir sonraki durumu tanımlanmalıdır: güç açılışında ya da gürültüyle bu durumlara düşülürse sayıcı geçerli döngüye dönmelidir.',
          ],
          answer: '4 flip-flop; 6 kullanılmayan durum',
          verify: [[C.ff10, 4, 0]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '4 bitlik ripple sayıcının her katının saat→çıkış gecikmesi 20 ns. En kötü durumda son bitin oturması ne kadar sürer? Sayının her kenardan sonra kod çözülebilmesi için saat frekansı en çok ne olabilir?',
          given: ['t_cq = 20 ns/kat', 'n = 4'],
          solution: [
            'Ripple sayıcıda katlar sırayla döner: 0111 → 1000 geçişinde dört kat ardı ardına değişir.',
            `En kötü oturma: 4 × 20 ns = ${fmt(C.ripple * 1e9, 0)} ns.`,
            `Bir sonraki kenardan önce oturmalı: f ≤ 1/80 ns = ${fmt(C.fRipple / 1e6, 1)} MHz (kod çözücü gecikmesi ihmal).`,
          ],
          answer: `${fmt(C.ripple * 1e9, 0)} ns; f ≤ ${fmt(C.fRipple / 1e6, 1)} MHz`,
          verify: [[C.fRipple, 12.5e6, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Senkron bir devrede t_cq = 15 ns (en az 5 ns), sonraki durum mantığının gecikmesi en çok 20 ns (en az 3 ns), kurulma süresi 5 ns, tutma süresi 4 ns. En yüksek saat frekansını bul ve tutma koşulunu denetle.',
          given: ['t_cq = 15 ns (min 5 ns)', 't_mantık = 20 ns (min 3 ns)', 't_su = 5 ns, t_h = 4 ns'],
          solution: [
            `T_min = t_cq + t_mantık,max + t_su = 15 + 20 + 5 = ${fmt(C.Tmin * 1e9, 0)} ns.`,
            `f_max = 1/40 ns = ${fmt(C.fSync / 1e6, 0)} MHz.`,
            `Tutma: t_cq,min + t_mantık,min = 5 + 3 = ${fmt(C.hold * 1e9, 0)} ns ≥ 4 ns → sağlanır (saat frekansından bağımsızdır).`,
          ],
          answer: `f_max = ${fmt(C.fSync / 1e6, 0)} MHz; tutma koşulu sağlanır (8 ns ≥ 4 ns)`,
          verify: [[C.fSync, 25e6, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'İki D flip-flop’lu senkron sayıcıda D₂ = Q₁ ve D₁ = Q̅₂·Q̅₁. (Q₂Q₁) = 00’dan başlayarak durum dizisini çıkar. Sayıcı kaça kadar sayar ve Q₂’nin frekansı saat frekansının kaçta kaçıdır?',
          solution: [
            '00: D₂ = 0, D₁ = 1·1 = 1 → 01.',
            '01: D₂ = 1, D₁ = 1·0 = 0 → 10.',
            '10: D₂ = 0, D₁ = 0·1 = 0 → 00.',
            `Döngü uzunluğu ${C.cycle3}: **mod-3 sayıcı**. Q₂ her üç saatte bir kez 1 olur: f_Q₂ = f_CLK/3 (görev oranı 1/3).`,
          ],
          answer: '00 → 01 → 10 → 00; mod-3, f/3',
          verify: [[C.cycle3, 3, 0]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Önceki mod-3 sayıcı (D₂ = Q₁, D₁ = Q̅₂·Q̅₁) güç açılışında kullanılmayan 11 durumunda başlarsa ne olur? Sayıcı kendini düzeltir mi?',
          solution: [
            'Q₂Q₁ = 11: D₂ = Q₁ = 1, D₁ = Q̅₂·Q̅₁ = 0·0 = 0.',
            `Sonraki durum 10 (ondalık ${C.from3}); oradan 00’a gider ve normal döngüye girer.`,
            'Sonuç: sayıcı en çok iki saat içinde geçerli döngüye döner — **kendini düzelten** (self-correcting) bir tasarımdır. Böyle olmasaydı (ör. 11 → 11) bir reset devresi gerekirdi.',
          ],
          answer: '11 → 10 → 00: kendini düzeltir',
          verify: [[C.from3, 2, 0]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'D flip-flop’ta Q̅’ın D’ye bağlanmasının T flip-flop davranışı verdiğini göster. Sonra yükselen kenar tetiklemeli iki katlı ripple sayıcıda ikinci katı Q̅₁ ile saatlemenin neden yukarı sayma, Q₁ ile saatlemenin neden aşağı sayma ürettiğini açıkla.',
          solution: [
            'D flip-flop: Q(n+1) = D(n). D = Q̅ ise Q(n+1) = Q̅(n): her kenarda çıkış tersine döner (T = 1 olan T flip-flop). Çıkış frekansı f_CLK/2.',
            'Yukarı sayma: ikili sayımda bir üst bit, alt bit 1 → 0 düştüğünde (elde) döner. Q₁ düşerken Q̅₁ yükselir; ikinci katı Q̅₁’in yükselen kenarı saatlerse Q₂ tam bu anda döner: 00 → 01 → 10 → 11.',
            'Aşağı sayma: Q₁ ile saatlenirse Q₂, Q₁ 0 → 1 olunca döner (borç). 00’dan: Q₁ = 1 ve Q₂ döner → 11 → 10 → 01 → 00.',
          ],
          answer: 'Q(n+1) = Q̅(n); Q̅₁ zinciri elde anında (Q₁↓) döndürür: yukarı; Q₁ zinciri borç anında (Q₁↑): aşağı.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'D flip-flop’larla **senkron** mod-4 yukarı sayıcı tasarla: durum tablosu, sonraki durum denklemleri ve devre. Ripple sayıcıya üstünlüğünü gerekçelendir.',
          solution: [
            'Durum tablosu (Q₁Q₀ → sonraki): 00 → 01, 01 → 10, 10 → 11, 11 → 00.',
            'Q₀ her kenarda döner: D₀ = Q̅₀.',
            'Q₁ yalnız Q₀ = 1 iken döner: D₁ = Q₁ ⊕ Q₀ (ya da Q₁Q̅₀ + Q̅₁Q₀).',
            `Denetim: 00’dan başlayan dizi ${C.cycle4.seq.map((s) => s.toString(2).padStart(2, '0')).join(' → ')}, döngü uzunluğu ${C.cycle4.n}.`,
            'Devre: iki D flip-flop aynı saate bağlı; D₀’a Q̅₀, D₁’e bir XOR çıkışı. Üstünlük: bütün bitler aynı kenarda değişir, gecikme birikmez, kod çözmede glitch azalır, en yüksek frekans kat sayısından bağımsızdır.',
          ],
          answer: 'D₀ = Q̅₀, D₁ = Q₁ ⊕ Q₀ (ortak saat)',
          verify: [[C.cycle4.n, 4, 0]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Bir öğrenci yukarı sayan 2 bitlik ripple sayıcının (Q̅ zinciri) “sayı = 2 (Q₂Q₁ = 10)” durumunu bir VE kapısıyla (Q₂·Q̅₁) çözüyor. Osiloskopta beklenen darbelerin yanında, sayıcı 11 → 00’a dönerken nanosaniyeler süren ek darbeler görüyor. Bunu yorumla ve çözüm öner.',
          solution: [
            'Ripple sayıcıda katlar aynı anda dönmez: önce Q₁ döner, Q₂ ancak bir kat gecikmesi (t_cq) sonra döner.',
            '01 → 10 geçişinde ara durum 00’dır: kod çözücü (10’u arar) 0 verir, sorun yok.',
            '11 → 00 geçişinde önce Q₁ düşer: kısa süre **10** görülür, sonra Q₂ düşer ve 00 olur. Kod çözücü bu ara 10 durumunda t_cq kadar 1 verir → **glitch**.',
            'Çözümler: (1) senkron sayıcı (bütün bitler aynı kenarda değişir; yine de yol farkları kalır); (2) kod çözücü çıkışını aynı saatle bir flip-flop’tan geçirmek (kayıtlı çıkış); (3) Gray kodlu sayaç: her geçişte tek bit değişir, ara durum oluşmaz.',
            'Değerlendirme: sıralı dönme, doğru ara durum (11 → 10 → 00), kombinasyonel kod çözücünün ara duruma tepkisi ve en az bir çözüm.',
          ],
          answer: '11 → 00 geçişinde kısa süre 10 ara durumu oluşur; kod çözücü buna tepki verir. Senkron sayıcı, kayıtlı çıkış ya da Gray kodu kullan.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Moore ve Mealy makinelerini karşılaştır: çıkışın neye bağlı olduğu, durum sayısı ve girişe tepki zamanı açısından. “1 0 1” dizisini algılayan bir dedektörde hangisi daha az durum ister?',
          solution: [
            'Moore: çıkış yalnız duruma bağlıdır; çıkış ancak saat kenarında (durum değişince) değişir. Genellikle daha fazla durum gerekir, çıkış glitch’siz yapılabilir.',
            'Mealy: çıkış durum ve girişe bağlıdır; giriş değişince saati beklemeden değişebilir. Genellikle daha az durum gerekir ama girişteki glitch çıkışa geçebilir.',
            '“101” dedektörü: Mealy 3 durumla (başlangıç, “1 görüldü”, “10 görüldü”) son 1 gelirken çıkışı verir; Moore ek bir “101 algılandı” durumu ister (4 durum).',
          ],
          answer: 'Moore: çıkış = f(durum); Mealy: f(durum, giriş), daha az durum ve hızlı tepki. 101 dedektörü: Mealy 3, Moore 4 durum.',
        },
      ],
    },

    // ======================================================== 19.3
    {
      id: 'l19-buck',
      intro: [
        { h: 'Anahtarlamalı güç kaynağının fikri' },
        { p: 'Lineer regülatör fazla gerilimi bir transistörde ısıya çevirir: 12 V’tan 5 V alırken verim en çok 5/12 ≈ %42’dir. **Buck** dönüştürücü ise bir anahtarı (MOSFET) hızla açıp kapatır; anahtarlama düğümünde 0 ile V_g arasında bir kare dalga oluşur, LC alçak geçiren filtre bunun **ortalamasını** çıkışa iletir. İdeal anahtar ve bobin güç harcamaz: verim pratikte %85–95.' },
        { h: 'V_ç = D·V_g nereden gelir?' },
        { p: 'Kalıcı durumda bobin akımı her periyot başına aynı değere döner; bu yüzden bobin geriliminin bir periyottaki ortalaması sıfırdır (**volt-saniye dengesi**). Anahtar açıkken (D·T süresi) v_L = V_g − V_ç, kapalıyken ((1 − D)·T) diyot iletir ve v_L = −V_ç.' },
        { formula: '(V_g − V_ç)·D·T = V_ç·(1 − D)·T   →   V_ç = D·V_g', where: 'D: görev oranı (anahtarın açık kalma oranı), V_g: giriş gerilimi. Kayıpsız: P_g = P_ç → I_g = D·I_ç.' },
        { h: 'Dalgalanma ve sürekli iletim' },
        { formula: 'ΔI_L = V_g·D(1 − D)/(L·f)      ΔV_ç = ΔI_L/(8·f·C)      CCM sınırı: R < R_kr = 2Lf/(1 − D)', where: 'ΔI_L: bobin akımının tepe-tepe dalgalanması, f: anahtarlama frekansı. Yük akımı ΔI_L/2’nin altına inerse bobin akımı periyodun bir kısmında sıfıra düşer (**kesintili iletim**, DCM) ve V_ç = D·V_g artık geçerli değildir.' },
        { table: { head: ['Kayıp', 'Yaklaşık ifade'], rows: [['Diyot iletim', 'V_F·I_ç·(1 − D)'], ['Bobin direnci', 'I_ç²·r_L'], ['MOSFET iletim', 'I_ç²·r_DS·D'], ['Anahtarlama', '∝ f (kenar süreleri)']] } },
        { box: 'mistake', text: 'Frekansı artırmanın çıkış gerilimini değiştireceğini sanmak. İdeal buck’ta V_ç yalnızca D’ye bağlıdır; frekans artınca yalnız dalgalanma azalır (ΔI ∝ 1/f, ΔV ∝ 1/f²) — buna karşılık anahtarlama kayıpları artar.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Buck dönüştürücünün lineer regülatöre göre neden çok daha verimli olduğunu, ideal anahtar ve bobinin güç harcamaması üzerinden açıkla.',
          solution: [
            'Lineer regülatörde transistör, (V_g − V_ç) gerilimini yük akımıyla birlikte taşır: P_kayıp = (V_g − V_ç)·I. Giriş akımı yük akımına eşittir.',
            'Buck’ta anahtar ya tam açık (üzerinde gerilim ≈ 0) ya tam kapalıdır (akım 0): ideal durumda V·I = 0, güç harcanmaz.',
            'Bobin ve kondansatör enerji depolar ve geri verir; ideal olarak kayıp yoktur. Böylece P_g ≈ P_ç ve giriş akımı D·I_ç olur.',
            'Gerçekte kayıplar: diyot/MOSFET iletimi, bobin direnci ve anahtarlama geçişleri → verim %85–95.',
          ],
          answer: 'Anahtar ya gerilim ya akım taşımaz (V·I ≈ 0), L ve C kayıpsız depolar; fark ısıya çevrilmez.',
        },
        {
          kind: 'hesap', diff: 1,
          q: '12 V girişli ideal buck dönüştürücüde görev oranı %25. Çıkış gerilimi kaç volttur?',
          given: ['V_g = 12 V', 'D = 0,25'],
          solution: [
            'V_ç = D·V_g.',
            `V_ç = 0,25 × 12 = ${fmt(B.v25, 1)} V.`,
          ],
          answer: `${fmt(B.v25, 1)} V`,
          verify: [[B.v25, 3, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '24 V girişten 3,3 V elde etmek için ideal buck dönüştürücünün görev oranı ne olmalıdır?',
          given: ['V_g = 24 V', 'V_ç = 3,3 V'],
          solution: [
            'D = V_ç/V_g.',
            `D = 3,3/24 = ${fmt(B.d33, 4)} → %${fmt(B.d33 * 100, 2)}.`,
          ],
          answer: `D ≈ %${fmt(B.d33 * 100, 2)}`,
          verify: [[B.d33, 0.1375, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: '12 V’tan 5 V, 0,5 A çıkış isteniyor. (a) Lineer regülatörün verimi nedir? (b) İdeal buck’ta giriş akımı ne olur?',
          given: ['V_g = 12 V', 'V_ç = 5 V, I_ç = 0,5 A'],
          solution: [
            `(a) Lineerde I_g = I_ç: η = (5·0,5)/(12·0,5) = %${pct(B.etaLin)}. Transistör (12 − 5)·0,5 = 3,5 W ısı üretir.`,
            `(b) İdeal buck: D = 5/12, I_g = D·I_ç ≈ ${fmt(B.iinBuck * 1000, 0)} mA; P_g = 12·${fmt(B.iinBuck, 4)} = 2,5 W = P_ç.`,
          ],
          answer: `(a) %${pct(B.etaLin)}; (b) I_g ≈ ${fmt(B.iinBuck * 1000, 0)} mA`,
          verify: [[B.etaLin, 5 / 12, 0.001], [B.iinBuck * 12, 2.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Ders tezgâhındaki buck (V_g = 12 V, L = 47 mH, f = 500 Hz, R = 10 Ω) D = 0,75’te çalışıyor. Çıkış gerilimini, yük akımını ve bobin akımının tepe-tepe dalgalanmasını bul.',
          given: ['V_g = 12 V, D = 0,75', 'L = 47 mH, f = 500 Hz', 'R = 10 Ω'],
          solution: [
            `V_ç = 0,75 × 12 = ${fmt(B.Vo, 0)} V; I_ç = 9/10 = ${fmt(B.Io, 1)} A.`,
            `ΔI_L = V_g·D(1 − D)/(L·f) = 12·0,75·0,25/(0,047·500) ≈ ${fmt(B.dI * 1000, 1)} mA.`,
            `Denetim: açık süresinde v_L = 12 − 9 = 3 V, t_on = 1,5 ms → ΔI = 3·1,5 ms/47 mH ≈ ${fmt(B.dIalt * 1000, 1)} mA.`,
          ],
          answer: `V_ç = 9 V, I_ç = 0,9 A, ΔI_L ≈ ${fmt(B.dI * 1000, 1)} mA`,
          verify: [[B.dI, B.dIalt, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Önceki çalışma noktasında (ΔI_L ≈ 96 mA, f = 500 Hz) çıkış kondansatörü 470 µF. Çıkış geriliminin tepe-tepe dalgalanması kaç mV’tur (ESR ihmal)?',
          given: [`ΔI_L ≈ ${fmt(B.dI * 1000, 1)} mA`, 'C = 470 µF', 'f = 500 Hz'],
          solution: [
            'Dalgalanma akımı (ortalama sıfır) kondansatöre gider; üçgen akımın pozitif yarısının taşıdığı yük Q = ΔI·T/8.',
            `ΔV = ΔI/(8fC) = ${fmt(B.dI, 4)}/(8·500·470·10⁻⁶) ≈ ${fmt(B.dV * 1000, 1)} mV.`,
            `Denetim (eşdeğer formül): ΔV = V_ç(1 − D)/(8LCf²) ≈ ${fmt(B.dValt * 1000, 1)} mV.`,
          ],
          answer: `ΔV ≈ ${fmt(B.dV * 1000, 1)} mV tepe-tepe`,
          verify: [[B.dV, B.dValt, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Aynı buck (L = 47 mH, f = 500 Hz, D = 0,75) için sürekli iletimin (CCM) korunacağı en büyük yük direnci nedir? Yük bu değeri aşarsa ne olur?',
          given: ['L = 47 mH', 'f = 500 Hz', 'D = 0,75'],
          solution: [
            'Sınırda bobin akımının minimumu sıfıra değer: I_ç = ΔI_L/2.',
            `R_kr = 2Lf/(1 − D) = 2·0,047·500/0,25 = ${fmt(B.Rkr, 0)} Ω.`,
            `Denetim: R = R_kr’de I_ç = 9/${fmt(B.Rkr, 0)} ≈ ${fmt((B.Vo / B.Rkr) * 1000, 1)} mA = ΔI/2.`,
            'R > R_kr (daha hafif yük): kesintili iletim; çıkış gerilimi D·V_g’nin üstüne çıkar ve yüke bağımlı hâle gelir.',
          ],
          answer: `R_kr = ${fmt(B.Rkr, 0)} Ω; daha hafif yükte DCM`,
          verify: [[B.Vo / B.Rkr, B.dI / 2, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Dizüstü bilgisayar adaptörü 19 V veriyor; bir buck 5 V, 2 A üretiyor. İdeal görev oranı ve giriş akımı nedir?',
          given: ['V_g = 19 V', 'V_ç = 5 V, I_ç = 2 A'],
          solution: [
            `D = 5/19 ≈ ${fmt(B.lap.D, 3)}.`,
            `I_g = D·I_ç ≈ ${fmt(B.lap.Ig, 3)} A.`,
            `Denetim (güç): 19·${fmt(B.lap.Ig, 3)} ≈ 10 W = 5·2 W.`,
          ],
          answer: `D ≈ ${fmt(B.lap.D, 3)}, I_g ≈ ${fmt(B.lap.Ig, 2)} A`,
          verify: [[B.lap.Ig * 19, 10, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Aynı 19 V → 5 V, 2 A buck’ta Schottky diyotun ileri gerilimi 0,4 V, bobin direnci 50 mΩ (MOSFET ve anahtarlama kayıpları ihmal; D ≈ 5/19 al). Diyot ve bobin kayıplarını ve verimi hesapla.',
          given: ['V_F = 0,4 V', 'r_L = 50 mΩ', 'I_ç = 2 A, D ≈ 0,263'],
          solution: [
            `Diyot yalnız (1 − D) süresince iletir: P_D = 0,4·2·(1 − 0,263) ≈ ${fmt(B.loss.Pd, 3)} W.`,
            `Bobin: P_L = 2²·0,05 = ${fmt(B.loss.PL, 2)} W.`,
            `η = 10/(10 + ${fmt(B.loss.Pd, 3)} + ${fmt(B.loss.PL, 2)}) ≈ %${pct(B.loss.eta)}.`,
            'Yorum: en büyük kayıp diyotta; senkron doğrultma (diyot yerine MOSFET) verimi %95’in üstüne çıkarır.',
          ],
          answer: `P_D ≈ ${fmt(B.loss.Pd, 2)} W, P_L = 0,2 W, η ≈ %${pct(B.loss.eta)}`,
          verify: [[B.loss.Pd, 0.5895, 0.001], [B.loss.eta, 0.9269, 0.001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Sürekli iletimdeki ideal buck dönüştürücü için volt-saniye dengesinden V_ç = D·V_g’yi ve bobin akım dalgalanması ΔI_L = V_g·D(1 − D)/(L·f) ifadesini türet.',
          solution: [
            'Bobin: v_L = L·di/dt. Kalıcı durumda i_L(T) = i_L(0) → ∫₀ᵀ v_L dt = 0.',
            'Açık (0 < t < DT): anahtarlama düğümü V_g, v_L = V_g − V_ç. Kapalı (DT < t < T): diyot iletir, düğüm 0 V, v_L = −V_ç.',
            '(V_g − V_ç)·DT + (−V_ç)·(1 − D)T = 0 → V_g·D = V_ç.',
            'Açık süresinde akım doğrusal artar: ΔI_L = (V_g − V_ç)·DT/L = (V_g − DV_g)·D/(L·f) = V_g·D(1 − D)/(L·f).',
            'Sonuç: ΔI_L en büyük değerini D = 0,5’te alır (V_g/(4Lf)).',
          ],
          answer: 'V_ç = D·V_g; ΔI_L = V_g·D(1 − D)/(L·f)',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '12 V → 5 V, 1 A, f = 100 kHz buck tasarla: bobin akımı dalgalanması yük akımının %20’sini, çıkış dalgalanması 10 mV’u aşmasın. L ve C’yi hesapla, standart değer seç ve gerekçelendir.',
          given: ['V_g = 12 V, V_ç = 5 V, I_ç = 1 A', 'f = 100 kHz', 'ΔI_L ≤ 0,2 A, ΔV ≤ 10 mV'],
          solution: [
            `D = 5/12 ≈ ${fmt(B.des.D, 3)}.`,
            `L ≥ (V_g − V_ç)·D/(f·ΔI) = 7·${fmt(B.des.D, 3)}/(10⁵·0,2) ≈ ${fmt(B.des.Lmin * 1e6, 1)} µH → **150 µH** seçilir (ΔI ≈ ${fmt(B.des.dI * 1000, 0)} mA).`,
            `C ≥ ΔI/(8fΔV) = ${fmt(B.des.dI, 3)}/(8·10⁵·0,01) ≈ ${fmt(B.des.Cmin * 1e6, 1)} µF → **33 µF** (düşük ESR; ESR·ΔI de 10 mV’u aşmamalı: ESR ≲ 50 mΩ).`,
            'Bobin doyma akımı ≥ I_ç + ΔI/2 ≈ 1,1 A (pay ile 1,5 A). Diyot: Schottky, ≥ 20 V, ≥ 2 A. MOSFET: ≥ 20 V.',
            'Değerlendirme: formüllerin doğru kullanımı, standart değer yukarı yuvarlama, ESR ve doyma akımı gibi pratik ölçütler.',
          ],
          answer: `L ≈ 150 µH (≥ ${fmt(B.des.Lmin * 1e6, 0)} µH), C ≈ 33 µF düşük ESR`,
          verify: [[B.des.Lmin, 145.8e-6, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'D = %50’de çalışan bir buck (V_g = 12 V) tam yükte 5,7 V verirken, yük çıkarılınca çıkış 9 V’a kadar yükseliyor. İki ölçümü yorumla.',
          solution: [
            'Tam yük: ideal 6 V beklenirdi; 5,7 V, diyot düşümü ((1 − D)·V_F), bobin ve MOSFET dirençleri yüzünden — kayıplı buck’ta normal.',
            'Hafif yük: yük akımı ΔI_L/2’nin altına inince bobin akımı sıfıra düşer (DCM). Bu aralıkta v_L = 0 olduğu için volt-saniye dengesi değişir; çıkış D·V_g’nin üstüne çıkar ve yük azaldıkça V_g’ye yaklaşır.',
            'Açık çevrimde bu kaçınılmazdır; gerçek kaynaklar geri beslemeyle D’yi düşürür (19.5), ya da minimum yük direnci/senkron doğrultma (zorlanmış CCM) kullanır.',
            'Örnek tam cevap: “Tam yükte kayıplar, boşta kesintili iletim. Kapalı çevrim kontrol ya da minimum yük gerekir.”',
          ],
          answer: 'Tam yükte kayıplar idealin altında tutar; boşta DCM’e geçilir ve çıkış D·V_g’nin üstüne çıkar.',
        },
      ],
    },

    // ======================================================== 19.4
    {
      id: 'l19-boost',
      intro: [
        { h: 'Bobin enerji pompası' },
        { p: '**Boost** dönüştürücüde bobin girişe seri, anahtar (alt taraf MOSFET) bobin ile toprak arasında, diyot bobinden çıkışa doğrudur. Anahtar açıkken bobin girişten enerji alır (akımı artar); anahtar kapanınca bobin akımını sürdürmek için gerilimini ters çevirir ve girişle **seri** olarak diyot üzerinden çıkışı besler. Böylece çıkış girişten **yüksek** olur.' },
        { formula: 'V_ç = V_g / (1 − D)      I_g = I_L = I_ç / (1 − D)', where: 'Volt-saniye dengesi: V_g·DT + (V_g − V_ç)(1 − D)T = 0. Kayıpsız güç: V_g·I_g = V_ç·I_ç; giriş akımı çıkış akımından büyüktür.' },
        { formula: 'ΔI_L = V_g·D/(L·f)      ΔV_ç = I_ç·D/(f·C)', where: 'Anahtar açıkken kondansatör yükü tek başına besler; bu yüzden boost’ta çıkış dalgalanması buck’takinden çok büyüktür.' },
        { h: 'Kayıplı oran ve sınırlar' },
        { formula: 'M = V_ç/V_g ≈ [1/(1 − D)] · 1/[1 + r_L/((1 − D)²R)]', where: 'r_L: bobin direnci, R: yük. D → 1’de payda patlar: oran bir tepe yapar (D* = 1 − √(r_L/R), M_max = ½·√(R/r_L)) ve sonra düşer. Pratik tek kademe boost ~5–8 kat ile sınırlıdır.' },
        { table: { head: ['Topoloji', 'İdeal oran', 'Özellik'], rows: [['Buck', 'D', 'Düşürür'], ['Boost', '1/(1 − D)', 'Yükseltir, giriş akımı sürekli'], ['Buck-boost (evirici)', '−D/(1 − D)', 'Hem düşürür hem yükseltir, polariteyi çevirir']] } },
        { box: 'mistake', text: 'Boost dönüştürücü “ücretsiz” gerilim üretmez: gerilim kadar akım da dönüşür. 3,7 V pilden 5 V, 1 A çekmek pilden ≈ 1,35 A (kayıplarla daha fazla) çeker. Ayrıca boost’ta anahtar kapalıyken bile giriş diyot üzerinden çıkışa bağlıdır: çıkış kısa devresinde akım sınırlanamaz.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Boost dönüştürücü giriş geriliminden daha yüksek bir çıkış gerilimini nasıl üretir? Anahtarın iki durumunda bobinin rolünü açıkla.',
          solution: [
            'Anahtar açık: bobin girişe doğrudan bağlanır (v_L = V_g); akımı doğrusal artar, manyetik alanında enerji depolar. Diyot ters kutuplu, kondansatör yükü besler.',
            'Anahtar kapalı: bobin akımı anlık değişemez; bobin gerilimi ters döner ve girişle seri toplanır. Diyot iletir, v_L = V_g − V_ç < 0: bobin enerjisini çıkışa aktarır.',
            'Çıkış, girişe bobinin “kendi gerilimi” eklenerek beslendiği için V_g’den büyüktür. Değerlendirme: iki durum, akımın sürekliliği, seri toplanma.',
          ],
          answer: 'Açıkken bobin enerji depolar, kapanınca gerilimi girişle seri eklenerek çıkışı V_g’nin üstünde besler.',
        },
        {
          kind: 'hesap', diff: 1,
          q: '12 V girişli ideal boost dönüştürücüde D = 0,5. Çıkış gerilimi kaç volttur?',
          given: ['V_g = 12 V', 'D = 0,5'],
          solution: [
            'V_ç = V_g/(1 − D).',
            `V_ç = 12/0,5 = ${fmt(X.v50, 0)} V.`,
          ],
          answer: `${fmt(X.v50, 0)} V`,
          verify: [[X.v50, 24, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '5 V’tan 12 V üretmek için ideal boost dönüştürücünün görev oranı ne olmalıdır?',
          given: ['V_g = 5 V', 'V_ç = 12 V'],
          solution: [
            'D = 1 − V_g/V_ç.',
            `D = 1 − 5/12 ≈ ${fmt(X.d512, 3)} → %${fmt(X.d512 * 100, 1)}.`,
          ],
          answer: `D ≈ %${fmt(X.d512 * 100, 1)}`,
          verify: [[X.d512, 7 / 12, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Boost dönüştürücü 12 V girişten 24 V üretip 68 Ω’luk yükü besliyor. Kayıpsız varsayımla çıkış gücünü ve giriş akımını bul.',
          given: ['V_g = 12 V', 'V_ç = 24 V', 'R = 68 Ω'],
          solution: [
            `P_ç = 24²/68 ≈ ${fmt(X.P, 2)} W; I_ç = 24/68 ≈ ${fmt(24 / 68, 3)} A.`,
            `I_g = P/V_g ≈ ${fmt(X.Ig, 3)} A.`,
            'Denetim: I_g = I_ç/(1 − D) = 2·I_ç (D = 0,5).',
          ],
          answer: `P ≈ ${fmt(X.P, 2)} W, I_g ≈ ${fmt(X.Ig, 2)} A`,
          verify: [[X.Ig, (24 / 68) / 0.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Tek hücreli Li-iyon pilden (3,7 V) 5 V, 1 A USB çıkışı üreten ideal boost için görev oranını ve pilden çekilen akımı hesapla.',
          given: ['V_g = 3,7 V', 'V_ç = 5 V, I_ç = 1 A'],
          solution: [
            `D = 1 − 3,7/5 = ${fmt(X.li.D, 2)}.`,
            `I_g = I_ç/(1 − D) = 1/0,74 ≈ ${fmt(X.li.Ig, 3)} A.`,
            'Denetim: 3,7 V · 1,351 A ≈ 5 W. Gerçekte %90 verimle ≈ 1,5 A çekilir.',
          ],
          answer: `D = ${fmt(X.li.D, 2)}, I_g ≈ ${fmt(X.li.Ig, 2)} A`,
          verify: [[X.li.Ig * 3.7, 5, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Ders tezgâhındaki boost (V_g = 12 V, L = 47 mH, f = 500 Hz, C = 470 µF, R = 68 Ω) D = 0,4’te çalışıyor. V_ç, I_ç, ortalama bobin akımı, ΔI_L ve ΔV_ç’yi hesapla.',
          given: ['V_g = 12 V, D = 0,4', 'L = 47 mH, f = 500 Hz', 'C = 470 µF, R = 68 Ω'],
          solution: [
            `V_ç = 12/0,6 = ${fmt(X.Vo4, 1)} V; I_ç = ${fmt(X.Vo4, 0)}/68 ≈ ${fmt(X.Io4 * 1000, 0)} mA.`,
            `I_L = I_ç/(1 − D) ≈ ${fmt(X.IL4 * 1000, 0)} mA.`,
            `ΔI_L = V_g·D/(L·f) = 4,8/23,5 ≈ ${fmt(X.dI4 * 1000, 0)} mA.`,
            `ΔV_ç = I_ç·D/(f·C) ≈ ${fmt(X.dV4 * 1000, 0)} mV.`,
          ],
          answer: `V_ç = 20 V, I_ç ≈ ${fmt(X.Io4 * 1000, 0)} mA, I_L ≈ ${fmt(X.IL4 * 1000, 0)} mA, ΔI_L ≈ ${fmt(X.dI4 * 1000, 0)} mA, ΔV ≈ ${fmt(X.dV4 * 1000, 0)} mV`,
          verify: [[X.IL4 * 12, X.Vo4 * X.Io4, 0.001], [X.dV4, 0.5006, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Aynı boost’ta (V_g = 12 V, R = 68 Ω, r_L = 0,2 Ω) D = 0,8 için ideal ve bobin direnci hesaba katılmış çıkış gerilimini bul (diyot düşümü ihmal).',
          given: ['D = 0,8', 'r_L = 0,2 Ω', 'R = 68 Ω'],
          solution: [
            'İdeal: 12/0,2 = 60 V.',
            `Kayıplı oran: M = 5 / [1 + 0,2/(0,04·68)] = 5/${fmt(1 + 0.2 / (0.04 * 68), 4)} ≈ ${fmt(X.M8, 3)}.`,
            `V_ç ≈ 12·${fmt(X.M8, 3)} ≈ ${fmt(X.V8, 1)} V.`,
            'Denetim: (1 − D)V_ç = V_g − I_L·r_L, I_L = V_ç/(R(1 − D)) denklemini doğrudan çözmek aynı değeri verir. Bobin akımı ≈ 4,1 A’e çıktığı için 0,2 Ω bile ≈ 0,8 V ve %7 kayıp demek.',
          ],
          answer: `≈ ${fmt(X.V8, 1)} V (ideal 60 V)`,
          verify: [[X.V8, X.V8alt, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'r_L = 0,2 Ω, R = 68 Ω olan boost’un (diyot ihmal) ulaşabileceği en büyük gerilim oranı nedir ve hangi görev oranında elde edilir?',
          given: ['M(D) = (1 − D)/[(1 − D)² + r_L/R]'],
          hint: 'x = 1 − D değişkeniyle M = x/(x² + a); türevi sıfırla.',
          solution: [
            'a = r_L/R ≈ 0,00294. dM/dx = (a − x²)/(x² + a)² = 0 → x = √a.',
            `x = √a ≈ ${fmt(Math.sqrt(X.a), 4)} → D* = 1 − √a ≈ ${fmt(X.Dstar, 3)}.`,
            `M_max = √a/(2a) = 1/(2√a) ≈ ${fmt(X.Mmax, 2)} → V_ç,max ≈ ${fmt(12 * X.Mmax, 0)} V.`,
            'D bunun üstüne çıkarılırsa çıkış **düşer**: bobin akımı büyürken r_L kaybı artar. Sayısal tarama aynı tepeyi verir.',
          ],
          answer: `M_max ≈ ${fmt(X.Mmax, 2)} (D ≈ ${fmt(X.Dstar, 3)})`,
          verify: [[X.Mmax, X.MmaxScan, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Evirici buck-boost dönüştürücüde V_g = 12 V, D = 0,6. Çıkış gerilimi nedir? Aynı topoloji D = 0,3’te ne verir?',
          given: ['V_ç = −D/(1 − D)·V_g'],
          solution: [
            `D = 0,6: V_ç = −0,6/0,4·12 = ${fmt(X.bb, 0)} V (yükseltme, ters polarite).`,
            `D = 0,3: V_ç = −0,3/0,7·12 ≈ ${fmt(-12 * 0.3 / 0.7, 2)} V (düşürme).`,
            'D = 0,5 sınırdır: |V_ç| = V_g.',
          ],
          answer: `${fmt(X.bb, 0)} V; D = 0,3’te ≈ ${fmt(-12 * 0.3 / 0.7, 2)} V`,
          verify: [[X.bb, -18, 0.001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Sürekli iletimdeki ideal boost dönüştürücü için V_ç/V_g = 1/(1 − D) bağıntısını volt-saniye dengesiyle türet; güç korunumundan giriş akımını çıkar.',
          solution: [
            'Anahtar açık (DT): v_L = V_g. Anahtar kapalı ((1 − D)T): diyot iletir, v_L = V_g − V_ç.',
            'Volt-saniye dengesi: V_g·DT + (V_g − V_ç)(1 − D)T = 0.',
            'V_g·[D + 1 − D] = V_ç(1 − D) → V_ç = V_g/(1 − D).',
            'Kayıpsız: V_g·I_g = V_ç·I_ç → I_g = I_ç/(1 − D). Boost’ta giriş akımı bobin akımıdır (I_g = I_L).',
          ],
          answer: 'V_ç = V_g/(1 − D); I_g = I_ç/(1 − D)',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '5 V → 12 V, 0,5 A, f = 200 kHz boost tasarla: bobin dalgalanması ortalama bobin akımının %30’u, çıkış dalgalanması ≤ 50 mV olsun. D, L, C’yi hesapla, bileşen gerilim/akım sınırlarını belirt.',
          given: ['V_g = 5 V, V_ç = 12 V, I_ç = 0,5 A', 'f = 200 kHz', 'ΔI_L = 0,3·I_L, ΔV ≤ 50 mV'],
          solution: [
            `D = 1 − 5/12 ≈ ${fmt(X.des.D, 3)}; I_L = 0,5/(1 − D) = ${fmt(X.des.IL, 2)} A; ΔI = ${fmt(X.des.dI, 2)} A.`,
            `L ≥ V_g·D/(f·ΔI) = 5·${fmt(X.des.D, 3)}/(2·10⁵·${fmt(X.des.dI, 2)}) ≈ ${fmt(X.des.Lmin * 1e6, 1)} µH → **47 µH**.`,
            `C ≥ I_ç·D/(f·ΔV) = 0,5·${fmt(X.des.D, 3)}/(2·10⁵·0,05) ≈ ${fmt(X.des.Cmin * 1e6, 1)} µF → **33 µF** düşük ESR seramik/polimer.`,
            'Sınırlar: MOSFET ve diyot ≥ 12 V gerilim görür (≥ 20–30 V seç); bobin doyma akımı ≥ I_L + ΔI/2 ≈ 1,4 A (pay ile 2 A); diyot ortalama akımı I_ç = 0,5 A, tepe ≈ 1,4 A.',
            'Değerlendirme: oran ve akım hesabı, L/C formülleri, yukarı yuvarlama ve gerilme değerleri.',
          ],
          answer: `D ≈ ${fmt(X.des.D, 2)}, L ≈ 47 µH (≥ ${fmt(X.des.Lmin * 1e6, 0)} µH), C ≈ 33 µF`,
          verify: [[X.des.Lmin, 40.5e-6, 0.001], [X.des.Cmin, 29.17e-6, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Bir öğrenci boost dönüştürücüde çıkışı artırmak için D’yi %80’den %95’e çıkarıyor; çıkış artacağına **düşüyor** ve MOSFET ile bobin ısınıyor. Bu gözlemi yorumla.',
          solution: [
            'İdeal formül 12/0,05 = 240 V verse de, bobin akımı I_L = I_ç/(1 − D) çok büyür; r_L·I_L, diyot ve MOSFET düşümleri girişteki gerilimin büyük kısmını yer.',
            'Kayıplı oran M = (1 − D)/((1 − D)² + r_L/R) bir tepe yapar (yaklaşık D* = 1 − √(r_L/R)) ve sonra azalır: %95 bu tepenin ötesinde olabilir.',
            'Isınma: I²r kayıpları (1 − D)⁻² ile artar. Ayrıca diyotun iletim süresi (1 − D)T çok kısalır; çok kısa sürede büyük tepe akımları gerekir.',
            'Çözüm: daha yüksek oran için çok kademeli dönüştürücü, transformatörlü (flyback) topoloji ya da daha düşük dirençli bobin/MOSFET. Örnek tam cevap: “Oran parazitik dirençlerle tepe yapar, daha büyük D çıkışı düşürür ve kayıpları patlatır.”',
          ],
          answer: 'Parazitik dirençler oranı sınırlar; D* = 1 − √(r_L/R)’nin ötesinde çıkış düşer, I² kayıpları patlar.',
        },
      ],
    },

    // ======================================================== 19.5
    {
      id: 'l19-pid',
      intro: [
        { h: 'Açık ve kapalı çevrim' },
        { p: 'Açık çevrimde kontrolcü, çıkışı ölçmeden bir komut verir (ör. sabit PWM). Yük, besleme ya da sıcaklık değişirse çıkış kayar. **Kapalı çevrimde** çıkış y ölçülür, hedefle (r) karşılaştırılır ve hata **e = r − y** kontrolcüye girer; kontrolcü tesise u komutunu verir.' },
        { formula: 'u = K_p·e + K_i·∫e dt + K_d·de/dt', where: 'K_p: oransal kazanç (hızlı tepki), K_i: integral kazancı (kalıcı hatayı sıfırlar), K_d: türev kazancı (aşmayı sönümler, gürültüyü büyütür).' },
        { h: 'Tesisin modeli' },
        { p: 'Derste tesis, Arduino’nun PWM çıkışı (0–255) → 10 kΩ → [47 µF ‖ 10 kΩ] → A0 (0–1023) zinciridir. Birinci derece bir sistemdir: DC kazancı K = (5/255)·½·(1023/5) ≈ 2,01 ADC birimi/PWM birimi; zaman sabiti τ = (R/2)·C = 5 kΩ·47 µF ≈ 0,235 s.' },
        { formula: 'Yalnız P: y_ss = K_pK/(1 + K_pK)·r      e_ss = r/(1 + K_pK)', where: 'Oransal kontrolde u = K_p·e sıfırdan farklı olmak zorunda olduğundan e ≠ 0 kalır. İntegral terimi, e sıfır olana dek u’yu değiştirmeye devam eder; kalıcı durumda u’yu integral taşır ve e_ss = 0 olur.' },
        { h: 'Ayrık zaman ve kararlılık' },
        { p: 'Arduino döngüsü her dt = 20 ms’de bir örnekler. Ayrık modelde y[k+1] = a·y[k] + b·u[k], a = e^(−dt/τ), b = K(1 − a). Yalnız P ile kapalı çevrim kutbu a − bK_p’dir; |a − bK_p| < 1 için **K_p < (1 + a)/b ≈ 11,7**. Sürekli zaman modelinde sınırsız görünen kazanç, örnekleme yüzünden sınırlıdır.' },
        { table: { head: ['Terim', 'Yararı', 'Sakıncası'], rows: [['P', 'Hızlı tepki, hatayı küçültür', 'Kalıcı hata bırakır; büyük K_p salınım'], ['I', 'Kalıcı hatayı sıfırlar', 'Aşma, yavaşlık, **windup**'], ['D', 'Aşmayı sönümler, öngörü', 'Ölçüm gürültüsünü büyütür']] } },
        { box: 'mistake', text: 'Çıkış doyumdayken (u = 255 sınırında) integrali biriktirmeye devam etmek (**integral windup**). Hedefe ulaşıldığında şişmiş integral u’yu uzun süre sınırda tutar ve büyük aşma yapar. Çözüm: doyumdayken integrali durdurmak ya da sınırlamak (anti-windup).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Açık çevrim ve kapalı çevrim kontrolü tanımla. Derste RC tesisinin gerilimini sabit PWM ile (açık çevrim) tutmak yerine neden geri besleme kullanılır?',
          solution: [
            'Açık çevrim: u, çıkış ölçülmeden belirlenir (sabit PWM). Tesisin kazancı, beslemesi ya da yükü değişirse çıkış kayar; düzeltme yoktur.',
            'Kapalı çevrim: y ölçülür, e = r − y hesaplanır, u hataya göre ayarlanır. Bozucular ve parametre değişimleri otomatik düzeltilir.',
            'Örnek: 5 V beslemesi %5 düşerse açık çevrimde y de %5 düşer; PI kontrolde integral u’yu artırır ve y hedefe döner.',
          ],
          answer: 'Kapalı çevrim çıkışı ölçüp hatayı düzeltir; açık çevrim bozuculara karşı korumasızdır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Yalnız oransal kontrolle (K_p = 2) tesis kazancı K ≈ 2 alınırsa, hedef r = 400 ADC birimi iken kalıcı durumda y ve e ne olur?',
          given: ['K_p = 2', 'K ≈ 2', 'r = 400'],
          solution: [
            'Döngü kazancı K_pK = 4.',
            `y = 4/(1 + 4)·400 = ${fmt(P.y2, 0)}.`,
            `e = 400/(1 + 4) = ${fmt(P.e2, 0)}.`,
          ],
          answer: `y = ${fmt(P.y2, 0)}, e = ${fmt(P.e2, 0)}`,
          verify: [[P.y2, 400 - P.e2, 0.001], [P.y2, 320, 0.001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Tesisin DC kazancını hesapla: PWM 0–255 değeri 0–5 V’a, iki eşit 10 kΩ’luk bölücü gerilimi yarıya, ADC 0–5 V’u 0–1023’e çeviriyor. Zaman sabiti τ nedir (C = 47 µF)?',
          given: ['PWM: 255 ↔ 5 V', 'Bölücü ½ (10k/10k)', 'ADC: 5 V ↔ 1023', 'C = 47 µF'],
          solution: [
            `K = (5/255)·½·(1023/5) = 1023/510 ≈ ${fmt(PL.K, 3)} ADC birimi/PWM birimi.`,
            'Kondansatör, PWM kaynağının 10 kΩ’u ile toprağa giden 10 kΩ’un paralel eşdeğerini (Thevenin) görür: 5 kΩ.',
            `τ = 5 kΩ·47 µF = ${fmt(PL.tau, 3)} s.`,
          ],
          answer: `K ≈ ${fmt(PL.K, 2)}, τ ≈ ${fmt(PL.tau * 1000, 0)} ms`,
          verify: [[PL.K, 1023 / 510, 0.001], [PL.tau, 0.235, 0.001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'K = 1023/510 ≈ 2,006 olan tesiste K_p = 5 ile yalnız P kontrol kullanılıyor. Hedef 400 iken kalıcı durum hatası nedir?',
          given: ['K_p = 5', 'K ≈ 2,006', 'r = 400'],
          solution: [
            `K_pK ≈ ${fmt(5 * PL.K, 2)}.`,
            `e_ss = 400/(1 + ${fmt(5 * PL.K, 2)}) ≈ ${fmt(P.e5, 1)} ADC birimi.`,
            `Denetim: ayrık döngü (y[k+1] = a·y[k] + b·u[k]) 2000 adım benzetildiğinde hata ≈ ${fmt(P.simE5, 1)}.`,
          ],
          answer: `e_ss ≈ ${fmt(P.e5, 1)}`,
          verify: [[P.e5, P.simE5, 0.01]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Koddaki ayrık integral `integral = integral + e * 0.02;` ile her 20 ms’de güncelleniyor. Hata 0,5 s boyunca sabit e = 80 kalırsa integral kaç olur ve K_i = 5 ile integral teriminin katkısı ne olur? PWM sınırıyla karşılaştır.',
          given: ['dt = 20 ms', 'e = 80 (sabit), 0,5 s', 'K_i = 5', 'u sınırı 0–255'],
          solution: [
            `0,5 s’de döngü sayısı 0,5/0,02 = ${fmt(0.5 / 0.02, 0)}.`,
            `integral = 25 × 80 × 0,02 = ${fmt(P.int05, 0)} (= ∫e dt = 80 × 0,5).`,
            `K_i·integral = ${fmt(5 * P.int05, 0)} PWM birimi: tek başına 255 sınırına yaklaşıyor. Hata birkaç saniye sürerse integral terimi sınırı çok aşar (windup riski).`,
          ],
          answer: `integral = ${fmt(P.int05, 0)}; katkı ${fmt(5 * P.int05, 0)} PWM birimi`,
          verify: [[P.int05, 80 * 0.5, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Ayrık döngüde (dt = 20 ms, τ ≈ 0,235 s, K ≈ 2,006) yalnız P kontrol için kararlılık sınırı K_p,max = (1 + a)/b’yi hesapla (a = e^(−dt/τ), b = K(1 − a)).',
          given: ['dt = 20 ms', `τ ≈ ${fmt(PL.tau, 3)} s`, `K ≈ ${fmt(PL.K, 3)}`],
          solution: [
            `a = e^(−0,02/0,235) ≈ ${fmt(PL.a, 4)}.`,
            `b = ${fmt(PL.K, 3)}·(1 − ${fmt(PL.a, 4)}) ≈ ${fmt(PL.b, 4)}.`,
            `Kapalı çevrim kutbu a − bK_p; |a − bK_p| < 1 → K_p < (1 + a)/b ≈ ${fmt(PL.kpMax, 2)}.`,
            'Yorum: K_p = 20 seçilirse kutup −1’in dışına çıkar, çıkış hedef çevresinde salınır.',
          ],
          answer: `K_p,max ≈ ${fmt(PL.kpMax, 1)}`,
          verify: [[PL.kpMax, 11.72, 0.003]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'PI kontrolle (K_p = 2, K_i = 5) kalıcı durumda y = 400’e oturduğunda PWM komutu u kaçtır ve bu komutu hangi terim taşır? Koddaki integral değişkeni hangi değere yerleşir?',
          given: ['r = y = 400', 'K ≈ 2,006', 'K_i = 5', 'u = K_p·e + K_i·integral'],
          solution: [
            `Tesis: y = K·u → u = 400/${fmt(PL.K, 3)} ≈ ${fmt(P.uSS, 1)}.`,
            'Kalıcı durumda e = 0, dolayısıyla K_p·e = 0: komutu tümüyle integral terimi taşır.',
            `K_i·integral = ${fmt(P.uSS, 1)} → integral ≈ ${fmt(P.iSS, 2)} (birim: ADC birimi·s).`,
          ],
          answer: `u ≈ ${fmt(P.uSS, 0)}; integral ≈ ${fmt(P.iSS, 1)}`,
          verify: [[P.uSS, 510 * 400 / 1023, 0.001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Yalnız P kontrolle hedef 400’de kalıcı hatayı 4 ADC biriminin (%1) altına indirmek için gereken K_p’yi hesapla ve önceki kararlılık sınırıyla karşılaştır. Sonuç neden integral terimini zorunlu kılar?',
          given: ['e_ss ≤ 4', 'K ≈ 2,006', `K_p,max ≈ ${fmt(PL.kpMax, 1)}`],
          solution: [
            '400/(1 + K_pK) ≤ 4 → 1 + K_pK ≥ 100.',
            `K_p ≥ 99/${fmt(PL.K, 3)} ≈ ${fmt(P.kpNeed, 1)}.`,
            `Bu değer kararlılık sınırının (≈ ${fmt(PL.kpMax, 1)}) yaklaşık dört katı: kararlı bir P kontrolcüyle %1 hata elde edilemez.`,
            'İntegral terim, sonsuz DC kazancı sağlayarak kalıcı hatayı K_p’yi büyütmeden sıfırlar.',
          ],
          answer: `K_p ≥ ${fmt(P.kpNeed, 1)} gerekir; > ${fmt(PL.kpMax, 1)} (kararsız) → I terimi şart`,
          verify: [[P.kpNeed, 49.35, 0.002]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Kazancı K olan statik bir tesis ve oransal kontrolcü için e_ss = r/(1 + K_pK) bağıntısını türet. Sonra PI kontrolcüde kalıcı durumda e’nin sıfır olmak zorunda olduğunu göster.',
          solution: [
            'Kalıcı durumda y = K·u, u = K_p·e, e = r − y.',
            'y = KK_p(r − y) → y(1 + KK_p) = KK_p·r → e = r − y = r/(1 + K_pK). e = 0 için K_p → ∞ gerekir.',
            'PI: u = K_p·e + K_i·∫e dt. Kalıcı durumda bütün sinyaller sabittir; ∫e dt’nin sabit kalması için türevi olan e sıfır olmalıdır (e ≠ 0 ise integral sürekli büyür/küçülür ve u değişir — kalıcı durum değildir).',
            'Laplace dilinde: integralin DC kazancı sonsuzdur (1/s, s → 0); son değer teoremiyle basamak girişte e_ss = 0.',
          ],
          answer: 'e_ss = r/(1 + K_pK); PI’da kalıcı durum ancak e = 0 iken mümkündür.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'Birinci derece tesis (K ≈ 2, τ ≈ 0,235 s) için PI kazançlarını “kutup-sıfır sadeleştirme” yöntemiyle seç: PI sıfırı tesis kutbunu sadeleştirsin ve K_p = 2 olsun. K_i’yi ve beklenen kapalı çevrim zaman sabitini bul; ayrık uygulama ve doyma için önlemleri yaz.',
          given: ['C(s) = K_p + K_i/s = K_p(1 + s·K_p/K_i)/(s·K_p/K_i)', 'G(s) = K/(1 + sτ)'],
          solution: [
            `PI sıfırı s = −K_i/K_p; tesis kutbu s = −1/τ. Sadeleştirme: K_i/K_p = 1/τ → K_i = 2/0,235 ≈ ${fmt(P.ki, 1)}.`,
            'Açık çevrim: L(s) = K_pK/(sτ). Kapalı çevrim: 1/(1 + sτ/(K_pK)), birinci derece, aşmasız.',
            `Zaman sabiti τ_cl = τ/(K_pK) ≈ 0,235/${fmt(2 * PL.K, 2)} ≈ ${fmt(P.tcl * 1000, 0)} ms.`,
            'Ayrık uygulama: τ_cl, dt = 20 ms’nin yalnız ~3 katı; daha hızlı istemek örnekleme yüzünden aşma/salınım getirir. Anti-windup: u 0–255 sınırındayken integrali dondur. Türev terimi gerekmez.',
            'Değerlendirme: sadeleştirme koşulu, K_i değeri, τ_cl, örnekleme ve windup gerekçesi. (Dersteki K_i = 5 de çalışır; sıfır kutbu tam sadeleştirmediği için cevap yavaş bir kuyrukla yerleşir.)',
          ],
          answer: `K_p = 2, K_i ≈ ${fmt(P.ki, 1)}; τ_cl ≈ ${fmt(P.tcl * 1000, 0)} ms; anti-windup ile`,
          verify: [[P.ki, 8.51, 0.001]],
        },
        {
          kind: 'yorum', diff: 3,
          q: 'PI kontrolcü hedefe ilk kez giderken PWM birkaç saniye 255’te kalıyor (tesis yavaş). Hedefe ulaşıldıktan sonra y, 400’ü büyük ölçüde aşıp uzun süre geri gelmiyor. Seri monitör verisini yorumla ve kodda yapılacak değişikliği öner.',
          solution: [
            'u = 255’te doyumdayken e büyük ve pozitiftir; integral sürekli birikir. Tesis ise u’nun sınırlanmış hâlini gördüğünden integral fazlası hiçbir işe yaramaz: **integral windup**.',
            'y hedefe ulaştığında e = 0 olur ama şişmiş integral u’yu hâlâ yüksek tutar; integralin boşalması için e’nin uzun süre negatif kalması gerekir → büyük aşma ve yavaş toparlanma.',
            'Çözüm (koşullu tümleme): `if (u > 0 && u < 255) integral += e * 0.02;` ya da integrali K_i·integral ≤ 255 olacak biçimde sınırlamak; geri hesaplama (back-calculation) da kullanılabilir.',
            'Örnek tam cevap: “Doyumda integral şişti; doyumdayken tümlemeyi durduran anti-windup ekle.”',
          ],
          answer: 'İntegral windup; doyumdayken integrali durduran/sınırlayan anti-windup gerekir.',
        },
        {
          kind: 'kavram', diff: 2,
          q: 'P, I ve D terimlerinin kapalı çevrim cevaba etkilerini (yükselme süresi, aşma, kalıcı hata, gürültü) karşılaştır. Gürültülü bir ADC ölçümünde türev terimini kullanırken neye dikkat edilmelidir?',
          solution: [
            'P: K_p arttıkça yükselme hızlanır, kalıcı hata azalır ama sıfırlanmaz; fazla K_p aşma ve (ayrık sistemde) salınım üretir.',
            'I: kalıcı hatayı sıfırlar; aşmayı ve yerleşme süresini artırabilir; doyumda windup riski.',
            'D: hatanın değişim hızına tepki verir, aşmayı sönümler; kalıcı hataya etkisi yoktur.',
            'Gürültü: türev, yüksek frekanslı ölçüm gürültüsünü büyütür (ADC’nin 1 birimlik sıçraması bile dt = 20 ms’de 50 birim/s türev demektir). Türev, alçak geçiren filtreyle ya da hatanın değil ölçümün (y) türevi alınarak kullanılır.',
          ],
          answer: 'P hız/kalıcı hata azaltır; I kalıcı hatayı sıfırlar, aşma getirir; D aşmayı sönümler, gürültüyü büyütür — filtreli kullanılmalı.',
        },
      ],
    },
  ],
};
