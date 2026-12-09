// Tamir Atölyesi — Röle arızası: yapışmış kontak, kopuk bobin
import { svg, line, res, npn, gnd, text, small, box, meter, tick } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
const COILS = [
  [5, 70],
  [12, 400],
  [24, 1600],
];
const COIL_ROWS = COILS.map(([v, r]) => [`${v} V DC`, `${r} Ω`, `${fmt((v / r) * 1000, 0)} mA`, `${fmt(((v * v) / r) * 1000, 0)} mW`, `${fmt(v * 0.75, 2)} V`, `${fmt(v * 0.1, 1)} V`]);

// Örnek 1: sürücü transistör baz direnci
const VCOIL = 5;
const RCOIL = 70;
const IC = VCOIL / RCOIL; // A
const VGPIO = 3.3;
const VBE = 0.7;
const BETA_F = 20; // zorlanmış doyum kazancı
const IB = IC / BETA_F;
const RB = (VGPIO - VBE) / IB;
const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const e12Below = (r) => {
  const dec = 10 ** Math.floor(Math.log10(r));
  let best = E12[0] * dec;
  for (const m of E12) if (m * dec <= r) best = m * dec;
  return best;
};
const RB_STD = e12Below(RB);
const IB_STD = (VGPIO - VBE) / RB_STD;

// Örnek 2: kontak direnci ısınması
const IL = 8;
const RNEW = 0.03;
const ROLD = 0.15;
const PNEW = IL * IL * RNEW;
const POLD = IL * IL * ROLD;
const IT = 1; // gerilim düşümü yöntemi test akımı
const VDROP_NEW = IT * RNEW * 1000; // mV
const VDROP_OLD = IT * ROLD * 1000;

// Örnek 3: akkor lamba ve kapasitif yük ani akımı
const P_LAMP = 100;
const V_AC = 230;
const R_HOT = (V_AC * V_AC) / P_LAMP;
const R_COLD = R_HOT / 12;
const I_NOM = P_LAMP / V_AC;
const I_PEAK = (V_AC * Math.SQRT2) / R_COLD;

// RC snubber kaçak akımı
const C_SN = 100e-9;
const XC = 1 / (2 * Math.PI * 50 * C_SN);
const I_LEAK = (V_AC / XC) * 1000; // mA

// Bobin zaman sabiti (temsili)
const L_COIL = 0.15; // H
const TAU = (L_COIL / RCOIL) * 1000; // ms

// ---------------------------------------------------------------- şekiller
// Şekil 1: rölenin yapısı
const FIG_PARTS = svg(
  // taban
  `<path class="sk-s" d="M30 230 H460"/>` +
  // bobin + çekirdek
  `<rect class="hb-fill" x="60" y="95" width="80" height="115"/>` +
  `<rect class="sk-s" x="60" y="95" width="80" height="115" rx="3"/>` +
  `<path class="sk-s" d="M60 110 L140 100 M60 130 L140 120 M60 150 L140 140 M60 170 L140 160 M60 190 L140 180 M60 208 L140 198"/>` +
  `<rect class="sk-s" x="90" y="82" width="20" height="135"/>` +
  // boyunduruk
  `<path class="sk-s" d="M100 217 V224 H190 V78"/>` +
  // palet (armatür) ve menteşe
  `<path class="sk-s" d="M70 74 H190" stroke-width="4"/>` +
  `<circle class="sk-d" cx="190" cy="74" r="3"/>` +
  // yay
  `<path class="sk-s" d="M78 74 V64 l-6 -4 l12 -6 l-12 -6 l12 -6 l-6 -4 V28 H40"/>` +
  // kontak yayı
  `<path class="sk-s" d="M190 74 L330 60"/>` +
  `<circle class="sk-d" cx="330" cy="60" r="4"/>` +
  // NC üstte, NO altta
  `<path class="sk-s" d="M322 52 H360 V30 H420"/><circle class="sk-d" cx="330" cy="54" r="3"/>` +
  `<path class="sk-s" d="M322 96 H360 V120 H420"/><circle class="sk-d" cx="330" cy="94" r="3"/>` +
  `<path class="sk-s" d="M250 68 V150 H420"/><circle class="sk-d" cx="250" cy="68" r="2.6"/>` +
  small(426, 33, 'NC', 'start') +
  small(426, 123, 'NO', 'start') +
  small(426, 153, 'COM', 'start') +
  // bobin uçları
  `<path class="sk-s" d="M70 210 V250 M130 210 V250"/>` +
  small(70, 262, 'A1') +
  small(130, 262, 'A2') +
  // etiketler
  small(160, 140, 'bobin', 'start') +
  tick(158, 137, 142, 137) +
  small(28, 89, 'çekirdek', 'start') +
  tick(76, 86, 88, 86) +
  small(120, 56, 'palet (armatür)', 'start') +
  small(44, 22, 'geri çekme yayı', 'start') +
  small(206, 196, 'boyunduruk', 'start') +
  tick(204, 193, 193, 180) +
  small(372, 80, 'hareketli kontak', 'start') +
  tick(370, 76, 337, 63) +
  small(258, 166, 'yaylı şerit (COM)', 'start') +
  small(240, 210, 'Bobine akım verilince çekirdek paleti çeker;', 'start') +
  small(240, 222, 'hareketli kontak NC’den ayrılıp NO’ya değer.', 'start'),
  480,
  270,
);

// Şekil 2: sürücü devre ve ölçüm noktaları
const FIG_DRV = svg(
  small(40, 24, '+5 V', 'start') +
  line([[40, 30], [200, 30]]) +
  // bobin
  line([[200, 30], [200, 70]]) +
  `<rect class="sk-s" x="186" y="70" width="28" height="40"/>` +
  small(178, 86, 'K1 bobin', 'end') +
  small(178, 98, '5 V / 70 Ω', 'end') +
  line([[200, 110], [200, 160]]) +
  // serbest geçiş diyodu (katot yukarıda, +5 V tarafında)
  line([[200, 50], [270, 50], [270, 80]]) +
  `<path class="sk-s" d="M262 80 H278 M262 100 H278 L270 80 Z"/>` +
  line([[270, 100], [270, 140], [200, 140]]) +
  `<circle class="sk-d" cx="200" cy="50" r="2.6"/><circle class="sk-d" cx="200" cy="140" r="2.6"/>` +
  small(284, 88, 'D1 1N4148', 'start') +
  small(284, 100, '(katot +5 V’ta)', 'start') +
  // transistör
  npn(176, 186, 'Q1') +
  gnd(200, 212) +
  res(90, 186, 'Rb', '680 Ω–1 kΩ') +
  line([[150, 186], [176, 186]]) +
  line([[40, 186], [90, 186]]) +
  small(40, 178, 'GPIO 3,3 V', 'start') +
  // ölçüm notları
  small(232, 162, 'V_CE: kesimde ≈ 5 V,', 'start') +
  small(232, 174, 'iletimde ≤ 0,2 V', 'start') +
  small(120, 222, 'V_BE ≈ 0,65–0,75 V', 'middle') +
  // kontak tarafı
  `<path class="sk-s" d="M380 40 V70 M380 130 V160 M380 130 L396 76"/>` +
  `<circle class="sk-d" cx="380" cy="70" r="2.6"/><circle class="sk-d" cx="380" cy="130" r="2.6"/>` +
  small(388, 44, 'NO', 'start') +
  small(388, 160, 'COM', 'start') +
  small(380, 186, 'K1 kontağı (yük devresi)'),
  460,
  240,
);

