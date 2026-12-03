// Seviye 16 — AC devre analizi ve güç (üniversite)
// Fazör ve empedans, rezonans ve Q, aktif/reaktif/görünür güç, güç faktörü düzeltme, trafo ve üç faz.
import { lab, first, comps, meter, plot, sketch, sym, byLabel, ARROW_DEF } from './kit.js';

const GEN_R = 50;
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const deg = (r) => (r * 180) / Math.PI;

/**
 * Osiloskop kaydından f frekanslı bileşenin genliği ve fazı (son tam periyotlar üzerinde
 * en küçük kareler / Fourier katsayısı). Dönen faz radyan, sin referanslı.
 */
export function scopeFit(x, scope, ch, f) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 8) return null;
  const T = 1 / f;
  const t1 = buf[buf.length - 1][0];
  const n = Math.floor((t1 - buf[0][0]) / T);
  if (n < 1) return null;
  const t0 = t1 - n * T;
  let a = 0;
  let b = 0;
  let dc = 0;
  for (let i = 1; i < buf.length; i++) {
    const [ta, va] = [buf[i - 1][0], buf[i - 1][ch]];
    const [tb, vb] = [buf[i][0], buf[i][ch]];
    if (ta < t0 || va == null || vb == null) continue;
    const dt = tb - ta;
    const w = 2 * Math.PI * f;
    a += ((va * Math.sin(w * ta) + vb * Math.sin(w * tb)) / 2) * dt;
    b += ((va * Math.cos(w * ta) + vb * Math.cos(w * tb)) / 2) * dt;
    dc += ((va + vb) / 2) * dt;
  }
  const span = n * T;
  a *= 2 / span;
  b *= 2 / span;
  return { amp: Math.hypot(a, b), phase: Math.atan2(b, a), dc: dc / span };
}

/** CH2’nin CH1’e göre faz farkı (derece, CH2 öndeyse pozitif) */
export function phaseDeg(x, scope, f) {
  const p1 = scopeFit(x, scope, 1, f);
  const p2 = scopeFit(x, scope, 2, f);
  if (!p1 || !p2) return null;
  let d = deg(p2.phase - p1.phase);
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** Ortalama güç: CH1 gerilimi × akım (CH2 / R_şönt), son tam periyotlar üzerinde zaman ortalaması */
export function avgPower(x, scope, f, rShunt) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 8) return null;
  const T = 1 / f;
  const t1 = buf[buf.length - 1][0];
  const n = Math.floor((t1 - buf[0][0]) / T);
  if (n < 1) return null;
  const t0 = t1 - n * T;
  let e = 0;
  for (let i = 1; i < buf.length; i++) {
    if (buf[i - 1][0] < t0) continue;
    const pa = buf[i - 1][1] * (buf[i - 1][2] / rShunt);
    const pb = buf[i][1] * (buf[i][2] / rShunt);
    e += ((pa + pb) / 2) * (buf[i][0] - buf[i - 1][0]);
  }
  return e / (n * T);
}

const mm = (x, label) => {
  const m = comps(x, 'multimeter').find((c) => c.label === label);
  return m ? x.sim.result?.comp.get(m.id)?.reading?.value ?? 0 : meter(x, 'vac') ?? 0;
};
const fgen = (x) => first(x, 'funcgen');

// 16.1: R = 1 kΩ (+50 Ω jeneratör), C = 1 µF, f = 100 Hz
const R1 = 1000 + GEN_R;
const XC1 = 1 / (2 * Math.PI * 100 * 1e-6);
const TH1 = deg(Math.atan(XC1 / R1));
// 16.2: R = 100 Ω, L = 100 mH (1 Ω), C = 1 µF
const RT2 = 100 + GEN_R + 1;
const F02 = 1 / (2 * Math.PI * Math.sqrt(0.1 * 1e-6));
const Q2 = Math.sqrt(0.1 / 1e-6) / RT2;
// 16.3: 12 V, 50 Hz, R = 10 Ω, L = 50 mH (+ sargı 0,5 Ω), kaynak iç direnci 0,2 Ω
const XL3 = 2 * Math.PI * 50 * 0.05;
const RT3 = 10 + 0.5 + 0.2;
const Z3 = Math.hypot(RT3, XL3);
const I3 = 12 / Z3;
// 16.4: 12 V, 50 Hz, yük R = 20 Ω + L = 100 mH (sargı 0,5 Ω)
const W = 2 * Math.PI * 50;
const RL4 = 20.5;
const XL4 = W * 0.1;
const B4 = XL4 / (RL4 * RL4 + XL4 * XL4);
const CPF = (B4 / W) * 1e6; // µF
const PF4 = RL4 / Math.hypot(RL4, XL4);

const triangle = sketch(
  `${ARROW_DEF}<path class="sk-s" d="M40 140 H300 V40 Z"/>${sym.text(170, 160, 'P (W) — aktif güç')}${sym.text(312, 95, 'Q (VAr)', 'sk-t', 'start')}${sym.text(150, 78, 'S (VA)', 'sk-t', 'end')}${sym.text(85, 132, 'φ', 'sk-p')}`,
  400,
  170,
);

