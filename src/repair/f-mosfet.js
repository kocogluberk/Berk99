// Tamir Atölyesi — Kısa devre MOSFET, transistör ve köprü diyot
import { svg, line, res, diode, nmos, ic, ind, text, small, tick, probe, gnd } from './draw.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const V_MAINS_MAX = 264;
const V_BULK_MAX = Math.SQRT2 * V_MAINS_MAX;
const N_RATIO = 8; // Np/Ns
const V_OUT = 12;
const V_F = 0.5;
const V_OR = N_RATIO * (V_OUT + V_F); // yansıyan gerilim
const V_SPIKE = 120; // kaçak endüktans sıçraması (snubber ile)
const V_DS = V_BULK_MAX + V_OR + V_SPIKE;
const VDS_STD = [400, 500, 600, 650, 700, 800, 900];
const VDS_PICK = VDS_STD.find((v) => v >= V_DS * 1.05);
// akım algılama
const V_CS = 1.0; // kontrol entegresi akım algılama eşiği (UC3842 tipi)
const RS = 0.47;
const I_LIM = V_CS / RS;
const RS_BIG = 1.0;
const RS_SMALL = 0.1;
// termal
const RDS25 = 1.2; // Ω (ör. 4N60 sınıfı)
const RDS_HOT = RDS25 * 1.8;
const I_RMS = 0.6;
const P_COND = I_RMS * I_RMS * RDS_HOT;
const P_SW = 0.8;
const P_TOT = P_COND + P_SW;
const R_JC = 2.5;
const R_CS_OK = 0.8; // macun + mika / iyi silikon ped
const R_CS_DRY = 2.5; // kuru mika, macunsuz
const R_SA = 12;
const T_A = 60;
const TJ_OK = T_A + P_TOT * (R_JC + R_CS_OK + R_SA);
const TJ_DRY = T_A + P_TOT * (R_JC + R_CS_DRY + R_SA);
const R_LOOSE = 45; // gevşek vida, temas yok sayılır
const TJ_LOOSE = T_A + P_TOT * (R_JC + R_LOOSE);

// ---------------------------------------------------------------- şekiller
// 1) MOSFET diyot kipi ölçüm şeması
const figDiode = svg(
  nmos(80, 100, '') +
    // gövde diyodu (S → D), dikey, raw
    line([[104, 74], [104, 56], [150, 56], [150, 70]]) +
    line([[104, 126], [104, 144], [150, 144], [150, 120]]) +
    `<path class="sk-s" d="M140 120 L160 120 L150 106 Z M140 106 H160"/>` +
    line([[150, 106], [150, 70]]) +
    small(166, 116, 'gövde diyodu', 'start') +
    line([[40, 100], [80, 100]]) +
    probe(104, 144, true) +
    probe(104, 56, false) +
    small(76, 160, 'kırmızı → S', 'start') +
    small(70, 36, 'siyah → D', 'start') +
    text(150, 190, 'S→D: 0,40–0,60 V') +
    // sağ: tablo benzeri özet
    `<rect class="hb-fill" x="270" y="20" width="236" height="176" rx="6"/>` +
    text(388, 40, 'Diyot kipinde N-MOSFET') +
    small(282, 62, 'kırmızı S, siyah D : 0,40–0,60 V', 'start') +
    small(282, 80, 'kırmızı D, siyah S : OL', 'start') +
    small(282, 98, 'G–S, G–D (iki yön) : OL', 'start') +
    small(282, 122, 'kısa devre MOSFET:', 'start') +
    small(282, 140, 'D–S iki yönde 0,00–0,05 V + bip', 'start') +
    small(282, 158, 'çoğu zaman G–S, G–D de kısa', 'start') +
    small(282, 182, 'önce G–S’yi kısa et (kapıyı boşalt)', 'start'),
  520,
  206,
);

// 2) zincirleme arıza şeması (flyback birincil)
const vres = (x, y, name, val, burnt) =>
  `<path class="sk-s" d="M${x} ${y} V${y + 15} M${x} ${y + 45} V${y + 60}"/>${burnt ? `<rect class="hb-danger" x="${x - 6}" y="${y + 15}" width="12" height="30"/>` : ''}<rect class="sk-s" x="${x - 6}" y="${y + 15}" width="12" height="30"/>` +
  text(x + 12, y + 30, name, 'start') +
  small(x + 12, y + 44, val, 'start');
const figChain = svg(
  // bulk + rayı
  small(20, 16, 'C bulk + (325 V)', 'start') +
    line([[20, 30], [300, 30]]) +
    // trafo birincili (yatay bobin) üstte
    line([[300, 30], [320, 30]]) +
    ind(320, 30, 'T1 birincil', '') +
    line([[380, 30], [400, 30], [400, 74]]) +
    // MOSFET: kapı (376, 100), D (400, 74), S (400, 126)
    `<rect class="hb-danger" x="368" y="70" width="42" height="60" rx="4"/>` +
    nmos(376, 100, '') +
    text(420, 104, 'Q1 kısa', 'start') +
    // Rs
    vres(400, 126, 'Rs', `${fmt(RS, 2)} Ω → OL`, true) +
    line([[400, 186], [400, 200], [20, 200]]) +
    small(20, 194, 'C bulk −', 'start') +
    gnd(220, 200) +
    // Rg
    res(296, 100, '', '') +
    `<rect class="hb-danger" x="311" y="94" width="30" height="12"/>` +
    small(326, 88, 'Rg 22 Ω') +
    line([[356, 100], [376, 100]]) +
    // kontrol IC
    `<rect class="hb-danger" x="150" y="70" width="110" height="90" rx="3"/>` +
    ic(150, 70, 110, 90, '', [], ['GATE', 'CS', 'GND']) +
    small(205, 112, 'kontrol IC') +
    small(205, 126, '(UC3842 tipi)') +
    line([[274, 92.5], [282, 92.5], [282, 100], [296, 100]]) +
    // CS hattı: IC CS (y=115) → 1 kΩ → Rs üstü
    line([[274, 115], [290, 115], [290, 140]]) +
    res(290, 140, '', '') +
    small(320, 160, '1 kΩ') +
    line([[350, 140], [400, 140]]) +
    line([[274, 137.5], [282, 137.5], [282, 200]]) +
    // F1
    small(80, 54, 'F1 de atar', 'start') +
    `<rect class="hb-danger" x="64" y="24" width="34" height="12"/>` +
    `<rect class="sk-s" x="64" y="24" width="34" height="12"/>` +
    small(490, 216, 'kırmızı: değişecek', 'end'),
  500,
  222,
);

