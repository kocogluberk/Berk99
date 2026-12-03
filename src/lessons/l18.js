// Seviye 18 — Elektronik II: işlemsel yükselteç devreleri ve osilatörler (üniversite)
// İdeal op-amp kuralları, evirici/evirmeyen, toplayıcı ve fark yükselteci, integratör, Sallen–Key filtre, Schmitt ve osilatör.
import { lab, first, comps, scopePP, plot, sketch, sym, byLabel } from './kit.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
// LM358 modelinin ±9 V beslemede çıkış sınırları
const VSAT_H = 9 - 1.5;
const VSAT_L = -9 + 0.02;

/** ±9 V çift besleme + toprak düğümü. Dönen: { g (toprak parçası), vcc, vee } terminal referansları */
function dual(L, x, z) {
  const sp = L.add('dcsupply', { voltage: 9 }, x, z - 3, 1);
  const sn = L.add('dcsupply', { voltage: 9 }, x, z + 3, 1);
  const g = L.add('ground', {}, x + 3, z);
  sp.label = '+9 V';
  sn.label = '−9 V';
  L.wire(L.T(sp, '−'), L.T(g, 0), 'black');
  L.wire(L.T(sn, '+'), L.T(g, 0), 'black');
  return { gnd: L.T(g, 0), vcc: L.T(sp, '+'), vee: L.T(sn, '−') };
}
function opamp(L, x, z, P) {
  const u = L.add('lm358', {}, x, z);
  L.wire(L.T(u, 'VCC'), P.vcc, 'red');
  L.wire(L.T(u, 'GND'), P.vee, 'blue');
  return u;
}
/** Osiloskop kanalında yükselen kenar sayısından frekans (Hz) */
export function scopeFreq(x, scope, ch) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 10) return 0;
  const t1 = buf[buf.length - 1][0];
  const win = scope.props.timeDiv * 10;
  const pts = buf.filter((s) => s[0] >= t1 - win && s[ch] != null);
  if (pts.length < 10) return 0;
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of pts) {
    lo = Math.min(lo, s[ch]);
    hi = Math.max(hi, s[ch]);
  }
  const mid = (lo + hi) / 2;
  const ups = [];
  for (let i = 1; i < pts.length; i++) if (pts[i - 1][ch] < mid && pts[i][ch] >= mid) ups.push(pts[i][0]);
  if (ups.length < 2) return 0;
  return (ups.length - 1) / (ups[ups.length - 1] - ups[0]);
}
const vSigned = (x, label) => {
  const m = comps(x, 'voltmeter').find((c) => c.label === label);
  return x.sim.result?.comp.get(m?.id)?.V ?? 0;
};

// 18.5 Schmitt osilatörü: β = 1/2, eşikler β·V_sat
export function relaxPeriod(R, C, b = 0.5, vh = VSAT_H, vl = VSAT_L) {
  const th = b * vh;
  const tl = b * vl;
  // yükselirken (çıkış vh): tl → th ; düşerken (çıkış vl): th → tl
  return R * C * (Math.log((vh - tl) / (vh - th)) + Math.log((vl - th) / (vl - tl)));
}
const T5 = relaxPeriod(10000, 1e-6);

// 18.4 Sallen–Key: R1 = R2 = 10k, C1 = 20 nF (geri besleme), C2 = 10 nF
const FC4 = 1 / (2 * Math.PI * 10000 * Math.sqrt(20e-9 * 10e-9));

const invFig = sketch(
  `${sym.text(20, 74, 'v_g', 'sk-t', 'start')}${sym.wire([[30, 80], [55, 80]])}${sym.resistor(80, 80, 'R_g')}${sym.wire([[105, 80], [160, 80]])}${sym.dot(140, 80)}${sym.wire([[140, 80], [140, 30], [175, 30]])}${sym.resistor(200, 30, 'R_f')}${sym.wire([[225, 30], [290, 30], [290, 100]])}<path class="sk-s" d="M160 65 V135 L230 100 Z"/>${sym.text(168, 84, '−', 'sk-p', 'start')}${sym.text(168, 124, '+', 'sk-p', 'start')}${sym.wire([[160, 120], [130, 120], [130, 150]])}${sym.ground(130, 150)}${sym.wire([[230, 100], [320, 100]])}${sym.dot(290, 100)}${sym.text(325, 104, 'v_ç', 'sk-t', 'start')}`,
  360,
  175,
);

