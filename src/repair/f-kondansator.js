// Tamir Atölyesi — Şişmiş veya kurumuş elektrolitik kondansatör
import { svg, line, res, cap, ind, text, small, tick, box, probe } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
const VPK = Math.SQRT2 * 230;
const P_OUT = 60;
const EFF = 0.85;
const P_IN = P_OUT / EFF;
const V_AVG = 300; // bulk ortalama (yaklaşık)
const I_BULK = P_IN / V_AVG; // bulk’tan çekilen ortalama akım
const ripBulk = (cUF) => I_BULK / (2 * 50 * cUF * 1e-6); // tam dalga, 100 Hz
const C_GOOD = 68;
const C_BAD = 30;
const RIP_GOOD = ripBulk(C_GOOD);
const RIP_BAD = ripBulk(C_BAD);
const VALLEY_GOOD = VPK - RIP_GOOD;
const VALLEY_BAD = VPK - RIP_BAD;
// çıkış tarafı (12 V 5 A flyback)
const I_PK = 12; // ikincil tepe akımı (A)
const I_RMS = 4; // kondansatörün dalgalanma akımı etkin (A)
const ESR_GOOD = 0.03;
const ESR_BAD = 0.6;
const VR_GOOD = I_PK * ESR_GOOD;
const VR_BAD = I_PK * ESR_BAD;
const PH_GOOD = I_RMS * I_RMS * ESR_GOOD;
const PH_BAD = I_RMS * I_RMS * ESR_BAD;
// ömür (10 °C kuralı)
const life = (l0, tr, ta) => l0 * 2 ** ((tr - ta) / 10);
const L105 = life(2000, 105, 65);
const L85 = life(2000, 85, 65);
const L105_85 = life(2000, 105, 85);
// gerilim payı örneği
const V_WORK = 12.3;
const V_MIN_RATED = V_WORK * 1.25;
const STD_V = [6.3, 10, 16, 25, 35, 50, 63, 100, 160, 200, 250, 400, 450];
const V_PICK = STD_V.find((v) => v >= V_MIN_RATED);
// boşaltma
const E_BULK = 0.5 * C_GOOD * 1e-6 * VPK * VPK;

// ---------------------------------------------------------------- şekiller
const canFig = (x, y, bad) => {
  const top = bad ? `<path class="sk-s" d="M${x} ${y + 14} Q${x + 35} ${y - 10} ${x + 70} ${y + 14}"/>` : `<path class="sk-s" d="M${x} ${y + 14} H${x + 70}"/>`;
  let s = `<path class="sk-s" d="M${x} ${y + 14} V${y + 130} H${x + 70} V${y + 14}"/>` + top;
  // havalandırma çentiği (üstten bakış simgesi değil, kesitte çizgi)
  s += `<path class="sk-s hb-dash" d="M${x + 8} ${y + 34} H${x + 62}"/>`;
  // sargı (anot/katot folyo + kâğıt)
  s += `<rect class="hb-fill" x="${x + 10}" y="${y + 40}" width="50" height="76"/>`;
  for (let i = 0; i < 5; i++) s += `<path class="sk-s" d="M${x + 15 + i * 10} ${y + 42} V${y + 114}"/>`;
  // lastik tıpa
  s += `<rect class="${bad ? 'hb-danger' : 'hb-zone'}" x="${x + 2}" y="${y + 118}" width="66" height="12"/>`;
  s += line([[x + 22, y + 130], [x + 22, y + 156]]) + line([[x + 48, y + 130], [x + 48, y + 156]]);
  if (bad) s += `<rect class="hb-danger" x="${x + 6}" y="${y + 156}" width="58" height="6" rx="3"/>` + `<rect class="hb-danger" x="${x + 10}" y="${y + 40}" width="50" height="76"/>`;
  return s;
};
const figCan = svg(
  canFig(60, 30, false) +
    text(95, 22, 'Sağlam') +
    small(150, 48, 'düz kapak', 'start') +
    small(150, 67, 'havalandırma çentiği', 'start') +
    small(150, 110, 'folyo + elektrolitli kâğıt', 'start') +
    small(150, 153, 'lastik tıpa', 'start') +
    tick(146, 64, 128, 64) +
    tick(146, 150, 128, 152) +
    canFig(330, 30, true) +
    text(365, 22, 'Şişmiş / sızdırmış') +
    small(412, 48, 'kubbeleşmiş kapak', 'start') +
    small(412, 110, 'kurumuş elektrolit', 'start') +
    small(412, 152, 'tıpa itilmiş', 'start') +
    small(412, 170, 'kahverengi sızıntı', 'start') +
    tick(410, 168, 396, 188),
  520,
  200,
);

const figEq = svg(
  line([[20, 70], [50, 70]]) +
    cap(50, 70, 'C', '68 µF') +
    line([[90, 70], [110, 70]]) +
    res(110, 70, 'ESR', '0,03→0,6 Ω') +
    line([[170, 70], [190, 70]]) +
    ind(190, 70, 'ESL', '10–30 nH') +
    line([[250, 70], [280, 70]]) +
    res(280, 70, 'R kaçak', 'MΩ') +
    line([[340, 70], [360, 70]]) +
    `<rect class="sk-s hb-dash" x="40" y="34" width="230" height="74" rx="4"/>` +
    small(250, 124, 'gerçek kondansatörün seri modeli (kaçak paralel düşünülür)') +
    small(250, 140, 'kurudukça: C ↓, ESR ↑ → ısı (I² · ESR) ↑ → daha hızlı kurur') +
    probe(20, 70, true) +
    probe(360, 70, false) +
    small(400, 58, 'ESR ölçer', 'start') +
    small(400, 72, '100 kHz, < 0,3 V', 'start'),
  520,
  150,
);

