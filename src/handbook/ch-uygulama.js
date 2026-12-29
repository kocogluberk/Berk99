// Elektrikçinin El Kitabı — İş başında: adım adım uygulamalar
import { svg, wire, dot, text, small, arrow, box, term, rcd } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const sum = (a) => a.reduce((s, x) => s + x, 0);

// ---------------------------------------------------------------- hesaplanan değerler
const U = 230;
const K = 56; // bakır iletkenlik, m/(Ω·mm²)
const LIM = 1.5; // yönetmelik: aydınlatma ve priz devresi gerilim düşümü sınırı (%)
const LIMSTD = 5; // TS HD 60364-5-52 bilgi eki: aydınlatma dışı devreler (%)
const dU = (L, P, A) => (200 * L * P) / (K * A * U * U); // tek faz, cos φ = 1 (%)
const Lmax = (lim, P, A) => (lim * K * A * U * U) / (200 * P); // tek yön (m)

// Avize: asma elemanı hesabı
const AV = { kg: 14, n: 8, w: 7, k: 5, min: 10, celik: 1500, kelebek: 300 };
AV.test = Math.max(AV.min, AV.kg * AV.k);
AV.N = AV.test * 9.81;
AV.P = AV.n * AV.w;

// Yeni linye: bulaşık makinesi
const YL = { P: 2100, L: 18, A: 2.5, In: 16, Iz: 24 };
YL.I = YL.P / U;
YL.dU = dU(YL.L, YL.P, YL.A);
YL.dUtam = (200 * YL.L * YL.In) / (K * YL.A * U);
YL.dU4 = (200 * YL.L * YL.In) / (K * 4 * U);

// Hasar yerini dirençten bulma (L–PE teması, iki uçtan ölçüm)
const HY = { L: 24, A: 2.5, x: 9, Rf: 0.05 };
HY.RA = Math.round(1000 * ((2 * HY.x) / (K * HY.A) + HY.Rf)) / 1000;
HY.RB = Math.round(1000 * ((2 * (HY.L - HY.x)) / (K * HY.A) + HY.Rf)) / 1000;
const hasarX = (L, A, RA, RB) => L / 2 + (A * K * (RA - RB)) / 4;
HY.xb = hasarX(HY.L, HY.A, HY.RA, HY.RB);

// Kanalla yeni priz
const KN = { L1: 14, L2: 6, P: 2300, A: 2.5, sorti: 5, maxSorti: 7 };
KN.L = KN.L1 + KN.L2;
KN.dU = dU(KN.L, KN.P, KN.A);
KN.I = KN.P / U;
// kanal doluluğu: iç ölçü (mm) ve kablo dış çapı (mm) yaklaşık
const kanal = [
  ['16 × 16 mm', 13.5, 13.5],
  ['25 × 16 mm', 22, 13.5],
  ['25 × 25 mm', 22, 22],
  ['40 × 25 mm', 37, 22],
];
const D = { nym25: 9.7, nym15: 8.8, tek25: 3.6 };
const alan = (d) => (Math.PI * d * d) / 4;
const DOL = 45; // % doluluk alışkanlığı
const dol = (a, b, d, n) => (100 * n * alan(d)) / (a * b);
const dolHucre = (a, b, d, n) => {
  const p = dol(a, b, d, n);
  return p > DOL ? `%${fmt(p, 0)} (dar)` : `%${fmt(p, 0)}`;
};

// Geçici enerji: tadilat sırasındaki yükler
const GE = { kanalM: 2000, supurge: 1200, isik: 200, kirici: 1500 };
GE.h1 = GE.kanalM + GE.supurge + GE.isik;
GE.I1 = GE.h1 / U;
GE.hep = GE.h1 + GE.kirici;
GE.Ihep = GE.hep / U;

// Eski ev yenileme takvimi: [iş, başlangıç günü, süre, kim]
const TK = [
  ['Keşif, plan, malzeme', 0, 3, 'elektrikçi'],
  ['Geçici pano, söküm', 3, 1, 'elektrikçi'],
  ['Kanal, boru, kutu', 4, 4, 'elektrikçi'],
  ['Kontrol, fotoğraf', 8, 1, 'elektrikçi'],
  ['Sıva', 9, 2, 'sıvacı'],
  ['Kuruma', 11, 5, '—'],
  ['Kablo çekme', 16, 2, 'elektrikçi'],
  ['Boya', 18, 3, 'boyacı'],
  ['Anahtar, priz, pano', 21, 2, 'elektrikçi'],
  ['Test, teslim', 23, 1, 'elektrikçi'],
];
const TKson = Math.max(...TK.map(([, b, s]) => b + s));
const TKel = sum(TK.filter(([, , , k]) => k === 'elektrikçi').map(([, , s]) => s));

// Seyyar kablo
const SK = { P: 2300, L: 50 };
SK.d15 = dU(SK.L, SK.P, 1.5);
SK.v15 = (SK.d15 / 100) * U;
SK.d25 = dU(SK.L, SK.P, 2.5);
SK.v25 = (SK.d25 / 100) * U;
const seyLim = 3;
const seyL = (P, A) => Math.floor(Lmax(seyLim, P, A));

// ---------------------------------------------------------------- şekil yardımcıları
/** Otomatik sigorta (önden görünüş): kol yukarıda = açık devre değil, enerjili */
const sig = (x, y, lbl, on, extra = '') =>
  `<rect class="sk-s" x="${x}" y="${y}" width="28" height="46" rx="3"/><rect class="${on ? 'hb-zone' : 'hb-fill'}" x="${x + 8}" y="${on ? y + 9 : y + 25}" width="12" height="13" rx="2"/><rect class="sk-s" x="${x + 8}" y="${on ? y + 9 : y + 25}" width="12" height="13" rx="2"/>${small(x + 14, y - 5, lbl)}${extra}`;
/** Ölçü aleti (yuvarlak V) */
const vm = (x, y) => `<circle class="sk-s" cx="${x}" cy="${y}" r="10"/>${text(x, y + 4, 'V')}`;
/** Yuvarlatılmış panel çerçevesi ve başlığı */
const panel = (x, y, w, h, t) => `<rect class="sk-s hb-dash" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>${text(x + w / 2, y - 6, t)}`;
const cross = (x, y, r = 7) => `<path class="fig-ref" style="stroke-dasharray:none;stroke-width:2.4" d="M${x - r} ${y - r} L${x + r} ${y + r} M${x - r} ${y + r} L${x + r} ${y - r}"/>`;
const tick = (x, y) => `<path class="sk-s" style="stroke-width:2.4" d="M${x - 7} ${y} L${x - 2} ${y + 6} L${x + 8} ${y - 7}"/>`;

// 1) Aynı kutuda iki linye
const figIki = svg(
  `${panel(16, 34, 104, 150, 'pano')}
  ${sig(34, 62, 'A', false)}${sig(76, 62, 'B', true)}
  ${small(48, 122, '0')}${small(90, 122, 'I')}
  ${small(68, 150, 'A indirildi')}${small(68, 163, 'B unutuldu')}
  ${panel(272, 34, 150, 176, 'buat ya da kasa')}
  <rect class="hb-danger" x="280" y="124" width="134" height="40" rx="4"/>
  ${wire('L1', [[120, 62], [340, 62]])}${wire('N', [[120, 84], [340, 84]])}
  ${wire('L1', [[120, 136], [340, 136]])}${wire('N', [[120, 154], [340, 154]])}
  ${wire('PE', [[120, 190], [340, 190]])}
  ${term(340, 62)}${term(340, 84)}${term(340, 136)}${term(340, 154)}${term(340, 190)}
  ${small(196, 57, 'L (linye A)')}${small(196, 79, 'N (linye A)')}${small(196, 131, 'L (linye B)')}${small(196, 149, 'N (linye B)')}${small(196, 185, 'PE')}
  ${small(352, 76, '0 V', 'start')}${text(352, 148, '230 V', 'start')}
  ${small(347, 226, 'her çift ayrı ayrı ölçülür')}`,
  440,
  236,
);

// 2) Priz: önden ve arkadan
const figPriz = svg(
  `${text(96, 22, 'önden')}${text(320, 22, 'arkadan (kutu tarafı)')}
  <rect class="sk-s" x="36" y="34" width="120" height="120" rx="8"/><circle class="sk-s" cx="96" cy="94" r="44"/>
  <circle class="sk-s" cx="78" cy="94" r="5"/><circle class="sk-s" cx="114" cy="94" r="5"/>
  <rect class="hb-fill" x="90" y="50" width="12" height="9"/><rect class="sk-s" x="90" y="50" width="12" height="9"/><rect class="hb-fill" x="90" y="129" width="12" height="9"/><rect class="sk-s" x="90" y="129" width="12" height="9"/>
  ${small(78, 112, 'N')}${small(114, 112, 'L')}${small(96, 168, 'toprak yayları üstte ve altta')}
  <rect class="sk-s" x="250" y="34" width="140" height="84" rx="8"/>
  ${term(276, 92)}${term(320, 92)}${term(364, 92)}
  ${text(276, 78, 'L')}${text(320, 78, 'PE')}${text(364, 78, 'N')}
  ${wire('L1', [[276, 96], [276, 150], [296, 178], [296, 206]])}
  ${wire('N', [[364, 96], [364, 150], [344, 178], [344, 206]])}
  ${wire('PE', [[320, 96], [320, 128], [304, 136], [336, 146], [304, 156], [320, 166], [320, 206]])}
  ${small(320, 220, 'duvardan gelen kablo')}
  ${small(392, 140, 'PE kıvrımlı:', 'start')}${small(392, 152, 'en uzun damar', 'start')}`,
  470,
  230,
);

// 3) Eski tesisatta üç durum
const soc = (x, y) => `<circle class="sk-s" cx="${x}" cy="${y}" r="24"/><circle class="sk-s" cx="${x - 9}" cy="${y}" r="3"/><circle class="sk-s" cx="${x + 9}" cy="${y}" r="3"/>`;
const ec = (x, y) => `<rect class="sk-s" x="${x - 4}" y="${y - 23}" width="8" height="5"/><rect class="sk-s" x="${x - 4}" y="${y + 18}" width="8" height="5"/>`;
const figTopraksiz = svg(
  `${panel(12, 30, 148, 170, '1. üç damar var')}${panel(176, 30, 148, 170, '2. toprak yok')}${panel(340, 30, 148, 170, '3. nötre köprü')}
  ${soc(86, 70)}${ec(86, 70)}${wire('L1', [[66, 92], [66, 160]])}${wire('PE', [[86, 95], [86, 160]])}${wire('N', [[106, 92], [106, 160]])}
  ${small(66, 172, 'L')}${small(86, 172, 'PE')}${small(106, 172, 'N')}${tick(86, 188)}
  ${soc(250, 70)}${wire('L1', [[230, 92], [230, 160]])}${wire('N', [[270, 92], [270, 160]])}
  ${small(230, 172, 'L')}${small(270, 172, 'N')}${text(250, 192, 'topraklı takma')}
  ${soc(414, 70)}${ec(414, 70)}${wire('L1', [[394, 92], [394, 160]])}${wire('N', [[434, 92], [434, 160]])}
  ${wire('PE', [[414, 95], [414, 126], [434, 126]])}${dot(434, 126)}${small(394, 172, 'L')}${small(434, 172, 'N')}${cross(414, 188)}
  ${small(86, 216, 'topraklı priz tak, ölç')}${small(250, 216, 'PE çek; o güne dek')}${small(250, 228, 'yalnız sınıf II cihaz')}${small(414, 216, 'köprüyü sök, 2. durum')}${small(414, 228, 'gibi davran')}`,
  500,
  238,
);

// 4) Anahtar arkaları
const sw1 = (x, y, x2, y2) => `<path class="sk-s" d="M${x} ${y} L${x2} ${y2}"/>`;
const figAnahtar = svg(
  `${panel(12, 32, 140, 106, 'adi: 2 damar')}${panel(172, 32, 140, 106, 'komütatör: 3 damar')}${panel(332, 32, 140, 106, 'vavien: 3 damar')}
  ${term(52, 118)}${term(112, 118)}
  <path class="sk-s" d="M52 114 V76 M112 114 V76"/>${dot(52, 76)}${dot(112, 76)}${sw1(52, 76, 104, 58)}
  ${small(44, 100, 'L', 'end')}${small(120, 100, '↓', 'start')}
  ${term(196, 118)}${term(242, 118)}${term(288, 118)}<path class="sk-s" d="M196 114 V64 H242 M242 114 V88 M288 114 V88 M242 64 H288"/>${dot(242, 88)}${dot(288, 88)}${dot(242, 64)}${dot(288, 64)}${sw1(242, 64, 252, 86)}${sw1(288, 64, 298, 86)}
  ${small(204, 100, 'L', 'start')}${small(236, 102, '1', 'end')}${small(282, 102, '2', 'end')}
  ${term(402, 118)}${term(360, 118)}${term(444, 118)}<path class="sk-s" d="M402 114 V96 M360 114 V66 M444 114 V66"/>${dot(402, 96)}${dot(360, 66)}${dot(444, 66)}${sw1(402, 96, 364, 68)}
  ${small(410, 106, 'ortak', 'start')}${small(366, 60, 'gezgin', 'start')}
  ${wire('L1', [[52, 122], [52, 168]])}${wire('L1', [[112, 122], [112, 168]])}
  ${wire('L1', [[196, 122], [196, 168]])}${wire('L2', [[242, 122], [242, 168]])}${wire('L2', [[288, 122], [288, 168]])}
  ${wire('L1', [[402, 122], [402, 168]])}${wire('L2', [[360, 122], [360, 168]])}${wire('L2', [[444, 122], [444, 168]])}
  ${small(82, 184, 'iki uç arasında açar-kapar')}${small(242, 184, 'L her zaman ortak giriş')}${small(402, 184, 'ortak uç hep birine değer')}`,
  484,
  194,
);

// 5) Tavan kesiti
const tarama = (x, y, w, h) => {
  let s = '';
  for (let i = 8; i < w; i += 16) s += `<path class="sk-s" style="stroke-width:.7;opacity:.55" d="M${x + i} ${y + h} L${x + Math.min(w, i + h * 0.6)} ${y + h - Math.min(h, (Math.min(w, i + h * 0.6) - i) / 0.6)}"/>`;
  return `<rect class="hb-fill" x="${x}" y="${y}" width="${w}" height="${h}"/><rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${h}"/>${s}`;
};
const kanca = (x, y) => `<path class="sk-s" d="M${x} ${y} V${y + 10} A7 7 0 1 1 ${x - 7} ${y + 17}"/>`;
const figAvize = svg(
  `${text(115, 18, 'betonarme tavan')}${text(355, 18, 'alçıpan asma tavan')}
  ${tarama(20, 28, 190, 44)}
  <rect class="hb-zone" x="108" y="40" width="14" height="32"/><rect class="sk-s" x="108" y="40" width="14" height="32"/>${kanca(115, 72)}
  ${small(130, 86, 'çelik dübel + kanca', 'start')}
  <path class="sk-s" d="M115 98 V150 M85 150 H145 L133 176 H97 Z"/>
  ${wire('L1', [[60, 72], [60, 96], [96, 112]])}${wire('N', [[52, 72], [52, 102], [92, 118]])}${wire('PE', [[44, 72], [44, 110], [90, 126]])}
  <rect class="hb-term" x="90" y="106" width="16" height="24" rx="2"/>${small(22, 142, 'klemens', 'start')}<path class="sk-s" style="stroke-width:.8" d="M62 136 L88 124"/>
  ${small(115, 194, 'yük kancada, kabloda değil')}
  ${tarama(260, 28, 190, 22)}
  <path class="sk-s" d="M300 50 V84 M410 50 V84"/><rect class="sk-s" x="286" y="84" width="28" height="12"/><rect class="sk-s" x="396" y="84" width="28" height="12"/>
  <rect class="hb-zone" x="314" y="84" width="82" height="12"/><rect class="sk-s" x="314" y="84" width="82" height="12"/>
  <rect class="hb-fill" x="260" y="96" width="190" height="9"/><rect class="sk-s" x="260" y="96" width="190" height="9"/>
  ${small(355, 74, 'ahşap ya da profil')}${small(454, 104, 'levha', 'start')}
  ${kanca(355, 105)}<path class="sk-s" d="M355 131 V150 M325 150 H385 L373 176 H337 Z"/>
  ${small(355, 194, 'vida levhaya değil, takviyeye girer')}`,
  490,
  204,
);

