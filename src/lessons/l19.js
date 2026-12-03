// Seviye 19 — Sayısal sistemler, güç elektroniği ve kontrol (üniversite)
// Boole/Karnaugh, sonlu durum makinesi (74HC74 sayıcı), buck ve boost dönüştürücü, PI kontrol.
import { lab, first, V, lit, sameNet, lastNum, codeOf, noError, plot, sketch, sym, ARROW_DEF, byLabel } from './kit.js';
import { scopeFreq } from './l18.js';

// ------------------------------------------------------------------ yardımcılar
const dipOn = (x) => {
  const d = first(x, 'dipswitch');
  return d ? [d.props.s1, d.props.s2, d.props.s3] : [false, false, false];
};
const fgen = (x) => first(x, 'funcgen');
const vout = (x) => V(x, byLabel(x, 'V_çıkış'));
const duty = (x) => (fgen(x)?.props.duty ?? 50) / 100;
const kiOf = (x) => {
  const m = codeOf(x).match(/float\s+Ki\s*=\s*(-?[\d.]+)/);
  return m ? parseFloat(m[1]) : 0;
};
const kpOf = (x) => {
  const m = codeOf(x).match(/float\s+Kp\s*=\s*(-?[\d.]+)/);
  return m ? parseFloat(m[1]) : 0;
};

// 19.1 çoğunluk (2/3) fonksiyonu, Karnaugh haritası
const kmap = {
  head: ['A \\ BC', '00', '01', '11', '10'],
  rows: [
    ['0', '0', '0', '**1**', '0'],
    ['1', '0', '**1**', '**1**', '**1**'],
  ],
};

const buckFig = sketch(
  `${ARROW_DEF}${sym.battery(30, 95, 'V_g')}${sym.wire([[30, 70], [30, 40], [70, 40]])}${sym.switch(95, 40, 'Q (PWM, D)')}${sym.wire([[120, 40], [170, 40]])}${sym.dot(150, 40)}${sym.wire([[150, 40], [150, 70]])}${sym.diode(150, 95, 'D', true)}${sym.wire([[150, 120], [150, 150], [30, 150], [30, 120]])}<path class="sk-s" d="M170 40 q6 -12 12 0 q6 -12 12 0 q6 -12 12 0 q6 -12 12 0"/>${sym.text(194, 24, 'L')}${sym.wire([[218, 40], [300, 40]])}${sym.dot(250, 40)}${sym.wire([[250, 40], [250, 70]])}${sym.cap(250, 95, 'C', true)}${sym.wire([[250, 120], [250, 150], [150, 150]])}${sym.wire([[300, 40], [300, 70]])}${sym.resistor(300, 95, 'R', true)}${sym.wire([[300, 120], [300, 150], [250, 150]])}${sym.text(330, 44, 'V_ç', 'sk-t', 'start')}`,
  380,
  170,
);

const convPlot = plot({
  series: [
    { pts: Array.from({ length: 101 }, (_, i) => [i / 100, i / 100]), label: 'Buck: D' },
    { pts: Array.from({ length: 91 }, (_, i) => { const d = i / 100; return [d, 1 / (1 - d)]; }), label: 'Boost: 1/(1−D)' },
  ],
  x0: 0,
  x1: 1,
  y0: 0,
  y1: 10,
  xlabel: 'Görev oranı D',
  ylabel: 'V_ç / V_g',
});

const loopFig = sketch(
  `${ARROW_DEF}${sym.text(18, 74, 'r', 'sk-t', 'start')}${sym.arrow(28, 70, 66, 70)}<circle class="sk-s" cx="80" cy="70" r="13"/>${sym.text(80, 75, 'Σ')}${sym.text(62, 92, '−', 'sk-p')}${sym.arrow(93, 70, 135, 70, 'e')}${sym.box(185, 70, 100, 40, 'C(s) = Kp + Ki/s')}${sym.arrow(235, 70, 270, 70, 'u')}${sym.box(305, 70, 70, 40, 'G(s)')}${sym.wire([[340, 70], [365, 70], [365, 130], [80, 130]])}${sym.arrow(80, 130, 80, 84)}${sym.text(370, 64, 'y', 'sk-t', 'start')}${sym.text(185, 150, 'Arduino: analogRead → hesap → analogWrite', 'sk-al')}`,
  390,
  165,
);

const PI_CODE = `// Kapalı çevrim kontrol: A0'daki gerilimi hedefte tut
// Tesis: pin 9 (PWM) → 10k → [47 µF ∥ 10k] → A0
float Kp = 2.0;
float Ki = 0.0;       // integral kazancı (görevde değiştir)
int hedef = 400;      // ADC birimi ≈ 1,96 V
float integral = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  int y = analogRead(A0);
  int e = hedef - y;              // hata
  integral = integral + e * 0.02; // ∫e dt (dt = 20 ms)
  float u = Kp * e + Ki * integral;
  u = constrain(u, 0, 255);       // PWM sınırı
  analogWrite(9, (int)u);
  Serial.print("y=");
  Serial.print(y);
  Serial.print(" e=");
  Serial.println(e);
  delay(20);
}
`;
const PI_SOL = PI_CODE.replace('float Ki = 0.0;', 'float Ki = 5.0;');
const lastE = (x) => lastNum(x, /e=(-?\d+)/);
const lastY = (x) => lastNum(x, /y=(-?\d+)/);

