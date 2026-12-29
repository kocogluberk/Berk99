// Elektrikçinin El Kitabı — Konut iç tesisatı: projeden teslime
import { svg, wire, text, small, lamp, socket, box, arrow } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const up = (v, step = 1) => Math.ceil(v / step - 1e-9) * step;
// test sorusu: doğru şık istenen sıraya yerleştirilir
const soru = (a, q, dogru, yanlis, why) => ({ q, o: [...yanlis.slice(0, a), dogru, ...yanlis.slice(a)], a, why });

// ---------------------------------------------------------------- hesaplanan değerler
const U = 230;
const cosA = 0.9; // LED sürücüleri için kabaca
const sum = (a) => a.reduce((s, [, p]) => s + p, 0);

// Örnek 1: aydınlatma linyesi
const ayd = [
  ['Salon avize', 60],
  ['Salon spot grubu (6 × 7 W)', 42],
  ['Antre aplik 1', 12],
  ['Antre aplik 2', 12],
  ['Mutfak tavan', 36],
  ['Tezgâh altı LED şerit', 24],
  ['Vestiyer içi', 5],
  ['Kiler', 10],
];
const aydP = sum(ayd);
const aydI = aydP / (U * cosA);
const aydPct = (aydI / 10) * 100;

// Örnek 2: salon priz linyesi
const przN = 6;
const przProj = 300; // bir fazlı priz sortisi için en az hesap gücü (iç tesisler yönetmeliği)
const przProjP = przN * przProj;
const przProjI = przProjP / U;
const przReal = [
  ['Elektrikli süpürge', 2000],
  ['Taşınabilir ısıtıcı', 2000],
  ['TV ve uydu alıcısı', 150],
];
const przRealP = sum(przReal);
const przRealI = przRealP / U;

// Örnek 3: mutfak tezgâhı
const mut = [
  ['Su ısıtıcı (kettle)', 2200],
  ['Tost makinesi', 1800],
  ['Kahve makinesi', 1400],
];
const mutP = sum(mut);
const mutI = mutP / U;
const mutA = mut[0][1] + mut[2][1];
const mutB = mut[1][1];
const mutAI = mutA / U;
const mutBI = mutB / U;

// Örnek 4: dairenin linye listesi ve toplam kurulu güç
const daire = [
  ['A1 aydınlatma (salon, antre, mutfak)', 300],
  ['A2 aydınlatma (odalar, banyo, koridor, balkon)', 250],
  ['P1 salon prizleri', 1800],
  ['P2 yatak odası prizleri', 1800],
  ['P3 mutfak tezgâh prizleri', 2000],
  ['Fırın', 2500],
  ['Bulaşık makinesi', 2000],
  ['Çamaşır makinesi', 2200],
  ['Banyo prizi', 1500],
  ['Klima (salon)', 1200],
  ['Kombi', 150],
];
const daireP = sum(daire);

// Eşzamanlılık (iç tesisler yönetmeliği m.57): bir daire için ilk 8 kW %60, kalanı %40; çok dairede toplam kurulu güce katsayı
const ez = (kW) => Math.min(kW, 8) * 0.6 + Math.max(kW - 8, 0) * 0.4;
const EZ_BINA = [[3, 5, 45], [6, 10, 43], [11, 15, 41], [16, 20, 39], [21, 25, 36], [26, 30, 34], [31, 35, 31], [36, 40, 29]];
const ezBina = (n) => EZ_BINA.find(([a, b]) => n >= a && n <= b)?.[2] ?? null;
const daireK = daireP / 1000;
const daireT = ez(daireK);
const daireI = (daireT * 1000) / U;
const binaN = 10;
const binaK = binaN * daireK;
const binaT = (binaK * ezBina(binaN)) / 100;
const binaI = (binaT * 1000) / (Math.sqrt(3) * 400);

// Gerilim düşümü: tek faz, %e = 200·L·P / (κ·A·U²)
const KAPPA = 56;
const dv = (L, P, A) => (200 * L * P) / (KAPPA * A * U * U);
const gd = (() => {
  const Lg = 12; // yapı bağlantı kutusu → daire panosu
  const Lf = 16; // pano → fırın
  const Pf = 2500;
  const g10 = dv(Lg, daireT * 1000, 10);
  const g16 = dv(Lg, daireT * 1000, 16);
  const f25 = dv(Lf, Pf, 2.5);
  const f4 = dv(Lf, Pf, 4);
  return { Lg, Lf, Pf, g10, g16, f25, f4, a: g10 + f25, b: g10 + f4, c: g16 + f25 };
})();

// Aydınlatma linyesi metrajı: linye 2,5 mm², sortiler 1,5 mm² (şekildeki kroki)
const met = (() => {
  const linye = [4, 5, 6]; // pano→B1, B1→B2, B2→B3 (m)
  const lam = [['antre lambası', 2, 3], ['salon avizesi (iki devreli)', 3, 4], ['mutfak lambası', 3, 3]]; // rota (m), damar
  const an = [['antre adi anahtar', 1.5, 2], ['salon komütatör', 2, 3], ['mutfak adi anahtar', 2, 2]];
  const pay = 0.15; // buat ve kutu ucu
  const payL = 0.3; // armatür ucu
  const payP = 0.5; // pano ucu
  const fire = 1.1;
  const rotaL = linye.reduce((a, b) => a + b, 0);
  const ucL = 5; // B1 giriş-çıkış, B2 giriş-çıkış, B3 giriş
  const renk25 = rotaL + payP + ucL * pay;
  const k15l = lam.reduce((s, [, m, n]) => s + (m + pay + payL) * n, 0);
  const k15a = an.reduce((s, [, m, n]) => s + (m + 2 * pay) * n, 0);
  const rotaS = [...lam, ...an].reduce((s, [, m]) => s + m, 0);
  return { linye, lam, an, pay, payL, payP, rotaL, ucL, renk25, renk25F: renk25 * fire, k15l, k15a, k15: k15l + k15a, k15F: (k15l + k15a) * fire, rotaS, boruL: rotaL * 1.05, boruS: rotaS * 1.05 };
})();

// Boru doluluğu: yaklaşık iç çaplar ve H07V-U dış çapları (tipik değerler)
const ducts = [
  ['16 mm', 10.7],
  ['20 mm', 14.1],
  ['25 mm', 18.3],
];
const cables = [
  ['1,5 mm²', 3.0],
  ['2,5 mm²', 3.6],
  ['4 mm²', 4.2],
  ['6 mm²', 4.9],
];
const fill = 0.4;
const nFit = (D, d) => Math.floor((fill * D * D) / (d * d));

// ---------------------------------------------------------------- şekiller
// 1) İş akışı
const steps8 = [
  ['Keşif', 'ölçü, istek, yük'],
  ['Proje', 'plan, linye, pano'],
  ['Kaba tesisat', 'boru, buat, kutu'],
  ['Kablo çekme', 'linyeler, etiket'],
  ['İnce tesisat', 'anahtar, priz'],
  ['Pano', 'sigorta, RCD'],
  ['Test', 'ölçüm, rapor'],
  ['Teslim', 'şema, belge'],
];
const fx = [7, 134, 261, 388];
const figFlow = svg(
  steps8
    .map(([t, s], i) => {
      const row = i < 4 ? 0 : 1;
      const x = row === 0 ? fx[i] : fx[7 - i];
      const y = row === 0 ? 30 : 130;
      return `${box(x, y, 105, 46, t)}${small(x + 52.5, y + 33, s)}`;
    })
    .join('') +
    `${arrow(112, 53, 134, 53)}${arrow(239, 53, 261, 53)}${arrow(366, 53, 388, 53)}${small(384, 92, 'kaba kontrol ↑', 'end')}${small(384, 103, 'sonra sıva', 'end')}
    ${arrow(440, 76, 440, 130)}${small(446, 106, 'boya', 'start')}
    ${arrow(388, 153, 366, 153)}${arrow(261, 153, 239, 153)}${arrow(134, 153, 112, 153)}
    ${small(250, 205, 'Her adımın sonunda kontrol ve fotoğraf; sonraki adım öncekini kapatır.')}`,
  500,
  215,
);

// 2) Proje sembolleri (plan sembolleri)
const cell = (i) => [70 + (i % 4) * 115, 30 + Math.floor(i / 4) * 66];
const lever = (x, y, ang, tick = true) => {
  const r = (ang * Math.PI) / 180;
  const x1 = x + 5 * Math.cos(r);
  const y1 = y - 5 * Math.sin(r);
  const x2 = x + 18 * Math.cos(r);
  const y2 = y - 18 * Math.sin(r);
  const tx = x2 + 5 * Math.cos(r - Math.PI / 2);
  const ty = y2 - 5 * Math.sin(r - Math.PI / 2);
  const n = (v) => v.toFixed(1);
  return `<path class="sk-s" d="M${n(x1)} ${n(y1)} L${n(x2)} ${n(y2)}${tick ? ` L${n(tx)} ${n(ty)}` : ''}"/>`;
};
const ring = (x, y, r = 5) => `<circle class="sk-s" cx="${x}" cy="${y}" r="${r}"/>`;
const symbols = [
  ['Lamba (tavan)', (x, y) => lamp(x, y)],
  ['Aplik (duvar)', (x, y) => `${lamp(x, y)}<path class="sk-s" d="M${x - 14} ${y + 15} H${x + 14}"/>`],
  ['Adi anahtar', (x, y) => `${ring(x, y)}${lever(x, y, 45)}`],
  ['Komütatör', (x, y) => `${ring(x, y)}${lever(x, y, 30)}${lever(x, y, 70)}`],
  ['Vavien', (x, y) => `${ring(x, y)}${lever(x, y, 45)}${lever(x, y, 225)}`],
  ['Ara (kronik)', (x, y) => `${ring(x, y)}${lever(x, y, 45)}${lever(x, y, 225)}${lever(x, y, 135)}${lever(x, y, 315)}`],
  ['Buton', (x, y) => `${ring(x, y, 7)}${ring(x, y, 2.5)}`],
  ['Topraklı priz', (x, y) => socket(x, y + 4)],
  ['Anahtarlı priz', (x, y) => `${socket(x - 6, y + 4)}${lever(x + 10, y + 4, 45, true)}`],
  ['Buat', (x, y) => ring(x, y, 6)],
  ['Pano', (x, y) => `<path class="hb-fill" d="M${x - 18} ${y + 8} L${x + 18} ${y - 8} L${x + 18} ${y + 8} Z"/><rect class="sk-s" x="${x - 18}" y="${y - 8}" width="36" height="16"/>`],
  ['Linye (3 iletken)', (x, y) => `<path class="sk-s" d="M${x - 24} ${y} H${x + 24} M${x - 9} ${y + 6} L${x - 3} ${y - 6} M${x - 3} ${y + 6} L${x + 3} ${y - 6} M${x + 3} ${y + 6} L${x + 9} ${y - 6}"/>`],
];
const figSym = svg(
  symbols
    .map(([name, f], i) => {
      const [x, y] = cell(i);
      return `${f(x, y)}${small(x, y + 34, name)}`;
    })
    .join(''),
  470,
  220,
);

