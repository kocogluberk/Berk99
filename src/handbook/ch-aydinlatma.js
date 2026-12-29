// Elektrikçinin El Kitabı — Aydınlatma tesisatı
import { svg, wire, dot, text, small, lamp, swContact, arrow, box, term } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const rad = (deg) => (deg * Math.PI) / 180;
const up = (v) => Math.ceil(v - 1e-9);
// test sorusu: doğru şık istenen sıraya yerleştirilir
const soru = (a, q, dogru, yanlis, why) => ({ q, o: [...yanlis.slice(0, a), dogru, ...yanlis.slice(a)], a, why });

// ---------------------------------------------------------------- hesaplanan değerler
// Lümen yöntemi: N = E·A / (Φ·UF·MF)
const lumN = (E, A, phi, uf, mf) => (E * A) / (phi * uf * mf);
// Örnek 1: ofis 6 × 5 m, 500 lx, panel 3600 lm / 36 W
const O = { L: 6, W: 5, E: 500, phi: 3600, uf: 0.6, mf: 0.8, w: 36, hm: 2.0 };
O.A = O.L * O.W;
O.k = (O.L * O.W) / (O.hm * (O.L + O.W));
O.N = lumN(O.E, O.A, O.phi, O.uf, O.mf);
O.n = up(O.N);
O.Ereal = (O.n * O.phi * O.uf * O.mf) / O.A;
O.wm2 = (O.n * O.w) / O.A;
// Örnek 2: oturma odası 5 × 4 m, 200 lx, downlight 900 lm
const S = { L: 5, W: 4, E: 200, phi: 900, uf: 0.5, mf: 0.8 };
S.A = S.L * S.W;
S.N = lumN(S.E, S.A, S.phi, S.uf, S.mf);
S.n = up(S.N);
S.Ereal = (S.n * S.phi * S.uf * S.mf) / S.A;
// Örnek: koridor 12 × 1,5 m, 100 lx, 1000 lm
const KR = { L: 12, W: 1.5, E: 100, phi: 1000, uf: 0.45, mf: 0.8 };
KR.A = KR.L * KR.W;
KR.N = lumN(KR.E, KR.A, KR.phi, KR.uf, KR.mf);
KR.n = up(KR.N);
KR.a = KR.L / KR.n;

// Işın açısı: zemindeki ışık dairesi çapı ve merkez aydınlığı
const H = 2.5;
const coneD = (ang, h = H) => 2 * h * Math.tan(rad(ang / 2));
const ANGLES = [24, 36, 60, 90, 120];
const SP = { phi: 500, ang: 36, h: H };
SP.omega = 2 * Math.PI * (1 - Math.cos(rad(SP.ang / 2)));
// Işın açısı yarı şiddet açısıdır: ışığın kabaca yarısı bu koninin içindedir, merkez şiddeti ≈ 0,7·Φ/Ω
SP.kI = 0.7;
SP.I = (SP.kI * SP.phi) / SP.omega;
SP.E = SP.I / (SP.h * SP.h);
SP.d = coneD(SP.ang, SP.h);
SP.E2 = (0.5 * SP.phi) / ((Math.PI * SP.d * SP.d) / 4);

// Şerit LED: 24 V, 14,4 W/m, 10 m
const LS = { U: 24, pm: 14.4, len: 10, Lc: 8, S1: 1.5, S2: 2.5 };
LS.P = LS.pm * LS.len;
LS.I = LS.P / LS.U;
LS.psu = LS.P * 1.2;
LS.psuStd = [60, 100, 150, 200, 240, 320, 480].find((x) => x >= LS.psu);
LS.du1 = (2 * LS.Lc * LS.I) / (56 * LS.S1);
LS.du2 = (2 * LS.Lc * LS.I) / (56 * LS.S2);
LS.I12 = LS.P / 12;
LS.du12 = (2 * LS.Lc * LS.I12) / (56 * LS.S1);
// Şerit üzerindeki düşüm modeli: ray başına r Ω/m, i A/m düzgün yük
const R_STRIP = 0.05;
const I_M = LS.pm / LS.U;
const vOne = (x) => LS.U - 2 * R_STRIP * I_M * (LS.len * x - (x * x) / 2);
const vBoth = (x) => {
  const d = Math.min(x, LS.len - x);
  return LS.U - 2 * R_STRIP * I_M * ((LS.len / 2) * d - (d * d) / 2);
};
const V_END_ONE = vOne(LS.len);
const V_MID_BOTH = vBoth(LS.len / 2);

// Aydınlatma linyesi: 8 ofis paneli, en uzak sorti 32 m
const AL = { n: 8, w: 36, cos: 0.95, L: 32, S: 2.5, Ls: 4, Ss: 1.5, U: 230 };
AL.P = AL.n * AL.w;
AL.I = AL.P / (AL.U * AL.cos);
const dU1 = (P, L, S, U = 230) => ((2 * P * L) / (56 * S * U * U)) * 100;
AL.d1 = dU1(AL.P, AL.L, AL.S);
AL.d2 = dU1(AL.w, AL.Ls, AL.Ss);
AL.d = AL.d1 + AL.d2;
AL.kat = 26; // örnek katalog: B16 başına en çok sürücü
AL.b10 = Math.floor(AL.kat * (10 / 16) * 0.8);

// Hayalet yanma: paralel iki damar arası kapasite
const GH = { cpm: 100e-12, len: 30, U: 230 };
GH.C = GH.cpm * GH.len;
GH.I = 2 * Math.PI * 50 * GH.C * GH.U * 1000; // mA

// Test sorusu: sınıf
const qN = up((500 * 24) / (4000 * 0.6 * 0.8));

// ---------------------------------------------------------------- şekiller
// Şekil 1: ışık konisi (iki ışın açısı)
const FIG_CONE = (() => {
  const s = 56; // 1 m = 56 birim
  const top = 30;
  const floor = top + H * s;
  const r36 = (coneD(36) / 2) * s;
  const r60 = (coneD(60) / 2) * s;
  const cx1 = 130, cx2 = 360;
  const cone = (cx, r, ang) =>
    `<path class="hb-zone" d="M${cx} ${top + 6} L${cx - r} ${floor} L${cx + r} ${floor} Z"/>` +
    `<path class="sk-s hb-dash" d="M${cx} ${top + 6} L${cx - r} ${floor} M${cx} ${top + 6} L${cx + r} ${floor}"/>` +
    `<rect class="sk-s" x="${cx - 12}" y="${top - 2}" width="24" height="8" rx="2"/>` +
    text(cx, top - 8, `${ang}°`) +
    `<path class="sk-s" d="M${cx - r} ${floor + 12} H${cx + r} M${cx - r} ${floor + 7} V${floor + 17} M${cx + r} ${floor + 7} V${floor + 17}"/>` +
    small(cx, floor + 28, `çap ≈ ${fmt(coneD(ang), 2)} m`);
  return svg(
    `<path class="sk-s" d="M10 ${top - 2} H490"/>` + small(480, top - 8, 'tavan', 'end') +
      `<path class="sk-s" d="M10 ${floor} H490"/>` + small(480, floor - 6, 'zemin', 'end') +
      cone(cx1, r36, 36) + cone(cx2, r60, 60) +
      arrow(245, top + 4, 245, floor - 2) + small(252, (top + floor) / 2 + 4, `h = ${fmt(H)} m`, 'start'),
    500, floor + 40,
  );
})();

// Şekil 2: lümen yöntemi oda planı (6 × 5 m, 3 × 3 armatür)
const FIG_ROOM = (() => {
  const s = 56, x0 = 60, y0 = 30;
  const W = O.L * s, Hh = O.W * s;
  const ax = O.L / 3, ay = O.W / 3;
  let g = `<rect class="sk-s" x="${x0}" y="${y0}" width="${W}" height="${Hh}"/>`;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const cx = x0 + (ax / 2 + i * ax) * s, cy = y0 + (ay / 2 + j * ay) * s;
      g += `<rect class="hb-fill" x="${cx - 17}" y="${cy - 17}" width="34" height="34"/><rect class="sk-s" x="${cx - 17}" y="${cy - 17}" width="34" height="34" rx="2"/>`;
    }
  // ölçüler
  const cy0 = y0 + (ay / 2) * s;
  const cx0 = x0 + (ax / 2) * s;
  g += arrow(x0 + 2, y0 + Hh + 16, x0 + W - 2, y0 + Hh + 16) + small(x0 + W / 2, y0 + Hh + 30, `${O.L} m`);
  g += arrow(x0 - 16, y0 + 2, x0 - 16, y0 + Hh - 2) + small(x0 - 22, y0 + Hh / 2 + 3, `${O.W} m`, 'end');
  g += `<path class="sk-s hb-dash" d="M${x0} ${cy0 + 26} H${cx0} M${cx0} ${cy0 + 20} V${cy0 + 32}"/>` + small((x0 + cx0) / 2, cy0 + 40, `${fmt(ax / 2)} m`);
  g += `<path class="sk-s hb-dash" d="M${cx0} ${cy0 - 26} H${cx0 + ax * s}"/>` + small(cx0 + (ax * s) / 2, cy0 - 30, `a = ${fmt(ax)} m`);
  g += small(x0 + W + 10, y0 + 14, `${O.n} × panel`, 'start') + small(x0 + W + 10, y0 + 28, `${O.phi} lm`, 'start') + small(x0 + W + 10, y0 + 42, `${O.E} lx hedef`, 'start');
  return svg(g, 480, y0 + Hh + 40);
})();

// Şekil 3: şerit LED besleme (tek uçtan ve iki uçtan)
const FIG_STRIP = (() => {
  const psu = (x, y) => `<rect class="sk-s" x="${x}" y="${y}" width="66" height="40" rx="4"/>` + small(x + 33, y + 17, 'güç kaynağı') + small(x + 33, y + 30, `${LS.U} V DC`);
  const strip = (x1, x2, y) => `<rect class="hb-zone" x="${x1}" y="${y - 7}" width="${x2 - x1}" height="14" rx="3"/><rect class="sk-s" x="${x1}" y="${y - 7}" width="${x2 - x1}" height="14" rx="3"/>` +
    Array.from({ length: Math.floor((x2 - x1 - 10) / 18) }, (_, i) => `<rect class="sk-s" x="${x1 + 8 + i * 18}" y="${y - 3}" width="7" height="6"/>`).join('');
  let g = '';
  // A: tek uçtan
  g += small(20, 22, 'A) Tek uçtan besleme: uç kısımda gerilim düşer, renk/parlaklık değişir', 'start');
  g += psu(20, 40) + wire('L1', [[4, 50], [20, 50]]) + wire('N', [[4, 64], [20, 64]]);
  g += wire('dc+', [[86, 52], [120, 52], [120, 66], [130, 66]]) + wire('dc-', [[86, 70], [116, 70], [116, 74], [130, 74]]);
  g += strip(130, 490, 70) + small(140, 96, '0 m', 'start') + small(480, 96, `${LS.len} m — en düşük gerilim`, 'end');
  // B: iki uçtan
  g += small(20, 130, 'B) İki uçtan (ya da ortadan) besleme: en büyük düşüm ortada ve 4 kat küçük', 'start');
  const y = 190;
  g += psu(20, 150) + wire('L1', [[4, 160], [20, 160]]) + wire('N', [[4, 174], [20, 174]]);
  g += wire('dc+', [[86, 162], [120, 162], [120, y - 4], [130, y - 4]]) + wire('dc-', [[86, 180], [112, 180], [112, y + 4], [130, y + 4]]);
  g += strip(130, 490, y);
  g += wire('dc+', [[120, 162], [120, 214], [500, 214], [500, y - 4], [490, y - 4]]) + dot(120, 162);
  g += wire('dc-', [[112, 180], [112, 222], [506, 222], [506, y + 4], [490, y + 4]]) + dot(112, 180);
  g += small(310, 238, 'diğer uca ayrı besleme kablosu (ör. 2 × 2,5 mm²)');
  return svg(g, 512, 248);
})();

// Şekil 4: şerit üzerindeki gerilim
const FIG_STRIP_V = plot({
  series: [
    { fn: vOne, label: 'tek uçtan' },
    { fn: vBoth, label: 'iki uçtan' },
  ],
  x0: 0, x1: LS.len, y0: 20, y1: 25.5, ticksX: [0, 2, 4, 6, 8, 10], ticksY: [20, 21, 22, 23, 24, 25],
  marks: [{ x: LS.len, y: V_END_ONE }, { x: LS.len / 2, y: V_MID_BOTH, label: `${fmt(V_MID_BOTH, 2)} V` }],
  hlines: [{ y: V_END_ONE }],
  xlabel: 'şerit boyunca uzaklık (m)', ylabel: 'gerilim (V)', w: 440, h: 200,
});

