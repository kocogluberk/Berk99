// Tamir Atölyesi — Motor ve fan arızası
import { svg, line, text, small, box, cap, ind, res, npn, probe, gnd, motor } from './draw.js';

const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplanan değerler
// Kolektör dilimleri arası direnç (örnek okuma)
const SEG = [2.1, 2.1, 2.2, 2.1, 0.3, 2.1, null, 2.1]; // null = OL
const SEG_OK = SEG.filter((x) => x !== null && x > 1).reduce((a, b, _, arr) => a + b / arr.length, 0);

// Kondansatör: akım-gerilim yöntemi
const C_U = 230;
const C_I = 0.52; // A
const C_F = 50;
const C_MEAS = (C_I / (2 * Math.PI * C_F * C_U)) * 1e6; // µF
const C_RATED = 8;
const C_DEV = (C_MEAS / C_RATED - 1) * 100;
const C_IEXP = 2 * Math.PI * C_F * C_U * C_RATED * 1e-6; // A

// Fan devir teli
const TACH_F = 40; // Hz
const TACH_PPR = 2;
const RPM = (TACH_F * 60) / TACH_PPR;

// Tek faz motor uç direnci
const R_CR = 11.8;
const R_CS = 29.5;
const R_RS = R_CR + R_CS;

// DC motor kilitli rotor akımı
const DC_V = 12;
const DC_R = 1.6;
const DC_ISTALL = DC_V / DC_R;
const DC_I0 = 0.35;

// ---------------------------------------------------------------- şekiller
function figCommutator() {
  const cx = 140;
  const cy = 120;
  const R = 46;
  const r = 24;
  let s = '';
  s += `<circle class="sk-s" cx="${cx}" cy="${cy}" r="${R}"/><circle class="sk-s" cx="${cx}" cy="${cy}" r="${r}"/><circle class="sk-d" cx="${cx}" cy="${cy}" r="4"/>`;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + Math.PI / 8;
    s += line([[+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)], [+(cx + R * Math.cos(a)).toFixed(1), +(cy + R * Math.sin(a)).toFixed(1)]]);
    const b = (k * Math.PI) / 4;
    s += small(+(cx + 35 * Math.cos(b)).toFixed(1), +(cy + 35 * Math.sin(b) + 3).toFixed(1), String(((k + 6) % 8) + 1));
  }
  // fırçalar
  s += `<rect class="sk-s hb-fill" x="${cx - R - 26}" y="${cy - 9}" width="26" height="18"/><rect class="sk-s hb-fill" x="${cx + R}" y="${cy - 9}" width="26" height="18"/>`;
  s += `<path class="sk-s" d="M${cx - R - 26} ${cy} l-6 -6 l-6 12 l-6 -12 l-6 12 l-6 -6"/><path class="sk-s" d="M${cx + R + 26} ${cy} l6 -6 l6 12 l6 -12 l6 12 l6 -6"/>`;
  s += small(cx - R - 44, cy + 30, 'fırça + yay') + small(cx + R + 44, cy + 30, 'fırça + yay');
  // problar: üstteki iki komşu dilim
  const p1 = Math.PI * 1.5;
  const p2 = Math.PI * 1.75;
  s += probe(+(cx + R * Math.cos(p1)).toFixed(1), +(cy + R * Math.sin(p1)).toFixed(1), true, 'kırmızı');
  s += `<path class="w-dcm" d="M${(cx + R * Math.cos(p2)).toFixed(1)} ${(cy + R * Math.sin(p2)).toFixed(1)} l14 -22"/><circle class="sk-d" cx="${(cx + R * Math.cos(p2)).toFixed(1)}" cy="${(cy + R * Math.sin(p2)).toFixed(1)}" r="2.6"/>` + small(+(cx + R * Math.cos(p2) + 18).toFixed(1), +(cy + R * Math.sin(p2) - 26).toFixed(1), 'siyah');
  s += text(cx, 196, 'Kolektör (8 dilim), uçtan görünüş');
  // sağ: açıklama
  s += box(290, 30, 210, 150, 'Ölçüm yöntemi');
  s += small(300, 62, '1) Fırçaları çıkar (ya da kaldır).', 'start');
  s += small(300, 80, '2) Ölçeri 200 Ω kipine al.', 'start');
  s += small(300, 98, '3) Komşu iki dilime değ, oku.', 'start');
  s += small(300, 116, '4) Rotoru bir dilim çevir, tekrarla.', 'start');
  s += small(300, 140, 'Hepsi eşit: sargı sağlam', 'start');
  s += small(300, 156, 'Biri çok düşük: kısa devre bobin', 'start');
  s += small(300, 172, 'Biri OL: kopuk bobin / lehim', 'start');
  return svg(s, 520, 210);
}

function figSegBars() {
  const x0 = 60;
  const y0 = 170;
  const H = 130;
  const max = 3;
  let s = `<path class="sk-s" d="M${x0} 30 V${y0} H470"/>`;
  [0, 1, 2, 3].forEach((t) => {
    const y = y0 - (t / max) * H;
    s += `<path class="sk-s hb-dash" d="M${x0} ${y} H470" opacity="0.35"/>` + small(x0 - 6, y + 4, `${t}`, 'end');
  });
  s += small(24, 100, 'Ω');
  SEG.forEach((v, i) => {
    const x = x0 + 18 + i * 50;
    const val = v === null ? max * 1.05 : v;
    const h = (Math.min(val, max * 1.05) / max) * H;
    const bad = v === null || v < 1;
    s += `<rect class="${bad ? 'hb-danger' : 'hb-fill'}" x="${x}" y="${(y0 - h).toFixed(1)}" width="30" height="${h.toFixed(1)}"/><rect class="sk-s" x="${x}" y="${(y0 - h).toFixed(1)}" width="30" height="${h.toFixed(1)}" fill="none"/>`;
    s += small(x + 15, +(y0 - h - 5).toFixed(1), v === null ? 'OL' : fmt(v, 1));
    s += small(x + 15, y0 + 14, `${i + 1}–${((i + 1) % 8) + 1}`);
  });
  s += text(265, 204, 'Komşu dilim çifti');
  s += `<path class="sk-s hb-dash" d="M${x0} ${(y0 - (SEG_OK / max) * H).toFixed(1)} H470"/>`;
  return svg(s, 500, 214);
}

function figCapMotor() {
  let s = '';
  // L ve N
  s += line([[30, 50], [120, 50]]) + small(30, 42, 'L', 'start');
  s += line([[30, 190], [420, 190]]) + small(30, 182, 'N', 'start');
  // R terminali
  s += `<circle class="sk-d" cx="120" cy="50" r="3"/>` + text(120, 38, 'R');
  s += line([[120, 50], [170, 50]]) + ind(170, 50, 'Ana sargı (R–C)', `≈ ${fmt(R_CR, 1)} Ω`) + line([[230, 50], [420, 50]]);
  // kondansatör + yardımcı sargı
  s += line([[120, 50], [120, 120], [165, 120]]) + cap(165, 120, 'Kondansatör', `${C_RATED} µF / 450 V`);
  s += line([[205, 120], [240, 120]]) + `<circle class="sk-d" cx="240" cy="120" r="3"/>` + text(240, 144, 'S');
  s += ind(280, 120, 'Yardımcı sargı (S–C)', `≈ ${fmt(R_CS, 1)} Ω`) + line([[240, 120], [280, 120]]) + line([[340, 120], [420, 120]]);
  // C terminali
  s += line([[420, 50], [420, 190]]) + `<circle class="sk-d" cx="420" cy="120" r="3"/><circle class="sk-d" cx="420" cy="50" r="3"/>` + text(440, 124, 'C', 'start');
  s += small(440, 140, '(ortak)', 'start');
  s += small(230, 212, `R–S arası = ${fmt(R_CR, 1)} + ${fmt(R_CS, 1)} = ${fmt(R_RS, 1)} Ω (en büyük okuma)`);
  return svg(s, 500, 222);
}