// 6) Buat: önce ve sonra
const bant = (x, y) => `<ellipse class="hb-danger" cx="${x}" cy="${y}" rx="17" ry="9"/><ellipse class="sk-s" cx="${x}" cy="${y}" rx="17" ry="9"/>`;
const kl = (x, y, n, lbl) => `<rect class="hb-fill" x="${x}" y="${y}" width="${n * 14 + 4}" height="18" rx="3"/><rect class="sk-s" x="${x}" y="${y}" width="${n * 14 + 4}" height="18" rx="3"/>${Array.from({ length: n }, (_, i) => `<circle class="sk-d" cx="${x + 9 + i * 14}" cy="${y + 9}" r="2.4"/>`).join('')}${small(x + (n * 14 + 4) / 2, y + 30, lbl)}`;
const figBuat = svg(
  `${panel(16, 32, 200, 150, 'önce: bükme ve bant')}${panel(256, 32, 200, 150, 'sonra: klemens, grup grup')}
  ${wire('L1', [[40, 32], [40, 66], [84, 80]])}${wire('L1', [[90, 32], [90, 80]])}${wire('L1', [[140, 32], [140, 62], [98, 80]])}
  ${wire('N', [[56, 32], [56, 100], [110, 124]])}${wire('N', [[106, 32], [106, 100], [120, 124]])}${wire('N', [[156, 32], [156, 100], [132, 124]])}
  ${bant(90, 84)}${bant(120, 128)}
  ${small(131, 101, 'kararmış')}${small(120, 152, 'iki linyenin nötrü', 'middle')}${small(120, 164, 'aynı yerde')}
  ${wire('PE', [[184, 32], [184, 74]])}${small(180, 88, 'boşta PE', 'middle')}
  ${kl(272, 82, 3, 'faz')}${kl(334, 82, 2, 'N (A)')}${kl(384, 82, 2, 'N (B)')}${kl(320, 134, 4, '')}${small(388, 147, 'PE', 'start')}
  ${wire('L1', [[281, 32], [281, 90]])}${wire('L1', [[295, 32], [295, 90]])}${wire('L1', [[309, 32], [309, 90]])}
  ${wire('N', [[343, 32], [343, 90]])}${wire('N', [[357, 32], [357, 90]])}${wire('N', [[393, 32], [393, 90]])}${wire('N', [[407, 32], [407, 90]])}
  ${[329, 343, 357, 371].map((x) => wire('PE', [[x, 143], [x, 182]])).join('')}`,
  472,
  194,
);

// 7) Panoya yeni linye
const figLinye = svg(
  `${panel(14, 30, 446, 214, 'daire panosu')}
  <rect class="hb-danger" x="24" y="38" width="62" height="36" rx="4"/>
  ${wire('L1', [[44, 30], [44, 66]])}${wire('N', [[62, 30], [62, 66]])}
  ${small(92, 52, 'ana şalterin girişi: kol inse de CANLI', 'start')}
  <rect class="sk-s" x="32" y="66" width="44" height="48" rx="3"/>${small(54, 88, 'ana')}${small(54, 100, 'şalter')}
  ${wire('L1', [[44, 114], [44, 130], [122, 130]])}${wire('N', [[62, 114], [62, 142], [104, 142], [104, 178], [122, 178]])}
  <rect class="sk-s" x="122" y="118" width="48" height="72" rx="3"/>${small(146, 146, 'RCD')}${small(146, 158, '30 mA')}
  ${wire('L1', [[170, 130], [392, 130]])}${wire('N', [[170, 178], [200, 178], [200, 216]])}
  ${[210, 254, 298].map((x) => `${dot(x + 14, 130)}${wire('L1', [[x + 14, 130], [x + 14, 140]])}<rect class="sk-s" x="${x}" y="140" width="28" height="40" rx="3"/>${small(x + 14, 163, 'B16')}${wire('L1', [[x + 14, 180], [x + 14, 194]])}`).join('')}
  ${dot(378, 130)}${wire('L1', [[378, 130], [378, 140]])}<rect class="hb-zone" x="364" y="140" width="28" height="40" rx="3"/><rect class="sk-s" x="364" y="140" width="28" height="40" rx="3"/>${small(378, 163, 'B16')}${text(400, 158, 'yeni', 'start')}
  <rect class="sk-s" x="186" y="208" width="150" height="14" rx="2"/>${small(261, 218, 'N barası (bu RCD’nin)')}
  <rect class="sk-s" x="24" y="222" width="120" height="14" rx="2"/>${small(84, 232, 'PE barası')}
  ${wire('L1', [[378, 180], [378, 262]])}${wire('N', [[336, 215], [366, 215], [366, 262]])}${wire('PE', [[144, 231], [354, 231], [354, 262]])}
  ${small(366, 276, 'yeni linye kablosu (L, N, PE)')}`,
  474,
  284,
);

// 8) Tek RCD ekleme: doğru ve yanlış
const rcdPan = (x0, ok) =>
  `${wire('L1', [[x0 + 60, 34], [x0 + 60, 54]])}${wire('N', [[x0 + 90, 34], [x0 + 90, 54]])}${small(x0 + 54, 46, 'L', 'end')}${small(x0 + 84, 46, 'N', 'end')}
  ${rcd(x0 + 60, 54)}${small(x0 + 112, 84, '30 mA', 'start')}
  ${wire('L1', [[x0 + 60, 104], [x0 + 60, 126], [x0 + 30, 126], [x0 + 30, 136]])}<rect class="sk-s" x="${x0 + 18}" y="136" width="24" height="34" rx="3"/>${small(x0 + 30, 157, 'B16')}${wire('L1', [[x0 + 30, 170], [x0 + 30, 196]])}
  ${
    ok
      ? `${wire('N', [[x0 + 90, 104], [x0 + 90, 140]])}<rect class="sk-s" x="${x0 + 66}" y="140" width="96" height="14" rx="2"/>${small(x0 + 114, 150, 'yeni N barası')}${wire('N', [[x0 + 80, 154], [x0 + 80, 178], [x0 + 48, 178], [x0 + 48, 196]])}`
      : `${wire('N', [[x0 + 90, 104], [x0 + 90, 120]])}${small(x0 + 98, 122, 'boşta', 'start')}<rect class="sk-s" x="${x0 + 86}" y="140" width="96" height="14" rx="2"/>${small(x0 + 134, 150, 'eski N barası')}${wire('N', [[x0 + 90, 40], [x0 + 172, 40], [x0 + 172, 140]])}${dot(x0 + 90, 40)}${wire('N', [[x0 + 100, 154], [x0 + 100, 178], [x0 + 48, 178], [x0 + 48, 196]])}`
  }
  ${small(x0 + 40, 210, 'linye')}`;
const figRcd = svg(
  `${text(118, 18, 'doğru')}${text(354, 18, 'yanlış')}${rcdPan(20, true)}${rcdPan(250, false)}
  ${tick(196, 14)}${cross(396, 14, 6)}
  ${small(118, 228, 'nötr RCD’den geçip döner')}${small(354, 228, 'nötr RCD’yi atlıyor: yükte atar')}`,
  470,
  236,
);

// 9) Hasar yerini dirençten bulma
const hx = (m) => 70 + (m / HY.L) * 330;
const figHasar = svg(
  `${box(20, 44, 50, 70)}${small(45, 38, 'pano')}${box(400, 44, 50, 70)}${small(425, 38, 'buat')}
  ${wire('L1', [[70, 62], [400, 62]])}${wire('PE', [[70, 96], [400, 96]])}
  <rect class="hb-danger" x="${hx(HY.x) - 12}" y="54" width="24" height="50" rx="4"/>
  <path class="fig-ref" style="stroke-dasharray:none;stroke-width:2.2;fill:none" d="M${hx(HY.x)} 62 L${hx(HY.x) - 6} 72 L${hx(HY.x) + 6} 82 L${hx(HY.x)} 96"/>
  ${small(hx(HY.x) + 18, 82, 'L ile PE burada değiyor', 'start')}
  ${small(66, 58, 'L', 'end')}${small(66, 100, 'PE', 'end')}
  ${arrow(70, 134, hx(HY.x), 134)}${small((70 + hx(HY.x)) / 2, 150, `x ≈ ${fmt(HY.xb, 0)} m`)}
  ${arrow(400, 134, hx(HY.x), 134)}${small((400 + hx(HY.x)) / 2, 150, `L − x ≈ ${fmt(HY.L - HY.xb, 0)} m`)}
  ${text(45, 82, 'Ω')}${text(425, 82, 'Ω')}
  ${small(20, 176, `panodan ölçülen R1 = ${fmt(HY.RA, 3)} Ω`, 'start')}${small(450, 176, `buattan ölçülen R2 = ${fmt(HY.RB, 3)} Ω`, 'end')}`,
  470,
  188,
);

// 10) Sıva üstü kanal güzergâhı
const figKanal = svg(
  `<rect class="sk-s" x="14" y="20" width="452" height="176"/>${small(24, 34, 'duvar görünüşü', 'start')}
  <rect class="sk-s" x="190" y="64" width="66" height="132"/>${small(223, 134, 'kapı')}
  <rect class="hb-fill" x="60" y="176" width="116" height="9"/><rect class="sk-s" x="60" y="176" width="116" height="9"/>
  <rect class="hb-fill" x="167" y="44" width="9" height="132"/><rect class="sk-s" x="167" y="44" width="9" height="132"/>
  <rect class="hb-fill" x="176" y="44" width="106" height="9"/><rect class="sk-s" x="176" y="44" width="106" height="9"/>
  <rect class="hb-fill" x="273" y="53" width="9" height="123"/><rect class="sk-s" x="273" y="53" width="9" height="123"/>
  <rect class="hb-fill" x="273" y="176" width="120" height="9"/><rect class="sk-s" x="273" y="176" width="120" height="9"/>
  <rect class="hb-fill" x="393" y="152" width="9" height="33"/><rect class="sk-s" x="393" y="152" width="9" height="33"/>
  <rect class="sk-s" x="36" y="162" width="24" height="24" rx="3"/><circle class="sk-s" cx="48" cy="174" r="7"/>${small(58, 154, 'mevcut priz')}
  <rect class="hb-zone" x="384" y="124" width="28" height="28" rx="3"/><rect class="sk-s" x="384" y="124" width="28" height="28" rx="3"/><circle class="sk-s" cx="398" cy="138" r="8"/>${small(398, 116, 'yeni priz')}
  ${small(229, 40, 'kapının üstünden')}${small(330, 168, 'süpürgelik üstü')}${small(118, 168, 'yatay')}
  ${small(290, 100, 'köşe parçası,', 'start')}${small(290, 112, 'düşey iniş', 'start')}`,
  480,
  206,
);

// 11) Yenileme takvimi
const gx = (d) => 166 + (d / TKson) * 300;
const figTakvim = svg(
  `${[0, 5, 10, 15, 20].map((d) => `<path class="fig-grid" d="M${gx(d)} 24 V${34 + TK.length * 18}"/>${small(gx(d), 18, `${d}. gün`)}`).join('')}
  ${TK.map(([ad, b, s, k], i) => {
    const y = 30 + i * 18;
    const cls = k === 'elektrikçi' ? 'hb-fill' : 'hb-zone';
    return `${small(158, y + 10, ad, 'end')}<rect class="${cls}" x="${gx(b)}" y="${y}" width="${gx(b + s) - gx(b)}" height="13" rx="2"/><rect class="sk-s" style="stroke-width:1.2" x="${gx(b)}" y="${y}" width="${gx(b + s) - gx(b)}" height="13" rx="2"/>`;
  }).join('')}
  <rect class="hb-fill" x="166" y="${42 + TK.length * 18}" width="14" height="10"/>${small(184, 50 + TK.length * 18, 'elektrikçi', 'start')}
  <rect class="hb-zone" x="256" y="${42 + TK.length * 18}" width="14" height="10"/>${small(274, 50 + TK.length * 18, 'başka ekip ya da bekleme', 'start')}`,
  480,
  60 + TK.length * 18,
);

