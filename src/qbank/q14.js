// Soru Bankası — Seviye 14: Devre analizi (üniversite)
// Bütün sayılar kodla hesaplanır; verify değerleri mümkün olduğunca ikinci bir yoldan (başka yöntemle) bulunur.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const mA = (i, d = 2) => fmt(i * 1000, d);
const k = (r, d = 2) => fmt(r / 1000, d);

/** 2×2: [a b; c d]·[x y] = [e f] (Cramer) */
const solve2 = (a, b, c, d, e, f) => {
  const det = a * d - b * c;
  return [(e * d - b * f) / det, (a * f - e * c) / det];
};
/** n×n Gauss eliminasyonu (kısmi pivotlu) — Cramer’den bağımsız ikinci yol */
function gauss(A, b) {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j];
    }
  }
  const x = Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let j = r + 1; j < n; j++) s -= M[r][j] * x[j];
    x[r] = s / M[r][r];
  }
  return x;
}
const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);

// ================================================================ 14.1 düğüm
const N = { V1: 12, V2: 9, R1: 1000, R2: 2200, R3: 1000, R4: 4700, R5: 1000 };
const nodal = ({ V1, V2, R1, R2, R3, R4, R5 } = N) => solve2(1 / R1 + 1 / R2 + 1 / R3, -1 / R3, -1 / R3, 1 / R3 + 1 / R4 + 1 / R5, V1 / R1, V2 / R5);
const [VA, VB] = nodal();
const [VAg, VBg] = gauss([[1 / N.R1 + 1 / N.R2 + 1 / N.R3, -1 / N.R3], [-1 / N.R3, 1 / N.R3 + 1 / N.R4 + 1 / N.R5]], [N.V1 / N.R1, N.V2 / N.R5]);
const GAA = 1 / N.R1 + 1 / N.R2 + 1 / N.R3;
const GBB = 1 / N.R3 + 1 / N.R4 + 1 / N.R5;
const iR1 = (N.V1 - VA) / N.R1; // kaynaktan A’ya
const iR2 = VA / N.R2;
const iR3 = (VA - VB) / N.R3; // A → B
const iR5 = (N.V2 - VB) / N.R5; // 9 V’tan B’ye
const iR4 = VB / N.R4;
const pSrc = N.V1 * iR1 + N.V2 * iR5;
const pRes = iR1 ** 2 * N.R1 + iR2 ** 2 * N.R2 + iR3 ** 2 * N.R3 + iR4 ** 2 * N.R4 + iR5 ** 2 * N.R5;
// tasarım: V_A = 6 V için R2
const VA_T = 6;
const VB_T = (VA_T / N.R3 + N.V2 / N.R5) / (1 / N.R3 + 1 / N.R4 + 1 / N.R5);
const G2_T = (N.V1 / N.R1 + VB_T / N.R3) / VA_T - 1 / N.R1 - 1 / N.R3;
const R2_T = 1 / G2_T;
const [VA910] = nodal({ ...N, R2: 910 });
const [VA887] = nodal({ ...N, R2: 887 });
// akım kaynaklı tek düğüm
const VA_cs = (10 / 2000 + 0.003) / (1 / 2000 + 1 / 3000);
const VA_cs_sup = 10 * (3000 / 5000) + 0.003 * par(2000, 3000);
// süper düğüm: 12 V –2k– A, A –2k– toprak, A(+)–B 5 V, B –3k– toprak
const VA_sd = (12 / 2000 + 5 / 3000) / (1 / 2000 + 1 / 2000 + 1 / 3000);
const VB_sd = VA_sd - 5;
const iSrc_sd = VB_sd / 3000;
const iSrc_sd2 = (12 - VA_sd) / 2000 - VA_sd / 2000;
// VCCS’li devre: 5 V –1k– A, A–10k–toprak, A–2k–B, B–4k–toprak, B’den toprağa g·V_A (g = 0,1 mS)
const gV = 0.1e-3;
const [VAd, VBd] = solve2(1e-3 + 0.1e-3 + 0.5e-3, -0.5e-3, -0.5e-3 + gV, 0.5e-3 + 0.25e-3, 5e-3, 0);
const kclB = (VAd - VBd) / 2000 - VBd / 4000 - gV * VAd; // = 0 olmalı

// ================================================================ 14.2 göz
const M = { V1: 10, V2: 5, R1: 1000, R2: 470, R3: 2200 };
const mesh = (V2 = M.V2) => solve2(M.R1 + M.R3, -M.R3, -M.R3, M.R2 + M.R3, M.V1, -V2);
const [I1, I2] = mesh();
/** Bağımsız yol: tek düğüm (R3’ün üst ucu) gerilimi, Millman */
const vxMesh = (V2 = M.V2) => (M.V1 / M.R1 + V2 / M.R2) / (1 / M.R1 + 1 / M.R2 + 1 / M.R3);
const Vx = vxMesh();
const I1n = (M.V1 - Vx) / M.R1;
const I2n = (Vx - M.V2) / M.R2; // sağ kolda saat yönü: düğümden V2’ye
const DELTA = M.R1 * M.R2 + M.R1 * M.R3 + M.R2 * M.R3;
const [I1b, I2b] = mesh(8);
const I2b_n = (vxMesh(8) - 8) / M.R2;
const V2_4mA = (0.004 * DELTA - M.V1 * M.R2) / M.R1;
const [I1c, I2c] = mesh(V2_4mA);
const pV1 = M.V1 * I1;
const pV2 = M.V2 * I2; // V2 alır
const pR = I1 ** 2 * M.R1 + I2 ** 2 * M.R2 + (I1 - I2) ** 2 * M.R3;
// tek göz
const I_one = (12 - 4) / 4000;
// üç gözlü merdiven: 10 V, R1..R5 = 1k
const lad = gauss([[2000, -1000, 0], [-1000, 3000, -1000], [0, -1000, 2000]], [10, 0, 0]);
const Rin_lad = 1000 + par(1000, 1000 + par(1000, 1000));
// denklem sayısı
const B_ = 7;
const N_ = 5;

// ================================================================ 14.3 süperpozisyon
const S = { V1: 12, V2: 6, R1: 1000, R2: 2000, R3: 1000 };
const i3a = (S.V1 / (S.R1 + par(S.R2, S.R3))) * (S.R2 / (S.R2 + S.R3));
const i3b = (S.V2 / (S.R2 + par(S.R1, S.R3))) * (S.R1 / (S.R1 + S.R3));
/** Bağımsız yol: orta düğüm gerilimi (Millman) / R3 */
const i3node = (V1, V2) => (V1 / S.R1 + V2 / S.R2) / (1 / S.R1 + 1 / S.R2 + 1 / S.R3) / S.R3;
const P_true = (i3a + i3b) ** 2 * S.R3;
const P_wrong = (i3a ** 2 + i3b ** 2) * S.R3;
const k1 = (1 / S.R1) / (1 / S.R1 + 1 / S.R2 + 1 / S.R3) / S.R3; // A/V
const k2 = (1 / S.R2) / (1 / S.R1 + 1 / S.R2 + 1 / S.R3) / S.R3;
// gerilim + akım kaynağı
const Vsup1 = (12 * 6000) / 9000;
const Vsup2 = 0.001 * par(3000, 6000);
const Vsup_node = (12 / 3000 + 0.001) / (1 / 3000 + 1 / 6000);
// bağımlı kaynak (VCCS g = 0,5 mS B’ye akım basar)
const gS = 0.5e-3;
const Adep = [[1 / 2000 + 1 / 2000 + 1 / 1000, -1 / 1000], [-1 / 1000 - gS, 1 / 1000 + 1 / 1000]];
const solveDep = (rhs) => solve2(Adep[0][0], Adep[0][1], Adep[1][0], Adep[1][1], rhs[0], rhs[1]);
const [, VBdep1] = solveDep([10 / 2000, 0]);
const [, VBdep2] = solveDep([0.002, 0]);
const [, VBdepT] = gauss(Adep, [10 / 2000 + 0.002, 0]);
const [, VBwrong] = solve2(Adep[0][0], -1 / 1000, -1 / 1000, 2 / 1000, 10 / 2000 + 0.002, 0);
// pasif toplayıcı tasarımı
const VREF = 3.3;
const aT = (3.0 - 0.3) / 5;
const bT = 0.3 / VREF;
const R1s = 18000;
const R2s = 110000;
const R3s = 27000;
const Gs = 1 / R1s + 1 / R2s + 1 / R3s;
const aR = 1 / R1s / Gs;
const bR = 1 / R2s / Gs;
const out0 = bR * VREF;
const out5 = aR * 5 + bR * VREF;
const Rout = 1 / Gs;
const Isens = (5 - out5) / R1s;
// gerçek çıkış (düğüm denklemiyle, ikinci yol)
const outNode = (vs) => (vs / R1s + VREF / R2s) / (1 / R1s + 1 / R2s + 1 / R3s);

// ================================================================ 14.4 Thevenin
const TH = { V: 12, R1: 4700, R2: 10000, R3: 2200 };
const VTH = (TH.V * TH.R2) / (TH.R1 + TH.R2);
const RTH = TH.R3 + par(TH.R1, TH.R2);
const ISC = (TH.V / (TH.R1 + par(TH.R2, TH.R3))) * (TH.R2 / (TH.R2 + TH.R3));
const VL10 = (VTH * 10000) / (RTH + 10000);
const vxFull = (RL) => (TH.V / TH.R1) / (1 / TH.R1 + 1 / TH.R2 + 1 / (TH.R3 + RL));
const VL10full = (vxFull(10000) * 10000) / (TH.R3 + 10000);
const IN = VTH / RTH;
const VL47N = IN * par(RTH, 4700);
const VL47 = (VTH * 4700) / (RTH + 4700);
// yük yöntemi
const Rbat = 10 * (4.5 / 4.2 - 1);
const Rbat2 = (4.5 - 4.2) / (4.2 / 10);
// köprü: sol 2k/2k, sağ 1k/3k, 12 V, Rg = 1k
const Va_b = (12 * 2000) / 4000;
const Vb_b = (12 * 3000) / 4000;
const Vth_b = Va_b - Vb_b;
const Rth_b = par(2000, 2000) + par(1000, 3000);
const Ig = Vth_b / (Rth_b + 1000);
// iki düğüm (a, b), tepe 12 V, alt toprak
const [Va_n, Vb_n] = gauss([[1 / 2000 + 1 / 2000 + 1 / 1000, -1 / 1000], [-1 / 1000, 1 / 1000 + 1 / 3000 + 1 / 1000]], [12 / 2000, 12 / 1000]);
const Ig_n = (Va_n - Vb_n) / 1000;
// iki yük yöntemi (14.4 ağı, 1 kΩ ve 10 kΩ)
const Va2 = (VTH * 1000) / (RTH + 1000);
const Vb2 = (VTH * 10000) / (RTH + 10000);
const Rth2 = (Vb2 - Va2) / (Va2 / 1000 - Vb2 / 10000);
const Vth2 = Va2 * (1 + Rth2 / 1000);
// ölçüm yüklemesi
const err = (Rth, Rm) => Rth / (Rth + Rm);
// CCCS’li ağ: Vs = 10 V, R1 = 2k, β = 1, R2 = 4k
const beta = 1;
const Voc_c = ((1 + beta) * 4000 * 10) / (2000 + (1 + beta) * 4000);
const Isc_c = ((1 + beta) * 10) / 2000;
const Rth_c = Voc_c / Isc_c;
const Rth_test = 1 / (1 / 4000 + (1 + beta) / 2000);
const VL_c = (Voc_c * 2000) / (Rth_c + 2000);
// tasarım: 5 V → 2,5 V referans, eşit dirençler
const R_ref = 680;
const Rth_ref = R_ref / 2;
const VL_ref = (2.5 * 10000) / (Rth_ref + 10000);
const VL_ref_full = 5 * par(R_ref, 10000) / (R_ref + par(R_ref, 10000));
const I_div = 5 / (2 * R_ref);
const R_maxRef = 2 * ((2.5 * 10000) / 2.4 - 10000);
// hatalı R_th
const RTH_wrong = par(TH.R1, TH.R2);

// ================================================================ 14.5 maksimum güç
const PL = (V, Rth, RL) => (V * V * RL) / (Rth + RL) ** 2;
const P220 = PL(10, 1000, 220);
const P220_vi = ((10 * 220) / 1220) * (10 / 1220);
const PMAX = 10 ** 2 / (4 * 1000);
const P10k = PL(10, 1000, 10000);
const eta10k = 10000 / 11000;
const ratio = (kk) => (4 * kk) / (1 + kk) ** 2;
// 2 V, 50 Ω, 100 Ω
const P_ex = PL(2, 50, 100);
const Pmax_ex = 4 / 200;
// %90 bandı
const disc = Math.sqrt(2.2 ** 2 - 4 * 0.9 * 0.9);
const kLo = (2.2 - disc) / 1.8;
const kHi = (2.2 + disc) / 1.8;
// 14.4 ağından en büyük güç
const PMAX_TH = VTH ** 2 / (4 * RTH);
const vxM = vxFull(RTH);
const IL_M = vxM / (TH.R3 + RTH);
const P_full = IL_M ** 2 * RTH;
const Isrc_M = (TH.V - vxM) / TH.R1;
const share = P_full / (TH.V * Isrc_M);
// tasarım: R_th = 600 Ω, P ≥ %75 P_max ve η ≥ %70
const RTHd = 600;
const kEtaMin = 0.7 / 0.3;
const kPmax = 3;
const RLd = 1500;
const kd = RLd / RTHd;
const etad = kd / (1 + kd);
const Pd = ratio(kd);
// AC
const Zr = 50;
const Zx = 30;
const Vrms = 2;
const Pac = Vrms ** 2 / (4 * Zr);
const RLabs = Math.hypot(Zr, Zx);
const Pres = (Vrms ** 2 * RLabs) / ((Zr + RLabs) ** 2 + Zx ** 2);
/** Sayısal tarama: yalnız dirençli yükte en büyük güç (ikinci yol) */
let bestR = 0;
let bestP = 0;
for (let r = 1; r <= 200; r += 0.001) {
  const p = (Vrms ** 2 * r) / ((Zr + r) ** 2 + Zx ** 2);
  if (p > bestP) {
    bestP = p;
    bestR = r;
  }
}

// ================================================================ şekiller
const vlFig = plot({
  series: [{ fn: (i) => VTH - RTH * (i / 1000), label: `V = ${fmt(VTH, 2)} − ${k(RTH)} kΩ · I` }],
  x0: 0,
  x1: 1.6,
  y0: 0,
  y1: 9,
  xlabel: 'I (mA)',
  ylabel: 'V_ab (V)',
  marks: [{ x: 0, y: VTH, label: 'V_oc' }, { x: ISC * 1000, y: 0, label: 'I_sc' }],
});
const pFig = plot({
  series: [
    { fn: (r) => PL(10, 1000, r) * 1000, label: 'P_L (mW)' },
    { fn: (r) => (r / (1000 + r)) * 25, label: 'η × 25 mW', dash: true },
  ],
  x0: 0,
  x1: 5000,
  y0: 0,
  y1: 27,
  xlabel: 'R_L (Ω)',
  ylabel: 'mW',
  vlines: [{ x: 1000, label: 'R_L = R_th' }],
  marks: [{ x: 1000, y: 25, label: '25 mW' }],
});

