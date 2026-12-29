// Elektrikçinin El Kitabı — Arıza bulma ve onarım
import { svg, wire, dot, text, small, arrow, earth, term } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
const UF = 230; // faz-nötr
const ULL = UF * Math.sqrt(3); // faz-faz ≈ 398 V
const ANG = [0, -120, 120].map((a) => (a * Math.PI) / 180);

/** Nötrü kopmuş yıldız bağlı direnç yükleri: her fazdaki yükün gördüğü gerilim (V). P: [W, W, W], anma 230 V'ta. */
function neutralBreak(P) {
  let sr = 0;
  let si = 0;
  let sg = 0;
  P.forEach((p, i) => {
    const g = p / (UF * UF);
    sr += g * UF * Math.cos(ANG[i]);
    si += g * UF * Math.sin(ANG[i]);
    sg += g;
  });
  if (sg <= 0) return null;
  const vn = [sr / sg, si / sg];
  return P.map((p, i) => (p > 0 ? Math.hypot(UF * Math.cos(ANG[i]) - vn[0], UF * Math.sin(ANG[i]) - vn[1]) : 0));
}

// İki fazlı örnek: L1'de 2300 W, L2'de 230 W, L3 boş
const twoP = [2300, 230, 0];
const twoR = twoP.slice(0, 2).map((p) => (UF * UF) / p);
const twoI = ULL / (twoR[0] + twoR[1]);
const twoU = twoR.map((r) => r * twoI);

// Üç fazlı örnek
const triP = [2500, 300, 1000];
const triU = neutralBreak(triP);

// Grafik: L1'de 2000 W sabit, L2'deki yük değişiyor, L3 boş
const P1fix = 2000;
const u1 = (p2) => (ULL * ((UF * UF) / P1fix)) / ((UF * UF) / P1fix + (UF * UF) / p2);
const u2 = (p2) => ULL - u1(p2);

// Vaka 3: nötrü kopmuş dört katlı bina
const caseP = [600, 4000, 1800];
const caseU = neutralBreak(caseP);

// Aşırı yük: pensle ölçülen akımlar
const loads = [
  ['Elektrikli ısıtıcı', 2000],
  ['Elektrikli fırın', 2500],
  ['Buzdolabı + diğer', 600],
];
const loadRest = loads.slice(1).reduce((a, [, p]) => a + p, 0) / UF;
const loadI = loads.reduce((a, [, p]) => a + p, 0) / UF;

// Gevşek bağlantı I²R
const rc = 0.05;
const ic = 16;
const pc = ic * ic * rc;
const rcGood = 0.002;
const pcGood = ic * ic * rcGood;

// Hayalet ışık: kapasitif kuplaj
const capPerM = 100e-12; // F/m, yan yana iletkenler arası (yaklaşık)
const runLen = 20;
const cTot = capPerM * runLen;
const xc = 1 / (2 * Math.PI * 50 * cTot);
const iGhost = (UF / xc) * 1000; // mA

// Gerilim düşümü (uzun hat)
const vdLen = 60;
const vdS = 2.5;
const vdI = 14;
const vdAt = (S) => (2 * vdLen * vdI * 0.0178) / S;
const vdDrop = vdAt(vdS);
const vdOk = [2.5, 4, 6, 10, 16].find((S) => (vdAt(S) / UF) * 100 <= 3); // motor devresi: %3

// ---------------------------------------------------------------- şekiller
const fbox = (x, y, w, h, t, sub) =>
  `<rect class="sk-s" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/>${text(x + w / 2, y + 17, t)}${sub ? small(x + w / 2, y + 31, sub) : ''}`;

function figMethod() {
  let s = `<rect class="hb-zone" x="16" y="8" width="468" height="22" rx="4"/>` + text(250, 23, 'Her adımda güvenlik önce: kilitle, etiketle, gerilim yokluğunu doğrula');
  const r1 = [
    ['1 Belirti', 'ne, ne zaman?'],
    ['2 Bilgi topla', 'şema, geçmiş'],
    ['3 Yarıla', 'devreyi ikiye böl'],
    ['4 Ölç', 'tahmin değil, sayı'],
  ];
  r1.forEach(([t, sub], i) => {
    const x = 16 + i * 120;
    s += fbox(x, 44, 108, 40, t, sub);
    if (i < 3) s += arrow(x + 108, 64, x + 119, 64);
  });
  const r2 = [
    ['5 Düzelt', 'nedeni gider', 376],
    ['6 Doğrula', 'test et, gözle', 256],
    ['7 Kaydet', 'rapor, etiket', 136],
  ];
  r2.forEach(([t, sub, x]) => (s += fbox(x, 130, 108, 40, t, sub)));
  s += arrow(430, 84, 430, 129) + arrow(376, 150, 365, 150) + arrow(256, 150, 245, 150);
  s += arrow(310, 130, 310, 85) + small(316, 104, 'sorun', 'start') + small(316, 114, 'sürüyorsa', 'start');
  s += small(250, 192, 'Belirtiyi gidermek yetmez: nedeni bulunmamış arıza geri gelir.');
  return svg(s, 500, 202);
}

function figHalf() {
  let s = `<rect class="sk-s" x="16" y="34" width="44" height="40" rx="4"/>` + text(38, 58, 'Pano');
  s += wire('L', [[60, 54], [470, 54]]);
  for (let i = 1; i <= 8; i++) {
    const x = 60 + i * 50;
    s += `<rect class="sk-s" x="${x - 12}" y="${42}" width="24" height="24" rx="4"/>` + small(x, 36, `B${i}`);
  }
  s += `<rect class="hb-danger" x="374" y="44" width="22" height="20" rx="3"/>` + small(385, 82, 'arıza (B6–B7 arası)');
  const row = (y, a, b, m, lbl, res) => {
    const xa = 60 + a * 50;
    const xb = 60 + b * 50;
    const xm = 60 + m * 50;
    return `<path class="sk-s" d="M${xa} ${y - 5} V${y + 5} M${xa} ${y} H${xb} M${xb} ${y - 5} V${y + 5}"/>${dot(xm, y)}${small(24, y + 3, lbl, 'start')}${small(xm, y - 8, `B${m}'${{ 4: 'te', 6: 'da', 7: 'de' }[m]} ölç`)}${small(24, y + 15, res, 'start')}`;
  };
  s += row(112, 1, 8, 4, '1. ölçüm', 'sağlam → B5–B8');
  s += row(148, 5, 8, 6, '2. ölçüm', 'sağlam → B7–B8');
  s += row(184, 7, 8, 7, '3. ölçüm', 'bozuk → B6–B7');
  s += small(250, 224, '8 noktalı hatta en çok 3 ölçümde arızalı aralık bulunur (2³ = 8).');
  return svg(s, 500, 234);
}

function figNeutral() {
  const ph = [
    ['L1', 40, 420],
    ['L2', 70, 350],
    ['L3', 100, 280],
  ];
  let s = small(16, 18, 'trafo (yıldız)', 'start') + `<circle class="sk-s" cx="40" cy="80" r="26"/>`;
  ph.forEach(([k, y, xe], i) => {
    s += wire(k, i === 0 ? [[40, 54], [40, y], [xe, y]] : [[i === 1 ? 64 : 57, y], [xe, y]]) + small(76, y - 4, k, 'start') + dot(xe, y);
    const P = triP[i];
    s += wire(k, [[xe, y], [xe, 130]]) + `<rect class="sk-s" x="${xe - 9}" y="130" width="18" height="32"/>` + wire('N', [[xe, 162], [xe, 184]]) + dot(xe, 184);
    s += small(xe + 13, 142, `${P} W`, 'start') + text(xe + 13, 157, `${fmt(triU[i], 0)} V`, 'start');
  });
  s += wire('N', [[40, 106], [40, 184], [170, 184]]) + wire('N', [[214, 184], [440, 184]]);
  s += small(48, 120, 'N', 'start') + earth(40, 184);
  s += `<rect class="hb-danger" x="168" y="170" width="48" height="28" rx="4"/>` + text(192, 166, 'kopma');
  s += `<path class="sk-s" d="M178 176 L188 192 M196 176 L206 192"/>`;
  s += small(360, 204, 'bina nötr barası (yüzer yıldız noktası)');
  s += small(250, 222, 'Anma: her yük 230 V görmeli. Nötr kopunca az yüklü faz aşırı gerilim görür.');
  return svg(s, 500, 232);
}

function figPlot() {
  return plot({
    series: [
      { fn: u1, label: `L1 (sabit ${P1fix} W)` },
      { fn: u2, label: 'L2 (değişken yük)' },
    ],
    x0: 100,
    x1: 4000,
    y0: 0,
    y1: 400,
    xlabel: `L2'deki yük (W), L1'de ${P1fix} W, L3 boş, nötr kopuk`,
    ylabel: 'Yükün gördüğü gerilim (V)',
    hlines: [{ y: 230, label: 'anma 230 V' }],
    marks: [{ x: P1fix, y: u2(P1fix), label: `eşit yük: ${fmt(u2(P1fix), 0)} V` }],
    w: 480,
    h: 230,
  });
}

// RCD atıyor: ayırarak bulma akışı
function figRcdTree() {
  const b = (x, y, w, t, sub, cls = '') => `${cls ? `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="36" rx="5"/>` : ''}<rect class="sk-s" x="${x}" y="${y}" width="${w}" height="36" rx="5"/>${text(x + w / 2, y + 16, t)}${small(x + w / 2, y + 29, sub)}`;
  let s = b(130, 8, 240, 'RCD altındaki sigortaları indir', 'sonra RCD\'yi kaldır: tutuyor mu?');
  s += arrow(180, 44, 122, 71) + small(136, 54, 'tutuyor', 'end') + arrow(320, 44, 378, 71) + small(364, 54, 'atıyor', 'start');
  s += b(12, 72, 226, 'Sigortaları tek tek kaldır', 'attıran sigorta = şüpheli linye');
  s += arrow(125, 108, 125, 127) + b(12, 128, 226, 'O linyenin fişlerini çek', 'RCD\'yi yeniden kaldır');
  s += arrow(80, 164, 66, 187) + arrow(170, 164, 184, 187);
  s += b(12, 188, 108, 'Tutuyor', 'arıza cihazda', 'hb-zone') + b(130, 188, 108, 'Atıyor', 'arıza kabloda', 'hb-danger');
  s += b(262, 72, 226, 'Nötrleri tek tek ayır', 'her sökmede enerji kesik, sonra dene');
  s += arrow(330, 108, 316, 187) + arrow(420, 108, 434, 187);
  s += b(262, 188, 108, 'Birinde tuttu', 'o linyede N–PE', 'hb-danger') + b(380, 188, 108, 'Hep atıyor', 'pano içi ya da RCD', 'hb-danger');
  s += small(250, 244, 'Kabloda kalan arıza yarılanarak, buat buat bulunur.');
  return svg(s, 500, 254);
}

