// Tamir Atölyesi — Buton ve anahtar arızası
import { svg, line, res, cap, gnd, text, small, ic, tick } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
const VDD = 3.3;
const RPU = 10; // kΩ
const VIL = 0.3 * VDD;
const VIH = 0.7 * VDD;
const RC_MAX = (RPU * VIL) / (VDD - VIL); // kΩ: basılıyken güvenilir 0 için en büyük kontak direnci
const RLEAK_MIN = (RPU * VIH) / (VDD - VIH); // kΩ: bırakılmışken güvenilir 1 için en küçük kaçak direnci
const RPU_INT = 40; // kΩ dahili yukarı çekme (tipik)
const RLEAK_MIN_INT = (RPU_INT * VIH) / (VDD - VIH);

// Örnek 1: aşınmış membran ped
const RPAD = 6; // kΩ
const VPAD = (VDD * RPAD) / (RPAD + RPU);

// Örnek 2: nem kaçağı
const RLK = 30; // kΩ
const VLK_EXT = (VDD * RLK) / (RLK + RPU);
const VLK_INT = (VDD * RLK) / (RLK + RPU_INT);

// RC sıçrama süzgeci
const RF = 10; // kΩ
const CF = 100; // nF
const TAUF = RF * CF * 1e-3; // ms (kΩ · nF = µs → /1000)
const ISW = (VDD / RPU) * 1000; // µA

// ---------------------------------------------------------------- şekiller
// Şekil 1: 4 bacaklı tactile buton: üstten görünüş ve kesit
const FIG_TACT = svg(
  text(110, 16, 'Üstten (6 × 6 mm)') +
  '<g transform="translate(0 16)">' +
  `<rect class="sk-s" x="60" y="40" width="100" height="100" rx="4"/>` +
  `<circle class="sk-s" cx="110" cy="90" r="26"/>` +
  `<circle class="hb-fill" cx="110" cy="90" r="26"/>` +
  // bacaklar
  `<path class="sk-s" d="M70 40 V24 M150 40 V24 M70 140 V156 M150 140 V156"/>` +
  small(70, 170, '1') +
  small(150, 170, '2') +
  small(70, 18, '3') +
  small(150, 18, '4') +
  // iç bağlantılar
  `<path class="hb-dash sk-s" d="M70 150 H150 M70 30 H150"/>` +
  small(110, 190, '1–2 içeriden bağlı (hep 0 Ω)') +
  small(110, 204, '3–4 içeriden bağlı (hep 0 Ω)') +
  small(110, 218, 'Basınca 1/2 ↔ 3/4 birleşir') +
  '</g>' +
  // kesit
  text(370, 20, 'Kesit') +
  `<path class="sk-s" d="M250 150 H490"/>` +
  `<rect class="sk-s" x="280" y="90" width="180" height="60"/>` +
  `<path class="sk-s" d="M300 140 Q370 96 440 140"/>` +
  small(274, 112, 'metal kubbe', 'end') +
  tick(276, 110, 318, 128) +
  `<rect class="sk-s" x="355" y="40" width="30" height="64" rx="3"/>` +
  small(398, 52, 'basma çubuğu', 'start') +
  `<path class="sk-s" d="M362 144 H378" stroke-width="4"/>` +
  small(370, 168, 'orta kontak (3/4)') +
  `<path class="sk-s" d="M290 144 H306 M434 144 H450" stroke-width="4"/>` +
  small(296, 186, 'dış kontak (1/2)') +
  tick(296, 178, 298, 148) +
  small(370, 210, 'Kubbe çöker → orta kontağa değer.') +
  small(370, 222, 'Kir, oksit, aşınma → yüksek kontak direnci.'),
  500,
  246,
);

// Şekil 2: yukarı çekme dirençli giriş, kontak direnci ve nem kaçağı
const FIG_PU = svg(
  small(60, 24, `+${fmt(VDD, 1)} V`, 'start') +
  line([[60, 30], [140, 30]]) +
  `<g transform="rotate(90 140 30)">${res(140, 30, '', '')}</g>` +
  small(152, 62, `R_PU ${RPU} kΩ`, 'start') +
  line([[140, 90], [140, 120], [300, 120]]) +
  `<circle class="sk-d" cx="140" cy="120" r="2.6"/>` +
  ic(300, 95, 90, 50, 'MCU', ['GPIO'], []) +
  // buton dalı
  line([[140, 120], [140, 140]]) +
  `<path class="sk-s" d="M140 140 V150 M140 176 V186 M128 150 L148 172"/>` +
  `<circle class="sk-d" cx="140" cy="150" r="2.2"/><circle class="sk-d" cx="140" cy="176" r="2.2"/>` +
  small(124, 166, 'SW', 'end') +
  `<g transform="rotate(90 140 186)">${res(140, 186, '', '')}</g>` +
  small(124, 220, 'R_kontak', 'end') +
  small(124, 232, '(kir/oksit)', 'end') +
  line([[140, 246], [140, 256]]) +
  gnd(140, 256) +
  // kaçak dalı
  line([[140, 120], [220, 120]]) +
  `<path class="sk-s hb-dash" d="M220 120 V156"/>` +
  `<g transform="rotate(90 220 156)"><path class="sk-s hb-dash" d="M220 156 H235 M265 156 H280"/><rect class="sk-s hb-dash" x="235" y="150" width="30" height="12"/></g>` +
  small(232, 190, 'R_kaçak', 'start') +
  small(232, 202, '(nem, flux)', 'start') +
  `<path class="sk-s hb-dash" d="M220 216 V256"/>` +
  gnd(220, 256) +
  // ölçüm
  small(300, 175, 'Pin gerilimi:', 'start') +
  small(300, 189, `basılı: ≤ ${fmt(VIL, 2)} V olmalı`, 'start') +
  small(300, 203, `bırakılmış: ≥ ${fmt(VIH, 2)} V olmalı`, 'start') +
  small(300, 217, `arada: kararsız bölge`, 'start'),
  460,
  280,
);

// Şekil 3: kontak sıçraması ve RC süzgeç
const BOUNCE = [
  [0, 1],
  [1, 1],
  [1, 0],
  [1.15, 0],
  [1.15, 1],
  [1.3, 1],
  [1.3, 0],
  [1.6, 0],
  [1.6, 0.8],
  [1.7, 0.8],
  [1.7, 0],
  [2.2, 0],
  [2.2, 0.6],
  [2.27, 0.6],
  [2.27, 0],
  [8, 0],
];
const rawAt = (t) => {
  let v = 1;
  for (const [x, y] of BOUNCE) if (x <= t) v = y;
  return v * VDD;
};
const RC_PTS = (() => {
  const pts = [];
  let v = VDD;
  const dt = 0.01;
  for (let t = 0; t <= 8 + 1e-9; t += dt) {
    v += ((rawAt(t) - v) * dt) / TAUF;
    pts.push([t, v]);
  }
  return pts;
})();
const FIG_BOUNCE = plot({
  series: [
    { pts: BOUNCE.map(([x, y]) => [x, y * VDD]), label: 'ham kontak' },
    { pts: RC_PTS, label: `RC ${RF} kΩ · ${CF} nF` },
  ],
  x0: 0,
  x1: 8,
  y0: 0,
  y1: 4,
  xlabel: 'süre (ms) — basma anı ≈ 1 ms',
  ylabel: 'pin gerilimi (V)',
  hlines: [
    { y: VIH, label: 'V_IH' },
    { y: VIL, label: 'V_IL' },
  ],
  w: 460,
  h: 220,
});

