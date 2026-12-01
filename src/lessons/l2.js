// Seviye 2 — Devre yasaları
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, ARROW_DEF, loopSketch } from './kit.js';

const res = (x) => comps(x, 'resistor');

export const L2 = [
  // ------------------------------------------------------------------ 2.1
  {
    id: 'l2-ohm',
    level: 2,
    title: '2.1 Ohm yasası: V = I · R',
    tagline: 'Elektroniğin en önemli formülü',
    duration: '20 dk',
    parts: ['Ayarlı güç kaynağı', 'Direnç', 'Multimetre'],
    goals: ['Gerilim, akım ve direnç arasındaki **doğrusal** ilişkiyi deneyle bulmak', 'V = I·R formülünü üç biçimde kullanmak', 'Akım–gerilim grafiğinin eğiminin direnç olduğunu görmek'],
    theory: [
      { h: 'Deneysel bir yasa' },
      { p: '1827’de Georg Simon Ohm, bir iletkenden geçen akımın uçlarındaki gerilimle **doğru orantılı** olduğunu deneylerle buldu. Orantı sabiti iletkenin **direncidir**.' },
      { formula: 'V = I · R    ⇔    I = V / R    ⇔    R = V / I', where: 'V: gerilim (volt) · I: akım (amper) · R: direnç (ohm)' },
      { fig: sketch(`<polygon points="190,20 110,150 270,150" class="sk-s"/><line x1="130" y1="105" x2="250" y2="105" class="sk-s"/><line x1="190" y1="105" x2="190" y2="150" class="sk-s"/>${sym.text(190, 80, 'V', 'sk-m')}${sym.text(160, 135, 'I', 'sk-m')}${sym.text(220, 135, 'R', 'sk-m')}${sym.text(190, 172, 'Bulmak istediğini kapat; kalan ikisi formülü verir', 'sk-t')}`, 380, 180), caption: 'Ohm üçgeni: V’yi kapatırsan I × R, I’yı kapatırsan V / R kalır.' },
      { h: 'Grafikle görmek' },
      { p: 'Bir direnci farklı gerilimlerle besleyip akımı ölçersek noktalar bir **doğru** üzerine düşer. Bu doğrunun eğimi 1/R’dir: büyük direnç = yatık doğru = aynı gerilimde daha az akım.' },
      { fig: plot({ series: [{ fn: (v) => (v / 100) * 1000, label: 'R = 100 Ω' }, { fn: (v) => (v / 220) * 1000, label: 'R = 220 Ω', color: '#f59e0b' }, { fn: (v) => (v / 470) * 1000, label: 'R = 470 Ω', color: '#22c55e' }], x0: 0, x1: 12, y0: 0, y1: 120, xlabel: 'Gerilim (V)', ylabel: 'Akım (mA)' }) },
      { box: 'example', text: '12 V uygulanan bir dirençten 40 mA geçiyor. R = ?\nR = V / I = 12 / 0,040 = **300 Ω**.' },
      { box: 'mistake', text: 'Birimleri karıştırma: mA ve kΩ kullanırken ya hepsini temel birime (A, Ω) çevir ya da “V = mA × kΩ” kısayolunu kullan (1 mA × 1 kΩ = 1 V).' },
      { box: 'note', text: 'Ohm yasası dirençler gibi **doğrusal (omik)** parçalar için geçerlidir. Diyot, LED, ampul flamanı gibi parçalarda direnç akımla değişir — onları ilerideki derslerde inceleyeceğiz.' },
      { calc: { title: 'Ohm hesaplayıcı', inputs: [{ k: 'V', label: 'Gerilim', unit: 'V', v: 9 }, { k: 'R', label: 'Direnç', unit: 'Ω', v: 330 }], out: (v) => `I = ${v.V} / ${v.R} = **${((v.V / v.R) * 1000).toFixed(2)} mA**` } },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 3, internalR: 0.01 }, -7, 0, 1);
      const r = L.add('resistor', { resistance: 220, ratedPower: 1 }, 2, -4);
      const am = L.add('ammeter', {}, 5, 2, 1);
      const vm = L.add('voltmeter', {}, 2, -9);
      L.wire(L.T(ps, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(am, '+'), 'yellow');
      L.wire(L.T(am, '−'), L.T(ps, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(r, 0), 'red');
      L.wire(L.T(vm, '−'), L.T(r, 1), 'black');
      return L.c;
    },
    setupText: 'Ayarlı güç kaynağı (3 V) → **220 Ω** direnç → ampermetre. Voltmetre direncin uçlarında.',
    steps: [
      { kind: 'measure', text: 'Ampermetredeki akımı oku (**mA**).', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, why: 'I = 3 / 220 ≈ 13,6 mA.' },
      { text: 'Güç kaynağının gerilimini **6 V** yap.', hint: 'Güç kaynağını seç, kaydırıcıyı 6 V’a getir.', check: (x) => Math.abs((first(x, 'dcsupply')?.props.voltage ?? 0) - 6) < 0.05, why: 'Gerilimi iki katına çıkardın.' },
      { kind: 'measure', text: 'Yeni akım değeri kaç **mA**?', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, why: 'Akım da iki katına çıktı (~27,3 mA): akım gerilimle **doğru orantılıdır**.' },
      { kind: 'calc', text: 'Gerilim 6 V kalsın. Akımın **10 mA** olması için direnç kaç Ω olmalı?', unit: 'Ω', answer: 600, tol: 0.01, why: 'R = V / I = 6 / 0,010 = 600 Ω.' },
      { text: 'Direnci seç ve değerini hesapladığın **600 Ω** yap. Ampermetre ~10 mA göstermeli.', check: (x) => Math.abs(I(x, first(x, 'ammeter')) - 0.01) < 0.0005, why: 'Hesap ile simülasyon örtüştü: Ohm yasası direnç seçmenin temel aracıdır.' },
      { kind: 'measure', text: 'Voltmetre direncin uçlarında kaç V gösteriyor?', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: 'Kaynağın tüm gerilimi (~6 V) direnç üzerinde düşüyor; ampermetrenin direnci yok denecek kadar küçük.' },
    ],
    quiz: [
      { q: '9 V’luk pile 450 Ω direnç bağlanırsa akım?', options: ['2 mA', '20 mA', '50 mA', '4,05 A'], answer: 1, explain: 'I = 9 / 450 = 0,02 A = 20 mA.' },
      { q: '2 kΩ’luk dirençten 3 mA geçiyor. Uçlarındaki gerilim?', options: ['0,6 V', '6 V', '1,5 V', '666 V'], answer: 1, explain: 'V = I·R = 0,003 × 2000 = 6 V (veya 3 mA × 2 kΩ = 6 V).' },
      { q: 'Direnç sabitken gerilim üç katına çıkarsa akım?', options: ['Üçte birine iner', 'Değişmez', 'Üç katına çıkar', 'Dokuz katına çıkar'], answer: 2, explain: 'I = V/R: R sabitken akım gerilimle doğru orantılıdır.' },
      { q: 'Akım–gerilim grafiğinde daha dik doğru hangi direnci gösterir?', options: ['Daha büyük direnç', 'Daha küçük direnç', 'Aynı direnç', 'Sonsuz direnç'], answer: 1, explain: 'Eğim I/V = 1/R; dik doğru = küçük direnç = aynı gerilimde çok akım.' },
    ],
    summary: ['**V = I · R** — üç büyüklükten ikisini biliyorsan üçüncüsünü bulursun.', 'R sabitken akım gerilimle doğru orantılıdır; V sabitken akım dirençle ters orantılıdır.', 'I–V grafiği omik parçalar için bir doğrudur; eğimi 1/R.', 'Hesapta birimleri tutarlı kullan: V = mA × kΩ kısayolu pratiktir.'],
    further: 'Direncin yerine bir ampul koy ve gerilimi 1 V adımlarla artırarak akımları not et. Ampul neden tam doğru vermiyor? (Flamanın direnci ısındıkça artar.)',
  },

  // ------------------------------------------------------------------ 2.2
  {
    id: 'l2-seri',
    level: 2,
    title: '2.2 Seri devre ve Kirchhoff gerilim yasası',
    tagline: 'Aynı akım, paylaşılan gerilim',
    duration: '20 dk',
    parts: ['Pil', '3 direnç', 'Multimetre'],
    goals: ['Seri devrede akımın her yerde **aynı** olduğunu görmek', 'Eşdeğer direnci hesaplamak: R = R₁ + R₂ + R₃', 'Gerilimlerin toplamının kaynağa eşit olduğunu (**KGY**) doğrulamak'],
    theory: [
      { h: 'Seri bağlantı' },
      { p: 'Parçalar **tek bir yol** üzerinde art arda dizilirse seri bağlanmış olur. Akımın başka gidecek yeri yoktur; bu yüzden **her parçadan aynı akım** geçer.' },
      { fig: loopSketch([{ kind: 'resistor', label: 'R1 100 Ω' }, { kind: 'resistor', label: 'R2 200 Ω' }, { kind: 'resistor', label: 'R3 300 Ω' }], '12 V', { meter: 'I aynı' }) },
      { h: 'Eşdeğer direnç' },
      { formula: 'R_eş = R₁ + R₂ + R₃ + …', where: 'Seri dirençler toplanır; eşdeğer direnç en büyük dirençten de büyüktür.' },
      { h: 'Kirchhoff’un Gerilim Yasası (KGY)' },
      { p: 'Kapalı bir döngü boyunca gerilim artışlarının toplamı, gerilim düşümlerinin toplamına eşittir. Basitçe: **kaynağın gerilimi seri parçalar arasında paylaşılır**.' },
      { formula: 'V_kaynak = V₁ + V₂ + V₃', where: 'Her parçadaki gerilim Vₖ = I · Rₖ — büyük direnç, büyük pay alır.' },
      { box: 'example', text: '12 V, R1 = 100 Ω, R2 = 200 Ω, R3 = 300 Ω:\nR_eş = 600 Ω → I = 12 / 600 = 20 mA\nV1 = 2 V, V2 = 4 V, V3 = 6 V → toplam 12 V ✓' },
      { box: 'life', text: 'Eski tip yılbaşı ampulleri seri bağlıydı: biri yanınca hepsi sönerdi, çünkü tek yol kopuyordu. Seri bağlantının dezavantajı budur.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 12, internalR: 0 }, -9, 0, 1);
      const r1 = L.add('resistor', { resistance: 100 }, -4, -4);
      const r2 = L.add('resistor', { resistance: 200 }, 2, -4);
      const r3 = L.add('resistor', { resistance: 300 }, 7, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(r3, 0), 'yellow');
      L.wire(L.T(r3, 1), L.T(b, '−'), 'black');
      L.add('multimeter', { mode: 'vdc' }, -1, 7);
      return L.c;
    },
    setupText: '12 V pil ile seri bağlı **R1 = 100 Ω, R2 = 200 Ω, R3 = 300 Ω**. Multimetre masada.',
    steps: [
      { kind: 'calc', text: 'Devrenin **eşdeğer direnci** kaç Ω?', unit: 'Ω', answer: 600, tol: 0.001, why: '100 + 200 + 300 = 600 Ω.' },
      { kind: 'calc', text: 'Devreden geçen akım kaç **mA**?', unit: 'mA', answer: 20, tol: 0.01, why: 'I = 12 V / 600 Ω = 20 mA. Bu akım üç dirençten de geçer.' },
      { text: 'Multimetreyi **V ⎓** kademesinde **R2’nin uçlarına** bağla.', check: (x) => { const v = meter(x, 'vdc'); return v != null && Math.abs(Math.abs(v) - 4) < 0.15; }, why: 'R2 üzerinde 20 mA × 200 Ω = 4 V düşüyor.' },
      { kind: 'measure', text: 'Probları **R3**’e taşı. R3’ün gerilimi kaç V?', unit: 'V', answer: (x) => V(x, res(x)[2]), why: 'V3 = 20 mA × 300 Ω = 6 V. En büyük direnç gerilimin en büyük payını aldı.' },
      { kind: 'predict', text: 'R1 (2 V) + R2 (4 V) + R3 (6 V) toplamı neye eşittir?', options: ['Pilin gerilimine (12 V)', 'Hiçbir şeye, rastgele', 'Akıma'], answer: 0, why: 'Kirchhoff’un gerilim yasası: döngüdeki düşümlerin toplamı kaynağa eşittir.' },
      { text: 'R2’yi **kısa devre** etmeden, değerini **0,6 kΩ**’a (600 Ω) çıkar. Akım ne oldu?', check: (x) => Math.abs((res(x)[1]?.props.resistance ?? 0) - 600) < 1 && Math.abs(I(x, res(x)[0]) - 0.012) < 0.0005, why: 'R_eş 1000 Ω oldu, akım 12 mA’e düştü. Seri devrede bir parçanın değişmesi **hepsinin** akımını etkiler.' },
    ],
    quiz: [
      { q: 'Seri bağlı 1 kΩ ve 2 kΩ’un eşdeğeri?', options: ['0,67 kΩ', '1,5 kΩ', '3 kΩ', '2 kΩ'], answer: 2, explain: 'Seride toplanır: 3 kΩ.' },
      { q: 'Seri devrede hangi büyüklük tüm parçalarda aynıdır?', options: ['Gerilim', 'Akım', 'Güç', 'Direnç'], answer: 1, explain: 'Tek yol olduğu için akım aynıdır; gerilim dirençle orantılı paylaşılır.' },
      { q: '9 V kaynağa seri iki eşit direnç bağlı. Her birinin gerilimi?', options: ['9 V', '4,5 V', '18 V', '3 V'], answer: 1, explain: 'Eşit dirençler gerilimi eşit paylaşır: 9 / 2 = 4,5 V.' },
    ],
    summary: ['Seri devrede **akım her yerde aynıdır**.', '**R_eş = R₁ + R₂ + …**', '**KGY:** kaynak gerilimi = parçaların gerilimlerinin toplamı.', 'Büyük direnç gerilimin büyük payını alır; bir parça koparsa tüm devre durur.'],
  },

  // ------------------------------------------------------------------ 2.3
  {
    id: 'l2-paralel',
    level: 2,
    title: '2.3 Paralel devre ve Kirchhoff akım yasası',
    tagline: 'Aynı gerilim, paylaşılan akım',
    duration: '20 dk',
    parts: ['Pil', 'Ampuller', 'Ampermetreler'],
    goals: ['Paralel kollarda gerilimin **aynı** olduğunu görmek', 'Kol akımlarının toplamının ana akıma eşit olduğunu (**KAY**) doğrulamak', 'Paralel eşdeğer direnci hesaplamak'],
    theory: [
      { h: 'Paralel bağlantı' },
      { p: 'Parçaların uçları **aynı iki noktaya** bağlanırsa paralel bağlanmış olurlar. Her kol doğrudan kaynağa bağlıdır, bu yüzden **her kolun gerilimi aynıdır**. Evdeki prizler ve lambalar paraleldir: biri kapansa diğerleri çalışmaya devam eder.' },
      { fig: sketch(`${ARROW_DEF}${sym.battery(40, 90, '6 V')}${sym.wire([[40, 65], [40, 30], [300, 30]])}${sym.wire([[40, 115], [40, 150], [300, 150]])}${[130, 210, 290].map((x, i) => `${sym.wire([[x, 30], [x, 65]])}${sym.lamp(x, 90, `L${i + 1}`)}${sym.wire([[x, 102], [x, 150]])}${sym.dot(x, 30)}${sym.dot(x, 150)}`).join('')}${sym.arrow(60, 22, 110, 22, 'I toplam')}`, 330, 170), caption: 'Üç ampul aynı iki düğüm arasında: hepsi 6 V görür.' },
      { h: 'Kirchhoff’un Akım Yasası (KAY)' },
      { p: 'Bir **düğüme** (birleşme noktasına) giren akımların toplamı, çıkan akımların toplamına eşittir. Yük yolda kaybolmaz ya da birikmez.' },
      { formula: 'I_toplam = I₁ + I₂ + I₃', where: 'Her kolun akımı Iₖ = V / Rₖ — küçük dirençli kol daha çok akım çeker.' },
      { h: 'Eşdeğer direnç' },
      { formula: '1 / R_eş = 1 / R₁ + 1 / R₂ + …    (iki direnç için R_eş = R₁·R₂ / (R₁ + R₂))', where: 'Paralel eşdeğer direnç, en küçük dirençten bile küçüktür: her yeni kol akıma yeni bir yol açar.' },
      { box: 'example', text: '6 V’a paralel 12 Ω, 24 Ω, 36 Ω:\nI₁ = 0,5 A, I₂ = 0,25 A, I₃ = 0,167 A → I = 0,917 A\nR_eş = 6 / 0,917 ≈ 6,55 Ω (en küçük kol 12 Ω’dan küçük ✓)' },
      { box: 'warn', text: 'Bir prize çok fazla cihaz takmak (paralel kol eklemek) toplam akımı artırır. Uzatma kablosunun ve sigortanın taşıyabileceği akım sınırlıdır — çoklu prizlerin ısınmasının nedeni budur.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 6, internalR: 0 }, -10, 0, 1);
      const am = L.add('ammeter', {}, -6, -5);
      const j1 = L.add('junction', {}, -2, -5);
      const j2 = L.add('junction', {}, -2, 5);
      const lamps = [12, 24, 36].map((R, i) => L.add('lamp', { resistance: R, ratedPower: 5 }, 2 + i * 4, 0, 1));
      L.wire(L.T(b, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(j1, 0), 'red');
      L.wire(L.T(b, '−'), L.T(j2, 0), 'black');
      let pa = L.T(j1, 0);
      let pb = L.T(j2, 0);
      lamps.forEach((lp) => {
        L.wire(pa, L.T(lp, 0), 'red');
        L.wire(pb, L.T(lp, 1), 'black');
        pa = L.T(lp, 0);
        pb = L.T(lp, 1);
      });
      return L.c;
    },
    setupText: '6 V pil, ana hatta bir **ampermetre** ve paralel bağlı **12 Ω, 24 Ω, 36 Ω** ampuller.',
    steps: [
      { kind: 'measure', text: 'Ana hattaki ampermetre kaç **A** gösteriyor?', unit: 'A', answer: (x) => I(x, first(x, 'ammeter')), why: 'Toplam akım ≈ 0,917 A: üç kolun akımlarının toplamı.' },
      { kind: 'calc', text: '**12 Ω**’luk ampulden geçen akımı hesapla (A).', unit: 'A', answer: 0.5, tol: 0.01, why: 'Her kolda 6 V var: I = 6 / 12 = 0,5 A.' },
      { kind: 'observe', text: 'Ampulleri tek tek seçip sağ paneldeki **Gerilim** değerlerine bak. Hepsi kaç volt?', why: 'Hepsi 6 V: paralel kollarda gerilim aynıdır. Akımlar ise farklıdır (0,5 A, 0,25 A, 0,167 A).' },
      { kind: 'predict', text: '36 Ω’luk ampulü **silersek** ana hattaki akım ne olur?', options: ['Artar', 'Azalır', 'Aynı kalır'], answer: 1, why: 'Bir kol eksilince o kolun akımı (0,167 A) toplamdan düşer; diğer ampuller etkilenmez.' },
      { text: 'Deneyelim: 36 Ω’luk ampulü (en sağdaki) **sil**. Diğer iki ampul yanmaya devam etmeli.', check: (x) => comps(x, 'lamp').length === 2 && Math.abs(I(x, first(x, 'ammeter')) - 0.75) < 0.03, why: 'Ana akım 0,75 A’e indi; kalan ampullerin parlaklığı değişmedi. Seri devrenin aksine paralelde kollar birbirinden bağımsızdır.' },
      { kind: 'calc', text: 'Kalan **12 Ω ∥ 24 Ω**’un eşdeğer direnci kaç Ω?', unit: 'Ω', answer: 8, tol: 0.01, why: '12·24 / (12+24) = 288 / 36 = 8 Ω. Kontrol: 6 V / 8 Ω = 0,75 A ✓' },
    ],
    quiz: [
      { q: 'İki eşit 100 Ω direnç paralel bağlanırsa eşdeğer?', options: ['200 Ω', '100 Ω', '50 Ω', '25 Ω'], answer: 2, explain: 'Eşit dirençlerde R/n: 100 / 2 = 50 Ω.' },
      { q: 'Bir düğüme 3 A ve 2 A giriyor, bir kol 4 A çıkarıyor. Diğer çıkış kolu?', options: ['1 A', '5 A', '9 A', '0 A'], answer: 0, explain: 'KAY: girenler = çıkanlar → 5 = 4 + I → I = 1 A.' },
      { q: 'Evdeki lambalar neden paralel bağlıdır?', options: ['Daha ucuz olduğu için', 'Her biri tam şebeke gerilimini alsın ve bağımsız çalışsın diye', 'Akım azalsın diye', 'Seri bağlanamaz'], answer: 1, explain: 'Paralelde her yük kaynağın tam gerilimini görür ve biri kapanınca diğerleri etkilenmez.' },
    ],
    summary: ['Paralel kollarda **gerilim aynıdır**.', '**KAY:** düğüme giren akımlar = çıkan akımlar; I = I₁ + I₂ + …', '**1/R_eş = 1/R₁ + 1/R₂ + …**; eşdeğer en küçük koldan da küçüktür.', 'Kol eklemek toplam akımı artırır; kollar birbirinden bağımsızdır.'],
  },

  // ------------------------------------------------------------------ 2.4
  {
    id: 'l2-bolucu',
    level: 2,
    title: '2.4 Gerilim bölücü ve potansiyometre',
    tagline: 'Bir gerilimden daha küçüğünü elde etmek',
    duration: '20 dk',
    parts: ['Pil', 'Dirençler', 'Potansiyometre', 'Multimetre'],
    goals: ['Gerilim bölücü formülünü türetmek ve kullanmak', 'Potansiyometrenin ayarlı bir bölücü olduğunu anlamak', 'Yükün bölücüyü nasıl bozduğunu (yükleme etkisi) görmek'],
    theory: [
      { h: 'İki seri direnç = bölücü' },
      { p: 'Seri bağlı iki direncin ortasından alınan gerilim, kaynağın bir **kesridir**. Seri devredeki gerilim paylaşımını (KGY) bilerek kolayca türetilir:' },
      { formula: 'V_çıkış = V_giriş · R₂ / (R₁ + R₂)', where: 'R₁: üstteki (kaynağa yakın) direnç · R₂: alttaki (toprağa giden) direnç · V_çıkış: R₂ üzerindeki gerilim' },
      { fig: sketch(`${sym.battery(50, 90, 'Vg')}${sym.wire([[50, 65], [50, 20], [160, 20], [160, 30]])}${sym.resistor(160, 55, 'R1', true)}${sym.wire([[160, 80], [160, 100]])}${sym.resistor(160, 125, 'R2', true)}${sym.wire([[160, 150], [160, 160], [50, 160], [50, 115]])}${sym.dot(160, 90)}${sym.wire([[160, 90], [260, 90]])}${sym.dot(260, 90)}${sym.text(280, 94, 'Vç', 'sk-t')}${sym.ground(160, 160)}`, 320, 185) },
      { box: 'example', text: '9 V, R₁ = 10 kΩ, R₂ = 4,7 kΩ → Vç = 9 × 4,7 / 14,7 ≈ **2,88 V**.' },
      { h: 'Potansiyometre' },
      { p: 'Potansiyometre, üzerinde kayan bir orta ucu (silecek) olan dirençtir. Üç bacağı vardır: iki uç toplam direnci, orta uç bölücünün çıkışını verir. Döndürdükçe R₁ ve R₂ oranı değişir ve çıkış 0 ile V_giriş arasında ayarlanır. Ses düğmeleri, joystickler ve Arduino’daki analog girişler bunu kullanır.' },
      { h: 'Yükleme etkisi' },
      { p: 'Bölücünün çıkışına bir yük (R_L) bağlarsan, R_L alttaki dirençle **paralel** olur ve çıkış gerilimi düşer. Kural: yük direnci R₂’den **en az 10 kat büyük** olmalıdır. Bu yüzden bölücüler büyük akım isteyen yükleri (motor, lamba) beslemek için değil, **ölçüm ve sinyal** için kullanılır.' },
      { calc: { title: 'Bölücü hesaplayıcı', inputs: [{ k: 'V', label: 'Vgiriş', unit: 'V', v: 9 }, { k: 'a', label: 'R1', unit: 'Ω', v: 10000 }, { k: 'b', label: 'R2', unit: 'Ω', v: 4700 }], out: (v) => `Vçıkış = **${((v.V * v.b) / (v.a + v.b)).toFixed(3)} V**` } },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -9, 0, 1);
      const r1 = L.add('resistor', { resistance: 10000 }, -3, -4);
      const r2 = L.add('resistor', { resistance: 4700 }, 2, 0, 1);
      const vm = L.add('voltmeter', {}, 7, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(b, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(r2, 0), 'yellow');
      L.wire(L.T(vm, '−'), L.T(r2, 1), 'black');
      L.add('potentiometer', { resistance: 10000, position: 50 }, -2, 7);
      return L.c;
    },
    setupText: '9 V → **R1 = 10 kΩ** → **R2 = 4,7 kΩ** → GND bölücüsü; voltmetre R2 üzerinde. Ayrıca masada bağlanmamış bir 10 kΩ potansiyometre var.',
    steps: [
      { kind: 'calc', text: 'Formülle çıkış gerilimini hesapla.', unit: 'V', answer: (9 * 4.7) / 14.7, tol: 0.01, why: '9 × 4700 / 14 700 ≈ 2,88 V.' },
      { kind: 'measure', text: 'Voltmetrenin gösterdiği değeri yaz.', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: 'Ölçüm hesapla örtüşüyor. Voltmetrenin 10 MΩ iç direnci 4,7 kΩ’dan çok büyük olduğu için bölücüyü bozmuyor.' },
      { kind: 'predict', text: 'Çıkışa (R2’ye paralel) **4,7 kΩ’luk bir yük** bağlarsak çıkış gerilimi?', options: ['Aynı kalır', 'Belirgin şekilde düşer', 'Artar'], answer: 1, why: '4,7 kΩ ∥ 4,7 kΩ = 2,35 kΩ olur; bölücünün alt kolu küçülür ve çıkış ~1,71 V’a düşer. Yükleme etkisi!' },
      { text: 'Şimdi **potansiyometreyi** bölücü olarak kullan: iki dış ucunu pilin + ve − ucuna, **orta ucunu** voltmetrenin + ucuna bağla (voltmetrenin − ucu pilin − ucunda kalsın). R1–R2 bölücüsünü silebilirsin.', hint: 'Potansiyometrenin terminalleri: 1, Orta, 3.', check: (x) => {
          const p = first(x, 'potentiometer');
          if (!p || I(x, p) < 1e-5) return false;
          const v = V(x, first(x, 'voltmeter'));
          const f = p.props.position / 100;
          return v > 0.3 && (Math.abs(v - 9 * f) < 0.3 || Math.abs(v - 9 * (1 - f)) < 0.3);
        }, why: 'Potansiyometrenin orta ucu ayarlı bir bölücü çıkışı veriyor.' },
      { text: 'Potansiyometreyi çevirip voltmetrede **yaklaşık 3,3 V** elde et.', hint: 'Potansiyometreyi seçip “Konum” kaydırıcısını oynat.', check: (x) => Math.abs(V(x, first(x, 'voltmeter')) - 3.3) < 0.15, why: '3,3 V, mikrodenetleyicilerin (ESP32, Pico) çalışma gerilimidir. Bir bölücü 5 V’luk bir sinyali 3,3 V’luk bir girişe uygun hâle getirmek için sık kullanılır.' },
    ],
    quiz: [
      { q: '12 V, R1 = R2 = 1 kΩ bölücüsünün çıkışı?', options: ['12 V', '6 V', '3 V', '0 V'], answer: 1, explain: 'Eşit dirençler: çıkış girişin yarısı.' },
      { q: '5 V’tan 1 V elde etmek için R1/R2 oranı ne olmalı?', options: ['1/4', '4', '5', '1'], answer: 1, explain: 'Vç/Vg = R2/(R1+R2) = 1/5 → R1 = 4·R2.' },
      { q: 'Gerilim bölücüyle neden motor beslenmez?', options: ['Motor gerilim istemez', 'Yük akımı bölücüyü bozar, çıkış düşer ve dirençlerde enerji boşa harcanır', 'Bölücü AC üretir', 'Motor çok küçüktür'], answer: 1, explain: 'Yük, alt kola paralel olur ve çıkışı düşürür; ayrıca dirençler ısıya enerji harcar. Bunun için regülatör kullanılır.' },
    ],
    summary: ['**Vç = Vg · R₂ / (R₁ + R₂)**', 'Potansiyometre ayarlı bir gerilim bölücüdür (orta uç = çıkış).', 'Yük direnci R₂’den en az 10 kat büyük olmalı; yoksa çıkış düşer.', 'Bölücüler ölçüm/sinyal içindir; güç beslemek için regülatör kullanılır.'],
  },

  // ------------------------------------------------------------------ 2.5
  {
    id: 'l2-kirchhoff',
    level: 2,
    title: '2.5 Karma devre çözümü (Kirchhoff yasaları)',
    tagline: 'Seri ve paralel birlikte',
    duration: '25 dk',
    parts: ['Pil', 'Dirençler', 'Ampermetre'],
    goals: ['Karma devreyi adım adım sadeleştirmek', 'KAY ve KGY’yi birlikte uygulamak', 'Hesaplanan değerleri simülasyonla doğrulamak'],
    theory: [
      { h: 'Strateji' },
      { steps: ['Paralel grupları bul ve eşdeğerleriyle değiştir.', 'Kalan seri dirençleri topla → toplam eşdeğer.', 'Toplam akımı bul: I = V / R_eş.', 'Geri giderek her parçanın gerilimini (V = I·R) ve paralel kol akımlarını (KAY) hesapla.', 'Sağlama yap: her döngüde gerilimlerin toplamı kaynağa eşit mi (KGY)?'] },
      { fig: sketch(`${ARROW_DEF}${sym.battery(40, 95, '12 V')}${sym.wire([[40, 70], [40, 30], [70, 30]])}${sym.resistor(110, 30, 'R1 100 Ω')}${sym.wire([[135, 30], [200, 30]])}${sym.dot(200, 30)}${sym.wire([[200, 30], [200, 50]])}${sym.wire([[200, 30], [290, 30], [290, 50]])}${sym.resistor(200, 85, 'R2 300', true)}${sym.resistor(290, 85, 'R3 600', true)}${sym.wire([[200, 110], [200, 150]])}${sym.wire([[290, 110], [290, 150], [40, 150], [40, 120]])}${sym.dot(200, 150)}`, 340, 170), caption: 'R1, (R2 ∥ R3) grubuna seri.' },
      { box: 'example', text: 'R2 ∥ R3 = 300·600 / 900 = 200 Ω\nR_eş = 100 + 200 = 300 Ω → I = 12 / 300 = **40 mA**\nV1 = 40 mA × 100 Ω = 4 V → paralel grup: 12 − 4 = **8 V**\nI2 = 8 / 300 = 26,7 mA, I3 = 8 / 600 = 13,3 mA → toplam 40 mA ✓' },
      { box: 'tip', text: 'Gerçek devreleri çözen programlar (SPICE ve bu simülasyon) aynı yasaları **düğüm gerilimi yöntemiyle** matris hâline getirip çözer. Elle çözdüğün her devre, bilgisayarın yaptığının küçük bir örneğidir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 12, internalR: 0 }, -10, 0, 1);
      const r1 = L.add('resistor', { resistance: 100 }, -5, -4);
      const j1 = L.add('junction', {}, 0, -4);
      const j2 = L.add('junction', {}, 0, 4);
      const r2 = L.add('resistor', { resistance: 300 }, 2, 0, 1);
      const r3 = L.add('resistor', { resistance: 600 }, 7, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(j1, 0), 'yellow');
      L.wire(L.T(j1, 0), L.T(r2, 0), 'yellow');
      L.wire(L.T(j1, 0), L.T(r3, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(j2, 0), 'black');
      L.wire(L.T(r3, 1), L.T(j2, 0), 'black');
      L.wire(L.T(j2, 0), L.T(b, '−'), 'black');
      L.add('multimeter', { mode: 'vdc' }, -3, 8);
      return L.c;
    },
    setupText: '12 V → **R1 = 100 Ω** → (**R2 = 300 Ω ∥ R3 = 600 Ω**) karma devresi ve bir multimetre.',
    steps: [
      { kind: 'calc', text: 'R2 ∥ R3 eşdeğeri kaç Ω?', unit: 'Ω', answer: 200, tol: 0.01, why: '300 × 600 / 900 = 200 Ω.' },
      { kind: 'calc', text: 'Toplam akım kaç **mA**?', unit: 'mA', answer: 40, tol: 0.01, why: 'R_eş = 300 Ω → 12 / 300 = 40 mA.' },
      { kind: 'calc', text: 'Paralel grubun (R2 ve R3) gerilimi kaç V?', unit: 'V', answer: 8, tol: 0.01, why: 'R1’de 4 V düşer (KGY): 12 − 4 = 8 V.' },
      { text: 'Hesabını doğrula: multimetreyi **R3’ün uçlarına** bağla.', check: (x) => { const v = meter(x, 'vdc'); return v != null && Math.abs(Math.abs(v) - 8) < 0.2; }, why: 'Ölçüm 8 V: R2 ve R3 paralel oldukları için ikisi de 8 V görür.' },
      { kind: 'calc', text: 'R3’ten geçen akım kaç **mA**?', unit: 'mA', answer: 8 / 0.6, tol: 0.02, why: '8 V / 600 Ω ≈ 13,3 mA. R2’den 26,7 mA geçer; toplam 40 mA ✓ (KAY).' },
      { kind: 'predict', text: 'R3’ü **sökersek** R1’in gerilimi?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 1, why: 'Paralel grup 300 Ω’a çıkar, R_eş 400 Ω olur ve akım 30 mA’e düşer: V1 = 3 V (azalır), R2’nin gerilimi 9 V’a çıkar.' },
    ],
    quiz: [
      { q: 'Karma devre çözerken ilk adım genellikle nedir?', options: ['Toplam akımı tahmin etmek', 'Paralel ve seri grupları eşdeğerleriyle sadeleştirmek', 'Rastgele ölçüm yapmak', 'Pili değiştirmek'], answer: 1, explain: 'Önce sadeleştirip toplam eşdeğeri bulursun, sonra geri dönerek ayrıntıları hesaplarsın.' },
      { q: 'KGY neyin korunumuna dayanır?', options: ['Yükün', 'Enerjinin', 'Kütlenin', 'Momentumun'], answer: 1, explain: 'Döngüde bir yükün kazandığı ve kaybettiği enerji eşittir: enerji korunumu. KAY ise yük korunumudur.' },
    ],
    summary: ['Sadeleştir → toplam akımı bul → geri giderek her parçayı çöz → sağlama yap.', '**KAY** yük korunumu, **KGY** enerji korunumudur.', 'Simülasyon da aynı yasaları düğüm gerilimi yöntemiyle çözer.'],
  },

  // ------------------------------------------------------------------ 2.6
  {
    id: 'l2-guc',
    level: 2,
    title: '2.6 Güç, enerji ve ısınma',
    tagline: 'Neden parçalar ısınır ve yanar?',
    duration: '20 dk',
    parts: ['Güç kaynağı', 'Direnç', 'Ampul'],
    goals: ['Elektriksel gücü hesaplamak: P = V·I = I²·R = V²/R', 'Anma gücünün aşılmasının sonuçlarını görmek', 'Enerjiyi (Wh, kWh) hesaplamak'],
    theory: [
      { h: 'Güç: enerjinin harcanma hızı' },
      { p: 'Bir parçadan geçen her coulomb yük, uçlar arasındaki gerilim kadar enerji bırakır. Saniyede bırakılan enerji **güçtür**; birimi **watt (W)**.' },
      { formula: 'P = V · I = I² · R = V² / R', where: 'Üç biçim de Ohm yasasından türer; elindeki bilgiye uygun olanı seç.' },
      { p: 'Dirençlerde bu güç tamamen **ısıya** dönüşür (Joule ısınması). Isıtıcılar, ütüler, saç kurutma makineleri bunu bilerek kullanır; elektronik devrelerde ise ısı istenmeyen bir kayıptır.' },
      { h: 'Anma gücü ve güvenlik payı' },
      { p: 'Her parçanın güvenle dayanabildiği bir güç sınırı vardır. Tasarımda parçalar genellikle anma güçlerinin **yarısında** çalıştırılır. Aşılırsa parça ısınır, değeri değişir, duman çıkarır ve yanar.' },
      { fig: plot({ series: [{ fn: (v) => (v * v) / 100, label: 'P (W), R = 100 Ω' }], x0: 0, x1: 12, y0: 0, y1: 1.5, xlabel: 'Gerilim (V)', ylabel: 'Güç (W)', hlines: [{ y: 0.25, label: '¼ W sınırı' }, { y: 1, label: '1 W' }] }), caption: 'Güç gerilimin karesiyle artar: gerilimi iki katına çıkarmak gücü dört katına çıkarır.' },
      { h: 'Enerji ve fatura' },
      { formula: 'E = P · t', where: 'E: enerji · P: güç · t: süre. Faturada birim kilovat-saattir: 1 kWh = 1000 W × 1 saat.' },
      { box: 'example', text: '2000 W’lık bir ısıtıcı 3 saat çalışırsa: E = 2 kW × 3 h = 6 kWh. Birim fiyat 3 TL ise maliyet 18 TL.' },
      { calc: { title: 'Güç hesaplayıcı', inputs: [{ k: 'V', label: 'Gerilim', unit: 'V', v: 12 }, { k: 'R', label: 'Direnç', unit: 'Ω', v: 470 }], out: (v) => { const P = (v.V * v.V) / v.R; return `I = ${((v.V / v.R) * 1000).toFixed(1)} mA, P = **${P.toFixed(3)} W** → ${P < 0.125 ? '¼ W direnç rahat yeter' : P < 0.25 ? '¼ W sınırda, ½ W seç' : P < 0.5 ? '½ W direnç kullan' : '1 W veya daha büyük direnç gerekir'}`; } } },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5, internalR: 0.01 }, -7, 0, 1);
      const r = L.add('resistor', { resistance: 100, ratedPower: 0.25 }, 2, -4);
      L.wire(L.T(ps, '+'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(ps, '−'), 'black');
      return L.c;
    },
    setupText: 'Ayarlı güç kaynağına (5 V) bağlı **100 Ω, ¼ W** bir direnç.',
    steps: [
      { kind: 'calc', text: '5 V’ta direncin harcadığı güç kaç **W**?', unit: 'W', answer: 0.25, tol: 0.01, why: 'P = V² / R = 25 / 100 = 0,25 W: tam anma gücü sınırında!' },
      { kind: 'observe', text: 'Direnci seç ve sağ paneldeki **Güç** değerine bak. Sonra 10 saniye kadar bekle: direnç ısınıyor mu?', why: 'Sınırda çalışan direnç ısınır ama yanmaz. Gerçek tasarımda yarım güç kuralıyla ½ W direnç seçilirdi.' },
      { kind: 'predict', text: 'Gerilimi **10 V** yaparsak güç ne olur?', options: ['0,5 W (iki katı)', '1 W (dört katı)', '0,25 W (aynı)'], answer: 1, why: 'P = V²/R: gerilim iki katı → güç dört katı = 1 W. ¼ W direnç için çok fazla.' },
      { text: 'Güç kaynağını **10 V** yap ve direncin ısınıp **duman çıkardığını**, sonra yandığını izle.', hint: 'Bekle — ısınma birkaç saniye sürer.', check: (x) => !!first(x, 'resistor')?.props.burned, why: 'Direnç anma gücünün 4 katında çalıştı; ısı atılamadı ve direnç yanarak açık devre oldu.' },
      { text: 'Doğru parçayı seç: direnci yenisiyle değiştir ve **anma gücünü 2 W** yap. 10 V’ta artık güvenle çalışmalı.', check: (x) => { const r = first(x, 'resistor'); return r && !r.props.burned && r.props.ratedPower >= 2 && I(x, r) > 0.09; }, why: '1 W harcayan direnç için 2 W anma gücü = %50 güvenlik payı. Doğru güç seçimi uzun ömürlü devrelerin sırrıdır.' },
    ],
    quiz: [
      { q: '12 V’ta 2 A çeken bir cihazın gücü?', options: ['6 W', '14 W', '24 W', '0,17 W'], answer: 2, explain: 'P = V·I = 12 × 2 = 24 W.' },
      { q: '1 kΩ dirençten 20 mA geçiyor. Güç?', options: ['0,02 W', '0,4 W', '20 W', '0,2 W'], answer: 1, explain: 'P = I²·R = 0,02² × 1000 = 0,4 W — ¼ W direnç yetmez!' },
      { q: '100 W’lık bir lamba 10 saat yanarsa kaç kWh harcar?', options: ['0,1 kWh', '1 kWh', '10 kWh', '1000 kWh'], answer: 1, explain: '100 W × 10 h = 1000 Wh = 1 kWh.' },
    ],
    summary: ['**P = V·I = I²·R = V²/R** (watt).', 'Dirençlerde güç ısıya dönüşür; anma gücü aşılırsa parça yanar.', 'Güvenlik için parçayı anma gücünün yarısında çalıştır.', 'Enerji **E = P·t**; faturadaki birim kWh’dir.'],
  },
];

void rep;
void plot;