/** Buck/boost tezgâhı: 12 V kaynak, MOSFET, bobin, Schottky, elektrolitik, yük ve osiloskop */
function converter(kind) {
  const L = lab();
  const ps = L.add('dcsupply', { voltage: 12 }, -14, 0, 1);
  const g = L.add('ground', {}, -14, 7);
  ps.label = 'V_g';
  L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
  const q = L.add('nmos', { model: 'IRLZ44N' }, -4, -4);
  const fg = L.add('funcgen', { waveform: 'square', freq: 500, amplitude: 5, offset: 5, duty: kind === 'buck' ? 25 : 50 }, -6, -11);
  const ind = L.add('inductor', { inductance: 47, resistance: 0.2 }, 2, 0);
  const d = L.add('schottky', {}, kind === 'buck' ? -4 : 6, kind === 'buck' ? 4 : -4, kind === 'buck' ? 3 : 0);
  const c = L.add('electrolytic', { capacitance: 470, ratedVoltage: 63 }, 10, 3, 1);
  const r = L.add('resistor', { resistance: kind === 'buck' ? 10 : 68, ratedPower: 10, kind: 'wire' }, 14, 3, 1);
  const vm = L.add('voltmeter', {}, 18, 3, 1);
  const sc = L.add('scope', { timeDiv: 0.0005, vDiv1: 5, vDiv2: 5 }, 6, 11);
  fg.label = 'PWM sürücü';
  ind.label = 'L';
  c.label = 'C';
  r.label = 'R_yük';
  vm.label = 'V_çıkış';
  let sw;
  if (kind === 'buck') {
    L.wire(L.T(ps, '+'), L.T(q, 'Drain'), 'red');
    // yüzen kapı sürücüsü: jeneratörün GND'si anahtarlama düğümüne (source) bağlı
    L.wire(L.T(fg, 'GND'), L.T(q, 'Source'), 'blue');
    L.wire(L.T(fg, 'Çıkış'), L.T(q, 'Gate'), 'yellow');
    L.wire(L.T(q, 'Source'), L.T(ind, 0), 'orange');
    L.wire(L.T(d, 'Katot'), L.T(q, 'Source'), 'orange');
    L.wire(L.T(d, 'Anot'), L.T(g, 0), 'black');
    L.wire(L.T(ind, 1), L.T(c, '+'), 'red');
    sw = L.T(q, 'Source');
  } else {
    L.wire(L.T(ps, '+'), L.T(ind, 0), 'red');
    L.wire(L.T(ind, 1), L.T(q, 'Drain'), 'orange');
    L.wire(L.T(q, 'Source'), L.T(g, 0), 'black');
    L.wire(L.T(fg, 'GND'), L.T(g, 0), 'black');
    L.wire(L.T(fg, 'Çıkış'), L.T(q, 'Gate'), 'yellow');
    L.wire(L.T(q, 'Drain'), L.T(d, 'Anot'), 'orange');
    L.wire(L.T(d, 'Katot'), L.T(c, '+'), 'red');
    sw = L.T(q, 'Drain');
  }
  L.wire(L.T(c, '−'), L.T(g, 0), 'black');
  L.wire(L.T(r, 0), L.T(c, '+'), 'red');
  L.wire(L.T(r, 1), L.T(g, 0), 'black');
  L.wire(L.T(vm, '+'), L.T(c, '+'), 'red');
  L.wire(L.T(vm, '−'), L.T(g, 0), 'black');
  L.wire(L.T(sc, 'CH1'), sw, 'yellow');
  L.wire(L.T(sc, 'CH2'), L.T(c, '+'), 'green');
  L.wire(L.T(sc, 'GND'), L.T(g, 0), 'black');
  return L;
}