// Şekil 4: membran / kauçuk tuş takımı kesiti
const FIG_MEMB = svg(
  text(130, 20, 'Kauçuk tuş + karbon hap') +
  `<path class="sk-s" d="M40 150 H220"/>` +
  `<path class="hb-fill" d="M40 150 H220 V160 H40 Z"/>` +
  small(130, 175, 'kart (iç içe tarak yollar)') +
  `<path class="sk-s" d="M70 140 H90 M100 140 H120 M130 140 H150 M160 140 H180" stroke-width="3"/>` +
  `<path class="sk-s" d="M50 150 V120 Q60 90 90 80 H170 Q200 90 210 120 V150"/>` +
  `<rect class="sk-s" x="95" y="60" width="70" height="40" rx="8"/>` +
  `<rect class="hb-danger" x="100" y="100" width="60" height="10"/>` +
  `<rect class="sk-s" x="100" y="100" width="60" height="10"/>` +
  small(238, 106, 'karbon hap', 'start') +
  tick(236, 103, 162, 105) +
  small(130, 52, 'tuş') +
  small(130, 200, 'Basılınca hap tarakları köprüler:') +
  small(130, 212, 'sağlam 50–500 Ω, aşınmış > 5 kΩ') +
  // membran
  text(390, 20, 'Membran tuş takımı') +
  `<path class="sk-s" d="M300 70 H480"/>` +
  small(390, 62, 'üst folyo + gümüş mürekkep') +
  `<path class="sk-s" d="M300 100 H340 M440 100 H480"/>` +
  small(390, 90, 'ara katman (delikli)') +
  `<path class="sk-s" d="M300 130 H480"/>` +
  small(390, 148, 'alt folyo + gümüş mürekkep') +
  `<path class="sk-s" d="M360 74 H420 M360 126 H420" stroke-width="3"/>` +
  small(390, 178, 'Bas → iki mürekkep yüzü değer') +
  small(390, 190, 'Çatlak yol: kuyrukta kıvrım yeri') +
  small(390, 202, 'Gümüş göçü: nemde kendiliğinden basma'),
  500,
  222,
);

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        {
          p: 'Butonlar ve anahtarlar, kullanıcının cihaza dokunduğu yerdir; günde onlarca, bazen yüzlerce kez basılır. Bu yüzden basmayı algılamayan, iki kez algılayan ya da kendiliğinden basan tuş tezgâha en sık gelen arızalardandır. Karşına çıkacak başlıca türler: kartlara lehimli **tactile (dokunsal) butonlar** (6×6, 4×4, 3×6 mm), kaldıraçlı **mikroswitchler** (fare tuşu, kapı emniyet anahtarı, yazıcı ve ev aleti sınır anahtarları), uzaktan kumanda ve hesap makinelerindeki **kauçuk tuşlar ve karbon haplar**, ev aletlerinin ön panellerindeki **membran tuş takımları** ve ses ayarı ya da menü düğmesi olarak kullanılan **döner kodlayıcılar (rotary encoder)**.',
        },
        { h: 'Şikâyet nasıl gelir?' },
        {
          list: [
            '**“Tuşa çok bastırmak gerekiyor”** ya da **“bazen algılıyor”:** Kontak direnci artmış (oksit, kir, aşınmış karbon hap) ya da kubbe yorulmuş.',
            '**“Hiç algılamıyor”:** Kontak tamamen açık, bacak lehimi kopuk, yol kopuk, membran kuyruğu çatlamış ya da yukarı çekme direnci veya giriş pini arızalı.',
            '**“Bir kez basıyorum, iki kez algılıyor”:** Kontak sıçraması (bounce) artmış; fare tuşlarında ve eski mikroswitchlerde çok tipik (“çift tıklama”).',
            '**“Kendiliğinden basıyor, menü kendi kendine değişiyor”:** Nem veya sıvı kaçağı, tuş altında iletken kir, gümüş göçü, mekanik olarak basılı kalmış tuş, ya da kısa devre olmuş buton.',
            '**“Ses düğmesi ters ya da atlayarak çalışıyor”:** Döner kodlayıcının kontak yüzeyleri kirli/aşınmış; A ve B sinyalleri gürültülü.',
            '**“Kumandanın bazı tuşları çalışıyor, bazıları çalışmıyor”:** Karbon hap aşınması (en çok kullanılan tuşlar önce gider) ya da tuş matrisinde bir satır/sütun yolu kopuk.',
            '**“Mikrodalga fırın kapı kapalıyken çalışmıyor ya da sigorta atıyor”:** Kapı emniyet mikroswitchlerinden biri arızalı ya da yanlış takılmış. Bu özel ve tehlikeli bir durumdur (bkz. **güvenlik**).',
          ],
        },
        { h: 'İlk gözlem' },
        {
          steps: [
            'Tuşa bas ve **hisset**: net bir “tık” ve geri dönüş var mı? Tık yoksa ya da tuş geri gelmiyorsa mekanik sorun (kırık kubbe, yapışkan sıvı kalıntısı, kırık plastik kılavuz) vardır.',
            'Hangi tuşlar etkilenmiş, not al: **tek tuş** → o tuşun kendisi; **aynı satır ya da sütundaki tuşlar** → tuş matrisinde yol veya konnektör; **tüm tuşlar** → ortak hat, konnektör, besleme ya da denetleyici.',
            'Işık tutup bak: tuşun çevresinde yapışkan şeker, kahve izi, yeşil oksit, beyaz tuz izi var mı? Kumandalarda pil akması (beyaz-mavi kristal) tuş takımına kadar ilerleyebilir.',
            'Arızanın sıcaklık ve nemle değişip değişmediğini sor: banyoda, mutfakta ya da sabah soğukta artan “kendiliğinden basma”, kaçak akımın tipik işaretidir.',
            'Fare tuşu gibi mikroswitchlerde arıza belirli bir kullanım süresinden sonra yavaş yavaş başlar; hızlı tıklamada kaçırma ya da çift tıklama artarak gelir.',
          ],
        },
        {
          p: '**🔬 Simülatörde dene** düğmesiyle bu arızayı (açık devre buton) devrede ölçerek bulabilirsin; yukarıdaki **3B tezgâhta** ise butonun süreklilik ölçümünü, sökülmesini ve yeni butonun doğru yönde takılmasını adım adım izle.',
        },
      ],
    },
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { h: 'Buton nasıl çalışır?' },
        { fig: FIG_TACT, caption: 'Şekil 1 — 4 bacaklı tactile buton. Solda üstten görünüş: 1–2 ve 3–4 bacakları içeride birbirine bağlıdır; basınca iki çift birleşir. Sağda kesit: basma çubuğu metal kubbeyi çöktürür, kubbe orta kontağa değer.' },
        {
          p: 'Tactile butonun içinde paslanmaz çelik ya da fosfor bronzdan yapılmış ince bir **metal kubbe** vardır. Kubbe, kenarlarından dış kontağa (1–2) değer; ortası havadadır. Basma çubuğu kubbeyi belirli bir kuvvette (tipik 160–260 gf) birden çöktürür; bu çöküş hem parmağa “tık” hissini verir hem de kubbenin ortasını orta kontağa (3–4) değdirir. Yeni bir tactile butonun kontak direnci **100 mΩ’un altında**, ömrü 100 bin ile 1 milyon basış arasındadır. Mikroswitchte ise yaylı bir metal dil, belirli bir noktadan sonra “çıt” diye öteki konuma geçer (anlık geçiş mekanizması); COM, NO ve NC kontakları vardır.',
        },
        {
          p: 'Kauçuk tuşlarda tuşun altında iletken **karbon hap** bulunur; kart üzerinde iç içe geçmiş iki tarak şeklinde yol vardır, hap bu yolları köprüler. Karbon hap metal değildir, direnci **50–500 Ω** civarındadır ve bu değer devre için yeterlidir. Membran tuş takımında ise iki ince plastik folyo üzerine basılmış gümüş mürekkep yollar, delikli bir ara katmanla ayrılır; basınca iki yüz birbirine değer.',
        },
        {
          table: {
            head: ['Tür', 'Sağlam kontak direnci', 'Tipik ömür', 'En sık arıza'],
            rows: [
              ['Tactile (metal kubbe)', '< 100 mΩ', '100 bin–1 milyon basış', 'Oksit, kir, kubbe yorulması, çatlak lehim'],
              ['Mikroswitch', '< 50 mΩ', '1–10 milyon (mekanik)', 'Yay yorulması, çift tıklama, kontak oksidi'],
              ['Kauçuk + karbon hap', '50–500 Ω', 'Hapın aşınmasına bağlı', 'Hap aşınması, kir, şeker/yağ filmi'],
              ['Membran', '10–500 Ω', '1–5 milyon', 'Kuyrukta çatlak yol, gümüş göçü, nem'],
              ['Mekanik döner kodlayıcı', 'Kapalıyken < 1 Ω, gürültülü', '15–100 bin tur', 'Kayan kontak aşınması, kir, gevşek mil'],
            ],
          },
        },
        { h: 'Bozulma mekanizmaları' },
        {
          list: [
            '**Oksitlenme ve “kuru devre”:** Bir giriş pinini GND’ye çeken buton yalnız ' + fmt(ISW, 0) + ' µA civarında akım taşır (3,3 V / 10 kΩ). Bu akım, kontak yüzeyindeki ince oksit tabakasını delmeye yetmez. Gümüş kaplı kontaklarda kükürtlü hava ile kararma (gümüş sülfür) olur; buton sertleşir, “bastırınca çalışıyor”.',
            '**Kir ve sıvı:** Kahve, çay, şekerli içecek tuşun altında kuruyup yapışkan, yalıtkan bir film bırakır. Karbon hapın üstü yağ ve elden gelen kirle kaplanır.',
            '**Mekanik yorulma:** Metal kubbe ve mikroswitch yayı her basışta bükülür; milyonlarca çevrimden sonra kubbe çökmez ya da yay zayıflar. Fare tuşlarındaki çift tıklama çoğunlukla zayıflamış yayın kontakları sıçratmasıdır.',
            '**Kontak sıçraması (bounce):** Her mekanik kontak kapanırken birkaç kez zıplar; yeni bir butonda bu 1–5 ms sürer. Aşınmış kontakta süre 10–20 ms’ye çıkar ve yazılımdaki sıçrama süzgecini (debounce) aşar.',
            '**Gümüş göçü (silver migration):** Membran tuş takımlarında, aralarında gerilim olan iki gümüş yol arasında nem varsa gümüş iyonları dendrit şeklinde birbirine doğru büyür. Sonuç, zamanla düşen bir kaçak direncidir: tuş kendiliğinden basar.',
            '**Lehim çatlağı:** Butona yukarıdan basmak, bacak lehimlerini sürekli zorlar; özellikle kasaya oturmayan, yalnız lehimiyle tutunan büyük butonlarda halka çatlağı oluşur (bkz. **Soğuk ve çatlak lehim**).',
            '**Membran kuyruğu kırılması:** Membranın konnektöre giden esnek kuyruğu söküm sırasında keskin kıvrılırsa gümüş mürekkep çatlar; satırın ya da sütunun tamamı ölür.',
          ],
        },
        { h: 'Zincirleme arızalar ve kök neden' },
        {
          list: [
            '**“Kendiliğinden basma”nın kök nedeni** çoğu zaman butonun kendisi değil, kartın nemli ya da kirli olmasıdır: flux artığı, sıvı izi, korozyon. Butonu değiştirip kartı temizlemezsen arıza sürer (bkz. **Sıvı teması ve korozyon**).',
            '**Giriş pini arızası:** Statik elektrik (ESD) çarpmış bir giriş pini, buton açıkken bile GND’ye kaçırabilir. Buton söküldükten sonra hâlâ pin “0” okuyorsa sorun denetleyicidedir.',
            '**Yukarı çekme direnci:** Kopuk ya da değeri kaçmış bir yukarı çekme direnci girişi havada bırakır; tuş basılmadan da rastgele değişir.',
            '**Kullanım:** Mikrodalga kapısını çarparak kapatmak kapı emniyet mikroswitchlerini, oyun sırasında fareye sert basmak sol tuşu erken bitirir.',
            '**Sıçrama ve yazılım:** Kartta donanım süzgeci (RC) yoksa ve yazılım debounce süresi kısaysa, yeni buton bile zamanla çift algılama yapar; bu bir tasarım zayıflığıdır.',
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
              ['Multimetre (süreklilik, Ω, DC V)', 'Buton direnci, pin gerilimi, yukarı çekme kontrolü', 'Süreklilik bipi ≈ 30–50 Ω altında öter; değeri de oku'],
              ['Osiloskop (isteğe bağlı)', 'Sıçrama ve kodlayıcı A/B sinyalleri', '1–10 ms/bölme, tek çekim (single) tetik'],
              ['Kalıntısız kontak temizleyici sprey', 'Mikroswitch, kodlayıcı, potansiyometre içi', 'Yağlı “kontak koruyucu” ya da genel amaçlı yağlayıcı sprey değil'],
              ['İzopropil alkol (%99), fırça, köpük uçlu çubuk', 'Karbon hap, kart tarakları, membran yüzeyi', 'Sabunlu su yalnız kauçuk tuş takımı için (karttan ayrı)'],
              ['Havya, lehim pompası, fitil, flux; SMD için sıcak hava', 'Buton sökme ve takma', 'Plastik butonlar ısıya duyarlı: kısa süre'],
              ['Karbon hap onarım seti / iletken yapıştırıcı', 'Aşınmış kumanda tuşları', 'Gümüşlü iletken boya membran onarımında'],
              ['Yedek tactile buton, mikroswitch, kodlayıcı', 'Değiştirme', 'Boyut, yükseklik, kuvvet, bacak düzeni birebir'],
              ['Kumpas', 'Buton boyu, basma çubuğu yüksekliği', 'Yanlış yükseklik kasadaki tuşla temas etmez'],
            ],
          },
        },
        { h: 'Güvenlik' },
        {
          steps: [
            '**Enerjiyi kes, pilleri çıkar.** Kumandalarda pil akması varsa eldiven tak; alkalin pil artığı yakıcıdır. Sirke ya da limon suyu ile nötrleştir, sonra izopropil alkolle temizle.',
            '**Şebekeye bağlı ev aletlerinde** (çamaşır makinesi, fırın, klima) tuş kartı çoğu zaman ana karta düşük gerilimle bağlıdır, ama aynı kutu içinde 230 V vardır. Fişi çek; ana karttaki büyük kondansatörün boşaldığını ölç (bkz. **Tamirde güvenlik**).',
            '**Mikrodalga fırın:** Kapı emniyet anahtarlarıyla çalışmadan önce fişi çek ve yüksek gerilim kondansatörünü (2000 V’u aşan gerilim taşıyabilir) yalıtımlı bir boşaltma aracıyla boşalt. Kapı anahtarlarının sırası ve tipi birebir aynı olmalıdır; yanlış takılan ya da köprülenen bir anahtar, kapı açıkken mikrodalga yayılmasına ya da sigortanın sürekli atmasına neden olur. Emin değilsen bu işi yetkili servise bırak.',
            '**ESD:** Buton doğrudan bir mikrodenetleyici pinine gider; topraklı bileklik kullan.',
            '**Kontak temizleyici sprey** yanıcıdır; sıcak havya yakınında ve enerji altındaki kartta kullanma, tamamen buharlaşmasını bekle (5–10 dakika).',
          ],
        },
        {
          box: 'warn',
          text: 'Kapı emniyet, kapak ya da sınır anahtarlarını (mikrodalga, çamaşır makinesi kapak kilidi, kıyıcı/blender emniyet anahtarı) **asla** tel ile köprüleme. Bu anahtarlar insanı dönen bıçaktan, ısıdan ya da mikrodalgadan korur. Arızalıysa aynı tipte yenisiyle değiştir.',
        },
      ],
    },
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { fig: FIG_PU, caption: 'Şekil 2 — Yukarı çekme dirençli tipik buton girişi. Basılıyken pin, R_PU ile R_kontak arasındaki bölücüyle belirlenir; bırakılmışken R_PU ile kartın nem/flux kaçağı R_kaçak arasındaki bölücüyle.' },
        { h: '1. Buton tarafını ölç (enerji kesik)' },
        {
          steps: [
            '**Buton bacaklarını belirle:** Süreklilik kipinde basmadan bacak çiftlerini dene: **hep bip** veren çiftler içeriden bağlı olanlardır (1–2 ve 3–4). Basınca öten çift asıl anahtarlanan çifttir.',
            '**Kontak direnci:** Direnç kipinde, butonun anahtarlanan iki bacağına probları koy (devre içinde ölçüyorsan paralel yolları unutma), butona normal bir kuvvetle bas. Sağlam tactile: **0,1–0,5 Ω** (prob direnci dâhil). **Birkaç Ω ile kΩ arası ve basma kuvvetine göre değişen değer** → kontak oksitli/aşınmış. Basınca **OL** → açık devre.',
            '**Bırakılmışken yalıtım:** Basmadan aynı iki bacak arasında **OL** (MΩ düzeyi) görmelisin. Birkaç kΩ–yüzlerce kΩ → buton içinde ya da kartta kaçak (nem, kir, gümüş göçü).',
            '**Karbon hap / membran:** Tuşa bas, kart tarafında ilgili satır ve sütun hatları arasında ölç: **50–500 Ω** normal, **> 2–5 kΩ** sınırda, OL ölü.',
            '**Mikroswitch:** COM–NO basılıyken < 0,2 Ω, bırakılmışken OL; COM–NC tersi. Kaldıraç yavaşça bastırılırken değerin birkaç kez gidip gelmesi yay ve kontak yorgunluğunu gösterir.',
            '**Lehim ve yol:** Buton bacağından denetleyici pinine (ya da konnektör pimine) süreklilik: bip ve < 1 Ω.',
          ],
        },
        { h: '2. Giriş tarafını ölç (enerji var)' },
        {
          steps: [
            'Multimetreyi DC V kipine al, siyah probu GND’ye, kırmızıyı denetleyicinin giriş pinine (ya da butonun pin tarafındaki bacağına) koy.',
            `Buton bırakılmışken **≈ ${fmt(VDD, 1)} V** (yukarı çekme var) görmelisin. ${fmt(VIH, 2)} V’un altı → kaçak ya da zayıf yukarı çekme. 0 V → pin GND’ye kısa devre, buton kısa devre ya da yukarı çekme direnci kopuk.`,
            `Butona bas: **≤ 0,1 V** görmelisin. ${fmt(VIL, 2)} V’tan yüksekse kontak direnci yüksektir (bölücüye bak). Hiç değişmiyorsa buton ya da yol açık.`,
            'Yukarı çekme direncini enerji kesikken ölç: GPIO pini ile VDD arası etikettekine (ör. 10 kΩ) yakın olmalı. Pin dahili yukarı çekme kullanıyorsa kartta direnç yoktur; bu durumda bırakılmış pin gerilimi kaçağa çok daha duyarlıdır.',
            'Aşağı çekme (pull-down) kullanan devrelerde her şey tersidir: bırakılmışken 0 V, basılıyken VDD. Şemaya ya da direncin nereye gittiğine bakarak hangisi olduğunu anla.',
          ],
        },
        {
          table: {
            head: ['Ölçüm', 'Sağlam', 'Arızalı', 'Anlamı'],
            rows: [
              ['Buton direnci, basılı', '0,1–0,5 Ω', 'Ω–kΩ, kuvvete göre değişken', 'Oksit, kir, aşınma'],
              ['Buton direnci, basılı', '0,1–0,5 Ω', 'OL', 'Kubbe kırık, bacak/lehim kopuk'],
              ['Buton direnci, bırakılmış', 'OL (MΩ)', 'kΩ düzeyi', 'Kaçak: nem, kir, gümüş göçü'],
              ['Karbon hap, basılı', '50–500 Ω', '> 5 kΩ ya da OL', 'Hap aşınmış ya da kirli'],
              ['Pin gerilimi, bırakılmış', `≈ ${fmt(VDD, 1)} V`, `< ${fmt(VIH, 2)} V`, 'Kaçak ya da yukarı çekme kopuk/zayıf'],
              ['Pin gerilimi, basılı', '≤ 0,1 V', `> ${fmt(VIL, 2)} V`, 'Kontak direnci yüksek'],
              ['Sıçrama süresi (osiloskop)', '< 5 ms', '> 10 ms', 'Aşınmış kontak ya da yay: çift algılama'],
            ],
          },
        },
        {
          formula: 'V<sub>pin</sub> = V<sub>DD</sub> · R<sub>kontak</sub> / (R<sub>kontak</sub> + R<sub>PU</sub>)',
          where: `Basılıyken pin gerilimi. Güvenli “0” için V<sub>pin</sub> ≤ V<sub>IL</sub> (CMOS’ta ≈ 0,3 · V<sub>DD</sub> = ${fmt(VIL, 2)} V). Buradan R<sub>kontak</sub> en fazla R<sub>PU</sub> · V<sub>IL</sub> / (V<sub>DD</sub> − V<sub>IL</sub>) = ${fmt(RC_MAX, 2)} kΩ (R<sub>PU</sub> = ${RPU} kΩ için).`,
        },
        {
          example: {
            title: 'Örnek 1 — Aşınmış membran tuş neden “bazen” algılanıyor?',
            q: `Bir fırının membran tuşu basılıyken ${RPAD} kΩ ölçülüyor. Giriş ${fmt(VDD, 1)} V beslemeli ve ${RPU} kΩ harici yukarı çekme dirençli. Basılıyken pin hangi gerilimde olur, denetleyici bunu nasıl okur?`,
            given: [`V<sub>DD</sub> = ${fmt(VDD, 1)} V, R<sub>PU</sub> = ${RPU} kΩ, R<sub>kontak</sub> = ${RPAD} kΩ`, `V<sub>IL</sub> = ${fmt(VIL, 2)} V, V<sub>IH</sub> = ${fmt(VIH, 2)} V`],
            steps: [
              `V<sub>pin</sub> = ${fmt(VDD, 1)} · ${RPAD} / (${RPAD} + ${RPU}) = **${fmt(VPAD, 2)} V**.`,
              `Bu değer V<sub>IL</sub> (${fmt(VIL, 2)} V) ile V<sub>IH</sub> (${fmt(VIH, 2)} V) arasında, yani **kararsız bölgededir**. Denetleyici kimi zaman 0, kimi zaman 1 okur; parmak basıncı değiştikçe sonuç da değişir.`,
              `Güvenli algılama için kontak direnci ${fmt(RC_MAX, 2)} kΩ altında olmalı; pratikte sağlam bir tuş 1 kΩ’un çok altında kalır.`,
            ],
            result: `Pin ≈ ${fmt(VPAD, 2)} V: tuş “bazen” algılanır. Tuş yüzeyini temizle; düzelmezse membranı ya da tuş takımını değiştir.`,
          },
        },
        {
          example: {
            title: 'Örnek 2 — Nem kaçağı: kendiliğinden basan tuş',
            q: `Banyoda kullanılan bir cihazda, buton bırakılmışken pin ile GND arasında kartın nemli yüzeyi yüzünden ${RLK} kΩ kaçak oluşuyor. Harici ${RPU} kΩ ve dahili ≈ ${RPU_INT} kΩ yukarı çekme ile pin gerilimini karşılaştır.`,
            given: [`V<sub>DD</sub> = ${fmt(VDD, 1)} V, R<sub>kaçak</sub> = ${RLK} kΩ`, `V<sub>IH</sub> = ${fmt(VIH, 2)} V`],
            steps: [
              `Harici ${RPU} kΩ: V = ${fmt(VDD, 1)} · ${RLK} / (${RLK} + ${RPU}) = **${fmt(VLK_EXT, 2)} V** → V<sub>IH</sub>’nin üstünde, hâlâ güvenle “1”.`,
              `Dahili ${RPU_INT} kΩ: V = ${fmt(VDD, 1)} · ${RLK} / (${RLK} + ${RPU_INT}) = **${fmt(VLK_INT, 2)} V** → kararsız bölge; tuş kendiliğinden basılmış gibi okunabilir.`,
              `Güvenli “1” için en küçük kaçak direnci: R<sub>PU</sub> · V<sub>IH</sub> / (V<sub>DD</sub> − V<sub>IH</sub>). Harici ${RPU} kΩ’da ${fmt(RLEAK_MIN, 1)} kΩ, dahili ${RPU_INT} kΩ’da ${fmt(RLEAK_MIN_INT, 0)} kΩ.`,
            ],
            result: 'Zayıf (yüksek değerli) yukarı çekme, nem kaçağına çok daha duyarlıdır. Çözüm kartı temizleyip kurutmak, koruyucu lak sürmek ve gerekirse harici 4,7–10 kΩ yukarı çekme eklemektir.',
          },
        },
        { h: 'Döner kodlayıcı (rotary encoder) teşhisi' },
        {
          p: 'Mekanik kodlayıcının üç ana ucu vardır: A, B ve ortak (C, genellikle GND). Mil döndükçe A ve B, aralarında çeyrek periyot (90°) faz farkı olan iki kare dalga üretir; denetleyici hangisinin önde olduğuna bakarak yönü anlar. Kayan kontaklar kirlenince her geçişte kısa kesintiler olur; denetleyici bunları ters yönde adım sanar. Osiloskopla A ve B’yi aynı anda izle, mili yavaşça döndür: temiz kare dalga yerine kenarlarda çok sayıda iğne görüyorsan kontaklar aşınmıştır. Multimetreyle her tık (detent) konumunda A–C ve B–C arasında ya 0–1 Ω ya da OL görmelisin; ara değerler (yüzlerce Ω) kirli kontağı gösterir.',
        },
      ],
    },
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: 'A. Temizlik ile onarım' },
        {
          steps: [
            '**Kauçuk tuş takımı (kumanda, hesap makinesi):** Kasayı aç, kauçuk takımı karttan ayır. Kart üzerindeki tarak yolları izopropil alkollü köpük çubukla sil. Kauçuk takımı ılık sabunlu suyla yıka, iyice durula ve tamamen kurut. Karbon hapların yüzeyini de alkolle sil.',
            '**Aşınmış karbon hap:** Hap yüzeyini alkolle temizledikten sonra direnci kart taraklarının üstünde basarak dene. Hâlâ > 2–5 kΩ ise hap onarım setindeki iletken diskleri iletken yapıştırıcıyla hapın üstüne yapıştır. İletken boya da kullanılabilir; ince tabaka sürüp tam kurumasını bekle.',
            '**Mikroswitch ve kodlayıcı:** Kalıntısız kontak temizleyiciyi ince hortumuyla gövdedeki açıklıktan kısa bir püskürtme ile ver, hemen ardından anahtara 20–30 kez bas (kodlayıcıyı 20–30 tur döndür). Hareket kontak yüzeyini temizler. Tamamen buharlaşmasını bekle.',
            '**Tactile buton:** Çoğu sızdırmazdır, sprey içine girmez; kiri temizlemek için butonun çevresini alkolle temizle. Buton içi oksitliyse en güvenilir çözüm değiştirmektir.',
            '**Membran:** Kuyruk konnektörünü aç, kuyruğun temas yüzeyini alkolle sil, tam derinliğe sür ve kilitle. Kuyrukta çatlak gümüş yol görürsen iletken gümüş boya ile ince bir köprü çizip kurut, üstünü ince bantla koru. Bu bir onarımdır ama dayanımı sınırlıdır.',
          ],
        },
        {
          box: 'mistake',
          title: 'Genel amaçlı yağlayıcı sprey',
          text: 'Genel amaçlı yağlayıcı (pas sökücü) spreyler kontak üzerinde yağlı bir film bırakır; bu film tozu tutar ve birkaç hafta sonra arızayı daha kötü hâliyle geri getirir. Kodlayıcı ve potansiyometrelerin içindeki özel gresi de yıkar. Yalnız **kalıntısız elektronik kontak temizleyici** kullan.',
        },
        { h: 'B. Butonu değiştirme' },
        {
          table: {
            head: ['Özellik', 'Örnek değerler', 'Neden önemli'],
            rows: [
              ['Gövde boyutu', '6×6, 4,5×4,5, 3×6, 2×4 mm', 'Kart ayak izine uymalı'],
              ['Basma çubuğu yüksekliği', '4,3 / 5 / 7 / 9,5 / 13 mm (6×6 için)', 'Kasa tuşu çubuğa değmeli ama sürekli basmamalı'],
              ['Basma kuvveti', '100 / 160 / 260 / 320 gf', 'Hissi ve yanlış basma direncini değiştirir'],
              ['Montaj', 'THT 4 bacak, SMD 4 ya da 2 ped, sağ açılı', 'Bacak düzeni ve yönü'],
              ['Mikroswitch akımı', '0,1 A (sinyal, altın) / 5 A–16 A 250 VAC (güç)', 'Güç devresinde sinyal tipi yanar; sinyal devresinde güç tipi oksitlenir'],
              ['Mikroswitch kaldıracı', 'Düz, makaralı, kısa/uzun kaldıraç', 'Çalışma noktası (basma mesafesi) aynı olmalı'],
              ['Kodlayıcı', 'Darbe/tur (ör. 20), tık sayısı, mil boyu ve tipi, butonlu/butonsuz', 'Yazılım adım sayısını darbe/tur’a göre bekler'],
            ],
          },
        },
        {
          steps: [
            'Enerjiyi kes, kartı tutucuya al. Butonun yönünü fotoğrafla ya da kartta işaretle.',
            '**THT buton:** Dört bacağa da flux ve taze lehim ekle. Lehim pompası ve fitille her bacağı boşalt; dört bacaklı butonu tek havyayla çıkarmak için bacakları sırayla ısıtıp butonu az az kaldırmak da işe yarar ama pedleri zorlar. En temizi tam boşaltmaktır.',
            '**SMD buton:** Bol flux sür, sıcak havayla (320–340 °C, orta akış) butonu ısıt ve cımbızla dik kaldır. Butonun plastik gövdesi ısıya dayanıksızdır; yenisini takarken sıcak havayı uzun tutma, gerekirse önce pedleri kalayla, sonra havyayla tek tek lehimle.',
            '**Yönü doğrula (en kritik adım):** Yeni butonu takmadan önce, multimetreyle hangi bacak çiftlerinin hep bağlı olduğunu bul. Kart üzerindeki pedlerin hangilerinin aynı yola gittiğine bak. Buton 90° yanlış döndürülürse içeriden bağlı çift, kartın iki ayrı hattını kısa devre eder: **buton hep basılı** görünür.',
            'Butonu oturt, kartla arasında boşluk kalmasın; iki çapraz bacağı lehimle, düzlüğünü kontrol et, sonra diğerlerini lehimle.',
            '**Mikroswitch:** Kaldıracın yönüne ve çalışma noktasına dikkat; kasa içindeki kam ya da kapı çıkıntısı anahtarı tam olarak bastırmalı ama dibe çakmamalı. Kablolu mikroswitchlerde pabuçları doğru uçlara (COM, NO, NC) tak; fotoğrafı burada işe yarar.',
            '**Kodlayıcı:** Mil somunu ve kasaya tutturma tırnakları mekanik yükü taşır; tırnakları lehimle, sonra beş bacağı (A, B, C ve buton uçları) lehimle.',
            'Flux artığını izopropil alkolle temizle; buton çevresindeki flux artığı nem tutar ve kaçak yaratır.',
          ],
        },
        { h: 'C. Sıçramayı (bounce) donanımla süzmek' },
        { fig: FIG_BOUNCE, caption: `Şekil 3 — Basma anında kontak sıçraması (ham) ve ${RF} kΩ · ${CF} nF RC süzgeçten geçmiş sinyal (τ = ${fmt(TAUF, 1)} ms). Süzülmüş sinyal V_IL’in altına tek ve temiz bir geçişle iner; Schmitt tetikli giriş ile birlikte çift algılama biter.` },
        {
          p: `Yazılımda debounce süresi yetmiyorsa ya da denetleyici yazılımına müdahale edemiyorsan, butona paralel küçük bir kondansatör ve seri bir direnç eklemek sıçramayı süzer. Tipik değer: pinle buton arasında ${RF} kΩ seri direnç ve pinden GND’ye ${CF} nF kondansatör (τ = R · C = ${fmt(TAUF, 1)} ms). Bu yöntem fare tuşu gibi çok hızlı tıklanan yerlerde tepkiyi biraz geciktirir; aşınmış mikroswitchi değiştirmenin yerini tutmaz, yalnız sınırda olan bir tasarımı iyileştirir. Pin Schmitt tetikli değilse yavaş yükselen sinyal eşik çevresinde salınabilir; o durumda araya 74HC14 tipi bir Schmitt tetikleyici eklenir.`,
        },
        {
          box: 'tip',
          title: 'Yukarı çekmeyi güçlendirmek',
          text: 'Nemli ortamda çalışan ve dahili yukarı çekme kullanan bir tuş takımında, her girişe harici 4,7–10 kΩ yukarı çekme direnci eklemek kaçak toleransını birkaç kat artırır. Aynı zamanda butondan geçen akım da artar (0,3–0,7 mA), bu da kontak yüzeyindeki oksidin delinmesine yardım eder.',
        },
      ],
    },
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        {
          steps: [
            '**Enerjisiz:** Bırakılmış butonda anahtarlanan bacaklar arası OL; basılıyken < 0,5 Ω. Komşu butonlar arasında ve buton–VDD arasında kısa devre yok.',
            '**Akım sınırlı ilk enerji:** Kartı ayarlı güç kaynağından, normal akımının biraz üstünde bir sınırla (ör. küçük bir kumanda kartı için 3 V, 50 mA) besle; akım beklenenin çok üstündeyse kapat ve lehim köprüsü ara.',
            `**Pin gerilimi:** Bırakılmışken ≈ ${fmt(VDD, 1)} V, basılıyken ≤ 0,1 V. Ara değer görüyorsan iş bitmemiştir.`,
            '**Her tuşu tek tek dene:** Tuş takımlarında tüm tuşları sırayla bas; birini atlamak, kart toplandıktan sonra yeniden sökmek demektir. Kumandada kızılötesi LED’i telefon kamerasıyla izlemek pratik bir kontroldür: her basışta LED titreşerek parlamalı.',
            '**Çift algılama testi:** Bir metin alanında ya da sayaç menüsünde 50 kez bas; algılanan basış sayısı 50 olmalı. Fare tuşlarında çift tıklama test sayfalarında hızlı ve yavaş basışla dene.',
            '**Kodlayıcı:** Her yönde yavaş ve hızlı 2–3 tam tur çevir; değer her tıkta tek adım ve doğru yönde değişmeli, ters adım olmamalı.',
            '**Nem/kaçak kontrolü:** Temizlenmiş kartı 30 dakika çalıştır; “kendiliğinden basma” şikâyeti varsa cihazı nemli bir ortamda (ör. ılık bir bez kartın yakınına, karta değmeden) bir süre beklet, girişlerin kararlı kaldığını izle.',
            '**Kasa ile deneme:** Kartı kasaya monte et; kasadaki tuş butonu sürekli bastırmamalı, her basışta net bir tık hissedilmeli.',
          ],
        },
        {
          calc: {
            title: 'Buton girişi: kontak direnci ve kaçak toleransı',
            inputs: [
              { k: 'vdd', label: 'Besleme (V_DD)', v: 3.3, unit: 'V' },
              { k: 'rpu', label: 'Yukarı çekme direnci', v: 10, unit: 'kΩ' },
              { k: 'rc', label: 'Basılıyken kontak direnci', v: 0.5, unit: 'kΩ' },
              { k: 'rl', label: 'Bırakılmışken kaçak direnci', v: 1000, unit: 'kΩ' },
            ],
            out: (v) => {
              const vdd = Number(v.vdd);
              const rpu = Number(v.rpu);
              const rc = Number(v.rc);
              const rl = Number(v.rl);
              if (!(vdd > 0) || !(rpu > 0)) return 'Besleme ve yukarı çekme direnci sıfırdan büyük olmalı.';
              if (!(rc >= 0) || !(rl > 0)) return 'Kontak direnci sıfır ya da pozitif, kaçak direnci sıfırdan büyük olmalı.';
              const vil = 0.3 * vdd;
              const vih = 0.7 * vdd;
              const vOn = (vdd * rc) / (rc + rpu);
              const vOff = (vdd * rl) / (rl + rpu);
              const on = vOn <= vil ? 'güvenle **0** (basıldı)' : vOn < vih ? '**kararsız bölge**: bazen algılanır' : '**1**: basış hiç algılanmaz';
              const off = vOff >= vih ? 'güvenle **1** (bırakıldı)' : vOff > vil ? '**kararsız bölge**: kendiliğinden basabilir' : '**0**: tuş hep basılı görünür';
              const rcMax = (rpu * vil) / (vdd - vil);
              const rlMin = (rpu * vih) / (vdd - vih);
              return `Basılıyken pin **${fmt(vOn, 2)} V** → ${on}. Bırakılmışken pin **${fmt(vOff, 2)} V** → ${off}. Bu yukarı çekmeyle kontak direnci en fazla ${fmt(rcMax, 2)} kΩ, kaçak direnci en az ${fmt(rlMin, 1)} kΩ olmalı (CMOS eşikleri 0,3/0,7 · V_DD).`;
            },
          },
        },
      ],
    },
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { fig: FIG_MEMB, caption: 'Şekil 4 — Solda kauçuk tuş ve karbon hap: hap kart üzerindeki iç içe tarak yolları köprüler. Sağda membran tuş takımı: delikli ara katmanla ayrılmış iki folyo basınca birbirine değer.' },
        {
          box: 'mistake',
          title: 'Tactile butonu 90° döndürerek takmak',
          text: 'Kare butonlar her yöne oturur ama içeriden bağlı bacak çiftleri bellidir. Yanlış yönde takılan buton, iki ayrı hattı sürekli kısa devre eder; cihaz açılışta “tuşa basılı” kipinde (ör. fabrika ayarına dönüş, yükleme kipi) başlayabilir. Takmadan önce süreklilikle çiftleri bul.',
        },
        {
          box: 'mistake',
          title: 'Kumanda tuşlarına folyo yapıştırmak',
          text: 'Alüminyum folyo parçası yapıştırmak kısa süre çalışır, ama folyo yapıştırıcısı yalıtkandır ve folyo kenarları komşu tarakları köprüleyip iki tuşu birden bastırabilir. İletken hap onarım setini ya da iletken boyayı kullan.',
        },
        {
          box: 'mistake',
          title: 'Kartı temizlemeden butonu değiştirmek',
          text: '“Kendiliğinden basma” şikâyetinde yeni buton takıp kartın altındaki flux artığını, sıvı izini ve korozyonu bırakırsan arıza birkaç gün içinde geri gelir. Kök neden çoğu zaman kaçaktır.',
        },
        {
          box: 'mistake',
          title: 'Mikroswitch yerine farklı çalışma noktalı benzerini takmak',
          text: 'Aynı boyda ama farklı kaldıraçlı ya da farklı çalışma kuvvetli bir mikroswitch, kapı kapalıyken tam basılmayabilir. Emniyet anahtarlarında bu, cihazın hiç çalışmaması ya da daha kötüsü yanlış durumda çalışması demektir.',
        },
        { h: 'Tamir mi, değişim mi?' },
        {
          table: {
            head: ['Durum', 'Karar', 'Gerekçe'],
            rows: [
              ['Tek tactile buton oksitli', 'Butonu değiştir', 'Parça çok ucuz, iş kısa; temizlik geçici kalır'],
              ['Kumanda: birkaç karbon hap aşınmış', 'Temizlik + hap onarımı', 'Kumandanın geri kalanı sağlam'],
              ['Kumanda: kart korozyonlu, çok tuş ölü', 'Yeni kumanda', 'İşçilik kumandadan pahalıya gelir'],
              ['Membran tuş takımı, kuyrukta çatlak', 'Membranı değiştir', 'Gümüş boya köprüsü geçicidir; membran yapıştırmalı ve hassastır'],
              ['Fare çift tıklama', 'Mikroswitch değiştir', 'Temizlik ve yay ayarı kısa ömürlüdür'],
              ['Emniyet anahtarı (mikrodalga, çamaşır makinesi kapağı)', 'Orijinal tip yedek', 'Güvenlik parçası; eşdeğeri birebir olmalı'],
              ['Döner kodlayıcı atlıyor', 'Temizlik dene, düzelmezse değiştir', 'Aşınmış kayan kontak temizlikle kısa süre düzelir'],
            ],
          },
        },
        { h: 'Önleme ve bakım' },
        {
          list: [
            'Tuş takımlarını ıslak bezle değil, hafif nemli bezle sil; sıvı tuş kenarından içeri sızar.',
            'Kumandada pil akmasını önlemek için uzun süre kullanılmayacaksa pilleri çıkar.',
            'Nemli ortamda çalışan kartlara koruyucu lak sür; butonun hareketli kısmını ve kontak açıklığını lakla kapatma.',
            'Tasarımda yukarı çekmeyi 4,7–10 kΩ seç, yazılımda 10–20 ms debounce uygula; mümkünse giriş Schmitt tetikli olsun.',
            'Sinyal devrelerinde (mA altı) altın kaplı kontaklı buton seç; gümüş kontak düşük akımda kararır.',
            'Mikrodalga ve çamaşır makinesi kapısını çarpmadan kapat; emniyet anahtarlarının ömrü uzar.',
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
            'Tek tuş arızası tuşun kendisini, aynı satır/sütun arızası matris yolunu ya da konnektörü, tüm tuşlar ise ortak hattı gösterir.',
            'Sağlam tactile buton basılıyken < 0,5 Ω, bırakılmışken OL; karbon hap 50–500 Ω.',
            `Basılıyken pin gerilimi V_IL’nin (≈ ${fmt(VIL, 2)} V) altında olmalı; ${RPU} kΩ yukarı çekmede kontak direnci en fazla ≈ ${fmt(RC_MAX, 1)} kΩ olabilir.`,
            '“Kendiliğinden basma”nın kök nedeni çoğu zaman nem, flux artığı ya da gümüş göçüdür; dahili (zayıf) yukarı çekme kaçağa daha duyarlıdır.',
            'Mikroswitch ve kodlayıcıda kalıntısız kontak temizleyici kullan; yağlı spreyler arızayı geri getirir.',
            'Tactile butonu takmadan önce içeriden bağlı bacak çiftlerini süreklilikle bul; 90° yanlış takılan buton hep basılı görünür.',
            `Çift algılama aşınmış kontağın sıçramasıdır; ${RF} kΩ · ${CF} nF RC süzgeç ve Schmitt tetik yardımcı olur ama aşınmış anahtarı değiştirmenin yerini tutmaz.`,
            'Emniyet anahtarları asla köprülenmez; birebir aynı tiple değiştirilir.',
          ],
        },
        {
          check: [
            { q: 'Kumandanın yalnız “ses +” ve “kanal +” tuşları çalışmıyor; ikisi de matriste aynı sütunda. İlk şüphen nedir?', a: 'O sütunun kart yolu ya da sütun hattının denetleyiciye bağlantısı; iki farklı tuşun aynı anda aşınması daha az olasıdır.' },
            { q: 'Bir tactile butonu basılıyken 25 Ω ölçüyorsun ve değer bastırdıkça değişiyor. Sonuç nedir?', a: 'Kontak yüzeyi oksitli ya da aşınmış; buton değiştirilmelidir. Sağlam buton 0,1–0,5 Ω gösterir.' },
            { q: `${fmt(VDD, 1)} V beslemeli, ${RPU} kΩ yukarı çekmeli bir girişte basılı tuşta pin 1,2 V. Ne anlarsın?`, a: `Kontak direnci yüksek (≈ 5–6 kΩ); pin V_IL (${fmt(VIL, 2)} V) ile V_IH (${fmt(VIH, 2)} V) arasında kararsız bölgede, tuş bazen algılanır.` },
            { q: 'Banyodaki bir cihazın tuşları kendiliğinden basıyor. Butonları değiştirmeden önce ne yaparsın?', a: 'Bırakılmış buton bacakları ve pin–GND arası kaçağı ölçer, kartı izopropil alkolle temizleyip kurutur, flux/korozyon izlerini giderir; gerekirse harici yukarı çekme ve koruyucu lak eklerim.' },
            { q: 'Yeni tactile buton takıldıktan sonra cihaz açılışta hep “tuşa basılı” kipine giriyor. Neden?', a: 'Buton 90° yanlış yönde takılmış; içeriden bağlı bacak çifti iki ayrı hattı sürekli birleştiriyor.' },
            { q: 'Bir fare tuşu tek basışta iki tıklama algılıyor. Neden olur ve kalıcı çözüm nedir?', a: 'Mikroswitch yayı ve kontakları aşınmış, sıçrama süresi yazılım süzgecini aşıyor; kalıcı çözüm mikroswitchi aynı tiple değiştirmektir.' },
            { q: 'Döner kodlayıcıyı temizlemek için neden genel amaçlı yağlayıcı sprey kullanmamalısın?', a: 'Yağlı film bırakır, tozu tutar ve içteki özel gresi yıkar; arıza kısa sürede daha kötü döner. Kalıntısız kontak temizleyici kullanılmalı.' },
            { q: 'Mikrodalga fırının kapı emniyet anahtarı arızalı. Neden köprülenemez ve nasıl değiştirilir?', a: 'Kapı açıkken mikrodalga yayılmasını önleyen güvenlik parçasıdır; köprülemek ciddi tehlike yaratır. Fiş çekilip yüksek gerilim kondansatörü güvenle boşaltıldıktan sonra birebir aynı tip ve sırayla yenisi takılır.' },
          ],
        },
      ],
    },
  ],
};
