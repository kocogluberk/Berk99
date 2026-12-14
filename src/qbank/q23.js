// Soru Bankası — Seviye 23: Lineer Sistem Teorisi (sinyaller ve sistemler)
// Bütün sayılar aşağıdaki sabitlerden hesaplanır; verify ikinci bir yoldan (sayısal integral, karmaşık sayı, benzetim) denetler.
import { plot } from '../lessons/kit.js';

const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const PI = Math.PI;
const deg = (r) => (r * 180) / PI;

// ---------------------------------------------------------------- küçük karmaşık sayı kitaplığı
const cx = (re, im = 0) => ({ re, im });
const cadd = (a, b) => cx(a.re + b.re, a.im + b.im);
const cmul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const cdiv = (a, b) => {
  const d = b.re * b.re + b.im * b.im;
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
};
const cabs = (a) => Math.hypot(a.re, a.im);
const carg = (a) => Math.atan2(a.im, a.re);

/** Birinci derece sistem τ·dy/dt + y = x(t): Euler benzetimi (doğrulama için) */
function rcSim(x, tau, tEnd, dt = 1e-6) {
  let y = 0;
  for (let t = 0; t < tEnd; t += dt) y += ((x(t) - y) * dt) / tau;
  return y;
}
/** Periyodik sinyalin n. sinüs katsayısı bₙ = (2/T)∫x·sin(nω₀t)dt ve kosinüs aₙ (T = 1, sayısal) */
function fourier(x, n, N = 20000) {
  let a = 0;
  let b = 0;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    a += x(t) * Math.cos(2 * PI * n * t);
    b += x(t) * Math.sin(2 * PI * n * t);
  }
  return { a: (2 * a) / N, b: (2 * b) / N, c: (2 * Math.hypot(a, b)) / N };
}

// ================================================================ 23.1 DZD sistem
const R1 = 1000 + 50;
const C1 = 100e-6;
const TAU1 = R1 * C1; // 0,105 s
const A1 = 5;
const D1 = 0.01;
const PKA1 = (A1 * D1) / TAU1; // dürtü yaklaşımı
const PK1 = A1 * (1 - Math.exp(-D1 / TAU1)); // tam değer
const xr = D1 / TAU1;
const PK1series = A1 * (xr - xr ** 2 / 2 + xr ** 3 / 6 - xr ** 4 / 24 + xr ** 5 / 120);
const T10 = TAU1 * Math.log(10); // tepe değerin %10'una inme süresi (darbe bittikten sonra)
const TAU_Q3 = 1 / 20;
const S_Q3 = 1 - Math.exp(-0.1 / TAU_Q3);
const pulse = (t0, w, a) => (t) => (t >= t0 && t < t0 + w ? a : 0);
const Y2P = PK1 * Math.exp(-(0.06 - D1) / TAU1) + PK1; // iki darbe, t = 60 ms
const Y2Psim = rcSim((t) => pulse(0, D1, A1)(t) + pulse(0.05, D1, A1)(t), TAU1, 0.06);
const KR = 50; // V/s rampa
const TR = 0.3;
const YR = KR * (TR - TAU1 * (1 - Math.exp(-TR / TAU1)));
const YRsim = rcSim((t) => KR * t, TAU1, TR);
const PK20 = 2.5 * (1 - Math.exp(-0.02 / TAU1));
const PK10V = 10 * (1 - Math.exp(-D1 / TAU1));
const TAUD = 10e3 * 2.2e-6; // tasarım: 22 ms
const DD = 1e-3;
const PKD = A1 * (1 - Math.exp(-DD / TAUD));
const PKDa = (A1 * DD) / TAUD;
const ERRD = (PKDa / PKD - 1) * 100;
const FC1 = 1 / (2 * PI * TAU1);
const HW1 = cabs(cdiv(cx(1), cx(1, 1))); // |H(j/τ)|

const impulsePlot = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => [(i / 120) * 5, Math.exp((-i / 120) * 5)]), label: 'τ·h(t)' },
    { pts: Array.from({ length: 121 }, (_, i) => [(i / 120) * 5, 1 - Math.exp((-i / 120) * 5)]), label: 's(t)' },
  ],
  x0: 0,
  x1: 5,
  y0: 0,
  y1: 1.05,
  xlabel: 't / τ',
  ylabel: 'normalize',
  vlines: [{ x: 1, label: 'τ' }],
});

