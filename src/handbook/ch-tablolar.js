// Elektrikçinin El Kitabı — Hızlı başvuru: tablolar ve hesap araçları
import { svg, text, small, arrow, box } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const ok = (x) => Number.isFinite(x) && x > 0;
const SQ3 = Math.sqrt(3);
const KAPPA = 56; // bakır iletkenlik, m/(Ω·mm²)
const U1 = 230;
const U3 = 400;

// ---------------------------------------------------------------- kesit–akım verisi (IEC 60364-5-52, bakır, PVC 70 °C, ortam 30 °C)
const SEC = [1.5, 2.5, 4, 6, 10, 16, 25, 35];
const IZ = {
  B2: { 2: [16.5, 23, 30, 38, 52, 69, 90, 111], 3: [15, 20, 27, 34, 46, 62, 80, 99] },
  C: { 2: [19.5, 27, 36, 46, 63, 85, 112, 138], 3: [17.5, 24, 32, 41, 57, 76, 96, 119] },
};
const MCB = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125];
const KONUT = ['10 A (yalnız aydınlatma sortisi)', '16 A (priz), 10 A (aydınlatma linyesi)', '20–25 A', '25–32 A', '40 A', '50 A; tek fazda 63 A', '63–80 A', '80 A'];
const inBelow = (iz) => MCB.filter((x) => x <= iz).pop();
const inAbove = (ib) => MCB.find((x) => x >= ib);
const secStr = (a) => `${fmt(a, a % 1 ? 1 : 0)} mm²`;

const T_KESIT = SEC.map((a, i) => [secStr(a), fmt(IZ.B2[2][i], IZ.B2[2][i] % 1 ? 1 : 0), fmt(IZ.B2[3][i], 0), fmt(IZ.C[2][i], IZ.C[2][i] % 1 ? 1 : 0), fmt(IZ.C[3][i], IZ.C[3][i] % 1 ? 1 : 0), `${inBelow(IZ.B2[3][i])} A`, KONUT[i]]);

// düzeltme katsayıları (PVC)
const K_SIC = [
  [25, 1.06],
  [30, 1.0],
  [35, 0.94],
  [40, 0.87],
  [45, 0.79],
  [50, 0.71],
];
const K_GRP = [
  [1, 1.0],
  [2, 0.8],
  [3, 0.7],
  [4, 0.65],
  [5, 0.6],
  [6, 0.57],
];
const T_DUZ = K_SIC.map(([t, k], i) => [`${t} °C`, fmt(k, 2), String(K_GRP[i][0]), fmt(K_GRP[i][1], 2)]);

// ---------------------------------------------------------------- güç → akım
const PKW = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7.5, 10, 15, 20, 25, 30];
const T_GUC = PKW.map((p) => [fmt(p, p % 1 ? 1 : 0), fmt((p * 1000) / U1, 1), fmt((p * 1000) / (SQ3 * U3 * 0.85), 1), fmt((p * 1000) / (SQ3 * U3), 1)]);

// ---------------------------------------------------------------- motor anma akımları (yaygın katalog değerlerine yakın, 4 kutuplu, 400 V)
const MOT = [
  [0.37, 1.1],
  [0.55, 1.5],
  [0.75, 1.9],
  [1.1, 2.6],
  [1.5, 3.6],
  [2.2, 5],
  [3, 6.6],
  [4, 8.5],
  [5.5, 11.5],
  [7.5, 15.5],
  [11, 22],
  [15, 29],
  [18.5, 35],
  [22, 41],
  [30, 55],
];
const T_MOT = MOT.map(([kw, a]) => [String(kw).replace('.', ','), fmt(kw / 0.746, kw / 0.746 < 10 ? 1 : 0), fmt(a, a % 1 ? 1 : 0), `${fmt(a * 6, 0)}–${fmt(a * 8, 0)}`]);

// ---------------------------------------------------------------- gerilim düşümü: azami uzunluk
// Sınırlar: Elektrik İç Tesisleri Yönetmeliği %1,5 (aydınlatma, priz) ve %3 (motor); TS HD 60364-5-52'de priz ve öteki yükler %5
const LIM = { ip: 1.5, motor: 3, std: 5 };
const VD_ROW = [[1.5, 6], [1.5, 10], [2.5, 10], [2.5, 16], [2.5, 20], [4, 16], [4, 20], [4, 25], [6, 20], [6, 25], [6, 32], [10, 32], [10, 40]];
const lmax1 = (a, i, pct = LIM.ip) => ((pct / 100) * U1 * KAPPA * a) / (2 * i);
const dn = (v) => Math.floor(v + 1e-9); // azami uzunluk aşağı yuvarlanır
const T_VD = VD_ROW.map(([a, i]) => [secStr(a), `${i} A`, `**${dn(lmax1(a, i))} m**`, `${dn(lmax1(a, i, LIM.motor))} m`, `${dn(lmax1(a, i, LIM.std))} m`]);
// üç fazlı motor hattı, %3
const VDM_SEC = [2.5, 4, 6, 10];
const VDM_COS = 0.85;
const lmax3 = (a, i, pct = LIM.motor, cos = VDM_COS) => ((pct / 100) * U3 * KAPPA * a) / (SQ3 * i * cos);
const T_VDM = [2.2, 4, 5.5, 7.5, 11, 15].map((kw) => {
  const i = MOT.find((m) => m[0] === kw)[1];
  return [`${String(kw).replace('.', ',')} kW`, `${fmt(i, i % 1 ? 1 : 0)} A`, ...VDM_SEC.map((a) => (i <= IZ.B2[3][SEC.indexOf(a)] ? `${dn(lmax3(a, i))} m` : '—'))];
});

// ---------------------------------------------------------------- eşzamanlılık (Elektrik İç Tesisleri Yönetmeliği m.57)
const EZ_DAIRE = (kw) => 0.6 * Math.min(kw, 8) + 0.4 * Math.max(kw - 8, 0);
const EZ_BINA = [['3–5', 45], ['6–10', 43], ['11–15', 41], ['16–20', 39], ['21–25', 36], ['26–30', 34], ['31–35', 31], ['36–40', 29]];

// ---------------------------------------------------------------- cep kuralları
const RHO20 = 0.0178;
const loopR = (L, a) => (2 * L * RHO20) / a;
const pct10 = (a, i) => ((2 * 10 * i) / (KAPPA * a) / U1) * 100;
const SU = { L: 50, dT: 45, kw: 2 };
SU.kwh = (SU.L * SU.dT * 1.163) / 1000;

// ---------------------------------------------------------------- boru doluluk (~%40)
const BORU = [
  [16, 10.7],
  [20, 14.1],
  [25, 18.3],
  [32, 24.3],
];
const KAB = [
  [1.5, 3.0],
  [2.5, 3.6],
  [4, 4.2],
  [6, 4.8],
  [10, 6.2],
];
const fit = (din, dk) => Math.floor((0.4 * din * din) / (dk * dk));
const T_BORU = BORU.map(([d, din]) => [`${d} mm`, `≈ ${fmt(din, 1)} mm`, ...KAB.map(([, dk]) => String(fit(din, dk)))]);

// ---------------------------------------------------------------- çevrim empedansı azami değerleri (TN, 0,4 s / 5 s yerine anlık açma)
const ZS_IN = [6, 10, 13, 16, 20, 25, 32, 40, 50, 63];
const T_ZS = ZS_IN.map((i) => [`${i} A`, fmt(U1 / (5 * i), 2), fmt(U1 / (10 * i), 2), fmt((0.8 * U1) / (5 * i), 2)]);

// ---------------------------------------------------------------- kompanzasyon katsayısı k = tan φ1 − tan φ2
const C1 = [0.6, 0.65, 0.7, 0.75, 0.8, 0.85];
const C2 = [0.9, 0.95, 0.98, 0.99, 1.0];
const tanOf = (c) => Math.sqrt(1 - c * c) / c;
const T_KOMP = C1.map((c1) => [fmt(c1, 2), ...C2.map((c2) => fmt(tanOf(c1) - tanOf(c2), 2))]);
const REAK = { buyuk: { end: 20, kap: 15 }, kucuk: { end: 33, kap: 20 } }; // reaktif oran sınırları, %
const EX_KOMP = { p: 40, c1: 0.75, c2: 0.99 };
EX_KOMP.k = tanOf(EX_KOMP.c1) - tanOf(EX_KOMP.c2);
EX_KOMP.q = EX_KOMP.p * EX_KOMP.k;
EX_KOMP.s1 = EX_KOMP.p / EX_KOMP.c1;
EX_KOMP.s2 = EX_KOMP.p / EX_KOMP.c2;

// ---------------------------------------------------------------- çözümlü örnek: kesit seçimi
const EX_K = (() => {
  const P = 3500;
  const ib = P / U1;
  const In = inAbove(ib);
  const L = 28;
  const k = 0.8; // iki devre bir arada
  let i = IZ.B2[2].findIndex((iz) => iz * k >= In);
  const first = i;
  const du = (a) => (2 * L * ib) / (KAPPA * a);
  const tried = [];
  while (i < SEC.length - 1 && (du(SEC[i]) / U1) * 100 > LIM.ip) tried.push(SEC[++i]);
  return { P, ib, In, L, k, first, tried, duOf: du, a1: SEC[first], iz1: IZ.B2[2][first], izk1: IZ.B2[2][first] * k, du1: du(SEC[first]), a: SEC[i], du: du(SEC[i]) };
})();

// ---------------------------------------------------------------- çözümlü örnek: lümen
const EX_L = (() => {
  const en = 6;
  const boy = 8;
  const E = 500;
  const phi = 3600;
  const uf = 0.6;
  const mf = 0.8;
  const n = (E * en * boy) / (phi * uf * mf);
  const Ng = 15; // 3 × 5 ızgara
  return { en, boy, E, phi, uf, mf, n, N: Math.ceil(n), Ng, Eg: (Ng * phi * uf * mf) / (en * boy) };
})();

// ---------------------------------------------------------------- Şekil 1: formül üçgenleri
const TRI = (() => {
  const tri = (cx, top, w, h, up, l, r, title) => {
    const yb = top + h;
    const ym = top + h * 0.55;
    const xL = cx - w / 2;
    const xR = cx + w / 2;
    // orta çizgi: üçgenin kenarları arasında
    const half = (w / 2) * ((ym - top) / h);
    let s = `<path class="sk-s" d="M${cx} ${top} L${xR} ${yb} L${xL} ${yb} Z"/>`;
    s += `<path class="sk-s" d="M${cx - half} ${ym} H${cx + half} M${cx} ${ym} V${yb}"/>`;
    s += `<text x="${cx}" y="${top + h * 0.42}" text-anchor="middle" class="sk-m">${up}</text>`;
    s += `<text x="${cx - w / 5}" y="${yb - 14}" text-anchor="middle" class="sk-m">${l}</text>`;
    s += `<text x="${cx + w / 5}" y="${yb - 14}" text-anchor="middle" class="sk-m">${r}</text>`;
    s += text(cx, top - 10, title);
    return s;
  };
  let s = '';
  s += tri(110, 36, 150, 110, 'U', 'I', 'R', 'Ohm yasası');
  s += tri(330, 36, 150, 110, 'P', 'U', 'I', 'Güç (cos φ = 1)');
  const y = 172;
  s += small(110, y, 'U = I · R');
  s += small(110, y + 13, 'I = U / R ; R = U / I');
  s += small(330, y, 'P = U · I');
  s += small(330, y + 13, 'I = P / U ; U = P / I');
  return svg(s, 440, 200);
})();

// ---------------------------------------------------------------- Şekil 2: kesit seçim akışı
const FLOWK = (() => {
  const W = 270;
  const H = 30;
  const x = 20;
  const cx = x + W / 2;
  const ys = [12, 58, 104, 150];
  const lbl = ['1. Yük akımı Ib (güç → akım)', '2. Sigorta: In ≥ Ib (standart değer)', '3. Döşeme yöntemi, yüklü iletken, k', '4. Iz · k ≥ In olan en küçük kesit'];
  let s = '';
  lbl.forEach((t, i) => {
    s += `<rect class="hb-fill" x="${x}" y="${ys[i]}" width="${W}" height="${H}" rx="5"/>${box(x, ys[i], W, H)}${text(cx, ys[i] + 19, t)}`;
    if (i < lbl.length - 1) s += arrow(cx, ys[i] + H, cx, ys[i + 1] - 2);
  });
  // karar: gerilim düşümü
  const dy = 222;
  const dw = 92;
  const dh = 32;
  s += arrow(cx, ys[3] + H, cx, dy - dh - 2);
  s += `<path class="sk-s" d="M${cx} ${dy - dh} L${cx + dw} ${dy} L${cx} ${dy + dh} L${cx - dw} ${dy} Z"/>`;
  s += text(cx, dy - 2, '5. ΔU ≤ sınır?');
  s += small(cx, dy + 12, '(%1,5 / %3)');
  // hayır → bir üst kesit (sağda), 4. adıma dön
  const rx = 340;
  s += arrow(cx + dw, dy, rx - 2, dy, '');
  s += small(cx + dw + 20, dy - 6, 'hayır');
  s += `<rect class="hb-zone" x="${rx}" y="${dy - 16}" width="150" height="32" rx="5"/>${box(rx, dy - 16, 150, 32)}${text(rx + 75, dy + 4, 'Bir üst kesit')}`;
  s += `<path class="sk-a" d="M${rx + 75} ${dy - 16} V${ys[3] + H / 2} H${x + W + 2}" marker-end="url(#ar)"/>`;
  // evet → kısa devre/Zs
  const y6 = 282;
  s += arrow(cx, dy + dh, cx, y6 - 2);
  s += small(cx + 8, dy + dh + 14, 'evet', 'start');
  s += `<rect class="hb-fill" x="${x}" y="${y6}" width="${W}" height="${H}" rx="5"/>${box(x, y6, W, H)}${text(cx, y6 + 19, '6. Zs ve kısa devre kontrolü')}`;
  s += arrow(x + W, y6 + H / 2, rx - 2, y6 + H / 2);
  s += `<rect class="sk-s" x="${rx}" y="${y6}" width="150" height="${H}" rx="5"/>${text(rx + 75, y6 + 19, 'Kesit + sigorta')}`;
  return svg(s, 510, 326);
})();