// Şekil 5: hayalet yanma — anahtar ve kablo kapasitesi
const FIG_GHOST = (() => {
  let g = '';
  g += wire('L1', [[20, 40], [80, 40]]) + small(16, 43, 'L', 'end');
  g += `<g transform="translate(80 40) rotate(-90) translate(-80 -40)">${swContact(80, 40, '', false)}</g>`;
  g += small(100, 26, 'kontak açık (ışık kapalı)');
  g += wire('L1', [[120, 40], [130, 40]]) + wire('any', [[130, 40], [440, 40], [440, 99]]) + small(290, 32, 'anahtarlı faz (lambaya giden)');
  g += wire('L1', [[60, 40], [60, 84], [400, 84]]) + dot(60, 40);
  g += small(230, 100, 'aynı boruda yan yana giden sürekli faz');
  for (let x = 170; x <= 370; x += 50) g += `<path class="sk-s hb-dash" d="M${x} 44 V58 M${x} 66 V80"/><path class="sk-s" d="M${x - 7} 59 H${x + 7} M${x - 7} 65 H${x + 7}"/>`;
  g += small(230, 124, 'dağınık kapasite C ≈ 50–150 pF/m');
  g += small(230, 138, `${GH.len} m’de ≈ ${fmt(GH.C * 1e9, 1)} nF → ≈ ${fmt(GH.I, 2)} mA kaçak`);
  g += small(230, 156, 'kontak açıkken bile bu küçük akım LED sürücüsünü besler');
  g += lamp(440, 110) + small(456, 114, 'LED', 'start');
  g += wire('N', [[20, 176], [440, 176], [440, 121]]) + small(16, 179, 'N', 'end');
  return svg(g, 490, 190);
})();

