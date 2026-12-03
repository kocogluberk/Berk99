// Seviye 15 — Birinci ve ikinci derece devrelerde geçici hal (üniversite)
// RC ve RL adım cevabı, seri RLC, sönüm rejimleri, Laplace dönüşümüyle çözüm.
import { lab, first, I, V, scopePP, plot, byLabel } from './kit.js';

const GEN_R = 50; // Ω — sinyal jeneratörünün çıkış direnci
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');

/** Seri RLC parametreleri (R toplam, L henry, C farad) */
export function rlc(R, L, C) {
  const w0 = 1 / Math.sqrt(L * C);
  const alpha = R / (2 * L);
  const zeta = alpha / w0;
  const wd = zeta < 1 ? w0 * Math.sqrt(1 - zeta * zeta) : 0;
  const Mp = zeta < 1 ? Math.exp((-Math.PI * zeta) / Math.sqrt(1 - zeta * zeta)) : 0;
  return { w0, alpha, zeta, wd, Mp, f0: w0 / (2 * Math.PI), fd: wd / (2 * Math.PI) };
}

const rcTau = (x) => (byLabel(x, 'R').props.resistance + GEN_R) * byLabel(x, 'C').props.capacitance * 1e-6;
const rlTau = (x) => (byLabel(x, 'L').props.inductance * 1e-3) / (byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance);
const rlcOf = (x) => rlc(byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance, byLabel(x, 'L').props.inductance * 1e-3, byLabel(x, 'C').props.capacitance * 1e-6);

/** Kare dalga + seri devre + osiloskop (CH1 giriş, CH2 ölçülen eleman) */
function squareBench(L, parts, { freq, amp = 2.5, off = 2.5, timeDiv, vDiv = 1 }) {
  const g = L.add('funcgen', { waveform: 'square', freq, amplitude: amp, offset: off }, -11, 0, 1);
  const sc = L.add('scope', { timeDiv, vDiv1: vDiv, vDiv2: vDiv }, 3, 8);
  let prev = L.T(g, 'Çıkış');
  parts.forEach((p, i) => {
    L.wire(prev, L.T(p, 0), i ? 'orange' : 'red');
    prev = L.T(p, 1);
  });
  L.wire(prev, L.T(g, 'GND'), 'black');
  L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
  L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
  return { g, sc };
}

const stepPlot = (tau) =>
  plot({
    series: [{ pts: Array.from({ length: 101 }, (_, i) => { const t = (i / 100) * 5; return [t, 1 - Math.exp(-t)]; }), label: 'v_C / V (şarj)' }, { pts: Array.from({ length: 101 }, (_, i) => { const t = (i / 100) * 5; return [t, Math.exp(-t)]; }), label: 'i / I₀' }],
    x0: 0,
    x1: 5,
    y0: 0,
    y1: 1.05,
    xlabel: `t / τ${tau ? ` (τ = ${tau})` : ''}`,
    ylabel: 'oran',
    marks: [{ x: 1, y: 0.632, label: '%63,2' }, { x: 1, y: 0.368, label: '%36,8' }],
    vlines: [{ x: 1, label: 'τ' }, { x: 5, label: '5τ ≈ %99,3' }],
  });

const dampPlot = plot({
  series: [0.15, 1, 2.5].map((z) => ({
    pts: Array.from({ length: 161 }, (_, i) => {
      const t = (i / 160) * 16;
      let y;
      if (z < 1) { const wd = Math.sqrt(1 - z * z); y = 1 - Math.exp(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t)); }
      else if (z === 1) y = 1 - Math.exp(-t) * (1 + t);
      else { const r = Math.sqrt(z * z - 1); const s1 = -z + r; const s2 = -z - r; y = 1 + (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s1 - s2); }
      return [t, y];
    }),
    label: `ζ = ${String(z).replace('.', ',')}`,
  })),
  x0: 0,
  x1: 16,
  y0: 0,
  y1: 1.7,
  xlabel: 'ω₀·t',
  ylabel: 'v_C / V',
  hlines: [{ y: 1, label: 'son değer' }],
});

// 15.3–15.4 başlangıç değerleri
const R0 = 100;
const L0 = 10; // H
const C0 = 22e-6;
const P0 = rlc(R0 + GEN_R + 1, L0, C0);
const RCRIT = 2 * Math.sqrt(L0 / C0) - GEN_R - 1;