// 3) Duvar cephesi: tesisat bölgeleri
const k = 0.74; // px/cm
const fy = 220; // döşeme
const hy = (cm) => fy - cm * k;
const zone = (x, y, w, h) => `<rect class="hb-zone" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
const figWall = svg(
  `${zone(20, hy(270 - 15), 410, 30 * k)}${zone(20, hy(45), 410, 30 * k)}${zone(20, hy(130), 410, 30 * k)}
  ${zone(27, 20, 15 * k + 4, 200)}${zone(408, 20, 15 * k + 4, 200)}${zone(58, 20, 15, 200)}${zone(154, 20, 15, 200)}${zone(248, 20, 15, 200)}${zone(377, 20, 15, 200)}
  <rect class="sk-s" x="20" y="20" width="410" height="200"/>
  <rect class="sk-s" x="80" y="${hy(210)}" width="67" height="${210 * k}"/>${small(113, hy(110), 'kapı')}
  <rect class="sk-s" x="270" y="${hy(220)}" width="100" height="${90 * k}"/>${small(320, hy(172), 'pencere')}
  <path class="sk-s hb-dash" d="M162 ${hy(240)} V${hy(105)} M162 ${hy(240)} H384 V${hy(30)} M162 ${hy(240)} V24"/>
  <circle class="sk-s" cx="162" cy="${hy(240)}" r="5"/>${small(172, hy(240) + 14, 'buat', 'start')}
  <rect class="sk-s" x="158" y="${hy(105) - 4}" width="8" height="8"/>${small(172, hy(105) + 3, 'anahtar 105 cm', 'start')}
  <circle class="sk-s" cx="384" cy="${hy(30)}" r="5"/>${small(376, hy(30) + 3, 'priz 30 cm', 'end')}
  <circle class="sk-s" cx="320" cy="${hy(115)}" r="5"/>${small(320, hy(115) + 20, 'tezgâh üstü 115 cm')}
  <path class="sk-s hb-dash" d="M325 ${hy(115)} H384"/>
  <path class="sk-a" d="M190 ${hy(50)} L240 ${hy(95)}"/>${text(214, hy(42), 'çapraz: yapma', 'start', 'sk-al')}
  ${small(166, 30, '↑ tavana', 'start')}
  ${small(436, hy(255) + 3, 'üst şerit', 'start')}${small(436, hy(255) + 14, '15–45 cm', 'start')}
  ${small(436, hy(115) + 3, 'orta şerit', 'start')}${small(436, hy(115) + 14, '100–130 cm', 'start')}
  ${small(436, hy(30) + 3, 'alt şerit', 'start')}${small(436, hy(30) + 14, '15–45 cm', 'start')}
  ${small(225, 236, 'dikey şeritler: kapı/pencere kenarından ve köşeden 10–30 cm')}`,
  500,
  244,
);

// 4) Dairenin linye ağacı
const tree = [
  ['B10', 'A1 aydınlatma: salon, antre, mutfak'],
  ['B16', 'P1 priz: salon'],
  ['B16', 'P2 priz: yatak odaları'],
  ['B16', 'P3 priz: mutfak tezgâhı'],
  ['B10', 'KB kombi'],
  ['B10', 'A2 aydınlatma: odalar, banyo, koridor'],
  ['B16', 'F fırın (ayrı hat)'],
  ['B16', 'BM bulaşık makinesi'],
  ['B16', 'ÇM çamaşır makinesi'],
  ['B16', 'BP banyo prizi'],
  ['B16', 'K klima'],
];
const ty = (i) => 26 + i * 20;
const figTree = svg(
  `<rect class="sk-s" x="20" y="14" width="70" height="${ty(tree.length - 1) - 2}" rx="4"/>${text(55, 30, 'pano')}
  <rect class="sk-s hb-dash" x="28" y="${ty(0) + 14}" width="54" height="${ty(4) - ty(0) - 2}" rx="3"/>${small(55, ty(2) + 10, 'RCD 1')}
  <rect class="sk-s hb-dash" x="28" y="${ty(5) - 2}" width="54" height="${ty(10) - ty(5) + 6}" rx="3"/>${small(55, ty(7) + 13, 'RCD 2')}
  ${tree.map(([s, t], i) => `${wire('L1', [[90, ty(i) + 4], [180, ty(i) + 4]])}${small(135, ty(i), s)}${small(188, ty(i) + 7, t, 'start')}`).join('')}`,
  440,
  ty(tree.length - 1) + 22,
);

// 5) Linye nerede biter, sorti nerede başlar (kroki)
const lin = (pts) => `<path class="w-any" style="stroke-width:4" d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}"/>`;
const sor = (pts) => `<path class="sk-s" d="${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')}"/>`;
const bx = [130, 260, 400];
const mm = (v) => `${fmt(v, Number.isInteger(v) ? 0 : 1)} m`;
const figLinye = svg(
  `<rect class="hb-fill" x="16" y="88" width="44" height="34"/><rect class="sk-s" x="16" y="88" width="44" height="34"/>${small(38, 109, 'pano')}
  ${lin([[60, 105], [bx[0] - 9, 105]])}${lin([[bx[0] + 9, 105], [bx[1] - 9, 105]])}${lin([[bx[1] + 9, 105], [bx[2] - 9, 105]])}
  ${bx.map((x, i) => `<circle class="sk-s" cx="${x}" cy="105" r="9"/>${small(x + 13, 121, `B${i + 1}`, 'start')}`).join('')}
  ${small(92, 97, mm(met.linye[0]))}${small(195, 97, mm(met.linye[1]))}${small(330, 97, mm(met.linye[2]))}
  ${bx.map((x, i) => `${sor([[x, 96], [x, 62]])}${lamp(x, 50)}${small(x + 7, 82, `${mm(met.lam[i][1])} · ${met.lam[i][2]} damar`, 'start')}`).join('')}
  ${bx.map((x, i) => `${sor([[x, 114], [x, 158]])}${ring(x, 163)}${lever(x, 163, i === 1 ? 30 : 45)}${i === 1 ? lever(x, 163, 70) : ''}${small(x + 7, 142, `${mm(met.an[i][1])} · ${met.an[i][2]} damar`, 'start')}`).join('')}
  ${small(bx[0], 24, 'antre')}${small(bx[1], 24, 'salon avizesi')}${small(bx[2], 24, 'mutfak')}
  ${small(bx[0], 188, 'adi anahtar')}${small(bx[1], 188, 'komütatör')}${small(bx[2], 188, 'adi anahtar')}
  ${lin([[60, 212], [90, 212]])}${small(96, 215, 'linye: 3 × 2,5 mm²', 'start')}${sor([[260, 212], [290, 212]])}${small(296, 215, 'sorti: 1,5 mm²', 'start')}`,
  490,
  224,
);