// Şekil 6: acil armatürün bağlantısı (sürekli faz + anahtarlı faz)
const FIG_ACIL = (() => {
  let g = small(60, 34, 'aydınlatma sigortasından', 'start');
  // giriş damarları
  g += wire('N', [[30, 52], [470, 52], [470, 92]]) + small(26, 55, 'N', 'end');
  g += wire('PE', [[30, 68], [446, 68], [446, 92]]) + small(26, 71, 'PE', 'end');
  g += wire('L1', [[30, 160], [372, 160], [372, 132]]) + small(26, 163, 'L', 'end');
  // normal lamba
  g += wire('N', [[230, 52], [230, 95]]) + dot(230, 52) + lamp(230, 106) + small(246, 110, 'normal lamba', 'start');
  // anahtar
  g += wire('L1', [[110, 160], [110, 178]]) + dot(110, 160) + swContact(110, 178) + small(96, 202, 'anahtar', 'end');
  g += wire('any', [[110, 218], [110, 236], [420, 236], [420, 132]]);
  g += wire('any', [[230, 117], [230, 152]]) + `<path class="w-any" d="M230 152 a8 8 0 0 1 0 16"/>` + wire('any', [[230, 168], [230, 236]]) + dot(230, 236);
  // armatür
  g += box(350, 92, 150, 40) + small(372, 126, 'L') + small(420, 126, 'L’') + small(446, 104, 'PE') + small(470, 104, 'N') + small(390, 112, 'acil armatür', 'middle');
  g += small(246, 178, 'sürekli faz: şarj ve', 'start') + small(246, 190, 'kesinti algılama', 'start');
  g += small(240, 228, 'anahtarlı faz: ışık aç-kapa', 'start');
  return svg(g, 520, 250);
})();

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'buyuklukler',
      title: 'Işığın temel büyüklükleri',
      blocks: [
        { p: 'Aydınlatma işinde müşteri “odası karanlık”, “gözü yoruluyor”, “ışık sarı” der; sen bunu sayılara çevirirsin. Bunun için beş büyüklüğü bilmen yeter: lambadan çıkan ışık miktarı (**lümen**), yüzeye düşen ışık (**lüks**), belirli bir yöne giden ışık şiddeti (**kandela**), ışığın rengi (**renk sıcaklığı, K**) ve renkleri doğru gösterme yeteneği (**CRI / Ra**). Bunlara enerji verimi (lm/W) ve kamaşma (UGR) eklenir.' },
        {
          table: {
            head: ['Büyüklük', 'Birim', 'Ne anlatır?', 'Saha örneği'],
            rows: [
              ['Işık akısı (Φ)', 'lümen (lm)', 'Kaynaktan her yöne çıkan toplam ışık', '9 W LED ampul ≈ 800 lm; 60 × 60 panel ≈ 3000–4000 lm'],
              ['Aydınlık düzeyi (E)', 'lüks (lx) = lm/m²', 'Bir yüzeye metrekare başına düşen ışık', 'Ofis masası 500 lx; koridor 100 lx'],
              ['Işık şiddeti (I)', 'kandela (cd)', 'Belirli bir yöndeki ışık; spotlarda önemli', `${SP.ang}° açılı ${SP.phi} lm spotun merkezinde ~${fmt(Math.round(SP.I / 100) * 100, 0)} cd`],
              ['Parıltı (L)', 'cd/m²', 'Göze görünen parlaklık; kamaşmayı belirler', 'Çıplak LED çip çok yüksek, opal difüzör düşük'],
              ['Renk sıcaklığı (CCT)', 'kelvin (K)', 'Beyaz ışığın tonu', '2700 K sıcak, 4000 K nötr, 6500 K soğuk'],
              ['Renk sunum endeksi', 'CRI / Ra (0–100)', 'Renkleri gün ışığına göre ne kadar doğru gösterdiği', 'Konut-ofis ≥ 80; mağaza, mutfak, atölye ≥ 90'],
              ['Işık verimi', 'lm/W', 'Watt başına üretilen ışık', 'Akkor ~12, halojen ~20, LED 90–160+ lm/W'],
              ['Kamaşma (UGR)', 'sayı (10–30)', 'Rahatsız edici kamaşma göstergesi; küçük değer iyi', 'Ofiste UGR ≤ 19 yaygın sınır'],
            ],
          },
        },
        { formula: 'E = Φ / A     E = I / h²     η<sub>ışık</sub> = Φ / P', where: 'E: aydınlık (lx), Φ: akı (lm), A: alan (m²), I: ışık şiddeti (cd), h: kaynağa uzaklık (m; ışık dik düşerken), P: elektrik gücü (W).' },
        { p: 'Lümen ile lüks karıştırılmaz: lümen lambanın “ne kadar ışık ürettiği”, lüks ise “o ışığın bir yere ne kadar düştüğü”dür. Aynı 800 lümenlik ampul küçük bir banyoda yeterli aydınlık verir, büyük bir salonda yetmez. Ayrıca ışığın bir kısmı tavan ve duvarlara, armatürün içine kaybolur; bu kayıpları lümen yönteminde **kullanım faktörü** ile hesaba katarsın.' },
        { h: 'Renk sıcaklığı ve renk sunumu' },
        { list: [
          '**2700–3000 K (sıcak beyaz):** Oturma odası, yatak odası, restoran, otel. Akşam saatlerinde rahatlatıcı.',
          '**3500–4000 K (nötr beyaz):** Mutfak, banyo, ofis, sınıf, mağaza. En çok kullanılan “her işe uyar” ton.',
          '**5000–6500 K (soğuk beyaz):** Atölye, depo, otopark, muayene alanları. Konutta soğuk ve klinik hissi verebilir.',
          '**CRI (Ra):** 80 altı renkleri soluk ve grimsi gösterir. Kumaş, et, meyve, boya, makyaj gibi rengin önemli olduğu yerde Ra ≥ 90 iste.',
          '**Aynı mekânda aynı ton:** Bir odada 3000 K ve 6500 K armatürleri karıştırmak göze “yamalı” görünür. Yedek alırken etiketteki K değerini ve mümkünse aynı ürün serisini kullan.',
        ] },
        { box: 'note', title: 'Watt artık parlaklık ölçüsü değil', text: 'Akkor ampul döneminde “60 W’lık ampul” parlaklık anlamına gelirdi. LED’de aynı ışığı 7–9 W verir; bu yüzden ürün seçerken **lümen** değerine bak. Kaba eşdeğer: 40 W akkor ≈ 470 lm, 60 W ≈ 800 lm, 100 W ≈ 1500 lm.' },
        { box: 'tip', text: 'Lüksmetre (ışık ölçer) ucuz ve çok işe yarar bir alettir. Teslimde çalışma düzleminde (masa yüksekliği ~0,75–0,85 m) birkaç noktada ölçüp ortalamayı ve en düşük değeri not et; müşteriye “bu oda ortalama 520 lüks” diye sayıyla teslim edersin.' },
      ],
    },
    {
      id: 'duzeyler',
      title: 'Mekânlara göre aydınlık düzeyleri',
      blocks: [
        { p: 'İş yerlerinde iç aydınlatma için TS EN 12464-1 standardı mekân ve göreve göre **ortalama aydınlık düzeyi** (Em), kamaşma sınırı (UGR) ve renk sunumu (Ra) önerir. Konutlar bu standardın kapsamında değildir ama aynı mantık iyi bir başlangıçtır. Aşağıdaki tablo standarttaki ve yaygın uygulamadaki **yaklaşık** değerleri özetler; proje yapıyorsan standardın güncel sürümündeki ilgili satırı kontrol et.' },
        {
          table: {
            head: ['Mekân / görev', 'Önerilen ortalama (lx)', 'Not'],
            rows: [
              ['Koridor, geçiş alanı', '100', 'Gece için daha düşük seviye/sensör'],
              ['Merdiven', '100–150', 'Basamak kenarları gölgesiz görünmeli'],
              ['Oturma odası (genel)', '150–300', 'Okuma köşesinde ek lamba ile 300–500'],
              ['Yatak odası (genel)', '100–200', 'Başucu okuma lambası ayrı'],
              ['Mutfak (genel)', '200–300', ''],
              ['Mutfak tezgâhı', '500', 'Üst dolap altı şerit LED ya da lineer armatür'],
              ['Banyo (genel) / ayna', '200 / 300–500', 'Ayna ışığı yüzü yandan ve önden aydınlatmalı'],
              ['Ofis: yazı, okuma, bilgisayar', '500', 'UGR ≤ 19, Ra ≥ 80'],
              ['Toplantı odası', '500', 'Dim edilebilir olması iyi olur'],
              ['Sınıf', '300–500', 'Yazı tahtası için ayrı aydınlatma'],
              ['Mağaza satış alanı', '300–500', 'Vitrin ve ürün vurgusunda spot'],
              ['Depo, arşiv', '100–200', 'Raf arası dikey aydınlık önemli'],
              ['Atölye: kaba / orta / ince iş', '300 / 500 / 750–1000', 'İnce işte yerel tezgâh lambası'],
              ['Kapalı otopark (sürüş yolu)', '75', 'Giriş-çıkışta gündüz daha yüksek'],
            ],
          },
        },
        { p: 'Bu değerler **bakım sonrası** (armatür kirlenip LED’ler yaşlandıktan sonra) korunması istenen ortalamalardır. Yeni kurulan bir sistem ilk gün bundan yüksek ölçülür; aradaki farkı bakım faktörü karşılar. Ayrıca yalnız ortalama değil, **düzgünlük** de önemlidir: en düşük/ortalama oranı görev alanında genelde 0,6 ve üstü istenir. Az sayıda çok güçlü armatür yerine daha çok sayıda orta güçlü armatür düzgünlüğü artırır.' },
        { box: 'life', text: 'Yaşlı kullanıcılar aynı işi görmek için gençlere göre çok daha fazla ışığa ihtiyaç duyar (60 yaşında bir göz, 20 yaşındakinin yaklaşık iki-üç katı ışık ister). Yaşlı bir müşterinin mutfağını, merdivenini ve banyosunu tablodaki üst değerlere yakın tasarla; merdivenlerde mutlaka iki uçtan (vavien) kumanda koy.' },
        { box: 'mistake', title: 'Yalnız tavanın ortasına bir armatür', text: 'Odanın ortasındaki tek bir avize, masa ve tezgâh gibi çalışma yerlerine insanın kendi gölgesini düşürür. Tezgâh, ayna, çalışma masası gibi görev alanlarını **ayrı** ve görev alanının önünden/üstünden aydınlat; genel aydınlatma ile görev aydınlatmasını ayrı anahtarlara bağla.' },
      ],
    },
    {
      id: 'lumen-yontemi',
      title: 'Lümen yöntemiyle armatür sayısı',
      blocks: [
        { p: 'Lümen (akı) yöntemi, dikdörtgen ve düzenli bir mekânda belirli bir ortalama aydınlık için kaç armatür gerektiğini hızlıca bulur. Profesyonel projelerde aydınlatma hesap programı kullanılır; ama sahada keşif yaparken, teklif verirken ya da programın sonucunu kontrol ederken lümen yöntemi yeterince doğrudur.' },
        { formula: 'N = E · A / (Φ · UF · MF)', where: 'N: armatür sayısı, E: istenen ortalama aydınlık (lx), A: alan (m²), Φ: bir armatürün ışık akısı (lm; armatür lümeni, LED çip lümeni değil), UF: kullanım faktörü (0,3–0,8), MF: bakım faktörü (temiz ortamda LED için ~0,8).' },
        { list: [
          '**Kullanım faktörü (UF):** Armatürden çıkan ışığın çalışma düzlemine ulaşan oranı. Odanın biçimine (oda indeksi k), tavan-duvar-zemin yansıtmasına ve armatürün ışık dağılımına bağlıdır; üretici tablolarından okunur. Açık renkli, orta büyüklükte bir odada aşağı yönlü armatür için 0,5–0,65 iyi bir tahmindir; dar ve yüksek mekânlarda, koyu yüzeylerde 0,3–0,45’e iner.',
          '**Oda indeksi:** k = L·W / (h m · (L + W)); h m armatür ile çalışma düzlemi arasındaki yükseklik. k büyüdükçe (geniş, alçak oda) UF artar.',
          '**Bakım faktörü (MF):** LED’in zamanla ışık kaybı, armatürün ve odanın kirlenmesi. Temiz ofis 0,8; tozlu atölye 0,6–0,7.',
          '**Armatür lümeni:** Ürün kataloğunda “armatür ışık akısı” olarak yazan değeri kullan. LED çip lümeni (difüzör ve optik kayıpları hariç) daha yüksektir ve yanıltır.',
        ] },
        {
          example: {
            title: 'Ofis: kaç panel gerekir?',
            q: `${O.L} × ${O.W} m ofiste masa üstünde ${O.E} lx isteniyor. ${O.phi} lm, ${O.w} W’lık 60 × 60 LED panel kullanılacak. Tavan yüksekliği 2,8 m, masa 0,8 m. UF = ${fmt(O.uf, 2)}, MF = ${fmt(O.mf, 1)}.`,
            given: [`A = ${O.A} m²`, `E = ${O.E} lx`, `Φ = ${O.phi} lm`, `h m = ${fmt(O.hm)} m`],
            steps: [
              `Oda indeksi: k = ${O.L} × ${O.W} / (${fmt(O.hm)} × (${O.L} + ${O.W})) = ${fmt(O.k, 2)} (orta büyüklükte oda; UF ≈ 0,6 makul).`,
              `N = ${O.E} × ${O.A} / (${O.phi} × ${fmt(O.uf, 2)} × ${fmt(O.mf, 1)}) = ${O.E * O.A} / ${fmt(O.phi * O.uf * O.mf, 0)} = **${fmt(O.N, 2)}**.`,
              `Yukarı yuvarla ve düzgün yerleşim seç: **${O.n} panel** (3 × 3 düzen).`,
              `Gerçekleşen ortalama: E = ${O.n} × ${O.phi} × ${fmt(O.uf, 2)} × ${fmt(O.mf, 1)} / ${O.A} = ${fmt(O.Ereal, 0)} lx.`,
              `Güç yoğunluğu: ${O.n} × ${O.w} W / ${O.A} m² = ${fmt(O.wm2, 1)} W/m² (LED ofis için iyi bir değer).`,
            ],
            result: `${O.n} panel, 3 × 3 düzen; bakım sonrası ≈ ${fmt(O.Ereal, 0)} lx.`,
          },
        },
        { fig: FIG_ROOM, caption: `Ofis planı: ${O.n} panel 3 × 3 düzende. Armatürler arası mesafe a, duvara mesafe a/2 alınır; böylece duvar dibi de karanlık kalmaz. Masalar mümkünse armatür sıraları arasına, pencereye dik yerleştirilir.` },
        { h: 'Yerleştirme kuralları' },
        { steps: [
          'Armatür sayısını odanın en-boy oranına uygun bir ızgaraya böl (6 × 5 m → 3 × 3; 10 × 5 m → 4 × 2 ya da 5 × 2).',
          'Uzun kenarda armatür aralığı a = L / n, duvara ilk armatür mesafesi a/2 olur. Kısa kenar için de aynısı.',
          'Aralık, armatürün üreticisinin verdiği en büyük aralık/yükseklik oranını (çoğu geniş açılı armatürde ~1–1,5 × h m) aşmamalı; aşarsa aralarda karanlık bantlar oluşur.',
          'Asma tavan ızgarasına (60 × 60 modül) ve klima, sprinkler, duman dedektörü yerlerine göre küçük kaydırmalar yap; ışık hesabını bozmayacak kadar.',
          'Pencere tarafındaki sırayı ayrı linye ya da gün ışığı sensörüyle kumanda et; gündüz kapatılarak enerji kazanılır.',
        ] },
        {
          example: {
            title: 'Oturma odası: kaç downlight?',
            q: `${S.L} × ${S.W} m oturma odasında genel aydınlık ${S.E} lx isteniyor. ${S.phi} lm’lik gömme downlight kullanılacak; UF = ${fmt(S.uf, 1)} (açık renk duvarlar, orta yükseklik), MF = ${fmt(S.mf, 1)}.`,
            given: [`A = ${S.A} m²`, `E = ${S.E} lx`, `Φ = ${S.phi} lm`],
            steps: [
              `N = ${S.E} × ${S.A} / (${S.phi} × ${fmt(S.uf, 1)} × ${fmt(S.mf, 1)}) = ${S.E * S.A} / ${S.phi * S.uf * S.mf} = **${fmt(S.N, 2)}**.`,
              `Yukarı yuvarla: ${S.n}; ${S.L} × ${S.W} m oda için 4 × 3 düzen uygun (aralık 1,25 m × 1,33 m).`,
              `Gerçekleşen: ${S.n} × ${S.phi} × ${fmt(S.uf, 1)} × ${fmt(S.mf, 1)} / ${S.A} = ${fmt(S.Ereal, 0)} lx.`,
              'Konutta genel aydınlatmayı iki gruba (ör. dış halka ve orta) bölüp ayrı anahtarlamak ya da dim etmek, akşam için daha rahat bir ortam verir.',
            ],
            result: `${S.n} downlight, 4 × 3 düzen; ≈ ${fmt(S.Ereal, 0)} lx. Okuma köşesine ayrıca ayaklı lamba ya da spot.`,
          },
        },
        {
          example: {
            title: 'Koridor',
            q: `${KR.L} × ${fmt(KR.W)} m bir koridorda ${KR.E} lx için ${KR.phi} lm’lik tavan armatürü kullanılacak. Dar mekân olduğu için UF = ${fmt(KR.uf, 2)}, MF = ${fmt(KR.mf, 1)}.`,
            given: [`A = ${fmt(KR.A)} m²`],
            steps: [
              `N = ${KR.E} × ${fmt(KR.A)} / (${KR.phi} × ${fmt(KR.uf, 2)} × ${fmt(KR.mf, 1)}) = **${fmt(KR.N, 2)}** → ${KR.n} armatür.`,
              `Aralık a = ${KR.L} / ${KR.n} = ${fmt(KR.a, 1)} m, uçlardan ${fmt(KR.a / 2, 1)} m içeride. Hesap tam ${KR.n} verir, pay kalmaz: duvarlar koyuysa ya da armatür ${KR.phi} lm’nin altındaysa bir armatür ekle.`,
            ],
            result: `${KR.n} armatür, ${fmt(KR.a, 1)} m aralıkla; koridor girişlerine hareket sensörü ya da merdiven otomatı eklenebilir.`,
          },
        },
        {
          calc: {
            title: 'Lümen yöntemi hesap aracı',
            inputs: [
              { k: 'e', label: 'İstenen aydınlık', v: 500, unit: 'lx' },
              { k: 'a', label: 'Alan', v: 30, unit: 'm²' },
              { k: 'phi', label: 'Armatür akısı', v: 3600, unit: 'lm' },
              { k: 'uf', label: 'Kullanım faktörü', v: 0.6, unit: '' },
              { k: 'mf', label: 'Bakım faktörü', v: 0.8, unit: '' },
            ],
            out: (v) => {
              const { e, a, phi, uf, mf } = v;
              if (!(e > 0 && a > 0 && phi > 0) || !(uf > 0 && uf <= 1) || !(mf > 0 && mf <= 1)) return 'Aydınlık, alan ve akı > 0; UF ve MF 0 ile 1 arasında olmalı.';
              const n = (e * a) / (phi * uf * mf);
              const N = up(n);
              return `Hesap: ${fmt(n, 2)} → **${N} armatür** · gerçekleşen ortalama ≈ ${fmt((N * phi * uf * mf) / a, 0)} lx`;
            },
          },
        },
        { box: 'mistake', title: 'Kullanım faktörünü 1 almak', text: 'N = E·A/Φ diye doğrudan bölmek, armatürden çıkan ışığın tamamının masaya düştüğünü varsayar; sonuç gerçeğin neredeyse yarısı kadar armatür çıkar ve oda karanlık kalır. UF ve MF’yi asla atlama.' },
      ],
    },
    {
      id: 'armaturler',
      title: 'Armatür türleri, ışın açısı ve seçim',
      blocks: [
        {
          table: {
            head: ['Armatür', 'Tipik kullanım', 'Dikkat edilecekler'],
            rows: [
              ['LED panel (60 × 60, 30 × 120)', 'Ofis, okul, asma tavan', 'UGR değeri (ofiste ≤ 19), sürücünün titreşimsizliği, asma tavanda ağırlığın ızgaraya değil askıya binmesi'],
              ['Downlight (gömme)', 'Konut, koridor, mağaza', 'Kesme çapı, gömme derinliği, sıva altı yalıtımla temas (IC sınıfı), sürücü erişimi'],
              ['Spot (yönlenebilir)', 'Vurgu, vitrin, tablo, tezgâh', 'Işın açısı, kamaşma; dar açı nokta, geniş açı genel aydınlık'],
              ['Lineer (bant) armatür', 'Ofis sıraları, market, atölye', 'Uç uca bağlantı, sürekli ışık hattı, askı mesafesi'],
              ['Şerit LED + profil', 'Dolap altı, gizli ışık, tavan boşluğu', 'Alüminyum profil (ısı), difüzör, güç kaynağı yeri'],
              ['Sarkıt (avize)', 'Yemek masası, salon, ada mutfak', 'Masadan ~60–80 cm yükseklik; ağırlık için kanca/askı'],
              ['Etanj (su geçirmez) armatür', 'Otopark, depo, kazan dairesi, dış saçak', 'IP65 ve üstü, darbe dayanımı (IK), kablo rakoru sıkılığı'],
              ['Projektör', 'Cephe, bahçe, saha', 'Kamaşma, komşuya taşan ışık, IP65+, açı ayarı'],
              ['Yüksek tavan (high-bay)', 'Fabrika, depo (6 m+)', 'Dar/orta optik, askı zinciri, sıcak ortam'],
            ],
          },
        },
        { p: 'Aşağıdaki resimlerde bu armatürlerin gerçek hâline bak. Projede ve malzeme listesinde adı geçen armatürü rafta tanıman, müşteriye de resimle göstermen işini kolaylaştırır.' },
        { gallery: 'aydinlatma' },
        { h: 'Işın açısı ve zemindeki ışık dairesi' },
        { p: 'Spot ve downlight’larda üreticinin verdiği **ışın açısı**, ışık şiddetinin merkezdeki en yüksek değerin yarısına düştüğü iki yön arasındaki açıdır. Dar açı (10–25°) ışığı küçük bir alana toplar: tablo, ürün, masa ortası. Orta açı (36–40°) vurgu ve genel aydınlatma arasıdır. Geniş açı (60–120°) yumuşak, düzgün genel aydınlatma verir. Aynı lümende açı daraldıkça merkez aydınlığı hızla yükselir.' },
        { fig: FIG_CONE, caption: `Aynı yükseklikte (${fmt(H)} m) 36° ve 60° ışın açılı iki armatürün zemindeki ışık dairesi. Çap = 2 · h · tan(açı/2).` },
        {
          table: {
            head: ['Işın açısı', `Zemindeki daire çapı (h = ${fmt(H)} m)`, 'Tipik kullanım'],
            rows: ANGLES.map((a, i) => [`${a}°`, `${fmt(coneD(a), 2)} m`, ['vitrin, tablo, ürün vurgusu', 'vurgu, tezgâh, masa', 'genel aydınlatma (downlight)', 'geniş genel aydınlatma', 'panel, opal difüzörlü armatür'][i]]),
          },
        },
        {
          example: {
            title: 'Spotun altındaki aydınlık',
            q: `${SP.phi} lm, ${SP.ang}° ışın açılı bir spot ${fmt(SP.h)} m yükseklikten aşağı bakıyor. Hemen altındaki zeminde aydınlık yaklaşık kaç lükstür?`,
            given: [`Φ = ${SP.phi} lm`, `açı = ${SP.ang}°`, `h = ${fmt(SP.h)} m`],
            steps: [
              `Işın açısının uzay açısı: Ω = 2π(1 − cos ${SP.ang / 2}°) = ${fmt(SP.omega, 3)} sr.`,
              `Işın açısı, şiddetin **yarıya** düştüğü açıdır; ışığın kabaca yarısı bu koninin dışına yayılır. Merkez şiddeti için kaba kural: I ≈ ${fmt(SP.kI, 1)} · Φ / Ω = ${fmt(SP.kI, 1)} × ${SP.phi} / ${fmt(SP.omega, 3)} ≈ ${fmt(SP.I, 0)} cd. Katalogda kandela yazıyorsa onu kullan.`,
              `Merkez aydınlık E = I / h² = ${fmt(SP.I, 0)} / ${fmt(SP.h * SP.h, 2)} ≈ **${fmt(SP.E, 0)} lx**.`,
              `Kontrol: ${fmt(SP.d, 2)} m çaplı dairenin içine ışığın yarısı, ${fmt(SP.phi / 2, 0)} lm düşer → ortalama ≈ ${fmt(SP.E2, 0)} lx. Merkez bunun üstünde, kenar altında; sayılar tutarlı.`,
            ],
            result: `≈ ${fmt(SP.E, 0)} lx: aynı spot 60° açıyla aynı yükseklikte yaklaşık üçte bir aydınlık verir; açı seçimi lümen kadar önemlidir.`,
          },
        },
        { h: 'Seçim listesi' },
        { list: [
          '**Işık akısı ve verim:** Armatür lümeni ve lm/W; enerji maliyeti için verim, ihtiyaç için lümen.',
          '**Renk:** K değeri ve Ra; aynı odada aynı seri.',
          '**Kamaşma:** Ofis ve sınıfta UGR; konutta derin gömülü ya da petekli (honeycomb) spot.',
          '**Sürücü kalitesi:** Titreşim (flicker), güç faktörü, ömür; ucuz sürücü armatürün en zayıf halkasıdır.',
          '**Koruma:** IP (nem/toz) ve IK (darbe); yer ve kullanım şekline göre (bkz. **IP ve IK sınıfları**).',
          '**Elektriksel sınıf:** Sınıf I armatür (metal gövde) PE’ye bağlanır; sınıf II (çift yalıtımlı, kare içinde kare simgesi) PE istemez ama PE ucu varsa boşta yalıtılarak bırakılır.',
          '**Montaj:** Ağırlık, tavan tipi (beton, alçıpan, asma tavan), sıva altı kutu yeri, sürücüye bakım erişimi.',
        ] },
        { box: 'tip', text: 'Gömme downlight’ı alçıpan tavana takmadan önce tavanın içinden sürücünün sığacağı ve sıcaklığının dağılabileceği boşluk olduğundan emin ol. Isı yalıtım şiltesinin altında kalan sürücü ve LED kısa ömürlü olur; bu durumda yalıtımla temasa uygun (IC) armatür seç ya da şilteyi armatür çevresinden aç.' },
      ],
    },
    {
      id: 'linye',
      title: 'Aydınlatma linyesi: kesit, sigorta ve LED kalkış akımı',
      blocks: [
        { p: 'LED ile aydınlatma linyesinin akımı küçüldü; bir evin bütün lambaları bir ütü kadar güç çekmez. Ama kesit ve sorti sayısı güce göre değil, yönetmeliğe göre seçilir. LED’in getirdiği yeni sınır da vardır: sürücülerin açılıştaki kısa **kalkış akımı**.' },
        {
          table: {
            head: ['Konu', 'Kural', 'Sahada anlamı'],
            rows: [
              ['Linye (panodan son buata)', 'bakır, en az **2,5 mm²**', 'Buattan buata giden ana hat'],
              ['Sorti (buattan lambaya ve anahtara)', 'bakır, en az **1,5 mm²**', 'Anahtar inişi ve armatür çıkışı'],
              ['Bir linyedeki sorti sayısı', 'bir fazlı linyede en çok **9 aydınlatma** sortisi', 'Aynı anahtarla yanan spot zincirinin kaç sorti sayılacağını projedeki sayımdan al; ayrı anahtarlanan her grup yeni sortidir'],
              ['Konutta linye sayısı', 'en az **2 aydınlatma linyesi**', 'Biri atınca ev tamamen karanlıkta kalmaz; ikisini farklı RCD’ye koy'],
              ['Sigorta', '10 A', '1,5 mm² sortiyi de korur; 16 A’e büyütme'],
              ['Gerilim düşümü', 'yapı bağlantı kutusundan lambaya toplam **%1,5**', 'Pano öncesi hattın payı da bunun içinde'],
              ['Kaçak akım', '30 mA RCD', 'Banyo, dış mekân ve metal gövdeli armatürde hayat kurtarır'],
            ],
          },
        },
        { box: 'note', text: 'Kesit, sorti sayısı ve %1,5 sınırı Elektrik İç Tesisleri Yönetmeliği’nin değerleridir (sorti sayısı madde 52). IEC tabanlı TS HD 60364-5-52’nin bilgi ekinde aydınlatma için %3, kendi trafosu olan tesiste %6 yazar; Türkiye’de projeyi bağlayan yönetmeliğin daha sıkı değeridir. Projede yürürlükteki metni esas al.' },
        {
          example: {
            title: 'Ofis aydınlatma linyesinin denetimi',
            q: `Bir linyede ${AL.n} LED panel var (her biri ${AL.w} W, cos φ ${fmt(AL.cos, 2)}), her panel ayrı sorti. En uzak buat panodan ${AL.L} m, oradan panele ${AL.Ls} m 1,5 mm² sorti iniyor. Akım, sigorta ve gerilim düşümü uygun mu?`,
            given: [`${AL.n} × ${AL.w} W`, `linye 2,5 mm², ${AL.L} m`, `sorti 1,5 mm², ${AL.Ls} m`, 'yükün tamamı en uçta kabul (güvenli taraf)'],
            steps: [
              `Güç: ${AL.n} × ${AL.w} = ${AL.P} W; akım I = ${AL.P} / (230 × ${fmt(AL.cos, 2)}) = **${fmt(AL.I, 2)} A**. 10 A sigortanın çok altında.`,
              `Sorti sayısı: ${AL.n} ≤ 9, uygun.`,
              `Linyede düşüm: ΔU% = 2 · P · L / (56 · S · U²) × 100 = 2 × ${AL.P} × ${AL.L} / (56 × 2,5 × 230²) × 100 = %${fmt(AL.d1, 2)}.`,
              `Sortide: 2 × ${AL.w} × ${AL.Ls} / (56 × 1,5 × 230²) × 100 = %${fmt(AL.d2, 2)}; toplam **%${fmt(AL.d, 2)}**. Sınır %1,5; pano öncesi hatta %${fmt(1.5 - AL.d, 2)} pay kalır.`,
              `Kalkış akımı: katalog “B16 başına en çok ${AL.kat} armatür” diyorsa B10 için ${AL.kat} × 10/16 × 0,8 ≈ ${AL.b10} armatür. ${AL.n} panel uygun.`,
            ],
            result: `Linye uygun: ${fmt(AL.I, 2)} A, %${fmt(AL.d, 2)} düşüm, ${AL.n} sorti. Burada sınırı akım değil, sorti sayısı koyuyor.`,
          },
        },
        { h: 'LED sürücülerin kalkış akımı' },
        { p: 'Sürücünün girişindeki kondansatör, enerji verildiği anda boştur ve bir an kısa devre gibi davranır. 40 W’lık bir armatür sürekli 0,2 A çekerken, saniyenin binde birinden kısa süre **onlarca amper** çekebilir. Yirmi armatür aynı anda açılırsa bu tepeler toplanır: sigorta açılışta atar, anahtarın ya da rölenin kontağı kaynar. Aşırı yük yoktur; sigortayı büyütmek yanlış çözümdür.' },
        {
          table: {
            head: ['Şunu görürsen', 'Şunu yap'],
            rows: [
              ['Sigorta her açılışta atıyor, ikinci denemede tutuyor', 'Armatür kataloğundan “sigorta başına en çok adet”i oku; grubu iki linyeye ya da iki anahtara böl'],
              ['Bölmek mümkün değil', 'Aynı anma akımında **C eğrisi**: B’ye göre yaklaşık 1,7 kat fazla sürücü kaldırır. Önce çevrim empedansını ölç; C’nin kısa devrede açması için daha büyük akım gerekir'],
              ['Sensörün ya da akıllı rölenin kontağı birkaç ayda yapışıyor', 'Rölenin **LED yük sınırına** bak (dirençli yük değerinden çok düşüktür); büyük grubu kontaktörle anahtarla ya da sıfır geçişli röle kullan'],
              ['Yan yana çok armatür, tek RCD, sebepsiz atma', 'Her sürücü PE’ye biraz kaçak verir (çoğu zaman 0,5 mA’e kadar); toplam 9–10 mA’i geçiyorsa linyeyi başka RCD’ye taşı'],
              ['Üç fazlı atölye ya da ofis', 'Armatürleri üç faza sırayla dağıt: denge sağlanır, titreme azalır, bir faz gidince ortam kararmaz'],
            ],
          },
        },
        {
          calc: {
            title: 'Aydınlatma linyesi denetimi',
            inputs: [
              { k: 'n', label: 'Sorti sayısı', v: 8, unit: 'adet' },
              { k: 'm', label: 'Sorti başına armatür', v: 1, unit: 'adet' },
              { k: 'w', label: 'Armatür gücü', v: 36, unit: 'W' },
              { k: 'l', label: 'En uzak armatüre linye', v: 32, unit: 'm' },
              { k: 's', label: 'Linye kesiti', v: 2.5, options: [[2.5, '2,5 mm²'], [4, '4 mm²']] },
              { k: 'k', label: 'Katalog: B16 başına en çok', v: 26, unit: 'adet' },
              { k: 'e', label: 'Sigorta', v: 0.625, options: [[0.625, 'B10'], [1.06, 'C10']] },
              { k: 'o', label: 'Pano öncesi düşüm', v: 0.6, unit: '%' },
            ],
            out: (v) => {
              const [n, m, w, l, s, k, e, o] = ['n', 'm', 'w', 'l', 's', 'k', 'e', 'o'].map((x) => Number(v[x]));
              if (!(n >= 1) || !(m >= 1) || !(w > 0) || !(l > 0) || !(k >= 1) || !(o >= 0)) return 'Adetler en az 1, güç ve boy sıfırdan büyük olmalı.';
              const N = n * m;
              const P = N * w;
              const I = P / (230 * 0.95);
              const d = dU1(P, l, s) + o;
              const en = Math.floor(k * e * 0.8);
              return `${N} armatür, ${fmt(P, 0)} W, **${fmt(I, 1)} A** ${I <= 10 ? '(10 A altında)' : '(**10 A’i aşıyor**)'} · sorti ${n}/9 ${n <= 9 ? 'uygun' : '**fazla**, linyeyi böl'} · toplam düşüm **%${fmt(d, 2)}** ${d <= 1.5 ? '(%1,5 altında)' : '(**%1,5’i aşıyor**)'} · kalkış akımı için en çok ${en} armatür: ${N <= en ? 'uygun' : '**fazla**, grubu böl'}.`;
            },
          },
        },
      ],
    },
    {
      id: 'led-surucu',
      title: 'LED sürücüler ve şerit LED',
      blocks: [
        { p: 'LED, akımla çalışan bir yarı iletkendir: gerilim biraz artınca akım çok artar ve LED ısınıp ölür. Bu yüzden her LED kaynağın önünde akımı denetleyen bir **sürücü** (driver) vardır. Ampul tipi LED’lerde sürücü ampulün içindedir; armatürlerde ve şerit LED’de sürücüyü/güç kaynağını sen seçer ve bağlarsın.' },
        {
          table: {
            head: ['Tür', 'Çıkış', 'Neyle kullanılır?', 'Etiket örneği'],
            rows: [
              ['Sabit akım (CC)', 'Sabit akım, gerilim yüke göre değişir', 'LED modül, panel, downlight, COB spot', '350 mA, 24–42 V, 15 W'],
              ['Sabit gerilim (CV)', 'Sabit gerilim (12/24/48 V DC)', 'Şerit LED, LED modül zinciri (direnci/sürücüsü üzerinde)', '24 V DC, 150 W'],
              ['Dim edilebilir sürücü', 'CC ya da CV + dim girişi', 'Faz kesme dimmer, 0–10 V, DALI', 'TRIAC/arka kenar uyumlu, DALI-2'],
            ],
          },
        },
        { list: [
          '**Sabit akım sürücüsünü** LED’in akımına (mA) ve gerilim aralığına göre seç. Yanlış akım: fazlası ömrü kısaltır, azı ışığı düşürür. Sürücünün çıkışını boşta (LED bağlı değilken) çalıştırma, sonradan LED bağlama; açık devre gerilimi LED’e zarar verebilir.',
          '**Sabit gerilim güç kaynağını** şeridin gerilimine (12 ya da 24 V) ve toplam gücüne göre seç. Kaynağı tam yükte çalıştırma: **en az %20 pay** bırak; ısınma ve ömür için daha iyi.',
          '**Yer:** Sürücü/güç kaynağı havalanan ve erişilebilen bir yerde olmalı (asma tavan içi, dolap üstü, servis kapağı). Alçıpan arkasında sıvalı kalan güç kaynağı arızalandığında tavanı kırdırır.',
          '**Kalite işaretleri:** Yüksek güç faktörü (≥ 0,9), düşük titreşim, kısa devre/aşırı ısı koruması, uygun IP sınıfı.',
        ] },
        { h: 'Şerit LED: güç, gerilim ve düşüm' },
        { p: 'Şerit LED metre başına güçle satılır (ör. 4,8 / 9,6 / 14,4 / 19,2 W/m). Şeridin kendi bakır yolları incedir; akım şerit boyunca ilerledikçe gerilim düşer ve uçtaki LED’ler daha sönük ve farklı renkte yanar. Bu yüzden: (1) mümkünse **24 V** şerit kullan (aynı güçte akım 12 V’un yarısı), (2) tek uçtan beslenen parçayı genelde **5 m** ile sınırla, (3) uzun hatlarda iki uçtan ya da ortadan besle, (4) güç kaynağı ile şerit arasındaki besleme kablosunu kalın seç.' },
        { fig: FIG_STRIP, caption: 'Şerit LED besleme: A) tek uçtan, B) iki uçtan. İki uçtan beslemede ikinci uca giden + ve − iletkenleri ayrı bir kabloyla gelir; şerit, sanki iki yarım şerit gibi davranır.' },
        { fig: FIG_STRIP_V, caption: `${LS.len} m, ${LS.U} V, ${fmt(LS.pm)} W/m bir şerit boyunca gerilim (her rayda ${fmt(R_STRIP, 2)} Ω/m varsayımıyla). Tek uçtan beslemede uçta ≈ ${fmt(V_END_ONE, 1)} V’a iner (kesik kırmızı çizgi); iki uçtan beslemede en düşük değer ortada ≈ ${fmt(V_MID_BOTH, 2)} V.` },
        {
          example: {
            title: 'Güç kaynağı ve besleme kablosu',
            q: `Mutfak dolap altına toplam ${LS.len} m, ${LS.U} V, ${fmt(LS.pm)} W/m şerit LED takılacak. Güç kaynağı şeride ${LS.Lc} m uzakta. Kaynak gücü ve besleme kablosu kesiti ne olmalı? Aynı iş 12 V şeritle yapılsaydı ne olurdu?`,
            given: [`P = ${fmt(LS.pm)} W/m × ${LS.len} m`, `U = ${LS.U} V`, `besleme hattı ${LS.Lc} m`],
            steps: [
              `Toplam güç P = ${fmt(LS.pm)} × ${LS.len} = **${fmt(LS.P, 0)} W**; akım I = ${fmt(LS.P, 0)} / ${LS.U} = **${fmt(LS.I, 1)} A**.`,
              `%20 pay: ${fmt(LS.P, 0)} × 1,2 = ${fmt(LS.psu, 0)} W → bir üst standart güç kaynağı: **${LS.psuStd} W**.`,
              `Besleme kablosunda (gidiş-dönüş) gerilim düşümü: ΔU = 2·L·I/(56·S). 2 × 1,5 mm²: ${fmt(LS.du1, 2)} V (%${fmt((LS.du1 / LS.U) * 100, 1)}); 2 × 2,5 mm²: ${fmt(LS.du2, 2)} V (%${fmt((LS.du2 / LS.U) * 100, 1)}).`,
              `12 V şeritte akım ${fmt(LS.I12, 0)} A olurdu; 1,5 mm²’de düşüm ${fmt(LS.du12, 2)} V, yani %${fmt((LS.du12 / 12) * 100, 0)} — kabul edilemez.`,
              'Şeridin kendisindeki düşüm için 10 m’lik hat iki uçtan beslenir (ya da 2 × 5 m olarak, her biri ayrı besleme kablosuyla).',
            ],
            result: `${LS.psuStd} W, 24 V güç kaynağı; 2 × 2,5 mm² besleme; şerit iki uçtan beslenir. DC düşük gerilim kablosu, 230 V kablolarla aynı kutuda gelişigüzel karışmasın.`,
          },
        },
        {
          calc: {
            title: 'Şerit LED: güç kaynağı ve besleme kablosu',
            inputs: [
              { k: 'l', label: 'Şerit boyu', v: 10, unit: 'm' },
              { k: 'p', label: 'Metre gücü', v: 14.4, unit: 'W/m' },
              { k: 'u', label: 'Gerilim', v: 24, options: [[12, '12 V'], [24, '24 V'], [48, '48 V']] },
              { k: 'c', label: 'Kaynaktan şeride', v: 8, unit: 'm' },
              { k: 's', label: 'Kablo kesiti', v: 2.5, options: [[0.75, '0,75 mm²'], [1, '1 mm²'], [1.5, '1,5 mm²'], [2.5, '2,5 mm²'], [4, '4 mm²']] },
            ],
            out: (v) => {
              const [l, p, u, c, s] = ['l', 'p', 'u', 'c', 's'].map((x) => Number(v[x]));
              if (!(l > 0) || !(p > 0) || !(c >= 0)) return 'Boy ve güç sıfırdan büyük olmalı.';
              const P = l * p;
              const I = P / u;
              const g = [30, 60, 100, 150, 200, 240, 320, 480].find((x) => x >= P * 1.2);
              const d = (2 * c * I) / (56 * s);
              const y = (d / u) * 100;
              return `${fmt(P, 0)} W, **${fmt(I, 1)} A** → güç kaynağı ${g ? `**${g} W**` : 'tek kaynakla olmaz, hattı böl'} (%20 pay ile) · besleme kablosunda ${fmt(d, 2)} V, **%${fmt(y, 1)}** ${y <= 3 ? '(iyi)' : '→ kabloyu kalınlaştır, kaynağı yaklaştır ya da gerilimi yükselt'}${l > 5 ? ' · 5 m’den uzun şeridi iki uçtan ya da ortadan besle' : ''}.`;
            },
          },
        },
        { box: 'warn', title: 'Alçak gerilim zararsız değildir', text: '24 V DC’de çarpılma tehlikesi düşük olsa da akım yüksektir: gevşek bir klemens ya da ince bir ek, onlarca amperde ısınıp yangın çıkarabilir. Şerit bağlantılarında lehim ya da uygun konnektör kullan, klemensleri sık, güç kaynağının çıkışına şerit kesitine uygun sigorta koy (çok kanallı dağıtımda kanal başına).' },
        { box: 'mistake', title: 'Profilsiz şerit', text: 'Yüksek güçlü (≥ 10 W/m) şerit LED’i ahşap ya da alçıpan üzerine doğrudan yapıştırmak LED’leri ısıtır; parlaklık birkaç ayda düşer, yapışkan kalkar. Alüminyum profil hem ısıyı dağıtır hem difüzörle noktaları gizler.' },
      ],
    },
    {
      id: 'dim-titreme',
      title: 'Dim etme, titreme ve hayalet yanma',
      blocks: [
        { p: 'LED’i dim etmek, akkor ampulü dim etmek kadar basit değildir: dimmer, sürücü ve LED birbiriyle uyumlu olmalıdır. Uyumsuz bir eşleşmede ışık titrer, vızıldar, en düşük kademede söner ya da hiç kısılmaz. Dim edilebilir ürün alırken ambalajda dim yöntemi yazar; yazmıyorsa dim edilemez kabul et.' },
        {
          table: {
            head: ['Dim yöntemi', 'Nasıl çalışır?', 'Kablolama', 'Not'],
            rows: [
              ['Faz kesme — ön kenar (leading edge, TRIAC, RL)', 'Sinüsün başını keser', 'Mevcut anahtar hattı (2 tel)', 'Akkor/halojen ve sargılı trafo için; LED’de vızıltı ve titreme olabilir'],
              ['Faz kesme — arka kenar (trailing edge, RC)', 'Sinüsün sonunu keser', 'Mevcut anahtar hattı (2 tel, bazı modeller nötr ister)', 'Elektronik sürücülü LED için genelde daha uyumlu; en düşük yük sınırına dikkat'],
              ['0–10 V (1–10 V)', 'Sürücüye ayrı bir kumanda gerilimi gider', '230 V + 2 telli kumanda hattı', 'Ticari armatürlerde yaygın; analog, basit'],
              ['DALI', 'Dijital adresli iletişim; her armatür ayrı ayarlanır', '230 V + 2 telli DALI hattı (kutupsuz)', 'Ofis/otel; senaryo, sensör, merkezi kontrol'],
              ['PWM (şerit LED için)', 'DC tarafta hızlı aç-kapa', 'Güç kaynağı ile şerit arasına dimmer modülü', 'Uzaktan kumandalı ya da duvar tipi kontrolcü'],
            ],
          },
        },
        { list: [
          '**Yük sınırları:** Dimmerlerin LED için verilen en küçük ve en büyük yük değerleri vardır (ör. LED 5–100 W). Tek bir 6 W ampul, en küçük yükün altında kalıp titreyebilir.',
          '**Karışık yük:** Aynı dimmer hattında farklı marka/tip LED’ler birbirinden farklı davranır; aynı ürünü kullan.',
          '**Kısma alt sınırı:** Çoğu dimmerde en düşük seviye ayarlanabilir; titreme varsa önce bunu biraz yükselt.',
        ] },
        { h: 'Titreme (flicker)' },
        { p: 'Ucuz sürücüler şebekenin 100 Hz dalgalanmasını LED’e aktarır. Göz bunu doğrudan fark etmese de baş ağrısı, göz yorgunluğu yapabilir; telefon kamerasıyla bakınca ekranda bantlar görünür. Dönen makinelerin bulunduğu atölyelerde titreşen ışık stroboskopik etkiyle dönen parçayı duruyormuş gibi gösterebilir; bu bir iş güvenliği riskidir. Çözüm: düşük titreşimli (flicker-free) sürücü, kaliteli armatür; atölyede ardışık armatürleri farklı fazlara dağıtmak da etkiyi azaltır.' },
        { h: 'Hayalet yanma (ışık kapatılmışken LED’in hafif yanması)' },
        { p: 'Işık anahtardan kapatılmışken LED’in hafifçe parlaması ya da birkaç saniyede bir yanıp sönmesi çok sık görülen bir şikâyettir. LED sürücüsü çok küçük bir akımla bile kondansatörünü doldurup ışık verebildiği için, akkor ampulde fark edilmeyen mikroamper-miliamper düzeyindeki kaçak akımlar LED’de görünür hâle gelir.' },
        { fig: FIG_GHOST, caption: 'Hayalet yanmanın en sık nedeni: anahtarın lambaya giden ucu (anahtarlı faz) uzun bir mesafe boyunca başka bir faz iletkeniyle yan yana gider; aradaki dağınık kapasite, kontak açık (ışık kapalı) olduğu hâlde LED sürücüsüne küçük bir akım taşır.' },
        {
          table: {
            head: ['Neden', 'Nasıl anlarsın?', 'Çözüm'],
            rows: [
              ['Anahtar nötrü kesiyor (faz lambada kalıyor)', 'Işık kapatılmışken lamba duyunda faz var', 'Bağlantıyı düzelt: anahtar **fazı** keser. Bu aynı zamanda bir güvenlik hatasıdır.'],
              ['Işıklı (sinyal lambalı) anahtar', 'Anahtarın içindeki küçük lamba, ışık kapatılınca akımını senin lambandan geçirir', 'Işıksız anahtar ya da nötr bağlantılı ışıklı tip; ya da lambaya paralel yük kondansatörü/bypass modülü'],
              ['Uzun paralel kablo (kapasitif kuplaj)', `Işık kapatılmışken lamba ucu ile nötr arasında yüksek empedanslı ölçüde onlarca-yüzlerce volt görülür; düşük empedanslı ölçüde sıfıra iner`, 'Lambaya paralel bypass modülü (RC/yük direnci), anahtarlı faz ile diğer fazları ayrı borulardan çekmek, iki kutuplu (L ve N kesen) anahtar'],
              ['Elektronik anahtar, nötrsüz dimmer/akıllı anahtar', 'Kendini beslemek için lambanın içinden küçük akım çeker', 'Nötrlü model kullan ya da üreticinin bypass modülünü lambaya paralel tak'],
            ],
          },
        },
        {
          example: {
            title: 'Kapasitif kaçak akım ne kadar?',
            q: `Merdiven boşluğundaki armatüre giden anahtarlı faz, ${GH.len} m boyunca başka bir faz iletkeniyle aynı boruda gidiyor. İki iletken arasındaki kapasite metre başına ~${fmt(GH.cpm * 1e12, 0)} pF. Işık kapalıyken (kontak açık) LED’e ne kadar akım sızar?`,
            given: [`C = ${fmt(GH.cpm * 1e12, 0)} pF/m × ${GH.len} m`, 'U = 230 V, f = 50 Hz'],
            steps: [
              `Toplam kapasite C = ${fmt(GH.cpm * 1e12, 0)} × ${GH.len} = ${fmt(GH.C * 1e12, 0)} pF = ${fmt(GH.C * 1e9, 1)} nF.`,
              `I = 2π · f · C · U = 2 × 3,14 × 50 × ${fmt(GH.C * 1e9, 1)}·10⁻⁹ × 230 ≈ **${fmt(GH.I, 2)} mA**.`,
              'Akkor ampul için bu hiçtir; ama LED sürücüsünün giriş kondansatörü bu akımla birkaç saniyede dolar, sürücü kısa bir an çalışıp boşalır: lamba periyodik olarak yanıp söner ya da sürekli hafif parlar.',
            ],
            result: `≈ ${fmt(GH.I, 2)} mA. Lambaya paralel bir bypass/yük modülü bu akıma düşük empedanslı bir yol açar ve sürücüye ulaşmasını engeller.`,
          },
        },
        { box: 'tip', text: 'Hayalet yanmayı teşhis ederken önce bir **düşük empedanslı** (LoZ) gerilim ölçümü yap ya da iki kutuplu gerilim test cihazı kullan. Yüksek empedanslı multimetre kapasitif kuplajda 80–150 V gibi “hayalet gerilim” gösterir ve seni yanıltır; LoZ ölçümde gerçek bir bağlantı yoksa değer sıfıra çöker.' },
        { box: 'warn', text: 'Hayalet yanma “nötr anahtarlanmış” bir devrenin belirtisi olabilir. Bu durumda ışık sönükken bile duy ve armatür içinde faz vardır: ampul değiştiren biri çarpılabilir. Teşhisi koymadan bypass modülü takıp geçme.' },
      ],
    },
    {
      id: 'led-donusum',
      title: 'Eskiyi LED’e çevirmek ve ışık arızalarını bulmak',
      blocks: [
        { p: 'Yenileme işlerinin çoğu “lambayı LED yap” diye başlar. Ampul değiştirmek kolaydır; ama floresan ve 12 V halojende eski **balast** ya da **trafo** hattın içinde durur ve yeni lambayla anlaşmayabilir.' },
        {
          table: {
            head: ['Eldeki', 'LED karşılığı', 'Dikkat'],
            rows: [
              ['E27 / E14 akkor ampul', 'Aynı duylu LED ampul', 'Kapalı fanusta ısınır; “kapalı armatüre uygun” olanı seç. Eski dimmer LED’i titretebilir'],
              ['GU10 (230 V halojen spot)', 'GU10 LED', 'Işın açısını sor; 36° ile 100° çok farklı sonuç verir'],
              ['GU5.3 / MR16 (12 V halojen, trafolu)', 'Trafoyu söküp GU10 duy ve 230 V LED ya da 12 V sabit gerilim kaynağı ve MR16 LED', 'Elektronik halojen trafosu en az yük ister (ör. 20 W); 5 W LED’de titrer ya da hiç çalışmaz'],
              ['T8 floresan, manyetik balast ve starter', 'LED tüp ve yanında verilen **LED starteri**', 'Üreticinin şemasına uy. Balastı devrede bırakmak kayıp yapar; söküp doğrudan bağlamak armatürün etiketini ve sorumluluğunu değiştirir'],
              ['T8/T5 floresan, elektronik balast', 'Balastla uyumlu tüp ya da armatürü komple değiştir', 'Uyum listesine bakmadan takma'],
              ['Metal halide projektör', 'LED projektör', 'Ateşleyici, balast ve kondansatör sökülür; armatür komple değişir'],
            ],
          },
        },
        { box: 'warn', title: 'LED tüpün ucu açıkta gerilimli olabilir', text: 'Doğrudan 230 V ile çalışacak biçimde bağlanan tüplerde, tüpün bir ucunu takıp öbür ucuna dokunan kişi çarpılabilir. Tüpü her zaman sigorta inikken tak. Armatürün içine “yalnız LED tüp, 230 V doğrudan” etiketi yapıştır ki sonraki kişi floresan takmasın.' },
        { h: 'Şunu görürsen → şunu yap' },
        {
          table: {
            head: ['Belirti', 'En olası neden', 'Şunu yap'],
            rows: [
              ['Tek armatür yanmıyor, komşuları yanıyor', 'Lamba ya da sürücü, gevşek klemens', 'Sigortayı indir, sağlam lambayla değiştir; sonra klemensi ve sürücü çıkışını ölç'],
              ['Bir grup birden söndü', 'O grubun buatı ya da anahtarı', 'Yanan son noktayla yanmayan ilk nokta arasındaki buatı aç'],
              ['Yanıyor, 10–20 dakika sonra sönüyor, soğuyunca yine yanıyor', 'Sürücü aşırı ısınıyor, koruması kapatıyor', 'Havalandırmayı aç, sürücüyü yalıtım şiltesinin üstünden çek, uygun güçte sürücü tak'],
              ['LED’ler birkaç ayda bir ölüyor', 'Isı, kalitesiz sürücü ya da **gevşek nötr** yüzünden gerilim yükselmesi', 'Faz-nötr gerilimini yoğun saatte ölç; 253 V’u aşıyorsa ya da oynuyorsa nötr bağlantılarını ve dağıtım şirketini ara'],
              ['Bütün evde ışık bir parlak bir sönük', 'Ortak nötrde gevşeklik', '**Acil:** ana şalteri indir, nötr yolunu kontrol ettir (bkz. **Arıza bulma ve onarım**)'],
              ['Yağmurdan sonra RCD atıyor', 'Dış armatüre ya da buata su girmiş', 'Dış linyeyi ayır, yalıtım direncini ölç, armatürleri sırayla çıkar'],
              ['Şeridin bir bölümü yanmıyor', 'Kesim yerinde kopuk ya da çatlak lehim', 'Şerit genelde 3 ya da 6 LED’lik gruplar hâlinde yanar; ölü grubu kesip yenisini lehimle'],
              ['Yeni spotlar vızıldıyor', 'Dimmer uyumsuz', 'Arka kenar dimmer ya da dimmeri sök, normal anahtar tak'],
            ],
          },
        },
        {
          checklist: {
            id: 'aydinlatma-kesif',
            title: 'Aydınlatma yenileme keşfi',
            items: [
              'Oda ölçüleri, tavan yüksekliği, duvar ve zemin rengi yazıldı.',
              'Mevcut aydınlık lüksmetreyle ölçüldü (masa, tezgâh, koridor ortası).',
              'Müşterinin ne yaptığı soruldu: okuma, yemek, televizyon, ince iş.',
              'Duy tipi, balast ya da trafo var mı, bir armatür açılıp bakıldı.',
              'Tavan tipi ve boşluk derinliği ölçüldü (sürücü sığıyor mu).',
              'Anahtarlama grupları ve dim isteği belirlendi; anahtar kutusunda nötr var mı bakıldı.',
              'PE’nin tavana kadar geldiği ölçüldü.',
              'Sigorta değeri, linye kesiti, sorti sayısı kontrol edildi.',
              'Kelvin, CRI ve ışın açısı örnek armatürle müşteriye gösterildi.',
              'Sürücülere sonradan nasıl ulaşılacağı kararlaştırıldı.',
            ],
          },
        },
      ],
    },
    {
      id: 'ip-ik',
      title: 'IP ve IK koruma sınıfları',
      blocks: [
        { p: 'IP (Ingress Protection) kodu, bir gövdenin katı cisimlere/toza (birinci rakam) ve suya (ikinci rakam) karşı korumasını gösterir; TS EN 60529’a dayanır. Rakam büyüdükçe koruma artar. Bir rakamın yerine “X” yazılmışsa o özellik test edilmemiş demektir (ör. IPX4: yalnız su sıçramasına karşı test edilmiş). IK kodu ise darbeye karşı dayanımı joule cinsinden verir (TS EN 62262).' },
        {
          table: {
            head: ['1. rakam', 'Katı cisim / toz koruması', '2. rakam', 'Su koruması'],
            rows: [
              ['0', 'Korumasız', '0', 'Korumasız'],
              ['1', '> 50 mm cisim (el sırtı)', '1', 'Dikey damlayan su'],
              ['2', '> 12,5 mm cisim (parmak)', '2', '15° eğikken damlayan su'],
              ['3', '> 2,5 mm (alet, kalın tel)', '3', 'Yağmur: dikeyden 60°’ye kadar püsküren su'],
              ['4', '> 1 mm (ince tel)', '4', 'Her yönden su sıçraması'],
              ['5', 'Toza karşı korumalı (sınırlı giriş, zararsız)', '5', 'Her yönden su jeti (hortum)'],
              ['6', 'Toz geçirmez', '6', 'Güçlü su jeti (yüksek basınçlı hortum, dalga)'],
              ['—', '', '7', 'Geçici daldırma (1 m’ye kadar, kısa süre)'],
              ['—', '', '8', 'Sürekli daldırma (üreticinin belirttiği derinlik ve süre)'],
              ['—', '', '9 (9K)', 'Yüksek basınçlı, sıcak suyla yakın yıkama'],
            ],
          },
        },
        {
          table: {
            head: ['IK kodu', 'Darbe enerjisi', 'Yaklaşık karşılığı', 'Nerede?'],
            rows: [
              ['IK02', '0,2 J', 'hafif dokunma', 'iç mekân, erişilmeyen yer'],
              ['IK05', '0,7 J', '200 g kütle 35 cm’den', 'konut ve ofis'],
              ['IK07', '2 J', '500 g kütle 40 cm’den', 'koridor, okul'],
              ['IK08', '5 J', '1,7 kg kütle 30 cm’den', 'spor salonu, otopark, dış mekân'],
              ['IK10', '20 J', '5 kg kütle 40 cm’den', 'vandalizme açık alan, cezaevi, metro'],
            ],
          },
        },
        {
          table: {
            head: ['Yer', 'Önerilen en düşük IP', 'Not'],
            rows: [
              ['Kuru iç mekân (oda, ofis)', 'IP20', ''],
              ['Banyo 2. bölge, mutfak eviye üstü', 'IPX4', 'Banyo bölgeleri için bkz. **Özel yerler ve sistemler**'],
              ['Banyo 1. bölge (duş üstü)', 'IPX4 (jet yıkama varsa IPX5)', 'Yalnız buraya uygun armatür'],
              ['Saçak altı, kapalı balkon', 'IP44', 'Yağmur sıçrar'],
              ['Açık dış mekân, cephe', 'IP65', 'Rakor ve conta kalitesi belirleyici'],
              ['Yer altı/zemine gömme armatür', 'IP67 (IP68 su birikirse)', 'Drenaj ve IK de önemli'],
              ['Havuz içi', 'IP68 + SELV (en çok 12 V AC / 30 V DC)', 'Yalnız havuz için üretilmiş armatür'],
              ['Tozlu atölye, un/tekstil', 'IP5X–IP6X', 'Yanıcı toz ortamı için ayrı (Ex) kurallar'],
            ],
          },
        },
        { box: 'mistake', title: 'IP sınıfını montajda kaybetmek', text: 'IP65 armatüre kabloyu rakorsuz delikten sokmak, rakoru kablo çapına uymayan boyda seçmek, contayı ezip kapağı yamuk kapatmak ya da kablo girişini yukarı bakacak şekilde bırakmak IP sınıfını sıfırlar. Kablo girişi mümkünse **aşağıdan** olmalı ve kablo bir “damla döngüsü” ile girmelidir ki su kabloyu takip edip içeri akmasın.' },
        { box: 'note', text: 'Aynı IP kodları prizler, buatlar, panolar ve motorlar için de geçerlidir. Dış mekân prizi için “kapak kapalıyken” ve “fiş takılıyken” sağlanan koruma farklı olabilir; ürün etiketine bak.' },
      ],
    },
    {
      id: 'acil',
      title: 'Acil aydınlatma ve yönlendirme',
      blocks: [
        { p: 'Şebeke elektriği kesildiğinde insanların binayı güvenle terk edebilmesi, tehlikeli bir işi güvenle durdurabilmesi için **acil aydınlatma** gerekir. Toplu kullanılan binalarda, iş yerlerinde, otoparklarda, apartman merdivenlerinde hangi alanlarda ne tür acil aydınlatma isteneceği, süre ve test koşulları **Binaların Yangından Korunması Hakkında Yönetmelik** ve ilgili standartlarla (TS EN 1838, TS EN 50172, TS EN 60598-2-22) belirlenir. Aşağıdaki değerler standartlarda yaygın kabul gören değerlerdir; projeyi yürürlükteki metin bağlar.' },
        { box: 'note', title: 'İki yönetmelik arasında geçiş dönemi', text: 'Yeni **Bina Yangın Yönetmeliği** 27 Kasım 2026’da yayımlandı (RG 33443), ama **1 Ocak 2028**’de yürürlüğe giriyor. O güne kadar 2007 tarihli yönetmelik uygulanır. 2028’e sarkacak bir projede hangi metnin geçerli olacağını proje müellifine ve ruhsatı veren idareye şimdiden sor.' },
        {
          table: {
            head: ['Tür', 'Amaç', 'Yaygın tasarım değeri'],
            rows: [
              ['Kaçış yolu aydınlatması', 'Koridor, merdiven ve çıkış yolunu görünür kılmak', 'Yol orta hattında en az ~1 lx (TS EN 1838)'],
              ['Panik önleme (açık alan) aydınlatması', 'Büyük salonlarda insanların bir kaçış yoluna ulaşabilmesi', 'Zeminde en az ~0,5 lx'],
              ['Yüksek riskli iş alanı aydınlatması', 'Tehlikeli makine ya da süreci güvenle durdurmak', 'Normal düzeyin ~%10’u, en az ~15 lx'],
              ['Yönlendirme (çıkış) işaretleri', 'Çıkış yönünü ve kapısını göstermek', 'Her noktadan görülebilir; aydınlatmalı ya da içten ışıklı'],
              ['Süre', 'Şebeke kesildikten sonra çalışma süresi', '2007 yönetmeliğinde en az 60 dakika; kullanıcı yükü 200’ü geçen yapıda en az 120 dakika. Projede yürürlükteki metni esas al'],
            ],
          },
        },
        { h: 'Sistem tipleri' },
        { list: [
          '**Otonom (kendinden akülü) armatür:** Her armatürde akü, şarj devresi ve sürücü vardır. Küçük ve orta binalarda en yaygın çözüm. Sürekli (maintained) tip normalde de yanar; sürekli olmayan (non-maintained) tip yalnız şebeke kesilince yanar.',
          '**Merkezi akülü sistem:** Akü grubu ve şarj ünitesi tek bir yerdedir; armatürler yangına dayanıklı kabloyla beslenir. Büyük binalarda bakım kolaylığı sağlar.',
          '**Kendi kendini test eden (self-test) armatür:** Belirli aralıklarla kısa fonksiyon testi ve uzun süre testi yapar, arızayı LED’le gösterir; adreslenebilir sistemlerde merkezi raporlar.',
          '**Dönüştürme kiti:** Normal bir LED armatürü acil armatüre çeviren akü + acil sürücü modülü. Armatürün sürücüsüyle uyumlu olmalı.',
        ] },
        { h: 'Bağlantı ve yerleşim' },
        { fig: FIG_ACIL, caption: 'Sürekli tip acil armatürün bağlantısı. L ucuna sigortadan gelen **sürekli faz** girer: aküyü doldurur ve kesintiyi algılar. L’ ucuna anahtardan dönen faz girer: armatür normal lamba gibi yanıp söner. Sigorta atınca L kaybolur, armatür anahtarın konumuna bakmadan aküden yanar.' },
        { steps: [
          'Otonom armatürü, o alanın **normal aydınlatma linyesinin sigortasından** (anahtardan önce) besle: linye sigortası atarsa ya da o bölgenin enerjisi kesilirse acil armatür devreye girer. Anahtarlı fazdan beslenen acil armatür ışık her kapatıldığında aküden yanar ve akü boşalır.',
          'Sürekli tip armatürde iki giriş olur: sürekli faz (şarj ve algılama) ve anahtarlı faz (normal yanma). Etiketteki klemens numaralarına uy. Sürekli fazı ve anahtarlı fazı **aynı sigortadan** al; ayrı linyeden gelirse armatür kendi bölgesinin kesintisini görmez, bakımda da içinde gerilim kalır.',
          'Çıkış kapılarının üstüne, yön değişen her koridor noktasına, merdivenlerde her kat sahanlığına, yangın söndürme cihazı ve yangın alarm butonu yakınına, ilk yardım dolabı ve elektrik panosu önüne acil armatür koy.',
          'Yönlendirme işaretlerini, insanların göz hizasının biraz üstünde ve görüş açısını kapatmayacak yerlere as; bir işaretten bir sonrakinin görülebilmesi gerekir.',
          'İlk montajda aküyü üreticinin söylediği süre kadar (genelde 24 saat) şarj etmeden süre testi yapma.',
        ] },
        { h: 'Test ve bakım' },
        { list: [
          '**Aylık kısa test:** Şebekeyi (ya da test butonuyla) kısa süre kes, her armatürün yandığını kontrol et.',
          '**Yıllık süre testi:** Anma süresinin tamamı boyunca (ör. 1 saat) aküden çalıştır; süreyi tamamlamayan armatürün aküsünü değiştir. Testi, bina boşken ya da ardından akünün yeniden dolması süresince risk oluşturmayacak bir zamanda yap.',
          '**Kayıt:** Test tarihleri, sonuçlar ve değişen parçalar bir deftere/raporlara işlenir; denetimde istenir.',
          '**Akü ömrü:** Otonom armatür aküleri genelde birkaç yılda değişir; sıcak ortamda (asma tavan içi, kazan dairesi) daha kısa.',
        ] },
        {
          checklist: {
            id: 'aydinlatma-acil',
            title: 'Aylık acil aydınlatma turu',
            items: [
              'Armatür listesi ve kat planı elde; geçen ayın notlarına bakıldı.',
              'Şarj göstergeleri yanıyor (genelde yeşil); arıza göstergesi yok.',
              'Linye sigortası indirildi ya da test butonuna basıldı: her armatür yandı.',
              'Yönlendirme işaretleri görünüyor, önü mobilya ya da afişle kapanmamış.',
              'Merdiven sahanlığı, çıkış kapısı ve elektrik panosu önü aydınlık.',
              'Sigorta kaldırıldı, armatürler şarja döndü.',
              'Yanmayan armatür numarasıyla yazıldı, onarım tarihi verildi.',
              'Yıllık süre testinin tarihi yaklaştıysa planlandı.',
            ],
          },
        },
        { box: 'mistake', title: 'Anahtarlı hattan beslemek', text: 'Acil armatürü odanın lamba anahtarından sonra bağlamak, her ışık kapatmada armatürün aküye geçmesine, akünün birkaç haftada bitmesine ve gerçek kesintide çalışmamasına yol açar. Acil armatür sürekli fazdan beslenir.' },
        { box: 'warn', text: 'Acil aydınlatma ve yönlendirme bir yangın güvenliği sistemidir; eksik ya da çalışmayan sistem can kaybına yol açabilir ve sorumluluğu tesisatı yapana da yansır. Projesi olmayan bir binada acil aydınlatma kapsamına sen karar verme: proje müellifi ve yürürlükteki yangın yönetmeliği belirler.' },
      ],
    },
    {
      id: 'dis-mekan-montaj',
      title: 'Dış mekân, bahçe aydınlatması ve armatür montajı',
      blocks: [
        { p: 'Dış mekânda iki düşman vardır: **su** ve **mekanik hasar**. Bahçede kablolar toprağa gömülür, armatürler yağmura, çime, bahçe makasına, çocuklara açıktır. Bu yüzden dış mekân aydınlatma devresi ayrı bir linye olarak, **30 mA kaçak akım rölesi** ile korunur ve tüm malzemeler (armatür, buat, rakor, konnektör) dış mekân sınıfında seçilir.' },
        { list: [
          '**IP sınıfı:** Duvar ve direk armatürü en az IP44 (açıkta IP65), zemine gömme armatür IP67, su birikebilecek yerde IP68.',
          '**Kablo:** Toprak altında NYY (ya da zırhlı kablo) gibi gömülmeye uygun tip; borusuz gömülecekse mekanik korumalı. H05/H07 kauçuk kordon geçici bağlantı içindir, kalıcı gömülmez.',
          '**Gömme derinliği:** Yaygın uygulama 60–80 cm derinlik, kablonun altına ve üstüne kum yatak, kablonun ~20–30 cm üstüne **ikaz bandı**. Yol ve araç geçişi altında koruma borusu ve daha derin döşeme. Yönetmelik ve proje değerini kontrol et (bkz. **Özel yerler ve sistemler**).',
          '**Ekler:** Toprak altında ek yapacaksan reçineli (döküm) ek muf ya da IP68 konnektör kullan; bant sarılmış ek birkaç ay içinde su alır.',
          '**Sınıf II tercih:** Bahçe armatürlerinde çift yalıtımlı (sınıf II) ya da SELV (12/24 V) armatürler güvenliği artırır. Havuz ve fıskiye çevresinde SELV zorunluluğu vardır.',
          '**Kumanda:** Zaman saati, **alacakaranlık sensörü** (fotosel) ya da **astronomik saat** (konuma göre gün batımı-gün doğumunu hesaplar, sensör gibi kirlenmez). Fotosel, kendi armatürünün ya da sokak lambasının ışığını görmeyecek şekilde kuzeye bakan bir yere takılır.',
          '**Işık kirliliği:** Projektörü yukarı ya da komşunun penceresine çevirme; aşağı yönlü, kamaşmasız armatür hem komşuyla sorunu hem enerji israfını önler.',
        ] },
        { box: 'warn', title: 'Bahçede kaçak akım şart', text: 'Islak toprakta duran biri için kaçak akım çok tehlikelidir. Dış mekân aydınlatma ve priz linyelerini **30 mA RCD** ile koru; RCD’yi test butonuyla ayda bir dene. TT sistemli (kendi topraklaması olan) bahçe evlerinde RCD hem insan hem tesisat korumasının temelidir (bkz. **Topraklama ve eşpotansiyel**).' },
        { h: 'Tavana armatür montajı: iş sırası' },
        { steps: [
          'Linye sigortasını indir, kilitle ve etiketle; armatür kablolarında ve tavan çıkışında **gerilim olmadığını ölç** (ışık anahtardan kapatılmış olsa bile; nötrü kesen hatalı anahtar ya da başka bir linyeden gelen iletken olabilir).',
          'Tavan çıkışındaki iletkenleri tanımla: anahtarlı faz (genelde kahverengi/siyah), nötr (mavi), koruma iletkeni (yeşil-sarı). Renkler güvenilir değilse ölçerek doğrula.',
          'Tavan tipine uygun dübel ve vidayı seç: betonda plastik ya da metal dübel, alçıpanda kelebek dübel ya da arkasına profil/ahşap destek. Armatürün ağırlığını ve sallanma yükünü düşün.',
          'Ağır armatür (avize, büyük sarkıt; birkaç kilogramdan ağır olanlar) **kablodan değil**, tavana sabitlenmiş kanca ya da askıdan asılır; elektrik kablosu yük taşımaz.',
          'Bağlantıyı klemensle yap: yaylı (itmeli ya da kollu) klemens ya da armatürün kendi klemens bloğu. Bükerek bantlamak ya da “sokuşturma” ek yapma. Çok telli (esnek) iletkene yüksük tak.',
          'Sınıf I (metal gövdeli) armatürde PE’yi armatürün toprak klemensine bağla. Sınıf II armatürde PE ucu boşta kalıyorsa bir klemensle yalıt ve kutuda bırak.',
          'Kabloları armatür gövdesine sıkıştırmadan, sıcak sürücüye ya da keskin sac kenarına değmeyecek şekilde yerleştir; gerekirse kablo kanalı/rakor kullan.',
          'Armatürü sabitle, ampul/LED modülü tak, enerjiyi ver; anahtarla aç-kapa yap, hayalet yanma ve titreme olup olmadığına bak.',
        ] },
        {
          checklist: {
            id: 'aydinlatma-montaj',
            title: 'Armatür montajı: teslimden önce',
            items: [
              'Armatür kancadan ya da gövdesinden taşınıyor, kablo gergin değil.',
              'Metal gövde PE’ye bağlı; süreklilik ölçüldü.',
              'Işık kapatılınca duyda faz kalmıyor (anahtar fazı kesiyor).',
              'Sürücü havalanıyor ve sökülebilir durumda.',
              'Dış mekân ve banyoda rakor sıkı, conta düzgün, kablo girişi aşağıdan.',
              'Bütün armatürler aynı renk tonunda, titreme ve hayalet yanma yok.',
              'Görev noktalarında lüks ölçüldü ve yazıldı.',
              'Acil armatürler sürekli fazda, şarj göstergesi yanıyor.',
              'Sensör süresi ve alaca eşiği ayarlandı, kullanıcıya gösterildi.',
            ],
          },
        },
        { box: 'mistake', title: 'Sık yapılan montaj hataları', text: 'Nötrü anahtardan geçirmek; armatürü kablodan asmak; alçıpana dübelsiz vida; PE’yi bağlamamak; iç mekân armatürünü banyoya ya da saçak altına takmak; sürücüyü sıcak tavan boşluğuna kapatmak; bir armatürü değiştirirken eski bağlantıdaki ısınmış (kararmış) iletken ucunu kesip yenilememek.' },
        { box: 'tip', text: 'Yeni yapılarda tavana armatür montaj noktası açıkça belli değilse, kaba sıva aşamasında tavan çıkışlarını ve askı kancalarını iç mimarla birlikte işaretle. Sonradan ağır bir avize için kanca açmak, döşeme içindeki boru ve demirler nedeniyle zordur.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Lümen kaynaktan çıkan ışık, lüks yüzeye düşen ışık (lm/m²), kandela bir yöndeki şiddettir. Ürün seçiminde watt değil lümen ve lm/W önemlidir.',
          'Sıcak 2700–3000 K, nötr 4000 K, soğuk 5000–6500 K; renk önemli yerde Ra ≥ 90; ofiste UGR ≤ 19.',
          'Tipik düzeyler: koridor 100, oturma 150–300, mutfak tezgâhı 500, ofis 500 lx; değerler bakım sonrası ortalamadır.',
          'Lümen yöntemi: N = E·A/(Φ·UF·MF). UF ve MF atlanmaz; armatür aralığı a, duvara a/2.',
          'Işın açısı daraldıkça merkez aydınlık hızla artar: çap = 2·h·tan(açı/2), E = I/h².',
          'Aydınlatma linyesi 2,5 mm², sortisi 1,5 mm², sigorta 10 A, bir linyede en çok 9 sorti, konutta en az 2 linye; toplam gerilim düşümü en çok %1,5.',
          'LED sürücülerin kalkış akımı sigortayı açılışta attırabilir: katalogdaki “sigorta başına en çok adet”e bak, grubu böl; sigortayı büyütme.',
          'LED’e sabit akım (CC) sürücü, şerit LED’e sabit gerilim (CV) güç kaynağı; güçte en az %20 pay. 24 V tercih et, uzun şeridi iki uçtan besle.',
          'Dim yöntemi dimmer-sürücü-LED üçlüsünde uyumlu olmalı: faz kesme (ön/arka kenar), 0–10 V, DALI.',
          'Hayalet yanma: nötr anahtarlanması, ışıklı anahtar, uzun paralel kablo kapasitesi; LoZ ölçümle teşhis, bağlantı düzeltme ya da bypass modülü.',
          'IP: birinci rakam toz, ikinci su; IK: darbe enerjisi. Dış mekânda IP44–IP65, gömme armatürde IP67+.',
          'Acil armatür sürekli fazdan beslenir; aylık kısa test, yıllık tam süre testi. Yeni yangın yönetmeliği 1 Ocak 2028’de başlar, o güne kadar 2007 metni geçerli.',
        ] },
        { check: [
          { q: '20 m²’lik odada 300 lx istiyorsun. 1500 lm armatür, UF 0,5, MF 0,8. Kaç armatür?', a: `N = 300 × 20 / (1500 × 0,5 × 0,8) = 6000 / 600 = ${fmt((300 * 20) / (1500 * 0.5 * 0.8), 0)} armatür.` },
          { q: 'Lüks ile lümen arasındaki fark nedir?', a: 'Lümen kaynağın toplam ışık çıkışı; lüks bir yüzeyin metrekaresine düşen ışık (lm/m²). Aynı lümen küçük alanda yüksek, büyük alanda düşük lüks verir.' },
          { q: `${fmt(H)} m yükseklikteki 60° açılı bir spot zeminde yaklaşık ne çapta daire aydınlatır?`, a: `2 × ${fmt(H)} × tan 30° ≈ ${fmt(coneD(60), 2)} m.` },
          { q: '12 V, 9,6 W/m, 5 m şerit LED için en az kaç W güç kaynağı seçersin?', a: `5 × 9,6 = 48 W; %20 pay ile ${fmt(48 * 1.2, 1)} W → 60 W standart kaynak.` },
          { q: 'Şerit LED’in uç kısmı sararıyor ve sönük; ne yaparsın?', a: 'Gerilim düşümü: şeridi iki uçtan ya da ortadan besle, parçaları 5 m civarına böl, besleme kablosunu kalınlaştır, mümkünse 24 V sisteme geç.' },
          { q: 'Işık kapatılmışken LED lamba hafifçe yanıyor. Önce neyi kontrol edersin?', a: 'Anahtarın fazı mı nötrü mü kestiğini (ışık sönükken duyda faz var mı), ışıklı anahtar olup olmadığını; ardından LoZ ölçümle kapasitif kuplajı. Nötr anahtarlanıyorsa önce bağlantıyı düzeltirsin.' },
          { q: 'Bir aydınlatma linyesine 12 ayrı sorti bağlayabilir misin?', a: 'Hayır. Bir fazlı aydınlatma linyesinde en çok 9 sorti olur; ikinci linye açarsın. Linye 2,5 mm², sortiler 1,5 mm², sigorta 10 A.' },
          { q: 'IP65 ne anlama gelir?', a: '6: toz geçirmez; 5: her yönden su jetine karşı korumalı.' },
          { q: 'Otonom acil armatürü neden anahtarlı fazdan beslememelisin?', a: 'Işık her kapatıldığında armatür şebekenin kesildiğini sanıp aküden yanar, akü boşalır; gerçek kesintide çalışmaz. Sürekli fazdan (linye sigortasından) beslenir.' },
          { q: 'Bahçe aydınlatmasında toprak altı kablo için yaygın uygulama nedir?', a: 'Gömülmeye uygun kablo (ör. NYY), 60–80 cm derinlik, kum yatak, kablonun üstünde ikaz bandı, yol altında boru; linye 30 mA RCD ile korunur, ekler IP68 ya da reçineli muf.' },
          { q: 'Ağır bir avizeyi nasıl asarsın?', a: 'Tavana sabitlenmiş kanca/askıdan, yükü taşıyacak dübel ve vida ile; elektrik kablosu yük taşımaz. Bağlantı klemensle, PE bağlanır.' },
        ] },
      ],
    },
  ],
  quiz: [
    soru(1, '24 m² sınıfta 500 lx isteniyor. Armatür 4000 lm, UF 0,6, MF 0,8. En az kaç armatür gerekir?', `${qN} armatür`, ['3 armatür', '4 armatür', '5 armatür'], `N = 500 × 24 / (4000 × 0,6 × 0,8) = ${fmt((500 * 24) / (4000 * 0.6 * 0.8), 2)} → ${qN}. UF ve MF’yi atlayan 3 bulur ve sınıf karanlık kalır.`),
    soru(0, 'Bir fazlı aydınlatma linyesinde en çok kaç aydınlatma sortisi olur?', '9', ['7', '12', '15'], 'Yönetmelik (m.52) bir fazlı linyede en çok 9 aydınlatma, 7 priz sortisi verir.'),
    soru(3, 'Konut aydınlatmasında bakır için en küçük kesitler hangisidir?', 'Linye 2,5 mm², sorti 1,5 mm²', ['Linye 1,5 mm², sorti 1 mm²', 'Linye 1,5 mm², sorti 1,5 mm²', 'Linye 4 mm², sorti 2,5 mm²'], 'Panodan son buata giden hat linyedir, 2,5 mm². Buattan lambaya ve anahtara inen kısım sortidir, 1,5 mm².'),
    soru(2, 'Yirmi beş LED armatürlü grup her açılışta sigortayı attırıyor, sürekli akım 4 A. En doğru çözüm hangisi?', 'Grubu iki linyeye ya da iki anahtara bölmek', ['Sigortayı 25 A yapmak', 'Sigortayı köprüleyip açmak', 'Linyeyi 1,5 mm²’ye düşürmek'], 'Atmanın sebebi sürücülerin kalkış akımıdır. Aynı anda açılan armatür sayısı azalınca tepe de azalır; kablo korumasız kalmaz.'),
    soru(1, '600 lm’lik lamba 12 m² zemini eşit aydınlatsa ve hiç kayıp olmasa ortalama aydınlık kaç lüks olur?', '50 lx', ['7200 lx', '20 lx', '72 lx'], 'E = Φ / A = 600 / 12 = 50 lx. Lümen ile alan çarpılmaz, bölünür.'),
    soru(3, 'Işık kapatıldığı hâlde LED hafif yanıyor; duyda düşük empedanslı ölçümde 230 V okunuyor. Neden nedir?', 'Anahtar fazı değil nötrü kesiyor', ['Kablolar arası kapasite', 'Lambanın rengi yanlış', 'Dimmerin alt sınırı düşük'], 'Kapasitif kuplajda düşük empedanslı ölçü sıfıra çöker. Değer 230 V kalıyorsa duyda gerçek faz vardır; bağlantı düzeltilir.'),
    soru(0, '24 V, 14,4 W/m şeritten 8 m takılacak. %20 payla en küçük uygun güç kaynağı hangisi?', '150 W', ['60 W', '100 W', '320 W'], `P = 8 × 14,4 = ${fmt(8 * 14.4, 0)} W; %20 payla ${fmt(8 * 14.4 * 1.2, 0)} W → 150 W. 100 W kaynak daha ilk günden aşırı yüktedir.`),
    soru(2, '10 m’lik şeridin uç tarafı sönük ve sarı. Ne yaparsın?', 'İki uçtan ya da ortadan beslersin', ['Güç kaynağını iki katına çıkarırsın', 'Şeridi 12 V tipiyle değiştirirsin', 'Şeridi uçtan kısa devre edersin'], 'Sorun güç değil, şeridin ince yollarındaki gerilim düşümüdür. İki uçtan beslemede en büyük düşüm dörtte bire iner; 12 V’ta düşüm artar.'),
    soru(1, 'Sürekli tip acil armatürün L (sürekli faz) ucu nereden alınır?', 'Aynı bölgenin aydınlatma sigortasından, anahtardan önce', ['Lamba anahtarının çıkışından', 'Komşu dairenin linyesinden', 'Zil trafosunun çıkışından'], 'Anahtardan sonra alınırsa her ışık kapatmada akü boşalır. Başka linyeden alınırsa kendi bölgesindeki kesintiyi görmez.'),
    soru(0, 'IP44 ne demektir?', '1 mm’den büyük cisme ve her yönden sıçrayan suya karşı korumalı', ['Toz geçirmez ve su jetine dayanıklı', 'Parmağa ve damlayan suya karşı korumalı', 'Darbeye dayanıklı ve suya daldırılabilir'], 'İlk 4 ince tel ve küçük cisim, ikinci 4 sıçrayan sudur. Su jeti 5, daldırma 7 ve 8’dir; darbe IK koduyla verilir.'),
    soru(3, '3 m yükseklikteki 60° açılı spot zeminde yaklaşık ne çapta daire aydınlatır?', `${fmt(coneD(60, 3), 1)} m`, [`${fmt(coneD(60, 3) / 2, 1)} m`, `${fmt(2 * 3 * Math.tan(rad(60)), 1)} m`, `${fmt(3 * 2, 1)} m`], `Çap = 2 × 3 × tan 30° = ${fmt(coneD(60, 3), 2)} m. Açının yarısını almayan ${fmt(2 * 3 * Math.tan(rad(60)), 1)} m, 2 ile çarpmayı unutan ${fmt(coneD(60, 3) / 2, 1)} m bulur.`),
    soru(2, 'Metal gövdeli (sınıf I) bir armatürde yeşil-sarı damar için doğru olan hangisi?', 'Armatürün toprak klemensine bağlanır', ['Kesilip bantlanır', 'Nötrle aynı klemense konur', 'Anahtarlı faz olarak kullanılır'], 'Gövdeye kaçak olursa akım PE’den döner ve koruma açar. Sınıf II armatürde PE yalıtılıp kutuda bırakılır.'),
    soru(1, '12 V halojen spotlar LED’e çevrildi, trafo eski kaldı; ışıklar titriyor. En olası neden nedir?', 'Trafonun istediği en az yükün altında kalınması', ['LED’lerin renk sıcaklığının yüksek olması', 'Linye kesitinin 2,5 mm² olması', 'Odanın fazla aydınlık olması'], 'Elektronik halojen trafosu belirli bir en az yük ister. LED’in birkaç watt’ı onu düzgün çalıştırmaz; LED’e uygun kaynak takılır.'),
    soru(3, '9 kg’lık avize nasıl asılır?', 'Tavana sabit kancadan; kablo yük taşımaz', ['Klemensten, kablo bağıyla destekleyerek', 'Alçıpana tek vidayla', 'Kablonun damarlarını bükerek'], 'Kablo ve klemens yük taşımak için yapılmamıştır; zamanla sıyrılır, gövde gerilimli kalabilir. Kanca döşemeye ya da taşıyıcı profile bağlanır.'),
    soru(0, 'Atölyede döner parça ışık altında duruyor gibi görünüyor. Tehlikeyi ne azaltır?', 'Titreşimsiz sürücü ve armatürleri üç faza dağıtmak', ['Daha soğuk renkli lamba takmak', 'Armatürleri tek faza toplamak', 'Işığı kısmak'], 'Titreşen ışık dönen parçayla eş düşünce parça duruyor görünür. Farklı fazlardaki armatürlerin titreşimi birbirini doldurur.'),
    soru(2, 'Yangın mevzuatı için bugün (2027 sonuna kadar) hangi metin uygulanır?', '2007 tarihli yönetmelik; yenisi 1 Ocak 2028’de başlar', ['27 Kasım 2026’da yayımlanan yeni yönetmelik', 'İkisi birden, dileyen istediğini seçer', 'Yalnız armatür üreticisinin kataloğu'], 'Bina Yangın Yönetmeliği 27.11.2026’da yayımlandı, yürürlük tarihi 1 Ocak 2028’dir. O güne kadar 2007 metni geçerlidir.'),
  ],
};