const lti = {
  id: 'l23-lti',
  intro: [
    { h: 'Sistem bakışı' },
    { p: 'Bir **sistem**, giriş sinyali x(t)’yi çıkış sinyali y(t)’ye çeviren her şeydir: bir RC devresi, bir yükselteç, bir motor. Sistem **doğrusal** ise iki özellik birlikte sağlanır: **ölçekleme** (x → a·x ise y → a·y) ve **toplamsallık** (x₁ + x₂ → y₁ + y₂). **Zamanla değişmez** ise girişi T kadar geciktirmek çıkışı da yalnızca T kadar geciktirir. İkisini birden sağlayan sisteme **DZD** (doğrusal zamanla değişmez) sistem denir; R, L, C’den oluşan her devre DZD’dir. Diyot, doyuma giren yükselteç ya da y = x² gibi bir eleman doğrusallığı bozar.' },
    { p: '**Dürtü** δ(t), genişliği sıfıra giden ama alanı 1 olan darbedir. Sistemin buna verdiği cevap **dürtü cevabı** h(t)’dir ve DZD sistemi tümüyle tanımlar: herhangi bir giriş, ağırlıkları x(λ)·dλ olan kaydırılmış dürtülerin toplamı gibi düşünülür; doğrusallık ve zamanla değişmezlik her birinin cevabını x(λ)·h(t − λ)·dλ yapar ve bunları toplamak **konvolüsyon integralini** verir.' },
    { formula: 'y(t) = ∫ x(λ)·h(t − λ) dλ = x(t) ∗ h(t)        Y(s) = H(s)·X(s)\nAdım cevabı:  s(t) = ∫₀ᵗ h(λ) dλ        h(t) = ds/dt', where: 'x: giriş, y: çıkış (V), h: dürtü cevabı (1/s), H(s): transfer fonksiyonu (h’nin Laplace dönüşümü). Zamanda konvolüsyon, s bölgesinde çarpmadır.' },
    { formula: 'RC alçak geçiren:  τ = R·C,   H(s) = 1 / (1 + sτ),   h(t) = (1/τ)·e^(−t/τ),   s(t) = 1 − e^(−t/τ)', where: 'τ: zaman sabiti (s). Çıkış kondansatör gerilimidir. h(0⁺) = 1/τ, s(τ) ≈ 0,632.' },
    { fig: impulsePlot, caption: 'RC sisteminin normalize dürtü cevabı τ·h(t) ve adım cevabı s(t): biri öbürünün türevidir.' },
    { list: [
      '**Dürtü yaklaşımı:** yüksekliği A, süresi Δ olan darbe Δ ≪ τ ise dürtü gibi davranır; cevap ≈ (A·Δ)·h(t). Sistemi uyaran şey darbenin **alanıdır** (V·s).',
      'Tam cevap A·(1 − e^(−Δ/τ)); dürtü yaklaşımının bağıl hatası yaklaşık Δ/(2τ).',
      '**Nedensellik:** t < 0 için h(t) = 0 (sistem geleceği göremez). **BIBO kararlılık:** ∫|h(t)|dt sonlu.',
      'Bileşik girişlerde (birden çok darbe, rampa) cevaplar ayrı ayrı bulunup toplanır: süperpozisyon.',
    ] },
    { box: 'mistake', text: '“y = 3x + 2” sistemini doğrusal sanmak: x = 0 iken y = 2 olduğundan ölçekleme sağlanmaz (bu bir *afin* sistemdir). Ayrıca jeneratörün 50 Ω iç direncini unutup τ’yu R·C = 100 ms almak da sık yapılır; bu derste τ = 1050 Ω × 100 µF = 105 ms’dir.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Bir sistemin **doğrusal** ve **zamanla değişmez** olması ne demektir? y(t) = 3·x(t) + 2 sistemini bu iki özellik için sına.',
      hint: 'Ölçeklemeyi x = 0 girişiyle dene; zamanla değişmezlik için girişi T kadar geciktir.',
      solution: [
        'Doğrusallık = ölçekleme + toplamsallık: a·x₁ + b·x₂ girişine çıkış a·y₁ + b·y₂ olmalı. Zamanla değişmezlik: x(t − T) girişine çıkış y(t − T) olmalı.',
        'Ölçekleme sınaması: x = 0 → y = 2. Oysa doğrusal bir sistemde 0·x girişi 0 çıkışı vermelidir. Ayrıca 2x girişine 6x + 2 çıkar, 2y = 6x + 4 değildir: **doğrusal değildir** (afin).',
        'Zamanla değişmezlik: x(t − T) girişine çıkış 3x(t − T) + 2 = y(t − T). Katsayılar zamana bağlı olmadığı için **zamanla değişmezdir**.',
        'Örnek tam cevap: “Sistem zamanla değişmez ama doğrusal değil; sabit +2 terimi ölçeklemeyi bozar. Çıkıştan 2 çıkarılırsa (y − 2 = 3x) doğrusal olur.” Değerlendirmede beklenen: iki tanım, x = 0 sınaması, gecikme sınaması.',
      ],
      answer: 'Zamanla değişmez, ama doğrusal değil (afin: sabit terim ölçeklemeyi bozar).',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Derste R = 1 kΩ, C = 100 µF ve jeneratörün iç direnci 50 Ω. Sistemin zaman sabitini ve dürtü cevabının başlangıç değeri h(0⁺)’yı bul.',
      given: ['R = 1 kΩ, R_iç = 50 Ω', 'C = 100 µF'],
      hint: 'İç direnç seri olduğundan R’ye eklenir.',
      solution: [
        `R_toplam = 1000 + 50 = ${R1} Ω.`,
        `τ = R_toplam·C = ${R1} × 100·10⁻⁶ = ${fmt(TAU1, 3)} s = ${fmt(TAU1 * 1000, 0)} ms.`,
        `h(t) = (1/τ)·e^(−t/τ) → h(0⁺) = 1/τ = ${fmt(1 / TAU1, 2)} s⁻¹.`,
        'Yorum: 5 V’luk adımda başlangıç eğimi 5·h(0⁺) olur.',
      ],
      answer: `τ = ${fmt(TAU1 * 1000, 0)} ms, h(0⁺) ≈ ${fmt(1 / TAU1, 2)} s⁻¹`,
      verify: [
        [TAU1 * 1000, 105, 0.001],
        [1 / TAU1, 9.5238, 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Bir sistemin dürtü cevabı h(t) = 20·e^(−20t) (t ≥ 0). Zaman sabitini ve birim adım cevabının t = 100 ms’deki değerini bul.',
      given: ['h(t) = 20·e^(−20t), t ≥ 0'],
      hint: 's(t) = ∫₀ᵗ h dt.',
      solution: [
        'h(t) = (1/τ)e^(−t/τ) biçimiyle karşılaştır: 1/τ = 20 s⁻¹ → τ = 50 ms.',
        's(t) = ∫₀ᵗ 20e^(−20λ)dλ = 1 − e^(−20t).',
        `s(0,1) = 1 − e^(−2) = ${fmt(S_Q3, 4)}.`,
        'Yorum: t = 2τ’da çıkış son değerinin yaklaşık %86’sına ulaşmıştır.',
      ],
      answer: `τ = 50 ms; s(100 ms) ≈ ${fmt(S_Q3, 3)}`,
      verify: [
        [TAU_Q3, 0.05, 0.001],
        [S_Q3, 0.864665, 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Dersteki sisteme (τ = 105 ms) 5 V yüksekliğinde, 10 ms genişliğinde darbe uygulanıyor. Çıkışın tepe değerini önce dürtü yaklaşımıyla, sonra tam formülle hesapla; yaklaşımın bağıl hatasını bul.',
      given: ['A = 5 V, Δ = 10 ms', 'τ = 105 ms'],
      hint: 'Yaklaşım: alan × h(0⁺). Tam: darbe süresince adım cevabı.',
      solution: [
        `Alan = A·Δ = 5 × 0,01 = 0,05 V·s. Yaklaşım: y_tepe ≈ alan/τ = 0,05 / 0,105 = ${fmt(PKA1, 4)} V.`,
        `Tam: darbe boyunca giriş 5 V’luk adımdır; Δ anında y = 5·(1 − e^(−Δ/τ)) = 5·(1 − e^(−${fmt(xr, 4)})) = ${fmt(PK1, 4)} V.`,
        `Bağıl hata = ${fmt(PKA1, 4)} / ${fmt(PK1, 4)} − 1 ≈ %${fmt((PKA1 / PK1 - 1) * 100, 1)}; bu ≈ Δ/(2τ) = %${fmt((xr / 2) * 100, 1)} ile uyumlu.`,
        'Yorum: Δ/τ ≈ 0,1 olduğu için yaklaşım %5 civarında fazla verir; Δ küçüldükçe hata sıfıra gider.',
      ],
      answer: `Yaklaşık ${fmt(PKA1, 3)} V, tam ${fmt(PK1, 3)} V (hata ≈ %${fmt((PKA1 / PK1 - 1) * 100, 1)})`,
      verify: [
        [PK1, PK1series, 0.001],
        [PKA1, 0.476190, 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Önceki sorudaki darbe bittikten sonra çıkış e^(−t/τ) ile söner. Darbe bittikten kaç ms sonra çıkış tepe değerinin %10’una iner?',
      given: ['τ = 105 ms'],
      hint: 'e^(−t/τ) = 0,1 denklemini çöz.',
      solution: [
        'Darbe sonrası: y(t′) = y_tepe·e^(−t′/τ), t′ darbe bitiminden itibaren süre.',
        'y/y_tepe = 0,1 → t′ = τ·ln 10.',
        `t′ = 105 ms × ${fmt(Math.log(10), 4)} = ${fmt(T10 * 1000, 1)} ms.`,
        'Yorum: 1 Hz’lik darbe dizisinde bir sonraki darbe 1 s sonra gelir; çıkış o zamana kadar tamamen sönmüş olur, darbelerin cevapları üst üste binmez.',
      ],
      answer: `≈ ${fmt(T10 * 1000, 0)} ms`,
      verify: [[T10 * 1000, 241.77, 0.002]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Aynı RC sistemine (τ = 105 ms) t = 0’da ve t = 50 ms’de birer tane 5 V × 10 ms darbe uygulanıyor. İkinci darbenin bittiği anda (t = 60 ms) çıkış kaç volt? Süperpozisyonla çöz.',
      given: ['İki darbe: 0–10 ms ve 50–60 ms, her biri 5 V', 'τ = 105 ms'],
      hint: 'Her darbenin cevabını ayrı bul, t = 60 ms’de topla.',
      solution: [
        `Tek darbenin cevabı, darbe sonunda y_tepe = 5·(1 − e^(−10/105)) = ${fmt(PK1, 4)} V, sonra e^(−(t − 10 ms)/τ) ile söner.`,
        `Birinci darbenin t = 60 ms’deki katkısı: ${fmt(PK1, 4)} × e^(−50/105) = ${fmt(PK1 * Math.exp(-0.05 / TAU1), 4)} V.`,
        `İkinci darbe zamanla değişmezlik gereği aynı cevabı 50 ms gecikmeli verir: t = 60 ms’de ${fmt(PK1, 4)} V.`,
        `Toplam (doğrusallık): y(60 ms) = ${fmt(Y2P, 4)} V.`,
      ],
      answer: `y(60 ms) ≈ ${fmt(Y2P, 3)} V`,
      verify: [[Y2P, Y2Psim, 0.002]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'RC alçak geçiren devrenin diferansiyel denkleminden başlayarak adım cevabını türet; sonra dürtü cevabının adım cevabının türevi olduğunu **göster**.',
      hint: 'KGY: v_g = R·i + y, i = C·dy/dt.',
      solution: [
        'KGY: x(t) = R·C·dy/dt + y → τ·dy/dt + y = x, τ = RC.',
        'Adım girişi x = u(t), y(0) = 0: homojen çözüm K·e^(−t/τ), özel çözüm 1 → y = 1 + K·e^(−t/τ); y(0) = 0 → K = −1 → s(t) = 1 − e^(−t/τ).',
        'δ(t) = du/dt. Sistem DZD olduğundan girişin türevine verilen cevap, cevabın türevidir (türev, doğrusal ve zamanla değişmez bir işlemdir; sistemle sırası değişebilir).',
        'Böylece h(t) = ds/dt = (1/τ)·e^(−t/τ), t ≥ 0. Ters yönde s(t) = ∫₀ᵗ h dλ.',
        'Beklenen ana noktalar: diferansiyel denklem, başlangıç koşulu, δ = du/dt ve DZD özelliğinin kullanılması.',
      ],
      answer: 's(t) = 1 − e^(−t/τ), h(t) = ds/dt = (1/τ)e^(−t/τ)',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Konvolüsyon integrali y(t) = ∫x(λ)·h(t − λ)dλ’yı yalnız doğrusallık ve zamanla değişmezlik varsayımlarından türet. Sonra x = u(t) (birim adım) için bu integralin s(t) = ∫₀ᵗ h dλ verdiğini göster.',
      hint: 'Girişi Δλ genişlikli dar darbelere böl.',
      solution: [
        'Girişi, λₖ = kΔλ anlarında genişliği Δλ, yüksekliği x(λₖ) olan dar darbelerin toplamı olarak yaz: x(t) ≈ Σ x(λₖ)·Δλ·δ_Δ(t − λₖ).',
        'Δλ → 0’da her darbe alanı x(λₖ)Δλ olan bir dürtüdür. Zamanla değişmezlik: δ(t − λₖ) → h(t − λₖ). Ölçekleme: x(λₖ)Δλ·δ → x(λₖ)Δλ·h(t − λₖ).',
        'Toplamsallık: y(t) ≈ Σ x(λₖ)·h(t − λₖ)·Δλ; Δλ → 0 limitinde Riemann toplamı integrale döner: y(t) = ∫x(λ)h(t − λ)dλ.',
        'x = u(t): λ < 0 için x = 0; nedensel sistemde λ > t için h(t − λ) = 0. Kalan: y = ∫₀ᵗ h(t − λ)dλ; μ = t − λ değişkeniyle = ∫₀ᵗ h(μ)dμ = s(t).',
        'Beklenen: dürtülere ayrıştırma, üç özelliğin hangi adımda kullanıldığının açıkça söylenmesi, limit ve sınırların nedenselliğe göre seçilmesi.',
      ],
      answer: 'y = ∫x(λ)h(t − λ)dλ; adım girişte y = ∫₀ᵗ h dμ = s(t).',
    },
    {
      kind: 'hesap',
      diff: 3,
      q: `RC sistemine (τ = 105 ms) t = 0’da başlayan x(t) = ${KR}·t V rampası uygulanıyor. Konvolüsyonla y(t)’yi bul; t = 300 ms’de çıkışı ve giriş ile çıkış arasındaki farkı hesapla.`,
      given: ['x(t) = 50·t (V, t ≥ 0)', 'τ = 105 ms'],
      hint: 'Rampa, adımın integralidir; cevap da adım cevabının integrali olur.',
      solution: [
        'y(t) = ∫₀ᵗ 50·λ·(1/τ)e^(−(t − λ)/τ)dλ. Daha kısa yol: rampa = 50·∫u dt → cevap = 50·∫₀ᵗ s(λ)dλ.',
        '∫₀ᵗ (1 − e^(−λ/τ))dλ = t − τ(1 − e^(−t/τ)) → y(t) = 50·[t − τ(1 − e^(−t/τ))].',
        `t = 0,3 s: τ(1 − e^(−0,3/0,105)) = ${fmt(TAU1 * (1 - Math.exp(-TR / TAU1)), 4)} s → y = 50 × (0,3 − ${fmt(TAU1 * (1 - Math.exp(-TR / TAU1)), 4)}) = ${fmt(YR, 3)} V.`,
        `Giriş x(0,3) = 15 V; fark = ${fmt(KR * TR - YR, 3)} V. t ≫ τ’da fark k·τ = ${fmt(KR * TAU1, 2)} V’a oturur: çıkış girişi τ kadar gecikmeyle izler.`,
      ],
      answer: `y(300 ms) ≈ ${fmt(YR, 2)} V; fark ≈ ${fmt(KR * TR - YR, 2)} V (kalıcı halde 5,25 V)`,
      verify: [[YR, YRsim, 0.002]],
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Laboratuvarda üç ölçüm alınıyor: 5 V × 10 ms darbede tepe 0,45 V; 10 V × 10 ms’de 0,91 V; 2,5 V × 20 ms’de 0,43 V. Bu sonuçları doğrusallık ve “alan” kavramıyla yorumla. Üçüncü ölçüm neden birinciden biraz küçük?',
      given: ['τ = 105 ms'],
      solution: [
        `Birinci ve ikinci ölçüm: yükseklik 2 katına çıkınca tepe de 2 katına çıktı (0,45 → 0,91; hesap ${fmt(PK1, 3)} → ${fmt(PK10V, 3)} V). Bu ölçekleme özelliğidir; sistem doğrusaldır.`,
        'Üçüncü ölçümde alan aynı (2,5 V × 20 ms = 0,05 V·s): Δ ≪ τ olduğu sürece cevap yalnız alana bağlı olduğundan tepe neredeyse değişmedi.',
        `Ama Δ/τ = 0,19’a çıktı; darbe artık dürtüye daha az benziyor. Tam hesap 2,5·(1 − e^(−20/105)) = ${fmt(PK20, 3)} V: darbe uzadıkça kondansatör darbe sürerken boşalmaya (eğrinin bükülmesine) başlar, tepe biraz düşer.`,
        'Örnek tam cevap: “Doğrusallık ölçekleme ile doğrulandı; eşit alanlı darbelerin benzer cevap vermesi dürtü yaklaşımını doğruladı; %5’lik fark Δ/τ’nın sıfır olmamasından kaynaklanır.”',
      ],
      answer: `Sistem doğrusal; eşit alan ≈ eşit cevap; uzun darbede tepe ${fmt(PK20, 2)} V’a düşer çünkü Δ/τ büyüdü.`,
      verify: [[PK20, 0.4337, 0.002]],
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Dürtü cevapları (a) h(t) = e^(−3t)·u(t), (b) h(t) = e^(2t)·u(t), (c) h(t) = e^(−|t|) olan üç sistemi **nedensellik** ve **BIBO kararlılık** açısından karşılaştır.',
      hint: 'Nedensellik: t < 0’da h = 0 mı? Kararlılık: ∫|h|dt sonlu mu?',
      solution: [
        '(a) t < 0 için sıfır → nedensel. ∫₀^∞ e^(−3t)dt = 1/3 sonlu → kararlı.',
        '(b) Nedensel, ama ∫₀^∞ e^(2t)dt ıraksar → kararsız: sınırlı bir giriş bile sınırsız büyüyen çıkış verebilir (kutup s = +2 sağ yarı düzlemde).',
        '(c) t < 0 için e^(t) ≠ 0 → nedensel değil (gelecekteki girişe tepki verir; gerçek zamanlı devrede yapılamaz, kayıtlı veride işlenebilir). ∫|h| = 2 sonlu → kararlı.',
        'Beklenen: iki ölçütün doğru tanımı ve her sistem için gerekçe.',
      ],
      answer: '(a) nedensel + kararlı, (b) nedensel + kararsız, (c) nedensel değil + kararlı.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'Genişliği 1 ms olan 5 V’luk darbelerin bir RC sistemi tarafından “dürtü” gibi görülmesi isteniyor: dürtü yaklaşımının hatası %2,5’i geçmesin. τ için alt sınırı bul, standart R ve C seç, seçtiğin değerlerle tepe gerilimini ve gerçek hatayı hesapla. Seçimini gerekçelendir.',
      given: ['A = 5 V, Δ = 1 ms', 'Hata ≈ Δ/(2τ)'],
      solution: [
        'Hata ≈ Δ/(2τ) ≤ 0,025 → τ ≥ Δ/0,05 = 20 ms.',
        `Seçim: R = 10 kΩ, C = 2,2 µF → τ = ${fmt(TAUD * 1000, 0)} ms (biraz pay bırakıldı; kaynak iç direnci 50 Ω, 10 kΩ yanında ihmal edilir).`,
        `Tepe (tam): 5·(1 − e^(−1/22)) = ${fmt(PKD, 4)} V; yaklaşım: 5 × 1 ms / 22 ms = ${fmt(PKDa, 4)} V; gerçek hata %${fmt(ERRD, 2)} ≤ %2,5.`,
        'Gerekçe: τ’yu çok büyütmek hatayı azaltır ama çıkışı da küçültür (tepe ∝ 1/τ) ve gürültüye yaklaştırır; ayrıca darbe tekrar süresi 5τ’dan kısaysa cevaplar üst üste biner. 20–30 ms aralığı iki isteği dengeler.',
        'Değerlendirmede beklenen: sınırın türetilmesi, standart değer seçimi, sayısal kontrol, ödünleşimin (hata ↔ genlik ↔ tekrar süresi) söylenmesi.',
      ],
      answer: `τ ≥ 20 ms; örn. 10 kΩ + 2,2 µF (τ = 22 ms): tepe ≈ ${fmt(PKD, 3)} V, hata ≈ %${fmt(ERRD, 1)}`,
      verify: [[PKD, PKDa * (1 - DD / TAUD / 2), 0.002]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki RC sisteminin (τ = 105 ms) transfer fonksiyonu H(s) = 1/(1 + sτ). −3 dB kesim frekansını (Hz) ve ω = 1/τ’daki kazancı bul.',
      given: ['τ = 105 ms'],
      solution: [
        's = jω: |H(jω)| = 1/√(1 + (ωτ)²).',
        `ω = 1/τ’da |H| = 1/√2 = ${fmt(HW1, 4)} (−3 dB).`,
        `f_c = 1/(2πτ) = 1/(2π × 0,105) = ${fmt(FC1, 3)} Hz.`,
        'Yorum: Sistem 1,5 Hz’in üstündeki bileşenleri bastırır; 10 ms’lik dar darbe çok yüksek frekanslı bileşenler içerdiği için çıkış küçük kalır.',
      ],
      answer: `f_c ≈ ${fmt(FC1, 2)} Hz; |H(j/τ)| ≈ 0,707`,
      verify: [
        [FC1, 1.5158, 0.002],
        [HW1, Math.SQRT1_2, 0.001],
      ],
    },
  ],
};

// ================================================================ 23.2 Fourier serisi
const L2 = 0.1;
const C2 = 1e-6;
const RT2 = 10 + 50 + 1;
const R2 = 10;
const W02 = 1 / Math.sqrt(L2 * C2);
const F02 = W02 / (2 * PI);
const Q2 = Math.sqrt(L2 / C2) / RT2;
const VS2 = (5 / Math.SQRT2) * (R2 / RT2);
const VSQ2 = VS2 * (4 / PI);
const z2 = (w) => cx(RT2, w * L2 - 1 / (w * C2));
const VS2cx = (5 / Math.SQRT2) * cabs(cdiv(cx(R2), z2(W02)));
const sqw = (A) => (t) => (t % 1 < 0.5 ? A : -A);
const triw = (A) => (t) => {
  const u = t % 1;
  return u < 0.25 ? 4 * A * u : u < 0.75 ? 2 * A - 4 * A * u : 4 * A * u - 4 * A;
};
const SQ10 = [1, 3, 5].map((n) => (4 * 10) / (n * PI));
const SQ10num = [1, 3, 5].map((n) => fourier(sqw(10), n).c);
const TR5 = [1, 3].map((n) => (8 * 5) / (n * n * PI * PI));
const TR5num = [1, 3].map((n) => fourier(triw(5), n).c);
const H3REL = cabs(z2(W02)) / cabs(z2(3 * W02)); // |H(3ω0)| / |H(ω0)|
const H3RELq = 1 / Math.sqrt(1 + Q2 * Q2 * (3 - 1 / 3) ** 2);
const LEAK3 = H3REL / 3;
const P1 = 8 / PI ** 2;
const P135 = P1 * (1 + 1 / 9 + 1 / 25);
let P135num = 0;
for (const n of [1, 3, 5]) P135num += fourier(sqw(1), n, 40000).c ** 2 / 2;
const DUTY = 0.25;
const AD = 5;
const pulseW = (t) => (t % 1 < DUTY ? AD : 0);
const CN = (n) => ((2 * AD) / (n * PI)) * Math.abs(Math.sin(n * PI * DUTY));
const CNnum = [1, 2, 4].map((n) => fourier(pulseW, n).c);
const THD = Math.sqrt(1 - P1) / Math.sqrt(P1);
let thdSum = 0;
for (let n = 3; n < 20001; n += 2) thdSum += 1 / (n * n);
const THDnum = Math.sqrt(thdSum);
// tasarım: 1 kHz temel, 3. harmonik çıkışta ≤ %1
const QMIN = Math.sqrt((1 / 0.03) ** 2 - 1) / (3 - 1 / 3);
const LD = 0.5;
const W0D = 2 * PI * 1000;
const CD = 1 / (W0D * W0D * LD);
const RD = 150;
const RTD = RD + 50 + 9;
const QD = Math.sqrt(LD / CD) / RTD;
const LEAKD = 1 / (3 * Math.sqrt(1 + QD * QD * (3 - 1 / 3) ** 2));
const zD = (w) => cx(RTD, w * LD - 1 / (w * CD));
const LEAKDcx = cabs(zD(W0D)) / cabs(zD(3 * W0D)) / 3;
const VOUTD = ((4 * 5) / PI) * (RD / RTD);

const specPts = [];
for (let n = 1; n <= 9; n += 2) specPts.push([n, 0], [n, 4 / (n * PI)], [n, 0]);
const specPlot = plot({
  series: [{ pts: specPts, label: 'kare: cₙ/A = 4/(nπ)' }],
  x0: 0,
  x1: 10,
  y0: 0,
  y1: 1.4,
  xlabel: 'harmonik numarası n',
  ylabel: 'cₙ / A',
  ticksX: [1, 3, 5, 7, 9],
});

const fourierL = {
  id: 'l23-fourier',
  intro: [
    { h: 'Periyodik sinyal = harmoniklerin toplamı' },
    { p: 'Periyodu T olan her (makul) sinyal; bir DC değer ile temel frekans f₀ = 1/T’nin **tam katlarındaki** sinüslerin toplamı olarak yazılabilir. f₀’daki bileşen **temel bileşen**, n·f₀’daki bileşen **n. harmonik**tir. Katsayılar, sinyalin her sinüsle “ne kadar benzeştiğini” ölçen integrallerle bulunur.' },
    { formula: 'x(t) = a₀ + Σ [ aₙ·cos(nω₀t) + bₙ·sin(nω₀t) ],   ω₀ = 2π/T\naₙ = (2/T)∫_T x(t)·cos(nω₀t)dt      bₙ = (2/T)∫_T x(t)·sin(nω₀t)dt      cₙ = √(aₙ² + bₙ²)', where: 'a₀: ortalama (DC) değer, cₙ: n. harmoniğin tepe genliği. Karmaşık biçimde Xₙ = (aₙ − jbₙ)/2.' },
    { table: { head: ['Sinyal (tepe A)', 'Harmonikler', 'cₙ', 'Temel bileşen'], rows: [['Kare, ±A, %50', 'yalnız tek n', '4A/(nπ)', '≈ 1,273·A'], ['Üçgen, ±A', 'yalnız tek n', '8A/(n²π²)', '≈ 0,811·A'], ['Darbe dizisi 0/A, görev D', 'hepsi (sin(nπD) = 0 olanlar hariç)', '(2A/nπ)·|sin(nπD)|', 'DC = A·D']] } },
    { fig: specPlot, caption: 'Kare dalganın genlik spektrumu: yalnız tek harmonikler, genlik 1/n ile azalır.' },
    { list: [
      '**Simetri:** yarım dalga simetrisi (x(t + T/2) = −x(t)) çift harmonikleri yok eder; tek fonksiyon yalnız sinüs (bₙ), çift fonksiyon yalnız kosinüs (aₙ) terimi içerir.',
      '**Yumuşaklık:** sıçramalı sinyalin harmonikleri 1/n, köşeli (sürekli ama türevi sıçrayan) sinyalinki 1/n² ile azalır.',
      '**Parseval:** sinyalin ortalama gücü harmoniklerin güçleri toplamıdır: x_rms² = a₀² + Σ cₙ²/2. Kare dalganın gücünün 8/π² ≈ %81’i temel bileşendedir.',
      '**DZD sistem ve harmonikler:** her harmonik sistemden ayrı geçer ve H(jnω₀) ile çarpılır. Dar bantlı (yüksek Q’lu) süzgeç yalnız akortlu olduğu harmoniği geçirir: harmonik seçici.',
    ] },
    { formula: 'Seri RLC süzgeç:  f₀ = 1 / (2π√(LC)),   Q = (1/R_T)·√(L/C),   |H(jω)| / |H(jω₀)| = 1 / √(1 + Q²(ω/ω₀ − ω₀/ω)²)', where: 'R_T: halkadaki toplam direnç (jeneratör 50 Ω + sargı + ölçme direnci). Derste L = 100 mH, C = 1 µF, R_T = 61 Ω → f₀ ≈ 503,3 Hz, Q ≈ 5,2.' },
    { box: 'mistake', text: 'Kare dalganın tepe değeri A iken temel bileşenin tepesi de A sanmak: aslında 4A/π ≈ 1,27A’dır (temel sinüs karenin köşelerinden taşar). Bir de: kare dalganın kısmi toplamlarındaki %9’luk kenar aşımı (Gibbs olayı) terim eklenerek yok edilemez; yalnızca daralır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Harmonik nedir? Görev oranı %50 olan simetrik bir kare dalga neden yalnız **tek** harmonikler içerir? Açıkla.',
      solution: [
        'Periyodik bir sinyal f₀, 2f₀, 3f₀… frekanslarındaki sinüslerin toplamıdır; n·f₀’daki bileşen n. harmoniktir.',
        '%50 kare dalga yarım dalga simetriktir: x(t + T/2) = −x(t). Çift bir harmonik (n = 2k) yarım periyot kaydırıldığında aynı kalır (cos(2kω₀(t + T/2)) = cos(2kω₀t)); sinyal ise işaret değiştirir. Bu iki şeyin bir arada olması için çift katsayılar sıfır olmalıdır.',
        'Tek harmonikler yarım periyotta işaret değiştirdiği için simetriyle uyumludur ve kalır.',
        'Beklenen: harmonik tanımı, yarım dalga simetrisinin ifadesi, çift terimin neden uyumsuz olduğu.',
      ],
      answer: 'Harmonik = f₀’ın tam katındaki bileşen; yarım dalga simetrisi çift harmonikleri sıfırlar.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '±10 V, 1 kHz kare dalganın 1., 3. ve 5. harmoniklerinin frekanslarını ve tepe genliklerini bul.',
      given: ['A = 10 V, f₀ = 1 kHz, %50 görev'],
      solution: [
        'cₙ = 4A/(nπ), yalnız tek n; frekanslar n·f₀.',
        `n = 1: 1 kHz, ${fmt(SQ10[0], 2)} V.`,
        `n = 3: 3 kHz, ${fmt(SQ10[1], 2)} V.`,
        `n = 5: 5 kHz, ${fmt(SQ10[2], 2)} V.`,
        'Yorum: temel bileşen tepe değerin %27 üstündedir; genlikler 1/n ile azalır.',
      ],
      answer: `1 kHz: ${fmt(SQ10[0], 2)} V; 3 kHz: ${fmt(SQ10[1], 2)} V; 5 kHz: ${fmt(SQ10[2], 2)} V`,
      verify: SQ10.map((v, i) => [v, SQ10num[i], 0.002]),
    },
    {
      kind: 'hesap',
      diff: 1,
      q: '±5 V tepe değerli simetrik üçgen dalganın temel bileşen ve 3. harmonik genliklerini bul. Temel bileşen tepe değerin yüzde kaçı?',
      given: ['A = 5 V'],
      solution: [
        'Üçgen dalga: cₙ = 8A/(n²π²), yalnız tek n.',
        `c₁ = 8 × 5 / π² = ${fmt(TR5[0], 3)} V → tepe değerin %${fmt((TR5[0] / 5) * 100, 1)}’i.`,
        `c₃ = 8 × 5 / (9π²) = ${fmt(TR5[1], 3)} V (temelin 1/9’u).`,
        'Yorum: üçgen sinüse kareden çok daha yakındır; harmonikleri 1/n² ile hızla söner.',
      ],
      answer: `c₁ ≈ ${fmt(TR5[0], 2)} V (%${fmt((TR5[0] / 5) * 100, 0)}), c₃ ≈ ${fmt(TR5[1], 3)} V`,
      verify: TR5.map((v, i) => [v, TR5num[i], 0.002]),
    },
    {
      kind: 'devre',
      diff: 2,
      q: 'Dersteki seri RLC süzgeç: L = 100 mH (sargı 1 Ω), C = 1 µF, R = 10 Ω, jeneratör iç direnci 50 Ω. f₀’ı, Q’yu ve f₀’da 5 V tepe **sinüs** ile **kare** dalga için R üzerindeki RMS gerilimi bul.',
      given: ['L = 0,1 H, C = 1 µF', 'R_T = 10 + 50 + 1 = 61 Ω', 'Giriş tepe 5 V'],
      hint: 'Rezonansta X_L = X_C, devre dirençli bölücüdür. Kare dalgada süzgeç yalnız temel bileşeni (4A/π) geçirir.',
      solution: [
        `f₀ = 1/(2π√(LC)) = ${fmt(F02, 1)} Hz; Q = √(L/C)/R_T = ${fmt(Math.sqrt(L2 / C2), 1)} / 61 = ${fmt(Q2, 2)}.`,
        `Sinüs: V_R = (5/√2) × 10/61 = ${fmt(VS2, 3)} V (RMS).`,
        `Kare: temel bileşen 4 × 5/π = ${fmt(20 / PI, 3)} V tepe; V_R = ${fmt(VS2, 3)} × 4/π = ${fmt(VSQ2, 3)} V.`,
        'Yorum: oran 4/π ≈ 1,27 ölçülür; Fourier katsayısı bir voltmetreyle doğrulanmış olur (harmoniklerin katkısı birkaç binde birdir).',
      ],
      answer: `f₀ ≈ ${fmt(F02, 1)} Hz, Q ≈ ${fmt(Q2, 2)}; V_R ≈ ${fmt(VS2, 3)} V (sinüs), ≈ ${fmt(VSQ2, 3)} V (kare)`,
      verify: [
        [VS2, VS2cx, 0.001],
        [VSQ2, 0.738, 0.003],
      ],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Aynı süzgeç (Q ≈ 5,18) f₀’daki kare dalgayla sürülüyor. Çıkışta 3. harmoniğin genliği temel bileşenin yüzde kaçıdır?',
      given: ['Q = 5,18', 'Kare dalgada c₃/c₁ = 1/3'],
      hint: 'Göreli kazanç: 1/√(1 + Q²(3 − 1/3)²).',
      solution: [
        `3ω₀’da göreli kazanç |H(3ω₀)|/|H(ω₀)| = 1/√(1 + Q²·(8/3)²) = ${fmt(H3RELq, 4)}.`,
        'Girişte 3. harmonik temelin 1/3’ü.',
        `Çıkışta oran: (1/3) × ${fmt(H3RELq, 4)} = ${fmt(LEAK3 * 100, 2)} %.`,
        'Yorum: çıkış sinüse çok yakındır; Q büyüdükçe sızıntı ∝ 1/Q azalır.',
      ],
      answer: `≈ %${fmt(LEAK3 * 100, 1)}`,
      verify: [[H3RELq, H3REL, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: '±A kare dalganın toplam gücünün yüzde kaçı temel bileşende, yüzde kaçı ilk üç tek harmonikte (n = 1, 3, 5) toplanır? Parseval bağıntısını kullan.',
      given: ['Kare dalganın RMS² değeri A²'],
      solution: [
        'Parseval: x_rms² = Σ cₙ²/2. Kare dalga için x_rms² = A².',
        `Temel: (4A/π)²/2 = 8A²/π² → oran 8/π² = ${fmt(P1 * 100, 2)} %.`,
        `n = 1, 3, 5: (8/π²)(1 + 1/9 + 1/25) = ${fmt(P135 * 100, 2)} %.`,
        'Yorum: gücün çoğu düşük harmoniklerdedir; ama keskin kenarlar için yüksek harmonikler gerekir (onlar güçte küçük, biçimde önemlidir).',
      ],
      answer: `Temel %${fmt(P1 * 100, 1)}; ilk üç tek harmonik %${fmt(P135 * 100, 1)}`,
      verify: [[P135, P135num, 0.002]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: '0–5 V arasında, görev oranı %25 olan darbe dizisinin DC değerini ve 1., 2., 4. harmonik genliklerini bul. Hangi harmonik yoktur?',
      given: ['A = 5 V, D = 0,25'],
      hint: 'cₙ = (2A/nπ)·|sin(nπD)|.',
      solution: [
        'DC = A·D = 5 × 0,25 = 1,25 V.',
        `c₁ = (10/π)·sin(45°) = ${fmt(CN(1), 3)} V.`,
        `c₂ = (10/2π)·sin(90°) = ${fmt(CN(2), 3)} V.`,
        'c₄ = (10/4π)·sin(180°) = 0: 4., 8., 12.… harmonikler yoktur (nD tam sayı olduğunda sinüs sıfırlanır).',
        'Yorum: %50 karede çift harmonik yokken %25’te 2. harmonik vardır; derste f₀/2’de çıkışın yeniden yükselmesi bundandır.',
      ],
      answer: `DC 1,25 V; c₁ ≈ ${fmt(CN(1), 2)} V, c₂ ≈ ${fmt(CN(2), 2)} V, c₄ = 0`,
      verify: [
        [CN(1), CNnum[0], 0.002],
        [CN(2), CNnum[1], 0.002],
        [CNnum[2], 0, 0.002],
      ],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: '±A kare dalga (0 < t < T/2’de +A, T/2 < t < T’de −A) için bₙ katsayılarını türet ve aₙ = 0 olduğunu **göster**.',
      hint: 'Sinyal tek fonksiyondur (orijine göre).',
      solution: [
        'Sinyal tek fonksiyon: x(−t) = −x(t). cos çift olduğu için x·cos tektir ve bir periyottaki integrali sıfırdır → aₙ = 0, a₀ = 0.',
        'bₙ = (2/T)[∫₀^(T/2) A·sin(nω₀t)dt − ∫_(T/2)^T A·sin(nω₀t)dt].',
        'ω₀T = 2π ile: ∫₀^(T/2) sin(nω₀t)dt = (1 − cos nπ)/(nω₀); ikinci integral −(1 − cos nπ)/(nω₀).',
        'bₙ = (2/T)·2A(1 − cos nπ)/(nω₀) = (2A/(nπ))(1 − (−1)ⁿ).',
        'n tek → bₙ = 4A/(nπ); n çift → 0. Beklenen: simetri gerekçesi, integralin sınırlarla doğru alınması, sonuç.',
      ],
      answer: 'aₙ = 0; bₙ = 4A/(nπ) (n tek), 0 (n çift)',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Kare dalganın Fourier katsayılarını ve Parseval bağıntısını kullanarak 1 + 1/9 + 1/25 + 1/49 + … = π²/8 olduğunu **göster**.',
      solution: [
        '±A kare dalganın RMS² değeri her an x² = A² olduğundan A²’dir.',
        'Parseval: A² = Σ_(n tek) cₙ²/2 = Σ (4A/(nπ))²/2 = (8A²/π²)·Σ_(n tek) 1/n².',
        'Sadeleştir: Σ_(n tek) 1/n² = π²/8.',
        `Sayısal kontrol: ilk 10 000 tek terimin toplamı ${fmt(thdSum + 1, 6)}, π²/8 = ${fmt(PI ** 2 / 8, 6)}.`,
        'Beklenen: RMS’nin zamandan, toplamın katsayılardan hesaplanıp eşitlenmesi.',
      ],
      answer: 'A² = (8A²/π²)·Σ1/n² → Σ_(n tek) 1/n² = π²/8',
      verify: [[thdSum + 1, PI ** 2 / 8, 0.001]],
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'Derste %50 kare dalganın frekansı f₀/2 ≈ 251,6 Hz’e indirildiğinde süzgeç çıkışı (0,74 V’tan) yaklaşık 0,11 V’a çöktü. Görev oranı %25 yapılınca çıkış yeniden belirgin biçimde yükseldi. Bu iki gözlemi açıkla.',
      solution: [
        'Süzgeç f₀’a akortludur; 251,6 Hz’lik kare dalgada f₀ = 2 × 251,6 Hz, yani **2. harmonik** konumundadır.',
        '%50 karede yarım dalga simetrisi nedeniyle 2. harmonik yoktur: süzgecin geçirdiği frekansta bileşen bulunmaz, çıkış çöker.',
        'Kalan ≈ 0,11 V, 1. (251,6 Hz) ve 3. (755 Hz) harmoniklerin süzgeç eteğinden sızmasıdır (Q ≈ 5 sonsuz seçici değildir).',
        '%25’te simetri bozulur: c₂ = (2A/2π)·|sin(π/2)| ≠ 0 → f₀’da bileşen oluşur ve çıkış yükselir.',
        'Örnek tam cevap bu dört noktayı içermeli: akort, simetri, sızıntı, görev oranının etkisi.',
      ],
      answer: '%50’de 2. harmonik yok (simetri) → çıkış yalnız sızıntı; %25’te 2. harmonik var → çıkış yükselir.',
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Kare dalgayı ilk birkaç harmoniğiyle toplayınca kenarlarda bir aşım görülür (Gibbs olayı). Terim sayısı arttıkça bu aşım ne olur? Bunun pratikte bir önemi var mı?',
      solution: [
        'Kısmi toplamın sıçrama yanındaki aşımı, sıçrama yüksekliğinin yaklaşık %9’u kadardır (±A karede ≈ 0,18A).',
        'Terim eklendikçe aşımın **genişliği** daralır ve sıçramaya yaklaşır, ama **yüksekliği** azalmaz: seri süreksizlik noktasında düzgün yakınsamaz.',
        'Pratik önemi: bir sinyali keskin bir “tuğla duvar” süzgeçle bant sınırlamak (yalnız ilk N harmoniği bırakmak) kenarlarda çınlama ve aşım üretir. Ses ve görüntü işleme ile osiloskop ölçümlerinde kenar çınlaması bundan kaynaklanabilir; yumuşak geçişli süzgeçler (pencereleme) bunu azaltır.',
      ],
      answer: 'Aşım ≈ %9 kalır, yalnız daralır; keskin bant sınırlaması çınlama üretir.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '±5 V, 1 kHz kare dalgadan seri RLC bant geçiren süzgeçle temiz bir sinüs elde edilecek: çıkışta 3. harmonik temelin %1’ini geçmesin. Jeneratör iç direnci 50 Ω. Gerekli en küçük Q’yu bul, L, C, R seç ve çıkış genliğini hesapla. Seçimlerini gerekçelendir.',
      given: ['f₀ = 1 kHz, A = 5 V', 'R_iç = 50 Ω', 'Çıkış: R üzerinden'],
      hint: '(1/3)/√(1 + Q²(8/3)²) ≤ 0,01.',
      solution: [
        `√(1 + Q²(8/3)²) ≥ 33,3 → Q ≥ ${fmt(QMIN, 1)}.`,
        `L = 0,5 H seçelim (büyük L → aynı Q için büyük R_T, böylece 50 Ω’luk iç direnç baskın olmaz). C = 1/(ω₀²L) = ${fmt(CD * 1e9, 1)} nF (≈ 47 nF + 3,3 nF paralel ya da ayarlı).`,
        `√(L/C) = ${fmt(Math.sqrt(LD / CD), 0)} Ω. Q ≈ 15 için R_T ≈ 209 Ω: R = 150 Ω, iç direnç 50 Ω, sargı ≈ 9 Ω → Q = ${fmt(QD, 1)}.`,
        `Kontrol: 3. harmonik oranı = ${fmt(LEAKD * 100, 2)} % ≤ %1. Çıkış (temel) tepe: (4·5/π) × 150/209 = ${fmt(VOUTD, 2)} V.`,
        `Gerekçe: Q’yu çok büyütmek bileşen toleransı ve sıcaklıkla akordun kaymasına karşı süzgeci hassas yapar (bant genişliği f₀/Q); seçilen Q ≈ ${fmt(QD, 1)}, gereken en küçük değerin (${fmt(QMIN, 1)}) yaklaşık %${fmt((QD / QMIN - 1) * 100, 0)} üstünde: yeterli pay. Kondansatör film tipi seçilmeli (kararlı, düşük kayıp).`,
      ],
      answer: `Q ≥ ${fmt(QMIN, 1)}; örn. L = 0,5 H, C ≈ ${fmt(CD * 1e9, 1)} nF, R = 150 Ω (Q ≈ ${fmt(QD, 1)}): 3. harmonik %${fmt(LEAKD * 100, 2)}, çıkış ≈ ${fmt(VOUTD, 2)} V tepe`,
      verify: [[LEAKD, LEAKDcx, 0.002]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: '±A kare dalganın **toplam harmonik bozulmasını** (THD = harmoniklerin RMS toplamı / temel bileşenin RMS değeri) hesapla.',
      hint: 'Parseval: harmoniklerin gücü = toplam güç − temel gücü.',
      solution: [
        'Toplam RMS² = A²; temel RMS² = (4A/π)²/2 = 8A²/π².',
        'Harmoniklerin RMS² = A² − 8A²/π² = A²(1 − 8/π²).',
        `THD = √(1 − 8/π²)/√(8/π²) = √(π²/8 − 1) = ${fmt(THD, 4)} → %${fmt(THD * 100, 1)}.`,
        'Yorum: bir evirici kare dalga verirse yük, gücün yaklaşık %19’unu istenmeyen harmoniklerde alır; motor ve trafolarda ek ısınma ve gürültü demektir.',
      ],
      answer: `THD ≈ %${fmt(THD * 100, 1)}`,
      verify: [[THD, THDnum, 0.002]],
    },
  ],
};

// ================================================================ 23.3 Bode
const RA3 = 9000;
const RB3 = 1000;
const C3 = 1e-6;
const FP3 = 1 / (2 * PI * (RA3 + RB3) * C3);
const FZ3 = 1 / (2 * PI * RB3 * C3);
const FM3 = Math.sqrt(FP3 * FZ3);
const lagH = (f, ra = RA3, rb = RB3, c = C3) => {
  const zc = cx(0, -1 / (2 * PI * f * c));
  const zb = cadd(cx(rb), zc);
  return cdiv(zb, cadd(cx(ra), zb));
};
const lagMag = (f, fp = FP3, fz = FZ3) => Math.hypot(1, f / fz) / Math.hypot(1, f / fp);
const lagPh = (f, fp = FP3, fz = FZ3) => deg(Math.atan(f / fz) - Math.atan(f / fp));
const ALPHA3 = RB3 / (RA3 + RB3);
const PHM3 = deg(Math.asin((1 - ALPHA3) / (1 + ALPHA3)));
const G1K = lagMag(1000);
const GP = lagMag(FP3);
const PHP = lagPh(FP3);
const HQ3 = 10 / Math.hypot(1, 10);
const HQ3cx = cabs(cdiv(cx(10), cx(1, 10)));
// R2 = 9 kΩ
const FP3b = 1 / (2 * PI * 18000 * C3);
const FZ3b = 1 / (2 * PI * 9000 * C3);
const PHM3b = deg(Math.asin(0.5 / 1.5));
let phScan = 0;
for (let i = 0; i <= 4000; i++) {
  const f = 10 ** (i / 1000);
  phScan = Math.max(phScan, -deg(carg(lagH(f, 9000, 9000))));
}
const H2P = 1000 / (Math.hypot(10, 10) * Math.hypot(100, 10));
const H2Pcx = cabs(cdiv(cx(1000), cmul(cx(10, 10), cx(100, 10))));
// yorum: ölçüm tablosu (fp = 200 Hz, fz = 1 kHz)
const FPY = 200;
const FZY = 1000;
const measF = [20, 200, 2000, 20000];
const measG = measF.map((f) => 20 * Math.log10(lagMag(f, FPY, FZY)));
const HF_DB = 20 * Math.log10(FPY / FZY);
// tasarım: α = 0,25, f_p = 100 Hz, C = 100 nF
const CDs = 100e-9;
const RSUM = 1 / (2 * PI * 100 * CDs);
const R2s = 3900;
const R1s = 12000;
const FPs = 1 / (2 * PI * (R1s + R2s) * CDs);
const FZs = 1 / (2 * PI * R2s * CDs);
const ALs = R2s / (R1s + R2s);
const PHs = deg(Math.asin((1 - ALs) / (1 + ALs)));
const FMs = Math.sqrt(FPs * FZs);
const PHsCx = -deg(carg(lagH(FMs, R1s, R2s, CDs)));

const bodePlot = plot({
  series: [
    { pts: Array.from({ length: 161 }, (_, i) => [(i / 160) * 4, 20 * Math.log10(lagMag(10 ** ((i / 160) * 4)))]), label: 'gerçek' },
    { pts: Array.from({ length: 161 }, (_, i) => { const lf = (i / 160) * 4; return [lf, lf < Math.log10(FP3) ? 0 : lf < Math.log10(FZ3) ? -20 * (lf - Math.log10(FP3)) : -20]; }), label: 'asimptot', dash: true },
  ],
  x0: 0,
  x1: 4,
  y0: -25,
  y1: 3,
  xlabel: 'log₁₀ f (Hz)',
  ylabel: 'kazanç (dB)',
  vlines: [{ x: Math.log10(FP3), label: 'f_p' }, { x: Math.log10(FZ3), label: 'f_z' }],
  ticksY: [-20, -15, -10, -5, 0],
});

const bode = {
  id: 'l23-bode',
  intro: [
    { h: 'Transfer fonksiyonu' },
    { p: 'DZD bir devrede her eleman s bölgesinde bir empedanstır (R, sL, 1/(sC)). Çıkışın girişe oranı **transfer fonksiyonu** H(s) = Y(s)/X(s)’tir ve iki polinomun oranıdır. Payın kökleri **sıfır**, paydanın kökleri **kutup**tur. Sinüs kararlı halde s = jω konur: |H(jω)| genlik oranını, ∠H(jω) faz farkını verir.' },
    { formula: 'Gecikme (lag) ağı:  H(s) = (R2 + 1/sC) / (R1 + R2 + 1/sC) = (1 + s/ω_z) / (1 + s/ω_p)\nω_p = 1 / ((R1 + R2)·C)      ω_z = 1 / (R2·C)      f = ω / 2π', where: 'Derste R1 = 9 kΩ, R2 = 1 kΩ, C = 1 µF → f_p ≈ 15,9 Hz, f_z ≈ 159 Hz. Yüksek frekans kazancı α = R2/(R1 + R2) = 0,1 (−20 dB).' },
    { h: 'Bode çizimi' },
    { list: [
      'Genlik dB olarak (20·log₁₀|H|), frekans logaritmik eksende çizilir; çarpanlar dB’de toplandığı için her kutup ve sıfırın etkisi ayrı ayrı eklenir.',
      '**Kutup** (1 + s/ω_p): köşeye kadar düz, köşede −3 dB ve −45°, sonra **−20 dB/dekad**; faz −90°’ye gider.',
      '**Sıfır** (1 + s/ω_z): köşede +3 dB ve +45°, sonra **+20 dB/dekad**; kutbun eğimini geri alır.',
      'Asimptot hatası köşede 3 dB’dir, köşeden bir dekad uzakta ≈ 0,04 dB’ye iner.',
      '**Kararlılık:** bütün kutuplar sol yarı düzlemde (gerçel kısmı negatif) olmalı; sağ yarı düzlemdeki kutup e^(+at) ile büyüyen terim üretir.',
    ] },
    { fig: bodePlot, caption: 'Gecikme ağının Bode genlik eğrisi: f_p’de iniş başlar, f_z’de sıfır eğimi geri alır; toplam düşüş 20·log(1/α) = 20 dB.' },
    { formula: 'En büyük faz gecikmesi:  f_m = √(f_p · f_z),   sin φ_max = (1 − α) / (1 + α),   |H(jω_m)| = √α', where: 'Logaritmik eksende iki köşenin tam ortası. Derste φ_max ≈ 54,9°, |H| ≈ 0,316 (−10 dB).' },
    { box: 'mistake', text: 'Kutup frekansını rad/s ile Hz arasında karıştırmak: ω_p = 1/RC (rad/s), f_p = 1/(2πRC) (Hz). Bir diğer hata: −3 dB noktasını “kazanç yarıya iner” diye okumak; −3 dB gerilimde 1/√2 ≈ 0,707, güçte 1/2 demektir.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Bir transfer fonksiyonunun **kutup** ve **sıfır**ları nedir? Bode genlik çiziminde bir kutup ve bir sıfır eğriyi nasıl değiştirir? Açıkla.',
      solution: [
        'H(s) = N(s)/D(s): N(s) = 0 yapan s değerleri sıfır, D(s) = 0 yapanlar kutuptur.',
        'Gerçel bir kutup (köşe ω_p): ω ≪ ω_p’de etkisi yoktur, ω_p’de −3 dB ve −45° getirir, sonra genliği −20 dB/dekad düşürür, faz −90°’ye yaklaşır.',
        'Gerçel bir sıfır (köşe ω_z) bunun tersini yapar: +20 dB/dekad ve +90°’ye kadar faz ilerlemesi.',
        'Logaritmik ölçek sayesinde çarpanlar toplanır: her köşede eğim ±20 dB/dekad değişir; asimptotlar düz çizgilerle hızlı bir çizim verir.',
      ],
      answer: 'Kutup: köşeden sonra −20 dB/dekad, −90°’ye; sıfır: +20 dB/dekad, +90°’ye.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki gecikme ağında R1 = 9 kΩ, R2 = 1 kΩ, C = 1 µF. Kutup ve sıfır frekanslarını (Hz) ve yüksek frekans kazancını (dB) bul.',
      given: ['R1 = 9 kΩ, R2 = 1 kΩ, C = 1 µF'],
      solution: [
        `f_p = 1/(2π·10 kΩ·1 µF) = ${fmt(FP3, 2)} Hz.`,
        `f_z = 1/(2π·1 kΩ·1 µF) = ${fmt(FZ3, 1)} Hz (kutbun tam 10 katı).`,
        'f ≫ f_z’de kondansatör kısa devre gibi: H = R2/(R1 + R2) = 0,1 → 20·log 0,1 = −20 dB.',
      ],
      answer: `f_p ≈ ${fmt(FP3, 2)} Hz, f_z ≈ ${fmt(FZ3, 1)} Hz, yüksek frekans kazancı −20 dB`,
      verify: [
        [FP3, 15.9155, 0.001],
        [FZ3, 159.155, 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'H(s) = 10 / (1 + s/100). ω = 1000 rad/s’de kazancı önce asimptotla, sonra tam olarak dB cinsinden bul.',
      given: ['K = 10 (20 dB), ω_p = 100 rad/s'],
      solution: [
        'Asimptot: DC’de 20 dB; kutuptan bir dekad sonra 20 dB düşer → 0 dB.',
        `Tam: |H| = 10/√(1 + 10²) = ${fmt(HQ3, 4)} → ${fmt(20 * Math.log10(HQ3), 3)} dB.`,
        'Yorum: bir dekad uzakta asimptot hatası yalnız ≈ 0,04 dB.',
      ],
      answer: `≈ 0 dB (tam ${fmt(20 * Math.log10(HQ3), 2)} dB)`,
      verify: [[HQ3, HQ3cx, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Gecikme ağında 1 kHz’deki kazancı oran ve dB olarak bul. Sıfır olmasaydı (R2 = 0, R1 = 10 kΩ) kazanç ne olurdu?',
      given: ['f_p ≈ 15,9 Hz, f_z ≈ 159 Hz', 'f = 1 kHz'],
      solution: [
        `|H| = √(1 + (f/f_z)²)/√(1 + (f/f_p)²) = ${fmt(Math.hypot(1, 1000 / FZ3), 3)}/${fmt(Math.hypot(1, 1000 / FP3), 2)} = ${fmt(G1K, 4)}.`,
        `dB: 20·log ${fmt(G1K, 4)} = ${fmt(20 * Math.log10(G1K), 2)} dB (asimptot −20 dB).`,
        `Sıfır yoksa |H| = 1/√(1 + (1000/15,9)²) = ${fmt(1 / Math.hypot(1, 1000 / FP3), 4)} (${fmt(20 * Math.log10(1 / Math.hypot(1, 1000 / FP3)), 1)} dB) ve frekansla düşmeye devam ederdi.`,
        'Yorum: sıfır, yüksek frekanslarda kazancı sabit bir tabana (α) oturtur.',
      ],
      answer: `|H(1 kHz)| ≈ ${fmt(G1K, 3)} (${fmt(20 * Math.log10(G1K), 1)} dB); sıfırsız ≈ 0,016`,
      verify: [[G1K, cabs(lagH(1000)), 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Gecikme ağının kutup frekansında (f = f_p ≈ 15,9 Hz) kazancı ve fazı hesapla. Sıfırın bu noktadaki etkisi ne kadar?',
      solution: [
        `|H(f_p)| = √(1 + 0,1²)/√2 = ${fmt(GP, 4)} (yalnız kutup olsaydı 0,7071).`,
        `Faz = arctan(0,1) − 45° = ${fmt(PHP, 2)}°.`,
        'Sıfırın etkisi: kazançta +%0,5, fazda +5,7°: bir dekad uzaktaki köşe az etkiler.',
      ],
      answer: `|H| ≈ ${fmt(GP, 3)} (≈ −3 dB), faz ≈ ${fmt(PHP, 1)}°`,
      verify: [
        [GP, cabs(lagH(FP3)), 0.001],
        [PHP, deg(carg(lagH(FP3))), 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Gecikme ağında en büyük faz gecikmesinin olduğu frekansı, bu gecikmenin değerini ve o frekanstaki kazancı bul.',
      given: ['α = R2/(R1 + R2) = 0,1'],
      solution: [
        `f_m = √(f_p·f_z) = √(${fmt(FP3, 2)} × ${fmt(FZ3, 1)}) = ${fmt(FM3, 2)} Hz.`,
        `sin φ_max = (1 − α)/(1 + α) = 0,9/1,1 → φ_max = ${fmt(PHM3, 2)}°.`,
        `|H(f_m)| = √α = ${fmt(Math.sqrt(ALPHA3), 3)} (${fmt(10 * Math.log10(ALPHA3), 0)} dB): iki düz bölgenin tam ortası.`,
      ],
      answer: `f_m ≈ ${fmt(FM3, 1)} Hz, φ_max ≈ ${fmt(PHM3, 1)}° gecikme, |H| ≈ 0,316`,
      verify: [
        [PHM3, -deg(carg(lagH(FM3))), 0.001],
        [Math.sqrt(ALPHA3), cabs(lagH(FM3)), 0.001],
      ],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Gecikme ağında R2, R1 = 9 kΩ’a eşit yapılıyor (C = 1 µF). Yeni kutup ve sıfır frekanslarını, yüksek frekans kazancını ve en büyük faz gecikmesini bul. Değişikliği yorumla.',
      given: ['R1 = R2 = 9 kΩ, C = 1 µF'],
      solution: [
        `f_p = 1/(2π·18 kΩ·1 µF) = ${fmt(FP3b, 2)} Hz; f_z = 1/(2π·9 kΩ·1 µF) = ${fmt(FZ3b, 2)} Hz.`,
        'α = 9/18 = 0,5 → yüksek frekans kazancı −6 dB.',
        `sin φ_max = 0,5/1,5 → φ_max = ${fmt(PHM3b, 2)}°.`,
        'Yorum: köşeler arası oran 10’dan 2’ye indi; eğim bölgesi daraldı, toplam düşüş 20 dB’den 6 dB’ye, en büyük faz gecikmesi 54,9°’den 19,5°’ye geriledi.',
      ],
      answer: `f_p ≈ ${fmt(FP3b, 2)} Hz, f_z ≈ ${fmt(FZ3b, 1)} Hz, −6 dB, φ_max ≈ ${fmt(PHM3b, 1)}°`,
      verify: [[PHM3b, phScan, 0.002]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Gecikme ağı için H(s) = (1 + s/ω_z)/(1 + s/ω_p) olduğunu türet. Faz gecikmesinin en büyük olduğu açısal frekansın ω_m = √(ω_p·ω_z) olduğunu **göster**.',
      hint: 'φ(ω) = arctan(ω/ω_z) − arctan(ω/ω_p); türevini sıfırla.',
      solution: [
        'Gerilim bölücü: H = (R2 + 1/sC)/(R1 + R2 + 1/sC). Pay ve paydayı sC ile çarp: H = (1 + sR2C)/(1 + s(R1 + R2)C) → ω_z = 1/(R2C), ω_p = 1/((R1 + R2)C).',
        'φ(ω) = arctan(ω/ω_z) − arctan(ω/ω_p). dφ/dω = (1/ω_z)/(1 + ω²/ω_z²) − (1/ω_p)/(1 + ω²/ω_p²).',
        'Sıfıra eşitle: ω_z + ω²/ω_z = ω_p + ω²/ω_p → ω²(1/ω_z − 1/ω_p) = ω_p − ω_z = ω_pω_z(1/ω_z − 1/ω_p).',
        'ω_p ≠ ω_z olduğu için ω² = ω_p·ω_z → ω_m = √(ω_pω_z): logaritmik eksende iki köşenin ortası.',
        'Beklenen: bölücü cebiri, faz ifadesi, türev ve sadeleştirme.',
      ],
      answer: 'H = (1 + sR2C)/(1 + s(R1 + R2)C); dφ/dω = 0 → ω_m = √(ω_pω_z)',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Tek bir kutup H = 1/(1 + jω/ω_p) için gerçek genlik eğrisinin asimptottan sapmasını köşede, köşenin yarısında ve iki katında, bir dekad uzakta hesapla; köşedeki fazın −45° olduğunu göster.',
      solution: [
        '|H|_dB = −10·log(1 + (ω/ω_p)²). Asimptot: ω < ω_p’de 0, ω > ω_p’de −20·log(ω/ω_p).',
        `Köşe (ω = ω_p): −10·log 2 = ${fmt(-10 * Math.log10(2), 2)} dB; asimptot 0 → sapma 3,01 dB.`,
        `ω = ω_p/2: −10·log 1,25 = ${fmt(-10 * Math.log10(1.25), 2)} dB (sapma ≈ 1 dB). ω = 2ω_p: −10·log 5 = ${fmt(-10 * Math.log10(5), 2)} dB, asimptot −6,02 → sapma ≈ 0,97 dB.`,
        `Bir dekad: −10·log 101 + 20 = ${fmt(20 - 10 * Math.log10(101), 3)} dB, yani 0,04 dB.`,
        'Faz: ∠H = −arctan(ω/ω_p); ω = ω_p’de −arctan 1 = −45°.',
      ],
      answer: 'Sapma: köşede 3 dB, oktavda ≈ 1 dB, dekadda ≈ 0,04 dB; köşe fazı −45°.',
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 'Kutupları s = −2 ve s = +1 olan bir sistemin dürtü cevabında hangi terimler bulunur? Sistem kararlı mıdır? Kutupların s düzlemindeki yerinin cevapla ilişkisini açıkla.',
      solution: [
        'Kısmi kesirlere ayrılınca h(t) = A·e^(−2t) + B·e^(+t) (t ≥ 0) biçimindedir.',
        'e^(−2t) söner; e^(+t) sınırsız büyür → sistem **kararsızdır**.',
        'Genel kural: s = σ ± jω kutbu e^(σt)·cos(ωt) terimi verir. σ < 0 (sol yarı düzlem) söner, σ > 0 büyür, σ = 0 (sanal eksen) sönmeden salınır (kritik kararlı). Sanal kısım salınım frekansını belirler.',
      ],
      answer: 'h = A·e^(−2t) + B·e^(t): sağ yarı düzlem kutbu yüzünden kararsız.',
    },
    {
      kind: 'yorum',
      diff: 3,
      q: `Bilinmeyen bir pasif ağın kazancı ölçülüyor: ${measF.map((f, i) => `${f} Hz’de ${fmt(measG[i], 1)} dB`).join('; ')}. 200 Hz’de −3 dB civarı, sonra −20 dB/dekad iniş ve yüksek frekansta düz bir taban görülüyor. Ağın yapısını tanı, köşe frekanslarını ve α oranını kestir.`,
      solution: [
        'Düşük frekansta 0 dB, sonra −20 dB/dekad iniş: bir kutup. Yüksek frekansta düzleşme: bir sıfır. Yapı gecikme (lag) ağıdır.',
        `Kutup: ≈ −3 dB noktası → f_p ≈ 200 Hz. Yüksek frekans tabanı ≈ ${fmt(HF_DB, 1)} dB → α = 10^(${fmt(HF_DB, 1)}/20) = ${fmt(FPY / FZY, 2)}.`,
        `Sıfır: f_z = f_p/α = 200/${fmt(FPY / FZY, 2)} = ${FZY} Hz (asimptotlar f_p ile f_z arasında ${fmt(-HF_DB, 1)} dB düşer).`,
        `Ölçümde 200 Hz’deki zayıflama 3 dB’den biraz azdır (${fmt(measG[1], 1)} dB), çünkü sıfır bir dekad bile uzakta değildir (yalnız 5 kat) ve küçük bir artı katkı yapar.`,
        'Örnek tam cevap: “Lag ağı, f_p ≈ 200 Hz, f_z ≈ 1 kHz, α ≈ 0,2 (R2/(R1 + R2)).”',
      ],
      answer: `Gecikme ağı: f_p ≈ 200 Hz, f_z ≈ 1 kHz, α ≈ 0,2 (≈ ${fmt(HF_DB, 0)} dB)`,
      verify: [[20 * Math.log10(lagMag(1e6, FPY, FZY)), HF_DB, 0.002]],
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'C = 100 nF kullanarak kutbu 100 Hz’de olan ve yüksek frekans kazancı yaklaşık −12 dB olan bir gecikme ağı tasarla. E12 serisinden direnç seç, gerçek f_p, f_z ve en büyük faz gecikmesini hesapla.',
      given: ['C = 100 nF', 'f_p = 100 Hz, yüksek frekans kazancı ≈ −12 dB'],
      solution: [
        `−12 dB → α = 10^(−12/20) ≈ ${fmt(10 ** (-12 / 20), 3)} ≈ 0,25.`,
        `R1 + R2 = 1/(2π·100·100 nF) = ${fmt(RSUM / 1000, 2)} kΩ; R2 = α·(R1 + R2) ≈ ${fmt((RSUM * 0.25) / 1000, 2)} kΩ.`,
        `E12: R2 = 3,9 kΩ, R1 = 12 kΩ → f_p = ${fmt(FPs, 1)} Hz, f_z = ${fmt(FZs, 0)} Hz, α = ${fmt(ALs, 3)} (${fmt(20 * Math.log10(ALs), 1)} dB).`,
        `φ_max = arcsin((1 − α)/(1 + α)) = ${fmt(PHs, 1)}°, f_m = ${fmt(FMs, 0)} Hz’de.`,
        'Gerekçe: E12 değerleri hedefi %1 içinde tutturdu. Ağı süren kaynağın iç direnci R1’e eklenir; yükü (sonraki katın giriş direnci) R2–C koluna paralel bağlanacağı için ≫ 16 kΩ olmalı (örn. tampon op-amp).',
      ],
      answer: `R1 = 12 kΩ, R2 = 3,9 kΩ, C = 100 nF: f_p ≈ ${fmt(FPs, 0)} Hz, f_z ≈ ${fmt(FZs, 0)} Hz, φ_max ≈ ${fmt(PHs, 0)}°`,
      verify: [[PHs, PHsCx, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'H(s) = 1000 / ((s + 10)(s + 100)). DC kazancını ve ω = 10 rad/s’deki tam kazancı dB olarak hesapla; asimptotik değerle karşılaştır.',
      solution: [
        'DC: H(0) = 1000/(10 × 100) = 1 → 0 dB. Biçim: H = 1/((1 + s/10)(1 + s/100)).',
        `ω = 10: |H| = 1000/(|10 + j10|·|100 + j10|) = 1000/(${fmt(Math.hypot(10, 10), 3)} × ${fmt(Math.hypot(100, 10), 2)}) = ${fmt(H2P, 4)}.`,
        `dB: ${fmt(20 * Math.log10(H2P), 2)} dB. Asimptot burada 0 dB’dir: −3 dB birinci kutbun köşesinden, −0,04 dB ikinci kutuptan gelir.`,
      ],
      answer: `DC 0 dB; ω = 10 rad/s’de ≈ ${fmt(20 * Math.log10(H2P), 2)} dB`,
      verify: [[H2P, H2Pcx, 0.001]],
    },
  ],
};

// ================================================================ 23.4 İkinci derece sistem
const L4 = 1;
const C4 = 10e-6;
const RT4 = 100 + 50 + 10;
const W04 = 1 / Math.sqrt(L4 * C4);
const F04 = W04 / (2 * PI);
const Z4 = (RT4 / 2) * Math.sqrt(C4 / L4);
const Q4 = 1 / (2 * Z4);
// kutuplardan ζ: L·C·s² + R·C·s + 1 = 0
const pRe = -RT4 / (2 * L4);
const pIm = Math.sqrt(1 / (L4 * C4) - pRe * pRe);
const Z4p = -pRe / Math.hypot(pRe, pIm);
const H4 = (w, R = RT4, L = L4, C = C4) => cdiv(cx(1), cx(1 - w * w * L * C, w * R * C));
const VPP4 = 5 * Q4;
const VPP4cx = 5 * cabs(H4(W04));
const MP4 = Math.exp((-PI * Z4) / Math.sqrt(1 - Z4 * Z4));
const WD4 = W04 * Math.sqrt(1 - Z4 * Z4);
const TP4 = PI / WD4;
/** RLC adım cevabı (RK4), en büyük değer ve anı */
function rlcStep(R, L, C, V, tEnd, dt = 2e-6) {
  let v = 0;
  let i = 0;
  let best = 0;
  let tb = 0;
  const f = (v_, i_) => [i_ / C, (V - R * i_ - v_) / L];
  for (let t = 0; t < tEnd; t += dt) {
    const k1 = f(v, i);
    const k2 = f(v + (dt / 2) * k1[0], i + (dt / 2) * k1[1]);
    const k3 = f(v + (dt / 2) * k2[0], i + (dt / 2) * k2[1]);
    const k4 = f(v + dt * k3[0], i + dt * k3[1]);
    v += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
    i += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    if (v > best) {
      best = v;
      tb = t + dt;
    }
  }
  return { peak: best, tp: tb };
}
const SIM4 = rlcStep(RT4, L4, C4, 5, 0.05);
const WR4 = W04 * Math.sqrt(1 - 2 * Z4 * Z4);
const MR4 = 1 / (2 * Z4 * Math.sqrt(1 - Z4 * Z4));
let mrScan = 0;
let wrScan = 0;
for (let i = 1; i <= 20000; i++) {
  const w = (i / 20000) * 2 * W04;
  const m = cabs(H4(w));
  if (m > mrScan) {
    mrScan = m;
    wrScan = w;
  }
}
const DEC = Math.log(2.0 / 0.4);
const ZDEC = DEC / Math.sqrt(4 * PI * PI + DEC * DEC);
const RBW = 2 * Math.SQRT1_2 * Math.sqrt(L4 / C4) - 60;
const ZBW = ((RBW + 60) / 2) * Math.sqrt(C4 / L4);
const MPBW = Math.exp((-PI * ZBW) / Math.sqrt(1 - ZBW * ZBW));
const TS4 = 4 / (Z4 * W04);
const TS4b = (4 * 2 * L4) / RT4;
const MP08 = Math.exp((-PI * 0.8) / Math.sqrt(1 - 0.64));
// tasarım: f0 = 1 kHz, ζ = 0,707, C = 100 nF
const CDz = 100e-9;
const W0z = 2 * PI * 1000;
const LDz = 1 / (W0z * W0z * CDz);
const RTz = 2 * Math.SQRT1_2 * Math.sqrt(LDz / CDz);
const RTzSel = 2200 + 50;
const ZDz = (RTzSel / 2) * Math.sqrt(CDz / LDz);
const MPz = Math.exp((-PI * ZDz) / Math.sqrt(1 - ZDz * ZDz));
const HZz = cabs(H4(W0z, RTzSel, LDz, CDz));

const stepPlot = plot({
  series: [0.1, 0.253, 0.707, 1].map((z) => ({
    pts: Array.from({ length: 161 }, (_, i) => {
      const t = (i / 160) * 12;
      if (z >= 1) return [t, 1 - (1 + t) * Math.exp(-t)];
      const wd = Math.sqrt(1 - z * z);
      return [t, 1 - Math.exp(-z * t) * (Math.cos(wd * t) + (z / wd) * Math.sin(wd * t))];
    }),
    label: `ζ = ${fmt(z, z === 0.253 || z === 0.707 ? 3 : 1)}`,
  })),
  x0: 0,
  x1: 12,
  y0: 0,
  y1: 1.8,
  xlabel: 'ω₀·t',
  ylabel: 'y / son değer',
  hlines: [{ y: 1 }],
});

const ikinci = {
  id: 'l23-ikinci',
  intro: [
    { h: 'Standart biçim' },
    { p: 'İki enerji deposu (L ve C, ya da kütle ve yay) içeren sistemler ikinci derecedir. Çıkışı kondansatör gerilimi olan seri RLC devresi en temiz örnektir. Her ikinci derece alçak geçiren sistem iki sayıyla tanımlanır: **doğal frekans** ω₀ (sönümsüz salınım frekansı) ve **sönüm oranı** ζ (salınımın ne kadar çabuk söndüğü).' },
    { formula: 'H(s) = ω₀² / (s² + 2ζω₀·s + ω₀²)        Seri RLC:  ω₀ = 1/√(LC),   ζ = (R_T/2)·√(C/L),   Q = 1/(2ζ)\nKutuplar:  s = −ζω₀ ± jω_d,    ω_d = ω₀·√(1 − ζ²)', where: 'R_T: halkadaki toplam direnç (jeneratörün 50 Ω’u ve bobinin sargı direnci dahil). ζ < 1 az sönümlü (salınımlı), ζ = 1 kritik, ζ > 1 aşırı sönümlü.' },
    { h: 'Frekans ve zaman bölgesi' },
    { formula: 'Frekans:  |H(jω₀)| = Q = 1/(2ζ);   ζ &lt; 0,707 ise tepe  ω_r = ω₀√(1 − 2ζ²),  M_r = 1/(2ζ√(1 − ζ²))\nZaman (adım):  M_p = e^(−πζ/√(1 − ζ²)),   t_p = π/ω_d,   t_s(%2) ≈ 4/(ζω₀)', where: 'M_p: aşım (son değere göre oran). Aynı kutuplar hem frekans cevabındaki tepeyi hem adım cevabındaki aşımı belirler.' },
    { fig: stepPlot, caption: 'Normalize adım cevabı: ζ küçüldükçe aşım ve salınım büyür; ζ = 0,253 dersteki devredir (%44 aşım).' },
    { table: { head: ['ζ', 'Aşım M_p', 'Frekans tepesi', 'Not'], rows: [['0,1', '%72,9', 'var (M_r ≈ 5,0)', 'çok salınımlı'], ['0,253', '%44,0', 'var (M_r ≈ 2,04)', 'dersteki devre'], ['0,707', '%4,3', 'yok; ω₀ = −3 dB noktası', 'Butterworth'], ['1', '0', 'yok', 'kritik sönüm']] } },
    { box: 'mistake', text: 'Frekans cevabında tepe ile adım cevabındaki aşımı aynı koşula bağlamak: aşım ζ < 1 için her zaman vardır, frekans tepesi ise yalnızca ζ < 0,707 için. Ayrıca ζ’yı hesaplarken jeneratör iç direncini ve bobin sargı direncini unutmak: derste R_T = 100 + 50 + 10 = 160 Ω’dur.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'İkinci derece bir sistemde doğal frekans ω₀ ve sönüm oranı ζ neyi anlatır? ζ’ya göre üç sönüm durumunu (az, kritik, aşırı) adım cevabı üzerinden karşılaştır.',
      solution: [
        'ω₀: sistemin sönümsüz olsaydı salınacağı açısal frekans (hız ölçeği). ζ: enerji kaybının, depolanan enerjiye göre büyüklüğü (salınımın sönme hızı).',
        'ζ < 1 (az sönümlü): kutuplar karmaşık eşlenik; adım cevabı son değeri aşar ve sönen bir salınımla oturur.',
        'ζ = 1 (kritik): iki eşit gerçel kutup; aşımsız en hızlı oturma.',
        'ζ > 1 (aşırı sönümlü): iki ayrı gerçel kutup; aşım yok ama yavaş, birinci derece sisteme benzer.',
      ],
      answer: 'ω₀ hız ölçeği, ζ sönüm; ζ < 1 salınımlı aşım, ζ = 1 en hızlı aşımsız, ζ > 1 yavaş aşımsız.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki seri RLC: R = 100 Ω, L = 1 H (sargı 10 Ω), C = 10 µF, jeneratör iç direnci 50 Ω. ω₀, f₀ ve ζ’yı bul; sistemin kutuplarını yaz.',
      given: ['R_T = 160 Ω, L = 1 H, C = 10 µF'],
      solution: [
        `ω₀ = 1/√(LC) = 1/√(10⁻⁵) = ${fmt(W04, 1)} rad/s → f₀ = ${fmt(F04, 2)} Hz.`,
        `ζ = (R_T/2)·√(C/L) = 80 × ${fmt(Math.sqrt(C4 / L4), 5)} = ${fmt(Z4, 4)}: az sönümlü.`,
        `Kutuplar: −ζω₀ ± jω₀√(1 − ζ²) = ${fmt(pRe, 0)} ± j${fmt(pIm, 1)} rad/s.`,
      ],
      answer: `ω₀ ≈ ${fmt(W04, 1)} rad/s (${fmt(F04, 1)} Hz), ζ ≈ ${fmt(Z4, 3)}, s ≈ ${fmt(pRe, 0)} ± j${fmt(pIm, 0)}`,
      verify: [[Z4, Z4p, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Aynı devreye doğal frekansta 5 V tepe-tepe sinüs uygulanıyor. Kondansatör geriliminin tepe-tepe değeri ne olur? Q’yu bul ve sonucu yorumla.',
      given: ['ζ ≈ 0,253', 'Giriş 5 V tepe-tepe, f = f₀'],
      solution: [
        `|H(jω₀)| = Q = 1/(2ζ) = ${fmt(Q4, 3)}.`,
        `v_C(tepe-tepe) = 5 × ${fmt(Q4, 3)} = ${fmt(VPP4, 2)} V.`,
        'Yorum: pasif devre “kazanç” verir; enerji L ile C arasında gidip gelirken birikir ve kondansatör gerilimi kaynağı aşar. Bu bir güç kazancı değildir.',
      ],
      answer: `Q ≈ ${fmt(Q4, 2)}; v_C ≈ ${fmt(VPP4, 2)} V tepe-tepe`,
      verify: [[VPP4, VPP4cx, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Aynı devreye 0–5 V adım uygulanıyor. Aşımı (%), ilk tepenin değerini ve tepe zamanını bul.',
      given: ['ζ ≈ 0,253, ω₀ ≈ 316,2 rad/s', 'Adım 5 V'],
      solution: [
        `M_p = e^(−πζ/√(1 − ζ²)) = ${fmt(MP4, 4)} → %${fmt(MP4 * 100, 1)}.`,
        `İlk tepe = 5 × (1 + ${fmt(MP4, 3)}) = ${fmt(5 * (1 + MP4), 2)} V.`,
        `ω_d = ω₀√(1 − ζ²) = ${fmt(WD4, 1)} rad/s → t_p = π/ω_d = ${fmt(TP4 * 1000, 2)} ms.`,
        'Yorum: tek bir sayı (ζ) hem frekans cevabındaki Q ≈ 2’yi hem bu %44 aşımı verir.',
      ],
      answer: `M_p ≈ %${fmt(MP4 * 100, 1)}, ilk tepe ≈ ${fmt(5 * (1 + MP4), 2)} V, t_p ≈ ${fmt(TP4 * 1000, 1)} ms`,
      verify: [
        [5 * (1 + MP4), SIM4.peak, 0.002],
        [TP4, SIM4.tp, 0.01],
      ],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Aynı sistemin frekans cevabında tepe hangi açısal frekansta oluşur ve tepe değeri ne kadardır? Bunu |H(jω₀)| ile karşılaştır.',
      solution: [
        'ζ = 0,253 < 0,707 olduğu için tepe vardır.',
        `ω_r = ω₀√(1 − 2ζ²) = ${fmt(WR4, 1)} rad/s (${fmt(WR4 / (2 * PI), 2)} Hz).`,
        `M_r = 1/(2ζ√(1 − ζ²)) = ${fmt(MR4, 4)}; |H(jω₀)| = Q = ${fmt(Q4, 4)}.`,
        'Yorum: tepe ω₀’ın biraz altındadır ve Q’dan biraz büyüktür; ζ küçüldükçe ikisi birbirine yaklaşır.',
      ],
      answer: `ω_r ≈ ${fmt(WR4, 0)} rad/s, M_r ≈ ${fmt(MR4, 3)} (Q ≈ ${fmt(Q4, 3)})`,
      verify: [
        [MR4, mrScan, 0.001],
        [WR4, wrScan, 0.002],
      ],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Bilinmeyen bir ikinci derece sistemin adım cevabında ardışık iki tepenin son değere göre aşımları 2,0 V ve 0,40 V ölçülüyor (aralarında bir tam salınım periyodu var). Sönüm oranı ζ’yı bul.',
      given: ['x₁ = 2,0 V, x₂ = 0,40 V'],
      hint: 'Logaritmik azalma δ = ln(x₁/x₂) = 2πζ/√(1 − ζ²).',
      solution: [
        `δ = ln(2,0/0,40) = ln 5 = ${fmt(DEC, 4)}.`,
        `ζ = δ/√(4π² + δ²) = ${fmt(DEC, 4)}/√(${fmt(4 * PI * PI, 2)} + ${fmt(DEC * DEC, 3)}) = ${fmt(ZDEC, 4)}.`,
        'Kontrol: bu ζ ile e^(−2πζ/√(1 − ζ²)) = 0,2 bulunmalı.',
        'Yorum: ölçümden ζ bulmanın pratik yolu budur; tek bir tepe yerine çok sayıda tepe kullanmak (ln(x₁/x_(k+1))/k) gürültüye karşı daha sağlamdır.',
      ],
      answer: `ζ ≈ ${fmt(ZDEC, 3)}`,
      verify: [[Math.exp((-2 * PI * ZDEC) / Math.sqrt(1 - ZDEC * ZDEC)), 0.2, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Dersteki devrede (L = 1 H, sargı 10 Ω, C = 10 µF, iç direnç 50 Ω) R kaç Ω yapılırsa ζ = 0,707 (Butterworth) olur? Bu durumda aşım ne olur ve ω₀’daki kazanç nedir?',
      solution: [
        `ζ = (R_T/2)√(C/L) = 0,707 → R_T = 2 × 0,707 × √(L/C) = ${fmt(RBW + 60, 1)} Ω.`,
        `R = R_T − 50 − 10 = ${fmt(RBW, 1)} Ω (≈ 390 Ω standart değer).`,
        `Aşım: e^(−π·0,707/0,707) = e^(−π) = %${fmt(MPBW * 100, 2)}.`,
        '|H(jω₀)| = 1/(2ζ) = 0,707: ω₀ aynı zamanda −3 dB kesim frekansıdır, frekans cevabında tepe yoktur.',
      ],
      answer: `R ≈ ${fmt(RBW, 0)} Ω; aşım ≈ %${fmt(MPBW * 100, 1)}; |H(jω₀)| = 0,707`,
      verify: [[ZBW, Math.SQRT1_2, 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'Çıkışı kondansatör gerilimi olan seri RLC devresinin transfer fonksiyonunu türet ve standart biçimle karşılaştırarak ω₀ = 1/√(LC), ζ = (R/2)√(C/L) olduğunu **göster**.',
      solution: [
        'Gerilim bölücü: H(s) = (1/sC)/(R + sL + 1/sC).',
        'Pay ve paydayı sC ile çarp: H = 1/(LCs² + RCs + 1).',
        'LC’ye böl: H = (1/LC)/(s² + (R/L)s + 1/LC).',
        'Standart biçim ω₀²/(s² + 2ζω₀s + ω₀²) ile karşılaştır: ω₀² = 1/LC → ω₀ = 1/√(LC); 2ζω₀ = R/L → ζ = R/(2Lω₀) = (R/2)√(C/L).',
        'Beklenen: bölücü, cebir, katsayı eşleştirme; R’nin toplam halka direnci olduğunun belirtilmesi.',
      ],
      answer: 'H = (1/LC)/(s² + (R/L)s + 1/LC) → ω₀ = 1/√(LC), ζ = (R/2)√(C/L)',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'Az sönümlü ikinci derece sistemin birim adım cevabından başlayarak tepe zamanının t_p = π/ω_d ve aşımın M_p = e^(−πζ/√(1 − ζ²)) olduğunu türet.',
      hint: 'Adım cevabının türevi dürtü cevabıdır.',
      solution: [
        'Birim adım cevabı: y(t) = 1 − e^(−ζω₀t)[cos(ω_d t) + (ζ/√(1 − ζ²))·sin(ω_d t)].',
        'dy/dt = h(t) = (ω₀/√(1 − ζ²))·e^(−ζω₀t)·sin(ω_d t) (türev alınıp cos terimleri sadeleşince).',
        'Tepeler dy/dt = 0’da: sin(ω_d t) = 0 → t = kπ/ω_d; ilk tepe k = 1: t_p = π/ω_d.',
        'y(t_p) = 1 − e^(−ζω₀π/ω_d)·cos π = 1 + e^(−πζ/√(1 − ζ²)) → M_p = e^(−πζ/√(1 − ζ²)).',
        'Beklenen: adım cevabı ifadesi, türevin sinüse indirgenmesi, ilk sıfırın seçilmesi, sonucun yalnız ζ’ya bağlı olduğunun vurgulanması.',
      ],
      answer: 't_p = π/ω_d, M_p = e^(−πζ/√(1 − ζ²))',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'ζ = 0,8 olan bir sistemin adım cevabında küçük bir aşım ölçülüyor, ama frekans taramasında hiçbir tepe görülmüyor. Bu bir çelişki mi? Hesapla destekleyerek açıkla.',
      solution: [
        `Aşım ζ < 1 olduğu sürece vardır: M_p = e^(−π·0,8/0,6) = %${fmt(MP08 * 100, 2)} (küçük ama sıfır değil).`,
        'Frekans tepesi için ω_r = ω₀√(1 − 2ζ²) gerçel olmalı: 1 − 2·0,64 = −0,28 < 0 → tepe yoktur; |H| ω arttıkça tekdüze azalır.',
        'Çelişki yoktur: iki ölçüt farklı koşullara bağlıdır (ζ < 1 ve ζ < 0,707). 0,707 < ζ < 1 aralığında aşım vardır ama frekans tepesi yoktur.',
        'Beklenen: iki koşulun ayrı ayrı yazılması ve sayısal örnek.',
      ],
      answer: `Çelişki yok: ζ = 0,8’de aşım ≈ %${fmt(MP08 * 100, 1)}, tepe yok (tepe için ζ < 0,707 gerekir).`,
    },
    {
      kind: 'kavram',
      diff: 2,
      q: 's düzleminde az sönümlü bir kutup çifti ile ζ arasındaki geometrik ilişki nedir? Kutuplar ω₀ sabit kalarak sanal eksene yaklaşırsa adım ve frekans cevabı nasıl değişir?',
      solution: [
        'Kutuplar orijinden ω₀ uzaklıktadır (|s| = ω₀). Negatif gerçel eksenle yaptıkları açı θ için cos θ = ζ.',
        'Sanal eksene yaklaşmak θ → 90°, ζ → 0 demektir: gerçel kısım −ζω₀ küçülür, zarf e^(−ζω₀t) yavaş söner.',
        'Adım cevabı: aşım büyür, oturma süresi (≈ 4/(ζω₀)) uzar. Frekans cevabı: Q = 1/(2ζ) büyür, tepe sivrileşir ve ω₀’a yaklaşır.',
        'Sanal eksenin üstünde (ζ = 0) sönümsüz salınım, sağında kararsızlık vardır.',
      ],
      answer: 'cos θ = ζ; sanal eksene yaklaşınca ζ ↓: aşım, salınım süresi ve rezonans tepesi büyür.',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: 'f₀ = 1 kHz, ζ ≈ 0,707 olan pasif RLC alçak geçiren süzgeç tasarla. C = 100 nF kullan; jeneratör iç direnci 50 Ω, bobinin sargı direncini ihmal et. L ve R’yi bul, standart değer seç, sonucun ζ, aşım ve f₀’daki kazancını hesapla.',
      given: ['f₀ = 1 kHz, ζ = 0,707', 'C = 100 nF, R_iç = 50 Ω'],
      solution: [
        `L = 1/(ω₀²C) = 1/((2π·1000)² × 10⁻⁷) = ${fmt(LDz * 1000, 1)} mH.`,
        `R_T = 2ζ√(L/C) = √2 × ${fmt(Math.sqrt(LDz / CDz), 0)} = ${fmt(RTz, 0)} Ω → R = R_T − 50 ≈ ${fmt(RTz - 50, 0)} Ω; standart 2,2 kΩ.`,
        `Kontrol: R_T = 2250 Ω → ζ = ${fmt(ZDz, 4)}, aşım %${fmt(MPz * 100, 2)}, |H(jω₀)| = ${fmt(HZz, 3)} (≈ −3 dB).`,
        'Gerekçe: 253 mH büyük bir bobindir; gerçekte sargı direnci (onlarca Ω) R’den düşülmeli. Bu frekansta aktif süzgeç (Sallen–Key) daha küçük ve ucuz olurdu; pasif çözüm eğitsel ve gürültüsüzdür. Çıkış yükü ≫ √(L/C) ≈ 1,6 kΩ olmalı, yoksa ζ değişir.',
      ],
      answer: `L ≈ ${fmt(LDz * 1000, 0)} mH, R = 2,2 kΩ (C = 100 nF): ζ ≈ ${fmt(ZDz, 3)}, aşım ≈ %${fmt(MPz * 100, 1)}`,
      verify: [[RTz, Math.SQRT2 * Math.sqrt(LDz / CDz), 0.001], [HZz, 1 / (2 * ZDz), 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Dersteki devrenin (%2) oturma süresini yaklaşık olarak hesapla. Derste kare dalga 5 Hz’dir; her yarım periyotta salınım oturabilir mi? Yarım periyotta kaç tam salınım görülür?',
      solution: [
        `t_s ≈ 4/(ζω₀) = 4/(${fmt(Z4 * W04, 0)} s⁻¹) = ${fmt(TS4 * 1000, 0)} ms. (ζω₀ = R_T/(2L) = 80 s⁻¹.)`,
        '5 Hz’de yarım periyot 100 ms ≈ 2·t_s: salınım her kenardan önce oturur, her adım cevabı ayrı ayrı görülür.',
        `Sönümlü salınım periyodu 2π/ω_d = ${fmt((2 * PI) / WD4 * 1000, 1)} ms → 100 ms’de ≈ ${fmt(0.1 / ((2 * PI) / WD4), 1)} salınım (ama görünür olanlar ilk birkaç tanesi; zarf her 12,5 ms’de e kat söner).`,
      ],
      answer: `t_s ≈ ${fmt(TS4 * 1000, 0)} ms; yarım periyot (100 ms) yeterli, ≈ ${fmt(0.1 / ((2 * PI) / WD4), 1)} salınım periyodu sığar`,
      verify: [[TS4, TS4b, 0.001]],
    },
  ],
};

// ================================================================ 23.5 Örnekleme
const alias = (f, fs) => Math.abs(f - Math.round(f / fs) * fs);
const alias2 = (f, fs) => {
  const r = f % fs;
  return r > fs / 2 ? fs - r : r;
};
const AL100 = [60, 90, 130].map((f) => alias(f, 100));
const AL1k = [900, 1900, 2450].map((f) => alias(f, 1000));
const SPP = 500 / 90;
const QN = 10;
const SNRQ = 6.02 * QN + 1.76;
const SNRQx = 20 * Math.log10(2 ** QN * Math.sqrt(1.5));
const DELTA = (5 / 2 ** QN) * 1000;
const FCA = 20;
const AT90 = 1 / Math.hypot(1, 90 / FCA);
const AT10 = 1 / Math.hypot(1, 10 / FCA);
const AT90cx = cabs(cdiv(cx(1), cx(1, 90 / FCA)));
// tasarım: 0–1 kHz, 12 bit
const SNR12 = 6.02 * 12 + 1.76;
const RATIO = 10 ** (SNR12 / 80);
const FSMIN = 1000 + 1000 * RATIO;
const ATT_SEL = 80 * Math.log10((10000 - 1000) / 1000);

const alPlot = plot({
  series: [{ pts: Array.from({ length: 301 }, (_, i) => { const f = (i / 300) * 300; return [f, alias(f, 100)]; }), label: 'f_s = 100 Hz' }],
  x0: 0,
  x1: 300,
  y0: 0,
  y1: 60,
  xlabel: 'gerçek frekans f (Hz)',
  ylabel: 'görünen frekans (Hz)',
  hlines: [{ y: 50, label: 'f_s/2' }],
});

const ornekleme = {
  id: 'l23-ornekleme',
  intro: [
    { h: 'Sürekli sinyalden diziye' },
    { p: 'Bir ADC, sürekli sinyali her T_s saniyede bir ölçer: x[n] = x(nT_s). **Örnekleme frekansı** f_s = 1/T_s, bunun yarısı f_s/2 ise **Nyquist frekansıdır**. Örnekler arasında ne olduğu bilinmez; bu yüzden aynı örnek dizisini veren birden çok sinyal olabilir.' },
    { formula: 'Örnekleme teoremi (Nyquist–Shannon):   f_s > 2·f_max\nÖrtüşme:   f_görünen = | f − k·f_s |   (k: f’ye en yakın f_s katı),   0 ≤ f_görünen ≤ f_s/2', where: 'f_max: sinyaldeki en yüksek frekans bileşeni. Koşul sağlanırsa sinyal örneklerinden eksiksiz geri kurulabilir (sinc aradeğerlemesi).' },
    { p: 'Neden? cos(2π(f + k·f_s)·nT_s) = cos(2πf·nT_s + 2πkn) = cos(2πf·nT_s): f ile f + k·f_s örnek anlarında aynı değerleri alır. Benzer şekilde k·f_s − f de f gibi görünür. Bu yüzden f_s/2’nin üstündeki her frekans 0…f_s/2 aralığına “katlanır”.' },
    { fig: alPlot, caption: 'f_s = 100 Hz’de görünen frekans: 50 Hz’e kadar doğru, sonra testere dişi gibi katlanır (60 → 40, 90 → 10, 130 → 30 Hz).' },
    { list: [
      '**Örtüşme sonradan düzeltilemez:** örneklendikten sonra 90 Hz’lik parazit gerçek bir 10 Hz bileşeninden ayırt edilemez.',
      '**Çare 1:** f_s’yi artır (derste T_s = 10 ms → 2 ms, f_s = 500 Hz).',
      '**Çare 2:** ADC’den **önce** analog alçak geçiren (örtüşme önleyici, *anti-aliasing*) süzgeç koy; f_s/2’nin üstünü yeterince bastırmalı.',
      '**Nicemleme:** N bitlik ADC adımı Δ = V_FS/2ᴺ; tam ölçekli sinüs için ideal SNR ≈ 6,02N + 1,76 dB.',
      'Tam f = f_s/2’de periyot başına 2 örnek vardır; örnekler sıfır geçişlerine denk gelirse sinyal hiç görünmez: koşul “>”dır, “≥” değil.',
    ] },
    { box: 'mistake', text: 'Örtüşmeyi yazılımda ortalama alarak (sayısal süzgeçle) gidermeye çalışmak: örneklemeden sonra katlanmış bileşen artık istenen banttadır; sayısal süzgeç onu gerçek sinyalden ayıramaz. Ayrıca “f_s = 2·f_max yeter” demek de yanlıştır; pratikte süzgecin geçiş bandı için 2,5–10 kat pay bırakılır.' },
  ],
  questions: [
    {
      kind: 'kavram',
      diff: 1,
      q: 'Örnekleme teoremini kendi cümlelerinle ifade et. Nyquist frekansı nedir? Teoremdeki koşul neden “f_s ≥ 2f_max” değil de “f_s > 2f_max”dır?',
      solution: [
        'Teorem: bant sınırlı bir sinyal (en yüksek bileşeni f_max), f_s > 2f_max ile örneklenirse örneklerinden eksiksiz geri kurulabilir.',
        'Nyquist frekansı f_s/2: doğru temsil edilebilecek frekansların üst sınırı.',
        'Tam f = f_s/2’de periyot başına yalnız 2 örnek düşer; bu örneklerin değeri sinyalin fazına bağlıdır. Örnekler sıfır geçişlerine denk gelirse dizi tamamen sıfır olur; genlik ve faz ayrı ayrı bulunamaz. Bu yüzden eşitlik yetmez.',
      ],
      answer: 'f_s > 2f_max ise geri kurulabilir; f_s/2 Nyquist frekansı; tam f_s/2’de genlik ile faz ayrılamaz.',
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'Dersteki programda T_s = 10 ms. Örnekleme frekansını ve Nyquist frekansını bul. T_s = 2 ms yapılınca bu değerler ne olur?',
      given: ['T_s = 10 ms, sonra 2 ms'],
      solution: [
        'f_s = 1/T_s = 1/0,01 = 100 Hz → Nyquist 50 Hz.',
        'T_s = 2 ms: f_s = 500 Hz → Nyquist 250 Hz.',
        'Yorum: 90 Hz’lik sinyal ilk durumda örtüşür, ikincide doğru ölçülür.',
      ],
      answer: 'f_s = 100 Hz (Nyquist 50 Hz); T_s = 2 ms’de 500 Hz (250 Hz)',
      verify: [[1 / 0.002 / 2, 250, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 1,
      q: 'f_s = 100 Hz ile örneklenen 60 Hz, 90 Hz ve 130 Hz’lik sinüsler hangi frekanslarda görünür?',
      given: ['f_s = 100 Hz'],
      solution: [
        `60 Hz: |60 − 100| = ${AL100[0]} Hz.`,
        `90 Hz: |90 − 100| = ${AL100[1]} Hz.`,
        `130 Hz: |130 − 100| = ${AL100[2]} Hz.`,
        'Yorum: 50 Hz’in üstündeki her frekans 0–50 Hz aralığına katlanır; 30, 70, 130, 170 Hz’in hepsi 30 Hz görünür.',
      ],
      answer: `${AL100[0]} Hz, ${AL100[1]} Hz, ${AL100[2]} Hz`,
      verify: [60, 90, 130].map((f, i) => [AL100[i], alias2(f, 100), 0.001]),
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'f_s = 1 kHz ile örneklenen 900 Hz, 1,9 kHz ve 2,45 kHz’lik sinüslerin görünen frekanslarını bul.',
      given: ['f_s = 1 kHz'],
      solution: [
        `900 Hz: en yakın kat 1000 → |900 − 1000| = ${AL1k[0]} Hz.`,
        `1900 Hz: en yakın kat 2000 → ${AL1k[1]} Hz.`,
        `2450 Hz: en yakın kat 2000 → ${AL1k[2]} Hz (Nyquist sınırına çok yakın).`,
      ],
      answer: `${AL1k[0]} Hz, ${AL1k[1]} Hz, ${AL1k[2]} Hz`,
      verify: [900, 1900, 2450].map((f, i) => [AL1k[i], alias2(f, 1000), 0.001]),
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'T_s = 2 ms (f_s = 500 Hz) ile 90 Hz’lik sinüs örnekleniyor. Bir periyotta kaç örnek düşer? Nyquist sınırına göre ne kadar pay var?',
      solution: [
        `Periyot başına örnek = f_s/f = 500/90 = ${fmt(SPP, 2)}.`,
        'Teorem en az “2’den fazla” örnek ister; 5,6 örnek rahat bir paydır.',
        'Nyquist 250 Hz, sinyal 90 Hz: f_s/f_max ≈ 5,6 (gereken 2’nin 2,8 katı).',
        'Yorum: geçiş sayan basit bir algoritma için bile periyot başına 5 civarı örnek, orta seviye geçişini kaçırmamak için yeterlidir.',
      ],
      answer: `≈ ${fmt(SPP, 1)} örnek/periyot; Nyquist 250 Hz`,
      verify: [[SPP, 5.5556, 0.001]],
    },
    {
      kind: 'hesap',
      diff: 2,
      q: 'Dersteki sayıcı program f_s = 100 Hz’de çalışıyor. Girişe sırasıyla 45 Hz, 55 Hz ve 100 Hz verilirse program yaklaşık kaç Hz yazar?',
      solution: [
        `45 Hz < 50 Hz: doğru görülür → ${alias(45, 100)} Hz.`,
        `55 Hz: |55 − 100| = ${alias(55, 100)} Hz (45 Hz ile ayırt edilemez).`,
        `100 Hz: |100 − 100| = ${alias(100, 100)} Hz: her örnek aynı fazda alınır, sinyal sabit görünür ve program geçiş saymaz (f = 0).`,
      ],
      answer: '45 Hz, 45 Hz, 0 Hz',
      verify: [[alias(55, 100), alias2(55, 100), 0.001]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'Arduino Uno’nun ADC’si 10 bit, tam ölçek 5 V. Nicemleme adımını ve tam ölçekli sinüs için ideal sinyal/nicemleme gürültüsü oranını (dB) hesapla.',
      given: ['N = 10 bit, V_FS = 5 V'],
      solution: [
        `Δ = V_FS/2ᴺ = 5/1024 = ${fmt(DELTA, 3)} mV.`,
        'Nicemleme gürültüsü RMS = Δ/√12; tam ölçekli sinüs RMS = V_FS/(2√2).',
        `SNR = 20·log₁₀(2ᴺ·√1,5) = 6,02 × 10 + 1,76 = ${fmt(SNRQ, 2)} dB.`,
        'Yorum: her ek bit SNR’yi ≈ 6 dB artırır; ancak örtüşmeyi hiç etkilemez (bit sayısı ile örnekleme hızı farklı sorunlardır).',
      ],
      answer: `Δ ≈ ${fmt(DELTA, 2)} mV, SNR ≈ ${fmt(SNRQ, 1)} dB`,
      verify: [[SNRQ, SNRQx, 0.002]],
    },
    {
      kind: 'hesap',
      diff: 3,
      q: 'f_s = 100 Hz’de kalmak zorunlu; girişte 10 Hz’lik ölçülecek sinyal ve 90 Hz’lik parazit var. ADC’den önce kesimi 20 Hz olan birinci derece RC süzgeç konuyor. Sinyal ve parazit ne kadar zayıflar? Bu süzgeç yeterli mi?',
      given: ['f_c = 20 Hz, birinci derece', 'f_sinyal = 10 Hz, f_parazit = 90 Hz'],
      solution: [
        `10 Hz: |H| = 1/√(1 + 0,5²) = ${fmt(AT10, 3)} (${fmt(20 * Math.log10(AT10), 1)} dB).`,
        `90 Hz: |H| = 1/√(1 + 4,5²) = ${fmt(AT90, 3)} (${fmt(20 * Math.log10(AT90), 1)} dB).`,
        `Parazit ancak ${fmt(1 / AT90, 1)} kat bastırılır, sinyal de %${fmt((1 - AT10) * 100, 0)} kaybeder; örtüşen parazit 10 Hz’te sinyalin üstüne biner.`,
        'Yorum: birinci derece süzgeç −20 dB/dekad ile yavaştır; daha yüksek dereceli süzgeç ya da daha yüksek f_s (sonra sayısal süzgeç ve seyreltme) gerekir.',
      ],
      answer: `10 Hz: ×${fmt(AT10, 2)}; 90 Hz: ×${fmt(AT90, 3)} (${fmt(20 * Math.log10(AT90), 1)} dB) — tek başına yetersiz`,
      verify: [[AT90, AT90cx, 0.001]],
    },
    {
      kind: 'turetme',
      diff: 2,
      q: 'f ve f + k·f_s frekanslı sinüslerin, ayrıca f ve k·f_s − f frekanslı kosinüslerin T_s aralıklarla alınan örneklerinin aynı olduğunu **göster**; görünen frekans formülünü buradan çıkar.',
      solution: [
        'x₁[n] = cos(2πf·nT_s). x₂[n] = cos(2π(f + kf_s)·nT_s) = cos(2πf·nT_s + 2πkn), çünkü f_sT_s = 1.',
        'kn tam sayı olduğundan 2πkn ekleme kosinüsü değiştirmez: x₂[n] = x₁[n].',
        'x₃[n] = cos(2π(kf_s − f)nT_s) = cos(2πkn − 2πf·nT_s) = cos(−2πf·nT_s) = x₁[n] (kosinüs çift).',
        'Demek ki f, f ± kf_s ailesinin hepsi aynı diziyi verir; ailenin 0…f_s/2 aralığına düşen tek üyesi görünen frekanstır: f_g = |f − k·f_s|, k en yakın kat.',
        'Beklenen: f_sT_s = 1 kullanımı, periyodiklik, kosinüsün çiftliği, aralığa indirgeme.',
      ],
      answer: 'cos(2π(f ± kf_s)nT_s) = cos(2πf·nT_s) → f_g = |f − k·f_s|',
    },
    {
      kind: 'turetme',
      diff: 3,
      q: 'İdeal örneklemeyi x(t)’nin bir dürtü dizisiyle çarpımı olarak modelle. Örneklenmiş sinyalin spektrumunun X(f)’in f_s aralıklarla kopyalarının toplamı olduğunu göster ve örnekleme teoremini buradan çıkar.',
      hint: 'Dürtü dizisi periyodiktir; Fourier serisine aç.',
      solution: [
        'x_s(t) = x(t)·Σₙ δ(t − nT_s).',
        'Dürtü dizisi T_s periyotludur; Fourier serisi: Σₙ δ(t − nT_s) = (1/T_s)·Σₖ e^(j2πkf_s t) (her katsayı 1/T_s).',
        'Çarpma: x_s(t) = (1/T_s)Σₖ x(t)e^(j2πkf_s t). Frekans kaydırma özelliği: x(t)e^(j2πf₀t) ⇄ X(f − f₀). Böylece X_s(f) = (1/T_s)Σₖ X(f − kf_s).',
        'X(f), |f| > f_max’ta sıfırsa kopyalar −f_max…f_max genişliğindedir; kopyaların çakışmaması için f_s − f_max > f_max → f_s > 2f_max.',
        'Bu koşulda kesimi f_s/2 olan ideal alçak geçiren süzgeç (zamanda sinc) yalnız k = 0 kopyasını bırakır: x(t) = Σ x[n]·sinc((t − nT_s)/T_s). Koşul bozulursa kopyalar üst üste biner: örtüşme.',
      ],
      answer: 'X_s(f) = (1/T_s)ΣX(f − kf_s); kopyalar çakışmasın diye f_s > 2f_max.',
    },
    {
      kind: 'yorum',
      diff: 2,
      q: 'f_s = 100 Hz’deki program bilinmeyen bir sinüs için **f = 10** yazıyor. Gerçek frekans hangi değerler olabilir? T_s = 2 ms (f_s = 500 Hz) yapınca program **f = 90** yazıyor. Gerçek frekans nedir? Gerekçelendir.',
      solution: [
        'f_s = 100 Hz’de 10 Hz görünen frekanslar: 10, 90, 110, 190, 210, 290… (k·100 ± 10).',
        'f_s = 500 Hz’de 90 Hz görünenler: 90, 410, 590, 910… (k·500 ± 90).',
        'İki kümenin ortak elemanları: 90 Hz, ama ayrıca 410 Hz (410 = 4·100 + 10 = 500 − 90), 590 Hz… İki ölçüm tek başına adayı tek bir değere indiremez.',
        `Ayırmak için üçüncü bir f_s denenir ya da örtüşme önleyici süzgeçle 250 Hz üstü bastırılır. Kaynağın bant sınırı (ör. jeneratörün 100 Hz altında olduğu) biliniyorsa cevap 90 Hz’dir. Kontrol: 410 Hz, f_s = 100’de ${alias(410, 100)} Hz, 500’de ${alias(410, 500)} Hz görünür.`,
        'Örnek tam cevap: “En olası 90 Hz; ama 410 Hz de aynı iki okumayı verir. Kesin karar için ya f_s > 2·f_max olduğundan emin olunmalı ya da analog süzgeç kullanılmalı.”',
      ],
      answer: 'Adaylar 10, 90, 110, 190…; ikinci ölçümle 90 Hz (410 Hz de uyumlu — bant sınırı bilinmeden kesinleşmez).',
    },
    {
      kind: 'tasarim',
      diff: 3,
      q: '0–1 kHz bandında titreşim ölçen bir sistem 12 bit ADC kullanacak. Örtüşen bileşenlerin nicemleme gürültüsü düzeyinin altında kalması isteniyor. 4. derece Butterworth (−80 dB/dekad) süzgeç ile kesimi 1 kHz alarak en küçük f_s’yi bul, standart bir f_s seç ve seçimini gerekçelendir.',
      given: ['f_max = 1 kHz, N = 12 bit', 'Süzgeç: 4. derece, f_c = 1 kHz'],
      hint: 'f_s − f_max’taki bileşen, katlanınca f_max’a düşer.',
      solution: [
        `12 bit ideal SNR = 6,02·12 + 1,76 = ${fmt(SNR12, 1)} dB: bant kenarına katlanabilecek bileşen en az bu kadar bastırılmalı.`,
        `f_c’den sonra 80 dB/dekad: ${fmt(SNR12, 1)} dB için oran 10^(${fmt(SNR12, 1)}/80) = ${fmt(RATIO, 2)} → f_s − 1 kHz ≥ ${fmt(RATIO, 2)} kHz.`,
        `f_s ≥ ${fmt(FSMIN / 1000, 2)} kHz. Seçim: f_s = 10 kHz (zamanlayıcıyla tam bölünür); bu durumda 9 kHz’te bastırma ≈ ${fmt(ATT_SEL, 0)} dB.`,
        'Gerekçe: daha düşük derece süzgeç çok yüksek f_s ister (ör. 2. derecede ≈ 70 kHz); daha yüksek derece faz bozulması ve maliyet getirir. Alternatif: yüksek f_s ile örnekleyip sayısal süzgeç + seyreltme (aşırı örnekleme) yapmak analog süzgeci basitleştirir.',
      ],
      answer: `f_s ≥ ≈ ${fmt(FSMIN / 1000, 1)} kHz; f_s = 10 kHz seçilir`,
      verify: [[80 * Math.log10(RATIO), SNR12, 0.001]],
    },
    {
      kind: 'kod',
      diff: 2,
      q: 'Dersteki örnekleme programında zamanlama `sonraki = sonraki + Ts;` satırıyla yapılıyor. Bunun yerine `sonraki = simdi + Ts;` yazılsaydı ne değişirdi? Ayrıca 90 Hz’i doğru ölçmek için kodda hangi değişiklik yeterlidir? Açıkla.',
      given: ['const int Ts = 10;   // ms', 'if (simdi >= sonraki) { sonraki = sonraki + Ts; int x = analogRead(A0); ... }'],
      solution: [
        '`sonraki = sonraki + Ts` örnek anlarını sabit bir ızgaraya (0, Ts, 2Ts, …) bağlar: bir döngü gecikirse bir sonraki örnek erken alınır ve ortalamada T_s korunur.',
        '`sonraki = simdi + Ts` ise her gecikmeyi kalıcı olarak ekler: gerçek T_s biraz büyür (f_s düşer) ve örnekler arası süre titrer (jitter). 1 saniyelik pencerede sayılan geçişler azalır, frekans tahmini kayar.',
        '90 Hz için örnekleme teoremi sağlanmalı: `const int Ts = 2;` (f_s = 500 Hz, Nyquist 250 Hz). Ts = 5 (200 Hz) de teoremi sağlar ama periyot başına 2,2 örnekle sınırdadır; 2 ms daha güvenli.',
        'Beklenen: kayma (drift) ve titreşim farkının açıklanması, Ts seçiminin Nyquist’e dayandırılması.',
      ],
      answer: '`simdi + Ts` gecikmeleri biriktirir (f_s düşer, titreşim); 90 Hz için `Ts = 2` (f_s = 500 Hz).',
    },
  ],
};

export default {
  level: 23,
  lessons: [lti, fourierL, bode, ikinci, ornekleme],
};
