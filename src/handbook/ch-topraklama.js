// Elektrikçinin El Kitabı — Topraklama ve eşpotansiyel
import { svg, wire, dot, text, small, box, earth, trafo, legend } from './draw.js';
import { plot } from '../lessons/kit.js';
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- hesaplar
const UL = 50; // izin verilen sürekli dokunma gerilimi (V, normal koşullar)
const raMax = (mA) => UL / (mA / 1000);

// Çubuk elektrot: yaklaşık R ≈ ρ / L; daha doğru R = ρ/(2πL)·ln(4L/d)
const rodApprox = (rho, L) => rho / L;
const rodExact = (rho, L, d) => (rho / (2 * Math.PI * L)) * Math.log((4 * L) / d);
const stripApprox = (rho, L) => (2 * rho) / L;
const foundApprox = (rho, A) => (2 * rho) / (Math.PI * 1.13 * Math.sqrt(A));

// Örnek 1: TT'de izin verilen RA
const t1 = { a: 30, b: 300 };
t1.ra30 = raMax(t1.a);
t1.ra300 = raMax(t1.b);

// Örnek 2: kazık sayısı
const t2 = { rho: 150, L: 2, d: 0.02, Rh: 10, eta: 0.8, strip: 40 };
t2.r1 = rodApprox(t2.rho, t2.L);
t2.r1x = rodExact(t2.rho, t2.L, t2.d);
t2.nRaw = t2.r1 / (t2.eta * t2.Rh);
t2.n = Math.ceil(t2.nRaw);
t2.rn = t2.r1 / (t2.n * t2.eta);
t2.rs = stripApprox(t2.rho, t2.strip);

// Örnek 4: TN'de çevrim empedansı
const t4 = { In: 16 };
t4.zsB = 230 / (5 * t4.In);
t4.zsC = 230 / (10 * t4.In);

// TT'de gövde kaçağı: gövde gerilimi = U0 · RA / (RA + RB)
const RB = 2;
const vTT = (ra, rb = RB) => (230 * ra) / (ra + rb);
const t5 = { ra: 85 };
t5.I = 230 / (t5.ra + RB);
t5.V = vTT(t5.ra);
t5.ra50 = (UL * RB) / (230 - UL); // gövdeyi RCD'siz 50 V'ta tutacak RA

// Wenner (4 kazık) özdirenç ölçümü: ρ = 2π · a · R
const wen = (a, R) => 2 * Math.PI * a * R;
const w1 = { a: 2, R: 11.9 };
w1.rho = wen(w1.a, w1.R);

// Temel topraklaması örneği
const tf = { rho: 100, A: 120 };
tf.R = foundApprox(tf.rho, tf.A);
tf.D = 1.13 * Math.sqrt(tf.A);

// PE kesiti kuralı
const peOf = (S) => (S <= 16 ? S : S <= 35 ? 16 : S / 2);
const sNum = (a) => String(a).replace('.', ',');

// 3 kazık yöntemi: yarım küre modeli, R_ölç(x) = ρ/2π · (1/a − 1/D − 1/x + 1/(D−x))
const m3 = { rho: 100, a: 0.5, D: 40 };
m3.Rt = m3.rho / (2 * Math.PI * m3.a);
const rMeas = (p) => {
  const x = (p / 100) * m3.D;
  return (m3.rho / (2 * Math.PI)) * (1 / m3.a - 1 / m3.D - 1 / x + 1 / (m3.D - x));
};

// ---------------------------------------------------------------- şekiller
// Şekil 1: dokunma gerilimi — koruma iletkeni yok / var
const fig1 = svg(
  [
    text(125, 18, 'Koruma iletkeni yok'),
    wire('L1', [[20, 50], [150, 50], [150, 70]]),
    wire('N', [[20, 70], [130, 70], [130, 80]]),
    `<rect class="sk-s" x="110" y="80" width="80" height="50" rx="4"/>`,
    small(150, 108, 'metal gövde'),
    `<path class="sk-a" d="M150 70 L170 84"/>`,
    small(178, 76, 'arıza', 'start'),
    `<rect class="hb-danger" x="196" y="80" width="40" height="110" rx="6"/>`,
    `<circle class="sk-s" cx="216" cy="96" r="8"/><path class="sk-s" d="M216 104 V150 M216 116 L192 110 M216 150 L206 180 M216 150 L226 180"/>`,
    `<path class="sk-s" d="M190 110 H192"/>`,
    `<path class="sk-s" d="M186 190 H250"/>`,
    small(216, 206, 'akım insandan toprağa'),
    small(216, 218, 'sigorta açmaz'),
    text(380, 18, 'Koruma iletkeni var'),
    wire('L1', [[270, 50], [400, 50], [400, 70]]),
    wire('N', [[270, 70], [380, 70], [380, 80]]),
    `<rect class="sk-s" x="360" y="80" width="80" height="50" rx="4"/>`,
    small(400, 108, 'metal gövde'),
    `<path class="sk-a" d="M400 70 L420 84"/>`,
    wire('PE', [[440, 110], [470, 110], [470, 34], [270, 34]]),
    small(300, 44, 'PE, kaynağa döner', 'start'),
    small(400, 150, 'büyük arıza akımı PE’den döner'),
    small(400, 162, 'sigorta ya da RCD hızla açar'),
    small(400, 174, 'gövde gerilimi kısa sürer'),
  ].join(''),
  500,
  226,
);

// Sistem panelleri
const SRC = 46;
const sys = (y, title, kind) => {
  const yL = y + 26;
  const yN = y + 48;
  const yP = y + 70;
  let s = `${text(10, y + 12, title, 'start')}${trafo(SRC, yN - 10)}`;
  s += wire('L1', [[SRC + 20, yL], [470, yL]]);
  const dev = `<rect class="sk-s" x="400" y="${yN + 4}" width="56" height="34" rx="4"/>${small(428, yN + 25, 'gövde')}`;
  if (kind === 'TN-S') {
    s += wire('N', [[SRC + 20, yN], [470, yN]]);
    s += wire('PE', [[90, yN], [90, yP], [380, yP], [380, yN + 30], [400, yN + 30]]);
    s += `<circle class="sk-d" cx="90" cy="${yN}" r="2.6"/>` + earth(90, yP + 2);
    s += small(110, yP - 4, 'PE', 'start') + small(110, yN - 4, 'N', 'start');
    s += small(240, yP + 16, 'N ve PE kaynaktan itibaren ayrı');
  }
  if (kind === 'TN-C') {
    s += wire('PE', [[SRC + 20, yN], [470, yN]]);
    s += wire('N', [[SRC + 20, yN + 4], [470, yN + 4]]);
    s += wire('PE', [[380, yN + 4], [380, yN + 30], [400, yN + 30]]);
    s += `<circle class="sk-d" cx="380" cy="${yN + 4}" r="2.6"/><circle class="sk-d" cx="90" cy="${yN + 4}" r="2.6"/>`;
    s += `<path class="sk-s" d="M90 ${yN + 4} V${yP + 2}"/>` + earth(90, yP + 2);
    s += small(110, yN - 4, 'PEN', 'start');
    s += small(240, yP + 16, 'N ve PE tek iletkende (PEN)');
  }
  if (kind === 'TN-C-S') {
    s += wire('PE', [[SRC + 20, yN], [250, yN]]);
    s += wire('N', [[SRC + 20, yN + 4], [250, yN + 4], [470, yN + 4]]);
    s += wire('PE', [[250, yN], [250, yP], [380, yP], [380, yN + 30], [400, yN + 30]]);
    s += `<circle class="sk-d" cx="250" cy="${yN + 2}" r="3"/><circle class="sk-d" cx="90" cy="${yN + 4}" r="2.6"/>`;
    s += `<path class="sk-s" d="M90 ${yN + 4} V${yP + 2}"/>` + earth(90, yP + 2);
    s += `<path class="sk-s" d="M250 ${yP} V${yP + 2}"/>` + earth(250, yP + 2);
    s += small(110, yN - 4, 'PEN', 'start') + small(262, yP - 4, 'PE', 'start') + small(262, yN - 4, 'N', 'start');
    s += small(250, y + 12, 'bina girişinde ayrılır');
  }
  if (kind === 'TT') {
    s += wire('N', [[SRC + 20, yN], [470, yN]]);
    s += `<circle class="sk-d" cx="90" cy="${yN}" r="2.6"/><path class="sk-s" d="M90 ${yN} V${yP + 2}"/>` + earth(90, yP + 2);
    s += small(104, yP + 10, 'RB (işletme)', 'start');
    s += wire('PE', [[400, yN + 30], [370, yN + 30], [370, yP + 6]]);
    s += earth(370, yP + 6);
    s += small(356, yP + 16, 'RA (tesis)', 'end');
    s += small(240, y + 12, 'gövdeler ayrı toprak elektrotuna');
  }
  if (kind === 'IT') {
    s += wire('L2', [[SRC + 20, yN], [470, yN]]);
    s += `<path class="sk-s hb-dash" d="M${SRC} ${yN + 3} V${yN + 7}"/><rect class="sk-s" x="${SRC - 6}" y="${yN + 7}" width="12" height="11"/><path class="sk-s" d="M${SRC} ${yN + 18} V${yP + 2}"/>` + earth(SRC, yP + 2);
    s += small(SRC + 16, yP + 4, 'yalıtılmış ya da yüksek Z', 'start');
    s += wire('PE', [[400, yN + 30], [370, yN + 30], [370, yP + 6]]);
    s += earth(370, yP + 6);
    s += small(240, y + 12, 'ilk arızada açma gerekmez, izleme şart');
  }
  return s + dev;
};
const fig2 = svg([sys(8, 'TN-S', 'TN-S'), sys(118, 'TN-C', 'TN-C'), sys(228, 'TN-C-S', 'TN-C-S'), legend(10, 346, ['L1', 'N', 'PE'])].join(''), 490, 388);
const fig3 = svg([sys(8, 'TT', 'TT'), sys(118, 'IT', 'IT'), small(245, 222, 'IT şeklinde iki faz gösterilmiştir; nötr çoğu zaman dağıtılmaz.')].join(''), 490, 232);

// Şekil 4: topraklama elektrotları
const fig4 = svg(
  [
    // temel topraklaması
    text(85, 16, 'Temel topraklaması'),
    `<path class="sk-s" d="M10 60 H160"/>`,
    small(20, 54, 'zemin', 'start'),
    `<rect class="hb-fill" x="25" y="110" width="120" height="40"/>`,
    `<rect class="sk-s" x="25" y="110" width="120" height="40"/>`,
    small(70, 126, 'beton temel'),
    `<path class="w-L3" d="M35 140 H135"/>`,
    small(85, 166, 'şerit / yuvarlak çelik (içte)'),
    `<path class="w-L3" d="M125 140 V40 H140"/>`,
    small(144, 36, 'filiz', 'start'),
    // çubuk
    text(260, 16, 'Çubuk (kazık)'),
    `<path class="sk-s" d="M190 60 H330"/>`,
    `<rect class="sk-s" x="252" y="46" width="16" height="14"/>`,
    small(276, 52, 'muayene', 'start'),
    `<path class="w-L3" d="M260 60 V170"/>`,
    `<path class="sk-s" d="M255 170 L260 180 L265 170"/>`,
    `<path class="sk-s hb-dash" d="M280 66 V178 M274 66 H286 M274 178 H286"/>`,
    small(292, 126, 'L', 'start'),
    // şerit
    text(420, 16, 'Şerit / halka'),
    `<path class="sk-s" d="M350 60 H490"/>`,
    `<path class="w-L3" d="M360 120 H480"/>`,
    `<path class="sk-s hb-dash" d="M370 60 V120"/>`,
    small(376, 94, '≈0,5–1 m', 'start'),
    small(420, 140, 'bina çevresinde halka'),
    small(420, 152, 'ya da yatay şerit'),
  ].join(''),
  500,
  190,
);