function figDriver() {
  let s = '';
  s += text(250, 16, '+12 V');
  s += line([[250, 22], [250, 52]]) + motor(250, 70, 'M', '=') + line([[250, 88], [250, 110]]);
  // serbest geçiş diyodu (katot +12 V tarafında)
  s += line([[250, 34], [320, 34], [320, 60]]) + line([[250, 100], [320, 100], [320, 76]]);
  s += `<path class="sk-s" d="M312 76 L328 76 L320 62 Z M312 60 H328"/>`;
  s += small(334, 72, 'D: 1N4007 / 1N5819', 'start');
  s += `<circle class="sk-d" cx="250" cy="34" r="2.6"/><circle class="sk-d" cx="250" cy="100" r="2.6"/>`;
  // transistör
  s += npn(226, 136, 'Q (NPN, ör. TIP120)');
  s += line([[250, 162], [250, 172]]) + gnd(250, 172);
  s += res(150, 136, 'R baz', '1 kΩ') + line([[210, 136], [226, 136]]);
  s += line([[90, 136], [150, 136]]) + small(86, 140, 'PWM', 'end');
  // ölçüm notları
  s += small(40, 40, 'Q kapalı: C–E ≈ 12 V', 'start');
  s += small(40, 56, 'Q tam iletim: C–E < 0,3 V', 'start');
  s += small(40, 72, 'Q iletim: B–E ≈ 0,7 V', 'start');
  return svg(s, 500, 200);
}

