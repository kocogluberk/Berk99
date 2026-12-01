// Seviye 3 — Bileşenleri tanıyalım
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, ARROW_DEF, lit } from './kit.js';
import { powered } from '../presets.js';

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
      { h: 'İçeride ne var?' },
      { p: 'Breadboard’un plastik gövdesinin altında **metal yaylı şeritler** vardır. Bir deliğe takılan bacak, aynı şeritteki diğer deliklerle otomatik olarak bağlanır. Böylece lehim yapmadan, parçaları sökülüp takılabilir şekilde devre kurarsın.' },
      { list: ['**Orta bölge:** her sütunda 5 delik (a–e) birbirine bağlıdır; f–j de ayrı bir 5’li gruptur. Ortadaki **kanal** iki tarafı ayırır — entegreler bu kanalın üstüne oturur.', '**Güç rayları:** kenarlardaki uzun sıralar (kırmızı + ve mavi −) boydan boya bağlıdır. Pilin uçları buraya bağlanır, her parça besleme alır.', 'Farklı sütunlar birbirine **bağlı değildir**; bağlamak için kablo (jumper) kullanılır.'] },
      { fig: sketch(`${[0, 1, 2, 3, 4, 5].map((c) => [0, 1, 2, 3, 4].map((r) => `<circle cx="${70 + c * 30}" cy="${40 + r * 16}" r="4" class="sk-s"/>`).join('')).join('')}${[0, 1, 2, 3, 4, 5].map((c) => `<rect x="${62 + c * 30}" y="32" width="16" height="80" rx="4" style="fill:none;stroke:#22c55e;stroke-width:2"/>`).join('')}${sym.text(165, 132, 'Her sütundaki 5 delik içeriden bağlı (yeşil)', 'sk-t')}<line x1="40" y1="150" x2="330" y2="150" style="stroke:#f87171;stroke-width:3"/>${sym.text(330, 145, '+ ray', 'sk-t', 'end')}`, 360, 165) },
      { box: 'mistake', text: 'İki uçlu bir parçanın (direnç, LED) iki bacağını **aynı sütuna** takmak, parçayı kısa devre eder: akım parça yerine metal şeritten geçer ve parça hiç çalışmaz.' },
      { box: 'tip', text: 'Simülasyonda bir parçayı breadboard’un üzerine sürüklediğinde bacakları en yakın deliklere oturur. Bir deliğin üzerine gelince hangi delikte olduğunu görürsün.' },
      { box: 'life', text: 'Prototipler breadboard’da denenir, çalışınca **delikli pertinaks** üzerine lehimlenir ya da **baskı devre (PCB)** tasarlanır.' },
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
      { h: 'P-N eklemi' },
      { p: 'Diyot, iki farklı katkılanmış silisyum katmanından (P ve N) oluşur. Birleşim yerinde (eklem) bir **potansiyel engel** vardır. Anot (+) katoda göre yaklaşık **0,6–0,7 V** daha yüksek olunca engel aşılır ve akım akar. Ters yönde ise (katot daha yüksek) neredeyse hiç akım akmaz.' },
      { fig: plot({ series: [{ fn: (v) => (v < 0 ? -0.0001 : Math.min(120, 1e-9 * Math.exp(v / 0.04) * 1000)), label: 'Silisyum diyot' }], x0: -2, x1: 1, y0: -10, y1: 100, xlabel: 'Diyot gerilimi V (V)', ylabel: 'Akım (mA)', vlines: [{ x: 0.7, label: '≈ 0,7 V' }] }), caption: 'Diyot eğrisi: ~0,6 V’a kadar neredeyse sıfır akım, sonra hızla artan akım. Ters yönde akım yok.' },
      { p: 'Diyot üzerinde gövdedeki **gri/beyaz bant katodu** gösterir. Şemada üçgen akım yönünü, çizgi katodu temsil eder.' },
      { fig: sketch(`${ARROW_DEF}${sym.diode(190, 50, 'Anot → Katot')}${sym.arrow(140, 80, 240, 80, 'akım bu yönde geçer')}${sym.text(120, 120, 'Anot (+)', 'sk-t')}${sym.text(260, 120, 'Katot (−, bant)', 'sk-t')}`, 380, 135) },
      { formula: 'I = (V_kaynak − V_D) / R', where: 'V_D ≈ 0,7 V (silisyum) — Schottky diyotta ≈ 0,3 V, LED’de 1,8–3,2 V' },
      { h: 'Nerede kullanılır?' },
      { list: ['**Ters bağlantı koruması:** pil ters takılırsa devreyi korur.', '**Doğrultma:** AC’yi DC’ye çevirir (Seviye 5).', '**Serbest geçiş (flyback):** motor/röle bobinlerinin yüksek gerilim darbesini söndürür (Seviye 4).'] },
      { box: 'warn', text: 'Diyot akımı sınırlamaz! İletimdeki bir diyot neredeyse kısa devre gibidir; daima seri bir direnç ya da yük gerekir.' },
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
      { h: 'Işık yayan diyot' },
      { p: 'LED de bir diyottur ama eklemde elektronlar boşluklarla birleşirken enerjilerini **ışık** olarak verir. Işığın rengi yarı iletken malzemeye bağlıdır ve renk değiştikçe **ileri gerilim (Vf)** de değişir: mavi ışığın enerjisi kırmızıdan büyüktür, bu yüzden mavi LED daha yüksek gerilim ister.' },
      { table: { head: ['Renk', 'Vf (yaklaşık)', 'Tipik akım'], rows: [['Kırmızı', '1,8–2,0 V', '10–20 mA'], ['Sarı / turuncu', '2,0–2,1 V', '10–20 mA'], ['Yeşil', '2,0–2,4 V', '10–20 mA'], ['Mavi / beyaz', '2,9–3,3 V', '10–20 mA'], ['Kızılötesi (IR)', '1,2–1,4 V', '20–100 mA']] } },
      { h: 'Neden direnç şart?' },
      { p: 'LED’in eğrisi çok diktir: Vf’nin biraz üstünde akım çok hızlı artar. Bir pili doğrudan LED’e bağlamak, akımı yüzlerce mA’e çıkarır ve LED saniyeler içinde yanar. **Seri direnç akımı belirler.**' },
      { formula: 'R = (V_kaynak − V_f) / I_LED', where: 'Hesaplanan değere en yakın **büyük** standart değeri seç (E12: 220, 270, 330, 390, 470…).' },
      { box: 'example', text: '9 V pil, kırmızı LED (Vf = 1,9 V), 20 mA: R = (9 − 1,9) / 0,02 = 355 Ω → standart **390 Ω** (≈ 18 mA). Güç: 7,1 V × 0,018 A ≈ 0,13 W → ¼ W direnç yeter.' },
      { fig: plot({ series: [{ fn: (v) => Math.min(60, Math.max(0, (Math.exp((v - 1.9) / 0.052) - 0.0) * 20)), label: 'kırmızı' }, { fn: (v) => Math.min(60, Math.max(0, Math.exp((v - 3.0) / 0.052) * 20)), label: 'mavi', color: '#60a5fa' }], x0: 1, x1: 3.5, y0: 0, y1: 50, xlabel: 'LED gerilimi (V)', ylabel: 'Akım (mA)', hlines: [{ y: 20, label: '20 mA' }] }) },
      { box: 'tip', text: 'LED’in **uzun bacağı anottur (+)**. Gövdenin düz kenarı katot (−) tarafını gösterir.' },
      { calc: { title: 'LED direnci hesaplayıcı', inputs: [{ k: 'V', label: 'Kaynak', unit: 'V', v: 5 }, { k: 'f', label: 'Vf', unit: 'V', v: 2 }, { k: 'i', label: 'Akım', unit: 'mA', v: 15 }], out: (v) => { const R = (v.V - v.f) / (v.i / 1000); const E = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82]; let std = null; for (let d = 1; d <= 1e5 && !std; d *= 10) for (const e of E) if (e * d >= R) { std = e * d; break; } return R <= 0 ? 'Kaynak gerilimi Vf’den büyük olmalı.' : `R = **${R.toFixed(0)} Ω** → standart: **${std} Ω** (${(((v.V - v.f) / std) * 1000).toFixed(1)} mA)`; } } },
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