// ---------------------------------------------------------------- bölüm
export default {
  sections: [
    {
      id: 'is-akisi',
      title: 'İş akışı: keşiften teslime',
      blocks: [
        { p: 'Bir dairenin elektrik tesisatı, birbirini kapatan adımlardan oluşur: boru sıvanın altında kalır, kablo borunun içinde, ek yerleri buatın kapağının arkasında. Bir adımı aceleye getirirsen hatası bir sonraki adımın altında gömülür ve ancak kırarak bulursun. Bu yüzden usta önce **iş sırasını** öğretir: neyi, ne zaman, kiminle birlikte yapacağını. Bu bölüm, sıfırdan yapılan ya da tamamen yenilenen bir konut tesisatını keşiften teslime adım adım anlatır. Anahtar ve priz bağlantılarının ayrıntısı için bkz. **Anahtar, priz ve aydınlatma bağlantıları**, panonun içi için bkz. **Dağıtım panosu**, ölçümler için bkz. **Ölçüm, test ve devreye alma** bölümleri.' },
        { fig: figFlow, caption: 'Konut tesisatının iş akışı. Kaba tesisat bittiğinde kontrol edilir, sonra sıva yapılır; kablo çekmeden sonra boya gelir. Her adım bir öncekini kapatır.' },
        { h: '1. Keşif' },
        { p: 'Keşifte daireyi gezer, ölçü alır ve müşteriyle konuşursun. Amaç, projeye ve fiyata temel olacak bilgiyi toplamaktır: odaların ölçüleri, kapı ve pencere yerleri, mobilya ve mutfak yerleşimi, hangi cihazların nereye geleceği (fırın, ocak, bulaşık, çamaşır ve kurutma makinesi, klima iç ve dış ünite, kombi, termosifon), aydınlatma isteği (avize, spot, gizli ışık), data ve TV noktaları. Yenileme işinde ayrıca eski tesisatın durumunu, toprak hattının varlığını, sayaç ve kolon hattının kesitini ve dairenin bağlantı gücünü öğrenirsin.' },
        {
          list: [
            'Mutfak dolap planını iste; tezgâh üstü prizler, ankastre cihazlar ve aspiratör yeri dolap planına göre belirlenir.',
            'Klima için iç ünitenin yeri ve dış ünitenin yeri (drenaj ve bakır boru güzergâhı ile birlikte) belli olmalı.',
            'Banyo yerleşimi: küvet ya da duşun yeri, lavabo, ayna, havlupan ve çamaşır makinesi yeri. Banyo bölgeleri buna göre çizilir (bkz. **Özel yerler ve sistemler**).',
            'Müşterinin yük beklentisini sor: elektrikli ocak, elektrikli araç şarjı, ısı pompası gibi büyük yükler bağlantı gücünü değiştirir.',
          ],
        },
        { h: '2. Proje' },
        { p: 'Projede plan üzerine sortiler (lamba, anahtar, priz noktaları), linyeler, buatlar ve pano işlenir; tek hat şeması ve yük hesabı yapılır. Türkiye’de iç tesisat projesinin hazırlanması, onayı ve kimin imzalayacağı **Elektrik İç Tesisleri Proje Hazırlama Yönetmeliği** ile düzenlenir; kimin hangi güce kadar proje çizip iş yapabileceği için bkz. **Mevzuat, meslek ve iş yönetimi**. Projesi olan bir binada çalışıyorsan önce projeyi oku (sonraki kısım), sahadaki duruma uymayan yerleri not et ve proje müellifiyle konuş.' },
        { h: '3–4. Kaba tesisat ve kablo çekme' },
        { p: 'Kaba tesisatta duvarlara kanal açılır, borular, buatlar, anahtar-priz kutuları ve pano kutusu yerleştirilir. Bu aşamada **kablo çekilmez**, yalnız borular içine çekme teli bırakılır. Sıva yapıldıktan ve kuruduktan sonra kablolar çekilir; böylece sıvacının mastarı kabloya zarar vermez, borular çekme sırasında tıkanmışsa sıvadan önce açılır. Bazı işlerde (alçı panel duvar, asma tavan) kablo, kaba tesisatla birlikte çekilir; o durumda kabloları sıvacıya karşı koru.' },
        { h: '5–6. İnce tesisat ve pano' },
        { p: 'Boya bittikten sonra anahtar, priz ve armatürler takılır, pano donatılır. Ön montaj sırasında duvar boyanmadan önce takılan kapaklar boyayla kirlenir; bu yüzden ince tesisat son kat boyadan sonra yapılır. Boyacıya kadar kutuların ağzını kör kapak ya da bantla kapat; kutuya dolan alçı ve boya, klemensleri ve damar uçlarını bozar.' },
        { h: '7–8. Test ve teslim' },
        { p: 'Her linye için süreklilik, yalıtım, polarite, çevrim empedansı ve kaçak akım rölesi testleri yapılır ve kaydedilir. Teslimde müşteriye pano şeması, ölçüm raporu ve kullanım bilgisi verilir. Bu adımlar, işin "çalışıyor" değil "doğru ve güvenli" olduğunun kanıtıdır.' },
        { box: 'tip', title: 'Fotoğraf arşivi', text: 'Kaba tesisat bittiğinde, sıvadan önce her duvarı metreyle birlikte fotoğrafla: boruların nereden geçtiği görünsün. Yıllar sonra biri duvara çivi çakmadan önce bu fotoğraflar altın değerindedir. Teslim dosyasına koy.' },
        { box: 'warn', text: 'Yenileme işinde eski tesisatı sökmeden önce dairenin enerjisini sayaç sonrası ana şalterden kes, kilitle/etiketle ve gerilim yokluğunu ölç. Sayaç ve sayaç öncesi (kolon, sayaç girişi) dağıtım şirketinin sorumluluğundadır; oraya müdahale etme.' },
      ],
    },
    {
      id: 'proje-okuma',
      title: 'Proje okuma: semboller, linye ve sorti',
      blocks: [
        { p: 'Elektrik projesi, mimari planın üzerine çizilmiş bir haritadır. Üzerindeki her sembol bir sortiyi (çıkış noktasını), her çizgi bir linyeyi gösterir. Proje okuyamayan bir usta, sahada sürekli "burada ne olacaktı?" diye sorar. Semboller IEC 60617 tabanlıdır ama proje çizen kişiye göre küçük farklar olabilir; her projenin kenarında bir **lejant** (sembol açıklaması) bulunur. Önce lejantı oku.' },
        { fig: figSym, caption: 'Konut projelerinde sık görülen plan sembolleri. Anahtar sembolündeki kolun sayısı ve yönü anahtarın türünü, linye üzerindeki eğik çizgiler iletken sayısını gösterir. Sembollerin çizimi projeden projeye biraz değişebilir; her zaman projenin lejantına bak.' },
        {
          table: {
            head: ['Sembol', 'Ne anlatır', 'Sahada dikkat'],
            rows: [
              ['Lamba (daire içinde çarpı)', 'Tavan lamba sortisi', 'Tavana çıkan boru ve buat; avize ağırlığı için kanca'],
              ['Aplik', 'Duvar lamba sortisi', 'Yüksekliği projede ya da notta yazar'],
              ['Adi anahtar (tek kol)', '1 kontak', 'Kutuya 2 damar iner'],
              ['Komütatör (iki kol)', '2 kontak, ortak giriş', 'Kutuya 3 damar iner; tavana 3 damar + PE'],
              ['Vavien (iki yöne kol)', 'İki yerden kumanda', 'Her vaviene 3 damar'],
              ['Ara anahtar', 'Üç ve daha çok yerden kumanda', 'Her ara anahtara 4 damar'],
              ['Buton', 'Darbe kumandası (zil, impuls, merdiven otomatı)', 'Hangi cihazı sürdüğünü notta ara'],
              ['Topraklı priz', 'Priz sortisi', 'Yanındaki sayı ya da harf yükseklik/özel durum olabilir'],
              ['Buat', 'Ek ve dağıtım noktası', 'Kapağı erişilebilir kalmalı'],
              ['Pano', 'Dağıtım panosu', 'Yeri ve yüksekliği projede'],
              ['Linye çizgisi + eğik çizgiler', 'Hat ve iletken sayısı', 'Yanında kesit yazar, ör. 3×2,5 mm²; linye ile sorti farklı kesitte olabilir'],
            ],
          },
        },
        { h: 'Linye ve sorti' },
        { p: '**Linye**, panodaki bir sigortadan çıkıp o devrenin **son armatürünün ya da son prizinin bağlandığı buata kadar** giden ana hattır: "salon priz linyesi", "aydınlatma 1 linyesi" gibi. Her linyenin kendi sigortası, kendi nötrü ve PE’si vardır. **Sorti** ise linyeden ayrılıp bir kullanma noktasına (lamba, priz, cihaz) giden kısımdır; lambanın anahtar inişi de sortinin parçasıdır. Keşif-metrajda iş "sorti" sayısıyla ölçülür: "bu dairede 28 lamba sortisi, 35 priz sortisi var" denir.' },
        { p: 'Bu ayrım yalnız kelime değil, **kesit** demektir. Elektrik İç Tesisleri Yönetmeliği’ne göre bakır iletkende aydınlatma **linyesi en az 2,5 mm²**, aydınlatma **sortisi en az 1,5 mm²**, priz linyesi ve priz sortisi **en az 2,5 mm²** olur. Yani aydınlatmada panodan buattan buata 2,5 mm² yürürsün; buattan anahtara ve lambaya 1,5 mm² inersin. İki kesit aynı devrede olduğu için sigorta **ince olanı** (1,5 mm²) koruyacak değerde seçilir: 10 A.' },
        { fig: figLinye, caption: `Bir aydınlatma linyesinin krokisi. Kalın çizgi linyedir (panodan B3 buatına kadar, 3 × 2,5 mm²); ince çizgiler sortilerdir (buattan lambaya ve anahtara, 1,5 mm²). Uzunluklar rota üzerinden, iniş ve çıkışlar dâhildir.` },
        {
          example: {
            title: 'Örnek: krokiden kablo ve boru metrajı',
            q: 'Şekildeki aydınlatma linyesi için kaç metre 2,5 mm² ve kaç metre 1,5 mm² iletken, kaç metre boru gerekir? Fire %10, boru payı %5.',
            given: [
              `Linye rotası ${met.linye.join(' + ')} = ${met.rotaL} m`,
              `Sortiler: ${[...met.lam, ...met.an].map(([n, m, d]) => `${n} ${fmt(m, 1)} m × ${d} damar`).join('; ')}`,
              `Uç payı: buat ve anahtar kutusu ${fmt(met.pay, 2)} m, armatür ${fmt(met.payL, 1)} m, pano ${fmt(met.payP, 1)} m`,
            ],
            steps: [
              `Linye, bir renk: ${met.rotaL} m rota + ${fmt(met.payP, 1)} m pano payı + ${met.ucL} buat ucu × ${fmt(met.pay, 2)} m = ${fmt(met.renk25, 2)} m. Fireyle ${fmt(met.renk25F, 1)} m → her renkten (kahverengi, mavi, yeşil-sarı) ${up(met.renk25F, 5)} m, toplam ${3 * up(met.renk25F, 5)} m **2,5 mm²**.`,
              `Lamba sortileri: her biri (rota + ${fmt(met.pay, 2)} + ${fmt(met.payL, 1)}) × damar → toplam ${fmt(met.k15l, 2)} m.`,
              `Anahtar inişleri: her biri (rota + 2 × ${fmt(met.pay, 2)}) × damar → toplam ${fmt(met.k15a, 2)} m.`,
              `Sorti toplamı ${fmt(met.k15, 2)} m; fireyle ${fmt(met.k15F, 1)} m → ${up(met.k15F, 5)} m **1,5 mm²** (kahverengi, siyah/gri dönüş, mavi, yeşil-sarı renklerine böl).`,
              `Boru: linye ${met.rotaL} m → 20 mm’den ${up(met.boruL)} m; sortiler ${fmt(met.rotaS, 1)} m → 16 mm’den ${up(met.boruS)} m.`,
            ],
            result: `${3 * up(met.renk25F, 5)} m 2,5 mm² + ${up(met.k15F, 5)} m 1,5 mm² iletken, ${up(met.boruL)} m 20 mm ve ${up(met.boruS)} m 16 mm boru. Linyeyi de 1,5 mm² sayarsan hem malzeme listesi hem tesisat yanlış olur. Bütün dairenin metrajı için bkz. **Mevzuat, meslek ve iş yönetimi** bölümü.`,
          },
        },
        { p: 'Projede linyeler genellikle numara ya da harfle işaretlenir (A1, A2, P1…) ve her sortinin yanına hangi linyeye bağlı olduğu yazılır. Sahada en sık hata, bir sortiyi "yakındaki buata" bağlayıp başka bir linyeye taşımaktır; böylece proje ile tesisat birbirinden kopar ve pano şeması yanlış olur. Bir sortiyi başka linyeye taşımak zorundaysan projeye işle.' },
        {
          list: [
            '**Sorti sayısı sınırlıdır.** Elektrik İç Tesisleri Yönetmeliği’nin 52. maddesine göre bir fazlı aydınlatma linyesine en çok **9**, priz linyesine en çok **7** sorti bağlanır; konutta **en az iki aydınlatma linyesi** olur. Bu sayılar akımdan çok, arıza anında karanlıkta kalan alanı ve arıza arama kolaylığını düzenler. Projede yürürlükteki metni esas al.',
            'Aydınlatma ve prizleri **aynı odada farklı linyelerden** beslemek iyi bir uygulamadır: priz devresi atınca oda karanlıkta kalmaz.',
            'Proje hesabında bir priz sortisi **en az 300 W** (bir fazlı) ya da **600 W** (üç fazlı) sayılır. Bu, her prizin aynı anda dolu olmayacağını hesaba katan bir alt sınırdır; fırın, klima, çamaşır makinesi gibi yeri belli cihazlar kendi gücüyle yazılır.',
          ],
        },
        { box: 'tip', title: 'Projeyi sahaya taşı', text: 'Proje kopyasını işe götür ve üzerinde çalış: biten sortileri işaretle, değişiklikleri kırmızı kalemle çiz. İş bitince bu "uygulama projesi" (as-built) teslim dosyasına girer. Sonradan gelen usta için asıl kıymetli belge budur.' },
        { box: 'mistake', title: 'Sembolü tahmin etmek', text: 'Bir sembol lejantta yoksa tahmin etme, sor. Örneğin bazı çizimlerde "etanj priz" (nem korumalı) normal priz sembolüne küçük bir harf ya da dolgu eklenerek gösterilir; normal priz takılırsa ıslak alanda koruma sınıfı yetersiz kalır.' },
      ],
    },
    {
      id: 'linye-dagilimi',
      title: 'Devre (linye) dağılımı',
      blocks: [
        { p: 'Devre dağılımı, dairenin yüklerini linyelere bölme işidir. İyi bir dağılım üç şeyi sağlar: hiçbir linye aşırı yüklenmez, bir arıza dairenin tamamını karartmaz ve büyük cihazlar birbirinin sigortasını attırmaz. Kural basittir: **büyük ve sürekli çalışan her cihaza kendi linyesi**, aydınlatma ve priz ise bölgelere göre gruplanır.' },
        { fig: figTree, caption: 'Tipik bir 3+1 dairenin linye ağacı. Aydınlatma 10 A, prizler ve büyük cihazlar 16 A sigortalıdır. Linyeler iki kaçak akım rölesi (RCD) grubuna bölünmüştür; aydınlatmanın biri RCD 1’de, öbürü RCD 2’dedir, böylece bir RCD atınca dairenin tamamı karanlıkta kalmaz. Kaçak yapma ihtimali yüksek sulu cihazlar RCD 2’de toplanmıştır. Pano iç düzeni için bkz. **Dağıtım panosu**.' },
        { h: 'Linye grupları' },
        {
          list: [
            '**Aydınlatma:** en az iki linye (ör. gündüz yaşam alanları ve gece alanları). Linye 2,5 mm², sortiler 1,5 mm², sigorta 10 A. İki linyeyi **farklı RCD gruplarına** bağla.',
            '**Priz:** salon, yatak odaları ve diğer alanlar için ayrı linyeler. Linye de sorti de 2,5 mm², sigorta 16 A.',
            '**Mutfak:** tezgâh üstü prizler en az bir, tercihen iki linye; fırın, bulaşık makinesi, çamaşır makinesi (mutfaktaysa) ve varsa kurutma makinesi **her biri ayrı linye**. Buzdolabını tezgâh prizinden ayrı bir linyeden ya da az yüklü bir linyeden beslemek, tezgâhtaki bir arızada yiyeceklerin bozulmasını önler.',
            '**Elektrikli ocak:** gücü çoğu zaman 6–7 kW’ın üzerindedir; tek fazda büyük kesit ve büyük sigorta, üç fazlı bağlantıda her faz için ayrı sigorta gerekir. Ocağın bağlantısını ve kesitini mutlaka cihazın belgesindeki değerlere göre seç.',
            '**Klima:** her iç ünite için ayrı linye; küçük ve orta güçte 2,5 mm² / 16 A yaygındır, büyük kapasitede üreticinin istediği kesit ve sigorta kullanılır.',
            '**Kombi:** ayrı linye; kombinin elektronik kartı gerilim dalgalanmasına duyarlıdır, başka yüklerle paylaşmasın. Kombinin yanında bir priz ya da sigortalı bağlantı kutusu bırak.',
            '**Banyo:** prizler ve havlupan için ayrı linye; bütün banyo devreleri 30 mA RCD altında.',
            '**Balkon / dış mekân:** ayrı linye ya da en azından ayrı RCD grubu; nemli ortamda kaçak akım riski yüksektir.',
          ],
        },
        { h: 'Tipik daire linye listesi' },
        {
          table: {
            head: ['Linye', 'Sigorta (B eğrisi)', 'Kesit (Cu)', 'Sorti / cihaz', 'Not'],
            rows: [
              ['A1 aydınlatma (salon, antre, mutfak)', '10 A', 'linye 2,5 / sorti 1,5 mm²', '6–9 sorti', 'Avize için 3 damar + PE'],
              ['A2 aydınlatma (odalar, banyo, koridor, balkon)', '10 A', 'linye 2,5 / sorti 1,5 mm²', '6–9 sorti', 'Banyo armatürü IP koruma'],
              ['P1 salon prizleri', '16 A', '2,5 mm²', '5–7 priz', 'TV köşesinde ikili/üçlü'],
              ['P2 yatak odası prizleri', '16 A', '2,5 mm²', '5–7 priz', 'Gerekirse oda başına ayrı'],
              ['P3 mutfak tezgâh prizleri', '16 A', '2,5 mm²', '3–4 priz', 'Mümkünse iki linyeye böl'],
              ['Fırın (ankastre)', '16 A', '2,5 mm²', '1 cihaz', 'Cihaz belgesine bak'],
              ['Ocak (elektrikli)', 'Cihaza göre (tek faz büyük, üç faz 3 × 16 A)', 'Cihaza göre (tek faz 4–6 mm², üç faz 2,5 mm²)', '1 cihaz', 'Bağlantı kutusuyla'],
              ['Bulaşık makinesi', '16 A', '2,5 mm²', '1 priz', 'Yan dolapta erişilebilir'],
              ['Çamaşır makinesi', '16 A', '2,5 mm²', '1 priz', 'Banyodaysa bölge kuralı'],
              ['Kurutma makinesi', '16 A', '2,5 mm²', '1 priz', 'Varsa'],
              ['Banyo prizi / havlupan', '16 A', '2,5 mm²', '1–2 sorti', '30 mA RCD'],
              ['Klima (her iç ünite)', '16 A', '2,5 mm²', '1 sorti', 'Büyük kapasitede üreticiye göre'],
              ['Kombi', '10 A', '2,5 mm²', '1 sorti', 'Ayrı linye; priz sortisi olduğu için 2,5'],
            ],
          },
        },
        { p: 'Tablodaki kesitler, bakır iletkenin duvarda boru içinde döşendiği durum içindir ve yönetmeliğin en küçük kesitleriyle uyumludur. Banyoda çamaşır makinesi ile şofbene, mutfakta fırın, bulaşık makinesi ve su ısıtıcısına ayrı linye çekmek yaygın bir proje kuralıdır. TS HD 60364-5-52 (IEC 60364-5-52) tablolarına göre 30 °C ortam sıcaklığında, **döşeme yöntemi B1** (duvar üstünde ya da sıva altında boru içinde tek damarlı iletkenler), iki yüklü iletkenle PVC yalıtımlı bakırın akım taşıma kapasitesi yaklaşık 1,5 mm² için 17,5 A, 2,5 mm² için 24 A’dir. Isı yalıtımlı duvar içinde (**yöntem A1**) bu değerler yaklaşık 14,5 A ve 19,5 A’e düşer. Aydınlatmadaki 10 A sigorta 1,5 mm² sortiyi, prizdeki 16 A sigorta 2,5 mm² hattı iki durumda da korur. Boruda çok sayıda linye birlikte gidiyorsa gruplama düzeltme katsayısı uygulanır; bkz. **Kablolar ve kesit seçimi**.' },
        { h: 'Kaçak akım koruması: 30 mA ve 300 mA' },
        { p: 'Elektrik İç Tesisleri Yönetmeliği’nin 18. maddesi iki kademe ister: binanın **ana dağıtım** noktasında yangına karşı (300 mA), dairenin **tali dağıtım** tablosunda insan hayatına karşı (30 mA) kaçak akım koruması; ikisi arasında da seçicilik. Sen dairede çalışırken bütün son devreleri 30 mA’lik rölelerin altına alırsın; bina girişindeki 300 mA’lik rölenin gecikmeli (seçici, S tipi) olması gerekir ki dairedeki bir arızada bütün bina kararmasın. Seçicilik ayrıntısı için bkz. **Sigortalar, kaçak akım ve aşırı gerilim**.' },
        { box: 'warn', title: 'Sigortayı büyütme', text: 'Atan 16 A sigortanın yerine 20 ya da 25 A takmak, kabloyu korumasız bırakmaktır. Sigorta, **kabloyu** korumak için seçilir; 2,5 mm² kablo 25 A’i sürekli taşıyamaz, ısınır ve yalıtımı yaşlanır, en kötü durumda yangın çıkar. Sigorta sık atıyorsa yükü böl ya da yeni linye çek.' },
        { box: 'mistake', title: 'Bulaşık ve çamaşır makinesini tek linyeye bağlamak', text: 'İki makine de suyu ısıtırken 2 kW’ın üzerinde çeker. Aynı anda ısıtmaya geçtiklerinde 16 A sigorta atar ve "makine bozuk" diye servis çağrılır. Her ısıtıcılı cihaz kendi linyesinde olmalı.' },
      ],
    },
    {
      id: 'boru-buat',
      title: 'Boru ve buat yerleşimi',
      blocks: [
        { p: 'Sıva altındaki boru, yıllarca görünmeden kalır. Biri resim asmak için matkap kullandığında ya da mutfak dolabı vidalarken matkabın kabloya denk gelmemesi, boruların **tahmin edilebilir yerlerden** geçmesine bağlıdır. Avrupa’da yaygın olan (ör. DIN 18015-3 kaynaklı) uygulamada borular yalnız belirli yatay ve dikey **tesisat bölgelerinden** geçirilir; Türkiye’de de iyi ustalar bu düzeni kullanır.' },
        { fig: figWall, caption: 'Duvar cephesinde tesisat bölgeleri (taralı şeritler). Yatay şeritler: tavandan 15–45 cm aşağıda (üst), döşemeden 15–45 cm yukarıda (alt) ve tezgâh bulunan duvarlarda 100–130 cm arası (orta). Dikey şeritler: kapı ve pencere kenarlarından ve köşelerden 10–30 cm uzakta. Borular yalnız şeritlerde, yatay ya da dikey gider; çapraz boru yapılmaz.' },
        { h: 'Yerleşim kuralları' },
        {
          list: [
            '**Buatlar** genellikle üst şeritte, tavandan 20–30 cm aşağıda ve kapıya yakın yerde olur. Bir odanın aydınlatma ve priz buatları ayrı olabilir.',
            '**Anahtarlar** kapının açılma yönünde, kapı kasasının kilit tarafında, kasadan 10–20 cm uzakta durur; içeri giren elini uzattığında bulmalı. Anahtara giden boru buattan dikey iner.',
            '**Prizler** alt şeritte; prizler arası bağlantı alt şeritte yatay ya da buattan dikey iniş ile yapılır.',
            'Borular duvarda **yatay ve dikey** gider, çapraz gitmez. Döşemede (şap altında) en kısa yoldan gidilebilir ama kapı eşiklerinin ve mutfak dolap ayaklarının altından geçirirken ezilmeye karşı koru.',
            'Tavanda (döşeme betonunda ya da asma tavanda) boru güzergâhı serbesttir; yine de avize kancası ve spot yerlerinin altından geçirme.',
            'Kapı ve pencere söveleri, mutfak dolabı askı rayı, kartonpiyer ve süpürgelik çakılacak yerler boru için riskli bölgelerdir; mümkünse uzak dur.',
          ],
        },
        { h: 'Kanal açma ve boru döşeme' },
        {
          steps: [
            'Kalemle ya da lazerle güzergâhı duvara çiz: buat, kutu ve boru yerleri. Müşteriye ya da şefe göster, onay al.',
            'Kanalı kanal açma makinesiyle (iki paralel kesim, aradaki malzemeyi kır) aç; kırıcıyla gelişigüzel oyma, duvarı zayıflatır. Taşıyıcı (betonarme) elemanlarda kanal açmak statik açıdan sakıncalıdır; perdede ve kolonda kanal açma, şefle konuş.',
            'Kanal derinliği, borunun üstünde en az 1–1,5 cm sıva kalacak kadar olsun; boru sıvanın yüzeyine yakın kalırsa çatlak yapar.',
            'Boruyu kanala yerleştir ve birkaç noktada alçı ya da kroşe ile sabitle. Boru uçları buat ve kutu içine 1–2 cm girsin, kutuya rakor ya da kutunun kendi giriş deliğinden bağlansın.',
            'Kutuları duvar yüzeyiyle aynı düzlemde (sıva kalınlığını hesaba katarak) ve terazili yerleştir. Yan yana kutularda ara mesafe ve hizalama için kutu birleştirme parçası kullan.',
            'Her borunun içine **çekme teli** bırak ya da boruyu sonra kılavuz yayla kontrol edeceğini not et.',
            'Bitince fotoğrafla ve kaba tesisat kontrolünü yap (son kısımda liste var).',
          ],
        },
        { h: 'Boru çapı ve doluluk' },
        { p: `Boru çapı, içine girecek iletkenlerin toplam kesitine göre seçilir. Pratikte kullanılan kural, iletkenlerin dış kesit alanları toplamının borunun iç kesit alanının yaklaşık **%${fill * 100}**’ını geçmemesidir. Daha dolu borudan kablo çekmek zorlaşır, çekme sırasında yalıtım sıyrılır ve ileride kablo değiştirmek imkânsızlaşır. Aşağıdaki tablo bu kuralla, tipik iç çap ve tipik tek damarlı H07V-U dış çapları kullanılarak hesaplandı; kendi malzemenin iç ve dış çapını üretici belgesinden kontrol et.` },
        {
          table: {
            head: ['Boru (dış çap)', 'Yaklaşık iç çap', ...cables.map(([c, d]) => `${c} (Ø ${fmt(d, 1)} mm)`)],
            rows: ducts.map(([n, D]) => [n, `${fmt(D, 1)} mm`, ...cables.map(([, d]) => `${nFit(D, d)} damar`)]),
          },
        },
        {
          list: [
            `Konutta yaygın seçim: aydınlatma sortileri için 16 mm, aydınlatma ve priz linyeleri ile vavien hatları için 20 mm, birden çok linyenin birlikte gittiği ana güzergâh ve pano çıkışları için 25 mm. 16 mm boruya 2,5 mm²’den yalnız ${nFit(10.7, 3.6)} damar sığar; tek linye için bile sınırdadır, dönemeçli yolda 20 mm kullan.`,
            'Aynı boruda farklı linyelerin iletkenleri gidebilir, ama gruplama nedeniyle akım kapasitesi düşer; ayrıca aynı boruya zayıf akım (data, TV, interkom) kablosu konmaz, ayrı boru kullanılır.',
            'Bükümler: iki buat ya da kutu arasında **en çok iki 90° büküm** yaygın kuraldır; fazlası için ara buat koy. Spiral borunun bükülme yarıçapı çapının birkaç katı olmalı, boru kırılarak bükülmemeli.',
          ],
        },
        { h: 'Duvar tipine göre: kanal, kutu, dübel' },
        { p: 'Aynı kutu her duvarda aynı şekilde tutmaz. İşe başlamadan duvarın ne olduğunu öğren: tıklat, köşede küçük bir delik aç, çıkan toza bak (kırmızı toz tuğla, beyaz ve hafif toz gazbeton, gri ve zor delinen beton).' },
        {
          table: {
            head: ['Duvar', 'Kanal ve kutu', 'Dübel', 'Dikkat'],
            rows: [
              ['Delikli tuğla', 'Kanal açma makinesi; kutuyu alçıyla göm', 'Boşlukta açılan uzun ya da çok amaçlı dübel', 'Darbesiz del: darbe tuğlanın iç duvarlarını kırar, dübel boşta döner'],
              ['Gazbeton', 'El kanal rendesi ya da makine; çok kolay oyulur', 'Gazbeton dübeli (geniş dişli) ya da kimyasal dübel', 'Darbesiz del; kutuyu alçıya boğma, kenarını nemlendir, yoksa alçı suyunu kaybedip bırakır'],
              ['Betonarme (kolon, kiriş, perde)', 'Kanal **açma**; boru kalıp aşamasında konur ya da sıva üstü gidilir', 'Çelik ya da plastik dübel, darbeli/kırıcı delici', 'Donatıyı kesmek taşıyıcı sisteme zarar verir; zorunluysa inşaat mühendisi karar verir'],
              ['Alçı panel (alçıpan)', 'Boru profil arasından, plaka kapanmadan', 'Kelebek ya da vidalı alçıpan dübeli; ağır yükte arkaya ahşap/profil', '**Kulaklı alçıpan kasası** kullan; sıva kasası tutmaz. Kabloyu profilin keskin kenarından koru'],
              ['Ahşap / kaplama', 'Sıva üstü kanal ya da yanmaya dayanıklı kasa', 'Ahşap vidası', 'Yanıcı yüzey: malzemenin ahşap üstüne montaja uygun olduğunu belgesinden gör; ısınan armatüre altlık koy'],
              ['Taş, briket (eski yapı)', 'Kanal gelişigüzel kırılır; sıva üstü boru çoğu zaman daha temiz', 'Uzun dübel ya da kimyasal dübel', 'Derz içine dübel atma; gevşek dolguda tutmaz'],
            ],
          },
        },
        { box: 'warn', title: 'Yatay kanal duvarı zayıflatır', text: 'Dikey kanal duvarı az, uzun ve derin yatay kanal çok zayıflatır; ince bölme duvarda iki yüzden karşılıklı kanal açmak duvarı ikiye ayırır. Yatay geçişi kısa tut, mümkünse tavandan ya da döşemeden git. Duvarın iki yüzündeki kutuları sırt sırta koyma: hem duvar delinir hem ses geçer.' },
        { box: 'tip', title: 'Pano çıkışında yedek boru', text: 'Pano kutusundan tavana ya da döşemeye en az bir-iki boş 25 mm boru bırak. Sonradan klima, elektrikli araç şarjı ya da yeni bir linye gerektiğinde duvar kırmadan kablo çekersin. Boş boruların içine çekme teli koy ve uçlarını kapat.' },
        { box: 'mistake', title: 'Buatı kapağı açılamayacak yere koymak', text: 'Mutfak üst dolabının arkasında, asma tavanın kapalı bölmesinde ya da fayansın altında kalan buat, ilk arızada kırılarak bulunur. Buat kapağı her zaman erişilebilir kalmalı; fayans kaplanacak duvarlarda buatı fayans dışında bir yere al ya da kapağı fayansla aynı düzleme getirilen tip kullan.' },
      ],
    },
    {
      id: 'yukseklikler',
      title: 'Montaj yükseklikleri ve oda oda özel notlar',
      blocks: [
        { p: 'Yükseklikler bitmiş döşeme (parke, seramik kaplandıktan sonraki zemin) üstünden ölçülür ve **kutunun merkezine** göre verilir. Kaba tesisatta döşeme henüz yapılmamışsa şap ve kaplama kalınlığını sor ve hesaba kat; yoksa bütün prizler 5–8 cm alçakta kalır. Aşağıdaki değerler Türkiye’deki yaygın uygulamadır; projede farklı bir değer yazıyorsa proje geçerlidir.' },
        {
          table: {
            head: ['Cihaz', 'Yükseklik (bitmiş döşemeden, kutu merkezi)', 'Not'],
            rows: [
              ['Anahtar', '105–110 cm', 'Kapının kilit tarafında, kasadan 10–20 cm'],
              ['Genel priz', '30–40 cm', 'Odada aynı yükseklikte, hizalı'],
              ['Mutfak tezgâh üstü priz', '110–120 cm', 'Tezgâh 90 cm + 20–30 cm; ocak ve eviye üstünde olmaz'],
              ['Buzdolabı prizi', '40–60 cm ya da dolap yanında', 'Fiş çekilebilir yerde'],
              ['Bulaşık / çamaşır makinesi prizi', '30–60 cm, yan dolapta', 'Cihazın tam arkasında değil, erişilebilir'],
              ['Aspiratör prizi', '200–220 cm', 'Davlumbaz bacası içinde kalacak yerde'],
              ['Fırın bağlantısı', 'Ankastre dolap planına göre', 'Fırının yanındaki dolapta ya da altında'],
              ['Klima prizi / bağlantısı', 'İç ünitenin yanında, tavandan 20–40 cm aşağı', 'Kablo iç ünitenin arkasında kalabilir'],
              ['Kombi bağlantısı', 'Kombinin yanında, 120–150 cm', 'Su ve gaz borularından uzak'],
              ['TV / data prizi', '30–40 cm (duvara asılı TV için 100–120 cm)', 'Yanına enerji prizi'],
              ['Yatak başı priz/anahtar', '60–80 cm', 'Komodin üstünde kalacak yükseklik'],
              ['Çalışma masası prizi', '90–100 cm', 'Masa üstünden erişim için'],
              ['Duvar apliği', '180–200 cm', 'Banyo aynası apliği ayna üst kenarına göre'],
              ['Zil butonu / diyafon', '130–150 cm', 'Kapı kenarında'],
              ['Dağıtım panosu', 'Orta noktası yaklaşık 150–160 cm', 'Antre/holde, giriş kapısı yakınında; banyo, WC ve mutfak tezgâhı üstünde olmaz'],
            ],
          },
        },
        { h: 'Panonun yeri' },
        { p: 'Pano yerini mobilyacıya bırakma, keşifte sen belirle. Elektrik İç Tesisleri Yönetmeliği’nin 51. maddesi dağıtım tablosunun **ana giriş kapısı yakınında, kolay erişilen, kuru** bir yere konmasını ister: konutta bu antre ya da holdür. Banyo, WC ve mutfak tezgâhının üstü gibi yerlere konmaz. Projede yürürlükteki metni esas al. Pratikte üç soru sor: Gece, ışıklar sönükken eve giren biri panoyu el yordamıyla bulabilir mi? Önüne vestiyer, ayna ya da portmanto gelecek mi? Kapağı tam açılıyor mu? Üçünden biri bile sorunluysa yeri değiştir.' },
        { h: 'Mutfak' },
        {
          list: [
            'Tezgâh üstünde her 1–1,5 m tezgâh boyu için en az bir ikili priz düşün; kettle, tost makinesi, kahve makinesi ve mikser aynı anda çalışır.',
            'Ocak ve eviyenin tam üstüne priz koyma: ocak üstünde ısı ve buhar, eviye üstünde su sıçraması vardır. Eviye kenarından yatayda en az 30–60 cm uzak dur.',
            'Ankastre cihazların bağlantısını dolap planına göre yap; fırın ve bulaşık makinesinin prizi cihazın arkasında kalırsa cihazı sökmeden fişi çekemezsin.',
            'Mutfak dolabının üst rafından aydınlatma (dolap altı LED) için dolap altına bir sorti bırak; sürücü dolabın içine ya da üstüne gelir.',
          ],
        },
        { h: 'Banyo ve ıslak hacimler' },
        { p: 'Banyoda priz, anahtar ve armatürlerin yeri **bölgelere** göre sınırlanır: küvet ve duşun içi ve hemen çevresi en sıkı bölgedir. Bütün banyo devreleri 30 mA kaçak akım rölesiyle korunur, tamamlayıcı eşpotansiyel bağlantı ve armatürlerin IP sınıfı gibi konular da vardır. Bu kuralların ayrıntısı için bkz. **Özel yerler ve sistemler** bölümü. Konut tesisatı açısından pratik notlar: banyo anahtarını banyonun dışına, kapının yanına koy; lavabo üstü prizi lavabo kenarından yeterince uzağa ve kapaklı (IP44) seç; çamaşır makinesi banyodaysa prizini bölge dışında ve erişilebilir yere koy.' },
        { h: 'Balkon, çocuk odası ve diğerleri' },
        {
          list: [
            '**Balkon:** kapaklı (IP44 ya da üstü) priz ve armatür; kablo girişleri alttan, kutu su toplamayacak biçimde. Balkon linyesi 30 mA RCD altında.',
            '**Çocuk odası:** **çocuk korumalı (perdeli) priz** kullan; perdeli prizde fişin iki pimi aynı anda girmeden yuvalar açılmaz. Prizleri yatak ve beşik yanına, çocuğun uzanabileceği yere koyma; masa prizleri masa üstü yüksekliğinde olsun.',
            '**Salon:** TV köşesinde enerji, TV ve data prizlerini birlikte grupla; ileride ses sistemi ve oyun konsolu için ikili/üçlü priz bırak.',
            '**Yatak odası:** yatağın iki yanında priz ve yatak başından kumanda edilen bir vavien; giriş kapısında da vavienin diğer ucu.',
            '**Antre ve koridor:** uzun koridorda iki ya da üç noktadan kumanda (vavien/ara anahtar ya da impuls röle); süpürge için bir priz.',
          ],
        },
        { box: 'tip', title: 'Lazer ve tek referans çizgisi', text: 'Odaya girer girmez lazerle ya da şeffaf hortumla bitmiş döşemeden 100 cm yükseklikte bir referans çizgisi çiz. Bütün yükseklikleri bu çizgiden ölç (anahtar +5–10, priz −60–70 cm). Döşeme düz değilse bile kutular birbirleriyle hizalı olur; göz, hizasızlığı hemen fark eder.' },
      ],
    },
    {
      id: 'kablo-cekme',
      title: 'Kablo çekme ve buat içi ekler',
      blocks: [
        { p: 'Sıva kuruyup borular temizlendikten sonra kablolar çekilir. Konutta borular içinde genellikle tek damarlı **H07V-U** (som, tek telli) iletken kullanılır: aydınlatma linyesinde 2,5 mm², lamba ve anahtar sortilerinde 1,5 mm², priz ve cihaz hatlarının tamamında 2,5 mm². Makaraları karıştırmamak için işe başlamadan hangi borudan hangi kesitin gideceğini kroki üzerinde işaretle. Esnek bağlantı gereken yerlerde (pano içi bağlantılar, titreşimli cihazlar) çok telli H07V-K kullanılır ve ucuna yüksük takılır. Kablo tipleri ve renkleri için bkz. **Kablolar ve kesit seçimi**.' },
        { h: 'Çekme adımları' },
        {
          steps: [
            'Boruların temiz olduğunu kontrol et: çekme telini ya da kılavuz yayı bir uçtan itip diğer uçtan çıktığını gör. Tıkalı boru varsa şimdi aç; sonra çok daha zordur.',
            'Çekilecek linyenin bütün damarlarını (L, N, PE ve gerekiyorsa dönüş/gezgin) makaralardan aynı anda aç. Damarları tek tek değil, **birlikte** çek; sonradan ikinci bir damar eklemeye çalışmak ilkini sıyırır.',
            'Damar uçlarını 5–10 cm soy, çekme telinin halkasına geçirip kıvır ve üzerini bantla sar; böylece ek yeri boru içinde takılmaz ve sivri uç kalmaz.',
            'Bir kişi çekerken diğeri girişte damarları düz ve bükülmeden besler. Kablo makaradan dolanarak (spiral yaparak) girmesin; makarayı döndürerek aç.',
            'Gerekirse kablo çekme için yapılmış **kayganlaştırıcı jel** kullan. Yağ, sabun, deterjan kullanma: yalıtımı bozar ve boruda kalıp kirlenir.',
            'Kuvvet uygulayarak çekme; takılan kablo zorlanırsa yalıtım soyulur. Takıldığında geri çek, beslemeyi düzelt, yeniden dene. Uzun güzergâhı ara buatta böl.',
            'Her buat ve kutuda damarların ucunu **10–15 cm** (kutu kenarından) bırak; pano içinde ise sigortaya kadar rahatça ulaşacak ve bir kez daha soyulabilecek kadar uzun bırak.',
            'Her kablonun iki ucunu linye adıyla etiketle (A1, P2…). Buatlarda hangi kablonun nereye gittiğini kapağın içine yaz.',
          ],
        },
        { h: 'Kılavuz takılırsa' },
        {
          table: {
            head: ['Ne görüyorsun', 'Büyük ihtimalle', 'Ne yap'],
            rows: [
              ['Kılavuz hep aynı metrede duruyor', 'Ezilmiş ya da alçı dolmuş boru, sert dirsek', 'Karşı uçtan da dene; iki uçtan ölçtüğün metreleri duvara işaretle, tıkanıklık arada kalan yerdedir. Yalnız orayı aç'],
              ['Kılavuz ilerliyor ama karşıdan çıkmıyor', 'Boru yanlış buata gidiyor ya da ucu buata girmemiş', 'Fotoğraf arşivine bak; komşu buatları aç, kılavuzu oynatıp sesi dinle'],
              ['Kılavuz rahat, kablo demeti takılıyor', 'Bağlama yeri kalın, damarlar bükülmüş ya da boru fazla dolu', 'Demeti geri al, uçları **kademeli** bağla (her damarı 3–4 cm arayla), düz besle'],
              ['Çekerken sertleşip bırakıyor', 'Yalıtım sıyrılıyor olabilir', 'Dur. Demeti çıkarıp gözle incele; çizik varsa o damarı kullanma'],
              ['Eski kabloyla yenisini çekmek istiyorsun', 'Eski demet boruya yapışmış olabilir', 'Önce eskiyi iki yöne oynatıp gevşet; kımıldamıyorsa zorlamayı bırak, yeni güzergâh planla'],
            ],
          },
        },
        { box: 'warn', title: 'Yalıtımı zedelenmiş damar', text: 'Çekme sırasında soyulmuş, ezilmiş ya da çentilmiş bir damar boru içinde kalırsa yıllar sonra nemle birlikte kaçak akım yapar. Şüpheli damarı çekip yenisini tak; bantlayarak boruya geri itme. Bitince yapacağın yalıtım ölçümü bu tür hasarları yakalar ama yeri bulmak zordur.' },
        { h: 'Buat içinde ek: klemens seçimi' },
        { p: 'Buatta ve kasada eline alacağın bağlantı malzemeleri aşağıdadır. Adını, neye benzediğini ve nerede kullanıldığını eşleştir; sonra tablodan doğru klemensi seç.' },
        { gallery: 'baglanti' },
        {
          table: {
            head: ['Ek elemanı', 'Uygun olduğu yer', 'Dikkat'],
            rows: [
              ['Yaylı (itmeli) klemens', 'Tek telli damar, buat ve armatür bağlantısı', 'Soyma ölçüsüne uy; çok telli damar için uygun olduğu yazılı değilse kullanma'],
              ['Kollu (kaldıraçlı) yaylı klemens', 'Tek ve çok telli damar, farklı kesitler', 'Kol tam kapanmalı; kesit aralığını kontrol et'],
              ['Vidalı sıra klemens (plastik gövde)', 'Buat, armatür, cihaz bağlantıları', 'Vida altında tek damar ya da klemensin izin verdiği sayı; sıkma sonrası çekme kontrolü'],
              ['Porselen (seramik) klemens', 'Isınan yerler: ısıtıcı, fırın arkası, eski armatür', 'Vidaları sıkı; kırık gövdeyi kullanma'],
              ['Ek kapsülü (vidalı başlık)', 'Bazı ülkelerde yaygın; tek telli damarlar', 'Doğru boyut; damarları önceden bükerek değil, başlıkla birlikte çevir'],
              ['Bükme + bant', '—', '**Kullanma.** Gevşer, ısınır, denetimden geçmez'],
            ],
          },
        },
        { h: 'Buatta renk ve sıra kuralı' },
        {
          list: [
            'Klemensleri işlevine göre grupla: faz grubu, dönüş/gezginler, nötr grubu, PE grubu. Her linye için ayrı klemens takımı kullan; iki linyenin nötrünü aynı klemense koyma.',
            'Faz kahverengi, nötr mavi, PE yeşil-sarı. Anahtar dönüşleri ve gezginler için siyah ya da gri kullanmak (ya da numaralı makaron) karışıklığı önler.',
            'Aydınlatmada iletken yolu her zaman **faz → anahtar → lamba → nötr** sırasıdır: faz buattan anahtara iner, anahtar dönüşü buata çıkar, oradan lambaya gider; lambanın nötrü buattaki nötr klemensinden gelir. Bağlantı şemaları için bkz. **Anahtar, priz ve aydınlatma bağlantıları**.',
            'Anahtar **fazı** keser; nötr anahtara gitmez. Bu kural, lamba söndüğünde duyun ve armatürün gerilimsiz kalmasını sağlar.',
            'PE iletkenleri buat içinde tek klemenste toplanır ve hiçbir PE boşta kalmaz.',
          ],
        },
        { box: 'mistake', title: 'Buatta "hepsi mavi" nötr toplama', text: 'Buat içinde iki ya da üç linyenin nötrleri tek klemense bağlanırsa her şey çalışır gibi görünür, ta ki kaçak akım rölesi takılana kadar. Bir linyenin akımı diğer linyenin nötründen döner, RCD’ler dengesizlik görür ve sebepsiz atar. Ayrıca bir linyenin sigortasını indirdiğinde diğer linyenin nötr akımı hâlâ o nötrden akar. Her linyenin nötrü kendi klemensinde kalmalı.' },
        { h: 'Anahtar ve priz bağlantısı (kısa)' },
        { p: 'Anahtar kutusuna faz ve dönüş iner; anahtar fazı keser. Priz kutusuna L, N ve PE gelir. Topraklı prizde L’nin sağ ya da sol yuvada olması fiş iki yönlü takılabildiği için güvenlik farkı yaratmaz, yine de tüm tesisatta **tek bir düzen** kullan (yaygın: önden bakınca faz sağda). PE ilk bağlanır ve en uzun bırakılır. Prizler paralel beslenir: ya buattan her prize ayrı dallanma ya da prizden prize çift girişli uçlarla atlama. Atlamada birinci prizin klemensi arkadaki bütün prizlerin akımını taşır; sıkılığına özen göster. Bütün bağlantı şemaları **Anahtar, priz ve aydınlatma bağlantıları** bölümünde.' },
      ],
    },
    {
      id: 'kontrol-listeleri',
      title: 'Kaba ve ince tesisatta kontrol listeleri',
      blocks: [
        { p: 'Kontrol listesi, unutkanlığa karşı en ucuz sigortadır. Aşağıdaki listeleri işin başında telefonunda aç ve gezerken tek tek işaretle. Kaba tesisat kontrolünü **sıvadan önce**, ince tesisat kontrolünü **enerji vermeden önce** yap.' },
        { h: 'Kaba tesisat (sıvadan önce)' },
        {
          checklist: {
            id: 'konut-kaba',
            title: 'Sıvadan önce: kaba tesisat',
            items: [
              'Bütün sortiler projeye göre yerinde; değişiklikler projeye işlendi.',
              'Kutular terazili, duvar yüzeyiyle aynı düzlemde, yükseklikler bitmiş döşemeye göre doğru.',
              'Borular yalnız tesisat şeritlerinde; çapraz boru yok; borular kutulara ve buatlara bağlı, kopuk uç yok.',
              'İki buat arası büküm sayısı fazla değil; uzun güzergâhlarda ara buat var.',
              'Her boruda çekme teli var; borular kılavuzla denendi, tıkalı boru yok.',
              'Buatlar erişilebilir; dolap ve fayans arkasında kalan buat yok.',
              'Pano kutusu terazili, yükseklikte; pano çıkışlarında yedek boru var.',
              'Zayıf akım boruları enerji borularından ayrı; data/TV kutuları enerji prizinin yanında.',
              'Banyo bölgelerine uyuldu; ıslak hacim kutuları doğru tip.',
              'Fotoğraflar çekildi (metreyle birlikte).',
            ],
          },
        },
        { h: 'İnce tesisat (enerji vermeden önce)' },
        {
          checklist: {
            id: 'konut-ince',
            title: 'Enerji vermeden önce: ince tesisat',
            items: [
              'Her linye kendi sigortasına bağlı; pano şeması tesisatla uyumlu.',
              'Her buatta ekler klemensle yapılmış; bant ya da büküm ek yok; nötrler linye linye ayrı.',
              'Anahtarlar fazı kesiyor; vavien ortak uçları doğru.',
              'Prizlerde PE bağlı; polarite düzeni tüm dairede aynı.',
              'Armatür gövdelerine PE bağlı (sınıf I armatürler).',
              'Kutu içinde damarlar ezilmemiş, kapak vidaları kabloyu delmiyor.',
              'Kapaklar düz, hizalı, boyaya bulanmamış.',
              'Süreklilik ve yalıtım ölçümleri yapıldı ve kaydedildi.',
              'Aydınlatma linyeleri 2,5 mm², sortileri 1,5 mm²; aydınlatmada 10 A, prizde 16 A sigorta takılı.',
            ],
          },
        },
        { h: 'Kötü işçilik ve doğrusu' },
        {
          table: {
            head: ['Kötü işçilik', 'Sonucu', 'Doğrusu'],
            rows: [
              ['Aydınlatma linyesini baştan sona 1,5 mm² çekmek', 'Yönetmeliğin en küçük kesitine uymaz; sonradan yük eklenince yer kalmaz', 'Linye 2,5 mm², buattan sonrası 1,5 mm²'],
              ['PE’yi "lamba plastik" diye lamba sortisine çekmemek', 'Yarın metal avize takılınca toprağı olmaz', 'Her sortiye PE çek; kullanılmıyorsa ucunu klemensle kapat'],
              ['Kutuda 4–5 cm damar bırakmak', 'Priz öne çekilemez, arızada damar kısa kalır, ek yapılır', '10–15 cm bırak, akordeon gibi katla'],
              ['Kasayı alçıyla ağzına kadar doldurmak', 'Priz oturmaz, vida tutmaz, klemense alçı dolar', 'Kasayı dışından tuttur, ağzını kör kapakla kapat'],
              ['Yeşil-sarı damarı faz ya da dönüş olarak kullanmak', 'Sonraki usta onu toprak sanıp gövdeye bağlar: gövde gerilimli olur', 'Yeşil-sarı **yalnız** PE’dir, bantla boyayıp başka işe kullanma'],
              ['Priz kasasını ek kutusu gibi kullanmak', 'Sıkışan ekler ısınır, priz yerine oturmaz', 'Ekleri buatta yap; kasada yalnız o prizin bağlantısı kalsın'],
              ['Boruyu buatın kenarında bitirmek', 'Kablo keskin kenara sürter, alçı boruya dolar', 'Boru ağzı kutunun içine 1–2 cm girsin'],
              ['Etiketsiz bırakmak', 'Hangi linye nerede belli değil; arızada bütün daire kapatılır', 'İki uca linye adı, buat kapağına kroki'],
            ],
          },
        },
        { h: 'Teslim' },
        {
          steps: [
            'Enerji ver, her linyeyi tek tek aç; her anahtarı, prizi ve cihaz bağlantısını dene.',
            'Polarite, çevrim empedansı ve RCD testlerini yap; değerleri test raporuna yaz (bkz. **Ölçüm, test ve devreye alma**).',
            'Pano kapağının içine güncel pano şemasını yapıştır; her sigortanın etiketi okunaklı olsun.',
            'Müşteriye panoyu göster: ana şalter nerede, RCD test butonu ne işe yarar, hangi sigorta neyi besler.',
            'Teslim dosyası: uygulama projesi, ölçüm raporu, pano şeması, kaba tesisat fotoğrafları, kullanılan malzemenin belgeleri.',
          ],
        },
        { box: 'tip', title: 'RCD test butonunu öğret', text: 'Müşteriye kaçak akım rölesinin test butonuna basmayı göster ve bunu düzenli aralıklarla (üretici önerisine göre, yaygın olarak birkaç ayda bir) yapmasını söyle. Uzun süre hiç çalışmayan röle mekanik olarak tutukluk yapabilir; düzenli test bunu ortaya çıkarır.' },
      ],
    },
    {
      id: 'yenileme',
      title: 'Eski daireyi yenilemek',
      blocks: [
        { p: 'Yeni yapıda duvar boştur; yenilemede duvarın içinde ne olduğunu bilmezsin. Eski tesisatta iş, kablo çekmekle değil **teşhisle** başlar: hangi hat nereden gidiyor, toprak var mı, yalıtım sağlam mı, pano neyi koruyor? Bunları ölçmeden fiyat ve süre verme. Aşağıdaki tablo keşifte gördüğün şeyin ne anlama geldiğini ve ne yapman gerektiğini söyler. Kapak açmadan önce ilgili devreyi kes, kilitle/etiketle ve gerilim yokluğunu ölç.' },
        {
          table: {
            head: ['Şunu görürsen', 'Anlamı', 'Şunu yap'],
            rows: [
              ['Prizde toprak ucu var ama arkasında yalnız iki damar', 'Toprak yok; topraklı priz boşuna takılmış', 'Ölçümle doğrula, müşteriye yaz. Çözüm yeni PE’li hat; o güne kadar o priz metal gövdeli cihaz için kullanılmaz'],
              ['Priz içinde toprak ucu nötre köprülenmiş', 'Nötr koparsa ya da faz-nötr yer değişirse cihaz gövdesi gerilimli olur', '**Hayati tehlike:** köprüyü kaldır, devreyi PE’li yenile; bütün prizleri tek tek aç, bir tane varsa başkası da vardır'],
              ['Panoda kaçak akım rölesi yok', 'Çarpılmaya karşı hayat koruma yok', 'İlk iş 30 mA RCD. Takınca atarsa eski kaçak ortaya çıkmıştır: röleyi değil, kaçağı ara'],
              ['Buşonlu sigorta, bazısı tel sarılı', 'Koruma değeri belirsiz, hat korumasız', 'Tel sarılı buşonu hemen değiştir; panoyu otomatik sigortalı ve RCD’li yenile'],
              ['Priz hattı 1,5 mm² ve 16 A ya da üstü sigortalı', 'Kesit yönetmeliğin altında, kablo tam korunmuyor', 'Hattı 2,5 mm² yenile; yenilenene kadar sigortayı 10 A’e indir ve büyük cihaz takılmamasını yaz'],
              ['Buatta bükülüp bantlanmış ekler', 'Gevşer, ısınır; bant kuruyup açılır', 'Kararmış ucu kes, yeniden soy, uygun klemensle bağla'],
              ['Gümüş renkli, yumuşak damar', 'Alüminyum iletken', 'Aşağıdaki alüminyum kuralını uygula; kalıcı çözüm bakır hattır'],
              ['Yalıtım kırılıyor, bükünce çatlıyor', 'Lastik ya da yaşlanmış PVC; dokundukça bozulur', 'Tek priz için bile o hatta dokunma, hattı komple yenile'],
              ['Renkler birbirine karışmış (kırmızı, siyah, beyaz…)', 'Eski renk düzeni ya da rastgele çekim', 'Renge güvenme, **ölçerek** tanı; uçlara doğru renkte makaron tak'],
              ['Buat çevresinde sararma, nem izi', 'Isınma ya da su kaçağı', 'Enerjiyi kes; önce suyun kaynağı bulunur, kuruduktan sonra yalıtım ölçülür'],
            ],
          },
        },
        { h: 'Alüminyum iletkenli daire' },
        { p: 'Alüminyumun üç huyu vardır: yüzeyindeki oksit yalıtkandır, vida altında zamanla akar (gevşer) ve bakıra değdiği yerde nemle aşınır. Bu yüzden arıza hemen her zaman **bağlantı noktasında** çıkar: kararmış priz, eriyen klemens, titreşen lamba. Kesiti doğru, yalıtımı sağlam bir alüminyum hattı sökene kadar güvenli tutmak istiyorsan bağlantılarını düzgün yap:' },
        {
          steps: [
            'Devreyi kes, kilitle/etiketle, gerilim yokluğunu ölç. Damarı bükmeden, tek hamlede soy; çentik atılan alüminyum damar orada kopar.',
            'Üzerinde **Al/Cu** için uygun olduğu yazan klemens kullan. Yazmıyorsa uygun değildir; sıradan priz ve anahtar klemensi alüminyum için yapılmamıştır.',
            'Ucu ince zımpara ya da tel fırçayla parlat, üreticinin önerdiği oksit önleyici macunu hemen sür: oksit dakikalar içinde yeniden oluşur.',
            'Prize alüminyumu doğrudan bağlama: buat ya da kasada Al/Cu klemensle kısa bir **bakır** uca geç, prize bakırı bağla.',
            'Üreticinin torkuyla sık, birkaç hafta sonra enerjisiz yeniden kontrol et. Yük altında termal kamerayla bak.',
            'Alüminyum hattın sigortasını bakıra göre seçme: aynı kesitte daha az akım taşır (bkz. **Kablolar ve kesit seçimi**).',
          ],
        },
        { h: 'Kısmi yenileme: neyi önce yap?' },
        { p: 'Müşterinin bütçesi hepsine yetmiyorsa sırayı **tehlikeye göre** kur, güzelliğe göre değil:' },
        {
          steps: [
            '**Bugün:** tel sarılı sigorta, nötre köprülenmiş toprak, yanık priz, açıkta damar. Bunlar pazarlık konusu değildir; giderilmeden enerji verme.',
            '**Önce pano:** 30 mA RCD grupları, doğru değerde otomatik sigortalar, etiket. Topraklama ölçülür; yoksa ya da kötüyse çözümü planlanır.',
            '**Sonra ıslak ve güçlü hatlar:** banyo, mutfak, çamaşır ve bulaşık makinesi, fırın, klima. Her biri PE’li yeni 2,5 mm² (ya da cihazın istediği) hat.',
            '**Sonra oda prizleri,** en son aydınlatma. Yeni linyeyi eski buata bağlama; yeni hat kendi buatıyla gitsin ki eskinin kaçağı yeniye geçmesin.',
            'Duvar kırılmayacaksa **sıva üstü kablo kanalı** ya da süpürgelik kanalı çirkin değil, dürüst bir çözümdür: düzgün hizalanırsa göze batmaz, sonradan değiştirmek kolaydır.',
          ],
        },
        { h: 'Müşteriyle konuşma' },
        {
          table: {
            head: ['Müşteri der ki', 'Sen de ki', 'Neden'],
            rows: [
              ['"Kaçak akım rölesi durmadan atıyor, sök gitsin."', '"Röle bozuk değilse evde kaçak var. Önce hangi hatta olduğunu bulayım."', 'Röleyi sökmek, kaçağı insanın üzerinden geçirmektir'],
              ['"Toprak yoksa nötre bağla, herkes öyle yapıyor."', '"Nötr koparsa çamaşır makinenizin gövdesi 230 volt olur. Bunu yapmam."', 'Teknik gerekçeyi bir cümlede söyle, tartışmaya girme'],
              ['"Sigortayı büyüt, atmasın."', '"Sigorta kabloyu koruyor. Yeni hat çekersem hem atmaz hem kablo yanmaz."', 'Çözümü de birlikte sun'],
              ['"Sadece şu prizi değiştir."', '"Değiştiririm; ama arkasındaki damar kararmış, fotoğrafını çektim. Hattın yenilenmesi gerekir."', 'Gördüğün tehlikeyi fotoğrafla ve **yazılı** bildir'],
              ['"Projeye, belgeye ne gerek var?"', '"Güç artışı ve yeni pano dağıtım şirketine belgeyle gider; sizin de elinizde garanti olur."', 'Yetki ve başvuru işini baştan konuş'],
            ],
          },
        },
        { box: 'mistake', title: 'Eskiyi açmadan fiyat vermek', text: '"Priz değişecek, yarım saat" diye başlayan iş, kapağın arkasından kırılan bir yalıtım çıkınca günlerce sürer ve ustayla müşteri birbirine düşer. En az pano, bir banyo buatı, bir mutfak prizi ve bir oda buatını açıp gördükten, yalıtım direncini ölçtükten sonra konuş.' },
        {
          checklist: {
            id: 'konut-yenileme',
            title: 'Eski daire keşfi: çıkmadan önce',
            items: [
              'Ana şalterin değeri, sayaçtan gelen hattın kesiti ve faz sayısı yazıldı.',
              'Kaçak akım rölesi var mı, test butonuyla ve ölçü aletiyle çalışıyor mu bakıldı.',
              'En az dört nokta açıldı: pano, oda buatı, banyo ya da mutfak buatı, bir priz.',
              'Damar malzemesi (bakır/alüminyum), kesit ve yalıtım durumu not edildi.',
              'Her prizde PE olup olmadığı ölçüldü; nötr-toprak köprüsü arandı.',
              'Yalıtım direnci linye linye ölçüldü, değerler yazıldı.',
              'Duvar tipi, kırılamayacak yerler (kolon, kiriş, perde) ve su-gaz boruları işaretlendi.',
              'Müşterinin cihaz listesi ve ileride alacakları (klima, elektrikli araç) soruldu.',
              'Tehlikeli bulguların fotoğrafı çekildi, yazılı bildirildi.',
            ],
          },
        },
      ],
    },
    {
      id: 'yuk-hesabi',
      title: 'Hesap: linyelerin yük dağılımı',
      blocks: [
        { p: 'Linye yük hesabı iki soruya cevap verir: bu linyenin sigortası normal kullanımda atar mı, ve kablo bu yükü sürekli taşıyabilir mi? Konutta aydınlatma artık LED olduğu için aydınlatma linyelerinin akımı çok küçüktür; sınırlayıcı olan sorti sayısıdır. Priz ve mutfak linyelerinde ise **aynı anda** çalışabilecek cihazlar belirleyicidir. Akım şu formülle hesaplanır:' },
        { formula: 'I = P / (U · cos φ)', where: 'I: akım (A), P: toplam güç (W), U: 230 V (tek faz), cos φ: güç katsayısı (ısıtıcılarda ≈ 1, LED sürücülerde kabaca 0,9 ya da üstü).' },
        {
          example: {
            title: 'Örnek 1: aydınlatma linyesi',
            q: `A1 aydınlatma linyesine şu sortiler bağlı: ${ayd.map(([n, p]) => `${n} ${p} W`).join('; ')}. Linye 2,5 mm², sortiler 1,5 mm², sigorta 10 A. Yük, sorti sayısı ve koruma uygun mu?`,
            given: [`${ayd.length} sorti`, `cos φ ≈ ${fmt(cosA, 1)}`, 'U = 230 V'],
            steps: [
              `Toplam güç: ${ayd.map(([, p]) => p).join(' + ')} = ${aydP} W.`,
              `Akım: I = ${aydP} / (230 × ${fmt(cosA, 1)}) ≈ ${fmt(aydI, 2)} A.`,
              `Sigorta kullanım oranı: ${fmt(aydI, 2)} / 10 ≈ %${fmt(aydPct, 0)}.`,
              `Sorti sayısı ${ayd.length}; bir fazlı aydınlatma linyesinin sınırı olan 9’un altında.`,
              'Koruma: 10 A sigorta, devredeki en ince iletken olan 1,5 mm² sortiyi korur (yöntem B1’de yaklaşık 17,5 A, A1’de 14,5 A taşır). 2,5 mm² linye için pay daha da büyüktür.',
            ],
            result: `Akım ${fmt(aydI, 2)} A ile çok küçük; linye uygun. LED aydınlatmada sınırlayıcı olan akım değil, sorti sayısı ve arıza anında karanlıkta kalan alandır. Bu yüzden aydınlatmayı ikiye bölmek yine de doğru karardır.`,
          },
        },
        {
          example: {
            title: 'Örnek 2: salon priz linyesi',
            q: `Salonda ${przN} priz tek linyede (16 A, 2,5 mm²). Proje hesabında priz başına ${przProj} W alınmış. Kışın biri aynı anda ${przReal.map(([n, p]) => `${n.startsWith('TV') ? n : n.toLowerCase()} (${p} W)`).join(', ')} çalıştırıyor. Ne olur?`,
            given: [`${przN} priz × ${przProj} W hesap gücü`, 'U = 230 V, cos φ ≈ 1'],
            steps: [
              `Proje yükü: ${przN} × ${przProj} = ${przProjP} W → I = ${przProjP} / 230 ≈ ${fmt(przProjI, 1)} A. Sigorta için sorun yok.`,
              `Gerçek anlık yük: ${przReal.map(([, p]) => p).join(' + ')} = ${przRealP} W → I = ${przRealP} / 230 ≈ ${fmt(przRealI, 1)} A.`,
              `${fmt(przRealI, 1)} A > 16 A, yani yaklaşık ${fmt(przRealI / 16, 2)} × I<sub>n</sub>. TS EN 60898-1’e göre otomatik sigorta 1,13 × I<sub>n</sub>’de en az bir saat açmamalı, 1,45 × I<sub>n</sub>’de bir saat içinde açmalıdır. Bu küçük aşımda sigorta uzun süre atmayabilir; kablo, priz ve klemensler bu sürede fazladan ısınır.`,
            ],
            result: `Proje hesabı ortalama kullanım içindir; anlık en kötü durum ${fmt(przRealI, 1)} A’e çıkabilir. Sigorta küçük aşımı geç fark eder, büyük aşımda atar. Çözüm sigortayı büyütmek değil: ısıtıcı gibi büyük yükler için ayrı linye düşünmek ya da salon prizlerini iki linyeye bölmektir.`,
          },
        },
        {
          example: {
            title: 'Örnek 3: mutfak tezgâhını iki linyeye bölmek',
            q: `Sabah kahvaltısında tezgâhta aynı anda ${mut.map(([n, p]) => `${n.toLowerCase()} ${p} W`).join(', ')} çalışıyor. Tezgâh prizleri tek 16 A linyede olsa ne olur? İki linyeye nasıl bölünür?`,
            given: mut.map(([n, p]) => `${n}: ${p} W`),
            steps: [
              `Tek linye: ${mut.map(([, p]) => p).join(' + ')} = ${mutP} W → I ≈ ${fmt(mutI, 1)} A. 16 A’i belirgin aşar (≈ ${fmt(mutI / 16, 2)} × I<sub>n</sub>); sigorta dakikalar ile bir saat arasında bir sürede atar ve bu sürede linye aşırı yük altında çalışır.`,
              `İki linye: tezgâhın bir yanındaki prizler P3a, diğer yanındakiler P3b olsun. Kettle ve kahve makinesi P3a’da: ${mutA} W → ${fmt(mutAI, 1)} A. Tost makinesi P3b’de: ${mutB} W → ${fmt(mutBI, 1)} A.`,
              `İki linye de 16 A altında. P3a sınırda olduğu için müşteriye kettle ile kahve makinesini aynı tarafta kullanmamasını da söyleyebilirsin; ya da prizleri dönüşümlü (bir P3a, bir P3b) yerleştir.`,
            ],
            result: `Tek linye ${fmt(mutI, 1)} A ile yetersiz; iki linyede ${fmt(mutAI, 1)} A ve ${fmt(mutBI, 1)} A. Tezgâh prizlerini **dönüşümlü** iki linyeye bağlamak, kullanıcının cihazları nereye taktığından bağımsız olarak yükü böler.`,
          },
        },
        {
          example: {
            title: 'Örnek 4: dairenin kurulu ve eşzamanlı gücü',
            q: 'Tipik bir 3+1 dairenin linyeleri ve her birinin hesap gücü aşağıda. Toplam kurulu güç ve eşzamanlı güç nedir; kurulu güç neden doğrudan ana sigortayı belirlemez?',
            given: daire.map(([n, p]) => `${n}: ${p} W`),
            steps: [
              `Kurulu güç: ${daire.map(([, p]) => p).join(' + ')} = ${daireP} W ≈ ${fmt(daireK, 1)} kW.`,
              'Bütün linyeler aynı anda tam yükte çalışmaz: fırın, çamaşır makinesi ve klima aynı anda çalışabilir ama bütün prizler dolu olmaz. Bu yüzden kurulu güç **eşzamanlılık katsayısıyla** çarpılır.',
              `Yönetmeliğin 57. maddesi: ilk 8 kW’ın %60’ı, kalanın %40’ı → 0,6 × 8 + 0,4 × (${fmt(daireK, 1)} − 8) = ${fmt(4.8, 1)} + ${fmt(0.4 * (daireK - 8), 2)} = ${fmt(daireT, 2)} kW.`,
              `Tek fazda akım: ${fmt(daireT * 1000, 0)} / 230 ≈ ${fmt(daireI, 1)} A.`,
            ],
            result: `Kurulu güç ≈ ${fmt(daireK, 1)} kW, eşzamanlı (talep) güç ≈ ${fmt(daireT, 2)} kW, tek fazda ≈ ${fmt(daireI, 1)} A. Ana sigorta bu akımın üstündeki standart değerdir; seçimi için bkz. **Dağıtım panosu** bölümü.`,
          },
        },
        { h: 'Birden çok daire: kolon ve bina yükü' },
        { p: 'Bir apartmanda bütün daireler aynı anda en yüksek yükünü çekmez; daire sayısı arttıkça eşzamanlılık düşer. Elektrik İç Tesisleri Yönetmeliği’nin 57. maddesindeki katsayılar **toplam kurulu güce** uygulanır:' },
        {
          table: {
            head: ['Daire sayısı', 'Eşzamanlılık', `Her daire ${fmt(daireK, 1)} kW ise en kalabalık durumda`],
            rows: EZ_BINA.map(([a, b, y]) => [`${a}–${b}`, `%${y}`, `${b} × ${fmt(daireK, 1)} × ${fmt(y / 100, 2)} = ${fmt((b * daireK * y) / 100, 1)} kW`]),
          },
        },
        { p: `Örnek: ${binaN} daireli binada toplam kurulu güç ${binaN} × ${fmt(daireK, 1)} = ${fmt(binaK, 0)} kW, eşzamanlı güç ${fmt(binaK, 0)} × ${fmt(ezBina(binaN) / 100, 2)} = ${fmt(binaT, 1)} kW, üç fazda dengeli dağılımla ≈ ${fmt(binaI, 0)} A eder (cos φ ≈ 1). Asansör, hidrofor, merdiven aydınlatması gibi **ortak yükler ayrıca eklenir**. Daire başına en az alınacak eşzamanlı güç ve 40’tan çok daire için yürürlükteki metne bak. Bina kolon hesabı proje işidir; sen sahada projedeki kesit ve şalterin takıldığını doğrularsın.` },
        { h: 'Gerilim düşümü: %1,5’i kim harcıyor?' },
        { p: 'Yönetmelik, yapı bağlantı kutusu ile tüketim aracı arasındaki gerilim düşümünü aydınlatma ve priz devrelerinde **%1,5**, motor devrelerinde **%3** ile sınırlar. TS HD 60364-5-52’nin bilgi eki daha geniştir (aydınlatma %3, diğer %5), ama Türkiye’de projeyi bağlayan yönetmeliktir. Dikkat: %1,5 yalnız linyenin değil, **bina girişinden prize kadar bütün yolun** payıdır. Sayaçtan panoya gelen hat ince ve uzunsa linyeye pay kalmaz.' },
        { formula: 'e% = 200 · L · P / (κ · A · U²)', where: `L: tek yön uzunluk (m), P: güç (W), κ: bakır için ≈ ${KAPPA} m/(Ω·mm²), A: kesit (mm²), U: 230 V. Tek faz, cos φ ≈ 1.` },
        {
          example: {
            title: 'Örnek 5: fırın linyesinde gerilim düşümü bütçesi',
            q: `Bina girişindeki yapı bağlantı kutusundan daire panosuna hat ${gd.Lg} m, 10 mm² ve ${fmt(daireT, 2)} kW taşıyor. Panodan fırına ${gd.Lf} m, 2,5 mm², ${gd.Pf} W. Toplam %1,5’i aşıyor mu? Aşıyorsa nereyi büyütürsün?`,
            given: ['Tek faz 230 V, bakır', `L₁ = ${gd.Lg} m, L₂ = ${gd.Lf} m`],
            steps: [
              `Pano öncesi: 200 × ${gd.Lg} × ${fmt(daireT * 1000, 0)} / (${KAPPA} × 10 × 230²) = %${fmt(gd.g10, 2)}.`,
              `Fırın linyesi: 200 × ${gd.Lf} × ${gd.Pf} / (${KAPPA} × 2,5 × 230²) = %${fmt(gd.f25, 2)}.`,
              `Toplam %${fmt(gd.a, 2)} > %1,5: kesitler akımı taşır ama gerilim düşümü sınırı aşılır.`,
              `Seçenek 1: fırın linyesi 4 mm² → %${fmt(gd.f4, 2)}; toplam %${fmt(gd.b, 2)}. Seçenek 2: pano öncesi hat 16 mm² → %${fmt(gd.g16, 2)}; toplam %${fmt(gd.c, 2)}, sınırda.`,
            ],
            result: `Tek uzun linye için 4 mm² (%${fmt(gd.b, 2)}) ucuz ve rahat çözümdür. Uzun linye çoksa pano öncesi hattı büyütmek hepsine birden pay açar. Kesiti yalnız akıma göre seçme; uzun yolda gerilim düşümü belirler.`,
          },
        },
        {
          calc: {
            title: 'Gerilim düşümü bütçesi (tek faz, bakır)',
            inputs: [
              { k: 'l1', label: 'Bina girişinden panoya', v: gd.Lg, unit: 'm' },
              { k: 'p1', label: 'Dairenin eşzamanlı gücü', v: Math.round(daireT * 1000), unit: 'W' },
              { k: 'a1', label: 'Pano öncesi kesit', v: 10, options: [[6, '6 mm²'], [10, '10 mm²'], [16, '16 mm²'], [25, '25 mm²']] },
              { k: 'l2', label: 'Panodan cihaza', v: gd.Lf, unit: 'm' },
              { k: 'p2', label: 'Linyedeki güç', v: gd.Pf, unit: 'W' },
              { k: 'a2', label: 'Linye kesiti', v: 2.5, options: [[2.5, '2,5 mm²'], [4, '4 mm²'], [6, '6 mm²'], [10, '10 mm²']] },
              { k: 's', label: 'Sınır', v: 1.5, options: [[1.5, 'Aydınlatma ve priz: %1,5'], [3, 'Motor: %3']] },
            ],
            out: (v) => {
              const n = ['l1', 'p1', 'a1', 'l2', 'p2', 'a2', 's'].map((q) => Number(v[q]));
              if (n.some((x) => !Number.isFinite(x) || x < 0) || !(n[2] > 0) || !(n[5] > 0)) return 'Uzunluk ve güçler 0 ya da daha büyük olmalı.';
              const e1 = dv(n[0], n[1], n[2]);
              const e2 = dv(n[3], n[4], n[5]);
              const t = e1 + e2;
              const L2 = n[4] > 0 && n[6] > e1 ? ((n[6] - e1) * KAPPA * n[5] * U * U) / (200 * n[4]) : null;
              return `Pano öncesi %${fmt(e1, 2)} + linye %${fmt(e2, 2)} = **%${fmt(t, 2)}** → ${t <= n[6] ? 'sınırın altında' : '**sınır aşıldı**, kesiti büyüt ya da yolu kısalt'}.${L2 === null ? (n[6] <= e1 ? ' Pano öncesi hat payın tamamını tüketmiş.' : '') : ` Bu kesitle linye en çok ≈ ${fmt(L2, 0)} m olabilir.`}`;
            },
          },
        },
        { h: 'Linye kontrolü' },
        {
          calc: {
            title: 'Linye yük kontrolü',
            inputs: [
              { k: 'p', label: 'Aynı anda çalışan toplam güç', v: 3000, unit: 'W' },
              { k: 'cos', label: 'Güç katsayısı', v: 1, unit: '' },
              { k: 'ia', label: 'Sigorta', v: 16, options: [[6, '6 A'], [10, '10 A'], [16, '16 A'], [20, '20 A'], [25, '25 A'], [32, '32 A']] },
            ],
            out: (v) => {
              const p = Number(v.p);
              const c = Number(v.cos);
              const ia = Number(v.ia);
              if (!(p > 0) || !(c > 0) || c > 1 || !(ia > 0)) return 'Güç 0’dan büyük, güç katsayısı 0 ile 1 arasında olmalı.';
              const i = p / (230 * c);
              const r = (i / ia) * 100;
              const verdict = r <= 80 ? 'Uygun: sigorta rahat.' : r <= 100 ? 'Sınırda: sürekli yük için yeni linye düşün.' : 'Aşırı yük: küçük aşımda sigorta uzun süre atmayabilir, büyük aşımda atar. Yükü böl, sigortayı büyütme.';
              return `Akım ≈ **${fmt(i, 1)} A**, sigortanın %${fmt(r, 0)}’i. ${verdict}`;
            },
          },
        },
        {
          calc: {
            title: 'Daire ve bina eşzamanlı gücü (yönetmelik katsayılarıyla)',
            inputs: [
              { k: 'pk', label: 'Bir dairenin kurulu gücü', v: daireK, unit: 'kW' },
              { k: 'n', label: 'Daire sayısı', v: 1, unit: '' },
            ],
            out: (v) => {
              const pk = Number(v.pk);
              const n = Math.round(Number(v.n));
              if (!(pk > 0) || !(n >= 1)) return 'Kurulu güç 0’dan büyük, daire sayısı en az 1 olmalı.';
              const t1 = ez(pk);
              const bir = `Bir daire: **${fmt(t1, 2)} kW** (tek fazda ≈ ${fmt((t1 * 1000) / U, 1)} A).`;
              if (n === 1) return bir;
              if (n === 2) return `${bir} İki daire için çizelgede katsayı yok; iki dairenin eşzamanlı gücünü topla: ${fmt(2 * t1, 2)} kW.`;
              const y = ezBina(n);
              if (!y) return `${bir} 40’tan çok daire için katsayıyı yürürlükteki yönetmelik çizelgesinden al.`;
              const T = (n * pk * y) / 100;
              return `${bir}\n${n} daire: ${n} × ${fmt(pk, 1)} × %${y} = **${fmt(T, 1)} kW**, üç fazda ≈ ${fmt((T * 1000) / (Math.sqrt(3) * 400), 0)} A (ortak yükler hariç).`;
            },
          },
        },
        { box: 'note', title: 'Sürekli yük payı', text: 'Saatlerce aralıksız çalışan yüklerde (klima, ısıtıcı, elektrikli araç şarjı) linyeyi sigorta değerinin tamamına kadar yükleme; yaygın bir uygulama sürekli yükü sigorta değerinin yaklaşık %80’inde tutmaktır. Bağlantılar ve kablo daha serin çalışır, yaşlanma azalır.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'İş sırası: keşif → proje → kaba tesisat (boru, buat, kutu) → sıva → kablo çekme → boya → ince tesisat → pano → test → teslim. Her adımın sonunda kontrol ve fotoğraf.',
            'Linye: panodan son armatür/prizin buatına kadar giden hat; sorti: buattan kullanma noktasına giden kısım. Bir fazlı linyede en çok 9 aydınlatma ya da 7 priz sortisi; konutta en az iki aydınlatma linyesi.',
            'Aydınlatma linyesi 2,5 mm², sortisi 1,5 mm², sigortası 10 A; priz linyesi ve sortisi 2,5 mm² / 16 A. Fırın, bulaşık, çamaşır, kurutma makinesi, klima ve kombi ayrı linye.',
            'Borular yalnız tesisat şeritlerinde (tavandan ve döşemeden 15–45 cm, tezgâh duvarında 100–130 cm, kapı/pencere/köşeden 10–30 cm) yatay ve dikey gider.',
            'Yükseklikler bitmiş döşemeden kutu merkezine: anahtar 105–110 cm, priz 30–40 cm, tezgâh üstü 110–120 cm.',
            `Boru doluluğu yaklaşık %${fill * 100}’ı geçmesin; iki buat arasında en çok iki 90° büküm.`,
            'Kablolar birlikte, kayganlaştırıcı jelle, zorlamadan çekilir; buatta 10–15 cm pay bırakılır, uçlar etiketlenir.',
            'Ekler klemensle yapılır; her linyenin nötrü ayrı; anahtar fazı keser; PE hiçbir yerde boşta kalmaz.',
            'Pano antrede, giriş kapısına yakın, kuru ve erişilir yerde; banyo, WC ve mutfak tezgâhı üstünde olmaz.',
            'Eşzamanlı güç: bir dairede ilk 8 kW’ın %60’ı + kalanın %40’ı. Gerilim düşümü bina girişinden prize kadar en çok %1,5.',
            'Eski dairede önce teşhis: toprak, yalıtım, kesit, kaçak akım rölesi. Tehlikeli olanı pazarlıksız gider, gerisini sıraya koy.',
            'Linye yükünde anlık en kötü durumu düşün; sigortayı büyütmek yerine yükü böl.',
          ],
        },
        {
          check: [
            { q: 'Kablolar neden genellikle sıvadan sonra çekilir?', a: 'Sıva sırasında mastar ve aletler kabloyu zedelemesin, tıkalı borular sıvadan önce kılavuzla bulunup açılabilsin diye. Kaba tesisatta borulara yalnız çekme teli konur.' },
            { q: 'Bir aydınlatma linyesinde akım çok küçük olsa da sorti sayısını neden sınırlarsın?', a: 'Bir arızada (kısa devre, kaçak) sigorta ya da RCD attığında karanlıkta kalan alan küçük kalsın ve arıza aranırken incelenecek nokta az olsun diye.' },
            { q: 'Duvarda bir prizden yukarıdaki buata giden boruyu nasıl döşersin?', a: 'Dikey şeritte (kapı/pencere kenarından ya da köşeden 10–30 cm) dikey olarak, sonra üst şeritte yatay. Çapraz döşenmez.' },
            { q: 'Kaba tesisatta prizleri kutu merkezi 35 cm’ye koydun, ama şap ve parke henüz yok ve toplam 7 cm kalınlık gelecek. Ne olur?', a: 'Bitmiş döşemeden ölçülünce prizler 28 cm’de kalır. Kaba tesisatta yükseklikler bitmiş döşeme kotuna göre, kaplama kalınlığı eklenerek verilmelidir.' },
            { q: '20 mm boruya kaç adet 2,5 mm² H07V-U damar koyabilirsin (yaklaşık %40 doluluk)?', a: `Tabloya göre yaklaşık ${nFit(14.1, 3.6)} damar. Kendi malzemenin iç ve dış çapını kontrol et.` },
            { q: 'Buatta iki linyenin nötrünü aynı klemense bağlamak neden hatadır?', a: 'Bir linyenin akımı diğerinin nötründen döner; RCD’ler dengesizlik görür ve sebepsiz atar. Ayrıca sigortası indirilen linyede nötr başka devrenin akımını taşımaya devam eder.' },
            { q: 'Aydınlatma linyesi 2,5 mm² iken neden 16 A değil 10 A sigorta takıyorsun?', a: 'Devrenin sortileri (anahtar inişi, lamba ucu) 1,5 mm²’dir. Sigorta devredeki en ince iletkeni korumalıdır.' },
            { q: 'Kettle (2200 W) ve tost makinesi (1800 W) aynı 16 A linyede çalışırsa akım yaklaşık ne olur?', a: `4000 / 230 ≈ ${fmt(4000 / 230, 1)} A; 16 A’i biraz aşar. Bu küçük aşımda sigorta uzun süre atmayabilir ama kablo ve priz zorlanır. Tezgâh prizleri iki linyeye bölünmeli.` },
            { q: 'Kablo çekerken neden yağ ya da sabun kullanmazsın?', a: 'Yalıtımı bozabilir ve boruda kalıp kirlenir; kablo çekme için yapılmış kayganlaştırıcı jel kullanılır.' },
          ],
        },
      ],
    },
  ],
  quiz: [
    soru(1, 'Bir aydınlatma devresinde panodan son buata kadar giden hat ile buattan lambaya giden hat bakırda en az hangi kesitlerde olmalı?', 'Linye 2,5 mm², sorti 1,5 mm²', ['Linye 1,5 mm², sorti 1,5 mm²', 'Linye 1,5 mm², sorti 2,5 mm²', 'Linye 4 mm², sorti 2,5 mm²'], 'Elektrik İç Tesisleri Yönetmeliği aydınlatma linyesini en az 2,5 mm², aydınlatma sortisini en az 1,5 mm² ister. Bütün devreyi 1,5 mm² çekmek en sık yapılan yanlıştır.'),
    soru(2, 'Linyesi 2,5 mm², sortileri 1,5 mm² olan bir aydınlatma devresinde sigortayı hangi iletkene göre seçersin?', '1,5 mm² sortiye göre: 10 A', ['2,5 mm² linyeye göre: 20 A', 'En büyük lambanın gücüne göre: 6 A', 'İki kesitin ortalamasına göre: 16 A'], 'Sigorta devredeki en ince iletkeni de korumalıdır. 2,5 mm²’ye bakıp büyük sigorta takarsan 1,5 mm² sorti korumasız kalır.'),
    soru(0, 'Bir fazlı bir aydınlatma linyesine 11 lamba sortisi bağlanmak isteniyor. Ne yaparsın?', 'İki linyeye bölerim; bir linyenin sınırı 9 sortidir', ['LED oldukları için akım küçük, tek linyede bırakırım', 'Sigortayı 16 A yapıp tek linyede bırakırım', 'Kesiti 4 mm² yapıp tek linyede bırakırım'], 'Yönetmeliğin 52. maddesi sorti sayısını sınırlar: aydınlatmada 9, prizde 7. Amaç akım değil, arızada karanlıkta kalan alanı küçük tutmaktır.'),
    soru(3, `Kurulu gücü ${fmt(daireK, 1)} kW olan bir dairenin eşzamanlı gücü yaklaşık kaç kW’tır?`, `${fmt(daireT, 2)} kW`, [`${fmt(daireK * 0.6, 2)} kW`, `${fmt(daireK * 0.4, 2)} kW`, `${fmt(8 * 0.4 + (daireK - 8) * 0.6, 2)} kW`], `İlk 8 kW’ın %60’ı ile kalanın %40’ı toplanır: 4,8 + ${fmt(0.4 * (daireK - 8), 2)}. Tamamına %60 ya da %40 uygulamak, iki oranı yer değiştirmek tipik hatalardır.`),
    soru(1, `Her biri ${fmt(daireK, 1)} kW kurulu güçte ${binaN} daireli bir binada, 6–10 daire katsayısı %43 ile eşzamanlı güç (ortak yükler hariç) kaç kW’tır?`, `${fmt(binaT, 1)} kW`, [`${fmt(daireK * 0.43, 1)} kW`, `${fmt(binaN * daireT, 1)} kW`, `${fmt(binaK, 1)} kW`], `Katsayı toplam kurulu güce uygulanır: ${binaN} × ${fmt(daireK, 1)} × 0,43. Tek dairenin eşzamanlı gücünü daire sayısıyla çarpmak, daireler arası farkı hesaba katmaz.`),
    soru(2, 'Müşteri panoyu "göze batmasın" diye banyo duvarına, ayna dolabının içine istiyor. Ne dersin?', 'Olmaz; girişe yakın, kuru ve erişilir yere, antreye alalım', ['Kapaklı pano takarsak banyoda da olur', 'Dolabın kapağı kilitlenmezse sakıncası yok', 'Kaçak akım rölesi varsa yeri fark etmez'], 'Yönetmeliğin 51. maddesi dağıtım tablosunu girişe yakın, kuru ve erişilir yere ister; banyo ve WC uygun değildir. Kapak ya da röle yer kuralını değiştirmez.'),
    soru(0, `20 mm spiral boruya (iç çap ${fmt(ducts[1][1], 1)} mm) %40 doluluk kuralıyla dış çapı ${fmt(cables[1][1], 1)} mm olan 2,5 mm² damardan en çok kaç tane girer?`, `${nFit(ducts[1][1], cables[1][1])}`, [`${Math.floor(ducts[1][1] ** 2 / cables[1][1] ** 2)}`, `${nFit(ducts[1][1], cables[0][1])}`, `${nFit(ducts[0][1], cables[1][1])}`], `Alanlar oranı: 0,4 × ${fmt(ducts[1][1], 1)}² / ${fmt(cables[1][1], 1)}² = ${fmt((fill * ducts[1][1] ** 2) / cables[1][1] ** 2, 1)} → aşağı yuvarlanır. Doluluk payını unutursan boruyu tamamen doldurmuş olursun; o borudan kablo çekilmez.`),
    soru(3, `Tezgâhta 2200 W su ısıtıcısı ile 1800 W tost makinesi aynı 16 A linyede çalışıyor. Akım yaklaşık kaç amperdir ve ne beklersin?`, `${fmt(4000 / 230, 1)} A; sigorta uzun süre atmayabilir, hat fazla ısınır`, [`${fmt(4000 / 400, 1)} A; sorun yok`, `${fmt(4000 / (Math.sqrt(3) * 400), 1)} A; sorun yok`, `${fmt(4000 / 230, 1)} A; sigorta hemen atar`], 'Tek fazda I = P / 230. Otomatik sigorta küçük aşımı (1,13 katın altı) bir saatten uzun süre taşıyabilir; bu yüzden tezgâh prizleri iki linyeye bölünür. 400 V ile bölmek üç faz hesabıdır.'),
    soru(1, `Panodan fırına ${gd.Lf} m, 2,5 mm² bakır hat; güç ${gd.Pf} W, 230 V. Linyedeki gerilim düşümü yaklaşık yüzde kaçtır? (κ = 56)`, `%${fmt(gd.f25, 2)}`, [`%${fmt(gd.f25 / 2, 2)}`, `%${fmt(gd.f25 * 2, 2)}`, `%${fmt((200 * gd.Lf * gd.Pf) / (KAPPA * 2.5 * 400 * 400), 2)}`], 'e% = 200·L·P / (κ·A·U²). Yarısını bulan yalnız gidişi hesaplamıştır; en küçük değeri bulan 230 yerine 400 V kullanmıştır.'),
    soru(2, 'Konutta priz devresi için yönetmelikteki %1,5 gerilim düşümü sınırı hangi yolun tamamı içindir?', 'Yapı bağlantı kutusundan prize takılan cihaza kadar', ['Yalnız linye sigortasından ilk prize kadar', 'Trafo merkezinden sayaca kadar', 'Yalnız son buattan prize kadar'], 'Sayaç–pano hattı da bu paydan harcar. Linyeyi tek başına hesaplayıp "uygun" demek, uzun ve ince pano öncesi hatta yanıltır.'),
    soru(0, 'Kablo demeti borunun ortasında sertleşti, çektikçe bırakıp yeniden tutuyor. En doğru hareket hangisi?', 'Durur, demeti geri alıp yalıtımı incelerim', ['İki kişi birden çekerek geçiririm', 'Boruya biraz sıvı deterjan dökerim', 'Damarları teker teker çekmeye geçerim'], 'Tutup bırakma yalıtımın sıyrıldığının işareti olabilir. Zorlamak hasarı boruda gizler; deterjan yalıtımı bozar; tek tek çekmek öncekileri keser.'),
    soru(3, 'Eski bir dairede prizin toprak ucunun kısa bir telle nötre bağlandığını gördün. Bu neden tehlikelidir?', 'Nötr koparsa cihazın metal gövdesi faz gerilimine çıkar', ['Sigorta sürekli atar, buzdolabı bozulur', 'Priz fazla akım çeker, fatura artar', 'Lambalar titrer, ömrü kısalır'], 'Gövde nötre bağlı olduğundan nötr kopunca gerilim cihazın iç devresinden gövdeye taşınır. Köprü kaldırılır, devre PE’li yenilenir.'),
    soru(1, 'Aynı eski dairede damarlar gümüş renkli ve yumuşak çıktı. Yeni prizi nasıl bağlarsın?', 'Al/Cu klemensle kısa bir bakır uca geçer, prize bakırı bağlarım', ['Alüminyumu prizin klemensine iyice sıkarım', 'Alüminyum ile bakırı büküp bantlarım', 'Ucunu lehimleyip prize takarım'], 'Alüminyum oksitlenir ve vida altında akar; priz klemensi bakır içindir. Al/Cu klemens, temiz yüzey ve oksit önleyici macun şarttır; kalıcı çözüm hattı bakırla yenilemektir.'),
    soru(2, 'Alçıpan duvara anahtar kasası takacaksın. Hangisi doğru?', 'Kulaklı alçıpan kasası takar, kabloyu profilden korurum', ['Sıva altı kasayı alçıyla doldurup yapıştırırım', 'Kasasız, anahtarı plakaya vidalarım', 'Kasayı tek vidayla profile asarım'], 'Alçı panelde kasa, plakayı arkadan sıkan kulaklarla tutar. Sıva kasasını tutacak kütle yoktur; keskin sac profil de kablo yalıtımını keser.'),
    soru(0, 'Aydınlatmayı A1 ve A2 diye iki linyeye böldün, panoda iki tane 30 mA RCD var. En iyi yerleşim hangisi?', 'A1’i RCD 1’e, A2’yi RCD 2’ye bağlamak', ['İkisini de RCD 1’e bağlamak', 'İkisini de RCD’siz bırakmak', 'İkisinin nötrünü ortak baraya almak'], 'Bir RCD atınca evin bir bölümü aydınlık kalsın diye aydınlatma iki gruba dağıtılır. Nötrleri birleştirmek iki röleyi de sebepsiz attırır.'),
    soru(3, 'Kaba tesisatta priz kutusunun merkezini 35 cm’ye koydun; üstüne 7 cm şap ve parke gelecek. Bitmiş zeminden yükseklik ne olur, ne yapmalıydın?', '28 cm; kaplama kalınlığını ekleyip 42 cm’ye koymalıydım', ['42 cm; kaplamayı düşüp 28 cm’ye koymalıydım', '35 cm; yükseklik ham döşemeden ölçülür', '28 cm; süpürgelik kadar aşağı koymalıydım'], 'Yükseklikler bitmiş döşemeden ölçülür. Ham döşemede çalışırken gelecek kaplama kalınlığı eklenir.'),
  ],
};
