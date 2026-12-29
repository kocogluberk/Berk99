// Elektrikçinin El Kitabı — Cihaz bağlantıları
import { svg as ciz, wire, dot, text, small, arrow, box, term, swContact, push, coil } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const sum = (a) => a.reduce((s, x) => s + x, 0);

// ---------------------------------------------------------------- hesaplanan değerler
const U = 230;
const UL = 400;
const SQ3 = Math.sqrt(3);
const K = 56; // bakır iletkenlik, m/(Ω·mm²)
const LIMP = 1.5; // yönetmelik: aydınlatma ve priz devresi (%)
const LIMM = 3; // yönetmelik: motor devresi (%)
const akim = (P, faz) => (faz === 3 ? P / (SQ3 * UL) : P / U); // cos φ ≈ 1
const dus = (P, faz, L, A) => (faz === 3 ? (100 * L * P) / (K * A * UL * UL) : (200 * L * P) / (K * A * U * U)); // %
const SIG = [10, 16, 20, 25, 32, 40, 50, 63];
const KES = [2.5, 4, 6, 10, 16];
// Akım taşıma kapasitesi: bakır, PVC, 30 °C, tek devre (IEC 60364-5-52 tablolarındaki yaygın değerler)
const IZ = {
  A1: { 1: [19.5, 26, 34, 46, 61], 3: [18, 24, 31, 42, 56] },
  B1: { 1: [24, 32, 41, 57, 76], 3: [21, 28, 36, 50, 68] },
  B2: { 1: [23, 30, 38, 52, 69], 3: [20, 27, 34, 46, 62] },
  C: { 1: [27, 36, 46, 63, 85], 3: [24, 32, 41, 57, 76] },
};
const PAY = 0.9; // uzun süreli yükte kabloyu sınırına kadar yükleme
/** Güç, faz, uzunluk → akım, sigorta, kesit, düşüm */
function linye(P, faz, L, { yon = 'B1', lim = LIMP, enaz = 10 } = {}) {
  const I = akim(P, faz);
  const In = SIG.find((x) => x >= I - 0.01 && x >= enaz);
  if (!In) return { I };
  const k = KES.findIndex((A, i) => IZ[yon][faz][i] >= In && I <= PAY * IZ[yon][faz][i] && dus(P, faz, L, A) <= lim);
  if (k < 0) return { I, In };
  return { I, In, A: KES[k], Iz: IZ[yon][faz][k], d: dus(P, faz, L, KES[k]) };
}
const mm = (A) => (Number.isInteger(A) ? String(A) : fmt(A, 1));

// Hızlı tablo: [cihaz, güç, faz, eğri, RCD / not]; kombi dışında linye en az 16 A
const HT = [
  ['Ocak, tek fazlı bağlantı', 7200, 1, 'B', 'A tipi 30 mA; klemensli çıkış kutusu'],
  ['Fırın', 3500, 1, 'B', '30 mA; fiş ya da klemens dolap yanında'],
  ['Ani su ısıtıcı, tek faz', 7500, 1, 'B', '30 mA; sabit bağlantı, iki kutuplu şalter'],
  ['Ani su ısıtıcı, üç faz', 21000, 3, 'B', '30 mA; sabit bağlantı, üç kutuplu şalter'],
  ['Termosifon', 2000, 1, 'B', '30 mA; iki kutuplu şalter'],
  ['Kombi', 150, 1, 'B', 'A tipi 30 mA; mümkünse ayrı röle'],
  ['Klima, 12.000 BTU/h', 1200, 1, 'C', 'Tip için kılavuza bak (A ya da F)'],
  ['Klima, 24.000 BTU/h', 2500, 1, 'C', 'Tip için kılavuza bak (A ya da F)'],
  ['Çamaşır makinesi', 2200, 1, 'B', 'A tipi 30 mA'],
  ['Bulaşık makinesi', 2100, 1, 'B', 'A tipi 30 mA'],
  ['Kurutma, ısı pompalı', 900, 1, 'B', 'A tipi 30 mA'],
  ['Davlumbaz', 250, 1, 'B', 'Ayrı linye istemez; mutfak prizinden'],
  ['Araç şarj ünitesi, üç faz', 11000, 3, 'C', 'Her noktaya kendi 30 mA rölesi'],
];
const HL = 15;

// Ocak
const OC = { P: 7200, L: 12 };
OC.I1 = OC.P / U;
OC.I2 = OC.P / 2 / U;
OC.I3 = OC.P / 3 / U;
OC.r = linye(OC.P, 1, OC.L);

// Ani su ısıtıcı
const CW = 4186 / 60; // 1 L/dk suyu 1 K ısıtan güç (W)
const AS = { P: 7500, q: 4, L: 10, Tg: 12 };
AS.dT = AS.P / (CW * AS.q);
AS.r = linye(AS.P, 1, AS.L);
AS.qdus = AS.P / (CW * (40 - AS.Tg));
AS.P8 = CW * 8 * (40 - AS.Tg);
const TS = { V: 80, P: 2000, T1: 15, T2: 60 };
TS.E = (TS.V * 4186 * (TS.T2 - TS.T1)) / 3600;
TS.t = TS.E / TS.P;

// Beyaz eşya kaçak akım toplamı (cihaz standardındaki üst sınırlar)
const KC = [['çamaşır makinesi', 3.5], ['kurutma makinesi', 3.5], ['bulaşık makinesi', 3.5], ['3 kW fırın', 0.75 * 3]];
const KCt = sum(KC.map(([, x]) => x));
const KCs = 30 * 0.3;

// Dalgıç pompa
const DP = { P2: 1100, eta: 0.6, cos: 0.9, L: 80, kal: 4 };
DP.P1 = DP.P2 / DP.eta;
DP.I = DP.P1 / (U * DP.cos);
DP.d = (A) => (200 * DP.L * DP.I * DP.cos) / (K * A * U);
DP.cosk = 0.6;
DP.dk = (A) => (200 * DP.L * DP.kal * DP.I * DP.cosk) / (K * A * U);

// Bahçe kapısı 24 V motoru
const BK = { P: 120, U: 24, L: 14 };
BK.I = BK.P / BK.U;
BK.d = (A) => (2 * BK.L * BK.I) / (K * A);

// Kapı otomatı
const KO = { U: 12, I: 1, L: 35 };
KO.d = (A) => (2 * KO.L * KO.I) / (K * A);

// Araç şarjı
const EV = { P: 11000, L: 40, dis: 40, ic: 30 };
EV.I = akim(EV.P, 3);
EV.r = linye(EV.P, 3, EV.L);
EV.d25 = dus(EV.P, 3, EV.L, 2.5);
EV.nd = Math.floor(EV.dis * 0.2);
EV.ni = Math.floor(EV.ic * 0.1);

// Yerden ısıtma
const YI = { m2: 4, w: 150 };
YI.P = YI.m2 * YI.w;
YI.I = YI.P / U;
YI.R = (U * U) / YI.P;
YI.lo = YI.R * 0.95;
YI.hi = YI.R * 1.1;

// Regülatör
const RG = { S: 10000, Umin: 170 };
RG.In = RG.S / U;
RG.Ig = RG.S / RG.Umin;

// ---------------------------------------------------------------- şekil yardımcıları
/** Bağlantı noktaları tellerin üstünde kalsın */
const svg = (inner, w, h) => {
  const n = [];
  const alt = inner.replace(/<circle class="sk-d"[^>]*\/>/g, (m) => (n.push(m), ''));
  return ciz(alt + n.join(''), w, h);
};
const panel = (x, y, w, h, t) => `<rect class="sk-s hb-dash" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>${t ? text(x + w / 2, y - 6, t) : ''}`;
const blok = (x, y, w, h, a, b = '', cls = '') =>
  `${cls ? `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>` : ''}<rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>${text(x + w / 2, y + h / 2 + (b ? -2 : 4), a)}${b ? small(x + w / 2, y + h / 2 + 11, b) : ''}`;
/** Yatay kontak: sol uç (x,y), sağ uç (x+24,y) */
const hk = (x, y, kapali = false) => `${dot(x, y)}${dot(x + 24, y)}<path class="sk-s" d="M${x} ${y} L${x + 23} ${kapali ? y - 2 : y - 10}"/>`;
const cross = (x, y, r = 7) => `<path class="fig-ref" style="stroke-dasharray:none;stroke-width:2.4;fill:none" d="M${x - r} ${y - r} L${x + r} ${y + r} M${x - r} ${y + r} L${x + r} ${y - r}"/>`;
const tick = (x, y) => `<path class="sk-s" style="stroke-width:2.4" d="M${x - 7} ${y} L${x - 2} ${y + 6} L${x + 8} ${y - 7}"/>`;

// 1) Cihaz etiketi
const etk = [
  ['220–240 V~  50 Hz', 'tek faz: L, N, PE'],
  ['2200 W   10 A', 'akım: sigorta ve kesit buradan'],
  ['IPX4', 'su: banyoda bölge kuralına bak'],
  ['sınıf I  ⏚', 'gövde PE ister'],
  ['sigorta: 16 A', 'üreticinin istediği koruma'],
];
const figEtiket = svg(
  `<rect class="hb-fill" x="20" y="24" width="190" height="176" rx="6"/><rect class="sk-s" x="20" y="24" width="190" height="176" rx="6"/>${text(115, 44, 'CİHAZ ETİKETİ')}
  ${etk.map(([a, b], i) => `${text(34, 74 + i * 27, a, 'start')}${arrow(216, 70 + i * 27, 246, 70 + i * 27)}${small(254, 73 + i * 27, b, 'start')}`).join('')}`,
  450,
  214,
);

// 2) Ocak klemensi köprüleri
const kop = (x0, baslik, faz, alt) => {
  const X = (i) => x0 + 18 + i * 22;
  const bar = (i, j) => `<rect class="hb-zone" x="${X(i) - 5}" y="52" width="${(j - i) * 22 + 10}" height="9" rx="2"/><rect class="sk-s" x="${X(i) - 5}" y="52" width="${(j - i) * 22 + 10}" height="9" rx="2"/>`;
  const kablo = { 1: [['L1', 0], ['N', 3], ['PE', 5]], 2: [['L1', 0], ['L2', 2], ['N', 3], ['PE', 5]], 3: [['L1', 0], ['L2', 1], ['L3', 2], ['N', 3], ['PE', 5]] }[faz];
  return `${panel(x0, 28, 146, 78, baslik)}
  ${[0, 1, 2, 3, 4, 5].map((i) => `${term(X(i), 74)}${small(X(i), 94, i < 5 ? String(i + 1) : '⏚')}`).join('')}
  ${faz === 1 ? bar(0, 2) : faz === 2 ? bar(0, 1) : ''}${bar(3, 4)}
  ${kablo.map(([k, i]) => `${wire(k, [[X(i), 106], [X(i), 150]])}${small(X(i), 162, k === 'L1' && faz === 1 ? 'L' : k)}`).join('')}
  ${small(x0 + 73, 180, alt)}`;
};
const figOcak = svg(
  `${kop(8, '1 faz + N', 1, `L’de ${fmt(OC.I1, 1)} A`)}${kop(166, '2 faz + N', 2, `her fazda ${fmt(OC.I2, 1)} A`)}${kop(324, '3 faz + N', 3, `dengelide ${fmt(OC.I3, 1)} A`)}`,
  478,
  190,
);

// 3) Su ısıtıcı devresi
const figSu = svg(
  `${blok(14, 48, 64, 92, 'B16', '30 mA')}${wire('L1', [[78, 66], [116, 66]])}${wire('N', [[78, 122], [116, 122]])}
  ${hk(116, 66)}${hk(116, 122)}<path class="sk-s hb-dash" d="M128 61 V117"/>${small(128, 44, 'iki kutuplu şalter')}
  ${wire('L1', [[140, 66], [226, 66]])}${wire('N', [[140, 122], [372, 122]])}
  ${panel(200, 30, 218, 126, 'su ısıtıcı')}
  ${hk(226, 66, true)}${small(238, 44, 'emniyet')}${small(238, 56, 'termiği')}
  ${wire('L1', [[250, 66], [290, 66]])}${hk(290, 66)}${small(306, 50, 'termostat')}
  ${wire('L1', [[314, 66], [372, 66]])}<rect class="hb-zone" x="364" y="74" width="16" height="40"/><rect class="sk-s" x="364" y="74" width="16" height="40"/><path class="sk-s" d="M372 66 V74 M372 114 V122"/>
  ${small(386, 98, 'R', 'start')}
  ${wire('PE', [[46, 140], [46, 172], [340, 172], [340, 156]])}${term(340, 156)}${small(350, 170, 'gövde ve kazan', 'start')}`,
  440,
  186,
);

// 4) Kombi ve oda termostatı
const figKombi = svg(
  `${panel(180, 26, 216, 104, 'kombi klemensi')}
  ${['L', 'N', '⏚'].map((s, i) => `${term(204 + i * 24, 78)}${small(204 + i * 24, 66, s)}`).join('')}
  ${['TA', 'TA'].map((s, i) => `${term(318 + i * 28, 78)}${small(318 + i * 28, 66, s)}`).join('')}
  ${small(228, 50, '230 V')}${small(332, 50, 'gerilimsiz giriş')}
  ${blok(24, 60, 74, 60, 'B10', 'ayrı linye')}
  ${wire('L1', [[98, 72], [140, 72], [140, 176], [204, 176], [204, 82]])}${wire('N', [[98, 90], [128, 90], [128, 188], [228, 188], [228, 82]])}${wire('PE', [[98, 108], [116, 108], [116, 200], [252, 200], [252, 82]])}
  ${wire('ctl', [[318, 82], [318, 176]])}${wire('ctl', [[346, 82], [346, 176]])}
  ${panel(280, 176, 104, 54, '')}<path class="sk-s" d="M318 176 V194 M346 176 V194"/>${dot(318, 194)}${dot(346, 194)}<path class="sk-s" d="M318 194 L343 184"/>${small(332, 216, 'oda termostatı')}
  ${small(392, 150, 'fabrika köprüsü', 'start')}${small(392, 162, 'önce sökülür', 'start')}`,
  480,
  240,
);

// 5) Split klima
const ku = ['1 (L)', '2 (N)', '3 (S)', '⏚'];
const kw = ['L1', 'N', 'ctl', 'PE'];
const figKlima = svg(
  `${panel(148, 28, 120, 130, 'iç ünite')}${panel(362, 28, 104, 130, 'dış ünite')}
  <rect class="hb-fill" x="304" y="20" width="14" height="160"/><rect class="sk-s" x="304" y="20" width="14" height="160"/>${small(311, 192, 'dış duvar')}
  ${ku.map((s, i) => `${wire(kw[i], [[256, 62 + i * 26], [374, 62 + i * 26]])}${term(256, 62 + i * 26)}${term(374, 62 + i * 26)}${small(246, 65 + i * 26, s, 'end')}${small(384, 65 + i * 26, s, 'start')}`).join('')}
  ${blok(10, 56, 58, 60, 'C16', 'RCD')}
  ${wire('L1', [[68, 66], [160, 66]])}${wire('N', [[68, 86], [160, 86]])}${wire('PE', [[68, 106], [160, 106]])}
  ${term(160, 66)}${term(160, 86)}${term(160, 106)}${small(170, 69, 'L', 'start')}${small(170, 89, 'N', 'start')}${small(170, 109, '⏚', 'start')}
  ${small(108, 58, 'besleme')}${small(292, 176, 'numara numaraya', 'end')}`,
  478,
  200,
);

