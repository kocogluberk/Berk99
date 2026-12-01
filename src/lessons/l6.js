// Seviye 6 — Dijital elektronik ve mikrodenetleyiciler
import { lab, first, comps, I, rep, meter, plot, sketch, sym, preset, lit, boards, serialHas, serialLast, serialOf, pinOf, codeOf, noError, sameNet } from './kit.js';

const lastNum = (x, re) => {
  const lines = serialOf(x);
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = String(lines[i]).match(re);
    if (m) return parseFloat(m[1]);
  }
  return null;
};
const press = { pressed: true };
void press;

const PWM_CODE = `// 9 numaralı pinde PWM: analogWrite(pin, 0..255)
void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  analogWrite(9, 64);   // doluluk = 64 / 255
  delay(100);
}
`;

const TEMP_CODE = `// LM35 çıkışı A0'da, alarm LED'i 13'te
const int ALARM = 13;

void setup() {
  pinMode(ALARM, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int okunan = analogRead(A0);              // 0..1023
  float volt = okunan * 5.0 / 1023.0;       // V
  float sicaklik = volt * 100.0;            // 10 mV/°C
  Serial.print("Sicaklik: ");
  Serial.print(sicaklik);
  Serial.println(" C");
  // görev: sıcaklık 40 °C'yi geçince alarm LED'ini yak
  delay(500);
}
`;

