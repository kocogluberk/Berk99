// Elektrikçinin El Kitabı — Konut iç tesisatı: projeden teslime
import { svg, wire, text, small, lamp, socket, box, arrow } from './draw.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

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
  ['Koridor', 15],
  ['Balkon aplik', 10],
];
const aydP = sum(ayd);
const aydI = aydP / (U * cosA);
const aydPct = (aydI / 10) * 100;

// Örnek 2: salon priz linyesi
const przN = 6;
const przProj = 300; // projede priz başına hesap gücü (yaygın kabul)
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
  ['A2 aydınlatma (odalar, banyo, koridor)', 250],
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
  `${zone(20, hy(270 - 15), 410, 30 * k)}${zone(20, hy(45), 410, 30 * k)}${zone(20, hy(120), 410, 30 * k)}
  ${zone(27, 20, 15 * k + 4, 200)}${zone(408, 20, 15 * k + 4, 200)}${zone(58, 20, 15, 200)}${zone(154, 20, 15, 200)}${zone(248, 20, 15, 200)}${zone(377, 20, 15, 200)}
  <rect class="sk-s" x="20" y="20" width="410" height="200"/>
  <rect class="sk-s" x="80" y="${hy(210)}" width="67" height="${210 * k}"/>${small(113, hy(110), 'kapı')}
  <rect class="sk-s" x="270" y="${hy(220)}" width="100" height="${90 * k}"/>${small(320, hy(172), 'pencere')}
  <path class="sk-s hb-dash" d="M162 ${hy(240)} V${hy(105)} M162 ${hy(240)} H384 V${hy(30)} M162 ${hy(240)} V24"/>
  <circle class="sk-s" cx="162" cy="${hy(240)}" r="5"/>${small(172, hy(240) + 14, 'buat', 'start')}
  <rect class="sk-s" x="158" y="${hy(105) - 4}" width="8" height="8"/>${small(172, hy(105) + 3, 'anahtar 105 cm', 'start')}
  <circle class="sk-s" cx="384" cy="${hy(30)}" r="5"/>${small(376, hy(30) + 3, 'priz 30 cm', 'end')}
  <circle class="sk-s" cx="320" cy="${hy(110)}" r="5"/>${small(320, hy(110) + 18, 'tezgâh üstü 110 cm')}
  <path class="sk-s hb-dash" d="M325 ${hy(110)} H384"/>
  <path class="sk-a" d="M190 ${hy(50)} L240 ${hy(95)}"/>${text(214, hy(42), 'çapraz: yapma', 'start', 'sk-al')}
  ${small(166, 30, '↑ tavana', 'start')}
  ${small(436, hy(255) + 3, 'üst şerit', 'start')}${small(436, hy(255) + 14, '15–45 cm', 'start')}
  ${small(436, hy(105) + 3, 'orta şerit', 'start')}${small(436, hy(105) + 14, '90–120 cm', 'start')}
  ${small(436, hy(30) + 3, 'alt şerit', 'start')}${small(436, hy(30) + 14, '15–45 cm', 'start')}
  ${small(225, 236, 'dikey şeritler: kapı/pencere kenarından ve köşeden 10–30 cm')}`,
  500,
  244,
);