const rippleWave = (cUF) => (t) => {
  const T = 10; // ms (100 Hz)
  const ph = t % T;
  const dv = ripBulk(cUF);
  // basit model: tepe noktasında dolar, sonra doğrusal boşalır; tepe yakınında sinüsle yeniden dolar
  const tc = T * 0.82;
  if (ph < tc) return VPK - (dv * ph) / tc;
  const u = (ph - tc) / (T - tc);
  return VPK - dv + dv * Math.sin((u * Math.PI) / 2);
};
const figBulk = plot({
  series: [
    { fn: rippleWave(C_GOOD), n: 400, label: `${C_GOOD} µF (sağlam): ${fmt(RIP_GOOD, 0)} V tepeden tepeye` },
    { fn: rippleWave(C_BAD), n: 400, label: `${C_BAD} µF (kurumuş): ${fmt(RIP_BAD, 0)} V`, dash: true },
  ],
  x0: 0,
  x1: 30,
  y0: 220,
  y1: 370,
  xlabel: 'zaman (ms)',
  ylabel: 'bulk gerilimi (V)',
  w: 480,
  h: 210,
});

const saw = (amp) => (t) => {
  const ph = (t % 10) / 10; // 100 kHz → 10 µs periyot
  return 12 + (ph < 0.4 ? amp * (ph / 0.4 - 0.5) : amp * (0.5 - (ph - 0.4) / 0.6));
};
const figOut = plot({
  series: [
    { fn: saw(VR_GOOD), n: 600, label: `ESR ${fmt(ESR_GOOD, 2)} Ω: ≈ ${fmt(VR_GOOD, 2)} V` },
    { fn: saw(VR_BAD), n: 600, label: `ESR ${fmt(ESR_BAD, 1)} Ω: ≈ ${fmt(VR_BAD, 1)} V`, dash: true },
  ],
  x0: 0,
  x1: 40,
  y0: 6,
  y1: 20,
  xlabel: 'zaman (µs)',
  ylabel: 'çıkış (V)',
  hlines: [{ y: 12, label: '12 V' }],
  w: 480,
  h: 200,
});

