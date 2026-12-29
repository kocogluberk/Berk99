// Elektrikçinin El Kitabı — Sigortalar, kaçak akım ve aşırı gerilim
import { svg, wire, dot, text, small, box, earth, mcb, term } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
const KAPPA = 56;
const MCB_SERIES = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63];
const MAG = { B: [3, 5], C: [5, 10], D: [10, 20] };

// Örnek 1: bulaşık makinesi hattı
const x1 = { P: 3000, U: 230, iz: 23 };
x1.Ib = x1.P / x1.U;
x1.In = MCB_SERIES.find((v) => v >= x1.Ib);

// Örnek 2: büyütülmüş sigorta kontrolü
const x2 = { iz: 23, kg: 0.8, In: 25 };
x2.izd = x2.iz * x2.kg;
x2.I2 = 1.45 * x2.In;
x2.lim = 1.45 * x2.izd;
x2.gG20 = 1.6 * 20;
x2.gG16 = 1.6 * 16;

// Örnek 3: hat sonu kısa devre akımı (TN, faz-nötr / faz-PE çevrimi)
const x3 = { Ze: 0.35, L: 30, A: 2.5, U0: 230 };
x3.Rl = (2 * x3.L) / (KAPPA * x3.A);
x3.Zs = x3.Ze + x3.Rl;
x3.Ik = x3.U0 / x3.Zs;
x3.Rl15 = (2 * 80) / (KAPPA * 1.5);
x3.Zs15 = x3.Ze + x3.Rl15;
x3.Ik15 = x3.U0 / x3.Zs15;
const zsMax = (t, In) => 230 / (MAG[t][1] * In);
x3.hot = x3.Ze + 1.2 * x3.Rl;

// Beklenen kısa devre akımı: trafo (uk) + alüminyum şebeke hattı + bakır kolon; X ≈ 0,08 Ω/km
const XK = 0.08;
const ztr = (kva, uk) => ((uk / 100) * 400 ** 2) / (kva * 1000);
const psc = ({ kva, uk = 4, L, A, k = 35, kL = 0, kA = 10, kk = KAPPA }) => {
  const r = L / (k * A) + kL / (kk * kA);
  const x = (XK * (L + kL)) / 1000;
  const xt = ztr(kva, uk);
  return { i3: 400 / (Math.sqrt(3) * Math.hypot(r, xt + x)), i1: 230 / Math.hypot(2 * r, xt + 2 * x), it: 400 / (Math.sqrt(3) * xt) };
};
const pscD = (kva, a, ka) => { // akımın ka (kA) değerine indiği en kısa uzaklık (m)
  for (let L = 0; L < 1000; L++) if (psc({ kva, L, A: a }).i3 <= ka * 1000) return L;
  return NaN;
};
const pE = psc({ kva: 400, L: 60, A: 95 });
const pF = psc({ kva: 400, L: 60, A: 95, kL: 15, kA: 10 });

// Kaçak bütçesi: 30 mA rölede sürekli kaçak en çok 0,3 · IΔn
const IDN = 30;
const LB = 0.3 * IDN;
// cihaz, adet, birim kaçak (mA, tasarım kabulü), gruplama
const HOME = [
  ['LED armatür', 12, 0.3, 1], ['Kombi', 1, 0.5, 1], ['TV, modem ya da şarj aleti', 4, 0.2, 1], ['Masaüstü bilgisayar', 2, 1.5, 1],
  ['İndüksiyon ocak', 1, 2, 2], ['Fırın (3,5 kW)', 1, 2.6, 2], ['Bulaşık makinesi', 1, 1, 2], ['Buzdolabı (inverterli)', 1, 1, 2],
  ['Çamaşır makinesi (inverterli)', 1, 2, 3], ['Klima (inverterli)', 2, 2, 3],
];
const hSum = (g) => HOME.filter((r) => !g || r[3] === g).reduce((a, r) => a + r[1] * r[2], 0);
const homeN = Math.ceil(hSum() / LB - 1e-9);

// Parafudr bağlantı boyu: ~1 kV/m
const sp = { up: 1.3, L: 1.1, L2: 0.4 };
sp.u = sp.up + sp.L;
sp.u2 = sp.up + sp.L2;

// ---------------------------------------------------------------- şekiller
// Şekil 1: MCB iç yapısı
const fig1 = svg(
  [
    `<rect class="sk-s" x="110" y="24" width="190" height="200" rx="8"/>`,
    term(205, 24),
    small(205, 14, 'üst klemens (giriş)'),
    term(205, 224),
    small(205, 242, 'alt klemens (çıkış)'),
    // giriş -> bobin
    wire('any', [[205, 28], [205, 44], [170, 44], [170, 54]]),
    `<path class="sk-s" d="M170 54 a7 6 0 0 1 0 12 a7 6 0 0 1 0 12 a7 6 0 0 1 0 12 a7 6 0 0 1 0 12"/>`,
    `<path class="sk-s hb-dash" d="M160 60 V98"/>`,
    wire('any', [[170, 102], [170, 124]]),
    // sabit ve hareketli kontak
    `<circle class="sk-d" cx="170" cy="126" r="3"/>`,
    `<path class="sk-s" d="M176 128 L214 152"/>`,
    `<circle class="sk-d" cx="214" cy="152" r="3"/>`,
    // ark hücresi
    `<path class="sk-s" d="M124 112 H148 M124 120 H148 M124 128 H148 M124 136 H148 M124 144 H148"/>`,
    // bimetal
    wire('any', [[214, 152], [240, 152], [240, 160]]),
    `<path class="sk-s" d="M236 160 Q232 180 240 200 M244 160 Q240 180 248 200"/>`,
    wire('any', [[244, 200], [244, 210], [205, 210], [205, 220]]),
    // mandal
    `<path class="sk-s hb-dash" d="M190 140 L262 112 M248 180 L268 150"/>`,
    `<rect class="sk-s" x="262" y="104" width="22" height="50" rx="3"/>`,
    small(273, 98, 'mandal'),
    // etiketler
    text(310, 70, 'manyetik bobin', 'start'),
    small(310, 83, 'kısa devrede anında çeker', 'start'),
    text(310, 128, 'kontaklar', 'start'),
    text(310, 186, 'bimetal (termik)', 'start'),
    small(310, 199, 'aşırı yükte ısınıp bükülür', 'start'),
    text(102, 108, 'ark hücresi', 'end'),
    small(102, 121, 'arkı söndürür', 'end'),
  ].join(''),
  480,
  252,
);

// Şekil 2: B / C / D eğrileri (şematik)
const X0 = 70;
const XW = 400;
const LX = Math.log10(30);
const gx = (m) => X0 + (XW * Math.log10(m)) / LX;
const Y0 = 236;
const YH = 206;
const LT0 = -2;
const LT1 = Math.log10(7200);
const gy = (t) => Y0 - (YH * (Math.log10(t) - LT0)) / (LT1 - LT0);
const tTherm = (m) => 40 / (m - 1.13) ** 2;
const curve = (m0, m1) => {
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const m = m0 * (m1 / m0) ** (i / 40);
    pts.push(`${i ? 'L' : 'M'}${gx(m).toFixed(1)} ${gy(Math.min(7200, tTherm(m))).toFixed(1)}`);
  }
  return pts.join(' ');
};
const mStart = 1.13 + Math.sqrt(40 / 7200);
const xt = [[1, '1×'], [1.45, '1,45×'], [2, '2×'], [3, '3×'], [5, '5×'], [10, '10×'], [20, '20×'], [30, '30×']];
const yt = [[0.01, '0,01 s'], [0.1, '0,1 s'], [1, '1 s'], [10, '10 s'], [60, '1 dk'], [600, '10 dk'], [3600, '1 sa']];
const fig2 = svg(
  [
    `<rect class="hb-zone" x="${gx(3)}" y="${gy(0.1)}" width="${gx(5) - gx(3)}" height="${Y0 - gy(0.1)}"/>`,
    `<rect class="hb-fill" x="${gx(5)}" y="${gy(0.1)}" width="${gx(10) - gx(5)}" height="${Y0 - gy(0.1)}"/>`,
    `<rect class="hb-danger" x="${gx(10)}" y="${gy(0.1)}" width="${gx(20) - gx(10)}" height="${Y0 - gy(0.1)}"/>`,
    ...xt.map(([m, l]) => `<path class="sk-s" d="M${gx(m).toFixed(1)} ${Y0} V${Y0 + 4}"/>${small(gx(m), Y0 + 14, l)}`),
    ...yt.map(([t, l]) => `<path class="sk-s" d="M${X0 - 4} ${gy(t).toFixed(1)} H${X0}"/>${small(X0 - 7, gy(t) + 3, l, 'end')}`),
    `<path class="sk-s" d="M${X0} ${Y0 - YH} V${Y0} H${X0 + XW}"/>`,
    // termik + B
    `<path class="sk-s" d="${curve(mStart, 5)} L${gx(5).toFixed(1)} ${gy(0.01).toFixed(1)}"/>`,
    // C uzantısı
    `<path class="sk-a" d="${curve(5, 10)} L${gx(10).toFixed(1)} ${gy(0.01).toFixed(1)}"/>`,
    // D uzantısı
    `<path class="sk-s hb-dash" d="${curve(10, 20)} L${gx(20).toFixed(1)} ${gy(0.01).toFixed(1)}"/>`,
    text(gx(3.9), 214, 'B'),
    text(gx(7.1), 214, 'C'),
    text(gx(14.1), 214, 'D'),
    small(gx(3.9), 229, '3–5×'),
    small(gx(7.1), 229, '5–10×'),
    small(gx(14.1), 229, '10–20×'),
    text(gx(2.2), gy(1500), 'termik bölge', 'start'),
    small(gx(2.2), gy(1500) + 13, '(aşırı yük, ters zamanlı)', 'start'),
    text(gx(10.5), gy(8), 'manyetik', 'start'),
    small(gx(10.5), gy(8) + 13, '(kısa devre, anlık)', 'start'),
    small(X0 + XW / 2, 266, 'Akım / anma akımı (I / In)'),
  ].join(''),
  490,
  274,
);

// Şekil 3: RCD çalışma prensibi
const fig3 = svg(
  [
    text(20, 50, 'L', 'start'),
    text(20, 90, 'N', 'start'),
    wire('L1', [[34, 46], [110, 46]]),
    wire('N', [[34, 86], [110, 86]]),
    // kontaklar
    `<path class="sk-s" d="M110 46 L132 36 M110 86 L132 76"/>`,
    `<circle class="sk-d" cx="110" cy="46" r="2.6"/><circle class="sk-d" cx="134" cy="46" r="2.6"/><circle class="sk-d" cx="110" cy="86" r="2.6"/><circle class="sk-d" cx="134" cy="86" r="2.6"/>`,
    wire('L1', [[134, 46], [380, 46], [380, 110]]),
    wire('N', [[134, 86], [360, 86], [360, 110]]),
    // toroid
    `<ellipse class="sk-s" cx="210" cy="66" rx="16" ry="38"/>`,
    `<ellipse class="sk-s" cx="210" cy="66" rx="9" ry="30"/>`,
    small(210, 18, 'toroid (akım trafosu)'),
    // sekonder sargı ve açtırma bobini
    `<path class="sk-s" d="M210 104 V140 H180"/>`,
    `<rect class="sk-s" x="140" y="128" width="40" height="24"/>`,
    small(160, 166, 'açtırma rölesi'),
    `<path class="sk-s hb-dash" d="M140 140 H122 V44"/>`,
    // test devresi
    `<path class="sk-s" d="M250 46 V52"/><rect class="sk-s" x="244" y="52" width="12" height="20"/><path class="sk-s" d="M250 72 V80 A6 6 0 0 1 250 92 V98 M243 98 H257 M245 106 H255 M250 106 V118 H160 V86"/>`,
    `<circle class="sk-d" cx="250" cy="46" r="2.6"/><circle class="sk-d" cx="160" cy="86" r="2.6"/>`,
    small(262, 66, 'direnç', 'start'),
    small(262, 106, 'T (test)', 'start'),
    // cihaz
    `<rect class="sk-s" x="340" y="110" width="60" height="44" rx="4"/>`,
    small(370, 136, 'cihaz'),
    wire('PE', [[400, 140], [430, 140], [430, 200]]),
    earth(430, 200),
    small(440, 196, 'PE', 'start'),
    // arıza ve insan
    `<path class="sk-a" d="M340 150 L300 186"/>`,
    small(296, 182, 'arıza / kaçak IΔ', 'end'),
    `<path class="sk-s" d="M300 186 V214"/>`,
    earth(300, 214),
    text(30, 200, 'Normalde: I(L) = I(N) → toroidde akı yok.', 'start'),
    text(30, 216, 'Kaçakta: I(L) − I(N) = IΔ → röle açar.', 'start'),
  ].join(''),
  480,
  238,
);