export const L15 = [
  // ------------------------------------------------------------------ 15.1
  {
    id: 'l15-rc',
    level: 15,
    title: '15.1 RC devresinin adım cevabı',
    tagline: 'Birinci derece diferansiyel denklem',
    duration: '30 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Kondansatör', 'Osiloskop'],
    goals: ['RC devresinin diferansiyel denklemini kurmak ve çözmek', 'Zaman sabitini osiloskopta %63 noktasından okumak', 'Genel çözüm kalıbını (başlangıç, son değer, τ) her birinci derece devreye uygulamak'],
    theory: [
      { h: 'Diferansiyel denklem' },
      { p: 'Seri RC devresine t = 0’da V adım gerilimi uygulansın. KGY: V = R·i + v_C ve kondansatör akımı i = C·dv_C/dt. Birleştirince **birinci derece doğrusal diferansiyel denklem** elde edilir:' },
      { formula: 'RC · dv_C/dt + v_C = V      →      v_C(t) = V + (v_C(0) − V) · e^(−t/τ),   τ = RC', where: 'Homojen çözüm e^(−t/τ), özel çözüm V (son değer).' },
      { p: 'Bu kalıp **her** birinci derece devrede geçerlidir: x(t) = x(∞) + [x(0⁺) − x(∞)]·e^(−t/τ). Yalnızca üç şey bulunur: başlangıç değeri, son değer ve zaman sabiti (τ = R_th·C, R_th kondansatörün gördüğü Thevenin direnci).' },
      { fig: stepPlot(), caption: 'Normalize şarj ve akım eğrileri. t = τ’da gerilim son değerin %63,2’sine ulaşır; 5τ sonra geçici hal pratikte biter.' },
      { h: 'Süreklilik koşulu' },
      { p: 'Kondansatör gerilimi **anlık değişemez** (sonsuz akım gerekir): v_C(0⁺) = v_C(0⁻). Akım ise anında sıçrayabilir: t = 0⁺’da kondansatör kısa devre gibi davranır, i(0⁺) = V/R.' },
      { box: 'tip', text: 'Osiloskopta τ’yu ölçmenin iki yolu: (1) gerilimin son değerin %63’üne ulaştığı süre, (2) eğrinin t = 0’daki teğetinin son değeri kestiği nokta. Kare dalganın yarım periyodu en az 5τ olmalı, yoksa kondansatör tam dolamaz.' },
      { box: 'mistake', text: 'Jeneratörün 50 Ω çıkış direncini unutmak. τ = (R + R_çıkış)·C; R küçükse fark büyür.' },
    ],
    setup() {
      const L = lab();
      const r = L.add('resistor', { resistance: 4700 }, -5, -4);
      const c = L.add('capacitor', { capacitance: 4.7 }, 2, 0, 1);
      r.label = 'R';
      c.label = 'C';
      const { sc } = squareBench(L, [r, c], { freq: 4, timeDiv: 0.02, vDiv: 1 });
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.note('CH1: giriş (0–5 V kare) · CH2: kondansatör', 0, -8);
      return L.c;
    },
    setupText: '4 Hz, 0–5 V kare dalga → **R = 4,7 kΩ** → **C = 4,7 µF**. Osiloskop CH1 girişi, CH2 kondansatör gerilimini gösteriyor. Simülasyonu çalıştır ve osiloskopu seç.',
    steps: [
      { kind: 'calc', text: 'Zaman sabiti τ = (R + 50 Ω)·C kaç **ms**?', unit: 'ms', answer: (4700 + GEN_R) * 4.7e-3, tol: 0.03, why: '4750 Ω × 4,7 µF ≈ 22,3 ms.' },
      { kind: 'observe', text: 'Osiloskopta CH2’nin üstel olarak yükselip düştüğünü gör. Kare dalganın her yarım periyodu (125 ms) yaklaşık 5,6τ: kondansatör tam dolup boşalıyor.', why: '125 / 22,3 ≈ 5,6 τ > 5τ.' },
      { kind: 'measure', text: 'CH2 eğrisinde gerilimin **3,16 V**’a (5 V’un %63’ü) ulaştığı süre kaç ms?', unit: 'ms', answer: (x) => rcTau(x) * 1000, tol: 0.1, why: 'Bu süre tam olarak τ’dur.' },
      { kind: 'calc', text: 'Yükselen kenardan **10 ms** sonra v_C kaç volt? (C başta boş)', unit: 'V', answer: 5 * (1 - Math.exp(-10 / ((4700 + GEN_R) * 4.7e-3))), tol: 0.03, why: 'v_C = 5·(1 − e^(−10/22,3)) ≈ 1,81 V.' },
      { text: 'Yalnızca **R**’yi değiştirerek τ’yu **47 ms ± %10** yap.', hint: 'R + 50 = 47 ms / 4,7 µF = 10 kΩ → R ≈ 10 kΩ. Kare dalga artık tam dolmaya yetmeyecek; bunu da gözle.', check: (x) => { const t = rcTau(x) * 1000; return t >= 42.3 && t <= 51.7 && byLabel(x, 'C').props.capacitance === 4.7; }, why: 'Yarım periyot şimdi ~2,7τ: CH2 tam 5 V’a ulaşamadan geri dönüyor (üçgene benzeyen dalga). Bu, alçak geçiren filtrenin zaman domenindeki görünümüdür.' },
    ],
    quiz: [
      { q: 'v_C(0) = 2 V, son değer 10 V, τ = 1 ms. t = 1 ms’de v_C?', options: ['6,3 V', '7,06 V', '8 V', '3,7 V'], answer: 1, explain: '10 + (2 − 10)·e^(−1) = 10 − 2,94 = 7,06 V.' },
      { q: 'Anahtar kapandığı anda (t = 0⁺) boş kondansatör nasıl davranır?', options: ['Açık devre', 'Kısa devre', 'Akım kaynağı', 'Sonsuz direnç'], answer: 1, explain: 'Gerilim sıfırdan başlar; akım yalnızca R ile sınırlanır.' },
      { q: 'Kondansatörün gördüğü Thevenin direnci 2 kΩ, C = 10 µF. τ?', options: ['0,2 ms', '2 ms', '20 ms', '200 ms'], answer: 2, explain: '2000 × 10⁻⁵ = 0,02 s.' },
    ],
    summary: ['RC·dv/dt + v = V → üstel çözüm, τ = R_th·C.', 'x(t) = x(∞) + [x(0⁺) − x(∞)]·e^(−t/τ).', 'v_C süreklidir, akım sıçrayabilir.', 't = τ’da %63, 5τ’da %99.'],
  },

  // ------------------------------------------------------------------ 15.2
  {
    id: 'l15-rl',
    level: 15,
    title: '15.2 RL devresi ve bobin akımının sürekliliği',
    tagline: 'τ = L / R',
    duration: '25 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Bobin (10 H)', 'Osiloskop'],
    goals: ['RL devresinin adım cevabını çıkarmak', 'Bobin akımının anlık değişemeyeceğini açıklamak', 'Endüktif yük kesilirken oluşan gerilim sıçramasını ve serbest geçiş diyotunu yorumlamak'],
    theory: [
      { h: 'RL’nin denklemi' },
      { formula: 'L · di/dt + R·i = V      →      i(t) = (V/R) · (1 − e^(−t/τ)),   τ = L/R', where: 'Bobin gerilimi v_L = L·di/dt; son durumda bobin DC’de kısa devredir.' },
      { p: 'Kondansatörün **gerilimi** sürekliyse, bobinin **akımı** süreklidir: i_L(0⁺) = i_L(0⁻). Akımın anında değişmesi sonsuz gerilim gerektirir (v = L·di/dt → ∞).' },
      { table: { head: ['', 'Kondansatör', 'Bobin'], rows: [['Sürekli büyüklük', 'Gerilim v_C', 'Akım i_L'], ['t = 0⁺ (boşken)', 'Kısa devre', 'Açık devre'], ['DC son durum', 'Açık devre', 'Kısa devre'], ['Zaman sabiti', 'R·C', 'L / R'], ['Enerji', '½·C·v²', '½·L·i²']] } },
      { h: 'Bobinli devreyi kesmek' },
      { p: 'Akım taşıyan bir bobinin (röle, motor, solenoid) devresi aniden açılırsa di/dt çok büyük olur ve uçlarında yüzlerce volt oluşur: anahtar kıvılcım yapar, transistör delinir. Çözüm: bobine ters paralel **serbest geçiş (flyback) diyotu**; akım diyot üzerinden L/R_diyot ile söner.' },
      { box: 'tip', text: 'Bu derste bobin akımını görmek için osiloskobu **direnç** üzerine bağlıyoruz: v_R = R·i, yani CH2 akımın şeklini gösterir.' },
    ],
    setup() {
      const L = lab();
      const ind = L.add('inductor', { inductance: 10000, resistance: 1 }, -4, -4);
      const r = L.add('resistor', { resistance: 470 }, 3, 0, 1);
      ind.label = 'L';
      r.label = 'R';
      const { sc } = squareBench(L, [ind, r], { freq: 5, amp: 5, off: 5, timeDiv: 0.02, vDiv: 2 });
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.note('CH2 = R üzerindeki gerilim = R · i (akımın şekli)', 0, -8);
      return L.c;
    },
    setupText: '5 Hz, 0–10 V kare dalga → **L = 10 H** (iç direnç 1 Ω) → **R = 470 Ω**. CH2 direnç gerilimini, yani akımı gösteriyor.',
    steps: [
      { kind: 'calc', text: 'τ = L / (R + 50 + 1) kaç **ms**?', unit: 'ms', answer: (10 / 521) * 1000, tol: 0.03, why: '10 H / 521 Ω ≈ 19,2 ms.' },
      { kind: 'calc', text: 'Son durumdaki akım I∞ kaç **mA**?', unit: 'mA', answer: (10 / 521) * 1000, tol: 0.03, why: '10 V / 521 Ω ≈ 19,2 mA (sayısal eşitlik tesadüf: τ = L/R, I = V/R ve L = V = 10).' },
      { kind: 'observe', text: 'CH2’de akımın kare dalga gibi sıçramadığını, üstel olarak yükseldiğini gör.', why: 'Bobin akımın anlık değişmesine karşı koyar: L·di/dt kaynağın gerilimini “yutar”.' },
      { kind: 'measure', text: 'CH2’nin tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.1, why: 'Yarım periyot 100 ms ≈ 5,2τ: akım neredeyse son değere ulaşır, v_R ≈ 470 × 19,2 mA ≈ 9 V.' },
      { text: 'Yalnızca **R**’yi değiştirerek τ’yu **10 ms ± %10** yap.', hint: 'R + 51 = 10 H / 10 ms = 1 kΩ → R ≈ 950 Ω (standart 1 kΩ da olur).', check: (x) => { const t = rlTau(x) * 1000; return t >= 9 && t <= 11; }, why: 'R büyüdükçe τ = L/R küçülür: RC’nin tersine!' },
      { kind: 'predict', text: '0,1 A taşıyan 10 H’lik bobinin devresi 1 µs’de kesilirse uçlarında yaklaşık ne kadar gerilim oluşur?', options: ['10 V', '1 kV', '1 MV', '0 V'], answer: 2, why: 'v = L·Δi/Δt = 10 × 0,1 / 10⁻⁶ = 10⁶ V (gerçekte kıvılcım/delinme bunu sınırlar). Serbest geçiş diyotu bu yüzden şart.' },
    ],
    quiz: [
      { q: 'L = 50 mH, R = 100 Ω. τ?', options: ['5 s', '0,5 ms', '2 ms', '5 ms'], answer: 1, explain: '0,05 / 100 = 0,5 ms.' },
      { q: 'DC’de uzun süre sonra ideal bobin nasıl davranır?', options: ['Açık devre', 'Kısa devre', 'Kondansatör', 'Akım kaynağı'], answer: 1, explain: 'di/dt = 0 → v_L = 0.' },
      { q: 'Röle bobinine ters paralel diyot neden konur?', options: ['Röleyi hızlandırmak', 'Kesilme anındaki gerilim sıçramasını sönümlemek', 'Akımı artırmak', 'AC’ye çevirmek'], answer: 1, explain: 'Bobin akımı diyot üzerinden yavaşça söner.' },
    ],
    summary: ['L·di/dt + R·i = V → τ = L/R.', 'Bobin akımı süreklidir; DC son durumda kısa devre.', 'Endüktif yük kesilince gerilim sıçrar: serbest geçiş diyotu kullan.'],
  },

  // ------------------------------------------------------------------ 15.3
  {
    id: 'l15-rlc',
    level: 15,
    title: '15.3 Seri RLC: ikinci derece devre',
    tagline: 'ω₀, α ve ζ',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Bobin (10 H)', 'Kondansatör (22 µF)', 'Osiloskop'],
    goals: ['Seri RLC’nin ikinci derece diferansiyel denklemini kurmak', 'Karakteristik denklemden ω₀, α ve ζ’yı hesaplamak', 'Sönümlü salınım frekansını osiloskopta ölçmek'],
    theory: [
      { h: 'Denklem' },
      { p: 'Seri RLC’de KGY: L·di/dt + R·i + v_C = V, i = C·dv_C/dt. Yerine koyunca:' },
      { formula: 'LC · d²v_C/dt² + RC · dv_C/dt + v_C = V\nKarakteristik denklem:  s² + 2α·s + ω₀² = 0', where: 'α = R / (2L) (sönüm katsayısı), ω₀ = 1 / √(LC) (doğal frekans), ζ = α / ω₀ (sönüm oranı).' },
      { formula: 's₁,₂ = −α ± √(α² − ω₀²)', where: 'Köklerin türü cevabın şeklini belirler.' },
      { table: { head: ['Durum', 'Kökler', 'Cevap'], rows: [['ζ < 1 (az sönümlü)', 'Karmaşık eşlenik: −α ± jω_d', 'Sönen salınım, aşma var'], ['ζ = 1 (kritik)', 'Çakışık reel', 'Aşmasız en hızlı oturma'], ['ζ > 1 (aşırı sönümlü)', 'İki farklı negatif reel', 'Yavaş, aşmasız']] } },
      { formula: 'ω_d = ω₀ · √(1 − ζ²)      v_C(t) = V − V·e^(−αt)·[cos ω_d t + (α/ω_d)·sin ω_d t]', where: 'Az sönümlü adım cevabı (başlangıçta boş C ve akımsız L).' },
      { p: `Bu devrede R_toplam = 100 + 50 + 1 = 151 Ω, L = 10 H, C = 22 µF: **ω₀ ≈ ${fmt(P0.w0, 1)} rad/s** (f₀ ≈ ${fmt(P0.f0)} Hz), **ζ ≈ ${fmt(P0.zeta, 3)}**: belirgin şekilde az sönümlü.` },
      { box: 'tip', text: 'Mekanik benzetme: kütle–yay–sönümleyici. L ↔ kütle (eylemsizlik), C ↔ yay esnekliği, R ↔ sürtünme. Arabanın amortisörü tam olarak ζ ≈ 0,7 civarına ayarlanır.' },
    ],
    setup() {
      const L = lab();
      const r = L.add('resistor', { resistance: R0 }, -6, -4);
      const ind = L.add('inductor', { inductance: L0 * 1000, resistance: 1 }, -1, -4);
      const c = L.add('capacitor', { capacitance: C0 * 1e6, kind: 'film', ratedVoltage: 63 }, 4, 0, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      const { sc } = squareBench(L, [r, ind, c], { freq: 1, timeDiv: 0.05, vDiv: 2 });
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.note('CH2: kondansatör gerilimi (adım cevabı)', 0, -8);
      return L.c;
    },
    setupText: '1 Hz, 0–5 V kare dalga → **R = 100 Ω** → **L = 10 H** → **C = 22 µF**. CH2 kondansatör gerilimini gösteriyor. Simülasyonu çalıştırıp osiloskopu seç.',
    steps: [
      { kind: 'calc', text: 'Doğal frekans ω₀ = 1/√(LC) kaç **rad/s**?', unit: 'rad/s', answer: P0.w0, tol: 0.02, why: `1 / √(10 × 22·10⁻⁶) ≈ ${fmt(P0.w0, 1)} rad/s.` },
      { kind: 'calc', text: 'Sönüm oranı ζ = (R_toplam / 2)·√(C/L) kaç? (R_toplam = 151 Ω)', unit: '', answer: P0.zeta, tol: 0.03, why: `75,5 × √(2,2·10⁻⁶) ≈ ${fmt(P0.zeta, 3)} < 1 → az sönümlü.` },
      { kind: 'observe', text: 'Osiloskopta CH2’nin her kenardan sonra **sönen bir salınım** yaptığını gör: önce 5 V’u aşıyor, sonra altına iniyor…', why: 'Karmaşık eşlenik kökler: enerji L ile C arasında gidip geliyor, R her turda bir kısmını ısıya çeviriyor.' },
      { kind: 'calc', text: 'Sönümlü salınım frekansı f_d = ω_d / 2π kaç **Hz**?', unit: 'Hz', answer: P0.fd, tol: 0.03, why: `ω_d = ω₀√(1 − ζ²) ≈ ${fmt(P0.wd, 1)} rad/s → f_d ≈ ${fmt(P0.fd)} Hz (periyot ≈ ${fmt(1000 / P0.fd, 0)} ms).` },
      { kind: 'calc', text: 'İlk aşma yüzdesi M_p = e^(−πζ/√(1−ζ²)) kaç **%**?', unit: '%', answer: P0.Mp * 100, tol: 0.04, why: `≈ %${fmt(P0.Mp * 100, 0)}: ilk tepe yaklaşık ${fmt(5 * (1 + P0.Mp), 1)} V. (Simülatörün sayısal integrasyonu salınımı teoriden biraz daha hızlı söndürür.)` },
      { text: '**C**’yi değiştirerek doğal frekansı **yarıya** indir.', hint: 'ω₀ ∝ 1/√C → C’yi 4 katına çıkar: 88 µF.', check: (x) => { const c = byLabel(x, 'C').props.capacitance; return c >= 80 && c <= 96 && byLabel(x, 'L').props.inductance === L0 * 1000; }, why: 'Salınım periyodu iki katına çıktı. ζ = (R/2)√(C/L) de iki katına çıktı: salınım daha çabuk sönüyor.' },
    ],
    quiz: [
      { q: 'L = 1 H, C = 1 µF. ω₀?', options: ['1 rad/s', '1000 rad/s', '10⁶ rad/s', '159 rad/s'], answer: 1, explain: '1/√(10⁻⁶) = 1000 rad/s (f₀ ≈ 159 Hz).' },
      { q: 'ζ = 0,5 olan sistem nasıl davranır?', options: ['Aşırı sönümlü', 'Kritik sönümlü', 'Az sönümlü (aşmalı salınım)', 'Kararsız'], answer: 2, explain: 'ζ < 1.' },
      { q: 'Seri RLC’de R artarsa ζ?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 0, explain: 'ζ = (R/2)√(C/L).' },
    ],
    summary: ['LC·v″ + RC·v′ + v = V: ikinci derece.', 'α = R/2L, ω₀ = 1/√LC, ζ = α/ω₀.', 'ζ < 1 salınım (ω_d = ω₀√(1−ζ²)), ζ = 1 kritik, ζ > 1 aşırı sönüm.', 'Aşma M_p = e^(−πζ/√(1−ζ²)).'],
  },

  // ------------------------------------------------------------------ 15.4
  {
    id: 'l15-sonum',
    level: 15,
    title: '15.4 Az, kritik ve aşırı sönüm',
    tagline: 'R ile cevabı şekillendir',
    duration: '30 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Direnç', 'Bobin (10 H)', 'Kondansatör (22 µF)', 'Osiloskop'],
    goals: ['Kritik sönüm direncini hesaplamak', 'Üç rejimi osiloskopta karşılaştırmak', 'Oturma süresi ile aşma arasındaki tasarım ödünleşimini görmek'],
    theory: [
      { h: 'Kritik direnç' },
      { formula: 'ζ = 1  ⇔  R_kritik = 2·√(L/C)', where: `L = 10 H, C = 22 µF → R_kritik ≈ ${fmt(2 * Math.sqrt(L0 / C0), 0)} Ω (toplam).` },
      { fig: dampPlot, caption: 'Normalize adım cevapları: ζ = 0,15 salınımlı, ζ = 1 aşmasız ve en hızlı, ζ = 2,5 yavaş.' },
      { h: 'Oturma süresi' },
      { p: '%2 bandına oturma süresi yaklaşık t_s ≈ 4 / α = 4 / (ζω₀) (ζ < 1 için). Az sönümde ζ küçük, salınım uzun sürer; aşırı sönümde baskın kök s₁ = −α + √(α² − ω₀²) sıfıra yaklaşır ve cevap yine yavaşlar. **En hızlı aşmasız** cevap ζ = 1’dedir.' },
      { table: { head: ['Uygulama', 'Tipik ζ', 'Neden'], rows: [['Araç süspansiyonu', '0,2–0,4 (konfor) … 0,7', 'Hafif aşma kabul, hızlı tepki'], ['Ölçü aleti ibresi', '≈ 0,7', 'Hızlı ve az salınımlı okuma'], ['Kapı kapatıcı', '≥ 1', 'Asla çarpmamalı'], ['Güç kaynağı LC filtresi', '0,5–1', 'Açılışta aşırı gerilim olmamalı']] } },
      { box: 'mistake', text: 'R_kritik hesabında jeneratörün çıkış direncini ve bobinin sargı direncini unutmak: ζ toplam seri dirence bağlıdır.' },
    ],
    setup() {
      const L = lab();
      const r = L.add('resistor', { resistance: R0, ratedPower: 1 }, -6, -4);
      const ind = L.add('inductor', { inductance: L0 * 1000, resistance: 1 }, -1, -4);
      const c = L.add('capacitor', { capacitance: C0 * 1e6, kind: 'film', ratedVoltage: 63 }, 4, 0, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      const { sc } = squareBench(L, [r, ind, c], { freq: 1, timeDiv: 0.05, vDiv: 2 });
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.note('R’yi değiştir, CH2’deki cevabın şeklini izle', 0, -8);
      return L.c;
    },
    setupText: '15.3’teki devre (R = 100 Ω, az sönümlü). Bu derste yalnızca **R**’yi değiştirerek üç rejimi göreceksin.',
    steps: [
      { kind: 'measure', text: 'Az sönümlü durumda CH2’nin tepe-tepe değeri (V)? (aşmalar 0–5 V aralığının dışına taşar)', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.1, why: 'Tepe-tepe > 5 V: üstte ve altta aşma var.' },
      { kind: 'calc', text: 'Kritik sönüm için **R** (direnç parçasının değeri) kaç Ω olmalı? (R_toplam = R + 51 Ω)', unit: 'Ω', answer: RCRIT, tol: 0.04, why: `2√(L/C) ≈ ${fmt(2 * Math.sqrt(L0 / C0), 0)} Ω − 51 Ω ≈ ${fmt(RCRIT, 0)} Ω.` },
      { text: 'R’yi kritik sönüm değerine ayarla (**±%10**).', hint: `≈ ${Math.round(RCRIT)} Ω; standart 1,2 kΩ ya da 1,5 kΩ yakın.`, check: (x) => Math.abs(rlcOf(x).zeta - 1) <= 0.1, why: 'CH2 artık 5 V’u aşmadan, salınımsız ve en kısa sürede oturuyor.' },
      { kind: 'measure', text: 'Kritik sönümde CH2 tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.1, why: 'Yaklaşık 5 V: aşma yok.' },
      { text: 'Şimdi devreyi **aşırı sönümlü** yap: ζ ≥ 3.', hint: 'R_toplam ≥ 3 × 1348 Ω → R ≈ 4,7 kΩ.', check: (x) => rlcOf(x).zeta >= 3, why: 'Cevap daha da yavaşladı: yarım periyotta (500 ms) 5 V’a bile ulaşamayabilir.' },
      { kind: 'predict', text: 'Hangi ζ değeri aşmasız **en hızlı** oturur?', options: ['0,1', '1', '5'], answer: 1, why: 'Kritik sönüm.' },
    ],
    quiz: [
      { q: 'L = 0,1 H, C = 10 µF için kritik toplam direnç?', options: ['100 Ω', '200 Ω', '10 Ω', '1 kΩ'], answer: 1, explain: '2·√(0,1/10⁻⁵) = 2·100 = 200 Ω.' },
      { q: 'Aşırı sönümlü RLC’nin kökleri?', options: ['Karmaşık eşlenik', 'İki farklı negatif reel', 'Sanal', 'Pozitif reel'], answer: 1, explain: 'α > ω₀ → √ reel.' },
      { q: 'ζ = 0,2 sisteminin yaklaşık aşması?', options: ['%5', '%20', '%53', '%100'], answer: 2, explain: 'e^(−π·0,2/√0,96) ≈ 0,53.' },
    ],
    summary: ['R_kritik = 2√(L/C) (toplam seri direnç).', 'ζ < 1 aşmalı, ζ = 1 aşmasız en hızlı, ζ > 1 yavaş.', 't_s ≈ 4/(ζω₀); tasarımda ζ ≈ 0,7 sık bir uzlaşmadır.'],
  },

  // ------------------------------------------------------------------ 15.5
  {
    id: 'l15-laplace',
    level: 15,
    title: '15.5 Laplace dönüşümü ile devre çözümü',
    tagline: 'Türevi s ile çarp, cebirle çöz',
    duration: '35 dk',
    parts: ['DC kaynak', 'Anahtar', 'Direnç', 'Bobin', 'Kondansatör', 'Voltmetre'],
    goals: ['Elemanların s-domeni empedanslarını (R, sL, 1/sC) kullanmak', 'Transfer fonksiyonunu ve kutupları bulmak', 'Başlangıç ve son değer teoremlerini uygulamak'],
    theory: [
      { h: 'Neden Laplace?' },
      { p: 'Laplace dönüşümü L{f(t)} = F(s) = ∫₀^∞ f(t)·e^(−st) dt, türevi **s ile çarpmaya** çevirir: L{df/dt} = s·F(s) − f(0⁻). Böylece diferansiyel denklemler cebirsel denklemlere dönüşür ve başlangıç koşulları otomatik olarak işin içine girer.' },
      { table: { head: ['Eleman', 'Zaman domeni', 's-domeni empedansı'], rows: [['Direnç', 'v = R·i', 'R'], ['Bobin', 'v = L·di/dt', 'sL  (+ başlangıç akımı için L·i(0) kaynağı)'], ['Kondansatör', 'i = C·dv/dt', '1/(sC)  (+ v(0)/s kaynağı)']] } },
      { h: 'Seri RLC’nin transfer fonksiyonu' },
      { formula: 'H(s) = V_C(s) / V(s) = (1/sC) / (R + sL + 1/sC) = ω₀² / (s² + 2αs + ω₀²)', where: 'Payda = karakteristik polinom; kökleri = **kutuplar**. Kutupların hepsi sol yarı düzlemdeyse sistem kararlıdır.' },
      { p: 'Adım girişi V(s) = V₀/s. Cevap V_C(s) = V₀·ω₀² / [s·(s − s₁)(s − s₂)] **kısmi kesirlere** ayrılıp ters dönüşüm tablosundan zaman fonksiyonu yazılır:' },
      { formula: 'v_C(t) = V₀·[1 + (s₂·e^(s₁t) − s₁·e^(s₂t)) / (s₁ − s₂)]   (aşırı sönüm, s₁ ≠ s₂ reel)', where: '' },
      { h: 'Kısayollar' },
      { list: ['**Son değer teoremi:** f(∞) = lim(s→0) s·F(s) (kutuplar sol yarı düzlemdeyse).', '**Başlangıç değer teoremi:** f(0⁺) = lim(s→∞) s·F(s).', 'Bu devrede: v_C(∞) = lim s·(V₀/s)·H(s) = V₀·H(0) = V₀.'] },
      { box: 'tip', text: 'Ders 5.4’teki Bode grafiği, H(s)’de s = jω konarak elde edilen |H(jω)|’dır. Laplace hem geçici hali hem frekans cevabını tek çatı altında toplar.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 10 }, -11, 1, 1);
      const sw = L.add('switch', { closed: false }, -7, -4);
      const r = L.add('resistor', { resistance: 3300, ratedPower: 0.5 }, -2, -4);
      const ind = L.add('inductor', { inductance: 1000, resistance: 1 }, 3, -4);
      const c = L.add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, 7, 1, 1);
      const vm = L.add('voltmeter', {}, 11, 1, 1);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      L.wire(L.T(s, '+'), L.T(sw, 0), 'red');
      L.wire(L.T(sw, 1), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ind, 0), 'orange');
      L.wire(L.T(ind, 1), L.T(c, '+'), 'orange');
      L.wire(L.T(c, '−'), L.T(s, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(c, '+'), 'blue');
      L.wire(L.T(vm, '−'), L.T(c, '−'), 'black');
      L.note('R = 3,3 kΩ, L = 1 H, C = 10 µF → aşırı sönümlü', 0, 7);
      return L.c;
    },
    setupText: '10 V → anahtar (açık) → **R = 3,3 kΩ** → **L = 1 H** → **C = 10 µF**. Voltmetre kondansatör gerilimini gösteriyor.',
    steps: [
      { kind: 'calc', text: 'α = R/(2L) kaç **1/s**? (R ≈ 3301 Ω, sargı direnci dahil)', unit: '1/s', answer: 3301 / 2, tol: 0.02, why: '3301 / 2 ≈ 1650 s⁻¹; ω₀ = 1/√(1·10⁻⁵) ≈ 316 rad/s → ζ ≈ 5,2: aşırı sönümlü.' },
      { kind: 'calc', text: 'Baskın (yavaş) kutup s₁ = −α + √(α² − ω₀²) kaç **1/s**?', unit: '1/s', answer: -1650.5 + Math.sqrt(1650.5 ** 2 - 1e5), tol: 0.03, why: 's₁ ≈ −30,6 s⁻¹, s₂ ≈ −3270 s⁻¹. Cevabın yavaşlığını s₁ belirler (zaman sabiti ≈ 1/30,6 ≈ 33 ms).' },
      { kind: 'calc', text: 'Son değer teoremiyle v_C(∞) kaç V?', unit: 'V', answer: 10, tol: 0.01, why: 'lim s·(10/s)·H(s) = 10·H(0) = 10 V: DC’de C açık devre, akım yok, tüm gerilim C üzerinde.' },
      { text: 'Anahtarı kapat ve kondansatörün dolmasını bekle (**≥ 9,9 V**).', check: (x) => first(x, 'switch').props.closed && V(x, first(x, 'voltmeter')) >= 9.9, why: '5 baskın zaman sabiti ≈ 165 ms sonra son değere oturdu.' },
      { kind: 'measure', text: 'Son durumda devre akımı kaç **µA**? (voltmetrenin iç direnci yüzünden çok küçük bir akım kalır)', unit: 'µA', answer: (x) => I(x, byLabel(x, 'R')) * 1e6, tol: 0.5, abs: 1.5, why: 'Pratikte sıfır: s → 0’da kondansatörün empedansı 1/(sC) → ∞.' },
      { kind: 'predict', text: 'Kutuplardan biri sağ yarı düzlemde (s > 0) olsaydı cevap nasıl olurdu?', options: ['Daha hızlı otururdu', 'Üstel olarak büyürdü (kararsız)', 'Değişmezdi'], answer: 1, why: 'e^(s·t), s > 0 ise sınırsız büyür. Osilatörler ve geri beslemeli sistemlerde kararlılık analizi tam olarak budur.' },
    ],
    quiz: [
      { q: 'Bobinin s-domeni empedansı?', options: ['L/s', 'sL', '1/(sL)', 'L'], answer: 1, explain: 'v = L·di/dt → V = sL·I (sıfır başlangıç).' },
      { q: 'F(s) = 5 / [s(s + 2)] için f(∞)?', options: ['0', '2,5', '5', '∞'], answer: 1, explain: 'lim s→0 s·F(s) = 5/2.' },
      { q: 'H(s) = 1/(s + 3)’ün kutbu?', options: ['s = 3', 's = −3', 's = 0', 'Kutbu yok'], answer: 1, explain: 'Payda sıfır: s = −3 (sol yarı düzlem, kararlı).' },
    ],
    summary: ['L{df/dt} = sF(s) − f(0⁻): diferansiyel denklem → cebir.', 'Empedanslar: R, sL, 1/sC.', 'Kutuplar = karakteristik denklemin kökleri; sol yarı düzlem = kararlı.', 'Son değer: lim s→0 s·F(s).'],
  },
];
