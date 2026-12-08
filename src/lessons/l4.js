// Seviye 4 — Yarı iletkenler ve analog devreler
import { lab, first, comps, I, V, rep, plot, sketch, sym, ARROW_DEF, lit, preset } from './kit.js';
import { BJT_MODELS, NMOS_MODELS, LED_COLORS } from '../parts/semi.js';
import { ldrR } from '../parts/basic.js';

const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
/** E12 serisinde r’yi aşmayan en büyük değer (baz direncini küçük tarafa yuvarlamak doyumu korur) */
const stdDown = (r) => {
  let best = 10;
  for (let d = 1; d <= 1e6; d *= 10) for (const e of E12) if (e * d <= r + 1e-9) best = e * d;
  return best;
};
export const BC = BJT_MODELS.npn.BC547; // simülatördeki BC547: β = bf
export const VBE = 0.7;
export const VCES = 0.1;

// 4.1 — transistör anahtar
export const T1 = { V: 9, RC: 470, RB: 10000 };
export const T1E1 = { ib: 40e-6 };
T1E1.ic = BC.bf * T1E1.ib;
T1E1.ie = T1E1.ic + T1E1.ib;
export const T1E2 = { V: 12, vf: LED_COLORS.red.vf, R: 680, vpin: 5, bmin: 100, k: 5 };
T1E2.ic = (T1E2.V - T1E2.vf - VCES) / T1E2.R;
T1E2.ibMin = T1E2.ic / T1E2.bmin;
T1E2.ib = T1E2.ibMin * T1E2.k;
T1E2.rb = (T1E2.vpin - VBE) / T1E2.ib;
T1E2.rbStd = stdDown(T1E2.rb);
T1E2.ipin = (T1E2.vpin - VBE) / T1E2.rbStd;
T1E2.pSat = VCES * T1E2.ic;
T1E2.vHalf = (T1E2.V - T1E2.vf) / 2;
T1E2.iHalf = T1E2.vHalf / T1E2.R;
T1E2.pHalf = T1E2.vHalf * T1E2.iHalf;
export const T1E3 = { rb: 47000 };
T1E3.icMax = (T1.V - VCES) / T1.RC;
T1E3.ib = (T1.V - VBE) / T1E3.rb;
T1E3.bib = BC.bf * T1E3.ib;
T1E3.ratio = T1E3.bib / T1E3.icMax;
T1E3.rbLim = ((T1.V - VBE) * BC.bf) / T1E3.icMax;

// 4.2 — β ve aktif bölge
export const T2 = { V: 9, RC: 470 };
export const T2E1 = { ib: 40e-6, ic: 9.2e-3 };
T2E1.beta = T2E1.ic / T2E1.ib;
export const T2E2 = { rb: 330000 };
T2E2.ib = (T2.V - VBE) / T2E2.rb;
T2E2.ic = BC.bf * T2E2.ib;
T2E2.vce = T2.V - T2E2.ic * T2.RC;
T2E2.p = T2E2.vce * T2E2.ic;
export const T2E3 = { RC: 1000 };
T2E3.icSat = (T2.V - VCES) / T2E3.RC;
T2E3.ibEdge = T2E3.icSat / BC.bf;
T2E3.rbEdge = (T2.V - VBE) / T2E3.ibEdge;

// 4.3 — güç sürme
export const T3 = { V: 12, RB: 2200, vbe: 1.4, beta: 1000, Rm: 20 };
T3.ib = (T3.V - T3.vbe) / T3.RB;
T3.icCap = T3.beta * T3.ib;
T3.iMax = T3.V / T3.Rm;
T3.ratio = T3.icCap / T3.iMax;
export const T3E1 = { b1: 30, b2: 40 };
T3E1.approx = T3E1.b1 * T3E1.b2;
T3E1.exact = T3E1.b1 * T3E1.b2 + T3E1.b1 + T3E1.b2;
export const NM = NMOS_MODELS;
/** Simülatördeki kare yasası modelinde küçük V_DS için iletim direnci: 1 / (k · (V_GS − V_th)) */
export const rOn = (m, vgs) => (vgs > m.vth ? 1 / (m.k * (vgs - m.vth)) : Infinity);
export const T3E3 = { I: 2, vceD: 1.0 };
T3E3.pD = T3E3.vceD * T3E3.I;
T3E3.r5 = rOn(NM.IRLZ44N, 5);
T3E3.p5 = T3E3.I ** 2 * T3E3.r5;
T3E3.r33 = rOn(NM.IRLZ44N, 3.3);
T3E3.p33 = T3E3.I ** 2 * T3E3.r33;

