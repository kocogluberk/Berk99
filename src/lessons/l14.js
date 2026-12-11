// Seviye 14 — Devre analizi (üniversite)
// Düğüm gerilimleri, çevre akımları, süperpozisyon, Thevenin–Norton, maksimum güç aktarımı.
import { lab, first, comps, I, V, sketch, sym, plot, ARROW_DEF } from './kit.js';

/** 2×2 doğrusal sistem: [a b; c d]·[x y] = [e f] (Cramer) */
export function solve2(a, b, c, d, e, f) {
  const det = a * d - b * c;
  return [(e * d - b * f) / det, (a * f - e * c) / det];
}
export const par = (...r) => 1 / r.reduce((s, x) => s + 1 / x, 0);
const amp = (x, label) => I(x, comps(x, 'ammeter').find((c) => c.label === label) || first(x, 'ammeter'));
const vm = (x, label) => V(x, comps(x, 'voltmeter').find((c) => c.label === label) || first(x, 'voltmeter'));
const byLabel = (x, label) => x.circuit.components.find((c) => c.label === label);

// 14.1 değerleri: V1 = 12 V, R1 = 1k, R2 = 2,2k, R3 = 1k, R4 = 4,7k, R5 = 1k, V2 = 9 V
export const N = { V1: 12, V2: 9, R1: 1000, R2: 2200, R3: 1000, R4: 4700, R5: 1000 };
export function nodal({ V1, V2, R1, R2, R3, R4, R5 } = N) {
  return solve2(1 / R1 + 1 / R2 + 1 / R3, -1 / R3, -1 / R3, 1 / R3 + 1 / R4 + 1 / R5, V1 / R1, V2 / R5);
}
export const [VA, VB] = nodal();

// 14.2 değerleri: V1 = 10 V, R1 = 1k, R3 = 2,2k (ortak), R2 = 470, V2 = 5 V (sağ göz)
export const M = { V1: 10, V2: 5, R1: 1000, R2: 470, R3: 2200 };
// Göz akımları saat yönünde: (R1+R3)·I1 − R3·I2 = V1 ; −R3·I1 + (R2+R3)·I2 = −V2
export const [I1, I2] = solve2(M.R1 + M.R3, -M.R3, -M.R3, M.R2 + M.R3, M.V1, -M.V2);

// 14.3 değerleri: V1 = 12 V, V2 = 6 V, R1 = 1k, R2 = 2k, R3 = 1k (orta kol)
export const S = { V1: 12, V2: 6, R1: 1000, R2: 2000, R3: 1000 };
export const i3a = (S.V1 / (S.R1 + par(S.R2, S.R3))) * (S.R2 / (S.R2 + S.R3));
export const i3b = (S.V2 / (S.R2 + par(S.R1, S.R3))) * (S.R1 / (S.R1 + S.R3));

// 14.4 değerleri: 12 V, R1 = 4,7k, R2 = 10k, R3 = 2,2k
export const TH = { V: 12, R1: 4700, R2: 10000, R3: 2200 };
export const VTH = (TH.V * TH.R2) / (TH.R1 + TH.R2);
export const RTH = TH.R3 + par(TH.R1, TH.R2);

 // 4 V kaynağından geçen akım = B’den R3 üzerinden toprağa giden akım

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
      { kind: 'predict', text: `V2’yi 8 V’a çıkarırsan I₂ negatif çıkar (≈ ${(solve2(M.R1 + M.R3, -M.R3, -M.R3, M.R2 + M.R3, M.V1, -8)[1] * 1000).toFixed(2).replace('.', ',').replace('-', '−')} mA). Bu ne demek?`, options: ['Hesap hatası', 'Sağ koldaki gerçek akım saat yönünün tersine akıyor', 'R2 yanmış', 'V2 akım üretmiyor'], answer: 1, why: `Göz akımı yönü keyfidir; negatif işaret yalnızca gerçek yönün ters olduğunu gösterir. V2 = 5 V iken I₂ ≈ +${(I2 * 1000).toFixed(2).replace('.', ',')} mA’dir: 10 V kaynağı 5 V kaynağına akım itiyor (onu “şarj ediyor”). V2 = 8 V’ta sağ koldaki akım yön değiştirir; artık V2 de devreye güç verir.` },
      { text: 'Yalnızca **V2**’nin gerilimini değiştirerek ortak koldaki akımı **artır**: A3 en az **4 mA** göstersin.', hint: 'Ortak kola iki kaynak da akım itiyor: sağ kaynağın gerilimini yükselt (≈ 10,2 V ve üstü).', check: (x) => amp(x, 'A3 (orta)') >= 0.004 && byLabel(x, 'R3').props.resistance === 2200, why: 'Göz denklemlerinde sağ taraftaki −V2 büyüdükçe I₂ daha negatif olur, I₁ − I₂ artar.' },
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
