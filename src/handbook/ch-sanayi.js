// Elektrikçinin El Kitabı — Sanayi tesisatı
import { svg, wire, dot, text, small, arrow, box, contactNO, motor, fuse, trafo } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const bin = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.'); // 12500 → 12.500
const SQ3 = Math.sqrt(3);
const KCU = 56; // bakırın iletkenliği, m/(Ω·mm²)
const sum = (a) => a.reduce((x, y) => x + y, 0);
const I3 = (kva) => (kva * 1000) / (SQ3 * 400); // kVA ya da kVAr → hat akımı (400 V)

// ---------------------------------------------------------------- hesaplanan değerler
// Yük listesi: [ad, kurulu kW, kullanma faktörü]
const LD = [
  ['Tezgâhlar', 120, 0.5],
  ['Kompresör', 75, 0.8],
  ['Pompa ve fanlar', 60, 0.7],
  ['Aydınlatma', 30, 0.95],
  ['Priz ve kaynak', 45, 0.3],
  ['Ofis ve klima', 40, 0.6],
];
const LD_P = sum(LD.map((l) => l[1]));
const LD_U = sum(LD.map((l) => l[1] * l[2]));
const G_SIM = 0.9;
const COS_D = 0.95;
const GROW = 20;
const TR_STD = [50, 100, 160, 250, 400, 630, 800, 1000, 1250, 1600, 2000, 2500];
const TR_LOAD = 0.8;
const P_D = LD_U * G_SIM;
const S_D = P_D / COS_D;
const S_G = S_D * (1 + GROW / 100);
const S_MIN = S_G / TR_LOAD;
const pickTr = (s) => TR_STD.find((x) => x >= s);
const TR = pickTr(S_MIN);
const ukOf = (s) => (s <= 630 ? 4 : 6);
const ikOf = (s) => (I3(s) * 100) / ukOf(s) / 1000; // kA
const TR_I = I3(TR);
const TR_IK = ikOf(TR);
const ICU = [25, 36, 50, 70, 100];
const T_TR = [160, 250, 400, 630, 1000, 1600].map((s) => [`${bin(s)} kVA`, `${bin(I3(s))} A`, `%${ukOf(s)}`, `${fmt(ikOf(s))} kA`, `${ICU.find((k) => k >= ikOf(s))} kA`]);

// Trafo empedansı (400 kVA, boşta/yükte kayıp verisi: Pk ≈ 4,6 kW)
const PK = 4.6;
const Z_T = ((ukOf(TR) / 100) * 400 * 400) / (TR * 1000);
const R_T = (PK * 1000 * 400 * 400) / (TR * 1000) ** 2;
const X_T = Math.sqrt(Z_T ** 2 - R_T ** 2);
const X_K = 0.08e-3; // kablo reaktansı, Ω/m

// Tava: [kablo, adet, dış çap mm, kg/m] (yaklaşık katalog değerleri)
const TV = [
  ['4 × 25 mm²', 6, 26, 1.6],
  ['4 × 50 mm²', 4, 32, 2.6],
  ['4 × 95 mm²', 3, 42, 4.9],
];
const TV_W = sum(TV.map((t) => t[1] * t[2]));
const TV_M = sum(TV.map((t) => t[1] * t[3]));
const TV_RES = 1.3;
const TV_STD = [100, 200, 300, 400, 500, 600];
const TV_SEL = TV_STD.find((w) => w >= TV_W * TV_RES);
const TV_OWN = 6;
const TV_SPAN = 2;
const TV_L = TV_M * TV_RES + TV_OWN;

// Paralel kablo: XLPE bakır, çok damarlı, E yöntemi (30 °C); merdivende bitişik 2 kablo; 35 °C
const IZ = { 95: 298, 120: 346, 150: 399, 185: 456, 240: 538 };
const PB = { n: 2, kg: 0.87, kt: 0.96 };
const PB_NEED = TR_I / (PB.kg * PB.kt * PB.n);
const pbCap = (s) => PB.n * IZ[s] * PB.kg * PB.kt;
const PB_MIN = Number(Object.keys(IZ).find((s) => IZ[s] >= PB_NEED));
const PB_SEL = 150;
// iki kablodan biri 20 m, öteki 25 m çekilirse akım payı (yalnız direnç)
const PB_L = [20, 25];
const PB_SH = PB_L[1] / (PB_L[0] + PB_L[1]);

// Şalter ayarı: ana açık tip 800 A, alt kompakt 250 A
const AC = { In: 800, kr: 0.72, ksd: 6, tsd: 0.2, tr: 12 };
AC.Ir = AC.In * AC.kr;
AC.Isd = AC.ksd * AC.Ir;
const MC = { In: 250, Ir: 200, ki: 10, tr: 8 };
MC.Ii = MC.ki * MC.In;
const SEL_K = 1.3;
// Alt hattın ucunda faz–PE arıza akımı: 80 m, 95 mm² faz, 50 mm² PE (ısınmış iletken: ×1,2)
const FL = { L: 80, S: 95, PE: 50 };
const FL_R = R_T + (1.2 * FL.L) / (KCU * FL.S) + (1.2 * FL.L) / (KCU * FL.PE);
const FL_X = X_T + 2 * FL.L * X_K;
const FL_IK = (0.95 * 230) / Math.hypot(FL_R, FL_X);

// Kompanzasyon
const tan = (c) => Math.tan(Math.acos(c));
const cosR = (r) => Math.cos(Math.atan(r)); // reaktif/aktif oranı → cos φ
const CP = { c1: 0.78, c2: 0.98, steps: [10, 20, 20, 20, 40, 40], ct: 600 };
const CP_Q = P_D * (tan(CP.c1) - tan(CP.c2));
const CP_T = sum(CP.steps);
const CK = (0.65 * CP.steps[0] * 1000) / (SQ3 * 400 * (CP.ct / 5));
// Fatura: aktif, endüktif, kapasitif
const FT = { a: 62000, l: 14500, c: 3100, h: 400 };
const FT_L = (FT.l / FT.a) * 100;
const FT_C = (FT.c / FT.a) * 100;
const FT_X = FT.l - 0.2 * FT.a;
const FT_T = FT.l - 0.1 * FT.a;
// Küçük abone: gece devrede kalan sabit kondansatör
const NG = { a: 12000, q: 15, h: 320 };
const NG_C = ((NG.q * NG.h) / NG.a) * 100;
// Rezonans derecesi n = √(Sk / Qc)
const SK = (TR * 100) / ukOf(TR);
const nRes = (q) => Math.sqrt(SK / q);
// Reaktör
const fr = (p) => 50 / Math.sqrt(p / 100);
const ucOf = (p) => 400 / (1 - p / 100);
const RX = { p: 7, q: 25, un: 480 };
const RX_Q = RX.q * (RX.un / 400) ** 2 * (1 - RX.p / 100);
const FUS = [16, 25, 35, 50, 63, 80, 100, 125, 160];
const KES = { 16: 2.5, 25: 4, 50: 10, 63: 16, 100: 35, 125: 50 };
const T_STEP = [5, 10, 20, 25, 40, 50].map((q) => {
  const i = I3(q);
  const f = FUS.find((x) => x >= 1.5 * i);
  return [`${q} kVAr`, `${fmt(i)} A`, `${fmt(1.5 * i)} A`, `${f} A gG`, `${fmt(KES[f], KES[f] % 1 ? 1 : 0)} mm²`];
});

// Harmonik ve nötr
const HN = { i1: 100, h3: 40, h5: 20 };
const HN_F = Math.sqrt(HN.i1 ** 2 + ((HN.h3 * HN.i1) / 100) ** 2 + ((HN.h5 * HN.i1) / 100) ** 2);
const HN_N = (3 * HN.h3 * HN.i1) / 100;
const HN_T = Math.sqrt(HN.h3 ** 2 + HN.h5 ** 2);
// Gerilim dengesizliği
const UB = [398, 402, 386];
const UB_A = sum(UB) / 3;
const UB_D = Math.max(...UB.map((u) => Math.abs(u - UB_A)));
const UB_P = (UB_D / UB_A) * 100;

// Exproof: toz yüzey sıcaklığı sınırı
const DS = { cloud: 380, layer: 300 };
const DS_A = (2 / 3) * DS.cloud;
const DS_B = DS.layer - 75;

// Yıldırım: ayırma mesafesi s = ki · kc / km · l
const LP = { ki: 0.04, kc: 0.44, l: 12 };
const LP_A = (LP.ki * LP.kc * LP.l) / 1;
const LP_S = (LP.ki * LP.kc * LP.l) / 0.5;

// Termal: yük düzeltmesi
const TM = { dT: 9, load: 40 };
const TM_LO = TM.dT * (100 / TM.load) ** 1.6;
const TM_HI = TM.dT * (100 / TM.load) ** 2;
const TH = [42, 44, 71];

// Hava kaçağı ve fan
const AL = { on: 40, off: 110, kw: 75, h: 6000 };
const AL_R = AL.on / (AL.on + AL.off);
const AL_E = AL_R * AL.kw * AL.h;
const FN = { p: 30, damp: 0.9, n: 0.8, eta: 0.96, h: 5000 };
const FN_V = (FN.p * FN.n ** 3) / FN.eta;
const FN_E = (FN.p * FN.damp - FN_V) * FN.h;

// ---------------------------------------------------------------- şekiller
const ln = (d, dash = false) => `<path class="sk-s${dash ? ' hb-dash' : ''}" d="${d}"/>`;

// 1: günlük yük eğrisi
const FIG_DAY = plot({
  series: [{ pts: [[0, 38], [5, 38], [6, 60], [7, 120], [8, 175], [9, 196], [10, 205], [11, 201], [12, 150], [13, 148], [14, 190], [15, 198], [16, 192], [17, 140], [18, 95], [20, 70], [22, 45], [24, 38]] }],
  x0: 0, x1: 24, y0: 0, y1: 440, ticksX: [0, 4, 8, 12, 16, 20, 24], ticksY: [0, 100, 200, 300, 400],
  hlines: [{ y: LD_P, label: `kurulu güç ${LD_P} kW` }, { y: P_D, label: `talep gücü ≈ ${fmt(P_D, 0)} kW` }],
  xlabel: 'saat', ylabel: 'kW', w: 440, h: 210,
});

// 2: tek hat şeması
const FIG_SLD = (() => {
  let s = `<rect class="hb-danger" x="10" y="24" width="224" height="206"/>` + small(122, 16, 'OG: yalnız yetkili ekip') + small(372, 16, 'AG tarafı (400 V)');
  s += wire('any', [[24, 60], [206, 60]]) + small(28, 52, 'OG barası', 'start');
  s += ln('M50 60 V76 M50 100 V108') + ln('M50 100 L42 78') + small(50, 122, 'giriş yük') + small(50, 134, 'ayırıcısı');
  s += ln('M116 60 V80') + `<rect class="sk-s" x="104" y="80" width="24" height="18"/>` + ln('M104 80 L128 98 M116 98 V108') + small(116, 122, 'ölçü') + small(116, 134, 'hücresi');
  s += ln('M180 60 V76 M180 100 V146') + ln('M180 100 L172 78 M175 73 L185 79 M185 73 L175 79') + small(192, 88, 'kesici', 'start') + small(192, 100, 've röle', 'start');
  s += `<circle class="sk-s" cx="180" cy="160" r="14"/><circle class="sk-s" cx="180" cy="180" r="14"/>` + small(158, 168, `${TR} kVA`, 'end') + small(158, 180, 'Dyn11', 'end');
  s += ln('M180 194 V206 H252 V60 H268') + ln('M268 60 L288 50 M290 60 H304 M286 55 L294 65 M294 55 L286 65') + small(284, 42, 'ana şalter') + ln('M304 60 V96') + dot(304, 96);
  s += wire('any', [[266, 96], [494, 96]]) + small(320, 88, 'ana dağıtım panosu barası', 'start');
  [[290, 'motor', 'panosu'], [346, 'busbar', 'hattı'], [406, 'aydınlatma', 'panosu'], [468, 'kompan-', 'zasyon']].forEach(([x, a, b]) => {
    s += ln(`M${x} 96 V108 M${x} 130 V150`) + ln(`M${x} 130 L${x - 8} 110 M${x - 5} 105 L${x + 5} 111 M${x + 5} 105 L${x - 5} 111`) + dot(x, 96) + arrow(x, 146, x, 166) + small(x, 180, a) + small(x, 192, b);
  });
  s += wire('PE', [[194, 180], [242, 180], [242, 218], [494, 218]]) + small(372, 234, 'yıldız noktası ve PE barası toprağa bağlı');
  return svg(s, 504, 244);
})();

// 3: kablo tavaları
const FIG_TRAY = (() => {
  const tray = (y, h, l) => ln(`M96 ${y - h} V${y} H336 V${y - h}`) + `<rect class="hb-term" x="60" y="${y + 1}" width="300" height="7"/>` + small(372, y - 6, l[0], 'start') + small(372, y + 6, l[1], 'start');
  let s = ln('M60 14 V232');
  s += tray(78, 26, ['güç tavası', 'tek sıra']) + tray(152, 26, ['kumanda', 'tavası']) + tray(222, 26, ['veri ve analog', 'tavası']);
  let x = 104;
  for (const r of [13, 13, 13, 16, 16, 21, 21]) {
    s += `<circle class="sk-s" cx="${x + r / 1.5}" cy="${77 - r / 1.5}" r="${r / 1.5}"/>`;
    x += (2 * r) / 1.5 + 1;
  }
  s += small(300, 68, 'yedek yer') + [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => `<circle class="sk-s" cx="${106 + i * 13}" cy="145" r="5.5"/>`).join('') + [0, 1, 2, 3, 4, 5].map((i) => `<circle class="sk-s" cx="${105 + i * 11}" cy="216" r="4.5"/>`).join('');
  s += ln('M348 88 V124 M344 88 H352 M344 124 H352') + small(356, 110, '≥ 20–30 cm', 'start') + ln('M348 162 V194 M344 162 H352 M344 194 H352') + small(356, 182, '≥ 20–30 cm', 'start');
  s += wire('PE', [[78, 20], [78, 226]]) + small(84, 26, 'PE: her tava bağlı', 'start');
  return svg(s, 460, 240);
})();

// 4: paralel ve tek damarlı kablo düzeni
const FIG_PAR = (() => {
  const c = (x, y, t) => `<circle class="sk-s" cx="${x}" cy="${y}" r="13"/>` + small(x, y + 3, t);
  const tri = (x, y) => c(x, y - 23, 'L1') + c(x - 13.4, y, 'L2') + c(x + 13.4, y, 'L3') + c(x + 41, y, 'N');
  let s = text(110, 16, 'doğru') + text(350, 16, 'yanlış');
  s += ln('M20 104 H206') + tri(52, 90) + tri(142, 90) + small(110, 124, 'her grupta bütün fazlar bir arada');
  s += small(110, 142, 'aynı kesit, aynı boy, aynı pabuç');
  s += `<rect class="hb-danger" x="258" y="40" width="184" height="66" rx="4"/>` + ln('M258 40 H442 V106 H258 Z') + c(284, 73, 'L1') + c(328, 73, 'L2') + c(372, 73, 'L3') + c(416, 73, 'N');
  s += small(350, 34, 'çelik sac, her faza ayrı delik') + small(350, 124, 'sacda girdap akımı: sac kızarır') + small(350, 142, 'çözüm: hepsi tek açıklıktan geçer');
  return svg(s, 460, 152);
})();