// Şekil 4: Parafudr (SPD) bağlantısı
const fig4 = svg(
  [
    text(40, 20, 'L'),
    text(70, 20, 'N'),
    wire('L1', [[40, 28], [40, 50]]),
    wire('N', [[70, 28], [70, 50]]),
    `<rect class="sk-s hb-dash" x="26" y="50" width="58" height="46" rx="3"/>`,
    small(92, 77, 'ana şalter', 'start'),
    wire('L1', [[40, 96], [40, 270]]),
    wire('N', [[70, 96], [70, 270]]),
    small(55, 286, 'linyelere'),
    // L kolu: yedek sigorta + SPD
    wire('L1', [[40, 130], [240, 130]]),
    mcb(240, 130, ''),
    small(256, 160, 'yedek sigorta', 'start'),
    wire('L1', [[240, 180], [240, 195]]),
    // N kolu
    wire('N', [[70, 160], [160, 160], [160, 195]]),
    // SPD modülleri
    `<rect class="sk-s" x="226" y="195" width="28" height="30" rx="3"/>`,
    `<rect class="sk-s" x="146" y="195" width="28" height="30" rx="3"/>`,
    `<path class="sk-s" d="M232 217 L240 203 L248 217 M152 217 L160 203 L168 217"/>`,
    text(262, 214, 'SPD', 'start'),
    wire('PE', [[240, 225], [240, 260]]),
    wire('PE', [[160, 225], [160, 260], [380, 260]]),
    `<rect class="hb-term" x="380" y="250" width="70" height="20" rx="2"/>`,
    small(415, 286, 'PE barası'),
    // not
    text(300, 40, 'Bağlantı uzunluğu:', 'start'),
    small(300, 56, 'L/N → SPD ve SPD → PE', 'start'),
    small(300, 68, 'iletkenlerinin toplamı', 'start'),
    small(300, 80, 'mümkün olduğunca kısa', 'start'),
    small(300, 92, '(yaygın hedef ≤ 0,5 m)', 'start'),
  ].join(''),
  480,
  296,
);

// Şekil 5: seçicilik — kademeli kaçak akım koruması
const fig5 = svg(
  [
    box(140, 16, 200, 40, ''),
    text(240, 33, 'Ana: S tipi 300 mA'),
    small(240, 48, 'gecikmeli, yangın koruması'),
    `<path class="sk-s" d="M240 56 V80 M70 80 H410 M70 80 V100 M240 80 V100 M410 80 V100"/>`,
    box(10, 100, 120, 40, ''),
    text(70, 117, '30 mA'),
    small(70, 131, 'prizler'),
    box(170, 100, 140, 40, ''),
    text(240, 117, '30 mA'),
    small(240, 131, 'banyo, ıslak hacim'),
    box(350, 100, 120, 40, ''),
    text(410, 117, '30 mA (RCBO)'),
    small(410, 131, 'dış mekân'),
    `<path class="sk-a" d="M410 140 V164"/>`,
    small(410, 178, 'arıza burada'),
    small(410, 190, 'yalnız bu açar'),
    small(240, 172, 'Diğer devreler enerjili kalır.'),
  ].join(''),
  480,
  200,
);

// Şekil: ön yüzdeki yazılar (MCB ve RCD)
const figPlate = (() => {
  let s = '';
  // MCB
  s += `<rect class="sk-s" x="20" y="26" width="76" height="176" rx="6"/>`;
  s += text(58, 54, 'C16') + small(58, 72, '230/400 V~');
  s += `<rect class="sk-s" x="34" y="80" width="48" height="15" rx="1"/>` + small(58, 91, '6000');
  s += `<rect class="sk-s" x="50" y="99" width="16" height="15" rx="1"/>` + small(58, 110, '3');
  s += `<rect class="hb-term" x="40" y="126" width="36" height="34" rx="3"/>` + small(58, 147, 'I-AÇIK');
  s += small(58, 178, 'EN 60898-1');
  s += text(58, 18, 'Otomatik sigorta');
  const n1 = [[50, 'eğri C, anma akımı 16 A'], [68, 'kullanıldığı gerilim'], [87, 'kesme kapasitesi 6000 A (6 kA)'], [106, 'enerji sınırlama sınıfı 3'], [174, 'standart']];
  for (const [y, t] of n1) s += `<path class="sk-s hb-dash" style="stroke-width:1" d="M98 ${y} H112"/>` + small(116, y + 3, t, 'start');
  // RCD
  s += `<rect class="sk-s" x="300" y="26" width="104" height="176" rx="6"/>`;
  s += text(352, 18, 'Kaçak akım rölesi');
  s += text(352, 50, 'In 40 A') + text(352, 70, 'IΔn 0,3 A');
  s += `<rect class="sk-s" x="312" y="80" width="38" height="22" rx="1"/><path class="sk-a" d="M317 88 q3.5 -7 7 0 t7 0"/><path class="sk-a" d="M317 97 h4 q4 -8 8 0 h4 q4 -8 8 0 h4" style="stroke-width:1.3"/>`;
  s += `<rect class="sk-s" x="360" y="80" width="32" height="22" rx="1"/>` + text(376, 96, 'S');
  s += `<rect class="hb-term" x="318" y="116" width="26" height="20" rx="3"/>` + small(331, 130, 'T');
  s += `<rect class="hb-term" x="356" y="112" width="34" height="34" rx="3"/>` + small(373, 133, 'AÇIK');
  s += small(320, 166, '1  N') + small(320, 180, '2  N') + small(376, 173, '10 kA');
  const n2 = [[46, 'taşıyabildiği akım'], [66, 'duyarlılık 300 mA: yangın'], [84, 'algıladığı dalga: tip A'], [98, 'S: gecikmeli, ana girişe'], [126, 'test butonu'], [170, 'N ucu ayrıdır, karıştırma']];
  for (const [y, t] of n2) s += `<path class="sk-s hb-dash" style="stroke-width:1" d="M406 ${y} H416"/>` + small(420, y + 3, t, 'start');
  return svg(s, 566, 212);
})();

// Şekil: hangi tip hangi kaçak dalgayı görür
const figTypes = (() => {
  const cols = [['AC', 250], ['A', 318], ['F', 386], ['B', 454]];
  const rows = [
    ['temiz sinüs', 'rezistans, eski motor', (x, y) => `M${x} ${y} q9 -22 18 0 t18 0 t18 0 t18 0`, [1, 1, 1, 1]],
    ['darbeli DC', 'LED sürücü, bilgisayar', (x, y) => `M${x} ${y + 7} q9 -30 18 0 h18 q9 -30 18 0 h18`, [0, 1, 1, 1]],
    ['karışık frekans', 'tek fazlı inverter', (x, y) => `M${x} ${y} ${Array.from({ length: 12 }, (_, i) => `q1.5 ${-10 - 8 * Math.sin((i / 12) * 6.28)} 3 0 t3 0`).join(' ')}`, [0, 0, 1, 1]],
    ['düz DC', 'üç fazlı sürücü, FV, EV', (x, y) => `M${x} ${y - 5} q4.5 -4 9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0`, [0, 0, 0, 1]],
  ];
  let s = small(74, 20, 'toprağa kaçan akım') + cols.map(([l, x]) => text(x, 21, `Tip ${l}`)).join('');
  rows.forEach(([n, d, w, ok], i) => {
    const y = 52 + i * 46;
    s += `<path class="sk-s" style="stroke-width:.7;opacity:.5" d="M8 ${y - 22} H490"/>`;
    s += `<path class="sk-s" style="stroke-width:.7;opacity:.6" d="M8 ${y + (i === 1 ? 7 : 0) + (i === 3 ? 10 : 0)} H84"/><path class="sk-a" d="${w(10, y)}"/>`;
    s += text(94, y - 3, n, 'start') + small(94, y + 11, d, 'start');
    ok.forEach((v, k) => {
      const x = cols[k][1];
      s += v ? `<circle class="hb-fill" cx="${x}" cy="${y}" r="13"/><path class="w-PEy" style="stroke:#16a34a;stroke-width:2.6" d="M${x - 6} ${y} l4 5 l8 -10"/>` : `<circle class="hb-danger" cx="${x}" cy="${y}" r="13"/><path class="sk-s" d="M${x - 5} ${y - 5} l10 10 M${x + 5} ${y - 5} l-10 10"/>`;
    });
  });
  s += small(250, 232, 'Çarpı: röle bu kaçakta açmayabilir.') + small(250, 245, 'Düz DC 6 mA’yi geçince A tipini, 10 mA’yi geçince F tipini köreltir.');
  return svg(s, 500, 254);
})();

// Şekil: B tipi rölenin yeri
const figBplace = (() => {
  const half = (x0, bad) => {
    let s = text(x0 + 118, 18, bad ? 'YANLIŞ' : 'DOĞRU', 'middle', 'sk-t');
    s += box(x0 + 68, 28, 100, 30) + small(x0 + 118, 47, 'ana sigorta');
    if (bad) {
      s += `<path class="sk-s" d="M${x0 + 118} 58 V78"/>` + box(x0 + 68, 78, 100, 34) + text(x0 + 118, 93, 'Tip A 30 mA') + small(x0 + 118, 106, 'bütün ev');
      s += `<path class="sk-s" d="M${x0 + 118} 112 V130 M${x0 + 58} 130 H${x0 + 178} M${x0 + 58} 130 V146 M${x0 + 178} 130 V146"/>`;
      s += box(x0 + 8, 146, 100, 34) + small(x0 + 58, 167, 'prizler');
      s += box(x0 + 128, 146, 100, 34) + text(x0 + 178, 161, 'Tip B 30 mA') + small(x0 + 178, 174, 'üç faz sürücü');
      s += `<path class="sk-a" d="M${x0 + 188} 144 V122 H${x0 + 128} V116"/>` + small(x0 + 194, 126, 'düz DC', 'start');
      s += small(x0 + 118, 198, 'Düz DC, A tipinden geçer ve onu köreltir:') + small(x0 + 118, 210, 'prizler korumasız kalır.');
    } else {
      s += `<path class="sk-s" d="M${x0 + 118} 58 V84 M${x0 + 58} 84 H${x0 + 178} M${x0 + 58} 84 V104 M${x0 + 178} 84 V104"/>`;
      s += box(x0 + 8, 104, 100, 34) + text(x0 + 58, 119, 'Tip A 30 mA') + small(x0 + 58, 132, 'prizler');
      s += box(x0 + 128, 104, 100, 34) + text(x0 + 178, 119, 'Tip B 30 mA') + small(x0 + 178, 132, 'kendi hattı');
      s += `<path class="sk-s" d="M${x0 + 178} 138 V154"/>` + small(x0 + 178, 168, 'üç faz sürücü');
      s += small(x0 + 118, 198, 'Düz DC yalnız B tipinden geçer;') + small(x0 + 118, 210, 'A tipi sağlam kalır.');
    }
    return s;
  };
  return svg(half(4, false) + half(256, true), 496, 220);
})();

// Şekil: trafodan uzaklaştıkça üç fazlı kısa devre akımı
const figPsc = plot({
  series: [
    { fn: (L) => psc({ kva: 630, L, A: 95 }).i3 / 1000, label: '630 kVA trafo' },
    { fn: (L) => psc({ kva: 400, L, A: 95 }).i3 / 1000, label: '400 kVA trafo' },
    { fn: (L) => psc({ kva: 160, L, A: 95 }).i3 / 1000, label: '160 kVA trafo' },
  ],
  x0: 0, x1: 250, y0: 0, y1: 24,
  ticksX: [0, 50, 100, 150, 200, 250], ticksY: [0, 4.5, 6, 10, 15, 20],
  hlines: [{ y: 6 }, { y: 10 }],
  xlabel: 'Trafodan pano girişine uzaklık (m), 95 mm² alüminyum hat', ylabel: 'Ik (kA)', w: 480, h: 250,
});

// ---------------------------------------------------------------- tablolar
const matchRows = [
  ['1,5', '16,5', '19,5', 'B10', 'aydınlatma: sorti 1,5 mm² olduğu için linye 2,5 mm² olsa da B10'],
  ['2,5', '23', '27', 'B16', 'priz linyeleri; gruplamada Iz’yi yeniden hesapla'],
  ['4', '30', '36', 'B25 (B20)', 'fırın, ocak, uzun priz hattı'],
  ['6', '38', '46', 'B32', 'ocak, ani su ısıtıcısı'],
  ['10', '52', '63', '50 A (gruplamada 40 A)', 'daire besleme, alt pano'],
  ['16', '69', '85', '63 A', 'besleme, büyük yük'],
  ['25', '90', '112', '80 A', 'bina kolonu, büyük alt pano'],
];
const zsRows = [10, 16, 20, 25, 32].map((In) => [`${In} A`, fmt(zsMax('B', In), 2), fmt(zsMax('C', In), 2), fmt(zsMax('D', In), 2)]);

