// Tamir Atölyesi — LED aydınlatma arızası
import { svg, line, text, small, box, arrow, diode, probe, res } from './draw.js';
import { plot } from '../lessons/kit.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Örnek 1: şerit segmenti (3 LED + direnç), bir LED köprülenirse
const S_V = 12;
const S_VF = 3.0;
const S_N = 3;
const S_R = 150;
const S_I0 = ((S_V - S_N * S_VF) / S_R) * 1000; // mA
const S_I1 = ((S_V - (S_N - 1) * S_VF) / S_R) * 1000;
const S_PR0 = (S_I0 / 1000) ** 2 * S_R;
const S_PR1 = (S_I1 / 1000) ** 2 * S_R;

// Örnek 2: şerit gerilim düşümü
const L_M = 5; // m
const W_M = 14.4; // W/m
const R_LOOP = 0.08; // Ω/m (gidiş + dönüş bakır yolu)
const P_TOT = L_M * W_M;
const I12 = P_TOT / 12;
const I24 = P_TOT / 24;
const DROP12 = (R_LOOP * I12 * L_M) / 2;
const DROP24 = (R_LOOP * I24 * L_M) / 2;
const DROP12B = (R_LOOP * I12 * L_M) / 8; // iki uçtan besleme
const drop = (x, I, both) => {
  if (!both) return (R_LOOP * I / L_M) * (L_M * x - (x * x) / 2);
  const h = L_M / 2;
  const xx = x <= h ? x : L_M - x;
  return (R_LOOP * (I / 2) / h) * (h * xx - (xx * xx) / 2);
};

// Ampul: 230 V, dizi
const B_N = 12;
const B_VF = 6.0; // çift çipli LED
const B_STR = B_N * B_VF;
const B_I = 60; // mA

// LED I–V
const ivW = (v) => 20 * Math.exp((v - 3.0) / 0.08);
const ivR = (v) => 20 * Math.exp((v - 2.0) / 0.07);
// eğriyi 50 mA'de kes (grafiğin üstüne taşmasın)
const ivPts = (fn) => {
  const pts = [];
  for (let v = 1.5; v <= 3.8; v += 0.005) {
    const i = fn(v);
    if (i > 50) break;
    pts.push([v, i]);
  }
  return pts;
};

// ---------------------------------------------------------------- şekiller
function figBulb() {
  let s = '';
  s += box(10, 22, 90, 40, '230 V AC') + small(55, 52, 'L / N');
  s += box(128, 22, 90, 40, 'Sigorta R') + small(173, 52, '10 Ω / 1 W');
  s += box(246, 22, 90, 40, 'Köprü') + small(291, 52, '4 × 1N4007');
  s += box(364, 22, 140, 40, 'Bulk kond.') + small(434, 52, `≈ 325 V DC, 4,7 µF`);
  s += arrow(100, 42, 126, 42) + arrow(218, 42, 244, 42) + arrow(336, 42, 362, 42);
  s += line([[434, 62], [434, 88], [65, 88], [65, 108]]);
  s += box(10, 108, 110, 44, 'Sürücü (CC)') + small(65, 140, `ör. ${B_I} mA sabit`);
  s += line([[120, 130], [140, 130]]);
  for (let i = 0; i < 6; i++) {
    const x = 140 + i * 50;
    if (i === 3) s += `<rect class="hb-danger" x="${x - 4}" y="${112}" width="48" height="34" rx="4"/>`;
    s += diode(x, 130, '', '', 'led');
    if (i < 5) s += line([[x + 40, 130], [x + 50, 130]]);
  }
  s += line([[430, 130], [480, 130], [480, 182], [65, 182], [65, 152]]);
  s += small(310, 164, 'LED 4 açık devre → bütün dizi söner');
  s += small(260, 204, `Dizi: ${B_N} LED × ${fmt(B_VF, 0)} V ≈ ${fmt(B_STR, 0)} V (yalnız 6’sı çizildi)`);
  return svg(s, 520, 214);
}

function figTest() {
  let s = '';
  for (let i = 0; i < 3; i++) {
    const x = 40 + i * 80;
    s += diode(x, 120, '', '', 'led');
    s += small(x + 20, 146, `LED ${i + 1}`);
    if (i < 2) s += line([[x + 40, 120], [x + 80, 120]]);
  }
  s += line([[20, 120], [40, 120]]) + line([[240, 120], [260, 120]]);
  // probe LED 2
  s += probe(120, 120, true, 'kırmızı (anot)');
  s += `<path class="w-dcm" d="M160 120 l14 -22"/><circle class="sk-d" cx="160" cy="120" r="2.6"/>` + small(190, 92, 'siyah (katot)');
  s += small(140, 170, 'Kırmızı prob anoda, siyah prob katoda');
  s += box(290, 30, 210, 160, 'Ne görürsün?');
  s += small(300, 62, 'Test cihazı (≈ 30–300 V, 1–5 mA):', 'start');
  s += small(310, 80, 'sağlam: LED yanar, 2,8–3,2 V', 'start');
  s += small(310, 96, 'açık: yanmaz, gerilim tavana çıkar', 'start');
  s += small(310, 112, 'kısa: 0 V, yanmaz', 'start');
  s += small(300, 138, 'Multimetre diyot kipi (≈ 3 V):', 'start');
  s += small(310, 156, 'beyaz LED sönük yanar / OL', 'start');
  s += small(310, 172, 'yanmaması bozuk demek değil!', 'start');
  return svg(s, 520, 200);
}

function figIV() {
  return plot({
    series: [
      { pts: ivPts(ivR), label: 'kırmızı LED' },
      { pts: ivPts(ivW), label: 'beyaz LED' },
    ],
    x0: 1.5, x1: 3.8, y0: 0, y1: 52,
    xlabel: 'İleri gerilim V (V)', ylabel: 'Akım (mA)',
    vlines: [{ x: 2.0 }, { x: 3.0 }],
    hlines: [{ y: 20 }],
    marks: [{ x: 2.0, y: 20, label: 'kırmızı ≈ 2,0 V' }, { x: 3.0, y: 20, label: 'beyaz ≈ 3,0 V' }],
    ticksY: [0, 10, 20, 30, 40],
    w: 480, h: 220,
  });
}

function figDrop() {
  return plot({
    series: [
      { fn: (x) => 100 * (1 - drop(x, I12, false) / 12), label: '12 V, tek uçtan' },
      { fn: (x) => 100 * (1 - drop(x, I24, false) / 24), label: '24 V, tek uçtan' },
      { fn: (x) => 100 * (1 - drop(x, I12, true) / 12), label: '12 V, iki uçtan', dash: true },
    ],
    x0: 0, x1: L_M, y0: 88, y1: 106,
    xlabel: 'Şeridin başından uzaklık (m)', ylabel: 'Gerilim (% nominal)',
    w: 480, h: 220,
    ticksY: [88, 92, 96, 100],
  });
}