export const L6 = [
  // ------------------------------------------------------------------ 6.1
  {
    id: 'l6-kapilar',
    level: 6,
    title: '6.1 Mantık seviyeleri ve kapılar',
    tagline: '0 ve 1 ile karar vermek',
    duration: '20 dk',
    parts: ['74HC08 (AND)', '2 anahtar', 'Dirençler', 'LED'],
    goals: ['Dijital devrelerde gerilimin 0 / 1 olarak yorumlanmasını anlamak', 'AND, OR, NOT, NAND, XOR doğruluk tablolarını öğrenmek', 'Aşağı çekme (pull-down) direncinin görevini kavramak'],
    theory: [
      { h: 'Analogdan dijitale' },
      { p: 'Dijital devreler gerilimin tam değeriyle değil, hangi **aralıkta** olduğuyla ilgilenir. 5 V’luk bir CMOS devresinde ~3,5 V üstü **1 (HIGH)**, ~1,5 V altı **0 (LOW)** sayılır; arada kalan bölge belirsizdir. Bu sayede küçük gürültüler sonucu etkilemez.' },
      { h: 'Temel kapılar' },
      { table: { head: ['A', 'B', 'AND', 'OR', 'NAND', 'XOR'], rows: [['0', '0', '0', '0', '1', '0'], ['0', '1', '0', '1', '1', '1'], ['1', '0', '0', '1', '1', '1'], ['1', '1', '1', '1', '0', '0']] } },
      { list: ['**AND (VE):** ikisi de 1 ise 1 — seri bağlı iki anahtar gibi.', '**OR (VEYA):** en az biri 1 ise 1 — paralel anahtarlar gibi.', '**NOT (DEĞİL):** girişin tersi.', '**NAND:** AND’in tersi. Tüm diğer kapılar yalnızca NAND ile kurulabilir (evrensel kapı).', '**XOR (özel VEYA):** girişler farklıysa 1 — toplama devrelerinin temeli.'] },
      { h: 'Boşta giriş tehlikesi' },
      { p: 'CMOS girişleri neredeyse hiç akım çekmez; hiçbir yere bağlı olmayan bir giriş anten gibi çevredeki gürültüyü toplar ve rastgele 0/1 okunur. Bu yüzden anahtarlı girişlere **aşağı çekme (pull-down)** ya da **yukarı çekme (pull-up)** direnci (ör. 10 kΩ) konur.' },
      { fig: sketch(`${sym.text(30, 40, '+5 V', 'sk-t', 'start')}${sym.wire([[60, 36], [100, 36]])}${sym.switch(125, 36, 'A')}${sym.wire([[150, 36], [200, 36], [200, 60]])}${sym.resistor(200, 85, '10 kΩ', true)}${sym.wire([[200, 110], [200, 125]])}${sym.ground(200, 125)}${sym.dot(200, 36)}${sym.wire([[200, 36], [290, 36]])}${sym.text(300, 40, '→ kapı girişi', 'sk-t', 'start')}`, 380, 150), caption: 'Anahtar açıkken 10 kΩ girişi 0’a çeker; kapanınca giriş 1 olur.' },
      { box: 'note', text: '74HC08 içinde 4 adet 2 girişli AND kapısı vardır. Pin 14 = VCC, pin 7 = GND. Kullanılmayan girişler GND’ye bağlanmalıdır.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 5, internalR: 0 }, -12, 0, 1);
      const u = L.add('hc08', {}, 2, 0);
      const sa = L.add('switch', { closed: false }, -6, 5);
      const sb = L.add('switch', { closed: false }, -6, 9);
      const ra = L.add('resistor', { resistance: 10000 }, -1, 7, 1);
      const rb = L.add('resistor', { resistance: 10000 }, 0.5, 9, 1);
      const r = L.add('resistor', { resistance: 330 }, 7, 5);
      const led = L.add('led', { color: 'green' }, 10, 7, 1);
      L.wire(L.T(b, '+'), L.T(u, 'VCC'), 'red');
      L.wire(L.T(u, 'GND'), L.T(b, '−'), 'black');
      for (const n of ['2A', '2B', '3A', '3B', '4A', '4B']) L.wire(L.T(u, n), L.T(b, '−'), 'black');
      L.wire(L.T(b, '+'), L.T(sa, 0), 'red');
      L.wire(L.T(b, '+'), L.T(sb, 0), 'red');
      L.wire(L.T(sa, 1), L.T(u, '1A'), 'yellow');
      L.wire(L.T(sb, 1), L.T(u, '1B'), 'blue');
      L.wire(L.T(u, '1A'), L.T(ra, 0), 'yellow');
      L.wire(L.T(ra, 1), L.T(b, '−'), 'black');
      L.wire(L.T(u, '1B'), L.T(rb, 0), 'blue');
      L.wire(L.T(rb, 1), L.T(b, '−'), 'black');
      L.wire(L.T(u, '1Y'), L.T(r, 0), 'green');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'green');
      L.wire(L.T(led, 'Katot'), L.T(b, '−'), 'black');
      L.note('Üst anahtar = A, alt anahtar = B', -6, 13);
      return L.c;
    },
    setupText: '5 V ile beslenen **74HC08**. İki anahtar (A ve B), 10 kΩ aşağı çekme dirençleriyle 1A ve 1B girişlerinde; 1Y çıkışında yeşil LED.',
    steps: [
      { kind: 'predict', text: 'A = 1, B = 0 iken AND kapısının çıkışı?', options: ['1 (LED yanar)', '0 (LED söner)'], answer: 1, why: 'AND yalnızca iki giriş de 1 iken 1 verir.' },
      { text: 'Yalnızca **A**’yı kapat (B açık). LED sönük kalmalı.', check: (x) => { const [a, b] = comps(x, 'switch'); return a.props.closed && !b.props.closed && !lit(x, first(x, 'led')); }, why: 'Giriş 1A = 1, 1B = 0 (10 kΩ onu GND’ye çekiyor) → çıkış 0.' },
      { text: 'Şimdi **B**’yi de kapat: LED yansın.', check: (x) => comps(x, 'switch').every((s) => s.props.closed) && lit(x, first(x, 'led')), why: 'A = 1, B = 1 → çıkış 1. Kapı çıkışı LED’i 330 Ω üzerinden sürüyor.' },
      { kind: 'calc', text: '3 girişli bir kapının doğruluk tablosunda kaç satır olur?', unit: 'satır', answer: 8, tol: 0.001, why: 'Her giriş 2 değer alır: 2³ = 8 kombinasyon.' },
      { kind: 'predict', text: 'Aynı devrede entegre **74HC32 (OR)** olsaydı, yalnızca A kapalıyken LED?', options: ['Yanardı', 'Sönük kalırdı'], answer: 0, why: 'OR en az bir giriş 1 ise 1 verir.' },
      { kind: 'predict', text: 'B’nin aşağı çekme direncini sökseydik ve B anahtarı açık olsaydı 1B girişi ne okunurdu?', options: ['Kesinlikle 0', 'Belirsiz (boşta, gürültüye açık)', 'Kesinlikle 1'], answer: 1, why: 'Bağlı olmayan CMOS girişi “yüzer”; simülasyon da bu durumda uyarı verir. Gerçekte rastgele değişir.' },
    ],
    quiz: [
      { q: 'NAND kapısının girişleri 1 ve 1. Çıkış?', options: ['1', '0'], answer: 1, explain: 'NAND = AND’in tersi: 1 AND 1 = 1 → tersi 0.' },
      { q: 'XOR hangi durumda 1 verir?', options: ['İkisi de 1', 'İkisi de 0', 'Girişler farklıysa', 'Her zaman'], answer: 2, explain: 'Özel VEYA: girişler farklı olduğunda 1.' },
      { q: 'Pull-down direncinin görevi?', options: ['Akımı artırmak', 'Boştaki girişi kesin 0’a çekmek', 'LED’i korumak', 'Frekansı ayarlamak'], answer: 1, explain: 'Anahtar açıkken girişi tanımlı bir seviyede (0) tutar.' },
    ],
    summary: ['Dijitalde gerilim aralıkları 0/1 olarak yorumlanır.', 'AND = hepsi 1, OR = en az biri 1, NOT = ters, XOR = farklıysa 1.', 'NAND evrenseldir: her kapı NAND’lerden kurulabilir.', 'Boşta giriş bırakma; **pull-up/pull-down** kullan.'],
  },

  // ------------------------------------------------------------------ 6.2
  {
    id: 'l6-flipflop',
    level: 6,
    title: '6.2 Flip-flop: elektronik bellek',
    tagline: '1 biti hatırlamak',
    duration: '20 dk',
    parts: ['74HC74', 'Anahtar', 'Buton', 'LED'],
    goals: ['Kombinasyonel ve ardışıl (sıralı) devre farkını anlamak', 'D flip-flop’un saat kenarında veriyi yakaladığını görmek', 'Flip-flop ile frekans bölücü yapmayı öğrenmek'],
    theory: [
      { h: 'Belleği olan devre' },
      { p: 'Kapıların çıkışı yalnızca **o anki** girişlere bağlıdır (kombinasyonel). **Flip-flop** ise geçmişi hatırlar: çıkışı, son **saat (clock)** kenarındaki girişe bağlıdır. Bilgisayar belleklerinin, sayıcıların ve yazmaçların temel taşıdır.' },
      { h: 'D flip-flop' },
      { p: 'CLK girişi 0’dan 1’e geçtiği anda (yükselen kenar) **D** girişindeki değer **Q** çıkışına kopyalanır ve bir sonraki yükselen kenara kadar saklanır — D bu arada değişse bile. **Q̅**, Q’nun tersidir.' },
      { fig: plot({ series: [{ pts: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 0], [3, 0], [3, 1], [4, 1], [4, 0], [5, 0], [5, 1], [6, 1], [6, 0], [7, 0]].map(([t, v]) => [t, v + 4]), label: 'CLK' }, { pts: [[0, 0], [0.5, 0], [0.5, 1], [2.6, 1], [2.6, 0], [7, 0]].map(([t, v]) => [t, v + 2]), label: 'D', color: '#f59e0b' }, { pts: [[0, 0], [1, 0], [1, 1], [3, 1], [3, 0], [7, 0]], label: 'Q', color: '#22c55e' }], x0: 0, x1: 7, y0: -0.3, y1: 5.5, xlabel: 'Zaman', ylabel: '', ticksY: [] }), caption: 'Q yalnızca CLK’nin yükselen kenarlarında değişir ve o andaki D’yi alır.' },
      { h: 'Frekans bölücü (toggle)' },
      { p: 'Q̅ çıkışı D girişine bağlanırsa her saat kenarında Q tersine döner. Çıkış frekansı saatin **yarısı** olur. Art arda n flip-flop 2ⁿ’e böler: dijital saatler 32 768 Hz’lik kristali 15 flip-flop ile 1 Hz’e böler!' },
      { box: 'note', text: '74HC74 iki D flip-flop içerir. **CLR̅** ve **PRE̅** aktif düşüktür: 0 olunca Q’yu zorla 0 ya da 1 yapar; kullanılmıyorsa VCC’ye bağlanır.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 5, internalR: 0 }, -12, 0, 1);
      const u = L.add('hc74', {}, 2, 0);
      L.wire(L.T(b, '+'), L.T(u, 'VCC'), 'red');
      L.wire(L.T(u, 'GND'), L.T(b, '−'), 'black');
      L.wire(L.T(u, 0), L.T(b, '+'), 'red'); // 1CLR̅
      L.wire(L.T(u, 3), L.T(b, '+'), 'red'); // 1PRE̅
      const sd = L.add('switch', { closed: false }, -6, 5);
      const rd = L.add('resistor', { resistance: 10000 }, -1, 7, 1);
      L.wire(L.T(b, '+'), L.T(sd, 0), 'red');
      L.wire(L.T(sd, 1), L.T(u, 1), 'yellow'); // 1D
      L.wire(L.T(u, 1), L.T(rd, 0), 'yellow');
      L.wire(L.T(rd, 1), L.T(b, '−'), 'black');
      const bc = L.add('button', {}, -6, 10);
      const rc = L.add('resistor', { resistance: 10000 }, 0.5, 10, 1);
      L.wire(L.T(b, '+'), L.T(bc, 0), 'red');
      L.wire(L.T(bc, 1), L.T(u, 2), 'blue'); // 1CLK
      L.wire(L.T(u, 2), L.T(rc, 0), 'blue');
      L.wire(L.T(rc, 1), L.T(b, '−'), 'black');
      const r = L.add('resistor', { resistance: 330 }, 7, 5);
      const led = L.add('led', { color: 'red' }, 10, 7, 1);
      L.wire(L.T(u, 4), L.T(r, 0), 'green'); // 1Q
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'green');
      L.wire(L.T(led, 'Katot'), L.T(b, '−'), 'black');
      L.note('Anahtar = D (veri), buton = CLK (saat), LED = Q', -4, 14);
      return L.c;
    },
    setupText: '**74HC74**: anahtar → **1D** (veri), buton → **1CLK** (saat), **1Q** → LED. CLR̅ ve PRE̅ VCC’de.',
    steps: [
      { text: 'D anahtarını **kapat** (D = 1). LED henüz yanmamalı.', check: (x) => first(x, 'switch').props.closed && !lit(x, first(x, 'led')), why: 'D değişti ama saat kenarı gelmedi; Q eski değerini (0) koruyor.' },
      { text: 'Butona bir kez **bas** (CLK yükselen kenar). LED yansın.', hint: 'Butonu 3B sahnede basılı tutup bırak ya da sağ panelden “Basılı tut”.', check: (x) => rep(x, first(x, 'hc74'))?.q?.[0] === 1 && lit(x, first(x, 'led')), why: 'Kenar anında D = 1 yakalandı ve Q’ya yazıldı.' },
      { text: 'Şimdi D anahtarını **aç** (D = 0). LED **yanmaya devam** etmeli.', check: (x) => !first(x, 'switch').props.closed && lit(x, first(x, 'led')), why: 'İşte bellek: girdi değişti ama flip-flop son yakaladığı 1’i hatırlıyor.' },
      { text: 'Butona tekrar bas: LED sönsün.', check: (x) => !first(x, 'switch').props.closed && rep(x, first(x, 'hc74'))?.q?.[0] === 0, why: 'Yeni kenarda D = 0 yakalandı.' },
      { kind: 'predict', text: 'Q̅ çıkışını D’ye bağlarsak her basışta LED?', options: ['Hep yanar', 'Bir yanar bir söner (tersine döner)', 'Hep söner'], answer: 1, why: 'D her zaman Q’nun tersi olur; her kenarda Q tersine döner: 2’ye bölen sayıcı.' },
    ],
    quiz: [
      { q: 'D flip-flop çıkışı ne zaman değişir?', options: ['D değiştiği anda', 'Saatin yükselen kenarında', 'Her zaman', 'Hiçbir zaman'], answer: 1, explain: 'Kenar tetiklemeli: yalnızca CLK 0→1 geçişinde.' },
      { q: '4 flip-flop art arda bölücü olarak bağlanırsa 1 kHz saat kaç Hz’e iner?', options: ['250 Hz', '62,5 Hz', '500 Hz', '4 kHz'], answer: 1, explain: '2⁴ = 16 → 1000 / 16 = 62,5 Hz.' },
      { q: 'CLR̅ girişi 0 yapılırsa?', options: ['Q = 1', 'Q = 0 (zorla sıfırlanır)', 'Etkisi yok', 'Saat durur'], answer: 1, explain: 'Aktif düşük asenkron temizleme: Q hemen 0 olur.' },
    ],
    summary: ['Flip-flop **ardışıl** devredir: belleği vardır.', 'D flip-flop, CLK yükselen kenarında D’yi Q’ya kopyalar.', 'Q̅ → D bağlantısı 2’ye bölen sayıcı yapar.', 'Yazmaçlar, sayıcılar ve RAM flip-flop’lardan oluşur.'],
  },

  // ------------------------------------------------------------------ 6.3
  {
    id: 'l6-sayici',
    level: 6,
    title: '6.3 Sayıcı: 555 + CD4017 ile yürüyen ışık',
    tagline: 'Saat sinyalini saymak',
    duration: '25 dk',
    parts: ['NE555', 'CD4017', 'LED bar', 'Dirençler', 'Kondansatör'],
    goals: ['Onluk sayıcının çalışmasını görmek', 'Saat üreteci (555) ile sayıcıyı birleştirmek', 'Sayma aralığını RST bağlantısıyla değiştirmek'],
    theory: [
      { h: 'CD4017 onluk sayıcı' },
      { p: 'CD4017’nin 10 çıkışı (Q0–Q9) vardır ve her an **yalnızca biri** HIGH’tır. Her yükselen saat kenarında HIGH olan çıkış bir sonrakine geçer: Q0 → Q1 → … → Q9 → Q0. Bu “1’i dolaştıran” sayıcıya **Johnson sayıcı** da denir.' },
      { table: { head: ['Pin', 'Görev'], rows: [['CLK (14)', 'Saat girişi — yükselen kenarda sayar'], ['RST (15)', 'HIGH olunca Q0’a döner'], ['INH (13)', 'HIGH iken sayma durur'], ['CO (12)', 'Taşıma çıkışı: Q0–Q4’te HIGH (÷10 saat)'], ['VDD (16) / VSS (8)', 'Besleme 3–15 V']] } },
      { h: 'Sistem düşüncesi' },
      { fig: sketch(`${sym.box(70, 70, 90, 50, '555 (saat)')}${sym.wire([[115, 70], [170, 70]])}${sym.text(142, 62, 'CLK', 'sk-t')}${sym.box(220, 70, 90, 50, 'CD4017')}${sym.wire([[265, 70], [300, 70]])}${sym.box(330, 70, 50, 50, '10 LED')}`, 380, 130), caption: 'Saat üreteci → sayıcı → göstergeler: dijital sistemlerin özeti.' },
      { formula: 'f_ışık = f_555 ;  bir tam tur = 10 / f_555 saniye', where: '555 frekansı: 1,44 / ((R1 + 2R2)·C)' },
      { p: 'Sayıcıyı **erken sıfırlamak** için bir çıkış RST’ye bağlanır. Örneğin Q5 → RST: sayıcı Q5’e ulaştığı an sıfırlanır, böylece yalnızca 0–4 (5 adım) sayar.' },
      { box: 'life', text: 'Disko ışıkları, yürüyen reklam panoları, zar simülatörleri ve basit sıralı kontrol devreleri 555 + 4017 ikilisiyle yapılır.' },
    ],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 5, internalR: 0 }, -14, 0, 1);
      const t = L.add('ne555', {}, -6, 0);
      const r1 = L.add('resistor', { resistance: 1000 }, -9, -5);
      const r2 = L.add('resistor', { resistance: 22000 }, -4, -5);
      const cap = L.add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, -9, 5, 1);
      L.wire(L.T(b, '+'), L.T(t, 'VCC'), 'red');
      L.wire(L.T(b, '+'), L.T(t, 'RESET'), 'red');
      L.wire(L.T(t, 'GND'), L.T(b, '−'), 'black');
      L.wire(L.T(b, '+'), L.T(r1, 0), 'red');
      L.wire(L.T(r1, 1), L.T(t, 'DIS'), 'orange');
      L.wire(L.T(t, 'DIS'), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(t, 'THR'), 'orange');
      L.wire(L.T(t, 'THR'), L.T(t, 'TRIG'), 'orange');
      L.wire(L.T(t, 'TRIG'), L.T(cap, '+'), 'orange');
      L.wire(L.T(cap, '−'), L.T(b, '−'), 'black');
      const u = L.add('cd4017', {}, 3, 0);
      L.wire(L.T(b, '+'), L.T(u, 'VDD'), 'red');
      L.wire(L.T(u, 'VSS'), L.T(b, '−'), 'black');
      L.wire(L.T(u, 'INH'), L.T(b, '−'), 'black');
      L.wire(L.T(u, 'RST'), L.T(b, '−'), 'black');
      L.wire(L.T(t, 'OUT'), L.T(u, 'CLK'), 'blue');
      const bar = L.add('bargraph', { color: 'red' }, 4, 8);
      for (let i = 0; i < 10; i++) {
        L.wire(L.T(u, `Q${i}`), L.T(bar, i), 'yellow');
        L.wire(L.T(bar, 19 - i), L.T(b, '−'), 'black');
      }
      return L.c;
    },
    setupText: 'Solda **555 saat üreteci** (R1 = 1 kΩ, R2 = 22 kΩ, C = 10 µF), sağda **CD4017**; Q0–Q9 çıkışları 10’lu LED barı sürüyor. RST ve INH GND’de.',
    steps: [
      { kind: 'observe', text: 'LED barda ışığın soldan sağa **yürüdüğünü** izle.', why: 'Her 555 darbesinde sayıcı bir sonraki çıkışa geçiyor.' },
      { kind: 'calc', text: '555’in frekansını hesapla (ışık saniyede kaç adım atıyor?).', unit: 'Hz', answer: 1.44 / (45000 * 10e-6), tol: 0.03, why: '1,44 / ((1 + 44) kΩ × 10 µF) ≈ 3,2 Hz. Tam tur (10 adım) ≈ 3,1 s.' },
      { kind: 'predict', text: 'Q9’dan sonra ne olur?', options: ['Sayma durur', 'Q0’a döner ve yeniden başlar', 'Tüm LED’ler yanar'], answer: 1, why: 'Onluk sayıcı 9’dan sonra kendiliğinden 0’a döner.' },
      { text: 'Sayıcıyı **5 adıma** düşür: **RST–GND kablosunu** ve **Q5–LED bar kablosunu** sil, sonra **Q5 çıkışını RST’ye** bağla.', hint: 'CD4017’nin bacak adlarını görmek için fareyi uçlarının üzerine getir. Q5’in LED’e giden kablosu kalırsa LED çıkışı ~2,2 V’ta tutar ve RST bunu HIGH saymaz!', check: (x) => { const u = first(x, 'cd4017'); const b = first(x, 'battery'); const bar = first(x, 'bargraph'); return sameNet(x, u, 0, u, 14) && !sameNet(x, u, 14, b, 1) && !sameNet(x, u, 0, bar, 5); }, why: 'Sayıcı Q5’e geldiği anda RST HIGH oluyor ve hemen Q0’a dönüyor. Artık yalnızca ilk 5 LED yanıyor. Dikkat: bir LED doğrudan bir çıkışa bağlıysa o hattın gerilimini kendi ileri gerilimine (~2 V) sabitler — mantık girişi bunu HIGH saymaz. Bu yüzden LED’ler normalde seri dirençle bağlanır.' },
      { text: 'Işığı **hızlandır**: 555’in kondansatörünü **4,7 µF** ya da daha küçük yap.', check: (x) => (first(x, 'electrolytic')?.props.capacitance ?? 99) <= 4.7, why: 'f ∝ 1/C: frekans ~6,8 Hz’e çıktı. Hız ayarı için genelde R2 yerine bir potansiyometre konur.' },
    ],
    quiz: [
      { q: 'CD4017’de aynı anda kaç çıkış HIGH olur?', options: ['0', '1', '5', '10'], answer: 1, explain: 'Her an tek bir çıkış HIGH’tır.' },
      { q: '555 = 2 Hz. 10 LED’lik tam tur kaç saniye?', options: ['2 s', '5 s', '10 s', '20 s'], answer: 1, explain: '10 adım / 2 Hz = 5 s.' },
      { q: '0–2 arası (3 adım) saymak için hangi çıkış RST’ye bağlanır?', options: ['Q2', 'Q3', 'Q9', 'CO'], answer: 1, explain: 'Q3 HIGH olduğu an sıfırlanır; görünen adımlar Q0, Q1, Q2.' },
    ],
    summary: ['CD4017 her saat kenarında HIGH çıkışı bir kaydırır (Q0…Q9).', 'RST → Q0’a dön; INH → sayma dursun.', 'Bir çıkışı RST’ye bağlamak sayma aralığını kısaltır.', 'Saat üreteci + sayıcı + gösterge = basit dijital sistem.'],
  },

  // ------------------------------------------------------------------ 6.4
  {
    id: 'l6-blink',
    level: 6,
    title: '6.4 Arduino’ya giriş: Blink',
    tagline: 'İlk program, ilk çıkış',
    duration: '25 dk',
    parts: ['Arduino Uno', 'Direnç', 'LED'],
    goals: ['Mikrodenetleyici kavramını anlamak', '`setup()` ve `loop()` yapısını öğrenmek', '`pinMode`, `digitalWrite`, `delay` komutlarını kullanmak'],
    theory: [
      { h: 'Mikrodenetleyici nedir?' },
      { p: 'Mikrodenetleyici; işlemci, bellek ve giriş/çıkış pinlerini tek bir çipte birleştiren küçük bir bilgisayardır. Arduino Uno’daki **ATmega328P** saniyede 16 milyon komut işler, 32 KB program belleği vardır ve 14 dijital + 6 analog pini kontrol eder.' },
      { h: 'Bir Arduino programının iskeleti' },
      { list: ['`void setup() { … }` — kart açılınca **bir kez** çalışır: pin ayarları, başlangıç değerleri.', '`void loop() { … }` — setup bittikten sonra **sonsuza kadar** tekrar tekrar çalışır.', '`pinMode(13, OUTPUT)` — 13 numaralı pini çıkış yap.', '`digitalWrite(13, HIGH)` — pini 5 V yap (LOW → 0 V).', '`delay(500)` — 500 milisaniye bekle.'] },
      { fig: plot({ series: [{ pts: [[0, 0], [0, 5], [500, 5], [500, 0], [1000, 0], [1000, 5], [1500, 5], [1500, 0], [2000, 0]], label: 'Pin 13' }], x0: 0, x1: 2000, y0: -0.5, y1: 6, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)' }), caption: 'delay(500) ile 500 ms HIGH, 500 ms LOW: periyot 1 s (1 Hz).' },
      { box: 'tip', text: 'Bir pinin verebileceği akım ~20 mA (en fazla 40 mA). LED’e mutlaka seri direnç koy (5 V için 220 Ω ≈ 14 mA).' },
      { box: 'note', text: 'Bu simülasyonda kod gerçek zamanla eşzamanlı yorumlanır: `delay(500)` gerçekten yarım saniye bekletir. Kartı seç → **Kodu düzenle** ile değiştirip **Kaydet ve çalıştır**.' },
    ],
    setup() {
      return preset('Blink');
    },
    setupText: 'Hazır **Blink**: Arduino Uno pin 13 → 220 Ω → kırmızı LED → GND.',
    steps: [
      { kind: 'observe', text: 'LED’in saniyede bir yanıp söndüğünü izle. Kartı seçip **Kodu düzenle** ile programı oku.', why: '`loop()` sürekli tekrar ediyor: yak, 500 ms bekle, söndür, 500 ms bekle.' },
      { kind: 'calc', text: 'Bu programda LED’in yanıp sönme frekansı kaç Hz?', unit: 'Hz', answer: 1, tol: 0.001, why: 'Periyot 500 + 500 = 1000 ms → f = 1 Hz.' },
      { text: 'Kodda **iki** `delay(500)`’ü de `delay(100)` yap ve kaydet. LED hızlı yanıp sönsün.', hint: 'Kartı seç → ✎ Kodu düzenle → değiştir → Kaydet ve çalıştır.', check: (x) => (codeOf(x).match(/delay\(\s*100\s*\)/g) || []).length >= 2 && noError(x), why: 'Periyot 200 ms → 5 Hz. Program değişti, donanım aynı kaldı: yazılımın gücü.' },
      { kind: 'predict', text: 'İnsan gözü yaklaşık 50 Hz’in üstündeki yanıp sönmeyi fark edemez. `delay(5)` yaparsak LED nasıl görünür?', options: ['Hızla yanıp söner', 'Sürekli ama yarı parlak yanıyormuş gibi görünür', 'Hiç yanmaz'], answer: 1, why: '100 Hz’de göz ortalamayı görür: yarı zamanda yanan LED yarı parlak algılanır. PWM tam olarak bu fikirdir (Ders 6.7).' },
      { text: 'LED **900 ms yanık, 100 ms sönük** kalsın (kısa sönen bir uyarı ışığı).', check: (x) => /HIGH\s*\)\s*;[^]*?delay\(\s*900\s*\)/.test(codeOf(x)) && /delay\(\s*100\s*\)/.test(codeOf(x)) && noError(x), why: 'Doluluk oranı %90. HIGH sonrası bekleme yanık kalma süresini, LOW sonrası bekleme sönük süreyi belirler.' },
    ],
    quiz: [
      { q: '`setup()` kaç kez çalışır?', options: ['Hiç', 'Bir kez', 'Sürekli', 'Her saniye'], answer: 1, explain: 'Kart açılınca/sıfırlanınca bir kez.' },
      { q: '`digitalWrite(8, HIGH)` ne yapar?', options: ['8. pini okur', '8. pini 5 V yapar', '8 ms bekler', 'LED’i söndürür'], answer: 1, explain: 'Çıkış pinini HIGH (5 V) seviyesine çeker.' },
      { q: 'LED’in saniyede 2 kez yanıp sönmesi için delay değerleri?', options: ['delay(2000)', 'delay(250) ve delay(250)', 'delay(500) ve delay(500)', 'delay(2)'], answer: 1, explain: 'Periyot 500 ms → 2 Hz.' },
    ],
    summary: ['Mikrodenetleyici = işlemci + bellek + G/Ç pinleri.', '`setup()` bir kez, `loop()` sonsuza kadar çalışır.', '`pinMode`, `digitalWrite`, `delay` ile çıkış kontrolü.', 'Bekleme süreleri frekans ve doluluk oranını belirler.'],
  },

  // ------------------------------------------------------------------ 6.5
  {
    id: 'l6-buton',
    level: 6,
    title: '6.5 Dijital giriş: buton ve pull-up',
    tagline: 'Dış dünyayı okumak',
    duration: '20 dk',
    parts: ['Arduino Uno', 'Buton', 'LED'],
    goals: ['`digitalRead` ile giriş okumak', 'Dahili pull-up direncini (`INPUT_PULLUP`) kullanmak', 'Kenar algılama ile basış saymak'],
    theory: [
      { h: 'Giriş pini' },
      { p: '`pinMode(2, INPUT)` ile pin dinleme moduna geçer ve `digitalRead(2)` gerilimi HIGH (1) ya da LOW (0) olarak okur. Ders 6.1’deki gibi boşta bir giriş belirsizdir; çözüm yine çekme direncidir.' },
      { h: 'INPUT_PULLUP' },
      { p: 'Arduino’nun her pininde içeride ~35 kΩ’luk bir **yukarı çekme** direnci vardır. `pinMode(2, INPUT_PULLUP)` onu devreye alır: buton basılı değilken pin HIGH okunur, buton pini GND’ye bağlayınca LOW okunur. Dışarıdan direnç gerekmez — ama mantık **ters**tir (basılı = LOW).' },
      { fig: sketch(`${sym.text(60, 25, '+5 V (içeride)', 'sk-t')}${sym.wire([[60, 32], [60, 45]])}${sym.resistor(60, 70, '35 kΩ', true)}${sym.wire([[60, 95], [60, 110], [180, 110]])}${sym.dot(60, 110)}${sym.text(190, 114, 'pin 2 → digitalRead', 'sk-t', 'start')}${sym.wire([[60, 110], [60, 125]])}${sym.switch(60, 140, '')}${sym.text(95, 145, 'buton', 'sk-t')}${sym.wire([[85, 140], [100, 140], [100, 160]])}${sym.ground(100, 160)}`, 380, 185), caption: 'INPUT_PULLUP: buton açıkken pin 5 V (HIGH), basılıyken 0 V (LOW).' },
      { h: 'Kenar algılama' },
      { p: 'Butonun **basılı olduğunu** değil **basıldığı anı** saymak için önceki durum saklanır: `if (durum == LOW && onceki == HIGH)` → yeni bir basış.' },
      { box: 'warn', text: 'Gerçek butonlar basılınca birkaç milisaniye “zıplar” (bouncing): kontak açılıp kapanır ve tek basış birkaç basış gibi sayılabilir. Çözüm: kısa bir gecikme (`delay(10)`) ya da yazılımsal debounce.' },
    ],
    setup() {
      return preset('Butonla LED');
    },
    setupText: 'Hazır proje: buton pin 2 ile GND arasında (**INPUT_PULLUP**), LED pin 13’te. Program basış sayısını seri porta yazar.',
    steps: [
      { kind: 'predict', text: 'Buton basılı değilken `digitalRead(2)` ne döndürür?', options: ['LOW', 'HIGH', 'Rastgele'], answer: 1, why: 'Dahili pull-up pini 5 V’a çeker.' },
      { text: 'Butona **bas ve basılı tut**: LED yansın.', check: (x) => lit(x, first(x, 'led')), why: 'Buton pini GND’ye bağladı → LOW okundu → program LED’i yaktı.' },
      { text: 'Butona toplam **3 kez** bas. Seri portta “Basma sayisi: 3” görünmeli.', check: (x) => serialHas(x, 'Basma sayisi: 3'), why: 'Program yalnızca HIGH → LOW geçişlerini sayıyor; basılı tutmak tek basış sayılıyor.' },
      { kind: 'calc', text: 'Buton basılıyken dahili 35 kΩ pull-up’tan kaç **mA** akar?', unit: 'mA', answer: 5 / 35, tol: 0.03, why: '5 V / 35 kΩ ≈ 0,14 mA — pil için önemsiz bir tüketim.' },
      { kind: 'predict', text: 'Kodda `INPUT_PULLUP` yerine `INPUT` yazsaydık (dışarıda direnç yokken) buton basılı değilken?', options: ['Kesinlikle HIGH', 'Belirsiz (boşta)', 'Kesinlikle LOW'], answer: 1, why: 'Çekme direnci olmadan açık buton pini boşta bırakır.' },
    ],
    quiz: [
      { q: 'INPUT_PULLUP ile buton basılıyken okunan değer?', options: ['HIGH', 'LOW'], answer: 1, explain: 'Buton pini GND’ye bağlar.' },
      { q: 'Neden basış anı (kenar) algılanır?', options: ['Daha hızlı olsun diye', 'Basılı tutmak tek basış sayılsın diye', 'Pil tasarrufu', 'Gerek yoktur'], answer: 1, explain: 'loop saniyede binlerce kez döner; durum yerine geçiş sayılmalı.' },
      { q: 'Buton zıplaması (bounce) neye yol açar?', options: ['LED’in yanmasına', 'Bir basışın birden çok sayılmasına', 'Kartın kapanmasına', 'Hiçbir şeye'], answer: 1, explain: 'Kontak birkaç ms açılıp kapanır.' },
    ],
    summary: ['`digitalRead` HIGH/LOW okur; boşta giriş bırakma.', '`INPUT_PULLUP`: dış direnç gerekmez, basılı = LOW.', 'Basış sayarken önceki durumu sakla (kenar algılama).', 'Mekanik butonlar zıplar: debounce uygula.'],
  },

  // ------------------------------------------------------------------ 6.6
  {
    id: 'l6-adc',
    level: 6,
    title: '6.6 Analog giriş: ADC ve analogRead',
    tagline: 'Gerilimi sayıya çevirmek',
    duration: '25 dk',
    parts: ['Arduino Uno', 'Potansiyometre', 'LED'],
    goals: ['Analog–dijital dönüştürücünün (ADC) çözünürlüğünü anlamak', '`analogRead` değerini gerilime çevirmek', '`map()` ile değer aralıklarını dönüştürmek'],
    theory: [
      { h: 'ADC' },
      { p: 'Mikrodenetleyiciler yalnızca sayılarla çalışır. **ADC (Analog-Digital Converter)** bir gerilimi ölçüp sayıya çevirir. Arduino Uno’nun ADC’si **10 bit**tir: 0–5 V aralığını 2¹⁰ = **1024** basamağa böler (0–1023).' },
      { formula: 'Okunan = V / 5 V × 1023        V = Okunan × 5 / 1023', where: 'Çözünürlük: 5 V / 1023 ≈ 4,9 mV — bundan küçük değişimler görülmez.' },
      { fig: plot({ series: [{ pts: Array.from({ length: 33 }, (_, i) => [i * (5 / 32), Math.floor(i * (5 / 32) / 5 * 1023)]), label: 'analogRead' }], x0: 0, x1: 5, y0: 0, y1: 1100, xlabel: 'Giriş gerilimi (V)', ylabel: 'Okunan değer' }) },
      { h: 'map()' },
      { p: '`map(değer, girişMin, girişMaks, çıkışMin, çıkışMaks)` bir aralığı orantılı olarak başka bir aralığa taşır. Örneğin 0–1023’ü PWM için 0–255’e: `map(okunan, 0, 1023, 0, 255)`.' },
      { formula: 'map(x) = (x − a₁) · (b₂ − a₂) / (b₁ − a₁) + a₂', where: 'Arduino’da tam sayı bölmesi yapılır (küsurat atılır).' },
      { box: 'note', text: 'ESP32 ve Pico’nun ADC’si 12 bittir (0–4095) ve 3,3 V referans kullanır. Kodu başka bir karta taşırken bunu unutma.' },
      { calc: { title: 'ADC çevirici', inputs: [{ k: 'v', label: 'Gerilim', unit: 'V', v: 2.5 }], out: (v) => { const n = Math.round((v.v / 5) * 1023); return `analogRead ≈ **${n}**, map(…, 0, 255) = **${Math.floor((n * 255) / 1023)}**`; } } },
    ],
    setup() {
      return preset('Potansiyometre');
    },
    setupText: 'Hazır proje: potansiyometre 5 V–GND arasında, orta ucu **A0**’da. Program okuduğu değeri ve gerilimi seri porta yazar, LED parlaklığını ayarlar.',
    steps: [
      { kind: 'calc', text: 'A0’da **2,5 V** varken `analogRead(A0)` yaklaşık kaç döndürür?', unit: '', answer: 511.5, tol: 0.01, why: '2,5 / 5 × 1023 ≈ 511.' },
      { kind: 'measure', text: 'Kartı seç ve seri porttaki son **A0 =** değerini yaz.', unit: '', answer: (x) => lastNum(x, /A0 = (\d+)/), tol: 0.01, abs: 2, why: 'Potansiyometre ortadayken ~511–512.' },
      { text: 'Potansiyometreyi çevirip seri portta **A0 ≈ 205** (200–210) gör.', hint: 'Potansiyometreyi seç → Konum kaydırıcısı. 205 / 1023 × 5 ≈ 1 V.', check: (x) => { const n = lastNum(x, /A0 = (\d+)/); return n != null && n >= 200 && n <= 210; }, why: 'A0’da ~1,0 V var. Konum %20 → gerilim 5 V’un %20’si.' },
      { kind: 'calc', text: 'Okunan değer 205 iken `map(205, 0, 1023, 0, 255)` kaç verir?', unit: '', answer: 51, tol: 0.001, abs: 0.5, why: '205 × 255 / 1023 = 51,1 → tam sayı: 51. LED %20 parlaklıkta.' },
      { kind: 'calc', text: 'Uno ADC’sinin bir basamağı kaç **mV**’tur?', unit: 'mV', answer: 5000 / 1023, tol: 0.02, why: '5000 mV / 1023 ≈ 4,89 mV.' },
    ],
    quiz: [
      { q: '10 bit ADC kaç farklı değer üretir?', options: ['256', '1024', '4096', '10'], answer: 1, explain: '2¹⁰ = 1024 (0–1023).' },
      { q: 'analogRead 767 okudu (5 V referans). Gerilim?', options: ['2,5 V', '3,75 V', '4,5 V', '1,25 V'], answer: 1, explain: '767 × 5 / 1023 ≈ 3,75 V.' },
      { q: 'map(512, 0, 1023, 0, 100) ≈ ?', options: ['25', '50', '100', '512'], answer: 1, explain: 'Aralığın yarısı → 50.' },
    ],
    summary: ['ADC gerilimi sayıya çevirir; Uno: 10 bit, 0–1023, 5 V.', '**V = okunan × 5 / 1023**; çözünürlük ≈ 4,9 mV.', '`map()` aralıkları orantılı dönüştürür.', 'Sensörler (LDR, NTC, LM35) analog girişle okunur.'],
  },

  // ------------------------------------------------------------------ 6.7
  {
    id: 'l6-pwm',
    level: 6,
    title: '6.7 PWM ile parlaklık ve hız kontrolü',
    tagline: 'Dijital pinle “analog” çıkış',
    duration: '20 dk',
    parts: ['Arduino Uno', 'LED', 'Multimetre'],
    goals: ['Darbe genişlik modülasyonunu (PWM) anlamak', 'Doluluk oranı ile ortalama gerilimi ilişkilendirmek', '`analogWrite` kullanmak'],
    theory: [
      { h: 'Hızla aç-kapa' },
      { p: 'Arduino pinleri yalnızca 0 V ya da 5 V verebilir. Ama pin saniyede yüzlerce kez açılıp kapanırsa, yük (LED, motor) **ortalama** gerilimi hisseder. Yanık kalma süresinin periyoda oranına **doluluk oranı (duty cycle)** denir.' },
      { formula: 'V_ort = D · V_yüksek        D = t_açık / T', where: 'analogWrite(pin, x): D = x / 255. Uno’da PWM frekansı ~490 Hz (pin 5 ve 6’da ~980 Hz).' },
      { fig: plot({ series: [{ pts: [0, 1, 2, 3].flatMap((k) => [[k * 2.04, 0], [k * 2.04, 5], [k * 2.04 + 0.51, 5], [k * 2.04 + 0.51, 0]]), label: '%25' }, { pts: [[0, 1.25], [8.16, 1.25]], label: 'ortalama 1,25 V', color: '#f59e0b', dash: true }], x0: 0, x1: 8, y0: -0.5, y1: 6, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)' }), caption: 'analogWrite(9, 64): %25 doluluk → ortalama 1,25 V.' },
      { box: 'note', text: 'Yalnızca **~** işaretli pinler (Uno’da 3, 5, 6, 9, 10, 11) PWM yapabilir.' },
      { box: 'life', text: 'LED karartıcılar, fan hız kontrolü, motor sürücüler, servo motorlar ve anahtarlamalı güç kaynakları PWM kullanır. Multimetre PWM sinyalinin ortalamasını gösterir.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: PWM_CODE }, -4, 0);
      const r = L.add('resistor', { resistance: 220 }, 6, -6);
      const led = L.add('led', { color: 'blue' }, 10, -4, 1);
      L.wire(L.T(uno, '9'), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'orange');
      L.wire(L.T(led, 'Katot'), L.T(uno, 'GND'), 'black');
      const mm = L.add('multimeter', { mode: 'vdc' }, 10, 4);
      L.wire(L.T(mm, 'V'), L.T(uno, '9'), 'red');
      L.wire(L.T(mm, 'COM'), L.T(uno, 'GND'), 'black');
      return L.c;
    },
    setupText: 'Arduino pin 9 → 220 Ω → mavi LED. Multimetre (V⎓) pin 9 ile GND arasında. Program `analogWrite(9, 64)` yazıyor.',
    steps: [
      { kind: 'calc', text: '`analogWrite(9, 64)` için doluluk oranı yüzde kaç?', unit: '%', answer: (64 / 255) * 100, tol: 0.02, why: '64 / 255 ≈ %25.' },
      { kind: 'measure', text: 'Multimetrenin gösterdiği **ortalama** gerilimi yaz.', unit: 'V', answer: (x) => meter(x, 'vdc'), tol: 0.06, why: 'Yaklaşık 0,25 × 5 V. (LED yükü pinin gerilimini biraz düşürür.)' },
      { text: 'Kodu değiştir: `analogWrite(9, 191)` yap (≈ %75). LED parlaklaşsın.', check: (x) => { const p = pinOf(x, boards(x)[0], 9); return p && p.duty != null && Math.abs(p.duty - 191 / 255) < 0.02 && noError(x); }, why: 'Doluluk %75’e çıktı; LED zamanın dörtte üçünde yanık, ortalama parlaklık arttı.' },
      { kind: 'predict', text: '`analogWrite(9, 255)` ne olur?', options: ['%100: pin sürekli HIGH', 'Pin kapanır', 'Hata verir'], answer: 0, why: '255 tam doluluk: digitalWrite(HIGH) ile aynı.' },
      { kind: 'calc', text: 'Uno’nun 9. pinindeki PWM frekansı 490 Hz. Periyot kaç **ms**?', unit: 'ms', answer: 1000 / 490, tol: 0.02, why: '1 / 490 ≈ 2,04 ms. Göz bunu titreme olarak göremez.' },
    ],
    quiz: [
      { q: '5 V PWM, doluluk %40. Ortalama gerilim?', options: ['0,4 V', '2 V', '3 V', '5 V'], answer: 1, explain: '0,4 × 5 = 2 V.' },
      { q: 'analogWrite değer aralığı (Uno)?', options: ['0–1023', '0–255', '0–100', '0–5'], answer: 1, explain: '8 bit: 0–255.' },
      { q: 'Neden PWM ile LED titrer görünmez?', options: ['Frekans çok yüksek, göz ortalamayı algılar', 'LED hiç sönmez', 'Kondansatör vardır', 'Titrer'], answer: 0, explain: '~490 Hz gözün algılama sınırının çok üstünde.' },
    ],
    summary: ['PWM: hızlı aç-kapa; **V_ort = D · V**.', '`analogWrite(pin, 0..255)`, yalnızca ~ pinlerde.', 'Uno PWM ~490 Hz.', 'LED parlaklığı, motor hızı, servo — hepsi PWM.'],
    further: 'Kodu bir döngüyle 0’dan 255’e artırıp tekrar azaltarak “nefes alan LED” yap: `for (int i = 0; i < 256; i++) { analogWrite(9, i); delay(5); }`.',
  },

  // ------------------------------------------------------------------ 6.8
  {
    id: 'l6-seri',
    level: 6,
    title: '6.8 Seri port ile haberleşme',
    tagline: 'Bilgisayarla konuşan kart',
    duration: '20 dk',
    parts: ['Arduino Uno', 'LED'],
    goals: ['UART seri haberleşmenin mantığını anlamak', 'Baud hızını ve veri çerçevesini öğrenmek', 'Gelen komutları okuyup işlemek'],
    theory: [
      { h: 'UART' },
      { p: 'Seri haberleşmede bitler tek bir telden **sırayla** gönderilir. Arduino’nun **TX** (gönder) ve **RX** (al) pinleri USB üzerinden bilgisayara bağlıdır. Her karakter bir **başlangıç biti**, 8 veri biti ve bir **bitiş biti** ile gönderilir (10 bit).' },
      { formula: 'Bayt/s = baud / 10', where: '9600 baud → saniyede 960 karakter. Her iki tarafın baud hızı aynı olmalı, yoksa anlamsız karakterler görülür.' },
      { list: ['`Serial.begin(9600)` — haberleşmeyi başlat.', '`Serial.println(x)` — yaz ve satır sonu ekle.', '`Serial.available()` — okunmayı bekleyen bayt sayısı.', '`Serial.readStringUntil(\'\\n\')` — satır sonuna kadar oku.', '`komut.trim()` — baştaki/sondaki boşlukları at.'] },
      { box: 'tip', text: 'Seri port en iyi **hata ayıklama** aracıdır: değişkenlerin değerlerini yazdırarak programın içini görebilirsin. Sayıları yazdırırsan **Grafik** sekmesinde çizilir.' },
    ],
    setup() {
      return preset('Seri porttan komut');
    },
    setupText: 'Hazır proje: program seri porttan `ac`, `kapat`, `parlak <0-255>` komutlarını bekliyor; LED pin 9’da.',
    steps: [
      { text: 'Kartı seç; seri port kutusuna `ac` yaz ve **Gönder**: LED yansın.', hint: 'Satır sonu ayarı “Yeni satır” olmalı.', check: (x) => serialHas(x, 'LED acildi') && lit(x, first(x, 'led')), why: 'Gönderdiğin karakterler RX tamponuna düştü; program `Serial.available()` ile fark edip satırı okudu.' },
      { text: '`parlak 40` gönder: LED kısılsın.', check: (x) => serialHas(x, 'Parlaklik: 40'), why: 'Program komutun sonundaki sayıyı `toInt()` ile çevirip PWM’e verdi.' },
      { kind: 'calc', text: '115 200 baud’da saniyede en fazla kaç karakter gönderilir?', unit: 'karakter/s', answer: 11520, tol: 0.001, why: 'Her karakter 10 bit: 115 200 / 10 = 11 520.' },
      { text: 'Kodu düzenle ve **yeni bir komut** ekle (ör. `yanson` → LED 3 kez yanıp sönsün). Program hatasız çalışsın.', hint: 'Mevcut `else if (komut == "kapat")` bloğunu örnek al.', check: (x) => (codeOf(x).match(/komut ==/g) || []).length >= 3 && noError(x), why: 'Komut yorumlayıcılar robotlarda, 3B yazıcılarda (G-code) ve modemlerde (AT komutları) aynı mantıkla çalışır.' },
    ],
    quiz: [
      { q: 'TX pini ne yapar?', options: ['Veri alır', 'Veri gönderir', 'Saat üretir', 'Toprağa bağlanır'], answer: 1, explain: 'TX = transmit (gönder), RX = receive (al).' },
      { q: 'Bilgisayar 9600, Arduino 115 200 baud ise?', options: ['Sorun yok', 'Anlamsız karakterler görülür', 'Daha hızlı olur', 'Kart kapanır'], answer: 1, explain: 'İki tarafın bit süreleri uyuşmaz.' },
      { q: '`Serial.available()` 0 döndürüyorsa?', options: ['Okunacak veri yok', 'Hata var', 'Kart kapalı', 'Baud yanlış'], answer: 0, explain: 'Tamponda bekleyen bayt yok.' },
    ],
    summary: ['UART: bitler tek telden sırayla; başlangıç + 8 veri + bitiş.', '**Bayt/s ≈ baud / 10**.', '`available` → `readStringUntil` → `trim` → karşılaştır.', 'Seri port en temel hata ayıklama aracıdır.'],
  },

  // ------------------------------------------------------------------ 6.9
  {
    id: 'l6-kesme',
    level: 6,
    title: '6.9 Kesmeler (interrupt)',
    tagline: 'Hiçbir olayı kaçırmamak',
    duration: '20 dk',
    parts: ['Arduino Uno', 'Döner enkoder', 'LED'],
    goals: ['Yoklama (polling) ile kesme farkını anlamak', '`attachInterrupt` kullanmak', 'Kesme fonksiyonu (ISR) yazmanın kurallarını öğrenmek'],
    theory: [
      { h: 'Yoklama mı, kesme mi?' },
      { p: '**Yoklama:** `loop()` içinde girişi sürekli okumak. Program `delay()` ile beklerken gelen kısa bir darbe kaçabilir. **Kesme:** donanım, pinin seviyesi değiştiği **anda** ana programı durdurup küçük bir fonksiyonu (ISR) çalıştırır, sonra kaldığı yerden devam eder.' },
      { formula: 'attachInterrupt(digitalPinToInterrupt(2), isr, FALLING)', where: 'Uno’da kesme pinleri 2 ve 3. Mod: RISING (yükselen), FALLING (düşen), CHANGE (her değişim).' },
      { h: 'ISR kuralları' },
      { list: ['Kısa ve hızlı olmalı: `delay()` ve uzun `Serial.print` kullanma.', 'ISR ile ana programın paylaştığı değişkenler `volatile` tanımlanmalı.', 'Ana iş `loop()`’ta yapılır; ISR yalnızca olayı kaydeder (ör. sayacı artırır).'] },
      { h: 'Döner enkoder' },
      { p: 'Enkoder döndükçe CLK ve DT pinlerinde 90° kaymalı iki kare dalga üretir. CLK düşerken DT’nin seviyesi yönü verir: farklıysa saat yönü, aynıysa tersi.' },
      { fig: plot({ series: [{ pts: [[0, 1], [1, 1], [1, 0], [3, 0], [3, 1], [5, 1], [5, 0], [7, 0]].map(([t, v]) => [t, v + 2]), label: 'CLK' }, { pts: [[0, 1], [2, 1], [2, 0], [4, 0], [4, 1], [6, 1], [6, 0], [7, 0]], label: 'DT', color: '#f59e0b' }], x0: 0, x1: 7, y0: -0.3, y1: 3.5, xlabel: 'Zaman', ylabel: '', ticksY: [] }), caption: 'Saat yönünde: CLK, DT’den önde.' },
    ],
    setup() {
      return preset('Enkoderle LED parlaklığı');
    },
    setupText: 'Hazır proje: enkoder CLK → pin 2 (**kesme**), DT → 4, SW → 5; LED pin 9’da PWM. Seviye 0–10 seri porta yazılıyor.',
    steps: [
      { kind: 'observe', text: 'Kodu oku: `donus()` fonksiyonu yalnızca CLK düştüğünde çağrılıyor; `seviye` değişkeni neden `volatile`?', why: 'Derleyici, ISR’nin değişkeni “gizlice” değiştirebileceğini bilmeli; volatile her erişimde bellekten okumayı zorlar.' },
      { text: 'Enkoderi seç ve **⟳ Sağa çevir** ile seviyeyi **8 ya da üstüne** çıkar.', check: (x) => { const v = parseInt(serialLast(x), 10); return v >= 8; }, why: 'Her tıkta kesme tetiklendi ve sayaç arttı — loop() 100 ms uyurken bile hiçbir tık kaçmadı.' },
      { text: 'Enkoderin düğmesine (**SW**) bas: seviye 0’a dönsün.', check: (x) => serialLast(x) === '0', why: 'SW yoklama ile okunuyor (yavaş bir buton için yeterli).' },
      { kind: 'predict', text: 'Enkoder çok hızlı çevrilse ve kesme yerine `loop()` içinde 100 ms’de bir `digitalRead` yapılsaydı?', options: ['Hiçbir şey kaçmazdı', 'Hızlı tıklar kaçardı', 'Kart dururdu'], answer: 1, why: 'İki yoklama arasında gelen darbeler görülmez; kesme ise donanım seviyesinde yakalar.' },
    ],
    quiz: [
      { q: 'Uno’da kesme pinleri?', options: ['0 ve 1', '2 ve 3', '9 ve 10', 'A0 ve A1'], answer: 1, explain: 'INT0 = pin 2, INT1 = pin 3.' },
      { q: 'ISR içinde hangisinden kaçınılmalı?', options: ['Sayaç artırmak', 'delay() kullanmak', 'volatile değişkene yazmak', 'Bayrak kurmak'], answer: 1, explain: 'ISR kısa olmalı; delay kesmelerin içinde çalışmaz/sorun çıkarır.' },
      { q: 'FALLING modu ne zaman tetikler?', options: ['0 → 1', '1 → 0', 'Her değişim', 'Sürekli'], answer: 1, explain: 'Düşen kenar: HIGH’tan LOW’a geçiş.' },
    ],
    summary: ['Kesme, olayı geldiği anda yakalar; yoklama kaçırabilir.', '`attachInterrupt(digitalPinToInterrupt(p), isr, mod)`.', 'ISR kısa olsun; paylaşılan değişkenler `volatile`.', 'Enkoder, CLK ve DT’nin sırasıyla yön bildirir.'],
  },

  // ------------------------------------------------------------------ 6.10
  {
    id: 'l6-sensor',
    level: 6,
    title: '6.10 Sensör okuma: dijital termometre ve alarm',
    tagline: 'Ölç, hesapla, karar ver',
    duration: '25 dk',
    parts: ['Arduino Uno', 'LM35', 'LED'],
    goals: ['Bir analog sensörün değerini fiziksel birime çevirmek', 'Ölçüme göre karar veren (eşikli) program yazmak', 'Ölçüm çözünürlüğünü hesaplamak'],
    theory: [
      { h: 'Ölçüm zinciri' },
      { steps: ['**Fiziksel büyüklük:** sıcaklık (°C).', '**Sensör:** LM35 → 10 mV/°C gerilim.', '**ADC:** gerilim → 0–1023 sayı.', '**Yazılım:** sayı → volt → °C.', '**Karar:** eşik aşılırsa alarm.'] },
      { formula: 'T (°C) = analogRead × (5 / 1023) × 100', where: '5/1023 V/basamak, LM35 için 100 °C/V.' },
      { p: 'Çözünürlük: bir ADC basamağı 4,89 mV = **0,49 °C**. Daha hassas ölçüm için iç referans (1,1 V) kullanılabilir: basamak 1,07 mV ≈ 0,11 °C olur.' },
      { h: 'Eşik ve histerezis' },
      { p: 'Sıcaklık tam eşikteyken alarm sürekli açılıp kapanabilir. Termostatlar iki eşik kullanır: ör. 40 °C’ta aç, 38 °C’ta kapat (histerezis).' },
      { fig: `<pre class="ls-code">if (sicaklik > 40) {
  digitalWrite(ALARM, HIGH);
} else {
  digitalWrite(ALARM, LOW);
}</pre>`, caption: 'Görevin çözümü bu bloğu loop() içine eklemek.' },
    ],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: TEMP_CODE }, -4, 0);
      const s = L.add('lm35', { temperature: 25 }, 7, -6);
      L.wire(L.T(s, '+Vs'), L.T(uno, '5V'), 'red');
      L.wire(L.T(s, 'GND'), L.T(uno, 'GND'), 'black');
      L.wire(L.T(s, 'Vout'), L.T(uno, 'A0'), 'green');
      const r = L.add('resistor', { resistance: 220 }, 7, 3);
      const led = L.add('led', { color: 'red' }, 11, 5, 1);
      L.wire(L.T(uno, '13'), L.T(r, 0), 'orange');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'orange');
      L.wire(L.T(led, 'Katot'), L.T(uno, 'GND'), 'black');
      return L.c;
    },
    setupText: 'LM35 → A0; alarm LED’i pin 13’te. Program sıcaklığı hesaplayıp seri porta yazıyor; **alarm kısmı eksik** — onu sen yazacaksın.',
    steps: [
      { kind: 'calc', text: '25 °C’ta `analogRead(A0)` yaklaşık kaç okur?', unit: '', answer: (0.25 / 5) * 1023, tol: 0.03, why: '0,25 V / 5 V × 1023 ≈ 51.' },
      { text: 'LM35’in sıcaklığını **30 °C** yap. Seri portta ~30 °C görünmeli.', check: (x) => { const t = lastNum(x, /Sicaklik: ([\d.]+)/); return t != null && Math.abs(t - 30) < 1; }, why: 'Ölçüm zinciri çalışıyor: 0,30 V → 61 → 29,8 °C (ADC basamağı yüzünden ~0,5 °C hata olabilir).' },
      { kind: 'calc', text: 'Bu devrenin sıcaklık çözünürlüğü kaç °C?', unit: '°C', answer: 500 / 1023, tol: 0.03, why: '4,89 mV / 10 mV/°C ≈ 0,49 °C.' },
      { text: 'Kodu düzenle: sıcaklık **40 °C’ı geçince** pin 13’teki LED yansın. Sonra sensörü **45 °C** yap.', hint: '`if (sicaklik > 40) digitalWrite(ALARM, HIGH); else digitalWrite(ALARM, LOW);`', check: (x) => first(x, 'lm35').props.temperature > 40 && lit(x, first(x, 'led')) && noError(x), why: 'Program ölçüme göre karar verdi: gömülü sistemlerin özü budur.' },
      { text: 'Sıcaklığı **35 °C**’a düşür: alarm sönsün.', check: (x) => first(x, 'lm35').props.temperature < 40 && !lit(x, first(x, 'led')) && /digitalWrite\s*\(\s*ALARM\s*,\s*HIGH/.test(codeOf(x)), why: 'Koşul artık sağlanmıyor; else kolu LED’i söndürdü.' },
    ],
    quiz: [
      { q: 'analogRead = 205, LM35. Sıcaklık?', options: ['10 °C', '~100 °C', '~20 °C', '205 °C'], answer: 1, explain: '205 × 5/1023 ≈ 1,0 V → 100 °C.' },
      { q: 'Termostatta histerezis neden kullanılır?', options: ['Daha soğuk olsun diye', 'Eşik civarında sürekli aç-kapa olmasın diye', 'Daha hızlı ölçmek için', 'Gerek yoktur'], answer: 1, explain: 'Açma ve kapama eşiklerini ayırır.' },
    ],
    summary: ['Ölçüm zinciri: büyüklük → sensör → ADC → yazılım → karar.', 'LM35: **T = okunan × 500 / 1023**.', 'Çözünürlük ADC basamağıyla sınırlıdır (~0,49 °C).', 'Eşikli kontrolde histerezis kullan.'],
  },

  // ------------------------------------------------------------------ 6.11
  {
    id: 'l6-debug',
    level: 6,
    title: '6.11 Hata ayıklama: kesme noktası ve adım adım',
    tagline: 'Programın içine bakmak',
    duration: '15 dk',
    parts: ['Arduino Uno'],
    goals: ['Kesme noktası (breakpoint) koymak', 'Programı satır satır yürütmek', 'Değişkenleri izleyerek hatayı bulmak'],
    theory: [
      { h: 'Hata ayıklayıcı (debugger)' },
      { p: 'Program beklendiği gibi çalışmadığında `Serial.print` ile değer yazdırmak bir yoldur. Daha güçlü yol **hata ayıklayıcı**dır: programı istediğin satırda durdurur, o andaki tüm değişkenleri gösterir ve satır satır ilerlemene izin verir.' },
      { table: { head: ['Komut', 'Kısayol', 'Ne yapar'], rows: [['Kesme noktası', 'satır numarasına tıkla', 'Program o satıra gelince durur'], ['Adım', 'F10', 'Bir sonraki satırı çalıştırıp durur'], ['Devam', 'F8', 'Bir sonraki kesme noktasına kadar çalışır'], ['Kesme noktalarını sil', '—', 'Tümünü kaldırır']] } },
      { h: 'Hata ayıklama yöntemi' },
      { steps: ['Hatayı tekrarlanabilir hâle getir.', 'Şüphelendiğin bölgeye kesme noktası koy.', 'Değişkenlerin **beklediğin** değerde olup olmadığını kontrol et.', 'Beklenmedik değerin ilk ortaya çıktığı satırı bul — hata oradadır.'] },
      { box: 'tip', text: 'Bu simülasyonda program durduğunda sağ panelde **🐞 Hata ayıklayıcı** açılır, çalışan satır düzenleyicide sarıyla vurgulanır.' },
    ],
    setup() {
      return preset('Potansiyometre');
    },
    setupText: 'Hazır proje: potansiyometreyi okuyup LED parlaklığını ayarlayan program.',
    steps: [
      { text: 'Kartı seç → **Kodu düzenle** → `loop` içinde `analogWrite` satırının numarasına tıklayıp **kesme noktası** koy ve kaydet.', check: (x) => boards(x).some((b) => b.props.breakpoints?.length > 0), why: 'Kırmızı nokta: program bu satıra her gelişinde duracak.' },
      { text: 'Programın durduğunu gör: sağ panelde **Hata ayıklayıcı** açılsın.', check: (x) => boards(x).some((b) => x.sim.states.get(b.id)?.rt?.paused), why: 'Simülasyon kesme noktasında dondu; `deger` ve `parlaklik` değişkenlerinin o anki değerlerini görebilirsin.' },
      { kind: 'observe', text: 'Değişkenler tablosunda `deger` ve `parlaklik`’a bak. `parlaklik` ≈ `deger` / 4 mü?', why: 'map(deger, 0, 1023, 0, 255) yaklaşık 4’e böler. Değerler beklentiyle uyuşuyorsa hata bu satırda değildir.' },
      { text: '**⤼ Adım (F10)** ile birkaç satır ilerle, sonra **Kesme noktalarını sil** ve **▶ Devam (F8)**.', check: (x) => boards(x).every((b) => !b.props.breakpoints?.length) && boards(x).some((b) => !x.sim.states.get(b.id)?.rt?.paused), why: 'Program normal akışına döndü. Profesyonel yazılımcılar zamanlarının büyük kısmını bu döngüde geçirir.' },
    ],
    quiz: [
      { q: 'Kesme noktası ne işe yarar?', options: ['Programı siler', 'Programı belirli satırda durdurur', 'Kartı sıfırlar', 'LED’i yakar'], answer: 1, explain: 'Satıra gelindiğinde yürütme durur ve durum incelenebilir.' },
      { q: '“Adım” komutu?', options: ['Programı bitirir', 'Bir satır çalıştırıp yeniden durur', 'Hızlandırır', 'Kodu kaydeder'], answer: 1, explain: 'Satır satır ilerlemeyi sağlar.' },
    ],
    summary: ['Kesme noktası programı istenen satırda durdurur.', 'Adım (F10) satır satır, Devam (F8) sonraki kesme noktasına kadar yürütür.', 'Hata, değerlerin beklentiden ilk saptığı yerdedir.'],
  },

  // ------------------------------------------------------------------ 6.12
  {
    id: 'l6-rpi',
    level: 6,
    title: '6.12 Raspberry Pi ile Python',
    tagline: 'Linux bilgisayarda GPIO',
    duration: '20 dk',
    parts: ['Raspberry Pi 4', 'Buton', 'LED'],
    goals: ['Mikrodenetleyici ile tek kartlı bilgisayar farkını anlamak', '`gpiozero` ile LED ve buton kullanmak', 'Olay tabanlı programlama (`when_pressed`) yazmak'],
    theory: [
      { h: 'Arduino mu, Raspberry Pi mi?' },
      { table: { head: ['', 'Arduino Uno', 'Raspberry Pi 4'], rows: [['Tür', 'Mikrodenetleyici', 'Tek kartlı bilgisayar (Linux)'], ['İşlemci', '16 MHz, 8 bit', '1,5 GHz, 64 bit, 4 çekirdek'], ['Dil', 'C/C++', 'Python (ve diğerleri)'], ['GPIO gerilimi', '5 V', '**3,3 V** (5 V vermek pini bozar!)'], ['Analog giriş', 'Var (ADC)', 'Yok (harici ADC gerekir)'], ['Güçlü yanı', 'Gerçek zamanlı, düşük güç', 'Ağ, ekran, kamera, yapay zekâ']] } },
      { h: 'gpiozero' },
      { p: '`gpiozero` kütüphanesi donanımı nesnelerle temsil eder: `LED(17)`, `Button(2)`. Button varsayılan olarak dahili **pull-up** kullanır.' },
      { fig: `<pre class="ls-code">from gpiozero import LED, Button
from signal import pause

led = LED(17)
buton = Button(2)

buton.when_pressed = led.on
buton.when_released = led.off
pause()</pre>`, caption: 'Olay tabanlı: döngü yok, buton olayları fonksiyonları çağırır.' },
      { box: 'warn', text: 'Raspberry Pi pinleri 3,3 V’tur ve korumasızdır. 5 V’luk bir sensör çıkışını doğrudan bağlama; gerilim bölücü (Ders 2.4) ya da seviye dönüştürücü kullan.' },
    ],
    setup() {
      return preset('Pi buton (gpiozero)');
    },
    setupText: 'Hazır proje: buton GPIO2–GND, LED GPIO17’de. Program `while True` döngüsüyle butonu yokluyor.',
    steps: [
      { text: 'Butona basılı tut: LED yansın.', check: (x) => lit(x, first(x, 'led')), why: 'Döngü `buton.is_pressed` değerini her 20 ms’de kontrol edip LED’i yakıyor.' },
      { text: 'Kodu **olay tabanlı** yap: `while` döngüsü yerine `buton.when_pressed = led.on` ve `buton.when_released = led.off` kullan, sonuna `pause()` ekle. Program hatasız çalışsın.', hint: 'Teori sekmesindeki örnek kodu kullanabilirsin. `from signal import pause` satırını unutma.', check: (x) => /when_pressed/.test(codeOf(x)) && noError(x), why: 'Artık işlemci boşuna döngü çevirmiyor; işletim sistemi olay gelince fonksiyonu çağırıyor.' },
      { text: 'Yeni kodla butona bas: LED yansın.', check: (x) => /when_pressed/.test(codeOf(x)) && lit(x, first(x, 'led')), why: 'Olay tabanlı programlama: masaüstü arayüzler ve web sunucuları da bu modelle çalışır.' },
      { kind: 'predict', text: 'Raspberry Pi’nin bir GPIO pinine 5 V verirsek?', options: ['Sorun olmaz', 'Pin (ve işlemci) zarar görebilir', 'Pin daha hızlı çalışır'], answer: 1, why: 'Pi’nin GPIO’ları 3,3 V toleranslıdır; 5 V koruma diyotlarını aşar.' },
    ],
    quiz: [
      { q: 'Raspberry Pi GPIO gerilimi?', options: ['5 V', '3,3 V', '12 V', '1,8 V'], answer: 1, explain: 'Pi pinleri 3,3 V mantık seviyesindedir.' },
      { q: 'Raspberry Pi’de potansiyometre okumak için?', options: ['analogRead', 'Harici ADC (ör. MCP3008)', 'Doğrudan GPIO', 'Okunamaz'], answer: 1, explain: 'Pi’de dahili ADC yoktur.' },
      { q: '`when_pressed` ne tür programlamadır?', options: ['Yoklama', 'Olay tabanlı', 'Kesme yok', 'Assembly'], answer: 1, explain: 'Olay gelince bağlanan fonksiyon çağrılır.' },
    ],
    summary: ['Raspberry Pi tam bir Linux bilgisayardır; Arduino gerçek zamanlı mikrodenetleyicidir.', 'Pi GPIO = **3,3 V**, analog giriş yok.', '`gpiozero` ile LED(17), Button(2).', 'Olay tabanlı kod: `when_pressed`, `when_released`, `pause()`.'],
    further: 'Tebrikler, 6 seviyenin tamamını bitirdin! Şimdi **Projeler** sekmesindeki hazır projeleri inceleyip kendi projeni tasarlayabilirsin.',
  },
];

void I;
void sym;
void sketch;
void plot;
