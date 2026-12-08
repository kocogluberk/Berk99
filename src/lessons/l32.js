// Seviye 32 — Haberleşme Teorisi (üniversite)
// Genlik modülasyonu ve zarf dedektörü, kanal seçimi ve bant genişliği, darbe modülasyonu (PWM),
// sayısal modülasyon (OOK/FSK) ve gürültü–SNR–kanal kapasitesi. Seviye 9 protokol kullanımını anlatır;
// burada sinyalin kendisi incelenir.
import { lab, first, comps, byLabel, scopePP, plot, sketch, sym, ARROW_DEF, serialHas, noError, codeOf } from './kit.js';
import { scopeFit } from './l16.js';

const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const GEN_R = 50; // sinyal jeneratörü çıkış direnci
const SCOPE_R = 1e6; // osiloskop giriş direnci
const par = (a, b) => (a * b) / (a + b);

/** Osiloskop kanalının son T saniyesi: en küçük, en büyük, zaman ortalaması ve örnekler */
export function scopeWin(x, scope, ch, T) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 4) return null;
  const t1 = buf[buf.length - 1][0];
  const pts = buf.filter((s) => s[0] >= t1 - T && s[ch] != null);
  if (pts.length < 4) return null;
  let lo = Infinity;
  let hi = -Infinity;
  let sum = 0;
  let span = 0;
  for (let i = 1; i < pts.length; i++) {
    const dt = pts[i][0] - pts[i - 1][0];
    sum += ((pts[i][ch] + pts[i - 1][ch]) / 2) * dt;
    span += dt;
    lo = Math.min(lo, pts[i][ch]);
    hi = Math.max(hi, pts[i][ch]);
  }
  return { lo, hi, avg: sum / span, pts };
}
/** Son T saniyede kanalın eşiği yukarı doğru kaç kez geçtiği */
export function risingEdges(x, scope, ch, T, th = 2.5) {
  const w = scopeWin(x, scope, ch, T);
  if (!w) return 0;
  let n = 0;
  for (let i = 1; i < w.pts.length; i++) if (w.pts[i - 1][ch] < th && w.pts[i][ch] >= th) n++;
  return n;
}
/** CH1 ile CH2’nin aynı mantık seviyesinde olduğu sürenin oranı (0…1) */
export function bitAgreement(x, scope, T) {
  const w = scopeWin(x, scope, 1, T);
  if (!w) return 0;
  let same = 0;
  let n = 0;
  for (const s of w.pts) {
    if (s[2] == null) continue;
    n++;
    if (s[1] > 2.5 === s[2] > 2.5) same++;
  }
  return n ? same / n : 0;
}
/** CH1’in son düşen kenarından CH2’nin onu izleyen düşen kenarına kadar geçen süre (s) */
export function fallDelay(x, scope) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf || buf.length < 4) return 0;
  let j = -1;
  for (let i = buf.length - 1; i > 0; i--) {
    if (buf[i][2] == null || buf[i - 1][2] == null) continue;
    if (j < 0 && buf[i - 1][2] > 2.5 && buf[i][2] <= 2.5) j = i;
    if (j >= 0 && buf[i - 1][1] > 2.5 && buf[i][1] <= 2.5) return buf[j][0] - buf[i][0];
  }
  return 0;
}
const scopeOf = (x, label) => comps(x, 'scope').find((c) => c.label === label) || first(x, 'scope');
const mmOf = (x, label) => {
  const m = comps(x, 'multimeter').find((c) => c.label === label);
  return m ? x.sim.result?.comp.get(m.id)?.reading?.value ?? 0 : 0;
};
const P = (x, label) => byLabel(x, label)?.props || {};

// ---------------------------------------------------------------- 32.1 sabitleri
const FC1 = 2000;
const FM1 = 25;
const AC1 = 4;
const ASB1 = 1;
const M1 = (2 * ASB1) / AC1;
const RC_LO = 0.002;
const RC_HI = 0.008;
const amPlot = plot({
  series: [
    { fn: (t) => (1 + 0.5 * Math.cos((2 * Math.PI * t) / 40)) * Math.sin((2 * Math.PI * t) / 2.5), n: 480, label: 'AM dalgası' },
    { fn: (t) => 1 + 0.5 * Math.cos((2 * Math.PI * t) / 40), color: '#f59e0b', dash: true, label: 'zarf = A_c·(1 + m·cos ω_m t)' },
  ],
  x0: 0,
  x1: 80,
  y0: -1.7,
  y1: 1.7,
  xlabel: 't (ms) — m = 0,5 (çizimde taşıyıcı seyreltilmiştir)',
  ylabel: 'v / A_c',
  hlines: [{ y: 1.5, label: 'V_max = A_c(1 + m)' }, { y: 0.5, label: 'V_min = A_c(1 − m)' }],
});
const spectrum = (f0, df, labels) =>
  sketch(
    `${ARROW_DEF}${sym.arrow(30, 130, 370, 130, '')}${sym.text(365, 148, 'f', 'sk-t', 'end')}` +
      `<path class="sk-a" d="M200 130 V35" marker-end="url(#ar)"/><path class="sk-a" d="M130 130 V95" marker-end="url(#ar)"/><path class="sk-a" d="M270 130 V95" marker-end="url(#ar)"/>` +
      `${sym.text(200, 26, labels[0])}${sym.text(130, 86, labels[1])}${sym.text(270, 86, labels[1])}` +
      `${sym.text(130, 148, `${f0} − ${df}`)}${sym.text(200, 148, `${f0}`)}${sym.text(270, 148, `${f0} + ${df}`)}` +
      `<path class="sk-s" d="M130 160 H270"/>${sym.text(200, 174, 'BW = 2·f_m')}`,
    400,
    180,
  );

// ---------------------------------------------------------------- 32.2 sabitleri
const L2 = 1; // H
const RL2 = 10; // sargı direnci
const FA2 = 500;
const FB2 = 1000;
const C2 = 0.1e-6;
const R2 = 220;
const RT2 = R2 + 2 * GEN_R + RL2;
const F02 = 1 / (2 * Math.PI * Math.sqrt(L2 * C2));
const Q2 = Math.sqrt(L2 / C2) / RT2;
const hSel = (f, C, Rt, L = L2) => 1 / Math.hypot(1, (2 * Math.PI * f * L - 1 / (2 * Math.PI * f * C)) / Rt);
const REJ2 = -20 * Math.log10(hSel(FB2, C2, RT2) / hSel(FA2, C2, RT2));
const CB2 = 1 / ((2 * Math.PI * FB2) ** 2 * L2); // F
const bw2 = (x) => (P(x, 'R').resistance + 2 * GEN_R + P(x, 'L').resistance) / (2 * Math.PI * P(x, 'L').inductance * 1e-3);
const detune2 = (x, f) => {
  const L = P(x, 'L').inductance * 1e-3;
  const C = P(x, 'C').capacitance * 1e-6;
  const Rt = P(x, 'R').resistance + 2 * GEN_R + P(x, 'L').resistance;
  return Math.abs(2 * Math.PI * f * L - 1 / (2 * Math.PI * f * C)) / Rt;
};

// ---------------------------------------------------------------- 32.3 sabitleri
const VCC = 5;
const TRI_LO = 0.5;
const TRI_PP = 4;
const VM3 = 1.5;
const D3 = (VM3 - TRI_LO) / TRI_PP;
const KPWM = VCC / TRI_PP; // modülatör + süzgeç kazancı (V/V)
const pwmPlot = plot({
  series: [
    { fn: (t) => { const p = t - Math.floor(t); return 0.5 + 4 * (p < 0.5 ? 2 * p : 2 - 2 * p); }, n: 400, label: 'üçgen taşıyıcı' },
    { fn: (t) => 2.5 + 1.5 * Math.sin((2 * Math.PI * t) / 8), color: '#f59e0b', label: 'mesaj v_m' },
    { fn: (t) => { const p = t - Math.floor(t); const tri = 0.5 + 4 * (p < 0.5 ? 2 * p : 2 - 2 * p); return 2.5 + 1.5 * Math.sin((2 * Math.PI * t) / 8) > tri ? 5.6 : 5.05; }, n: 800, color: '#22c55e', label: 'PWM çıkışı (ölçeksiz)' },
  ],
  x0: 0,
  x1: 8,
  y0: 0,
  y1: 6,
  xlabel: 't / T_taşıyıcı',
  ylabel: 'V',
});

// ---------------------------------------------------------------- 32.4 sabitleri
const LT4 = 0.1;
const CT4 = 0.1e-6;
const F04 = 1 / (2 * Math.PI * Math.sqrt(LT4 * CT4));
const RE4 = 47000;
const CE4 = 0.22e-6;
const TAU4 = par(RE4, SCOPE_R) * CE4;
const VH4 = 1.69;
const VTL4 = (VCC * par(10000, 100000)) / (33000 + par(10000, 100000));
const VTH4 = (VCC * 10000) / (10000 + par(33000, 104700));
const TD4 = TAU4 * Math.log(VH4 / VTL4);
const fskOk = (x, minAgree) => {
  const sc = scopeOf(x, 'Veri / Çıkış');
  const a = risingEdges(x, sc, 1, 0.2);
  const b = risingEdges(x, sc, 2, 0.2);
  return a >= 1 && Math.abs(a - b) <= 1 && bitAgreement(x, sc, 0.2) >= minAgree;
};
const fskPlot = plot({
  series: [
    { fn: (t) => (Math.floor(t / 10) % 2 === 0 ? 1.4 : 0.8), n: 400, color: '#f59e0b', label: 'veri: 1 0 1 0' },
    { fn: (t) => 0.45 * Math.sin(2 * Math.PI * t * (Math.floor(t / 10) % 2 === 0 ? 0.8 : 0.4)) , n: 600, label: 'FSK: f_mark / f_space' },
    { fn: (t) => -1.1 + (Math.floor(t / 10) % 2 === 0 ? 0.4 * Math.sin(2 * Math.PI * t * 0.8) : 0), n: 600, color: '#22c55e', label: 'OOK: taşıyıcı var / yok' },
  ],
  x0: 0,
  x1: 40,
  y0: -1.7,
  y1: 2.2,
  xlabel: 't (bit süresi = 10 birim)',
  ylabel: '',
  ticksY: [],
});