// 5: açma eğrileri (çift logaritmik)
const FIG_LSI = (() => {
  const W = 460, H = 270, L = 48, B = 34, T = 12, R = 14;
  const lx = (i) => L + (Math.log10(i / 100) / Math.log10(20000 / 100)) * (W - L - R);
  const ly = (t) => H - B - (Math.log10(t / 0.01) / Math.log10(1000 / 0.01)) * (H - B - T);
  let s = `<rect class="fig-bg" x="${L}" y="${T}" width="${W - L - R}" height="${H - B - T}"/>`;
  for (const i of [100, 200, 500, 1000, 2000, 5000, 10000, 20000]) s += `<line class="fig-grid" x1="${lx(i)}" y1="${T}" x2="${lx(i)}" y2="${H - B}"/>` + small(lx(i), H - B + 13, i >= 1000 ? `${i / 1000}k` : String(i));
  for (const t of [0.01, 0.1, 1, 10, 100, 1000]) s += `<line class="fig-grid" x1="${L}" y1="${ly(t)}" x2="${W - R}" y2="${ly(t)}"/>` + small(L - 5, ly(t) + 3, String(t).replace('.', ','), 'end');
  const curve = (cls, Ir, tr, Is, tInst) => {
    const p = [];
    for (let k = 0; k <= 24; k++) {
      const i = 1.1 * Ir * (Is / (1.1 * Ir)) ** (k / 24);
      p.push([lx(i), ly(Math.min(1000, tr * ((6 * Ir) / i) ** 2))]);
    }
    p.push([lx(Is), ly(tInst)], [lx(20000), ly(tInst)]);
    return `<path class="${cls}" d="M${p[0][0]} ${ly(1000)} ${p.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')}"/>`;
  };
  s += curve('w-ctl', MC.Ir, MC.tr, MC.Ii, 0.02) + curve('w-N', AC.Ir, AC.tr, AC.Isd, AC.tsd);
  s += `<line class="fig-ref" x1="${lx(TR_IK * 1000)}" y1="${T}" x2="${lx(TR_IK * 1000)}" y2="${H - B}"/>` + small(lx(TR_IK * 1000) - 4, T + 12, 'en büyük Ik', 'end');
  s += small(lx(250), ly(9), 'çıkış şalteri', 'start') + small(lx(250), ly(4.4), `${MC.In} A`, 'start') + small(lx(1200), ly(420), 'ana şalter', 'start') + small(lx(1200), ly(205), `${AC.In} A`, 'start');
  s += small(lx(2300), ly(0.03), `Ii = ${bin(MC.Ii)} A`, 'end') + small(lx(3900), ly(1.1), `Isd = ${bin(AC.Isd)} A`, 'start') + small(lx(3900), ly(0.5), `tsd = ${fmt(AC.tsd)} s`, 'start');
  s += small((L + W) / 2, H - 6, 'akım (A)') + `<text class="hb-sm" x="12" y="${H / 2}" text-anchor="middle" transform="rotate(-90 12 ${H / 2})">açma süresi (s)</text>`;
  return svg(s, W, H);
})();

// 6: kompanzasyon panosu
const FIG_COMP = (() => {
  let s = wire('any', [[70, 40], [484, 40]]) + trafo(34, 40) + ln('M55 40 H70') + small(34, 20, 'trafo');
  s += `<circle class="sk-s" cx="100" cy="40" r="8"/>` + small(100, 26, `AT ${CP.ct}/5`);
  s += box(20, 96, 96, 56) + small(68, 116, 'reaktif güç') + small(68, 129, 'rölesi') + small(68, 145, 'cos φ hedef') + wire('ctl', [[96, 48], [96, 72], [54, 72], [54, 96]]) + wire('ctl', [[104, 48], [104, 80], [66, 80], [66, 96]]) + small(48, 88, 'S1 S2', 'end');
  s += dot(140, 40) + ln('M140 40 V106 H116') + small(146, 80, 'L2, L3', 'start');
  [206, 298, 390].forEach((x, i) => {
    s += dot(x, 40) + ln(`M${x} 40 V46`) + fuse(x, 46) + contactNO(x, 96) + ln(`M${x} 136 V142`) + `<path class="sk-s" d="M${x} 142 A6 6 0 0 1 ${x} 154 A6 6 0 0 1 ${x} 166 A6 6 0 0 1 ${x} 178"/>` + ln(`M${x} 178 V190 M${x - 12} 190 H${x + 12} M${x - 12} 198 H${x + 12} M${x} 198 V206`) + small(x, 220, `${CP.steps[[0, 1, 4][i]]} kVAr`);
  });
  s += small(218, 74, 'NH sigorta', 'start') + small(214, 131, 'kontaktör', 'start') + small(218, 164, 'reaktör', 'start') + small(222, 198, 'kondansatör', 'start');
  s += ln('M116 116 H383', true) + small(152, 131, 'kademe') + small(152, 142, 'çıkışları') + small(428, 116, '…');
  s += dot(464, 40) + ln('M464 40 V150') + motor(464, 168) + small(464, 204, 'yükler');
  return svg(s, 494, 230);
})();

// 7: akım trafosunun yeri
const FIG_CT = (() => {
  const p = (x, ok) => {
    let s = text(x + 90, 16, ok ? 'doğru' : 'yanlış') + ln(`M${x + 90} 26 V84 M${x + 40} 84 H${x + 140} M${x + 40} 84 V124 M${x + 140} 84 V124`) + dot(x + 90, 84);
    s += `<circle class="sk-s" cx="${ok ? x + 90 : x + 40}" cy="${ok ? 56 : 104}" r="8"/>` + small(ok ? x + 104 : x + 26, ok ? 59 : 107, 'AT', ok ? 'start' : 'end');
    s += box(x + 8, 124, 64, 30) + small(x + 40, 143, 'yükler') + ln(`M${x + 140} 124 V134 M${x + 126} 134 H${x + 154} M${x + 126} 142 H${x + 154} M${x + 140} 142 V152`) + small(x + 140, 166, 'kondansatör');
    return s + small(x + 90, 186, ok ? 'AT hem yükü hem kondansatörü görür' : 'AT kondansatörü görmez:') + (ok ? '' : small(x + 90, 198, 'röle sürekli kademe ekler'));
  };
  return svg(p(20, true) + p(240, false), 440, 206);
})();

// 8: üçüncü harmonik ve nötr
const rad = (d) => (d * Math.PI) / 180;
const phI = (x, k) => Math.SQRT2 * (HN.i1 * Math.sin(rad(x - k)) + HN.h3 * Math.sin(3 * rad(x - k)));
const FIG_NEU = plot({
  series: [0, 120, 240].map((k, i) => ({ fn: (x) => phI(x, k), label: `L${i + 1}` })).concat([{ fn: (x) => phI(x, 0) + phI(x, 120) + phI(x, 240), label: 'nötr' }]),
  x0: 0, x1: 360, y0: -240, y1: 360, ticksX: [0, 90, 180, 270, 360], ticksY: [-200, -100, 0, 100, 200],
  xlabel: 'açı (derece)', ylabel: 'akım (A)', w: 440, h: 230,
});

// 9: CEE priz yüzleri
const FIG_CEE = (() => {
  const face = (x, cls, n, pe, t1, t2) => {
    const y = 78;
    let s = `<circle class="${cls}" cx="${x}" cy="${y}" r="40"/><rect class="hb-term" x="${x - 7}" y="${y + 36}" width="14" height="9" rx="2"/>`;
    for (let k = 0; k < n; k++) {
      const a = rad(90 + pe + (k * 360) / n);
      const px = x + 25 * Math.cos(a);
      const py = y + 25 * Math.sin(a);
      s += `<circle class="sk-s" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${k ? 5 : 7}"/>`;
      if (!k) s += small(px + (pe ? -14 : 0), py - (pe ? -3 : 11), 'PE', pe ? 'end' : 'middle');
    }
    return s + small(x, 140, t1) + small(x, 153, t2);
  };
  let s = face(62, 'w-N', 3, 0, 'mavi, 230 V', '2P + PE, 6h') + face(172, 'w-dcp', 4, 0, 'kırmızı, 400 V', '3P + PE, 6h') + face(282, 'w-dcp', 5, 0, 'kırmızı, 400 V', '3P + N + PE, 6h') + face(392, 'w-dcp', 4, -90, 'kırmızı, özel', '3P + PE, 3h');
  s += small(228, 20, 'priz önden görünüş; alttaki işaret ana kılavuz yuvası (6 yönü)');
  return svg(s, 456, 162);
})();

// 10: patlayıcı ortam bölgeleri
const FIG_EX = (() => {
  let s = `<circle class="hb-fill" cx="190" cy="62" r="54"/><circle class="hb-zone" cx="190" cy="62" r="28"/><rect class="hb-fill" x="60" y="176" width="300" height="24"/>`;
  s += `<rect class="hb-danger" x="120" y="100" width="140" height="92"/><rect class="sk-s" x="120" y="100" width="140" height="92" rx="4"/>` + ln('M120 150 H260', true) + ln('M190 100 V66 M182 66 H198') + ln('M20 200 H440');
  s += small(190, 126, 'Bölge 0') + small(190, 138, 'tank içi, buhar') + small(190, 172, 'solvent');
  s += ln('M212 52 L286 34') + small(290, 37, 'Bölge 1: havalık çevresi', 'start') + ln('M236 82 L286 72') + small(290, 75, 'Bölge 2: daha geniş çevre', 'start') + ln('M320 188 L340 160') + small(300, 154, 'Bölge 2: yere yakın kat', 'start');
  s += small(230, 216, 'ağır buhar yere çöker; sınırları patlamadan korunma dokümanı belirler');
  return svg(s, 460, 224);
})();

// 11: yuvarlanan küre
const FIG_LPS = (() => {
  const k = 2; // 1 m = 2 birim
  const R = 45 * k;
  const g = 206;
  const bld = (x) => `<rect class="hb-term" x="${x - 12 * k}" y="${g - 20 * k}" width="${24 * k}" height="${20 * k}"/>`;
  const ball = (x, h) => {
    const d = Math.sqrt(2 * 45 * h - h * h) * k;
    return `<circle class="hb-zone" cx="${x + d}" cy="${g - R}" r="${R}"/><circle class="sk-s hb-dash" cx="${x + d}" cy="${g - R}" r="${R}"/>` + dot(x + d, g - R) + ln(`M${x + d} ${g - R} V${g - 2 * R}`) + small(x + d + 6, g - R - 44, 'R = 45 m', 'start');
  };
  let s = text(110, 14, 'tek çubuk: köşe açıkta') + text(360, 14, 'kenar iletkeni: korunuyor');
  s += ball(44, 26) + bld(44) + ln(`M44 ${g - 20 * k} V${g - 26 * k}`) + arrow(108, 138, 74, 160) + small(80, 134, 'küre köşeye giriyor', 'start');
  const x2 = 286;
  s += ball(x2 + 12 * k, 20.5) + bld(x2) + ln(`M${x2 - 12 * k} ${g - 20.5 * k - 2} H${x2 + 12 * k} V${g}`) + arrow(336, 138, 316, 158) + small(322, 134, 'küre iletkene dayanıyor', 'start');
  s += ln(`M10 ${g} H486`) + small(44, g + 14, '20 m bina') + small(x2, g + 14, 'iniş iletkeni');
  return svg(s, 496, 228);
})();

// 12: termal görüntü karşılaştırması
const FIG_TH = (() => {
  let s = box(120, 24, 180, 86) + text(210, 70, 'kompakt şalter');
  ['L1', 'L2', 'L3'].forEach((k, i) => {
    const x = 150 + i * 60;
    s += `<rect class="${i === 2 ? 'hb-danger' : 'hb-fill'}" x="${x - 20}" y="98" width="40" height="48" rx="6"/>` + wire(k, [[x, 110], [x, 184]]) + `<rect class="hb-term" x="${x - 8}" y="102" width="16" height="16" rx="2"/>` + small(x, 198, k) + small(x, 211, `${TH[i]} °C`);
  });
  s += small(314, 42, 'akımlar eşit:', 'start') + small(314, 54, '118 / 121 / 119 A', 'start') + small(334, 90, `ΔT = ${TH[2] - TH[1]}–${TH[2] - TH[0]} °C`, 'start') + arrow(346, 98, 296, 124);
  s += small(16, 118, 'aynı yük, aynı', 'start') + small(16, 130, 'cihaz, aynı an', 'start');
  return svg(s, 440, 220);
})();