// 4.4 — regülatör
export const T4Z = { V: 9, vz: 5.1, il: 0.01, izmin: 0.005 };
T4Z.r = (T4Z.V - T4Z.vz) / (T4Z.il + T4Z.izmin);
T4Z.rStd = stdDown(T4Z.r);
T4Z.itot = (T4Z.V - T4Z.vz) / T4Z.rStd;
T4Z.iz = T4Z.itot - T4Z.il;
T4Z.pR = (T4Z.V - T4Z.vz) * T4Z.itot;
T4Z.pZ = T4Z.vz * T4Z.iz;
export const T4E2 = { vin: 9, vout: 5, RL: 100, iq: 0.005 };
T4E2.il = T4E2.vout / T4E2.RL;
T4E2.p = (T4E2.vin - T4E2.vout) * T4E2.il;
T4E2.etaIdeal = T4E2.vout / T4E2.vin;
T4E2.pin = T4E2.vin * (T4E2.il + T4E2.iq);
T4E2.pout = T4E2.vout * T4E2.il;
T4E2.eta = T4E2.pout / T4E2.pin;
export const T4E3 = { r1: 240, target: 3.3 };
T4E3.r2 = T4E3.r1 * (T4E3.target / 1.25 - 1);
T4E3.r2Std = stdDown(T4E3.r2);
T4E3.vout = 1.25 * (1 + T4E3.r2Std / T4E3.r1);

// 4.5 — op-amp
export const T5 = { V: 9, Rtop: 10000, vneg: 4.5, rled: 470, vfW: LED_COLORS.white.vf };
T5.hi = T5.V - 1.5;
export const vPlus = (lux) => (T5.V * ldrR(lux)) / (T5.Rtop + ldrR(lux));
export const T5E1 = { vp: 2.4, vn: 2.5, A: 100000 };
T5E1.ideal = Math.round(T5E1.A * (T5E1.vp - T5E1.vn));
export const T5E2 = { lux: 50, vn2: 3 };
T5E2.r = ldrR(T5E2.lux);
T5E2.vp = vPlus(T5E2.lux);
T5E2.rTh = (T5.Rtop * T5E2.vn2) / (T5.V - T5E2.vn2);
T5E2.luxTh = 10 * (T5E2.rTh / 10000) ** (-1 / 0.8); // simülatördeki LDR: R = 10 kΩ · (lx / 10)^−0,8
T5E2.iled = (T5.hi - T5.vfW) / T5.rled;
export const T5E3 = { rf: 47000, rg: 10000, v1: 0.5, v2: 1.5 };
T5E3.G = 1 + T5E3.rf / T5E3.rg;
T5E3.o1 = T5E3.G * T5E3.v1;
T5E3.o2 = T5E3.G * T5E3.v2;

// 4.6 — 555
const LN2 = Math.log(2);
export const T6 = { V: 9, R1: 1000, R2: 47000, C: 10e-6, rled: 330, vfR: LED_COLORS.red.vf };
export const T6E1 = { R1: 10000, R2: 22000, C: 4.7e-6 };
T6E1.tH = LN2 * (T6E1.R1 + T6E1.R2) * T6E1.C;
T6E1.tL = LN2 * T6E1.R2 * T6E1.C;
T6E1.f = 1 / (T6E1.tH + T6E1.tL);
T6E1.D = T6E1.tH / (T6E1.tH + T6E1.tL);
export const T6E2 = {};
T6E2.tH = LN2 * (T6.R1 + T6.R2) * T6.C;
T6E2.iled = (T6.V - T6.vfR) / T6.rled;
export const T6E3 = { f: 2, C: 10e-6, R1: 1000 };
T6E3.r2 = (1.44 / (T6E3.f * T6E3.C) - T6E3.R1) / 2;
T6E3.r2Std = stdDown(T6E3.r2);
T6E3.fNew = 1.44 / ((T6E3.R1 + 2 * T6E3.r2Std) * T6E3.C);
T6E3.D = (T6E3.R1 + T6E3.r2Std) / (T6E3.R1 + 2 * T6E3.r2Std);

