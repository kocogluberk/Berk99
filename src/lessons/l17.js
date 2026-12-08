// Seviye 17 — Elektronik I (üniversite)
// Diyot modelleri ve yük doğrusu, kırpıcı/kenetleyici/katlayıcı, BJT kutuplama, ortak emetör yükselteç, MOSFET ortak kaynak.
import { lab, first, I, V, scopePP, plot, sketch, sym, byLabel, loopSketch, ARROW_DEF } from './kit.js';
import { DIODE_MODELS, BJT_MODELS, NMOS_MODELS, mosI } from '../parts/semi.js';
import { VT as VT_SIM } from '../parts/util.js';

const VT = VT_SIM; // 0,02585 V (25 °C), simülatörle aynı sabit
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const mA = (a, d = 2) => fmt(a * 1000, d);

/** Osiloskop kanalının son penceredeki en büyük / en küçük değeri */
export function scopeMinMax(x, scope, ch) {
  const buf = x.sim.states.get(scope?.id)?.buf;
  if (!buf?.length) return null;
  const t1 = buf[buf.length - 1][0];
  const win = scope.props.timeDiv * 10;
  let lo = Infinity;
  let hi = -Infinity;
  for (const s of buf) {
    if (s[0] < t1 - win || s[ch] == null) continue;
    lo = Math.min(lo, s[ch]);
    hi = Math.max(hi, s[ch]);
  }
  return hi >= lo ? { lo, hi } : null;
}
/** Kazanç = CH2 tepe-tepe / CH1 tepe-tepe */
export function scopeGain(x) {
  const sc = first(x, 'scope');
  const a = scopePP(x, sc, 1);
  const b = scopePP(x, sc, 2);
  return a && b ? b / a : 0;
}

// 17.1 diyot: 1N4148 modeli (0,72 V @ 10 mA, n = 1,9), parametreler src/parts/semi.js’ten
const D4148 = DIODE_MODELS['1N4148'].p;
const NVT = D4148.nVt; // n·V_T = 1,9 · 25,85 mV
const N4148 = NVT / VT;
const IS4148 = D4148.Is;
const vdOf = (Id) => NVT * Math.log(Id / IS4148 + 1); // Shockley’in tersi
function diodeOp(Vs, R) {
  let Id = (Vs - 0.7) / R;
  for (let i = 0; i < 60; i++) Id = (Vs - (0.72 + NVT * Math.log(Math.max(Id, 1e-9) / 0.01))) / R;
  return { Id, Vd: Vs - Id * R };
}
/** Basit yineleme adımları: I_k = (V_s − V_D,k−1)/R, V_D,k = nV_T·ln(I_k/I_S) */
function diodeIter(Vs, R, k = 3) {
  const out = [];
  let vd = 0.7;
  for (let i = 0; i < k; i++) {
    const id = (Vs - vd) / R;
    vd = vdOf(id);
    out.push({ id, vd });
  }
  return out;
}
const D1 = diodeOp(5, 1000);
// Parçalı doğrusal model: 1 mA ve 10 mA noktalarından geçen doğru
const PWL_RD = (vdOf(0.01) - vdOf(0.001)) / 0.009;
const PWL_VG = vdOf(0.001) - 0.001 * PWL_RD;
const PWL_I = (5 - PWL_VG) / (1000 + PWL_RD);
// Örnekler
const DX1 = diodeOp(12, 2200);
const DX1_IT = diodeIter(12, 2200, 3);
const DX2 = diodeOp(3, 1000);
const DX2_RD = NVT / DX2.Id;
const DX3_RD = NVT / DX1.Id;
const DX3_VD = (0.1 * DX3_RD) / (2200 + DX3_RD); // 100 mV tepe dalgalanmanın diyottaki payı

// 17.2 kırpıcı: R = 1 kΩ + jeneratörün 50 Ω iç direnci, iki 1N4148
const R_CLIP = 1000 + 50;
/** Kırpıcı çıkışı: (v_g − v)/R = I_D1(v − V_b) − I_D2(−v), yarılama ile */
function clipOut(vin, Vb, R = R_CLIP) {
  const Id = (v) => IS4148 * (Math.exp(v / NVT) - 1);
  let lo = -Math.abs(vin) - Math.abs(Vb) - 2;
  let hi = Math.abs(vin) + Math.abs(Vb) + 2;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    const f = (vin - m) / R - Id(m - Vb) + Id(-m);
    if (f > 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}
// Örnek 1 (sabit düşüm): 10 V tepe, V_bias = 4 V, R = 1 kΩ
const CX1_HI = 4 + 0.7;
const CX1_I = (10 - CX1_HI) / 1000;
// Örnek 2 (uygulama devresi, V_bias = 1,5 V): tepe akımı yinelemesi
const CX2_IT = [];
{
  let v = 1.5 + 0.7;
  for (let i = 0; i < 3; i++) {
    const id = (5 - v) / R_CLIP;
    v = 1.5 + vdOf(id);
    CX2_IT.push({ id, v });
  }
}
const CX2_HI = clipOut(5, 1.5);
// Örnek 3: Arduino girişi koruması, 12 V hata, R = 10 kΩ, 5 V’a ve GND’ye 1N4148
const CX3_I = (() => {
  let id = (12 - 5.7) / 10000;
  for (let i = 0; i < 40; i++) id = (12 - 5 - vdOf(id)) / 10000;
  return id;
})();
const CX3_VIN = 5 + vdOf(CX3_I);

// 17.3 BJT gerilim bölücü kutuplama: 12 V, R1 = 22k, R2 = 4,7k, RC = 2,2k, RE = 470
export function bjtQ(beta, Is) {
  const vth = (12 * 4.7) / 26.7;
  const rth = (22e3 * 4.7e3) / 26.7e3;
  let Ic = 3e-3;
  for (let i = 0; i < 60; i++) Ic = (beta * (vth - VT * Math.log(Ic / Is))) / (rth + (beta + 1) * 470);
  return { Ic, Ib: Ic / beta, Vb: vth - (Ic / beta) * rth, Ve: (Ic * (beta + 1) * 470) / beta, Vc: 12 - Ic * 2200, vth, rth };
}
const Q = bjtQ(250, 1e-14);
const Q2 = bjtQ(150, 2e-14);
const GM = Q.Ic / VT;

// 17.5 MOSFET: 2N7000 (Vth = 2,1 V, k = 0,3 A/V²), VG = 12·680k/1,68M, RS = 470
const VG5 = (12 * 680) / 1680;
let ID5 = 0;
{
  let lo = 0;
  let hi = 0.02;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    const v = VG5 - 2.1 - 470 * m;
    if (v < 0 || 0.15 * v * v < m) hi = m;
    else lo = m;
  }
  ID5 = lo;
}
const VOV5 = Math.sqrt(ID5 / 0.15);
const GM5 = 0.3 * VOV5;