export const L19 = [
  // ------------------------------------------------------------------ 19.1
  {
    id: 'l19-karnaugh',
    level: 19,
    title: '19.1 Boole cebri ve Karnaugh haritası',
    tagline: 'En az kapıyla aynı fonksiyon',
    duration: '30 dk',
    parts: ['74HC08 (VE)', '74HC32 (VEYA)', 'DIP anahtar', '10 kΩ çekme dirençleri', 'LED'],
    goals: ['Doğruluk tablosundan kanonik (minterm) ifadeyi yazmak', 'Karnaugh haritasında komşu 1’leri gruplayarak sadeleştirmek', 'Sadeleşmiş ifadeyi kapı entegreleriyle gerçeklemek'],
    theory: [
      { h: 'Boole cebrinin temel kuralları' },
      { table: { head: ['Kural', 'VE biçimi', 'VEYA biçimi'], rows: [['Özdeşlik', 'A·1 = A', 'A + 0 = A'], ['Tümleme', 'A·A̅ = 0', 'A + A̅ = 1'], ['Yutma', 'A·(A + B) = A', 'A + A·B = A'], ['De Morgan', '(A·B)̅ = A̅ + B̅', '(A + B)̅ = A̅·B̅'], ['Birleştirme', 'A·B + A·B̅ = A', '(A + B)(A + B̅) = A']] } },
      { p: '**Çoğunluk (2/3 oylama) fonksiyonu**: üç girişten en az ikisi 1 ise çıkış 1. Doğruluk tablosunda 4 satır 1 verir: m3, m5, m6, m7. Kanonik ifade **F = A̅BC + AB̅C + ABC̅ + ABC** — 4 adet 3-girişli VE ve bir 4-girişli VEYA ister.' },
      { table: kmap },
      { caption: 'Karnaugh haritası: sütunlar **Gray kodu** sırasında (00, 01, 11, 10) — komşu hücreler yalnız bir bitte farklıdır. Her dikey/yatay 2’li grup bir değişkeni yok eder.' },
      { formula: 'F = A·B + B·C + A·C', where: 'Üç adet 2’li grup (BC sütunu, AB ve AC çiftleri). ABC hücresi üç grupta da kullanılır — örtüşme serbesttir. Sonuç: 3 adet 2-girişli VE + 2 adet 2-girişli VEYA → iki entegre (74HC08 + 74HC32).' },
      { box: 'tip', text: 'Gruplama kuralları: grup boyutu 2’nin kuvveti (1, 2, 4, 8); gruplar mümkün olduğunca **büyük** ve **az** olmalı; harita kenarları birbirine komşudur (silindir/simit). Kullanılmayan girişler (“farketmez”, X) işine yarıyorsa 1 sayılabilir.' },
      { box: 'mistake', text: 'CMOS girişini boşta bırakmak. 74HC girişleri çok yüksek empedanslıdır; boşta kalan giriş gürültüyle rastgele 0/1 olur. Bu devrede her anahtar çıkışı 10 kΩ ile GND’ye **çekiliyor** (pull-down).' },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5 }, -16, 0, 1);
      const g = L.add('ground', {}, -16, 7);
      L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
      const dip = L.add('dipswitch', {}, -9, 0);
      const and = L.add('hc08', {}, 0, -4);
      const or = L.add('hc32', {}, 0, 5);
      and.label = 'U1 (VE)';
      or.label = 'U2 (VEYA)';
      for (const u of [and, or]) {
        L.wire(L.T(u, 'VCC'), L.T(ps, '+'), 'red');
        L.wire(L.T(u, 'GND'), L.T(g, 0), 'black');
      }
      // A = 1′, B = 2′, C = 3′ (indeks 7, 6, 5); 1, 2, 3 → +5 V
      const ins = [7, 6, 5].map((t, i) => {
        L.wire(L.T(dip, i), L.T(ps, '+'), 'red');
        const pd = L.add('resistor', { resistance: 10000 }, -9 + 3 * i, 7, 1);
        L.wire(L.T(dip, t), L.T(pd, 0), ['yellow', 'green', 'blue'][i]);
        L.wire(L.T(pd, 1), L.T(g, 0), 'black');
        return L.T(dip, t);
      });
      const [A, B, C] = ins;
      L.wire(A, L.T(and, '1A'), 'yellow');
      L.wire(B, L.T(and, '1B'), 'green');
      L.wire(B, L.T(and, '2A'), 'green');
      L.wire(C, L.T(and, '2B'), 'blue');
      L.wire(A, L.T(and, '3A'), 'yellow');
      L.wire(C, L.T(and, '3B'), 'blue');
      L.wire(L.T(and, '1Y'), L.T(or, '1A'), 'orange');
      L.wire(L.T(and, '2Y'), L.T(or, '1B'), 'orange');
      L.wire(L.T(or, '1Y'), L.T(or, '2A'), 'purple');
      L.wire(L.T(and, '3Y'), L.T(or, '2B'), 'orange');
      const r = L.add('resistor', { resistance: 330 }, 8, 5);
      const led = L.add('led', { color: 'green' }, 12, 7, 1);
      led.label = 'F';
      L.wire(L.T(or, '2Y'), L.T(r, 0), 'purple');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'purple');
      L.wire(L.T(led, 'Katot'), L.T(g, 0), 'black');
      L.note('Anahtar 1 = A, 2 = B, 3 = C · F = AB + BC + AC', -2, -11);
      return L.c;
    },
    setupText: 'Sadeleştirilmiş **çoğunluk fonksiyonu** F = AB + BC + AC: 74HC08’in üç VE kapısı ve 74HC32’nin iki VEYA kapısı. A, B, C girişleri DIP anahtarın 1–3. kollarından geliyor (10 kΩ pull-down). Yeşil LED çıkış F.',
    steps: [
      { kind: 'calc', text: 'Üç girişli çoğunluk fonksiyonunun doğruluk tablosunda kaç satır **1** verir?', unit: '', answer: 4, tol: 0, abs: 0.01, why: 'En az iki giriş 1: {011, 101, 110, 111} → 4 minterm (m3, m5, m6, m7).' },
      { kind: 'predict', text: 'Karnaugh haritasındaki en iyi gruplama hangi ifadeyi verir?', options: ['F = A + B + C', 'F = AB + BC + AC', 'F = ABC', 'F = A ⊕ B ⊕ C'], answer: 1, why: 'Üç adet 2’li grup; her biri bir değişkeni yok eder.' },
      { text: 'DIP anahtarda **A = 1, B = 0, C = 1** yap: LED yanmalı.', hint: 'Anahtarı seç; 1. ve 3. kolları aç, 2. kolu kapalı bırak.', check: (x) => { const [a, b, c] = dipOn(x); return a && !b && c && lit(x, byLabel(x, 'F')); }, why: 'A·C terimi 1 → F = 1 (m5).' },
      { text: 'Şimdi **yalnızca bir** girişi 1 bırak: LED sönmeli.', check: (x) => dipOn(x).filter(Boolean).length === 1 && !lit(x, byLabel(x, 'F')), why: 'Hiçbir 2’li çarpım 1 olamaz → F = 0.' },
      { kind: 'calc', text: 'Kanonik biçim (4 adet 3-girişli VE + 1 adet 4-girişli VEYA) toplam kaç kapı **girişi** kullanır? (Sadeleşmiş hali: 3·2 + 2·2 = 10.)', unit: '', answer: 16, tol: 0, abs: 0.01, why: '4 × 3 + 4 = 16 giriş. Sadeleştirme maliyeti %37 azalttı ve standart 2-girişli entegrelere sığdırdı.' },
    ],
    quiz: [
      { q: 'Karnaugh haritasında 4’lü bir grup kaç değişkeni yok eder?', options: ['1', '2', '3', '4'], answer: 1, explain: '2^k hücreli grup k değişkeni eler.' },
      { q: 'F = AB + AB̅ sadeleşmiş hali?', options: ['B', 'A', 'AB', '1'], answer: 1, explain: 'A(B + B̅) = A.' },
      { q: 'Harita sütunları neden 00, 01, 11, 10 sırasındadır?', options: ['Alfabetik', 'Gray kodu: komşular tek bitte farklı', 'İkilik artış', 'Rastgele'], answer: 1, explain: 'Komşuluk = birleştirme kuralı A·X + A̅·X = X.' },
    ],
    summary: ['Doğruluk tablosu → minterm toplamı (kanonik SOP).', 'Karnaugh: Gray sıralı harita, 2^k’lık en büyük gruplar.', 'Çoğunluk: F = AB + BC + AC.', 'CMOS girişleri asla boşta bırakılmaz.'],
  },

  // ------------------------------------------------------------------ 19.2
  {
    id: 'l19-sayici',
    level: 19,
    title: '19.2 Ardışık devreler: D flip-flop ile sayıcı (FSM)',
    tagline: 'Durum + saat = makine',
    duration: '35 dk',
    parts: ['74HC74 (çift D flip-flop)', 'Sinyal jeneratörü (saat)', 'LED × 2', 'Osiloskop'],
    goals: ['D flip-flop’un kenar tetiklemeli davranışını açıklamak', 'Q̅ → D bağlantısıyla T (toggle) flip-flop elde etmek', 'Asenkron (ripple) sayıcının durum diyagramını çizmek ve frekans bölmeyi ölçmek'],
    theory: [
      { h: 'Kombinasyonel ↔ ardışık' },
      { p: 'Kombinasyonel devrenin çıkışı yalnız **şu anki** girişlere bağlıdır. Ardışık devre bir **durum** (bellek) taşır: çıkış = f(durum, giriş), sonraki durum = g(durum, giriş). Bu bir **sonlu durum makinesidir (FSM)**. Durum, saatin yükselen kenarında güncellenir.' },
      { table: { head: ['CLK', 'D', 'Q⁺'], rows: [['↑', '0', '0'], ['↑', '1', '1'], ['0, 1, ↓', 'x', 'Q (değişmez)']] } },
      { formula: 'D = Q̅   ⇒   Q⁺ = Q̅  (her kenarda tersine döner)\nf_Q = f_CLK / 2', where: 'Bir T flip-flop frekansı ikiye böler. n tanesi zincirlenirse f_CLK / 2ⁿ: n bitlik sayıcı.' },
      { p: '**Ripple yukarı sayıcı:** İkinci flip-flop’un saati birincinin **Q̅** çıkışından alınır. Q₁ 1 → 0 düşerken Q̅₁ 0 → 1 yükselir ve Q₂ döner: tam ikilik taşıma. Durumlar: 00 → 01 → 10 → 11 → 00 (Q₂Q₁).' },
      { box: 'tip', text: 'Saat Q₁’den alınırsa (Q̅₁ yerine) Q₂, Q₁’in **yükselişinde** döner: 00 → 11 → 10 → 01 → 00, yani **aşağı** sayıcı.' },
      { box: 'mistake', text: 'Ripple sayıcıyı yüksek hızda senkron sanmak. Her kat bir öncekinin gecikmesini ekler (t_pd ≈ 10–20 ns/kat); çıkışlar aynı anda değişmez ve kod çözücüde kısa “glitch”ler oluşur. Hızlı tasarımda **senkron sayıcı** (ortak saat + kombinasyonel sonraki-durum mantığı) kullanılır.' },
      { box: 'tip', text: 'PRE̅ ve CLR̅ asenkron, aktif-düşük girişlerdir: normal çalışmada **1**’e (VCC) bağlanır. CLR̅’yi kısa süre 0 yapmak sayıcıyı sıfırlar.' },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5 }, -16, 0, 1);
      const g = L.add('ground', {}, -16, 7);
      L.wire(L.T(ps, '−'), L.T(g, 0), 'black');
      const ff = L.add('hc74', {}, 0, 0);
      const fg = L.add('funcgen', { waveform: 'square', freq: 2, amplitude: 2.5, offset: 2.5 }, -9, -7);
      fg.label = 'Saat';
      L.wire(L.T(fg, 'GND'), L.T(g, 0), 'black');
      L.wire(L.T(ff, 'VCC'), L.T(ps, '+'), 'red');
      L.wire(L.T(ff, 'GND'), L.T(g, 0), 'black');
      for (const p of [0, 3, 9, 12]) L.wire(L.T(ff, p), L.T(ps, '+'), 'red'); // 1CLR̅ 1PRE̅ 2PRE̅ 2CLR̅
      L.wire(L.T(fg, 'Çıkış'), L.T(ff, 2), 'yellow'); // 1CLK
      L.wire(L.T(ff, 5), L.T(ff, 1), 'green'); // 1Q̅ → 1D
      L.wire(L.T(ff, 7), L.T(ff, 11), 'green'); // 2Q̅ → 2D
      L.wire(L.T(ff, 5), L.T(ff, 10), 'blue'); // 1Q̅ → 2CLK
      [4, 8].forEach((t, i) => {
        const r = L.add('resistor', { resistance: 330 }, 7 + 4 * i, 4);
        const d = L.add('led', { color: i ? 'red' : 'yellow' }, 7 + 4 * i, 8, 1);
        d.label = i ? 'Q₂ (MSB)' : 'Q₁ (LSB)';
        L.wire(L.T(ff, t), L.T(r, 0), 'orange');
        L.wire(L.T(r, 1), L.T(d, 'Anot'), 'orange');
        L.wire(L.T(d, 'Katot'), L.T(g, 0), 'black');
      });
      const sc = L.add('scope', { timeDiv: 0.5, vDiv1: 5, vDiv2: 5 }, 0, 12);
      L.wire(L.T(sc, 'CH1'), L.T(ff, 2), 'yellow');
      L.wire(L.T(sc, 'CH2'), L.T(ff, 8), 'red');
      L.wire(L.T(sc, 'GND'), L.T(g, 0), 'black');
      L.note('2 bit ripple sayıcı: Q̅ → D, 2CLK ← 1Q̅', 0, -11);
      return L.c;
    },
    setupText: '74HC74’ün iki D flip-flop’u **T** moduna bağlı (Q̅ → D). Birinci kat 2 Hz saatle, ikinci kat birinci katın Q̅ çıkışıyla sürülüyor. Sarı LED Q₁, kırmızı LED Q₂; osiloskop CH1 saat, CH2 Q₂.',
    steps: [
      { kind: 'observe', text: 'LED’leri izle: (Q₂Q₁) 00 → 01 → 10 → 11 → 00 … sırasıyla sayıyor mu?', why: 'Her saat kenarında sayı 1 artıyor; 4 durumdan sonra başa dönüyor (mod-4).' },
      { kind: 'calc', text: '2 Hz saatle Q₂’nin frekansı kaç Hz olmalı?', unit: 'Hz', answer: 0.5, tol: 0.01, why: 'İki kat T flip-flop: 2 / 2² = 0,5 Hz.' },
      { kind: 'measure', text: 'Osiloskopun CH2’sinden (Q₂) frekansı ölç. (Ekranın 5 s’lik penceresi dolsun.)', unit: 'Hz', answer: (x) => scopeFreq(x, first(x, 'scope'), 2), tol: 0.06, abs: 0.03, why: 'Kenar sayımı f_CLK/4 verir: frekans bölücü.' },
      { kind: 'predict', text: '2CLK’yı 1Q̅ yerine **1Q**’ya bağlarsan sayma yönü ne olur?', options: ['Değişmez', 'Aşağı sayar: 00 → 11 → 10 → 01', 'Durur', 'Yalnız 00 ↔ 11'], answer: 1, why: 'Q₂ artık Q₁’in yükselişinde döner: her artışta “ödünç alma” davranışı.' },
      { text: 'Tahminini dene: **2CLK**’ya giden mavi kabloyu 1Q̅’dan söküp **1Q**’ya bağla.', hint: 'Kablonun 74HC74 ucunu 5. pinden (1Q) al.', check: (x) => { const ff = first(x, 'hc74'); return sameNet(x, ff, 10, ff, 4) && !sameNet(x, ff, 10, ff, 5); }, why: 'Aynı donanım, tek bağlantı farkı: yukarı ↔ aşağı sayıcı.' },
    ],
    quiz: [
      { q: '4 bitlik ripple sayıcıda 1 kHz saatle son bitin frekansı?', options: ['250 Hz', '62,5 Hz', '125 Hz', '16 Hz'], answer: 1, explain: '1000 / 2⁴ = 62,5 Hz.' },
      { q: 'Moore ve Mealy makinesi farkı?', options: ['Moore çıkışı yalnız duruma, Mealy durum + girişe bağlı', 'Tersi', 'Moore asenkron', 'Fark yok'], answer: 0, explain: 'Mealy, giriş değişince saati beklemeden çıkışı değiştirebilir.' },
      { q: 'n flip-flop ile en fazla kaç durum kodlanır?', options: ['n', '2n', '2ⁿ', 'n²'], answer: 2, explain: 'Her bit 0/1 → 2ⁿ kombinasyon.' },
    ],
    summary: ['Ardışık devre = durum + sonraki durum mantığı (FSM).', 'D = Q̅ → T flip-flop, f/2.', 'Ripple sayıcı: Q̅ zinciri yukarı, Q zinciri aşağı sayar.', 'Hızlı tasarımda senkron sayıcı tercih edilir.'],
  },

  // ------------------------------------------------------------------ 19.3
  {
    id: 'l19-buck',
    level: 19,
    title: '19.3 Buck (düşürücü) dönüştürücü',
    tagline: 'Verimli gerilim düşürme',
    duration: '35 dk',
    parts: ['N-MOSFET (IRLZ44N)', 'PWM sürücü (kare, görev oranı ayarlı)', 'Bobin 47 mH', 'Schottky diyot', '470 µF', 'Yük 10 Ω (10 W)', 'Osiloskop'],
    goals: ['Bobin volt-saniye dengesinden V_ç = D·V_g’yi türetmek', 'Lineer regülatöre göre verim üstünlüğünü hesaplamak', 'Akım dalgalanmasını (ripple) frekans ve L ile ilişkilendirmek'],
    theory: [
      { h: 'Anahtarlamalı güç kaynağının fikri' },
      { p: 'Lineer regülatör fazla gerilimi transistörde **ısıya** çevirir: 12 V → 5 V, 1 A’de 7 W kayıp (%42 verim). Buck dönüştürücü ise anahtarı tamamen açıp kapatır; ideal anahtar ve bobin güç harcamaz, verim %90’ın üstüne çıkar.' },
      { fig: buckFig, caption: 'Buck: Q iletimdeyken bobin V_g − V_ç ile şarj olur; kesimdeyken diyot üzerinden −V_ç ile boşalır.' },
      { formula: 'Volt-saniye dengesi (sürekli iletim):\n(V_g − V_ç)·D·T = V_ç·(1 − D)·T   ⇒   V_ç = D·V_g', where: 'D: görev oranı (iletim süresi / periyot). Kararlı durumda bobin akımı bir periyotta net değişmez: ortalama bobin gerilimi sıfır.' },
      { formula: 'ΔI_L = (V_g − V_ç)·D / (L·f)      ΔV_ç ≈ ΔI_L / (8·f·C)', where: 'Frekans artınca hem akım hem gerilim dalgalanması düşer → gerçek dönüştürücüler 100 kHz–2 MHz’de çalışır, bobinleri µH mertebesindedir. Bu tezgâh simülasyonda 500 Hz’e ölçeklenmiştir (L = 47 mH, C = 470 µF).' },
      { box: 'tip', text: 'High-side N-MOSFET’in kapısı **source’a göre** sürülmelidir; source anahtarlama düğümünde 0 ↔ V_g arasında gezer. Gerçek devrelerde bunu **bootstrap** kondansatörü veya yalıtımlı sürücü yapar. Burada jeneratörün GND’si source’a bağlıdır (yüzen sürücü).' },
      { box: 'mistake', text: 'Serbest geçiş (freewheel) diyotunu unutmak. Anahtar açıldığında bobin akımını sürdürmek ister; yol yoksa L·di/dt dev bir gerilim sıçraması üretir ve MOSFET’i yakar. Schottky seçilir çünkü düşümü (~0,35 V) ve toparlanma süresi küçüktür.' },
    ],
    setup() {
      return converter('buck').c;
    },
    setupText: '12 V girişli **buck** dönüştürücü: 500 Hz PWM, başlangıçta **D = %25**. Voltmetre çıkışı ölçüyor; osiloskop CH1 anahtarlama düğümü (kare dalga), CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'İdeal buck formülüne göre D = 0,25 için V_ç kaç V?', unit: 'V', answer: 3, tol: 0.01, why: '0,25 × 12 = 3 V.' },
      { kind: 'measure', text: 'Voltmetrede okunan çıkış gerilimi kaç V?', unit: 'V', answer: (x) => vout(x), tol: 0.04, abs: 0.05, why: 'İdealden biraz düşük: diyot düşümü (1 − D) süresince ~0,35 V ve bobin/MOSFET direnci kayıpları.' },
      { kind: 'observe', text: 'Osiloskopta CH1’de 0 ↔ 12 V kare dalga (genişliği %25), CH2’de neredeyse düz bir DC çizgi gör.', why: 'LC alçak geçiren filtre: kare dalganın ortalamasını (DC bileşenini) geçirir, 500 Hz’i bastırır.' },
      { text: 'PWM sürücünün **görev oranını** ayarlayarak çıkışı **5,0 V ± 0,25 V** yap.', hint: 'İdealde D = 5/12 ≈ %42; kayıplar yüzünden biraz daha yüksek (≈ %45) gerekir.', check: (x) => Math.abs(vout(x) - 5) <= 0.25, why: 'Gerçek kontrolcü bu ayarı geri beslemeyle otomatik yapar (19.5).' },
      { kind: 'calc', text: '5 V, 0,5 A yük için **lineer** regülatörün verimi yüzde kaçtır? (Giriş 12 V, giriş akımı = yük akımı)', unit: '%', answer: 41.7, tol: 0.02, why: 'η = 5 × 0,5 / (12 × 0,5) = %41,7. Buck’ta giriş akımı ≈ D·I_yük olduğundan verim %90’a yaklaşır.' },
      { kind: 'predict', text: 'Anahtarlama frekansını iki katına (1 kHz) çıkarırsan ne olur?', options: ['V_ç iki katına çıkar', 'V_ç aynı kalır, dalgalanma yarıya iner', 'V_ç yarıya iner', 'Dönüştürücü durur'], answer: 1, why: 'V_ç yalnız D’ye bağlı; ΔI_L ∝ 1/f.' },
    ],
    quiz: [
      { q: '24 V girişten 3,3 V almak için ideal D?', options: ['%13,75', '%33', '%72,5', '%86'], answer: 0, explain: '3,3 / 24 = 0,1375.' },
      { q: 'Buck’ta bobin değerini 4 katına çıkarmak?', options: ['V_ç’yi artırır', 'Akım dalgalanmasını 4’te 1’e indirir', 'Verimi düşürür', 'D’yi değiştirir'], answer: 1, explain: 'ΔI_L ∝ 1/L.' },
      { q: 'Neden Schottky diyot?', options: ['Daha ucuz', 'Düşük ileri gerilim ve hızlı toparlanma → az kayıp', 'Ters akım geçirir', 'Daha büyük'], answer: 1, explain: 'Kayıp ≈ V_F·I·(1 − D).' },
    ],
    summary: ['Buck: V_ç = D·V_g (volt-saniye dengesi).', 'Anahtar + LC filtre → yüksek verim.', 'ΔI_L ∝ 1/(L·f), ΔV ∝ 1/(f²·LC).', 'Freewheel diyotu ve kapı sürücüsü şart.'],
  },

  // ------------------------------------------------------------------ 19.4
  {
    id: 'l19-boost',
    level: 19,
    title: '19.4 Boost (yükseltici) dönüştürücü',
    tagline: 'Girişten yüksek DC',
    duration: '30 dk',
    parts: ['N-MOSFET (alt taraf)', 'PWM sürücü', 'Bobin 47 mH', 'Schottky diyot', '470 µF / 63 V', 'Yük 68 Ω (10 W)', 'Osiloskop'],
    goals: ['Boost için V_ç = V_g/(1 − D) bağıntısını türetmek', 'D → 1’de idealden sapmayı (parazitik dirençler) açıklamak', 'Güç korunumu ile giriş akımını hesaplamak'],
    theory: [
      { h: 'Bobin enerji pompası' },
      { p: 'Anahtar **kapalıyken** bobin doğrudan V_g’ye bağlanır, akımı yükselir (enerji depolar). Anahtar **açılınca** bobin akımını sürdürmek için gerilimini ters çevirir; V_g ile **seri** toplanarak diyot üzerinden çıkış kondansatörünü şarj eder.' },
      { formula: 'Volt-saniye dengesi:\nV_g·D·T + (V_g − V_ç)(1 − D)·T = 0   ⇒   V_ç = V_g / (1 − D)', where: 'D = 0,5 → 2×; D = 0,75 → 4×. Kayıpsız varsayımla P_g = P_ç → I_g = I_ç / (1 − D).' },
      { fig: convPlot, caption: 'İdeal dönüşüm oranları. Gerçek boost’ta bobin ve MOSFET direnci yüzünden D ≈ 0,8–0,9 civarında oran tepe yapıp **düşer**.' },
      { formula: 'Gerçek (bobin direnci r_L ile):  V_ç/V_g ≈ 1/(1 − D) · 1 / (1 + r_L / ((1 − D)²·R))', where: '(1 − D)² küçüldükçe paydadaki terim büyür: yüksek oranlar için tek kademe boost verimsizleşir.' },
      { box: 'mistake', text: 'Boost çıkışını yüksüz bırakıp anahtarlamak. Her periyotta bobin enerjisi (½LI²) kondansatöre aktarılır; yük yoksa gerilim sınırsız yükselir ve kondansatör/MOSFET zarar görür. Kontrolcüler aşırı gerilim koruması (OVP) içerir.' },
      { box: 'tip', text: 'Bu devrede MOSFET alt tarafta (source GND’de) olduğu için kapı sürücüsü toprak referanslıdır: buck’tan daha kolay sürülür.' },
    ],
    setup() {
      return converter('boost').c;
    },
    setupText: '12 V girişli **boost** dönüştürücü: alt taraf MOSFET, 500 Hz, başlangıçta **D = %50**, yük 68 Ω. CH1 anahtarlama düğümü (drain), CH2 çıkış.',
    steps: [
      { kind: 'calc', text: 'D = 0,5 için ideal çıkış gerilimi kaç V?', unit: 'V', answer: 24, tol: 0.01, why: '12 / (1 − 0,5) = 24 V.' },
      { kind: 'measure', text: 'Çıkış voltmetresi kaç V gösteriyor?', unit: 'V', answer: (x) => vout(x), tol: 0.04, abs: 0.1, why: 'Diyot düşümü ve bobin direnci yüzünden 24 V’un biraz altında.' },
      { kind: 'calc', text: 'Kayıpsız varsayımla 24 V / 68 Ω yük için **giriş** akımı kaç A?', unit: 'A', answer: 0.706, tol: 0.03, why: 'P = 24²/68 = 8,47 W → I_g = 8,47/12 ≈ 0,71 A (= 2 × I_ç).' },
      { text: 'Görev oranını ayarlayarak çıkışı **18 V ± 1 V** yap.', hint: 'İdealde D = 1 − 12/18 ≈ %33.', check: (x) => Math.abs(vout(x) - 18) <= 1 && duty(x) < 0.5, why: '1/(1 − D) = 1,5.' },
      { kind: 'predict', text: 'D’yi %95’e çıkarsan çıkış 240 V olur mu?', options: ['Evet, 12/0,05 = 240 V', 'Hayır: bobin direnci ve diyot kayıpları oranı sınırlar, çıkış düşebilir bile', 'Çıkış sıfır olur', 'Giriş gerilimine eşit olur'], answer: 1, why: 'Paydadaki r_L/((1 − D)²R) terimi patlar: pratik tek kademe boost ~5–8× ile sınırlıdır.' },
    ],
    quiz: [
      { q: '5 V’tan 12 V üretmek için ideal D?', options: ['%42', '%58', '%71', '%29'], answer: 1, explain: '1 − 5/12 = 0,583.' },
      { q: 'Boost’ta giriş akımı çıkış akımına göre?', options: ['Daha küçük', 'Eşit', 'Daha büyük: I_g = I_ç/(1 − D)', 'Sıfır'], answer: 2, explain: 'Güç korunur, gerilim yükselirse akım düşer — girişte tersine.' },
      { q: 'Buck-boost (evirici) çıkışı?', options: ['D·V_g', '−D/(1 − D)·V_g', 'V_g/(1 − D)', 'V_g'], answer: 1, explain: 'Hem düşürür hem yükseltir, polariteyi ters çevirir.' },
    ],
    summary: ['Boost: V_ç = V_g/(1 − D).', 'Giriş akımı çıkış akımından büyük (güç korunumu).', 'Parazitik dirençler yüksek D’de oranı sınırlar.', 'Alt taraf anahtar: kolay kapı sürüşü.'],
  },

  // ------------------------------------------------------------------ 19.5
  {
    id: 'l19-pid',
    level: 19,
    title: '19.5 Geri besleme ve PI kontrol (Arduino)',
    tagline: 'Hatayı sıfıra götürmek',
    duration: '35 dk',
    parts: ['Arduino Uno', 'RC tesis (10k + 47 µF ∥ 10k)', 'Seri monitör'],
    goals: ['Kapalı çevrim blok diyagramını ve hata sinyalini tanımlamak', 'Oransal (P) kontrolün kalıcı durum hatasını hesaplamak', 'İntegral terimin hatayı sıfırladığını göstermek; PID terimlerinin etkisini özetlemek'],
    theory: [
      { h: 'Açık ve kapalı çevrim' },
      { p: 'Açık çevrimde çıkış ölçülmez: yük veya parça değişirse çıkış kayar. Kapalı çevrimde çıkış **y** ölçülür, hedef **r** ile karşılaştırılır; hata **e = r − y** kontrolcüye girer ve kontrol sinyali **u** üretilir.' },
      { fig: loopFig, caption: 'Kapalı çevrim: kontrolcü C(s), tesis G(s). Arduino ADC ile ölçer, PWM ile sürer.' },
      { formula: 'u(t) = Kp·e(t) + Ki·∫e dt + Kd·de/dt', where: 'P: hataya orantılı (hızlı tepki). I: geçmiş hatayı biriktirir (kalıcı hatayı sıfırlar). D: hatanın eğilimine tepki (aşmayı sönümler, gürültüye duyarlı).' },
      { formula: 'Yalnız P, DC kazancı K olan tesis:\ny_ss = (Kp·K / (1 + Kp·K)) · r      e_ss = r / (1 + Kp·K)', where: 'Bu tesiste PWM (0–255) → 0–5 V, bölücü ½, ADC 0–1023: K ≈ 255⁻¹·5·0,5·1023/5 ≈ 2,0 ADC/PWM birimi. Kp = 2 → e_ss = 400/5 = 80.' },
      { table: { head: ['Terim ↑', 'Yükselme süresi', 'Aşma', 'Kalıcı hata'], rows: [['Kp', 'Azalır', 'Artar', 'Azalır (sıfır olmaz)'], ['Ki', 'Azalır', 'Artar', '**Sıfırlanır**'], ['Kd', 'Az değişir', 'Azalır', 'Değişmez']] } },
      { box: 'mistake', text: '**İntegral sarması (windup):** çıkış sınırdayken (u = 255) integral büyümeye devam eder; hedefe varınca uzun bir aşma olur. Çözüm: u doyumdayken integrali dondurmak (anti-windup) veya integrali sınırlamak.' },
      { box: 'tip', text: 'Ayrık zamanda integral, örnekleme aralığıyla (dt = 20 ms) çarpılan hata toplamıdır. Örnekleme, tesisin zaman sabitinden (τ = 5k·47 µF ≈ 0,24 s) en az ~10 kat hızlı olmalı.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: PI_CODE }, -8, 0);
      const r = L.add('resistor', { resistance: 10000 }, 4, -4);
      const r2 = L.add('resistor', { resistance: 10000 }, 10, 2, 1);
      const c = L.add('electrolytic', { capacitance: 47 }, 6, 2, 1);
      r.label = 'R';
      r2.label = 'R_yük';
      c.label = 'C';
      L.wire(L.T(uno, '9'), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(c, '+'), 'yellow');
      L.wire(L.T(c, '−'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(r2, 0), L.T(c, '+'), 'yellow');
      L.wire(L.T(r2, 1), L.T(uno, 'GND'), 'black');
      L.wire(L.T(c, '+'), L.T(uno, 'A0'), 'green');
      L.note('Tesis: PWM → RC → A0 · hedef = 400', 4, -9);
      return L.c;
    },
    setupText: 'Arduino, pin 9’dan PWM ile bir **RC tesisi** sürüyor ve çıkışını A0’dan okuyor. Kod ayrık **PI** kontrolcü: Kp = 2, **Ki = 0** (yalnız P). Seri monitörde ölçüm `y` ve hata `e` akıyor.',
    steps: [
      { kind: 'calc', text: 'Yalnız P kontrolle (Kp = 2, K ≈ 2) kalıcı durumda y kaç ADC birimi olur?', unit: '', answer: 320, tol: 0.02, why: 'y = Kp·K/(1 + Kp·K) · r = 4/5 × 400 = 320.' },
      { kind: 'measure', text: 'Seri monitördeki son **y** değeri nedir?', unit: '', answer: (x) => lastY(x) ?? 0, tol: 0.02, abs: 2, why: 'Hesapla uyumlu: P kontrol hatayı küçültür ama sıfırlayamaz — u = Kp·e sıfırdan farklı olmak için e ≠ 0 olmalı.' },
      { kind: 'predict', text: 'Kp’yi 2’den 20’ye çıkarırsan ne olur?', options: ['Hata tamamen sıfırlanır', 'Hata ~10’a düşer ama sıfır olmaz', 'Hata artar', 'Hiçbir şey değişmez'], answer: 1, why: 'e_ss = 400/(1 + 40) ≈ 10. Çok büyük Kp gürültüyü yükseltir ve gerçek (gecikmeli) sistemlerde salınım yapar.' },
      { text: '**Görev:** Kodda `Ki`’yi sıfırdan büyük yap (örn. 5.0) ve hatanın **|e| ≤ 3** olmasını sağla. Kp’yi 5’in üstüne çıkarma.', code: true, solution: PI_SOL, check: (x) => kiOf(x) > 0 && kpOf(x) <= 5 && lastE(x) != null && Math.abs(lastE(x)) <= 3 && noError(x), why: 'İntegral, hata sıfır olana dek u’yu değiştirmeye devam eder; kalıcı durumda u’yu tutan artık integral terimidir.' },
      { kind: 'observe', text: 'Seri monitörde y’nin önce 400’ü biraz aşıp sonra oturduğunu gör.', why: 'İntegral terimi aşma (overshoot) getirir; Kd veya daha küçük Ki ile azaltılır.' },
    ],
    quiz: [
      { q: 'Kalıcı durum hatasını sıfırlayan terim?', options: ['P', 'I', 'D', 'Hiçbiri'], answer: 1, explain: 'İntegral, sıfırdan farklı her hatayı biriktirir.' },
      { q: 'D teriminin dezavantajı?', options: ['Kalıcı hata yaratır', 'Ölçüm gürültüsünü büyütür', 'Yavaşlatır', 'Kararsızlaştırır'], answer: 1, explain: 'Türev yüksek frekanslı gürültüyü yükseltir; genelde filtreli kullanılır.' },
      { q: 'Integral windup nedir?', options: ['Çıkış doyumdayken integralin şişmesi ve büyük aşma', 'Sensör arızası', 'PWM frekansı hatası', 'Kp çok küçük'], answer: 0, explain: 'Anti-windup ile önlenir.' },
    ],
    summary: ['Kapalı çevrim: e = r − y → C(s) → u → G(s).', 'Yalnız P: e_ss = r/(1 + Kp·K).', 'I terimi kalıcı hatayı sıfırlar, aşma getirebilir.', 'D aşmayı sönümler; gürültüye dikkat, anti-windup şart.'],
  },
];
