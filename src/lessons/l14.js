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
      { h: 'Yöntemin fikri' },
      { p: 'n düğümlü bir devrede bir düğüm **referans (toprak, 0 V)** seçilir; kalan n − 1 düğümün gerilimi bilinmeyendir. Her bilinmeyen düğüm için **Kirchhoff akım yasası (KAY)** yazılır: düğümden çıkan akımların toplamı sıfırdır. Dal akımları Ohm yasasıyla düğüm gerilimleri cinsinden yazıldığı için sonuç doğrudan **doğrusal bir denklem sistemi** olur.' },
      { fig: nodeFig, caption: 'İki bilinmeyenli devre: A ve B düğümleri. Alt hat referans düğümdür.' },
      { formula: 'A:  (V_A − 12)/R1 + V_A/R2 + (V_A − V_B)/R3 = 0\nB:  (V_B − 9)/R5 + V_B/R4 + (V_B − V_A)/R3 = 0', where: 'Her terim “düğümden komşuya giden akım”dır. Bilinmeyen akım yönü seçmek gerekmez.' },
      { h: 'Matris biçimi: G · v = i' },
      { p: 'Denklemler iletkenlik (G = 1/R, birim siemens) cinsinden düzenlenirse **düğüm iletkenlik matrisi** ortaya çıkar. Köşegen: düğüme bağlı tüm iletkenliklerin toplamı; köşegen dışı: iki düğüm arasındaki iletkenliğin **eksi** işaretlisi. Sağ taraf: kaynakların düğüme “ittiği” akımlar (V/R).' },
      { table: { head: ['', 'V_A', 'V_B', '= i'], rows: [['A', 'G1 + G2 + G3', '−G3', '12·G1'], ['B', '−G3', 'G3 + G4 + G5', '9·G5']] } },
      { p: `Çözüm (Cramer): **V_A ≈ ${VA.toFixed(2).replace('.', ',')} V**, **V_B ≈ ${VB.toFixed(2).replace('.', ',')} V**. SPICE gibi tüm devre simülatörleri — bu uygulamanın çözücüsü de — tam olarak bu **değiştirilmiş düğüm analizi (MNA)** matrisini kurup çözer.` },
      { box: 'tip', text: 'Gerilim kaynağı iki bilinmeyen düğüm arasındaysa iki düğümü tek bir **süper düğüm** olarak ele al: kaynağın içinden geçen akım bilinmediği için iki düğümün KAY’ını toplar, ek denklem olarak V_x − V_y = V_kaynak yazarsın.' },
      { box: 'mistake', text: 'Bir terimde (V_A − V_B), diğerinde (V_B − V_A) yazmak normaldir; hata, aynı denklem içinde akım yönünü karıştırmaktır. Kural: “bu düğümün gerilimi eksi komşunun gerilimi”.' },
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
      { h: 'Göz akımı nedir?' },
      { p: 'Düzlemsel (kesişen tel olmadan çizilebilen) bir devrede her “pencere” bir **göz**dür. Her göze saat yönünde dolaşan hayali bir **göz akımı** atanır. Bir dalın gerçek akımı, o daldan geçen göz akımlarının cebirsel toplamıdır: dış kollarda tek göz akımı, **ortak kolda iki göz akımının farkı** akar.' },
      { fig: sketch(`${ARROW_DEF}${sym.battery(30, 85, '10 V')}${sym.wire([[30, 60], [30, 30], [60, 30]])}${sym.resistor(90, 30, 'R1 1k')}${sym.wire([[115, 30], [190, 30]])}${sym.resistor(190, 85, 'R3 2,2k', true)}${sym.wire([[190, 30], [190, 60]])}${sym.wire([[190, 110], [190, 140]])}${sym.wire([[190, 30], [265, 30]])}${sym.resistor(290, 30, 'R2 470')}${sym.wire([[315, 30], [350, 30], [350, 60]])}${sym.battery(350, 85, '5 V')}${sym.wire([[30, 110], [30, 140], [350, 140], [350, 110]])}<path class="sk-a" d="M95 65 a 26 26 0 1 1 -1 0" marker-end="url(#ar)"/>${sym.text(110, 92, 'I₁', 'sk-al')}<path class="sk-a" d="M255 65 a 26 26 0 1 1 -1 0" marker-end="url(#ar)"/>${sym.text(270, 92, 'I₂', 'sk-al')}`, 380, 160), caption: 'İki göz, saat yönünde I₁ ve I₂. R3’ten geçen akım I₁ − I₂.' },
      { formula: 'Göz 1:  (R1 + R3)·I₁ − R3·I₂ = 10\nGöz 2:  −R3·I₁ + (R2 + R3)·I₂ = −5', where: 'Sağ gözde saat yönünde dolaşınca 5 V kaynağına + ucundan girilir: bu bir gerilim düşümüdür, sağ tarafa −5 yazılır.' },
      { p: `Çözüm: **I₁ ≈ ${(I1 * 1000).toFixed(2).replace('.', ',')} mA**, **I₂ ≈ ${(I2 * 1000).toFixed(2).replace('.', ',')} mA**. Negatif çıkan bir göz akımı, gerçek akımın varsayılanın tersine (saat yönünün tersine) aktığını söyler. Ortak koldaki akım I₁ − I₂ ≈ ${((I1 - I2) * 1000).toFixed(2).replace('.', ',')} mA (aşağı doğru).` },
      { table: { head: ['Yöntem', 'Bilinmeyen', 'Denklem sayısı', 'Uygun olduğu durum'], rows: [['Düğüm', 'Düğüm gerilimleri', 'n − 1', 'Çok paralel kol, akım kaynakları'], ['Göz', 'Göz akımları', 'b − n + 1', 'Düzlemsel, çok seri eleman, gerilim kaynakları']] } },
      { box: 'tip', text: 'Ortak kolda bir **akım kaynağı** varsa iki gözü birleştiren **süper göz** kullanılır: kaynağı içeren kol çıkarılarak dış çevre için KGY yazılır, ek denklem olarak I₁ − I₂ = I_kaynak eklenir.' },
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
      { h: 'Doğrusal devre' },
      { p: 'Direnç, kondansatör, bobin ve bağımlı doğrusal kaynaklardan oluşan bir devre **doğrusaldır**: tepki uyarıyla orantılıdır. Birden çok bağımsız kaynak varsa herhangi bir akım ya da gerilim, **her kaynağın tek başına** oluşturduğu katkıların toplamıdır.' },
      { formula: 'I₃ = I₃′ (yalnız V1) + I₃″ (yalnız V2)', where: 'Diğer kaynaklar sıfırlanır: gerilim kaynağı → kısa devre (0 V), akım kaynağı → açık devre (0 A).' },
      { p: `Bu devrede (V1 = 12 V, V2 = 6 V, R1 = 1k, R2 = 2k, R3 = 1k): yalnız V1 → **I₃′ ≈ ${(i3a * 1000).toFixed(2).replace('.', ',')} mA**; yalnız V2 → **I₃″ ≈ ${(i3b * 1000).toFixed(2).replace('.', ',')} mA**; toplam **≈ ${((i3a + i3b) * 1000).toFixed(2).replace('.', ',')} mA**.` },
      { h: 'Neyin süperpozisyonu yapılamaz?' },
      { list: ['**Güç:** P = I²R doğrusal değildir. (I′ + I″)² ≠ I′² + I″².', '**Doğrusal olmayan elemanlar:** diyot, transistör, doyuma giden op-amp.', '**Bağımlı kaynaklar sıfırlanmaz:** yalnızca bağımsız kaynaklar kapatılır.'] },
      { box: 'tip', text: 'Süperpozisyonun en büyük kullanım alanı **farklı frekanslı** kaynaklardır: DC kutuplama ile AC sinyal ayrı ayrı analiz edilir (Seviye 17’deki küçük sinyal analizi tam olarak budur).' },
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
      { h: 'Thevenin teoremi' },
      { p: 'İki ucu (a–b) dışarı çıkan herhangi bir **doğrusal** ağ, dışarıdan bakıldığında **bir gerilim kaynağı V_th ve ona seri bir direnç R_th** ile tamamen aynı davranır. Bu sayede yük her değiştiğinde tüm devreyi yeniden çözmek gerekmez.' },
      { fig: sketch(`${ARROW_DEF}${sym.box(80, 75, 110, 80, 'doğrusal ağ')}${sym.wire([[135, 50], [170, 50]])}${sym.wire([[135, 100], [170, 100]])}${sym.dot(170, 50)}${sym.dot(170, 100)}${sym.text(178, 54, 'a', 'sk-p', 'start')}${sym.text(178, 104, 'b', 'sk-p', 'start')}${sym.text(205, 80, '≡', 'sk-t')}${sym.battery(245, 75, 'V_th')}${sym.wire([[245, 50], [245, 35], [270, 35]])}${sym.resistor(295, 35, 'R_th')}${sym.wire([[320, 35], [350, 35], [350, 50]])}${sym.wire([[245, 100], [245, 115], [350, 115], [350, 100]])}${sym.dot(350, 50)}${sym.dot(350, 100)}`, 390, 140), caption: 'Dışarıdan aynı V–I ilişkisi: V = V_th − R_th · I.' },
      { formula: 'V_th = V_oc (açık devre gerilimi)\nI_N = I_sc (kısa devre akımı)\nR_th = V_oc / I_sc', where: 'R_th aynı zamanda tüm bağımsız kaynaklar sıfırlanınca a–b’den görülen dirençtir.' },
      { p: `Bu devrede: V_th = 12 · 10k / (4,7k + 10k) ≈ **${VTH.toFixed(2).replace('.', ',')} V**, R_th = 2,2k + (4,7k ‖ 10k) ≈ **${(RTH / 1000).toFixed(2).replace('.', ',')} kΩ**.` },
      { h: 'Norton eşdeğeri' },
      { p: 'Aynı ağ bir **akım kaynağı I_N ve ona paralel R_N = R_th** ile de gösterilebilir. Kaynak dönüşümü: I_N = V_th / R_th. Laboratuvarda R_th’yi ölçmenin en kolay yolu iki ölçümdür: önce açık devre gerilimi, sonra (güvenliyse) kısa devre akımı.' },
      { box: 'mistake', text: 'Gerçek bir güç kaynağının ya da pilin uçlarını kısa devre etmek tehlikelidir. Laboratuvarda I_sc yerine bilinen bir yük direnciyle ölçüm yapılır: R_th = R_L · (V_oc / V_L − 1).' },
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
      { h: 'Yük gücü' },
      { formula: 'P_L = V_th² · R_L / (R_th + R_L)²', where: 'Thevenin eşdeğeri V_th, R_th olan kaynağa R_L yükü bağlı.' },
      { p: 'dP_L/dR_L = 0 yazılırsa (R_th + R_L) − 2R_L = 0 → **R_L = R_th** bulunur. Bu noktada P_max = V_th² / (4 R_th).' },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const r = 10 ** (1.5 + i / 40); return [Math.log10(r), (100 * r) / (1000 + r) ** 2 * 1000]; }), label: 'P_L (mW)' }, { pts: Array.from({ length: 121 }, (_, i) => { const r = 10 ** (1.5 + i / 40); return [Math.log10(r), (25 * r) / (1000 + r)]; }), label: 'Verim η (× 25)' }], x0: 1.5, x1: 4.5, y0: 0, y1: 26, xlabel: 'log₁₀ R_L (Ω)', ylabel: 'mW', vlines: [{ x: 3, label: 'R_L = R_th = 1 kΩ' }] }), caption: 'V_th = 10 V, R_th = 1 kΩ: güç 1 kΩ’da en büyük (25 mW). Verim R_L büyüdükçe artmaya devam eder.' },
      { h: 'Verim neden %50?' },
      { p: 'R_L = R_th iken akım iki eşit dirençten geçer: kaynağın ürettiği gücün **yarısı iç dirençte** ısıya döner. Verim η = R_L / (R_th + R_L).' },
      { table: { head: ['Uygulama', 'Hedef', 'Neden'], rows: [['Anten, RF, ses hoparlörü', 'Empedans uydurma (R_L = R_th)', 'Zayıf sinyalden en çok gücü almak'], ['Şebeke, güç kaynağı, akü', 'R_L ≫ R_th', 'Verim: kayıp ısıyı en aza indirmek'], ['Güneş paneli', 'MPPT (en büyük güç noktası izleme)', 'Panelin değişen iç direncine uymak']] } },
      { box: 'mistake', text: '“Maksimum güç aktarımı = en verimli çalışma” sanmak. Elektrik şebekesi R_L = R_th’de çalışsaydı santralin ürettiği enerjinin yarısı hatlarda ısınırdı.' },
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
      { text: 'R_L’yi değiştirerek yük gücünü en az **24,5 mW** yap.', hint: 'R_L = R_th.', check: (x) => V(x, first(x, 'voltmeter')) * I(x, first(x, 'ammeter')) >= 0.0245, why: 'Eğri tepesinde düzdür: R_L 800 Ω–1,25 kΩ arasında güç %1’den az değişir.' },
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