// ---------------------------------------------------------------- Şekil 3: güç üçgeni ve kompanzasyon
const PTRI = (() => {
  const x0 = 50;
  const y0 = 230;
  const P = 200;
  const sc = P / EX_KOMP.p; // birim / kW
  const Q1 = EX_KOMP.p * tanOf(EX_KOMP.c1) * sc;
  const Q2 = EX_KOMP.p * tanOf(EX_KOMP.c2) * sc;
  const xP = x0 + P;
  let s = '';
  s += `<path class="sk-s" d="M${x0} ${y0} H${xP}"/>`;
  s += `<path class="sk-s" d="M${xP} ${y0} V${y0 - Q1}"/>`;
  s += `<path class="sk-s" d="M${x0} ${y0} L${xP} ${y0 - Q1}"/>`;
  s += `<path class="sk-a hb-dash" d="M${x0} ${y0} L${xP} ${y0 - Q2}"/>`;
  s += `<path class="sk-a" d="M${xP + 14} ${y0 - Q1} V${y0 - Q2 - 3}" marker-end="url(#ar)"/>`;
  // açı yayı
  const r = 46;
  const a1 = Math.atan(Q1 / P);
  s += `<path class="sk-s" d="M${x0 + r} ${y0} A${r} ${r} 0 0 0 ${(x0 + r * Math.cos(a1)).toFixed(1)} ${(y0 - r * Math.sin(a1)).toFixed(1)}"/>`;
  s += text(x0 + r + 8, y0 - 20, 'φ1', 'start');
  s += text(x0 + P / 2, y0 + 18, `P = ${EX_KOMP.p} kW (aktif)`);
  s += text(xP + 8, y0 - Q2 / 2 + 4, `Q2 ≈ ${fmt(EX_KOMP.p * tanOf(EX_KOMP.c2), 1)} kVAr`, 'start');
  s += text(xP + 24, y0 - (Q1 + Q2) / 2 + 4, `Qc ≈ ${fmt(EX_KOMP.q, 1)} kVAr`, 'start');
  s += text(xP + 8, y0 - Q1 - 6, `Q1 ≈ ${fmt(EX_KOMP.p * tanOf(EX_KOMP.c1), 1)} kVAr`, 'start');
  s += text(x0 + P * 0.36, y0 - Q1 * 0.36 - 12, `S1 ≈ ${fmt(EX_KOMP.s1, 1)} kVA`, 'end');
  s += small(x0 + P * 0.72, y0 - Q2 * 0.72 - 12, `S2 ≈ ${fmt(EX_KOMP.s2, 1)} kVA`);
  return svg(s, 420, 260);
})();

// ---------------------------------------------------------------- Şekil 4: gerilim düşümü – uzunluk grafiği (tek faz, 16 A)
const VDPLOT = plot({
  series: [1.5, 2.5, 4].map((a, k) => ({ fn: (L) => ((2 * L * 16) / (KAPPA * a) / U1) * 100, label: `${fmt(a, a % 1 ? 1 : 0)} mm²`, color: ['#f59e0b', '#38bdf8', '#22c55e'][k] })),
  x0: 0,
  x1: 50,
  y0: 0,
  y1: 12,
  xlabel: 'Hat uzunluğu L (m), tek faz, 16 A, cos φ = 1',
  ylabel: 'ΔU (%)',
  hlines: [{ y: LIM.ip, label: '%1,5' }, { y: LIM.motor, label: '%3' }],
  w: 440,
  h: 220,
});