// 3) köprü diyot
const g = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a})">${s}</g>`;
const figBridge = svg(
  g(101.7, 58.3, -45, diode(0, 0, '', '')) +
    g(158.3, 58.3, -135, diode(0, 0, '', '')) +
    g(130, 86.6, -135, diode(0, 0, '', '')) +
    g(130, 86.6, -45, diode(0, 0, '', '')) +
    `<circle class="sk-d" cx="130" cy="30" r="3"/><circle class="sk-d" cx="158.3" cy="58.3" r="3"/><circle class="sk-d" cx="101.7" cy="58.3" r="3"/><circle class="sk-d" cx="130" cy="86.6" r="3"/>` +
    text(130, 20, '+') +
    text(130, 106, '−') +
    small(92, 62, '~', 'end') +
    small(168, 62, '~', 'start') +
    `<rect class="hb-fill" x="230" y="10" width="280" height="150" rx="6"/>` +
    text(370, 30, 'Diyot kipi, sağlam köprü') +
    small(242, 52, 'kırmızı ~ , siyah +   : 0,45–0,60 V', 'start') +
    small(242, 70, 'kırmızı − , siyah ~   : 0,45–0,60 V', 'start') +
    small(242, 88, 'kırmızı − , siyah +   : 0,90–1,20 V', 'start') +
    small(242, 106, 'ters yönler           : OL', 'start') +
    small(242, 130, 'bir yönde 0,00–0,05 V + bip', 'start') +
    small(242, 146, '→ o diyot kısa, köprü değişir', 'start') +
    small(130, 140, 'ok yönü: anot → katot') +
    small(130, 156, 'dört diyot, dört uç'),
  520,
  170,
);

