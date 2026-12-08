// Seviye 3 — Bileşenleri tanıyalım
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, ARROW_DEF, lit, loopSketch } from './kit.js';
import { powered } from '../presets.js';
import { DIODE_MODELS, LED_COLORS, ledParams } from '../parts/semi.js';
import { diodeIV } from '../parts/util.js';
import { ldrR, ntcR } from '../parts/basic.js';

// ---------------------------------------------------------------- konu anlatımı için ortak hesaplar
// Sayılar elle yazılmaz: simülatörün parça modellerinden (diyot, LED, LDR, NTC) üretilir.
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
/** Diyot modelinde i akımını veren gerilim (ikiye bölme) */
const vAt = (p, i) => {
  let lo = 0;
  let hi = 5;
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2;
    if (diodeIV(m, p).I < i) lo = m;
    else hi = m;
  }
  return lo;
};
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
/** Hesaplanan dirençten büyük ya da ona eşit ilk E12 değeri */
const stdUp = (r) => {
  for (let d = 1; d <= 1e6; d *= 10) for (const e of E12) if (e * d >= r - 1e-9) return e * d;
  return null;
};
const WIRE_R = 1e-3; // simülasyonda her kablo 1 mΩ

// 3.1 breadboard
const BB = { V: 9, R: 470, vfG: LED_COLORS.green.vf };
const BB_IG = (BB.V - BB.vfG) / BB.R; // A
const BB_WIRE_UV = 2 * BB_IG * WIRE_R * 1e6; // iki kablodaki toplam düşüm, µV
const BB_PPM = (BB_WIRE_UV * 1e-6) / (BB.V - BB.vfG) * 1e6;
function bbFig() {
  const X = (c) => 46 + c * 26;
  const top = [0, 1, 2, 3, 4].map((r) => 62 + r * 11);
  const bot = [0, 1, 2, 3, 4].map((r) => 136 + r * 11);
  let s = '';
  const rail = (y, color, label) => {
    s += `<line x1="${X(0) - 10}" y1="${y}" x2="${X(11) + 10}" y2="${y}" style="stroke:${color};stroke-width:2"/>`;
    s += sym.text(24, y + 4, label, 'sk-t');
    for (let c = 0; c < 12; c++) s += `<circle cx="${X(c)}" cy="${y}" r="2.5" class="sk-s"/>`;
  };
  rail(24, '#60a5fa', '−');
  rail(38, '#f87171', '+');
  rail(196, '#f87171', '+');
  rail(210, '#60a5fa', '−');
  'abcde'.split('').forEach((r, i) => (s += sym.text(30, top[i] + 4, r, 'sk-t')));
  'fghij'.split('').forEach((r, i) => (s += sym.text(30, bot[i] + 4, r, 'sk-t')));
  for (let c = 0; c < 12; c++) for (const y of [...top, ...bot]) s += `<circle cx="${X(c)}" cy="${y}" r="2.5" class="sk-s"/>`;
  s += `<rect x="${X(0) - 8}" y="${top[0] - 7}" width="16" height="58" rx="4" style="fill:none;stroke:#22c55e;stroke-width:2"/>`;
  s += `<rect x="${X(0) - 8}" y="${bot[0] - 7}" width="16" height="58" rx="4" style="fill:none;stroke:#22c55e;stroke-width:2"/>`;
  s += `<rect x="${X(0) - 10}" y="115" width="${X(11) - X(0) + 20}" height="10" style="fill:none;stroke:currentColor;stroke-dasharray:4 3;opacity:.6"/>`;
  s += sym.text(X(11) + 14, 124, 'kanal', 'sk-t', 'start');
  s += `<rect x="${X(6) - 9}" y="${top[4] - 5}" width="${X(9) - X(6) + 18}" height="${bot[0] - top[4] + 10}" rx="3" class="sk-s"/>`;
  s += sym.text((X(6) + X(9)) / 2, 124, 'entegre', 'sk-t');
  s += sym.resistor(X(3), top[0]) + sym.text(X(3), 54, 'doğru', 'sk-t');
  s += sym.resistor(X(11), (top[0] + top[4]) / 2, '', true) + sym.text(X(11), 54, 'yanlış', 'sk-t');
  return sketch(s, 380, 220);
}

// 3.2 diyot (simülatördeki 1N4007 modeli)
const D4007 = DIODE_MODELS['1N4007'].p;
const vD = (i) => vAt(D4007, i);
const D_DEC = vD(0.01) - vD(0.001); // akım 10 katına çıkınca gerilim artışı (V)
const D1 = { V: 9, R: 2200 };
const D1_I0 = (D1.V - 0.7) / D1.R;
const D1_VD = vD(D1_I0);
const D1_I1 = (D1.V - D1_VD) / D1.R;
const D2 = { V: 5, R: 470, R0: 1000 };
const D2_I = (D2.V - 0.7) / D2.R;
const D2_RATIO = D2.R0 / D2.R;
const D2_DV = D_DEC * Math.log10(D2_RATIO);
const D3 = { V: 6, I: 0.1, vfS: 0.35 };
const D3_VD = vD(D3.I);
// 3.3 LED (simülatördeki LED modeli: Vf 20 mA’de tanımlı)
const LED_NVT = ledParams('red').nVt;
const LED_DEC = LED_NVT * Math.LN10; // akım 10 katına çıkınca gerilim artışı
const LED_D2X = LED_NVT * Math.LN2; // akım 2 katına çıkınca
const LED_TAB = { V: 3.3, I: 0.01 };
const L1 = { V: 5, vf: LED_COLORS.green.vf, I: 0.015 };
const L1_R = (L1.V - L1.vf) / L1.I;
const L1_STD = stdUp(L1_R);
const L1_I = (L1.V - L1.vf) / L1_STD;
const L2 = { V: 12, vf: LED_COLORS.red.vf, I: 0.02 };
const L2_R = (L2.V - L2.vf) / L2.I;
const L2_STD = stdUp(L2_R);
const L2_I = (L2.V - L2.vf) / L2_STD;
const L2_P = (L2.V - L2.vf) * L2_I;
const L3S = { V: 9, R: 1000, vf: LED_COLORS.red.vf };
const L3S_I = (L3S.V - L3S.vf) / L3S.R;
const L3S_VF = vAt(ledParams('red'), L3S_I);
function biasFig() {
  const loop = (ox, rev, label) => {
    let s = sym.battery(ox + 20, 80, '');
    s += sym.wire([[ox + 20, 55], [ox + 20, 30], [ox + 45, 30]]);
    s += sym.resistor(ox + 70, 30, '1 kΩ');
    s += sym.wire([[ox + 95, 30], [ox + 105, 30]]);
    s += rev ? `<g transform="rotate(180 ${ox + 130} 30)">${sym.diode(ox + 130, 30)}</g>` : sym.diode(ox + 130, 30);
    s += sym.wire([[ox + 155, 30], [ox + 165, 30], [ox + 165, 130], [ox + 20, 130], [ox + 20, 105]]);
    s += sym.text(ox + 92, 152, label, 'sk-t');
    return s;
  };
  return sketch(loop(5, false, 'İleri kutuplama: akım var') + loop(195, true, 'Ters kutuplama: akım ≈ 0'), 380, 162);
}