export const L18 = [
  // ------------------------------------------------------------------ 18.1
  {
    id: 'l18-opamp',
    level: 18,
    title: '18.1 İdeal op-amp kuralları: evirici ve evirmeyen yükselteç',
    tagline: 'Sanal kısa devre',
    duration: '30 dk',
    parts: ['LM358', '±9 V çift besleme', 'DC giriş', 'Dirençler', 'Voltmetre'],
    goals: ['İdeal op-amp’in iki altın kuralını uygulamak', 'Evirici ve evirmeyen yükselteç kazancını türetmek', 'Doyma (rail) sınırını tanımak'],
    theory: [
      { h: 'İki altın kural (negatif geri beslemede)' },
      { list: ['**Girişlere akım girmez** (giriş direnci ∞).', '**V+ = V−**: çıkış, iki girişin gerilimini eşitleyecek şekilde ayarlanır (sanal kısa devre). Açık çevrim kazancı A çok büyük olduğu için (bu modelde ~10⁴, gerçek LM358’de ~10⁵) çok küçük bir V+ − V− farkı yeterlidir.'] },
      { fig: invFig, caption: 'Evirici yükselteç: + girişi toprakta → − girişi “sanal toprak”.' },
      { formula: 'Evirici:      v_ç = −(R_f / R_g) · v_g\nEvirmeyen:   v_ç = (1 + R_f / R_g) · v_g', where: 'Evirici: R_g’den gelen akım (v_g/R_g) girişe giremez, R_f’den akar. Evirmeyen: bölücü V− = v_ç·R_g/(R_g+R_f) = v_g.' },
      { formula: 'Gerçek kazanç:  A_cl = A / (1 + A·β)  ≈  1/β   (Aβ ≫ 1)', where: 'β = R_g/(R_g + R_f): geri besleme oranı. Döngü kazancı Aβ büyük oldukça kapalı çevrim kazancı yalnızca dirençlere bağlıdır.' },
      { box: 'mistake', text: 'Çıkışın besleme gerilimini aşabileceğini sanmak. LM358’in çıkışı bu modelde (V−)+0,02 V ile (V+)−1,5 V arasında kalır: ±9 V beslemede −8,98 … +7,5 V. Bu sınırı aşan kazanç × giriş, çıkışı **doyurur** ve sanal kısa devre kuralı geçerliliğini yitirir.' },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -12, 1);
      const vin = L.add('dcsupply', { voltage: 0.5 }, -7, -5, 1);
      const rg = L.add('resistor', { resistance: 10000 }, -3, -6);
      const u = opamp(L, 2, 0, P);
      const rf = L.add('resistor', { resistance: 47000 }, 2, -6);
      const vo = L.add('voltmeter', {}, 9, 1, 1);
      const vn = L.add('voltmeter', {}, -2, 6, 1);
      vin.label = 'v_g';
      rg.label = 'R_g';
      rf.label = 'R_f';
      vo.label = 'v_çıkış';
      vn.label = 'V− (sanal toprak)';
      L.wire(L.T(vin, '−'), P.gnd, 'black');
      L.wire(L.T(vin, '+'), L.T(rg, 0), 'yellow');
      L.wire(L.T(rg, 1), L.T(u, 'IN1−'), 'yellow');
      L.wire(L.T(u, 'IN1−'), L.T(rf, 0), 'green');
      L.wire(L.T(rf, 1), L.T(u, 'OUT1'), 'green');
      L.wire(L.T(u, 'IN1+'), P.gnd, 'black');
      L.wire(L.T(vo, '+'), L.T(u, 'OUT1'), 'orange');
      L.wire(L.T(vo, '−'), P.gnd, 'black');
      L.wire(L.T(vn, '+'), L.T(u, 'IN1−'), 'blue');
      L.wire(L.T(vn, '−'), P.gnd, 'black');
      L.note('Evirici: R_g = 10k, R_f = 47k, giriş 0,5 V', 0, -10);
      return L.c;
    },
    setupText: '±9 V beslemeli LM358 ile **evirici yükselteç**: v_g = 0,5 V DC, R_g = 10 kΩ, R_f = 47 kΩ. Bir voltmetre çıkışı, diğeri − girişini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Beklenen çıkış gerilimi (işaretiyle) kaç V?', unit: 'V', answer: -2.35, tol: 0.01, why: '−(47/10) × 0,5 = −2,35 V.' },
      { kind: 'measure', text: 'Çıkış voltmetresi (işaretiyle) kaç V?', unit: 'V', answer: (x) => vSigned(x, 'v_çıkış'), tol: 0.02, abs: 0.01, why: 'Hesapla aynı: kazanç yalnızca direnç oranına bağlı.' },
      { kind: 'measure', text: '− girişinin toprağa göre gerilimi kaç **mV**?', unit: 'mV', answer: (x) => vSigned(x, 'V− (sanal toprak)') * 1000, tol: 0.5, abs: 0.5, why: 'Neredeyse sıfır: sanal toprak. (Sonlu A yüzünden v_ç/A mertebesinde, ~0,3 mV.)' },
      { text: 'Yalnızca **R_f**’yi değiştirerek kazancı **−10** yap (çıkış −5 V ± 0,1 V).', hint: 'R_f = 10 × R_g = 100 kΩ.', check: (x) => Math.abs(vSigned(x, 'v_çıkış') + 5) <= 0.1, why: 'Kapalı çevrim kazancı: −R_f/R_g.' },
      { kind: 'predict', text: 'Kazanç −10 iken girişi 2 V yaparsan çıkış ne olur?', options: ['−20 V', '≈ −9 V’ta doyar (negatif besleme sınırı)', '0 V', '+20 V'], answer: 1, why: '−20 V’u üretemez: çıkış −8,98 V’ta kalır, V− artık sıfır değildir.' },
      { kind: 'calc', text: 'Aynı dirençlerle (R_f = 100k, R_g = 10k) **evirmeyen** yükseltecin kazancı?', unit: '', answer: 11, tol: 0.01, why: '1 + 100/10 = 11. Evirmeyen yükselteç kazancı her zaman ≥ 1’dir.' },
    ],
    quiz: [
      { q: 'Evirici yükselteçte R_g = 2 kΩ, R_f = 20 kΩ, v_g = −0,3 V. v_ç?', options: ['+3 V', '−3 V', '+3,3 V', '−0,3 V'], answer: 0, explain: '−10 × (−0,3) = +3 V.' },
      { q: 'Gerilim izleyici (buffer) kazancı ve amacı?', options: ['0, yalıtım', '1, yüksek giriş/düşük çıkış direnci ile yükü kaynaktan ayırmak', '∞, karşılaştırıcı', '−1, evirme'], answer: 1, explain: 'R_f = 0, R_g = ∞ olan evirmeyen yükselteç.' },
      { q: '“Sanal kısa devre” hangi koşulda geçerlidir?', options: ['Her zaman', 'Negatif geri besleme varken ve çıkış doymamışken', 'Yalnız pozitif geri beslemede', 'Açık çevrimde'], answer: 1, explain: 'Çıkış V+ = V− yapacak şekilde ayarlanabiliyor olmalı.' },
    ],
    summary: ['Negatif geri beslemede: girişlere akım yok, V+ = V−.', 'Evirici −R_f/R_g, evirmeyen 1 + R_f/R_g.', 'A_cl = A/(1 + Aβ) ≈ 1/β.', 'Çıkış besleme sınırlarında doyar.'],
  },

  // ------------------------------------------------------------------ 18.2
  {
    id: 'l18-toplayici',
    level: 18,
    title: '18.2 Toplayıcı ve fark yükselteci',
    tagline: 'Analog hesap makinesi',
    duration: '30 dk',
    parts: ['LM358 (iki yarısı)', '±9 V çift besleme', '3 DC giriş', 'Dirençler', 'Voltmetre'],
    goals: ['Evirici toplayıcının ağırlıklı toplamını yazmak', 'Fark yükseltecini türetmek ve ortak mod reddini açıklamak', 'Toplayıcıyı basit bir DAC olarak yorumlamak'],
    theory: [
      { h: 'Evirici toplayıcı' },
      { formula: 'v_ç = −R_f · (v₁/R₁ + v₂/R₂ + …)', where: 'Sanal toprak sayesinde her giriş akımı bağımsızdır ve R_f’de toplanır. R₁ = R, R₂ = 2R, R₃ = 4R … seçilirse ikili ağırlıklı **DAC** (sayısal–analog çevirici) elde edilir.' },
      { h: 'Fark yükselteci' },
      { formula: 'v_ç = (R₂/R₁) · (v_b − v_a)     (R₁ = R₃, R₂ = R₄ iken)', where: 'v_a evirici yoldan (R₁, R₂), v_b evirmeyen yoldan (R₃–R₄ bölücüsü).' },
      { p: 'İki girişe ortak gelen gerilim (ortak mod, örneğin uzun kablolarda indüklenen 50 Hz gürültü) **reddedilir**, yalnızca fark yükseltilir. Ortak mod reddetme oranı CMRR dirençlerin eşleşmesine bağlıdır: %1 uyumsuzluk CMRR’yi ~40 dB ile sınırlar. Bu yüzden ölçüm için üç op-amp’lı **enstrümantasyon yükselteçleri** (INA128 gibi) kullanılır: kazanç tek dirençle ayarlanır, giriş dirençleri çok yüksektir.' },
      { formula: 'Enstrümantasyon yükselteci:  v_ç = (1 + 2R/R_G) · (v_b − v_a)', where: 'Köprü sensörleri (yük hücresi, gerinim ölçer), EKG.' },
      { box: 'tip', text: 'Toplayıcının çıkışı evrilmiş çıkar; gerekirse arkasına bir −1 kazançlı evirici eklenir. Ses mikserleri tam olarak böyle çalışır.' },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -13, 1);
      const v1 = L.add('dcsupply', { voltage: 1 }, -8, -7, 1);
      const v2 = L.add('dcsupply', { voltage: 0.5 }, -8, -2, 1);
      const r1 = L.add('resistor', { resistance: 10000 }, -4, -8);
      const r2 = L.add('resistor', { resistance: 20000 }, -4, -3);
      const u = opamp(L, 2, -2, P);
      const rf = L.add('resistor', { resistance: 10000 }, 2, -8);
      const vs = L.add('voltmeter', {}, 8, -5, 1);
      // fark yükselteci (ikinci yarı): v_a = v1, v_b = v3
      const v3 = L.add('dcsupply', { voltage: 1.5 }, -8, 5, 1);
      const ra = L.add('resistor', { resistance: 10000 }, -3, 3);
      const rb = L.add('resistor', { resistance: 10000 }, -3, 7);
      const rf2 = L.add('resistor', { resistance: 10000 }, 3, 9);
      const rg2 = L.add('resistor', { resistance: 10000 }, 0, 11, 1);
      const vd = L.add('voltmeter', {}, 8, 5, 1);
      v1.label = 'v₁';
      v2.label = 'v₂';
      v3.label = 'v_b';
      vs.label = 'Toplayıcı çıkışı';
      vd.label = 'Fark çıkışı';
      for (const s of [v1, v2, v3]) L.wire(L.T(s, '−'), P.gnd, 'black');
      L.wire(L.T(v1, '+'), L.T(r1, 0), 'yellow');
      L.wire(L.T(v2, '+'), L.T(r2, 0), 'yellow');
      L.wire(L.T(r1, 1), L.T(u, 'IN1−'), 'yellow');
      L.wire(L.T(r2, 1), L.T(u, 'IN1−'), 'yellow');
      L.wire(L.T(u, 'IN1−'), L.T(rf, 0), 'green');
      L.wire(L.T(rf, 1), L.T(u, 'OUT1'), 'green');
      L.wire(L.T(u, 'IN1+'), P.gnd, 'black');
      L.wire(L.T(vs, '+'), L.T(u, 'OUT1'), 'orange');
      L.wire(L.T(vs, '−'), P.gnd, 'black');
      L.wire(L.T(v1, '+'), L.T(ra, 0), 'yellow');
      L.wire(L.T(ra, 1), L.T(u, 'IN2−'), 'yellow');
      L.wire(L.T(u, 'IN2−'), L.T(rf2, 0), 'green');
      L.wire(L.T(rf2, 1), L.T(u, 'OUT2'), 'green');
      L.wire(L.T(v3, '+'), L.T(rb, 0), 'blue');
      L.wire(L.T(rb, 1), L.T(u, 'IN2+'), 'blue');
      L.wire(L.T(u, 'IN2+'), L.T(rg2, 0), 'blue');
      L.wire(L.T(rg2, 1), P.gnd, 'black');
      L.wire(L.T(vd, '+'), L.T(u, 'OUT2'), 'orange');
      L.wire(L.T(vd, '−'), P.gnd, 'black');
      L.note('Üst yarı: toplayıcı (R₁ = 10k, R₂ = 20k, R_f = 10k) · Alt yarı: fark yükselteci (hepsi 10k)', 0, -12);
      return L.c;
    },
    setupText: 'LM358’in birinci yarısı **toplayıcı** (v₁ = 1 V / 10k, v₂ = 0,5 V / 20k, R_f = 10k); ikinci yarısı **fark yükselteci** (v_a = v₁, v_b = 1,5 V, tüm dirençler 10k).',
    steps: [
      { kind: 'calc', text: 'Toplayıcı çıkışı kaç V?', unit: 'V', answer: -(1 + 0.25), tol: 0.01, why: '−10k·(1/10k + 0,5/20k) = −(1 + 0,25) = −1,25 V.' },
      { kind: 'measure', text: 'Toplayıcı çıkışını ölç (işaretiyle, V).', unit: 'V', answer: (x) => vSigned(x, 'Toplayıcı çıkışı'), tol: 0.02, abs: 0.01, why: 'v₂’nin ağırlığı yarı: R₂ = 2R₁.' },
      { text: 'Yalnızca **v₂**’yi değiştirerek toplayıcı çıkışını **−2,0 V ± 0,05** yap.', hint: '−(1 + v₂/2) = −2 → v₂ = 2 V.', check: (x) => Math.abs(vSigned(x, 'Toplayıcı çıkışı') + 2) <= 0.05 && byLabel(x, 'v₁').props.voltage === 1, why: 'Ağırlıklı toplam: 2 bitlik DAC düşün — v₁ en anlamlı bit, v₂ yarı ağırlıklı.' },
      { kind: 'calc', text: 'Fark yükseltecinin çıkışı (v_b − v_a) kaç V?', unit: 'V', answer: 0.5, tol: 0.02, why: '(10k/10k)·(1,5 − 1) = 0,5 V.' },
      { kind: 'measure', text: 'Fark çıkışını ölç (V).', unit: 'V', answer: (x) => vSigned(x, 'Fark çıkışı'), tol: 0.03, abs: 0.01, why: 'Yalnızca fark yükseltildi.' },
      { kind: 'predict', text: 'v_a ve v_b’nin ikisine birden +3 V eklenirse (ortak mod) fark çıkışı?', options: ['3 V artar', 'Değişmez (≈ 0,5 V)', '6 V artar', 'Doyar'], answer: 1, why: 'Ortak mod reddi: dirençler eşleşmiş olduğu sürece ortak gerilim çıkışa geçmez.' },
    ],
    quiz: [
      { q: 'R_f = 10k; girişler 1 V/10k, 1 V/5k. Toplayıcı çıkışı?', options: ['−2 V', '−3 V', '−1,5 V', '+3 V'], answer: 1, explain: '−10k(0,1 mA + 0,2 mA) = −3 V.' },
      { q: 'Fark yükseltecinde dirençler %1 uyumsuz. En çok etkilenen?', options: ['Fark kazancı', 'Ortak mod reddi (CMRR)', 'Besleme', 'Bant genişliği'], answer: 1, explain: 'Uyumsuzluk ortak modun çıkışa sızmasına yol açar.' },
    ],
    summary: ['Toplayıcı: v_ç = −R_f Σ vᵢ/Rᵢ (ağırlıklı toplam, DAC).', 'Fark yükselteci: (R₂/R₁)(v_b − v_a), ortak modu reddeder.', 'Hassas ölçüm: enstrümantasyon yükselteci.'],
  },

  // ------------------------------------------------------------------ 18.3
  {
    id: 'l18-integrator',
    level: 18,
    title: '18.3 İntegratör ve türev alıcı',
    tagline: 'Kare dalgadan üçgen',
    duration: '30 dk',
    parts: ['LM358', '±9 V çift besleme', 'Sinyal jeneratörü', 'Direnç', 'Kondansatör', 'Osiloskop'],
    goals: ['Op-amp integratörünün transfer fonksiyonunu türetmek', 'Kare dalgadan üçgen dalga elde edip genliğini hesaplamak', 'Pratik integratördeki paralel direncin ve türev alıcının gürültü sorununun nedenini açıklamak'],
    theory: [
      { h: 'İntegratör' },
      { formula: 'v_ç(t) = −(1/RC) · ∫ v_g dt + v_ç(0)      H(s) = −1/(sRC)', where: 'R’den gelen akım v_g/R kondansatörü doldurur: C·dv_C/dt = v_g/R. Sanal toprak sayesinde v_ç = −v_C.' },
      { p: 'Sabit girişte çıkış doğrusal rampa çizer; kare dalga girişte **üçgen dalga** oluşur. Tepe-tepe değer:' },
      { formula: 'Δv_ç = V_g · (T/2) / (RC)', where: 'Yarım periyot boyunca sabit V_g integre edilir.' },
      { h: 'Pratik integratör' },
      { p: 'DC’de C açık devredir: kazanç sonsuz olur ve en küçük giriş ofseti çıkışı zamanla beslemeye (doymaya) sürükler. Çözüm: C’ye paralel büyük bir R_p. Devre artık f ≫ 1/(2πR_pC) frekanslarda integratör, altında R_p/R kazançlı evirici gibi davranır (kayıplı integratör = alçak geçiren filtre).' },
      { h: 'Türev alıcı' },
      { formula: 'v_ç = −RC · dv_g/dt      H(s) = −sRC', where: 'R ile C yer değiştirir. Kazanç frekansla doğrusal artar: yüksek frekanslı gürültüyü büyütür ve kararsızlığa yatkındır. Pratikte girişe seri küçük bir R eklenir.' },
      { fig: plot({ series: [{ pts: Array.from({ length: 201 }, (_, i) => { const t = i / 100; return [t, (Math.floor(t * 2) % 2 ? -1 : 1)]; }), label: 'v_g (kare)' }, { pts: Array.from({ length: 201 }, (_, i) => { const t = i / 100; const p = (t * 2) % 2; return [t, p < 1 ? -p * 1.25 + 0.625 : (p - 1) * 1.25 - 0.625]; }), label: 'v_ç (üçgen)' }], x0: 0, x1: 2, y0: -1.2, y1: 1.2, xlabel: 'periyot', ylabel: 'normalize' }), caption: 'Evirici integratör: girişin pozitif yarısında çıkış aşağı iner.' },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -13, 1);
      const g = L.add('funcgen', { waveform: 'square', freq: 100, amplitude: 1 }, -8, -5, 1);
      const r = L.add('resistor', { resistance: 10000 }, -3, -5);
      const u = opamp(L, 2, 0, P);
      const c = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, 2, -6);
      const rp = L.add('resistor', { resistance: 1e6 }, 2, -9);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 1, vDiv2: 2 }, 9, 5);
      r.label = 'R';
      c.label = 'C';
      rp.label = 'R_p';
      L.wire(L.T(g, 'GND'), P.gnd, 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'yellow');
      L.wire(L.T(r, 1), L.T(u, 'IN1−'), 'yellow');
      L.wire(L.T(u, 'IN1−'), L.T(c, 0), 'green');
      L.wire(L.T(c, 1), L.T(u, 'OUT1'), 'green');
      L.wire(L.T(u, 'IN1−'), L.T(rp, 0), 'green');
      L.wire(L.T(rp, 1), L.T(u, 'OUT1'), 'green');
      L.wire(L.T(u, 'IN1+'), P.gnd, 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(u, 'OUT1'), 'orange');
      L.wire(L.T(sc, 'GND'), P.gnd, 'black');
      L.note('R = 10k, C = 0,1 µF, R_p = 1 MΩ · giriş: 100 Hz, ±1 V kare', 0, -12);
      return L.c;
    },
    setupText: '±1 V, 100 Hz kare dalga → **R = 10 kΩ** → integratör (**C = 0,1 µF**, kaymayı önlemek için paralel **R_p = 1 MΩ**). CH1 giriş, CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'RC kaç **ms**?', unit: 'ms', answer: 1, tol: 0.01, why: '10 kΩ × 0,1 µF = 1 ms.' },
      { kind: 'calc', text: 'Üçgen dalganın tepe-tepe değeri V_g·(T/2)/RC kaç V?', unit: 'V', answer: (1 * 0.005) / 0.001, tol: 0.02, why: '1 V × 5 ms / 1 ms = 5 V.' },
      { kind: 'measure', text: 'CH2 tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.06, abs: 0.05, why: 'R_p’nin etkisi küçük: 100 Hz, köşe frekansı 1/(2π·1 MΩ·0,1 µF) ≈ 1,6 Hz’in çok üstünde.' },
      { kind: 'observe', text: 'Girişin pozitif yarısında çıkışın **aşağı** indiğini gör.', why: 'Evirici integratör: v_ç = −(1/RC)∫v_g dt.' },
      { text: 'Yalnızca **C**’yi değiştirerek üçgenin tepe-tepe değerini **2,5 V** yap (± %8).', hint: 'Δv ∝ 1/C → C = 0,2 µF.', check: (x) => { const c = byLabel(x, 'C').props.capacitance; const pp = scopePP(x, first(x, 'scope'), 2) ?? 0; return c >= 0.18 && c <= 0.22 && Math.abs(pp - 2.5) <= 0.2; }, why: 'Kondansatör iki katına çıkınca aynı yükle yarı gerilime ulaşır.' },
      { kind: 'predict', text: 'R_p çıkarılırsa (ideal integratör), girişte 1 mV DC ofset varken çıkış?', options: ['Değişmez', 'Yavaşça kayar ve sonunda besleme sınırında doyar', 'Sıfırda kalır'], answer: 1, why: '1 mV / 1 ms = 1 V/s eğimle rampa: birkaç saniyede doyum.' },
    ],
    quiz: [
      { q: 'İntegratörün transfer fonksiyonu?', options: ['−sRC', '−1/(sRC)', '1 + sRC', 'R/C'], answer: 1, explain: 'Kazanç 1/(ωRC): frekansla azalır (−20 dB/dekad).' },
      { q: 'Türev alıcının pratik sorunu?', options: ['DC’de doyar', 'Yüksek frekanslı gürültüyü büyütür', 'Çok yavaştır', 'Besleme gerektirmez'], answer: 1, explain: 'Kazanç ωRC frekansla artar.' },
      { q: '2 V sabit giriş, RC = 10 ms. Çıkış eğimi?', options: ['−0,2 V/s', '−200 V/s', '−20 V/s', '−2 V/s'], answer: 1, explain: '−2 / 0,01 = −200 V/s.' },
    ],
    summary: ['İntegratör: v_ç = −(1/RC)∫v_g dt, H(s) = −1/(sRC).', 'Kare → üçgen: Δv = V_g·T/(2RC).', 'Pratikte C’ye paralel R_p (DC kazancını sınırlar).', 'Türev alıcı: −sRC, gürültüye duyarlı.'],
  },

  // ------------------------------------------------------------------ 18.4
  {
    id: 'l18-sallenkey',
    level: 18,
    title: '18.4 Aktif filtre: Sallen–Key alçak geçiren',
    tagline: 'İkinci derece, −40 dB/dekad',
    duration: '35 dk',
    parts: ['LM358 (izleyici)', '±9 V çift besleme', '2 direnç', '2 kondansatör', 'Sinyal jeneratörü', 'Osiloskop'],
    goals: ['Birim kazançlı Sallen–Key alçak geçiren filtrenin f_c ve Q’sunu hesaplamak', 'Köşe frekansında −3 dB’i ölçmek', 'Pasif RC ile aktif ikinci derece filtreyi karşılaştırmak'],
    theory: [
      { h: 'Neden aktif filtre?' },
      { p: 'İki pasif RC basamağı arka arkaya bağlanınca birbirini yükler ve Q ≤ 0,5’te kalır (köşe yumuşak). Op-amp’lı filtreler bobinsiz olarak Q’yu istenen değere getirir, düşük çıkış direnciyle sonraki katı yüklemeden sürer.' },
      { formula: 'H(s) = ω₀² / (s² + (ω₀/Q)·s + ω₀²)\nω₀ = 1/√(R₁R₂C₁C₂)      Q = √(R₁R₂C₁C₂) / [C₂(R₁ + R₂)]', where: 'Birim kazançlı Sallen–Key; C₁ çıkıştan geri besleme kondansatörü, C₂ + girişinden toprağa.' },
      { p: `R₁ = R₂ = 10 kΩ, C₁ = 20 nF, C₂ = 10 nF → f_c ≈ ${fmt(FC4, 0)} Hz, Q = √2·10⁻⁸·10⁴ / (10⁻⁸·2·10⁴) ≈ 0,707: **Butterworth** (geçiş bandı en düz).` },
      { fig: plot({ series: [{ pts: Array.from({ length: 121 }, (_, i) => { const u = 10 ** (-1 + i / 60); return [Math.log10(u), -10 * Math.log10(1 + u ** 4)]; }), label: '2. derece Butterworth' }, { pts: Array.from({ length: 121 }, (_, i) => { const u = 10 ** (-1 + i / 60); return [Math.log10(u), -10 * Math.log10(1 + u ** 2)]; }), label: '1. derece RC' }], x0: -1, x1: 1, y0: -45, y1: 3, xlabel: 'log₁₀ (f / f_c)', ylabel: 'dB', hlines: [{ y: -3, label: '−3 dB' }], vlines: [{ x: 0, label: 'f_c' }] }), caption: 'İkinci derece filtre köşeden sonra dekad başına 40 dB, birinci derece 20 dB söndürür.' },
      { table: { head: ['Q', 'Tip', 'Özellik'], rows: [['0,5', 'Kritik sönümlü (Bessel’e yakın)', 'Aşmasız adım cevabı, yumuşak köşe'], ['0,707', 'Butterworth', 'En düz geçiş bandı'], ['> 0,707', 'Chebyshev', 'Daha dik geçiş, bantta dalgalanma (tepecik)']] } },
      { box: 'tip', text: 'Osiloskobu seçip **📈 Frekans taraması (Bode)** düğmesine basarak bu filtrenin tüm frekans cevabını tek seferde çizdirebilirsin (Ders 5.4).' },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -13, 1);
      const g = L.add('funcgen', { waveform: 'sine', freq: 200, amplitude: 1 }, -9, -5, 1);
      const r1 = L.add('resistor', { resistance: 10000 }, -5, -5);
      const r2 = L.add('resistor', { resistance: 10000 }, -1, -5);
      const c1 = L.add('capacitor', { capacitance: 0.02, kind: 'film' }, -1, -9);
      const c2 = L.add('capacitor', { capacitance: 0.01, kind: 'film' }, 1, -1, 1);
      const u = opamp(L, 4, 2, P);
      const sc = L.add('scope', { timeDiv: 0.002, vDiv1: 0.5, vDiv2: 0.5 }, 10, 5);
      r1.label = 'R₁';
      r2.label = 'R₂';
      c1.label = 'C₁';
      c2.label = 'C₂';
      L.wire(L.T(g, 'GND'), P.gnd, 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(r1, 0), 'yellow');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r1, 1), L.T(c1, 0), 'green');
      L.wire(L.T(c1, 1), L.T(u, 'OUT1'), 'green');
      L.wire(L.T(r2, 1), L.T(u, 'IN1+'), 'yellow');
      L.wire(L.T(u, 'IN1+'), L.T(c2, 0), 'yellow');
      L.wire(L.T(c2, 1), P.gnd, 'black');
      L.wire(L.T(u, 'IN1−'), L.T(u, 'OUT1'), 'green');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(u, 'OUT1'), 'orange');
      L.wire(L.T(sc, 'GND'), P.gnd, 'black');
      L.note('Sallen–Key: R₁ = R₂ = 10k, C₁ = 20 nF, C₂ = 10 nF', 0, -12);
      return L.c;
    },
    setupText: 'Birim kazançlı **Sallen–Key** alçak geçiren filtre. Giriş: 1 V tepe sinüs, şu an **200 Hz**. CH1 giriş, CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'Köşe frekansı f_c kaç **Hz**?', unit: 'Hz', answer: FC4, tol: 0.02, why: `1 / (2π·10k·√(2·10⁻¹⁶)) ≈ ${fmt(FC4, 0)} Hz.` },
      { kind: 'calc', text: 'Q kaç?', unit: '', answer: Math.SQRT1_2, tol: 0.02, why: 'Butterworth: Q = 1/√2.' },
      { kind: 'measure', text: '200 Hz’de kazanç (CH2 / CH1 tepe-tepe)?', unit: '', answer: (x) => { const sc = first(x, 'scope'); return (scopePP(x, sc, 2) ?? 0) / (scopePP(x, sc, 1) || 1); }, tol: 0.03, abs: 0.01, why: 'Geçiş bandında ≈ 1 (0 dB): birim kazançlı yapı.' },
      { text: 'Jeneratör frekansını **köşe frekansına** getir: kazanç **0,707 ± 0,03** olsun.', hint: `≈ ${Math.round(FC4)} Hz.`, check: (x) => { const sc = first(x, 'scope'); const gn = (scopePP(x, sc, 2) ?? 0) / (scopePP(x, sc, 1) || 1); return Math.abs(gn - Math.SQRT1_2) <= 0.03 && Math.abs(first(x, 'funcgen').props.freq - FC4) < 0.15 * FC4; }, why: '−3 dB noktası: güç yarıya indi.' },
      { kind: 'calc', text: '4,5 kHz’de (≈ 4·f_c) kazanç kaç **dB**? (Butterworth: −10·log₁₀(1 + (f/f_c)⁴))', unit: 'dB', answer: -10 * Math.log10(1 + (4500 / FC4) ** 4), tol: 0.03, why: '≈ −24 dB: birinci derece RC aynı frekansta yalnızca ≈ −12 dB söndürürdü.' },
      { kind: 'predict', text: 'C₁ = C₂ = 10 nF yapılırsa Q ne olur?', options: ['Artar (tepecik)', 'Azalır (0,5; köşe yumuşar)', 'Değişmez'], answer: 1, why: 'Q = √(C₁C₂)/(2C₂) = 0,5: kritik sönümlü, f_c de yükselir.' },
    ],
    quiz: [
      { q: 'İkinci derece alçak geçiren filtrenin söndürme eğimi?', options: ['−20 dB/dekad', '−40 dB/dekad', '−6 dB/dekad', '−60 dB/dekad'], answer: 1, explain: 'Derece başına 20 dB/dekad.' },
      { q: 'Butterworth filtrenin özelliği?', options: ['Geçiş bandında en düz cevap', 'En dik geçiş', 'Doğrusal faz', 'Tepecikli'], answer: 0, explain: 'Q = 0,707 (2. derece).' },
      { q: 'Aktif filtrenin pasif LC filtreye göre üstünlüğü (düşük frekansta)?', options: ['Bobin gerektirmez, kazanç ve düşük çıkış direnci sağlar', 'Besleme gerektirmez', 'Daha yüksek frekansta çalışır', 'Gürültüsüzdür'], answer: 0, explain: 'Düşük frekanslı bobinler büyük, ağır ve kayıplıdır.' },
    ],
    summary: ['Sallen–Key: op-amp + 2R + 2C ile ikinci derece filtre.', 'ω₀ = 1/√(R₁R₂C₁C₂); Q kondansatör oranıyla ayarlanır.', 'Butterworth Q = 0,707; −40 dB/dekad.', 'Köşede kazanç 1/√2 (−3 dB).'],
  },

  // ------------------------------------------------------------------ 18.5
  {
    id: 'l18-osilator',
    level: 18,
    title: '18.5 Schmitt tetikleyici ve op-amp osilatörü',
    tagline: 'Pozitif geri besleme + RC = saat',
    duration: '35 dk',
    parts: ['LM358', '±9 V çift besleme', 'Dirençler', 'Kondansatör', 'Osiloskop'],
    goals: ['Pozitif geri beslemenin histerezis ürettiğini açıklamak', 'Schmitt eşiklerini ve relaksasyon osilatörünün periyodunu hesaplamak', 'Barkhausen ölçütünü ve sinüs osilatörlerini tanımak'],
    theory: [
      { h: 'Schmitt tetikleyici' },
      { p: 'Çıkış, bir bölücüyle **+ girişine** geri beslenir (pozitif geri besleme). Çıkış her zaman doyumdadır; eşik çıkışın durumuna bağlıdır: yukarı geçiş için V_TH = β·V_sat+, aşağı geçiş için V_TL = β·V_sat−. Aradaki **histerezis** gürültülü yavaş sinyallerin çıkışta titreşim (çoklu geçiş) yaratmasını önler.' },
      { formula: 'β = R₂ / (R₁ + R₂)      V_TH = β·V_sat+      V_TL = β·V_sat−', where: `R₁ = R₂ → β = 0,5. Bu modelde ±9 V beslemede V_sat+ ≈ ${fmt(VSAT_H, 1)} V, V_sat− ≈ ${fmt(VSAT_L, 2)} V.` },
      { h: 'Relaksasyon osilatörü' },
      { p: '− girişine çıkıştan bir RC bağlanır. Kondansatör çıkışa doğru dolar; eşiği geçince çıkış ters döner ve kondansatör diğer yöne dolmaya başlar. Sonuç: çıkışta kare dalga, kondansatörde üstel “üçgen”.' },
      { formula: 'Simetrik doyumda:  T = 2RC · ln[(1 + β)/(1 − β)]     β = 0,5 → T ≈ 2,2·RC', where: `Asimetrik doyum hesabıyla (bu model) R = 10k, C = 1 µF → T ≈ ${fmt(T5 * 1000, 2)} ms, f ≈ ${fmt(1 / T5, 0)} Hz.` },
      { h: 'Sinüs osilatörleri ve Barkhausen ölçütü' },
      { p: 'Doğrusal bir osilatör, döngü kazancı Aβ(jω₀) = 1 (genlik 1, faz 0°/360°) olan frekansta salınır. **Wien köprüsü** (A = 3, RC köprüsü), **RC faz kaydırmalı** (3 RC katı 180°, A ≥ 29), **Colpitts/Hartley** (LC tank) ve **kristal** osilatörler bu ilkeyle çalışır. Genliği sabitlemek için kazancı hafif azaltan doğrusal olmayan bir eleman (lamba, diyot, JFET) gerekir.' },
      { box: 'mistake', text: 'Schmitt devresinde geri beslemeyi − girişine bağlamak: devre doğrusal bir yükselteç olur, histerezis kaybolur ve osilasyon oluşmaz.' },
    ],
    setup() {
      const L = lab();
      const P = dual(L, -13, 1);
      const u = opamp(L, 0, 0, P);
      const r1 = L.add('resistor', { resistance: 10000 }, 4, 5);
      const r2 = L.add('resistor', { resistance: 10000 }, 0, 7, 1);
      const r = L.add('resistor', { resistance: 10000 }, 2, -6);
      const c = L.add('capacitor', { capacitance: 1, kind: 'film' }, -4, -3, 1);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 5, vDiv2: 5 }, 9, 2);
      r1.label = 'R₁';
      r2.label = 'R₂';
      r.label = 'R';
      c.label = 'C';
      L.wire(L.T(u, 'OUT1'), L.T(r1, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(u, 'IN1+'), 'orange');
      L.wire(L.T(u, 'IN1+'), L.T(r2, 0), 'blue');
      L.wire(L.T(r2, 1), P.gnd, 'black');
      L.wire(L.T(u, 'OUT1'), L.T(r, 1), 'green');
      L.wire(L.T(r, 0), L.T(u, 'IN1−'), 'green');
      L.wire(L.T(u, 'IN1−'), L.T(c, 0), 'green');
      L.wire(L.T(c, 1), P.gnd, 'black');
      L.wire(L.T(sc, 'CH1'), L.T(u, 'OUT1'), 'orange');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'green');
      L.wire(L.T(sc, 'GND'), P.gnd, 'black');
      L.note('Schmitt (R₁ = R₂ = 10k) + RC (10k, 1 µF)', 0, -10);
      return L.c;
    },
    setupText: 'Op-amp relaksasyon osilatörü: **R₁ = R₂ = 10 kΩ** pozitif geri besleme, **R = 10 kΩ / C = 1 µF** zamanlama. CH1 çıkış (kare), CH2 kondansatör.',
    steps: [
      { kind: 'calc', text: 'Üst eşik V_TH = β·V_sat+ kaç V? (V_sat+ = 7,5 V)', unit: 'V', answer: 0.5 * VSAT_H, tol: 0.02, why: '0,5 × 7,5 = 3,75 V; alt eşik 0,5 × (−8,98) ≈ −4,49 V.' },
      { kind: 'calc', text: 'Salınım frekansı kaç **Hz**? (T = RC·[ln((V_H − V_TL)/(V_H − V_TH)) + ln((V_L − V_TH)/(V_L − V_TL))])', unit: 'Hz', answer: 1 / T5, tol: 0.04, why: `T ≈ ${fmt(T5 * 1000, 2)} ms → f ≈ ${fmt(1 / T5, 0)} Hz. Simetrik yaklaşım 1/(2,2RC) ≈ 45,5 Hz.` },
      { kind: 'measure', text: 'Osiloskopta CH1 frekansını ölç (Hz).', unit: 'Hz', answer: (x) => scopeFreq(x, first(x, 'scope'), 1), tol: 0.05, abs: 3, why: 'Periyot = iki ardışık yükselen kenar arası.' },
      { kind: 'measure', text: 'CH2 (kondansatör) tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.05, abs: 0.05, why: 'Kondansatör iki eşik arasında gidip geliyor: V_TH − V_TL ≈ 8,2 V (histerezis bandı).' },
      { text: 'Yalnızca **R**’yi değiştirerek frekansı **20 Hz ± %8** yap.', hint: 'f ∝ 1/R → R ≈ 22 kΩ.', check: (x) => { const f = 1 / relaxPeriod(byLabel(x, 'R').props.resistance, byLabel(x, 'C').props.capacitance * 1e-6, byLabel(x, 'R₂').props.resistance / (byLabel(x, 'R₁').props.resistance + byLabel(x, 'R₂').props.resistance)); return Math.abs(f - 20) <= 1.6; }, why: 'RC zaman sabitini ayarlamak frekansı doğrudan ölçekler.' },
      { kind: 'predict', text: 'R₂’yi küçültürsen (β azalır) ne olur?', options: ['Eşikler daralır, kondansatör daha kısa sürede eşiğe ulaşır: frekans artar', 'Frekans azalır', 'Osilasyon durur, hiçbir şey değişmez'], answer: 0, why: 'ln[(1+β)/(1−β)] küçülür → T küçülür.' },
    ],
    quiz: [
      { q: 'Schmitt tetikleyicide histerezisin yararı?', options: ['Kazancı artırır', 'Gürültülü girişte çoklu geçişleri önler', 'Frekansı sabitler', 'Gücü azaltır'], answer: 1, explain: 'Eşik, çıkış döndükten sonra uzaklaşır.' },
      { q: 'Barkhausen ölçütü?', options: ['|Aβ| = 0', 'Aβ = 1 (genlik 1, faz 0°)', 'Aβ = −1', 'A = β'], answer: 1, explain: 'Döngüde sinyal kendini aynen yeniden üretmeli.' },
      { q: 'Wien köprüsü osilatöründe yükseltecin kazancı en az?', options: ['1', '3', '29', '0,5'], answer: 1, explain: 'Wien köprüsü ω₀’da 1/3 iletir.' },
    ],
    summary: ['Pozitif geri besleme → iki kararlı durum, histerezis.', 'Eşikler β·V_sat; β = R₂/(R₁+R₂).', 'Schmitt + RC = relaksasyon osilatörü; T ≈ 2RC·ln[(1+β)/(1−β)].', 'Sinüs osilatörleri: Aβ = 1 (Barkhausen).'],
  },
];