// 4) soğutucuya montaj kesiti
const figMount = svg(
  // soğutucu
  `<rect class="hb-fill" x="40" y="110" width="300" height="26"/>` +
    `<rect class="sk-s" x="40" y="110" width="300" height="26"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect class="sk-s" x="${50 + i * 37}" y="136" width="10" height="46"/>`).join('') +
    // yalıtkan ped
    `<rect class="hb-zone" x="90" y="102" width="200" height="8"/><rect class="sk-s" x="90" y="102" width="200" height="8"/>` +
    // TO-220 tab + gövde
    `<rect class="sk-s" x="100" y="90" width="180" height="12"/>` +
    `<rect class="hb-danger" x="160" y="60" width="120" height="30"/><rect class="sk-s" x="160" y="60" width="120" height="30"/>` +
    // vida + omuzlu rondela
    `<rect class="sk-s" x="118" y="70" width="24" height="8"/>` +
    `<rect class="hb-zone" x="122" y="78" width="16" height="24"/><rect class="sk-s" x="122" y="78" width="16" height="24"/>` +
    `<path class="sk-s hb-dash" d="M130 70 V196"/>` +
    `<rect class="sk-s" x="118" y="182" width="24" height="10"/>` +
    // etiketler
    small(360, 66, 'MOSFET gövdesi (TO-220)', 'start') +
    tick(356, 64, 284, 72) +
    small(360, 90, 'metal tab = savak (D)', 'start') +
    tick(356, 88, 284, 96) +
    small(360, 110, 'mika / silikon ped', 'start') +
    tick(356, 108, 294, 106) +
    small(360, 130, '+ ince termal macun', 'start') +
    small(360, 152, 'alüminyum soğutucu', 'start') +
    tick(356, 150, 344, 150) +
    small(130, 60, 'vida') +
    small(18, 74, 'omuzlu', 'start') +
    small(18, 86, 'yalıtkan burç', 'start') +
    tick(84, 92, 120, 92) +
    small(150, 205, 'somun', 'start'),
  520,
  214,
);

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        {
          p: 'Güç yarı iletkenleri (anahtarlama MOSFET’i, güç transistörü, köprü diyot) genellikle **sessizce yaşlanır, gürültüyle ölür**. Kullanıcı çoğunlukla bir patlama sesi, bir kıvılcım, ardından ölüm sessizliği anlatır: "Açtım, pat dedi, evin sigortası attı, adaptör bir daha çalışmadı." Bazen de daha sinsidir: adaptör ısınıyor, zaman zaman kesiliyor, sonra bir gün hiç açılmıyor.',
        },
        { h: 'Gözle, kokuyla, sesle' },
        {
          list: [
            '**Sigorta kararmış** (bkz. **Sigorta atmış**): kartın arkasında sert kısa devre var; en sık adres anahtarlama MOSFET’i.',
            '**MOSFET gövdesinde krater, çatlak ya da kopmuş bacak.** TO-220 gövdenin üst köşesi parçalanmış olabilir; kutuyu sallayınca tıkırdayan parça çoğunlukla budur.',
            '**Kararmış küçük dirençler**: MOSFET’in kapı direnci (Rg, 10–47 Ω) ve kaynaktaki akım algılama direnci (Rs, 0,22–1 Ω, ½–1 W). Yanık lak kokusu bunlardan gelir.',
            '**Köprü diyotta** kabarmış ya da çatlamış gövde, bacak çevresinde kararma.',
            '**Soğutucuda** gevşek vida, kurumuş ve tozlanmış termal macun, yırtılmış mika ped. Bunlar ölümün nedeni olabilir.',
            '**Motor sürücülerinde** (PWM kontrollü fan, matkap, oyuncak): motor tam hızda dönüyor ve durmuyor ya da hiç dönmüyor. Kısa devre MOSFET motoru sürekli açık tutar.',
          ],
        },
        {
          table: {
            head: ['Cihaz', 'Tipik parça', 'Tipik belirti'],
            rows: [
              ['12 V adaptör, şarj aleti', 'Tek MOSFET (600–650 V, TO-220F), köprü 1–2 A', 'Pat sesi, F1 kararmış, ölü'],
              ['LCD TV güç kartı', 'PFC MOSFET + diyot, ana MOSFET’ler', 'Röle tıklıyor ama açılmıyor; F1 atmış'],
              ['PC güç kaynağı', 'PFC MOSFET, köprü (8–10 A, soğutuculu)', 'Patlama, ev sigortası atıyor'],
              ['DC motor hız kontrolü', 'Lojik seviyeli N-MOSFET (IRLZ44N, IRF540N gibi)', 'Motor hep tam hızda ya da hiç'],
              ['Eski doğrusal adaptör', 'Güç transistörü (TIP31, 2N3055 gibi)', 'Çıkış yok ya da çıkış girişe eşit'],
            ],
          },
        },
        {
          box: 'tip',
          text: 'Yukarıdaki **3B tezgâhta** adımları izle: MOSFET soğutucusundan sökülüyor, diyot kipinde üç bacak çifti ölçülüyor, sonra Rs ve Rg kontrol ediliyor. **🔬 Simülatörde dene** düğmesiyle PWM motor kontrol devresinde D–S kısa devre olmuş MOSFET’i ölçerek bulabilirsin: motor hız ayarına tepki vermez.',
        },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        {
          p: 'Anahtarlamalı güç kaynağında MOSFET, bulk kondansatördeki ≈ 325 V’u trafo birincilinin üzerinden saniyede 50 000–130 000 kez açıp kapar. Açıkken üzerinden akım geçer ve R<sub>DS(on)</sub> kadar dirençle ısınır; kapanırken savak (D) gerilimi 325 V + trafonun yansıttığı gerilim + kaçak endüktansın sıçraması kadar yükselir. Her açma-kapamada kısa bir süre hem akım hem gerilim vardır: **anahtarlama kaybı**. MOSFET’in hayatı bu ısı ve gerilim yükü arasında geçer.',
        },
        { formula: `V<sub>DS,tepe</sub> ≈ √2 · V<sub>şebeke,maks</sub> + n · (V<sub>çıkış</sub> + V<sub>F</sub>) + V<sub>sıçrama</sub>`, where: 'n: sarım oranı (Np/Ns), V<sub>F</sub>: çıkış diyodu gerilim düşümü, V<sub>sıçrama</sub>: kaçak endüktanstan gelen tepe (snubber ile sınırlanır).' },
        {
          example: {
            title: 'MOSFET’in gördüğü gerilim',
            q: `Şebeke en çok ${V_MAINS_MAX} V, sarım oranı ${N_RATIO}, çıkış ${V_OUT} V, diyot ${fmt(V_F, 1)} V, sıçrama ≈ ${V_SPIKE} V. MOSFET en az kaç voltluk olmalı?`,
            given: [`V<sub>bulk,maks</sub> = √2 × ${V_MAINS_MAX}`, `n = ${N_RATIO}`, `V<sub>sıçrama</sub> ≈ ${V_SPIKE} V`],
            steps: [
              `V<sub>bulk,maks</sub> = 1,414 × ${V_MAINS_MAX} ≈ ${fmt(V_BULK_MAX, 0)} V.`,
              `Yansıyan gerilim: ${N_RATIO} × (${V_OUT} + ${fmt(V_F, 1)}) = ${fmt(V_OR, 0)} V.`,
              `Toplam: ${fmt(V_BULK_MAX, 0)} + ${fmt(V_OR, 0)} + ${V_SPIKE} ≈ ${fmt(V_DS, 0)} V.`,
              `%5 payla standart seride ilk uygun değer: ${VDS_PICK} V.`,
            ],
            result: `En az ${VDS_PICK} V’luk MOSFET gerekir. Bu yüzden adaptörlerde 600–650 V (ör. 4N60, 7N65 tipi) kullanılır; 500 V’luk bir IRF840 “yakın” gibi görünse de ilk dalgalanmada delinir.`,
          },
        },
        { h: 'Bozulma mekanizmaları' },
        {
          list: [
            '**Aşırı gerilim (çığ):** Snubber devresindeki direnç açılmış ya da diyot bozulmuşsa sıçrama sınırsız büyür; MOSFET her çevrimde çığ kırılmasına girer ve sonunda delinir. Şebekede yıldırım darbesi de aynı sonucu verir.',
            '**Aşırı ısı:** Gevşek vida, kurumuş macun, yırtılmış ped, tıkalı hava yolu. Sıcaklık arttıkça R<sub>DS(on)</sub> artar (25 °C’den 100 °C’ye yaklaşık 1,8 kat), kayıp artar, sıcaklık daha da artar.',
            '**Aşırı akım:** Akım algılama direnci değişmiş, kontrol entegresi akımı sınırlayamıyor; trafo doyuma giriyor (kısa devre spir, bkz. **Trafo ve bobin sargısı arızası**).',
            '**Kapı sorunları:** Kapı gerilimi 20 V’u aşarsa (VCC kondansatörü kurumuş, zener bozuk) kapı oksidi delinir. Kapı gerilimi düşük kalırsa MOSFET yarı iletimde çalışır, ısınır. ESD de kapıyı deler.',
            '**Kuruyan çıkış kondansatörü:** Geri besleme kararsızlaşır, MOSFET düzensiz ve büyük akımlarla anahtarlanır (bkz. **Şişmiş veya kurumuş elektrolitik kondansatör**).',
            '**Köprü diyotta:** Darbe akımı (NTC köprülenmiş, bulk kondansatör büyütülmüş), soğutucusuz çalışma, şebeke darbeleri.',
          ],
        },
        { h: 'Zincirleme arıza: MOSFET tek başına ölmez' },
        { fig: figChain, caption: 'Flyback birincilinde zincir: Q1’in D–S’si kısa devre olunca bulk kondansatör Rs üzerinden boşalır (Rs açılır), 325 V Q1’in kapısına geçer (Rg yanar, IC’nin GATE çıkışı bozulur), F1 kararır.' },
        {
          p: 'Kısa devre olan MOSFET’in içinde savak, kapı ve kaynak çoğu zaman birbirine kaynamıştır. Bulk kondansatördeki enerji bir anda MOSFET ve **Rs** üzerinden boşalır: Rs, 0,22–1 Ω’luk küçük bir dirençtir ve bu akımla anında açılır (OL). Aynı anda savaktaki 325 V kapıya geçer, **Rg**’den geçip kontrol entegresinin GATE ucuna ulaşır: Rg kararır, entegrenin çıkış katı delinir. CS ucuna bağlı küçük RC filtresi ve entegrenin CS girişi de çoğu zaman gider. En sonunda **F1** kararır. Usta bu yüzden şöyle der: *MOSFET kısa ise, Rs, Rg, kapı-kaynak zeneri ve kontrol IC’yi ölçmeden yeni MOSFET takma.*',
        },
        {
          box: 'note',
          title: 'Kök neden sorusu',
          text: 'Zinciri değiştirdikten sonra “MOSFET’i ne öldürdü?” sorusunu sor: snubber direnci ve diyodu sağlam mı, çıkış kondansatörleri kurumuş mu, VCC kondansatörü ve kapı zeneri sağlam mı, termal ped ve vida yerinde mi, optokuplör ve TL431 sağlam mı? Kök nedeni bulmazsan yeni MOSFET ilk saatte ölür.',
        },
      ],
    },
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        {
          table: {
            head: ['Alet / malzeme', 'Ne için', 'Not'],
            rows: [
              ['Multimetre (diyot kipi, ohm)', 'Yarı iletken testleri', 'Diyot kipi test gerilimi 2,5–3,3 V olmalı'],
              ['Havya 60–80 W + büyük uç, flux', 'TO-220 ve köprü sökme', 'Bacaklar geniş bakır alana lehimli'],
              ['Lehim pompası, fitil', 'Delikleri açmak', ''],
              ['Termal macun ya da silikon termal ped', 'MOSFET – soğutucu arası', 'Yeni ped tercih et'],
              ['Mika ya da silikon yalıtkan + omuzlu burç', 'Tab ile soğutucuyu yalıtmak', 'Eskisi yırtık/delikse değiştir'],
              ['Yedek: MOSFET, Rs, Rg, kapı zeneri, kontrol IC', 'Zincirin tamamı', 'Aynı ya da eşdeğer, sahte parçadan kaçın'],
              ['ESD bilekliği ve iletken altlık', 'Kapı oksidini korumak', 'MOSFET’i bacaklarından tutma'],
              ['Seri lamba (60–100 W akkor)', 'İlk enerji', ''],
            ],
          },
        },
        {
          steps: [
            'Fişi çek; 2–3 dakika bekle.',
            'Bulk kondansatör gerilimini DC 600 V kademesinde ölç. MOSFET açık devre olmuşsa kondansatör günlerce dolu kalabilir.',
            '2,2 kΩ 5 W dirençle boşalt; 1 V’un altına indiğini ölçerek doğrula.',
            'ESD bilekliğini tak. Yeni MOSFET’i ambalajından takacağın ana kadar çıkarma; bacaklarını iletken köpükte tut.',
            'Soğutucunun şebeke potansiyelinde olabileceğini unutma: bazı kartlarda soğutucu doğrudan MOSFET tabına (savak) bağlıdır ve çalışırken yüzlerce volt taşır. Enerji varken soğutucuya dokunma.',
          ],
        },
        {
          box: 'warn',
          title: 'Sıcak soğutucu ve patlayan gövde',
          text: 'Çalışırken arızalanan MOSFET parça fırlatabilir. İlk enerjiyi verirken kartın üstüne eğilme, koruyucu gözlük tak, kartı şeffaf bir kapak ya da en azından yan bir açıdan izle. Çalışma sonrası soğutucu 80–100 °C olabilir: elinle değil, termometreyle kontrol et.',
        },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        {
          p: 'Multimetrenin **diyot kipi**, probların arasından 1 mA civarında küçük bir akım geçirir ve üzerindeki gerilimi gösterir. Silisyum bir PN eklem ileri yönde 0,45–0,70 V, iki seri eklem 0,9–1,3 V gösterir; ters yönde OL. Kısa devre bir eklem 0,00–0,05 V gösterir ve çoğu multimetre bip öter.',
        },
        { fig: figDiode, caption: 'N-MOSFET’in diyot kipinde ölçümü. İçindeki gövde diyodu kaynaktan savağa doğrudur; sağlam MOSFET yalnız bu yönde 0,40–0,60 V gösterir.' },
        {
          steps: [
            '**Kapıyı boşalt.** MOSFET’in kapısı yüklü kalmışsa MOSFET iletimdedir ve D–S kısa devre gibi görünür. Ölçmeden önce cımbızla G ile S’yi bir an kısa et.',
            '**Devre içinde ilk tarama.** Diyot kipinde kırmızı S’ye, siyah D’ye (TO-220’de genellikle bacaklar soldan G-D-S, ortadaki D ve tab aynı; veri sayfasıyla doğrula): 0,40–0,60 V beklenir. Ters (kırmızı D, siyah S): devre içinde bulk kondansatör dolarken değer yükselip OL’ye gitmeli. İki yönde de 0,00–0,05 V ve bip → kısa devre.',
            '**Kapı.** Devre içinde G–S, kapı direncinin karşısındaki 10–22 kΩ’luk “pull-down” direnç nedeniyle birkaç kΩ okur; bu normaldir. Birkaç Ω ya da bip varsa kapı delinmiştir.',
            '**Şüphelide sök ve devre dışında doğrula.** Kırmızı S, siyah D: 0,40–0,60 V. Kırmızı D, siyah S: OL. G’nin S ve D ile her iki yönü: OL.',
            '**Kapı fonksiyon testi (devre dışında).** Kırmızıyı G’ye, siyahı S’ye bir an değdir: multimetrenin 2,5–3 V’u kapıyı doldurur. Hemen kırmızı D, siyah S ölç: MOSFET iletimde, 0,05–0,4 V görürsün. Şimdi G ile S’yi parmağınla/cımbızla kısa et ve tekrar ölç: OL’ye dönmeli. Böyle davranan MOSFET’in kapısı sağlamdır. Not: 600 V’luk standart MOSFET’lerin eşik gerilimi 2–4 V olduğundan multimetre onları tam iletime sokmayabilir; değer 0,5–1,5 V da çıkabilir.',
            '**Rs ve Rg.** 200 Ω kademesinde: Rs yazılı değer (0,22–1 Ω, prob direncini çıkar); Rg 10–47 Ω. OL ya da kararmışsa değişir.',
            '**Kontrol entegresi.** Diyot kipinde GATE ucu ile GND arasını iki yönde ölç; 0,00–0,1 V ya da bip, IC’nin çıkış katının delindiğini gösterir. Aynı ölçümü sağlam bir kartta ya da yeni IC’de karşılaştırmak en iyisidir.',
            '**Köprü diyot.** Aşağıdaki tabloya göre altı ölçüm. Devre içinde ölçebilirsin; şüphelide sök.',
            '**Çıkış diyodu (Schottky).** Diyot kipinde 0,15–0,35 V ileri, ters OL. Kısa çıkış diyodu MOSFET’i doğrudan öldürmez ama adaptörü hıçkırmaya sokar.',
          ],
        },
        {
          table: {
            head: ['Parça / ölçüm', 'Kırmızı → siyah', 'Sağlam', 'Arızalı'],
            rows: [
              ['N-MOSFET', 'S → D', '0,40–0,60 V', '0,00–0,05 V, bip'],
              ['N-MOSFET', 'D → S', 'OL', '0,00–0,05 V, bip'],
              ['N-MOSFET', 'G ↔ S, G ↔ D', 'OL (devre içinde G–S kΩ)', 'Birkaç Ω ya da bip'],
              ['P-MOSFET', 'D → S', '0,40–0,60 V', 'İki yönde düşük'],
              ['NPN transistör', 'B → E, B → C', '0,60–0,75 V (B–C biraz düşük)', 'OL (kopuk) ya da 0,0 V (kısa)'],
              ['NPN transistör', 'C ↔ E (iki yön)', 'OL', 'Düşük ya da bip'],
              ['PNP transistör', 'E → B, C → B', '0,60–0,75 V', 'OL ya da 0,0 V'],
              ['Darlington NPN', 'B → E', '1,0–1,4 V', 'OL ya da 0,0 V'],
              ['Köprü (her diyot)', '~ → +, − → ~', '0,45–0,60 V', '0,00–0,05 V, bip'],
              ['Köprü', '− → +', '0,90–1,20 V', '< 0,5 V'],
              ['Schottky çıkış diyodu', 'A → K', '0,15–0,35 V', 'İki yönde düşük'],
            ],
          },
        },
        { fig: figBridge, caption: 'Köprü diyotta altı ölçüm: dört diyodun her biri ileri yönde 0,45–0,60 V; − ile + arasında iki diyot seri, 0,90–1,20 V; ters yönlerde OL.' },
        {
          example: {
            title: 'Pat sesli adaptör: zinciri bulmak',
            q: '12 V 5 A adaptör pat sesiyle ölmüş. F1 kararmış. Diyot kipinde MOSFET S→D 0,01 V, D→S 0,01 V. Köprü sağlam. Sırada ne var?',
            given: ['F1: OL, kararmış', 'Q1 D–S: iki yönde 0,01 V', 'Köprü: dört diyot 0,52 V, − → + 1,04 V'],
            steps: [
              'Q1 kısa devre. Söküp devre dışında doğrula: G–S ve G–D de 0,02 V → kapı da delinmiş, 325 V kapıya geçmiş.',
              'Rs ölç: 0,47 Ω yerine OL → açılmış.',
              'Rg ölç: 22 Ω yerine OL ve kararmış.',
              'Kontrol IC GATE–GND diyot kipinde iki yönde 0,03 V → çıkış katı delinmiş.',
              'Kapı-kaynak arasındaki 18 V zener (varsa): iki yönde bip → o da gitmiş.',
              'Kök neden: snubber direncine bak (ör. 100 kΩ 2 W): OL. Sıçrama sınırsız büyümüş, Q1 çığ ile ölmüş.',
            ],
            result: 'Değişecekler: F1, Q1, Rs, Rg, kapı zeneri, kontrol IC ve snubber direnci. Yalnız Q1 + F1 değişseydi yeni Q1 ilk açılışta yine patlardı.',
          },
        },
        {
          box: 'mistake',
          text: 'Devre içinde D–S’de 0,3 V görüp “kısa” demek. Bulk kondansatör boşken multimetre onu doldururken düşük gösterir; birkaç saniye bekle. Ayrıca trafo birincili ve snubber gibi paralel yollar değeri düşürebilir. Kesin karar için sök ve devre dışında ölç.',
        },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        {
          steps: [
            '**Fotoğraf çek.** MOSFET’in yönü, bacak sırası, ped/mika, burç, vida ve rondelaların dizilişi.',
            '**Soğutucu vidasını sök.** Kartla birlikte sökülen soğutucularda soğutucunun lehim tırnaklarını da sökmen gerekebilir.',
            '**Bacakları sök.** Flux sür, büyük uçla 370–400 °C’de lehimi erit, pompayla çek. Kısa devre MOSFET’i bacaklarını keserek tek tek çıkarmak pedleri korur.',
            '**Zincirin tamamını değiştir:** Rs, Rg, kapı zeneri, kontrol IC, snubber parçaları. Rs için aynı değer ve güçte, *endüktif olmayan* (metal film / metal oksit) direnç kullan; tel sargılı direnç akım algılamada sahte tepeler üretir.',
            '**Soğutucu yüzeyini temizle.** Eski macunu alkolle sil; çapak ve kir pedin delinmesine yol açar.',
            '**Yalıtkanı yerleştir.** Yeni mika + ince macun ya da silikon ped. Vidanın geçtiği deliğe **omuzlu yalıtkan burcu** tak; vida tabla değmesin.',
            '**MOSFET’i takıp vidayı sık.** Önce vidayı tork ile sık (TO-220 için 0,4–0,6 N·m: “parmakla sıkı + çeyrek tur”), **sonra** bacakları lehimle. Önce lehimleyip sonra sıkarsan bacak ve ped gerilir, lehim çatlar.',
            '**Yalıtımı ölç.** Ohm kipinde MOSFET tabı (ya da D bacağı) ile soğutucu arası: OL olmalı. Birkaç Ω görüyorsan mika delinmiş ya da burç eksik; enerji verme.',
            '**Lehimi kontrol et.** Parlak, konik; geniş bakırda lehim deliğin içine akmalı. Bacakları kes, flux artığını temizle.',
          ],
        },
        { fig: figMount, caption: 'TO-220 MOSFET’in soğutucuya montajı. Tab savağa bağlıdır; mika/silikon ped ve omuzlu burç onu soğutucudan yalıtır. Montajdan sonra tab–soğutucu arası OL olmalı.' },
        { h: 'Doğru yedeği seçmek' },
        {
          table: {
            head: ['Özellik', 'Kural', 'Neden'],
            rows: [
              ['V<sub>DS</sub>', 'Aynı ya da büyük (adaptörde 600–650 V)', 'Düşük gerilimli parça ilk sıçramada delinir'],
              ['I<sub>D</sub>', 'Aynı ya da büyük', 'Akım payı'],
              ['R<sub>DS(on)</sub>', 'Aynı ya da küçük', 'Büyükse daha çok ısınır'],
              ['Kapı yükü Q<sub>g</sub>', 'Yakın', 'Çok büyük Q<sub>g</sub> kontrol IC’yi zorlar, anahtarlama yavaşlar, kayıp artar'],
              ['V<sub>GS(th)</sub>', 'Standart (2–4 V) ya da lojik seviye (1–2 V)', 'Motor sürücüsü 5 V ile sürülüyorsa lojik seviye gerekir'],
              ['Paket', 'Aynı (TO-220 / TO-220F tam yalıtımlı / TO-247)', 'TO-220F’in tabı yalıtımlıdır; TO-220 takarsan mika şart'],
              ['Köprü diyot', 'Akım ve gerilim (ör. 2 A 600 V → 4 A 1000 V olur)', 'Büyük köprü daha serin çalışır'],
              ['Rs', 'Aynı Ω ve W, endüktif olmayan', 'Değer akım sınırını belirler'],
            ],
          },
        },
        {
          example: {
            title: 'Rs’nin değeri neden aynı olmalı?',
            q: `Kontrol entegresi CS ucunda ${fmt(V_CS, 1)} V görünce MOSFET’i kapatır. Orijinal Rs ${fmt(RS, 2)} Ω. Elinde ${fmt(RS_BIG, 1)} Ω ve ${fmt(RS_SMALL, 1)} Ω var. Ne olur?`,
            given: [`V<sub>CS</sub> = ${fmt(V_CS, 1)} V`, `Rs = ${fmt(RS, 2)} Ω (orijinal)`],
            steps: [
              `Orijinal tepe akım sınırı: I = V<sub>CS</sub> / Rs = ${fmt(V_CS, 1)} / ${fmt(RS, 2)} ≈ ${fmt(I_LIM, 2)} A.`,
              `${fmt(RS_BIG, 1)} Ω ile: ${fmt(V_CS / RS_BIG, 2)} A. Adaptör yük altında gücü veremez, hıçkırır.`,
              `${fmt(RS_SMALL, 1)} Ω ile: ${fmt(V_CS / RS_SMALL, 0)} A. Akım sınırı fiilen yok; trafo doyuma girer, MOSFET ilk kısa devrede ölür.`,
            ],
            result: 'Rs’yi aynı değerde ve endüktif olmayan tipte tak; değer okunmuyorsa kardeş kartın şemasından ya da kontrol IC uygulama notundan bul.',
          },
        },
        {
          box: 'mistake',
          title: 'Tel ile kısa devre yapılan Rs',
          text: 'Açılmış Rs’yi tel ile köprülemek, akım algılamayı tamamen iptal eder: kontrol IC MOSFET’i sınırsız akımla açık tutar, ilk açılışta MOSFET ve F1 yine gider. Yapma.',
        },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        {
          steps: [
            'Enerjisiz son kontrol: MOSFET D–S (kırmızı S) 0,40–0,60 V, tersi OL; tab–soğutucu OL; bulk uçları yükselerek MΩ.',
            'Seri lamba (60–100 W) üzerinden fişi tak. Lamba bir an parlayıp sönmeli. Sürekli parlıyorsa hemen çek.',
            'Çıkışta 12 V’u ölç. Varsa LED yanmalı; cıvıltı olmamalı.',
            'Seri lambasız, boşta 5 dakika çalıştır; sonra fişi çek, boşalt ve MOSFET gövdesinin sıcaklığına termometreyle bak: boşta ancak ılık olmalı.',
            'Anma yüküne yakın yükle (12 V 5 A için 2,4 Ω 100 W) 30 dakika çalıştır. Soğutucu 60–75 °C arası normal; 90 °C’nin üstü montajda ya da parça seçiminde sorun demektir.',
            'Osiloskop varsa (ayırma trafosu + diferansiyel prob ile) MOSFET savağında tepe gerilime bak: hesapladığın değerin altında, snubber sıçramayı kırpıyor olmalı.',
            'Motor sürücüsünde: PWM’i 0’dan %100’e çevir; motor düzgün hızlanmalı, %0’da tamamen durmalı. MOSFET ısınıyorsa kapı sinyalinin genliğine bak (lojik seviye mi?).',
          ],
        },
        {
          calc: {
            title: 'MOSFET eklem sıcaklığı',
            inputs: [
              { k: 'p', label: 'MOSFET kaybı', v: Math.round(P_TOT * 10) / 10, unit: 'W' },
              { k: 'ta', label: 'Kutu içi sıcaklık', v: T_A, unit: '°C' },
              { k: 'jc', label: 'Rθ eklem–kılıf', v: R_JC, unit: '°C/W' },
              { k: 'cs', label: 'Ara yüzey', v: 'a', options: [['a', 'Mika + ince macun (0,8 °C/W)'], ['b', 'Silikon ped (1,5 °C/W)'], ['c', 'Kuru mika, macunsuz (2,5 °C/W)'], ['d', 'Gevşek vida / temas yok (45 °C/W)']] },
              { k: 'sa', label: 'Soğutucu Rθ', v: R_SA, unit: '°C/W' },
            ],
            out: (v) => {
              const p = Number(v.p);
              const ta = Number(v.ta);
              const jc = Number(v.jc);
              const sa = Number(v.sa);
              if (!(p >= 0) || !Number.isFinite(ta) || !(jc >= 0) || !(sa >= 0)) return 'Geçerli değer gir: kayıp ≥ 0, ısıl dirençler ≥ 0.';
              const cs = { a: 0.8, b: 1.5, c: 2.5, d: 45 }[v.cs] ?? 0.8;
              const tj = v.cs === 'd' ? ta + p * (jc + cs) : ta + p * (jc + cs + sa);
              const note = tj < 110 ? 'rahat' : tj < 135 ? 'sınırda: ömür kısalır' : tj < 150 ? 'çok sıcak: montajı ya da soğutucuyu iyileştir' : 'izin verilen 150 °C aşılıyor: MOSFET ölür';
              return `Eklem sıcaklığı ≈ **${fmt(tj, 0)} °C** → ${note}.`;
            },
          },
        },
        {
          example: {
            title: 'Gevşek vida MOSFET’i nasıl öldürür?',
            q: `MOSFET kaybı ≈ ${fmt(P_TOT, 1)} W (iletim ${fmt(P_COND, 2)} W + anahtarlama ${fmt(P_SW, 1)} W), kutu içi ${T_A} °C, Rθjc ${R_JC}, soğutucu ${R_SA} °C/W. Üç montaj durumunda eklem sıcaklığını karşılaştır.`,
            given: [`R<sub>DS(on)</sub> sıcakta ≈ ${fmt(RDS_HOT, 2)} Ω, I<sub>rms</sub> = ${fmt(I_RMS, 1)} A`, `Ara yüzey: ${R_CS_OK} / ${R_CS_DRY} / ≈ ${R_LOOSE} °C/W`],
            steps: [
              `İletim kaybı: ${fmt(I_RMS, 1)}² × ${fmt(RDS_HOT, 2)} ≈ ${fmt(P_COND, 2)} W; toplam ≈ ${fmt(P_TOT, 1)} W.`,
              `Doğru montaj: ${T_A} + ${fmt(P_TOT, 1)} × (${R_JC} + ${R_CS_OK} + ${R_SA}) ≈ ${fmt(TJ_OK, 0)} °C.`,
              `Kuru mika: ${T_A} + ${fmt(P_TOT, 1)} × (${R_JC} + ${R_CS_DRY} + ${R_SA}) ≈ ${fmt(TJ_DRY, 0)} °C.`,
              `Gevşek vida (temas yok): ${T_A} + ${fmt(P_TOT, 1)} × (${R_JC} + ${R_LOOSE}) ≈ ${fmt(TJ_LOOSE, 0)} °C: sınır aşılır, R<sub>DS(on)</sub> daha da artar, MOSFET ölür.`,
            ],
            result: 'Montaj, parça seçimi kadar önemlidir: vida, ped ve macun doğru olmazsa en iyi MOSFET bile birkaç saatte ölür.',
          },
        },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Yalnız MOSFET’i değiştirmek', text: 'Rs açık, Rg yanık, kontrol IC delik kalırsa yeni MOSFET ilk açılışta ölür; çoğu zaman F1’i de yeniden kararır. Zincirin tamamını ölç.' },
        { box: 'mistake', title: 'Mika ve burcu unutmak', text: 'TO-220 tabı savaktır. Yalıtkansız takılırsa soğutucu 325 V ve üstü taşır ya da toprağa kısa devre yapar. Montajdan sonra tab–soğutucu OL ölçmeden enerji verme.' },
        { box: 'mistake', title: 'Çok kalın termal macun', text: 'Macun ısıyı metal kadar iyi iletmez; görevi yalnız mikroskobik boşlukları doldurmaktır. Kalın tabaka ısıl direnci artırır. İnce, yarı saydam bir katman yeter.' },
        { box: 'mistake', title: 'Önce lehim, sonra vida', text: 'Bacakları lehimleyip sonra vidayı sıkmak bacakları ve pedleri gerer; ısıl çevrimlerde lehim çatlar (bkz. **Soğuk ve çatlak lehim**). Önce vida, sonra lehim.' },
        { box: 'mistake', title: 'Sahte ya da yeniden etiketlenmiş parça', text: 'Çok ucuz “aynı kod” MOSFET’ler içte daha küçük bir yonga taşıyabilir. Güvenilir tedarikçiden al; yeni parçayı diyot kipinde ve kapı testinde ölçmeden takma.' },
        { h: 'Tamir mi, değişim mi?' },
        {
          table: {
            head: ['Durum', 'Karar'],
            rows: [
              ['Yalnız köprü diyot kısa, F1 atmış', 'Tamir: kısa ve ucuz'],
              ['MOSFET + Rs + Rg + F1, IC sağlam', 'Tamir'],
              ['MOSFET + IC + snubber + trafo sargısı kısa', 'Pahalı cihazda tamir; ucuz adaptörde yenisi'],
              ['Kart yanmış, yollar buharlaşmış, kontrol IC kodu okunmuyor', 'Kart ya da cihaz değişimi'],
              ['Motor sürücüsünde MOSFET kısa, motor da kısa devre sargılı', 'Önce motoru onar ya da değiştir; yoksa yeni MOSFET yine ölür'],
            ],
          },
        },
        { h: 'Önleme' },
        {
          list: [
            'Soğutucu ve havalandırma yollarının tozunu al; fanlı cihazlarda fanın döndüğünü kontrol et.',
            'Aşırı gerilim korumalı priz kullan; yıldırım bölgelerinde bu MOSFET’i ve köprüyü korur.',
            'Kuruyan kondansatörleri erken değiştir; MOSFET’i en çok onlar öldürür.',
            'Motor sürücülerinde motorun uçlarına serbest geçiş diyodu ve gerekirse snubber koy; endüktif sıçrama MOSFET’i deler.',
          ],
        },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        {
          recap: [
            'Diyot kipinde sağlam N-MOSFET: S→D 0,40–0,60 V, D→S OL, kapı her yönde OL; kısa devre: iki yönde 0,00–0,05 V ve bip.',
            'Ölçmeden önce kapıyı boşalt (G–S kısa et); yüklü kapı sahte kısa devre gösterir.',
            'MOSFET kısa ise Rs, Rg, kapı zeneri, kontrol IC, snubber ve F1’i de ölç: zincirleme arıza.',
            'Köprüde dört diyot 0,45–0,60 V, − → + 0,90–1,20 V; bir yönde bip → köprü değişir.',
            `Adaptör MOSFET’i en az ${VDS_PICK} V olmalı; R<sub>DS(on)</sub>, Q<sub>g</sub> ve paket uyumlu seçilir.`,
            'Rs aynı değer ve endüktif olmayan tipte; tel ile köprülemek akım korumasını kaldırır.',
            'Montaj: temiz yüzey, mika/ped + ince macun, omuzlu burç, önce vida sonra lehim, tab–soğutucu OL.',
            'Test: seri lamba, boşta ve yük altında çalışma, sıcaklık kontrolü; kök nedeni bulmadan işi bitmiş sayma.',
          ],
        },
        {
          check: [
            { q: 'Sağlam bir N-MOSFET’i diyot kipinde nasıl ölçersin?', a: 'Kırmızı S, siyah D: gövde diyodu 0,40–0,60 V. Kırmızı D, siyah S: OL. G ile S ve D arası iki yönde OL. Önce G–S’yi kısa ederek kapıyı boşaltırım.' },
            { q: 'MOSFET’in kapısının çalıştığını multimetreyle nasıl görürsün?', a: 'Kırmızıyı G’ye, siyahı S’ye değdirip kapıyı doldururum; sonra D–S (kırmızı D) düşük değer gösterir. G–S’yi kısa edince OL’ye döner.' },
            { q: 'MOSFET kısa devre çıktı. Başka hangi parçaları ölçersin, neden?', a: 'Rs (bulk boşalırken açılır), Rg ve kapı zeneri (325 V kapıya geçer), kontrol IC’nin GATE ve CS uçları, snubber (kök neden olabilir) ve F1.' },
            { q: 'Köprü diyodun − ve + uçları arasında diyot kipinde ne görmelisin?', a: 'Kırmızı −, siyah + iken iki diyot seri: 0,90–1,20 V. Ters yönde OL.' },
            { q: `Orijinal Rs ${fmt(RS, 2)} Ω, kontrol IC eşiği ${fmt(V_CS, 1)} V. Yerine ${fmt(RS_SMALL, 1)} Ω takarsan ne olur?`, a: `Akım sınırı ${fmt(I_LIM, 1)} A’den ${fmt(V_CS / RS_SMALL, 0)} A’e çıkar; koruma fiilen kalkar, trafo doyar, MOSFET ilk aşırı yükte ölür.` },
            { q: 'TO-220 MOSFET’i soğutucuya takarken sıra ve son kontrol nedir?', a: 'Yüzeyi temizle, mika/ped + ince macun, omuzlu burç, vidayı sık, sonra bacakları lehimle. Son olarak tab–soğutucu arası ohm kipinde OL olmalı.' },
            { q: 'Adaptör MOSFET’i yerine 500 V’luk bir MOSFET neden olmaz?', a: `Kapanma anında savak gerilimi bulk (≈ ${fmt(V_BULK_MAX, 0)} V) + yansıyan (≈ ${fmt(V_OR, 0)} V) + sıçrama ile ≈ ${fmt(V_DS, 0)} V’a çıkar; 500 V’luk parça çığ kırılmasıyla delinir.` },
            { q: 'Gevşek soğutucu vidası neden MOSFET’i öldürür?', a: `Ara yüzey ısıl direnci çok büyür; örnekte eklem ${fmt(TJ_OK, 0)} °C yerine ≈ ${fmt(TJ_LOOSE, 0)} °C’ye çıkar. R<sub>DS(on)</sub> sıcakla artar, kayıp artar ve MOSFET ısıl kaçakla ölür.` },
          ],
        },
      ],
    },
  ],
};