export default {
  sections: [
    {
      id: 'asiri-akim',
      title: 'Aşırı yük ve kısa devre: neyden korunuyoruz?',
      blocks: [
        { p: 'Koruma elemanları tesisatın sigortası, yani "sigorta"sıdır. Ama her koruma elemanı farklı bir tehlikeye bakar: otomatik sigorta **kabloyu** aşırı akımdan korur; kaçak akım rölesi **insanı** elektrik çarpmasından ve binayı kaçak akım yangınından korur; parafudr **cihazları** aşırı gerilim darbelerinden korur. Bir tesisatın güvenli olması için bu üç işin ayrı ayrı ve doğru seçilmiş elemanlarla yapılması gerekir. Bu bölümde sırayla otomatik sigortaları, eriyen sigortaları, kaçak akım rölelerini, parafudrları ve yardımcı koruma rölelerini göreceksin.' },
        { p: 'Bu bölümde adı geçen elemanları önce resimde tanı: bir panonun kapağını açtığında hangisinin ne olduğunu bir bakışta söyleyebilmelisin.' },
        { gallery: 'koruma' },
        { h: 'Aşırı akımın iki biçimi' },
        { p: '**Aşırı yük:** sağlam bir devreden, kablonun taşıyabileceğinden fazla akım çekilmesidir. Örneğin 2,5 mm² priz hattına aynı anda elektrikli ısıtıcı, ütü ve su ısıtıcısı takmak. Akım anma değerinin 1,2–3 katı civarındadır; kablo yavaş yavaş ısınır. Tehlike dakikalar ya da saatler içinde gelişir; yalıtım yaşlanır, kurur, sonunda erir.' },
        { p: '**Kısa devre:** faz ile nötr, faz ile faz ya da faz ile toprak arasında çok düşük dirençli bir yol oluşmasıdır. Akım yüzlerce, hatta binlerce ampere çıkar; yalnız devrenin empedansı sınırlar. Kablo milisaniyeler içinde ısınır, ark ve kıvılcım oluşur. Koruma **anında** açmalıdır.' },
        { table: { head: ['Özellik', 'Aşırı yük', 'Kısa devre'], rows: [
          ['Akım düzeyi', 'In’nin 1,13–3 katı civarı', 'In’nin onlarca–yüzlerce katı'],
          ['Neden', 'fazla cihaz, sıkışmış motor, yanlış kesit', 'yalıtım hasarı, çivi, ezilme, yanlış bağlantı, su'],
          ['Gelişim süresi', 'saniyeler – saatler', 'milisaniyeler'],
          ['MCB’deki koruma', 'termik eleman (bimetal)', 'manyetik eleman (bobin)'],
          ['Eriyen sigortada', 'telin yavaş erimesi', 'telin anında erimesi, kumda ark sönmesi'],
          ['Tipik iz', 'kararmış kılıf, yumuşamış yalıtım', 'erimiş bakır, is, delinmiş boru'],
        ] } },
        { p: 'Bir üçüncü durum da **toprak arızasıdır**: faz iletkeni bir cihazın metal gövdesine değer. TN sisteminde bu bir kısa devre gibi büyük akım çeker ve sigorta açar; TT sisteminde ise akım toprak direnci üzerinden döner, çoğu zaman sigortayı açtıracak kadar büyük değildir. Bu yüzden TT sistemde kaçak akım rölesi zorunlu hale gelir (bkz. **Topraklama ve eşpotansiyel** bölümü).' },
        { box: 'note', text: 'Sigorta (aşırı akım koruması) **kabloyu ve cihazı korur, insanı korumaz.** İnsan vücudundan geçen 50 mA akım ölümcül olabilir; bu akım 16 A’lik sigortanın yanında hiçbir şeydir. İnsanı koruyan kaçak akım rölesidir.' },
        { box: 'warn', text: 'Bir sigortanın yerine tel bağlamak, eriyen sigortayı "yamamak" ya da daha büyük değerli sigorta takmak kesinlikle yapılmaz. Kablo korumasız kalır ve yangının önündeki son engel kalkar.' },
      ],
    },
    {
      id: 'otomatik-sigorta',
      title: 'Otomatik sigorta (MCB): yapı, eğriler, kesme kapasitesi',
      blocks: [
        { p: 'Sahada "otomat", "W otomat" ya da sadece "sigorta" denen bu cihazın standart adı **minyatür devre kesici (MCB)**’dir; konut ve benzeri tesislerde TS EN 60898-1 kapsamındadır. İçinde iki ayrı açma mekanizması vardır ve ikisi de aynı kontakları açar.' },
        { fig: fig1, caption: 'MCB iç yapısı (şematik): akım manyetik bobinden, kontaklardan ve bimetalden geçer. Kısa devrede bobin, aşırı yükte bimetal mandalı kurtarır; ark, ark hücresinde söndürülür.' },
        { list: [
          '**Termik eleman (bimetal):** iki farklı genleşme katsayılı metalden yapılmış şerittir. Akım geçtikçe ısınır, bükülür ve mandalı iter. Akım ne kadar büyükse o kadar çabuk açar: **ters zamanlı** karakteristik. Aşırı yükü korur.',
          '**Manyetik eleman (bobin):** akım belirli bir eşiği aştığında bobinin çektiği nüve mandalı anında kurtarır, kontakları açar. Açma süresi milisaniyeler düzeyindedir. Kısa devreyi korur.',
          '**Ark hücresi:** kontaklar açılırken oluşan arkı metal plakalara yönlendirip böler, soğutur ve söndürür.',
          '**Mandal ve kol:** elle açma-kapama ve arızada serbest açma (kol tutulsa bile cihaz açar).',
        ] },
        { h: 'Termik bölgedeki standart sınırlar' },
        { p: 'MCB’ler için iki önemli test akımı vardır: **1,13 · In** akımında cihaz en az 1 saat **açmamalı**; **1,45 · In** akımında 1 saatten kısa sürede **açmalıdır** (In ≤ 63 A için). Bu 1,45 değeri, kablo seçimindeki I2 ≤ 1,45 · Iz koşulunun kaynağıdır. 2,55 · In’de ise 32 A’e kadar olan sigortalarda açma süresi 1 saniye ile 1 dakika arasındadır.' },
        { table: { head: ['16 A sigortadan geçen akım', 'Katı', 'Ne olur?', 'Evdeki karşılığı'], rows: [
          ['18 A', '1,13', 'bir saatten önce açmaz', 'kettle ile ütü birlikte: sigorta atmaz ama hat sınırdadır'],
          ['23,2 A', '1,45', 'bir saat içinde açar', 'kettle, ütü ve saç kurutma birlikte: dakikalar sonra atar'],
          ['40,8 A', '2,55', '1–60 saniyede açar', 'takılı kalmış motor, aynı hatta dört ısıtıcı'],
          ['80 A ve üstü (B16)', '5', 'anında açar', 'kısa devre'],
        ] } },
        { h: 'Ön yüzdeki yazıları oku' },
        { fig: figPlate, caption: 'Solda otomatik sigorta, sağda ana girişe konan 300 mA gecikmeli kaçak akım rölesi. Hayat koruyan rölede IΔn yerinde 0,03 A yazar ve S harfi yoktur. Yenisini alırken bu yazıların hepsi eskisiyle ya da projeyle aynı olmalı; yalnız "16 amper" demek yetmez.' },
        { h: 'B, C ve D eğrileri' },
        { p: 'Termik davranış üç eğride benzerdir; fark, **manyetik açmanın hangi akımda başladığıdır**. Cihazın üzerinde "B16", "C25" gibi yazar: harf eğriyi, sayı anma akımını gösterir.' },
        { fig: fig2, caption: 'Şematik zaman-akım eğrileri. Yatay eksen anma akımının katları, dikey eksen açma süresi. Gölgeli şeritler manyetik açmanın gerçekleşebileceği aralıklar: B için 3–5 kat, C için 5–10 kat, D için 10–20 kat. Bu aralığın üstünde açma anlıktır.' },
        { table: { head: ['Eğri', 'Manyetik açma', 'Kullanım yeri', 'Örnek'], rows: [
          ['B', '3–5 × In', 'rezistif ve küçük kalkış akımlı yükler; konut aydınlatma ve priz linyeleri', 'B10 aydınlatma, B16 priz'],
          ['C', '5–10 × In', 'kalkış akımı olan yükler: motor, klima, kompresör, çok sayıda LED sürücüsü, trafo', 'C16 klima, C20 hidrofor'],
          ['D', '10–20 × In', 'çok yüksek kalkış akımlı yükler: büyük trafo, kaynak makinesi, ağır yolvermeli motor', 'D16 kaynak makinesi'],
        ] } },
        { p: 'Neden her yere C ya da D takmıyoruz? Çünkü manyetik eşik yükseldikçe, hat sonundaki bir arızada sigortanın **anında** açması için daha büyük kısa devre akımı gerekir. Uzun ve ince bir hatta arıza akımı birkaç yüz amperle sınırlıysa, B16 (en geç 80 A’de) hemen açar ama D16 (320 A gerekebilir) açmayabilir; kablo uzun süre arıza akımı taşır ve kişiler dokunma gerilimine maruz kalır. Kural: **yükün kalkış akımına izin veren en düşük eğriyi seç.**' },
        { box: 'tip', text: 'Bir sabah yeni LED armatürleri devreye aldığında B10 sigorta her açılışta atıyorsa, sorun aşırı yük değil, çok sayıda LED sürücüsünün aynı anda çektiği kısa süreli **ani akımdır** (inrush). Armatürleri iki linyeye böl, ani akım sınırlayıcı kullan ya da proje izin veriyorsa C eğrisine geç; ama önce çevrim empedansının C eğrisine uygun olduğunu kontrol et.' },
        { h: 'Anma akımları' },
        { p: 'Yaygın MCB anma akımları: 0,5 · 1 · 2 · 3 · 4 · 6 · 10 · 13 · 16 · 20 · 25 · 32 · 40 · 50 · 63 A. Daha büyük değerler (80–125 A) modüler tiplerde de bulunur; daha üstünde kompakt şalterler (MCCB) kullanılır. Konutta en çok 10, 16, 20, 25, 32, 40 A görürsün.' },
        { h: 'Kesme kapasitesi' },
        { p: 'Kesme kapasitesi (Icn), sigortanın **güvenle açabileceği en büyük kısa devre akımıdır**: 4,5 kA, 6 kA, 10 kA gibi değerler cihaz üzerinde bir kutu içinde yazar. Tesisin o noktasında oluşabilecek en büyük kısa devre akımı (beklenen kısa devre akımı) bu değeri aşarsa sigorta açmaya çalışırken patlayabilir, kontakları kaynak olabilir.' },
        { table: { head: ['Kesme kapasitesi', 'Tipik yer', 'Not'], rows: [
          ['4,5 kA', 'trafodan uzak, küçük konutlar', 'giderek daha az kullanılıyor'],
          ['6 kA', 'konut ve küçük işyeri panoları', 'en yaygın değer'],
          ['10 kA', 'trafoya yakın binalar, ana dağıtım panoları, sanayi', 'beklenen kısa devre akımı yüksekse'],
          ['> 10 kA', 'büyük sanayi, trafo çıkışı', 'MCCB / ACB; proje hesabı gerekir'],
        ] } },
        { p: 'Ne kadar yakın, o kadar tehlikeli: kısa devre akımını trafonun gücü ve hattın direnci belirler. Aşağıdaki grafik, pano girişindeki üç fazlı kısa devre akımının trafodan uzaklaştıkça nasıl düştüğünü gösterir (trafo u<sub>k</sub> = %4, hat 95 mm² alüminyum, üst şebeke sonsuz güçlü kabul edildi).' },
        { fig: figPsc, caption: `Kesikli çizgiler 6 kA ve 10 kA. 630 kVA trafoda akım ancak ${pscD(630, 95, 6)} m sonra, 400 kVA’da ${pscD(400, 95, 6)} m sonra 6 kA’nın altına iner. Trafonun hemen yanındaki binada 6 kA’lik sigorta yetmez.` },
        { calc: { title: 'Panomda beklenen kısa devre akımı', inputs: [
          { k: 'kva', label: 'Trafo gücü', v: 400, options: [[100, '100 kVA'], [160, '160 kVA'], [250, '250 kVA'], [400, '400 kVA'], [630, '630 kVA'], [1000, '1000 kVA']] },
          { k: 'uk', label: 'Trafo kısa devre gerilimi uk', v: 4, unit: '%' },
          { k: 'L', label: 'Trafo – bina arası hat', v: 60, unit: 'm' },
          { k: 'A', label: 'Hat kesiti', v: 95, unit: 'mm²' },
          { k: 'k', label: 'Hat iletkeni', v: 35, options: [[35, 'Alüminyum'], [56, 'Bakır']] },
          { k: 'kL', label: 'Daire kolonu (bakır) uzunluğu', v: 15, unit: 'm' },
          { k: 'kA', label: 'Daire kolonu kesiti', v: 10, unit: 'mm²' },
        ], out: (v) => {
          if (!(v.kva > 0) || !(v.uk > 0) || !(v.L >= 0) || !(v.A > 0) || !(v.kL >= 0) || !(v.kA > 0)) return 'Bütün değerler pozitif olmalı.';
          const a = psc({ ...v, kL: 0 });
          const b = psc(v);
          const need = (i) => (i <= 4500 ? '4,5 kA yeter, 6 kA seç' : i <= 6000 ? '6 kA' : i <= 10000 ? '10 kA' : '10 kA’den büyük (MCCB ya da üst sigortayla eşgüdüm)');
          return `Bina girişinde üç fazlı: **${fmt(a.i3 / 1000, 1)} kA** → kesme kapasitesi: ${need(a.i3)}.\nDaire panosunda faz-nötr: **${fmt(b.i1 / 1000, 1)} kA** → ${need(b.i1)}.\nYaklaşık hesaptır; kesin değeri ölçüm ya da proje verir.`;
        } } },
        { box: 'note', text: 'Beklenen kısa devre akımı, besleme trafosuna olan uzaklığa ve kablo kesitine bağlıdır; ölçümle (çevrim empedansı / kısa devre akımı ölçen tesisat test cihazıyla) ya da proje hesabıyla bulunur. Gerekli kesme kapasitesi için proje ve dağıtım şirketinin bildirdiği değer esastır.' },
        { box: 'mistake', text: 'Arıza sonrası açan sigortayı "nasılsa kalktı" diye tekrar tekrar kaldırmak. Sigorta kısa devre nedeniyle attıysa önce arızayı bul; aynı arızaya ikinci, üçüncü kez kapatmak hem sigortayı yıpratır hem arıza noktasında yangın riskini büyütür.' },
      ],
    },
    {
      id: 'kablo-uyumu',
      title: 'Kablo ile sigortayı eşleştirmek',
      blocks: [
        { p: 'Sigortanın görevi kabloyu korumak olduğundan, sigorta değeri **kabloya göre** seçilir, yüke göre değil. Yük sigortanın alt sınırını (Ib ≤ In), kablo üst sınırını (In ≤ Iz) belirler. Ayrıntılı kesit seçimini **Kablolar ve kesit seçimi** bölümünde gördün; burada pratik eşleşmeleri ve kontrolleri topluyoruz.' },
        { formula: 'I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub> · I<sub>2</sub> ≤ 1,45 · I<sub>z</sub>', where: 'MCB için I2 = 1,45 · In olduğundan ikinci koşul In ≤ Iz ile birlikte sağlanır. gG eriyen sigortada I2 ≈ 1,6 · In → In ≤ 0,9 · Iz.' },
        { table: { head: ['Kesit Cu (mm²)', 'Iz B2, 2 yüklü (A)', 'Iz C, 2 yüklü (A)', 'Yaygın koruma', 'Not'], rows: matchRows } },
        { box: 'warn', text: 'Bu tablo PVC yalıtımlı bakır kablo, 30 °C ortam ve tek devre (IEC 60364-5-52 tabanlı yaygın değerler) içindir. **Döşeme yöntemi, ortam sıcaklığı ve gruplama değişirse Iz düşer**; aynı borudan geçen birkaç devre, ısı yalıtımı içinde kalan hat ya da sıcak ortam için düzeltme katsayılarıyla yeniden hesapla.' },
        { example: {
          title: 'Bulaşık makinesi hattı için sigorta seçimi',
          q: `${x1.P} W gücünde bir bulaşık makinesine (rezistif ısıtıcı ağırlıklı, cos φ ≈ 1) ayrı hat çekiliyor. Kablo NYM 3×2,5 mm², boru içinde tek devre (B2), ortam 30 °C. Sigortayı seç.`,
          given: [`P = ${x1.P} W`, 'U = 230 V', `Iz = ${x1.iz} A (B2, 2 yüklü)`],
          steps: [
            `Tasarım akımı: Ib = ${x1.P} / 230 = ${fmt(x1.Ib, 1)} A.`,
            `Standart değerlerden Ib’nin üstündeki ilk değer: In = ${x1.In} A.`,
            `Kablo kontrolü: In = ${x1.In} A ≤ Iz = ${x1.iz} A → uygun. MCB olduğundan I2 koşulu da sağlanır.`,
            'Eğri: ısıtıcı rezistif yük, kalkış akımı küçük ve kısa → B eğrisi yeterli. Motor (pompa) küçük olduğundan B16 ile sorun beklenmez.',
            'Kaçak akım: ıslak hacimde kullanılan cihaz olduğundan 30 mA kaçak akım koruması altında olmalıdır.',
          ],
          result: `B${x1.In} otomatik sigorta, 30 mA kaçak akım koruması altında; kablo 2,5 mm² uygundur.`,
        } },
        { example: {
          title: 'Büyütülmüş sigorta: uyum kontrolü',
          q: `Bir dairede priz hattının sigortası sürekli attığı için birisi B16’yı B${x2.In} ile değiştirmiş. Hat 2,5 mm² NYM, boruda; aynı boruda iki devre var (kg = ${fmt(x2.kg, 2)}). Bu durum uygun mu? Eriyen sigorta kullanılsaydı hangi değer olurdu?`,
          given: [`Iz,tablo = ${x2.iz} A (B2)`, `kg = ${fmt(x2.kg, 2)}`, `In = ${x2.In} A`],
          steps: [
            `Düzeltilmiş Iz = ${x2.iz} · ${fmt(x2.kg, 2)} = ${fmt(x2.izd, 1)} A.`,
            `In ≤ Iz koşulu: ${x2.In} A > ${fmt(x2.izd, 1)} A → **sağlanmıyor**.`,
            `I2 koşulu: I2 = 1,45 · ${x2.In} = ${fmt(x2.I2, 2)} A; sınır 1,45 · Iz = ${fmt(x2.lim, 1)} A → **sağlanmıyor**. Kablo uzun süre aşırı yük taşıyabilir.`,
            `Doğru MCB: In ≤ ${fmt(x2.izd, 1)} A → B16.`,
            `gG eriyen sigorta: 20 A için I2 ≈ 1,6 · 20 = ${fmt(x2.gG20, 0)} A > ${fmt(x2.lim, 1)} A (uygun değil); 16 A için ${fmt(x2.gG16, 1)} A ≤ ${fmt(x2.lim, 1)} A (uygun).`,
          ],
          result: `B${x2.In} uygun değildir; B16 geri takılmalı ve sigortanın neden attığı (aşırı yük mü, arıza mı) araştırılmalıdır. Yük gerçekten fazlaysa devre ikiye bölünür ya da yeni hat çekilir.`,
        } },
        { checklist: { id: 'koruma-sigorta-secim', title: 'Sigorta seçerken ya da değiştirirken', items: [
          'Hattaki **en ince** kablonun kesiti görüldü (linye kalın, sorti ince olabilir)',
          'Iz, döşeme ve gruplamaya göre düzeltildi',
          'Ib ≤ In ≤ Iz sağlanıyor',
          'Eğri, yükün kalkışına izin veren en düşük eğri',
          'Hat sonunda Zs, seçilen eğrinin sınırının 0,8 katından küçük',
          'Kesme kapasitesi o noktanın kısa devre akımından büyük',
          'Kutup sayısı doğru: üç fazlı yükte üç kutup birlikte açar',
          'Eski sigorta neden atıyordu, cevabı bulundu',
        ] } },
        { h: 'Kısa devre akımı sigortayı açtırır mı?' },
        { p: 'Sigortanın kısa devrede anında açması için, **hattın en uzak ucundaki** arızada bile akımın manyetik eşiğin üst sınırını aşması gerekir. Bu akım, kaynağın (trafo, şebeke) empedansı ile hattın gidiş-dönüş direncinden oluşan **çevrim empedansına** (Zs) bağlıdır. TN sistemde otomatik açma koşulu:' },
        { formula: 'Z<sub>s</sub> · I<sub>a</sub> ≤ U<sub>0</sub> → Z<sub>s,maks</sub> = 230 V / I<sub>a</sub>', where: 'Ia: istenen sürede (son devrelerde 0,4 s) açmayı sağlayan akım; MCB için manyetik eşiğin üst sınırı (B: 5·In, C: 10·In, D: 20·In).' },
        { table: { head: ['In', 'B için Zs,maks (Ω)', 'C için Zs,maks (Ω)', 'D için Zs,maks (Ω)'], rows: zsRows } },
        { p: 'Ölçülen çevrim empedansı bu değerin altında olmalıdır. Ölçüm soğuk kabloda yapılır; yüklü kablonun direnci yaklaşık %20 artar. Bu yüzden ölçülen değerin tablodakinin **0,8 katını** geçmemesi aranır (standardın bilgi eki daha da temkinlidir, 2/3 verir).' },
        { example: {
          title: 'Hat sonunda kısa devre: B16 açar mı?',
          q: `TN-C-S beslemeli bir dairede kaynak (dış çevrim) empedansı Ze = ${fmt(x3.Ze, 2)} Ω kabul ediliyor. Panodan ${x3.L} m uzaktaki prizde faz-koruma iletkeni arasında kısa devre oluşuyor; hat 2,5 mm² bakır. B16 anında açar mı? Aynı hat D16 ile korunsaydı?`,
          given: [`Ze = ${fmt(x3.Ze, 2)} Ω (örnek değer; gerçekte ölçülür)`, `L = ${x3.L} m`, 'A = 2,5 mm²', 'κ = 56'],
          steps: [
            `Hat çevrim direnci (gidiş + dönüş): R = 2 · ${x3.L} / (56 · 2,5) = ${fmt(x3.Rl, 3)} Ω.`,
            `Zs = ${fmt(x3.Ze, 2)} + ${fmt(x3.Rl, 3)} = ${fmt(x3.Zs, 3)} Ω.`,
            `Kısa devre akımı: Ik = 230 / ${fmt(x3.Zs, 3)} = ${fmt(x3.Ik, 0)} A.`,
            `B16 manyetik üst sınır: 5 · 16 = 80 A. ${fmt(x3.Ik, 0)} A > 80 A → **anında açar**. C16 için 160 A gerekir, o da açar.`,
            `D16 için 20 · 16 = 320 A gerekir. ${fmt(x3.Ik, 0)} A < 320 A → manyetik açma **garanti değil**; açma termik bölgeye kalabilir ve 0,4 s koşulu sağlanmayabilir.`,
            `Pay kontrolü: C16 sınırı ${fmt(zsMax('C', 16), 2)} Ω, 0,8 katı ${fmt(0.8 * zsMax('C', 16), 2)} Ω. ${fmt(x3.Zs, 2)} Ω bunun altında; kablo ısınsa bile (${fmt(x3.hot, 2)} Ω) açar.`,
            `Karşılaştırma: aynı devre 80 m uzunlukta 1,5 mm² olsaydı Zs = ${fmt(x3.Zs15, 2)} Ω, Ik = ${fmt(x3.Ik15, 0)} A olurdu. C16 açmaz (< 160 A). B16 açar (> 80 A) ama ölçüm hedefi ${fmt(0.8 * zsMax('B', 16), 2)} Ω’a dayanmıştır; en ufak gevşek bağlantı koşulu bozar.`,
          ],
          result: `30 m, 2,5 mm² hatta Ik ≈ ${fmt(x3.Ik, 0)} A: B16 ve C16 anında açar, D16 uygun değildir. Uzun ve ince hatlarda düşük eğriyi seçmek bu yüzden önemlidir.`,
        } },
      ],
    },
    {
      id: 'eriyen-sigorta',
      title: 'Eriyen sigortalar: gG, NH bıçaklı, D tipi',
      blocks: [
        { p: 'Eriyen (buşonlu) sigorta en eski ve en basit koruma elemanıdır: içinde akım belirli bir değeri aşınca eriyen bir tel ya da şerit, onu saran kum (arkı söndürür) ve bir gövde bulunur. Eriyen sigorta bir kez çalışır, sonra değiştirilir. Bugün konut iç tesisatında yerini büyük ölçüde MCB’ye bırakmıştır; ama **sayaç öncesi, bina ana girişi, kolon hatları, sanayi panoları** ve çok yüksek kısa devre akımlı noktalarda hâlâ yaygındır, çünkü kesme kapasiteleri çok yüksektir (çoğu tipte 50–120 kA) ve arkadaki cihazların gördüğü kısa devre enerjisini sınırlarlar.' },
        { h: 'Kullanım sınıfları' },
        { list: [
          '**gG (eski adıyla gL):** genel amaçlı, kabloları ve hatları hem aşırı yükte hem kısa devrede korur. Tesisatta en çok kullanılan sınıf.',
          '**aM:** yalnız kısa devre koruması; motor devrelerinde kalkış akımına dayanır, aşırı yükü termik röle korur.',
          '**gR / aR:** yarı iletken koruma (sürücü, doğrultucu) için çok hızlı tipler.',
          '**gPV:** fotovoltaik DC devreler için.',
        ] },
        { table: { head: ['Tip', 'Yapı', 'Anma akımı aralığı (tipik)', 'Kullanım yeri', 'Değişim'], rows: [
          ['D tipi (vidalı)', 'porselen başlık, buşon, kalibre (ayar) halkası', '2–63 A (D01–D03 kompakt tiplerde 2–100 A)', 'eski konut panoları, sayaç girişleri, küçük işletmeler', 'enerji kesilip buşon döndürülerek değiştirilir'],
          ['NH (bıçaklı)', 'bıçak kontaklı gövde, altlık', '6–1250 A (boylara göre)', 'bina girişi, kolon, trafo çıkışı, sanayi panosu', 'yalnız yetkili kişi, yükte değil, NH sigorta çekme kolu ve uygun KKD ile'],
          ['Silindirik (ferrul)', '10×38, 14×51, 22×58 mm gibi', '0,5–125 A', 'kumanda devreleri, ölçü devreleri, PV', 'sigorta yuvası açılarak'],
        ] } },
        { p: 'D tipi sigortalarda alt kısma takılan **kalibre (ayar) halkası** önemlidir: her anma akımının halka çapı farklıdır ve büyük değerli buşonun küçük değerli yuvaya takılmasını engeller. Halkayı çıkarmak ya da büyütmek bu güvenliği ortadan kaldırır.' },
        { box: 'warn', title: 'NH sigorta ile çalışma', text: 'NH bıçaklı sigortalar genellikle bina girişi gibi yüksek kısa devre akımlı noktalarda bulunur ve sayaç öncesi olabilir. Yükte çekilen NH sigortada ciddi ark oluşur. Bu işi yalnız yetkili kişi, dağıtım şirketinin izni ve kurallarıyla, yük kesildikten sonra, sigorta çekme kolu, yüz siperi ve ark korumalı giysiyle yapar.' },
        { box: 'mistake', text: 'Eriyen sigortayı ince bir tel parçasıyla "tamir etmek". Tel kalınlığı belli değildir, kum ve gövde arkı söndürecek şekilde tasarlanmamıştır; kısa devrede patlama ve yangına yol açar. Her zaman aynı tip ve değerde yeni sigorta tak.' },
        { h: 'Seçicilik: sigortalar arası' },
        { p: 'Ardışık iki koruma elemanı arasında seçicilik (selektivite), arızaya en yakın elemanın açması, üsttekinin kapalı kalması demektir. gG sigortalar arasında yaygın pratik kural, **üstteki sigortanın anma akımının alttakinin en az 1,6 katı** olmasıdır (örneğin 63 A üstte, 40 A altta). MCB’lerin arkasındaki eriyen sigortalar ya da MCB-MCB kademelerinde ise seçicilik üreticilerin yayımladığı **seçicilik tablolarından** okunur; anma akımları arasındaki oran tek başına yeterli değildir, çünkü MCB’ler kısa devrede çok hızlı açar ve iki kademe birlikte açabilir.' },
      ],
    },
    {
      id: 'kacak-akim',
      title: 'Kaçak akım rölesi (RCD)',
      blocks: [
        { p: 'Kaçak akım rölesi (sahada "kaçak akım", "hayat koruma rölesi", standart adıyla **RCD**), devreye giden akımla devreden dönen akım arasındaki farkı ölçer. Normalde fazdan giden akımın tamamı nötrden geri döner. Fark varsa, akımın bir kısmı başka bir yoldan – bir insanın vücudundan ya da hasarlı bir yalıtımdan toprağa – gidiyor demektir. Bu fark anma kaçak akımını (IΔn) aştığında röle devreyi milisaniyeler içinde açar.' },
        { fig: fig3, caption: 'RCD çalışma prensibi: faz ve nötr aynı toroidden geçer. Akımlar eşitken manyetik alanlar birbirini yok eder. Kaçak olduğunda fark akımı toroidde gerilim indükler, açtırma rölesi kontakları açar. Test butonu bir direnç üzerinden yapay kaçak oluşturur.' },
        { h: 'Duyarlılık: 30 mA ve 300 mA' },
        { list: [
          '**10 mA (çok duyarlı):** tek bir cihazın ya da özel bir yerin (bazı tıbbi ve laboratuvar prizleri) önünde; eve genel koruma olarak takılırsa sürekli atar.',
          '**30 mA (yüksek duyarlılık):** insan hayatını korur. Doğrudan temas halinde bile vücuttan geçen akımı tehlikeli süreye ulaşmadan keser. Prizler, banyo ve ıslak hacimler, dış mekân, seyyar cihaz beslemeleri için kullanılır.',
          '**100 mA:** bazı özel uygulamalarda; dolaylı temasa karşı koruma.',
          '**300 mA (yangın koruması):** yalıtım hasarı nedeniyle oluşan ve zamanla yangına yol açabilecek kaçak akımları keser. Genellikle ana girişte, gecikmeli (S tipi) olarak kullanılır. İnsan hayatını korumak için yeterli değildir.',
        ] },
        { p: 'Elektrik İç Tesisleri Yönetmeliği (madde 18) iki kademeyi birlikte ister: **ana dağıtımda 300 mA** (yangın), **tali dağıtımda 30 mA** (hayat). IEC 60364-4-41 de 32 A’e kadar olan genel kullanım prizlerinde ve dış mekânda kullanılan taşınabilir cihaz devrelerinde 30 mA’yi şart koşar.' },
        { p: 'Genel tip RCD’ler anma kaçak akımında en geç **300 ms**, 5 katında (30 mA için 150 mA) en geç **40 ms** içinde açar. Standart, RCD’nin IΔn’nin yarısında açmamasına, IΔn’de ise kesin açmasına izin verir; yani 30 mA’lik bir röle 15–30 mA arasında herhangi bir değerde açabilir.' },
        { table: { head: ['Kaçak akım', '30 mA rölede', 'Genel tip: en geç', 'S tipi (gecikmeli)'], rows: [
          ['0,5 · IΔn', '15 mA', 'açmaz', 'açmaz'],
          ['1 · IΔn', '30 mA', '300 ms', '130–500 ms'],
          ['2 · IΔn', '60 mA', '150 ms', '60–200 ms'],
          ['5 · IΔn', '150 mA', '40 ms', '50–150 ms'],
        ] } },
        { h: 'Rölenin taşıyabildiği akım: In' },
        { p: 'RCD’nin üstünde iki akım yazar. IΔn duyarlılıktır; **In** (25, 40, 63 A…) ise kontakların sürekli taşıyabildiği akımdır. RCD kendini aşırı yükten **korumaz**: 25 A’lik röleden 45 A geçerse açmaz, içeriden erir. Bu yüzden rölenin In değeri, onu besleyen sigortanın değerinden küçük olmamalıdır.' },
        { table: { head: ['Üstteki (ana) sigorta', 'Altındaki linyeler', 'RCD’nin In değeri', 'Neden'], rows: [
          ['25 A', '2 × B16', '25 A ya da 40 A', 'üstteki sigorta akımı 25 A ile sınırlar'],
          ['40 A', '3 × B16 + B10', '**40 A**', 'alttakilerin toplamı 58 A, ana sigorta 40 A ile sınırlar; 25 A röle yanar'],
          ['63 A', '4 × B16 + B32', '63 A', 'ana sigortaya eşit ya da büyük'],
        ] } },
        { h: 'RCD tipleri: hangi kaçak akımı algılar?' },
        { p: 'Modern cihazların içindeki elektronik (doğrultucu, inverter, frekans konvertörü) kaçak akımı her zaman temiz bir sinüs olarak üretmez. Kaçak akım darbeli DC ya da düz DC olabilir. Yanlış tipte RCD bu akımı algılamaz; daha kötüsü, düz DC kaçak toroidi doyurup rölenin sonraki AC kaçaklara da kör olmasına yol açabilir.' },
        { fig: figTypes, caption: 'RCD tipleri birbirinin üstüne eklenir: A tipi AC’nin gördüğünü, F tipi A’nın gördüğünü, B tipi hepsini görür. Rölenin üzerindeki küçük dalga simgesi bu tipi gösterir.' },
        { table: { head: ['Tip', 'Algıladığı kaçak akım', 'Nerede gerekli / uygun'], rows: [
          ['AC', 'yalnız sinüsoidal AC', 'yalnız basit rezistif ve endüktif yükler; günümüz cihazları için yetersiz kalabilir'],
          ['A', 'AC + darbeli DC (yarım dalga doğrultulmuş)', 'konutlarda genel kullanım: tek fazlı elektronik cihazlar, LED sürücüleri, bilgisayar, ev aletleri'],
          ['F', 'A + karışık frekanslı kaçak (tek fazlı frekans konvertörü)', 'inverterli çamaşır makinesi, inverterli klima, ısı pompası, tek fazlı pompa sürücüsü'],
          ['B', 'F + düz (pürüzsüz) DC kaçak', 'üç fazlı frekans konvertörü, bazı FV inverterleri (üretici isterse), DC algılaması olmayan elektrikli araç şarj ünitesi, tıbbi cihazlar'],
          ['A + 6 mA DC algılama', 'A tipi + şarj ünitesindeki 6 mA DC algılama', 'elektrikli araç şarjı: şarj ünitesi içinde 6 mA DC algılama varsa A tipi, yoksa B tipi'],
        ] } },
        { box: 'note', text: 'Hangi tesis bölümünde hangi RCD tipinin ve duyarlılığın zorunlu olduğu yönetmelik ve standartlarla belirlenir; cihaz üreticisinin kullanım kılavuzu da RCD tipini belirtir. Yürürlükteki Elektrik İç Tesisleri Yönetmeliği’nin güncel sürümünü ve cihaz kılavuzunu kontrol et. Genel eğilim AC tipinden A ve üstü tiplere geçiştir.' },
        { h: 'B tipi röle nereye konur?' },
        { p: 'B tipi gerektiren bir cihaz, kaçağında düz DC üretebilir. Bu DC, cihazla şebeke arasındaki **bütün** rölelerden geçer. Üstte A tipi varsa 6 mA’den sonra doyar ve sinüs kaçaklarını da kaçırabilir. Bu yüzden B tipi rölenin hattı A tiplerinin **altından değil, yanından** çekilir.' },
        { fig: figBplace, caption: 'Üç fazlı sürücü, transformatörsüz güneş inverteri ya da DC algılamasız şarj ünitesi, A tipi rölenin arkasına bağlanmaz; ana sigortadan ayrı bir B tipi kolla beslenir.' },
        { h: 'RCBO: kaçak akım korumalı otomat' },
        { p: 'RCBO, MCB ile RCD’yi tek gövdede birleştirir: hem aşırı akım hem kaçak akım korur (TS EN 61009). En büyük avantajı **her devrenin kendi kaçak akım korumasının olmasıdır**: bir devredeki kaçak yalnız o devreyi kapatır. Tek bir 30 mA RCD’nin arkasına tüm daireyi bağlamak yerine, her linyeye RCBO kullanmak ya da en azından devreleri iki-üç RCD’ye bölmek, buzdolabının gece kaçak akım yüzünden kapanmasını ve evin karanlıkta kalmasını önler.' },
        { h: 'Test butonu: ayda bir' },
        { steps: [
          'Kaçak akım rölesinin üzerindeki **T** (test) butonuna bas.',
          'Röle hemen açmalıdır. Açmıyorsa röle arızalıdır; tesisat korunmuyor demektir, değiştir.',
          'Röleyi tekrar kaldır; açtırdığın devrelerdeki saat, buzdolabı gibi cihazları kontrol et.',
          'Kullanıcıya bu testi **ayda bir** (ya da üreticinin önerdiği aralıkta) yapmasını öğret; panoya etiket yapıştır.',
        ] },
        { p: 'Test butonu yalnız rölenin mekanik ve elektriksel olarak çalıştığını gösterir; **açma akımını ve süresini** ölçmez, topraklamanın iyi olduğunu da göstermez. Devreye almada ve periyodik kontrolde RCD, tesisat test cihazıyla IΔn ve 5·IΔn’de süre ölçülerek test edilir (bkz. **Ölçüm, test ve devreye alma** bölümü).' },
        { box: 'warn', text: 'Kaçak akım rölesi sık atıyor diye **asla iptal etme, köprüleme ya da daha duyarsız olanla değiştirme**. RCD sık atıyorsa tesisatta gerçek bir kaçak vardır ve bir gün bir insan o kaçak yolun parçası olabilir.' },
        { h: 'RCD neden sık atar? Giriş' },
        { table: { head: ['Olası neden', 'Nasıl anlaşılır', 'Yapılacak'], rows: [
          ['Nemli buat, dış priz, bahçe aydınlatması', 'yağmurdan sonra atıyor', 'IP sınıfı uygun malzeme, conta, kablo girişini aşağıdan yap'],
          ['Rezistanslı cihazda kaçak (termosifon, çamaşır makinesi, fırın)', 'cihaz çalışınca atıyor; fişi çekince atmıyor', 'cihazın yalıtımını ölç, rezistansı değiştirt'],
          ['Nötr-toprak teması', 'yük yokken bile atıyor ya da hiç kaldırılamıyor', 'devreleri tek tek ayır, N-PE yalıtımını ölç'],
          ['Ortak nötr (iki devrenin nötrü karışmış)', 'bir devreyi açınca diğerinin RCD’si atıyor', 'her devrenin nötrünü kendi RCD’sinden geçir'],
          ['Toplam sürekli kaçak (çok sayıda elektronik cihaz)', 'rastgele zamanlarda, özellikle ani gerilim dalgalanmasında', 'devreleri birden fazla RCD’ye böl; sürekli kaçak IΔn’nin yaklaşık %30’unu aşmasın'],
          ['Aşırı gerilim darbesi, yıldırım', 'fırtınada atıyor', 'parafudr, gerekirse darbe akımına dayanıklı (ör. "G" sınıfı) RCD'],
          ['Yanlış tip RCD veya arızalı röle', 'ölçümde açma değeri anormal', 'doğru tipte yeni röle'],
        ] } },
        { p: 'Sistematik arıza arama yöntemi ve vaka örnekleri **Arıza bulma ve onarım** bölümündedir.' },
      ],
    },
    {
      id: 'rcd-secimi',
      title: 'Çok cihazlı evde hangi RCD, kaç tane?',
      blocks: [
        { p: 'Eski evde bir buzdolabı, bir televizyon, birkaç ampul vardı; tek bir 30 mA AC tipi röle yıllarca sorunsuz çalıştı. Bugünkü evde inverterli klima, inverterli çamaşır makinesi, indüksiyon ocak, bilgisayarlar ve onlarca LED sürücüsü var. Bunların hepsinin girişinde, parazit süzen küçük kondansatörler bulunur ve bunlar **sağlamken bile** toprağa biraz akım kaçırır. Soru artık "röle var mı?" değil, "doğru tip mi ve kaç tane?" sorusudur.' },
        { h: 'Üç karar' },
        { steps: [
          '**Tip:** röledeki en zor cihaza bak. Tek fazlı inverter yoksa A, varsa F (en azından A). Üç fazlı sürücü, transformatörsüz güneş inverteri ya da DC algılamasız şarj ünitesi varsa o cihaz için ayrı B. AC tipi yeni işte kullanılmaz.',
          `**Sayı:** sağlam cihazların toplam sürekli kaçağı, rölenin 0,3 · IΔn değerini geçmesin. 30 mA rölede bu **${fmt(LB, 0)} mA**’dir. Geçerse röle, hiçbir arıza yokken ufak bir gerilim dalgasında atar.`,
          '**Gruplama:** aynı anda ölmemesi gerekenleri ayır. Buzdolabı ile bahçe prizi, kombi ile banyo aynı rölede olmasın. Her odanın aydınlatması ile prizi farklı rölede olursa biri atınca karanlıkta kalmazsın.',
        ] },
        { table: { head: ['Cihaz', 'Sürekli kaçak, tasarım kabulü (mA)', 'Uygun tip'], rows: [
          ['LED armatür (sürücülü)', '0,3', 'A'],
          ['Televizyon, modem, şarj aleti (çift yalıtımlı)', '0,2', 'A'],
          ['Masaüstü bilgisayar ve ekran', '1,5', 'A'],
          ['Buzdolabı, bulaşık makinesi', '1', 'A; inverterliyse F'],
          ['Çamaşır makinesi, klima (inverterli)', '2', 'F, en az A'],
          ['İndüksiyon ocak', '2', 'A ya da üreticinin istediği'],
          ['Rezistanslı ısıtıcı, fırın, termosifon', 'kW başına 0,75 civarı', 'A'],
          ['Üç fazlı ısı pompası, sürücülü pompa', 'üretici verisi (3,5 ve üstü olabilir)', 'B'],
          ['Elektrikli araç şarjı', 'üretici verisi', 'kendi devresi ve kendi rölesi: 6 mA DC algılama varsa A, yoksa B'],
        ] } },
        { box: 'note', text: 'Tablodaki kaçaklar keşifte kullanılacak kabullerdir, cihazdan cihaza değişir. Gerçek değeri kaçak akım pensiyle, faz ve nötrü birlikte sararak ölçersin (bkz. **El aletleri ve ölçü aletleri**).' },
        { example: { title: 'Dört odalı evde röle sayısı', q: `Evde şunlar var: ${HOME.map(([n, a]) => `${a} × ${n[0].toLocaleLowerCase('tr') + n.slice(1)}`).join(', ').replace('lED', 'LED').replace('tV', 'TV')}. 30 mA röleler kullanılacak. Kaç röle, hangi tip?`, given: [`Rölede sürekli kaçak ≤ 0,3 · 30 = ${fmt(LB, 0)} mA`, 'Kaçak kabulleri yukarıdaki tablodan'], steps: [
          `Toplam: ${HOME.map((r) => fmt(r[1] * r[2], 1)).join(' + ')} = **${fmt(hSum(), 1)} mA**.`,
          `En az röle: ${fmt(hSum(), 1)} / ${fmt(LB, 0)} = ${fmt(hSum() / LB, 2)} → **${homeN} röle**. Tek röle takılsaydı anma değerinin (30 mA) yarısını aşan ${fmt(hSum(), 1)} mA ile sürekli atardı.`,
          `1. röle (A): aydınlatma, kombi, televizyon, bilgisayar → ${fmt(hSum(1), 1)} mA.`,
          `2. röle (F; buzdolabı inverterli): mutfak → ${fmt(hSum(2), 1)} mA.`,
          `3. röle (F): çamaşır makinesi ve klimalar → ${fmt(hSum(3), 1)} mA.`,
          'Üç grup da 9 mA’nin altında. Girişte bunların üstüne 300 mA S tipi gelir.',
        ], result: `${homeN} adet 30 mA röle: biri A, ikisi F tipi. İleride araç şarjı eklenirse bu üçünden hiçbirine bağlanmaz, kendi hattı ve kendi rölesi olur.` } },
        { calc: { title: 'Kaçak bütçesi: kaç 30 mA röle?', inputs: [
          { k: 'led', label: 'LED armatür', v: 15, unit: 'adet' },
          { k: 'pc', label: 'Masaüstü bilgisayar', v: 1, unit: 'adet' },
          { k: 'kk', label: 'TV, modem, şarj aleti', v: 5, unit: 'adet' },
          { k: 'inv', label: 'İnverterli cihaz ve indüksiyon ocak', v: 4, unit: 'adet' },
          { k: 'be', label: 'Diğer beyaz eşya, kombi', v: 3, unit: 'adet' },
          { k: 'kw', label: 'Rezistanslı ısıtıcıların toplamı', v: 4, unit: 'kW' },
          { k: 'uc', label: 'Üç fazlı sürücü ya da araç şarjı', v: 0, options: [[0, 'yok'], [1, 'var']] },
        ], out: (v) => {
          if (['led', 'pc', 'kk', 'inv', 'be', 'kw'].some((k) => !(v[k] >= 0))) return 'Sayılar sıfır ya da pozitif olmalı.';
          const t = v.led * 0.3 + v.pc * 1.5 + v.kk * 0.2 + v.inv * 2 + v.be * 1 + v.kw * 0.75;
          const n = Math.max(1, Math.ceil(t / LB - 1e-9));
          return `Tahmini sürekli kaçak: **${fmt(t, 1)} mA** (röle başına en çok ${fmt(LB, 0)} mA).\nEn az **${n}** adet 30 mA röle. ${n === 1 ? 'Yine de iki röleye böl: biri atınca evin yarısı çalışır.' : 'Cihazları röleler arasında dengeli paylaştır.'}\nTip: ${v.inv > 0 ? 'inverterli cihazların grubu F, ötekiler A' : 'A'}${Number(v.uc) ? '; üç fazlı sürücü ya da şarj ünitesi için ayrı hat ve üreticinin istediği tip (çoğunlukla B, 6 mA DC algılamalı şarjda A)' : ''}.`;
        } } },
        { checklist: { id: 'koruma-rcd-secim', title: 'RCD’yi seçerken ve takarken', items: [
          'Tip, gruptaki en zor cihaza göre: en az A',
          'Üç fazlı sürücü, güneş inverteri, araç şarjı kendi rölesinde',
          'Rölenin In değeri üstteki sigortadan küçük değil',
          'Gruptaki tahmini kaçak 9 mA’yi geçmiyor',
          'Buzdolabı ve kombi, ıslak hacim ve bahçeyle aynı rölede değil',
          'Girişte 300 mA S tipi var, altta 30 mA',
          'Her rölenin nötrü kendi N barasında',
          'Test butonuyla denendi, sonra cihazla süresi ölçüldü',
          'Panoya "ayda bir T’ye bas" etiketi yapıştırıldı',
        ] } },
        { box: 'mistake', text: 'Dükkândan "kaçak akım ver" diye almak. Rafta en ucuz duran çoğu zaman AC tipidir; inverterli çamaşır makinesinin kaçağını görmeyebilir. Tipini ve In değerini söyleyerek iste, kutuda değil **rölenin üstünde** kontrol et.' },
      ],
    },
    {
      id: 'secicilik',
      title: 'Seçicilik ve kademeli koruma',
      blocks: [
        { p: 'İyi tasarlanmış bir tesisatta bir arıza yalnız **kendi devresini** kapatır. Mutfakta bir su ısıtıcısı kaçak yaptığında bütün bina karanlığa gömülmemeli, asansör durmamalı, buzdolapları kapanmamalıdır. Buna seçicilik denir. Aşırı akım korumasında seçicilik anma akımları ve eğrilerle, kaçak akım korumasında ise **duyarlılık ve gecikme** ile sağlanır.' },
        { fig: fig5, caption: 'Kademeli kaçak akım koruması: girişte gecikmeli (S tipi) 300 mA, devrelerde 30 mA. Bir devredeki kaçakta yalnız o devrenin 30 mA koruması açar.' },
        { h: 'Kaçak akımda seçicilik' },
        { list: [
          'Üstteki ve alttaki iki RCD **aynı duyarlılıkta ve gecikmesiz** ise seçicilik yoktur: hangisinin önce açacağı belli olmaz, genellikle ikisi birden açar.',
          'Seçicilik için üstteki RCD **S tipi (seçici, gecikmeli)** olmalı ve duyarlılığı alttakinin en az **3 katı** olmalıdır (ör. üstte 300 mA S, altta 30 mA).',
          'S tipi RCD, IΔn’de tipik olarak 130–500 ms arasında açar; 30 mA genel tip ise 300 ms’den kısa sürede açar. Böylece alttaki önce davranır.',
          'Ana girişteki S tipi röle aynı zamanda tesisin geneline **yangın koruması** sağlar.',
        ] },
        { h: 'Aşırı akımda seçicilik' },
        { list: [
          'Konut panosunda ana şalter (ör. 40 A) ile linye sigortaları (10–20 A) arasında **aşırı yükte** seçicilik kolayca sağlanır.',
          '**Kısa devrede** ise ana şalter ile linye MCB’leri birlikte açabilir; tam seçicilik için üreticinin seçicilik tabloları, gerekirse seçici ana devre kesiciler (SHU benzeri) kullanılır.',
          'Sayaç sonrası ana sigorta ile daire panosu arasında, dağıtım şirketinin ve projenin belirlediği değerlere uyulur.',
        ] },
        { box: 'tip', text: 'Panoyu tasarlarken kendine şunu sor: "Bu devrede arıza olursa evde ne kapanır?" Buzdolabı, kombi, alarm, modem gibi sürekli çalışması gereken cihazları, kaçak akım riski yüksek devrelerle (dış mekân, banyo, çamaşır makinesi) aynı RCD’nin arkasına koyma.' },
        { box: 'mistake', text: 'Ana girişe genel tip (gecikmesiz) 30 mA RCD koyup arkasına da 30 mA RCD’ler takmak. Kaçakta hangisinin açacağı rastgeledir; çoğu zaman bütün ev kapanır, kullanıcı bıkıp röleyi iptal ettirir.' },
      ],
    },
    {
      id: 'parafudr',
      title: 'Parafudr (SPD) ve ark hatası koruması (AFDD)',
      blocks: [
        { p: 'Yıldırım düşmesi, şebekedeki anahtarlamalar ya da büyük yüklerin devreden çıkması, mikrosaniyeler süren ama binlerce volta ulaşan **aşırı gerilim darbeleri** üretir. Bu darbeler elektronik kartları, LED sürücülerini, kombi kartlarını, modemleri bozar. Parafudr (**SPD**, aşırı gerilim koruma cihazı) normalde açık devre gibi davranır; gerilim belirli bir eşiği aşınca çok hızlı iletime geçer ve darbeyi koruma iletkenine (toprağa) yönlendirir.' },
        { h: 'Tip 1, 2, 3' },
        { table: { head: ['Tip', 'Test dalgası', 'Nerede', 'Ne zaman gerekir (tipik)'], rows: [
          ['Tip 1', '10/350 µs (doğrudan yıldırım akımı)', 'bina girişi, ana dağıtım panosu', 'binada dış yıldırımlık (paratoner) varsa ya da besleme havai hatla geliyorsa'],
          ['Tip 2', '8/20 µs (dolaylı darbeler)', 'ana pano ve dağıtım panoları', 'çoğu konut ve işyerinde temel koruma'],
          ['Tip 1+2', 'her ikisi', 'bina girişi, tek pano', 'kompakt çözüm'],
          ['Tip 3', '1,2/50 µs ve 8/20 µs karma', 'hassas cihazın yakını (priz tipi, ray tipi)', 'Tip 2’den uzak (yaygın kabul ~10 m üstü) hassas cihazlar'],
        ] } },
        { p: 'Parafudr seçerken üç değere bak: **Uc** (sürekli çalışma gerilimi, 230 V şebekede tipik 275 V), **Up** (koruma seviyesi; cihazın darbe dayanımından düşük olmalı, konut için genellikle 1,5 kV altı hedeflenir) ve **In/Imax** ya da **Iimp** (dayanabileceği darbe akımı). Sistem tipine göre bağlantı şekli değişir: TN-S’de L-PE ve N-PE yolları, TT’de çoğu zaman "3+1" (fazlar-nötr arası varistör, nötr-PE arası gaz deşarj tüpü) düzeni kullanılır.' },
        { fig: fig4, caption: 'Parafudrun panoya bağlanması (TN-S için basitleştirilmiş): faz yedek sigorta üzerinden, nötr doğrudan parafudr modüllerine; modüllerin ortak ucu PE barasına gider. Bağlantı iletkenlerinin toplam uzunluğu mümkün olduğunca kısa olmalıdır.' },
        { h: 'Bağlantıda en önemli kural: kısa kablo' },
        { p: 'Darbe akımı çok hızlı değişir; iletkenin endüktansı her metrede yaklaşık 1 µH civarındadır ve birkaç kA’lik darbede **her metre yaklaşık 1 kV ek gerilim** demektir. Yani parafudrun koruma seviyesi 1,2 kV olsa bile, 1 m’lik dolambaçlı bağlantı kablosuyla cihazlara 2 kV’un üstü ulaşabilir. Bu yüzden:' },
        { list: [
          'Parafudrun faz/nötr bağlantısı ve PE bağlantısının toplam uzunluğu yaygın hedef olarak **0,5 m’yi geçmemeli**; mümkünse "V bağlantısı" (giriş kablosu önce parafudra, oradan baraya) yapılır.',
          'Bağlantı kabloları düz ve birbirine yakın gitsin; halka yapma.',
          'PE bağlantısı Tip 1 için en az 16 mm² bakırdır. Tip 2 için eski kaynaklarda 4 mm² yazar; 6 mm² seç, yeni istekleri de karşılarsın. Faz ve nötr bağlantısı Tip 1’de en az 6 mm², Tip 2’de en az 2,5 mm². Üretici kılavuzu esastır.',
          'Parafudrun önüne üreticinin belirttiği **yedek (back-up) sigortayı** koy; parafudr ömrünü doldurup kısa devre olursa bu sigorta açar.',
          'Durum göstergesi (yeşil/kırmızı pencere) olan modülleri seç; kırmızıya dönen modülü değiştir.',
        ] },
        { h: 'Cihaz ne kadarına dayanır?' },
        { p: 'Parafudrun işi darbeyi sıfırlamak değil, cihazın dayanabileceği değerin altına indirmektir. 230/400 V tesiste bu dayanım yere göre dört sınıfa ayrılır.' },
        { table: { head: ['Kategori', 'Darbe dayanımı', 'Nerede', 'Örnek'], rows: [
          ['IV', '6 kV', 'bina girişi', 'sayaç, ana sigorta'],
          ['III', '4 kV', 'sabit tesisat', 'pano, sigorta, priz, kablo'],
          ['II', '2,5 kV', 'fişli cihaz', 'buzdolabı, el aleti, süpürge'],
          ['I', '1,5 kV', 'hassas elektronik', 'bilgisayar, kart, modem'],
        ] } },
        { example: { title: 'Bağlantı kablosu parafudru nasıl bozar?', q: `Koruma seviyesi Up = ${fmt(sp.up, 1)} kV olan Tip 2 parafudr panonun alt köşesine konmuş; faz ve PE bağlantılarının toplamı ${fmt(sp.L, 1)} m. Hassas elektronik korunuyor mu? Toplam ${fmt(sp.L2, 1)} m olsaydı?`, given: [`Up = ${fmt(sp.up, 1)} kV`, 'Bağlantı kablosunda yaklaşık 1 kV/m', 'Hassas elektroniğin dayanımı 1,5 kV, fişli cihazın 2,5 kV'], steps: [
          `Cihaza ulaşan: ${fmt(sp.up, 1)} + ${fmt(sp.L, 1)} · 1 = **${fmt(sp.u, 1)} kV**. Buzdolabı kurtulur (2,5 kV), modem kurtulmaz (1,5 kV).`,
          `Kısa bağlantıda: ${fmt(sp.up, 1)} + ${fmt(sp.L2, 1)} = **${fmt(sp.u2, 1)} kV**. Hassas cihaz için hâlâ sınırın biraz üstündedir.`,
          'Bilgisayar ve modem için prizde ya da hattın sonunda ayrıca Tip 3 koruma gerekir.',
        ], result: `Aynı parafudr, yalnız yeri değiştiği için ${fmt(sp.u - sp.u2, 1)} kV daha iyi korur. Parafudrun yeri, PE barasının hemen yanıdır.` } },
        { checklist: { id: 'koruma-parafudr', title: 'Parafudr takarken', items: [
          'Tip doğru: yıldırımlık ya da havai hat varsa girişte Tip 1 (ya da 1+2)',
          'Bağlantı şeması sisteme uygun (TN-S ya da TT için 3+1)',
          'Uc en az 275 V, Up 1,5 kV’un altında',
          'Önündeki yedek sigorta üreticinin izin verdiği değerde',
          'Faz ve PE bağlantılarının toplamı 0,5 m’yi geçmiyor',
          'PE bağlantısı en az 6 mm² (Tip 1’de 16 mm²), en kısa yoldan ana topraklama barasına',
          'Kaçak akım rölelerinin önünde (besleme tarafında)',
          'Durum penceresi görünür yerde, müşteriye rengi anlatıldı',
          'Yalıtım direnci ölçülürken parafudr modülleri çıkarıldı, sonra takıldı',
        ] } },
        { box: 'warn', text: 'Parafudr kaçak akım rölesinin arkasına bağlanırsa her darbede RCD açabilir ya da bozulabilir. Tip 1 ve Tip 2 parafudrlar genellikle RCD’nin **önüne** (besleme tarafına) bağlanır; sistem tipine göre doğru düzen için projeyi ve üretici şemasını izle.' },
        { box: 'note', text: 'Parafudr, bina yıldırımdan korunma sisteminin (TS EN 62305) iç koruma kısmıdır. Dış yıldırımlık (paratoner) binayı doğrudan yıldırım çarpmasına karşı korur; parafudrlar ise içeri giren hatlardan gelen darbeleri sınırlar (bkz. **Topraklama ve eşpotansiyel** bölümü). Data, TV ve telefon hatları için de ayrı parafudrlar vardır.' },
        { h: 'Ark hatası algılama cihazı (AFDD)' },
        { p: 'Gevşek bir klemens, ezilmiş bir uzatma kablosu, çivi değmiş bir hat **seri ark** üretebilir. Bu arkın akımı yük akımını geçmez; bu yüzden MCB görmez. Faz-toprak arasında değilse RCD de görmez. Ama ark noktası binlerce dereceye çıkar ve yangın başlatır. **AFDD** (ark hatası algılama cihazı, TS EN 62606), akımın dalga şeklindeki ark izlerini elektronik olarak analiz eder ve tehlikeli arkta devreyi açar.' },
        { list: [
          'Genellikle MCB veya RCBO ile birleşik modüller halinde gelir.',
          'Yatak odaları, ahşap ve yanıcı malzemeli yapılar, tarihi binalar, yaşlı ve çocuk bakım yerleri, depolama alanları gibi yangın riskinin ya da sonuçlarının ağır olduğu yerlerde önerilir.',
          'Hangi yapılarda zorunlu olduğu ülkeden ülkeye değişir; Türkiye için yürürlükteki yönetmeliğin güncel sürümünü kontrol et.',
          'AFDD, iyi işçiliğin yerini tutmaz: doğru tork ve doğru uç hazırlama hâlâ en iyi korumadır.',
        ] },
      ],
    },
    {
      id: 'roleler',
      title: 'Gerilim, faz ve motor koruma röleleri',
      blocks: [
        { p: 'Sigorta ve RCD akımı izler. Bazı arızalar ise **gerilimle** ilgilidir: şebekede gerilimin aşırı yükselmesi ya da düşmesi, nötr iletkeninin kopması, üç fazlı sistemde bir fazın gitmesi ya da faz sırasının değişmesi. Bu durumları izleyen röleler, kontaktör ya da açtırma bobiniyle birlikte devreyi açar.' },
        { h: 'Aşırı ve düşük gerilim rölesi' },
        { p: 'Ayarlanan sınırların dışında (örneğin yaklaşık 250 V üstü ya da 190 V altı gibi, cihaz ve projeye göre ayarlanır) belirli bir gecikmeyle devreyi açar, gerilim normale dönünce bir süre bekleyip yeniden kapatır. Konutlarda en büyük faydası **nötr kopmasında** görülür: üç fazlı beslenen bir binada ortak nötr koparsa yıldız noktası kayar, az yüklü fazdaki dairelerde gerilim 300–400 V’a çıkabilir ve bütün cihazları yakar. Gerilim rölesi bu durumda devreyi saniyeler içinde açar.' },
        { box: 'warn', text: 'Nötr kopmasının nedeni çoğunlukla gevşek nötr bağlantısı ya da kolon hattında ısınıp yanmış nötr klemensidir. Kolon ve sayaç bölgesi dağıtım şirketinin ve yetkili kişinin sorumluluğundadır; belirti gördüğünde (bir dairede lambalar çok parlak, diğerinde sönük) hemen ana şalteri kapat ve yetkiliye haber ver.' },
        { h: 'Faz koruma rölesi' },
        { p: 'Üç fazlı motorlar, asansörler, hidrofor ve yangın pompası panoları, kompresörler için kullanılır. İzlediği arızalar:' },
        { list: [
          '**Faz kaybı:** bir faz giderse motor iki fazla çalışmaya çalışır, akımı artar, sargı yanar.',
          '**Faz sırası:** faz sırası değişirse motor ters döner; asansör, pompa ve kompresörde ciddi hasar ya da tehlike oluşturur.',
          '**Asimetri:** fazlar arası gerilim farkı belirli bir yüzdeyi aşarsa motor dengesiz ısınır.',
          '**Aşırı/düşük gerilim:** bazı modellerde ek olarak.',
        ] },
        { h: 'Motor koruma şalteri' },
        { p: 'Motor koruma şalteri (sahada "motor koruma şalteri" ya da "termik-manyetik şalter"), tek gövdede **ayarlı termik koruma** (motorun etiket akımına ayarlanır), **manyetik kısa devre koruması** (tipik olarak ayar akımının 12–14 katı civarında) ve genellikle **faz kaybı duyarlılığı** sunar. Ayrıca elle açma-kapama yapılabildiği için küçük motorlarda kontaktörsüz doğrudan yol verme için de kullanılır. Kontaktör-termik röle düzeni ve motor devreleri **Üç faz, motorlar ve kumanda** bölümünde ayrıntılı anlatılır.' },
        { table: { head: ['Koruma elemanı', 'Neye karşı korur', 'Neyi korumaz'], rows: [
          ['MCB (otomatik sigorta)', 'aşırı yük, kısa devre (kablo koruma)', 'insan, kaçak akım, aşırı gerilim, seri ark'],
          ['Eriyen sigorta (gG)', 'aşırı yük, kısa devre; yüksek kesme kapasitesi', 'insan, kaçak akım'],
          ['RCD 30 mA', 'insanı elektrik çarpmasına karşı, kaçak akım', 'aşırı yük, faz-nötr kısa devresi'],
          ['RCD 300 mA (S)', 'kaçak akım kaynaklı yangın, seçicilik', 'insan (yeterince duyarlı değil)'],
          ['RCBO', 'aşırı akım + kaçak akım (her devre için)', 'aşırı gerilim, seri ark'],
          ['SPD (parafudr)', 'aşırı gerilim darbeleri', 'uzun süreli aşırı gerilim, nötr kopması'],
          ['AFDD', 'seri ve paralel ark (yangın)', 'kaçak akım (ayrıca RCD gerekir)'],
          ['Gerilim rölesi', 'uzun süreli aşırı/düşük gerilim, nötr kopması etkisi', 'kısa darbeler (parafudr gerekir)'],
          ['Faz koruma rölesi', 'faz kaybı, faz sırası, asimetri', 'aşırı yük (termik gerekir)'],
          ['Motor koruma şalteri', 'motor aşırı yükü, kısa devre, faz kaybı', 'insan'],
        ] } },
        { box: 'tip', text: 'Müşteriye koruma elemanlarını anlatırken bu tabloyu kullan: "Bu otomat kabloyu korur, bu kaçak akım sizi korur, bu parafudr televizyonu ve kombiyi korur." İnsanlar neyin neyi koruduğunu anlayınca kaçak akım rölesini iptal ettirmeye kalkmazlar.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Aşırı yük yavaş gelişir, termik eleman korur; kısa devre anlıktır, manyetik eleman korur. Sigorta kabloyu korur, insanı değil.',
          'MCB: 1,13·In’de 1 saat açmaz, 1,45·In’de 1 saatten kısa sürede açar. Manyetik açma B: 3–5, C: 5–10, D: 10–20 × In.',
          'Yükün kalkış akımına izin veren en düşük eğriyi seç; uzun ve ince hatta yüksek eğri arızada anında açmayabilir.',
          'Kesme kapasitesi (4,5 / 6 / 10 kA) o noktadaki beklenen kısa devre akımından büyük olmalı.',
          'Kablo-sigorta: Ib ≤ In ≤ Iz; tipik 1,5 mm² → B10, 2,5 → B16, 4 → B25, 6 → B32 (döşeme ve gruplamaya göre kontrol et).',
          'TN’de otomatik açma: Zs ≤ 230 V / Ia (B16 için yaklaşık 2,9 Ω); soğukta ölçtüğün değer bunun 0,8 katını geçmesin.',
          'RCD: tali panoda 30 mA hayat koruması, ana dağıtımda 300 mA yangın koruması. Konutta en az A tipi; inverterli cihazlarda F, üç fazlı sürücü ve DC algılamasız şarjda ayrı hatta B.',
          `Bir 30 mA rölede sürekli kaçak ${fmt(LB, 0)} mA’yi geçmesin; geçiyorsa röle sayısını artır. RCD’nin In değeri üstteki sigortadan küçük olmasın.`,
          'Seçicilik: üstte S tipi ve en az 3 kat duyarlılık; gG sigortalar arasında yaklaşık 1,6 kat oran.',
          'Parafudr: Tip 1 giriş (yıldırımlık/havai hat), Tip 2 pano, Tip 3 cihaz yakını; L/N ve PE bağlantılarının toplam uzunluğu çok kısa (yaygın hedef ≤ 0,5 m).',
          'RCD test butonu ayda bir; RCD’yi asla iptal etme, sigortayı asla büyütme.',
        ] },
        { check: [
          { q: 'Klima devresinde B16 sigorta kompresör kalkışında atıyor. Ne yaparsın?', a: 'Kalkış akımı manyetik eşiği (B: 3–5·In) aşıyor olabilir. Üretici talimatına bakarak C16’ya geçilebilir; ama önce kablonun 16 A’e uygun olduğunu ve çevrim empedansının C16 için gereken sınırın (230/160 ≈ 1,44 Ω; soğuk ölçümde 0,8 katı, 1,15 Ω) altında olduğunu kontrol et.' },
          { q: 'Tek bir 30 mA rölenin arkasındaki evde arıza yok ama röle haftada bir atıyor. Pensle 14 mA ölçtün. Ne önerirsin?', a: 'Sürekli kaçak 9 mA sınırını aşmış; röle zaten yarı yolda. Devreleri en az iki röleye böl, inverterli cihazları F tipi rölede topla. Röleyi 100 ya da 300 mA ile değiştirmek çözüm değildir: prizler hayat korumasız kalır.' },
          { q: 'Bir MCB üzerinde "C20" ve kutu içinde "6000" yazıyor. Ne anlama gelir?', a: 'C eğrisi (manyetik açma 5–10 × In), anma akımı 20 A, kesme kapasitesi 6 kA.' },
          { q: '2,5 mm² kabloya 25 A sigorta takılırsa ne olur?', a: 'Kablonun Iz değeri (B2’de 23 A, gruplamada daha az) sigortanın altında kalır; kablo aşırı yükte uzun süre korunmadan ısınabilir. Uygun değildir; B16 takılır.' },
          { q: 'RCD neden faz-nötr kısa devresinde açmaz?', a: 'Kısa devre akımı fazdan gidip nötrden döner; fark akımı sıfırdır. RCD yalnız giden ve dönen akım arasındaki farkı (toprağa kaçan akımı) algılar. Faz-nötr kısa devresini sigorta korur.' },
          { q: 'İnverterli çamaşır makinesi için hangi tip RCD uygundur?', a: 'Tek fazlı frekans konvertörü içerdiği için F tipi (en azından A tipi); cihaz kılavuzunun belirttiği tipe uy.' },
          { q: 'Ana girişte 300 mA, arkada 30 mA RCD var. Seçicilik için ana girişteki röle nasıl olmalı?', a: 'S tipi (seçici, gecikmeli) olmalı; duyarlılık oranı en az 3 olduğu için 300/30 uygundur.' },
          { q: 'Parafudrun bağlantı kablosu neden kısa olmalı?', a: 'Darbe akımı çok hızlı değiştiğinden iletken endüktansı her metrede yaklaşık 1 kV ek gerilim oluşturur; uzun kablo parafudrun koruma seviyesini bozar.' },
          { q: 'Ze = 0,35 Ω olan bir noktada 30 m, 2,5 mm² hattın ucunda kısa devre akımı yaklaşık kaçtır? B16 açar mı?', a: `Zs ≈ 0,35 + ${fmt(x3.Rl, 2)} = ${fmt(x3.Zs, 2)} Ω; Ik ≈ ${fmt(x3.Ik, 0)} A. 80 A’in üstünde olduğundan B16 anında açar.` },
          { q: 'Nötr kopmasına karşı hangi koruma elemanı yardımcı olur?', a: 'Aşırı/düşük gerilim rölesi. Sigorta ve RCD nötr kopmasını algılamaz.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Priz linyesi 2,5 mm², sigorta B16. Müşteri "sık atıyor, 25 takalım" diyor. Doğru cevap?', o: ['25 A takarım, kablo 27 A taşır', 'C16 takarım, eğri büyüsün', 'Neden attığını bulurum, B16 kalır', '20 A eriyen sigorta takarım'], a: 2, why: 'Sigorta kabloya göre seçilir. 27 A yalnız tek başına duvara tutturulmuş kabloda geçerlidir; boruda 23 A, gruplamada daha azdır. Aşırı yük varsa hat bölünür.' },
    { q: 'B16 sigorta kısa devrede en geç hangi akımda anında açar?', o: ['80 A', '48 A', '160 A', '23 A'], a: 0, why: 'B eğrisi 3–5 kat arasında açar; garanti edilen üst sınır 5 · 16 = 80 A. 48 A alt sınırdır, 160 A C eğrisinin üst sınırıdır.' },
    { q: 'C20 sigortalı devrede Zs en çok kaç ohm olabilir (U₀ = 230 V, soğuk ölçüm payı hariç)?', o: [`${fmt(zsMax('B', 20), 2)} Ω`, `${fmt(zsMax('C', 20), 2)} Ω`, `${fmt(230 / 20, 1)} Ω`, `${fmt(zsMax('D', 20), 2)} Ω`], a: 1, why: `Ia = 10 · 20 = 200 A, Zs = 230 / 200 = ${fmt(zsMax('C', 20), 2)} Ω. Ölçerken 0,8 katını (${fmt(0.8 * zsMax('C', 20), 2)} Ω) hedefle.` },
    { q: 'İnverterli klima ve inverterli çamaşır makinesi aynı 30 mA rölenin arkasında. En uygun tip hangisi?', o: ['AC', 'S', 'B', 'F'], a: 3, why: 'Tek fazlı inverterin kaçağı karışık frekanslıdır: F tipi bunun içindir, en azından A gerekir. S bir dalga tipi değil gecikme işaretidir; B üç fazlı sürücü ve düz DC içindir.' },
    { q: 'AC tipi röle, LED sürücüsünün darbeli DC kaçağında ne yapar?', o: ['Daha hızlı açar', '30 mA yerine 15 mA’de açar', 'Hiç açmayabilir', 'Yanar'], a: 2, why: 'AC tipi yalnız sinüs kaçağı algılamak için denenir. Darbeli DC için en az A tipi gerekir; dışarıdan bakınca iki röle birbirine çok benzer.' },
    { q: `Bir 30 mA rölenin arkasındaki sağlam cihazların toplam kaçağı en çok kaç mA olsun?`, o: ['30 mA', '15 mA', '3 mA', `${fmt(LB, 0)} mA`], a: 3, why: `0,3 · 30 = ${fmt(LB, 0)} mA. Röle 15 mA’den itibaren açabilir; sürekli kaçak bu sınıra yaklaşırsa her dalgalanmada atar.` },
    { q: 'Ana sigorta 40 A. Arkasına "In 25 A, IΔn 30 mA" röle takılmış. Sorun nedir?', o: ['Röle 25 A üstünde kendini korumadan ısınır', 'Röle 25 A’de açar, ev sık karanlıkta kalır', 'Sorun yok, duyarlılık doğru', 'Röle 40 A’lik kısa devrede açar'], a: 0, why: 'RCD aşırı akımı görmez ve kendini korumaz. In değeri, onu besleyen sigortadan küçük olmamalıdır: burada 40 A ya da üstü.' },
    { q: 'Ana girişte 30 mA genel tip, dairelerde yine 30 mA genel tip röle var. Bir dairede kaçak olunca ne olur?', o: ['Yalnız dairedeki açar', 'Hangisinin açacağı belli olmaz', 'Yalnız ana girişteki açar', 'İkisi de açmaz'], a: 1, why: 'Aynı duyarlılıkta ve gecikmesiz iki röle arasında seçicilik yoktur. Üstte 300 mA S tipi olmalı: hem gecikir hem yangına karşı korur.' },
    { q: 'Faz ile nötr arasında tam kısa devre oldu. RCD neden açmaz?', o: ['Akım 30 mA’den küçüktür', 'Test butonuna basılmamıştır', 'Giden akım ile dönen akım eşittir', 'Topraklama yoktur'], a: 2, why: 'Fark akımı sıfırdır. Yüzlerce amper aksa da röle yalnız farkı ölçer; bu arızayı sigorta keser.' },
    { q: 'Üç fazlı hız kontrol cihazı için B tipi röle takılacak. Yeri neresi?', o: ['Dairenin A tipi rölesinin arkası', 'Ana sigortadan ayrı bir kol', 'Sürücünün çıkışı, motor tarafı', 'Diğer rölelerle seri, en sonda'], a: 1, why: 'Düz DC kaçağı üstteki A tipini köreltir. Bu yüzden B kolu A’nın altından değil yanından çıkar. Sürücü çıkışında RCD çalışmaz.' },
    { q: 'Üzerinde kutu içinde "6000" yazan sigortayı, kısa devre akımı 8,5 kA olan panoya takarsan ne olabilir?', o: ['Sigorta kısa devrede parçalanabilir', 'Sigorta biraz geç açar ama güvenle keser', 'Anma akımı düşer', 'Hiçbir şey, 6000 watt demektir'], a: 0, why: '6000 A kesme kapasitesidir. Üstündeki kısa devrede ark söndürülemez, kontak kaynar ya da gövde patlar. 10 kA’lik sigorta gerekir.' },
    { q: 'Klima B16’yı kalkışta attırıyor. C16’ya geçmeden önce ne kontrol edilir?', o: ['Klimanın soğutma gücü', 'Rölenin test butonu', 'Prizin markası', 'Hat sonunda Zs, C16 sınırına uyuyor mu'], a: 3, why: `C16 anında açmak için 160 A ister; Zs en çok ${fmt(zsMax('C', 16), 2)} Ω (ölçümde ${fmt(0.8 * zsMax('C', 16), 2)} Ω). Uzun ve ince hatta bu sağlanmayabilir.` },
    { q: 'Parafudrun bağlantı kabloları neden kısa olmalı?', o: ['Kablo ucuza gelsin diye', 'Her metre darbeye yaklaşık 1 kV ekler', 'Uzun kablo sigortayı attırır', 'Uzun kabloda kaçak akım artar'], a: 1, why: 'Darbe çok hızlı değişir, kablonun endüktansı gerilim üretir. 1 m’lik dolambaç, koruma seviyesi iyi olan parafudru işe yaramaz hale getirir.' },
    { q: 'Üç fazlı binada nötr koptu, bir dairede gerilim 320 V. Bu cihazları hangisi kurtarır?', o: ['Aşırı gerilim rölesi', 'Parafudr', '30 mA kaçak akım rölesi', 'C eğrili sigorta'], a: 0, why: 'Bu mikrosaniyelik darbe değil, sürekli yüksek gerilimdir: parafudr bu işe göre yapılmamıştır, hatta kendisi yanabilir. Kaçak da aşırı akım da yoktur.' },
    { q: 'Bir röle sık attığı için usta onu 300 mA ile değiştirdi, artık atmıyor. Durum?', o: ['Doğru, 300 mA de insanı korur', 'Doğru, yeter ki S tipi olsun', 'Prizlerde hayat koruması kalmadı', 'Yalnız banyo için sakıncalı'], a: 2, why: '300 mA yangına karşıdır; insandan geçen 100 mA’lik ölümcül akımı görmez. Yapılacak iş kaçağı bulmak ya da devreleri bölmektir.' },
    { q: 'Evdeki toplam sürekli kaçak 22 mA hesaplandı. En az kaç adet 30 mA röle gerekir?', o: ['1', '2', '4', `${Math.ceil(22 / LB)}`], a: 3, why: `22 / ${fmt(LB, 0)} = ${fmt(22 / LB, 2)}, yukarı yuvarla: ${Math.ceil(22 / LB)}. Dört de olur ama en azı sorulmuş. 22 mA tek rölede 15 mA’lik alt açma eşiğini aşar.` },
  ],
};
