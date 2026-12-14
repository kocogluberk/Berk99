// Soru Bankası — Seviye 32: Haberleşme teorisi (üniversite)
// Bütün sayılar aşağıdaki sabitlerden kodla hesaplanır; metinler şablonla bu değerleri kullanır.
const fmt = (x, d = 2) => x.toFixed(d).replace('.', ',').replace('-', '−');
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** Bilimsel gösterim: 1,81·10⁻⁴ */
const sci = (x, d = 2) => {
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / 10 ** e;
  return `${fmt(m, d)}·10${String(e).split('').map((c) => SUP[c]).join('')}`;
};
const db = (r) => 10 * Math.log10(r);
const fromDb = (d) => 10 ** (d / 10);
const par = (a, b) => (a * b) / (a + b);
const TWO_PI = 2 * Math.PI;
const bin8 = (v) => (v & 0xff).toString(2).padStart(8, '0').replace(/(....)(....)/, '$1 $2');
const hex2 = (v) => `0x${(v & 0xff).toString(16).toUpperCase().padStart(2, '0')}`;
const ones = (v) => (v & 0xff).toString(2).split('').filter((c) => c === '1').length;
/** Q(x): standart normalin x’ten büyük olma olasılığı (Simpson tümlevi) */
const Qf = (x) => {
  const n = 4000;
  const b = x + 12;
  const h = (b - x) / n;
  const f = (t) => Math.exp((-t * t) / 2) / Math.sqrt(TWO_PI);
  let s = f(x) + f(b);
  for (let i = 1; i < n; i++) s += f(x + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
};
/** Q(x) için asimptotik seri (bağımsız denetim) */
const Qasym = (x) => (Math.exp((-x * x) / 2) / (x * Math.sqrt(TWO_PI))) * (1 - 1 / x ** 2 + 3 / x ** 4 - 15 / x ** 6);

const GEN_R = 50;
const VCC = 5;

// ---------------------------------------------------------------- 32.1 AM
const rcMax = (m, fm) => Math.sqrt(1 - m * m) / (TWO_PI * fm * m);
const AC2 = 5;
const ASB2 = 1.5;
const M2 = (2 * ASB2) / AC2;
const VMAX2 = AC2 * (1 + M2);
const VMIN2 = AC2 * (1 - M2);
const VMAX3 = 10;
const VMIN3 = 4;
const M3 = (VMAX3 - VMIN3) / (VMAX3 + VMIN3);
const AC3 = (VMAX3 + VMIN3) / 2;
const ASB3 = (M3 * AC3) / 2;
const FC4 = 810;
const FM4 = 4.5;
const PC5 = 100;
const M5 = 0.8;
const PSB5 = (PC5 * M5 * M5) / 2;
const PT5 = PC5 + PSB5;
const IC6 = 8;
const M6 = 0.7;
const IT6 = Math.round(IC6 * Math.sqrt(1 + (M6 * M6) / 2) * 100) / 100;
const M6_BACK = Math.sqrt(2 * ((IT6 / IC6) ** 2 - 1));
const FC7 = 455e3;
const FM7 = 5e3;
const M7 = 0.8;
const RCMAX7 = rcMax(M7, FM7);
const FC9 = 2000;
const FM9 = 25;
const M9 = 0.5;
const RCMAX9 = rcMax(M9, FM9);
const R9 = 10e3;
const C9 = 0.68e-6;
const RC9 = R9 * C9;
const VP9 = 4 * (1 + M9);
const RIP9 = VP9 / (FC9 * RC9);
const PSB12 = 10;
const PC12 = 4 * PSB12;
const PT12 = PC12 + 2 * PSB12;
const FC13 = 100;
const TONES13 = [1, 3];
const LINES13 = [...TONES13.map((t) => FC13 - t).reverse(), FC13, ...TONES13.map((t) => FC13 + t)];

// ---------------------------------------------------------------- 32.2 kanal
const f0 = (L, C) => 1 / (TWO_PI * Math.sqrt(L * C));
const L2a = 10e-3;
const C2a = 2.2e-9;
const F2a = f0(L2a, C2a);
const F3a = 10.7e6;
const BW3a = 200e3;
const L4 = 1;
const C4 = 0.1e-6;
const RL4 = 10;
const R4 = 220;
const RT4 = R4 + 2 * GEN_R + RL4;
const F04 = f0(L4, C4);
const Q4 = Math.sqrt(L4 / C4) / RT4;
const hSel = (f, f0x, Q) => 1 / Math.sqrt(1 + Q * Q * (f / f0x - f0x / f) ** 2);
const zMag = (f, R, L, C) => Math.hypot(R, TWO_PI * f * L - 1 / (TWO_PI * f * C));
const REJ5 = -20 * Math.log10(hSel(1000, F04, Q4) / hSel(500, F04, Q4));
const REJ5_Z = 20 * Math.log10(zMag(1000, RT4, L4, C4) / zMag(500, RT4, L4, C4));
const C6 = 1 / ((TWO_PI * 1000) ** 2 * L4);
const RT7MIN = TWO_PI * L4 * 100;
const R7MIN = RT7MIN - 2 * GEN_R - RL4;
const R7 = 560;
const BW7 = (R7 + 2 * GEN_R + RL4) / (TWO_PI * L4);
const FRF9 = 1000;
const FIF9 = 455;
const FLO9 = FRF9 + FIF9;
const FIM9 = FRF9 + 2 * FIF9;
const Q9 = 50;
const U9 = FIM9 / FRF9;
const IMG9 = 20 * Math.log10(Math.sqrt(1 + Q9 * Q9 * (U9 - 1 / U9) ** 2));
// tasarım: 20 kHz istasyonu, 25 kHz komşu, BW = 2 kHz
const L11 = 10e-3;
const FA11 = 20e3;
const FB11 = 25e3;
const BW11 = 2e3;
const C11 = 1 / ((TWO_PI * FA11) ** 2 * L11);
const RT11 = TWO_PI * L11 * BW11;
const stageRej = (n) => {
  const bw1 = BW11 / Math.sqrt(2 ** (1 / n) - 1);
  const Q = FA11 / bw1;
  return { bw1, Q, dB: -n * 20 * Math.log10(hSel(FB11, FA11, Q)) };
};
const S1 = stageRej(1);
const S2 = stageRej(2);
const S3 = stageRej(3);
const BW13 = 100 * Math.sqrt(Math.SQRT2 - 1);

// ---------------------------------------------------------------- 32.3 PWM
const TRI_LO = 0.5;
const TRI_PP = 4;
const Dof = (vm) => (vm - TRI_LO) / TRI_PP;
const VM2p = 2.1;
const D2p = Dof(VM2p);
const VOUT3p = 3.75;
const D3p = VOUT3p / VCC;
const VM3p = TRI_LO + D3p * TRI_PP;
const D4p = 0.25;
const T4p = 1e-3;
const RC4p = 10e3 * 0.22e-6;
const RIP4p = (VCC * D4p * (1 - D4p) * T4p) / RC4p;
const ripExact = (V, D, T, tau) =>
  (V * (1 - Math.exp((-D * T) / tau)) * (1 - Math.exp((-(1 - D) * T) / tau))) / (1 - Math.exp(-T / tau));
const RIP4p_EX = ripExact(VCC, D4p, T4p, RC4p);
const RCMIN5p = (VCC * 0.25 * T4p) / 0.1;
const CMIN5p = RCMIN5p / 10e3;
const C5p = 1.5e-6;
const FC5p = 1 / (TWO_PI * 10e3 * C5p);
const b1 = (V, D) => ((2 * V) / Math.PI) * Math.abs(Math.sin(Math.PI * D));
const B1_6 = b1(VCC, D4p);
const B1_6NUM = (() => {
  // b1 = (2/T) |∫ v(t) e^{-jωt} dt| (sayısal)
  const n = 20000;
  let re = 0;
  let im = 0;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const v = t < D4p ? VCC : 0;
    re += v * Math.cos(TWO_PI * t);
    im += v * Math.sin(TWO_PI * t);
  }
  return (2 / n) * Math.hypot(re, im);
})();
const FC6p = 1 / (TWO_PI * 10e3 * 1e-6);
const H6p = 1 / Math.sqrt(1 + (1000 / FC6p) ** 2);
const RIP6p = 2 * B1_6 * H6p;
const B1_HALF = b1(VCC, 0.5);
const H11a = 1 / Math.sqrt(1 + (1000 / 100) ** 2);
const RIP11_1 = 2 * B1_HALF * 0.1;
const RIP11_2 = 2 * B1_HALF * 0.01;
const FS8 = 40e3;
const FC8 = 5e3;
const ATT8 = (FC8 / FS8) ** 2;
const RIP8 = 2 * B1_HALF * ATT8;
const DROOP8 = 1 / Math.sqrt(1 + (3.4 / 5) ** 4);

// ---------------------------------------------------------------- 32.4 FSK
const L2f = 47e-3;
const C2f = 0.22e-6;
const F2f = f0(L2f, C2f);
const RE4 = 47000;
const CE4 = 0.22e-6;
const TAU4 = par(RE4, 1e6) * CE4;
const VH4 = 1.69;
const VTL4 = (VCC * par(10000, 100000)) / (33000 + par(10000, 100000));
const TD4 = TAU4 * Math.log(VH4 / VTL4);
const CE6 = 2e-3 / par(RE4, 1e6);
const TAU6 = par(RE4, 1e6) * 47e-9;
const TD6 = TAU6 * Math.log(VH4 / VTL4);
const EBN0_9 = 12;
const G9 = fromDb(EBN0_9);
const PB_NC = 0.5 * Math.exp(-G9 / 2);
const PB_CF = Qf(Math.sqrt(G9));
const PB_BP = Qf(Math.sqrt(2 * G9));
const NF10 = 6;
const RB10 = 1200;
const EBN0_10 = db(2 * Math.log(0.5 / 1e-5));
const PMIN10 = -174 + NF10 + 10 * Math.log10(RB10) + EBN0_10;
const L12 = 0.1;
const FM12 = 2000;
const FS12 = 1000;
const C12 = 1 / ((TWO_PI * FM12) ** 2 * L12);
const RS12 = 10 * TWO_PI * FM12 * L12;
const Q12 = 10;
const SREJ12 = 20 * Math.log10(hSel(FS12, FM12, Q12));
const Q12R = 10e3 / (TWO_PI * FM12 * L12); // seçilen R_s = 10 kΩ ile gerçek Q
const SREJ12R = 20 * Math.log10(hSel(FS12, FM12, Q12R));
const CE12 = 2e-3 / RE4;

// ---------------------------------------------------------------- 32.5 gürültü
const K_B = 1.380649e-23;
const VS2 = 0.8;
const VN2 = 0.025;
const SNR2 = 20 * Math.log10(VS2 / VN2);
const R3n = 1e6;
const B3n = 20e3;
const T3n = 300;
const VN3 = Math.sqrt(4 * K_B * T3n * R3n * B3n);
const DENS3 = Math.sqrt(4 * K_B * T3n * R3n);
const B4n = 20e6;
const SNR4n = 25;
const C4n = B4n * Math.log2(1 + fromDb(SNR4n));
const C5n = 1e6;
const B5n = 200e3;
const SNR5n = 2 ** (C5n / B5n) - 1;
const RIN = 10e3;
const RF6 = 47e3;
const DVH6 = (VCC * RIN) / (RIN + RF6);
const NOISE6 = 0.6;
const RFMAX6 = RIN * (VCC / NOISE6 - 1);
const B7 = 0x6d;
const P7 = ones(B7) % 2;
const ERR7 = 0x09;
// Hamming(7,4)
const D8 = [1, 0, 1, 1];
const [d1, d2, d3, d4] = D8;
const p1 = d1 ^ d2 ^ d4;
const p2 = d1 ^ d3 ^ d4;
const p4 = d2 ^ d3 ^ d4;
const CW8 = [p1, p2, d1, p4, d2, d3, d4];
const ERRPOS8 = 5;
const RX8 = CW8.map((b, i) => (i + 1 === ERRPOS8 ? b ^ 1 : b));
const s1 = RX8[0] ^ RX8[2] ^ RX8[4] ^ RX8[6];
const s2 = RX8[1] ^ RX8[2] ^ RX8[5] ^ RX8[6];
const s4 = RX8[3] ^ RX8[4] ^ RX8[5] ^ RX8[6];
const SYN8 = s4 * 4 + s2 * 2 + s1;
// Friis
const ST9 = [
  { n: 'LNA', nf: 1, g: 15 },
  { n: 'karıştırıcı', nf: 8, g: -6 },
  { n: 'IF yükselteci', nf: 4, g: 30 },
];
const F9 = (() => {
  let F = 0;
  let G = 1;
  ST9.forEach((s, i) => {
    const Fi = fromDb(s.nf);
    F += i === 0 ? Fi : (Fi - 1) / G;
    G *= fromDb(s.g);
  });
  return F;
})();
const TE9 = (() => {
  let T = 0;
  let G = 1;
  for (const s of ST9) {
    T += (290 * (fromDb(s.nf) - 1)) / G;
    G *= fromDb(s.g);
  }
  return T;
})();
const EBN0_MIN = db(Math.log(2));
const VTH11 = 2.5 * (1 + RIN / RF6);
const VTL11 = (2.5 * (RIN + RF6) - VCC * RIN) / RF6;

