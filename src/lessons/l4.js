// Seviye 4 — Yarı iletkenler ve analog devreler
import { lab, first, comps, I, V, rep, plot, sketch, sym, ARROW_DEF, lit, preset } from './kit.js';

export const L4 = [
  // ------------------------------------------------------------------ 4.1
  {
    id: 'l4-transistor-anahtar',
    level: 4,
    title: '4.1 Transistör bir anahtardır',
    tagline: 'Küçük akımla büyük akımı kontrol etmek',
    duration: '25 dk',
    parts: ['Pil', 'Anahtar', 'NPN (BC547)', 'Dirençler', 'LED'],
    goals: ['NPN transistörün bacaklarını (C, B, E) tanımak', 'Baz akımının kollektör akımını açıp kapattığını görmek', 'Doyumda çalışan anahtar devresi için baz direncini hesaplamak'],
    theory: [
      { h: 'Üç bacaklı yarı iletken' },
      { p: 'Bipolar transistör (BJT) iki p-n ekleminden oluşur. NPN tipinde: **Kollektör (C)**, **Baz (B)**, **Emiter (E)**. Bazdan emitere küçük bir akım (I_B) akınca, kollektörden emitere çok daha büyük bir akım (I_C) akabilir.' },
      { formula: 'I_C = β · I_B        I_E = I_C + I_B', where: 'β (hFE): akım kazancı, BC547 için ~100–400. Baz–emiter gerilimi iletimde ≈ 0,7 V.' },
      { fig: sketch(`${ARROW_DEF}<circle cx="190" cy="85" r="34" class="sk-s"/><path class="sk-s" d="M178 60 V110 M120 85 H178 M178 72 L210 52 V25 M178 98 L210 118 V150"/><path class="sk-a" d="M196 110 L208 117" marker-end="url(#ar)"/>${sym.text(110, 80, 'B', 'sk-m')}${sym.text(222, 30, 'C', 'sk-m')}${sym.text(222, 150, 'E', 'sk-m')}${sym.arrow(260, 25, 260, 140, 'I_C')}${sym.arrow(60, 70, 110, 70, 'I_B')}`, 340, 165), caption: 'NPN transistör: oku emiterde, dışarı doğru.' },
      { h: 'Üç çalışma bölgesi' },
      { table: { head: ['Bölge', 'Koşul', 'Davranış'], rows: [['**Kesim**', 'V_BE < 0,6 V, I_B ≈ 0', 'Açık anahtar: I_C ≈ 0'], ['**Aktif**', 'I_C = β·I_B, V_CE > ~0,3 V', 'Yükselteç'], ['**Doyum**', 'β·I_B, yükün izin verdiğinden büyük', 'Kapalı anahtar: V_CE ≈ 0,1–0,2 V']] } },
      { h: 'Anahtar tasarımı' },
      { steps: ['Yükün akımını bul: I_C = (V − V_yük − V_CE(sat)) / R_yük.', 'Gerekli en küçük baz akımı: I_B = I_C / β_min.', 'Güvenli doyum için 3–10 kat fazlasını ver.', 'R_B = (V_sürücü − 0,7) / I_B.'] },
      { box: 'example', text: '9 V, LED + 470 Ω, I_C ≈ 15 mA, β_min = 100 → I_B ≥ 0,15 mA. 5 kat güvenlik: 0,75 mA → R_B = (9 − 0,7) / 0,00075 ≈ 11 kΩ → **10 kΩ**.' },
      { box: 'life', text: 'Arduino pini en fazla ~20–40 mA verebilir. Bir röleyi, motoru ya da çok sayıda LED’i sürmek için pin bir transistörün bazını sürer, büyük akımı transistör taşır.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -11, 0, 1);
      const s = L.add('switch', { closed: false }, -6, 4);
      const rb = L.add('resistor', { resistance: 10000 }, -1, 4);
      const q = L.add('npn', {}, 4, 2);
      const rc = L.add('resistor', { resistance: 470 }, -2, -5);
      const led = L.add('led', { color: 'green' }, 3, -3, 1);
      L.wire(L.T(b, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(led, 'Anot'), 'yellow');
      L.wire(L.T(led, 'Katot'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: 'Yük devresi: 9 V → 470 Ω → LED → transistörün **kollektörü**. Kontrol devresi: anahtar → **10 kΩ** → **baz**. Emiter GND’de.',
    steps: [
      { kind: 'predict', text: 'Anahtar açıkken LED yanar mı?', options: ['Evet', 'Hayır — baz akımı yok, transistör kesimde'], answer: 1, why: 'I_B = 0 → I_C = 0. Transistör açık bir anahtar gibi.' },
      { text: 'Anahtarı kapat: LED yansın.', check: (x) => lit(x, first(x, 'led'), 0.008), why: 'Baza ~0,83 mA girdi; β × 0,83 mA yükün ihtiyacından çok büyük olduğu için transistör doyuma girdi, kapalı bir anahtar gibi davrandı.' },
      { kind: 'calc', text: 'Baz akımını hesapla (V_BE = 0,7 V).', unit: 'mA', answer: 0.83, tol: 0.03, why: '(9 − 0,7) / 10 000 = 0,83 mA.' },
      { kind: 'measure', text: 'LED’i seç ve akımını yaz (mA). Bu, kollektör akımıdır.', unit: 'mA', answer: (x) => I(x, first(x, 'led')) * 1000, why: '~14–15 mA: LED ve 470 Ω’u yük olarak sınırlıyor. Baz akımının ~18 katı — küçük akım büyük akımı kontrol ediyor.' },
      { kind: 'predict', text: 'Baz direncini **1 MΩ** yaparsak LED?', options: ['Aynı parlaklıkta', 'Çok sönük yanar (aktif bölge)', 'Yanar ve bozulur'], answer: 1, why: 'I_B ≈ 8,3 µA → I_C ≈ β × 8,3 µA ≈ 2 mA. Transistör artık doyumda değil, aktif bölgede: akımı baz akımı belirliyor.' },
      { text: 'Deneyelim: baz direncini **1 MΩ** yap.', check: (x) => { const i = I(x, first(x, 'led')); return comps(x, 'resistor').some((r) => r.props.resistance >= 900000) && i > 0.0003 && i < 0.006; }, why: 'Kollektör akımı ~2 mA’e düştü. Anahtar olarak kullanırken baz direnci yeterince küçük seçilmeli ki transistör tam doyuma girsin.' },
    ],
    quiz: [
      { q: 'NPN transistörü iletime sokmak için ne gerekir?', options: ['Kollektöre gerilim', 'Bazdan emitere akım (V_BE ≈ 0,7 V)', 'Emiteri açık bırakmak', 'Ters gerilim'], answer: 1, explain: 'Baz–emiter eklemi iletime girince kollektör akımı akabilir.' },
      { q: 'β = 200, I_B = 0,1 mA. Aktif bölgede I_C?', options: ['0,02 mA', '20 mA', '2 mA', '200 mA'], answer: 1, explain: 'I_C = 200 × 0,1 mA = 20 mA.' },
      { q: 'Transistör doyumdayken V_CE yaklaşık?', options: ['Kaynak gerilimi', '0,1–0,2 V', '0,7 V', '5 V'], answer: 1, explain: 'Doyumda transistör kapalı anahtar gibidir; üzerinde çok küçük bir gerilim kalır.' },
    ],
    summary: ['NPN: küçük **I_B** büyük **I_C**’yi kontrol eder: I_C = β·I_B (aktif bölge).', 'Anahtar olarak kullanırken transistörü **doyuma** sok: I_B yükün gerektirdiğinin birkaç katı.', '**R_B = (V − 0,7) / I_B**.', 'Kesim = açık anahtar, doyum = kapalı anahtar.'],
  },

  // ------------------------------------------------------------------ 4.2
  {
    id: 'l4-kazanc',
    level: 4,
    title: '4.2 Akım kazancı (β) ve aktif bölge',
    tagline: 'Transistörü ölçerek tanımak',
    duration: '20 dk',
    parts: ['Pil', 'NPN', '2 ampermetre', 'Dirençler', 'Voltmetre'],
    goals: ['β’yı ölçümle bulmak', 'Aktif bölgede I_C’nin I_B ile orantılı olduğunu görmek', 'Doyumun nasıl ortaya çıktığını anlamak'],
    theory: [
      { h: 'Ortak emiterli devre' },
      { p: 'Baz bir direnç üzerinden beslenir, kollektöre bir yük direnci (R_C) konur. Aktif bölgede kollektör akımı yalnızca baz akımına bağlıdır; R_C ise V_CE’yi belirler:' },
      { formula: 'V_CE = V_CC − I_C · R_C', where: 'I_C artarken V_CE düşer. V_CE ~0,2 V’a inince transistör doyuma girer ve I_C daha fazla artamaz.' },
      { fig: plot({ series: [{ fn: (ib) => Math.min(250 * ib, (9 - 0.15) / 0.47), label: 'I_C (mA)' }], x0: 0, x1: 0.1, y0: 0, y1: 25, xlabel: 'I_B (mA)', ylabel: 'I_C (mA)', vlines: [{ x: 0.075, label: 'doyum başlar' }] }), caption: 'R_C = 470 Ω, V_CC = 9 V, β = 250: I_C önce doğrusal artar, sonra ~19 mA’de doyar.' },
      { box: 'note', text: 'β sabit değildir: transistörden transistöre, sıcaklığa ve akıma göre değişir (BC547’de 110–800!). İyi tasarımlar β’ya bağımlı olmayacak şekilde yapılır — anahtarlarda doyum, yükselteçlerde geri besleme kullanılır.' },
      { box: 'life', text: 'Ses yükselteçleri, radyo alıcıları ve mikrofon ön yükselteçleri transistörün aktif bölgesini kullanır: küçük bir sinyal akımı büyük bir kopya akımı kontrol eder.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -11, 0, 1);
      const rb = L.add('resistor', { resistance: 220000 }, -6, 4);
      const ab = L.add('ammeter', {}, -1, 4);
      const q = L.add('npn', {}, 4, 2);
      const rc = L.add('resistor', { resistance: 470, ratedPower: 0.5 }, -4, -5);
      const ac = L.add('ammeter', {}, 2, -5);
      const vm = L.add('voltmeter', {}, 9, 3, 1);
      L.wire(L.T(b, '+'), L.T(rb, 0), 'red');
      L.wire(L.T(rb, 1), L.T(ab, '+'), 'orange');
      L.wire(L.T(ab, '−'), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(rc, 0), 'red');
      L.wire(L.T(rc, 1), L.T(ac, '+'), 'yellow');
      L.wire(L.T(ac, '−'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(q, 'C'), 'yellow');
      L.wire(L.T(vm, '−'), L.T(q, 'E'), 'black');
      return L.c;
    },
    setupText: 'Baz: 9 V → **220 kΩ** → ampermetre A1 → baz. Kollektör: 9 V → **470 Ω** → ampermetre A2 → kollektör. Voltmetre C–E arasında.',
    steps: [
      { kind: 'measure', text: 'Baz akımını (A1) **µA** olarak yaz.', unit: 'µA', answer: (x) => I(x, comps(x, 'ammeter')[0]) * 1e6, why: '(9 − 0,65) / 220 kΩ ≈ 38 µA.' },
      { kind: 'measure', text: 'Kollektör akımını (A2) **mA** olarak yaz.', unit: 'mA', answer: (x) => I(x, comps(x, 'ammeter')[1]) * 1000, why: 'Yaklaşık 9–10 mA: baz akımının yüzlerce katı.' },
      { kind: 'measure', text: 'Ölçümlerinden **β = I_C / I_B** hesapla.', unit: '', answer: (x) => I(x, comps(x, 'ammeter')[1]) / Math.max(1e-12, I(x, comps(x, 'ammeter')[0])), why: 'Bu transistörün akım kazancı ~250. Gerçek BC547’ler 110–800 arasında değişir.' },
      { kind: 'predict', text: 'Baz direncini **440 kΩ** yaparsak (I_B yarıya inerse) I_C?', options: ['Yarıya iner', 'Değişmez', 'İki katına çıkar'], answer: 0, why: 'Aktif bölgede I_C = β·I_B: orantılı olarak yarıya iner.' },
      { text: 'Deneyelim: baz direncini **440 kΩ** yap.', check: (x) => { const ic = I(x, comps(x, 'ammeter')[1]); return comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 440000) < 5000) && ic > 0.003 && ic < 0.0065; }, why: 'I_C yaklaşık yarıya indi ve V_CE yükseldi (R_C’de daha az gerilim düşüyor).' },
      { text: 'Şimdi baz direncini **22 kΩ** yap ve voltmetreye bak: V_CE 0,3 V’un altına inmeli (doyum).', check: (x) => comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 22000) < 500) && V(x, first(x, 'voltmeter')) < 0.3, why: 'β·I_B ≈ 95 mA olurdu ama R_C en fazla ~19 mA’e izin veriyor. Transistör doyuma girdi: artık I_C’yi R_C belirliyor, β değil.' },
    ],
    quiz: [
      { q: 'I_C = 12 mA, I_B = 60 µA. β = ?', options: ['20', '200', '2000', '0,005'], answer: 1, explain: '12 mA / 0,06 mA = 200.' },
      { q: 'Doyumda I_C’yi ne belirler?', options: ['β·I_B', 'Kollektör devresindeki yük', 'Baz direnci', 'Emiter rengi'], answer: 1, explain: 'Transistör tam açıkken akımı yük (R_C ve kaynak) sınırlar.' },
      { q: 'Aktif bölgede I_B artarsa V_CE?', options: ['Artar', 'Azalır', 'Değişmez'], answer: 1, explain: 'I_C artar, R_C’deki düşüm artar, V_CE = V_CC − I_C·R_C azalır.' },
    ],
    summary: ['Aktif bölgede **I_C = β·I_B**; β transistörden transistöre çok değişir.', '**V_CE = V_CC − I_C·R_C**.', 'V_CE ~0,2 V’a inince doyum: I_C’yi yük belirler.', 'Yükselteçler aktif bölgeyi, anahtarlar doyum/kesimi kullanır.'],
  },

  // ------------------------------------------------------------------ 4.3
  {
    id: 'l4-motor',
    level: 4,
    title: '4.3 Güç sürme: TIP120, MOSFET ve serbest geçiş diyotu',
    tagline: 'Motorları ve röleleri güvenle sürmek',
    duration: '25 dk',
    parts: ['Pil', 'TIP120', 'Motor', 'Diyot', 'Anahtar'],
    goals: ['Darlington transistörün yüksek kazancını kullanmak', 'Güç transistöründeki ısınmayı hesaplamak', 'Endüktif yüklerde serbest geçiş diyotunun görevini anlamak', 'MOSFET ile karşılaştırmak'],
    theory: [
      { h: 'Neden güç transistörü?' },
      { p: 'Motorlar yüzlerce mA – birkaç A çeker. BC547 en fazla ~100 mA taşır ve β’sı bu akımları küçük bir baz akımıyla sağlamaya yetmez. **Darlington** (TIP120) iki transistörü art arda bağlar: kazançlar çarpılır (β ≈ 1000+), 5 A’e kadar akım taşır.' },
      { formula: 'P_transistör = V_CE · I_C', where: 'Darlington doyumda V_CE ≈ 0,8–1 V düşürür; 1 A’de ~1 W ısı demektir. MOSFET’te P = I² · R_DS(on) — IRLZ44N için çok daha az.' },
      { table: { head: ['', 'BJT / Darlington', 'MOSFET'], rows: [['Kontrol', 'Akımla (baz akımı)', 'Gerilimle (gate gerilimi)'], ['Kontrol tarafı tüketim', 'mA seviyesinde', 'Neredeyse sıfır (DC)'], ['İletimde kayıp', 'V_CE(sat) · I', 'I² · R_DS(on)'], ['Örnek', 'TIP120', 'IRLZ44N (N), IRF9540 (P)']] } },
      { h: 'Serbest geçiş (flyback) diyotu' },
      { p: 'Motor ve röle bobinleri endüktiftir (Ders 3.5). Transistör kapanınca bobin akımı aniden kesilmeye çalışır ve **yüzlerce voltluk** bir darbe oluşur; bu darbe transistörü deler. Bobine **ters paralel** bağlanan bir diyot, akıma kapanma anında dolaşacağı bir yol verir ve darbeyi söndürür.' },
      { fig: sketch(`${sym.wire([[60, 20], [260, 20]])}${sym.text(40, 24, '+12 V', 'sk-t')}${sym.wire([[150, 20], [150, 45]])}<circle cx="150" cy="70" r="20" class="sk-s"/>${sym.text(150, 75, 'M', 'sk-m')}${sym.wire([[150, 90], [150, 115]])}${sym.wire([[220, 20], [220, 42]])}${sym.diode(220, 67, '', true)}${sym.wire([[220, 92], [220, 108], [150, 108]])}${sym.text(250, 72, 'flyback', 'sk-t')}<path class="sk-s" d="M150 115 V125 M135 125 V155 M135 140 H100 M135 132 L150 125 M135 148 L150 155 V165"/>${sym.text(80, 144, 'B', 'sk-m')}${sym.ground(150, 165)}`, 300, 190), caption: 'Alt taraf (low-side) anahtarlama: motor + ile kollektör arasında, diyotun katodu + tarafta.' },
      { box: 'warn', text: 'Diyotu ters takarsan (katot transistör tarafında) diyot doğrudan kaynağı kısa devre eder! Bant (katot) daima **+** tarafa gelir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 12, internalR: 0.1 }, -11, 0, 1);
      const s = L.add('switch', { closed: false }, -6, 5);
      const rb = L.add('resistor', { resistance: 2200 }, -1, 5);
      const q = L.add('tip120', {}, 4, 3);
      const m = L.add('motor', { resistance: 20, ratedPower: 10 }, 2, -4);
      const d = L.add('diode', {}, 8, -2, 3);
      L.wire(L.T(b, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(rb, 0), 'orange');
      L.wire(L.T(rb, 1), L.T(q, 'B'), 'orange');
      L.wire(L.T(b, '+'), L.T(m, 0), 'red');
      L.wire(L.T(m, 1), L.T(q, 'C'), 'blue');
      L.wire(L.T(q, 'E'), L.T(b, '−'), 'black');
      L.wire(L.T(d, 'Anot'), L.T(q, 'C'), 'blue');
      L.wire(L.T(d, 'Katot'), L.T(b, '+'), 'red');
      return L.c;
    },
    setupText: '12 V → **motor (20 Ω)** → **TIP120** kollektörü; baz, anahtar ve **2,2 kΩ** üzerinden beslenir. Motora ters paralel **1N4007 serbest geçiş diyotu**.',
    steps: [
      { text: 'Anahtarı kapat: motor dönsün.', check: (x) => I(x, first(x, 'motor')) > 0.4, why: 'Baza ~4,8 mA girdi; β ≈ 1000 ile transistör rahatça doyuma girdi.' },
      { kind: 'measure', text: 'Motoru seç: akımı kaç **A**?', unit: 'A', answer: (x) => I(x, first(x, 'motor')), why: '(12 − ~0,9) / 20 ≈ 0,55 A. Darlington’un doyum gerilimi BC547’den büyüktür (~0,9 V).' },
      { kind: 'measure', text: 'TIP120’yi seç: üzerinde harcanan **güç** kaç W?', unit: 'W', answer: (x) => Math.abs(rep(x, first(x, 'tip120'))?.P ?? NaN), why: 'P = V_CE · I_C ≈ 0,9 × 0,55 ≈ 0,5 W. Gövde ısınır; 1 W’ı aşan uygulamalarda soğutucu gerekir.' },
      { kind: 'calc', text: 'Motoru doyumda sürmek için gereken **en küçük** baz akımı kaç mA? (I_C = 0,55 A, β = 1000)', unit: 'mA', answer: 0.55, tol: 0.03, why: 'I_B = I_C / β = 0,55 mA. Biz ~9 kat fazlasını veriyoruz: β düşük çıksa bile doyum garanti.' },
      { kind: 'predict', text: 'Serbest geçiş diyotu, anahtar **kapalıyken** (motor dönerken) akım taşır mı?', options: ['Evet, motorla aynı akımı', 'Hayır — ters kutuplu, yalnızca kapanma anında iletir'], answer: 1, why: 'Normal çalışmada diyotun katodu (+12 V) anodundan yüksektir; ters kutuplanmıştır. Transistör kapanınca bobin gerilimi tersine döner ve akım diyot üzerinden motora geri dolaşır.' },
      { text: 'Anahtarı aç: motor dursun. Diyot sayesinde transistörün kollektöründe tehlikeli bir gerilim oluşmadı.', check: (x) => I(x, first(x, 'motor')) < 0.01 && !first(x, 'switch')?.props.closed, why: 'Motor durdu. Diyot olmasaydı kapanma anında kollektörde yüzlerce volt oluşabilirdi.' },
    ],
    quiz: [
      { q: 'Darlington transistörün avantajı?', options: ['Çok yüksek akım kazancı', 'Sıfır V_CE', 'Gerilimle kontrol', 'Daha hızlı'], answer: 0, explain: 'İki transistörün kazançları çarpılır: β ≈ 1000+.' },
      { q: 'Serbest geçiş diyotu nasıl bağlanır?', options: ['Motora seri', 'Motora ters paralel (katot + tarafta)', 'Baza', 'Toprağa'], answer: 1, explain: 'Normalde ters kutuplu, kapanma anında bobin akımına yol açar.' },
      { q: 'MOSFET’in BJT’ye göre kontrol avantajı?', options: ['Gate’ten neredeyse akım çekmez', 'Daha ucuzdur', 'Daha büyük V_CE', 'Diyotu yoktur'], answer: 0, explain: 'MOSFET gerilimle kontrol edilir; DC’de gate akımı yok denecek kadar azdır.' },
    ],
    summary: ['Büyük yükler için güç transistörü (TIP120) ya da MOSFET kullan.', 'Isı: **P = V_CE · I** (BJT) veya **I²·R_DS(on)** (MOSFET).', 'Motor/röle gibi bobinlere **ters paralel diyot** şart.', 'Yük + ile transistör arasında: **alt taraf (low-side)** anahtarlama.'],
    further: 'TIP120’yi silip bir **N-MOSFET (IRLZ44N)** koy: gate’i anahtar + 1 kΩ ile sür, 100 kΩ ile GND’ye çek. Transistörün harcadığı gücü karşılaştır.',
  },

  // ------------------------------------------------------------------ 4.4
  {
    id: 'l4-regulator',
    level: 4,
    title: '4.4 Gerilim regülatörleri: zener, 7805, LM317',
    tagline: 'Sabit ve temiz besleme',
    duration: '20 dk',
    parts: ['Güç kaynağı', '7805', 'Yük direnci', 'Voltmetre'],
    goals: ['Regülatörün giriş değişse de çıkışı sabit tuttuğunu görmek', 'Düşme (dropout) gerilimini anlamak', 'Doğrusal regülatördeki ısı kaybını hesaplamak'],
    theory: [
      { h: 'Neden regülatör?' },
      { p: 'Piller boşaldıkça gerilimleri düşer, adaptörlerin çıkışı yükle değişir. Mikrodenetleyiciler ve sensörler ise sabit bir gerilim (5 V, 3,3 V) ister. **Regülatör**, girişindeki daha yüksek ve değişken gerilimden sabit bir çıkış üretir.' },
      { table: { head: ['Tür', 'Çıkış', 'Not'], rows: [['Zener + direnç', 'Vz (ör. 5,1 V)', 'Basit, küçük akımlar için; dirençte kayıp'], ['**7805**', 'Sabit 5 V', 'Giriş ≥ 7 V; 1 A’e kadar'], ['AMS1117-3.3', 'Sabit 3,3 V', 'Düşük düşmeli (~1,1 V)'], ['**LM317**', 'Ayarlı 1,25–37 V', 'Vout = 1,25·(1 + R2/R1)']] } },
      { h: 'Doğrusal regülatör nasıl çalışır?' },
      { p: 'İçeride, çıkışı bir referansla karşılaştırıp aradaki farkı bir **seri transistör** üzerinde “yakan” bir geri besleme devresi vardır. Fazla gerilim ısıya dönüşür:' },
      { formula: 'P_kayıp = (V_giriş − V_çıkış) · I_yük', where: 'Düşme gerilimi: regülasyon için gereken en küçük V_giriş − V_çıkış farkı (7805’te ~2 V).' },
      { fig: plot({ series: [{ fn: (v) => Math.max(0, Math.min(5, v - 2)), label: '7805 çıkışı' }], x0: 0, x1: 15, y0: 0, y1: 6, xlabel: 'Giriş gerilimi (V)', ylabel: 'Çıkış (V)', vlines: [{ x: 7, label: '7 V' }] }), caption: 'Giriş 7 V’un altına inince regülasyon kaybolur; çıkış girişi ~2 V geriden izler.' },
      { box: 'tip', text: 'Verim önemliyse (pilli cihazlar, büyük akımlar) **anahtarlamalı (buck)** dönüştürücü kullanılır: fazla gerilimi ısıya çevirmek yerine bobin ve hızlı anahtarlamayla dönüştürür, verim %90’ı bulur.' },
      { calc: { title: 'LM317 çıkışı', inputs: [{ k: 'r1', label: 'R1 (OUT–ADJ)', unit: 'Ω', v: 240 }, { k: 'r2', label: 'R2 (ADJ–GND)', unit: 'Ω', v: 720 }], out: (v) => `Vout = 1,25 × (1 + ${v.r2}/${v.r1}) = **${(1.25 * (1 + v.r2 / v.r1)).toFixed(2)} V**` } },
    ],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, -9, 0, 1);
      const u = L.add('lm7805', {}, -2, -4);
      const load = L.add('resistor', { resistance: 100, ratedPower: 1 }, 4, 0, 1);
      const vm = L.add('voltmeter', {}, 8, 0, 1);
      L.wire(L.T(ps, '+'), L.T(u, 'GİRİŞ'), 'red');
      L.wire(L.T(u, 'GND'), L.T(ps, '−'), 'black');
      L.wire(L.T(u, 'ÇIKIŞ'), L.T(load, 0), 'orange');
      L.wire(L.T(load, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(vm, '+'), L.T(load, 0), 'orange');
      L.wire(L.T(vm, '−'), L.T(load, 1), 'black');
      return L.c;
    },
    setupText: 'Ayarlı kaynak (12 V) → **7805** → **100 Ω** yük. Voltmetre çıkışta.',
    steps: [
      { kind: 'measure', text: 'Çıkış gerilimini yaz.', unit: 'V', answer: (x) => V(x, first(x, 'voltmeter')), why: '7805 çıkışı 5 V’ta sabitledi; yük 50 mA çekiyor.' },
      { text: 'Girişi **9 V**’a düşür. Çıkış hâlâ ~5 V olmalı.', check: (x) => Math.abs(first(x, 'dcsupply').props.voltage - 9) < 0.15 && Math.abs(V(x, first(x, 'voltmeter')) - 5) < 0.15, why: 'Giriş değişti ama çıkış değişmedi: regülasyon. Fark (4 V) regülatörde ısıya dönüşüyor.' },
      { kind: 'calc', text: 'Giriş 12 V iken regülatörün harcadığı güç kaç W? (I = 50 mA)', unit: 'W', answer: 0.35, tol: 0.03, why: '(12 − 5) × 0,05 = 0,35 W. Yük 1 A çekseydi 7 W — büyük bir soğutucu gerekirdi!' },
      { kind: 'predict', text: 'Girişi **6 V**’a düşürürsek çıkış?', options: ['5 V kalır', '~4 V’a düşer (regülasyon kaybolur)', '6 V olur'], answer: 1, why: '7805’in ~2 V düşmeye ihtiyacı var: 6 − 2 = ~4 V.' },
      { text: 'Deneyelim: girişi **6 V** yap. Regülatörü seçince uyarıyı da gör.', check: (x) => first(x, 'dcsupply').props.voltage <= 6.3 && V(x, first(x, 'voltmeter')) < 4.6, why: 'Çıkış düştü: pil boşaldıkça bir 7805 devresi belli bir noktada çalışmayı bırakır. Daha düşük düşmeli (LDO) regülatörler bu yüzden vardır.' },
    ],
    quiz: [
      { q: '7805 en az kaç volt girişle 5 V verir?', options: ['5 V', '~7 V', '12 V', '3,3 V'], answer: 1, explain: 'Düşme gerilimi ~2 V: 5 + 2 = 7 V.' },
      { q: '12 V → 5 V, 0,5 A yük. Regülatör kaybı?', options: ['2,5 W', '3,5 W', '6 W', '0,5 W'], answer: 1, explain: '(12 − 5) × 0,5 = 3,5 W.' },
      { q: 'LM317’de R1 = 240 Ω, R2 = 480 Ω. Vout?', options: ['2,5 V', '3,75 V', '5 V', '1,25 V'], answer: 1, explain: '1,25 × (1 + 2) = 3,75 V.' },
    ],
    summary: ['Regülatör değişken girişten **sabit** çıkış üretir.', '7805 = 5 V, giriş ≥ 7 V (düşme ~2 V).', 'Doğrusal regülatör kaybı: **(Vg − Vç)·I** — ısınır.', 'LM317: **Vout = 1,25·(1 + R2/R1)**.'],
    further: '7805’i bir **LM317** ile değiştir: OUT–ADJ arasına 240 Ω, ADJ–GND arasına 390 Ω koyup 3,3 V elde et.',
  },

  // ------------------------------------------------------------------ 4.5
  {
    id: 'l4-opamp',
    level: 4,
    title: '4.5 Op-amp karşılaştırıcı: otomatik gece lambası',
    tagline: 'İki gerilimi kıyaslayıp karar vermek',
    duration: '20 dk',
    parts: ['LM358', 'LDR', 'Potansiyometre', 'LED'],
    goals: ['İşlemsel yükseltecin (op-amp) girişlerini tanımak', 'Karşılaştırıcı olarak kullanmak', 'Eşik ayarını potansiyometreyle yapmak'],
    theory: [
      { h: 'İşlemsel yükselteç' },
      { p: 'Op-amp’in iki girişi vardır: **evirmeyen (+)** ve **eviren (−)**. Çıkış, ikisi arasındaki farkı çok büyük bir kazançla (≈ 100 000) yükseltir. Bu yüzden geri besleme olmadan kullanıldığında çıkış ya en üste ya en alta “yapışır”:' },
      { formula: 'V+ > V− → çıkış ≈ VCC          V+ < V− → çıkış ≈ 0 V', where: 'LM358’in çıkışı 0 ile VCC − 1,5 V arasında salınır.' },
      { fig: sketch(`<polygon points="120,30 120,130 220,80" class="sk-s"/>${sym.text(132, 60, '+', 'sk-m')}${sym.text(132, 112, '−', 'sk-m')}${sym.wire([[60, 55], [120, 55]])}${sym.wire([[60, 105], [120, 105]])}${sym.wire([[220, 80], [290, 80]])}${sym.text(40, 59, 'LDR bölücü', 'sk-t')}${sym.text(40, 109, 'Pot. (eşik)', 'sk-t')}${sym.text(310, 84, 'LED', 'sk-t')}`, 360, 160), caption: 'Karanlık → LDR bölücüsü yükselir → V+ > V− → çıkış HIGH → LED yanar.' },
      { h: 'Geri beslemeli kullanım' },
      { p: 'Çıkıştan eviren girişe direnç ile geri besleme yapılırsa op-amp kontrollü bir **yükselteç** olur. Evirmeyen yükseltecin kazancı **1 + R_f/R_g**’dir. Filtreler, ses yükselteçleri ve sensör arayüzleri böyle yapılır.' },
      { box: 'tip', text: 'Karşılaştırıcının eşiğe çok yakın girişte titremesini (açıp kapama) önlemek için çıkıştan + girişe küçük bir pozitif geri besleme (histerezis) eklenir: Schmitt tetikleyici.' },
    ],
    setup() {
      return preset('Gece lambası (LDR + LM358)');
    },
    setupText: 'Hazır **gece lambası**: 10 kΩ + LDR bölücüsü LM358’in **+** girişine, potansiyometre (eşik) **−** girişine bağlı. Çıkışta beyaz LED.',
    steps: [
      { kind: 'observe', text: 'Ortam aydınlık (300 lx): LED sönük. LM358’i seç ve çıkış gerilimine bak.', why: 'LDR’nin direnci küçük, + girişi ~0,6 V; − girişi (pot) ~4,5 V. V+ < V− → çıkış ≈ 0.' },
      { text: 'LDR’yi seç ve ışığı **5 lx**’a indir: LED yansın.', check: (x) => first(x, 'ldr').props.lux <= 10 && lit(x, first(x, 'led')), why: 'Karanlıkta LDR’nin direnci arttı, + girişi 4,5 V’u geçti ve çıkış HIGH oldu.' },
      { kind: 'calc', text: 'Pot ortadayken (− giriş = 4,5 V) LED hangi LDR direncinde yanmaya başlar? (Üst direnç 10 kΩ, besleme 9 V)', unit: 'kΩ', answer: 10, tol: 0.02, why: 'V+ = 9·R_LDR / (10k + R_LDR) = 4,5 V → R_LDR = 10 kΩ. Bu ~10 lx’a karşılık gelir.' },
      { text: 'Işığı tekrar **300 lx** yap; LED sönsün.', check: (x) => first(x, 'ldr').props.lux >= 250 && !lit(x, first(x, 'led')), why: 'Aydınlıkta + girişi eşiğin altına düştü.' },
      { kind: 'predict', text: 'LED’in 300 lx’ta bile yanmasını istiyorsak potansiyometre çıkışını (− giriş)…', options: ['artırmalıyız', 'azaltmalıyız (0,6 V’un altına)'], answer: 1, why: 'Eşik (−) düşerse + girişindeki küçük gerilim bile onu geçer.' },
      { text: 'Potansiyometreyi çevirerek LED’i **300 lx’ta** yak.', check: (x) => first(x, 'ldr').props.lux >= 250 && lit(x, first(x, 'led')), why: 'Eşiği düşürdün: lamba artık loş ortamda da yanıyor. Gerçek ürünlerde bu ayar, lambanın hangi karanlıkta devreye gireceğini belirler.' },
    ],
    quiz: [
      { q: 'Karşılaştırıcıda V+ = 2 V, V− = 3 V. Çıkış?', options: ['HIGH', 'LOW', '2,5 V', 'Belirsiz'], answer: 1, explain: 'V+ < V− → çıkış alta yapışır.' },
      { q: 'Op-amp’in açık çevrim kazancı yaklaşık?', options: ['1', '10', '100 000', '0'], answer: 2, explain: 'Çok büyük kazanç yüzünden geri beslemesiz kullanımda çıkış hep doyuma gider.' },
      { q: 'Histerezis ne işe yarar?', options: ['Kazancı artırır', 'Eşik civarındaki titremeyi önler', 'Akımı sınırlar', 'Isıyı azaltır'], answer: 1, explain: 'Açma ve kapama eşiklerini ayırarak gürültüde çıkışın gidip gelmesini engeller.' },
    ],
    summary: ['Op-amp + ve − girişleri arasındaki farkı yükseltir.', 'Geri beslemesiz: **karşılaştırıcı** (çıkış HIGH ya da LOW).', 'Eşik, potansiyometreli bir bölücüyle ayarlanır.', 'Geri beslemeyle kontrollü yükselteç olur.'],
  },

  // ------------------------------------------------------------------ 4.6
  {
    id: 'l4-555',
    level: 4,
    title: '4.6 555 zamanlayıcı: kendi saatini üret',
    tagline: 'Astable (serbest çalışan) osilatör',
    duration: '25 dk',
    parts: ['NE555', 'Dirençler', 'Kondansatör', 'LED'],
    goals: ['555’in iç yapısını (iki karşılaştırıcı + flip-flop) kavramak', 'Frekans ve doluluk oranını hesaplamak', 'R ve C ile hızı değiştirmek'],
    theory: [
      { h: 'Bir efsane entegre' },
      { p: '1972’den beri milyarlarca üretilen 555; içinde iki **karşılaştırıcı**, bir **flip-flop** ve bir **deşarj transistörü** barındırır. Eşikler VCC’nin ⅓’ü ve ⅔’üdür.' },
      { steps: ['Kondansatör R1 + R2 üzerinden dolar; çıkış HIGH.', 'Gerilim ⅔·VCC’ye ulaşınca üst karşılaştırıcı flip-flop’u sıfırlar: çıkış LOW, DIS pini GND’ye bağlanır.', 'Kondansatör R2 üzerinden DIS’e boşalır.', 'Gerilim ⅓·VCC’ye inince alt karşılaştırıcı flip-flop’u kurar: çıkış HIGH, döngü baştan.'] },
      { fig: plot({ series: [{ pts: (() => { const p = []; let v = 3; let t = 0; let up = true; for (let i = 0; i < 600; i++) { const dt = 0.005; if (up) { v += ((9 - v) / (0.048 * 10)) * dt; if (v >= 6) up = false; } else { v -= (v / (0.047 * 10)) * dt; if (v <= 3) up = true; } t += dt; p.push([t, v]); } return p; })(), label: 'V_C' }, { pts: (() => { const p = []; let v = 3; let t = 0; let up = true; for (let i = 0; i < 600; i++) { const dt = 0.005; if (up) { v += ((9 - v) / 0.48) * dt; if (v >= 6) up = false; } else { v -= (v / 0.47) * dt; if (v <= 3) up = true; } t += dt; p.push([t, up ? 8.5 : 0.2]); } return p; })(), label: 'Çıkış', color: '#f59e0b' }], x0: 0, x1: 3, y0: 0, y1: 9.5, xlabel: 'Zaman (s)', ylabel: 'Gerilim (V)', hlines: [{ y: 6, label: '⅔ VCC' }, { y: 3, label: '⅓ VCC' }] }), caption: 'Kondansatör ⅓ ile ⅔ VCC arasında gidip gelir; çıkış kare dalgadır.' },
      { formula: 't_H = 0,693·(R1 + R2)·C    t_L = 0,693·R2·C    f ≈ 1,44 / ((R1 + 2·R2)·C)', where: 'Doluluk oranı D = t_H / (t_H + t_L) = (R1 + R2) / (R1 + 2·R2) — her zaman %50’nin üstünde.' },
      { calc: { title: '555 frekansı', inputs: [{ k: 'r1', label: 'R1', unit: 'kΩ', v: 1 }, { k: 'r2', label: 'R2', unit: 'kΩ', v: 47 }, { k: 'c', label: 'C', unit: 'µF', v: 10 }], out: (v) => { const f = 1.44 / ((v.r1 + 2 * v.r2) * 1000 * v.c * 1e-6); return `f = **${f.toFixed(3)} Hz** (periyot ${(1000 / f).toFixed(0)} ms), doluluk %${(((v.r1 + v.r2) / (v.r1 + 2 * v.r2)) * 100).toFixed(1)}`; } } },
      { box: 'life', text: 'Yanıp sönen ikaz ışıkları, basit ses üreteçleri, PWM motor sürücüler ve dijital devrelere saat sinyali — 555’in klasik kullanımları.' },
    ],
    setup() {
      return preset('555 yanıp sönen LED');
    },
    setupText: 'Hazır **555 flaşör**: R1 = 1 kΩ, R2 = 47 kΩ, C = 10 µF, çıkışta 330 Ω + kırmızı LED.',
    steps: [
      { kind: 'calc', text: 'Yanıp sönme frekansını hesapla.', unit: 'Hz', answer: 1.44 / ((1000 + 94000) * 10e-6), tol: 0.03, why: '1,44 / (95 000 × 0,00001) ≈ 1,52 Hz — saniyede ~1,5 kez.' },
      { kind: 'calc', text: 'Doluluk oranı yüzde kaç?', unit: '%', answer: (48 / 95) * 100, tol: 0.02, why: '(1 + 47) / (1 + 94) ≈ %50,5. R1 ≪ R2 olduğu için neredeyse simetrik.' },
      { kind: 'observe', text: 'LED’in yanıp söndüğünü gör. 555’i seçip simülasyon zamanını izle: bir saniyede kaç kez yanıyor?', why: 'Yaklaşık 1,5 kez. Ölçüm hesapla örtüşüyor.' },
      { kind: 'predict', text: 'Kondansatörü **22 µF** yaparsak yanıp sönme?', options: ['Hızlanır', 'Yavaşlar (~2,2 kat)', 'Değişmez'], answer: 1, why: 'f ∝ 1/C: C 2,2 katına çıkınca frekans 2,2’ye bölünür (~0,69 Hz).' },
      { text: 'Kondansatörü seçip kapasitesini **22 µF** yap.', check: (x) => comps(x, 'electrolytic').some((c) => Math.abs(c.props.capacitance - 22) < 1), why: 'LED artık daha yavaş yanıp sönüyor. Zaman sabiti büyüdü.' },
      { text: 'Şimdi **R2**’yi (47 kΩ) **10 kΩ** yaparak yeniden hızlandır.', check: (x) => comps(x, 'resistor').some((r) => Math.abs(r.props.resistance - 10000) < 100), why: 'f = 1,44 / ((1 + 20) kΩ × 22 µF) ≈ 3,1 Hz. Ayrıca doluluk oranı (11/21 ≈ %52) da değişti.' },
    ],
    quiz: [
      { q: '555 astable’da kondansatör hangi gerilimler arasında salınır?', options: ['0 – VCC', '⅓ VCC – ⅔ VCC', '0 – ½ VCC', '0,7 V – VCC'], answer: 1, explain: 'İçteki karşılaştırıcıların eşikleri ⅓ ve ⅔ VCC’dir.' },
      { q: 'R2 iki katına çıkarsa frekans yaklaşık?', options: ['İki katına çıkar', 'Yarıya iner', 'Değişmez', 'Dört katına çıkar'], answer: 1, explain: 'R1 ≪ R2 iken f ≈ 1,44 / (2·R2·C): R2 iki katı → f yarı.' },
      { q: 'Klasik 555 astable devresinde doluluk oranı neden %50’nin altına inemez?', options: ['C yüzünden', 't_H, R1 + R2 ile; t_L yalnız R2 ile belirlendiği için', 'Çıkış zayıf olduğu için', 'İner'], answer: 1, explain: 't_H > t_L her zaman; altına inmek için R2’ye paralel diyot eklenir.' },
    ],
    summary: ['555 = iki karşılaştırıcı + flip-flop + deşarj transistörü.', 'Astable: kondansatör ⅓–⅔ VCC arasında salınır, çıkış kare dalga.', '**f ≈ 1,44 / ((R1 + 2·R2)·C)**.', 'R veya C büyüdükçe frekans düşer.'],
    further: 'Çıkışa LED yerine bir **CD4017** sayıcının CLK girişini bağla ve 10 LED’le yürüyen ışık yap (Seviye 6’da yapacağız).',
  },
];

void sym;
void ARROW_DEF;
void plot;
void sketch;