// ---------------------------------------------------------------- hesap araçları
const FAZ = { k: 'faz', label: 'Sistem', v: 1, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V']] };
const bad = (s) => `⚠️ ${s}`;

function kesitOner(v) {
  const { ib, yontem, faz, l, k, lim, cos } = v;
  if (!ok(ib)) return bad('Yük akımını (A) sıfırdan büyük bir sayı olarak gir.');
  if (!ok(l)) return bad('Hat uzunluğunu (m) sıfırdan büyük gir.');
  if (!ok(k) || k > 1.2) return bad('Düzeltme katsayısı 0 ile 1,2 arasında olmalı (sıcaklık × gruplama; bilmiyorsan 1).');
  if (!ok(lim) || lim > 10) return bad('Gerilim düşümü sınırını % olarak gir (ör. 3).');
  if (!ok(cos) || cos > 1) return bad('cos φ 0 ile 1 arasında olmalı.');
  const tbl = IZ[yontem === 'C' ? 'C' : 'B2'][faz === 3 ? 3 : 2];
  const In = inAbove(ib);
  if (!In) return bad(`${fmt(ib, 1)} A bu tablonun kapsamı dışında (125 A üstü); büyük kesit ve kompakt şalter hesabını projeye bırak.`);
  let i = tbl.findIndex((iz) => iz * k >= In);
  if (i < 0) return bad(`In = ${In} A için tablodaki en büyük kesit (35 mm²) bile yetmiyor (Iz·k = ${fmt(tbl.at(-1) * k, 1)} A). Daha büyük kesit ya da paralel hat: projeyle hesapla.`);
  const U = faz === 3 ? U3 : U1;
  const du = (a) => ((faz === 3 ? SQ3 : 2) * l * ib * cos) / (KAPPA * a);
  const i0 = i;
  while (i < SEC.length - 1 && (du(SEC[i]) / U) * 100 > lim) i++;
  const pct = (du(SEC[i]) / U) * 100;
  const yuk = (du(SEC[i]) / U) * 100 > lim;
  let s = `**Önerilen kesit: ${secStr(SEC[i])}**, sigorta **${In} A** (${faz === 3 ? 'üç faz' : 'tek faz'}, yöntem ${yontem === 'C' ? 'C' : 'B2'}).\n`;
  s += `Akım ölçütü: ${secStr(SEC[i0])} → Iz·k = ${fmt(tbl[i0], 1)} × ${fmt(k, 2)} = ${fmt(tbl[i0] * k, 1)} A ≥ ${In} A.\n`;
  s += `Gerilim düşümü (${secStr(SEC[i])}): ${fmt(du(SEC[i]), 2)} V = %${fmt(pct, 2)} (sınır %${fmt(lim, 1)}).`;
  if (i > i0) s += `\nGerilim düşümü yüzünden kesit ${secStr(SEC[i0])} yerine ${secStr(SEC[i])} seçildi.`;
  if (yuk) s += `\n⚠️ 35 mm²’de bile sınır aşılıyor; hattı kısalt, gerilim düşümünü projeyle yeniden değerlendir.`;
  if (SEC[i] === 1.5) s += '\nNot: 1,5 mm² yalnız **aydınlatma sortisinde** kullanılır. Aydınlatma linyesi ve priz hatları yönetmelikte en az 2,5 mm²’dir.';
  s += '\nSon adım: çevrim empedansı (Zs) ve kısa devre koşulunu ölç/kontrol et.';
  return s;
}

export default {
  sections: [
    // ============================================================ 1
    {
      id: 'kesit-akim',
      title: 'Kablo kesiti, akım taşıma ve gerilim düşümü',
      blocks: [
        {
          p: 'Bu bölüm bir **başvuru** bölümüdür: sahada telefonu açıp bir değere hızlıca bakman, bir hesabı birkaç saniyede yapman için hazırlandı. Tabloların arkasındaki mantık ve uzun açıklamalar ilgili bölümlerde (özellikle **Kablolar ve kesit seçimi**, **Sigortalar, kaçak akım ve aşırı gerilim**, **Ölçüm, test ve devreye alma**). Burada her tablonun **hangi koşulda geçerli olduğunu** ve **nasıl okunacağını** kısaca yazdım. Koşulu farklı olan bir işte tablo değerini körü körüne kullanma.',
        },
        { h: 'Tablo 1 — Bakır kablo: kesit, akım taşıma kapasitesi, tipik sigorta' },
        {
          table: {
            head: ['Kesit', 'B2, 2 yüklü (A)', 'B2, 3 yüklü (A)', 'C, 2 yüklü (A)', 'C, 3 yüklü (A)', 'En büyük In (B2, 3 yüklü)', 'Konutta yaygın sigorta'],
            rows: T_KESIT,
          },
        },
        {
          list: [
            '**Koşul:** Bakır iletken, PVC yalıtım (iletken sıcaklığı 70 °C), ortam 30 °C, tek devre. Değerler IEC 60364-5-52 (TS HD 60364-5-52) tablolarında yaygın kullanılan değerlerdir.',
            '**Yöntem B2:** Çok damarlı kablo duvar üzerinde ya da içinde boru/kanal içinde. Tek damarlı iletkenlerin sıva altı boru içinde çekildiği konut tesisatı için de pratikte bu sütuna yakın (biraz daha iyimser olan B1) değerler kullanılır; emin değilsen B2 ile kal.',
            '**Yöntem C:** Kablo doğrudan duvar ya da tavan yüzeyine kelepçeyle (boru içinde değil). Isı daha kolay dağıldığı için kapasite daha yüksektir.',
            '**Yüklü iletken:** Tek fazda L ve N → 2 yüklü; üç fazda L1-L2-L3 → 3 yüklü (dengeli yükte nötr yüklü sayılmaz). PE hiçbir zaman yüklü iletken sayılmaz.',
            '**Sigorta kuralı:** Ib ≤ In ≤ Iz·k. “En büyük In” sütunu bu kuralı yalnız akım kapasitesine göre verir; konut uygulamasında aydınlatmada 1,5 mm² → 10 A, prizde 2,5 mm² → 16 A gibi daha temkinli değerler yaygındır.',
          ],
        },
        { h: 'Tablo 1-B — Hesap küçük çıksa da inilmeyecek kesitler' },
        {
          table: {
            head: ['Hat', 'En küçük kesit (bakır)', 'Not'],
            rows: [
              ['Aydınlatma sortisi (buat → anahtar, lamba)', '1,5 mm²', 'Sigorta en çok 10 A'],
              ['Aydınlatma linyesi (pano → buat)', '2,5 mm²', 'Sorti 1,5 olduğu için sigorta yine 10 A'],
              ['Priz linyesi ve priz sortisi', '2,5 mm²', 'Konutta 16 A'],
              ['Kolon hattı (sayaç → daire panosu)', '4 mm²', 'Talep gücü çoğu zaman daha büyüğünü ister'],
              ['Yapı bağlantı hattı', 'Dağıtım şirketinin istediği değer', 'Yürürlükteki metni ve şirketin şartını kontrol et'],
              ['Koruma iletkeni (PE), faz ≤ 16 mm²', 'Fazla aynı', '16–35 mm² arası 16 mm²; üstünde fazın yarısı'],
              ['Ana eşpotansiyel iletkeni', '6 mm²', 'Ve en büyük PE’nin en az yarısı'],
            ],
          },
        },
        {
          p: 'İlk dört satır Elektrik İç Tesisleri Yönetmeliği’nden gelir. Linye başına sorti sayısını da unutma: aydınlatmada en çok **9**, prizde en çok **7** sorti; bir dairede en az iki aydınlatma linyesi.',
        },
        { h: 'Tablo 2 — Düzeltme katsayıları (PVC)' },
        { table: { head: ['Ortam sıcaklığı', 'Katsayı', 'Bir arada devre sayısı', 'Katsayı'], rows: T_DUZ } },
        {
          p: 'Gruplama katsayısı, aynı boru, kanal ya da demet içinde **birlikte döşenen devre** sayısına göredir (yüzeyde ya da kapalı demet hâli). Sıcaklık ve gruplama katsayıları **çarpılır**: 40 °C ortamda üç devre bir aradaysa k = 0,87 × 0,70 ≈ 0,61. Yani tablodaki 23 A’lik bir kesit bu koşulda yaklaşık 14 A taşır; 16 A sigortaya artık yetmez. Çatı arası, kazan dairesi ve kalabalık kablo kanalları bu yüzden ayrı dikkat ister.',
        },
        {
          box: 'mistake',
          text: 'Tablo 1’deki değeri koşul sütununa bakmadan almak. “2,5 mm² 27 A taşır” sözü yöntem C, 2 yüklü iletken, 30 °C ve tek devre içindir. Aynı kablo boru içinde, üç faz, sıcak bir tavanda ve beş devreyle yan yana çekilince bunun yarısının altına iner: 20 × 0,87 × 0,60 ≈ 10 A.',
        },
        { fig: FLOWK, caption: 'Kesit seçim akışı: önce akım ölçütü (sigorta ve Iz), sonra gerilim düşümü; en son çevrim empedansı ve kısa devre kontrolü. Gerilim düşümü tutmazsa bir üst kesite çıkıp yeniden bakılır.' },
        {
          example: {
            title: 'Çözümlü örnek: Bahçe deposuna hat',
            q: `Tek fazlı ${fmt(EX_K.P / 1000, 1)} kW’lık bir yük, panodan ${EX_K.L} m uzakta. Kablo boru içinde duvarda (B2), aynı boruda başka bir devre daha var (k = ${fmt(EX_K.k, 2)}). Yük prizden beslenecek; yönetmelik sınırı %1,5. Kesit ve sigortayı seç.`,
            given: [`P = ${EX_K.P} W, U = 230 V, cos φ ≈ 1`, `L = ${EX_K.L} m, yöntem B2, 2 yüklü iletken`, `k = ${fmt(EX_K.k, 2)}, κ = ${KAPPA} m/(Ω·mm²)`],
            steps: [
              `Yük akımı: Ib = ${EX_K.P} / 230 = ${fmt(EX_K.ib, 1)} A → standart sigorta In = ${EX_K.In} A.`,
              `Akım ölçütü: Iz·k ≥ ${EX_K.In} A olmalı. ${secStr(EX_K.a1)}: ${fmt(EX_K.iz1, 1)} × ${fmt(EX_K.k, 2)} = ${fmt(EX_K.izk1, 1)} A ≥ ${EX_K.In} A → akıma göre ${secStr(EX_K.a1)} yeter.`,
              `Gerilim düşümü (${secStr(EX_K.a1)}): ΔU = 2·L·I / (κ·A) = 2 × ${EX_K.L} × ${fmt(EX_K.ib, 1)} / (${KAPPA} × ${fmt(EX_K.a1, 1)}) = ${fmt(EX_K.du1, 2)} V → %${fmt((EX_K.du1 / U1) * 100, 2)}.`,
              `Sınır (%1,5) aşıldı, kesit büyüt: ${EX_K.tried.map((a) => `${secStr(a)} → ${fmt(EX_K.duOf(a), 2)} V = %${fmt((EX_K.duOf(a) / U1) * 100, 2)}`).join('; ')}. İlk uygun kesit ${secStr(EX_K.a)}.`,
              `Sigorta büyümez: yük aynı, In = ${EX_K.In} A kalır.`,
            ],
            result: `${secStr(EX_K.a)} kablo, ${EX_K.In} A sigorta, 30 mA RCD. Akıma göre ${secStr(EX_K.a1)} yeterdi; kesiti gerilim düşümü belirledi. Priz klemensi ${secStr(EX_K.a)} almıyorsa hattı kutuya kadar kalın getir, kutudaki klemensten prize 2,5 mm² ile in.`,
          },
        },
        {
          calc: {
            title: 'Kablo kesiti önerisi (akım + döşeme + uzunluk)',
            inputs: [
              { k: 'ib', label: 'Yük akımı Ib', v: 14, unit: 'A' },
              { k: 'yontem', label: 'Döşeme', v: 'B2', options: [['B2', 'B2: boru/kanal içinde'], ['C', 'C: yüzeyde kelepçeli']] },
              FAZ,
              { k: 'l', label: 'Hat uzunluğu (tek yön)', v: 25, unit: 'm' },
              { k: 'k', label: 'Düzeltme katsayısı (sıcaklık × gruplama)', v: 1, unit: '' },
              { k: 'cos', label: 'cos φ', v: 1, unit: '' },
              { k: 'lim', label: 'Gerilim düşümü sınırı', v: LIM.ip, options: [[LIM.ip, '%1,5 aydınlatma, priz'], [LIM.motor, '%3 motor'], [LIM.std, '%5 yalnız karşılaştırma']] },
            ],
            out: kesitOner,
          },
        },
        {
          p: 'Bu araç sırasıyla şunu yapar: (1) yük akımının üstündeki ilk **standart sigorta** değerini seçer; (2) seçtiğin döşeme yöntemi ve faz sayısına göre Tablo 1’den, düzeltme katsayısıyla çarpılmış kapasitesi bu sigortayı karşılayan **en küçük kesiti** bulur; (3) bu kesitte gerilim düşümünü hesaplar, sınırı aşıyorsa kesiti bir kademe büyütür ve tekrar dener. Hesap bakır, PVC ve 35 mm²’ye kadardır; reaktans ihmal edilmiştir (küçük kesitlerde etkisi azdır). Sonuç bir **öneridir**: çevrim empedansı ölçümü, kısa devre koşulu, cihazın kalkış akımı ve projedeki özel şartlar ayrıca kontrol edilir.',
        },
        { h: 'Tablo 3 — Gerilim düşümü: azami hat uzunluğu (tek faz)' },
        { table: { head: ['Kesit', 'Hattın akımı', '%1,5: aydınlatma, priz', '%3: tek fazlı motor', '%5: standart (karşılaştırma)'], rows: T_VD } },
        {
          p: `Koşul: tek faz 230 V, cos φ = 1, bakır (κ = ${KAPPA}); uzunluk **panodan yüke tek yön**, gidiş-dönüş formülün içindedir: L<sub>maks</sub> = (ΔU% / 100) · U · κ · A / (2 · I). Akım olarak hattın **gerçek yük akımını** al: 10 A sigortalı bir aydınlatma linyesi çoğu evde 2–3 A çeker, uzunluk da o oranda artar. Sigorta değeriyle bakmak temkinli sınırdır.`,
        },
        {
          box: 'warn',
          title: 'Hangi sütun?',
          text: 'Türkiye’de projeyi **Elektrik İç Tesisleri Yönetmeliği** bağlar: yapı bağlantı kutusundan tüketiciye kadar aydınlatma ve priz devrelerinde %1,5, motorlarda %3. TS HD 60364-5-52 aydınlatmada %3, öteki yüklerde %5 önerir; %5 sütunu yalnız karşılaştırma içindir, projede kullanma. Kolonun düşümü de bu bütçeden yer: kolonda %0,5 gittiyse linyeye %1 kalır, tablodaki uzunluk üçte ikiye iner.',
        },
        { fig: VDPLOT, caption: `Tek fazlı, 16 A çekilen bir hatta gerilim düşümü. Kesik çizgiler %1,5 ve %3 sınırlarıdır. %1,5’e 2,5 mm² yaklaşık ${fmt(lmax1(2.5, 16), 0)} m’de, 4 mm² ${fmt(lmax1(4, 16), 0)} m’de; %3’e ${fmt(lmax1(2.5, 16, 3), 0)} ve ${fmt(lmax1(4, 16, 3), 0)} m’de ulaşır. 1,5 mm² eğrisi yalnız karşılaştırmadır: 16 A’lik hatta kullanılmaz.` },
        { h: 'Tablo 3-B — Üç fazlı motor hattı: azami uzunluk (%3)' },
        { table: { head: ['Motor', 'In (Tablo 5)', ...VDM_SEC.map((a) => secStr(a))], rows: T_VDM } },
        {
          p: `Koşul: 400 V, cos φ = ${fmt(VDM_COS, 2)}, bakır, motor anma akımında çalışırken. “—”: akım o kesitin B2, 3 yüklü kapasitesini aşar. Doğrudan kalkışta akım 6–8 katına çıkar, düşüm de o oranda büyür; uzun hatta kontaktör bırakıyor ya da motor kalkamıyorsa kesiti tablodan büyük seç (bkz. **Üç faz, motorlar ve kumanda**).`,
        },
        {
          calc: {
            title: 'Bu hat en çok kaç metre? (ΔU ve Zs birlikte)',
            inputs: [
              { k: 'a', label: 'Kesit (L, N, PE aynı)', v: 2.5, options: [1.5, 2.5, 4, 6, 10, 16].map((a) => [a, secStr(a)]) },
              { k: 'm', label: 'Sigorta eğrisi', v: 5, options: [[5, 'B'], [10, 'C'], [20, 'D']] },
              { k: 'In', label: 'Sigorta anma akımı', v: 16, options: [6, 10, 16, 20, 25, 32, 40, 50, 63].map((i) => [i, `${i} A`]) },
              { k: 'ib', label: 'Gerçek yük akımı', v: 12, unit: 'A' },
              { k: 'ze', label: 'Panoda ölçülen çevrim empedansı', v: 0.5, unit: 'Ω' },
              { k: 'lim', label: 'ΔU sınırı', v: LIM.ip, options: [[LIM.ip, '%1,5 aydınlatma, priz'], [LIM.motor, '%3 motor']] },
            ],
            out: ({ a, m, In, ib, ze, lim }) => {
              if (!ok(ib)) return bad('Yük akımını (A) sıfırdan büyük gir.');
              if (!Number.isFinite(ze) || ze < 0) return bad('Çevrim empedansını (Ω) sıfır ya da pozitif gir.');
              if (!ok(a) || !ok(m) || !ok(In) || !ok(lim)) return bad('Kesit, eğri ve sigortayı seç.');
              if (ib > In) return bad(`Yük akımı (${fmt(ib, 1)} A) sigortadan (${In} A) büyük; önce sigortayı ve kesiti düzelt.`);
              const lu = lmax1(a, ib, lim);
              const zmax = (0.8 * U1) / (m * In);
              const lz = (zmax - ze) / loopR(1, a);
              const iz = IZ.B2[2][SEC.indexOf(a)];
              let s = `Gerilim düşümüne göre: **${dn(lu)} m**.\n`;
              if (lz <= 0) return `${s}Açma koşuluna göre: hiç. Panodaki Zs (${fmt(ze, 2)} Ω) sahadaki sınırın (${fmt(zmax, 2)} Ω) üstünde; bu eğriyle hat kurulmaz. Eğriyi, topraklamayı ya da RCD korumasını projeyle yeniden ele al.`;
              s += `Açma koşuluna göre (TN, Zs ≤ ${fmt(zmax, 2)} Ω): **${dn(lz)} m**.\nSınır: **${dn(Math.min(lu, lz))} m**, belirleyen ${lu <= lz ? 'gerilim düşümü' : 'sigortanın açması'}.`;
              if (In > iz) s += `\n⚠️ ${In} A, ${secStr(a)} için B2 kapasitesinden (${fmt(iz, iz % 1 ? 1 : 0)} A) büyük: bu kesite bu sigorta takılmaz.`;
              return s;
            },
          },
        },
        {
          calc: {
            title: 'Gerilim düşümü (V, %) ve önerilen kesit',
            inputs: [
              FAZ,
              { k: 'i', label: 'Akım', v: 16, unit: 'A' },
              { k: 'l', label: 'Uzunluk (tek yön)', v: 30, unit: 'm' },
              { k: 'a', label: 'Kesit', v: 2.5, options: SEC.map((a) => [a, secStr(a)]) },
              { k: 'cos', label: 'cos φ', v: 1, unit: '' },
              { k: 'lim', label: 'Sınır', v: LIM.ip, options: [[LIM.ip, '%1,5 aydınlatma, priz'], [LIM.motor, '%3 motor'], [LIM.std, '%5 yalnız karşılaştırma']] },
            ],
            out: ({ faz, i, l, a, cos, lim }) => {
              if (!ok(i)) return bad('Akımı (A) sıfırdan büyük gir.');
              if (!ok(l)) return bad('Uzunluğu (m) sıfırdan büyük gir.');
              if (!ok(a)) return bad('Bir kesit seç.');
              if (!ok(cos) || cos > 1) return bad('cos φ 0 ile 1 arasında olmalı.');
              if (!ok(lim)) return bad('Sınırı % olarak gir (ör. 3).');
              const U = faz === 3 ? U3 : U1;
              const f = faz === 3 ? SQ3 : 2;
              const du = (A) => (f * l * i * cos) / (KAPPA * A);
              const pct = (du(a) / U) * 100;
              const need = SEC.find((A) => (du(A) / U) * 100 <= lim);
              let s = `ΔU = ${fmt(du(a), 2)} V → **%${fmt(pct, 2)}** (${secStr(a)}, ${faz === 3 ? '400 V üç faz' : '230 V tek faz'}). ${pct <= lim ? '✔ sınırın altında.' : '✘ sınır aşıldı.'}\n`;
              s += need ? `Gerilim düşümüne göre en küçük uygun kesit: **${secStr(need)}** (%${fmt((du(need) / U) * 100, 2)}).` : '35 mm² bile yetmiyor: hattı kısalt ya da projeyle daha büyük kesit hesapla.';
              s += '\nAkım taşıma kapasitesini Tablo 1’den ayrıca kontrol et.';
              return s;
            },
          },
        },
        {
          box: 'tip',
          text: 'Gerilim düşümünü kabaca akılda tutmanın yolu: tek fazda 1 A, 1 m, 1 mm² için yaklaşık 2/56 ≈ 0,036 V düşüm olur. 16 A, 25 m, 2,5 mm² → 0,036 × 16 × 25 / 2,5 ≈ 5,7 V ≈ %2,5; priz için sınır aşıldı. Kafadan hesapla, şüphede araca bak.',
        },
        { checklist: { id: 'tablo-kesit', title: 'Kesiti siparişe yazmadan önce', items: [
          'Yük akımını cihaz etiketinden ya da projeden aldım, tahmin etmedim.',
          'Sigorta: Ib ≤ In ve In ≤ Iz × k.',
          'Döşeme yöntemi, sıcaklık ve aynı borudaki devre sayısı hesaba girdi.',
          'Gerilim düşümü: aydınlatma ve prizde %1,5, motorda %3; kolonun payı düşüldü.',
          'Kesit, Tablo 1-B’deki en küçük değerin altında değil.',
          'Sigortanın açması için Zs uygun; ölçülecek, rapora yazılacak.',
          'PE kesiti faza uygun; klemens ve boru bu kesiti alıyor.',
        ] } },
      ],
    },
    // ============================================================ 2
    {
      id: 'guc-akim',
      title: 'Güç, akım ve motorlar',
      blocks: [
        {
          p: 'Sahada en çok sorulan soru: “Bu cihaz kaç amper çeker?” Cevap güce, gerilime, faz sayısına ve güç katsayısına bağlıdır. Isıtıcı, su ısıtıcı, fırın rezistansı gibi **omik** yüklerde cos φ ≈ 1’dir; motorlu ve sürücülü yüklerde cos φ 1’in altındadır ve aynı güç için daha çok akım çekilir.',
        },
        { fig: TRI, caption: 'Formül üçgenleri: aradığın büyüklüğü kapat; kalan ikisi yan yanaysa çarp, üst üsteyse böl. Güç üçgeni yalnız cos φ = 1 (omik yük) içindir; diğer durumlarda cos φ ve faz katsayısı eklenir.' },
        { formula: 'I = P / (U · cos φ)', where: 'Tek faz. P: aktif güç (W), U: 230 V, cos φ: güç katsayısı.' },
        { formula: 'I = P / (√3 · U · cos φ)', where: 'Üç faz, dengeli yük. U: fazlar arası 400 V.' },
        { h: 'Tablo 4 — Güç → akım' },
        { table: { head: ['P (kW)', 'Tek faz 230 V, cos φ = 1 (A)', 'Üç faz 400 V, cos φ = 0,85 (A)', 'Üç faz 400 V, cos φ = 1 (A)'], rows: T_GUC } },
        {
          list: [
            'Omik tek fazlı yükte kaba kural: **1 kW ≈ 4,3 A**.',
            'Üç fazlı omik yükte: **1 kW ≈ 1,45 A** (faz başına); cos φ = 0,85 olan karışık yükte **1 kW ≈ 1,7 A**.',
            'Motorlarda tablodaki güç **milden alınan** güçtür; şebekeden çekilen güç verim kadar daha fazladır. Bu yüzden motor akımı için Tablo 5’e ya da motor akımı aracına bak.',
          ],
        },
        {
          calc: {
            title: 'Güç → akım',
            inputs: [{ k: 'p', label: 'Aktif güç P', v: 2000, unit: 'W' }, FAZ, { k: 'cos', label: 'cos φ', v: 1, unit: '' }],
            out: ({ p, faz, cos }) => {
              if (!ok(p)) return bad('Gücü (W) sıfırdan büyük gir.');
              if (!ok(cos) || cos > 1) return bad('cos φ 0 ile 1 arasında olmalı (omik yük için 1).');
              const i = faz === 3 ? p / (SQ3 * U3 * cos) : p / (U1 * cos);
              const s = p / cos;
              return `**I = ${fmt(i, 2)} A** ${faz === 3 ? '(her fazda, dengeli yük)' : ''}\nGörünür güç S = ${fmt(s / 1000, 2)} kVA. İlk standart sigorta: ${inAbove(i) ? `${inAbove(i)} A` : '125 A üstü'} (kesiti Tablo 1’den ayrıca kontrol et).`;
            },
          },
        },
        {
          calc: {
            title: 'Akım → güç',
            inputs: [{ k: 'i', label: 'Akım I', v: 16, unit: 'A' }, FAZ, { k: 'cos', label: 'cos φ', v: 1, unit: '' }],
            out: ({ i, faz, cos }) => {
              if (!ok(i)) return bad('Akımı (A) sıfırdan büyük gir.');
              if (!ok(cos) || cos > 1) return bad('cos φ 0 ile 1 arasında olmalı.');
              const s = faz === 3 ? SQ3 * U3 * i : U1 * i;
              return `Görünür güç S = **${fmt(s / 1000, 2)} kVA**, aktif güç P = **${fmt((s * cos) / 1000, 2)} kW**${cos < 1 ? `, reaktif güç Q = ${fmt((s * Math.sqrt(1 - cos * cos)) / 1000, 2)} kVAr` : ''}.\nÖrnek: ${faz === 3 ? 'üç fazlı' : 'tek fazlı'} ${fmt(i, 0)} A’lik bir sigortadan sürekli çekilebilecek azami güç budur.`;
            },
          },
        },
        { h: 'Tablo 5 — Üç fazlı asenkron motor: yaklaşık anma akımları (400 V)' },
        { table: { head: ['Güç (kW)', '≈ HP', 'Yaklaşık In (A)', 'Doğrudan kalkış ≈ (A)'], rows: T_MOT } },
        {
          p: 'Değerler 4 kutuplu, 400 V, standart verimli motorlar için yaygın katalog değerlerine yakın **yaklaşık** değerlerdir. Kutup sayısı, verim sınıfı ve üretici değiştikçe akım birkaç yüzde değişir. **Motor etiketi esastır**: termik ya da motor koruma şalteri ayarını etiketteki anma akımına göre yap. Doğrudan (direkt) kalkışta akım kısa süre için anma akımının yaklaşık 6–8 katına çıkar; bu yüzden motor hatlarında C ya da D eğrili sigorta ya da motor koruma şalteri kullanılır (bkz. **Üç faz, motorlar ve kumanda**).',
        },
        { formula: 'I = P<sub>mil</sub> / (√3 · U · cos φ · η)', where: 'P<sub>mil</sub>: etiketteki güç (W), η: verim (0,8–0,95), cos φ: etiketteki güç katsayısı. Tek fazlı motorda √3 yerine 1 ve U = 230 V.' },
        {
          calc: {
            title: 'Motor akımı (kW, cos φ, verim)',
            inputs: [
              { k: 'p', label: 'Mil gücü (etiket)', v: 5.5, unit: 'kW' },
              { k: 'faz', label: 'Sistem', v: 3, options: [[1, 'Tek faz 230 V'], [3, 'Üç faz 400 V']] },
              { k: 'cos', label: 'cos φ', v: 0.85, unit: '' },
              { k: 'eta', label: 'Verim η', v: 88, unit: '%' },
            ],
            out: ({ p, faz, cos, eta }) => {
              if (!ok(p)) return bad('Motor gücünü (kW) sıfırdan büyük gir.');
              if (!ok(cos) || cos > 1) return bad('cos φ 0 ile 1 arasında olmalı (etikette yazar, genelde 0,75–0,9).');
              if (!ok(eta) || eta > 100) return bad('Verimi % olarak 1–100 arasında gir (genelde 75–95).');
              const pe = (p * 1000) / (eta / 100);
              const i = faz === 3 ? pe / (SQ3 * U3 * cos) : pe / (U1 * cos);
              return `Şebekeden çekilen güç ≈ ${fmt(pe / 1000, 2)} kW → **In ≈ ${fmt(i, 1)} A**.\nDoğrudan kalkış akımı ≈ ${fmt(i * 6, 0)}–${fmt(i * 8, 0)} A (kısa süreli). Termik ayarı: etiketteki anma akımı (≈ ${fmt(i, 1)} A).`;
            },
          },
        },
        { h: 'Tablo 5-B — Kurulu güçten talep gücüne' },
        {
          table: {
            head: ['Daire sayısı', 'Bina katsayısı', 'Örnek: daire talebi 6 kW ise bina'],
            rows: EZ_BINA.map(([n, y]) => {
              const u = Number(n.split('–')[1]);
              return [n, `%${y}`, `${u} daire × 6 kW × ${fmt(y / 100, 2)} = ${fmt((u * 6 * y) / 100, 1)} kW`];
            }),
          },
        },
        {
          p: `Tek dairede kurulu gücün **ilk 8 kW’ının %60’ı, kalanının %40’ı** alınır: 11 kW kurulu güç → 0,6 × 8 + 0,4 × 3 = ${fmt(EZ_DAIRE(11), 1)} kW → ${fmt((EZ_DAIRE(11) * 1000) / U1, 1)} A. Yukarıdaki tablo bu daire taleplerinin toplamına uygulanır; asansör, hidrofor gibi ortak yükler ayrıca eklenir (Elektrik İç Tesisleri Yönetmeliği m.57). Daire başına en az alınacak güç için yürürlükteki metne bak. Bu güç kolon ve ana kesici içindir; tek bir linyenin kesitinde kullanılmaz.`,
        },
        {
          box: 'warn',
          text: 'Motorun etiketi yoksa ya da okunmuyorsa akımı tahminle değil, çalışırken **pens ampermetreyle** ölç. Termik röleyi “atmasın diye” anma akımının çok üstüne ayarlamak, motoru aşırı yükte yakmanın en kısa yoludur.',
        },
      ],
    },
    // ============================================================ 3
    {
      id: 'kompanzasyon',
      title: 'Güç katsayısı ve kompanzasyon',
      blocks: [
        {
          p: 'Motorlar, trafolar, eski tip balastlar gibi endüktif yükler şebekeden aktif gücün (P, kW) yanında **reaktif güç** (Q, kVAr) de çeker. Reaktif güç iş yapmaz ama kablolarda, trafoda akım olarak dolaşır; kayıpları ve gerilim düşümünü artırır. **Kompanzasyon**, bu reaktif gücü kondansatörlerle yerinde karşılayıp şebekeden çekilen akımı azaltmaktır. Belirli abone gruplarında reaktif tüketimin sınırı vardır.',
        },
        { h: 'Reaktif enerji sınırları: aşan öder' },
        {
          table: {
            head: ['Abonenin kurulu gücü', 'Endüktif / aktif', 'Kapasitif / aktif', 'cos φ olarak'],
            rows: [
              ['50 kVA ve üstü', `en çok %${REAK.buyuk.end}`, `en çok %${REAK.buyuk.kap}`, `endüktif yanda ≈ ${fmt(Math.cos(Math.atan(REAK.buyuk.end / 100)), 3)} ve üstü`],
              ['50 kVA altı', `en çok %${REAK.kucuk.end}`, `en çok %${REAK.kucuk.kap}`, `endüktif yanda ≈ ${fmt(Math.cos(Math.atan(REAK.kucuk.end / 100)), 2)} ve üstü`],
              ['Tek fazlı ve küçük güçlü aboneler (15 kW’a kadar)', 'Uygulanmaz', 'Uygulanmaz', 'Tarifeden doğrula'],
            ],
          },
        },
        {
          p: 'Oran, dönem boyunca sayaçtan geçen **enerjilerin** oranıdır: kVArh / kWh. Yaygın uygulamada sınır aşılınca yalnız fazlası değil reaktif enerjinin tamamı faturaya yazılır; kesin hüküm için güncel EPDK tarifesine bak. Hedef 0,95 birçok kitapta geçer ama 50 kVA ve üstünde yetmez: cos φ 0,95’te endüktif oran %33’tür.',
        },
        {
          calc: {
            title: 'Sayaç okumasından reaktif oran',
            inputs: [
              { k: 'p', label: 'Aktif tüketim (dönem)', v: 5000, unit: 'kWh' },
              { k: 'e', label: 'Endüktif', v: 1900, unit: 'kVArh' },
              { k: 'c', label: 'Kapasitif', v: 300, unit: 'kVArh' },
              { k: 'g', label: 'Kurulu güç', v: 1, options: [[1, '50 kVA ve üstü'], [0, '50 kVA altı']] },
              { k: 'h', label: 'Dönemde çalışma süresi', v: 220, unit: 'saat' },
            ],
            out: ({ p, e, c, g, h }) => {
              if (!ok(p)) return bad('Aktif tüketimi (kWh) sıfırdan büyük gir.');
              if (!Number.isFinite(e) || e < 0 || !Number.isFinite(c) || c < 0) return bad('Reaktif değerleri sıfır ya da pozitif gir.');
              if (!ok(h)) return bad('Çalışma süresini (saat) sıfırdan büyük gir.');
              const L = g >= 1 ? REAK.buyuk : REAK.kucuk;
              const re = (e / p) * 100;
              const rc = (c / p) * 100;
              let s = `Endüktif **%${fmt(re, 1)}** (sınır %${L.end}): ${re <= L.end ? 'uygun' : '**aşıldı**'}.\nKapasitif **%${fmt(rc, 1)}** (sınır %${L.kap}): ${rc <= L.kap ? 'uygun' : '**aşıldı**'}.`;
              if (re > L.end) s += `\nOranı %10’a indirmek için ortalama ≈ **${fmt((e - 0.1 * p) / h, 1)} kVAr** eksik. Kaba tahmindir; kademeleri yük ölçümü belirler.`;
              if (rc > L.kap) s += '\nKondansatör yük yokken devrede kalıyor olabilir: röle ayarına, yapışan kontaktöre, gece yüküne bak.';
              return s;
            },
          },
        },
        { fig: PTRI, caption: `Güç üçgeni: P = ${EX_KOMP.p} kW’lık bir yükte cos φ ${fmt(EX_KOMP.c1, 2)}’ten ${fmt(EX_KOMP.c2, 2)}’e çıkarılınca reaktif güç Q1’den Q2’ye iner; aradaki fark Qc kondansatörle karşılanır. Görünür güç S1’den S2’ye düşer.` },
        { formula: 'Q<sub>c</sub> = P · (tan φ<sub>1</sub> − tan φ<sub>2</sub>)', where: 'P: aktif güç (kW), φ<sub>1</sub>: mevcut açı, φ<sub>2</sub>: hedef açı. Q<sub>c</sub>: gereken kondansatör gücü (kVAr).' },
        { formula: 'S = √(P² + Q²)    cos φ = P / S    tan φ = Q / P', where: 'S: görünür güç (kVA), P: aktif güç (kW), Q: reaktif güç (kVAr).' },
        { h: 'Tablo 6 — Kompanzasyon katsayısı k = tan φ1 − tan φ2' },
        { table: { head: ['Mevcut cos φ1', ...C2.map((c) => `Hedef ${fmt(c, 2)}`)], rows: T_KOMP } },
        {
          p: 'Tabloyu şöyle kullan: mevcut güç katsayısını satırda, hedefi sütunda bul; kesişimdeki k sayısını aktif güçle (kW) çarp, gereken kVAr’ı bul. Örneğin 40 kW, cos φ 0,75 → 0,99 için k ≈ ' + fmt(EX_KOMP.k, 2) + ' → Q<sub>c</sub> ≈ ' + fmt(EX_KOMP.q, 1) + ' kVAr. Pratikte hedef 1,00 seçilmez: yük azaldığında aşırı kompanzasyona (kapasitif tüketim) düşülür; o da ayrıca sorun ve ceza konusudur.',
        },
        {
          example: {
            title: 'Çözümlü örnek: Atölye kompanzasyonu',
            q: `Bir atölyede ölçülen aktif güç ${EX_KOMP.p} kW, güç katsayısı ${fmt(EX_KOMP.c1, 2)}. Kurulu güç 50 kVA’nın üstünde olduğu için endüktif oran %20’nin altında kalmalı; hedef ${fmt(EX_KOMP.c2, 2)}. Gereken kondansatör gücünü ve görünür gücün ne kadar azaldığını bul.`,
            given: [`P = ${EX_KOMP.p} kW`, `cos φ1 = ${fmt(EX_KOMP.c1, 2)}`, `cos φ2 = ${fmt(EX_KOMP.c2, 2)}`],
            steps: [
              `tan φ1 = √(1 − ${fmt(EX_KOMP.c1, 2)}²) / ${fmt(EX_KOMP.c1, 2)} = ${fmt(tanOf(EX_KOMP.c1), 3)}; tan φ2 = ${fmt(tanOf(EX_KOMP.c2), 3)}.`,
              `k = ${fmt(tanOf(EX_KOMP.c1), 3)} − ${fmt(tanOf(EX_KOMP.c2), 3)} = ${fmt(EX_KOMP.k, 3)} (Tablo 6 ile aynı).`,
              `Qc = ${EX_KOMP.p} × ${fmt(EX_KOMP.k, 3)} = ${fmt(EX_KOMP.q, 1)} kVAr.`,
              `Kontrol: kalan endüktif oran = tan φ2 = %${fmt(tanOf(EX_KOMP.c2) * 100, 0)} < %20. Hedef 0,95 seçilseydi %${fmt(tanOf(0.95) * 100, 0)} kalır, sınır aşılırdı.`,
              `Görünür güç: S1 = ${EX_KOMP.p} / ${fmt(EX_KOMP.c1, 2)} = ${fmt(EX_KOMP.s1, 1)} kVA → S2 = ${EX_KOMP.p} / ${fmt(EX_KOMP.c2, 2)} = ${fmt(EX_KOMP.s2, 1)} kVA.`,
            ],
            result: `Yaklaşık ${fmt(EX_KOMP.q, 1)} kVAr kondansatör (kademeli, otomatik rölesiyle). Görünür güç ve dolayısıyla hat akımı yaklaşık %${fmt((1 - EX_KOMP.s2 / EX_KOMP.s1) * 100, 0)} azalır.`,
          },
        },
        {
          calc: {
            title: 'Kompanzasyon gücü (kVAr)',
            inputs: [
              { k: 'p', label: 'Aktif güç P', v: 40, unit: 'kW' },
              { k: 'c1', label: 'Mevcut cos φ1', v: 0.75, unit: '' },
              { k: 'c2', label: 'Hedef cos φ2', v: 0.99, unit: '' },
            ],
            out: ({ p, c1, c2 }) => {
              if (!ok(p)) return bad('Aktif gücü (kW) sıfırdan büyük gir.');
              if (!ok(c1) || c1 > 1 || !ok(c2) || c2 > 1) return bad('cos φ değerleri 0 ile 1 arasında olmalı.');
              if (c2 <= c1) return bad('Hedef cos φ2, mevcut cos φ1’den büyük olmalı; aksi hâlde kompanzasyona gerek yok.');
              const k = tanOf(c1) - tanOf(c2);
              const q = p * k;
              const i1 = (p * 1000) / (SQ3 * U3 * c1);
              const i2 = (p * 1000) / (SQ3 * U3 * c2);
              return `k = ${fmt(k, 3)} → **Qc ≈ ${fmt(q, 1)} kVAr**.\nÜç faz 400 V’ta hat akımı ${fmt(i1, 1)} A’den ${fmt(i2, 1)} A’e iner (%${fmt((1 - i2 / i1) * 100, 0)} azalma).\nKalan endüktif oran ≈ %${fmt(tanOf(c2) * 100, 0)}: ${tanOf(c2) * 100 <= REAK.buyuk.end ? '50 kVA üstü sınıra (%20) da uygun.' : tanOf(c2) * 100 <= REAK.kucuk.end ? 'yalnız 50 kVA altı sınıra (%33) uygun; üstünde hedefi 0,99 seç.' : 'sınırların üstünde, hedefi yükselt.'} Pano kademelerini yük değişimine göre böl (ör. küçük + büyük kademeler).`;
            },
          },
        },
        {
          box: 'warn',
          text: 'Kondansatörler enerji kesildikten sonra bir süre **şarjlı kalır**. Kompanzasyon panosunda çalışmadan önce deşarj süresinin geçmesini bekle ve uçlarda gerilim olmadığını ölç. Harmonik içeren tesislerde (çok sayıda sürücü, UPS, LED sürücüsü) düz kondansatör rezonansa girebilir; harmonik filtreli (reaktörlü) kompanzasyon için projeciyle çalış.',
        },
        {
          box: 'tip',
          text: 'Kompanzasyonun en iyi yeri yüke en yakın yerdir: büyük ve sürekli çalışan bir motorun kendi kondansatörü hem motor hattının akımını hem pano yükünü azaltır. Merkezi otomatik kompanzasyon ise değişken yükleri toplu olarak karşılar. İkisini birlikte kullanırken aşırı kompanzasyona dikkat et.',
        },
        { checklist: { id: 'tablo-reaktif', title: 'Faturada reaktif bedel çıktı: sırayla bak', items: [
          'Faturadan endüktif ve kapasitif kVArh’yi ayrı oku; oranı araçla hesapla.',
          'Endüktifse: kompanzasyon rölesinde bütün kademeler devrede mi?',
          'Kademe sigortaları ve kontaktörler sağlam mı (yetkili kişi, enerji kesikken)?',
          'Kondansatörlerde şişme, sızıntı, ısınma izi var mı?',
          'Kapasitifse: gece ve hafta sonu devrede kalan kademe ya da UPS, LED sürücüsü yükü var mı?',
          'Rölenin akım trafosu doğru fazda ve doğru yönde mi?',
          'Yeni makine eklendi mi, eski makine kalktı mı? Kademe hesabını yenile.',
        ] } },
      ],
    },
    // ============================================================ 4
    {
      id: 'koruma-test',
      title: 'Koruma elemanları ve test değerleri',
      blocks: [
        {
          p: 'Koruma elemanını doğru seçmek kadar, tesisatın onu gerçekten **çalıştırabildiğini** ölçmek de önemlidir. Aşağıdaki tablolar sigorta eğrilerini, kaçak akım rölesi seçimini, yalıtım direnci sınırlarını ve TN sistemde çevrim empedansı üst sınırlarını özetler. Ayrıntı ve ölçüm yöntemi için **Sigortalar, kaçak akım ve aşırı gerilim** ile **Ölçüm, test ve devreye alma** bölümlerine bak.',
        },
        { h: 'Tablo 7 — Otomatik sigorta (MCB) eğrileri' },
        {
          table: {
            head: ['Eğri', 'Anlık (manyetik) açma', 'Tipik kullanım', 'Not'],
            rows: [
              ['B', '3–5 × In', 'Konut aydınlatma ve priz, omik yükler, uzun hatlar', 'Düşük kısa devre akımında da hızlı açar'],
              ['C', '5–10 × In', 'Motorlu cihazlar, kompresör, LED sürücü grupları, ticari yükler', 'Kalkış akımlarına toleranslı; Zs sınırı daha sıkı'],
              ['D', '10–20 × In', 'Trafo, büyük motor, kaynak makinesi gibi yüksek ani akımlı yükler', 'Zs sınırı çok sıkı; uzun hatta açmayabilir'],
              ['K / Z (özel)', 'K: yüksek, Z: düşük çarpan', 'K: motor-trafo; Z: elektronik, yarı iletken koruma', 'Üretici eğrisine bak'],
            ],
          },
        },
        {
          p: 'Termik (aşırı yük) tarafı bütün eğrilerde benzerdir: 1,13 × In’de uzun sürede açmaz, 1,45 × In’de (konvansiyonel süre içinde, genelde 1 saat) açar. Eğrinin harfi yalnızca **manyetik** (anlık) bölgenin nerede başladığını söyler. Kesme kapasitesi (ör. 6 kA, 10 kA) ise ayrı bir değerdir: tesis noktasındaki olası kısa devre akımından büyük olmalıdır.',
        },
        { h: 'Tablo 8 — Kaçak akım rölesi (RCD) seçimi' },
        {
          table: {
            head: ['Tip', 'Algıladığı kaçak akım', 'Nerede kullanılır'],
            rows: [
              ['AC', 'Yalnız sinüs biçimli AC', 'Yeni tesislerde giderek terk ediliyor; elektronik yüklerde yetersiz kalabilir'],
              ['A', 'AC + darbeli DC', 'Konut ve genel kullanımda standart seçim'],
              ['F', 'A + karışık frekans (tek fazlı inverterli cihazlar)', 'Inverterli çamaşır makinesi, klima, ısı pompası hatları'],
              ['B', 'A + F + düz (pürüzsüz) DC', 'Üç fazlı sürücüler, bazı EV şarj ve FV uygulamaları (üretici koşuluna bak)'],
            ],
          },
        },
        {
          table: {
            head: ['Duyarlılık IΔn', 'Amaç', 'Tipik yer'],
            rows: [
              ['10 mA', 'Ek koruma, çok hassas yerler', 'Bazı özel uygulamalar, tek cihaz koruması'],
              ['30 mA', 'İnsan hayatını korumak (ek koruma)', 'Priz devreleri, banyo, dış mekân, şantiye, mobil cihazlar'],
              ['100 mA', 'Yangına karşı ve seçicilik', 'Gruplar üstünde, bazı TT tesisler'],
              ['300 mA', 'Yangın koruması', 'Bina girişi, ana dağıtım (gecikmeli/S tipiyle seçicilik)'],
            ],
          },
        },
        {
          box: 'note',
          text: 'Seçicilik için üst kademede gecikmeli (S tipi) ve anma kaçak akımı en az üç kat büyük RCD (ör. 300 mA), alt kademede 30 mA RCD kullanılır. Aynı duyarlılıkta iki ani RCD’yi seri koymak seçicilik sağlamaz; hata olunca hangisinin atacağı belirsizdir.',
        },
        { h: 'Tablo 9 — Yalıtım direnci ve RCD test değerleri' },
        {
          table: {
            head: ['Devre anma gerilimi', 'Test gerilimi (DC)', 'Asgari yalıtım direnci'],
            rows: [
              ['SELV / PELV (çok düşük gerilim)', '250 V', '0,5 MΩ'],
              ['500 V’a kadar (230/400 V tesisler dahil)', '500 V', '1 MΩ'],
              ['500 V üstü', '1000 V', '1 MΩ'],
            ],
          },
        },
        {
          table: {
            head: ['RCD testi (genel tip, ani)', 'Beklenen sonuç'],
            rows: [
              ['½ × IΔn', 'Açmamalı'],
              ['1 × IΔn', '300 ms içinde açmalı'],
              ['5 × IΔn', '40 ms içinde açmalı'],
              ['1 × IΔn, S tipi (gecikmeli)', '130 ms’den önce açmamalı, 500 ms içinde açmalı'],
              ['Test butonu', 'Mekanik olarak açmalı (ölçümün yerine geçmez)'],
            ],
          },
        },
        {
          p: 'Yalıtım ölçümünden önce hassas cihazlar (LED sürücüleri, dimmerler, elektronik termostatlar, parafudrlar) devreden ayrılır ya da faz ve nötr birleştirilip toprağa karşı ölçülür. Asgari değeri “geçmek” yetmez: yeni bir tesisatta tipik olarak yüzlerce MΩ, hatta ölçme sınırının üstü görülür. Birkaç MΩ gösteren yeni bir hat, “geçse de” bir yerde nem ya da ezik olduğunun habercisidir.',
        },
        { h: 'Tablo 10 — TN sistemde azami çevrim empedansı (Zs)' },
        { table: { head: ['In', 'B eğrisi Zs maks (Ω)', 'C eğrisi Zs maks (Ω)', 'B: sahada hedef (≈ %80) (Ω)'], rows: T_ZS } },
        {
          p: 'Hesap: Zs ≤ U<sub>0</sub> / I<sub>a</sub>; U<sub>0</sub> = 230 V, I<sub>a</sub> anlık açma akımı (B için 5 × In, C için 10 × In). Ölçüm soğuk iletkenle yapıldığından, işletme sıcaklığında direnç artışını karşılamak için sahada ölçülen değerin tablo değerinin yaklaşık %80’inin altında kalması yaygın bir pratiktir. Bu koşul tutmuyorsa hata anında sigorta yeterince hızlı açmaz; o hatta RCD koruması zorunlu hâle gelir ya da kesit büyütülür.',
        },
        { h: 'Tablo 10-B — Arızada en geç ne kadar sürede açmalı?' },
        {
          table: {
            head: ['Devre (230 V faz-toprak)', 'TN', 'TT'],
            rows: [
              ['32 A’e kadar priz ve sabit cihaz son devreleri', '0,4 s', '0,2 s'],
              ['Dağıtım devreleri (kolon, pano besleme) ve daha büyük devreler', '5 s', '1 s'],
            ],
          },
        },
        {
          p: 'TN’de B, C, D sigortanın **manyetik** bölgesi bu süreyi rahat karşılar; Tablo 10 bu yüzden manyetik akıma göre verilir. TT’de toprak direnci akımı küçük tuttuğu için sigorta açmaz, işi RCD yapar.',
        },
        { h: 'TT sistemde topraklama direnci' },
        { formula: 'R<sub>A</sub> · I<sub>Δn</sub> ≤ 50 V', where: 'R<sub>A</sub>: topraklayıcı ve koruma iletkeni direncinin toplamı (Ω), I<sub>Δn</sub>: RCD anma kaçak akımı (A), 50 V: genel ortamlar için izin verilen dokunma gerilimi.' },
        {
          calc: {
            title: 'TT topraklama: azami direnç (IΔn’ye göre)',
            inputs: [
              { k: 'idn', label: 'RCD IΔn', v: 30, unit: 'mA' },
              { k: 'ul', label: 'Dokunma gerilimi sınırı', v: 50, options: [[50, '50 V (genel)'], [25, '25 V (özel/ıslak ortam yaklaşımı)']] },
            ],
            out: ({ idn, ul }) => {
              if (!ok(idn)) return bad('IΔn değerini mA olarak sıfırdan büyük gir (ör. 30).');
              if (!ok(ul)) return bad('Bir dokunma gerilimi sınırı seç.');
              const ra = ul / (idn / 1000);
              return `**R_A ≤ ${fmt(ra, 0)} Ω** (${fmt(ul, 0)} V / ${fmt(idn, 0)} mA).\nBu teorik üst sınırdır. Toprak direnci mevsimle (kuru yaz, donmuş kış) değişir; ölçülen değerin bunun çok altında ve kararlı olmasını hedefle. RCD’nin çalışmasını ayrıca test et.`;
            },
          },
        },
        {
          box: 'mistake',
          text: '“RCD var, topraklama direnci ne olursa olsun fark etmez” demek. 30 mA için teorik sınır yüksek görünse de toprak direnci ölçülemeyecek kadar yüksekse ya da topraklama iletkeni kopuksa hata anında gövdede tehlikeli gerilim kalır ve RCD bozulduğunda hiçbir koruma kalmaz. Toprak hem ölçülür hem düzenli kontrol edilir.',
        },
      ],
    },
    // ============================================================ 5
    {
      id: 'montaj-boru',
      title: 'Montaj yükseklikleri, boru doluluğu, IP ve renk kodları',
      blocks: [
        {
          p: 'Bu kısımdaki tablolar sahada “kaç santim?”, “bu boruya kaç kablo girer?”, “dış mekâna hangi IP?”, “bu eski tesiste hangi renk neydi?” sorularının hızlı cevaplarıdır. Hepsinde **projede ya da şartnamede yazan değer önceliklidir**; tablo, yazılı bir değer olmadığında yaygın uygulamayı gösterir.',
        },
        { h: 'Tablo 11 — Yaygın montaj yükseklikleri (bitmiş döşemeden)' },
        {
          table: {
            head: ['Eleman', 'Yaygın yükseklik', 'Not'],
            rows: [
              ['Genel priz (oda)', '30–40 cm', 'Mobilya planına göre; süpürgelik üstü'],
              ['Mutfak tezgah üstü priz', '110–120 cm', 'Tezgah (≈ 90 cm) üstünde, eviye ve ocaktan uzak'],
              ['Ankastre cihaz, bulaşık-çamaşır prizi', 'Cihaz arkasında değil, yan dolapta erişilebilir', 'Cihazı çekmeden fişe ulaşılabilmeli'],
              ['Anahtar', '100–110 cm', 'Kapının açılan tarafında, kasadan 10–15 cm'],
              ['Klima prizi / bağlantı', '200–220 cm', 'İç ünite yanında, ünite yerleşimine göre'],
              ['Davlumbaz prizi', '200–220 cm', 'Davlumbaz bacası içinde kalacak şekilde'],
              ['TV ve data prizi', '30–40 cm ya da duvar TV için 100–120 cm', 'TV ünitesi planına göre'],
              ['Diyafon / interkom', '140–150 cm', 'Ekran göz hizasında'],
              ['Termostat', '140–150 cm', 'Güneş, radyatör ve kapı akımından uzak'],
              ['Buat', 'Tavandan 20–30 cm aşağı', 'Tüm buatlar aynı hizada: bulması kolay'],
              ['Dağıtım panosu', 'Orta noktası 150–160 cm', 'Girişe yakın, kuru, önü boş; banyo, WC ve mutfak tezgâhı üstünde olmaz'],
            ],
          },
        },
        {
          box: 'note',
          text: 'Banyoda yükseklikten önce **bölge** kuralı gelir: küvet ve duş çevresindeki bölgelerde priz, anahtar ve buat kısıtlıdır (bkz. **Özel yerler ve sistemler**). Engelli erişimi gereken yapılarda anahtar ve priz yükseklikleri için ilgili erişilebilirlik standardını kontrol et.',
        },
        { h: 'Tablo 12 — Boru çapı ve sığacak tek damarlı iletken sayısı (yaklaşık, ~%40 doluluk)' },
        { table: { head: ['Boru dış çapı', 'İç çap (spiral, yaklaşık)', '1,5 mm²', '2,5 mm²', '4 mm²', '6 mm²', '10 mm²'], rows: T_BORU } },
        {
          p: `Hesap: n = 0,40 × (d<sub>iç</sub>)² / (d<sub>kablo</sub>)². Tek damarlı PVC iletkenin dış çapı yaklaşık olarak ${KAB.map(([a, d]) => `${fmt(a, a % 1 ? 1 : 0)} mm² → ${fmt(d, 1)} mm`).join(', ')} alınmıştır. Spiral (koruge) borunun iç çapı aynı dış çaptaki düz borudan küçüktür; tablo spiral boru içindir. Bu sayılar **üst sınırdır**: güzergâhta çok dirsek, uzun düz parça ya da sonradan kablo eklenme ihtimali varsa bir iki adet eksik planla. Ayrıca aynı boruda birden fazla devre olması gruplama katsayısını devreye sokar (Tablo 2).`,
        },
        {
          box: 'tip',
          text: 'Konutta pratik bir alışkanlık: sorti borusu 16 mm, linye ve özel hat borusu 20 mm, pano çıkışları ve kolon güzergâhları 25 mm ve üstü. Boruyu bir çap büyük seçmek, ileride ilave bir hat çekmeyi kırımsız mümkün kılar.',
        },
        { h: 'Tablo 13 — IP koruma kodu (TS EN 60529)' },
        {
          table: {
            head: ['Rakam', '1. rakam: katı cisim ve toz', '2. rakam: su'],
            rows: [
              ['0', 'Korumasız', 'Korumasız'],
              ['1', '> 50 mm cisim (el sırtı)', 'Dikey damlayan su'],
              ['2', '> 12,5 mm cisim (parmak)', '15° eğimle damlayan su'],
              ['3', '> 2,5 mm cisim (alet, kalın tel)', 'Yağmur: 60°’ye kadar püskürtülen su'],
              ['4', '> 1 mm cisim (ince tel)', 'Her yönden sıçrayan su'],
              ['5', 'Toza karşı korumalı (sınırlı giriş)', 'Su jeti'],
              ['6', 'Toz geçirmez', 'Güçlü su jeti'],
              ['7', '—', 'Geçici daldırma (≈ 1 m)'],
              ['8', '—', 'Sürekli daldırma (üreticinin koşullarında)'],
              ['9K', '—', 'Yüksek basınçlı, sıcak su jeti'],
            ],
          },
        },
        {
          list: [
            '**IP20:** kuru iç mekân; pano içi modüler cihazlar, oda armatürleri.',
            '**IPX4:** banyoda duş-küvet çevresi bölgeler (jetli temizlik varsa IPX5), saçak altı.',
            '**IP44:** dış mekânda korunaklı yerler için asgari yaklaşım; bahçe prizleri kapaklı.',
            '**IP65–IP66:** yağmura, toza, yıkamaya açık yerler; sanayi, otopark, dış cephe.',
            '**IPX7–IPX8:** havuz içi, su altı armatürleri (çok düşük gerilimle ve özel kurallarla).',
            '“X” harfi, o rakamın test edilmediğini gösterir: IPX4 yalnız suya karşı sınıflandırılmıştır.',
          ],
        },
        { h: 'Tablo 14 — İletken renk kodları (TS HD 308) ve eski tesisler' },
        {
          table: {
            head: ['İletken', 'Güncel renk', 'Eski tesislerde rastlanabilen', 'Saha notu'],
            rows: [
              ['Faz L1 (tek fazda L)', 'Kahverengi', 'Siyah, kırmızı ya da herhangi bir renk', 'Renge güvenme, ölç'],
              ['Faz L2', 'Siyah', 'Siyah, kırmızı, sarı', 'Üç fazda faz sırasını ölçerek belirle'],
              ['Faz L3', 'Gri', 'Siyah, kahverengi, mavi bile olabilir', 'Faz sırası cihazı kullan'],
              ['Nötr N', 'Mavi (açık mavi)', 'Gri, siyah; bazen faz olarak kullanılmış mavi', 'Nötrde gerilim olabilir (kopuk nötr)'],
              ['Koruma PE', 'Yeşil-sarı', 'Çok eski tesislerde kırmızı bile olabilir; çoğu zaman hiç yok', 'Yeşil-sarı başka amaçla asla kullanılmaz'],
              ['PEN (TN-C)', 'Yeşil-sarı + uçlarda mavi işaret (ya da tersi)', 'Eski binalarda sık', 'PEN kesilmez, ayrıldıktan sonra birleştirilmez'],
              ['Anahtar dönüşü', 'Kahverengi ya da siyah (faz rengi)', 'Herhangi bir renk', 'Mavi ve yeşil-sarı dönüş olarak kullanılmaz'],
              ['DC + / − (FV vb.)', 'Genellikle kırmızı / siyah ya da işaretli', 'Değişken', 'Etiket ve polarite ölçümü şart'],
            ],
          },
        },
        {
          p: 'Makine ve kumanda panolarında (IEC 60204-1 yaklaşımı) güç devreleri siyah, AC kumanda devreleri kırmızı, DC kumanda devreleri mavi, dışarıdan beslenen ve ana şalter açıkken bile gerilimli kalabilen kilitleme devreleri turuncu ile işaretlenir. Bu renkler bina tesisatındaki renklerle karıştırılmamalıdır; panonun kendi şemasına bak.',
        },
        {
          box: 'warn',
          text: 'Eski bir tesiste rengi “bilinen” bir iletkene dokunmadan önce **her zaman gerilim yokluğunu iki kutuplu test cihazıyla doğrula**. Mavinin nötr, yeşil-sarının toprak olduğunu varsaymak, bir önceki ustanın da kurala uyduğunu varsaymaktır.',
        },
      ],
    },
    // ============================================================ 6
    {
      id: 'aydinlatma-enerji',
      title: 'Aydınlatma hesabı ve enerji tüketimi',
      blocks: [
        {
          p: 'Bir odaya kaç armatür gerektiğini “göz kararı” değil, **lümen yöntemiyle** kabaca hesaplayabilirsin. Kesin aydınlatma tasarımı için ışık hesabı yazılımları ve üretici fotometrik verileri kullanılır; ama keşifte ve teklifte bu hızlı hesap çoğu zaman yeterince isabetlidir.',
        },
        { formula: 'N = (E · A) / (Φ · UF · MF)', where: 'N: armatür sayısı, E: istenen ortalama aydınlık düzeyi (lx), A: alan (m²), Φ: bir armatürün ışık akısı (lm), UF: faydalanma faktörü (oda ve armatüre göre ≈ 0,4–0,7), MF: bakım faktörü (temiz ortam ≈ 0,8).' },
        { h: 'Tablo 15 — Tipik aydınlık düzeyleri (yaklaşık)' },
        {
          table: {
            head: ['Mekân / iş', 'Ortalama aydınlık düzeyi', 'Not'],
            rows: [
              ['Koridor, geçiş alanı', '100 lx', 'Merdivenlerde biraz daha fazla'],
              ['Depo, kiler', '100–200 lx', 'Raf aralarına dikkat'],
              ['Oturma odası (genel)', '100–300 lx', 'Okuma köşesine ayrıca lokal ışık'],
              ['Mutfak tezgahı', '300–500 lx', 'Tezgah altı lokal aydınlatma etkili'],
              ['Ofis masası, okuma-yazma', '500 lx', 'Kamaşmayı sınırlayan armatür'],
              ['Atölye, montaj işi', '300–750 lx', 'İşin inceliğine göre'],
              ['Teknik çizim, ince iş', '750 lx ve üstü', 'Renk sunumu (CRI) önemli'],
            ],
          },
        },
        {
          p: 'Değerler, iç mekân aydınlatma standardında (TS EN 12464-1) yer alan değerlere yakın, yuvarlatılmış yaygın değerlerdir. Ayrıntılı ve güncel değerler için standarda, armatür seçimi için **Aydınlatma tesisatı** bölümüne bak.',
        },
        {
          example: {
            title: 'Çözümlü örnek: Ofis odası',
            q: `${EX_L.en} m × ${EX_L.boy} m bir ofis odasında ${EX_L.E} lx ortalama aydınlık isteniyor. Her biri ${EX_L.phi} lm veren LED panel kullanılacak. UF = ${fmt(EX_L.uf, 1)}, MF = ${fmt(EX_L.mf, 1)}. Kaç armatür gerekir?`,
            given: [`A = ${EX_L.en * EX_L.boy} m²`, `E = ${EX_L.E} lx`, `Φ = ${EX_L.phi} lm`, `UF = ${fmt(EX_L.uf, 1)}, MF = ${fmt(EX_L.mf, 1)}`],
            steps: [
              `Gereken toplam ışık akısı (kayıplar hariç): E · A = ${EX_L.E} × ${EX_L.en * EX_L.boy} = ${EX_L.E * EX_L.en * EX_L.boy} lm.`,
              `Bir armatürün işe yarayan akısı: Φ · UF · MF = ${EX_L.phi} × ${fmt(EX_L.uf, 1)} × ${fmt(EX_L.mf, 1)} = ${fmt(EX_L.phi * EX_L.uf * EX_L.mf, 0)} lm.`,
              `N = ${EX_L.E * EX_L.en * EX_L.boy} / ${fmt(EX_L.phi * EX_L.uf * EX_L.mf, 0)} = ${fmt(EX_L.n, 2)} → yukarı yuvarla: ${EX_L.N}.`,
              `Düzgün ızgara için bir üst sayıya çık: 3 × 5 = ${EX_L.Ng} armatür → ${EX_L.Ng} × ${fmt(EX_L.phi * EX_L.uf * EX_L.mf, 0)} / ${EX_L.en * EX_L.boy} = ${fmt(EX_L.Eg, 0)} lx.`,
            ],
            result: `En az ${EX_L.N} armatür; düzgün yerleşim için ${EX_L.Ng} (3 sıra × 5). Aşağı yuvarlarsan istenen aydınlığa ulaşamazsın. Armatürlerin ışık akısını ambalajdaki “lümen” değerinden al; watt değeri ışık miktarını göstermez.`,
          },
        },
        {
          calc: {
            title: 'Lümen yöntemi: armatür sayısı',
            inputs: [
              { k: 'en', label: 'Oda eni', v: 4, unit: 'm' },
              { k: 'boy', label: 'Oda boyu', v: 5, unit: 'm' },
              { k: 'e', label: 'İstenen aydınlık E', v: 300, unit: 'lx' },
              { k: 'phi', label: 'Armatür ışık akısı Φ', v: 2000, unit: 'lm' },
              { k: 'uf', label: 'Faydalanma faktörü UF', v: 0.55, unit: '' },
              { k: 'mf', label: 'Bakım faktörü MF', v: 0.8, unit: '' },
            ],
            out: ({ en, boy, e, phi, uf, mf }) => {
              if (!ok(en) || !ok(boy)) return bad('Oda en ve boyunu (m) sıfırdan büyük gir.');
              if (!ok(e)) return bad('İstenen aydınlık düzeyini (lx) sıfırdan büyük gir.');
              if (!ok(phi)) return bad('Armatürün ışık akısını (lm) sıfırdan büyük gir.');
              if (!ok(uf) || uf > 1 || !ok(mf) || mf > 1) return bad('UF ve MF 0 ile 1 arasında olmalı (tipik UF 0,4–0,7; MF 0,7–0,9).');
              const a = en * boy;
              const n = (e * a) / (phi * uf * mf);
              const N = Math.ceil(n);
              const eGer = (N * phi * uf * mf) / a;
              return `Alan ${fmt(a, 1)} m² → N = ${fmt(n, 2)} → **${N} armatür**.\nBu sayıyla ortalama aydınlık ≈ ${fmt(eGer, 0)} lx olur. Düzgün yerleşim için satır × sütun düzenine göre bir üst sayıya çıkabilirsin.`;
            },
          },
        },
        { h: 'Enerji tüketimi' },
        { formula: 'E (kWh) = P (W) · t (saat) / 1000', where: 'Günlük kullanımı gün sayısıyla çarpınca aylık tüketim çıkar. Termostatlı cihazlarda (buzdolabı, termosifon, klima) cihaz her an tam güç çekmez; gerçek tüketim daha düşüktür.' },
        {
          table: {
            head: ['Cihaz', 'Tipik güç (yaklaşık)', 'Not'],
            rows: [
              ['LED ampul', '5–12 W', 'Eşdeğer akkor lambanın yaklaşık 1/6–1/8’i'],
              ['Su ısıtıcı (kettle)', '2000–2200 W', 'Kısa süreli, yüksek akım'],
              ['Elektrikli fırın', '2000–3500 W', 'Ayrı hat'],
              ['Çamaşır / bulaşık makinesi', '2000–2500 W (ısıtma sırasında)', 'Program boyunca ortalama daha düşük'],
              ['Split klima (küçük konut tipi)', '700–1500 W (soğutmada)', 'Inverterli modelde değişken'],
              ['Termosifon', '1500–3000 W', 'Termostatlı'],
              ['Elektrikli araç şarjı', '3,7 / 7,4 / 11 / 22 kW', 'Ayrı linye ve kendi RCD’si; faz sayısına göre'],
            ],
          },
        },
        {
          p: 'Değerler tipik aralıklardır; **cihaz etiketi esastır**. Bu tablo özellikle bağlantı gücü yeterli mi sorusunda işe yarar: aynı anda çalışabilecek yüklerin toplamını Tablo 4 ile akıma çevir ve sayaç sigortasıyla karşılaştır.',
        },
        {
          calc: {
            title: 'Aylık enerji tüketimi (kWh)',
            inputs: [
              { k: 'w', label: 'Cihaz gücü', v: 1500, unit: 'W' },
              { k: 'h', label: 'Günlük çalışma', v: 2, unit: 'saat/gün' },
              { k: 'g', label: 'Gün sayısı', v: 30, unit: 'gün' },
              { k: 'f', label: 'Birim fiyat (isteğe bağlı, 0 = hesaplama)', v: 0, unit: 'TL/kWh' },
            ],
            out: ({ w, h, g, f }) => {
              if (!ok(w)) return bad('Cihaz gücünü (W) sıfırdan büyük gir.');
              if (!ok(h) || h > 24) return bad('Günlük çalışma süresi 0’dan büyük, 24 saatten küçük ya da eşit olmalı.');
              if (!ok(g)) return bad('Gün sayısını sıfırdan büyük gir.');
              const kwh = (w * h * g) / 1000;
              let s = `Günlük ${fmt((w * h) / 1000, 2)} kWh → **${fmt(kwh, 1)} kWh** (${fmt(g, 0)} gün).`;
              if (ok(f)) s += `\nYaklaşık enerji bedeli: ${fmt(kwh * f, 2)} TL (vergi ve sabit bedeller hariç; faturadaki birim fiyatı kullan).`;
              else if (Number.isFinite(f) && f < 0) s += '\n⚠️ Birim fiyat negatif olamaz; maliyet hesaplanmadı.';
              s += '\nTermostatlı cihazlarda gerçek tüketim daha düşüktür; kesin değer için ölçüm prizi ya da sayaç okuması kullan.';
              return s;
            },
          },
        },
      ],
    },
    // ============================================================ 7
    {
      id: 'formuller',
      title: 'Formül özeti ve birim dönüşümleri',
      blocks: [
        {
          p: 'Aşağıda sahada en sık kullanılan formüller tek yerde. Hepsinin açıklaması ilgili bölümlerde var; burada amaç hatırlatmak. Formüllerde U gerilimi (V), I akımı (A), R direnci (Ω), P aktif gücü (W), cos φ güç katsayısını gösterir.',
        },
        { formula: 'U = I · R    P = U · I = I² · R = U² / R', where: 'Ohm yasası ve doğru akımda / omik yükte güç.' },
        { formula: 'P = U · I · cos φ    (tek faz)', where: 'U = 230 V. Görünür güç S = U · I (VA).' },
        { formula: 'P = √3 · U · I · cos φ    (üç faz)', where: 'U = 400 V fazlar arası; dengeli yük. √3 ≈ 1,732.' },
        { formula: 'R = L / (κ · A)', where: `İletken direnci. L: uzunluk (m), A: kesit (mm²), κ: bakır için ≈ ${KAPPA}, alüminyum için ≈ 35 m/(Ω·mm²) (20 °C civarı).` },
        { formula: 'ΔU = 2 · L · I · cos φ / (κ · A)    ΔU = √3 · L · I · cos φ / (κ · A)', where: 'Gerilim düşümü: solda tek faz, sağda üç faz (fazlar arası). Yüzde için 230 V ya da 400 V’a böl, 100 ile çarp.' },
        { formula: 'Z<sub>s</sub> ≤ U<sub>0</sub> / I<sub>a</sub>    R<sub>A</sub> · I<sub>Δn</sub> ≤ 50 V', where: 'TN sistemde otomatik açma koşulu ve TT sistemde topraklama koşulu.' },
        { formula: 'Q<sub>c</sub> = P · (tan φ<sub>1</sub> − tan φ<sub>2</sub>)    N = E · A / (Φ · UF · MF)', where: 'Kompanzasyon gücü ve lümen yöntemi.' },
        { formula: 'I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub> · k    I<sub>2</sub> ≤ 1,45 · I<sub>z</sub>', where: 'Kablo-sigorta uyumu: yük akımı ≤ sigorta anma akımı ≤ düzeltilmiş kablo kapasitesi. MCB’lerde I<sub>2</sub> = 1,45 · I<sub>n</sub> olduğundan ikinci koşul kendiliğinden sağlanır.' },
        { h: 'Tablo 16 — Birim dönüşümleri ve önekler' },
        {
          table: {
            head: ['Büyüklük', 'Dönüşüm', 'Not'],
            rows: [
              ['Güç', '1 HP (beygir) ≈ 0,746 kW; 1 kW ≈ 1,34 HP', 'Motor etiketlerinde kW esastır; eski etiketlerde PS (≈ 0,735 kW) görülebilir'],
              ['Enerji', '1 kWh = 3,6 MJ = 1000 Wh', 'Fatura birimi'],
              ['Soğutma gücü', '1 kW ≈ 3412 BTU/h; 9000 BTU/h ≈ 2,6 kW (soğutma)', 'Klimanın elektrik gücü bunun yaklaşık 1/3’ü'],
              ['Isı ve enerji', '1 kcal ≈ 4,19 kJ; 1 kWh ≈ 860 kcal', 'Isıtıcı ve termosifon hesapları'],
              ['Kesit', '1 mm² = 10⁻⁶ m²; AWG 14 ≈ 2,1 mm², AWG 12 ≈ 3,3 mm²', 'İthal cihaz kablolarında AWG görülür'],
              ['Aydınlık', '1 lx = 1 lm/m²', 'Lümen kaynaktan çıkan, lüks yüzeye düşen ışık'],
              ['Önekler', 'm (mili) = 10⁻³, µ (mikro) = 10⁻⁶, k (kilo) = 10³, M (mega) = 10⁶', '30 mA = 0,03 A; 1 MΩ = 1 000 000 Ω'],
              ['Sıcaklık', '°F = °C × 1,8 + 32', 'Bazı ithal cihaz etiketlerinde'],
            ],
          },
        },
        {
          box: 'tip',
          text: 'Birim hatası en sık yapılan hesap hatasıdır: kW ile W’yi, mA ile A’yı, mm² ile mm’yi karıştırmak. Her hesabın sonunda sonucu sağduyuyla kontrol et: “2 kW’lık su ısıtıcı 9 A çeker” mantıklı, “90 A çeker” değil.',
        },
        {
          box: 'mistake',
          text: 'Üç fazlı hesapta fazlar arası gerilim (400 V) yerine faz-nötr gerilimini (230 V) √3 ile birlikte kullanmak. Ya P = √3 · 400 · I · cos φ, ya da P = 3 · 230 · I · cos φ: ikisi aynı sonucu verir; ikisini karıştırmak akımı √3 kat yanlış çıkarır.',
        },
      ],
    },
    // ============================================================ 8
    {
      id: 'cep-kurallari',
      title: 'Cep kuralları ve tablo tuzakları',
      blocks: [
        {
          p: 'Merdivenin üstünde, elin doluyken telefon açılmaz. Aşağıdaki kurallar kabaca doğru sonucu birkaç saniyede verir. Karar için değil, **yanlışı yakalamak** için kullan: hesap makinesinin verdiği sonuç bu kurallardan çok uzaksa bir birim hatası vardır.',
        },
        { h: 'Tablo 17 — Akılda tutulacak on kural' },
        {
          table: {
            head: ['Kural', 'Gerçek hesap', 'Ne işe yarar'],
            rows: [
              ['Tek fazda 1 kW ≈ 4,3 A', `1000 / 230 = ${fmt(1000 / U1, 2)} A`, 'Sigorta yeter mi?'],
              ['Üç fazda 1 kW ≈ 1,45 A (ısıtıcı)', `1000 / (√3 · 400) = ${fmt(1000 / (SQ3 * U3), 2)} A`, 'Fırın, ısıtıcı, kolon'],
              ['400 V motor: amper ≈ kW’ın iki katı', `5,5 kW → ${fmt(MOT.find((m) => m[0] === 5.5)[1], 1)} A; 15 kW → ${MOT.find((m) => m[0] === 15)[1]} A`, 'Pens ölçümünü yorumlama'],
              ['Sigortası kadar yüklü hatta her 10 m ≈ %1 düşüm', `1,5 mm²/10 A: %${fmt(pct10(1.5, 10), 2)}; 2,5/16: %${fmt(pct10(2.5, 16), 2)}; 4/25: %${fmt(pct10(4, 25), 2)}`, '%1,5 sınırı ≈ 15 m tam yük'],
              ['2,5 mm² hatta 10 m gidiş-dönüş ≈ 0,14 Ω', `2 · 10 · 0,0178 / 2,5 = ${fmt(loopR(10, 2.5), 3)} Ω`, 'Zs ve süreklilik okuması mantıklı mı?'],
              ['1,5 mm² hatta 10 m gidiş-dönüş ≈ 0,24 Ω', `2 · 10 · 0,0178 / 1,5 = ${fmt(loopR(10, 1.5), 3)} Ω`, 'Aynı'],
              ['1 HP ≈ 3/4 kW', '0,746 kW', 'Eski motor etiketi'],
              ['Sürekli açık 1 W ≈ yılda 9 kWh', `8760 h → ${fmt(8.76, 2)} kWh`, 'Bekleme tüketimi: 10 W ≈ 88 kWh/yıl'],
              [`${SU.L} L suyu ${SU.dT} °C ısıtmak ≈ 2,6 kWh`, `${SU.L} · ${SU.dT} · 1,163 / 1000 = ${fmt(SU.kwh, 2)} kWh`, `${SU.kw} kW termosifon ≈ ${fmt(SU.kwh / SU.kw, 1)} saat`],
              ['B16’nın Zs sınırı ≈ 2,9 Ω, C16’nınki yarısı', `230/80 = ${fmt(U1 / 80, 2)}; 230/160 = ${fmt(U1 / 160, 2)} Ω`, 'Eğri değişince ölçümü yeniden yorumla'],
            ],
          },
        },
        { h: 'Tablo tuzakları: sık yapılan yanlış okumalar' },
        {
          table: {
            head: ['Yanlış okuma', 'Ne olur', 'Doğrusu'],
            rows: [
              ['Borudaki kabloya C sütununu uygulamak', `2,5 mm² için 23 yerine 27 A yazar, 25 A sigorta takarsın; kablo ısınır`, 'Boru ve kanal B2; C yalnız yüzeye kelepçeli kablo'],
              ['Uzunluğu gidiş-dönüş girmek', 'Düşüm iki kat çıkar, gereksiz kalın kablo alırsın', 'Tek yön mesafe; 2 çarpanı formülde'],
              ['Zs’yi B sütunundan okuyup C sigorta takmak', 'C16’da 2,5 Ω “uygun” görünür; oysa sınır 1,44 Ω', 'Eğriyi sigortanın üstünden oku'],
              ['kVA’yı kW sanmak', 'Jeneratör ve UPS küçük kalır', 'kW = kVA × cos φ'],
              ['Klimanın BTU değerini elektrik gücü sanmak', '12 000 BTU/h = 3,5 kW soğutmadır; hattı üç kat büyük hesaplarsın', 'Etiketteki “çekilen güç / akım” satırı'],
              ['Düz borunun iç çapını spirale uygulamak', 'Kablo sığmaz, çekerken yalıtım soyulur', 'Tablo 12 spiral içindir; elindeki borunun iç çapını ölç'],
              ['%3 sütunuyla priz hattı çekmek', 'Proje kontrolünde döner, cihaz uçta zayıf çalışır', 'Priz ve aydınlatma %1,5'],
              ['Üç fazlı motorda tek faz formülü', 'Akım √3 kat yanlış çıkar, termik yanlış ayarlanır', 'Etiketteki akım; hesapta √3 · 400'],
            ],
          },
        },
        {
          box: 'example',
          title: 'Kuralla yakalanan hata',
          text: `Usta, 30 m uzaktaki 2 kW’lık ısıtıcı için “düşüm %${fmt((((2 * 30 * 2000) / U1) / (KAPPA * 2.5) / U1) * 100 * 10, 0)}” bulmuş. Kural ne diyor? 2 kW ≈ 8,7 A, 16 A’in yarısı; 2,5 mm²’de 16 A her 10 m’de %1 ise 8,7 A yaklaşık %0,5, 30 m’de ≈ %1,6. Sonuç on kat büyük: 2,5 yerine 0,25 yazılmış. Doğrusu %${fmt((((2 * 30 * 2000) / U1) / (KAPPA * 2.5) / U1) * 100, 1)}; %1,5’i az farkla aşar, 4 mm² gerekir.`,
        },
        {
          box: 'life',
          title: 'Panonun kapağına küçük bir kart',
          text: 'Kendi panonun ya da atölyenin kapağına dört satır yaz: 1 kW = 4,3 A; priz 2,5 mm² / 16 A; tam yükte 15 m = %1,5; B16 → Zs 2,3 Ω altı (sahada). Çırağın en çok sorduğu dört soru bunlardır.',
        },
      ],
    },
    // ============================================================ 9
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Tablo değerini almadan önce **koşulunu** oku: döşeme yöntemi (B2, C), yüklü iletken sayısı, ortam sıcaklığı, gruplama.',
            'Kesit seçiminin sırası: Ib → In (standart) → Iz·k ≥ In → gerilim düşümü → Zs ve kısa devre kontrolü.',
            'Gerilim düşümü sınırı: aydınlatma ve prizde %1,5, motorda %3 (yönetmelik). Tam yüklü bir hatta her 10 m yaklaşık %1 götürür.',
            'En küçük kesit: aydınlatma sortisi 1,5; aydınlatma linyesi ve priz hattı 2,5; kolon 4 mm².',
            'Omik yükte tek faz 1 kW ≈ 4,3 A; üç faz 1 kW ≈ 1,45 A (cos φ = 0,85’te ≈ 1,7 A).',
            'Motor akımı için etiket esastır; doğrudan kalkışta akım 6–8 × In olur.',
            'Kompanzasyon: Qc = P · (tan φ1 − tan φ2); endüktif oran 50 kVA ve üstünde %20’yi, altında %33’ü aşmamalı.',
            'B eğrisi 3–5 × In, C eğrisi 5–10 × In, D eğrisi 10–20 × In’de anlık açar; Zs sınırı buna göre değişir.',
            'İnsan koruması için 30 mA RCD; konutta tip A standart, inverterli yüklerde F, düz DC kaçak olabilecek yerde B.',
            'Yalıtım: 230/400 V devrede 500 V DC ile en az 1 MΩ; RCD: 1 × IΔn’de 300 ms, 5 × IΔn’de 40 ms içinde açmalı.',
            'TT sistemde R_A · IΔn ≤ 50 V; 30 mA için teorik sınır yüksek olsa da düşük ve kararlı bir değer hedeflenir.',
            'Hesap araçları öneri verir; son karar projede, ölçümde ve cihaz etiketindedir.',
          ],
        },
        {
          check: [
            { q: '2,5 mm² bakır PVC kablo, boru içinde (B2), tek faz. Tablodaki kapasite nedir, konutta hangi sigorta yaygındır?', a: `B2, 2 yüklü iletken için ${IZ.B2[2][1]} A; konut priz hatlarında yaygın olarak 16 A sigorta kullanılır.` },
            { q: 'Aynı boruda 3 devre ve 40 °C ortamda düzeltme katsayısı yaklaşık kaçtır?', a: `0,87 × 0,70 ≈ ${fmt(0.87 * 0.7, 2)}.` },
            { q: '3 kW’lık omik yük tek fazda kaç amper çeker?', a: `3000 / 230 ≈ ${fmt(3000 / 230, 1)} A.` },
            { q: '7,5 kW üç fazlı motorun 400 V’ta yaklaşık anma akımı ve doğrudan kalkış akımı nedir?', a: `Yaklaşık 15,5 A; kalkışta yaklaşık ${fmt(15.5 * 6, 0)}–${fmt(15.5 * 8, 0)} A. Kesin değer etikettedir.` },
            { q: '2,5 mm² priz hattında 16 A için %1,5 gerilim düşümünde azami uzunluk kaç metredir?', a: `L = 0,015 × 230 × ${KAPPA} × 2,5 / (2 × 16) ≈ ${fmt(lmax1(2.5, 16), 1)} m (tek yön). Gerçek yük 8 A ise iki katı.` },
            { q: 'Kurulu gücü 80 kVA olan atölyede cos φ 0,95 yeterli mi?', a: `Hayır. tan φ = ${fmt(tanOf(0.95), 2)}, yani endüktif oran %${fmt(tanOf(0.95) * 100, 0)}; 50 kVA ve üstünde sınır %20’dir. Hedef 0,98’in üstünde olmalı, pratikte 0,99 seçilir.` },
            { q: 'B16 sigortalı bir hatta TN sistemde azami çevrim empedansı nedir?', a: `Zs ≤ 230 / (5 × 16) = ${fmt(230 / 80, 2)} Ω; sahada ≈ ${fmt((0.8 * 230) / 80, 2)} Ω altı hedeflenir.` },
            { q: '20 mm spiral boruya yaklaşık kaç adet 2,5 mm² tek damarlı iletken sığar?', a: `Yaklaşık ${fit(14.1, 3.6)} adet (%40 doluluk); pratikte bir iki eksik planlanır.` },
            { q: 'IP44 ne anlama gelir?', a: '1 mm’den büyük katı cisimlere karşı koruma (4) ve her yönden sıçrayan suya karşı koruma (4).' },
            { q: '30 mA RCD’li bir TT tesiste 50 V sınırıyla azami topraklama direnci nedir?', a: `R_A ≤ 50 / 0,03 ≈ ${fmt(50 / 0.03, 0)} Ω; pratikte bunun çok altında ve kararlı bir değer hedeflenir.` },
          ],
        },
      ],
    },
  ],
  quiz: [
    { q: 'Priz hattında gerilim düşümü hesabını hangi sınırla yaparsın?', o: ['%5, standart öyle der', '%1,5, yönetmelik öyle der', '%3, bütün hatlar için geçerlidir', '%10, cihazlar buna dayanır'], a: 1, why: 'Elektrik İç Tesisleri Yönetmeliği aydınlatma ve prizde %1,5, motorda %3 ister. %5, TS HD 60364’ün önerisidir; projede yönetmelik bağlar.' },
    { q: 'Aydınlatma linyesi (pano → buat) için en küçük bakır kesit?', o: ['1 mm²', '1,5 mm²', '4 mm²', '2,5 mm²'], a: 3, why: '1,5 mm² yalnız buattan sonraki sorti içindir. Sorti 1,5 olduğu için sigorta yine 10 A kalır.' },
    { q: 'Boru içinde (B2), tek faz, 2,5 mm² kablo; aynı boruda 3 devre var (k = 0,70). Taşıma kapasitesi?', o: [`${fmt(IZ.B2[2][1] * 0.7, 1)} A`, `${IZ.B2[2][1]} A`, `${fmt(IZ.C[2][1] * 0.7, 1)} A`, `${fmt(IZ.B2[2][1] / 0.7, 1)} A`], a: 0, why: `${IZ.B2[2][1]} × 0,70 = ${fmt(IZ.B2[2][1] * 0.7, 1)} A: 16 A sigortayı ucu ucuna karşılar. ${fmt(IZ.C[2][1] * 0.7, 1)} A yüzey döşemesinin (C) değeridir.` },
    { q: `2,5 mm² hatta 16 A, tek faz. %1,5 sınırında en çok kaç metre?`, o: [`${dn(lmax1(2.5, 16, 3))} m`, `${dn(lmax1(2.5, 16, 5))} m`, `${dn(lmax1(2.5, 16))} m`, `${dn(lmax1(2.5, 16) / 2)} m`], a: 2, why: `L = 0,015 · 230 · 56 · 2,5 / (2 · 16) = ${fmt(lmax1(2.5, 16), 1)} m. ${dn(lmax1(2.5, 16, 3))} m %3’ün, ${dn(lmax1(2.5, 16, 5))} m %5’in karşılığıdır.` },
    { q: 'Kolonda %0,6 düşüm hesaplandı. Priz linyesine ne kadar kalır?', o: ['%1,5', '%2,4', '%0,9', '%4,4'], a: 2, why: 'Sınır yapı bağlantı kutusundan tüketiciye kadar toplamdır: 1,5 − 0,6 = 0,9. Kolonu saymadan linyeyi %1,5’e göre çekersen toplam aşılır.' },
    { q: '400 V, 7,5 kW motorun akımı yaklaşık kaç amperdir?', o: [`${fmt(7500 / U1, 1)} A`, '15,5 A', `${fmt(7500 / (SQ3 * U3), 1)} A`, '7,5 A'], a: 1, why: `Kural: amper ≈ 2 × kW. ${fmt(7500 / (SQ3 * U3), 1)} A cos φ ve verimi, ${fmt(7500 / U1, 1)} A ise üç fazı hesaba katmaz.` },
    { q: 'cos φ = 0,95 iken endüktif reaktif oran yaklaşık kaçtır?', o: ['%5', '%95', '%20', `%${fmt(tanOf(0.95) * 100, 0)}`], a: 3, why: `Oran tan φ’dir: √(1 − 0,95²) / 0,95 = ${fmt(tanOf(0.95), 2)}. 50 kVA ve üstü abone bununla %20 sınırını aşar; 0,98’in üstüne çıkmalı.` },
    { q: 'B16 yerine C16 taktın. Sahada izin verilen Zs nasıl değişir?', o: [`Yarıya iner: ${fmt((0.8 * U1) / 160, 2)} Ω`, `Değişmez: ${fmt((0.8 * U1) / 80, 2)} Ω`, `İki katına çıkar: ${fmt((0.8 * U1) / 40, 2)} Ω`, 'C sigortada Zs aranmaz'], a: 0, why: `C eğrisi anlık açmak için 10 × In ister, B 5 × In. Sınır 0,8 · 230 / 160 = ${fmt((0.8 * U1) / 160, 2)} Ω olur; B16’da uygun olan hat C16’da kalabilir.` },
    { q: 'TT sistemde 32 A’e kadar priz devresi arızada en geç ne kadar sürede açmalı?', o: ['5 s', '1 s', '0,4 s', '0,2 s'], a: 3, why: '0,4 s TN sistemin süresidir. TT’de temas gerilimi daha yüksek kalır, süre 0,2 s’dir ve bunu RCD sağlar. 5 s ve 1 s dağıtım devreleri içindir.' },
    { q: 'IΔn = 300 mA RCD ile TT’de topraklama direnci en çok (50 V)?', o: [`${fmt(50 / 0.03, 0)} Ω`, `${fmt(50 / 0.3, 0)} Ω`, `${fmt(230 / 0.3, 0)} Ω`, '15 Ω'], a: 1, why: `50 / 0,3 = ${fmt(50 / 0.3, 0)} Ω. ${fmt(50 / 0.03, 0)} Ω 30 mA’in sınırıdır; 230 V ile bölmek dokunma gerilimi sınırını unutmaktır. Hedef yine bunun çok altıdır.` },
    { q: 'Kurulu gücü 12 kW olan dairenin talep gücü?', o: ['12 kW', '7,2 kW', `${fmt(EZ_DAIRE(12), 1)} kW`, '4,8 kW'], a: 2, why: `İlk 8 kW’ın %60’ı 4,8, kalan 4 kW’ın %40’ı 1,6: toplam ${fmt(EZ_DAIRE(12), 1)} kW. 7,2 hepsine %60 uygulayanın bulduğu sayıdır.` },
    { q: 'Oda hesabı N = 13,9 armatür verdi. Kaç tane takarsın?', o: ['12 (3 × 4), yakın sayılır', '13, aşağı yuvarla', '14’e bölünen ilk çift sayı 28', '15 (3 × 5), yukarı ve düzgün'], a: 3, why: '13,9’un altı istenen aydınlığı vermez. 14 yeter ama 3 × 5 ızgara düzgün dağılır. 12 armatürde aydınlık yaklaşık %14 eksik kalır.' },
    { q: '40 m uzunluğunda 2,5 mm² hattın gidiş-dönüş direnci (soğuk) yaklaşık?', o: [`${fmt(loopR(40, 2.5), 2)} Ω`, `${fmt(loopR(40, 2.5) / 2, 2)} Ω`, `${fmt(loopR(40, 2.5) * 10, 1)} Ω`, `${fmt(loopR(40, 1.5), 2)} Ω`], a: 0, why: `2 · 40 · 0,0178 / 2,5 = ${fmt(loopR(40, 2.5), 2)} Ω. ${fmt(loopR(40, 2.5) / 2, 2)} tek iletkenin, ${fmt(loopR(40, 1.5), 2)} 1,5 mm²’nin direncidir.` },
    { q: '12 000 BTU/h klimanın hattını hesaplayacaksın. Hangi değeri kullanırsın?', o: ['12 000 BTU/h = 12 kW', 'Etiketteki çekilen akım', 'Soğutma gücü olan 3,5 kW', 'BTU değerinin onda biri'], a: 1, why: 'BTU taşınan ısıdır; 12 000 BTU/h ≈ 3,5 kW soğutma. Kompresörün çektiği elektrik bunun yaklaşık üçte biridir. Kesin değer etiketteki akımdır.' },
    { q: 'IP44 ile IP65 arasındaki fark nedir?', o: ['65 toz geçirmez ve su jetine dayanır', '65 yalnız daha sağlamdır, darbeye dayanır', '44 suya daldırılabilir, 65 daldırılamaz', 'Fark yok, üretici tercihidir'], a: 0, why: 'İlk rakam 6: toz geçirmez; ikinci 5: su jeti. IP44 1 mm cisim ve sıçrayan suya karşıdır. Darbe dayanımı IK koduyla verilir.' },
    { q: 'Hesap, 2 kW ısıtıcının 87 A çektiğini söylüyor. Ne yaparsın?', o: ['100 A sigorta seçerim', 'Üç faz çekerim', 'Hesabı durdurur, birim hatası ararım', 'Kesiti 25 mm² yaparım'], a: 2, why: 'Cep kuralı: 2 kW ≈ 2 × 4,3 = 8,7 A. On katlık fark virgül ya da birim hatasıdır. Kural kararı vermez ama yanlışı saniyede yakalar.' },
  ],
};