// 6) Zaman gecikmeli aspiratör
const figFan = svg(
  `${small(24, 45, 'L', 'end')}${small(24, 175, 'N', 'end')}
  ${wire('L1', [[30, 42], [330, 42], [330, 76]])}${wire('N', [[30, 172], [330, 172], [330, 140]])}
  ${dot(110, 42)}${wire('L1', [[110, 42], [110, 52]])}${swContact(110, 52, 'S')}
  ${wire('L1', [[110, 92], [110, 108], [290, 108]])}${dot(190, 108)}
  ${wire('L1', [[190, 108], [190, 121]])}<circle class="sk-s" cx="190" cy="132" r="11"/><path class="sk-s" d="M182.200 124.200 L197.800 139.800 M182.200 139.800 L197.800 124.200"/>${wire('N', [[190, 143], [190, 172]])}${dot(190, 172)}
  ${small(206, 136, 'lamba', 'start')}
  <rect class="sk-s" x="290" y="76" width="96" height="64" rx="4"/>${small(330, 90, 'L')}${small(300, 111, 'LT', 'start')}${small(330, 135, 'N')}${small(352, 111, 'fan', 'start')}
  ${small(240, 36, 'sürekli faz')}${small(240, 102, 'anahtarlı faz')}`,
  410,
  190,
);

// 7) Dalgıç pompa
const figDalgic = svg(
  `<path class="sk-s" d="M150 104 H284 M348 104 H460"/>${small(440, 98, 'zemin')}
  <rect class="hb-fill" x="286" y="146" width="60" height="126"/><path class="sk-s" d="M284 104 V274 H348 V104 M286 146 H346"/>
  <rect class="hb-zone" x="314" y="222" width="28" height="42" rx="4"/><rect class="sk-s" x="314" y="222" width="28" height="42" rx="4"/>${small(328, 247, 'M')}
  <path class="sk-s" style="stroke-width:3" d="M334 222 V54 H400"/>${small(406, 57, 'su', 'start')}
  ${wire('L1', [[128, 66], [322, 66], [322, 222]])}${wire('ctl', [[128, 78], [308, 78], [308, 206]])}${wire('ctl', [[128, 90], [296, 90], [296, 174]])}
  ${dot(308, 208)}${dot(296, 176)}
  ${small(276, 179, 'üst elektrot: izin ver', 'end')}${small(276, 211, 'alt elektrot: durdur', 'end')}${small(358, 246, 'pompa', 'start')}
  <rect class="sk-s" x="20" y="30" width="108" height="110" rx="4"/>${text(74, 46, 'pompa panosu')}
  ${small(74, 66, 'C sigorta')}${small(74, 80, '30 mA RCD')}${small(74, 94, 'termik')}${small(74, 108, 'seviye rölesi')}${small(74, 122, 'kondansatör')}
  ${small(200, 59, 'pompa kablosu')}${small(200, 101, 'elektrotlar')}`,
  470,
  284,
);

// 8) İki panjur motoru: yanlış ve doğru
const mot = (x, y, s) => `<circle class="sk-s" cx="${x}" cy="${y}" r="16"/>${text(x, y + 4, s)}`;
const figIkiPanjur = svg(
  `${text(110, 18, 'yanlış')}${cross(148, 14, 6)}${text(345, 18, 'doğru')}${tick(384, 14)}
  ${blok(60, 30, 100, 34, 'anahtar', 'yukarı / aşağı')}
  ${wire('L1', [[96, 64], [96, 104], [58, 104], [58, 124]])}${wire('L2', [[124, 64], [124, 90], [70, 90], [70, 126]])}
  ${wire('L1', [[96, 104], [150, 104], [150, 126]])}${wire('L2', [[124, 90], [162, 90], [162, 124]])}${dot(96, 104)}${dot(124, 90)}
  ${mot(64, 140, 'M1')}${mot(156, 140, 'M2')}
  ${small(110, 178, 'motor, boştaki ucundan')}${small(110, 190, 'diğerine gerilim basar')}
  ${blok(295, 30, 100, 34, 'anahtar', 'yukarı / aşağı')}
  ${wire('L1', [[331, 64], [331, 78]])}${wire('L2', [[359, 64], [359, 78]])}
  ${blok(262, 78, 166, 26, 'ayırma rölesi', '', 'hb-zone')}
  ${wire('L1', [[288, 104], [288, 126]])}${wire('L2', [[300, 104], [300, 126]])}${wire('L1', [[390, 104], [390, 126]])}${wire('L2', [[402, 104], [402, 126]])}
  ${mot(294, 140, 'M1')}${mot(396, 140, 'M2')}
  ${small(345, 178, 'her motorun iki yön ucu')}${small(345, 190, 'kendi kontağından beslenir')}`,
  460,
  200,
);

// 9) Bahçe kapısı kumanda kartı
const kk = [
  ['L', 30], ['N', 50], ['⏚', 70],
  ['M+', 110], ['M−', 130],
  ['24+', 170], ['24−', 190], ['FOTO', 220],
  ['STOP', 260], ['COM', 290], ['START', 324],
  ['LMB', 372], ['LMB', 398],
];
const figKapi = svg(
  `<rect class="hb-fill" x="14" y="20" width="412" height="62" rx="5"/><rect class="sk-s" x="14" y="20" width="412" height="62" rx="5"/>${text(220, 38, 'kumanda kartı')}
  ${kk.map(([s, x]) => `${term(x, 74)}${small(x, 60, s)}`).join('')}
  ${wire('L1', [[30, 78], [30, 122]])}${wire('N', [[50, 78], [50, 122]])}${wire('PE', [[70, 78], [70, 122]])}${blok(20, 122, 60, 34, 'B10', '30 mA')}
  ${wire('dc+', [[110, 78], [110, 124]])}${wire('dc-', [[130, 78], [130, 124]])}${mot(120, 140, 'M')}${small(120, 172, '24 V motor')}
  ${wire('dc+', [[170, 78], [170, 122]])}${wire('dc-', [[190, 78], [190, 122]])}${wire('ctl', [[220, 78], [220, 122]])}${blok(158, 122, 74, 34, 'fotosel', 'NC çıkış')}
  ${wire('ctl', [[260, 78], [260, 122]])}${wire('ctl', [[290, 78], [290, 122]])}${wire('ctl', [[324, 78], [324, 122]])}
  ${blok(244, 122, 36, 34, 'stop', 'NC')}${blok(304, 122, 44, 34, 'start', 'NO')}<path class="sk-s" d="M280 140 H304"/>${wire('ctl', [[290, 122], [290, 140]])}${dot(290, 140)}
  ${wire('ctl', [[372, 78], [372, 122]])}${wire('ctl', [[398, 78], [398, 122]])}${blok(360, 122, 50, 34, 'flaşör')}
  ${small(220, 192, 'güvenlik girişleri NC: kablo koparsa kapı durur')}`,
  440,
  202,
);

// 10) Araç şarjı: RCD seçimi
const evs = (y, t, sub, icerik, alt) =>
  `${blok(12, y, 66, 44, 'C16', '3 faz')}${blok(118, y, 108, 44, t, sub, 'hb-zone')}${blok(268, y, 140, 44, 'şarj ünitesi', icerik)}
  ${wire('any', [[78, y + 22], [118, y + 22]])}${wire('any', [[226, y + 22], [268, y + 22]])}${wire('any', [[408, y + 22], [440, y + 22]])}${small(446, y + 25, 'araç', 'start')}${small(240, y + 60, alt)}`;
const figEv = svg(
  `${evs(24, 'RCD A tipi', '4P, 30 mA', 'içinde 6 mA DC algılama', 'kılavuzda “RDC-DD” ya da “6 mA DC” yazıyorsa')}${evs(112, 'RCD B tipi', '4P, 30 mA', 'DC algılama yok', 'yazmıyorsa ya da emin değilsen')}`,
  476,
  184,
);

// 11) Kapı otomatı
const figOtomat = svg(
  `${blok(14, 40, 98, 130, 'zil trafosu', '230 / 12 V')}
  ${wire('ctl', [[112, 50], [330, 50]])}${push(190, 50, '')}${push(260, 50, '')}${dot(190, 50)}${dot(260, 50)}
  ${wire('ctl', [[190, 90], [190, 100], [380, 100]])}${wire('ctl', [[260, 90], [260, 100]])}${dot(260, 100)}
  ${coil(380, 100, '')}${wire('ctl', [[380, 140], [380, 160], [112, 160]])}
  ${small(140, 44, '12 V~')}${small(190, 118, 'daire 1')}${small(260, 118, 'daire 2')}${small(336, 53, 'diğer daireler', 'start')}
  ${small(400, 117, 'kilit', 'start')}${small(400, 129, 'karşılığı', 'start')}`,
  466,
  182,
);

// 12) Yerden ısıtma kesiti
const kat = [['seramik', 12], ['yapıştırıcı + ısıtma matı', 22], ['şap', 40], ['ısı yalıtımı', 24], ['döşeme betonu', 26]];
let ky = 40;
const figYerden = svg(
  `${kat
    .map(([ad, h], i) => {
      const y = ky;
      ky += h;
      return `<rect class="${i === 1 ? 'hb-zone' : 'hb-fill'}" x="20" y="${y}" width="250" height="${h}"/><rect class="sk-s" style="stroke-width:1.2" x="20" y="${y}" width="250" height="${h}"/>${small(30, y + h / 2 + 3, ad, 'start')}`;
    })
    .join('')}
  ${[178, 196, 214, 232, 250].map((x) => `<circle class="sk-d" cx="${x}" cy="63" r="3.4"/>`).join('')}
  <path class="sk-s" style="stroke-width:3" d="M205 76 H306 V92 H336"/>${small(304, 108, 'sensör')}${small(304, 120, 'borusu')}
  <rect class="sk-s" x="336" y="24" width="112" height="124" rx="4"/>${text(392, 42, 'termostat')}
  ${wire('L1', [[250, 63], [336, 63]])}
  ${small(346, 66, 'L’ N’: mat', 'start')}${small(346, 95, 'sensör', 'start')}${small(346, 117, 'L N: besleme', 'start')}${small(346, 137, 'PE klemensi', 'start')}
  ${small(145, 182, 'matın metal örgüsü PE’ye bağlanır')}`,
  462,
  192,
);