const ioPlot = plot({
  series: [
    { pts: Array.from({ length: 121 }, (_, i) => { const v = i / 100; return [v, Math.min(10, 1000 * 0.01 * Math.exp((v - 0.72) / NVT))]; }), label: 'Diyot I_D (mA)' },
    { pts: [[0, 5], [1.2, 3.8]], label: 'Yük doğrusu (5 V, 1 kΩ)' },
  ],
  x0: 0,
  x1: 1.2,
  y0: 0,
  y1: 10,
  xlabel: 'V_D (V)',
  ylabel: 'mA',
  marks: [{ x: D1.Vd, y: D1.Id * 1000, label: 'Q' }],
});

export const L17 = [
  // ------------------------------------------------------------------ 17.1
  {
    id: 'l17-diyot',
    level: 17,
    title: '17.1 Diyot modelleri ve yük doğrusu',
    tagline: 'İdeal, sabit düşüm, üstel',
    duration: '30 dk',
    parts: ['DC kaynak', 'Direnç (1 kΩ)', 'Diyot (1N4148)', 'Voltmetre', 'Ampermetre'],
    goals: ['Shockley diyot denklemini ve parametrelerini (I_S, n, V_T) açıklamak', 'Çalışma noktasını yük doğrusu ve yinelemeyle bulmak', 'Üç modelin hatasını karşılaştırıp dinamik direnci hesaplamak'],
    theory: [
      { h: 'Shockley denklemi' },
      { formula: 'I_D = I_S · (e^(V_D / nV_T) − 1)      V_T = kT/q ≈ 25,85 mV (25 °C)', where: 'I_S: doyma akımı (fA–nA), n: idealite faktörü (1–2). Bu simülatördeki 1N4148: 10 mA’de 0,72 V, n = 1,9.' },
      { p: 'Denklem üstel olduğu için devreyle birlikte **doğrusal değildir**: kapalı biçimde çözülmez. İki yol vardır: grafikte **yük doğrusu** ile kesişimi bulmak ya da sayısal **yineleme** (Newton–Raphson). Devre simülatörleri ikincisini yapar.' },
      { fig: ioPlot, caption: 'Diyot eğrisi ile yük doğrusu I = (5 − V_D)/1 kΩ’nın kesişimi çalışma noktasıdır (Q).' },
      { table: { head: ['Model', 'Varsayım', 'Bu devrede I_D'], rows: [['İdeal', 'İletimde 0 V', '5,00 mA'], ['Sabit düşüm', 'İletimde 0,7 V', '4,30 mA'], ['Üstel (Shockley)', 'Tam denklem', `${fmt(D1.Id * 1000)} mA (V_D ≈ ${fmt(D1.Vd, 3)} V)`]] } },
      { h: 'Dinamik (küçük sinyal) direnç' },
      { formula: 'r_d = dV_D / dI_D = n·V_T / I_D', where: `Çalışma noktasında eğrinin eğiminin tersi. Burada ≈ ${fmt((NVT / D1.Id), 1)} Ω. Akım iki katına çıkarsa r_d yarıya iner.` },
      { box: 'tip', text: 'Yineleme: I = (V_s − V_D)/R ile başla, V_D = V_F + nV_T·ln(I / I_F) ile gerilimi güncelle, tekrarla. 3–4 adımda mV hassasiyetine ulaşılır.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 5 }, -9, 1, 1);
      const am = L.add('ammeter', {}, -4, -4);
      const r = L.add('resistor', { resistance: 1000 }, 1, -4);
      const d = L.add('diode', { model: '1N4148' }, 6, 1, 1);
      const vm = L.add('voltmeter', {}, 10, 1, 1);
      r.label = 'R';
      L.wire(L.T(s, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(d, 'Anot'), 'orange');
      L.wire(L.T(d, 'Katot'), L.T(s, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(d, 'Anot'), 'orange');
      L.wire(L.T(vm, '−'), L.T(d, 'Katot'), 'black');
      return L.c;
    },
    setupText: '5 V → ampermetre → **1 kΩ** → **1N4148** diyot. Voltmetre diyot gerilimini ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Sabit düşüm modeliyle (0,7 V) I_D kaç mA?', unit: 'mA', answer: 4.3, tol: 0.01, why: '(5 − 0,7)/1 kΩ = 4,3 mA.' },
      { kind: 'measure', text: 'Diyot gerilimi V_D (V)?', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), tol: 0.02, abs: 0.005, why: `Üstel model: ≈ ${fmt(D1.Vd, 3)} V. 0,7 V varsayımı iyi bir yaklaşım ama tam değil.` },
      { kind: 'measure', text: 'Diyot akımı I_D (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.02, abs: 0.01, why: 'Sabit düşüm modelinin hatası %1’den az: çoğu tasarım için yeterli.' },
      { kind: 'calc', text: 'Bu çalışma noktasında dinamik direnç r_d = nV_T / I_D kaç Ω? (n = 1,9)', unit: 'Ω', answer: NVT / D1.Id, tol: 0.04, why: `0,0491 V / ${fmt(D1.Id * 1000)} mA ≈ ${fmt(NVT / D1.Id, 1)} Ω.` },
      { text: 'Kaynak gerilimini değiştirerek diyot akımını **10 mA ± %3** yap.', hint: 'V_s = 10 mA · 1 kΩ + V_D(10 mA) = 10 + 0,72 ≈ 10,7 V.', check: (x) => Math.abs(I(x, first(x, 'ammeter')) - 0.01) <= 0.0003, why: 'Akım 2,3 kat arttı ama V_D yalnızca ~40 mV arttı: üstel eğrinin “dik” bölgesi.' },
      { kind: 'predict', text: 'Akım 10 kat artarsa V_D yaklaşık ne kadar artar? (n = 1,9)', options: ['10 kat', '≈ 0,11 V (nV_T·ln 10)', '0,7 V', 'Değişmez'], answer: 1, why: 'ΔV = nV_T·ln(10) = 0,0491 × 2,303 ≈ 113 mV: on katta bir sabit artış (logaritmik ilişki).' },
    ],
    quiz: [
      { q: 'Diyodun dinamik direnci I_D = 1 mA’de 50 Ω ise 5 mA’de?', options: ['250 Ω', '50 Ω', '10 Ω', '5 Ω'], answer: 2, explain: 'r_d ∝ 1/I_D.' },
      { q: 'V_T = kT/q oda sıcaklığında yaklaşık?', options: ['0,7 V', '26 mV', '1 V', '2,6 mV'], answer: 1, explain: '≈ 25,85 mV (25 °C).' },
      { q: 'Yük doğrusunun eksenleri kestiği noktalar (V_s = 5 V, R = 1 kΩ)?', options: ['(5 V, 0) ve (0, 5 mA)', '(0,7 V, 0) ve (0, 4,3 mA)', '(5 V, 5 mA)', '(0, 0)'], answer: 0, explain: 'I = 0 → V_D = V_s; V_D = 0 → I = V_s/R.' },
    ],
    summary: ['I_D = I_S(e^(V_D/nV_T) − 1): doğrusal olmayan eleman.', 'Çalışma noktası: yük doğrusu kesişimi ya da yineleme.', 'Sabit düşüm modeli (0,7 V) çoğu zaman yeterli.', 'r_d = nV_T/I_D: küçük sinyal analizinin temeli.'],
  },

  // ------------------------------------------------------------------ 17.2
  {
    id: 'l17-kirpici',
    level: 17,
    title: '17.2 Kırpıcı, kenetleyici ve gerilim katlayıcı',
    tagline: 'Diyotla dalga şekillendirme',
    duration: '30 dk',
    parts: ['Sinyal jeneratörü', 'Direnç', '2 diyot', 'Ayarlı DC kaynak', 'Osiloskop'],
    goals: ['Paralel diyot kırpıcının çıkışını çizmek', 'Kırpma seviyesini DC kaynakla ayarlamak', 'Kenetleyici ve gerilim katlayıcının çalışmasını açıklamak'],
    theory: [
      { h: 'Kırpıcı (sınırlayıcı)' },
      { p: 'Sinyal bir dirençten geçip çıkışa gelir; çıkış ile toprak arasına bağlı diyot, çıkış V_bias + V_D’yi aşmaya çalıştığında iletime geçer ve fazlalığı dirence “yıkar”. Ters yönlü ikinci diyot negatif tarafı −V_D’de keser. Ses devrelerinde aşırı sinyal koruması, ADC girişlerinin korunması ve “distortion” pedalları bu yapıyı kullanır.' },
      { fig: sketch(`${sym.text(30, 70, 'v_giriş', 'sk-t', 'start')}${sym.wire([[30, 80], [55, 80]])}${sym.resistor(80, 80, 'R 1k')}${sym.wire([[105, 80], [200, 80]])}${sym.dot(160, 80)}${sym.diode(160, 120, 'D1', true)}${sym.wire([[160, 80], [160, 95]])}${sym.wire([[160, 145], [160, 150]])}${sym.battery(160, 165, '')}${sym.text(140, 170, 'V_bias', 'sk-t', 'end')}${sym.wire([[160, 80], [240, 80], [240, 95]])}<g transform="translate(240 120) rotate(-90)"><path class="sk-s" d="M-25 0 H-8 M8 0 H25 M-8 -9 V9 L8 0 Z M8 -9 V9"/></g>${sym.text(255, 124, 'D2', 'sk-t', 'start')}${sym.wire([[240, 145], [240, 190], [160, 190]])}${sym.ground(200, 190)}${sym.text(205, 70, 'v_çıkış', 'sk-t', 'start')}`, 300, 215), caption: 'D1 + V_bias pozitif tarafı (V_bias + 0,7 V), D2 negatif tarafı (−0,7 V) keser.' },
      { h: 'Kenetleyici (DC seviye kaydırıcı)' },
      { p: 'Seri kondansatör + paralel diyot: kondansatör ilk tepede V_p − V_D’ye dolar ve bir daha boşalamaz (RC ≫ T). Çıkış, girişin **tamamen bir tarafa kaydırılmış** hâlidir: tepe-tepe değer aynı, DC seviyesi değişir. Analog TV’lerde siyah seviyesini sabitlemek için kullanılırdı.' },
      { h: 'Gerilim katlayıcı' },
      { formula: 'V_çıkış ≈ 2·V_p − 2·V_D', where: 'Kenetleyici + tepe dedektörü (yarım dalga Villard/Greinacher). Kademeler eklenerek ×3, ×4… elde edilir (Cockcroft–Walton): mikrodalga fırın, foto flaş, CRT yüksek gerilimi.' },
      { box: 'mistake', text: 'Kırpıcıda seri direnci unutmak: diyot iletime geçtiğinde kaynağı kısa devre eder ve diyot yanar. R, kırpılan fazlalık gerilimi üzerine alır.' },
    ],
    setup() {
      const L = lab();
      const g = L.add('funcgen', { waveform: 'sine', freq: 50, amplitude: 5 }, -12, 0, 1);
      const r = L.add('resistor', { resistance: 1000 }, -6, -4);
      const d1 = L.add('diode', { model: '1N4148' }, 0, -1, 1);
      const b = L.add('dcsupply', { voltage: 0 }, 0, 4, 1);
      const d2 = L.add('diode', { model: '1N4148' }, 5, 1, 3);
      const sc = L.add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, 6, 8);
      d1.label = 'D1';
      d2.label = 'D2';
      b.label = 'V_bias';
      L.wire(L.T(g, 'Çıkış'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(d1, 'Anot'), 'orange');
      L.wire(L.T(d1, 'Katot'), L.T(b, '+'), 'orange');
      L.wire(L.T(b, '−'), L.T(g, 'GND'), 'black');
      L.wire(L.T(r, 1), L.T(d2, 'Katot'), 'orange');
      L.wire(L.T(d2, 'Anot'), L.T(g, 'GND'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(r, 1), 'blue');
      L.wire(L.T(sc, 'GND'), L.T(g, 'GND'), 'black');
      L.note('CH1: giriş (±5 V) · CH2: kırpılmış çıkış', 0, -8);
      return L.c;
    },
    setupText: '50 Hz, 5 V tepe sinüs → **1 kΩ** → çıkış. D1 (V_bias = 0 V üzerinden) ve ters yönlü D2 çıkışı toprağa göre sınırlıyor.',
    steps: [
      { kind: 'predict', text: 'V_bias = 0 V iken çıkış hangi aralıkta kalır?', options: ['−5 V … +5 V', '≈ −0,7 V … +0,7 V', '0 … 5 V', '0 V sabit'], answer: 1, why: 'Her iki yönde bir diyot iletime geçip çıkışı yaklaşık bir diyot düşümünde tutar.' },
      { kind: 'measure', text: 'CH2’nin tepe-tepe değeri (V)?', unit: 'V', answer: (x) => scopePP(x, first(x, 'scope'), 2) ?? 0, tol: 0.05, abs: 0.03, why: 'İki diyot düşümü: ≈ 2 × 0,68 V. Uçlar tam düz değil, üstel eğri yüzünden hafif yuvarlak.' },
      { text: '**V_bias**’ı ayarlayarak pozitif kırpma seviyesini **3,7 V ± 0,3 V** yap.', hint: 'Kırpma = V_bias + V_D → V_bias ≈ 3 V.', check: (x) => { const m = scopeMinMax(x, first(x, 'scope'), 2); return !!m && Math.abs(m.hi - 3.7) <= 0.3; }, why: 'Ayarlanabilir sınırlayıcı: negatif taraf hâlâ −0,7 V’ta.' },
      { kind: 'measure', text: 'Şimdi çıkışın en büyük değeri (V)?', unit: 'V', answer: (x) => scopeMinMax(x, first(x, 'scope'), 2)?.hi ?? 0, tol: 0.05, abs: 0.05, why: 'V_bias + V_D(i) — diyot akımı (5 − 3,7)/1k ≈ 1,3 mA tepede, V_D ≈ 0,62 V.' },
      { kind: 'calc', text: '5 V tepe girişli yarım dalga gerilim katlayıcının (Si diyot, 0,7 V) yüksüz DC çıkışı kaç V?', unit: 'V', answer: 2 * 5 - 2 * 0.7, tol: 0.02, why: '2 × 5 − 2 × 0,7 = 8,6 V.' },
      { kind: 'predict', text: 'Kenetleyici devresinde çıkışın tepe-tepe değeri girişe göre?', options: ['İki katı', 'Aynı (yalnız DC seviyesi kayar)', 'Yarısı', 'Sıfır'], answer: 1, why: 'Kondansatör yalnızca bir DC kayma ekler.' },
    ],
    quiz: [
      { q: 'Paralel kırpıcıda seri direncin görevi?', options: ['Kazanç', 'Diyot iletimdeyken fazla gerilimi üstlenmek ve akımı sınırlamak', 'Filtreleme', 'Kutuplama'], answer: 1, explain: 'Diyot kaynağı doğrudan kısa devre etmesin.' },
      { q: '10 V tepe sinüsü −0,7 V’un üstüne kenetleyen devrenin çıkışı yaklaşık hangi aralıkta?', options: ['−10 … +10 V', '−0,7 … +19,3 V', '0 … 10 V', '−19,3 … +0,7 V'], answer: 1, explain: 'Tepe-tepe 20 V korunur, alt uç −0,7 V’a oturur.' },
    ],
    summary: ['Paralel diyot + seri R: kırpıcı; seviye V_bias + V_D.', 'Seri C + paralel D: kenetleyici (DC kaydırma, tepe-tepe aynı).', 'Kenetleyici + tepe dedektörü: katlayıcı, ≈ 2V_p − 2V_D.'],
  },

  // ------------------------------------------------------------------ 17.3
  {
    id: 'l17-bjt-kutup',
    level: 17,
    title: '17.3 BJT DC kutuplama ve Q noktası',
    tagline: 'Gerilim bölücü + emetör direnci',
    duration: '35 dk',
    parts: ['DC kaynak (12 V)', 'NPN (BC547)', '4 direnç', 'Ampermetre', 'Voltmetre'],
    goals: ['Gerilim bölücü kutuplamayı Thevenin eşdeğeriyle çözmek', 'Q noktasını (I_C, V_CE) hesaplayıp ölçmek', 'Emetör direncinin β değişimine karşı kararlılık sağladığını göstermek'],
    theory: [
      { h: 'Neden kutuplama?' },
      { p: 'Transistörün yükselteç olarak çalışması için **aktif bölgede** bir DC çalışma noktası (Q noktası) gerekir: B–E iletimde, B–C tıkalı. Q noktası çıkış salınımı için yer bırakacak şekilde, genellikle V_CE ≈ V_CC/2 civarında seçilir.' },
      { h: 'Gerilim bölücü analizi' },
      { formula: 'V_th = V_CC · R2/(R1+R2)      R_th = R1 ‖ R2\nI_B = (V_th − V_BE) / (R_th + (β+1)·R_E)      I_C = β·I_B\nV_CE = V_CC − I_C·R_C − I_E·R_E', where: `Bu devrede: V_th ≈ ${fmt(Q.vth, 3)} V, R_th ≈ ${fmt(Q.rth / 1000, 2)} kΩ, β = 250, V_BE ≈ ${fmt(VT * Math.log(Q.Ic / 1e-14), 2)} V → I_C ≈ ${fmt(Q.Ic * 1000, 2)} mA, V_CE ≈ ${fmt(Q.Vc - Q.Ve, 2)} V.` },
      { h: 'Kararlılık' },
      { p: '(β+1)·R_E ≫ R_th ise I_C ≈ (V_th − V_BE)/R_E olur: **β’dan neredeyse bağımsız**. Bu önemlidir çünkü aynı tip transistörlerde β 100–800 arasında dağılır ve sıcaklıkla artar. R_E bir **negatif geri besleme** elemanıdır: I_C artarsa V_E artar, V_BE azalır, I_C geri düşer.' },
      { table: { head: ['Kutuplama', 'β’ya duyarlılık', 'Not'], rows: [['Sabit baz akımı (tek R_B)', 'Çok yüksek', 'I_C = β·I_B: β iki katına çıkarsa I_C de'], ['Kollektör geri beslemeli', 'Orta', 'R_B kollektörden'], ['Gerilim bölücü + R_E', 'Düşük', 'Endüstri standardı']] } },
      { box: 'tip', text: 'Hızlı tasarım kuralı: V_E ≈ V_CC/10, R2’den geçen akım ≈ 10·I_B, V_CE ≈ V_CC/2.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 12 }, -12, 1, 1);
      const r1 = L.add('resistor', { resistance: 22000 }, -6, -3, 1);
      const r2 = L.add('resistor', { resistance: 4700 }, -6, 5, 1);
      const q = L.add('npn', { model: 'BC547' }, 0, 1);
      const am = L.add('ammeter', {}, 3, -6);
      const rc = L.add('resistor', { resistance: 2200 }, 3, -2, 1);
      const re = L.add('resistor', { resistance: 470 }, 2, 6, 1);
      const vce = L.add('voltmeter', {}, 8, 1, 1);
      r1.label = 'R1';
      r2.label = 'R2';
      rc.label = 'R_C';
      re.label = 'R_E';
      vce.label = 'V_CE';
      L.wire(L.T(s, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(s, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(q, 'C'), 'orange');
      L.wire(L.T(r1, 1), L.T(q, 'B'), 'blue');
      L.wire(L.T(r2, 0), L.T(q, 'B'), 'blue');
      L.wire(L.T(q, 'E'), L.T(re, 0), 'green');
      L.wire(L.T(re, 1), L.T(s, '−'), 'black');
      L.wire(L.T(r2, 1), L.T(s, '−'), 'black');
      L.wire(L.T(vce, '+'), L.T(q, 'C'), 'orange');
      L.wire(L.T(vce, '−'), L.T(q, 'E'), 'green');
      L.note('R1 = 22k, R2 = 4,7k, R_C = 2,2k, R_E = 470 Ω', 0, -9);
      return L.c;
    },
    setupText: '12 V, gerilim bölücü kutuplamalı **BC547** (β ≈ 250). Ampermetre kollektör akımını, voltmetre V_CE’yi ölçüyor.',
    steps: [
      { kind: 'calc', text: 'Bölücünün Thevenin gerilimi V_th kaç V?', unit: 'V', answer: Q.vth, tol: 0.01, why: '12 · 4,7 / 26,7 ≈ 2,112 V.' },
      { kind: 'calc', text: 'β = 250, V_BE ≈ 0,68 V ile I_C kaç **mA**?', unit: 'mA', answer: Q.Ic * 1000, tol: 0.03, why: `(2,112 − 0,68)/(3873 + 251·470) × 250 ≈ ${fmt(Q.Ic * 1000, 2)} mA.` },
      { kind: 'measure', text: 'Ampermetredeki I_C (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.03, abs: 0.02, why: 'El hesabı ile simülasyon uyuşuyor: model aynı Ebers–Moll denklemleri.' },
      { kind: 'measure', text: 'V_CE (V)?', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), tol: 0.03, abs: 0.03, why: `≈ ${fmt(Q.Vc - Q.Ve, 2)} V: aktif bölgede, iki yönde salınım payı var.` },
      { text: 'Transistörü **2N2222** (β ≈ 150) ile değiştir. I_C’nin değişimini gözle.', hint: 'Transistörü seç → Model → 2N2222.', check: (x) => first(x, 'npn').props.model === '2N2222', why: `β %40 düştü ama I_C ≈ ${fmt(Q2.Ic * 1000, 2)} mA: yalnızca ~%${fmt(Math.abs(1 - Q2.Ic / Q.Ic) * 100, 0)} değişti. R_E’nin geri beslemesi işte bu.` },
      { kind: 'predict', text: 'R_E = 0 olsaydı (emetör doğrudan toprakta) β değişimi I_C’yi nasıl etkilerdi?', options: ['Hiç etkilemezdi', 'Çok etkilerdi; transistör doyuma da gidebilirdi', 'I_C sıfır olurdu'], answer: 1, why: 'Geri besleme yok: I_B’yi yalnız R_th belirler, I_C = β·I_B tamamen β’ya bağlı.' },
    ],
    quiz: [
      { q: 'NPN aktif bölgede hangi eklemler nasıl kutuplanır?', options: ['BE ileri, BC ileri', 'BE ileri, BC ters', 'BE ters, BC ileri', 'İkisi de ters'], answer: 1, explain: 'İkisi ileri: doyma; ikisi ters: kesim.' },
      { q: 'V_CC = 10 V, I_C = 2 mA, R_C = 2 kΩ, R_E = 500 Ω. V_CE ≈ ?', options: ['5 V', '6 V', '4 V', '9 V'], answer: 0, explain: '10 − 4 − 1 = 5 V (I_E ≈ I_C).' },
      { q: 'R_E’nin kutuplamaya etkisi?', options: ['Kazancı artırır', 'Q noktasını β ve sıcaklığa karşı kararlı kılar', 'Gürültüyü artırır', 'Hiç etkisi yok'], answer: 1, explain: 'Negatif DC geri besleme.' },
    ],
    summary: ['Bölücüyü Thevenin’e indir: V_th, R_th.', 'I_B = (V_th − V_BE)/(R_th + (β+1)R_E), I_C = βI_B.', '(β+1)R_E ≫ R_th → I_C ≈ (V_th − V_BE)/R_E: β’dan bağımsız.', 'Q noktası: V_CE ≈ V_CC/2 civarı.'],
  },

  // ------------------------------------------------------------------ 17.4
  {
    id: 'l17-ce',
    level: 17,
    title: '17.4 Ortak emetörlü yükselteç ve küçük sinyal modeli',
    tagline: 'A_v = −g_m · R_C',
    duration: '40 dk',
    parts: ['17.3’teki kutuplama', 'Kuplaj kondansatörü', 'Emetör baypas kondansatörü', 'Sinyal jeneratörü', 'Osiloskop'],
    goals: ['Hibrit-π modelinin parametrelerini (g_m, r_π, r_e) Q noktasından hesaplamak', 'Ortak emetör kazancını hesaplayıp osiloskopla ölçmek', 'Emetör baypasının kazanca etkisini açıklamak'],
    theory: [
      { h: 'Küçük sinyal fikri' },
      { p: 'Süperpozisyon (14.3) doğrusal olmayan devrede **küçük** sinyaller için yaklaşık olarak kullanılır: DC kutuplama Q noktasını belirler, küçük AC sinyal bu noktanın etrafında doğrusal davranır. Transistör, Q noktasındaki eğimlerle tanımlanan doğrusal bir modelle değiştirilir.' },
      { formula: 'g_m = I_C / V_T      r_π = β / g_m      r_e = 1 / g_m ≈ V_T / I_E', where: `I_C ≈ ${fmt(Q.Ic * 1000, 2)} mA → g_m ≈ ${fmt(GM * 1000, 0)} mS, r_e ≈ ${fmt(1 / GM, 1)} Ω, r_π ≈ ${fmt(250 / GM / 1000, 2)} kΩ.` },
      { formula: 'R_E baypaslı:    A_v = v_çıkış / v_giriş ≈ −g_m · R_C\nBaypassız:      A_v ≈ −R_C / (r_e + R_E) ≈ −R_C / R_E', where: `Baypaslı ≈ −${fmt(GM * 2200, 0)}, baypassız ≈ −${fmt(2200 / (470 + 1 / GM), 2)}. Eksi işaret: çıkış girişle 180° ters fazlı.` },
      { p: 'Baypas kondansatörü AC’de R_E’yi kısa devre eder: DC kararlılık korunur, AC kazanç büyür. Ama kazanç artık g_m’ye, yani sıcaklığa ve I_C’ye bağlıdır ve büyük sinyallerde **bozulma** (distorsiyon) artar. R_E’nin bir kısmını baypaslamak ikisi arasında bir uzlaşmadır.' },
      { table: { head: ['Parametre', 'Baypaslı', 'Baypassız'], rows: [['Gerilim kazancı', 'Çok yüksek (~ −250)', 'Düşük (~ −4,6)'], ['Giriş direnci', 'R_th ‖ r_π (≈ 1,4 kΩ)', 'R_th ‖ (β+1)(r_e+R_E) (≈ 3,8 kΩ)'], ['Doğrusallık', 'Zayıf', 'İyi'], ['β/sıcaklık bağımlılığı', 'Yüksek', 'Düşük']] } },
      { box: 'mistake', text: 'Girişe büyük sinyal vermek: baypaslı yükselteçte 20 mV’luk giriş bile 5 V’luk çıkış salınımı ister; transistör kesime/doyuma girer ve dalga kırpılır. Küçük sinyal modeli yalnızca v_be ≪ V_T için geçerlidir.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 12 }, -12, 6, 1);
      const g = L.add('funcgen', { waveform: 'sine', freq: 500, amplitude: 0.004 }, -13, -3, 1);
      const cin = L.add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, -8, -3);
      const r1 = L.add('resistor', { resistance: 22000 }, -4, -6, 1);
      const r2 = L.add('resistor', { resistance: 4700 }, -4, 3, 1);
      const q = L.add('npn', { model: 'BC547' }, 1, -1);
      const rc = L.add('resistor', { resistance: 2200 }, 4, -6, 1);
      const re = L.add('resistor', { resistance: 470 }, 3, 4, 1);
      const sw = L.add('switch', { closed: true }, 7, 3, 1);
      const ce = L.add('electrolytic', { capacitance: 1000, ratedVoltage: 16 }, 7, 7, 1);
      const sc = L.add('scope', { timeDiv: 0.001, vDiv1: 0.005, vDiv2: 1 }, 10, -4);
      cin.label = 'C_giriş';
      ce.label = 'C_E (baypas)';
      sw.label = 'Baypas';
      rc.label = 'R_C';
      re.label = 'R_E';
      L.wire(L.T(s, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(s, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(q, 'C'), 'orange');
      L.wire(L.T(r1, 1), L.T(q, 'B'), 'blue');
      L.wire(L.T(r2, 0), L.T(q, 'B'), 'blue');
      L.wire(L.T(q, 'E'), L.T(re, 0), 'green');
      L.wire(L.T(re, 1), L.T(s, '−'), 'black');
      L.wire(L.T(r2, 1), L.T(s, '−'), 'black');
      L.wire(L.T(q, 'E'), L.T(sw, 0), 'green');
      L.wire(L.T(sw, 1), L.T(ce, '+'), 'green');
      L.wire(L.T(ce, '−'), L.T(s, '−'), 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(cin, '−'), 'yellow');
      L.wire(L.T(cin, '+'), L.T(q, 'B'), 'blue');
      L.wire(L.T(g, 'GND'), L.T(s, '−'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(q, 'C'), 'orange');
      L.wire(L.T(sc, 'GND'), L.T(s, '−'), 'black');
      L.note('CH1: giriş (4 mV tepe, 500 Hz) · CH2: kollektör', 0, -10);
      return L.c;
    },
    setupText: '17.3’teki kutuplama + **4 mV tepe, 500 Hz** giriş (10 µF kuplaj) + R_E’ye paralel **1000 µF baypas** (anahtar kapalı). CH1 giriş, CH2 kollektör.',
    steps: [
      { kind: 'calc', text: 'g_m = I_C / V_T kaç **mS**? (I_C’yi 17.3’ten al, V_T = 25,85 mV)', unit: 'mS', answer: GM * 1000, tol: 0.04, why: `${fmt(Q.Ic * 1000, 2)} mA / 25,85 mV ≈ ${fmt(GM * 1000, 0)} mS.` },
      { kind: 'calc', text: 'Baypaslı kazancın büyüklüğü |A_v| = g_m · R_C?', unit: '', answer: GM * 2200, tol: 0.04, why: `${fmt(GM * 1000, 0)} mS × 2,2 kΩ ≈ ${fmt(GM * 2200, 0)}.` },
      { kind: 'measure', text: 'Osiloskopta kazancı ölç: CH2 tepe-tepe / CH1 tepe-tepe.', unit: '', answer: (x) => scopeGain(x), tol: 0.12, why: 'Çıkış ≈ 2 V tepe-tepe; teoriden biraz düşük çünkü 4 mV bile tam “küçük” değil ve baypasın 500 Hz’deki reaktansı (0,3 Ω) sıfır değil.' },
      { kind: 'observe', text: 'CH1 ve CH2’yi karşılaştır: girişin tepesinde çıkış dipte.', why: 'Ortak emetör eviricidir: v_be artınca i_c artar, R_C’deki düşüm artar, v_C düşer.' },
      { text: '**Baypas** anahtarını aç (C_E devreden çıksın).', check: (x) => !first(x, 'switch').props.closed && scopeGain(x) < 20, why: `Kazanç ≈ R_C/(r_e + R_E) ≈ ${fmt(2200 / (470 + 1 / GM), 1)}’e düştü: dalga şekli artık bozulmasız ama küçük.` },
      { kind: 'measure', text: 'Baypassız kazanç (CH2/CH1 tepe-tepe)?', unit: '', answer: (x) => scopeGain(x), tol: 0.1, why: 'R_E’deki AC geri besleme kazancı R_C/R_E’ye sabitledi: g_m’den (yani sıcaklıktan) bağımsız.' },
    ],
    quiz: [
      { q: 'I_C = 1 mA iken g_m?', options: ['1 mS', '≈ 38,7 mS', '25 mS', '≈ 387 mS'], answer: 1, explain: '1 mA / 25,85 mV.' },
      { q: 'Ortak emetör yükseltecinde giriş ile çıkış arasındaki faz?', options: ['0°', '90°', '180°', '45°'], answer: 2, explain: 'Evirici.' },
      { q: 'R_C = 4,7 kΩ, R_E = 1 kΩ (baypassız). Kazanç yaklaşık?', options: ['−4,7', '−47', '−470', '−1'], answer: 0, explain: '−R_C/R_E.' },
    ],
    summary: ['Küçük sinyal: Q noktası etrafında doğrusal model.', 'g_m = I_C/V_T, r_π = β/g_m, r_e = 1/g_m.', 'Baypaslı A_v ≈ −g_m·R_C, baypassız ≈ −R_C/R_E.', 'Kazanç ↔ doğrusallık ve kararlılık ödünleşimi.'],
  },

  // ------------------------------------------------------------------ 17.5
  {
    id: 'l17-mosfet',
    level: 17,
    title: '17.5 MOSFET kutuplama ve ortak kaynaklı yükselteç',
    tagline: 'Kare yasası ve g_m = 2I_D / V_ov',
    duration: '35 dk',
    parts: ['DC kaynak (12 V)', 'N-MOSFET (2N7000)', 'Dirençler', 'Kondansatörler', 'Sinyal jeneratörü', 'Osiloskop'],
    goals: ['Doyma bölgesi kare yasasıyla I_D’yi hesaplamak', 'Kaynak dirençli kutuplamayı çözmek', 'MOSFET’in g_m’sini bulup ortak kaynak kazancını ölçmek ve BJT ile karşılaştırmak'],
    theory: [
      { h: 'Kare yasası' },
      { formula: 'Doyma (V_DS ≥ V_GS − V_th):   I_D = (k/2) · (V_GS − V_th)² · (1 + λV_DS)\nTriyot (V_DS < V_ov):        I_D = k · (V_ov·V_DS − V_DS²/2)', where: 'V_ov = V_GS − V_th: aşırı sürme gerilimi. 2N7000 modeli: V_th = 2,1 V, k = 0,3 A/V², λ = 0,01 V⁻¹.' },
      { h: 'Kaynak dirençli kutuplama' },
      { p: 'Kapı akımı sıfır olduğu için bölücü yüksüzdür: V_G = V_DD·R2/(R1+R2). V_GS = V_G − I_D·R_S konulunca I_D için **ikinci derece denklem** çıkar; iki kökten V_GS > V_th olanı geçerlidir.' },
      { p: `Bu devrede V_G ≈ ${fmt(VG5, 3)} V, R_S = 470 Ω → I_D ≈ ${fmt(ID5 * 1000, 2)} mA, V_ov ≈ ${fmt(VOV5, 3)} V.` },
      { formula: 'g_m = ∂I_D/∂V_GS = k·V_ov = 2·I_D / V_ov      A_v ≈ −g_m · R_D  (R_S baypaslı)', where: `g_m ≈ ${fmt(GM5 * 1000, 1)} mS → A_v ≈ −${fmt(GM5 * 1000, 1)}.` },
      { table: { head: ['', 'BJT', 'MOSFET'], rows: [['Kontrol', 'Akım (I_B)', 'Gerilim (V_GS), kapı akımı ≈ 0'], ['g_m', 'I_C / V_T (doğrusal)', '2I_D / V_ov (√I_D ile)'], ['Aynı akımda g_m', 'Daha büyük', 'Daha küçük (V_ov ≫ V_T)'], ['Giriş direnci', 'r_π (kΩ)', 'Çok yüksek (GΩ)']] } },
      { box: 'tip', text: 'Bu derste kullanılan 2N7000’in k’sı büyük olduğu için küçük V_ov’da bile yüksek g_m elde ediliyor. Tümleşik devrelerdeki küçük MOSFET’lerde k ≈ µA/V²–mA/V² mertebesindedir.' },
    ],
    setup() {
      const L = lab();
      const s = L.add('dcsupply', { voltage: 12 }, -12, 6, 1);
      const g = L.add('funcgen', { waveform: 'sine', freq: 500, amplitude: 0 }, -13, -3, 1);
      const cin = L.add('capacitor', { capacitance: 0.1, kind: 'film' }, -8, -3);
      const r1 = L.add('resistor', { resistance: 1e6 }, -4, -6, 1);
      const r2 = L.add('resistor', { resistance: 680000 }, -4, 3, 1);
      const m = L.add('nmos', { model: '2N7000', vth: 2.1, k: 0.3 }, 1, -1);
      const am = L.add('ammeter', {}, 4, -9);
      const rd = L.add('resistor', { resistance: 1000 }, 4, -5, 1);
      const rs = L.add('resistor', { resistance: 470 }, 3, 4, 1);
      const cs = L.add('electrolytic', { capacitance: 1000, ratedVoltage: 16 }, 7, 4, 1);
      const sc = L.add('scope', { timeDiv: 0.001, vDiv1: 0.01, vDiv2: 0.5 }, 10, -4);
      rd.label = 'R_D';
      rs.label = 'R_S';
      L.wire(L.T(s, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(s, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(rd, 0), 'red');
      L.wire(L.T(rd, 1), L.T(m, 'Drain'), 'orange');
      L.wire(L.T(r1, 1), L.T(m, 'Gate'), 'blue');
      L.wire(L.T(r2, 0), L.T(m, 'Gate'), 'blue');
      L.wire(L.T(m, 'Source'), L.T(rs, 0), 'green');
      L.wire(L.T(rs, 1), L.T(s, '−'), 'black');
      L.wire(L.T(r2, 1), L.T(s, '−'), 'black');
      L.wire(L.T(m, 'Source'), L.T(cs, '+'), 'green');
      L.wire(L.T(cs, '−'), L.T(s, '−'), 'black');
      L.wire(L.T(g, 'Çıkış'), L.T(cin, 0), 'yellow');
      L.wire(L.T(cin, 1), L.T(m, 'Gate'), 'blue');
      L.wire(L.T(g, 'GND'), L.T(s, '−'), 'black');
      L.wire(L.T(sc, 'CH1'), L.T(g, 'Çıkış'), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(m, 'Drain'), 'orange');
      L.wire(L.T(sc, 'GND'), L.T(s, '−'), 'black');
      L.note('R1 = 1 MΩ, R2 = 680 kΩ, R_D = 1 kΩ, R_S = 470 Ω (baypaslı)', 0, -11);
      return L.c;
    },
    setupText: '12 V, gerilim bölücü + kaynak dirençli **2N7000**; R_S 1000 µF ile baypaslı. Sinyal jeneratörü (500 Hz) şimdilik **0 V** genlikte: önce DC çalışma noktasını ölçeceksin. CH1 giriş, CH2 akaç (drain).',
    steps: [
      { kind: 'calc', text: 'Kapı gerilimi V_G kaç V?', unit: 'V', answer: VG5, tol: 0.01, why: '12 · 680k / 1,68M ≈ 4,857 V (kapı akımı yok, bölücü yüksüz).' },
      { kind: 'calc', text: 'I_D = 0,15·(V_G − 2,1 − 470·I_D)² denklemini çöz: I_D kaç **mA**?', unit: 'mA', answer: ID5 * 1000, tol: 0.03, why: `İkinci derece denklemin geçerli kökü ≈ ${fmt(ID5 * 1000, 2)} mA (V_ov ≈ ${fmt(VOV5, 3)} V). Diğer kök V_GS < V_th verir.` },
      { kind: 'measure', text: 'Ampermetredeki I_D (mA)?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.04, abs: 0.05, why: 'λ = 0,01 (kanal boyu modülasyonu) yüzünden hesaptan biraz büyük.' },
      { kind: 'calc', text: 'g_m = 2·I_D / V_ov kaç **mS**?', unit: 'mS', answer: GM5 * 1000, tol: 0.04, why: `2 × ${fmt(ID5 * 1000, 2)} mA / ${fmt(VOV5, 3)} V ≈ ${fmt(GM5 * 1000, 1)} mS.` },
      { text: 'Jeneratörün genliğini **10 mV** (0,01 V) yap: küçük sinyal uygula.', hint: 'Jeneratörü seç → Genlik 0,01.', check: (x) => { const a = first(x, 'funcgen').props.amplitude; return a >= 0.005 && a <= 0.02; }, why: 'v_gs = 10 mV ≪ 2·V_ov ≈ 380 mV: küçük sinyal koşulu sağlanıyor.' },
      { kind: 'measure', text: 'Kazancı ölç: CH2 / CH1 tepe-tepe.', unit: '', answer: (x) => scopeGain(x), tol: 0.12, why: `Teori ≈ g_m·R_D ≈ ${fmt(GM5 * 1000, 0)}.` },
      { text: 'Yalnızca **R_D**’yi değiştirerek kazancı yaklaşık **yarıya** indir (≈ 25–32).', hint: 'A_v ∝ R_D → R_D ≈ 470–560 Ω. I_D değişmez, çünkü MOSFET doymada kaldıkça akım R_D’den bağımsızdır.', check: (x) => { const gn = scopeGain(x); const rd = byLabel(x, 'R_D').props.resistance; return rd < 800 && gn >= 22 && gn <= 34; }, why: 'Doyma bölgesinde akaç bir akım kaynağı gibidir: kazanç doğrudan yük direncine orantılı.' },
    ],
    quiz: [
      { q: 'k = 2 mA/V², V_th = 1 V, V_GS = 3 V (doyma). I_D?', options: ['2 mA', '4 mA', '8 mA', '1 mA'], answer: 1, explain: '(2m/2)·2² = 4 mA.' },
      { q: 'MOSFET’in doymada kalma koşulu?', options: ['V_DS ≥ V_GS − V_th', 'V_DS ≤ V_th', 'V_GS < V_th', 'I_G > 0'], answer: 0, explain: 'Akaç ucunda kanal kısılmış olmalı.' },
      { q: 'Aynı akımda hangisinin g_m’si genelde daha büyüktür?', options: ['BJT', 'MOSFET', 'Eşit'], answer: 0, explain: 'I_C/V_T ile 2I_D/V_ov: V_T (26 mV) ≪ V_ov/2 (tipik 100–200 mV).' },
    ],
    summary: ['Doymada I_D = (k/2)(V_GS − V_th)².', 'Kaynak dirençli kutuplama → ikinci derece denklem.', 'g_m = 2I_D/V_ov; A_v ≈ −g_m·R_D.', 'MOSFET: gerilim kontrollü, çok yüksek giriş direnci.'],
  },
];

