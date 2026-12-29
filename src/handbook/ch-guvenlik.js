// Elektrikçinin El Kitabı — İş güvenliği ve ilk yardım
import { svg, text, small, arrow, box, dot, mcb, term, wire } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const U0 = 230;
// Vücut direnci senaryoları (el-ayak yolu, kabaca; kişiye, neme, temas yüzeyine göre çok değişir)
const BODY = [
  ['Kuru el, kuru zemin, lastik tabanlı ayakkabı', 5000],
  ['Normal deri, beton zemin', 2000],
  ['Terli el, nemli zemin', 1000],
  ['Islak el, ıslak zemin ya da çıplak ayak', 500],
];
const bodyRows = BODY.map(([d, r]) => {
  const i = (U0 / r) * 1000;
  const zone = i < 10 ? 'Bırakabilir; yine de tehlikeli' : i < 30 ? 'Kasılma, bırakamama riski' : i < 100 ? 'Bırakamaz; uzarsa fibrilasyon riski' : 'Ağır: fibrilasyon ve yanık riski yüksek';
  return [d, `${r} Ω`, `${fmt(i, 0)} mA`, zone];
});
// TT örneği
const RA = 30;
const RB = 10;
const ITT = U0 / (RA + RB);
const UTT = ITT * RA;
const IA_B16 = 5 * 16; // B16 anlık açma için gereken akım (5·In)
const RA_MAX = 50 / 0.03;
// Vücut akımı örneği
const R_EX = 1000;
const I_EX = (U0 / R_EX) * 1000;
const I_EX50 = (50 / R_EX) * 1000;
// Mesafe ve ark enerjisi örneği: ters kare yaklaşımı
const D1 = 30;
const D2 = 60;
const RATIO = (D2 / D1) ** 2;
const RCD_KAT = ITT / 0.03; // arıza akımı, 30 mA RCD anma akımının kaç katı
// Kalp akım katsayısı F (IEC 60479-1): el-ayak yolu F = 1 kabul edilir; etkin akım = F · I
const I_REF = 50;
const PATHS = [
  ['Göğüs – sol el', 1.5],
  ['Göğüs – sağ el', 1.3],
  ['Sol el – ayak(lar); iki el – iki ayak', 1.0],
  ['Sağ el – ayak(lar)', 0.8],
  ['Kalça (oturma yeri) – el', 0.7],
  ['Sol el – sağ el', 0.4],
];
const pathRows = PATHS.map(([d, f]) => [d, fmt(f), `${fmt(I_REF / f, 0)} mA`]);
// Süre-akım eğrileri (mA, ms) — şekil ve hesap aracı aynı eğrileri kullanır (şematik)
const CURVE_B = [[5, 10000], [7, 3000], [10, 1000], [20, 500], [50, 200], [100, 80], [200, 10]];
const CURVE_C1 = [[40, 10000], [50, 1000], [200, 400], [500, 100], [600, 10]];
function onCurve(c, ms) {
  const t = Math.min(Math.max(ms, c.at(-1)[1]), c[0][1]);
  for (let i = 0; i < c.length - 1; i++) {
    const [a1, t1] = c[i];
    const [a2, t2] = c[i + 1];
    if (t <= t1 && t >= t2) return 10 ** (Math.log10(a1) + ((Math.log10(t1) - Math.log10(t)) / (Math.log10(t1) - Math.log10(t2))) * (Math.log10(a2) - Math.log10(a1)));
  }
  return c.at(-1)[0];
}
const acZone = (mA, ms) => (mA < 0.5 ? 1 : mA < onCurve(CURVE_B, ms) ? 2 : mA < onCurve(CURVE_C1, ms) ? 3 : 4);
const ZONE_TXT = ['', 'AC-1: genellikle hissedilmez', 'AC-2: hissedilir, kas seğirmesi; genellikle kalıcı zarar yok', 'AC-3: güçlü kasılma, bırakamama, solunum güçlüğü', 'AC-4: **kalp fibrilasyonu tehlikesi**'];
// 30 mA genel tip RCD'nin en uzun açma süresi (TS EN 61008-1): IΔn'de 300, 2·IΔn'de 150, 5·IΔn'de 40 ms
const rcdMs = (mA) => (mA >= 150 ? 40 : mA >= 60 ? 150 : mA >= 30 ? 300 : null);
// Merdiven açısı: yükseklik/taban 4:1
const LAD_H = 4;
const LAD_B = LAD_H / 4;
const LAD_DEG = (Math.atan(4) * 180) / Math.PI;

// ---------------------------------------------------------------- şekiller
// IEC 60479-1 mantığıyla süre-akım bölgeleri (log-log, şematik)
function figZones() {
  const X = (mA) => 60 + 80 * Math.log10(mA / 0.1);
  const Y = (ms) => 250 - 76.67 * Math.log10(ms / 10);
  const P = (pts) => pts.map(([a, t], i) => `${i ? 'L' : 'M'}${X(a).toFixed(1)} ${Y(t).toFixed(1)}`).join(' ');
  let s = `<rect class="sk-s" x="${X(0.1)}" y="${Y(10000)}" width="${X(10000) - X(0.1)}" height="${Y(10) - Y(10000)}"/>`;
  for (const a of [0.1, 1, 10, 100, 1000, 10000]) s += `<path class="sk-s hb-dash" d="M${X(a)} ${Y(10)} V${Y(10000)}" style="stroke-width:.6"/>` + small(X(a), Y(10) + 13, String(a).replace('.', ','));
  for (const t of [10, 100, 1000, 10000]) s += `<path class="sk-s hb-dash" d="M${X(0.1)} ${Y(t)} H${X(10000)}" style="stroke-width:.6"/>` + small(X(0.1) - 4, Y(t) + 3, String(t), 'end');
  // AC-4 bölgesi dolgusu
  const c1 = CURVE_C1;
  s += `<path class="hb-danger" d="${P(c1)} L${X(10000)} ${Y(10)} L${X(10000)} ${Y(10000)} Z"/>`;
  const b = CURVE_B;
  s += `<path class="hb-zone" d="${P(b)} L${P(c1.slice().reverse()).slice(1)} Z"/>`;
  s += `<path class="sk-s" d="${P([[0.5, 10], [0.5, 10000]])}"/>`;
  s += `<path class="sk-s" d="${P(b)}"/><path class="sk-s" d="${P(c1)}"/>`;
  s += small(X(0.5) + 4, Y(6000), 'a', 'start') + small(X(5) + 5, Y(7000), 'b', 'start') + small(X(40) + 5, Y(7000), 'c1', 'start');
  s += text(X(0.2), Y(150), 'AC-1') + text(X(1.8), Y(150), 'AC-2') + text(X(40), Y(60), 'AC-3') + text(X(2500), Y(300), 'AC-4');
  // RCD noktaları
  s += `<circle class="sk-d" cx="${X(30)}" cy="${Y(300)}" r="3.2"/><circle class="sk-d" cx="${X(150)}" cy="${Y(40)}" r="3.2"/>`;
  s += small(X(30) - 5, Y(300) + 3, '30 mA/300 ms', 'end') + small(X(95), Y(40) + 3, '150 mA/40 ms', 'end');
  s += text((X(0.1) + X(10000)) / 2, 288, 'Vücut akımı (mA, logaritmik)');
  s += `<text x="14" y="${(Y(10) + Y(10000)) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(Y(10) + Y(10000)) / 2})" class="sk-t">Süre (ms)</text>`;
  return svg(s, 480, 296);
}