// Şekil 5: 3 kazık yöntemi
const fig5 = svg(
  [
    `<path class="sk-s" d="M10 90 H490"/>`,
    `<rect class="sk-s" x="200" y="16" width="100" height="40" rx="4"/>`,
    text(250, 33, 'Toprak ölçer'),
    small(250, 47, 'E   P   C'),
    `<path class="w-L3" d="M60 90 V160"/>`,
    small(60, 176, 'E (elektrot)'),
    `<path class="w-L3" d="M296 90 V130"/>`,
    small(296, 146, 'P (gerilim kazığı)'),
    `<path class="w-L3" d="M440 90 V130"/>`,
    small(440, 146, 'C (akım kazığı)'),
    `<path class="sk-s" d="M232 56 V70 H60 V90 M250 56 V76 H296 V90 M268 56 V64 H440 V90"/>`,
    `<path class="sk-s hb-dash" d="M60 190 H440 M60 184 V196 M440 184 V196 M296 184 V196"/>`,
    small(178, 204, '%62 · D'),
    small(368, 204, '%38 · D'),
    small(240, 218, 'D: E–C arası (elektrot boyunun en az 5 katı, tipik 20–40 m)'),
  ].join(''),
  490,
  228,
);
const fig6 = plot({
  series: [{ fn: (p) => rMeas(p), label: 'ölçülen R' }, { fn: () => m3.Rt, label: `gerçek R = ${fmt(m3.Rt, 1)} Ω`, dash: true, n: 2 }],
  x0: 5,
  x1: 95,
  y0: 15,
  y1: 50,
  xlabel: 'P kazığının konumu (E–C mesafesinin %’si)',
  ylabel: 'R (Ω)',
  vlines: [{ x: 62, label: '%62' }],
  w: 470,
  h: 210,
});

// Şekil 7: ana topraklama barası ve eşpotansiyel
const items = [
  [60, 'temel topraklaması'],
  [110, 'pano PE barası'],
  [160, 'su borusu (metal)'],
  [210, 'gaz borusu (bina içi)'],
];
const items2 = [
  [60, 'kalorifer / tesisat'],
  [110, 'çelik yapı, donatı'],
  [160, 'yıldırımlık iniş'],
  [210, 'anten / data ekran'],
];
const fig7 = svg(
  [
    `<rect class="hb-term" x="185" y="110" width="130" height="44" rx="3"/>`,
    text(250, 128, 'ATB'),
    small(250, 144, 'ana topraklama barası'),
    ...items.map(([y, l]) => `${wire('PE', [[185, 132], [160, y], [140, y]])}${small(134, y + 3, l, 'end')}`),
    ...items2.map(([y, l]) => `${wire('PE', [[315, 132], [340, y], [360, y]])}${small(366, y + 3, l, 'start')}`),
    small(250, 236, 'Tüm iletken parçalar aynı potansiyele bağlanır.'),
  ].join(''),
  500,
  246,
);

// TT'de RCD yoksa gövde gerilimi
const figTT = plot({
  series: [{ fn: (r) => vTT(r), color: '#f59e0b' }],
  x0: 0, x1: 30, y0: 0, y1: 240,
  ticksX: [0, 5, 10, 15, 20, 25, 30], ticksY: [0, 50, 100, 150, 200, 230],
  hlines: [{ y: UL }],
  marks: [2, 10, 20].map((r) => ({ x: r, y: vTT(r), label: `${fmt(vTT(r), 0)} V` })),
  xlabel: 'Evin toprak direnci RA (Ω), işletme topraklaması RB = 2 Ω', ylabel: 'Gövde gerilimi (V)', w: 470, h: 220,
});

// PE dağıtımı: zincir (yanlış) ve ortak klemens (doğru)
const figChain = (() => {
  const half = (x0, bad) => {
    let s = text(x0 + 120, 18, bad ? 'YANLIŞ: zincir' : 'DOĞRU: buatta ortak klemens');
    const xs = [40, 120, 200];
    if (bad) {
      s += wire('PE', [[x0 + 1, 108], [x0 + 15, 108]]);
      xs.forEach((dx, i) => {
        const x = x0 + dx;
        s += `<rect class="${i === 1 ? 'sk-s hb-dash' : 'sk-s'}" x="${x - 25}" y="76" width="50" height="44" rx="4"/>` + small(x, 70, `cihaz ${i + 1}`);
        if (i < 2) s += i === 0 ? wire('PE', [[x + 25, 108], [x + 55, 108]]) : `<path class="sk-s hb-dash" d="M${x + 25} 108 H${x + 55}"/>`;
      });
      s += small(x0 + 120, 100, 'söküldü') + `<path class="sk-a" d="M${x0 + 154} 101 l12 14 M${x0 + 166} 101 l-12 14"/>`;
      s += small(x0 + 120, 142, 'Cihaz 2 sökülünce') + small(x0 + 120, 154, 'cihaz 3 topraksız kalır.');
    } else {
      s += wire('PE', [[x0 + 4, 46], [x0 + 200, 46]]);
      xs.forEach((dx, i) => {
        const x = x0 + dx;
        s += dot(x, 46) + `<circle class="sk-s" style="stroke-width:1" cx="${x}" cy="46" r="9"/>`;
        s += `<rect class="${i === 1 ? 'sk-s hb-dash' : 'sk-s'}" x="${x - 26}" y="86" width="52" height="34" rx="4"/>`;
        s += i === 1 ? small(x, 106, 'söküldü') : wire('PE', [[x, 55], [x, 86]]) + small(x, 106, `cihaz ${i + 1}`);
      });
      s += small(x0 + 120, 142, 'Her cihaz ucunu buattan alır;') + small(x0 + 120, 154, 'biri sökülse de ötekiler toprakta kalır.');
    }
    return s;
  };
  return svg(half(4, false) + half(254, true), 498, 164);
})();

// Wenner yöntemi: eşit aralıklı dört kazık
const figWenner = (() => {
  let s = `<path class="sk-s" d="M10 92 H490"/>`;
  s += box(190, 14, 120, 36) + text(250, 30, 'Ölçer') + small(250, 43, 'C1  P1  P2  C2');
  const xs = [70, 190, 310, 430];
  xs.forEach((x, i) => { s += `<path class="w-L3" d="M${x} 92 V124"/>` + small(x, 138, ['C1 (akım)', 'P1 (gerilim)', 'P2 (gerilim)', 'C2 (akım)'][i]); });
  s += `<path class="sk-s" d="M206 50 V62 H70 V92 M232 50 V74 H190 V92 M268 50 V74 H310 V92 M294 50 V62 H430 V92"/>`;
  s += `<path class="sk-s hb-dash" d="M70 156 H430 M70 150 V162 M190 150 V162 M310 150 V162 M430 150 V162"/>`;
  s += [130, 250, 370].map((x) => text(x, 174, 'a')).join('');
  s += small(250, 192, 'Kazıklar aynı çizgide, aralar eşit; çakma derinliği a’nın yirmide birini geçmesin.');
  return svg(s, 500, 200);
})();

// ---------------------------------------------------------------- tablolar
const rhoRows = [
  ['Bataklık, turbalık', '≈ 30', 'çok iyi'],
  ['Killi toprak, tarla toprağı', '≈ 100', 'iyi'],
  ['Kumlu killi toprak', '≈ 150', 'orta'],
  ['Nemli kum', '≈ 200', 'orta'],
  ['Nemli çakıl', '≈ 500', 'zayıf'],
  ['Kuru kum ya da çakıl', '≈ 1000', 'kötü'],
  ['Taşlık, kaya', '≈ 3000 ve üstü', 'çok kötü'],
];
const raRows = [10, 30, 100, 300, 500].map((mA) => [`${mA} mA`, `${fmt(raMax(mA), 0)} Ω`]);
const peRows = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120].map((S) => [sNum(S), sNum(peOf(S))]);
const elRows = [
  ['Çubuk (kazık), boy L', 'R ≈ ρ / L', `ρ = 100 Ω·m, L = 2 m → ≈ ${fmt(rodApprox(100, 2), 0)} Ω`],
  ['Çubuk, daha doğru', 'R = ρ / (2πL) · ln(4L / d)', `aynı, d = 20 mm → ≈ ${fmt(rodExact(100, 2, 0.02), 0)} Ω`],
  ['Yatay şerit, boy L', 'R ≈ 2ρ / L', `ρ = 100 Ω·m, L = 20 m → ≈ ${fmt(stripApprox(100, 20), 0)} Ω`],
  ['Temel topraklaması, taban alanı A', 'R ≈ 2ρ / (π · D), D = 1,13 · √A', `ρ = 100 Ω·m, A = ${tf.A} m² → ≈ ${fmt(tf.R, 1)} Ω`],
  ['n adet paralel kazık', 'Rn ≈ R1 / (n · η)', 'η ≈ 0,7–0,9 (aralık ≥ kazık boyu ise)'],
];

