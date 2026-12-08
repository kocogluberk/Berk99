// Seviye 14 — Devre analizi (üniversite)
// Düğüm gerilimleri, çevre akımları, süperpozisyon, Thevenin–Norton, maksimum güç aktarımı.
import { lab, first, comps, I, V, sketch, sym, plot, ARROW_DEF } from './kit.js';

/** 2×2 doğrusal sistem: [a b; c d]·[x y] = [e f] (Cramer) */
export function solve2(a, b, c, d, e, f) {
  const det = a * d - b * c;
  return [(e * d - b * f) / det, (a * f - e * c) / det];
}
const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);
const amp = (x, label) => I(x, comps(x, 'ammeter').find((c) => c.label === label) || first(x, 'ammeter'));
const vm = (x, label) => V(x, comps(x, 'voltmeter').find((c) => c.label === label) || first(x, 'voltmeter'));
const byLabel = (x, label) => x.circuit.components.find((c) => c.label === label);

// 14.1 değerleri: V1 = 12 V, R1 = 1k, R2 = 2,2k, R3 = 1k, R4 = 4,7k, R5 = 1k, V2 = 9 V
const N = { V1: 12, V2: 9, R1: 1000, R2: 2200, R3: 1000, R4: 4700, R5: 1000 };
export function nodal({ V1, V2, R1, R2, R3, R4, R5 } = N) {
  return solve2(1 / R1 + 1 / R2 + 1 / R3, -1 / R3, -1 / R3, 1 / R3 + 1 / R4 + 1 / R5, V1 / R1, V2 / R5);
}
const [VA, VB] = nodal();

// 14.2 değerleri: V1 = 10 V, R1 = 1k, R3 = 2,2k (ortak), R2 = 470, V2 = 5 V (sağ göz)
const M = { V1: 10, V2: 5, R1: 1000, R2: 470, R3: 2200 };
// Göz akımları saat yönünde: (R1+R3)·I1 − R3·I2 = V1 ; −R3·I1 + (R2+R3)·I2 = −V2
const [I1, I2] = solve2(M.R1 + M.R3, -M.R3, -M.R3, M.R2 + M.R3, M.V1, -M.V2);

// 14.3 değerleri: V1 = 12 V, V2 = 6 V, R1 = 1k, R2 = 2k, R3 = 1k (orta kol)
const S = { V1: 12, V2: 6, R1: 1000, R2: 2000, R3: 1000 };
const i3a = (S.V1 / (S.R1 + par(S.R2, S.R3))) * (S.R2 / (S.R2 + S.R3));
const i3b = (S.V2 / (S.R2 + par(S.R1, S.R3))) * (S.R1 / (S.R1 + S.R3));

// 14.4 değerleri: 12 V, R1 = 4,7k, R2 = 10k, R3 = 2,2k
const TH = { V: 12, R1: 4700, R2: 10000, R3: 2200 };
const VTH = (TH.V * TH.R2) / (TH.R1 + TH.R2);
const RTH = TH.R3 + par(TH.R1, TH.R2);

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
const D3_IS = D3_VB / D3.R3; // 4 V kaynağından geçen akım = B’den R3 üzerinden toprağa giden akım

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
const P2_node = (P2.V1 / S.R1 + P2.V2 / S.R2) / (1 / S.R1 + 1 / S.R2 + 1 / S.R3); // doğrudan düğüm çözümü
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
const T2_VX = (TH.V / TH.R1) / (1 / TH.R1 + 1 / TH.R2 + 1 / (TH.R3 + T2_RL)); // tüm devre çözümüyle sağlama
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
const G3_VX = VTH / 2 + G3_IL * TH.R3; // R1–R2 birleşim düğümü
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