// Dokunma ve adım gerilimi
function person(x, yFeet, armTo = null, spread = 8) {
  const hip = yFeet - 34;
  const sh = yFeet - 62;
  let s = `<circle class="sk-s" cx="${x}" cy="${yFeet - 72}" r="8"/>`;
  s += `<path class="sk-s" d="M${x} ${yFeet - 64} V${hip} M${x} ${hip} L${x - spread} ${yFeet} M${x} ${hip} L${x + spread} ${yFeet}"/>`;
  s += armTo ? `<path class="sk-s" d="M${x} ${sh} L${armTo[0]} ${armTo[1]}"/><path class="sk-s" d="M${x} ${sh} L${x - 12} ${sh + 22}"/>` : `<path class="sk-s" d="M${x} ${sh} L${x - 12} ${sh + 22} M${x} ${sh} L${x + 12} ${sh + 22}"/>`;
  return s;
}
function figTouchStep() {
  const g = 200;
  let s = `<path class="sk-s" d="M10 ${g} H510"/>`;
  // Sol: arızalı cihaz gövdesi
  s += box(30, 120, 60, 80, 'Cihaz');
  s += `<path class="w-any" style="fill:none" d="M66 146 L54 162 L66 162 L54 180"/>`;
  s += small(60, 194, 'kaçak');
  s += person(150, g, [90, 150], 10);
  s += `<path class="sk-s hb-dash" d="M92 150 H190 M160 ${g - 1} H190"/>`;
  s += arrow(186, 175, 186, 152) + arrow(186, 175, 186, g - 2);
  s += text(194, 179, 'Ud', 'start');
  s += small(110, 234, 'Dokunma gerilimi: el ile ayaklar');
  // Sağ: toprağa akım akıtan nokta ve yüzey potansiyeli
  const ex = 330;
  s += `<path class="sk-s" d="M${ex} ${g} V${g + 18}"/>`;
  s += small(ex - 6, g + 14, 'elektrot', 'end');
  let d = '';
  for (let i = 0; i <= 80; i++) {
    const x = 230 + i * 3.5;
    const v = (80 * 30) / (Math.abs(x - ex) + 30);
    d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(110 - v).toFixed(1)}`;
  }
  s += `<path class="w-any" style="fill:none;stroke-width:1.8" d="${d}"/>`;
  s += small(505, 44, 'toprak yüzeyi potansiyeli', 'end');
  const py = (x) => 110 - (80 * 30) / (Math.abs(x - ex) + 30);
  const f1 = 362;
  const f2 = 398;
  s += person(380, g, null, 18);
  s += `<path class="sk-s hb-dash" d="M${f1} ${g} V${py(f1)} M${f2} ${g} V${py(f2)} M${f1} ${py(f1)} H470 M${f2} ${py(f2)} H470"/>`;
  s += `<circle class="sk-d" cx="${f1}" cy="${py(f1)}" r="2.6"/><circle class="sk-d" cx="${f2}" cy="${py(f2)}" r="2.6"/>`;
  s += text(476, (py(f1) + py(f2)) / 2 + 4, 'Ua', 'start');
  s += small(420, 234, 'Adım gerilimi: iki ayak arası fark');
  return svg(s, 520, 246);
}

// Beş altın kural akışı
function figFiveRules() {
  const R = [
    ['1 Ayır', 'tüm kaynaklar'],
    ['2 Kilitle', 'tekrar kapanmaz'],
    ['3 Doğrula', 'gerilim yok'],
    ['4 Toprakla', 've kısa devre'],
    ['5 Örtü/çit', 'yakın canlılar'],
  ];
  let s = '';
  R.forEach(([a, b], i) => {
    const x = 10 + i * 102;
    s += `<rect class="${i < 3 ? 'hb-zone' : 'hb-fill'}" x="${x}" y="30" width="90" height="56" rx="6"/>`;
    s += box(x, 30, 90, 56);
    s += text(x + 45, 54, a) + small(x + 45, 72, b);
    if (i < 4) s += arrow(x + 90, 58, x + 102, 58);
  });
  s += small(10, 112, 'İşe başlamadan: 1 → 5 sırayla.', 'start');
  s += small(10, 126, 'İş bitince: 5 → 1 ters sırayla, herkes çıktıktan ve sayım yapıldıktan sonra.', 'start');
  s += text(260, 18, 'Gerilimsiz çalışma için beş altın kural');
  return svg(s, 520, 140);
}

// Dene–ölç–dene
function figTestTest() {
  let s = '';
  const P = [
    ['1 DENE', 'bilinen gerilim', 'kaynağında test'],
    ['2 ÖLÇ', 'L-N, L-PE, N-PE', '(üç fazda tüm çiftler)'],
    ['3 DENE', 'aynı bilinen', 'kaynakta tekrar'],
  ];
  P.forEach(([a, b, c], i) => {
    const x = 16 + i * 168;
    s += box(x, 26, 140, 74);
    s += text(x + 70, 46, a) + small(x + 70, 66, b) + small(x + 70, 80, c);
    if (i < 2) s += arrow(x + 140, 63, x + 168, 63);
  });
  // test cihazı
  s += `<rect class="sk-s" x="210" y="120" width="44" height="64" rx="6"/><rect class="hb-fill" x="216" y="128" width="32" height="18"/>`;
  s += small(232, 158, 'iki') + small(232, 168, 'kutuplu');
  s += `<path class="sk-s" d="M220 184 Q205 205 180 210 M244 184 Q262 205 290 210"/>`;
  s += `<path class="sk-s" d="M170 210 H182 M286 210 H298"/>`;
  s += small(232, 228, 'prob uçları (kısa uçlu, parmak korumalı)');
  s += small(410, 140, 'Cihaz 1. ya da 3. adımda', 'middle') + small(410, 152, 'göstermezse ölçüm', 'middle') + small(410, 164, 'GEÇERSİZDİR.', 'middle');
  return svg(s, 520, 240);
}

// Yaklaşma bölgeleri (kavramsal)
function figZonesApproach() {
  const cx = 150;
  const cy = 120;
  let s = `<circle class="hb-fill" cx="${cx}" cy="${cy}" r="100"/><circle class="sk-s hb-dash" cx="${cx}" cy="${cy}" r="100"/>`;
  s += `<circle class="hb-danger" cx="${cx}" cy="${cy}" r="52"/><circle class="sk-s" cx="${cx}" cy="${cy}" r="52"/>`;
  s += `<rect class="sk-s" x="${cx - 20}" y="${cy - 10}" width="40" height="20"/>`;
  s += small(cx, cy + 4, 'canlı');
  s += small(cx, cy - 22, 'tehlike bölgesi');
  s += small(cx, cy - 72, 'yaklaşma bölgesi');
  s += arrow(cx, cy + 10, cx, cy + 52);
  s += small(cx + 6, cy + 36, 'DL', 'start');
  s += arrow(cx + 20, cy, cx + 100, cy);
  s += small(cx + 64, cy - 4, 'DV');
  s += text(270, 50, 'Bölgeler', 'start');
  s += small(270, 70, 'DL: tehlike bölgesi sınırı.', 'start');
  s += small(270, 82, 'İçine girmek canlı çalışmadır.', 'start');
  s += small(270, 102, 'DV: yaklaşma bölgesi sınırı.', 'start');
  s += small(270, 114, 'İçinde yalnız yetkili ya da', 'start');
  s += small(270, 126, 'gözetimli kişi çalışır.', 'start');
  s += small(270, 146, 'Mesafeler gerilim seviyesine', 'start');
  s += small(270, 158, 'göre standartta (TS EN 50110)', 'start');
  s += small(270, 170, 've yönetmelikte verilir.', 'start');
  return svg(s, 460, 236);
}

// Kilitleme: sigortaya asma kilit + etiket
function figLoto() {
  let s = '';
  s += wire('L1', [[80, 20], [80, 50]]);
  s += mcb(80, 50) + text(62, 80, 'Q3', 'end');
  s += wire('L1', [[80, 100], [80, 140]]);
  s += small(80, 152, 'mutfak linyesi');
  // kilitleme aparatı ve kilit
  s += `<path class="sk-s hb-dash" d="M84 74 H118"/><rect class="sk-s" x="118" y="62" width="46" height="24" rx="3"/>`;
  s += small(141, 77, 'aparat');
  s += `<path class="sk-s" d="M164 74 H172"/>`;
  s += `<path class="sk-s" d="M180 68 Q180 54 192 54 Q204 54 204 68"/><rect class="sk-s" x="172" y="68" width="40" height="26" rx="3"/>`;
  s += small(192, 85, 'kilit');
  s += `<path class="sk-s hb-dash" d="M192 94 V108"/>`;
  s += `<path class="sk-s" d="M130 108 H254 V196 H130 Z"/><circle class="sk-s" cx="140" cy="118" r="3"/>`;
  s += text(192, 126, 'TEHLİKE');
  s += small(192, 141, 'AÇMAYIN');
  s += small(192, 156, 'Çalışan: Ad Soyad');
  s += small(192, 170, 'Tarih, saat, tel.');
  s += small(192, 184, 'İş: priz hattı');
  s += small(290, 60, 'Her çalışan kendi kilidini', 'start');
  s += small(290, 74, 'takar; anahtar cebinde', 'start');
  s += small(290, 88, 'durur. Çoklu kilit', 'start');
  s += small(290, 102, 'askısında kilit sayısı =', 'start');
  s += small(290, 116, 'çalışan sayısı.', 'start');
  return svg(s, 460, 206);
}

// Yalnız bir linye sigortası indirildiğinde panoda gerilimli kalan noktalar
function figStillLive() {
  const kesici = (x, y, on) =>
    `<path class="sk-s" d="M${x} ${y} V${y + 14} M${x} ${y + 34} V${y + 48} M${x} ${y + 34} L${on ? x : x - 10} ${y + 15}"/>${dot(x, y + 14)}${dot(x, y + 34)}`;
  const live = (x, y, r = 8) => `<circle class="hb-danger" cx="${x}" cy="${y}" r="${r}"/><circle class="sk-s hb-dash" cx="${x}" cy="${y}" r="${r}"/>`;
  let s = '';
  // gerilimli noktaların vurgusu (iletkenlerin altında)
  s += live(100, 30) + live(100, 98) + live(180, 118) + live(270, 118) + live(360, 118) + live(180, 200) + live(360, 200);
  // besleme ve ana şalter: N solda (70), L sağda (100)
  s += wire('N', [[70, 14], [70, 34]]) + wire('L1', [[100, 14], [100, 34]]);
  s += kesici(70, 34, true) + kesici(100, 34, true) + `<path class="sk-s hb-dash" d="M70 60 H100"/>`;
  s += small(70, 9, 'N') + small(100, 9, 'L');
  s += text(112, 56, 'ana şalter', 'start') + small(112, 69, 'indirilmedi', 'start');
  // L barası ve sigortalar
  s += wire('L1', [[100, 82], [100, 104], [360, 104]]);
  s += dot(180, 104) + dot(270, 104);
  [[180, 'Q1', true], [270, 'Q2', false], [360, 'Q3', true]].forEach(([x, q, on]) => {
    s += wire('L1', [[x, 104], [x, 122]]) + kesici(x, 122, on) + text(x + 12, 150, q, 'start');
    s += wire('L1', [[x, 170], [x, 206]]) + term(x, 210) + small(x + 10, 213, 'L', 'start');
  });
  // N barası ve linyelere giden nötrler
  s += wire('N', [[70, 82], [70, 256], [336, 256]]);
  [180, 270, 360].forEach((x) => {
    s += (x < 360 ? dot(x - 24, 256) : '') + wire('N', [[x - 24, 256], [x - 24, 214]]) + term(x - 24, 210) + small(x - 34, 213, 'N', 'end');
  });
  s += small(74, 268, 'N barası: sökülmez, ayrılmaz; canlı kabul et', 'start');
  s += small(184, 234, 'aydınlatma', 'start') + small(272, 234, 'priz (iş)', 'start') + small(364, 234, 'mutfak', 'start');
  // açıklama
  s += live(404, 24) + small(418, 27, 'hâlâ 230 V', 'start');
  s += small(396, 52, 'Yalnız Q2 indirildi:', 'start') + small(396, 66, 'Q2 çıkışı ölü,', 'start') + small(396, 80, 'Q2 girişi CANLI.', 'start');
  return svg(s, 520, 278);
}

export default {
  sections: [
    // ---------------------------------------------------------------- 1
    {
      id: 'vucut',
      title: 'Elektriğin vücuda etkisi',
      blocks: [
        { p: 'Bu bölüm kitabın en önemli bölümü. Kablo kesitini yanlış seçersen kablo ısınır, sigortayı yanlış seçersen sigorta atar; ama güvenlik kuralını atlarsan bunu geri alamazsın. Elektrikçilikte kazaların büyük çoğunluğu bilgisizlikten değil, **acele ve alışkanlıktan** olur: "Nasılsa sigortayı indirdim", "Bu hat boştur", "Bir dakikalık iş". Bu bölümde önce elektriğin vücuda ne yaptığını, sonra kendini nasıl koruyacağını, en sonda da bir kaza olursa ne yapacağını öğreneceksin.' },
        { h: 'Öldüren gerilim değil, vücuttan geçen akımdır' },
        { p: 'Vücudun bir direnç gibi davranır. Bir elinle faza, ayağınla toprağa (ya da diğer elinle nötre) dokunduğunda, aradaki gerilim vücudundan bir akım geçirir: **I = U / R**. Zarar veren bu akımdır; büyüklüğü, süresi ve izlediği yol (özellikle kalpten geçip geçmediği) sonucu belirler. Gerilim ise bu akımı itecek "basınçtır": 230 V\'ta kuru deriden bile tehlikeli akım geçebilir.' },
        { p: 'Vücut direnci sabit değildir. Deri kuruyken binlerce ohm olabilir; terli, ıslak ya da yaralı deride, büyük temas yüzeyinde (avuç içiyle kavrama) ve yüksek gerilimde çok düşer. İç organların direnci düşüktür; asıl direnci deri ve temas noktaları oluşturur. Bu yüzden aynı 230 V, kuru bir kışın sadece "çarpıp geçebilir", yaz günü terli elle ya da ıslak zeminde öldürücü olabilir.' },
        { formula: 'I<sub>vücut</sub> = U<sub>dokunma</sub> / (R<sub>vücut</sub> + R<sub>ayakkabı</sub> + R<sub>zemin</sub>)', where: 'Ayakkabı ve zemin direnci seri eklenir: yalıtkan taban ve yalıtkan halı seni bu yüzden korur.' },
        { table: { head: ['Durum (el-ayak yolu)', 'Toplam direnç (yaklaşık)', '230 V\'ta akım', 'Beklenen etki'], rows: bodyRows } },
        { p: 'Tablodaki dirençler yalnızca fikir vermek içindir; gerçek değer kişiden kişiye ve andan ana değişir. Çıkarılacak ders şu: **230 V her koşulda öldürebilir.** "Ben çok çarpıldım bir şey olmadı" diyen ustalar, o gün kuru zeminde ve kalın tabanlı ayakkabıyla şanslı oldukları için yaşıyor.' },
        { h: 'Akım eşikleri' },
        { p: 'Uluslararası çalışmalar (IEC 60479 serisi) 50 Hz alternatif akımın insan üzerindeki etkisini eşiklerle özetler. Değerler ortalama yetişkin ve el-ayak yolu içindir; çocuklar, kalp hastaları ve kalpten geçen yollar için daha düşük akımlar tehlikelidir.' },
        {
          table: {
            head: ['Akım (50 Hz, yaklaşık)', 'Etki', 'Sahadaki anlamı'],
            rows: [
              ['~0,5 mA', 'Algılama eşiği: hafif karıncalanma', 'Kaçak akım ölçerken "elim karıncalanıyor" diyen müşteri ciddiye alınır'],
              ['1–5 mA', 'Rahatsız edici, ağrılı', 'Refleksle irkilme: merdivenden düşme riski asıl tehlike'],
              ['~10 mA', 'Bırakamama eşiği: kaslar kasılır, el iletkeni kavrar', 'Kavrayan el kendi isteğiyle açılamaz; süre uzar'],
              ['20–30 mA', 'Solunum kaslarında kasılma, nefes alamama', 'Kişisel koruma amaçlı RCD 30 mA seçilir'],
              ['~50 mA ve üstü (≥1 s)', 'Ventriküler fibrilasyon riski: kalp düzensiz titrer, pompalama durur', 'Dakikalar içinde müdahale (kalp masajı, OED) hayat kurtarır'],
              ['Birkaç yüz mA ve üstü', 'Fibrilasyon kısa sürede bile olası; ağır iç yanıklar', 'Kısa süreli temas bile ölümcül olabilir'],
              ['Amperler', 'Derin doku yanığı, kalp durması, organ hasarı', 'Giriş-çıkış yaraları küçük görünse de içeride hasar büyüktür'],
            ],
          },
        },
        { h: 'Süre neden bu kadar önemli?' },
        { p: 'Kalbin her atımında, kasın yeniden kasılmaya hazırlandığı kısa ve hassas bir an vardır. Akım bu ana denk gelirse kalp ritmi bozulur ve fibrilasyon başlar. Temas süresi uzadıkça bu ana denk gelme olasılığı artar. Bu yüzden eşikler hem akıma hem süreye bağlıdır: 50 mA bir saniyede tehlikeliyken, birkaç on milisaniyede kesilen daha büyük bir akım çoğu zaman fibrilasyon yapmaz. Kaçak akım rölesinin (RCD) mantığı tam olarak budur: akımı tamamen engellemez, ama **çok kısa sürede keser.**' },
        { fig: figZones(), caption: 'Süre-akım bölgeleri (IEC 60479-1 mantığıyla, **şematik**; eğriler yaklaşık çizilmiştir). AC-1: genellikle algılanmaz. AC-2: algılanır, kasılma olabilir, genellikle zararsız. AC-3: kas kasılması, solunum güçlüğü, geri dönebilen ritim bozuklukları. AC-4: fibrilasyon riski. Noktalar 30 mA RCD\'nin tipik açma sınırları (anma akımında ≤300 ms, 5 katında ≤40 ms): RCD akımı AC-4\'e girmeden keser.' },
        { h: 'Akımın yolu: aynı akım her yolda aynı tehlikede değil' },
        { p: 'Akımın kalbe düşen payı izlediği yola bağlıdır. IEC 60479-1 bunu **kalp akım katsayısı** (F) ile verir: sol el-ayak yolu 1 sayılır, diğer yollar buna göre ölçeklenir. En kötüsü göğüsten ele giden yoldur; dar bir yerde panoya göğsünü dayayıp çalışmak bu yüzden çok tehlikelidir.' },
        { table: { head: ['Akım yolu', 'F (yaklaşık)', `Sol el-ayak yolundaki ${I_REF} mA kadar tehlikeli olan akım`], rows: pathRows } },
        { box: 'note', title: 'Tek elle çalış', text: 'El-el yolunun katsayısı küçüktür ama kendisi güvenli değildir: iki elle iki ayrı kutbu tuttuğunda ayakkabının ve halının koruması devreden çıkar, bırakamazsan süre uzar. Diğer eli cepte ya da arkada tutma alışkanlığı bu yolu baştan kapatır.' },
        {
          calc: {
            title: 'Vücut akımı, akım yolu ve RCD',
            inputs: [
              { k: 'u', label: 'Dokunma gerilimi', unit: 'V', v: 230 },
              { k: 'r', label: 'Toplam direnç (vücut + ayakkabı + zemin)', unit: 'Ω', v: 1000 },
              { k: 'f', label: 'Akım yolu', v: 1, options: [[1, 'Sol el – ayak'], [0.8, 'Sağ el – ayak'], [0.4, 'El – el'], [1.5, 'Göğüs – sol el']] },
              { k: 'k', label: 'Koruma', v: 'rcd', options: [['rcd', '30 mA RCD var'], ['yok', 'RCD yok']] },
            ],
            out: ({ u, r, f, k }) => {
              if (!(u > 0) || !(r > 0)) return 'Gerilim ve direnç sıfırdan büyük olmalı.';
              const i = (u / r) * 1000;
              const ie = i * f;
              const tR = k === 'rcd' ? rcdMs(i) : null;
              const z = acZone(ie, tR ?? 10000);
              const sure =
                k !== 'rcd' ? 'RCD yok: akım, temas bitene kadar sürer (hesapta 10 s alındı).'
                : tR ? `30 mA RCD en geç **${tR} ms** içinde açar.`
                : 'Bu akım 30 mA\'in altında: RCD açmak zorunda değil, akım sürer (hesapta 10 s alındı).';
              return `Vücut akımı **${fmt(i, i < 10 ? 1 : 0)} mA**, yola göre etkin değeri **${fmt(ie, ie < 10 ? 1 : 0)} mA**. ${sure}\nBölge (yaklaşık): ${ZONE_TXT[z]}.${z === 4 && tR ? ' RCD bile kesin güvence değildir: asıl koruma gerilimsiz çalışmaktır.' : ''}\nEğitim amaçlı yaklaşık hesaptır; deneme için kullanılmaz.`;
            },
          },
        },
        { example: { title: 'Vücuttan geçen akım', q: `Terli elle faza dokunan, nemli beton zeminde duran bir kişinin toplam direncini ${R_EX} Ω kabul et. 230 V\'ta ve 50 V\'ta vücut akımı ne olur?`, given: [`U = 230 V ve 50 V`, `R = ${R_EX} Ω`], steps: [`I = U / R = 230 / ${R_EX} = ${fmt(I_EX / 1000, 3)} A = **${fmt(I_EX, 0)} mA**.`, `Bu değer bırakamama eşiğinin (~10 mA) çok üstünde, fibrilasyon bölgesinde. Kesilmezse ölümcül olabilir.`, `50 V\'ta: I = 50 / ${R_EX} = ${fmt(I_EX50, 0)} mA. Hâlâ bırakamama eşiğinin üstünde ama kısa sürede kesilirse genellikle hayatta kalınır. Bu yüzden normal koşullarda 50 V AC "sürekli dayanılabilir dokunma gerilimi sınırı" olarak kabul edilir; ıslak yerlerde daha düşük sınırlar uygulanır.`], result: `230 V\'ta yaklaşık ${fmt(I_EX, 0)} mA; koruma cihazı devreyi milisaniyeler içinde açmazsa hayati tehlike vardır.` } },
        { h: 'Doğru akım ve diğer etkiler' },
        { p: 'Doğru akım (DC) aynı değerdeki alternatif akımdan biraz daha az "kasıcı" etkiye sahiptir; bırakamama eşiği belirgin değildir ama yüksek DC gerilimler (güneş paneli dizileri, akü bankaları, elektrikli araç bataryaları) ark açısından çok daha tehlikelidir: DC arkı kendiliğinden sönmez. Ayrıca elektrik çarpmasının **ikincil etkileri** sık görülür: irkilip merdivenden düşme, elini çekerken kesici alete çarpma, kas kasılmasıyla kemik kırılması. Bu yüzden düşük akımlı "hafif çarpma" bile yüksekte tehlikelidir.' },
        { box: 'warn', title: 'Çarpıldıktan sonra', text: 'Elektrik çarpan kişi kendini iyi hissetse bile doktora gitmeli. Kalp ritim bozukluğu saatler sonra ortaya çıkabilir; iç yanıklar dışarıdan görünmez. "Bir şeyim yok" deyip işe devam etmek sık yapılan ve bazen ölümcül sonuçlanan bir hatadır.' },
        { box: 'mistake', text: '"Düşük akımlı hat, tehlikesi yok" düşüncesi. Bir aydınlatma linyesi 10 A sigortayla korunur; seni öldürmek için gereken akım bunun yaklaşık binde beşi kadardır. Sigorta seni korumaz; sigorta **kabloyu** korur. Seni koruyan RCD, topraklama ve kendi çalışma disiplinindir.' },
      ],
    },
    // ---------------------------------------------------------------- 2
    {
      id: 'dokunma-adim',
      title: 'Dokunma ve adım gerilimi',
      blocks: [
        { p: 'Kazaların çoğu çıplak bir faz iletkenine doğrudan dokunarak değil, **normalde gerilimsiz olması gereken** bir yüzeye dokunarak olur: çamaşır makinesinin kasası, metal bir armatür, pano kapağı, ıslak bir boru. Bu metal kısımlar bir arıza sonucu gerilim kazanırsa, onlara dokunan kişi ile toprak arasında bir gerilim oluşur. Buna **dokunma gerilimi** denir.' },
        { h: 'Doğrudan ve dolaylı temas' },
        { list: ['**Doğrudan temas (temel koruma):** Normalde gerilimli olan bir kısma dokunmak (soyulmuş kablo ucu, kapağı açık klemens). Korunma: yalıtım, kapak, muhafaza, erişilmez yerleştirme; ek koruma olarak 30 mA RCD.', '**Dolaylı temas (hata koruması):** Arıza sonucu gerilimlenen açıktaki iletken kısma dokunmak. Korunma: koruma iletkeni (PE) ile topraklama ve arızada otomatik kesme (sigorta ya da RCD), çift yalıtım (sınıf II), eşpotansiyel bağlantı.'] },
        { fig: figTouchStep(), caption: 'Solda: gövdesine kaçak olan cihaza dokunan kişinin eli ile ayakları arasındaki **dokunma gerilimi** (Ud). Sağda: toprağa akım akıtan bir noktanın çevresinde yüzey potansiyeli uzaklıkla azalır; iki ayak arasındaki fark **adım gerilimi**dir (Ua). Adımlar ne kadar açıksa fark o kadar büyüktür.' },
        { h: 'Dokunma gerilimi nasıl oluşur?' },
        { p: 'Bir cihazın içinde faz iletkeni gövdeye değdiğinde, akım gövdeden PE iletkenine, oradan topraklamaya ya da (TN sistemde) trafonun yıldız noktasına döner. Bu akım PE iletkeninde ve topraklama direncinde bir gerilim düşümü yaratır; gövde artık sıfır volt değildir. Topraklama iyi ve koruma cihazı doğru seçilmişse, arıza akımı büyük olur ve sigorta ya da RCD devreyi hemen açar: gövdedeki gerilim kısa sürer. PE kopuksa ya da topraklama kötüyse, gövde faz gerilimine yakın bir değerde **kalıcı olarak** gerilimli kalır ve ilk dokunan çarpılır.' },
        { example: { title: 'TT sistemde dokunma gerilimi', q: `TT sistemli bir bahçe evinde topraklama direnci R<sub>A</sub> = ${RA} Ω, trafonun işletme topraklaması R<sub>B</sub> = ${RB} Ω. Bir pompanın gövdesine faz kaçıyor. Hat B16 sigortalı, RCD yok. Arıza akımı, gövdedeki dokunma gerilimi nedir? Sigorta açar mı?`, given: [`U₀ = ${U0} V`, `R<sub>A</sub> = ${RA} Ω, R<sub>B</sub> = ${RB} Ω`, 'B16 anlık açma: 5 × 16 A'], steps: [`Arıza akımı yaklaşık I<sub>f</sub> = U₀ / (R<sub>A</sub> + R<sub>B</sub>) = ${U0} / ${RA + RB} = **${fmt(ITT, 2)} A** (iletken dirençleri ihmal).`, `Gövde gerilimi: U<sub>d</sub> = I<sub>f</sub> · R<sub>A</sub> = ${fmt(ITT, 2)} · ${RA} = **${fmt(UTT, 1)} V**.`, `B16 sigortanın anlık açması için yaklaşık ${IA_B16} A gerekir. ${fmt(ITT, 2)} A ile sigorta ya hiç açmaz ya da çok uzun sürede açar (bu akım anma akımının altında bile).`, `Sonuç: pompa gövdesi saatlerce ~${fmt(UTT, 0)} V\'ta kalır. Çözüm 30 mA RCD: ${fmt(ITT, 2)} A kaçak, RCD\'nin anma akımının yaklaşık ${fmt(RCD_KAT, 0)} katı; RCD en geç 40 ms içinde açar (TT\'de 230 V son devrede istenen süre 0,2 s). TT\'de RCD koşulu R<sub>A</sub> · I<sub>Δn</sub> ≤ 50 V, yani 30 mA için kâğıt üstünde R<sub>A</sub> ≤ ${fmt(RA_MAX, 0)} Ω. Pratikte bu kadar yüksek direnç mevsimle oynar; çok daha düşüğü hedeflenir (bkz. **Topraklama ve eşpotansiyel**).`], result: `Dokunma gerilimi ~${fmt(UTT, 0)} V; sigorta korumaz, RCD şarttır.` } },
        { box: 'mistake', title: 'Toprağı nötre köprülemek', text: 'Prizde toprak yok diye priz içinde nötr ile toprak klemensini birleştirmek ("sıfırlama") **yapma**. Nötr koparsa ya da birisi priz kutbunu ters bağlarsa, cihaz gövdesi doğrudan faz gerilimine çıkar. Toprak yoksa doğru çözüm koruma iletkeni çekmek ve RCD takmaktır (bkz. **Topraklama ve eşpotansiyel** bölümü).' },
        { h: 'Adım gerilimi' },
        { p: 'Toprağa büyük akım aktığında (yere düşen bir hat iletkeni, yıldırım, arızalı bir topraklama elektrodu), akımın girdiği noktanın çevresinde toprak yüzeyinin potansiyeli merkezden uzaklaştıkça düşer. Bu bölgede yürüyen birinin iki ayağı farklı potansiyellerde durur ve akım bir ayaktan girip diğerinden çıkar. Akım kalpten geçmese de bacak kaslarındaki kasılma kişiyi yere düşürür; düşen kişi artık el ve ayakla çok daha büyük bir gerilim farkını kapsar.' },
        { steps: ['Yere düşmüş bir iletken görürsen **yaklaşma**; en az birkaç on metre uzakta kal, çevredekileri uzaklaştır. Telin sessiz ve kıvılcımsız olması enerjisiz olduğunu göstermez.', 'Elektrik arıza hattını (**186**) ve can tehlikesi varsa **112**\'yi ara.', 'Zaten bölgenin içindeysen koşma; **ayaklarını birleştirip küçük adımlarla** (topukla parmak ucu neredeyse değerek) ya da iki ayak birlikte zıplayarak uzaklaş.', 'Aracın üstüne tel düştüyse yangın yoksa araçta kal. Çıkman gerekiyorsa aynı anda hem araca hem yere dokunmadan, iki ayağın bitişik atla ve küçük adımlarla uzaklaş.'] },
        { box: 'life', text: 'Büyükbaş hayvanların ön ve arka ayakları arası uzundur; aynı arızada insandan çok daha büyük adım gerilimine girerler. Ahır, sağımhane ve tarla tesislerinde topraklama ve eşpotansiyele bu yüzden özen gösterilir.' },
        { h: 'Eşpotansiyel: aynı potansiyelde durmak' },
        { p: 'Dokunma geriliminin panzehiri, dokunulabilecek tüm metal kısımları birbirine bağlayıp **aynı potansiyele** getirmektir. Banyoda su borusu, kalorifer tesisatı ve metal küvetin birbirine bağlanmasının nedeni budur: bir arıza olsa bile hepsi birlikte yükselir, aralarında fark (dolayısıyla akım) oluşmaz. Ana eşpotansiyel barası bina girişindeki tüm metal boruları, temel topraklamasını ve PE barasını birleştirir. Ayrıntılar **Topraklama ve eşpotansiyel** bölümünde.' },
        { table: { head: ['Koruma önlemi', 'Neye karşı', 'Sahada nasıl kontrol edersin'], rows: [
          ['Yalıtım, kapak, muhafaza', 'Doğrudan temas', 'Klemens kapakları takılı mı, buatlar kapalı mı, parmak giremeyecek mi (IP2X)'],
          ['PE iletkeni + otomatik kesme', 'Dolaylı temas', 'PE sürekliliği ölçümü, çevrim empedansı ölçümü'],
          ['30 mA RCD (ek koruma)', 'Doğrudan ve dolaylı temasta son savunma', 'Test butonu + RCD test cihazıyla açma süresi'],
          ['Eşpotansiyel bağlantı', 'Metal kısımlar arası fark', 'Bağlantıların varlığı ve düşük direnç ölçümü'],
          ['Çift yalıtım (sınıf II)', 'Dolaylı temas (PE gerekmez)', 'Cihaz etiketinde iç içe iki kare işareti'],
          ['Çok düşük gerilim (SELV)', 'Her iki tür temas', 'Güvenlik transformatörü, 12–24 V çıkış, toprağa bağlanmayan devre'],
        ] } },
        { box: 'tip', text: 'Bir müşteri "musluğa dokununca karıncalanıyor" derse bunu acil kabul et. Genellikle bir cihazda kaçak ve kopuk/kötü bir PE ya da eksik eşpotansiyel vardır. İlk iş ilgili linyeleri kapat, sonra yalıtım ve PE sürekliliği ölçümleriyle arızayı bul (bkz. **Arıza bulma ve onarım**).' },
      ],
    },
    // ---------------------------------------------------------------- 3
    {
      id: 'ark',
      title: 'Ark ve ark parlaması',
      blocks: [
        { p: 'Ark, havanın iyonlaşarak iletken hâle geldiği ve akımın iki iletken arasından "boşluğun içinden" aktığı durumdur. Pano içinde bir tornavida iki bara arasına düştüğünde, yanlış kademede bir multimetre ile şebekeye dokunulduğunda, gevşek bir bağlantı açılıp kapandığında ark oluşur. Kısa devre akımı büyük olan yerlerde (ana pano, sayaç girişi, trafo çıkışı) arkın açığa çıkardığı enerji çok büyüktür ve buna **ark parlaması** (arc flash) denir.' },
        { h: 'Ark parlaması neler yapar?' },
        { list: ['**Isı:** Ark kolonunun sıcaklığı birkaç bin dereceden on binlerce dereceye çıkabilir. Bakır buharlaşır; buharlaşan bakır hacmini binlerce kat büyütür.', '**Yanık:** Ark ısısı ışınımla yayılır; çıplak deride saniyenin küçük bir kesrinde ikinci derece yanık oluşabilir. Sentetik giysi (polyester, naylon) erir ve deriye yapışarak yanığı derinleştirir.', '**Işık:** Yoğun morötesi ve görünür ışık gözü yakar (kaynak yanığı gibi), kalıcı görme hasarı yapabilir.', '**Basınç dalgası (ark patlaması):** Pano kapağını fırlatabilir, kişiyi geriye savurur, kulak zarını patlatabilir.', '**Erimiş metal ve şarapnel:** Ergimiş bakır damlaları ve parçalanan malzeme fırlar.', '**Zehirli duman:** Yanan yalıtım ve buharlaşan metal solunum yolunu tahriş eder.'] },
        { p: 'Ark enerjisi kabaca kısa devre akımı, arkın sürmesi ve arka olan uzaklıkla belirlenir. Uzaklık en etkili savunmadır: açık havada ışınım enerjisi yaklaşık uzaklığın karesiyle azalır.' },
        { example: { title: 'Uzaklığın etkisi', q: `Ark noktasına ${D1} cm uzaklıkta yüzüne gelen ışınım enerjisini E kabul et. Bir adım geri çekilip ${D2} cm\'ye gelirsen enerji yaklaşık ne olur? (Açık alan, ters kare yaklaşımı)`, given: [`d₁ = ${D1} cm`, `d₂ = ${D2} cm`], steps: [`Işınım enerjisi ~ 1 / d² ile azalır.`, `Oran: (d₂ / d₁)² = (${D2} / ${D1})² = ${fmt(RATIO, 0)}.`, `Yeni enerji ≈ E / ${fmt(RATIO, 0)}. Pano içinde (kutu içi ark) enerji öne doğru yönlendiği için azalma daha yavaş olabilir; yine de her santimetre önemlidir.`], result: `Mesafeyi iki katına çıkarmak gelen enerjiyi yaklaşık ${fmt(RATIO, 0)}\'te 1\'e indirir. Pano açarken kapağın yanında dur, önüne değil.` } },
        { h: 'Ark nerede tehlikelidir?' },
        { p: 'Konut tali panosunda (sigorta kutusu) kısa devre akımı genellikle birkaç yüz amper ile birkaç bin amper arasındadır; ana dağıtım panosunda, sayaç öncesinde ve trafo yakınında on binlerce ampere çıkabilir. Kısa devre akımı büyüdükçe ve koruma cihazının açma süresi uzadıkça ark enerjisi artar. Sayaç öncesi (mühürlü bölüm) ve bina ana panosu ark açısından en tehlikeli yerlerdir; buralarda iş yalnız yetkili ve donanımlı kişilerce, mümkünse gerilimsiz yapılır.' },
        { h: 'Arkı önlemek için' },
        { steps: ['Gerilim altında çalışma; ark tehlikesinin neredeyse tamamı canlı çalışmadan gelir. Beş altın kuralı uygula.', 'Ölçüm yapacaksan ölçü aletinin CAT sınıfı yeri karşılamalı (bkz. **El aletleri ve ölçü aletleri**). Multimetre akım kademesindeyken prize sokulan problar klasik ark kazasıdır.', 'Pano içinde yalıtımlı (1000 V VDE işaretli) alet kullan; metal saatini, yüzüğünü, zincirini çıkar.', 'Baralar arasına alet ya da vida düşmesine karşı altına örtü ser; gevşek parçaları cebe değil mıknatıslı kaba koy.', 'Bağlantıları doğru torkla sık: gevşek bağlantı zamanla ısınır, kararır ve ark yapar.', 'Panoyu kapalı tutarak açma-kapama yap; anahtar/kesici manevrası sırasında kapağın yanında dur, yüzünü çevir.'] },
        { box: 'warn', title: 'Giysin de koruma donanımıdır', text: 'Elektrik işinde sentetik (polyester, naylon, polar) üst giyme. Ark ısısında erir ve deriye yapışır. %100 pamuklu kalın giysi en azından erimez; risk değerlendirmesi gerektiriyorsa **ark korumalı** (ark dayanımı belirtilmiş) iş giysisi giyilir.' },
        { box: 'life', text: 'Ark gözü yaktığında acı hemen değil, birkaç saat sonra başlar (kum batıyormuş gibi, sulanma, ışığa hassasiyet). Kaynakçıların "göz alması" dediği durumun aynısıdır. Ark gören kişinin gözü mutlaka göz doktoruna gösterilmeli.' },
        { box: 'mistake', text: 'Sigortayı "dene bakalım tutuyor mu" diye kısa devre olan hatta tekrar tekrar kaldırmak. Her kaldırışta panonun içinde ve arıza noktasında yeni bir ark oluşur, kontaklar yıpranır ve arıza noktası ısınarak yangına dönebilir. Sigorta kısa devreden attıysa önce arızayı bul.' },
      ],
    },
    // ---------------------------------------------------------------- 4
    {
      id: 'bes-kural',
      title: 'Beş altın kural',
      blocks: [
        { p: 'Avrupa ve Türkiye\'de elektrik işletme standardı (TS EN 50110-1) ile mesleki eğitimlerin ortak dili **beş altın kural**dır. Bu kurallar gerilimsiz çalışmanın bir reçetesidir: sırasıyla ve **eksiksiz** uygulanır. Konutta bir priz değiştirirken de, bir fabrikada motor bağlarken de mantık aynıdır; yalnız ölçek değişir.' },
        { fig: figFiveRules(), caption: 'Beş altın kural sırası. İlk üç adım her işte zorunludur; dördüncü ve beşinci adımın gerekliliği tesisin türüne ve risk değerlendirmesine göre belirlenir (alçak gerilim konut tesisatında topraklama-kısa devre genellikle uygulanmaz, ama yakındaki canlı kısımlar mutlaka örtülür).' },
        { h: '1. Ayır (tüm kaynaklardan)' },
        { p: 'Çalışacağın devreyi besleyen **bütün** kaynakları aç. "Bütün" kelimesinin altını çiz: bir devre birden fazla yerden beslenebilir.' },
        { steps: ['Proje ya da pano etiketinden çalışılacak devreyi bul; etiket yoksa tahmin etme, ölçerek doğrula.', 'İlgili sigortayı (MCB) ya da şalteri aç. Pano ana şalterini açmak daha güvenlidir ama tüm evi karanlıkta bırakır; karar risk değerlendirmesine göre verilir.', 'Diğer kaynakları düşün: jeneratör, UPS, güneş paneli inverteri, ikinci bir pano, vavien hattında başka bir linye, ortak nötr, kondansatör grupları.', 'Nötrü de ayırmak gerekiyorsa (TT sistem, iki kutuplu çalışma) iki kutuplu sigorta ya da şalter kullanılır. Tek kutuplu sigortada nötr açılmaz; nötr iletkenini **canlı kabul et**.'] },
        { box: 'warn', title: 'Nötr de tehlikelidir', text: 'Yük altındaki bir devrede nötrü sökersen, nötrün bir ucu yük üzerinden faza bağlı kalır ve açık uçta faz gerilimi görülür. Ortak nötr kullanan iki linyeden yalnız birini kapattığında, nötrden diğer linyenin akımı geçmeye devam eder. Nötr hiçbir zaman "boş" değildir.' },
        { h: '2. Tekrar kapanmaya karşı kilitle' },
        { p: 'Ayırdığın cihazı birisinin (müşteri, başka bir usta, otomatik kumanda) yeniden kapatmasını engelle. Kilitleme mekanik olmalı; bir kâğıda "dokunma" yazmak tek başına yeterli değildir.' },
        { steps: ['Sigortanın ya da şalterin üzerine uygun kilitleme aparatı tak ve kişisel asma kilidini as.', 'Kilidin anahtarı yalnız sende kalır; yedek anahtar kullanılıyorsa kontrollü yerde durur.', 'Kilidin üzerine "TEHLİKE – AÇMAYIN" etiketini, adın, tarihin ve telefonunla birlikte as.', 'Kilitleme aparatın yoksa en azından sigortayı çıkar (vidalı/bıçaklı sigortalarda buşonu cebine koy) ya da pano kapağını kilitle; ev sahibine ne yaptığını söyle.', 'Uzaktan kumandalı (kontaktörlü, otomasyonlu) devrelerde kumanda devresini de kes; yalnız "durdur" butonuna basmak ayırma değildir.'] },
        { h: '3. Gerilim olmadığını doğrula' },
        { p: 'Çalışma yerinde, **iki kutuplu gerilim test cihazıyla**, tüm iletkenler arasında gerilim olmadığını ölç. Faz kalemi bu iş için kullanılmaz. Doğrulama "dene-ölç-dene" yöntemiyle yapılır (bir sonraki kısım).' },
        { list: ['Tek fazda: L-N, L-PE, N-PE.', 'Üç fazda: L1-L2, L2-L3, L1-L3, her faz-N, her faz-PE, N-PE.', 'Ölçüm, çalışacağın noktada yapılır; panoda ölçmek yetmez (yanlış linye, ters bağlı kablo, başka kaynak olabilir).', 'Kabloyu kesmeden önce ayrıca kablo tanımlama (kablo bulucu) ile doğru kablo olduğunu teyit et; özellikle bina içinde çok sayıda kablo yan yanaysa.'] },
        { h: '4. Toprakla ve kısa devre et' },
        { p: 'Yüksek gerilim tesislerinde ve uzun havai hatlarda, ayrılmış iletkenler önce toprağa, sonra birbirine bağlanır. Böylece yanlışlıkla gerilim gelirse (yanlış manevra, indüksiyon, yıldırım, geri besleme) sigorta ya da kesici anında açar ve çalışan iletkenlerin potansiyeli toprakta kalır. Topraklama-kısa devre takımı önce **toprak ucuna**, sonra yalıtkan çubukla iletkenlere bağlanır; sökülürken ters sıra izlenir.' },
        { p: 'Alçak gerilim konut ve ticari tesislerde bu adım çoğu zaman uygulanmaz; ancak uzun kablolar, büyük kondansatörler (kompanzasyon panosu), paralel beslemeler ya da indüksiyon riski varsa alçak gerilimde de topraklama-kısa devre takımı kullanılır. Kompanzasyon kondansatörlerinin deşarj olması için üreticinin belirttiği süreyi bekle ve deşarjı ölçerek doğrula.' },
        { h: '5. Yakındaki gerilimli kısımlara karşı örtü ya da çit' },
        { p: 'Çalıştığın devre gerilimsiz olsa bile yanında canlı kalan baralar, klemensler ve kablolar vardır (örneğin aynı panodaki diğer sigortalar). Bunlara yanlışlıkla dokunmayı önlemek için yalıtkan örtü, yalıtkan levha, bariyer ya da uyarı şeridi kullan.' },
        { steps: ['Panoda yalnız çalıştığın sigortayı kapattıysan, diğer sigortaların giriş baralarını yalıtkan örtüyle kapat.', 'Sayaç çıkış klemensleri ve ana şalter giriş uçları canlıdır; kapakları yerinde kalsın.', 'Çalışma alanını şeritle çevir, yabancıların (özellikle çocukların) yaklaşmasını engelle.', 'Örtüler iş boyunca yerinde kalır; iş bitip pano toparlanınca, **enerji verilmeden önce** ve ters sıranın ilk adımı olarak kaldırılır.'] },
        { h: 'Kapatsan da canlı kalan yerler' },
        { p: 'Panodaki kazaların önemli bölümü "sigortayı indirdim" dedikten sonra, sigortanın **öbür ucuna** ya da komşu kısma dokunmakla olur. Bir sigortayı indirmek yalnız onun çıkışındaki fazı ayırır. Aşağıdaki şekilde daireler içindeki noktaların hepsi hâlâ 230 V\'tadır.' },
        { fig: figStillLive(), caption: 'Tek kutuplu Q2 indirildi. Ölü olan yalnız Q2\'nin çıkışındaki faz iletkenidir. Q2\'nin giriş ucu, L barası, Q1 ve Q3 devreleri gerilimlidir; nötr hiçbir yerde ayrılmamıştır. Pano içine elini sokacaksan ana şalteri indir; o zaman da ana şalterin **giriş** uçları canlı kalır.' },
        { table: { head: ['Ne yaptın', 'Neresi hâlâ gerilimli', 'Ne yaparsın'], rows: [
          ['Yalnız bir linye sigortasını indirdin', 'Sigortanın giriş ucu, tarak bara, komşu sigortalar, ortak nötr', 'Pano içinde çalışacaksan ana şalteri indir; değilse kapağı kapat, iş yerinde ölç'],
          ['Ana şalteri indirdin', 'Ana şalterin giriş uçları ve sayaçtan gelen kablo', 'Giriş klemens kapağını sökme; oraya dokunman gerekiyorsa sayaç tarafının kesilmesi yetkili işidir'],
          ['Lambayı duvardaki anahtardan kapattın', 'Anahtarın faz ucu; anahtar nötrdeyse duyun kendisi', 'Duvar anahtarı ayırma cihazı değildir: linye sigortasını indir'],
          ['UPS\'i olan panoda şebekeyi kestin', 'UPS çıkışı ve oradan beslenen bütün prizler', 'UPS\'i kapat, çıkışını ayır, prizde ölç'],
          ['Güneş paneli tesisatında inverteri kapattın', 'Gündüz panel dizisinin DC uçları (paneller ışıkta hep gerilim üretir)', 'FV eğitimi olmadan açma; bkz. **Özel yerler ve sistemler**'],
          ['Jeneratörlü binada şebeke kesildi', 'Jeneratör devreye girince bütün hatlar', 'Transfer şalterini kilitle ya da jeneratörün otomatiğini devre dışı bırak'],
          ['Kompanzasyon panosunu kestin', 'Kondansatör uçları (boşalma direnciyle dakikalar sürer)', 'Etiketteki süreyi bekle, uçlar arasında ölç'],
          ['Frekans çeviricinin beslemesini kestin', 'DC ara devre', 'Cihazın üstündeki bekleme süresine uy, DC uçlarını ölç'],
          ['Motoru "stop" ile durdurdun', 'Kontaktörün giriş uçları, kumanda devresi', 'Güç şalterini aç ve kilitle; ayrı beslenen kumandayı da kes'],
        ] } },
        { box: 'warn', title: 'Eski tesisatta renge güvenme', text: 'Eski evlerde nötr siyah, toprak kırmızı ya da bütün teller aynı renk olabilir; biri "tel bitmiş" diye maviyle faz çekmiş olabilir. Renk yalnız bir ipucudur, kararı ölçüm verir. Şüpheli iletkeni ölçene kadar faz kabul et.' },
        { h: 'İşin sonunda: ters sıra' },
        { steps: ['Aletleri ve malzemeyi topla; pano içinde unutulan alet, vida, kablo parçası kalmadığını kontrol et.', 'Herkesin çalışma alanından çıktığını ve hazır olduğunu teyit et.', 'Örtüleri kaldır, topraklama-kısa devre takımını sök (varsa).', 'Kilidini ve etiketini **yalnız sen** sök. Başkasının kilidini asla sökme.', 'Enerjiyi ver; devreyi ve RCD\'yi test et, müşteriye bilgi ver.'] },
        { checklist: { id: 'guvenlik-enerji-verme', title: 'Enerjiyi geri vermeden önce', items: [
          'Alet, vida, kablo parçası sayıldı; pano içinde unutulan bir şey yok',
          'Bütün klemensler sıkıldı, tek tek çekilerek denendi',
          'Açıkta iletken yok; buat, priz ve pano kapakları yerinde',
          'PE sürekliliği ve yalıtım direnci ölçüldü',
          'Kısa devre takımı ve örtüler kaldırıldı',
          'Çalışan herkes uzakta ve enerjinin verileceğini biliyor',
          'Kilit ve etiketi, takan kişi kendisi söktü',
          'Fişli ısıtıcılar ve makineler kapalı konumda',
          'Enerji verildi; gerilim, kutup yönü ve RCD test butonu denendi',
        ] } },
        { box: 'mistake', title: 'Kuralları atlamak', text: 'En sık görülen kaza senaryosu: usta sigortayı kapatır (1), kilitlemez (2 yok), ölçmez (3 yok) çünkü "o sigortaydı". Sigorta etiketleri yanlıştır ya da müşteri "ışık gitti" diye sigortayı kaldırır. Beş kuraldan birini atlamak, diğer dördünü de anlamsız kılabilir.' },
      ],
    },
    // ---------------------------------------------------------------- 5
    {
      id: 'loto',
      title: 'Kilitle-etiketle ve gerilim yokluğu kontrolü',
      blocks: [
        { p: '**Kilitle-etiketle** (LOTO: *lockout-tagout*) beş altın kuralın ikinci adımının sistemli hâlidir. Fabrikalarda yazılı bir prosedürdür; konutta ise küçük bir kilitleme seti ile uygulanır. Amacı, enerjinin çalışan kişinin bilgisi ve kontrolü dışında geri gelmesini fiziksel olarak imkânsız kılmaktır.' },
        { fig: figLoto(), caption: 'Otomatik sigortaya takılan kilitleme aparatı, kişisel asma kilit ve bilgi etiketi. Etiket uyarır; kilit engeller. İkisi birlikte kullanılır.' },
        { h: 'Kilitleme seti: ne bulundurmalısın?' },
        { table: { head: ['Malzeme', 'Ne işe yarar', 'Not'], rows: [
          ['Kişisel asma kilit', 'Ayırma cihazını kilitler', 'Yalıtkan gövdeli, tek anahtarlı, üzerinde adın; her çalışanın kendi kilidi'],
          ['MCB kilitleme aparatı', 'Sigortanın kolunu açık konumda tutar', 'Farklı kol tipleri için birkaç model bulundur'],
          ['Kalıplı şalter (kompakt) kilidi', 'Büyük şalter kolunu kilitler', 'Kol boyutuna uygun seçilir'],
          ['Çoklu kilit askısı', 'Bir noktaya birden çok kilit asılmasını sağlar', 'Son kilit sökülmeden enerji verilemez'],
          ['Uyarı etiketleri', 'Kimin, neden, ne zaman kilitlediğini bildirir', 'Silinmeyen kalemle doldurulur'],
          ['Fiş kilidi kutusu', 'Fişli cihazın prize takılmasını engeller', 'Atölye makinelerinde kullanışlı'],
          ['Pano kapak kilidi / bariyer', 'Panoya erişimi kısıtlar', 'Sigorta kilitlenemiyorsa alternatif'],
        ] } },
        { h: 'Kilitle-etiketle iş sırası' },
        { steps: ['**Hazırlık:** İşi, etkilenecek devreleri ve tüm enerji kaynaklarını belirle (elektrik, ama gerekiyorsa basınçlı hava, hidrolik, yay, yerçekimi ile hareket eden parçalar da).', '**Bilgilendirme:** Etkilenecek kişilere (ev sahibi, işletme sorumlusu, diğer ustalar) enerjinin kesileceğini söyle.', '**Durdurma:** Makine çalışıyorsa önce normal yoldan durdur.', '**Ayırma:** Ayırıcıyı, sigortayı ya da şalteri aç.', '**Kilitleme ve etiketleme:** Kilidini ve etiketini tak. Ekipte birden fazla kişi varsa herkes kendi kilidini çoklu askıya asar.', '**Depolanmış enerjiyi boşalt:** Kondansatörler, UPS aküleri, frekans çevirici ara devresi; üretici bekleme süresine uy.', '**Doğrula:** Dene-ölç-dene yöntemiyle gerilim yokluğunu kontrol et; makinelerde ayrıca "çalıştır" butonuna basıp çalışmadığını gör, sonra butonu tekrar kapalı konuma getir.', '**Çalış.**', '**Geri dönüş:** Alanı topla, herkes uzaklaşsın, kilitler sahipleri tarafından sökülsün, enerji verilsin, çalışma test edilsin.'] },
        { box: 'tip', text: 'Konut işlerinde kilitleme aparatın yanında değilse sigortanın koluna kalın bir bant sar ve üzerine "ÇALIŞMA VAR – AÇMA" yaz, pano kapağını kapatıp ev sahibine açıkça söyle. Bu tam bir kilitleme değildir; risk artar, o yüzden 3. kuralı (ölçme) **asla** atlama ve her yeniden çalışmaya başladığında tekrar ölç.' },
        { h: 'Gerilim yokluğu kontrolü: dene-ölç-dene' },
        { p: 'Gerilim test cihazın arızalıysa, pili bitmişse ya da bir probu kopuksa "0 V" gösterir ve sen devreyi boş sanarsın. Bu en tehlikeli yanılgıdır: ölçü aleti "gerilim yok" derken aslında "ben ölçemiyorum" diyordur. Bunu önlemenin yolu üç adımlı yöntemdir.' },
        { fig: figTestTest(), caption: 'Dene-ölç-dene (test-ölç-test): test cihazını önce bilinen bir canlı kaynakta (canlı bir priz ya da gerilim kaynağı/test adaptörü) dene, sonra devreyi ölç, sonra yine bilinen kaynakta dene. İlk ve son deneme başarılıysa ortadaki "gerilim yok" sonucu güvenilirdir.' },
        { steps: ['**Dene:** Test cihazını bilinen canlı bir noktada (yakındaki enerjili priz, panoda canlı kalan bir linye, ya da cihazın kendi test kaynağı) çalıştır; doğru gerilimi gösterdiğini gör.', '**Ölç:** Çalışma noktasında tüm iletken çiftleri arasında ölçüm yap. Probları iletkenin **metal** kısmına sağlam değdir (vernikli vida başına ya da klemens plastiğine değil).', '**Dene:** Ölçümden sonra cihazı yine bilinen kaynakta dene. Ölçüm sırasında bozulmadığını böylece kanıtlarsın.', 'Sonucu yüksek sesle söyle ya da yaz: "L-N sıfır, L-PE sıfır, N-PE sıfır." Ekipte başka biri varsa onun da görmesini sağla.'] },
        { box: 'mistake', text: 'Gerilim yokluğunu yalnız "ışık yanmıyor" ya da "prizde cihaz çalışmıyor" diye kabul etmek. Lamba yanık olabilir, anahtar nötrü kesiyor olabilir (yanlış bağlanmış) ve faz hâlâ duy içinde bekliyor olabilir.' },
        { box: 'warn', title: 'Ölçüm yerinde dikkat', text: 'Ölçüm yaparken tek elle çalış, ayaklarını kuru ve yalıtkan zemine bas, problara parmak koruma halkasının gerisinden tut. İki kutuplu test cihazının probları kısa açık uçlu (4 mm\'den uzun olmayan) uç koruyucuyla kullanılmalıdır: uzun çıplak uç iki klemensi aynı anda değip ark yapabilir.' },
      ],
    },
    // ---------------------------------------------------------------- 6
    {
      id: 'kkd',
      title: 'Kişisel koruyucu donanım ve çalışma ortamı',
      blocks: [
        { p: 'Kişisel koruyucu donanım (KKD) **son savunma hattıdır**. Önce tehlikeyi ortadan kaldırırsın (gerilimsiz çalışma), sonra mühendislik önlemi alırsın (örtü, bariyer), sonra yöntem (izin, prosedür), en son KKD giyersin. KKD bir kazayı önlemez; kazanın sonucunu hafifletir. Yine de doğru seçilmiş eldiven, gözlük ve ayakkabı, bir hata anında seni hayatta tutan şeydir.' },
        { table: { head: ['Donanım', 'Koruduğu tehlike', 'Seçim ve kullanım notu'], rows: [
          ['Yalıtkan eldiven (TS EN 60903)', 'Elektrik çarpması', 'Sınıfı çalışma gerilimine göre; altına pamuklu iç eldiven, üstüne gerekiyorsa deri koruyucu eldiven'],
          ['Ark korumalı yüz siperi / başlık', 'Ark ısısı, ışık, sıçrayan metal', 'Ark dayanımı belirtilmiş; altına koruyucu gözlük takılır'],
          ['Koruyucu gözlük (yan korumalı)', 'Kıvılcım, toz, kopan tel, matkap talaşı', 'Her işte; delme ve kırma işinde mutlaka'],
          ['Ark korumalı iş giysisi', 'Ark ısısı, alev', 'Ark dayanımı (cal/cm²) etiketli; uzun kollu ve kapalı yaka'],
          ['Yalıtkan baret (elektrik işine uygun)', 'Darbe ve baş üstü temas', 'Metal parçasız, elektrik yalıtımı belirtilmiş model'],
          ['İş ayakkabısı (yalıtkan tabanlı)', 'Düşen cisim, çivi, toprağa akım yolu', 'Metal burun yerine kompozit burun tercih edilir; elektrik yalıtımlı ayakkabı ayrı bir sınıftır'],
          ['Yalıtkan aletler (1000 V, VDE/IEC 60900)', 'Kazara canlı kısma temas', 'Çift üçgen işareti ve 1000 V yazısı; yalıtımı çatlak alet atılır'],
          ['Kulak koruyucu', 'Kırıcı-delici gürültüsü', 'Beton kırarken ve uzun süreli delmede'],
          ['Toz maskesi (FFP2/FFP3)', 'Beton ve alçı tozu', 'Kanal açarken; kuru kesimde silika tozu akciğere zararlıdır'],
        ] } },
        { h: 'Yalıtkan eldiven sınıfları' },
        { p: 'Yalıtkan eldivenler (TS EN 60903 / IEC 60903) en yüksek kullanma gerilimine göre sınıflanır. Alçak gerilim (230/400 V) işler için sınıf 00 ya da sınıf 0 yeterlidir; eldivenin manşetinde sınıfı ve renk kodlu etiketi bulunur.' },
        { table: { head: ['Sınıf', 'En yüksek kullanma gerilimi (AC, etkin)', 'Tipik kullanım'], rows: [
          ['00', '500 V', 'Alçak gerilim, ince ve hassas iş'],
          ['0', '1 000 V', 'Alçak gerilim pano işleri'],
          ['1', '7 500 V', 'Orta gerilim (yetkili personel)'],
          ['2', '17 000 V', 'Orta gerilim (yetkili personel)'],
          ['3', '26 500 V', 'Orta gerilim (yetkili personel)'],
          ['4', '36 000 V', 'Orta gerilim (yetkili personel)'],
        ] } },
        { steps: ['Her kullanımdan önce eldiveni **hava testi** ile kontrol et: manşetten rulo yaparak içindeki havayı parmaklara doğru sıkıştır; şişen parmakta delik, çatlak, ince yer var mı bak ve dinle.', 'Kesik, çizik, renk değişimi, yapışkanlık, sertleşme varsa eldiveni kullanma.', 'Eldiveni güneş ışığından, yağdan ve sivri aletlerden uzak, katlamadan, kendi çantasında sakla.', 'Periyodik elektriksel test (dielektrik test) tarihini manşetteki etiketten takip et; süre için üreticinin ve yürürlükteki mevzuatın güncel hükmüne uy.'] },
        { h: 'Yalıtkan aletler' },
        { p: 'Pano içinde ve klemens başında kullandığın tornavida, pense, yan keski ve kargaburun **1000 V yalıtımlı** olmalı. Bu aletlerde yalıtım, sapın üzerine sıkıca kalıplanmış iki renkli (genellikle dış kırmızı, iç sarı) katmandır; dış katman aşınıp iç renk göründüğünde alet değiştirilir. "Yalıtımlı görünen" sıradan saplı alet ile 1000 V test edilmiş alet aynı şey değildir: test edilmiş alette **çift üçgen** sembolü ve 1000 V yazısı bulunur.' },
        { box: 'mistake', text: 'Yalıtımı bozuk tornavidanın sapına izole bant sarıp kullanmaya devam etmek. Bant yalıtım dayanımı sağlamaz, ısıyla kayar ve sahte bir güven verir. Yalıtımı hasarlı alet hemen atılır.' },
        { checklist: { id: 'guvenlik-kkd-canta', title: 'Çantada olması gereken güvenlik takımı', items: [
          'İki kutuplu gerilim test cihazı, pili ve yedeği',
          'Kilitleme aparatı, asma kilit, etiket ve silinmez kalem',
          'Yalıtkan eldiven (sınıf 00 ya da 0), hava testi yapılmış, test tarihi geçmemiş',
          'Yan korumalı gözlük',
          'Kafa lambası',
          'Yalıtkan örtü ve sabitleme mandalı',
          'FFP2/FFP3 toz maskesi, kulak koruyucu',
          'RCD\'li seyyar uzatma ya da ara priz',
          'Küçük ilk yardım seti',
        ] } },
        { h: 'Çalışma ortamı: zemin, merdiven, nem' },
        { list: ['**Yalıtkan halı (paspas):** Pano önünde lastik esaslı, gerilim sınıfı belirtilmiş yalıtkan halı, ayak-toprak yolunun direncini büyütür. Islak, delik ya da tozlu halı korumaz.', '**Merdiven:** Elektrik işinde **metal merdiven kullanma**. Ahşap ya da cam elyafı (fiberglas) merdiven seç. Merdivenin ayakları kaymaz, açılma emniyeti takılı olmalı; en üst iki basamağa çıkma.', '**Islak ortam:** Islak zeminde, banyoda, bodrumda, bahçede çalışırken vücut direnci düşer. Zemini kurula, yalıtkan halı ser, uzatma kablosu ve el aletini RCD\'li prizden besle; şantiye ve dış mekânda taşınabilir RCD kullan.', '**Aydınlatma:** Sigortayı kapattığında ışık da gider; kafa lambası ya da şarjlı projektör bulundur. Karanlıkta yanlış klemense dokunma riski büyüktür.', '**Dar ve sıcak yerler:** Asma tavan, çatı arası, tesisat şaftı; havasızlık ve sıcak dikkat dağıtır. Mola ver, su iç, yalnız çalışma.', '**Takı ve kişisel eşya:** Yüzük, saat, metal kordon, zincir; hem iletkendir hem de ark anında kısa devre köprüsü olur. İşe başlamadan çıkar.'] },
        { box: 'tip', text: 'Takım çantanda her zaman: iki kutuplu test cihazı (ve pilleri), kafa lambası, kilitleme aparatı + asma kilit + etiket, yalıtkan eldiven, koruyucu gözlük, birkaç parça yalıtkan örtü. Bu küçük set işlerin %90\'ında yeter ve sana karar verme anında "nasılsa yok" bahanesini bırakmaz.' },
        { h: 'Merdiven kurma ve yüksekte çalışma' },
        { p: 'Elektrikçilerin ağır yaralanmalarının büyük bir bölümü akımdan değil, düşmekten olur: küçük bir çarpılma merdivenin üstünde bütün dengeyi bozar. Lamba montajı "iki dakikalık iş" diye sandalyeyle yapılmaz.' },
        { steps: [
          `Dayama merdiveni yaklaşık ${fmt(LAD_DEG, 0)}° kur: dayandığı nokta ${LAD_H} m yüksekteyse ayağı duvardan ${fmt(LAD_B, 0)} m açık olur (dörtte bir kuralı).`,
          'Dayama merdivenin üst ucu çıkacağın yerden yaklaşık 1 m yukarı taşsın ve bağlansın; ayakları düz ve kuru zemine bassın.',
          'A tipi merdiveni **tam aç**, emniyet kilidini tak. Kapalıyken duvara dayayıp çıkma.',
          'Üç nokta kuralı: çıkıp inerken iki ayak bir el ya da iki el bir ayak hep temasta. Aleti elinde değil, kemer çantasında taşı.',
          'Gövden iki yan dikmenin arasında kalsın; uzanmak yerine in, merdiveni taşı.',
          'Kapı önünde çalışıyorsan kapıyı kilitle ya da biri beklesin.',
          'Uzun süreli ya da iki elle yapılacak iş için merdiven değil, korkuluklu platform ya da iskele kullan.',
        ] },
        { h: 'Duvarı delmeden önce' },
        { p: 'Canlı kabloyu matkapla delmek hem çarpılma hem ark hem de sonradan çıkan yangın demektir. Kablonun nereden geçtiğini tahmin etmek için eski ustaların kuralını kullan: hatlar buatlardan **dik** iner, buatlar arasında **yatay** gider. Prizin, anahtarın ve buatın tam altı-üstü ile aynı hizasındaki yatay şerit yasak bölgedir. Ama eski evlerde çapraz döşenmiş hat da çıkar; kurala değil dedektöre güven.' },
        { steps: [
          'Duvardaki bütün priz, anahtar ve buatları bul; aralarındaki dik ve yatay hatları kurşun kalemle işaretle.',
          'Kablo/metal dedektörüyle hem yatay hem dikey tara. Gerilim modu yalnız **enerjili** kabloyu bulur; bu yüzden önce enerji varken gerilim, sonra metal modunda tara. Islak duvar ve alüminyum folyo yanıltır.',
          'Delinecek bölgeden geçebilecek linyeleri kapat ve kilitle.',
          'Matkabı çift yalıtımlı seç, RCD\'li prizden besle, derinlik durdurucusunu ayarla: dübel boyu artı 5–10 mm yeter.',
          'Matkap metalde kayarsa, kıvılcım çıkarsa ya da sigorta atarsa **dur**. Deliği kapatıp geçme: sıyrılmış kablo aylar sonra yanar. Duvarı aç, kabloyu gör, gerekiyorsa buat koyarak onar.',
        ] },
        { box: 'warn', text: 'Uzatma kablosu makarasını tam açmadan yüksek akımla (ısıtıcı, kırıcı) kullanma: sarılı kablo bobin gibi ısınır, yalıtımı erir. Makaranın üzerindeki "sarılıyken" ve "açıkken" güç değerlerine uy.' },
      ],
    },
    // ---------------------------------------------------------------- 7
    {
      id: 'is-plani',
      title: 'Çalışma izni, iş planı ve mevzuat',
      blocks: [
        { p: 'İyi bir iş, aletler çantadan çıkmadan önce başlar. Büyük işletmelerde bu **çalışma izni** (iş izni) formuyla yazılı yapılır; küçük işlerde bile ustanın kafasında aynı soruların cevabı olmalıdır: Ne yapacağım? Hangi enerjiyi keseceğim? Kim etkilenecek? Bir şey ters giderse ne yapacağım?' },
        { h: 'Çalışma izninde neler bulunur?' },
        { list: ['İşin tanımı ve yeri (pano, linye, cihaz).', 'Ayrılacak enerji kaynakları ve ayırma noktaları.', 'Kilitleme noktaları ve kilitleri takan kişiler.', 'Gerilim yokluğu kontrolünü yapan kişi ve sonucu.', 'Gerekli KKD ve aletler.', 'Yakındaki canlı kısımlar ve alınan önlem (örtü/çit).', 'Çalışma süresi, sorumlu kişi, acil durumda aranacak numaralar.', 'İş bitiminde enerji verme onayı ve imzalar.'] },
        { h: 'İş planı: küçük işte bile' },
        { steps: ['**Keşif:** Panoyu, etiketleri, sistem tipini (TN-S, TN-C-S, TT) ve ana şalterin yerini öğren. Müşteriye kritik cihazları (buzdolabı, kombi, modem, tıbbi cihaz) sor.', '**Risk değerlendirmesi:** Islak yer mi, yüksekte mi, dar mı? Çocuk, yaşlı, evcil hayvan var mı? Yakında canlı kalacak kısım var mı?', '**Malzeme ve alet hazırlığı:** Doğru kesitte kablo, uygun sigorta, klemensler; test cihazı çalışıyor mu?', '**Enerji kesme planı:** Hangi sigortalar, ne kadar süre? Müşteriyi bilgilendir.', '**Uygulama:** Beş altın kural, sonra iş.', '**Test ve teslim:** Ölçümler (bkz. **Ölçüm, test ve devreye alma**), etiketleme, müşteriye açıklama.'] },
        { h: 'Canlı kısımlara yakın çalışma' },
        { p: 'Bazen her şeyi gerilimsiz yapamazsın: bir panoda tek linyeyi kapatırsın, diğerleri canlıdır. Standartlar (TS EN 50110-1 ve ilgili yönetmelikler) canlı kısmın çevresinde iki sınır tanımlar: içine girmenin **canlı çalışma** sayıldığı *tehlike bölgesi* ve onun dışında, yalnız yetkili ya da gözetim altındaki kişinin girebileceği *yaklaşma bölgesi*. Bu mesafeler gerilim seviyesine göre değişir; alçak gerilimde çok küçük olsa da kavram aynıdır: vücudun, aletin ya da taşıdığın uzun bir malzemenin bu sınırı aşmaması gerekir.' },
        { fig: figZonesApproach(), caption: 'Canlı bir kısmın çevresindeki tehlike bölgesi (DL) ve yaklaşma bölgesi (DV) kavramı. Sayısal değerler gerilim seviyesine göre standartta ve yönetmelikte verilir; burada yalnız kavram gösterilmiştir.' },
        { list: ['Alçak gerilimde tehlike bölgesine girmek pratikte "çıplak canlı kısma dokunabilecek kadar yaklaşmak" demektir: kapağı açık bir panoda elini baraların arasına sokmak gibi.', 'Canlı çalışma (gerilim altında çalışma) ayrı eğitim, özel alet ve yazılı yöntem gerektirir; çırak ve kalfanın işi değildir. Bu kitap canlı çalışmayı öğretmez.', 'Havai hat yakınında iskele, vinç, uzun profil, alüminyum merdiven taşırken yaklaşma mesafesi en çok ihlal edilen kuraldır. Dağıtım şirketine danış; gerekirse hattın enerjisini kestir.'] },
        { box: 'warn', title: 'Sayaç öncesi ve dağıtım şirketi tesisleri', text: 'Sayaç öncesi bağlantılar, mühürlü kutular, kolon hattı başlangıcı ve dağıtım şirketine ait tesisler yetkisiz kişilerce açılmaz. Bu bölümlere müdahale gerektiğinde dağıtım şirketine başvurulur; iş, yetkili kişilerce yapılır.' },
        { h: 'Mevzuatın genel çerçevesi' },
        { p: 'Türkiye\'de iş sağlığı ve güvenliğinin temel yasası **6331 sayılı İş Sağlığı ve Güvenliği Kanunu**dur. Kanun, işverene risk değerlendirmesi yapma, çalışanı eğitme, uygun KKD sağlama ve iş kazalarını bildirme gibi yükümlülükler getirir; çalışana da eğitimlere katılma, KKD\'yi doğru kullanma ve ciddi tehlikeyi bildirme sorumluluğu verir. Kanuna bağlı yönetmelikler (risk değerlendirmesi, KKD kullanımı, iş ekipmanları, yapı işleri vb.) ve elektrik tesislerine özgü yönetmelikler (Elektrik İç Tesisleri Yönetmeliği, Elektrik Tesislerinde Topraklamalar Yönetmeliği, Elektrik Kuvvetli Akım Tesisleri Yönetmeliği) ayrıntıları belirler.' },
        { list: ['Belirli madde numaraları, süreler ve sınırlar zaman içinde değişir; uygulamada **yürürlükteki yönetmeliğin güncel sürümünü** kontrol et.', 'Elektrik işinde mesleki yeterlilik ve yetki belgesi gereklidir; hangi işi hangi belgeyle yapabileceğin **Mevzuat, meslek ve iş yönetimi** bölümünde anlatılır.', 'Bir iş kazası olduğunda ilk yardım ve acil çağrıdan sonra işveren olayı kolluğa hemen, SGK\'ya kazadan sonraki **3 iş günü** içinde bildirir (süreyi yürürlükteki metinden doğrula). "Hafif" diye saklanan çarpılma, sonradan çıkan rahatsızlıkta hakkını kaybettirir.'] },
        { h: 'Kazadan ders: hangi kural kırıldı?' },
        { p: 'Aşağıdaki olaylar sahada tekrar tekrar anlatılan tipik kazalardır. Her satırda önce sen düşün: hangi adım atlandı?' },
        { table: { head: ['Olay', 'Atlanan adım', 'Doğrusu'], rows: [
          ['Avizeyi duvar anahtarından kapatıp duyu söktü; anahtar nötrdeydi, duydan çarpıldı', 'Ayırma ve ölçme', 'Linye sigortasını indir, duyda L-N, L-PE, N-PE ölç'],
          ['Panoda "mutfak" yazan sigortayı indirdi; ada tezgâhının prizi başka linyedenmiş', 'Çalışma noktasında ölçme', 'Etikete değil ölçüme güven; ölçüm panoda değil prizde yapılır'],
          ['Usta tavandayken ev sahibi "elektrik gitti" diye sigortayı kaldırdı', 'Kilitleme', 'Kilit ve etiket tak, ev sahibine işe başlamadan söyle'],
          ['Buatta nötr klemensini açtı, uzaktaki prizde çalışan ısıtıcı yüzünden çarpıldı', 'Nötrü canlı saymama', 'Önce bütün linyeyi ayır; nötrü yük altında asla açma'],
          ['Kompanzasyon panosunu kesti, hemen kondansatör ucuna dokundu', 'Depolanmış enerjiyi boşaltma', 'Etiketteki süreyi bekle, uçlar arasında ölç'],
          ['Alüminyum merdiveni taşırken havai hatta değdirdi', 'Yakındaki gerilimli kısım', 'Metal merdiven kullanma; uzun malzemeyi yatay ve iki kişi taşı, hatta yaklaşma mesafesini koru'],
          ['Çarpılan arkadaşını kolundan tutup çekmek istedi, ikisi de yaralandı', 'Kurtarmada enerji kesme', 'Önce enerjiyi kes; kesemiyorsan kuru yalıtkan cisimle ayır'],
        ] } },
        { h: 'İşe başlamadan önce kontrol listesi' },
        { checklist: { id: 'guvenlik-is-oncesi', title: 'İşe başlamadan önce', items: [
          'İşi ve etkilenecek devreleri biliyorum; proje ve pano etiketine bakıldı',
          'Müşteri bilgilendirildi; tıbbi cihaz, buzdolabı, bilgisayar soruldu',
          'Tüm kaynaklar belirlendi: jeneratör, UPS, FV, ikinci besleme',
          'Ayırma yapıldı; kilit ve etiket takıldı',
          'DENE: test cihazı bilinen kaynakta denendi',
          'ÖLÇ: çalışma noktasında bütün iletken çiftleri ölçüldü',
          'DENE: test cihazı yeniden denendi',
          'Yakındaki canlı kısımlar örtüldü',
          'Gözlük, ayakkabı, gerekiyorsa eldiven ve yüz siperi giyildi',
          'Takılar çıkarıldı; yalıtımlı aletlere bakıldı',
          'Merdiven ahşap/fiberglas, zemin kuru, ışık yeterli',
          'Telefon şarjlı, açık adres biliniyor, en yakın OED\'nin yeri soruldu',
        ] } },
        { box: 'tip', text: 'Bu listeyi her işte baştan işaretle; ezberden "yaptım" deme. Pilotlar her uçuştan önce kontrol listesi okur; bunu acemi oldukları için değil, deneyimin dikkatsizliği beslediğini bildikleri için yaparlar.' },
      ],
    },
    // ---------------------------------------------------------------- 8
    {
      id: 'ilk-yardim',
      title: 'Kaza anında ve ilk yardım',
      blocks: [
        { p: 'Elektrik kazasında ilk dakikalar belirleyicidir. Ama en sık yapılan hata da ilk saniyede olur: kurtarıcı panikle kazazedeye dokunur ve **ikinci kazazede** olur. Sıralama her zaman aynıdır: **önce kendi güvenliğin, sonra enerji, sonra kazazede.**' },
        { h: 'Olay yerinde ilk adımlar' },
        { steps: ['**Dur ve bak.** Kazazede hâlâ iletkenle temas ediyor mu? Zemin ıslak mı? Yerde kopmuş kablo var mı? Kendini tehlikeye atma.', '**Enerjiyi kes.** Sigortayı, ana şalteri ya da fişi çek. Panonun yerini biliyorsan oraya koş; bilmiyorsan çevredekilere yüksek sesle "sigortayı kapatın" de.', '**Enerji kesilemiyorsa kurtarma:** Kuru, yalıtkan bir zeminde dur (kuru tahta, lastik paspas, kalın karton). Kuru tahta sopa, plastik boru, kuru ip ya da kalın kuru bez gibi yalıtkan bir cisimle kazazedeyi iletkenden ayır ya da iletkeni ondan uzaklaştır. Çıplak elle, metal ya da ıslak cisimle **asla** dokunma.', '**Yüksek gerilim (havai hat, trafo, orta gerilim) kazası:** Yaklaşma. Enerjinin kesildiği dağıtım şirketi tarafından teyit edilene kadar alana girilmez; yalıtkan sopa yüksek gerilimde koruma sağlamaz.', '**112\'yi ara.** Adresi, olayın elektrik çarpması olduğunu, kazazedenin bilinç ve solunum durumunu söyle. Telefonu hoparlöre al; görevli seni yönlendirecek.', '**Otomatik eksternal defibrilatör (OED)** iste: AVM, havaalanı, okul, spor salonu, fabrikalarda bulunur. Birini OED almaya gönder.'] },
        { box: 'example', title: '112\'ye ne söylersin?', text: '"Elektrik çarpması var. Adres: … mahallesi, … sokak, numara …, bodrum kat, giriş arka kapıdan. Bir kişi, kırk yaşlarında, **bilinci kapalı, normal nefes almıyor**. Elektriği kestik. Kalp masajına başlıyoruz. Beni arayabileceğiniz numara …" Telefonu **görevli kapat demeden kapatma**. Birini de ambulansı karşılamaya gönder.' },
        { h: 'Temel yaşam desteği (yetişkin)' },
        { p: 'Aşağıdaki adımlar Avrupa ve Türkiye\'de öğretilen yaygın temel yaşam desteği sırasıdır. Bu bir el kitabıdır, eğitimin yerini tutmaz: **sertifikalı ilk yardım eğitimi al** ve belgeni güncel tut. Kılavuzlar zaman zaman güncellenir; eğitiminde öğrendiğin güncel sıraya uy.' },
        { steps: ['**Bilinç kontrolü:** Omuzlarından hafifçe sarsarak yüksek sesle "İyi misiniz?" diye sor.', '**Hava yolunu aç:** Cevap yoksa sırtüstü yatır; bir elini alnına koyup başı geriye it, diğer elin iki parmağıyla çeneyi kaldır.', '**Solunum kontrolü (en fazla 10 saniye):** Bak-dinle-hisset: göğüs hareketi, nefes sesi, yanağında nefes. Arada bir "hırıltılı, düzensiz soluk" (agonal solunum) **normal solunum değildir**.', '**Normal solunum yoksa:** 112 aranmadıysa hemen arat, OED istet ve kalp masajına başla.', '**Kalp masajı:** Elinin topuğunu göğüs kemiğinin alt yarısına (göğsün ortasına) koy, diğer elini üstüne kenetle, kollar dik. Göğsü yaklaşık **5–6 cm** bastır, dakikada **100–120** hızla, her basıdan sonra göğsün tamamen geri gelmesine izin ver.', '**30:2:** 30 bası, ardından eğitimliysen ve istekliysen 2 kurtarma soluğu (baş geri-çene yukarı, burnu kapat, yaklaşık 1 saniyelik normal bir soluk). Kurtarma soluğu veremiyorsan **kesintisiz kalp masajı** yap.', '**OED gelince:** Cihazı aç ve sesli komutlara uy. Pedleri çıplak, kuru göğse resimdeki gibi yapıştır (sağ köprücük kemiğinin altı ve sol koltuk altının altı). Cihaz analiz yaparken ve şok verirken kimse kazazedeye dokunmasın. Şoktan hemen sonra kalp masajına devam et.', '**Bırakma:** Sağlık ekibi devralana, kazazede normal nefes almaya başlayana ya da sen tamamen tükenene kadar sürdür. Yanında biri varsa her 2 dakikada bir değişin; yorgun kurtarıcının basısı yetersizleşir.'] },
        { table: { head: ['Durum', 'Yap', 'Yapma'], rows: [
          ['Bilinç açık, nefes alıyor', 'Yanında kal, sakinleştir, hekime götür; yanıkları soğut', '"Bir şeyim yok" demesine kanıp işe devam ettirme'],
          ['Bilinç kapalı, normal nefes alıyor', 'Derlenme (yan) pozisyonu, nefesi sürekli izle, 112', 'Su içirme, yüzüne su çarpma'],
          ['Bilinç kapalı, nefes yok/agonal', '112, OED, kalp masajı 30:2', 'Nabız aramakla vakit kaybetme'],
          ['Yüksekten düştü', 'Boyun-omurga yaralanmasını düşün, gereksiz kımıldatma; yaşam desteği gerekiyorsa öncelik odur', 'Oturtmaya, kaldırmaya çalışma'],
          ['Yanık', 'Akan serin suyla soğut, temiz örtüyle kapat', 'Buz, diş macunu, yoğurt, yağ sürme; yapışmış giysiyi koparma'],
        ] } },
        { h: 'Elektrik yanığında ilk yardım' },
        { p: 'Elektrik yanığı yüzeyde küçük görünür ama akımın vücuttan geçtiği yol boyunca derin dokuları (kas, damar, sinir) yakmış olabilir. Genellikle bir **giriş** (dokunulan el) ve bir **çıkış** (ayak, diğer el) yarası vardır. Ark yanığı ise ısı yanığı gibidir ve geniş alanı etkileyebilir.' },
        { steps: ['Önce enerjinin kesildiğinden emin ol.', 'Yanık bölgeyi **en az 10–20 dakika** akan serin (buz gibi değil) çeşme suyuyla soğut. Geniş yanıkta kazazedeyi üşütmemeye dikkat et.', 'Yüzük, saat, kemer gibi sıkı eşyaları şişme başlamadan çıkar.', 'Yanığa yapışmış giysiyi koparma; çevresinden kes.', 'Yanığı temiz, tüy bırakmayan bir örtü ya da streç film ile gevşekçe kapat.', 'Kabarcıkları patlatma; krem, yağ, diş macunu sürme.', 'Her elektrik yanığında hekime başvur; giriş-çıkış yarası varsa acil servise git.'] },
        { box: 'warn', title: 'Göz ve ark yanığı', text: 'Arka bakan kişinin gözüne bir şey sürme, ovuşturma. Gözü temiz suyla yıka, kapat ve göz doktoruna götür. Yüz ve boyunda ark yanığı varsa solunum yolu da etkilenmiş olabilir: ses kısıklığı, öksürük, nefes darlığı acil belirtidir.' },
        { box: 'note', title: 'Neden kalp masajı?', text: 'Elektrik çarpmasında en sık ölüm nedeni ventriküler fibrilasyondur: kalp titrer ama kanı pompalamaz. Kalp masajı beyne kan gitmesini sürdürür, OED ise şokla ritmi düzeltmeye çalışır. Her geçen dakika hayatta kalma şansı belirgin biçimde azalır; bu yüzden ambulansı beklerken masaja başlamak hayati önemdedir.' },
        { box: 'life', text: 'Çalıştığın binada en yakın OED\'nin yerini, ilk yardım dolabını ve ana şalterin yerini işe başlamadan öğren. Kaza anında bunları aramak dakikalar kaybettirir.' },
      ],
    },
    // ---------------------------------------------------------------- 9
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Öldüren, vücuttan geçen akımdır; ~10 mA\'de el iletkeni bırakamaz, ~50 mA ve üstünde, süre uzadıkça fibrilasyon riski başlar. 230 V her koşulda öldürebilir.',
          'Sigorta kabloyu korur; insanı koruyan 30 mA RCD, topraklama, eşpotansiyel ve çalışma disiplinidir.',
          'Dokunma gerilimi arızalı gövde ile zemin arasında, adım gerilimi toprağa akım akan noktanın çevresinde iki ayak arasında oluşur.',
          'Ark parlaması ısı, ışık, basınç ve erimiş metal üretir; uzaklık, kapalı pano ile manevra, pamuklu/ark korumalı giysi ve yüz siperi korur.',
          'Beş altın kural: ayır, kilitle, gerilim yokluğunu doğrula, toprakla-kısa devre et, yakındaki canlı kısımları örtü/çitle ayır. İş sonunda ters sıra.',
          'Gerilim yokluğu iki kutuplu test cihazıyla, dene-ölç-dene yöntemiyle ve tüm iletken çiftlerinde doğrulanır; faz kalemi bu iş için kullanılmaz.',
          'KKD son savunmadır: sınıfına uygun yalıtkan eldiven (alçak gerilimde 00 ya da 0), gözlük/yüz siperi, ark korumalı giysi, 1000 V VDE aletler, metal olmayan merdiven.',
          'Kaza anında önce kendi güvenliğin ve enerjinin kesilmesi, sonra 112, OED ve gerekiyorsa 30:2 kalp masajı; her elektrik çarpması ve yanığı hekime gösterilir.',
        ] },
        { check: [
          { q: 'Bir linyede B16 sigorta varken neden yine de elektrik çarpmasıyla ölünebilir?', a: 'Sigorta kabloyu aşırı akıma karşı korur; açmak için onlarca amper gerekir. İnsanı öldürmeye ise birkaç on miliamper yeter. İnsanı koruyan, kaçak akımı algılayıp milisaniyeler içinde açan 30 mA RCD ve düzgün topraklamadır.' },
          { q: 'Beş altın kuralı sırasıyla say.', a: '1) Ayır (tüm kaynaklardan), 2) Tekrar kapanmaya karşı kilitle (ve etiketle), 3) Gerilim olmadığını doğrula, 4) Toprakla ve kısa devre et, 5) Yakındaki gerilimli kısımları örtü ya da çitle ayır.' },
          { q: '"Dene-ölç-dene" yönteminde ilk ve son "dene" adımı neden gereklidir?', a: 'Test cihazının çalıştığını kanıtlamak için. Pili biten, probu kopan ya da bozulan bir cihaz "0 V" gösterir. Ölçümden önce ve sonra bilinen canlı kaynakta doğru göstermesi, aradaki "gerilim yok" sonucunun güvenilir olduğunu gösterir.' },
          { q: 'Faz kalemi ile gerilim yokluğu kontrolü yapılabilir mi? Neden?', a: 'Hayır. Faz kalemi vücudun kapasitesi üzerinden çok küçük bir akımla çalışır; kuru zeminde, yalıtkan ayakkabıda, düşük ışıkta yanmayabilir; nötrdeki ya da iki faz arasındaki gerilimi göstermez. Gerilim yokluğu iki kutuplu test cihazıyla doğrulanır.' },
          { q: 'Yere düşmüş bir enerji hattının yakınındaysan nasıl uzaklaşırsın, neden?', a: 'Ayaklarını birleştirip çok küçük adımlarla (ya da iki ayak birlikte zıplayarak) uzaklaşırsın. Toprak yüzeyindeki potansiyel uzaklıkla değişir; adımlar açık olursa iki ayak arasında büyük adım gerilimi oluşur.' },
          { q: 'Alçak gerilim pano işleri için hangi sınıf yalıtkan eldiven uygundur? Kullanmadan önce ne yaparsın?', a: 'Sınıf 00 (500 V) ya da sınıf 0 (1000 V). Her kullanımdan önce hava testiyle delik, çatlak ve ince yer kontrolü yapılır; hasarlı ya da test tarihi geçmiş eldiven kullanılmaz.' },
          { q: 'Elektrik çarpan bir iş arkadaşın bilinçsiz ve normal nefes almıyor. Sırasıyla ne yaparsın?', a: 'Önce enerjinin kesildiğinden emin olursun (gerekiyorsa yalıtkan cisimle ayırırsın), 112\'yi aratır ve OED istetirsin, kalp masajına başlarsın: göğsün ortası, 5–6 cm derinlik, dakikada 100–120, 30 bası ve eğitimliysen 2 soluk. OED gelince komutlarına uyar, ekip gelene kadar sürdürürsün.' },
          { q: 'Elektrik işinde neden sentetik giysi ve metal merdiven kullanılmaz?', a: 'Sentetik kumaş ark ısısında erir, deriye yapışıp yanığı derinleştirir. Metal merdiven iletkendir: canlı bir kısma dokunulduğunda akıma toprak yolu açar ve ayrıca havai hatlara yakın taşınırken temas riski yaratır.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Mutfaktaki prizi değiştireceksin. Panoda "mutfak" yazan sigortayı indirdin, kilitledin. Sıradaki doğru adım hangisi?', o: ['Prizi sök, uçları faz kalemiyle yokla', 'Prize lamba takıp yanmadığını gör, sonra sök', 'Test cihazını dene, prizde ölç, tekrar dene', 'Panoda sigortanın çıkışını ölçüp prizi sök'], a: 2, why: 'Gerilim yokluğu çalışma noktasında, iki kutuplu cihazla ve dene-ölç-dene ile doğrulanır. Panoda ölçmek etiket hatasını yakalamaz; lamba bozuk, faz kalemi yanıltıcı olabilir.' },
    { q: 'Panoda yalnız Q2 (tek kutuplu) sigortasını indirdin. Hangi nokta gerilimsizdir?', o: ['Q2\'nin çıkışındaki faz iletkeni', 'Q2\'nin giriş ucu', 'Komşu Q3 sigortasının çıkışı', 'Sigortaları besleyen tarak bara'], a: 0, why: 'Sigorta yalnız kendi çıkışını ayırır. Girişi ve tarak bara ana şalterden beslenmeye devam eder; kazaların çoğu bu uçlara dokunmakla olur.' },
    { q: `Terli elle faza dokunan kişinin toplam direnci ${R_EX} Ω. 230 V'ta vücudundan geçen akım kaç mA'dir?`, o: [`${fmt(R_EX / U0, 1)} mA`, `${fmt(I_EX / 10, 0)} mA`, `${fmt(I_EX * Math.sqrt(3), 0)} mA`, `${fmt(I_EX, 0)} mA`], a: 3, why: `I = U / R = 230 / ${R_EX} = ${fmt(I_EX / 1000, 2)} A = ${fmt(I_EX, 0)} mA. Oranı ters kurmak ya da tek fazda √3 kullanmak tipik hatadır. Bu akım fibrilasyon bölgesindedir.` },
    { q: 'B16 sigortalı, RCD\'siz bir hatta faza dokunan birini sigorta neden kurtarmaz?', o: ['Sigortanın kontakları alternatif akımda geç açılır', 'Vücut akımı sigortanın açma akımının çok altındadır', 'Sigorta yalnız nötr iletkenindeki akımı ölçer', 'Vücut akımı sigortanın kesme kapasitesini aşar'], a: 1, why: 'Öldürmeye onlarca miliamper yeter; B16 için bu yok sayılacak kadar küçük bir akımdır. Kaçak akımı algılayıp kesen RCD\'dir.' },
    { q: 'Yük çalışırken buattaki nötr bağlantısını açarsan, yük tarafında kalan nötr ucunda ne olur?', o: ['Gerilim yoktur, nötr toprağa bağlıdır', 'Gerilim birkaç volttur, tehlikesizdir', 'Yük üzerinden faz gerilimi görünür', 'Yalnız kapasitif gerilim görünür, akım akmaz'], a: 2, why: 'Kopan nötrün yük tarafı, çalışan cihazın içinden faza bağlıdır; dokunursan akım cihaz ve sen üzerinden akar. Nötr bu yüzden canlı kabul edilir.' },
    { q: 'Sokakta yere düşmüş bir enerji hattı var, 5 m yakınında olduğunu fark ettin. Ne yaparsın?', o: ['Büyük adımlarla koşarak uzaklaşırım', 'Olduğum yere oturup yardım beklerim', 'Kuru tahtayla teli yol kenarına iterim', 'Ayaklarım bitişik, küçük adımlarla çıkarım'], a: 3, why: 'Yüzey potansiyeli telden uzaklaştıkça düşer; adım açıldıkça iki ayak arasındaki gerilim büyür. Yüksek gerilimde tahta yalıtkan sayılmaz; oturmak vücudu daha geniş alana yayar.' },
    { q: 'İki kutuplu test cihazıyla ölçtün: 0 V. Sonra bilinen canlı prizde denedin, cihaz orada da 0 V gösterdi. Ne anlama gelir?', o: ['Ölçüm geçersizdir, devre canlı olabilir', 'Devre kesin olarak gerilimsizdir', 'Bilinen prizin sigortası atmıştır, işe başlanır', 'Cihaz yalnız üç fazda çalışır'], a: 0, why: 'Son deneme cihazın bozulduğunu gösteriyor; aradaki "0 V" hiçbir şey kanıtlamaz. Cihazı değiştir, sırayı baştan uygula.' },
    { q: 'Ekipte üç kişi aynı makinede çalışıyor. Kilitleme nasıl yapılır?', o: ['Ekip başı tek kilit takar, anahtarı panoya asar', 'Çoklu askıya üç ayrı kişisel kilit takılır', 'Her kişi sırayla aynı kilidi kullanır', 'Kilit gerekmez, üç kişi birbirini görür'], a: 1, why: 'Herkes kendi kilidini takar ve yalnız kendi kilidini söker. Son kilit çıkmadan enerji verilemez; böylece kimse içerideyken şalter kapatılamaz.' },
    { q: 'Alçak gerilim pano işi için uygun yalıtkan eldiven hangisidir?', o: ['Sınıf 0, hava testi yapılmış', 'Kalın deri iş eldiveni', 'Lateks muayene eldiveni, iki kat', 'Sınıf 4, test tarihi geçmiş'], a: 0, why: 'Sınıf 00 (500 V) ve sınıf 0 (1000 V) alçak gerilim içindir. Deri eldiven yalnız mekanik koruyucudur; test tarihi geçmiş eldivenin sınıfı bir şey ifade etmez.' },
    { q: 'Bir ark noktasına uzaklığını 30 cm\'den 90 cm\'ye çıkarırsan, açık alanda gelen ışınım enerjisi yaklaşık kaçta kaça iner?', o: ['1/3', '1/6', '1/9', '1/27'], a: 2, why: `Ters kare: (90/30)² = ${fmt((90 / 30) ** 2, 0)}. Uzaklığı doğrusal sanıp 1/3 demek tipik hatadır. Bu yüzden manevrada panonun önünde değil yanında durulur.` },
    { q: 'Frekans çeviriciyle sürülen motorun klemensini açacaksın, şalteri indirdin ve kilitledin. Eksik olan ne?', o: ['Motorun faz sırasını ölçmek', 'Etiketteki süreyi bekleyip DC uçlarını ölçmek', 'Motor gövdesini nötre bağlamak', 'Çeviriciyi tuş takımından durdurmak'], a: 1, why: 'Çeviricinin ara devre kondansatörleri kesintiden sonra dakikalarca ölümcül DC gerilim tutar. Bekleme süresi cihazın üstünde yazar; bitince ölçülür.' },
    { q: 'Çırağın elektriğe kapıldı, elindeki kabloyu bırakamıyor. İlk hareketin ne olmalı?', o: ['Omuzlarından tutup hızla çekmek', 'Hemen kalp masajına başlamak', 'Üzerine su döküp ayırmak', 'Sigortayı ya da fişi kesmek'], a: 3, why: 'Ona dokunursan akım senden de geçer. Önce enerji kesilir; kesilemiyorsa kuru yalıtkan cisimle ayrılır. Kalp masajı, güvenlik sağlandıktan sonra ve normal solunum yoksa başlar.' },
    { q: 'Yetişkinde kalp masajının doğru ölçüsü hangisidir?', o: ['5–6 cm derinlik, dakikada 100–120 bası', '2–3 cm derinlik, dakikada 100–120 bası', '5–6 cm derinlik, dakikada 50–60 bası', '8–10 cm derinlik, dakikada 100–120 bası'], a: 0, why: 'Göğsün ortasına 5–6 cm, dakikada 100–120. Sığ ya da yavaş bası beyne yeterli kan göndermez; aşırı derin bası iç yaralanma yapar.' },
    { q: 'Dayama merdivenin üst ucu 3 m yükseğe dayanıyor. Ayağı duvardan yaklaşık kaç cm açık olmalı?', o: ['25 cm', `${fmt((3 / 4) * 100, 0)} cm`, '150 cm', '200 cm'], a: 1, why: `Dörtte bir kuralı: 3 m / 4 = ${fmt(3 / 4, 2)} m. Çok dik kurulan merdiven arkaya devrilir, çok yatık kurulan kayar.` },
    { q: 'Prizin 40 cm tam üstüne raf için delik açacaksın. En doğru yaklaşım hangisi?', o: ['Delik 40 cm yukarıda, sorun olmaz', 'Küçük uçla yavaş delip kıvılcım çıkıyor mu bakmak', 'Linyeyi kesip duvarı taramak, gerekirse yeri kaydırmak', 'Prizin tam üstü güvenlidir, kablolar yalnız altından gelir'], a: 2, why: 'Hatlar buattan prize dik iner; prizin tam üstü ve altı yasak bölgedir. Önce linye kesilir, duvar taranır, delik yeri kaydırılır.' },
    { q: 'Çarpılan arkadaşın birkaç dakika sonra "iyiyim" diyor. Ne yapılır?', o: ['Su içirilip işe döndürülür', 'O gün hafif iş verilir', 'Ertesi gün ağrısı olursa doktora gider', 'Hekime götürülür, işverene bildirilir'], a: 3, why: 'Ritim bozukluğu saatler sonra çıkabilir, iç yanık dışarıdan görünmez. Her elektrik çarpması hekime gösterilir ve iş kazası olarak kayda geçer.' },
  ],
};