const figTree = (() => {
  const b = (x, y, w, t1, t2, cls = '') => `${cls ? `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="34" rx="4"/>` : ''}${box(x, y, w, 34)}${text(x + w / 2, y + 15, t1)}${t2 ? small(x + w / 2, y + 28, t2) : ''}`;
  return svg(
    b(160, 6, 200, 'Şişkin / sızıntı var mı?', 'gözle, büyüteçle') +
      tick(220, 40, 110, 58) +
      small(100, 50, 'evet', 'end') +
      tick(300, 40, 410, 58) +
      small(420, 50, 'hayır', 'start') +
      b(10, 58, 200, 'Değiştir', 'ölçmeye gerek yok', 'hb-danger') +
      b(310, 58, 200, 'Devre içi ESR ölç', 'boşaltılmış kartta') +
      tick(370, 92, 300, 110) +
      tick(450, 92, 450, 110) +
      b(170, 110, 200, 'ESR > 2× tablo', 'değiştir', 'hb-danger') +
      b(390, 110, 126, 'ESR normal', 'sökün, C ölç') +
      tick(450, 144, 450, 160) +
      b(290, 160, 226, 'C < %80 ya da kaçak var', 'değiştir; yoksa sağlam', 'hb-zone'),
    520,
    200,
  );
})();

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        {
          p: 'Elektrolitik kondansatör arızası, tezgâha gelen arızaların belki de en yaygınıdır ve en çok kılık değiştirenidir. Kullanıcı şunlardan birini söyler: "**Adaptör tak-çıkar yapıyor**, LED’i yanıp sönüyor", "Televizyon açılmak için yarım saat ısınmayı bekliyor", "**Cihazdan cıvıltı/vızıltı geliyor**", "Monitörün görüntüsü titriyor", "Hoparlörden uğultu geliyor", "Yük bağlayınca 12 V 9 V’a düşüyor". Hepsinin ortak noktası: kondansatör tamamen ölmemiştir, **kurumuştur**; kapasitesi düşmüş, iç direnci (ESR) artmıştır.',
        },
        { h: 'Gözle görülen işaretler' },
        {
          list: [
            '**Kubbeleşmiş kapak:** Kondansatörün üstündeki K, T ya da + biçimli çentik (havalandırma) içerden gelen gaz basıncıyla şişer. Düz bir cetveli üstüne koyduğunda sallanıyorsa şişmiştir.',
            '**Açılmış çentik:** Çentik yırtılmış, çevresinde kahverengi kabuk var: kondansatör gazını boşaltmış, büyük olasılıkla tamamen ölmüştür.',
            '**Alttan şişme:** Lastik tıpa dışarı itilmiş, kondansatör karttan yükselmiş, eğilmiş. Üstü düz göründüğü için gözden kaçar; kondansatörü hafifçe ittir, sallanıyorsa şüphelen.',
            '**Sızıntı:** Bacakların çevresinde kahverengi/turuncu kabuk ya da yapışkan sıvı. Elektrolit iletkendir ve aşındırıcıdır; altındaki yolları da yer.',
            '**Renk değişimi:** Plastik kılıfın soğutucuya ya da sıcak dirence bakan yüzü büzülmüş, rengi açılmış: kondansatör yıllarca ısıda kalmıştır.',
          ],
        },
        { fig: figCan, caption: 'Elektrolitik kondansatörün kesiti. Sağdaki kondansatörde gaz basıncı kapağı kubbeleştirmiş, tıpayı itmiş ve elektrolit dışarı sızmıştır.' },
        { h: 'Belirtiyi kondansatörün yerine bağlamak' },
        {
          table: {
            head: ['Belirti', 'Hangi kondansatör', 'Neden'],
            rows: [
              ['Adaptör LED’i yanıp sönüyor (tak-çıkar)', 'Çıkış (12 V) ya da kontrol entegresinin VCC kondansatörü', 'Dalgalanma geri beslemeyi şaşırtır ya da IC beslemesi düşer, IC yeniden başlar'],
              ['Isınınca çalışıyor, soğukken açılmıyor', 'VCC kondansatörü (22–47 µF 50 V)', 'Soğukta ESR çok yüksek; elektrolit ısınınca iletkenleşir'],
              ['Yük altında kapanıyor, ses yapıyor', 'Bulk (68–100 µF 400 V)', 'Kapasite düşük; 100 Hz dalgalanma büyük, kontrol entegresi sınırda'],
              ['Hoparlörde 100 Hz uğultu', 'Ses kartı besleme filtresi', 'Dalgalanma süzülmüyor'],
              ['Ekran titriyor, çizgiler', 'Panel/arka ışık beslemesindeki düşük gerilimli kondansatörler', 'Yüksek ESR: anahtarlama gürültüsü hatta biner'],
            ],
          },
        },
        {
          box: 'tip',
          text: 'Yukarıdaki **3B tezgâhta** kart açılıyor, çıkış kondansatörlerinin kapakları büyüteçle inceleniyor ve ESR ölçer devre içinde kullanılıyor; adımları izle. **🔬 Simülatörde dene** düğmesiyle de doğrultucu filtre kondansatörü açık devre olmuş bir devrede osiloskopla dalgalanmanın nasıl büyüdüğünü görebilirsin.',
        },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        {
          p: 'Alüminyum elektrolitik kondansatör, üzerinde ince bir oksit tabakası büyütülmüş alüminyum folyo (anot), elektrolit emdirilmiş kâğıt ve ikinci bir alüminyum folyodan (katot) oluşur. Bu üçlü sarılıp alüminyum bir kutuya konur, altı lastik tıpayla kapatılır. Yalıtkan, nanometre kalınlığındaki oksittir; büyük kapasite buradan gelir. Asıl “öbür plaka” ise **sıvı elektrolittir**. Elektrolit buharlaştıkça kondansatörün hem kapasitesi düşer hem de iç direnci artar.',
        },
        { fig: figEq, caption: 'Gerçek kondansatör: ideal C’ye seri ESR (eşdeğer seri direnç) ve ESL (eşdeğer seri endüktans), paralel kaçak direnci. Kuruyan kondansatörde ESR katlanarak büyür.' },
        { h: 'Bozulma mekanizmaları' },
        {
          list: [
            '**Isı:** En büyük düşman. Elektrolit buharlaşır, lastik tıpadan yavaşça sızar. Kural olarak sıcaklık 10 °C düştükçe ömür iki katına çıkar.',
            '**Dalgalanma (ripple) akımı:** Kondansatörden sürekli şarj/deşarj akımı geçer; ESR üzerinde P = I² · ESR kadar ısı açığa çıkar. Kondansatör içten ısınır.',
            '**Aşırı gerilim:** Anma geriliminin üstünde oksit delinir, kaçak akım artar, içeride gaz oluşur, kapak şişer.',
            '**Ters kutup:** Oksit katot tarafında yoktur; ters bağlanan kondansatör büyük akım çeker, ısınır ve saniyeler içinde patlayabilir.',
            '**Kalitesiz elektrolit:** Bazı üretim dönemlerinde su bazlı elektrolitin bileşimi hatalıydı; kondansatörler birkaç yılda topluca şişti. Bugün de çok ucuz ürünlerde 85 °C sınıfı, düşük kaliteli kondansatörler görülür.',
            '**Uzun süre kullanılmamak:** Yıllarca enerjisiz kalan kondansatörün oksidi zayıflar; ilk enerjide kaçak akımı yüksektir. Eski cihazı ayarlı kaynakla yavaşça "şekillendirmek" (reforming) bunun içindir.',
          ],
        },
        { formula: 'L = L<sub>0</sub> · 2<sup>(T<sub>r</sub> − T<sub>a</sub>) / 10</sup>', where: 'L: beklenen ömür (saat), L<sub>0</sub>: katalog ömrü (ör. 2000 h), T<sub>r</sub>: anma sıcaklığı (85 ya da 105 °C), T<sub>a</sub>: kondansatörün çalışırken gördüğü sıcaklık (°C).' },
        {
          example: {
            title: '85 °C ile 105 °C kondansatörün ömrü',
            q: 'Adaptörün içi çalışırken 65 °C. 2000 saatlik 85 °C’lik bir kondansatör ile 2000 saatlik 105 °C’lik bir kondansatörün beklenen ömrünü karşılaştır.',
            given: ['L<sub>0</sub> = 2000 h (ikisi için)', 'T<sub>a</sub> = 65 °C', 'T<sub>r</sub> = 85 °C ve 105 °C'],
            steps: [
              `85 °C: L = 2000 × 2<sup>(85−65)/10</sup> = 2000 × 4 = ${fmt(L85, 0)} h ≈ ${fmt(L85 / 8760, 1)} yıl (sürekli).`,
              `105 °C: L = 2000 × 2<sup>(105−65)/10</sup> = 2000 × 16 = ${fmt(L105, 0)} h ≈ ${fmt(L105 / 8760, 1)} yıl.`,
              `Aynı 105 °C kondansatör soğutucuya yapışık durur ve 85 °C görürse: ${fmt(L105_85, 0)} h ≈ ${fmt(L105_85 / 24, 0)} gün sürekli çalışma.`,
            ],
            result: 'Sıcaklık sınıfı ve yerleşim, kapasite değerinden daha çok ömrü belirler: yedek her zaman 105 °C, sıcak parçalardan uzak.',
          },
        },
        { h: 'Zincirleme arızalar: bunu ne bozar, bu neyi bozar?' },
        {
          list: [
            '**Kuruyan çıkış kondansatörü → MOSFET ölümü.** Çıkıştaki dalgalanma büyüyünce TL431 + optokuplör geri beslemesi kararsızlaşır; MOSFET düzensiz, aşırı akımla anahtarlanır, ısınır ve sonunda kısa devre olur. Kısa devre MOSFET de sigortayı attırır (bkz. **Sigorta atmış** ve **Kısa devre MOSFET**).',
            '**Kuruyan bulk kondansatör → köprü ve NTC yorulması.** Kapasite düşünce her yarım dalgada daha kısa ama daha sivri akım darbeleri çekilir; köprü diyot ve NTC ısınır. 100 Hz vadisi derinleşir, yük altında kontrol entegresi düşük gerilim korumasına girip kapanır.',
            '**VCC kondansatörü → hıçkırma.** Kontrol entegresini besleyen 22–47 µF kondansatör kurursa IC açılır, VCC çöker, kapanır, yeniden açılır. Duyulan cıvıltı budur.',
            '**Kondansatörü ne kurutur?** Yanındaki sıcak snubber direnci ya da çıkış diyodu, tıkanmış havalandırma, durmuş fan, gerekenden düşük dalgalanma akımı sınıfı. Kondansatörü değiştirip bunları gözden kaçırırsan yenisi de kurur.',
          ],
        },
        {
          box: 'note',
          title: 'Sızan elektrolit sinsi bir arızadır',
          text: 'Kondansatörü değiştirmek bazen yetmez: sızan elektrolit, altındaki yolu ve komşu parçaların bacaklarını aşındırmıştır. Yol incelmiş ya da kopmuş, yakındaki küçük SMD direncin ucu yenmiş olabilir. Temizledikten sonra çevreyi büyüteçle tara (bkz. **Sıvı teması ve korozyon**, **Kopmuş yol ve kalkmış ped**).',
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
              ['ESR ölçer', 'Devre içinde ESR ölçümü', '100 kHz, düşük test gerilimi; diyotları iletime sokmaz'],
              ['Multimetre (kapasite kipi)', 'Sökülmüş kondansatörün kapasitesi', 'Devre içinde güvenilmez'],
              ['Osiloskop (AC kuplaj)', 'Çıkış dalgalanması', 'Yalnız çıkış tarafında ya da ayırma trafosuyla'],
              ['Boşaltma direnci 2,2 kΩ 5 W', 'Bulk ve büyük kondansatörleri boşaltma', 'Krokodilli, yalıtımlı uçlar'],
              ['Havya 60–80 W, flux, lehim pompası, fitil', 'Sökme / takma', 'Bulk tıpaları büyük bakır alana lehimli olabilir'],
              ['İzopropil alkol (%99) + fırça', 'Elektrolit kalıntısını temizleme', ''],
              ['Yedek: 105 °C, low-ESR seri', 'Değiştirme', 'Aynı çap ve bacak aralığı'],
              ['Ayarlı güç kaynağı (akım sınırlı)', 'Kondansatör kaçak testi, reforming', '0–30 V ise yalnız düşük gerilimli kondansatörler'],
            ],
          },
        },
        {
          steps: [
            'Fişi çek, en az 2–3 dakika bekle.',
            `Bulk kondansatörün (${C_GOOD}–100 µF 400 V) uçlarını DC 600 V kademesinde ölç. ${fmt(VPK, 0)} V civarında olabilir; içindeki enerji ≈ ${fmt(E_BULK, 1)} J’dür.`,
            '2,2 kΩ 5 W direnci krokodillerle bağlayıp en az 2 saniye tut; yeniden ölç: 1 V’un altında olmalı.',
            'Çıkış kondansatörlerini de boşalt (onlar düşük gerilimlidir ama ESR ölçerin girişini yakabilir). Çoğu ESR ölçer, girişinde gerilim olan kondansatöre bağlanınca bozulur.',
            'Patlamış ya da sızdırmış kondansatörle çalışırken eldiven kullan; elektrolit cilt ve gözü tahriş eder. Elini yüzüne sürme, işten sonra yıka.',
          ],
        },
        {
          box: 'warn',
          title: 'Şişmiş kondansatörü “bir kez daha” çalıştırma',
          text: 'Şişmiş kondansatörü olan cihazı test için prize takmak, kondansatörün kapağının açılmasına, sıcak elektrolit buharının yüzüne fışkırmasına yol açabilir. Ters ya da aşırı gerilimdeki kondansatör patlayarak kutusunu fırlatır. Şişmiş kondansatörü önce değiştir, sonra dene.',
        },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        {
          p: 'Kondansatör arızasında **multimetrenin ohm kipi pek işe yaramaz**: kurumuş bir kondansatör de ohm kipinde "dolup yükselir" ve sağlam gibi görünür. Asıl ölçüt **ESR**’dir. ESR ölçer, kondansatöre 100 kHz’lik küçük (genelde 0,1–0,3 V) bir sinyal verir; bu gerilim diyotları ve transistörleri iletime sokmadığı için ölçüm çoğunlukla **devre içinde** yapılabilir.',
        },
        {
          steps: [
            '**Gözle tara.** Kapak düz mü, alt tıpa itilmiş mi, sızıntı var mı? Şişmiş olanı ölçmeden değiştirme listesine yaz.',
            '**Kondansatörü boşalt** (bkz. hazırlık). ESR ölçerin probları gerilimli kondansatöre değmesin.',
            '**ESR ölç.** Kırmızı probu kondansatörün + bacağına (kılıftaki şeridin karşısı), siyahı − bacağına (şeritli taraf) bastır. Probları sıkı bastır: temas direnci 0,05–0,1 Ω ekler; önce probları birbirine değdirip sıfırla.',
            '**Tabloyla karşılaştır.** Okunan değeri aşağıdaki tabloda aynı kapasite/gerilimdeki değerle karşılaştır. 2 katın üstü şüpheli, 3 katın üstü kesin bozuk.',
            '**Paralel kondansatörlere dikkat et.** Çıkışta iki 1000 µF yan yana ise ESR ölçer ikisinin paralelini okur. Birinin kuruduğunu anlamak için birini sökmen gerekebilir.',
            '**Şüphelide kapasiteyi de ölç.** Bir ayağını sök (ya da tamamen sök), multimetrenin kapasite kipinde ölç. Anma değerinin %80’inin altı bozuk sayılır (tolerans genelde ±%20).',
            '**Kaçak testi (isteğe bağlı).** Ayarlı kaynağı anma geriliminin altında bir değere ayarla, akımı 1–5 mA ile sınırla, kondansatörü bağla. Bir dakika sonra kaçak akım birkaç µA – onlarca µA olmalı; mA düzeyinde kalıyorsa oksit bozulmuştur.',
            '**Çalışırken dalgalanma.** Çıkış tarafında osiloskop AC kuplajda, 20 MHz bant sınırı açık, probun kısa toprak yayıyla 12 V’a bak. Sağlam adaptörde 50–150 mV tepeden tepeye; 0,5 V’un üstü çıkış kondansatörlerini işaret eder.',
          ],
        },
        { h: 'Tipik ESR değerleri (100 kHz, 20 °C, yaklaşık)' },
        {
          table: {
            head: ['Kapasite', '10–16 V', '25–35 V', '50–63 V', '400 V (bulk)', 'Low-ESR (SMPS çıkışı)'],
            rows: [
              ['1 µF', '—', '—', '4–8 Ω', '6–10 Ω', '—'],
              ['10 µF', '2–4 Ω', '1,5–3 Ω', '1–2 Ω', '2–4 Ω', '0,5–1 Ω'],
              ['22–47 µF', '0,8–1,5 Ω', '0,5–1 Ω', '0,4–0,8 Ω', '1–2 Ω', '0,2–0,4 Ω'],
              ['68–100 µF', '0,4–0,8 Ω', '0,3–0,5 Ω', '0,2–0,4 Ω', '0,4–1 Ω', '0,1–0,2 Ω'],
              ['220 µF', '0,2–0,4 Ω', '0,15–0,3 Ω', '0,1–0,2 Ω', '—', '0,05–0,1 Ω'],
              ['470 µF', '0,1–0,25 Ω', '0,08–0,15 Ω', '0,06–0,1 Ω', '—', '0,03–0,06 Ω'],
              ['1000 µF', '0,06–0,15 Ω', '0,05–0,1 Ω', '0,04–0,08 Ω', '—', '0,02–0,04 Ω'],
              ['2200 µF', '0,04–0,08 Ω', '0,03–0,06 Ω', '—', '—', '0,015–0,03 Ω'],
            ],
          },
        },
        {
          box: 'note',
          text: 'Tablo genel amaçlı 105 °C kondansatörler içindir ve yaklaşık bir rehberdir; seri, üretici ve boyut değerleri değiştirir. Kesin sınır için aynı değerde yeni bir kondansatörü ESR ölçerinle ölçüp not al ya da kataloğa (veri sayfası, “impedance at 100 kHz”) bak. Soğuk kondansatörün ESR’si daha yüksektir; kartı ölçmeden önce oda sıcaklığında beklet.',
        },
        {
          table: {
            head: ['Ölçüm', 'Sağlam', 'Arızalı'],
            rows: [
              ['ESR (1000 µF 16 V low-ESR)', '0,02–0,04 Ω', '> 0,1 Ω; kurumuşta 0,5–5 Ω'],
              ['ESR (47 µF 50 V, VCC)', '0,4–0,8 Ω', '> 2 Ω; soğukta 10 Ω+'],
              ['Kapasite (sökülmüş, 68 µF 400 V)', '55–82 µF', '< 54 µF'],
              ['Ohm kipi (sökülmüş)', 'Yükselerek MΩ / OL', 'Sabit düşük Ω: kısa devre (nadir)'],
              ['Kaçak (16 V kondansatör, 12 V’ta)', '< 50 µA (1 dk sonra)', 'mA düzeyinde'],
              ['Çıkış dalgalanması (12 V 5 A, yük altında)', '50–150 mV tepeden tepeye', '0,5 V üstü, sivri darbeler'],
              ['Bulk dalgalanması (60 W yükte)', `≈ ${fmt(RIP_GOOD, 0)} V tepeden tepeye`, `${fmt(RIP_BAD, 0)} V ve üstü`],
            ],
          },
        },
        { fig: figTree, caption: 'Karar ağacı: şişkin olan ölçülmeden değişir; diğerleri ESR ve gerekirse kapasiteyle değerlendirilir.' },
        { fig: figOut, caption: `Çıkış dalgalanmasının ESR ile büyümesi (tepe ikincil akım ${I_PK} A varsayımıyla). Kuruyan kondansatörde dalgalanma volt düzeyine çıkar; geri besleme kararsızlaşır.` },
        {
          box: 'mistake',
          text: 'Kapasite kipiyle devre içinde ölçüp "68 µF yazıyor, sağlam" demek: kapasite ancak kondansatör çok kuruyunca düşer, ESR çok daha erken yükselir. Kapasitesi tam ama ESR’si 10 kat artmış kondansatör sık görülür; cihazı bozan budur.',
        },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        {
          steps: [
            '**Fotoğraf çek ve kutupları işaretle.** Kondansatörün gövdesindeki şerit (genelde “−” işaretli) eksi bacaktır. Kartın serigrafisinde eksi taraf çoğunlukla taralı yarım dairedir; ama her üretici aynı değildir, fotoğrafa güven.',
            '**Değerleri oku.** Kapasite (µF), gerilim (V), sıcaklık (85/105 °C), seri adı, çap × boy (ör. 10 × 20 mm), bacak aralığı (ör. 5 mm). Bulk kondansatörde “snap-in” bacaklı ya da radyal mı, ona da bak.',
            '**Sök.** Bacaklara flux sür. Havyayı 350–380 °C’ye ayarla; geniş bakır alanlarda 400 °C gerekebilir. Bir bacağı ısıtırken kondansatörü hafifçe o tarafa yatır, sonra öbürünü. Lehim pompası ile delikleri temizle.',
            '**Temizle.** Sızıntı varsa izopropil alkol ve fırçayla elektroliti tamamen kaldır. Altındaki yolu ve komşu parçaların lehimini kontrol et; kararmış ve yenmiş yerleri onar.',
            '**Yedeği seç** (aşağıdaki tablo). Kutbu doğru takarak deliklere yerleştir, kondansatörün dibi karta otursun (titreşimde bacaklar kırılmasın).',
            '**Lehimle.** Parlak, konik, deliği dolduran lehim. Bacakları lehimden sonra 1–2 mm bırakarak kes. Flux artığını alkolle temizle.',
            '**Komşulara bak.** Kondansatör sıcak bir parçaya yapışıksa yenisini 2–3 mm uzak tut, gerekiyorsa ısıya dayanıklı silikonla sabitle; termal macun **sürme**.',
            '**Aynı grubu birlikte değiştir.** Çıkıştaki iki kondansatörden biri kurumuşsa öbürü de aynı ısıyı görmüştür; ikisini birlikte değiştir. VCC kondansatörünü de rutin olarak yenile: ucuzdur, en çok kuruyanlardandır.',
          ],
        },
        { h: 'Doğru yedeği seçmek' },
        {
          table: {
            head: ['Özellik', 'Kural', 'Neden'],
            rows: [
              ['Kapasite', 'Aynı; bulkta aynı ya da biraz büyük (68 → 82 µF)', 'Çıkışta çok büyük kapasite kontrol döngüsünü ve yumuşak kalkışı etkileyebilir'],
              ['Gerilim', 'Aynı ya da büyük; çalışma geriliminin en az 1,25 katı', 'Pay az olursa kaçak ve ısı artar'],
              ['Sıcaklık', 'Her zaman 105 °C (ya da 125 °C)', 'Ömür 4 kat ve üstü'],
              ['ESR / dalgalanma akımı', 'Orijinal low-ESR ise yedek de low-ESR, dalgalanma akımı ≥ orijinal', 'Genel amaçlı kondansatör SMPS çıkışında haftalar içinde kurur'],
              ['Ömür (h)', '2000 h yerine 5000–10000 h tercih', 'Aynı sıcaklıkta daha uzun'],
              ['Boyut', 'Çap ve bacak aralığı aynı; boy biraz farklı olabilir', 'Kutuya sığmalı, komşu parçalara değmemeli'],
              ['Polimer (katı) kondansatör', 'Yalnız düşük gerilimli çıkışlarda, dikkatle', 'ESR çok düşük; bazı kontrol döngüleri ESR’ye güvenir, kararsızlaşabilir'],
            ],
          },
        },
        {
          calc: {
            title: 'ESR değerlendirme ve ısınma',
            inputs: [
              { k: 'esr', label: 'Ölçülen ESR', v: 0.6, unit: 'Ω' },
              { k: 'ref', label: 'Tablo / veri sayfası ESR', v: 0.03, unit: 'Ω' },
              { k: 'irms', label: 'Dalgalanma akımı (etkin)', v: 4, unit: 'A' },
              { k: 'ipk', label: 'Tepe akım', v: 12, unit: 'A' },
            ],
            out: (v) => {
              const e = Number(v.esr);
              const r = Number(v.ref);
              const i = Number(v.irms);
              const p = Number(v.ipk);
              if (!(e > 0) || !(r > 0) || !(i >= 0) || !(p >= 0)) return 'Geçerli değer gir: ESR’ler > 0, akımlar ≥ 0.';
              const k = e / r;
              const verdict = k <= 1.5 ? 'sağlam' : k <= 2.5 ? 'şüpheli: kapasiteyi de ölç, yaşına ve yerine bak' : 'bozuk: değiştir';
              return `Oran: **${fmt(k, 1)} ×** → ${verdict}. Kondansatörde ısı: ${fmt(i * i * e, 2)} W (sağlamda ${fmt(i * i * r, 2)} W). ESR’den gelen dalgalanma ≈ ${fmt(p * e, 2)} V tepeden tepeye (sağlamda ${fmt(p * r, 2)} V).`;
            },
          },
        },
        {
          example: {
            title: 'Kurumuş çıkış kondansatörü neden kendini daha da kurutur?',
            q: `12 V 5 A adaptörün ilk çıkış kondansatöründen ${I_RMS} A etkin dalgalanma akımı geçiyor. ESR sağlamken ${fmt(ESR_GOOD, 2)} Ω, şimdi ${fmt(ESR_BAD, 1)} Ω. Isınmayı ve dalgalanmayı karşılaştır.`,
            given: [`I<sub>rms</sub> = ${I_RMS} A, I<sub>tepe</sub> = ${I_PK} A`, `ESR: ${fmt(ESR_GOOD, 2)} Ω → ${fmt(ESR_BAD, 1)} Ω`],
            steps: [
              `Sağlam: P = I² · ESR = ${I_RMS}² × ${fmt(ESR_GOOD, 2)} = ${fmt(PH_GOOD, 2)} W. 10 mm çaplı kondansatör bunu rahat atar.`,
              `Kurumuş: P = ${I_RMS}² × ${fmt(ESR_BAD, 1)} = ${fmt(PH_BAD, 1)} W. Bu küçük gövde için büyük bir ısıdır; kondansatör ${fmt(PH_BAD / PH_GOOD, 0)} kat fazla ısınır, elektrolit daha hızlı buharlaşır.`,
              `Dalgalanma: sağlamda ≈ ${fmt(VR_GOOD, 2)} V, kurumuşta ≈ ${fmt(VR_BAD, 1)} V. 12 V üzerinde volt düzeyinde dalgalanma geri beslemeyi şaşırtır.`,
            ],
            result: 'Kuruma kendini hızlandıran bir süreçtir: ESR arttıkça ısı artar, ısı arttıkça ESR artar. Erken yakalanan kondansatör MOSFET’i de kurtarır.',
          },
        },
        {
          example: {
            title: 'Gerilim payı',
            q: `12 V çıkışta orijinal kondansatör 1000 µF 16 V. Elinde 10 V ve 25 V var. Hangisi olur? Çıkış en çok ${fmt(V_WORK, 1)} V’a çıkıyor.`,
            given: [`Çalışma gerilimi ≈ ${fmt(V_WORK, 1)} V`, 'Pay: en az 1,25 ×'],
            steps: [
              `En düşük anma gerilimi: ${fmt(V_WORK, 1)} × 1,25 = ${fmt(V_MIN_RATED, 1)} V → standart seride ${V_PICK} V.`,
              '10 V olmaz: çalışma gerilimi anma değerini aşar, kondansatör günler içinde şişer.',
              '25 V olur; ama aynı kapasitede çapı büyüktür ve low-ESR olup olmadığına bakmak gerekir. Aynı seride 25 V’un ESR’si genelde daha düşüktür, bu iyidir.',
            ],
            result: `${V_PICK} V ya da 25 V, 105 °C, low-ESR, kutuya sığıyorsa. 10 V kesinlikle olmaz.`,
          },
        },
        {
          box: 'mistake',
          text: 'Kutup ters takmak. Ters takılan elektrolitik ilk enerjide ısınır, şişer ve patlayabilir. Takmadan önce şeridi ve serigrafiyi bir kez daha karşılaştır; fotoğrafına bak.',
        },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        {
          steps: [
            'Yeni kondansatörlerin ESR’sini devre içinde bir kez ölç ve not al: tabloyla uyumlu olmalı. Bu, ters ya da kötü lehim olup olmadığını da gösterir.',
            'İlk enerjiyi **seri lamba** (60–100 W akkor) üzerinden ver. Lamba bir an parlayıp sönmeli.',
            `Bulk kondansatörde ${fmt(VPK * 0.95, 0)}–${fmt(VPK, 0)} V’u ölç (DC 600 V kademesi). Not: bulk − ucu şebeke potansiyelindedir; osiloskop toprağını oraya ayırma trafosu olmadan bağlama.`,
            'Çıkışta boşta 11,8–12,3 V ölç. LED artık yanıp sönmüyor, cıvıltı yok olmalı.',
            'Çıkışı anma yüküne yakın yükle (12 V 5 A için 2,4 Ω 100 W ya da birkaç 12 V oto ampulü). Gerilim 11,6 V’un altına düşmemeli.',
            'Osiloskopla AC kuplajda çıkış dalgalanmasına bak: 50–150 mV tepeden tepeye. Bulk tarafında dalgalanmayı ölçmek istiyorsan yalnızca ayırma trafosuyla ve diferansiyel probla.',
            '15–30 dakika yük altında çalıştır. Fişi çek, boşalt, kondansatörlerin sıcaklığına bak: kılıf 50–60 °C’yi geçmemeli. Belirgin daha sıcak olan kondansatör yanlış seçilmiştir ya da yanındaki parça ısınıyordur.',
            'Soğuk başlatma: cihazı bir gece soğumaya bırak ve sabah ilk açılışta dene. "Isınınca açılıyor" şikâyetinin gerçekten bittiğini böyle anlarsın.',
          ],
        },
        { fig: figBulk, caption: `Bulk kondansatördeki 100 Hz dalgalanma (${P_OUT} W yük). Kapasite ${C_GOOD} µF’tan ${C_BAD} µF’a düşünce vadi ${fmt(VALLEY_GOOD, 0)} V’tan ${fmt(VALLEY_BAD, 0)} V’a iner; kontrol entegresi düşük girişte zorlanır.` },
        {
          box: 'tip',
          text: 'Uzun süre kullanılmamış eski bir cihazı ilk kez çalıştırırken ayarlı kaynakla düşük gerilimli kondansatörleri akım sınırlı (1–5 mA) besleyerek birkaç dakikada yavaşça anma gerilimine çıkarmak oksidi yeniler (reforming). Şebeke tarafı için bu iş varyak ve seri lamba ile yapılır.',
        },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Genel amaçlı kondansatör takmak', text: 'SMPS çıkışına low-ESR yerine genel amaçlı (ses, filtre) kondansatör takarsan ESR baştan 3–5 kat yüksektir, dalgalanma akımına dayanamaz ve birkaç haftada kurur.' },
        { box: 'mistake', title: 'Yalnız şişeni değiştirmek', text: 'Aynı sıcaklıkta yaşlanan komşu kondansatörler de sınırdadır. Çıkış grubunu ve VCC kondansatörünü birlikte yenile; bir ay sonra aynı cihaz geri gelmesin.' },
        { box: 'mistake', title: 'Kondansatörü sıcak parçaya yapıştırmak', text: 'Yeni kondansatörü soğutucuya ya da snubber direncine dayalı bırakmak ömrünü dörtte bire indirir. Boşluk bırak, gerekirse bacakları biraz uzun tutup yönünü değiştir.' },
        { box: 'mistake', title: 'Daha düşük gerilimli parça', text: '“Kapasitesi aynı, gerilimi düşük ama sığıyor” yaklaşımı tehlikelidir: aşırı gerilimde kaçak artar, kondansatör şişer ve patlayabilir.' },
        { h: 'Tamir mi, değişim mi?' },
        {
          table: {
            head: ['Durum', 'Karar'],
            rows: [
              ['Bir-iki çıkış kondansatörü şişmiş, başka hasar yok', 'Tamir: en ekonomik ve kalıcı tamirlerden biri'],
              ['Bulk kondansatör kurumuş, adaptör yük altında kapanıyor', 'Tamir: snap-in kondansatör ucuz'],
              ['Sızıntı yolları ve komşu SMD parçaları yemiş', 'Tamir edilebilir ama zaman alır; değerli cihazda yap'],
              ['Kondansatör kurumuş, ardından MOSFET ve kontrol IC de gitmiş, adaptör ucuz', 'Genellikle yeni adaptör daha ekonomik'],
              ['Kartın birçok bölgesinde patlamış/sızmış kondansatörler (toplu kalite sorunu)', 'Hepsini değiştirmek mümkünse tamir; değilse kart değişimi'],
            ],
          },
        },
        { h: 'Bakım önerileri' },
        {
          list: [
            'Cihazın havalandırma deliklerini kapatma; tozunu yılda bir kez al. 10 °C daha serin çalışan kondansatör iki kat uzun yaşar.',
            'Adaptörü halı, yastık ya da kapalı dolap içinde çalıştırma.',
            'Uzun süre depoda kalan cihazı ilk çalıştırmada bir süre boşta beklet; kondansatörler toparlanır.',
            'Tamir ettiğin kartta kondansatör değerini, tarihini ve kullandığın seriyi bir etikete yaz.',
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
            'Kuruyan kondansatörün kapasitesi düşer ama asıl erken yükselen ESR’dir; ölçüt ESR’dir.',
            'Şişkin kapak, itilmiş tıpa, kahverengi sızıntı → ölçmeden değiştir.',
            'ESR ölçer 100 kHz ve düşük gerilimle çalışır, devre içinde ölçer; önce kondansatörü boşalt.',
            'Tablodaki değerin 2 katı şüpheli, 3 katı kesin bozuk.',
            'Ömür her 10 °C’de yarıya iner: yedek her zaman 105 °C, sıcak parçadan uzak.',
            'SMPS çıkışında low-ESR, dalgalanma akımı yeterli, gerilimi en az 1,25 × çalışma gerilimi olan kondansatör kullan.',
            'Kuruyan çıkış kondansatörü geri beslemeyi bozar ve MOSFET’i öldürebilir: zinciri kontrol et.',
            'Tamirden sonra yük altında dalgalanma ve sıcaklık kontrolü, ertesi gün soğuk başlatma.',
          ],
        },
        {
          check: [
            { q: 'Ohm kipinde "dolup yükselen" bir kondansatör neden sağlam sayılmaz?', a: 'Kurumuş kondansatör de dolar ve yükselir. Asıl arıza ESR’nin artmasıdır; ESR ölçer ya da sökülüp kapasite + ESR ölçümü gerekir.' },
            { q: 'ESR ölçer neden devre içinde kullanılabilir?', a: '100 kHz’te ve 0,1–0,3 V gibi küçük bir test gerilimiyle ölçer; bu gerilim diyot ve transistörleri iletime sokmaz, paralel yollar çoğu zaman ölçümü bozmaz.' },
            { q: '1000 µF 16 V low-ESR bir çıkış kondansatöründe 0,8 Ω okudun. Karar?', a: 'Tipik değer 0,02–0,04 Ω; 0,8 Ω yirmi kattan fazla. Kesinlikle bozuk, değiştirilir; yanındaki kardeşi de değiştirilir.' },
            { q: '2000 h 105 °C kondansatör 65 °C’de yaklaşık ne kadar yaşar?', a: `2000 × 2⁴ = ${fmt(L105, 0)} saat, sürekli çalışmada ≈ ${fmt(L105 / 8760, 1)} yıl.` },
            { q: 'Adaptör soğukken açılmıyor, ısınınca açılıyor. İlk hangi kondansatörden şüphelenirsin?', a: 'Kontrol entegresinin VCC kondansatöründen (22–47 µF 50 V): soğukta ESR’si çok yüksektir, IC’yi besleyemez.' },
            { q: '12 V çıkışa 10 V’luk kondansatör takılır mı? Neden?', a: `Hayır. Çalışma gerilimi anma değerini aşar; kaçak artar, ısınır, şişer ve patlayabilir. En az ${fmt(V_MIN_RATED, 1)} V, yani ${V_PICK} V gerekir.` },
            { q: 'Bulk kondansatörün kapasitesi düşünce ne olur?', a: `100 Hz dalgalanma büyür (örnekte ${fmt(RIP_GOOD, 0)} V’tan ${fmt(RIP_BAD, 0)} V’a), vadi gerilimi düşer; yük altında kontrol entegresi kapanır, köprü ve NTC daha sivri akım darbeleriyle ısınır.` },
            { q: 'Sızdırmış kondansatörü değiştirdikten sonra başka neye bakarsın?', a: 'Elektrolit kalıntısını izopropil alkolle temizlerim; altındaki yolların ve komşu parçaların lehimlerinin aşınıp aşınmadığını büyüteçle kontrol ederim.' },
          ],
        },
      ],
    },
  ],
};
