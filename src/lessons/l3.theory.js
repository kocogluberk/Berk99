// Seviye 3 konu anlatımı: ders açılınca yüklenir (başlangıç paketini küçük tutar).
// Ders iskeleti (adımlar, sınav, kurulum) l3.js içindedir.
import { plot, sketch, sym, ARROW_DEF, loopSketch } from './kit.js';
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

const WIRE_R = 1e-3;

// 3.1 breadboard
const BB = { V: 9, R: 470, vfG: LED_COLORS.green.vf };

const BB_IG = (BB.V - BB.vfG) / BB.R;

 // A
const BB_WIRE_UV = 2 * BB_IG * WIRE_R * 1e6;

 // iki kablodaki toplam düşüm, µV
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

const D_DEC = vD(0.01) - vD(0.001);

 // akım 10 katına çıkınca gerilim artışı (V)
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

const LED_DEC = LED_NVT * Math.LN10;

 // akım 10 katına çıkınca gerilim artışı
const LED_D2X = LED_NVT * Math.LN2;

 // akım 2 katına çıkınca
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

// 3.4 kondansatör
const C4 = { V: 9, R: 10000, C: 470e-6 };

const C4_TAU = C4.R * C4.C;

const C4_E = 0.5 * C4.C * C4.V ** 2;

const C4_Q = C4.C * C4.V;

const C4_I0 = C4.V / C4.R;

const C4_T8 = C4_TAU * Math.log(C4.V / (C4.V - 8));

const C4_VM = 10e6 * C4.C;

 // voltmetrenin 10 MΩ iç direnciyle boşalma zaman sabiti
const FL = { C: 100e-6, V: 300 };

const FL_E = 0.5 * FL.C * FL.V ** 2;

const C2 = { R: 22000, C: 100e-6, V: 5, t: 2 };

const C2_TAU = C2.R * C2.C;

const C2_VT = C2.V * (1 - Math.exp(-C2.t / C2_TAU));

// 3.5 bobin
const L5 = { V: 5, L: 10, R: 10, Rw: 1 };

const L5_TAU = L5.L / (L5.R + L5.Rw);

const L5_DIDT = L5.V / L5.L;

 // A/s, t = 0 anında
const L5_I10 = L5_DIDT * 0.01;

 // 10 ms sonra yaklaşık akım (A)
const LB = { L: 0.1, R: 47 };

const LB_TAU = LB.L / LB.R;

const L5B = { R: 22 };

const L5B_RT = L5B.R + L5.Rw;

const L5B_I = L5.V / L5B_RT;

const L5B_TAU = L5.L / L5B_RT;

const L5B_E = 0.5 * L5.L * L5B_I ** 2;

const coil = (x, y, label = '') => `<path class="sk-s" d="M${x - 25} ${y} H${x - 20} a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 a5 5 0 0 1 10 0 H${x + 25}"/>${label ? sym.text(x, y - 12, label) : ''}`;

function rlFig() {
  let s = sym.battery(40, 87, `${L5.V} V`);
  s += sym.wire([[40, 62], [40, 35], [85, 35]]);
  s += sym.switch(110, 35, 'S');
  s += sym.wire([[135, 35], [165, 35]]);
  s += sym.resistor(190, 35, `${L5.R} Ω`);
  s += sym.wire([[215, 35], [245, 35]]);
  s += coil(270, 35, `L, sargı ${L5.Rw} Ω`);
  s += sym.wire([[295, 35], [320, 35], [320, 140], [40, 140], [40, 112]]);
  return sketch(s, 380, 160);
}

// 3.6 sensörler (simülatördeki LDR ve NTC modelleri)
const S6 = { V: 5, Rtop: 10000 };

const divOut = (r) => (S6.V * r) / (S6.Rtop + r);

const ohmTxt = (r) => (r >= 1000 ? `${fmt(r / 1000, 1)} kΩ` : `${fmt(r, 0)} Ω`);

const S1_LX = 100;

const S1_R = ldrR(S1_LX);

const S1_V = divOut(S1_R);

const S2_T = 50;

const S2_R = ntcR(S2_T);

const S2_V = divOut(S2_R);

const S3 = { T0: 25, T1: 31 };

const S3_DV = (S3.T1 - S3.T0) * 10;

 // mV
function divFig() {
  let s = ARROW_DEF + sym.battery(40, 90, `${S6.V} V`);
  s += sym.wire([[40, 65], [40, 20], [180, 20], [180, 35]]);
  s += sym.resistor(180, 60, '10 kΩ', true);
  s += sym.wire([[180, 85], [180, 100]]);
  s += sym.resistor(180, 125, 'LDR', true);
  s += sym.arrow(130, 100, 166, 116) + sym.arrow(130, 120, 166, 134);
  s += sym.wire([[180, 150], [180, 165], [40, 165], [40, 115]]);
  s += sym.dot(180, 92) + sym.wire([[180, 92], [260, 92]]) + sym.dot(260, 92);
  s += sym.text(266, 96, 'V_çıkış', 'sk-t', 'start');
  return sketch(s, 380, 175);
}

// 3.7 anahtarlar
const A7 = { V: 9, Rl: 30, Prated: 5 };

const A7_I = A7.V / A7.Rl;

const A7_P = A7.V ** 2 / A7.Rl;

const A7B = { V: 5, Rbz: 200, n: 6 };

 // 2 anahtar + 4 kablo, her biri 1 mΩ
const A7B_I = A7B.V / A7B.Rbz;

const A7B_DROP = A7B_I * A7B.n * WIRE_R * 1e6;

 // µV
// üç yerden kontrol: iki SPDT + ortada bir çapraz (DPDT) anahtar; her anahtar lambayı tersine çevirir
const A7_STATES = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [k & 1, (k >> 1) & 1, (k >> 2) & 1]);

const A7_ON = A7_STATES.filter(([a, b, c]) => (a ^ b ^ c) === 0).length;

function andFig() {
  let s = sym.battery(40, 87, `${A7B.V} V`);
  s += sym.wire([[40, 62], [40, 35], [75, 35]]);
  s += sym.switch(100, 35, 'Reed');
  s += sym.wire([[125, 35], [165, 35]]);
  s += sym.switch(190, 35, 'Eğim');
  s += sym.wire([[215, 35], [265, 35]]);
  s += sym.box(285, 35, 40, 22, 'BZ');
  s += sym.wire([[305, 35], [330, 35], [330, 140], [40, 140], [40, 112]]);
  return sketch(s, 380, 155);
}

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