// 4) Dairenin linye ağacı
const tree = [
  ['B10', 'A1 aydınlatma: salon, antre, mutfak'],
  ['B10', 'A2 aydınlatma: odalar, banyo, koridor'],
  ['B16', 'P1 priz: salon'],
  ['B16', 'P2 priz: yatak odaları'],
  ['B16', 'P3 priz: mutfak tezgâhı'],
  ['B16', 'F fırın (ayrı hat)'],
  ['B16', 'BM bulaşık makinesi'],
  ['B16', 'ÇM çamaşır makinesi'],
  ['B16', 'BP banyo prizi'],
  ['B16', 'K klima'],
  ['B10', 'KB kombi'],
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
        { p: 'Projede plan üzerine sortiler (lamba, anahtar, priz noktaları), linyeler, buatlar ve pano işlenir; tek hat şeması ve yük hesabı yapılır. Türkiye’de iç tesisat projesinin hazırlanması, onayı ve kimin imzalayacağı **Elektrik İç Tesisleri Proje Hazırlama Yönetmeliği** ile düzenlenir; yetki sınırlarını ve güncel kuralları yürürlükteki yönetmelikten kontrol et. Projesi olan bir binada çalışıyorsan önce projeyi oku (sonraki kısım), sahadaki duruma uymayan yerleri not et ve proje müellifiyle konuş.' },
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
              ['Linye çizgisi + eğik çizgiler', 'Hat ve iletken sayısı', 'Yanında kesit yazar, ör. 3×2,5 mm²'],
            ],
          },
        },
        { h: 'Linye ve sorti' },
        { p: '**Linye**, panodaki bir sigortadan çıkıp bir grup sortiyi besleyen hattır: "salon priz linyesi", "aydınlatma 1 linyesi" gibi. Her linyenin kendi sigortası, kendi nötrü ve PE’si vardır. **Sorti** ise linyeden ayrılıp bir kullanma noktasına (lamba, priz, cihaz) giden kısımdır; buattan lambaya ya da prize giden hat parçası ve o noktanın kendisi. Proje hesabında ve keşif-metrajda iş "sorti" sayısıyla ölçülür: "bu dairede 28 lamba sortisi, 35 priz sortisi var" denir.' },
        { p: 'Projede linyeler genellikle numara ya da harfle işaretlenir (A1, A2, P1…) ve her sortinin yanına hangi linyeye bağlı olduğu yazılır. Sahada en sık hata, bir sortiyi "yakındaki buata" bağlayıp başka bir linyeye taşımaktır; böylece proje ile tesisat birbirinden kopar ve pano şeması yanlış olur. Bir sortiyi başka linyeye taşımak zorundaysan projeye işle.' },
        {
          list: [
            '**Aydınlatma linyesinde** sorti sayısını sınırlı tut: yaygın proje alışkanlığı, bir aydınlatma linyesinde 9 sortiyi, bir priz linyesinde 7 prizi geçmemektir. Bu sayılar akımdan çok, arıza anında karanlıkta kalan alanı ve arıza arama kolaylığını sınırlar. Yasal sınırlar için yürürlükteki yönetmeliğin güncel sürümünü kontrol et.',
            'Aydınlatma ve prizleri **aynı odada farklı linyelerden** beslemek iyi bir uygulamadır: priz devresi atınca oda karanlıkta kalmaz.',
            'Proje hesabında priz başına bir **hesap gücü** kabul edilir; birçok projede normal priz için 300 W civarı alınır. Bu, aynı anda her prizin dolu olmayacağını hesaba katan bir ortalamadır.',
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
        { fig: figTree, caption: 'Tipik bir 3+1 dairenin linye ağacı. Aydınlatma 10 A, prizler ve büyük cihazlar 16 A sigortalıdır. Linyeler iki kaçak akım rölesi (RCD) grubuna bölünmüştür; bir RCD atınca dairenin tamamı karanlıkta kalmaz. Pano iç düzeni için bkz. **Dağıtım panosu**.' },
        { h: 'Linye grupları' },
        {
          list: [
            '**Aydınlatma:** en az iki linye (ör. gündüz yaşam alanları ve gece alanları). Kesit 1,5 mm², sigorta 10 A yaygındır.',
            '**Priz:** salon, yatak odaları ve diğer alanlar için ayrı linyeler. Kesit 2,5 mm², sigorta 16 A.',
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
              ['A1 aydınlatma (salon, antre, mutfak)', '10 A', '1,5 mm²', '6–9 sorti', 'Avize için 3 damar + PE'],
              ['A2 aydınlatma (odalar, banyo, koridor, balkon)', '10 A', '1,5 mm²', '6–9 sorti', 'Banyo armatürü IP koruma'],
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
              ['Kombi', '10 A', '1,5–2,5 mm²', '1 sorti', 'Ayrı linye'],
            ],
          },
        },
        { p: 'Tablodaki kesitler, bakır iletkenin duvarda boru içinde döşendiği durum içindir. TS HD 60364-5-52 (IEC 60364-5-52) tablolarına göre 30 °C ortam sıcaklığında, **döşeme yöntemi B1** (duvar üstünde ya da sıva altında boru içinde tek damarlı iletkenler), iki yüklü iletkenle PVC yalıtımlı bakırın akım taşıma kapasitesi yaklaşık 1,5 mm² için 17,5 A, 2,5 mm² için 24 A’dir. Isı yalıtımlı duvar içinde (**yöntem A1**) bu değerler yaklaşık 14,5 A ve 19,5 A’e düşer. 10 A ve 16 A sigortalar iki durumda da kesitleri korur. Boruda çok sayıda linye birlikte gidiyorsa gruplama düzeltme katsayısı uygulanır; bkz. **Kablolar ve kesit seçimi**.' },
        { box: 'warn', title: 'Sigortayı büyütme', text: 'Atan 16 A sigortanın yerine 20 ya da 25 A takmak, kabloyu korumasız bırakmaktır. Sigorta, **kabloyu** korumak için seçilir; 2,5 mm² kablo 25 A’i sürekli taşıyamaz, ısınır ve yalıtımı yaşlanır, en kötü durumda yangın çıkar. Sigorta sık atıyorsa yükü böl ya da yeni linye çek.' },
        { box: 'mistake', title: 'Bulaşık ve çamaşır makinesini tek linyeye bağlamak', text: 'İki makine de suyu ısıtırken 2 kW’ın üzerinde çeker. Aynı anda ısıtmaya geçtiklerinde 16 A sigorta atar ve "makine bozuk" diye servis çağrılır. Her ısıtıcılı cihaz kendi linyesinde olmalı.' },
      ],
    },
    {
      id: 'boru-buat',
      title: 'Boru ve buat yerleşimi',
      blocks: [
        { p: 'Sıva altındaki boru, yıllarca görünmeden kalır. Biri resim asmak için matkap kullandığında ya da mutfak dolabı vidalarken matkabın kabloya denk gelmemesi, boruların **tahmin edilebilir yerlerden** geçmesine bağlıdır. Avrupa’da yaygın olan (ör. DIN 18015-3 kaynaklı) uygulamada borular yalnız belirli yatay ve dikey **tesisat bölgelerinden** geçirilir; Türkiye’de de iyi ustalar bu düzeni kullanır.' },
        { fig: figWall, caption: 'Duvar cephesinde tesisat bölgeleri (taralı şeritler). Yatay şeritler: tavandan 15–45 cm aşağıda (üst), döşemeden 15–45 cm yukarıda (alt) ve tezgâh bulunan duvarlarda 90–120 cm arası (orta). Dikey şeritler: kapı ve pencere kenarlarından ve köşelerden 10–30 cm uzakta. Borular yalnız şeritlerde, yatay ya da dikey gider; çapraz boru yapılmaz.' },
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
            'Konutta yaygın seçim: aydınlatma sortileri için 16 mm, priz linyeleri ve vavien hatları için 20 mm, buatlar arası ana güzergâh ve pano çıkışları için 25 mm.',
            'Aynı boruda farklı linyelerin iletkenleri gidebilir, ama gruplama nedeniyle akım kapasitesi düşer; ayrıca aynı boruya zayıf akım (data, TV, interkom) kablosu konmaz, ayrı boru kullanılır.',
            'Bükümler: iki buat ya da kutu arasında **en çok iki 90° büküm** yaygın kuraldır; fazlası için ara buat koy. Spiral borunun bükülme yarıçapı çapının birkaç katı olmalı, boru kırılarak bükülmemeli.',
          ],
        },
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
              ['Dağıtım panosu', 'Orta noktası yaklaşık 150–160 cm', 'Bkz. **Dağıtım panosu**'],
            ],
          },
        },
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
        { p: 'Sıva kuruyup borular temizlendikten sonra kablolar çekilir. Konutta borular içinde genellikle tek damarlı **H07V-U** (som, tek telli) iletken kullanılır; aydınlatma için 1,5 mm², priz ve cihazlar için 2,5 mm². Esnek bağlantı gereken yerlerde (pano içi bağlantılar, titreşimli cihazlar) çok telli H07V-K kullanılır ve ucuna yüksük takılır. Kablo tipleri ve renkleri için bkz. **Kablolar ve kesit seçimi**.' },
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
        { box: 'warn', title: 'Yalıtımı zedelenmiş damar', text: 'Çekme sırasında soyulmuş, ezilmiş ya da çentilmiş bir damar boru içinde kalırsa yıllar sonra nemle birlikte kaçak akım yapar. Şüpheli damarı çekip yenisini tak; bantlayarak boruya geri itme. Bitince yapacağın yalıtım ölçümü bu tür hasarları yakalar ama yeri bulmak zordur.' },
        { h: 'Buat içinde ek: klemens seçimi' },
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
        { p: 'Kontrol listesi, unutkanlığa karşı en ucuz sigortadır. Aşağıdaki listeleri kendine göre düzenleyip yazdır ve her dairede işaretle. Kaba tesisat kontrolünü **sıvadan önce**, ince tesisat kontrolünü **enerji vermeden önce** yap.' },
        { h: 'Kaba tesisat (sıvadan önce)' },
        {
          list: [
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
        { h: 'İnce tesisat (enerji vermeden önce)' },
        {
          list: [
            'Her linye kendi sigortasına bağlı; pano şeması tesisatla uyumlu.',
            'Her buatta ekler klemensle yapılmış; bant ya da büküm ek yok; nötrler linye linye ayrı.',
            'Anahtarlar fazı kesiyor; vavien ortak uçları doğru.',
            'Prizlerde PE bağlı; polarite düzeni tüm dairede aynı.',
            'Armatür gövdelerine PE bağlı (sınıf I armatürler).',
            'Kutu içinde damarlar ezilmemiş, kapak vidaları kabloyu delmiyor.',
            'Kapaklar düz, hizalı, boyaya bulanmamış.',
            'Süreklilik ve yalıtım ölçümleri yapıldı ve kaydedildi.',
          ],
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
      id: 'yuk-hesabi',
      title: 'Hesap: linyelerin yük dağılımı',
      blocks: [
        { p: 'Linye yük hesabı iki soruya cevap verir: bu linyenin sigortası normal kullanımda atar mı, ve kablo bu yükü sürekli taşıyabilir mi? Konutta aydınlatma artık LED olduğu için aydınlatma linyelerinin akımı çok küçüktür; sınırlayıcı olan sorti sayısıdır. Priz ve mutfak linyelerinde ise **aynı anda** çalışabilecek cihazlar belirleyicidir. Akım şu formülle hesaplanır:' },
        { formula: 'I = P / (U · cos φ)', where: 'I: akım (A), P: toplam güç (W), U: 230 V (tek faz), cos φ: güç katsayısı (ısıtıcılarda ≈ 1, LED sürücülerde kabaca 0,9 ya da üstü).' },
        {
          example: {
            title: 'Örnek 1: aydınlatma linyesi',
            q: `A1 aydınlatma linyesine şu sortiler bağlı: ${ayd.map(([n, p]) => `${n} ${p} W`).join('; ')}. Linye 10 A sigortalı, 1,5 mm². Yük ve sorti sayısı uygun mu?`,
            given: [`${ayd.length} sorti`, `cos φ ≈ ${fmt(cosA, 1)}`, 'U = 230 V'],
            steps: [
              `Toplam güç: ${ayd.map(([, p]) => p).join(' + ')} = ${aydP} W.`,
              `Akım: I = ${aydP} / (230 × ${fmt(cosA, 1)}) ≈ ${fmt(aydI, 2)} A.`,
              `Sigorta kullanım oranı: ${fmt(aydI, 2)} / 10 ≈ %${fmt(aydPct, 0)}.`,
              `Sorti sayısı ${ayd.length}; yaygın proje sınırı olan 9’un altında.`,
            ],
            result: `Akım ${fmt(aydI, 2)} A ile çok küçük; linye uygun. LED aydınlatmada sınırlayıcı olan akım değil, sorti sayısı ve arıza anında karanlıkta kalan alandır. Bu yüzden aydınlatmayı ikiye bölmek yine de doğru karardır.`,
          },
        },
        {
          example: {
            title: 'Örnek 2: salon priz linyesi',
            q: `Salonda ${przN} priz tek linyede (16 A, 2,5 mm²). Proje hesabında priz başına ${przProj} W kabul edilmiş. Kışın biri aynı anda ${przReal.map(([n, p]) => `${n.toLowerCase()} (${p} W)`).join(', ')} çalıştırıyor. Ne olur?`,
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
            title: 'Örnek 4: dairenin kurulu gücü',
            q: 'Tipik bir 3+1 dairenin linyeleri ve her birinin hesap gücü aşağıda. Dairenin toplam kurulu gücü nedir ve bu sayı neden doğrudan ana sigortayı belirlemez?',
            given: daire.map(([n, p]) => `${n}: ${p} W`),
            steps: [`Kurulu güç: ${daire.map(([, p]) => p).join(' + ')} = ${daireP} W ≈ ${fmt(daireP / 1000, 1)} kW.`, 'Bütün linyeler aynı anda tam yükte çalışmaz: fırın, çamaşır makinesi ve klima aynı anda çalışabilir ama bütün prizler dolu olmaz.', 'Bu yüzden ana sigorta seçiminde kurulu güç bir **eşzamanlılık katsayısıyla** çarpılarak talep gücü bulunur.'],
            result: `Kurulu güç ≈ ${fmt(daireP / 1000, 1)} kW. Ana sigorta ve abone gücü talep gücüne göre seçilir; çözümlü örneği için bkz. **Dağıtım panosu** bölümü.`,
          },
        },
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
            'Linye: panodaki bir sigortadan çıkan hat; sorti: linyeden bir kullanma noktasına giden kısım. Aydınlatmada ~9, prizde ~7 sorti yaygın proje sınırıdır.',
            'Aydınlatma 1,5 mm² / 10 A, priz 2,5 mm² / 16 A yaygındır; fırın, bulaşık, çamaşır, kurutma makinesi, klima ve kombi ayrı linye.',
            'Borular yalnız tesisat şeritlerinde (tavandan ve döşemeden 15–45 cm, tezgâh duvarında 90–120 cm, kapı/pencere/köşeden 10–30 cm) yatay ve dikey gider.',
            'Yükseklikler bitmiş döşemeden kutu merkezine: anahtar 105–110 cm, priz 30–40 cm, tezgâh üstü 110–120 cm.',
            `Boru doluluğu yaklaşık %${fill * 100}’ı geçmesin; iki buat arasında en çok iki 90° büküm.`,
            'Kablolar birlikte, kayganlaştırıcı jelle, zorlamadan çekilir; buatta 10–15 cm pay bırakılır, uçlar etiketlenir.',
            'Ekler klemensle yapılır; her linyenin nötrü ayrı; anahtar fazı keser; PE hiçbir yerde boşta kalmaz.',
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
            { q: 'Kettle (2200 W) ve tost makinesi (1800 W) aynı 16 A linyede çalışırsa akım yaklaşık ne olur?', a: `4000 / 230 ≈ ${fmt(4000 / 230, 1)} A; 16 A’i biraz aşar. Bu küçük aşımda sigorta uzun süre atmayabilir ama kablo ve priz zorlanır. Tezgâh prizleri iki linyeye bölünmeli.` },
            { q: 'Kablo çekerken neden yağ ya da sabun kullanmazsın?', a: 'Yalıtımı bozabilir ve boruda kalıp kirlenir; kablo çekme için yapılmış kayganlaştırıcı jel kullanılır.' },
          ],
        },
      ],
    },
  ],
};