// ================================================================ içerik
export default {
  level: 14,
  lessons: [
    // ============================================================ 14.1
    {
      id: 'l14-dugum',
      intro: [
        { h: 'Yöntemin fikri' },
        { p: '**Düğüm**, iki ya da daha çok elemanın birleştiği elektriksel noktadır; aralarında yalnız tel olan noktalar aynı düğümdür. n düğümlü devrede bir düğüm **referans (toprak, 0 V)** seçilir; kalan **n − 1** düğüm gerilimi bilinmeyendir. Her bilinmeyen düğüm için **KAY** yazılır ve dal akımları Ohm yasasıyla düğüm gerilimleri cinsinden ifade edilir: sonuç doğrusal bir denklem sistemidir. Referansa da KAY yazmak yeni bilgi vermez; n denklemin toplamı özdeş olarak 0 = 0’dır.' },
        { steps: ['Referansı seç, bilinmeyen düğümleri adlandır (V_A, V_B …).', 'Her dirençteki akımı “bu düğüm eksi komşu, bölü R” diye düğümden **dışarı** yaz.', 'Bir düğümden çıkan akımları topla, sıfıra eşitle; giren akım kaynaklarını sağa geçir.', 'Katsayıları düzenle: G·v = i; Cramer, Gauss ya da matris tersiyle çöz.'] },
        { formula: 'A:  (V_A − V1)/R1 + V_A/R2 + (V_A − V_B)/R3 = 0\nB:  (V_B − V2)/R5 + V_B/R4 + (V_B − V_A)/R3 = 0', where: 'Ders devresi: V1 = 12 V, V2 = 9 V, R1 = R3 = R5 = 1 kΩ, R2 = 2,2 kΩ, R4 = 4,7 kΩ.' },
        { h: 'Matris biçimi G · v = i' },
        { table: { head: ['Düğüm', 'V_A', 'V_B', '= i'], rows: [['A', 'G1 + G2 + G3', '−G3', 'V1·G1'], ['B', '−G3', 'G3 + G4 + G5', 'V2·G5']] } },
        { p: `Köşegen: düğüme dokunan **tüm iletkenliklerin toplamı**; köşegen dışı: iki düğüm arasındaki iletkenliğin **eksisi**; sağ taraf: kaynakların düğüme “ittiği” akımlar. Ders devresinde G_AA ≈ ${fmt(GAA * 1000, 3)} mS, G_BB ≈ ${fmt(GBB * 1000, 3)} mS ve çözüm **V_A ≈ ${fmt(VA)} V**, **V_B ≈ ${fmt(VB)} V**. Bağımlı kaynak yokken G simetriktir (G_ij = G_ji): her direnç matrise dört kez “damgalanır”.` },
        { h: 'Süper düğüm ve MNA' },
        { p: 'İki bilinmeyen düğüm arasında **gerilim kaynağı** varsa kaynağın akımı bilinmez: iki düğüm tek bir **süper düğüm** sayılır, KAY’ları toplanır ve ek denklem olarak V_x − V_y = V_kaynak yazılır. Kaynağın bir ucu topraktaysa öbür ucun gerilimi doğrudan bilinir. SPICE gibi simülatörler **değiştirilmiş düğüm analizi (MNA)** kullanır: her gerilim kaynağının akımı ek bilinmeyen olur, sistem boyutu (n − 1 + m) olur.' },
        { p: 'Bağımlı kaynak (ör. VCCS, i = g·v_x) G’ye **simetrik olmayan** bir terim ekler: denetleyen gerilimin sütununa yazılır. Referansa hiçbir iletken yolla bağlı olmayan (yüzen) bir düğüm G’yi tekil yapar.' },
        { box: 'mistake', text: 'Köşegene direnç toplamı (R1 + R2 + R3) yazmak: paralel yollar **iletkenlikle** toplanır. Birim denetimi yap: matris elemanları siemens, sağ taraf amper. Aynı denklem içinde akım yönünü karıştırmak da sık hatadır; kural hep “bu düğüm eksi komşu”dur.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Düğüm gerilimleri yönteminde neden n düğüm için yalnız n − 1 denklem yazılır? Referans düğüm seçimi sonucu (dal akımlarını) değiştirir mi?',
          solution: ['Her dal akımı bir düğümden çıkan, öbüründen giren olarak iki KAY denkleminde zıt işaretle görünür. n denklemin hepsi toplanırsa her terim sadeleşir: 0 = 0. Yani denklemlerden biri ötekilerin bileşimidir.', 'Bu fazlalığı atmak için bir düğüm referans (0 V) seçilir; kalan n − 1 bağımsız denklem n − 1 bilinmeyeni tam belirler.', 'Referans seçimi yalnız gerilimlerin sıfır noktasını kaydırır: bütün düğüm gerilimlerine aynı sabit eklenir. Dal akımları gerilim **farklarına** bağlı olduğu için değişmez.', 'Pratik öneri: en çok elemana bağlı düğümü ya da kaynakların ortak ucunu referans seç; denklemler sadeleşir.'],
          answer: 'Bir KAY denklemi her zaman ötekilerin toplamıdır; referans seçimi yalnız gerilim sıfırını kaydırır, dal akımlarını değiştirmez.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Ders devresinde (R1 = 1 kΩ, R2 = 2,2 kΩ, R3 = 1 kΩ, R4 = 4,7 kΩ, R5 = 1 kΩ) A ve B düğümlerinin köşegen iletkenlikleri G_AA ve G_BB kaç mS’dir? Köşegen dışı terim nedir?',
          given: ['A’ya dokunan: R1, R2, R3', 'B’ye dokunan: R3, R4, R5'],
          solution: [`G_AA = 1/1k + 1/2,2k + 1/1k = 1 + ${fmt(1 / 2.2, 4)} + 1 ≈ ${fmt(GAA * 1000, 4)} mS.`, `G_BB = 1/1k + 1/4,7k + 1/1k = 1 + ${fmt(1 / 4.7, 4)} + 1 ≈ ${fmt(GBB * 1000, 4)} mS.`, 'Köşegen dışı: G_AB = G_BA = −1/R3 = −1 mS (A ile B arasındaki tek eleman R3).'],
          answer: `G_AA ≈ ${fmt(GAA * 1000, 3)} mS, G_BB ≈ ${fmt(GBB * 1000, 3)} mS, G_AB = −1 mS`,
          verify: [[GAA * 1000, 2.4545, 0.001], [GBB * 1000, 2.2128, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Ders devresinin düğüm denklemlerini (V1 = 12 V, V2 = 9 V) matris biçiminde yaz ve Cramer kuralıyla V_A ve V_B’yi bul.',
          given: ['V1 = 12 V (R1 üzerinden A’ya)', 'V2 = 9 V (R5 üzerinden B’ye)', 'R1 = R3 = R5 = 1 kΩ, R2 = 2,2 kΩ, R4 = 4,7 kΩ'],
          solution: [`Matris (mS): [${fmt(GAA * 1000, 4)}  −1 ; −1  ${fmt(GBB * 1000, 4)}], sağ taraf (mA): [12 ; 9].`, `det = ${fmt(GAA * 1000, 4)} × ${fmt(GBB * 1000, 4)} − 1 ≈ ${fmt(GAA * GBB * 1e6 - 1, 4)} mS².`, `V_A = (12 × ${fmt(GBB * 1000, 4)} + 9) / det ≈ ${fmt(VA, 3)} V.`, `V_B = (${fmt(GAA * 1000, 4)} × 9 + 12) / det ≈ ${fmt(VB, 3)} V.`, 'Simülatördeki voltmetreler aynı değerleri gösterir (iç dirençleri 10 MΩ: etkisi ihmal edilebilir).'],
          answer: `V_A ≈ ${fmt(VA)} V, V_B ≈ ${fmt(VB)} V`,
          verify: [[VA, VAg, 0.0001], [VB, VBg, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Bulduğun düğüm gerilimleriyle beş dalın akımını hesapla; R3’teki akımın yönünü belirt ve A düğümünde KAY’ın sağlandığını göster.',
          given: [`V_A ≈ ${fmt(VA, 3)} V`, `V_B ≈ ${fmt(VB, 3)} V`],
          solution: [`R1 (12 V → A): (12 − V_A)/1k ≈ ${mA(iR1, 3)} mA.`, `R2 (A → toprak): V_A/2,2k ≈ ${mA(iR2, 3)} mA.`, `R3 (A → B): (V_A − V_B)/1k ≈ ${mA(iR3, 3)} mA; pozitif, yani A’dan B’ye akar (V_A > V_B).`, `R5 (9 V → B): (9 − V_B)/1k ≈ ${mA(iR5, 3)} mA; R4 (B → toprak): V_B/4,7k ≈ ${mA(iR4, 3)} mA.`, `KAY (A): giren ${mA(iR1, 3)} = çıkan ${mA(iR2, 3)} + ${mA(iR3, 3)} ✓. KAY (B): ${mA(iR5, 3)} + ${mA(iR3, 3)} = ${mA(iR4, 3)} ✓.`],
          answer: `I_R3 ≈ ${mA(iR3, 3)} mA (A → B); diğer dallar: ${mA(iR1)} / ${mA(iR2)} / ${mA(iR5)} / ${mA(iR4)} mA`,
          verify: [[iR1, iR2 + iR3, 0.0001], [iR5 + iR3, iR4, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Ders devresinde iki kaynağın verdiği toplam gücü ve beş direncin harcadığı toplam gücü hesapla. Güç dengesi sağlanıyor mu?',
          solution: [`12 V kaynağı: 12 × ${mA(iR1, 3)} mA ≈ ${fmt(N.V1 * iR1 * 1000, 2)} mW.`, `9 V kaynağı: 9 × ${mA(iR5, 3)} mA ≈ ${fmt(N.V2 * iR5 * 1000, 2)} mW.`, `Toplam verilen ≈ ${fmt(pSrc * 1000, 2)} mW.`, `Dirençler: Σ I²R ≈ ${fmt(pRes * 1000, 2)} mW.`, 'İkisi eşit: Tellegen teoremi (Σ p = 0). Güç dengesi, analiz hatalarını yakalamanın en güvenilir denetimidir.'],
          answer: `Verilen ≈ harcanan ≈ ${fmt(pSrc * 1000, 2)} mW`,
          verify: [[pSrc, pRes, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: '10 V kaynak R1 = 2 kΩ üzerinden A düğümünü besliyor; A’dan toprağa R2 = 3 kΩ var ve A’ya 3 mA’lik bir akım kaynağı akım basıyor. Düğüm yöntemiyle V_A’yı bul.',
          given: ['V_s = 10 V', 'R1 = 2 kΩ, R2 = 3 kΩ', 'I_s = 3 mA (A’ya giren)'],
          solution: ['KAY (çıkan = 0): (V_A − 10)/2k + V_A/3k − 3 mA = 0.', 'V_A·(0,5 + 0,3333) mS = 5 mA + 3 mA = 8 mA.', `V_A = 8 / 0,8333 ≈ ${fmt(VA_cs, 2)} V.`, 'Akım kaynağı sağ tarafa doğrudan +I olarak girer.'],
          answer: `V_A = ${fmt(VA_cs, 2)} V`,
          verify: [[VA_cs, VA_cs_sup, 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Göster ki: yalnız dirençlerden ve referansa bağlı gerilim/akım kaynaklarından oluşan bir devrede düğüm iletkenlik matrisinin köşegeni “düğüme dokunan iletkenliklerin toplamı”, köşegen dışı terimi “iki düğüm arasındaki iletkenliğin eksisi”dir ve G simetriktir.',
          hint: 'Tek bir i–j direncinin i ve j düğüm denklemlerine katkısını yaz.',
          solution: ['i ile j düğümleri arasında G = 1/R iletkenliği olsun. i düğümünden bu dirence çıkan akım G·(V_i − V_j) = G·V_i − G·V_j.', 'Bu terim i satırına yazılır: V_i katsayısına +G (köşegen G_ii += G), V_j katsayısına −G (G_ij −= G).', 'Aynı direnç j düğümünde G·(V_j − V_i) akımı verir: G_jj += G, G_ji −= G.', 'Bir düğümden toprağa bağlı direnç (ya da kaynağa seri direnç) yalnız G_ii += G katkısı yapar; kaynak V ise sağ tarafa V·G gelir.', 'Bütün dirençlerin katkıları toplanınca G_ii = Σ (i’ye dokunan iletkenlikler), G_ij = −(i–j arasındaki iletkenliklerin toplamı) çıkar. Her direnç G_ij ve G_ji’ye aynı −G’yi yazdığından G_ij = G_ji: matris simetriktir.', 'Not: bağımlı kaynak (VCCS) denetleyen gerilimin sütununa tek taraflı terim ekler; o zaman simetri bozulur.'],
          answer: 'Her direnç “damgası” G_ii, G_jj’ye +G; G_ij, G_ji’ye −G yazar ⇒ köşegen toplam iletkenlik, köşegen dışı eksi karşılıklı iletkenlik, G simetrik.',
        },
        {
          kind: 'tasarim', diff: 2,
          q: 'Ders devresinde R1 ve R3’e dokunmadan yalnız R2’yi değiştirerek V_A’yı 6,0 V ± 0,2 V yapmak istiyorsun. Gereken R2’yi düğüm denklemlerinden çöz, E24 serisinden bir değer seç ve seçtiğin değerle V_A’yı doğrula.',
          given: ['Hedef V_A = 6,0 V ± 0,2 V', 'E24: … 820, 910, 1000 … Ω', 'Diğer değerler ders devresindeki gibi'],
          hint: 'Önce B denkleminden V_B’yi V_A = 6 V için bul; sonra A denklemini G2 için çöz.',
          solution: [`B denklemi: V_B = (V_A·G3 + 9·G5)/(G3 + G4 + G5) = (6 + 9)/${fmt(GBB * 1000, 4)} ≈ ${fmt(VB_T, 3)} V.`, `A denklemi: G2 = (12·G1 + V_B·G3)/V_A − G1 − G3 = (12 + ${fmt(VB_T, 3)})/6 − 2 ≈ ${fmt(G2_T * 1000, 4)} mS ⇒ R2 ≈ ${fmt(R2_T, 0)} Ω.`, `E24’te en yakın değer 910 Ω: yeniden çözünce V_A ≈ ${fmt(VA910, 3)} V (tolerans içinde). E96’dan 887 Ω seçilirse V_A ≈ ${fmt(VA887, 3)} V.`, `Gerekçe: V_A’yı düşürmek için A’nın toprağa iletkenliği artırılır (R2 küçültülür). Yalnız R2’nin ±%5 toleransı V_A’yı ≈ ${fmt(nodal({ ...N, R2: 910 * 0.95 })[0], 2)}–${fmt(nodal({ ...N, R2: 910 * 1.05 })[0], 2)} V aralığında oynatır; diğer dirençlerin toleransı da hesaba katılınca sınıra yaklaşılabilir, daha sıkı sonuç için %1’lik 887 Ω seçilir.`],
          answer: `R2 ≈ ${fmt(R2_T, 0)} Ω gerekir; 910 Ω (E24) ile V_A ≈ ${fmt(VA910, 2)} V`,
          verify: [[nodal({ ...N, R2: R2_T })[0], 6, 0.0001], [VA910, 6.07, 0.005]],
        },
        {
          kind: 'devre', diff: 3,
          q: '12 V kaynak R1 = 2 kΩ ile A düğümüne bağlı; A’dan toprağa R2 = 2 kΩ var. A ile B arasında + ucu A’da olan 5 V’luk bir kaynak, B’den toprağa R3 = 3 kΩ var. Süper düğüm yöntemiyle V_A, V_B’yi ve 5 V kaynağından geçen akımı bul. Kaynak güç mü veriyor, alıyor mu?',
          given: ['12 V, R1 = 2 kΩ', 'R2 = 2 kΩ (A–toprak)', '5 V (A+, B−)', 'R3 = 3 kΩ (B–toprak)'],
          solution: ['A ve B’yi süper düğüm yap; dışarı çıkan akımlar: (V_A − 12)/2k + V_A/2k + V_B/3k = 0.', 'Kısıt: V_A − V_B = 5 ⇒ V_B = V_A − 5.', `Yerine koy: V_A·(0,5 + 0,5 + 0,3333) mS = 6 mA + 5/3k ⇒ V_A ≈ ${fmt(VA_sd, 3)} V, V_B ≈ ${fmt(VB_sd, 3)} V.`, `Kaynaktan geçen akım, B’den R3 ile toprağa gidenle aynıdır: ${fmt(VB_sd, 3)}/3k ≈ ${mA(iSrc_sd, 3)} mA (A’dan B’ye, kaynağın + ucundan girer).`, `Akım + uçtan girdiği için kaynak güç **alır**: P = 5 × ${mA(iSrc_sd, 3)} mA ≈ ${fmt(5 * iSrc_sd * 1000, 2)} mW. Sağlama (A’da KAY): (12 − V_A)/2k − V_A/2k ≈ ${mA(iSrc_sd2, 3)} mA ✓.`],
          answer: `V_A ≈ ${fmt(VA_sd)} V, V_B ≈ ${fmt(VB_sd)} V, I ≈ ${mA(iSrc_sd, 3)} mA; kaynak ≈ ${fmt(5 * iSrc_sd * 1000, 2)} mW alır`,
          verify: [[iSrc_sd, iSrc_sd2, 0.0001], [VA_sd, 5.75, 0.0001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `Laboratuvarda aynı devreyi %5 toleranslı dirençlerle kurdun ve V_A’yı 7,85 V ölçtün; hesap ${fmt(VA, 2)} V diyordu. Fark kabul edilebilir mi? Hangi kaynaklardan gelebilir, nasıl ayırt edersin?`,
          solution: [`Bağıl fark: (${fmt(VA, 2)} − 7,85)/${fmt(VA, 2)} ≈ %${fmt(((VA - 7.85) / VA) * 100, 1)}.`, 'Olası nedenler: (1) direnç toleransları: %5’lik dirençlerle düğüm gerilimi birkaç yüz mV kayabilir; (2) kaynakların gerçek değeri (12 V ve 9 V ayarı ±%1–2 sapabilir); (3) voltmetrenin yüklemesi: 10 MΩ’luk alet kΩ’luk düğümde binde birin altında etki yapar, bu yüzden ihmal edilebilir.', 'Ayırt etme: kaynak gerilimlerini aynı aletle ölç; devreden çıkarıp dirençleri tek tek ölç; ölçülen değerlerle denklemleri yeniden çöz. Sonuç 7,85 V’a yaklaşıyorsa fark toleranstandır.', 'Örnek tam cevap: “%2’lik fark %5 toleranslı dirençler için beklenen aralıktadır; ölçü aletinin etkisi ihmal edilebilir. Doğrulamak için gerçek değerlerle yeniden hesaplarım.”'],
          answer: `≈ %${fmt(((VA - 7.85) / VA) * 100, 1)} fark: büyük ölçüde direnç/kaynak toleransı; ölçülen değerlerle yeniden hesaplayarak doğrulanır.`,
        },
        {
          kind: 'kavram', diff: 3,
          q: 'Bir düğüme yalnız ideal bir akım kaynağı ve bir kondansatör bağlı. DC çalışma noktası hesabında düğüm matrisi neden tekil olur? SPICE bu durumda ne yapar, pratik çözüm nedir?',
          solution: ['DC’de kondansatör açık devredir; düğümün referansa (ya da başka bir düğüme) hiçbir iletken yolu kalmaz.', 'Bu düğümün G satırındaki bütün elemanlar sıfırdır (köşegen dahil): satır bağımsız değil, det G = 0, matris tekil.', 'Fiziksel anlamı: akım kaynağının akımının gidecek yeri yoktur; ideal kaynak sonsuz gerilim üretmeye çalışır, çözüm tanımsızdır.', 'SPICE “singular matrix” ya da “floating node” hatası verir. Pratik çözüm: düğümü çok büyük bir dirençle (ör. 1 GΩ) toprağa bağlamak; bu, gerçek devredeki sızıntı yolunu da temsil eder.'],
          answer: 'DC’de düğümün iletken yolu yoktur, G’nin satırı sıfırlanır (det = 0); çok büyük bir dirençle toprağa bağlanır.',
        },
        {
          kind: 'devre', diff: 3,
          q: '5 V kaynak R1 = 1 kΩ ile A’ya bağlı; A’dan toprağa R2 = 10 kΩ, A–B arasında R3 = 2 kΩ, B’den toprağa R4 = 4 kΩ var. B düğümünden toprağa, değeri g·V_A olan bir VCCS akım çekiyor (g = 0,1 mS). V_A ve V_B’yi bul; matrisin neden simetrik olmadığını göster ve B’de KAY’ı doğrula.',
          given: ['G1 = 1 mS, G2 = 0,1 mS, G3 = 0,5 mS, G4 = 0,25 mS', 'g = 0,1 mS (B’den toprağa)'],
          solution: ['A satırı: (G1 + G2 + G3)·V_A − G3·V_B = G1·5 → 1,6·V_A − 0,5·V_B = 5 (mA).', 'B satırı: (V_B − V_A)·G3 + V_B·G4 + g·V_A = 0 → (−0,5 + 0,1)·V_A + 0,75·V_B = 0. VCCS terimi V_A sütununa yazıldı: G_AB = −0,5, G_BA = −0,4 → simetri bozuldu.', `det = 1,6 × 0,75 − (−0,5)(−0,4) = 1,0 mS². V_A = 5 × 0,75 / 1,0 = ${fmt(VAd, 3)} V, V_B = 0,4 × 5 / 1,0 = ${fmt(VBd, 3)} V.`, `KAY (B): R3’ten gelen (V_A − V_B)/2k = ${mA((VAd - VBd) / 2000, 3)} mA = R4’e giden ${mA(VBd / 4000, 3)} mA + VCCS ${mA(gV * VAd, 3)} mA ✓.`],
          answer: `V_A = ${fmt(VAd, 2)} V, V_B = ${fmt(VBd, 2)} V`,
          verify: [[(VAd - VBd) / 2000, VBd / 4000 + gV * VAd, 0.0001], [VAd, 3.75, 0.0001], [kclB + 1, 1, 0.0001]],
        },
      ],
    },

    // ============================================================ 14.2
    {
      id: 'l14-cevre',
      intro: [
        { h: 'Göz akımı' },
        { p: '**Düzlemsel** (kesişen tel olmadan çizilebilen) bir devrede her “pencere” bir **göz**dür. Her göze saat yönünde dolaşan hayali bir **göz akımı** atanır. Dış kollarda tek göz akımı akar; **ortak kolda gerçek akım iki göz akımının farkıdır**. Göz akımları girdikleri her düğümden aynen çıktığı için KAY kendiliğinden sağlanır; yalnız **KGY** yazılır.' },
        { steps: ['Her göze saat yönünde bir göz akımı ata.', 'Gözü dolaş: her dirençte düşüm R × (bu yönde net akım); ortak dirençte net akım “bu göz eksi komşu”.', 'Kaynaklar: − uçtan + uca geçiyorsan sağ tarafa +V, + uçtan − uca geçiyorsan −V.', 'R·i = v sistemini çöz. Negatif sonuç gerçek yönün ters olduğunu söyler.'] },
        { formula: 'Göz 1:  (R1 + R3)·I₁ − R3·I₂ = V1\nGöz 2:  −R3·I₁ + (R2 + R3)·I₂ = −V2', where: `Ders devresi: V1 = 10 V, V2 = 5 V, R1 = 1 kΩ, R2 = 470 Ω, R3 = 2,2 kΩ (ortak). Çözüm I₁ ≈ ${mA(I1)} mA, I₂ ≈ ${mA(I2)} mA, ortak kol I₁ − I₂ ≈ ${mA(I1 - I2)} mA.` },
        { h: 'Kaç denklem?' },
        { p: 'b dallı, n düğümlü bağlı bir devrede bir **ağaç** (bütün düğümlere dokunan, döngüsüz) n − 1 dal içerir; kalan **b − n + 1** dalın her biri tam bir yeni döngü kapatır. Bağımsız KGY denklemi sayısı budur; düzlemsel devrede pencere sayısına eşittir.' },
        { table: { head: ['Yöntem', 'Bilinmeyen', 'Denklem', 'Uygun olduğu durum'], rows: [['Düğüm', 'Düğüm gerilimleri', 'n − 1', 'Çok paralel kol, akım kaynakları'], ['Göz', 'Göz akımları', 'b − n + 1', 'Düzlemsel, çok seri eleman, gerilim kaynakları']] } },
        { p: 'Ortak kolda **akım kaynağı** varsa **süper göz** kullanılır: kaynağın kolu dışarıda bırakılıp dış çevre için KGY yazılır, ek denklem I₁ − I₂ = I_kaynak eklenir. Akım kontrollü gerilim kaynağı (CCVS) R matrisinin simetrisini bozar; aktif devrede giriş direnci sıfır ya da negatif bile çıkabilir. Göz yöntemi düzlemsel olmayan devrelere doğrudan uygulanmaz; genel durumda ağaç–bağ ile **döngü analizi** ya da düğüm yöntemi kullanılır.' },
        { box: 'mistake', text: 'Ortak dirençte yalnız kendi göz akımını kullanmak: (R1 + R3)·I₁ yazıp −R3·I₂ terimini unutmak. Kaynak işaretini çizim yerine göre koymak da sık hatadır: kural tek, dolaşırken + uca önce varıyorsan o kaynak bir düşümdür (sağ tarafa −V).' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Göz akımı nedir ve ampermetreyle ölçülebilir mi? Göz yönteminde KAY denklemlerinin neden ayrıca yazılmadığını açıkla.',
          solution: ['Göz akımı, düzlemsel devrenin bir penceresi boyunca dolaştığı varsayılan hayali bir akımdır; analiz için tanımlanmış bir değişkendir.', 'Dış kollarda gerçek akım tek bir göz akımına eşittir, ölçülebilir. Ortak kolda gerçek akım göz akımlarının farkıdır; ampermetre yalnız bu farkı görür, “I₁” ya da “I₂” ayrı ayrı ölçülemez.', 'Her göz akımı bir düğüme girdiği yerden aynı büyüklükte çıkar. Dal akımları göz akımlarının cebirsel toplamı olarak yazıldığında her düğümde giren = çıkan kendiliğinden sağlanır; KAY denklemleri özdeş olarak doğrudur, bilgi taşımaz.'],
          answer: 'Hayali dolaşan akım; ortak kolda yalnız farkı ölçülür. KAY göz akımlarıyla kendiliğinden sağlandığı için yalnız KGY yazılır.',
        },
        {
          kind: 'hesap', diff: 1,
          q: `Bağlı, düzlemsel bir devrede ${B_} dal ve ${N_} düğüm var. Göz yöntemiyle kaç denklem, düğüm yöntemiyle kaç denklem yazılır? Hangisi daha kısadır?`,
          given: [`b = ${B_}`, `n = ${N_}`],
          solution: [`Göz: b − n + 1 = ${B_} − ${N_} + 1 = ${B_ - N_ + 1}.`, `Düğüm: n − 1 = ${N_ - 1}.`, `Göz yöntemi ${B_ - N_ + 1} bilinmeyenle daha kısadır (gerilim kaynakları da çoğunluktaysa ayrıca avantajlıdır).`],
          answer: `Göz: ${B_ - N_ + 1}, düğüm: ${N_ - 1}; göz yöntemi daha kısa`,
          verify: [[B_ - N_ + 1, 3, 0.0001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Ders devresinde (V1 = 10 V, V2 = 5 V, R1 = 1 kΩ, R2 = 470 Ω, ortak R3 = 2,2 kΩ) göz denklemlerini yaz ve I₁, I₂’yi Cramer kuralıyla bul.',
          given: ['V1 = 10 V (sol göz)', 'V2 = 5 V (sağ göz, saat yönünde + ucundan girilir)', 'R1 = 1 kΩ, R2 = 470 Ω, R3 = 2,2 kΩ'],
          solution: ['Göz 1: (1000 + 2200)·I₁ − 2200·I₂ = 10.', 'Göz 2: −2200·I₁ + (470 + 2200)·I₂ = −5.', `Δ = 3200 × 2670 − 2200² = ${fmt(DELTA / 1e6, 3)} × 10⁶ Ω².`, `I₁ = (10 × 2670 − 2200 × 5)/Δ ≈ ${mA(I1, 3)} mA.`, `I₂ = (3200 × (−5) + 2200 × 10)/Δ ≈ ${mA(I2, 3)} mA.`, 'Sağlama (düğüm yöntemiyle, R3’ün üst ucu): V_x = (10/1k + 5/0,47k)/(1/1k + 1/0,47k + 1/2,2k) ⇒ I₁ = (10 − V_x)/1k aynı sonucu verir.'],
          answer: `I₁ ≈ ${mA(I1)} mA, I₂ ≈ ${mA(I2)} mA`,
          verify: [[I1, I1n, 0.0001], [I2, I2n, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Aynı devrede ortak koldaki (R3) gerçek akımı ve R3 üzerindeki gerilimi bul. A3 ampermetresi ne gösterir?',
          given: [`I₁ ≈ ${mA(I1, 3)} mA`, `I₂ ≈ ${mA(I2, 3)} mA`],
          solution: ['Ortak kolda iki göz akımı zıt yönde geçer: I₃ = I₁ − I₂ (I₁ yönünde, aşağı doğru).', `I₃ ≈ ${mA(I1, 3)} − ${mA(I2, 3)} = ${mA(I1 - I2, 3)} mA.`, `V_R3 = 2,2 kΩ × ${mA(I1 - I2, 3)} mA ≈ ${fmt((I1 - I2) * M.R3, 3)} V.`, 'A3 ortak kolun akımını, ≈ ' + mA(I1 - I2) + ' mA gösterir.'],
          answer: `I₃ ≈ ${mA(I1 - I2)} mA; V_R3 ≈ ${fmt((I1 - I2) * M.R3, 2)} V`,
          verify: [[(I1 - I2) * M.R3, Vx, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Ders devresinde 10 V ve 5 V kaynaklarının güçlerini bul. 5 V kaynağı güç veriyor mu, alıyor mu? Güç dengesini doğrula.',
          solution: [`10 V kaynağı: akım − uçtan + uca, I₁ ≈ ${mA(I1, 3)} mA ⇒ verir: ${fmt(pV1 * 1000, 2)} mW.`, `5 V kaynağı: sağ gözde akım (I₂ > 0) kaynağa + ucundan girer ⇒ **alır**: 5 × ${mA(I2, 3)} ≈ ${fmt(pV2 * 1000, 2)} mW (şarj edilen akü gibi).`, `Dirençler: I₁²R1 + I₂²R2 + (I₁ − I₂)²R3 ≈ ${fmt(pR * 1000, 2)} mW.`, `Denge: verilen ${fmt(pV1 * 1000, 2)} = ${fmt(pR * 1000, 2)} + ${fmt(pV2 * 1000, 2)} mW ✓.`],
          answer: `10 V verir ≈ ${fmt(pV1 * 1000, 1)} mW; 5 V alır ≈ ${fmt(pV2 * 1000, 1)} mW; dirençler ≈ ${fmt(pR * 1000, 1)} mW`,
          verify: [[pV1, pR + pV2, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Tek bir döngüde 12 V ve 4 V kaynaklar birbirine karşı bağlı (ikisinin de + ucu aynı tarafta), araya 1 kΩ ve 3 kΩ seri. Döngü akımını ve 4 V kaynağının gücünü bul.',
          given: ['12 V ve 4 V karşı bağlı', 'R = 1 kΩ + 3 kΩ'],
          solution: ['Saat yönünde dolaş: 12 V’ta − → + (+12), 4 V’ta + → − (−4).', 'KGY: (1k + 3k)·I = 12 − 4 = 8 V.', `I = 8 / 4k = ${mA(I_one)} mA; büyük kaynaktan küçüğe doğru.`, `4 V kaynağına akım + ucundan girer: ${fmt(4 * I_one * 1000, 1)} mW güç alır.`],
          answer: `I = ${mA(I_one)} mA; 4 V kaynağı ${fmt(4 * I_one * 1000, 1)} mW alır`,
          verify: [[I_one * 4000, 8, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'Ders devresinde V2’yi 8 V yaparsan göz akımları ve ortak kol akımı ne olur? I₂’nin işaretini fiziksel olarak yorumla.',
          given: ['V1 = 10 V, V2 = 8 V', 'R1 = 1 kΩ, R2 = 470 Ω, R3 = 2,2 kΩ'],
          solution: ['Göz 2’nin sağ tarafı −8 olur; matris aynı.', `I₁ = (10 × 2670 − 2200 × 8)/Δ ≈ ${mA(I1b, 3)} mA.`, `I₂ = (3200 × (−8) + 2200 × 10)/Δ ≈ ${mA(I2b, 3)} mA.`, `Ortak kol: I₁ − I₂ ≈ ${mA(I1b - I2b, 3)} mA.`, 'Negatif I₂: sağ koldaki gerçek akım saat yönünün **tersine** akar. Artık V2 kaynağı akımı − ucundan + ucuna geçirir, yani devreye **güç verir**; V2 = 5 V’taki “şarj olma” durumu tersine döndü.'],
          answer: `I₁ ≈ ${mA(I1b)} mA, I₂ ≈ ${mA(I2b)} mA, ortak ≈ ${mA(I1b - I2b)} mA; negatif I₂: sağ kolda akım ters yönde, V2 güç verir.`,
          verify: [[I2b, I2b_n, 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'İki gözlü genel devre için (V1, V2, R1, R2, ortak R3) göster ki ortak kol akımı I₁ − I₂ = (V1·R2 + V2·R1) / (R1R2 + R1R3 + R2R3) olur. Aynı sonucu düğüm yöntemiyle (tek düğüm) bularak doğrula.',
          hint: 'Cramer ile I₁ ve I₂’yi yaz, farkı al; düğüm yönteminde R3’ün üst ucu tek bilinmeyendir.',
          solution: ['Göz denklemleri: (R1 + R3)I₁ − R3I₂ = V1 ; −R3I₁ + (R2 + R3)I₂ = −V2.', 'Δ = (R1 + R3)(R2 + R3) − R3² = R1R2 + R1R3 + R2R3.', 'I₁ = [V1(R2 + R3) − R3V2]/Δ ; I₂ = [−(R1 + R3)V2 + R3V1]/Δ.', 'Fark: I₁ − I₂ = [V1R2 + V1R3 − R3V2 + R1V2 + R3V2 − R3V1]/Δ = (V1R2 + V2R1)/Δ.', 'Düğüm yolu: V_x(1/R1 + 1/R2 + 1/R3) = V1/R1 + V2/R2. R1R2R3 ile çarp: V_x·Δ = R3(V1R2 + V2R1). Ortak kol akımı V_x/R3 = (V1R2 + V2R1)/Δ ✓.', `Sayısal: (10 × 470 + 5 × 1000)/${fmt(DELTA / 1e6, 3)}×10⁶ ≈ ${mA((M.V1 * M.R2 + M.V2 * M.R1) / DELTA, 3)} mA. Yorum: iki kaynak da ortak kola aynı yönde akım iter; V2 büyüdükçe ortak kol akımı doğrusal artar.`],
          answer: 'I₁ − I₂ = (V1R2 + V2R1)/(R1R2 + R1R3 + R2R3); düğüm yöntemi aynı ifadeyi verir.',
          verify: [[(M.V1 * M.R2 + M.V2 * M.R1) / DELTA, I1 - I2, 0.0001]],
        },
        {
          kind: 'tasarim', diff: 2,
          q: 'Ders devresinde R3’e dokunmadan yalnız V2’yi değiştirerek ortak kol akımını en az 4 mA yapmak istiyorsun. Gereken en küçük V2’yi analitik olarak bul ve 0,1 V çözünürlüklü bir güç kaynağında hangi ayarı seçeceğini gerekçelendir.',
          given: ['Hedef: I₁ − I₂ ≥ 4 mA', 'V1 = 10 V, R1 = 1 kΩ, R2 = 470 Ω, R3 = 2,2 kΩ'],
          hint: 'Türetme sorusundaki I₁ − I₂ ifadesini V2 için çöz.',
          solution: ['I₁ − I₂ = (V1R2 + V2R1)/Δ ≥ 4 mA.', `V2 ≥ (0,004·Δ − V1·R2)/R1 = (0,004 × ${fmt(DELTA, 0)} − 10 × 470)/1000 ≈ ${fmt(V2_4mA, 3)} V.`, `Seçim: 10,2 V (0,1 V adımında eşiğin üstündeki ilk değer + küçük pay). 10,0 V seçilirse ortak kol ≈ ${mA((M.V1 * M.R2 + 10 * M.R1) / DELTA, 2)} mA olur ve hedefin altında kalır.`, `Kontrol: V2 = 10,2 V için I₁ − I₂ ≈ ${mA((M.V1 * M.R2 + 10.2 * M.R1) / DELTA, 2)} mA ≥ 4 mA ✓.`, 'Not: bu bölgede I₂ negatiftir; V2 artık devreye güç veren kaynaktır.'],
          answer: `V2 ≥ ≈ ${fmt(V2_4mA, 2)} V; pratikte 10,2 V`,
          verify: [[I1c - I2c, 0.004, 0.0001]],
        },
        {
          kind: 'devre', diff: 3,
          q: 'Üç gözlü merdiven: 10 V kaynak, R1 = 1 kΩ (göz 1 dış), R2 = 1 kΩ (göz 1–2 ortak), R3 = 1 kΩ (göz 2 dış), R4 = 1 kΩ (göz 2–3 ortak), R5 = 1 kΩ (göz 3 dış). Göz akımlarını bul ve kaynağın gördüğü direnci seri–paralel indirgemeyle doğrula.',
          given: ['V = 10 V', 'R1 = … = R5 = 1 kΩ'],
          solution: ['Direnç matrisi (kΩ): [2  −1  0 ; −1  3  −1 ; 0  −1  2], sağ taraf [10 ; 0 ; 0] V. Üç köşegenli: komşu olmayan gözler direnç paylaşmaz.', 'Üçüncü satır: I₂ = 2I₃. İkinci: −I₁ + 6I₃ − I₃ = 0 ⇒ I₁ = 5I₃.', `Birinci: 2·5I₃ − 2I₃ = 8I₃ = 10 V/1 kΩ ⇒ I₃ = ${mA(lad[2])} mA, I₂ = ${mA(lad[1])} mA, I₁ = ${mA(lad[0])} mA.`, `Sağlama: R_giriş = R1 + R2 ‖ (R3 + R4 ‖ R5) = 1 + 1 ‖ 1,5 = ${k(Rin_lad, 2)} kΩ ⇒ I₁ = 10/${k(Rin_lad, 2)} k = ${mA(10 / Rin_lad)} mA ✓.`],
          answer: `I₁ = ${mA(lad[0])} mA, I₂ = ${mA(lad[1])} mA, I₃ = ${mA(lad[2])} mA`,
          verify: [[lad[0], 10 / Rin_lad, 0.0001], [lad[2], 0.00125, 0.0001]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'İki gözün ortak kolunda 2 mA’lik bir akım kaynağı var. Neden normal göz denklemi yazılamaz? Süper göz yöntemini adım adım açıkla.',
          solution: ['Göz denkleminde her elemanın gerilimi göz akımları cinsinden yazılmalıdır. Akım kaynağının gerilimi ise bilinmez; değeri devrenin geri kalanına bağlıdır.', 'Bilinmeyen kaynak gerilimini ek değişken yapmak yerine iki göz birleştirilir: kaynağın kolu dışarıda bırakılarak **dış çevre** (süper göz) boyunca KGY yazılır; bu denklemde kaynağın gerilimi görünmez.', 'Eksik ikinci denklem kaynaktan gelir: ortak koldaki akım I₁ − I₂ = 2 mA (yön kaynağın okuna göre).', 'İki denklem iki bilinmeyeni çözer. Akım kaynağı yalnız bir gözün dış kolundaysa daha da kolaydır: o göz akımı doğrudan bilinir.'],
          answer: 'Akım kaynağının gerilimi bilinmez; dış çevre için KGY + kısıt I₁ − I₂ = I_kaynak yazılır.',
        },
        {
          kind: 'yorum', diff: 3,
          q: 'Bir öğrenci 4 düğümlü, 7 dallı ve **düzlemsel olmayan** (kesişen kolları olan) bir devre için göz yöntemini seçti. Bu seçimi değerlendir: hangi yöntem neden daha uygundur, göz yöntemi hangi genellemeyle yine de kullanılabilir?',
          solution: ['Denklem sayıları: düğüm n − 1 = 3, döngü b − n + 1 = 4. Düğüm yöntemi bir denklem daha kısadır.', 'Düzlemsel olmayan devrede “pencere” (göz) kavramı tanımsızdır: çizimde kesişen kollar olduğundan gözler doğal biçimde belirlenemez.', 'Genelleme: graf kuramıyla bir ağaç seçilir; her bağ (ağaçta olmayan dal) bir **temel döngü** tanımlar. Bu döngü analizi düzlemsellik istemez ve b − n + 1 = 4 bağımsız denklem verir (R = B·R_d·Bᵀ).', 'Örnek tam cevap: “Düğüm yöntemi seçilmeli: hem daha az denklem hem düzlemsellik şartı yok. Göz yerine temel döngü analizi de çalışır ama daha uzundur.”'],
          answer: 'Düğüm yöntemi (3 denklem, düzlemsellik gerekmez) daha uygun; göz yerine ağaç–bağ ile döngü analizi kullanılabilir.',
        },
        {
          kind: 'yorum', diff: 1,
          q: `Simülasyonda A1 ampermetresi −${mA(I1)} mA gösteriyor, oysa hesabın I₁ = +${mA(I1)} mA verdi. Hesap mı yanlış? Ampermetre işaretini nasıl yorumlarsın?`,
          solution: ['Büyüklük hesapla birebir aynı: hesap doğru.', 'Ampermetre, akım kırmızı (+) ucundan girip siyah (−) ucundan çıkarsa pozitif okur. Negatif okuma yalnız aletin, varsaydığın göz akımı yönüne ters bağlandığını gösterir.', 'Göz akımının işareti de seçilen referans yöne görelidir; işaret karşılaştırırken her zaman aletin bağlanış yönüne bak.', 'Örnek tam cevap: “Ampermetre göz akımı yönüne ters bağlı; gerçek akım hesapla aynı büyüklükte ve saat yönünde.”'],
          answer: 'Hesap doğru; ampermetre ters yönde bağlı, işaret yalnız referans yönü farkıdır.',
        },
      ],
    },

    // ============================================================ 14.3
    {
      id: 'l14-superpozisyon',
      intro: [
        { h: 'Doğrusallık' },
        { p: 'Direnç, kondansatör, bobin ve doğrusal bağımlı kaynaklardan oluşan devre **doğrusaldır**: **homojenlik** (kaynak k katına çıkarsa tepki k katına çıkar) ve **toplanabilirlik** (iki uyarının birlikte etkisi ayrı etkilerin toplamıdır) geçerlidir. Bu yüzden birden çok bağımsız kaynaklı devrede herhangi bir akım ya da gerilim, **her kaynağın tek başına** oluşturduğu katkıların toplamıdır.' },
        { formula: 'v = G⁻¹ · (i₁ + i₂) = G⁻¹·i₁ + G⁻¹·i₂ = v′ + v″', where: 'G yalnız dirençlerden (ve bağımlı kaynaklardan) gelir; bağımsız kaynaklar yalnız sağ taraftaki i vektöründe toplam olarak görünür. Matris çarpımı toplama üzerine dağılır.' },
        { h: 'Kaynakları sıfırlamak' },
        { list: ['**Gerilim kaynağı → kısa devre** (0 V’luk ideal kaynak bir teldir).', '**Akım kaynağı → açık devre** (0 A’lik kaynak bir boşluktur).', '**Bağımlı kaynaklar sıfırlanmaz**: devrenin parçasıdır, her alt devrede yerinde kalır.'] },
        { p: `Ders devresi (V1 = 12 V, V2 = 6 V, R1 = 1 kΩ, R2 = 2 kΩ, R3 = 1 kΩ): yalnız V1 → I₃′ ≈ ${mA(i3a)} mA; yalnız V2 → I₃″ ≈ ${mA(i3b)} mA; toplam ≈ ${mA(i3a + i3b)} mA. Genel olarak her tepki y = Σ kᵢ·xᵢ biçimindedir; kᵢ **transfer katsayıları** kaynak değerlerinden bağımsızdır (burada k₁ = ${fmt(k1 * 1000, 2)} mA/V, k₂ = ${fmt(k2 * 1000, 2)} mA/V).` },
        { h: 'Neyin süperpozisyonu yapılamaz?' },
        { formula: 'P = (I′ + I″)²·R = I′²R + I″²R + 2·I′·I″·R', where: `Güç doğrusal değildir; karışık terim 2I′I″R kaynakların etkileşimidir. Ders devresinde gerçek P₃ = ${fmt(P_true * 1000, 2)} mW, güçleri toplamak ise ${fmt(P_wrong * 1000, 2)} mW verir. Farklı frekanslı (ya da DC + AC) katkılarda karışık terimin **ortalaması** sıfırdır: ortalama güçler toplanır (ortogonallik, Parseval).` },
        { list: ['Diyot, LED, transistör, doyuma giden op-amp gibi **doğrusal olmayan** elemanlı devreler.', 'Anlık güç ve enerji (karesel büyüklükler).'] },
        { box: 'mistake', text: 'Sıfırlanan gerilim kaynağını devreden söküp yerini **boş** bırakmak: gerilim kaynağının yerine tel gelir; boş bırakılan akım kaynağının yeridir. Katkıları farklı referans yönlere göre toplamak da sık hatadır: her alt devrede aynı referans oku kullan, ters yöndeki katkıyı eksiyle topla.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Doğrusal bir devrenin iki özelliği (homojenlik ve toplanabilirlik) nedir? Bağımsız ve bağımlı kaynak arasındaki fark süperpozisyonda neden önemlidir?',
          solution: ['Homojenlik: tüm bağımsız kaynaklar k ile çarpılırsa her akım ve gerilim k ile çarpılır.', 'Toplanabilirlik: iki uyarı birlikteyken tepki, her birinin tek başına verdiği tepkilerin toplamıdır.', 'Bağımsız kaynak değeri devreden etkilenmeyen bir uyarıdır (pil, güç kaynağı); bağımlı kaynak değeri devredeki başka bir büyüklüğe bağlıdır (β·I_B, g·v_x).', 'Süperpozisyonda yalnız bağımsız kaynaklar tek tek açılıp kapatılır; bağımlı kaynak devrenin bir elemanı gibi her alt devrede kalır, çünkü G matrisinin içindedir.'],
          answer: 'Homojenlik + toplanabilirlik; yalnız bağımsız kaynaklar sıfırlanır, bağımlı kaynaklar devrede kalır.',
        },
        {
          kind: 'kavram', diff: 1,
          q: 'Süperpozisyonda gerilim kaynağı neden kısa devreyle, akım kaynağı neden açık devreyle değiştirilir? Kaynağı devreden sökmek ile sıfırlamak aynı şey midir?',
          solution: ['Sıfırlamak, kaynağın değerini sıfır yapmaktır: 0 V’luk ideal gerilim kaynağı uçları arasında gerilim tutmayan ama her akımı geçiren bir elemandır: tel (kısa devre).', '0 A’lik ideal akım kaynağı uçları arasında her gerilime izin veren ama hiç akım geçirmeyen bir elemandır: boşluk (açık devre).', 'Sökmek ile sıfırlamak aynı değildir: gerilim kaynağı söküldüğünde yeri boş kalır (açık devre), bu yanlıştır; yerine tel konmalıdır. Akım kaynağı için sökmek doğru sonucu verir.'],
          answer: '0 V = kısa devre, 0 A = açık devre; gerilim kaynağını sökmek değil telle değiştirmek gerekir.',
        },
        {
          kind: 'devre', diff: 2,
          q: 'Ders devresinde (V1 = 12 V, V2 = 6 V, R1 = 1 kΩ, R2 = 2 kΩ, R3 = 1 kΩ; iki kaynak R3’ün üst düğümünü besliyor) yalnız V1’in R3’e katkısını (V2 kısa devre) bul.',
          given: ['V2 → kısa devre', 'R1 = 1 kΩ, R2 = 2 kΩ, R3 = 1 kΩ'],
          solution: ['V2 kısa devre olunca R2 ile R3 paralel: 2k ‖ 1k ≈ 667 Ω.', `Kaynaktan çıkan akım: 12 / (1k + 0,667k) ≈ ${mA(S.V1 / (S.R1 + par(S.R2, S.R3)), 3)} mA.`, `Akım bölücü: R3’e düşen pay R2/(R2 + R3) = 2/3 ⇒ I₃′ ≈ ${mA(i3a, 3)} mA.`],
          answer: `I₃′ ≈ ${mA(i3a)} mA`,
          verify: [[i3a, i3node(12, 0), 0.0001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Aynı devrede yalnız V2’nin (6 V) R3’e katkısını bul (V1 kısa devre). V2 neden V1’e göre daha küçük katkı yapar?',
          given: ['V1 → kısa devre', 'V2 = 6 V'],
          solution: ['V1 kısa devre: R1 ‖ R3 = 500 Ω.', `Kaynaktan çıkan: 6 / (2k + 0,5k) = ${mA(S.V2 / (S.R2 + par(S.R1, S.R3)), 3)} mA.`, `R3’e düşen pay R1/(R1 + R3) = 1/2 ⇒ I₃″ ≈ ${mA(i3b, 3)} mA.`, 'V2 hem daha küçük bir gerilimdir hem de R3’e daha büyük bir dirençle (2 kΩ) bağlıdır; transfer katsayısı k₂ = 0,2 mA/V, k₁ = 0,4 mA/V.'],
          answer: `I₃″ ≈ ${mA(i3b)} mA`,
          verify: [[i3b, i3node(0, 6), 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Katkıları toplayıp R3’ün toplam akımını bul ve iki kaynak birlikteyken tek düğüm denklemiyle doğrula. Simülatördeki ampermetre ne göstermeli?',
          given: [`I₃′ ≈ ${mA(i3a, 3)} mA`, `I₃″ ≈ ${mA(i3b, 3)} mA`],
          solution: [`Süperpozisyon: I₃ = ${mA(i3a, 3)} + ${mA(i3b, 3)} = ${mA(i3a + i3b, 3)} mA.`, `Düğüm: V = (12/1k + 6/2k)/(1/1k + 1/2k + 1/1k) = 15/2,5 = ${fmt(i3node(12, 6) * S.R3, 2)} V ⇒ I₃ = V/1k = ${mA(i3node(12, 6), 3)} mA ✓.`, 'Ampermetre iki kaynak açıkken bu değeri gösterir; kaynakları sırayla 0 V yapınca katkılar ayrı ayrı okunur.'],
          answer: `I₃ = ${mA(i3a + i3b)} mA`,
          verify: [[i3a + i3b, i3node(12, 6), 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'R3’ün gücünü iki yoldan hesapla: (a) akımları toplayıp karesini alarak, (b) her katkının gücünü ayrı hesaplayıp toplayarak. Farkı formülle açıkla.',
          given: [`I₃′ ≈ ${mA(i3a, 3)} mA`, `I₃″ ≈ ${mA(i3b, 3)} mA`, 'R3 = 1 kΩ'],
          solution: [`(a) Doğru: P = (I₃′ + I₃″)²·R3 = (${mA(i3a + i3b, 2)} mA)² × 1 kΩ = ${fmt(P_true * 1000, 2)} mW.`, `(b) Yanlış: P′ + P″ = (${mA(i3a, 2)}² + ${mA(i3b, 2)}²) mA² × 1 kΩ = ${fmt(P_wrong * 1000, 2)} mW.`, `Fark: (a + b)² = a² + b² + 2ab ⇒ kayıp terim 2·I₃′·I₃″·R3 = ${fmt((P_true - P_wrong) * 1000, 2)} mW.`, 'Kural: önce akım (ya da gerilim) süperpoze edilir, güç en sonda hesaplanır.'],
          answer: `Gerçek ${fmt(P_true * 1000, 2)} mW; güçleri toplamak ${fmt(P_wrong * 1000, 2)} mW verir (${fmt((P_true - P_wrong) * 1000, 2)} mW eksik).`,
          verify: [[P_true - P_wrong, 2 * i3a * i3b * S.R3, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Devreyi yeniden çözmeden: (a) V1 = 24 V (V2 = 6 V) yapılırsa, (b) V1 = 12 V iken V2’nin kutupları ters çevrilirse I₃ kaç mA olur?',
          given: [`I₃′ (12 V) ≈ ${mA(i3a)} mA`, `I₃″ (6 V) ≈ ${mA(i3b)} mA`],
          solution: [`(a) Homojenlik: V1 iki katına çıkınca katkısı da iki katına çıkar: 2 × ${mA(i3a)} = ${mA(2 * i3a)} mA. Toplam: ${mA(2 * i3a)} + ${mA(i3b)} = ${mA(2 * i3a + i3b)} mA.`, `(b) V2 ters: katkısı işaret değiştirir: ${mA(i3a)} − ${mA(i3b)} = ${mA(i3a - i3b)} mA.`],
          answer: `(a) ${mA(2 * i3a + i3b)} mA, (b) ${mA(i3a - i3b)} mA`,
          verify: [[2 * i3a + i3b, i3node(24, 6), 0.0001], [i3a - i3b, i3node(12, -6), 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Ders devresi için R3 akımını kaynakların doğrusal birleşimi olarak türet: I₃ = k₁·V1 + k₂·V2. k₁ ve k₂’yi iletkenlikler cinsinden göster ve sayısal değerlerini bul. Bu ifade homojenlik ve toplanabilirliği nasıl gösterir?',
          hint: 'Orta düğüm için tek bir KAY yaz.',
          solution: ['Orta düğüm gerilimi V için KAY: (V − V1)G1 + (V − V2)G2 + V·G3 = 0.', 'V = (G1·V1 + G2·V2)/(G1 + G2 + G3) ⇒ I₃ = V·G3 = [G1G3/(ΣG)]·V1 + [G2G3/(ΣG)]·V2.', `k₁ = G1G3/ΣG = 1 × 1 / 2,5 = ${fmt(k1 * 1000, 2)} mA/V; k₂ = G2G3/ΣG = 0,5 × 1 / 2,5 = ${fmt(k2 * 1000, 2)} mA/V (mS).`, `Kontrol: ${fmt(k1 * 1000, 2)} × 12 + ${fmt(k2 * 1000, 2)} × 6 = ${mA(k1 * 12 + k2 * 6)} mA ✓.`, 'k’ler kaynak değerlerinden bağımsızdır: V1’i k katına çıkarmak yalnız ilk terimi k katına çıkarır (homojenlik); iki terimin ayrı ayrı yazılabilmesi toplanabilirliktir. k₁ = (V2 = 0 iken I₃/V1) tanımı süperpozisyonun ta kendisidir.'],
          answer: `I₃ = ${fmt(k1 * 1000, 2)} mA/V · V1 + ${fmt(k2 * 1000, 2)} mA/V · V2`,
          verify: [[k1 * 12 + k2 * 6, i3a + i3b, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: '12 V kaynak R1 = 3 kΩ üzerinden A düğümüne bağlı; A’dan toprağa R2 = 6 kΩ var ve A’ya 1 mA’lik bir akım kaynağı akım basıyor. V_A’yı süperpozisyonla bul, düğüm denklemiyle sağla.',
          given: ['V = 12 V, R1 = 3 kΩ', 'R2 = 6 kΩ', 'I_s = 1 mA (A’ya giren)'],
          solution: [`Yalnız gerilim kaynağı (akım kaynağı açık): bölücü V′ = 12 × 6/9 = ${fmt(Vsup1, 2)} V.`, `Yalnız akım kaynağı (gerilim kaynağı kısa): R1 ‖ R2 = 2 kΩ ⇒ V″ = 1 mA × 2 kΩ = ${fmt(Vsup2, 2)} V.`, `Toplam: V_A = ${fmt(Vsup1 + Vsup2, 2)} V.`, `Düğüm: V_A·(1/3k + 1/6k) = 12/3k + 1 mA ⇒ V_A = 5 mA / 0,5 mS = ${fmt(Vsup_node, 2)} V ✓.`],
          answer: `V_A = ${fmt(Vsup1 + Vsup2, 2)} V`,
          verify: [[Vsup1 + Vsup2, Vsup_node, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: '10 V kaynak R1 = 2 kΩ ile A’ya bağlı; A’ya ayrıca 2 mA’lik akım kaynağı akım basıyor. A’dan toprağa R2 = 2 kΩ, A–B arasında R3 = 1 kΩ, B’den toprağa R4 = 1 kΩ. B düğümüne değeri g·V_A olan bir VCCS akım basıyor (g = 0,5 mS). V_B’yi süperpozisyonla bul; VCCS’yi de “sıfırlarsan” ne bulurdun?',
          given: ['G1 = G2 = 0,5 mS, G3 = G4 = 1 mS', 'g = 0,5 mS (B’ye giren)', 'Bağımsız: 10 V, 2 mA'],
          solution: ['Matris (mS): A satırı [2, −1]; B satırı [−(G3 + g), G3 + G4] = [−1,5, 2]. VCCS terimi her alt devrede aynı kalır. det = 4 − 1,5 = 2,5.', `Yalnız 10 V (akım kaynağı açık): sağ taraf [5 mA; 0] ⇒ V_B′ = 1,5 × 5 / 2,5 = ${fmt(VBdep1, 2)} V.`, `Yalnız 2 mA (gerilim kaynağı kısa): sağ taraf [2 mA; 0] ⇒ V_B″ = 1,5 × 2 / 2,5 = ${fmt(VBdep2, 2)} V.`, `Toplam: V_B = ${fmt(VBdep1 + VBdep2, 2)} V. Doğrudan çözüm (sağ taraf [7; 0]) aynı sonucu verir.`, `Yanlış yol (g = 0): det = 3 ⇒ V_B = 7/3 ≈ ${fmt(VBwrong, 2)} V. Bağımlı kaynağı sıfırlamak başka bir devreyi çözmektir.`],
          answer: `V_B = ${fmt(VBdep1 + VBdep2, 2)} V (VCCS sıfırlanırsa yanlış olarak ≈ ${fmt(VBwrong, 2)} V)`,
          verify: [[VBdep1 + VBdep2, VBdepT, 0.0001], [VBwrong, 7 / 3, 0.0001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir öğrenci kırmızı LED ve 1 kΩ dirençli bir devreyi iki ayrı kaynakla besliyor. V1 tek başına (V2 = 0) iken LED akımı ≈ 0, V2 tek başına iken de ≈ 0 ölçüyor; ikisi birlikteyken LED belirgin akım çekiyor. Süperpozisyon çöktü mü? Yorumla.',
          solution: ['Süperpozisyon yalnız doğrusal devrelerde geçerlidir; LED doğrusal değildir: akımı gerilimiyle yaklaşık üstel ilişkilidir ve ≈ 1,8–2 V’un altında pratikte akım geçirmez.', 'Kaynaklardan her biri tek başına LED’in uçlarına bu eşiğin altında bir gerilim veriyorsa akım ≈ 0’dır. İkisi birlikteyken gerilimler toplanıp eşiği aşar ve LED iletime geçer.', 'Bu durumda “0 + 0 ≠ toplam” sonucu ilkenin çöktüğünü değil, **uygulama koşulunun** (doğrusallık) sağlanmadığını gösterir.', 'Doğru yaklaşım: devreyi bütün olarak çözmek (LED modeliyle ya da yük doğrusu yöntemiyle). Küçük sinyal analizinde ise çalışma noktası çevresinde doğrusallaştırılmış model kurulur ve süperpozisyon yalnız küçük değişimler için kullanılır.'],
          answer: 'İlke çökmedi; LED doğrusal olmadığı için süperpozisyon uygulanamaz.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: '0–5 V çıkışlı bir sensörü 3,3 V’luk ADC girişine 0,3–3,0 V aralığında taşıyacak pasif bir toplayıcı tasarla: sensör → R1, 3,3 V referans → R2, toprak → R3, ortak düğüm çıkış. İsterler: çıkış (Thevenin) direnci ≤ 10 kΩ, sensörden çekilen akım ≤ 150 µA. E24 değerleriyle uç noktaları doğrula.',
          given: ['V_çıkış = a·V_s + b·V_ref', 'Hedef: 0 V → 0,3 V; 5 V → 3,0 V', 'R_çıkış ≤ 10 kΩ; I_sensör ≤ 150 µA', 'E24: … 16k, 18k, 20k, 22k, 24k, 27k … 100k, 110k …'],
          hint: 'Süperpozisyonla a = G1/ΣG, b = G2/ΣG; R_çıkış = 1/ΣG = R1‖R2‖R3.',
          solution: [`Süperpozisyon: a = G1/ΣG, b = G2/ΣG, çıkış direnci 1/ΣG. Uç noktalar: b·3,3 = 0,3 ⇒ b ≈ ${fmt(bT, 4)}; a·5 = 2,7 ⇒ a = ${fmt(aT, 2)}; geriye G3/ΣG = 1 − a − b ≈ ${fmt(1 - aT - bT, 4)}.`, 'Kısıtlar: R_çıkış = R1·a ≤ 10 kΩ ⇒ R1 ≤ 18,5 kΩ. Sensör akımı en çok (5 − 3,0)/R1 ≤ 150 µA ⇒ R1 ≥ 13,3 kΩ. Seçim: R1 = 18 kΩ.', `ΣG = G1/a = (1/18k)/0,54 ⇒ R2 = 1/(b·ΣG) ≈ ${k(1 / (bT * (1 / R1s / aT)), 1)} kΩ → 110 kΩ; R3 = 1/((1 − a − b)·ΣG) ≈ ${k(1 / ((1 - aT - bT) * (1 / R1s / aT)), 1)} kΩ → 27 kΩ.`, `Doğrulama (E24 ile): a ≈ ${fmt(aR, 4)}, b ≈ ${fmt(bR, 4)}; çıkış 0 V’ta ≈ ${fmt(out0, 3)} V, 5 V’ta ≈ ${fmt(out5, 3)} V (hedeflerden ±${fmt(Math.max(Math.abs(out0 - 0.3), Math.abs(out5 - 3.0)) * 1000, 0)} mV içinde).`, `R_çıkış = 18k ‖ 110k ‖ 27k ≈ ${k(Rout, 2)} kΩ ≤ 10 kΩ ✓; sensör akımı en çok (5 − ${fmt(out5, 2)})/18k ≈ ${fmt(Isens * 1e6, 0)} µA ≤ 150 µA ✓.`, 'Toleranslar: k’ler transfer katsayısı olduğu için referansın ±%1 hatası çıkışı yalnız b·0,033 ≈ ±3 mV kaydırır; dirençlerin %1 toleransının etkisi de a ve b’nin duyarlılığından hesaplanır. Daha sıkı uç noktası istenirse E96 değerleri seçilir.'],
          answer: `R1 = 18 kΩ, R2 = 110 kΩ, R3 = 27 kΩ: çıkış ≈ ${fmt(out0, 2)}–${fmt(out5, 2)} V, R_çıkış ≈ ${k(Rout, 1)} kΩ, I_sensör ≈ ${fmt(Isens * 1e6, 0)} µA`,
          verify: [[out5, outNode(5), 0.0001], [out0, outNode(0), 0.0001], [out5, 3.0, 0.02]],
        },
      ],
    },

    // ============================================================ 14.4
    {
      id: 'l14-thevenin',
      intro: [
        { h: 'Thevenin teoremi' },
        { p: 'İki ucu (a–b) dışarı çıkan herhangi bir **doğrusal** ağ, dışarıdan bakıldığında **bir gerilim kaynağı V_th ve ona seri bir direnç R_th** ile aynı davranır: uçlardaki **V–I ilişkisi** aynıdır. Ağın içindeki büyüklükler (iç güç kaybı gibi) eşdeğerden okunamaz; eşdeğer yalnız dış dünyaya karşı bir maskedir. Teorem yalnız **ağın** doğrusal olmasını ister, yükün değil.' },
        { formula: 'V = V_th − R_th · I\nV_th = V_oc      I_N = I_sc      R_th = V_oc / I_sc', where: 'Kanıt süperpozisyondur: uçlara test akım kaynağı koy; iç kaynakların katkısı V_oc, test kaynağının katkısı −R_eş·I (iç bağımsız kaynaklar sıfırken a–b’den görülen direnç).' },
        { fig: vlFig, caption: `Ders ağının uç doğrusu: eksenleri V_oc ≈ ${fmt(VTH, 2)} V ve I_sc ≈ ${mA(ISC)} mA’de keser; eğimi −R_th.` },
        { p: `Ders devresi (12 V, R1 = 4,7 kΩ, R2 = 10 kΩ, R3 = 2,2 kΩ): V_th = 12·R2/(R1 + R2) ≈ **${fmt(VTH, 2)} V**, R_th = R3 + R1‖R2 ≈ **${k(RTH, 2)} kΩ**. Yük değişince yalnız V_L = V_th·R_L/(R_th + R_L) hesaplanır.` },
        { table: { head: ['R_th bulma yolu', 'Nasıl', 'Ne zaman'], rows: [['Kaynakları sıfırla', 'V → kısa, I → açık; seri–paralel indir', 'Yalnız bağımsız kaynak varsa'], ['V_oc / I_sc', 'İki hesap ya da iki ölçüm', 'Kısa devre güvenliyse'], ['Test kaynağı', 'Bağımsızlar sıfır, uçlara V_t (ya da I_t); R_th = V_t/I_t', 'Bağımlı kaynak varsa tek genel yol'], ['Yük yöntemi', 'R_th = R_L·(V_oc/V_L − 1)', 'Gerçek kaynaklar, piller']] } },
        { h: 'Norton ve ölçüm' },
        { p: '**Norton eşdeğeri**: akım kaynağı I_N = V_th/R_th ile paralel R_N = R_th. İki gösterim **kaynak dönüşümüyle** birbirine çevrilir; açık ve kısa devre uçlarında aynı noktaları verdikleri için aynı doğrudur. Bağımlı kaynaklı ağda R_th negatif bile çıkabilir. Voltmetre de bir yüktür: iç direnci R_m ise V_oc ölçümündeki bağıl hata ≈ R_th/(R_th + R_m).' },
        { box: 'mistake', text: 'R_th hesaplarken yükü ya da ölçü aletini devrede bırakmak, ya da uçlara seri dirençleri (bu devrede R3) unutmak. Gerçek bir pilin ya da güç kaynağının uçlarını I_sc ölçmek için kısa devre etmek tehlikelidir: bilinen bir yükle **yük yöntemi** ya da **iki yük yöntemi** kullanılır.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Thevenin teoremini ifade et. Eşdeğer devre ağın hangi özelliklerini korur, hangilerini korumaz? Bir örnekle göster.',
          solution: ['İfade: a–b uçlu her doğrusal ağ, uçlardan bakıldığında V_th gerilim kaynağı ile seri R_th direncine eşdeğerdir; V_th açık devre gerilimi, R_th bağımsız kaynaklar sıfırken uçlardan görülen dirençtir.', 'Korunan: uçlardaki V–I ilişkisi, yani hangi yük bağlanırsa bağlansın yükün akımı, gerilimi ve gücü.', 'Korunmayan: ağın içindeki akımlar, gerilimler ve güç kaybı.', 'Örnek: yüksüz bir gerilim bölücüden sürekli akım geçer ve dirençleri ısınır; Thevenin eşdeğeri yüksüzken hiç akım taşımaz ve güç harcamaz. Uçlardan bakan biri farkı göremez.'],
          answer: 'Doğrusal ağ = V_th + seri R_th; uç davranışı korunur, iç akımlar ve iç güç kaybı korunmaz.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Bir ağın açık devre gerilimi 6 V, kısa devre akımı 3 mA ölçülüyor. Thevenin ve Norton eşdeğerlerini yaz; 2 kΩ’luk yük bağlanınca yük gerilimi ne olur?',
          given: ['V_oc = 6 V', 'I_sc = 3 mA', 'R_L = 2 kΩ'],
          solution: ['V_th = V_oc = 6 V; R_th = V_oc/I_sc = 6/0,003 = 2000 Ω.', 'Norton: I_N = I_sc = 3 mA, paralel R_N = 2 kΩ.', `Yük: V_L = 6 × 2k/(2k + 2k) = ${fmt((6 * 2000) / 4000, 2)} V (Norton ile: 3 mA × (2k ‖ 2k) = ${fmt(0.003 * par(2000, 2000), 2)} V).`],
          answer: 'V_th = 6 V, R_th = 2 kΩ; I_N = 3 mA ‖ 2 kΩ; V_L = 3 V',
          verify: [[(6 * 2000) / 4000, 0.003 * par(2000, 2000), 0.0001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Ders ağının (12 V, R1 = 4,7 kΩ üstte, R2 = 10 kΩ altta, a ucu R3 = 2,2 kΩ ile R1–R2 birleşimine bağlı, b ucu toprak) V_th ve R_th değerlerini bul. Kısa devre akımını ayrıca hesaplayıp R_th = V_oc/I_sc ile doğrula.',
          given: ['V = 12 V', 'R1 = 4,7 kΩ, R2 = 10 kΩ, R3 = 2,2 kΩ'],
          solution: [`Açık devre: R3’ten akım geçmez; V_th = 12 × 10/14,7 ≈ ${fmt(VTH, 3)} V.`, `Kaynak kısa devre: R_th = R3 + R1‖R2 = 2,2k + ${k(par(TH.R1, TH.R2), 3)} k ≈ ${k(RTH, 3)} kΩ.`, `Kısa devre (a–b): kaynak R1 + R2‖R3 = 4,7k + ${k(par(TH.R2, TH.R3), 3)} k görür; akım bölücüyle R3 payı: I_sc ≈ ${mA(ISC, 4)} mA.`, `V_oc/I_sc = ${fmt(VTH, 3)} / ${mA(ISC, 4)} mA ≈ ${k(VTH / ISC, 3)} kΩ ✓.`],
          answer: `V_th ≈ ${fmt(VTH, 2)} V, R_th ≈ ${k(RTH, 2)} kΩ, I_sc ≈ ${mA(ISC)} mA`,
          verify: [[RTH, VTH / ISC, 0.0001], [VTH, 8.163, 0.001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Ders ağının a–b uçlarına 10 kΩ yük bağlanırsa yük gerilimi ne olur? Thevenin ile bul, sonra tüm devreyi düğüm yöntemiyle çözerek sağla.',
          given: [`V_th ≈ ${fmt(VTH, 3)} V`, `R_th ≈ ${k(RTH, 3)} kΩ`, 'R_L = 10 kΩ'],
          solution: [`Thevenin: V_L = ${fmt(VTH, 3)} × 10/(${k(RTH, 3)} + 10) ≈ ${fmt(VL10, 3)} V.`, `Sağlama: R1–R2–R3 birleşim düğümü V_x için KAY: (V_x − 12)/4,7k + V_x/10k + V_x/(2,2k + 10k) = 0 ⇒ V_x ≈ ${fmt(vxFull(10000), 3)} V.`, `Bölücü: V_L = V_x × 10/12,2 ≈ ${fmt(VL10full, 3)} V ✓.`, 'Yük değişirse yalnız ilk satır tekrarlanır: eşdeğerin asıl kazancı budur.'],
          answer: `V_L ≈ ${fmt(VL10, 2)} V`,
          verify: [[VL10, VL10full, 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Ders ağının Norton eşdeğerini yaz ve 4,7 kΩ yük bağlandığında yük gerilimini Norton’dan (akım bölücü) hesapla. Thevenin’den bulunanla karşılaştır.',
          solution: [`I_N = V_th/R_th ≈ ${fmt(VTH, 3)} / ${k(RTH, 3)} k ≈ ${mA(IN, 4)} mA; R_N = R_th ≈ ${k(RTH, 3)} kΩ (paralel).`, `Yük paralel bağlanınca: V_L = I_N × (R_N ‖ R_L) = ${mA(IN, 4)} mA × ${k(par(RTH, 4700), 3)} kΩ ≈ ${fmt(VL47N, 3)} V.`, `Thevenin: V_L = ${fmt(VTH, 3)} × 4,7/(${k(RTH, 3)} + 4,7) ≈ ${fmt(VL47, 3)} V: aynı.`, 'İki gösterim aynı V–I doğrusunu verdiği için her yükte aynı sonuç çıkar.'],
          answer: `I_N ≈ ${mA(IN)} mA ‖ ${k(RTH)} kΩ; V_L ≈ ${fmt(VL47N, 2)} V`,
          verify: [[VL47N, VL47, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Üç AA pilden oluşan bir paketin yüksüz gerilimi 4,5 V. 10 Ω’luk bir yük bağlanınca gerilim 4,2 V’a düşüyor. Paketin iç direnci (R_th) kaç ohm? İki yoldan hesapla.',
          given: ['V_oc = 4,5 V', 'R_L = 10 Ω', 'V_L = 4,2 V'],
          solution: [`Yük yöntemi: R_th = R_L·(V_oc/V_L − 1) = 10 × (4,5/4,2 − 1) ≈ ${fmt(Rbat, 3)} Ω.`, `İkinci yol: yük akımı I = 4,2/10 = 0,42 A; iç dirençteki düşüm 4,5 − 4,2 = 0,3 V ⇒ R_th = 0,3/0,42 ≈ ${fmt(Rbat2, 3)} Ω.`, 'Pilin uçlarını kısa devre ederek I_sc ölçmek tehlikelidir (ısınma, sızıntı); bu yüzden bilinen yükle ölçülür.'],
          answer: `R_th ≈ ${fmt(Rbat, 2)} Ω`,
          verify: [[Rbat, Rbat2, 0.0001]],
        },
        {
          kind: 'devre', diff: 2,
          q: 'Wheatstone köprüsü: 12 V kaynağa iki kol paralel. Sol kol: üstte 2 kΩ, altta 2 kΩ (orta nokta a). Sağ kol: üstte 1 kΩ, altta 3 kΩ (orta nokta b). a–b arasına 1 kΩ’luk galvanometre bağlanıyor. Thevenin ile galvanometre akımını ve yönünü bul; düğüm yöntemiyle sağla.',
          given: ['V = 12 V', 'Sol: 2k / 2k', 'Sağ: 1k / 3k', 'R_g = 1 kΩ'],
          solution: [`Galvanometre çıkarılınca: V_a = 12 × 2/4 = ${fmt(Va_b, 2)} V, V_b = 12 × 3/4 = ${fmt(Vb_b, 2)} V ⇒ V_th = V_a − V_b = ${fmt(Vth_b, 2)} V (b daha yüksek).`, `Kaynak kısa: a’dan 2k ‖ 2k = 1 kΩ, b’den 1k ‖ 3k = 0,75 kΩ, seri: R_th = ${k(Rth_b, 2)} kΩ.`, `I_g = |V_th|/(R_th + R_g) = 3/2,75k ≈ ${mA(Math.abs(Ig), 3)} mA, b’den a’ya.`, `Sağlama (iki düğüm): V_a ≈ ${fmt(Va_n, 3)} V, V_b ≈ ${fmt(Vb_n, 3)} V ⇒ (V_b − V_a)/1k ≈ ${mA(-Ig_n, 3)} mA ✓.`],
          answer: `I_g ≈ ${mA(Math.abs(Ig))} mA, b’den a’ya`,
          verify: [[Ig, Ig_n, 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'Göster ki doğrusal bir ağın a–b uçlarındaki gerilim, uçlardan çekilen akımın doğrusal bir fonksiyonudur: V = V_oc − R_eş·I. Buradan R_th = V_oc/I_sc ve Norton eşdeğerini çıkar.',
          hint: 'Yükü, ağdan I akımı çeken bir test akım kaynağıyla değiştir ve süperpozisyon uygula.',
          solution: ['Yükün yerine ağdan I çeken ideal bir test akım kaynağı koy (her yük, kendi akımını çeken bir akım kaynağıyla değiştirilebilir; uçlardaki V–I aynı kalır).', 'Ağ doğrusal olduğu için süperpozisyon: (1) iç bağımsız kaynaklar açık, test kaynağı 0 A (açık devre) ⇒ uç gerilimi tanım gereği V_oc.', '(2) İç bağımsız kaynaklar sıfır, yalnız test kaynağı ⇒ ağ kaynaksız doğrusal bir ağdır; uçlardan I çekmek gerilimi −R_eş·I kadar değiştirir (R_eş: kaynaklar sıfırken uçlardan görülen direnç).', 'Topla: V = V_oc − R_eş·I. Bu, V_th = V_oc ve seri R_th = R_eş olan devrenin denklemidir.', 'Kısa devrede V = 0 ⇒ I_sc = V_oc/R_th ⇒ R_th = V_oc/I_sc.', 'Aynı doğru I = V_oc/R_th − V/R_th diye de yazılır: I_N = I_sc kaynağı ile paralel R_th (Norton). Doğrunun iki eksen kesişimi aynı olduğundan iki eşdeğer özdeştir.'],
          answer: 'Süperpozisyon: V = V_oc − R_eş·I ⇒ V_th = V_oc, R_th = R_eş = V_oc/I_sc; aynı doğru I_N ‖ R_th olarak da yazılır.',
        },
        {
          kind: 'hesap', diff: 3,
          q: `Ders ağının iç yapısını bilmediğini düşün. Uçlara 1 kΩ yük bağlayınca V_a ≈ ${fmt(Va2, 3)} V, 10 kΩ yük bağlayınca V_b ≈ ${fmt(Vb2, 3)} V ölçüyorsun. İki yük yöntemiyle R_th ve V_th’yi bul.`,
          given: [`R_a = 1 kΩ → V_a ≈ ${fmt(Va2, 3)} V`, `R_b = 10 kΩ → V_b ≈ ${fmt(Vb2, 3)} V`],
          hint: 'Her ölçüm için V = V_th − R_th·(V/R) yaz; iki denklemden V_th’yi yok et.',
          solution: [`Yük akımları: I_a = V_a/R_a ≈ ${mA(Va2 / 1000, 4)} mA, I_b = V_b/R_b ≈ ${mA(Vb2 / 10000, 4)} mA.`, 'İki denklemin farkı: V_b − V_a = R_th·(I_a − I_b) ⇒ R_th = (V_b − V_a)/(V_a/R_a − V_b/R_b).', `R_th ≈ (${fmt(Vb2, 3)} − ${fmt(Va2, 3)})/(${mA(Va2 / 1000 - Vb2 / 10000, 4)} mA) ≈ ${k(Rth2, 3)} kΩ.`, `V_th = V_a·(1 + R_th/R_a) ≈ ${fmt(Vth2, 3)} V.`, 'Yükler birbirinden çok farklı seçildi: yakın seçilseydi payda küçülür, ölçüm hatası büyürdü.'],
          answer: `R_th ≈ ${k(Rth2, 2)} kΩ, V_th ≈ ${fmt(Vth2, 2)} V`,
          verify: [[Rth2, RTH, 0.0001], [Vth2, VTH, 0.0001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `Ders ağının V_oc’sini (R_th ≈ ${k(RTH, 1)} kΩ) önce 10 MΩ’luk multimetreyle, sonra 1 MΩ girişli bir osiloskopla (1× prob) ölçüyorsun. Okumalar ne kadar farklı çıkar? 100 kΩ iç dirençli bir sensörde aynı karşılaştırmayı yap ve sonucu yorumla.`,
          solution: [`Bağıl hata ε = R_th/(R_th + R_m). Ders ağı: multimetre ≈ %${fmt(err(RTH, 1e7) * 100, 3)}, osiloskop ≈ %${fmt(err(RTH, 1e6) * 100, 2)}; okumalar ≈ ${fmt(VTH * (1 - err(RTH, 1e7)), 3)} V ve ${fmt(VTH * (1 - err(RTH, 1e6)), 3)} V.`, `100 kΩ’luk sensör: multimetre ≈ %${fmt(err(1e5, 1e7) * 100, 2)}, osiloskop ≈ %${fmt(err(1e5, 1e6) * 100, 1)}.`, 'Yorum: ölçü aleti de bir yüktür; hata R_th/R_m oranıyla büyür. Düşük R_th’li noktada iki alet de yeterlidir; yüksek R_th’li noktada osiloskobun 1 MΩ’u belirgin hata yapar. Çözüm: 10× prob (≈ 10 MΩ), daha yüksek girişli alet ya da tampon (op-amp izleyici).'],
          answer: `Ders ağında fark küçük (%${fmt(err(RTH, 1e7) * 100, 2)} ile %${fmt(err(RTH, 1e6) * 100, 2)}); 100 kΩ’da osiloskop ≈ %${fmt(err(1e5, 1e6) * 100, 0)} hata yapar.`,
          verify: [[err(1e5, 1e6), 0.0909, 0.001]],
        },
        {
          kind: 'devre', diff: 3,
          q: '10 V kaynak R1 = 2 kΩ üzerinden A düğümüne bağlı; i_x, R1’den A’ya akan akım. A düğümüne ayrıca β·i_x değerinde bir CCCS akım basıyor (β = 1). A’dan toprağa R2 = 4 kΩ; çıkış uçları A ile toprak. V_oc, I_sc ve R_th’yi bul; R_th’yi test kaynağıyla doğrula ve 2 kΩ yükte V_L’yi hesapla.',
          given: ['V_s = 10 V, R1 = 2 kΩ, R2 = 4 kΩ', 'CCCS: β·i_x, β = 1'],
          solution: ['Açık devre: A’da KAY: i_x + β·i_x = V_A/R2, i_x = (V_s − V_A)/R1 ⇒ (1 + β)(V_s − V_A)/R1 = V_A/R2.', `V_oc = (1 + β)·R2·V_s/[R1 + (1 + β)·R2] = 2 × 4 × 10/(2 + 8) = ${fmt(Voc_c, 2)} V.`, `Kısa devre: V_A = 0 ⇒ i_x = V_s/R1 = 5 mA; R2 kısa devre olduğundan tüm akım uçlardan geçer: I_sc = (1 + β)·i_x = ${mA(Isc_c, 1)} mA.`, `R_th = V_oc/I_sc = ${k(Rth_c, 2)} kΩ.`, `Test kaynağı: V_s = 0, CCCS kalır; A’ya I_t bas: i_x = −V_A/R1 ⇒ I_t = V_A/R2 + (1 + β)·V_A/R1 ⇒ R_th = 1/(1/4k + 2/2k) = ${k(Rth_test, 2)} kΩ ✓ (bağımlı kaynak olmasaydı R1‖R2 = ${k(par(2000, 4000), 2)} kΩ).`, `Yük: V_L = ${fmt(Voc_c, 2)} × 2/(${k(Rth_c, 2)} + 2) ≈ ${fmt(VL_c, 3)} V.`],
          answer: `V_oc = ${fmt(Voc_c, 2)} V, I_sc = ${mA(Isc_c, 0)} mA, R_th = ${k(Rth_c, 2)} kΩ; V_L ≈ ${fmt(VL_c, 2)} V`,
          verify: [[Rth_c, Rth_test, 0.0001], [Voc_c, 8, 0.0001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: `Bir öğrenci ders ağının R_th’sini “kaynağı kısa devre ettim, R1 ile R2 paralel: ${k(RTH_wrong, 2)} kΩ” diye buldu ve 10 kΩ yükte V_L’yi buna göre hesapladı. Hatayı bul, doğru sonucu ver ve hatanın yük gerilimine etkisini yorumla.`,
          solution: ['Hata: a ucu R1–R2 birleşimine **R3 üzerinden** bağlıdır; uçlardan içeri bakınca R3, R1‖R2 ile **seridir**. Öğrenci seri R3’ü unuttu.', `Doğrusu: R_th = 2,2 + ${k(RTH_wrong, 3)} ≈ ${k(RTH, 3)} kΩ.`, `Hatalı hesap: V_L = ${fmt(VTH, 3)} × 10/(${k(RTH_wrong, 3)} + 10) ≈ ${fmt((VTH * 10000) / (RTH_wrong + 10000), 3)} V; doğru: ≈ ${fmt(VL10, 3)} V.`, `Fark ≈ ${fmt(((VTH * 10000) / (RTH_wrong + 10000) - VL10) * 1000, 0)} mV (%${fmt((((VTH * 10000) / (RTH_wrong + 10000)) / VL10 - 1) * 100, 1)}): R_th küçük bulununca kaynak olduğundan “sert” görünür ve yük gerilimi fazla tahmin edilir.`],
          answer: `Seri R3 unutulmuş; R_th ≈ ${k(RTH, 2)} kΩ olmalı, V_L ≈ ${fmt(VL10, 2)} V.`,
        },
        {
          kind: 'tasarim', diff: 3,
          q: '5 V beslemeden 2,5 V referans üreten eşit dirençli bir bölücü tasarla. İsterler: 10 kΩ yük bağlıyken çıkış en az 2,40 V olsun; bölücünün kendi akımı 5 mA’yı geçmesin. E12 serisinden (… 470, 560, 680, 820, 1000 …) değer seç ve Thevenin eşdeğeriyle doğrula.',
          given: ['V_s = 5 V', 'R_L = 10 kΩ, V_L ≥ 2,40 V', 'I_bölücü ≤ 5 mA', 'R1 = R2 = R'],
          hint: 'Eşit dirençli bölücü: V_th = 2,5 V, R_th = R/2.',
          solution: ['Thevenin: V_th = 2,5 V, R_th = R‖R = R/2.', `Yük şartı: 2,5·10k/(R/2 + 10k) ≥ 2,40 ⇒ R/2 ≤ ${fmt(R_maxRef / 2, 0)} Ω ⇒ R ≤ ${fmt(R_maxRef, 0)} Ω.`, 'Akım şartı: 5/(2R) ≤ 5 mA ⇒ R ≥ 500 Ω.', `E12’de 560 Ω, 680 Ω ve 820 Ω aralıkta; 680 Ω seçilir (iki sınıra da pay bırakır). R_th = 340 Ω, V_L = 2,5 × 10k/10,34k ≈ ${fmt(VL_ref, 3)} V ✓; bölücü akımı 5/1,36k ≈ ${mA(I_div, 2)} mA ✓.`, 'Gerekçe: daha küçük R yükü daha iyi taşır ama akımı (ve gücü) artırır; daha büyük R akımı azaltır ama R_th büyür ve yük gerilimi düşer. Yük daha da değişkense bölücüye op-amp tampon eklenir.'],
          answer: `R1 = R2 = 680 Ω: V_L ≈ ${fmt(VL_ref, 2)} V, I ≈ ${mA(I_div, 1)} mA`,
          verify: [[VL_ref, VL_ref_full, 0.0001], [R_maxRef, 833.3, 0.001]],
        },
      ],
    },

    // ============================================================ 14.5
    {
      id: 'l14-maxguc',
      intro: [
        { h: 'Yük gücü' },
        { p: 'Thevenin eşdeğeri V_th, R_th olan **sabit** bir kaynağa R_L yükü bağlansın. R_L = 0’da akım en büyüktür ama yük gerilimi sıfırdır; R_L → ∞’da gerilim en büyüktür ama akım sıfırdır: iki uçta da P_L = 0. Arada bir maksimum vardır.' },
        { formula: 'P_L = V_th² · R_L / (R_th + R_L)²\ndP_L/dR_L = V_th² · (R_th − R_L) / (R_th + R_L)³ = 0  ⇒  R_L = R_th\nP_max = V_th² / (4·R_th)', where: 'Türev R_L < R_th’de pozitif, R_L > R_th’de negatif: tek kritik nokta bir maksimumdur.' },
        { fig: pFig, caption: 'V_th = 10 V, R_th = 1 kΩ: güç 1 kΩ’da en büyük (25 mW); verim R_L ile artmayı sürdürür.' },
        { h: 'Verim ve oran biçimi' },
        { formula: 'k = R_L / R_th:    P_L / P_max = 4k / (1 + k)²      η = k / (1 + k)', where: 'R_L = R_th’de verim %50: üretilen gücün yarısı iç dirençte ısıya döner. k ile 1/k aynı güç oranını verir; eğri tepede çok düzdür.' },
        { table: { head: ['k', 'P_L / P_max', 'η'], rows: [0.25, 0.5, 1, 2, 4, 10].map((x) => [fmt(x, 2), `%${fmt(ratio(x) * 100, 1)}`, `%${fmt((x / (1 + x)) * 100, 1)}`]) } },
        { table: { head: ['Uygulama', 'Hedef', 'Neden'], rows: [['Anten, RF, ses', 'Empedans uydurma (R_L = R_th)', 'Zayıf sinyalden en çok güç'], ['Şebeke, güç kaynağı, akü', 'R_L ≫ R_th', 'Verim, düşük kayıp'], ['Güneş paneli', 'MPPT', 'Değişen çalışma noktasında en büyük güç']] } },
        { h: 'AC: eşlenik uydurma' },
        { p: 'Kaynak empedansı Z_th = R_th + jX_th ise en büyük ortalama güç **Z_L = Z_th*** (karmaşık eşlenik) ile alınır ve P_max = |V_th|²/(4R_th) olur (RMS fazör). Yük yalnız direnç olabiliyorsa en iyisi **R_L = |Z_th|**’dir. Uyumsuzluğu tek sayıyla anlatmanın yolu Γ = (R_L − R_th)/(R_L + R_th): P_L/P_max = 1 − Γ².' },
        { box: 'mistake', text: '“Maksimum güç aktarımı = en verimli çalışma” sanmak: şebeke R_L = R_th’de çalışsaydı üretilen enerjinin yarısı hatlarda ısınırdı. Teoremi ters kullanmak da hatadır: **kaynağın** direncini seçebiliyorsan R_th = R_L değil, R_th’yi olabildiğince küçültmek yükün gücünü artırır; teorem kaynak sabitken yükün seçimi içindir.' },
      ],
      questions: [
        {
          kind: 'kavram', diff: 1,
          q: 'Sabit bir Thevenin kaynağına bağlanan yükün gücü R_L = 0’da ve R_L → ∞’da neden sıfırdır? Bu iki gözlem maksimum güç hakkında ne söyler?',
          solution: ['R_L = 0 (kısa devre): akım en büyüktür (V_th/R_th) ama yükün uçlarında gerilim yoktur: P = V·I = 0.', 'R_L → ∞ (açık devre): yük gerilimi V_th’ye ulaşır ama akım sıfırdır: P = 0.', 'P_L sürekli ve negatif olmayan bir fonksiyon olduğundan, iki uçta sıfırsa arada en az bir maksimumu vardır.', 'Türev bu maksimumun R_L = R_th’de olduğunu gösterir; orada akım ve gerilim, en büyük değerlerinin tam yarısıdır.'],
          answer: 'Birinde gerilim, ötekinde akım sıfırdır; bu yüzden güç arada bir yerde (R_L = R_th) en büyüktür.',
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Ders devresinde (V_th = 10 V, R_th = 1 kΩ) R_L = 220 Ω iken yük akımı, yük gerilimi ve yük gücü nedir?',
          given: ['V_th = 10 V', 'R_th = 1 kΩ', 'R_L = 220 Ω'],
          solution: [`I = 10/1220 ≈ ${mA(10 / 1220, 3)} mA.`, `V_L = I·R_L ≈ ${fmt((10 * 220) / 1220, 3)} V.`, `P_L = V_L·I ≈ ${fmt(P220_vi * 1000, 2)} mW (formülle: 100 × 220/1220² ≈ ${fmt(P220 * 1000, 2)} mW).`],
          answer: `I ≈ ${mA(10 / 1220)} mA, V_L ≈ ${fmt((10 * 220) / 1220, 2)} V, P_L ≈ ${fmt(P220 * 1000, 2)} mW`,
          verify: [[P220, P220_vi, 0.0001]],
        },
        {
          kind: 'hesap', diff: 1,
          q: 'Bu kaynaktan (10 V, 1 kΩ) alınabilecek en büyük güç nedir? V_th = 12 V, R_th = 4 Ω olan bir akü modeli için aynı soruyu yanıtla.',
          solution: [`P_max = V_th²/(4R_th) = 100/4000 = ${fmt(PMAX * 1000, 1)} mW (R_L = 1 kΩ).`, `Akü modeli: 144/16 = ${fmt(144 / 16, 1)} W (R_L = 4 Ω). Not: gerçek bir akü bu noktada çalıştırılmaz; verim %50’dir ve akü aşırı ısınır.`],
          answer: `${fmt(PMAX * 1000, 0)} mW; ${fmt(144 / 16, 0)} W`,
          verify: [[PMAX, PL(10, 1000, 1000), 0.0001], [144 / 16, PL(12, 4, 4), 0.0001]],
        },
        {
          kind: 'turetme', diff: 2,
          q: 'P_L = V_th²·R_L/(R_th + R_L)² ifadesinin R_L’ye göre türevini al; tek kritik noktanın R_L = R_th olduğunu ve bunun bir maksimum olduğunu göster. P_max ve bu noktadaki verimi bul.',
          hint: 'Bölüm kuralını uygula ve payı (R_th + R_L) ile sadeleştir.',
          solution: ['Bölüm kuralı: dP_L/dR_L = V_th²·[(R_th + R_L)² − R_L·2(R_th + R_L)]/(R_th + R_L)⁴.', 'Payı (R_th + R_L) ile sadeleştir: dP_L/dR_L = V_th²·(R_th + R_L − 2R_L)/(R_th + R_L)³ = V_th²·(R_th − R_L)/(R_th + R_L)³.', 'Sıfır: R_L = R_th (paydanın pozitif olduğu tek nokta).', 'İşaret: R_L < R_th iken türev > 0 (güç artar), R_L > R_th iken < 0 (güç azalır) ⇒ maksimum.', 'Yerine koy: P_max = V_th²·R_th/(2R_th)² = V_th²/(4R_th).', 'Verim: η = P_L/P_kaynak = I²R_L/(I²(R_th + R_L)) = R_L/(R_th + R_L) = 1/2 ⇒ %50.'],
          answer: 'dP/dR_L = V_th²(R_th − R_L)/(R_th + R_L)³ ⇒ R_L = R_th (maksimum), P_max = V_th²/(4R_th), η = %50.',
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Ders kaynağına (10 V, 1 kΩ) R_L = 10 kΩ bağlanırsa yük gücü ve verim ne olur? Maksimum güç noktasıyla karşılaştır.',
          given: ['V_th = 10 V', 'R_th = 1 kΩ', 'R_L = 10 kΩ'],
          solution: [`P_L = 100 × 10000/11000² ≈ ${fmt(P10k * 1000, 2)} mW.`, `η = 10/11 ≈ %${fmt(eta10k * 100, 1)}.`, `P_L/P_max = ${fmt(P10k * 1000, 2)}/25 ≈ %${fmt((P10k / PMAX) * 100, 1)} (k = 10: 4k/(1 + k)² ile aynı).`, 'Yorum: güç üçte birine iner ama verim %50’den %91’e çıkar. Güç sistemleri bu yüzden R_L ≫ R_th’de çalışır.'],
          answer: `P_L ≈ ${fmt(P10k * 1000, 1)} mW, η ≈ %${fmt(eta10k * 100, 0)}`,
          verify: [[P10k / PMAX, ratio(10), 0.0001]],
        },
        {
          kind: 'hesap', diff: 2,
          q: 'Bir sinyal üreteci V_th = 2 V (RMS), R_th = 50 Ω. Uçlarına 100 Ω’luk yük bağlanıyor. Yük gücü, alınabilecek en büyük güç, güç oranı ve verim nedir?',
          given: ['V_th = 2 V', 'R_th = 50 Ω', 'R_L = 100 Ω'],
          solution: [`I = 2/150 ≈ ${mA(2 / 150, 2)} mA; P_L = I²·R_L ≈ ${fmt(P_ex * 1000, 2)} mW.`, `P_max = 4/(4 × 50) = ${fmt(Pmax_ex * 1000, 1)} mW.`, `Oran: %${fmt((P_ex / Pmax_ex) * 100, 1)} (k = 2: 4·2/9).`, `Verim: 100/150 = %${fmt((100 / 150) * 100, 1)}.`],
          answer: `P_L ≈ ${fmt(P_ex * 1000, 2)} mW, P_max = ${fmt(Pmax_ex * 1000, 0)} mW (%${fmt((P_ex / Pmax_ex) * 100, 1)}), η ≈ %${fmt((100 / 150) * 100, 1)}`,
          verify: [[P_ex / Pmax_ex, ratio(2), 0.0001]],
        },
        {
          kind: 'turetme', diff: 3,
          q: 'Göster ki P_L/P_max = 4k/(1 + k)² = 1 − Γ²; burada k = R_L/R_th ve Γ = (R_L − R_th)/(R_L + R_th). k ile 1/k’nin aynı güç oranını verdiğini kanıtla ve VSWR = 1,5 için güç kaybını hesapla.',
          solution: ['P_L/P_max = [V²R_L/(R_th + R_L)²]/[V²/(4R_th)] = 4R_thR_L/(R_th + R_L)². Pay ve paydayı R_th² ile böl: 4k/(1 + k)².', 'Γ = (k − 1)/(k + 1) ⇒ 1 − Γ² = [(k + 1)² − (k − 1)²]/(k + 1)² = 4k/(k + 1)² ✓.', 'k → 1/k: 4(1/k)/(1 + 1/k)² = 4k/(k + 1)² (pay ve paydayı k² ile çarp): aynı. Γ yalnız işaret değiştirir, Γ² aynı kalır.', `VSWR = (1 + |Γ|)/(1 − |Γ|) = 1,5 ⇒ |Γ| = 0,2 ⇒ P_L/P_max = 1 − 0,04 = %${fmt((1 - 0.04) * 100, 0)}; kayıp −10·log₁₀(0,96) ≈ ${fmt(-10 * Math.log10(0.96), 2)} dB.`],
          answer: `4k/(1 + k)² = 1 − Γ²; k ve 1/k aynı oranı verir; VSWR 1,5’te %4 (≈ ${fmt(-10 * Math.log10(0.96), 2)} dB) kayıp.`,
          verify: [[ratio(1.5), 1 - 0.2 ** 2, 0.0001], [ratio(1 / 1.5), ratio(1.5), 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'R_th = 1 kΩ’luk bir kaynaktan en büyük gücün en az %90’ını almak istiyorsun. R_L hangi aralıkta olmalıdır? Aralığın iki ucunun çarpımı hakkında ne söylersin?',
          given: ['P_L/P_max = 4k/(1 + k)² ≥ 0,9', 'R_th = 1 kΩ'],
          hint: '4k ≥ 0,9(1 + k)² eşitsizliğini ikinci derece denklem olarak çöz.',
          solution: ['4k ≥ 0,9(1 + 2k + k²) ⇒ 0,9k² − 2,2k + 0,9 ≤ 0.', `Kökler: k = [2,2 ± √(4,84 − 3,24)]/1,8 ⇒ k₁ ≈ ${fmt(kLo, 4)}, k₂ ≈ ${fmt(kHi, 4)}.`, `R_L ∈ [${fmt(kLo * 1000, 0)} Ω, ${fmt(kHi * 1000, 0)} Ω].`, 'Köklerin çarpımı c/a = 0,9/0,9 = 1: k₁·k₂ = 1, yani aralık R_th etrafında logaritmik olarak simetriktir (k ve 1/k aynı oranı verir).'],
          answer: `≈ ${fmt(kLo * 1000, 0)} Ω ile ${fmt(kHi * 1000, 0)} Ω arası; uçların çarpımı R_th²`,
          verify: [[ratio(kLo), 0.9, 0.0001], [kLo * kHi, 1, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: '14.4’teki kara kutudan (12 V, R1 = 4,7 kΩ, R2 = 10 kΩ, R3 = 2,2 kΩ) en çok güç alan yük kaç ohm, bu güç kaç mW? Bu durumda 12 V kaynağın ürettiği gücün yüzde kaçı yüke gider?',
          given: [`V_th ≈ ${fmt(VTH, 3)} V`, `R_th ≈ ${k(RTH, 3)} kΩ`],
          solution: [`En iyi yük R_L = R_th ≈ ${k(RTH, 2)} kΩ; P_max = V_th²/(4R_th) ≈ ${fmt(PMAX_TH * 1000, 3)} mW.`, `Gerçek ağın içi: birleşim düğümü V_x ≈ ${fmt(vxM, 3)} V; yük akımı ≈ ${mA(IL_M, 4)} mA (yük gücü I²R_L ≈ ${fmt(P_full * 1000, 3)} mW ✓).`, `Kaynaktan çekilen akım (12 − V_x)/4,7k ≈ ${mA(Isrc_M, 4)} mA; kaynak gücü ≈ ${fmt(TH.V * Isrc_M * 1000, 2)} mW.`, `Oran ≈ %${fmt(share * 100, 1)}: “%50 verim” eşdeğer devre için geçerlidir; gerçek ağda R2’den sürekli akan akım gibi ek kayıplar vardır.`],
          answer: `R_L ≈ ${k(RTH, 2)} kΩ, P_max ≈ ${fmt(PMAX_TH * 1000, 2)} mW; yüke giden pay ≈ %${fmt(share * 100, 1)}`,
          verify: [[PMAX_TH, P_full, 0.0001]],
        },
        {
          kind: 'yorum', diff: 2,
          q: 'Bir öğrenci “elektrik şebekesi de evlerimize en çok gücü aktarmak için yük direncini hat direncine eşitlemeli” diyor. Bu görüşü değerlendir; anten ve güneş paneli örnekleriyle karşılaştır.',
          solution: ['Maksimum güç aktarımında verim %50’dir: üretilen gücün yarısı kaynak ve hat direncinde ısıya döner. Şebekede bu kabul edilemez: santral iki kat yakıt yakar, hatlar aşırı ısınır, yük gerilimi yarıya düşer.', 'Şebekede hedef verimdir: R_L ≫ R_th (hat ve trafo dirençleri yükten çok küçük); gerilim düşümü yüzde birkaçla sınırlıdır.', 'Anten/RF: sinyal gücü mikrovat düzeyindedir, enerji maliyeti önemsizdir; amaç zayıf sinyalden en çok gücü almaktır ⇒ empedans uydurulur (ayrıca hat yansımalarını önler).', 'Güneş paneli: panelin V–I eğrisi doğrusal değildir; MPPT denetleyicisi çalışma noktasını sürekli ayarlayarak en büyük güç noktasında tutar.', 'Örnek tam cevap: “Yanlış; şebekede verim önceliklidir (R_L ≫ R_th). Uydurma, enerjinin değil sinyal gücünün değerli olduğu yerlerde yapılır.”'],
          answer: 'Yanlış: %50 verim şebekede kabul edilemez; uydurma yalnız sinyal gücünün değerli olduğu (RF, ses) ya da MPPT gibi durumlarda yapılır.',
        },
        {
          kind: 'tasarim', diff: 3,
          q: 'İç direnci 600 Ω olan bir sensör kaynağı için yük direnci seçeceksin. İsterler: yük gücü en az P_max’ın %75’i, verim en az %70. Uygun k = R_L/R_th aralığını bul, E12 serisinden (… 1,2k, 1,5k, 1,8k, 2,2k …) bir değer seç ve seçimini doğrula.',
          given: ['R_th = 600 Ω', 'P_L/P_max ≥ 0,75', 'η ≥ 0,70'],
          solution: [`Verim: k/(1 + k) ≥ 0,7 ⇒ k ≥ 0,7/0,3 ≈ ${fmt(kEtaMin, 3)}.`, 'Güç: 4k/(1 + k)² ≥ 0,75 ⇒ 0,75k² − 2,5k + 0,75 ≤ 0 ⇒ 1/3 ≤ k ≤ 3.', `Kesişim: ${fmt(kEtaMin, 3)} ≤ k ≤ ${kPmax} ⇒ R_L ∈ [${fmt(kEtaMin * RTHd, 0)} Ω, ${fmt(kPmax * RTHd, 0)} Ω].`, `E12’de bu aralıkta 1,5 kΩ (ve 1,8 kΩ, üst sınırda) var; 1,5 kΩ seçilir (k = ${fmt(kd, 1)}): η = %${fmt(etad * 100, 1)} ✓, P_L/P_max = %${fmt(Pd * 100, 1)} ✓. İki sınıra da pay bırakır; 1,8 kΩ güç sınırında (%75,0) kalır ve tolerans payı yoktur.`, 'Gerekçe: iki ister çelişir (verim k’yi büyütmek, güç k’yi 1’e yaklaştırmak ister); tasarım kesişim aralığında, toleranslara karşı ortaya yakın bir değerle yapılır.'],
          answer: `k ∈ [${fmt(kEtaMin, 2)}; 3] ⇒ R_L = 1,5 kΩ: η ≈ %${fmt(etad * 100, 1)}, P_L/P_max ≈ %${fmt(Pd * 100, 1)}`,
          verify: [[etad, 1500 / 2100, 0.0001], [ratio(kPmax), 0.75, 0.0001]],
        },
        {
          kind: 'hesap', diff: 3,
          q: 'AC bir kaynağın Thevenin empedansı Z_th = 50 + j30 Ω, |V_th| = 2 V (RMS). (a) En büyük ortalama gücü veren yük empedansı ve bu güç nedir? (b) Yük yalnız saf direnç olabiliyorsa en iyi R_L ve güç nedir?',
          given: ['Z_th = 50 + j30 Ω', '|V_th| = 2 V RMS'],
          solution: ['(a) P_L = |V|²R_L/[(R_th + R_L)² + (X_th + X_L)²]. X_L = −30 Ω reaktansı iptal eder; ardından R_L = R_th. Z_L = Z_th* = 50 − j30 Ω.', `P_max = |V|²/(4R_th) = 4/200 = ${fmt(Pac * 1000, 1)} mW.`, `(b) X_L = 0 zorunlu: dP/dR_L = 0 ⇒ R_L² = R_th² + X_th² ⇒ R_L = |Z_th| = √(50² + 30²) ≈ ${fmt(RLabs, 2)} Ω.`, `P = 4 × ${fmt(RLabs, 2)}/[(50 + ${fmt(RLabs, 2)})² + 30²] ≈ ${fmt(Pres * 1000, 2)} mW (eşlenik uydurmanın %${fmt((Pres / Pac) * 100, 1)}’i).`],
          answer: `(a) Z_L = 50 − j30 Ω, ${fmt(Pac * 1000, 0)} mW; (b) R_L ≈ ${fmt(RLabs, 1)} Ω, ≈ ${fmt(Pres * 1000, 2)} mW`,
          verify: [[RLabs, bestR, 0.001], [Pres, bestP, 0.0001]],
        },
        {
          kind: 'kavram', diff: 2,
          q: 'Bir ses yükseltecinin çıkış direncini (R_th) tasarımcı seçebiliyor; hoparlör 8 Ω. Hoparlöre en çok gücü vermek için R_th = 8 Ω mu seçilmelidir? Maksimum güç aktarımı teoreminin hangi koşul için geçerli olduğunu açıkla.',
          solution: ['Teorem **kaynak sabitken** yükün seçimi içindir: verilen V_th ve R_th için hangi R_L en çok gücü alır?', 'Burada yük (8 Ω) sabit, değişken R_th’dir. P_L = V_th²·R_L/(R_th + R_L)² ifadesi R_th azaldıkça monoton artar; en büyük değer R_th = 0’dadır.', 'Bu yüzden ses yükselteçlerinin çıkış direnci hoparlörden çok küçük tutulur (yüksek “damping factor”): hem güç hem verim artar, hem de hoparlör daha iyi denetlenir.', 'Örnek tam cevap: “Hayır; R_th’yi olabildiğince küçük seç. R_L = R_th kuralı yalnız kaynak verilmişken yük seçilirken geçerlidir.”'],
          answer: 'Hayır: yük sabitken R_th’yi küçültmek gücü artırır (R_th = 0 en iyisi); teorem kaynak sabitken yük seçimi içindir.',
        },
      ],
    },
  ],
};