// ---------------------------------------------------------------- içerik
export default {
  sections: [
    // ------------------------------------------------------------ 1
    {
      id: 'belirti',
      title: 'Belirtiler ve ilk gözlem',
      blocks: [
        { p: 'Motorlu cihazlar tezgâha çoğu zaman sesleriyle gelir: "Vınlıyor ama dönmüyor", "Elimle çevirince dönmeye başlıyor", "Çok ses yapıyor, takırdıyor", "Kıvılcım saçıyor, yanık kokuyor", "Bir dakika çalışıp sigortayı attırıyor", "Bilgisayar fanı açılışta bağırıyor sonra sessizleşiyor". Bu cümlelerin her biri farklı bir arızayı işaret eder ve sen onu dinleyerek, koklayarak ve elle çevirerek daha multimetreyi eline almadan büyük ölçüde daraltabilirsin.' },
        { p: 'Bu anlatımda tezgâhta en sık karşılaşacağın motor tiplerini birlikte ele alacağız: **fırçalı DC motor** (oyuncak, akülü alet, araba cam motoru, küçük pompa), **fırçasız DC fan** (bilgisayar, adaptör, buzdolabı fanı), **üniversal motor** (matkap, süpürge, mikser, blender, çamaşır makinesi eski tipleri), **tek fazlı kondansatörlü asenkron motor** (vantilatör, aspiratör, pompa, kompresör, klima dış fanı) ve **gölge kutuplu motor** (mikrodalga tabla motoru, küçük aspiratör, buzdolabı fanı). Yukarıdaki **3B tezgâhta** fan motorunun sökülmesini, rulman ve sargı kontrolünü adım adım izleyebilirsin; **🔬 Simülatörde dene** düğmesiyle de transistörle sürülen bir motorda kopuk sargıyı ölçerek bulabilirsin.' },
        { h: 'Belirti → ilk şüphe' },
        { table: { head: ['Belirti', 'Muhtemel arıza', 'İlk kontrol'], rows: [
          ['Uğulduyor, dönmüyor; elle itince dönüyor', 'Kondansatör zayıf/bozuk (tek faz), yardımcı sargı kopuk', 'Kondansatör µF ölçümü'],
          ['Uğulduyor, elle de zor dönüyor, ısınıyor', 'Rulman/yatak sıkışmış, kuru burç', 'Fişi çek, mili elle çevir'],
          ['Hiç ses yok, hiç tepki yok', 'Kopuk sargı, termik koruma açık, kablo/anahtar, sürücü', 'Uçlardan sargı direnci, termik'],
          ['Fırçalarda büyük kıvılcım halkası', 'Fırça bitmiş, kolektör kirli/oval, kısa devre bobin', 'Fırça boyu, dilim direnci'],
          ['Yanık vernik kokusu, gövde çok sıcak', 'Sargı kısa devresi, aşırı yük, kilitli rotor', 'Sargı direnci, yalıtım testi'],
          ['Takırtı, sürtünme sesi, titreşim', 'Rulman bozuk, pervane kırık/dengesiz, mil eğik', 'Mili radyal/eksenel oynat'],
          ['Yavaş dönüyor, gücü düşük', 'Kondansatör değer kaybı, fırça, rulman, düşük gerilim', 'Devir ve akım ölçümü'],
          ['Fan çalışıyor ama cihaz "fan hatası" veriyor', 'Devir (tach) sinyali yok, fan yavaş', 'Sarı tel frekansı'],
          ['Sigorta/kaçak akım rölesi atıyor', 'Sargı gövdeye kaçak, kondansatör kısa devre', 'Megger ile yalıtım'],
        ] } },
        { h: 'Elle ilk muayene' },
        { list: [
          '**Fişi çek** ve mili elle çevir. Sağlam rulmanlı küçük motor parmakla rahatça döner ve bırakınca bir süre kendi kendine döner. Burçlu (kızaklı yatak) fan da serbest dönmeli; tutukluk, sert noktalar veya hiç dönmeme yatak arızasıdır.',
          'Mili yukarı-aşağı (radyal) ve ileri-geri (eksenel) oynat. Eksenel oynama birkaç onda bir milimetre normal; radyal boşluk ve takırtı rulman aşınmasıdır.',
          'Fırçalı motorda fırça kapağı varsa aç ve fırça boyuna bak: çoğu motorda fırça 5–6 mm’nin altına indiğinde değiştirilir; bazı fırçaların içinde tükenince motoru durduran yaylı bir pim vardır.',
          'Havalandırma deliklerinden bak: kararmış, kabarmış sargı verniği, erimiş plastik, kömür tozu birikintisi.',
          'Kokla: yanık vernik kokusu sargı kısa devresinin habercisidir. Bu koku varsa motoru tekrar uzun süre çalıştırma.',
        ] },
        { box: 'warn', title: 'Elle çevirme denemesi', text: 'Vantilatör veya pompa gibi şebekeden çalışan bir motoru **enerji varken** elle iterek çalıştırmaya çalışma. Pervane, kayış ve dişliler parmağını yakalar; kondansatör arızalı motorda kilitli rotor akımı sargıyı birkaç dakikada yakar. Önce fişi çek, kontrolü enerjisiz yap, gerekirse ölçüm sırasında kısa süreli ve korunmuş olarak dene.' },
      ],
    },
    // ------------------------------------------------------------ 2
    {
      id: 'neden',
      title: 'Neden olur?',
      blocks: [
        { h: 'Motor tipleri ve çalışma ilkesi' },
        { p: '**Fırçalı DC motor:** gövdede sabit mıknatıs (stator), dönen kısımda (rotor/endüvi) birçok bobin vardır. Bobinlerin uçları **kolektör** denen bakır dilimlere bağlıdır; iki karbon **fırça** dilimlere sürtünerek akımı doğru bobine yönlendirir. Rotor döndükçe akım yön değiştirir ve tork hep aynı yönde kalır. Dönüş yönü kutupları ters çevirerek, hız ise gerilim ya da PWM ile ayarlanır. Aşınan parçalar fırça ve kolektördür.' },
        { p: '**Üniversal motor:** fırçalı motorun mıknatıs yerine seri bağlı alan sargısı olan hâlidir; AC’de de DC’de de döner. Matkap, süpürge, mikser ve blenderdeki yüksek devirli (10 000–30 000 d/dk) motor budur. Yükü kalkınca çok hızlanır, fırça ve rulman yükü yüksektir; kıvılcım ve karbon tozu doğaldır ama aşırısı arızadır.' },
        { p: '**Fırçasız DC fan (BLDC):** rotorda mıknatıs, statorda sargılar vardır; sargıları fanın göbeğindeki küçük sürücü entegresi bir Hall sensörüne bakarak sırayla anahtarlar. 3 telli fanlarda sarı/beyaz tel **devir (tach)** çıkışıdır: genellikle her turda 2 darbe verir. 4 telli fanlarda mavi tel **PWM** hız girişidir. Bu fanların aşınan parçası yatağıdır (burç veya bilyalı rulman); elektronik kısım daha nadiren bozulur.' },
        { p: '**Tek fazlı kondansatörlü asenkron motor:** statorda iki sargı vardır: ana (çalışma) sargı ve yardımcı (yol verme) sargı. Yardımcı sargıya seri bağlı **kondansatör** akımı yaklaşık 90° kaydırır ve döner bir manyetik alan oluşturur; kafes rotor bu alanı izleyerek döner. Vantilatör ve aspiratörde kondansatör sürekli devrededir (**sürekli çalışma kondansatörü**, ör. 1,5–8 µF / 450 V); kompresör ve büyük pompalarda yol vermede büyük bir **kalkış kondansatörü** (ör. 100–300 µF) kısa süre devreye girip merkezkaç anahtar ya da röleyle çıkar. Kondansatör zayıflarsa döner alan oluşmaz: motor uğuldar, dönmez ama elle itilince o yöne dönmeye başlar.' },
        { p: '**Gölge kutuplu motor:** kutbun bir kısmına geçirilmiş bakır halka (gölge halkası) gecikmiş bir akı oluşturur; kondansatör gerekmez. Verimi düşüktür ama çok basittir. Arızası çoğunlukla kuruyan burç (motor zor döner, ısınır) ya da termik sigortalı sargının açılmasıdır.' },
        { fig: figCommutator(), caption: 'Fırçalı motorda kolektör ve fırçalar. Endüvi bobinleri komşu dilimler arasına bağlıdır; bu yüzden komşu her dilim çifti arasında aynı direnci okumalısın.' },
        { h: 'Bozulma mekanizmaları' },
        { list: [
          '**Fırça aşınması:** karbon fırça zamanla kısalır, yay baskısı azalır, temas bozulur; kıvılcım artar, kolektör yanar. Ağır yük ve yüksek devir aşınmayı hızlandırır.',
          '**Kolektör yüzeyi:** kıvılcım dilimleri karartır, ovalleştirir; dilimler arasındaki mika yalıtım bakırdan yüksek kalırsa (kolektör aşındıkça) fırça zıplar. Karbon tozu dilim aralarını doldurup bobinleri kısa devre edebilir.',
          '**Rulman ve burç:** yağı kurur, toz girer, aşınır. Sürtünme artınca motor daha çok akım çeker, ısınır; sargı yalıtımı yaşlanır. Yani **yatak arızası çoğu zaman sargı arızasının kök nedenidir.**',
          '**Isı ve yalıtım:** sargı yalıtımı sıcaklık sınıfına göre (B: 130 °C, F: 155 °C) tasarlanır. Her 10 °C fazla sıcaklık yalıtım ömrünü kabaca yarıya indirir. Tıkalı havalandırma, kilitli rotor, düşük gerilim, aşırı yük ısıyı artırır.',
          '**Kondansatör yaşlanması:** metalize film kondansatörler gerilim darbeleri ve sıcaklıkla zamanla değer kaybeder (kendini onaran film küçülür). %10–20 değer kaybı vantilatörü yavaşlatır, %30 üstü kalkışı bozar. Elektrolitik kalkış kondansatörü ise uzun süre devrede kalırsa (merkezkaç anahtar yapışırsa) ısınıp patlar.',
          '**Sürücü arızası:** DC motoru süren transistör, MOSFET veya H-köprüsü; serbest geçiş (flyback) diyodu yoksa ya da bozulmuşsa motorun bobin geriliminin darbesiyle delinir. Kilitli rotor akımı sürücüyü aşırı ısıtır.',
          '**Nem ve titreşim:** dış ortam pompası ve aspiratörlerde nem sargının gövdeye kaçak yapmasına neden olur; titreşim lehim/klemens bağlantılarını gevşetir.',
        ] },
        { h: 'Zincirleme arızalar: kök neden' },
        { list: [
          'Sıkışmış rulman → motor kilitli kalır → aşırı akım → sargı ısınır, kısa devre spir oluşur → sürücü transistör veya sigorta gider. Sargıyı ya da transistörü değiştirip rulmanı bırakırsan arıza tekrarlar.',
          'Zayıf kondansatör → motor yavaş döner veya hiç kalkmaz → sargı ısınır → termik koruma açar ya da sargı yanar.',
          'Bitmiş fırça → kıvılcım → kolektör yanar → fırça daha hızlı aşınır: yeni fırça takmadan önce kolektörü de temizle.',
          'Kısa devre bobinli endüvi → sürücüye aşırı akım → MOSFET/H-köprü kısa devre. Sürücüyü değiştirmeden önce motorun kilitli rotor akımını ve dilim dirençlerini kontrol et.',
          'Tıkanmış toz filtresi veya kanal (süpürge) → motor zorlanır, ısınır → termik açar, fırçalar hızlı biter.',
        ] },
      ],
    },
    // ------------------------------------------------------------ 3
    {
      id: 'hazirlik',
      title: 'Aletler, malzeme ve güvenlik',
      blocks: [
        { table: { head: ['Alet / malzeme', 'Ne için', 'Not'], rows: [
          ['Multimetre (200 Ω kipi, diyot, kapasite)', 'Sargı direnci, süreklilik, sürücü testi, küçük kondansatör', '0,1 Ω çözünürlük yeterli; prob direncini sıfırla'],
          ['Kapasite ölçer veya LCR ölçer', 'Çalışma/kalkış kondansatörü µF', 'Ölçmeden önce kondansatörü boşalt'],
          ['Yalıtım test cihazı (megger, 500 V DC)', 'Sargı–gövde yalıtım direnci', 'Elektronik kartı ayırarak kullan'],
          ['Pens ampermetre', 'Çalışma ve kilitli rotor akımı', 'Tek damarı içine al'],
          ['Ayarlı DC güç kaynağı', 'DC motor ve fan testi', 'Akım sınırı ile kilitli rotoru güvenle dene'],
          ['Osiloskop veya frekans ölçen multimetre', 'Fan tach sinyali, PWM', 'İsteğe bağlı'],
          ['Rulman çektirme, pense, segman pensesi', 'Rulman ve dişli sökme', 'Mile darbe yapma'],
          ['İnce zımpara (600–1000), izopropil alkol', 'Kolektör temizliği', 'Asla kaba zımpara kullanma'],
          ['Hafif makine yağı / rulman gresi', 'Burç ve rulman bakımı', 'Bilgisayar fanında birkaç damla yeter'],
          ['Yedek fırça, rulman, kondansatör', 'Değişim', 'Ölçü ve değerleri sökülen parçadan al'],
        ] } },
        { h: 'Güvenlik adımları' },
        { steps: [
          'Fişi çek; sabit bağlı cihazlarda sigortayı/anahtarı kapat ve kilitle. Kontrol kalemine güvenme, multimetreyle gerilim olmadığını doğrula.',
          'Çalışma kondansatörü 450 V AC sınıfındadır ve fiş çekildikten sonra yüklü kalabilir. Uçlarını **2–10 kΩ / 5 W** bir direnç üzerinden boşalt, sonra multimetreyle 0 V olduğunu gör. Tornavida ile kısa devre ederek boşaltma: kıvılcım ucu ve kondansatörü bozar.',
          'Pervane, kayış, dişli olan cihazlarda motoru çalıştırarak test ederken eli, saçı, bol giysiyi uzak tut; pervaneyi kafessiz çalıştırma.',
          'Motoru tezgâhta deneyeceksen sağlam bir mengene veya kelepçeyle sabitle: kalkış torku motoru tezgâhtan atabilir.',
          'Şebeke gerilimiyle denemede seri lamba (100 W akkor ampul) veya sigortalı test kablosu kullan; kısa devre sargıda ampul tam parlar ve motor korunur.',
          'Megger (yalıtım testi) 500–1000 V üretir: testten sonra sargıyı kısa devre ederek boşalt ve test sırasında uçlara dokunma.',
        ] },
        { box: 'tip', title: 'Fotoğraf çek, işaretle', text: 'Motoru açmadan önce kablo renklerini, klemens bağlantılarını, kondansatörün hangi uçlara gittiğini fotoğrafla. Kapakları ve rulman yuvalarını keçeli kalemle hizala; geri takarken kapak açısı değişirse rotor sürtebilir.' },
      ],
    },
    // ------------------------------------------------------------ 4
    {
      id: 'teshis',
      title: 'Teşhis: adım adım ölçüm',
      blocks: [
        { h: 'A) Fırçalı DC ve üniversal motor' },
        { steps: [
          '**Uçlardan toplam direnç:** multimetreyi 200 Ω kipine al, iki motor ucunu ölç. Küçük 12 V motorda tipik 0,5–10 Ω, 230 V üniversal motorda (alan + endüvi) 3–20 Ω. **OL** → fırça temas etmiyor, kopuk bobin veya kopuk kablo. **0,0–0,2 Ω** (küçük motorda bile) → kısa devre.',
          '**Mili yavaşça çevirerek ölç:** okuma rotor dönerken hafifçe dalgalanır; belli bir açıda OL’ye ya da çok düşük değere atlıyorsa o konumdaki bobin kopuk veya kısa devredir.',
          '**Fırçaları çıkar, dilim dilim ölç:** komşu iki dilime probları değdir (Şekil), sonra rotoru bir dilim çevir ve tekrarla. Bütün çiftler birbirine ±%5 yakın olmalı.',
          '**Dilim–mil (gövde) yalıtımı:** bir prob dilimde, diğeri milde: OL beklenir. Megger ile 500 V’ta en az 1–2 MΩ (tercihen yüzlerce MΩ).',
          '**Alan sargısı (üniversal motor):** iki alan bobininin her biri ayrı ölçülür; birbirine eşit olmalı (ör. 1,8 Ω ve 1,8 Ω).',
          '**Fırça boyu ve yay:** fırça kendi yuvasında serbest kaymalı; yaya bastırınca geri itmeli. Fırça yüzeyi parlak ve kolektör yayına uymuş olmalı.',
          '**Akım sınırlı besleme ile çalıştırma (DC):** ayarlı kaynağı motor gerilimine ayarla, akım sınırını motorun nominal akımının 1,5 katına ayarla. Boşta akım tipik olarak nominalin %10–30’u; boşta akım yüksekse sürtünme (rulman) veya kısa devre bobin vardır.',
        ] },
        { fig: figSegBars(), caption: 'Sekiz dilimli bir endüvide komşu dilim çifti dirençleri. Ortalama yaklaşık ' + fmt(SEG_OK, 1) + ' Ω (kesik çizgi). 5–6 çifti çok düşük (kısa devre bobin), 7–8 çifti OL (kopuk bobin veya kolektör lehim bağlantısı kopmuş).' },
        { example: { title: 'Kilitli rotor akımı ve sürücü seçimi', q: `12 V’luk bir pompa motorunun uçları arasında ${fmt(DC_R, 1)} Ω ölçüyorsun; boşta ${fmt(DC_I0, 2)} A çekiyor. Motor kilitlenirse ne kadar akım çeker, sürücü transistör ne olmalı?`, given: [`U = ${DC_V} V`, `R sargı = ${fmt(DC_R, 1)} Ω`, `I boşta = ${fmt(DC_I0, 2)} A`], steps: [
          `Kilitli rotorda zıt EMK sıfırdır, akımı yalnız sargı direnci sınırlar: I = U / R = ${DC_V} / ${fmt(DC_R, 1)} = ${fmt(DC_ISTALL, 1)} A.`,
          `Bu, boşta akımın ${fmt(DC_ISTALL / DC_I0, 0)} katıdır. Kalkış anında da kısa süre bu akım akar.`,
          `Sürücü (transistör/MOSFET) en az bu akımı birkaç yüz milisaniye dayanmalı; pratikte sürekli akımı ${fmt(DC_ISTALL * 1.5, 0)} A sınıfı, düşük R DS(on)’lu bir lojik seviye MOSFET (ör. IRLZ44N tipi) seçilir.`,
        ], result: `Kilitli rotor akımı ≈ ${fmt(DC_ISTALL, 1)} A. Sürücüsü yanmış bir motorda önce motorun mili serbest mi, sargı direnci doğru mu bak; sıkışık motor yeni sürücüyü de yakar.` } },
        { h: 'B) Tek fazlı kondansatörlü motor' },
        { fig: figCapMotor(), caption: 'Sürekli kondansatörlü tek faz motor: ana sargı R–C, yardımcı sargı S–C, kondansatör R ile S arasında. Uç direnci ölçerek C, R ve S uçlarını kablo renklerine bakmadan bulabilirsin.' },
        { steps: [
          '**Kondansatörü ayır ve boşalt,** sonra uçlar arasında üç ölçüm yap: C–R, C–S, R–S.',
          '**En büyük okuma R–S’dir** (iki sargı seri). Bu iki ucun dışında kalan uç **C (ortak)**. C’den ölçülen küçük değer ana sargı (R), büyük değer yardımcı sargıdır (S).',
          'Değerler: küçük vantilatör/aspiratörde ana sargı 20–200 Ω, yardımcı sargı genelde 1,2–3 katı. Pompa ve kompresörde birkaç ohm. **OL** → kopuk sargı veya termik koruyucu açık (termik genellikle sargının içine gömülüdür ve soğuyunca kapanır; 30–60 dk beklet, tekrar ölç).',
          '**Gövde kaçağı:** her uçtan gövdeye (topraklama vidası, boyasız metal) megger ile 500 V DC: ≥ 2 MΩ kabul, ev cihazında genellikle yüzlerce MΩ okunur. 0,5 MΩ altı nemli veya bozuk yalıtım; kaçak akım rölesini attırır.',
          '**Kondansatör µF:** kapasite ölçerle doğrudan oku. Etiket toleransı genellikle ±%5; ölçülen değer etiketin %90’ının altındaysa değiştir. Kondansatörde şişme, sızıntı, çatlak varsa ölçmeden değiştir.',
          '**Merkezkaç anahtar / kalkış rölesi (varsa):** durağan motorda anahtar **kapalı** olmalı (kalkış kondansatörü devrede). Açık kalmışsa motor kalkmaz.',
          '**Çalışma akımı:** pens ampermetre ile ölç; etiket akımının belirgin üstü (≥ %20) yatak, kondansatör veya kısa devre spirin işaretidir.',
        ] },
        { table: { head: ['Ölçüm', 'Sağlam (örnek)', 'Arızalı', 'Yorum'], rows: [
          ['Fırçalı DC, uçlar arası', '1–10 Ω, çevirince sabit', 'OL / < 0,2 Ω / zıplıyor', 'Kopuk / kısa devre / kolektör-fırça'],
          ['Komşu dilim çiftleri', 'Hepsi eşit (±%5)', 'Biri çok düşük ya da OL', 'Kısa devre bobin / kopuk bobin'],
          ['Sargı ↔ gövde (500 V)', '> 100 MΩ (en az 2 MΩ)', '< 0,5 MΩ', 'Nem, yanık yalıtım'],
          ['Tek faz C–R / C–S / R–S', `${fmt(R_CR, 1)} / ${fmt(R_CS, 1)} / ${fmt(R_RS, 1)} Ω`, 'Biri OL; R–S ≠ toplam', 'Kopuk sargı, termik açık, kısa devre spir'],
          ['Çalışma kondansatörü', 'Etiketin %95–105’i', '< %90, kısa devre, şişme', 'Değiştir'],
          ['Fan (12 V) besleme akımı', 'Etiket akımı (ör. 0,15–0,3 A)', '0 A veya çok yüksek', 'Sürücü IC / sıkışık yatak'],
          ['Fan tach (sarı tel)', 'Kare dalga, 2 darbe/tur', 'Sabit 0 V veya sabit 12 V', 'Hall/sürücü arızası ya da fan durmuş'],
          ['DC sürücü transistör C–E (diyot kipi)', 'Tek yönde 0,4–0,7 V (gövde diyodu) / OL', 'İki yönde 0,0x V + bip', 'Kısa devre sürücü'],
        ] } },
        { calc: { title: 'Kondansatör değeri (gerilim–akım yöntemi)', inputs: [
          { k: 'u', label: 'Uygulanan AC gerilim', v: 230, unit: 'V' },
          { k: 'i', label: 'Ölçülen akım', v: 520, unit: 'mA' },
          { k: 'f', label: 'Frekans', v: 50, unit: 'Hz' },
          { k: 'c', label: 'Etiket değeri', v: 8, unit: 'µF' },
        ], out: (v) => {
          const { u, i, f, c } = v;
          if (!(u > 0 && i > 0 && f > 0 && c > 0)) return 'Gerilim, akım, frekans ve etiket değeri pozitif olmalı.';
          const cm = (i / 1000 / (2 * Math.PI * f * u)) * 1e6;
          const dev = (cm / c - 1) * 100;
          const iexp = 2 * Math.PI * f * u * c * 1e-6 * 1000;
          const verdict = dev < -10 ? 'değer kaybı fazla: değiştir' : dev < -5 ? 'sınırda: motor yavaşsa değiştir' : dev > 10 ? 'etiketten büyük: ölçümü ve etiketi kontrol et' : 'sağlam';
          return `Ölçülen C ≈ ${fmt(cm, 2)} µF (etikete göre ${dev >= 0 ? '+' : ''}${fmt(dev, 0)} %) → ${verdict}. Sağlam ${fmt(c, 1)} µF kondansatörün bu gerilimde çekmesi gereken akım ≈ ${fmt(iexp, 0)} mA.`;
        } } },
        { example: { title: 'Vantilatör yavaş dönüyor', q: `Vantilatörün ${C_RATED} µF / 450 V çalışma kondansatörünü yalıtılmış bir test düzeneğinde ${C_U} V ${C_F} Hz ile beslediğinde sigortalı hatta ${fmt(C_I * 1000, 0)} mA akım ölçüyorsun. Kondansatör sağlam mı?`, given: [`U = ${C_U} V`, `I = ${fmt(C_I * 1000, 0)} mA`, `f = ${C_F} Hz`, `Etiket ${C_RATED} µF`], steps: [
          `Kondansatörün reaktansı: X<sub>C</sub> = U / I = ${C_U} / ${fmt(C_I, 2)} ≈ ${fmt(C_U / C_I, 0)} Ω.`,
          `C = 1 / (2π · f · X<sub>C</sub>) = I / (2π · f · U) = ${fmt(C_I, 2)} / (2π · ${C_F} · ${C_U}) ≈ ${fmt(C_MEAS, 2)} µF.`,
          `Sapma: (${fmt(C_MEAS, 2)} / ${C_RATED} − 1) × 100 ≈ %${fmt(C_DEV, 0)}. Sağlam bir ${C_RATED} µF kondansatör ≈ ${fmt(C_IEXP * 1000, 0)} mA çekerdi.`,
        ], result: `Yaklaşık ${fmt(C_MEAS, 2)} µF, yani %${fmt(Math.abs(C_DEV), 0)} değer kaybı. Vantilatörün yavaşlığının nedeni budur: aynı µF ve en az aynı gerilim sınıfında (450 V AC) yeni kondansatörle değiştir. Kapasite ölçerin varsa bu ölçümü şebekesiz ve daha güvenli yaparsın; şebeke yöntemini yalnız sigortalı, yalıtılmış bir düzenekle ve ölçümden sonra kondansatörü boşaltarak kullan.` } },
        { h: 'C) Bilgisayar ve cihaz fanları' },
        { steps: [
          'Fanı karttan ayır, ayarlı kaynaktan nominal gerilimle (12 V veya 5 V) besle: kırmızı +, siyah −. Akım sınırını 0,5 A yap.',
          'Dönmüyorsa göbeği parmakla it. İtince dönüyorsa yatak sıkışık ya da sürücünün kalkış torku yetmiyor.',
          'Akım 0 A ise fan içindeki sürücü/bobin kopuk; akım sınırda (0,5 A) ve dönmüyorsa sürücü kısa devre veya göbek sıkışık.',
          '**Devir teli:** sarı teli 10 kΩ ile +12 V’a çek (çoğu fanın tach çıkışı açık kolektördür), multimetrenin frekans kipiyle sarı tel–siyah tel arasını ölç. Devir = frekans × 60 / 2.',
          'Etiketteki devrin %70’inin altında dönen fan yatak arızasıdır; cihaz "fan hatası" verebilir ya da aşırı ısınır (bkz. **Aşırı ısınma: toz, kurumuş termal macun, fan**).',
        ] },
        { example: { title: 'Fan devrini tach telinden hesapla', q: `Bir 12 V kasa fanının sarı telinde ${TACH_F} Hz ölçüyorsun. Fan etiketi 1800 d/dk diyor. Fan sağlam mı?`, given: [`f = ${TACH_F} Hz`, `Tur başına darbe = ${TACH_PPR}`], steps: [
          `Devir = f × 60 / darbe sayısı = ${TACH_F} × 60 / ${TACH_PPR} = ${fmt(RPM, 0)} d/dk.`,
          `Etikete oranı: ${fmt(RPM, 0)} / 1800 ≈ %${fmt((RPM / 1800) * 100, 0)}. Tam gerilimde %70 sınırının altında.`,
        ], result: `Fan ${fmt(RPM, 0)} d/dk ile yavaş: yatağı kurumuş. Burçlu fanı temizleyip yağlayabilirsin; ama kalıcı çözüm aynı boyut, gerilim ve bağlantıda (3/4 tel) yeni fan.` } },
        { h: 'D) Sürücü devresi' },
        { fig: figDriver(), caption: 'Transistörle tek yönlü DC motor sürücüsü ve serbest geçiş diyodu. Diyot motorun bobininde oluşan ters gerilim darbesini kendi üzerinden dolaştırarak transistörü korur.' },
        { p: 'Motor sağlam görünüyor ama dönmüyorsa sürücüye bak. Enerjiliyken: transistörün kolektörü (motorun alt ucu) motor kapalıyken +12 V, açıkken 0,1–0,3 V (MOSFET’te) veya 0,8–1,5 V (Darlington’da) olmalı. Açık komutta kolektör hâlâ 12 V ise ya baz/kapı sürülmüyor (B–E ≈ 0 V) ya da transistör açık devre. Enerjisizken diyot kipinde C–E arasında iki yönde de 0,0x V ve bip duyuyorsan transistör kısa devredir; bu durumda motor sürekli döner ya da hiç durmaz. **H-köprüsü** (yön değiştiren sürücü: L298, DRV88xx tipi veya dört MOSFET) için her kolu ayrı test et: çıkış ucu ile + besleme ve çıkış ile toprak arası diyot kipinde birer yönde 0,4–0,7 V vermeli. Bir kolda 0 V/bip, çoğu zaman o kolun MOSFET’inin kısa devre olduğunu gösterir; aynı koldaki üst ve alt anahtarın aynı anda iletime girmesi (shoot-through) köprüyü patlatan klasik nedendir.' },
        { box: 'note', title: 'Diyodu da ölç', text: 'Serbest geçiş diyodu ters takılırsa transistör açılır açılmaz motor yerine diyot kısa devre akımı çeker; bozuk (açık) diyot ise transistörü birkaç saniyede delik bırakır. Diyot kipinde anot→katot 0,4–0,7 V (Schottky’de 0,15–0,35 V), ters yönde OL görmelisin.' },
      ],
    },
    // ------------------------------------------------------------ 5
    {
      id: 'tamir',
      title: 'Tamir: adım adım',
      blocks: [
        { h: '1) Fırça değişimi ve kolektör temizliği' },
        { steps: [
          'Fırça kapaklarını aç veya motoru sök; fırçaların hangi yuvadan çıktığını ve hangi yöne baktığını işaretle (eski fırça kolektör yayına uymuştur; yeni fırçayı aynı yönde tak).',
          'Kolektörü 600–1000 numara zımpara ya da kolektör taşıyla, rotoru çevirerek hafifçe temizle. Kaba zımpara veya eğe kullanma; dilimler oval olur. Ardından dilim aralarını kürdan veya ince bir plastik uçla kazıyarak karbon tozundan arındır, izopropil alkol ile sil.',
          'Mika (dilimler arası yalıtım) bakırdan yüksek kalmışsa ince bir testere ağzıyla 0,5 mm kadar alçalt (büyük motorlarda). Küçük motorlarda bu işlem gerekmez.',
          'Yeni fırçayı **aynı ölçüde ve aynı sertlikte** seç: boyut (ör. 6×8×13 mm), bağlantı tipi (pabuçlu, yaylı), karbon sınıfı. Daha sert fırça kolektörü aşındırır, daha yumuşak hızlı biter.',
          'Yeni fırçaları tak ve motoru boşta, mümkünse düşük gerilimde 5–10 dakika çalıştırarak fırçaları alıştır (fırça yüzeyi kolektör yayına uyar). İlk dakikalarda biraz kıvılcım normal; kolektör çevresinde dönen bir kıvılcım halkası normal değil (kısa devre bobin).',
        ] },
        { h: '2) Rulman ve burç' },
        { steps: [
          'Kapakları işaretle, sök. Rulmanı çektirmeyle; mili ve rulmanı çekiçle döverek çıkarma, mil eğilir, mıknatıs kırılabilir.',
          'Rulman kodunu oku (ör. 608ZZ, 6000-2RS, 626ZZ). ZZ metal kapaklı, 2RS kauçuk contalı demektir; tozlu ortamda 2RS tercih et. Aynı iç çap, dış çap ve genişlikte yeni rulman al.',
          'Yeni rulmanı **yalnız bastırdığın bileziğe** kuvvet gelecek şekilde tak: mile takarken iç bileziğe, yuvaya takarken dış bileziğe bas. Yanlış bileziğe vurursan bilyeler iz yapar, rulman ilk günden ses çıkarır.',
          'Burçlu (kızaklı yatak) fan ve gölge kutuplu motorlarda: etiketi kaldır, kauçuk tapayı çıkar, burcu izopropil alkolle temizle, 1–2 damla hafif makine yağı veya dikiş makinesi yağı damlat. WD-40 gibi uçucu yağlar kısa sürede kurur; kalın gres de küçük fanı frenler.',
          'Montajdan sonra mil serbest dönmeli, eksenel boşluk az olmalı; fan pervanesi gövdeye sürtmemeli.',
        ] },
        { h: '3) Kondansatör değişimi' },
        { steps: [
          'Kondansatörü boşalt, kablolarını fotoğrafla, sök.',
          'Yenisini seç: **aynı µF** (ör. 2,5 µF; ±%5 toleransta), **gerilim ≥ eskisi** (çalışma kondansatörü 400–450 V AC; DC gerilimli elektrolitik kondansatör kullanma), çalışma veya kalkış tipi (kalkış kondansatörü çalışma kondansatörü yerine konmaz, sürekli devrede kalırsa ısınır), aynı sıcaklık sınıfı (ör. −25/+70 °C).',
          'Daha büyük µF takma: vantilatör biraz hızlanır gibi olur ama yardımcı sargıdan fazla akım geçer, sargı ısınır. Daha küçük µF de kalkış torkunu düşürür.',
          'Bağla: kondansatör R ile S arasına (ya da eskisinin bağlı olduğu iki uca). Kabloları kıvırarak değil, uygun pabuç veya klemensle bağla; gövdesini kelepçeyle sabitle.',
        ] },
        { h: '4) Sargı arızası' },
        { p: 'Kopuk sargı çoğu zaman sargının dış ucunda, kablonun sargı teline lehimlendiği yerde ya da gömülü termik koruyucuda olur. Sargıyı yalnızca dış katmanında, uçlara yakın bir yerde kopma görürsen, verniği zımparayla kazıyıp bakır teli ince bir kabloya lehimleyerek ve makaronla yalıtarak kurtarabilirsin. Termik koruyucu kalıcı açık kalmışsa aynı sıcaklık (ör. 130 °C) ve akım sınıfında yenisiyle değiştirilir; **köprülenmez**. Sargının içindeki kısa devre spir veya gövde kaçağı ise atölyede pratik olarak tamir edilmez: motor bobinajcıya gider ya da değiştirilir. Küçük cihaz motorlarında (fan, mikser, aspiratör) bobinaj ekonomik değildir.' },
        { h: '5) Sürücü değişimi' },
        { steps: [
          'Önce motoru ve mili kontrol et (serbest dönmeli, sargı direnci normal olmalı); yoksa yeni sürücüyü de yakarsın.',
          'Aynı veya daha güçlü eşdeğer seç: akım (kilitli rotor akımını karşılamalı), gerilim (besleme × 2 pay), MOSFET’te mikrodenetleyiciyle sürülüyorsa **lojik seviye** kapı (V GS(th) düşük, 4,5 V’ta tam iletim).',
          'Serbest geçiş diyodunu da değiştir veya mutlaka ölç. Hızlı PWM’de Schottky diyot (ör. 1N5819, SS34) yavaş 1N4007’den daha iyidir.',
          'Soğutucu varsa termal ped/macunu yenile, vidayı sık (bkz. **Kısa devre MOSFET, transistör ve köprü diyot**).',
        ] },
        { box: 'mistake', title: 'Termik koruyucuyu köprülemek', text: '"Motor ısınınca duruyor, termiği iptal edeyim" yapma. Termik, motorun ısındığını sana söyleyen tek şeydir; köprülersen sargı yanar, en kötü durumda cihaz tutuşur. Isınmanın nedenini (rulman, kondansatör, tıkalı hava yolu, aşırı yük) bul ve düzelt.' },
      ],
    },
    // ------------------------------------------------------------ 6
    {
      id: 'test',
      title: 'Tamirden sonra test',
      blocks: [
        { steps: [
          '**Enerjisiz son kontrol:** mil serbest dönüyor, sargı dirençleri ve dilim dirençleri normal, gövde yalıtımı ≥ 2 MΩ, kablolar fotoğraftaki gibi.',
          '**İlk enerji akım sınırlı:** DC motoru ayarlı kaynaktan nominal akımın 1,5 katı sınırla; şebeke motorunu 100 W seri lamba üzerinden ver. Seri lambada küçük bir motor yavaş da olsa dönmeye başlamalı, lamba ise kalkışta parlayıp sonra sönükleşmeli. Lamba sürekli tam parlıyorsa kısa devre var: kes.',
          '**Boşta akım ve devir:** doğrudan beslemede boşta akımı pens ampermetreyle ölç, tamirden önceki değerle karşılaştır. Rulman değişiminden sonra boşta akım genellikle belirgin düşer.',
          '**Yük altında:** cihazı normal işinde 15–30 dakika çalıştır (vantilatör en yüksek kademede, matkap yükte, pompa suyla).',
          '**Isınma:** gövde sıcaklığını kızılötesi termometreyle ölç. Elle tutulamayacak sıcaklık (60 °C üstü) küçük cihaz motoru için fazla; termik sınıfı ve ortam sıcaklığıyla değerlendir.',
          '**Ses ve titreşim:** rulman sesi yok, pervane dengeli; fırçalı motorda kıvılcım fırçanın kenarında küçük noktalar hâlinde.',
          '**Kaçak akım:** şebeke cihazlarında, mümkünse kaçak akım ölçerle ya da bir kaçak akım rölesi (30 mA) arkasında deneyerek koruma iletkeninin gövdeye bağlı olduğunu ve kaçak olmadığını doğrula.',
        ] },
        { table: { head: ['Kontrol', 'Kabul ölçütü', 'Tutmazsa'], rows: [
          ['Boşta akım', 'Tamir öncesinden düşük, etiketin %30–60’ı (tek faz)', 'Rulman, kondansatör, sargı'],
          ['Yük akımı', '≤ etiket akımı', 'Aşırı yük, düşük gerilim, kısa devre spir'],
          ['Devir', 'Etiketin ±%10’u', 'Kondansatör değeri, fırça, yatak'],
          ['30 dk sonra gövde sıcaklığı', '< 60 °C (küçük cihaz)', 'Hava yolu, yatak, aşırı yük'],
          ['Gövde yalıtımı (500 V)', '≥ 2 MΩ', 'Kurut, tekrar ölç; düzelmiyorsa değiştir'],
        ] } },
      ],
    },
    // ------------------------------------------------------------ 7
    {
      id: 'onleme',
      title: 'Önleme, sık hatalar ve ne zaman tamir edilmez',
      blocks: [
        { box: 'mistake', title: 'Kondansatörü "gözünden" seçmek', text: 'Aynı boyda diye 4 µF yerine 6 µF ya da 450 V AC yerine 250 V DC elektrolitik takmak yaygın bir hatadır. µF değeri sargı ve rotor tasarımına göre seçilmiştir; DC elektrolitik AC’de birkaç dakikada ısınıp patlar.' },
        { box: 'mistake', title: 'Yalnız sürücüyü değiştirmek', text: 'Yanmış transistör veya H-köprü entegresini değiştirip motoru kontrol etmezsen, sıkışık rotor veya kısa devre bobin yeni parçayı da ilk çalıştırmada yakar. Kök neden genellikle motordadır.' },
        { box: 'mistake', title: 'Kolektörü kaba zımparalamak', text: 'Kolektör yüzeyi pürüzsüz ve yuvarlak olmalı; kaba zımpara ve eğe dilimleri ovalleştirir, fırçayı zıplatır. İnce zımparayı rotoru çevirerek kullan, bakır tozunu dilim aralarından temizlemeyi unutma.' },
        { box: 'mistake', title: 'Fanı yağ spreyiyle "tamir etmek"', text: 'Uçucu yağ spreyi sesi birkaç günlüğüne keser, sonra tozla birleşip zamk gibi olur. Burcu temizle ve uygun, ince viskoziteli makine yağıyla az miktarda yağla; ya da fanı değiştir.' },
        { h: 'Tamir mi, değişim mi?' },
        { table: { head: ['Durum', 'Öneri', 'Gerekçe'], rows: [
          ['Bitmiş fırça, kirli kolektör', 'Tamir', 'Ucuz ve hızlı; motorun asıl ömrü bu'],
          ['Rulman/burç sesi', 'Rulman değişimi / yağlama', 'Standart parça; sargıyı korur'],
          ['Zayıf çalışma kondansatörü', 'Kondansatör değişimi', 'En sık ve en ucuz tek faz arızası'],
          ['Kopuk dış uç veya termik', 'Tamir (uç lehimi, aynı termik)', 'Erişilebiliyorsa'],
          ['Kısa devre bobin, gövde kaçağı (küçük motor)', 'Motoru değiştir', 'Bobinaj ekonomik değil'],
          ['Büyük pompa / kompresör sargısı', 'Bobinajcıya gönder veya değiştir', 'Motor gücüne ve fiyata göre'],
          ['Bilgisayar/adaptör fanı', 'Yeni fan', 'Ucuz; burç yağlama geçici çözüm'],
        ] } },
        { h: 'Bakım önerileri' },
        { list: [
          'Havalandırma kanallarını ve filtreleri temiz tut; tıkalı hava yolu motorun ömrünü en hızlı kısaltan şeydir.',
          'Süpürge ve matkap gibi fırçalı aletlerde fırça boyunu yılda bir kontrol et; bitmeden değiştir ki kolektör yanmasın.',
          'Vantilatör, aspiratör gibi sürekli kondansatörlü cihazlar yavaşlamaya başlayınca kondansatörü ölç; erken değişim sargıyı korur.',
          'Motoru sürekli kilitli/zorlanmış hâlde çalıştırma; matkapta tıkanan uçta tetiği bırak.',
          'Dış ortam motorlarını yağmurdan, nemden koru; uzun süre kullanılmayan pompayı çalıştırmadan önce mili elle çevir.',
          'DC motor sürücü tasarlıyorsan serbest geçiş diyodunu, akım sınırlamayı ve gerektiğinde motor uçlarına 100 nF parazit bastırma kondansatörünü unutma.',
        ] },
      ],
    },
    // ------------------------------------------------------------ 8
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Önce dinle, kokla, elle çevir: sıkışık yatak, bitmiş fırça ve zayıf kondansatör en sık üç arızadır.',
          'Fırçalı motorda komşu kolektör dilimleri arasındaki dirençler eşit olmalı; çok düşük olan kısa devre bobin, OL olan kopuk bobindir.',
          'Tek faz motorda en büyük uç direnci R–S’dir; diğer uç C’dir. C’den küçük değer ana, büyük değer yardımcı sargıdır.',
          'Uğuldayıp dönmeyen, itince dönen tek faz motorda önce çalışma kondansatörünü µF olarak ölç; %10’dan fazla değer kaybı değişim gerektirir.',
          'Yatak arızası akımı ve ısıyı artırır; sargı ve sürücü arızalarının sık kök nedenidir.',
          'Fan devri tach telinden: d/dk = frekans × 60 / 2.',
          'Sürücüyü değiştirmeden önce motorun kilitli rotor akımını ve mili kontrol et; serbest geçiş diyodunu da ölç.',
          'Termik koruyucu köprülenmez; ilk enerji akım sınırlı veya seri lambayla verilir.',
        ] },
        { check: [
          { q: 'Bir vantilatör uğulduyor ama dönmüyor; elle ittiğinde o yöne dönmeye başlıyor. İlk neyi ölçersin?', a: 'Çalışma kondansatörünü (boşalttıktan sonra) kapasite ölçerle µF olarak. Değer kaybı veya açık devre kondansatör döner alanı oluşturamaz. Kondansatör sağlamsa yardımcı sargının sürekliliğine bak.' },
          { q: `Tek faz motorun üç ucu arasında ${fmt(R_CR, 1)} Ω, ${fmt(R_CS, 1)} Ω ve ${fmt(R_RS, 1)} Ω ölçüyorsun. Uçları nasıl tanırsın?`, a: `${fmt(R_RS, 1)} Ω olan çift R ve S’dir; dışarıda kalan uç C (ortak). C’den ${fmt(R_CR, 1)} Ω gösterilen uç R (ana sargı), ${fmt(R_CS, 1)} Ω gösterilen uç S (yardımcı sargı).` },
          { q: 'Sekiz dilimli endüvide bir dilim çifti 0,3 Ω, diğerleri 2,1 Ω gösteriyor. Ne anlarsın?', a: 'O iki dilim arasındaki bobinde kısa devre spir var (ya da dilim arası karbon tozuyla köprülenmiş). Önce dilim aralarını temizleyip tekrar ölç; düzelmezse endüvi/motor değişir.' },
          { q: `Fanın sarı telinde ${TACH_F} Hz ölçüyorsun. Devri kaçtır?`, a: `${TACH_F} × 60 / 2 = ${fmt(RPM, 0)} d/dk (tur başına 2 darbe).` },
          { q: `${DC_V} V ve ${fmt(DC_R, 1)} Ω sargılı bir DC motor kilitlenirse ne kadar akım çeker, neden önemlidir?`, a: `Yaklaşık ${fmt(DC_ISTALL, 1)} A. Sürücü bu akıma dayanmalı; sıkışık motor sürücüyü yakar, bu yüzden sürücü değiştirmeden önce motor kontrol edilir.` },
          { q: 'Serbest geçiş diyodu neden gerekir, nasıl ölçülür?', a: 'Motor bobini akım kesilince ters yönde yüksek gerilim darbesi üretir; diyot bu akımı dolaştırarak transistörü korur. Diyot kipinde anot→katot 0,4–0,7 V (Schottky 0,15–0,35 V), ters yönde OL.' },
          { q: 'Çalışma kondansatörü yerine aynı µF’lik DC elektrolitik kondansatör takılabilir mi?', a: 'Hayır. AC altında polar elektrolitik ters kutuplanır, ısınır ve patlar. 400–450 V AC sınıfı metalize film çalışma kondansatörü kullanılır.' },
          { q: 'Sargı–gövde arası megger ile 500 V’ta 0,3 MΩ okuyorsun. Ne yaparsın?', a: 'Yalıtım zayıf (nem veya yanık). Motoru temizleyip 60–70 °C’de birkaç saat kurut, tekrar ölç; en az 2 MΩ’a çıkmıyorsa motor bobinaj veya değişim ister. Böyle bir motor kaçak akım rölesini attırır ve çarpma tehlikesi taşır.' },
        ] },
      ],
    },
  ],
};
