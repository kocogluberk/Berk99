// Seviye 1 — Elektriğin temelleri
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, ARROW_DEF, loopSketch } from './kit.js';

export const L1 = [
  // ------------------------------------------------------------------ 1.1
  {
    id: 'l1-elektrik',
    level: 1,
    title: '1.1 Elektrik nedir? Yük, akım ve gerilim',
    tagline: 'Su benzetmesiyle akım, gerilim ve direnç',
    duration: '15 dk',
    parts: ['Pil', 'Anahtar', 'Ampul', 'Ampermetre'],
    goals: ['Elektrik yükü, **akım** ve **gerilim** kavramlarını ayırt etmek', 'Akımın birimi amper (A), gerilimin birimi volt (V) olduğunu öğrenmek', 'Tamamlanmış (kapalı) bir devrede akımın neden aktığını açıklamak', 'Ampermetre ile akım okumak'],
    theory: [
      { h: 'Her şey atomla başlar' },
      { p: 'Maddeyi oluşturan atomların merkezinde artı (+) yüklü **protonlar**, çevresinde eksi (−) yüklü **elektronlar** bulunur. Bakır, alüminyum gibi **iletken** metallerde en dıştaki elektronlar atomlara gevşek bağlıdır ve metal içinde serbestçe dolaşabilir. Plastik, cam ve kauçuk gibi **yalıtkanlarda** ise elektronlar sıkıca bağlıdır; bu yüzden kabloların içi bakır, dışı plastiktir.' },
      { p: 'Elektrik yükünün birimi **coulomb (C)**’dur. Bir elektronun yükü çok küçüktür: 1 coulomb ≈ 6,24 × 10¹⁸ elektron.' },
      { h: 'Akım: yükün akışı' },
      { p: 'Bir iletkenin kesitinden saniyede geçen yük miktarına **elektrik akımı** denir. Sembolü **I**, birimi **amper (A)**’dır. 1 A, her saniye 1 coulomb yükün geçmesi demektir.' },
      { formula: 'I = Q / t', where: 'I: akım (A) · Q: geçen yük (C) · t: süre (s)' },
      { p: 'Elektronikte çoğu zaman küçük akımlarla çalışırız: **1 mA (miliamper) = 0,001 A**. Bir LED ~20 mA, bir ampul yüzlerce mA, bir elektrikli ısıtıcı 10 A civarı akım çeker.' },
      { h: 'Gerilim: iten kuvvet' },
      { p: 'Yükleri harekete geçiren şey iki nokta arasındaki **potansiyel farkı**, yani **gerilimdir** (voltaj). Sembolü **V** veya **U**, birimi **volt (V)**’tur. Pil, kimyasal enerjiyi kullanarak + ucunda “yüksek”, − ucunda “düşük” potansiyel oluşturur.' },
      { h: 'Su benzetmesi' },
      {
        table: {
          head: ['Elektrik', 'Su tesisatı'],
          rows: [
            ['Gerilim (V)', 'Su basıncı / depo yüksekliği farkı'],
            ['Akım (A)', 'Borudan saniyede geçen su miktarı'],
            ['Direnç (Ω)', 'Borunun darlığı'],
            ['Pil', 'Suyu yukarı basan pompa'],
            ['Anahtar', 'Vana'],
            ['Kablo', 'Geniş boru'],
          ],
        },
      },
      { p: 'Basınç (gerilim) olmadan su (akım) akmaz. Boru kapalı bir döngü oluşturmazsa da su akmaz: elektrik akımı ancak **kapalı devrede** akar.' },
      { fig: loopSketch([{ kind: 'switch', label: 'S1' }, { kind: 'lamp', label: 'Ampul' }, { kind: 'meter', label: 'A' }].map((p) => (p.kind === 'meter' ? { kind: 'resistor', label: 'Ampermetre' } : p)), '9 V', { meter: 'akım yönü' }), caption: 'Bu dersin devresi: pil → anahtar → ampul → ampermetre → pil.' },
      { h: 'Akımın yönü' },
      { p: 'Tarihsel bir uzlaşmayla **akım yönü + uçtan − uca** doğru kabul edilir (konvansiyonel akım). Aslında elektronlar ters yönde, − uçtan + uca hareket eder. Devre çözerken konvansiyonel yönü kullanırız; simülasyondaki akan parçacıklar da bu yönü gösterir.' },
      { box: 'warn', text: 'Vücudumuz da iletkendir. Şebeke elektriği (230 V) öldürücüdür: kalpten geçen ~30 mA bile tehlikelidir. Bu simülasyonda her şeyi güvenle deneyebilirsin, ama gerçekte prize asla müdahale etme!' },
      { box: 'history', text: 'Volt adı pili icat eden Alessandro **Volta**’dan, amper adı akımı inceleyen André-Marie **Ampère**’den, ohm adı Georg Simon **Ohm**’dan gelir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -6, 0, 1);
      const s = L.add('switch', { closed: false }, -2, -4);
      const lamp = L.add('lamp', { resistance: 30, ratedPower: 5 }, 3, -4);
      const am = L.add('ammeter', {}, 4, 4, 2);
      L.wire(L.T(b, '+'), L.T(s, 0), 'red');
      L.wire(L.T(s, 1), L.T(lamp, 0), 'red');
      L.wire(L.T(lamp, 1), L.T(am, '+'), 'yellow');
      L.wire(L.T(am, '−'), L.T(b, '−'), 'black');
      L.note('Anahtara iki kez tıkla: devre kapanır.', 0, 8);
      return L.c;
    },
    setupText: 'Devrede 9 V pil, **açık** bir anahtar, ampul (30 Ω) ve ampermetre var.',
    steps: [
      {
        text: 'Anahtara **iki kez tıklayarak** kapat. Ampul yanmalı.',
        hint: 'Önce anahtarı seç (bir tık), sonra tekrar tıkla. Ya da sağ paneldeki “Anahtarı kapat” düğmesi.',
        check: (x) => I(x, first(x, 'lamp')) > 0.1,
        why: 'Anahtar kapanınca pilin + ucundan − ucuna kesintisiz bir yol (kapalı devre) oluştu. Gerilim yükleri bu yol boyunca itiyor; ampulün ince flamanından geçen akım onu ısıtıp parlatıyor.',
      },
      {
        kind: 'observe',
        text: 'Kablolardaki **akan parçacıklara** dikkat et: hangi uçtan çıkıp hangisine dönüyorlar? Araç çubuğundaki “Akım” kutusu işaretli olmalı.',
        why: 'Parçacıklar pilin **+** ucundan çıkıp devreyi dolaşarak **−** ucuna döner: bu konvansiyonel akım yönüdür. Gerçekte elektronlar ters yönde hareket eder ama hesaplarda sonuç değişmez.',
      },
      {
        kind: 'measure',
        text: 'Ampermetrenin ekranındaki akımı oku ve **mA** cinsinden yaz.',
        unit: 'mA',
        answer: (x) => I(x, first(x, 'ammeter')) * 1000,
        hint: 'Ampermetreyi seçersen sağ panelde de akımı görürsün. 1 A = 1000 mA.',
        why: 'Ampermetre devreye **seri** bağlanır; içinden geçen akım ampulden geçenle aynıdır. 9 V / 30 Ω = 0,3 A = 300 mA.',
      },
      {
        kind: 'predict',
        text: 'Pilin gerilimini **9 V’tan 4,5 V’a** düşürürsek akım ne olur?',
        options: ['İki katına çıkar', 'Yarıya iner', 'Değişmez'],
        answer: 1,
        wrong: { 0: 'Gerilim, yükleri iten “basınçtır”. Basınç azalırsa akış artar mı?', 2: 'Akım gerilime bağlıdır; basınç değişince akış da değişir.' },
        why: 'Gerilim yarıya inince itici kuvvet yarıya iner, direnç aynı kaldığı için akım da yarıya iner. Bunun adı Ohm yasasıdır (Seviye 2).',
      },
      {
        text: 'Şimdi deneyelim: pili seç ve gerilimini **4,5 V** yap. Ampul sönükleşmeli.',
        hint: 'Pili seç → sağ panelde “Gerilim” kutusuna 4.5 yaz.',
        check: (x) => {
          const b = first(x, 'battery');
          const i = I(x, first(x, 'lamp'));
          return b && b.props.voltage <= 5 && b.props.voltage >= 4 && i > 0.12 && i < 0.18;
        },
        why: 'Akım ~150 mA’e düştü: tahminin doğrulandı. Ampulün gücü (P = V · I) dörtte birine indiği için çok daha sönük yanıyor.',
      },
    ],
    quiz: [
      { q: 'Akımın birimi nedir?', options: ['Volt', 'Amper', 'Ohm', 'Watt'], answer: 1, explain: 'Akım amper (A) ile ölçülür. Volt gerilimin, ohm direncin, watt gücün birimidir.' },
      { q: '250 mA kaç amperdir?', options: ['2,5 A', '0,25 A', '0,025 A', '25 A'], answer: 1, explain: '1 A = 1000 mA olduğundan 250 / 1000 = 0,25 A.' },
      { q: 'Bir ampulün yanması için ne gereklidir?', options: ['Sadece pilin + ucuna bağlanması', 'Pilden çıkıp pile dönen kapalı bir yol', 'Kabloların uzun olması', 'Anahtarın açık olması'], answer: 1, explain: 'Akım yalnızca kapalı devrede akar: yükler + uçtan çıkıp − uca dönebilmelidir.' },
      { q: 'Su benzetmesinde gerilim neye karşılık gelir?', options: ['Borunun çapına', 'Su basıncına', 'Akan su miktarına', 'Vanaya'], answer: 1, explain: 'Gerilim yükleri iten “basınçtır”. Akan su miktarı akıma, borunun darlığı dirence karşılık gelir.' },
    ],
    summary: ['Elektrik akımı yüklerin akışıdır: **I = Q / t**, birimi amper (A).', 'Gerilim yükleri iten potansiyel farkıdır, birimi volt (V).', 'Akım yalnızca **kapalı devrede** akar; anahtar devreyi açıp kapatır.', 'Konvansiyonel akım yönü **+ → −**’dir.', 'Ampermetre devreye **seri** bağlanır.'],
    further: 'Ampulün direncini 30 Ω’dan 60 Ω’a çıkar. Akım ne oldu? Bir sonraki seviyede bunun formülünü (Ohm yasası) öğreneceksin.',
  },

  // ------------------------------------------------------------------ 1.2
  {
    id: 'l1-kisadevre',
    level: 1,
    title: '1.2 Açık devre, kapalı devre ve kısa devre',
    tagline: 'Sigorta neden atar?',
    duration: '15 dk',
    parts: ['Pil', 'Sigorta', 'Anahtar', 'Ampul'],
    goals: ['Açık, kapalı ve kısa devreyi ayırt etmek', 'Kısa devrenin neden tehlikeli olduğunu anlamak', 'Sigortanın görevini öğrenmek'],
    theory: [
      { h: 'Üç durum' },
      {
        table: {
          head: ['Durum', 'Ne olur?', 'Akım'],
          rows: [
            ['**Kapalı devre**', 'Akım yükün (ampul, motor…) üzerinden geçerek kaynağa döner.', 'Yükün izin verdiği kadar'],
            ['**Açık devre**', 'Yol bir yerde kopuktur (anahtar açık, kablo kopuk).', 'Sıfır'],
            ['**Kısa devre**', 'Akım yükü atlayıp neredeyse dirençsiz bir yoldan kaynağa döner.', 'Çok büyük!'],
          ],
        },
      },
      { p: 'Kısa devrede akımı sınırlayan tek şey kabloların ve kaynağın çok küçük iç direncidir. Akım bu yüzden onlarca, yüzlerce ampere çıkabilir: kablolar ısınır, yalıtım erir, yangın çıkabilir, pil ısınıp şişebilir.' },
      { fig: sketch(`${ARROW_DEF}${sym.battery(40, 85, '9 V')}${sym.wire([[40, 60], [40, 30], [100, 30]])}${sym.resistor(130, 30, 'Sigorta')}${sym.wire([[155, 30], [230, 30]])}${sym.lamp(230, 85, 'Ampul')}${sym.wire([[230, 30], [230, 73]])}${sym.wire([[230, 97], [230, 140], [40, 140], [40, 110]])}${sym.wire([[200, 30], [200, 70]])}${sym.switch(200, 85, '')}${sym.wire([[200, 100], [200, 140]])}${sym.text(165, 92, 'S2', 'sk-t')}${sym.arrow(205, 48, 205, 120, '')}`, 300, 160), caption: 'S2 kapanınca akım ampulü atlayıp doğrudan geri döner: kısa devre.' },
      { h: 'Sigorta: bilinçli zayıf halka' },
      { p: 'Sigorta, belirli bir akımın üstünde **eriyerek devreyi açan** ince bir teldir. Devrenin en zayıf halkası olacak şekilde seçilir: bir sorun olduğunda kablolar ve cihazlar yerine sigorta yanar. Evlerde bugün çoğunlukla tekrar kurulabilen **otomatik sigortalar** kullanılır.' },
      { box: 'life', text: 'Otomobillerde renkli bıçak sigortalar, evlerde sigorta kutusundaki otomatik sigortalar ve kaçak akım rölesi (insan vücudundan akım kaçarsa 30 mA’de kesen) hep bu prensiple çalışır.' },
      { box: 'warn', text: 'Gerçek hayatta bir pilin uçlarını tel veya anahtarla doğrudan birleştirme. Özellikle lityum piller kısa devrede çok ısınabilir ve tutuşabilir.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0.5 }, -7, 0, 1);
      const f = L.add('fuse', { rating: 0.5 }, -3, -4);
      const s1 = L.add('switch', { closed: false }, 1, -4);
      const lamp = L.add('lamp', { resistance: 30, ratedPower: 5 }, 6, 0, 1);
      const s2 = L.add('switch', { closed: false }, 2, 1, 1);
      L.wire(L.T(b, '+'), L.T(f, 0), 'red');
      L.wire(L.T(f, 1), L.T(s1, 0), 'red');
      L.wire(L.T(s1, 1), L.T(lamp, 0), 'red');
      L.wire(L.T(lamp, 1), L.T(b, '−'), 'black');
      L.wire(L.T(s2, 0), L.T(lamp, 0), 'orange');
      L.wire(L.T(s2, 1), L.T(lamp, 1), 'orange');
      L.note('S2 ampulün iki ucunu birleştirir (kısa devre anahtarı).', 0, 7);
      return L.c;
    },
    setupText: 'Pil → **sigorta (0,5 A)** → anahtar S1 → ampul. **S2** ampulün iki ucunu birbirine bağlayan ikinci bir anahtar.',
    steps: [
      { text: '**S1**’i kapat: ampul yansın (kapalı devre).', check: (x) => I(x, first(x, 'lamp')) > 0.1, why: 'Akım sigorta, S1 ve ampul üzerinden pile dönüyor. Akım ~0,29 A, sigortanın 0,5 A sınırının altında.' },
      { text: 'Şimdi **S1**’i tekrar aç: ampul sönsün (açık devre).', check: (x) => I(x, first(x, 'lamp')) < 1e-4 && comps(x, 'switch').some((s) => !s.props.closed) && x.circuit.components.every((c) => !c.props.blown), why: 'Yolda bir kopukluk olduğunda akım sıfıra iner — gerilim hâlâ vardır ama akacak bir yol yoktur.' },
      {
        kind: 'predict',
        text: 'S1 **kapalıyken** S2’yi de kapatırsak ne olur?',
        options: ['Ampul daha parlak yanar', 'Ampul söner ve akım çok büyür — sigorta atar', 'Hiçbir şey değişmez'],
        answer: 1,
        wrong: { 0: 'S2 ampulün iki ucunu birleştiriyor. Akım dirençli ampul yerine hangi yolu seçer?', 2: 'S2 akım için dirençsiz yeni bir yol açıyor.' },
        why: 'Akım en kolay yolu seçer: ampulün 30 Ω’u yerine S2’nin ~0 Ω yolundan döner. Akımı yalnızca pilin 0,5 Ω iç direnci sınırlar: 9 / 0,5 = 18 A!',
      },
      { text: 'Deneyelim: **S1 ve S2’yi kapat.** Sigortanın attığını gör.', check: (x) => first(x, 'fuse')?.props.blown, why: 'Akım 0,5 A’i aşınca sigortanın teli eridi ve devreyi kesti. Sigorta olmasaydı kablolar ve pil aşırı ısınacaktı.' },
      { text: 'Arızayı gider: **S2’yi aç**, sigortayı seçip **“Sigortayı değiştir”**. Ampul yeniden yansın.', check: (x) => !first(x, 'fuse')?.props.blown && I(x, first(x, 'lamp')) > 0.1, why: 'Önce kısa devrenin nedenini ortadan kaldırıp sonra sigortayı değiştirdin — gerçekte de sıra budur. Nedeni gidermeden takılan yeni sigorta hemen yine atar.' },
    ],
    quiz: [
      { q: 'Kısa devrede akım neden çok büyür?', options: ['Pil gerilimi artar', 'Yolun direnci neredeyse sıfırdır', 'Ampul daha çok enerji ister', 'Kablolar uzar'], answer: 1, explain: 'Akım ≈ V / R. R çok küçülünce akım çok büyür; onu yalnızca kaynağın iç direnci sınırlar.' },
      { q: 'Sigorta devreye nasıl bağlanır?', options: ['Yüke paralel', 'Kaynağa seri', 'Hiç bağlanmaz', 'Toprağa'], answer: 1, explain: 'Sigorta devrenin tüm akımı üzerinden geçecek şekilde **seri** bağlanır; eriyince bütün devreyi keser.' },
      { q: 'Anahtarı açık bir devrede gerilim ve akım için hangisi doğrudur?', options: ['İkisi de sıfır', 'Gerilim var, akım sıfır', 'Akım var, gerilim sıfır', 'İkisi de çok büyük'], answer: 1, explain: 'Pil gerilimi hâlâ vardır (açık anahtarın uçları arasında ölçülür) ama yol kopuk olduğu için akım akmaz.' },
    ],
    summary: ['Kapalı devrede akım yükten geçer; açık devrede akım sıfırdır.', 'Kısa devre, akımın yükü atlayıp dirençsiz yoldan dönmesidir: akım çok büyür.', '**Sigorta** seri bağlanır ve aşırı akımda eriyip devreyi korur.', 'Arızada önce nedeni gider, sonra sigortayı değiştir.'],
    further: 'Sigortanın akım değerini 20 A yap ve kısa devreyi tekrarla: kabloların ve pilin ne kadar akım taşıdığını gör. Gerçekte bu kablolar yanardı!',
  },

  // ------------------------------------------------------------------ 1.3
  {
    id: 'l1-multimetre',
    level: 1,
    title: '1.3 Multimetre kullanmayı öğren',
    tagline: 'Gerilim paralel, akım seri, direnç enerjisiz ölçülür',
    duration: '20 dk',
    parts: ['Multimetre', 'Pil', '2 direnç'],
    goals: ['Multimetrenin kademelerini tanımak', 'Gerilimi **paralel** bağlayarak ölçmek', 'Akımı devreyi açıp **seri** bağlayarak ölçmek', 'Direnci enerjisiz devrede ölçmek'],
    theory: [
      { h: 'Multimetre nedir?' },
      { p: 'Multimetre (avometre) tek bir alette voltmetre, ampermetre ve ohmmetreyi birleştirir. İki probu vardır: kırmızı **V/Ω/mA (+)** ve siyah **COM (−)**. Ölçmeden önce mutlaka doğru **kademeyi** seçmek gerekir.' },
      {
        table: {
          head: ['Kademe', 'Ne ölçer', 'Nasıl bağlanır'],
          rows: [
            ['V ⎓', 'DC gerilim (pil, adaptör)', 'Ölçülen parçanın iki ucuna **paralel**'],
            ['V ∿', 'AC gerilim (şebeke, trafo) — RMS', 'Paralel'],
            ['A', 'Akım', 'Devre açılıp araya **seri**'],
            ['Ω', 'Direnç', 'Parça **enerjisizken**, uçlarına'],
            ['🔊', 'Süreklilik (bağlantı var mı)', 'Kopuk kablo ararken'],
          ],
        },
      },
      { h: 'Neden voltmetre paralel, ampermetre seri?' },
      { p: 'Voltmetre iki nokta arasındaki **farkı** ölçer; bu yüzden iki noktaya da dokunmalıdır. İç direnci çok büyüktür (10 MΩ), devreden neredeyse akım çekmez ve ölçtüğü şeyi bozmaz.' },
      { p: 'Ampermetre ise içinden geçen akımı sayar; akım onun içinden geçmek **zorunda** olmalıdır. Bu yüzden devre bir yerden açılır ve ampermetre araya konur. İç direnci çok küçüktür (~0,1 Ω).' },
      { box: 'mistake', text: 'Multimetre **A** kademesindeyken pilin iki ucuna dokunmak bir kısa devredir: ampermetrenin direnci neredeyse sıfır olduğu için çok büyük akım akar ve gerçek aletin sigortası atar.' },
      { box: 'tip', text: 'Bilinmeyen bir gerilimi ölçerken en yüksek kademeden başla. Kırmızı probu + tarafa koyarsan değer pozitif çıkar; ters koyarsan eksi işaretli okursun — bu, yönü anlamak için de kullanışlıdır.' },
      { fig: loopSketch([{ kind: 'resistor', label: 'R1 1 kΩ' }, { kind: 'resistor', label: 'R2 2,2 kΩ' }], '9 V'), caption: 'Dersin devresi: 9 V pile seri bağlı R1 ve R2.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0 }, -7, 0, 1);
      const r1 = L.add('resistor', { resistance: 1000 }, -1, -4);
      const r2 = L.add('resistor', { resistance: 2200 }, 5, 0, 1);
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(r2, 0), 'yellow');
      L.wire(L.T(r2, 1), L.T(b, '−'), 'black');
      L.add('multimeter', { mode: 'vdc' }, 0, 7);
      return L.c;
    },
    setupText: '9 V pile seri bağlı **R1 = 1 kΩ** ve **R2 = 2,2 kΩ**. Multimetre masada duruyor (kademe: V ⎓). Kablo aracıyla probları istediğin noktalara bağlayabilirsin.',
    steps: [
      { text: 'Multimetreyi **V ⎓** kademesinde **pilin uçlarına** bağla (kırmızı → +, siyah → −).', hint: 'Kablo aracı (2) ile multimetrenin kırmızı ucundan pilin + ucuna, siyah ucundan − ucuna kablo çek.', check: (x) => { const v = meter(x, 'vdc'); return v != null && v > 8.5 && v < 9.5; }, why: 'Voltmetre paralel bağlandı ve pilin iki ucu arasındaki farkı, 9 V’u gösteriyor.' },
      { kind: 'measure', text: 'Şimdi probları **R2’nin uçlarına** taşı ve okuduğun gerilimi yaz.', unit: 'V', answer: (x) => V(x, comps(x, 'resistor')[1]), hint: 'Kabloları sil (Del) ve R2’nin iki ucuna yeniden çek.', why: 'R2 üzerinde ~6,19 V düşer: 9 V × 2200 / 3200. Daha büyük dirençte daha büyük gerilim düşümü olur (Seviye 2’de gerilim bölücü).' },
      { text: 'Akım ölçelim: multimetreyi **A** kademesine al, **R1 ile R2 arasındaki kabloyu sil** ve multimetreyi araya seri bağla.', hint: 'Önce eski prob kablolarını kaldır. Sonra R1–R2 kablosunu seçip Del. Kırmızı uç R1’e, siyah uç R2’ye.', check: (x) => { const a = meter(x, 'a'); return a != null && Math.abs(a) > 0.002; }, why: 'Akım artık multimetrenin içinden geçmek zorunda; ampermetre devrenin bir parçası oldu.' },
      { kind: 'measure', text: 'Okuduğun akımı **mA** olarak yaz.', unit: 'mA', answer: (x) => Math.abs(meter(x, 'a') ?? NaN) * 1000, why: 'I = 9 V / (1000 + 2200) Ω ≈ 2,81 mA. Seri devrede akım her yerde aynıdır; ampermetreyi devrenin neresine koysan aynı değeri okursun.' },
      { text: 'Son olarak direnç ölç: **R1**’i devreden ayır (kablolarını sil), multimetreyi **Ω** kademesine al ve R1’in iki ucuna bağla.', hint: 'Direnç ölçerken parçada başka gerilim olmamalı, yoksa ölçüm yanlış olur.', check: (x) => { const r = meter(x, 'ohm'); return r != null && Math.abs(r - 1000) < 60; }, why: 'Ohmmetre parçaya kendisi küçük bir akım (1 mA) verir ve oluşan gerilimden R = V / I hesaplar. Bu yüzden devrenin enerjisiz olması gerekir.' },
    ],
    quiz: [
      { q: 'Bir lambanın gerilimini ölçmek için voltmetre nasıl bağlanır?', options: ['Lambayla seri', 'Lambanın iki ucuna paralel', 'Sadece + uca', 'Pilin yerine'], answer: 1, explain: 'Gerilim iki nokta arasındaki farktır; voltmetre bu iki noktaya paralel bağlanır.' },
      { q: 'Ampermetrenin iç direnci neden çok küçüktür?', options: ['Ucuz olsun diye', 'Seri bağlandığı devrenin akımını değiştirmemek için', 'Gerilimi artırmak için', 'Isınmak için'], answer: 1, explain: 'Seri bağlanan bir aletin direnci akımı azaltırdı; neredeyse sıfır olması ölçümü bozmamasını sağlar.' },
      { q: 'Multimetre A kademesindeyken pilin iki ucuna doğrudan bağlanırsa ne olur?', options: ['Pil gerilimini doğru gösterir', 'Kısa devre olur, büyük akım akar', 'Hiçbir şey olmaz', 'Direnç ölçer'], answer: 1, explain: 'A kademesinde alet neredeyse 0 Ω’dur; pilin uçlarına bağlamak kısa devre demektir.' },
      { q: 'Direnç ölçerken devre neden enerjisiz olmalı?', options: ['Alet bozulmasın ve ölçüm doğru çıksın diye', 'Direnç değişmesin diye', 'Pil bitmesin diye', 'Gerek yoktur'], answer: 0, explain: 'Ohmmetre kendi küçük akımını kullanır; devredeki başka gerilimler hesabı bozar (ve gerçek aletlere zarar verebilir).' },
    ],
    summary: ['Gerilim **paralel**, akım **seri**, direnç **enerjisiz** devrede ölçülür.', 'Voltmetrenin iç direnci çok büyük, ampermetreninki çok küçüktür.', 'Doğru kademeyi ölçmeden önce seç; A kademesinde gerilim ölçmeye kalkma.', 'Seri devrede akım her noktada aynıdır.'],
    further: 'R1 ve R2’nin gerilimlerini ayrı ayrı ölçüp topla. Sonuç pil gerilimine eşit mi? (İpucu: Kirchhoff’un gerilim yasası, Seviye 2.)',
  },

  // ------------------------------------------------------------------ 1.4
  {
    id: 'l1-direnc',
    level: 1,
    title: '1.4 Direnç, iletkenlik ve renk kodları',
    tagline: 'Direnç değerini bantlardan okumak',
    duration: '15 dk',
    parts: ['Direnç', 'Multimetre'],
    goals: ['Direncin neye bağlı olduğunu öğrenmek (R = ρ·L/A)', '4 bantlı **renk kodunu** okumak', 'Tolerans ve standart değerleri (E12) tanımak', 'Anma gücünün önemini anlamak'],
    theory: [
      { h: 'Direnç nedir?' },
      { p: '**Direnç**, bir malzemenin akıma karşı gösterdiği zorluktur. Sembolü **R**, birimi **ohm (Ω)**’dur. Elektronlar ilerlerken atomlara çarpar; bu çarpışmalar akımı sınırlar ve enerjinin bir kısmını ısıya çevirir.' },
      { formula: 'R = ρ · L / A', where: 'ρ (rho): malzemenin özdirenci (Ω·m) · L: uzunluk (m) · A: kesit alanı (m²)' },
      { list: ['Tel **uzadıkça** direnç artar (yol uzar).', 'Tel **kalınlaştıkça** direnç azalır (yol genişler).', 'Bakırın özdirenci çok düşüktür (1,7 × 10⁻⁸ Ω·m); bu yüzden kablolar bakırdır.', 'Isıtıcı telleri (nikrom) yüksek özdirençlidir: ısı üretmek için.'] },
      { h: 'Renk kodu (4 bantlı)' },
      { p: 'Küçük dirençlerin üzerine sayı yazmak zordur; değer renkli bantlarla gösterilir. **1. ve 2. bant** rakamları, **3. bant** çarpanı (kaç sıfır), **4. bant** toleransı verir.' },
      {
        table: {
          head: ['Renk', 'Rakam', 'Çarpan', 'Tolerans'],
          rows: [
            ['Siyah', '0', '×1', ''],
            ['Kahverengi', '1', '×10', '±%1'],
            ['Kırmızı', '2', '×100', '±%2'],
            ['Turuncu', '3', '×1 k', ''],
            ['Sarı', '4', '×10 k', ''],
            ['Yeşil', '5', '×100 k', ''],
            ['Mavi', '6', '×1 M', ''],
            ['Mor', '7', '', ''],
            ['Gri', '8', '', ''],
            ['Beyaz', '9', '', ''],
            ['Altın', '', '×0,1', '±%5'],
            ['Gümüş', '', '×0,01', '±%10'],
          ],
        },
      },
      { box: 'example', text: '**Kırmızı – kırmızı – kahverengi – altın** → 2, 2, ×10 → **220 Ω ±%5**.\n**Kahverengi – siyah – turuncu – altın** → 1, 0, ×1000 → **10 kΩ ±%5**.' },
      { box: 'tip', text: 'Ezber cümlesi: **S**iyah **K**ahve **K**ırmızı **T**uruncu **S**arı **Y**eşil **M**avi **M**or **G**ri **B**eyaz → 0…9.' },
      { h: 'Tolerans ve standart değerler' },
      { p: 'Hiçbir direnç tam yazılı değerde üretilmez. ±%5 toleranslı bir 1 kΩ direnç 950–1050 Ω arasında olabilir. Bu yüzden üreticiler değerleri bu aralıkları kapsayacak şekilde seçer: **E12 serisi** 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82 (ve bunların 10’un katları).' },
      { h: 'Anma gücü' },
      { p: 'Direnç üzerinde harcanan güç ısıya dönüşür. Küçük breadboard dirençleri genelde **¼ W**’tır. Bunu aşarsan direnç ısınır, renkleri kararır ve sonunda yanar (simülasyonda duman görürsün).' },
      { calc: { title: 'Renk kodundan değer', inputs: [{ k: 'a', label: '1. rakam', v: 4 }, { k: 'b', label: '2. rakam', v: 7 }, { k: 'm', label: 'sıfır sayısı', v: 2 }], out: (v) => { const R = (v.a * 10 + v.b) * 10 ** v.m; return `R = ${R >= 1e6 ? `${R / 1e6} MΩ` : R >= 1e3 ? `${R / 1e3} kΩ` : `${R} Ω`}`; } } },
    ],
    setup() {
      const L = lab();
      L.add('resistor', { resistance: 470 }, -6, -3);
      L.add('resistor', { resistance: 4700 }, 0, -3);
      L.add('resistor', { resistance: 100000 }, 6, -3);
      L.add('multimeter', { mode: 'ohm' }, 0, 5);
      L.note('Dirençleri seçip yakından bak: renk bantlarını oku.', 0, -9);
      return L.c;
    },
    setupText: 'Masada üç direnç ve **Ω** kademesinde bir multimetre var. Kameranı dirençlere yaklaştırıp (tekerlek) bantları inceleyebilirsin.',
    steps: [
      { kind: 'calc', text: 'Bantları **sarı – mor – kahverengi – altın** olan direncin değeri kaç Ω?', unit: 'Ω', answer: 470, tol: 0.001, why: 'Sarı = 4, mor = 7, kahverengi = ×10 → 47 × 10 = 470 Ω; altın = ±%5.' },
      { kind: 'calc', text: 'Bantları **kahverengi – siyah – sarı** olan direnç kaç **kΩ**?', unit: 'kΩ', answer: 100, tol: 0.001, why: 'Kahverengi = 1, siyah = 0, sarı = ×10 000 → 10 × 10 000 = 100 000 Ω = 100 kΩ.' },
      { text: 'Multimetreyi **ortadaki direncin** (R2) iki ucuna bağla.', hint: 'Kablo aracı ile multimetrenin kırmızı ve siyah uçlarını direncin iki ucuna bağla.', check: (x) => { const r = meter(x, 'ohm'); return r != null && Math.abs(r - 4700) < 250; }, why: 'Ohmmetre R2’yi ~4,7 kΩ ölçtü. Renk bantları: sarı – mor – kırmızı (47 × 100).' },
      { kind: 'measure', text: 'Ekranda okuduğun değeri **kΩ** cinsinden yaz.', unit: 'kΩ', answer: (x) => (meter(x, 'ohm') ?? NaN) / 1000, why: 'Gerçek dirençler tolerans içinde sapabilir; ±%5 toleranslı 4,7 kΩ, 4,465–4,935 kΩ arası herhangi bir değer olabilir.' },
      { kind: 'predict', text: '±%10 toleranslı bir **1 kΩ** direnç en fazla kaç Ω olabilir?', options: ['1010 Ω', '1100 Ω', '1500 Ω'], answer: 1, why: '1000 Ω’un %10’u 100 Ω’dur; değer 900–1100 Ω arasında olabilir.' },
    ],
    quiz: [
      { q: 'Aynı malzemeden bir tel iki kat uzatılırsa direnci ne olur?', options: ['Yarıya iner', 'İki katına çıkar', 'Değişmez', 'Dört katına çıkar'], answer: 1, explain: 'R = ρ·L/A; L iki katına çıkınca R de iki katına çıkar.' },
      { q: 'Kırmızı – kırmızı – kırmızı – altın bantlı direnç kaç Ω’dur?', options: ['222 Ω', '2,2 kΩ', '220 Ω', '22 kΩ'], answer: 1, explain: '2, 2, ×100 → 2200 Ω = 2,2 kΩ.' },
      { q: 'Direncin anma gücü aşılırsa ne olur?', options: ['Direnç değeri artar ve hiçbir şey olmaz', 'Aşırı ısınır, sonunda yanar', 'Gerilim üretir', 'Kondansatöre dönüşür'], answer: 1, explain: 'Harcanan güç ısıya dönüşür; anma gücü bu ısıyı güvenle atabileceği sınırdır.' },
    ],
    summary: ['Direnç akıma karşı zorluktur: **R = ρ·L/A** (uzunlukla artar, kalınlıkla azalır).', '4 bantlı kodda: rakam – rakam – çarpan – tolerans.', 'Değerler E12 gibi standart serilerden seçilir; tolerans gerçek değerin sapmasını verir.', 'Dirençler anma güçlerini (genelde ¼ W) aşmamalıdır.'],
    further: 'Araç çubuğundaki Toleransları uygula ayarını kullanıp aynı değerli birkaç direnci ölç: hepsi biraz farklı çıkacak.',
  },

  // ------------------------------------------------------------------ 1.5
  {
    id: 'l1-pil',
    level: 1,
    title: '1.5 Piller: seri, paralel ve iç direnç',
    tagline: 'Pilleri birleştirmek ve gerçek pilin sırrı',
    duration: '15 dk',
    parts: ['2 × AA pil', 'Ampul', 'Multimetre'],
    goals: ['Seri pillerde gerilimlerin toplandığını görmek', 'Paralel pillerin kapasiteyi artırdığını öğrenmek', 'Pilin **iç direncini** ve yük altında gerilim düşmesini açıklamak'],
    theory: [
      { h: 'Pil nasıl çalışır?' },
      { p: 'Pil, iki farklı metal (elektrot) ve aralarındaki elektrolitten oluşur. Kimyasal tepkime bir elektrotta elektron fazlası, diğerinde eksiği yaratır; bu da uçlar arasında **gerilim** oluşturur. Bir alkalin AA hücre ~1,5 V, Li-ion hücre ~3,7 V üretir.' },
      { h: 'Seri bağlama' },
      { p: 'Bir pilin + ucu diğerinin − ucuna bağlanırsa gerilimler **toplanır**: iki AA → 3 V, dört AA → 6 V. 9 V’luk pilin içinde aslında altı küçük 1,5 V hücre seri bağlıdır.' },
      { formula: 'V_toplam = V₁ + V₂ + …', where: 'Seri bağlı pillerde kapasite (mAh) artmaz, aynı kalır.' },
      { h: 'Paralel bağlama' },
      { p: '+ uçlar birbirine, − uçlar birbirine bağlanırsa gerilim **aynı kalır** (1,5 V) ama pillerin toplam enerjisi ve verebileceği akım artar. Paralel bağlanan pillerin aynı tip ve aynı doluluğta olması gerekir; aksi halde biri diğerini şarj etmeye çalışır.' },
      { h: 'İç direnç: gerçek pil' },
      { p: 'Gerçek bir pil, ideal bir gerilim kaynağı ile ona seri küçük bir **iç dirençten (r)** oluşur. Yük akım çektikçe bu iç dirençte gerilim düşer ve pilin uçlarındaki gerilim azalır.' },
      { formula: 'V_uç = E − I · r', where: 'E: pilin boştaki (açık devre) gerilimi · I: çekilen akım · r: iç direnç' },
      { fig: plot({ series: [{ fn: (i) => 3 - i * 0.3, label: 'iki AA (r = 0,3 Ω)' }, { fn: (i) => 9 - i * 1.5, label: '9 V pil (r = 1,5 Ω)', color: '#f59e0b' }], x0: 0, x1: 2, y0: 0, y1: 10, xlabel: 'Çekilen akım I (A)', ylabel: 'Uç gerilimi (V)' }), caption: 'İç direnç ne kadar büyükse akım arttıkça gerilim o kadar hızlı düşer.' },
      { box: 'life', text: 'Araba çalıştırılırken marş motoru yüzlerce amper çeker ve akünün gerilimi kısa süreliğine düşer — farların bir anlığına sönükleşmesi bundandır. 9 V pillerin iç direnci büyük olduğu için motor gibi büyük akım çeken yükler için uygun değildir.' },
    ],
    setup() {
      const L = lab();
      L.add('battery', { model: 'aa', voltage: 1.5, internalR: 0.15, capacity: 2500 }, -7, -2, 1);
      L.add('battery', { model: 'aa', voltage: 1.5, internalR: 0.15, capacity: 2500 }, -3, -2, 1);
      L.add('lamp', { resistance: 10, ratedPower: 2 }, 4, -2, 1);
      L.add('multimeter', { mode: 'vdc' }, 1, 6);
      return L.c;
    },
    setupText: 'Masada iki **AA pil** (1,5 V, iç direnç 0,15 Ω), bir ampul (10 Ω) ve multimetre var. Bağlantıları sen yapacaksın.',
    steps: [
      { text: 'İki pili **seri** bağla (birinin + ucu diğerinin − ucuna) ve ampulü bu ikilinin uçlarına bağla.', hint: 'Pil1 + → ampul → Pil2 − ; Pil1 − → Pil2 +.', check: (x) => V(x, first(x, 'lamp')) > 2.4, why: 'Ampulün gerilimi ~2,9 V: iki hücrenin gerilimleri toplandı.' },
      { kind: 'measure', text: 'Multimetreyle **ampulün uçlarındaki** gerilimi ölç ve yaz.', unit: 'V', answer: (x) => V(x, first(x, 'lamp')), why: '3 V × 10 / (10 + 0,3) ≈ 2,91 V. Neden tam 3 V değil? Bir sonraki adıma bak.' },
      { kind: 'observe', text: 'Ölçtüğün değer 3 V’tan **biraz düşük**. Pillerden birini seçip “İç direnç” değerine bak (0,15 Ω).', why: 'Akım (~0,29 A) iki pilin toplam 0,3 Ω iç direncinden de geçiyor ve orada 0,29 × 0,3 ≈ 0,09 V kaybolıyor. Uçlardaki gerilim: V = E − I·r.' },
      { kind: 'calc', text: 'İç direnci toplam **0,3 Ω** olan 3 V’luk pil grubu, **2 Ω**’luk bir yüke bağlanırsa uç gerilimi kaç V olur?', unit: 'V', answer: 3 * 2 / 2.3, tol: 0.02, hint: 'Önce akımı bul: I = E / (R + r). Sonra V = I · R.', why: 'I = 3 / 2,3 ≈ 1,30 A; V = 1,30 × 2 ≈ 2,61 V. Yük küçüldükçe (akım büyüdükçe) iç dirençteki kayıp artar.' },
      { kind: 'predict', text: 'İki AA pili **paralel** bağlasaydık ampulün gerilimi yaklaşık ne olurdu?', options: ['~3 V', '~1,5 V', '~0,75 V'], answer: 1, why: 'Paralelde gerilim toplanmaz; 1,5 V kalır. Ama iki pil akımı paylaştığı için daha uzun süre dayanırlar.' },
    ],
    quiz: [
      { q: '4 adet 1,5 V pil seri bağlanırsa toplam gerilim?', options: ['1,5 V', '3 V', '6 V', '0,375 V'], answer: 2, explain: 'Seride gerilimler toplanır: 4 × 1,5 = 6 V.' },
      { q: 'Pilin uç gerilimi yük bağlanınca neden düşer?', options: ['Pil ısınmadığı için', 'İç direnç üzerinde gerilim düştüğü için', 'Kablolar uzadığı için', 'Düşmez'], answer: 1, explain: 'V = E − I·r: çekilen akım iç dirençte bir gerilim kaybına neden olur.' },
      { q: 'Paralel bağlı iki aynı pilin avantajı nedir?', options: ['Gerilim iki katına çıkar', 'Daha uzun süre / daha çok akım verebilir', 'İç direnç artar', 'Hiçbir avantajı yoktur'], answer: 1, explain: 'Gerilim aynı kalır ama toplam enerji (kapasite) iki katına çıkar ve iç direnç yarıya iner.' },
    ],
    summary: ['Seri pillerde gerilimler **toplanır**; paralelde gerilim aynı kalır, kapasite artar.', 'Gerçek pil = ideal kaynak + **iç direnç**.', 'Uç gerilimi: **V = E − I·r**; büyük akımda gerilim düşer.', '9 V piller iç dirençleri yüksek olduğu için büyük akımlı yüklere uygun değildir.'],
    further: 'Pilin “Gerçekçi boşalma” ayarını açıp simülasyon hızını 1000× yap: zamanla gerilimin nasıl düştüğünü izle.',
  },
];

void rep;