// ---------------------------------------------------------------- 32.5 sabitleri
const AS5 = 1.5;
const AN5 = 0.4;
const SNR5 = 20 * Math.log10(AS5 / AN5);
const RIN5 = 10000;
const RF_MAX5 = RIN5 * (VCC / (2 * AN5) - 1);
const SHANNON = (3000 * Math.log2(1 + 1000)) / 1000;
const hyst5 = (x) => (VCC * P(x, 'R_in').resistance) / (P(x, 'R_in').resistance + P(x, 'R_f').resistance);
const PAR_CODE = `// Cift eslik (even parity) ile hata sezme
const byte VERI = 0x5A;          // gonderilecek 8 bit: 0101 1010
const byte KANAL_HATASI = 0x00;  // kanalda bozulan bitler (XOR maskesi)

byte eslik(byte b) {             // 1'lerin sayisi tekse 1, ciftse 0
  byte p = 0;
  for (int i = 0; i < 8; i++) p ^= (b >> i) & 1;
  return p;
}

void setup() {
  Serial.begin(9600);
}

void loop() {
  byte p = eslik(VERI);                // gonderici eslik bitini ekler
  byte alinan = VERI ^ KANAL_HATASI;   // kanal bazi bitleri cevirir
  Serial.print("Gonderilen eslik biti: ");
  Serial.println(p);
  // ALICI: buraya eslik denetimini yaz
  delay(500);
}
`;
const PAR_SOL = PAR_CODE.replace('KANAL_HATASI = 0x00;', 'KANAL_HATASI = 0x04;').replace(
  '  // ALICI: buraya eslik denetimini yaz\n',
  '  if (eslik(alinan) == p) Serial.println("Hata yok");\n  else Serial.println("HATA sezildi");\n',
);
const snrPlot = plot({
  series: [{ fn: (d) => Math.log2(1 + 10 ** (d / 10)), label: 'C / B = log₂(1 + SNR)' }, { fn: (d) => d / 3.01, dash: true, label: '≈ SNR_dB / 3 (yüksek SNR)' }],
  x0: -10,
  x1: 40,
  y0: 0,
  y1: 14,
  xlabel: 'SNR (dB)',
  ylabel: 'bit/s / Hz',
  marks: [{ x: 0, y: 1, label: '0 dB → 1' }, { x: 30, y: Math.log2(1001), label: '30 dB → 9,97' }],
});

