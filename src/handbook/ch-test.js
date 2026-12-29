// Elektrikçinin El Kitabı — Ölçüm, test ve devreye alma
import { svg, wire, dot, text, small, arrow, mcb, legend, term } from './draw.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const U0 = 230;
// Bakır iletken direnci, 20 °C (mΩ/m) — yaygın tablo değerleri
const RHO = { 1.5: 12.1, 2.5: 7.41, 4: 4.61, 6: 3.08, 10: 1.83 };
const CURVE = { B: 5, C: 10, D: 20 };
const zsMax = (k, In) => U0 / (CURVE[k] * In);
const IN_LIST = [6, 10, 16, 20, 25, 32, 40];

// Örnek 1: priz linyesi 2,5/2,5 mm², 24 m
const ex1 = { len: 24, s: 2.5, pe: 2.5 };
ex1.r1 = (ex1.len * RHO[ex1.s]) / 1000;
ex1.r2 = (ex1.len * RHO[ex1.pe]) / 1000;
ex1.r12 = ex1.r1 + ex1.r2;
// Örnek 2: aydınlatma devresi — 14 m linye 2,5 mm² + 4 m sorti 1,5 mm²
const ex2 = { linye: 14, sorti: 4 };
ex2.r12 = (2 * (ex2.linye * RHO[2.5] + ex2.sorti * RHO[1.5])) / 1000;

// Zs örneği: Ze ölçülen 0,35 Ω + R1+R2 (ex1), sıcaklık düzeltmesi 1,2
const ZE = 0.35;
const zsCalc = ZE + ex1.r12;
const zsHot = ZE + ex1.r12 * 1.2;
const ikEx = U0 / zsCalc;
const b16 = zsMax('B', 16);
const c16 = zsMax('C', 16);

// Örnek 3: uzun bahçe hattı, 2,5 mm², C16 ile korunuyor; ölçülen Zs klemensler yüzünden hesaptan biraz büyük
const garden = { len: 85, s: 2.5, zs: 1.65, load: 8 };
garden.r12 = (2 * garden.len * RHO[garden.s]) / 1000;
garden.calc = ZE + garden.r12;
garden.ik = U0 / garden.zs;
// gerilim düşümü çalışma sıcaklığında (ρ = 0,0225 Ω·mm²/m), tek faz
const RHO_HOT = 0.0225;
const duPct = (L, I, S) => ((2 * L * I * RHO_HOT) / S / U0) * 100;
const nextSize = (L, I, lim) => [1.5, 2.5, 4, 6, 10, 16, 25].find((S) => duPct(L, I, S) <= lim);
garden.du = duPct(garden.len, garden.load, garden.s);
garden.s15 = nextSize(garden.len, garden.load, 1.5);

// Yalıtım: paralel devreler
const isoCircuits = [50, 20, 8, 200, 4.5];
const isoTotal = 1 / isoCircuits.reduce((a, r) => a + 1 / r, 0);

// TT sistemde RCD ile koruma: RA · IΔn ≤ 50 V
const raMax30 = 50 / 0.03;
const raMax300 = 50 / 0.3;

// Gerilim düşümü ölçümü örneği: aynı anda panoda ve hat sonunda ölçülür
const vd = { empty: 229, panel: 226.8, end: 221.5, I: 13 };
vd.line = vd.panel - vd.end;
vd.grid = vd.empty - vd.panel;
vd.pct = (vd.line / U0) * 100;
vd.R = vd.line / vd.I;
vd.at16 = vd.R * 16;
vd.pct16 = (vd.at16 / U0) * 100;
vd.len = (vd.R / (2 * RHO[2.5])) * 1000;