// Delinen kablonun onarımı: yanlış ve doğru
function figRepair() {
  let s = text(122, 16, 'Yanlış: bantla, sıvaya göm') + text(372, 16, 'Doğru: ulaşılabilir ek buatı');
  const cable = (x1, x2) => wire('L', [[x1, 74], [x2, 74]]) + wire('N', [[x1, 92], [x2, 92]]) + wire('PE', [[x1, 110], [x2, 110]]);
  s += `<rect class="hb-fill" x="10" y="30" width="226" height="124"/><rect class="hb-fill" x="262" y="30" width="226" height="124"/>`;
  s += cable(10, 236) + `<rect class="hb-danger" x="96" y="62" width="54" height="60" rx="22"/><rect class="sk-s" x="96" y="62" width="54" height="60" rx="22"/>`;
  s += small(123, 52, 'bantlı büküm') + small(123, 142, 'ısınır, nem çeker, bir daha bulunmaz');
  s += cable(262, 344) + cable(406, 488) + `<rect class="sk-s" x="336" y="48" width="78" height="86" rx="6"/>`;
  s += [74, 92, 110].map((y, i) => wire(['L', 'N', 'PE'][i], [[344, y], [406, y]]) + term(362, y) + term(388, y)).join('');
  s += small(375, 44, 'klemensli ek') + small(375, 147, 'kapağı görünür kalır');
  s += small(299, 66, 'boru', 'middle') + small(451, 66, 'boru', 'middle');
  s += small(250, 174, 'Buat deliğin olduğu yere açılır; iki taraftan da kabloda pay bırakılır.');
  return svg(s, 500, 184);
}

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    // ============================================================ 1
    {
      id: 'yontem',
      title: 'Sistematik arıza arama',
      blocks: [
        { p: 'İyi arızacı ile kötü arızacı arasındaki fark bilgi değil **yöntemdir**. Kötü arızacı aklına ilk geleni söker, değiştirir, olmazsa bir sonrakini söker; müşterinin duvarı delik deşik olur, parça masrafı büyür, arıza bazen yine bulunmaz. İyi arızacı önce belirtiyi tam olarak tanımlar, bilgi toplar, sorunlu bölgeyi ölçerek daraltır, nedeni bulur, düzeltir ve düzelttiğini doğrular. Bu bölüm o yöntemi ve sahada en sık karşılaşılan arızaların belirti–neden–çözüm tablolarını anlatır.' },
        { fig: figMethod(), caption: 'Arıza aramanın yedi adımı. 6. adımda sorun sürüyorsa 3. adıma dönülür; her adım güvenlik kurallarına uyularak yapılır.' },
        { h: 'Adım adım' },
        { steps: [
          '**Belirtiyi tanımla.** "Elektrik gitti" bir belirti değildir. Hangi sigorta ya da RCD attı? Hangi odalar etkilendi? Ne zaman oldu: sürekli mi, bir cihaz açılınca mı, yağmurda mı, gece mi? Arıza şimdi var mı, yoksa ara sıra mı oluyor?',
          '**Bilgi topla.** Kullanıcıyı dinle: en son ne değişti (yeni cihaz, tadilat, matkapla delik)? Pano etiketlerine, varsa projeye ve önceki test raporuna bak. Aynı sorun komşuda da var mı (şebeke sorunu olabilir)?',
          '**Böl ve yönet (yarılama).** Sorunun olabileceği bölgeyi ikiye ayır, hangi yarıda olduğunu ölç, o yarıyı yeniden ikiye ayır. Devreleri, yükleri, buatları tek tek ayırarak arıza alanını daralt.',
          '**Ölç.** Tahmin yerine sayıyla karar ver: gerilim, süreklilik, yalıtım direnci, akım. Her ölçümün "beklenen" değerini önceden bil.',
          '**Düzelt.** Nedeni gider: gevşek klemensi değiştir ve sık, ezik kabloyu yenile, nemli buatı kurut ve yalıtımını düzelt. Belirtiyi gizleyen geçici çözümlerden kaçın.',
          '**Doğrula.** Onarımdan sonra ilgili testleri yeniden yap (süreklilik, yalıtım, RCD testi; bkz. **Ölçüm, test ve devreye alma**). Arızaya yol açan koşulu (ör. çamaşır makinesini çalıştırmak) yeniden oluşturup sorunun gittiğini gör.',
          '**Kaydet.** Ne buldun, ne yaptın, hangi ölçümleri aldın? Arıza kayıt formunu doldur, panoya not düş. Arıza tekrar ederse bu kayıt sana saatler kazandırır.',
        ] },
        { box: 'warn', title: 'Güvenlik önce', text: 'Arıza arama, sıradan montajdan daha tehlikelidir: tesisatın nasıl yapıldığını bilmiyorsun, etiketler yanlış olabilir, nötrde gerilim olabilir, başka bir kaynaktan (jeneratör, güneş eviricisi, komşu hattan çekilmiş "kaçak" bağlantı) besleme gelebilir. Her müdahaleden önce enerjiyi kes, kilitle, etiketle ve **gerilim yokluğunu iki kutuplu dedektörle, tüm iletkenler arasında** doğrula. Canlı ölçüm gerekiyorsa yalnız yetkili kişi, uygun CAT sınıfındaki aletle ve kişisel koruyucu donanımla yapar. Bkz. **İş güvenliği ve ilk yardım**.' },
        { h: 'Yarılama (böl ve yönet) yöntemi' },
        { p: 'Bir linyede sekiz buat ve priz arka arkaya diziliyse ve arıza bunlardan birinin arasındaysa, birinci noktadan başlayıp sırayla bakmak en kötü durumda sekiz ölçüm ister. Ortadan ölçersen her ölçüm aramayı yarıya indirir: sekiz noktada üç ölçüm, on altı noktada dört ölçüm yeter. Aynı mantık devreler için de geçerlidir: panoda on linye varsa ve RCD atıyorsa, yarısını kapatırsın, atma devam ediyor mu bakarsın.' },
        { fig: figHalf(), caption: 'Yarılama: her ölçüm arızalı aralığı ikiye böler. Ölçüm noktası olarak erişilebilir buatları ve prizleri kullan.' },
        { box: 'tip', title: 'Önce kolay ve olası olanı kontrol et', text: 'Yarılama sırasını belirlerken erişim kolaylığına ve olasılığa bak: arızaların çoğu bağlantı noktalarında (klemens, priz, anahtar, buat ekleri) olur, kablonun ortasında değil. Matkap delikleri, çiviler, yeni takılan raflar ve ıslak hacimler en şüpheli yerlerdir.' },
        { box: 'mistake', title: 'Parça değiştirerek arıza aramak', text: '"Sigortayı değiştirelim, olmazsa RCD\'yi değiştiririz" yaklaşımı hem pahalıdır hem de çoğu zaman sonuç vermez: RCD atıyorsa genellikle RCD değil, korunan devre arızalıdır. Bir parçayı ancak ölçümle arızalı olduğunu gösterdiğinde değiştir.' },
      ],
    },
    // ============================================================ 2
    {
      id: 'sigorta',
      title: 'Sigorta atıyor: kısa devre mi, aşırı yük mü?',
      blocks: [
        { p: 'Otomatik sigortanın iki açma mekanizması vardır: **manyetik** (anlık; kısa devre akımlarında, B eğrisinde 3–5 In, C eğrisinde 5–10 In arasında) ve **termik** (gecikmeli; aşırı yükte, akım büyüdükçe daha hızlı). Sigortanın **nasıl** attığı, arızanın türünü söyler: kaldırır kaldırmaz "pat" diye atıyorsa kısa devre; dakikalarca çalışıp sonra atıyorsa aşırı yük. Bkz. **Sigortalar, kaçak akım ve aşırı gerilim**.' },
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Nasıl bulunur', 'Çözüm'],
            rows: [
              ['Kaldırınca hemen atıyor, yük bağlı olmasa da', 'Kablo ya da buatta L–N veya L–PE kısa devresi (çivi, matkap, ezik kablo, ıslanmış ek)', 'Tüm yükleri ayır; yalıtım ölçerle L–N ve L–PE ölç; yarılayarak buat buat ayır', 'Arızalı kablo parçasını yenile, eki klemensle yeniden yap'],
              ['Kaldırınca hemen atıyor, ama yükler çıkarılınca atmıyor', 'Bir cihazın içinde kısa devre (rezistans, motor sargısı, şarj aleti)', 'Yükleri tek tek tak; atma anındaki cihaz suçludur', 'Cihaz onarıma ya da değişime'],
              ['Belli bir cihaz açılınca hemen atıyor', 'Cihaz kısa devresi ya da yüksek ilk kalkış akımı (motor, büyük trafo, LED sürücü grubu)', 'Cihazı başka prizde dene; kalkış akımını pensle (inrush) ölç', 'Cihaz arızalıysa onar; değilse uygun eğri (C) ve kesit kontrolüyle projelendir'],
              ['Birkaç dakika ya da saat sonra atıyor', 'Aşırı yük: çok sayıda ısıtıcı aynı hatta', 'Pensle linye akımını ölç; yükleri listele', 'Yükü başka hatlara dağıt ya da yeni linye çek'],
              ['Rastgele zamanlarda, akım düşükken atıyor', 'Sigorta klemensi gevşek ve ısınıyor (termik eleman dışarıdan ısınır), sigorta yorulmuş', 'Termal kamera ya da elle sıcaklık; klemens izi, kararma', 'Klemensi sık ya da kablo ucunu yenile; sigortayı değiştir'],
            ],
          },
        },
        { h: 'Kısa devreyi bulmak' },
        { steps: [
          'Sigortayı indirilmiş (OFF) bırak, linyenin tüm fişlerini çek. Aydınlatma devresiyse lambaları sök ve anahtarları "yanık" konuma (ON) al; açık duran anahtarın arkasındaki kablo ölçülmeden kalır.',
          'Ana şalteri kapatıp gerilim yokluğunu doğrula. Panoda linyenin faz iletkenini sigortadan sök. Yalıtım ölçerle (500 V) L–N ve L–PE ölç. Düşük değer (ör. 0 Ω ya da birkaç kΩ) kablo/buat arızasını gösterir.',
          'Değer yüksekse (> 1 MΩ) kablo sağlamdır; arıza yüklerdedir. Yükleri tek tek takıp sigortayı kaldırarak suçluyu bul.',
          'Değer düşükse hattın ortasındaki buatı aç, ekleri ayır, iki yarıyı ayrı ayrı ölç. Düşük okuyan yarıda yarılamaya devam et.',
          'Arızalı parçayı bulduğunda nedenine bak: çivi mi, boruya sıkışma mı, nem mi? Kabloyu boru içinde yenileyebiliyorsan yenile; ek yapmak zorundaysan buat içinde klemensle yap, gömme ek yapma.',
          'Onarımdan sonra yalıtım ölçümünü tekrarla, sonra enerji ver.',
        ] },
        { box: 'tip', title: 'Çivi ve matkap izi', text: 'Yeni asılmış bir tablo, raf ya da perde rayı kısa devrenin en olası nedenidir. Kullanıcıya "son günlerde duvara bir şey astınız mı?" diye sor. Kablo dikey ve yatay hatlarda gider (buattan prize dik, anahtardan tavana dik); bu hatların üzerine delik açılmışsa yerini tahmin edebilirsin.' },
        { h: 'Aşırı yükü ölçmek' },
        { p: 'Aşırı yükü pens ampermetre ile linye kablosunun **fazını tek başına** sararak ölçersin (faz ve nötrü birlikte sararsan alanlar birbirini götürür ve 0 okursun). Termik koruma, akım anma değerinin biraz üstündeyken uzun süre bekler; TS EN 60898-1\'e göre 1,13 · In\'de bir saat içinde açmaz, 1,45 · In\'de bir saat içinde açar. Bu yüzden "bir saat sonra atıyor" şikâyeti tipik aşırı yüktür.' },
        {
          example: {
            title: 'Mutfakta akşamları atan sigorta',
            q: `Bir B16 mutfak priz hattı akşam yemeği sırasında atıyor. Pensle ölçüm: ${loads.map(([n, p]) => `${n} ${p} W`).join(', ')} aynı hatta. Neden atıyor?`,
            given: loads.map(([n, p]) => `${n}: ${p} W`).concat(['B16, U = 230 V']),
            steps: [
              `Toplam güç = ${loads.map(([, p]) => p).join(' + ')} = ${loads.reduce((a, [, p]) => a + p, 0)} W.`,
              `Akım ≈ P / U = ${loads.reduce((a, [, p]) => a + p, 0)} / 230 ≈ ${fmt(loadI, 1)} A. Bu, 16 A\'in ${fmt(loadI / 16, 2)} katı.`,
              `1,13 · 16 = ${fmt(1.13 * 16, 1)} A ile 1,45 · 16 = ${fmt(1.45 * 16, 1)} A arasında: standart bu bölgede kesin süre vermez. Üst sınıra yakın olduğu için tipik olarak yarım saat–bir saat içinde açar; ısıtıcının ve fırının termostatı girip çıktıkça süre uzar.`,
              `Pensle yerinde ölçüm hesabı doğrular: üçü birlikte çalışırken ≈ ${fmt(loadI, 0)} A okursun.`,
            ],
            result: `Sigorta doğru çalışıyor; sorun yük. Isıtıcıyı başka linyeye al (kalan ≈ ${fmt(loadRest, 1)} A) ya da fırına ayrı linye çek. Sigortayı 20 A\'e büyütmek çözüm değildir: ${fmt(loadI, 0)} A onu da zorlar, prizler 16 A\'liktir, kablonun döşeme biçimi de çoğu zaman bunu kaldırmaz.`,
          },
        },
        { box: 'mistake', title: 'Sigortayı büyütmek', text: 'Sigorta kabloyu korur, cihazı değil. 2,5 mm² kablonun önüne 25 A sigorta takarsan sigorta artık atmaz ama kablo yalıtımı ısınır, yaşlanır, buatlardaki ekler kızarır ve yangın başlar. "Atıyor" şikâyetinin çözümü yükü dağıtmak ya da kesiti büyütüp sigortayı yeni kesite göre seçmektir.' },
      ],
    },
    // ============================================================ 3
    {
      id: 'kacak-akim',
      title: 'Kaçak akım rölesi (RCD) atıyor',
      blocks: [
        { p: 'Kaçak akım rölesi, fazdan giden akım ile nötrden dönen akım arasındaki farkı izler. Fark, anma kaçak akımının (genellikle 30 mA) yarısı ile tamamı arasında bir değere gelince açar; sağlam rölelerin çoğu 18–28 mA civarında atar. RCD atıyorsa bir yerde akım **faz–nötr devresinin dışına**, yani PE\'ye ya da toprağa kaçıyor, ya da nötr akımı başka bir RCD\'nin üzerinden dönüyordur. RCD\'nin kendisi nadiren arızalıdır; önce korunan devrelerden şüphelen.' },
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Ölçüm / ayırma', 'Çözüm'],
            rows: [
              ['Kaldırınca hemen atıyor', 'L–PE ya da N–PE yalıtım hatası; nötr ile PE bir yerde birleşik', 'Devreleri tek tek ayır; her devrede L–PE ve N–PE yalıtım ölçümü', 'Arızalı devreyi bul ve onar'],
              ['Belli bir cihaz çalışınca atıyor', 'Cihazın ısıtıcı rezistansı nem çekmiş (çamaşır, bulaşık makinesi, termosifon), motor sargısı kaçak', 'Cihazı ayrı prize tak; cihazın L+N – gövde yalıtım ölçümü', 'Rezistansı ya da cihazı değiştir'],
              ['Yağmurda ya da nemli havada atıyor', 'Dış mekân prizi, bahçe armatürü, çatı/balkon buatında su; yerin altındaki kabloda ek', 'Kuru ve yağmurlu havada N–PE ve L–PE ölçümlerini karşılaştır', 'Uygun IP sınıfı, kapalı buat, aşağıdan kablo girişi, damla döngüsü'],
              ['Rastgele, gece/gündüz fark etmeden', 'Çok sayıda elektronik cihazın toplam sürekli kaçağı (filtre kondansatörleri); aşırı gerilim darbesi', 'Pens tipi kaçak akım ölçerle (mA hassas) PE iletkeninde ya da L+N\'yi birlikte sararak ölç', 'Yükleri birkaç RCD\'ye dağıt; sürekli kaçak IΔn\'nin %30\'unu geçmesin'],
              ['Bir devrenin anahtarı açılınca başka bir RCD atıyor', 'Komşu RCD\'lerin nötrleri karışmış (bir devrenin nötrü diğer RCD\'nin nötrüne bağlanmış)', 'Her RCD altındaki devrelerin nötrlerini takip et; RCD\'yi tek tek kapatıp devreleri gözle', 'Her devrenin nötrünü kendi RCD\'sinin çıkışına bağla'],
              ['Test butonunda atmıyor ya da hiç atmıyor', 'RCD mekanizması arızalı', 'RCD test cihazıyla 1× ve 5× IΔn testleri', 'RCD\'yi değiştir'],
            ],
          },
        },
        { h: 'Devreleri tek tek ayırma' },
        { steps: [
          'RCD\'nin altındaki tüm otomatik sigortaları indir (OFF). RCD\'yi kaldır: atıyorsa arıza RCD ile sigortalar arasındadır (pano içi kablaj ya da nötr bağlantısı) ya da bir devrenin **nötrü** sigortadan geçmediği için hâlâ bağlıdır.',
          'Sigortaları tek tek kaldır. RCD hangi sigorta kalkınca atıyorsa o devre şüphelidir. Atma, devrede bir cihaz çalıştığında oluyorsa cihazı da çalıştır.',
          'Şüpheli devrenin fişlerini çek ve tekrarla. Hâlâ atıyorsa arıza kablodadır; atmıyorsa cihazlardadır.',
          'Sigortalar inikken bile atıyorsa nötrden şüphelen: tek kutuplu sigortalar yalnız fazı keser. Ana şalteri kapat, o devrenin nötrünü N barasından sökerek N–PE yalıtım ölçümü yap.',
          'Kabloda arıza varsa yarılama yöntemiyle buat buat ayırarak yerini bul.',
        ] },
        { fig: figRcdTree(), caption: 'RCD atıyor: sol kol faz tarafını, sağ kol nötr tarafını ayırır. Her iletken sökme ve takma işinde ana şalter kapalıdır; yalnız deneme anında enerji verilir.' },
        { checklist: { id: 'ariza-rcd-tur', title: 'RCD atıyor: sırayla ele', items: [
          'Kullanıcıya soruldu: ne zaman, hangi cihazla, yağmurda mı?',
          'RCD\'nin altındaki sigortalar indirildi, RCD tek başına denendi.',
          'Sigortalar tek tek kaldırıldı, attıran linye belirlendi.',
          'O linyenin bütün fişleri çekildi, sabit cihazları ayrıldı.',
          'L–PE ve N–PE yalıtımı 500 V DC ile ölçüldü, sayılar yazıldı.',
          'Dış mekân prizi, bahçe armatürü ve ıslak hacim buatları açılıp bakıldı.',
          'Komşu RCD\'lerin nötrleri arasında süreklilik olmadığı kontrol edildi.',
          'Onarımdan sonra RCD test cihazıyla 1× ve 5× ölçüldü.',
        ] } },
        { box: 'note', title: 'N–PE arızası sigortayı attırmaz', text: 'Nötr ile koruma iletkeni bir buatta birbirine değerse normal çalışmada hiçbir şey olmaz gibi görünür: lambalar yanar, sigorta atmaz. Ama nötrden dönmesi gereken akımın bir kısmı PE üzerinden döner ve RCD bunu kaçak olarak görür. Bu yüzden RCD atma arızalarında **N–PE yalıtım ölçümü** en önemli ölçümdür ve bunun için nötrü N barasından ayırman gerekir.' },
        { h: 'Komşu RCD\'lerin nötrlerinin karışması' },
        { p: 'Panoda iki RCD varsa (ör. RCD1 aydınlatma ve odalar, RCD2 ıslak hacimler) her devrenin nötrü **kendi RCD\'sinin çıkışındaki** nötr barasına bağlanmalıdır. Bir buatta iki devrenin nötrü ortak kullanılmışsa ya da panoda bir nötr yanlış baraya takılmışsa, RCD1\'in fazından giden akım RCD2\'nin nötründen döner. İki RCD de farkı görür; yük çalıştığı anda biri ya da ikisi birden atar. Belirti tipiktir: "salonun ışığını yakınca banyo RCD\'si atıyor".' },
        { box: 'tip', title: 'Pensle nötr akımı kontrolü', text: 'Bir devrenin fazını ve nötrünü pensle birlikte sar: sağlıklı devrede 0 ya da birkaç mA okursun. Yük çalışırken amper düzeyinde bir değer okuyorsan nötr akımı başka bir yoldan dönüyordur: ya PE\'ye kaçak var ya da nötr başka bir devreyle karışmış. RCD yükü takar takmaz atıyorsa bu ölçüme vakit kalmaz; o zaman enerjiyi kes, iki RCD\'nin nötr barasını linyelerden ayrı ayrı ölç: iki grubun nötrleri arasında süreklilik varsa bir buatta birleşmişler demektir.' },
        { box: 'mistake', title: 'RCD\'yi iptal etmek ya da köprülemek', text: 'RCD sürekli atıyor diye onu köprülemek ya da devreyi RCD\'nin önüne almak, insanı elektrik çarpmasından koruyan son engeli kaldırmaktır. Atma bir uyarıdır: bir yerde akım insan vücudundan da geçebilecek bir yola kaçıyor. **Yapma.** Nedeni bul ve gider. Arızalı devreyi geçici olarak kapalı tutmak, RCD\'yi iptal etmekten her zaman doğrudur.' },
      ],
    },
    // ============================================================ 4
    {
      id: 'notr-kopmasi',
      title: 'Nötr kopması',
      blocks: [
        { p: 'Nötr kopması, sahada en tehlikeli ve en çok yanlış teşhis edilen arızalardan biridir. Belirtileri nötrün nerede koptuğuna göre değişir: tek bir linyede mi, dairenin girişinde mi, yoksa üç fazlı bir binanın ana girişinde mi?' },
        { h: 'Tek fazlı devrede nötr kopması' },
        { list: [
          'Kopmanın ötesindeki prizler ve lambalar çalışmaz; sigorta ve RCD atmaz (faz sağlamdır, akım akamadığı için kaçak da yoktur).',
          'Faz kalemi prizin **her iki deliğinde de** yanar: nötr deliği yük üzerinden faza bağlı kaldığı için faz potansiyelindedir. Bu, "nötr kopuk" belirtisinin klasiğidir.',
          'Voltmetreyle L–N arası 0 V ya da düşük, L–PE arası 230 V, N–PE arası yaklaşık 230 V okursun (yük bağlıyken).',
          'En çok buat eklerinde, prizden prize geçişte priz klemensinde, panoda N barasında gevşek vidada olur.',
        ] },
        { box: 'warn', title: 'Kopuk nötr faz gibidir', text: 'Nötr kopukken kopmanın yük tarafındaki nötr iletkeni faz gerilimindedir. "Nötre dokunmak güvenli" alışkanlığı burada çarpılmaya yol açar. Her iletkeni, nötr dâhil, ölçmeden dokunma.' },
        { h: 'Üç fazlı binada nötr kopması: aşırı gerilim' },
        { p: 'Üç fazlı beslenen bir binada (ya da üç fazlı abonede) tek fazlı yükler üç faza dağıtılır ve ortak nötre bağlanır. Nötr sağlamken her yük 230 V görür; nötr akımı fazlar arasındaki dengesizliği taşır. **Ana nötr koparsa** yüklerin ortak noktası (bina nötr barası) artık trafonun yıldız noktasına bağlı değildir; "yüzer" hâle gelir. O zaman yükler fazlar arası 400 V\'a seri bağlı gibi davranır ve gerilim yüklerin direncine göre paylaşılır: **az yüklü faz yüksek gerilim, çok yüklü faz düşük gerilim görür.** Az yüklü fazdaki televizyon, modem, buzdolabı kartı 300 V\'un üstünde gerilimle birkaç saniyede yanar; çok yüklü fazdaki lambalar kısık yanar.' },
        { fig: figNeutral(), caption: `Ana nötr koptuğunda yüklerin gördüğü gerilim (direnç yükü varsayımıyla hesaplanmış). L1\'deki ${triP[0]} W\'lık yük ${fmt(triU[0], 0)} V, L2\'deki ${triP[1]} W\'lık az yük ${fmt(triU[1], 0)} V görüyor.` },
        {
          example: {
            title: 'İki fazda yüklü binada nötr kopması',
            q: `Bir binada nötr kopuyor. L1\'de ${twoP[0]} W\'lık bir ısıtıcı çalışıyor, L2\'de yalnız ${twoP[1]} W\'lık bir televizyon ve modem açık, L3\'te yük yok. Yükleri direnç kabul ederek her yükün gördüğü gerilimi bul.`,
            given: [`P1 = ${twoP[0]} W, P2 = ${twoP[1]} W, P3 = 0`, 'Anma 230 V, faz arası ≈ 400 V'],
            steps: [
              `Dirençler: R1 = 230² / ${twoP[0]} = ${fmt(twoR[0], 0)} Ω, R2 = 230² / ${twoP[1]} = ${fmt(twoR[1], 0)} Ω.`,
              `L3 boş olduğundan iki yük L1–L2 arasındaki ${fmt(ULL, 0)} V\'a seri bağlıdır. Akım I = ${fmt(ULL, 0)} / (${fmt(twoR[0], 0)} + ${fmt(twoR[1], 0)}) ≈ ${fmt(twoI, 2)} A.`,
              `U1 = I · R1 ≈ ${fmt(twoU[0], 0)} V (ısıtıcı neredeyse çalışmaz).`,
              `U2 = I · R2 ≈ ${fmt(twoU[1], 0)} V (televizyon ve modem anmanın %${fmt((twoU[1] / 230) * 100 - 100, 0)} üstünde gerilim görür).`,
            ],
            result: `Az yüklü L2\'deki cihazlar ≈ ${fmt(twoU[1], 0)} V görür ve kısa sürede yanar. Gerçek cihazlar direnç gibi davranmaz ama sonuç değişmez: dengesizlik büyüdükçe az yüklü fazın gerilimi faz arası gerilime yaklaşır.`,
          },
        },
        { p: 'Aşağıdaki canlı şemada üç daire, tek ortak nötr var. Önce yükleri değiştirip gerilimlerin 230 V\'ta kaldığını gör; sonra nötrü kopar ve dairelerin prizlerini multimetreyle yeniden ölç.' },
        { live: 'notr-kopmasi' },
        { fig: figPlot(), caption: `L1\'de ${P1fix} W sabitken L2\'deki yük değiştikçe iki yükün gördüğü gerilim (nötr kopuk, L3 boş). L2 yükü azaldıkça L2 gerilimi 400 V\'a yaklaşır; yükler eşitken bile her biri yalnız ≈${fmt(u2(P1fix), 0)} V görür.` },
        {
          calc: {
            title: 'Nötr kopmasında yük gerilimleri',
            inputs: [
              { k: 'p1', label: 'L1 fazındaki yük', v: 2500, unit: 'W' },
              { k: 'p2', label: 'L2 fazındaki yük', v: 300, unit: 'W' },
              { k: 'p3', label: 'L3 fazındaki yük', v: 1000, unit: 'W' },
            ],
            out: (v) => {
              const P = [v.p1, v.p2, v.p3];
              if (P.some((p) => !Number.isFinite(p) || p < 0)) return 'Yükleri 0 ya da pozitif watt olarak gir.';
              const nz = P.filter((p) => p > 0).length;
              if (nz === 0) return 'Hiç yük yok: akım akmaz.';
              if (nz === 1) return 'Yalnız bir fazda yük var: nötr kopunca devre tamamlanmaz, yük çalışmaz (0 V). Ama nötr iletkeni faz gerilimindedir — dokunma!';
              const U = neutralBreak(P);
              const lines = U.map((u, i) => (P[i] > 0 ? `L${i + 1}: **${fmt(u, 0)} V**${u > 253 ? ' ⚠ aşırı gerilim' : u < 207 ? ' (düşük)' : ''}` : `L${i + 1}: yük yok`));
              return `Nötr kopukken yüklerin gördüğü gerilim (direnç yükü varsayımı):\n${lines.join('\n')}\nNötr sağlamken hepsi 230 V görürdü.`;
            },
          },
        },
        { h: 'Nötr kopmasını tanımak ve yapılacaklar' },
        { list: [
          'Kullanıcı şikâyeti: "bazı odalarda ışıklar çok parlak, bazılarında kısık", "aynı anda televizyon ve modem yandı", "ısıtıcıyı açınca öbür odanın lambası parladı".',
          'Ölçüm: her fazda L–N gerilimini ölç. Değerler 230 V\'tan çok farklıysa ve yük değiştikçe oynuyorsa nötr kopmuş ya da gevşektir. N ile PE arasında da birkaç volttan fazla gerilim okursun.',
          'Hemen yapılacak: ana şalteri kapat, hassas cihazları prizden çek, kullanıcıyı uyar. Arıza sayaç öncesindeyse (dağıtım şirketinin hattı, bina giriş kutusu) **dağıtım şirketine haber ver**; sayaç öncesine yetkisiz müdahale etme.',
          'Bina içindeyse: ana panodaki nötr bağlantılarını, kolon hattının nötr klemenslerini, pabuçlarını kontrol et. Kararmış, erimiş nötr pabucu tipik iz bırakır.',
          'Onarımdan sonra tüm fazlarda L–N gerilimini yükle ve yüksüz ölç, hasar gören cihazları tespit edip kullanıcıya bildir.',
        ] },
        { box: 'warn', title: 'PEN koparsa toprak da güvenli değildir', text: 'Nötr ile koruma iletkeninin bina girişinde birleştiği sistemde (TN-C-S) kopukluk **birleşme noktasından önceyse**, yüzen yalnız nötr değildir: PE barası ve ona bağlı bütün metal gövdeler de onunla birlikte yükselir. Böyle bir durumda N–PE arası 0 V okur ve "nötr sağlam" sanırsın; RCD de atmaz, çünkü PE\'deki gerilim onun gözünden kaçar. Bina dışındaki gerçek toprağa göre ölç, kimseye metal gövdelere dokunmamasını söyle ve dağıtım şirketini ara. Temel topraklaması ve ana eşpotansiyel bağlantı bu tehlikeyi küçülttüğü için vazgeçilmezdir (bkz. **Topraklama ve eşpotansiyel**).' },
        { box: 'mistake', title: 'Nötrü toprağa bağlayarak "düzeltmek"', text: 'Kopuk nötr yerine PE ile nötrü köprülemek ya da nötrü su borusuna bağlamak "çalıştırır" gibi görünür ama nötr akımını koruma iletkenine ve bina metal aksamına yükler; RCD\'yi işlevsiz bırakır ve borular üzerinde gerilim oluşturabilir. **Yapma.** Nötrü onar.' },
        { box: 'tip', title: 'Aşırı gerilim koruma rölesi', text: 'Nötr kopması riskinin yüksek olduğu yerlerde (eski kolon hatları, havai hat besleme) dağıtım panosuna faz–nötr gerilimini izleyen bir aşırı/düşük gerilim koruma rölesi koymak, cihazları korumanın ucuz bir yoludur. Bkz. **Sigortalar, kaçak akım ve aşırı gerilim**.' },
      ],
    },
    // ============================================================ 5
    {
      id: 'isik-priz',
      title: 'Işık ve priz arızaları',
      blocks: [
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Ölçüm / kontrol', 'Çözüm'],
            rows: [
              ['Işık titriyor', 'Gevşek bağlantı (duy, anahtar, buat), arızalı LED sürücü, uyumsuz dimmer', 'Titreşim dokununca değişiyor mu; gerilimi yük altında ölç; başka lambayla dene', 'Bağlantıyı yenile; sürücüyü değiştir; LED uyumlu dimmer'],
              ['Işık kısık yanıyor', 'Yüksek dirençli bağlantı (gerilim düşümü), nötr kopması (üç fazlı binada), arızalı sürücü', 'Lamba uçlarında yük altında gerilim; fazlar arası karşılaştırma', 'Bağlantıyı onar; nötr kontrolü'],
              ['Lamba kapalıyken sönük yanıyor (hayalet ışık)', 'Işıklı anahtarın akımı; uzun kablolarda kapasitif kuplaj; anahtar nötrü kesiyor', 'Polarite kontrolü; anahtarı çıkarıp dene', 'Işıksız anahtar, yük direnci/LED için kondansatör modülü, polariteyi düzelt'],
              ['Priz çalışmıyor', 'Sigorta/RCD atık, kopuk faz ya da nötr, gevşek priz klemensi, prizler arası geçiş kopuk', 'Adım adım ölçüm (aşağıda)', 'Kopuk bağlantıyı bul ve yenile'],
              ['Faz kalemi her yerde yanıyor', 'Nötr kopuk; ya da kalem kapasitif olarak yanlış gösteriyor', 'Voltmetreyle L–N, L–PE, N–PE ölç', 'Nötrü onar; kaleme güvenme'],
              ['Gerilim düşük (ör. 200 V)', 'Uzun hat, ince kesit, şebeke gerilimi düşük, yüksek dirençli bağlantı', 'Sayaç çıkışında ve uçta gerilimi karşılaştır', 'Kesit büyüt, bağlantıları onar; şebeke düşükse dağıtım şirketine bildir'],
            ],
          },
        },
        { h: 'Titreyen ve kısık yanan ışık' },
        { p: 'Akkor lamba gevşek bağlantıda titrerdi; LED lambada titreme sürücünün davranışına da bağlıdır. Önce aynı armatüre sağlam olduğunu bildiğin bir lamba tak. Titreme sürüyorsa bağlantıdan şüphelen: anahtarın arkası, duy klemensleri, buattaki ek. Dimmer varsa dimmerin LED uyumlu olup olmadığına ve en düşük yük sınırına bak; kısılabilir olmayan LED lamba dimmerle titrer. Lamba ancak çok yükü olan cihazlar (çamaşır makinesi ısıtıcısı, fırın) çalışınca kısılıyorsa ortak bir nötr ya da faz bağlantısı yüksek dirençlidir: bu, yanmak üzere olan bir klemensin belirtisidir.' },
        { h: 'Hayalet ışık: kapalıyken sönük yanan LED' },
        { p: 'LED lambalar çok küçük akımla bile hafif ışık verir. Anahtar kapalıyken lambaya üç yoldan akım gelebilir: **(1)** ışıklı (gece lambalı) anahtar, ışığı için lamba üzerinden küçük bir akım geçirir; **(2)** anahtar nötrü kesiyorsa lamba her zaman fazdadır ve küçük kaçaklarla parlar; **(3)** anahtar ile lamba arasındaki kablo, aynı borudaki faz iletkeniyle kondansatör gibi davranır ve kapasitif akım taşır.' },
        {
          example: {
            title: 'Kapasitif kuplajla hayalet akım',
            q: `Anahtardan lambaya giden ${runLen} m\'lik dönüş iletkeni, aynı boruda faz iletkeniyle yan yana gidiyor. İki iletken arası kapasite yaklaşık ${fmt(capPerM * 1e12, 0)} pF/m. Anahtar açıkken lambaya ne kadar akım ulaşabilir?`,
            given: [`ℓ = ${runLen} m`, `c ≈ ${fmt(capPerM * 1e12, 0)} pF/m`, 'f = 50 Hz, U = 230 V'],
            steps: [
              `Toplam kapasite C = ${runLen} · ${fmt(capPerM * 1e12, 0)} pF = ${fmt(cTot * 1e9, 1)} nF.`,
              `Kapasitif reaktans Xc = 1 / (2π · 50 · C) ≈ ${fmt(xc / 1e6, 2)} MΩ.`,
              `Akım I ≈ 230 / Xc ≈ ${fmt(iGhost, 2)} mA.`,
              'Bu akım insanı etkilemez ama bir LED sürücünün kondansatörünü yavaşça doldurur; LED ya sürekli sönük yanar ya da birkaç saniyede bir yanıp söner.',
            ],
            result: `≈ ${fmt(iGhost, 2)} mA\'lik kapasitif akım LED\'i hafifçe yakmaya yeter. Çözüm: önce polariteyi kontrol et (anahtar fazı kesmeli), ışıklı anahtarı değiştir; sürerse lamba uçlarına üreticinin önerdiği küçük bir yük/kondansatör modülü tak.`,
          },
        },
        { h: 'Priz çalışmıyor: adım adım ölçüm' },
        { steps: [
          'Panoya bak: sigorta ya da RCD atmış mı? Atmışsa kaldırmadan önce nedenini düşün (bkz. önceki kısımlar).',
          'Prize bilinen sağlam bir cihaz tak ya da voltmetreyle L–N, L–PE, N–PE ölç. Sağlam prizde: L–N ≈ 230 V, L–PE ≈ 230 V, N–PE ≈ 0–2 V.',
          'L–N = 0, L–PE = 230 V, N–PE ≈ 230 V (yük takılıyken): **nötr kopuk.** L–N = 0, L–PE = 0: **faz kopuk** (ya da sigorta). L–N = 230, L–PE = 0: **PE kopuk** — priz çalışır ama korumasızdır. Boşta kalan PE ucu 0 V yerine 30–120 V arası oynak bir değer de gösterebilir; bu hayalet gerilimdir, aşağıdaki yorum tablosuna bak.',
          'Aynı hattaki önceki prizi ölç. Önceki priz sağlamsa kopukluk ikisi arasındadır: genellikle önceki prizin çıkış klemensinde (zincirleme bağlantıda) ya da aradaki buatta.',
          'Enerjiyi kes, gerilim yokluğunu doğrula, prizi sök. Klemenslerde kararma, gevşek vida, kırık iletken ucu ara. Kırık ucu kes, yeniden soy ve sık.',
          'Enerji ver ve tüm prizleri yeniden ölç; o hattın PE sürekliliğini kontrol et.',
        ] },
        { h: 'Üç ölçüm, bir teşhis' },
        { p: 'Prizde yalnız L–N ölçen elektrikçi arızanın yarısını kaçırır. Üç ölçümü birden al, sonra tablodan oku. (L: panodan gelen fazın olması gereken uç.)' },
        {
          table: {
            head: ['L–N', 'L–PE', 'N–PE', 'Teşhis', 'Nereye bakarsın'],
            rows: [
              ['≈ 230 V', '≈ 230 V', '0–2 V', 'Sağlam', 'Sorun cihazda ya da fişte'],
              ['0 V', '0 V', '0 V', 'Faz gelmiyor', 'Sigorta, önceki prizin faz klemensi, buat'],
              ['0 V', '≈ 230 V', '≈ 230 V (yük takılı)', 'Nötr kopuk', 'Önceki prizin nötr klemensi, buat, N barası'],
              ['Oynak', '≈ 230 V', '0–100 V, oynak', 'Nötr kopuk, hatta yük yok', 'Aynı yer; yük takınca tablo netleşir'],
              ['≈ 230 V', '0 V ya da oynak', '0 V ya da oynak', 'PE kopuk ya da hiç çekilmemiş', 'Priz toprak ucu, buat, PE barası'],
              ['≈ 230 V', '0–2 V', '≈ 230 V', 'Faz ile nötr yer değiştirmiş', 'Priz ya da buat bağlantısı'],
              ['≈ 230 V, yükte 210 V altı', '≈ 230 V', 'Yükte 10–20 V', 'Nötrde yüksek dirençli ek', 'Isınan klemens: hemen bul'],
              ['300 V üstü ya da 180 V altı, yükle oynuyor', 'Farklı', 'Farklı', 'Ana nötr kopuk', 'Ana şalteri kapat, **Nötr kopması** kısmına dön'],
            ],
          },
        },
        { box: 'mistake', title: 'Faz kalemine güvenmek', text: 'Tornavida tipi faz kalemi vücudun kapasitesiyle çalışır: kopuk nötrde, uzun bir kablonun ucunda ya da kapasitif kuplajda yanar; kuru zeminde ya da eldivenle sönük kalır. "Kalem yanmıyor, gerilim yok" diyerek kabloya dokunma. Gerilim yokluğunu iki kutuplu dedektör ya da voltmetreyle, tüm iletken çiftleri arasında doğrula.' },
        { h: 'Düşük gerilim' },
        { p: 'Gerilim düşükse önce sayaç çıkışında (ya da ana panoda) ölç. Orada da düşükse sorun şebekededir; dağıtım şirketine bildir. Panoda normal, uçta düşükse kayıp tesisattadır: ya kablo çok uzun ve ince ya da bir bağlantı yüksek dirençli. Kablo direncinden beklenen düşümü hesapla, ölçtüğünle karşılaştır.' },
        {
          example: {
            title: 'Garajdaki kompresör kalkmıyor',
            q: `Garaj prizi panodan ${vdLen} m uzakta, ${fmt(vdS, 1)} mm² kabloyla besleniyor. Kompresör çalışırken ${vdI} A çekiyor. Hattaki gerilim düşümü ne kadar?`,
            given: [`ℓ = ${vdLen} m`, `S = ${fmt(vdS, 1)} mm²`, `I = ${vdI} A`, 'ρ(Cu) = 0,0178 Ω·mm²/m'],
            steps: [
              `ΔU = 2 · ℓ · I · ρ / S = 2 · ${vdLen} · ${vdI} · 0,0178 / ${fmt(vdS, 1)} ≈ ${fmt(vdDrop, 1)} V.`,
              `Yüzde ≈ ${fmt(vdDrop, 1)} / 230 · 100 ≈ %${fmt((vdDrop / 230) * 100, 1)}.`,
              `Motor kalkışında akım birkaç kat yükselir; kalkış anındaki düşüm ${fmt(vdDrop * 4, 0)} V düzeyine çıkabilir ve motor kalkamaz, uğuldar.`,
            ],
            result: `Normal çalışmada bile %${fmt((vdDrop / 230) * 100, 1)} düşüm var; yönetmeliğin motor devresi sınırı %3. 4 mm² ile %${fmt((vdAt(4) / 230) * 100, 1)} kalır, yetmez; ${vdOk} mm² ile %${fmt((vdAt(vdOk) / 230) * 100, 1)}\'ye iner. Kesit ${vdOk} mm²\'ye büyütülmeli ya da garaja kalın hatla tali pano çekilmeli (bkz. **Kablolar ve kesit seçimi**).`,
          },
        },
        {
          calc: {
            title: 'Kablo mu suçlu, gevşek ek mi?',
            inputs: [
              { k: 'l', label: 'Hat boyu (tek yön)', v: 20, unit: 'm' },
              { k: 's', label: 'Bakır kesit', v: 2.5, options: [[1.5, '1,5 mm²'], [2.5, '2,5 mm²'], [4, '4 mm²'], [6, '6 mm²'], [10, '10 mm²']] },
              { k: 'i', label: 'Yük akımı (pensle)', v: 10, unit: 'A' },
              { k: 'du', label: 'Ölçülen düşüm (pano − hat sonu, yük bağlıyken)', v: 9, unit: 'V' },
            ],
            out: (v) => {
              if (!(v.l > 0) || !(v.s > 0) || !(v.i > 0) || !(v.du >= 0)) return 'Hat boyunu, akımı ve ölçülen düşümü gir.';
              const exp = (2 * v.l * v.i * 0.0225) / v.s;
              const extra = v.du - exp;
              const head = `Bu kablodan beklenen düşüm (sıcak bakır): **${fmt(exp, 1)} V**. Ölçtüğün: ${fmt(v.du, 1)} V.`;
              if (extra <= Math.max(1, exp * 0.3)) return `${head}\nFazlası yok: ekler sağlam. Düşüm hâlâ çoksa kesiti büyüt ya da hattı kısalt.`;
              return `${head}\n${fmt(extra, 1)} V fazla: yolda yaklaşık **${fmt(extra / v.i, 2)} Ω**\'luk bir ek var ve bu yükte orada **${fmt(extra * v.i, 0)} W** ısı çıkıyor. Enerjiyi kes, önceki priz ve buat klemenslerini aç.`;
            },
          },
        },
      ],
    },
    // ============================================================ 6
    {
      id: 'isinma-carpma',
      title: 'Isınan bağlantılar, ses ve elektrik çarpması hissi',
      blocks: [
        { h: 'Bağlantı ısınıyor ya da eriyor' },
        { p: 'Bir bağlantı noktasındaki ısı I²·R ile üretilir: akımın karesi ile **temas direncinin** çarpımı. İyi sıkılmış bir klemensin temas direnci birkaç miliohmdur; gevşek, oksitlenmiş ya da yetersiz sıkılmış bir klemensin direnci bunun onlarca katına çıkabilir. Isınma direnci daha da artırır (oksitlenme hızlanır), bu bir kısır döngüdür: sonunda yalıtım erir, ark başlar.' },
        {
          example: {
            title: 'Gevşek klemenste ısı',
            q: `Bir priz klemensi ${ic} A taşıyor. Sıkı bağlantıda temas direnci ${fmt(rcGood * 1000, 0)} mΩ, gevşek bağlantıda ${fmt(rc * 1000, 0)} mΩ. Her durumda klemenste ne kadar ısı üretilir?`,
            given: [`I = ${ic} A`, `R(sıkı) = ${fmt(rcGood * 1000, 0)} mΩ`, `R(gevşek) = ${fmt(rc * 1000, 0)} mΩ`],
            steps: [
              `Sıkı: P = I² · R = ${ic}² · ${fmt(rcGood, 3)} = ${fmt(pcGood, 2)} W.`,
              `Gevşek: P = ${ic}² · ${fmt(rc, 2)} = ${fmt(pc, 1)} W.`,
              `Gevşek bağlantı ${fmt(pc / pcGood, 0)} kat daha fazla ısı üretiyor; ${fmt(pc, 0)} W, avuç içi büyüklüğünde bir priz kasasında küçük bir havya ucu kadar ısı demektir.`,
            ],
            result: 'Isınan bir prizde sorun neredeyse her zaman bağlantı direncidir, kablo kesiti değil. Klemensi değiştir, iletken ucunu kararmış kısımdan kesip yeniden soy ve üreticinin torkuyla sık.',
          },
        },
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Kontrol', 'Çözüm'],
            rows: [
              ['Priz ya da fiş ısınıyor, plastik kararmış', 'Gevşek klemens, yorulmuş priz kontak yayı, yüksek güçlü cihaz', 'Termal kamera; yoksa dış kapağa elinin tersiyle dokun. Sonra enerjiyi kesip prizi sök, klemensi incele', 'Prizi değiştir; yüksek güçlü cihaza ayrı hat'],
              ['Panoda sigorta ya da bara ısınıyor', 'Yetersiz tork, kablo ucunda yüksük yok, çok telli kablo vidaya dağılmış', 'Yük altında termal ölçüm; enerji kesikken vidaları torkla kontrol', 'Yüksük kullan, torkla sık (bkz. **Dağıtım panosu**)'],
              ['Alüminyum kablo bağlantısında ısınma', 'Alüminyum soğuk akışı ve oksidi; bakır-alüminyum doğrudan temas (galvanik korozyon)', 'Bağlantıda beyaz oksit, kararma', 'Al/Cu uygun klemens ya da bimetal pabuç, kontak gresi, periyodik tork kontrolü'],
              ['Anahtar sıcak', 'Anahtarın akım değeri yük için küçük; gevşek klemens; dimmer kayıpları', 'Yük akımını pensle ölç; anahtar etiketine bak', 'Uygun akımlı anahtar; yükü kontaktör/röle ile anahtarla'],
              ['Vızıltı, uğultu sesi', 'Gevşek bağlantıda ark (cızırtı), kontaktör bobini (uğultu), dimmer, LED sürücü', 'Sesin yerini bul; cızırtıda hemen enerjiyi kes', 'Bağlantıyı onar; kontaktör yüzeyini temizle/değiştir'],
            ],
          },
        },
        { box: 'warn', title: 'Cızırtı ve yanık kokusu', text: 'Panodan ya da bir prizden gelen cızırtı sesi ve yanık plastik kokusu aktif bir arkı gösterir. Ana şalteri hemen kapat, sonra araştır. Ark birkaç dakika içinde yangına dönüşebilir.' },
        { h: 'Elektrik çarpıyor hissi' },
        { p: 'Kullanıcı "çamaşır makinesine dokununca karıncalanıyor" ya da "musluk çarpıyor" diyorsa bu, metal bir gövdede gerilim olduğunu gösterir. Ciddiye al: bugün karıncalanma olan şey, ıslak elle ya da çıplak ayakla ölümcül olabilir.' },
        { steps: [
          'Önce kullanıcıyı uzaklaştır, ilgili cihazı fişten çek ya da devresini kapat.',
          'Gövde ile güvenilir bir toprak noktası (ana topraklama barası, sağlam bir prizin PE ucu) arasında voltmetreyle gerilim ölç. Birkaç volttan fazla gerilim anormaldir.',
          'Gerilim varsa çoğunlukla iki şey birden olmuştur: gövdeye bir kaçak var **ve** koruma iletkeni kopuk (yoksa sigorta ya da RCD açardı). PE sürekliliğini prizden panoya kadar ölç. Birden çok cihaz aynı anda çarpıyorsa cihazdan önce PE\'nin kendisinden, yani kopuk PEN\'den ya da başka bir cihazın PE\'ye taşıdığı fazdan şüphelen.',
          'Prizin toprak klemensi boş mu, priz topraksız mı, uzatma kablosu topraksız mı? Eski binalarda "topraklı priz takılmış ama toprak bağlanmamış" çok sık görülür.',
          'Cihazın kendisini ayrıca test et (L+N – gövde yalıtım ölçümü).',
          'RCD var mı? Yoksa kullanıcıya RCD eklenmesini öner; varsa neden açmadığını test et.',
        ] },
        { box: 'note', title: 'Hafif karıncalanma ve eşpotansiyel', text: 'Bazen ölçülen gerilim küçüktür (birkaç volt) ve kaynağı arıza değil, farklı potansiyeldeki iki metal arasındaki farktır (ör. kalorifer borusu ile topraklı bir cihaz). Bu durum eşpotansiyel bağlantı eksikliğine işaret eder; bkz. **Topraklama ve eşpotansiyel**. Bir başka sık görülen durum: topraksız prize takılı bilgisayar ya da televizyonun gövdesinde 100 V civarı okunur. Cihaz sağlamdır; şebeke filtresinin küçük kondansatörleri gövdeyi iki iletkenin ortasına çeker. Akım çok küçüktür, karıncalandırır. Çözüm yine aynı: prize gerçek PE getirmek.' },
        { box: 'mistake', title: 'Toprağı nötre köprülemek', text: 'Topraksız prizlerde toprak ucunu prizin içinde nötre bağlamak ("sıfırlama") yaygın ama çok tehlikeli bir kestirmedir: nötr koparsa ya da priz ters bağlanırsa cihaz gövdesine doğrudan faz gelir. **Yapma.** Koruma iletkeni çek ya da en azından devreyi 30 mA RCD ile koru.' },
      ],
    },
    // ============================================================ 7
    {
      id: 'motor-kontaktor',
      title: 'Motor ve kumanda arızaları',
      blocks: [
        { p: 'Motor ve kumanda devresi arızaları, güç devresi (sigorta, kontaktör ana kontakları, termik, motor) ve kumanda devresi (stop-start butonları, bobin, mühürleme kontağı, termik kontağı) olarak iki parçada aranır. Önce hangisinde olduğunu ayır: kontaktör çekiyor mu? Çekiyorsa sorun büyük olasılıkla güç tarafında; çekmiyorsa kumandada. Bağlantılar için bkz. **Üç faz, motorlar ve kumanda**.' },
        {
          table: {
            head: ['Belirti', 'Olası neden', 'Ölçüm', 'Çözüm'],
            rows: [
              ['Motor hiç çalışmıyor, kontaktör çekmiyor', 'Kumanda sigortası atık, stop butonu ya da termik NC kontağı açık, bobin kopuk', 'Kumanda geriliminde adım adım gerilim ölç; bobin direnci', 'Açık elemanı bul; termiği resetle ve nedenini araştır'],
              ['Kontaktör çekiyor, motor uğulduyor ama dönmüyor', 'Faz kaybı (bir sigorta atık, bir kontak yanık), mekanik sıkışma', 'Kontaktör çıkışında üç faz arası gerilim; motor uçlarında akım', 'Eksik fazı bul; motoru hemen kapat'],
              ['Motor çalışıyor, bir süre sonra termik atıyor', 'Aşırı yük, faz dengesizliği, termik yanlış ayarlı, havalandırma tıkalı', 'Üç fazda akımı pensle ölç; etiket akımıyla karşılaştır', 'Yükü, rulmanı, fanı kontrol et; termiği etiket akımına ayarla'],
              ['Kontaktör çekip bırakıyor (start\'a basınca çalışıyor, bırakınca duruyor)', 'Mühürleme (kendini tutma) kontağı bağlı değil ya da arızalı', 'Mühürleme kontağının uçlarında süreklilik', 'Mühürleme bağlantısını düzelt'],
              ['Kontaktör titriyor, vınlıyor', 'Bobin gerilimi düşük ya da yanlış (230 V bobine 24 V), nüve yüzeyi kirli, kısa devre halkası kırık', 'Bobin uçlarında çekme anında gerilim', 'Doğru bobin gerilimi; kontaktörü temizle ya da değiştir'],
              ['Motor ters dönüyor', 'Faz sırası ters', 'Faz sırası göstergesi', 'İki fazın yerini değiştir'],
            ],
          },
        },
        { h: 'Faz kaybı: neden tehlikeli?' },
        { p: 'Üç fazlı motor çalışırken bir faz kaybolursa motor dönmeye devam edebilir, ama kalan iki faz üzerinden çok daha yüksek akım çeker ve sargılar dakikalar içinde ısınır. Duran bir motora iki faz gelirse motor hiç kalkamaz, uğuldar ve kalkış akımı çekmeye devam eder. Termik röle faz kaybı korumalı değilse ya da yanlış ayarlıysa motor yanar. Uğuldayan bir motoru hemen kapat; tekrar tekrar start\'a basma.' },
        { steps: [
          'Önce sorunun kumandada mı güçte mi olduğunu ayır: start\'a basınca kontaktör çekiyor mu? Kontaktörü tornavidayla bastırarak deneme, yalnız kumandasıyla çektir. Aşağıdaki gerilim ölçümleri canlıdır; yetkili kişi, uygun aletle ve kısa sürede yapar. Uğuldayan motoru ölçüm boyunca çalışır bırakma.',
          'Kontaktör girişinde L1–L2, L2–L3, L3–L1 gerilimlerini ölç: üçü de ~400 V olmalı. Biri düşükse sorun girişte (sigorta, pako şalter, besleme).',
          'Kontaktör çekiliyken çıkışta aynı ölçümü yap. Giriş tamam, çıkış eksikse kontaktör ana kontağı yanmış.',
          'Termik çıkışında ve motor klemensinde aynı ölçüm. Motor klemensinde üç faz varsa ama motor uğulduyorsa sargı ya da mekanik arıza: motoru ayırıp sargı dirençlerini (üçü eşit olmalı) ve yalıtımı ölç.',
        ] },
        { box: 'tip', title: 'Kumandada gerilimi adım adım izle', text: 'Kumanda devresi seri bir zincirdir: sigorta → stop (NC) → termik NC → start (NO) / mühürleme → bobin → nötr. Voltmetrenin bir ucunu kumanda nötrüne sabitle, diğer ucuyla zincir boyunca ilerle. Gerilimin kaybolduğu ilk nokta, açık olan elemandır.' },
        { box: 'mistake', title: 'Termiği köprülemek ya da en üste ayarlamak', text: 'Sık atan bir termiği köprülemek ya da ayarını etiket akımının çok üstüne çekmek motoru yakmanın en hızlı yoludur. Termik atıyorsa motor gerçekten fazla akım çekiyordur; nedeni (yük, rulman, faz dengesizliği, düşük gerilim) bul.' },
      ],
    },
    // ============================================================ 8
    {
      id: 'gizli-ariza',
      title: 'Duvardaki arıza: yerini bulmak ve düzgün onarmak',
      blocks: [
        { p: 'Kablonun kopuğu ya da delinmiş yeri duvarın içindeyse "kıralım bakalım" en pahalı yöntemdir. Önce hangi iki nokta arasında olduğunu ölçerek bul, sonra o iki noktanın arasında tek bir yeri aç.' },
        { h: 'Yerini daraltmak' },
        { steps: [
          'Enerjiyi kes, kilitle, gerilim yokluğunu doğrula. Arızalı aralığın iki ucundaki buat ya da prizi aç, iletkenleri iki uçta da serbest bırak.',
          'Yalıtım ölçerle hangi damarların birbirine değdiğini bul (L–N, L–PE, N–PE). Kopukluk arıyorsan bir uçta iki damarı birleştir, öteki uçtan süreklilik ölç.',
          'Kısa devrede iki uçtan direnç ölç: arıza A ucundan 0,06 Ω, B ucundan 0,18 Ω okunuyorsa kopma noktası A\'ya üç kat yakındır. Bu, temasın kendi direnci küçükse işe yarar; aleti mutlaka sıfırla.',
          'Ton üreteci ve sezici prob (kablo izleyici) kullan: üreteci serbest damara bağla, probla duvarda sesi izle. Ses kopuk noktada kesilir. Bu alet yalnız **enerjisiz** hatta bağlanır.',
          'Duvara bak: buattan prize dik, buatlar arası tavana paralel hattın üstünde yeni bir çivi, dübel ya da raf var mı?',
          'Bulduğun noktayı küçük aç. Boruyu sağlamsa koru: kablo borudan çekilip yenilenebiliyorsa ek yapmaktan her zaman iyidir.',
        ] },
        { h: 'Delinen kabloyu onarmak' },
        { fig: figRepair(), caption: 'Duvar içinde ek ancak kapağı görünen bir buatta yapılır. Bantlanıp sıvanan ek, birkaç yıl sonra aynı duvarda yangın izi olarak geri gelir.' },
        {
          table: {
            head: ['Durum', 'Yapılacak', 'Yapma'],
            rows: [
              ['Boru sağlam, kablo çekiliyor', 'İki buat arasındaki kabloyu komple yenile', 'Eski kabloyu zorla çekip ötekilerin yalıtımını sıyırma'],
              ['Boru ezik ya da kablo sıvaya gömülü', 'Deliğin yerine buat koy, klemensle ek yap, kapağı görünür bırak', 'Bantlayıp sıvama'],
              ['Yalnız bir damar yaralı', 'O noktada bütün damarları kontrol et; çivi çoğu zaman yan damarı da çizmiştir', 'Yalnız görünen damarı bantlama'],
              ['PE damarı kopuk, öteki ikisi sağlam', 'Aralığı yenile ya da buat aç; enerji vermeden R1+R2 ölç', '"Çalışıyor zaten" deyip PE\'siz bırakma'],
              ['Islanmış ek', 'Buatı kurut, klemensi yenile, suyun geldiği yeri bul', 'Yalnız kurutup kapatma'],
              ['Alçıpan arkasında hasar', 'Kontrol kapağı ya da alçıpan buatı ile ulaş', 'Boşlukta sallanan klemens bırakma'],
            ],
          },
        },
        { box: 'tip', title: 'Onarımdan sonra üç sayı', text: 'Duvarı kapatmadan önce üç ölçüm yaz: süreklilik (R1+R2), yalıtım (500 V DC) ve enerji verdikten sonra o hattın sonundaki Zs. Üçü de tutuyorsa sıvacıyı çağır.' },
        { box: 'warn', title: 'Delmeden önce', text: 'Kendi açtığın delikle ikinci bir arıza üretme. Duvar dedektörüyle tara, hattı kes, matkabı şüpheli çizgilerin (anahtardan yukarı, prizden buata) üstüne koyma. Dedektör boru içindeki enerjisiz kabloyu göremeyebilir.' },
      ],
    },
    // ============================================================ 9
    {
      id: 'telefonda',
      title: 'Telefonda ön teşhis ve müşteriyle konuşma',
      blocks: [
        { p: 'Arızanın yarısı telefonda daralır. İyi soru sorarsan doğru parçayla gidersin; daha önemlisi, tehlikeli bir durumu yola çıkmadan durdurabilirsin.' },
        {
          table: {
            head: ['Müşteri derse', 'Aklına gelsin', 'Telefonda söyle'],
            rows: [
              ['"Sigortadan cızırtı geliyor, koku var"', 'Gevşek bağlantıda ark', 'Ana şalteri kapatın, panoya dokunmayın, duman varsa çıkıp 112\'yi arayın'],
              ['"Bazı lambalar çok parladı, televizyon yandı"', 'Ana nötr kopuk', 'Ana şalteri kapatın, fişleri çekin; komşuda da varsa dağıtım şirketini arayın (186)'],
              ['"Çamaşır makinesi çarpıyor"', 'Kaçak + kopuk PE', 'Dokunmayın; sigortasını indirin, sonra fişini çekin. Kimse banyoya girmesin'],
              ['"Kaçak akım kalkmıyor"', 'Cihaz ya da nem', 'Bütün fişleri çekip bir kez deneyin; yine atıyorsa zorlamayın, beni bekleyin'],
              ['"Bütün ev gitti, komşuda var"', 'Ana sigorta, sayaç, ana RCD', 'Panodaki hangi kol aşağıda, fotoğrafını gönderin'],
              ['"Bütün sokak karanlık"', 'Şebeke', 'Dağıtım şirketi arıza hattı; hassas cihazların fişini çekin'],
              ['"Prizden kıvılcım çıktı, şimdi çalışıyor"', 'Yanmış klemens', 'O prizi ve sigortasını kullanmayın; "çalışıyor" düzeldi demek değil'],
            ],
          },
        },
        { box: 'note', title: 'Telefonda söylemeyeceklerin', text: 'Müşteriye pano kapağı söktürme, sigorta değiştirtme, tel sardırma, "RCD\'yi atla bir süre" deme. Telefonda verilecek tek iş üç şeydir: şalteri kapat, fişi çek, uzak dur.' },
        { h: 'Sorulacak beş soru' },
        { list: [
          '**Ne zaman başladı, o gün ne değişti?** (tadilat, yeni cihaz, delik, su kaçağı)',
          '**Sürekli mi, arada bir mi?** Arada bir ise hangi saatte, hangi havada?',
          '**Evin tamamı mı, bir bölümü mü?** Komşuda var mı?',
          '**Koku, ses, ısınma, çarpma var mı?** Varsa önce güvenlik, sonra randevu.',
          '**Daha önce kim baktı, ne değiştirdi?** Önceki "tamir" çoğu zaman arızanın parçasıdır.',
        ] },
        { checklist: { id: 'ariza-canta', title: 'Arızaya çıkmadan çantada olsun', items: [
          'İki kutuplu gerilim dedektörü (çalıştığı bilinen kaynakta denenmiş).',
          'Multimetre ve pens ampermetre; varsa mA hassas kaçak akım pensi.',
          'Yalıtım ölçer, düşük direnç ohmmetresi ya da tesisat test cihazı.',
          'Kilit, etiket, uyarı levhası.',
          'Yalıtkan eldiven, gözlük, kafa lambası.',
          'Klemens, yüksük, 1,5 ve 2,5 mm² iletken, boş kör kapak.',
          'B10/B16 otomatik sigorta ve bir adet 30 mA RCD (A tipi).',
          'Uzun süreklilik kablosu (30–50 m) ve arıza kayıt formu.',
        ] } },
        { h: 'Sonucu anlatmak' },
        { p: 'Müşteri "mΩ" duymak istemez; neyin bozuk olduğunu, tehlikesini ve seçeneklerini duymak ister. Kalıp: **ne buldum → bırakırsan ne olur → iki seçenek → benim önerim.** Örnek: "Banyo hattının eki su almış, röle bu yüzden atıyor. Röle atmasa duvar çarpardı. Eki bugün yenileyebilirim; ama aynı buattan üç ek daha geçiyor, onların da yenilenmesini öneririm."' },
        { box: 'tip', title: 'Söktüğün parçayı göster', text: 'Kararmış klemensi, erimiş prizi çöpe atma; müşteriye göster ve fotoğrafını kayda ekle. Bu, hem güven verir hem de "neden bu kadar sürdü?" sorusunun cevabıdır.' },
      ],
    },
    // ============================================================ 10
    {
      id: 'vakalar',
      title: 'Vaka hikâyeleri, yanlış onarımlar ve kayıt',
      blocks: [
        { p: 'Aşağıdaki vakalar sahada sık karşılaşılan durumlardan derlenmiştir. Her birinde belirti, yapılan ölçümler ve sonuç var. Okurken kendine sor: "Ben hangi sırayla ölçerdim?"' },
        {
          example: {
            title: 'Vaka 1: Çamaşır makinesi çalışınca atan RCD',
            q: 'Kullanıcı, çamaşır makinesi yıkamanın ortasında ısıtmaya başladığında tüm evin RCD\'sinin attığını söylüyor. Makine yeni değil; sorun bir haftadır var.',
            given: ['Atma, ısıtma aşamasında oluyor', 'Tek RCD 30 mA tüm evi koruyor'],
            steps: [
              'Belirti belli bir cihaza ve onun belli bir aşamasına bağlı: ısıtıcı rezistanstan şüphelen.',
              'Makineyi fişten çek, rezistans uçlarını ayır. Rezistans uçları (birlikte) ile rezistans gövdesi arasında 500 V yalıtım ölçümü: 0,08 MΩ.',
              'Sağlam bir rezistansta yüzlerce MΩ beklenir; rezistansın kılıfı çatlamış ve içine su girmiş.',
              'Rezistans değiştirildi; yeni rezistansla ölçüm > 200 MΩ. Makine tam programda çalıştırıldı, RCD atmadı.',
            ],
            result: 'Arıza cihazdaydı, tesisatta değil. Ayrıca öneri: tüm evi tek RCD\'ye bağlamak yerine en az iki RCD\'ye bölmek, bir cihaz arızasında tüm evin karanlıkta kalmasını önler.',
          },
        },
        {
          example: {
            title: 'Vaka 2: Yağmurlu günlerde atan RCD',
            q: 'Müstakil bir evde RCD yalnız yağmurlu günlerde, özellikle gece atıyor. Kuru havada hiç sorun yok.',
            given: ['Bahçe aydınlatması ve balkon prizi aynı RCD\'de', 'Kablolar toprak altından geçiyor'],
            steps: [
              'Belirti nemle ilişkili: dış mekân devrelerinden şüphelen.',
              'Kuru havada bahçe devresinde N–PE: 150 MΩ, L–PE: 200 MΩ.',
              'Yağmurdan sonra aynı ölçüm: N–PE 0,04 MΩ, L–PE 0,6 MΩ.',
              'Yarılama: bahçenin ortasındaki armatür direğinin dibindeki buat açıldığında içi su dolu çıktı; kablo girişi üstten yapılmış, conta yok.',
              'Buat yenilendi (uygun IP sınıfı, kablo girişi alttan, damla döngüsü), ekler yeniden yapıldı. Yağmurdan sonra ölçüm > 100 MΩ.',
            ],
            result: 'Nem kaynaklı kaçak. Yalnız kuru havada ölçüm yapmak arızayı gizler; ölçümü arıza koşulunda tekrarla.',
          },
        },
        {
          example: {
            title: 'Vaka 3: Aynı gün yanan televizyon ve modem',
            q: 'Üç fazlı beslenen dört katlı bir apartmanda iki dairede aynı akşam televizyon, modem ve bir buzdolabının kartı yanıyor. Diğer dairelerde lambalar çok kısık yanmış.',
            given: ['Bina girişi üç faz + nötr', 'Daireler fazlara dağıtılmış'],
            steps: [
              'Birden çok dairede aynı anda ve hem aşırı gerilim hem düşük gerilim belirtisi: ana nötr kopması.',
              `Bina ana panosunda faz–nötr gerilimleri ölçüldü: L1–N ${fmt(caseU[0], 0)} V, L2–N ${fmt(caseU[1], 0)} V, L3–N ${fmt(caseU[2], 0)} V. Faz arası gerilimler normal (≈400 V). (Bu sayılar o an fazlarda yaklaşık ${caseP.join(' / ')} W yük varken çıkar; yük değiştikçe hepsi oynar.)`,
              'Ana nötr pabucu incelendiğinde vidanın gevşemiş, pabucun kararıp kısmen erimiş olduğu görüldü. Sayaç öncesi bağlantı da kontrol için dağıtım şirketine bildirildi.',
              'Ana şalter kapatıldı, nötr pabucu ve klemens yenilendi, torkla sıkıldı. Enerji verilince tüm fazlarda L–N ≈ 228–231 V.',
            ],
            result: 'Gevşek ana nötr bağlantısı. Kullanıcılara hasarlı cihazların listesi çıkarıldı; bina panosuna faz-nötr gerilim izleme rölesi önerildi.',
          },
        },
        {
          example: {
            title: 'Vaka 4: Yalnız salonun ışığı yanınca atan banyo RCD\'si',
            q: 'Yeni tadilat görmüş bir dairede banyo RCD\'si (RCD2) salon lambası açılınca atıyor. Salon lambası RCD1\'in altında.',
            given: ['İki RCD var', 'Tadilatta salon tavanına yeni armatür ve buat eklendi'],
            steps: [
              'Bir devrenin çalışması başka bir RCD\'yi attırıyor: nötrler karışmış olabilir.',
              'RCD lamba yanar yanmaz attığı için canlı ölçüme vakit yok. Ana şalter kapatıldı; salon aydınlatmasının nötrü RCD1\'in, banyo linyesinin nötrü RCD2\'nin barasından söküldü. İki nötr ucu arasında 0,6 Ω ölçüldü; oysa ayrı linyelerin nötrleri arasında süreklilik olmamalıydı.',
              'Tavan buatında salon lambasının nötrü, oradan geçen banyo hattının nötrüne eklenmiş; lamba akımı RCD2\'nin nötründen dönüyor.',
              'Salon lambasının nötrü kendi devresinin nötrüne bağlandı; iki RCD de sorunsuz.',
            ],
            result: 'Buatta "en yakın mavi kabloya" bağlanan nötr. Her devrenin nötrü kendi fazıyla birlikte, kendi RCD\'sine dönmeli.',
          },
        },
        {
          example: {
            title: 'Vaka 5: Sabah çalışmayan hidrofor',
            q: 'Bir apartman hidroforunun motoru sabahları zaman zaman çalışmıyor; elektrikçi gelince çalışıyor. Termik atmamış.',
            given: ['Üç fazlı motor, kontaktör-termik ile', 'Kumanda basınç şalteriyle'],
            steps: [
              'Arıza ara sıra; elektrikçinin gelmesiyle "geçen" arıza çoğunlukla gevşek bir temas ya da sıcaklıkla değişen bir şeydir.',
              'Motor çalışırken üç fazda akım: 6,1 / 6,0 / 6,2 A (dengeli). Kontaktör girişinde üç faz ~400 V.',
              'Kumanda zincirinde gerilim izlendi: basınç şalterinin çıkışında gerilim, şalterin kapağına dokunulunca gelip gidiyor. Kontak yüzeyleri oksitli ve aşınmış.',
              'Basınç şalteri değiştirildi; kumanda klemensleri sıkıldı. Bir hafta izlendi, arıza tekrarlamadı.',
            ],
            result: 'Kumanda devresinde aşınmış kontak. Ara sıra olan arızada arızayı "yakalamak" için ölçüm noktalarını önceden belirle ve gerekirse kayıtlı ölçüm (veri kaydedici) kullan.',
          },
        },
        { h: 'Onarımda ve geçici çözümlerde yapılan yanlışlar' },
        { list: [
          '**Sigortayı büyütmek:** kabloyu korumasız bırakır; yangın riski. Doğrusu yükü dağıtmak ya da kesiti büyütmek.',
          '**RCD\'yi iptal etmek ya da köprülemek:** insanı korumayı kaldırır. Doğrusu arızalı devreyi bulup ayırmak.',
          '**Toprağı nötre köprülemek:** nötr kopunca gövdeye faz gelir. Doğrusu PE çekmek.',
          '**Bantla ek yapıp sıvaya gömmek:** erişilemeyen ek ısınır, nem çeker. Doğrusu buat içinde klemensle ek.',
          '**Termiği köprülemek:** motoru yakar. Doğrusu aşırı akımın nedenini bulmak.',
          '**Yanmış klemensi yalnız sıkmak:** kararmış iletken ve klemens yüksek dirençli kalır. Doğrusu iletkeni kesip yeniden soymak, klemensi değiştirmek.',
          '**"Geçici" uzatma kablosuyla besleme:** geçici çözümler kalıcı olur. Geçici çözüm gerekiyorsa uygun kesitli, topraklı, RCD\'li ve kullanıcıya yazılı olarak bildirilmiş olsun.',
        ] },
        { checklist: { id: 'ariza-is-bitti', title: 'Arıza giderildi: gitmeden önce', items: [
          'Kök neden bulundu ve adı konuldu; yalnız belirti giderilmedi.',
          'Kararmış uçlar kesildi, klemens ya da priz yenilendi, vidalar torkla sıkıldı.',
          'Onarılan hatta süreklilik ve yalıtım ölçüldü, sayılar yazıldı.',
          'RCD test edildi; atan koşul yeniden oluşturulup atmadığı görüldü.',
          'Geçici köprü, test ucu, sökülmüş kapak kalmadı.',
          'Bütün buat ve pano kapakları takıldı, etiketler düzeltildi.',
          'Kullanıcıya ne bulunduğu ve neyin hâlâ riskli olduğu yazılı verildi.',
        ] } },
        { h: 'Arıza kayıt formu' },
        {
          table: {
            head: ['Alan', 'Ne yazılır', 'Örnek'],
            rows: [
              ['Tarih, adres, kullanıcı', 'Ziyaret bilgisi', '12.03 — Daire 4'],
              ['Belirti', 'Kullanıcının anlattığı ve senin gözlediğin', 'Yağmurda RCD2 atıyor'],
              ['Koşullar', 'Ne zaman, hangi cihazla, hava', 'Gece, yağmurlu; kuru havada yok'],
              ['Ölçümler', 'Değer, nokta, alet', 'Bahçe N–PE 0,04 MΩ (500 V)'],
              ['Bulunan neden', 'Kök neden', 'Armatür dibindeki buata su girmiş'],
              ['Yapılan iş', 'Değişen parça, yapılan bağlantı', 'IP uygun buat, alttan giriş, yeni ek'],
              ['Doğrulama', 'Onarım sonrası test', 'N–PE > 100 MΩ, RCD 1× 24 ms'],
              ['Öneri', 'Kullanıcıya bildirilen ek iş', 'Bahçe devresi için ayrı RCD'],
            ],
          },
        },
        { box: 'tip', title: 'Kayıt seni korur', text: 'Arıza kaydı yalnız sonraki arızada işine yaramaz; bir anlaşmazlıkta ne bulduğunu, ne yaptığını ve kullanıcıya neyi önerdiğini gösterir. Önerdiğin ama kullanıcının yaptırmadığı işleri de yaz ve imzalat.' },
      ],
    },
    // ============================================================ 11
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Yöntem: belirtiyi tanımla → bilgi topla → yarıla → ölç → düzelt → doğrula → kaydet. Her adımda önce güvenlik.',
          'Hemen atan sigorta kısa devre, bir süre sonra atan sigorta aşırı yük işaretidir; kısa devre yükler ayrılıp yalıtım ölçülerek, aşırı yük pensle akım ölçülerek bulunur.',
          'RCD atıyorsa akım PE\'ye ya da başka bir RCD\'nin nötrüne kaçıyordur; devreleri tek tek ayır, N–PE yalıtım ölçümünü atlama.',
          'Tek fazlı nötr kopmasında prizler çalışmaz ve faz kalemi iki delikte de yanar; kopuk nötr faz gerilimindedir.',
          `Üç fazlı binada ana nötr kopması az yüklü fazda aşırı gerilime yol açar (örnekte ≈ ${fmt(twoU[1], 0)} V) ve cihazları yakar.`,
          `Isınan bağlantı I²R ile ısınır: ${ic} A\'de ${fmt(rc * 1000, 0)} mΩ temas direnci ≈ ${fmt(pc, 1)} W demektir.`,
          'Gövdede gerilim varsa çoğunlukla hem kaçak hem kopuk PE vardır; ikisini de bul. Bütün gövdeler birden çarpıyorsa kopuk PEN\'den şüphelen.',
          'Prizde üç ölçüm al: L–N, L–PE, N–PE. Yalnız L–N ölçmek kopuk PE\'yi göstermez.',
          'Uğuldayan üç fazlı motor çoğunlukla faz kaybıdır; hemen kapat.',
          'Sigortayı büyütmek, RCD\'yi iptal etmek, toprağı nötre köprülemek, termiği köprülemek: hiçbiri çözüm değildir.',
        ] },
        { check: [
          { q: 'Bir linyenin sigortası kaldırır kaldırmaz atıyor. Fişler çekilince de atıyor. Sonraki adımın ne?', a: 'Arıza kablo ya da buatta: faz iletkenini sigortadan söküp yalıtım ölçerle L–N ve L–PE ölç, sonra yarılama yöntemiyle buatları açıp ekleri ayırarak arızalı parçayı bul.' },
          { q: 'Sigortaların hepsi inikken (OFF) bile RCD atıyorsa neden?', a: 'Tek kutuplu sigortalar yalnız fazı keser; devrelerin nötrleri hâlâ RCD\'ye bağlıdır. Bir devrede N–PE arızası varsa RCD yine atar. Nötrleri tek tek ayırıp N–PE yalıtım ölç.' },
          { q: 'Prizde L–N 0 V, L–PE 230 V, N–PE 230 V (yük takılı) okuyorsun. Arıza ne?', a: 'Nötr kopuk. Nötr ucu yük üzerinden faza bağlı olduğundan faz potansiyelinde. Önceki prizden geriye doğru nötr bağlantısını ara.' },
          { q: 'Üç fazlı binada nötr koptuğunda neden az yüklü faz yüksek gerilim görür?', a: 'Yüklerin ortak noktası yüzer kalır ve yükler faz arası gerilime seri bağlı hâle gelir; gerilim dirençlere göre paylaşılır. Az yüklü fazın direnci büyük olduğundan gerilimin büyük kısmı onun üzerine düşer.' },
          { q: 'LED lamba anahtar kapalıyken sönük yanıyor. Hangi üç nedeni kontrol edersin?', a: 'Işıklı anahtar akımı, anahtarın nötrü kesmesi (polarite hatası) ve uzun kablolardaki kapasitif kuplaj.' },
          { q: 'Isınan bir priz klemensinde neden yalnız vidayı sıkmak yetmez?', a: 'Isınma iletken ucunu ve klemensi oksitler, temas direnci yüksek kalır. Kararmış iletken kesilip yeniden soyulmalı, klemens/priz değiştirilmeli, sonra torkla sıkılmalı.' },
          { q: 'Kontaktör start\'a basınca çekiyor, butonu bırakınca bırakıyor. Neye bakarsın?', a: 'Mühürleme (kendini tutma) kontağına: kontaktörün yardımcı NO kontağı start butonuna paralel bağlı değil ya da kontak arızalı.' },
          { q: 'Çamaşır makinesi gövdesinde karıncalanma hissi var. Bu ne anlatır?', a: 'Gövdeye kaçak var ve koruma iletkeni kopuk ya da yok (yoksa sigorta veya RCD açardı). Cihazı ayır, PE sürekliliğini prizden panoya ölç, cihazın yalıtımını test et.' },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'Bir linyenin sigortası, fişlerin hepsi çekiliyken bile kaldırır kaldırmaz atıyor. İlk ölçümün ne olur?', o: ['Pensle linye akımı, yük takılıyken', 'Yalıtım ölçerle L–N ve L–PE', 'RCD açma süresi', 'Prizde çevrim empedansı'], a: 1, why: 'Yük yokken anında atma, kabloda ya da buatta kısa devre demektir. Enerji kesikken yalıtım ölçülür; öteki üç ölçüm enerjili devre ister, bu hat ise enerjiyi tutmuyor.' },
    { q: `Bir B16 hattında pensle ${fmt(1.3 * 16, 1)} A okuyorsun ve sigorta 40 dakika sonra atıyor. Yorumun?`, o: ['Sigorta bozuk, hemen atmalıydı', 'Kısa devre var, kabloyu yenilemek gerekir', 'Kaçak akım var, RCD ekle', 'Aşırı yük; sigorta doğru çalışıyor'], a: 3, why: `${fmt(1.3 * 16, 1)} A, 1,3·In'dir. 1,13 ile 1,45·In arasında sigortanın dakikalarca, hatta bir saat dayanması normaldir. Çözüm yükü dağıtmaktır.` },
    { q: 'Altındaki bütün sigortalar inikken RCD yine atıyor. En olası neden?', o: ['Bir linyede nötr ile PE birbirine değiyor', 'Bir linyede faz ile nötr kısa devre yapmış', 'Ana sigortanın akımı küçük seçilmiş', 'Prizlerden birinde aşırı yük var'], a: 0, why: 'Tek kutuplu sigorta yalnız fazı ayırır, nötr RCD\'ye bağlı kalır. N–PE teması bu hâlde de fark akımı doğurur. L–N kısa devresi sigortayı attırır, RCD\'yi değil.' },
    { q: 'Prizde L–N 0 V, L–PE 230 V, N–PE 230 V okuyorsun; hatta takılı bir lamba var. Arıza nedir?', o: ['Faz kopuk', 'PE kopuk', 'Nötr kopuk', 'Faz ile nötr yer değiştirmiş'], a: 2, why: 'Nötr ucu lambanın içinden faza bağlı kaldığı için 230 V\'tadır. Faz kopuk olsa L–PE de 0 olurdu; kutuplar ters olsa L–N yine 230 V okunurdu.' },
    { q: 'Üç fazlı binada ana nötr koptu. L1\'de 3000 W, L2\'de 300 W yük var, L3 boş. Hangi dairenin cihazları yanar?', o: ['L1: yük büyük, gerilim yükselir', 'L2: yük az, gerilim yükselir', 'İkisi de eşit gerilim görür', 'L3: boş faz 400 V\'a çıkar ve sigortası atar'], a: 1, why: 'İki yük faz arası 400 V\'a seri bağlanır; az yükün direnci büyüktür, gerilimin çoğu onun üstüne düşer. L1 kısık çalışır, L3\'te takılı cihaz olmadığından zarar da yoktur.' },
    { q: 'Nötrü PE\'ye bağlamak "çalışmayan" prizi çalıştırır. Neden yapılmaz?', o: ['Sigortanın akım değeri yetmez', 'Lambalar daha parlak yanar, ömürleri kısalır', 'Sayaç iki kat yazar', 'Yük akımı PE\'den akar, gövdeler gerilim alabilir'], a: 3, why: 'PE yalnız arıza akımı içindir. Nötr akımını taşırsa bağlantı gevşediğinde bütün metal gövdeler faza çıkar, RCD de sürekli atar ya da işe yaramaz hâle gelir.' },
    { q: 'LED lamba, ışıklı anahtar kapalıyken sönük yanıyor. İlk kontrolün?', o: ['Anahtarın fazı kesip kesmediği', 'Linye sigortasının eğrisi ve akım değeri', 'Topraklama direncinin değeri', 'Trafonun kademesi'], a: 0, why: 'Önce polarite: anahtar nötrü kesiyorsa bu hem hayalet ışığın hem de tehlikenin nedenidir. Polarite doğruysa anahtarın kendi ışığına ve kapasitif kuplaja bakılır.' },
    { q: `Gevşek bir klemensin direnci 0,08 Ω, içinden 12 A geçiyor. Klemenste ne kadar ısı çıkar?`, o: [`${fmt(12 * 0.08, 2)} W`, `${fmt(144 * 0.08, 1)} W`, `${fmt(12 / 0.08, 0)} W`, `${fmt(230 * 12 * 0.08, 0)} W`], a: 1, why: `P = I²·R = 12² · 0,08 = ${fmt(144 * 0.08, 1)} W. ${fmt(12 * 0.08, 2)} sayısı watt değil, klemensteki gerilim düşümüdür (V). Küçük bir plastik kutuda 11 W, eritmeye yeter.` },
    { q: 'Kullanıcı arıyor: "Çamaşır makinesine dokununca karıncalanıyorum." Telefonda ne dersin?', o: ['Terlikle dokunun, sorun olmaz', 'Pano kapağını açıp toprak vidasını sıkın', 'Sigortasını indirin, sonra fişini çekin', 'Fişi ters çevirip deneyin'], a: 2, why: 'Önce enerji panodan kesilir, sonra fiş çekilir. Fişi ters çevirmek karıncalanmayı azaltabilir ama tehlikeyi gizler. Müşteriye pano kapağı açtırılmaz.' },
    { q: 'Banyo RCD\'si, salonun lambası yakılınca atıyor. Ne olmuştur?', o: ['Salon lambası çok güçlü', 'Banyo RCD\'si yorulmuş', 'Salon sigortası büyük seçilmiş', 'Lambanın nötrü banyo grubunun nötrüne bağlanmış'], a: 3, why: 'Lamba akımı salonun RCD\'sinden gidip banyo RCD\'sinin nötründen döner; röle bunu kaçak görür. Yorgun röle belirli bir lambaya bağlı atmaz.' },
    { q: 'Kontaktör start\'a basılıyken çekiyor, buton bırakılınca düşüyor. Nereye bakarsın?', o: ['Start butonuna paralel mühürleme kontağı', 'Termik rölenin akım ayarı', 'Motorun yıldız-üçgen köprülerinin yeri', 'Güç devresinin faz sırası'], a: 0, why: 'Mühürleme kontağı bobini start bırakıldıktan sonra besler. Termik atmış olsaydı kontaktör hiç çekmezdi; faz sırası ve köprüler motoru etkiler, bobini değil.' },
    { q: 'Üç fazlı motor uğulduyor ama dönmüyor. İlk hareketin?', o: ['Start\'a birkaç kez üst üste basmak', 'Termiğin ayarını yükseltmek', 'Motoru hemen durdurmak', 'Mili elle çevirip kalkmasını sağlamak'], a: 2, why: 'Faz kaybında motor kalkış akımı çeker ve dakikalar içinde yanar; önce durdur, sonra üç fazı ölç. Mili elle çevirmek hem tehlikelidir hem de motoru iki fazla çalıştırır.' },
    { q: `40 m'lik 2,5 mm² hatta 10 A akıyor. Kablodan beklenen düşüm ≈ ${fmt((2 * 40 * 10 * 0.0225) / 2.5, 1)} V, sen 14 V ölçtün. Sonuç?`, o: ['Kablo normal, şebeke gerilimi düşük', 'Yolda ısınan, gevşek bir ek var', 'Nötr tamamen kopuk', 'Ölçü aleti yanlış kademede'], a: 1, why: `Fazla olan ${fmt(14 - (2 * 40 * 10 * 0.0225) / 2.5, 1)} V bir noktada toplanıyor ve orada yaklaşık ${fmt((14 - (2 * 40 * 10 * 0.0225) / 2.5) * 10, 0)} W ısı üretiyor. Nötr tamamen kopuk olsaydı 10 A hiç akmazdı.` },
    { q: 'Duvarda delinmiş kablonun borusu ezilmiş, yeni kablo çekilemiyor. Doğru onarım?', o: ['Damarları büküp bantlamak, sıvamak', 'Isıyla büzüşen makaronla kaplayıp sıvamak', 'Kabloyu lehimleyip alçıyla kapatmak', 'O noktaya buat koyup klemensle eklemek'], a: 3, why: 'Ek her zaman ulaşılabilir kalmalıdır. Bant, makaron ya da lehim eki yalıtır ama duvar içinde gevşeyen eki bir daha kimse bulup sıkamaz.' },
    { q: 'Yağmurda atan RCD\'yi kuru havada ölçtün: L–PE 180 MΩ, N–PE 160 MΩ. Ne yaparsın?', o: ['Dış mekân linyesini ıslakken yeniden ölçerim', 'Ölçümler iyi, RCD\'yi değiştiririm', 'RCD\'yi 300 mA olanla değiştiririm', 'Bahçe linyesini RCD\'nin önüne alırım'], a: 0, why: 'Arıza koşulu yoksa ölçüm temiz çıkar. Islakken ölç, sonra bahçe buatlarını yarıla. 300 mA\'e geçmek ya da RCD\'yi atlamak arızayı değil, insanı korumasız bırakır.' },
    { q: 'Sekiz buatlı bir hatta tek bir kopukluk var. Yarılama ile en çok kaç ölçümde arızalı aralığı bulursun?', o: ['8', '4', '3', '2'], a: 2, why: '8 → 4 → 2 → 1: üç ölçüm (2³ = 8). Baştan sırayla bakmak en kötü durumda sekiz buat açtırır.' },
  ],
};