// 13) Regülatör ve bypass
const figReg = svg(
  `${blok(14, 84, 62, 44, 'şebeke', 'L')}${wire('L1', [[76, 106], [110, 106]])}${dot(110, 106)}
  ${wire('L1', [[110, 106], [110, 60], [146, 60]])}${blok(146, 38, 92, 44, 'regülatör', '', 'hb-zone')}${wire('L1', [[238, 60], [290, 60]])}
  ${wire('L1', [[110, 106], [110, 152], [290, 152]])}${small(118, 146, 'bypass hattı', 'start')}
  ${panel(282, 36, 66, 140, '1-0-2 şalter')}${dot(300, 60)}${dot(300, 106)}${dot(300, 152)}<path class="sk-s" d="M290 60 H300 M290 152 H300"/>${dot(332, 106)}<path class="sk-s" d="M332 106 L303 64"/>
  ${small(310, 54, '1', 'start')}${small(290, 109, '0', 'end')}${small(310, 166, '2', 'start')}
  ${wire('L1', [[332, 106], [380, 106]])}${blok(380, 84, 76, 44, 'daire', 'pano')}
  ${wire('N', [[45, 128], [45, 192], [418, 192], [418, 128]])}${small(230, 206, 'nötr kesintisiz geçer; regülatör nötrden de beslenir')}
  ${dot(192, 192)}${wire('N', [[192, 192], [192, 82]])}`,
  470,
  214,
);

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'etiketten-linyeye',
      title: 'Etiketten linyeye: her cihaz için aynı yol',
      blocks: [
        { p: 'Bir cihaz geldiğinde “buna kaç amper sigorta takılır?” diye sorulur. Cevap ezberde değil, **cihazın etiketinde ve kılavuzundadır.** Bu bölüm evde ve küçük işletmede bağladığın cihazları tek tek ele alır: nasıl beslenir, linyesi ne ister, uçları nereye gider, devreye alırken ne ölçersin, en çok neresi arızalanır. Boru-buat işçiliği **Konut iç tesisatı**, hesapların kökü **Kablolar ve kesit seçimi** bölümündedir.' },
        { fig: figEtiket, caption: 'Etikette aradığın beş bilgi: gerilim ve faz, güç ya da akım, su koruması, koruma sınıfı, üreticinin istediği sigorta. Etiket okunmuyorsa kılavuzdan ya da pensle ölçerek öğren; tahminle linye çekme.' },
        { h: 'Beş adım' },
        { steps: [
          '**Akım:** tek fazda I = P / 230, üç fazda I = P / (1,73 × 400). Motorlu cihazda etiketteki amperi doğrudan kullan.',
          '**Sigorta:** akımın hemen üstündeki standart değer. Üretici başka bir değer istiyorsa onunki geçer.',
          '**Kesit:** kablo sigortayı taşımalı (Ib ≤ In ≤ Iz) ve gerilim düşümü sınırda kalmalı. Elektrik İç Tesisleri Yönetmeliği yapı bağlantı kutusundan cihaza kadar aydınlatma ve priz devrelerinde %1,5, motor devrelerinde %3 ister; TS HD 60364-5-52’nin bilgi eki aydınlatma dışında %5’e kadar izin verir. Türkiye’de projeyi bağlayan yönetmeliktir.',
          '**Kaçak akım:** 30 mA. Elektronik kumandalı cihazda en az A tipi; kılavuz F ya da B istiyorsa o.',
          '**Ayırma:** fiş, iki kutuplu şalter ya da ulaşılabilir sigorta. Servis yapan kişi cihazı **bütün kutuplardan** ayırabilmelidir.',
        ] },
        { p: 'Panodan yeni linye çekmek ve panoya sigorta eklemek belgeli elektrikçinin işidir. Bu bölümde “enerjiliyken ölç” denen her yer de ona aittir: CAT III ölçü aleti, sağlam uçlar, tek elle ölçüm. Bağlantı ise her zaman enerji kesilip doğrulandıktan sonra yapılır.' },
        { h: 'Hızlı tablo' },
        { table: { head: ['Cihaz', 'Güç', 'Akım', 'Sigorta', 'Kesit (Cu)', 'RCD ve not'], rows: HT.map(([ad, P, faz, eg, not]) => {
          const r = linye(P, faz, HL, { enaz: P < 200 ? 10 : 16 });
          return [ad, `${fmt(P / 1000, P % 100 ? 2 : 1)} kW`, `${fmt(r.I, 1)} A`, `${faz === 3 ? '3 × ' : ''}${eg}${r.In}`, `${faz === 3 ? 5 : 3} × ${mm(r.A)} mm²`, not];
        }) } },
        { p: `Tablo; sıva altı boruda tek damarlar (B1), 30 °C, tek devre, ${HL} m hat ve %1,5 düşüm için hesaplandı; kablo uzun süreli yükte kapasitesinin %90’ını geçmesin diye pay bırakıldı. En küçük kesit 2,5 mm² alındı. Prizle beslenen küçük cihazda sigortayı cihaz değil **priz linyesi** belirler; bu yüzden orada 16 A yazar. Uzun hat, kalabalık boru ya da sıcak ortamda aşağıdaki araçla yeniden hesapla.` },
        { calc: { title: 'Cihazdan linyeye', inputs: [
          { k: 'p', label: 'Güç', v: 3500, unit: 'W' },
          { k: 'faz', label: 'Besleme', v: 1, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V']] },
          { k: 'L', label: 'Hat uzunluğu (tek yön)', v: 15, unit: 'm' },
          { k: 'yon', label: 'Döşeme', v: 'B1', options: [['B1', 'Boruda tek damar (B1)'], ['B2', 'Boruda kablo (B2)'], ['C', 'Duvara kelepçeli (C)'], ['A1', 'Isı yalıtımlı duvarda (A1)']] },
          { k: 'lim', label: 'Düşüm sınırı', v: 1.5, options: [[1.5, '%1,5 (yönetmelik: priz, aydınlatma)'], [3, '%3 (yönetmelik: motor)'], [5, '%5 (standart bilgi eki)']] },
        ], out: (v) => {
          if (!(v.p > 0) || !(v.L > 0)) return 'Gücü ve hat uzunluğunu gir.';
          const r = linye(v.p, v.faz, v.L, { yon: v.yon, lim: v.lim });
          if (!r.In) return `Akım ≈ ${fmt(r.I, 1)} A. 63 A üstü: proje hesabı ve pano değişikliği gerekir.`;
          if (!r.A) return `Akım ≈ ${fmt(r.I, 1)} A, sigorta ${r.In} A. 16 mm² bile yetmiyor: üç faza geç, hattı kısalt ya da projeyle hesaplat.`;
          return `Akım ≈ **${fmt(r.I, 1)} A** · sigorta **${v.faz === 3 ? '3 × ' : ''}${r.In} A** · kesit **${v.faz === 3 ? 5 : 3} × ${mm(r.A)} mm²** (Iz ≈ ${fmt(r.Iz, 0)} A, düşüm %${fmt(r.d, 2)}). cos φ ≈ 1 alındı; motorda etiketteki akıma göre kontrol et.${r.In < 16 ? ' Cihaz prize takılacaksa 16 A’lik priz linyesi kullanılır.' : ''}`;
        } } },
        { checklist: { id: 'cihazlar-devreye-alma', title: 'Cihaza ilk kez enerji vermeden önce', items: [
          'Etiketteki gerilim ve faz, linyeyle aynı',
          'Sigorta, eğri ve RCD tipi kılavuza uygun',
          'PE cihazın toprak ucunda, sürekliliği ölçüldü',
          'Taşıma vidaları, köprü ve ambalaj parçaları kılavuza göre söküldü ya da takıldı',
          'Kablo kelepçeli; sıcak yüzeye, keskin saca, su borusuna değmiyor',
          'Klemens vidaları sıkı, çok telli uçlarda yüksük var',
          'Servis için ayırma noktası ulaşılabilir ve etiketli',
        ] } },
        { box: 'mistake', title: 'Kılavuzu çöpe atmak', text: 'Kablo kesiti, sigorta, RCD tipi, köprü düzeni ve bağlantı şeması kılavuzun iki sayfasındadır. Kılavuzu oku, bağlantı sayfasının fotoğrafını teslim dosyasına koy, kendisini müşteriye bırak. Garanti çoğu cihazda yetkili kişinin yaptığı bağlantıya bağlıdır.' },
      ],
    },
    {
      id: 'ocak-firin',
      title: 'Elektrikli ocak ve fırın: köprü düzenleri',
      blocks: [
        { p: 'Cam seramik ve indüksiyon ocaklar 6–7,5 kW’tır. Çoğunun klemensi hem tek hem üç fazlı eve uysun diye **köprülü** gelir. Köprüyü yanlış kurmak iki sonuç doğurur: ocağın yarısı çalışmaz ya da nötr aşırı yüklenir. Fırın ise 2,5–3,6 kW’lık sıradan bir tek fazlı cihazdır.' },
        { fig: figOcak, caption: `${fmt(OC.P / 1000, 1)} kW’lık bir ocakta yaygın klemens düzeni: 1-2-3 faz uçları, 4-5 nötr. Taralı çubuk köprüdür. Uç numarası ve köprünün yeri modelden modele değişir; cihazın altındaki şemaya uy.` },
        { table: { head: ['Düzen', 'Köprüler', 'Kablo', 'Koruma', 'Dikkat'], rows: [
          ['1 faz + N, 230 V', 'Fazlar birlikte (1-2-3), nötrler birlikte (4-5)', `3 × ${mm(OC.r.A)} mm²`, `B${OC.r.In}`, 'Bütün akım tek faz ve tek nötrden geçer'],
          ['2 faz + N, 400 V', '1-2 birlikte, 3 ayrı; 4-5 birlikte', '4 × 2,5 mm² (ya da 5 damarın biri boş)', '2 × B16, birlikte açan', 'İki faz **farklı** fazlar olmalı'],
          ['3 faz + N, 400 V', 'Yalnız 4-5', '5 × 2,5 mm²', '3 × B16, birlikte açan', 'İndüksiyon ocakların çoğu yalnız iki fazı kullanır'],
        ] } },
        { example: {
          title: 'Aynı ocak, üç bağlantı',
          q: `${fmt(OC.P / 1000, 1)} kW’lık ocak iki eşit güç modülünden oluşuyor. Tek fazda ve iki fazda faz ile nötr akımı ne olur? İki “fazı” yanlışlıkla aynı fazdan alırsan nötrde ne olur?`,
          given: [`P = ${OC.P} W, cos φ ≈ 1`, `Modül başına ${OC.P / 2} W`, 'İki fazlı bağlantıda nötr 2,5 mm²'],
          steps: [
            `Tek faz: ${OC.P} / 230 ≈ ${fmt(OC.I1, 1)} A; faz ve nötr aynı akımı taşır.`,
            `İki faz: her fazda ${OC.P / 2} / 230 ≈ ${fmt(OC.I2, 1)} A. Fazlar arasında 120° olduğu için nötr akımı da ${fmt(OC.I2, 1)} A’dir, toplamları değildir.`,
            `Aynı fazdan iki damar: akımlar aynı anda tepe yapar, nötrde ${fmt(OC.I2, 1)} + ${fmt(OC.I2, 1)} = ${fmt(OC.I1, 1)} A. 2,5 mm² için boruda yaklaşık ${IZ.B1[1][0]} A sınırı aşılır, üstelik nötrde sigorta yoktur.`,
          ],
          result: `Tek faz varsa 3 × ${mm(OC.r.A)} mm² ve B${OC.r.In} ile köprülü bağla. İki faz bağlarken L1–L2 arasında **400 V** ölç; 0 V okuyorsan ikisi aynı fazdır.`,
        } },
        { h: 'Bağlama sırası' },
        { steps: [
          'Enerjiyi kes ve doğrula (bkz. **İş başında: adım adım uygulamalar**). Ocak çıkış kutusunda üç faz varsa hepsini ölç.',
          'Evin beslemesine bak: tek fazlı abonelikte üç damara üç ayrı sigortadan aynı fazı vermek üç faz yapmaz.',
          'Köprüleri şemaya göre kur. Köprü parçası vidanın altına tam girer; tel parçasından köprü yapılmaz.',
          'Kablo ocağın altında ısınır: ısıya dayanıklı esnek kablo (H05V2V2-F ya da üreticinin istediği) kullan, fırın gövdesine değdirme.',
          'PE’yi önce, en uzun bağla. Kelepçeyi sık.',
          'Ocağı tezgâha oturt, sigortayı kaldır. Bütün gözleri birlikte en yüksekte 5 dakika çalıştır, pensle faz akımlarını ölç.',
        ] },
        { h: 'Fırın' },
        { p: 'Ankastre fırın fişliyse prizi **yan dolapta** olsun; arkadaki priz hem ısınır hem ulaşılamaz. Fişsizse dolap içine klemensli çıkış kutusu koy. Fırın ile ocağın tek kumandadan (set) çalıştığı modellerde ikisinin akımı aynı kabloya biner; gücü topla, öyle hesapla.' },
        { table: { head: ['Belirti', 'Olası neden', 'Kontrol'], rows: [
          ['Ocağın yarısı çalışmıyor', 'Bir faz yok ya da köprü eksik', 'Klemenste her faz–N 230 V mu, köprü yerinde mi?'],
          ['İlk açılışta hata kodu, tıkırtı', '400 V yanlış uca gelmiş ya da nötr yok', 'Hemen kapat; faz–N ve L1–L2 ölç'],
          ['Ocak açılınca sigorta atıyor', 'Tek fazda 16–20 A sigorta', 'Güç sınırlama ayarı ya da yeni linye'],
          ['Fırın ısınınca RCD atıyor', 'Rezistans yalıtımı nem almış', 'Isıtıcı–gövde yalıtımı ölç; ilk gün düşük ısıda kurut'],
          ['Klemens kararmış', 'Gevşek vida, ince kablo', 'Klemensi ve ucu yenile, kesiti hesapla'],
        ] } },
        { box: 'mistake', title: 'Nötrü unutup iki fazla çalıştırmak', text: 'Köprülü klemenste nötr boşta kalırsa iki modül 400 V’a **seri** bağlanır; gerilim yüke göre paylaşılır ve bir modülün elektroniği yanar. Enerji vermeden önce nötrün 4-5 numaralı uçta sıkı olduğunu çekerek kontrol et.' },
        { box: 'tip', title: 'Güç sınırı', text: 'Yeni indüksiyon ocakların çoğunda toplam gücü 2,8–3,5–7,2 kW gibi kademelere sınırlayan bir ayar vardır. Eski linyeyi hemen değiştiremeyen evde ocağı linyeye uydurur; ayarı kılavuzdan yap ve pensle doğrula.' },
      ],
    },
    {
      id: 'su-isitici',
      title: 'Ani su ısıtıcı ve termosifon',
      blocks: [
        { p: 'İki cihaz aynı işi iki yoldan yapar. **Termosifon** az güçle (1,5–2,5 kW) uzun sürede bir depo suyu ısıtır. **Ani su ısıtıcı** depo kullanmaz, geçen suyu o anda ısıtır; bunun için 5–24 kW ister. İkisinde de su ile elektrik aynı kaptadır: 30 mA RCD ve sağlam PE pazarlık konusu değildir. Banyodaki yeri **Özel yerler ve sistemler** bölümündeki bölge kuralına göre seçilir.' },
        { fig: figSu, caption: 'Su ısıtıcının iç devresi: faz önce emniyet termiğinden, sonra ayar termostatından geçer, ısıtıcıya gelir. Dışarıda iki kutuplu şalter L ile N’yi birlikte keser. Gövde ve kazan PE’ye bağlıdır.' },
        { table: { head: ['Cihaz', 'Akım', 'Sigorta', `Kesit (B1, ${AS.L} m)`, 'Bağlantı'], rows: [
          ['Termosifon 2 kW', 2000, 1], ['Ani ısıtıcı 5,5 kW', 5500, 1], ['Ani ısıtıcı 7,5 kW', 7500, 1], ['Ani ısıtıcı 18 kW', 18000, 3], ['Ani ısıtıcı 21 kW', 21000, 3], ['Ani ısıtıcı 24 kW', 24000, 3],
        ].map(([ad, P, f]) => {
          const r = linye(P, f, AS.L, { enaz: 16 });
          return [ad, `${fmt(r.I, 1)} A`, `${f === 3 ? '3 × ' : ''}${r.In} A`, `${f === 3 ? '4–5' : 3} × ${mm(r.A)} mm²`, P > 3600 ? 'Sabit bağlantı, prizsiz' : 'Şalter + klemens (ya da fiş)'];
        }) } },
        { p: 'Üç fazlı ani ısıtıcı üç eşit rezistanstır, nötr istemeyebilir; yine de ileride işe yarasın diye 5 damar çekilir. Kesin değer üreticinin tablosudur; döşeme şekli değişince aynı cihaz bir üst kesit isteyebilir.' },
        { example: {
          title: `${fmt(AS.P / 1000, 1)} kW’lık ani ısıtıcı duş için yeter mi?`,
          q: `Kışın şebeke suyu ${AS.Tg} °C. ${fmt(AS.P / 1000, 1)} kW’lık cihazdan ${AS.q} L/dk akıtılıyor. Su kaç dereceye çıkar? Linyesi nasıl olmalı?`,
          given: [`P = ${AS.P} W`, `q = ${AS.q} L/dk`, `L = ${AS.L} m, B1`],
          steps: [
            `1 L/dk suyu 1 °C ısıtmak yaklaşık ${fmt(CW, 0)} W ister.`,
            `Isınma: ${AS.P} / (${fmt(CW, 1)} × ${AS.q}) ≈ ${fmt(AS.dT, 0)} °C. Çıkış: ${AS.Tg} + ${fmt(AS.dT, 0)} = ${fmt(AS.Tg + AS.dT, 0)} °C.`,
            `40 °C için debi en çok ${fmt(AS.qdus, 1)} L/dk olabilir; duş başlığı çoğu zaman 6–9 L/dk ister.`,
            `Akım: ${AS.P} / 230 ≈ ${fmt(AS.r.I, 1)} A → ${AS.r.In} A sigorta. B1’de ${mm(AS.r.A)} mm² (Iz ≈ ${fmt(AS.r.Iz, 0)} A), düşüm %${fmt(AS.r.d, 2)}.`,
          ],
          result: `Lavaboya yeter, rahat bir duşa yetmez. 8 L/dk’da 40 °C için yaklaşık ${fmt(AS.P8 / 1000, 0)} kW, yani üç faz gerekir. Linye 3 × ${mm(AS.r.A)} mm², ${AS.r.In} A; ana sigortanın bunu kaldırdığını önce kontrol et.`,
        } },
        { calc: { title: 'Ani su ısıtıcı: debi ve güç', inputs: [
          { k: 'P', label: 'Cihaz gücü', v: AS.P / 1000, unit: 'kW' },
          { k: 'tg', label: 'Soğuk su', v: AS.Tg, unit: '°C' },
          { k: 'tc', label: 'İstenen sıcaklık', v: 40, unit: '°C' },
          { k: 'q', label: 'İstenen debi', v: 6, unit: 'L/dk' },
        ], out: (v) => {
          if (!(v.P > 0) || !(v.q > 0) || !(v.tc > v.tg)) return 'Güç ve debi sıfırdan büyük, istenen sıcaklık soğuk sudan yüksek olmalı.';
          const qmax = (v.P * 1000) / (CW * (v.tc - v.tg));
          const Pg = (CW * v.q * (v.tc - v.tg)) / 1000;
          return `Bu cihaz ${fmt(v.tc, 0)} °C suyu en çok **${fmt(qmax, 1)} L/dk** verir. İstediğin ${fmt(v.q, 1)} L/dk için **${fmt(Pg, 1)} kW** gerekir${Pg > 9 ? ' (üç faz)' : ''}.`;
        } } },
        { h: 'Termosifonu bağlama' },
        { steps: [
          'Askı dolu ağırlığı taşımalı: 80 L cihaz su ile 100 kg’ı geçer.',
          'Şalteri banyo bölgelerinin dışına, tercihen kapının dışına koy; iki kutuplu ve ışıklı olsun.',
          'Su bağlantısı ve emniyet ventili tamamlanmadan enerji verme. **Önce su, sonra elektrik:** kazan dolana, sıcak musluktan hava kesilene kadar bekle. Susuz kazanda rezistans birkaç saniyede yanar.',
          'L ve N’yi termostat klemensine, PE’yi gövde vidasına bağla. Kabloyu rakordan geçir.',
          'Enerji ver, akımı pensle ölç, termostatı 55–60 °C’ye ayarla.',
        ] },
        { p: `Süreyi müşteriye söyle: ${TS.V} L suyu ${TS.T1} °C’den ${TS.T2} °C’ye çıkarmak yaklaşık ${fmt(TS.E / 1000, 1)} kWh’tir; ${TS.P / 1000} kW’lık rezistansla ${fmt(TS.t, 1)} saat sürer. “Isıtmıyor” şikâyetinin yarısı bu süreyi bilmemektir.` },
        { table: { head: ['Belirti', 'Olası neden', 'Ne yaparsın'], rows: [
          ['RCD atıyor, cihaz soğukken bile', 'Rezistans kılıfı delinmiş', 'L+N ile gövde arası yalıtım ölç; rezistansı değiştir'],
          ['Hiç ısıtmıyor, ışık yanıyor', 'Emniyet termiği atmış', 'Sebebi bul (kireç, bozuk termostat), sonra kur'],
          ['Ani ısıtıcı sık kesiyor', 'Debi düşük ya da filtre kirli', 'Filtre, su basıncı; elektrikle ilgisi yok'],
          ['Musluktan karıncalanma', 'PE kopuk, kaçak var', '**Kullanımı durdur**, sigortayı indir, PE ve yalıtım ölç'],
          ['Şalter ısınmış', 'Akımı küçük şalter', 'Isıtıcı akımına uygun iki kutuplu tiple değiştir'],
        ] } },
        { box: 'warn', title: 'Bu cihaz prize takılmaz', text: '3,6 kW’ın üstündeki su ısıtıcı ev tipi prize takılamaz. Fişi kesip mevcut priz linyesine klemensle bağlamak da aynı yangındır: kablo ve sigorta 16 A içindir. Panodan ayrı linye çekilir.' },
      ],
    },
    {
      id: 'kombi',
      title: 'Kombi ve oda termostatı',
      blocks: [
        { p: 'Kombi 100–180 W çeker; linyesi güçten değil **güvenilirlikten** ötürü ayrıdır. Mutfaktaki bir kaçak RCD’yi attırınca kışın ev soğur, tesisat donar. Gaz, baca ve kombinin içi yetkili servisin işidir; senin işin besleme ve oda termostatı kablosudur.' },
        { fig: figKombi, caption: 'Kombide iki ayrı dünya: solda 230 V besleme, sağda gerilimsiz termostat girişi (TA; bazı kartlarda RT ya da “oda term.”). Termostat takılmadan önce TA uçlarını birleştiren fabrika köprüsü sökülür.' },
        { h: 'Besleme' },
        { list: [
          'Ayrı linye, B10, 3 × 2,5 mm², 30 mA. Mümkünse diğer ıslak hacimlerden ayrı bir RCD ya da RCBO.',
          '**L ile N yer değiştirmesin.** Kombilerin çoğu alevi iyonlaşma akımıyla algılar; faz-nötr ters ya da toprak zayıfsa brülör yanar, birkaç saniye sonra hata verip söner.',
          'Kombi priziyle besleniyorsa Schuko fişin iki yöne de takılabildiğini unutma; fiş yönünü işaretle ya da sabit bağlantı yap.',
          'Priz kombinin altında değil **yanında** olsun: su damlayabilir.',
        ] },
        { h: 'Oda termostatı: önce türünü bil' },
        { table: { head: ['Tür', 'Kombi ucu', 'Kablo', 'Dikkat'], rows: [
          ['Kuru kontak (aç-kapa)', 'TA-TA, gerilimsiz', '2 × 0,75 mm² çoğu modelde yeter', 'Uçlara **dışarıdan gerilim verme**; kart yanar'],
          ['230 V anahtarlı faz isteyen giriş', 'L’ ya da LS', '3 damar, 230 V sınıfı', 'Eski modeller; kılavuz açıkça yazmıyorsa kullanma'],
          ['Sayısal hat (modülasyonlu)', 'İki uçlu veri girişi', '2 damar, çoğu kutupsuz', 'Termostat ile kombi aynı dili konuşmalı'],
          ['Kablosuz', 'Alıcı kutusu TA’ya ya da veri ucuna', 'Alıcıya 230 V + 2 damar', 'Alıcının kontak çıkışı gerilimsiz mi, bak'],
        ] } },
        { h: 'Kuru kontak termostat bağlama' },
        { steps: [
          'Kombi beslemesini sigortadan kes, kilitle; kombinin L–N ve L–PE uçlarında gerilim olmadığını ölç.',
          'TA uçlarını kart şemasında bul. Kılavuzda “gerilimsiz kontak” yazdığını gör; 230 V anahtarlı girişse bu sıra geçerli değildir.',
          'Köprüyü sök, sakla (arızada kombiyi elle çalıştırmak için gerekir).',
          'İki damarlı termostat kablosunu enerji kablosundan ayrı boruda getir, TA-TA’ya bağla. Kutup fark etmez.',
          'Termostatta COM ve NO uçlarını kullan: ısı isteyince kontak kapanır.',
          'Termostatı iç duvara, 1,5 m yüksekliğe koy; radyatör üstü, güneş alan duvar, kapı arkası ve mutfak yanlış yerdir.',
          'Enerji ver. Ayarı yükselt: birkaç saniye sonra brülör çalışmalı. Ayarı düşür: durmalı.',
        ] },
        { table: { head: ['Belirti', 'Olası neden', 'Senin bakacağın'], rows: [
          ['Kombi hiç açılmıyor', 'Besleme yok, kart sigortası', 'L–N 230 V mu? Kart servis işidir'],
          ['Yanıp hemen sönüyor', 'L–N ters, PE yok', 'Polariteyi ve PE sürekliliğini ölç'],
          ['Hep çalışıyor', 'Köprü takılı kalmış ya da kontak yapışık', 'TA’yı sök: duruyorsa termostat tarafı'],
          ['Hiç ısıtmıyor, sıcak su veriyor', 'TA açık: pil bitmiş, kablo kopuk', 'Enerjiyi kes, TA’yı köprüle, enerji ver: çalışıyorsa kablo ya da termostat'],
          ['Aç-kapa yapıp duruyor', 'Termostat radyatörün üstünde', 'Yerini değiştir'],
        ] } },
        { box: 'mistake', title: 'TA ucuna faz vermek', text: '“Termostat bir anahtardır, fazı ondan geçireyim” düşüncesi kombinin kartını o anda yakar. TA gerilimsiz giriştir; kombi kendi küçük gerilimini kontaktan geçirip okur.' },
        { box: 'warn', title: 'Gaz kokusu alırsan', text: 'Anahtara, fişe, telefona dokunma; kıvılcım yeter. Vanayı kapat, pencereyi aç, dışarı çık, dışarıdan gaz acil hattını ara. Elektrik işine ancak gaz ekibi “güvenli” dedikten sonra dönülür. Kesintide kombiyi beslemek için UPS seçimi **Özel yerler ve sistemler** bölümünde.' },
      ],
    },
    {
      id: 'klima',
      title: 'Split klima: besleme ve iç-dış ünite kablosu',
      blocks: [
        { p: 'Split klimada elektrikçinin işi üç parçadır: panodan ayrı linye, ünite yanında ayırma noktası, iç ve dış ünite arasındaki kablo. Bakır boru, vakum ve gaz işi soğutma teknisyenine aittir. Güç ve linye değerleri **Özel yerler ve sistemler** bölümündeki tabloda; burada bağlantıya bakıyoruz.' },
        { fig: figKlima, caption: 'Beslemesi iç üniteden giren bir split klima. Dış üniteye dört damar gider: 1 faz, 2 nötr, 3 haberleşme (S), PE. Bazı modellerde besleme dış üniteden girer; damar numaraları iki tarafta da aynıdır.' },
        { h: 'Besleme nereden girer?' },
        { table: { head: ['Yapı', 'Pano linyesi', 'Ara kablo', 'Ayırma'], rows: [
          ['Küçük duvar tipi, iç üniteden beslenir', 'İç üniteye 3 damar', '4 damar (L, N, S, PE)', 'Fiş ya da iç ünite yanında şalter'],
          ['Orta-büyük, dış üniteden beslenir', 'Dış üniteye 3 damar', '4 damar', 'Dış ünite yanında IP65 servis şalteri'],
          ['Multi split (bir dış, birkaç iç)', 'Yalnız dış üniteye', 'Her iç üniteye ayrı 4 damar', 'Dış ünite yanında'],
          ['Üç fazlı kaset ya da kanal tipi', 'Dış üniteye 5 damar', 'Kılavuzdaki sayı; veri hattı ekranlı olabilir', 'Dış ünitede; faz sırasına bakar'],
        ] } },
        { list: [
          '**Eğri:** inverterli klima yumuşak kalkar ama giriş filtresi ilk anda akım çeker; üreticilerin çoğu C eğrisi ister. Eski sabit devirli tipte kalkış akımı 4–6 kattır.',
          '**RCD:** inverter yüksek frekanslı ve düzgün DC bileşenli kaçak üretebilir. AC tipi röle kullanılmaz; kılavuz A mı F mi B mi istiyor, bak.',
          '**Ara kablo:** kesit kılavuzda yazar (çoğu evsel modelde 1,5 mm², büyüklerde 2,5 mm²). Dış ortamda UV’ye dayanıklı kauçuk kablo ya da boru.',
          '**Ek yok:** S damarı küçük gerilimle veri taşır; ara buat ve bükme ek haberleşme hatasının baş nedenidir. Kabloyu tek parça geçir.',
        ] },
        { h: 'Bağlama sırası' },
        { steps: [
          'Enerjiyi kes ve doğrula.',
          'Duvar deliği dışa doğru hafif eğimli; kabloyu boruyla birlikte ama su inişinin **üstünden** geçir.',
          'İç ünitede numaraları oku: 1’e giden damarın rengini yaz. Dış ünitede aynı renk 1’e girer. Sonra 2, 3 ve PE.',
          'Dış ünite klemens kapağında kablo alttan girsin, girmeden önce aşağı doğru bir kıvrım (damla döngüsü) yapsın.',
          'Kelepçeleri sık. PE iki ünitede de toprak vidasında.',
          'Enerji vermeden önce L–N kısa devre ve PE sürekliliği. Yalıtım ölçecek olursan üniteyi ayır; 500 V elektronik karta uygulanmaz.',
          'Gaz işi bitip vanalar açılmadan **kompresörü çalıştırma**.',
          'Enerji ver, soğutmada 15 dakika çalıştır, akımı etiketle karşılaştır.',
        ] },
        { table: { head: ['Belirti', 'Olası neden', 'Kontrol'], rows: [
          ['Haberleşme hata kodu', '2 ile 3 yer değiştirmiş, ek gevşek', 'Numaraları iki uçta karşılaştır, kablo sürekliliği'],
          ['İç ünite çalışıyor, dış ünite sessiz', '1–2 arasında dışarıda gerilim yok', 'Dış klemenste 230 V ölç (yetkili kişi)'],
          ['Klima açılınca başka cihazların RCD’si atıyor', 'Aynı röle altında toplam kaçak', 'Klimayı kendi rölesine al'],
          ['Dış ünite ilk yağmurda RCD attırıyor', 'Klemens kutusuna su girmiş', 'Giriş yönü, rakor, kapak contası'],
          ['Sigorta sıcak havada atıyor', 'Kirli kondenser, yüksek akım', 'Pensle ölç; bakım gerekiyor'],
        ] } },
        { box: 'mistake', title: 'Ara kabloyu besleme sanmak', text: 'Dış üniteye giden kabloda ucu açıkta bırakıp panodaki sigortayı kaldırmak 230 V’lu çıplak damar demektir. İki uç da bağlanıp kapaklar kapanmadan enerji verilmez.' },
        { box: 'warn', text: 'Dış ünite montajı çoğu zaman yüksekte çalışmadır. Balkon dışına sarkan işte emniyet kemeri ve ankraj noktası olmadan çalışılmaz. Kondansatör ve DC bara, enerji kesildikten sonra dakikalarca yüklü kalır; dış ünite kartına servis dokunur.' },
      ],
    },
    {
      id: 'beyaz-esya',
      title: 'Çamaşır, bulaşık, kurutma, davlumbaz ve aspiratör',
      blocks: [
        { p: 'Bu cihazlar fişle gelir, o yüzden “bağlantısı kolay” sanılır. Zor olan prizin yeri, linyenin payı ve kaçakların toplamıdır. Isıtıcılı üç makine (çamaşır, bulaşık, kurutma) ayrı ayrı linye ister; ayrı linye yaygın proje kuralıdır ve sigorta atmasını önler.' },
        { table: { head: ['Cihaz', 'Güç', 'Ne zaman çok çeker', 'Priz nerede'], rows: [
          ['Çamaşır makinesi', '2,0–2,3 kW', 'Su ısıtırken, 10–20 dakika', 'Yan dolapta ya da makinenin üst hizasında, sudan uzak'],
          ['Bulaşık makinesi', '1,9–2,2 kW', 'Yıkama ve durulama ısıtması', 'Komşu dolapta (eviye altı değil)'],
          ['Kurutma, ısı pompalı', '0,6–1,0 kW', 'Sürekli, 2–3 saat', 'Çamaşır makinesininkinden ayrı priz'],
          ['Kurutma, rezistanslı', '2,4–2,8 kW', 'Sürekli', 'Kendi linyesi şart'],
          ['Davlumbaz', '0,1–0,3 kW', '—', 'Baca örtüsünün içinde, 2,0–2,2 m'],
          ['Banyo aspiratörü', '10–30 W', '—', 'Aydınlatma linyesinden, bölge kuralına göre'],
        ] } },
        { h: 'Kaçaklar toplanır' },
        { example: {
          title: 'Dört cihaz bir röleye sığar mı?',
          q: `Bir RCD’nin (30 mA) altına ${KC.map(([a]) => a).join(', ')} bağlanacak. Cihaz standardı (TS EN 60335-1) sabit motorlu sınıf I cihazda yaklaşık 3,5 mA’e, sabit ısıtıcıda kW başına yaklaşık 0,75 mA’e kadar kaçağa izin verir. En kötü durumda toplam ne olur?`,
          given: ['3 × 3,5 mA', '3 kW × 0,75 mA', 'Alışkanlık: sürekli kaçak rölenin anma değerinin %30’unu geçmesin'],
          steps: [
            `Toplam: ${KC.map(([, x]) => fmt(x, 2)).join(' + ')} = ${fmt(KCt, 2)} mA.`,
            `%30 sınırı: 0,30 × 30 = ${fmt(KCs, 0)} mA.`,
            `${fmt(KCt, 1)} > ${fmt(KCs, 0)}: sınır aşılıyor. Röle 15 mA’den sonra açabilir; küçük bir nem ya da gerilim darbesi atmaya yeter.`,
          ],
          result: 'Makineleri iki röleye böl ya da her birine RCBO tak. Gerçek kaçaklar çoğu zaman bu üst sınırların altındadır; şüphede kaçak akım pensiyle ölç.',
        } },
        { h: 'Çamaşır ve bulaşık makinesini devreye alma' },
        { steps: [
          'Prizi ölç: L–N, L–PE, N–PE; PE sürekliliği. Toprak yoksa makineyi bağlama.',
          'Taşıma vidalarını sök (çamaşır makinesi). Sökülmezse titreşim kabloyu ve prizi yıpratır.',
          'Fişi doğrudan prize tak: çoklayıcı, uzatma, zaman saatli ucuz priz kullanma.',
          'Sıcak programda boş çalıştır, ısıtma sırasında prize ve fişe dokun; ılık olması uyarıdır.',
          'RCD test butonuyla linyeyi dene, makinenin durduğunu gör.',
        ] },
        { h: 'Davlumbaz ve aspiratör' },
        { p: 'Davlumbaz çoğunlukla sınıf I’dir ve fişle gelir; prizini baca örtüsünün içine, bacanın ve ocağın tam ekseninin dışına koy. Banyo aspiratörünün en kullanışlı tipi **zaman gecikmeli** olandır: ışıkla birlikte çalışır, ışık sönünce birkaç dakika daha döner. Bunun için üç uç gerekir.' },
        { fig: figFan, caption: 'Zaman gecikmeli banyo aspiratörü. L sürekli fazdır, motoru ve zamanlayıcıyı besler. LT lambanın anahtarlı fazıdır, “çalış” haberini verir. Işık sönünce fan L ucundan beslenerek süresini tamamlar. Metal gövdeli tipte PE de bağlanır.' },
        { list: [
          'Aspiratöre yalnız anahtarlı faz ve nötr gelirse gecikme çalışmaz: ışıkla birlikte durur. Kutuya **sürekli fazı da** indir.',
          'L ile LT aynı linyeden alınır. Farklı linyeden alınırsa tek sigortayı indiren kişi canlı uçla karşılaşır.',
          'Anahtar kasasında nötr yoksa fanı lambanın buatından besle.',
        ] },
        { box: 'warn', title: 'Bacalı cihaz ve davlumbaz', text: 'Aynı evde bacalı (hermetik olmayan) kombi, şofben ya da soba varsa dışarı atan davlumbaz ve aspiratör içeride vakum yapar, **karbonmonoksiti bacadan geri çeker.** Havalandırma menfezi ve baca kontrolü yapılmadan bu cihazları birlikte çalıştırma; karbonmonoksit alarmı öner.' },
        { table: { head: ['Belirti', 'Olası neden', 'Kontrol'], rows: [
          ['Isıtmaya geçince RCD atıyor', 'Rezistans nem almış ya da delinmiş', 'Makinenin L+N – gövde yalıtımı'],
          ['Isıtmaya geçince sigorta atıyor', 'Aynı linyede ikinci ısıtıcı', 'Linyeyi pensle ölç, ayır'],
          ['Gövdeye dokununca karıncalanma', 'PE yok; filtre kondansatörü gövdeyi yüzdürüyor', 'PE sürekliliği; bulunana kadar kullanma'],
          ['Fiş kahverengileşmiş', 'Gevşek yuva', 'Prizi değiştir, damar ucunu yenile'],
          ['Aspiratör sürekli dönüyor', 'L ile LT yer değiştirmiş', 'Uçları fan klemensinde karşılaştır'],
        ] } },
        { box: 'mistake', title: 'İki makineye üçlü priz', text: 'Çamaşır ve kurutma üst üste durur, tek priz vardır, araya üçlü priz girer. İkisi birden ısıtınca üçlü prizin yayı erir. Üst üste kurulumda duvara **iki ayrı linyeden iki priz** koy.' },
      ],
    },
    {
      id: 'pompa',
      title: 'Hidrofor ve dalgıç pompa',
      blocks: [
        { p: 'Pompa bağlarken iki soru sorarsın: **ne çalıştırır** (basınç mı, seviye mi) ve **susuz kalınca ne durdurur?** Kuru çalışan pompa dakikalar içinde salmastrasını yakar. Kontaktör, termik ve motor ilkeleri **Üç faz, motorlar ve kumanda** bölümündedir.' },
        { h: 'Hidrofor: basınçla kumanda' },
        { p: 'Musluk açılınca basınç düşer, basınç şalteri kontağını kapatır, pompa çalışır; üst basınca gelince durur. Küçük tek fazlı hidroforda şalter motor akımını doğrudan taşır. Büyük motorda şalter yalnız kontaktör bobinini sürer. Aşağıdaki canlı şemada seviyeyi ya da basıncı değiştir, kontaktörün ve pompanın sırasını izle.' },
        { live: 'hidrofor' },
        { table: { head: ['Kumanda', 'Kontağı ne zaman kapatır', 'Nerede', 'Uyarı'], rows: [
          ['Basınç şalteri', 'Basınç alt değere inince', 'Hidrofor', 'Şalter akımı motor akımından büyük olmalı'],
          ['Susuz çalışma (alçak basınç) şalteri', 'Emişte su varken', 'Hidrofor emişi, depo çıkışı', 'Basınç şalterine **seri**'],
          ['Şamandıra, boşaltma tipi', 'Seviye yükselince', 'Rögar, bodrum drenajı', 'Damar renkleri modele göre değişir; ohmmetreyle bul'],
          ['Şamandıra, doldurma tipi', 'Seviye düşünce', 'Üst depoyu dolduran pompa', 'Ters kontak; hangi damar olduğunu ohmmetreyle bul'],
          ['Elektrotlu seviye rölesi', 'Üst elektrot suya değince', 'Kuyu, sondaj', 'Elektrotlarda düşük AC gerilim; DC kullanılmaz'],
          ['Akış ve basınç kontrol cihazı', 'Akış olunca', 'Küçük bahçe pompası', 'Susuz kalınca kendisi durdurur'],
        ] } },
        { list: [
          '**Tank ön gazı:** pompa kapalı ve tank susuzken, pompanın devreye girdiği **alt** basıncın biraz altına ayarlanır; değer hidroforun kılavuzunda yazar. Hava kaçmışsa pompa her muslukta kısa aralıklarla çalışıp durur, kontaktör ve motor erken ölür.',
          '**Ayar:** alt ve üst basınç şalterdeki iki somunla ayarlanır. Kapağın altında 230 V vardır; ayar enerjisizken yapılır, sonra denenir.',
          '**Linye:** ayrı, C eğrisi, 30 mA RCD, makine dairesinde IP44 ve üstü malzeme.',
        ] },
        { h: 'Dalgıç pompa: kuyuda motor' },
        { fig: figDalgic, caption: 'Kuyudaki pompa ve panosu. Su alt elektrodun altına inince seviye rölesi pompayı durdurur; üst elektroda çıkınca yeniden izin verir. İki elektrot arasındaki fark, pompanın her dakika aç-kapa yapmasını önler. Şemada PE ve nötr sadelik için çizilmedi.' },
        { example: {
          title: `${DP.L} m kuyu kablosu`,
          q: `Mil gücü ${fmt(DP.P2 / 1000, 1)} kW, tek fazlı dalgıç pompa (verim %${DP.eta * 100}, cos φ ${fmt(DP.cos, 1)}) panodan ${DP.L} m uzakta. Yönetmelikteki motor sınırı %${LIMM}. 2,5 mm² yeter mi?`,
          given: [`P mil = ${DP.P2} W`, `L = ${DP.L} m`, `Kalkışta yaklaşık ${DP.kal} kat akım, cos φ ≈ ${fmt(DP.cosk, 1)}`],
          steps: [
            `Şebekeden çekilen: ${DP.P2} / ${fmt(DP.eta, 1)} ≈ ${fmt(DP.P1, 0)} W; akım ${fmt(DP.P1, 0)} / (230 × ${fmt(DP.cos, 1)}) ≈ ${fmt(DP.I, 1)} A.`,
            `2,5 mm²: ΔU ≈ %${fmt(DP.d(2.5), 2)} > %${LIMM}. 4 mm²: ≈ %${fmt(DP.d(4), 2)}, uygun.`,
            `Kalkışta 2,5 mm² ile ≈ %${fmt(DP.dk(2.5), 1)}, 4 mm² ile ≈ %${fmt(DP.dk(4), 1)} düşer. Momentin gerilimin karesiyle azaldığını düşün: ince kabloda pompa kalkmakta zorlanır.`,
          ],
          result: `4 mm² seç. Akım taşıma yönünden 2,5 mm² yeterdi; kesiti **gerilim düşümü** belirledi. Pano ile bağlantı kutusu arasındaki hattın payını da ekle.`,
        } },
        { list: [
          '**Kablo:** suya sürekli dalmaya uygun tip (H07RN8-F ya da üreticinin pompa kablosu). Sıradan H07RN-F sürekli su altında kalmak için değildir; içme suyu kuyusunda buna onaylı tip istenir, daldırma derinliği etiketten okunur.',
          '**Ek:** su altındaki ek yalnız üreticinin reçineli ya da büzüşmeli su geçirmez ek takımıyla yapılır.',
          '**Askı:** pompa kablosundan değil, çelik halattan asılır. Kablo boruya 2–3 m’de bir bağlanır.',
          '**Tek fazlı pompada kondansatör** çoğu zaman panodadır. Değeri (µF ve gerilim) pompa etiketinden; yanlış değer motoru yakar.',
          '**Üç fazlı pompada yön:** debi düşük ve ses kabaysa iki fazı değiştir, yüksek debi veren yön doğrudur. Faz koruma rölesi koy.',
        ] },
        { table: { head: ['Belirti', 'Olası neden', 'Kontrol'], rows: [
          ['Uğulduyor, kalkmıyor', 'Kondansatör, düşük gerilim, sıkışmış çark', 'Kalkışta klemens gerilimi; kondansatör değeri'],
          ['Durmadan aç-kapa', 'Tank havası kaçmış ya da çek valf kaçırıyor', 'Ön gaz basıncı, muslukların hepsi kapalıyken basınç düşüyor mu'],
          ['RCD atıyor', 'Su altındaki ek ya da motor sargısı', 'Pompa kablosunu panodan ayır, 500 V yalıtım'],
          ['Termik atıyor', 'Kum, faz kaybı, yanlış ayar', 'Üç faz akımı; termik etiket akımına mı ayarlı'],
          ['Çalışıyor, su gelmiyor', 'Seviye düşük, ters dönüyor', 'Elektrotlar, faz sırası'],
        ] } },
        { box: 'warn', title: 'Suyun içinde insan varken', text: 'Havuz, süs havuzu ve göletteki pompa, içinde insan varken 230 V ile çalıştırılmaz; bölge kuralları **Özel yerler ve sistemler** bölümünde. Drenaj pompasını suya indirirken ve çıkarırken fişi çekili olacak; “RCD var” diye enerjili pompaya dokunma.' },
      ],
    },
    {
      id: 'panjur-kapi',
      title: 'Panjur ve bahçe kapısı motoru',
      blocks: [
        { h: 'Panjur motoru' },
        { p: 'Boru motorun dört ucu vardır: nötr (mavi), PE ve iki yön ucu (çoğu zaman siyah ve kahverengi). Fazı hangi yön ucuna verirsen motor o yöne döner; üst ve alt noktada içindeki limit anahtarı durdurur. İki uca **aynı anda** faz verilirse kondansatör ve sargı yanar. Bu yüzden normal komütatör değil, iki tuşu birbirini engelleyen **panjur anahtarı** kullanılır. Canlı şemada dene.' },
        { live: 'panjur' },
        { steps: [
          'Panjur linyesini kes ve doğrula. Motor kablosu, anahtar kutusu ve besleme buatta buluşur.',
          'Fazı anahtarın ortak ucuna, yön damarlarını ↑ ve ↓ uçlarına bağla. Nötr ve PE doğrudan motora gider.',
          'Enerji ver, kısa bas-bırak yap. Ters gidiyorsa **yalnız iki yön damarını** değiştir; motorun içi açılmaz.',
          'Limitleri motorun başındaki ayar vidalarıyla ya da ayar kablosuyla ayarla: üstte panjur kutuya girmeden, altta lameller kapanınca dursun.',
          'Peş peşe üç dört tam turdan sonra motor durursa şaşırma: içindeki ısıl koruma açmıştır (çoğu ev tipi motor yaklaşık 4 dakikalık çalışma için yapılır). 15–20 dakika bekle.',
        ] },
        { fig: figIkiPanjur, caption: 'Bir anahtara iki motor: motorun boştaki yön ucunda kondansatör üzerinden gerilim oluşur. Motorlar doğrudan paralelse biri limitte durunca diğerinin gerilimi onu ters yönde sürer. Ayırma rölesi her motora kendi kontağını verir. PE ve nötr çizilmedi.' },
        { p: 'Bazı üreticiler belirli modellerini paralel bağlamaya açıkça izin verir. Kılavuzda yazmıyorsa izin yok say: motor başına ayrı kontak, ayrı röle ya da radyo alıcılı motor kullan.' },
        { h: 'Bahçe kapısı motoru' },
        { p: 'Kapı motoru bir makinedir ve insana çarpabilir. Panodan 30 mA RCD’li ayrı linye gelir; kapı ayağındaki kumanda kartı motoru, fotoseli, flaşörü ve butonları yönetir. Motor çoğu zaman 24 V DC’dir ama kartın giriş ucunda **230 V** vardır.' },
        { fig: figKapi, caption: 'Kumanda kartının tipik uçları. Fotosel ve stop **normalde kapalı** kontakla çalışır; birden fazlaysa seri bağlanır. Start normalde açıktır; birden fazlaysa paralel bağlanır. Uç adları modele göre değişir, kart kapağının içindeki şema geçerlidir.' },
        { table: { head: ['Uç', 'Kontak', 'Kablo', 'Kullanılmazsa'], rows: [
          ['Besleme L, N, PE', '230 V', '3 × 2,5 mm² NYY ya da borulu', '—'],
          ['Motor', '24 V DC, + ve − yönü belirler', 'Hesapla (aşağıdaki örnek)', '—'],
          ['Fotosel', 'NC, 24 V beslemeli', '4–6 × 0,5 mm²', 'Köprülenip geçilmez: **fotosel takılır**'],
          ['Stop', 'NC', '2 × 0,5 mm²', 'Kılavuzdaki köprü; stop butonu koymak daha doğru'],
          ['Start (anahtar, buton, diyafon)', 'NO', '2 × 0,5 mm²', 'Boş'],
          ['Flaşör ve anten', '24 V ya da 230 V (karta bak)', '2 × 0,75 mm², koaksiyel', 'Boş'],
        ] } },
        { example: {
          title: 'Karşı kanattaki motora giden kablo',
          q: `${BK.P} W, ${BK.U} V DC motor karttan ${BK.L} m uzakta (kablo yolun altından geçiyor). 1,5 mm² ile 4 mm² arasında ne fark eder?`,
          given: [`I = ${BK.P} / ${BK.U} = ${fmt(BK.I, 0)} A`, `L = ${BK.L} m, gidiş-dönüş ${2 * BK.L} m`],
          steps: [
            `1,5 mm²: ΔU = 2 × ${BK.L} × ${fmt(BK.I, 0)} / (${K} × 1,5) ≈ ${fmt(BK.d(1.5), 2)} V, yani %${fmt((100 * BK.d(1.5)) / BK.U, 1)}.`,
            `4 mm²: ≈ ${fmt(BK.d(4), 2)} V, yani %${fmt((100 * BK.d(4)) / BK.U, 1)}.`,
            '24 V’ta aynı metre 230 V’takinden çok daha pahalıdır: aynı güçte akım yaklaşık on kat.',
          ],
          result: 'En az 4 mm² çek. İnce kabloda iki kanat farklı hızda kapanır, kart “zorlanma” sanıp kapıyı geri açar.',
        } },
        { checklist: { id: 'cihazlar-kapi', title: 'Bahçe kapısını teslim etmeden önce', items: [
          'Kapı elle, motorsuz, rahat açılıp kapanıyor',
          'Fotoselin önüne el konunca kapanan kapı duruyor ve geri açılıyor',
          'Fotosel kablosu sökülünce kapı kapanmıyor (NC çalışıyor)',
          'Zorlama ayarı yapıldı: engele değince duruyor',
          'Mekanik durdurucular iki uçta da var, kapı raydan çıkamıyor',
          'Elektrik kesikken elle açma anahtarı denendi ve müşteriye gösterildi',
          '30 mA RCD test edildi, PE direk ve motora bağlı',
          'Uyarı levhası ve flaşör yerinde, kumandalar tanıtıldı',
        ] } },
        { box: 'mistake', title: 'Fotoseli köprüleyip “geçici” bırakmak', text: 'Fotosel arıza verince uçları köprülenir, kapı çalışır, kimse geri dönmez. Otomatik kapı çocuğu ve arabayı göremez. Fotosel bozuksa kapıyı elle kullanıma al ve motorun enerjisini kes; parça gelene kadar otomatik çalışmaz.' },
        { box: 'warn', title: 'Yetki', text: 'Motorlu kapı makine güvenliği kurallarına tabidir: çarpma kuvvetinin ölçülmesi, uygunluk belgesi ve bakım defteri kurulumu yapan firmanın işidir. Elektrikçi hattı çeker ve bağlar; kuvvet ayarını ve belgeyi yetkili firma verir.' },
      ],
    },
    {
      id: 'arac-sarji',
      title: 'Elektrikli araç şarj ünitesi',
      blocks: [
        { p: 'Şarj modları, akım hesabı ve ayrı linye gerekçesi **Özel yerler ve sistemler** bölümünde anlatıldı. Burada ünitenin bağlantısı, röle seçimi, otopark kuralları ve devreye alma var. Akılda tutacağın tek cümle: **her bağlantı noktasının kendi devresi ve kendi 30 mA rölesi olur** (IEC 60364-7-722).' },
        { fig: figEv, caption: 'Röle tipi ünitenin içine bağlıdır. İçinde 6 mA DC algılama (RDC-DD, IEC 62955) varsa panoya A tipi, yoksa B tipi 30 mA röle konur. Emin değilsen B tipi güvenli taraftır.' },
        { h: 'Bağlantı uçları' },
        { table: { head: ['Uç', 'Ne', 'Not'], rows: [
          ['L1 (L2, L3)', 'Besleme fazları', 'Tek fazlı ünitede yalnız L1; üç fazlıyı tek fazda çalıştırmak ayar ister'],
          ['N', 'Nötr', '4 kutuplu röleden geçer; tek fazlı araç üç fazlı üniteye takılınca nötr tam akım taşır, kesiti küçültülmez'],
          ['PE', 'Koruma', 'Ünite PE’yi denetler; zayıf PE’de şarj başlatmaz'],
          ['CT ya da sayaç girişi', 'Ev yükünü okur', 'Akım trafosunun yönü ve fazı doğru olmalı'],
          ['Kuru kontak', 'Dışarıdan izin', 'Zaman saati, tarife, site yönetimi'],
          ['Veri', 'Ağ ya da RS485', 'Enerji kablosundan ayrı boruda'],
        ] } },
        { p: `Kesiti çoğu evde uzunluk belirler. ${EV.P / 1000} kW, üç faz, ${EV.L} m hatta akım yalnız ${fmt(EV.I, 1)} A’dir; 2,5 mm² akımı taşır ama düşüm %${fmt(EV.d25, 2)} ile yönetmeliğin %${fmt(LIMP, 1)} sınırını aşar. ${mm(EV.r.A)} mm² ile %${fmt(EV.r.d, 2)}. Şarj saatlerce sürdüğü için kabloyu sınırında kullanma, aynı boruya başka yüklü linye koyma.` },
        { h: 'Bağlama ve devreye alma' },
        { steps: [
          'Sözleşme gücü ve ana sigorta şarjı kaldırıyor mu, hesapla. Yetmiyorsa ünitenin akımını sınırla ya da güç artışı için dağıtım şirketine başvur.',
          'Röle tipini ünitenin **kılavuzundan** belirle; satıcının sözünden değil.',
          'Hattı çek, yalıtım ölç, üniteye bağla. Kablo alttan, rakorla girsin; ünite 1,1–1,3 m yükseklikte, araç çarpmasına karşı korunaklı olsun.',
          'Ünitenin en yüksek akımını kurulum anahtarından ya da uygulamadan **sigortaya göre** ayarla. Fabrika ayarı 32 A olabilir.',
          'Şarj test adaptörüyle (araç benzetimi) çalıştır: PE hatası, CP hatası, röle açması. Adaptör yoksa bu test yapılmamış demektir, rapora yaz.',
          'Araçla 30 dakika şarj et, faz akımlarını ve klemens sıcaklığını ölç.',
        ] },
        { h: 'Otoparklarda kurallar' },
        { p: '27.11.2026 tarihli Bina Yangın Yönetmeliği **1 Ocak 2028’de** yürürlüğe girecek; o güne kadar 2007 tarihli yönetmelik uygulanır. Basına yansıyan bilgiye göre çalışan kapalı otopark ünitelerine uyum için ayrıca süre tanındı. Bugün çizdiğin otopark projesini yeni kurallara göre çiz; süreleri ve ayrıntıyı resmî metinden oku.' },
        { table: { head: ['Yer', 'Yeni yönetmelikteki kural', 'Sana etkisi'], rows: [
          ['Müstakil konut dışındaki yapılar', 'Ev tipi prizden araç şarjı yasak', 'Site otoparkına “şarj prizi” koyma; Mod 3 ünite'],
          ['Araçların asansörle indiği kapalı otopark', 'Şarj sistemi kurulmaz', 'Teklif bile verme'],
          ['Dışa doğrudan açılan kat', 'Ünite sayısı araç kapasitesinin en çok %20’si', 'Pano ve boruyu bu sayıya göre planla'],
          ['Diğer kapalı katlar', 'En çok %10’u', 'Oran yetmiyorsa yönetici itfaiyeye başvurur; sen kendiliğinden aşma'],
        ] } },
        { example: {
          title: 'Site otoparkına kaç ünite?',
          q: `Dışa doğrudan açılan katta ${EV.dis}, bir alt kapalı katta ${EV.ic} araçlık yer var. Yeni kurallara göre her katta en çok kaç ünite olur?`,
          given: ['Açılan kat %20, diğer kapalı kat %10', 'Araç asansörü yok'],
          steps: [`Açılan kat: ${EV.dis} × 0,20 = ${EV.nd}.`, `Alt kat: ${EV.ic} × 0,10 = ${EV.ni}.`, `Toplam ${EV.nd + EV.ni} ünite; hepsi 11 kW çalışırsa ${((EV.nd + EV.ni) * EV.P) / 1000} kW eder.`],
          result: `En çok ${EV.nd} + ${EV.ni} = ${EV.nd + EV.ni} ünite. ${((EV.nd + EV.ni) * EV.P) / 1000} kW bina beslemesine ağır gelir; yük yönetimli sistem ve proje gerekir. Sayımı yaparken yürürlükteki metni esas al.`,
        } },
        { table: { head: ['Belirti', 'Olası neden', 'Kontrol'], rows: [
          ['Ünite kırmızı, araç yokken', 'PE hatası ya da L–N ters', 'PE sürekliliği, polarite'],
          ['Şarj başlıyor, dakikalar sonra kesiliyor', 'Klemens ısınması, düşük gerilim', 'Klemens torku, yükte gerilim'],
          ['Panodaki röle atıyor, ünite hata vermiyor', 'Yanlış röle tipi ya da iki ünite tek rölede', 'Tip ve devre sayısı'],
          ['Ana sigorta akşamları atıyor', 'Yük yönetimi yok ya da akım trafosu ters', 'Ünitenin gösterdiği ev akımını pensle karşılaştır'],
        ] } },
        { box: 'mistake', title: 'Şarj hattını evin 30 mA rölesinin altına almak', text: 'Aracın ürettiği düzgün DC kaçak, yukarıdaki AC ya da A tipi röleyi körleştirebilir; bütün ev korumasız kalır. Şarj linyesi ana şalterden sonra **kendi rölesiyle** ayrılır. Bina girişindeki 300 mA rölenin tipi de projede bu yüke göre seçilir.' },
      ],
    },
    {
      id: 'kapi-otomati',
      title: 'Kapı otomatı ve diyafon bağlantısı',
      blocks: [
        { p: 'Diyafon sistemlerinin türleri **Zayıf akım tesisatı** bölümünde. Burada sahada en çok çağrıldığın iki iş var: kapıyı açmayan otomat ve değiştirilecek daire telefonu. İkisi de 12–24 V’tur; ama trafonun primeri 230 V’tur ve o taraf enerji kesilip doğrulanarak açılır.' },
        { fig: figOtomat, caption: 'Klasik 12 V kapı otomatı. Butonlar paraleldir: hangisine basılırsa trafo gerilimi kilit karşılığının bobinine gider ve dil serbest kalır. Bobin sürekli enerjide durmak için değildir.' },
        { table: { head: ['Tip', 'Enerji verilince', 'Enerji kesilince', 'Nerede'], rows: [
          ['Kilit karşılığı, çalışma akımlı', 'Açılır', 'Kilitli kalır', 'Apartman dış kapısı (içeriden kol açar)'],
          ['Kilit karşılığı, durma akımlı', 'Kilitli durur', 'Açılır', 'Kaçış yolu kapısı, yangın senaryosu olan yer'],
          ['Manyetik kilit', 'Tutar', 'Açılır', 'Cam kapı, ofis; kaçış butonu şart'],
          ['Motorlu kilit', 'Dili çeker', 'Konumunu korur', 'Villa, çok noktalı kapı'],
        ] } },
        { example: {
          title: '“Tıkırdıyor ama açmıyor”',
          q: `${KO.U} V’luk kilit çekerken ${fmt(KO.I, 0)} A istiyor. Trafo ${KO.L} m uzakta, kablo 0,5 mm². Kilide kaç volt ulaşır? 1,5 mm² olsa?`,
          given: [`L = ${KO.L} m`, `I = ${fmt(KO.I, 0)} A`],
          steps: [
            `0,5 mm²: ΔU = 2 × ${KO.L} × ${fmt(KO.I, 0)} / (${K} × 0,5) = ${fmt(KO.d(0.5), 1)} V; kilitte ${fmt(KO.U - KO.d(0.5), 1)} V kalır (%${fmt((100 * KO.d(0.5)) / KO.U, 0)} kayıp).`,
            `1,5 mm²: ${fmt(KO.d(1.5), 1)} V düşer, ${fmt(KO.U - KO.d(1.5), 1)} V kalır.`,
          ],
          result: 'Kilidi değiştirmeden önce **basılıyken** kilit uçlarındaki gerilimi ölç. Düşükse kesiti büyüt, boştaki damarları paralelle ya da trafoyu kapıya yaklaştır.',
        } },
        { h: 'Çok telli diyafonda daire telefonu değiştirme' },
        { steps: [
          'Besleme ünitesinin linyesini kes, doğrula.',
          'Eski telefonun kapağını aç, **sökmeden** fotoğrafla: hangi renk hangi uçta?',
          'Uçların işlevini adıyla yaz: ortak, konuşma, dinleme, zil (çağrı), kapı açma. Numaralar markadan markaya değişir; numaraya değil **işleve** göre eşleştir.',
          'Yeni telefonun şemasında aynı işlevleri bul, damarları tek tek geçir.',
          'Enerji ver: zil, konuşma, dinleme, kapı açma. Dördünü de aşağıda biriyle dene; komşu dairenin zili çalmamalı.',
        ] },
        { table: { head: ['Belirti', 'Nerede ara'], rows: [
          ['Bir dairede zil çalmıyor, ses var', 'O dairenin çağrı teli ya da telefonun zil elemanı'],
          ['Bütün dairelerde ses yok', 'Besleme ünitesi, dış ünite, ortak hat'],
          ['Kapı hiçbir daireden açılmıyor', 'Trafo, kilit bobini, kapı eşiğindeki kopuk kablo'],
          ['Kapı bir daireden açılmıyor', 'O telefonun butonu ve kapı açma teli'],
          ['Kapı sürekli açık, bobin sıcak', 'Takılı kalmış buton; butonları tek tek ayır'],
          ['Uğultu', 'Enerji kablosuyla aynı boru, gevşek ortak hat'],
        ] } },
        { list: [
          'DC çalışan kilit ve manyetik kilitte bobine **ters diyot** bağla; kapanma darbesi elektronik interkomu bozar. AC kilitte diyot takılmaz.',
          'Kapı kanadına geçen kablo her açılışta bükülür: esnek kablo ve kablo hortumu kullan, som damar bir yılda kırılır.',
          'Zil trafosu SELV sınıfında (güvenlik trafosu) olsun; sekonderi başka hiçbir devreyle birleştirme.',
        ] },
        { box: 'warn', title: 'Kaçış kapısı', text: 'Manyetik kilitli kapıda içeriden, elektriğe bağlı olmadan ya da enerjiyi doğrudan kesen bir acil çıkış butonu olmalı; yangın alarmı kilidi bırakmalıdır. Bunun senaryosu projeyle verilir, elektrikçi kendi başına karar vermez.' },
      ],
    },
    {
      id: 'yerden-isitma',
      title: 'Elektrikli yerden ısıtma ve termostat',
      blocks: [
        { p: 'Isıtma matı ya da kablosu bir kez seramiğin altına girer ve bir daha görülmez. Bu işin sanatı bağlantıda değil **ölçümdedir:** serilmeden önce, serildikten sonra, kapandıktan sonra. Üç ölçümü yazılı olmayan mat garantisizdir.' },
        { fig: figYerden, caption: 'Tipik kesit: ince mat seramik yapıştırıcısının içindedir. Sensör, iki ısıtma telinin ortasına, ucu kapalı boru içinde konur; bozulunca seramik kırmadan çekilip değiştirilir. Termostat zemini bu sensörden okur.' },
        { table: { head: ['Karar', 'Yaygın değer', 'Neden'], rows: [
          ['Güç yoğunluğu', '100–160 W/m²', 'Ek ısıtma 100–120, ana ısıtma ve banyo 150 civarı'],
          ['Döşenen alan', 'Mobilya ve sabit eşya altı hariç', 'Üstü kapanan yerde ısı birikir, kablo yanar'],
          ['Zemin sıcaklık sınırı', 'Parke altında 27–28 °C, seramikte üreticinin değeri', 'Parke çatlar; termostattan sınırlanır'],
          ['Koruma', 'Ayrı linye, 30 mA RCD', 'Isıtıcının metal örgüsü PE’ye bağlıdır, delinirse röle açar'],
          ['Termostat akımı', 'Çoğunda en çok 16 A', 'Üstünde kontaktör ve ikinci devre'],
        ] } },
        { example: {
          title: 'Mat doğru mu?',
          q: `Banyonun boş alanı ${YI.m2} m², mat ${YI.w} W/m². Güç, akım ve ölçmen gereken direnç nedir?`,
          given: ['U = 230 V', 'Etikette tolerans %−5 / %+10'],
          steps: [
            `P = ${YI.m2} × ${YI.w} = ${YI.P} W.`,
            `I = ${YI.P} / 230 ≈ ${fmt(YI.I, 1)} A; termostat ve 2,5 mm² linye rahat.`,
            `R = U² / P = 230² / ${YI.P} ≈ ${fmt(YI.R, 1)} Ω. Tolerans: ${fmt(YI.lo, 1)}–${fmt(YI.hi, 1)} Ω.`,
          ],
          result: `${fmt(YI.lo, 0)}–${fmt(YI.hi, 0)} Ω dışındaysa serme. Yarısı kadar okuyorsan yanlış mat gelmiş ya da iki mat paralel ölçülüyordur; sonsuz okuyorsan tel kopuktur.`,
        } },
        { calc: { title: 'Isıtma matı: güç, akım, direnç', inputs: [
          { k: 'm', label: 'Isıtılan net alan', v: YI.m2, unit: 'm²' },
          { k: 'w', label: 'Güç yoğunluğu', v: YI.w, options: [[100, '100 W/m²'], [120, '120 W/m²'], [150, '150 W/m²'], [160, '160 W/m²']] },
        ], out: (v) => {
          if (!(v.m > 0)) return 'Isıtılan net alanı gir.';
          const P = v.m * v.w;
          const I = P / U;
          const R = (U * U) / P;
          return `Güç ≈ **${fmt(P, 0)} W**, akım ≈ **${fmt(I, 1)} A**, beklenen direnç ≈ **${fmt(R, 1)} Ω** (${fmt(R * 0.95, 1)}–${fmt(R * 1.1, 1)} Ω). ${I > 16 ? 'Tek termostat (16 A) yetmez: kontaktör kullan ve alanı böl.' : I > 13 ? '16 A termostatın sınırına yakın; alanı ikiye bölmeyi düşün.' : 'Tek termostat ve tek linye yeterli.'}`;
        } } },
        { h: 'Serme ve bağlama' },
        { steps: [
          'Kutudan çıkar çıkmaz ölç: ısıtıcı direnci, ısıtıcı–örgü yalıtımı (kılavuzdaki gerilimle, çoğunda 500 V), sensör direnci. Etiketle karşılaştır, yaz.',
          'Zemini temizle, toz al. Yerleşimi zemine çiz: klozet, dolap, küvet altına gelmesin.',
          'Matı ser. Dönüşte **yalnız fileyi kes, teli asla.** Teller birbirine değmez, üst üste binmez.',
          'Soğuk uç (bağlantı eki) seramiğin altında kalabilir ama boruya sokulmaz, bükülmez.',
          'Sensör borusunu iki telin ortasına, ucu tapalı yerleştir; termostat kutusuna kadar tek parça çık.',
          'İkinci ölçüm. Fotoğraf çek, metreyle.',
          'Seramik döşenir. Usta mala ile teli çizmesin diye başında dur. Kaplama bitince üçüncü ölçüm.',
          'Termostatı bağla: L, N besleme; L’, N’ mat; örgü ve PE birlikte; sensör iki uçlu, kutupsuz.',
          'Yapıştırıcı tam kuruyana kadar **çalıştırma** (üreticinin süresi; çoğu üründe günlerle, şapta haftalarla ölçülür). Sonra günde birkaç derece artır.',
        ] },
        { checklist: { id: 'cihazlar-yerden-isitma', title: 'Seramikçi başlamadan önce', items: [
          'Mat direnci etiketteki aralıkta, iki ölçüm yazıldı',
          'Yalıtım ölçüldü, değer yazıldı',
          'Sensör borusu boş kaydırmayla denendi, ucu kapalı',
          'Isıtıcı teller değmiyor, kesilmiş tel yok',
          'Mobilya ve sabit eşya altı boş bırakıldı',
          'Metreyle fotoğraf çekildi, plan çizildi',
          'Seramik ustasına telin yeri gösterildi',
        ] } },
        { table: { head: ['Belirti', 'Olası neden', 'Kontrol'], rows: [
          ['Hiç ısınmıyor', 'Tel kopuk ya da termostat', 'Mat direnci: sonsuzsa tel kopuk'],
          ['RCD atıyor', 'Tel–örgü teması, ıslak soğuk uç', 'Matı termostattan ayır, yalıtım ölç'],
          ['Termostat “sensör” hatası', 'Sensör kopuk', 'Direnci tabloyla karşılaştır, borudan yenisini sür'],
          ['Bir bölge soğuk', 'İki mattan biri bağlı değil', 'Matları ayrı ayrı ölç'],
          ['Hiç kapanmıyor', 'Yanlış sensör tipi seçili, röle yapışık', 'Menüdeki sensör değeri, çıkış gerilimi'],
        ] } },
        { box: 'mistake', title: 'Matı kısaltmak', text: 'Teli kesip kısaltmak direnci düşürür, metre başına gücü artırır; mat aşırı ısınır. Alan küçükse küçük mat alınır. Boyu uzun gelirse artan kısım boş alana serilir, kesilmez, rulo hâlinde dolabın altına saklanmaz.' },
        { box: 'tip', title: 'Kopan tel onarılır mı?', text: 'Seramik altında kopan tel özel ölçü cihazıyla bulunup üreticinin ek takımıyla onarılabilir; bir-iki seramik kırılır. Bu yüzden müşteriye üç beş yedek seramik saklatırsın.' },
      ],
    },
    {
      id: 'regulator-ups',
      title: 'Regülatör ve UPS bağlantısı',
      blocks: [
        { p: 'Köy evinde lamba kararır, buzdolabı kalkmaz: müşteri regülatör ister. Regülatör gerilimi düzeltir ama **gücü yaratmaz**; giriş gerilimi düştükçe şebekeden daha çok akım çeker. UPS türleri ve akü süresi **Özel yerler ve sistemler** bölümünde; burada ikisinin tesisata bağlanmasına bakıyoruz.' },
        { fig: figReg, caption: 'Regülatörün bypass’lı bağlantısı. 1: ev regülatörden beslenir, 0: kapalı, 2: regülatör arızasında ya da bakımında şebeke doğrudan. Şalter iki yolu asla aynı anda kapatmaz. PE kesilmeden geçer (çizilmedi).' },
        { example: {
          title: 'Regülatörün giriş kablosu',
          q: `${RG.S / 1000} kVA tek fazlı regülatör. Şebeke geceleri ${RG.Umin} V’a düşüyor. Tam yükte giriş ve çıkış akımı nedir (kayıplar hariç)?`,
          given: [`S = ${RG.S} VA`, `Çıkış 230 V, giriş en düşük ${RG.Umin} V`],
          steps: [
            `Çıkış: ${RG.S} / 230 ≈ ${fmt(RG.In, 1)} A.`,
            `Giriş: aynı güç, düşük gerilim: ${RG.S} / ${RG.Umin} ≈ ${fmt(RG.Ig, 1)} A.`,
            `Fark %${fmt((RG.Ig / RG.In - 1) * 100, 0)}. Kablo ve sigorta **giriş** akımına göre seçilir.`,
          ],
          result: `Giriş kolu ${fmt(RG.Ig, 0)} A’e göre. Bu akım zaten zayıf olan hattın gerilimini daha da düşürür; önce kolon kesitini ve dağıtım şirketinin sorumluluğundaki gerilimi araştır.`,
        } },
        { table: { head: ['Tip', 'Nasıl düzeltir', 'Hız', 'Uygun yer'], rows: [
          ['Servo motorlu', 'Fırça trafonun üstünde gezer', 'Yavaş (saniyeler)', 'Ev, dükkân; hassas çıkış'],
          ['Röleli (kademeli)', 'Trafo uçlarını röleyle değiştirir', 'Hızlı, basamaklı', 'Buzdolabı, klima'],
          ['Statik (tristörlü)', 'Yarı iletken anahtarlar', 'Çok hızlı', 'Elektronik, sanayi'],
          ['UPS, line-interactive', 'Küçük düzeltme + akü', 'Birkaç ms', 'Kombi, bilgisayar'],
        ] } },
        { h: 'Bağlama sırası' },
        { steps: [
          'Sorunu ölç: günün farklı saatlerinde ve yük altında, sayaç çıkışında ve panoda. Sayaçta 230 V, panoda 205 V ise sorun şebeke değil **senin hattındır**; regülatör değil kablo gerekir.',
          'Regülatörün yeri kuru, havadar, zeminden yüksek olsun; ısınır ve ses yapar. Üstüne eşya konmaz.',
          'Bypass şalteri, giriş sigortası ve çıkış sigortası küçük bir panoda toplansın. Çıkışta 30 mA RCD kalsın.',
          'Giriş L-N, çıkış L-N uçlarını karıştırma: çıkıştan beslenen regülatör gerilimi düzeltmez, ters işler.',
          'Yükü sırayla al. Motorlu yükün kalkışı için regülatörün gücünde pay olsun.',
          'Çıkışı boşta ve yükte ölç; bypass konumunu da dene, konumları etiketle.',
        ] },
        { h: 'UPS’i tesisata bağlarken' },
        { list: [
          '**Fişli küçük UPS:** duvar prizine takılır, cihaz UPS’e. Çıkışını duvar prizine geri vermek (erkek-erkek kablo) yasaktır.',
          '**Sabit bağlı UPS:** giriş, bypass ve çıkış ayrı sigortalıdır. Çıkışı yalnız kendi panosuna gider; o panonun nötrü şebeke panosunun nötr barasıyla rastgele birleştirilmez.',
          '**Etiket:** UPS’ten beslenen her priz ve pano “UPS” yazısı taşır. Şebekeyi kesmek bu devreyi gerilimsiz yapmaz.',
          '**Regülatör + UPS** birlikteyse sıra şebeke → regülatör → UPS’tir; yavaş servo regülatörün aramasını line-interactive UPS kesinti sanıp aküye geçebilir.',
        ] },
        { table: { head: ['Belirti', 'Olası neden', 'Kontrol'], rows: [
          ['Regülatör sürekli tıkırdıyor', 'Giriş, kademe sınırında gidip geliyor', 'Giriş gerilimini kaydet, histerezis ayarı'],
          ['Çıkış 230 V, lambalar yine kısılıyor', 'Regülatörden sonraki ek ya da kablo', 'Yükte adım adım gerilim ölç'],
          ['Yükte sigorta atıyor', 'Giriş akımı hesaplanmamış', 'Düşük girişte pensle ölç'],
          ['UPS kesintide ötüyor ve kapanıyor', 'Akü ömrü bitmiş ya da aşırı yük', 'Yükü yarıya indirip tekrarla'],
          ['Gerilim bir anda 300 V’a çıkıyor', 'Üç fazlı binada nötr kopması', '**Ana şalteri indir**, dağıtım şirketini ya da yetkiliyi çağır'],
        ] } },
        { box: 'warn', title: 'Regülatör nötr kopmasını düzeltmez', text: 'Bir dairede 280–300 V, komşuda 140 V varsa bu regülatör işi değildir; ortak nötr kopmuştur (bkz. **Arıza bulma ve onarım**). Bu durumda cihaz takıp beklemek yangındır. Önlem, panoya aşırı-düşük gerilim rölesi koymaktır.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Yol hep aynı: etiketten akım, akımdan sigorta, sigortadan kesit, sonra gerilim düşümü, RCD tipi ve ayırma noktası.',
          `Ocakta köprüyü şemaya göre kur. Tek fazda ${fmt(OC.P / 1000, 1)} kW ≈ ${fmt(OC.I1, 0)} A. İki faz bağlıyorsan L1–L2 arasında 400 V ölç; aynı faz iki kez girerse nötr yanar.`,
          'Su ısıtıcı ayrı linye, 30 mA RCD ve iki kutuplu şalter ister; önce su, sonra elektrik. 3,6 kW’ın üstü prize takılmaz.',
          'Kombide L ile N ve toprak doğru olmalı; TA uçları gerilimsizdir, köprü sökülür, dışarıdan gerilim verilmez.',
          'Klimada ara kablo tek parça ve numara numaraya bağlanır; 3 numara haberleşmedir.',
          'Isıtıcılı makineler ayrı linye; kaçakları toplanır, bir röleye doldurma. Bacalı cihaz varken davlumbaz karbonmonoksiti geri çekebilir.',
          `Pompada susuz çalışma koruması şart. Uzun kabloda kesiti düşüm belirler: motor devresinde yönetmelik sınırı %${LIMM}.`,
          'Panjur motorunun iki yön ucuna aynı anda faz verilmez; iki motor doğrudan paralel bağlanmaz. Kapıda fotosel ve stop NC’dir, köprülenip bırakılmaz.',
          'Her şarj noktasına kendi devresi ve 30 mA rölesi: 6 mA DC algılama varsa A tipi, yoksa B tipi.',
          'Isıtma matı üç kez ölçülür, teli kesilmez, sensör boru içindedir. Regülatörün kablosu en düşük giriş gerilimindeki akıma göre seçilir.',
        ] },
        { check: [
          { q: 'Ocağı iki fazla bağladın, L1–L2 arasında 0 V ölçtün. Ne anlama gelir?', a: `İki damar aynı fazdandır. Nötrde iki modülün akımı toplanır (${fmt(OC.I1, 0)} A) ve ince nötr aşırı ısınır. Ya gerçek iki faz bağlanır ya da kalın kabloyla tek faz köprüsü kurulur.` },
          { q: `Kışın ${AS.Tg} °C suyu 40 °C’ye çıkarıp 8 L/dk akıtmak için kaç kW gerekir?`, a: `${fmt(CW, 0)} W × 8 × ${40 - AS.Tg} ≈ ${fmt(AS.P8 / 1000, 1)} kW. Tek fazlı evde bu güç alınamaz.` },
          { q: 'Kombi yanıyor ve birkaç saniye sonra hata verip sönüyor. Elektrikçi olarak ilk ölçümün?', a: 'Besleme polaritesi (L ile N yerinde mi) ve PE sürekliliği. Alev algılaması bunlara bağlıdır; ikisi de doğruysa iş servisindir.' },
          { q: 'Klima “haberleşme hatası” veriyor. Neye bakarsın?', a: 'İç ve dış ünitede 1-2-3 numaralı damarların aynı numarada olup olmadığına, ara kabloda ek bulunup bulunmadığına ve 3 numaralı damarın sürekliliğine.' },
          { q: 'Işık sönünce banyo aspiratörü de hemen duruyor, oysa gecikmeli tip. Neden?', a: 'Sürekli faz (L) ucu bağlı değildir ya da anahtarlı fazla aynı noktadan alınmıştır. Zamanlayıcı ışık sönünce beslemesiz kalır.' },
          { q: 'Dalgıç pompada kesiti neden akımdan değil düşümden seçersin?', a: 'Kuyu kablosu uzundur. Akımı taşıyan ince kablo uçta gerilimi düşürür; kalkışta akım dört beş kat olduğu için pompa kalkamaz.' },
          { q: 'İki panjur motorunu tek anahtara paralel bağladın. Ne görürsün?', a: 'Biri limitte durunca diğerinin boş ucundaki gerilim onu ters yöne sürer; motorlar titrer, limitler kaçar, biri yanar. Ayırma rölesi gerekir.' },
          { q: 'Isıtma matının direnci seramikten sonra sonsuz çıktı. Seramikten önceki ölçüm normaldi. Ne biliyorsun?', a: 'Tel döşeme sırasında kopmuştur. Yazılı üç ölçüm sorumluluğu ve zamanı gösterir; yer bulma cihazıyla onarım ya da değişim gerekir.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: `${fmt(OC.P / 1000, 1)} kW’lık ocak 230 V tek faza köprülü bağlanacak. Akım yaklaşık kaç amperdir?`, o: [`${fmt(OC.P / (SQ3 * UL), 1)} A`, `${fmt(OC.P / UL, 1)} A`, `${fmt(OC.I1, 1)} A`, `${fmt(OC.I2, 1)} A`], a: 2, why: `I = ${OC.P} / 230 ≈ ${fmt(OC.I1, 1)} A. İlk şık üç faz formülünü, ikinci şık 400 V’u, son şık gücün yarısını kullanmıştır.` },
    { q: 'Ocak iki faz + nötr bağlanıyor. Bağlantının doğru olduğunu gösteren ölçüm hangisidir?', o: ['L1–L2 arası 400 V, her faz ile N arası 230 V', 'L1–L2 arası 230 V, her faz ile N arası 230 V', 'L1–L2 arası 0 V, her faz ile N arası 230 V', 'L1–L2 arası 400 V, her faz ile N arası 115 V'], a: 0, why: 'İki farklı faz arasında 400 V olur. 0 V ise iki damar aynı fazdandır ve nötr iki modülün akımını birden taşır.' },
    { q: 'Köprülü ocak klemensinde nötr takılmadan iki faza enerji verildi. En olası sonuç?', o: ['Modüller yarım gerilimde kalır, ocak yavaş ama güvenle ısınır', 'Kaçak akım rölesi dengesizliği görür ve ocağı hemen kapatır', 'Devre tamamlanmadığı için hiçbir göz çalışmaz, zarar olmaz', 'Modüller 400 V’a seri kalır, biri aşırı gerilimle bozulur'], a: 3, why: 'Nötr yoksa iki modülün ortak noktası havada kalır, 400 V yüke göre paylaşılır. RCD’de fark akımı oluşmadığı için röle açmaz.' },
    { q: `Kışın ${AS.Tg} °C suyu ${fmt(AS.P / 1000, 1)} kW’lık ani ısıtıcıdan ${AS.q} L/dk geçiriyorsun. Çıkış yaklaşık kaç derecedir?`, o: [`${fmt(AS.dT, 0)} °C`, `${fmt(AS.Tg + AS.dT, 0)} °C`, `${fmt(AS.Tg + AS.dT / 2, 0)} °C`, `${fmt(AS.Tg + AS.dT * 1.73, 0)} °C`], a: 1, why: `Isınma ${AS.P} / (${fmt(CW, 1)} × ${AS.q}) ≈ ${fmt(AS.dT, 0)} °C; giriş sıcaklığı eklenir. İlk şık yalnız ısınmayı vermiş, son şık gereksiz √3 kullanmıştır.` },
    { q: 'Yeni takılan termosifonda ilk enerji ne zaman verilir?', o: ['Kablo bağlanınca, su dolarken ısınsın diye', 'Emniyet ventili takılmadan önce, deneme için', 'Kazan dolup sıcak musluktan havasız su gelince', 'Termostat en yükseğe alınıp on dakika beklenince'], a: 2, why: 'Susuz rezistans saniyeler içinde yanar. Su akışı havasız olunca kazan doludur; emniyet ventili de takılı olmalıdır.' },
    { q: 'Kombinin TA (oda termostatı) uçlarına ne bağlanır?', o: ['Termostatın gerilimsiz kontağı', 'Termostattan geçen 230 V’luk faz', 'Termostatın 12 V adaptör çıkışı', 'Kombi pompasının nötr damarı'], a: 0, why: 'TA kuru kontak girişidir; kart kendi küçük gerilimini okur. Dışarıdan verilen gerilim kartı yakar. Farklı giriş isteyen model kılavuzunda açıkça yazar.' },
    { q: 'Kombi brülörü yanıyor, birkaç saniye sonra hata verip duruyor. Elektrik tarafında ilk bakılacak iki şey nedir?', o: ['Sigorta eğrisi ve kablo rengi', 'Termostat pili ve oda sıcaklığı', 'Radyatör vanaları ve su basıncı', 'Besleme polaritesi ve toprak sürekliliği'], a: 3, why: 'Çoğu kombi alevi iyonlaşma akımıyla algılar; faz-nötr ters ya da toprak kopuksa akım okunamaz.' },
    { q: 'Split klimada iç ve dış ünite arasındaki 3 numaralı (S) damarın görevi nedir?', o: ['Dış ünitenin yedek fazı', 'İki ünite arasındaki haberleşme', 'Kondansatörün boşaltma hattı', 'Su sensörünün toprağı'], a: 1, why: 'S damarı veri taşır. 2 ile 3 yer değiştirirse ya da ek gevşerse iç ünite çalışır, dış ünite haberleşme hatası verir.' },
    { q: `Bir 30 mA rölenin altındaki cihazların sürekli kaçağı toplam ${fmt(KCt, 1)} mA. En doğru değerlendirme?`, o: ['Toplam 30 mA’in altında, sorun yok', 'Röleyi 100 mA ile değiştirmek gerekir', 'Röle AC tipiyle değiştirilirse düzelir', 'Payı az; cihazlar iki röleye bölünür'], a: 3, why: `Röle anma değerinin yarısından sonra açabilir; alışkanlık sürekli kaçağı %30’un (${fmt(KCs, 0)} mA) altında tutmaktır. Eşiği büyütmek insan korumasını kaldırır.` },
    { q: 'Zaman gecikmeli banyo aspiratörüne kaç aktif uç gider ve hangileri?', o: ['İki: yalnız anahtarlı faz ve nötr', 'İki: yalnız sürekli faz ve nötr', 'Üç: sürekli faz, anahtarlı faz ve nötr', 'Dört: iki ayrı faz ve iki ayrı nötr'], a: 2, why: 'Anahtarlı faz “başla-bitir” haberini verir; ışık sönünce motorun dönmesi için sürekli faz gerekir. Metal gövdede PE ayrıca bağlanır.' },
    { q: `Dalgıç pompa ${DP.L} m uzakta, ${fmt(DP.I, 1)} A çekiyor (cos φ ${fmt(DP.cos, 1)}). 2,5 mm² bakırda düşüm %${fmt(DP.d(2.5), 1)} çıktı. Ne yaparsın?`, o: [`Motor sınırı %${LIMM}’ü aştığı için 4 mm² seçerim`, 'Akım 24 A’in altında olduğu için 2,5 mm² bırakırım', 'Kalkışı kolaylaştırmak için sigortayı büyütürüm', 'Düşüm %5’in altında olduğu için 2,5 mm² bırakırım'], a: 0, why: `Yönetmelik motor devresinde %${LIMM} ister; 4 mm² ile %${fmt(DP.d(4), 1)}. %5 standardın bilgi ekindeki değerdir ve kalkışta düşüm birkaç katına çıkar.` },
    { q: 'Üst depoyu dolduran pompada kablolu şamandıra kullanılıyor. Kontak ne zaman kapanmalı?', o: ['Depo dolunca', 'Depodaki seviye düşünce', 'Pompa susuz kalınca', 'Basınç üst sınıra gelince'], a: 1, why: 'Doldurma işinde su azalınca pompa çalışır. Boşaltma (drenaj) işinde tersi: seviye yükselince. Üç damarlı şamandıranın iki ayrı kontağı bu iki iş içindir.' },
    { q: 'Panjur motoru ters yöne gidiyor. Doğru düzeltme hangisidir?', o: ['Faz ile nötrü yer değiştirmek', 'Kondansatörün uçlarını çevirmek', 'İki yön damarını yer değiştirmek', 'Limit vidalarını sonuna kadar çevirmek'], a: 2, why: 'Yönü, fazın hangi yön ucuna verildiği belirler. Faz-nötr değişimi yönü çevirmez, yalnız nötrü anahtarlamış olursun ve motor dururken canlı kalır. Limitler yönü değil duruş noktasını ayarlar.' },
    { q: 'Bahçe kapısında fotosel çıkışı neden normalde kapalı (NC) kontaktır?', o: ['Kablo koparsa kapı kapanmasın diye', 'Fotosel beklemede daha az akım çeksin diye', 'Start butonuyla aynı uca bağlanabilsin diye', 'Gece karanlıkta daha hızlı algılasın diye'], a: 0, why: 'NC devrede kopukluk “engel var” ile aynı görünür; sistem arızada güvenli tarafa düşer. NO olsaydı kopuk kablo fark edilmezdi.' },
    { q: 'Şarj ünitesinin kılavuzunda DC kaçak algılama hakkında hiçbir bilgi yok. Panoya hangi röle konur?', o: ['AC tipi 30 mA', 'A tipi 300 mA', 'A tipi 30 mA', 'B tipi 30 mA'], a: 3, why: '6 mA DC algılama (RDC-DD) olduğu bilinmiyorsa düzgün DC kaçağı da gören B tipi gerekir. A tipi ancak ünitede bu algılama varsa yeter.' },
    { q: `${KO.U} V, ${fmt(KO.I, 0)} A çeken kapı otomatı trafodan ${KO.L} m uzakta, kablo 0,5 mm². Kilide ulaşan gerilim yaklaşık kaç volttur?`, o: [`${fmt(KO.U - KO.d(0.5) / 2, 1)} V`, `${fmt(KO.U - KO.d(0.5), 1)} V`, `${fmt(KO.U - KO.d(1.5), 1)} V`, `${fmt(KO.U - KO.d(0.5) * 2, 1)} V`], a: 1, why: `ΔU = 2 × ${KO.L} × ${fmt(KO.I, 0)} / (${K} × 0,5) = ${fmt(KO.d(0.5), 1)} V. İlk şık dönüş telini unutmuş, son şık gidiş-dönüşü iki kez saymıştır.` },
    { q: `${YI.P} W, 230 V ısıtma matını sermeden önce ölçüyorsun. Beklediğin direnç yaklaşık nedir?`, o: [`${fmt(YI.I, 1)} Ω`, `${fmt(YI.R / 2, 1)} Ω`, `${fmt(YI.R, 1)} Ω`, `${fmt((UL * UL) / YI.P, 1)} Ω`], a: 2, why: `R = U² / P = 230² / ${YI.P} ≈ ${fmt(YI.R, 1)} Ω. İlk şık akımı, son şık 400 V’u kullanmıştır; yarısı ise iki matın paralel bağlandığını gösterir.` },
    { q: `${RG.S / 1000} kVA regülatörün girişinde şebeke ${RG.Umin} V’a düşüyor. Giriş kablosu ve sigortası hangi akıma göre seçilir?`, o: [`Yaklaşık ${fmt(RG.Ig, 0)} A`, `Yaklaşık ${fmt(RG.In, 0)} A`, `Yaklaşık ${fmt(RG.S / UL, 0)} A`, `Yaklaşık ${fmt((RG.In * RG.Umin) / U, 0)} A`], a: 0, why: `Güç aynı kalır, gerilim düşünce akım artar: ${RG.S} / ${RG.Umin} ≈ ${fmt(RG.Ig, 0)} A. 230 V’a göre seçilen kablo en kötü saatte aşırı yüklenir.` },
  ],
};