const am = {
  id: 'l32-am',
  intro: [
    { h: 'Neden modülasyon?' },
    { p: 'Ses gibi alçak frekanslı bir mesaj doğrudan yayınlanamaz: verimli bir anten dalga boyunun çeyreği kadar olmalıdır (1 kHz için λ = 300 km!) ve bütün vericiler aynı bandı kullanırdı. **Modülasyon**, mesajı yüksek frekanslı bir **taşıyıcının** bir özelliğine (genlik, frekans, faz) yazar. Böylece anten küçülür ve her verici farklı bir taşıyıcı frekansıyla aynı ortamı paylaşır (frekans bölmeli çoğullama).' },
    { h: 'AM dalgası: taşıyıcı + iki yan bant' },
    { formula: 'v(t) = A_c·[1 + m·cos ω_m t]·sin ω_c t = A_c·sin ω_c t + (m·A_c/2)·sin(ω_c − ω_m)t + (m·A_c/2)·sin(ω_c + ω_m)t', where: 'A_c: taşıyıcı genliği, m: modülasyon indeksi (0…1), ω_m = 2πf_m: mesaj, ω_c = 2πf_c: taşıyıcı. Çarpım, trigonometrik özdeşlikle üç sinüse açılır: f_c, f_c − f_m (alt yan bant), f_c + f_m (üst yan bant).' },
    { formula: 'm = (V_max − V_min) / (V_max + V_min)        V_max = A_c(1 + m), V_min = A_c(1 − m)        BW = 2·f_m,max', where: 'V_max, V_min: zarfın en büyük ve en küçük değeri (osiloskoptan). m > 1 **aşırı modülasyondur**: zarf sıfırı geçer, zarf dedektörü mesajı bozar ve spektrum yayılır.' },
    { h: 'Güç: bilgi nerede?' },
    { formula: 'P_t = P_c·(1 + m²/2)        P_yan bant / P_t = m² / (2 + m²)', where: 'P_c: taşıyıcı gücü. m = 1’de bile gücün yalnız 1/3’ü yan bantlardadır; taşıyıcı bilgi taşımaz. Bu yüzden DSB-SC (taşıyıcı bastırılmış) ve SSB (tek yan bant) geliştirilmiştir; bunlar zarf dedektörüyle değil eşevreli (senkron) algılamayla çözülür.' },
    { h: 'Zarf dedektörü' },
    { p: 'Diyot + paralel RC: diyot taşıyıcı tepelerinde kondansatörü doldurur, tepeler arasında C, R üzerinden yavaşça boşalır. RC iki koşulu sağlamalıdır:' },
    { formula: '1 / f_c  ≪  R·C  ≤  √(1 − m²) / (2π·f_m·m)', where: 'Sol koşul: tepeler arasında az boşalma (küçük taşıyıcı dalgacığı). Sağ koşul: zarfın en hızlı inişini izleyebilme; aşılırsa **köşegen kırpılma** olur (çıkış üstel bir eğri boyunca iner).' },
    { box: 'mistake', text: 'Yan bant genliğini m·A_c sanmak: her yan bandın genliği **m·A_c/2**’dir. Bir de dB ile doğrusal oranı karıştırma: güç oranları için m², gerilimler için m kullanılır.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Bir ses sinyalini (300 Hz…3,4 kHz) doğrudan antenden yaymak yerine neden bir taşıyıcıya bindiririz? En az iki neden açıkla.',
      solution: [
        '**Anten boyu:** verimli bir anten ≈ λ/4 boyundadır. 3 kHz için λ = c/f = 100 km ⇒ λ/4 = 25 km: pratik değil. 1 MHz taşıyıcıda λ/4 = 75 m’dir.',
        '**Kanal paylaşımı (FDM):** bütün sesler aynı 0…3,4 kHz bandında olurdu ve birbirine karışırdı. Her verici farklı bir taşıyıcı frekansı kullanınca alıcı bant geçiren süzgeçle istediğini seçer.',
        '**Yayılım:** frekansa göre farklı yayılım (yer dalgası, iyonosfer, görüş hattı) seçilebilir; ses frekanslarında ışınım çok zayıftır.',
        'Beklenen noktalar: anten boyu–dalga boyu ilişkisi, frekans bölmeli çoğullama, yayılım.',
      ],
      answer: 'Anten boyu (λ/4) pratik hâle gelir ve her verici farklı taşıyıcıyla aynı ortamı paylaşabilir (FDM).',
    },
    {
      kind: 'hesap', diff: 1,
      q: `AM dalgasında taşıyıcı genliği ${AC2} V, yan bantların her biri ${fmt(ASB2, 1)} V. Modülasyon indeksi m, zarfın en büyük ve en küçük değeri nedir?`,
      given: [`A_c = ${AC2} V, A_yb = ${fmt(ASB2, 1)} V`],
      solution: [
        `A_yb = m·A_c/2 ⇒ m = 2·${fmt(ASB2, 1)}/${AC2} = ${fmt(M2, 2)}.`,
        `V_max = A_c(1 + m) = ${fmt(VMAX2, 1)} V; V_min = A_c(1 − m) = ${fmt(VMIN2, 1)} V.`,
        `Sağlama: (V_max − V_min)/(V_max + V_min) = ${fmt(VMAX2 - VMIN2, 1)}/${fmt(VMAX2 + VMIN2, 1)} = ${fmt((VMAX2 - VMIN2) / (VMAX2 + VMIN2), 2)}.`,
      ],
      answer: `m = ${fmt(M2, 1)}, V_max = ${fmt(VMAX2, 0)} V, V_min = ${fmt(VMIN2, 0)} V`,
      verify: [[M2, (VMAX2 - VMIN2) / (VMAX2 + VMIN2), 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Osiloskopta bir AM dalgasının zarfı en çok ${VMAX3} V, en az ${VMIN3} V tepe değerine ulaşıyor. m, taşıyıcı genliği ve yan bant genlikleri nedir?`,
      given: [`V_max = ${VMAX3} V, V_min = ${VMIN3} V`],
      solution: [
        `m = (${VMAX3} − ${VMIN3})/(${VMAX3} + ${VMIN3}) = ${fmt(M3, 4)}.`,
        `A_c = (V_max + V_min)/2 = ${fmt(AC3, 1)} V.`,
        `A_yb = m·A_c/2 = ${fmt(ASB3, 2)} V (sağlama: (V_max − V_min)/4 = ${fmt((VMAX3 - VMIN3) / 4, 2)} V).`,
      ],
      answer: `m ≈ ${fmt(M3, 2)}, A_c = ${fmt(AC3, 0)} V, her yan bant ${fmt(ASB3, 1)} V`,
      verify: [[ASB3, (VMAX3 - VMIN3) / 4, 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `${FC4} kHz’lik bir orta dalga istasyonu ${fmt(FM4, 1)} kHz’e kadar sesle AM yayın yapıyor. Sinyal hangi frekans aralığını kaplar, bant genişliği nedir?`,
      given: [`f_c = ${FC4} kHz, f_m,max = ${fmt(FM4, 1)} kHz`],
      solution: [
        `Alt yan bant: f_c − f_m = ${fmt(FC4 - FM4, 1)} kHz’e kadar; üst yan bant: f_c + f_m = ${fmt(FC4 + FM4, 1)} kHz’e kadar.`,
        `BW = 2·f_m,max = ${fmt(2 * FM4, 0)} kHz.`,
        'Avrupa’da orta dalga kanal aralığının 9 kHz olmasının nedeni budur.',
      ],
      answer: `${fmt(FC4 - FM4, 1)}…${fmt(FC4 + FM4, 1)} kHz, BW = ${fmt(2 * FM4, 0)} kHz`,
      verify: [[FC4 + FM4 - (FC4 - FM4), 2 * FM4, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir AM vericisinin modülasyonsuz taşıyıcı gücü ${PC5} W. m = ${fmt(M5, 1)} ile toplam güç, yan bant gücü ve “verim” (yan bant gücü / toplam güç) nedir?`,
      given: [`P_c = ${PC5} W, m = ${fmt(M5, 1)}`],
      solution: [
        `P_yb (ikisi birlikte) = P_c·m²/2 = ${PC5}·${fmt(M5 * M5, 2)}/2 = ${fmt(PSB5, 0)} W (her biri ${fmt(PSB5 / 2, 0)} W).`,
        `P_t = ${PC5} + ${fmt(PSB5, 0)} = ${fmt(PT5, 0)} W.`,
        `Verim = ${fmt(PSB5, 0)}/${fmt(PT5, 0)} = %${fmt((PSB5 / PT5) * 100, 1)} (formülle: m²/(2 + m²) = ${fmt(M5 * M5, 2)}/${fmt(2 + M5 * M5, 2)}).`,
      ],
      answer: `P_t = ${fmt(PT5, 0)} W, P_yb = ${fmt(PSB5, 0)} W, verim ≈ %${fmt((PSB5 / PT5) * 100, 1)}`,
      verify: [[PSB5 / PT5, (M5 * M5) / (2 + M5 * M5), 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir AM vericisinin anten akımı modülasyonsuzken ${IC6} A, modülasyonlu iken ${fmt(IT6, 2)} A (RMS) ölçülüyor. Modülasyon indeksi kaçtır?`,
      given: [`I_c = ${IC6} A, I_t = ${fmt(IT6, 2)} A`, 'Güç akımın karesiyle orantılı'],
      solution: [
        'P_t/P_c = (I_t/I_c)² = 1 + m²/2 ⇒ m = √(2·((I_t/I_c)² − 1)).',
        `(I_t/I_c)² = (${fmt(IT6, 2)}/${IC6})² = ${fmt((IT6 / IC6) ** 2, 4)}.`,
        `m = √(2·${fmt((IT6 / IC6) ** 2 - 1, 4)}) = ${fmt(M6_BACK, 3)}.`,
      ],
      answer: `m ≈ ${fmt(M6_BACK, 2)}`,
      verify: [[M6_BACK, M6, 0.01]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir alıcının ara frekansı f_c = ${fmt(FC7 / 1000, 0)} kHz, en yüksek ses frekansı ${fmt(FM7 / 1000, 0)} kHz, en büyük modülasyon indeksi ${fmt(M7, 1)}. Zarf dedektörünün RC değeri hangi aralıkta olmalı? R = 10 kΩ için uygun bir C öner.`,
      given: [`f_c = ${fmt(FC7 / 1000, 0)} kHz, f_m = ${fmt(FM7 / 1000, 0)} kHz, m = ${fmt(M7, 1)}`],
      solution: [
        `Alt sınır: RC ≫ 1/f_c = ${fmt((1 / FC7) * 1e6, 2)} µs.`,
        `Üst sınır: RC ≤ √(1 − m²)/(2π f_m m) = ${fmt(Math.sqrt(1 - M7 * M7), 2)}/(2π·${FM7}·${fmt(M7, 1)}) = ${fmt(RCMAX7 * 1e6, 2)} µs.`,
        `Arada bir değer: RC ≈ 10 µs (taşıyıcı periyodunun ≈ ${fmt(10e-6 * FC7, 1)} katı, üst sınırın ≈ ${fmt(10e-6 / RCMAX7, 2)} katı).`,
        'R = 10 kΩ ⇒ C = 10 µs / 10 kΩ = **1 nF**.',
      ],
      answer: `${fmt((1 / FC7) * 1e6, 1)} µs ≪ RC ≤ ${fmt(RCMAX7 * 1e6, 1)} µs; ör. 10 kΩ + 1 nF (10 µs)`,
      verify: [[RCMAX7 * 1e6, 23.873, 0.001]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'v(t) = A_c·[1 + m·cos ω_m t]·sin ω_c t ifadesinin taşıyıcı ve iki yan bandın toplamı olduğunu göster. Sonra 1 Ω’luk yükte ortalama gücü hesaplayarak P_yan bant/P_toplam = m²/(2 + m²) olduğunu türet.',
      solution: [
        'Açılım: v = A_c·sin ω_c t + m·A_c·cos ω_m t·sin ω_c t.',
        'Özdeşlik: sin a·cos b = ½[sin(a + b) + sin(a − b)] ⇒ m·A_c·cos ω_m t·sin ω_c t = (m·A_c/2)·sin(ω_c + ω_m)t + (m·A_c/2)·sin(ω_c − ω_m)t.',
        'Üç sinüsün frekansları farklıdır; ortalama güçleri toplanır (çapraz terimlerin ortalaması sıfır). Genliği A olan sinüsün 1 Ω’daki gücü A²/2.',
        'P_c = A_c²/2; her yan bant (m A_c/2)²/2 = m²A_c²/8; iki yan bant m²A_c²/4 = P_c·m²/2.',
        'P_t = P_c(1 + m²/2) ⇒ P_yb/P_t = (m²/2)/(1 + m²/2) = m²/(2 + m²). m = 1 için 1/3: AM’in güç verimi en çok %33’tür.',
      ],
      answer: 'Üç sinüs: f_c, f_c ± f_m (genlikler A_c, m·A_c/2); P_yb/P_t = m²/(2 + m²).',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `Laboratuvar AM’inde f_c = ${FC9} Hz, f_m = ${FM9} Hz, m = ${fmt(M9, 1)}, A_c = 4 V. R = 10 kΩ’luk bir zarf dedektörü için C’yi seç: iki sınırı hesapla, taşıyıcı dalgacığını tahmin et ve seçimini gerekçelendir.`,
      given: [`f_c = ${FC9} Hz, f_m = ${FM9} Hz, m = ${fmt(M9, 1)}, R = 10 kΩ`, 'Dalgacık tahmini: ΔV ≈ V_tepe / (f_c·RC)'],
      solution: [
        `Alt sınır: 1/f_c = ${fmt((1 / FC9) * 1000, 1)} ms; RC bunun en az ≈ 10 katı olmalı (≥ 5 ms civarı).`,
        `Üst sınır: √(1 − ${fmt(M9 * M9, 2)})/(2π·${FM9}·${fmt(M9, 1)}) = ${fmt(RCMAX9 * 1000, 2)} ms.`,
        `Seçim: C = 0,68 µF ⇒ RC = ${fmt(RC9 * 1000, 1)} ms: taşıyıcı periyodunun ${fmt(RC9 * FC9, 1)} katı, üst sınırın ${fmt(RC9 / RCMAX9, 2)} katı (köşegen kırpılmaya karşı pay).`,
        `Dalgacık (en büyük zarfta, V_tepe = ${fmt(VP9, 0)} V): ΔV ≈ ${fmt(VP9, 0)}/(${FC9}·${fmt(RC9, 4)}) ≈ ${fmt(RIP9, 2)} V. Mesajın tepe-tepe değeri 2·m·A_c = ${fmt(2 * M9 * 4, 0)} V olduğundan bu dalgacık hâlâ görünür; gerekirse dedektörden sonra köşesi ≈ 100–200 Hz olan ikinci bir RC süzgeç eklenir.`,
        'Değerlendirme: iki sınırın hesaplanması, seçilen RC’nin her ikisine göre payı, dalgacık–kırpılma ödünleşiminin açıklanması.',
      ],
      answer: `${fmt((1 / FC9) * 1000, 1)} ms ≪ RC ≤ ${fmt(RCMAX9 * 1000, 1)} ms → ör. C = 0,68 µF (RC = ${fmt(RC9 * 1000, 1)} ms), dalgacık ≈ ${fmt(RIP9, 2)} V`,
      verify: [[RCMAX9 * 1000, 11.027, 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Zarf dedektörü çıkışında 25 Hz’lik mesaj görülüyor ama zarfın inen kısımlarında çıkış zarfı izlemiyor, düz üstel eğriler boyunca iniyor; mesajın tepe-tepe değeri de beklenenin yarısı kadar. RC = 47 ms. Bu gözlemi yorumla ve ne yapılması gerektiğini söyle.',
      solution: [
        'Bu **köşegen kırpılmadır** (diagonal clipping). Kondansatör R üzerinden τ = 47 ms ile boşalıyor; zarf ise bundan hızlı iniyor. Diyot ters kutuplanır, çıkış zarfın üstünde kalır ve kendi üstel eğrisiyle iner.',
        'Sınır: RC ≤ √(1 − m²)/(2π f_m m); m = 0,5, f_m = 25 Hz için ≈ 11 ms. 47 ms bunun dört katı: mesajın inen yarısı bozuluyor, bu yüzden genlik küçülüyor ve dalga biçimi testere dişine benziyor.',
        'Çözüm: C’yi küçültüp RC’yi 2–8 ms aralığına getirmek (ör. 10 kΩ + 0,47 µF). Taşıyıcı dalgacığı biraz artar ama mesaj doğru izlenir.',
      ],
      answer: 'Köşegen kırpılma: RC (47 ms) üst sınırı (≈ 11 ms) aşıyor; C küçültülüp RC 2–8 ms yapılmalı.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Aşırı modülasyon (m > 1) zarf dedektörlü bir alıcıda ve spektrumda hangi sorunlara yol açar? Açıkla.',
      solution: [
        'm > 1’de 1 + m·cos ω_m t bazı anlarda negatif olur: taşıyıcının fazı 180° döner, “zarf” mesajın şeklini değil |1 + m cos ω_m t| şeklini alır.',
        'Zarf dedektörü mutlak değeri izler: mesajın negatif tepeleri katlanmış olarak çıkar — ağır harmonik bozulma.',
        'Verici gerçekte modülasyonu kırpıyorsa (genlik 0’da sınırlı) kırpılma keskin köşeler üretir; bunlar yüksek frekanslı yan bantlar demektir: sinyal kendi bandının dışına taşar, **komşu kanalları bozar** (splatter).',
        'Bu yüzden yayıncılıkta m ≤ 1 tutulur, modülatör önüne sınırlayıcı (limiter) konur.',
      ],
      answer: 'Zarf sıfırı geçer: zarf dedektörü mesajı bozar (katlanma/harmonikler) ve spektrum yayılarak komşu kanallara taşar.',
    },
    {
      kind: 'hesap', diff: 3,
      q: `Bir yan bantta ${PSB12} W bilgi gücü isteniyor. Aynı yan bant gücü için m = 1 AM, DSB-SC ve SSB vericileri toplam kaç watt yaymalıdır?`,
      given: [`Bir yan bant gücü ${PSB12} W, AM için m = 1`],
      solution: [
        `AM (m = 1): her yan bant P_c·m²/4 = P_c/4 ⇒ P_c = ${PC12} W. Toplam = ${PC12} + 2·${PSB12} = ${PT12} W.`,
        `DSB-SC: taşıyıcı yok, iki yan bant: ${2 * PSB12} W.`,
        `SSB: tek yan bant: ${PSB12} W.`,
        `Oranlar ${PT12} : ${2 * PSB12} : ${PSB12} = ${PT12 / PSB12} : 2 : 1. Bedel: DSB-SC/SSB alıcısı eşevreli (taşıyıcısı yeniden üretilmiş) algılama ister.`,
      ],
      answer: `AM ${PT12} W, DSB-SC ${2 * PSB12} W, SSB ${PSB12} W`,
      verify: [[PSB12 / PT12, 1 / 6, 0.0001]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `${FC13} kHz’lik bir taşıyıcı, ${TONES13.join(' kHz ve ')} kHz’lik iki tondan oluşan bir mesajla AM yapılıyor. Spektrumdaki bütün bileşenlerin frekanslarını ve bant genişliğini yaz.`,
      given: [`f_c = ${FC13} kHz, f_m1 = ${TONES13[0]} kHz, f_m2 = ${TONES13[1]} kHz`],
      solution: [
        'AM doğrusal bir işlemdir (mesaj açısından): her ton kendi yan bant çiftini üretir.',
        `Bileşenler: ${LINES13.join(', ')} kHz (taşıyıcı ortada).`,
        `BW = 2·f_m,max = 2·${TONES13[1]} = ${2 * TONES13[1]} kHz (${LINES13[0]}…${LINES13[LINES13.length - 1]} kHz).`,
      ],
      answer: `${LINES13.join(', ')} kHz; BW = ${2 * TONES13[1]} kHz`,
      verify: [[LINES13[LINES13.length - 1] - LINES13[0], 2 * Math.max(...TONES13), 0]],
    },
  ],
};

const kanal = {
  id: 'l32-kanal',
  intro: [
    { h: 'Aynı ortam, birçok verici' },
    { p: '**Frekans bölmeli çoğullamada (FDM)** her verici farklı bir taşıyıcı frekansı ve ona komşu dar bir bant kullanır. Alıcı istediği kanalı bir **bant geçiren süzgeçle** seçer: istenen bandı geçirmeli, komşu kanalları bastırmalıdır. En basit seçici süzgeç seri RLC devresidir; çıkış dirençten alınır.' },
    { formula: 'f₀ = 1 / (2π√(LC))      Q = (1/R_t)·√(L/C) = ω₀L/R_t      BW = f₀ / Q = R_t / (2π·L)', where: 'R_t: döngüdeki toplam direnç (yük + kaynak iç dirençleri + bobin sargısı). Seri devrede BW yalnız R_t ve L’ye bağlıdır: ayar C ile yapılırsa bant genişliği değişmez, Q ise f₀ ile orantılı artar.' },
    { formula: '|H(f)| = 1 / √(1 + Q²·(f/f₀ − f₀/f)²)        bastırma (dB) = −20·log₁₀|H(f_komşu)|', where: 'Rezonanstaki değere göre normalize edilmiş çıkış. f = f₀ ± BW/2’de |H| = 1/√2 (−3 dB).' },
    { h: 'Seçicilik ile bant genişliği ödünleşimi' },
    { p: 'Süzgecin bandı, sinyalin kendi bant genişliğinden (AM için 2·f_m) **dar olamaz**; yoksa yan bantlar ve dolayısıyla mesajın yüksek frekansları kesilir. Ama bant genişledikçe (Q düştükçe) komşu kanal daha az bastırılır. Tek bir rezonans devresinin eteği yumuşaktır; çözüm **kademeli süzgeçler** (n aynı kat: BW_n = BW₁·√(2^(1/n) − 1)) ya da **süperheterodin** alıcıdır.' },
    { h: 'Süperheterodin' },
    { p: 'Gelen istasyon bir yerel osilatörle (LO) karıştırılıp sabit bir **ara frekansa (IF)** indirilir (yayın AM’de 455 kHz). Bütün seçicilik bu sabit frekanstaki, iyi tasarlanmış süzgeçte yapılır; ayar yalnız LO’yu değiştirir. Bedel: f_LO = f_RF + f_IF iken f_RF + 2·f_IF’teki **görüntü frekansı** da aynı IF’e düşer; onu karıştırıcıdan önceki ön seçici süzgeç bastırmalıdır.' },
    { box: 'mistake', text: 'Q’yu yalnız bobin ve kondansatörden hesaplamak: R_t’ye kaynak iç direnci (jeneratör 50 Ω), yük direnci ve bobin sargı direnci de girer. Ayrıca bastırmayı “|H|” diye vermek: dB’ye çevirirken 20·log kullanılır (gerilim oranı).' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'Frekans bölmeli çoğullama (FDM) nedir? Bir radyo alıcısı istediği istasyonu nasıl seçer?',
      solution: [
        'FDM: ortak bir ortam (hava, kablo) frekans eksininde dilimlere bölünür; her verici kendi taşıyıcısının çevresindeki dar bir bandı kullanır ve kanallar arasında koruma aralığı bırakılır.',
        'Alıcıda ayarlanabilir bir bant geçiren süzgeç (ör. LC devresi ya da süperheterodinin IF süzgeci) yalnız istenen kanalı geçirir, komşu kanalları bastırır.',
        'Sonra kanaldaki modülasyon çözülür (ör. zarf dedektörü).',
        'Beklenen noktalar: farklı taşıyıcılar, bant geçiren süzgeç, koruma bandı.',
      ],
      answer: 'Her verici farklı bir frekans bandı kullanır; alıcı bant geçiren süzgeçle istenen bandı seçip diğerlerini bastırır.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `L = ${fmt(L2a * 1000, 0)} mH ve C = ${fmt(C2a * 1e9, 1)} nF’lik seri devrenin rezonans frekansı nedir? Bu frekansta X_L ve X_C kaç Ω’dur?`,
      given: [`L = ${fmt(L2a * 1000, 0)} mH, C = ${fmt(C2a * 1e9, 1)} nF`],
      solution: [
        `f₀ = 1/(2π√(LC)) = 1/(2π√(${fmt(L2a, 3)}·${fmt(C2a * 1e9, 1)}·10⁻⁹)) = ${fmt(F2a / 1000, 2)} kHz.`,
        `X_L = 2πf₀L = ${fmt(TWO_PI * F2a * L2a, 0)} Ω; X_C = 1/(2πf₀C) = ${fmt(1 / (TWO_PI * F2a * C2a), 0)} Ω.`,
        `Rezonansta ikisi eşittir ve ikisi de √(L/C) = ${fmt(Math.sqrt(L2a / C2a), 0)} Ω’dur (karakteristik direnç).`,
      ],
      answer: `f₀ ≈ ${fmt(F2a / 1000, 1)} kHz; X_L = X_C ≈ ${fmt(Math.sqrt(L2a / C2a), 0)} Ω`,
      verify: [[TWO_PI * F2a * L2a, 1 / (TWO_PI * F2a * C2a), 0.0001], [F2a, 33932, 0.001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `FM yayın alıcılarındaki ${fmt(F3a / 1e6, 1)} MHz’lik ara frekans süzgecinin bant genişliği ${fmt(BW3a / 1000, 0)} kHz. Q kaçtır?`,
      given: [`f₀ = ${fmt(F3a / 1e6, 1)} MHz, BW = ${fmt(BW3a / 1000, 0)} kHz`],
      solution: [
        `Q = f₀/BW = ${fmt(F3a / 1000, 0)} kHz / ${fmt(BW3a / 1000, 0)} kHz = ${fmt(F3a / BW3a, 1)}.`,
        'Bant kenarları f₀ ± BW/2 = 10,6…10,8 MHz’de (−3 dB).',
      ],
      answer: `Q = ${fmt(F3a / BW3a, 1)}`,
      verify: [[F3a / BW3a, 53.5, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Laboratuvardaki seri devre: L = 1 H (sargı ${RL4} Ω), C = 0,1 µF, R = ${R4} Ω, iki jeneratörün iç dirençleri 2 × ${GEN_R} Ω. f₀, Q ve BW nedir?`,
      given: [`R_t = ${R4} + 2·${GEN_R} + ${RL4} = ${RT4} Ω`],
      solution: [
        `f₀ = 1/(2π√(1·10⁻⁷)) = ${fmt(F04, 1)} Hz.`,
        `√(L/C) = √(10⁷) = ${fmt(Math.sqrt(L4 / C4), 0)} Ω ⇒ Q = ${fmt(Math.sqrt(L4 / C4), 0)}/${RT4} = ${fmt(Q4, 2)}.`,
        `BW = f₀/Q = ${fmt(F04 / Q4, 1)} Hz (sağlama: R_t/(2πL) = ${RT4}/(2π) = ${fmt(RT4 / TWO_PI, 1)} Hz).`,
      ],
      answer: `f₀ ≈ ${fmt(F04, 0)} Hz, Q ≈ ${fmt(Q4, 2)}, BW ≈ ${fmt(F04 / Q4, 1)} Hz`,
      verify: [[F04 / Q4, RT4 / (TWO_PI * L4), 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Aynı devre ${fmt(F04, 0)} Hz’e ayarlıyken 500 Hz’deki istasyon A’ya göre 1000 Hz’deki istasyon B kaç dB bastırılır?`,
      given: [`f₀ = ${fmt(F04, 1)} Hz, Q = ${fmt(Q4, 2)}`, 'İki istasyon eşit genlikte'],
      solution: [
        `B için: f/f₀ − f₀/f = ${fmt(1000 / F04, 4)} − ${fmt(F04 / 1000, 4)} = ${fmt(1000 / F04 - F04 / 1000, 4)} ⇒ |H(1000)| = ${fmt(hSel(1000, F04, Q4), 4)}.`,
        `A için (f₀’ın hemen yanı): |H(500)| = ${fmt(hSel(500, F04, Q4), 4)}.`,
        `Bastırma = 20·log₁₀(${fmt(hSel(500, F04, Q4), 4)}/${fmt(hSel(1000, F04, Q4), 4)}) = ${fmt(REJ5, 1)} dB.`,
        `Sağlama empedansla: |Z(1000)|/|Z(500)| = ${fmt(zMag(1000, RT4, L4, C4), 0)}/${fmt(zMag(500, RT4, L4, C4), 0)} Ω ⇒ ${fmt(REJ5_Z, 1)} dB.`,
      ],
      answer: `≈ ${fmt(REJ5, 1)} dB`,
      verify: [[REJ5, REJ5_Z, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Aynı bobinle (1 H) alıcıyı 1000 Hz’deki istasyon B’ye ayarlamak için C kaç nF olmalı? Bant genişliği ve Q ne olur (R_t değişmedi)?',
      given: [`L = 1 H, R_t = ${RT4} Ω`],
      solution: [
        `C = 1/((2π·1000)²·L) = ${fmt(C6 * 1e9, 2)} nF.`,
        `BW = R_t/(2πL) = ${fmt(RT4 / TWO_PI, 1)} Hz: C’ye bağlı değil, değişmez.`,
        `Q = f₀/BW = 1000/${fmt(RT4 / TWO_PI, 1)} = ${fmt(1000 / (RT4 / TWO_PI), 2)}: frekans iki katına çıktı, Q da iki katına çıktı. C ise dörtte birine indi (f₀ ∝ 1/√C).`,
      ],
      answer: `C ≈ ${fmt(C6 * 1e9, 1)} nF; BW ≈ ${fmt(RT4 / TWO_PI, 1)} Hz (aynı), Q ≈ ${fmt(1000 / (RT4 / TWO_PI), 1)}`,
      verify: [[f0(L4, C6), 1000, 0.0001], [C6 * 1e9, 25.33, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'İstasyon A, f_m = 50 Hz’lik mesajla AM yayın yapacak (BW ≥ 100 Hz gerekli). Yalnız R’yi değiştirerek bunu sağlayan en küçük R nedir? Standart 560 Ω seçilirse BW ne olur?',
      given: ['L = 1 H, jeneratörler 2 × 50 Ω, sargı 10 Ω'],
      solution: [
        `BW = R_t/(2πL) ≥ 100 Hz ⇒ R_t ≥ 2π·1·100 = ${fmt(RT7MIN, 1)} Ω.`,
        `R ≥ ${fmt(RT7MIN, 1)} − ${2 * GEN_R + RL4} = ${fmt(R7MIN, 1)} Ω.`,
        `R = ${R7} Ω ⇒ R_t = ${R7 + 2 * GEN_R + RL4} Ω, BW = ${fmt(BW7, 1)} Hz, Q = ${fmt(F04 / BW7, 2)}.`,
        'Bant genişledi: yan bantlar geçer ama komşu kanal bastırması azalır.',
      ],
      answer: `R ≥ ${fmt(R7MIN, 0)} Ω; 560 Ω ile BW ≈ ${fmt(BW7, 1)} Hz`,
      verify: [[BW7, 106.63, 0.001]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Seri RLC devresinde çıkış R_t üzerinden alınıyor. Rezonansa göre normalize aktarım fonksiyonunun |H(f)| = 1/√(1 + Q²(f/f₀ − f₀/f)²) olduğunu türet; f = f₀ ± BW/2 civarında |H| = 1/√2 olduğunu göster (Q ≫ 1).',
      solution: [
        'Akım I = V/(R_t + j(ωL − 1/(ωC))). Rezonansta (ω₀ = 1/√(LC)) sanal kısım sıfır, I₀ = V/R_t.',
        'H = I/I₀ = 1/(1 + j(ωL − 1/(ωC))/R_t).',
        'ωL − 1/(ωC) = ω₀L·(ω/ω₀ − ω₀/ω) (çünkü 1/(ωC) = ω₀²L/ω). ω₀L/R_t = Q olduğundan H = 1/(1 + jQ(f/f₀ − f₀/f)) ⇒ |H| = 1/√(1 + Q²(f/f₀ − f₀/f)²).',
        'f = f₀(1 + δ), δ ≪ 1: f/f₀ − f₀/f ≈ 2δ. |H| = 1/√2 için Q·2δ = 1 ⇒ δ = 1/(2Q).',
        '−3 dB noktaları f₀(1 ± 1/(2Q)) ⇒ aralarındaki fark f₀/Q = BW. Ayrıca f₀/Q = R_t/(2πL).',
      ],
      answer: 'H = 1/(1 + jQ(f/f₀ − f₀/f)); −3 dB noktaları f₀ ± f₀/(2Q), yani BW = f₀/Q.',
    },
    {
      kind: 'hesap', diff: 3,
      q: `Bir süperheterodin alıcı ${FRF9} kHz’deki istasyona ayarlı; f_IF = ${FIF9} kHz ve LO üstte. f_LO ve görüntü frekansı nedir? Ön seçicinin Q’su ${Q9} ise görüntü kaç dB bastırılır?`,
      given: [`f_RF = ${FRF9} kHz, f_IF = ${FIF9} kHz, Q_ön = ${Q9}`],
      solution: [
        `f_LO = f_RF + f_IF = ${FLO9} kHz.`,
        `Görüntü: f_LO + f_IF = f_RF + 2·f_IF = ${FIM9} kHz (bu da f_LO ile ${FIF9} kHz fark verir).`,
        `u = ${FIM9}/${FRF9} = ${fmt(U9, 2)}; u − 1/u = ${fmt(U9 - 1 / U9, 4)}; Q·(u − 1/u) = ${fmt(Q9 * (U9 - 1 / U9), 2)}.`,
        `Bastırma = 20·log₁₀√(1 + ${fmt((Q9 * (U9 - 1 / U9)) ** 2, 0)}) = ${fmt(IMG9, 1)} dB.`,
      ],
      answer: `f_LO = ${FLO9} kHz, görüntü ${FIM9} kHz, ≈ ${fmt(IMG9, 1)} dB bastırma`,
      verify: [[IMG9, 20 * Math.log10(Q9 * (U9 - 1 / U9)), 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Alıcı C değiştirilerek 500 Hz’den 1000 Hz’e ayarlandığında osiloskopta istenen istasyonun genliği aynı kalıyor ama komşu istasyonun dalgacığı belirgin biçimde küçülüyor. R ve L değişmedi. Bu gözlemi açıkla.',
      solution: [
        'Rezonansta çıkış gerilimi V·R/R_t’dir; R_t değişmediği için istenen istasyonun genliği aynı kalır.',
        'BW = R_t/(2πL) de değişmez; ama Q = f₀/BW iki katına çıkar. Göreli bant genişliği (BW/f₀) yarıya iner.',
        `Komşu istasyonun göreli uzaklığı iki durumda aynıdır: 500 Hz’e ayarlıyken komşu f/f₀ ≈ 2’de, 1000 Hz’e ayarlıyken f/f₀ = 0,5’te; ikisinde de |f/f₀ − f₀/f| ≈ 1,5. Fark yalnız Q’dan gelir: Q iki katına çıkınca |H(komşu)| ≈ ${fmt(hSel(1000, F04, Q4), 4)} → ${fmt(hSel(500, 1000, 1000 / (RT4 / (TWO_PI * L4))), 4)}, yani ≈ ${fmt(20 * Math.log10(hSel(1000, F04, Q4) / hSel(500, 1000, 1000 / (RT4 / (TWO_PI * L4)))), 1)} dB daha çok bastırma.`,
        'Sonuç: sabit L ve R’li seri devre yüksek frekansta daha seçicidir. Süperheterodin bu bağımlılığı sabit IF ile ortadan kaldırır.',
      ],
      answer: 'R_t ve L sabit: genlik (V·R/R_t) ve BW aynı; Q = f₀/BW iki katına çıktığından komşu kanal daha çok bastırılır.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `${fmt(FA11 / 1000, 0)} kHz’deki bir istasyon (mesaj 1 kHz’e kadar, BW = ${fmt(BW11 / 1000, 0)} kHz gerekli) ${fmt(FB11 / 1000, 0)} kHz’deki komşusundan en az 20 dB ayrılmalı. L = ${fmt(L11 * 1000, 0)} mH’lik seri RLC katlarıyla bir kanal süzgeci tasarla: tek katın yetip yetmediğini göster, gerekirse kademeli çözüm öner ve gerekçelendir.`,
      given: [`L = ${fmt(L11 * 1000, 0)} mH; toplam BW = ${fmt(BW11 / 1000, 0)} kHz`, 'n aynı (tamponlu) kat: BW_n = BW₁·√(2^(1/n) − 1)'],
      solution: [
        `Ayar: C = 1/((2π·${fmt(FA11 / 1000, 0)} kHz)²·L) = ${fmt(C11 * 1e9, 2)} nF.`,
        `Tek kat: R_t = 2πL·BW = ${fmt(RT11, 1)} Ω, Q = ${fmt(S1.Q, 1)}. ${fmt(FB11 / 1000, 0)} kHz’te bastırma = ${fmt(S1.dB, 1)} dB < 20 dB: **yetmez**.`,
        `İki kat: her kat BW₁ = ${fmt(S2.bw1, 0)} Hz (Q = ${fmt(S2.Q, 2)}) olmalı ki toplam ${fmt(BW11, 0)} Hz kalsın. Toplam bastırma = ${fmt(S2.dB, 1)} dB: hâlâ 20 dB’nin altında.`,
        `Üç kat: BW₁ = ${fmt(S3.bw1, 0)} Hz (Q = ${fmt(S3.Q, 2)}), toplam bastırma = ${fmt(S3.dB, 1)} dB ≥ 20 dB: **sağlar**. Katlar arasına tampon (op-amp izleyici) konur ki birbirini yüklemesin; her katın R_t’si 2πL·BW₁ = ${fmt(TWO_PI * L11 * S3.bw1, 0)} Ω.`,
        'Gerekçe: tek rezonans devresinin eteği yumuşaktır; gerekli bant genişliği Q’yu sınırladığı için seçicilik ancak kat sayısı (süzgeç derecesi) artırılarak ya da süperheterodinle (sabit IF’te çok kutuplu süzgeç) kazanılır.',
      ],
      answer: `C ≈ ${fmt(C11 * 1e9, 2)} nF; tek kat ${fmt(S1.dB, 1)} dB, iki kat ${fmt(S2.dB, 1)} dB, üç kat ${fmt(S3.dB, 1)} dB → üç tamponlu kat`,
      verify: [[S1.Q, FA11 / BW11, 0.0001], [S1.dB, 13.27, 0.002]],
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Seri RLC devresinde frekans C ile ayarlanınca bant genişliği değişmez; L ile ayarlanınca değişir. Neden? Bir radyonun ayar elemanı olarak hangisi neden tercih edilir?',
      solution: [
        'BW = R_t/(2πL): yalnız R_t ve L içerir. C değişince f₀ değişir, BW sabit kalır (Q = f₀/BW değişir).',
        'L değişirse BW de 1/L ile değişir: düşük frekansa ayarlarken (L büyürken) bant daralır, mesaj yan bantları kesilebilir.',
        'Ayar kondansatörü (döner plakalı, varikap) mekanik/elektronik olarak kolay değiştirilir ve bant genişliği bütün bantta sabit kalır: istasyonlar arasında ses kalitesi tutarlı olur.',
      ],
      answer: 'BW = R_t/(2πL) C içermez; C ile ayarda bant genişliği sabit kalır, bu yüzden ayar kondansatörü kullanılır.',
    },
    {
      kind: 'hesap', diff: 3,
      q: 'Her birinin −3 dB bant genişliği 100 Hz olan iki özdeş rezonans katı tamponla art arda bağlanıyor. Toplam −3 dB bant genişliği ne olur?',
      given: ['Her kat |H|² = 1/(1 + x²), x = Q(f/f₀ − f₀/f)'],
      solution: [
        'İki kat: |H|² toplamı = 1/(1 + x²)². −3 dB için (1 + x²)² = 2 ⇒ x² = √2 − 1.',
        'Tek katta x = 1 bant kenarıydı; x Q·2δ ile orantılı olduğundan bant genişliği √(√2 − 1) ile çarpılır.',
        `BW_2 = 100·√(√2 − 1) = ${fmt(BW13, 1)} Hz.`,
      ],
      answer: `≈ ${fmt(BW13, 1)} Hz`,
      verify: [[BW13, 100 * Math.sqrt(2 ** 0.5 - 1), 0.0001], [BW13, 64.36, 0.001]],
    },
  ],
};

const pwm = {
  id: 'l32-pwm',
  intro: [
    { h: 'Darbe modülasyonları' },
    { table: { head: ['Tür', 'Mesaj neye yazılır', 'Not'], rows: [['PAM', 'Darbenin genliğine', 'Genlik gürültüsünden doğrudan etkilenir'], ['PWM', 'Darbenin genişliğine (doluluk D)', 'Genlik sınırlanıp yeniden üretilebilir'], ['PPM', 'Darbenin konumuna (zamanına)', 'Darbeler dar, ortalama güç küçük'], ['PCM', 'Örneklerin ikili koduna', 'Sayısal; gürültüye en dayanıklı']] } },
    { h: 'Üçgen taşıyıcı ve karşılaştırıcıyla PWM' },
    { p: 'Mesaj v_m bir karşılaştırıcıda üçgen taşıyıcıyla karşılaştırılır: v_m > üçgen olduğu sürece çıkış HIGH. Üçgen doğrusal olduğu için HIGH süresi v_m ile **doğrusal** artar (doğal örnekleme). Her taşıyıcı periyodu mesajdan bir örnek taşır; bu yüzden f_taşıyıcı > 2·f_m şarttır (uygulamada ≥ 10 kat).' },
    { formula: 'D = (v_m − V_alt) / (V_üst − V_alt)        ⟨v_PWM⟩ = D · V_CC', where: 'V_alt, V_üst: üçgenin sınırları; V_CC: çıkışın HIGH seviyesi. Laboratuvarda üçgen 0,5…4,5 V ve V_CC = 5 V: ⟨v⟩ = 1,25·(v_m − 0,5).' },
    { h: 'Demodülasyon: alçak geçiren süzgeç' },
    { p: 'PWM dalgası = ortalama (D·V, bilgi) + taşıyıcı frekansında ve katlarında harmonikler. Bir alçak geçiren süzgeç harmonikleri bastırıp ortalamayı bırakır: mesaj geri gelir. Süzgecin köşe frekansı mesaj bandının üstünde, taşıyıcının çok altında olmalıdır.' },
    { formula: 'f_m  ≪  f_köşe = 1/(2πRC)  ≪  f_taşıyıcı        ΔV_dalgacık ≈ V_CC·D·(1 − D)·T / (RC)        b_n = (2V/(nπ))·|sin(nπD)|', where: 'T: taşıyıcı periyodu; dalgacık D = 0,5’te en büyüktür (RC ≫ T için). b_n: n. harmoniğin genliği. k. dereceden süzgeç f ≫ f_köşe’de ≈ (f_köşe/f)ᵏ zayıflatır: derece arttıkça dalgacık hızla düşer.' },
    { box: 'mistake', text: 'Dalgacığı azaltmak için RC’yi gelişigüzel büyütmek: köşe frekansı mesaj bandının içine inerse mesajın kendisi de zayıflar ve gecikir. Ödünleşim ancak süzgecin derecesini artırarak ya da taşıyıcı frekansını yükselterek iyileştirilir.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'PAM, PWM, PPM ve PCM’i karşılaştır: her birinde mesaj darbenin hangi özelliğine yazılır?',
      solution: [
        'PAM: darbelerin **genliği** mesajın örnek değeridir; kanal gürültüsü doğrudan genliği, yani bilgiyi bozar.',
        'PWM: darbelerin **genişliği** (doluluk oranı) mesajla değişir; genlik sabit olduğundan alıcı karşılaştırıcıyla darbeyi yeniden temizleyebilir.',
        'PPM: darbelerin **konumu** (bir referans anına göre gecikmesi) mesajla değişir; darbeler dar ve sabit genişlikte.',
        'PCM: örnek değerleri **ikili sayılara** kodlanır; bilgi sembol (0/1) olarak taşınır, eşik kararıyla gürültü büyük ölçüde atılır.',
      ],
      answer: 'PAM → genlik, PWM → genişlik, PPM → konum, PCM → örneğin ikili kodu.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Üçgen taşıyıcı ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V, mesaj ${fmt(VM2p, 1)} V (sabit), çıkış 0/5 V. Doluluk oranı ve süzgeç çıkışının ortalaması nedir?`,
      given: [`V_alt = ${fmt(TRI_LO, 1)} V, V_üst = ${fmt(TRI_LO + TRI_PP, 1)} V, v_m = ${fmt(VM2p, 1)} V, V_CC = 5 V`],
      solution: [
        `D = (${fmt(VM2p, 1)} − ${fmt(TRI_LO, 1)})/${TRI_PP} = ${fmt(D2p, 2)} → %${fmt(D2p * 100, 0)}.`,
        `⟨v⟩ = D·V_CC = ${fmt(D2p * VCC, 2)} V.`,
        `Sağlama: 1,25·(v_m − 0,5) = ${fmt(1.25 * (VM2p - 0.5), 2)} V.`,
      ],
      answer: `D = %${fmt(D2p * 100, 0)}, ⟨v⟩ = ${fmt(D2p * VCC, 1)} V`,
      verify: [[D2p * VCC, 1.25 * (VM2p - 0.5), 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `Aynı modülatörde süzgeç çıkışının ortalaması ${fmt(VOUT3p, 2)} V olsun isteniyor. Mesaj (DC) kaç volt olmalı?`,
      given: [`Üçgen ${fmt(TRI_LO, 1)}…${fmt(TRI_LO + TRI_PP, 1)} V, V_CC = 5 V`],
      solution: [
        `D = ⟨v⟩/V_CC = ${fmt(VOUT3p, 2)}/5 = ${fmt(D3p, 2)}.`,
        `v_m = V_alt + D·(V_üst − V_alt) = ${fmt(TRI_LO, 1)} + ${fmt(D3p, 2)}·${TRI_PP} = ${fmt(VM3p, 2)} V.`,
      ],
      answer: `v_m = ${fmt(VM3p, 1)} V`,
      verify: [[1.25 * (VM3p - 0.5), VOUT3p, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `1 kHz’lik 0/5 V PWM (D = ${fmt(D4p, 2)}) R = 10 kΩ, C = 0,22 µF’lık RC süzgeçten geçiyor. Çıkıştaki tepe-tepe dalgacığı yaklaşık formülle hesapla ve tam üstel çözümle karşılaştır.`,
      given: [`V = 5 V, D = ${fmt(D4p, 2)}, T = 1 ms, RC = ${fmt(RC4p * 1000, 1)} ms`],
      solution: [
        `Yaklaşık: ΔV ≈ V·D(1 − D)·T/RC = 5·${fmt(D4p, 2)}·${fmt(1 - D4p, 2)}·1/${fmt(RC4p * 1000, 1)} = ${fmt(RIP4p, 3)} V.`,
        'Tam çözüm (kararlı durumda HIGH’ta dolma, LOW’da boşalma): ΔV = V·(1 − e^(−DT/τ))·(1 − e^(−(1−D)T/τ)) / (1 − e^(−T/τ)).',
        `Sayısal: ΔV = ${fmt(RIP4p_EX, 3)} V. Fark %${fmt(Math.abs(RIP4p / RIP4p_EX - 1) * 100, 1)}: T/τ = ${fmt(T4p / RC4p, 2)} yeterince küçük olduğu için yaklaşık formül iyidir.`,
        'Yorum: bu dalgacık, 1,25 V’luk ortalamaya göre büyüktür; süzgeç yeterince dar değil.',
      ],
      answer: `≈ ${fmt(RIP4p, 2)} V (tam çözüm ${fmt(RIP4p_EX, 3)} V)`,
      verify: [[RIP4p, RIP4p_EX, 0.02]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Aynı PWM’de (5 V, 1 kHz) dalgacığın her doluluk oranında 0,1 V’u geçmemesi isteniyor. R = 10 kΩ ile en küçük C nedir? Standart bir değer seç ve köşe frekansını bul.',
      given: ['V = 5 V, T = 1 ms, R = 10 kΩ, ΔV ≤ 0,1 V'],
      solution: [
        'En kötü durum D = 0,5: D(1 − D) = 0,25.',
        `RC ≥ 5·0,25·1 ms/0,1 V = ${fmt(RCMIN5p * 1000, 1)} ms ⇒ C ≥ ${fmt(CMIN5p * 1e6, 2)} µF.`,
        `Standart: 1,5 µF ⇒ RC = 15 ms, f_köşe = 1/(2π·15 ms) = ${fmt(FC5p, 1)} Hz.`,
        'Bu süzgeç ancak birkaç Hz’lik mesajları zayıflatmadan geçirir: birinci dereceden süzgeçte dalgacık ile mesaj bandı arasındaki ödünleşim sert.',
      ],
      answer: `C ≥ ${fmt(CMIN5p * 1e6, 2)} µF → 1,5 µF, f_köşe ≈ ${fmt(FC5p, 1)} Hz`,
      verify: [[CMIN5p * 1e6, 1.25, 0.0001], [FC5p, 10.61, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `0/5 V, D = ${fmt(D4p, 2)}, 1 kHz PWM’in temel harmoniğinin (1 kHz) genliği b₁ nedir? R = 10 kΩ, C = 1 µF süzgeçten sonra bu harmoniğin tepe-tepe değeri ne kadar kalır?`,
      given: ['b_n = (2V/(nπ))·|sin(nπD)|', 'f_köşe = 1/(2πRC)'],
      solution: [
        `b₁ = (2·5/π)·sin(π·${fmt(D4p, 2)}) = ${fmt((2 * VCC) / Math.PI, 3)}·${fmt(Math.sin(Math.PI * D4p), 4)} = ${fmt(B1_6, 3)} V (sayısal Fourier tümleviyle ${fmt(B1_6NUM, 3)} V).`,
        `f_köşe = 1/(2π·10 ms) = ${fmt(FC6p, 2)} Hz ⇒ |H(1 kHz)| = 1/√(1 + (1000/${fmt(FC6p, 2)})²) = ${fmt(H6p, 5)}.`,
        `Kalan: 2·b₁·|H| = ${fmt(RIP6p * 1000, 1)} mV tepe-tepe.`,
        `Not: zaman bölgesi formülü (V·D(1 − D)T/RC = ${fmt(((VCC * D4p * (1 - D4p) * 1e-3) / 0.01) * 1000, 1)} mV) biraz daha büyük çıkar, çünkü üçgen biçimli dalgacığa üst harmonikler de katkı verir.`,
      ],
      answer: `b₁ ≈ ${fmt(B1_6, 2)} V; süzgeç sonrası ≈ ${fmt(RIP6p * 1000, 0)} mV tepe-tepe`,
      verify: [[B1_6, B1_6NUM, 0.002]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Üçgen taşıyıcı (V_alt…V_üst) ve karşılaştırıcıyla üretilen PWM’de doluluk oranının D = (v_m − V_alt)/(V_üst − V_alt) olduğunu, süzgeç çıkışının ortalamasının ⟨v⟩ = D·V_CC olduğunu türet. Modülatör + süzgecin “kazancını” (dv_çıkış/dv_m) bul.',
      solution: [
        'Simetrik üçgen bir periyotta V_alt’tan V_üst’e T/2’de doğrusal çıkar, T/2’de iner. v_m sabitken üçgenin v_m’nin altında kaldığı süre her iki yarıda da (v_m − V_alt)/(V_üst − V_alt)·T/2’dir.',
        'Çıkış, v_m > üçgen olduğu sürece HIGH: toplam t_H = (v_m − V_alt)/(V_üst − V_alt)·T ⇒ D = t_H/T = (v_m − V_alt)/(V_üst − V_alt).',
        'Ortalama: ⟨v⟩ = (1/T)∫v dt = (V_CC·t_H + 0·(T − t_H))/T = D·V_CC. İdeal alçak geçiren DC bileşeni (ortalamayı) değiştirmeden geçirir.',
        'Kazanç: d⟨v⟩/dv_m = V_CC/(V_üst − V_alt). Laboratuvarda 5/4 = 1,25 V/V.',
        'Mesaj yavaş değiştiği sürece (f_m ≪ f_taşıyıcı) aynı ilişki anlık olarak geçerlidir: çıkış mesajın ölçeklenmiş ve kaydırılmış kopyasıdır.',
      ],
      answer: 'D = (v_m − V_alt)/(V_üst − V_alt), ⟨v⟩ = D·V_CC, kazanç V_CC/(V_üst − V_alt) = 1,25 V/V.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: '0…3,4 kHz’lik bir ses sinyali 0/5 V PWM ile iletilip ikinci dereceden bir alçak geçirenle geri kazanılacak. Taşıyıcı frekansını ve süzgecin köşe frekansını seç; en kötü durumda kalan taşıyıcı dalgacığını ve ses bandının en üstündeki zayıflamayı hesapla, seçimini gerekçelendir.',
      given: ['İkinci dereceden süzgeç (Butterworth): |H| = 1/√(1 + (f/f_c)⁴)', 'b₁(D = 0,5) = 2V/π'],
      solution: [
        `Taşıyıcı: kuramsal alt sınır 2·3,4 = 6,8 kHz; süzgeç ayrımı için ≈ 10 kat seçilir: **f_s = ${fmt(FS8 / 1000, 0)} kHz**.`,
        `Köşe: ses bandının biraz üstünde, **f_c = ${fmt(FC8 / 1000, 0)} kHz**. 3,4 kHz’te |H| = 1/√(1 + (3,4/5)⁴) = ${fmt(DROOP8, 3)} (${fmt(20 * Math.log10(DROOP8), 2)} dB): kabul edilebilir düşüş.`,
        `Taşıyıcıda zayıflama ≈ (f_c/f_s)² = 1/${fmt(1 / ATT8, 0)}. En kötü b₁ (D = 0,5) = 2·5/π = ${fmt(B1_HALF, 3)} V ⇒ dalgacık ≈ 2·b₁/${fmt(1 / ATT8, 0)} = ${fmt(RIP8 * 1000, 0)} mV tepe-tepe (5 V tam ölçeğe göre ≈ ${fmt(20 * Math.log10(RIP8 / 5), 0)} dB).`,
        'Daha iyisi gerekirse: taşıyıcıyı yükseltmek (80 kHz → dalgacık 4 kat azalır) ya da üçüncü dereceden süzgeç (her kat taşıyıcıda 8 kat daha bastırma). Taşıyıcı ses bandının çok üstünde olduğu için kalan dalgacık zaten duyulmaz; ama sonraki yükselteci zorlamaması için bastırılır (D sınıfı yükselteçlerin çıkış LC süzgeci de bu mantıktadır).',
      ],
      answer: `Ör. f_s = ${fmt(FS8 / 1000, 0)} kHz, f_c = ${fmt(FC8 / 1000, 0)} kHz (2. derece): dalgacık ≈ ${fmt(RIP8 * 1000, 0)} mV tt, 3,4 kHz’te ${fmt(20 * Math.log10(DROOP8), 1)} dB`,
      verify: [[RIP8, (4 * VCC) / Math.PI / 64, 0.0001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Laboratuvarda 1 V genlikli 5 Hz mesaj gönderiliyor; modülatör + süzgecin ideal kazancı 1,25 V/V olduğu hâlde süzgeç çıkışında ≈ 1,22 V genlik ölçülüyor ve üzerinde küçük bir 1 kHz dalgacık var. Karşılaştırıcı çıkışının HIGH seviyesi 5 V yerine 4,9 V. Bu sonuçları yorumla.',
      solution: [
        'Kazanç V_CC/(V_üst − V_alt) ile orantılıdır: çıkış raydan raya tam ulaşmayınca (4,9 V) kazanç ≈ 4,9/4 = 1,225 V/V olur: ölçülen 1,22 V bununla uyumlu.',
        'Osiloskop probunun yükü ve süzgecin 5 Hz’teki çok küçük zayıflaması da birkaç binde birlik pay ekler.',
        'Önemli olan: genlik hatası darbelerin **seviyesinden** gelir, mesaj ise **genişlikte** taşınır. Alıcıda darbe yeniden kesin bir seviyeye getirilirse (ör. lojik kapı, tamponlu referans) bu hata ortadan kalkar.',
        '1 kHz dalgacık, birinci dereceden süzgecin taşıyıcıyı tam bastıramamasıdır; C büyütülerek ya da ikinci kat eklenerek azaltılır.',
      ],
      answer: 'Kazanç çıkışın HIGH seviyesiyle orantılı (4,9/4 ≈ 1,22); dalgacık süzgecin yetersiz bastırmasından. Bilgi genişlikte olduğu için seviye yeniden üretilerek düzeltilebilir.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'PWM ile taşınan bir mesaj, kanalda genlik gürültüsüne uğradığında neden PAM’den daha az bozulur? Hangi gürültü türü PWM’i de bozar?',
      solution: [
        'PAM’de bilgi darbe genliğindedir: genliğe eklenen her gürültü doğrudan mesaja eklenir.',
        'PWM’de bilgi kenarların **zamanındadır**. Alıcı bir karşılaştırıcı/Schmitt tetikleyiciyle darbeyi yeniden üretir; genlik gürültüsü eşiği geçmediği sürece darbe genişliği değişmez.',
        'PWM’i bozan: kenar anlarını kaydıran gürültü — eşik civarındaki gürültü (kenarın eğimi sonlu olduğu için genlik gürültüsü zaman kaymasına dönüşür: Δt = v_n/eğim), seğirme (jitter) ve bant sınırlamasıyla yuvarlanan kenarlar.',
        'Sonuç: dik kenarlar ve histerezisli karar devresi PWM’in gürültü bağışıklığını artırır.',
      ],
      answer: 'Bilgi kenar zamanlamasında: karşılaştırıcı darbeyi yeniden üretir, genlik gürültüsü silinir. Kenarları kaydıran gürültü (eşik civarı, jitter) ise PWM’i de bozar.',
    },
    {
      kind: 'hesap', diff: 3,
      q: 'D = 0,5, 0/5 V, 1 kHz PWM köşe frekansı 100 Hz olan (a) birinci dereceden, (b) ikinci dereceden süzgeçle süzülüyor. Temel harmoniğe göre kalan tepe-tepe dalgacığı tahmin et.',
      given: ['|H| ≈ (f_c/f)ᵏ (f ≫ f_c)', 'b₁ = 2V/π·|sin(πD)|'],
      solution: [
        `b₁ = 2·5/π = ${fmt(B1_HALF, 3)} V.`,
        `(a) k = 1: |H| ≈ 100/1000 = 0,1 (tam değer ${fmt(H11a, 4)}) ⇒ 2·b₁·0,1 = ${fmt(RIP11_1, 3)} V tt.`,
        `(b) k = 2: |H| ≈ 0,01 ⇒ 2·b₁·0,01 = ${fmt(RIP11_2 * 1000, 1)} mV tt.`,
        'Aynı köşe frekansında (aynı mesaj bandında) derece bir artınca dalgacık 10 kat (f_s/f_c kat) düşer.',
      ],
      answer: `(a) ≈ ${fmt(RIP11_1, 2)} V, (b) ≈ ${fmt(RIP11_2 * 1000, 0)} mV tepe-tepe`,
      verify: [[H11a, 0.1, 0.01], [RIP11_1 / RIP11_2, 10, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'PWM taşıyıcısı 1 kHz. Örnekleme teoremine göre iletilebilecek en yüksek mesaj frekansı kuramsal olarak kaç Hz’dir? “Taşıyıcı ≥ 10 × mesaj” pratik kuralıyla kaç Hz?',
      given: ['f_s = 1 kHz (her periyot bir örnek)'],
      solution: [
        'Her taşıyıcı periyodu mesajdan bir örnek taşır: örnekleme frekansı f_s = 1 kHz.',
        `Nyquist: f_m < f_s/2 = ${fmt(1000 / 2, 0)} Hz.`,
        `Pratik: f_m ≤ f_s/10 = ${fmt(1000 / 10, 0)} Hz; aradaki boşluk alçak geçirenin taşıyıcıyı bastırıp mesajı geçirebilmesi (koruma bandı) içindir.`,
      ],
      answer: 'Kuramsal < 500 Hz; pratikte ≈ 100 Hz',
      verify: [[1000 / 2 / (1000 / 10), 5, 0]],
    },
  ],
};

const fsk = {
  id: 'l32-fsk',
  intro: [
    { h: 'Bitleri taşıyıcıya bindirmek' },
    { list: ['**ASK/OOK** (genlik kaydırmalı / aç-kapa): 1 = taşıyıcı var, 0 = yok. En basit; gürültüye ve sönümlemeye duyarlı.', '**FSK** (frekans kaydırmalı): 1 = f_mark, 0 = f_space. Genlik sabit; alıcı iki frekansı ayırt eder.', '**PSK** (faz kaydırmalı): 1 ve 0 taşıyıcının iki fazı (BPSK: 0° / 180°). Aynı E_b/N₀’da en düşük hata, ama eşevreli alıcı gerekir.'] },
    { formula: 'çıkış = veri·mark + veri̅·space   (NAND ile: J = (veri·mark)̅, L = (veri̅·space)̅, çıkış = (J·L)̅)', where: 'Bu, 2’den 1’e çoklayıcının yalnız NAND kapılarıyla yazılışıdır (De Morgan). Laboratuvardaki FSK vericisi böyle kurulmuştur.' },
    { h: 'Eşevresiz (zarf dedektörlü) alıcı' },
    { p: 'Bir **bant geçiren süzgeç** (LC tankı) f_mark’a ayarlanır: mark geldiğinde tank rezonansa girer ve büyük genlik verir, space’i bastırır. Böylece **frekans genliğe** çevrilir. **Zarf dedektörü** (diyot + R_e‖C_e) genliği DC seviyeye çevirir, **karşılaştırıcı** (histerezisli) karar verir. Taşıyıcının fazını bilmeye gerek yoktur; bu yüzden “eşevresiz”dir.' },
    { formula: 't_gecikme ≈ τ·ln(V_H / V_TL)        1/f_c ≪ τ ≪ T_b', where: 'τ = R_e‖R_yük · C_e: zarf süzgecinin zaman sabiti; V_H: mark sırasındaki zarf, V_TL: karşılaştırıcının alt eşiği; T_b = 1/R_b bit süresi. Tankın kurulma süresi (≈ Q/(πf₀)) yükselen kenara ayrıca eklenir.' },
    { h: 'Bit hızı ve bant genişliği' },
    { formula: 'R_s,max = 2B (Nyquist)        R_b = R_s·log₂M        BW_OOK ≈ 2R_b        BW_FSK ≈ |f_mark − f_space| + 2R_b', where: 'B: kanal bant genişliği, M: sembol seviye sayısı. Daha hızlı bit = daha geniş bant = daha hızlı süzgeçler.' },
    { formula: 'eşevresiz FSK: P_b = ½·e^(−E_b/(2N₀))        eşevreli FSK: P_b = Q(√(E_b/N₀))        BPSK: P_b = Q(√(2E_b/N₀))', where: 'E_b/N₀: bit başına enerjinin gürültü spektral yoğunluğuna oranı (doğrusal). Q(x): standart normalin x’ten büyük olma olasılığı.' },
    { box: 'mistake', text: 'Zarf süzgecinin τ’sunu “ne kadar büyükse o kadar temiz” diye seçmek: τ bit süresine yaklaşınca kenarlar gecikir ve bitler birbirine karışır. τ, taşıyıcı periyodunun çok üstünde ama bit süresinin çok altında olmalıdır.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'OOK, FSK ve PSK’yi karşılaştır. Hangisi alıcı tarafında en basit, hangisi gürültüye en dayanıklıdır? Neden?',
      solution: [
        'OOK: taşıyıcıyı aç/kapa. Alıcı yalnız zarfı algılar: en basit. Ama karar eşiği alınan sinyal düzeyine bağlıdır; sönümleme ve gürültü eşiği kaydırır.',
        'FSK: iki frekans; genlik sabit. Alıcı iki süzgecin (ya da bir süzgecin) çıkışlarını karşılaştırır: eşik genliğe daha az bağlıdır; eşevresiz alıcıyla basitçe çözülür.',
        'PSK: iki faz. Aynı E_b/N₀’da en düşük bit hata oranı (sinyal noktaları birbirinin tam tersi), ama alıcı taşıyıcının fazını yeniden üretmek zorundadır (eşevreli algılama).',
        'Özet: basitlik OOK → FSK → PSK; gürültü başarımı ters sırada.',
      ],
      answer: 'En basit alıcı OOK (zarf), en dayanıklı PSK (eşevreli alıcı gerekir); FSK aradadır, eşevresiz çözülebilir ve genlikten bağımsızdır.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Bir FSK alıcısının tankı L = ${fmt(L2f * 1000, 0)} mH ve C = ${fmt(C2f * 1e6, 2)} µF’tan oluşuyor. Tank hangi frekansa ayarlı? Mark tonu bu frekansa ayarlanmalı.`,
      given: [`L = ${fmt(L2f * 1000, 0)} mH, C = ${fmt(C2f * 1e6, 2)} µF`],
      solution: [
        `f₀ = 1/(2π√(LC)) = 1/(2π√(${fmt(L2f, 3)}·${fmt(C2f * 1e6, 2)}·10⁻⁶)) = ${fmt(F2f, 0)} Hz.`,
        `Sağlama: X_L = 2πf₀L = ${fmt(TWO_PI * F2f * L2f, 1)} Ω, X_C = 1/(2πf₀C) = ${fmt(1 / (TWO_PI * F2f * C2f), 1)} Ω (eşit).`,
      ],
      answer: `f₀ ≈ ${fmt(F2f, 0)} Hz`,
      verify: [[TWO_PI * F2f * L2f, 1 / (TWO_PI * F2f * C2f), 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: 'Veri kaynağı 25 Hz’lik kare dalga (1010… dizisi). Bit süresi ve bit hızı nedir?',
      given: ['f_veri = 25 Hz; her yarı periyot bir bit'],
      solution: [
        'Periyot = 1/25 Hz = 40 ms ve iki bit içerir.',
        'T_b = 40/2 = 20 ms.',
        'R_b = 1/T_b = 50 bit/s.',
      ],
      answer: 'T_b = 20 ms, R_b = 50 bit/s',
      verify: [[1 / 0.02, 2 * 25, 0]],
    },
    {
      kind: 'hesap', diff: 2,
      q: '2400 bit/s OOK ve Bell 202 standardındaki FSK (f_mark = 1200 Hz, f_space = 2200 Hz, 1200 bit/s) için yaklaşık bant genişliklerini bul.',
      given: ['BW_OOK ≈ 2R_b', 'BW_FSK ≈ |Δf| + 2R_b'],
      solution: [
        'OOK: 2·2400 = 4800 Hz.',
        'FSK: |2200 − 1200| + 2·1200 = 1000 + 2400 = 3400 Hz.',
        'Bu kaba tahmin 1200 − 1200 = 0 Hz ile 2200 + 1200 = 3400 Hz arasını kapsar; ama enerjinin büyük kısmı 1200 ve 2200 Hz tonlarının çevresinde toplandığından sinyal telefon kanalına (300…3400 Hz) sınırda da olsa sığar.',
      ],
      answer: 'OOK ≈ 4800 Hz, FSK ≈ 3400 Hz',
      verify: [[Math.abs(2200 - 1200) + 2 * 1200, 3400, 0]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Zarf dedektöründe R_e = 47 kΩ, C_e = 0,22 µF ve çıkışı 1 MΩ’luk osiloskop yüklüyor. Mark bitince zarf ${fmt(VH4, 2)} V’tan boşalıyor; karşılaştırıcının alt eşiği ${fmt(VTL4, 3)} V. Düşen kenardaki gecikme kaç ms?`,
      given: ['τ = (R_e ‖ 1 MΩ)·C_e', `V_H = ${fmt(VH4, 2)} V, V_TL = ${fmt(VTL4, 3)} V`],
      solution: [
        `R_e‖1 MΩ = ${fmt(par(RE4, 1e6) / 1000, 2)} kΩ ⇒ τ = ${fmt(par(RE4, 1e6) / 1000, 2)} kΩ·0,22 µF = ${fmt(TAU4 * 1000, 3)} ms.`,
        `v(t) = V_H·e^(−t/τ) = V_TL ⇒ t = τ·ln(V_H/V_TL) = ${fmt(TAU4 * 1000, 3)}·ln(${fmt(VH4 / VTL4, 4)}).`,
        `t = ${fmt(TAU4 * 1000, 3)}·${fmt(Math.log(VH4 / VTL4), 4)} = ${fmt(TD4 * 1000, 2)} ms.`,
        `Bit süresi 50 ms iken bu kabul edilebilir (%${fmt((TD4 / 0.05) * 100, 0)}); 20 ms’lik bitlerde bitleri belirgin biçimde çarpıtır.`,
      ],
      answer: `≈ ${fmt(TD4 * 1000, 1)} ms`,
      verify: [[VH4 * Math.exp(-TD4 / TAU4), VTL4, 0.0001], [TD4 * 1000, 4.42, 0.01]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'Bit hızı 50 bit/s’e çıkarılıyor. τ ≈ T_b/10 kuralıyla C_e kaç nF olmalı (R_e = 47 kΩ, 1 MΩ yük)? Standart 47 nF ile düşen kenar gecikmesi ne olur (aynı V_H ve V_TL)?',
      given: ['T_b = 20 ms', `V_H = ${fmt(VH4, 2)} V, V_TL = ${fmt(VTL4, 3)} V`],
      solution: [
        `τ ≈ 20 ms/10 = 2 ms ⇒ C_e = 2 ms/${fmt(par(RE4, 1e6) / 1000, 2)} kΩ = ${fmt(CE6 * 1e9, 1)} nF.`,
        `47 nF ile τ = ${fmt(TAU6 * 1000, 3)} ms; gecikme = τ·ln(V_H/V_TL) = ${fmt(TD6 * 1000, 3)} ms.`,
        `Alt sınır: taşıyıcı periyodu ≈ 1/1590 Hz ≈ 0,63 ms; τ = ${fmt(TAU6 * 1000, 2)} ms bunun ≈ ${fmt(TAU6 * 1591.5, 1)} katı: dalgacık hâlâ kabul edilebilir.`,
      ],
      answer: `C_e ≈ ${fmt(CE6 * 1e9, 0)} nF → 47 nF; gecikme ≈ ${fmt(TD6 * 1000, 2)} ms`,
      verify: [[CE6 * 1e9, 44.55, 0.002], [TD6 / TD4, 47e-9 / CE4, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: 'B = 3 kHz’lik gürültüsüz bir kanaldan ikili (M = 2), 4 seviyeli ve 16 seviyeli işaretleşmeyle saniyede en çok kaç bit geçer?',
      given: ['Nyquist: R_s = 2B, R_b = 2B·log₂M'],
      solution: [
        'R_s,max = 2·3000 = 6000 sembol/s.',
        'M = 2: 6000·1 = 6 kbit/s; M = 4: 6000·2 = 12 kbit/s; M = 16: 6000·4 = 24 kbit/s.',
        'Seviye sayısını sonsuz artırmayı gürültü engeller: seviyeler birbirine yaklaşınca gürültü onları karıştırır (sınırı Shannon verir, 32.5).',
      ],
      answer: '6, 12 ve 24 kbit/s',
      verify: [[2 * 3000 * Math.log2(16), 24000, 0]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'Laboratuvardaki FSK vericisinde J = (veri·mark)̅, K = veri̅, L = (K·space)̅, çıkış = (J·L)̅. Çıkışın veri·mark + veri̅·space olduğunu Boole cebiriyle göster ve devrenin bir çoklayıcı olduğunu açıkla.',
      solution: [
        'Çıkış = (J·L)̅. De Morgan: (J·L)̅ = J̅ + L̅.',
        'J̅ = ((veri·mark)̅)̅ = veri·mark; L̅ = ((K·space)̅)̅ = K·space = veri̅·space.',
        'Çıkış = veri·mark + veri̅·space.',
        'veri = 1 ⇒ çıkış = mark; veri = 0 ⇒ çıkış = space. Yani 2’den 1’e çoklayıcı (MUX): veri seçme girişi gibi davranır ve iki kare dalgadan birini çıkışa geçirir — FSK dalgası.',
        'K = veri̅ de girişleri birleştirilmiş bir NAND’dır (NAND(x, x) = x̅): bütün devre tek bir CD4011’in dört kapısıyla kurulur.',
      ],
      answer: '(J·L)̅ = J̅ + L̅ = veri·mark + veri̅·space: veri biti mark/space arasında seçim yapan bir 2:1 MUX.',
    },
    {
      kind: 'hesap', diff: 3,
      q: `E_b/N₀ = ${EBN0_9} dB’de eşevresiz FSK, eşevreli FSK ve BPSK’nın bit hata olasılıklarını hesapla.`,
      given: [`E_b/N₀ = ${EBN0_9} dB`, 'P_b (eşevresiz FSK) = ½e^(−E_b/(2N₀)), eşevreli FSK = Q(√(E_b/N₀)), BPSK = Q(√(2E_b/N₀))'],
      solution: [
        `Doğrusal: 10^(${EBN0_9}/10) = ${fmt(G9, 2)}.`,
        `Eşevresiz FSK: ½·e^(−${fmt(G9 / 2, 3)}) = ${sci(PB_NC)}.`,
        `Eşevreli FSK: Q(√${fmt(G9, 2)}) = Q(${fmt(Math.sqrt(G9), 3)}) ≈ ${sci(PB_CF)}.`,
        `BPSK: Q(√${fmt(2 * G9, 2)}) = Q(${fmt(Math.sqrt(2 * G9), 3)}) ≈ ${sci(PB_BP)}.`,
        'Aynı enerjiyle BPSK’nın hata oranı binlerce kat küçük; eşevresiz FSK’nın basitliğinin bedeli birkaç dB’lik ek güçtür.',
      ],
      answer: `Eşevresiz FSK ≈ ${sci(PB_NC)}, eşevreli FSK ≈ ${sci(PB_CF)}, BPSK ≈ ${sci(PB_BP)}`,
      verify: [[-2 * Math.log(2 * PB_NC), G9, 0.0001], [PB_BP, Qasym(Math.sqrt(2 * G9)), 0.01], [PB_CF, Qasym(Math.sqrt(G9)), 0.02]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `1200 bit/s’lik eşevresiz FSK alıcısının gürültü sayısı ${NF10} dB. P_b = 10⁻⁵ için gereken E_b/N₀’ı bul ve alıcının en küçük giriş gücünü (dBm) hesapla.`,
      given: ['P_min (dBm) = −174 + NF + 10·log₁₀R_b + (E_b/N₀)_dB', 'P_b = ½e^(−E_b/(2N₀))'],
      solution: [
        `½e^(−x/2) = 10⁻⁵ ⇒ x = 2·ln(0,5/10⁻⁵) = ${fmt(2 * Math.log(0.5 / 1e-5), 2)} ⇒ ${fmt(EBN0_10, 2)} dB.`,
        `10·log₁₀(${RB10}) = ${fmt(10 * Math.log10(RB10), 2)} dB.`,
        `P_min = −174 + ${NF10} + ${fmt(10 * Math.log10(RB10), 2)} + ${fmt(EBN0_10, 2)} = ${fmt(PMIN10, 1)} dBm.`,
        `≈ ${sci(10 ** (PMIN10 / 10) / 1000, 1)} W. Vericinin gücü ve yol kaybı bununla karşılaştırılarak bağlantı payı bulunur.`,
      ],
      answer: `E_b/N₀ ≈ ${fmt(EBN0_10, 1)} dB, P_min ≈ ${fmt(PMIN10, 1)} dBm`,
      verify: [[0.5 * Math.exp(-fromDb(EBN0_10) / 2), 1e-5, 0.0001], [PMIN10, -123.86, 0.001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'FSK alıcısında osiloskop, çıkışın düşen kenarının veriden ≈ 4,4 ms, yükselen kenarının ise ≈ 8–9 ms geç geldiğini gösteriyor (bit süresi 50 ms). Bu iki gecikmenin farkını ve sonuçlarını yorumla.',
      solution: [
        'Düşen kenar: mark bitince zarf yalnız R_e‖C_e üzerinden boşalır; gecikme τ·ln(V_H/V_TL) ≈ 4,4 ms.',
        'Yükselen kenar: önce LC tankı rezonansta genliğini kurmalıdır (≈ Q/(πf₀) zaman sabitiyle), sonra zarf kondansatörü dolar ve zarf, üst eşiğe ulaşmalıdır. Üst eşik zarfın son değerine yakın (≈ %85) olduğu için yavaşlayan üstel yaklaşımın sonuna denk gelir: gecikme uzar.',
        'Sonuç: çıkışta mark (1) bitleri ≈ 4–5 ms **kısalır**, space (0) bitleri uzar: “doluluk bozulması”. 50 ms’lik bitlerde örnekleme ortadan yapılırsa sorun yok; bit hızı arttıkça bu asimetri bit süresine yaklaşır ve hatalara yol açar.',
        'İyileştirme: τ’yu bit hızına göre küçültmek, eşikleri zarfın ortasına yaklaştırmak, tankın Q’sunu bit hızına uygun seçmek.',
      ],
      answer: 'Düşüşte yalnız zarf boşalması, yükselişte tankın kurulması + zarfın yüksek eşiğe tırmanması var; bu asimetri bitleri çarpıtır, bit hızı artınca hataya dönüşür.',
    },
    {
      kind: 'tasarim', diff: 3,
      q: `f_mark = ${fmt(FM12 / 1000, 0)} kHz, f_space = ${fmt(FS12 / 1000, 0)} kHz, 100 bit/s’lik bir FSK sinyali için eşevresiz alıcı tasarla: L = 100 mH ile tank kondansatörünü, tankın Q’su için üst sınırı (ve bunu sağlayan seri direnci), space bastırmasını ve zarf süzgecini (R_e = 47 kΩ) belirle; gerekçelendir.`,
      given: ['Paralel LC tankı seri R_s üzerinden sürülüyor: Q ≈ R_s/(ω₀L)', 'Tankın bandı en az ≈ 2R_b olmalı (kurulma süresi bit süresinden kısa)'],
      solution: [
        `Tank: C = 1/((2π·${FM12})²·0,1) = ${fmt(C12 * 1e9, 1)} nF (standart 68 nF’a yakın; ya da 47 nF + 15 nF + ayar).`,
        `Bant: BW ≥ 2R_b = 200 Hz ⇒ Q ≤ ${FM12}/200 = ${Q12}. Q ≈ R_s/(ω₀L) ⇒ R_s ≤ ${Q12}·2π·${FM12}·0,1 = ${fmt(RS12 / 1000, 2)} kΩ → **R_s = 10 kΩ** (Q ≈ ${fmt(10e3 / (TWO_PI * FM12 * 0.1), 1)}).`,
        `Space bastırması (seçilen Q ≈ ${fmt(Q12R, 2)}, f/f₀ = 0,5): |H| = 1/√(1 + Q²·(0,5 − 2)²) ⇒ ${fmt(-SREJ12R, 1)} dB (Q = ${Q12} sınırında ${fmt(-SREJ12, 1)} dB): space zarfı mark’ınkinin ≈ ${fmt(10 ** (SREJ12R / 20), 2)} katı kalır.`,
        `Zarf: 1/f_mark = 0,5 ms ≪ τ ≪ T_b = 10 ms ⇒ τ ≈ 2 ms. C_e = 2 ms/47 kΩ = ${fmt(CE12 * 1e9, 1)} nF → 47 nF (τ ≈ 2,2 ms).`,
        'Karar: histerezisli karşılaştırıcı, eşikler mark ve space zarflarının arasında (ör. mark zarfının %30 ve %60’ı). Gerekçe: Q bit hızını, τ hem taşıyıcı dalgacığını hem kenar gecikmesini, histerezis gürültüde çoklu geçişleri belirler.',
      ],
      answer: `C ≈ ${fmt(C12 * 1e9, 0)} nF, Q ≤ ${Q12} (R_s ≈ 10 kΩ), space ≈ ${fmt(-SREJ12R, 0)} dB bastırılır, C_e ≈ 47 nF`,
      verify: [[f0(L12, C12), FM12, 0.0001], [-SREJ12, 23.54, 0.002], [-SREJ12R, 10 * Math.log10(1 + (Q12R * 1.5) ** 2), 0.001]],
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Eşevresiz (zarf dedektörlü) FSK alıcısı eşevreli alıcıdan neden daha basittir? Bu basitliğin bedeli nedir?',
      solution: [
        'Eşevreli alıcı, gelen taşıyıcının frekansını **ve fazını** yerel bir osilatörle (PLL, Costas döngüsü) yeniden üretip sinyali onunla çarpar; kilitlenme, faz izleme gerektirir.',
        'Eşevresiz alıcı yalnız her tondaki **enerjiyi/zarfı** ölçer: süzgeç + diyot + RC + karşılaştırıcı. Faz bilgisi gerekmez; frekans kaymalarına ve faz atlamalarına toleranslıdır.',
        'Bedel: zarf dedektörü gürültünün faz bileşenini de enerjiye katar; aynı hata oranı için ≈ 1–3 dB daha fazla E_b/N₀ gerekir. Ayrıca zarf süzgeci kenar gecikmesi ekler.',
      ],
      answer: 'Faz bilgisine (PLL’e) gerek yok, yalnız zarf ölçülür; bedeli aynı hata oranı için birkaç dB daha fazla sinyal gücü.',
    },
  ],
};

const gurultu = {
  id: 'l32-gurultu',
  intro: [
    { h: 'Gürültü ve SNR' },
    { p: 'Her alıcı, sinyalle birlikte **gürültü** de alır: dirençlerdeki elektronların ısıl hareketi (Johnson gürültüsü), yarıiletkenlerdeki saçma gürültüsü, dışarıdan gelen girişim (şebeke uğultusu, komşu kanallar). Haberleşmenin kalitesini sinyal gücünün gürültü gücüne oranı belirler.' },
    { formula: 'SNR = P_s / P_n = (V_s,rms / V_n,rms)²        SNR_dB = 10·log₁₀(P_s/P_n) = 20·log₁₀(V_s/V_n)        V_n,rms = √(4kTRB)', where: 'k = 1,38·10⁻²³ J/K (Boltzmann), T: mutlak sıcaklık (K), R: direnç (Ω), B: bant genişliği (Hz). Gürültü gücü bant genişliğiyle orantılıdır: süzgeç bandını gereğinden geniş tutmak SNR’yi düşürür.' },
    { h: 'Shannon kapasitesi' },
    { formula: 'C = B · log₂(1 + SNR)   [bit/s]', where: 'SNR doğrusal oran (dB değil!). C’nin altındaki her hızda uygun kodlamayla hata olasılığı istenildiği kadar küçültülebilir; üstünde hiçbir yöntemle hatasız iletim olmaz. Yüksek SNR’de her +3 dB, hertz başına ≈ 1 bit/s ekler; düşük SNR’de C ≈ B·SNR/ln2.' },
    { h: 'Karar devresinde histerezis' },
    { p: 'Gürültülü bir sinyal tek bir eşikten geçerken gürültü onu eşiğin iki yanına defalarca taşır: çıkışta fazladan darbeler oluşur. **Pozitif geri besleme** (R_f) iki eşik yaratır: çıkış HIGH olunca eşik aşağı, LOW olunca yukarı kayar (Schmitt tetikleyici).' },
    { formula: 'ΔV_H = V_TH − V_TL ≈ V_CC · R_in / (R_in + R_f)        koşul: ΔV_H > V_gürültü,tepe-tepe', where: 'Eşiklerin tam değeri devreye bağlıdır (ör. evirmeyen karşılaştırıcıda girişe göre V_CC·R_in/R_f). Bedel: karar anı gecikir; ΔV_H’den küçük sinyaller algılanmaz.' },
    { h: 'Hata sezme ve düzeltme' },
    { list: ['**Çift eşlik biti**: veri bitlerinin ÖZEL VEYA’sı; tek sayıda bit hatasını sezer, çift sayıdaki hatayı göremez, düzeltemez.', '**Hamming(7,4)**: 4 veri + 3 eşlik biti; sendrom hatalı bitin konumunu verir: tek bit hatayı düzeltir.', '**CRC**: polinom bölmesine dayanır; patlama (ardışık) hatalarını çok yüksek olasılıkla sezer.', '**Friis**: F_top = F₁ + (F₂ − 1)/G₁ + …: alıcının gürültüsünü ilk kat belirler; bu yüzden antenin hemen arkasına düşük gürültülü yükselteç (LNA) konur.'] },
    { box: 'mistake', text: 'Shannon formülüne SNR’yi dB olarak koymak: 30 dB değil, 1000 yazılır. Bir de “eşlik biti hatayı düzeltir” sanmak: yalnız sezer; ve iki bit hata olursa hiç fark etmez.' },
  ],
  questions: [
    {
      kind: 'kavram', diff: 1,
      q: 'SNR nedir? Neden çoğunlukla desibel (dB) ile ifade edilir? Gerilim oranında neden 20·log, güç oranında 10·log kullanılır?',
      solution: [
        'SNR, sinyal gücünün gürültü gücüne oranıdır; alınan bilginin ne kadar “temiz” olduğunu ölçer.',
        'Haberleşmede oranlar çok geniş bir aralığa yayılır (10⁰…10¹²): logaritmik ölçek bunları küçük sayılarla yazar ve art arda katların kazanç/kayıplarını çarpma yerine toplama ile hesaplatır.',
        'dB tanımı güç oranı içindir: 10·log₁₀(P₁/P₂). Aynı dirençte güç gerilimin karesiyle orantılı: 10·log₁₀(V₁²/V₂²) = 20·log₁₀(V₁/V₂).',
      ],
      answer: 'SNR = P_s/P_n; dB geniş aralığı sıkıştırır ve çarpımı toplamaya çevirir. Güç ∝ V² olduğundan gerilimde 20·log kullanılır.',
    },
    {
      kind: 'hesap', diff: 1,
      q: `Bir alıcı çıkışında sinyal ${fmt(VS2, 1)} V RMS, gürültü ${fmt(VN2 * 1000, 0)} mV RMS. SNR doğrusal güç oranı ve dB olarak nedir?`,
      given: [`V_s = ${fmt(VS2, 1)} V, V_n = ${fmt(VN2 * 1000, 0)} mV (RMS)`],
      solution: [
        `Gerilim oranı: ${fmt(VS2, 1)}/${fmt(VN2, 3)} = ${fmt(VS2 / VN2, 0)}.`,
        `Güç oranı: ${fmt(VS2 / VN2, 0)}² = ${fmt((VS2 / VN2) ** 2, 0)}.`,
        `SNR_dB = 20·log₁₀(${fmt(VS2 / VN2, 0)}) = ${fmt(SNR2, 2)} dB (= 10·log₁₀(${fmt((VS2 / VN2) ** 2, 0)})).`,
      ],
      answer: `SNR = ${fmt((VS2 / VN2) ** 2, 0)} ≈ ${fmt(SNR2, 1)} dB`,
      verify: [[SNR2, 10 * Math.log10((VS2 / VN2) ** 2), 0.0001]],
    },
    {
      kind: 'hesap', diff: 1,
      q: `${fmt(R3n / 1e6, 0)} MΩ’luk bir direncin ${T3n} K’de ${fmt(B3n / 1000, 0)} kHz bantta ürettiği ısıl gürültü gerilimi (RMS) nedir?`,
      given: [`R = ${fmt(R3n / 1e6, 0)} MΩ, T = ${T3n} K, B = ${fmt(B3n / 1000, 0)} kHz, k = 1,38·10⁻²³ J/K`],
      solution: [
        `V_n = √(4kTRB) = √(4·1,38·10⁻²³·${T3n}·10⁶·${fmt(B3n, 0)}).`,
        `V_n = √(${sci(VN3 ** 2)}) = ${fmt(VN3 * 1e6, 1)} µV.`,
        `Sağlama: spektral yoğunluk √(4kTR) = ${fmt(DENS3 * 1e9, 1)} nV/√Hz; × √B = × ${fmt(Math.sqrt(B3n), 1)} ⇒ ${fmt(DENS3 * Math.sqrt(B3n) * 1e6, 1)} µV.`,
      ],
      answer: `≈ ${fmt(VN3 * 1e6, 1)} µV RMS`,
      verify: [[VN3, DENS3 * Math.sqrt(B3n), 0.0001], [VN3 * 1e6, 18.2, 0.003]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Bir kablosuz kanalın bant genişliği ${fmt(B4n / 1e6, 0)} MHz, SNR’si ${SNR4n} dB. Shannon kapasitesi nedir?`,
      given: [`B = ${fmt(B4n / 1e6, 0)} MHz, SNR = ${SNR4n} dB`],
      solution: [
        `SNR (doğrusal) = 10^(${SNR4n}/10) = ${fmt(fromDb(SNR4n), 1)}.`,
        `log₂(1 + ${fmt(fromDb(SNR4n), 1)}) = ${fmt(Math.log2(1 + fromDb(SNR4n)), 3)}.`,
        `C = ${fmt(B4n / 1e6, 0)} MHz · ${fmt(Math.log2(1 + fromDb(SNR4n)), 3)} = ${fmt(C4n / 1e6, 1)} Mbit/s.`,
      ],
      answer: `≈ ${fmt(C4n / 1e6, 0)} Mbit/s`,
      verify: [[C4n, (B4n * Math.log(1 + fromDb(SNR4n))) / Math.LN2, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `${fmt(B5n / 1000, 0)} kHz’lik bir kanaldan ${fmt(C5n / 1e6, 0)} Mbit/s aktarılmak isteniyor. Kuramsal olarak gereken en küçük SNR (doğrusal ve dB) nedir?`,
      given: [`C = ${fmt(C5n / 1e6, 0)} Mbit/s, B = ${fmt(B5n / 1000, 0)} kHz`],
      solution: [
        `C/B = ${fmt(C5n / B5n, 0)} bit/s/Hz ⇒ 1 + SNR = 2^${fmt(C5n / B5n, 0)} = ${fmt(2 ** (C5n / B5n), 0)}.`,
        `SNR = ${fmt(SNR5n, 0)} ⇒ ${fmt(db(SNR5n), 2)} dB.`,
        'Gerçek sistemler Shannon sınırına birkaç dB yaklaşabilir; pratikte daha yüksek SNR gerekir.',
      ],
      answer: `SNR ≥ ${fmt(SNR5n, 0)} ≈ ${fmt(db(SNR5n), 1)} dB`,
      verify: [[B5n * Math.log2(1 + SNR5n), C5n, 0.0001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `Histerezisli karşılaştırıcıda R_in = ${fmt(RIN / 1000, 0)} kΩ, R_f = ${fmt(RF6 / 1000, 0)} kΩ, V_CC = 5 V. Yaklaşık histerezis ΔV_H nedir? Gürültü ${fmt(NOISE6, 1)} V tepe-tepe olsaydı R_f en çok kaç kΩ olabilirdi?`,
      given: ['ΔV_H ≈ V_CC·R_in/(R_in + R_f)'],
      solution: [
        `ΔV_H ≈ 5·${fmt(RIN / 1000, 0)}/(${fmt(RIN / 1000, 0)} + ${fmt(RF6 / 1000, 0)}) = ${fmt(DVH6, 3)} V.`,
        `Koşul ΔV_H ≥ ${fmt(NOISE6, 1)} V: 5·10/(10 + R_f) ≥ ${fmt(NOISE6, 1)} ⇒ R_f ≤ 10·(5/${fmt(NOISE6, 1)} − 1) = ${fmt(RFMAX6 / 1000, 1)} kΩ.`,
        'Standart değer olarak 68 kΩ (ya da güvenli tarafta 47 kΩ) seçilir.',
      ],
      answer: `ΔV_H ≈ ${fmt(DVH6, 2)} V; R_f ≤ ${fmt(RFMAX6 / 1000, 1)} kΩ`,
      verify: [[(VCC * RIN) / (RIN + RFMAX6), NOISE6, 0.0001], [DVH6, 0.877, 0.001]],
    },
    {
      kind: 'hesap', diff: 2,
      q: `${hex2(B7)} baytı çift eşlik biriyle gönderiliyor. Eşlik biti nedir? Kanal ${hex2(ERR7)} maskesindeki bitleri çevirirse alıcı hatayı sezer mi?`,
      given: [`${hex2(B7)} = ${bin8(B7)}`, `Hata maskesi ${hex2(ERR7)} = ${bin8(ERR7)}`],
      solution: [
        `${hex2(B7)}’de ${ones(B7)} tane 1 var ⇒ eşlik biti ${P7} (toplam ${ones(B7) + P7}, çift).`,
        `Alınan: ${bin8(B7)} ⊕ ${bin8(ERR7)} = ${bin8(B7 ^ ERR7)} → ${ones(B7 ^ ERR7)} tane 1 ⇒ alıcının hesapladığı eşlik ${ones(B7 ^ ERR7) % 2}.`,
        `Gönderilen eşlik ${P7} ile ${ones(B7 ^ ERR7) % 2 === P7 ? 'aynı: hata **sezilmez**' : 'farklı: hata sezilir'}. Maskede ${ones(ERR7)} bit var (çift sayıda hata).`,
      ],
      answer: `Eşlik biti ${P7}; ${ones(ERR7)} bitlik hata sezilmez`,
      verify: [[ones(B7 ^ ERR7) % 2, P7, 0], [ones(B7), 5, 0]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Hamming(7,4) ile d₁d₂d₃d₄ = ${D8.join('')} kodlanıyor. Kod sözcüğünü (p₁ p₂ d₁ p₄ d₂ d₃ d₄) bul. Kanalda ${ERRPOS8}. bit bozulursa alıcı sendromu nasıl hesaplar ve hatayı nasıl düzeltir?`,
      given: ['p₁ = d₁⊕d₂⊕d₄, p₂ = d₁⊕d₃⊕d₄, p₄ = d₂⊕d₃⊕d₄', 'Sendrom: s₁ konumlar 1,3,5,7; s₂ konumlar 2,3,6,7; s₄ konumlar 4,5,6,7'],
      solution: [
        `p₁ = ${d1}⊕${d2}⊕${d4} = ${p1}; p₂ = ${d1}⊕${d3}⊕${d4} = ${p2}; p₄ = ${d2}⊕${d3}⊕${d4} = ${p4}.`,
        `Kod sözcüğü: ${CW8.join(' ')}.`,
        `Alınan (${ERRPOS8}. bit çevrik): ${RX8.join(' ')}.`,
        `s₁ = ${s1}, s₂ = ${s2}, s₄ = ${s4} ⇒ (s₄ s₂ s₁) = ${s4}${s2}${s1}₂ = ${SYN8}: hata ${SYN8}. konumda.`,
        `${SYN8}. bit çevrilerek ${CW8.join(' ')} geri kazanılır; veri ${D8.join('')}.`,
      ],
      answer: `Kod sözcüğü ${CW8.join('')}; sendrom ${SYN8} → ${SYN8}. bit düzeltilir`,
      verify: [[SYN8, ERRPOS8, 0]],
    },
    {
      kind: 'hesap', diff: 3,
      q: `Bir alıcı zinciri: ${ST9.map((s) => `${s.n} (NF = ${s.nf} dB, G = ${fmt(s.g, 0)} dB)`).join(', ')}. Friis formülüyle toplam gürültü sayısını bul.`,
      given: ['F_top = F₁ + (F₂ − 1)/G₁ + (F₃ − 1)/(G₁G₂); hepsi doğrusal'],
      solution: [
        `Doğrusal: F₁ = ${fmt(fromDb(ST9[0].nf), 3)}, G₁ = ${fmt(fromDb(ST9[0].g), 2)}; F₂ = ${fmt(fromDb(ST9[1].nf), 3)}, G₂ = ${fmt(fromDb(ST9[1].g), 4)}; F₃ = ${fmt(fromDb(ST9[2].nf), 3)}.`,
        `F_top = ${fmt(fromDb(ST9[0].nf), 3)} + ${fmt(fromDb(ST9[1].nf) - 1, 3)}/${fmt(fromDb(ST9[0].g), 2)} + ${fmt(fromDb(ST9[2].nf) - 1, 3)}/(${fmt(fromDb(ST9[0].g), 2)}·${fmt(fromDb(ST9[1].g), 4)}) = ${fmt(F9, 4)}.`,
        `NF_top = 10·log₁₀(${fmt(F9, 4)}) = ${fmt(db(F9), 2)} dB.`,
        `Sağlama (eşdeğer gürültü sıcaklığıyla): T_e = Σ T_i/ΠG = ${fmt(TE9, 1)} K ⇒ F = 1 + T_e/290 = ${fmt(1 + TE9 / 290, 4)}.`,
        `Yorum: fazla gürültü F − 1 = ${fmt(F9 - 1, 3)}; bunun ${fmt(fromDb(ST9[0].nf) - 1, 3)}’ü (≈ %${fmt(((fromDb(ST9[0].nf) - 1) / (F9 - 1)) * 100, 0)}) LNA’dan gelir: en büyük tek katkı. Karıştırıcının 8 dB’si (F₂ − 1 = ${fmt(fromDb(ST9[1].nf) - 1, 2)}) LNA kazancına bölünerek ${fmt((fromDb(ST9[1].nf) - 1) / fromDb(ST9[0].g), 3)}’e iner.`,
      ],
      answer: `F ≈ ${fmt(F9, 3)} → NF ≈ ${fmt(db(F9), 2)} dB`,
      verify: [[F9, 1 + TE9 / 290, 0.0001]],
    },
    {
      kind: 'turetme', diff: 3,
      q: 'C = B·log₂(1 + SNR) formülünden yola çıkarak (a) yüksek SNR’de her 3 dB artışın hertz başına ≈ 1 bit/s eklediğini, (b) bant genişliği sınırsız büyütülürse güvenilir iletim için E_b/N₀ ≥ ln 2 (≈ −1,59 dB) gerektiğini göster.',
      solution: [
        '(a) SNR ≫ 1: log₂(1 + SNR) ≈ log₂SNR = SNR_dB/(10·log₁₀2) = SNR_dB/3,01. SNR_dB 3 dB artınca C/B ≈ 1 artar.',
        '(b) Sinyal gücü P = E_b·R_b, gürültü gücü N₀·B ⇒ SNR = (E_b/N₀)·(R_b/B). R_b = C sınırında: C/B = log₂(1 + (E_b/N₀)·(C/B)).',
        'η = C/B (spektral verim) dersek E_b/N₀ = (2^η − 1)/η.',
        'B → ∞ iken η → 0: (2^η − 1)/η → ln 2 (L’Hôpital ya da 2^η ≈ 1 + η·ln2).',
        `E_b/N₀ ≥ ln 2 = ${fmt(Math.log(2), 4)} ⇒ ${fmt(EBN0_MIN, 2)} dB: “Shannon sınırı”. Bundan düşük bit enerjisiyle hiçbir kodlama hatasız iletim sağlayamaz.`,
      ],
      answer: `(a) C/B ≈ SNR_dB/3,01; (b) E_b/N₀ ≥ ln 2 ≈ ${fmt(EBN0_MIN, 2)} dB`,
      verify: [[EBN0_MIN, -1.592, 0.001]],
    },
    {
      kind: 'tasarim', diff: 3,
      q: `2,5 V ± 1,5 V salınan bir veri sinyaline ${fmt(0.4, 1)} V tepe genlikli gürültü binmiş. LM393 karşılaştırıcısıyla (− giriş 2,5 V, sinyal R_in = ${fmt(RIN / 1000, 0)} kΩ üzerinden + girişe, R_f çıkıştan + girişe, çıkış 0/5 V) temiz bir dijital çıkış tasarla: R_f’yi seç, iki eşiği tam olarak hesapla ve tasarımın sınırlarını gerekçelendir.`,
      given: ['Gürültü tepe-tepe 0,8 V', 'Sinyal 1…4 V arası', 'Çıkış (pull-up’lı) 0 V ya da 5 V'],
      solution: [
        'Koşullar: histerezis gürültünün tepe-tepe değerinden büyük (ΔV > 0,8 V) ve iki eşik de sinyalin ulaştığı aralıkta (1…4 V) kalmalı; aksi hâlde çıkış hiç değişmez.',
        `Seçim: R_f = ${fmt(RF6 / 1000, 0)} kΩ. + girişteki gerilim: V₊ = (V_in·R_f + V_out·R_in)/(R_in + R_f). Geçiş V₊ = 2,5 V’ta olur.`,
        `Çıkış LOW (0 V) iken yükselen eşik: V_in·R_f/(R_in + R_f) = 2,5 ⇒ V_TH = 2,5·(1 + R_in/R_f) = ${fmt(VTH11, 3)} V.`,
        `Çıkış HIGH (5 V) iken düşen eşik: V_TL = (2,5·(R_in + R_f) − 5·R_in)/R_f = ${fmt(VTL11, 3)} V.`,
        `ΔV = ${fmt(VTH11 - VTL11, 3)} V = 5·R_in/R_f > 0,8 V ✓; eşikler 1…4 V içinde, sinyalin tepelerinden ≈ ${fmt(4 - VTH11, 2)} V pay ✓. R_f küçültülürse eşikler sinyal aralığının dışına taşar (ör. R_f = 15 kΩ’da ΔV ≈ 3,3 V); büyütülürse gürültü yeniden çoklu geçiş üretir.`,
      ],
      answer: `R_f = ${fmt(RF6 / 1000, 0)} kΩ: V_TH ≈ ${fmt(VTH11, 2)} V, V_TL ≈ ${fmt(VTL11, 2)} V, ΔV ≈ ${fmt(VTH11 - VTL11, 2)} V`,
      verify: [[VTH11 - VTL11, (VCC * RIN) / RF6, 0.0001]],
    },
    {
      kind: 'yorum', diff: 2,
      q: 'Histerezissiz bir karşılaştırıcının çıkışında 50 Hz’lik bir veri sinyali için 100 ms’de 5 yerine 23 yükselen kenar sayılıyor. R_f 1 MΩ’dan 47 kΩ’a indirilince sayı tam 5 oluyor; 10 kΩ’a indirilince çıkış hiç değişmiyor. Gözlemleri yorumla.',
      solution: [
        '1 MΩ: histerezis ≈ 5·10/1010 ≈ 0,05 V, gürültünün tepe-tepe değerinin (0,8 V) çok altında. Sinyal eşikten geçerken gürültü onu eşiğin iki yanına birkaç kez taşıyor: her geçişte fazladan darbeler → 23 kenar.',
        '47 kΩ: ΔV ≈ 0,9–1,06 V > 0,8 V. Çıkış bir kez değişince eşik gürültünün erişemeyeceği kadar kayıyor: periyot başına tek geçiş → 5 kenar.',
        '10 kΩ: ΔV ≈ 5·10/10 = 5 V (eşikler ≈ 0 V ve 5 V): sinyal (1…4 V) hiçbir eşiğe ulaşamıyor; çıkış ilk durumunda takılı kalıyor.',
        'Sonuç: histerezis gürültüden büyük ama sinyal salınımından küçük olmalı.',
      ],
      answer: 'Az histerezis → gürültü çoklu geçiş üretir; uygun histerezis → temiz 5 darbe; aşırı histerezis → eşikler sinyalin dışına çıkar, çıkış değişmez.',
    },
    {
      kind: 'kavram', diff: 2,
      q: 'Tek bir çift eşlik biti hangi hataları sezer, hangilerini kaçırır? Neden hatayı düzeltemez? Daha güçlü bir yöntem öner.',
      solution: [
        'Eşlik biti 1’lerin sayısının tek/çift oluşunu taşır. Tek sayıda (1, 3, 5…) bit çevrilirse bu durum değişir: hata **sezilir**.',
        'Çift sayıda bit çevrilirse 1’lerin sayısının tek/çift oluşu korunur: hata **kaçırılır**.',
        'Düzeltme için hatanın **yerini** bilmek gerekir; tek bir eşlik biti yalnız “bir şey değişti” der, hangi bitin değiştiğini söylemez.',
        'Daha güçlüsü: Hamming(7,4) (tek bit hatayı düzeltir, sendrom konumu verir), satır/sütun eşliği, CRC (patlama hatalarını sezer; düzeltme yerine yeniden gönderme istenir).',
      ],
      answer: 'Tek sayıda bit hatasını sezer, çift sayıdakini kaçırır; hatanın yerini bilmediği için düzeltemez. Hamming/CRC daha güçlüdür.',
    },
  ],
};

export default {
  level: 32,
  lessons: [am, kanal, pwm, fsk, gurultu],
};