export const L4 = [
  // ------------------------------------------------------------------ 4.1
  {
    id: 'l4-transistor-anahtar',
    level: 4,
    title: '4.1 Transistör bir anahtardır',
    tagline: 'Küçük akımla büyük akımı kontrol etmek',
    duration: '25 dk',
    parts: ['Pil', 'Anahtar', 'NPN (BC547)', 'Dirençler', 'LED'],
    goals: ['NPN transistörün bacaklarını (C, B, E) tanımak', 'Baz akımının kollektör akımını açıp kapattığını görmek', 'Doyumda çalışan anahtar devresi için baz direncini hesaplamak'],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -11, 0, 1);
      const s = L.add('switch', { closed: false }, -6, 4);
      const rb = L.add('resistor', { resistance: 10000 }, -1, 4);
      const q = L.add('npn', {}, 4, 2);
      const rc = L.add('resistor', { resistance: 470 }, -2, -5);
      const led = L.add('led', { color: 'green' }, 3, -3, 1);
      L.wire(L.T(b, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(led, 'Anot'), 'yellow');
      L.wire(L.T(led, 'Katot'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: 'Yük devresi: 9 V → 470 Ω → LED → transistörün **kollektörü**. Kontrol devresi: anahtar → **10 kΩ** → **baz**. Emiter GND’de.',
    steps: [
      { kind: 'predict', text: 'Anahtar açıkken LED yanar mı?', options: ['Evet', 'Hayır — baz akımı yok, transistör kesimde'], answer: 1, why: 'I_B = 0 → I_C = 0. Transistör açık bir anahtar gibi.' },
      { text: 'Anahtarı kapat: LED yansın.', check: (x) => lit(x, first(x, 'led'), 0.008), why: 'Baza ~0,83 mA girdi; β × 0,83 mA yükün ihtiyacından çok büyük olduğu için transistör doyuma girdi, kapalı bir anahtar gibi davrandı.' },
      { kind: 'calc', text: 'Baz akımını hesapla (V_BE = 0,7 V).', unit: 'mA', answer: 0.83, tol: 0.03, why: '(9 − 0,7) / 10 000 = 0,83 mA.' },
      { kind: 'measure', text: 'LED’i seç ve akımını yaz (mA). Bu, kollektör akımıdır.', unit: 'mA', answer: (x) => I(x, first(x, 'led')) * 1000, why: '~14–15 mA: LED ve 470 Ω’u yük olarak sınırlıyor. Baz akımının ~18 katı — küçük akım büyük akımı kontrol ediyor.' },
      { kind: 'predict', text: 'Baz direncini **1 MΩ** yaparsak LED?', options: ['Aynı parlaklıkta', 'Çok sönük yanar (aktif bölge)', 'Yanar ve bozulur'], answer: 1, why: 'I_B ≈ 8,3 µA → I_C ≈ β × 8,3 µA ≈ 2 mA. Transistör artık doyumda değil, aktif bölgede: akımı baz akımı belirliyor.' },
      { text: 'Deneyelim: baz direncini **1 MΩ** yap.', check: (x) => { const i = I(x, first(x, 'led')); return comps(x, 'resistor').some((r) => r.props.resistance >= 900000) && i > 0.0003 && i < 0.006; }, why: 'Kollektör akımı ~2 mA’e düştü. Anahtar olarak kullanırken baz direnci yeterince küçük seçilmeli ki transistör tam doyuma girsin.' },
    ],
    quiz: [
      { q: 'NPN transistörü iletime sokmak için ne gerekir?', options: ['Kollektöre gerilim', 'Bazdan emitere akım (V_BE ≈ 0,7 V)', 'Emiteri açık bırakmak', 'Ters gerilim'], answer: 1, explain: 'Baz–emiter eklemi iletime girince kollektör akımı akabilir.' },
      { q: 'β = 200, I_B = 0,1 mA. Aktif bölgede I_C?', options: ['0,02 mA', '20 mA', '2 mA', '200 mA'], answer: 1, explain: 'I_C = 200 × 0,1 mA = 20 mA.' },
      { q: 'Transistör doyumdayken V_CE yaklaşık?', options: ['Kaynak gerilimi', '0,1–0,2 V', '0,7 V', '5 V'], answer: 1, explain: 'Doyumda transistör kapalı anahtar gibidir; üzerinde çok küçük bir gerilim kalır.' },
    ],
    summary: ['NPN: küçük **I_B** büyük **I_C**’yi kontrol eder: I_C = β·I_B (aktif bölge).', 'Anahtar olarak kullanırken transistörü **doyuma** sok: I_B yükün gerektirdiğinin birkaç katı.', '**R_B = (V − 0,7) / I_B**.', 'Kesim = açık anahtar, doyum = kapalı anahtar.'],
  },

  // ------------------------------------------------------------------ 4.2
  {
    id: 'l4-kazanc',
    level: 4,
    title: '4.2 Akım kazancı (β) ve aktif bölge',
    tagline: 'Transistörü ölçerek tanımak',
    duration: '20 dk',
    parts: ['Pil', 'NPN', '2 ampermetre', 'Dirençler', 'Voltmetre'],
    goals: ['β’yı ölçümle bulmak', 'Aktif bölgede I_C’nin I_B ile orantılı olduğunu görmek', 'Doyumun nasıl ortaya çıktığını anlamak'],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -11, 0, 1);
      const rb = L.add('resistor', { resistance: 220000 }, -6, 4);
      const ab = L.add('ammeter', {}, -1, 4);
      const q = L.add('npn', {}, 4, 2);
      const rc = L.add('resistor', { resistance: 470, ratedPower: 0.5 }, -4, -5);
      const ac = L.add('ammeter', {}, 2, -5);
      const vm = L.add('voltmeter', {}, 9, 3, 1);
      L.wire(L.T(b, '+'), L.T(rb, 0), 'red');
      L.wire(L.T(rb, 1), L.T(ab, '+'), 'orange');
      L.wire(L.T(ab, '−'), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(ac, '+'), 'yellow');
      L.wire(L.T(ac, '−'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(vm, '−'), L.T(q, 'E'), 'black');
      return L.c;
    },
    setupText: 'Baz: 9 V → **220 kΩ** → ampermetre A1 → baz. Kollektör: 9 V → **470 Ω** → ampermetre A2 → kollektör. Voltmetre C–E arasında.',
    steps: [
      { kind: 'measure', text: 'Baz akımını (A1) **µA** olarak yaz.', unit: 'µA', answer: (x) => I(x, comps(x, 'ammeter')[0]) * 1e6, why: '(9 − 0,65) / 220 kΩ ≈ 38 µA.' },
      { kind: 'measure', text: 'Kollektör akımını (A2) **mA** olarak yaz.', unit: 'mA', answer: (x) => I(x, comps(x, 'ammeter')[1]) * 1000, why: 'Yaklaşık 9–10 mA: baz akımının yüzlerce katı.' },
      { kind: 'measure', text: 'Ölçümlerinden **β = I_C / I_B** hesapla.', unit: '', answer: (x) => I(x, comps(x, 'ammeter')[1]) / Math.max(1e-12, I(x, comps(x, 'ammeter')[0])), why: 'Bu transistörün akım kazancı ~250. Gerçek BC547’ler 110–800 arasında değişir.' },
      { kind: 'predict', text: 'Baz direncini **440 kΩ** yaparsak (I_B yarıya inerse) I_C?', options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar'], answer: 0, why: 'Aktif bölgede I_C = β·I_B: orantılı olarak yarıya iner.' },
      { text: 'Deneyelim: baz direncini **440 kΩ** yap.', check: (x) => { const ic = I(x, comps(x, 'ammeter')[1]); return comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 440000) < 5000) && ic > 0.003 && ic < 0.0065; }, why: 'I_C yaklaşık yarıya indi ve V_CE yükseldi (R_C’de daha az gerilim düşüyor).' },
      { text: 'Şimdi baz direncini **22 kΩ** yap ve voltmetreye bak: V_CE 0,3 V’un altına inmeli (doyum).', check: (x) => comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 22000) < 500) && V(x, first(x, 'voltmeter')) < 0.3, why: 'β·I_B ≈ 95 mA olurdu ama R_C en fazla ~19 mA’e izin veriyor. Transistör doyuma girdi: artık I_C’yi R_C belirliyor, β değil.' },
    ],
    quiz: [
      { q: 'I_C = 12 mA, I_B = 60 µA. β = ?', options: ['20', '200', '2000', '0,005'], answer: 1, explain: '12 mA / 0,06 mA = 200.' },
      { q: 'Doyumda I_C’yi ne belirler?', options: ['β·I_B', 'Kollektör devresindeki yük', 'Baz direnci', 'Emiter rengi'], answer: 1, explain: 'Transistör tam açıkken akımı yük (R_C ve kaynak) sınırlar.' },
      { q: 'Aktif bölgede I_B artarsa V_CE?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 1, explain: 'I_C artar, R_C’deki düşüm artar, V_CE = V_CC − I_C·R_C azalır.' },
    ],
    summary: ['Aktif bölgede **I_C = β·I_B**; β transistörden transistöre çok değişir.', '**V_CE = V_CC − I_C·R_C**.', 'V_CE ~0,2 V’a inince doyum: I_C’yi yük belirler.', 'Yükselteçler aktif bölgeyi, anahtarlar doyum/kesimi kullanır.'],
  },

  // ------------------------------------------------------------------ 4.3
  {
    id: 'l4-motor',
    level: 4,
    title: '4.3 Güç sürme: TIP120, MOSFET ve serbest geçiş diyotu',
    tagline: 'Motorları ve röleleri güvenle sürmek',
    duration: '25 dk',
    parts: ['Pil', 'TIP120', 'Motor', 'Diyot', 'Anahtar'],
    goals: ['Darlington transistörün yüksek kazancını kullanmak', 'Güç transistöründeki ısınmayı hesaplamak', 'Endüktif yüklerde serbest geçiş diyotunun görevini anlamak', 'MOSFET ile karşılaştırmak'],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 12, internalR: 0.1 }, -11, 0, 1);
      const s = L.add('switch', { closed: false }, -6, 5);
      const rb = L.add('resistor', { resistance: 2200 }, -1, 5);
      const q = L.add('tip120', {}, 4, 3);
      const m = L.add('motor', { resistance: 20, ratedPower: 10 }, 2, -4);
      const d = L.add('diode', {}, 8, -2, 3);
      L.wire(L.T(b, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(m, 0), 'red');
      L.wire(L.T(m, 1), L.T(q, 'C'), 'blue');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      L.wire(L.T(d, 'Anot'), L.T(q, 'C'), 'blue');
      L.wire(L.T(d, 'Katot'), L.T(b, '+'), 'red');
      return L.c;
    },
    setupText: '12 V → **motor (20 Ω)** → **TIP120** kollektörü; baz, anahtar ve **2,2 kΩ** üzerinden beslenir. Motora ters paralel **1N4007 serbest geçiş diyotu**.',
    steps: [
      { text: 'Anahtarı kapat: motor dönsün.', check: (x) => I(x, first(x, 'motor')) > 0.4, why: 'Baza ~4,8 mA girdi; β ≈ 1000 ile transistör rahatça doyuma girdi.' },
      { kind: 'measure', text: 'Motoru seç: akımı kaç **A**?', unit: 'A', answer: (x) => I(x, first(x, 'motor')), why: '(12 − ~0,6) / 20 ≈ 0,57 A. Darlington’un doyum gerilimi BC547’den büyüktür: simülatörde ~0,6 V, gerçek TIP120’de 0,9–2 V.' },
      { kind: 'measure', text: 'TIP120’yi seç: üzerinde harcanan **güç** kaç W?', unit: 'W', answer: (x) => Math.abs(rep(x, first(x, 'tip120'))?.P ?? NaN), why: 'P = V_CE · I_C ≈ 0,63 × 0,57 ≈ 0,36 W (gerçek parçada V_CE daha büyük olduğundan 0,5 W ve üstü). Gövde ısınır; 1 W’ı aşan uygulamalarda soğutucu gerekir.' },
      { kind: 'calc', text: 'Motoru doyumda sürmek için gereken **en küçük** baz akımı kaç mA? (I_C = 0,55 A, β = 1000)', unit: 'mA', answer: 0.55, tol: 0.03, why: 'I_B = I_C / β = 0,55 mA. Biz ~9 kat fazlasını veriyoruz: β düşük çıksa bile doyum garanti.' },
      { kind: 'predict', text: 'Serbest geçiş diyotu, anahtar **kapalıyken** (motor dönerken) akım taşır mı?', options: ['Evet, motorla aynı akımı', 'Hayır — ters kutuplu, yalnızca kapanma anında iletir'], answer: 1, why: 'Normal çalışmada diyotun katodu (+12 V) anodundan yüksektir; ters kutuplanmıştır. Transistör kapanınca bobin gerilimi tersine döner ve akım diyot üzerinden motora geri dolaşır.' },
      { text: 'Anahtarı aç: motor dursun. Gerçek bir motorda diyot, kapanma anındaki gerilim darbesini söndürür.', check: (x) => I(x, first(x, 'motor')) < 0.01 && !first(x, 'switch')?.props.closed, why: 'Motor durdu. Gerçek motorun sargısında diyot olmasaydı kapanma anında kollektörde yüzlerce volt oluşabilirdi; simülatördeki motorun endüktansı olmadığı için bu darbe burada görünmez.' },
    ],
    quiz: [
      { q: 'Darlington transistörün avantajı?', options: ['Çok yüksek akım kazancı', 'Sıfır V_CE', 'Gerilimle kontrol', 'Daha hızlı'], answer: 0, explain: 'İki transistörün kazançları çarpılır: β ≈ 1000+.' },
      { q: 'Serbest geçiş diyotu nasıl bağlanır?', options: ['Motora seri', 'Motora ters paralel (katot + tarafta)', 'Baza', 'Toprağa'], answer: 1, explain: 'Normalde ters kutuplu, kapanma anında bobin akımına yol açar.' },
      { q: 'MOSFET’in BJT’ye göre kontrol avantajı?', options: ['Gate’ten neredeyse akım çekmez', 'Daha ucuzdur', 'Daha büyük V_CE', 'Diyotu yoktur'], answer: 0, explain: 'MOSFET gerilimle kontrol edilir; DC’de gate akımı yok denecek kadar azdır.' },
    ],
    summary: ['Büyük yükler için güç transistörü (TIP120) ya da MOSFET kullan.', 'Isı: **P = V_CE · I** (BJT) veya **I²·R_DS(on)** (MOSFET).', 'Motor/röle gibi bobinlere **ters paralel diyot** şart.', 'Yük + ile transistör arasında: **alt taraf (low-side)** anahtarlama.'],
    further: 'TIP120’yi silip bir **N-MOSFET (IRLZ44N)** koy: gate’i anahtar + 1 kΩ ile sür, 100 kΩ ile GND’ye çek. Transistörün harcadığı gücü karşılaştır.',
  },

  // ------------------------------------------------------------------ 4.4
  {
    id: 'l4-regulator',
    level: 4,
    title: '4.4 Gerilim regülatörleri: zener, 7805, LM317',
    tagline: 'Sabit ve temiz besleme',
    duration: '20 dk',
    parts: ['Güç kaynağı', '7805', 'Yük direnci', 'Voltmetre'],
    goals: ['Regülatörün giriş değişse de çıkışı sabit tuttuğunu görmek', 'Düşme (dropout) gerilimini anlamak', 'Doğrusal regülatördeki ısı kaybını hesaplamak'],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, -9, 0, 1);
      const u = L.add('lm7805', {}, -2, -4);
      const load = L.add('resistor', { resistance: 100, ratedPower: 1 }, 4, 0, 1);
      const vm = L.add('voltmeter', {}, 8, 0, 1);
      L.wire(L.T(ps, '+'), L.T(u, 'GİRİŞ'), 'red');
      L.wire(L.T(u, 'GND'), L.T(ps, '−'), 'black');
      L.wire(L.T(u, 'ÇIKIŞ'), L.T(load, 0), 'orange');
      L.wire(L.T(load, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(load, 0), 'orange');
      L.wire(L.T(vm, '−'), L.T(load, 1), 'black');
      return L.c;
    },
    setupText: 'Ayarlı kaynak (12 V) → **7805** → **100 Ω** yük. Voltmetre çıkışta.',
    steps: [
      { kind: 'measure', text: 'Çıkış gerilimini yaz.', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: '7805 çıkışı 5 V’ta sabitledi; yük 50 mA çekiyor.' },
      { text: 'Girişi **9 V**’a düşür. Çıkış hâlâ ~5 V olmalı.', check: (x) => Math.abs(first(x, 'dcsupply').props.voltage - 9) < 0.15 && Math.abs(V(x, first(x, 'voltmeter')) - 5) < 0.15, why: 'Giriş değişti ama çıkış değişmedi: regülasyon. Fark (4 V) regülatörde ısıya dönüşüyor.' },
      { kind: 'calc', text: 'Giriş 12 V iken regülatörün harcadığı güç kaç W? (I = 50 mA)', unit: 'W', answer: 0.35, tol: 0.03, why: '(12 − 5) × 0,05 = 0,35 W. Yük 1 A çekseydi 7 W — büyük bir soğutucu gerekirdi!' },
      { kind: 'predict', text: 'Girişi **6 V**’a düşürürsek çıkış?', options: ['5 V kalır', '~4 V’a düşer (regülasyon kaybolur)', '6 V olur'], answer: 1, why: '7805’in ~2 V düşmeye ihtiyacı var: 6 − 2 = ~4 V.' },
      { text: 'Deneyelim: girişi **6 V** yap. Regülatörü seçince uyarıyı da gör.', check: (x) => first(x, 'dcsupply').props.voltage <= 6.3 && V(x, first(x, 'voltmeter')) < 4.6, why: 'Çıkış düştü: pil boşaldıkça bir 7805 devresi belli bir noktada çalışmayı bırakır. Daha düşük düşmeli (LDO) regülatörler bu yüzden vardır.' },
    ],
    quiz: [
      { q: '7805 en az kaç volt girişle 5 V verir?', options: ['5 V', '~7 V', '12 V', '3,3 V'], answer: 1, explain: 'Düşme gerilimi ~2 V: 5 + 2 = 7 V.' },
      { q: '12 V → 5 V, 0,5 A yük. Regülatör kaybı?', options: ['2,5 W', '3,5 W', '6 W', '0,5 W'], answer: 1, explain: '(12 − 5) × 0,5 = 3,5 W.' },
      { q: 'LM317’de R1 = 240 Ω, R2 = 480 Ω. Vout?', options: ['2,5 V', '3,75 V', '5 V', '1,25 V'], answer: 1, explain: '1,25 × (1 + 2) = 3,75 V.' },
    ],
    summary: ['Regülatör değişken girişten **sabit** çıkış üretir.', '7805 = 5 V, giriş ≥ 7 V (düşme ~2 V).', 'Doğrusal regülatör kaybı: **(Vg − Vç)·I** — ısınır.', 'LM317: **Vout = 1,25·(1 + R2/R1)**.'],
    further: '7805’i bir **LM317** ile değiştir: OUT–ADJ arasına 240 Ω, ADJ–GND arasına 390 Ω koyup 3,3 V elde et.',
  },

  // ------------------------------------------------------------------ 4.5
  {
    id: 'l4-opamp',
    level: 4,
    title: '4.5 Op-amp karşılaştırıcı: otomatik gece lambası',
    tagline: 'İki gerilimi kıyaslayıp karar vermek',
    duration: '20 dk',
    parts: ['LM358', 'LDR', 'Potansiyometre', 'LED'],
    goals: ['İşlemsel yükseltecin (op-amp) girişlerini tanımak', 'Karşılaştırıcı olarak kullanmak', 'Eşik ayarını potansiyometreyle yapmak'],
    setup() {
      return preset('Gece lambası (LDR + LM358)');
    },
    setupText: 'Hazır **gece lambası**: 10 kΩ + LDR bölücüsü LM358’in **+** girişine, potansiyometre (eşik) **−** girişine bağlı. Çıkışta beyaz LED.',
    steps: [
      { kind: 'observe', text: 'Ortam aydınlık (300 lx): LED sönük. LM358’i seç ve çıkış gerilimine bak.', why: 'LDR’nin direnci küçük, + girişi ~0,6 V; − girişi (pot) ~4,5 V. V+ < V− → çıkış ≈ 0.' },
      { text: 'LDR’yi seç ve ışığı **5 lx**’a indir: LED yansın.', check: (x) => first(x, 'ldr').props.lux <= 10 && lit(x, first(x, 'led')), why: 'Karanlıkta LDR’nin direnci arttı, + girişi 4,5 V’u geçti ve çıkış HIGH oldu.' },
      { kind: 'calc', text: 'Pot ortadayken (− giriş = 4,5 V) LED hangi LDR direncinde yanmaya başlar? (Üst direnç 10 kΩ, besleme 9 V)', unit: 'kΩ', answer: 10, tol: 0.02, why: 'V+ = 9·R_LDR / (10k + R_LDR) = 4,5 V → R_LDR = 10 kΩ. Bu ~10 lx’a karşılık gelir.' },
      { text: 'Işığı tekrar **300 lx** yap; LED sönsün.', check: (x) => first(x, 'ldr').props.lux >= 250 && !lit(x, first(x, 'led')), why: 'Aydınlıkta + girişi eşiğin altına düştü.' },
      { kind: 'predict', text: 'LED’in 300 lx’ta bile yanmasını istiyorsak potansiyometre çıkışını (− giriş)…', options: ['artırmalıyız', 'azaltmalıyız (0,6 V’un altına)'], answer: 1, why: 'Eşik (−) düşerse + girişindeki küçük gerilim bile onu geçer.' },
      { text: 'Potansiyometreyi çevirerek LED’i **300 lx’ta** yak.', check: (x) => first(x, 'ldr').props.lux >= 250 && lit(x, first(x, 'led')), why: 'Eşiği düşürdün: lamba artık loş ortamda da yanıyor. Gerçek ürünlerde bu ayar, lambanın hangi karanlıkta devreye gireceğini belirler.' },
    ],
    quiz: [
      { q: 'Karşılaştırıcıda V+ = 2 V, V− = 3 V. Çıkış?', options: ['HIGH', 'LOW', '2,5 V', 'Belirsiz'], answer: 1, explain: 'V+ < V− → çıkış alta yapışır.' },
      { q: 'Op-amp’in açık çevrim kazancı yaklaşık?', options: ['1', '10', '100 000', '0'], answer: 2, explain: 'Çok büyük kazanç yüzünden geri beslemesiz kullanımda çıkış hep doyuma gider.' },
      { q: 'Histerezis ne işe yarar?', options: ['Kazancı artırır', 'Eşik civarındaki titremeyi önler', 'Akımı sınırlar', 'Isıyı azaltır'], answer: 1, explain: 'Açma ve kapama eşiklerini ayırarak gürültüde çıkışın gidip gelmesini engeller.' },
    ],
    summary: ['Op-amp + ve − girişleri arasındaki farkı yükseltir.', 'Geri beslemesiz: **karşılaştırıcı** (çıkış HIGH ya da LOW).', 'Eşik, potansiyometreli bir bölücüyle ayarlanır.', 'Geri beslemeyle kontrollü yükselteç olur.'],
  },

  // ------------------------------------------------------------------ 4.6
  {
    id: 'l4-555',
    level: 4,
    title: '4.6 555 zamanlayıcı: kendi saatini üret',
    tagline: 'Astable (serbest çalışan) osilatör',
    duration: '25 dk',
    parts: ['NE555', 'Dirençler', 'Kondansatör', 'LED'],
    goals: ['555’in iç yapısını (iki karşılaştırıcı + flip-flop) kavramak', 'Frekans ve doluluk oranını hesaplamak', 'R ve C ile hızı değiştirmek'],
    setup() {
      return preset('555 yanıp sönen LED');
    },
    setupText: 'Hazır **555 flaşör**: R1 = 1 kΩ, R2 = 47 kΩ, C = 10 µF, çıkışta 330 Ω + kırmızı LED.',
    steps: [
      { kind: 'calc', text: 'Yanıp sönme frekansını hesapla.', unit: 'Hz', answer: 1.44 / ((1000 + 94000) * 10e-6), tol: 0.03, why: '1,44 / (95 000 × 0,00001) ≈ 1,52 Hz — saniyede ~1,5 kez.' },
      { kind: 'calc', text: 'Doluluk oranı yüzde kaç?', unit: '%', answer: (48 / 95) * 100, tol: 0.02, why: '(1 + 47) / (1 + 94) ≈ %50,5. R1 ≪ R2 olduğu için neredeyse simetrik.' },
      { kind: 'observe', text: 'LED’in yanıp söndüğünü gör. 555’i seçip simülasyon zamanını izle: bir saniyede kaç kez yanıyor?', why: 'Yaklaşık 1,5 kez. Ölçüm hesapla örtüşüyor.' },
      { kind: 'predict', text: 'Kondansatörü **22 µF** yaparsak yanıp sönme?', options: ['Hızlanır', 'Yavaşlar (~2,2 kat)', 'Değişmez'], answer: 1, why: 'f ∝ 1/C: C 2,2 katına çıkınca frekans 2,2’ye bölünür (~0,69 Hz).' },
      { text: 'Kondansatörü seçip kapasitesini **22 µF** yap.', check: (x) => comps(x, 'electrolytic').some((c) => Math.abs(c.props.capacitance - 22) < 1), why: 'LED artık daha yavaş yanıp sönüyor. Zaman sabiti büyüdü.' },
      { text: 'Şimdi **R2**’yi (47 kΩ) **10 kΩ** yaparak yeniden hızlandır.', check: (x) => comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 10000) < 100), why: 'f = 1,44 / ((1 + 20) kΩ × 22 µF) ≈ 3,1 Hz. Ayrıca doluluk oranı (11/21 ≈ %52) da değişti.' },
    ],
    quiz: [
      { q: '555 astable’da kondansatör hangi gerilimler arasında salınır?', options: ['0 – VCC', '⅓ VCC – ⅔ VCC', '0 – ½ VCC', '0,7 V – VCC'], answer: 1, explain: 'İçteki karşılaştırıcıların eşikleri ⅓ ve ⅔ VCC’dir.' },
      { q: 'R2 iki katına çıkarsa frekans yaklaşık?', options: ['İki katına çıkar', 'Yarıya iner', 'Değişmez', 'Dört katına çıkar'], answer: 1, explain: 'R1 ≪ R2 iken f ≈ 1,44 / (2·R2·C): R2 iki katı → f yarı.' },
      { q: 'Klasik 555 astable devresinde doluluk oranı neden %50’nin altına inemez?', options: ['C yüzünden', 't_H, R1 + R2 ile; t_L yalnız R2 ile belirlendiği için', 'Çıkış zayıf olduğu için', 'İner'], answer: 1, explain: 't_H > t_L her zaman; altına inmek için R2’ye paralel diyot eklenir.' },
    ],
    summary: ['555 = iki karşılaştırıcı + flip-flop + deşarj transistörü.', 'Astable: kondansatör ⅓–⅔ VCC arasında salınır, çıkış kare dalga.', '**f ≈ 1,44 / ((R1 + 2·R2)·C)**.', 'R veya C büyüdükçe frekans düşer.'],
    further: 'Çıkışa LED yerine bir **CD4017** sayıcının CLK girişini bağla ve 10 LED’le yürüyen ışık yap (Seviye 6’da yapacağız).',
  },
];

void sym;
void ARROW_DEF;
void plot;
void sketch;