export default {
  sections: [
    {
      id: 'neden',
      title: 'Neden topraklama?',
      blocks: [
        { p: 'Topraklama, elektrik tesisatının görünmeyen ama en hayati parçasıdır. Lambalar yanar, prizler çalışır; topraklama hattı yıllarca hiçbir iş yapmıyor gibi durur. Ta ki bir çamaşır makinesinin rezistansı gövdeye kaçana, bir su ısıtıcısının kablosu ezilene kadar. O anda topraklama, arıza akımına güvenli bir dönüş yolu sağlar ve koruma elemanının açmasını mümkün kılar. Topraklama yoksa o yolu insan vücudu oluşturur.' },
        { p: 'Önce malzemeyi tanı: kazık, şerit, klemens ve ana topraklama barası sahada böyle görünür.' },
        { gallery: 'topraklama' },
        { h: 'Dokunma gerilimi ve arıza akımının yolu' },
        { p: 'Bir cihazın metal gövdesine faz iletkeni değdiğinde gövde gerilim kazanır. Bu gövdeye dokunan ve ayakları yerde olan bir insanın el ile ayak arasındaki gerilime **dokunma gerilimi** denir. Normal kuru ortamda sürekli olarak katlanılabilecek dokunma gerilimi sınırı yaygın olarak **50 V AC** kabul edilir (ıslak ve özel ortamlarda daha düşük; örneğin 25 V). Koruma iletkeni gövdeyi kaynağa ya da toprağa düşük dirençle bağladığında iki şey olur: arıza akımı büyük olur ve koruma elemanı hızla açar; açana kadar geçen kısa sürede de gövde gerilimi sınırlı kalır.' },
        { fig: fig1, caption: 'Solda koruma iletkeni yok: arıza akımı insan vücudu üzerinden toprağa geçer, sigorta açacak kadar büyük değildir. Sağda gövde PE ile bağlı: büyük arıza akımı PE üzerinden kaynağa döner, koruma elemanı hızla açar.' },
        { p: 'Aynı devreyi şimdi kendin dene: gövdeye faz değdir, sonra sırayla toprak hattını ve kaçak akım rölesini çıkar; gövdenin gerilimine ve hangi elemanın açtığına bak.' },
        { live: 'govde-kacagi' },
        { box: 'note', text: 'Sık bir yanlış: "Topraklama kaçağı toprağa akıtır, biter." TN sistemde arıza akımının hemen hemen tamamı topraktan değil, **PE iletkeninden trafoya** döner. Bu yüzden prizin toprak ucu, bahçeye çakılmış bir kazığa değil, panonun PE barasına kesintisiz bağlı olmalıdır.' },
        { list: [
          '**Koruma topraklaması:** cihaz gövdelerinin koruma iletkeni (PE) ile topraklanmış noktaya bağlanması. Amaç insanı korumaktır.',
          '**İşletme topraklaması:** trafonun yıldız noktasının (nötrünün) topraklanması. Dağıtım şirketinin sorumluluğundadır; şebekenin toprağa göre kararlı kalmasını sağlar.',
          '**Fonksiyonel topraklama:** bazı elektronik cihazların doğru çalışması (ekranlama, gürültü bastırma) için yapılan topraklama.',
          '**Yıldırım topraklaması:** yıldırım akımını toprağa dağıtan sistem; bina topraklamasıyla birleştirilir.',
        ] },
        { p: 'Topraklama tek başına yetmez; **otomatik açma** ile birlikte çalışır. Koruma iletkeni arıza akımına yol açar, sigorta ya da kaçak akım rölesi bu akımı algılayıp devreyi keser. Bu yüzden topraklama tasarımı, koruma elemanı seçimiyle birlikte düşünülür (bkz. **Sigortalar, kaçak akım ve aşırı gerilim** bölümü).' },
        { table: { head: ['Devre (230 V)', 'TN sistem azami açma süresi', 'TT sistem azami açma süresi'], rows: [
          ['Son devreler ≤ 32 A (priz, aydınlatma linyesi)', '0,4 s', '0,2 s'],
          ['Dağıtım devreleri ve > 32 A son devreler', '5 s', '1 s'],
        ] } },
        { box: 'note', text: 'Tablodaki süreler TS HD 60364-4-41 tabanlı yaygın değerlerdir. Tesisatına uygulanacak kesin koşulları Elektrik Tesislerinde Topraklamalar Yönetmeliği’nin ve Elektrik İç Tesisleri Yönetmeliği’nin güncel sürümünden kontrol et.' },
        { box: 'warn', text: 'Topraklama iletkenine, ana topraklama barasına ya da topraklama elektrotuna yapılan işler, tesis enerjiliyken tehlikeli olabilir: arıza sırasında bu iletkenlerde de gerilim oluşur. Ana toprak bağlantısını sökmeden önce **bütün tesisin** enerjisini kes; bağlantı geri takılıp sıkılmadan enerji verme. Fırtınada bu bağlantılara dokunma. Sayaç öncesi ve bina girişi bağlantıları yetkili kişi işidir.' },
      ],
    },
    {
      id: 'sistemler',
      title: 'Şebeke sistemleri: TN-S, TN-C, TN-C-S, TT, IT',
      blocks: [
        { p: 'Bir tesisatın topraklama düzeni iki harfle (bazen ek harflerle) tanımlanır. Bu harfler, arıza akımının hangi yoldan döneceğini ve hangi koruma elemanının kullanılacağını belirler.' },
        { table: { head: ['Harf', 'Konum', 'Anlamı'], rows: [
          ['T (birinci harf)', 'kaynak', 'kaynağın (trafo) bir noktası, genellikle yıldız noktası doğrudan topraklı (Fransızca *terre*)'],
          ['I (birinci harf)', 'kaynak', 'kaynak topraktan yalıtılmış ya da yüksek empedans üzerinden topraklı'],
          ['T (ikinci harf)', 'tesis', 'cihaz gövdeleri, kaynaktan bağımsız ayrı bir toprak elektrotuna bağlı'],
          ['N (ikinci harf)', 'tesis', 'cihaz gövdeleri, kaynağın topraklı noktasına (nötre) koruma iletkeniyle bağlı'],
          ['S (ek)', 'iletkenler', 'nötr (N) ve koruma (PE) ayrı iletkenler'],
          ['C (ek)', 'iletkenler', 'nötr ve koruma tek iletkende birleşik: PEN'],
        ] } },
        { fig: fig2, caption: 'TN sistemleri: TN-S’de N ve PE baştan ayrı; TN-C’de birleşik PEN iletkeni; TN-C-S’de PEN bina girişinde N ve PE’ye ayrılır ve ayrım noktası ayrıca topraklanır.' },
        { h: 'TN sistemleri' },
        { list: [
          '**TN-S:** nötr ve koruma iletkeni trafodan itibaren ayrıdır. En temiz sistemdir; elektromanyetik uyumluluk bakımından iyidir. Kendi trafosu olan sanayi tesislerinde, hastanelerde sık görülür.',
          '**TN-C:** nötr ve koruma işlevi tek bir PEN iletkenindedir. Dağıtım şebekelerinde (havai ve yeraltı hatlarında) yaygındır. Bina içinde, küçük kesitlerde ve son devrelerde **kullanılmaz**: PEN koparsa ondan sonraki tüm gövdeler faz gerilimine çıkabilir. PEN için genellikle en az 10 mm² bakır (16 mm² alüminyum) kesit aranır.',
          '**TN-C-S:** şebeke PEN ile gelir, bina girişinde (ana pano ya da sayaç panosu) N ve PE olarak ikiye ayrılır ve **bir daha birleştirilmez**. Ayrım noktası bina topraklamasına bağlanır. Türkiye’de şehir şebekelerinden beslenen binalarda en sık karşılaşılan düzenlerden biridir.',
        ] },
        { p: 'TN sistemlerde bir faz-gövde arızası, PE üzerinden kaynağa dönen ve neredeyse kısa devre büyüklüğünde bir akım doğurur. Bu yüzden çoğu durumda **otomatik sigorta** arızayı kendisi temizleyebilir; şart, çevrim empedansının yeterince küçük olmasıdır. Yine de prizler ve ıslak hacimler için ek koruma olarak **30 mA RCD** kullanılır.' },
        { h: 'TT sistemi' },
        { p: 'Kaynağın yıldız noktası dağıtım şirketinin işletme topraklamasına (RB), tesisin gövdeleri ise tesise ait ayrı bir toprak elektrotuna (RA) bağlıdır. Arıza akımı toprak üzerinden döner: RA + RB yolunda akım çoğu zaman birkaç ila birkaç on amperdir. Bu akım otomatik sigortayı manyetik bölgede açtırmaya yetmez; bu yüzden **TT sistemde kaçak akım rölesi zorunludur**. Kırsal bölgelerde, havai hatla beslenen müstakil yapılarda ve şebekenin PEN iletkenine güvenilemeyen yerlerde kullanılır.' },
        { fig: fig3, caption: 'TT: gövdeler tesisin kendi elektrotuna (RA) bağlı, kaynak ayrı topraklı (RB). IT: kaynak topraktan yalıtılmış ya da yüksek empedans üzerinden bağlı; gövdeler topraklı.' },
        { h: 'IT sistemi' },
        { p: 'Kaynak topraktan yalıtılmıştır (ya da yüksek bir empedans üzerinden topraklıdır). İlk faz-toprak arızasında arıza akımı çok küçüktür ve devrenin açılması gerekmez; tesis çalışmaya devam eder. Bu yüzden ameliyathaneler, yoğun bakım üniteleri ve kesintinin tehlikeli olduğu bazı endüstriyel süreçlerde kullanılır. Karşılığında **yalıtım izleme cihazı** zorunludur: ilk arıza uyarı verir ve hızla giderilmelidir, çünkü ikinci arıza fazlar arası kısa devreye dönüşür.' },
        { table: { head: ['Sistem', 'Arıza akımı yolu', 'Temel koruma', 'Avantaj', 'Dikkat'], rows: [
          ['TN-S', 'PE üzerinden kaynağa', 'MCB/sigorta + 30 mA RCD (ek)', 'büyük arıza akımı, hızlı açma, iyi EMC', 'çevrim empedansı kontrolü'],
          ['TN-C', 'PEN üzerinden', 'MCB/sigorta', 'az iletken (şebekede)', 'bina içinde kullanılmaz; PEN kopması tehlikesi; RCD çalışmaz'],
          ['TN-C-S', 'girişe kadar PEN, sonra PE', 'MCB/sigorta + RCD', 'şebekeyle uyumlu, yaygın', 'ayrım sonrası N-PE asla birleşmez'],
          ['TT', 'toprak üzerinden (RA + RB)', 'RCD zorunlu', 'şebeke PEN arızasından bağımsız', 'RA ölçülmeli, RCD düzenli test edilmeli'],
          ['IT', 'ilk arızada çok küçük', 'yalıtım izleme + ikinci arızada açma', 'kesintisiz çalışma', 'uzman tasarım ve bakım ister'],
        ] } },
        { h: 'Türkiye’de konutlarda uygulama' },
        { p: 'Türkiye’de dağıtım şebekeleri genellikle trafo yıldız noktası doğrudan topraklı olarak işletilir; binalara besleme çoğunlukla **PEN iletkenli** gelir ve bina girişinde **TN-C-S** düzenine geçilir. Bazı bölgelerde, özellikle havai hatla beslenen yerlerde ya da şebeke işletmecisinin koşuluna bağlı olarak **TT** uygulanır. Hangi sistemin uygulanacağı tek başına elektrikçinin seçimi değildir: **projede ve dağıtım şirketinin (şebeke işletmecisinin) bağlantı koşulunda belirtilen sistem esastır.** İşe başlamadan önce mevcut binanın sistemini projeden ve sayaç/ana pano bağlantısından öğren.' },
        { box: 'mistake', text: 'TN-C-S sistemde N ve PE’yi ayrıldıktan sonra daire panosunda yeniden birleştirmek. Bu, nötr akımının bir kısmının koruma iletkeni, su boruları ve metal yapılar üzerinden akmasına, RCD’nin sürekli atmasına ve elektromanyetik gürültüye yol açar. N ve PE yalnız bir kez, projede belirtilen ayrım noktasında ayrılır.' },
      ],
    },
    {
      id: 'elektrotlar',
      title: 'Topraklama elektrotları ve topraklama direnci',
      blocks: [
        { p: 'Toprak elektrotu, tesisi fiziksel olarak toprağa bağlayan metal parçadır. İyi bir elektrot geniş yüzeyle toprağa temas eder, korozyona dayanır, mekanik olarak sağlamdır ve ölçülebilir, bakımı yapılabilir bir bağlantı noktasıyla panoya bağlanır.' },
        { fig: fig4, caption: 'Başlıca elektrot türleri: beton temele gömülü temel topraklaması (filizle dışarı alınır), düşey çubuk (kazık) elektrot ve yatay şerit/halka elektrot.' },
        { h: 'Kaç ohm olmalı?' },
        { p: 'Müşteri de denetçi de hep aynı soruyu sorar. Tek bir "doğru ohm" yoktur; istenen değer, topraklamanın **ne iş yaptığına** bağlıdır.' },
        { table: { head: ['Yer', 'Aranan koşul', 'Pratikte'], rows: [
          ['TN sistemde ev, iş yeri', 'elektrot direnci değil, çevrim empedansı: Zs · Ia ≤ 230 V', 'temel topraklaması zaten birkaç ohm çıkar; asıl prizdeki Zs’ye bak'],
          ['TT sistemde ev', 'RA · IΔn ≤ 50 V', '30 mA için 1667 Ω yeterli görünür, ama kuraklıkta büyür; hedef onlarca ohm ya da altı'],
          ['Yıldırımlık', 'standart 10 Ω’un altını tavsiye eder', 'kısa ve düz iniş, halka elektrot dirençten daha önemlidir'],
          ['Trafonun işletme topraklaması', 'dağıtım şirketinin değeri; yaygın istek 2 Ω’un altı', 'senin işin değil, ölçme ve sökme'],
          ['Jeneratör, haberleşme, asansör', 'proje ve üretici ne yazıyorsa', 'ayrı kazık çakıp bırakma; ana baraya bağla'],
        ] } },
        { h: 'Temel topraklaması' },
        { p: 'Yeni binalarda en iyi ve en ekonomik çözümdür. Bina temelinin betonuna, temel boyunca kapalı bir halka oluşturacak şekilde **galvanizli çelik şerit** (yaygın olarak 30×3,5 mm) ya da yuvarlak çelik iletken yerleştirilir. Beton nemi tuttuğu ve çok geniş bir yüzeyle toprağa değdiği için direnci düşüktür, korozyona karşı da korunur.' },
        { steps: [
          'Temel betonu dökülmeden önce, temel donatısının alt kısmında, betonla her yönden en az birkaç cm örtülecek şekilde şeridi yerleştir; şerit "dik" (kenarı aşağı bakacak) konursa beton altında boşluk kalmaz.',
          'Şeridi yaklaşık her 2 m’de bir donatıya bağla; ekleri kama/klemens ya da kaynakla yap ve bindirme boyunu yeterli tut.',
          'Ana topraklama barasının, yıldırımlık iniş iletkenlerinin ve gerekirse asansör, kazan dairesi gibi noktaların yakınından **bağlantı filizleri** (bağlantı uçları) dışarı çıkar; filizleri iş bitene kadar korumaya al ve işaretle.',
          'Beton dökülmeden önce sürekliliği ölç ve fotoğrafla belgele; döküldükten sonra hata düzeltilemez.',
          'Bodrumda su yalıtımı (bohçalama) varsa temel topraklaması yalıtımın içinde kalır ve toprakla temasını kaybeder; bu durumda yalıtımın dışında, temel altında ayrı bir halka elektrot projeye göre eklenir.',
        ] },
        { checklist: { id: 'topraklama-beton-oncesi', title: 'Beton dökülmeden önce', items: [
          'Şerit temel boyunca kapalı halka yapıyor',
          'Şerit dik duruyor, altında ve yanında beton için boşluk var',
          'Yaklaşık her 2 m’de donatıya bağlandı',
          'Ekler klemens ya da kaynak; bağ teliyle bırakılmış ek yok',
          'Filizler ana bara, asansör, kazan dairesi ve yıldırımlık inişlerine denk geliyor',
          'Bohçalama varsa dışarıda ayrı halka elektrot döşendi',
          'Filizler arasında süreklilik ölçüldü ve yazıldı',
          'Metreyle birlikte fotoğraf çekildi, yapı denetimine haber verildi',
        ] } },
        { h: 'Çubuk (kazık) elektrot' },
        { p: 'Mevcut binalarda ya da ek elektrot gerektiğinde kullanılır. Bakır kaplı çelik ya da galvanizli çelik çubuklar, genellikle 1,5–3 m boyunda, gerekirse eklenerek daha derine çakılır. Toprak direnci derinlikle çoğunlukla azalır (nemli katmanlara ulaşılır), bu yüzden tek uzun kazık çoğu zaman iki kısa kazıktan iyidir. Kazık başına ölçüm yapılabilen bir **muayene kutusu** konur.' },
        { h: 'Şerit ve levha elektrot' },
        { p: 'Yatay şerit, binanın çevresinde yaklaşık 0,5–1 m derinlikte halka olarak ya da bir yönde uzatılarak döşenir. Kayalık ve sığ zeminlerde kazık çakılamadığında iyi bir seçenektir. Levha elektrotlar eskiden yaygındı; aynı malzemeyle şerit ya da kazık genellikle daha düşük direnç verir.' },
        { h: 'Toprak özdirenci' },
        { p: 'Elektrot direncini belirleyen en önemli etken **toprak özdirencidir** (ρ, Ω·m). Nem, tuzluluk, sıcaklık ve toprak türüne göre büyük ölçüde değişir; aynı arsada mevsime göre iki-üç kat fark görülebilir. Donmuş ve kurumuş toprakta özdirenç keskin biçimde artar; bu yüzden elektrotlar don derinliğinin altına inmelidir.' },
        { table: { head: ['Toprak türü', 'Tipik özdirenç ρ (Ω·m)', 'Topraklama için'], rows: rhoRows } },
        { h: 'Özdirenci sahada ölç: dört kazık (Wenner)' },
        { p: 'Tablo yalnız fikir verir; aynı mahallede iki arsa üç kat farklı çıkabilir. Kazık siparişi vermeden önce özdirenci dört uçlu toprak ölçerle ölç. Kazıkları eşit aralıkla (a) çak; ölçüm, yaklaşık a derinliğine kadar olan toprağı temsil eder. 2 m’lik kazık çakacaksan a = 2 m al, sonra a = 4 m ile tekrarla: değer düşüyorsa derine inmek kazandırır.' },
        { fig: figWenner, caption: 'Wenner yöntemi: dıştaki iki kazıktan akım verilir, içteki ikisi arasında gerilim ölçülür. Ölçer R’yi gösterir, özdirenci sen hesaplarsın.' },
        { formula: 'ρ = 2 · π · a · R', where: 'a: kazıklar arası uzaklık (m), R: ölçerin gösterdiği direnç (Ω), ρ: ortalama özdirenç (Ω·m).' },
        { example: { title: 'Ölçümden kazık sayısına', q: `Arsada a = ${w1.a} m ile R = ${fmt(w1.R, 1)} Ω okudun. ${t2.L} m’lik tek kazık kaç ohm verir?`, given: [`a = ${w1.a} m`, `R = ${fmt(w1.R, 1)} Ω`, `L = ${t2.L} m`], steps: [
          `ρ = 2 · π · ${w1.a} · ${fmt(w1.R, 1)} = **${fmt(w1.rho, 0)} Ω·m**: tabloda kumlu killi toprağa denk gelir.`,
          `Tek kazık: R1 ≈ ρ / L = ${fmt(w1.rho, 0)} / ${t2.L} = **${fmt(w1.rho / t2.L, 0)} Ω**.`,
          `TT’de 30 mA röleyle bu değer koşulu sağlar (≤ ${fmt(t1.ra30, 0)} Ω). Projede ${t2.Rh} Ω isteniyorsa tek kazık yetmez; aşağıdaki örneğe bak.`,
        ], result: `Özdirenç ${fmt(w1.rho, 0)} Ω·m, tek kazık yaklaşık ${fmt(w1.rho / t2.L, 0)} Ω.` } },
        { h: 'Yaklaşık direnç formülleri' },
        { p: 'Aşağıdaki formüller **kaba tahmin** içindir: tek düze toprak, tek elektrot ve ideal koşullar varsayılır. Ön boyutlandırmada, kaç kazık gerekeceğini kestirmede işe yarar; gerçek değer **mutlaka ölçülür**.' },
        { table: { head: ['Elektrot', 'Yaklaşık formül', 'Örnek'], rows: elRows } },
        { p: 'Paralel kazıklarda kazıklar birbirinin "etki alanına" girer; bu yüzden iki kazık direnci tam yarıya indirmez. Kazıklar arası mesafe en az kazık boyu kadar (tercihen iki katı) olmalıdır; η kullanım katsayısı bu karşılıklı etkiyi kabaca temsil eder.' },
        { example: {
          title: 'Kaç kazık gerekir?',
          q: `Kumlu killi bir arsada (ρ ≈ ${t2.rho} Ω·m) projede tesis topraklama direncinin ${t2.Rh} Ω’u geçmemesi isteniyor. ${t2.L} m’lik kazıklarla kaç kazık gerekir? Alternatif olarak ${t2.strip} m’lik yatay şerit ne verir?`,
          given: [`ρ = ${t2.rho} Ω·m`, `L = ${t2.L} m`, `hedef R ≤ ${t2.Rh} Ω`, `η ≈ ${fmt(t2.eta, 1)} (aralık ≥ 2 · L)`],
          steps: [
            `Tek kazık (yaklaşık): R1 ≈ ρ / L = ${t2.rho} / ${t2.L} = ${fmt(t2.r1, 0)} Ω. Daha doğru formülle (d = 20 mm): ${fmt(t2.r1x, 1)} Ω; yaklaşık formül makul.`,
            `Gereken kazık sayısı: n ≥ R1 / (η · Rhedef) = ${fmt(t2.r1, 0)} / (${fmt(t2.eta, 1)} · ${t2.Rh}) = ${fmt(t2.nRaw, 1)} → ${t2.n} kazık.`,
            `${t2.n} kazıkla tahmini direnç: ${fmt(t2.r1, 0)} / (${t2.n} · ${fmt(t2.eta, 1)}) = ${fmt(t2.rn, 1)} Ω.`,
            `Yatay şerit: R ≈ 2ρ / L = 2 · ${t2.rho} / ${t2.strip} = ${fmt(t2.rs, 1)} Ω.`,
          ],
          result: `Yaklaşık ${t2.n} kazık gerekir (aralıklı, şeritle birbirine bağlı); ${t2.strip} m’lik şerit tek başına yaklaşık ${fmt(t2.rs, 1)} Ω verir. Bu kadar çok kazık gerekiyorsa şerit/halka elektrot ya da daha derin kazık daha ekonomiktir. Sonuç her durumda ölçümle doğrulanır.`,
        } },
        { calc: { title: 'Kaç kazık çakacağım?', inputs: [
          { k: 'a', label: 'Wenner kazık aralığı a', v: 2, unit: 'm' },
          { k: 'R', label: 'Ölçerin gösterdiği R', v: 11.9, unit: 'Ω' },
          { k: 'L', label: 'Çakılacak kazığın boyu', v: 2, unit: 'm' },
          { k: 'h', label: 'Projede istenen direnç', v: 20, unit: 'Ω' },
        ], out: ({ a, R, L, h }) => {
          if (!(a > 0) || !(R > 0) || !(L > 0) || !(h > 0)) return 'Bütün değerler sıfırdan büyük olmalı.';
          const rho = wen(a, R);
          const r1 = rodExact(rho, L, 0.02);
          const n = r1 <= h ? 1 : Math.ceil(r1 / (0.8 * h));
          const s = (2 * rho) / h;
          return `Özdirenç ≈ **${fmt(rho, 0)} Ω·m**; tek kazık (20 mm çap) ≈ ${fmt(r1, 0)} Ω.\nGereken: **${n} kazık**${n > 1 ? `, aralarında en az ${fmt(2 * L, 1)} m (kullanım katsayısı 0,8 alındı)` : ''}. Aynı işi yaklaşık ${fmt(s, 0)} m yatay şerit de görür.\n${n > 6 ? 'Bu kadar kazık yerine daha derin kazık ya da halka şerit düşün. ' : ''}Ön hesaptır; bitince ölç.`;
        } } },
        { box: 'mistake', text: 'Toprak direncini düşürmek için kazığın çevresine tuz ya da kimyasal dökmek. Etki geçicidir, yağmurla yıkanır ve elektrotu hızla aşındırır. Direnç yüksekse elektrotu derinleştir, kazık sayısını artır ya da şerit ekle; gerekirse üreticisinin önerdiği kalıcı iletken dolgu malzemeleri kullanılır.' },
        { box: 'tip', text: 'Kazıkları muayene kutusu içinde bitir ve bağlantıyı ölçüm klemensiyle yap. Yıllar sonra gelen elektrikçi, bağlantıyı söküp kazığı tek başına ölçebilmelidir.' },
      ],
    },
    {
      id: 'tt-tn-kosul',
      title: 'Koruma koşulları: TT’de RA, TN’de çevrim empedansı',
      blocks: [
        { h: 'TT sistemde koşul' },
        { p: 'TT sistemde arıza anında gövde gerilimi, arıza akımının tesis elektrotu direnci RA üzerinde oluşturduğu gerilimdir. Kaçak akım rölesi IΔn’de kesin açtığına göre, bu akımda gövde gerilimi 50 V’u geçmemelidir:' },
        { formula: 'R<sub>A</sub> · I<sub>Δn</sub> ≤ 50 V → R<sub>A,maks</sub> = 50 V / I<sub>Δn</sub>', where: 'RA: tesis toprak elektrotu ve koruma iletkeni direncinin toplamı (Ω); IΔn: kaçak akım rölesinin anma kaçak akımı (A); 50 V: normal koşullarda izin verilen sürekli dokunma gerilimi.' },
        { table: { head: ['RCD anma kaçak akımı IΔn', 'İzin verilen azami RA'], rows: raRows } },
        { example: {
          title: 'TT sistemde izin verilen azami RA',
          q: `TT sistemle beslenen bir müstakil evde tüm devreler ${t1.a} mA RCD arkasında; girişte ayrıca ${t1.b} mA S tipi RCD var. Koruma koşulu için izin verilen azami toprak direnci nedir? Ölçüm 85 Ω çıktıysa tesis uygun mu?`,
          given: ['UL = 50 V', `IΔn = ${t1.a} mA ve ${t1.b} mA`, 'RA,ölçülen = 85 Ω'],
          steps: [
            `${t1.a} mA için: RA ≤ 50 / 0,030 = ${fmt(t1.ra30, 0)} Ω.`,
            `${t1.b} mA için: RA ≤ 50 / 0,300 = ${fmt(t1.ra300, 0)} Ω. Girişteki röle de koruma görevi yapacaksa daha sıkı olan bu değer geçerlidir.`,
            `Ölçülen 85 Ω < ${fmt(t1.ra300, 0)} Ω < ${fmt(t1.ra30, 0)} Ω → koşul her iki röle için de sağlanır.`,
            'Ancak toprak direnci mevsimle değişir, elektrot zamanla aşınır. Bu yüzden uygulamada formülün verdiği sınırın çok altında bir değer hedeflenir ve projede istenen değere uyulur.',
          ],
          result: `30 mA için azami ${fmt(t1.ra30, 0)} Ω, 300 mA için azami ${fmt(t1.ra300, 0)} Ω. 85 Ω koşulu sağlar; yine de projede istenen hedef değer ve kuru mevsim koşulu dikkate alınmalıdır.`,
        } },
        { h: 'TT’de röle olmazsa ne olur?' },
        { p: `"Topraklamam iyi, röleye gerek yok" sözünün hesabı: ev direnci RA ile trafonun işletme topraklaması RB seri bağlıdır, 230 V ikisi arasında dirençleri oranında paylaşılır. RB çok küçük olduğundan gerilimin neredeyse tamamı **evin gövdelerinde** kalır. Gövdeyi yalnız topraklamayla 50 V’un altında tutmak için RA’nın ${fmt(t5.ra50, 2)} Ω’dan küçük olması gerekirdi; bir evde bu mümkün değildir.` },
        { fig: figTT, caption: 'Kesikli çizgi 50 V sınırı. Toprak direnci 2 Ω gibi çok iyi bir değerde bile gövde 115 V’ta kalır; TT’de insanı koruyan toprağın kendisi değil, onunla birlikte çalışan kaçak akım rölesidir.' },
        { example: { title: 'Rölesiz TT evde gövde kaçağı', q: `RA = ${t5.ra} Ω, RB = ${RB} Ω, priz hattı B16, kaçak akım rölesi yok. Çamaşır makinesinin gövdesine faz değdi. Ne olur? 30 mA röle olsaydı?`, given: [`RA = ${t5.ra} Ω`, `RB = ${RB} Ω`, 'U₀ = 230 V'], steps: [
          `Arıza akımı: 230 / (${t5.ra} + ${RB}) = **${fmt(t5.I, 1)} A**. B16 bunu sıradan yük sanır, hiç açmaz.`,
          `Gövde gerilimi: ${fmt(t5.I, 2)} · ${t5.ra} = **${fmt(t5.V, 0)} V**, saatlerce.`,
          `30 mA röle varsa: ${fmt(t5.I * 1000, 0)} mA, 5 · IΔn = 150 mA’in çok üstünde; röle 40 ms içinde açar.`,
        ], result: `Rölesiz TT evde topraklı gövde ${fmt(t5.V, 0)} V’ta kalır ve sigorta susar. Röleyle aynı arıza 40 ms sürer.` } },
        { box: 'warn', text: 'TT sistemde koruma tamamen kaçak akım rölesine dayanır. RCD arızalanırsa ya da iptal edilirse, gövdesine faz kaçan bir cihaz saatlerce 100 V’un üstünde gerilimde kalabilir ve sigorta bunu görmez. TT tesiste RCD testi her zamankinden daha önemlidir.' },
        { h: 'TN sistemde koşul: çevrim empedansı' },
        { p: 'TN sistemde arıza akımı faz iletkeni, arıza noktası, koruma iletkeni ve kaynak üzerinden döner. Bu yolun toplam empedansına **arıza çevrim empedansı (Zs)** denir. Koruma elemanının gereken sürede açması için:' },
        { formula: 'Z<sub>s</sub> · I<sub>a</sub> ≤ U<sub>0</sub>', where: 'U0: faz-toprak gerilimi (230 V), Ia: koruma elemanının gereken sürede (son devrelerde 0,4 s) açmasını sağlayan akım. MCB’de manyetik eşiğin üst sınırı: B için 5·In, C için 10·In.' },
        { example: {
          title: 'B16 ve C16 için azami çevrim empedansı',
          q: `TN-C-S sistemde bir priz devresi ${t4.In} A otomatik sigortayla korunuyor. Prizde ölçülen çevrim empedansı 1,9 Ω. B${t4.In} ve C${t4.In} için koşul sağlanır mı?`,
          given: ['U0 = 230 V', `In = ${t4.In} A`, 'Zs,ölçülen = 1,9 Ω'],
          steps: [
            `B${t4.In}: Ia = 5 · ${t4.In} = ${5 * t4.In} A → Zs,maks = 230 / ${5 * t4.In} = ${fmt(t4.zsB, 2)} Ω.`,
            `C${t4.In}: Ia = 10 · ${t4.In} = ${10 * t4.In} A → Zs,maks = 230 / ${10 * t4.In} = ${fmt(t4.zsC, 2)} Ω.`,
            `Ölçüm 1,9 Ω < ${fmt(t4.zsB, 2)} Ω → B${t4.In} uygundur (ısınma payı için yaklaşık %80 kuralı: ${fmt(0.8 * t4.zsB, 2)} Ω; yine uygun).`,
            `1,9 Ω > ${fmt(t4.zsC, 2)} Ω → C${t4.In} için koşul sağlanmaz; bu devreye C eğrisi takılırsa arızada 0,4 s içinde açma garanti edilemez. RCD varsa ek koruma sağlar ama sigorta seçimi yine düzeltilmelidir.`,
          ],
          result: `B${t4.In} uygun, C${t4.In} uygun değil. Devre C eğrisi gerektiriyorsa kesit büyütülerek ya da hat kısaltılarak Zs düşürülmeli.`,
        } },
        { calc: { title: 'Gövdeye faz değerse ne açar?', inputs: [
          { k: 'sis', label: 'Sistem', v: 1, options: [[1, 'TN (Zs gir)'], [2, 'TT (RA gir)']] },
          { k: 'z', label: 'TN’de Zs, TT’de RA', v: 1.2, unit: 'Ω' },
          { k: 'k', label: 'Sigorta eğrisi', v: 5, options: [[5, 'B'], [10, 'C'], [20, 'D']] },
          { k: 'In', label: 'Sigorta In', v: 16, unit: 'A' },
          { k: 'rcd', label: 'Kaçak akım rölesi', v: 30, options: [[0, 'yok'], [30, '30 mA'], [300, '300 mA']] },
        ], out: (v) => {
          if (!(v.z > 0) || !(v.In > 0)) return 'Direnç ve sigorta değeri sıfırdan büyük olmalı.';
          const tt = Number(v.sis) === 2;
          const i = 230 / (tt ? v.z + RB : v.z);
          const u = tt ? i * v.z : 115;
          const mcbOk = i >= v.k * v.In;
          const id = Number(v.rcd) / 1000;
          const rcdOk = id > 0 && i >= id;
          const n = id > 0 ? i / id : 0;
          const sig = mcbOk ? '**anında açar**' : i > 1.45 * v.In ? 'ancak termikle, geç açar' : '**açmaz**, akımı sıradan yük sanır';
          const rol = id > 0 ? (rcdOk ? `**açar** (en geç ${n >= 5 ? 40 : n >= 2 ? 150 : 300} ms)` : 'açmaz') : 'yok';
          return `Arıza akımı ≈ **${fmt(i, 1)} A**; açılana kadar gövdede ≈ ${fmt(u, 0)} V${tt ? '' : ' (faz ve PE eşit kesitliyse gerilimin yarısı)'}.\nSigorta: ${sig}. Röle: ${rol}.\n${mcbOk || rcdOk ? (mcbOk ? 'Koşul sağlanıyor.' : 'Koruma yalnız röleye kalmış; test butonunu aksatma.') : 'TEHLİKE: gövde gerilimde kalır. Bu tesis böyle kullanılmaz.'}`;
        } } },
        { p: 'Çevrim empedansı tesisat test cihazıyla prizde ya da dağıtım noktasında ölçülür (bkz. **Ölçüm, test ve devreye alma** bölümü). TT sistemde aynı ölçüm, RA + RB toplamının üst sınırı hakkında da fikir verir.' },
      ],
    },
    {
      id: 'espotansiyel',
      title: 'Ana topraklama barası ve eşpotansiyel bağlantı',
      blocks: [
        { p: 'Topraklamanın amacı yalnız arıza akımına yol açmak değil, aynı zamanda bir insanın aynı anda dokunabileceği bütün iletken parçaların **aynı potansiyelde** kalmasını sağlamaktır. Bir elinle buzdolabına, öbür elinle su musluğuna dokunduğunda, bu ikisi arasında gerilim farkı yoksa vücudundan akım geçmez – arızada her ikisi birlikte yükselse bile. Bu ilkeye **eşpotansiyel bağlantı** denir.' },
        { fig: fig7, caption: 'Ana topraklama barası (ATB) ve ana eşpotansiyel bağlantı: temel topraklaması, pano PE barası, metal su, gaz ve kalorifer boruları, çelik yapı, yıldırımlık ve anten/data ekranları tek noktada birleştirilir.' },
        { h: 'Ana topraklama barası (ATB)' },
        { p: 'Ana topraklama barası (ana topraklama klemensi), binanın topraklama sisteminin kalbidir. Genellikle bina girişine, ana panoya ya da sayaç panosuna yakın, erişilebilir bir yerde bulunur. Topraklama iletkeni (elektrottan gelen), ana pano PE barası, ana eşpotansiyel bağlantı iletkenleri ve yıldırımlık bağlantısı burada birleşir. Her bağlantı ayrı klemensle yapılır ve **etiketlenir**; elektrot bağlantısı ölçüm için sökülebilir (ölçüm klemensi) olmalıdır.' },
        { h: 'Ana eşpotansiyel bağlantı' },
        { p: 'Binaya dışarıdan giren ya da bina yapısının parçası olan iletken parçalar (**yabancı iletken kısımlar**) ana topraklama barasına bağlanır:' },
        { list: [
          'Metal su borusu (bina girişinde, sayaçtan sonra; sayacın iki tarafı köprülenir).',
          'Metal gaz borusu (bina tarafında, gaz şirketinin yalıtım parçasından sonra; gaz şirketinin kurallarına uy).',
          'Kalorifer ve klima tesisatının metal boruları.',
          'Binanın çelik konstrüksiyonu ve erişilebilir betonarme donatısı.',
          'Yıldırımlık (dış yıldırım koruma) iniş iletkenleri ve toprak sonlandırma sistemi.',
          'Haberleşme kablolarının metal ekranları, anten direkleri (ilgili kurallara göre).',
        ] },
        { h: 'Tamamlayıcı eşpotansiyel bağlantı (banyo ve ıslak hacimler)' },
        { p: 'Banyo, duş, yüzme havuzu, sauna, hayvan barınakları gibi ıslak ve iletken yerlerde, aynı anda dokunulabilecek gövdeler ve yabancı iletken kısımlar (metal küvet, duş teknesi, metal borular, radyatör) kendi aralarında ve koruma iletkeniyle **tamamlayıcı (yerel) eşpotansiyel bağlantı** ile birleştirilir. Bütün devreler 30 mA RCD ile korunuyorsa ve borular plastikse bazı durumlarda gerekmeyebilir; ama bu karar projeye ve güncel yönetmeliğe göre verilir. Banyo bölgeleri ve kuralları **Özel yerler ve sistemler** bölümündedir.' },
        { h: 'İletken kesitleri' },
        { p: 'Koruma iletkeni (PE) kesiti, faz iletkeni kesitine göre seçilir. Aynı malzemeden olmak koşuluyla yaygın kural şöyledir:' },
        { formula: 'S ≤ 16 mm² → S<sub>PE</sub> = S<br>16 &lt; S ≤ 35 mm² → S<sub>PE</sub> = 16 mm²<br>S > 35 mm² → S<sub>PE</sub> = S / 2', where: 'S: faz iletkeni kesiti. Kablo içinde olmayan ayrı PE iletkeni mekanik korumalıysa en az 2,5 mm², korumasızsa en az 4 mm² bakır olmalıdır.' },
        { table: { head: ['Faz kesiti S (mm², Cu)', 'Asgari PE kesiti (mm², Cu)'], rows: peRows } },
        { table: { head: ['İletken', 'Yaygın asgari kesit (bakır)', 'Not'], rows: [
          ['Ana eşpotansiyel bağlantı iletkeni', 'tesisteki en büyük PE kesitinin yarısı; en az 6 mm²', '25 mm² bakırdan büyüğü genellikle gerekmez'],
          ['Tamamlayıcı eşpotansiyel (gövde–gövde)', 'küçük olan PE kesitinden az değil', 'mekanik korumasızsa en az 4 mm²'],
          ['Tamamlayıcı eşpotansiyel (gövde–yabancı kısım)', 'PE kesitinin yarısı', 'korumalı 2,5 mm², korumasız 4 mm² altına inilmez'],
          ['Topraklama iletkeni (elektrot–ATB)', 'toprak içinde korozyona karşı korumasızsa 25 mm² Cu / 50 mm² çelik; korozyona karşı korumalı, mekanik korumasızsa 16 mm²', 'koruma ve döşeme koşuluna göre değişir; projeye bak'],
        ] } },
        { checklist: { id: 'topraklama-atb-kontrol', title: 'Ana topraklama barası kontrolü', items: [
          'Bara bulundu, önü açık, kapağı ya da kutusu sağlam',
          'Elektrottan gelen iletken var ve ölçüm klemensi alet olmadan açılmıyor',
          'Her iletken kendi vidasında; bir vidada iki uç yok',
          'Su, gaz (bina tarafı) ve kalorifer boruları bağlı',
          'Boru kelepçelerinde boya kazınmış, pas yok',
          'Yıldırımlık topraklaması aynı baraya bağlı',
          'Kesitler uygun: ana eşpotansiyel en az 6 mm²',
          'Her ucun etiketi okunuyor',
          'Panonun PE barasına süreklilik ölçüldü',
        ] } },
        { example: {
          title: 'PE kesiti seçimi',
          q: 'Bir apartmanda üç ayrı hat var: daire linyesi 4 mm², asansör panosu beslemesi 25 mm², ana pano beslemesi 70 mm² (hepsi bakır). Her biri için asgari PE kesitini ve ana eşpotansiyel iletkeninin kesitini bul.',
          given: ['S1 = 4 mm²', 'S2 = 25 mm²', 'S3 = 70 mm²'],
          steps: [
            `4 mm² ≤ 16 → PE = ${sNum(peOf(4))} mm² (kablo içindeki damar faz kesitiyle aynı).`,
            `25 mm² (16 < S ≤ 35) → PE = ${sNum(peOf(25))} mm².`,
            `70 mm² (> 35) → PE = 70 / 2 = ${sNum(peOf(70))} mm².`,
            `Ana eşpotansiyel: en büyük PE’nin yarısı = ${sNum(peOf(70))} / 2 = ${fmt(peOf(70) / 2, 1)} mm² → standart değer 25 mm² (6 mm²’den büyük, 25 mm² sınırını aşmıyor).`,
          ],
          result: `PE: 4 mm² hat için 4 mm², 25 mm² hat için 16 mm², 70 mm² hat için 35 mm². Ana eşpotansiyel iletkeni 25 mm² bakır. Çok damarlı kablo kullanılıyorsa (ör. 4×70+35) kablo yapısının bu kesiti sağladığını kontrol et.`,
        } },
        { fig: figChain, caption: 'Koruma iletkeni cihazların içinden geçerek dağıtılmaz. Ortadaki cihaz ya da priz sökülünce arkasındakiler topraksız kalır ve bunu kimse fark etmez.' },
        { box: 'mistake', text: 'PE iletkenini cihazdan cihaza "zincir" gibi geçirip bir cihazın klemensine iki uç bağlamak. O cihaz söküldüğünde arkasındaki tüm cihazların toprağı kopar. PE bağlantıları buat içinde klemensle birleştirilir; her cihaz kendi ucunu bu ortak noktadan alır.' },
        { box: 'warn', text: 'Koruma iletkeni üzerine **asla** anahtar, sigorta ya da açılabilir bir eleman konmaz. PE iletkeni hiçbir koşulda kesilmemelidir. (Ölçüm klemensi yalnız ölçüm amaçlıdır ve alet ile açılır.)' },
      ],
    },
    {
      id: 'olcum',
      title: 'Topraklama direncinin ölçülmesi ve süreklilik',
      blocks: [
        { p: 'Topraklama direnci hesapla değil, **ölçümle** kanıtlanır. En yaygın yöntem, toprak ölçerle yapılan **3 kazık (düşüm potansiyeli) yöntemidir**. Ölçer, ölçülen elektrot (E) ile uzaktaki bir yardımcı akım kazığı (C) arasında akım geçirir ve aradaki bir gerilim kazığı (P) ile E arasındaki gerilimi ölçer. R = U / I.' },
        { fig: fig5, caption: '3 kazık yöntemi: E ölçülen elektrot, C akım kazığı, P gerilim kazığı. P, E–C mesafesinin yaklaşık %62’sine çakılır.' },
        { h: 'Neden %62?' },
        { p: 'Akım elektrotun çevresinde toprağa yayılırken her elektrot kendi çevresinde bir "etki alanı" oluşturur. P kazığı E’ye çok yakınsa ölçülen değer gerçek dirençten küçük, C’ye çok yakınsa büyük çıkar. Tek düze toprak ve yarı küre elektrot modelinde, ölçülen değerin gerçek dirence eşit olduğu nokta E–C mesafesinin **yaklaşık %61,8’i**dir. Pratikte %62 kuralı buradan gelir. Aşağıdaki grafik, P kazığının konumuna göre ölçülen direnci gösterir: ortada düzleşen bir bölge (plato) vardır ve doğru ölçüm o bölgededir.' },
        { fig: fig6, caption: `P kazığının konumuna göre ölçülen direnç (yarı küre modeli, ρ = ${m3.rho} Ω·m, D = ${m3.D} m). Ölçülen değer %62 civarında gerçek dirence (${fmt(m3.Rt, 1)} Ω) eşit olur; %52 ve %72’de ölçülen değerler ${fmt(rMeas(52), 1)} Ω ve ${fmt(rMeas(72), 1)} Ω.` },
        { h: 'İş adımları' },
        { steps: [
          'Ölçülecek elektrotu tesisattan ayır: ana topraklama barasındaki ölçüm klemensini aç. Bu sırada tesisin koruması kalmaz; **önce bütün tesisin enerjisini kes, kilitle ve etiketle**. Klemens geri sıkılmadan enerji verilmez.',
          'C kazığını E’den uzağa çak: elektrot boyunun en az 5 katı; tek kazık için tipik 20–40 m. Büyük elektrot sistemlerinde (temel topraklaması) mesafe daha fazla olmalıdır.',
          'P kazığını E ile C arasında, düz çizgi üzerinde E’den %62 mesafeye çak.',
          'Kabloları ölçere bağla (E, P, C), kabloların birbirine dolanmamasına dikkat et; ölç.',
          'P kazığını E–C mesafesinin yaklaşık %10’u kadar ileri ve geri (%52 ve %72) taşı, tekrar ölç. Üç değer birbirine yakınsa (ör. %5 içinde) ölçüm geçerlidir; değilse C’yi daha uzağa al.',
          'Ölçüm klemensini tekrar sık; sonucu tarih, hava durumu ve toprak nemiyle birlikte rapora yaz.',
        ] },
        { box: 'tip', text: 'Toprak direnci en kötü değerini kuru yaz aylarında ya da donlu kışta alır. Yağmurdan hemen sonra yapılan ölçüm iyimser sonuç verir; raporda hava koşulunu mutlaka belirt. Kritik tesislerde ölçümü farklı mevsimlerde tekrarla.' },
        { box: 'note', text: 'Şehir içinde kazık çakacak yer yoksa, birbirine paralel çok sayıda topraklama bulunan sistemlerde **kıskaçlı (pens tipi) toprak ölçer** ile elektrot ayrılmadan ölçüm yapılabilir; TT sistemde ise çevrim empedansı ölçümü RA için üst sınır verir. Her yöntemin varsayımları farklıdır; ölçerin kılavuzunu oku.' },
        { checklist: { id: 'topraklama-direnc-olcum', title: 'Toprak direnci ölçümü', items: [
          'Tesisin enerjisi kesildi, kilitlendi; fırtına beklenmiyor',
          'Ölçüm klemensi açıldı, elektrot tek başına kaldı',
          'C kazığı en az 20 m uzakta, P %62’de, üçü bir çizgide',
          'Kazık çevresinde gömülü boru ya da kablo yok (P ve C’yi yanıltır)',
          '%52, %62 ve %72’de üç değer yazıldı; farkları küçük',
          'Klemens geri takıldı, sıkıldı, **sonra** enerji verildi',
          'Tarih, hava, toprağın nemi, cihazın kalibrasyon tarihi rapora yazıldı',
        ] } },
        { h: 'Ne sıklıkla ölçülür?' },
        { p: 'Elektrik Tesislerinde Topraklamalar Yönetmeliği, işletme sırasında yapılacak denetimler için en uzun aralıkları verir. İş yerlerinde iş ekipmanları yönetmeliği nedeniyle genel uygulama **yılda birdir**.' },
        { table: { head: ['Tesis', 'En uzun ölçüm aralığı'], rows: [
          ['Elektrik üretim, iletim ve dağıtım tesisleri (hatlar hariç)', '2 yıl'],
          ['Enerji nakil ve dağıtım hatları', '5 yıl'],
          ['Sanayi tesisleri ve ticaret merkezleri', 'topraklama tesisatı 1 yıl, diğer muayeneler 2 yıl'],
          ['Sabit işletme elemanları', '1 yıl'],
          ['Yeri değişebilen işletme elemanları', '6 ay'],
          ['Parlayıcı, patlayıcı ve ıslak yerler', 'en çok 1 yıl'],
        ] } },
        { box: 'note', text: 'Konut için bu tabloda ayrı satır yok; uygulamada ilk devreye almada ve her büyük tadilattan sonra ölçülür. Raporu, ilgili yetkiye sahip kişi imzalar; süreleri ve yetkiyi yürürlükteki metinden kontrol et.' },
        { h: 'Koruma iletkeninin sürekliliği' },
        { p: 'Mükemmel bir elektrot, prizdeki toprak ucuna kesintisiz bir PE hattıyla bağlı değilse işe yaramaz. Her prizin, her armatürün ve her metal gövdenin PE ucunun ana topraklama barasına kadar sürekliliği, **en az 200 mA test akımı veren** düşük direnç ölçerle (tesisat test cihazının süreklilik fonksiyonu) ölçülür. Ölçülen değer, hattın uzunluğu ve kesitiyle uyumlu küçük bir değer olmalıdır (örneğin 20 m, 2,5 mm² bakır PE için yaklaşık 0,14 Ω). Ayrıntılı test sırası **Ölçüm, test ve devreye alma** bölümündedir.' },
        { box: 'mistake', text: 'Prizin toprak ucunu kontrol kalemiyle ya da "multimetreyi faz ile toprak arasına koyup 230 V görmek" yöntemiyle test edip yeterli saymak. 230 V görmek yalnız bir yol olduğunu gösterir; o yol yüksek dirençli olabilir ve arızada koruma elemanını açtıracak akımı geçiremeyebilir. Süreklilik ve çevrim empedansı mutlaka ölçülür.' },
      ],
    },
    {
      id: 'sik-hatalar',
      title: 'Sık hatalar ve yıldırımdan korunmayla ilişkisi',
      blocks: [
        { h: 'Prizde nötrü toprağa köprülemek' },
        { p: 'Topraklaması olmayan eski binalarda en sık rastlanan ve en tehlikeli uygulama, prizin toprak ucunu kısa bir tel ile nötr ucuna bağlamaktır ("sıfırlama" diye de bilinir). İlk bakışta cihaz gövdesi nötre, nötr de trafoda toprağa bağlı olduğu için "topraklanmış" gibi görünür. **Yapma.** Nedenleri:' },
        { list: [
          '**Nötr kopması:** buattan panoya kadar nötr iletkeninin herhangi bir yerde kopması ya da gevşemesi halinde, cihaz çalışırken nötr ucu cihaz üzerinden **faz gerilimine** çıkar. Köprü sayesinde bu gerilim doğrudan metal gövdeye gelir. Kopuk nötr hatasında gövdeler normalden çok daha tehlikeli hale gelir.',
          '**Ters bağlantı:** prizin veya buatın bir yerinde faz ile nötr yer değiştirmişse, köprü fazı doğrudan cihaz gövdesine taşır.',
          '**Nötr akımı gövdeden akar:** normal çalışmada nötrdeki gerilim düşümü, gövdede birkaç voltluk gerilim oluşturur; gövde ile su borusu arasında hafif çarpma ve kıvılcım görülebilir.',
          '**Kaçak akım rölesi çalışamaz ya da sürekli atar:** nötr akımının bir kısmı köprü ve gövde üzerinden başka yollarla döndüğünde giden ve dönen akım dengesi bozulur.',
        ] },
        { p: 'Doğru çözüm: binada koruma iletkeni yoksa panodan prize ayrı bir PE iletkeni çek ve ana topraklama barasına bağla; bu mümkün değilse en azından devreleri 30 mA RCD ile koruyarak projeye uygun bir topraklama düzeni kurulana kadar riski azalt.' },
        { h: 'Topraksız eve toprak getirmek: seçenekler' },
        { table: { head: ['Seçenek', 'Ne zaman', 'Dikkat'], rows: [
          ['Kolonla birlikte PE çekip bütün linyeleri yenilemek', 'tadilatta; en doğrusu', 'binanın ana barası ve topraklaması da ölçülür'],
          ['Yalnız mutfak, banyo ve çamaşır makinesine yeni PE’li hat', 'bütçe dar, metal gövdeli cihazlar belli', 'öteki prizlerde topraklı priz takılı bırakılmaz, etiketlenir'],
          ['Eve ayrı kazık çakmak', 'müstakil evde, projeyle', 'sistem TT olur: 30 mA röle şarttır, elektrot ölçülür'],
          ['Yalnız 30 mA röle takmak', 'geçici önlem', 'çarpılmayı kısaltır, gövdeyi topraklamaz; müşteriye yazılı bildir'],
        ] } },
        { h: 'Toprak yerine su borusu' },
        { p: 'Eskiden su borularına bağlanan topraklama bugün **elektrot olarak kabul edilmez**. Borular plastiğe dönüşmüştür; metal olsa bile sayaç, conta, onarım parçası sürekliliği keser. Daha kötüsü, bir arızada borunun tamamı – komşunun banyosundaki musluk dahil – gerilim kazanabilir. Metal borular **eşpotansiyel bağlantı** ile ATB’ye bağlanır ama topraklama elektrotu yerine kullanılmaz.' },
        { h: 'Diğer sık hatalar' },
        { table: { head: ['Hata', 'Neden tehlikeli', 'Doğrusu'], rows: [
          ['Prizin toprak ucu bağlanmamış (boş)', 'topraklı fişli cihaz korumasız; kullanıcı korunduğunu sanır', 'her prize PE bağla, sürekliliği ölç'],
          ['Yeşil-sarı damarı faz ya da nötr olarak kullanmak', 'sonradan gelen kişi bunu toprak sanıp gövdeye bağlar', 'yeşil-sarı yalnız PE'],
          ['PEN’i ayrıldıktan sonra yeniden birleştirmek', 'nötr akımı PE ve yapılardan akar, RCD atar', 'ayrım bir kez, projedeki noktada'],
          ['Elektrot bağlantısında paslı, gevşek klemens', 'direnç zamanla artar, arızada açma gecikir', 'paslanmaz/kalaylı bağlantı, muayene kutusu, periyodik kontrol'],
          ['Yıldırımlık topraklamasını bina topraklamasından tamamen ayrı bırakmak', 'yıldırımda iki sistem arasında büyük gerilim farkı, atlama', 'sistemler birleştirilir ve eşpotansiyel yapılır'],
          ['Metal kablo tavası ve kanalını PE’ye bağlamamak', 'kablo hasarında tava gerilim kazanır', 'tavayı başta ve sonda PE’ye bağla, eklerde köprü'],
          ['Koruma iletkenini ince kesitli ve korumasız çekmek', 'kopma ve yüksek direnç', 'ayrı PE için korumalı 2,5 mm², korumasız 4 mm² altına inme'],
        ] } },
        { box: 'warn', text: 'Binada nötr kopması belirtileri görürsen (bazı lambalar çok parlak, bazıları sönük; cihazlar yanıyor; metal yüzeylerde karıncalanma), hemen ana şalteri kapat ve dağıtım şirketine/yetkili kişiye haber ver. Kolon ve sayaç bölgesindeki arızalar yetkili kişi işidir.' },
        { h: 'Yıldırımdan korunma (TS EN 62305) ile ilişki' },
        { p: 'Yıldırımdan korunma sistemi dört parçadan oluşur: **yakalama ucu/ağı** (çatıda), **iniş iletkenleri**, **toprak sonlandırma sistemi** ve **iç koruma** (eşpotansiyel bağlantı ve parafudrlar). Toprak sonlandırma sistemi yıldırım akımını toprağa hızla dağıtmalıdır; bunun için çoğunlukla bina çevresinde halka elektrot ya da temel topraklaması kullanılır. Yıldırımlık toprağı ile bina koruma topraklaması **birleştirilir**: tek ve ortak bir topraklama sistemi, yıldırım anında bina içindeki metal parçalar arasında tehlikeli gerilim farkı oluşmasını engeller. Yıldırım koruma seviyesi, risk analizi ve tasarım ayrı bir uzmanlık konusudur; projeye ve TS EN 62305 serisine göre yapılır. Elektrikçinin sorumluluğu, iç tesisatın eşpotansiyel bağlantısını ve parafudrlarını bu sistemle uyumlu kurmaktır (bkz. **Sigortalar, kaçak akım ve aşırı gerilim** bölümü).' },
        { box: 'tip', text: 'Bir binada çalışmaya başladığında ilk işin ana topraklama barasını bulmak olsun. ATB’nin durumu (bağlantı sayısı, etiketler, pas, kesitler) o binanın topraklamasına ne kadar özen gösterildiği hakkında sana çok şey söyler.' },
      ],
    },
    {
      id: 'ozet',
      title: 'Özet ve kendini sına',
      blocks: [
        { recap: [
          'Topraklama arıza akımına güvenli yol açar ve koruma elemanının açmasını sağlar; normal koşullarda sürekli dokunma gerilimi sınırı yaygın olarak 50 V AC.',
          'İlk harf kaynağı (T: topraklı, I: yalıtılmış), ikinci harf gövdeleri (T: ayrı elektrot, N: nötre bağlı) anlatır; S ayrı N ve PE, C birleşik PEN.',
          'Türkiye’de binalarda çoğunlukla TN-C-S, bazı yerlerde TT; uygulanacak sistem projeye ve şebeke işletmecisinin koşuluna göre belirlenir.',
          'TT’de RCD zorunlu ve RA · IΔn ≤ 50 V: 30 mA için RA ≤ yaklaşık 1667 Ω, 300 mA için ≤ yaklaşık 167 Ω; uygulamada çok daha düşük hedeflenir.',
          'TN’de Zs · Ia ≤ 230 V; B16 için Zs ≤ yaklaşık 2,9 Ω, C16 için ≤ yaklaşık 1,4 Ω.',
          'Elektrotlar: temel topraklaması (en iyisi), kazık (R ≈ ρ/L), şerit (R ≈ 2ρ/L); formüller kaba tahmindir, sonuç ölçülür.',
          'TT’de iyi toprak bile gövdeyi 50 V’un altında tutmaz; insanı röle kurtarır. TN’de arıza akımı topraktan değil PE’den döner.',
          'Özdirenç Wenner ile ölçülür: ρ = 2πaR. "Kaç ohm?" sorusunun cevabı sistemine ve projeye bağlıdır.',
          'PE kesiti: S ≤ 16 → S; 16–35 → 16; > 35 → S/2. Ana eşpotansiyel en az 6 mm², en büyük PE’nin yarısı.',
          'Ölçüm: 3 kazık yöntemi, P kazığı E–C mesafesinin %62’sinde, ±%10 kaydırarak doğrula. Klemensi açmadan önce tesisin enerjisini kes. İş yerlerinde yılda bir ölç.',
          'Nötrü toprağa köprüleme, su borusunu elektrot sayma, PE üzerine anahtar/sigorta koyma.',
          'Yıldırımlık toprağı ile bina toprağı birleştirilir; iç koruma eşpotansiyel bağlantı ve parafudrla sağlanır.',
        ] },
        { check: [
          { q: 'TN-C-S kısaltmasındaki her harf ne anlama gelir?', a: 'T: kaynak doğrudan topraklı; N: gövdeler kaynağın topraklı noktasına (nötre) bağlı; C-S: şebeke tarafında N ve PE birleşik (PEN), tesis tarafında ayrı.' },
          { q: 'TT sistemde neden kaçak akım rölesi zorunludur?', a: 'Arıza akımı RA ve RB toprak dirençleri üzerinden döner ve genellikle sigortayı hızla açtıracak büyüklükte değildir. RCD küçük kaçak akımı algılayıp açar.' },
          { q: '100 mA RCD kullanılan bir TT tesiste izin verilen azami RA nedir?', a: `RA ≤ 50 / 0,1 = ${fmt(raMax(100), 0)} Ω.` },
          { q: 'ρ = 200 Ω·m toprağa çakılan 2,5 m kazığın yaklaşık direnci nedir?', a: `R ≈ ρ / L = 200 / 2,5 = ${fmt(rodApprox(200, 2.5), 0)} Ω (kaba tahmin; ölçümle doğrulanır).` },
          { q: '50 mm² faz kesitli bir besleme için asgari PE kesiti kaçtır?', a: `S > 35 olduğundan S/2 = ${sNum(peOf(50))} mm² (standart kesitte 25 mm²).` },
          { q: '3 kazık yönteminde P kazığı nereye çakılır, ölçüm nasıl doğrulanır?', a: 'E–C mesafesinin yaklaşık %62’sine. P kazığı yaklaşık %10 ileri-geri alınıp tekrar ölçülür; değerler birbirine yakınsa ölçüm geçerlidir.' },
          { q: 'Prizde nötr ile toprağı köprülemek neden tehlikelidir?', a: 'Nötr koparsa ya da faz-nötr ters bağlıysa cihaz gövdesi faz gerilimine çıkar; normalde de nötr akımı gövde üzerinden akabilir ve RCD doğru çalışmaz.' },
          { q: 'Ana eşpotansiyel bağlantıya neler bağlanır?', a: 'Temel topraklaması/elektrot, pano PE barası, metal su, gaz (bina tarafı), kalorifer boruları, çelik yapı/donatı, yıldırımlık iniş iletkenleri, haberleşme ekranları.' },
          { q: 'Ölçülen çevrim empedansı 2,1 Ω olan bir devrede C16 kullanılabilir mi?', a: `Hayır. C16 için Zs,maks = 230/160 ≈ ${fmt(230 / 160, 2)} Ω; 2,1 Ω bundan büyük. B16 (≈ ${fmt(230 / 80, 2)} Ω; soğuk ölçüm hedefi ${fmt(0.8 * 230 / 80, 2)} Ω) uygundur.` },
          { q: 'Bahçeye çakılmış yeni bir kazığı yalnız çamaşır makinesinin gövdesine bağlamak neden doğru değildir?', a: `O makine TT olur, evin geri kalanı TN kalır. Kaçakta kazıktan yalnız birkaç amper geçer, sigorta açmaz ve gövde yüksek gerilimde kalır. Kazık ana topraklama barasına bağlanır; makineye panodan PE çekilir.` },
        ] },
      ],
    },
  ],
  quiz: [
    { q: 'TT sistemde girişteki tek koruma 300 mA röle. Koruma koşuluna göre toprak direnci en çok kaç ohm olabilir?', o: [`${fmt(raMax(30), 0)} Ω`, `${fmt(raMax(300), 0)} Ω`, `${fmt(230 / 0.3, 0)} Ω`, `${fmt(raMax(300) / 10, 1)} Ω`], a: 1, why: `RA ≤ 50 V / 0,3 A = ${fmt(raMax(300), 0)} Ω. ${fmt(raMax(30), 0)} Ω 30 mA röle içindir; 230 V’u bölmek dokunma gerilimi sınırını unutmaktır.` },
    { q: 'TN-C-S binada usta, daire panosunda N ile PE baralarını köprüledi. İlk sonuç ne olur?', o: ['Nötr akımının bir kısmı PE’den ve borulardan akar', 'Topraklama direnci düşer, koruma iyileşir', 'Daire TT sisteme geçer', 'Sigortalar daha geç açar'], a: 0, why: 'Ayrım noktasından sonra N ve PE bir daha birleşmez. Köprü, nötr akımını koruma yoluna böler; röle atar, gövdelerde küçük gerilimler oluşur.' },
    { q: 'ρ = 100 Ω·m olan killi toprağa 2 m’lik kazık çakıldı. Yaklaşık direnci nedir?', o: ['200 Ω', '100 Ω', '50 Ω', '25 Ω'], a: 2, why: 'R ≈ ρ / L = 100 / 2 = 50 Ω. Çarpmak (200) sık yapılan hatadır: kazık uzadıkça direnç düşer.' },
    { q: 'Üç kazık yönteminde gerilim kazığı P nereye çakılır?', o: ['E ile C’nin tam ortasına', 'C kazığının hemen yanına', 'E elektrotunun hemen yanına', 'E’den, E–C mesafesinin %62’sine'], a: 3, why: 'Tek düze toprakta ölçülen değer %62 civarında gerçek dirence eşittir. E’ye yakınsa küçük, C’ye yakınsa büyük okursun.' },
    { q: 'Faz kesiti 25 mm² bakır olan beslemede PE en az kaç mm² olur?', o: ['25', '16', '12,5', '10'], a: 1, why: '16 ile 35 mm² arasındaki fazda PE 16 mm²’dir. Yarısını alma kuralı (12,5) yalnız 35 mm²’nin üstünde geçerlidir.' },
    { q: `TT evde RA = 20 Ω, RB = 2 Ω, priz sigortası B16, röle yok. Buzdolabının gövdesine faz değdi. Ne olur?`, o: ['Sigorta anında açar, gövde güvenlidir', 'Topraklama iyi olduğundan gövde 50 V’un altında kalır', 'Akım geçmez, gövde boşta kalır', `Yaklaşık ${fmt(230 / 22, 0)} A akar, gövde ${fmt(vTT(20), 0)} V’ta kalır`], a: 3, why: `230 / 22 = ${fmt(230 / 22, 1)} A; B16 bunu yük sanır. Gövde ${fmt(230 / 22, 1)} · 20 = ${fmt(vTT(20), 0)} V olur. TT’de röle bu yüzden zorunludur.` },
    { q: 'Topraksız eski evde müşteri "prizde nötrden toprağa kısa tel at, hallolur" diyor. Doğrusu?', o: ['Panodan PE’li yeni hat çekmek', 'Teli atıp 30 mA röle takmak', 'Teli kalın kesitli yapmak', 'Köprüyü prizde değil buatta yapmak'], a: 0, why: 'Nötr koparsa ya da faz-nötr ters çevrilirse köprü fazı gövdeye taşır; telin kalınlığı ya da yeri bunu değiştirmez.' },
    { q: 'Toprak direncini ölçmek için ana baradaki ölçüm klemensini açacaksın. İlk iş?', o: ['Yağmur yağmasını beklemek', 'RCD’nin test butonuna basmak', 'Bütün tesisin enerjisini kesip kilitlemek', 'Yalnız çamaşır makinesinin fişini çekmek'], a: 2, why: 'Klemens açıkken bütün gövdeler topraksızdır. Enerji, klemens geri sıkıldıktan sonra verilir.' },
    { q: 'TN sistemde gövdeye faz değince arıza akımının büyük kısmı hangi yoldan döner?', o: ['Toprağın içinden trafoya', 'PE ve PEN iletkeninden trafoya', 'Nötr iletkeninden panoya', 'Su borularından komşuya'], a: 1, why: 'İletkenin direnci toprağınkinden çok küçüktür. Prizin toprak ucu bu yüzden bahçedeki kazığa değil panonun PE barasına bağlanmalıdır.' },
    { q: 'Tek kazık 50 Ω. Aynısından bir tane daha 4 m öteye çakıldı (η = 0,8). Beklenen direnç?', o: ['25 Ω', '100 Ω', '50 Ω', `${fmt(50 / (2 * 0.8), 0)} Ω`], a: 3, why: `50 / (2 · 0,8) = ${fmt(50 / 1.6, 1)} Ω. Kazıklar birbirinin alanına girdiği için direnç tam yarıya inmez.` },
    { q: 'P kazığı %52, %62 ve %72’deyken 18, 26 ve 39 Ω okudun. Ne yaparsın?', o: ['Ortalamayı (28 Ω) yazarım', 'En küçük değeri (18 Ω) yazarım', 'C kazığını uzaklaştırıp yeniden ölçerim', '%62’deki 26 Ω’u kesin sonuç sayarım'], a: 2, why: 'Üç değer birbirinden çok farklı: elektrotların etki alanları üst üste binmiş, düz bölge yok. C uzaklaşınca değerler birbirine yaklaşmalıdır.' },
    { q: 'Bodrumu bohçalama yalıtımıyla kaplanan binada temel topraklaması nasıl olur?', o: ['Yalıtımın dışına, temelin altına halka döşenir', 'Her zamanki gibi betonun içi yeterlidir', 'Gerek kalmaz, yalıtım korur', 'Su borusu elektrot olarak kullanılır'], a: 0, why: 'Yalıtım, betondaki şeridin toprakla temasını keser. Halka dışarıda kalır; beton içindeki şerit yine eşpotansiyel için bağlanır.' },
    { q: 'Metal su borusu topraklama sisteminde nasıl kullanılır?', o: ['Elektrot olarak, kazık yerine', 'Ana baraya eşpotansiyel bağlanır', 'Prizin toprak ucuna doğrudan bağlanır', 'Hiçbir yere bağlanmaz, yalıtılır'], a: 1, why: 'Boru sayaçta ya da plastik ek parçada kesilir; elektrot sayılmaz. Ama insan ona ve buzdolabına aynı anda dokunabilir: aynı potansiyelde olmalıdır.' },
    { q: 'Bir atölyenin topraklama ölçümü en geç ne sıklıkta yinelenir?', o: ['1 yılda bir', '2 yılda bir', '5 yılda bir', 'Yalnız ilk kurulumda'], a: 0, why: 'Sanayi ve ticaret yerlerinde topraklama tesisatı yılda bir denetlenir. 2 yıl üretim-dağıtım tesisleri, 5 yıl hatlar içindir.' },
    { q: 'Üç prizin PE’si birinden ötekine zincir gibi geçiyor. Ortadaki priz sökülüp uçları açık bırakıldı. Sonuç?', o: ['Hiçbir şey değişmez', 'Birinci priz topraksız kalır', 'Son priz topraksız kalır', 'Röle hemen açar'], a: 2, why: 'Zincirde arkadaki priz toprağını öndekinden alır. Fiş çalışmaya devam ettiği için kimse fark etmez; PE buatta klemensle dağıtılır.' },
    { q: 'Dört kazıkla (Wenner) a = 2 m aralıkta R = 12 Ω okudun. Özdirenç kaçtır?', o: ['24 Ω·m', '75 Ω·m', '48 Ω·m', `${fmt(wen(2, 12), 0)} Ω·m`], a: 3, why: `ρ = 2 · π · 2 · 12 = ${fmt(wen(2, 12), 0)} Ω·m. 2π’yi unutursan 24 bulursun ve kazık sayısını altı kat eksik hesaplarsın.` },
  ],
};