export const L3 = [
  // ------------------------------------------------------------------ 3.1
  {
    id: 'l3-breadboard',
    level: 3,
    title: '3.1 Breadboard (devre tahtası) kullanımı',
    tagline: 'Lehimsiz devre kurmanın yolu',
    duration: '15 dk',
    parts: ['Breadboard', 'Direnç', 'LED'],
    goals: ['Breadboard içindeki bağlantı şeritlerini tanımak', 'Güç raylarını kullanmak', 'Parçaları kısa devre yapmadan yerleştirmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Bir devre fikrini denemenin en hızlı yolu breadboard’dur. Lehim olmadığı için hata da kalıcı değildir: yanlış takılan bacağı çeker, başka deliğe takarsın. Okul laboratuvarlarında, hobi setlerinde ve şirketlerin ilk prototiplerinde aynı beyaz plastik tahtayı görürsün.' },
      { p: 'Breadboard hatalarının neredeyse hepsi tek bir nedenden doğar: hangi deliklerin içeride bağlı olduğunu bilmemek. Bu derste tahtanın içini “görerek” kullanmayı öğreneceksin.' },
      { h: 'İçeride ne var?' },
      { p: 'Breadboard’un plastik gövdesinin altında **metal yaylı şeritler** vardır. Bir deliğe takılan bacak, aynı şeritteki diğer deliklerle otomatik olarak bağlanır. Böylece lehim yapmadan, parçaları sökülüp takılabilir şekilde devre kurarsın.' },
      { list: ['**Orta bölge:** her sütunda 5 delik (a–e) birbirine bağlıdır; f–j de ayrı bir 5’li gruptur. Ortadaki **kanal** iki tarafı ayırır: entegreler bu kanalın üstüne oturur.', '**Güç rayları:** kenarlardaki uzun sıralar (kırmızı + ve mavi −) boydan boya bağlıdır. Pilin uçları buraya bağlanır, her parça besleme alır.', 'Farklı sütunlar birbirine **bağlı değildir**; bağlamak için kablo (jumper) kullanılır.'] },
      { fig: bbFig(), caption: 'Yarım breadboard: üstte ve altta − / + rayları, ortada a–e ve f–j şeritleri (yeşil: bir sütunun iki ayrı şeridi), aralarında kanal. Entegre kanalın üstüne oturur; direnç iki ayrı sütuna takılır, aynı şeride takılırsa kısa devre olur.' },
      { h: 'Şerit = düğüm' },
      { p: '**Düğüm**, aralarında parça olmadan birbirine bağlı noktaların tümüdür. Breadboard’da her 5’li şerit bir düğümdür; bir kablo iki şeridi birleştirirse ikisi tek düğüm olur. Devre şemasında çizgilerin birleştiği her nokta tahtada bir şeride karşılık gelir. Yani devre kurmak, şemadaki her düğüme bir şerit ayırmak demektir.' },
      { p: '**Benzetme:** her şerit, beş prizli bir uzatma kablosu gibidir: hangi prize taktığın fark etmez, hepsi aynı hatta. Benzetme şurada bozulur: uzatma kablosunda iki ayrı tel vardır, şeritte ise tek bir iletken. Bu yüzden bir parçanın iki bacağı aynı şeride girerse bacaklar birbirine kısa devre olur.' },
      { table: { head: ['Delik', 'İçeride bağlı olduğu delikler', 'Bağlı olmadıkları (örnek)'], rows: [['a12', 'b12, c12, d12, e12', 'f12 (kanalın öbür yanı), a13'], ['g5', 'f5, h5, i5, j5', 'e5, g6'], ['Üst + ray', 'Üst + rayın bütün delikleri', 'Alt + ray (kabloyla bağlanır)']] } },
      { p: 'Simülasyondaki yarım tahtada 30 sütun, tam boy tahtada 63 sütun vardır. Bir parçayı tahtaya sürüklediğinde bacakları deliklere oturur ve o deliğin şeridine bağlanır.' },
      { fig: sketch(`${[0, 1, 2, 3, 4, 5].map((c) => [0, 1, 2, 3, 4].map((r) => `<circle cx="${70 + c * 30}" cy="${40 + r * 16}" r="4" class="sk-s"/>`).join('')).join('')}${[0, 1, 2, 3, 4, 5].map((c) => `<rect x="${62 + c * 30}" y="32" width="16" height="80" rx="4" style="fill:none;stroke:#22c55e;stroke-width:2"/>`).join('')}${sym.text(165, 132, 'Her sütundaki 5 delik içeriden bağlı (yeşil)', 'sk-t')}<line x1="40" y1="150" x2="330" y2="150" style="stroke:#f87171;stroke-width:3"/>${sym.text(330, 145, '+ ray', 'sk-t', 'end')}`, 360, 165) },
      { box: 'mistake', text: 'İki uçlu bir parçanın (direnç, LED) iki bacağını **aynı sütuna** takmak, parçayı kısa devre eder: akım parça yerine metal şeritten geçer ve parça hiç çalışmaz.' },
      { box: 'tip', text: 'Simülasyonda bir parçayı breadboard’un üzerine sürüklediğinde bacakları en yakın deliklere oturur. Bir deliğin üzerine gelince hangi delikte olduğunu görürsün.' },
      { box: 'life', text: 'Prototipler breadboard’da denenir, çalışınca **delikli pertinaks** üzerine lehimlenir ya da **baskı devre (PCB)** tasarlanır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: akımın yolunu delik delik izlemek', q: 'Üst + ray ile a3 arasında bir kablo var. Direnç b3–b7 deliklerine, LED’in anodu c7’ye, katodu c9’a takılı; d9’dan üst − raya bir kablo gidiyor. LED yanar mı? Akımın yolunu delik delik yaz.', steps: ['+ raydan gelen kablo a3’e girer. a3 ile b3 aynı a–e şeridinde: direncin ilk bacağı + raya bağlı.', 'Direncin öbür bacağı b7’de. b7 ile c7 aynı şeritte: LED’in anodu direncin çıkışına bağlı.', 'LED’in katodu c9’da; c9 ile d9 aynı şeritte, d9’dan kablo − raya gider.', 'Kontrol: her parçanın iki bacağı farklı şeritte ve döngü + raydan − raya kapanıyor.'], result: 'LED yanar (direnç uygunsa). Yol: + ray → a3/b3 şeridi → direnç → b7/c7 şeridi → LED → c9/d9 şeridi → − ray.' } },
      { example: { title: 'Örnek 2: uygulama devresinde yeşil LED', q: `Uygulamadaki ${BB.V} V raylarını ve ${BB.R} Ω direnci kullanıyorsun ama kırmızı yerine yeşil LED takıyorsun. LED akımı yaklaşık kaç mA olur?`, given: [`V = ${BB.V} V`, `R = ${BB.R} Ω`, `Yeşil LED: Vf ≈ ${fmt(BB.vfG, 1)} V`], steps: [`Direncin üzerinde kalan gerilim: V_R = ${BB.V} − ${fmt(BB.vfG, 1)} = ${fmt(BB.V - BB.vfG, 1)} V.`, `Ohm yasası: I = V_R / R = ${fmt(BB.V - BB.vfG, 1)} V / ${BB.R} Ω ≈ ${fmt(BB_IG * 1000, 1)} mA.`, 'Breadboard şeritleri bu hesaba bir şey eklemez; yalnızca parçaları birleştiren iletkenlerdir.'], result: `Yeşil LED ≈ ${fmt(BB_IG * 1000, 1)} mA ile yanar. Kırmızı LED için aynı hesabı uygulamada sen yapacaksın.`, verify: [BB_IG * 1000, 14.47, 0.01] } },
      { example: { title: 'Örnek 3: kablolar akımı etkiler mi?', q: 'Simülasyonda her kablonun direnci 1 mΩ’dur. Örnek 2’deki akım raylara giden iki kablodan geçiyor. Kablolarda toplam ne kadar gerilim düşer? Bu, LED akımını fark edilir biçimde değiştirir mi?', steps: [`Bir kablodaki düşüm: V = I · R = ${fmt(BB_IG * 1000, 1)} mA · 1 mΩ ≈ ${fmt(BB_WIRE_UV / 2, 1)} µV.`, `İki kablo: ≈ ${fmt(BB_WIRE_UV, 1)} µV.`, `Bunu direncin üzerindeki ${fmt(BB.V - BB.vfG, 1)} V ile karşılaştır: milyonda yaklaşık ${Math.round(BB_PPM)} kadar.`], result: 'Kablo direnci hesaba katılmayacak kadar küçük. Şeritlerin direnci ise simülasyonda hiç yoktur: aynı şeritteki delikler doğrudan aynı düğüm sayılır.', verify: [BB_WIRE_UV, 28.9, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek tahta' },
      { box: 'mistake', text: 'Üst ve alt raylar kendiliğinden bağlı **değildir**. Uygulamadaki tahtada sağ uçtaki iki kısa kablo bu işi yapıyor; onları kaldırırsan alt raylara besleme gitmez.' },
      { box: 'mistake', text: 'Entegreyi kanalın yalnız bir yanına takmak: karşılıklı bacaklar aynı şeride girer ve birbirine kısa devre olur.' },
      { p: 'Simülasyonda şeritler kusursuzdur: aynı şeritteki delikler tek bir düğüm sayılır, direnç yoktur; her kablo 1 mΩ’dur. Gerçek tahtada yaylar zamanla gevşer, temas direnci oluşur, iyi oturmayan bir bacak devreyi ara ara koparır. Komşu şeritler arasında birkaç pikofaradlık kapasite de vardır; hızlı sinyallerde sorun çıkarır. Bunlar simülasyonda **modellenmez**. Bazı tam boy tahtalarda güç rayları ortadan ikiye bölünmüştür; simülasyondaki raylar ise boydan boya kesintisizdir.' },
      { h: 'Toparlayalım' },
      { recap: ['Her 5’li şerit (a–e ya da f–j) bir düğümdür; farklı sütunlar ancak kabloyla bağlanır.', 'Güç rayları boydan boya iletkendir; üst ve alt raylar kabloyla birleştirilir.', 'İki uçlu parçanın bacakları farklı şeritlere, entegreler kanalın üstüne takılır.', 'Şemadaki her düğüm tahtada bir şerit (ya da kabloyla birleşmiş şeritler) demektir.', 'Simülasyonda şeritler kusursuz, kablolar 1 mΩ’dur; gerçek tahtada temas sorunları olabilir.'] },
      { check: [{ q: 'Direnç a4 ile a8 arasına takılı. e4’e takılan bir kablo direncin hangi ucuna bağlanır?', a: 'a4’teki ucuna: a4 ile e4 aynı a–e şeridindedir.' }, { q: 'Bir LED’in anodu c10’da, katodu h10’da. Bacaklar kısa devre mi?', a: 'Hayır. c10 a–e grubunda, h10 f–j grubunda; kanal iki grubu ayırır.' }, { q: 'Alt raya bağlı LED’ler yanmıyor, üst raya bağlı olanlar yanıyor. İlk neye bakarsın?', a: 'Üst ve alt rayları birleştiren kablolara: raylar kendiliğinden bağlı değildir.' }, { q: 'Şemada üç parçanın birleştiği bir nokta var. Breadboard’da bunu nasıl kurarsın?', a: 'Üç parçanın birer bacağını aynı 5’li şeride takarsın; yer yetmezse o şeritten başka bir şeride kablo çekersin.' }] },
    ],
    setup() {
      const B = powered(9);
      B.c.addComponent('resistor', { resistance: 470 }, { x: -3, z: 9 });
      B.c.addComponent('led', { color: 'red' }, { x: 3, z: 9 });
      return B.c;
    },
    setupText: 'Breadboard’un **güç rayları** 9 V pile bağlı. Masada bir **470 Ω** direnç ve bir **kırmızı LED** duruyor — onları sen yerleştireceksin.',
    steps: [
      { kind: 'observe', text: 'Pilin + ucunun üstteki **kırmızı + raya**, − ucunun **mavi − raya** bağlandığını gör. Sağ uçta kısa kablolar üst ve alt rayları birbirine bağlıyor.', why: 'Raylar boydan boya iletken olduğu için artık breadboard’un her yerinden + ve − alabilirsin.' },
      { text: 'Direnci ve LED’i breadboard’a yerleştir, kablolarla **+ ray → direnç → LED (uzun bacak +) → − ray** devresini kur. LED yansın.', hint: 'Direnci bir sütundan başka bir sütuna yatay tak. Direncin ikinci ucunun sütununa LED’in anodunu, LED’in katot sütununu kabloyla − raya bağla.', check: (x) => lit(x, first(x, 'led')), why: 'Akım + raydan direnç ve LED üzerinden − raya akıyor. Her bağlantı ya bir şerit ya da bir kablo ile kuruldu.' },
      { kind: 'calc', text: 'LED’den geçen akımı hesapla (LED gerilimi ≈ 1,9 V).', unit: 'mA', answer: ((9 - 1.9) / 470) * 1000, tol: 0.05, why: 'Direnç üzerindeki gerilim 9 − 1,9 = 7,1 V → I = 7,1 / 470 ≈ 15 mA.' },
      { kind: 'predict', text: 'LED’in iki bacağını **aynı 5’li sütuna** taksaydık ne olurdu?', options: ['Daha parlak yanardı', 'Hiç yanmazdı (kısa devre olurdu)', 'Ters yanardı'], answer: 1, why: 'Aynı sütundaki delikler içeriden bağlı: LED’in iki ucu birleşir, akım LED’i atlar.' },
      { text: 'Bir **ikinci LED** (ve direnci) ekleyip onu da yak.', check: (x) => comps(x, 'led').filter((l) => lit(x, l)).length >= 2, why: 'Her LED + ve − raylar arasında ayrı bir kol oluşturuyor: paralel bağlantı.' },
    ],
    quiz: [
      { q: 'Breadboard’da a10 ile e10 delikleri…', options: ['Birbirine bağlıdır', 'Bağlı değildir', 'Sadece + rayla bağlıdır', 'Kısa devredir'], answer: 0, explain: 'Aynı sütundaki a–e delikleri içerideki aynı metal şeride bağlıdır.' },
      { q: 'Entegreler breadboard’da nereye takılır?', options: ['Güç rayına', 'Ortadaki kanalın üstüne', 'Tek bir sütuna', 'Kenara'], answer: 1, explain: 'Kanalın iki yanı ayrı şeritlerdir; entegrenin karşılıklı bacakları kısa devre olmaz.' },
      { q: 'Güç rayları ne işe yarar?', options: ['Sinyal taşımak', 'Breadboard boyunca + ve − beslemeyi dağıtmak', 'Parçaları soğutmak', 'Hiçbir işe'], answer: 1, explain: 'Uzun raylar besleme hattıdır; her parçaya kısa bir kabloyla besleme verilir.' },
    ],
    summary: ['Her sütundaki 5 delik (a–e / f–j) içeriden bağlıdır.', 'Güç rayları boydan boya + ve − taşır.', 'İki uçlu parçanın bacakları **farklı** sütunlara takılmalıdır.', 'Entegreler orta kanalın üzerine oturur.'],
  },

  // ------------------------------------------------------------------ 3.2
  {
    id: 'l3-diyot',
    level: 3,
    title: '3.2 Diyot: tek yönlü kapı',
    tagline: 'İleri ve ters kutuplama',
    duration: '20 dk',
    parts: ['Pil', 'Diyot (1N4007)', 'Direnç', 'Voltmetre'],
    goals: ['Diyotun akımı tek yönde geçirdiğini görmek', 'İletim gerilimini (~0,7 V) ölçmek', 'Diyotun akım–gerilim eğrisini yorumlamak'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Uzaktan kumandanın pilini ters taktığında kumanda çoğu zaman bozulmaz, yalnızca çalışmaz. Bunu genellikle tek bir diyot sağlar. Telefon şarj adaptörü prizdeki alternatif akımı doğru akıma çevirirken de diyot kullanır. Diyot, akımın **yönüne** göre davranışını değiştiren ilk parçadır; transistörün ve entegrelerin temelinde de aynı eklem vardır.' },
      { h: 'P-N eklemi' },
      { p: 'Diyot, iki farklı katkılanmış silisyum katmanından (P ve N) oluşur. Birleşim yerinde (eklem) bir **potansiyel engel** vardır. Anot (+) katoda göre yaklaşık **0,6–0,7 V** daha yüksek olunca engel aşılır ve akım akar. Ters yönde ise (katot daha yüksek) neredeyse hiç akım akmaz.' },
      { p: '**Katkılama**, saf silisyuma çok az başka element eklemektir: N tipi fazladan serbest elektron, P tipi elektron eksikliği (**boşluk**) taşır. Eklemde elektronlar boşluklarla birleşir ve ortada yük taşıyıcısı kalmayan ince bir **tükenme bölgesi** oluşur. Bu bölge yalıtkandır. İleri yönde uygulanan gerilim bölgeyi daraltıp ortadan kaldırınca akım başlar; ters yöndeki gerilim bölgeyi genişletir, yol iyice kapanır.' },
      { p: '**Benzetme:** diyot, su borusundaki tek yönlü vanaya (çek valf) benzer: suyu bir yönde geçirir, açılmak için de biraz basınç ister. Benzetme şurada bozulur: vananın basınç kaybı akışla belirgin biçimde büyür; diyotta ise akım 10 katına çıksa bile gerilim yalnızca yaklaşık 0,1 V artar.' },
      { fig: plot({ series: [{ fn: (v) => Math.min(120, diodeIV(v, D4007).I * 1000), label: '1N4007 (simülatör modeli)' }], x0: -2, x1: 1, y0: -10, y1: 100, xlabel: 'Diyot gerilimi V (V)', ylabel: 'Akım (mA)', vlines: [{ x: 0.7, label: '≈ 0,7 V' }] }), caption: 'Diyot eğrisi: ~0,5 V’a kadar neredeyse sıfır akım, sonra hızla artan akım. Ters yönde yalnızca nanoamper düzeyinde sızıntı var.' },
      { table: { head: ['Diyot akımı', 'V_D (simülatördeki 1N4007)'], rows: [0.001, 0.01, 0.1, 1].map((i) => [i < 1 ? `${i * 1000} mA` : '1 A', `${fmt(vD(i), 3)} V`]) } },
      { p: `Tablo önemli bir şey söylüyor: akım her 10 katına çıktığında gerilim yalnızca ≈ ${fmt(D_DEC * 1000, 0)} mV artar. Bu yüzden “0,7 V” bir yaklaşıklıktır: birkaç mA’de silisyum diyot 0,5–0,6 V, yüz mA civarında 0,7 V düşürür. Hesapta 0,7 V kullanmak genellikle birkaç yüzdelik hata getirir, o kadar.` },
      { p: 'Diyot üzerinde gövdedeki **gri/beyaz bant katodu** gösterir. Şemada üçgen akım yönünü, çizgi katodu temsil eder.' },
      { fig: sketch(`${ARROW_DEF}${sym.diode(190, 50, 'Anot → Katot')}${sym.arrow(140, 80, 240, 80, 'akım bu yönde geçer')}${sym.text(120, 120, 'Anot (+)', 'sk-t')}${sym.text(260, 120, 'Katot (−, bant)', 'sk-t')}`, 380, 135) },
      { fig: biasFig(), caption: 'Solda anot + tarafta: diyot iletir. Sağda diyot ters: akım kesilir, kaynağın gerilimi diyotun uçlarında görülür.' },
      { formula: 'I = (V_kaynak − V_D) / R', where: 'V_D ≈ 0,7 V (silisyum); Schottky diyotta ≈ 0,3 V, LED’de 1,8–3,2 V' },
      { h: 'Nerede kullanılır?' },
      { list: ['**Ters bağlantı koruması:** pil ters takılırsa devreyi korur.', '**Doğrultma:** AC’yi DC’ye çevirir (Seviye 5).', '**Serbest geçiş (flyback):** motor/röle bobinlerinin yüksek gerilim darbesini söndürür (Seviye 4).'] },
      { box: 'warn', text: 'Diyot akımı sınırlamaz! İletimdeki bir diyot neredeyse kısa devre gibidir; daima seri bir direnç ya da yük gerekir.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: 0,7 V yaklaşıklığı ne kadar doğru?', q: `${D1.V} V kaynak, ${fmt(D1.R / 1000, 1)} kΩ direnç ve ileri yönde bir 1N4007 seri bağlı. Akımı önce 0,7 V varsayımıyla bul, sonra tablodaki modelle bir kez düzelt.`, given: [`V = ${D1.V} V`, `R = ${fmt(D1.R / 1000, 1)} kΩ`], steps: [`İlk tahmin: I = (${D1.V} − 0,7) / ${D1.R} = ${fmt(D1_I0 * 1000, 2)} mA.`, `Bu akımda modelin diyot gerilimi ≈ ${fmt(D1_VD, 2)} V (tablodaki 1 mA ile 10 mA satırları arasında).`, `Düzeltilmiş akım: I = (${D1.V} − ${fmt(D1_VD, 2)}) / ${D1.R} ≈ ${fmt(D1_I1 * 1000, 2)} mA.`], result: `İki sonuç arasındaki fark yalnızca %${fmt(((D1_I1 - D1_I0) / D1_I0) * 100, 1)}. Kaynak gerilimi diyot geriliminden çok büyükse 0,7 V varsayımı yeterlidir.`, verify: [D1_I0 * 1000, 3.77, 0.01] } },
      { example: { title: 'Örnek 2: uygulama devresinde direnci küçültmek', q: `Uygulamadaki devrede (${D2.V} V, ileri yönde diyot) ${D2.R0 / 1000} kΩ yerine ${D2.R} Ω direnç kullansaydın akım kaç mA olurdu? Diyot gerilimi ne kadar değişirdi?`, steps: [`0,7 V varsayımıyla: I = (${D2.V} − 0,7) / ${D2.R} ≈ ${fmt(D2_I * 1000, 2)} mA.`, `Direnç ${D2.R0} / ${D2.R} ≈ ${fmt(D2_RATIO, 2)} kat küçüldü, akım da yaklaşık bu kadar arttı.`, `Akım 10 katına çıkınca gerilim ≈ ${fmt(D_DEC * 1000, 0)} mV artıyordu; ${fmt(D2_RATIO, 2)} kat için artış ≈ ${fmt(D_DEC * 1000, 0)} · log₁₀(${fmt(D2_RATIO, 2)}) ≈ ${fmt(D2_DV * 1000, 0)} mV.`], result: `Akım iki katından fazla artar (≈ ${fmt(D2_I * 1000, 2)} mA) ama diyot gerilimi yalnızca ≈ ${fmt(D2_DV * 1000, 0)} mV yükselir. Akımı belirleyen dirençtir.`, verify: [D2_I * 1000, 9.15, 0.01] } },
      { example: { title: 'Örnek 3: ters bağlantı koruması ne kadara mal olur?', q: `${D3.V} V’luk pil paketiyle ${D3.I * 1000} mA çeken bir cihazı besliyorsun. Pil ters takılmasın diye artı hatta seri bir diyot koyuyorsun. 1N4007 ve Schottky (≈ ${fmt(D3.vfS, 2)} V) için cihaza kalan gerilimi ve diyotta harcanan gücü karşılaştır.`, steps: [`1N4007, ${D3.I * 1000} mA’de ≈ ${fmt(D3_VD, 2)} V düşürür (tablo). Cihaza kalan: ${D3.V} − ${fmt(D3_VD, 2)} = ${fmt(D3.V - D3_VD, 2)} V.`, `Diyotun gücü: P = V_D · I = ${fmt(D3_VD, 2)} V · ${fmt(D3.I, 1)} A = ${fmt(D3_VD * D3.I * 1000, 0)} mW.`, `Schottky: cihaza ${fmt(D3.V - D3.vfS, 2)} V kalır, kayıp ${fmt(D3.vfS * D3.I * 1000, 0)} mW.`], result: 'Koruma diyotu ucuzdur ama bedava değildir: biraz gerilim ve ısı kaybı getirir. Pille çalışan cihazlarda bu yüzden Schottky tercih edilir.', verify: [D3_VD * D3.I * 1000, 72, 0.02] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Diyotu bant ters yönde olacak şekilde takmak: devre çalışmaz ama bir şey de yanmaz. Diyotun uçlarını ölçersen kaynağın gerilimini görürsün; bu, “ters diyot” hatasının imzasıdır.' },
      { box: 'mistake', text: '“Diyot zaten 0,7 V düşürüyor, kaynağa doğrudan bağlarım” düşüncesi. Gerilimdeki küçük bir artış akımı katlarca büyütür; akımı daima direnç ya da yük sınırlamalı.' },
      { p: 'Simülatörün diyot modeli üstel eğriyi ve küçük ters sızıntıyı içerir. Gerçek 1N4007 ters yönde yaklaşık 1000 V’ta **kırılır** ve iletmeye başlar; simülatörde bu ters kırılma diyot için **modellenmez** (bu davranış için ayrı bir zener diyot parçası vardır). Diyotun ısınması ve sıcaklık arttıkça iletim geriliminin düşmesi de modellenmez; 1 A sınırını aşarsan simülatör yalnızca uyarı verir.' },
      { h: 'Toparlayalım' },
      { recap: ['P-N ekleminde yalıtkan bir tükenme bölgesi vardır; ileri gerilim onu ortadan kaldırınca akım başlar.', 'Diyot akımı yalnızca anottan katoda geçirir; bant katot tarafıdır.', `“0,7 V” bir yaklaşıklıktır: akım 10 katına çıkınca diyot gerilimi yalnızca ≈ ${fmt(D_DEC, 2)} V artar.`, 'Diyot akımı sınırlamaz; akımı seri direnç ya da yük belirler.', 'Ters yönde diyot kaynağın gerilimini tutar, akım pratikte sıfırdır.'] },
      { check: [{ q: 'Ters bağlı bir diyotun uçlarında 9 V ölçtün. Bu ne anlama gelir?', a: 'Diyot ters kutuplanmış ve iletmiyor; akım olmadığı için seri dirençte gerilim düşmez, kaynağın tamamı diyotun üzerindedir.' }, { q: '5 V, 1 kΩ ve iki seri silisyum diyot. Akım yaklaşık kaç mA?', a: '(5 − 2 · 0,7) / 1000 = 3,6 mA. Her diyot ayrı bir gerilim düşümü getirir.' }, { q: 'Diyot akımı 1 mA’den 100 mA’e çıkıyor. Diyot gerilimi kabaca ne kadar artar?', a: `İki onluk (100 kat): yaklaşık 2 · ${fmt(D_DEC * 1000, 0)} ≈ ${fmt(2 * D_DEC * 1000, 0)} mV.` }, { q: 'Pille çalışan bir cihazda koruma diyotu olarak neden Schottky seçilir?', a: 'İletim gerilimi daha küçüktür (~0,3 V); cihaza daha çok gerilim kalır ve diyotta daha az güç ısıya dönüşür.' }] },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 5, internalR: 0 }, -7, 0, 1);
      const r = L.add('resistor', { resistance: 1000 }, -2, -4);
      const d = L.add('diode', {}, 4, 0, 1);
      const vm = L.add('voltmeter', {}, 8, 0, 1);
      L.wire(L.T(b, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(d, 'Anot'), 'yellow');
      L.wire(L.T(d, 'Katot'), L.T(b, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(d, 'Anot'), 'red');
      L.wire(L.T(vm, '−'), L.T(d, 'Katot'), 'black');
      return L.c;
    },
    setupText: '5 V → **1 kΩ** → diyot (anot direnç tarafında) → GND. Voltmetre diyotun uçlarında.',
    steps: [
      { kind: 'measure', text: 'Diyotun uçlarındaki gerilimi (voltmetre) yaz.', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: 'İletimdeki silisyum diyot ~0,6–0,7 V düşürür; bu değer akım değişse de pek değişmez.' },
      { kind: 'calc', text: 'Diyot gerilimini 0,7 V kabul ederek devre akımını hesapla.', unit: 'mA', answer: 4.3, tol: 0.03, why: '(5 − 0,7) / 1000 = 4,3 mA.' },
      { kind: 'predict', text: 'Diyotu **ters çevirirsek** (katot direnç tarafında) ne olur?', options: ['Akım aynı kalır', 'Akım neredeyse sıfır olur; diyot tüm gerilimi tutar', 'Diyot yanar'], answer: 1, why: 'Ters kutuplanan diyot yalıtkan gibi davranır: akım ~0, uçlarında kaynağın tamamı (~5 V) görülür.' },
      { text: 'Deneyelim: diyota bağlı iki kabloyu silip **ters** bağla (katot direnç tarafına, anot GND’ye).', hint: 'Kabloyu seçip Del, sonra Kablo aracıyla yeniden bağla. Voltmetreyi de bağlı tut.', check: (x) => { const d = first(x, 'diode'); return d && I(x, d) < 1e-6 && V(x, first(x, 'voltmeter')) > 4; }, why: 'Akım sıfıra indi; voltmetre ~5 V gösteriyor (eksi işaretle). Diyot “kapalı kapı” gibi.' },
      { kind: 'observe', text: 'Diyotu seçip sağ paneldeki **Akım** değerine bak: kaç amper?', why: 'Ters yönde yalnızca nanoamper seviyesinde sızıntı akımı vardır — pratikte sıfır.' },
    ],
    quiz: [
      { q: 'Silisyum diyotun iletim gerilimi yaklaşık?', options: ['0,07 V', '0,7 V', '7 V', '1,5 V'], answer: 1, explain: 'Silisyum p-n ekleminin engeli ~0,6–0,7 V’tur.' },
      { q: 'Diyotun katodu nasıl tanınır?', options: ['Uzun bacak', 'Gövdedeki bant', 'Kırmızı renk', 'Tanınmaz'], answer: 1, explain: 'Gövdedeki gri/beyaz bant katot tarafıdır.' },
      { q: '12 V, 1 kΩ ve ileri yönde bir diyot seri. Akım yaklaşık?', options: ['12 mA', '11,3 mA', '0,7 mA', '0 mA'], answer: 1, explain: '(12 − 0,7) / 1000 ≈ 11,3 mA.' },
    ],
    summary: ['Diyot akımı yalnızca **anottan katoda** geçirir.', 'İletimde ~**0,7 V** düşürür (Schottky ~0,3 V).', 'Ters yönde akım ~0; diyot kaynağın gerilimini tutar.', 'Diyot akımı sınırlamaz — seri direnç şart.'],
  },

  // ------------------------------------------------------------------ 3.3
  {
    id: 'l3-led',
    level: 3,
    title: '3.3 LED ve seri direnç hesabı',
    tagline: 'LED’i yakmadan yakmak',
    duration: '20 dk',
    parts: ['Pil', 'Direnç', 'LED'],
    goals: ['LED’in ileri gerilimini (Vf) renklere göre tanımak', 'Seri direnci R = (V − Vf) / I ile hesaplamak', 'Direnç olmadan LED’in neden yandığını görmek'],
    theory: [
      { h: 'Neden önemli?' },
      { p: 'Şarj aletindeki küçük ışık, klavyedeki Caps Lock göstergesi, trafik lambaları ve evdeki ampullerin çoğu artık LED’dir. LED az enerjiyle çok ışık verir ve uzun ömürlüdür, ama tek bir şartla: akımı doğru ayarlanırsa. Bu derste o akımı ayarlayan direnci hesaplamayı öğreneceksin; bu hesap, ilerideki hemen her projede karşına çıkacak.' },
      { h: 'Işık yayan diyot' },
      { p: 'LED de bir diyottur ama eklemde elektronlar boşluklarla birleşirken enerjilerini **ışık** olarak verir. Işığın rengi yarı iletken malzemeye bağlıdır ve renk değiştikçe **ileri gerilim (Vf)** de değişir: mavi ışığın enerjisi kırmızıdan büyüktür, bu yüzden mavi LED daha yüksek gerilim ister.' },
      { table: { head: ['Renk', 'Vf (yaklaşık)', 'Tipik akım'], rows: [['Kırmızı', '1,8–2,0 V', '10–20 mA'], ['Sarı / turuncu', '2,0–2,1 V', '10–20 mA'], ['Yeşil', '2,0–2,4 V', '10–20 mA'], ['Mavi / beyaz', '2,9–3,3 V', '10–20 mA'], ['Kızılötesi (IR)', '1,2–1,4 V', '20–100 mA']] } },
      { h: 'Neden direnç şart?' },
      { p: 'LED’in eğrisi çok diktir: Vf’nin biraz üstünde akım çok hızlı artar. Bir pili doğrudan LED’e bağlamak, akımı yüzlerce mA’e çıkarır ve LED saniyeler içinde yanar. **Seri direnç akımı belirler.**' },
      { p: `Ne kadar dik? Simülatördeki LED modelinde akımı 20 mA’den 40 mA’e çıkarmak için gereken ek gerilim yalnızca ≈ ${fmt(LED_D2X * 1000, 0)} mV, akımı 10 katına çıkarmak için ≈ ${fmt(LED_DEC * 1000, 0)} mV. Pilin gerilimi Vf’den 1 V bile fazlaysa, direnç olmadan akım LED’in dayanabileceğinin çok üstüne çıkar.` },
      { p: '**Benzetme:** LED, belli bir yükseklikteki bir set gibidir: su (akım) ancak seviye setin üstüne çıkınca akar ve setin üstündeki küçük bir yükseliş bile akışı çok artırır. Direnç ise borudaki daralmadır; akışı o belirler. Benzetme şurada bozulur: gerçek bir set taşan suya zarar görmez, LED ise fazla akımda ısınıp kalıcı olarak bozulur.' },
      { fig: loopSketch([{ kind: 'resistor', label: 'R' }, { kind: 'led', label: 'LED' }], '9 V'), caption: 'Kaynak gerilimi direnç ve LED arasında paylaşılır: V_kaynak = V_R + V_f. LED gerilimi neredeyse sabit kaldığı için akımı V_R / R belirler.' },
      { formula: 'R = (V_kaynak − V_f) / I_LED', where: 'Hesaplanan değere en yakın **büyük** standart değeri seç (E12: 220, 270, 330, 390, 470…).' },
      { table: { head: ['Renk', `Vf (simülatör, 20 mA)`, `R (${fmt(LED_TAB.V, 1)} V, ${LED_TAB.I * 1000} mA)`, 'Standart'], rows: ['red', 'yellow', 'green', 'blue', 'white'].map((k) => { const c = LED_COLORS[k]; const r = (LED_TAB.V - c.vf) / LED_TAB.I; return [c.name, `${fmt(c.vf, 2)} V`, `${fmt(r, 0)} Ω`, `${stdUp(r)} Ω`]; }) } },
      { p: `Tablo ${fmt(LED_TAB.V, 1)} V’la çalışan kartlar (ESP32, Raspberry Pi Pico) içindir. Mavi ve beyaz LED’de dirence çok az gerilim kalıyor; bu durumda kaynak gerilimindeki küçük bir değişim akımı büyük oranda değiştirir. Kaynak Vf’ye ne kadar yakınsa akım o kadar kararsızdır.` },
      { box: 'example', text: '9 V pil, kırmızı LED (Vf = 1,9 V), 20 mA: R = (9 − 1,9) / 0,02 = 355 Ω → standart **390 Ω** (≈ 18 mA). Güç: 7,1 V × 0,018 A ≈ 0,13 W → ¼ W direnç yeter.' },
      { fig: plot({ series: [{ fn: (v) => Math.min(60, Math.max(0, (Math.exp((v - 1.9) / 0.052) - 0.0) * 20)), label: 'kırmızı' }, { fn: (v) => Math.min(60, Math.max(0, Math.exp((v - 3.0) / 0.052) * 20)), label: 'mavi', color: '#60a5fa' }], x0: 1, x1: 3.5, y0: 0, y1: 50, xlabel: 'LED gerilimi (V)', ylabel: 'Akım (mA)', hlines: [{ y: 20, label: '20 mA' }] }) },
      { box: 'tip', text: 'LED’in **uzun bacağı anottur (+)**. Gövdenin düz kenarı katot (−) tarafını gösterir.' },
      { calc: { title: 'LED direnci hesaplayıcı', inputs: [{ k: 'V', label: 'Kaynak', unit: 'V', v: 5 }, { k: 'f', label: 'Vf', unit: 'V', v: 2 }, { k: 'i', label: 'Akım', unit: 'mA', v: 15 }], out: (v) => { const R = (v.V - v.f) / (v.i / 1000); const E = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]; let std = null; for (let d = 1; d <= 1e5 && !std; d *= 10) for (const e of E) if (e * d >= R) { std = e * d; break; } return R <= 0 ? 'Kaynak gerilimi Vf’den büyük olmalı.' : `R = **${R.toFixed(0)} Ω** → standart: **${std} Ω** (${(((v.V - v.f) / std) * 1000).toFixed(1)} mA)`; } } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: 5 V’ta yeşil LED', q: `${L1.V} V’luk bir USB kaynağıyla yeşil LED’i ${L1.I * 1000} mA civarında yakmak istiyorsun. Hangi standart direnci seçersin, gerçek akım ne olur?`, given: [`V = ${L1.V} V`, `Vf ≈ ${fmt(L1.vf, 1)} V`, `I = ${L1.I * 1000} mA`], steps: [`Direnç üzerindeki gerilim: ${L1.V} − ${fmt(L1.vf, 1)} = ${fmt(L1.V - L1.vf, 1)} V.`, `R = ${fmt(L1.V - L1.vf, 1)} / ${fmt(L1.I, 3)} ≈ ${fmt(L1_R, 0)} Ω.`, `Bir üstteki E12 değeri: ${L1_STD} Ω. Gerçek akım: ${fmt(L1.V - L1.vf, 1)} / ${L1_STD} ≈ ${fmt(L1_I * 1000, 1)} mA.`], result: `${L1_STD} Ω seçilir; LED ≈ ${fmt(L1_I * 1000, 1)} mA ile, hedefin biraz altında ve güvenle yanar.`, verify: [L1_R, 186.7, 0.01] } },
      { example: { title: 'Örnek 2: 12 V’ta kırmızı LED ve direncin gücü', q: `Araba aküsü gibi ${L2.V} V’luk bir kaynakta kırmızı LED’i en fazla ${L2.I * 1000} mA ile yakacaksın. Direnci seç ve ¼ W’lık bir direncin yetip yetmediğini kontrol et.`, steps: [`R = (${L2.V} − ${fmt(L2.vf, 1)}) / ${fmt(L2.I, 2)} = ${fmt(L2_R, 0)} Ω → bir üstteki standart: ${L2_STD} Ω.`, `Gerçek akım: ${fmt(L2.V - L2.vf, 1)} / ${L2_STD} ≈ ${fmt(L2_I * 1000, 1)} mA.`, `Direncin gücü: P = V_R · I = ${fmt(L2.V - L2.vf, 1)} V · ${fmt(L2_I * 1000, 1)} mA ≈ ${fmt(L2_P, 2)} W.`], result: `${L2_STD} Ω yeter; ${fmt(L2_P, 2)} W, ¼ W sınırının altında ama yakın. Rahat bir pay için ½ W’lık direnç daha iyi bir seçimdir.`, verify: [L2_STD, 560, 0] } },
      { example: { title: 'Örnek 3: başlangıç devresinde LED neden sönük?', q: `Uygulama ${L3S.V} V, ${L3S.R / 1000} kΩ ve kırmızı LED ile başlıyor. Akımı tahmin et ve LED’in neden sönük yandığını açıkla.`, steps: [`Vf ≈ ${fmt(L3S.vf, 1)} V kabul et: I = (${L3S.V} − ${fmt(L3S.vf, 1)}) / ${L3S.R} ≈ ${fmt(L3S_I * 1000, 1)} mA.`, `Bu akımda modelin LED gerilimi ≈ ${fmt(L3S_VF, 2)} V; Vf’nin 20 mA için verildiğini hatırla. Düzeltme akımı yalnızca biraz artırır.`, `Parlaklık akımla orantılıdır: ${fmt(L3S_I * 1000, 1)} mA, 20 mA’in yaklaşık %${Math.round((L3S_I / 0.02) * 100)} kadarı.`], result: 'LED nominal akımının üçte biri kadarıyla yanıyor, bu yüzden sönük. Direnci küçültmek akımı artırır; hangi değerin uygun olduğunu uygulamada sen hesaplayacaksın.', verify: [L3S_I * 1000, 7.1, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Paralel bağlı birkaç LED’e tek bir ortak direnç koymak. Vf’si biraz küçük olan LED akımın çoğunu çeker ve önce o yanar. Her LED’e kendi direncini ver.' },
      { box: 'mistake', text: 'Hesaplanan değerin **altındaki** standart direnci seçmek (ör. 186 Ω yerine 180 Ω). Fark küçük görünse de akım hedefin üstüne çıkar; şüphede büyük olanı seç.' },
      { p: 'Simülatörde LED, 40 mA’i aştığı **anda** yanar. Gerçek bir LED ise aşırı akımda önce ısınır; kısa darbelere dayanabilir, sürekli aşırı akımda ise ömrü kısalır ya da bozulur. Gerçek LED’lerin ters gerilim sınırı küçüktür (veri sayfalarında çoğunlukla 5 V); simülatörde LED’in ters kırılması **modellenmez**. Direncin anma gücü aşılırsa simülatör önce uyarır, aşırı yük sürerse direnç ısınıp yanar.' },
      { h: 'Toparlayalım' },
      { recap: ['LED de bir diyottur; ileri gerilimi (Vf) renge bağlıdır.', 'LED’in eğrisi çok diktir: akımı gerilimle değil, seri dirençle ayarlarsın.', '**R = (V − Vf) / I**; sonucun bir üstündeki standart değeri seç.', 'Direncin gücünü de kontrol et: P = (V − Vf) · I.', 'Kaynak Vf’ye yakınsa akım kararsızdır; her LED’e ayrı direnç kullan.'] },
      { check: [{ q: 'Aynı 9 V ve aynı dirençle kırmızı LED yerine beyaz LED takarsan akım artar mı, azalır mı?', a: 'Azalır. Beyaz LED’in Vf’si daha büyük (~3,1 V), dirence kalan gerilim ve dolayısıyla akım düşer.' }, { q: 'Bir LED’in akımı 10 mA’den 20 mA’e çıktı. Uçlarındaki gerilim yaklaşık ne kadar değişir?', a: `Çok az: modelde akım iki katına çıkınca yalnızca ≈ ${fmt(LED_D2X * 1000, 0)} mV artar. Asıl değişen, direncin gerilimidir.` }, { q: 'İki kırmızı LED’i seri bağlayıp 9 V’tan 15 mA ile beslemek için kaç ohm gerekir?', a: `(9 − 2 · ${fmt(LED_COLORS.red.vf, 1)}) / 0,015 ≈ ${fmt((9 - 2 * LED_COLORS.red.vf) / 0.015, 0)} Ω → standart ${stdUp((9 - 2 * LED_COLORS.red.vf) / 0.015)} Ω.` }, { q: '3,3 V’luk kartla beyaz LED sürerken akım neden kararsız olur?', a: 'Dirence yalnızca ~0,2 V kalır; kaynaktaki ya da Vf’deki küçük bir değişim bu küçük gerilimi oransal olarak çok değiştirir.' }] },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -7, 0, 1);
      const r = L.add('resistor', { resistance: 1000 }, -1, -4);
      const led = L.add('led', { color: 'red' }, 5, 0, 1);
      L.wire(L.T(b, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'yellow');
      L.wire(L.T(led, 'Katot'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: '9 V → **1 kΩ** → kırmızı LED → GND. LED şu an sönük yanıyor (~7 mA).',
    steps: [
      { kind: 'calc', text: 'Kırmızı LED (Vf = 1,9 V) için **20 mA** veren direnç kaç Ω?', unit: 'Ω', answer: 355, tol: 0.02, why: '(9 − 1,9) / 0,02 = 355 Ω. En yakın büyük standart değer 390 Ω, ama 330 Ω de ~21,5 mA ile kabul edilebilir.' },
      { text: 'Direnci **330 Ω** ya da **390 Ω** yap. LED parlak yansın (15–25 mA).', check: (x) => { const i = I(x, first(x, 'led')); return i >= 0.015 && i <= 0.025; }, why: 'LED artık nominal akımında. Akımı seçtiğin direnç belirledi.' },
      { kind: 'measure', text: 'LED’i seç ve uçlarındaki **gerilimi** yaz.', unit: 'V', answer: (x) => V(x, first(x, 'led')), why: 'Kırmızı LED ~1,9–2,0 V düşürür. Akım değişse de LED gerilimi az değişir; değişen, direncin gerilimidir.' },
      { kind: 'predict', text: 'Aynı dirençle LED’in rengini **maviye** çevirirsek akım ne olur?', options: ['Artar', 'Azalır', 'Aynı kalır'], answer: 1, why: 'Mavi LED ~3 V ister; direnç üzerinde 9 − 3 = 6 V kalır, akım düşer (~18 mA → ~15 mA).' },
      { text: 'Son deney: direnci **10 Ω** yap ve LED’e ne olduğunu gör.', hint: 'Bu bir “kontrollü kaza” — simülasyonda güvenle deneyebilirsin.', check: (x) => !!first(x, 'led')?.props.burned, why: 'Akım (9 − 2) / 10 ≈ 700 mA’e fırladı; LED en fazla ~40 mA dayanır. Seri direncin neden şart olduğunu gördün.' },
      { text: 'LED’i **yenisiyle değiştir** (LED’i seç → “LED’i değiştir”) ve direnci güvenli bir değere (≥ 330 Ω) getir.', check: (x) => { const l = first(x, 'led'); return l && !l.props.burned && I(x, l) > 0.005 && I(x, l) < 0.03; }, why: 'Önce nedeni (düşük direnç) gidermek, sonra parçayı değiştirmek: arıza onarımının temel kuralı.' },
    ],
    quiz: [
      { q: '5 V’ta beyaz LED (Vf = 3 V) için 20 mA direnç?', options: ['250 Ω', '100 Ω', '150 Ω', '400 Ω'], answer: 1, explain: '(5 − 3) / 0,02 = 100 Ω.' },
      { q: 'LED’in uzun bacağı hangisidir?', options: ['Katot (−)', 'Anot (+)', 'Fark etmez', 'Toprak'], answer: 1, explain: 'Uzun bacak anottur ve + tarafa bağlanır.' },
      { q: 'Hesaplanan direnç 355 Ω çıktı. Hangisini seçersin?', options: ['330 Ω (biraz fazla akım)', '390 Ω (biraz az akım, güvenli)', '35 Ω', '3,3 kΩ'], answer: 1, explain: 'Büyük standart değer akımı sınırın altında tutar; LED biraz sönük ama güvenli olur.' },
    ],
    summary: ['LED’in ileri gerilimi renge bağlıdır (kırmızı ~1,9 V, mavi ~3 V).', '**R = (V − Vf) / I** — daima seri direnç kullan.', 'Hesaplanan değerin bir üstündeki standart direnci seç.', 'LED’in uzun bacağı anot (+).'],
  },

  // ------------------------------------------------------------------ 3.4
  {
    id: 'l3-kondansator',
    level: 3,
    title: '3.4 Kondansatör: şarj, deşarj ve zaman sabiti',
    tagline: 'Elektriği depolayan parça',
    duration: '25 dk',
    parts: ['Pil', 'SPDT anahtar', 'Direnç', 'Elektrolitik kondansatör', 'Voltmetre'],
    goals: ['Kondansatörün yük depoladığını görmek', 'Zaman sabitini τ = R·C hesaplamak', 'Şarj ve deşarj eğrilerini (%63, %99) yorumlamak'],
    theory: [
      { h: 'Yapısı' },
      { p: 'Kondansatör, aralarında yalıtkan (dielektrik) bulunan iki iletken plakadır. Gerilim uygulanınca bir plakada + yük, diğerinde − yük birikir. Biriken yük gerilimle orantılıdır; orantı sabiti **kapasitedir (C)**, birimi **farad (F)**.' },
      { formula: 'Q = C · V        E = ½ · C · V²', where: 'Q: depolanan yük (C) · C: kapasite (F) · V: gerilim · E: depolanan enerji (J). Pratikte µF (10⁻⁶ F), nF, pF kullanılır.' },
      { h: 'RC şarjı' },
      { p: 'Bir direnç üzerinden doldurulan kondansatörün gerilimi **üstel** artar: başta hızlı, sonra giderek yavaşlar. Hızı **zaman sabiti τ = R·C** belirler.' },
      { formula: 'V_C(t) = V · (1 − e^(−t/τ))        τ = R · C', where: '1τ’da %63, 3τ’da %95, 5τ’da %99 dolar. Deşarjda V_C = V₀ · e^(−t/τ).' },
      { fig: plot({ series: [{ fn: (t) => 9 * (1 - Math.exp(-t / 4.7)), label: 'şarj' }, { fn: (t) => 9 * Math.exp(-t / 4.7), label: 'deşarj', color: '#f59e0b', dash: true }], x0: 0, x1: 25, y0: 0, y1: 9.5, xlabel: 'Zaman (s)', ylabel: 'V_C (V)', vlines: [{ x: 4.7, label: 'τ = 4,7 s' }], hlines: [{ y: 9 * 0.632, label: '%63' }] }), caption: 'R = 10 kΩ, C = 470 µF → τ = 4,7 s.' },
      { h: 'Nerelerde kullanılır?' },
      { list: ['**Filtreleme:** güç kaynaklarındaki dalgalanmayı yumuşatır.', '**Zamanlama:** 555 gibi devrelerde gecikme ve frekans üretir.', '**Enerji deposu:** kamera flaşı, süperkapasitörler.', '**Kuplaj:** DC’yi engelleyip AC sinyali geçirir.'] },
      { box: 'warn', text: 'Elektrolitik kondansatörler **kutupludur**: − ucu (gövdedeki şerit) her zaman eksi tarafa bağlanmalı. Ters bağlanırsa ya da dayanma gerilimi aşılırsa ısınıp patlar.' },
      { calc: { title: 'Zaman sabiti', inputs: [{ k: 'R', label: 'R', unit: 'kΩ', v: 10 }, { k: 'C', label: 'C', unit: 'µF', v: 470 }], out: (v) => { const t = v.R * 1000 * v.C * 1e-6; return `τ = **${t.toFixed(3)} s** · %99 dolma (5τ): ${(5 * t).toFixed(2)} s`; } } },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -9, 0, 1);
      const sw = L.add('spdt', { toB: true }, -4, -4);
      const r = L.add('resistor', { resistance: 10000 }, 1, -4);
      const cap = L.add('electrolytic', { capacitance: 470, ratedVoltage: 16 }, 5, 0, 1);
      const vm = L.add('voltmeter', {}, 9, 0, 1);
      L.wire(L.T(b, '+'), L.T(sw, 'A'), 'red');
      L.wire(L.T(sw, 'B'), L.T(b, '−'), 'black');
      L.wire(L.T(sw, 'COM'), L.T(r, 0), 'yellow');
      L.wire(L.T(r, 1), L.T(cap, '+'), 'yellow');
      L.wire(L.T(cap, '−'), L.T(b, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(cap, '+'), 'red');
      L.wire(L.T(vm, '−'), L.T(cap, '−'), 'black');
      L.note('SPDT: A = şarj (pil), B = deşarj (GND).', 0, 7);
      return L.c;
    },
    setupText: 'Çift yönlü anahtar (SPDT) **A**’da kondansatörü pile, **B**’de GND’ye bağlar. **R = 10 kΩ, C = 470 µF**. Voltmetre kondansatörün uçlarında. Başlangıçta anahtar B’de (kondansatör boş).',
    steps: [
      { kind: 'calc', text: 'Zaman sabiti τ = R·C kaç saniye?', unit: 's', answer: 4.7, tol: 0.01, why: '10 000 Ω × 0,000470 F = 4,7 s.' },
      { text: 'Anahtarı **A** konumuna getir (iki kez tıkla) ve kondansatörün **%63**’e (≈ 5,7 V) dolmasını bekle.', hint: 'Simülasyon zamanını (sağ üst) izle: yaklaşık 4,7 s sürer.', check: (x) => V(x, first(x, 'voltmeter')) > 5.6, why: 'Bir τ sonra gerilim kaynağın %63’üne ulaştı. Başlangıçta hızlı doldu, sonra yavaşlıyor.' },
      { kind: 'predict', text: 'Kondansatör hiç **tam** 9 V’a ulaşır mı?', options: ['Evet, 2τ’da tam dolar', 'Pratikte 5τ’da (%99) dolu sayılır; matematiksel olarak hep yaklaşır', 'Hayır, %63’te durur'], answer: 1, why: 'Dolum hızı kalan farka orantılıdır; fark küçüldükçe yavaşlar. 5τ ≈ 23,5 s sonra %99 dolu kabul edilir.' },
      { kind: 'measure', text: '8 V’u geçtikten sonra voltmetredeki değeri oku ve yaz.', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), notReady: 'Önce kondansatörün dolmasını bekle.', tol: 0.04, why: 'Gerilim 9 V’a asimptotik olarak yaklaşıyor.' },
      { text: 'Anahtarı **B**’ye çevirip kondansatörü **1 V’un altına** boşalt.', check: (x) => first(x, 'spdt')?.props.toB && V(x, first(x, 'voltmeter')) < 1, why: 'Deşarj da aynı τ ile üstel olur: 1τ’da %37’ye iner. Yük direnç üzerinden ısıya dönüştü.' },
      { kind: 'predict', text: 'Direnci **20 kΩ** yaparsak dolum süresi?', options: ['Yarıya iner', 'İki katına çıkar', 'Değişmez'], answer: 1, why: 'τ = R·C: R iki katı → τ = 9,4 s. Büyük R akımı sınırlar, kondansatör daha yavaş dolar.' },
    ],
    quiz: [
      { q: 'R = 1 kΩ, C = 100 µF. τ = ?', options: ['0,1 s', '1 s', '10 s', '0,01 s'], answer: 0, explain: '1000 × 0,0001 = 0,1 s.' },
      { q: 'Bir τ sonra kondansatör yüzde kaç dolar?', options: ['%37', '%50', '%63', '%100'], answer: 2, explain: '1 − e⁻¹ ≈ 0,632.' },
      { q: 'Elektrolitik kondansatör ters bağlanırsa?', options: ['Kapasite artar', 'Normal çalışır', 'Isınıp patlayabilir', 'Diyot olur'], answer: 2, explain: 'Elektrolitik kondansatörler kutupludur; ters gerilim yalıtkan katmanı bozar.' },
      { q: '1000 µF, 10 V’ta kaç joule depolar?', options: ['0,05 J', '0,5 J', '5 J', '0,01 J'], answer: 0, explain: 'E = ½ × 0,001 × 10² = 0,05 J.' },
    ],
    summary: ['Kondansatör yük depolar: **Q = C·V**, enerji **½·C·V²**.', '**τ = R·C**: 1τ’da %63, 5τ’da %99 dolar.', 'Şarj ve deşarj üsteldir.', 'Elektrolitikler kutupludur; dayanma gerilimine dikkat.'],
    further: 'Kondansatörü süperkapasitörle (1 F) değiştir ve R’yi 10 Ω yap: τ = 10 s. Sonra deşarj yoluna bir LED + direnç koyup kondansatörün LED’i ne kadar yaktığını izle.',
  },

  // ------------------------------------------------------------------ 3.5
  {
    id: 'l3-bobin',
    level: 3,
    title: '3.5 Bobin ve endüktans',
    tagline: 'Akımın değişmesine direnen parça',
    duration: '20 dk',
    parts: ['Güç kaynağı', 'Anahtar', 'Direnç', 'Bobin', 'Ampermetre'],
    goals: ['Bobinin akım değişimine karşı koyduğunu görmek', 'RL zaman sabitini τ = L/R hesaplamak', 'Bobinin manyetik alanda enerji depoladığını anlamak'],
    theory: [
      { h: 'Manyetik alan ve indüksiyon' },
      { p: 'Telden geçen akım çevresinde **manyetik alan** oluşturur. Tel sarılarak bobin yapılırsa alan güçlenir. Akım değişince alan da değişir ve bu değişim bobinde, değişime **karşı koyan** bir gerilim indükler (Lenz yasası).' },
      { formula: 'V_L = L · dI/dt        E = ½ · L · I²', where: 'L: endüktans, birimi henry (H) · dI/dt: akımın değişim hızı' },
      { p: 'Sonuç: bobin akımın **ani** değişmesine izin vermez. Anahtar kapanınca akım sıfırdan başlayıp üstel olarak artar; kondansatördeki gerilimin davranışına çok benzer.' },
      { formula: 'I(t) = (V/R) · (1 − e^(−t/τ))        τ = L / R', where: 'R: devrenin toplam direnci (bobinin kendi sargı direnci dahil).' },
      { fig: plot({ series: [{ fn: (t) => 454 * (1 - Math.exp(-t / 0.91)), label: 'akım' }], x0: 0, x1: 5, y0: 0, y1: 500, xlabel: 'Zaman (s)', ylabel: 'Akım (mA)', vlines: [{ x: 0.91, label: 'τ' }] }), caption: '5 V, 10 Ω + 1 Ω sargı, 10 H → τ ≈ 0,91 s.' },
      { table: { head: ['', 'Kondansatör', 'Bobin'], rows: [['Depoladığı enerji', 'Elektrik alanında', 'Manyetik alanda'], ['Ani değişmesine izin vermediği', 'Gerilim', 'Akım'], ['Zaman sabiti', 'τ = R·C', 'τ = L/R'], ['DC’de (uzun sürede)', 'Açık devre', 'Kısa devre (yalnız tel direnci)']] } },
      { box: 'warn', text: 'Bobinden geçen akım aniden kesilirse dI/dt çok büyür ve **yüzlerce volt**luk bir darbe oluşur. Röle ve motorları transistörle sürerken bu darbeyi söndürmek için **serbest geçiş diyotu** kullanılır (Seviye 4).' },
      { box: 'life', text: 'Trafolar, motorlar, hoparlörler, kablosuz şarj ve anahtarlamalı güç kaynakları bobinin manyetik özelliklerini kullanır.' },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5, internalR: 0.01 }, -8, 0, 1);
      const s = L.add('switch', { closed: false }, -3, -4);
      const r = L.add('resistor', { resistance: 10, ratedPower: 5 }, 2, -4);
      const ind = L.add('inductor', { inductance: 10000, resistance: 1 }, 6, 0, 1);
      const am = L.add('ammeter', {}, 0, 4, 2);
      L.wire(L.T(ps, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ind, 0), 'yellow');
      L.wire(L.T(ind, 1), L.T(am, '+'), 'yellow');
      L.wire(L.T(am, '−'), L.T(ps, '−'), 'black');
      return L.c;
    },
    setupText: '5 V → anahtar → **10 Ω** → **10 H** bobin (sargı direnci 1 Ω) → ampermetre. Anahtar açık.',
    steps: [
      { kind: 'calc', text: 'Uzun süre sonra akım kaç **mA** olur? (Bobin DC’de yalnızca sargı direnci gibidir.)', unit: 'mA', answer: (5 / 11) * 1000, tol: 0.02, why: 'I = 5 / (10 + 1) ≈ 455 mA.' },
      { kind: 'calc', text: 'Zaman sabiti τ = L/R kaç saniye?', unit: 's', answer: 10 / 11, tol: 0.03, why: '10 H / 11 Ω ≈ 0,91 s.' },
      { text: 'Anahtarı kapat ve ampermetreyi izle: akım bir anda değil, **yavaş yavaş** artmalı. Akım 400 mA’i geçene kadar bekle.', check: (x) => I(x, first(x, 'ammeter')) > 0.4, why: 'Bobin akım değişimine karşı koyan bir gerilim üretti; akım ~2τ sonra son değerin %86’sına ulaştı.' },
      { kind: 'measure', text: 'Akım oturduktan sonra ampermetredeki değeri yaz (mA).', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.03, why: 'Kararlı durumda bobin “tel” gibidir: akımı yalnızca dirençler belirler.' },
      { kind: 'predict', text: 'Endüktansı **1 H**’e düşürürsek akım ne kadar sürede oturur?', options: ['10 kat daha hızlı', '10 kat daha yavaş', 'Aynı sürede'], answer: 0, why: 'τ = L/R; L onda birine inerse τ ≈ 0,09 s olur.' },
    ],
    quiz: [
      { q: 'Bobin neyin ani değişmesine izin vermez?', options: ['Gerilim', 'Akım', 'Direnç', 'Frekans'], answer: 1, explain: 'V = L·dI/dt: ani akım değişimi sonsuz gerilim gerektirirdi.' },
      { q: 'L = 2 H, R = 100 Ω. τ = ?', options: ['200 s', '0,02 s', '50 s', '2 s'], answer: 1, explain: 'τ = L/R = 2/100 = 0,02 s.' },
      { q: 'Bobin akımı aniden kesilirse ne olur?', options: ['Hiçbir şey', 'Yüksek gerilim darbesi oluşur', 'Akım iki katına çıkar', 'Bobin soğur'], answer: 1, explain: 'dI/dt çok büyür; yüksek gerilim darbesi parçalara zarar verebilir.' },
    ],
    summary: ['Bobin manyetik alanda enerji depolar: **E = ½·L·I²**.', 'Akımın ani değişmesine karşı koyar: **V = L·dI/dt**.', 'RL devresinde **τ = L/R**; DC’de bobin tel gibidir.', 'Akım kesilince oluşan darbe için serbest geçiş diyotu kullanılır.'],
  },

  // ------------------------------------------------------------------ 3.6
  {
    id: 'l3-sensor',
    level: 3,
    title: '3.6 Sensörler: ışık ve sıcaklığı gerilime çevirmek',
    tagline: 'LDR, NTC ve LM35',
    duration: '25 dk',
    parts: ['LDR', 'NTC', 'LM35', 'Dirençler', 'Voltmetre'],
    goals: ['Direnci değişen sensörleri gerilim bölücüyle okumak', 'LDR ve NTC’nin davranışını karşılaştırmak', 'LM35’in doğrudan gerilim çıkışını yorumlamak'],
    theory: [
      { h: 'Değişken dirençli sensörler' },
      { p: 'Pek çok sensör bir fiziksel büyüklüğü **dirence** çevirir. Mikrodenetleyiciler direnç ölçemez ama gerilim ölçebilir; bu yüzden sensör bir **gerilim bölücünün** parçası yapılır (Ders 2.4).' },
      { table: { head: ['Sensör', 'Ölçtüğü', 'Davranış'], rows: [['**LDR** (foto direnç)', 'Işık', 'Aydınlıkta ~yüz Ω, karanlıkta ~MΩ'], ['**NTC termistör**', 'Sıcaklık', 'Isındıkça direnci **düşer** (25 °C’ta 10 kΩ)'], ['Potansiyometre', 'Konum/açı', 'Orta uç konuma göre'], ['**Fototransistör**', 'Işık (hızlı)', 'Işıkla akım geçirir']] } },
      { fig: plot({ series: [{ fn: (lx) => Math.min(1000, 10 * Math.pow(Math.max(lx, 0.5) / 10, -0.8)), label: 'LDR direnci (kΩ)' }], x0: 1, x1: 1000, y0: 0, y1: 100, xlabel: 'Işık (lüks)', ylabel: 'Direnç (kΩ)' }), caption: 'LDR direnci ışık arttıkça hızla düşer.' },
      { formula: 'V_çıkış = V · R_alt / (R_üst + R_alt)', where: 'Sensör alttaysa: sensör direnci artınca çıkış artar.' },
      { h: 'Aktif sensör: LM35' },
      { p: 'LM35 kendi içinde yükselteç barındıran bir entegredir; besleme verildiğinde çıkışından doğrudan sıcaklıkla orantılı gerilim verir: **10 mV/°C**. Bölücüye gerek kalmaz ve doğrusaldır.' },
      { formula: 'V_out = 0,01 · T(°C)', where: '25 °C → 0,25 V · 100 °C → 1,00 V' },
      { box: 'life', text: 'Sokak lambaları LDR ile karanlıkta yanar; termostatlar ve 3B yazıcılar NTC ile sıcaklık ölçer; telefonların ekran parlaklığı ışık sensörüne göre ayarlanır.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 5, internalR: 0 }, -10, 0, 1);
      const r1 = L.add('resistor', { resistance: 10000 }, -5, -4);
      const ldr = L.add('ldr', { lux: 300 }, -1, 0, 1);
      const vm1 = L.add('voltmeter', {}, 2, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(ldr, 0), 'yellow');
      L.wire(L.T(ldr, 1), L.T(b, '−'), 'black');
      L.wire(L.T(vm1, '+'), L.T(ldr, 0), 'yellow');
      L.wire(L.T(vm1, '−'), L.T(ldr, 1), 'black');
      const lm = L.add('lm35', { temperature: 25 }, 7, -4);
      const vm2 = L.add('voltmeter', {}, 8, 3, 1);
      L.wire(L.T(b, '+'), L.T(lm, '+Vs'), 'red');
      L.wire(L.T(lm, 'GND'), L.T(b, '−'), 'black');
      L.wire(L.T(vm2, '+'), L.T(lm, 'Vout'), 'green');
      L.wire(L.T(vm2, '−'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: 'Solda: 5 V → **10 kΩ** → **LDR** → GND bölücüsü, voltmetre LDR üzerinde. Sağda: **LM35** sıcaklık sensörü ve çıkışında bir voltmetre.',
    steps: [
      { text: 'LDR’yi seç ve ortam ışığını **10 lx**’un altına indir (karanlık oda). LDR’nin voltmetresi **2,5 V ya da üstüne** çıkmalı.', check: (x) => first(x, 'ldr')?.props.lux <= 10 && V(x, comps(x, 'voltmeter')[0]) > 2.4, why: 'Karanlıkta LDR’nin direnci büyüdü; bölücüde alt kol büyüyünce çıkış gerilimi arttı.' },
      { text: 'Şimdi ışığı **1000 lx**’un üstüne çıkar (güneşli oda). Gerilim **0,5 V’un altına** düşmeli.', check: (x) => first(x, 'ldr')?.props.lux >= 1000 && V(x, comps(x, 'voltmeter')[0]) < 0.5, why: 'Aydınlıkta LDR’nin direnci birkaç yüz ohma indi; gerilim neredeyse sıfıra düştü. Bir mikrodenetleyici bu gerilimi okuyarak “gece mi gündüz mü” karar verebilir.' },
      { kind: 'calc', text: 'LDR **10 kΩ** iken bölücünün çıkışı kaç V olur?', unit: 'V', answer: 2.5, tol: 0.01, why: 'Eşit dirençler: 5 × 10 / 20 = 2,5 V.' },
      { text: 'LM35’i seç ve sıcaklığı **37 °C** yap (vücut sıcaklığı).', check: (x) => first(x, 'lm35')?.props.temperature === 37, why: 'Sensörün çıkışı sıcaklığı izliyor.' },
      { kind: 'measure', text: 'LM35’in çıkış gerilimini (sağdaki voltmetre) yaz.', unit: 'V', answer: (x) => V(x, comps(x, 'voltmeter')[1]), why: '37 °C × 10 mV/°C = 0,37 V. Çıkış doğrusal olduğu için okuması çok kolaydır.' },
      { kind: 'calc', text: 'LM35 **0,82 V** veriyorsa sıcaklık kaç °C?', unit: '°C', answer: 82, tol: 0.01, why: '0,82 V / 0,01 V/°C = 82 °C.' },
    ],
    quiz: [
      { q: 'NTC termistör ısındıkça direnci…', options: ['Artar', 'Azalır', 'Değişmez', 'Sonsuz olur'], answer: 1, explain: 'NTC = Negatif Sıcaklık Katsayısı: sıcaklık artınca direnç azalır.' },
      { q: 'Sensör neden gerilim bölücüye konur?', options: ['Daha az akım için', 'Direnç değişimini ölçülebilir bir gerilime çevirmek için', 'Sensörü soğutmak için', 'Gerek yoktur'], answer: 1, explain: 'Mikrodenetleyicinin analog girişi gerilim ölçer; bölücü direnci gerilime çevirir.' },
      { q: 'LM35 çıkışı 0,25 V. Sıcaklık?', options: ['2,5 °C', '25 °C', '250 °C', '0,25 °C'], answer: 1, explain: '0,25 / 0,01 = 25 °C.' },
    ],
    summary: ['LDR ışıkla, NTC sıcaklıkla direnç değiştirir.', 'Dirençsel sensörler **gerilim bölücü** ile okunur.', 'LM35 doğrudan **10 mV/°C** çıkış verir.', 'Bu gerilimler Arduino’nun analog girişine bağlanabilir (Seviye 6).'],
  },

  // ------------------------------------------------------------------ 3.7
  {
    id: 'l3-anahtar',
    level: 3,
    title: '3.7 Anahtar çeşitleri ve merdiven otomatiği',
    tagline: 'SPDT, reed, eğim anahtarı',
    duration: '20 dk',
    parts: ['2 × SPDT anahtar', 'Reed anahtar', 'Eğim anahtarı', 'Ampul', 'Buzzer'],
    goals: ['SPST, SPDT anahtar türlerini ayırt etmek', 'İki yerden kontrol edilen lamba devresini (merdiven otomatiği) anlamak', 'Manyetik ve eğim anahtarlarını tanımak'],
    theory: [
      { h: 'Anahtarların dili' },
      { table: { head: ['Kısaltma', 'Anlamı', 'Örnek'], rows: [['SPST', 'Tek kutup, tek konum: aç / kapa', 'Basit anahtar, buton'], ['**SPDT**', 'Tek kutup, **iki konum**: ortak uç A’ya ya da B’ye', 'Merdiven/vavien anahtarı'], ['DPDT', 'İki kutup, iki konum', 'Motor yön değiştirme'], ['NO / NC', 'Normalde açık / normalde kapalı', 'Röle kontakları, kapı sensörü']] } },
      { h: 'İki yerden kontrol (vavien)' },
      { p: 'Merdivenin altından yakılıp üstünden söndürülen lamba **iki SPDT anahtarla** yapılır. Anahtarların A uçları birbirine, B uçları birbirine bağlanır; bir anahtarın ortak ucu kaynağa, diğerininki lambaya gider. İki anahtar **aynı** konumdaysa yol tamamlanır; hangisi değiştirilirse değiştirilsin durum tersine döner.' },
      { fig: sketch(`${sym.battery(30, 90, '9 V')}${sym.wire([[30, 65], [30, 40], [80, 40]])}${sym.dot(80, 40)}${sym.text(80, 30, 'S1', 'sk-t')}<path class="sk-s" d="M80 40 L130 25"/>${sym.dot(135, 25)}${sym.dot(135, 55)}${sym.wire([[135, 25], [225, 25]])}${sym.wire([[135, 55], [225, 55]])}${sym.dot(225, 25)}${sym.dot(225, 55)}<path class="sk-s" d="M280 40 L230 25"/>${sym.dot(280, 40)}${sym.text(280, 30, 'S2', 'sk-t')}${sym.wire([[280, 40], [320, 40], [320, 75]])}${sym.lamp(320, 90, '')}${sym.wire([[320, 102], [320, 150], [30, 150], [30, 115]])}${sym.text(180, 20, 'A hattı', 'sk-t')}${sym.text(180, 70, 'B hattı', 'sk-t')}`, 360, 165), caption: 'İki SPDT ile vavien devresi.' },
      { h: 'Akıllı anahtarlar' },
      { list: ['**Reed anahtar:** cam tüpteki iki dil, **mıknatıs** yaklaşınca birleşir. Kapı/pencere alarmı, bisiklet hız sensörü.', '**Eğim (tilt) anahtarı:** içindeki bilye dik konumda kontakları birleştirir, eğilince açar. Devrilme alarmı.', '**DIP anahtar:** devre kartında ayar seçmek için küçük anahtar grubu.', '**Röle:** bir bobinle çekilen, elektrikle kumanda edilen anahtar.'] },
      { box: 'life', text: 'Bir alarmda reed anahtar kapıya, mıknatıs kasaya takılır. Kapı açılınca mıknatıs uzaklaşır, kontak açılır ve alarm devresi bunu algılar.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -11, 0, 1);
      const s1 = L.add('spdt', { toB: true }, -6, -4);
      const s2 = L.add('spdt', { toB: false }, 2, -4);
      const lamp = L.add('lamp', { resistance: 30, ratedPower: 5 }, 7, 0, 1);
      L.wire(L.T(b, '+'), L.T(s1, 'COM'), 'red');
      L.wire(L.T(s1, 'A'), L.T(s2, 'A'), 'yellow');
      L.wire(L.T(s1, 'B'), L.T(s2, 'B'), 'blue');
      L.wire(L.T(s2, 'COM'), L.T(lamp, 0), 'red');
      L.wire(L.T(lamp, 1), L.T(b, '−'), 'black');
      const b2 = L.add('battery', { voltage: 5, internalR: 0 }, -9, 9, 1);
      const reed = L.add('reed', { magnet: false }, -4, 6);
      const tilt = L.add('tilt', { tilted: false }, 1, 6);
      const bz = L.add('buzzer', {}, 5, 9, 1);
      L.wire(L.T(b2, '+'), L.T(reed, 0), 'red');
      L.wire(L.T(reed, 1), L.T(tilt, 0), 'yellow');
      L.wire(L.T(tilt, 1), L.T(bz, '+'), 'yellow');
      L.wire(L.T(bz, '−'), L.T(b2, '−'), 'black');
      return L.c;
    },
    setupText: 'Üstte iki **SPDT** ile vavien (merdiven) devresi, ampul şu an sönük. Altta 5 V → **reed anahtar** → **eğim anahtarı** → buzzer.',
    steps: [
      { text: 'Anahtarlardan **birini** değiştirerek ampulü yak.', check: (x) => I(x, first(x, 'lamp')) > 0.1, why: 'İki anahtar aynı hatta (A–A ya da B–B) geldi, yol tamamlandı.' },
      { text: 'Şimdi **diğer** anahtarı değiştirerek ampulü söndür.', check: (x) => I(x, first(x, 'lamp')) < 1e-4 && (comps(x, 'spdt')[0].props.toB !== comps(x, 'spdt')[1].props.toB), why: 'Hangi anahtarı değiştirirsen değiştir durum tersine döner: merdivenin iki ucundan aynı lambayı kontrol edebilirsin.' },
      { kind: 'predict', text: 'Reed anahtar hangi durumda devreyi kapatır?', options: ['Mıknatıs yaklaşınca', 'Isınınca', 'Işık gelince'], answer: 0, why: 'Reed’in dilleri manyetik malzemedendir; mıknatıs onları birbirine çeker.' },
      { text: 'Reed anahtarı seçip **mıknatısı yaklaştır**. Buzzer ötmeli.', check: (x) => !!rep(x, first(x, 'buzzer'))?.sounding, why: 'Reed kapandı; eğim anahtarı dik konumda zaten kapalı, buzzer gerilim aldı.' },
      { text: 'Eğim anahtarını **devir** (eğ). Buzzer susmalı.', check: (x) => first(x, 'tilt')?.props.tilted && !rep(x, first(x, 'buzzer'))?.sounding, why: 'Bilye kaydı, kontak açıldı. Seri bağlı iki anahtar bir **VE (AND)** koşulu oluşturur: buzzer ancak ikisi de kapalıyken öter.' },
    ],
    quiz: [
      { q: 'SPDT anahtarın kaç ucu vardır?', options: ['2', '3', '4', '6'], answer: 1, explain: 'Ortak (COM) uç ile iki seçenek ucu: A ve B.' },
      { q: 'Vavien devresinde lamba ne zaman yanar?', options: ['İki anahtar farklı konumdayken', 'İki anahtar aynı hattayken', 'Her zaman', 'Hiçbir zaman'], answer: 1, explain: 'Yol, iki anahtar da aynı hattı (A ya da B) seçtiğinde tamamlanır.' },
      { q: 'Seri bağlı iki anahtar hangi mantık işlemini yapar?', options: ['VEYA', 'VE', 'DEĞİL', 'XOR'], answer: 1, explain: 'Akım ancak ikisi de kapalıyken geçer: VE (AND). Paralel bağlansaydı VEYA olurdu.' },
    ],
    summary: ['SPDT: ortak uç iki konumdan birine bağlanır.', 'İki SPDT ile bir lamba iki yerden kontrol edilir (vavien).', 'Reed manyetik alanla, eğim anahtarı konumla çalışır.', 'Seri anahtarlar VE, paralel anahtarlar VEYA işlevi görür.'],
  },
];

void meter;
