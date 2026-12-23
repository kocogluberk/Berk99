// Seviye 1 — Elektriğin temelleri
import { lab, first, comps, I, V, rep, meter, plot, sketch, sym, ARROW_DEF, loopSketch } from './kit.js';

 // simülatörde her kablo 1 mΩ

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
        why: 'Akım en kolay yolu seçer: ampulün 30 Ω’u yerine S2’nin ~0 Ω yolundan döner. Akımı yalnızca pilin 0,5 Ω iç direnci (ve sigortanın 0,05 Ω’u) sınırlar: 9 / 0,55 ≈ 16 A!',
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
    further: 'Ayarlar’daki “Parça toleransları” kutusunu işaretleyip aynı değerli birkaç direnci ölç: hepsi biraz farklı çıkacak.',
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
      { kind: 'observe', text: 'Ölçtüğün değer 3 V’tan **biraz düşük**. Pillerden birini seçip “İç direnç” değerine bak (0,15 Ω).', why: 'Akım (~0,29 A) iki pilin toplam 0,3 Ω iç direncinden de geçiyor ve orada 0,29 × 0,3 ≈ 0,09 V kayboluyor. Uçlardaki gerilim: V = E − I·r.' },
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