export const L32 = [
  // ------------------------------------------------------------------ 32.1
  {
    id: 'l32-am',
    level: 32,
    title: '32.1 Genlik modülasyonu ve zarf dedektörü',
    tagline: 'Taşıyıcı + iki yan bant = AM',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü × 3 (taşıyıcı ve iki yan bant)', 'Schottky diyot', 'Direnç (10 kΩ)', 'Kondansatör', 'Osiloskop'],
    goals: ['AM dalgasını taşıyıcı ve iki yan bandın toplamı olarak yazmak', 'Modülasyon indeksini zarftan ve spektrumdan bulmak', 'Zarf dedektöründe RC zaman sabitini seçmek', 'Aşırı modülasyonun ve yanlış RC’nin etkisini açıklamak'],
    theory: [
      { h: 'Neden modülasyon?' },
      { p: 'Ses gibi düşük frekanslı bir mesaj doğrudan yayınlanamaz: anten boyu dalga boyuyla orantılıdır ve bütün vericiler aynı bandı kullanırdı. Mesaj, yüksek frekanslı bir **taşıyıcının** genliğine (AM), frekansına (FM) ya da fazına (PM) bindirilir; her vericiye ayrı bir taşıyıcı frekansı verilir.' },
      { formula: 'v(t) = A_c·[1 + m·cos ω_m t]·sin ω_c t  =  A_c·sin ω_c t + (m·A_c/2)·sin(ω_c − ω_m)t + (m·A_c/2)·sin(ω_c + ω_m)t', where: 'm: modülasyon indeksi (0…1). Çarpım, trigonometrik özdeşlikle üç sinüsün toplamına açılır: taşıyıcı, alt yan bant, üst yan bant.' },
      { fig: amPlot, caption: 'AM dalgası ve zarfı. Zarftan: m = (V_max − V_min) / (V_max + V_min).' },
      { fig: spectrum('f_c', 'f_m', ['A_c', 'm·A_c / 2']), caption: 'AM spektrumu. Bilgi yan bantlardadır; tek tonlu mesajda bant genişliği 2·f_m.' },
      { p: `Simülatördeki sinyal jeneratörünün modülasyon girişi yoktur. Bu yüzden AM dalgası **denklemin sağ tarafından** kurulur: seri bağlı üç jeneratör — taşıyıcı ${FC1} Hz / ${AC1} V, yan bantlar ${FC1 - FM1} Hz ve ${FC1 + FM1} Hz / ${ASB1} V. Toplamları tam olarak f_m = ${FM1} Hz ile modüle edilmiş bir AM dalgasıdır ve m = 2·A_yb / A_c olur.` },
      { h: 'Zarf dedektörü' },
      { p: 'Diyot yalnızca pozitif tepeleri geçirir, kondansatör tepe değerini tutar, direnç onu yavaşça boşaltır. Çıkış taşıyıcının tepelerini birleştiren eğriyi, yani mesajı izler. Zaman sabiti iki sınır arasında seçilir:' },
      { formula: '1 / f_c  ≪  R·C  ≤  √(1 − m²) / (2π·f_m·m)', where: `Sol sınır aşılırsa çıkış taşıyıcıyı izler (büyük dalgacık); sağ sınır aşılırsa kondansatör zarfın inişine yetişemez (köşegen kırpılma). Burada 1/f_c = 0,5 ms ve sağ sınır ≈ ${fmt((Math.sqrt(1 - M1 * M1) / (2 * Math.PI * FM1 * M1)) * 1000, 1)} ms.` },
      { formula: 'P_yan bant / P_toplam = m² / (2 + m²)', where: 'm = 1’de bile gücün yalnız üçte biri bilgi taşır; taşıyıcı bastırılmış (DSB-SC) ve tek yan bant (SSB) yöntemleri bu yüzden geliştirilmiştir.' },
      { box: 'tip', text: 'Simülasyonda görülmeyenler: karıştırıcı (mikser), ara frekans katı, anten ve yayılım modellenmez; bunlar yalnız teoride anlatılır. Üç jeneratörün iç dirençleri (3 × 50 Ω) kondansatörü doldururken pozitif tepeleri bir miktar bastırır — gerçek bir kaynak empedansı etkisidir.' },
      { box: 'mistake', text: 'm > 1 (aşırı modülasyon): zarf sıfırı keser, taşıyıcının fazı ters döner. Zarf dedektörü mesajı değil doğrultulmuş halini verir; bozulma süzmeyle giderilemez.' },
    ],
    setup() {
      const L = lab();
      const gc = L.add('funcgen', { waveform: 'sine', freq: FC1, amplitude: AC1, offset: 0 }, -12, -6, 1);
      const g1 = L.add('funcgen', { waveform: 'sine', freq: FC1 - FM1, amplitude: ASB1, offset: 0 }, -12, 0, 1);
      const g2 = L.add('funcgen', { waveform: 'sine', freq: FC1 + FM1, amplitude: ASB1, offset: 0 }, -12, 6, 1);
      const d = L.add('schottky', {}, -3, -8);
      const r = L.add('resistor', { resistance: 10000 }, 3, -3, 1);
      const c = L.add('capacitor', { capacitance: 0.01, kind: 'film' }, 7, -3, 1);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, 4, 7);
      gc.label = 'Taşıyıcı';
      g1.label = 'Alt yan bant';
      g2.label = 'Üst yan bant';
      d.label = 'D';
      r.label = 'R';
      c.label = 'C';
      L.wire(L.T(gc, 'GND'), L.T(g1, 'Çıkış'), 'orange');
      L.wire(L.T(g1, 'GND'), L.T(g2, 'Çıkış'), 'orange');
      L.wire(L.T(gc, 'Çıkış'), L.T(d, 0), 'red');
      L.wire(L.T(d, 1), L.T(r, 0), 'green');
      L.wire(L.T(d, 1), L.T(c, 0), 'green');
      L.wire(L.T(r, 1), L.T(g2, 'GND'), 'black');
      L.wire(L.T(c, 1), L.T(g2, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(gc, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(d, 1), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g2, 'GND'), 'black');
      L.note('Seri üç jeneratör = AM dalgası (CH1) · Diyot + R‖C = zarf dedektörü (CH2)', 0, -12);
      return L.c;
    },
    setupText: `Seri bağlı üç sinüs jeneratörü: **taşıyıcı ${FC1} Hz / ${AC1} V**, **yan bantlar ${FC1 - FM1} Hz ve ${FC1 + FM1} Hz / ${ASB1} V**. Toplam (CH1) bir AM dalgasıdır. Schottky diyot, **R = 10 kΩ** ve şimdilik çok küçük **C = 10 nF** zarf dedektörünü oluşturuyor (CH2).`,
    steps: [
      { kind: 'calc', text: `Taşıyıcı ${AC1} V, yan bantların her biri ${ASB1} V. Modülasyon indeksi m kaç?`, unit: '', answer: M1, tol: 0.02, why: `Yan bant genliği m·A_c/2 → m = 2·${ASB1} / ${AC1} = ${fmt(M1, 1)}. Mesaj frekansı f_m = ${FC1 + FM1} − ${FC1} = ${FM1} Hz.` },
      { kind: 'calc', text: 'Zarfın en büyük değeri V_max = A_c·(1 + m) kaç volt?', unit: 'V', answer: AC1 * (1 + M1), tol: 0.02, why: `${AC1} · 1,5 = ${fmt(AC1 * (1 + M1), 0)} V; en küçük değer A_c·(1 − m) = ${fmt(AC1 * (1 - M1), 0)} V. Üç sinüs aynı anda tepe yaptığında genlikler toplanır.` },
      { kind: 'measure', text: 'CH1’de AM dalgasının **tepe-tepe** değerini ölç.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 1) ?? 0, tol: 0.05, abs: 0.2, why: `≈ 2·V_max = ${fmt(2 * AC1 * (1 + M1), 0)} V. Dalganın “şişip inceldiği” periyot 1/f_m = ${1000 / FM1} ms’dir.` },
      { text: 'CH2 şu an taşıyıcının yarım dalgalarını gösteriyor: RC = 0,1 ms çok küçük. **C**’yi değiştirerek zaman sabitini **2 ms ≤ R·C ≤ 8 ms** aralığına getir.', hint: 'R = 10 kΩ → C = 0,2…0,8 µF; örneğin 0,47 µF (RC = 4,7 ms).', check: (x) => { const rc = P(x, 'R').resistance * P(x, 'C').capacitance * 1e-6; return rc >= RC_LO && rc <= RC_HI && P(x, 'R').resistance >= 4700; }, why: 'RC artık taşıyıcı periyodunun (0,5 ms) ~10 katı: tepeler arasında gerilim tutulur. Aynı zamanda zarfın en hızlı inişini izleyecek kadar da kısadır.' },
      { kind: 'measure', text: 'CH2’de dedektör çıkışının (geri kazanılan mesaj) **tepe-tepe** değerini ölç.', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.08, abs: 0.2, why: `İdeal değer V_max − V_min = 2·m·A_c = ${fmt(2 * M1 * AC1, 0)} V. Diyot düşümü, kaynak iç dirençleri ve tepeler arası boşalma yüzünden biraz küçüktür (≈ 3,7 V). Çıkıştaki ${FM1} Hz’lik dalga mesajın kendisidir.` },
      { text: 'Yalnızca **yan bant genliklerini** değiştirerek modülasyonu **%100 (m = 1)** yap.', hint: 'm = 2·A_yb / A_c = 1 → iki yan bant da 2 V.', check: (x) => { const a = P(x, 'Alt yan bant').amplitude; const b = P(x, 'Üst yan bant').amplitude; const ac = P(x, 'Taşıyıcı').amplitude; return ac === AC1 && Math.abs(a - b) <= 0.05 && Math.abs((a + b) / ac - 1) <= 0.03; }, why: 'Zarf artık 0 ile 2·A_c arasında salınır; CH2’nin dibi sıfıra iner. Yan bant gücü toplamın üçte biridir — AM’de ulaşılabilecek en iyi oran.' },
      { kind: 'predict', text: 'C = 4,7 µF (RC = 47 ms) yapılırsa dedektör çıkışı nasıl olur?', options: ['Daha temiz ve daha büyük mesaj', 'Zarfın inişini izleyemez: köşegen kırpılma, mesaj genliği düşer', 'Çıkış sıfır olur'], answer: 1, why: 'Kondansatör R üzerinden zarfın düştüğünden daha yavaş boşalır; diyot kesimde kalır ve çıkış üstel bir doğru boyunca iner. Simülasyonda 25 Hz bileşeni yaklaşık yarıya düşer.' },
    ],
    quiz: [
      { q: 'Bir AM dalgasında V_max = 9 V, V_min = 3 V. Modülasyon indeksi?', options: ['0,33', '0,5', '0,67', '3'], answer: 1, explain: '(9 − 3) / (9 + 3) = 0,5.' },
      { q: 'f_c = 1 MHz taşıyıcı 5 kHz’e kadar ses ile modüle ediliyor. AM bant genişliği?', options: ['5 kHz', '10 kHz', '1 MHz', '2 MHz'], answer: 1, explain: 'BW = 2·f_m,max = 10 kHz (995 kHz…1005 kHz).' },
      { q: 'm = 1 iken yan bantlardaki güç toplam gücün ne kadarıdır?', options: ['%100', '%50', '%33', '%11'], answer: 2, explain: 'm² / (2 + m²) = 1/3.' },
      { q: 'Zarf dedektöründe RC taşıyıcı periyoduna yakın seçilirse?', options: ['Köşegen kırpılma olur', 'Çıkışta büyük taşıyıcı dalgacığı kalır', 'Diyot yanar', 'Mesaj frekansı değişir'], answer: 1, explain: 'Kondansatör iki tepe arasında fazla boşalır; RC ≫ 1/f_c olmalıdır.' },
    ],
    summary: ['AM = taşıyıcı + alt ve üst yan bant; yan bant genliği m·A_c/2, BW = 2·f_m.', 'm = (V_max − V_min)/(V_max + V_min); m > 1 bozulmadır.', 'Zarf dedektörü: 1/f_c ≪ RC ≤ √(1 − m²)/(2π f_m m).', 'Yan bant gücü oranı m²/(2 + m²): AM güç açısından verimsizdir.'],
  },

  // ------------------------------------------------------------------ 32.2
  {
    id: 'l32-kanal',
    level: 32,
    title: '32.2 Bant genişliği ve kanal seçimi',
    tagline: 'İki istasyondan birini LC ile ayıkla',
    duration: '35 dk',
    parts: ['Sinyal jeneratörü × 2 (iki “istasyon”)', 'Bobin (1 H)', 'Kondansatör', 'Direnç', 'Osiloskop'],
    goals: ['Frekans bölmeli çoğullamayı (FDM) ve kanal seçimini açıklamak', 'Yüklü Q ile seçicilik ve bant genişliği arasındaki ilişkiyi kullanmak', 'Komşu kanal bastırmasını dB olarak hesaplamak', 'Seçicilik ile sinyalin gerektirdiği bant genişliği arasındaki ödünleşimi görmek'],
    theory: [
      { h: 'Aynı ortam, birçok verici' },
      { p: 'Havada (ya da kabloda) aynı anda birçok vericinin sinyali **toplanmış** halde bulunur. Her vericiye ayrı bir frekans bandı verilirse (frekans bölmeli çoğullama, FDM) alıcı, istediği bandı geçiren bir süzgeçle kanalı seçer. Radyo ayar düğmesi bir LC devresinin rezonans frekansını kaydırır.' },
      { formula: 'f₀ = 1 / (2π√(LC))      Q = (1/R_t)·√(L/C)      BW = f₀ / Q = R_t / (2π·L)', where: 'R_t: döngüdeki toplam direnç (yük + kaynak iç dirençleri + sargı). Seri devrede BW yalnız R_t ve L’ye bağlıdır; C ile ayar yapılırken bant genişliği değişmez.' },
      { formula: '|H(f)| = 1 / √(1 + Q²·(f/f₀ − f₀/f)²)', where: 'Rezonanstaki değere göre normalize akım (ve V_R). Komşu kanalın bastırılması: 20·log₁₀|H(f_komşu)| dB.' },
      { fig: plot({ series: [3, 10, 30].map((q) => ({ pts: Array.from({ length: 201 }, (_, i) => { const u = 0.4 + (i / 200) * 2; return [u, 20 * Math.log10(1 / Math.sqrt(1 + q * q * (u - 1 / u) ** 2))]; }), label: `Q = ${q}` })), x0: 0.4, x1: 2.4, y0: -40, y1: 2, xlabel: 'f / f₀', ylabel: '|H| (dB)', hlines: [{ y: -3, label: '−3 dB' }], vlines: [{ x: 2, label: 'komşu kanal (2·f₀)' }] }), caption: 'Seçicilik eğrisi: Q büyüdükçe komşu kanal daha çok bastırılır ama geçirme bandı daralır.' },
      { h: 'Ne kadar dar?' },
      { p: 'Süzgeç istenen sinyalin **yan bantlarını** da geçirmelidir: AM için BW ≥ 2·f_m. Çok yüksek Q yan bantları keser (ses boğuklaşır, veri darbeleri yayılır); çok düşük Q komşu kanalı içeri alır. Gerçek alıcılar bu ikilemi süperheterodin yapıyla çözer: sinyal önce sabit bir **ara frekansa** kaydırılır, seçiciliği sabit ve dik bir ara frekans süzgeci sağlar.' },
      { p: `Bu devrede iki “istasyon” ${FA2} Hz ve ${FB2} Hz’de 2 V’luk iki jeneratördür ve seri bağlandıkları için gerilimleri toplanır. L = 1 H, C = 0,1 µF → f₀ ≈ ${fmt(F02, 1)} Hz; R_t = ${R2} + 2·50 + ${RL2} = ${RT2} Ω → Q ≈ ${fmt(Q2, 1)}, BW ≈ ${fmt(F02 / Q2, 1)} Hz.` },
      { box: 'tip', text: 'Karıştırıcı (frekans kaydırma) ve ara frekans katı simülatörde modellenmez; yalnız teoride yer alır. Ayrıca sayısal çözücü en yüksek frekanslı kaynağın periyodunu ~40 adıma böler: 1 kHz’deki ölçümler el hesabından birkaç yüzde sapabilir.' },
      { box: 'mistake', text: 'Q hesabında yalnız yük direncini almak. Jeneratörün 50 Ω’u ve bobin sargısı da döngüdedir; “yüklü Q” her zaman bobinin kendi Q’sundan küçüktür.' },
    ],
    setup() {
      const L = lab();
      const ga = L.add('funcgen', { waveform: 'sine', freq: FA2, amplitude: 2, offset: 0 }, -12, -4, 1);
      const gb = L.add('funcgen', { waveform: 'sine', freq: FB2, amplitude: 2, offset: 0 }, -12, 4, 1);
      const l = L.add('inductor', { inductance: 1000, resistance: RL2 }, -5, -8);
      const c = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, 1, -8);
      const r = L.add('resistor', { resistance: R2 }, 6, -2, 1);
      const sc = L.add('scope', { timeDiv: 0.002, vDiv1: 2, vDiv2: 1 }, 4, 8);
      ga.label = 'İstasyon A';
      gb.label = 'İstasyon B';
      l.label = 'L';
      c.label = 'C';
      r.label = 'R';
      L.wire(L.T(ga, 'GND'), L.T(gb, 'Çıkış'), 'orange');
      L.wire(L.T(ga, 'Çıkış'), L.T(l, 0), 'red');
      L.wire(L.T(l, 1), L.T(c, 0), 'orange');
      L.wire(L.T(c, 1), L.T(r, 0), 'green');
      L.wire(L.T(r, 1), L.T(gb, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(ga, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 0), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(gb, 'GND'), 'black');
      L.note('CH1: iki istasyonun toplamı (“anten”) · CH2: V_R (seçilen kanal)', 0, -12);
      return L.c;
    },
    setupText: `İki istasyon seri: **A = ${FA2} Hz**, **B = ${FB2} Hz** (ikisi de 2 V tepe). Toplam sinyal (CH1) **L = 1 H** (sargı ${RL2} Ω) → **C = 0,1 µF** → **R = ${R2} Ω** seri rezonans devresine giriyor; çıkış R üzerinden alınıyor (CH2).`,
    steps: [
      { kind: 'calc', text: 'L = 1 H, C = 0,1 µF. Devre hangi frekansa ayarlı (f₀, Hz)?', unit: 'Hz', answer: F02, tol: 0.02, why: `1 / (2π√(1 · 10⁻⁷)) ≈ ${fmt(F02, 1)} Hz: A istasyonuna (${FA2} Hz) ayarlı.` },
      { kind: 'calc', text: `Yüklü kalite faktörü Q kaç? (R_t = ${RT2} Ω)`, unit: '', answer: Q2, tol: 0.03, why: `√(L/C) = √(10⁷) ≈ 3162 Ω → Q = 3162 / ${RT2} ≈ ${fmt(Q2)}; BW = f₀/Q ≈ ${fmt(F02 / Q2, 1)} Hz.` },
      { kind: 'measure', text: 'CH2’de A istasyonunun (500 Hz) genliğini ölç (tepe, V). Dalga neredeyse saf sinüstür: tepe-tepe / 2.', unit: 'V', answer: (x) => scopeFit(x, first(x, 'scope'), 2, P(x, 'İstasyon A').freq)?.amp ?? 0, tol: 0.06, abs: 0.03, why: `Rezonansta gerilim dirençlere bölünür: 2 V · ${R2}/${RT2} ≈ ${fmt((2 * R2) / RT2)} V (500 Hz, f₀’ın hemen yanında olduğu için ≈ ${fmt(((2 * R2) / RT2) * hSel(FA2, C2, RT2))} V).` },
      { kind: 'calc', text: `B istasyonu (${FB2} Hz) A’ya göre kaç **dB** bastırılır? (pozitif sayı gir; |H| formülünü kullan)`, unit: 'dB', answer: REJ2, tol: 0.05, why: `f/f₀ = ${fmt(FB2 / F02, 3)} → Q·(f/f₀ − f₀/f) ≈ ${fmt(Q2 * (FB2 / F02 - F02 / FB2), 1)} → |H| ≈ ${fmt(hSel(FB2, C2, RT2), 3)} → ≈ ${fmt(REJ2, 1)} dB. CH2’de B, A’nın üzerinde küçük bir dalgacık olarak görünür.` },
      { text: 'A istasyonu f_m = 50 Hz’lik bir mesajla AM yayın yapacak: yan bantlar için **BW ≥ 100 Hz** gerekir. Yalnızca **R**’yi değiştirerek bant genişliğini **100…200 Hz** aralığına getir.', hint: 'BW = R_t / (2πL) ≥ 100 Hz → R_t ≥ 628 Ω → R ≥ 518 Ω; örneğin 560 Ω.', check: (x) => { const b = bw2(x); return b >= 100 && b <= 200; }, why: 'Direnç arttıkça Q düşer, bant genişler: yan bantlar geçer ama komşu kanal bastırması da azalır. Seçicilik ile bant genişliği birlikte iyileştirilemez.' },
      { text: 'Şimdi **C**’yi değiştirerek alıcıyı **B istasyonuna** (1000 Hz) ayarla.', hint: `C = 1 / ((2π·1000)²·L) ≈ ${fmt(CB2 * 1e9, 1)} nF = ${fmt(CB2 * 1e6, 4)} µF.`, check: (x) => detune2(x, P(x, 'İstasyon B').freq) <= 0.3 && Math.abs(P(x, 'İstasyon B').freq - FB2) < 1, why: 'Frekans iki katına çıktığı için kapasite dörtte birine indi (f₀ ∝ 1/√C). Radyodaki ayar kondansatörü tam olarak bunu yapar.' },
      { kind: 'measure', text: 'CH2’de B istasyonunun (1000 Hz) genliği şimdi kaç volt (tepe)?', unit: 'V', answer: (x) => scopeFit(x, first(x, 'scope'), 2, P(x, 'İstasyon B').freq)?.amp ?? 0, tol: 0.08, abs: 0.05, why: 'Rezonansta ≈ 2 V · R / R_t (R = 560 Ω için ≈ 1,67 V). Bant genişliği değişmedi ama Q = f₀/BW iki katına çıktı: aynı devre yüksek frekansta daha seçicidir.' },
    ],
    quiz: [
      { q: 'f₀ = 455 kHz, BW = 10 kHz olan ara frekans süzgecinin Q değeri?', options: ['4,55', '45,5', '455', '0,022'], answer: 1, explain: 'Q = f₀ / BW = 45,5.' },
      { q: 'Seri RLC’de yalnız C değiştirilerek ayar yapılırsa bant genişliği?', options: ['C ile doğru orantılı değişir', 'Değişmez (BW = R/2πL)', 'f₀ ile doğru orantılı artar', 'Sıfır olur'], answer: 1, explain: 'BW = R_t/(2πL); C’ye bağlı değildir.' },
      { q: 'Süzgecin bandı AM sinyalinin 2·f_m genişliğinden dar seçilirse?', options: ['Komşu kanal içeri girer', 'Yan bantlar zayıflar: mesajın yüksek frekansları kaybolur', 'Taşıyıcı frekansı kayar', 'Modülasyon indeksi artar'], answer: 1, explain: 'Bilgi yan bantlardadır; kesilirlerse mesaj bozulur.' },
      { q: 'Frekans bölmeli çoğullamada (FDM) kanallar nasıl ayrılır?', options: ['Farklı zaman dilimleriyle', 'Farklı taşıyıcı frekansları ve bant geçiren süzgeçlerle', 'Farklı genliklerle', 'Farklı kablolarla'], answer: 1, explain: 'Her kanal ayrı bir frekans bandını kullanır; alıcı süzgeçle seçer.' },
    ],
    summary: ['Kanal seçimi = istenen bandı geçiren, diğerlerini bastıran süzgeç.', 'Q = f₀/BW; seri RLC’de BW = R_t/(2πL), ayar C ile yapılır.', 'Komşu kanal bastırması: |H| = 1/√(1 + Q²(f/f₀ − f₀/f)²).', 'BW sinyalin bant genişliğinden (AM: 2f_m) dar olamaz: seçicilik–bant ödünleşimi.'],
  },

  // ------------------------------------------------------------------ 32.3
  {
    id: 'l32-pwm',
    level: 32,
    title: '32.3 Darbe modülasyonu: PWM üretimi ve demodülasyonu',
    tagline: 'Bilgi darbenin genişliğinde',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü × 2 (üçgen taşıyıcı, mesaj)', 'MCP6002 (karşılaştırıcı olarak)', '5 V kaynak', 'Direnç (10 kΩ)', 'Kondansatör', 'Osiloskop'],
    goals: ['PAM, PWM ve PPM’i ayırt etmek', 'Üçgen taşıyıcı ve karşılaştırıcıyla PWM üretmek (doğal örnekleme)', 'PWM’in ortalamasının D·V olduğunu ve alçak geçirenle mesajın geri kazanıldığını ölçmek', 'Dalgacık ile mesaj bant genişliği arasında süzgeç seçmek'],
    theory: [
      { h: 'Darbe modülasyonları' },
      { table: { head: ['Tür', 'Mesaj neyi değiştirir?', 'Özellik'], rows: [['PAM', 'Darbenin genliğini', 'Örneklemenin kendisi; gürültüye açık'], ['PWM', 'Darbenin genişliğini', 'Genlik sabit: anahtarlamalı yükselteç, motor sürme, D sınıfı ses'], ['PPM', 'Darbenin konumunu', 'Düşük ortalama güç: optik ve RC kumanda bağlantıları'], ['PCM', 'Örnekler sayıya (koda) çevrilir', 'Sayısal haberleşmenin temeli']] } },
      { h: 'Doğal örneklemeli PWM' },
      { p: 'Mesaj v_m, ondan çok daha hızlı bir **üçgen taşıyıcıyla** karşılaştırılır. Mesaj üçgenden büyükken çıkış HIGH’dır. Üçgen doğrusal olduğu için darbe genişliği mesajın o andaki değeriyle doğru orantılıdır.' },
      { fig: pwmPlot, caption: 'Üçgen (0,5…4,5 V) ile mesajın karşılaştırılması. Mesaj yükseldikçe darbeler genişler.' },
      { formula: 'D = (v_m − V_alt) / (V_üst − V_alt)        ⟨v_PWM⟩ = D · V_CC', where: `Burada üçgen ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V, V_CC = ${VCC} V → çıkışın ortalaması v_m ile doğrusal değişir; eğim V_CC / (V_üst − V_alt) = ${fmt(KPWM)} V/V.` },
      { h: 'Demodülasyon: yalnızca alçak geçiren' },
      { p: 'PWM dalgasının spektrumunda mesajın kendisi (ortalama terim) ile taşıyıcı frekansı ve katları çevresinde yan bantlar vardır. Köşe frekansı ikisinin arasında kalan bir alçak geçiren süzgeç taşıyıcıyı atar, mesajı bırakır:' },
      { formula: 'f_m  ≪  f_köşe = 1/(2πRC)  ≪  f_taşıyıcı        ΔV_dalgacık ≈ V_CC·D·(1 − D)·T / (RC)', where: 'Dalgacık D = 0,5’te en büyüktür. Örnekleme teoremiyle bağlantı: her taşıyıcı periyodu mesajdan bir örnek taşır, bu yüzden f_taşıyıcı > 2·f_m şarttır (uygulamada ≥ 10 kat).' },
      { box: 'tip', text: 'Simülatör, Arduino’nun `analogWrite` çıkışını anahtarlanan bir dalga olarak değil **ortalamasıyla** çözer; darbeleri görmek için bu derste PWM gerçek bir karşılaştırıcıyla üretiliyor. PAM ve PPM için hazır bir modülatör yoktur; onlar yalnız teoride kalır.' },
      { box: 'mistake', text: 'Mesajın üçgenin sınırlarını aşması: D %0 ya da %100’de kırpılır (aşırı modülasyon) ve geri kazanılan dalganın tepeleri düzleşir.' },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: VCC }, -16, 0, 1);
      const tri = L.add('funcgen', { waveform: 'triangle', freq: 1000, amplitude: TRI_PP / 2, offset: TRI_LO + TRI_PP / 2 }, -10, -7, 1);
      const msg = L.add('funcgen', { waveform: 'sine', freq: 5, amplitude: 0, offset: VM3 }, -10, 7, 1);
      const u = L.add('mcp6002', {}, -2, 0);
      const r = L.add('resistor', { resistance: 10000 }, 4, -4);
      const c = L.add('capacitor', { capacitance: 0.22, kind: 'film' }, 8, 0, 1);
      const sc = L.add('scope', { timeDiv: 0.02, vDiv1: 2, vDiv2: 1 }, 6, 9);
      ps.label = '5 V';
      tri.label = 'Taşıyıcı (üçgen)';
      msg.label = 'Mesaj';
      u.label = 'Karşılaştırıcı';
      r.label = 'R';
      c.label = 'C';
      const G = L.T(ps, '−');
      L.wire(L.T(u, 'VCC'), L.T(ps, '+'), 'red');
      L.wire(L.T(u, 'GND'), G, 'black');
      L.wire(L.T(tri, 'Çıkış'), L.T(u, 'IN1−'), 'orange');
      L.wire(L.T(tri, 'GND'), G, 'black');
      L.wire(L.T(msg, 'Çıkış'), L.T(u, 'IN1+'), 'green');
      L.wire(L.T(msg, 'GND'), G, 'black');
      L.wire(L.T(u, 'OUT1'), L.T(r, 0), 'yellow');
      L.wire(L.T(r, 1), L.T(c, 0), 'blue');
      L.wire(L.T(c, 1), G, 'black');
      L.wire(L.T(sc, 'CH1'), L.T(u, 'OUT1'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(c, 0), 'blue');
      L.wire(L.T(sc, 'GND'), G, 'black');
      L.note('Modülatör: mesaj (+) ile üçgen (−) karşılaştırılır · Demodülatör: R–C alçak geçiren', 0, -12);
      return L.c;
    },
    setupText: `**Üçgen taşıyıcı** 1 kHz, ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V; **mesaj** şimdilik sabit ${fmt(VM3, 1)} V (genliği 0 olan jeneratörün DC kayması). Raydan raya op-amp karşılaştırıcı olarak çalışıyor: çıkışı (CH1) 0/5 V PWM. **R = 10 kΩ, C = 0,22 µF** süzgecinin çıkışı CH2’de.`,
    steps: [
      { kind: 'calc', text: `Mesaj ${fmt(VM3, 1)} V, üçgen ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V. Doluluk oranı D yüzde kaç?`, unit: '%', answer: D3 * 100, tol: 0.03, why: `D = (${fmt(VM3, 1)} − ${fmt(TRI_LO, 1)}) / ${TRI_PP} = ${fmt(D3)} → %${D3 * 100}. CH1’de darbe 0,25 ms, periyot 1 ms.` },
      { kind: 'calc', text: 'Süzgeç çıkışının ortalaması ⟨v⟩ = D·V_CC kaç volt?', unit: 'V', answer: D3 * VCC, tol: 0.03, why: `${fmt(D3)} · ${VCC} = ${fmt(D3 * VCC)} V.` },
      { kind: 'measure', text: 'CH2’nin **ortalama** değerini ölç (dalgacığın ortası).', unit: 'V', answer: (x) => scopeWin(x, first(x, 'scope'), 2, 0.2)?.avg ?? 0, tol: 0.04, abs: 0.03, why: `≈ ${fmt(D3 * VCC)} V: alçak geçiren, darbe dizisinin ortalamasını alır. Üzerindeki ~0,4 V’luk 1 kHz dalgacık süzgecin yeterince dar olmadığını gösteriyor.` },
      { text: 'Mesaj jeneratörünün **DC kaymasını** değiştirerek süzgeç çıkışının ortalamasını **3,0 V ± 0,1 V** yap (genlik 0 kalsın).', hint: 'D = 3,0 / 5 = 0,6 → v_m = 0,5 + 0,6·4 = 2,9 V.', check: (x) => { const a = scopeWin(x, first(x, 'scope'), 2, 0.2)?.avg ?? 0; return Math.abs(a - 3) <= 0.1 && P(x, 'Mesaj').amplitude <= 0.05; }, why: 'Modülatör + süzgeç doğrusal bir “gerilim aktarıcı”dır: v_çıkış = 1,25·(v_m − 0,5). Bilgi darbe genişliğinde taşındı ve ortalama alınarak geri kazanıldı.' },
      { text: 'Şimdi gerçek bir mesaj gönder: mesaj jeneratörünü **5 Hz sinüs, genlik 1 V, DC kayma 2,5 V** yap.', hint: 'Mesaj 1,5…3,5 V arasında salınır; üçgenin sınırları (0,5…4,5 V) içinde kalır.', check: (x) => { const m = P(x, 'Mesaj'); const a = scopeFit(x, first(x, 'scope'), 2, m.freq)?.amp ?? 0; return m.waveform === 'sine' && Math.abs(m.amplitude - 1) <= 0.1 && Math.abs(m.offset - 2.5) <= 0.1 && Math.abs(m.freq - 5) <= 1 && a >= 1; }, why: 'CH1’de darbeler periyodik olarak genişleyip daralıyor; CH2’de 5 Hz’lik sinüs yeniden ortaya çıkıyor.' },
      { kind: 'measure', text: 'CH2’de geri kazanılan 5 Hz sinüsün **genliğini** ölç (tepe; 1 kHz dalgacığı sayma).', unit: 'V', answer: (x) => scopeFit(x, first(x, 'scope'), 2, P(x, 'Mesaj').freq)?.amp ?? 0, tol: 0.08, abs: 0.05, why: `Eğim ${fmt(KPWM)} V/V → 1 V’luk mesaj için ≈ ${fmt(KPWM * 0.99)} V (çıkış 0…5 V’a tam ulaşamadığı ve prob yükü yüzünden biraz az). Mesaj genliğe değil darbe genişliğine yazıldığı için karşılaştırıcı çıkışındaki genlik hataları onu bozmaz.` },
      { text: 'Dalgacık hâlâ büyük. Yalnızca **C**’yi değiştir: dalgacık **≤ 0,2 V** olsun ama köşe frekansı **10 Hz’in altına inmesin**.', hint: 'ΔV ≈ 5·0,25·1 ms / RC ≤ 0,2 V → RC ≥ 6,25 ms; f_köşe ≥ 10 Hz → RC ≤ 15,9 ms. R = 10 kΩ → C ≈ 1 µF.', check: (x) => { const rc = P(x, 'R').resistance * P(x, 'C').capacitance * 1e-6; return rc >= 0.00625 && rc <= 0.0159 && P(x, 'Mesaj').amplitude >= 0.9; }, why: 'f_köşe ≈ 16 Hz: taşıyıcı (1 kHz) 60 kat bastırılır, 5 Hz mesaj neredeyse zayıflamaz. Taşıyıcı ile mesaj frekansı arasındaki bu boşluk, örnekleme teoreminin gerektirdiği “koruma bandı”dır.' },
    ],
    quiz: [
      { q: '0/12 V, %30 doluluk oranlı PWM’in ortalaması?', options: ['3,6 V', '4 V', '8,4 V', '12 V'], answer: 0, explain: 'D·V = 0,3 · 12 = 3,6 V.' },
      { q: 'Mesajın en yüksek frekansı 3 kHz ise PWM taşıyıcısı kuramsal olarak en az?', options: ['1,5 kHz', '3 kHz', '6 kHz', '30 Hz'], answer: 2, explain: 'Her periyot bir örnektir: f_taşıyıcı > 2·f_m (uygulamada çok daha fazlası).' },
      { q: 'PWM’de bilgi neden genlik gürültüsüne PAM’den daha dayanıklıdır?', options: ['Daha yüksek gerilim kullanır', 'Bilgi kenarların zamanlamasındadır; genlik sınırlanıp yeniden üretilebilir', 'Bant genişliği daha dardır', 'Taşıyıcı sinüstür'], answer: 1, explain: 'Alıcı darbeyi karşılaştırıcıyla temizleyebilir; genlik bozulması bilgiye dokunmaz.' },
      { q: 'Alçak geçirenin RC’si gereğinden büyük seçilirse?', options: ['Dalgacık artar', 'Mesajın kendisi de zayıflar ve gecikir', 'Doluluk oranı değişir', 'Taşıyıcı frekansı düşer'], answer: 1, explain: 'Köşe frekansı mesaj bandının içine iner.' },
    ],
    summary: ['PAM genliği, PWM genişliği, PPM konumu değiştirir; PCM örnekleri kodlar.', 'Üçgen + karşılaştırıcı: D = (v_m − V_alt)/(V_üst − V_alt).', 'Demodülasyon alçak geçirendir: ⟨v⟩ = D·V_CC.', 'f_m ≪ f_köşe ≪ f_taşıyıcı; dalgacık ≈ V·D(1 − D)·T/RC.'],
  },

  // ------------------------------------------------------------------ 32.4
  {
    id: 'l32-fsk',
    level: 32,
    title: '32.4 Sayısal modülasyon: OOK ve FSK',
    tagline: 'Bitleri iki frekansla gönder, süzgeçle geri al',
    duration: '45 dk',
    parts: ['Sinyal jeneratörü × 3 (mark, space, veri)', 'CD4011 (4 NAND: veri seçici)', 'Bobin + kondansatör (tank)', 'Diyot (1N4148), R_e, C_e', 'LM393 karşılaştırıcı', 'Osiloskop × 2'],
    goals: ['ASK/OOK, FSK ve PSK’yi tanımak', 'Eşevresiz (zarf dedektörlü) FSK alıcısının katlarını izlemek', 'Zarf süzgecinin bit kenarlarına eklediği gecikmeyi hesaplayıp ölçmek', 'Bit hızı ile süzgeç zaman sabiti ve bant genişliği arasındaki ilişkiyi kurmak'],
    theory: [
      { h: 'Bitleri taşıyıcıya bindirmek' },
      { table: { head: ['Yöntem', '1 biti', '0 biti', 'Yaklaşık bant genişliği'], rows: [['OOK (ASK)', 'Taşıyıcı var', 'Taşıyıcı yok', '≈ 2·R_b'], ['FSK', 'f_mark', 'f_space', '≈ |f_mark − f_space| + 2·R_b'], ['BPSK', 'Faz 0°', 'Faz 180°', '≈ 2·R_b (eşevreli alıcı gerekir)']] } },
      { fig: fskPlot, caption: 'Aynı veri için FSK ve OOK dalgaları. FSK, birbirini tamamlayan iki OOK dalgasının toplamıdır.' },
      { p: 'Bu devrede dört NAND kapısı bir **veri seçici** oluşturur: veri 1 iken **mark** jeneratörünün, 0 iken **space** jeneratörünün kare dalgası hatta çıkar. Yalnızca mark kolu bırakılırsa OOK elde edilir; alıcı zaten yalnız mark frekansını dinlediği için ikisini aynı biçimde çözer.' },
      { h: 'Eşevresiz alıcı' },
      { p: `**1) Bant geçiren:** R_s = 10 kΩ üzerinden sürülen paralel LC tankı (L = 100 mH, C_t = 100 nF) yalnız f₀ çevresini geçirir; kare dalganın harmoniklerini de atar. **2) Zarf dedektörü:** diyot + R_e‖C_e, tank gerilimini “mark var/yok” seviyesine çevirir. **3) Karar devresi:** karşılaştırıcı zarfı bir eşikle karşılaştırıp temiz 0/5 V bit üretir. Eşikte küçük bir histerezis vardır (V_TH ≈ ${fmt(VTH4)} V, V_TL ≈ ${fmt(VTL4)} V; ayrıntısı 32.5’te); LM393’ün ikinci yarısı çıkışı eviriyor.` },
      { formula: 't_gecikme ≈ τ·ln(V_H / V_TL)        τ = (R_e ‖ R_prob)·C_e', where: `Mark bittiğinde zarf V_H’den üstel olarak boşalır ve V_TL’yi geçince çıkış düşer. R_prob = 1 MΩ osiloskop girişidir: τ = (47k ‖ 1M) · 0,22 µF ≈ ${fmt(TAU4 * 1000, 2)} ms.` },
      { h: 'Bit hızı sınırı' },
      { p: 'Zarf süzgeci taşıyıcı dalgacığını bastıracak kadar yavaş, bit kenarlarını izleyecek kadar hızlı olmalıdır: 1/f_c ≪ τ ≪ T_b. Tankın kendisi de Q/(π·f₀) kadar bir kurulma süresi ekler. Bit hızı arttıkça hem süzgeçler hızlanmalı hem de kanal bandı genişlemelidir — bant genişliği ile bit hızı aynı madalyonun iki yüzüdür (Nyquist: B Hz’lik kanaldan en çok 2B sembol/s).' },
      { box: 'tip', text: 'Simülatörde Arduino `tone()` çıkışı gerçek bir kare dalga olarak değil ortalamasıyla çözülür; bu yüzden iki frekans sinyal jeneratörleriyle üretiliyor. PSK için gereken eşevreli (taşıyıcıyı yeniden üreten) alıcı ve FM/PLL modellenmez; yalnız teoride yer alır.' },
      { box: 'mistake', text: 'Mark ve space frekanslarını tank bandının içine birlikte sığdırmak ya da space’in bir harmoniğini mark’a denk getirmek (ör. 530 Hz × 3): alıcı iki durumu ayırt edemez.' },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: VCC }, -22, 0, 1);
      const sq = (f, z) => L.add('funcgen', { waveform: 'square', freq: f, amplitude: 2.5, offset: 2.5, duty: 50 }, -16, z, 1);
      const gm = sq(1200, -8);
      const gs = sq(900, 0);
      const gd = sq(10, 8);
      const u = L.add('cd4011', {}, -8, 0);
      const rs = L.add('resistor', { resistance: 10000 }, -3, -5);
      const l = L.add('inductor', { inductance: 100, resistance: 1 }, 0, 0, 1);
      const ct = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, 3, 0, 1);
      const d = L.add('diode', { model: '1N4148' }, 6, -5);
      const re = L.add('resistor', { resistance: RE4 }, 9, 0, 1);
      const ce = L.add('capacitor', { capacitance: 0.22, kind: 'film' }, 12, 0, 1);
      const cmp = L.add('lm393', {}, 18, 0);
      const ra = L.add('resistor', { resistance: 33000 }, 15, -7, 1);
      const rb = L.add('resistor', { resistance: 10000 }, 15, 6, 1);
      const rf = L.add('resistor', { resistance: 100000 }, 18, -5);
      const rp1 = L.add('resistor', { resistance: 4700 }, 21, -7, 1);
      const rp2 = L.add('resistor', { resistance: 4700 }, 24, -7, 1);
      const s1 = L.add('scope', { timeDiv: 0.02, vDiv1: 2, vDiv2: 2 }, -4, 12);
      const s2 = L.add('scope', { timeDiv: 0.02, vDiv1: 1, vDiv2: 1 }, 10, 12);
      ps.label = '5 V';
      gm.label = 'Mark';
      gs.label = 'Space';
      gd.label = 'Veri';
      u.label = 'Veri seçici';
      rs.label = 'R_s';
      l.label = 'L';
      ct.label = 'C_t';
      d.label = 'D';
      re.label = 'R_e';
      ce.label = 'C_e';
      cmp.label = 'Karar devresi';
      rf.label = 'R_h';
      s1.label = 'Veri / Çıkış';
      s2.label = 'Tank / Zarf';
      const G = L.T(ps, '−');
      const V = L.T(ps, '+');
      for (const g of [gm, gs, gd]) L.wire(L.T(g, 'GND'), G, 'black');
      L.wire(L.T(u, 'VDD'), V, 'red');
      L.wire(L.T(u, 'VSS'), G, 'black');
      // J = NAND(veri, mark) · K = NOT veri · L = NAND(K, space) · M = NAND(J, L)
      L.wire(L.T(gd, 'Çıkış'), L.T(u, 'A'), 'green');
      L.wire(L.T(gm, 'Çıkış'), L.T(u, 'B'), 'orange');
      L.wire(L.T(gd, 'Çıkış'), L.T(u, 'C'), 'green');
      L.wire(L.T(gd, 'Çıkış'), L.T(u, 'D'), 'green');
      L.wire(L.T(u, 'K'), L.T(u, 'E'), 'white');
      L.wire(L.T(gs, 'Çıkış'), L.T(u, 'F'), 'orange');
      L.wire(L.T(u, 'J'), L.T(u, 'G'), 'white');
      L.wire(L.T(u, 'L'), L.T(u, 'H'), 'white');
      L.wire(L.T(u, 'M'), L.T(rs, 0), 'yellow');
      L.wire(L.T(rs, 1), L.T(l, 0), 'yellow');
      L.wire(L.T(rs, 1), L.T(ct, 0), 'yellow');
      L.wire(L.T(l, 1), G, 'black');
      L.wire(L.T(ct, 1), G, 'black');
      L.wire(L.T(rs, 1), L.T(d, 0), 'yellow');
      L.wire(L.T(d, 1), L.T(re, 0), 'blue');
      L.wire(L.T(d, 1), L.T(ce, 0), 'blue');
      L.wire(L.T(re, 1), G, 'black');
      L.wire(L.T(ce, 1), G, 'black');
      L.wire(L.T(cmp, 'VCC'), V, 'red');
      L.wire(L.T(cmp, 'GND'), G, 'black');
      L.wire(L.T(d, 1), L.T(cmp, 'IN1−'), 'blue');
      L.wire(L.T(ra, 0), V, 'red');
      L.wire(L.T(ra, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), G, 'black');
      L.wire(L.T(ra, 1), L.T(cmp, 'IN1+'), 'orange');
      L.wire(L.T(rf, 0), L.T(cmp, 'IN1+'), 'orange');
      L.wire(L.T(rf, 1), L.T(cmp, 'OUT1'), 'white');
      L.wire(L.T(rp1, 0), V, 'red');
      L.wire(L.T(rp1, 1), L.T(cmp, 'OUT1'), 'white');
      L.wire(L.T(cmp, 'IN2−'), L.T(cmp, 'OUT1'), 'white');
      L.wire(L.T(cmp, 'IN2+'), L.T(cmp, 'IN1+'), 'orange');
      L.wire(L.T(rp2, 0), V, 'red');
      L.wire(L.T(rp2, 1), L.T(cmp, 'OUT2'), 'green');
      L.wire(L.T(s1, 'CH1'), L.T(gd, 'Çıkış'), 'yellow');
      L.wire(L.T(s1, 'CH2'), L.T(cmp, 'OUT2'), 'blue');
      L.wire(L.T(s1, 'GND'), G, 'black');
      L.wire(L.T(s2, 'CH1'), L.T(rs, 1), 'yellow');
      L.wire(L.T(s2, 'CH2'), L.T(d, 1), 'blue');
      L.wire(L.T(s2, 'GND'), G, 'black');
      L.note('VERİCİ: veri → mark / space seçici', -12, -13);
      L.note('ALICI: tank (bant geçiren) → zarf dedektörü → karar devresi', 10, -13);
      return L.c;
    },
    setupText: '**Verici:** “Veri” jeneratörü (10 Hz kare = 1010… bit dizisi) NAND’lerle **Mark** (şu an 1200 Hz) ve **Space** (900 Hz) kare dalgaları arasında seçim yapıyor. **Alıcı:** R_s + L‖C_t tankı → 1N4148 + R_e‖C_e zarf dedektörü → LM393. “Veri / Çıkış” osiloskobu gönderilen (CH1) ve alınan (CH2) bitleri, “Tank / Zarf” osiloskobu ara katları gösteriyor. Alıcı şu an hiçbir şey çözemiyor.',
    steps: [
      { kind: 'calc', text: 'Tank devresi (L = 100 mH, C_t = 100 nF) hangi frekansı geçirir (Hz)?', unit: 'Hz', answer: F04, tol: 0.02, why: `1 / (2π√(0,1 · 10⁻⁷)) ≈ ${fmt(F04, 0)} Hz. Mark 1200 Hz’de olduğu için tank gerilimi küçük kalıyor ve zarf eşiğe ulaşamıyor.` },
      { text: '**Mark** jeneratörünün frekansını tankın rezonansına ayarla; “Veri / Çıkış” osiloskobunda CH2 veriyi izlesin.', hint: `f_mark ≈ ${Math.round(F04)} Hz. Space 900 Hz’de kalsın.`, check: (x) => Math.abs(P(x, 'Space').freq - 900) < 1 && fskOk(x, 0.8), why: 'Veri 1 iken tank rezonansa girip zarfı eşiğin üstüne çıkarıyor; veri 0 iken 900 Hz bastırılıyor. Alıcı frekansı genliğe, genliği bite çevirdi.' },
      { kind: 'measure', text: '“Tank / Zarf” osiloskobunda CH2’nin (zarf) mark sırasındaki **tepe** değerini ölç.', unit: 'V', answer: (x) => scopeWin(x, scopeOf(x, 'Tank / Zarf'), 2, 0.2)?.hi ?? 0, tol: 0.06, abs: 0.08, why: `≈ ${fmt(VH4)} V: tank tepe gerilimi (≈ 2,2 V) eksi diyot düşümü. Üst eşik ${fmt(VTH4)} V’un üzerinde olduğu için çıkış HIGH olur.` },
      { kind: 'calc', text: 'Veri 10 Hz’lik kare dalga: her yarı periyot bir bit. Bit süresi T_b kaç **ms**?', unit: 'ms', answer: 50, tol: 0.02, why: 'Periyot 100 ms, iki bit içerir → T_b = 50 ms, bit hızı R_b = 20 bit/s.' },
      { kind: 'calc', text: `Mark bitince zarf ${fmt(VH4)} V’tan boşalır; çıkış ${fmt(VTL4)} V’ta düşer. τ = ${fmt(TAU4 * 1000, 2)} ms ile düşen kenardaki gecikme kaç **ms**?`, unit: 'ms', answer: TD4 * 1000, tol: 0.08, why: `t = τ·ln(V_H / V_TL) = ${fmt(TAU4 * 1000, 2)} · ln(${fmt(VH4)} / ${fmt(VTL4)}) ≈ ${fmt(TD4 * 1000, 1)} ms.` },
      { kind: 'measure', text: '“Veri / Çıkış” osiloskobunda verinin düşen kenarı ile çıkışın düşen kenarı arasındaki gecikmeyi ölç (**ms**).', unit: 'ms', answer: (x) => fallDelay(x, scopeOf(x, 'Veri / Çıkış')) * 1000, tol: 0.1, abs: 0.4, why: `≈ ${fmt(TD4 * 1000, 1)} ms: hesapla uyuşur. Yükselen kenardaki gecikme daha kısadır (tankın kurulması + kondansatörün diyottan dolması). Bu iki gecikme bitleri çarpıtır.` },
      { text: 'Bit hızını **en az 50 bit/s** yap (Veri ≥ 25 Hz) ve **C_e**’yi küçülterek alıcının bitleri yine doğru çözmesini sağla.', hint: 'T_b = 20 ms oldu; τ ≈ T_b/10 → C_e ≈ 47 nF (0,047 µF). Çok küçültürsen taşıyıcı dalgacığı eşikte titreşim yapar.', check: (x) => P(x, 'Veri').freq >= 25 && fskOk(x, 0.83), why: 'Gecikme τ ile orantılıdır; bit süresi kısaldıkça zarf süzgeci hızlanmalıdır. Alt sınırı taşıyıcı periyodu (0,63 ms) koyar: bit hızını artırmanın yolu daha yüksek taşıyıcı ve daha geniş banttır.' },
    ],
    quiz: [
      { q: 'OOK ile 1200 bit/s gönderiliyor. Yaklaşık (sıfırdan sıfıra) bant genişliği?', options: ['600 Hz', '1200 Hz', '2400 Hz', '12 kHz'], answer: 2, explain: '≈ 2·R_b = 2400 Hz.' },
      { q: 'f_mark = 1200 Hz, f_space = 2200 Hz, R_b = 300 bit/s olan FSK için yaklaşık bant genişliği?', options: ['300 Hz', '1000 Hz', '1600 Hz', '3400 Hz'], answer: 2, explain: '|Δf| + 2·R_b = 1000 + 600 = 1600 Hz.' },
      { q: 'Eşevresiz FSK alıcısında bant geçiren süzgeçten sonra gelen kat?', options: ['Karıştırıcı', 'Zarf dedektörü', 'Faz kilitlemeli döngü', 'Örnekle-tut'], answer: 1, explain: 'Süzgeç frekansı genliğe çevirir; zarf dedektörü genliği seviye yapar; karşılaştırıcı karar verir.' },
      { q: 'B = 3 kHz’lik gürültüsüz bir kanaldan ikili (2 seviyeli) işaretleşmeyle en çok kaç bit/s geçer?', options: ['1,5 kbit/s', '3 kbit/s', '6 kbit/s', 'Sınırsız'], answer: 2, explain: 'Nyquist: 2B sembol/s; ikili işaretleşmede 6 kbit/s.' },
    ],
    summary: ['OOK: taşıyıcı var/yok; FSK: iki frekans; PSK: iki faz.', 'Eşevresiz alıcı: bant geçiren → zarf dedektörü → karşılaştırıcı.', 'Zarf süzgeci: 1/f_c ≪ τ ≪ T_b; gecikme ≈ τ·ln(V_H/V_eşik).', 'Bit hızı arttıkça gereken bant genişliği artar: OOK ≈ 2R_b, FSK ≈ Δf + 2R_b.'],
  },

  // ------------------------------------------------------------------ 32.5
  {
    id: 'l32-gurultu',
    level: 32,
    title: '32.5 Gürültü, SNR, kanal kapasitesi ve hata sezme',
    tagline: 'Histerezis ve eşlik bitiyle gürültüye karşı',
    duration: '40 dk',
    parts: ['Sinyal jeneratörü × 2 (veri sinyali, girişim)', 'LM393 karşılaştırıcı', 'Dirençler', 'Multimetre', 'Osiloskop', 'Arduino Uno (eşlik biti kodu)'],
    goals: ['Sinyal–gürültü oranını dB olarak hesaplamak', 'Shannon kapasitesini ve bant genişliği–SNR takasını kullanmak', 'Karar devresine histerezis ekleyerek gürültü bağışıklığı sağlamak', 'Eşlik bitiyle tek bit hatasını sezmek ve sınırını bilmek'],
    theory: [
      { h: 'Gürültü ve SNR' },
      { p: 'Her kanal sinyale gürültü ekler: dirençlerin ısıl gürültüsü (P_n = k·T·B — bant genişliğiyle orantılı), yarı iletken gürültüsü, başka vericilerden girişim. Alıcının başarısını gürültünün mutlak değeri değil, sinyale **oranı** belirler:' },
      { formula: 'SNR = P_s / P_n = (V_s,rms / V_n,rms)²        SNR_dB = 10·log₁₀(P_s/P_n) = 20·log₁₀(V_s / V_n)', where: 'Aynı dirençte ölçülen RMS gerilimler. İki sinüs için RMS oranı tepe oranına eşittir.' },
      { h: 'Shannon kapasitesi' },
      { formula: 'C = B · log₂(1 + SNR)   [bit/s]', where: 'B: bant genişliği (Hz), SNR: doğrusal güç oranı (dB değil!). Bu hızın altında, uygun kodlamayla hata olasılığı istenildiği kadar küçültülebilir; üstünde hiçbir yöntemle hatasız iletim olmaz.' },
      { fig: snrPlot, caption: 'Hz başına kapasite. Yüksek SNR’de her 3 dB yaklaşık 1 bit/s/Hz kazandırır; bant genişliği ise kapasiteyi doğrusal artırır.' },
      { h: 'Karar devresinde histerezis' },
      { p: 'Tek eşikli bir karşılaştırıcı, sinyal eşikten geçerken üzerindeki gürültü yüzünden defalarca konum değiştirir: tek bir kenar yerine bir **darbe salvosu** çıkar. Çıkıştan + girişe pozitif geri besleme (Schmitt) iki eşik oluşturur; gürültünün tepe-tepe değeri eşikler arasındaki farktan küçük kaldıkça çıkış tek kez değişir.' },
      { formula: 'ΔV_H = V_TH − V_TL ≈ V_CC · R_in / (R_in + R_f)        koşul:  ΔV_H > V_gürültü,tepe-tepe', where: 'R_in: sinyalle + giriş arasındaki direnç, R_f: çıkıştan + girişe geri besleme. Bedeli: karar anı gecikir ve ΔV_H’den küçük sinyaller hiç algılanmaz.' },
      { h: 'Hata sezme: eşlik biti' },
      { p: 'Gürültü yine de bir biti çevirebilir. Gönderici veriye, 1’lerin toplam sayısını çift yapan bir **eşlik biti** ekler; alıcı sayıyı yeniden hesaplar. Tek sayıda bit hatası yakalanır, **çift sayıda hata gözden kaçar** ve hatanın yeri bilinmez. Daha güçlü kodlar (CRC, Hamming) daha çok artıklıkla daha fazlasını sezer ya da düzeltir — Shannon’ın vaat ettiği “kodlamayla hatasız iletim”in ilk adımıdır.' },
      { box: 'tip', text: 'Simülatörde rastgele gürültü kaynağı yoktur. Bu derste “gürültü” yerine veri sinyaline seri bağlı 430 Hz’lik küçük bir sinüs (belirli bir girişim) kullanılıyor; SNR tanımı ve histerezisin etkisi aynen geçerlidir ama bit hata oranı (BER) gibi istatistiksel büyüklükler ölçülemez.' },
      { box: 'mistake', text: 'Shannon formülüne dB değerini doğrudan yazmak. 30 dB → SNR = 10³; log₂(1 + 30) değil log₂(1 + 1000) alınır.' },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: VCC }, -18, 0, 1);
      const gs = L.add('funcgen', { waveform: 'sine', freq: 50, amplitude: AS5, offset: 2.5 }, -12, 5, 1);
      const gn = L.add('funcgen', { waveform: 'sine', freq: 430, amplitude: AN5, offset: 0 }, -12, -4, 1);
      const rin = L.add('resistor', { resistance: RIN5 }, -6, -8);
      const cmp = L.add('lm393', {}, 0, 0);
      const ra = L.add('resistor', { resistance: 10000 }, -5, 5, 1);
      const rb = L.add('resistor', { resistance: 10000 }, -2, 8, 1);
      const rp = L.add('resistor', { resistance: 1000 }, 5, -5, 1);
      const rf = L.add('resistor', { resistance: 1000000 }, 1, -8);
      const sc = L.add('scope', { timeDiv: 0.01, vDiv1: 1, vDiv2: 2 }, 8, 7);
      const m = L.add('multimeter', { mode: 'vac' }, -12, -11);
      const uno = L.add('uno', { code: PAR_CODE }, 16, -6);
      ps.label = '5 V';
      gs.label = 'Sinyal';
      gn.label = 'Gürültü';
      rin.label = 'R_in';
      rf.label = 'R_f';
      cmp.label = 'Karar devresi';
      m.label = 'V_gürültü (RMS)';
      uno.label = 'Eşlik biti';
      const G = L.T(ps, '−');
      const V = L.T(ps, '+');
      L.wire(L.T(gs, 'GND'), G, 'black');
      L.wire(L.T(gs, 'Çıkış'), L.T(gn, 'GND'), 'orange');
      L.wire(L.T(gn, 'Çıkış'), L.T(rin, 0), 'yellow');
      L.wire(L.T(rin, 1), L.T(cmp, 'IN1+'), 'yellow');
      L.wire(L.T(rf, 0), L.T(cmp, 'IN1+'), 'yellow');
      L.wire(L.T(rf, 1), L.T(cmp, 'OUT1'), 'blue');
      L.wire(L.T(ra, 0), V, 'red');
      L.wire(L.T(ra, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), G, 'black');
      L.wire(L.T(ra, 1), L.T(cmp, 'IN1−'), 'orange');
      L.wire(L.T(rp, 0), V, 'red');
      L.wire(L.T(rp, 1), L.T(cmp, 'OUT1'), 'blue');
      L.wire(L.T(cmp, 'VCC'), V, 'red');
      L.wire(L.T(cmp, 'GND'), G, 'black');
      L.wire(L.T(sc, 'CH1'), L.T(gn, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(cmp, 'OUT1'), 'blue');
      L.wire(L.T(sc, 'GND'), G, 'black');
      L.wire(L.T(m, 0), L.T(gn, 'Çıkış'), 'white');
      L.wire(L.T(m, 1), L.T(gn, 'GND'), 'white');
      L.note('Sinyal + gürültü → R_in → karşılaştırıcı (+) · eşik 2,5 V · R_f: histerezis', -2, -13);
      L.note('Arduino devreye bağlı değil: eşlik biti programını çalıştırır (Seri Monitör)', 16, -11);
      return L.c;
    },
    setupText: `**Sinyal:** 50 Hz sinüs, ${fmt(AS5, 1)} V tepe, 2,5 V ortalama (yavaş bir veri dalgası). Ona seri **Gürültü:** 430 Hz, ${fmt(AN5, 1)} V tepe. Toplam (CH1) **R_in = 10 kΩ** üzerinden LM393’ün + girişine gidiyor; − giriş 2,5 V eşikte. **R_f = 1 MΩ** neredeyse hiç histerezis sağlamıyor. Çıkış CH2’de. Kenardaki Arduino eşlik biti programını çalıştırıyor.`,
    steps: [
      { kind: 'measure', text: 'Multimetreden gürültü geriliminin RMS değerini oku.', unit: 'V', answer: (x) => mmOf(x, 'V_gürültü (RMS)'), tol: 0.03, abs: 0.01, why: `Sinüs için V_rms = V_tepe/√2 = ${fmt(AN5, 1)}/1,414 ≈ ${fmt(AN5 / Math.SQRT2, 3)} V. Sinyalin AC bileşeni: ${fmt(AS5, 1)}/√2 ≈ ${fmt(AS5 / Math.SQRT2, 3)} V.` },
      { kind: 'calc', text: `Sinyal ${fmt(AS5 / Math.SQRT2, 3)} V RMS, gürültü ${fmt(AN5 / Math.SQRT2, 3)} V RMS. SNR kaç **dB**?`, unit: 'dB', answer: SNR5, tol: 0.03, why: `20·log₁₀(${fmt(AS5 / Math.SQRT2, 3)} / ${fmt(AN5 / Math.SQRT2, 3)}) = 20·log₁₀(${fmt(AS5 / AN5)}) ≈ ${fmt(SNR5, 1)} dB (güç oranı ≈ ${fmt((AS5 / AN5) ** 2, 1)}).` },
      { kind: 'measure', text: 'CH2’de 100 ms’lik ekranda (10 bölme) kaç **yükselen kenar** var? Temiz bir 50 Hz sinyalde 5 olmalıydı.', unit: 'adet', answer: (x) => risingEdges(x, first(x, 'scope'), 2, 0.1), tol: 0.12, abs: 1, why: 'Sinyal 2,5 V eşiğinden geçerken gürültü onu eşiğin iki yanına birkaç kez taşıyor: her geçişte fazladan darbeler oluşuyor. Bir sayıcı ya da UART alıcısı bunları ayrı bitler sanardı.' },
      { kind: 'calc', text: `Gürültü tepe-tepe ${fmt(2 * AN5, 1)} V. ΔV_H ≥ ${fmt(2 * AN5, 1)} V için R_f **en çok** kaç **kΩ** olabilir? (R_in = 10 kΩ, V_CC = 5 V)`, unit: 'kΩ', answer: RF_MAX5 / 1000, tol: 0.05, why: `5·10 / (10 + R_f) ≥ ${fmt(2 * AN5, 1)} → R_f ≤ 10·(5/${fmt(2 * AN5, 1)} − 1) = ${fmt(RF_MAX5 / 1000, 1)} kΩ.` },
      { text: '**R_f**’yi histerezis gürültünün tepe-tepe değerini aşacak biçimde değiştir; çıkış 100 ms’de tam **5** temiz darbe versin. (R_f’yi 15 kΩ’un altına indirme.)', hint: 'Standart değer: 47 kΩ → ΔV_H ≈ 5·10/57 ≈ 0,88 V.', check: (x) => { const rf = P(x, 'R_f').resistance; return rf >= 15000 && hyst5(x) >= 2 * P(x, 'Gürültü').amplitude && P(x, 'Gürültü').amplitude >= AN5 && risingEdges(x, first(x, 'scope'), 2, 0.1) === 5; }, why: 'Çıkış HIGH olunca eşik aşağı, LOW olunca yukarı kayıyor; gürültü tek başına aradaki boşluğu aşamıyor. Bu örnekte daha küçük bir histerezis de darbeleri temizleyebilir, ama garanti için ΔV_H gürültünün tepe-tepe değerinden büyük seçilir. R_f çok küçülürse histerezis sinyalin kendisini (3 V tepe-tepe) aşar ve çıkış hiç değişmez.' },
      { kind: 'calc', text: 'Telefon kanalı: B = 3 kHz, SNR = 30 dB. Shannon kapasitesi kaç **kbit/s**?', unit: 'kbit/s', answer: SHANNON, tol: 0.03, why: `30 dB → SNR = 1000. C = 3000 · log₂(1001) ≈ 3000 · 9,97 ≈ ${fmt(SHANNON, 1)} kbit/s. Analog telefon modemlerinin birkaç on kbit/s ile sınırlı kalmasının nedeni budur.` },
      { text: '**Kod görevi:** Arduino programında alıcı tarafı tamamla: alınan baytın eşliğini yeniden hesapla, gönderilenle aynıysa `Hata yok`, değilse `HATA sezildi` yazdır. Sonra `KANAL_HATASI` değerini **0x04** (tek bit) yap.', hint: '`if (eslik(alinan) == p) Serial.println("Hata yok"); else Serial.println("HATA sezildi");`', code: true, solution: PAR_SOL, check: (x) => serialHas(x, 'HATA sezildi') && /eslik\s*\(\s*alinan\s*\)/.test(codeOf(x)) && noError(x), why: '0x5A’da dört tane 1 var → eşlik biti 0. Bir bit çevrilince 1’lerin sayısı tek olur ve alıcının hesabı tutmaz. `KANAL_HATASI = 0x06` (iki bit) denersen “Hata yok” yazar: eşlik biti çift sayıda hatayı göremez.' },
    ],
    quiz: [
      { q: 'Sinyal 2 V RMS, gürültü 20 mV RMS. SNR?', options: ['20 dB', '40 dB', '100 dB', '10 dB'], answer: 1, explain: '20·log₁₀(100) = 40 dB.' },
      { q: 'B = 1 MHz, SNR = 0 dB (sinyal gücü = gürültü gücü). Kapasite?', options: ['0', '1 Mbit/s', '2 Mbit/s', '0,5 Mbit/s'], answer: 1, explain: 'C = B·log₂(1 + 1) = B = 1 Mbit/s. Gürültü kadar zayıf sinyalle bile haberleşilebilir.' },
      { q: '7 bitlik 1011001 verisine çift eşlik biti eklenecek. Eşlik biti?', options: ['0', '1', 'Fark etmez', 'Hesaplanamaz'], answer: 0, explain: 'Dört tane 1 var (çift) → eşlik biti 0.' },
      { q: 'Tek eşlik bitli bir çerçevede iki bit birden bozulursa alıcı?', options: ['Hatayı sezer ve düzeltir', 'Hatayı sezer ama düzeltemez', 'Hatayı sezemez', 'Çerçeveyi iki kez ister'], answer: 2, explain: '1’lerin sayısının tek/çift oluşu değişmez; hata fark edilmez.' },
    ],
    summary: ['SNR_dB = 10·log(P_s/P_n) = 20·log(V_s/V_n).', 'Shannon: C = B·log₂(1 + SNR); SNR doğrusal oran olarak yazılır.', 'Histerezis (ΔV_H > gürültü tepe-tepe) karar devresindeki çoklu geçişleri önler.', 'Eşlik biti tek sayıda bit hatasını sezer; çift hataları kaçırır, düzeltme yapmaz.'],
  },
];