// ---------------------------------------------------------------- şekiller
const fbox = (x, y, w, h, s, cls = 'sk-s') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>${text(x + w / 2, y + h / 2 + 4, s)}`;

function figFlow() {
  const L = ['1 Gözle muayene', '2 PE sürekliliği R1+R2', '3 Yalıtım direnci', '4 Polarite (gerilimsiz)', '5 Toprak elektrodu (TT)'];
  const R = ['6 Çevrim empedansı Zs', '7 Beklenen kısa devre Ik', '8 Kaçak akım rölesi', '9 Faz sırası (3 faz)', '10 Fonksiyon, ΔU'];
  let s = text(111, 18, 'GERİLİMSİZ') + small(111, 28, 'enerji verilmeden') + text(389, 18, 'GERİLİMLİ') + small(389, 28, 'enerji verildikten sonra');
  L.forEach((t, i) => {
    const y = 38 + i * 36;
    s += fbox(16, y, 190, 24, t);
    if (i < L.length - 1) s += arrow(111, y + 24, 111, y + 35);
  });
  R.forEach((t, i) => {
    const y = 38 + i * 36;
    s += fbox(294, y, 190, 24, t);
    if (i < R.length - 1) s += arrow(389, y + 24, 389, y + 35);
  });
  s += arrow(206, 194, 292, 52) + small(238, 176, 'uygunsa', 'start') + small(238, 187, 'enerji ver', 'start');
  s += `<rect class="hb-fill" x="16" y="226" width="468" height="26" rx="4"/>` + fbox(16, 226, 468, 26, '11 Test raporu, etiketleme, kullanıcıya teslim');
  s += arrow(389, 206, 389, 225);
  s += small(250, 270, 'Bir test başarısızsa: dur, nedeni bul, düzelt ve o testten itibaren tekrarla.');
  return svg(s, 500, 280);
}

function figR1R2() {
  let s = `<rect class="sk-s hb-dash" x="16" y="24" width="160" height="176" rx="6"/>` + text(96, 18, 'Pano (enerji kesik)');
  s += wire('L', [[60, 30], [60, 50]]) + mcb(60, 50, 'B16') + small(70, 38, 'giriş ayrık', 'start');
  s += wire('L', [[60, 100], [60, 110], [380, 110]]);
  s += wire('N', [[120, 140], [380, 140]]) + small(110, 143, 'N bara', 'end');
  s += wire('PE', [[130, 170], [380, 170]]) + small(120, 173, 'PE bara', 'end');
  s += wire('any', [[154, 110], [154, 170]]) + dot(154, 110) + dot(154, 170) + small(150, 218, 'geçici köprü: linye L ucu ↔ PE bara');
  s += small(270, 104, 'R1: faz iletkeni, boy ℓ') + small(270, 164, 'R2: koruma iletkeni, boy ℓ');
  s += `<rect class="sk-s" x="372" y="92" width="34" height="94" rx="4"/>` + small(389, 86, 'priz');
  s += small(366, 106, 'L', 'end') + small(366, 136, 'N', 'end') + small(366, 166, 'PE', 'end');
  s += wire('any', [[380, 110], [450, 110], [450, 122]]) + wire('any', [[380, 170], [450, 170], [450, 158]]);
  s += dot(380, 110) + dot(380, 140) + dot(380, 170);
  s += `<circle class="sk-s" cx="450" cy="140" r="18"/>` + text(450, 144, 'Ω');
  s += small(450, 196, 'düşük direnç') + small(450, 206, 'ohmmetresi');
  s += text(300, 236, 'Okunan değer = R1 + R2 (uç kablosu sıfırlanmış)');
  return svg(s, 500, 248);
}

function figIso() {
  const panels = [
    ['L – N', 0, 1, false],
    ['L – PE', 0, 2, false],
    ['N – PE', 1, 2, false],
    ['(L+N) – PE', 0, 2, true],
  ];
  const kinds = ['L', 'N', 'PE'];
  const names = ['L', 'N', 'PE'];
  let s = '';
  panels.forEach(([title, a, b, bridge], i) => {
    const x0 = i * 125;
    s += `<rect class="sk-s hb-dash" x="${x0 + 4}" y="22" width="117" height="178" rx="5"/>`;
    s += text(x0 + 62, 16, title);
    kinds.forEach((k, j) => {
      const y = 48 + j * 22;
      s += wire(k, [[x0 + 24, y], [x0 + 112, y]]) + small(x0 + 19, y + 3, names[j], 'end');
    });
    const ya = 48 + a * 22;
    const yb = 48 + b * 22;
    if (bridge) s += wire('any', [[x0 + 100, 48], [x0 + 100, 70]]) + dot(x0 + 100, 48) + dot(x0 + 100, 70);
    s += wire('any', [[x0 + 44, ya], [x0 + 44, 150], [x0 + 52, 150]]) + dot(x0 + 44, ya);
    s += wire('any', [[x0 + 82, yb], [x0 + 82, 150], [x0 + 74, 150]]) + dot(x0 + 82, yb);
    s += `<circle class="sk-s" cx="${x0 + 63}" cy="150" r="11"/>` + small(x0 + 63, 153, 'MΩ');
    s += small(x0 + 63, 178, bridge ? 'L ve N köprülü' : 'diğer iletken');
    s += small(x0 + 63, 189, bridge ? '(hızlı tarama)' : 'serbest bırakılır');
  });
  s += small(250, 217, 'Ölçümde: yükler ayrık, lambalar sökülü, elektronik cihazlar çıkarılmış,') + small(250, 228, 'linye sigortaları ve anahtarlar kapalı (ON) konumda.');
  return svg(s, 500, 236);
}

function figLoop() {
  let s = `<circle class="sk-s" cx="50" cy="110" r="20"/>` + small(76, 106, 'trafo', 'start') + small(76, 116, 'sekonderi', 'start');
  s += wire('L', [[50, 90], [50, 50], [200, 50]]) + `<rect class="sk-s" x="200" y="41" width="40" height="18" rx="3"/>` + small(220, 53, 'B16');
  s += wire('L', [[240, 50], [445, 50], [445, 84]]);
  s += wire('PE', [[50, 130], [50, 176], [445, 176], [445, 146]]);
  s += `<rect class="sk-s hb-dash" x="160" y="30" width="120" height="164" rx="6"/>` + small(220, 24, 'pano');
  s += `<rect class="hb-danger" x="400" y="84" width="90" height="62" rx="4"/><rect class="sk-s" x="400" y="84" width="90" height="62" rx="4"/>`;
  s += small(445, 100, 'cihaz gövdesi') + text(445, 121, 'L→gövde') + small(445, 137, 'arıza');
  s += arrow(110, 38, 150, 38) + arrow(300, 38, 380, 38, 'Ia');
  s += arrow(380, 188, 300, 188) + arrow(150, 188, 110, 188);
  s += small(105, 70, 'Ze (dış çevrim)') + small(340, 66, 'R1') + small(340, 170, 'R2');
  s += text(300, 216, 'Zs = Ze + R1 + R2   →   Ik = U0 / Zs');
  s += legend(16, 206, ['L1', 'PE']);
  return svg(s, 500, 230);
}

// Gerilim düşümü ölçümü: panoda ve hat sonunda aynı anda, yük bağlıyken
function figDrop() {
  let s = `<rect class="sk-s hb-dash" x="16" y="26" width="140" height="160" rx="6"/>` + text(86, 20, 'Pano');
  s += wire('L', [[24, 60], [96, 60]]) + `<rect class="sk-s" x="96" y="51" width="40" height="18" rx="3"/>` + small(116, 63, 'B16') + wire('L', [[136, 60], [440, 60], [440, 88]]);
  s += wire('N', [[24, 152], [440, 152], [440, 124]]);
  const meter = (x, name) => wire('any', [[x, 60], [x, 93]]) + wire('any', [[x, 119], [x, 152]]) + dot(x, 60) + dot(x, 152) + `<circle class="sk-s" cx="${x}" cy="106" r="13"/>` + text(x, 110, name);
  s += meter(60, 'V1') + meter(360, 'V2');
  s += `<rect class="hb-fill" x="412" y="88" width="56" height="36" rx="3"/><rect class="sk-s" x="412" y="88" width="56" height="36" rx="3"/>` + small(440, 103, 'ısıtıcı') + small(440, 114, '2–3 kW');
  s += `<ellipse class="sk-s" cx="250" cy="60" rx="8" ry="15"/>` + small(250, 38, 'pens ampermetre: I');
  s += small(250, 88, 'hat boyu ℓ') + small(250, 144, 'nötr de aynı akımı taşır') + small(360, 48, 'hat sonu prizi');
  s += text(250, 208, 'Hat düşümü = V1 − V2   (ikisi de yük bağlıyken okunur)');
  return svg(s, 484, 220);
}

// Eski tesisatta gizli nötr–toprak köprüsünü bulma: linye nötrü panoda ayrılır, prizde N–PE ölçülür
function figOldBridge() {
  let s = '';
  [['Ayrı PE çekilmiş priz', false, 'N – PE: yüzlerce MΩ', 'doğru'], ['Priz içinde köprü ("sıfırlama")', true, 'N – PE: yaklaşık 0 Ω', 'köprüyü bul ve kaldır']].forEach(([title, bridge, read, note], i) => {
    const x = i * 250;
    s += text(x + 122, 16, title);
    s += `<rect class="sk-s hb-dash" x="${x + 6}" y="28" width="78" height="112" rx="5"/>` + small(x + 45, 152, 'pano');
    s += `<rect class="sk-s" x="${x + 14}" y="54" width="20" height="12"/>` + small(x + 30, 46, 'N bara') + `<rect class="sk-s" x="${x + 14}" y="104" width="20" height="12"/>` + small(x + 32, 98, 'PE bara');
    s += dot(x + 54, 60) + small(x + 60, 78, 'ayrık') + wire('N', [[x + 54, 60], [x + 150, 60]]);
    s += bridge ? `<path class="sk-s hb-dash" d="M${x + 34} 110 H${x + 150}"/>` + small(x + 110, 124, 'PE yok') : wire('PE', [[x + 34, 110], [x + 150, 110]]);
    s += `<rect class="sk-s" x="${x + 136}" y="36" width="44" height="98" rx="4"/>` + small(x + 158, 152, 'priz') + term(x + 154, 60, 'N') + term(x + 154, 110) + small(x + 158, 126, 'PE');
    if (bridge) s += `<rect class="hb-danger" x="${x + 146}" y="66" width="16" height="38"/>` + wire('any', [[x + 154, 64], [x + 154, 106]]);
    s += wire('any', [[x + 158, 60], [x + 212, 60], [x + 212, 72]]) + wire('any', [[x + 158, 110], [x + 212, 110], [x + 212, 98]]) + `<circle class="sk-s" cx="${x + 212}" cy="85" r="13"/>` + text(x + 212, 89, bridge ? 'Ω' : 'MΩ');
    s += text(x + 122, 174, read) + small(x + 122, 188, note);
  });
  s += `<path class="sk-s hb-dash" d="M247 6 V192"/>`;
  return svg(s, 496, 198);
}

// ---------------------------------------------------------------- tablolar
const zsRows = IN_LIST.map((In) => [`${In} A`, `${5 * In} A → ${fmt(zsMax('B', In), 2)} Ω`, `${10 * In} A → ${fmt(zsMax('C', In), 2)} Ω`, `${fmt(zsMax('B', In) * 0.8, 2)} Ω`, `${fmt(zsMax('C', In) * 0.8, 2)} Ω`]);
const r12Rows = [
  ['1,5 / 1,5', fmt(2 * RHO[1.5], 1), fmt((2 * RHO[1.5] * 10) / 1000, 2), fmt((2 * RHO[1.5] * 20) / 1000, 2), fmt((2 * RHO[1.5] * 30) / 1000, 2)],
  ['2,5 / 2,5', fmt(2 * RHO[2.5], 1), fmt((2 * RHO[2.5] * 10) / 1000, 2), fmt((2 * RHO[2.5] * 20) / 1000, 2), fmt((2 * RHO[2.5] * 30) / 1000, 2)],
  ['2,5 / 1,5 (yalnız eski hatlarda)', fmt(RHO[2.5] + RHO[1.5], 1), fmt(((RHO[2.5] + RHO[1.5]) * 10) / 1000, 2), fmt(((RHO[2.5] + RHO[1.5]) * 20) / 1000, 2), fmt(((RHO[2.5] + RHO[1.5]) * 30) / 1000, 2)],
  ['4 / 4', fmt(2 * RHO[4], 1), fmt((2 * RHO[4] * 10) / 1000, 2), fmt((2 * RHO[4] * 20) / 1000, 2), fmt((2 * RHO[4] * 30) / 1000, 2)],
  ['6 / 6', fmt(2 * RHO[6], 1), fmt((2 * RHO[6] * 10) / 1000, 2), fmt((2 * RHO[6] * 20) / 1000, 2), fmt((2 * RHO[6] * 30) / 1000, 2)],
  ['10 / 10', fmt(2 * RHO[10], 1), fmt((2 * RHO[10] * 10) / 1000, 2), fmt((2 * RHO[10] * 20) / 1000, 2), fmt((2 * RHO[10] * 30) / 1000, 2)],
];

export default {
  sections: [
    // ============================================================ 1
    {
      id: 'neden-sira',
      title: 'Neden test ederiz, hangi sırayla?',
      blocks: [
        { p: 'Bir tesisatı bitirdin, sıva kapandı, anahtarlar takıldı. Lamba yanıyor diye iş bitmiş sayılmaz. Lambanın yanması yalnız **fonksiyonun** çalıştığını gösterir; koruma iletkeninin gerçekten bağlı olduğunu, yalıtımın sağlam olduğunu, bir arızada sigortanın yeterince hızlı açacağını ya da kaçak akım rölesinin (RCD) gerçekten 30 mA\'de attığını göstermez. Kopuk bir toprak ucu, ters bağlanmış bir anahtar ya da gevşek bir klemens, lamba yandığı sürece kimseye görünmez; kendini ilk arızada gösterir. Bu bölüm, tesisatı enerjiye vermeden önce ve verdikten sonra yapılacak ölçümleri, sırasını, beklenen değerleri ve sonuçların nasıl yorumlanacağını anlatır.' },
        { p: 'Mantık TS HD 60364-6 (ilk doğrulama ve periyodik doğrulama) standardından gelir: **önce gerilimsiz testler, sonra gerilimli testler.** Gerilimsiz testler (gözle muayene, süreklilik, yalıtım, polarite) tesisatta tehlikeli bir kusur varsa onu enerji vermeden yakalar. Koruma iletkeni kopuk bir devreye enerji verirsen, ilk gövde kaçağında o cihazın metal kasası 230 V\'a çıkar ve hiçbir koruma açmaz. Yalıtımı delinmiş bir devreye enerji verirsen kısa devre, ark ve yangın riskini enerjiyle beraber açarsın. Bu yüzden sıra bir alışkanlık değil, güvenlik gerekliliğidir.' },
        { fig: figFlow(), caption: 'İlk doğrulama akışı: gerilimsiz testler (1–5) bitip uygun çıkmadan enerji verilmez; gerilimli testler (6–10) koruma düzeninin gerçekten çalıştığını kanıtlar.' },
        { h: 'Testlerin sırası ve her birinin sorusu' },
        {
          table: {
            head: ['Sıra', 'Test', 'Cevapladığı soru', 'Alet'],
            rows: [
              ['1', 'Gözle muayene', 'Doğru malzeme, doğru kesit, doğru bağlantı, hasar yok mu?', 'Göz, el feneri, proje'],
              ['2', 'Koruma iletkeni sürekliliği', 'PE her prize, her metal gövdeye kesintisiz ulaşıyor mu?', 'Düşük dirençli ohmmetre (≥200 mA test akımı)'],
              ['3', 'Yalıtım direnci', 'İletkenler arasında ve toprağa karşı kaçak yolu var mı?', 'Yalıtım ölçer (meger) 250/500/1000 V DC'],
              ['4', 'Polarite', 'Anahtar ve sigorta fazı mı kesiyor, priz fazı doğru delikte mi?', 'Ohmmetre / süreklilik'],
              ['5', 'Toprak elektrodu direnci', 'Topraklayıcı yeterince düşük dirençli mi (özellikle TT)?', 'Topraklama ölçer (3 ya da 4 uçlu)'],
              ['6', 'Çevrim empedansı Zs', 'Arızada sigorta yeterince hızlı açar mı?', 'Çevrim empedansı ölçer / tesisat test cihazı'],
              ['7', 'Beklenen kısa devre akımı', 'Koruma cihazının kesme kapasitesi yeterli mi?', 'Aynı cihaz (PSC/PFC)'],
              ['8', 'RCD testi', 'Kaçak akım rölesi doğru akımda, doğru sürede açıyor mu?', 'RCD test cihazı'],
              ['9', 'Faz sırası', 'Üç fazlı motorlar doğru yönde döner mi?', 'Faz sırası göstergesi'],
              ['10', 'Fonksiyon ve gerilim düşümü', 'Anahtarlar, otomatlar, kilitlemeler çalışıyor mu? Uçta gerilim yeterli mi?', 'El, voltmetre, pens ampermetre'],
            ],
          },
        },
        { box: 'warn', title: 'Ölçüm yapan kişi', text: 'Gerilimli testler (çevrim empedansı, RCD testi) canlı devrede yapılır. Bunları yalnız eğitimli, yetkili kişi; uygun CAT sınıfında (en az CAT III 300 V) ölçü aletiyle, yalıtkan eldiven ve koruyucu gözlükle yapar. Test uçlarının koruma kapağı takılı olmalı, açıkta metal uç 4 mm\'yi geçmemeli. Bkz. **İş güvenliği** ve **El aletleri ve ölçü aletleri** bölümleri.' },
        { h: 'İlk doğrulama ile periyodik kontrol farkı' },
        { p: '**İlk doğrulama**, yeni tesisat ya da büyük bir değişiklik bittiğinde, kullanıma verilmeden önce yapılır; testlerin hepsi eksiksiz yapılır ve sonuçlar rapora geçer. **Periyodik kontrol** ise kullanımdaki tesisatın zamanla bozulup bozulmadığını görmek içindir: gevşeyen bağlantılar, nemlenen kablolar, yaşlanan kaçak akım röleleri, sonradan "ek yapılmış" devreler. Periyodik kontrolde enerjiyi uzun süre kesmek zor olabilir; bu yüzden bazı ölçümler (yalıtım gibi) örnekleme yapılarak, bazıları (Zs, RCD) her devrede yapılır. Hangi tesiste ne sıklıkla ölçüm gerektiği yönetmelikle belirlenir; süre tablosu bu bölümün "Test raporu, periyodik kontrol" kısmında.' },
        { box: 'mistake', title: 'Önce enerji, sonra test', text: '"Bir yakalım bakalım, sonra ölçeriz" diye pano bağlanır bağlanmaz şalteri kaldırmak en sık görülen hatadır. Bir buatta PE ile fazı karıştırmışsan, ilk enerjide tüm priz topraklarına ve dolayısıyla buzdolabının, çamaşır makinesinin gövdesine faz gelir. Gerilimsiz testler 20–30 dakikada biter; bu süre kazadan ucuzdur.' },
        { box: 'tip', title: 'Test planını baştan yaz', text: 'İşe başlarken pano şemasından bir devre listesi çıkar (devre no, ad, kesit, sigorta, RCD). Testleri bu listenin üzerine doldurursun; hem hiçbir devreyi atlamazsın hem de rapor kendiliğinden oluşur. Rapor şablonu bu bölümün sonunda.' },
      ],
    },
    // ============================================================ 2
    {
      id: 'gozle-sureklilik',
      title: 'Gözle muayene ve koruma iletkeni sürekliliği',
      blocks: [
        { h: 'Gözle muayene: ölçümden önce bakılacaklar' },
        { p: 'Gözle muayene, tesisat gerilimsizken ve mümkünse kapaklar açıkken yapılır. Amaç, ölçü aletinin yakalayamayacağı kusurları bulmaktır: yanlış seçilmiş malzeme, gevşek vida, sıyrılmış yalıtım, eksik etiket. Muayeneyi **projeyle karşılaştırarak** yap; proje yoksa önce elle bir tek hat şeması çıkar.' },
        {
          table: {
            head: ['Bölge', 'Kontrol et', 'Kusur örneği'],
            rows: [
              ['Pano', 'Sigorta değerleri kesitle uyumlu mu; RCD var mı; bara ve klemens vidaları sıkılmış mı; pano kapağı ve körlükler tam mı', '2,5 mm² linyeye 25 A sigorta; açık modül boşluğu'],
              ['Pano', 'Devre etiketleri, tek hat şeması panoda mı; N ve PE baraları ayrı ve doğru mu (TN-S)', 'Etiketsiz sigortalar; N ve PE aynı barada (sistem TN-S iken)'],
              ['Kablolar', 'Renkler TS HD 308\'e uygun mu (kahverengi/siyah/gri faz, mavi N, yeşil-sarı PE)', 'Mavi iletken faz olarak kullanılmış, işaretlenmemiş'],
              ['Kablolar', 'Kesitler projedeki gibi mi; boru dolulukları makul mü; kablo kılıfı kutu içine girmiş mi', 'Priz hattı 1,5 mm² çekilmiş'],
              ['Buat / kutu', 'Ekler klemensle mi; bant sarma ek var mı; kapaklar takılı mı', 'Bükülüp bantlanmış ek, kapaksız buat'],
              ['Priz / anahtar', 'Toprak klemensi bağlı mı; priz kasası sağlam ve sabit mi; ıslak hacimde IP sınıfı uygun mu', 'Topraklı prizin toprağı boş; banyoda IP20 priz'],
              ['Eşpotansiyel', 'Ana eşpotansiyel bara; su, gaz, kalorifer bağlantıları; banyo tamamlayıcı bağlantı (gerekiyorsa)', 'Su sayacı sonrası bağlantı yok'],
              ['Genel', 'Kablolar ısı kaynağından, keskin kenardan uzak mı; geçişlerde rakor/burç var mı', 'Kablo panoya çıplak sacdan girmiş'],
            ],
          },
        },
        { box: 'tip', title: 'Telefonla belgele', text: 'Kapaklar açıkken her panonun ve önemli buatların fotoğrafını çek. Sıva kapandıktan sonra bir arızada bu fotoğraflar sana saatler kazandırır; teslim dosyasına da eklenebilir.' },
        { h: 'Koruma iletkeni (PE) sürekliliği' },
        { p: 'Koruma iletkeni, bir cihazın gövdesine faz değdiğinde arıza akımını kaynağa geri taşıyan yoldur. Bu yol kopuksa ya da yüksek dirençliyse sigorta açmaz ve gövde tehlikeli gerilimde kalır. Süreklilik testi **her prizin toprak ucuna, her metal armatüre, her sabit cihazın gövde klemensine** PE\'nin gerçekten ulaştığını ve direncin kablo boyuyla tutarlı olduğunu gösterir.' },
        { p: 'Ölçüm **düşük direnç ohmmetresi** ile yapılır: tesisat test cihazlarında "RLO", "Rlow" ya da "Continuity" konumu. Bu konum en az 200 mA test akımı ve 4–24 V açık devre gerilimiyle ölçer; sıradan multimetrenin birkaç mA\'lik ohm konumu gevşek bir bağlantıyı "iyi" gösterebilir, çünkü tek bir kıl tel bile birkaç mA\'yı taşır. Ölçümden önce test uçlarını birbirine değdirip **sıfırlama (null)** yap; yoksa uç kablolarının 0,1–0,3 Ω\'luk direnci her okumaya eklenir.' },
        { h: 'R1+R2 yöntemi' },
        { p: 'Sahada en kullanışlı yöntem **R1+R2** yöntemidir. R1 faz iletkeninin, R2 koruma iletkeninin direncidir. Panoda, ölçeceğin linyenin faz ucunu (sigorta çıkışı ya da sigortadan söktüğün iletken) **geçici bir köprüyle PE barasına** bağlarsın. Sonra hattın her noktasında (her priz, her armatür) L ile PE arasını ölçersin. Okunan değer, panodan o noktaya kadar giden faz iletkeni ile geri dönen PE iletkeninin toplam direncidir. Bu değer sonraki adımda çevrim empedansını hesaplamada da işine yarar.' },
        { fig: figR1R2(), caption: 'R1+R2 ölçümü: panoda linyenin faz ucu PE barasına geçici köprülenir, her prizde L–PE arası düşük direnç ohmmetresiyle ölçülür. Ölçüm bitince köprüyü sökmeyi unutma.' },
        {
          steps: [
            'Ana şalteri kapat, kilitle ve etiketle; gerilim yokluğunu iki kutuplu dedektörle doğrula (bkz. **İş güvenliği**).',
            'Ölçeceğin linyenin sigortasını aç (OFF) ya da faz iletkenini sigorta çıkışından sök.',
            'Linyenin faz iletkenini kısa bir köprü kablosuyla (timsah uçlu) PE barasına bağla. Köprüye görünür bir etiket as: "TEST KÖPRÜSÜ — SÖK".',
            'Ohmmetreyi RLO konumuna al, uçları birbirine değdir ve sıfırla.',
            'Hattın ilk prizinden başlayarak her noktada L ile PE arasını ölç; değerleri devre listesine yaz. Okuma panodan uzaklaştıkça artmalı.',
            'En uzak noktadaki değer o devrenin R1+R2 değeridir; rapora bunu yaz.',
            'Aydınlatma devresinde anahtarı açıp kapatarak armatür uçlarına kadar ölç; metal armatür gövdesine PE\'nin ulaştığını ayrıca kontrol et.',
            'Bitince köprüyü sök, faz iletkenini sigortaya geri bağla ve vidayı torkla sık.',
          ],
        },
        { h: 'Beklenen değeri kablo direncinden hesapla' },
        { p: 'Okuduğun değerin doğru olup olmadığını bilmek için beklenen değeri hesapla. 20 °C\'de bakır iletkenin direnci: 1,5 mm² için yaklaşık 12,1 mΩ/m, 2,5 mm² için 7,41 mΩ/m, 4 mm² için 4,61 mΩ/m, 6 mm² için 3,08 mΩ/m. Faz ve PE aynı kesitteyse R1+R2 = 2 · ℓ · r olur.' },
        { formula: 'R<sub>1</sub> + R<sub>2</sub> = ℓ · (r<sub>faz</sub> + r<sub>PE</sub>)', where: 'ℓ: panodan ölçüm noktasına kablo boyu (m), r: iletkenin metre başına direnci (Ω/m). Sonuç Ω.' },
        {
          table: {
            head: ['Faz / PE kesiti (mm²)', 'R1+R2 (mΩ/m)', '10 m (Ω)', '20 m (Ω)', '30 m (Ω)'],
            rows: r12Rows,
          },
        },
        {
          example: {
            title: 'Priz linyesinde beklenen R1+R2',
            q: `Mutfak priz linyesi 2,5 mm² faz ve ${fmt(ex1.pe, 1)} mm² PE ile çekilmiş; panodan en uzak prize kablo boyu yaklaşık ${ex1.len} m. Ölçümde en uzak prizde 0,41 Ω okudun. Sonuç makul mü?`,
            given: [`ℓ = ${ex1.len} m`, `r(2,5 mm²) = ${fmt(RHO[2.5], 2)} mΩ/m`, 'Ölçülen: 0,41 Ω'],
            steps: [
              `R1 = ${ex1.len} · ${fmt(RHO[2.5], 2)} mΩ = ${fmt(ex1.r1, 3)} Ω.`,
              `R2 aynı kesit olduğundan R2 = ${fmt(ex1.r2, 3)} Ω.`,
              `Beklenen R1+R2 = ${fmt(ex1.r12, 3)} Ω ≈ ${fmt(ex1.r12, 2)} Ω.`,
              `Ölçülen 0,41 Ω, beklenenden yaklaşık ${fmt(0.41 - ex1.r12, 2)} Ω fazla. Bu fark birkaç klemens geçiş direnci ve kablo boyu tahmin hatası için normaldir (genellikle 0,05–0,1 Ω civarı makul sayılır).`,
            ],
            result: `Değer makul: süreklilik var. Ama ölçüm ${fmt(ex1.r12 * 2, 2)} Ω ya da üstünde çıksaydı, yolda gevşek bir klemens ya da yanlış hat aranmalıydı.`,
          },
        },
        { box: 'mistake', title: 'Zikzak çizen değerler', text: 'Bir prizde 0,3 Ω, sonrakinde 1,8 Ω, bir sonrakinde yeniden 0,4 Ω okuyorsan ortadaki prizin klemensi gevşek ya da toprak ucu bir kıl telle tutunuyordur. "Süreklilik var" deyip geçme: yüksek direnç arıza anında ısınır ve sigortanın açma süresini uzatır.' },
        { box: 'note', title: 'Eşpotansiyel bağlantıların sürekliliği', text: 'Ana ve tamamlayıcı eşpotansiyel bağlantılar (su borusu, kalorifer, metal küvet) da aynı aletle ölçülür: bağlantı kelepçesi ile ana topraklama barası arasında genellikle birkaç on mΩ ile birkaç yüz mΩ arası beklenir. 1 Ω\'un üstündeki bir değer, kelepçenin boyalı yüzeye takıldığını ya da iletkenin bir yerde koptuğunu düşündürür. Bkz. **Topraklama ve eşpotansiyel** bölümü.' },
      ],
    },
    // ============================================================ 3
    {
      id: 'yalitim',
      title: 'Yalıtım direnci ölçümü',
      blocks: [
        { p: 'Yalıtım direnci, iletkenler arasındaki ve iletkenler ile toprak arasındaki yalıtkanın ne kadar iyi olduğunu gösterir. Sağlam PVC yalıtımlı bir konut devresinde bu değer genellikle yüzlerce MΩ, hatta "> 999 MΩ" çıkar. Kablo çekerken sıyrılmış bir yalıtım, buatta ıslanmış bir ek, vidayla delinmiş bir kablo ya da nem çekmiş bir klemens bu değeri düşürür. Düşük yalıtım hem kaçak akım rölesinin sebepsiz atmasına hem de zamanla ark ve yangına yol açar.' },
        { p: 'Ölçüm **yalıtım ölçer** (sahada "meger" denir) ile yapılır. Alet, devreye yüksek bir **DC test gerilimi** uygular ve geçen çok küçük akımdan direnci hesaplar. Test gerilimi devrenin anma gerilimine göre seçilir; standart en az değerleri aşağıdaki tabloda.' },
        {
          table: {
            head: ['Devrenin anma gerilimi', 'DC test gerilimi', 'En az yalıtım direnci'],
            rows: [
              ['SELV ve PELV (çok düşük gerilim)', '250 V', '≥ 0,5 MΩ'],
              ['500 V\'a kadar (230/400 V devreler dâhil)', '500 V', '≥ 1 MΩ'],
              ['500 V üstü', '1000 V', '≥ 1 MΩ'],
            ],
          },
        },
        { box: 'note', title: 'En az değer ile iyi değer farklıdır', text: '1 MΩ "geçer not"tur, iyi not değil. Yeni bir konut devresinde 1–2 MΩ okuyorsan bir sorun vardır: büyük olasılıkla bir yükü ayırmayı unuttun ya da bir yerde nem var. Yeni tesisatta yüzlerce MΩ beklenir; periyodik kontrolde de değeri önceki raporla karşılaştır. Aynı devrede yıldan yıla düşüş, ilerleyen bir bozulmanın işaretidir.' },
        { h: 'Ölçümden önce hazırlık' },
        { p: 'Yalıtım ölçeri 500 V DC uygular. Bu gerilim devrede bağlı kalan elektronik cihazları bozabilir; ayrıca bağlı bir yük (lamba, ısıtıcı) L ile N arasında doğrudan yol oluşturduğu için L–N ölçümünü anlamsız kılar. Bu yüzden hazırlık ölçümün yarısıdır.' },
        {
          steps: [
            'Ana şalteri kapat, kilitle, etiketle; gerilim yokluğunu doğrula. Panoda başka kaynaktan (jeneratör, FV evirici, UPS) besleme var mı kontrol et ve onları da ayır.',
            'Tüm prizlerden fişleri çek. Kullanıcıya önceden haber ver: bilgisayar, modem, buzdolabı fişten çıkacak.',
            'Sabit bağlı cihazları ayır: kombi, termosifon, ocak, aspiratör. Ayıramıyorsan o devreyi yalnız L+N – PE olarak ölç (L ile N\'yi köprüle) ve rapora not düş.',
            'Aydınlatma devrelerinde lambaları sök ya da armatür sürücülerinin bağlantısını ayır. Dimmer, hareket sensörü, ışıklı anahtar, akıllı anahtar modülü gibi elektronik elemanları ya devreden çıkar ya da köprüle.',
            'Parafudr (aşırı gerilim koruma cihazı, SPD) varsa devreden ayır: test gerilimi onun çalışma geriliminin üstünde olabilir ve yanlış düşük okuma verir ya da onu zorlar.',
            'Panodaki elektronik elemanları (gerilim rölesi, zaman rölesi, enerji analizörü, süzme sayaç) test gerilimi görecek taraftaysa ayır. Dağıtım şirketinin **mühürlü sayacına dokunma**: ana şalter açıkken (OFF) sayaç zaten ölçümün dışında kalır.',
            'Linye sigortalarını ve RCD\'leri **kapalı (ON)** konuma getir ki test gerilimi hattın tamamına ulaşsın. Anahtarları da kapat (ON); açık bir anahtarın arkasındaki kablo test edilmemiş olur.',
            'Ölçerin uçlarını birbirine değdirip sıfır, ayırıp sonsuz okuduğunu kontrol et (alet testi).',
          ],
        },
        { fig: figIso(), caption: 'Yalıtım ölçümü bağlantıları: L–N, L–PE, N–PE ayrı ayrı ölçülür. Hızlı tarama için L ve N köprülenip toplu olarak PE\'ye karşı ölçülebilir (L+N – PE); yükleri ayıramadığın devrede L ile N arasına gerilim uygulamadığı için cihazlar açısından en güvenli yöntemdir.' },
        { h: 'Ölçüm bağlantıları' },
        { list: [
          '**L – N:** Faz ile nötr arası. Yalnız bütün yükler ayrıkken anlamlıdır; bağlı bir lamba sıfıra yakın okutur.',
          '**L – PE:** Faz ile koruma iletkeni arası. Duvara çakılmış bir vida faz iletkenini metal kutuya değdiriyorsa burada yakalanır.',
          '**N – PE:** Nötr ile koruma iletkeni arası. Gözden kaçan en önemli ölçümdür: buatta nötrün PE\'ye değmesi ya da komşu devrenin nötrüyle karışması RCD\'yi attırır ama sigortayı attırmaz. Bu ölçüm için ana panoda N bağlantısını ayırman gerekebilir (TN-C-S sistemde N ve PE binaya girişte birleşiktir; birleşim noktasından sonraki N barası ayrılmadan N–PE ölçülemez).',
          '**(L+N) – PE:** Faz ve nötr köprülenip birlikte PE\'ye karşı ölçülür. Hızlı ve cihaz dostu; ama L–N arası kusurları göremez. Devrede PE\'ye bağlı bir parafudr ya da filtre kalmışsa değer yanlış düşük çıkar. Bunları sökmek mümkün değilse standart (TS HD 60364-6) test gerilimini 250 V\'a düşürmene izin verir; sınır yine 1 MΩ\'dur.',
          'Üç fazlı devrede: L1–L2, L2–L3, L3–L1, her faz – N ve her faz – PE, ayrıca N – PE.',
        ] },
        {
          example: {
            title: 'Toplu ölçümde paralel devreler',
            q: `Panoda ana şalterin çıkışında (L+N) – PE ölçümü yaptın; beş linye aynı anda ölçülüyor. Linyeleri tek tek ölçünce şu değerleri buluyorsun: ${isoCircuits.map((r) => fmt(r, 1)).join(' / ')} MΩ. Toplu ölçümde ne okursun, hangi devre sorunlu?`,
            given: isoCircuits.map((r, i) => `Devre ${i + 1}: ${fmt(r, 1)} MΩ`),
            steps: [
              'Toplu ölçümde devrelerin yalıtım dirençleri **paralel** bağlıdır; toplam değer en küçük olandan da küçüktür.',
              `1/R = ${isoCircuits.map((r) => `1/${fmt(r, 1)}`).join(' + ')} = ${fmt(1 / isoTotal, 3)} 1/MΩ.`,
              `R(toplam) = ${fmt(isoTotal, 2)} MΩ. Bu değer 1 MΩ sınırını geçiyor ama tek tek devrelerin hepsinden düşük.`,
              `En küçük değerli devre (${fmt(Math.min(...isoCircuits), 1)} MΩ) yeni bir tesisat için şüphelidir: sınırın üstünde olsa da diğerlerinden çok düşük; o devrede bağlı kalmış bir cihaz ya da nemli bir buat aranmalı.`,
            ],
            result: `Toplu okuma ≈ ${fmt(isoTotal, 2)} MΩ. Toplu ölçüm tek tek devreleri gizler; toplu değer düşükse devreleri ayırarak hangi linyenin değeri düşürdüğünü bul.`,
          },
        },
        { checklist: { id: 'test-yalitim-hazirlik', title: 'Yalıtım ölçümüne basmadan önce', items: [
          'Ana şalter açık (OFF), kilitli ve etiketli; gerilim yokluğu doğrulandı.',
          'İkinci kaynaklar (jeneratör, UPS, güneş eviricisi) ayrıldı.',
          'Bütün fişler çekildi; kombi, ocak, termosifon gibi sabit cihazlar ayrıldı ya da "L+N – PE" ölçülecek diye not alındı.',
          'Lambalar söküldü, LED sürücü, dimmer ve sensörler devreden çıkarıldı.',
          'Parafudr devreden ayrıldı.',
          'Linye sigortaları, RCD\'ler ve duvar anahtarları kapalı (ON) konumda.',
          'Test gerilimi doğru seçildi (230/400 V devrede 500 V DC).',
          'Binadaki herkese "kimse dokunmasın" denildi.',
        ] } },
        { box: 'warn', title: 'Ölçümden sonra deşarj', text: 'Uzun bir kablo, 500 V DC ile ölçüldükten sonra bir kondansatör gibi yük tutar. İyi yalıtım ölçerler ölçüm bitince devreyi kendisi boşaltır; uçları hemen sökme, aletin deşarj göstergesi sönene kadar bekle. Ölçüm sırasında devreye kimsenin dokunmadığından emin ol: 500 V DC canlı ölçüm sırasında çarpar.' },
        { box: 'mistake', title: 'Bağlı yükle "düşük yalıtım" alarmı', text: 'Ölçerin 0,02 MΩ gösterdiği bir aydınlatma devresinde saatlerce arıza aranır, sonunda bir koridorda sökülmemiş LED panelin sürücüsünün L–N ölçümüne girdiği anlaşılır. Önce hazırlık listesini kontrol et, sonra arıza ara.' },
        { box: 'tip', title: 'Nem şüphesi', text: 'Yeni sıvanmış bir binada ilk ölçümler duvarlar kurumadan düşük çıkabilir. Değer sınırın altındaysa nedenini bulmadan enerji verme; sınırın biraz üstünde ama beklenenden düşükse birkaç gün sonra ölçümü tekrarla ve iki değeri rapora yaz.' },
      ],
    },
    // ============================================================ 4
    {
      id: 'polarite-toprak',
      title: 'Polarite ve toprak elektrodu direnci',
      blocks: [
        { h: 'Polarite kontrolü' },
        { p: 'Polarite, fazın olması gereken yerde olması demektir. Üç soru sorulur: **(1)** Tek kutuplu anahtarlar ve sigortalar fazı mı kesiyor? **(2)** Duy bağlantısında faz, duyun ortadaki (dip) kontağına mı gidiyor? **(3)** Prizlerde faz ve nötr bağlantısı projedeki düzene uygun mu, toprak ucu doğru klemenste mi?' },
        { p: 'Anahtar nötrü keserse lamba yine söner; kullanıcı bir şey fark etmez. Ama lamba sönükken armatürde faz vardır: ampul değiştiren kişi duyun içine dokunduğunda çarpılır. Sigorta nötrdeyse, sigorta attığında devre "kapalı" görünür ama faz hâlâ prizlerdedir. Bu yüzden polarite hatası, çalışan ama tehlikeli bir tesisat üretir.' },
        { steps: [
          'Gerilimsiz ölçüm (önerilen): R1+R2 ölçümündeki köprüyü (linye fazı – PE) yerinde bırak. Her anahtarı kapatıp açarak armatür uçlarında L–PE ölç: anahtar kapalıyken düşük direnç, açıkken sonsuz okumalısın. Okuma anahtardan etkilenmiyorsa anahtar nötrü kesiyordur.',
          'Duylarda: köprülüyken duyun dip kontağı ile PE arasında düşük direnç, duyun yan (vida) kısmı ile PE arasında sonsuz okumalısın.',
          'Prizlerde: köprü fazdayken priz deliklerinden hangisinin PE\'ye düşük direnç gösterdiğini bul; bu faz deliğidir. Projedeki düzenle (genellikle önden bakışta sağ delik faz) karşılaştır ve tüm binada tutarlı olsun.',
          'Gerilimli doğrulama (tesisat test cihazı ile): enerji verildikten sonra priz test cihazı ya da çevrim empedansı ölçeri polarite hatasını ayrıca gösterir. Faz kalemi yalnız kabaca fikir verir; ölçüm aleti yerine geçmez.',
        ] },
        { box: 'note', title: 'Schuko prizde polarite', text: 'Türkiye\'de yaygın olan topraklı (Schuko tipi) priz simetriktir; fiş ters de takılabilir. Bu yüzden cihaz açısından faz/nötr yönü garanti değildir. Yine de tesisatta tutarlılık önemlidir: tüm prizleri aynı düzende bağla, ölçüm ve arıza aramada işin kolaylaşır. Asıl kritik olan, toprak klemensinin PE\'ye bağlı olması ve anahtarın/sigortanın fazı kesmesidir.' },
        { box: 'mistake', title: 'Vavien ve ara anahtarda karışan uçlar', text: 'Vavien devresinde ortak uca faz yerine gezgin uçlardan biri bağlanırsa lamba bazı konumlarda yanmaz; bunu fark edip "nötrü anahtara da verelim" diye çözmeye çalışmak polarite hatası üretir. Bağlantı şemasına dön: bkz. **Anahtar, priz ve aydınlatma bağlantıları** bölümü.' },
        { h: 'Toprak elektrodu direnci' },
        { p: 'Toprak elektrodu (temel topraklaması, çubuk ya da şerit elektrot) direnci özellikle **TT sisteminde** belirleyicidir: orada arıza akımı topraktan geçerek kaynağa döner ve korumayı genellikle kaçak akım rölesi sağlar. TN sistemlerinde ise arıza akımı PE iletkeni üzerinden döner; elektrot direnci yine ölçülür ve kaydedilir ama otomatik açmayı esas olarak çevrim empedansı belirler. Ölçüm yöntemleri (üç uçlu düşüş gerilimi yöntemi, pens tipi ölçer, şebeke çevrimi yöntemi) ve hesaplar **Topraklama ve eşpotansiyel** bölümünde ayrıntılı anlatılır; burada yalnız test sırasındaki yeri ve yorumu var.' },
        { formula: 'R<sub>A</sub> · I<sub>Δn</sub> ≤ 50 V', where: 'TT sistemde RCD ile korumanın koşulu. R<sub>A</sub>: elektrot ve koruma iletkenlerinin toplam direnci (Ω), I<sub>Δn</sub>: RCD\'nin anma kaçak akımı (A), 50 V: genel koşullarda izin verilen dokunma gerilimi.' },
        {
          table: {
            head: ['RCD anma kaçak akımı IΔn', 'Formülden en büyük RA', 'Sahada hedeflenen'],
            rows: [
              ['30 mA', `${fmt(raMax30, 0)} Ω`, 'Toprak kararlılığı için çok daha düşük; yönetmelik/projede verilen değer'],
              ['100 mA', `${fmt(50 / 0.1, 0)} Ω`, 'Aynı'],
              ['300 mA', `${fmt(raMax300, 0)} Ω`, 'Aynı'],
            ],
          },
        },
        { p: 'Formülün verdiği değer yüksektir; ama toprak direnci mevsime, neme ve donmaya göre değişir, elektrot zamanla korozyona uğrar. Bu yüzden sahada formülün izin verdiğinin çok altında bir değer hedeflenir ve yürürlükteki **Elektrik Tesislerinde Topraklamalar Yönetmeliği**\'nin ve projenin öngördüğü değer esas alınır. Ölçümü mümkünse toprağın kuru olduğu dönemde yap ve ölçüm koşullarını (tarih, hava, yöntem) rapora yaz.' },
        { box: 'warn', title: 'Elektrodu sökerek ölçme', text: 'Üç uçlu yöntemde ölçülen elektrot çoğu zaman tesisattan ayrılır. Ayırdığın sürece binanın topraklaması yoktur: enerjiyi kes ya da ölçümü kısa tut, kimsenin tesisatta çalışmadığından emin ol, ölçüm bitince bağlantıyı yeniden sıkıp sürekliliğini kontrol et.' },
      ],
    },
    // ============================================================ 5
    {
      id: 'cevrim-empedansi',
      title: 'Çevrim empedansı ve beklenen kısa devre akımı',
      blocks: [
        { p: 'Bir cihazın gövdesine faz değdiğinde arıza akımı şu yolu izler: trafo sargısı → şebeke faz iletkeni → pano → linye fazı (R1) → arıza noktası → koruma iletkeni (R2) → pano PE barası → şebekenin PEN/PE yolu → trafo yıldız noktası. Bu yolun toplam empedansına **arıza çevrim empedansı Zs** denir. Zs küçükse arıza akımı büyük olur ve sigorta manyetik bölgesinde anında açar; Zs büyükse akım küçük kalır, sigorta termik bölgede dakikalarca bekleyebilir ve gövde bu süre boyunca tehlikeli gerilimde kalır.' },
        { fig: figLoop(), caption: 'Arıza çevrimi (TN sistemi): akım faz iletkeninden gider, koruma iletkeninden döner. Zs = Ze (panoya kadar dış çevrim) + R1 + R2.' },
        { formula: 'Z<sub>s</sub> · I<sub>a</sub> ≤ U<sub>0</sub>', where: 'Z<sub>s</sub>: arıza çevrim empedansı (Ω), I<sub>a</sub>: koruma cihazının gereken sürede (son devrelerde 230 V için 0,4 s) açmasını sağlayan akım (A), U<sub>0</sub>: faz–toprak anma gerilimi, 230 V.' },
        { p: 'Otomatik sigortalarda (MCB, TS EN 60898-1) I<sub>a</sub> olarak **ani açma (manyetik) akımının üst sınırı** alınır, çünkü bu akımda sigorta 0,1 s\'den kısa sürede açar: B eğrisinde 5·In, C eğrisinde 10·In, D eğrisinde 20·In. Örneğin B16 için Ia = 5 · 16 = 80 A, dolayısıyla Zs ≤ 230 / 80 ≈ ' + fmt(b16, 2) + ' Ω. C16 için Ia = 160 A ve Zs ≤ ' + fmt(c16, 2) + ' Ω. C eğrisi aynı anma akımında iki kat daha düşük Zs ister; uzun hatlarda C sigorta kullanmak bu yüzden sorun çıkarır.' },
        {
          table: {
            head: ['MCB In', 'B eğrisi Ia → Zs en çok', 'C eğrisi Ia → Zs en çok', 'B: ölçümde hedef (×0,8)', 'C: ölçümde hedef (×0,8)'],
            rows: zsRows,
          },
        },
        { box: 'note', title: '0,8 katsayısı neden?', text: 'Ölçümü soğuk kabloda yaparsın; arıza anında kablo çalışma sıcaklığındadır (PVC için 70 °C) ve direnci yaklaşık %20 artar. Ayrıca şebeke gerilimi ölçüm anındakinden düşük olabilir. Bu yüzden sahada ölçülen Zs\'nin tablo sınırının **0,8 katını** geçmemesi yaygın bir pratik kuraldır. Tablodaki son iki sütun bu hedefleri verir.' },
        { h: 'Ölçüm nasıl yapılır' },
        { steps: [
          'Önce panoda **Ze** (dış çevrim empedansı) ölç: ana şalterin giriş tarafında faz ile ana topraklama barası arası. Bu ölçüm canlıdır, yetkili kişi yapar. Normalde topraklama bağlantıları yerindeyken ölç ve rapora "bağlantılar yerinde" diye yaz. Paralel yolları (su borusu, bina demiri) dışarıda bırakmak için ana topraklama iletkenini ayırman gerekiyorsa **önce ana şalteri kapatıp bütün tesisatı enerjisiz bırak**; topraksız kalan binaya enerji verilmez. Bağlantıyı geri takıp sıkmadan ana şalteri açma.',
          'Sonra her linyenin en uzak noktasında **Zs** ölç: priz test cihazının fişini prize tak ya da üç uçlu ucu (L, N, PE) bağla.',
          'RCD\'li devrede cihazın "RCD\'yi attırmayan" (no-trip, düşük akımlı) çevrim modunu seç. Normal modda test akımı RCD\'yi attırır.',
          'Okunan Zs\'yi tablodaki hedefle karşılaştır. Ölçülen Zs ile hesaplanan Ze + (R1+R2) arasındaki fark büyükse (ör. 0,2 Ω\'dan fazla) bir yerde gevşek bağlantı aranmalıdır.',
          'Aynı ölçümde cihaz **beklenen arıza akımını** (PFC) ve L–N arasında **beklenen kısa devre akımını** (PSC) verir; ikisinden büyüğünü rapora yaz.',
        ] },
        { box: 'tip', title: 'Ölçmeden önce hesapla', text: `Ze genellikle elektrik dağıtım şirketinden ya da önceki ölçümden bilinir (konutta 0,2–0,8 Ω arası sık görülür). Ze\'ye R1+R2 ekleyerek beklenen Zs\'yi önceden yazarsan, ölçümde sapma olduğunda hemen fark edersin. Gerilimsiz R1+R2 ölçümü bu yüzden çok değerlidir: canlı ölçüm yapamadığın yerde bile Zs\'yi hesaplayabilirsin.` },
        {
          example: {
            title: 'Priz linyesinde Zs kontrolü',
            q: `Panoda Ze = ${fmt(ZE, 2)} Ω ölçtün. Mutfak priz linyesi B16 sigortalı, R1+R2 = ${fmt(ex1.r12, 2)} Ω (önceki örnek). Zs koşulu sağlanıyor mu, arızada ne kadar akım akar?`,
            given: [`Ze = ${fmt(ZE, 2)} Ω`, `R1+R2 = ${fmt(ex1.r12, 2)} Ω`, 'B16 → Ia = 80 A', 'U0 = 230 V'],
            steps: [
              `Soğuk kabloda Zs = Ze + R1 + R2 = ${fmt(ZE, 2)} + ${fmt(ex1.r12, 2)} = ${fmt(zsCalc, 2)} Ω.`,
              `Sıcak kablo için R1+R2 yaklaşık ×1,2: Zs(sıcak) ≈ ${fmt(ZE, 2)} + ${fmt(ex1.r12 * 1.2, 2)} = ${fmt(zsHot, 2)} Ω.`,
              `B16 için Zs en çok 230/80 = ${fmt(b16, 2)} Ω; ölçüm hedefi 0,8 · ${fmt(b16, 2)} = ${fmt(b16 * 0.8, 2)} Ω.`,
              `${fmt(zsCalc, 2)} Ω < ${fmt(b16 * 0.8, 2)} Ω → koşul rahatça sağlanıyor.`,
              `Beklenen arıza akımı Ik ≈ 230 / ${fmt(zsCalc, 2)} ≈ ${fmt(ikEx, 0)} A; bu, B16\'nın 80 A\'lik ani açma eşiğinin yaklaşık ${fmt(ikEx / 80, 1)} katı, sigorta anında açar.`,
            ],
            result: `Zs ≈ ${fmt(zsCalc, 2)} Ω, uygun. Aynı hat C16 ile korunsaydı sınır ${fmt(c16, 2)} Ω (hedef ${fmt(c16 * 0.8, 2)} Ω) olurdu; yine geçerdi ama pay çok daralırdı.`,
          },
        },
        {
          example: {
            title: 'Uzun bahçe hattında yüksek Zs',
            q: `Bahçe aydınlatma ve priz hattı ${fmt(garden.s, 1)} mm², ${garden.len} m; yük ${garden.load} A. Hat **C16** ile korunuyor ve 30 mA RCD\'den geçiyor. Panoda Ze = ${fmt(ZE, 2)} Ω, hat sonunda Zs = ${fmt(garden.zs, 2)} Ω ölçtün. Ne yaparsın?`,
            given: [`ℓ = ${garden.len} m, ${fmt(garden.s, 1)} mm²`, `Ölçülen Zs = ${fmt(garden.zs, 2)} Ω`, `C16 sınırı ${fmt(c16, 2)} Ω`, `Yük ${garden.load} A`, 'RCD 30 mA var'],
            steps: [
              `Önce ölçüm mantıklı mı? R1+R2 = 2 · ${garden.len} · ${fmt(RHO[2.5], 2)} mΩ = ${fmt(garden.r12, 2)} Ω; hesap Zs = ${fmt(ZE, 2)} + ${fmt(garden.r12, 2)} = ${fmt(garden.calc, 2)} Ω. Ölçülen ${fmt(garden.zs, 2)} Ω bununla uyumlu: gevşek bağlantı yok, hat gerçekten uzun.`,
              `${fmt(garden.zs, 2)} Ω > ${fmt(c16, 2)} Ω: arıza akımı ${fmt(garden.ik, 0)} A, C16\'nın kesin ani açma değeri olan 160 A\'in altında. Sigorta 0,4 s içinde açmayı garanti etmiyor.`,
              'Gövde kaçağında 30 mA RCD yine açar. Ama yalnız RCD\'ye güvenmek, RCD arızalanırsa korumasız kalmak demektir; L–N kısa devresinde de RCD hiçbir şey görmez, işi sigorta yapmak zorundadır.',
              `Yükün kalkış akımı düşükse sigortayı **B16** yap: sınır ${fmt(b16, 2)} Ω, ölçüm hedefi ${fmt(b16 * 0.8, 2)} Ω; ${fmt(garden.zs, 2)} Ω rahatça geçer.`,
              `Gerilim düşümü ayrı bir sorun: ${garden.load} A\'de %${fmt(garden.du, 1)}. Yönetmeliğin aydınlatma ve priz sınırı %1,5; bunu tutturmak için ${garden.s15} mm² gerekir (%${fmt(duPct(garden.len, garden.load, garden.s15), 1)}). Bkz. **Kablolar ve kesit seçimi**.`,
            ],
            result: `C16 ile koşul sağlanmıyor, B16 ile sağlanıyor. Ama hat ${garden.load} A için ince: kalıcı çözüm kesiti ${garden.s15} mm²\'ye büyütmek ya da bahçeye kalın kesitli tek hatla tali pano çekip kısa linyeler yapmaktır.`,
          },
        },
        {
          calc: {
            title: 'Zs uygunluk kontrolü',
            inputs: [
              { k: 'in', label: 'Sigorta anma akımı In', v: 16, unit: 'A' },
              { k: 'k', label: 'Eğri', v: 5, options: [[5, 'B (5·In)'], [10, 'C (10·In)'], [20, 'D (20·In)']] },
              { k: 'zs', label: 'Ölçülen Zs', v: 0.8, unit: 'Ω' },
            ],
            out: (v) => {
              if (!(v.in > 0) || !(v.zs > 0) || !(v.k > 0)) return 'Pozitif bir anma akımı ve Zs gir.';
              const ia = v.k * v.in;
              const zmax = U0 / ia;
              const ik = U0 / v.zs;
              const ok = v.zs <= 0.8 * zmax;
              const edge = !ok && v.zs <= zmax;
              return `Ia = ${fmt(ia, 0)} A → Zs en çok **${fmt(zmax, 2)} Ω**, ölçüm hedefi (×0,8) **${fmt(0.8 * zmax, 2)} Ω**.\nBeklenen arıza akımı ≈ ${fmt(ik, 0)} A (${fmt(ik / ia, 1)} × Ia).\nSonuç: ${ok ? '**UYGUN**' : edge ? '**SINIRDA** — sıcak kabloda koşul bozulabilir; kesit/sigorta gözden geçir.' : '**UYGUN DEĞİL** — sigortayı küçült, kesiti büyüt ya da hattı kısalt.'}`;
            },
          },
        },
        { h: 'Beklenen kısa devre akımı ve kesme kapasitesi' },
        { p: 'Panonun girişinde ölçülen beklenen kısa devre akımı (PSC, L–N) ve beklenen arıza akımı (PFC, L–PE), panodaki koruma cihazlarının **kesme kapasitesinden** küçük olmalıdır. Konut tipi otomatik sigortalar genellikle 4,5 kA, 6 kA ya da 10 kA kesme kapasitelidir. Trafoya yakın binalarda giriş kısa devre akımı birkaç kA\'yı bulabilir; 6 kA\'lik sigortanın önünde 8 kA ölçüyorsan sigorta, ilk ağır kısa devrede açamadan patlayabilir. Bu durumda daha yüksek kesme kapasiteli cihaz ya da öne yerleştirilmiş, eşgüdümlü (back-up) bir koruma gerekir; bkz. **Sigortalar, kaçak akım ve aşırı gerilim**.' },
        { box: 'mistake', title: 'Ölçüm uçlarını prizde sallamak', text: 'Zs ölçümünde ondalıkların önemi büyüktür. Gevşek oturan bir fiş, oksitli bir priz kontağı ölçüme 0,1–0,5 Ω ekler. Aynı noktada iki ölçüm yap; arasında büyük fark varsa önce temas sorununu gider. Bu, aynı zamanda prizin kontak yayının yorulduğunu da gösterebilir.' },
      ],
    },
    // ============================================================ 6
    {
      id: 'rcd-faz-fonksiyon',
      title: 'Kaçak akım rölesi testi, faz sırası ve fonksiyon testleri',
      blocks: [
        { checklist: { id: 'test-gerilimli-oncesi', title: 'Enerji verip gerilimli teste geçmeden önce', items: [
          'Gözle muayene, PE sürekliliği, yalıtım ve polarite testleri bitti, sonuçlar yazıldı.',
          'R1+R2 ölçümünün geçici köprüsü söküldü (köprünün etiketi elinde).',
          'Sökülen iletkenler geri takıldı, vidalar torkla sıkıldı.',
          'Bütün kutu kapakları ve pano körlükleri takılı; açıkta gerilimli uç yok.',
          'Bütün linye sigortaları açık (OFF); enerji tek tek verilecek.',
          'Ölçü aleti en az CAT III 300 V, uçları ve kabloları sağlam.',
          'Eldiven ve gözlük takılı, tesisatta başka çalışan yok.',
        ] } },
        { h: 'Kaçak akım rölesi (RCD) testi' },
        { p: 'Kaçak akım rölesi, fazdan giden ve nötrden dönen akım arasındaki farkı izler; fark anma kaçak akımına (IΔn) ulaşınca açar. 30 mA\'lik RCD insanı doğrudan temasa karşı **ek koruma** olarak, 300 mA\'lik RCD yangına karşı korur. RCD\'nin üzerindeki test butonu yalnız mekanizmanın çalıştığını gösterir; **hangi akımda ve ne kadar sürede** açtığını göstermez. Bunu RCD test cihazı ölçer: cihaz faz ile PE arasından kontrollü bir kaçak akım akıtır ve açma süresini milisaniye olarak verir.' },
        {
          table: {
            head: ['Test akımı', 'Genel tip (G) RCD', 'Seçici tip (S) RCD', 'Ne gösterir'],
            rows: [
              ['½ × IΔn (30 mA için 15 mA)', 'Açmamalı', 'Açmamalı', 'Aşırı hassas, gereksiz atan RCD\'yi yakalar'],
              ['1 × IΔn (30 mA)', '≤ 300 ms', '130–500 ms', 'Anma akımında açma süresi'],
              ['5 × IΔn (150 mA)', '≤ 40 ms', '50–150 ms', 'Gerçek bir çarpılmada hızlı açma'],
              ['Rampa (artan akım)', 'Açma akımı IΔn/2 ile IΔn arasında', 'Aynı', 'Gerçek açma eşiği (ör. 22 mA)'],
            ],
          },
        },
        { steps: [
          'Test cihazını RCD\'nin korumasındaki bir prize tak; önce ½ × IΔn testi yap: RCD açmamalı.',
          'Test akımı fazını 0° seç ve 1 × IΔn testi yap; süreyi oku. Sonra 180° ile tekrarla: bazı RCD\'ler bir yarım dalgada daha yavaş açar. Kötü olan değeri rapora yaz.',
          '5 × IΔn testini 0° ve 180° ile yap; 40 ms\'yi aşmamalı (genel tip).',
          'Rampa testiyle gerçek açma akımını ölç (ör. 30 mA\'lik RCD için 18–28 mA tipiktir).',
          'Son olarak RCD\'nin kendi test butonuna bas ve açtığını gör. Kullanıcıya bu butona belirli aralıklarla (genellikle üretici ayda bir ya da üç ayda bir önerir) basmasını öğret.',
          'Seçici (S) RCD ile arkasındaki genel RCD birlikte kullanılıyorsa, alttaki RCD\'yi test ederken üsttekinin açmadığını da gözle; seçicilik kontrolü budur.',
        ] },
        { box: 'warn', title: 'Test sırasında gövdeler', text: 'RCD testi sırasında test akımı PE üzerinden akar; Zs yüksekse aynı devredeki metal gövdeler kısa süre için dokunma gerilimine çıkabilir. İyi test cihazları önce dokunma gerilimini (UL) ölçer ve 50 V\'u aşacaksa testi başlatmaz. Test sırasında kimsenin devredeki cihazlara dokunmadığından emin ol.' },
        { box: 'mistake', title: 'RCD tipini yanlış okumak', text: 'AC tipi RCD yalnız sinüs kaçak akımlarını algılar. Çamaşır makinesi, evirici klima, şarj cihazı gibi elektronik yükler darbeli DC kaçak üretebilir; bunlar için en az A tipi, elektrikli araç şarjı ve bazı eviriciler için uygun tip (B ya da üreticinin istediği) gerekir. Test cihazında da test akımı biçimini (AC / darbeli DC) RCD tipine göre seç.' },
        { h: 'Faz sırası' },
        { p: 'Üç fazlı tesisatta faz sırası (L1–L2–L3 saat yönü dönen alan) motorların dönüş yönünü belirler. Pompa, fan, asansör, kompresör ters dönerse hem işini yapmaz hem de zarar görebilir. Faz sırası göstergesi üç uca bağlanır ve sırayı ışık ya da dönen disk ile gösterir. Panonun girişinde ve her üç fazlı prizde (ör. 5 kutuplu sanayi prizi) ölç; tüm prizlerde sıra aynı olmalı. Yeni tesisatta sıra **bütün** noktalarda tersse iki fazın yerini panonun girişinde değiştir; yoksa sonradan bağlanan her motor ters döner. Yalnız bir priz ya da bir motor tersse yalnız onu düzelt. Çalışan bir tesiste girişteki fazları değiştirme: o ana kadar doğru dönen bütün motorlar ters döner. Bkz. **Üç faz, motorlar ve kumanda**.' },
        { h: 'Gerilim düşümü ölçümü' },
        { p: 'Gerilim düşümü, kablonun direnci yüzünden uçta kaybolan gerilimdir. Hat sonuna bilinen bir yük (ör. 2–3 kW ısıtıcı) bağlarsın, akımı pensle okursun ve gerilimi **aynı anda panoda ve hat sonunda** ölçersin. İki okumanın farkı o linyenin düşümüdür. Yalnız hat sonunda "boşta–yüklü" farkına bakarsan içine kolon hattının ve şebekenin düşümü de girer, suçu yanlış kabloya atarsın.' },
        { fig: figDrop(), caption: 'Gerilim düşümü ölçümü: yük bağlıyken V1 panoda, V2 hat sonunda okunur. Tek voltmetren varsa iki noktayı arka arkaya ölç ve birkaç kez tekrarla; şebeke o arada oynayabilir.' },
        {
          example: {
            title: 'Ölçerek gerilim düşümü bulmak',
            q: `2,5 mm² atölye priz hattının sonuna ${vd.I} A\'lik bir ısıtıcı bağladın. Boşta her yerde ${vd.empty} V okunuyordu; ısıtıcı çalışırken panoda ${fmt(vd.panel, 1)} V, hat sonunda ${fmt(vd.end, 1)} V okuyorsun. Linyenin düşümü yüzde kaç, hat direnci (gidiş-dönüş) ne kadar?`,
            given: [`U(boş) = ${vd.empty} V`, `V1 (pano, yüklü) = ${fmt(vd.panel, 1)} V`, `V2 (hat sonu, yüklü) = ${fmt(vd.end, 1)} V`, `I = ${vd.I} A`],
            steps: [
              `Linyenin düşümü: ΔU = ${fmt(vd.panel, 1)} − ${fmt(vd.end, 1)} = ${fmt(vd.line, 1)} V. Panodan önceki düşüm ${fmt(vd.grid, 1)} V; o kısım kolon hattı ve şebekeye ait.`,
              `Yüzde düşüm = ${fmt(vd.line, 1)} / 230 · 100 ≈ %${fmt(vd.pct, 1)}.`,
              `Hat direnci (L+N) = ΔU / I = ${fmt(vd.line, 1)} / ${vd.I} ≈ ${fmt(vd.R, 2)} Ω. 2,5 mm² kabloda bu yaklaşık ${fmt(vd.len, 0)} m hatta karşılık gelir; gerçek boy bundan çok kısaysa yolda gevşek bir ek var demektir.`,
              `Hat 16 A ile yüklenirse düşüm ≈ ${fmt(vd.at16, 1)} V (≈ %${fmt(vd.pct16, 1)}).`,
            ],
            result: `Linyenin düşümü ${vd.I} A\'de ≈ %${fmt(vd.pct, 1)}. Yönetmeliğin priz devreleri için verdiği %1,5 sınırını aşıyor; TS HD 60364-5-52\'nin %5\'lik önerisinin içinde kalıyor. Türkiye\'de projeyi bağlayan yönetmeliktir: önce ekleri kontrol et, sorun ek değilse kesiti büyüt.`,
          },
        },
        { h: 'Fonksiyon testleri' },
        { list: [
          'Her anahtar, vavien ve ara anahtar tüm konumlarda doğru lambayı yakıp söndürüyor mu?',
          'Merdiven otomatı, zaman rölesi, hareket sensörü ayar süresine uyuyor mu?',
          'Kontaktörlü devrelerde start/stop, acil stop, termik açma, kilitleme (ör. yön değiştirmede iki kontaktör aynı anda çekmiyor) doğru mu?',
          'Acil aydınlatma armatürleri şebeke kesilince yanıyor ve gereken süre dayanıyor mu?',
          'Pano etiketleri gerçeği gösteriyor mu? Her sigortayı tek tek kapatıp hangi odanın gittiğini kontrol et.',
          'Ana şalter ve RCD\'ler kolayca açılıp kapanıyor mu; kapaklar kapanıyor mu?',
        ] },
        { box: 'tip', title: 'Etiket testi kullanıcıyla', text: 'Sigortaları tek tek kapatırken kullanıcı ya da çırak odaları gezsin ve telsizle/telefonla haber versin. Yanlış etiket en çok gece yarısı bir arızada can sıkar; teslimden önce düzelt.' },
      ],
    },
    // ============================================================ 7
    {
      id: 'daire-testi',
      title: 'Baştan sona: bir daireyi test etmek',
      blocks: [
        { p: 'Testleri tek tek bilmek yetmez; sahada mesele onları **boşa söküp takmadan** sıraya koymaktır. Aşağıdaki akış, 8–10 linyeli bir dairede iki kişinin yarım günde bitirebileceği bir düzendir. Aynı köprüyle üç işi birden görürsün: PE sürekliliği, R1+R2 ve polarite.' },
        {
          table: {
            head: ['Adım', 'Nerede', 'Ne yaparsın', 'Geçer işareti'],
            rows: [
              ['1', 'Bütün daire', 'Kapaklar açıkken gözle muayene, fotoğraf, devre listesi', 'Her linyenin kesiti ve sigortası listede'],
              ['2', 'Pano', 'Birinci linyenin fazını PE barasına köprüle, etiketi as', 'Köprü tek linyede; ötekiler ayrık'],
              ['3', 'Odalar', 'O linyenin her noktasında L–PE ölç, anahtarı açıp kapat', 'Değer uzaklaştıkça artar; anahtar açıkken sonsuz'],
              ['4', 'Pano', 'Köprüyü sıradaki linyeye taşı; bütün linyeler bitince köprüyü sök', 'Köprü çantada'],
              ['5', 'Pano', 'Yük ayırma listesini uygula, linye linye yalıtım ölç', 'L–N, L–PE, N–PE ≥ 1 MΩ; yeni işte yüzlerce MΩ'],
              ['6', 'Pano', 'Sigortalar OFF iken enerji ver; Ze, PSC, PFC ölç', 'Kısa devre akımı kesme kapasitesinin altında'],
              ['7', 'Pano → odalar', 'Linyeleri tek tek aç; en uzak noktada Zs, gerilim ve kutup', 'Zs hedefin altında, hesapla uyumlu'],
              ['8', 'Pano', 'Her RCD için ½×, 1×, 5×, rampa ve test butonu', '1× ≤ 300 ms, 5× ≤ 40 ms'],
              ['9', 'Bütün daire', 'Fonksiyon turu, etiket turu', 'Her sigorta yazdığı odayı kesiyor'],
              ['10', 'Masada', 'Raporu tamamla, imzala, bir nüshayı panoya bırak', 'Her satırda sayı var'],
            ],
          },
        },
        { box: 'tip', title: 'Uzun kablolu uç', text: 'Bir makaraya sarılı 30–50 m\'lik tek damarlı kabloyla PE barasını odalara taşıyabilirsin. Köprü kurmadan yalnız PE sürekliliğini (R2) ölçmek için pratiktir. Önce makaranın kendi direncini sıfırlamayı unutma: 50 m 1,5 mm² iletken tek başına ' + fmt((50 * RHO[1.5]) / 1000, 2) + ' Ω okur.' },
        { h: 'Şunu ölçersen → şunu yap' },
        {
          table: {
            head: ['Okuduğun', 'En olası neden', 'İlk yapacağın'],
            rows: [
              ['R1+R2 bir noktada birden yükseliyor', 'O noktanın klemensi gevşek ya da iletken kıl telle tutuyor', 'O priz/buatı aç, ucu yeniden hazırla, sık, tekrar ölç'],
              ['R1+R2 bir noktada sonsuz', 'PE ya da faz o noktaya gelmiyor; buatta bağlanmamış', 'Bir önceki noktanın buatına dön'],
              ['Anahtar açıkken de düşük direnç', 'Anahtar nötrü kesiyor ya da köprülenmiş', 'Buatta anahtar dönüşünü izle, fazı anahtardan geçir'],
              ['L–N yalıtımı kΩ düzeyinde, ötekiler iyi', 'Hatta takılı kalmış yük', 'Yük listesine dön; fiş, LED sürücü, zil trafosu ara'],
              ['N–PE yaklaşık 0 Ω', 'Buatta N ile PE karışmış ya da prizde köprü var', 'Linye nötrünü ayır, yarılayarak ara'],
              ['Yalıtım yağmurdan sonra düşüyor', 'Dış buat ya da bahçe armatürü su alıyor', 'Dış mekân linyesini ayırıp tekrar ölç'],
              ['Zs hesaptan 0,2 Ω\'dan fazla büyük', 'Gevşek bağlantı, yorgun priz kontağı', 'Başka prizde ölç; sonra panodaki vidaları kontrol et'],
              ['RCD 1×IΔn\'de açmıyor', 'Yanlış dalga biçimi seçili ya da RCD bozuk', 'Yükleri ayırıp tekrarla; yine açmıyorsa değiştir'],
              ['RCD ½×IΔn\'de açıyor', 'Devrede zaten sürekli kaçak var ya da röle aşırı duyarlı', 'Yükleri ayırıp tekrarla; kaçak pensiyle bak'],
            ],
          },
        },
        {
          calc: {
            title: 'Beklenen R1+R2 ve Zs',
            inputs: [
              { k: 'l', label: 'Panodan ölçüm noktasına kablo boyu', v: 24, unit: 'm' },
              { k: 's', label: 'Faz ve PE kesiti', v: 2.5, options: [[1.5, '1,5 mm²'], [2.5, '2,5 mm²'], [4, '4 mm²'], [6, '6 mm²'], [10, '10 mm²']] },
              { k: 'ze', label: 'Panoda ölçülen Ze', v: 0.35, unit: 'Ω' },
              { k: 'm', label: 'Sahada okuduğun Zs (0: henüz ölçmedim)', v: 0, unit: 'Ω' },
            ],
            out: (v) => {
              if (!(v.l > 0) || !(v.ze >= 0) || !RHO[v.s]) return 'Kablo boyunu ve Ze değerini gir.';
              const r12 = (2 * v.l * RHO[v.s]) / 1000;
              const zs = v.ze + r12;
              const base = `Beklenen R1+R2 ≈ **${fmt(r12, 2)} Ω**, beklenen Zs ≈ **${fmt(zs, 2)} Ω** (soğuk kablo).\nB16 hedefi ${fmt(b16 * 0.8, 2)} Ω, C16 hedefi ${fmt(c16 * 0.8, 2)} Ω.`;
              if (!(v.m > 0)) return base;
              const d = v.m - zs;
              const msg = d > 0.2 ? `Ölçüm hesaptan ${fmt(d, 2)} Ω büyük: **gevşek bağlantı ara**.` : d < -0.1 ? `Ölçüm hesaptan ${fmt(-d, 2)} Ω küçük: PE\'ye paralel bir yol (su borusu, bina demiri) var ya da kablo boyunu fazla yazdın.` : 'Ölçüm hesapla uyumlu.';
              return `${base}\n${msg}`;
            },
          },
        },
      ],
    },
    // ============================================================ 8
    {
      id: 'eski-tesisat-testi',
      title: 'Eski tesisatta test: sürprizleri bulmak',
      blocks: [
        { p: 'Yeni tesisatta test, yaptığın işin doğruluğunu kanıtlar. Eski tesisatta ise **başkasının yaptığını keşfedersin**. Proje yoktur, renkler tutmaz, prizin toprak ucu süs olabilir. Kural: hiçbir renge, hiçbir etikete ve hiçbir "burada toprak var" sözüne güvenme; ölç.' },
        { fig: figOldBridge(), caption: 'Gizli köprüyü bulmak: enerji kesikken linyenin nötrü panoda baradan ayrılır, prizde N–PE ölçülür. Ayrı PE hattı varsa değer çok yüksektir; sıfıra yakınsa ya prizde köprü vardır ya da buatta N ile PE karışmıştır.' },
        { h: 'Prizde gerçekten toprak var mı?' },
        { steps: [
          'Ana şalteri kapat, kilitle; gerilim yokluğunu doğrula. Bütün fişleri çek.',
          'Bakacağın linyenin nötrünü N barasından ayır ve ucunu yalıt.',
          'Prizde N–PE arasını ölç. Yaklaşık 0 Ω: köprü ya da karışma var. Prizi aç, N ile toprak ucu arasındaki kısa tel ara.',
          'PE barasından çektiğin uzun uçla prizin toprak ucunu ölç. Sonsuzsa priz topraklı görünüyor ama toprağı yok; 1 Ω\'un altındaysa PE hattı sağlam.',
          'Köprü bulduysan sök. O prizi topraksız hâlde "çalışıyor" diye bırakma: yeni PE\'li hat çekilene kadar metal gövdeli cihaz kullanılmayacağını müşteriye yaz.',
          'Nötrü yerine tak, vidayı torkla sık, sonraki linyeye geç.',
        ] },
        { box: 'warn', title: 'Gerilim ölçmek köprüyü göstermez', text: 'Köprülü prizde voltmetre L–PE arasında 230 V okur; "toprak var" sanırsın. Basit priz test cihazlarının ışıkları da çoğu zaman "doğru" yanar. Köprüyü ya yukarıdaki gerilimsiz ölçüm ya da RCD testi ele verir: köprülü prizde RCD testi yapıldığında test akımı nötrden döner, RCD farkı görmez ve açmaz. Köprünün neden öldürücü olduğu **Topraklama ve eşpotansiyel** bölümünde.' },
        { h: 'Eski evde sık çıkanlar' },
        {
          table: {
            head: ['Gördüğün', 'Anlamı', 'Doğru yol'],
            rows: [
              ['Topraklı priz var, L–PE arasında 0 V ya da oynak bir gerilim (30–120 V)', 'PE ucu boşta; okunan, kapasitif (hayalet) gerilim', 'PE\'li yeni hat; o zamana kadar metal gövdeli cihaz bağlanmaz'],
              ['Buşonlu sigortada tel sarılmış', 'Koruma fiilen yok', 'Doğru değerde otomatik sigorta; önce kablo kesitini gör'],
              ['Bütün iletkenler aynı renk', 'Faz, nötr, dönüş ayırt edilemez', 'Enerji kesikken uçları tek tek çınlat (süreklilik) ve etiketle'],
              ['Bükülüp bezle ya da bantla sarılmış ek', 'Isınan, gevşeyen bağlantı', 'Ucu taze bakıra kadar kes, klemensle ekle'],
              ['Gri, yumuşak, gümüş renkli iletken', 'Alüminyum', 'Bakırla doğrudan bükme; uygun Al–Cu klemens kullan (bkz. **Kablolar ve kesit seçimi**)'],
              ['Yalıtım dokununca dökülüyor', 'Lastik ya da kumaş yalıtım ömrünü doldurmuş', 'Kabloyu oynatma, kapsamlı yenileme öner'],
              ['RCD takınca hemen atıyor', 'N–PE köprüsü ya da iki linyenin ortak nötrü', 'Önce gerilimsiz N–PE ölç, sonra nötrleri ayır (bkz. **Arıza bulma ve onarım**)'],
              ['Metal borunun kendisi "toprak" sayılmış', 'Boru eklerinde süreklilik garanti değil', 'Ayrı yeşil-sarı iletken çek'],
            ],
          },
        },
        { box: 'tip', title: 'Yaşlı yalıtıma nazik davran', text: 'Çok eski kabloda doğrudan 500 V ile başlamak yerine önce 250 V DC ile ölç. Orada zaten düşükse 500 V\'a çıkmanın anlamı yok; hat yenilenecek demektir. 250 V\'ta iyiyse 500 V ile gerçek ölçümü yap ve onu rapora yaz.' },
        { box: 'mistake', title: 'Eski tesisata RCD takıp gitmek', text: 'RCD, PE\'si olmayan evde de hayat kurtarır: biri faza dokunursa kaçağı görür. Ama PE\'nin yerini tutmaz; topraksız gövde, sen dokunana kadar gerilim altında bekler. RCD\'yi tak, yanına "tesisatta koruma iletkeni yok, yenilenmesi gerekir" notunu yaz ve müşteriye imzalat.' },
      ],
    },
    // ============================================================ 9
    {
      id: 'rapor-periyodik',
      title: 'Test raporu, periyodik kontrol ve sonuçların yorumu',
      blocks: [
        { h: 'Test raporu şablonu' },
        { p: 'Test raporu, tesisatın teslim anındaki durumunun belgesidir. Sonraki periyodik kontrollerde karşılaştırma bu raporla yapılır; bir kaza ya da sigorta incelemesinde de ilk istenen belge budur. Raporu devre devre doldur; "uygun" yazmak yetmez, ölçülen sayıyı yaz.' },
        {
          table: {
            head: ['Devre', 'Kesit (mm²)', 'Koruma', 'R1+R2 (Ω)', 'Riso (MΩ)', 'Zs (Ω)', 'RCD (ms)', 'Sonuç'],
            rows: [
              ['1 Salon aydınlatma', '2,5 linye / 1,5 sorti', 'B10 + RCD1', fmt(ex2.r12, 2), '>500', fmt(ZE + ex2.r12, 2), '22 / 11', 'Uygun'],
              ['2 Salon priz', '2,5', 'B16 + RCD1', '0,29', '>500', '0,66', '22 / 11', 'Uygun'],
              ['3 Mutfak priz', '2,5', 'B16 + RCD1', '0,41', '320', '0,78', '22 / 11', 'Uygun'],
              ['4 Çamaşır makinesi', '2,5', 'B16 + RCD2 (A)', '0,22', '>500', '0,58', '26 / 13', 'Uygun'],
              ['5 Bahçe hattı', '2,5', 'C16 + RCD2 (A)', fmt(garden.r12 + 0.02, 2), '45', fmt(garden.zs, 2), '26 / 13', `Uygun değil: Zs > ${fmt(c16, 2)}`],
            ],
          },
        },
        { p: 'RCD sütununda "1×IΔn / 5×IΔn" açma süreleri yazılır. Raporun başına: tesisatın adresi, topraklama sistemi (TN-S, TN-C-S, TT), Ze, giriş PSC/PFC, ana şalter ve ana RCD değerleri, toprak elektrodu direnci, kullanılan ölçü aletlerinin seri numarası ve kalibrasyon tarihi, test tarihi, testi yapanın adı ve imzası. Sonuna: tespit edilen kusurlar, alınan önlemler, bir sonraki kontrol için önerilen tarih.' },
        { box: 'tip', title: 'Raporu dijital ve kâğıt sakla', text: 'Raporun bir kopyası pano kapağının iç yüzüne cebe konursa, yıllar sonra gelen elektrikçi ilk ölçümle karşılaştırma yapabilir. Yetki belgesi ve teslim süreçleri için bkz. **Mevzuat, meslek ve iş yönetimi**.' },
        { h: 'Periyodik kontroller' },
        { p: 'Tesisat zamanla bozulur: vidalar ısıl genleşmeyle gevşer, kablo yalıtımı yaşlanır, kullanıcı ek priz ve uzatma kabloları ekler, RCD mekanizması uzun süre çalışmazsa takılabilir. Periyodik kontrolde gözle muayene ve ölçümler tekrarlanır, sonuçlar ilk raporla karşılaştırılır. Topraklama ölçümlerinin azami aralığını **Elektrik Tesislerinde Topraklamalar Yönetmeliği** (Ek-P) verir; işyerlerinde ayrıca İş Ekipmanlarının Kullanımında Sağlık ve Güvenlik Şartları Yönetmeliği elektrik tesisatı ve topraklama için genel olarak **yılda bir** kontrol ister. Aşağıdaki tablo bu süreleri özetler.' },
        {
          table: {
            head: ['Tesis / eleman', 'Topraklama ölçümü en geç', 'Sahada karşılığı'],
            rows: [
              ['Üretim, iletim ve dağıtım tesisleri (enerji nakil hatları hariç)', '2 yıl', 'Trafo merkezi, dağıtım merkezi'],
              ['Enerji nakil ve dağıtım hatları', '5 yıl', 'Direk topraklamaları'],
              ['Sanayi tesisleri ve ticaret merkezleri: topraklama tesisi', '1 yıl (tesisin öteki muayeneleri 2 yıl)', 'Fabrika, atölye, AVM, mağaza'],
              ['Sabit işletme elemanları', '1 yıl', 'Tezgâh, sabit pano, sabit motor'],
              ['Yeri değişen işletme elemanları', '6 ay', 'Seyyar pano, uzatma makarası, el aleti, kaynak makinesi'],
              ['Parlayıcı-patlayıcı ortamlar ve ıslak yerler', 'En çok 1 yıl', 'Akaryakıt istasyonu, boyahane, hamam, yıkama yeri'],
            ],
          },
        },
        { p: 'Süreler azami değerdir; ortam ağırsa (nem, titreşim, kimyasal) daha sık ölç. Yönetmelik metni değişebilir: projede ve raporda yürürlükteki metni esas al.' },
        { p: 'Konutta genel bir zorunlu periyot çoğu ev sahibinin gündeminde değildir; ama büyük tadilatta, ev el değiştirirken, su basmasından sonra ve tesisat 10–15 yaşını geçtiğinde kontrol öner. Bu bir yönetmelik süresi değil, usta tavsiyesidir; müşteriye de böyle söyle.' },
        {
          table: {
            head: ['Ne', 'Kim', 'Ne sıklıkla (yol gösterici)'],
            rows: [
              ['RCD test butonu', 'Kullanıcı', 'Üretici önerisine göre (genellikle ayda bir ile üç ayda bir arası)'],
              ['Pano gözle kontrol, ısınma izi, koku', 'Kullanıcı / bakım personeli', 'Düzenli; termal kamera varsa yük altındayken'],
              ['İşyerinde elektrik tesisatının periyodik kontrolü', 'İlgili daldan mühendis, teknik öğretmen, tekniker ya da yüksek tekniker (yetkili unvanlar için yönetmeliğin güncel ekine bak)', 'Genel kural yılda bir'],
              ['Topraklama ölçümü ve raporu', 'Yetkili kişi', 'Yukarıdaki tablo'],
              ['Ek, değişiklik ya da hasardan sonra', 'İşi yapan', 'Her seferinde, etkilenen devrelerde ilk doğrulama gibi'],
            ],
          },
        },
        { h: 'Sonuçları yorumlamak' },
        { p: 'Ölçüm sayısı tek başına bir şey söylemez; beklenen değerle ve diğer ölçümlerle karşılaştırıldığında anlam kazanır. Aşağıdaki örnekler sahada sık karşılaşılan okuma desenlerini ve arkalarındaki nedenleri gösterir.' },
        {
          example: {
            title: 'R1+R2 düşük, Zs yüksek',
            q: 'Bir yatak odası priz devresinde R1+R2 = 0,25 Ω ölçtün. Enerji verdikten sonra Zs = 1,95 Ω okuyorsun; panoda Ze = 0,30 Ω. Ne düşünürsün?',
            given: ['R1+R2 = 0,25 Ω', 'Ze = 0,30 Ω', 'Ölçülen Zs = 1,95 Ω', 'Koruma B16'],
            steps: [
              'Beklenen Zs = 0,30 + 0,25 = 0,55 Ω. Ölçülen değer 1,4 Ω fazla.',
              `Zs hâlâ B16 sınırının (${fmt(b16, 2)} Ω) altında ama hedef (${fmt(b16 * 0.8, 2)} Ω) civarında; asıl sorun beklenenden sapma.`,
              'R1+R2 gerilimsizken iyi çıktığına göre kablo sağlam; fark enerji verilince devreye giren bir temas noktasında: ölçtüğün prizin kontakları, panoda sigortanın giriş vidası ya da R1+R2 ölçümünden sonra yeniden bağladığın faz iletkeni.',
              'Sigortanın vidasını kontrol et: R1+R2 için söküp geri taktığın faz iletkeni yeterince sıkılmamış. Torkla sıktıktan sonra Zs = 0,58 Ω okursun.',
            ],
            result: 'Ölçüm ile hesap arasındaki büyük fark, gevşek bağlantının en güvenilir işaretidir. Gevşek vida yük altında ısınır; bulduğun için şanslısın.',
          },
        },
        {
          example: {
            title: 'RCD 1×IΔn\'de açmıyor',
            q: '30 mA\'lik bir RCD, ½ × IΔn\'de açmıyor (doğru), 1 × IΔn testinde 300 ms dolmadan açmıyor ve test cihazı ">300 ms" gösteriyor; 5 × IΔn\'de 35 ms\'de açıyor. Test butonuna basınca açıyor. Sonuç?',
            given: ['½ IΔn: açmadı', '1 IΔn: > 300 ms', '5 IΔn: 35 ms', 'Test butonu: çalışıyor'],
            steps: [
              'Test butonu mekanizmanın serbest olduğunu gösteriyor; ama 1 × IΔn\'de süre sınır dışı.',
              'Önce ölçüm koşulunu kontrol et: test cihazı RCD tipine uygun dalga biçimi seçili mi? Devrede başka bir kaçak (ör. bir cihazın sürekli kaçağı) test akımından çıkarılıyor olabilir mi? Tüm yükleri çıkarıp tekrarla.',
              'Rampa testi yap: açma akımı 30 mA\'nin üstünde çıkıyorsa (ör. 34 mA) RCD hassasiyetini yitirmiştir.',
              'Yükler ayrıkken de 1 × IΔn\'de açmıyorsa RCD değiştirilir; tamir edilmez.',
            ],
            result: 'RCD uygun değil, değiştirilir. Test butonunun çalışması RCD\'nin doğru akımda ve sürede açtığını kanıtlamaz; bu yüzden ölçüm şarttır.',
          },
        },
        {
          example: {
            title: 'Yalıtım düşük: yalnız N–PE',
            q: 'Banyo ve koridor aydınlatmasını besleyen devrede L–N > 500 MΩ, L–PE > 500 MΩ, ama N–PE = 0,02 MΩ ölçtün. Bu devre RCD\'yi zaman zaman attırıyor. Ne var?',
            given: ['L–N > 500 MΩ', 'L–PE > 500 MΩ', 'N–PE = 0,02 MΩ'],
            steps: [
              'Yalnız N–PE düşük: arıza nötr ile koruma iletkeni arasında. Sigorta bunu göremez (faz sağlam), ama RCD görür: nötrden dönmesi gereken akımın bir kısmı PE\'ye geçer.',
              'Olası nedenler: bir buatta N ve PE iletkenlerinin klemenste karışması, bir armatürde nötrün metal gövdeye değmesi, ya da bu devrenin nötrünün başka bir devrenin PE\'sine/nötrüne bağlanmış olması.',
              'Devreyi ortadan bölerek ara: ortadaki buatta N\'yi ayır, iki yarıyı ayrı ayrı ölç (bkz. **Arıza bulma ve onarım** bölümündeki yarılama yöntemi).',
              'Banyo tavan armatüründe nötr ucu sıkışıp gövdeye değmiş; düzeltince N–PE > 500 MΩ.',
            ],
            result: 'N–PE ölçümü atlanırsa bu tür arıza "RCD bozuk" diye yanlış teşhis edilir. Yalıtım testinde N–PE\'yi asla atlama.',
          },
        },
        { checklist: { id: 'test-teslim', title: 'Raporu imzalamadan önce', items: [
          'Her devrenin satırında R1+R2, yalıtım ve Zs sayıları var.',
          'Her RCD için 1× ve 5× açma süreleri yazılı.',
          'Ze, PSC/PFC, topraklama sistemi ve elektrot direnci raporun başında.',
          'Ölçü aletinin seri numarası ve kalibrasyon tarihi yazılı.',
          'Uygun çıkmayan devre enerjisiz ve etiketli bırakıldı ya da düzeltilip yeniden ölçüldü.',
          'Pano etiketleri ve tek hat şeması gerçekle aynı.',
          'Kullanıcıya RCD test butonu ve ana şalter gösterildi.',
        ] } },
        { box: 'mistake', title: '"Geçti" yazıp sayı yazmamak', text: 'Rapor "tüm devreler uygun" cümlesinden ibaretse bir sonraki kontrolde karşılaştırma yapılamaz. 300 MΩ\'dan 2 MΩ\'a düşen bir devre hâlâ "uygun"dur ama bir şeyler oluyordur. Sayıyı yaz.' },
      ],
    },
    // ============================================================ 10
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { p: 'Rapor doldu, etiketler takıldı. Aşağıdaki kısa özet bir sonraki işte cebinde dursun; sorularla da kendini yokla.' },
        { recap: [
          'Önce gerilimsiz testler (gözle muayene, PE sürekliliği, yalıtım, polarite, toprak elektrodu), sonra gerilimli testler (Zs, kısa devre akımı, RCD, faz sırası, fonksiyon). Bir test başarısızsa dur ve düzelt.',
          `PE sürekliliği düşük dirençli ohmmetreyle (≥200 mA), R1+R2 yöntemiyle ölçülür; beklenen değer ℓ · (r faz + r PE): 2,5/2,5 mm² için yaklaşık ${fmt(2 * RHO[2.5], 1)} mΩ/m.`,
          'Yalıtım: SELV/PELV 250 V DC ≥ 0,5 MΩ; 500 V\'a kadar devreler 500 V DC ≥ 1 MΩ; 500 V üstü 1000 V DC ≥ 1 MΩ. Ölçümden önce yükleri ve elektronik cihazları ayır, SPD\'yi çıkar, sigorta ve anahtarları kapat (ON).',
          'L–N, L–PE ve N–PE ayrı ayrı ölçülür; N–PE atlanırsa RCD atma arızaları gözden kaçar.',
          'Polarite: anahtar ve sigorta fazı keser, duyda faz dip kontağa gider.',
          `Otomatik açma koşulu Zs · Ia ≤ U0. B16 için Zs ≤ ${fmt(b16, 2)} Ω, C16 için ≤ ${fmt(c16, 2)} Ω; sahada ölçülen değer bu sınırların 0,8 katını geçmemeli.`,
          'RCD: ½ IΔn\'de açmaz, 1 IΔn\'de ≤ 300 ms, 5 IΔn\'de ≤ 40 ms (genel tip). Test butonu ölçümün yerine geçmez.',
          'Beklenen kısa devre akımı koruma cihazının kesme kapasitesinden küçük olmalı.',
          'Gerilim düşümü yük bağlıyken panoda ve hat sonunda birlikte ölçülür; yönetmelik sınırı aydınlatma ve prizde %1,5, motorda %3.',
          'Raporda her devre için sayı yazılır. Topraklama ölçümü sanayi ve ticaret tesislerinde en geç yılda bir, yeri değişen elemanlarda 6 ayda bir tekrarlanır.',
        ] },
        { check: [
          { q: 'Neden yalıtım ve süreklilik testleri enerji verilmeden önce yapılır?', a: 'Kopuk PE ya da delinmiş yalıtım varsa enerji verildiği anda gövdeler gerilim altında kalabilir ya da kısa devre/ark oluşur. Gerilimsiz testler bu kusurları tehlike doğmadan yakalar.' },
          { q: `20 m\'lik 2,5/2,5 mm² priz hattında beklenen R1+R2 kaçtır?`, a: `R1+R2 = 20 · 2 · ${fmt(RHO[2.5], 2)} mΩ ≈ ${fmt((20 * 2 * RHO[2.5]) / 1000, 2)} Ω. Ölçüm buna birkaç klemens direnci eklenmiş kadar çıkmalı.` },
          { q: 'Yalıtım ölçümünden önce lambaları sökmezsen L–N ölçümünde ne görürsün?', a: 'Lamba ya da sürücü L ile N arasında doğrudan yol oluşturur; ölçer çok düşük bir değer (ör. birkaç kΩ ya da 0,0x MΩ) gösterir ve yanlışlıkla yalıtım arızası sanırsın. Elektronik sürücü de 500 V DC\'den zarar görebilir.' },
          { q: 'C20 sigortalı bir devrede ölçülen Zs en çok kaç olabilir? Sahada hangi değeri hedeflersin?', a: `Ia = 10 · 20 = 200 A; Zs ≤ 230 / 200 = ${fmt(zsMax('C', 20), 2)} Ω. Hedef 0,8 · ${fmt(zsMax('C', 20), 2)} ≈ ${fmt(zsMax('C', 20) * 0.8, 2)} Ω.` },
          { q: '30 mA genel tip bir RCD 5 × IΔn testinde 62 ms\'de açıyor. Uygun mu?', a: 'Hayır. Genel tip RCD için 5 × IΔn\'de (150 mA) sınır 40 ms\'dir. RCD değiştirilmeli (önce ölçüm koşullarını ve dalga biçimi seçimini kontrol et).' },
          { q: 'Bir devrede R1+R2 ile Ze toplamı 0,6 Ω, ölçülen Zs 1,7 Ω. İlk nereye bakarsın?', a: 'Hesap ile ölçüm arasındaki 1,1 Ω\'luk fark gevşek ya da oksitli bir bağlantıyı gösterir: sigorta vidaları, priz kontakları, buat klemensleri. Özellikle test için söküp geri bağladığın iletkenleri kontrol et.' },
          { q: 'Üç fazlı bir pompa ters dönüyor. Düzeltmeyi nerede yaparsın?', a: 'Önce faz sırası göstergesiyle panoya ve prizlere bak. Yeni tesisatta sıra her yerde tersse iki fazı pano girişinde değiştirirsin. Prizler doğru, yalnız bu pompa tersse pompanın kendi bağlantısında iki fazı değiştirirsin; çalışan bir tesiste pano girişine dokunmak öteki motorları ters döndürür.' },
          { q: 'Bir fabrikada sabit tezgâhların ve seyyar panoların topraklaması en geç ne sıklıkla ölçülür?', a: 'Sabit işletme elemanları yılda bir, yeri değişen işletme elemanları 6 ayda bir (Elektrik Tesislerinde Topraklamalar Yönetmeliği, Ek-P). Raporu yazarken yürürlükteki metni kontrol et.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Yeni bir dairede kablolar çekildi, pano bağlandı. İlk hangi işi yaparsın?', o: ['Ana şalteri açıp lambaları denerim', 'Çevrim empedansını ölçerim', 'Gözle muayene ve PE sürekliliği', 'RCD\'nin test butonuna basarım'], a: 2, why: 'Gerilimsiz testler enerji vermeden önce biter. Zs ve RCD testi canlı devre ister; önce enerji verirsen kopuk PE\'yi ancak biri çarpılınca öğrenirsin.' },
    { q: `Linye 2,5 mm² faz ve 2,5 mm² PE, boyu 30 m. En uzak prizde beklenen R1+R2 kaçtır? (2,5 mm²: 7,41 mΩ/m)`, o: [`${fmt((30 * RHO[2.5]) / 1000, 2)} Ω`, `${fmt((2 * 30 * RHO[2.5]) / 1000, 2)} Ω`, `${fmt((4 * 30 * RHO[2.5]) / 1000, 2)} Ω`, `${fmt((2 * 30 * RHO[1.5]) / 1000, 2)} Ω`], a: 1, why: `Akım fazdan gider, PE'den döner: 2 · 30 · 7,41 mΩ = ${fmt((60 * RHO[2.5]) / 1000, 2)} Ω. ${fmt((30 * RHO[2.5]) / 1000, 2)} Ω yalnız tek yönü sayanın, ${fmt((60 * RHO[1.5]) / 1000, 2)} Ω ise 1,5 mm² değerini kullananın sonucudur.` },
    { q: '230 V\'luk bir priz linyesinde yalıtım direnci hangi gerilimle ölçülür, en az kaç olmalıdır?', o: ['500 V DC, 1 MΩ', '230 V AC, 1 MΩ', '500 V DC, 1 kΩ', '1000 V DC, 0,5 MΩ'], a: 0, why: '500 V\'a kadar olan devrelerde 500 V DC uygulanır, sınır 1 MΩ\'dur. 0,5 MΩ yalnız SELV/PELV devrelerinindir ve orada 250 V DC kullanılır.' },
    { q: 'Yalıtım ölçerken linye sigortaları ve duvar anahtarları hangi konumda olmalı?', o: ['Sigortalar OFF, anahtarlar OFF', 'Sigortalar OFF, anahtarlar ON', 'Sigortalar ON, anahtarlar OFF', 'Sigortalar ON, anahtarlar ON'], a: 3, why: 'Test gerilimi hattın tamamına ulaşmalı. Açık kalan bir anahtarın arkasındaki kablo hiç ölçülmemiş olur; rapor "uygun" der ama arıza orada bekler.' },
    { q: `Bir linye B16 ile korunuyor. TN sistemde çevrim empedansı Zs en çok kaç Ω olabilir?`, o: [`${fmt(U0 / 16, 2)} Ω`, `${fmt(c16, 2)} Ω`, `${fmt(b16, 2)} Ω`, `${fmt(400 / 80, 2)} Ω`], a: 2, why: `B eğrisi 5·In'de kesin açar: Ia = 80 A, Zs = 230/80 = ${fmt(b16, 2)} Ω. ${fmt(c16, 2)} Ω C16'nın sınırıdır; ${fmt(U0 / 16, 2)} Ω anma akımıyla, ${fmt(5, 2)} Ω faz-faz gerilimiyle hesaplayanın hatasıdır.` },
    { q: `Panoda Ze = 0,40 Ω, linyenin R1+R2 değeri 0,35 Ω. Prizde Zs = 1,60 Ω okudun. Ne düşünürsün?`, o: ['B16 sınırının altında, geçer yazarım', 'Yolda gevşek bir bağlantı vardır, ararım', 'RCD bozuktur, değiştiririm', 'Alet yanlış okumuştur, hesabı yazarım'], a: 1, why: 'Beklenen 0,75 Ω; ölçülen iki katından fazla. Aradaki 0,85 Ω bir klemenste ya da sigorta vidasındadır ve yük altında ısınır. "Sınırın altında" diye geçmek yangına davetiyedir.' },
    { q: '30 mA\'lik genel tip RCD\'nin test sonuçları: ½×IΔn açmadı, 1×IΔn 28 ms, 5×IΔn 55 ms. Karar?', o: ['Uygun: 1×IΔn çok hızlı', 'Uygun: ikisi de 300 ms altında', 'Uygun değil: ½×IΔn\'de de açmalıydı', 'Uygun değil: 5×IΔn\'de 40 ms aşılmış'], a: 3, why: '5×IΔn (150 mA) testinde genel tip RCD en çok 40 ms\'de açmalı. 300 ms sınırı yalnız 1×IΔn içindir; ½×IΔn\'de açmaması ise doğru davranıştır.' },
    { q: 'RCD\'nin üstündeki test butonuna bastın, RCD attı. Bu neyi kanıtlar?', o: ['Mekanizmanın serbest olduğunu', 'Dairenin toprağının sağlam olduğunu', '30 mA\'de 300 ms içinde açtığını', 'Linyelerde kaçak olmadığını'], a: 0, why: 'Buton, röle içindeki direnç üzerinden bir fark akımı yaratır; PE hattını kullanmaz ve süre ölçmez. Topraksız evde de buton çalışır.' },
    { q: `Bir hattın sonuna 13 A'lik ısıtıcı bağladın. Isıtıcı çalışırken panoda 226 V, prizde 220 V okuyorsun. Linyenin gerilim düşümü yaklaşık yüzde kaçtır (230 V'a göre)?`, o: [`%${fmt((10 / 230) * 100, 1)}`, `%${fmt((6 / 230) * 100, 1)}`, `%${fmt((4 / 230) * 100, 1)}`, `%${fmt((6 / 400) * 100, 1)}`], a: 1, why: `Linyenin payı 226 − 220 = 6 V: %${fmt((6 / 230) * 100, 1)}. 230 − 220 = 10 V almak kolon hattı ve şebekenin düşümünü de linyeye yükler. Yönetmelik priz devresinde %1,5 ister; bu hat sınırı aşıyor.` },
    { q: 'Eski bir dairede enerji kesik, linyenin nötrü panoda ayrılmış. Prizde N–PE arası 0,2 Ω ölçtün. En olası durum nedir?', o: ['PE hattı çok sağlam', 'Linye sigortası kapalı kalmış', 'Ölçü aletinin pili zayıf', 'Prizde ya da buatta N–PE köprüsü var'], a: 3, why: 'Ayrı çekilmiş N ve PE arasında yüzlerce MΩ beklenir. Sıfıra yakın değer "sıfırlama" köprüsünü ya da buatta karışmayı gösterir. PE\'nin sağlamlığı PE barası ile priz toprağı arasında ölçülür.' },
    { q: 'Fabrikada seyyar panoların ve uzatma makaralarının (yeri değişen işletme elemanları) topraklama ölçümü en geç ne sıklıkla yapılır?', o: ['6 ayda bir', 'Yılda bir', '2 yılda bir', '5 yılda bir'], a: 0, why: 'Elektrik Tesislerinde Topraklamalar Yönetmeliği\'nin ekinde yeri değişen elemanlar için 6 ay, sabit elemanlar için 1 yıl verilir. 2 yıl dağıtım tesislerinin, 5 yıl enerji nakil hatlarının süresidir.' },
    { q: 'RCD\'li bir priz devresinde çevrim empedansı ölçeceksin. Aletin hangi ayarını seçersin?', o: ['Yüksek akımlı normal ölçüm', 'RCD\'yi attırmayan (no-trip) mod', '500 V DC yalıtım modu', 'Düşük dirençli süreklilik modu'], a: 1, why: 'Normal modda test akımı PE üzerinden aktığı için RCD atar ve ölçüm yarım kalır. RCD\'yi köprülemek ise hiçbir zaman çözüm değildir. Süreklilik ve yalıtım modları canlı devreye bağlanmaz.' },
    { q: 'Trafoya yakın bir binada pano girişinde beklenen kısa devre akımı 7,2 kA ölçüldü. Panodaki otomatik sigortalar 4,5 kA. Ne gerekir?', o: ['Sigortaların akım değerini büyütmek', 'C eğrisi yerine B eğrisi kullanmak', 'Kesme kapasitesi yeterli koruma', 'RCD\'yi 300 mA yapmak'], a: 2, why: 'Kesme kapasitesi, o noktadaki en büyük kısa devre akımından küçük olamaz: 10 kA\'lik sigorta ya da öne eşgüdümlü koruma gerekir. Anma akımı, eğri ve RCD duyarlığı kesme kapasitesini değiştirmez.' },
    { q: 'Yıllardır düzgün çalışan bir atölyede yeni takılan pompa ters dönüyor; öteki motorlar doğru. Nerede düzeltirsin?', o: ['Pano girişinde iki fazı değiştirerek', 'Pompanın kendi bağlantısında iki fazı değiştirerek', 'Pompanın nötrünü ve bir fazı değiştirerek', 'Üç fazı birden birer sıra kaydırarak'], a: 1, why: 'Yalnız pompa tersse yalnız onun iki fazı değişir. Pano girişinde değiştirirsen bütün öteki motorlar ters döner. Üç fazı birden kaydırmak ise dönüş yönünü hiç değiştirmez.' },
    { q: '(L+N) – PE toplu ölçümünde 0,8 MΩ okudun; beş linye birlikte ölçülüyor. Doğru sonraki adım hangisidir?', o: ['Linyeleri tek tek ayırıp ölçmek', '0,8 MΩ\'u 5 ile çarpıp 4 MΩ yazmak', 'Test gerilimini 1000 V\'a çıkarmak', 'Enerji verip RCD atıyor mu bakmak'], a: 0, why: 'Paralel ölçümde toplam değer en kötü linyeden bile küçüktür; tek bir bozuk linye toplamı düşürür. Çarpmak ancak bütün linyeler eşitse doğru olurdu, bunu bilmiyorsun.' },
    { q: 'Yalıtım ölçümünden hemen sonra uzun bir kablonun ucuna neden dokunmazsın?', o: ['Kablo ölçüm sırasında ısınır', 'RCD o sırada devre dışıdır', 'Test gerilimi yalıtımı yumuşatır', 'Kablo kondansatör gibi yüklü kalır'], a: 3, why: 'İletkenler arası sığa 500 V DC ile dolar. Aletin deşarj göstergesi sönene kadar uçlara dokunulmaz ve uç sökülmez. Test akımı ısıtacak kadar büyük değildir.' },
  ],
};
