// Seviye 23 — Lineer Sistem Teorisi: sinyaller ve sistemler (üniversite)
// DZD sistem, dürtü/adım cevabı ve konvolüsyon; Fourier serisi; transfer fonksiyonu, kutup–sıfır ve Bode;
// ikinci derece sistem (ζ, aşım, rezonans tepesi); örnekleme teoremi ve örtüşme.
import { lab, first, scopePP, plot, sketch, sym, byLabel, lastNum, codeOf, noError, ARROW_DEF } from './kit.js';
import { phaseDeg } from './l16.js';

export const GEN_R = 50; // Ω — sinyal jeneratörünün çıkış direnci
export const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const fgen = (x) => first(x, 'funcgen');
const scope = (x) => first(x, 'scope');
const pp = (x, ch) => scopePP(x, scope(x), ch) ?? 0;

/** Osiloskop belleğindeki (3 ekran) en yüksek değer */
function scopeMax(x, ch) {
  const buf = x.sim.states.get(scope(x)?.id)?.buf;
  if (!buf?.length) return 0;
  let hi = -Infinity;
  for (const s of buf) if (s[ch] != null && s[ch] > hi) hi = s[ch];
  return Number.isFinite(hi) ? hi : 0;
}
/** Multimetre (AC, RMS) okuması */
const vac = (x) => {
  const m = first(x, 'multimeter');
  return m ? x.sim.result?.comp.get(m.id)?.reading?.value ?? 0 : 0;
};

// ------------------------------------------------------------------ 23.1: RC, R = 1 kΩ (+50 Ω), C = 100 µF
const R1 = 1000;
const C1 = 100e-6;
export const TAU1 = (R1 + GEN_R) * C1; // 0,105 s
export const A1 = 5; // V — darbe yüksekliği
export const D1 = 0.01; // s — darbe genişliği (1 Hz, %1)
const SLOPE1 = A1 / TAU1; // V/s — adım cevabının başlangıç eğimi
export const PK1 = A1 * (1 - Math.exp(-D1 / TAU1)); // darbe sonundaki tam değer
const pulse = (x) => {
  const p = fgen(x).props;
  const width = (p.duty ?? 50) / 100 / p.freq;
  const high = p.offset + p.amplitude;
  const low = p.offset - p.amplitude;
  const tau = (byLabel(x, 'R').props.resistance + GEN_R) * byLabel(x, 'C').props.capacitance * 1e-6;
  return { width, high, low, area: (high - low) * width, peak: (high - low) * (1 - Math.exp(-width / tau)), square: p.waveform === 'square' };
};

// ------------------------------------------------------------------ 23.2: seri RLC bant geçiren (harmonik seçici)
const L2 = 0.1;
const RL2 = 1;
const C2 = 1e-6;
const R2 = 10;
const RT2 = R2 + GEN_R + RL2;
export const F02 = 1 / (2 * Math.PI * Math.sqrt(L2 * C2));
const F2SET = Math.round(F02 * 10) / 10; // 503,3 Hz
export const Q2 = Math.sqrt(L2 / C2) / RT2;
export const A2 = 5;
export const K2 = R2 / RT2;
const VS2 = (A2 / Math.SQRT2) * K2; // sinüste V_R (RMS)
const VSQ2 = VS2 * (4 / Math.PI);
const VTR2 = VS2 * (8 / Math.PI ** 2);
const onF0 = (x, n = 1) => Math.abs(fgen(x).props.freq * n - F02) / F02 <= 0.03;
const sameTank = (x) => byLabel(x, 'L').props.inductance === L2 * 1000 && byLabel(x, 'C').props.capacitance === C2 * 1e6 && byLabel(x, 'R').props.resistance === R2;

// ------------------------------------------------------------------ 23.3: gecikme (lag) ağı — bir kutup, bir sıfır
const RA3 = 9000;
const RB3 = 1000;
const C3 = 1e-6;
const lagOf = (x) => {
  const ra = byLabel(x, 'R1').props.resistance;
  const rb = byLabel(x, 'R2').props.resistance;
  const c = byLabel(x, 'C').props.capacitance * 1e-6;
  const fp = 1 / (2 * Math.PI * (ra + rb) * c);
  const fz = 1 / (2 * Math.PI * rb * c);
  const f = fgen(x).props.freq;
  return { fp, fz, f, k: rb / (ra + rb), mag: Math.hypot(1, f / fz) / Math.hypot(1, f / fp), ph: ((Math.atan(f / fz) - Math.atan(f / fp)) * 180) / Math.PI };
};
export const FP3 = 1 / (2 * Math.PI * (RA3 + RB3) * C3);
export const FZ3 = 1 / (2 * Math.PI * RB3 * C3);
export const FM3 = Math.sqrt(FP3 * FZ3);
export const PHM3 = (Math.asin((1 - RB3 / (RA3 + RB3)) / (1 + RB3 / (RA3 + RB3))) * 180) / Math.PI;
const ratio3 = (x) => (pp(x, 1) > 0 ? pp(x, 2) / pp(x, 1) : 0);