export const THEORY = {
  'l3-breadboard': [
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
      { p: 'Şemadan tahtaya geçerken şu sırayı izlemek hataları büyük ölçüde önler:' },
      { steps: ['Şemadaki her düğüme bir numara ya da renk ver (+, −, düğüm 1, düğüm 2…).', 'Her düğüme tahtada bir sütun ayır; + ve − için rayları kullan.', 'Her parçanın iki bacağını, bağlı olduğu iki düğümün sütunlarına tak.', 'Enerjiyi vermeden önce akımın yolunu parmağınla + raydan − raya kadar izle.'] },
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
  'l3-diyot': [
      { h: 'Neden önemli?' },
      { p: 'Birçok cihazın pilini ters taktığında cihaz bozulmaz, yalnızca çalışmaz. Bunu çoğu zaman tek bir koruma diyotu sağlar. Telefon şarj adaptörü prizdeki alternatif akımı doğru akıma çevirirken de diyot kullanır. Diyot, akımın **yönüne** göre davranışını değiştiren ilk parçadır; transistörün ve entegrelerin temelinde de aynı eklem vardır.' },
      { h: 'P-N eklemi' },
      { p: 'Diyot, iki farklı katkılanmış silisyum katmanından (P ve N) oluşur. Birleşim yerinde (eklem) bir **potansiyel engel** vardır. Anot (+) katoda göre yaklaşık **0,6–0,7 V** daha yüksek olunca engel aşılır ve akım akar. Ters yönde ise (katot daha yüksek) neredeyse hiç akım akmaz.' },
      { p: '**Katkılama**, saf silisyuma çok az başka element eklemektir: N tipi fazladan serbest elektron, P tipi elektron eksikliği (**boşluk**) taşır. Eklemde elektronlar boşluklarla birleşir ve ortada yük taşıyıcısı kalmayan ince bir **tükenme bölgesi** oluşur. Bu bölge yalıtkandır. İleri yönde uygulanan gerilim bölgeyi daraltıp ortadan kaldırınca akım başlar; ters yöndeki gerilim bölgeyi genişletir, yol iyice kapanır.' },
      { p: 'Boşluğu bir sinemadaki boş koltuk gibi düşün: bir izleyici (elektron) yandaki boş koltuğa geçince boş koltuk ters yöne kaymış olur. Boşluklar da böylece artı yük taşıyormuş gibi hareket eder.' },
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
      { box: 'mistake', text: 'Akım hesabında diyotu unutup I = V / R yazmak. İletimdeki diyot kaynağın gerilimini yaklaşık 0,7 V azaltır: önce kaynaktan diyot gerilimini çıkar, kalanı dirence böl. Kaynak gerilimi küçükse (ör. 3 V) bu fark sonucu belirgin biçimde değiştirir.' },
      { box: 'mistake', text: '“Diyot zaten 0,7 V düşürüyor, kaynağa doğrudan bağlarım” düşüncesi. Gerilimdeki küçük bir artış akımı katlarca büyütür; akımı daima direnç ya da yük sınırlamalı.' },
      { p: 'Simülatörün diyot modeli üstel eğriyi ve küçük ters sızıntıyı içerir. Gerçek 1N4007 ters yönde yaklaşık 1000 V’ta **kırılır** ve iletmeye başlar; simülatörde bu ters kırılma diyot için **modellenmez** (bu davranış için ayrı bir zener diyot parçası vardır). Diyotun ısınması ve sıcaklık arttıkça iletim geriliminin düşmesi de modellenmez; 1 A sınırını aşarsan simülatör yalnızca uyarı verir.' },
      { h: 'Toparlayalım' },
      { recap: ['P-N ekleminde yalıtkan bir tükenme bölgesi vardır; ileri gerilim onu ortadan kaldırınca akım başlar.', 'Diyot akımı yalnızca anottan katoda geçirir; bant katot tarafıdır.', `“0,7 V” bir yaklaşıklıktır: akım 10 katına çıkınca diyot gerilimi yalnızca ≈ ${fmt(D_DEC, 2)} V artar.`, 'Diyot akımı sınırlamaz; akımı seri direnç ya da yük belirler.', 'Ters yönde diyot kaynağın gerilimini tutar, akım pratikte sıfırdır.'] },
      { check: [{ q: 'Ters bağlı bir diyotun uçlarında 9 V ölçtün. Bu ne anlama gelir?', a: 'Diyot ters kutuplanmış ve iletmiyor; akım olmadığı için seri dirençte gerilim düşmez, kaynağın tamamı diyotun üzerindedir.' }, { q: '5 V, 1 kΩ ve iki seri silisyum diyot. Akım yaklaşık kaç mA?', a: '(5 − 2 · 0,7) / 1000 = 3,6 mA. Her diyot ayrı bir gerilim düşümü getirir.' }, { q: 'Diyot akımı 1 mA’den 100 mA’e çıkıyor. Diyot gerilimi kabaca ne kadar artar?', a: `İki onluk (100 kat): yaklaşık 2 · ${fmt(D_DEC * 1000, 0)} ≈ ${fmt(2 * D_DEC * 1000, 0)} mV.` }, { q: 'Pille çalışan bir cihazda koruma diyotu olarak neden Schottky seçilir?', a: 'İletim gerilimi daha küçüktür (~0,3 V); cihaza daha çok gerilim kalır ve diyotta daha az güç ısıya dönüşür.' }] },
    ],
  'l3-led': [
      { h: 'Neden önemli?' },
      { p: 'Şarj aletindeki küçük ışık, klavyedeki Caps Lock göstergesi, trafik lambaları ve evdeki ampullerin çoğu artık LED’dir. LED az enerjiyle çok ışık verir ve uzun ömürlüdür, ama tek bir şartla: akımı doğru ayarlanırsa. Bu derste o akımı ayarlayan direnci hesaplamayı öğreneceksin; bu hesap, ilerideki hemen her projede karşına çıkacak.' },
      { h: 'Işık yayan diyot' },
      { p: 'LED de bir diyottur ama eklemde elektronlar boşluklarla birleşirken enerjilerini **ışık** olarak verir. Işığın rengi yarı iletken malzemeye bağlıdır ve renk değiştikçe **ileri gerilim (Vf)** de değişir: mavi ışığın enerjisi kırmızıdan büyüktür, bu yüzden mavi LED daha yüksek gerilim ister.' },
      { p: '**İleri gerilim (Vf)**, LED iletip ışık verirken uçlarında düşen gerilimdir; akım değişse de yaklaşık sabit kalır. Renkle ilişkisini şöyle düşün: ışık küçük enerji paketleri (foton) hâlinde çıkar. Mavi paket kırmızıdan daha “ağır”dır; her elektronun bu paketi üretebilmesi için daha büyük bir gerilim basamağından inmesi gerekir.' },
      { table: { head: ['Renk', 'Vf (yaklaşık)', 'Tipik akım'], rows: [['Kırmızı', '1,8–2,0 V', '10–20 mA'], ['Sarı / turuncu', '2,0–2,1 V', '10–20 mA'], ['Yeşil', '2,0–2,4 V', '10–20 mA'], ['Mavi / beyaz', '2,9–3,3 V', '10–20 mA'], ['Kızılötesi (IR)', '1,2–1,4 V', '20–100 mA']] } },
      { h: 'Neden direnç şart?' },
      { p: 'LED’in eğrisi çok diktir: Vf’nin biraz üstünde akım çok hızlı artar. Bir pili doğrudan LED’e bağlamak, akımı yüzlerce mA’e çıkarır ve LED saniyeler içinde yanar. **Seri direnç akımı belirler.**' },
      { p: `Ne kadar dik? Simülatördeki LED modelinde akımı 20 mA’den 40 mA’e çıkarmak için gereken ek gerilim yalnızca ≈ ${fmt(LED_D2X * 1000, 0)} mV, akımı 10 katına çıkarmak için ≈ ${fmt(LED_DEC * 1000, 0)} mV. Pilin gerilimi Vf’den 1 V bile fazlaysa, direnç olmadan akım LED’in dayanabileceğinin çok üstüne çıkar.` },
      { p: '**Benzetme:** LED, belli bir yükseklikteki bir set gibidir: su (akım) ancak seviye setin üstüne çıkınca akar ve setin üstündeki küçük bir yükseliş bile akışı çok artırır. Direnç ise borudaki daralmadır; akışı o belirler. Benzetme şurada bozulur: gerçek bir set taşan suya zarar görmez, LED ise fazla akımda ısınıp kalıcı olarak bozulur.' },
      { fig: loopSketch([{ kind: 'resistor', label: 'R' }, { kind: 'led', label: 'LED' }], '9 V'), caption: 'Kaynak gerilimi direnç ve LED arasında paylaşılır: V_kaynak = V_R + V_f. LED gerilimi neredeyse sabit kaldığı için akımı V_R / R belirler.' },
      { formula: 'R = (V_kaynak − V_f) / I_LED', where: 'Hesaplanan değere en yakın **büyük** standart değeri seç (E12: 220, 270, 330, 390, 470…).' },
      { table: { head: ['Renk', `Vf (simülatör, 20 mA)`, `R (${fmt(LED_TAB.V, 1)} V, ${LED_TAB.I * 1000} mA)`, 'Standart'], rows: ['red', 'yellow', 'green', 'blue', 'white'].map((k) => { const c = LED_COLORS[k]; const r = (LED_TAB.V - c.vf) / LED_TAB.I; return [c.name, `${fmt(c.vf, 2)} V`, `${fmt(r, 0)} Ω`, `${stdUp(r)} Ω`]; }) } },
      { p: `Tablo ${fmt(LED_TAB.V, 1)} V’la çalışan kartlar (ESP32, Raspberry Pi Pico) içindir. Mavi ve beyaz LED’de dirence çok az gerilim kalıyor; bu durumda kaynak gerilimindeki küçük bir değişim akımı büyük oranda değiştirir. Kaynak Vf’ye ne kadar yakınsa akım o kadar kararsızdır.` },
      { box: 'example', text: '12 V adaptör, kırmızı LED (Vf = 1,9 V), 20 mA: R = (12 − 1,9) / 0,02 = 505 Ω → standart **560 Ω** (≈ 18 mA). Güç: 10,1 V × 0,018 A ≈ 0,18 W: ¼ W’ın altında ama yarım güç kuralına (Ders 2.6) göre ½ W direnç daha güvenli. Uygulamadaki 9 V’luk devrenin direncini aynı yolla sen hesaplayacaksın.' },
      { fig: plot({ series: [{ fn: (v) => Math.min(60, Math.max(0, (Math.exp((v - 1.9) / 0.052) - 0.0) * 20)), label: 'kırmızı' }, { fn: (v) => Math.min(60, Math.max(0, Math.exp((v - 3.0) / 0.052) * 20)), label: 'mavi', color: '#60a5fa' }], x0: 1, x1: 3.5, y0: 0, y1: 50, xlabel: 'LED gerilimi (V)', ylabel: 'Akım (mA)', hlines: [{ y: 20, label: '20 mA' }] }) },
      { box: 'tip', text: 'LED’in **uzun bacağı anottur (+)**. Gövdenin düz kenarı katot (−) tarafını gösterir.' },
      { calc: { title: 'LED direnci hesaplayıcı', inputs: [{ k: 'V', label: 'Kaynak', unit: 'V', v: 5 }, { k: 'f', label: 'Vf', unit: 'V', v: 2 }, { k: 'i', label: 'Akım', unit: 'mA', v: 15 }], out: (v) => { const R = (v.V - v.f) / (v.i / 1000); const E = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]; let std = null; for (let d = 1; d <= 1e5 && !std; d *= 10) for (const e of E) if (e * d >= R) { std = e * d; break; } return R <= 0 ? 'Kaynak gerilimi Vf’den büyük olmalı.' : `R = **${R.toFixed(0)} Ω** → standart: **${std} Ω** (${fmt(((v.V - v.f) / std) * 1000, 1)} mA)`; } } },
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
  'l3-kondansator': [
      { h: 'Neden önemli?' },
      { p: 'Fotoğraf makinesinin flaşı patlamadan önce duyduğun ince ıslık, flaş devresinin bir kondansatörü doldururken çıkardığı sestir: pil enerjiyi yavaşça kondansatöre aktarır, kondansatör de onu bir anda lambaya boşaltır. Arduino kartındaki küçük silindirler de kondansatördür; beslemedeki ani düşüşleri doldururlar. Gecikme, zamanlama ve filtreleme devrelerinin hepsi bu derste öğreneceğin RC şarjına dayanır.' },
      { h: 'Yapısı' },
      { p: 'Kondansatör, aralarında yalıtkan (dielektrik) bulunan iki iletken plakadır. Gerilim uygulanınca bir plakada + yük, diğerinde − yük birikir. Biriken yük gerilimle orantılıdır; orantı sabiti **kapasitedir (C)**, birimi **farad (F)**.' },
      { formula: 'Q = C · V        E = ½ · C · V²', where: 'Q: depolanan yük (C) · C: kapasite (F) · V: gerilim · E: depolanan enerji (J). Pratikte µF (10⁻⁶ F), nF, pF kullanılır.' },
      { p: '**Kapasite** neyi anlatır? Kondansatörü bir su kabı gibi düşün: gerilim kaptaki su seviyesi, yük ise içindeki su miktarıdır. Geniş tabanlı bir kap (büyük C), seviyeyi aynı miktar yükseltmek için çok daha fazla su alır. 1 F, 1 V gerilimde 1 coulomb yük tutan kondansatördür; bu çok büyük bir değerdir, bu yüzden günlük devrelerde mikrofarad görürsün.' },
      { box: 'mistake', text: '**C harfini karıştırmak.** Formüllerde eğik C kapasiteyi (farad), birimlerde dik C ise coulomb’u (yük birimi) gösterir. “Q = 4,2 mC” bir yüktür; “C = 470 µF” bir kapasitedir.' },
      { h: 'RC şarjı' },
      { p: 'Bir direnç üzerinden doldurulan kondansatörün gerilimi **üstel** artar: başta hızlı, sonra giderek yavaşlar. Hızı **zaman sabiti τ = R·C** belirler.' },
      { p: 'Neden yavaşlar? Dolum akımı direncin üzerindeki gerilimle belirlenir: I = (V − V_C) / R. Başta kondansatör boştur (V_C = 0), akım en büyüktür. Kondansatör doldukça V_C kaynağa yaklaşır, aradaki fark ve dolayısıyla akım küçülür; daha az akım daha yavaş dolum demektir. Kalan fark her τ süresinde yaklaşık üçte birine (%37’ye) iner.' },
      { p: '**Benzetme:** sabit seviyeli bir depodan ince bir hortumla bir kovayı doldurduğunu düşün. Seviyeler arasındaki fark azaldıkça akış yavaşlar; hortum ne kadar inceyse (büyük R) ve kova ne kadar genişse (büyük C) dolum o kadar uzun sürer. Benzetme şurada bozulur: kovaya su gerçekten girer, kondansatörde ise yük yalıtkanı geçmez: bir plakaya ne kadar yük gelirse öbür plakadan o kadar yük ayrılır.' },
      { fig: loopSketch([{ kind: 'resistor', label: `${C4.R / 1000} kΩ` }, { kind: 'cap', label: `${Math.round(C4.C * 1e6)} µF` }], `${C4.V} V`), caption: 'Uygulamadaki şarj yolu (anahtar A’da). Anahtar B’ye geçince direncin sol ucu pil yerine GND’ye bağlanır ve kondansatör aynı direnç üzerinden boşalır.' },
      { formula: 'V_C(t) = V · (1 − e^(−t/τ))        τ = R · C', where: '1τ’da %63, 3τ’da %95, 5τ’da %99 dolar. Deşarjda V_C = V₀ · e^(−t/τ).' },
      { table: { head: ['Süre', 'Şarjda dolan', 'Deşarjda kalan'], rows: [1, 2, 3, 4, 5].map((n) => [`${n}τ`, `%${fmt((1 - Math.exp(-n)) * 100, 1)}`, `%${fmt(Math.exp(-n) * 100, 1)}`]) } },
      { fig: plot({ series: [{ fn: (t) => 9 * (1 - Math.exp(-t / 4.7)), label: 'şarj' }, { fn: (t) => 9 * Math.exp(-t / 4.7), label: 'deşarj', color: '#f59e0b', dash: true }], x0: 0, x1: 25, y0: 0, y1: 9.5, xlabel: 'Zaman (s)', ylabel: 'V_C (V)', vlines: [{ x: 4.7, label: 'τ' }], hlines: [{ y: 9 * 0.632, label: '%63' }] }), caption: 'R = 10 kΩ, C = 470 µF ile şarj ve deşarj. τ çizgisinde V_C, kaynağın %63’üne ulaşır; τ = R·C’nin değerini uygulamanın ilk adımında sen hesaplayacaksın.' },
      { h: 'Nerelerde kullanılır?' },
      { list: ['**Filtreleme:** güç kaynaklarındaki dalgalanmayı yumuşatır.', '**Zamanlama:** 555 gibi devrelerde gecikme ve frekans üretir.', '**Enerji deposu:** kamera flaşı, süperkapasitörler.', '**Kuplaj:** DC’yi engelleyip AC sinyali geçirir.'] },
      { box: 'warn', text: 'Elektrolitik kondansatörler **kutupludur**: − ucu (gövdedeki şerit) her zaman eksi tarafa bağlanmalı. Ters bağlanırsa ya da dayanma gerilimi aşılırsa ısınıp patlar.' },
      { calc: { title: 'Zaman sabiti', inputs: [{ k: 'R', label: 'R', unit: 'kΩ', v: 10 }, { k: 'C', label: 'C', unit: 'µF', v: 470 }], out: (v) => { const t = v.R * 1000 * v.C * 1e-6; return `τ = **${fmt(t, 3)} s** · %99 dolma (5τ): ${fmt(5 * t, 2)} s`; } } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: uygulamadaki kondansatör ne kadar enerji tutar?', q: `Uygulamadaki ${Math.round(C4.C * 1e6)} µF’lık kondansatör ${C4.V} V’a tam dolduğunda kaç coulomb yük ve kaç joule enerji depolar? Bunu ${Math.round(FL.C * 1e6)} µF’lık, ${FL.V} V’a dolan bir flaş kondansatörüyle karşılaştır.`, steps: [`µF’ı farada çevir: ${Math.round(C4.C * 1e6)} µF = ${fmt(C4.C * 1e3, 2)} · 10⁻³ F.`, `Q = C · V = ${fmt(C4.C * 1e3, 2)} · 10⁻³ · ${C4.V} ≈ ${fmt(C4_Q * 1000, 2)} mC.`, `E = ½ · C · V² = ½ · ${fmt(C4.C * 1e3, 2)} · 10⁻³ · ${C4.V ** 2} ≈ ${fmt(C4_E * 1000, 1)} mJ.`, `Flaş: E = ½ · ${fmt(FL.C * 1e3, 1)} · 10⁻³ · ${FL.V}² = ${fmt(FL_E, 1)} J.`], result: `Uygulamadaki kondansatör ≈ ${fmt(C4_E * 1000, 1)} mJ tutar. Flaş kondansatörü daha küçük olduğu halde yaklaşık ${Math.round(FL_E / C4_E)} kat fazla enerji depolar, çünkü enerji gerilimin **karesiyle** büyür.`, verify: [C4_E * 1000, 19.0, 0.01] } },
      { example: { title: 'Örnek 2: belli bir anda gerilim kaç volt?', q: `${C2.R / 1000} kΩ ve ${Math.round(C2.C * 1e6)} µF’lık boş bir kondansatör, ${C2.V} V’a bağlanıyor. ${C2.t} saniye sonra kondansatörün gerilimi kaç volt olur?`, steps: [`τ = R · C = ${C2.R} · ${fmt(C2.C * 1e6, 0)} · 10⁻⁶ = ${fmt(C2_TAU, 1)} s.`, `t / τ = ${C2.t} / ${fmt(C2_TAU, 1)} ≈ ${fmt(C2.t / C2_TAU, 2)}; e^(−${fmt(C2.t / C2_TAU, 2)}) ≈ ${fmt(Math.exp(-C2.t / C2_TAU), 3)}.`, `V_C = ${C2.V} · (1 − ${fmt(Math.exp(-C2.t / C2_TAU), 3)}) ≈ ${fmt(C2_VT, 2)} V.`], result: `${C2.t} s sonra ≈ ${fmt(C2_VT, 2)} V. Süre τ’dan biraz kısa olduğu için %63’ün biraz altında kaldı.`, verify: [C2_VT, 2.98, 0.01] } },
      { example: { title: 'Örnek 3: uygulamada 8 V’a ne zaman ulaşılır?', q: `Uygulamadaki devrede (${C4.V} V, ${C4.R / 1000} kΩ, ${Math.round(C4.C * 1e6)} µF) anahtar A’ya alındığı anda akım kaç mA’dir? Kondansatör yaklaşık kaç saniyede 8 V’u geçer?`, steps: [`İlk anda V_C = 0; direncin üzerinde ${C4.V} V vardır: I₀ = ${C4.V} / ${C4.R} = ${fmt(C4_I0 * 1000, 1)} mA.`, `8 V için 1 − e^(−t/τ) = 8 / ${C4.V} → e^(−t/τ) = 1 / ${C4.V}.`, `t = τ · ln ${C4.V}. τ’yu uygulamada hesaplayacaksın; ln ${C4.V} ≈ ${fmt(Math.log(C4.V), 2)} olduğu için t ≈ ${fmt(Math.log(C4.V), 2)} τ ≈ ${fmt(C4_T8, 1)} s.`], result: `İlk akım ${fmt(C4_I0 * 1000, 1)} mA; kondansatör ≈ ${fmt(C4_T8, 1)} s sonra 8 V’u geçer. Ölçüm adımında bu kadar beklemen gerekir.`, verify: [C4_T8, 10.33, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Birimleri çevirmeden çarpmak: 10 kΩ × 470 µF için “10 × 470 = 4700 s” yazmak. Önce ohm ve farada çevir: 10 000 Ω × 0,000470 F.' },
      { box: 'mistake', text: '“Bir τ sonra kondansatör dolar” sanmak. Bir τ’da yalnızca %63 dolar; pratikte dolu saymak için 5τ beklenir.' },
      { p: `Simülatörde elektrolitik kondansatör, uçlarındaki ters gerilim 1,5 V’u ya da gerilim dayanma geriliminin 1,2 katını aşınca patlar. Gerçek kondansatörlerde bir miktar **sızıntı akımı** ve iç direnç (ESR) vardır; simülatörün kondansatör modelinde bunlar yoktur. Yine de uygulamada kondansatör yavaşça boşalır, çünkü voltmetrenin 10 MΩ iç direnci uçlara paraleldir: bu yolun zaman sabiti ≈ ${fmt(C4_VM / 60, 0)} dakikadır. Elektrolitiklerin kapasitesi ±%20 sapabilir; simülatör bu toleransı yalnızca toleranslar ayarı açıkken uygular.` },
      { h: 'Toparlayalım' },
      { recap: ['Kondansatör iki plaka arasında yük depolar: Q = C · V, E = ½ · C · V².', 'Şarj akımı kalan gerilim farkıyla orantılıdır; bu yüzden dolum üsteldir.', 'τ = R · C: 1τ’da %63, 3τ’da %95, 5τ’da %99.', 'Deşarj da aynı τ ile üsteldir: 1τ sonra gerilimin %37’si kalır.', 'Enerji gerilimin karesiyle artar; elektrolitikler kutupludur ve dayanma gerilimi aşılmamalıdır.'] },
      { check: [{ q: 'Aynı dirençle kapasiteyi yarıya indirirsen dolum süresi nasıl değişir?', a: 'Yarıya iner: τ = R · C ve C yarıya inmiştir.' }, { q: 'Şarjın ilk anında kondansatörün gerilimi kaçtır, akımı neyle sınırlanır?', a: 'Gerilim 0 V’tur; kondansatör o an kısa devre gibi davranır ve akımı yalnızca seri direnç sınırlar: I₀ = V / R.' }, { q: 'Bir kondansatörün gerilimini iki katına çıkarırsan depoladığı enerji kaç katına çıkar?', a: '4 katına: E = ½ · C · V², gerilimin karesiyle orantılıdır.' }, { q: '9 V’a dolu bir kondansatör deşarj oluyor. 2τ sonra yaklaşık kaç volt kalır?', a: `9 · e⁻² ≈ ${fmt(9 * Math.exp(-2), 1)} V (%${fmt(Math.exp(-2) * 100, 1)}).` }] },
    ],
  'l3-bobin': [
      { h: 'Neden önemli?' },
      { p: 'Telefonunu kablosuz şarj aletine koyduğunda enerji, iki bobin arasındaki manyetik alanla aktarılır. Bilgisayar adaptörlerindeki küçük halkalar, hoparlörler, motorlar ve röleler de bobindir. Bobinin davranışını anlamazsan bir röleyi transistörle sürdüğünde transistörün neden yandığını da anlayamazsın.' },
      { h: 'Manyetik alan ve indüksiyon' },
      { p: 'Telden geçen akım çevresinde **manyetik alan** oluşturur. Tel sarılarak bobin yapılırsa alan güçlenir. Akım değişince alan da değişir ve bu değişim bobinde, değişime **karşı koyan** bir gerilim indükler (Lenz yasası).' },
      { formula: 'V_L = L · dI/dt        E = ½ · L · I²', where: 'L: endüktans, birimi henry (H) · dI/dt: akımın değişim hızı' },
      { p: '**Endüktans (L)**, bobinin akım değişimine ne kadar güçlü karşı koyduğunun ölçüsüdür. 1 H’lik bir bobinde akım saniyede 1 A değişirse uçlarında 1 V indüklenir. Sarım sayısı ve demir çekirdek endüktansı büyütür.' },
      { p: 'Sonuç: bobin akımın **ani** değişmesine izin vermez. Anahtar kapanınca akım sıfırdan başlayıp üstel olarak artar; kondansatördeki gerilimin davranışına çok benzer.' },
      { p: 'Neden üstel? Anahtar kapandığı anda akım sıfırdır, dirençlerde gerilim düşmez; kaynağın bütün gerilimi bobinin üzerindedir ve akım en hızlı o anda artar. Akım büyüdükçe dirençlere daha çok gerilim düşer, bobine kalan gerilim ve dolayısıyla artış hızı azalır. Sonunda akım değişmez, V_L = 0 olur ve bobin yalnızca sargı direnci olan bir tel gibi kalır.' },
      { p: '**Benzetme:** bobin, ağır bir volan (dönen çark) gibidir. Akım dönüş hızına, endüktans kütleye karşılık gelir: ağır çarkı hızlandırmak da durdurmak da zaman ister. Benzetme şurada bozulur: çarkı frenlediğinde enerji yavaşça ısıya dönüşür; bobinin akımını bir anahtarla birden kesersen enerji kaçacak yol bulamaz ve yüksek bir gerilim darbesi olarak ortaya çıkar.' },
      { fig: rlFig(), caption: 'Uygulamadaki RL devresi. Ampermetre alt hatta seri bağlıdır; iç direnci (0,01 Ω) hesapta ihmal edilebilir.' },
      { formula: 'I(t) = (V/R) · (1 − e^(−t/τ))        τ = L / R', where: 'R: devrenin toplam direnci (bobinin kendi sargı direnci dahil).' },
      { fig: plot({ series: [{ fn: (t) => L5.V * Math.exp(-t / L5_TAU), label: 'V_L (bobin)' }, { fn: (t) => L5.V * (1 - Math.exp(-t / L5_TAU)), label: 'V_R (dirençler)', color: '#f59e0b', dash: true }], x0: 0, x1: 5, y0: 0, y1: 5.5, xlabel: 'Zaman (s)', ylabel: 'Gerilim (V)' }), caption: 'Anahtar kapandıktan sonra: başta bütün gerilim bobinin üzerinde; akım arttıkça gerilim dirençlere geçer. İki eğrinin toplamı her an kaynağın gerilimidir.' },
      { fig: plot({ series: [{ fn: (t) => 454 * (1 - Math.exp(-t / 0.91)), label: 'akım' }], x0: 0, x1: 5, y0: 0, y1: 500, xlabel: 'Zaman (s)', ylabel: 'Akım (mA)', vlines: [{ x: 0.91, label: 'τ' }] }), caption: '5 V, 10 Ω + 1 Ω sargı, 10 H. Akım τ anında son değerinin %63’üne ulaşır; τ = L / R_toplam’ı uygulamada sen hesaplayacaksın.' },
      { table: { head: ['Özellik', 'Kondansatör', 'Bobin'], rows: [['Depoladığı enerji', 'Elektrik alanında', 'Manyetik alanda'], ['Ani değişmesine izin vermediği', 'Gerilim', 'Akım'], ['Zaman sabiti', 'τ = R·C', 'τ = L/R'], ['DC’de (uzun sürede)', 'Açık devre', 'Kısa devre (yalnız tel direnci)']] } },
      { box: 'warn', text: 'Bobinden geçen akım aniden kesilirse dI/dt çok büyür ve **yüzlerce volt**luk bir darbe oluşur. Röle ve motorları transistörle sürerken bu darbeyi söndürmek için **serbest geçiş diyotu** kullanılır (Seviye 4).' },
      { box: 'life', text: 'Trafolar, motorlar, hoparlörler, kablosuz şarj ve anahtarlamalı güç kaynakları bobinin manyetik özelliklerini kullanır.' },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: küçük bir bobinin zaman sabiti', q: `${LB.L * 1000} mH’lik bir bobin ${LB.R} Ω’luk toplam dirençle bir kaynağa bağlanıyor. τ kaç milisaniye, akım yaklaşık ne kadar sürede oturur?`, steps: [`Birimi çevir: ${LB.L * 1000} mH = ${fmt(LB.L, 1)} H.`, `τ = L / R = ${fmt(LB.L, 1)} / ${LB.R} ≈ ${fmt(LB_TAU * 1000, 2)} ms.`, `Akım 5τ sonra son değerinin %99’una ulaşır: 5 · ${fmt(LB_TAU * 1000, 2)} ≈ ${fmt(5 * LB_TAU * 1000, 1)} ms.`], result: `τ ≈ ${fmt(LB_TAU * 1000, 2)} ms; akım ${fmt(5 * LB_TAU * 1000, 1)} ms içinde oturur. Gerçek devrelerdeki bobinler çoğunlukla mH düzeyindedir, bu yüzden olaylar milisaniyelerde biter.`, verify: [LB_TAU * 1000, 2.13, 0.01] } },
      { example: { title: 'Örnek 2: uygulamada anahtarın kapandığı an', q: `Uygulamadaki devrede (${L5.V} V, ${L5.L} H) anahtar kapandığı anda bobinin uçlarındaki gerilim kaç volttur? Akım hangi hızla artmaya başlar, ilk 10 ms’de yaklaşık ne kadar olur?`, steps: [`t = 0’da akım sıfırdır; dirençlerde gerilim düşmez. Kaynağın bütün gerilimi bobinin üzerindedir: V_L = ${L5.V} V.`, `V_L = L · dI/dt → dI/dt = ${L5.V} / ${L5.L} = ${fmt(L5_DIDT, 1)} A/s.`, `İlk 10 ms’de akım hemen hemen bu hızla artar: ${fmt(L5_DIDT, 1)} A/s · 0,01 s ≈ ${fmt(L5_I10 * 1000, 0)} mA.`], result: `Başlangıçta V_L = ${L5.V} V ve akım ${fmt(L5_DIDT * 1000, 0)} mA/s hızla artar; ilk 10 ms’de yalnızca ≈ ${fmt(L5_I10 * 1000, 0)} mA. Ampermetrede yavaş artışı bu yüzden görürsün.`, verify: [L5_DIDT, 0.5, 0.001] } },
      { example: { title: 'Örnek 3: farklı dirençle enerji', q: `Uygulamadaki ${L5.L} H’lik bobini (sargı ${L5.Rw} Ω) ${L5.R} Ω yerine ${L5B.R} Ω’luk dirençle ${L5.V} V’a bağlasaydın son akım, τ ve bobinde depolanan enerji ne olurdu?`, steps: [`Toplam direnç: ${L5B.R} + ${L5.Rw} = ${L5B_RT} Ω. Son akım: I = ${L5.V} / ${L5B_RT} ≈ ${fmt(L5B_I * 1000, 0)} mA.`, `τ = L / R = ${L5.L} / ${L5B_RT} ≈ ${fmt(L5B_TAU, 3)} s.`, `E = ½ · L · I² = ½ · ${L5.L} · ${fmt(L5B_I, 3)}² ≈ ${fmt(L5B_E, 3)} J.`], result: `Son akım ≈ ${fmt(L5B_I * 1000, 0)} mA, τ ≈ ${fmt(L5B_TAU, 3)} s, enerji ≈ ${fmt(L5B_E, 3)} J. Büyük direnç akımı da süreyi de küçültür; enerji akımın karesiyle düşer.`, verify: [L5B_E, 0.236, 0.01] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'τ’yu L · R diye yazmak. RL devresinde τ = L / R’dir: direnç büyüdükçe akım **daha çabuk** oturur (RC devresinin tersine).' },
      { box: 'mistake', text: 'Bobinin akımı “engellediğini” sanmak. Bobin akımın kendisine değil, **değişimine** karşı koyar. Akım bir kez oturduktan sonra bobin sıradan bir tel gibidir; uzun sürede akımı yalnızca dirençler belirler.' },
      { box: 'mistake', text: 'Sargı direncini unutmak. Bobin ideal bir tel değildir; DC’de akımı dirençlerle birlikte o da sınırlar. Ayrıca simülatörde endüktans **mH** cinsinden girilir: 10 H = 10 000 mH.' },
      { p: 'Simülatörde anahtar açıldığında bobinin akımı bir sonraki adımda sıfıra iner; gerçekte görülen yüksek gerilim darbesi ve anahtar kontağındaki kıvılcım **gösterilmez**. Bu yüzden simülasyonda bir şey yanmaması, gerçek devrede serbest geçiş diyotuna gerek olmadığı anlamına gelmez. Bobin modeli doğrusaldır: büyük akımlarda demir çekirdeğin **doyması** (endüktansın düşmesi) da modellenmez.' },
      { h: 'Toparlayalım' },
      { recap: ['Değişen akım, değişime karşı koyan bir gerilim indükler: V_L = L · dI/dt.', 'Anahtar kapandığı anda bütün gerilim bobinin üzerindedir; akım sıfırdan üstel olarak artar.', 'τ = L / R (toplam direnç, sargı dahil); 5τ sonra akım oturmuş sayılır.', 'Kararlı DC’de bobin yalnızca sargı direnci olan bir teldir.', 'Enerji E = ½ · L · I²; akım aniden kesilirse bu enerji yüksek gerilim darbesi olur.'] },
      { check: [{ q: 'Bir RL devresinde direnci iki katına çıkarırsan τ nasıl değişir?', a: 'Yarıya iner: τ = L / R. Son akım da yarıya iner.' }, { q: 'Anahtar kapandıktan çok sonra bobinin uçlarında ne kadar gerilim kalır?', a: 'Yalnızca sargı direncindeki düşüm (I · R_sargı); akım artık değişmediği için indüklenen gerilim sıfırdır.' }, { q: 'Bobinden geçen akım iki katına çıkarsa depolanan enerji kaç katına çıkar?', a: '4 katına: E = ½ · L · I².' }, { q: 'Kondansatör gerilimin, bobin ise akımın ani değişmesine izin vermez. Bobinin bu özelliği röle sürerken neden tehlikelidir?', a: 'Transistör akımı birden kestiğinde bobin akımı sürdürmeye çalışır ve çok yüksek bir gerilim üretir; bu gerilim transistörü bozabilir. Serbest geçiş diyotu akıma bir yol açar.' }] },
    ],
  'l3-sensor': [
      { h: 'Neden önemli?' },
      { p: 'Telefonun ekranı güneşte kendiliğinden parlaklaşır, kombinin termostatı oda ısınınca brülörü kapatır, bahçe lambası akşam olunca yanar. Hepsinde bir **sensör** fiziksel bir büyüklüğü elektrik sinyaline çevirir. Bir devre ancak ölçebildiğine tepki verebilir; bu ders, ışığı ve sıcaklığı gerilime çevirmenin iki temel yolunu gösteriyor.' },
      { h: 'Değişken dirençli sensörler' },
      { p: 'Pek çok sensör bir fiziksel büyüklüğü **dirence** çevirir. Mikrodenetleyiciler direnç ölçemez ama gerilim ölçebilir; bu yüzden sensör bir **gerilim bölücünün** parçası yapılır (Ders 2.4).' },
      { p: '**Pasif sensör** kendi başına sinyal üretmez, yalnızca direnci değişir; okumak için ona bir akım gönderen devre gerekir. LDR ve NTC böyledir. **Aktif sensör** (LM35 gibi) beslemeyi kendisi alır ve doğrudan gerilim verir.' },
      { fig: divFig(), caption: 'Uygulamadaki bölücü: üstte sabit 10 kΩ, altta LDR. Çıkış LDR’nin üzerindeki gerilimdir; karanlıkta LDR’nin direnci büyür, çıkış yükselir.' },
      { p: '**Benzetme:** bölücüde kaynak gerilimi iki direnç arasında, dirençleri oranında paylaşılır; iki parçalı bir yokuşta daha uzun parçada daha çok yükseklik kaybedilmesi gibi. Benzetme şurada bozulur: bölücünün çıkışına küçük dirençli bir yük bağlarsan alt kol değişir ve oran bozulur. Bu yüzden çıkış, voltmetre ya da analog giriş gibi çok az akım çeken bir yere bağlanır.' },
      { table: { head: ['Sensör', 'Ölçtüğü', 'Davranış'], rows: [['**LDR** (foto direnç)', 'Işık', 'Aydınlıkta ~yüz Ω, karanlıkta ~MΩ'], ['**NTC termistör**', 'Sıcaklık', 'Isındıkça direnci **düşer** (25 °C’ta 10 kΩ)'], ['Potansiyometre', 'Konum/açı', 'Orta uç konuma göre'], ['**Fototransistör**', 'Işık (hızlı)', 'Işıkla akım geçirir']] } },
      { fig: plot({ series: [{ fn: (lx) => Math.min(1000, 10 * Math.pow(Math.max(lx, 0.5) / 10, -0.8)), label: 'LDR direnci (kΩ)' }], x0: 1, x1: 1000, y0: 0, y1: 100, xlabel: 'Işık (lüks)', ylabel: 'Direnç (kΩ)' }), caption: 'LDR direnci ışık arttıkça hızla düşer.' },
      { formula: 'V_çıkış = V · R_alt / (R_üst + R_alt)', where: 'Sensör alttaysa: sensör direnci artınca çıkış artar.' },
      { p: 'Sabit direnç nasıl seçilir? Bölücünün çıkışı, iki direnç birbirine yakınken en hassastır: sensör direncindeki küçük bir değişim çıkışı en çok o bölgede oynatır. Sensör direnci sabit dirençten çok büyük ya da çok küçükse çıkış ya kaynağa ya sıfıra yapışır ve değişimi zor görürsün. Bu yüzden sabit direnci, sensörün en çok ilgilendiğin koşuldaki direncine yakın seçersin (ör. oda sıcaklığı için 10 kΩ’luk NTC’ye 10 kΩ).' },
      { h: 'Aktif sensör: LM35' },
      { p: 'LM35 kendi içinde yükselteç barındıran bir entegredir; besleme verildiğinde çıkışından doğrudan sıcaklıkla orantılı gerilim verir: **10 mV/°C**. Bölücüye gerek kalmaz ve doğrusaldır.' },
      { formula: 'V_out = 0,01 · T(°C)', where: '25 °C → 0,25 V · 100 °C → 1,00 V' },
      { box: 'life', text: 'Sokak lambaları LDR ile karanlıkta yanar; termostatlar ve 3B yazıcılar NTC ile sıcaklık ölçer; telefonların ekran parlaklığı ışık sensörüne göre ayarlanır.' },
      { h: 'Simülatördeki sensör değerleri' },
      { p: 'Simülatörde LDR’nin direnci R = 10 kΩ · (lüks / 10)^(−0,8) ile hesaplanır (100 Ω ile 1 MΩ arasında). NTC ise 25 °C’ta 10 kΩ, B = 3950 olan standart bir termistördür. Aşağıdaki tablolar bu modellerden üretildi; bölücü sütunu uygulamadaki gibi 5 V ve üstte 10 kΩ içindir.' },
      { table: { head: ['Işık', 'LDR direnci', 'Bölücü çıkışı'], rows: [1, 5, 50, 300, 1000].map((lx) => [`${lx} lx`, ohmTxt(ldrR(lx)), `${fmt(divOut(ldrR(lx)), 2)} V`]) } },
      { table: { head: ['Sıcaklık', 'NTC direnci'], rows: [0, 25, 50, 75, 100].map((t) => [`${t} °C`, ohmTxt(ntcR(t))]) } },
      { p: `Tablolardaki ilişkiler **doğrusal değildir**: LDR’de ışık 10 katına çıkınca direnç yaklaşık 6 kat düşer; NTC’nin direnci de her 25 °C’ta ${fmt(ntcR(75) / ntcR(100), 1)} ile ${fmt(ntcR(0) / ntcR(25), 1)} kat arasında düşer. Bu yüzden bu sensörlerden “kaç lüks” ya da “kaç derece” okumak için tablo ya da formül gerekir. LM35’te ise gerilim sıcaklıkla doğru orantılıdır.` },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: loş bir odada LDR bölücüsü', q: `Uygulamadaki bölücüde (${S6.V} V, üstte ${S6.Rtop / 1000} kΩ, altta LDR) ortam ışığı ${S1_LX} lx olursa çıkış kaç volt olur?`, steps: [`LDR direnci: R = 10 kΩ · (${S1_LX} / 10)^(−0,8) = 10 kΩ · 10^(−0,8) ≈ ${ohmTxt(S1_R)}.`, `Bölücü: V = ${S6.V} · ${fmt(S1_R, 0)} / (${S6.Rtop} + ${fmt(S1_R, 0)}) ≈ ${fmt(S1_V, 2)} V.`], result: `Çıkış ≈ ${fmt(S1_V, 2)} V. Oda biraz aydınlık olduğu için LDR üstteki dirençten çok küçük, çıkış düşük.`, verify: [S1_V, 0.684, 0.01] } },
      { example: { title: 'Örnek 2: NTC ile sıcaklık bölücüsü', q: `Aynı bölücüde LDR yerine 10 kΩ’luk NTC kullanıyorsun. NTC ${S2_T} °C’a ısınınca çıkış kaç volt olur? 25 °C’ta kaç volttu?`, steps: [`25 °C’ta NTC = 10 kΩ, üstteki dirence eşit: çıkış ${S6.V} / 2 = ${fmt(S6.V / 2, 1)} V.`, `${S2_T} °C’ta tablodan NTC ≈ ${ohmTxt(S2_R)}.`, `V = ${S6.V} · ${fmt(S2_R, 0)} / (${S6.Rtop} + ${fmt(S2_R, 0)}) ≈ ${fmt(S2_V, 2)} V.`], result: `Isınınca çıkış ${fmt(S6.V / 2, 1)} V’tan ≈ ${fmt(S2_V, 2)} V’a düşer. NTC alttayken sıcaklık arttıkça çıkış azalır; tersini istersen NTC’yi üste al.`, verify: [S2_V, 1.32, 0.01] } },
      { example: { title: 'Örnek 3: LM35 ile küçük değişimleri görmek', q: `Uygulamadaki LM35 ${S3.T0} °C’ta. Oda ${S3.T1} °C’a ısınırsa sağdaki voltmetrenin gösterdiği değer ne kadar değişir?`, steps: ['LM35’in eğimi sabittir: her 1 °C için 10 mV.', `Sıcaklık farkı: ${S3.T1} − ${S3.T0} = ${S3.T1 - S3.T0} °C.`, `Gerilim farkı: ${S3.T1 - S3.T0} · 10 mV = ${S3_DV} mV.`], result: `Okuma ${S3_DV} mV artar. Değişim küçük ama doğrusaldır; 5 V’luk bir analog girişte bu fark rahatça ölçülür.`, verify: [S3_DV, 60, 0] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'Sensörü bölücünün hangi koluna koyduğunu unutmak. LDR alttayken karanlıkta çıkış **artar**; üste koyarsan karanlıkta **azalır**. İkisi de doğrudur, ama programın buna göre yazılması gerekir.' },
      { box: 'mistake', text: 'LM35’in bacaklarını karıştırmak ya da onu 4 V’tan düşük bir gerilimle beslemek. Simülatörde LM35 4 V’un altında çıkış vermez; gerçek sensör de 4–30 V ister.' },
      { p: 'Simülatörde LDR’nin direnci ışığı değiştirdiğin anda yeni değerine geçer; gerçek LDR yavaştır, özellikle karanlığa geçişte yeni değerine ulaşması saniyeler sürebilir. NTC’nin içinden geçen akımla kendi kendini ısıtması da **modellenmez**. LM35 eksi sıcaklıklarda 0 V verir; gerçek sensör de bu basit bağlantıda 0 °C’un altını gösteremez.' },
      { h: 'Toparlayalım' },
      { recap: ['Pasif sensörler (LDR, NTC) direnç değiştirir, bölücüyle gerilime çevrilir.', 'Bölücü çıkışı: V · R_alt / (R_üst + R_alt); sensörün yeri çıkışın yönünü belirler.', 'Sabit direnci, sensörün ilgilendiğin aralığın ortasındaki direncine yakın seç.', 'LDR ve NTC doğrusal değildir; LM35 doğrusaldır: 10 mV/°C.', 'Bölücünün çıkışı az akım çeken bir girişe bağlanmalıdır.'] },
      { check: [{ q: 'LDR’yi üste, 10 kΩ’u alta koyarsan karanlık bir odada çıkış yüksek mi düşük mü olur?', a: 'Düşük. Karanlıkta LDR’nin direnci büyür; çıkış artık alttaki sabit direncin üzerindeki gerilimdir ve küçülür.' }, { q: 'NTC’li bölücüde sabit direnci neden 10 kΩ seçeriz?', a: 'NTC 25 °C’ta 10 kΩ’dur; eşit dirençlerde çıkış ortada olur ve oda sıcaklığı civarındaki değişimler en büyük gerilim değişimini verir.' }, { q: 'LM35’in çıkışında 0,45 V ölçtün. Ortam kaç derece?', a: '0,45 / 0,01 = 45 °C.' }, { q: 'Bölücü çıkışı ile GND arasına 100 Ω’luk bir yük bağlarsan ne olur?', a: `Yük alt kola paralel gelir; alt kol 100 Ω’un altına iner. LDR 10 kΩ iken bile çıkış ≈ ${fmt(divOut((10000 * 100) / 10100) * 1000, 0)} mV olur ve ışıkla neredeyse hiç değişmez. Yükü sürmek için araya transistör gibi bir sürücü gerekir.` }] },
    ],
  'l3-anahtar': [
      { h: 'Neden önemli?' },
      { p: 'Uzun bir koridorun bir ucunda lambayı yakıp öbür ucunda söndürebilmek, sıradan bir aç/kapa anahtarıyla mümkün değildir. Evlerdeki bu “vavien” düzeni, anahtarların iki konumlu türüyle kurulur. Kapı alarmları, çamaşır makinesinin kapak güvenliği ve devrilince kapanan elektrikli ısıtıcılar da farklı anahtar türlerinin işidir.' },
      { h: 'Anahtarların dili' },
      { p: 'Anahtar adlarındaki iki kelimeyi bilirsen hepsini çözersin. **Kutup (pole)**, anahtarın aynı anda kumanda ettiği ayrı devre sayısıdır. **Konum (throw)**, her kutbun bağlanabileceği uç sayısıdır. Ortak uca **COM** denir. SPDT’de tek bir COM vardır ve ya A’ya ya B’ye bağlanır.' },
      { p: '**Benzetme:** SPDT, demiryolundaki makas gibidir: gelen tren (akım) ya sol hatta ya sağ hatta gider, ikisine birden gidemez. Benzetme şurada bozulur: gerçek bir SPDT konum değiştirirken çok kısa bir süre iki uca da bağlı değildir; makasta ise tren her an bir rayın üzerindedir.' },
      { table: { head: ['Kısaltma', 'Anlamı', 'Örnek'], rows: [['SPST', 'Tek kutup, tek konum: aç / kapa', 'Basit anahtar, buton'], ['**SPDT**', 'Tek kutup, **iki konum**: ortak uç A’ya ya da B’ye', 'Merdiven/vavien anahtarı'], ['DPDT', 'İki kutup, iki konum', 'Motor yön değiştirme'], ['NO / NC', 'Normalde açık / normalde kapalı', 'Röle kontakları, kapı sensörü']] } },
      { h: 'İki yerden kontrol (vavien)' },
      { p: 'Merdivenin altından yakılıp üstünden söndürülen lamba **iki SPDT anahtarla** yapılır. Anahtarların A uçları birbirine, B uçları birbirine bağlanır; bir anahtarın ortak ucu kaynağa, diğerininki lambaya gider. İki anahtar **aynı** konumdaysa yol tamamlanır; hangisi değiştirilirse değiştirilsin durum tersine döner.' },
      { fig: sketch(`${sym.battery(30, 90, '9 V')}${sym.wire([[30, 65], [30, 40], [80, 40]])}${sym.dot(80, 40)}${sym.text(80, 30, 'S1', 'sk-t')}<path class="sk-s" d="M80 40 L130 25"/>${sym.dot(135, 25)}${sym.dot(135, 55)}${sym.wire([[135, 25], [225, 25]])}${sym.wire([[135, 55], [225, 55]])}${sym.dot(225, 25)}${sym.dot(225, 55)}<path class="sk-s" d="M280 40 L230 25"/>${sym.dot(280, 40)}${sym.text(280, 30, 'S2', 'sk-t')}${sym.wire([[280, 40], [320, 40], [320, 75]])}${sym.lamp(320, 90, '')}${sym.wire([[320, 102], [320, 150], [30, 150], [30, 115]])}${sym.text(180, 20, 'A hattı', 'sk-t')}${sym.text(180, 70, 'B hattı', 'sk-t')}`, 360, 165), caption: 'İki SPDT ile vavien devresi.' },
      { h: 'Akıllı anahtarlar' },
      { list: ['**Reed anahtar:** cam tüpteki iki dil, **mıknatıs** yaklaşınca birleşir. Kapı/pencere alarmı, bisiklet hız sensörü.', '**Eğim (tilt) anahtarı:** içindeki bilye dik konumda kontakları birleştirir, eğilince açar. Devrilme alarmı.', '**DIP anahtar:** devre kartında ayar seçmek için küçük anahtar grubu.', '**Röle:** bir bobinle çekilen, elektrikle kumanda edilen anahtar.'] },
      { box: 'life', text: 'Bir alarmda reed anahtar kapıya, mıknatıs kasaya takılır. Kapı açılınca mıknatıs uzaklaşır, kontak açılır ve alarm devresi bunu algılar.' },
      { h: 'Anahtarlarla mantık' },
      { p: 'Anahtarların konumları birer **mantık değeri** gibidir: kapalı = 1, açık = 0. Seri bağlı anahtarlar ancak hepsi kapalıyken akım geçirir; uygulamadaki alarmda reed ve eğim anahtarı böyle bağlıdır. Vavien devresinde ise lamba, iki anahtar **aynı** hattı seçtiğinde yanar.' },
      { p: 'Anahtarları **paralel** bağlarsan durum tersine döner: biri kapalı olması yeter, akım o koldan geçer. Buna **VEYA (OR)** denir. Örneğin bir arabanın iç lambası, hangi kapı açılırsa açılsın yanar: her kapının anahtarı paralel bağlıdır. Seri = VE, paralel = VEYA kuralı, ileride göreceğin mantık kapılarının da temelidir.' },
      { fig: andFig(), caption: 'Uygulamadaki alarm kolu: reed ve eğim anahtarı seri. Buzzer yalnızca iki kontak birden kapalıyken gerilim alır.' },
      { table: { head: ['S1', 'S2', 'Lamba'], rows: ['A', 'B'].flatMap((a) => ['A', 'B'].map((b) => [a, b, a === b ? 'yanar' : 'söner'])) } },
      { h: 'Çözümlü örnekler' },
      { example: { title: 'Örnek 1: vavien lambasının akımı ve gücü', q: `Uygulamadaki ampul ${A7.Rl} Ω dirençli ve ${A7.V} V’a bağlı. Yandığında ne kadar akım çeker, kaç watt harcar? Anma gücü ${A7.Prated} W olduğuna göre güvende mi?`, steps: ['Yol tamamlandığında iki anahtar ve kablolar yalnızca birkaç mΩ ekler; ihmal edilir.', `I = V / R = ${A7.V} / ${A7.Rl} = ${fmt(A7_I, 1)} A.`, `P = V · I = ${A7.V} · ${fmt(A7_I, 1)} = ${fmt(A7_P, 1)} W.`], result: `Ampul ${fmt(A7_I, 1)} A çeker ve ${fmt(A7_P, 1)} W harcar; ${A7.Prated} W anma gücünün altında, güvende.`, verify: [A7_P, 2.7, 0.01] } },
      { example: { title: 'Örnek 2: seri anahtarlar akımı azaltır mı?', q: `Alarm kolunda ${A7B.V} V, reed, eğim anahtarı ve buzzer seri. Simülatörde buzzer ${A7B.Rbz} Ω’luk bir yük gibidir; her anahtar ve her kablo 1 mΩ’dur. Buzzer akımını ve anahtarlarla kablolarda kaybolan gerilimi bul.`, steps: [`Toplam direnç: ${A7B.Rbz} Ω + ${A7B.n} · 1 mΩ ≈ ${A7B.Rbz} Ω.`, `I = ${A7B.V} / ${A7B.Rbz} = ${fmt(A7B_I * 1000, 0)} mA.`, `Kayıp: ${fmt(A7B_I * 1000, 0)} mA · ${A7B.n} mΩ = ${fmt(A7B_DROP, 0)} µV.`], result: `Buzzer ≈ ${fmt(A7B_I * 1000, 0)} mA çeker; anahtar ve kablolardaki kayıp yalnızca ${fmt(A7B_DROP, 0)} µV. Kapalı bir anahtar pratikte kablodur.`, verify: [A7B_I * 1000, 25, 0.001] } },
      { example: { title: 'Örnek 3: üç yerden kontrol', q: 'Uzun bir koridorda lambayı üç yerden kontrol etmek istiyorsun. İki uçta SPDT, ortada A ve B hatlarını isteğe göre çapraz bağlayan bir anahtar (DPDT ile yapılır) var. Üç anahtarın kaç farklı konum birleşimi vardır, bunların kaçında lamba yanar?', steps: ['Her anahtarın 2 konumu var: 2 · 2 · 2 = 8 birleşim.', 'Herhangi bir anahtarı çevirmek lambayı tersine döndürür (yanıyorsa söner, sönükse yanar).', `Birleşimleri komşu çiftlere ayır: her çiftte biri yanık, biri sönük. Lamba ${A7_STATES.length} birleşimin ${A7_ON} tanesinde yanar.`], result: `${A7_STATES.length} birleşimin ${A7_ON}’ünde lamba yanar. Ortaya daha fazla çapraz anahtar ekleyerek istediğin kadar noktadan kontrol edebilirsin.`, verify: [A7_ON, 4, 0] } },
      { h: 'Sık yapılan hatalar ve gerçek dünya' },
      { box: 'mistake', text: 'SPDT’nin orta ucunu (COM) A ya da B sanmak. Kaynak ya da yük COM’a bağlanır; yanlış uca bağlarsan anahtar bir konumda devreyi hiç kapatmaz.' },
      { box: 'mistake', text: 'Vavien devresinde A ve B hatlarını çapraz bağlamanın devreyi bozduğunu sanmak. Devre yine çalışır; yalnızca lamba anahtarlar **farklı** konumdayken yanar.' },
      { p: 'Simülatörde kapalı bir anahtar 1 mΩ’luk bir bağlantıdır ve konum değişimi anlıktır. Gerçek kontaklar kapanırken birkaç milisaniye boyunca “zıplar” (açılıp kapanır); bu kontak sıçraması bu anahtarlar için **modellenmez**. Reed anahtarda mıknatısın uzaklığı da modellenmez: mıknatıs ya yakındır ya uzak. Gerçek reed ve eğim anahtarları küçük akımlar içindir; motor ya da ampul gibi büyük yükleri doğrudan bunlarla anahtarlamak kontakları aşındırır.' },
      { h: 'Toparlayalım' },
      { recap: ['Kutup, ayrı devre sayısı; konum, her kutbun bağlanabildiği uç sayısıdır.', 'SPDT’nin COM ucu ya A’ya ya B’ye bağlanır.', 'Vavien: iki SPDT, A–A ve B–B hatları; lamba iki anahtar aynı hattayken yanar.', 'Seri anahtarlar VE gibi çalışır; uygulamadaki alarm bunun örneğidir.', 'Reed mıknatısla, eğim anahtarı konumla kapanır; kapalı anahtar pratikte bir kablodur.'] },
      { check: [{ q: 'DPDT bir anahtarın kaç ucu vardır?', a: '6: iki kutbun her biri için bir COM ve iki konum ucu.' }, { q: 'Vavien devresinde lamba yanıyor. Merdivenin üstündeki anahtarı çevirdin, sonra alttakini çevirdin. Lamba son durumda yanıyor mu?', a: 'Evet. Her çevirme durumu tersine döndürür; iki çevirme başa döndürür.' }, { q: 'Kapı alarmında reed anahtar normalde kapalı, kapı açılınca açılıyor. Kapı kapalıyken alarmın ötmemesi için buzzer nasıl bağlanmalı?', a: 'Buzzer, reed açıldığında çalışacak şekilde bağlanmalı; ör. reed kapalıyken bir röleyi çekili tutar, röle bırakınca NC kontağı buzzer’ı besler.' }, { q: 'Vavien devresini 9 V yerine 12 V ile beslesen aynı ampul güvende kalır mı?', a: `P = 12² / ${A7.Rl} = ${fmt(144 / A7.Rl, 1)} W; ${A7.Prated} W anma gücünün altında ama sınıra çok yakın. Ampul ısınır, ömrü kısalabilir.` }] },
    ],
};
