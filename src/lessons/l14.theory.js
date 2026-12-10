// Seviye 14 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l14.js içindedir.
import { sketch, sym, plot, ARROW_DEF } from './kit.js';
import { par, N, VA, VB, M, I1, I2, S, i3a, i3b, TH, VTH, RTH } from './l14.js';

// ---------------------------------------------------------------- konu anlatımı yardımcıları
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',').replace('-', '−');

const mA = (i, d = 2) => fmt(i * 1000, d);

/** n×n doğrusal sistem A·x = b: kısmi pivotlamalı Gauss eliminasyonu (örnek sayılarını üretmek için) */
function solveN(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < n; i++) {
      const f = M[i][k] / M[k][k];
      for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

// 14.1 örnekleri
const D1 = { Vs: 10, R1: 2000, R2: 3000, Is: 0.002 };

const D1_VA = (D1.Vs / D1.R1 + D1.Is) / (1 / D1.R1 + 1 / D1.R2);

const D2 = { ...N, R2: 1000 };

const [D2_VA, D2_VB] = solveN(
  [[1 / D2.R1 + 1 / D2.R2 + 1 / D2.R3, -1 / D2.R3], [-1 / D2.R3, 1 / D2.R3 + 1 / D2.R4 + 1 / D2.R5]],
  [D2.V1 / D2.R1, D2.V2 / D2.R5],
);

const D2_I3 = (D2_VA - D2_VB) / D2.R3;

const D3 = { Vs: 12, R1: 1000, R2: 2000, R3: 4000, Vx: 4 };

const [D3_VA, D3_VB] = solveN([[1 / D3.R1 + 1 / D3.R2, 1 / D3.R3], [1, -1]], [D3.Vs / D3.R1, D3.Vx]);

const D3_IS = D3_VB / D3.R3;

// 14.2 örnekleri
const C1 = { Va: 9, Vb: 3, Ra: 1000, Rb: 2000 };

const C1_I = (C1.Va - C1.Vb) / (C1.Ra + C1.Rb);

const C2_V2 = 8;

const [C2_I1, C2_I2] = solveN([[M.R1 + M.R3, -M.R3], [-M.R3, M.R2 + M.R3]], [M.V1, -C2_V2]);

const C3 = { V: 12, R1: 1000, R2: 2000, R3: 1000, R4: 2000, R5: 2000 };

const C3_R = [[C3.R1 + C3.R2, -C3.R2, 0], [-C3.R2, C3.R2 + C3.R3 + C3.R4, -C3.R4], [0, -C3.R4, C3.R4 + C3.R5]];

const [C3_I1, C3_I2, C3_I3] = solveN(C3_R, [C3.V, 0, 0]);

// 14.3 örnekleri
const P1 = { Vs: 10, R1: 2000, R2: 3000, Is: 0.002 };

const P1_a = (P1.Vs * P1.R2) / (P1.R1 + P1.R2);

const P1_b = P1.Is * par(P1.R1, P1.R2);

const P2 = { V1: 9, V2: 9 };

const P2_a = (P2.V1 / (S.R1 + par(S.R2, S.R3))) * (S.R2 / (S.R2 + S.R3));

const P2_b = (P2.V2 / (S.R2 + par(S.R1, S.R3))) * (S.R1 / (S.R1 + S.R3));

const P2_node = (P2.V1 / S.R1 + P2.V2 / S.R2) / (1 / S.R1 + 1 / S.R2 + 1 / S.R3);

 // doğrudan düğüm çözümü
const P3_true = (P2_a + P2_b) ** 2 * S.R3;

const P3_wrong = (P2_a ** 2 + P2_b ** 2) * S.R3;

// 14.4 örnekleri
const T1 = { V: 9, R1: 1000, R2: 2000, RL: 1000 };

const T1_VTH = (T1.V * T1.R2) / (T1.R1 + T1.R2);

const T1_RTH = par(T1.R1, T1.R2);

const T1_ISC = T1_VTH / T1_RTH;

const T1_VL = (T1_VTH * T1.RL) / (T1_RTH + T1.RL);

const T2_RL = 4700;

const T2_VL = (VTH * T2_RL) / (RTH + T2_RL);

const T2_VX = (TH.V / TH.R1) / (1 / TH.R1 + 1 / TH.R2 + 1 / (TH.R3 + T2_RL));

 // tüm devre çözümüyle sağlama
const T2_VLfull = (T2_VX * T2_RL) / (TH.R3 + T2_RL);

const B = { V: 12, R1: 1000, R2: 2000, R3: 2000, R4: 1000, Rg: 500 };

const B_VTH = (B.V * B.R2) / (B.R1 + B.R2) - (B.V * B.R4) / (B.R3 + B.R4);

const B_RTH = par(B.R1, B.R2) + par(B.R3, B.R4);

const B_IG = B_VTH / (B_RTH + B.Rg);

const [B_VA, B_VB] = solveN(
  [[1 / B.R1 + 1 / B.R2 + 1 / B.Rg, -1 / B.Rg], [-1 / B.Rg, 1 / B.R3 + 1 / B.R4 + 1 / B.Rg]],
  [B.V / B.R1, B.V / B.R3],
);

const B_IGfull = (B_VA - B_VB) / B.Rg;

// 14.5 örnekleri
const G1 = { V: 5, R: 50, RL: 75 };

const G1_I = G1.V / (G1.R + G1.RL);

const G1_P = G1_I ** 2 * G1.RL;

const G1_PMAX = G1.V ** 2 / (4 * G1.R);

const G2 = { V: 10, R: 1000, RL: 470 };

const G2_P = (G2.V ** 2 * G2.RL) / (G2.R + G2.RL) ** 2;

const G2_ETA = G2.RL / (G2.R + G2.RL);

const G3_PMAX = VTH ** 2 / (4 * RTH);

const G3_IL = VTH / (2 * RTH);

const G3_VX = VTH / 2 + G3_IL * TH.R3;

 // R1–R2 birleşim düğümü
const G3_IS = (TH.V - G3_VX) / TH.R1;

const G3_ETA = G3_PMAX / (TH.V * G3_IS);

const KS = [0.25, 0.5, 0.8, 1, 1.25, 2, 4, 10];

const nodeFig = sketch(
  `${sym.battery(30, 95, '12 V')}${sym.wire([[30, 70], [30, 30], [55, 30]])}${sym.resistor(80, 30, 'R1 1k')}${sym.wire([[105, 30], [150, 30]])}${sym.dot(150, 30)}${sym.text(150, 20, 'A', 'sk-p')}` +
    `${sym.resistor(150, 85, 'R2 2,2k', true)}${sym.wire([[150, 30], [150, 60]])}${sym.wire([[150, 110], [150, 150]])}` +
    `${sym.wire([[150, 30], [175, 30]])}${sym.resistor(200, 30, 'R3 1k')}${sym.wire([[225, 30], [260, 30]])}${sym.dot(260, 30)}${sym.text(260, 20, 'B', 'sk-p')}` +
    `${sym.resistor(260, 85, 'R4 4,7k', true)}${sym.wire([[260, 30], [260, 60]])}${sym.wire([[260, 110], [260, 150]])}` +
    `${sym.wire([[260, 30], [295, 30]])}${sym.resistor(320, 30, 'R5 1k')}${sym.wire([[345, 30], [370, 30], [370, 70]])}${sym.battery(370, 95, '9 V')}` +
    `${sym.wire([[30, 120], [30, 150], [370, 150], [370, 120]])}${sym.ground(200, 150)}`,
  400,
  175,
);

// ---------------------------------------------------------------- derinleşme (üniversite düzeyi)
const mS = (g, d = 2) => fmt(g * 1000, d);

// 14.1 derinleşme: bağımlı kaynak (VCCS) ve MNA
const DX = { Vs: 5, R1: 1000, R2: 10000, R3: 2000, R4: 4000, g: 0.2e-3 };

const DX_G = [
  [1 / DX.R1 + 1 / DX.R2 + 1 / DX.R3, -1 / DX.R3],
  [-1 / DX.R3 + DX.g, 1 / DX.R3 + 1 / DX.R4],
];

const [DX_VA, DX_VB] = solveN(DX_G, [DX.Vs / DX.R1, 0]);

const DX_DET = DX_G[0][0] * DX_G[1][1] - DX_G[0][1] * DX_G[1][0];

const DX_VBc = (DX_G[0][0] * 0 - DX_G[1][0] * (DX.Vs / DX.R1)) / DX_DET; // Cramer ile bağımsız sağlama

const DX_RTH = solveN(DX_G, [0, 1])[1]; // B’ye 1 A test akımı: V_B = R_th

const DX_RTH0 = par(DX.R4, DX.R3 + par(DX.R1, DX.R2));

// MNA: bilinmeyenler [V_S, V_A, V_B, j]; iletkenlikler mS, akım mA
const DX_G1 = 1000 / DX.R1;

const DX_MNA = [
  [DX_G1, -DX_G1, 0, 1],
  [-DX_G1, DX_G[0][0] * 1000, DX_G[0][1] * 1000, 0],
  [0, DX_G[1][0] * 1000, DX_G[1][1] * 1000, 0],
  [1, 0, 0, 0],
];

const DX_MNA_X = solveN(DX_MNA, [0, 0, 0, DX.Vs]);

const mnaCell = (v) => (v === 0 ? '0' : fmt(v, 2));

const DX_MNA_ROWS = DX_MNA.map((r, i) => [['S (kaynak +)', 'A', 'B', 'kaynak'][i], ...r.map(mnaCell), [0, 0, 0, DX.Vs].map((v) => mnaCell(v))[i]]);

// 14.2 derinleşme: akım kontrollü gerilim kaynağı (CCVS)
const CX = { Vs: 10, R1: 1000, R2: 3000, R3: 2000, r: 1000 };

const cxSolve = (r) => solveN([[CX.R1 + CX.R3, -CX.R3], [r - CX.R3, CX.R2 + CX.R3]], [CX.Vs, 0]);

const [CX_I1, CX_I2] = cxSolve(CX.r);

const cxRin = (r) => CX.R1 + CX.R3 - (CX.R3 * (CX.R3 - r)) / (CX.R2 + CX.R3); // kapalı biçim

const CX_RIN = CX.Vs / CX_I1;

const CX_P = {
  src: CX.Vs * CX_I1,
  R1: CX_I1 ** 2 * CX.R1,
  R3: (CX_I1 - CX_I2) ** 2 * CX.R3,
  R2: CX_I2 ** 2 * CX.R2,
  dep: CX.r * CX_I1 * CX_I2,
};

const CX_ROWS = [-8000, -5500, -2000, 0, 1000, 4000].map((r) => {
  const rin = cxRin(r);
  const sing = Math.abs(rin) < 1e-6;
  const note = sing ? 'det = 0: çözüm yok (tekil)' : rin < 0 ? 'negatif direnç: devre kaynağa güç verir' : r === 0 ? 'bağımlı kaynak yok' : 'pasif gibi davranır';
  return [fmt(r / 1000, 1), sing ? '0' : fmt(rin / 1000, 2), sing ? '∞' : fmt((CX.Vs / rin) * 1000, 2), note];
});

// 14.3 derinleşme: gücün süperpozisyonu ve bağımlı kaynaklı süperpozisyon
const SPW = { R: 1000, Ia: 3e-3, Ib: 2e-3, T: 0.02, n: 4000 };

const pavg = (fn) => (Array.from({ length: SPW.n }, (_, k) => fn(((k + 0.5) * SPW.T) / SPW.n) ** 2).reduce((a, b) => a + b, 0) / SPW.n) * SPW.R;

const W50 = 2 * Math.PI * 50;

const SPW_CASES = [
  ['DC + DC', (t) => SPW.Ia + SPW.Ib],
  ['DC + AC (50 Hz)', (t) => SPW.Ia + SPW.Ib * Math.SQRT2 * Math.sin(W50 * t)],
  ['AC 50 Hz + AC 150 Hz', (t) => SPW.Ia * Math.SQRT2 * Math.sin(W50 * t) + SPW.Ib * Math.SQRT2 * Math.sin(3 * W50 * t)],
  ['AC + AC, aynı frekans, Δφ = 60°', (t) => SPW.Ia * Math.SQRT2 * Math.sin(W50 * t) + SPW.Ib * Math.SQRT2 * Math.sin(W50 * t + Math.PI / 3)],
  ['AC + AC, aynı frekans, Δφ = 90°', (t) => SPW.Ia * Math.SQRT2 * Math.sin(W50 * t) + SPW.Ib * Math.SQRT2 * Math.sin(W50 * t + Math.PI / 2)],
];

const SPW_SUM = (SPW.Ia ** 2 + SPW.Ib ** 2) * SPW.R;

const SPW_ROWS = SPW_CASES.map(([name, fn]) => {
  const p = pavg(fn);
  const x = Math.abs(p - SPW_SUM) < 5e-8 ? 0 : p - SPW_SUM;
  return [name, fmt(SPW_SUM * 1000, 1), fmt(p * 1000, 1), fmt(x * 1000, 1)];
});

const SX = { V1: 10, Is: 3e-3, R1: 2000, R2: 4000, R3: 1000, R4: 2000, g: 0.25e-3 };

const sxG = (g) => [
  [1 / SX.R1 + 1 / SX.R2 + 1 / SX.R3, -1 / SX.R3],
  [-1 / SX.R3 - g, 1 / SX.R3 + 1 / SX.R4],
];

const SX_VB1 = solveN(sxG(SX.g), [SX.V1 / SX.R1, 0])[1];

const SX_VA1 = solveN(sxG(SX.g), [SX.V1 / SX.R1, 0])[0];

const SX_VB2 = solveN(sxG(SX.g), [SX.Is, 0])[1];

const SX_VA2 = solveN(sxG(SX.g), [SX.Is, 0])[0];

const SX_VB = solveN(sxG(SX.g), [SX.V1 / SX.R1 + SX.Is, 0])[1];

const SX_VBwrong = solveN(sxG(0), [SX.V1 / SX.R1 + SX.Is, 0])[1];

const SX_DET = sxG(SX.g)[0][0] * sxG(SX.g)[1][1] - sxG(SX.g)[0][1] * sxG(SX.g)[1][0];

// 14.4 derinleşme: akım kontrollü akım kaynağı (CCCS), ölçüm yüklemesi, iki yük yöntemi
const TX = { Vs: 12, R1: 4000, R2: 6000, beta: 2, RL: 2000 };

const TX_VOC = ((1 + TX.beta) * TX.R2 * TX.Vs) / (TX.R1 + (1 + TX.beta) * TX.R2);

const TX_IX = TX.Vs / TX.R1;

const TX_ISC = (1 + TX.beta) * TX_IX;

const TX_RTH = TX_VOC / TX_ISC;

const TX_RTHc = par(TX.R2, TX.R1 / (1 + TX.beta)); // test kaynağıyla bulunan bağımsız sonuç

const TX_VL = (TX_VOC * TX.RL) / (TX_RTH + TX.RL);

const TX_VLfull = ((1 + TX.beta) * TX.Vs) / TX.R1 / ((1 + TX.beta) / TX.R1 + 1 / TX.R2 + 1 / TX.RL);

const LOAD_ROWS = [1e3, 1e4, 1e5, 1e6].map((r) => [r >= 1e6 ? `${r / 1e6} MΩ` : `${r / 1e3} kΩ`, `%${fmt((100 * r) / (r + 1e6), r >= 1e5 ? 1 : 2)}`, `%${fmt((100 * r) / (r + 1e7), r >= 1e5 ? 1 : 3)}`, `%${fmt((100 * r) / (r + 1e9), 4)}`]);

const TL = { Ra: 1000, Va: 8, Rb: 3000, Vb: 9 };

const TL_RTH = (TL.Vb - TL.Va) / (TL.Va / TL.Ra - TL.Vb / TL.Rb);

const TL_VTH = TL.Va * (1 + TL_RTH / TL.Ra);

// 14.5 derinleşme: AC eşlenik uydurma, yansıma katsayısı
const GX = { V: 10, R: 30, X: 40 };

const GX_PMAX = GX.V ** 2 / (4 * GX.R);

const GX_RL = Math.hypot(GX.R, GX.X);

const gxP = (RL) => (GX.V ** 2 * RL) / ((GX.R + RL) ** 2 + GX.X ** 2);

const GX_P = gxP(GX_RL);

const GX_P30 = gxP(GX.R);

const GX_Pc = GX.V ** 2 / (2 * (GX.R + GX_RL)); // R_L = |Z_th| için kapalı biçim

const GAM_ROWS = [1, 1.5, 2, 3, 5, 10].map((k) => {
  const g = (k - 1) / (k + 1);
  return [fmt(k, 1), fmt(g, 3), fmt((1 + g) / (1 - g), 2), `%${fmt((400 * k) / (1 + k) ** 2, 1)}`, fmt(-10 * Math.log10(1 - g * g), 2)];
});

const DEEP14 = {
  dugum: {
    body: [
      { h: 'Derinleşme: bağımlı kaynaklar ve değiştirilmiş düğüm analizi (MNA)' },
      { p: 'Şimdiye kadarki devrelerde G matrisi **simetrik** (G_ij = G_ji) ve **köşegen baskın**dı: her satırda köşegen, köşegen dışı terimlerin mutlak değerleri toplamından küçük değildi. Yalnız dirençlerden oluşan bağlı bir ağda, en az bir düğüm referansa bir dirençle bağlıysa, bu iki özellik G’nin **pozitif tanımlı** olduğunu, yani sistemin her zaman tek bir çözümü bulunduğunu garanti eder. Fiziksel karşılığı açıktır: dirençlerde harcanan güç vᵀ·G·v her sıfırdan farklı gerilim dağılımı için pozitiftir; pasif ağ enerji üretemez.' },
      { p: 'Transistör ve op-amp gibi aktif elemanlar, devre modelinde **bağımlı kaynak** olarak görünür. Gerilim kontrollü akım kaynağı (VCCS, i = g·v_x) düğüm denklemine bir terim ekler; bu terim denetleyen gerilimin **sütununa** yazılır ve karşı satırda eşi yoktur. Matris simetrisini kaybeder; simetri, ağın **karşılıklılık** (reciprocity) özelliğinin ifadesidir ve aktif ağlarda geçerli değildir. Bağımlı kaynak enerji verebildiği için G artık pozitif tanımlı olmayabilir: giriş direnci negatif çıkabilir, det G = 0 olup çözüm hiç bulunmayabilir.' },
      { formula: 'VCCS: k → l düğümleri arasında i = g·(V_p − V_q)\nG_kp += g    G_kq −= g    G_lp −= g    G_lq += g', where: 'Akım k düğümünden çıkıp l düğümüne giriyor; denetleyen gerilim p–q arasında. Direnç damgasının (G_ii, G_jj artı; G_ij, G_ji eksi) simetrik olmayan genellemesidir.' },
      { p: 'Bağımsız gerilim kaynağı ise düğüm yönteminin zayıf noktasıdır: içinden geçen akım, uçlarındaki gerilimden hesaplanamaz. Süper düğüm elle çözümde işe yarar ama bilgisayar için kural dışı bir durumdur. **Değiştirilmiş düğüm analizi** (Modified Nodal Analysis, MNA) her gerilim kaynağının akımını ayrı bir bilinmeyen yapar ve kaynağın kendi denklemini (V_p − V_q = E) sisteme ek satır olarak koyar.' },
      { formula: '[ G  B ] [ v ]   [ i ]\n[ C  D ] [ j ] = [ e ]', where: 'v: n − 1 düğüm gerilimi; j: m gerilim kaynağının akımı; B ve C yalnız 0, +1, −1 içerir (bağımsız kaynaklarda C = Bᵀ, D = 0). Sistemin boyutu (n − 1 + m).' },
      { p: 'SPICE ailesindeki simülatörler bu yapıyı kullanır: her eleman kendi damgasını matrise basar; gerilim kaynakları ve bobinler (DC’de 0 V’luk kaynak gibi davranırlar) ek satır açar. Gerçek devrelerde matris çok **seyrek**tir: binlerce düğümlü bir devrede bile her satırda yalnız birkaç sıfır olmayan eleman bulunur ve seyrek LU ayrıştırması çözümü yoğun matrise göre kat kat hızlandırır. Aşağıdaki tablo Örnek 4’teki devrenin MNA sistemidir: bilinmeyenler V_S (kaynağın + ucu), V_A, V_B ve kaynak akımı j.' },
      { table: { head: ['Satır', 'V_S', 'V_A', 'V_B', 'j', '= sağ taraf'], rows: DX_MNA_ROWS } },
      { p: `İletkenlikler mS, j mA, sağ taraf mA (son satırda V). Çözüm: V_S = ${fmt(DX_MNA_X[0])} V, V_A ≈ ${fmt(DX_MNA_X[1])} V, V_B ≈ ${fmt(DX_MNA_X[2])} V, j ≈ ${fmt(DX_MNA_X[3])} mA (eksi işaret: akım kaynağın + ucundan dışarı çıkıyor, kaynak güç veriyor). V_A–V_B bloğu simetrik değil: VCCS’nin izi.` },
      { list: ['**Koşul sayısı:** 1 mΩ’luk kablo ile 10 MΩ’luk voltmetre aynı matristeyse iletkenlikler 10¹⁰ kat farklıdır. Pivot seçmeyen Gauss eliminasyonu bu durumda büyük yuvarlama hatası biriktirebilir; kısmi pivotlama (satır değiştirme) bunu büyük ölçüde giderir.', '**Yüzen düğüm:** referansa hiçbir iletken yolla bağlı olmayan bir düğüm (DC’de yalnız kondansatörlerle bağlı bir ara nokta gibi) G’yi tekil yapar. SPICE böyle bir devrede tekil matris hatası verir; pratik çözüm düğümü çok büyük bir dirençle (ör. 1 GΩ) toprağa bağlamaktır.', '**Gerilim kaynağı döngüsü:** yalnız ideal gerilim kaynaklarından oluşan bir döngü (ya da farklı değerli iki paralel ideal kaynak) MNA’yı tekil yapar; fiziksel olarak da çelişkilidir.'] },
      { example: { title: 'Örnek 4: bağımlı kaynaklı düğüm analizi ve test kaynağıyla R_th', q: `${DX.Vs} V kaynak R1 = 1 kΩ ile A düğümüne bağlı; A’dan toprağa R2 = 10 kΩ, A–B arasında R3 = 2 kΩ, B’den toprağa R4 = 4 kΩ var. Ayrıca B’den toprağa, değeri g·V_A olan bir VCCS akım çekiyor (g = ${mS(DX.g, 1)} mS; küçük sinyal transistör modelindeki g_m·v_be terimi gibi). (a) V_A ve V_B’yi bul. (b) B’den bakınca görülen Thevenin direncini bul ve bağımlı kaynak olmasaydı bulunacak değerle karşılaştır.`, steps: [`İletkenlikler (mS): G1 = ${mS(1 / DX.R1, 1)}, G2 = ${mS(1 / DX.R2, 1)}, G3 = ${mS(1 / DX.R3, 1)}, G4 = ${mS(1 / DX.R4, 2)}. A satırı: (G1 + G2 + G3)·V_A − G3·V_B = G1·V_s → ${mS(DX_G[0][0], 1)}·V_A − ${mS(-DX_G[0][1], 1)}·V_B = ${fmt(DX.Vs / DX.R1 * 1000, 0)} (mA).`, `B satırı: (V_B − V_A)·G3 + V_B·G4 + g·V_A = 0 → (−${mS(1 / DX.R3, 1)} + ${mS(DX.g, 1)})·V_A + ${mS(DX_G[1][1], 2)}·V_B = 0. VCCS terimi V_A sütununa yazıldı; matris artık simetrik değil (G_AB = −${mS(-DX_G[0][1], 1)}, G_BA = −${mS(-DX_G[1][0], 1)}).`, `Determinant (mS²): ${mS(DX_G[0][0], 1)} · ${mS(DX_G[1][1], 2)} − (−${mS(-DX_G[0][1], 1)})·(−${mS(-DX_G[1][0], 1)}) = ${fmt(DX_DET * 1e6, 2)}. Cramer: V_A = ${fmt(DX.Vs / DX.R1 * 1000, 0)} · ${mS(DX_G[1][1], 2)} / ${fmt(DX_DET * 1e6, 2)} ≈ ${fmt(DX_VA)} V, V_B = ${mS(-DX_G[1][0], 1)} · ${fmt(DX.Vs / DX.R1 * 1000, 0)} / ${fmt(DX_DET * 1e6, 2)} ≈ ${fmt(DX_VB)} V.`, `(b) Bağımsız kaynağı sıfırla (V_s → kısa devre) ama VCCS’yi **yerinde bırak**. B’ye 1 mA test akımı bas: sağ taraf [0; 1 mA]. V_B = ${mS(DX_G[0][0], 1)} · 1 / ${fmt(DX_DET * 1e6, 2)} ≈ ${fmt(DX_RTH / 1000)} V → R_th = V_B / I_test ≈ ${fmt(DX_RTH / 1000)} kΩ.`, `Bağımlı kaynak olmasaydı: R_th = R4 ‖ (R3 + R1‖R2) = 4k ‖ ${fmt((DX.R3 + par(DX.R1, DX.R2)) / 1000)}k ≈ ${fmt(DX_RTH0 / 1000)} kΩ. VCCS, V_A ile orantılı ek akım çektiği için B düğümünü “sertleştirir” ve R_th küçülür.`], result: `V_A ≈ ${fmt(DX_VA)} V, V_B ≈ ${fmt(DX_VB)} V; R_th(B) ≈ ${fmt(DX_RTH / 1000)} kΩ (bağımlı kaynaksız ${fmt(DX_RTH0 / 1000)} kΩ). Test kaynağı yöntemi, bağımlı kaynaklı ağlarda R_th bulmanın güvenli yoludur.`, verify: [DX_VB, DX_VBc, 1e-6] } },
      { box: 'design', title: 'R-2R merdiven DAC', text: '4 bitlik bir R-2R merdiven DAC tasarla: referans 5,00 V, çıkış 0–4,6875 V (LSB = 312,5 mV), çıkışa 100 kΩ giriş dirençli bir ADC bağlanacak. **İsterler:** her kodda çıkış hatası ±½ LSB’den küçük; referanstan çekilen akım 1 mA’yı geçmesin. **Kısıtlar:** dirençler %1 toleranslı, değerler E96 serisinden. **İpucu:** düğüm denklemlerini bir kez sembolik kur ve merdivenin her düğümünden sağa bakan direncin 2R‖2R = R olduğunu göster. Sonra iki hatayı ayrı ayrı hesapla: çıkışın Thevenin direnci (R) ile 100 kΩ yükün oluşturduğu kazanç hatası ve en kötü durum tolerans hatası (en anlamlı bitin dirençleri en etkilidir).' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: düğüm ve göz analizi, bağımlı kaynaklar. Alexander–Sadiku, *Fundamentals of Electric Circuits*: analiz yöntemleri ve bilgisayarla devre çözümü. Vlach–Singhal, *Computer Methods for Circuit Analysis and Design*: değiştirilmiş düğüm analizi (MNA), eleman damgaları ve seyrek matris yöntemleri.' },
    ],
    recap: 'Bağımlı kaynak G’nin simetrisini bozar; MNA gerilim kaynaklarının akımını da bilinmeyen yapar: (n − 1 + m) boyutlu sistem.',
    check: [
      { q: 'Devrede bir VCCS varsa düğüm iletkenlik matrisi neden simetrik olmaktan çıkar?', a: 'VCCS’nin akımı bir düğümün satırına yazılırken denetleyen gerilimin sütununa girer; karşı düğümün satırında buna karşılık gelen terim yoktur. Simetri karşılıklılık (reciprocity) özelliğinin ifadesidir ve yalnız pasif dirençlerden oluşan ağlarda geçerlidir.' },
      { q: 'Referans dahil 6 düğümlü ve 2 bağımsız gerilim kaynaklı bir devrede MNA sisteminin boyutu nedir?', a: '(n − 1) + m = 5 + 2 = 7 bilinmeyen: 5 düğüm gerilimi ve 2 kaynak akımı.' },
    ],
  },
  cevre: {
    body: [
      { h: 'Derinleşme: graf kuramı, dualite ve bağımlı kaynaklar' },
      { p: 'Göz yönteminin genel biçimi graf kuramından gelir. Devreyi düğümler ve dallardan oluşan bir **graf** olarak düşün ve bir **ağaç** seç. Ağaçta olmayan her dal (**bağ**, link) ağaçla birlikte tek bir **temel döngü** kurar; b − n + 1 bağ olduğundan b − n + 1 bağımsız döngü vardır. Bu tanım düzlemsellik gerektirmez: göz yöntemi düzlemsel devrelere özgüdür ama **döngü analizi** (loop analysis) her devrede çalışır.' },
      { formula: 'Düğüm:  G = A · G_d · Aᵀ        Döngü:  R = B · R_d · Bᵀ', where: 'A: indirgenmiş düğüm–dal geliş matrisi ((n − 1) × b); B: temel döngü matrisi ((b − n + 1) × b); G_d ve R_d: dal iletkenliklerinin ve dirençlerinin köşegen matrisleri. Bu çarpım biçimi, bağımlı kaynak yokken G ve R’nin neden simetrik olduğunu doğrudan gösterir.' },
      { p: '**Dualite.** Düzlemsel bir devrenin göz denklemleri, başka bir devrenin düğüm denklemleriyle harfi harfine aynı olabilir; bu ikinci devreye **dual** denir. Karşılıklar: seri ↔ paralel, R ↔ G, L ↔ C, gerilim kaynağı ↔ akım kaynağı, göz akımı ↔ düğüm gerilimi, KGY ↔ KAY, kısa devre ↔ açık devre. Seri RLC’nin göz denklemi L·di/dt + R·i + (1/C)∫i dt = v(t), paralel GCL’nin düğüm denklemi C·dv/dt + G·v + (1/L)∫v dt = i(t) ile aynı biçimdedir. Bir devreyi çözdüysen dualini de çözmüş olursun.' },
      { p: '**Bağımlı kaynak.** Akım kontrollü gerilim kaynağı (CCVS, v = r·i_x) göz denklemine bir terim ekler. i_x göz akımları cinsinden yazılınca terim i_x’in bağlı olduğu sütuna düşer ve R matrisi simetrisini kaybeder. Aktif elemanın enerji verebilmesi şaşırtıcı sonuçlar doğurur: kaynaktan görülen direnç sıfır ya da negatif olabilir. Negatif direnç, osilatörlerin (tünel diyot, çapraz bağlı LC osilatör) temel fikridir.' },
      { steps: ['Bağımlı kaynağı önce bağımsız bir kaynak gibi denkleme yaz (ör. dolaşırken + ucundan girildiyse +r·i_x düşüm).', 'Denetleyen değişkeni göz akımları cinsinden ifade et (ör. i_x = I₁ ya da I₁ − I₂).', 'Terimi sol tarafa taşı ve katsayıları topla; matrisin artık simetrik olmadığını gör.', 'Çözümden sonra güç dengesini (Σ p = 0) kontrol et; bağımlı kaynağın gücü pozitif (alan) ya da negatif (veren) çıkabilir.'] },
      { table: { head: ['r (kΩ)', 'R_giriş (kΩ)', 'I₁ (mA)', 'Yorum'], rows: CX_ROWS } },
      { p: `Örnek 4’teki devrede CCVS’nin r katsayısı değişirken kaynaktan görülen direnç: R_giriş = R1 + R3 − R3·(R3 − r)/(R2 + R3) = ${fmt(cxRin(0) / 1000, 1)} kΩ + ${fmt(CX.R3 / (CX.R2 + CX.R3), 1)}·r. r < −${fmt(cxRin(0) / (CX.R3 / (CX.R2 + CX.R3)) / 1000, 1)} kΩ için direnç negatiftir.` },
      { example: { title: 'Örnek 4: CCVS’li iki gözlü devre ve güç dengesi', q: `${CX.Vs} V kaynak, R1 = 1 kΩ ve ortak kolda R3 = 2 kΩ sol gözü oluşturuyor. Sağ gözün dış kolunda R2 = 3 kΩ ve bir CCVS var: değeri v = r·i_x (r = 1 kΩ, i_x = R1’in akımı = I₁); sağ göz saat yönünde dolaşılırken CCVS’ye + ucundan girilir. (a) Göz akımlarını bul. (b) Kaynağın gördüğü giriş direncini bul. (c) Güç dengesini kontrol et.`, steps: [`Göz 1: (R1 + R3)·I₁ − R3·I₂ = ${CX.Vs} → ${fmt((CX.R1 + CX.R3) / 1000, 0)}k·I₁ − ${fmt(CX.R3 / 1000, 0)}k·I₂ = ${CX.Vs}.`, `Göz 2: R3·(I₂ − I₁) + R2·I₂ + r·I₁ = 0 → (r − R3)·I₁ + (R2 + R3)·I₂ = 0 → −${fmt((CX.R3 - CX.r) / 1000, 0)}k·I₁ + ${fmt((CX.R2 + CX.R3) / 1000, 0)}k·I₂ = 0. R matrisinin köşegen dışı terimleri −2k ve −1k: simetri bozuldu.`, `İkinci denklemden I₂ = I₁·(R3 − r)/(R2 + R3) = I₁/${fmt((CX.R2 + CX.R3) / (CX.R3 - CX.r), 0)}. Birinciye koy: I₁ ≈ ${mA(CX_I1)} mA, I₂ ≈ ${mA(CX_I2)} mA.`, `Giriş direnci: R_giriş = V/I₁ ≈ ${fmt(CX_RIN / 1000)} kΩ. CCVS olmasaydı R1 + R3‖R2 = ${fmt((CX.R1 + par(CX.R2, CX.R3)) / 1000)} kΩ olurdu.`, `Güç dengesi (mW): kaynak verir ${fmt(CX_P.src * 1000)}; R1 ${fmt(CX_P.R1 * 1000)}, R3 ${fmt(CX_P.R3 * 1000)}, R2 ${fmt(CX_P.R2 * 1000)}, CCVS (akım + uçtan giriyor, alır) r·I₁·I₂ ≈ ${fmt(CX_P.dep * 1000)}. Toplam alınan ${fmt((CX_P.R1 + CX_P.R3 + CX_P.R2 + CX_P.dep) * 1000)} mW = verilen.`], result: `I₁ ≈ ${mA(CX_I1)} mA, I₂ ≈ ${mA(CX_I2)} mA, R_giriş ≈ ${fmt(CX_RIN / 1000)} kΩ; bu yönde bağlı CCVS güç alır ve girişi daha dirençli gösterir.`, verify: [CX_RIN, cxRin(CX.r), 1e-6] } },
      { box: 'design', title: 'Araç kablo demeti', text: 'Bir araçta akü (12,6 V, iç direnç 20 mΩ) ve alternatör (14,2 V, iç direnç 50 mΩ) ortak bir baraya bağlı; baradan farlara (2 × 55 W), fan motoruna (≈ 15 A) ve radyoya (≈ 2 A) ayrı kablolar gidiyor. **İsterler:** farların uçlarında gerilim düşümü 0,3 V’u geçmesin; alternatör dururken de çalışsın. **Kısıtlar:** bakır kablo, ρ ≈ 0,0175 Ω·mm²/m; kablo uzunlukları 1,5–4 m. **İpucu:** yükleri sabit direnç olarak modelle, iki kaynaklı devreyi göz denklemleriyle kur ve kesitleri (0,75, 1,5, 2,5, 4 mm²) deneyerek düşümü hesapla. Ortak dönüş yolunun (şasi) direncini neden ihmal edemeyeceğini tartış.' },
      { box: 'read', text: 'Nilsson–Riedel, *Electric Circuits*: göz akımları yöntemi ve süper göz. Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: göz ve döngü analizi, bağımlı kaynaklar. Chua–Desoer–Kuh, *Linear and Nonlinear Circuits*: devre grafları, ağaç ve temel döngüler, dualite.' },
    ],
    recap: 'Ağaç–bağ ayrımı her devrede b − n + 1 bağımsız döngü verir (R = B·R_d·Bᵀ); CCVS R’nin simetrisini bozar ve negatif giriş direnci üretebilir.',
    check: [
      { q: 'Seri bağlı bir gerilim kaynağı, R ve L’den oluşan devrenin duali nedir?', a: 'Paralel bağlı bir akım kaynağı, G (iletkenlik değeri R’nin sayısal değerine eşit) ve C (sayısal değeri L’ninkine eşit). Göz denklemi L·di/dt + R·i = v, dualin düğüm denklemi C·dv/dt + G·v = i ile aynı biçimdedir.' },
      { q: 'Bir CCVS’li devrede kaynaktan görülen direnç negatif çıktı. Bu ne demektir?', a: 'Kaynağın + ucundan giren akım ters yönde akar: bağımlı kaynak (aktif eleman) devreye net güç verir ve bağımsız kaynak bu gücü alır. Pasif bir ağda bu imkânsızdır; negatif direnç ancak enerji verebilen bağımlı kaynaklarla ortaya çıkar.' },
    ],
  },
  superpozisyon: {
    body: [
      { h: 'Derinleşme: bağımlı kaynaklar ve gücün süperpozisyonu' },
      { p: 'Süperpozisyonun matematiksel dayanağı G·v = i sisteminin doğrusallığıdır. Bağımlı kaynaklar G’nin içine yazıldığı için (14.1 Derinleşme) sistem yine doğrusaldır; ama bağımlı kaynak bir **uyarı değil, devrenin parçasıdır**. Kural: yalnız **bağımsız** kaynaklar tek tek sıfırlanır; bağımlı kaynaklar her alt devrede yerinde kalır. Bağımlı kaynağı da sıfırlarsan G’yi değiştirmiş, yani başka bir devreyi çözmüş olursun.' },
      { p: 'Genel olarak herhangi bir tepki y, N bağımsız kaynağın doğrusal birleşimidir. Katsayılar k_i (boyutları V/V, V/A, A/V …) **transfer katsayıları**dır ve kaynak değerlerinden bağımsızdır. Bu biçim tasarımda çok kullanışlıdır: bir sensör köprüsünün çıkışının besleme gerilimine duyarlılığı, bir ofset kaynağının çıkışa katkısı ya da her kaynağın toleransının çıkışa etkisi doğrudan k_i’lerden okunur.' },
      { formula: 'y = Σ k_i · x_i        k_i = (x_i = 1, diğer bütün bağımsız kaynaklar 0 iken y)' },
      { p: '**Güç ne zaman toplanır?** Örnek 3’te güçlerin toplanmadığını gördük: (I′ + I″)²R = I′²R + I″²R + 2I′I″R. Karışık terim 2I′I″R kaynakların etkileşimidir. Ortalama güçte bu terim bazı durumlarda sıfır olur. i′ ve i″ **farklı frekanslı** sinüsler ise (ya da biri DC, diğeri sinüs) çarpımlarının ortalaması sıfırdır: sin ω₁t · sin ω₂t, (ω₁ − ω₂) ve (ω₁ + ω₂) frekanslı iki kosinüsün farkına açılır ve ikisinin de ortalaması sıfırdır. Bu, sinüslerin **ortogonalliği**dir.' },
      { formula: 'P_ort = (1/T)∫(i′ + i″)²·R dt = P′ + P″ + (2R/T)∫ i′·i″ dt\nω₁ ≠ ω₂  ⇒  son terim = 0        ω₁ = ω₂  ⇒  son terim = 2R·I′·I″·cos Δφ', where: 'I′, I″: RMS değerler; T: ortak periyot (ya da uzun bir ortalama süresi). Aynı frekansta karışık terim yalnız Δφ = 90°’de sıfırdır.' },
      { table: { head: ['Akımlar (3 mA ve 2 mA, RMS)', 'P′ + P″ (mW)', 'Gerçek P_ort (mW)', 'Karışık terim (mW)'], rows: SPW_ROWS } },
      { p: '1 kΩ’luk dirençte iki akım bileşeni. “Gerçek P_ort” sütunu, i(t)²·R’nin bir periyot boyunca sayısal ortalamasıdır (4000 nokta). Farklı frekanslarda güçler toplanır; aynı frekansta toplanmaz.' },
      { p: 'Bu yüzden bir yükselteçteki DC kutuplama gücü ile sinyal gücü, ya da bir kablodaki şebeke akımının harmonik güçleri ayrı ayrı hesaplanıp toplanabilir. Fourier serisinde aynı fikir **Parseval bağıntısı** adını alır: periyodik bir sinyalin ortalama gücü, harmoniklerinin güçlerinin toplamıdır. 16. seviyede güç faktörü ve harmonikler bu bağıntıya dayanır.' },
      { example: { title: 'Örnek 4: bağımlı kaynaklı devrede süperpozisyon', q: `${SX.V1} V kaynak R1 = 2 kΩ üzerinden A düğümüne bağlı; A’ya ayrıca ${fmt(SX.Is * 1000, 0)} mA’lik bir akım kaynağı akım basıyor. A’dan toprağa R2 = 4 kΩ, A–B arasında R3 = 1 kΩ, B’den toprağa R4 = 2 kΩ. B düğümüne, değeri g·V_A olan bir VCCS akım basıyor (g = ${mS(SX.g, 2)} mS). V_B’yi süperpozisyonla bul ve doğrudan çözümle karşılaştır.`, steps: [`Matris (mS): A satırı [${mS(sxG(SX.g)[0][0])}, −${mS(-sxG(SX.g)[0][1], 0)}], B satırı [−${mS(-sxG(SX.g)[1][0])}, ${mS(sxG(SX.g)[1][1], 1)}]. B satırındaki −(G3 + g) terimi VCCS’den gelir ve **her alt devrede aynı kalır**. det = ${fmt(SX_DET * 1e6, 3)} mS².`, `Yalnız V1 (akım kaynağı açık devre): sağ taraf [V1/R1; 0] = [${fmt((SX.V1 / SX.R1) * 1000, 0)} mA; 0] → V_A′ ≈ ${fmt(SX_VA1)} V, V_B′ ≈ ${fmt(SX_VB1)} V.`, `Yalnız I_s (V1 kısa devre): sağ taraf [${fmt(SX.Is * 1000, 0)} mA; 0] → V_A″ ≈ ${fmt(SX_VA2)} V, V_B″ ≈ ${fmt(SX_VB2)} V.`, `Toplam: V_B = V_B′ + V_B″ ≈ ${fmt(SX_VB1 + SX_VB2)} V. Doğrudan çözüm (sağ taraf [${fmt((SX.V1 / SX.R1 + SX.Is) * 1000, 0)} mA; 0]) aynı sonucu verir: ${fmt(SX_VB)} V.`, `Yanlış yol: VCCS’yi de “kaynak” sayıp sıfırlasaydın (g = 0) V_B ≈ ${fmt(SX_VBwrong)} V bulurdun. Bağımlı kaynağın katkısı ayrı hesaplanamaz, çünkü değeri V_A’ya, yani diğer kaynaklara bağlıdır.`], result: `V_B ≈ ${fmt(SX_VB)} V (V_B′ ≈ ${fmt(SX_VB1)} V + V_B″ ≈ ${fmt(SX_VB2)} V). Bağımlı kaynak bütün alt devrelerde yerinde kalır.`, verify: [SX_VB1 + SX_VB2, SX_VB, 1e-9] } },
      { box: 'design', title: 'ADC için pasif toplayıcı', text: 'Bir sensör 0–5 V çıkış veriyor; 3,3 V’luk ADC’nin girişini 0,3–3,0 V aralığına oturtmak istiyorsun (uçlarda doyma payı). Elinde 3,3 V’luk bir referans var. **İsterler:** V_çıkış = a·V_sensör + b·V_ref; ADC girişinin kaynak direnci ≤ 10 kΩ; sensör en fazla 100 µA yüklensin. **Kısıtlar:** yalnız dirençler (E24). **İpucu:** sensör → R1, referans → R2, toprak → R3, ortak düğüm çıkış olsun. Süperpozisyonla a = G1/(G1 + G2 + G3), b = G2/(G1 + G2 + G3) yaz; iki uç noktadan (0 V → 0,3 V, 5 V → 3,0 V) iki denklem kur. Çıkış direnci R1‖R2‖R3’tür. Referansın ±%1 hatasının ve dirençlerin %1 toleransının çıkışta kaç mV hata yaptığını transfer katsayılarından hesapla.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: doğrusallık ve süperpozisyon, bağımlı kaynaklar. Nilsson–Riedel, *Electric Circuits*: süperpozisyon ilkesi. Oppenheim–Willsky, *Signals and Systems*: Fourier serisi ve Parseval bağıntısı (gücün frekans bileşenlerine ayrılması).' },
    ],
    recap: 'Yalnız bağımsız kaynaklar sıfırlanır, bağımlı kaynaklar yerinde kalır; farklı frekanslı katkıların ortalama güçleri toplanır (ortogonallik).',
    check: [
      { q: 'Süperpozisyonda bağımlı bir kaynağı neden sıfırlayamazsın?', a: `Bağımlı kaynak bir uyarı değil, devrenin bir elemanıdır; değeri devredeki başka bir büyüklüğe bağlıdır ve G matrisinin içinde yer alır. Sıfırlamak başka bir devreyi çözmek demektir: Örnek 4’te ${fmt(SX_VB)} V yerine ${fmt(SX_VBwrong)} V bulunur.` },
      { q: '100 Ω’luk bir dirençten 4 mA DC ile 3 mA RMS’lik 1 kHz sinüs birlikte geçiyor. Ortalama güç ve akımın RMS değeri nedir?', a: `P = (4² + 3²)·10⁻⁶ · 100 = ${fmt((16 + 9) * 1e-6 * 100 * 1000, 1)} mW. Frekanslar farklı olduğu için güçler toplanır; I_rms = √(4² + 3²) = 5 mA (7 mA değil).` },
    ],
  },
  thevenin: {
    body: [
      { h: 'Derinleşme: bağımlı kaynaklı ağlar ve ölçüm yüklemesi' },
      { p: 'Ağda bağımlı kaynak varsa “kaynakları sıfırla, dirençleri seri–paralel indir” yolu çalışmaz: bağımlı kaynak sıfırlanamaz ve dirençlerle seri–paralel bir yapı oluşturmaz. İki güvenilir yol kalır. (1) **V_oc ve I_sc** ayrı ayrı bulunur, R_th = V_oc / I_sc. (2) Bağımsız kaynaklar sıfırlanır, uçlara bir **test kaynağı** (1 A ya da 1 V) bağlanır ve R_th = V_test / I_test hesaplanır. Ağda hiç bağımsız kaynak yoksa V_oc = I_sc = 0’dır ve yalnız ikinci yol işe yarar.' },
      { p: 'Bağımlı kaynaklı bir ağın R_th’si **negatif** çıkabilir; ağ, uçlarına bağlanan dirence güç verebilir demektir. R_th + R_L = 0 olursa doğrusal modelin çözümü yoktur; negatif toplam dirençte ise devredeki küçük parazitik L ve C’ler hesaba katıldığında çalışma noktası kararsız çıkar ve gerçek devre salınır ya da doyar. Negatif dirençli osilatör tasarımı bu fikre dayanır.' },
      { p: 'Teorem **AC kararlı halde** de aynen geçerlidir: fazörlerle V_th ve Z_th = R_th + jX_th yazılır (16. seviye). Doğrusal olmayan bir yük (diyot, LED) bağlandığında da ağ eşdeğeriyle değiştirilebilir; çalışma noktası, yük doğrusu V = V_th − R_th·I ile elemanın I–V eğrisinin kesişimidir. Teorem yalnız **ağın** doğrusal olmasını ister, yükün değil.' },
      { h: 'Derinleşme: ölçü aletinin yüklemesi ve iki yük yöntemi' },
      { p: 'Voltmetre de bir yüktür. İç direnci R_m olan bir aletle V_oc ölçülürse gösterilen değer V_th·R_m/(R_th + R_m) olur; bağıl hata ε = R_th/(R_th + R_m) ≈ R_th/R_m. Osiloskobun 1 MΩ girişi bu açıdan el multimetresinin 10 MΩ’undan on kat kötüdür; yüksek dirençli noktalarda 10× prob (≈ 10 MΩ) bu yüzden kullanılır.' },
      { table: { head: ['Kaynak R_th', 'Hata: 1 MΩ (osiloskop 1×)', 'Hata: 10 MΩ (multimetre)', 'Hata: 1 GΩ (elektrometre)'], rows: LOAD_ROWS } },
      { p: 'Kısa devre akımı ölçülemiyorsa (kaynak zarar görür ya da akım sınırlaması devreye girer) **iki yük yöntemi** kullanılır: bilinen iki yük R_a ve R_b ile gerilimler V_a ve V_b ölçülür. Yük akımları I = V/R’dir ve V = V_th − R_th·I doğrusu iki kez yazılır:' },
      { formula: 'R_th = (V_b − V_a) / (V_a/R_a − V_b/R_b)        V_th = V_a·(1 + R_th/R_a)', where: 'İki ölçüm noktası birbirine yakınsa payda küçülür ve ölçüm hatası büyür; yükleri olabildiğince farklı seç.' },
      { example: { title: 'Örnek 4: akım kontrollü akım kaynağı içeren ağın eşdeğeri', q: `${TX.Vs} V kaynak R1 = 4 kΩ üzerinden A düğümüne bağlı; i_x, R1’den A’ya akan akım. A düğümüne ayrıca β·i_x değerinde bir akım kontrollü akım kaynağı (CCCS, β = ${TX.beta}) akım basıyor; bu, transistörün akım kazancının basit bir modelidir. A’dan toprağa R2 = 6 kΩ; çıkış uçları A ile toprak. Thevenin eşdeğerini bul ve ${fmt(TX.RL / 1000, 0)} kΩ yükte V_L’yi hesapla.`, steps: [`Açık devre: A’da KAY: i_x + β·i_x = V_A/R2, i_x = (V_s − V_A)/R1 ⇒ (1 + β)·(V_s − V_A)/R1 = V_A/R2. Çözüm: V_oc = (1 + β)·R2·V_s / [R1 + (1 + β)·R2] = 3 · 6 · 12 / (4 + 18) ≈ ${fmt(TX_VOC)} V.`, `Kısa devre: V_A = 0 ⇒ i_x = V_s/R1 = ${mA(TX_IX, 0)} mA; R2 kısa devre edildiği için akımın tamamı uçlardan geçer: I_sc = (1 + β)·i_x = ${mA(TX_ISC, 0)} mA.`, `R_th = V_oc / I_sc ≈ ${fmt(TX_VOC)} / ${mA(TX_ISC, 0)} mA ≈ ${fmt(TX_RTH / 1000, 3)} kΩ.`, `Sağlama (test kaynağı): V_s = 0 yap, CCCS’yi bırak, A’ya I_t bas. i_x = −V_A/R1 ⇒ I_t = V_A·[1/R2 + (1 + β)/R1] ⇒ R_th = R2 ‖ [R1/(1 + β)] = 6k ‖ ${fmt(TX.R1 / (1 + TX.beta) / 1000)}k ≈ ${fmt(TX_RTHc / 1000, 3)} kΩ. CCCS, R1’i (1 + β) kat küçük gösterir: emetör izleyicinin çıkış direncinde baz tarafındaki direncin (β + 1)’e bölünmesiyle aynı olay.`, `Yük: V_L = V_th·R_L/(R_th + R_L) ≈ ${fmt(TX_VOC)} · 2 / ${fmt((TX_RTH + TX.RL) / 1000)} ≈ ${fmt(TX_VL)} V. Tüm devreyi R_L takılıyken doğrudan çözmek de ${fmt(TX_VLfull)} V verir.`], result: `V_th ≈ ${fmt(TX_VOC)} V, R_th ≈ ${fmt(TX_RTH / 1000, 3)} kΩ, V_L ≈ ${fmt(TX_VL)} V. Bağımlı kaynaklı ağda R_th için V_oc/I_sc ya da test kaynağı kullanılır.`, verify: [TX_RTH, TX_RTHc, 1e-6] } },
      { box: 'design', title: 'NTC’li sıcaklık ölçer', text: '25 °C’de 10 kΩ, B = 3950 K olan bir NTC termistör, 3,3 V besleme ve 12 bitlik bir ADC ile 0–50 °C ölçecek. **İsterler:** bütün aralıkta çözünürlük 0,1 °C’den iyi; ADC’nin örnekleme kondansatörü için kaynak (Thevenin) direnci ≤ 10 kΩ; termistörün öz ısınması ≤ 0,1 °C (yayılım sabiti ≈ 1,5 mW/°C). **İpucu:** bölücünün çıkışını Thevenin eşdeğerine çevir: R_th = R_seri ‖ R_NTC sıcaklıkla değişir. Öz ısınma koşulunun bölücüdeki en büyük termistör gücünü (R_NTC = R_seri’de V²/4R) sınırladığını, bunun da R_seri’yi büyütmeye ittiğini gör; R_th sınırıyla çelişirse ADC girişine bir kondansatör ya da op-amp tampon eklemeyi değerlendir.' },
      { box: 'read', text: 'Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: Thévenin ve Norton eşdeğerleri, bağımlı kaynaklı ağlar. Nilsson–Riedel, *Electric Circuits*: kaynak dönüşümleri ve Thévenin eşdeğeri. Horowitz–Hill, *The Art of Electronics*: Thévenin eşdeğeri, kaynak ve yük empedansı, ölçü aletinin devreyi yüklemesi.' },
    ],
    recap: 'Bağımlı kaynak varsa R_th, V_oc/I_sc ya da test kaynağıyla bulunur ve negatif olabilir; ölçü aletinin bağıl yükleme hatası ≈ R_th/R_m.',
    check: [
      { q: `Bir kaynağa ${TL.Ra / 1000} kΩ yük bağlanınca ${TL.Va} V, ${TL.Rb / 1000} kΩ bağlanınca ${TL.Vb} V ölçülüyor. V_th ve R_th nedir?`, a: `I_a = ${fmt((TL.Va / TL.Ra) * 1000, 0)} mA, I_b = ${fmt((TL.Vb / TL.Rb) * 1000, 0)} mA. R_th = (${TL.Vb} − ${TL.Va}) / (${fmt((TL.Va / TL.Ra) * 1000, 0)} − ${fmt((TL.Vb / TL.Rb) * 1000, 0)}) mA = ${fmt(TL_RTH, 0)} Ω; V_th = ${TL.Va}·(1 + ${fmt(TL_RTH, 0)}/1000) = ${fmt(TL_VTH, 1)} V. Sağlama: ${fmt(TL_VTH, 1)}·3000/${fmt(TL_RTH + 3000, 0)} = ${fmt((TL_VTH * 3000) / (TL_RTH + 3000), 1)} V.` },
      { q: 'Hiç bağımsız kaynağı olmayan, yalnız dirençler ve bağımlı kaynaklardan oluşan bir ağın Thevenin eşdeğeri nedir?', a: 'V_th = 0: ağ, uçlarından bakıldığında tek bir R_th’dir (pozitif, negatif ya da sıfır olabilir). V_oc ve I_sc ikisi de sıfır olduğundan R_th yalnız test kaynağıyla bulunur.' },
    ],
  },
  maxguc: {
    body: [
      { h: 'Derinleşme: AC’de eşlenik uydurma ve yansıma katsayısı' },
      { p: 'Kaynak AC ise Thevenin eşdeğeri bir empedanstır: Z_th = R_th + jX_th. Yük Z_L = R_L + jX_L’nin aldığı ortalama güç, RMS fazörlerle:' },
      { formula: 'P_L = |V_th|² · R_L / [(R_th + R_L)² + (X_th + X_L)²]', where: '|V_th|: RMS değer. Tepe değerli fazör kullanılırsa sonuç ½ ile çarpılır.' },
      { steps: ['X_L yalnız paydada görünür; paydayı en küçük yapan değer X_L = −X_th’dir: yükün reaktansı kaynağınkini iptal etmelidir (rezonans).', 'Bu durumda ifade DC biçimine döner: P_L = |V_th|²·R_L/(R_th + R_L)²; en büyüğü R_L = R_th’dedir.', 'Sonuç: **Z_L = Z_th*** (karmaşık eşlenik) ve P_max = |V_th|²/(4R_th). Verim yine %50’dir.'] },
      { p: 'Yük yalnız bir direnç olabiliyorsa (X_L = 0 zorunlu) türev başka bir sonuç verir. dP/dR_L = 0 ⇒ (R_th + R_L)² + X_th² − 2R_L(R_th + R_L) = 0 ⇒ R_L² = R_th² + X_th², yani **R_L = |Z_th|**. Yükü değil kaynağı seçebiliyorsan (R_th ayarlı) teorem hiç uygulanmaz: R_th = 0 en çok gücü verir. Bu üç durum sınavlarda sık karıştırılır.' },
      { p: '**Yansıma katsayısı.** Saf dirençli durumda uyumsuzluğu tek sayıyla anlatmanın yolu Γ = (R_L − R_th)/(R_L + R_th)’dir. Biraz cebirle 4k/(1 + k)² = 1 − Γ² çıkar (k = R_L/R_th): yüke ulaşamayan güç oranı tam olarak Γ²’dir. RF mühendisliğinde Γ, iletim hattında yükten geri yansıyan dalganın genlik oranıdır; **duran dalga oranı** VSWR = (1 + |Γ|)/(1 − |Γ|) ve **uyumsuzluk kaybı** −10·log₁₀(1 − |Γ|²) dB olarak verilir. Hattın olmadığı toplu devrede yansıyan bir dalga yoktur; Γ orada yalnız bu güç oranını anlatan kullanışlı bir sayıdır.' },
      { table: { head: ['k = R_L/R_th', '|Γ|', 'VSWR', 'P_L/P_max', 'Uyumsuzluk kaybı (dB)'], rows: GAM_ROWS } },
      { p: 'k ve 1/k aynı |Γ|’yı verir. VSWR = 1,5’te bile kayıp yalnız %4 (0,18 dB): eğrinin tepedeki düzlüğünün başka bir ifadesi.' },
      { example: { title: 'Örnek 4: AC kaynakta üç farklı yük', q: `Bir kaynağın belli bir frekanstaki Thevenin eşdeğeri V_th = ${GX.V} V (RMS), Z_th = ${GX.R} + j${GX.X} Ω. (a) Yük serbestçe seçilebiliyorsa gereken Z_L ve en büyük güç nedir? (b) Yük saf direnç olmak zorundaysa en iyi R_L ve güç? (c) Saf dirençli yükte yanlışlıkla R_L = R_th = ${GX.R} Ω seçilirse güç ne olur?`, steps: [`(a) Eşlenik uydurma: Z_L = ${GX.R} − j${GX.X} Ω (yükte ${GX.X} Ω’luk kapasitif reaktans). P_max = |V_th|²/(4R_th) = ${GX.V ** 2}/${4 * GX.R} ≈ ${fmt(GX_PMAX, 3)} W.`, `(b) Saf direnç: R_L = |Z_th| = √(${GX.R}² + ${GX.X}²) = ${fmt(GX_RL, 0)} Ω. P = ${GX.V ** 2}·${fmt(GX_RL, 0)} / [(${GX.R} + ${fmt(GX_RL, 0)})² + ${GX.X}²] = ${GX.V ** 2 * GX_RL} / ${fmt((GX.R + GX_RL) ** 2 + GX.X ** 2, 0)} ≈ ${fmt(GX_P, 3)} W.`, `Kapalı biçim sağlaması: R_L = |Z| iken payda 2|Z|·(|Z| + R_th) olur, P = |V|²/[2(R_th + |Z_th|)] = ${GX.V ** 2}/${2 * (GX.R + GX_RL)} = ${fmt(GX_Pc, 3)} W.`, `(c) R_L = ${GX.R} Ω: P = ${GX.V ** 2}·${GX.R} / [(${2 * GX.R})² + ${GX.X}²] = ${GX.V ** 2 * GX.R}/${(2 * GX.R) ** 2 + GX.X ** 2} ≈ ${fmt(GX_P30, 3)} W.`, `Oranlar: (b) P_max’ın %${fmt((100 * GX_P) / GX_PMAX, 1)} kadarı, (c) %${fmt((100 * GX_P30) / GX_PMAX, 1)} kadarı. Reaktans iptal edilemiyorsa R_L = R_th doğru seçim değildir.`], result: `(a) ${fmt(GX_PMAX, 3)} W, (b) ${fmt(GX_P, 3)} W (R_L = ${fmt(GX_RL, 0)} Ω), (c) ${fmt(GX_P30, 3)} W. Reaktansı iptal edecek eleman eklemek (eşlenik uydurma) en büyük kazancı verir.`, verify: [GX_P, GX_Pc, 1e-9] } },
      { box: 'design', title: 'L tipi uydurma ağı', text: '50 Ω çıkışlı bir vericiyi 10 MHz’de 200 Ω’luk (saf dirençli kabul et) bir antene bağlayacaksın. **İsterler:** 10 MHz’de tam uydurma (Γ = 0); 9–11 MHz bandında VSWR ≤ 1,5. **Kısıtlar:** yalnız kayıpsız L ve C; en fazla iki eleman. **İpucu:** büyük direncin yanına paralel, küçük direncin yanına seri eleman koy. Q = √(R_büyük/R_küçük − 1) = √3, X_seri = Q·R_küçük, X_paralel = R_büyük/Q bağıntılarıyla başla; sonra bant kenarlarında giriş empedansını fazörlerle hesaplayıp VSWR’yi kontrol et. Alçak geçiren (seri L, paralel C) ve yüksek geçiren iki çözümden hangisinin vericinin harmoniklerini bastırdığını tartış.' },
      { box: 'read', text: 'Alexander–Sadiku, *Fundamentals of Electric Circuits*: AC güç analizi ve en büyük ortalama güç aktarımı. Hayt–Kemmerly–Durbin, *Engineering Circuit Analysis*: AC devrelerde güç. Pozar, *Microwave Engineering*: yansıma katsayısı, VSWR ve empedans uydurma (L ağları).' },
    ],
    recap: 'AC’de Z_L = Z_th* en büyük gücü verir; yük saf dirençse R_L = |Z_th|. Dirençli uyumsuzlukta P_L/P_max = 1 − Γ².',
    check: [
      { q: 'Z_th = 20 + j15 Ω olan bir kaynağa hangi yük en çok gücü verir? Yük saf direnç olmak zorundaysa?', a: 'Z_L = 20 − j15 Ω (eşlenik). Saf dirençse R_L = |Z_th| = √(20² + 15²) = 25 Ω.' },
      { q: 'R_L/R_th = 1,5 ise yansıma katsayısı ve yüke ulaşamayan güç oranı nedir?', a: `Γ = 0,5/2,5 = 0,2; Γ² = 0,04: en büyük gücün %4’ü yüke ulaşmaz. Sağlama: 4·1,5/2,5² = ${fmt((4 * 1.5) / 2.5 ** 2, 2)}.` },
    ],
  },
};

export const THEORY = {
  'l14-dugum': [
      { h: 'Neden önemli?' },
      { p: 'Bir telefonun anakartında binlerce direnç, kondansatör ve transistör yüzlerce ortak noktaya bağlanır. Seri–paralel sadeleştirme burada işe yaramaz: dirençlerin çoğu ne tam seri ne tam paraleldir. Tasarımcının elinde her devreye aynı şekilde uygulanabilen, makineye de yaptırılabilen bir yöntem olmalıdır. Düğüm gerilimleri yöntemi tam olarak budur: SPICE ve bu uygulamanın çözücüsü her devreyi bu yöntemin bir türeviyle çözer.' },
      { h: 'Yöntemin fikri' },
      { p: '**Düğüm**, iki ya da daha çok elemanın birleştiği elektriksel noktadır; aralarında yalnız kablo olan noktalar aynı düğümdür. n düğümlü bir devrede bir düğüm **referans (toprak, 0 V)** seçilir; kalan n − 1 düğümün gerilimi bilinmeyendir. Her bilinmeyen düğüm için **Kirchhoff akım yasası (KAY)** yazılır: düğümden çıkan akımların toplamı sıfırdır. Dal akımları Ohm yasasıyla düğüm gerilimleri cinsinden yazıldığı için sonuç doğrudan **doğrusal bir denklem sistemi** olur.' },
      { p: 'Neden yalnız n − 1 denklem? Referans dahil n düğümün hepsine KAY yazıp toplarsan her dal akımı bir düğümden çıkan, öbüründen giren olarak iki kez ve zıt işaretle geçer; toplam özdeş olarak 0 = 0 verir. Yani denklemlerden biri ötekilerin toplamıdır, yeni bilgi taşımaz. Referansı atmak bu fazlalığı atmaktır.' },
      { box: 'note', title: 'Benzetme ve sınırı', text: 'Düğüm gerilimini bir su şebekesindeki basınç yüksekliği gibi düşünebilirsin: borudan akan su, iki ucun basınç farkıyla orantılıdır (Ohm). Benzetme şurada bozulur: su borusunda akış hıza bağlı olarak doğrusal olmaz ve boru “boşalabilir”; direnç ise her gerilimde aynı oranı korur ve düğümde yük birikmez (KAY tam geçerlidir).' },
      { fig: nodeFig, caption: 'İki bilinmeyenli devre: A ve B düğümleri. Alt hat referans düğümdür.' },
      { h: 'Türetme: KAY’dan matrise' },
      { steps: ['Referansı seç ve bilinmeyen düğümleri adlandır (V_A, V_B).', 'Her dirençteki akımı “bu düğüm eksi komşu, bölü direnç” diye düğümden **dışarı** yaz. Kaynağa bağlı komşunun gerilimi bilinir (12 V, 9 V).', 'Bir düğümden çıkan tüm akımları topla, sıfıra eşitle.', 'Her denklemi V_A ve V_B’nin katsayıları altında topla; bilinen terimleri sağa geçir.'] },
      { formula: 'A:  (V_A − 12)/R1 + V_A/R2 + (V_A − V_B)/R3 = 0\nB:  (V_B − 9)/R5 + V_B/R4 + (V_B − V_A)/R3 = 0', where: 'Her terim “düğümden komşuya giden akım”dır. Bilinmeyen akım yönü seçmek gerekmez.' },
      { p: 'A denklemini açınca V_A·(G1 + G2 + G3) − V_B·G3 = 12·G1 olur; burada G = 1/R **iletkenlik**tir (birimi siemens, S). Dikkat: V_A’nın katsayısı A’ya dokunan tüm iletkenliklerin toplamı, V_B’nin katsayısı aradaki iletkenliğin eksisidir. Bu düzen tesadüf değildir; her denklemde aynı şekilde tekrar eder.' },
      { h: 'Matris biçimi: G · v = i' },
      { p: 'Denklemler iletkenlik cinsinden düzenlenirse **düğüm iletkenlik matrisi** ortaya çıkar. Köşegen: düğüme bağlı tüm iletkenliklerin toplamı; köşegen dışı: iki düğüm arasındaki iletkenliğin **eksi** işaretlisi. Sağ taraf: kaynakların düğüme “ittiği” akımlar (V/R).' },
      { table: { head: ['Düğüm', 'V_A', 'V_B', '= i'], rows: [['A', 'G1 + G2 + G3', '−G3', '12·G1'], ['B', '−G3', 'G3 + G4 + G5', '9·G5']] } },
      { p: `Çözüm (Cramer): **V_A ≈ ${VA.toFixed(2).replace('.', ',')} V**, **V_B ≈ ${VB.toFixed(2).replace('.', ',')} V**. SPICE gibi devre simülatörleri, bu uygulamanın çözücüsü de, tam olarak bu matrisin genişletilmiş hâlini, **değiştirilmiş düğüm analizi (MNA)** matrisini kurup çözer.` },
      { p: 'Matrisi elle yazmak yerine **damgalama** (stamping) ile de kurabilirsin: i ve j düğümleri arasındaki her G iletkenliği matrise dört kez yazılır. Bu yüzden G simetriktir (G_ij = G_ji). MNA’daki “değiştirilmiş” kısmı gerilim kaynaklarıdır: kaynağın akımı yeni bir bilinmeyen olur ve matrise “V_+ − V_− = V_kaynak” satırı eklenir.' },
      { table: { head: ['Eleman', 'Matrise katkı', 'Sağ tarafa katkı'], rows: [['i–j arası direnç R (G = 1/R)', 'G_ii += G, G_jj += G, G_ij = G_ji −= G', 'yok'], ['i’den toprağa R', 'G_ii += G', 'yok'], ['V kaynağı, R üzerinden i’ye', 'G_ii += G', 'i_i += V·G'], ['i’ye giren akım kaynağı I', 'yok', 'i_i += I']] } },
      { h: 'Süper düğüm' },
      { box: 'tip', text: 'Gerilim kaynağı iki bilinmeyen düğüm arasındaysa iki düğümü tek bir **süper düğüm** olarak ele al: kaynağın içinden geçen akım bilinmediği için iki düğümün KAY’ını toplar, ek denklem olarak V_x − V_y = V_kaynak yazarsın.' },
      { fig: sketch(`${sym.battery(30, 95, `${D3.Vs} V`)}${sym.wire([[30, 70], [30, 30], [55, 30]])}${sym.resistor(80, 30, 'R1 1k')}${sym.wire([[105, 30], [150, 30]])}${sym.dot(150, 30)}${sym.text(150, 20, 'A', 'sk-p')}${sym.resistor(150, 85, 'R2 2k', true)}${sym.wire([[150, 30], [150, 60]])}${sym.wire([[150, 110], [150, 150]])}${sym.wire([[150, 30], [185, 30]])}<path class="sk-s" d="M185 30 H206 M214 30 H235 M206 16 V44 M214 22 V38"/>${sym.text(198, 14, '+', 'sk-p')}${sym.text(210, 58, `${D3.Vx} V`)}${sym.wire([[235, 30], [270, 30]])}${sym.dot(270, 30)}${sym.text(270, 20, 'B', 'sk-p')}${sym.resistor(270, 85, 'R3 4k', true)}${sym.wire([[270, 30], [270, 60]])}${sym.wire([[270, 110], [270, 150]])}${sym.wire([[30, 120], [30, 150], [270, 150]])}${sym.ground(150, 150)}<rect class="sk-a" x="138" y="4" width="146" height="64" rx="14" style="stroke-dasharray:5 4"/>${sym.text(340, 40, 'süper düğüm')}`, 390, 175), caption: 'A ile B arasındaki 4 V kaynağı: kesikli çizgi içindeki bölge tek bir süper düğümdür.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: tek bilinmeyen, akım kaynağı', q: `${D1.Vs} V kaynak R1 = 2 kΩ üzerinden A düğümünü besliyor; A’dan toprağa R2 = 3 kΩ var ve A’ya ayrıca ${mA(D1.Is, 0)} mA’lik bir akım kaynağı akım basıyor. V_A kaç volt?`, given: [`V_s = ${D1.Vs} V`, 'R1 = 2 kΩ, R2 = 3 kΩ', `I_s = ${mA(D1.Is, 0)} mA (A’ya giren)`], steps: ['KAY (çıkan = 0): (V_A − 10)/2k + V_A/3k − 2 mA = 0. Giren akım kaynağı çıkan akımlar arasında eksiyle yer alır.', `Katsayılar: V_A · (0,5 + 0,333) mS = 5 mA + 2 mA = 7 mA.`, `V_A = 7 mA / 0,8333 mS = ${fmt(D1_VA)} V.`], result: `V_A = ${fmt(D1_VA)} V. Akım kaynağı sağ tarafa doğrudan +I olarak girer.`, verify: [D1_VA, 8.4, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, R2 = 1 kΩ ile', q: 'Uygulama devresinde R2’yi 1 kΩ yaparsan (diğer değerler aynı: 12 V, 9 V, R1 = R3 = R5 = 1 kΩ, R4 = 4,7 kΩ) düğüm gerilimleri ve R3 akımı ne olur?', given: ['G1 = G2 = G3 = G5 = 1 mS', 'G4 = 1/4,7k ≈ 0,213 mS'], steps: [`G matrisi (mS): [${fmt((1 / D2.R1 + 1 / D2.R2 + 1 / D2.R3) * 1000, 3)}  −1 ; −1  ${fmt((1 / D2.R3 + 1 / D2.R4 + 1 / D2.R5) * 1000, 3)}], sağ taraf (mA): [12 ; 9].`, `Determinant: ${fmt(((1 / D2.R1 + 1 / D2.R2 + 1 / D2.R3) * (1 / D2.R3 + 1 / D2.R4 + 1 / D2.R5) - 1 / D2.R3 ** 2) * 1e6, 3)} mS².`, `Cramer: V_A ≈ ${fmt(D2_VA)} V, V_B ≈ ${fmt(D2_VB)} V.`, `R3 akımı (A’dan B’ye): (V_A − V_B)/1k ≈ ${mA(D2_I3, 3)} mA.`], result: `V_A ≈ ${fmt(D2_VA)} V, V_B ≈ ${fmt(D2_VB)} V. R2 küçülünce A toprağa daha sıkı bağlanır, V_A düşer; burada V_A < V_B olduğundan R3’teki akım B’den A’ya, yaklaşık ${mA(-D2_I3, 2)} mA akar.`, verify: [D2_VA, 6.306, 0.001] } },
      { example: { title: 'Örnek 3: süper düğüm', q: `Yukarıdaki şekil: ${D3.Vs} V kaynak R1 = 1 kΩ ile A’ya bağlı, A’dan toprağa R2 = 2 kΩ, A ile B arasında + ucu A’da ${D3.Vx} V kaynak, B’den toprağa R3 = 4 kΩ. V_A, V_B ve ${D3.Vx} V kaynağından geçen akım?`, steps: ['Kaynağın akımı bilinmediği için A ve B’yi süper düğüm yap; dışarı çıkan akımlar: (V_A − 12)/1k + V_A/2k + V_B/4k = 0.', `Kısıt: V_A − V_B = ${D3.Vx}.`, `İkinciyi birinciye koy: V_A · (1 + 0,5 + 0,25) mS = 12 mA + ${D3.Vx}/4k = ${fmt(12 + 1000 * D3.Vx / D3.R3)} mA ⇒ V_A ≈ ${fmt(D3_VA, 3)} V.`, `V_B = V_A − ${D3.Vx} ≈ ${fmt(D3_VB, 3)} V. Kaynaktan geçen akım B’den R3 ile toprağa gidenle aynıdır: ${fmt(D3_VB, 3)}/4k ≈ ${mA(D3_IS, 3)} mA.`], result: `V_A ≈ ${fmt(D3_VA)} V, V_B ≈ ${fmt(D3_VB)} V; ${D3.Vx} V kaynağından ≈ ${mA(D3_IS, 3)} mA geçer (A’dan B’ye). Akım kaynağa + ucundan girdiği için ${D3.Vx} V kaynağı güç **alır**: P = ${D3.Vx} · ${mA(D3_IS, 3)} mA ≈ ${fmt(D3.Vx * D3_IS * 1000, 2)} mW.`, verify: [D3_VA, 52 / 7, 0.001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Bir terimde (V_A − V_B), diğerinde (V_B − V_A) yazmak normaldir; hata, aynı denklem içinde akım yönünü karıştırmaktır. Kural: “bu düğümün gerilimi eksi komşunun gerilimi”.' },
      { box: 'mistake', text: 'Köşegene direnç toplamı (R1 + R2 + R3) yazmak. Paralel yollar iletkenlikle toplanır; köşegen G1 + G2 + G3’tür. Birim kontrolü yap: matrisin her elemanı siemens, sağ taraf amper olmalı.' },
      { box: 'warn', title: 'Simülatör ile kâğıt', text: 'Simülatörde her kablo 1 mΩ, ayarlı güç kaynağının iç direnci 0,01 Ω, voltmetrenin iç direnci 10 MΩ’dur. Bunlar kΩ’luk dirençlerin yanında binde birin çok altında fark yaratır. Dirençlerin ±%5 toleransı yalnız devre ayarlarında tolerans açıkken uygulanır; kapalıyken her direnç tam yazılan değerdedir. Gerçek bir masada ise %5’lik dirençlerle V_A birkaç yüz mV kayabilir.' },
      ...DEEP14.dugum.body,
      { recap: ['Referans düğüm seç; kalan n − 1 düğüm gerilimi bilinmeyendir (bir KAY denklemi her zaman fazlalıktır).', 'Her dal akımını “bu düğüm eksi komşu, bölü R” diye yaz, çıkanları topla, sıfıra eşitle.', 'Sonuç G·v = i: köşegen düğüme dokunan iletkenliklerin toplamı, köşegen dışı aradaki iletkenliğin eksisi.', 'Akım kaynakları doğrudan sağ tarafa girer; iki düğüm arasındaki gerilim kaynağı süper düğüm ve kısıt denklemi ister.', 'Simülatörler (MNA) matrisi damgalama ile kurar; gerilim kaynakları için ek akım bilinmeyeni ekler.', DEEP14.dugum.recap] },
      { check: [{ q: 'Düğüm matrisinde bir satırın elemanları toplamı neden çoğu zaman pozitiftir?', a: 'Köşegen, düğüme dokunan tüm iletkenliklerin toplamıdır; köşegen dışı yalnız komşu düğümlere giden iletkenliklerin eksisidir. Aradaki fark düğümün toprağa (ya da kaynağa) olan iletkenliğidir; düğüm hiçbir şekilde referansa bağlı değilse satır toplamı sıfır olur ve matris tekilleşir.' }, { q: 'Bir düğüme yalnızca ideal bir akım kaynağı ve bir kondansatör bağlıysa DC çözüm neden başarısız olur?', a: 'DC’de kondansatör açık devredir; düğümün toprağa iletkenliği sıfır olur, G matrisinin o satırı sıfırlanır ve sistem tekil kalır. Akım kaynağının akımının gidecek yolu yoktur.' }, { q: 'Örnek 2’de V_A neden V_B’nin altına düştü?', a: 'R2 2,2 kΩ’dan 1 kΩ’a inince A’nın toprağa iletkenliği iki katından fazla arttı ve A geriliminin “çekildiği” yer toprak oldu. B tarafı 9 V’a 1 kΩ ile bağlı kaldığı için A’nın üstünde kaldı.' }, { q: 'Bir gerilim kaynağının bir ucu toprağa bağlıysa süper düğüme gerek var mı?', a: 'Hayır. Öbür ucun gerilimi doğrudan bilinir (kaynak değeri); o düğüm bilinmeyen olmaktan çıkar, denklem sayısı bir azalır.' }, ...DEEP14.dugum.check] },
    ],
  'l14-cevre': [
      { h: 'Neden önemli?' },
      { p: 'Bir arabanın aküsü, alternatörü ve marş motoru aynı kablo demetine bağlıdır: kaynaklar ve yükler birkaç büyük döngü hâlinde seri dizilir. Böyle, az düğümlü ama çok seri elemanlı devrelerde akımları doğrudan bilinmeyen almak daha az denklem verir. Çevre (göz) akımları yöntemi bunu yapar ve düğüm yönteminin **ikizi** (dualı) olarak düşünülebilir: orada KAY ve gerilimler, burada KGY ve akımlar.' },
      { h: 'Göz akımı nedir?' },
      { p: 'Düzlemsel (kesişen tel olmadan çizilebilen) bir devrede her “pencere” bir **göz**dür. Her göze saat yönünde dolaşan hayali bir **göz akımı** atanır. Bir dalın gerçek akımı, o daldan geçen göz akımlarının cebirsel toplamıdır: dış kollarda tek göz akımı, **ortak kolda iki göz akımının farkı** akar.' },
      { p: 'Göz akımları neden yalnız KGY ile yetinir? Her göz akımı girdiği her düğümden aynı büyüklükte çıkar; yani göz akımlarıyla yazılmış dal akımları KAY’ı **kendiliğinden** sağlar. Geriye yalnız **Kirchhoff gerilim yasası (KGY)** kalır: bir kapalı yol boyunca gerilim düşümlerinin toplamı, kaynak gerilimlerinin toplamına eşittir.' },
      { box: 'note', title: 'Benzetme ve sınırı', text: 'Göz akımlarını yan yana dönen dişliler gibi düşünebilirsin: ortak kolda iki dişlinin dişleri zıt yönde geçer, net hareket farklarıdır. Benzetme şurada bozulur: göz akımları ölçülebilen gerçek akımlar değildir; ortak koldaki ampermetre yalnız farkı görür, “I₁” ya da “I₂” diye ayrı bir şey ölçemezsin.' },
      { h: 'Türetme: KGY’den direnç matrisine' },
      { steps: ['Her göze saat yönünde bir göz akımı ata.', 'Gözü saat yönünde dolaş; her dirençte düşüm R × (o dirençten bu yönde geçen net akım). Ortak dirençte net akım “bu gözün akımı eksi komşununki”dir.', 'Kaynaklar: − uçtan + uca geçiyorsan gerilim kazancı (sağ tarafa +V), + uçtan − uca geçiyorsan −V yaz.', 'Katsayıları topla: köşegen gözdeki tüm dirençlerin toplamı, köşegen dışı ortak direncin eksisi. Sonuç R·i = v.'] },
      { fig: sketch(`${ARROW_DEF}${sym.battery(30, 85, '10 V')}${sym.wire([[30, 60], [30, 30], [60, 30]])}${sym.resistor(90, 30, 'R1 1k')}${sym.wire([[115, 30], [190, 30]])}${sym.resistor(190, 85, 'R3 2,2k', true)}${sym.wire([[190, 30], [190, 60]])}${sym.wire([[190, 110], [190, 140]])}${sym.wire([[190, 30], [265, 30]])}${sym.resistor(290, 30, 'R2 470')}${sym.wire([[315, 30], [350, 30], [350, 60]])}${sym.battery(350, 85, '5 V')}${sym.wire([[30, 110], [30, 140], [350, 140], [350, 110]])}<path class="sk-a" d="M95 65 a 26 26 0 1 1 -1 0" marker-end="url(#ar)"/>${sym.text(110, 92, 'I₁', 'sk-al')}<path class="sk-a" d="M255 65 a 26 26 0 1 1 -1 0" marker-end="url(#ar)"/>${sym.text(270, 92, 'I₂', 'sk-al')}`, 380, 160), caption: 'İki göz, saat yönünde I₁ ve I₂. R3’ten geçen akım I₁ − I₂.' },
      { formula: 'Göz 1:  (R1 + R3)·I₁ − R3·I₂ = 10\nGöz 2:  −R3·I₁ + (R2 + R3)·I₂ = −5', where: 'Sağ gözde saat yönünde dolaşınca 5 V kaynağına + ucundan girilir: bu bir gerilim düşümüdür, sağ tarafa −5 yazılır.' },
      { p: `Çözüm: **I₁ ≈ ${(I1 * 1000).toFixed(2).replace('.', ',')} mA**, **I₂ ≈ ${(I2 * 1000).toFixed(2).replace('.', ',')} mA**. Negatif çıkan bir göz akımı, gerçek akımın varsayılanın tersine (saat yönünün tersine) aktığını söyler. Ortak koldaki akım I₁ − I₂ ≈ ${((I1 - I2) * 1000).toFixed(2).replace('.', ',')} mA (aşağı doğru).` },
      { h: 'Kaç denklem: b − n + 1' },
      { p: 'b dallı, n düğümlü bağlı bir devrede bütün düğümlere dokunan ama döngü kurmayan bir **ağaç** seçersen bu ağaç n − 1 dal içerir. Kalan b − n + 1 dalın her biri ağaca eklendiğinde tam bir yeni döngü kapatır. Bu yüzden bağımsız KGY denklemi sayısı b − n + 1’dir; düzlemsel devrede bu sayı tam olarak pencere (göz) sayısına eşittir.' },
      { table: { head: ['Yöntem', 'Bilinmeyen', 'Denklem sayısı', 'Uygun olduğu durum'], rows: [['Düğüm', 'Düğüm gerilimleri', 'n − 1', 'Çok paralel kol, akım kaynakları'], ['Göz', 'Göz akımları', 'b − n + 1', 'Düzlemsel, çok seri eleman, gerilim kaynakları']] } },
      { box: 'tip', text: 'Ortak kolda bir **akım kaynağı** varsa iki gözü birleştiren **süper göz** kullanılır: kaynağı içeren kol çıkarılarak dış çevre için KGY yazılır, ek denklem olarak I₁ − I₂ = I_kaynak eklenir.' },
      { fig: sketch(`${ARROW_DEF}${sym.battery(30, 85, `${C3.V} V`)}${sym.wire([[30, 60], [30, 30], [55, 30]])}${sym.resistor(80, 30, 'R1 1k')}${sym.wire([[105, 30], [155, 30]])}${sym.resistor(130, 85, 'R2 2k', true)}${sym.wire([[130, 30], [130, 60]])}${sym.wire([[130, 110], [130, 140]])}${sym.resistor(180, 30, 'R3 1k')}${sym.wire([[205, 30], [255, 30]])}${sym.resistor(230, 85, 'R4 2k', true)}${sym.wire([[230, 30], [230, 60]])}${sym.wire([[230, 110], [230, 140]])}${sym.resistor(280, 30, 'R5 2k')}${sym.wire([[305, 30], [330, 30], [330, 140], [30, 140], [30, 110]])}<path class="sk-a" d="M80 68 a 18 18 0 1 1 -1 0" marker-end="url(#ar)"/>${sym.text(80, 90, 'I₁', 'sk-al')}<path class="sk-a" d="M180 68 a 18 18 0 1 1 -1 0" marker-end="url(#ar)"/>${sym.text(180, 90, 'I₂', 'sk-al')}<path class="sk-a" d="M280 68 a 18 18 0 1 1 -1 0" marker-end="url(#ar)"/>${sym.text(280, 90, 'I₃', 'sk-al')}`, 360, 160), caption: 'Üç gözlü merdiven devre (Örnek 3). Her göz yalnız komşusuyla direnç paylaşır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: tek göz, iki kaynak', q: `Tek bir döngüde ${C1.Va} V ve ${C1.Vb} V kaynaklar birbirine karşı (+ uçları aynı tarafa bakacak şekilde) bağlı; araya 1 kΩ ve 2 kΩ seri. Döngü akımı ne?`, steps: [`Saat yönünde dolaş: ${C1.Va} V’ta − uçtan + uca geçilir (+${C1.Va}), ${C1.Vb} V’ta + uçtan − uca (−${C1.Vb}).`, `KGY: (1k + 2k)·I = ${C1.Va} − ${C1.Vb} = ${C1.Va - C1.Vb} V.`, `I = ${C1.Va - C1.Vb} / 3k = ${mA(C1_I)} mA.`], result: `I = ${mA(C1_I)} mA, büyük kaynaktan küçüğe doğru. ${C1.Vb} V kaynağı bu akımla “şarj olur”: ${fmt(C1.Vb * C1_I * 1000, 0)} mW güç emer.`, verify: [C1_I, 0.002, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, V2 = 8 V ile', q: `Uygulamadaki iki gözlü devrede (10 V, R1 = 1 kΩ, R3 = 2,2 kΩ ortak, R2 = 470 Ω) V2’yi ${C2_V2} V yaparsan göz akımları ve ortak kol akımı ne olur?`, given: ['Göz 1: 3200·I₁ − 2200·I₂ = 10', `Göz 2: −2200·I₁ + 2670·I₂ = −${C2_V2}`], steps: [`Determinant: Δ = 3200 · 2670 − 2200² ≈ ${fmt((3200 * 2670 - 2200 ** 2) / 1e6, 3)} · 10⁶ Ω².`, `I₁ = (10 · 2670 − 2200 · ${C2_V2}) / Δ ≈ ${mA(C2_I1)} mA.`, `I₂ = (3200 · (−${C2_V2}) + 2200 · 10) / Δ ≈ ${mA(C2_I2)} mA.`, `Ortak kol: I₁ − I₂ ≈ ${mA(C2_I1 - C2_I2)} mA (aşağı doğru).`], result: `I₁ ≈ ${mA(C2_I1)} mA, I₂ ≈ ${mA(C2_I2)} mA, ortak kol ≈ ${mA(C2_I1 - C2_I2)} mA. V2 arttıkça I₂ daha negatif olur ve ortak kol akımı büyür.`, verify: [C2_I1 - C2_I2, 0.003429, 0.002] } },
      { example: { title: 'Örnek 3: üç gözlü merdiven', q: `Şekildeki merdiven devrede (${C3.V} V, R1 = 1k, R2 = 2k, R3 = 1k, R4 = 2k, R5 = 2k) üç göz akımını bul.`, steps: ['Direnç matrisi (kΩ): [3  −2  0 ; −2  5  −2 ; 0  −2  4], sağ taraf (V): [12 ; 0 ; 0]. Matris üç köşegenlidir: komşu olmayan gözler direnç paylaşmaz.', 'Üçüncü satırdan I₂ = 2·I₃; ikinciye koy: −2·I₁ + 10·I₃ − 2·I₃ = 0 ⇒ I₁ = 4·I₃.', `Birinci satır: 3·4·I₃ − 2·2·I₃ = 8·I₃ = 12 V / 1 kΩ ⇒ I₃ = ${mA(C3_I3)} mA.`, `I₂ = ${mA(C3_I2)} mA, I₁ = ${mA(C3_I1)} mA. R2’den I₁ − I₂ = ${mA(C3_I1 - C3_I2)} mA, R4’ten I₂ − I₃ = ${mA(C3_I2 - C3_I3)} mA geçer.`], result: `I₁ = ${mA(C3_I1)} mA, I₂ = ${mA(C3_I2)} mA, I₃ = ${mA(C3_I3)} mA. Kaynak 12 V · ${mA(C3_I1)} mA = ${fmt(C3.V * C3_I1 * 1000, 0)} mW verir.`, verify: [C3_I1, 0.006, 0.001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Ortak dirençte yalnız kendi göz akımını kullanmak: (R1 + R3)·I₁ yazıp −R3·I₂ terimini unutmak. Ortak koldaki düşüm her zaman R3·(I₁ − I₂)’dir.' },
      { box: 'mistake', text: 'Kaynak işaretini dolaşma yönüne değil kaynağın çizim yerine göre koymak. Kural tek: dolaşırken + uca önce varıyorsan o kaynak bir düşümdür (sağ tarafa −V).' },
      { box: 'warn', title: 'Simülatör ile kâğıt', text: 'Uygulamadaki ampermetrelerin iç direnci 0,01 Ω’dur; seri bağlandıkları gözün direncine eklenir ama yüzlerce ohmun yanında ihmal edilebilir. Ampermetrede akım kırmızı (+) uçtan girip siyah uçtan çıkarsa okuma pozitiftir; göz akımının işaretini ölçümle karşılaştırırken aletin hangi yönde bağlandığına bak. Dirençlerin toleransı yalnız devre ayarlarında tolerans açıkken devreye girer.' },
      ...DEEP14.cevre.body,
      { recap: ['Her göze saat yönünde bir göz akımı ata; göz akımları KAY’ı kendiliğinden sağlar, yalnız KGY yazılır.', 'Ortak koldaki gerçek akım göz akımlarının farkıdır.', 'Direnç matrisi: köşegen gözün toplam direnci, köşegen dışı ortak direncin eksisi; sağ taraf gözdeki kaynakların cebirsel toplamı.', 'Bağımsız denklem sayısı b − n + 1; düzlemsel devrede göz sayısına eşittir.', 'Negatif göz akımı hata değil, gerçek yönün ters olduğunu gösterir. Ortak koldaki akım kaynağı süper göz ister.', DEEP14.cevre.recap] },
      { check: [{ q: 'Aynı devreyi düğüm ve göz yöntemiyle çözerken hangisini seçersin: 4 düğüm, 7 dal?', a: 'Düğüm: n − 1 = 3 denklem; göz: b − n + 1 = 4 denklem. Daha az bilinmeyenli olan düğüm yöntemi daha kısadır.' }, { q: 'Örnek 3’te R5’i 0 Ω yaparsan matrisin hangi elemanı değişir ve I₃ ne olur?', a: 'Yalnız R_33 = R4 + R5 değişir (4 kΩ → 2 kΩ). Üçüncü göz daha az dirençli olur, R4’ü kısa devre eden yol açılır; I₃ büyür, I₂ − I₃ (R4 akımı) sıfıra iner.' }, { q: 'Bir gözü saat yönünde, komşusunu saat yönünün tersine tanımlarsan ne değişir?', a: 'Ortak kolda iki akım aynı yönde geçer; ortak direncin köşegen dışı terimi + işaretli olur ve ortak kol akımı I₁ + I₂ yazılır. Fiziksel sonuçlar aynıdır; matris yine simetriktir ama “köşegen dışı hep eksi” kuralı bozulur ve işaret hatası yapmak kolaylaşır.' }, { q: 'Göz yöntemiyle iki gözlü bir devrede hiç kaynak yoksa göz akımları ne olur?', a: 'Sağ taraf sıfırdır; direnç matrisi tekil olmadığı sürece tek çözüm I₁ = I₂ = 0’dır. Pasif direnç ağı kendi kendine akım üretmez.' }, ...DEEP14.cevre.check] },
    ],
  'l14-superpozisyon': [
      { h: 'Neden önemli?' },
      { p: 'Bir mikrofon yükselteci aynı anda iki şey taşır: transistörü çalışma noktasında tutan sabit bir DC gerilim ve üstüne binen birkaç milivoltluk ses sinyali. Tasarımcı bu ikisini tek seferde değil, ayrı ayrı hesaplar ve sonuçları toplar. Bunun geçerli olmasının nedeni süperpozisyon ilkesidir. Aynı fikir, birden çok kaynaklı bir devrede “hangi kaynak bu akımın ne kadarından sorumlu?” sorusunu da cevaplar.' },
      { h: 'Doğrusal devre' },
      { p: 'Direnç, kondansatör, bobin ve bağımlı doğrusal kaynaklardan oluşan bir devre **doğrusaldır**: tepki uyarıyla orantılıdır. Birden çok bağımsız kaynak varsa herhangi bir akım ya da gerilim, **her kaynağın tek başına** oluşturduğu katkıların toplamıdır.' },
      { p: 'Doğrusallık iki özelliğin birleşimidir. **Homojenlik:** kaynağı k katına çıkarırsan her tepki k katına çıkar. **Toplanabilirlik:** iki uyarının birlikte etkisi, ayrı ayrı etkilerin toplamıdır. **Bağımsız kaynak**, değeri devrenin geri kalanından etkilenmeyen kaynaktır (pil, güç kaynağı); **bağımlı kaynak** ise değeri devredeki başka bir akım ya da gerilime bağlıdır (transistör modelindeki β·I_B gibi).' },
      { h: 'Türetme: neden toplanabilir?' },
      { p: '14.1’deki düğüm denklemlerini hatırla: G·v = i. G matrisi yalnız dirençlerden gelir, kaynaklara bağlı değildir. Kaynaklar yalnız sağ taraftaki i vektöründe görünür ve orada **tek tek toplanmış** olarak durur: i = i₁ + i₂, burada i₁ yalnız V1’den, i₂ yalnız V2’den gelen terimlerdir.' },
      { formula: 'v = G⁻¹ · i = G⁻¹ · (i₁ + i₂) = G⁻¹·i₁ + G⁻¹·i₂ = v′ + v″', where: 'v′: yalnız V1 açıkken (i₂ = 0) düğüm gerilimleri; v″: yalnız V2 açıkken. Matris çarpımı toplama üzerine dağıldığı için ilke kendiliğinden çıkar.' },
      { p: 'i₂ = 0 yapmak ne demek? Sağ taraftan V2’nin terimini silmek, V2’yi 0 V yapmaktır; 0 V’luk ideal kaynak ise uçları arasında gerilim tutmayan bir teldir: **kısa devre**. Aynı şekilde 0 A’lik akım kaynağı hiçbir akım geçirmeyen bir boşluktur: **açık devre**. Kaynağı devreden sökmek ile sıfırlamak aynı şey değildir; gerilim kaynağı söküldüğünde yerine tel konur.' },
      { formula: 'I₃ = I₃′ (yalnız V1) + I₃″ (yalnız V2)', where: 'Diğer kaynaklar sıfırlanır: gerilim kaynağı → kısa devre (0 V), akım kaynağı → açık devre (0 A).' },
      { fig: sketch(`${sym.battery(20, 85, '')}${sym.text(30, 92, 'V1', 'sk-t', 'start')}${sym.wire([[20, 60], [20, 30], [35, 30]])}${sym.resistor(60, 30, 'R1')}${sym.wire([[85, 30], [115, 30]])}${sym.dot(100, 30)}${sym.resistor(100, 85, 'R3', true)}${sym.wire([[100, 30], [100, 60]])}${sym.wire([[100, 110], [100, 140]])}${sym.resistor(140, 30, 'R2')}${sym.wire([[165, 30], [180, 30], [180, 140], [20, 140], [20, 110]])}${sym.text(176, 90, 'V2 = 0', 'sk-p', 'end')}${sym.wire([[200, 140], [200, 30], [215, 30]])}${sym.text(204, 90, 'V1 = 0', 'sk-p', 'start')}${sym.resistor(240, 30, 'R1')}${sym.wire([[265, 30], [295, 30]])}${sym.dot(280, 30)}${sym.resistor(280, 85, 'R3', true)}${sym.wire([[280, 30], [280, 60]])}${sym.wire([[280, 110], [280, 140]])}${sym.resistor(320, 30, 'R2')}${sym.wire([[345, 30], [360, 30], [360, 60]])}${sym.battery(360, 85, '')}${sym.text(352, 92, 'V2', 'sk-t', 'end')}${sym.wire([[360, 110], [360, 140], [200, 140]])}${sym.text(100, 162, 'yalnız V1 → I₃′')}${sym.text(280, 162, 'yalnız V2 → I₃″')}`, 380, 170), caption: 'Uygulama devresinin iki alt devresi: sıfırlanan gerilim kaynağı yerine tel (kısa devre) gelir.' },
      { p: `Bu devrede (V1 = 12 V, V2 = 6 V, R1 = 1k, R2 = 2k, R3 = 1k): yalnız V1 → **I₃′ ≈ ${(i3a * 1000).toFixed(2).replace('.', ',')} mA**; yalnız V2 → **I₃″ ≈ ${(i3b * 1000).toFixed(2).replace('.', ',')} mA**; toplam **≈ ${((i3a + i3b) * 1000).toFixed(2).replace('.', ',')} mA**.` },
      { fig: plot({ series: [{ fn: (v2) => (i3a + (v2 * i3b) / S.V2) * 1000, label: 'V1 = 12 V' }, { fn: (v2) => ((v2 * i3b) / S.V2) * 1000, label: 'V1 = 0 V', dash: true }], x0: 0, x1: 12, y0: 0, y1: 8, xlabel: 'V2 (V)', ylabel: 'I₃ (mA)', marks: [{ x: S.V2, y: (i3a + i3b) * 1000, label: 'uygulama' }] }), caption: 'I₃, V2’nin doğrusal fonksiyonudur. İki doğru paraleldir: aradaki sabit fark V1’in katkısı I₃′’dür.' },
      { h: 'Neyin süperpozisyonu yapılamaz?' },
      { list: ['**Güç:** P = I²R doğrusal değildir. (I′ + I″)² ≠ I′² + I″².', '**Doğrusal olmayan elemanlar:** diyot, transistör, doyuma giden op-amp.', '**Bağımlı kaynaklar sıfırlanmaz:** yalnızca bağımsız kaynaklar kapatılır.'] },
      { box: 'tip', text: 'Süperpozisyonun en büyük kullanım alanı **farklı frekanslı** kaynaklardır: DC kutuplama ile AC sinyal ayrı ayrı analiz edilir (Seviye 17’deki küçük sinyal analizi tam olarak budur).' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: gerilim kaynağı + akım kaynağı', q: `${P1.Vs} V kaynak R1 = 2 kΩ üzerinden A düğümüne bağlı, A’dan toprağa R2 = 3 kΩ var ve A’ya ${mA(P1.Is, 0)} mA’lik akım kaynağı akım basıyor. V_A’yı süperpozisyonla bul.`, steps: [`Yalnız gerilim kaynağı (akım kaynağı → açık devre): bölücü, V′ = 10 · 3k / (2k + 3k) = ${fmt(P1_a)} V.`, `Yalnız akım kaynağı (gerilim kaynağı → kısa devre): R1 ile R2 paralel, 2k ‖ 3k = 1,2 kΩ; V″ = ${mA(P1.Is, 0)} mA · 1,2 kΩ = ${fmt(P1_b)} V.`, `Topla: V_A = ${fmt(P1_a)} + ${fmt(P1_b)} = ${fmt(P1_a + P1_b)} V.`], result: `V_A = ${fmt(P1_a + P1_b)} V. Bu, 14.1 Örnek 1’de düğüm denklemiyle bulunan değerin aynısıdır: iki yöntem aynı doğrusal sistemi farklı yoldan çözer.`, verify: [P1_a + P1_b, D1_VA, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, V1 = V2 = 9 V', q: 'Uygulama devresinde (R1 = 1k, R2 = 2k, R3 = 1k) iki kaynağı da 9 V yaparsan R3 akımı ne olur? Süperpozisyonla bul, düğüm denklemiyle sağla.', steps: [`Yalnız V1: R2 ‖ R3 = 2k ‖ 1k ≈ 667 Ω; kaynaktan çıkan 9 / 1,667k = ${mA(P2.V1 / (S.R1 + par(S.R2, S.R3)))} mA; R3’e düşen pay 2k/3k: I₃′ = ${mA(P2_a)} mA.`, `Yalnız V2: R1 ‖ R3 = 500 Ω; kaynaktan çıkan 9 / 2,5k = ${mA(P2.V2 / (S.R2 + par(S.R1, S.R3)))} mA; R3’e düşen pay 1k/2k: I₃″ = ${mA(P2_b)} mA.`, `Toplam: I₃ = ${mA(P2_a)} + ${mA(P2_b)} = ${mA(P2_a + P2_b)} mA.`, `Sağlama (tek düğüm): V = (9/1k + 9/2k) / (1/1k + 1/2k + 1/1k) = ${fmt(P2_node)} V ⇒ I₃ = ${mA(P2_node / S.R3)} mA.`], result: `I₃ = ${mA(P2_a + P2_b)} mA. V1’in katkısı, V2’ninkinin iki katı: V1, R3’e daha küçük bir dirençle (1 kΩ) bağlı.`, verify: [P2_a + P2_b, P2_node / S.R3, 0.001] } },
      { example: { title: 'Örnek 3: güç neden toplanmaz?', q: 'Örnek 2’deki katkılarla R3’ün gücünü iki yoldan hesapla: önce akımları toplayıp, sonra güçleri toplayıp. Fark nereden geliyor?', steps: [`Doğru yol: P₃ = (I₃′ + I₃″)² · R3 = (${mA(P2_a + P2_b)} mA)² · 1 kΩ = ${fmt(P3_true * 1000)} mW.`, `Yanlış yol: P₃′ + P₃″ = (${mA(P2_a)}² + ${mA(P2_b)}²) mA² · 1 kΩ = ${fmt(P3_wrong * 1000)} mW.`, `Fark: (a + b)² = a² + b² + 2ab. Kayıp terim 2 · I₃′ · I₃″ · R3 = ${fmt(2 * P2_a * P2_b * S.R3 * 1000)} mW.`], result: `Gerçek güç ${fmt(P3_true * 1000)} mW; güçleri toplamak ${fmt(P3_true * 1000 - P3_wrong * 1000)} mW eksik verir. Önce akımı (ya da gerilimi) süperpoze et, gücü en sonda hesapla.`, verify: [P3_true - P3_wrong, 2 * P2_a * P2_b * S.R3, 0.001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Sıfırlanan gerilim kaynağını devreden çıkarıp yerini **boş** bırakmak. Gerilim kaynağının yerine tel gelir; boş bırakılan, akım kaynağının yeridir.' },
      { box: 'mistake', text: 'Katkıların yönünü karıştırmak. Her alt devrede akımın yönünü aynı referans oka göre işaretle; ters yöndeki katkı eksi işaretle toplanır. Bu devrede iki kaynak da R3’e aynı yönde akım ittiği için katkılar toplanıyor.' },
      { box: 'warn', title: 'Simülatör ile kâğıt', text: 'Uygulamada kaynağı “kapatmak” için gerilimini 0 V yapıyorsun. Ayarlı güç kaynağı simülatörde 0,01 Ω iç dirençli bir gerilim kaynağıdır; 0 V’ta bu, neredeyse ideal bir kısa devre demektir ve sonuç kâğıttakinden ölçülemeyecek kadar az sapar. Diyot ve transistör gibi doğrusal olmayan parçalar simülatörde Newton–Raphson ile yinelemeli çözülür; böyle bir devrede kaynakları tek tek açıp toplamak, ikisi birlikte açıkken ölçtüğünü vermez.' },
      ...DEEP14.superpozisyon.body,
      { recap: ['Doğrusal devrede her tepki, bağımsız kaynakların tek tek katkılarının toplamıdır.', 'Nedeni G·v = i sisteminde kaynakların yalnız sağ tarafta, toplam olarak görünmesidir.', 'Sıfırlama: gerilim kaynağı → kısa devre, akım kaynağı → açık devre; bağımlı kaynaklar devrede kalır.', 'Güç ve doğrusal olmayan elemanlar süperpoze edilmez; önce akım/gerilim toplanır, güç sonra hesaplanır.', 'En büyük kullanım: DC kutuplama ile AC sinyali ayrı ayrı çözmek.', DEEP14.superpozisyon.recap] },
      { check: [{ q: 'Uygulama devresinde V1’i 24 V yaparsan (V2 = 6 V) I₃ kaç mA olur? Yeniden çözmeden bul.', a: `Homojenlik: V1’in katkısı iki katına çıkar, ${mA(2 * i3a)} mA olur; V2’ninki değişmez (${mA(i3b)} mA). Toplam ${mA(2 * i3a + i3b)} mA.` }, { q: 'V2’nin + ucunu ters çevirirsen I₃ ne olur?', a: `V2’nin katkısı işaret değiştirir: I₃ = ${mA(i3a)} − ${mA(i3b)} = ${mA(i3a - i3b)} mA.` }, { q: 'Üç kaynaklı bir devrede süperpozisyonla kaç alt devre çözersin?', a: 'Üç: her birinde yalnız bir bağımsız kaynak açık. İstersen kaynakları gruplayarak da açabilirsin (ikisi birlikte + biri tek); ilke yine geçerlidir.' }, { q: 'Bir LED’li devrede iki kaynağın etkileri neden toplanmaz?', a: 'LED’in akımı gerilimiyle üstel ilişkilidir; devre doğrusal değildir. Bir kaynak tek başına LED’i iletime sokamayabilir, ikisi birlikte sokabilir; toplam katkıların toplamından çok farklı çıkar.' }, ...DEEP14.superpozisyon.check] },
    ],
  'l14-thevenin': [
      { h: 'Neden önemli?' },
      { p: 'Bir sensör modülünün çıkışına hangi ADC’yi bağlarsan bağla, modülün iç devresini her seferinde baştan çözmek istemezsin. Veri sayfaları da bunu bilir: bir kaynağı ya da çıkışı “açık devre gerilimi ve çıkış direnci” diye iki sayıyla verir. Bu iki sayı, Thevenin eşdeğerinin ta kendisidir. Bir pilin iç direnci, bir mikrofonun çıkış empedansı, bir güç kaynağının yük regülasyonu hep bu modelle anlatılır.' },
      { h: 'Thevenin teoremi' },
      { p: 'İki ucu (a–b) dışarı çıkan herhangi bir **doğrusal** ağ, dışarıdan bakıldığında **bir gerilim kaynağı V_th ve ona seri bir direnç R_th** ile tamamen aynı davranır. Bu sayede yük her değiştiğinde tüm devreyi yeniden çözmek gerekmez.' },
      { p: '“Aynı davranır” derken kastedilen, a–b uçlarındaki **gerilim–akım ilişkisinin** aynı olmasıdır. İç güç kaybı gibi ağın içindeki büyüklükler eşdeğerden okunamaz; eşdeğer yalnız dış dünyaya karşı bir maskedir.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(80, 75, 110, 80, 'doğrusal ağ')}${sym.wire([[135, 50], [170, 50]])}${sym.wire([[135, 100], [170, 100]])}${sym.dot(170, 50)}${sym.dot(170, 100)}${sym.text(178, 54, 'a', 'sk-p', 'start')}${sym.text(178, 104, 'b', 'sk-p', 'start')}${sym.text(205, 80, '≡', 'sk-t')}${sym.battery(245, 75, 'V_th')}${sym.wire([[245, 50], [245, 35], [270, 35]])}${sym.resistor(295, 35, 'R_th')}${sym.wire([[320, 35], [350, 35], [350, 50]])}${sym.wire([[245, 100], [245, 115], [350, 115], [350, 100]])}${sym.dot(350, 50)}${sym.dot(350, 100)}`, 390, 140), caption: 'Dışarıdan aynı V–I ilişkisi: V = V_th − R_th · I.' },
      { h: 'Türetme: neden her zaman bir doğru?' },
      { steps: ['a–b uçlarına bilinmeyen yükün yerine, ağdan I akımı çeken bir **test akım kaynağı** koy. Ağ doğrusal olduğu için süperpozisyon uygulanabilir.', 'Yalnız iç kaynaklar açık, test kaynağı 0 A (açık devre): uçlarda görülen gerilim tanım gereği V_oc’dir.', 'Yalnız test kaynağı açık, iç bağımsız kaynaklar sıfır: ağ artık kaynaksız bir direnç ağıdır; uçlardan I çekmek gerilimi −R_eş·I kadar değiştirir. R_eş, kaynaklar sıfırken a–b’den görülen dirençtir.', 'Topla: V = V_oc − R_eş · I. Bu, seri V_th–R_th devresinin denklemiyle aynıdır; V_th = V_oc, R_th = R_eş.'] },
      { formula: 'V_th = V_oc (açık devre gerilimi)\nI_N = I_sc (kısa devre akımı)\nR_th = V_oc / I_sc', where: 'R_th aynı zamanda tüm bağımsız kaynaklar sıfırlanınca a–b’den görülen dirençtir.' },
      { p: 'Üçüncü satır doğrudan V = V_oc − R_th·I doğrusundan çıkar: uçlar kısa devre edilince V = 0 olur, I = I_sc = V_oc / R_th. Yani doğrunun iki eksen kesişimi V_oc ve I_sc’dir; eğimi −R_th’dir.' },
      { p: `Bu devrede: V_th = 12 · 10k / (4,7k + 10k) ≈ **${VTH.toFixed(2).replace('.', ',')} V**, R_th = 2,2k + (4,7k ‖ 10k) ≈ **${(RTH / 1000).toFixed(2).replace('.', ',')} kΩ**.` },
      { table: { head: ['R_th bulma yolu', 'Nasıl', 'Ne zaman'], rows: [['Kaynakları sıfırla', 'V → kısa, I → açık; a–b’den direnci seri–paralel indir', 'Yalnız bağımsız kaynak varsa, kâğıtta en hızlısı'], ['V_oc / I_sc', 'İki ölçüm ya da iki hesap', 'Kısa devre güvenliyse, simülasyonda'], ['Test kaynağı', 'Kaynaklar sıfır, uçlara V_t uygula, I_t’yi bul: R_th = V_t / I_t', 'Bağımlı kaynak varsa tek genel yol'], ['Yük yöntemi', 'V_oc ve bilinen R_L ile V_L: R_th = R_L·(V_oc/V_L − 1)', 'Gerçek kaynaklar, piller']] } },
      { h: 'Norton eşdeğeri' },
      { p: 'Aynı ağ bir **akım kaynağı I_N ve ona paralel R_N = R_th** ile de gösterilebilir. Kaynak dönüşümü: I_N = V_th / R_th. Laboratuvarda R_th’yi ölçmenin en kolay yolu iki ölçümdür: önce açık devre gerilimi, sonra (güvenliyse) kısa devre akımı.' },
      { p: 'Dönüşümün sağlaması iki uç durumdur. Açık devrede Norton’un tüm akımı R_N’den geçer: V = I_N·R_th = V_th. Kısa devrede R_N’nin uçlarında gerilim kalmaz, tüm I_N dışarı akar: I = V_th / R_th. İki doğru iki noktada çakışıyorsa aynı doğrudur.' },
      { fig: sketch(`${ARROW_DEF}${sym.battery(40, 75, 'V_th')}${sym.wire([[40, 50], [40, 30], [60, 30]])}${sym.resistor(85, 30, 'R_th')}${sym.wire([[110, 30], [140, 30]])}${sym.wire([[40, 100], [40, 120], [140, 120]])}${sym.dot(140, 30)}${sym.dot(140, 120)}${sym.text(148, 34, 'a', 'sk-p', 'start')}${sym.text(148, 124, 'b', 'sk-p', 'start')}${sym.text(185, 80, '⇔', 'sk-t')}<circle class="sk-s" cx="240" cy="75" r="14"/>${sym.arrow(240, 86, 240, 64)}${sym.text(222, 79, 'I_N', 'sk-t', 'end')}${sym.wire([[240, 61], [240, 30], [360, 30]])}${sym.wire([[240, 89], [240, 120], [360, 120]])}${sym.resistor(300, 75, 'R_N', true)}${sym.wire([[300, 30], [300, 50]])}${sym.wire([[300, 100], [300, 120]])}${sym.dot(360, 30)}${sym.dot(360, 120)}${sym.text(368, 34, 'a', 'sk-p', 'start')}${sym.text(368, 124, 'b', 'sk-p', 'start')}`, 390, 140), caption: 'Kaynak dönüşümü: I_N = V_th / R_th ve R_N = R_th. Uçlardaki V–I doğrusu iki devrede aynıdır.' },
      { h: 'Çözümlü örnekler' },
      { fig: plot({ series: [{ fn: (i) => T1_VTH - (T1_RTH * i) / 1000, label: 'kaynak: V = V_th − R_th·I' }, { fn: (i) => (T1.RL * i) / 1000, label: 'yük: V = R_L·I', dash: true }], x0: 0, x1: 10, y0: 0, y1: 7, xlabel: 'I (mA)', ylabel: 'V (V)', marks: [{ x: T1_VL / T1.RL * 1000, y: T1_VL, label: 'çalışma noktası' }, { x: T1_ISC * 1000, y: 0, label: 'I_sc' }] }), caption: 'Örnek 1’in V–I doğrusu ve 1 kΩ yük doğrusu. Kesişim, yük bağlıyken uçlardaki gerilim ve akımdır.' },
      { example: { title: 'Örnek 1: gerilim bölücünün Thevenin eşdeğeri', q: `${T1.V} V kaynak, üstte R1 = 1 kΩ, altta R2 = 2 kΩ; çıkış R2’nin uçları. Thevenin eşdeğerini bul ve 1 kΩ yük bağlanınca çıkış gerilimini hesapla.`, steps: [`V_th: yük yokken bölücü, ${T1.V} · 2k / 3k = ${fmt(T1_VTH)} V.`, `R_th: kaynak kısa devre, a–b’den R1 ile R2 paralel görünür: 1k ‖ 2k ≈ ${fmt(T1_RTH, 0)} Ω.`, `Sağlama: I_sc = ${fmt(T1_VTH)} V / ${fmt(T1_RTH, 0)} Ω = ${mA(T1_ISC)} mA. Gerçekten de uçlar kısa devreyken R2 devre dışı kalır, akım ${T1.V} V / 1 kΩ = 9 mA olur.`, `Yükle: V_L = ${fmt(T1_VTH)} · 1k / (${fmt(T1_RTH, 0)} + 1000) = ${fmt(T1_VL)} V.`], result: `V_th = ${fmt(T1_VTH)} V, R_th ≈ ${fmt(T1_RTH, 0)} Ω. 1 kΩ yükte çıkış ${fmt(T1_VL)} V’a iner: bölücü, yüklendiğinde “söz verdiği” gerilimi veremez.`, verify: [T1_VL, 3.6, 0.001] } },
      { example: { title: 'Örnek 2: uygulama devresi, 4,7 kΩ yükle', q: 'Uygulamadaki kara kutuya (12 V, R1 = 4,7k, R2 = 10k, R3 = 2,2k) a–b uçlarından 4,7 kΩ yük bağlanırsa yük gerilimi ne olur? Thevenin ile bul, tüm devreyi çözerek sağla.', steps: [`Eşdeğer (teoriden): V_th ≈ ${fmt(VTH)} V, R_th ≈ ${fmt(RTH / 1000)} kΩ.`, `V_L = ${fmt(VTH)} · 4,7k / (${fmt(RTH / 1000)}k + 4,7k) ≈ ${fmt(T2_VL, 3)} V.`, `Sağlama, tek düğüm (R1–R2–R3 birleşimi, V_x): (V_x − 12)/4,7k + V_x/10k + V_x/(2,2k + 4,7k) = 0 ⇒ V_x ≈ ${fmt(T2_VX, 3)} V.`, `Bölücü: V_L = V_x · 4,7k / 6,9k ≈ ${fmt(T2_VLfull, 3)} V.`], result: `V_L ≈ ${fmt(T2_VL)} V; iki yol aynı sonucu verir. Yükü değiştirdiğinde yalnız ikinci adımı tekrarlaman yeter.`, verify: [T2_VL, T2_VLfull, 0.0001] } },
      { example: { title: 'Örnek 3: köprü ve galvanometre', q: `Wheatstone köprüsü: ${B.V} V kaynağa iki kol paralel. Sol kol: üstte 1 kΩ, altta 2 kΩ (orta nokta a). Sağ kol: üstte 2 kΩ, altta 1 kΩ (orta nokta b). a ile b arasına ${B.Rg} Ω’luk galvanometre bağlanırsa üzerinden kaç mA geçer?`, steps: [`Galvanometreyi çıkar, a–b’yi açık bırak: V_a = 12 · 2/3 = 8 V, V_b = 12 · 1/3 = 4 V ⇒ V_th = V_a − V_b = ${fmt(B_VTH)} V.`, `Kaynağı kısa devre et: a’dan 1k ‖ 2k, b’den 2k ‖ 1k görünür ve seri gelir: R_th = ${fmt(B_RTH, 0)} Ω.`, `I_g = ${fmt(B_VTH)} / (${fmt(B_RTH, 0)} + ${B.Rg}) ≈ ${mA(B_IG, 3)} mA.`, `Sağlama (iki düğümlü düğüm analizi): V_a ≈ ${fmt(B_VA, 3)} V, V_b ≈ ${fmt(B_VB, 3)} V, (V_a − V_b)/${B.Rg} ≈ ${mA(B_IGfull, 3)} mA.`], result: `I_g ≈ ${mA(B_IG)} mA, a’dan b’ye. Galvanometrenin direnci değişse bile yalnız son adımı tekrar edersin; köprü dengede (V_th = 0) olsaydı hiç akım geçmezdi.`, verify: [B_IG, B_IGfull, 0.0001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Gerçek bir güç kaynağının ya da pilin uçlarını kısa devre etmek tehlikelidir. Laboratuvarda I_sc yerine bilinen bir yük direnciyle ölçüm yapılır: R_th = R_L · (V_oc / V_L − 1).' },
      { box: 'mistake', text: 'R_th hesaplarken yükü (ya da ölçü aletini) devrede bırakmak. R_th, a–b’den **içeri** bakınca görülen dirençtir; yük dışarıda kalır. Bir başka sık hata, uçlara seri dirençleri (bu devrede R3) unutmaktır.' },
      { box: 'warn', title: 'Simülatör ile kâğıt', text: `Uygulamadaki kısa devre yolu kapalı anahtar (1 mΩ), ampermetre (0,01 Ω) ve kablolardan (her biri 1 mΩ) oluşur; kΩ’luk R_th’nin yanında I_sc’yi milyonda birkaç oranında düşürür. V_oc’yi ölçen voltmetre 10 MΩ’dur: R_th’nin yaklaşık ${fmt(1e7 / RTH, 0)} katı, yani okumayı yaklaşık %${fmt((100 * RTH) / (RTH + 1e7), 3)} düşürür. Gerçek dijital multimetreler çoğu zaman 10 MΩ’dur, analog aletlerin iç direnci ise çok daha düşük olabilir ve yüksek R_th’li devrede belirgin hata verir.` },
      ...DEEP14.thevenin.body,
      { recap: ['Her doğrusal iki uçlu ağın uçlarındaki V–I ilişkisi bir doğrudur: V = V_th − R_th·I.', 'V_th = V_oc, I_N = I_sc, R_th = V_oc / I_sc = kaynaklar sıfırken a–b’den görülen direnç.', 'Teoremin kanıtı süperpozisyondur: iç kaynakların katkısı + test akımının katkısı.', 'Norton: I_N paralel R_N = R_th; Thevenin ile kaynak dönüşümüyle birbirine çevrilir.', 'Yük değiştiğinde yalnız eşdeğer devreyi çöz; bağımlı kaynak varsa R_th test kaynağıyla bulunur.', DEEP14.thevenin.recap] },
      { check: [{ q: 'Bir pilin açık devre gerilimi 9,0 V, 100 Ω yük bağlanınca 8,1 V. İç direnci?', a: `Yük yöntemi: R_th = 100 · (9,0/8,1 − 1) ≈ ${fmt(100 * (9 / 8.1 - 1), 1)} Ω.` }, { q: 'Örnek 3’te köprüyü dengelemek (V_th = 0) için sağ kolun alt direnci kaç olmalı?', a: 'V_b = V_a = 8 V olmalı: alt direnç üsttekinin iki katı, yani 4 kΩ. Dengede galvanometre direncinden bağımsız olarak akım sıfırdır.' }, { q: 'Thevenin eşdeğerindeki R_th’de harcanan güç, gerçek ağın içinde harcanan güce eşit midir?', a: 'Hayır. Eşdeğer yalnız uçlardaki davranışı korur. Örneğin yüksüz Thevenin devresinde hiç güç harcanmaz, ama gerçek bölücüden sürekli akım geçer ve güç harcanır.' }, { q: 'Bir ağın V–I doğrusu yatay (eğim sıfır) çıksaydı ne anlardın?', a: 'R_th = 0: ağ ideal bir gerilim kaynağı gibi davranıyor, yük ne olursa olsun uç gerilimi değişmiyor. Bu durumda Norton eşdeğeri tanımsızdır (I_N sonsuz).' }, ...DEEP14.thevenin.check] },
    ],
  'l14-maxguc': [
      { h: 'Neden önemli?' },
      { p: 'Bir radyo anteninin yakaladığı sinyal mikrovatlar düzeyindedir; alıcı bu gücün mümkün olan en büyük kısmını almak ister. Bir güneş panelinin ürettiği güç ise ışığa ve yüke göre değişir; panel denetleyicisi yükü sürekli ayarlayarak en çok gücü çeker. İki durumda da soru aynıdır: Thevenin eşdeğeri sabit bir kaynaktan **en çok gücü** hangi yük alır? 14.4’teki eşdeğer burada doğrudan işe yarar.' },
      { h: 'Yük gücü' },
      { p: 'Yük direnci R_L’nin iki uç değerini düşün. R_L = 0 iken akım en büyüktür ama yükün uçlarında gerilim yoktur: P = 0. R_L → ∞ iken gerilim en büyüktür (V_th) ama akım yoktur: yine P = 0. Arada bir yerde güç en büyük olmalı; nerede olduğunu türev söyler.' },
      { fig: sketch(`${sym.battery(40, 85, 'V_th')}${sym.wire([[40, 60], [40, 35], [70, 35]])}${sym.resistor(95, 35, 'R_th')}${sym.wire([[120, 35], [160, 35]])}${sym.meter(180, 35, 'A')}${sym.wire([[192, 35], [240, 35], [240, 60]])}${sym.resistor(240, 85, 'R_L', true)}${sym.wire([[240, 110], [240, 140], [40, 140], [40, 110]])}${sym.wire([[240, 35], [310, 35], [310, 73]])}${sym.meter(310, 85, 'V')}${sym.wire([[310, 97], [310, 140], [240, 140]])}<rect class="sk-a" x="12" y="12" width="135" height="145" rx="8" style="stroke-dasharray:5 4"/>${sym.text(80, 168, 'Thevenin kaynağı')}`, 380, 175), caption: 'Uygulamadaki düzen: kesikli çerçeve “kaynak”, sağdaki R_L yüktür. P_L = V · I.' },
      { h: 'Türetme: R_L = R_th' },
      { steps: ['Akım: I = V_th / (R_th + R_L). Yük gücü: P_L = I² · R_L = V_th² · R_L / (R_th + R_L)².', 'Bölüm kuralıyla türev al: dP_L/dR_L = V_th² · [(R_th + R_L)² − R_L · 2(R_th + R_L)] / (R_th + R_L)⁴.', 'Payı (R_th + R_L) ile sadeleştir: dP_L/dR_L = V_th² · (R_th − R_L) / (R_th + R_L)³.', 'Türev R_L < R_th iken pozitif (güç artıyor), R_L > R_th iken negatif (güç azalıyor): tek kritik nokta R_L = R_th bir **maksimumdur**.', 'Yerine koy: P_max = V_th² · R_th / (2R_th)² = V_th² / (4R_th).'] },
      { formula: 'P_L = V_th² · R_L / (R_th + R_L)²', where: 'Thevenin eşdeğeri V_th, R_th olan kaynağa R_L yükü bağlı.' },
      { p: 'dP_L/dR_L = 0 yazılırsa (R_th + R_L) − 2R_L = 0 → **R_L = R_th** bulunur. Bu noktada P_max = V_th² / (4 R_th).' },
      { p: 'Oranı k = R_L / R_th diye tanımlarsan sonuç kaynaktan bağımsız bir biçim alır: P_L / P_max = 4k / (1 + k)² ve η = k / (1 + k). **Verim** (η), kaynağın ürettiği gücün yüke giden kesridir. Aşağıdaki tablo bu iki ifadeden kodla üretildi.' },
      { table: { head: ['k = R_L / R_th', 'P_L / P_max', 'Verim η'], rows: KS.map((k) => [fmt(k), `%${fmt((400 * k) / (1 + k) ** 2, 1)}`, `%${fmt((100 * k) / (1 + k), 1)}`]) } },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const r = 10 ** (1.5 + i / 40); return [Math.log10(r), (100 * r) / (1000 + r) ** 2 * 1000]; }), label: 'P_L (mW)' }, { pts: Array.from({ length: 121 }, (_, i) => { const r = 10 ** (1.5 + i / 40); return [Math.log10(r), (25 * r) / (1000 + r)]; }), label: 'Verim η (× 25)' }], x0: 1.5, x1: 4.5, y0: 0, y1: 26, xlabel: 'log₁₀ R_L (Ω)', ylabel: 'mW', vlines: [{ x: 3, label: 'R_L = R_th = 1 kΩ' }] }), caption: 'V_th = 10 V, R_th = 1 kΩ: güç 1 kΩ’da en büyük (25 mW). Verim R_L büyüdükçe artmaya devam eder.' },
      { h: 'Verim neden %50?' },
      { p: 'R_L = R_th iken akım iki eşit dirençten geçer: kaynağın ürettiği gücün **yarısı iç dirençte** ısıya döner. Verim η = R_L / (R_th + R_L).' },
      { table: { head: ['Uygulama', 'Hedef', 'Neden'], rows: [['Anten, RF, ses hoparlörü', 'Empedans uydurma (R_L = R_th)', 'Zayıf sinyalden en çok gücü almak'], ['Şebeke, güç kaynağı, akü', 'R_L ≫ R_th', 'Verim: kayıp ısıyı en aza indirmek'], ['Güneş paneli', 'MPPT (en büyük güç noktası izleme)', 'Panelin değişen iç direncine uymak']] } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: 50 Ω’luk kaynak, 75 Ω yük', q: `Bir sinyal üreteci V_th = ${G1.V} V, R_th = ${G1.R} Ω. Uçlarına ${G1.RL} Ω yük bağlanırsa yük gücü, bu kaynaktan alınabilecek en büyük güç ve verim ne olur?`, steps: [`Akım: I = ${G1.V} / (${G1.R} + ${G1.RL}) = ${mA(G1_I, 0)} mA.`, `Yük gücü: P_L = I² · R_L = (0,04)² · ${G1.RL} = ${fmt(G1_P * 1000, 0)} mW.`, `En büyük güç: P_max = ${G1.V}² / (4 · ${G1.R}) = ${fmt(G1_PMAX * 1000, 0)} mW.`, `Verim: η = ${G1.RL} / ${G1.R + G1.RL} = %${fmt((100 * G1.RL) / (G1.R + G1.RL), 0)}.`], result: `P_L = ${fmt(G1_P * 1000, 0)} mW; P_L / P_max = %${fmt((100 * G1_P) / G1_PMAX, 0)}. Yük %50 uyumsuz olsa da güç kaybı yalnız %4: eğri tepede çok düzdür.`, verify: [G1_P, 0.12, 0.001] } },
      { example: { title: 'Örnek 2: uygulama kaynağı, R_L = 470 Ω', q: 'Uygulamadaki kaynağa (10 V, R_th = 1 kΩ) 470 Ω yük bağlanırsa yük gücü ve verim ne olur? 220 Ω’a göre maksimuma yaklaştın mı?', steps: [`Akım: I = 10 / (1000 + 470) ≈ ${mA(G2.V / (G2.R + G2.RL))} mA.`, `P_L = 10² · 470 / 1470² ≈ ${fmt(G2_P * 1000)} mW.`, `η = 470 / 1470 ≈ %${fmt(G2_ETA * 100, 1)}.`, `k = 0,47; tablodaki formülle P_L / P_max = 4 · 0,47 / 1,47² ≈ %${fmt((400 * 0.47) / 1.47 ** 2, 1)}.`, `Karşılaştır: 220 Ω’da k = 0,22, P_L = 10² · 220 / 1220² ≈ ${fmt((100 * 220) / 1220 ** 2 * 1000)} mW ve P_L / P_max ≈ %${fmt((400 * 0.22) / 1.22 ** 2, 1)}.`], result: `P_L ≈ ${fmt(G2_P * 1000)} mW, verim ≈ %${fmt(G2_ETA * 100, 0)}. Evet, maksimuma yaklaştın: 220 Ω’daki ≈ %${fmt((400 * 0.22) / 1.22 ** 2, 0)}’dan ≈ %${fmt((400 * 0.47) / 1.47 ** 2, 0)}’ye çıktın. R_L, R_th’ye yaklaştıkça güç artmaya devam eder; tepe R_L = R_th’dedir.`, verify: [G2_P, 0.02175, 0.001] } },
      { example: { title: 'Örnek 3: 14.4’teki ağdan en büyük güç', q: '14.4’teki kara kutudan (12 V, R1 = 4,7k, R2 = 10k, R3 = 2,2k) en çok güç alan yük kaç ohm, bu güç kaç mW? Bu durumda 12 V kaynağın ürettiği gücün yüzde kaçı yüke gider?', steps: [`14.4’ten: V_th ≈ ${fmt(VTH)} V, R_th ≈ ${fmt(RTH, 0)} Ω. En iyi yük R_L = R_th ≈ ${fmt(RTH / 1000)} kΩ.`, `P_max = ${fmt(VTH)}² / (4 · ${fmt(RTH, 0)}) ≈ ${fmt(G3_PMAX * 1000)} mW.`, `Gerçek ağın içine dön: yük akımı ${mA(G3_IL, 3)} mA, R3’ün sol ucu V_x = V_L + I_L·R3 ≈ ${fmt(G3_VX)} V; kaynaktan çekilen akım (12 − V_x)/4,7k ≈ ${mA(G3_IS, 3)} mA.`, `Kaynak gücü: 12 · ${mA(G3_IS, 3)} mA ≈ ${fmt(TH.V * G3_IS * 1000)} mW. Oran ≈ %${fmt(G3_ETA * 100, 1)}.`], result: `R_L ≈ ${fmt(RTH / 1000)} kΩ, P_max ≈ ${fmt(G3_PMAX * 1000)} mW. Yüke giden pay yalnız ≈ %${fmt(G3_ETA * 100, 0)}: “%50 verim” eşdeğer devre için geçerlidir; gerçek ağın içindeki kayıp (R2’den sürekli akan akım gibi) farklıdır.`, verify: [G3_PMAX, VTH ** 2 / (4 * RTH), 0.0001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: '“Maksimum güç aktarımı = en verimli çalışma” sanmak. Elektrik şebekesi R_L = R_th’de çalışsaydı santralin ürettiği enerjinin yarısı hatlarda ısınırdı.' },
      { box: 'mistake', text: 'Teoremi ters kullanmak: R_th’yi seçebiliyorsan R_th = R_L yapmak değil, R_th’yi olabildiğince küçültmek yükün gücünü artırır. Teorem, kaynak **sabitken** yükün seçimi içindir.' },
      { box: 'warn', title: 'Simülatör ile kâğıt', text: 'Uygulamada R_th’yi 1 kΩ’luk bir direnç temsil ediyor; ayarlı kaynağın kendi 0,01 Ω iç direnci ve ampermetrenin 0,01 Ω’u buna eklenir, sonuç binde birin çok altında etkilenir. Dirençler 1 W anma güçlüdür; simülatör anma gücü aşılınca uyarı verir, bu devrede hiçbir dirençte 0,1 W’a ulaşılmadığı için uyarı çıkmaz. Gerçek bir masada %5 toleranslı iki direnç ile tepe biraz kayar; ama eğri düz olduğu için güç neredeyse değişmez. Tolerans simülatörde yalnız devre ayarlarında açıkken uygulanır.' },
      ...DEEP14.maxguc.body,
      { recap: ['Yük gücü P_L = V_th²·R_L/(R_th + R_L)²; iki uçta (R_L = 0 ve ∞) sıfırdır.', 'Türev V_th²(R_th − R_L)/(R_th + R_L)³: tek maksimum R_L = R_th, P_max = V_th²/(4R_th).', 'Bu noktada verim %50; verim η = R_L/(R_th + R_L) R_L büyüdükçe artar.', 'Eğri tepede düzdür: R_L’nin %25 sapması gücü %1–2 düşürür.', 'Teorem sabit kaynak için yük seçimidir; güç sistemleri verim için R_L ≫ R_th, RF ve ses empedans uydurur.', DEEP14.maxguc.recap] },
      { check: [{ q: 'V_th = 5 V, R_th = 8 Ω olan bir yükseltece 4 Ω ve 16 Ω hoparlör bağlarsan hangisi daha çok güç alır?', a: `İkisinde de k = 0,5 ya da 2: P/P_max = 4k/(1 + k)² ikisinde de %${fmt((400 * 0.5) / 1.5 ** 2, 1)}. Güçler eşittir (≈ ${fmt(((25 * 4) / 144) * 1000, 0)} mW); 16 Ω’da verim daha yüksektir.` }, { q: 'Kaynak gücünün %90’ını yüke aktarmak istersen R_L / R_th ne olmalı ve yük gücü P_max’ın yüzde kaçı olur?', a: `η = k/(1 + k) = 0,9 ⇒ k = 9. P/P_max = 36/100 = %36.` }, { q: 'Bir güneş paneli denetleyicisi (MPPT) neden yükü sürekli değiştirir?', a: 'Panelin eşdeğer iç direnci ışığa ve sıcaklığa göre değişir; ayrıca panel doğrusal değildir. Denetleyici, gücü ölçüp yükü ayarlayarak çalışma noktasını o anki tepeye taşır.' }, { q: `Örnek 3’te neden %50 yerine yaklaşık %${fmt(G3_ETA * 100, 0)} çıktı?`, a: 'Thevenin eşdeğerinin R_th’si gerçek ağdaki kayıpları temsil etmez. Gerçek ağda R2 yüke paralel sürekli akım çeker ve R1 bu akımı da taşır; bu kayıplar eşdeğerde görünmez.' }, ...DEEP14.maxguc.check] },
    ],
};