export const L14 = [
  // ------------------------------------------------------------------ 14.1
  {
    id: 'l14-dugum',
    level: 14,
    title: '14.1 Düğüm gerilimleri yöntemi',
    tagline: 'KAY + Ohm = doğrusal denklem sistemi',
    duration: '30 dk',
    parts: ['2 DC kaynak', '5 direnç', 'Voltmetre', 'Toprak'],
    goals: ['Referans düğüm seçip bilinmeyen düğüm gerilimlerini tanımlamak', 'Her düğüm için KAY denklemini iletkenliklerle yazmak', 'Denklem sistemini matris (Cramer) ile çözüp simülasyonla doğrulamak'],
    theory: [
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
      { example: { title: 'Örnek 3: süper düğüm', q: `Yukarıdaki şekil: ${D3.Vs} V kaynak R1 = 1 kΩ ile A’ya bağlı, A’dan toprağa R2 = 2 kΩ, A ile B arasında + ucu A’da ${D3.Vx} V kaynak, B’den toprağa R3 = 4 kΩ. V_A, V_B ve ${D3.Vx} V kaynağından geçen akım?`, steps: ['Kaynağın akımı bilinmediği için A ve B’yi süper düğüm yap; dışarı çıkan akımlar: (V_A − 12)/1k + V_A/2k + V_B/4k = 0.', `Kısıt: V_A − V_B = ${D3.Vx}.`, `İkinciyi birinciye koy: V_A · (1 + 0,5 + 0,25) mS = 12 mA + ${D3.Vx}/4k = ${fmt(12 + 1000 * D3.Vx / D3.R3)} mA ⇒ V_A ≈ ${fmt(D3_VA, 3)} V.`, `V_B = V_A − ${D3.Vx} ≈ ${fmt(D3_VB, 3)} V. Kaynaktan geçen akım B’den R3 ile toprağa gidenle aynıdır: ${fmt(D3_VB, 3)}/4k ≈ ${mA(D3_IS, 3)} mA.`], result: `V_A ≈ ${fmt(D3_VA)} V, V_B ≈ ${fmt(D3_VB)} V; ${D3.Vx} V kaynağından ≈ ${mA(D3_IS, 3)} mA geçer (A’dan B’ye).`, verify: [D3_VA, 52 / 7, 0.001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Bir terimde (V_A − V_B), diğerinde (V_B − V_A) yazmak normaldir; hata, aynı denklem içinde akım yönünü karıştırmaktır. Kural: “bu düğümün gerilimi eksi komşunun gerilimi”.' },
      { box: 'mistake', text: 'Köşegene direnç toplamı (R1 + R2 + R3) yazmak. Paralel yollar iletkenlikle toplanır; köşegen G1 + G2 + G3’tür. Birim kontrolü yap: matrisin her elemanı siemens, sağ taraf amper olmalı.' },
      { box: 'warn', title: 'Simülatör ile kâğıt', text: 'Simülatörde her kablo 1 mΩ, ayarlı güç kaynağının iç direnci 0,01 Ω, voltmetrenin iç direnci 10 MΩ’dur. Bunlar kΩ’luk dirençlerin yanında binde birin çok altında fark yaratır. Dirençlerin ±%5 toleransı yalnız devre ayarlarında tolerans açıkken uygulanır; kapalıyken her direnç tam yazılan değerdedir. Gerçek bir masada ise %5’lik dirençlerle V_A birkaç yüz mV kayabilir.' },
      { recap: ['Referans düğüm seç; kalan n − 1 düğüm gerilimi bilinmeyendir (bir KAY denklemi her zaman fazlalıktır).', 'Her dal akımını “bu düğüm eksi komşu, bölü R” diye yaz, çıkanları topla, sıfıra eşitle.', 'Sonuç G·v = i: köşegen düğüme dokunan iletkenliklerin toplamı, köşegen dışı aradaki iletkenliğin eksisi.', 'Akım kaynakları doğrudan sağ tarafa girer; iki düğüm arasındaki gerilim kaynağı süper düğüm ve kısıt denklemi ister.', 'Simülatörler (MNA) matrisi damgalama ile kurar; gerilim kaynakları için ek akım bilinmeyeni ekler.'] },
      { check: [{ q: 'Düğüm matrisinde bir satırın elemanları toplamı neden çoğu zaman pozitiftir?', a: 'Köşegen, düğüme dokunan tüm iletkenliklerin toplamıdır; köşegen dışı yalnız komşu düğümlere giden iletkenliklerin eksisidir. Aradaki fark düğümün toprağa (ya da kaynağa) olan iletkenliğidir; düğüm hiçbir şekilde referansa bağlı değilse satır toplamı sıfır olur ve matris tekilleşir.' }, { q: 'Bir düğüme yalnızca ideal bir akım kaynağı ve bir kondansatör bağlıysa DC çözüm neden başarısız olur?', a: 'DC’de kondansatör açık devredir; düğümün toprağa iletkenliği sıfır olur, G matrisinin o satırı sıfırlanır ve sistem tekil kalır. Akım kaynağının akımının gidecek yolu yoktur.' }, { q: 'Örnek 2’de V_A neden V_B’nin altına düştü?', a: 'R2 2,2 kΩ’dan 1 kΩ’a inince A’nın toprağa iletkenliği iki katından fazla arttı ve A geriliminin “çekildiği” yer toprak oldu. B tarafı 9 V’a 1 kΩ ile bağlı kaldığı için A’nın üstünde kaldı.' }, { q: 'Bir gerilim kaynağının bir ucu toprağa bağlıysa süper düğüme gerek var mı?', a: 'Hayır. Öbür ucun gerilimi doğrudan bilinir (kaynak değeri); o düğüm bilinmeyen olmaktan çıkar, denklem sayısı bir azalır.' }] },
    ],
    setup() {
      const L = lab();
      const s1 = L.add('dcsupply', { voltage: 12 }, -11, 1, 1);
      const s2 = L.add('dcsupply', { voltage: 9 }, 11, 1, 1);
      const r1 = L.add('resistor', { resistance: 1000 }, -7, -4);
      const r2 = L.add('resistor', { resistance: 2200 }, -3, 1, 1);
      const r3 = L.add('resistor', { resistance: 1000 }, 0, -4);
      const r4 = L.add('resistor', { resistance: 4700 }, 3, 1, 1);
      const r5 = L.add('resistor', { resistance: 1000 }, 7, -4);
      const g = L.add('ground', {}, 0, 6);
      const va = L.add('voltmeter', {}, -4, 7);
      const vb = L.add('voltmeter', {}, 4, 7);
      r1.label = 'R1'; r2.label = 'R2'; r3.label = 'R3'; r4.label = 'R4'; r5.label = 'R5';
      va.label = 'V_A'; vb.label = 'V_B';
      L.wire(L.T(s1, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 0), L.T(r3, 0), 'orange');
      L.wire(L.T(r3, 1), L.T(r4, 0), 'blue');
      L.wire(L.T(r4, 0), L.T(r5, 0), 'blue');
      L.wire(L.T(r5, 1), L.T(s2, '+'), 'red');
      L.wire(L.T(s1, '−'), L.T(r2, 1), 'black');
      L.wire(L.T(r2, 1), L.T(g, 0), 'black');
      L.wire(L.T(g, 0), L.T(r4, 1), 'black');
      L.wire(L.T(r4, 1), L.T(s2, '−'), 'black');
      L.wire(L.T(va, '+'), L.T(r2, 0), 'orange');
      L.wire(L.T(va, '−'), L.T(g, 0), 'black');
      L.wire(L.T(vb, '+'), L.T(r4, 0), 'blue');
      L.wire(L.T(vb, '−'), L.T(g, 0), 'black');
      L.note('A düğümü: R1–R2–R3 · B düğümü: R3–R4–R5', 0, -8);
      return L.c;
    },
    setupText: 'İki kaynaklı, iki bilinmeyen düğümlü devre. **V_A** ve **V_B** voltmetreleri düğüm gerilimlerini toprağa göre gösteriyor. Önce kâğıtta çöz, sonra ölçümle karşılaştır.',
    steps: [
      { kind: 'calc', text: 'A düğümünün köşegen iletkenliği G1 + G2 + G3 kaç **mS**?', unit: 'mS', answer: (1 / 1000 + 1 / 2200 + 1 / 1000) * 1000, tol: 0.02, why: '1 + 0,4545 + 1 ≈ 2,45 mS.' },
      { kind: 'calc', text: 'Düğüm denklemlerini çöz: **V_A** kaç volt?', unit: 'V', answer: VA, tol: 0.03, why: `Cramer ile V_A ≈ ${VA.toFixed(2)} V, V_B ≈ ${VB.toFixed(2)} V.` },
      { kind: 'measure', text: 'V_A voltmetresinin gösterdiği değer (V)?', unit: 'V', answer: (x) => vm(x, 'V_A'), tol: 0.02, abs: 0.02, why: 'Ölçüm el hesabıyla aynı: çözücü de aynı düğüm denklemlerini çözüyor.' },
      { kind: 'predict', text: 'R3’ten geçen akım hangi yönde akar?', options: ['A’dan B’ye', 'B’den A’ya', 'Akım yok'], answer: VA > VB ? 0 : 1, why: `Akım yüksek potansiyelden düşüğe akar: V_A ≈ ${VA.toFixed(2)} V, V_B ≈ ${VB.toFixed(2)} V.` },
      { text: 'Yalnızca **R2**’yi değiştirerek V_A’yı **6,0 V ± 0,2 V** yap.', hint: 'V_A’yı düşürmek için A’dan toprağa giden iletkenliği artır: R2’yi küçült. Denklemi R2 için çöz ya da deneyerek yaklaş (≈ 890 Ω civarı).', check: (x) => { const v = vm(x, 'V_A'); const r1 = byLabel(x, 'R1'); const r3 = byLabel(x, 'R3'); return Math.abs(v - 6) <= 0.2 && r1.props.resistance === 1000 && r3.props.resistance === 1000; }, why: 'Tasarım problemi analizin tersidir: istenen düğüm gerilimi için bilinmeyen eleman değerini çözmek.' },
    ],
    quiz: [
      { q: 'Düğüm iletkenlik matrisinde köşegen dışı terim neyi gösterir?', options: ['İki düğüm arasındaki iletkenliğin eksi işaretlisini', 'Kaynak gerilimini', 'Düğümün toprağa direncini', 'Göz akımını'], answer: 0, explain: 'G_ij = −(i ile j arasındaki iletkenlik). Matris simetriktir (bağımlı kaynak yoksa).' },
      { q: '5 düğümlü bir devrede kaç düğüm denklemi gerekir?', options: ['5', '4', '3', '10'], answer: 1, explain: 'Biri referans: n − 1 = 4 bilinmeyen.' },
      { q: 'İki bilinmeyen düğüm arasına doğrudan gerilim kaynağı bağlıysa ne yapılır?', options: ['Kaynak yok sayılır', 'Süper düğüm tanımlanır', 'Çevre yöntemine geçmek zorunludur', 'Kaynak kısa devre yapılır'], answer: 1, explain: 'İki düğümün KAY’ı birleştirilir ve kaynak kısıtı ayrı denklem olarak eklenir.' },
    ],
    summary: ['Referans seç, n − 1 düğüm gerilimini bilinmeyen yap.', 'Her düğüm için KAY: Σ (V_düğüm − V_komşu)/R = 0.', 'Matris biçimi G·v = i; SPICE ve bu simülatör de bunu çözer.', 'Gerilim kaynağı iki düğüm arasındaysa süper düğüm.'],
  },

  // ------------------------------------------------------------------ 14.2
  {
    id: 'l14-cevre',
    level: 14,
    title: '14.2 Çevre (göz) akımları yöntemi',
    tagline: 'KGY ile göz başına bir denklem',
    duration: '30 dk',
    parts: ['2 DC kaynak', '3 direnç', '3 ampermetre'],
    goals: ['Düzlemsel devrede göz akımlarını tanımlamak', 'Her göz için KGY denklemini yazmak', 'Ortak koldaki gerçek akımın göz akımlarının farkı olduğunu görmek'],
    theory: [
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
      { recap: ['Her göze saat yönünde bir göz akımı ata; göz akımları KAY’ı kendiliğinden sağlar, yalnız KGY yazılır.', 'Ortak koldaki gerçek akım göz akımlarının farkıdır.', 'Direnç matrisi: köşegen gözün toplam direnci, köşegen dışı ortak direncin eksisi; sağ taraf gözdeki kaynakların cebirsel toplamı.', 'Bağımsız denklem sayısı b − n + 1; düzlemsel devrede göz sayısına eşittir.', 'Negatif göz akımı hata değil, gerçek yönün ters olduğunu gösterir. Ortak koldaki akım kaynağı süper göz ister.'] },
      { check: [{ q: 'Aynı devreyi düğüm ve göz yöntemiyle çözerken hangisini seçersin: 4 düğüm, 7 dal?', a: 'Düğüm: n − 1 = 3 denklem; göz: b − n + 1 = 4 denklem. Daha az bilinmeyenli olan düğüm yöntemi daha kısadır.' }, { q: 'Örnek 3’te R5’i 0 Ω yaparsan matrisin hangi elemanı değişir ve I₃ ne olur?', a: 'Yalnız R_33 = R4 + R5 değişir (4 kΩ → 2 kΩ). Üçüncü göz daha az dirençli olur, R4’ü kısa devre eden yol açılır; I₃ büyür, I₂ − I₃ (R4 akımı) sıfıra iner.' }, { q: 'Bir gözü saat yönünde, komşusunu saat yönünün tersine tanımlarsan ne değişir?', a: 'Ortak kolda iki akım aynı yönde geçer; ortak direncin köşegen dışı terimi + işaretli olur ve ortak kol akımı I₁ + I₂ yazılır. Fiziksel sonuçlar aynıdır; matris yine simetriktir ama “köşegen dışı hep eksi” kuralı bozulur ve işaret hatası yapmak kolaylaşır.' }, { q: 'Göz yöntemiyle iki gözlü bir devrede hiç kaynak yoksa göz akımları ne olur?', a: 'Sağ taraf sıfırdır; direnç matrisi tekil olmadığı sürece tek çözüm I₁ = I₂ = 0’dır. Pasif direnç ağı kendi kendine akım üretmez.' }] },
    ],
    setup() {
      const L = lab();
      const s1 = L.add('dcsupply', { voltage: 10 }, -11, 1, 1);
      const s2 = L.add('dcsupply', { voltage: 5 }, 11, 1, 1);
      const a1 = L.add('ammeter', {}, -8, -4);
      const r1 = L.add('resistor', { resistance: 1000 }, -4, -4);
      const a3 = L.add('ammeter', {}, 0, -1, 1);
      const r3 = L.add('resistor', { resistance: 2200 }, 0, 3, 1);
      const r2 = L.add('resistor', { resistance: 470 }, 4, -4);
      const a2 = L.add('ammeter', {}, 8, -4);
      r1.label = 'R1'; r2.label = 'R2'; r3.label = 'R3';
      a1.label = 'A1 (sol)'; a2.label = 'A2 (sağ)'; a3.label = 'A3 (orta)';
      s2.label = 'V2';
      L.wire(L.T(s1, '+'), L.T(a1, '+'), 'red');
      L.wire(L.T(a1, '−'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(a3, '+'), 'orange');
      L.wire(L.T(a3, '−'), L.T(r3, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(a2, '−'), 'blue');
      L.wire(L.T(a2, '+'), L.T(s2, '+'), 'blue');
      L.wire(L.T(r3, 1), L.T(s1, '−'), 'black');
      L.wire(L.T(r3, 1), L.T(s2, '−'), 'black');
      L.note('Göz 1: 10 V–R1–R3 · Göz 2: R3–R2–5 V', 0, 8);
      return L.c;
    },
    setupText: 'İki gözlü devre. Üç ampermetre: **A1** sol kolu, **A2** sağ kolu, **A3** ortak kolu (R3) ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Göz denklemlerini çöz: **I₁** kaç mA?', unit: 'mA', answer: I1 * 1000, tol: 0.03, why: `Cramer: I₁ ≈ ${(I1 * 1000).toFixed(2)} mA, I₂ ≈ ${(I2 * 1000).toFixed(2)} mA.` },
      { kind: 'measure', text: 'A1 (sol kol) kaç mA gösteriyor?', unit: 'mA', answer: (x) => amp(x, 'A1 (sol)') * 1000, tol: 0.03, abs: 0.02, why: 'Sol koldan yalnızca I₁ geçer.' },
      { kind: 'calc', text: 'Ortak kol (R3) akımı I₁ − I₂ kaç mA?', unit: 'mA', answer: (I1 - I2) * 1000, tol: 0.03, why: 'A3 bu değeri gösterir: ortak kol iki göz akımının farkını taşır.' },
      { kind: 'predict', text: 'I₂ negatif çıktı. Bu ne demek?', options: ['Hesap hatası', 'Sağ koldaki gerçek akım saat yönünün tersine akıyor', 'R2 yanmış', 'V2 akım üretmiyor'], answer: 1, why: 'Göz akımı yönü keyfidir; negatif işaret yalnızca gerçek yönün ters olduğunu gösterir. Burada 10 V kaynağı 5 V kaynağına akım itiyor (onu “şarj ediyor”).' },
      { text: 'Yalnızca **V2**’nin gerilimini değiştirerek ortak koldaki akımı **artır**: A3 en az **4 mA** göstersin.', hint: 'Ortak kola iki kaynak da akım itiyor: sağ kaynağın gerilimini yükselt (≈ 10 V civarı).', check: (x) => amp(x, 'A3 (orta)') >= 0.004 && byLabel(x, 'R3').props.resistance === 2200, why: 'Göz denklemlerinde sağ taraftaki −V2 büyüdükçe I₂ daha negatif olur, I₁ − I₂ artar.' },
    ],
    quiz: [
      { q: 'Ortak koldaki gerçek akım nedir?', options: ['I₁ + I₂', 'I₁ − I₂ (aynı yönlü sayıldığında)', 'Yalnızca I₁', 'Sıfır'], answer: 1, explain: 'İki göz akımı ortak koldan zıt yönde geçer.' },
      { q: 'b = 6 dal, n = 4 düğüm olan devrede kaç göz denklemi gerekir?', options: ['2', '3', '4', '6'], answer: 1, explain: 'b − n + 1 = 6 − 4 + 1 = 3.' },
      { q: 'Göz yöntemi hangi devrelere doğrudan uygulanamaz?', options: ['Düzlemsel olmayan (kesişen) devrelere', 'İki kaynaklı devrelere', 'DC devrelere', 'Direnç içeren devrelere'], answer: 0, explain: 'Göz kavramı düzlemsel çizim gerektirir; genel durumda düğüm yöntemi kullanılır.' },
    ],
    summary: ['Her göze bir göz akımı, her göz için KGY.', 'Ortak kol akımı = göz akımlarının farkı.', 'Negatif sonuç: gerçek yön ters.', 'Denklem sayısı b − n + 1; düzlemsel devre gerekir.'],
  },

  // ------------------------------------------------------------------ 14.3
  {
    id: 'l14-superpozisyon',
    level: 14,
    title: '14.3 Süperpozisyon ilkesi',
    tagline: 'Kaynakları teker teker aç',
    duration: '25 dk',
    parts: ['2 DC kaynak', '3 direnç', 'Ampermetre'],
    goals: ['Doğrusallık ve süperpozisyon ilkesini açıklamak', 'Bağımsız kaynakları sıfırlamanın (gerilim kaynağı → kısa devre) anlamını kavramak', 'Gücün süperpozisyonla bulunamayacağını göstermek'],
    theory: [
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
      { recap: ['Doğrusal devrede her tepki, bağımsız kaynakların tek tek katkılarının toplamıdır.', 'Nedeni G·v = i sisteminde kaynakların yalnız sağ tarafta, toplam olarak görünmesidir.', 'Sıfırlama: gerilim kaynağı → kısa devre, akım kaynağı → açık devre; bağımlı kaynaklar devrede kalır.', 'Güç ve doğrusal olmayan elemanlar süperpoze edilmez; önce akım/gerilim toplanır, güç sonra hesaplanır.', 'En büyük kullanım: DC kutuplama ile AC sinyali ayrı ayrı çözmek.'] },
      { check: [{ q: 'Uygulama devresinde V1’i 24 V yaparsan (V2 = 6 V) I₃ kaç mA olur? Yeniden çözmeden bul.', a: `Homojenlik: V1’in katkısı iki katına çıkar, ${mA(2 * i3a)} mA olur; V2’ninki değişmez (${mA(i3b)} mA). Toplam ${mA(2 * i3a + i3b)} mA.` }, { q: 'V2’nin + ucunu ters çevirirsen I₃ ne olur?', a: `V2’nin katkısı işaret değiştirir: I₃ = ${mA(i3a)} − ${mA(i3b)} = ${mA(i3a - i3b)} mA.` }, { q: 'Üç kaynaklı bir devrede süperpozisyonla kaç alt devre çözersin?', a: 'Üç: her birinde yalnız bir bağımsız kaynak açık. İstersen kaynakları gruplayarak da açabilirsin (ikisi birlikte + biri tek); ilke yine geçerlidir.' }, { q: 'Bir LED’li devrede iki kaynağın etkileri neden toplanmaz?', a: 'LED’in akımı gerilimiyle üstel ilişkilidir; devre doğrusal değildir. Bir kaynak tek başına LED’i iletime sokamayabilir, ikisi birlikte sokabilir; toplam katkıların toplamından çok farklı çıkar.' }] },
    ],
    setup() {
      const L = lab();
      const s1 = L.add('dcsupply', { voltage: 12 }, -10, 1, 1);
      const s2 = L.add('dcsupply', { voltage: 6 }, 10, 1, 1);
      const r1 = L.add('resistor', { resistance: 1000 }, -5, -4);
      const r2 = L.add('resistor', { resistance: 2000 }, 5, -4);
      const a = L.add('ammeter', {}, 0, -1, 1);
      const r3 = L.add('resistor', { resistance: 1000 }, 0, 3, 1);
      s1.label = 'V1'; s2.label = 'V2'; r1.label = 'R1'; r2.label = 'R2'; r3.label = 'R3';
      L.wire(L.T(s1, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(a, '+'), 'orange');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(s2, '+'), 'red');
      L.wire(L.T(a, '−'), L.T(r3, 0), 'orange');
      L.wire(L.T(r3, 1), L.T(s1, '−'), 'black');
      L.wire(L.T(r3, 1), L.T(s2, '−'), 'black');
      L.note('Kaynağı “kapatmak” = gerilimini 0 V yapmak (kısa devre)', 0, 7);
      return L.c;
    },
    setupText: 'İki kaynak ortak bir R3 yükünü besliyor. Ampermetre R3 akımını ölçüyor. Kaynakları sırayla **0 V** yaparak katkıları ayrı ayrı ölçeceksin.',
    steps: [
      { kind: 'measure', text: 'Her iki kaynak açıkken R3 akımı (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.03, abs: 0.02, why: `Teori: ${((i3a + i3b) * 1000).toFixed(2)} mA.` },
      { text: '**V2**’yi 0 V yap (V1 = 12 V kalsın).', hint: 'V2’yi seç → Gerilim 0.', check: (x) => byLabel(x, 'V2').props.voltage === 0 && byLabel(x, 'V1').props.voltage === 12, why: 'İdeal gerilim kaynağının 0 V hâli kısa devredir.' },
      { kind: 'measure', text: 'Yalnız V1’in katkısı I₃′ (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.03, abs: 0.02, why: `Teori: 12 / (1k + 2k‖1k) × 2k/3k ≈ ${(i3a * 1000).toFixed(2)} mA.` },
      { text: 'Şimdi **V1 = 0 V**, **V2 = 6 V** yap.', check: (x) => byLabel(x, 'V1').props.voltage === 0 && byLabel(x, 'V2').props.voltage === 6, why: 'Bu kez yalnız V2 etkin.' },
      { kind: 'calc', text: `Yalnız V2’nin katkısı ≈ ${(i3b * 1000).toFixed(2).replace('.', ',')} mA. Toplam I₃ = I₃′ + I₃″ kaç mA?`, unit: 'mA', answer: (i3a + i3b) * 1000, tol: 0.03, why: 'İlk adımda ölçtüğün toplam akımın aynısı: süperpozisyon doğrulandı.' },
      { kind: 'predict', text: 'R3’ün gücü P₃′ + P₃″ olarak bulunabilir mi?', options: ['Evet', 'Hayır: güç akımın karesiyle orantılı, doğrusal değil'], answer: 1, why: `${(i3a * 1000).toFixed(2)}² + ${(i3b * 1000).toFixed(2)}² ≠ ${((i3a + i3b) * 1000).toFixed(2)}² (mA², 1 kΩ’da mW).` },
    ],
    quiz: [
      { q: 'Süperpozisyonda akım kaynağı nasıl sıfırlanır?', options: ['Kısa devre', 'Açık devre', 'Ters çevrilir', 'Yarıya indirilir'], answer: 1, explain: '0 A veren eleman açık devredir.' },
      { q: 'Hangi devreye süperpozisyon uygulanamaz?', options: ['Yalnız dirençli devre', 'RC devresi', 'Diyotlu doğrultucu', 'İki kaynaklı direnç ağı'], answer: 2, explain: 'Diyot doğrusal değildir.' },
    ],
    summary: ['Doğrusal devrede tepki = kaynak katkılarının toplamı.', 'Gerilim kaynağı → kısa, akım kaynağı → açık; bağımlı kaynaklar kalır.', 'Güç ve doğrusal olmayan elemanlar süperpoze edilmez.'],
  },

  // ------------------------------------------------------------------ 14.4
  {
    id: 'l14-thevenin',
    level: 14,
    title: '14.4 Thevenin ve Norton eşdeğeri',
    tagline: 'Karmaşık ağı tek kaynak + tek dirence indir',
    duration: '30 dk',
    parts: ['DC kaynak', '3 direnç', 'Voltmetre', 'Ampermetre', 'Anahtar'],
    goals: ['Açık devre gerilimi ve kısa devre akımını ölçmek', 'R_th = V_oc / I_sc ilişkisini kullanmak', 'Thevenin ile Norton eşdeğerleri arasında dönüşüm yapmak'],
    theory: [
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
      { recap: ['Her doğrusal iki uçlu ağın uçlarındaki V–I ilişkisi bir doğrudur: V = V_th − R_th·I.', 'V_th = V_oc, I_N = I_sc, R_th = V_oc / I_sc = kaynaklar sıfırken a–b’den görülen direnç.', 'Teoremin kanıtı süperpozisyondur: iç kaynakların katkısı + test akımının katkısı.', 'Norton: I_N paralel R_N = R_th; Thevenin ile kaynak dönüşümüyle birbirine çevrilir.', 'Yük değiştiğinde yalnız eşdeğer devreyi çöz; bağımlı kaynak varsa R_th test kaynağıyla bulunur.'] },
      { check: [{ q: 'Bir pilin açık devre gerilimi 9,0 V, 100 Ω yük bağlanınca 8,1 V. İç direnci?', a: `Yük yöntemi: R_th = 100 · (9,0/8,1 − 1) ≈ ${fmt(100 * (9 / 8.1 - 1), 1)} Ω.` }, { q: 'Örnek 3’te köprüyü dengelemek (V_th = 0) için sağ kolun alt direnci kaç olmalı?', a: 'V_b = V_a = 8 V olmalı: alt direnç üsttekinin iki katı, yani 4 kΩ. Dengede galvanometre direncinden bağımsız olarak akım sıfırdır.' }, { q: 'Thevenin eşdeğerindeki R_th’de harcanan güç, gerçek ağın içinde harcanan güce eşit midir?', a: 'Hayır. Eşdeğer yalnız uçlardaki davranışı korur. Örneğin yüksüz Thevenin devresinde hiç güç harcanmaz, ama gerçek bölücüden sürekli akım geçer ve güç harcanır.' }, { q: 'Bir ağın V–I doğrusu yatay (eğim sıfır) çıksaydı ne anlardın?', a: 'R_th = 0: ağ ideal bir gerilim kaynağı gibi davranıyor, yük ne olursa olsun uç gerilimi değişmiyor. Bu durumda Norton eşdeğeri tanımsızdır (I_N sonsuz).' }] },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 12 }, -11, 1, 1);
      const r1 = L.add('resistor', { resistance: 4700 }, -7, -4);
      const r2 = L.add('resistor', { resistance: 10000 }, -3, 1, 1);
      const r3 = L.add('resistor', { resistance: 2200 }, 1, -4);
      const vm1 = L.add('voltmeter', {}, 6, 1, 1);
      const sw = L.add('switch', { closed: false }, 10, -4);
      const am = L.add('ammeter', {}, 10, 4);
      r1.label = 'R1'; r2.label = 'R2'; r3.label = 'R3'; sw.label = 'Kısa devre anahtarı';
      L.wire(L.T(s, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(r3, 0), 'orange');
      L.wire(L.T(r3, 1), L.T(vm1, '+'), 'blue');
      L.wire(L.T(r3, 1), L.T(sw, 0), 'blue');
      L.wire(L.T(sw, 1), L.T(am, '+'), 'blue');
      L.wire(L.T(am, '−'), L.T(vm1, '−'), 'black');
      L.wire(L.T(vm1, '−'), L.T(r2, 1), 'black');
      L.wire(L.T(r2, 1), L.T(s, '−'), 'black');
      L.note('a–b uçları: voltmetrenin bağlı olduğu iki nokta', 2, 7);
      return L.c;
    },
    setupText: 'Solda “kara kutu” ağ (12 V, R1, R2, R3). Sağda a–b uçlarına voltmetre ve **açık** bir kısa devre anahtarı + ampermetre bağlı.',
    steps: [
      { kind: 'measure', text: 'Anahtar açıkken a–b gerilimi **V_oc** (V)?', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), tol: 0.02, abs: 0.02, why: `R3’ten akım geçmez; V_oc = R2 üzerindeki gerilim = ${VTH.toFixed(2)} V.` },
      { text: 'Anahtarı kapatarak a–b uçlarını **kısa devre** et.', check: (x) => first(x, 'switch').props.closed && I(x, first(x, 'ammeter')) > 0.001, why: 'Şimdi ampermetre kısa devre akımını ölçüyor.' },
      { kind: 'measure', text: 'Kısa devre akımı **I_sc** (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.03, abs: 0.02, why: `I_sc = V_th / R_th ≈ ${((VTH / RTH) * 1000).toFixed(2)} mA.` },
      { kind: 'calc', text: 'R_th = V_oc / I_sc kaç **kΩ**?', unit: 'kΩ', answer: RTH / 1000, tol: 0.03, why: `${VTH.toFixed(2)} V / ${((VTH / RTH) * 1000).toFixed(2)} mA ≈ ${(RTH / 1000).toFixed(2)} kΩ = R3 + R1‖R2.` },
      { kind: 'calc', text: 'a–b’ye 10 kΩ yük bağlansa yük gerilimi kaç V olur? (Thevenin eşdeğeriyle)', unit: 'V', answer: (VTH * 10000) / (RTH + 10000), tol: 0.03, why: 'V_L = V_th · R_L / (R_th + R_L): tüm devreyi yeniden çözmeye gerek kalmadı.' },
      { kind: 'predict', text: 'Norton eşdeğerinde akım kaynağı ve direnç nasıl bağlanır?', options: ['I_N ile R_N seri', 'I_N ile R_N paralel, R_N = R_th', 'R_N = 0'], answer: 1, why: 'Kaynak dönüşümü: seri V_th–R_th ⇔ paralel I_N–R_th.' },
    ],
    quiz: [
      { q: 'V_oc = 6 V, I_sc = 3 mA ise R_th?', options: ['18 Ω', '2 kΩ', '0,5 kΩ', '6 kΩ'], answer: 1, explain: '6 / 0,003 = 2000 Ω.' },
      { q: 'R_th’yi kaynaklar sıfırlanarak bulurken 12 V’luk ideal gerilim kaynağı yerine ne konur?', options: ['Açık devre', 'Kısa devre', '12 Ω', 'Akım kaynağı'], answer: 1, explain: 'Gerilim kaynağı sıfırlanınca kısa devre olur.' },
      { q: 'Thevenin ve Norton eşdeğerlerinde aynı olan nedir?', options: ['Kaynak türü', 'İç direnç (R_th = R_N)', 'Bağlantı biçimi', 'Hiçbiri'], answer: 1, explain: 'I_N = V_th / R_th, direnç aynıdır.' },
    ],
    summary: ['Her doğrusal iki uçlu ağ = V_th + seri R_th (ya da I_N ‖ R_N).', 'V_th = V_oc, I_N = I_sc, R_th = V_oc / I_sc.', 'Yük değiştiğinde yalnız eşdeğer devreyi çöz.'],
  },

  // ------------------------------------------------------------------ 14.5
  {
    id: 'l14-maxguc',
    level: 14,
    title: '14.5 Maksimum güç aktarımı',
    tagline: 'R_L = R_th, verim %50',
    duration: '25 dk',
    parts: ['DC kaynak', 'İç direnç (1 kΩ)', 'Yük direnci', 'Voltmetre', 'Ampermetre'],
    goals: ['Yük gücünü R_L’nin fonksiyonu olarak yazmak', 'Türev alarak maksimum noktayı bulmak', 'Maksimum güç ile maksimum verim arasındaki farkı açıklamak'],
    theory: [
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
      { example: { title: 'Örnek 2: uygulama kaynağı, R_L = 470 Ω', q: 'Uygulamadaki kaynağa (10 V, R_th = 1 kΩ) 470 Ω yük bağlanırsa yük gücü ve verim ne olur? 220 Ω’a göre maksimuma yaklaştın mı?', steps: [`Akım: I = 10 / (1000 + 470) ≈ ${mA(G2.V / (G2.R + G2.RL))} mA.`, `P_L = 10² · 470 / 1470² ≈ ${fmt(G2_P * 1000)} mW.`, `η = 470 / 1470 ≈ %${fmt(G2_ETA * 100, 1)}.`, `k = 0,47; tablodaki formülle P_L / P_max = 4 · 0,47 / 1,47² ≈ %${fmt((400 * 0.47) / 1.47 ** 2, 1)}.`], result: `P_L ≈ ${fmt(G2_P * 1000)} mW, verim ≈ %${fmt(G2_ETA * 100, 0)}. R_L, R_th’ye yaklaştıkça güç artmaya devam eder; tepe R_L = R_th’dedir.`, verify: [G2_P, 0.02175, 0.001] } },
      { example: { title: 'Örnek 3: 14.4’teki ağdan en büyük güç', q: '14.4’teki kara kutudan (12 V, R1 = 4,7k, R2 = 10k, R3 = 2,2k) en çok güç alan yük kaç ohm, bu güç kaç mW? Bu durumda 12 V kaynağın ürettiği gücün yüzde kaçı yüke gider?', steps: [`14.4’ten: V_th ≈ ${fmt(VTH)} V, R_th ≈ ${fmt(RTH, 0)} Ω. En iyi yük R_L = R_th ≈ ${fmt(RTH / 1000)} kΩ.`, `P_max = ${fmt(VTH)}² / (4 · ${fmt(RTH, 0)}) ≈ ${fmt(G3_PMAX * 1000)} mW.`, `Gerçek ağın içine dön: yük akımı ${mA(G3_IL, 3)} mA, R3’ün sol ucu V_x = V_L + I_L·R3 ≈ ${fmt(G3_VX)} V; kaynaktan çekilen akım (12 − V_x)/4,7k ≈ ${mA(G3_IS, 3)} mA.`, `Kaynak gücü: 12 · ${mA(G3_IS, 3)} mA ≈ ${fmt(TH.V * G3_IS * 1000)} mW. Oran ≈ %${fmt(G3_ETA * 100, 1)}.`], result: `R_L ≈ ${fmt(RTH / 1000)} kΩ, P_max ≈ ${fmt(G3_PMAX * 1000)} mW. Yüke giden pay yalnız ≈ %${fmt(G3_ETA * 100, 0)}: “%50 verim” eşdeğer devre için geçerlidir; gerçek ağın içindeki kayıp (R2’den sürekli akan akım gibi) farklıdır.`, verify: [G3_PMAX, VTH ** 2 / (4 * RTH), 0.0001] } },
      { h: 'Sık hatalar ve gerçek dünya' },
      { box: 'mistake', text: '“Maksimum güç aktarımı = en verimli çalışma” sanmak. Elektrik şebekesi R_L = R_th’de çalışsaydı santralin ürettiği enerjinin yarısı hatlarda ısınırdı.' },
      { box: 'mistake', text: 'Teoremi ters kullanmak: R_th’yi seçebiliyorsan R_th = R_L yapmak değil, R_th’yi olabildiğince küçültmek yükün gücünü artırır. Teorem, kaynak **sabitken** yükün seçimi içindir.' },
      { box: 'warn', title: 'Simülatör ile kâğıt', text: 'Uygulamada R_th’yi 1 kΩ’luk bir direnç temsil ediyor; ayarlı kaynağın kendi 0,01 Ω iç direnci ve ampermetrenin 0,01 Ω’u buna eklenir, sonuç binde birin çok altında etkilenir. Dirençler 1 W anma güçlüdür; simülatör anma gücü aşılınca uyarı verir, bu devrede hiçbir dirençte 0,1 W’a ulaşılmadığı için uyarı çıkmaz. Gerçek bir masada %5 toleranslı iki direnç ile tepe biraz kayar; ama eğri düz olduğu için güç neredeyse değişmez. Tolerans simülatörde yalnız devre ayarlarında açıkken uygulanır.' },
      { recap: ['Yük gücü P_L = V_th²·R_L/(R_th + R_L)²; iki uçta (R_L = 0 ve ∞) sıfırdır.', 'Türev V_th²(R_th − R_L)/(R_th + R_L)³: tek maksimum R_L = R_th, P_max = V_th²/(4R_th).', 'Bu noktada verim %50; verim η = R_L/(R_th + R_L) R_L büyüdükçe artar.', 'Eğri tepede düzdür: R_L’nin %25 sapması gücü %1–2 düşürür.', 'Teorem sabit kaynak için yük seçimidir; güç sistemleri verim için R_L ≫ R_th, RF ve ses empedans uydurur.'] },
      { check: [{ q: 'V_th = 5 V, R_th = 8 Ω olan bir yükseltece 4 Ω ve 16 Ω hoparlör bağlarsan hangisi daha çok güç alır?', a: `İkisinde de k = 0,5 ya da 2: P/P_max = 4k/(1 + k)² ikisinde de %${fmt((400 * 0.5) / 1.5 ** 2, 1)}. Güçler eşittir (≈ ${fmt(((25 * 4) / 144) * 1000, 0)} mW); 16 Ω’da verim daha yüksektir.` }, { q: 'Kaynak gücünün %90’ını yüke aktarmak istersen R_L / R_th ne olmalı ve yük gücü P_max’ın yüzde kaçı olur?', a: `η = k/(1 + k) = 0,9 ⇒ k = 9. P/P_max = 36/100 = %36.` }, { q: 'Bir güneş paneli denetleyicisi (MPPT) neden yükü sürekli değiştirir?', a: 'Panelin eşdeğer iç direnci ışığa ve sıcaklığa göre değişir; ayrıca panel doğrusal değildir. Denetleyici, gücü ölçüp yükü ayarlayarak çalışma noktasını o anki tepeye taşır.' }, { q: `Örnek 3’te neden %50 yerine yaklaşık %${fmt(G3_ETA * 100, 0)} çıktı?`, a: 'Thevenin eşdeğerinin R_th’si gerçek ağdaki kayıpları temsil etmez. Gerçek ağda R2 yüke paralel sürekli akım çeker ve R1 bu akımı da taşır; bu kayıplar eşdeğerde görünmez.' }] },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 10 }, -10, 1, 1);
      const rth = L.add('resistor', { resistance: 1000, ratedPower: 1 }, -5, -4);
      const am = L.add('ammeter', {}, 1, -4);
      const rl = L.add('resistor', { resistance: 220, ratedPower: 1 }, 6, 1, 1);
      const vmt = L.add('voltmeter', {}, 10, 1, 1);
      rth.label = 'R_th (iç direnç)'; rl.label = 'R_L (yük)';
      L.wire(L.T(s, '+'), L.T(rth, 0), 'red');
      L.wire(L.T(rth, 1), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(rl, 0), 'orange');
      L.wire(L.T(rl, 0), L.T(vmt, '+'), 'orange');
      L.wire(L.T(rl, 1), L.T(vmt, '−'), 'black');
      L.wire(L.T(rl, 1), L.T(s, '−'), 'black');
      L.note('Thevenin kaynağı: 10 V + 1 kΩ', -7, 6);
      return L.c;
    },
    setupText: 'Thevenin kaynağı (10 V, R_th = 1 kΩ) ile **R_L = 220 Ω** yük. Voltmetre ve ampermetreyle yük gücünü bulacaksın.',
    steps: [
      { kind: 'measure', text: 'R_L = 220 Ω iken yük gücü P_L = V·I kaç **mW**?', unit: 'mW', answer: (x) => V(x, first(x, 'voltmeter')) * I(x, first(x, 'ammeter')) * 1000, tol: 0.03, abs: 0.05, why: `100 · 220 / 1220² ≈ ${((100 * 220) / 1220 ** 2 * 1000).toFixed(2)} mW.` },
      { kind: 'calc', text: 'Bu kaynaktan alınabilecek **en büyük** güç kaç mW?', unit: 'mW', answer: 25, tol: 0.02, why: 'P_max = V_th² / (4 R_th) = 100 / 4000 = 25 mW.' },
      { text: 'R_L’yi değiştirerek yük gücünü en az **24,5 mW** yap.', hint: 'R_L = R_th.', check: (x) => V(x, first(x, 'voltmeter')) * I(x, first(x, 'ammeter')) >= 0.0245, why: 'Eğri tepesinde düzdür: R_L 800 Ω–1,25 kΩ arasında güç en fazla ~%1,2 düşer.' },
      { kind: 'calc', text: 'Bu çalışma noktasında verim η kaç **%**?', unit: '%', answer: 50, tol: 0.03, why: 'η = R_L / (R_th + R_L) = 1/2.' },
      { kind: 'predict', text: 'R_L = 10 kΩ yapılırsa ne olur?', options: ['Güç de verim de artar', 'Güç azalır (~8,3 mW), verim artar (~%91)', 'Güç artar, verim azalır'], answer: 1, why: 'P = 100·10k/11k² ≈ 8,3 mW; η = 10/11 ≈ %91.' },
    ],
    quiz: [
      { q: 'R_th = 50 Ω olan bir antene en çok güç aktaran yük?', options: ['0 Ω', '25 Ω', '50 Ω', '∞'], answer: 2, explain: 'R_L = R_th.' },
      { q: 'V_th = 12 V, R_th = 4 Ω ise P_max?', options: ['36 W', '9 W', '3 W', '144 W'], answer: 1, explain: '144 / 16 = 9 W.' },
      { q: 'Maksimum güç aktarımında verim?', options: ['%100', '%75', '%50', '%25'], answer: 2, explain: 'Gücün yarısı iç dirençte harcanır.' },
    ],
    summary: ['P_L en büyük: R_L = R_th, P_max = V_th²/(4R_th).', 'Bu noktada verim %50.', 'Güç sistemleri verim için R_L ≫ R_th; RF/ses empedans uydurur.'],
  },
];
