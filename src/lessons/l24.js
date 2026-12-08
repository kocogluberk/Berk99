// Seviye 24 — Elektromanyetik alan ve dalga teorisi (üniversite)
// Gauss yasası ve kapasitans, Ampère yasası ve endüktans, Faraday yasası ve karşılıklı endüksiyon,
// manyetik kuvvet ve Hall etkisi, Maxwell denklemleri ve elektromanyetik dalga.
// Simülatör toplu parametreli bir devre çözücüdür; alan büyüklükleri devrede ölçülen V, I, Q, τ değerlerine bağlanır.
import { lab, first, rep, I, st, plot, sketch, sym, byLabel, ARROW_DEF } from './kit.js';
import { scopeFit, phaseDeg } from './l16.js';

export const GEN_R = 50; // Ω — sinyal jeneratörünün çıkış direnci
export const EPS0 = 8.854e-12; // F/m
export const MU0 = 4 * Math.PI * 1e-7; // H/m
export const C_LIGHT = 2.998e8; // m/s
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
/** Etiketli parçanın işaretli gerilimi */
const sv = (x, label) => rep(x, byLabel(x, label))?.V ?? 0;
/** Etiketli multimetrenin okuması */
const mmOf = (x, label) => rep(x, byLabel(x, label))?.reading?.value ?? 0;
const fgen = (x) => first(x, 'funcgen');

/**
 * Osiloskop kaydında CH1’in son tam “yüksek” yarı periyodunda CH2’nin üstel yükselişi:
 * son değer (v1) ve farkın %63,2’sine ulaşma süresi (tau, saniye).
 */
export function riseInfo(x, scope) {
  const buf = st(x, scope)?.buf;
  if (!buf || buf.length < 20) return null;
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of buf) {
    if (s[1] == null) continue;
    lo = Math.min(lo, s[1]);
    hi = Math.max(hi, s[1]);
  }
  if (!(hi - lo > 0.5)) return null;
  const mid = (lo + hi) / 2;
  let fall = -1;
  for (let i = buf.length - 1; i > 0; i--) {
    if (buf[i - 1][1] >= mid && buf[i][1] < mid) fall = i;
    else if (buf[i - 1][1] < mid && buf[i][1] >= mid && fall > i) {
      const v0 = buf[i - 1][2];
      const v1 = buf[fall - 1][2];
      if (v0 == null || v1 == null || v1 - v0 < 0.05) return null;
      const target = v0 + (1 - Math.exp(-1)) * (v1 - v0);
      for (let k = i; k < fall; k++) {
        if (buf[k][2] >= target) {
          const a = buf[k - 1];
          const b = buf[k];
          const t = a[0] + ((target - a[2]) / (b[2] - a[2])) * (b[0] - a[0]);
          return { tau: t - buf[i - 1][0], v0, v1 };
        }
      }
      return null;
    }
  }
  return null;
}

// 24.1: 10 V kaynak, C1 = C2 = 100 µF, R1 = R2 = 470 Ω
export const V1 = 10;
export const C1 = 100; // µF
const CPLATE = ((EPS0 * 100e-4) / 0.1e-3) * 1e12; // pF — A = 100 cm², d = 0,1 mm, hava
// 24.2: L = 2 H (sargı 10 Ω), R = 100 Ω, 0–5 V kare dalga
export const SOL = { N: 1000, A: 4e-4, l: 0.1, mur: 400 };
export const LSOL = (MU0 * SOL.mur * SOL.N ** 2 * SOL.A) / SOL.l; // H
const RT2 = 100 + GEN_R + 10;
const TAU2 = (2 / RT2) * 1000; // ms
const I2 = 5 / RT2; // A
const rlTau = (x) => (byLabel(x, 'L').props.inductance * 1e-3) / (byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance);
// 24.3: 9 V pil + 100 Ω, 12 V 50 Hz AC kaynak, trafo (primer 0,5 Ω, L_m = 2 H)
const IDC3 = 9 / (100 + 0.5);
const PHI3 = (12 / (4.44 * 50 * 500)) * 1e6; // µWb
// 24.4: röle bobini 70 Ω (çekme 45 mA, bırakma 20 mA), elektromıknatıs 40 Ω
const VH4 = ((0.01 * 0.1) / (1e22 * 1.602e-19 * 1e-4)) * 1000; // mV
const VPULL = 0.045 * 70;
const VDROP = 0.02 * 70;
// 24.5: 5 V tepe sinüs, C = 100 nF, R_şönt = 100 Ω
const XC5 = 1 / (2 * Math.PI * 1000 * 0.1e-6);
const ID5 = (5 / XC5) * 1000; // mA (R ihmal)
const idPeak = (x) => {
  const f = fgen(x)?.props.freq;
  const r = byLabel(x, 'R_şönt')?.props.resistance;
  const a = f && r ? scopeFit(x, first(x, 'scope'), 2, f)?.amp : null;
  return a != null ? (a / r) * 1000 : 0;
};