export const L16 = [
  // ------------------------------------------------------------------ 16.1
  {
    id: 'l16-fazor',
    level: 16,
    title: '16.1 Fazör ve empedans',
    tagline: 'Sinüsü döner bir vektörle göster',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Kondansatör', 'Direnç', 'Osiloskop', 'Multimetre'],
    goals: ['Sinüzoidal kararlı halde fazör gösterimini kullanmak', 'R, L, C empedanslarını karmaşık sayıyla yazmak', 'Akım ile gerilim arasındaki faz farkını osiloskopta ölçmek'],
    theory: [
      { h: 'Fazör' },
      { p: 'Doğrusal bir devre tek frekanslı sinüsle sürülürse kararlı halde **tüm** akım ve gerilimler aynı frekansta sinüs olur; yalnızca genlik ve faz değişir. Bu yüzden v(t) = V_m·cos(ωt + θ) yerine yalnızca karmaşık sayı **V = V_m∠θ** (fazör) yazılır. Türev jω ile çarpmaya dönüşür, diferansiyel denklemler karmaşık cebire iner.' },
      { table: { head: ['Eleman', 'Empedans Z', 'Akım–gerilim faz ilişkisi'], rows: [['Direnç', 'R', 'Aynı fazda'], ['Bobin', 'jωL', 'Gerilim akımdan 90° önde (ELI)'], ['Kondansatör', '1/(jωC) = −j/(ωC)', 'Akım gerilimden 90° önde (ICE)']] } },
      { formula: 'Seri RC:  Z = R − j·X_C,   |Z| = √(R² + X_C²),   θ = −arctan(X_C / R)', where: 'X_C = 1/(ωC). Akım gerilimden θ kadar öndedir.' },
      { fig: sketch(`${ARROW_DEF}${sym.arrow(60, 120, 330, 120, '')}${sym.text(330, 138, 'Re')}${sym.arrow(60, 160, 60, 20, '')}${sym.text(48, 24, 'Im', 'sk-t', 'end')}<path class="sk-a" d="M60 120 L230 120" marker-end="url(#ar)"/>${sym.text(145, 112, 'V_R (akımla aynı fazda)', 'sk-al')}<path class="sk-a" d="M230 120 L230 165" marker-end="url(#ar)"/>${sym.text(238, 150, '−jX_C·I', 'sk-al', 'start')}<path class="sk-a" d="M60 120 L230 165" marker-end="url(#ar)"/>${sym.text(120, 160, 'V (kaynak)', 'sk-al')}`, 380, 180), caption: 'Seri RC fazör diyagramı: kaynak gerilimi, V_R’den θ kadar geride; yani akım kaynak geriliminden öndedir.' },
      { p: `Bu devrede f = 100 Hz, C = 1 µF → X_C ≈ ${fmt(XC1, 0)} Ω; R_toplam = 1050 Ω → |Z| ≈ ${fmt(Math.hypot(R1, XC1), 0)} Ω, θ ≈ ${fmt(TH1, 1)}°.` },
      { box: 'tip', text: 'Osiloskopta faz farkı: iki dalganın aynı yöndeki sıfır geçişleri arasındaki süre Δt ölçülür, φ = 360° · Δt / T. Akımı görmek için direnç gerilimine bakılır (v_R = R·i).' },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 100, amplitude: 5 }, -11, 0, 1);
      const c = L.add('capacitor', { capacitance: 1, kind: 'film' }, -4, -4);
      const r = L.add('resistor', { resistance: 1000 }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 2 }, 4, 8);
      const m = L.add('multimeter', { mode: 'vac' }, 9, 0);
      c.label = 'C';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(c, 0), 'red');
      L.wire(L.T(c, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.note('CH1: jeneratör çıkışı · CH2: v_R (akımla aynı fazda)', 0, -8);
      return L.c;
    },
    setupText: '100 Hz, 5 V tepe sinüs → **C = 1 µF** → **R = 1 kΩ**. CH1 jeneratör çıkışını, CH2 direnç gerilimini (akımı) gösteriyor; multimetre V_R’nin RMS değerini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'f = 100 Hz’de X_C = 1/(2πfC) kaç Ω?', unit: 'Ω', answer: XC1, tol: 0.02, why: `1 / (2π · 100 · 10⁻⁶) ≈ ${fmt(XC1, 0)} Ω.` },
      { kind: 'calc', text: 'Akım, kaynak geriliminden kaç **derece** önde? (R_toplam = 1050 Ω)', unit: '°', answer: TH1, tol: 0.03, why: `θ = arctan(X_C / R) = arctan(${fmt(XC1, 0)} / 1050) ≈ ${fmt(TH1, 1)}°.` },
      { kind: 'measure', text: 'Osiloskopta CH2’nin CH1’den önde olduğu faz farkını ölç (derece).', unit: '°', answer: (x) => phaseDeg(x, first(x, 'scope'), fgen(x).props.freq) ?? 0, tol: 0.06, abs: 2, why: 'Δt · 360° / T. CH2 tepesi CH1 tepesinden önce gelir: kapasitif devrede akım öndedir.' },
      { kind: 'measure', text: 'Multimetredeki V_R (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_R (RMS)'), tol: 0.03, abs: 0.02, why: `I_rms = (5/√2) / |Z| ≈ ${fmt((5 / Math.SQRT2 / Math.hypot(R1, XC1)) * 1000)} mA → V_R = 1000 · I ≈ ${fmt(((5 / Math.SQRT2) * 1000) / Math.hypot(R1, XC1))} V. Tepe değer değil, RMS!` },
      { text: 'Yalnızca **jeneratör frekansını** değiştirerek faz farkını **45° ± 3°** yap.', hint: 'θ = 45° ⇔ X_C = R_toplam ⇔ f = 1/(2π·1050·1 µF) ≈ 152 Hz.', check: (x) => { const f = fgen(x).props.freq; const th = deg(Math.atan(1 / (2 * Math.PI * f * byLabel(x, 'C').props.capacitance * 1e-6) / (byLabel(x, 'R').props.resistance + GEN_R))); return Math.abs(th - 45) <= 3 && byLabel(x, 'C').props.capacitance === 1; }, why: 'Bu frekans aynı zamanda RC filtresinin **köşe (−3 dB) frekansıdır**: |V_R| = V/√2.' },
    ],
    quiz: [
      { q: 'L = 10 mH, f = 1 kHz. Bobinin empedansı?', options: ['10 Ω', 'j62,8 Ω', '−j62,8 Ω', '62,8 kΩ'], answer: 1, explain: 'jωL = j·2π·1000·0,01 ≈ j62,8 Ω.' },
      { q: 'Saf kapasitif devrede akım gerilime göre?', options: ['90° geride', '90° önde', 'Aynı fazda', '180° ters'], answer: 1, explain: 'i = C·dv/dt: sinüsün türevi kosinüs, 90° önde.' },
      { q: 'Z = 30 + j40 Ω. |Z| ve açı?', options: ['70 Ω, 45°', '50 Ω, 53,1°', '50 Ω, 36,9°', '10 Ω, 53,1°'], answer: 1, explain: '√(900 + 1600) = 50; arctan(40/30) ≈ 53,1° (endüktif).' },
    ],
    summary: ['Tek frekanslı kararlı halde fazör: V = V_m∠θ; d/dt → jω.', 'Z_R = R, Z_L = jωL, Z_C = 1/(jωC).', 'Seri RC: akım önde, θ = arctan(X_C/R); X_C = R köşe frekansıdır.', 'Ölçü aletleri RMS gösterir: V_rms = V_m/√2.'],
  },

  // ------------------------------------------------------------------ 16.2
  {
    id: 'l16-rezonans',
    level: 16,
    title: '16.2 Rezonans, Q faktörü ve bant genişliği',
    tagline: 'X_L = X_C olduğunda',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Direnç', 'Bobin (100 mH)', 'Kondansatör (1 µF)', 'Multimetre'],
    goals: ['Seri rezonans frekansını hesaplayıp bulmak', 'Kalite faktörü Q ve bant genişliği ilişkisini kullanmak', 'Rezonansta reaktif elemanlar üzerindeki gerilim büyümesini açıklamak'],
    theory: [
      { h: 'Seri rezonans' },
      { formula: 'Z = R + j(ωL − 1/ωC)   →   X_L = X_C  ⇔  ω₀ = 1/√(LC)', where: 'Rezonansta empedans saf dirençtir ve en küçüktür; akım en büyüktür, gerilim ile akım aynı fazdadır.' },
      { formula: 'Q = ω₀L / R = (1/R)·√(L/C)      BW = f₀ / Q      f₁,₂ ≈ f₀ ∓ BW/2', where: 'BW: akımın en büyük değerin 1/√2’sine düştüğü iki frekans arası (−3 dB bant genişliği).' },
      { fig: plot({ series: [1, 3, 8].map((q) => ({ pts: Array.from({ length: 161 }, (_, i) => { const u = 10 ** (-1 + i / 80); return [Math.log10(u), 1 / Math.sqrt(1 + q * q * (u - 1 / u) ** 2)]; }), label: `Q = ${q}` })), x0: -1, x1: 1, y0: 0, y1: 1.05, xlabel: 'log₁₀ (f / f₀)', ylabel: 'I / I_max', hlines: [{ y: 0.707, label: '1/√2' }], vlines: [{ x: 0, label: 'f₀' }] }), caption: 'Normalize akım eğrisi: Q büyüdükçe tepe sivrileşir, bant daralır (seçicilik artar).' },
      { h: 'Gerilim büyümesi' },
      { p: 'Rezonansta bobin ve kondansatör gerilimleri birbirini götürür ama **ayrı ayrı** Q × V_kaynak kadardır. Q = 50 olan bir devrede 1 V’luk kaynak kondansatör üzerinde 50 V üretir: radyo alıcılarında seçicilik bu sayede elde edilir; güç sistemlerinde ise tehlikeli aşırı gerilimlere yol açabilir.' },
      { box: 'tip', text: 'Paralel LC’de durum tersidir: rezonansta empedans **en büyüktür** (ideal durumda sonsuz) ve kaynaktan çekilen akım en küçüktür. Bu yapı “tank devresi” olarak osilatörlerde kullanılır.' },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 200, amplitude: 5 }, -11, 0, 1);
      const ind = L.add('inductor', { inductance: 100, resistance: 1 }, -5, -4);
      const c = L.add('capacitor', { capacitance: 1, kind: 'film' }, 1, -4);
      const r = L.add('resistor', { resistance: 100 }, 6, 0, 1);
      const m = L.add('multimeter', { mode: 'vac' }, 10, 0);
      const mc = L.add('multimeter', { mode: 'vac' }, 1, -9);
      ind.label = 'L';
      c.label = 'C';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      mc.label = 'V_C (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.wire(L.T(mc, 0), L.T(c, 0), 'green');
      L.wire(L.T(mc, 1), L.T(c, 1), 'green');
      L.note('V_R ∝ akım · V_C: kondansatör gerilimi', 0, 7);
      return L.c;
    },
    setupText: 'Sinüs jeneratörü (5 V tepe, şu an **200 Hz**) → **L = 100 mH** → **C = 1 µF** → **R = 100 Ω**. Multimetreler akımı (V_R) ve kondansatör gerilimini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Rezonans frekansı f₀ kaç **Hz**?', unit: 'Hz', answer: F02, tol: 0.02, why: `1 / (2π√(0,1 · 10⁻⁶)) ≈ ${fmt(F02, 0)} Hz.` },
      { kind: 'calc', text: 'Q = (1/R_toplam)·√(L/C) kaç? (R_toplam = 100 + 50 + 1 Ω)', unit: '', answer: Q2, tol: 0.03, why: `√(10⁵) / 151 ≈ ${fmt(Q2)}; BW = f₀/Q ≈ ${fmt(F02 / Q2, 0)} Hz.` },
      { kind: 'measure', text: '200 Hz’de V_R (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_R (RMS)'), tol: 0.05, abs: 0.02, why: 'Rezonansın çok altında: kondansatörün reaktansı baskın, akım küçük.' },
      { text: 'Jeneratör frekansını **rezonansa** ayarla: V_R en büyük değerinin en az %97’si olsun.', hint: `f₀ ≈ ${Math.round(F02)} Hz.`, check: (x) => { const f = fgen(x).props.freq; const XL = 2 * Math.PI * f * 0.1; const XC = 1 / (2 * Math.PI * f * byLabel(x, 'C').props.capacitance * 1e-6); return Math.abs(XL - XC) / RT2 <= 0.25 && byLabel(x, 'C').props.capacitance === 1; }, why: 'X_L = X_C: empedans yalnızca R_toplam; akım en büyük ve kaynakla aynı fazda.' },
      { kind: 'measure', text: 'Rezonansta kondansatör gerilimi V_C (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_C (RMS)'), tol: 0.06, abs: 0.05, why: `≈ Q × V_kaynak,rms = ${fmt(Q2)} × 3,54 ≈ ${fmt(Q2 * 3.54, 1)} V: kaynaktan büyük!` },
      { kind: 'predict', text: 'R = 10 Ω yapılırsa (R_toplam = 61 Ω) tepe nasıl değişir?', options: ['Daha geniş ve alçak', 'Daha sivri ve yüksek; bant daralır', 'Değişmez'], answer: 1, why: 'Q = 316/61 ≈ 5,2: seçicilik artar, V_C ≈ 18 V olur.' },
    ],
    quiz: [
      { q: 'L = 1 mH, C = 1 nF. f₀?', options: ['≈ 5 kHz', '≈ 159 kHz', '≈ 1 MHz', '≈ 31,6 kHz'], answer: 1, explain: '1/(2π√10⁻¹²) = 10⁶/2π ≈ 159 kHz.' },
      { q: 'f₀ = 10 kHz, Q = 20. Bant genişliği?', options: ['200 kHz', '500 Hz', '2 kHz', '20 Hz'], answer: 1, explain: 'BW = f₀/Q.' },
      { q: 'Seri rezonansta devrenin empedansı?', options: ['Sonsuz', 'Sıfır', 'Yalnızca R (en küçük)', 'Yalnızca X_L'], answer: 2, explain: 'Reaktanslar birbirini götürür.' },
    ],
    summary: ['ω₀ = 1/√(LC): X_L = X_C, Z = R (seri), akım en büyük.', 'Q = ω₀L/R; BW = f₀/Q.', 'Rezonansta V_L = V_C = Q·V: gerilim büyümesi.', 'Paralel rezonansta empedans en büyüktür.'],
  },

  // ------------------------------------------------------------------ 16.3
  {
    id: 'l16-guc',
    level: 16,
    title: '16.3 Aktif, reaktif ve görünür güç',
    tagline: 'P, Q, S ve güç üçgeni',
    duration: '30 dk',
    parts: ['AC kaynak (12 V, 50 Hz)', 'Direnç (10 Ω)', 'Bobin (50 mH)', 'Osiloskop', 'Multimetre'],
    goals: ['Anlık gücün ortalamasını (aktif güç) hesaplamak', 'Reaktif ve görünür gücü, güç faktörünü bulmak', 'Karmaşık güç S = V·I* ile güç üçgenini kurmak'],
    theory: [
      { h: 'Anlık ve ortalama güç' },
      { p: 'v(t) = √2·V·cos ωt, i(t) = √2·I·cos(ωt − φ) için anlık güç p(t) = V·I·cos φ + V·I·cos(2ωt − φ). İkinci terimin ortalaması sıfırdır; enerji kaynakla bobin/kondansatör arasında **gidip gelir**. Ortalama değer **aktif güçtür**.' },
      { formula: 'P = V·I·cos φ  [W]      Q = V·I·sin φ  [VAr]      S = V·I = √(P² + Q²)  [VA]      pf = cos φ = P / S', where: 'V, I: RMS değerler. φ: gerilim ile akım arasındaki açı = empedansın açısı.' },
      { fig: triangle, caption: 'Güç üçgeni. Karmaşık güç S = V·I* = P + jQ. Endüktif yükte Q > 0 (akım geride).' },
      { p: `Bu devrede R_toplam ≈ ${fmt(RT3, 1)} Ω (yük 10 Ω + sargı 0,5 Ω + kaynak 0,2 Ω), X_L = 2π·50·0,05 ≈ ${fmt(XL3, 1)} Ω → |Z| ≈ ${fmt(Z3, 1)} Ω, I ≈ ${fmt(I3 * 1000, 0)} mA, pf ≈ ${fmt(RT3 / Z3, 3)}.` },
      { box: 'tip', text: 'Elektrik sayacı (aktif) kWh’i sayar ama hatlar ve trafolar **görünür akımı** taşımak zorundadır. Bu yüzden sanayide düşük güç faktörü cezalandırılır (reaktif enerji bedeli).' },
      { box: 'mistake', text: 'P = V·I yazmak yalnızca saf dirençte (cos φ = 1) doğrudur. Motor gibi endüktif yüklerde V·I, görünür güçtür.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: 12, freq: 50 }, -11, 0, 1);
      const ind = L.add('inductor', { inductance: 50, resistance: 0.5 }, -4, -4);
      const r = L.add('resistor', { resistance: 10, ratedPower: 10, kind: 'wire' }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 5, vDiv2: 5 }, 4, 8);
      const m = L.add('multimeter', { mode: 'vac' }, 9, 0);
      ind.label = 'L';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      L.wire(L.T(s, 'L'), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(s, 'N'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(s, 'L'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(s, 'N'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.note('Endüktif yük: R = 10 Ω + L = 50 mH', 0, -8);
      return L.c;
    },
    setupText: '12 V, 50 Hz AC kaynak → **L = 50 mH** → **R = 10 Ω**. Multimetre direnç gerilimini (RMS) ölçüyor: I = V_R / 10 Ω.',
    steps: [
      { kind: 'measure', text: 'V_R (RMS) kaç volt?', unit: 'V', answer: (x) => mm(x, 'V_R (RMS)'), tol: 0.03, abs: 0.02, why: `I ≈ ${fmt(I3 * 1000, 0)} mA → V_R ≈ ${fmt(I3 * 10)} V.` },
      { kind: 'calc', text: 'Güç faktörü cos φ = R_toplam / |Z| kaç?', unit: '', answer: RT3 / Z3, tol: 0.03, why: `${fmt(RT3, 1)} / ${fmt(Z3, 1)} ≈ ${fmt(RT3 / Z3, 3)}; φ ≈ ${fmt(deg(Math.atan(XL3 / RT3)), 1)}° (akım geride).` },
      { kind: 'calc', text: 'Kaynağın verdiği görünür güç S = V·I kaç **VA**?', unit: 'VA', answer: 12 * I3, tol: 0.03, why: `12 × ${fmt(I3, 3)} ≈ ${fmt(12 * I3)} VA.` },
      { kind: 'calc', text: 'Yükün aktif gücü P = I²·(R + R_sargı) kaç **W**? (10,5 Ω)', unit: 'W', answer: I3 * I3 * 10.5, tol: 0.03, why: `${fmt(I3, 3)}² × 10,5 ≈ ${fmt(I3 * I3 * 10.5)} W. Bobinin ideal kısmı ortalamada güç çekmez.` },
      { kind: 'measure', text: 'Osiloskop kaydından anlık gücün ortalaması p = v(t)·i(t) kaç W? (CH1 = v, CH2 / 10 Ω = i)', unit: 'W', answer: (x) => avgPower(x, first(x, 'scope'), 50, 10) ?? 0, tol: 0.06, abs: 0.05, why: 'p(t) = v(t)·i(t)’nin ortalaması P’dir; cos(2ωt) terimi ortalamada kaybolur.' },
      { text: 'Yalnızca **R**’yi değiştirerek güç faktörünü **≥ 0,9** yap.', hint: 'cos φ ≥ 0,9 ⇔ R_toplam ≥ 2,07·X_L ≈ 32,5 Ω → R ≈ 33 Ω. Direnç büyüdükçe akım ve güç azalır; pf düzeltmenin doğru yolu 16.4’te.', check: (x) => { const R = byLabel(x, 'R').props.resistance + 0.7; return R / Math.hypot(R, XL3) >= 0.9; }, why: 'Bu yalnızca bir hesap alıştırması: gerçek yükün direnci değiştirilemez, pf kondansatörle düzeltilir.' },
    ],
    quiz: [
      { q: 'V = 230 V, I = 5 A, cos φ = 0,8. P ve Q?', options: ['1150 W, 0 VAr', '920 W, 690 VAr', '690 W, 920 VAr', '1150 W, 920 VAr'], answer: 1, explain: 'S = 1150 VA; P = 920 W; Q = 1150·0,6 = 690 VAr.' },
      { q: 'Saf bobinin çektiği ortalama güç?', options: ['V·I', 'Sıfır', 'V²/X_L', 'I²·X_L watt'], answer: 1, explain: 'Enerji depolanıp geri verilir; P = 0, yalnızca Q.' },
      { q: 'Görünür gücün birimi?', options: ['W', 'VAr', 'VA', 'Wh'], answer: 2, explain: 'S = V·I [VA].' },
    ],
    summary: ['P = VI cos φ (W), Q = VI sin φ (VAr), S = VI (VA), S² = P² + Q².', 'pf = cos φ = P/S; endüktif yükte akım geride.', 'Anlık gücün ortalaması aktif güçtür.'],
  },

  // ------------------------------------------------------------------ 16.4
  {
    id: 'l16-pf',
    level: 16,
    title: '16.4 Güç faktörü düzeltme',
    tagline: 'Paralel kondansatörle reaktif gücü yerinde üret',
    duration: '30 dk',
    parts: ['AC kaynak (12 V, 50 Hz)', 'Endüktif yük (R + L)', 'Kondansatör', 'Anahtar', 'Şönt (1 Ω)', 'Multimetre'],
    goals: ['Endüktif yükün reaktif gücünü hesaplamak', 'Hedef güç faktörü için gerekli kondansatörü bulmak', 'Düzeltmenin kaynak akımını azalttığını, yükün gücünü değiştirmediğini ölçmek'],
    theory: [
      { h: 'Fikir' },
      { p: 'Endüktif yük Q_L kadar reaktif güç çeker. Yüke **paralel** bir kondansatör −Q_C üretir. Q_C = Q_L olursa kaynak yalnızca aktif güç P’yi sağlar: akımı en küçük olur. Yükün kendi akımı ve gücü değişmez.' },
      { formula: 'Q_C = P · (tan φ₁ − tan φ₂)      C = Q_C / (ω · V²)', where: 'φ₁: düzeltme öncesi, φ₂: hedef açı. pf = 1 için tan φ₂ = 0.' },
      { formula: 'Admitansla:  Y_yük = 1/(R + jX_L) = G − jB   →   ω·C = B', where: `R = 20,5 Ω, X_L ≈ ${fmt(XL4, 1)} Ω → B ≈ ${fmt(B4 * 1000, 2)} mS → C ≈ ${fmt(CPF, 1)} µF.` },
      { table: { head: ['', 'Düzeltme öncesi', 'pf = 1'], rows: [['Güç faktörü', fmt(PF4, 3), '1,000'], ['Kaynak akımı', `${fmt((12 / Math.hypot(RL4, XL4)) * 1000, 0)} mA`, `${fmt(((12 * RL4) / (RL4 * RL4 + XL4 * XL4)) * 1000, 0)} mA`], ['Aktif güç', 'aynı', 'aynı']] } },
      { box: 'tip', text: 'Gereğinden büyük kondansatör (aşırı kompanzasyon) pf’yi kapasitif tarafa geçirir ve akım yeniden artar. Sanayide kademeli otomatik kompanzasyon panoları kullanılır.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: 12, freq: 50 }, -12, 0, 1);
      const sh = L.add('resistor', { resistance: 1, ratedPower: 1, kind: 'wire' }, -8, -5);
      const ind = L.add('inductor', { inductance: 100, resistance: 0.5 }, 1, -5);
      const r = L.add('resistor', { resistance: 20, ratedPower: 10, kind: 'wire' }, 6, 0, 1);
      const sw = L.add('switch', { closed: false }, -3, -1, 1);
      const c = L.add('capacitor', { capacitance: 10, kind: 'film', ratedVoltage: 63 }, -3, 4, 1);
      const m = L.add('multimeter', { mode: 'vac' }, -8, -9);
      sh.label = 'Şönt 1 Ω';
      ind.label = 'L';
      r.label = 'R';
      sw.label = 'Kompanzasyon';
      c.label = 'C_pf';
      m.label = 'Kaynak akımı (V/1 Ω)';
      L.wire(L.T(s, 'L'), L.T(sh, 0), 'red');
      L.wire(L.T(sh, 1), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(s, 'N'), 'black');
      L.wire(L.T(sh, 1), L.T(sw, 0), 'red');
      L.wire(L.T(sw, 1), L.T(c, 0), 'red');
      L.wire(L.T(c, 1), L.T(s, 'N'), 'black');
      L.wire(L.T(m, 0), L.T(sh, 0), 'blue');
      L.wire(L.T(m, 1), L.T(sh, 1), 'blue');
      L.note('Kaynak → şönt → [yük (L + R) ‖ anahtar + C]', 0, 8);
      return L.c;
    },
    setupText: '12 V, 50 Hz kaynak, endüktif yük (**L = 100 mH + R = 20 Ω**) ve anahtarı açık **C_pf = 10 µF** kompanzasyon kondansatörü. Multimetre 1 Ω şönt üzerinden kaynak akımını gösteriyor (1 mV = 1 mA).',
    steps: [
      { kind: 'measure', text: 'Düzeltme öncesi kaynak akımı (RMS) kaç **mA**?', unit: 'mA', answer: (x) => mm(x, 'Kaynak akımı (V/1 Ω)') * 1000, tol: 0.03, abs: 2, why: `≈ 12 / |21,7 + j31,4| ≈ ${fmt((12 / Math.hypot(RL4 + 1.2, XL4)) * 1000, 0)} mA (1 Ω şönt ve 0,2 Ω kaynak direnci dahil).` },
      { kind: 'calc', text: 'Yükün güç faktörü cos φ = R / |Z_yük| kaç? (R = 20,5 Ω, sargı dahil)', unit: '', answer: PF4, tol: 0.03, why: `20,5 / ${fmt(Math.hypot(RL4, XL4), 1)} ≈ ${fmt(PF4, 3)}: oldukça kötü.` },
      { kind: 'calc', text: 'pf = 1 için gereken kondansatör kaç **µF**?', unit: 'µF', answer: CPF, tol: 0.04, why: `C = B/ω = ${fmt(B4 * 1000, 2)} mS / 314,16 ≈ ${fmt(CPF, 1)} µF.` },
      { text: 'C_pf’yi hesapladığın değere ayarla ve **Kompanzasyon** anahtarını kapat. Kaynak akımı en az **%40** düşsün.', hint: `C_pf ≈ ${Math.round(CPF)} µF.`, check: (x) => { const c = byLabel(x, 'C_pf').props.capacitance; return first(x, 'switch').props.closed && c >= CPF * 0.85 && c <= CPF * 1.15; }, why: 'Kondansatör, bobinin ihtiyaç duyduğu reaktif akımı yerinde sağlıyor: kaynak ve hat yalnızca aktif akımı taşıyor.' },
      { kind: 'measure', text: 'Düzeltme sonrası kaynak akımı (RMS) kaç **mA**?', unit: 'mA', answer: (x) => mm(x, 'Kaynak akımı (V/1 Ω)') * 1000, tol: 0.05, abs: 3, why: `≈ V·G = 12 × ${fmt((RL4 / (RL4 * RL4 + XL4 * XL4)) * 1000, 1)} mS ≈ ${fmt(((12 * RL4) / (RL4 * RL4 + XL4 * XL4)) * 1000, 0)} mA. Yükün aktif gücü değişmedi!` },
      { kind: 'predict', text: 'C_pf = 200 µF yapılırsa kaynak akımı?', options: ['Daha da azalır', 'Yeniden artar (aşırı kompanzasyon, kapasitif pf)', 'Sıfır olur'], answer: 1, why: 'Fazla kondansatör kendi reaktif akımını kaynaktan çeker: pf kapasitif tarafta düşer.' },
    ],
    quiz: [
      { q: 'P = 10 kW, pf 0,6 (endüktif) → 1,0 için gereken Q_C?', options: ['6 kVAr', '8 kVAr', '13,3 kVAr', '10 kVAr'], answer: 2, explain: 'tan φ₁ = 0,8/0,6 = 1,333 → Q_C = 10 × 1,333 = 13,3 kVAr.' },
      { q: 'Kompanzasyon kondansatörü yüke nasıl bağlanır?', options: ['Seri', 'Paralel', 'Trafonun sekonderine seri', 'Toprağa'], answer: 1, explain: 'Paralel bağlantı yükün gerilimini ve gücünü değiştirmez.' },
      { q: 'pf düzeltme neyi azaltır?', options: ['Yükün aktif gücünü', 'Kaynaktan çekilen akımı ve hat kayıplarını', 'Şebeke frekansını', 'Yük gerilimini'], answer: 1, explain: 'Hat akımı küçülür: I²R kayıpları azalır.' },
    ],
    summary: ['Paralel C, endüktif yükün reaktif gücünü yerinde karşılar.', 'C = P(tan φ₁ − tan φ₂)/(ωV²) ya da ωC = B.', 'Kaynak akımı azalır, yükün P’si değişmez; aşırı kompanzasyondan kaçın.'],
  },

  // ------------------------------------------------------------------ 16.5
  {
    id: 'l16-trafo',
    level: 16,
    title: '16.5 Trafo, empedans yansıtma ve üç faz',
    tagline: 'Z_giriş = Z_yük / n²',
    duration: '35 dk',
    parts: ['AC kaynak', 'Kaynak direnci (40 Ω)', 'Transformatör', 'Yük (10 Ω)', 'Multimetre'],
    goals: ['İdeal trafo denklemlerini yazmak', 'Sekonder yükünün primere yansıyan empedansını hesaplamak', 'Trafo ile empedans uydurmayı ve üç fazlı sistemin temel ilişkilerini kullanmak'],
    theory: [
      { h: 'İdeal trafo' },
      { formula: 'V₂ / V₁ = n = N₂ / N₁      I₂ / I₁ = 1 / n      Z_giriş = Z_yük / n²', where: 'Güç korunur: V₁I₁ = V₂I₂. Gerçek trafoda sargı dirençleri, kaçak endüktans ve mıknatıslanma endüktansı (bu modelde 2 H) eklenir.' },
      { p: 'Trafo yalnızca gerilim değiştirmez, **empedansı n² ile ölçekler**. 40 Ω iç dirençli bir kaynaktan 10 Ω’luk yüke en çok gücü aktarmak için yük, primerden 40 Ω görünmelidir: n² = 10/40 → **n = 0,5** (2:1 düşürücü). Lambalı ses yükselteçlerinin çıkış trafoları bunu yapar.' },
      { h: 'Üç fazlı sistemler' },
      { p: 'Şebeke üç faz taşır: genlikleri eşit, aralarında 120° faz farkı olan üç sinüs. Dengeli yükte nötr akımı sıfırdır; aynı gücü taşımak için tek faza göre daha az iletken gerekir ve motorlar döner alan elde eder.' },
      { table: { head: ['Bağlantı', 'Hat gerilimi V_L', 'Hat akımı I_L'], rows: [['Yıldız (Y)', '√3 · V_faz (400 = √3 · 230)', 'I_faz'], ['Üçgen (Δ)', 'V_faz', '√3 · I_faz']] } },
      { formula: 'P_3φ = √3 · V_L · I_L · cos φ = 3 · V_faz · I_faz · cos φ', where: 'Dengeli üç fazlı sistem, faz başına tek fazlı eşdeğerle (bu dersteki gibi) çözülür.' },
      { box: 'mistake', text: 'Yıldız bağlı yükte hat gerilimini (400 V) faz empedansına uygulamak. Yıldızda her faz empedansı 230 V görür.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('acsource', { vrms: 12, freq: 50 }, -12, 0, 1);
      const rs = L.add('resistor', { resistance: 40, ratedPower: 5, kind: 'wire' }, -7, -4);
      const t = L.add('transformer', { ratio: 1 }, 0, 0);
      const rl = L.add('resistor', { resistance: 10, ratedPower: 5, kind: 'wire' }, 7, 0, 1);
      const m = L.add('multimeter', { mode: 'vac' }, 11, 0);
      rs.label = 'R_kaynak';
      rl.label = 'R_yük';
      m.label = 'V_yük (RMS)';
      L.wire(L.T(s, 'L'), L.T(rs, 0), 'red');
      L.wire(L.T(rs, 1), L.T(t, 'Primer 1'), 'red');
      L.wire(L.T(t, 'Primer 2'), L.T(s, 'N'), 'black');
      L.wire(L.T(t, 'Sekonder 1'), L.T(rl, 0), 'orange');
      L.wire(L.T(t, 'Sekonder 2'), L.T(rl, 1), 'black');
      L.wire(L.T(m, 0), L.T(rl, 0), 'blue');
      L.wire(L.T(m, 1), L.T(rl, 1), 'black');
      L.note('Kaynak: 12 V + 40 Ω iç direnç · Yük: 10 Ω', 0, 7);
      return L.c;
    },
    setupText: '12 V AC kaynak, **40 Ω** iç direnç (R_kaynak) → transformatör (şu an **1:1**) → **10 Ω** yük. Multimetre yük gerilimini gösteriyor.',
    steps: [
      { kind: 'measure', text: '1:1 trafoyla yük gerilimi (RMS) kaç V?', unit: 'V', answer: (x) => mm(x, 'V_yük (RMS)'), tol: 0.04, abs: 0.03, why: 'Yük doğrudan 40 Ω’a karşı: ≈ 12 · 10 / 50,9 ≈ 2,36 V (sargı dirençleri dahil). Güç ≈ 0,56 W.' },
      { kind: 'calc', text: 'Maksimum güç için gereken sarım oranı n = N₂/N₁?', unit: '', answer: 0.5, tol: 0.02, why: 'Z_giriş = 10 / n² = 40 → n = 0,5.' },
      { text: 'Trafonun oranını maksimum güç aktaracak değere ayarla.', hint: 'Trafoyu seç → Oran → 0,5.', check: (x) => first(x, 'transformer').props.ratio === 0.5, why: 'Primerden bakınca yük artık ~40 Ω görünüyor: R_L = R_th koşulu.' },
      { kind: 'measure', text: 'Şimdi yük gerilimi (RMS) kaç V?', unit: 'V', answer: (x) => mm(x, 'V_yük (RMS)'), tol: 0.04, abs: 0.03, why: 'Primerde ≈ 6 V, sekonderde ≈ 3 V → P ≈ 0,9 W: 1:1’e göre %60 daha fazla güç.' },
      { kind: 'calc', text: 'Yıldız bağlı dengeli bir yükte faz gerilimi 230 V. Hat gerilimi kaç V?', unit: 'V', answer: 230 * Math.sqrt(3), tol: 0.01, why: '√3 · 230 ≈ 398 V (şebekenin “400 V”u).' },
      { kind: 'calc', text: '400 V hat gerilimli üç fazlı motor 10 A hat akımı çekiyor, cos φ = 0,85. Aktif güç kaç **kW**?', unit: 'kW', answer: (Math.sqrt(3) * 400 * 10 * 0.85) / 1000, tol: 0.02, why: '√3 · 400 · 10 · 0,85 ≈ 5,89 kW.' },
    ],
    quiz: [
      { q: '230 V / 23 V trafonun sekonderine 10 Ω bağlı. Primerden görünen direnç?', options: ['100 Ω', '1 kΩ', '0,1 Ω', '10 Ω'], answer: 1, explain: 'n = 0,1 → 10 / 0,01 = 1000 Ω.' },
      { q: 'Üçgen bağlı yükte hat akımı ile faz akımı ilişkisi?', options: ['Eşit', 'I_L = √3 · I_faz', 'I_L = I_faz / √3', 'I_L = 3 · I_faz'], answer: 1, explain: 'Üçgende hat akımı iki faz akımının fazör farkıdır.' },
      { q: 'İdeal trafoda hangisi korunur?', options: ['Gerilim', 'Akım', 'Güç', 'Empedans'], answer: 2, explain: 'V₁I₁ = V₂I₂.' },
    ],
    summary: ['V₂/V₁ = n, I₂/I₁ = 1/n, Z_giriş = Z_yük/n².', 'Trafo ile empedans uydurma: n = √(R_L/R_s).', 'Üç faz: yıldızda V_L = √3 V_faz; P = √3 V_L I_L cos φ.', 'Dengeli üç faz, faz başına tek fazlı eşdeğerle çözülür.'],
  },
];