function figStrip() {
  let s = '';
  s += `<rect class="sk-s hb-fill" x="10" y="50" width="500" height="70" rx="3"/>`;
  s += line([[10, 62], [510, 62]]) + line([[10, 108], [510, 108]]);
  s += small(14, 44, '+12 V', 'start') + small(14, 136, '−', 'start');
  [[10, 'start'], [255, 'mid'], [500, 'end']].forEach(([x]) => {
    const px = x === 10 ? 14 : x === 500 ? 486 : 245;
    s += `<rect class="sk-s" x="${px}" y="56" width="20" height="12" rx="2"/><rect class="sk-s" x="${px}" y="102" width="20" height="12" rx="2"/>`;
  });
  [0, 1].forEach((g) => {
    const gx = g === 0 ? 50 : 290;
    for (let i = 0; i < 3; i++) {
      const x = gx + i * 50;
      s += `<rect class="sk-s" x="${x}" y="78" width="22" height="14" rx="2"/>`;
      s += line([[x + 22, 85], [i < 2 ? x + 50 : gx + 140, 85]]);
    }
    s += line([[gx - 10, 85], [gx, 85]]) + res(gx + 140, 85, '', '');
    s += line([[gx - 10, 85], [gx - 10, 62]]) + line([[gx + 200, 85], [gx + 200, 108]]);
    s += small(gx + 170, 102, 'R 150 Ω');
  });
  s += `<path class="sk-s hb-dash" d="M255 30 V140"/>`;
  s += small(255, 24, 'kesim çizgisi (bakır pedin ortası)');
  s += small(130, 160, 'segment: 3 LED + 1 direnç');
  s += small(370, 160, 'segment: 3 LED + 1 direnç');
  return svg(s, 520, 172);
}

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    // ------------------------------------------------------------ 1
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'LED aydınlatma arızaları tezgâha genellikle şu şikâyetlerle gelir: "Ampul hiç yanmıyor", "Açınca bir an yanıp sönüyor, sonra tekrar yanıyor (göz kırpıyor)", "Titreşimli, kamerada çizgili görünüyor", "Kapattığım hâlde hafif parlıyor", "Şeridin sonu sarımsı ve sönük", "Şeridin bir bölümü yanmıyor", "Panel lambanın bir köşesi karanlık". LED’in kendisi teorik olarak on binlerce saat dayanır; ama ucuz ampullerde LED’ler sıcak, dar bir kasada sınırına yakın akımla sürülür ve **ilk bozulan genellikle tek bir LED ya da sürücü devresindeki kondansatördür**.' },
        { p: 'Bu anlatım üç tip cihazı kapsar: **LED ampul** (E27/E14 duylu, 230 V), **LED panel ve armatür** (ayrı sürücülü) ve **12/24 V LED şerit**. Hepsinde ortak nokta, LED’lerin çoğunlukla **seri dizi** hâlinde bağlanmasıdır: dizideki bir LED açık devre olunca akım yolu kesilir ve bütün dizi söner. Yukarıdaki **3B tezgâhta** ampulün kubbesini çıkarma, LED’leri sırayla test etme ve bozuk LED’i bulma adımlarını izleyebilirsin; **🔬 Simülatörde dene** düğmesiyle de açık devre bir LED’i devrede ölçerek bulabilirsin.' },
        { h: 'Gözle ilk muayene' },
        { list: [
          '**Kararmış nokta:** LED çipinin sarı fosfor yüzeyinde ortada küçük siyah ya da kahverengi bir nokta, LED’in yandığını (bağ teli koptu, çip çatladı) gösterir. Büyüteçle bak; bozuk LED çoğu zaman buradan tanınır.',
          '**Kararmış/sararmış kart:** LED’lerin etrafında karton rengine dönmüş alüminyum kart, LED’lerin aşırı ısındığını gösterir. Birden fazla LED aynı şekilde yorulmuştur.',
          '**Şişmiş kondansatör:** sürücüdeki elektrolitik kondansatörün tepesi kabarmışsa veya dibinden sıvı sızmışsa titreme ve geç yanma nedenidir.',
          '**Yanık direnç, patlamış sigorta direnci:** girişteki küçük sigorta direnci (10 Ω civarı) açık ise ampul hiç yanmaz; kök neden genellikle köprü diyot veya bulk kondansatör kısa devresidir (bkz. **Sigorta atmış: cihaz hiç açılmıyor**).',
          '**Şerit:** kararmış LED, yanık direnç, ayrılmış yapışkan nedeniyle kalkan kart, konnektörde erimiş plastik, lehim noktasında yeşil oksit.',
        ] },
        { table: { head: ['Belirti', 'Muhtemel neden', 'İlk kontrol'], rows: [
          ['Ampul hiç yanmıyor', 'Açık LED (dizi kesik), sürücü arızası, sigorta direnci', 'LED’lere gözle bak, dizi gerilimini ölç'],
          ['Bir an yanıp sönüyor, tekrar', 'Bir LED zayıf/ısınınca açılıyor, sürücü korumaya giriyor', 'LED’leri tek tek test et'],
          ['Titreme (flicker)', 'Kurumuş çıkış/bulk kondansatörü, sürücü IC', 'ESR, kondansatör'],
          ['Kapalıyken hafif parlama', 'Anahtar nötrü kesiyor, kaçak akım (elektronik anahtar, ışıklı anahtar)', 'Anahtar bağlantısı'],
          ['Sönük, sarı ışık', 'Akım azalmış, kondansatörlü sürücüde X2 kondansatör değer kaybetmiş', 'Dizi akımı ölç'],
          ['Şeridin sonu sönük/sarı', 'Gerilim düşümü (uzun şerit, ince kablo)', 'Başta ve sonda gerilim ölç'],
          ['Şeridin bir segmenti sönük/yanmıyor', 'Segmentteki LED veya direnç açık, çatlak ped', 'Segment gerilimi, süreklilik'],
          ['Şeritte bazı renkler yok (RGB)', 'Kontrolcü kanalı/MOSFET, ortak + hattı', 'Kanal kanal ölç'],
        ] } },
        { box: 'warn', title: 'LED ampul kartı şebekeye doğrudan bağlıdır', text: 'Çoğu LED ampulde izolasyon trafosu yoktur: LED kartının alüminyum gövdesi bile çalışırken 230 V potansiyelindedir. Ampulü kubbesi açık çalıştırıp LED’lere dokunmak veya probla gezmek ölümcül olabilir. Enerjili ölçümü yalnız **ayırma (izolasyon) trafosu** üzerinden ve tek elle yap; mümkünse LED dizisini ayrı, düşük gerilimli bir test kaynağıyla dene.' },
      ],
    },
    // ------------------------------------------------------------ 2
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { h: 'LED nasıl çalışır, neden akımla sürülür?' },
        { p: 'LED bir diyottur: anottan katoda ileri yönde gerilim, ileri gerilim (V<sub>f</sub>) eşiğini geçince akım üstel olarak artar ve çip ışık verir. Beyaz LED aslında mavi ışık veren bir çip ve üzerine sürülmüş sarı fosfordur; V<sub>f</sub> değeri **2,8–3,2 V** (20–60 mA’de). Kırmızı LED 1,8–2,2 V, yeşil ve mavi 2,8–3,4 V civarındadır. Aydınlatma LED’lerinin bir kısmı tek pakette seri bağlı birden fazla çip içerir: 2835 paketli **6 V, 9 V, 18 V, 36 V** sürümleri vardır. Ampulün içine bakınca küçük bir LED’in 3 V değil 9 V düşürebileceğini unutma.' },
        { fig: figIV(), caption: 'LED’in akım–gerilim eğrisi (yaklaşık). Eşikten sonra çok küçük bir gerilim artışı akımı katlar: bu yüzden LED gerilimle değil akımla sürülür. Beyaz LED’in eşiği multimetre diyot kipinin verebildiği gerilimin sınırındadır.' },
        { p: 'Eğriden çıkan ders: LED’e "3 V ver" demek anlamsızdır; 2,9 V’ta 6 mA, 3,1 V’ta 70 mA akabilir. Bu yüzden LED’ler ya **sabit akım (CC) sürücü** ile ya da sabit gerilim kaynağı ve **seri direnç** (veya doğrusal akım kaynağı) ile sürülür. Şeritlerde 12 V’ta 3 LED + 1 direnç, 24 V’ta 6 LED + 1 direnç (ya da küçük bir akım kaynağı entegresi) bir **segment** oluşturur. Ampullerde ise 230 V’tan doğrultulmuş ≈ 325 V DC, birkaç düzine LED’in seri dizisini besler.' },
        { h: 'LED ampulün içi' },
        { fig: figBulb(), caption: 'Tipik LED ampul: sigorta direnci, köprü diyot, bulk kondansatör, sabit akım sürücü ve seri LED dizisi. Dizide tek bir LED açık devre olunca akımın gidecek yolu kalmaz; bütün LED’ler söner.' },
        { list: [
          '**Kondansatörlü (kapasitif) sürücü:** en ucuz tip. Bir X2 kondansatör (ör. 1–2,2 µF / 275 V AC) şebeke akımını sınırlar, köprü doğrultur, elektrolitik düzeltir. X2 kondansatör yaşlandıkça µF kaybeder, ampul sönükleşir.',
          '**Doğrusal sabit akım entegresi:** doğrultulmuş gerilim doğrudan LED dizisine gider, küçük bir entegre ve **akım algılama direnci** (R<sub>s</sub>) akımı sabitler. Akım genellikle I = V<sub>ref</sub> / R<sub>s</sub> ile ayarlanır.',
          '**Anahtarlamalı (buck) sabit akım sürücü:** daha kaliteli ampullerde bulunur; bobin, hızlı diyot ve bir MOSFET/entegre ile verimli çalışır. Çıkışta küçük bir elektrolitik kondansatör titremeyi azaltır.',
          '**Ayrı sürücülü panel ve armatür:** sürücü kutusu "Çıkış: 30–42 V, 300 mA" gibi bir **gerilim aralığı ve sabit akım** yazar; panel LED dizisi bu aralıktadır.',
        ] },
        { h: 'Bozulma mekanizmaları' },
        { list: [
          '**Isı:** LED ışık kadar ısı da üretir; çip sıcaklığı her 10 °C arttığında ömrü belirgin kısalır, fosfor sararır. Kapalı armatürde, ters duran (duy yukarıda) ampulde ısı birikir.',
          '**Aşırı akım:** ucuz ampuller daha çok ışık için LED’leri sınırda sürer. Bir LED’in bağ teli koptuğunda ya da çipi çatladığında **açık devre** olur. Daha seyrek olarak LED kısa devre olur; o zaman dizi yanmaya devam eder ama diğer LED’ler biraz daha çok gerilim alır.',
          '**Kondansatör kuruması:** sürücüdeki elektrolitik kondansatör sıcakta elektrolitini kaybeder, ESR’si artar; 100 Hz dalgalanma (ripple) LED akımına geçer: titreme. Kondansatörlü sürücülerde X2 kondansatörün µF kaybı ışığı azaltır.',
          '**Ani gerilim darbeleri:** şebekedeki darbeler sürücü entegresini ve köprüyü bozar; sigorta direnci açılır.',
          '**Nem ve oksitlenme (şerit):** banyoda, dış mekânda korumasız şeritte bakır pedler oksitlenir, lehim noktaları ve konnektörler ısınır.',
          '**Mekanik:** şeridi keskin köşede bükmek bakır yolu çatlatır; yapıştırma bandı ısıyla gevşeyince şerit sarkar, LED’ler soğutulmaz.',
          '**Gerilim düşümü (şerit):** uzun şeritte bakır yolların direnci yüzünden sona doğru gerilim düşer; son segmentler sönük ve sarımsı yanar. Bu bir "arıza" değil tasarım hatasıdır ama en sık şikâyetlerdendir.',
        ] },
        { h: 'Zincirleme arızalar: kök neden' },
        { list: [
          'Bir LED açık devre → dizi söner. Ama **o LED’i ne bozdu?** Aşırı sıcaklık (kötü soğutma), aşırı akım (sürücü ayarı) veya darbe. Yalnız LED’i değiştirirsen yanındaki LED birkaç hafta sonra aynı nedenle gider.',
          'Kısa devre köprü veya bulk kondansatör → sigorta direnci açılır → ampul hiç yanmaz.',
          'Kuruyan çıkış kondansatörü → LED’ler tepe akımlarla sürülür → daha fazla ısınır, erken yaşlanır.',
          'Şeritte ince besleme kablosu ve uzun hat → gerilim düşümü → kullanıcı daha güçlü (yüksek gerilimli) adaptör takar → şeridin başındaki segmentler aşırı akımla yanar.',
        ] },
      ],
    },
    // ------------------------------------------------------------ 3
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['LED test cihazı (0–300 V, akım sınırlı)', 'LED’leri devrede tek tek ve dizi olarak yakmak', 'Yüksek gerilimli çok çipli LED’leri de test eder'],
          ['Multimetre (diyot, DC V, mA)', 'Kırmızı LED, dizi gerilimi, şerit gerilimi, akım', 'Diyot kipi beyaz LED’i yakmaya yetmeyebilir'],
          ['Ayarlı DC güç kaynağı (0–30/60 V, akım sınırlı)', 'LED dizisini sürücüsüz denemek', 'Akımı 5–20 mA ile başlat'],
          ['ESR ölçer', 'Sürücü kondansatörleri', 'Kondansatörü boşalttıktan sonra'],
          ['Ayırma (izolasyon) trafosu', 'Enerjili ölçüm', 'Seri lamba ile birlikte kullan'],
          ['Sıcak hava istasyonu veya ısıtıcı plaka', 'Alüminyum karttan SMD LED sökmek', 'Havya alüminyum kartı ısıtamaz'],
          ['Termal macun, flux, ince lehim', 'LED montajı', 'Alüminyum karta yeni LED'],
          ['Plastik levye, ısı tabancası', 'Ampul kubbesini çıkarmak', 'Yapıştırıcıyı ısıtarak yumuşat'],
          ['Yedek LED (aynı paket, renk sıcaklığı, V<sub>f</sub>)', 'Değişim', 'Ör. 2835 3 V / 6 V / 9 V, 3000 K / 6500 K'],
        ] } },
        { h: 'Güvenlik adımları' },
        { steps: [
          'Ampulü duydan çıkar, armatürde sigortayı kapat. Kapattıktan sonra sürücüdeki bulk kondansatör hâlâ yüklü olabilir: birkaç dakika bekle ve uçlarını ölç; gerekiyorsa 1–10 kΩ dirençle boşalt.',
          'Kubbeyi çıkarırken polikarbonat kubbeyi ısı tabancasıyla hafifçe ısıt ve levyeyle çevresinden kaldır; gözlük tak, cam kubbeli eski tiplerde dikkatli ol.',
          'LED’leri enerjili ampulde probla gezme. Test için ya LED test cihazını enerjisiz karta, ya da ayarlı kaynağı sürücüden ayrılmış diziye uygula.',
          'Enerjili ölçüm şartsa (ör. sürücü çıkışı) ayırma trafosu ve seri lamba kullan, problara krokodil takıp bağladıktan sonra enerji ver, ölçüm sırasında karta dokunma.',
          'Güçlü LED’e (özellikle mavi ve beyaz) yakından bakma: kısa süre bile göz kamaştırır, uzun süre retinaya zarar verebilir. Test sırasında LED’in önüne kâğıt koy ya da akımı küçük tut.',
          'Sıcak hava ile çalışırken alüminyum kart uzun süre sıcak kalır; cımbızla tut, eldiven kullan.',
        ] },
      ],
    },
    // ------------------------------------------------------------ 4
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { h: 'A) LED ampul ve panel' },
        { steps: [
          '**Gözle tara:** büyüteçle bütün LED’lere bak; kararmış noktası olan LED birinci şüphelidir. Sürücüde şişmiş kondansatör, yanık sigorta direnci ara.',
          '**Sigorta direnci ve köprü:** enerjisiz, multimetre 200 Ω kipinde giriş direncini ölç (tipik 4,7–22 Ω). OL ise köprü diyotları diyot kipinde ölç (her biri bir yönde 0,5–0,7 V, ters yönde OL), bulk kondansatörde kısa devre ara.',
          '**LED’leri tek tek test et:** LED test cihazının uçlarını her LED’in anoduna (kırmızı) ve katoduna (siyah) değdir. Kartta LED’in kutbu genellikle bir köşe kesiği, + işareti veya pedin şekliyle gösterilir. Sağlam LED yanar; açık LED yanmaz ve test cihazı tavan gerilimini gösterir.',
          '**Multimetreyle:** diyot kipi çoğu ölçerde 2,5–3,3 V açık devre gerilimi ve ~1 mA verir. Kırmızı LED (1,8–2,2 V) bu kipte rahatça yanar ve 1,7–2,0 V okunur. Beyaz LED sönük yanabilir, hiç yanmayabilir ya da OL gösterebilir: bu, LED’in bozuk olduğu anlamına **gelmez**. 6 V ve üstü çok çipli LED’ler diyot kipinde hep OL görünür.',
          '**Dizi testi:** sürücüyü ayır, ayarlı kaynağı dizinin iki ucuna bağla, akım sınırını 5 mA’ye, gerilimi dizinin tahmini toplamının biraz üstüne ayarla (ör. 12 × 6 V = 72 V için 80 V gerekir; kaynağın yetmiyorsa diziyi parça parça dene). Sağlam dizi hafifçe yanar.',
          '**Sürücü çıkışı:** sürücüye sağlam bir LED dizisi (kendi dizisi tamir edildiyse o, değilse etiketteki gerilim aralığına uyan bir test dizisi) bağla; ayırma trafosu üzerinden enerji ver ve dizi akımını mA kipinde (seri) ölç. Etikette yazan akımın ±%10’u olmalı. CC sürücüyü yüksüz çalıştırma: çıkış gerilimi yükselir, çıkış kondansatörü zorlanır.',
          '**Titreme varsa:** sürücüdeki elektrolitik kondansatörleri söküp ESR ölç (bkz. **Şişmiş veya kurumuş elektrolitik kondansatör**). 4,7 µF / 400 V’luk bir kondansatörde ESR birkaç ohm civarı normaldir; onlarca ohm veya µF’in yarıya düşmesi kurumadır.',
        ] },
        { fig: figTest(), caption: 'Seri dizide tek LED’i test etmek: probları test edilen LED’in iki ucuna değdir. Test cihazının akımı yalnız o LED’den geçer; diğer LED’ler etkilenmez.' },
        { table: { head: ['Ölçüm', 'Sağlam', 'Arızalı', 'Not'], rows: [
          ['Beyaz LED, test cihazı (1–5 mA)', 'Yanar, 2,7–3,1 V', 'Yanmaz, gerilim tavanda (açık) / 0 V (kısa)', 'Tek çipli'],
          ['Çok çipli LED (6 / 9 / 18 V)', 'Yanar, 5,6–6,2 / 8,4–9,3 / 17–18,5 V', 'Yanmaz', 'Diyot kipi yetmez'],
          ['Kırmızı LED, diyot kipi', '1,7–2,0 V, sönük ışık', 'OL iki yönde / 0,00 V', 'Ters yönde OL'],
          ['Beyaz LED, diyot kipi', '2,6–3,0 V veya OL, sönük ışık olabilir', 'İki yönde 0,0x V (kısa)', 'OL tek başına karar değil'],
          ['Sigorta direnci (giriş)', '4,7–22 Ω', 'OL', 'Kök neden: köprü/bulk kısa'],
          ['Köprü diyotlar (her biri)', '0,5–0,7 V / OL', '0,0x V iki yönde', 'Diyot kipi'],
          ['Sürücü çıkış akımı', 'Etiket ±%10', 'Çok düşük / sıfır / dalgalı', 'Yük bağlıyken'],
          ['Bulk/çıkış kondansatörü ESR', 'Etiket sınırı içinde (birkaç Ω)', '> 2–3 kat', 'Titremenin nedeni'],
        ] } },
        { h: 'B) LED şerit' },
        { steps: [
          '**Adaptör gerilimi:** şerit 12 V ise adaptör çıkışını yükte ölç: 11,8–12,3 V. Yüksüzken doğru, yükte çöken adaptör (ör. 9 V) bozuktur veya güç yetmiyordur.',
          '**Başta ve sonda gerilim:** şerit yanarken kırmızı probu şeridin + pedine, siyahı − pedine değdir; önce başta, sonra sonda ölç. 12 V şeritte sonda 11 V’un altı fazla gerilim düşümüdür.',
          '**Yanmayan segment:** segmentin iki ucundaki + ve − pedlerinde gerilim varsa sorun segmentin içinde (açık LED, direnç, çatlak yol). Gerilim yoksa önceki segmentle bağlantı (çatlak ped, kopuk lehim) kesiktir.',
          '**Segmentin içinde:** enerjisiz, direncin değerini ölç (ör. 150 Ω; üzerinde "151" yazar). LED’leri test cihazıyla tek tek dene.',
          '**RGB şerit:** ortak uç + 12 V’tur; R, G, B uçları kontrolcüdeki MOSFET’lerle toprağa çekilir. Bir renk hiç yoksa önce o kanalı kontrolcüden ayırıp doğrudan − uca değdirerek dene: renk geliyorsa kontrolcü (MOSFET) arızalı.',
        ] },
        { fig: figStrip(), caption: '12 V şeritte iki segment: her segmentte 3 LED ve bir seri direnç. Şerit yalnız bakır pedlerin ortasından, çizilmiş kesim çizgisinden kesilir; başka yerden kesilirse o segment yanmaz.' },
        { example: { title: 'Şerit segmentinde köprüleme ne yapar?', q: `${S_V} V şeritte bir segment ${S_N} LED (her biri ${fmt(S_VF, 1)} V) ve ${S_R} Ω direnç içeriyor. Bir LED açık devre olmuş; "çabuk çözüm" olarak üzerine tel köprü atılıyor. Segment akımı ne olur?`, given: [`U = ${S_V} V`, `V<sub>f</sub> = ${fmt(S_VF, 1)} V`, `R = ${S_R} Ω`, `${S_N} LED → ${S_N - 1} LED`], steps: [
          `Normalde: I = (${S_V} − ${S_N} × ${fmt(S_VF, 1)}) / ${S_R} = ${fmt(S_I0, 0)} mA; direnç ${fmt(S_PR0 * 1000, 0)} mW harcar.`,
          `Köprüden sonra: I = (${S_V} − ${S_N - 1} × ${fmt(S_VF, 1)}) / ${S_R} = ${fmt(S_I1, 0)} mA; direnç ${fmt(S_PR1 * 1000, 0)} mW harcar (genellikle 0603/0805 direnç için ${fmt(S_PR1 / S_PR0, 0)} kat fazla).`,
          `Kalan iki LED’in akımı ${fmt(S_I1 / S_I0, 1)} katına çıkar: daha parlak yanarlar, aşırı ısınırlar ve kısa sürede onlar da bozulur.`,
        ], result: `Akım ${fmt(S_I0, 0)} mA’den ${fmt(S_I1, 0)} mA’e çıkar. Sabit gerilimle beslenen seri dirençli segmentte LED köprülemek bir tamir değildir; bozuk LED’i aynı tiple değiştir ya da segmenti kesip yeni segment ekle.` } },
        { calc: { title: 'LED dizisi ve köprüleme etkisi', inputs: [
          { k: 'type', label: 'Sürücü tipi', v: 'cv', options: [['cv', 'Sabit gerilim + seri direnç'], ['cc', 'Sabit akım (CC) sürücü']] },
          { k: 'u', label: 'Besleme gerilimi (CV)', v: 12, unit: 'V' },
          { k: 'r', label: 'Seri direnç (CV)', v: 150, unit: 'Ω' },
          { k: 'icc', label: 'Sürücü akımı (CC)', v: 60, unit: 'mA' },
          { k: 'n', label: 'Dizideki LED sayısı', v: 3, unit: 'adet' },
          { k: 'vf', label: 'LED ileri gerilimi', v: 3, unit: 'V' },
          { k: 'k', label: 'Köprülenen LED sayısı', v: 1, unit: 'adet' },
        ], out: (v) => {
          const n = Math.round(v.n);
          const k = Math.round(v.k);
          const { u, r, icc, vf, type } = v;
          if (!(n >= 1 && vf > 0 && k >= 0)) return 'LED sayısı en az 1, ileri gerilim pozitif, köprülenen sayısı 0 veya daha büyük olmalı.';
          if (k >= n) return 'Köprülenen LED sayısı dizideki LED sayısından küçük olmalı.';
          const vs0 = n * vf;
          const vs1 = (n - k) * vf;
          if (type === 'cc') {
            if (!(icc > 0)) return 'Sürücü akımı pozitif olmalı.';
            return `Dizi gerilimi ${fmt(vs0, 1)} V → ${fmt(vs1, 1)} V. Sabit akım sürücüde akım ${fmt(icc, 0)} mA kalır; her LED aynı güçle (${fmt((icc / 1000) * vf * 1000, 0)} mW) yanar, toplam ışık %${fmt((k / n) * 100, 0)} azalır. Ancak sürücünün çıkış gerilim aralığının alt sınırı ${fmt(vs1, 1)} V’un altında olmalı; değilse sürücü düzenleyemez, titrer veya korumaya girer. Kondansatörlü (kapasitif) sürücü gerçek CC değildir: orada akım da artar.`;
          }
          if (!(u > 0 && r > 0)) return 'Besleme gerilimi ve seri direnç pozitif olmalı.';
          if (u <= vs0) return `Besleme (${fmt(u, 1)} V) dizi gerilimini (${fmt(vs0, 1)} V) aşmıyor: dizi yanmaz ya da çok sönük yanar. Gerilimi veya LED sayısını kontrol et.`;
          const i0 = ((u - vs0) / r) * 1000;
          const i1 = ((u - vs1) / r) * 1000;
          return `Normal akım ${fmt(i0, 1)} mA; ${k} LED köprülenince ${fmt(i1, 1)} mA (%${fmt((i1 / i0 - 1) * 100, 0)} artış). Direnç gücü ${fmt(((i0 / 1000) ** 2) * r * 1000, 0)} mW → ${fmt(((i1 / 1000) ** 2) * r * 1000, 0)} mW. ${i1 > i0 * 1.2 ? 'Kalan LED’ler aşırı akımla yorulur: köprüleme yapma, LED’i değiştir.' : 'Artış küçük, ama yine de doğru tamir aynı LED ile değişimdir.'}`;
        } } },
        { h: 'Gerilim düşümü' },
        { fig: figDrop(), caption: `${L_M} m, ${fmt(W_M, 1)} W/m şeritte bakır yol boyunca gerilim (yaklaşık, gidiş+dönüş ${fmt(R_LOOP, 2)} Ω/m). 12 V şeridi tek uçtan beslemek sonda %${fmt((DROP12 / 12) * 100, 0)} düşüm verir; 24 V veya iki uçtan besleme düşümü belirgin azaltır.` },
        { example: { title: '5 metre şeridin sonu neden sarı?', q: `${L_M} m, ${fmt(W_M, 1)} W/m bir 12 V şerit tek uçtan besleniyor. Bakır yolların gidiş-dönüş direnci yaklaşık ${fmt(R_LOOP, 2)} Ω/m. Sonda gerilim ne olur, 24 V şeritte ne olurdu?`, given: [`P = ${L_M} × ${fmt(W_M, 1)} = ${fmt(P_TOT, 0)} W`, `r = ${fmt(R_LOOP, 2)} Ω/m`], steps: [
          `12 V’ta toplam akım: I = ${fmt(P_TOT, 0)} / 12 = ${fmt(I12, 1)} A.`,
          `Akım şerit boyunca LED’lere dağılarak azaldığı için düşüm, toplam akımın bütün yol direncinden geçmesinin yarısıdır: ΔU = I · r · L / 2 = ${fmt(I12, 1)} × ${fmt(R_LOOP, 2)} × ${L_M} / 2 = ${fmt(DROP12, 2)} V. Sonda ≈ ${fmt(12 - DROP12, 1)} V.`,
          `Aynı güçte 24 V şerit ${fmt(I24, 1)} A çeker: ΔU = ${fmt(DROP24, 2)} V, yani %${fmt((DROP24 / 24) * 100, 1)} (12 V’ta %${fmt((DROP12 / 12) * 100, 0)}).`,
          `12 V şeridi iki uçtan beslersen en kötü nokta ortada olur ve düşüm ≈ ${fmt(DROP12B, 2)} V’a iner.`,
        ], result: `12 V tek uçta sonda ≈ ${fmt(12 - DROP12, 1)} V: seri dirençli segmentlerde akım bu düşüşle orantısız azalır, son metre sönük ve sarımsı görünür. Çözüm: iki uçtan veya ortadan besleme, kalın besleme kablosu, uzun hatlarda 24 V şerit.` } },
      ],
    },
    // ------------------------------------------------------------ 5
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: '1) Ampulde bozuk LED’i değiştirme' },
        { steps: [
          'Kubbeyi çıkar, LED kartını yuvasından vidalarını sökerek veya macunundan kaldırarak çıkar. Sürücüye giden iki teli (genellikle LED+ ve LED−) fotoğrafla.',
          'Bozuk LED’i test cihazıyla doğrula. Mümkünse **bütün LED’leri** test et: bazen iki LED birden açıktır ya da biri "ısınınca açılan" zayıf LED’dir.',
          'Alüminyum kartı ısıtıcı plakaya (≈ 200–230 °C) koy veya alttan sıcak hava ile ısıt; havya alüminyum kartın ısıyı dağıtması yüzünden lehimi eritmeye yetmez. Lehim erir erimez LED’i cımbızla kaldır.',
          'Yedek LED’i seç: **aynı paket** (ör. 2835, 5730, 3030), **aynı V<sub>f</sub> sınıfı** (3 V, 6 V, 9 V...), **aynı renk sıcaklığı** (3000 K sıcak beyaz, 6500 K soğuk beyaz), en az aynı akım sınıfı. Kendi kartından sağlam bir LED almak yerine (diziyi kısaltır) yedek LED kullan.',
          'Pedleri flux ile temizle, ince lehim sür. Yeni LED’i **kutbuna dikkat ederek** (katot işareti: kesik köşe, yeşil nokta, termal pedin yönü) yerleştir, kartı tekrar ısıtarak lehimle. Termal pedli LED’lerde altı tam lehimlenmeli; aksi hâlde LED soğutulmaz.',
          'Kart soğuyunca bütün diziyi test cihazıyla yak; her LED eşit parlamalı.',
          'Kartı yuvasına takarken altındaki termal macunu veya termal pedi yenile: LED kartının ısısı gövdeye aktarılmalı.',
        ] },
        { h: '2) Köprüleme: neden ve ne zaman yapılmaz' },
        { p: 'Yedek LED yoksa açık LED’in iki pedini telle köprüleyip ampulü yakmak yaygın bir kestirmedir. Ne olacağı sürücünün tipine bağlıdır:' },
        { list: [
          '**Gerçek sabit akım (buck veya doğrusal CC) sürücü:** akım aynı kalır; dizi gerilimi bir LED kadar azalır, ışık biraz azalır. Doğrusal sürücüde fazla gerilim sürücü entegresinin üzerinde ısıya dönüşür, entegre ısınır. Çok LED köprülenirse sürücü düzenleme aralığından çıkar.',
          '**Kondansatörlü (kapasitif) sürücü ve sabit gerilim + direnç (şerit):** akım dizinin geriliminin azalmasıyla **artar**; kalan LED’ler daha çok akım ve ısı alır, zincirleme bozulur.',
          '**Ampullerin çoğu zaten sınırda sürülür:** bir LED’in bozulmasının nedeni çoğu zaman yüksek akım ve ısıdır. Köprülemek bu nedeni ortadan kaldırmaz, kalan LED’leri daha çok zorlar.',
        ] },
        { box: 'warn', title: 'Köprüleme bir tamir değildir', text: 'Köprülediğin ampul birkaç hafta yanar, sonra bir LED daha gider. Ayrıca köprü telini alüminyum karta gelişigüzel lehimlemek, lehim taşmasıyla dizinin başka bir noktasını karta (ve dolayısıyla gövdeye) değdirebilir: şebeke gerilimli bir karta yapılan her iş yalıtım kurallarına uymalıdır. Doğru tamir aynı LED’le değişimdir; ampul ucuzsa değiştirmek daha doğrudur.' },
        { box: 'tip', title: 'Ömrü uzatmak için akımı biraz düşür', text: 'Doğrusal CC sürücülü ampullerde akım genellikle bir veya iki **akım algılama direnci** (R<sub>s</sub>, ör. 10–30 Ω) ile ayarlanır. LED değiştirdikten sonra bu dirence paralel bağlı iki dirençten birini sökmek veya değerini %15–30 artırmak akımı aynı oranda düşürür: ışık biraz azalır ama LED’ler serin çalışır ve ömür belirgin uzar. Bunu yalnız sürücü tipinden eminsen ve ölçerek yap.' },
        { h: '3) Sürücü onarımı' },
        { steps: [
          'Titreyen ampulde sürücüdeki elektrolitik kondansatörleri değiştir: **aynı µF, gerilim ≥ eskisi (bulk için 400 V), 105 °C sınıfı, uzun ömürlü (düşük ESR)**. Boyut sığmalı; kubbeyi kapatabilmelisin.',
          'Sigorta direnci açıksa önce köprü diyotları, bulk kondansatörü ve sürücü entegresini kontrol et. Sigorta direncini aynı değer ve güçte **sigortalı (fusible) direnç** ile değiştir; sıradan direnç veya tel koyma.',
          'Kondansatörlü sürücüde X2 kondansatörün µF değerini ölç; %20’den fazla düşmüşse aynı µF ve 275–310 V AC sınıfı **X2** kondansatörle değiştir (DC kondansatör kullanma).',
          'Ayrı sürücülü panelde sürücüyü değiştireceksen etikete göre seç: **çıkış akımı aynı** (ör. 300 mA), **çıkış gerilim aralığı** panel dizisinin gerilimini kapsamalı (ör. 30–42 V aralığı, 36 V dizi), güç en az eşit, izolasyonlu tip tercih et.',
        ] },
        { h: '4) LED şerit onarımı' },
        { steps: [
          'Yanmayan segmenti belirle, enerjiyi kes.',
          'Segmentin iki ucundaki kesim çizgilerinden (bakır pedin tam ortasından) makasla kes.',
          'Yeni segmenti aynı tipte (gerilim, LED tipi, renk sıcaklığı, IP sınıfı) şeritten kes. Pedleri temizle, flux sür, ince lehimle kalayla.',
          'İki parçayı kısa telle veya lehimsiz konnektörle birleştir: + ile +, − ile −. RGB’de renk sırasına dikkat (+, G, R, B gibi baskıya bak).',
          'Silikon kaplı (IP65) şeritte silikonu maket bıçağıyla pedin üstünden dikkatlice soy, lehimden sonra ısıyla daralan makaron veya silikonla yeniden yalıt.',
          'Uzun şeritte son segmentler sönükse besleme kablosunu şeridin ortasına veya iki ucuna taşı, kesiti artır (ör. 5 m 12 V şerit için en az 0,75–1,5 mm²).',
        ] },
        { table: { head: ['Parça', 'Seçimde bakılacak', 'Örnek'], rows: [
          ['SMD LED (ampul)', 'Paket, V<sub>f</sub> sınıfı, renk sıcaklığı, akım', '2835, 9 V, 6500 K, 60 mA'],
          ['Bulk/çıkış kondansatörü', 'µF, gerilim, 105 °C, boyut', '4,7 µF / 400 V, 105 °C'],
          ['Sigorta direnci', 'Ω, güç, sigortalı tip', '10 Ω / 1 W fusible'],
          ['X2 kondansatör', 'µF, 275–310 V AC, X2 sınıfı', '1,2 µF / 310 V AC X2'],
          ['Panel sürücüsü', 'Çıkış akımı, gerilim aralığı, güç, izolasyon', '300 mA, 30–42 V, 12 W'],
          ['LED şerit', 'Gerilim, W/m, LED/m, renk sıcaklığı, IP', '24 V, 9,6 W/m, 60 LED/m, 4000 K, IP20'],
        ] } },
      ],
    },
    // ------------------------------------------------------------ 6
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { steps: [
          '**Enerjisiz kontrol:** LED dizisini test cihazıyla baştan sona yak; bütün LED’ler eşit parlamalı. Sürücü girişinde kısa devre olmadığını (giriş direnci 4,7–22 Ω civarı, OL ya da 0 değil) ölç.',
          '**İlk enerji seri lamba ile:** ampulü 25–40 W akkor seri lamba üzerinden ver. Küçük bir LED ampul seri lambayla da yanmalı; seri lamba tam parlıyorsa kısa devre var.',
          '**Ayırma trafosu üzerinden ölç:** dizi akımını mA kipinde (dizi ile sürücü arasına seri) ölç; tamir öncesi veya etiket değeriyle karşılaştır. Dizi gerilimini ölç: LED sayısı × V<sub>f</sub> ile uyumlu olmalı.',
          '**Titreme kontrolü:** telefon kamerasıyla ampule bak; belirgin yatay çizgiler 100 Hz dalgalanma demektir. Çıkış kondansatörü yenilendiyse çizgiler azalmalı.',
          '**Isınma:** ampulü kubbesi kapalı, normal konumunda 30 dakika çalıştır. Gövde elle tutulabilir sıcaklıkta (≈ 50–60 °C) olmalı; daha sıcaksa termal macun/ped temasını kontrol et.',
          '**Şerit:** yük altında başta ve sonda gerilimi tekrar ölç; renk ve parlaklık şerit boyunca eşit olmalı. Konnektör ve lehim noktaları 15 dakika sonra ılık olmamalı.',
          '**Aç-kapa denemesi:** 10–20 kez aç kapat; her seferinde gecikmesiz ve titremesiz yanmalı. Kapalıyken parlıyorsa anahtarın fazı kestiğini kontrol et.',
        ] },
        { table: { head: ['Test', 'Kabul ölçütü', 'Tutmazsa'], rows: [
          ['Dizi testi (test cihazı)', 'Bütün LED’ler eşit yanar', 'Lehim, yanlış kutup, bozuk yedek LED'],
          ['Dizi akımı', 'Etiket / tamir öncesi ±%10', 'Sürücü, akım algılama direnci'],
          ['Kamera titreme testi', 'Belirgin çizgi yok', 'Çıkış/bulk kondansatörü, sürücü'],
          ['30 dk ısınma', 'Gövde ≤ 60 °C', 'Termal temas, akım fazla'],
          ['Şerit sonu gerilimi (12 V)', '≥ 11,4 V', 'Besleme noktası, kablo kesiti'],
        ] } },
      ],
    },
    // ------------------------------------------------------------ 7
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: '"Diyot kipinde yanmadı, LED bozuk"', text: 'Beyaz LED’in eşiği 2,8–3,2 V’tur; birçok multimetrenin diyot kipi bunu sağlayamaz. Çok çipli 6–36 V LED’ler ise hiç yanmaz. Sağlam LED’leri sökmemek için LED test cihazı veya akım sınırlı ayarlı kaynak kullan.' },
        { box: 'mistake', title: 'Sabit gerilim kaynağını doğrudan LED’e bağlamak', text: 'Test için 3 V’luk bir kaynağı beyaz LED’e direnç olmadan bağlamak, LED’in toleransına göre ya hiç yakmaz ya da yüzlerce mA akıtıp anında yakar. Her zaman akım sınırı (ayarlı kaynakta 5–20 mA) veya seri direnç kullan.' },
        { box: 'mistake', title: 'Şeridi herhangi bir yerden kesmek', text: 'Şerit yalnız işaretli kesim çizgilerinden kesilir; segmentin ortasından kesilen parçada LED’ler ve direnç yarım kalır, segment yanmaz.' },
        { box: 'mistake', title: '12 V şeride daha yüksek gerilimli adaptör', text: 'Son metreleri parlatmak için 14–15 V adaptör takmak, şeridin başındaki segmentlerin akımını katlar ve onları yakar. Gerilim düşümünü besleme noktası ve kablo kesitiyle çöz.' },
        { box: 'mistake', title: 'Kondansatörlü sürücüde enerjili ölçüm', text: 'Kapasitif sürücüde LED dizisinin her noktası şebekeye bağlıdır. Ayırma trafosu olmadan "bir bakayım" diye prob değdirmek, çarpılma ve ölçer patlaması riski taşır.' },
        { h: 'Tamir mi, değişim mi?' },
        { table: { head: ['Durum', 'Öneri', 'Gerekçe'], rows: [
          ['Ucuz ev ampulü, 1 açık LED', 'Genelde değiştir (yedek LED varsa tamir)', 'İşçilik ampul fiyatını aşar; kalan LED’ler de yorgun'],
          ['Pahalı/özel ampul, armatür, panel', 'LED veya sürücü tamiri', 'Parça ucuz, cihaz değerli'],
          ['Titreme, kuruyan kondansatör', 'Kondansatör değişimi', 'Hızlı ve kalıcı'],
          ['Kararmış kart, birçok LED sararmış', 'Değiştir', 'Bütün LED’ler ısıdan yaşlanmış'],
          ['Şeritte tek segment arızası', 'Segment değişimi', 'Basit ve ucuz'],
          ['Şeridin büyük kısmı oksitli/kalkık', 'Yeni şerit + alüminyum profil', 'Soğutma ve montaj da düzelir'],
        ] } },
        { h: 'Bakım ve önleme' },
        { list: [
          'Kapalı armatürde "kapalı armatüre uygun" ibaresi olan ampul kullan; ısı LED’in birinci düşmanıdır.',
          'Şeritleri alüminyum profile yapıştır: profil ısıyı dağıtır, şeridi düz tutar, LED ömrünü uzatır.',
          'Adaptörü şerit gücünün %20–30 fazlası olacak şekilde seç; sınırında çalışan adaptör ısınır ve gerilimi düşer.',
          'Uzun hatlarda 24 V şerit ve iki uçtan besleme kullan; besleme kablosunu kısa ve kalın tut.',
          'Kısılabilir (dimmerli) devrede yalnız "kısılabilir" yazan LED ampul kullan; uyumsuz dimmer titreme ve sürücü arızası yapar.',
          'Banyoda ve dış mekânda en az IP44/IP65 ürün kullan, bağlantıları nemden koru.',
        ] },
      ],
    },
    // ------------------------------------------------------------ 8
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'LED’ler çoğunlukla seri dizidir: tek bir açık LED bütün diziyi söndürür.',
          'Bozuk LED’i büyüteçle kararmış noktadan, kesin olarak LED test cihazıyla bulursun; probları tek LED’in anot ve katoduna değdir.',
          'Beyaz LED’in V<sub>f</sub> değeri 2,8–3,2 V’tur; multimetre diyot kipi yetmeyebilir, çok çipli LED’ler 6–36 V ister.',
          'Köprüleme kalıcı tamir değildir: sabit gerilim + dirençte ve kapasitif sürücüde kalan LED’lerin akımını artırır.',
          'Titreme genellikle kurumuş elektrolitik kondansatörden; sönükleşme kapasitif sürücüde X2 kondansatör kaybından gelir.',
          'Sigorta direnci açıksa kök nedeni (köprü, bulk kondansatör, sürücü kısa devresi) bul.',
          'Şerit yalnız kesim çizgisinden kesilir; uzun şeritte gerilim düşümü için iki uçtan besle veya 24 V kullan.',
          'LED ampul kartı şebeke potansiyelindedir: enerjili ölçüm yalnız ayırma trafosu ve seri lamba ile.',
        ] },
        { check: [
          { q: 'LED ampulde 12 LED’in hepsi sönük değil, tamamen karanlık. İlk şüphen nedir, nasıl doğrularsın?', a: 'Seri dizide bir LED açık devre (veya sürücü/sigorta direnci arızası). Büyüteçle kararmış noktaya bak, sonra LED test cihazının problarını her LED’in anot ve katoduna sırayla değdir; yanmayan LED bozuktur. Sigorta direncini ve sürücüyü de ölç.' },
          { q: 'Multimetrenin diyot kipinde beyaz LED OL gösterdi ve yanmadı. LED bozuk mudur?', a: 'Kesin değil. Diyot kipinin açık devre gerilimi beyaz LED’in 2,8–3,2 V eşiğine yetmeyebilir; çok çipli LED’ler hiç yanmaz. LED test cihazı veya akım sınırlı kaynakla tekrar dene.' },
          { q: `${S_V} V şerit segmentinde ${S_N} × ${fmt(S_VF, 1)} V LED ve ${S_R} Ω var. Bir LED köprülenirse akım ne olur?`, a: `${fmt(S_I0, 0)} mA’den ${fmt(S_I1, 0)} mA’e çıkar (${fmt(S_I1 / S_I0, 1)} kat). Kalan LED’ler ve direnç aşırı ısınır.` },
          { q: 'Gerçek sabit akım sürücülü bir ampulde bir LED köprülenirse ne olur?', a: 'Akım aynı kalır, dizi gerilimi bir LED kadar azalır, ışık biraz azalır. Doğrusal sürücüde fark sürücüde ısıya döner. Yine de LED’in bozulma nedeni (ısı, akım) ortadan kalkmaz; doğru tamir aynı LED’le değişimdir.' },
          { q: 'Yeni takılan bir ampul kamerada yoğun çizgili görünüyor ve gözle de titriyor. Neye bakarsın?', a: 'Sürücüdeki bulk/çıkış elektrolitik kondansatörlerinin ESR ve µF değerine; kurumuş kondansatör 100 Hz dalgalanmayı LED akımına geçirir. Aynı µF, ≥ gerilim, 105 °C düşük ESR tiple değiştir.' },
          { q: `5 m, ${fmt(W_M, 1)} W/m 12 V şeridin sonunda gerilim neden düşer, nasıl çözersin?`, a: `Şerit ${fmt(I12, 1)} A çeker; bakır yolların direnci sonda yaklaşık ${fmt(DROP12, 1)} V düşüm yapar. İki uçtan veya ortadan besle, kalın besleme kablosu kullan ya da 24 V şerit seç (aynı güçte düşüm ${fmt(DROP24, 1)} V).` },
          { q: 'Alüminyum LED kartından SMD LED’i havya ile sökmek neden zordur, ne kullanırsın?', a: 'Alüminyum ısıyı hızla dağıtır, havya lehimi eritecek sıcaklığa ulaştıramaz. Kartı ısıtıcı plakada veya alttan sıcak hava ile ısıtıp LED’i cımbızla alırsın.' },
          { q: 'Panel sürücüsü "300 mA, 30–42 V" yazıyor; panel dizisi 36 V. Sürücü değiştirirken nelere bakarsın?', a: 'Çıkış akımı aynı (300 mA) olmalı, çıkış gerilim aralığı 36 V’u kapsamalı, güç en az eşit (≈ 11–13 W) olmalı ve tercihen izolasyonlu tip seçilmeli.' },
        ] },
      ],
    },
  ],
};