// ---------------------------------------------------------------- test sorusu yardımcısı: doğru şıkkı istenen sıraya koyar
const Q = (q, a, ok, bad, why) => ({ q, o: [...bad.slice(0, a), ok, ...bad.slice(a)], a, why });

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'guc-abonelik',
      title: 'Kurulu güç, talep gücü ve abonelik',
      blocks: [
        { p: 'Bir atölyede etiketleri toplarsın, 370 kW çıkar; ama ana şalterden hiçbir zaman 370 kW geçmez. Tezgâhlar sırayla çalışır, kompresör dolunca boşa geçer, kaynakçı gün boyu kaynak yapmaz. Sanayi tesisatında ilk iş, **kurulu güç** ile gerçekten çekilen **talep gücünü** ayırmaktır. Trafo, ana şalter, ana kablo ve abonelik talep gücüne göre seçilir; fazlası boşa yatırım, eksiği her yaz atan ana şalterdir.' },
        {
          table: {
            head: ['Terim', 'Anlamı', 'Nereden bulunur?'],
            rows: [
              ['Kurulu güç', 'bütün yüklerin etiket güçlerinin toplamı (kW)', 'yük listesi, proje'],
              ['Kullanma faktörü', 'bir yük grubunun ortalama olarak etiketinin ne kadarını çektiği', 'ölçüm, benzer tesis, makine üreticisi'],
              ['Eşzamanlılık', 'grupların aynı anda en yüksek değere ulaşma payı', 'işletmenin çalışma düzeni'],
              ['Talep gücü (demant)', 'sayacın belirli aralıklarla (yaygın olarak 15 dakika) aldığı ortalamaların en yükseği', 'sayaç endeksi, fatura'],
              ['Yük faktörü', 'ortalama güç / en yüksek güç', 'aylık kWh ve talep değerinden'],
            ],
          },
        },
        { formula: 'P_(talep) = g · Σ (P_(kurulu) · k_u)     S = P_(talep) / cos φ', where: 'k_u: her grubun kullanma faktörü · g: gruplar arası eşzamanlılık (0,7–1) · S: görünür güç (kVA).' },
        { fig: FIG_DAY, caption: 'Aynı atölyenin bir günü. Kırık çizgilerden üstteki kurulu güç, alttaki talep gücüdür. Gece çekilen sabit güç de önemlidir: hafta sonu ve gece kompanzasyonu ve boşa çalışan yükleri bu bölge gösterir.' },
        {
          example: {
            title: 'Atölye için trafo ve ana şalter',
            q: `Yük listesi aşağıda. Gruplar arası eşzamanlılık ${fmt(G_SIM)}, kompanzasyondan sonra cos φ ${fmt(COS_D, 2)}, %${GROW} büyüme payı isteniyor ve trafonun %${TR_LOAD * 100}’den fazla yüklenmesi istenmiyor. Kaç kVA trafo gerekir?`,
            given: LD.map(([n, p, k]) => `${n}: ${p} kW × ${fmt(k, 2)}`),
            steps: [
              `Kurulu güç: ${LD.map((l) => l[1]).join(' + ')} = **${LD_P} kW**.`,
              `Kullanma faktörleriyle: ${LD.map((l) => fmt(l[1] * l[2], (l[1] * l[2]) % 1 ? 1 : 0)).join(' + ')} = **${fmt(LD_U, 0)} kW**.`,
              `Talep gücü: ${fmt(G_SIM)} × ${fmt(LD_U, 0)} = **${fmt(P_D)} kW**; görünür güç: ${fmt(P_D)} / ${fmt(COS_D, 2)} = **${fmt(S_D, 0)} kVA**.`,
              `Büyüme ve yüklenme payı: ${fmt(S_D, 0)} × 1,${GROW} / ${fmt(TR_LOAD)} = ${fmt(S_MIN, 0)} kVA → bir üst standart **${TR} kVA**.`,
              `AG anma akımı: ${TR} × 1000 / (1,732 × 400) = **${fmt(TR_I, 0)} A**.`,
            ],
            result: `${TR} kVA trafo; ana şalter ${fmt(TR_I, 0)} A’e ayarlanabilir olmalı. Kurulu güce bakıp ${pickTr(LD_P / COS_D / TR_LOAD)} kVA seçilseydi trafo yıllarca az yükte, boşta kaybıyla çalışırdı.`,
          },
        },
        {
          calc: {
            title: 'Talep gücü → trafo',
            inputs: [
              { k: 'p', label: 'Kurulu güç', v: 370, unit: 'kW' },
              { k: 'ku', label: 'Ortalama kullanma faktörü', v: 0.62, unit: '' },
              { k: 'g', label: 'Eşzamanlılık', v: 0.9, unit: '' },
              { k: 'c', label: 'cos φ', v: 0.95, unit: '' },
              { k: 'b', label: 'Büyüme payı', v: 20, unit: '%' },
            ],
            out: ({ p, ku, g, c, b }) => {
              if (!(p > 0) || !(ku > 0 && ku <= 1) || !(g > 0 && g <= 1) || !(c > 0 && c <= 1) || !(b >= 0)) return 'Güç sıfırdan büyük; faktörler ve cos φ 0 ile 1 arasında olmalı.';
              const pd = p * ku * g;
              const s = pd / c;
              const tr = pickTr((s * (1 + b / 100)) / TR_LOAD);
              return `Talep ≈ **${fmt(pd, 0)} kW**, ${fmt(s, 0)} kVA, ${fmt(I3(s), 0)} A.\n${tr ? `%80 yüklenme sınırıyla trafo: **${tr} kVA** (I = ${fmt(I3(tr), 0)} A, bara kısa devresi ≈ ${fmt(ikOf(tr))} kA)` : 'Tek trafo yetmez; yük birden çok trafoya bölünür, proje mühendisi çözer'}.`;
            },
          },
        },
        { h: 'AG abonesi mi, OG abonesi mi?' },
        {
          table: {
            head: ['Konu', 'Alçak gerilimden (AG) abone', 'Orta gerilimden (OG) abone'],
            rows: [
              ['Bağlantı', 'dağıtım şirketinin 400 V şebekesi', 'kendi trafo merkezi, şebeke 1 kV üstü'],
              ['Trafo kimin?', 'dağıtım şirketinin', 'işletmenin (müstakil trafo)'],
              ['Ölçü', 'büyük akımlarda akım trafolu sayaç', 'OG’den ya da AG’den ölçü; trafo kaybı ayrıca hesaba katılır'],
              ['Sorumluluk', 'yapı bağlantı noktasından sonrası', 'trafo merkezi dahil tümü; işletme sorumlusu elektrik mühendisi'],
              ['Kısa devre akımı', 'hatta göre değişir', 'baraya yakın yerde çok yüksek'],
            ],
          },
        },
        { p: 'Hangi güçten sonra OG’den bağlanılacağı, dağıtım şirketinin **bağlantı görüşünde** yazar; bölgedeki trafonun doluluğuna göre değişebilir. Başvuruda verilen bağlantı gücü çoğunlukla projedeki kurulu güçle bir kullanma faktörünün (mevzuat metinlerinde 0,60 olarak geçer) çarpımıdır. Kesin yöntem ve sınır için yürürlükteki yönetmeliği ve dağıtım şirketinin formunu kontrol et. Yeni makine alınınca **güç artırımı** yapılmamışsa hem sözleşme gücü aşılır hem de olası bir yangında sigorta tazminatı tartışmalı hâle gelir.' },
        { box: 'warn', title: 'Sayaç ve akım trafoları mühürlüdür', text: 'Akım trafolu ölçü panosunda mühürlü klemens ve kapaklara dokunulmaz. Akım trafosunun ikincil devresi yük altında açılırsa uçlarında **öldürücü gerilim** oluşur. Ölçü devresinde iş, dağıtım şirketi ve yetkili ekiple yapılır.' },
      ],
    },
    {
      id: 'trafo-merkezi',
      title: 'Trafo merkezi: tanı, okuma ve sınırın',
      blocks: [
        { box: 'warn', title: 'Bu kısım okumak içindir, manevra tarifi değildir', text: 'Orta gerilimde (OG) çarpılmak için **dokunmak gerekmez**; yaklaşmak yeter, ark metrelerce uzağı yakar. OG hücrelerinde, trafo odasında ve manevrada yalnız eğitimli, yetkilendirilmiş kişiler, yazılı izin ve en az iki kişiyle çalışır. Alçak gerilim elektrikçisinin işi, trafonun AG çıkış şalterinden sonra başlar.' },
        { fig: FIG_SLD, caption: 'Müstakil trafolu bir fabrikanın basitleştirilmiş tek hat şeması. Kırmızı zeminli bölüm OG’dir: giriş ayırıcısı, ölçü hücresi, kesici ve koruma, trafo. Sağda ana şalterden sonra senin çalışma alanın olan AG dağıtımı başlar.' },
        {
          table: {
            head: ['Eleman', 'Görevi', 'AG elektrikçisi ne bilmeli?'],
            rows: [
              ['Yük ayırıcısı', 'yük akımını keser, görünür ayırma yapar', 'kısa devre kesmez; anahtarı kilitlidir'],
              ['Kesici ve koruma rölesi', 'aşırı akım ve toprak arızasında OG’yi açar', 'açtıysa yeniden kapatma kararı senin değildir'],
              ['Ölçü hücresi', 'akım ve gerilim trafoları, sayaç', 'mühürlüdür'],
              ['Trafo', 'OG’yi 400/231 V’a indirir', 'etiketi oku: kVA, u<sub>k</sub>, bağlantı grubu'],
              ['Toprak ayırıcısı', 'gerilimsiz OG’yi toprağa bağlar', 'çalışma izninin parçasıdır; dokunma'],
              ['AG ana şalteri', 'trafo çıkışını korur', 'ayarını ve kesme gücünü bil; projeye göre ayarlanır'],
            ],
          },
        },
        { h: 'Trafo etiketini okumak' },
        { list: [
          '**Anma gücü (kVA):** Sürekli verebileceği görünür güç. Kuru tiplerde fanla geçici olarak artırılabilir; etikette iki değer yazar.',
          '**Kısa devre gerilimi u<sub>k</sub> (%4, %6):** Bara kısa devre akımını belirler. Küçük u<sub>k</sub> = büyük kısa devre akımı.',
          '**Bağlantı grubu (ör. Dyn11):** OG üçgen, AG yıldız ve yıldız noktası dışarıda; tek fazlı yükler ve üçüncü harmonik için uygundur.',
          '**Gerilim kademesi:** Boşta kademe değiştiricisi, gerilim sürekli yüksek ya da düşükse yetkili ekipçe **enerjisiz** ayarlanır.',
          '**Soğutma ve sınıf:** Yağlı (hermetik) ya da kuru tip. Yağlıda yağ çukuru ve yangın önlemi, kuruda temiz hava yolu önemlidir.',
        ] },
        { formula: 'I_k ≈ I_n · 100 / u_k', where: 'I_k: AG barasındaki üç fazlı kısa devre akımı (yaklaşık; OG şebekesi çok güçlü kabul edilir) · I_n: trafonun AG anma akımı · u_k: kısa devre gerilimi, yüzde olarak. Çalışan büyük motorlar I<sub>k</sub> değerini biraz artırır.' },
        { table: { head: ['Trafo', 'AG anma akımı', 'u<sub>k</sub> (tipik)', 'Bara kısa devre akımı', 'Şalter kesme gücü en az'], rows: T_TR } },
        { p: `Tablonun anlattığı şudur: ${TR} kVA trafonun barasında ${fmt(TR_IK)} kA vardır. Konutta alıştığın 6 kA’lik otomatı ana panoda baraya bağlarsan ilk kısa devrede **patlar**. Kablo uzadıkça bu akım hızla düşer; kesme gücünü cihazın bulunduğu noktaya göre seç (bkz. **Sigortalar, kaçak akım ve aşırı gerilim**).` },
        { list: [
          'Trafo odasını **depo yapma**: karton, boya, hurda kablo orada yangın yüküdür. Havalandırma ızgaralarını kapatma.',
          'Kapı kilitli, uyarı levhası, tek hat şeması, kurtarma talimatı ve yangın söndürücü yerinde olmalı.',
          'Trafodan alışılmadık ses, yağ izi, koku ya da sıcaklık alarmı fark edersen yaklaşma; **işletme sorumlusunu** ara.',
          'Elektrik Kuvvetli Akım Tesisleri Yönetmeliği, yüksek gerilimli tesislerde teknik konulardan sorumlu bir **elektrik mühendisi** ister. İletişim bilgisi pano odasında asılı olsun.',
        ] },
      ],
    },
    {
      id: 'ana-dagitim',
      title: 'Ana pano, busbar, kablo tavası ve büyük kesitler',
      blocks: [
        { h: 'Ana dağıtım panosu (ADP)' },
        { p: `Ana dağıtım panosu trafonun hemen arkasındaki dikili tip panodur: ana şalter, bakır baralar, çıkış şalterleri, ölçü, parafudr. TS EN 61439-2’ye göre tasarımı doğrulanmış olmalı ve etiketinde **anma akımı** ile **kısa devre dayanımı (I<sub>cw</sub>)** yazmalıdır. ${TR} kVA’lık örnekte baranın dayanımı ${fmt(TR_IK)} kA’in üstünde olmalıdır. Bara desteklerini kesmek, sac delip yeni şalter eklemek bu doğrulamayı bozar; ekleme pano üreticisiyle konuşulur.` },
        {
          table: {
            head: ['İç bölmeleme (form)', 'Neyi neyden ayırır?', 'Pratik sonucu'],
            rows: [
              ['Form 1', 'bölme yok', 'küçük pano; iş için tümü kesilir'],
              ['Form 2', 'baraları cihazlardan', 'baraya yanlışlıkla değme riski azalır'],
              ['Form 3', 'ayrıca çıkış cihazlarını birbirinden', 'bir çıkışın arızası komşusuna yayılmaz'],
              ['Form 4', 'ayrıca her çıkışın klemenslerini', 'bir çıkış kesilip kablosu bağlanırken komşu göz kapalı kalır'],
            ],
          },
        },
        { box: 'note', text: 'Yüksek form, enerji altında çalışma izni **değildir**. Kural değişmez: kes, kilitle, gerilim yokluğunu ölç, projede isteniyorsa topraklayıp kısa devre et; bkz. **İş güvenliği ve ilk yardım**.' },
        { h: 'Busbar mı, kablo mu?' },
        {
          table: {
            head: ['Ölçüt', 'Kablo + tava', 'Busbar (kapalı bara kanalı)'],
            rows: [
              ['Akım', '400–600 A’e kadar rahat', '160 A’den binlerce ampere'],
              ['Yeni makine ekleme', 'panodan yeni kablo çekilir', 'hattan çıkış kutusu (tap-off) takılır'],
              ['Yer', 'geniş tava, büyük bükme yarıçapı', 'dar şaft, dirsek elemanları'],
              ['Kritik nokta', 'pabuç ve klemens', '**ek yerleri**: tek vidalı bağlantı, tork'],
              ['Yangın geçişi', 'mastik, yastık, harç', 'fabrika yapımı yangın bariyerli eleman'],
            ],
          },
        },
        { p: 'Busbarda ek yerleri üreticinin tork değeriyle sıkılır, işaretlenir ve ilk yıl içinde termal kamerayla taranır. Çıkış kutusu **hat enerjisizken** takılıp sökülür, kutunun şalteri de açık (0) konumda olur. Hattı duvardan geçirirken yangın bariyeri, uzun düz hatta genleşme elemanı unutulmaz.' },
        { h: 'Kablo tavası ve merdiveni' },
        { fig: FIG_TRAY, caption: 'Üst üste tavalar: güç, kumanda, veri. Aralarındaki mesafe hem paraziti azaltır hem elin girmesini sağlar. Güç kabloları tek sıra dizilir, yer payı bırakılır, her tava PE’ye bağlanır.' },
        { list: [
          '**Tava mı merdiven mi?** Büyük kesit ve düşey çıkış için merdiven (kablo her basamağa bağlanır); ince kablolar için delikli tava.',
          '**Dolum:** Güç kablosunu tek sıra koy. İkinci sıra, alttakilerin havasını keser; gruplama katsayısı 0,7’lere ve altına düşer.',
          '**Ayrım:** Güç ile kumanda/veri ayrı tavada, en az 20–30 cm uzakta; aynı tavadaysa metal bölmeyle.',
          '**Ağırlık:** Tavanın yük eğrisi destek aralığına bağlıdır. Destek aralığını 1,5 m’den 3 m’ye çıkarırsan metre başına taşıyabildiği yük kabaca dörtte bire iner. Tavaya **basılmaz**.',
          '**Süreklilik:** Ek yerlerinde köprü ya da üreticinin belgelediği ek parçası; tava ana eşpotansiyele bağlı.',
          '**Yangın geçişi:** Duvar ve döşeme delikleri, duvarın dayanım süresine uygun malzemeyle kapatılır ve etiketlenir; kablo eklenince yeniden kapatılır.',
        ] },
        {
          example: {
            title: 'Tava genişliği ve destek yükü',
            q: `Bir tavaya ${TV.map(([n, c]) => `${c} adet ${n}`).join(', ')} bakır kablo tek sıra döşenecek; %${(TV_RES - 1) * 100 | 0} yedek isteniyor. Hangi genişlik seçilir, ${TV_SPAN} m aralıklı desteğe ne kadar yük biner?`,
            given: TV.map(([n, , d, m]) => `${n}: Ø ≈ ${d} mm, ≈ ${fmt(m)} kg/m`),
            steps: [
              `Kablo genişliği: ${TV.map(([, c, d]) => `${c}×${d}`).join(' + ')} = **${TV_W} mm**.`,
              `Yedekle: ${TV_W} × ${fmt(TV_RES)} = ${fmt(TV_W * TV_RES, 0)} mm → standart **${TV_SEL} mm** tava.`,
              `Ağırlık: ${TV.map(([, c, , m]) => `${c}×${fmt(m)}`).join(' + ')} = ${fmt(TV_M)} kg/m; yedek ve tavanın kendisiyle ≈ **${fmt(TV_L, 0)} kg/m**.`,
              `Her desteğe düşen: ${fmt(TV_L, 0)} × ${TV_SPAN} = **${fmt(TV_L * TV_SPAN, 0)} kg**. Üreticinin yük tablosu ve dübel seçimi bu değere göre yapılır.`,
            ],
            result: `${TV_SEL} mm tava, ${TV_SPAN} m’de bir ≈ ${fmt(TV_L * TV_SPAN, 0)} kg taşıyan konsol. Çap ve ağırlığı kendi kablonun kataloğundan al.`,
          },
        },
        { h: 'Büyük kesit ve paralel kablo' },
        { p: 'Akım büyüdükçe tek kablo hem bükülmez hem verimsizleşir: kesit iki katına çıkınca taşıdığı akım iki katına çıkmaz. Bu yüzden 300–400 A’den sonra **aynı kablodan iki ya da üç tane paralel** çekilir. Akımın eşit paylaşılması için kural serttir:' },
        { list: [
          'Paralel kablolar **aynı kesit, aynı malzeme, aynı tip ve aynı boyda** olur; aynı yoldan gider.',
          'Yol boyunca kablolardan birinden ayrım (branşman) alınmaz.',
          'Tek damarlılarda her demette bütün fazlar bulunur; fazlar ayrı ayrı dizilmez.',
          'Baraya bağlantı pabuçları aynı tip ve aynı torkta; biri gevşerse akım ötekine yüklenir.',
          'Dörtten fazla paralel düşünüyorsan busbarla karşılaştır.',
        ] },
        { fig: FIG_PAR, caption: 'Tek damarlı kablolarda üç faz ve nötr bir demette, üçgen (yonca) dizilir. Fazları çelik sacdaki ayrı deliklerden geçirmek sacı ısıtır: her faz kendi manyetik alanıyla sacda girdap akımı oluşturur. Bütün fazlar aynı açıklıktan geçerse alanlar birbirini götürür.' },
        {
          example: {
            title: `${TR} kVA trafodan ana panoya kablo`,
            q: `Trafonun AG akımı ${fmt(TR_I, 0)} A. Kablo merdiveninde yan yana ${PB.n} adet çok damarlı XLPE bakır kablo, ortam 35 °C. Hangi kesit? (Merdivende bitişik iki kablo ${fmt(PB.kg, 2)}, 35 °C için XLPE ${fmt(PB.kt, 2)}.)`,
            given: [`I = ${fmt(TR_I, 0)} A`, `kabloda taşıma: ${[120, 150, 185].map((k) => `${k} mm² ${IZ[k]} A`).join(', ')}`],
            steps: [
              `Kablo başına gereken tablo değeri: ${fmt(TR_I, 0)} / (${PB.n} × ${fmt(PB.kg, 2)} × ${fmt(PB.kt, 2)}) = **${fmt(PB_NEED, 0)} A**.`,
              `${PB_MIN} mm²: ${PB.n} × ${IZ[PB_MIN]} × ${fmt(PB.kg, 2)} × ${fmt(PB.kt, 2)} = ${fmt(pbCap(PB_MIN), 0)} A; sınırda, sıfır pay.`,
              `${PB_SEL} mm²: ${fmt(pbCap(PB_SEL), 0)} A; %${fmt((pbCap(PB_SEL) / TR_I - 1) * 100, 0)} pay. Bunu seç.`,
              `Kablolardan biri ${PB_L[0]} m, öteki ${PB_L[1]} m olsaydı kısa olan akımın yaklaşık %${fmt(PB_SH * 100, 0)}’sını taşırdı: ${fmt(PB_SH * TR_I, 0)} A. Tek kablonun sınırı ${fmt(pbCap(PB_SEL) / PB.n, 0)} A; pay neredeyse biterdi.`,
            ],
            result: `${PB.n} × (4 × ${PB_SEL} mm²) XLPE bakır, eşit boyda, ayrıca PE. Ana şalter en çok ${fmt(pbCap(PB_SEL), 0)} A’e ayarlanır.`,
          },
        },
        { box: 'tip', title: 'Büyük pabuç işi', text: 'Pabuç, kablo sınıfına ve malzemesine uygun; sıkma hidrolik presle ve **aynı üreticinin** kalıbıyla yapılır. Bakır ile alüminyum baranın birleştiği yerde bimetal pabuç ya da pul kullan. Civatayı torkla sık, üzerine boya çizgisi çek: gevşerse çizgi kırılır, gözle görürsün.' },
        { checklist: { id: 'sanayi-ana-hat', title: 'Ana hat bağlanmadan önce', items: [
          'Trafonun AG ana şalteri açık, kilitli ve etiketli; OG tarafı yetkilide',
          'Paralel kablolar aynı boyda kesildi, faz sırası iki uçta aynı',
          'Yalıtım ölçüldü: her damar, damarlar arası ve PE',
          'Pabuç kalıbı ve presi kesite uygun, sıkım sonrası çekme denendi',
          'Civatalar torkla sıkıldı ve işaretlendi',
          'Kablo ağırlığı pabuca değil kelepçeye biniyor',
          'Rakor ya da sac geçişinde bütün fazlar aynı açıklıkta',
          'Yangın geçişleri kapatıldı ve etiketlendi',
        ] } },
      ],
    },
    {
      id: 'salter-secicilik',
      title: 'Kompakt ve açık tip şalter: ayar ve seçicilik',
      blocks: [
        { p: '63–100 A’in üstünde otomat (MCB) yerini **kompakt şaltere** (MCCB), ana girişte 630–800 A’den sonra **açık tip şaltere** (ACB) bırakır. Bunların en önemli farkı ayarlanabilir olmalarıdır; ve sahada bulunan şalterlerin çoğu **fabrika ayarında** unutulmuştur. Fabrika ayarı çoğunlukla en yüksek değerdedir: kablo korunmaz.' },
        {
          table: {
            head: ['Ayar', 'Adı', 'Ne yapar?', 'Nasıl seçilir?'],
            rows: [
              ['I<sub>r</sub>', 'uzun süreli (aşırı yük)', 'kabloyu ve yükü ısınmadan korur', 'yük akımı ≤ I<sub>r</sub> ≤ kablonun gerçek taşıma akımı'],
              ['t<sub>r</sub>', 'uzun süre gecikmesi', 'kalkış akımına izin verir', 'motorlu yükte daha uzun'],
              ['I<sub>sd</sub>', 'kısa süreli', 'uzaktaki ve zayıf kısa devreyi görür', 'alt şalterin ani açmasının en az 1,3–1,5 katı; hat sonu arıza akımının altında'],
              ['t<sub>sd</sub>', 'kısa süre gecikmesi', 'alttakine açması için zaman tanır', '0,1–0,4 s; yalnız I<sub>cw</sub> değeri olan şalterde'],
              ['I<sub>i</sub>', 'ani (mıknatıslı)', 'büyük kısa devrede beklemeden açar', 'çıkışlarda 5–10 × I<sub>n</sub>; seçicilik istenen ana şalterde kapalı ya da çok yüksek'],
              ['I<sub>g</sub>', 'toprak arızası', 'faz–PE arızasını düşük akımda görür', 'projeye göre; RCD’nin yerine geçmez'],
            ],
          },
        },
        { p: 'Etikette iki kesme değeri görürsün: **I<sub>cu</sub>** (bir kez kesebildiği en büyük akım; sonrasında şalter emekliye ayrılabilir) ve **I<sub>cs</sub>** (kestikten sonra çalışmayı sürdürebildiği akım). Ana panoda I<sub>cs</sub> değeri bara kısa devre akımından büyük olanı seç.' },
        { fig: FIG_LSI, caption: `Mavi eğri ana şalter, turuncu eğri çıkış şalteri. Eğriler birbirine değmediği sürece arızada önce alttaki açar. Çıkış şalteri ${bin(MC.Ii)} A’in üstünde hemen açarken ana şalter ${bin(AC.Isd)} A’e kadar bekler, üstünde de ${fmt(AC.tsd)} saniye geciktirir. Kırık çizgi baradaki en büyük kısa devre akımıdır.` },
        {
          example: {
            title: 'Ana ve çıkış şalterini ayarlamak',
            q: `${TR} kVA trafonun ana şalteri ${AC.In} A açık tip. Altında ${MC.In} A kompakt şalter, ${FL.L} m uzaktaki motor panosunu 4 × ${FL.S} mm² + ${FL.PE} mm² PE ile besliyor; yük ${MC.Ir} A. Ayarlar ne olmalı, hat ucundaki faz–PE arızasında şalter açar mı?`,
            given: [`trafo ${fmt(TR_I, 0)} A`, `bara I<sub>k</sub> = ${fmt(TR_IK)} kA`, `ana kablo ${fmt(pbCap(PB_SEL), 0)} A`],
            steps: [
              `Ana I<sub>r</sub>: ${fmt(TR_I, 0)} / ${AC.In} = ${fmt(TR_I / AC.In, 2)} → kademe ${fmt(AC.kr, 2)} → **${fmt(AC.Ir, 0)} A** (kablonun ${fmt(pbCap(PB_SEL), 0)} A’inden küçük, uygun).`,
              `Çıkış I<sub>r</sub> = **${MC.Ir} A**, ani açma ${MC.ki} × ${MC.In} = **${bin(MC.Ii)} A**.`,
              `Seçicilik: ana I<sub>sd</sub> ≥ ${fmt(SEL_K)} × ${bin(MC.Ii)} = ${bin(SEL_K * MC.Ii)} A → ${AC.ksd} × I<sub>r</sub> = **${bin(AC.Isd)} A**, gecikme ${fmt(AC.tsd)} s, ani açma kapalı.`,
              `Ana şalter kısa devreyi ${fmt(AC.tsd)} s taşıyacağı için I<sub>cw</sub> değeri ${fmt(TR_IK)} kA’in üstünde olmalı.`,
              `Hat sonunda faz–PE arızası: trafo ve kablo empedansı toplamı ${fmt(Math.hypot(FL_R, FL_X), 4)} Ω → 0,95 × 230 / ${fmt(Math.hypot(FL_R, FL_X), 4)} ≈ **${bin(FL_IK)} A**. Çıkış şalterinin ${bin(MC.Ii)} A’lik ayarının %20 toleranslı üst sınırı ${bin(1.2 * MC.Ii)} A; arıza akımı bunun üstünde → **hemen açar**.`,
            ],
            result: `Ana: I<sub>r</sub> ${fmt(AC.Ir, 0)} A, I<sub>sd</sub> ${bin(AC.Isd)} A, ${fmt(AC.tsd)} s. Çıkış: I<sub>r</sub> ${MC.Ir} A, I<sub>i</sub> ${bin(MC.Ii)} A. Hat uzasaydı ya da PE incelseydi ani açma ayarını düşürmek gerekirdi.`,
          },
        },
        { h: 'Seçicilik türleri' },
        { list: [
          '**Tam seçicilik:** Alt şalter, bulunduğu noktadaki en büyük kısa devreye kadar her arızada tek başına açar.',
          '**Kısmi seçicilik:** Belli bir akıma kadar alt şalter, üstünde ikisi birden açar. Sınırı üreticinin **seçicilik tablosu** verir; iki kompakt şalter arasında yalnız eğriye bakmak yetmez.',
          '**Geri koruma (kaskad):** Üstteki, alttakinin kesme gücü yetmediğinde ona yardım eder. Ucuzdur ama seçiciliği bozar: arızada üstteki de açar.',
          '**Toprak arızası kademesi:** Ana girişte I<sub>g</sub> ya da gecikmeli kaçak akım rölesi varsa alttaki kaçak korumalarından daha yavaş ve daha yüksek ayarlanır.',
        ] },
        { box: 'mistake', title: '“Atıyor, ayarı sonuna açtım”', text: 'Kompakt şalterin düğmesini en yükseğe çevirmek kabloyu koruyan tek elemanı iptal etmektir. Önce akımı ölç: gerçekten aşırı yük mü, yanlış ayar mı, ısınmış klemens mi? Ayarı değiştiriyorsan eski ve yeni değeri, tarihi ve nedeni panonun içindeki karta yaz.' },
        { box: 'tip', text: 'Kısa devreden sonra açan şalteri hemen kapatma. Önce **arızayı bul**, yalıtımı ölç; sonra şalterin ark hücrelerine, kontaklarına ve pabuçlarına bak. Büyük bir kısa devre kesmiş kompakt şalteri değiştirmek, ikinci arızada patlamasını beklemekten ucuzdur.' },
      ],
    },
    {
      id: 'kompanzasyon',
      title: 'Kompanzasyon panosu: hesap, kademe, röle, reaktör',
      blocks: [
        { p: 'Kompanzasyonun ne olduğu ve Q<sub>c</sub> formülü **Üç faz, motorlar ve kumanda** bölümünde, k katsayıları tablosu **Hızlı başvuru** bölümünde. Burada panonun kendisi var: kademeler nasıl seçilir, röle nasıl ayarlanır, akım trafosu nereye konur, harmonik ne yapar ve faturadaki kapasitif ceza nereden gelir.' },
        { h: 'Faturadaki sınırlar' },
        {
          table: {
            head: ['Abone', 'Endüktif / aktif en çok', 'Kapasitif / aktif en çok', 'Endüktif sınırın cos φ karşılığı'],
            rows: [
              ['Kurulu gücü 50 kVA ve üstü', '%20', '%15', fmt(cosR(0.2), 3)],
              ['Kurulu gücü 50 kVA’nın altı', '%33', '%20', fmt(cosR(0.33), 3)],
              ['Tek fazlı ve 15 kW’a kadar', 'kapsam dışı', 'kapsam dışı', '—'],
            ],
          },
        },
        { p: `Sınırlar **aylık enerjiye** bakar: kVArh / kWh. Yani cos φ’nin bir anda 0,85’e düşmesi değil, ay boyunca biriken oran önemlidir. %20 sınırının cos φ karşılığı ${fmt(cosR(0.2), 2)}’dir; hedefi 0,95 seçmek 50 kVA üstünde ceza yedirir. Aşımda reaktif enerjinin tamamının faturalandığı yaygın olarak anlatılır; oranları, kapsamı ve hesap biçimini **yürürlükteki EPDK tarifesinden** kontrol et.` },
        {
          example: {
            title: 'Faturayı okumak',
            q: `Bir ayda aktif ${bin(FT.a)} kWh, endüktif ${bin(FT.l)} kVArh, kapasitif ${bin(FT.c)} kVArh. Kurulu güç 50 kVA’nın üstünde. Ceza var mı? İşletme ayda ${FT.h} saat çalışıyorsa ne kadar kondansatör eksik?`,
            given: [`aktif ${bin(FT.a)} kWh`, `endüktif ${bin(FT.l)}`, `kapasitif ${bin(FT.c)}`],
            steps: [
              `Endüktif oran: ${bin(FT.l)} / ${bin(FT.a)} = **%${fmt(FT_L)}** > %20 → sınır aşılmış.`,
              `Kapasitif oran: ${bin(FT.c)} / ${bin(FT.a)} = %${fmt(FT_C)} < %15 → uygun.`,
              `Sınıra inmek için en az ${bin(FT_X)} kVArh, güvenli %10’a inmek için ${bin(FT_T)} kVArh azaltılmalı.`,
              `${bin(FT_T)} / ${FT.h} saat ≈ **${fmt(FT_T / FT.h, 0)} kVAr** ortalama eksik.`,
            ],
            result: `Ceza var. Önce mevcut panonun **çalışıp çalışmadığına** bak: sigortası atmış ya da şişmiş bir ${Math.ceil(FT_T / FT.h / 5) * 5} kVAr kademe tam bu tabloyu yapar. Yeni pano almadan önce kademelerin akımını ölç.`,
          },
        },
        {
          calc: {
            title: 'Reaktif oran kontrolü (aylık fatura)',
            inputs: [
              { k: 'g', label: 'Kurulu güç', v: 1, options: [[1, '50 kVA ve üstü'], [2, '50 kVA altı']] },
              { k: 'a', label: 'Aktif', v: 62000, unit: 'kWh' },
              { k: 'l', label: 'Endüktif', v: 14500, unit: 'kVArh' },
              { k: 'c', label: 'Kapasitif', v: 3100, unit: 'kVArh' },
              { k: 'h', label: 'Aylık çalışma', v: 400, unit: 'saat' },
            ],
            out: ({ g, a, l, c, h }) => {
              if (!(a > 0) || !(l >= 0) || !(c >= 0) || !(h > 0)) return 'Aktif enerji ve çalışma süresi sıfırdan büyük olmalı.';
              const [ml, mc] = g === 2 ? [33, 20] : [20, 15];
              const rl = (l / a) * 100;
              const rc = (c / a) * 100;
              const need = Math.max(0, (l - (ml / 200) * a) / h);
              return `Endüktif **%${fmt(rl)}** (sınır %${ml}) ${rl > ml ? '**aşım**' : 'uygun'} · kapasitif **%${fmt(rc)}** (sınır %${mc}) ${rc > mc ? '**aşım**' : 'uygun'}.\n${rl > ml ? `Oranı sınırın yarısına indirmek için ortalama ≈ ${fmt(need, 0)} kVAr daha gerekir; önce arızalı kademe ara.` : rc > mc ? 'Fazla kondansatör devrede kalıyor: sabit kademeyi, röle ayarını ve gece yükünü kontrol et.' : 'Her ay aynı gün bu oranı yaz; yükselme arızayı erken haber verir.'}`;
            },
          },
        },
        { h: 'Panonun yapısı' },
        { fig: FIG_COMP, caption: 'Merkezi kompanzasyon: akım trafosu tesisin toplam akımını, röle iki fazın gerilimini görür; cos φ’ye göre kademeleri çeker ve bırakır. Her kademede sigorta, kondansatör kontaktörü, (harmonikli tesiste) reaktör ve kondansatör vardır.' },
        { steps: [
          `**Güç:** Örnek atölyede P = ${fmt(P_D, 0)} kW, cos φ ${fmt(CP.c1, 2)} → ${fmt(CP.c2, 2)}: Q<sub>c</sub> = ${fmt(P_D, 0)} × (${fmt(tan(CP.c1), 3)} − ${fmt(tan(CP.c2), 3)}) = **${fmt(CP_Q, 0)} kVAr**. Büyüme ve yaşlanma payıyla ${CP_T} kVAr kurulur.`,
          `**Kademe:** ${CP.steps.join(' + ')} = ${CP_T} kVAr. İlk kademe küçük tutulur; röle ${CP.steps[0]} kVAr adımlarla her değeri kurabilir. Hepsi büyük olsaydı küçük yükte ya eksik ya fazla kalırdı.`,
          '**Sıra:** Aynı güçteki kademeler dönüşümlü çekilir; hepsi eşit yaşlanır.',
          '**Sigorta ve kablo:** Kondansatör akımı harmonik ve toleransla artar; sigorta ve kablo anma akımının yaklaşık **1,5 katına** göre seçilir.',
          '**Kontaktör:** Sıradan motor kontaktörü değil, ön dirençli **kondansatör kontaktörü** (AC-6b). Boş kondansatör şebekeye bağlanırken anma akımının onlarca katını bir an çeker.',
        ] },
        { table: { head: ['Kademe (400 V)', 'Anma akımı', '× 1,5', 'Tipik sigorta', 'Tipik bakır kesit (PVC, kısa pano içi)'], rows: T_STEP } },
        { h: 'Reaktif güç rölesinin ayarı' },
        {
          table: {
            head: ['Ayar', 'Ne yazılır?', 'Yanlışsa'],
            rows: [
              ['Hedef cos φ', `${fmt(0.98, 2)}–1,00 endüktif`, 'düşük: endüktif ceza; kapasitif tarafta: kapasitif ceza'],
              ['Akım trafosu oranı', `ör. ${CP.ct}/5`, 'kademeler erken ya da geç devreye girer'],
              ['C/k (tepki eşiği)', 'ilk kademeye göre hesaplanır; yeni röleler kendisi bulur', 'küçük: sürekli çek-bırak; büyük: hiç çekmez'],
              ['Kademe güçleri', 'gerçek değerler', 'röle yanlış kademeyi seçer'],
              ['Yeniden bağlama süresi', 'kondansatörün boşalma süresinden uzun (çoğu kez 60 s ve üstü)', 'dolu kondansatöre ters fazda bağlanma, patlama'],
              ['Bağlantı biçimi', 'AT hangi fazda, gerilim hangi iki fazda', 'röle endüktifi kapasitif sanır'],
            ],
          },
        },
        { formula: 'C/k ≈ 0,65 · Q_1 / (√3 · U · k)', where: 'C/k: rölenin akım girişinde kademeyi çektirecek eşik akım (A) · Q_1: ilk kademenin gücü (VAr) · U: 400 V · k: akım trafosu oranı.' },
        { p: `Örnekte: 0,65 × ${bin(CP.steps[0] * 1000)} / (1,732 × 400 × ${CP.ct / 5}) = **${fmt(CK, 3)} A**. Bazı üreticiler katsayı olarak 2/3 kullanır, bazıları katsayısız Q/k oranını ister; kendi rölenin kılavuzundaki tanıma bak.` },
        { h: 'Akım trafosu: en sık hata burada' },
        { fig: FIG_CT, caption: 'Akım trafosu, yüklerin ve kondansatörlerin **ikisinden de önce**, ana girişte olmalıdır. Yalnız yük kolundaysa röle kondansatörün etkisini hiç görmez ve elindeki bütün kademeleri çeker.' },
        { list: [
          'AT hangi fazdaysa röleye çoğunlukla **diğer iki fazın** gerilimi verilir (AT L1’de → L2-L3). Faz–nötr gerilimiyle çalışan röleler de vardır; şemasına bak.',
          'S1-S2 (k-l) uçları ters bağlanırsa röle yönü şaşırır; yeni röleler bunu kendisi düzeltebilir.',
          'Akım trafosunun ikincili **yük altında asla açılmaz**. Röleyi sökmeden önce S1-S2 kısa devre klemensi kapatılır. S2 ucu bir noktadan topraklanır.',
          'Primer akım çok büyük seçilirse (ör. 100 A çeken yerde 1500/5) röle küçük yükte kör olur.',
        ] },
        { live: 'kompanzasyon' },
        { h: 'Kapasitif ceza neden çoğaldı?' },
        { p: 'LED armatürler, bilgisayarlar, UPS’ler ve sürücüler hafif **kapasitif** çalışır. Gece ve hafta sonu motorlar durunca bu yükler ve devrede unutulmuş sabit kondansatörler kalır; aktif tüketim çok az olduğundan oran hızla büyür.' },
        { p: `Örnek: kurulu gücü 50 kVA’nın altında, ayda ${bin(NG.a)} kWh tüketen bir atölyede ${NG.q} kVAr sabit kondansatör, işin durduğu ${NG.h} saat boyunca devrede kalırsa ${bin(NG.q * NG.h)} kVArh kapasitif yazar: %${fmt(NG_C, 0)}. %20’lik sınırın iki katıdır.` },
        { list: [
          'Sabit kademeyi kaldır ya da zaman saatiyle değil, **yükün kontaktörüyle** birlikte çektir.',
          'Kondansatörlerin tamamı devre dışıyken bile kapasitifse çözüm **şönt reaktördür**: rölenin endüktif kademesiyle ya da tristörlü sürücüyle ayarlanır.',
          'Fazlar dengesizse (tek fazlı yükler) üç faz ölçen röle ve tek fazlı kademeler gerekir.',
          'OG’den ölçülen tesiste trafonun boştaki reaktif gücü de sayaca yazar; projeci küçük bir sabit kademe ekler.',
        ] },
        { h: 'Harmonik ve filtreli (reaktörlü) kompanzasyon' },
        { formula: 'n = √(S_k / Q_c)     f_r = 50 / √p', where: 'n: trafo ile kondansatörün rezonansa girdiği harmonik derecesi · S_k: baranın kısa devre gücü (kVA) · Q_c: devredeki kondansatör (kVAr) · f_r: reaktörlü kademenin ayar frekansı (Hz) · p: reaktör oranı (0,07 = %7).' },
        { p: `${TR} kVA, %${ukOf(TR)} trafoda S<sub>k</sub> = ${TR} / 0,0${ukOf(TR)} = ${bin(SK)} kVA. Devrede ${CP_T} kVAr varken n = √(${bin(SK)} / ${CP_T}) = ${fmt(nRes(CP_T))}. Kademeler değiştikçe n de gezer: ${fmt(SK / 169, 0)} kVAr’da 13., ${fmt(SK / 121, 0)} kVAr’da 11. harmonikle çakışır; pano ${fmt(SK / 49, 0)} kVAr’a büyütülseydi sıra 7. harmoniğe gelirdi. Sürücüler tam bu dereceleri (5, 7, 11, 13) üretir; çakışma anında kondansatör akımı katlanır, sigorta atar, kondansatör şişer.` },
        {
          table: {
            head: ['Reaktör oranı p', 'Ayar frekansı', '400 V’ta kondansatör gerilimi', 'Tipik kullanım'],
            rows: [
              ['%5,67', `${fmt(fr(5.67), 0)} Hz`, `${fmt(ucOf(5.67), 0)} V`, '5. harmonik baskın, orta düzey'],
              ['%7', `${fmt(fr(7), 0)} Hz`, `${fmt(ucOf(7), 0)} V`, 'en yaygın: sürücülü tesis'],
              ['%14', `${fmt(fr(14), 0)} Hz`, `${fmt(ucOf(14), 0)} V`, '3. harmonik yüksek: çok LED, bilgisayar, tek fazlı doğrultucu'],
            ],
          },
        },
        { p: `Reaktör kondansatörün gerilimini **yükseltir**; bu yüzden 400 V’luk kondansatör reaktörle kullanılmaz, 440–525 V anma gerilimli seçilir. ${RX.un} V’luk kondansatörle 400 V’ta ${RX.q} kVAr almak için etiket gücü ${RX.q} × (${RX.un}/400)² × (1 − 0,0${RX.p}) = **${fmt(RX_Q)} kVAr** olmalıdır. Reaktör ve kondansatör takım olarak alınır; panoda reaktörlü ve reaktörsüz kademe **karıştırılmaz**.` },
        { box: 'warn', title: 'Şalter inince kondansatör hemen boşalmaz', text: 'Kondansatörün üzerindeki direnç gerilimi 75 V’un altına en çok 3 dakikada indirir; direnç kopuksa hiç indirmez. Panoda çalışmadan önce en az 5 dakika bekle, üç uç arasını ölç, sonra kısa devre ederek topraklı bırak. Şişmiş ya da sızdırmış kondansatöre çıplak elle dokunma; alanı havalandır, eldivenle değiştir.' },
        { checklist: { id: 'sanayi-kompanzasyon', title: 'Kompanzasyon panosu kontrolü (yetkili kişi)', items: [
          'Fatura: endüktif ve kapasitif oran son üç ayda yazıldı',
          'Röle ekranındaki cos φ, analizörün gösterdiğiyle aynı',
          'Her kademe elle çektirildi, üç faz akımı ölçüldü ve etiketle karşılaştırıldı',
          'Akımı %10’dan fazla düşmüş kademe işaretlendi, değiştirilecek',
          'NH sigortalar sağlam, altlıkları soğuk',
          'Kontaktör ön dirençleri kararmamış',
          'Kondansatörlerde şişme, yağ, koku yok; pano fanı ve filtresi temiz',
          'Gece ve hafta sonu devrede kalan kademe var mı bakıldı',
        ] } },
      ],
    },
    {
      id: 'enerji-kalitesi',
      title: 'Enerji kalitesi: harmonik, nötr akımı, dengesizlik, çukur',
      blocks: [
        { p: '“Sigorta atmıyor, akım normal, ama trafo sıcak, nötr kablosu kararmış, sürücüler ara ara hata veriyor.” Bu cümle bir enerji kalitesi sorununu anlatır. Sıradan ölçü aletleri bunu göstermez: **gerçek etkin değer (True RMS)** ölçen pens ve bir enerji kalitesi analizörü gerekir.' },
        { h: 'Harmonik nedir, nereden gelir?' },
        { p: 'Sürücü, LED sürücüsü, UPS, bilgisayar ve kaynak makinesi gerilim sinüs olsa bile akımı kesik kesik, darbeler hâlinde çeker. Bu akım, 50 Hz’in katlarındaki dalgaların toplamıdır: 150 Hz (3.), 250 Hz (5.), 350 Hz (7.)… Üç fazlı sürücüler 5. ve 7., tek fazlı elektronik yükler 3. harmoniği üretir.' },
        { formula: 'THD = √(I_3^2 + I_5^2 + I_7^2 + …) / I_1 × 100', where: 'I_1: 50 Hz’lik temel akım · I_3, I_5…: harmonik akımları. Toplam etkin akım: I = √(I<sub>1</sub>² + I<sub>3</sub>² + I<sub>5</sub>² + …).' },
        { fig: FIG_NEU, caption: `Üç fazda eşit yük, her fazda %${HN.h3} üçüncü harmonik. 50 Hz’lik bileşenler nötrde birbirini götürür; üçüncü harmonikler ise üç fazda aynı anda tepe yapar ve nötrde **toplanır**. Nötrden 150 Hz’lik büyük bir akım geçer.` },
        {
          example: {
            title: 'Dengeli yükte bile nötr ısınıyor',
            q: `Ofis katını besleyen hatta faz başına temel akım ${HN.i1} A; 3. harmonik %${HN.h3}, 5. harmonik %${HN.h5}. Fazdan ve nötrden kaç amper geçer?`,
            given: [`I<sub>1</sub> = ${HN.i1} A`, `3. harmonik ${(HN.h3 * HN.i1) / 100} A`, `5. harmonik ${(HN.h5 * HN.i1) / 100} A`],
            steps: [
              `Faz akımı: √(${HN.i1}² + ${(HN.h3 * HN.i1) / 100}² + ${(HN.h5 * HN.i1) / 100}²) = **${fmt(HN_F, 0)} A**.`,
              `5. harmonik üç fazda birbirini götürür; nötrde yalnız 3. ve katları toplanır.`,
              `Nötr akımı: 3 × ${(HN.h3 * HN.i1) / 100} = **${fmt(HN_N, 0)} A**; faz akımından büyük.`,
              `Akımın THD’si: √(${HN.h3}² + ${HN.h5}²) = %${fmt(HN_T, 0)}.`,
            ],
            result: `Nötr, fazdan %${fmt((HN_N / HN_F - 1) * 100, 0)} fazla akım taşıyor. Kesit **nötr akımına göre** seçilir; nötrü yarım kesit yapılmış eski hatlar bu yüzden yanar.`,
          },
        },
        {
          table: {
            head: ['Faz akımındaki 3. harmonik', 'Kesit neye göre seçilir?', 'Taşıma katsayısı'],
            rows: [
              ['%15’e kadar', 'faz akımı', '1,00'],
              ['%15–33', 'faz akımı', '0,86'],
              ['%33–45', '**nötr akımı**', '0,86'],
              ['%45’in üstü', '**nötr akımı**', '1,00'],
            ],
          },
        },
        { p: 'Dört ve beş damarlı kablolarda üçüncü harmonik için katsayılar (IEC 60364-5-52’nin bilgi eki). Nötr de yüklü iletken sayıldığı için kablo daha çok ısınır.' },
        {
          calc: {
            title: 'Üçüncü harmonik → nötr akımı ve kesit kararı',
            inputs: [
              { k: 'i', label: 'Fazın 50 Hz akımı', v: 100, unit: 'A' },
              { k: 'h', label: '3. harmonik', v: 40, unit: '%' },
              { k: 'x', label: 'Diğer harmonikler', v: 20, unit: '%' },
            ],
            out: ({ i, h, x }) => {
              if (!(i > 0) || !(h >= 0) || !(x >= 0)) return 'Akım sıfırdan büyük, yüzdeler sıfır ya da büyük olmalı.';
              const f = i * Math.sqrt(1 + (h / 100) ** 2 + (x / 100) ** 2);
              const n = (3 * h * i) / 100;
              const [base, k] = h <= 15 ? [f, 1] : h <= 33 ? [f, 0.86] : h <= 45 ? [n, 0.86] : [n, 1];
              return `Faz ≈ **${fmt(f, 0)} A**, nötr ≈ **${fmt(n, 0)} A**.\nKablo tablosunda aranacak akım ≈ **${fmt(base / k, 0)} A** (${base === f ? 'faz' : 'nötr'} akımına göre, katsayı ${fmt(k, 2)}); döşeme ve sıcaklık katsayıları ayrıca uygulanır.`;
            },
          },
        },
        { h: 'Dengesizlik' },
        { p: `Fazlar arası gerilimler ${UB.join(', ')} V olsun. Ortalama ${fmt(UB_A)} V, en büyük sapma ${fmt(UB_D)} V: dengesizlik ${fmt(UB_D)} / ${fmt(UB_A)} = **%${fmt(UB_P)}**. Küçük görünür; ama motorun akım dengesizliği bunun birkaç katı olur ve sargının ısınması yüzde olarak yaklaşık 2 × (dengesizlik yüzdesi)² artar: burada 2 × ${fmt(UB_P)}² ≈ %${fmt(2 * UB_P ** 2, 0)}. %1’in altı iyidir; %2’yi geçince neden aranır: tek fazlı yüklerin dağılımı, gevşek bağlantı, atmış kondansatör sigortası.` },
        { h: 'Gerilim çukuru ve kesinti' },
        { p: 'Komşu fabrikada büyük bir motor kalktığında ya da şebekede bir arıza temizlenirken gerilim birkaç on ile birkaç yüz milisaniye düşer. Işıklar göz kırpar, ama asıl zarar kumandadadır: kontaktör bobini gerilim yarıya yaklaşınca bırakır, bütün hat durur.' },
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Ne ölçülür?', 'Çözüm yönü'],
            rows: [
              ['Nötr sıcak, fazlar normal', '3. harmonik', 'nötr akımı (True RMS), THD', 'nötr kesiti, yük dağılımı, filtre'],
              ['Kondansatör şişiyor, sigortası atıyor', 'rezonans', 'kademe akımı, 5./7. harmonik', 'reaktörlü kompanzasyon'],
              ['Trafo yükü %60, ama çok sıcak', 'harmonik kayıpları, havalandırma', 'THD, ortam sıcaklığı', 'yükü ayır, K-faktörlü trafo'],
              ['Kontaktörler birden bırakıyor', 'gerilim çukuru', 'olay kaydı (analizör)', 'kumandayı UPS’ten besle, gecikmeli bırakma modülü'],
              ['Sürücü “düşük/yüksek bara gerilimi”', 'çukur, kondansatör anahtarlaması', 'gerilim kaydı', 'şok bobini, kademe ayarı, yakalamalı kalkış'],
              ['Işıklar düzenli titriyor', 'kaynak, ark, hızlı değişen yük', 'kırpışma (flicker) değeri', 'ayrı besleme'],
              ['Motorlar sıcak, akımlar farklı', 'gerilim dengesizliği', 'üç faz arası gerilim', 'yük dağılımı, bağlantı kontrolü'],
            ],
          },
        },
        { box: 'note', title: 'Kalite sınırı kimin sorunu?', text: 'Şebekenin sana verdiği gerilimin niteliği TS EN 50160’ta tanımlıdır: normal işletmede haftanın %95’inde anma değerinin ±%10’u içinde, dengesizlik %2’ye, gerilim THD’si %8’e kadar. Senin şebekeye verdiğin harmonik akımın sınırı ise bağlantı anlaşmanda ve elektrik piyasası yönetmeliklerindedir. En az bir haftalık analizör kaydı olmadan kimse kimseyi suçlayamaz.' },
        { box: 'mistake', title: 'Ucuz pensle sürücü akımı ölçmek', text: 'Ortalama ölçüp sinüse göre ölçekleyen pens, darbeli akımda gerçek değerin %20–40 altını gösterebilir. “Akım normal, kablo neden sıcak?” sorusunun cevabı bazen yalnız ölçü aletidir. Sanayide True RMS pens kullan.' },
      ],
    },
    {
      id: 'motor-dairesi',
      title: 'Motor dairesi, CEE priz-fişler ve saha dağıtımı',
      blocks: [
        { h: 'Motor kumanda merkezi' },
        { p: 'Çok motorlu tesislerde bütün yol vericiler bir **motor kumanda merkezinde** (MCC) toplanır: her motorun kendi gözü, şalteri, kontaktörü, koruması ve lambası vardır. Çekmeceli tipte bozuk göz çıkarılıp yedeği takılır, ama göz içindeki ayarlar (termik, şalter) **o motora aittir**; yedeği takınca ayarı etikete göre yap.' },
        { list: [
          'Her gözün üzerinde motorun adı, gücü, akımı ve termik ayarı yazsın. “P-14 / 11 kW / 21 A” yazan bir etiket, gece yarısı arızasında yarım saat kazandırır.',
          'Uzaktaki motorun yanında **kilitlenebilir bakım şalteri** bulundur. Bakımcı kendi kilidini oraya takar.',
          'Pompa dairesinde pano, su baskınından yüksekte ve damlama hattının dışında olsun; oda havalansın.',
          'Elektrik kesilip gelince motorların **sırayla** kalkmasını sağla; hepsi birden kalkarsa ana şalter açar. Sıralı kalkış örneği **Otomasyon ve PLC’ye giriş** bölümünde.',
          'Kazan ve pompa dairelerinde yedek motoru haftada bir dönüşümlü çalıştır; yıllarca duran yedek, lazım olduğunda kalkmaz.',
        ] },
        {
          table: {
            head: ['Motor bakımı', 'Sıklık (tipik)', 'Neye bakılır?'],
            rows: [
              ['Dinleme, elle ve gözle', 'haftalık', 'ses, titreşim, koku, fan kapağı, sızıntı'],
              ['Üç faz akımı', 'aylık (kritik motor)', 'etiketle ve geçen ayla karşılaştır; fark %5–10’u geçmesin'],
              ['Rulman yağlama', 'etiketteki gres tipi, miktarı ve saatine göre', 'fazla gres de rulmanı ısıtır'],
              ['Titreşim ölçümü', '3–6 ay', 'eğilim: değer değil, **artış** önemlidir'],
              ['Yalıtım direnci', 'yılda bir, uzun duruştan sonra', 'sürücü ve kart ayrılmış, sonuç kayıtlı'],
              ['Klemens kutusu ve rakor', 'yılda bir', 'gevşek pabuç, nem, bozuk conta'],
            ],
          },
        },
        { h: 'CEE (sanayi tipi) priz ve fişler' },
        { p: 'Mavi, kırmızı, sarı… Renk, prizin **gerilimini** gösterir; kılavuz yuvasına göre PE ucunun yeri (saat konumu) de yanlış gerilime takılmayı önler. TS EN IEC 60309 serisi bu sistemi tanımlar. Akımlar 16, 32, 63 ve 125 A’dir; boy büyüdükçe fiş küçüğüne girmez.' },
        { fig: FIG_CEE, caption: 'Yaygın CEE prizler. En kalın uç PE’dir ve 230 V mavi ile 400 V kırmızı prizde kılavuzla aynı hizada, saat 6 yönündedir. Soğutmalı konteyner gibi özel kullanımlarda 3 yönünde olanı vardır; zorlasan da birbirine girmez.' },
        {
          table: {
            head: ['Renk', 'Gerilim aralığı (50/60 Hz)', 'Sahada'],
            rows: [
              ['Mor', '20–25 V', 'çok düşük gerilimli el lambası'],
              ['Beyaz', '40–50 V', 'dar ve iletken yerde el aleti'],
              ['Sarı', '100–130 V', 'yalıtım trafolu şantiye aletleri (bazı ülkelerde)'],
              ['Mavi', '200–250 V', 'tek fazlı makine, karavan, tezgâh'],
              ['Kırmızı', '380–480 V', 'üç fazlı makine; 4 uçlu (nötrsüz) ya da 5 uçlu (nötrlü)'],
              ['Siyah', '500–690 V', 'maden, büyük makine'],
            ],
          },
        },
        { list: [
          '**4 uç mu 5 uç mu?** Yalnız motor besleyen makinede nötr gerekmez. Kumandasında 230 V kullanan makine 5 uç ister. Olmayan nötr yerine **PE kullanmak** gövdeyi elektriklendirir; kesinlikle yapılmaz.',
          '**Faz sırası:** Atölyedeki bütün kırmızı prizlerde sıra aynı olmalı. Taşınan makine bir prizde ters dönmesin; yeni prizleri faz sırası ölçerle tek tek dene.',
          '**Koruma:** 32 A’e kadar genel kullanım prizi **30 mA RCD** ile korunur. Üç fazlı sürücülü makine takılacaksa RCD’nin **B tipi** olması gerekebilir; makinenin kılavuzuna bak.',
          '**63 ve 125 A:** Çoğunda, güç uçlarından önce ayrılan bir pilot kontak yeri vardır; kilitleme devresine bağlanırsa fiş yük altında çıkarılamaz. Kilitli-şalterli priz en güvenlisidir.',
          '**Kablo:** Seyyar hatta ağır hizmet kauçuk (H07RN-F). Tipik: 16 A için 2,5 mm², 32 A için 6 mm², 63 A için 16 mm², 125 A için 35 mm²; uzun hatta gerilim düşümü hesaplanır.',
        ] },
        { box: 'tip', title: 'Duvar kutusu yap, uzatma yapma', text: 'Atölyeye 15–20 m’de bir, içinde koruması olan priz kutusu (1 × 32 A 5 uçlu, 1 × 16 A 5 uçlu, 2 × 230 V) koymak, yerdeki uzatma kablolarını bitirir. Yerde kablo yoksa forklift ezmez, kimse takılmaz.' },
        { box: 'mistake', title: '4 uçlu makineyi 5 uçlu fişle “uydurmak”', text: 'Makinenin kablosunda nötr yoksa 5 uçlu fişin N ucu **boş** bırakılır ve etiketlenir. PE’yi N’ye köprüleyen fişler yıllarca çalışıyor görünür; bir gün nötr kopar ve makinenin gövdesi 230 V olur.' },
      ],
    },
    {
      id: 'exproof',
      title: 'Patlayıcı ortamlar (exproof): bölgeler ve temel kurallar',
      blocks: [
        { p: 'Boya kabini, akaryakıt dolum yeri, solvent deposu, LPG istasyonu, un ve ağaç tozu silosu, biyogaz tesisi… Buralarda bir kıvılcım, hatta sıcak bir yüzey patlama başlatır. “Exproof”, yalnız kalın gövdeli armatür demek değildir; **bölgenin sınıflandırılması, cihazın o bölge için belgeli olması ve montajın buna uygun yapılması** demektir. Üçünden biri eksikse en pahalı armatür bile işe yaramaz.' },
        { box: 'warn', title: 'Sınırını bil', text: 'Bölgeleri elektrikçi belirlemez. İşveren, yönetmelik gereği **patlamadan korunma dokümanını** hazırlatır; bölge planı, cihaz kategorileri ve çalışma izni oradadır. Bu alanlarda çalışacak kişinin ayrıca eğitimi gerekir. Doküman yoksa işe başlama, yazılı iste.' },
        {
          table: {
            head: ['Bölge (gaz / toz)', 'Patlayıcı karışım ne sıklıkta var?', 'Örnek', 'En az cihaz kategorisi'],
            rows: [
              ['0 / 20', 'sürekli ya da uzun süreli', 'tank içi, silo içi', '1G / 1D'],
              ['1 / 21', 'normal çalışmada ara sıra', 'dolum ağzı, havalık çevresi, torba ağzı', '2G / 2D'],
              ['2 / 22', 'normalde yok, olursa kısa süreli', 'flanş ve vana çevresi, toz birikebilen alan', '3G / 3D'],
            ],
          },
        },
        { fig: FIG_EX, caption: 'Havalıklı bir solvent tankında tipik bölgeler (şematik). Tankın içi bölge 0, havalığın yakın çevresi bölge 1, daha geniş çevre ve havadan ağır buharın yayıldığı yere yakın kat bölge 2’dir. Gerçek ölçüler hesapla ve dokümanla belirlenir.' },
        { h: 'Etiketi okumak' },
        { p: 'Altıgen içindeki Ex işaretinden sonra gelen yazıya bak. Örnek: `II 2G Ex db IIB T4 Gb`. Soldan sağa: **II** yer üstü sanayi (I: maden), **2G** kategori 2, gaz; **db** koruma tipi (alev sızdırmaz gövde); **IIB** gaz grubu; **T4** en yüksek yüzey sıcaklığı sınıfı; **Gb** koruma düzeyi.' },
        {
          table: {
            head: ['Koruma tipi', 'Fikri', 'Montajda kritik nokta'],
            rows: [
              ['Ex d (alev sızdırmaz)', 'patlama içeride kalır, alev dışarı sızmaz', 'flanş yüzeyi çizilmez, conta eklenmez, bütün civatalar takılı'],
              ['Ex e (artırılmış güvenlik)', 'ark ve ısınma oluşmaz', 'klemens torku, boş iletken bırakmama, uygun rakor'],
              ['Ex i (kendinden güvenli)', 'enerji ateşlemeye yetmez', 'bariyer, mavi kablo, diğer devrelerden ayrı'],
              ['Ex t (toz)', 'toz giremez, yüzey soğuk', 'IP6X, düzenli toz temizliği'],
              ['Ex p, m, n, o', 'basınçlı, dökme reçineli, kıvılcımsız, yağlı', 'üretici talimatı'],
            ],
          },
        },
        {
          table: {
            head: ['Sınıf', 'En yüksek yüzey sıcaklığı', 'Sınıf', 'En yüksek yüzey sıcaklığı'],
            rows: [
              ['T1', '450 °C', 'T4', '135 °C'],
              ['T2', '300 °C', 'T5', '100 °C'],
              ['T3', '200 °C', 'T6', '85 °C'],
            ],
          },
        },
        {
          example: {
            title: 'Tozlu ortamda yüzey sıcaklığı sınırı',
            q: `Bir öğütme odasında tozun havadaki tutuşma sıcaklığı ${DS.cloud} °C, 5 mm’lik toz tabakasının tutuşma sıcaklığı ${DS.layer} °C. Armatür ve motor yüzeyi en çok kaç derece olabilir?`,
            given: [`bulut ${DS.cloud} °C`, `tabaka (5 mm) ${DS.layer} °C`],
            steps: [
              `Bulut kuralı: tutuşma sıcaklığının 2/3’ü → ${DS.cloud} × 2/3 = **${fmt(DS_A, 0)} °C**.`,
              `Tabaka kuralı: 75 °C pay → ${DS.layer} − 75 = **${DS_B} °C**.`,
              `İkisinden **küçüğü** geçerlidir: ${Math.min(DS_A, DS_B)} °C.`,
            ],
            result: `Etiketinde ${Math.min(DS_A, DS_B)} °C’den düşük yüzey sıcaklığı yazan (ör. T135 °C) toz için belgeli cihaz seçilir. Toz tabakası 5 mm’yi aşarsa sınır daha da düşer; en ucuz önlem temizliktir.`,
          },
        },
        { h: 'Elektrikçi için saha kuralları' },
        { list: [
          'Çalışma izni ve gaz ölçümü olmadan pano, buat ya da armatür kapağı açma. “**Enerji altında açmayın**” yazısı burada kelimesi kelimesine geçerlidir; bazı cihazlarda enerji kesildikten sonra da bekleme süresi vardır.',
          'Rakor, cihazın koruma tipine ve kablonun çapına uygun ve **belgeli** olacak. Kullanılmayan girişler belgeli kör tapayla kapatılır; bant ya da silikon kapatmaz.',
          'Ex cihazda delik açma, boya kazıma, parça uydurma yok. Onarım, yalnız bu konuda yetkin atölyede.',
          'Mümkünse anahtar, priz, pano bölge **dışına** alınır. En güvenli exproof cihaz, orada olmasına gerek kalmayan cihazdır.',
          'Statik elektrik: tank, hortum, araç ve boru eşpotansiyele bağlanır. Dolumdan önce topraklama kablosu takılır.',
          'Cep telefonu, sıradan ölçü aleti ve akülü matkap da ateşleme kaynağıdır.',
        ] },
        { p: 'Dayanak: iş yeri tarafı için Çalışanların Patlayıcı Ortamların Tehlikelerinden Korunması Hakkında Yönetmelik (RG 30.04.2013 / 28633), cihaz tarafı için 2014/34/AB yönetmeliği (RG 30.06.2016 / 29758), tesisat ve bakım için TS EN 60079 serisi. Yürürlükteki metinleri kontrol et.' },
      ],
    },
    {
      id: 'yildirim',
      title: 'Yıldırımdan korunma: sınıflar, risk ve parafudr',
      blocks: [
        { p: 'Yıldırımlığın parçaları ve bina topraklamasıyla birleştirilmesi **Topraklama ve eşpotansiyel** bölümünde, parafudr tipleri ve kısa bağlantı kuralı **Sigortalar, kaçak akım ve aşırı gerilim** bölümünde. Burada sanayi binasında sorulan sorular var: gerekir mi, hangi sınıf, kablolar ne kadar uzak dursun, panoya hangi parafudr?' },
        { h: 'Risk değerlendirmesi' },
        { p: 'TS EN 62305-2, “yıldırımlık gerekir mi, hangi sınıf?” sorusunu hesapla cevaplar. Girdileri sahadan sen toplarsın: binanın ölçüleri, çevredeki daha yüksek yapılar, bölgenin yıldırım yoğunluğu, yapı malzemesi, içerideki insan sayısı, yangın yükü, patlayıcı bölge olup olmadığı, giren hatların türü ve uzunluğu. Sonuç kabul edilebilir riskten büyükse koruma sınıfı seçilir ve hesap yeniden yapılır. Hesap projecinindir; ama yanlış ölçüyle doğru sonuç çıkmaz.' },
        {
          table: {
            head: ['Koruma sınıfı', 'Yuvarlanan küre yarıçapı', 'Çatı kafesi', 'İniş iletkenleri arası (tipik)', 'En büyük akım', 'Tipik yer'],
            rows: [
              ['I', '20 m', '5 × 5 m', '10 m', '200 kA', 'patlayıcı madde, kritik tesis'],
              ['II', '30 m', '10 × 10 m', '10 m', '150 kA', 'patlayıcı bölge bulunan tesis, hastane'],
              ['III', '45 m', '15 × 15 m', '15 m', '100 kA', 'sanayi, okul, iş merkezi'],
              ['IV', '60 m', '20 × 20 m', '20 m', '100 kA', 'düşük riskli yapı'],
            ],
          },
        },
        { fig: FIG_LPS, caption: 'Yuvarlanan küre yöntemi: seçilen sınıfın küresini binanın çevresinde yuvarladığını düşün; kürenin değdiği her yer yıldırım alabilir. Solda çatının ortasındaki tek çubuk köşeleri korumuyor. Sağda çatı kenarındaki iletken küreyi üstünde tutuyor.' },
        { box: 'note', text: 'Erken uyarı aktif uçlu (aktif) yıldırımlıklar TS EN 62305 serisinde tanımlı değildir; projede hangi standardın istendiğine bak. Eski binalarda **radyoaktif yıldırımlık** görürsen sökme, dokunma, hurdaya verme; alanı kapat ve Nükleer Düzenleme Kurumu’na bildirilmesini sağla.' },
        { h: 'Ayırma mesafesi: kabloyu iletkenden uzak tut' },
        { p: 'Yıldırım anında iniş iletkeninin gerilimi yüzlerce kilovolta çıkar ve yakındaki kabloya, boruya, armatüre atlar. İkisi arasında ya **ayırma mesafesi** bırakılır ya da ikisi eşpotansiyele bağlanır.' },
        { formula: 's = k_i · k_c / k_m · l', where: 'k_i: sınıfa bağlı (I: 0,08; II: 0,06; III ve IV: 0,04) · k_c: akımın kaç iletkene bölündüğü (tek iletken 1; iki iletken 0,66; üç ve üstü 0,44) · k_m: malzeme (hava 1; tuğla, beton 0,5) · l: noktadan eşpotansiyel bağlantıya kadar iletken boyu (m).' },
        {
          example: {
            title: 'Çatıdaki klima kablosu iletkenden ne kadar uzak olmalı?',
            q: `Sınıf III, dört iniş iletkenli bir binada çatıdaki klimanın kablosu yıldırımlık iletkeninin yakınından geçiyor. Eşpotansiyel baraya kadar iletken boyu ${LP.l} m. Havada ve duvar içinden ne kadar mesafe gerekir?`,
            given: [`k<sub>i</sub> = ${fmt(LP.ki, 2)}`, `k<sub>c</sub> = ${fmt(LP.kc, 2)}`, `l = ${LP.l} m`],
            steps: [
              `Havada: ${fmt(LP.ki, 2)} × ${fmt(LP.kc, 2)} / 1 × ${LP.l} = **${fmt(LP_A * 100, 0)} cm**.`,
              `Duvar (tuğla, beton) üzerinden: aynı değer / 0,5 = **${fmt(LP_S * 100, 0)} cm**.`,
              'Mesafe sağlanamıyorsa kablo güzergâhı değiştirilir ya da projeci yalıtımlı iniş iletkeni / eşpotansiyel bağlantı çözümü verir.',
            ],
            result: `Havada en az ${fmt(LP_A * 100, 0)} cm, duvar üzerinden ${fmt(LP_S * 100, 0)} cm. Çatıya klima, kamera, güneş paneli ekleyen her ekip bu mesafeyi bilmek zorundadır.`,
          },
        },
        { h: 'Sanayi panosunda parafudr' },
        { list: [
          'Dış yıldırımlığı olan binanın ana panosunda **Tip 1 ya da Tip 1+2** parafudr şarttır; darbe akımının bir kısmı (10/350 µs) besleme hattından gider. Kutup başına akım değeri (I<sub>imp</sub>) sınıfa göre seçilir: dört iletkenli hatta yaygın kabul sınıf I için 25 kA, sınıf III ve IV için 12,5 kA.',
          'Alt panolarda **Tip 2**, hassas PLC ve ölçü cihazının yanında **Tip 3**. Aralarında üreticinin istediği hat boyu ya da koordinasyon bobini.',
          'Yedek sigortası üreticinin verdiği en büyük değeri aşmaz; ana şalter bundan küçükse ayrı sigorta gerekmeyebilir.',
          'Parafudr gösterge penceresi kırmızıysa modül bitmiştir. **Uzaktan bildirim kontağını** PLC’ye ya da alarma bağla; yıldırım geçtikten aylar sonra fark edilmesin.',
          'Veri, kamera, anten ve telefon hatlarının da parafudru olur; yalnız elektriği korumak kapının birini kilitlemektir.',
        ] },
        { box: 'life', text: 'Yaz fırtınasından sonra işletmeler çoğunlukla aynı şeyi söyler: “Paratoner vardı, ama bütün kameralar ve sayaç kartları yandı.” Dış yıldırımlık binayı yangından korur; elektroniği koruyan şey **eşpotansiyel ve parafudrdur**. İkisi birlikte bir sistemdir.' },
      ],
    },
    {
      id: 'bakim-izleme',
      title: 'Koruyucu bakım, termal kamera ve enerji izleme',
      blocks: [
        { p: 'Sanayide duruşun bedeli, bakımın bedelinden hemen her zaman büyüktür. Koruyucu bakım “bozulmadan bakmak”, kestirimci bakım ise “ölçüp bozulacağı zamanı tahmin etmek”tir. İkisinin de temeli **kayıttır**: geçen yılın değeri yoksa bu yılın değeri bir şey anlatmaz.' },
        {
          table: {
            head: ['İş', 'Sıklık', 'Kim, nasıl?'],
            rows: [
              ['Pano odası turu: koku, ses, sıcaklık, lambalar', 'haftalık', 'işletme elektrikçisi; kapak açmadan'],
              ['Reaktif oran, talep gücü, sayaç endeksi', 'aylık', 'faturadan önce, aynı gün'],
              ['Kompanzasyon kademe akımları', '3 ayda bir', 'röle ya da analizör ekranından; pens gerekiyorsa yetkili kişi, koruyucu donanımla'],
              ['RCD test butonu', 'üreticinin yazdığı sürede; çoğu kez ayda bir', 'kullanıcı ya da bakımcı'],
              ['Termal kamera taraması', '6–12 ayda bir', 'yük altında, eğitimli kişi'],
              ['Acil aydınlatma ve jeneratör denemesi', 'aylık kısa, yıllık tam süre', 'kayıt defterine'],
              ['Pano temizliği, tork kontrolü, şalter mekanik denemesi', 'yılda bir', '**enerjisiz**, kilitli'],
              ['Topraklama ve iç tesisat periyodik kontrolü', 'sanayi tesisinde yılda bir; parlayıcı-patlayıcı ve ıslak yerde en çok 1 yıl', 'yetkili kişi, raporlu'],
              ['Yıldırımlık kontrolü', 'yılda bir ve yıldırım düşmesinden sonra', 'yetkili kişi'],
              ['Trafo merkezi bakımı', 'üreticiye ve bakım usul esaslarına göre; yaygın olarak yılda bir', '**yalnız yetkili OG ekibi**'],
            ],
          },
        },
        { p: 'Periyotlar tipiktir; tozlu, nemli ya da 24 saat çalışan yerde sıklaşır. Topraklama ölçüm süreleri Elektrik Tesislerinde Topraklamalar Yönetmeliği’nden, 36 kV’a kadar kuvvetli akım tesislerinin en az bakım işleri Enerji Bakanlığı’nın yayımladığı bakım usul ve esaslarından gelir; ikisinin de yürürlükteki metnine bak.' },
        { h: 'Termal görüntüyü doğru okumak' },
        { fig: FIG_TH, caption: `Üç faz da aynı akımı taşıyor, ama L3 bağlantısı diğerlerinden ${TH[2] - TH[1]}–${TH[2] - TH[0]} °C sıcak. Sorun yükte değil, o bağlantıdadır: gevşek vida, oksit ya da kötü pabuç.` },
        { p: 'Tarama hazırlığı **Dağıtım panosu** bölümünde. Burada asıl konu yorumdur: mutlak sıcaklık tek başına az şey söyler, **benzer parçayla fark** çok şey söyler.' },
        {
          table: {
            head: ['Aynı yükteki benzer parçadan fark', 'Yaygın yorum', 'Ne yapılır?'],
            rows: [
              ['1–3 °C', 'olası kusur', 'kaydet, bir sonraki turda bak'],
              ['4–15 °C', 'belirgin kusur', 'ilk planlı duruşta aç, onar'],
              ['15 °C’nin üstü', 'ciddi kusur', 'hemen planla; yükü azalt, sorumluya bildir'],
            ],
          },
        },
        { p: 'Sınıflama, elektrik bakımında yaygın kullanılan ANSI/NETA önerisine dayanır; bağlayıcı değildir. Cihaz üreticisinin izin verdiği en yüksek klemens sıcaklığı ayrıca kontrol edilir.' },
        {
          example: {
            title: '9 derece fark küçük mü?',
            q: `Hafta sonu yük %${TM.load} iken bir şalter klemensi komşusundan ${TM.dT} °C sıcak ölçüldü. Pazartesi tam yükte fark ne olur?`,
            given: [`ΔT = ${TM.dT} °C`, `yük %${TM.load}`],
            steps: [
              `Isınma kabaca akımın 1,6–2. kuvvetiyle artar. Akım oranı: 100 / ${TM.load} = ${fmt(100 / TM.load)}.`,
              `İyimser: ${TM.dT} × ${fmt(100 / TM.load)}<sup>1,6</sup> ≈ **${fmt(TM_LO, 0)} °C**.`,
              `Kötümser: ${TM.dT} × ${fmt(100 / TM.load)}² ≈ **${fmt(TM_HI, 0)} °C**.`,
            ],
            result: `Tam yükte ≈ ${fmt(TM_LO, 0)}–${fmt(TM_HI, 0)} °C fark: ciddi kusur. Her termal rapora **ölçüm anındaki akım** yazılır; yazılmayan rapor eksiktir.`,
          },
        },
        { box: 'mistake', title: 'Parlak bakırı ölçmek', text: 'Temiz bakır ve alüminyum bara kameraya soğuk görünür, çünkü az yayar ve çevreyi yansıtır; kendi vücut ısını bile “sıcak nokta” sanabilirsin. Yanındaki kablo yalıtımını, boyalı kısmı ya da üzerine yapıştırılmış mat ölçüm etiketini ölç. Kapağı açılan panoda ark tehlikesi vardır: uygun koruyucu donanım ya da **kızılötesi pencere** kullan.' },
        { h: 'Enerji izleme' },
        { p: 'Ana girişe ve büyük çıkışlara haberleşmeli enerji ölçer koymak, faturayı ay sonunda değil **her saat** görmektir. İlk bakılacak üç çizgi: gece tüketimi (kimse yokken ne çalışıyor?), en yüksek 15 dakika (hangi makineler aynı anda çalışıyor?), birim ürün başına kWh (makine mi bozuldu, üretim mi arttı?).' },
        {
          example: {
            title: 'İki kolay tasarruf: hava kaçağı ve fan hızı',
            q: `(a) Üretim dururken ${AL.kw} kW’lık kompresör ${AL.on} s yükte, ${AL.off} s boşta çalışıyor. Hava kaçağının yıllık bedeli kaç kWh? (Yılda ${bin(AL.h)} saat basınçlı.) (b) ${FN.p} kW’lık fan damperle kısılıyor ve hâlâ gücünün %${FN.damp * 100}’ını çekiyor. Aynı debi %${FN.n * 100} devirle sağlanırsa yılda (${bin(FN.h)} saat) ne kazanılır?`,
            given: [`yükte ${AL.on} s / boşta ${AL.off} s`, `fan ${FN.p} kW`, `sürücü verimi ${fmt(FN.eta, 2)}`],
            steps: [
              `Kaçak oranı: ${AL.on} / (${AL.on} + ${AL.off}) = **%${fmt(AL_R * 100, 0)}**. Kompresör kapasitesinin dörtte biri deliklerden gidiyor.`,
              `Yıllık: ${AL.on} / ${AL.on + AL.off} × ${AL.kw} × ${bin(AL.h)} = **${bin(AL_E)} kWh** (boştaki tüketim hariç).`,
              `Fan, güç devrin küpüyle: ${FN.p} × ${fmt(FN.n)}³ / ${fmt(FN.eta, 2)} = ${fmt(FN_V)} kW; damperle ${fmt(FN.p * FN.damp, 0)} kW.`,
              `Kazanç: (${fmt(FN.p * FN.damp, 0)} − ${fmt(FN_V, 0)}) × ${bin(FN.h)} = **${bin(FN_E)} kWh/yıl**.`,
            ],
            result: 'Hava kaçağını bulmak çoğunlukla ultrasonik dinleme ve bir akşam mesaisi ister; sürücü yatırımıysa birkaç yılda kendini öder. Küp kuralı yalnız fan ve santrifüj pompada geçerlidir, bantta değil.',
          },
        },
        { list: [
          'Boşa çalışan motoru durdur: %20 yükte çalışan motorun cos φ’si ve verimi düşer.',
          'Yanan motoru sardırmadan önce IE3/IE4 yeni motorla karşılaştır; yılda 4.000 saatin üstünde fark hızla kapanır.',
          'Fırın, şarj, kompresör gibi büyük yüklerin aynı 15 dakikaya yığılmasını önle; talep gücü düşer.',
          'Aydınlatmayı bölgelere ayır, gün ışığı ve hareket kontrolü ekle (bkz. **Aydınlatma tesisatı**).',
          'Trafonun boşta kaybı 7 gün 24 saat sürer; uzun süre kullanılmayacak ikinci trafonun devreden çıkarılması için işletme sorumlusuna danış.',
          'Büyük tüketimli işletmelerde enerji yöneticisi ve enerji etüdü zorunluluğu vardır; tüketim eşiğini enerji verimliliği mevzuatının yürürlükteki metninden kontrol et.',
        ] },
        { checklist: { id: 'sanayi-aylik-tur', title: 'Aylık elektrik turu', items: [
          'Sayaç: aktif, endüktif, kapasitif ve talep değeri yazıldı',
          'Ana şalterin üç faz ve nötr akımı kaydedildi',
          'Ana ve tali panolarda koku, ses, kararma yok; kapaklar kilitli',
          'Kompanzasyon rölesi alarmsız, cos φ hedefte',
          'Parafudr göstergeleri yeşil',
          'Pano fanları çalışıyor, filtreler temiz',
          'Trafo odası kapısı kilitli, ızgaralar açık, içeride malzeme yok',
          'Acil aydınlatma ve jeneratör kısa denendi',
          'Yeni takılan makine ve uzatmalar yük listesine işlendi',
        ] } },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Trafo ve ana şalter kurulu güce değil talep gücüne göre seçilir: P = g × Σ(P × kᵤ); büyüme ve %80 yüklenme payı eklenir.',
          `Bara kısa devresi ≈ Iₙ × 100 / uₖ; ${TR} kVA, %${ukOf(TR)} trafoda ${fmt(TR_IK)} kA. Kesme gücü buna göre.`,
          'OG hücresi, trafo odası ve manevra yalnız yetkili ekibin işidir; AG elektrikçisinin alanı AG ana şalterinden sonradır.',
          'Paralel kablolar aynı kesit, tip ve boyda; bütün fazlar aynı demette ve aynı açıklıktan geçer.',
          'Şalterde Iᵣ kabloyu, Isd ve gecikmesi seçiciliği, Iᵢ büyük kısa devreyi karşılar; fabrika ayarında bırakma.',
          `50 kVA ve üstünde sınır endüktif %20, kapasitif %15; %20’nin cos φ karşılığı ${fmt(cosR(0.2), 2)}.`,
          'Kompanzasyon akım trafosu yükten ve kondansatörden önce, ana girişte olur; ikincili yük altında açılmaz.',
          'Harmonikli tesiste reaktörlü kompanzasyon; reaktörle kondansatör gerilimi yükselir, 440 V ve üstü seçilir.',
          'Üçüncü harmonikler nötrde toplanır: nötr akımı = 3 × I₃, fazı geçebilir.',
          'CEE’de renk gerilimi, saat konumu PE’nin yerini gösterir; olmayan nötr yerine PE kullanılmaz.',
          'Exproof alanda bölge planı, belgeli cihaz ve belgeli rakor birlikte gerekir.',
          'Termalde benzer parçayla fark okunur ve ölçüm anındaki yük yazılır.',
        ] },
        { check: [
          { q: 'Kurulu güç 200 kW, ortalama kullanma faktörü 0,6, eşzamanlılık 0,9, cos φ 0,95. Talep kaç kVA?', a: `200 × 0,6 × 0,9 = ${fmt(200 * 0.6 * 0.9, 0)} kW; / 0,95 = ${fmt((200 * 0.6 * 0.9) / 0.95, 0)} kVA.` },
          { q: '630 kVA, uₖ %4 trafonun barasında kısa devre akımı kaç kA’dir?', a: `Iₙ = ${fmt(I3(630), 0)} A; × 100 / 4 ≈ ${fmt(ikOf(630))} kA. Baradaki şalterin kesme gücü bunun üstünde olmalı.` },
          { q: 'Akım trafosu yanlışlıkla yalnız yük koluna takılmış. Kompanzasyon rölesi ne yapar?', a: 'Kondansatörün etkisini görmediği için cos φ hep düşük görünür; bütün kademeleri çeker, tesis kapasitife geçer.' },
          { q: 'Ayda 30.000 kWh aktif, 5.400 kVArh kapasitif. Kurulu güç 80 kVA. Durum nedir?', a: `Kapasitif oran %${fmt((5400 / 30000) * 100, 0)} > %15: aşım. Gece ve hafta sonu devrede kalan kondansatör ya da kapasitif yük aranır.` },
          { q: 'Dört uçlu kırmızı CEE prize 230 V kumandalı bir makine getirildi, nötr ucu yok. Ne yaparsın?', a: 'Nötrlü (5 uçlu) hat çekilir ya da makineye kumanda trafosu konur. PE nötr yerine kullanılmaz.' },
          { q: 'Termal kamerada L2 klemensi 58 °C, L1 ve L3 41 °C; üç fazın akımı eşit. Yorumun?', a: 'Fark 17 °C: ciddi kusur, bağlantı sorunu. Yük azaltılır, en kısa sürede enerjisiz onarılır, sonra yeniden taranır.' },
          { q: 'Neden sınıf III yıldırımlığı olan binada yalnız Tip 2 parafudr yetmez?', a: 'Yıldırım akımının bir kısmı (10/350 µs) besleme hattından geçer; Tip 2 bu enerjiyi taşıyamaz. Ana panoda Tip 1 ya da Tip 1+2 gerekir.' },
          { q: 'Exproof buatta kullanılmayan bir kablo girişi var. Nasıl kapatılır?', a: 'Cihazın koruma tipine uygun, belgeli kör tapayla. Bant, silikon ya da sıradan tapa korumayı bozar.' },
          { q: 'Ana şalterin kısa süreli gecikmesi (0,2 s) neden konur, bedeli nedir?', a: 'Alttaki şalterin arızayı önce kesmesi için. Bedeli: bara, kablo ve şalter bu süre boyunca kısa devreyi taşır; Icw değerleri yeterli olmalıdır.' },
        ] },
      ],
    },
  ],
  quiz: [
    Q('Kurulu güç 300 kW, kullanma faktörü 0,6, eşzamanlılık 0,8, cos φ 0,96. Çekilecek görünür güç yaklaşık kaç kVA?', 1, `${fmt((300 * 0.6 * 0.8) / 0.96, 0)} kVA`, [`${fmt(300 * 0.6 * 0.8 * 0.96, 0)} kVA`, `${fmt((300 * 0.6) / 0.96, 0)} kVA`, `${fmt(300 / 0.96, 0)} kVA`], '300 × 0,6 × 0,8 = 144 kW; / 0,96 = 150 kVA. 138 cos φ ile çarpmaktan, 188 eşzamanlılığı unutmaktan gelir.'),
    Q('250 kVA, 400 V, uₖ %4 trafonun barasında yaklaşık kısa devre akımı nedir?', 2, `${fmt(ikOf(250))} kA`, [`${fmt(I3(250) / 1000, 2)} kA`, `${fmt((ikOf(250) * SQ3), 1)} kA`, `${fmt((I3(250) * 4) / 1000)} kA`], `Iₙ = 361 A; 361 × 100 / 4 ≈ 9 kA. 0,36 kA anma akımıdır; 15,6 kA √3’ü iki kez kullanmaktan gelir.`),
    Q('Trafo odasında yağ kokusu ve alışılmadık ses var. AG elektrikçisi ne yapar?', 0, 'Yaklaşmaz, alanı kapatır, işletme sorumlusunu arar', ['OG yük ayırıcısını açıp trafoyu kendisi durdurur', 'Kapağı açıp yağ seviyesine ve bağlantılara bakar', 'Vardiya bitince forma not yazar'], 'OG manevrası ve trafoya yaklaşma yetkili ekibin işidir. Beklemek de doğru değildir; hemen bildirilir.'),
    Q('Paralel çekilen iki ana kablodan biri 20 m, öteki 30 m kesilmiş. Ne olur?', 3, 'Kısa kablo akımın çoğunu taşır, aşırı ısınır', ['Uzun kablo akımın çoğunu taşır, ısınır', 'Akım yine eşit bölünür, sorun olmaz', 'Yalnız gerilim düşümü artar, akımlar eşit kalır'], 'Direnci küçük (kısa) olan yaklaşık %60’ını taşır. Bu yüzden paralel kablolar aynı boyda kesilir.'),
    Q('Tek damarlı üç faz kablosu çelik sac üzerinde ayrı ayrı deliklerden geçirildi. Beklenen sorun?', 1, 'Sac girdap akımlarıyla ısınır', ['Fazlar arası gerilim 400 V’un altına düşer', 'Nötr akımı faz akımını geçer', 'Motorların dönüş yönü değişir'], 'Her fazın alanı sacda akım dolaştırır. Üç faz ve nötr aynı açıklıktan geçerse alanlar birbirini götürür.'),
    Q('Kompakt şalterin Iᵣ ayarı için doğru koşul hangisidir?', 2, 'Yük akımı ≤ Iᵣ ≤ kablonun gerçek taşıma akımı', ['Iᵣ her zaman şalterin etiketindeki anma akımına eşit', 'Iᵣ ≥ kablonun ucundaki kısa devre akımı', 'Iᵣ = en büyük motorun kalkış akımı'], 'Iᵣ hem yükü taşımalı hem kabloyu korumalı. Anma akımında bırakmak kabloyu korumasız bırakabilir.'),
    Q('Çıkış şalterinin ani açması 2.000 A. Seçicilik için ana şalterin kısa süreli eşiği en az ne olmalı (1,3 kat)?', 3, `${bin(2000 * 1.3)} A, gecikmeli`, ['2.000 A, gecikmesiz', `${bin(2000 / 1.3)} A, gecikmeli`, `${bin(2000 * 1.3)} A, gecikmesiz`], 'Hem eşik alttakinin üstünde olmalı hem de zaman verilmeli. Gecikmesiz 2.600 A büyük arızada iki şalteri birlikte açtırır.'),
    Q('Bir ayda aktif 40.000 kWh, endüktif 9.200 kVArh, kapasitif 2.000 kVArh. Kurulu güç 120 kVA. Durum?', 0, `Endüktif %${fmt((9200 / 40000) * 100, 0)}: aşım; kapasitif %${fmt((2000 / 40000) * 100, 0)}: uygun`, [`Endüktif %${fmt((9200 / 40000) * 100, 0)}: uygun; kapasitif %${fmt((2000 / 40000) * 100, 0)}: uygun`, `Endüktif %${fmt((9200 / 40000) * 100, 0)}: uygun; kapasitif %${fmt((2000 / 40000) * 100, 0)}: aşım`, `Endüktif %${fmt((9200 / 40000) * 100, 0)}: aşım; kapasitif %${fmt((2000 / 40000) * 100, 0)}: aşım`], '50 kVA ve üstünde sınır endüktif %20, kapasitif %15. İlk yanlış şık, %33’lük küçük abone sınırını kullanmıştır.'),
    Q('Reaktif güç rölesinin akım trafosu nereye takılır?', 1, 'Ana girişe, yük ve kondansatörden önce', ['Kondansatör baralarının girişine, sigortadan sonra', 'En büyük motorun besleme koluna', 'Yalnız yük tarafındaki ilk panoya'], 'Röle toplam akımı görmeli; kondansatörü görmezse sürekli kademe ekler.'),
    Q('Çalışan tesiste kompanzasyon rölesini değiştireceksin. Akım trafosu uçları için ilk iş?', 2, 'S1–S2’yi kısa devre klemensinden kapatmak', ['S1–S2’yi söküp açıkta bırakmak ve bantlamak', 'S1’i faza, S2’yi nötre bağlamak', 'S1 ve S2 uçlarına ince sigorta takmak'], 'Açık ikincilde öldürücü gerilim oluşur ve trafo bozulur. Sigorta da devreyi açabileceği için kullanılmaz.'),
    Q('%7 reaktörlü kademede 400 V şebekede kondansatörün gördüğü gerilim yaklaşık kaç volttur?', 0, `${fmt(ucOf(7), 0)} V`, [`${fmt(400 * 0.93, 0)} V`, '400 V', `${fmt(400 * SQ3, 0)} V`], '400 / (1 − 0,07) ≈ 430 V. Reaktör gerilimi yükseltir; bu yüzden 440 V ve üstü kondansatör seçilir. 372 V çarpma hatasıdır.'),
    Q('Üç faz dengeli, her fazda 60 A temel akım ve %30 üçüncü harmonik. Nötr akımı ne kadardır?', 3, `${fmt(3 * 0.3 * 60, 0)} A`, ['0 A', `${fmt(0.3 * 60, 0)} A`, `${fmt(SQ3 * 0.3 * 60, 0)} A`], '3 × 18 = 54 A. Üçüncü harmonikler nötrde aynı yönde toplanır; “dengeli, öyleyse sıfır” yalnız 50 Hz için doğrudur.'),
    Q('Kırmızı, 5 uçlu 32 A CEE priz ne anlama gelir?', 1, '380–480 V; üç faz + nötr + PE', ['200–250 V; tek faz + PE', '380–480 V; üç faz + PE, nötrsüz', '500–690 V; üç faz + nötr + PE'], 'Kırmızı 400 V sınıfıdır; 4 uç nötrsüz, 5 uç nötrlüdür. Mavi 230 V, siyah 500–690 V’tur.'),
    Q('Dolum ağzının çevresinde patlayıcı gaz, normal çalışmada ara sıra oluşuyor. Bölge ve en az cihaz kategorisi?', 2, 'Bölge 1, kategori 2G', ['Bölge 0, kategori 1G', 'Bölge 2, kategori 3G', 'Bölge 21, kategori 2D'], '“Normal çalışmada ara sıra” bölge 1’dir. Bölge 0 süreklidir, bölge 2 beklenmeyendir, 21 ise tozdur.'),
    Q('Yük %50 iken bir bağlantı komşusundan 8 °C sıcak. Tam yükte fark (akımın karesiyle) yaklaşık ne olur?', 0, `${fmt(8 * 4, 0)} °C`, ['8 °C', '16 °C', '64 °C'], 'Akım 2 katına çıkınca ısınma yaklaşık 4 katına çıkar: 32 °C. 16 °C doğrusal düşünmektir.'),
    Q('Koruma sınıfı III yıldırımlıkta yuvarlanan küre yarıçapı ve çatı kafesi nedir?', 3, '45 m; 15 × 15 m', ['20 m; 5 × 5 m', '30 m; 10 × 10 m', '60 m; 20 × 20 m'], 'Sırasıyla I: 20 m, II: 30 m, III: 45 m, IV: 60 m. Sınıf numarası büyüdükçe koruma gevşer.'),
    Q('Hafta sonu kimse yokken fabrikada kapasitif reaktif yazıyor. İlk bakılacak yer?', 1, 'Devrede kalan sabit ya da yapışmış kondansatör kademesi', ['Duran motorların klemens kutuları ve sargı dirençleri ölçümü', 'Ana şalterin uzun süre gecikme ayarı', 'Trafonun boşta kademe değiştiricisi'], 'Kapasitif enerjinin kaynağı kondansatör ve elektronik yüklerdir. Kontaktörü yapışmış kademe röle “bırak” dese de devrede kalır.'),
  ],
};