// 12) Fişin içi
const figFis = svg(
  `<path class="sk-s" d="M150 40 H300 Q330 40 330 70 V130 Q330 160 300 160 H150 Q120 160 120 130 V70 Q120 40 150 40 Z"/>
  <path class="sk-s" d="M330 66 H372 M330 78 H372 M372 66 V78 M330 122 H372 M330 134 H372 M372 122 V134"/>
  ${small(380, 75, 'pim', 'start')}${small(380, 131, 'pim', 'start')}
  ${term(306, 72)}${term(306, 128)}${term(256, 100)}
  ${small(294, 62, 'L', 'middle')}${small(294, 146, 'N', 'middle')}${small(268, 103, 'PE', 'start')}
  <rect class="hb-fill" x="132" y="82" width="18" height="36" rx="3"/><rect class="sk-s" x="132" y="82" width="18" height="36" rx="3"/>
  <rect class="hb-zone" x="40" y="88" width="126" height="24" rx="6"/><rect class="sk-s" x="40" y="88" width="126" height="24" rx="6"/>
  ${wire('L1', [[166, 94], [200, 80], [240, 72], [302, 72]])}
  ${wire('N', [[166, 106], [200, 120], [240, 128], [302, 128]])}
  ${wire('PE', [[166, 100], [184, 100], [194, 90], [206, 110], [218, 90], [230, 110], [242, 100], [252, 100]])}
  ${small(134, 74, 'kelepçe', 'start')}${small(60, 80, 'dış kılıf kelepçenin')}${small(60, 126, 'içine girer')}
  ${small(225, 178, 'PE en uzun: kablo çekilirse en son o kopar')}`,
  430,
  188,
);

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'enerji-kesme',
      title: 'Enerjiyi güvenle kesme ve doğrulama',
      blocks: [
        { p: 'Bu bölüm iş başında açıp uygulaman için yazıldı. Her kısım tek bir iştir ve aynı düzende gider: malzeme ve alet, enerjiyi kesme, numaralı adımlar, bitince test, sık hata, ne zaman durup yetkili çağıracağın. İlk iş hepsinin başıdır: **enerjiyi kesmek ve kesildiğini kanıtlamak.** Diğer kısımlarda “enerjiyi kes ve doğrula” yazan her yerde buradaki adımları uygularsın. Kuralların gerekçesi ve kilitleme seti **İş güvenliği ve ilk yardım** bölümünde.' },
        { box: 'note', title: 'Bu işleri kim yapar?', text: 'Elektrik tesisatçılığı MYK mesleki yeterlilik belgesi aranan mesleklerdendir; ustalık belgesi olanlar ve ilgili alanda mesleki lise ya da üniversite diploması olanlar belgeden muaftır. Çıraksan ve öğrenciysen bu adımları **ustanın gözetiminde** yaparsın. Proje, kurulu güç artışı ve sayaçla ilgili işlerin sınırları **Mevzuat, meslek ve iş yönetimi** bölümünde; güncel metni oradan kontrol et.' },
        { h: 'Malzeme ve alet' },
        { list: [
          'İki kutuplu gerilim test cihazı (CAT III ya da üstü). Faz kalemi bu işin aleti değildir.',
          'Test cihazını deneyeceğin **bilinen canlı nokta**: çalışacağın linyenin dışında bir priz ya da test kaynağı.',
          'Sigorta kilitleme aparatı, asma kilit, uyarı etiketi, silinmez kalem.',
          'Kafa feneri: ışık linyesini keseceksin, iki elin boş kalsın.',
          'Prize takılan lamba ya da radyo: doğru sigortayı bulurken uzaktan haber verir.',
        ] },
        { h: 'Adımlar' },
        { steps: [
          '**Haber ver.** Evdekilere hangi odanın, ne kadar süre enerjisiz kalacağını söyle. Tıbbi cihaz, akvaryum, buzdolabı, alarm var mı, sor.',
          '**Diğer kaynakları sor.** UPS, jeneratör, güneş enerjisi, komşudan çekilmiş hat, ortak alan aydınlatması. Bunlardan biri varsa sigortayı indirmek yetmez.',
          '**Doğru sigortayı bul.** Çalışacağın prize lamba tak ya da lambayı yak; etiketteki sigortayı indir, lambanın söndüğünü gör. Kaldır, yandığını gör. Yeniden indir. Bu üçlü, etiketin doğru olduğunu gösterir.',
          '**Kaçak akım rölesini de indir.** Konuttaki tek kutuplu sigorta yalnız fazı keser; nötr bağlı kalır. RCD iki kutbu birden açar, nötrü de ayırır.',
          '**Kilitle ve etiketle.** Aparatı kola tak, kilidi as, anahtar cebinde dursun. Etikete adını, işi, saati yaz.',
          '**Test cihazını canlı noktada dene.** 230 V’u gördün mü? Görmediysen alet bozuk, işe başlama.',
          '**Çalışacağın yerde ölç.** Kapağı aç, hiçbir damara dokunma. Sırayla **L–N, L–PE, N–PE**. Kutuda başka damar da varsa her birini PE’ye ve nötre karşı ayrıca ölç.',
          '**Test cihazını yeniden canlı noktada dene.** Hâlâ 230 V gösteriyorsa ortadaki sıfırlara güvenebilirsin.',
          '**İş uzarsa yeniden ölç.** Yemeğe gittin, telefonla konuştun, geri geldin: dokunmadan önce bir kez daha ölç.',
        ] },
        { fig: figIki, caption: 'Aynı kasadan iki linye geçiyor. A sigortası indirilmiş, B unutulmuş. Yalnız A’nın uçlarını ölçen usta “gerilim yok” der, elini attığı komşu klemens 230 V’tur. Bu yüzden kutudaki **her** damar ölçülür.' },
        { h: 'Ölçtüğün ne anlatıyor?' },
        { table: { head: ['L–N', 'L–PE', 'N–PE', 'Anlamı', 'Ne yaparsın'], rows: [
          ['0 V', '0 V', '0 V', 'Bu üç damar gerilimsiz', 'Diğer damarları da ölç, sonra çalış'],
          ['230 V', '230 V', '≈ 0 V', 'Yanlış sigortayı indirdin', 'Panoya dön, doğru sigortayı bul'],
          ['0 V', '230 V', '230 V', 'Nötr kopuk; faz yük üzerinden nötre geçmiş', 'Devre canlı. Sigortayı indir, sonra nötrün kopuk yerini ara'],
          ['230 V', '0 V', '230 V', 'Nötr diye bildiğin mavi damarda faz var', 'Devre canlı ve renkler ters; sigortayı indir, damarları yeniden etiketle'],
          ['20–100 V arası oynuyor', 'benzer', '≈ 0 V', 'Yan damardan kapasitif gerilim olabilir', 'Düşük empedanslı (LoZ) konumda ya da iki kutuplu test cihazıyla yeniden ölç; düşmüyorsa canlı kabul et'],
        ] } },
        { box: 'mistake', title: 'Anahtarı kapatıp çalışmak', text: '“Işığı söndürdüm, avizeyi sökerim” deme. Anahtar yalnız lambaya giden fazı keser. Buattaki faz, komşu lambanın fazı ve komütatörün diğer dönüşü canlı kalır; anahtar nötrü kesiyorsa lambanın fazı da canlıdır. Her zaman sigorta indirilir ve ölçülür.' },
        { checklist: { id: 'uygulama-enerji-kesme', title: 'Elini sokmadan önce', items: [
          'Evdekilere haber verdim; tıbbi cihaz ve alarm soruldu',
          'UPS, jeneratör, güneş enerjisi yok ya da onlar da ayrıldı',
          'Sigortayı lambayla denedim: indir söner, kaldır yanar, indir',
          'Kaçak akım rölesi de indirildi',
          'Kol kilitlendi, etikette adım ve saat var',
          'Test cihazı canlı noktada 230 V gösterdi',
          'L–N, L–PE, N–PE ve kutudaki diğer damarlar ölçüldü: 0 V',
          'Test cihazı ölçümden sonra yeniden denendi',
        ] } },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Sigortayı indirdin, damarda gerilim bitmiyor ve kaynağını bulamıyorsun; panoda ana şalter yok ya da giriş uçları açıkta; sigorta kolu ısınmış, erimiş; iş sayaç, mühür ya da kolon hattına uzanıyor. Sayaçtan önceki kısım dağıtım şirketinindir. **Ana şalteri indirsen bile giriş uçları canlı kalır**; oraya yakın çalışma ancak yukarıdaki kesicinin yetkili kişi tarafından açılmasıyla yapılır.' },
      ],
    },
    {
      id: 'priz-degistirme',
      title: 'Priz değiştirme (topraklı ve eski topraksız tesisat)',
      blocks: [
        { p: 'Priz değişir çünkü yüzü çatlamıştır, fişi tutmuyordur, bir yanı kararmıştır ya da toprak kontağı eğilmiştir. Kararmış prizde yalnız prizi değiştirmek yetmez: ısınan damar ucu sertleşmiştir, kesilip yenilenmezse yeni priz de kararır. Priz bağlantısının ilkesi **Anahtar, priz ve aydınlatma bağlantıları** bölümünde; burada sökme-takma işini yapıyoruz.' },
        { h: 'Malzeme ve alet' },
        { list: [
          'Topraklı, 16 A priz (çocuklu evde perdeli tip). Islak ya da dış yer için kapaklı, IP44.',
          'İzoleli tornavida takımı, yan keski, soyma pensesi, iki kutuplu test cihazı, düşük dirençli süreklilik ölçer.',
          'Yedek kasa vidası (genelde 3,5 mm), kırık kasa için tamir halkası ya da yeni kasa.',
          'Damar kısa kaldıysa 10–15 cm aynı renk ve kesitte damar ile yaylı klemens.',
        ] },
        { h: 'Adımlar' },
        { steps: [
          '**Enerjiyi kes ve doğrula.** Prizin iki yuvasına test cihazını sok, L–N; sonra her yuvadan toprak yayına.',
          'Çerçeveyi ve kapağı çıkar. Vidaları ya da tırnakları gevşet, prizi düz çek. **Damarlara dokunmadan bir kez daha ölç**: şimdi doğrudan klemens vidalarından.',
          'Fotoğraf çek. Kaç damar var, hangisi nereye giriyor, klemenste iki damar mı var?',
          'Bak ve kokla: kararma, sertleşmiş yalıtım, yeşil pas. Klemenste iki damar varsa bu priz bir sonrakini besliyordur (atlama).',
          'Damarları sök. Kararmış ucu **parlak bakır görünene kadar** kes. Geriye kutudan 10 cm’den az kalıyorsa klemensle aynı kesitte damar ekle; damarı gererek bağlama.',
          'Uçları prizin üstündeki soyma ölçüsü kadar soy (çoğu modelde 10–12 mm).',
          'Önce **PE’yi** toprak ucuna bağla ve en uzun bırak. Sonra N, sonra L. Bütün evde aynı düzeni kullan; yaygın olan, önden bakınca fazın sağda olmasıdır. Arkadan bakarken sağ ile sol yer değiştirir.',
          'Her damarı tek tek çekerek dene. Yaylı uçta çıkıyorsa tam girmemiştir.',
          'Damarları kutunun içine **katlayarak** yerleştir, vida ve tırnak hiçbir damarı ezmesin. Prizi teraziye al, vidala.',
          'Kapağı tak, enerji ver, test et.',
        ] },
        { fig: figPriz, caption: 'Topraklı priz önden ve arkadan. Önden sağda olan L, arkadan bakınca solda kalır; bağlarken en sık bu yüzden ters düşülür. PE damarı kıvrımlı ve uzundur: priz yerinden çekilse en son o kopar.' },
        { h: 'Kutudan toprak çıkmazsa' },
        { p: 'Eski tesisatta kutudan yalnız iki damar çıkar. Burada üç yanlış yapılır: toprak ucu boş bırakılıp topraklı priz takılır, toprak ucu nötre köprülenir ya da toprak kalorifer borusuna bağlanır. İlki kullanıcıyı kandırır, diğer ikisi gövdeyi gerilim altında bırakabilir. Nedenleri **Topraklama ve eşpotansiyel** bölümünde.' },
        { fig: figTopraksiz, caption: '1: üç damar varsa topraklı priz takılır ve sürekliliği ölçülür. 2: toprak yoksa çözüm PE çekmektir; o güne kadar prizde yalnız sınıf II (çift yalıtımlı) cihaz kullanılır. 3: nötr–toprak köprüsü görürsen sökersin; nötr koptuğunda cihazın gövdesi 230 V olur.' },
        { table: { head: ['Kutuda gördüğün', 'Ne demek', 'Ne yaparsın'], rows: [
          ['L, N ve PE; PE panoya kadar sürekli', 'Sağlam üç damarlı linye', 'Topraklı priz tak, ölç'],
          ['L, N ve PE; PE süreklilik vermiyor', 'PE yolda kopuk ya da panoda bağlı değil', 'PE’yi buat buat ara (arıza işi), bulunmadan prizi topraklı diye teslim etme'],
          ['Yalnız L ve N', 'Eski iki damarlı tesisat', 'PE’li yeni kablo çek ya da linyeyi yenile; geçici süreyi yazılı bildir'],
          ['L, N ve priz içinde N–PE köprüsü', 'Tehlikeli onarım', 'Köprüyü sök, diğer prizleri de kontrol et'],
          ['Yeşil-sarı damar faz ya da dönüş olarak kullanılmış', 'Renk kuralı bozulmuş', 'Damarı yenile; bantla renk değiştirip bırakma'],
        ] } },
        { list: [
          'Toprağı olmayan devreye **30 mA kaçak akım rölesi** eklemek ek koruma sağlar ama toprağın yerini tutmaz: gövdede kaçak varken röle ancak biri gövdeye dokununca atar.',
          'Müşteriye yazılı bildir: “Bu odada koruma topraklaması yok; metal gövdeli cihaz (çamaşır makinesi, ısıtıcı, bilgisayar kasası) kullanılmamalı.”',
          'Topraksız priz yeni tesiste takılmaz. Eskisinin yerine aynısını koyma konusunda yürürlükteki yönetmelik metnine bak; doğru iş linyeyi yenilemektir.',
        ] },
        { h: 'Bitince test' },
        { list: [
          'Enerjisizken: prizin toprak yayı ile panodaki PE barası arasında süreklilik; uzun linyede bile 1 Ω’un altında ve komşu prizle benzer bir değer beklersin.',
          'Enerjiliyken: L–N ve L–PE yaklaşık 230 V, N–PE yaklaşık 0 V (birkaç volt olabilir).',
          'RCD’nin test butonu ve test cihazıyla açma süresi (bkz. **Ölçüm, test ve devreye alma**).',
          'Fişi tak-çıkar: priz yerinden oynamıyor, fiş sıkı duruyor.',
          'Atlamalı devrede arkadaki prizleri de ölç.',
        ] },
        { box: 'mistake', title: 'Kararmış ucu öylece yeni prize takmak', text: 'Isınmış bakırın yüzü oksitlidir, yalıtımı sertleşmiştir. Vidayı sıksan da temas direnci yüksek kalır. Uç mutlaka kesilir; yalıtım klemensten geride 2–3 cm sertleşmişse o kısım da gider.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Kablo alüminyumsa; yalıtım elinde un gibi dökülüyorsa; kararma kutunun içinden boruya doğru gidiyorsa; priz ıslak duvardaysa; aynı odada birkaç priz birden kararıyorsa. Bunlar priz değil **linye** işidir.' },
      ],
    },
    {
      id: 'anahtar-degistirme',
      title: 'Anahtar, dimmer ve vavien değiştirme',
      blocks: [
        { p: 'Anahtar değiştirmek kolaydır, **yanlış türü takmak** daha kolaydır. Arkada üç damar varsa bu bir komütatör de olabilir vavien de. Sökmeden önce ne olduğunu anla, uçları işaretle, yenisini aynı türden al. Bağlantı şemaları **Anahtar, priz ve aydınlatma bağlantıları** bölümünde.' },
        { h: 'Malzeme ve alet' },
        { list: ['Aynı işlevde yeni anahtar; LED dimmerde lambaya uygun tip', 'İzoleli tornavida, soyma pensesi, iki kutuplu test cihazı, multimetre (süreklilik)', 'Numaralı halka, renkli bant ya da makaron; keçeli kalem', 'Telefon: sökmeden önce fotoğraf'] },
        { h: 'Önce tanı' },
        { fig: figAnahtar, caption: 'Üç anahtarın arkası. Adi anahtarda tek kontak iki ucu birleştirir. Komütatörde bir girişten iki ayrı kontak çıkar. Vavienin ortak ucu her konumda gezginlerden birine değer. Turuncu-kahverengi damar faz, siyahlar dönüş ya da gezgin.' },
        { table: { head: ['Arkadaki damar', 'Lambanın davranışı', 'Anahtarın türü', 'Yenisi'], rows: [
          ['2', 'Tek yerden yanıp sönüyor', 'Adi', 'Adi (vavien de çalışır, bir ucu boş kalır)'],
          ['3', 'İki tuş, iki ayrı grup', 'Komütatör', 'Komütatör'],
          ['3', 'Tek tuş, lamba başka yerden de kumandalı', 'Vavien', 'Vavien'],
          ['4', 'Lamba üç ya da daha çok yerden kumandalı', 'Ara anahtar', 'Ara anahtar'],
          ['2', 'Basınca zil gibi geri geliyor', 'Buton (impuls röle, otomat)', 'Buton; anahtar takılırsa röle bobini yanar'],
          ['3 (biri mavi)', 'Sensör ya da akıllı anahtar', 'Nötrlü elektronik anahtar', 'Nötr isteyen tip; mavi damarı lambaya karıştırma'],
        ] } },
        { h: 'Adımlar' },
        { steps: [
          '**Enerjiyi kes ve doğrula.** Vavienli aydınlatmada iki kutu ayrı linyeden besleniyor olabilir; her kutuyu kendi başına ölç.',
          'Çerçeveyi ve tuşu çıkar, mekanizmayı kasadan çek, **her damarı PE’ye ve nötre karşı** ölç.',
          'Fotoğraf çek. Damarlara halka tak: giriş “L”, dönüşler “1” ve “2”, vaviende ortak “O”, gezginler “g1” ve “g2”.',
          'Vaviende ortak ucu yazıya değil ölçüye göre bul: mekanizmayı sök, süreklilikte bir uca sabit dur, tuşu çevir. İki konumda da ses veren (her seferinde başka uçla) uç ortaktır.',
          'Eski mekanizmanın ortak ucundaki damarı **yeni mekanizmanın ortak ucuna** tak. Gezginlerin yer değiştirmesi zararsızdır, ortak ucun yer değiştirmesi anahtarı bozar.',
          'Damarları soy, bağla, çekerek dene. Kasada boş PE varsa klemensle yalıtılmış hâlde kalsın; metal kapaklı anahtarda PE’ye bağla.',
          'Kasaya vidala, tuşu tak, enerji ver. Vaviende dört konumun dördünü de dene.',
        ] },
        { h: 'Dimmere geçerken' },
        { list: [
          'Lambanın kutusunda “kısılabilir” yazmalı; dimmerin LED için en az ve en çok gücü lambaların toplamını kapsamalı. Örnek hesap **Anahtar, priz ve aydınlatma bağlantıları** bölümünde.',
          'Vavien yerine dimmer takacaksan “vavien bağlantılı dimmer” al ve **yalnız birini** dimmer yap; iki uçta iki dimmer çalışmaz.',
          'Dimmer ısınır: derin kasa kullan, yan yana iki dimmer koyacaksan üreticinin güç düşürme değerine uy.',
          'Trafolu halojen ya da LED sürücülü spotta dimmer sürücünün istediği yönteme göre seçilir.',
        ] },
        { h: 'Bitince test' },
        { p: 'Anahtar kapalıyken lambanın duyunda ya da klemensinde L ucunu PE’ye karşı ölç: 0 V olmalı. 230 V okuyorsan anahtar nötrü kesiyordur; buatta düzeltmen gerekir. Bu ölçüm enerjili devrede yapılır, yalıtkan uçlu test cihazıyla ve deneyimli biri yapar. Dimmerde en kısık ayarda titreme ve vızıltı dinle.' },
        { box: 'mistake', title: 'Damarları sökünce “hangisi ortaktı?”', text: 'Üç damarı birden söküp yeni anahtarı “deneyerek” bağlamak, vavienin en ünlü arızasını yaratır: lamba yalnız bir anahtarın belli konumunda çalışır. Sökerken **bir damar çıkar, halkasını tak, sonra diğerine geç.** İşaretlemediysen mekanizmayı ölç; duvardaki fazı da enerji verip test cihazıyla ustan bulsun.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Kasadan çıkan damarların hangi linyeden geldiğini bulamıyorsan; iki sigortadan birden besleniyorsa; anahtar nötrü kesiyorsa ve buat sıva altında kaybolmuşsa; kasa ıslaksa. Akıllı anahtar için kasada nötr yoksa komşu devreden nötr alma: RCD atar (bkz. **Zayıf akım tesisatı**, akıllı ev).' },
      ],
    },
    {
      id: 'avize-asma',
      title: 'Avize ve LED armatür asma',
      blocks: [
        { p: 'Bu işin yarısı elektrik, yarısı mekaniktir. Kazaların çoğu elektrikten değil, düşen avizeden ve merdivenden olur. Sıra şudur: **tavanı tanı, ağırlığı bil, asma noktasını sağlamlaştır, sonra kabloyu bağla.** Bağlantı kuralları ve dış mekân için **Aydınlatma tesisatı** bölümüne bak.' },
        { h: 'Malzeme ve alet' },
        { list: ['İki yönlü merdiven ya da iskele, yardımcı kişi, baret ve gözlük (delme tozu göze gelir)', 'Metal-kablo dedektörü, darbeli matkap, tavana uygun dübel ve kanca', '3 ya da 4 uçlu yaylı klemens, çok telli uç için yüksük', 'Terazi, askı ipi: bağlantı yaparken avize elde tutulmaz'] },
        { h: 'Hangi tavanda ne tutar?' },
        { fig: figAvize, caption: 'Solda betonarme: çelik dübel ve kanca ağırlığı taşır, kablo gevşek durur. Sağda alçıpan: levha tek başına avize taşımaz, vida arkadaki ek profile ya da ahşap takviyeye girer.' },
        { table: { head: ['Tavan', 'Nasıl anlarsın', 'Hafif armatür (≈ 3 kg’a kadar)', 'Ağır avize'], rows: [
          ['Betonarme', 'Tok ses, matkap darbesiz girmez, gri toz', 'Plastik dübel + vida', 'Çelik genleşmeli dübel ya da kimyasal dübel + kanca'],
          ['Asmolen (boşluklu blok)', 'Kırmızı ya da beyaz toz, matkap birden boşluğa düşer', 'Boşluk dübeli', 'Kirişe (nervür) denk getir; bloğa ağır yük asma'],
          ['Alçıpan', 'Boş ses, beyaz toz, dedektör profilleri bulur', 'Kelebek ya da vidalı metal alçıpan dübeli, paketteki yüke kadar', 'Arkaya profil ya da ahşap takviye; ya da çubukla asıl döşemeye'],
          ['Ahşap', 'Ağaç talaşı çıkar', 'Ağaç vidası', 'Kirişe vidalı kanca; kaplama tahtasına değil'],
          ['Metal asma tavan', 'Plaka kalkar', 'Yalnız plakaya uygun hafif spot', 'Ayrı askıyla asıl döşemeye'],
        ] } },
        { example: {
          title: 'Kanca ve dübel yeter mi?',
          q: `${AV.kg} kg’lık bir avize asılacak; üzerinde ${AV.n} adet ${AV.w} W LED ampul var. Elindeki çelik dübelin paketinde betonda izin verilen çekme yükü ${fmt(AV.celik / 1000, 1)} kN, kelebek dübelin paketinde alçıpanda ${fmt(AV.kelebek / 1000, 1)} kN yazıyor. Hangisi kullanılır?`,
          given: [`Ağırlık ${AV.kg} kg`, `Yaygın montaj kuralı: asma elemanı armatür ağırlığının ${AV.k} katını, en az ${AV.min} kg’ı taşımalı`],
          steps: [
            `Taşıması gereken: ${AV.k} × ${AV.kg} = ${AV.test} kg.`,
            `Kuvvet olarak: ${AV.test} × 9,81 ≈ ${fmt(AV.N, 0)} N = ${fmt(AV.N / 1000, 2)} kN.`,
            `Çelik dübel: ${fmt(AV.celik / 1000, 1)} kN > ${fmt(AV.N / 1000, 2)} kN, uygun. Kelebek dübel: ${fmt(AV.kelebek / 1000, 1)} kN < ${fmt(AV.N / 1000, 2)} kN, uygun değil.`,
            `Elektrik yükü önemsiz: ${AV.n} × ${AV.w} = ${AV.P} W, yaklaşık ${fmt(AV.P / U, 2)} A.`,
          ],
          result: `Betona çelik dübel ve kanca. Alçıpan tavanda bu avize kelebek dübelle asılmaz; arkaya takviye konur ya da asıl döşemeye inilir.`,
        } },
        { h: 'Adımlar' },
        { steps: [
          '**Enerjiyi kes ve doğrula.** Tavandan çıkan her damarı ölç: faz dönüşü 1, dönüş 2, nötr, PE. Komütatörlü odada iki dönüş vardır, birini unutma.',
          'Eski armatürü sök: önce kabloyu klemensten ayır, sonra armatürü indir. Yardımcın alttan tutsun.',
          'Delik yerini dedektörle tara. Tavan çıkışının hemen çevresinde boru vardır; en az bir karış uzağa del ya da borunun yönünü bul.',
          'Deliği dübelin istediği çap ve derinlikte aç, tozunu üfle, dübeli çak ya da sık. **Kancaya yavaşça asıl:** kendi ağırlığının bir kısmını ver, dönüyor ya da çıkıyorsa kullanma.',
          'Avizeyi kısa bir iple kancaya as; bağlantı süresince ip taşır.',
          'Damarları bağla: dönüş avizenin L ucuna, mavi N’ye, yeşil-sarı gövde toprak ucuna. İki gruplu avizede dönüş 1 ve dönüş 2 ayrı uçlara gider.',
          'Avize **metal gövdeli ve sınıf I** ise PE’siz asma. Tavanda PE yoksa sınıf II armatür seç ya da PE çek.',
          'Avizeyi kancaya al, ipi çöz. Kabloda gerginlik olmasın: avizeyi hafif salla, kablo çekilmemeli.',
          'Rozasını kapat, ampulleri tak, enerji ver.',
        ] },
        { h: 'Bitince test' },
        { list: ['Her anahtar tuşu kendi grubunu yakıyor mu?', 'Avize gövdesi ile PE barası arasında süreklilik (enerjisizken).', 'Anahtar kapalıyken LED sönük yanıyor mu? Yanıyorsa ışıklı anahtar ya da nötrü kesen anahtar vardır.', 'On dakika yaktıktan sonra roza ve klemens tarafı ılık değil.'] },
        { box: 'mistake', title: 'Avizeyi kablosundan sarkıtmak', text: 'Klemens yük taşımak için yapılmadı. Kablodan asılan 2–3 kg’lık sarkıt bile aylar içinde damarı klemensten çeker; önce titreme, sonra ark, sonra düşme olur. Kablo her zaman taşıyıcıdan **uzun** ve gevşektir.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Avize 25–30 kg’ın üstündeyse ya da otel-düğün salonu gibi altından insan geçen yerdeyse taşıyıcıyı inşaat tarafı hesaplar ve belgelendirir. Beton döşemede öngerme kablosu, yerden ısıtma ya da su borusu ihtimali varsa delmeden önce plan iste. Tavandan su izi geliyorsa armatür takma.' },
      ],
    },
    {
      id: 'buat-onarma',
      title: 'Buat açıp gevşek ek onarma',
      blocks: [
        { p: 'Işık titriyor, bir odanın prizleri “bazen” çalışıyor, duvardan cızırtı geliyor. Sebep çoğu zaman buattadır: bükülüp bantlanmış ek, gevşemiş vidalı klemens ya da oksitlenmiş uç. Bu işte amaç eski düzeni bozmadan **her eki klemensli yapmak** ve buatı bir sonraki usta için okunur bırakmaktır.' },
        { h: 'Malzeme ve alet' },
        { list: ['Yaylı ya da kollu klemensler: 2, 3 ve 5 uçlu; kesit aralığı damarlarına uygun', 'Yan keski, soyma pensesi, makaron, numaralı halka', 'İki kutuplu test cihazı, süreklilik ölçer, varsa yalıtım ölçer', 'Yeni buat kapağı, gerekirse yükseltme çerçevesi', 'Fırça ve elektrik süpürgesi: buat sıva tozuyla doludur'] },
        { h: 'Buatı bulmak' },
        { p: 'Kapak boyanmış ya da duvar kâğıdının altında olabilir. Tavandan 20–30 cm aşağıya, kapıya yakın yere, anahtarların tam üstüne bak; el feneriyle duvara yandan ışık tut, dairesel çatlak görünür. Dolap ve fayans arkasındaki buat kırmadan bulunmuyorsa kablo bulucuyla anahtar kutusundan yukarı doğru izini sür.' },
        { h: 'Adımlar' },
        { steps: [
          '**Enerjiyi kes ve doğrula.** Buattan çoğu zaman iki linye geçer (aydınlatma ve priz). İkisini de indir, kutudaki **bütün** damarları ölç.',
          'Fotoğraf çek. Kabloları geldiği yöne göre adlandır: “panodan”, “anahtara”, “lambaya”, “sonraki buata”.',
          'Ekleri açmadan önce gruplarını yaz: hangi damarlar birlikteydi? Bilmediğin bir ek varsa sökme, önce süreklilikle nereye gittiğini bul.',
          '**Bir grubu bitir, sonra diğerine geç.** Bandı sök, büküm yerini kes, damarı düzelt, klemensin ölçüsü kadar soy.',
          'Kararmış ve sertleşmiş kısmı kes. Damar kısa kaldıysa aynı kesit ve renkte ek damarla uzat; bu ek de buatın içinde kalır.',
          'Grubu klemense tak, her damarı çek. Yaylı klemensin saydam gövdesinden bakırın sona dayandığını gör.',
          'Nötrleri **linye linye** ayrı klemenste topla. İki linyenin nötrü tek eke girmişse ayır (bkz. **Dağıtım panosu**, nötr ayrımı).',
          'PE’lerin hepsi tek klemenste; boşta PE kalmasın.',
          'Damarları kıvırıp yerleştir, klemenslerin ağzı aşağı ya da yana baksın, kapağın içine linye adlarını yaz, kapağı kapat.',
        ] },
        { fig: figBuat, caption: 'Solda bulduğun: bükülüp bantlanmış ekler, iki linyenin nötrü bir arada, boşta kalmış toprak. Sağda bıraktığın: faz grubu, her linyenin kendi nötrü ve hepsi bağlı PE grubu.' },
        { table: { head: ['Açınca gördüğün', 'Ne anlatır', 'Yapılacak iş'], rows: [
          ['Bandı gevşemiş, altı siyah büküm', 'Yıllardır ısınan ek', 'Kes, klemenslerle yenile; o hattaki yükü de sor'],
          ['Vidalı klemenste yarısı ezik damar', 'Aşırı sıkma ya da tek vidaya iki damar', 'Ezik kısmı kes, uç sayısı yeterli klemens kullan'],
          ['Yeşil-mavi pas', 'Nem', 'Suyun geldiği yeri bul; nemli yerde IP korumalı buat'],
          ['Bakır ile alüminyum doğrudan birleşik', 'Oksitlenen, gevşeyen ek', 'Al-Cu’ya uygun klemens; iş yetkili ustanın'],
          ['Çok telli damar vidada açılmış', 'Yüksüksüz bağlantı', 'Yüksük tak ya da kollu klemens kullan'],
          ['Buat tıka basa dolu, kapak kapanmıyor', 'Klemens ısınır, damar ezilir', 'Daha derin buat ya da yanına ikinci buat'],
          ['Zayıf akım kablosu da buradan geçiyor', 'Yanlış ortak kullanım', 'Ayır; data ve enerji aynı buatta durmaz'],
        ] } },
        { h: 'Bitince test' },
        { list: ['Enerji vermeden: grupların kendi içinde süreklilik, gruplar arasında açık devre. Elektronik cihazlar ayrıldıysa 500 V ile yalıtım en az 1 MΩ.', 'Enerji ver; bu buattan beslenen **her** lamba ve prizi tek tek dene.', 'Ağır bir yükle (2 kW ısıtıcı) 15 dakika çalıştır, varsa termal kamerayla kapağa bak. Ekler çevresiyle aynı sıcaklıkta olmalı.', 'RCD atıyorsa nötrleri karıştırmışsındır; yeniden aç.'] },
        { box: 'tip', title: 'Bir buatta sorun varsa komşusuna da bak', text: 'Aynı usta, aynı yıl, aynı yöntemle bütün evin buatlarını yaptı. Birinde bantlı ek bulduysan diğerlerinde de vardır. Müşteriye hepsini tek seferde yenilemeyi öner; tek buat için iki kez gelmekten ucuzdur.' },
        { box: 'mistake', title: 'Eki sıkıştırıp kapağı kapatmak', text: 'Gevşek bükümü pense ile sıkıp üstüne yeni bant sarmak bir hafta idare eder. Bant yük altında yumuşar, büküm yeniden açılır. Gevşek ek **kesilir ve klemenslenir**, sıkıştırılmaz.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Kapak açılınca sıcak hava ve yanık kokusu geliyorsa; ekler alüminyumsa; buattan üç faz geçiyorsa; damarların yalıtımı dokununca dökülüyorsa; kutuda kimsenin bilmediği canlı bir damar kalıyorsa. Apartman koridorundaki buat ortak tesisattır, yönetimin yetkilisi olmadan açılmaz.' },
      ],
    },
    {
      id: 'sigorta-linye',
      title: 'Otomatik sigorta değiştirme ve panoya yeni linye',
      blocks: [
        { box: 'warn', title: 'Yetki notu', text: 'Pano içinde çalışmak yetkili işidir: MYK belgeli ya da ustalık belgeli tesisatçı yapar. Yeni linye **tesisat değişikliğidir**; projeye işlenir. Kurulu güç artıyorsa proje değişikliği ve dağıtım şirketine başvuru gerekebilir. Ana şalterin giriş uçları, ana şalter kapalıyken de canlıdır; oraya dokunan her iş, sayaç sonrasındaki kesicinin yetkili kişi tarafından açılıp kilitlenmesini ister. Sayaç ve mühürlü kısma hiç dokunulmaz.' },
        { p: 'Otomatik sigorta seyrek bozulur. “Sigorta atıyor, değiştir” diyen müşterinin sigortası çoğu zaman görevini yapıyordur; önce sebebi ara (**Arıza bulma ve onarım**). Sigortayı şu durumda değiştirirsin: kol kurulmuyor ve çıkışı ayrılmışken de kurulmuyorsa, gövde kararmış ya da çatlamışsa, kapalı konumda çıkışında gerilim yoksa, klemens vidası dönmüyorsa.' },
        { h: 'Malzeme ve alet' },
        { list: ['Aynı değerde otomatik sigorta; bara ile uyumlu gövde', 'Tork tornavidası, izoleli takım, iki kutuplu test cihazı, pens ampermetre', 'Yeni linye için: 2,5 mm² L, N, PE (ya da NYM), kanal ya da boru, etiket, kör kapak', 'Yalıtkan örtü: canlı kalan uçların önüne'] },
        { h: 'Yenisi eskisinin aynısı mı?' },
        { table: { head: ['Özellik', 'Nerede yazar', 'Kural'], rows: [
          ['Anma akımı', 'B16’daki 16', 'Aynı kalır. Büyütmek için önce kablo kesiti büyütülür'],
          ['Açma eğrisi', 'B16’daki B', 'Aynı kalır; motorlu cihazda C gerekiyorsa çevrim empedansı yeniden hesaplanır'],
          ['Kesme kapasitesi', 'Dikdörtgen içinde 6000 ya da 10000', 'Eskisinden küçük olmaz; pano yerindeki kısa devre akımından büyük olur'],
          ['Kutup sayısı', '1, 1+N, 2, 3', 'Aynı; 1+N yerine 1 takılacaksa nötr yeniden düzenlenir'],
          ['Klemens ve bara', 'Gövde yüksekliği, bara tipi', 'Bara dişi klemensin doğru yuvasına tam girer; girmiyorsa bara da değişir'],
        ] } },
        { h: 'Sigorta değiştirme adımları' },
        { steps: [
          'Linyedeki yükleri kapat. **Ana şalteri indir, kilitle.** Pano kapağını aç, test cihazıyla baradaki ve klemenslerdeki gerilimsizliği doğrula; canlı kalan giriş uçlarını yalıtkan örtüyle kapat.',
          'Fotoğraf çek, damarları numarala.',
          'Çıkış damarını sök. Bara vidalarını gevşet; sigortayı raydan kurtar. Bara dişi yan sigortalara da girdiği için komşu vidaları da gevşetmen gerekebilir.',
          'Damar ucuna bak: kararmışsa kes, yeniden soy; çok telliyse yüksük.',
          'Yeni sigortayı raya geçir, bara dişini **klemensin içine** sok (arkasına değil), vidaları gövdede yazan torkla sık. Gevşettiğin komşu vidaları da torkla.',
          'Çıkış damarını tak, çek, etiketi yerine koy, kapağı kapat, enerji ver.',
        ] },
        { h: 'Yeni linye ekleme adımları' },
        { steps: [
          '**Yükü ve yeri hesapla:** cihazın gücü, hat uzunluğu, kesit, sigorta. Boş modül var mı? Ana sigorta bu yükü kaldırır mı?',
          '**Güzergâhı döşe:** boru ya da kanal, sonra L–N–PE’yi birlikte çek. Pano içinde sigortaya ve baralara rahat ulaşan pay bırak.',
          '**Cihaz ucunu bitir:** prizi ya da bağlantı kutusunu tak. Linyeyi panoya bağlamadan ölç: PE sürekliliği, L–N, L–PE, N–PE yalıtımı (500 V, en az 1 MΩ).',
          '**Panoyu enerjisiz yap** (yukarıdaki gibi) ve doğrula.',
          'Sigortayı raya tak, girişini baraya ya da aynı RCD’nin çıkış fazına bağla.',
          'Fazı sigortanın çıkışına, **nötrü o RCD’nin nötr barasına**, PE’yi PE barasına bağla.',
          'Etiketle: “Bulaşık makinesi, B16, 2,5 mm², RCD 1”. Pano şemasını ve projeyi güncelle.',
          'Enerji ver; sırayla ana şalter, RCD, yeni sigorta. Polarite, çevrim empedansı, RCD açma süresi ölçülür ve kaydedilir.',
        ] },
        { fig: figLinye, caption: 'Yeni linyenin üç damarı üç ayrı yere gider: faz kendi sigortasına, nötr bağlı olduğu RCD’nin nötr barasına, PE toprak barasına. Taralı bölge ana şalterin girişidir ve ana şalter kapalıyken de canlıdır.' },
        { example: {
          title: 'Bulaşık makinesine yeni linye',
          q: `${YL.P} W’lık bulaşık makinesi için panodan ${YL.L} m uzağa linye çekilecek. Döşeme sıva altı boruda tek damarlar (B1). ${fmt(YL.A, 1)} mm² ve ${YL.In} A uygun mu?`,
          given: [`P = ${YL.P} W, cos φ ≈ 1`, `L = ${YL.L} m`, `B1, 2 yüklü damar: ${fmt(YL.A, 1)} mm² için Iz ≈ ${YL.Iz} A`, `Yönetmelik sınırı %${fmt(LIM, 1)}, standart (bilgi eki) %${LIMSTD}`],
          steps: [
            `Akım: ${YL.P} / ${U} ≈ ${fmt(YL.I, 1)} A.`,
            `Kural Ib ≤ In ≤ Iz: ${fmt(YL.I, 1)} ≤ ${YL.In} ≤ ${YL.Iz}, sağlanıyor.`,
            `Düşüm: 200 × ${YL.L} × ${YL.P} / (${K} × ${fmt(YL.A, 1)} × ${U}²) ≈ %${fmt(YL.dU, 2)}; %${fmt(LIM, 1)} sınırının altında.`,
            `Aynı linye bir gün ${YL.In} A’e kadar yüklenirse düşüm %${fmt(YL.dUtam, 2)} olur ve %${fmt(LIM, 1)}’i aşar; 4 mm² ile %${fmt(YL.dU4, 2)}.`,
          ],
          result: `Tek cihaz için 3 × ${fmt(YL.A, 1)} mm² ve B${YL.In} uygun. Hattı başka işlere de kullanacaksan 4 mm² çek. Yapı bağlantı kutusundan panoya kadar olan kolonun düşümü de bu paya eklenir.`,
        } },
        { checklist: { id: 'uygulama-linye', title: 'Yeni linyeye enerji vermeden önce', items: [
          'Kesit, sigorta ve döşeme yöntemi hesaplandı, kâğıtta duruyor',
          'Nötr, linyenin kendi RCD’sinin barasında',
          'PE sürekliliği ve üç yalıtım ölçümü yapıldı, yazıldı',
          'Bara dişi klemensin içinde, bütün vidalar torklandı',
          'Yeni sigorta etiketli, pano şeması güncel',
          'Boş modüllerde kör kapak var',
          'Ana sigorta ve sözleşme gücü yeni yükü kaldırıyor',
        ] } },
        { box: 'mistake', title: 'Yeni linyeyi komşu sigortadan “paylaştırmak”', text: 'Panoda yer yok diye iki linyenin fazını tek sigortanın çıkışına sıkıştırmak, iki kablonun yükünü bir korumaya bindirir ve klemenste iki damardan biri gevşek kalır. Yer yoksa pano büyütülür ya da ek pano konur.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Panoda ana şalter yoksa, giriş damarının yalıtımı erimişse, bara kararmışsa, iki farklı marka bara zorla uydurulmuşsa, pano gövdesi metal ve topraksızsa. Bunlar tek sigorta değil **pano yenileme** işidir (bkz. **Dağıtım panosu**).' },
      ],
    },
    {
      id: 'rcd-ekleme',
      title: 'Kaçak akım rölesi ekleme ve değiştirme',
      blocks: [
        { p: 'Eski panoya 30 mA kaçak akım rölesi (RCD) eklemek, bir evde yapılabilecek en değerli küçük iştir. Elektrik İç Tesisleri Yönetmeliği ana dağıtımda yangına karşı 300 mA, daire panosunda hayat koruma için 30 mA ister; ikisi arasında seçicilik olur. Röle tipleri **Sigortalar, kaçak akım ve aşırı gerilim** bölümünde. Bu iş pano içi iştir; yetki notu bir önceki kısımdaki gibidir.' },
        { h: 'Malzeme ve alet' },
        { list: [
          'RCD: 30 mA, **A tipi** (çamaşır makinesi, inverter gibi elektronik yükler için), anma akımı önündeki sigortadan küçük olmayan (örnek: 40 A ana sigortaya 40 A ya da 63 A).',
          'Kutup: tek fazlı panoda 2, üç fazlı panoda 4.',
          'RCD’nin çıkışına yeni nötr barası, mavi ve kahverengi pano içi damar, yüksük, etiket.',
          'Tork tornavidası, iki kutuplu test cihazı, yalıtım ölçer, RCD test cihazı.',
        ] },
        { h: 'Takmadan önce: nötrleri ve yalıtımı yokla' },
        { p: 'RCD takılan eski evlerin çoğunda röle ilk gün atar ve suç röleye kalır. Oysa röle, yıllardır süren kaçağı ya da karışık nötrü göstermiştir. Bu yüzden **önce ölç, sonra tak:** enerjisiz panoda her linyenin nötrünü baradan ayır, L–PE ve N–PE yalıtımını ölç. 1 MΩ’un altında kalan linyeyi onarmadan röleyi suçlama.' },
        { h: 'Adımlar' },
        { steps: [
          '**Panoyu enerjisiz yap, kilitle, doğrula.** Ana şalterin girişi canlı kalır, örtüyle kapat.',
          'Linye nötrlerini etiketleyerek eski nötr barasından sök. Hangi nötr hangi sigortanın, tek tek yaz.',
          'RCD’yi ana şalter ile sigorta sırası arasına, raya yerleştir. Giriş ve çıkış yönünü gövdedeki şemadan oku; N ucu işaretlidir.',
          'Ana şalterden gelen L ve N’yi RCD’nin **girişine** bağla.',
          'Çıkıştaki L’yi taraklı baraya, çıkıştaki N’yi **yeni nötr barasına** bağla. Linye nötrlerinin hepsi bu yeni baraya gelir; eski barada hiçbir linye nötrü kalmaz.',
          'PE röleden geçmez. PE barası yerinde kalır.',
          'Vidaları torkla, çekme kontrolü yap, kapağı kapat.',
          'Bütün sigortalar inikken RCD’yi kur. Sonra linyeleri tek tek kaldır.',
          'Test butonuna bas: röle anında açmalı. RCD test cihazıyla ölç: 30 mA’de 300 ms içinde, 5 katı akımda 40 ms içinde.',
        ] },
        { fig: figRcd, caption: 'Solda doğru: faz da nötr de röleden geçer ve aynı yoldan döner. Sağda en sık yapılan hata: linyenin nötrü eski barada bırakılmıştır, akım röleden gider ama röleden dönmez. Sigorta kalkar, ilk ciddi yükte röle atar.' },
        { table: { head: ['Taktıktan sonra ne oldu?', 'Anlamı', 'Sıradaki adım'], rows: [
          ['Sigortalar inikken bile kurulmuyor', 'Bir linyenin nötrü PE’ye değiyor (nötr sigortadan geçmez)', 'Nötrleri baradan tek tek ayır, N–PE yalıtımı ölç'],
          ['Belli bir sigorta kalkınca atıyor', 'O linyede L–PE kaçağı ya da kaçaklı cihaz', 'Fişleri çek, yeniden dene; hâlâ atıyorsa kablo'],
          ['Yük çalışınca atıyor, boşta duruyor', 'O linyenin nötrü rölenin çıkış barasında değil', 'Nötrü doğru baraya al'],
          ['Haftada bir, sebepsiz', 'Küçük kaçakların toplamı ya da nem', 'Pensle kaçağı ölç, linyeleri iki röleye böl'],
          ['Test butonu attırmıyor', 'Nötr bağlı değil ya da röle arızalı', 'N girişini kontrol et, sonra röleyi değiştir'],
        ] } },
        { h: 'Var olan röleyi değiştirirken' },
        { list: [
          'Anma akımı, 30 mA ve kutup sayısı aynı; tip AC ise yenisini A al.',
          'Eskinin giriş-çıkış yönünü fotoğrafla. Bazı modellerde giriş alttan, bazılarında üstten; yenisi farklı olabilir.',
          'N ucu eskisinde solda, yenisinde sağda olabilir. Damarı yere göre değil **işarete göre** tak.',
          'Üç fazlı röleyi tek fazlı panoda kullanıyorsan test butonunun hangi kutuplardan beslendiğine şemadan bak; yanlış kutupta buton çalışmaz.',
        ] },
        { box: 'mistake', title: 'Atıyor diye röleyi büyütmek ya da köprülemek', text: '30 mA’lik rölenin yerine 300 mA takınca atma biter, koruma da biter: 300 mA yangın içindir, insan hayatını korumaz. Köprülemek zaten korumayı söküp atmaktır. Atan linyeyi kapalı tut, kaçağı bul.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Evde toprak hattı yoksa röle takılabilir ama sistem hâlâ eksiktir; bunu yazılı söyle ve yenileme planla. TT sistemde (kendi toprak elektrodu olan ev) topraklama direnci ölçülmeden iş bitmez. Ana panodaki 300 mA rölesi ortak alandadır, yönetim ve yetkili firma değiştirir.' },
      ],
    },
    {
      id: 'hasarli-kablo',
      title: 'Kopuk ya da hasarlı kabloyu bulma ve onarma',
      blocks: [
        { p: 'Raf asmak için delinen duvar, çakılan süpürgelik çivisi, fare dişi, kapıya sıkışan kablo. Hasar iki türlü görünür: **temas** (sigorta ya da RCD atar) ya da **kopukluk** (bir noktadan sonrası ölü). Önce hangi iki kutu arasında olduğunu daraltırsın, sonra metre metre yaklaşırsın.' },
        { h: 'Malzeme ve alet' },
        { list: ['Yalıtım ölçer ve 0,01 Ω okuyan düşük direnç ölçer (tesisat test cihazı)', 'Kablo bulucu (sinyal üreteci + alıcı) ya da metal-kablo dedektörü', 'Kılavuz yay, yeni damarlar, klemens, buat ve kapağı', 'Şerit metre, duvar kalemi, küçük kırıcı'] },
        { h: 'Hangi yöntem, hangi hasar?' },
        { table: { head: ['Hasar', 'Yöntem', 'Nasıl çalışır'], rows: [
          ['Yeni delik ya da çivi var', 'Göz ve hafıza', 'Son bir haftada duvara ne yapıldı, sor. Çoğu arıza burada biter'],
          ['İki damar birbirine değiyor', 'İki uçtan direnç ölçümü', 'Dirençten uzaklık hesaplanır (aşağıdaki formül)'],
          ['Damar kopuk, uçlar açık', 'İki uçtan kapasite ölçümü', 'Kapasite uzunlukla orantılıdır: x = L · C1 / (C1 + C2)'],
          ['Damar kopuk ya da değiyor, güzergâh bilinmiyor', 'Kablo bulucu', 'Sinyal kopuk noktada zayıflar ya da kaybolur; devre enerjisiz'],
          ['Yük altında ısınan ek', 'Termal kamera', 'Kapağı açmadan sıcak nokta görünür'],
          ['Yalıtım düşük ama temas yok', 'Yarılayarak ayırma', 'Buatları sırayla ayır, her parçayı 500 V ile ölç'],
        ] } },
        { h: 'Adımlar' },
        { steps: [
          '**Enerjiyi kes ve doğrula**, o linyedeki bütün cihazların fişini çek, lambaları sök.',
          'Panoda linyenin L, N ve PE’sini ayır. Yalıtım ölç: L–N, L–PE, N–PE. Hangi çift bozuk?',
          'Hattı ortadaki buattan ikiye ayır, iki yarıyı ayrı ölç. Bozuk yarıyı yine böl. İki kutu arasına indir.',
          'O iki kutu arasında damarları iki uçtan da serbest bırak. Temas varsa direnç yöntemiyle uzaklığı bul, kopuksa kapasite ya da kablo bulucu kullan.',
          'Çıkan metreyi **boru güzergâhı boyunca** ölç (duvarda düz çizgi değil: önce yukarı, sonra yatay). İşaretlediğin yerde çivi, vida, dübel izi ara.',
          'Onar (aşağıda), sonra iki kutu arasını yeniden ölç.',
          'Panoya bağla, enerji ver, test et.',
        ] },
        { fig: figHasar, caption: `Boş uçlu hattın iki ucundan L–PE döngü direnci ölçülür. Panodan ${fmt(HY.RA, 3)} Ω, buattan ${fmt(HY.RB, 3)} Ω okunuyor; küçük olan uç hasara daha yakındır.` },
        { formula: 'x = L / 2 + κ · A · (R1 − R2) / 4', where: `x: birinci uçtan hasara uzaklık (m) · L: iki kutu arası kablo boyu (m) · κ: bakır için ${K} m/(Ω·mm²) · A: kesit (mm²) · R1, R2: iki uçtan ölçülen döngü dirençleri (Ω)` },
        { p: 'İki ölçümün farkı alındığı için hasar noktasındaki temas direnci formülden düşer; tek uçtan ölçüp hesaplamak bu yüzden yanıltır. Prob direncini ölçümden önce sıfırla.' },
        { example: {
          title: 'Çivi nerede?',
          q: `Pano ile koridor buatı arasında ${HY.L} m, ${fmt(HY.A, 1)} mm² hat var. L ile PE değiyor. Panodan ${fmt(HY.RA, 3)} Ω, buattan ${fmt(HY.RB, 3)} Ω okudun. Hasar panodan kaç metrede?`,
          given: [`L = ${HY.L} m`, `A = ${fmt(HY.A, 1)} mm²`, `R1 = ${fmt(HY.RA, 3)} Ω, R2 = ${fmt(HY.RB, 3)} Ω`],
          steps: [
            `Fark: ${fmt(HY.RA, 3)} − ${fmt(HY.RB, 3)} = −${fmt(HY.RB - HY.RA, 3)} Ω (eksi: hasar panoya yakın).`,
            `κ · A · fark / 4 = ${K} × ${fmt(HY.A, 1)} × (−${fmt(HY.RB - HY.RA, 3)}) / 4 ≈ −${fmt(HY.L / 2 - HY.xb, 1)} m.`,
            `x = ${HY.L} / 2 − ${fmt(HY.L / 2 - HY.xb, 1)} ≈ ${fmt(HY.xb, 1)} m.`,
          ],
          result: `Panodan yaklaşık ${fmt(HY.xb, 0)} m, buattan ${fmt(HY.L - HY.xb, 0)} m. Ölçü hatası ±1 m olabilir; duvarda bu aralıkta iz ara.`,
        } },
        { calc: { title: 'Hasar yerini dirençten bul', inputs: [
          { k: 'L', label: 'İki uç arası kablo boyu', v: HY.L, unit: 'm' },
          { k: 'A', label: 'Kesit', v: 2.5, options: [[1.5, '1,5 mm²'], [2.5, '2,5 mm²'], [4, '4 mm²'], [6, '6 mm²']] },
          { k: 'R1', label: 'Birinci uçtan ölçülen', v: HY.RA, unit: 'Ω' },
          { k: 'R2', label: 'İkinci uçtan ölçülen', v: HY.RB, unit: 'Ω' },
        ], out: (v) => {
          if (!(v.L > 0) || !(v.A > 0) || !(v.R1 >= 0) || !(v.R2 >= 0)) return 'Uzunluğu ve iki direnci gir.';
          const x = hasarX(v.L, v.A, v.R1, v.R2);
          if (x < 0 || x > v.L) return `Sonuç hattın dışında (${fmt(x, 1)} m). Prob direncini sıfırla, kesiti ve kablo boyunu kontrol et.`;
          const rt = v.R1 - (2 * x) / (K * v.A);
          return `Hasar birinci uçtan ≈ **${fmt(x, 1)} m**, ikinci uçtan ≈ **${fmt(v.L - x, 1)} m**. Temas noktasının direnci ≈ ${fmt(Math.max(0, rt), 2)} Ω. Boru güzergâhı boyunca ölç.`;
        } } },
        { h: 'Onarım: doğru üç yol' },
        { list: [
          '**Kabloyu yenile (en iyisi).** Hat borudaysa eski damarı kılavuz olarak kullanıp yenisini çek. Duvar kırılmaz, ek yapılmaz.',
          '**Hasar yerine buat koy.** Boru yoksa ya da tıkalıysa hasar noktasına kutu aç, damarları kes, klemensle birleştir, **kapağı görünür** bırak.',
          '**Hattı iptal et, yeni güzergâh çek.** Sıva üstü kanalla dolaş. Eski damarların iki ucunu yalıt ve “iptal” yaz.',
        ] },
        { box: 'mistake', title: 'Bantla sarıp sıvamak', text: 'Çivinin deldiği yeri bantlayıp üstünü alçılamak gizli ek demektir. Sıva nem çeker, bant tutmaz, kaçak bir kış sonra geri gelir ve bu kez yerini kimse bilmez. Ek yalnız **açılabilen** bir kutuda olur.' },
        { h: 'Bitince test' },
        { p: 'Üç yalıtım ölçümü en az 1 MΩ (sağlam konut hattında onlarca MΩ görürsün), PE sürekliliği, polarite, RCD testi. Ölçtüğün değerleri ve hasarın yerini fotoğrafla birlikte teslim kâğıdına yaz.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Kablo delinirken ark ve ıslık sesi olduysa dokunma, ana şalteri indir. Hasar kolon hattında, sayaç öncesinde, asansör ya da yangın hattındaysa yetkili firma onarır. Toprak altı kabloda ek reçineli muf ister; onu yapan ekip çağrılır.' },
      ],
    },
    {
      id: 'kanalla-priz',
      title: 'Sıva üstü kanalla yeni priz çekme',
      blocks: [
        { p: 'Kiralık ev, yeni boyanmış salon, taş duvar: kırmadan priz istenir. Sıva üstü kablo kanalı temiz ve hızlıdır, doğru yapılırsa kalıcıdır. İşin püf noktası prizi nereden besleyeceğine karar vermektir.' },
        { h: 'Malzeme ve alet' },
        { list: ['Kapaklı PVC kanal, iç-dış köşe, dirsek ve sonlandırma parçaları (halojensiz tip kaçış yolunda)', 'Sıva üstü priz kasası ve topraklı priz', 'NYM 3 × 2,5 mm² ya da 2,5 mm² tek damarlar (L, N, PE)', 'Dübel-vida, gönye testere ya da ince dişli testere, terazi, şerit metre, dedektör'] },
        { h: 'Nereden besleyeceksin?' },
        { table: { head: ['Kaynak', 'Uygun mu?', 'Neden'], rows: [
          ['Aynı odadaki priz', 'Evet, sorti sınırı ve yük uygunsa', 'Kesit 2,5 mm², sigorta 16 A, toprak var'],
          ['Aydınlatma buatı ya da anahtar', 'Hayır', 'Sigorta ve sorti kesiti aydınlatma içindir; anahtarda çoğu zaman nötr ve PE yok'],
          ['Panodan yeni linye', 'Isıtıcı, klima, çamaşır makinesi için tek doğru yol', 'Sürekli büyük yük kendi hattını ister'],
          ['Topraksız eski priz', 'Hayır', 'Yeni priz de topraksız kalır; önce linye yenilenir'],
          ['Uzatma kablosunu kanala gömmek', 'Hayır', 'Seyyar kablo sabit tesisat değildir; ek yeri fişte kalır, ısınır'],
        ] } },
        { example: {
          title: 'Var olan linyeden bir priz daha',
          q: `Salon priz linyesinde ${KN.sorti} sorti var. Son priz panodan ${KN.L1} m uzakta. Yeni priz kanalla ${KN.L2} m öteye konacak ve oraya ${KN.P} W’lık elektrikli süpürge takılacak. Uygun mu?`,
          given: [`${KN.sorti} sorti, B16, ${fmt(KN.A, 1)} mm²`, `L = ${KN.L1} + ${KN.L2} = ${KN.L} m`, `Yönetmelikteki sınır: priz linyesinde en çok ${KN.maxSorti} sorti; gerilim düşümü %${fmt(LIM, 1)}`],
          steps: [
            `Sorti: ${KN.sorti} + 1 = ${KN.sorti + 1} ≤ ${KN.maxSorti}, uygun.`,
            `Akım: ${KN.P} / ${U} = ${fmt(KN.I, 1)} A ≤ 16 A.`,
            `Düşüm: 200 × ${KN.L} × ${KN.P} / (${K} × ${fmt(KN.A, 1)} × ${U}²) ≈ %${fmt(KN.dU, 2)} ≤ %${fmt(LIM, 1)}.`,
          ],
          result: `Uygun. Ama bu linyede aynı anda ikinci bir ısıtıcı çalışacaksa toplam 16 A’i aşar; o zaman panodan yeni linye çekilir.`,
        } },
        { h: 'Kanal ölçüsü' },
        { table: { head: ['Kanal (dış ölçü)', 'İç ölçü (yaklaşık)', '1 × NYM 3×1,5', '1 × NYM 3×2,5', '2 × NYM 3×2,5', '3 adet 2,5 mm² tek damar'], rows: kanal.map(([ad, a, b]) => [ad, `${fmt(a, 1)} × ${fmt(b, 1)} mm`, dolHucre(a, b, D.nym15, 1), dolHucre(a, b, D.nym25, 1), dolHucre(a, b, D.nym25, 2), dolHucre(a, b, D.tek25, 3)]) } },
        { p: `Tablo iç alanın yüzde kaçının dolduğunu gösterir; yaklaşık kablo dış çapları (3×1,5 için ${fmt(D.nym15, 1)} mm, 3×2,5 için ${fmt(D.nym25, 1)} mm) kullanıldı. %${DOL}’in üstü “dar”dır: kapak zor kapanır, kablo ısınır. Kendi kanalının ölçüsünü paketten oku.` },
        { h: 'Adımlar' },
        { steps: [
          'Güzergâhı çiz: süpürgelik üstü, kapı kenarı, tavan köşesi. Kapının önünden yerden geçme. Köşe sayısını azalt.',
          'Dedektörle duvarı tara; dübel deliği sıva altındaki eski kabloya denk gelmesin.',
          'Kanalı ölç, 45° ya da düz kes, çapağını al. Tabanı 40–50 cm arayla dübelle; yapışkan bant tek başına yetmez, yazın bırakır.',
          'Yeni priz kasasını terazide vidala; kanal kasaya **girsin**, arada çıplak kablo görünmesin.',
          'Kabloyu yerleştir, kapakları tak. Dış kılıf kasanın içine kadar devam eder.',
          '**Enerjiyi kes ve doğrula.** Mevcut prizi sök, damarlarını ölç.',
          'Mevcut prizde uçlar çift girişliyse yeni damarları oraya, değilse arkaya sığan klemense bağla. PE’yi klemensle dallandır.',
          'Yeni prizi bağla: PE, N, L. İki prizi de yerine tak.',
          'Enerji ver, iki prizi de ölç.',
        ] },
        { fig: figKanal, caption: 'Kanal güzergâhı: mevcut prizden süpürgelik üstünde yatay, kapının kenarından yukarı ve üstünden, köşe parçasıyla aşağı, yeni prize düşey. Eğik kanal çekilmez; sonradan duvara bakan herkes kablonun nereden geçtiğini görür.' },
        { h: 'Bitince test' },
        { list: ['Yeni prizde L–N ve L–PE yaklaşık 230 V, N–PE yaklaşık 0 V.', 'PE sürekliliği: yeni prizden panoya.', 'Yük altında gerilim: 2 kW ısıtıcı takılıyken yeni prizde birkaç volttan fazla düşüş varsa ek yerlerinden biri gevşektir.', 'Kapaklar oturmuş, kanalın iki ucu kapalı.'] },
        { box: 'mistake', title: 'Data kablosunu da aynı göze koymak', text: 'Priz kablosu ile internet kablosu tek gözlü kanalda yan yana gitmez. Bölmeli kanal kullan ya da ikinci bir kanal çek (bkz. **Zayıf akım tesisatı**).' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Banyo, mutfak eviye çevresi, balkon ve bodrumda kanal her zaman uygun değildir; bölge ve IP kuralları için **Özel yerler ve sistemler** bölümüne bak. Kaçış koridorunda kanal malzemesi yangın yönetmeliğine tabidir. Mevcut prizde toprak yoksa bu iş linye yenilemeye döner.' },
      ],
    },
    {
      id: 'eski-ev',
      title: 'Eski evin tesisatını yenileme planı',
      blocks: [
        { p: 'Kırk yıllık bir dairede iki damarlı kablo, buşonlu sigorta, bantlı buatlar ve toprağı olmayan prizler bulursun. Yama yapmak yerine **planlı yenileme** hem ucuz hem güvenlidir. Boru, kablo ve kutu işçiliği **Konut iç tesisatı** bölümünde; burada işin sırasını, geçici enerjiyi ve ekipler arası iş bölümünü kuruyoruz.' },
        { h: 'Yenileme kararı: ne görürsen tamamı değişir?' },
        { list: [
          'Prizlerde toprak yok ya da yalnız mutfak-banyoda var.',
          'Kaçak akım rölesi yok; panoda buşonlu ya da telle sarılmış sigorta var.',
          'Yalıtım ölçümünde bir ya da daha çok linye 1 MΩ’un altında.',
          'Damar yalıtımı bükünce çatlıyor; iletkenler bez ya da kauçuk kaplı; alüminyum var.',
          'Bütün ev bir-iki sigortadan besleniyor; aydınlatma ile priz karışık.',
          'Yeni cihazlar geliyor: klima, elektrikli ocak, şarj ünitesi.',
        ] },
        { h: 'Yeni düzenin alt sınırları' },
        { p: 'Tablonun ilk dört satırı Elektrik İç Tesisleri Yönetmeliği’nden, sonuncusu yaygın proje kuralıdır. Projede yürürlükteki metni esas al.' },
        { table: { head: ['Hat', 'Alt sınır', 'Not'], rows: [
          ['Aydınlatma', 'Linye en az 2,5 mm², sorti en az 1,5 mm² bakır', 'Konutta en az iki aydınlatma linyesi; linyede en çok 9 sorti'],
          ['Priz', 'Linye ve sorti en az 2,5 mm² bakır', 'Linyede en çok 7 sorti; her priz topraklı'],
          ['Kolon (sayaçtan panoya)', 'En az 4 mm² bakır', 'Bugünkü yükte çoğu zaman 6–10 mm² gerekir; hesapla'],
          ['Kaçak akım koruması', 'Dairede 30 mA, ana dağıtımda 300 mA', 'Aydınlatmayı iki röleye böl'],
          ['Büyük cihazlar', 'Her birine ayrı linye', 'Fırın, bulaşık, çamaşır, klima, su ısıtıcı'],
        ] } },
        { box: 'note', text: 'Tam yenileme projeli iştir. Kim proje çizer, kim imzalar, kurulu güç değişince dağıtım şirketine ne verilir: **Mevzuat, meslek ve iş yönetimi** bölümüne ve yürürlükteki metne bak. Apartmanda kolon hattı ve ana pano ortak tesisattır, tek daire kendi başına değiştiremez.' },
        { h: 'İş sırası' },
        { steps: [
          '**Keşif ve ölçüm.** Eski linyeleri tek tek bul, planını çiz, yalıtım ve toprak ölç, fotoğrafla. Yeni planı müşteriyle oda oda konuş.',
          '**Geçici pano.** Duvardaki eski tesisata güvenerek kırım yapılmaz. Ana şalterden beslenen, 30 mA RCD’li küçük bir pano kur: iki-üç priz, bir ışık. Eski linyelerin hepsini panodan ayır.',
          '**Söküm.** Ayrılan linyelerin gerilimsiz olduğunu ölç, kapakları ve buatları sök. Eski boru sağlamsa kılavuz yayla dene; kullanılabilen boru iki gün kazandırır.',
          '**Kanal, boru, kutu.** Güzergâh şeritlerine uy, taşıyıcıda kanal açma.',
          '**Kontrol ve fotoğraf.** Sıvadan önce, metreyle birlikte. Boruların hepsinden çekme teli geçiyor mu?',
          '**Sıva ve kuruma.** Bu günlerde yeni panonun iç montajını tezgâhta yap.',
          '**Kablo çekme, uçlandırma, yalıtım ölçümü.** Boya başlamadan ölç; bozuk hat bu aşamada iki saatlik iştir, boyadan sonra iki günlük.',
          '**Boya, sonra anahtar-priz-armatür ve pano bağlantısı.**',
          '**Test, rapor, teslim.** Geçici pano en son sökülür.',
        ] },
        { fig: figTakvim, caption: `Boş bir 3+1 daire için örnek takvim: ${TKson} iş günü, bunun ${TKel} günü elektrikçinin. Ortadaki boşluk sıvanın kurumasıdır; o günlerde pano hazırlanır. Süreleri kendi ekibine göre değiştir.` },
        { h: 'Kim ne yapar?' },
        { table: { head: ['Aşama', 'Usta', 'Kalfa ya da çırak', 'Diğer ekip'], rows: [
          ['Keşif', 'Ölçüm, plan, yük hesabı', 'Fotoğraf, metraj, etiket', 'Müşteri: cihaz listesi'],
          ['Geçici enerji', 'Ana şalter tarafı, RCD testi', 'Kablo serme, priz kontrolü', '—'],
          ['Kırım', 'Güzergâh çizgisi, taşıyıcı kontrolü', 'Kanal açma, moloz', 'Tesisatçıyla su-gaz hattı koordinasyonu'],
          ['Kablo', 'Uçlandırma, ölçüm, kayıt', 'Kılavuzu itme, besleme, etiket', 'Sıvacı kutu ağızlarını temiz bırakır'],
          ['Pano', 'Bağlantı, tork, test', 'Etiket, kör kapak, temizlik', 'Boyacı pano kapağını sökmeden boyamaz'],
        ] } },
        { example: {
          title: 'Geçici panoya kaç linye?',
          q: `Kırım günü ${GE.kanalM} W kanal açma makinesi, ona bağlı ${GE.supurge} W süpürge ve ${GE.isik} W ışık birlikte çalışıyor. Diğer ustanın ${GE.kirici} W kırıcısı da var. Tek 16 A linye yeter mi?`,
          given: ['230 V, cos φ ≈ 1'],
          steps: [
            `Birinci grup: ${GE.kanalM} + ${GE.supurge} + ${GE.isik} = ${GE.h1} W → ${fmt(GE.I1, 1)} A; 16 A’in hemen altında.`,
            `Kırıcı da eklenirse ${GE.hep} W → ${fmt(GE.Ihep, 1)} A; sigorta atar.`,
          ],
          result: 'Geçici panoda iki ayrı B16 linye kur; kırıcıyı ikincisine tak. İkisi de 30 mA RCD altında olsun, kablolar H07RN-F ve yerde ezilmeyecek yerde dursun.',
        } },
        { h: 'Evde oturuluyorsa' },
        { list: ['Evi iki bölgeye ayır: önce yatak odaları, sonra salon-mutfak. Bir bölge biter, test edilir, eşyalar taşınır, diğeri başlar.', 'Her akşam: moloz toplandı, açık kutular kör kapaklı, geçici kablolar geçiş yolunda değil, buzdolabı ve modem enerjili.', 'Eski ve yeni panoyu aynı anda çalıştırıyorsan kapaklarına ne beslediklerini yaz; iki kaynaklı kutu bırakma.'] },
        { checklist: { id: 'uygulama-eski-ev', title: 'Kırım başlamadan önce', items: [
          'Eski linyelerin planı çizildi, ölçümler yazıldı',
          'Yeni plan müşteriyle oda oda imzalandı',
          'Proje ve dağıtım şirketi tarafı netleşti',
          'Geçici pano kuruldu, RCD’si test edildi',
          'Eski linyelerin hepsi panodan ayrıldı ve gerilimsizliği ölçüldü',
          'Su, gaz ve kalorifer hatlarının yeri işaretlendi',
          'Taşıyıcı duvar, kolon ve kirişler işaretlendi: kanal açılmayacak',
          'Komşulara gürültü ve toz için haber verildi',
          'Maske, gözlük, kulaklık ve eldiven sahada',
        ] } },
        { box: 'mistake', title: 'Eski linyeyi “şimdilik” yeni panoya bağlamak', text: 'Yeni panoya takılan eski iki damarlı linye, etiketinde “yeni” yazan eski tesisattır. RCD atar, müşteri panoyu suçlar. Yenilenmeyen linye varsa ayrı, etiketli ve müşterinin imzaladığı bir istisna olarak kalır.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Duvardan asbestli boru ya da levha çıkarsa kırma; özel ekip söker. Kanal çizgin perde duvara, kolona, kirişe denk geliyorsa statikçi ya da şantiye şefi karar verir. Kolon hattı ince, ana sigorta küçükse iş daire kapısının dışına taşar.' },
      ],
    },
    {
      id: 'seyyar-kablo',
      title: 'Seyyar kablo ve fiş değiştirme',
      blocks: [
        { p: 'Ütü kablosu boynundan kırılır, uzatmanın fişi erir, hilti kablosu taşa takılır. Küçük iş gibi görünür ama seyyar kablo **elde tutulan cihazın** kablosudur; hatası doğrudan insana dokunur.' },
        { h: 'Malzeme ve alet' },
        { list: ['Cihazla aynı damar sayısında, aynı ya da büyük kesitte esnek kablo: evde H05VV-F, sıcak cihazda (ütü, ızgara) kauçuk H05RR-F, şantiyede H07RN-F', 'Topraklı, 16 A, kelepçeli fiş; sınıf II cihaz için topraksız konturlu fiş', 'Yüksük ve pensesi, soyma bıçağı, tornavida, multimetre'] },
        { h: 'Önce etikete bak' },
        { list: [
          'Cihazda iç içe iki kare (⧈) varsa **sınıf II**dir: iki damarlı kablo, topraksız fiş. Olmayan toprağı arama.',
          'Kare yok ve gövdesi metalse **sınıf I**dir: üç damar şart. İki damarlı kabloyla “çalışıyor” diye bırakma.',
          'Kılavuzda “besleme kablosu üretici ya da yetkili servis tarafından değiştirilmelidir” yazıyorsa kablo özel tiptir; evde değiştirilmez.',
        ] },
        { h: 'Adımlar' },
        { steps: [
          '**Fişi prizden çek.** Kilit burada fişin kendisidir: göz önünde, elinin altında dursun. İçinde kondansatör ya da akü olan cihazda bekleme süresine uy.',
          'Eski fişi kes ya da aç, damarların nereye gittiğini yaz.',
          'Dış kılıfı 3–4 cm soy. Bıçağı dikey bastırma, çevresinden çiz ve bükerek kopar; iç damarlarda çentik varsa kes, baştan soy.',
          'L ve N’yi fişin yolu kadar kes, **PE’yi 1–2 cm daha uzun** bırak.',
          'Uçlara yüksük sık. Çok telli ucu lehimleyip vidaya sokma; lehim akar, vida gevşer.',
          'PE’yi toprak ucuna, L ve N’yi pimlere bağla. Tek tek çek.',
          'Dış kılıfı **kelepçenin altına** al, kelepçeyi sık. Kabloyu çekince damarlar değil kılıf tutmalı.',
          'Kapağı kapat, kapak vidasının damara değmediğinden emin ol.',
          'Cihaz ucunda da aynısı: damar sırası, kelepçe, giriş lastiği (bükülme koruması) yerinde.',
        ] },
        { fig: figFis, caption: 'Fişin içi. Dış kılıf kelepçenin içine kadar girer, kuvveti kelepçe taşır. PE damarı uzun ve kıvrımlıdır; kablo zorla çekilip kelepçe kaçırırsa en son o kopar.' },
        { h: 'Bitince test' },
        { list: ['Fişin toprak kontağından cihaz gövdesine süreklilik: 1 Ω’un altında (sınıf I). Kabloyu bükerek ölç, değer oynamasın.', 'Fişin iki pimi birlikte, gövdeye karşı 500 V yalıtım: sınıf I’de en az 1 MΩ, sınıf II’de en az 2 MΩ yaygın kabul değeridir. Elektronik içeren cihazda üreticinin önerdiği yöntemi kullan.', 'RCD’li bir prizde çalıştır; 5 dakika sonra fişe dokun, ılık olmasın.'] },
        { h: 'Uzatma kablosu: kesit ve boy' },
        { table: { head: ['Kesit', '1000 W', '2300 W', '3500 W', 'Kullanım'], rows: [
          ['1,0 mm²', `${seyL(1000, 1)} m`, `${seyL(2300, 1)} m`, 'kullanma', 'Lamba, elektronik'],
          ['1,5 mm²', `${seyL(1000, 1.5)} m`, `${seyL(2300, 1.5)} m`, `${seyL(3500, 1.5)} m`, 'Ev ve atölye'],
          ['2,5 mm²', `${seyL(1000, 2.5)} m`, `${seyL(2300, 2.5)} m`, `${seyL(3500, 2.5)} m`, 'Şantiye, uzun mesafe'],
        ] } },
        { p: `Uzunluklar, kablo üzerinde en çok %${seyLim} (yaklaşık ${fmt((seyLim / 100) * U, 0)} V) düşüm için hesaplandı. Makara sarılıyken tam yük verme: etiketinde sarılı ve açık hâl için iki ayrı güç yazar. Uzatmayı uzatmaya ekleme; her fiş-priz bir ısınma noktasıdır.` },
        { example: {
          title: `${SK.L} metre uzakta kırıcı çalıştırmak`,
          q: `${SK.P} W’lık bir makine ${SK.L} m uzatma kablosuyla çalışacak. 3 × 1,5 mm² ile 3 × 2,5 mm² arasında fark ne?`,
          given: [`P = ${SK.P} W`, `L = ${SK.L} m`, 'U = 230 V, cos φ ≈ 1'],
          steps: [
            `1,5 mm²: 200 × ${SK.L} × ${SK.P} / (${K} × 1,5 × ${U}²) ≈ %${fmt(SK.d15, 1)}, yani ${fmt(SK.v15, 1)} V.`,
            `2,5 mm²: ≈ %${fmt(SK.d25, 1)}, yani ${fmt(SK.v25, 1)} V.`,
            'Prize kadar olan sabit tesisatın düşümü de buna eklenir. Motorlu el aleti düşük gerilimde güçten düşer, daha çok akım çeker ve ısınır.',
          ],
          result: '3 × 2,5 mm² H07RN-F seç ve makarayı tam aç. 1,5 mm² ile makine zorlanır, kablo ısınır.',
        } },
        { calc: { title: 'Uzatma kablosu yeter mi?', inputs: [
          { k: 'p', label: 'Cihaz gücü', v: SK.P, unit: 'W' },
          { k: 'L', label: 'Kablo boyu', v: 25, unit: 'm' },
          { k: 'A', label: 'Kesit', v: 1.5, options: [[1, '1,0 mm²'], [1.5, '1,5 mm²'], [2.5, '2,5 mm²']] },
        ], out: (v) => {
          if (!(v.p > 0) || !(v.L > 0)) return 'Gücü ve kablo boyunu gir.';
          const I = v.p / U;
          const d = dU(v.L, v.p, v.A);
          const imax = v.A < 1.5 ? 10 : 16;
          if (I > imax) return `Akım ${fmt(I, 1)} A. Bu kesitte seyyar kablo için ${imax} A üstüne çıkma; ${I > 16 ? 'ev tipi fiş de 16 A ile sınırlıdır, sabit linye ya da endüstriyel fiş gerekir.' : 'bir üst kesiti seç.'}`;
          return `Akım ≈ **${fmt(I, 1)} A**, kablodaki düşüm ≈ **%${fmt(d, 1)}** (${fmt((d / 100) * U, 1)} V). ${d <= seyLim ? 'Uygun; makarayı tam aç.' : `%${seyLim} üstünde: kesiti büyüt ya da kabloyu kısalt (bu kesitle en çok ${fmt(Lmax(seyLim, v.p, v.A), 0)} m).`}`;
        } } },
        { box: 'mistake', title: 'Kopan kabloyu ortadan bantla eklemek', text: 'Seyyar kabloda ortadan ek olmaz. Bükülür, çekilir, üstüne basılır. Kırık yer kablonun ucuna yakınsa oradan kes ve fişi yeniden tak; ortadaysa kabloyu değiştir.' },
        { box: 'warn', title: 'Dur ve yetkili çağır', text: 'Cihazın kendi klemensi kararmış, içi ıslanmış ya da cihaz fişe takılınca RCD atıyorsa sorun kabloda değildir: servis işidir. Üç fazlı (CEE) fişte faz sırası değişirse makine ters döner; onu üç faz bilen usta bağlar.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Her iş aynı başlar: haber ver, sigortayı ve RCD’yi indir, kilitle, test cihazını dene, kutudaki **bütün** damarları ölç, test cihazını yeniden dene.',
          'Prizde PE ilk bağlanır, en uzun kalır. Toprak yoksa topraklı priz takılmaz, nötre köprü kurulmaz; PE çekilir.',
          'Anahtarı sökmeden damar sayısına ve lambanın davranışına bak. Vaviende yalnız ortak ucun yeri önemlidir; damarları tek tek işaretleyerek sök.',
          `Avize kancadan asılır, kablo gevşek kalır. Asma elemanı ağırlığın ${AV.k} katını taşımalıdır; alçıpan levha tek başına avize taşımaz.`,
          'Buatta gevşek ek sıkıştırılmaz, kesilip klemenslenir. Nötrler linye linye ayrı durur.',
          'Sigorta aynı akım, aynı eğri, en az aynı kesme kapasitesiyle değişir. Yeni linyenin fazı sigortasına, nötrü RCD’sinin barasına, PE’si toprak barasına gider.',
          'RCD takmadan önce yalıtım ölçülür; taktıktan sonra linye nötrlerinin hepsi rölenin çıkış barasında olmalıdır.',
          'Hasarlı kabloda iki uçtan ölç, farkı kullan. Onarım: kabloyu yenile, buat koy ya da yeni güzergâh; gizli ek yok.',
          'Yenilemede önce geçici pano kurulur, eski linyelerin hepsi ayrılır; yalıtım boyadan önce ölçülür.',
          'Seyyar kabloda kuvveti kelepçe taşır, PE en uzundur, ortadan ek yapılmaz.',
        ] },
        { check: [
          { q: 'Sigortayı indirdin, L–N arasında 0 V okudun. Neden hâlâ L–PE ve N–PE ölçersin?', a: 'Nötr kopuksa L–N 0 V gösterir ama faz PE’ye karşı 230 V’tur. Renkler karışıksa ya da kutuda ikinci linye varsa nötr sandığın damar canlı olabilir.' },
          { q: 'Prizden iki damar çıkıyor. Müşteri “topraklı priz tak, toprağı boş kalsın” diyor. Neden olmaz?', a: 'Topraklı priz görünce kullanıcı toprağın olduğunu sanır ve metal gövdeli cihaz takar. Kaçakta gövde gerilimli kalır. Doğrusu PE çekmek ya da linyeyi yenilemektir.' },
          { q: 'Üç damarlı bir anahtarın komütatör mü vavien mi olduğunu nasıl anlarsın?', a: 'Komütatörde iki tuş ve iki ayrı lamba grubu vardır; uçlar arasında aynı anda ikisi de açık ya da kapalı olabilir. Vaviende tek tuş vardır ve ortak uç her konumda gezginlerden birine bağlıdır; süreklilik ölçerek bulursun.' },
          { q: `${AV.kg} kg’lık avize alçıpan tavana kelebek dübelle asılır mı?`, a: `Kural gereği ${AV.test} kg (yaklaşık ${fmt(AV.N / 1000, 2)} kN) taşıması gerekir. Tipik kelebek dübel bunu vermez; arkaya takviye konur ya da asıl döşemeye inilir.` },
          { q: 'Panoya RCD ekledin; sigortalar kalkıyor, ısıtıcıyı açınca RCD atıyor. İlk nereye bakarsın?', a: 'O linyenin nötrü eski barada kalmış mı diye. Nötr rölenin çıkış barasında değilse yük akımı röleden dönmez ve röle bunu kaçak sayar.' },
          { q: `Hatta iki uçtan ${fmt(HY.RA, 3)} Ω ve ${fmt(HY.RB, 3)} Ω okudun. Hasar hangi uca yakın?`, a: 'Direncin küçük olduğu uca. Kesin uzaklık için iki değerin farkını formüle koyarsın; fark almak temas direncini de götürür.' },
          { q: 'Yeni prizi neden anahtar kutusundan beslemezsin?', a: 'Anahtar kutusunda çoğu zaman nötr ve PE yoktur; aydınlatma linyesinin sigortası, sorti kesiti ve sorti sayısı da priz için değildir.' },
          { q: 'Yenilemede geçici pano neden ilk iştir?', a: 'Kırım sırasında duvardaki eski linyelerin hepsi gerilimsiz olmalıdır. El aletleri de RCD’li, bilinen bir kaynaktan beslenir.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Konuttaki tek kutuplu otomatik sigortayı indirdin. Hangi iletken hâlâ panoya bağlıdır?', o: ['Faz ve koruma iletkeni', 'Faz ve nötr iletkeni', 'Nötr ve koruma iletkeni', 'Yalnız koruma iletkeni'], a: 2, why: 'Tek kutuplu sigorta yalnız fazı keser. Nötrü de ayırmak için RCD ya da iki kutuplu şalter indirilir; PE hiçbir zaman kesilmez.' },
    { q: 'Kutuda L–N 0 V, L–PE 230 V, N–PE 230 V okudun. En olası durum nedir?', o: ['Nötr kopuk, yük üzerinden faz nötr damarına geçmiş', 'Devre gerilimsiz, ölçü aletinin pili zayıf olduğu için yanılıyor', 'Koruma iletkeni panoda sökülmüş, faz ve nötr sağlam', 'Sigorta doğru indirilmiş, damarlarda çalışılabilir'], a: 0, why: 'Nötr kopunca kopuktan sonraki nötr damarı, takılı cihaz üzerinden faz gerilimine gelir. L–N arasında fark kalmaz ama ikisi de toprağa karşı canlıdır.' },
    { q: 'Test cihazını ölçümden önce de sonra da canlı bir noktada denemenin sebebi nedir?', o: ['Şebeke geriliminin gün içindeki ortalamasını bulmak', 'Aletin hassasiyetini her ölçümden önce yeniden ayarlamak', 'Cihazın CAT ölçüm kategorisinin yeterli olduğunu doğrulamak', '“0 V” sonucunun arızalı aletten gelmediğini kanıtlamak'], a: 3, why: 'Pili biten ya da probu kopan alet de 0 V gösterir. İki deneme arasındaki sıfıra ancak alet iki uçta da çalışıyorsa güvenilir.' },
    { q: 'Eski bir odada priz kutusundan yalnız faz ve nötr çıkıyor. Kalıcı ve doğru çözüm hangisidir?', o: ['Topraklı priz takıp toprak ucunu boş bırakmak', 'Koruma iletkeni bulunan yeni kablo çekmek', 'Prizin toprak ucunu nötre köprülemek', 'Toprak ucunu kalorifer borusuna bağlamak'], a: 1, why: 'Boş toprak ucu kullanıcıyı kandırır; nötre köprü ve boruya bağlama gövdeyi gerilim altında bırakabilir. PE’li hat çekilir.' },
    { q: 'Prizin arkasından bakarak bağlıyorsun ve fazın önden bakınca sağda olmasını istiyorsun. Fazı hangi uca bağlarsın?', o: ['Arkadan bakınca sağdaki uca', 'Ortadaki toprak ucuna', 'Arkadan bakınca soldaki uca', 'Fark etmez, uçlar içeride birleşiktir'], a: 2, why: 'Prizi çevirince sağ ile sol yer değiştirir. Güvenlik açısından Schuko prizde fark yoktur ama bütün tesisatta tek düzen ölçümü kolaylaştırır.' },
    { q: 'Vavien değiştirdin. Lamba yalnız diğer anahtar belli bir konumdayken yanıp sönüyor. Hata nedir?', o: ['Ortak uçtaki damar bir gezgin uca takılmış', 'İki gezgin damar kendi arasında yer değiştirmiş', 'Lambanın nötrü ile toprağı buatta karışmış', 'Lambanın gücü anahtarın anma akımını aşıyor'], a: 0, why: 'Gezginlerin yer değiştirmesi zararsızdır. Ortak damar gezgin uca takılırsa anahtarlardan biri devreyi ancak diğeri uygun konumdayken kumanda eder.' },
    { q: 'Butonla çalışan impuls röleli aydınlatmada bozulan butonun yerine adi anahtar takılırsa ne olur?', o: ['Lambalar birbirine seri bağlanır ve sönük yanar', 'Röle bobini sürekli enerjili kalıp yanabilir', 'Kaçak akım rölesi ilk basışta devreyi açar', 'Röle her basışta iki kez konum değiştirir'], a: 1, why: 'Buton kısa darbe verir. Adi anahtar kapalı kaldıkça bobin sürekli beslenir ve ısınır.' },
    { q: `${AV.kg} kg’lık avize için asma elemanının ağırlığın ${AV.k} katını taşıması isteniyor. Dübel en az yaklaşık kaç kN taşımalı?`, o: [`${fmt((AV.kg * 9.81) / 1000, 2)} kN`, `${fmt(AV.N / 10000, 2)} kN`, `${fmt(AV.N / 100, 0)} kN`, `${fmt(AV.N / 1000, 2)} kN`], a: 3, why: `${AV.k} × ${AV.kg} = ${AV.test} kg; × 9,81 ≈ ${fmt(AV.N, 0)} N = ${fmt(AV.N / 1000, 2)} kN. İlk şık katsayıyı unutmuş, ikinci ve üçüncü şık birimi yanlış çevirmiş.` },
    { q: 'Metal gövdeli, sınıf I bir avize asacaksın; tavandan yalnız iki dönüş ve nötr çıkıyor. Ne yaparsın?', o: ['PE’yi avizenin içinde nötre bağlarım', 'Gövdeyi kancaya değdirir, toprak sayarım', 'PE çekerim ya da sınıf II armatür seçerim', 'İkinci dönüşü toprak olarak kullanırım'], a: 2, why: 'Sınıf I gövde koruma iletkeni ister. Nötre bağlamak nötr kopunca gövdeyi canlı yapar; kanca topraklama değildir.' },
    { q: 'Buatta aydınlatma ve priz linyelerinin nötrleri tek ekte birleşmiş. Onarımda doğru olan nedir?', o: ['Her linyenin nötrünü kendi klemensinde ayırmak', 'Ortak nötrü daha büyük klemensle yenilemek', 'Nötrleri PE klemensine taşımak', 'Birinin nötrünü yalıtıp buatta boşta bırakmak'], a: 0, why: 'Ortak nötr RCD’leri sebepsiz attırır; bir linye kapalıyken nötrden diğerinin akımı akmaya devam eder.' },
    { q: 'B16 otomatik sigortayı değiştireceksin, elinde C16, B20 ve B16 var. Kablo 2,5 mm², devrede prizler var. Hangisi?', o: ['C16; eğrisi geç açtığı için gereksiz atmaları önler', 'B20; aynı kablo 24 A’e kadar taşıyabildiği için', 'B20; pano kapağına uyarı etiketi yapıştırarak', 'B16, kesme kapasitesi eskisinden küçük değilse'], a: 3, why: 'Akım ve eğri kablo ile çevrim empedansına göre seçilmiştir; keyfî değişmez. Kesme kapasitesi de korunur.' },
    { q: `${YL.P} W’lık cihaz ${YL.L} m uzakta, 2,5 mm² bakır, 230 V, cos φ = 1. Gerilim düşümü yaklaşık yüzde kaçtır?`, o: [`%${fmt(YL.dU / 2, 2)}`, `%${fmt(YL.dU, 2)}`, `%${fmt(YL.dU * 2, 2)}`, `%${fmt((YL.dU / 100) * U, 2)}`], a: 1, why: `200 × ${YL.L} × ${YL.P} / (${K} × 2,5 × ${U}²) ≈ %${fmt(YL.dU, 2)}. İlk şık dönüş iletkenini unutmuş, üçüncü şık gidiş-dönüşü iki kez saymış, sonuncusu volt değerini yüzde sanmıştır.` },
    { q: 'Panoya yeni linye bağlıyorsun. Linyenin nötrü nereye gider?', o: ['Linyenin bağlı olduğu RCD’nin çıkışındaki nötr barasına', 'Ana şalterin girişindeki, sayaçtan gelen nötr ucuna', 'Hangi baraya ait olursa olsun en yakın boş nötr vidasına', 'PE barasındaki boş uca'], a: 0, why: 'Nötr, fazıyla aynı röleden dönmelidir. Başka baraya giden nötr rölenin yükte atmasına yol açar.' },
    { q: 'Eski panoya RCD eklendi. Bütün sigortalar inikken bile röle kurulmuyor. En olası sebep?', o: ['Ana sigorta anma akımı küçük seçilmiş', 'Linyelerden birinde aşırı yük oluşuyor', 'Bir linyenin nötrü koruma iletkenine değiyor', 'Rölenin anma akımı ana sigortadan büyük'], a: 2, why: 'Tek kutuplu sigortalar nötrü kesmez. N–PE teması sigortalar inikken de rölenin arkasında kalır; nötrler baradan tek tek ayrılıp ölçülür.' },
    { q: `İki kutu arası ${HY.L} m, 2,5 mm² hatta L–PE teması var. Bir uçtan ${fmt(HY.RA, 3)} Ω, öbür uçtan ${fmt(HY.RB, 3)} Ω ölçtün. Hasar birinci uçtan yaklaşık kaç metrede?`, o: [`${fmt(HY.L / 2, 0)} m`, `${fmt(HY.L - HY.xb, 0)} m`, `${fmt((K * HY.A * HY.RA) / 2, 1)} m`, `${fmt(HY.xb, 0)} m`], a: 3, why: `x = ${HY.L}/2 + ${K} × 2,5 × (${fmt(HY.RA, 3)} − ${fmt(HY.RB, 3)}) / 4 ≈ ${fmt(HY.xb, 0)} m. Üçüncü şık tek uçtan ölçümle hesaplamış; temas direncini uzunluk sanmıştır.` },
    { q: 'Duvardaki delinmiş kablo borusuz ve yenisi çekilemiyor. Kabul edilebilir onarım hangisidir?', o: ['Damarları lehimleyip makaronladıktan sonra üstünü alçılamak', 'Hasar yerine kapağı erişilebilir buat koyup klemensle eklemek', 'Hasarlı yeri ısı büzüşmeli makaronla kapatıp sıvamak', 'Hasarlı damarın yerine PE’yi faz olarak kullanmak'], a: 1, why: 'Ek ancak açılabilen kutuda olur. Sıva altında gizli ek, yöntemi ne olursa olsun, ileride bulunamayan arızadır; PE hiçbir zaman faz yapılmaz.' },
    { q: `Priz linyesinde ${KN.maxSorti} sorti var. Müşteri aynı linyeden kanalla bir priz daha istiyor. Ne yaparsın?`, o: ['Eklerim; 16 A sigorta kabloyu zaten korur', 'Aydınlatma buatından beslerim', 'Panodan yeni linye çekmeyi öneririm', 'Sigortayı 20 A yapıp eklerim'], a: 2, why: `Yönetmelikte bir fazlı priz linyesi en çok ${KN.maxSorti} sortidir. Aydınlatma linyesi priz için değildir, sigorta büyütmek kabloyu korumasız bırakır.` },
    { q: 'Uzatma kablosunun fişini yeniliyorsun. Hangi damar en uzun bırakılır ve neden?', o: ['PE; kablo çekilirse en son kopsun diye', 'Faz; ısındığında uzasın diye', 'Nötr; dönüş akımını o taşıdığı için', 'Üçü de eşit; kelepçe zaten tutar'], a: 0, why: 'Kelepçe kaçırıp kablo çekilirse önce L ve N kopar, cihaz enerjisiz kalır; toprak bağlantısı en son gider.' },
  ],
};