// Şekil 3: bobin kesilince kolektör gerilimi (temsili)
const FIG_SPIKE = plot({
  series: [
    { fn: (t) => (t < 0 ? 0.1 : 5 + 0.7 * Math.exp(-t / TAU)), label: 'diyotlu: ≈ 5,7 V' },
    { fn: (t) => (t < 0 ? 0.1 : 5 + 75 * Math.exp(-t / 0.12)), label: 'diyotsuz: sıçrama', n: 400 },
  ],
  x0: -1,
  x1: 6,
  y0: 0,
  y1: 80,
  xlabel: 'transistör kesildikten sonra süre (ms)',
  ylabel: 'V_CE (V)',
  hlines: [{ y: 45, label: 'BC547 V_CEO = 45 V' }],
  w: 460,
  h: 220,
});

// Şekil 4: gerilim düşümü yöntemiyle kontak direnci
const FIG_CR = svg(
  box(20, 50, 120, 70, 'Ayarlı kaynak') +
  small(80, 82, 'akım sınırı 1,00 A') +
  small(80, 96, 'gerilim 5 V') +
  `<path class="w-dcp" d="M140 70 H300 V110"/>` +
  `<path class="w-dcm" d="M140 105 H160 V170 H380 V110"/>` +
  // kapalı kontak
  `<circle class="sk-d" cx="300" cy="110" r="3"/><circle class="sk-d" cx="380" cy="110" r="3"/>` +
  `<path class="sk-s" d="M300 110 L376 104"/>` +
  small(300, 128, 'COM') +
  small(390, 128, 'NO', 'start') +
  // mV ölçer ayrı problarla
  meter(340, 40, 'mV') +
  `<path class="sk-s" d="M330 50 L306 106 M350 50 L374 106"/>` +
  small(362, 36, 'ayrı problar,', 'start') +
  small(362, 48, 'doğrudan uçlara', 'start') +
  box(270, 180, 140, 30, '', true) +
  small(340, 199, 'bobin 5 V ile çekili') +
  small(30, 150, 'R = V / I', 'start') +
  small(30, 164, `${fmt(VDROP_NEW, 0)} mV / 1 A = ${fmt(RNEW * 1000, 0)} mΩ`, 'start'),
  480,
  220,
);

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        {
          p: 'Röle, küçük bir akımla (bobin akımı) büyük ya da yalıtılmış bir akımı (kontak akımı) açıp kapayan elektromekanik bir anahtardır. Kombi ve klima kartlarında, çamaşır ve bulaşık makinelerinde, buzdolabı kompresör devresinde, araç elektriğinde (far, korna, fan), UPS’lerde, akıllı ev modüllerinde ve endüstriyel kumanda kartlarında karşına sürekli çıkar. Hareketli parçası ve ark yapan kontakları olduğu için kartın en çok yıpranan parçalarından biridir.',
        },
        { h: 'Şikâyet nasıl gelir?' },
        {
          list: [
            '**“Tık sesi geliyor ama cihaz çalışmıyor”:** Bobin çekiyor, palet hareket ediyor; ama kontaklar yanmış, karbonlaşmış ya da aşınmış olduğu için akım geçmiyor. Kontak direnci yüksek.',
            '**“Hiç tık sesi yok”:** Bobin kopuk, bobine gerilim gelmiyor (sürücü transistör, ULN2003 tipi sürücü entegresi, mikrodenetleyici çıkışı ya da 12 V hattı arızalı) ya da palet mekanik olarak sıkışmış.',
            '**“Cihaz kapanmıyor, fişten çekmeden durmuyor”:** Kontaklar birbirine **kaynamış (yapışmış)**. Özellikle kompresör, ısıtıcı rezistans ve LED sürücülü aydınlatma yüklerinde sık görülür. Tehlikeli bir arızadır: ısıtıcı durmaz.',
            '**“Bazen çalışıyor, bazen çalışmıyor; vurunca düzeliyor”:** Kontak yüzeyi kısmen yanmış ya da oksitlenmiş, palet yarı yolda kalıyor ya da röle bacak lehimleri çatlamış (bkz. **Soğuk ve çatlak lehim**).',
            '**“Röle titriyor, vızıldıyor (cızırtı, takırtı)”:** Bobin gerilimi düşük (besleme kondansatörü kurumuş, regülatör zayıf), AC bobinde gölge halkası kırık ya da sürücü PWM/gürültülü.',
            '**“Kartta yanık koku, röle kapağı kahverengileşmiş”:** Aşırı akım ya da yüksek kontak direnci sebebiyle ısınma; röle altındaki kart da kararmış olabilir.',
          ],
        },
        { h: 'Gözle, kulakla, burunla ilk kontrol' },
        {
          steps: [
            'Cihaz çalışırken (güvenli ise) rölenin “tık” sesini dinle. Komut verildiğinde tek ve net bir tık gelmeli; ses yoksa sorun bobin tarafında, ses var ama yük çalışmıyorsa sorun kontak tarafındadır. Bu tek gözlem arızayı ikiye böler.',
            'Enerjiyi kes. Şeffaf kapaklı rölelerde kontakların rengine bak: parlak gümüş gri normal, siyah-kahverengi yanık izi ve kontak çevresinde metal sıçrantısı aşırı ark demektir.',
            'Kapağın üstündeki yazıyı oku: bobin gerilimi (ör. 5 VDC, 12 VDC, 24 VDC, 230 VAC), kontak değeri (ör. 10 A 250 VAC / 10 A 30 VDC), kontak düzeni (1 Form A, 1 Form C). Yedek parça seçiminde bunlar lazım.',
            'Röle bacaklarının lehimine bak: güç kontak bacaklarında halka çatlağı ve kararmış ped çok sık görülür; kalın akım kartı ısıtır, lehim yorulur.',
            'Kokla: yanık bakalit ya da yanık lak kokusu, kontak veya kart ısınmasına işarettir.',
          ],
        },
        {
          p: '**🔬 Simülatörde dene** düğmesiyle bu arızayı (bobini kopuk röle modülü) devrede ölçerek bulabilirsin; yukarıdaki **3B tezgâhta** ise rölenin sökülüp bobin ve kontak ölçümünün nasıl yapıldığını adım adım izleyebilirsin.',
        },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { h: 'Röle nasıl çalışır?' },
        { fig: FIG_PARTS, caption: 'Şekil 1 — Monostabil bir rölenin yapısı. Bobine akım verilince manyetik çekirdek paleti çeker, palete bağlı hareketli kontak NC’den ayrılıp NO’ya geçer. Akım kesilince yay paleti geri çeker.' },
        {
          p: 'Bobinden akan akım, demir çekirdekte manyetik alan oluşturur. Alan, menteşeli demir **paleti** (armatür) çekirdeğe doğru çeker. Palete bağlı yaylı metal şerit ucundaki **hareketli kontak** (COM) dinlenme hâlinde **NC** (normalde kapalı) kontağına değer; röle çekince ayrılıp **NO** (normalde açık) kontağına değer. Bobin akımı kesilince geri çekme yayı paleti eski yerine götürür. Bobin tarafı ile kontak tarafı arasında elektriksel bağlantı yoktur; bu sayede 3,3 V’luk bir mikrodenetleyici, 230 V’luk bir ısıtıcıyı güvenle açıp kapatabilir.',
        },
        {
          p: 'Röleyi çektirmek için bobin geriliminin belirli bir eşiği aşması gerekir: buna **çekme gerilimi** (must operate) denir ve genellikle nominal gerilimin **%70–75’i** kadardır. Çekmiş röleyi bırakmak için gerilim **bırakma geriliminin** (must release) altına inmelidir; bu da nominalin **%5–10’u** civarındadır. Aradaki fark, yarı yarıya düşük bir beslemede bile rölenin çekili kalmasını sağlar ama çekmeye yetmez; titreyen röle şikâyetinin nedeni çoğu zaman budur.',
        },
        {
          table: {
            head: ['Bobin', 'Tipik direnç', 'Akım', 'Güç', 'Çekme (≈ %75)', 'Bırakma (≈ %10)'],
            rows: COIL_ROWS,
          },
        },
        { h: 'Bozulma mekanizmaları' },
        {
          list: [
            '**Kontak arkı ve aşınma:** Akım taşıyan kontak açılırken aralarında ark oluşur. Ark birkaç bin derecelik bir plazmadır; kontak yüzeyinden metal koparır (oyuk, pitting), başka yere yığar (tepe) ve karbonlu bir tabaka bırakır. Kontak direnci zamanla 20–50 mΩ’dan yüzlerce mΩ’a çıkar. Endüktif yükte (motor, kompresör, kontaktör bobini, selenoid valf) ve DC yükte ark çok daha güçlüdür, çünkü DC’de akım sıfırdan geçmez ve ark kendiliğinden sönmez.',
            '**Kontak kaynaması (yapışma):** Kapanma anında yük çok büyük ani akım (inrush) çekerse kontaklar ilk temasta zıplar (bounce) ve her zıplamada mikroskobik ark oluşur; erimiş metal kontaklar oturduğunda soğuyup onları kaynatır. Akkor lambalar, kapasitif girişli LED sürücüler ve anahtarlamalı güç kaynakları, motorlar bunun başlıca nedenidir.',
            '**Bobin kopması:** Bobin, 0,03–0,1 mm’lik ince emaye bakır telden sarılır. Aşırı gerilim, nem ile gelen korozyon, termal döngü ya da sargı ucunun lehiminde kopma bobini açık devre yapar. 230 VAC bobinli rölelerde şebeke sıçramaları da sargıyı deler.',
            '**Bobin sarımlarında kısa devre:** Aşırı ısınan bobinde emaye vernik bozulur, komşu sarımlar birbirine değer. Direnç düşer, akım artar, ısınma daha da artar; sonunda bobin yanar.',
            '**Sürücü tarafı arızaları:** Serbest geçiş diyodu (flyback) olmayan ya da kopmuş bir devrede, transistör her kesildiğinde bobin onlarca-yüzlerce voltluk bir ters gerilim üretir ve transistörü delip kısa devre yapar. Sonuç: röle sürekli çekili kalır ve arıza “röle bozuk” sanılır.',
            '**Mekanik sıkışma:** Toz, böcek (özellikle klima dış ünite kartlarında karınca!), erimiş plastik ya da eğilmiş palet hareketi engeller.',
            '**Kontakta oksit ve “kuru devre” sorunu:** Çok küçük akımları (ör. 1–10 mA sinyal) anahtarlayan güç rölelerinde, kontak yüzeyindeki oksidi yakacak kadar ark olmadığı için temas kötüleşir. Bu tür devreler altın kaplamalı sinyal rölesi ister.',
          ],
        },
        { h: 'Zincirleme arızalar ve kök neden' },
        {
          p: 'Röle bir sonuçtur; çoğu zaman bir **kök neden** onu bozmuştur ve o neden giderilmezse yeni röle de kısa sürede aynı yere gider:',
        },
        {
          list: [
            '**Kontaklar yanmışsa:** Yük olması gerekenden fazla akım çekiyor olabilir (kompresör rulmanı sıkışmış, ısıtıcı rezistans kısa devre, motor kondansatörü bozuk). Yükü de ölç.',
            '**Kontaklar kaynamışsa:** Yüke ani akım sınırlayıcı (NTC termistör) gerekiyordu ama yok ya da kendisi kısa devre olmuş; ya da röle yükün ani akımına göre zayıf seçilmiş.',
            '**Bobin yanmışsa:** Bobin besleme gerilimi yüksek (12 V röleye arızalı regülatör yüzünden 16–18 V geliyor) ya da yanlış gerilimli yedek takılmış.',
            '**Röle hiç bırakmıyorsa:** Kontaklar değil, sürücü transistör kısa devre olabilir; onu da flyback diyodunun kopuk ya da eksik olması bozmuş olabilir. İkisini birlikte değiştir.',
            '**Röle kontakları sürekli ark yapıp kartı kararttıysa:** Kartta karbonlaşmış bir iletken yol oluşmuş olabilir; o bölge kazınıp temizlenmeden yeni röle takılırsa şebeke kaçağı ve yangın riski devam eder.',
          ],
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
              ['Multimetre (Ω, diyot, DC V, süreklilik)', 'Bobin direnci, kontak sürekliliği, sürücü transistör', 'Direnç kipinde prob uçlarını önce birbirine değdirip prob direncini not al'],
              ['Ayarlı güç kaynağı (akım sınırlı)', 'Röleyi karttan ayrı çektirmek; gerilim düşümü yöntemiyle kontak direnci', '5/12/24 V ve 1–3 A sınır yeterli'],
              ['Havya 350–380 °C, lehim pompası, lehim fitili, flux', 'THT röle bacaklarını sökmek', 'Güç bacakları büyük bakır alanlara bağlı: geniş uç'],
              ['Pens ampermetre (AC/DC)', 'Yükün çektiği akım ve ani akım', 'Kök neden için şart'],
              ['Seri lamba (ampul ile deneme) ve ayırma trafosu', 'Şebeke tarafı olan kartta ilk enerji', 'Bkz. **Tamirde güvenlik**'],
              ['İzopropil alkol, fırça, kazıyıcı', 'Kararmış kart yüzeyi ve flux temizliği', 'Karbonlaşmış bölgeyi kazı'],
              ['Yedek röle, 1N4148 / 1N4007 diyot, BC337 / 2N2222 tipi transistör', 'Değiştirme', 'Bobin gerilimi ve bacak düzeni birebir'],
              ['RC snubber (100 Ω + 100 nF X2) ve varistör (275 VAC)', 'Endüktif AC yüklerde ark bastırma', 'X2 sınıfı kondansatör şart'],
            ],
          },
        },
        { h: 'Güvenlik' },
        {
          steps: [
            '**Şebeke gerilimi:** Röle kartlarının büyük çoğunluğunda kontak tarafı 230 V AC taşır. Kartı fişten çek; yalnız anahtarı kapatmak yetmez, çünkü faz kontak tarafında kalabilir. Aynı kartta anahtarlamalı güç kaynağı varsa bulk kondansatörde **≈ 325 V DC** bulunabilir; ölçüp boşalt.',
            '**Kaynamış kontak, durmayan yük demektir:** Isıtıcı, rezistans ya da motor, cihaz “kapalı” görünse bile çalışmaya devam edebilir. Tamire başlamadan önce cihazı fişten çek ve ısıtıcı yüzeylerin soğumasını bekle.',
            '**Canlı kartta ölçüm gerekiyorsa** ayırma (izolasyon) trafosu ile besle, tek elle ölç, probları kartta önceden yerleştir, sonra enerji ver.',
            '**Kontrol tarafı ESD’ye duyarlıdır:** Röleyi süren mikrodenetleyici ve sürücü entegresi için antistatik bileklik kullan.',
            '**Toprak hattını iptal etme:** Çamaşır makinesi, fırın gibi metal gövdeli cihazlarda toprak bağlantısını sökme; tamir sonunda yerine tak ve sürekliliğini ölç.',
          ],
        },
        {
          box: 'warn',
          text: 'Kaynamış röleyi kapağına vurarak “açmak” ya da kontakları zımparalayıp yerine takmak geçici bir çözümdür ve yük durmayabileceği için tehlikelidir. Kaynamış röle değişir; kaynatan sebep de bulunur.',
        },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { fig: FIG_DRV, caption: 'Şekil 2 — Tipik röle sürücüsü: GPIO → Rb → NPN transistör → bobin. Bobine ters paralel bağlı D1 (katot +5 V’ta) serbest geçiş diyodudur. Sağda K1’in kontağı: bobinle elektriksel bağı yoktur, yalnız palet üzerinden mekanik olarak hareket eder.' },
        { h: 'A. Bobin tarafı (tık sesi yoksa)' },
        {
          steps: [
            '**Bobin gerilimini ölç (canlı, güvenliyse):** Multimetreyi DC V kipine al, kırmızı probu bobinin +5 V ucuna, siyahı diğer ucuna (kolektöre) koy. Komut verilince **4,8–5,0 V** görmelisin. Görüyorsan ve tık yoksa bobin kopuk ya da röle mekanik sıkışmış. 0 V görüyorsan sorun sürücüde.',
            '**Sürücü transistörü ölç:** Siyah prob GND’de: komut yokken kolektörde ≈ 5 V, komut verilince **≤ 0,2 V** (doyum). Komut varken kolektör 5 V’ta kalıyorsa: bazdaki gerilime bak. Baz–emiter **0,65–0,75 V** ise transistör açık devre bozuk; 0 V ise GPIO ya da Rb sorunlu. Komut yokken de kolektör 0 V ise transistör kısa devre: röle hep çekili kalır.',
            '**Enerjiyi kes, bobin direncini ölç:** Direnç kipinde iki bobin ucu arası. 5 V bobinde **60–80 Ω**, 12 V bobinde **≈ 400 Ω** normaldir (tabloya bak). **OL** → bobin kopuk. Nominalin yarısı ya da daha azı → sarımlarda kısa devre.',
            '**Flyback diyodunu ölç:** Diyot kipinde, kırmızı anotta (kolektör tarafı) siyah katotta (+5 V tarafı): **0,5–0,7 V**; ters yönde OL. Devre içinde bobin diyoda paralel olduğu için ters yönde OL yerine bobin direncini (≈ 70 Ω) görürsün; bu normaldir. İleri yönde 0,00 V ve bip → diyot kısa devre (bobin de kısa devre görünür!). Emin olmak için diyodun bir bacağını kaldır.',
            '**Röleyi karttan ayrı dene:** Söktüğün röleyi ayarlı güç kaynağından nominal bobin gerilimiyle, akım sınırı 100–200 mA olacak şekilde besle. Tık sesini dinle, bobin akımını oku: 5 V bobin için ≈ 70 mA.',
          ],
        },
        { h: 'B. Kontak tarafı (tık var ama yük çalışmıyor ya da durmuyor)' },
        {
          steps: [
            '**Kontak sürekliliği:** Röle çekili değilken COM–NC arası bip ve < 0,2 Ω; COM–NO arası OL olmalı. Bobini nominal gerilimle çektir: COM–NO bip ve < 0,2 Ω, COM–NC OL.',
            '**Kaynama testi:** Bobin enerjisizken COM–NO arası 0 Ω ve bip veriyorsa NO kontağı kaynamıştır. Bobini birkaç kez çektirip bırak; değişmiyorsa kesin.',
            '**Kontak direnci (gerilim düşümü yöntemi):** Multimetrenin Ω kipi 0,1 Ω altını güvenilir ölçemez, prob direnci de karışır. Bunun yerine ayarlı kaynağı **1,00 A** akım sınırına ayarla, COM ve NO’dan geçir (kaynak akım sınırı kipine geçer), multimetreyi mV kipinde **ayrı problarla doğrudan kontak bacaklarına** koy. Okunan mV, mΩ cinsinden kontak direncidir (1 A’de 1 mV = 1 mΩ).',
            '**Kontak tarafını yük altında karşılaştır (canlı, ayırma trafosuyla):** Röle çekiliyken COM–NO arası AC gerilim: sağlam kontakta birkaç mV–yüz mV; yanmış kontakta volt düzeyi (ör. 230 V devrede 2–20 V). Kontakta volt düşüyorsa orada güç harcanıyor demektir.',
            '**Yükü ölç:** Pens ampermetreyle yük akımını ve mümkünse ani akımı ölç; rölenin etiket değeriyle karşılaştır.',
          ],
        },
        { fig: FIG_CR, caption: 'Şekil 3 — Kontak direncinin gerilim düşümü yöntemiyle ölçülmesi: kaynak 1 A akım sınırında, mV ölçer ayrı problarla doğrudan kontak bacaklarında. Prob ve kablo direnci ölçüme karışmaz.' },
        {
          table: {
            head: ['Ölçüm', 'Sağlam', 'Arızalı', 'Anlamı'],
            rows: [
              ['Bobin direnci (5 V)', '60–80 Ω', 'OL', 'Bobin kopuk'],
              ['Bobin direnci (5 V)', '60–80 Ω', '< 35 Ω', 'Sarım kısa devresi'],
              ['Bobin uçlarında V (komutlu)', '4,8–5,0 V', '0 V', 'Sürücü, GPIO ya da besleme arızası'],
              ['V_CE (komutlu)', '≤ 0,2 V', '≈ 5 V', 'Transistör açık devre ya da baz akımı yok'],
              ['V_CE (komutsuz)', '≈ 5 V', '≈ 0 V', 'Transistör kısa devre: röle hep çekili'],
              ['Flyback diyot (diyot kipi)', '0,5–0,7 V / OL', '0,00 V bip', 'Diyot kısa devre'],
              ['COM–NO (enerjisiz)', 'OL', '0 Ω bip', 'Kontak kaynamış'],
              ['Kontak direnci, 1 A’de', `≤ 100 mV (≤ 100 mΩ), yenisi ≈ ${fmt(VDROP_NEW, 0)} mV`, '≥ 150 mV ya da değişken', 'Kontak yanmış / oksitli'],
            ],
          },
        },
        {
          example: {
            title: 'Örnek 1 — Sürücü baz direncini kontrol etmek',
            q: `Bir ${VCOIL} V, ${RCOIL} Ω bobinli röle, ${fmt(VGPIO, 1)} V’luk bir mikrodenetleyici çıkışından NPN transistörle sürülüyor. Transistörün doyuma girmesi için baz direnci en fazla ne olabilir? Kartta 10 kΩ takılı; neden röle titriyor olabilir?`,
            given: [`V<sub>bobin</sub> = ${VCOIL} V, R<sub>bobin</sub> = ${RCOIL} Ω`, `V<sub>GPIO</sub> = ${fmt(VGPIO, 1)} V, V<sub>BE</sub> ≈ ${fmt(VBE, 1)} V`, `Doyum için zorlanmış kazanç β = ${BETA_F}`],
            steps: [
              `Bobin akımı: I<sub>C</sub> = ${VCOIL} / ${RCOIL} = **${fmt(IC * 1000, 1)} mA**.`,
              `Gereken baz akımı: I<sub>B</sub> = I<sub>C</sub> / β = ${fmt(IC * 1000, 1)} / ${BETA_F} = **${fmt(IB * 1000, 2)} mA**.`,
              `Baz direnci: R<sub>B</sub> = (${fmt(VGPIO, 1)} − ${fmt(VBE, 1)}) / ${fmt(IB * 1000, 2)} mA = **${fmt(RB, 0)} Ω**. Bir alt standart değer: ${fmt(RB_STD, 0)} Ω (I<sub>B</sub> = ${fmt(IB_STD * 1000, 2)} mA).`,
              `10 kΩ ile I<sub>B</sub> = 2,6 V / 10 kΩ = 0,26 mA; kazancı 100 olan transistör en fazla 26 mA verebilir, bobin ${fmt(IC * 1000, 0)} mA ister. Transistör doyuma girmez, bobin gerilimi çekme eşiğinin çevresinde kalır, röle titrer ve transistör ısınır.`,
            ],
            result: `R<sub>B</sub> ≤ ${fmt(RB, 0)} Ω olmalı; pratikte ${fmt(RB_STD, 0)} Ω–1 kΩ kullanılır. Kartta yanlış değer takılmışsa (önceki tamirden kalma) asıl arıza budur.`,
          },
        },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: 'Doğru yedek röleyi seç' },
        {
          table: {
            head: ['Özellik', 'Örnek', 'Dikkat'],
            rows: [
              ['Bobin gerilimi ve türü', '5 VDC, 12 VDC, 24 VDC, 230 VAC', 'Birebir aynı olmalı; 12 V yerine 5 V bobin yanar, 24 V bobin hiç çekmez'],
              ['Bobin gücü / hassasiyet', 'Standart 360–450 mW, hassas 200 mW', 'Sürücü akımı sınırlıysa düşük güçlü (hassas) bobin gerekir'],
              ['Kontak düzeni', '1 Form A (SPST-NO), 1 Form C (SPDT), 2 Form C (DPDT)', 'NC bacağı kullanılmasa da ayak izi uymalı'],
              ['Kontak AC değeri', '10 A 250 VAC, 16 A 250 VAC', 'Rezistif yük içindir; motor/endüktif yükte değeri düşür'],
              ['Kontak DC değeri', '10 A 30 VDC; 110 VDC’de çoğu zaman yalnız 0,3–0,5 A', 'DC arkı sönmez: yüksek DC gerilimde akım değeri hızla düşer'],
              ['Ani akım dayanımı', 'TV-5, TV-8 sınıfı, AgSnO₂ kontak', 'LED sürücü, SMPS ve lamba yükünde kaynamaya dayanıklı'],
              ['Kontak malzemesi', 'AgNi (genel), AgSnO₂ (ani akım), altın kaplama (sinyal)', 'Küçük sinyal için güç rölesi kullanma'],
              ['Bacak düzeni ve boyut', 'Kart ayak izi, bacak aralığı', 'Aynı kılıfta farklı bacak sırası olabilir; veri yaprağına bak'],
              ['Tip', 'Monostabil / tutmalı (latching), mekanik / katı hâl (SSR)', 'Tutmalı röle bobini darbeyle sürülür; monostabil yerine takılmaz'],
            ],
          },
        },
        { h: 'Sökme ve takma' },
        {
          steps: [
            'Kartı fişten çek, varsa bulk kondansatörün boşaldığını ölç.',
            'Röle bacaklarının üstüne flux sür, az miktar taze lehim ekle (eski kurşunsuz lehim daha kolay akar).',
            'Geniş uçlu havyayla (370–380 °C) her bacağı ısıt ve lehim pompasıyla çek. Güç bacakları kalın bakır alanlara bağlıdır; ısıyı tutamıyorsa önce bacağı ısıtıp sonra pompayı tetikle, gerekirse fitil kullan.',
            'Tüm bacaklar boşalınca röleyi hafifçe sağa-sola oynat; bir bacak hâlâ yapışıksa zorlama, tekrar boşalt. Zorlanırsa delik kaplaması (via) kopar.',
            'Delikleri ve pedleri lupla incele. Kararmış, karbonlaşmış kart yüzeyi varsa kazıyıcıyla temiz cam elyafa kadar kazı, izopropil alkolle temizle. Kalkmış güç pedini kalın bir köprü teli ile yoluna bağla (bkz. **Kopmuş yol ve kalkmış ped**).',
            'Yeni röleyi yerleştir; kartla arasında boşluk kalmasın. Önce iki köşe bacağını lehimle, rölenin düz oturduğunu kontrol et, sonra diğerlerini lehimle.',
            'Güç bacaklarında lehim, bacağı tamamen sarmalı ve iç bükey (konkav) bir koni oluşturmalı; delik arkadan da dolu olmalı. Yetersiz lehim, yüksek akımda ısınır ve aynı arızayı tekrar doğurur.',
            '**Sürücü tarafını yenile:** Flyback diyodunu (1N4148 ya da 1N4007) ve sürücü transistörü ölç; şüpheliyse ikisini de değiştir. Diyodun yönüne dikkat: katot +V tarafına.',
            'Flux artığını izopropil alkolle temizle.',
          ],
        },
        { h: 'Ark bastırma: snubber ve varistör' },
        {
          p: 'Endüktif bir AC yükü (motor, kontaktör bobini, selenoid valf, pompa) anahtarlayan rölelerde kontak ömrünü uzatmak için kontaklara paralel bir **RC snubber** (tipik 100 Ω 0,5 W + 100 nF X2 sınıfı) ya da yüke/kontağa paralel bir **varistör** (MOV, 230 V şebekede 275 VAC sınıfı) bağlanır. Snubber açılma anında bobinin enerjisini kondansatöre aktararak ark gerilimini düşürür; varistör ise belirli bir gerilimin üzerindeki sıçramaları kırpar. DC endüktif yükte en etkili çözüm yük bobinine ters paralel diyottur (rölenin kendi bobinindeki gibi).',
        },
        {
          formula: 'X<sub>C</sub> = 1 / (2π · f · C),   I<sub>kaçak</sub> = V / X<sub>C</sub>',
          where: `f = 50 Hz, C = 100 nF için X<sub>C</sub> ≈ ${fmt(XC / 1000, 1)} kΩ; 230 V’ta kaçak akım ≈ ${fmt(I_LEAK, 1)} mA.`,
        },
        {
          box: 'note',
          title: 'Snubber kaçağı',
          text: `RC snubber kontak açıkken de ${fmt(I_LEAK, 1)} mA civarında AC akım geçirir. Bu akım küçük bir LED lambayı sönükçe yakmaya ya da kapalı göstergeyi titretmeye yetebilir. Müşteri “kapalıyken lamba hafif yanıyor” derse bunu düşün; snubber yük yerine bobinli yükün uçlarına alınabilir.`,
        },
        { fig: FIG_SPIKE, caption: `Şekil 4 — Transistör kesildikten sonra kolektör gerilimi (temsili). Diyotlu devrede gerilim besleme + 0,7 V’ta sınırlanır, bobin akımı ≈ ${fmt(TAU, 1)} ms zaman sabitiyle söner. Diyotsuz devrede bobin, akımı sürdürmek için gerilimi transistörün dayanımını aşan değerlere çıkarır.` },
        {
          box: 'tip',
          title: 'Diyot röleyi yavaşlatır',
          text: 'Flyback diyodu bobin akımını yavaş söndürdüğü için röle 1–2 ms yerine 5–10 ms’de bırakır; kontaklar daha yavaş ayrılır ve DC yükte ark biraz uzar. Hızlı bırakma gereken yerlerde diyoda seri bir zener (ör. 12–24 V) eklenir: kolektör gerilimi V + V<sub>Z</sub>’de kırpılır, akım çok daha hızlı söner. Kartta zener varsa yerine düz diyotla köprüleme yapma.',
        },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        {
          steps: [
            '**Enerjisiz kontroller:** COM–NO arası OL, COM–NC arası bip; bobin uçları arası nominal direnç; kontak bacakları ile bobin bacakları arası OL (yalıtım).',
            '**Bobini ayrı besle:** Kartın kontrol tarafını ayarlı kaynaktan, akım sınırı bobin akımının ≈ 2 katı olacak şekilde ver (5 V röle için 150 mA). Komut ver: tık sesi, COM–NO bip, akım ≈ 70 mA.',
            '**Çekme ve bırakma gerilimi:** Bobin gerilimini 0’dan yavaşça artır; röle nominalin %75’inden önce çekmeli. Sonra azalt; %10 civarında bırakmalı. Çekme gerilimi nominale çok yakınsa düşük beslemede titreme olur.',
            '**İlk şebeke enerjisi:** Şebeke tarafı olan kartı önce **seri lamba** ile (60–100 W akkor ampul) besle. Ampul parlak yanıp sönmüyorsa kısa devre yok demektir. Sonra normal beslemeye geç.',
            '**Yük altında:** Gerçek yükle 10–20 kez aç-kapa yap. Pens ampermetreyle yük akımını ölç, rölenin değeri ile karşılaştır.',
            '**Kontak gerilim düşümü (canlı, ayırma trafosuyla):** Çekili kontakta COM–NO arası AC gerilim, 10 A yükte bile birkaç yüz mV’u geçmemeli.',
            '**Isınma:** 30 dakika yük altında çalıştır; röle gövdesi ve güç bacakları elle tutulabilecek sıcaklıkta (< 60 °C) olmalı. Bacak lehimlerinin çevresi daha sıcaksa lehim ya da ped sorunu var.',
          ],
        },
        {
          calc: {
            title: 'Röle sürücüsü: bobin akımı ve baz direnci',
            inputs: [
              { k: 'vc', label: 'Bobin gerilimi', v: 5, unit: 'V' },
              { k: 'rc', label: 'Bobin direnci', v: 70, unit: 'Ω' },
              { k: 'vg', label: 'Sürücü (GPIO) gerilimi', v: 3.3, unit: 'V' },
              { k: 'b', label: 'Doyum kazancı (β, güvenli: 10–20)', v: 20, unit: '' },
            ],
            out: (v) => {
              const vc = Number(v.vc);
              const rc = Number(v.rc);
              const vg = Number(v.vg);
              const b = Number(v.b);
              if (!(vc > 0) || !(rc > 0) || !(b > 0)) return 'Bobin gerilimi, bobin direnci ve kazanç sıfırdan büyük olmalı.';
              if (!(vg > 0.8)) return 'Sürücü gerilimi en az 0,8 V olmalı (V_BE ≈ 0,7 V aşılmalı).';
              const ic = vc / rc;
              const pc = vc * ic;
              const ib = ic / b;
              const rb = (vg - 0.7) / ib;
              let note = '';
              if (ic > 0.5) note = ' **Bobin akımı 0,5 A üzeri: tek transistör yerine MOSFET ya da güç transistörü kullan.**';
              else if (ic > 0.1) note = ' Akım 100 mA üzeri: BC547 yetmez, BC337 / 2N2222 tipi (800 mA) seç.';
              if (ib > 0.012) note += ' Gereken baz akımı mikrodenetleyici pininin sınırını aşabilir (genelde 8–20 mA): lojik seviyeli MOSFET düşün.';
              return `Bobin akımı **${fmt(ic * 1000, 1)} mA**, bobin gücü **${fmt(pc * 1000, 0)} mW**. Gereken baz akımı ${fmt(ib * 1000, 2)} mA → R<sub>B</sub> en fazla **${fmt(rb, 0)} Ω** (bir alt standart değeri seç). Çekme eşiği ≈ ${fmt(vc * 0.75, 2)} V, bırakma ≈ ${fmt(vc * 0.1, 2)} V.${note}`;
            },
          },
        },
        {
          example: {
            title: 'Örnek 2 — Yanmış kontak ne kadar ısınır?',
            q: `Bir kombi kartında ${IL} A çeken ısıtıcıyı süren röle var. Yeni bir rölenin kontak direnci ${fmt(RNEW * 1000, 0)} mΩ, yanmış rölede ise gerilim düşümü yöntemiyle 1 A’de ${fmt(VDROP_OLD, 0)} mV ölçtün. İki durumda kontakta harcanan gücü karşılaştır.`,
            given: [`I = ${IL} A`, `R<sub>yeni</sub> = ${fmt(RNEW * 1000, 0)} mΩ`, `1 A’de ${fmt(VDROP_OLD, 0)} mV → R<sub>yanmış</sub> = ${fmt(ROLD * 1000, 0)} mΩ`],
            steps: [
              `Yeni röle: P = I² · R = ${IL}² · ${fmt(RNEW, 2)} = **${fmt(PNEW, 2)} W**. Röle bu ısıyı gövdesi ve bacakları üzerinden atabilir.`,
              `Yanmış röle: P = ${IL}² · ${fmt(ROLD, 2)} = **${fmt(POLD, 1)} W**. Bu ısı kontak noktasında yoğunlaşır; kontak daha çok oksitlenir, direnç daha da artar (pozitif geri besleme).`,
              'Isı kontak bacaklarından karta geçer; lehim yumuşar, çatlar, kart kararır. Rölenin plastik kapağı kahverengileşir.',
            ],
            result: `Kontak direncindeki ${fmt(ROLD / RNEW, 0)} katlık artış, ${fmt(POLD / PNEW, 0)} kat fazla ısı demektir. Ölçtüğün ${fmt(VDROP_OLD, 0)} mV değeri sınırın üstünde: röle değişir, güç bacaklarının lehimi ve pedleri de kontrol edilir.`,
          },
        },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        {
          example: {
            title: 'Örnek 3 — Akkor lamba ve LED sürücünün ani akımı',
            q: `${P_LAMP} W, ${V_AC} V’luk akkor bir lambayı süren rölenin kontakları sık sık kaynıyor. Soğuk flaman direnci sıcağın yaklaşık 1/12’si. Tepe gerilimde açılırsa ani akım ne olur?`,
            given: [`P = ${P_LAMP} W, V = ${V_AC} V (tepe ${fmt(V_AC * Math.SQRT2, 0)} V)`, 'R<sub>soğuk</sub> ≈ R<sub>sıcak</sub> / 12'],
            steps: [
              `Sıcak direnç: R = V² / P = ${V_AC}² / ${P_LAMP} = ${fmt(R_HOT, 0)} Ω; nominal akım ${fmt(I_NOM, 2)} A.`,
              `Soğuk direnç ≈ ${fmt(R_COLD, 1)} Ω. Tepe gerilimde ani akım: ${fmt(V_AC * Math.SQRT2, 0)} / ${fmt(R_COLD, 1)} = **${fmt(I_PEAK, 1)} A** (≈ ${fmt(I_PEAK / I_NOM, 0)} kat).`,
              'Anahtarlamalı LED sürücülerde durum daha kötüdür: giriş kondansatörü ilk anda neredeyse kısa devre gibidir ve yüz mikrosaniyeler boyunca 30–60 A çekilebilir.',
            ],
            result: 'Lamba ve LED sürücü yüklerinde kontak akım değerine değil, **ani akım dayanımına** bak (TV-8 sınıfı, AgSnO₂ kontak), gerekirse NTC ani akım sınırlayıcı ya da sıfır geçişte anahtarlayan bir sürücü kullan.',
          },
        },
        {
          box: 'mistake',
          title: 'Kaynamış kontağı zımparalayıp yeniden kullanmak',
          text: 'Kapağı açıp kontağı zımparalamak kaplamayı tamamen kaldırır; röle kısa sürede yeniden kaynar ya da yanar. Ayrıca kapak açıldığı için toz ve nem içeri girer. Röle ucuzdur, değiştir.',
        },
        {
          box: 'mistake',
          title: 'Flyback diyodunu “gereksiz” diye atlamak',
          text: 'Diyot yoksa ya da ters takılmışsa (ters takılınca transistör her açıldığında bobini kısa devre eder, diyot ve transistör yanar), sürücü transistör kısa sürede bozulur. Röleyi değiştirdiğin her kartta diyodu ölç ve yönünü kontrol et.',
        },
        {
          box: 'mistake',
          title: 'Yalnız AC değerine bakarak DC yüke röle seçmek',
          text: '“10 A 250 VAC” yazan röle 48 V DC’de 10 A anahtarlayamaz. DC arkı sıfır geçişi olmadığı için sönmez ve kontağı eritir. DC yükte veri yaprağındaki DC eğrisine bak.',
        },
        {
          box: 'mistake',
          title: 'Röleyi değiştirip yükü kontrol etmemek',
          text: 'Kompresörü sıkışmış bir buzdolabında röleyi değiştirmek, yeni rölenin de birkaç gün içinde yanması demektir. Yük akımını mutlaka ölç.',
        },
        { h: 'Tamir mi, değişim mi?' },
        {
          table: {
            head: ['Durum', 'Karar', 'Gerekçe'],
            rows: [
              ['Röle kontağı yanmış, kart sağlam', 'Röleyi değiştir', 'Ucuz parça, 15 dakikalık iş'],
              ['Röle + sürücü transistör + diyot', 'Üçünü birlikte değiştir', 'Kök neden zinciri; tek parça değişirse arıza döner'],
              ['Kart röle çevresinde karbonlaşmış, yollar yanmış', 'Kazıma + köprü tel ya da kart değişimi', 'Karbonlaşmış yol şebekede kaçak ve yangın riski taşır'],
              ['Röle modülü (ucuz, hazır kart)', 'Modülü değiştir', 'İşçilik modülden pahalı'],
              ['Tutmalı ya da özel kılıflı röle, yedek bulunamıyor', 'Eşdeğer araştır; uymuyorsa kart değişimi', 'Yanlış tip röle güvenlik riski'],
            ],
          },
        },
        { h: 'Önleme ve bakım' },
        {
          list: [
            'Röleyi yükün **gerçek** akımına ve türüne göre seç: rezistif yük için %20–30 pay, endüktif ve kapasitif yük için ani akım değeri.',
            'Endüktif AC yüklerde RC snubber ya da varistör, DC bobinli yüklerde ters paralel diyot kullan.',
            'Sık anahtarlanan yüklerde (ör. saniyede birkaç kez) mekanik röle yerine katı hâl röle (SSR) ya da triyak/MOSFET düşün; SSR’nin ısıl kaybını ve soğutucusunu hesaba kat.',
            'Bobin beslemesinin kararlı olduğundan emin ol; kurumuş besleme kondansatörü rölenin titremesine ve kontak arkına yol açar (bkz. **Şişmiş veya kurumuş elektrolitik kondansatör**).',
            'Nemli ve tozlu ortamlarda (bodrum, dış ünite) kapalı (sızdırmaz, RT III) röle kullan; kart üzerine koruyucu lak uygula ama röle kapağının havalandırma deliğini kapatma.',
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
            '“Tık var, yük yok” kontak tarafı; “tık yok” bobin ya da sürücü tarafı arızasıdır.',
            `5 V bobin ≈ ${RCOIL} Ω ve ≈ ${fmt(IC * 1000, 0)} mA; OL kopuk bobin, nominalin yarısı sarım kısa devresi demektir.`,
            'Kontak direncini multimetrenin Ω kipiyle değil, 1 A akım ve mV ölçümüyle (gerilim düşümü yöntemi) ölç.',
            'Kaynamış kontağın sebebi çoğu zaman ani akımdır: lamba, LED sürücü, SMPS, motor.',
            'Sürücü transistör kısa devre olursa röle hiç bırakmaz; kök neden genellikle eksik ya da bozuk flyback diyodudur.',
            'Yedek seçerken bobin gerilimi, kontak düzeni, AC ve DC kontak değeri, ani akım sınıfı ve bacak düzeni birebir uymalı.',
            'Endüktif AC yükte RC snubber ya da varistör kontak ömrünü uzatır; snubberın kaçak akımını unutma.',
            'Tamirden sonra çekme/bırakma gerilimini, yük altında aç-kapamayı ve 30 dakikalık ısınmayı kontrol et.',
          ],
        },
        {
          check: [
            { q: 'Komut verildiğinde röleden tık sesi geliyor ama kompresör çalışmıyor. Önce hangi tarafı incelersin?', a: 'Kontak tarafını: COM–NO sürekliliği ve kontak direnci (gerilim düşümü yöntemi); ayrıca kompresörün kendisini ve bağlantısını.' },
            { q: '5 V’luk bir rölenin bobininde OL ölçüyorsun. Bu ne anlama gelir?', a: 'Bobin teli ya da sargı ucu kopmuş; röle hiç çekmez ve değişmesi gerekir.' },
            { q: 'Kontak direncini neden multimetrenin direnç kipiyle ölçmek yerine 1 A akım verip mV ölçersin?', a: 'Multimetrenin Ω kipi 0,1 Ω altını güvenilir ölçemez ve prob direnci sonucu bozar; 1 A’de okunan mV doğrudan mΩ değerini verir ve kontağa gerçekçi bir akım uygular.' },
            { q: 'Röle sürekli çekili kalıyor, komutu kessen de bırakmıyor. Hangi iki ihtimali kontrol edersin?', a: 'Kontakların kaynamış olması (bobin enerjisizken COM–NO 0 Ω) ve sürücü transistörün kısa devre olması (komutsuzken V_CE ≈ 0 V).' },
            { q: 'Flyback diyodu ne işe yarar ve yönü nasıl olmalıdır?', a: 'Transistör kesildiğinde bobinin ürettiği ters gerilim sıçramasını sınırlar; katodu +V tarafına, anodu transistör kolektörüne bağlanır.' },
            { q: '“10 A 250 VAC” yazan bir röleyi 48 V DC, 10 A’lik bir motora kullanmak neden yanlıştır?', a: 'DC’de akım sıfırdan geçmediği için ark kendiliğinden sönmez; DC kontak değeri yüksek gerilimde çok düşüktür, kontaklar erir ya da kaynar.' },
            { q: '3,3 V GPIO ile 5 V, 70 Ω bobinli röleyi süren transistörün bazında 10 kΩ var ve röle titriyor. Neden?', a: 'Baz akımı ≈ 0,26 mA, transistör en fazla ≈ 26 mA verebilir; bobin ≈ 71 mA ister. Transistör doyuma girmez, bobin gerilimi çekme eşiğinin çevresinde kalır. R_B ≈ 680 Ω yapılmalı.' },
            { q: 'Kontaklara paralel 100 nF X2 snubber bağlandıktan sonra kapalıyken LED lamba hafif yanıyor. Neden?', a: `Kondansatör 50 Hz’de ≈ ${fmt(XC / 1000, 1)} kΩ reaktans gösterir ve kontak açıkken ≈ ${fmt(I_LEAK, 1)} mA kaçak akım geçirir; bu akım LED sürücüyü sönükçe çalıştırmaya yeter.` },
          ],
        },
      ],
    },
  ],
};