// ------------------------------------------------------------------ 23.4: RLC alçak geçiren (çıkış: kondansatör)
export const L4 = 1;
export const RL4 = 10;
export const C4 = 10e-6;
const R4 = 100;
const sys2 = (x) => {
  const rt = byLabel(x, 'R').props.resistance + GEN_R + byLabel(x, 'L').props.resistance;
  const l = byLabel(x, 'L').props.inductance * 1e-3;
  const c = byLabel(x, 'C').props.capacitance * 1e-6;
  const zeta = (rt / 2) * Math.sqrt(c / l);
  return { zeta, f0: 1 / (2 * Math.PI * Math.sqrt(l * c)) };
};
export const Z4 = ((R4 + GEN_R + RL4) / 2) * Math.sqrt(C4 / L4);
export const Q4 = 1 / (2 * Z4);
const F04 = 1 / (2 * Math.PI * Math.sqrt(L4 * C4));
const F4SET = Math.round(F04 * 10) / 10; // 50,3 Hz
export const MP4 = Math.exp((-Math.PI * Z4) / Math.sqrt(1 - Z4 * Z4));
const RBW4 = Math.SQRT2 * Math.sqrt(L4 / C4) - GEN_R - RL4;
// ------------------------------------------------------------------ 23.5: örnekleme (Arduino ADC)
const SAMPLE_CODE = `// Örnekleme: A0'daki sinüsü Ts aralıkla ölç, 1 saniyelik pencerede frekansını tahmin et
const int Ts = 10;          // örnekleme periyodu (ms)  →  fs = 1000 / Ts
unsigned long sonraki = 0;
unsigned long pencere = 0;
int onceki = 0;
int gecis = 0;              // orta seviyeyi yukarı doğru geçiş sayısı

void setup() {
  Serial.begin(9600);
}

void loop() {
  unsigned long simdi = millis();
  if (simdi >= sonraki) {
    sonraki = sonraki + Ts;
    int x = analogRead(A0);                 // örnek x[n]
    if (onceki < 512 && x >= 512) gecis++;  // bir periyot daha
    onceki = x;
  }
  if (simdi - pencere >= 1000) {            // her 1 s'de bir rapor
    pencere = pencere + 1000;
    Serial.print("fs=");
    Serial.print(1000 / Ts);
    Serial.print(" f=");
    Serial.println(gecis);
    gecis = 0;
  }
}
`;
const SAMPLE_SOL = SAMPLE_CODE.replace('const int Ts = 10;', 'const int Ts = 2; ');
const fsOf = (x) => lastNum(x, /fs=(\d+)/);
const fMeas = (x) => lastNum(x, /f=(\d+)\s*$/);
const tsOf = (x) => {
  const m = codeOf(x).match(/const\s+int\s+Ts\s*=\s*(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
};

export const L23 = [
  // ------------------------------------------------------------------ 23.1
  {
    id: 'l23-lti',
    level: 23,
    title: '23.1 Doğrusal zamanla değişmez sistem: dürtü ve adım cevabı',
    tagline: 'Bir sistemi tek bir fonksiyonla tanı: h(t)',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü (dar darbe)', 'Direnç (1 kΩ)', 'Kondansatör (100 µF)', 'Osiloskop'],
    goals: ['Doğrusallık (toplamsallık + ölçekleme) ve zamanla değişmezlik özelliklerini tanımlamak', 'Dürtü cevabı h(t) ile adım cevabı s(t) arasındaki türev–integral ilişkisini kullanmak', 'Dar bir darbenin cevabını “alan × h(t)” ile kestirip osiloskopta doğrulamak', 'Konvolüsyon integralinin nereden geldiğini açıklamak'],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'square', freq: 1, amplitude: 2.5, offset: 2.5, duty: 1 }, -11, 0, 1);
      const r = L.add('resistor', { resistance: R1 }, -4, -4);
      const c = L.add('capacitor', { capacitance: C1 * 1e6, kind: 'film' }, 3, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.1, vDiv1: 2, vDiv2: 0.2 }, 4, 8);
      r.label = 'R';
      c.label = 'C';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('Giriş x(t): 5 V × 10 ms darbe (CH1) · Çıkış y(t): v_C (CH2)', 0, -8);
      return L.c;
    },
    setupText: 'Jeneratör saniyede bir kez **5 V yüksekliğinde, 10 ms genişliğinde** darbe üretiyor (kare, 1 Hz, görev oranı %1, genlik 2,5 V + kayma 2,5 V). Sistem: **R = 1 kΩ**, **C = 100 µF** alçak geçiren; çıkış kondansatör gerilimi (CH2). Jeneratörün 50 Ω çıkış direnci R’ye eklenir.',
    steps: [
      { kind: 'calc', text: 'Sistemin zaman sabiti τ = R_toplam·C kaç **ms**? (R_toplam = 1050 Ω)', unit: 'ms', answer: TAU1 * 1000, tol: 0.02, why: `1050 Ω × 100 µF = ${fmt(TAU1 * 1000, 0)} ms. Darbe genişliği (10 ms) bunun onda birinden kısa: “dürtü” sayılabilir.` },
      { kind: 'calc', text: '5 V’luk **adım** uygulansaydı çıkışın t = 0⁺’daki eğimi kaç **V/s** olurdu? (5 V · h(0⁺) = 5/τ)', unit: 'V/s', answer: SLOPE1, tol: 0.03, why: `s(t) = 5·(1 − e^(−t/τ)) → ds/dt|₀ = 5/τ = 5 / 0,105 ≈ ${fmt(SLOPE1, 1)} V/s. Bu, 5 V ile ölçeklenmiş dürtü cevabının başlangıç değeridir.` },
      { kind: 'calc', text: 'Dürtü yaklaşımıyla darbe cevabının tepe değeri (alan × h(0⁺) = 5 V · 10 ms / τ) kaç **V**?', unit: 'V', answer: (A1 * D1) / TAU1, tol: 0.03, why: `0,05 V·s / 0,105 s ≈ ${fmt((A1 * D1) / TAU1, 3)} V. Aynı sayı: “başlangıç eğimi × darbe süresi” = ${fmt(SLOPE1, 1)} × 0,01.` },
      { kind: 'measure', text: 'Simülasyonu çalıştır, osiloskopu seç. CH2’deki darbe cevabının **tepe değeri** (tepe-tepe) kaç volt?', unit: 'V', answer: (x) => pp(x, 2), tol: 0.05, abs: 0.02, why: `Tam değer 5·(1 − e^(−10/105)) = ${fmt(PK1, 3)} V; dürtü yaklaşımı ≈ %5 fazla verdi çünkü Δ/τ ≈ 0,1 sıfır değil. Darbeden sonra çıkış e^(−t/τ) ile söner: ekranda gördüğün eğri h(t)’nin ta kendisi.` },
      { text: '**Ölçekleme sınaması:** darbe genişliğini değiştirmeden yüksekliğini **10 V** yap (genlik 5 V, DC kayma 5 V). Çıkış tepe değeri tam 2 katına çıkmalı.', hint: 'Jeneratörü seç: Genlik = 5 V, DC kayma = 5 V (alt seviye 0 V kalmalı). Görev oranı %1 kalsın.', check: (x) => { const p = pulse(x); return p.square && Math.abs(p.high - 10) <= 0.2 && Math.abs(p.low) <= 0.1 && Math.abs(p.width - D1) <= 1e-4 && Math.abs(pp(x, 2) - 2 * PK1) <= 0.08 * 2 * PK1; }, why: `Tepe ≈ ${fmt(2 * PK1, 2)} V: girişi a ile çarpmak çıkışı da a ile çarptı. Bir diyot ya da doyuma giren yükselteç bu sınamayı geçemez.` },
      { text: '**Alan sınaması:** darbeyi **2,5 V × 20 ms** yap (genlik 1,25 V, kayma 1,25 V, görev oranı %2). Alan yine 0,05 V·s; tepe değeri ilk ölçtüğüne yakın kalmalı.', hint: 'Genlik = 1,25 V, DC kayma = 1,25 V, Görev oranı = %2. Değişiklikten sonra osiloskopta bir tam periyot (1 s) bekle.', check: (x) => { const p = pulse(x); return p.square && p.width >= 0.019 && Math.abs(p.low) <= 0.1 && Math.abs(p.area - A1 * D1) <= 0.03 * A1 * D1 && Math.abs(pp(x, 2) - PK1) <= 0.1 * PK1; }, why: `Tepe ≈ ${fmt(2.5 * (1 - Math.exp(-0.02 / TAU1)), 2)} V: yükseklik yarıya indi, süre iki katına çıktı, cevap neredeyse aynı kaldı. Δ ≪ τ olduğu sürece sistemi uyaran şey darbenin alanıdır.` },
      { kind: 'predict', text: 'Görev oranını %50 yaparsan (0,5 s boyunca 5 V) CH2’de ne görürsün?', options: ['Yine küçük bir sivri darbe', '1 − e^(−t/τ) biçiminde yükselip 5 V’a oturan adım cevabı', 'Girişle aynı kare dalga', 'Sabit 2,5 V'], answer: 1, why: 'Uzun darbe artık dürtü değil adımdır; adım cevabı dürtü cevabının integralidir: s(t) = ∫h. 5τ ≈ 0,5 s sonra çıkış 5 V’a oturur.' },
    ],
    quiz: [
      { q: 'Bir sistemin dürtü cevabı h(t) = 20·e^(−20t) (t ≥ 0). Zaman sabiti?', options: ['20 s', '50 ms', '5 ms', '0,2 s'], answer: 1, explain: 'h(t) = (1/τ)e^(−t/τ) → 1/τ = 20 s⁻¹ → τ = 50 ms.' },
      { q: 'Hangisi doğrusal **değildir**?', options: ['y = 3x', 'y = dx/dt', 'y = x²', 'y = ∫x dt'], answer: 2, explain: 'x → 2x için y 4 katına çıkar: ölçekleme sağlanmaz.' },
      { q: 'Adım cevabı s(t) biliniyorsa dürtü cevabı nasıl bulunur?', options: ['s(t)’nin integrali', 's(t)’nin türevi', '1/s(t)', 's(t)·t'], answer: 1, explain: 'δ(t) = du/dt ve sistem DZD olduğundan h(t) = ds/dt.' },
      { q: 'Zaman bölgesindeki konvolüsyon s bölgesinde neye karşılık gelir?', options: ['Toplama', 'Çarpma', 'Türev', 'Bölme'], answer: 1, explain: 'y = x ∗ h  ⇄  Y(s) = H(s)·X(s).' },
    ],
    summary: ['DZD sistem: ölçekleme + toplamsallık + zamanla değişmezlik.', 'Dürtü cevabı h(t) sistemi tümüyle tanımlar: y = x ∗ h, Y(s) = H(s)X(s).', 'Adım cevabı s(t) = ∫h dt; h(t) = ds/dt. RC için h = (1/τ)e^(−t/τ).', 'Δ ≪ τ olan darbe dürtü gibi davranır: cevap ≈ alan × h(t).'],
  },

  // ------------------------------------------------------------------ 23.2
  {
    id: 'l23-fourier',
    level: 23,
    title: '23.2 Fourier serisi: periyodik sinyalin harmonikleri',
    tagline: 'Kare dalganın içindeki sinüsü süz',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs / kare / üçgen)', 'Bobin (100 mH)', 'Kondansatör (1 µF)', 'Direnç (10 Ω)', 'Multimetre (AC)', 'Osiloskop'],
    goals: ['Periyodik bir sinyali harmoniklerin toplamı olarak yazmak', 'Kare ve üçgen dalganın temel bileşen genliklerini (4A/π, 8A/π²) hesaplamak', 'Dar bantlı bir süzgeçle temel bileşeni ayırıp ölçmek', 'Simetrinin hangi harmonikleri yok ettiğini açıklamak'],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: F2SET, amplitude: A2, offset: 0 }, -12, 0, 1);
      const ind = L.add('inductor', { inductance: L2 * 1000, resistance: RL2 }, -6, -4);
      const c = L.add('capacitor', { capacitance: C2 * 1e6, kind: 'film', ratedVoltage: 100 }, -1, -4);
      const r = L.add('resistor', { resistance: R2 }, 4, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.001, vDiv1: 5, vDiv2: 1 }, 2, 8);
      const m = L.add('multimeter', { mode: 'vac' }, 10, 0);
      ind.label = 'L';
      c.label = 'C';
      r.label = 'R';
      m.label = 'V_R (RMS)';
      L.wire(L.T(g, 'Çıkış'), L.T(ind, 0), 'red');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.wire(L.T(m, 0), L.T(r, 0), 'blue');
      L.wire(L.T(m, 1), L.T(r, 1), 'black');
      L.note(`Bant geçiren süzgeç: f₀ ≈ ${fmt(F02, 1)} Hz, Q ≈ ${fmt(Q2, 1)} · çıkış v_R (CH2)`, 0, -9);
      return L.c;
    },
    setupText: `**L = 100 mH** (1 Ω), **C = 1 µF**, **R = 10 Ω** seri bağlı: f₀ ≈ ${fmt(F02, 1)} Hz’e akortlu dar bir bant geçiren süzgeç. Jeneratör tam bu frekansta **5 V tepe sinüs** veriyor. Multimetre R üzerindeki RMS gerilimi ölçüyor; CH1 jeneratör ucunu, CH2 süzgeç çıkışını gösteriyor.`,
    steps: [
      { kind: 'calc', text: 'Rezonansta L ile C birbirini götürür; devre 61 Ω’luk bölücüye iner. 5 V tepe **sinüs** için V_R (RMS) kaç volt?', unit: 'V', answer: VS2, tol: 0.03, why: `(5/√2) × 10/61 ≈ ${fmt(VS2, 3)} V. Bu ölçüm süzgecin f₀’daki kazancını “kalibre eder”: genliği bilinen sinüs → bilinen çıkış.` },
      { kind: 'measure', text: 'Multimetredeki V_R (RMS) kaç volt?', unit: 'V', answer: (x) => vac(x), tol: 0.03, abs: 0.01, why: `≈ ${fmt(VS2, 2)} V. CH2’de temiz bir sinüs var; CH1’in (jeneratör ucu) küçüldüğüne dikkat et: rezonansta devre 50 Ω’luk kaynağı ağır yükler.` },
      { kind: 'calc', text: 'Jeneratör ±5 V **kare** dalgaya çevrilirse temel bileşenin tepe genliği 4A/π kaç volt?', unit: 'V', answer: (4 * A2) / Math.PI, tol: 0.02, why: `4 × 5 / π ≈ ${fmt((4 * A2) / Math.PI)} V: kare dalganın tepesi 5 V iken içindeki temel sinüsün tepesi 6,37 V.` },
      { text: 'Jeneratörün dalga biçimini **Kare** yap (frekans ve genlik aynı kalsın).', hint: 'Jeneratörü seç → Dalga: Kare. Görev oranı %50.', check: (x) => { const p = fgen(x).props; const k = vac(x) / VS2; return p.waveform === 'square' && (p.duty ?? 50) === 50 && onF0(x) && Math.abs(p.amplitude - A2) <= 0.05 && sameTank(x) && k >= 1.2 && k <= 1.33; }, why: 'CH1 artık kare, ama CH2 hâlâ (neredeyse) sinüs: süzgeç yalnız temel bileşeni geçiriyor. Multimetre değeri 4/π ≈ 1,27 katına çıktı.' },
      { kind: 'measure', text: 'Kare dalgada V_R (RMS) kaç volt?', unit: 'V', answer: (x) => vac(x), tol: 0.03, abs: 0.01, why: `Beklenen: ${fmt(VS2, 3)} × 4/π ≈ ${fmt(VSQ2, 3)} V. Oran 1,27: Fourier katsayısı ölçümle doğrulandı.` },
      { text: 'Şimdi dalga biçimini **Üçgen** yap ve V_R’nin sinüstekinin **8/π² ≈ 0,81** katına düştüğünü gör.', hint: 'Dalga: Üçgen. Beklenen V_R ≈ 0,47 V.', check: (x) => { const p = fgen(x).props; const k = vac(x) / VS2; return p.waveform === 'triangle' && onF0(x) && Math.abs(p.amplitude - A2) <= 0.05 && sameTank(x) && k >= 0.77 && k <= 0.85; }, why: `≈ ${fmt(VTR2, 2)} V. Üçgen, sinüse kareden çok daha yakındır: temel bileşeni tepe değerinin %81’i, harmonikleri 1/n² ile hızla söner.` },
      { text: 'Dalgayı yeniden **Kare** yap ve frekansı **f₀/2 ≈ 251,6 Hz**’e indir. Süzgeç artık 2. harmoniğe akortlu: çıkış ne oluyor?', hint: 'Dalga: Kare (%50), Frekans: 251,6 Hz. V_R’nin 0,16 V’un altına düşmesini bekle.', check: (x) => { const p = fgen(x).props; return p.waveform === 'square' && (p.duty ?? 50) === 50 && onF0(x, 2) && Math.abs(p.amplitude - A2) <= 0.05 && sameTank(x) && vac(x) < 0.16; }, why: '%50 kare dalgada **çift harmonik yoktur**: süzgecin geçirdiği frekansta (2f) bileşen bulunmadığı için çıkış çöktü. Kalan ≈ 0,11 V, komşu 1. ve 3. harmoniklerin süzgeç eteğinden sızıntısıdır.' },
    ],
    quiz: [
      { q: '±10 V, 1 kHz kare dalganın 3. harmoniği hangi frekansta ve hangi genlikte?', options: ['3 kHz, 4,24 V', '3 kHz, 12,7 V', '2 kHz, 6,37 V', '3 kHz, 3,33 V'], answer: 0, explain: '4·10/(3π) ≈ 4,24 V; frekans 3·f₀.' },
      { q: 'Üçgen dalganın harmonikleri kareninkinden neden daha hızlı azalır?', options: ['Genliği küçüktür', 'Süreksizliği yoktur, yalnız köşesi vardır (1/n²)', 'Frekansı düşüktür', 'DC bileşeni vardır'], answer: 1, explain: 'Sinyal ne kadar yumuşaksa spektrumu o kadar hızlı düşer: sıçrama 1/n, köşe 1/n².' },
      { q: 'Görev oranı %25 olan kare dalgada hangi harmonik **yoktur**?', options: ['2.', '3.', '4.', '5.'], answer: 2, explain: 'cₙ ∝ |sin(nπD)|; n = 4 için sin(π) = 0. %25’te 2. harmonik vardır (bu devrede f₀/2’de V_R yeniden yükselir).' },
      { q: '±A kare dalganın gücünün ne kadarı temel bileşendedir?', options: ['%50', '%64', '%81', '%100'], answer: 2, explain: '((4/π)/√2)² = 8/π² ≈ 0,81.' },
    ],
    summary: ['Periyodik sinyal = DC + f₀’ın tam katlarındaki sinüsler (harmonikler).', 'Kare: 4A/(nπ), yalnız tek n. Üçgen: 8A/(n²π²). Temel bileşenler 1,27A ve 0,81A.', 'DZD sistem her harmoniği H(jnω₀) ile ayrı ayrı çarpar; dar bantlı süzgeç tek harmoniği seçer.', 'Yarım dalga simetrisi çift harmonikleri yok eder; yumuşak sinyalin spektrumu hızlı söner.'],
  },

  // ------------------------------------------------------------------ 23.3
  {
    id: 'l23-bode',
    level: 23,
    title: '23.3 Transfer fonksiyonu, kutup–sıfır ve Bode çizimi',
    tagline: 'Bir kutup, bir sıfır: eğriyi asimptotlarla çiz',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs)', 'Direnç ×2 (9 kΩ, 1 kΩ)', 'Kondansatör (1 µF)', 'Osiloskop'],
    goals: ['Bir devrenin H(s) = V_ç(s)/V_g(s) transfer fonksiyonunu yazmak', 'Kutup ve sıfır frekanslarını bulup Bode genlik/faz eğrisini asimptotlarla çizmek', 'Kutupta −3 dB ve −20 dB/dekad eğimi, sıfırın eğimi geri aldığını ölçmek', 'En büyük faz gecikmesinin frekansını ve değerini hesaplamak'],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 1000, amplitude: 5, offset: 0 }, -12, 0, 1);
      const r1 = L.add('resistor', { resistance: RA3 }, -5, -4);
      const r2 = L.add('resistor', { resistance: RB3 }, 2, -1, 1);
      const c = L.add('capacitor', { capacitance: C3 * 1e6, kind: 'film' }, 2, 4, 1);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }, 9, 6);
      r1.label = 'R1';
      r2.label = 'R2';
      c.label = 'C';
      L.wire(L.T(g, 'Çıkış'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r2, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('Giriş v_g: jeneratör ucu (CH1) · Çıkış v_ç: R2 + C kolu (CH2)', 0, -9);
      return L.c;
    },
    setupText: '**R1 = 9 kΩ**, ardından toprağa **R2 = 1 kΩ + C = 1 µF** seri kolu. Giriş, jeneratörün ucundaki gerilimdir (CH1); çıkış R1–R2 düğümünden alınır (CH2). Jeneratör 1 kHz, 5 V tepe sinüs veriyor. Kazanç = CH2 tepe-tepe / CH1 tepe-tepe.',
    steps: [
      { kind: 'calc', text: 'Kutup frekansı f_p = 1 / (2π·(R1 + R2)·C) kaç **Hz**?', unit: 'Hz', answer: FP3, tol: 0.02, why: `1 / (2π × 10 kΩ × 1 µF) ≈ ${fmt(FP3)} Hz.` },
      { kind: 'calc', text: 'Sıfır frekansı f_z = 1 / (2π·R2·C) kaç **Hz**?', unit: 'Hz', answer: FZ3, tol: 0.02, why: `1 / (2π × 1 kΩ × 1 µF) ≈ ${fmt(FZ3, 1)} Hz: kutbun tam 10 katı (bir dekad). Aradaki −20 dB/dekad eğim toplam 20 dB düşürür.` },
      { kind: 'measure', text: '1 kHz’de kazancı ölç: CH2 tepe-tepe / CH1 tepe-tepe oranı kaç?', unit: '', answer: (x) => ratio3(x), tol: 0.05, abs: 0.004, why: 'f ≫ f_z: kondansatör kısa devre gibidir, devre R2/(R1+R2) = 0,1 bölücüsüne iner → 20·log 0,1 = **−20 dB**. Sıfır olmasaydı (R2 = 0) 1 kHz’de kazanç ≈ 0,018 (−35 dB) olur ve düşmeye devam ederdi.' },
      { text: 'Jeneratör frekansını **kutup frekansına** getir ve kazancın ≈ 0,71’e (**−3 dB**) düştüğünü gör.', hint: `f ≈ ${fmt(FP3, 1)} Hz. Osiloskopta birkaç periyot görmek için Zaman/bölme’yi 20 ms yapabilirsin.`, check: (x) => { const s = lagOf(x); const k = ratio3(x); return fgen(x).props.waveform === 'sine' && Math.abs(s.f / s.fp - 1) <= 0.06 && Math.abs(s.k - 0.1) < 0.005 && k >= 0.67 && k <= 0.75; }, why: 'Kutupta |1/(1 + j)| = 1/√2. Sıfır 10 kat uzakta olduğundan burada etkisi yalnızca +%0,5’tir.' },
      { text: 'Şimdi frekansı, faz gecikmesinin **en büyük** olduğu noktaya getir: f_m = √(f_p·f_z).', hint: `√(${fmt(FP3, 1)} × ${fmt(FZ3, 0)}) ≈ ${fmt(FM3, 1)} Hz.`, check: (x) => { const s = lagOf(x); const ph = phaseDeg(x, scope(x), s.f); return fgen(x).props.waveform === 'sine' && Math.abs(s.k - 0.1) < 0.005 && s.ph <= -54 && ph != null && ph <= -52; }, why: 'Logaritmik eksende iki köşenin tam ortası. Burada kutbun gecikmesi (−72,5°) ile sıfırın ilerletmesi (+17,5°) arasındaki fark en büyüktür.' },
      { kind: 'measure', text: 'Bu frekansta CH2, CH1’den kaç **derece** geride?', unit: '°', answer: (x) => -(phaseDeg(x, scope(x), fgen(x).props.freq) ?? 0), tol: 0.05, abs: 2, why: `φ = Δt·360°/T ≈ ${fmt(PHM3, 1)}°: arcsin(0,9/1,1). Kazanç burada √α ≈ 0,316 (−10 dB), yani düz iki bölgenin tam ortası.` },
      { text: 'Sıfırı kaydır: **R2**’yi değiştirerek yüksek frekans kazancını **−6 dB** (0,5) yap, sonra frekansı yeniden **1 kHz**’e alıp ölçümle doğrula.', hint: 'R2/(R1 + R2) = 0,5 → R2 = R1 = 9 kΩ. Frekans: 1000 Hz.', check: (x) => { const s = lagOf(x); const k = ratio3(x); return s.k >= 0.47 && s.k <= 0.53 && s.f >= 500 && k >= 0.46 && k <= 0.55; }, why: 'R2 büyüyünce sıfır aşağı kaydı (f_z ≈ 17,7 Hz) ve kutba yaklaştı (f_p ≈ 8,8 Hz): eğim bölgesi daraldı, toplam düşüş 20 dB’den 6 dB’ye indi, en büyük faz gecikmesi de 19,5°’ye geriledi.' },
    ],
    quiz: [
      { q: 'H(s) = 10 / (1 + s/100). ω = 1000 rad/s’de kazanç yaklaşık kaç dB?', options: ['20 dB', '0 dB', '−20 dB', '17 dB'], answer: 1, explain: 'DC’de 20 dB; kutuptan bir dekad sonra 20 dB düşer → 0 dB.' },
      { q: 'Bir sıfırın Bode genlik eğrisine etkisi?', options: ['Köşeden sonra −20 dB/dekad', 'Köşeden sonra +20 dB/dekad', 'Sabit +3 dB', 'Etkisi yok'], answer: 1, explain: '|1 + jω/ω_z| köşeden sonra ω ile orantılı büyür.' },
      { q: 'Gecikme ağında R2 = 0 yapılırsa?', options: ['Sıfır sonsuza gider: basit RC alçak geçiren kalır', 'Kutup kaybolur', 'Kazanç her frekansta 1 olur', 'Sistem kararsızlaşır'], answer: 0, explain: 'H(s) = 1/(1 + sR1C): tek kutup, yüksek frekansta faz −90°’ye gider.' },
      { q: 'Kutupları s = −2 ve s = +1 olan sistem?', options: ['Kararlı', 'Kararsız', 'Kritik kararlı', 'Bilinemez'], answer: 1, explain: 'Sağ yarı düzlemdeki kutup e^(+t) ile büyüyen terim üretir.' },
    ],
    summary: ['H(s) = Y(s)/X(s): payın kökleri sıfır, paydanın kökleri kutup.', 'Sinüs kararlı hal: s = jω; genlik |H(jω)|, faz ∠H(jω).', 'Kutup: köşede −3 dB/−45°, sonra −20 dB/dekad. Sıfır: tersini yapar.', 'Lag ağı: f_p = 1/2π(R1+R2)C, f_z = 1/2πR2C; en büyük faz gecikmesi √(f_p·f_z)’de.'],
  },

  // ------------------------------------------------------------------ 23.4
  {
    id: 'l23-ikinci',
    level: 23,
    title: '23.4 İkinci derece sistem: sönüm oranı, aşım ve rezonans tepesi',
    tagline: 'Aynı ζ, iki görünüm: zaman ve frekans',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü (sinüs / kare)', 'Direnç (100 Ω)', 'Bobin (1 H)', 'Kondansatör (10 µF)', 'Osiloskop'],
    goals: ['İkinci derece sistemi standart biçimde (ω₀, ζ) yazmak', '|H(jω₀)| = Q = 1/(2ζ) bağıntısını ölçümle doğrulamak', 'Adım cevabındaki aşımı ζ’dan hesaplayıp ölçmek', 'Frekans cevabındaki tepe ile zaman cevabındaki aşımın aynı kutuplardan geldiğini göstermek'],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: F4SET, amplitude: 2.5, offset: 2.5 }, -12, 0, 1);
      const r = L.add('resistor', { resistance: R4 }, -6, -4);
      const ind = L.add('inductor', { inductance: L4 * 1000, resistance: RL4 }, -1, -4);
      const c = L.add('capacitor', { capacitance: C4 * 1e6, kind: 'film', ratedVoltage: 100 }, 4, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }, 3, 8);
      r.label = 'R';
      ind.label = 'L';
      c.label = 'C';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ind, 0), 'orange');
      L.wire(L.T(ind, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note(`Çıkış: v_C (CH2) · f₀ ≈ ${fmt(F04, 1)} Hz · R_toplam = R + 50 + 10 Ω`, 0, -9);
      return L.c;
    },
    setupText: `Seri **R = 100 Ω**, **L = 1 H** (sargı 10 Ω), **C = 10 µF**; çıkış kondansatör gerilimi (CH2). Jeneratör doğal frekansta (f₀ ≈ ${fmt(F04, 1)} Hz) **0–5 V** arasında salınan sinüs veriyor (genlik 2,5 V, kayma 2,5 V): girişin tepe-tepe değeri 5 V. Jeneratörün iç direnci dahil R_toplam = 160 Ω.`,
    steps: [
      { kind: 'calc', text: 'Sönüm oranı ζ = (R_toplam / 2)·√(C/L) kaç? (R_toplam = 160 Ω)', unit: '', answer: Z4, tol: 0.03, why: `80 × √(10⁻⁵) ≈ ${fmt(Z4, 3)}: az sönümlü. Kutuplar s ≈ −80 ± j306 rad/s.` },
      { kind: 'calc', text: 'Doğal frekansta |H| = Q = 1/(2ζ). Giriş 5 V tepe-tepe ise v_C kaç volt **tepe-tepe** olur?', unit: 'V', answer: 5 * Q4, tol: 0.03, why: `Q = ${fmt(Q4, 3)} → 5 × ${fmt(Q4, 3)} ≈ ${fmt(5 * Q4)} V. Çıkış girişten büyük! (DC kayma H(0) = 1 ile aynen geçer: v_C, 2,5 V çevresinde salınır.)` },
      { kind: 'measure', text: 'Osiloskopta CH2’nin tepe-tepe değeri kaç volt?', unit: 'V', answer: (x) => pp(x, 2), tol: 0.04, abs: 0.1, why: `≈ ${fmt(5 * Q4, 1)} V: pasif bir devre “kazanç” veriyor. Enerji L ile C arasında gidip gelirken biriktiği için kondansatör gerilimi kaynağı aşar (Seviye 16’daki gerilim büyümesi).` },
      { text: 'Aynı sisteme şimdi zaman bölgesinde bak: jeneratörü **Kare**, **5 Hz** yap (genlik ve kayma kalsın: 0–5 V adımlar).', hint: 'Dalga: Kare, Frekans: 5 Hz. Osiloskopta Zaman/bölme’yi 20 ms yaparsan aşımı rahat görürsün.', check: (x) => { const p = fgen(x).props; return p.waveform === 'square' && p.freq >= 1 && p.freq <= 6 && Math.abs(p.amplitude - 2.5) <= 0.05 && Math.abs(p.offset - 2.5) <= 0.05 && scopeMax(x, 2) > 5.6; }, why: 'Her yükselen kenardan sonra v_C 5 V’u aşıp sönen bir salınımla oturuyor: frekans cevabındaki tepenin zaman bölgesindeki karşılığı.' },
      { kind: 'calc', text: 'Aşım M_p = e^(−πζ/√(1−ζ²)) yüzde kaç?', unit: '%', answer: MP4 * 100, tol: 0.04, why: `ζ = ${fmt(Z4, 3)} → M_p ≈ %${fmt(MP4 * 100, 1)}: ilk tepe 5 × (1 + ${fmt(MP4, 3)}) ≈ ${fmt(5 * (1 + MP4))} V olmalı.` },
      { kind: 'measure', text: 'CH2’nin ulaştığı **en yüksek** değer (ilk tepe) kaç volt?', unit: 'V', answer: (x) => scopeMax(x, 2), tol: 0.03, abs: 0.1, why: `≈ ${fmt(5 * (1 + MP4), 1)} V. Tek bir sayı (ζ) hem rezonans kazancını (Q ≈ 2) hem aşımı (%44) doğru verdi.` },
      { text: '**R**’yi değiştirerek ζ = 0,707 (**Butterworth**) yap: aşım %5’in altına inmeli.', hint: `R_toplam = √2·√(L/C) ≈ 447 Ω → R ≈ ${Math.round(RBW4)} Ω (390 Ω standart değeri de olur).`, check: (x) => fgen(x).props.waveform === 'square' && Math.abs(sys2(x).zeta - Math.SQRT1_2) <= 0.04 && scopeMax(x, 2) < 5.4 && scopeMax(x, 2) > 4.9, why: 'İlk tepe ≈ 5,2 V (%4,3). Bu ζ’da frekans cevabında tepe yoktur ve |H(jω₀)| = 1/√2: ω₀ aynı zamanda −3 dB kesim frekansıdır. Aşımsız değil ama en hızlı “neredeyse aşımsız” ayardır.' },
    ],
    quiz: [
      { q: 'ζ = 0,05 olan sistemin doğal frekanstaki kazancı?', options: ['0,05', '5', '10', '20'], answer: 2, explain: 'Q = 1/(2ζ) = 10 (20 dB).' },
      { q: 'İkinci derece alçak geçirenin ω ≫ ω₀ bölgesindeki eğimi?', options: ['−20 dB/dekad', '−40 dB/dekad', '−60 dB/dekad', '0'], answer: 1, explain: 'İki kutup: her biri −20 dB/dekad.' },
      { q: 'Frekans cevabında tepe hangi koşulda görülür?', options: ['ζ < 1', 'ζ < 0,707', 'ζ > 1', 'Her zaman'], answer: 1, explain: 'ω_r = ω₀√(1 − 2ζ²) gerçek olmalı → ζ < 1/√2. (Adım cevabında aşım ise ζ < 1 için vardır.)' },
      { q: 'Kutuplar sanal eksene yaklaşırsa?', options: ['Sistem hızlanır ve aşım azalır', 'Salınım daha yavaş söner, tepe ve aşım büyür', 'DC kazancı artar', 'Doğal frekans sıfırlanır'], answer: 1, explain: 'Gerçek kısım −ζω₀ küçülür: zarf e^(−ζω₀t) yavaş söner.' },
    ],
    summary: ['Standart biçim: H(s) = ω₀²/(s² + 2ζω₀s + ω₀²); kutuplar −ζω₀ ± jω_d.', 'Frekans: |H(jω₀)| = Q = 1/(2ζ); tepe yalnız ζ < 0,707 için.', 'Zaman: aşım M_p = e^(−πζ/√(1−ζ²)); yalnız ζ’ya bağlı.', 'ζ = 0,707: en düz frekans cevabı, %4,3 aşım, ω₀ = −3 dB noktası.'],
  },

  // ------------------------------------------------------------------ 23.5
  {
    id: 'l23-ornekleme',
    level: 23,
    title: '23.5 Örnekleme teoremi ve örtüşme (aliasing)',
    tagline: '90 Hz’lik sinyal neden 10 Hz görünür?',
    duration: '35 dk',
    parts: ['Arduino Uno (ADC)', 'Sinyal jeneratörü (sinüs)', 'Seri monitör'],
    goals: ['Örnekleme frekansı, Nyquist frekansı ve örnekleme teoremini ifade etmek', 'f_s/2’nin üstündeki bir sinyalin hangi frekansta görüneceğini hesaplamak', 'Örtüşmeyi Arduino ADC’siyle gözlemleyip örnekleme hızını artırarak gidermek', 'Örtüşme önleyici süzgecin neden ADC’den önce olması gerektiğini açıklamak'],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: SAMPLE_CODE }, -8, 0);
      const g = L.add('funcgen', { waveform: 'sine', freq: 10, amplitude: 2, offset: 2.5 }, 6, 0, 1);
      g.label = 'Sinyal';
      L.wire(L.T(g, 'Çıkış'), L.T(uno, 'A0'), 'green');
      L.wire(L.T(g, 'GND'), L.T(uno, 'GND'), 'black');
      L.note('A0 her Ts = 10 ms’de örnekleniyor (f_s = 100 Hz) · Seri monitör: fs ve ölçülen f', 0, -9);
      return L.c;
    },
    setupText: 'Jeneratör **10 Hz**, 0,5–4,5 V sinüs veriyor ve Arduino’nun **A0** girişine bağlı. Program A0’ı her **T_s = 10 ms**’de bir örnekliyor (f_s = 100 Hz), örneklerin orta seviyeyi (512) yukarı doğru kaç kez geçtiğini 1 saniye boyunca sayıp seri monitöre `fs=100 f=…` yazıyor: `f`, programın **gördüğü** frekanstır.',
    steps: [
      { kind: 'calc', text: 'T_s = 10 ms için Nyquist frekansı (f_s / 2) kaç **Hz**?', unit: 'Hz', answer: 50, tol: 0.01, why: 'f_s = 1/0,01 = 100 Hz → f_s/2 = 50 Hz. Bu programın doğru ölçebileceği en yüksek frekans 50 Hz’in altındadır.' },
      { kind: 'measure', text: 'Simülasyonu çalıştır, kartı seçip seri monitörü aç. Programın yazdığı **f** değeri kaç Hz?', unit: 'Hz', answer: (x) => fMeas(x) ?? 0, tol: 0.05, abs: 1, why: '10 Hz < 50 Hz: periyot başına 10 örnek var, sinyal doğru görülüyor.' },
      { kind: 'predict', text: 'Jeneratörü 60 Hz’e çıkarırsan (f_s = 100 Hz) program kaç Hz yazar?', options: ['60', '50', '40', '0'], answer: 2, why: '|60 − 100| = 40 Hz. 60 Hz, Nyquist frekansının (50 Hz) 10 Hz üstünde; 10 Hz altına “katlanır”.' },
      { text: 'Jeneratör frekansını **90 Hz** yap (koda dokunma) ve seri monitörde programın hâlâ **f ≈ 10** yazdığını gör.', hint: 'Jeneratörü seç → Frekans: 90 Hz. Yeni değer için 1–2 saniye bekle.', check: (x) => { const f = fMeas(x); return Math.abs(fgen(x).props.freq - 90) <= 0.5 && tsOf(x) === 10 && fsOf(x) === 100 && f != null && Math.abs(f - 10) <= 1 && noError(x); }, why: 'Örtüşme: 90 Hz’lik sinyalin 10 ms aralıklı örnekleri, 10 Hz’lik bir sinüsün örnekleriyle aynıdır. Program (ve ondan sonra gelen hiçbir yazılım) ikisini ayırt edemez.' },
      { kind: 'calc', text: 'Aynı programa (f_s = 100 Hz) **130 Hz**’lik sinyal verilirse görünen frekans kaç Hz olur?', unit: 'Hz', answer: 30, tol: 0.02, why: '|130 − 1·100| = 30 Hz. 70 Hz de 30 Hz görünürdü: 30, 70, 130, 170… hepsi aynı örnek dizisini verir.' },
      { text: '**Görev:** Kodda `Ts` değerini küçülterek örnekleme teoremini sağla; program 90 Hz’i doğru (**f = 90 ± 3**) ölçsün.', code: true, solution: SAMPLE_SOL, hint: 'f_s > 2 × 90 = 180 Hz olmalı → Ts ≤ 5 ms. Örneğin `const int Ts = 2;` (f_s = 500 Hz).', check: (x) => { const f = fMeas(x); return Math.abs(fgen(x).props.freq - 90) <= 0.5 && tsOf(x) >= 1 && tsOf(x) <= 5 && (fsOf(x) ?? 0) > 180 && f != null && Math.abs(f - 90) <= 3 && noError(x); }, why: 'f_s = 500 Hz → Nyquist 250 Hz > 90 Hz: periyot başına ≈ 5,6 örnek yeterli. Örnekleme hızını artırmak her zaman mümkün değilse girişe analog alçak geçiren süzgeç konur.' },
      { kind: 'predict', text: 'f_s = 100 Hz’de kalmak zorundasın ve girişte 90 Hz’lik parazit var. Ölçümü ne kurtarır?', options: ['Örnekleri yazılımda ortalamak (sayısal süzgeç)', 'ADC’den önce kesimi 50 Hz’in altında analog alçak geçiren süzgeç', 'ADC çözünürlüğünü 12 bite çıkarmak', 'Seri port hızını artırmak'], answer: 1, why: 'Örtüşme önleyici süzgeç **analog** olmalı ve örneklemeden **önce** gelmelidir. Örneklendikten sonra 90 Hz’lik parazit gerçek bir 10 Hz bileşeninden ayırt edilemez; sayısal süzgeç ikisini birlikte geçirir ya da birlikte bastırır.' },
    ],
    quiz: [
      { q: 'En yüksek bileşeni 3 kHz olan bir sinyal için en düşük örnekleme frekansı?', options: ['1,5 kHz', '3 kHz', '6 kHz’den büyük', '30 kHz'], answer: 2, explain: 'f_s > 2·f_max = 6 kHz.' },
      { q: 'f_s = 1 kHz ile örneklenen 900 Hz’lik sinüs hangi frekansta görünür?', options: ['900 Hz', '450 Hz', '100 Hz', '1900 Hz'], answer: 2, explain: '|900 − 1000| = 100 Hz.' },
      { q: 'Örtüşme önleyici süzgeç nereye konur?', options: ['ADC’den sonra, yazılımda', 'ADC’den önce, analog olarak', 'DAC çıkışına', 'Besleme hattına'], answer: 1, explain: 'Bilgi örnekleme anında karışır; önlem örneklemeden önce alınmalıdır.' },
      { q: 'Tam f = f_s/2’de örneklenen sinüs için hangisi doğrudur?', options: ['Her zaman doğru ölçülür', 'Genliği örnekleme anının fazına bağlı kalır; sıfır bile görünebilir', 'İki kat frekansta görünür', 'DC’ye dönüşür ve genliği iki katına çıkar'], answer: 1, explain: 'Periyot başına tam 2 örnek: örnekler sıfır geçişlerine denk gelirse sinyal hiç görünmez. Bu yüzden koşul “>”dır, “≥” değil.' },
    ],
    summary: ['Örnekleme: x[n] = x(nT_s), f_s = 1/T_s; Nyquist frekansı f_s/2.', 'Teorem: f_s > 2·f_max ise sinyal örneklerinden eksiksiz geri kurulur.', 'Aksi halde örtüşme: f_görünen = |f − k·f_s|, 0…f_s/2 aralığına katlanır.', 'Çare: f_s’yi artır ya da ADC’den önce analog alçak geçiren süzgeç kullan; sonradan düzeltilemez.'],
  },
];