export const L24 = [
  // ------------------------------------------------------------------ 24.1
  {
    id: 'l24-gauss',
    level: 24,
    title: '24.1 Elektrik alan, Gauss yasası ve kapasitans',
    tagline: 'Alan çizgilerinden C = εA/d’ye, oradan Q = C·V’ye',
    duration: '40 dk',
    parts: ['Ayarlı güç kaynağı (10 V)', 'Çift yönlü anahtar (SPDT)', '2 × kondansatör (100 µF)', '2 × direnç (470 Ω)', '2 × voltmetre'],
    goals: ['Gauss yasasından paralel plakalı kondansatörün alanını ve kapasitansını türetmek', 'Q = C·V ve W = ½CV² bağıntılarını kullanmak', 'Yük korunumunu iki kondansatör arasındaki yük paylaşımıyla ölçerek doğrulamak', 'Alan enerjisinin nereye gittiğini hesaplamak'],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: V1 }, -13, 0, 1);
      const r1 = L.add('resistor', { resistance: 470, ratedPower: 1 }, -8, -4);
      const sw = L.add('spdt', { toB: false }, -2, -4);
      const c1 = L.add('capacitor', { capacitance: C1, kind: 'film', ratedVoltage: 50 }, -2, 1, 1);
      const r2 = L.add('resistor', { resistance: 470, ratedPower: 1 }, 4, -4);
      const c2 = L.add('capacitor', { capacitance: C1, kind: 'film', ratedVoltage: 50 }, 9, 1, 1);
      const m1 = L.add('voltmeter', {}, -6, 3, 1);
      const m2 = L.add('voltmeter', {}, 13, 1, 1);
      ps.label = 'V';
      r1.label = 'R1';
      r2.label = 'R2';
      sw.label = 'S';
      c1.label = 'C1';
      c2.label = 'C2';
      m1.label = 'V_C1';
      m2.label = 'V_C2';
      L.wire(L.T(ps, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(sw, 'A'), 'red');
      L.wire(L.T(sw, 'COM'), L.T(c1, 0), 'orange');
      L.wire(L.T(sw, 'B'), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(c2, 0), 'orange');
      L.wire(L.T(c1, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(c2, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(m1, '+'), L.T(c1, 0), 'blue');
      L.wire(L.T(m1, '−'), L.T(c1, 1), 'black');
      L.wire(L.T(m2, '+'), L.T(c2, 0), 'blue');
      L.wire(L.T(m2, '−'), L.T(c2, 1), 'black');
      L.note('S → A: C1 kaynaktan dolar · S → B: C1 yükünü C2 ile paylaşır', 0, -9);
      return L.c;
    },
    setupText: `**${V1} V** kaynak, R1 üzerinden **C1 = ${C1} µF**’ı dolduruyor (S anahtarı A konumunda). S, B’ye alınınca C1 kaynaktan ayrılır ve R2 üzerinden boş **C2 = ${C1} µF**’a bağlanır. Voltmetreler iki kondansatörün gerilimini gösteriyor.`,
    steps: [
      { kind: 'calc', text: 'Plaka alanı A = 100 cm², aralığı d = 0,1 mm olan **hava** aralıklı paralel plakalı kondansatörün kapasitansı kaç **pF**?', unit: 'pF', answer: CPLATE, tol: 0.02, why: `C = ε₀A/d = 8,854·10⁻¹² · 10⁻² / 10⁻⁴ ≈ ${fmt(CPLATE, 0)} pF. 100 µF için aynı aralıkla ~1100 m² plaka gerekirdi: gerçek kondansatörler çok ince dielektrik ve sarılmış folyo kullanır.` },
      { kind: 'calc', text: `C1 = ${C1} µF, ${V1} V’a dolunca üzerindeki yük kaç **mC**?`, unit: 'mC', answer: (C1 * V1) / 1000, tol: 0.02, why: `Q = C·V = ${C1}·10⁻⁶ · ${V1} = ${fmt((C1 * V1) / 1000, 0)} mC. Gauss yasasına göre bu yük plakalar arasındaki akının kaynağıdır.` },
      { kind: 'measure', text: 'Simülasyonu çalıştır, C1 dolsun. V_C1 voltmetresi kaç volt gösteriyor?', unit: 'V', answer: (x) => sv(x, 'V_C1'), tol: 0.02, abs: 0.05, why: 'τ = R1·C1 = 47 ms; 5τ ≈ 0,24 s sonra kondansatör kaynak gerilimine ulaşır ve akım sıfıra iner.' },
      { kind: 'predict', text: 'S anahtarı B’ye alınırsa (C1 kaynaktan ayrılır, boş C2’ye bağlanır) son gerilim ne olur?', options: ['İkisi de 10 V', 'İkisi de 5 V', 'C1 10 V, C2 0 V', 'İkisi de 7,07 V'], answer: 1, why: 'Yük korunur: 1 mC artık 200 µF’a yayılır → V = Q/(C1 + C2) = 5 V. (7,07 V enerji korunsaydı çıkardı; korunmaz.)' },
      { text: 'S anahtarını **B** konumuna al ve iki voltmetrenin **5 V**’ta eşitlendiğini gör.', hint: 'Anahtara çift tıkla (ya da seçip konumu değiştir). C1’in A konumunda tam dolmuş olması gerekir.', check: (x) => byLabel(x, 'S').props.toB && Math.abs(sv(x, 'V_C2') - 5) < 0.15 && Math.abs(sv(x, 'V_C1') - sv(x, 'V_C2')) < 0.05, why: 'Toplam yük değişmedi: 100 µF·10 V = 200 µF·5 V. Q = C·V’yi ölçerek doğruladın.' },
      { kind: 'calc', text: 'Paylaşımdan önceki ve sonraki toplam alan enerjisini karşılaştır. R2’de ısıya dönüşen enerji kaç **mJ**?', unit: 'mJ', answer: 0.5 * C1 * 1e-6 * V1 * V1 * 1000 - 0.5 * 2 * C1 * 1e-6 * 25 * 1000, tol: 0.03, why: 'Önce: ½·100 µF·10² = 5 mJ. Sonra: ½·200 µF·5² = 2,5 mJ. Fark 2,5 mJ R2’de harcandı; R2 = 1 Ω da olsa 1 MΩ da olsa aynıdır (yalnızca süre değişir).' },
      { text: 'Son gerilim **2,5 V** olsun: yalnızca **C2**’yi değiştir, simülasyonu sıfırla (kondansatörler boşalır), C1’i A’da doldur ve yeniden B’ye al.', hint: 'V_son = C1·V/(C1 + C2) = 2,5 V → C1 + C2 = 400 µF → C2 = 300 µF. Araç çubuğundaki “Simülasyonu sıfırla” düğmesi kondansatörleri boşaltır.', check: (x) => { const c2 = byLabel(x, 'C2').props.capacitance; return byLabel(x, 'S').props.toB && byLabel(x, 'C1').props.capacitance === C1 && c2 >= 285 && c2 <= 315 && Math.abs(sv(x, 'V_C2') - 2.5) < 0.12 && Math.abs(sv(x, 'V_C1') - sv(x, 'V_C2')) < 0.05; }, why: '1 mC yük 400 µF’a yayıldı: 2,5 V. Kapasitif gerilim bölücüler ve anahtarlamalı kondansatör devreleri bu ilkeyle çalışır.' },
    ],
    quiz: [
      { q: 'Paralel plakalı kondansatörde plaka aralığı yarıya indirilirse kapasitans?', options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar', 'Dört katına çıkar'], answer: 2, explain: 'C = εA/d: d ile ters orantılı.' },
      { q: 'Plakalar arası gerilim 10 V, aralık 0,1 mm. Elektrik alan şiddeti?', options: ['1 V/m', '1 kV/m', '100 kV/m', '10 MV/m'], answer: 2, explain: 'E = V/d = 10 / 10⁻⁴ = 10⁵ V/m.' },
      { q: 'Kaynağa bağlı (V sabit) hava aralıklı kondansatörün arasına ε_r = 3 dielektrik sokuluyor. Yük?', options: ['Değişmez', '3 katına çıkar', '1/3’üne iner', '9 katına çıkar'], answer: 1, explain: 'C üç katına çıkar; V sabit olduğundan Q = C·V de üç katına çıkar (fazla yükü kaynak sağlar).' },
      { q: '47 µF’lık kondansatör 20 V’ta ne kadar enerji depolar?', options: ['0,47 mJ', '0,94 mJ', '9,4 mJ', '18,8 mJ'], answer: 2, explain: '½·47·10⁻⁶·400 = 9,4 mJ.' },
    ],
    summary: ['Gauss: ∮D·dS = Q → paralel plakada E = σ/ε, V = E·d, C = εA/d.', 'Q = C·V; enerji W = ½CV², yoğunluğu ½εE².', 'Yük paylaşımı: V_son = C₁V/(C₁ + C₂); yük korunur, enerjinin bir kısmı dirençte harcanır.', 'Simülatör C’yi toplu parametre olarak alır; geometri ve delinme el hesabıdır.'],
  },

  // ------------------------------------------------------------------ 24.2
  {
    id: 'l24-ampere',
    level: 24,
    title: '24.2 Manyetik alan, Ampère yasası ve endüktans',
    tagline: 'Solenoidin alanından L = μN²A/l’ye, oradan τ = L/R’ye',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (kare)', 'Bobin (2 H, 10 Ω)', 'Direnç (100 Ω)', 'Osiloskop'],
    goals: ['Ampère yasasıyla uzun solenoidin alanını bulmak', 'Akı bağından L = μN²A/l bağıntısını türetmek', 'RL devresinde akımın yükseliş süresinden endüktansı ölçmek', 'Manyetik alanda depolanan enerjiyi hesaplamak'],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'square', freq: 5, amplitude: 2.5, offset: 2.5 }, -11, 0, 1);
      const ind = L.add('inductor', { inductance: 2000, resistance: 10 }, -4, -4);
      const r = L.add('resistor', { resistance: 100, ratedPower: 0.5 }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.02, vDiv1: 1, vDiv2: 1 }, 4, 8);
      ind.label = 'L';
      r.label = 'R';
      L.wire(L.T(g, 'Çıkış'), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('CH1: jeneratör çıkışı (0–5 V kare) · CH2: v_R = R·i (akım)', 0, -8);
      return L.c;
    },
    setupText: '5 Hz, 0–5 V kare dalga → **L = 2 H** (sargı 10 Ω) → **R = 100 Ω**. Jeneratörün 50 Ω çıkış direnciyle toplam direnç 160 Ω. CH2 direnç gerilimini, yani akımı gösteriyor. Simülasyonu çalıştır ve osiloskopu seç.',
    steps: [
      { kind: 'calc', text: `N = ${SOL.N} sarım, kesit A = 4 cm², boy l = 10 cm, çekirdek μ_r = ${SOL.mur}. Solenoidin endüktansı kaç **H**?`, unit: 'H', answer: LSOL, tol: 0.03, why: `L = μ₀μ_r·N²·A/l = 4π·10⁻⁷ · ${SOL.mur} · 10⁶ · 4·10⁻⁴ / 0,1 ≈ ${fmt(LSOL)} H.` },
      { kind: 'calc', text: 'L = 2 H, R_toplam = 100 + 50 + 10 = 160 Ω. Zaman sabiti τ kaç **ms**?', unit: 'ms', answer: TAU2, tol: 0.02, why: `τ = L/R = 2 / 160 = ${fmt(TAU2, 1)} ms. Yarım periyot 100 ms = 8τ: akım her seferinde son değerine oturur.` },
      { kind: 'measure', text: 'Osiloskopta CH2’nin yükselen kenardan sonra son değerinin **%63**’üne ulaştığı süre kaç ms?', unit: 'ms', answer: (x) => (riseInfo(x, first(x, 'scope'))?.tau ?? rlTau(x)) * 1000, tol: 0.1, why: `Bu süre τ’dur. Buradan L = τ·R_toplam ≈ ${fmt(TAU2, 1)} ms · 160 Ω = 2 H: endüktansı akım yükselişinden ölçtün.` },
      { kind: 'measure', text: 'CH2’nin oturduğu son değer (v_R) kaç volt?', unit: 'V', answer: (x) => riseInfo(x, first(x, 'scope'))?.v1 ?? (5 * byLabel(x, 'R').props.resistance) / (byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance), tol: 0.03, abs: 0.03, why: `Kararlı halde di/dt = 0, bobin yalnızca 10 Ω’luk tel: I = 5/160 = ${fmt(I2 * 1000)} mA → v_R = 100·I ≈ ${fmt(I2 * 100, 3)} V.` },
      { kind: 'calc', text: `Kararlı akım I = ${fmt(I2 * 1000)} mA iken bobinin manyetik alanında depolanan enerji kaç **mJ**?`, unit: 'mJ', answer: 0.5 * 2 * I2 * I2 * 1000, tol: 0.03, why: `W = ½·L·I² = ½ · 2 · (0,03125)² ≈ ${fmt(0.5 * 2 * I2 * I2 * 1000, 3)} mJ. Kare dalga düşünce bu enerji dirençlerde ısıya dönüşür.` },
      { kind: 'calc', text: `Aynı akımda 1. adımdaki solenoidin içindeki akı yoğunluğu B kaç **mT**?`, unit: 'mT', answer: ((MU0 * SOL.mur * SOL.N * I2) / SOL.l) * 1000, tol: 0.03, why: `B = μ₀μ_r·N·I/l = 4π·10⁻⁷ · ${SOL.mur} · ${SOL.N} · 0,03125 / 0,1 ≈ ${fmt(((MU0 * SOL.mur * SOL.N * I2) / SOL.l) * 1000, 0)} mT: doyma sınırının (~1,5 T) çok altında.` },
      { text: 'Sarım sayısı **yarıya** (N = 500) indirilirse endüktans ne olur? Sargı direncini 10 Ω bırakarak **L**’yi bu yeni değere ayarla ve τ’nun kısaldığını osiloskopta gör.', hint: 'L ∝ N²: sarım yarıya inince L dörtte birine düşer → 2 H / 4 = 500 mH. Yeni τ = 0,5 / 160 ≈ 3,1 ms.', check: (x) => { const l = byLabel(x, 'L').props; const t = riseInfo(x, first(x, 'scope'))?.tau; return Math.abs(l.inductance - 500) <= 15 && l.resistance === 10 && byLabel(x, 'R').props.resistance === 100 && t != null && t > 0.0025 && t < 0.0038; }, why: 'L dörtte birine, τ da 12,5 ms’den ≈ 3,1 ms’ye indi. (Gerçekte sarım azalınca tel de kısalır, sargı direnci düşer; burada sabit tuttuk.)' },
    ],
    quiz: [
      { q: 'Bir solenoidin sarım sayısı 3 katına çıkarılırsa (boy ve kesit aynı) endüktansı?', options: ['3 katına çıkar', '9 katına çıkar', 'Değişmez', '1/3’üne iner'], answer: 1, explain: 'L ∝ N².' },
      { q: 'l = 20 cm, N = 400, I = 0,5 A, hava çekirdek. Solenoidin içindeki H?', options: ['100 A/m', '1000 A/m', '40 A/m', '4000 A/m'], answer: 1, explain: 'H = N·I/l = 400·0,5/0,2 = 1000 A/m.' },
      { q: 'L = 10 mH bobinden 2 A akıyor. Depolanan enerji?', options: ['10 mJ', '20 mJ', '40 mJ', '0,02 mJ'], answer: 1, explain: '½·0,01·4 = 20 mJ.' },
      { q: 'RL devresinde anahtar kapandığı anda (t = 0⁺) bobin nasıl davranır?', options: ['Kısa devre', 'Açık devre', 'Gerilim kaynağı kısa devresi', 'Kondansatör'], answer: 1, explain: 'Akım sürekli olmak zorundadır: sıfırdan başlar, tüm gerilim bobinin üzerindedir.' },
    ],
    summary: ['Ampère: ∮H·dl = I → uzun solenoidde H = N·I/l, B = μH.', 'L = N·Φ/I = μN²A/l; enerji W = ½LI², yoğunluğu B²/(2μ).', 'Devrede L, τ = L/R’den ölçülür: v_R son değerinin %63’üne τ sürede ulaşır.', 'Doyma ve histerezis simülatörde modellenmez; L sabittir.'],
  },

  // ------------------------------------------------------------------ 24.3
  {
    id: 'l24-faraday',
    level: 24,
    title: '24.3 Faraday yasası ve karşılıklı endüksiyon',
    tagline: 'Akı değişmiyorsa gerilim yok: trafo neden DC’yi geçirmez?',
    duration: '40 dk',
    parts: ['Pil (9 V)', 'AC kaynak (12 V, 50 Hz)', 'Çift yönlü anahtar (SPDT)', 'Direnç (100 Ω, 2 W)', 'Transformatör', 'Yük direnci (1 kΩ)', 'Ampermetre', 'Multimetre', 'Osiloskop'],
    goals: ['Faraday ve Lenz yasalarını yazıp yorumlamak', 'Karşılıklı endüktans ile trafonun sarım oranını ilişkilendirmek', 'Sekonder geriliminin DC’de sıfır, AC’de n·V_p olduğunu ölçmek', 'Trafo gerilim denkleminden tepe akıyı hesaplamak'],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9 }, -14, 4, 1);
      const rs = L.add('resistor', { resistance: 100, ratedPower: 2, kind: 'wire' }, -10, -2);
      const am = L.add('ammeter', {}, -6, -6);
      const ac = L.add('acsource', { vrms: 12, freq: 50 }, -9, 6, 1);
      const sw = L.add('spdt', { toB: false }, -4, -1);
      const t = L.add('transformer', { ratio: 0.5 }, 1, 0);
      const rl = L.add('resistor', { resistance: 1000, ratedPower: 2, kind: 'wire' }, 7, 0, 1);
      const m = L.add('multimeter', { mode: 'vac' }, 11, 0);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 5, vDiv2: 5 }, 7, 8);
      b.label = 'V_DC';
      ac.label = 'V_AC';
      rs.label = 'R_s';
      am.label = 'I_DC';
      sw.label = 'S';
      rl.label = 'R_yük';
      m.label = 'V_s (RMS)';
      L.wire(L.T(b, '+'), L.T(rs, 0), 'red');
      L.wire(L.T(rs, 1), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(sw, 'A'), 'red');
      L.wire(L.T(ac, 'L'), L.T(sw, 'B'), 'orange');
      L.wire(L.T(sw, 'COM'), L.T(t, 'Primer 1'), 'red');
      L.wire(L.T(t, 'Primer 2'), L.T(b, '−'), 'black');
      L.wire(L.T(ac, 'N'), L.T(b, '−'), 'black');
      L.wire(L.T(t, 'Sekonder 1'), L.T(rl, 0), 'orange');
      L.wire(L.T(t, 'Sekonder 2'), L.T(rl, 1), 'black');
      L.wire(L.T(m, 0), L.T(rl, 0), 'blue');
      L.wire(L.T(m, 1), L.T(rl, 1), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(rl, 0), 'yellow');
      L.wire(L.T(sc, 'GND'), L.T(rl, 1), 'black');
      L.note('S → A: primer 9 V pile (DC) · S → B: primer 12 V 50 Hz AC kaynağa', 0, -10);
      return L.c;
    },
    setupText: 'Trafonun primeri S anahtarıyla ya **9 V pile** (100 Ω seri dirençle, A konumu) ya da **12 V 50 Hz AC kaynağa** (B konumu) bağlanır. Sarım oranı **n = N₂/N₁ = 0,5**. Sekonderde 1 kΩ yük var; multimetre yükün AC gerilimini (RMS), osiloskop dalga biçimini gösteriyor. Başlangıçta S, A’da (DC).',
    steps: [
      { kind: 'measure', text: 'S anahtarı A’da (DC). Simülasyonu çalıştır: I_DC ampermetresi kaç **mA** gösteriyor?', unit: 'mA', answer: (x) => I(x, byLabel(x, 'I_DC')) * 1000, tol: 0.03, abs: 0.5, why: `Kararlı DC’de primer yalnızca 0,5 Ω’luk teldir: I = 9 / (100 + 0,5) ≈ ${fmt(IDC3 * 1000, 1)} mA. Akımı trafo değil, R_s sınırlıyor.` },
      { kind: 'predict', text: 'Primerden ≈ 90 mA sabit akım akarken sekonderdeki yükün gerilimi ne olur?', options: ['4,5 V DC (n · 9 V)', '0 V: akı değişmiyor', '9 V DC', '18 V DC'], answer: 1, why: 'e = −N·dΦ/dt ve dΦ/dt = 0. Simülasyonu sıfırlayıp yeniden başlatırsan osiloskopta yalnızca pilin bağlandığı anda tek bir darbe (≈ 4,3 V tepe, ~20 ms zaman sabitiyle sönen) görürsün; sonra çizgi sıfıra oturur.' },
      { kind: 'calc', text: 'Primer 12 V (RMS) AC kaynağa bağlanırsa, n = 0,5 için sekonder gerilimi (RMS) kaç volt olmalı?', unit: 'V', answer: 6, tol: 0.03, why: 'V₂ = n·V₁ = 0,5 · 12 = 6 V. Sargı dirençlerindeki düşüm burada %1’in altındadır.' },
      { text: 'S anahtarını **B** konumuna al: primer AC kaynağa bağlansın ve sekonderde **≈ 6 V (RMS)** oluşsun.', hint: 'Anahtara çift tıkla. Osiloskopta 50 Hz sinüs görmelisin.', check: (x) => byLabel(x, 'S').props.toB && first(x, 'transformer').props.ratio === 0.5 && Math.abs(mmOf(x, 'V_s (RMS)') - 6) < 0.3, why: 'Akı artık saniyede 50 kez yön değiştiriyor: dΦ/dt ≠ 0, sekonderde sürekli gerilim var.' },
      { kind: 'measure', text: 'Multimetredeki sekonder gerilimi (RMS) kaç volt?', unit: 'V', answer: (x) => mmOf(x, 'V_s (RMS)'), tol: 0.03, abs: 0.05, why: 'El hesabındaki n·V₁ ile aynı: karşılıklı endüksiyon gerilimi sarım oranıyla ölçekler.' },
      { kind: 'calc', text: 'Primer N₁ = 500 sarım olsun. 12 V (RMS), 50 Hz’de çekirdekteki tepe akı Φ_max kaç **µWb**?', unit: 'µWb', answer: PHI3, tol: 0.03, why: `Φ_max = V / (4,44·f·N) = 12 / (4,44 · 50 · 500) ≈ ${fmt(PHI3, 0)} µWb. B_max = 1 T için çekirdek kesiti ≈ 1,1 cm² yeter. (Akı simülasyonda ölçülemez; el hesabıdır.)` },
      { text: 'Aynı trafoyu **yükseltici** yap: sekonderde **≈ 24 V (RMS)** elde et.', hint: 'Trafoyu seç → Sarım oranı → 1:2 (yükseltici). n = 2 → 2 · 12 = 24 V.', check: (x) => byLabel(x, 'S').props.toB && first(x, 'transformer').props.ratio === 2 && Math.abs(mmOf(x, 'V_s (RMS)') - 24) < 1, why: 'Gerilim iki katına çıktı ama güç korunur: sekonder akımı I₂ ise primer I₁ = n·I₂ = 2·I₂ çeker (artı mıknatıslanma akımı).' },
    ],
    quiz: [
      { q: '200 sarımlı bobini kesen akı 10 ms’de 5 mWb’den 1 mWb’ye düzgün olarak iniyor. Endüklenen gerilimin büyüklüğü?', options: ['0,8 V', '8 V', '80 V', '800 V'], answer: 2, explain: '|e| = N·ΔΦ/Δt = 200 · 4·10⁻³ / 10⁻² = 80 V.' },
      { q: 'Lenz yasasına göre endüklenen akımın yönü?', options: ['Akıyı artıracak yönde', 'Akı değişimine karşı koyacak yönde', 'Her zaman saat yönünde', 'Rastgele'], answer: 1, explain: 'Aksi halde enerji korunmazdı.' },
      { q: 'L₁ = 4 H, L₂ = 1 H, k = 1. Karşılıklı endüktans M?', options: ['5 H', '4 H', '2 H', '0,25 H'], answer: 2, explain: 'M = k·√(L₁L₂) = √4 = 2 H.' },
      { q: '230 V / 50 Hz için tasarlanmış trafo aynı gerilimde 25 Hz’e bağlanırsa?', options: ['Hiçbir şey değişmez', 'Tepe akı iki katına çıkar, çekirdek doyar', 'Tepe akı yarıya iner', 'Sekonder gerilimi iki katına çıkar'], answer: 1, explain: 'Φ_max = V/(4,44·f·N): frekans yarıya inince akı iki katına çıkar.' },
    ],
    summary: ['Faraday: e = −N·dΦ/dt; Lenz: endüklenen etki değişime karşı koyar.', 'Karşılıklı endüktans: v₂ = M·di₁/dt; ortak akıda v₂/v₁ = N₂/N₁.', 'DC’de dΦ/dt = 0: sekonder 0 V, primer yalnızca sargı direnci.', 'V_rms = 4,44·f·N·Φ_max trafonun çekirdek boyutunu belirler.'],
  },

  // ------------------------------------------------------------------ 24.4
  {
    id: 'l24-lorentz',
    level: 24,
    title: '24.4 Lorentz kuvveti, Hall etkisi ve elektromıknatıs',
    tagline: 'Alan yüke kuvvet uygular: röle çeker, Hall sensörü algılar',
    duration: '35 dk',
    parts: ['2 × ayarlı güç kaynağı', 'Röle (bobin 70 Ω)', 'Elektromıknatıs (40 Ω)', 'Hall sensörü (A3144)', '2 × ampermetre', 'Voltmetre'],
    goals: ['Lorentz kuvvetini ve akım taşıyan iletkene etkiyen kuvveti yazmak', 'Hall gerilimini türetip hesaplamak', 'Elektromıknatısın çekme kuvvetinin akıma bağlılığını ve rölenin çekme/bırakma histerezisini ölçmek'],
    setup() {
      const L = lab();
      const p1 = L.add('dcsupply', { voltage: 2 }, -14, 0, 1);
      const a1 = L.add('ammeter', {}, -10, -5);
      const k = L.add('relay', {}, -5, 0);
      const p2 = L.add('dcsupply', { voltage: 12 }, 0, 7, 1);
      const a2 = L.add('ammeter', {}, 2, -5);
      const em = L.add('electromagnet', {}, 7, 0, 1);
      const h = L.add('hall', { magnet: false }, 12, 4);
      const vm = L.add('voltmeter', {}, 16, 0, 1);
      p1.label = 'V_bobin';
      a1.label = 'I_bobin';
      k.label = 'K';
      p2.label = 'V_güç';
      a2.label = 'I_EM';
      em.label = 'EM';
      h.label = 'Hall';
      vm.label = 'V_Hall';
      L.wire(L.T(p1, '+'), L.T(a1, '+'), 'red');
      L.wire(L.T(a1, '−'), L.T(k, 'Bobin+'), 'red');
      L.wire(L.T(k, 'Bobin−'), L.T(p1, '−'), 'black');
      L.wire(L.T(p2, '+'), L.T(k, 'COM'), 'red');
      L.wire(L.T(k, 'NO'), L.T(a2, '+'), 'orange');
      L.wire(L.T(a2, '−'), L.T(em, 0), 'orange');
      L.wire(L.T(em, 1), L.T(p2, '−'), 'black');
      L.wire(L.T(h, 'VCC'), L.T(p2, '+'), 'red');
      L.wire(L.T(h, 'GND'), L.T(p2, '−'), 'black');
      L.wire(L.T(h, 'OUT'), L.T(vm, '+'), 'blue');
      L.wire(L.T(vm, '−'), L.T(p2, '−'), 'black');
      L.note('V_bobin röleyi sürer · röle kontağı 12 V’u elektromıknatısa verir · Hall sensörü ayrı ölçülür', 0, -10);
      return L.c;
    },
    setupText: '**V_bobin** (şu an 2 V) röle bobinini (70 Ω) besliyor; I_bobin akımı ölçüyor. Röle çekince NO kontağı **12 V**’u **elektromıknatısa** (40 Ω) verir, I_EM akımını gösterir. Sağda 12 V’tan beslenen **Hall sensörü** var; V_Hall çıkış gerilimini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Kalınlığı t = 0,1 mm, taşıyıcı yoğunluğu n = 10²² m⁻³ olan Hall levhasından I = 10 mA geçiyor, B = 0,1 T. Hall gerilimi kaç **mV**?', unit: 'mV', answer: VH4, tol: 0.03, why: `V_H = I·B/(n·q·t) = 0,01 · 0,1 / (10²² · 1,602·10⁻¹⁹ · 10⁻⁴) ≈ ${fmt(VH4)} mV. Bu küçük gerilim sensörün içinde yükseltilir.` },
      { kind: 'calc', text: 'Röle bobini 70 Ω, çekme akımı 45 mA. Rölenin çekmesi için bobin gerilimi en az kaç volt olmalı?', unit: 'V', answer: VPULL, tol: 0.02, why: `V = I·R = 0,045 · 70 = ${fmt(VPULL)} V. Şu anki 2 V yalnızca ${fmt((2 / 70.01) * 1000, 1)} mA akıtıyor: kuvvet yayı yenmeye yetmiyor.` },
      { text: '**V_bobin**’i artırarak röleyi çektir: elektromıknatıs enerjilensin.', hint: 'V_bobin kaynağını seç, gerilimi 3,15 V’un biraz üstüne (ör. 3,5 V) çıkar.', check: (x) => !!rep(x, byLabel(x, 'K'))?.on && !!rep(x, byLabel(x, 'EM'))?.holding, why: 'F ∝ I²: akım 45 mA’i geçince manyetik kuvvet yay kuvvetini aştı, armatür çekildi ve kontak 12 V’u elektromıknatısa verdi.' },
      { kind: 'measure', text: 'Elektromıknatısın akımı (I_EM) kaç amper?', unit: 'A', answer: (x) => I(x, byLabel(x, 'I_EM')), tol: 0.03, abs: 0.005, why: 'I = 12 V / 40 Ω = 0,3 A; güç 3,6 W. Tutma kuvveti amper-sarımın (N·I) karesiyle orantılıdır.' },
      { text: 'Röle çekiliyken **V_bobin**’i yeniden **2 V**’a (1,5–2,5 V arası) indir: röle **çekili kalmalı**.', hint: 'Önce röleyi çektir, sonra gerilimi 2 V’a düşür. 2 V → 28,6 mA: çekme akımının altında ama bırakma akımının (20 mA) üstünde.', check: (x) => { const v = byLabel(x, 'V_bobin').props.voltage; return !!rep(x, byLabel(x, 'K'))?.on && v >= 1.5 && v <= 2.5; }, why: `Histerezis: başlangıçta aynı 2 V röleyi çekemiyordu, şimdi tutuyor. Armatür kapanınca hava aralığı küçüldü, aynı kuvvet için daha az akım yetiyor. Röle ancak ${fmt(VDROP, 1)} V’un (20 mA) altında bırakır.` },
      { text: 'Hall sensörüne **mıknatısı yaklaştır**: çıkışı LOW olsun.', hint: 'Hall sensörüne çift tıkla (ya da seçip “Mıknatıs yaklaştır”a bas).', check: (x) => !!byLabel(x, 'Hall').props.magnet && Math.abs(sv(x, 'V_Hall')) < 0.5, why: 'Alan eşiği aşılınca içteki karşılaştırıcı açık kollektörlü transistörü iletime sokar; çıkış 10 kΩ pull-up’a karşı toprağa çekilir.' },
      { kind: 'measure', text: 'Mıknatıs yakınken V_Hall voltmetresi kaç **mV** gösteriyor?', unit: 'mV', answer: (x) => Math.abs(sv(x, 'V_Hall')) * 1000, tol: 0.05, abs: 1, why: 'Çıkış transistörü ≈ 20 Ω: 12 V · 20 / (10 000 + 20) ≈ 24 mV (mantık LOW). Mıknatıs uzaklaşınca pull-up çıkışı yeniden 12 V’a çeker.' },
    ],
    quiz: [
      { q: 'B = 0,5 T alana dik duran 10 cm’lik iletkenden 2 A geçiyor. İletkene etkiyen kuvvet?', options: ['0,01 N', '0,1 N', '1 N', '10 N'], answer: 1, explain: 'F = B·I·L = 0,5 · 2 · 0,1 = 0,1 N.' },
      { q: 'Manyetik kuvvet hareketli bir yük üzerinde neden iş yapmaz?', options: ['Çok küçük olduğu için', 'Her an hıza dik olduğu için', 'Yalnızca durgun yüke etkidiği için', 'Elektrik alanla aynı yönde olduğu için'], answer: 1, explain: 'F = q·v × B ⟂ v → P = F·v = 0.' },
      { q: 'Bir elektromıknatısın akımı iki katına çıkarılırsa (doyma yok) çekme kuvveti?', options: ['Değişmez', '2 katına çıkar', '4 katına çıkar', '√2 katına çıkar'], answer: 2, explain: 'F ∝ B² ∝ I².' },
      { q: 'Hall levhasının kalınlığı yarıya indirilirse (I ve B aynı) V_H?', options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar', 'Dört katına çıkar'], answer: 2, explain: 'V_H = I·B/(n·q·t): t ile ters orantılı.' },
    ],
    summary: ['F = q(E + v × B); iletkende F = B·I·L·sin θ.', 'Hall gerilimi V_H = I·B/(n·q·t): alanı ölçmenin elektriksel yolu.', 'Elektromıknatıs kuvveti F ≈ B²A/(2μ₀) ∝ I²; röle çekme akımı > bırakma akımı (histerezis).', 'Simülatör alanı değil eşik akımlarını modeller; mıknatıs–sensör etkileşimi elle verilir.'],
  },

  // ------------------------------------------------------------------ 24.5
  {
    id: 'l24-maxwell',
    level: 24,
    title: '24.5 Maxwell denklemleri, yer değiştirme akımı ve elektromanyetik dalga',
    tagline: 'Kondansatörden “geçen” akım ve ışık hızında yayılan alan',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Kondansatör (100 nF)', 'Şönt direnç (100 Ω)', 'Osiloskop'],
    goals: ['Maxwell denklemlerini integral biçimde yazıp her birini yorumlamak', 'Yer değiştirme akımını i = C·dv/dt olarak devrede ölçmek', 'Dalga hızı, dalga boyu ve karakteristik empedansı hesaplamak', 'Devre teorisinin (toplu parametre) hangi koşulda geçerli olduğunu söylemek'],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 1000, amplitude: 5, offset: 0 }, -11, 0, 1);
      const c = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, -4, -4);
      const r = L.add('resistor', { resistance: 100 }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.0005, vDiv1: 2, vDiv2: 0.2 }, 4, 8);
      c.label = 'C';
      r.label = 'R_şönt';
      L.wire(L.T(g, 'Çıkış'), L.T(c, 0), 'red');
      L.wire(L.T(c, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('CH1: kaynak gerilimi · CH2: v_R = 100 Ω · i (kondansatörden geçen akım)', 0, -8);
      return L.c;
    },
    setupText: '1 kHz, 5 V tepe sinüs → **C = 100 nF** → **R_şönt = 100 Ω**. Şönt direnç akımı gerilime çevirir: CH2’de okunan her 100 mV, 1 mA demektir. CH1 jeneratör çıkışını gösteriyor.',
    steps: [
      { kind: 'calc', text: 'f = 1 kHz, C = 100 nF, V_m = 5 V. Dirençler ihmal edilirse yer değiştirme akımının tepe değeri I_d = ωC·V_m kaç **mA**?', unit: 'mA', answer: ID5, tol: 0.03, why: `I_d = 2π · 1000 · 10⁻⁷ · 5 ≈ ${fmt(ID5)} mA. (X_C ≈ ${fmt(XC5, 0)} Ω yanında 150 Ω’luk toplam direnç akımı yalnızca %0,4 azaltır.)` },
      { kind: 'measure', text: 'Osiloskopta CH2’nin tepe değerini oku ve 100 Ω’a böl: akımın tepe değeri kaç **mA**?', unit: 'mA', answer: (x) => idPeak(x), tol: 0.05, abs: 0.05, why: 'Plakalar arasında hiçbir yük geçmediği halde tellerde bu akım ölçülür: süreklilik, aradaki ∂D/∂t ile sağlanır.' },
      { kind: 'measure', text: 'CH2 (akım), CH1’den (gerilim) kaç **derece** önde?', unit: '°', answer: (x) => phaseDeg(x, first(x, 'scope'), fgen(x).props.freq) ?? 0, tol: 0.05, abs: 3, why: `i = C·dv/dt: sinüsün türevi kosinüs. Şönt direnç yüzünden 90° değil, arctan(X_C/100) ≈ ${fmt((Math.atan(XC5 / 100) * 180) / Math.PI, 1)}° ölçülür.` },
      { kind: 'predict', text: 'Jeneratör yerine 5 V’luk bir **DC** kaynak bağlansaydı kararlı halde akım ne olurdu?', options: ['Aynı kalırdı', 'Sıfır: dD/dt = 0', 'Sonsuz', '5 V / 100 Ω = 50 mA'], answer: 1, why: 'Yer değiştirme akımı alanın **değişim hızıyla** orantılıdır; sabit alanda akım yoktur. Kondansatörün DC’yi geçirmemesinin alan teorisindeki karşılığı budur.' },
      { text: 'Yalnızca **jeneratör frekansını** değiştirerek yer değiştirme akımının tepe değerini **6,2 mA ± %5** yap.', hint: 'I_d = ωC·V_m frekansla doğru orantılı: akımı iki katına çıkarmak için f ≈ 2 kHz.', check: (x) => { const i = idPeak(x); return i >= 5.89 && i <= 6.51 && byLabel(x, 'C').props.capacitance === 0.1 && byLabel(x, 'R_şönt').props.resistance === 100 && fgen(x).props.amplitude === 5; }, why: 'dD/dt iki katına çıktı, akım da. Frekans yükseldikçe kondansatör “daha iyi iletir”: X_C = 1/(ωC).' },
      { kind: 'calc', text: 'Wi-Fi 2,4 GHz’de çalışır. Boşluktaki dalga boyu kaç **cm**? (c = 3 × 10⁸ m/s)', unit: 'cm', answer: (C_LIGHT / 2.4e9) * 100, tol: 0.02, why: 'λ = c/f = 3·10⁸ / 2,4·10⁹ = 0,125 m = 12,5 cm. Çeyrek dalga anten ≈ 3,1 cm. Aynı hesap 1 kHz için 300 km verir: bu derste devre teorisinin yetmesinin nedeni.' },
      { kind: 'calc', text: 'Bir koaksiyel kabloda L′ = 250 nH/m, C′ = 100 pF/m. Karakteristik empedans Z₀ kaç Ω?', unit: 'Ω', answer: Math.sqrt(250e-9 / 100e-12), tol: 0.02, why: 'Z₀ = √(L′/C′) = √(2500) = 50 Ω. Dalga hızı v = 1/√(L′C′) = 2 × 10⁸ m/s (ışık hızının 2/3’ü). Hat, Z₀’a eşit yükle sonlandırılmazsa dalga yansır.' },
    ],
    quiz: [
      { q: 'Maxwell’in Ampère yasasına eklediği terim hangisidir?', options: ['−∂B/∂t', '∂D/∂t (yer değiştirme akımı yoğunluğu)', 'ρ/ε', 'σE'], answer: 1, explain: '∇ × H = J + ∂D/∂t.' },
      { q: '100 MHz FM yayınının boşluktaki dalga boyu?', options: ['30 cm', '3 m', '30 m', '300 m'], answer: 1, explain: 'λ = 3·10⁸ / 10⁸ = 3 m.' },
      { q: 'Düzlem dalgada E, H ve yayılma yönü birbirine göre nasıldır?', options: ['Üçü de paralel', 'E ∥ H, ikisi yayılmaya dik', 'Üçü de birbirine dik', 'E yayılma yönünde, H dik'], answer: 2, explain: 'Enine (TEM) dalga: E × H yayılma yönünü verir (Poynting vektörü).' },
      { q: 'ε_r = 4 olan (μ_r = 1) bir dielektrikte dalga hızı?', options: ['3 × 10⁸ m/s', '1,5 × 10⁸ m/s', '0,75 × 10⁸ m/s', '6 × 10⁸ m/s'], answer: 1, explain: 'v = c/√ε_r = c/2.' },
    ],
    summary: ['Maxwell: iki Gauss yasası, Faraday ve Ampère–Maxwell; ∂D/∂t terimi süreklilik sağlar.', 'Yer değiştirme akımı I_d = C·dv/dt; sinüste ωC·V_m, gerilimden 90° önde.', 'c = 1/√(μ₀ε₀), λ = c/f, η₀ ≈ 377 Ω; hatta Z₀ = √(L′/C′).', 'Devre boyutu ≪ λ ise toplu parametreli devre teorisi (ve bu simülatör) geçerlidir.'],
  },
];
