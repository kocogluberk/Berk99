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

// ---------------------------------------------------------------- konu anlatımı: sabitler ve şekil yardımcıları
// Örneklerdeki sayılar bu sabitlerden üretilir (elle yazılmaz).
const fmt = (v, d = 2) => v.toFixed(d).replace('.', ',');
const VCC = 5; // V: Uno ve 74HC beslemesi
const V_IH = 0.7 * VCC; // CMOS HIGH eşiği (simülatör de bunu kullanır)
const V_IL = 0.3 * VCC; // CMOS LOW eşiği
const R_PULL = 10000; // Ω: derslerdeki harici çekme direnci
const HC_ROUT = 40; // Ω: simülatörde 74HC çıkış direnci
const UNO_ROUT = 25; // Ω: simülatörde Uno pin çıkış direnci
const UNO_PULLUP = 35000; // Ω: simülatörde dahili pull-up
const ADC_MAX = 1023;
const VF = { red: 1.9, green: 2.2, blue: 3.0 }; // V: 20 mA'deki anma ileri gerilimi
const ledMa = (v, vf, r) => ((v - vf) / r) * 1000;
const adcOf = (v, ref = VCC, max = ADC_MAX) => Math.round((v / ref) * max);
const mapInt = (x, a, b, c, d) => Math.trunc(((x - a) * (d - c)) / (b - a) + c);
/** Dijital iz: bit dizisini basamaklı çizgiye çevirir (y: izin taban yüksekliği). */
const stepPts = (bits, y = 0, dt = 1) => bits.flatMap((b, i) => [[i * dt, y + b * 0.8], [(i + 1) * dt, y + b * 0.8]]);
const ARROWS = '<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="sk-ah"/></marker></defs>';

/** DIP entegre bacak şeması: names[0] = pin 1 (sol üst), saat yönünün tersine numaralanır. */
function dipFig(names, chip) {
  const half = names.length / 2;
  const pitch = 19;
  const top = 26;
  const bx = 135;
  const bw = 110;
  let s = `<rect class="sk-s" x="${bx}" y="${top - 12}" width="${bw}" height="${half * pitch + 6}" rx="5"/>`;
  s += `<path class="sk-s" d="M${bx + bw / 2 - 8} ${top - 12} a8 8 0 0 0 16 0"/>`;
  s += sym.text(bx + bw / 2, top + (half * pitch) / 2, chip);
  for (let i = 0; i < half; i++) {
    const y = top + i * pitch;
    s += sym.wire([[bx - 14, y], [bx, y]]) + sym.text(bx + 6, y + 4, String(i + 1), 'sk-t', 'start') + sym.text(bx - 18, y + 4, names[i], 'sk-t', 'end');
    s += sym.wire([[bx + bw, y], [bx + bw + 14, y]]) + sym.text(bx + bw - 6, y + 4, String(names.length - i), 'sk-t', 'end') + sym.text(bx + bw + 18, y + 4, names[names.length - 1 - i], 'sk-t', 'start');
  }
  return sketch(s, 380, top + half * pitch + 4);
}

// ---- 6.1
const GATES = { AND: (a, b) => a & b, OR: (a, b) => a | b, NAND: (a, b) => 1 - (a & b), XOR: (a, b) => a ^ b };
const AB = [[0, 0], [0, 1], [1, 0], [1, 1]];
const NAND_AND = AB.map(([a, b]) => GATES.NAND(GATES.NAND(a, b), GATES.NAND(a, b)));
const I_PD_MA = (VCC / R_PULL) * 1000;
const P_PD_MW = VCC * I_PD_MA;
const R_LED_61 = 330;
const I_LED_61 = ledMa(VCC, VF.green, R_LED_61 + HC_ROUT);

function bandFig() {
  const y = (v) => 20 + (VCC - v) * 24;
  const band = (v0, v1, color, label) => `<rect x="130" y="${y(v1)}" width="110" height="${(v1 - v0) * 24}" style="fill:${color};fill-opacity:.22;stroke:${color}"/>${sym.text(250, (y(v0) + y(v1)) / 2 + 4, label, 'sk-t', 'start')}`;
  let s = band(V_IH, VCC, '#22c55e', '1 (HIGH)') + band(V_IL, V_IH, '#f59e0b', 'belirsiz') + band(0, V_IL, '#38bdf8', '0 (LOW)');
  for (const v of [0, V_IL, V_IH, VCC]) s += sym.wire([[122, y(v)], [130, y(v)]]) + sym.text(116, y(v) + 4, `${fmt(v, 1)} V`, 'sk-t', 'end');
  return sketch(s, 380, 160);
}

function gateFig() {
  const inp = (x, y) => sym.wire([[x - 13, y + 8], [x + 2, y + 8]]) + sym.wire([[x - 13, y + 22], [x + 2, y + 22]]);
  const and = (x, y) => `<path class="sk-s" d="M${x} ${y} h14 a15 15 0 0 1 0 30 h-14 z"/>`;
  const or = (x, y) => `<path class="sk-s" d="M${x} ${y} q8 15 0 30 q22 0 32 -15 q-10 -15 -32 -15 z"/>`;
  const bub = (x, y) => `<circle class="sk-s" cx="${x}" cy="${y}" r="3.5"/>`;
  const y = 22;
  let s = '';
  s += inp(22, y) + and(22, y) + sym.wire([[51, y + 15], [64, y + 15]]) + sym.text(36, 74, 'AND');
  s += inp(98, y) + or(98, y) + sym.wire([[130, y + 15], [142, y + 15]]) + sym.text(112, 74, 'OR');
  s += sym.wire([[162, y + 15], [174, y + 15]]) + `<path class="sk-s" d="M174 ${y} v30 l26 -15 z"/>` + bub(204, y + 15) + sym.wire([[208, y + 15], [220, y + 15]]) + sym.text(190, 74, 'NOT');
  s += inp(250, y) + and(250, y) + bub(283, y + 15) + sym.wire([[287, y + 15], [298, y + 15]]) + sym.text(266, 74, 'NAND');
  s += inp(326, y) + or(326, y) + `<path class="sk-s" d="M320 ${y} q8 15 0 30"/>` + sym.wire([[358, y + 15], [370, y + 15]]) + sym.text(342, 74, 'XOR');
  return sketch(s, 380, 86);
}

const TH_KAPILAR = [
  { h: 'Neden önemli?' },
  { p: 'Bir asansör düşün. Motor yalnızca **kapı kapalıysa VE** bir kat düğmesine basıldıysa çalışmalı. Çamaşır makinesi kapağı açıkken dönmez, mikrodalga kapak açılınca durur. Bunların hepsi “şu **ve** şu doğruysa”, “şu **ya da** şu olduysa” biçiminde kararlardır. Bu kararları veren en küçük devre parçalarına **mantık kapısı** denir. Telefonundaki işlemci, milyarlarca kapının bir araya gelmiş hâlidir.' },
  { h: 'Analogdan dijitale' },
  { p: `Dijital devreler gerilimin tam değeriyle değil, hangi **aralıkta** olduğuyla ilgilenir. 5 V’luk bir CMOS devresinde yaklaşık ${fmt(V_IH, 1)} V üstü **1 (HIGH)**, ${fmt(V_IL, 1)} V altı **0 (LOW)** sayılır; arada kalan bölge belirsizdir. Bu sayede küçük gürültüler sonucu etkilemez: 4,6 V da 5 V da aynı “1”dir.` },
  { fig: bandFig(), caption: `5 V beslemede CMOS giriş aralıkları: eşikler beslemenin %70’i (${fmt(V_IH, 1)} V) ve %30’u (${fmt(V_IL, 1)} V).` },
  { p: 'Neden böyle? Analog bir sinyal her kopyalanışında biraz bozulur. Dijitalde ise her kapı, girişindeki “aşağı yukarı 5 V”u alır ve çıkışına tertemiz bir 5 V verir. Bilgi kapıdan kapıya geçerken tazelenir. Tek bir 0 ya da 1’e **bit** denir.' },
  { h: 'Temel kapılar' },
  { fig: gateFig(), caption: 'Kapı sembolleri. Küçük yuvarlak “tersini al” demektir: NAND, sonunda NOT olan bir AND’dir.' },
  { table: { head: ['A', 'B', 'AND', 'OR', 'NAND', 'XOR'], rows: AB.map(([a, b]) => [a, b, GATES.AND(a, b), GATES.OR(a, b), GATES.NAND(a, b), GATES.XOR(a, b)].map(String)) } },
  { list: ['**AND (VE):** ikisi de 1 ise 1. Seri bağlı iki anahtar gibi.', '**OR (VEYA):** en az biri 1 ise 1. Paralel anahtarlar gibi.', '**NOT (DEĞİL):** girişin tersi.', '**NAND:** AND’in tersi. Tüm diğer kapılar yalnızca NAND ile kurulabilir (evrensel kapı).', '**XOR (özel VEYA):** girişler farklıysa 1. Toplama devrelerinin temeli.'] },
  { p: 'Bir kapının her giriş kombinasyonu için ne verdiğini gösteren tabloya **doğruluk tablosu** denir. n girişli bir kapıda 2ⁿ satır olur, çünkü her giriş iki değer alabilir.' },
  { box: 'note', title: 'Anahtar benzetmesi nerede bozulur?', text: 'Seri anahtarlarda lambayı yakan akım anahtarların içinden geçer. Kapıda öyle değildir: girişler neredeyse hiç akım çekmez, yalnızca gerilime bakar. Çıkıştaki akımı kapı kendi besleme bacağından (VCC) alır. Bu yüzden entegrenin VCC ve GND bacakları bağlı değilse hiçbir kapı çalışmaz.' },
  { h: 'Boşta giriş tehlikesi' },
  { p: 'CMOS girişleri neredeyse hiç akım çekmez; hiçbir yere bağlı olmayan bir giriş anten gibi çevredeki gürültüyü toplar ve rastgele 0/1 okunur. Bu yüzden anahtarlı girişlere **aşağı çekme (pull-down)** ya da **yukarı çekme (pull-up)** direnci (ör. 10 kΩ) konur. Direnç, anahtar açıkken girişi zayıfça bir seviyeye bağlar; anahtar kapanınca güçlü bağlantı kazanır.' },
  { fig: sketch(`${sym.text(30, 40, '+5 V', 'sk-t', 'start')}${sym.wire([[60, 36], [100, 36]])}${sym.switch(125, 36, 'A')}${sym.wire([[150, 36], [200, 36], [200, 60]])}${sym.resistor(200, 85, '10 kΩ', true)}${sym.wire([[200, 110], [200, 125]])}${sym.ground(200, 125)}${sym.dot(200, 36)}${sym.wire([[200, 36], [290, 36]])}${sym.text(300, 40, '→ kapı girişi', 'sk-t', 'start')}`, 380, 150), caption: 'Anahtar açıkken 10 kΩ girişi 0’a çeker; kapanınca giriş 1 olur.' },
  { h: '74HC08 entegresi' },
  { box: 'note', text: '74HC08 içinde 4 adet 2 girişli AND kapısı vardır. Pin 14 = VCC, pin 7 = GND. Kullanılmayan girişler GND’ye bağlanmalıdır.' },
  { fig: dipFig(['1A', '1B', '1Y', '2A', '2B', '2Y', 'GND', '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'], '74HC08'), caption: 'Bacak şeması (üstten bakış, çentik yukarıda). Her kapının iki girişi (A, B) ve bir çıkışı (Y) var. Uygulamada yalnız 1. kapıyı kullanacaksın.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: yalnızca NAND ile AND yapmak', q: 'Elinde yalnız NAND kapıları var. Bir NAND’in çıkışını ikinci bir NAND’in iki girişine birden bağlarsan ortaya çıkan devre hangi kapı gibi davranır?', given: ['1. kapı: X = NAND(A, B)', '2. kapı: Y = NAND(X, X)'], steps: ['İki girişi birleştirilmiş NAND bir NOT’tur: NAND(X, X), X = 0 iken 1, X = 1 iken 0 verir.', `X sütununu yaz (NAND): A,B = 00, 01, 10, 11 için X = ${AB.map(([a, b]) => GATES.NAND(a, b)).join(', ')}.`, `Y = X’in tersi: ${NAND_AND.join(', ')}.`, `Bunu AND sütunuyla karşılaştır: ${AB.map(([a, b]) => GATES.AND(a, b)).join(', ')}. Aynı.`], result: 'İki NAND art arda bir AND eder. “NAND evrenseldir” sözünün en basit kanıtı budur.', verify: [NAND_AND.filter((y, i) => y === GATES.AND(...AB[i])).length, 4, 0] } },
  { example: { title: 'Örnek 2: aşağı çekme direncinden geçen akım', q: `Uygulama devresinde A anahtarı kapalıyken ${R_PULL / 1000} kΩ’luk aşağı çekme direncinden ne kadar akım akar, direnç kaç mW harcar? Anahtar açıkken girişte kaç volt olur?`, given: [`V = ${VCC} V`, `R = ${R_PULL / 1000} kΩ`], steps: [`Anahtar kapalı: direncin üst ucu ${VCC} V, alt ucu 0 V. Ohm yasası: I = V / R = ${VCC} / ${R_PULL} A = ${fmt(I_PD_MA, 1)} mA.`, `Güç: P = V · I = ${VCC} V · ${fmt(I_PD_MA, 1)} mA = ${fmt(P_PD_MW, 1)} mW. Çeyrek watt’lık direnç için çok küçük.`, 'Anahtar açık: girişe akım akmadığı için dirençten de akım geçmez; üzerinde gerilim düşmez. Giriş 0 V’ta kalır.'], result: `Kapalıyken ${fmt(I_PD_MA, 1)} mA ve ${fmt(P_PD_MW, 1)} mW; açıkken giriş tam 0 V (kesin LOW).`, verify: [I_PD_MA, 0.5, 0.001] } },
  { example: { title: 'Örnek 3: kapı çıkışı LED’i ne kadar akımla sürer?', q: `Uygulamada 1Y çıkışı ${R_LED_61} Ω üzerinden yeşil LED’e bağlı. Çıkış HIGH iken LED akımı yaklaşık kaç mA olur?`, given: [`VCC = ${VCC} V`, `R = ${R_LED_61} Ω`, `Yeşil LED ileri gerilimi ≈ ${fmt(VF.green, 1)} V`, `Simülatörde 74HC çıkış direnci: ${HC_ROUT} Ω`], steps: [`Kapı çıkışı ideal bir 5 V değildir; içinde yaklaşık ${HC_ROUT} Ω’luk bir direnç varmış gibi davranır. Toplam seri direnç: ${R_LED_61} + ${HC_ROUT} = ${R_LED_61 + HC_ROUT} Ω.`, `Dirençlere kalan gerilim: ${VCC} − ${fmt(VF.green, 1)} = ${fmt(VCC - VF.green, 1)} V.`, `I = ${fmt(VCC - VF.green, 1)} V / ${R_LED_61 + HC_ROUT} Ω ≈ ${fmt(I_LED_61, 1)} mA.`], result: `LED akımı ≈ ${fmt(I_LED_61, 1)} mA. Simülatörde ≈ 7,7 mA ölçersin; fark, LED’in düşük akımda anma değerinden biraz az gerilim düşürmesinden gelir.`, verify: [I_LED_61, 7.7, 0.03] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**Kullanılmayan girişleri boşta bırakmak.** Aynı entegredeki kullanmadığın kapıların girişleri de GND’ye bağlanmalı; yoksa kapı kendi kendine açılıp kapanır ve boşuna akım çeker. **VCC ve GND’yi unutmak** da çok yaygındır: şemalarda besleme bacakları çoğu zaman çizilmez ama mutlaka bağlanır.' },
  { box: 'mistake', text: '**LED’i kapı çıkışına dirençsiz bağlamak.** Akımı yalnız çıkışın küçük iç direnci sınırlar; LED ve entegre zorlanır, çıkış gerilimi de düşer ve başka bir kapı onu artık HIGH saymayabilir.' },
  { box: 'warn', title: 'Simülatör ile gerçek entegrenin farkı', text: `Simülatörde eşikler tam ${fmt(V_IH, 1)} V ve ${fmt(V_IL, 1)} V’tur; gerçek 74HC’de parçadan parçaya ve sıcaklıkla biraz değişir. Simülatör boşta kalan girişi 0 sayar ve uyarı gösterir; gerçek devrede aynı giriş rastgele değişir. Kapının girişten çıkışa gecikmesi (gerçekte yaklaşık 10 ns) modellenmez.` },
  { recap: ['Dijitalde gerilim aralıkları 0 ya da 1 olarak yorumlanır; aradaki bölge belirsizdir.', 'AND: hepsi 1 ise 1. OR: en az biri 1 ise 1. NOT: tersi. XOR: farklıysa 1.', 'NAND evrenseldir: her kapı yalnız NAND’lerle kurulabilir.', 'n girişli kapının doğruluk tablosunda 2ⁿ satır vardır.', 'Giriş boşta bırakılmaz: pull-up ya da pull-down direnci tanımlı bir seviye verir.', 'Kapı, çıkış akımını VCC bacağından alır; besleme bağlı değilse çalışmaz.'] },
  { check: [
    { q: 'Bir girişte 2,5 V ölçtün (5 V CMOS). Bu 0 mı, 1 mi?', a: `İkisi de değil: ${fmt(V_IL, 1)} V ile ${fmt(V_IH, 1)} V arası belirsiz bölgedir. Böyle bir gerilim genellikle bir bağlantı hatasına işaret eder.` },
    { q: 'OR kapısının çıkışı yalnızca hangi giriş kombinasyonunda 0 olur?', a: 'A = 0 ve B = 0 iken. OR “en az biri 1” dediği için tek 0 satırı budur.' },
    { q: '10 kΩ yerine 100 Ω’luk bir aşağı çekme direnci kullansan ne değişir?', a: 'Mantık yine çalışır ama anahtar kapalıyken 5 V / 100 Ω = 50 mA boşa akar. Çekme direnci, akımı küçük tutacak kadar büyük seçilir.' },
    { q: 'XOR’un iki girişine aynı sinyali bağlarsan çıkış ne olur?', a: 'Hep 0. Girişler hiçbir zaman farklı olamaz, XOR ise yalnız farklıyken 1 verir.' },
    { q: 'Entegrenin GND bacağını bağlamayı unuttun. Ne beklersin?', a: 'Kapı çalışmaz: çıkış akımını besleme bacaklarından alır, devre tamamlanmadan hiçbir çıkış süremez.' },
  ] },
];

// ---- 6.2
const FF_EDGES = [1, 3, 5, 7];
const FF_D = [[0, 0], [1.5, 1], [3.6, 0], [4.2, 1], [4.8, 0], [6.5, 1]]; // [zaman, yeni D]
const dAt = (t) => FF_D.filter(([t0]) => t0 <= t).at(-1)[1];
const FF_Q = FF_EDGES.map(dAt);
const DIV_F = 8000;
const DIV_N = 5;
const DIV_OUT = DIV_F / 2 ** DIV_N;
const R_LED_62 = 330;
const I_LED_62 = ledMa(VCC, VF.red, R_LED_62 + HC_ROUT);
const V_Q_62 = VCC - (I_LED_62 / 1000) * HC_ROUT;
const TOG_CLK = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1];
const TOG_Q1 = TOG_CLK.map((_, i) => Math.floor((i + 1) / 2) % 2);
const TOG_Q2 = TOG_CLK.map((_, i) => Math.floor((i + 1) / 4) % 2);

const TH_FLIPFLOP = [
  { h: 'Neden önemli?' },
  { p: 'Bir kapı zili düğmesi ile bir oda lambası anahtarını karşılaştır. Zil, yalnız basılı tuttuğun sürece çalar; elini çekince susar. Lamba anahtarı ise son konumunu **hatırlar**. Kapılar zil gibidir: hafızaları yoktur. Bir sayıyı saklamak, kaça kadar saydığını bilmek ya da “bas-yak, bas-söndür” yapmak için hatırlayan bir devre gerekir. Bu devrenin adı **flip-flop**tur ve tam 1 bit saklar.' },
  { h: 'Belleği olan devre' },
  { p: 'Kapıların çıkışı yalnızca **o anki** girişlere bağlıdır (kombinasyonel). **Flip-flop** ise geçmişi hatırlar: çıkışı, son **saat (clock)** kenarındaki girişe bağlıdır. Böyle devrelere **ardışıl** (sıralı) devre denir. Bilgisayar belleklerinin, sayıcıların ve yazmaçların temel taşıdır.' },
  { h: 'D flip-flop' },
  { p: 'CLK girişi 0’dan 1’e geçtiği anda (**yükselen kenar**) **D** girişindeki değer **Q** çıkışına kopyalanır ve bir sonraki yükselen kenara kadar saklanır; D bu arada değişse bile. **Q̅**, Q’nun tersidir.' },
  { fig: plot({ series: [{ pts: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 0], [3, 0], [3, 1], [4, 1], [4, 0], [5, 0], [5, 1], [6, 1], [6, 0], [7, 0]].map(([t, v]) => [t, v + 4]), label: 'CLK' }, { pts: [[0, 0], [0.5, 0], [0.5, 1], [2.6, 1], [2.6, 0], [7, 0]].map(([t, v]) => [t, v + 2]), label: 'D', color: '#f59e0b' }, { pts: [[0, 0], [1, 0], [1, 1], [3, 1], [3, 0], [7, 0]], label: 'Q', color: '#22c55e' }], x0: 0, x1: 7, y0: -0.3, y1: 5.5, xlabel: 'Zaman', ylabel: '', ticksY: [] }), caption: 'Q yalnızca CLK’nin yükselen kenarlarında değişir ve o andaki D’yi alır.' },
  { box: 'tip', title: 'Fotoğraf makinesi benzetmesi', text: 'D sahne, CLK deklanşör, Q çekilen fotoğraftır. Deklanşöre bastığın anda sahne neyse fotoğraf odur; sahne sonra değişse de fotoğraf değişmez. Benzetmenin bozulduğu yer: gerçek flip-flop, kenardan birkaç nanosaniye önce ve sonra D’nin sabit durmasını ister (kurulum ve tutma süresi). Tam kenar anında değişen D yanlış yakalanabilir.' },
  { p: 'Neden kenar da seviye değil? CLK 1 olduğu sürece D’yi geçiren bir devre, o süre boyunca gürültüyü de geçirirdi. Kenar tetikleme, “veriyi şu anda al” demenin en keskin yoludur: bütün flip-flop’lar aynı anda örnek alır ve dijital sistem adım adım ilerler.' },
  { h: '74HC74 entegresi' },
  { box: 'note', text: '74HC74 iki D flip-flop içerir. **CLR̅** ve **PRE̅** aktif düşüktür: 0 olunca Q’yu zorla 0 ya da 1 yapar; kullanılmıyorsa VCC’ye bağlanır. Üstteki çizgi “aktif düşük” demektir: giriş 0 iken iş görür.' },
  { table: { head: ['PRE̅', 'CLR̅', 'CLK', 'D', 'Q (yeni)'], rows: [['1', '0', 'fark etmez', 'fark etmez', '0 (zorla sıfırla)'], ['0', '1', 'fark etmez', 'fark etmez', '1 (zorla kur)'], ['1', '1', 'yükselen kenar', '0', '0'], ['1', '1', 'yükselen kenar', '1', '1'], ['1', '1', 'kenar yok', 'fark etmez', 'eski değer (hatırla)']] } },
  { fig: dipFig(['1CLR̅', '1D', '1CLK', '1PRE̅', '1Q', '1Q̅', 'GND', '2Q̅', '2Q', '2PRE̅', '2CLK', '2D', '2CLR̅', 'VCC'], '74HC74'), caption: 'Bacak şeması (üstten bakış). Uygulamada 1. flip-flop kullanılıyor: pin 2 = D, pin 3 = CLK, pin 5 = Q.' },
  { h: 'Frekans bölücü (toggle)' },
  { p: 'Q̅ çıkışı D girişine bağlanırsa her saat kenarında Q tersine döner. Çıkış frekansı saatin **yarısı** olur. Art arda n flip-flop 2ⁿ’e böler: dijital saatler 32 768 Hz’lik kristali 15 flip-flop ile 1 Hz’e böler.' },
  { fig: plot({ series: [{ pts: stepPts(TOG_CLK, 2.4), label: 'CLK' }, { pts: stepPts(TOG_Q1, 1.2), label: 'Q1 (÷2)', color: '#22c55e' }, { pts: stepPts(TOG_Q2, 0), label: 'Q2 (÷4)', color: '#f59e0b' }], x0: 0, x1: 16, y0: -0.3, y1: 3.9, xlabel: 'Zaman', ylabel: '', ticksY: [] }), caption: 'İki flip-flop art arda: Q1 saatin her yükselen kenarında, Q2 ise Q1’in her tam turunda bir kez döner. Frekans önce yarıya, sonra dörtte bire iner.' },
  { formula: 'f_çıkış = f_saat / 2ⁿ', where: 'n: art arda bağlı toggle flip-flop sayısı. n flip-flop aynı zamanda 2ⁿ farklı durumu (n biti) saklar.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: zaman çizelgesinden Q’yu bulmak', q: `Yükselen saat kenarları t = ${FF_EDGES.join(', ')} anlarında geliyor. D başta 0; t = 1,5’te 1, 3,6’da 0, 4,2’de 1, 4,8’de 0 ve 6,5’te 1 oluyor. Her kenardan sonra Q nedir?`, steps: [`t = ${FF_EDGES[0]}: D henüz ${dAt(FF_EDGES[0])} → Q = ${FF_Q[0]}.`, `t = ${FF_EDGES[1]}: D ${dAt(FF_EDGES[1])} olmuş (1,5’te değişti) → Q = ${FF_Q[1]}. Q, D’nin değiştiği anda değil, 1,5 birim sonra gelen kenarda değişti.`, `t = ${FF_EDGES[2]}: D, 4,2 ile 4,8 arasında kısa bir süre 1 oldu ama kenar anında ${dAt(FF_EDGES[2])} → Q = ${FF_Q[2]}. O kısa darbe hiç görülmedi.`, `t = ${FF_EDGES[3]}: D = ${dAt(FF_EDGES[3])} → Q = ${FF_Q[3]}.`], result: `Q sırasıyla ${FF_Q.join(', ')} olur. İki kenar arasında D’de olup biten her şey kaybolur.`, verify: [parseInt(FF_Q.join(''), 2), 5, 0] } },
  { example: { title: 'Örnek 2: frekans bölücü zinciri', q: `${DIV_F / 1000} kHz’lik bir saat sinyali art arda ${DIV_N} toggle flip-flop’tan geçiyor. Son çıkışın frekansı ve periyodu nedir?`, given: [`f_saat = ${DIV_F} Hz`, `n = ${DIV_N}`], steps: [`Her flip-flop frekansı ikiye böler: toplam bölme 2^${DIV_N} = ${2 ** DIV_N}.`, `f_çıkış = ${DIV_F} / ${2 ** DIV_N} = ${DIV_OUT} Hz.`, `Periyot: T = 1 / ${DIV_OUT} s = ${1000 / DIV_OUT} ms.`], result: `Çıkış ${DIV_OUT} Hz, periyodu ${1000 / DIV_OUT} ms. Aynı mantıkla 32 768 Hz / 2^15 = ${32768 / 2 ** 15} Hz elde edilir.`, verify: [DIV_OUT, 250, 0] } },
  { example: { title: 'Örnek 3: Q çıkışı LED’i sürerken', q: `Uygulamada 1Q, ${R_LED_62} Ω üzerinden kırmızı LED’e bağlı. Q = 1 iken LED akımı ve Q bacağındaki gerilim ne olur? Bu gerilim başka bir kapı için hâlâ HIGH mı?`, given: [`VCC = ${VCC} V`, `Kırmızı LED ≈ ${fmt(VF.red, 1)} V`, `Çıkış direnci ≈ ${HC_ROUT} Ω (simülatör)`], steps: [`Toplam direnç: ${R_LED_62} + ${HC_ROUT} = ${R_LED_62 + HC_ROUT} Ω.`, `I = (${VCC} − ${fmt(VF.red, 1)}) / ${R_LED_62 + HC_ROUT} ≈ ${fmt(I_LED_62, 1)} mA.`, `Çıkışın iç direncinde düşen gerilim: ${fmt(I_LED_62, 1)} mA · ${HC_ROUT} Ω ≈ ${fmt((I_LED_62 * HC_ROUT) / 1000)} V. Q bacağı: ${VCC} − ${fmt((I_LED_62 * HC_ROUT) / 1000)} ≈ ${fmt(V_Q_62)} V.`, `HIGH eşiği ${fmt(V_IH, 1)} V: ${fmt(V_Q_62)} V bunun rahatça üstünde.`], result: `LED ≈ ${fmt(I_LED_62, 1)} mA çeker, Q ≈ ${fmt(V_Q_62)} V’ta kalır ve hâlâ geçerli bir 1’dir. Seri direnç hem LED’i hem mantık seviyesini korur.`, verify: [V_Q_62, 4.66, 0.01] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**“D’yi değiştirdim, Q neden değişmedi?”** Çünkü saat kenarı gelmedi. D flip-flop’ta D yalnızca aday değerdir; karar anı CLK’nin yükselen kenarıdır. Uygulamanın ilk adımı tam olarak bunu gösterir.' },
  { box: 'mistake', text: '**CLR̅ ve PRE̅ bacaklarını boşta bırakmak.** Gerçek entegrede boştaki bu girişler gürültüyle 0’a düşüp Q’yu habersiz sıfırlar. Simülatör boşta bırakılan CLR̅ ve PRE̅’yi 1 sayar; bu kolaylığa güvenme, VCC’ye bağla.' },
  { box: 'warn', title: 'Simülatörde modellenmeyenler', text: 'Gerçek bir butonun kontakları basılırken birkaç milisaniye zıplar ve tek basış saate birkaç kenar gönderebilir; simülatördeki buton zıplamaz, her basış tek kenardır. Kurulum ve tutma süreleri ile çıkış gecikmesi de modellenmez: kenar anında D ne ise Q hemen o olur.' },
  { recap: ['Kapılar yalnız şimdiye bakar; flip-flop son saat kenarındaki değeri hatırlar (1 bit bellek).', 'D flip-flop, CLK’nin yükselen kenarında D’yi Q’ya kopyalar; kenarlar arasında D’deki değişiklikler görülmez.', 'CLR̅ ve PRE̅ aktif düşüktür, saatten bağımsız çalışır; kullanılmıyorsa VCC’ye bağlanır.', 'Q̅ → D bağlantısı her kenarda Q’yu ters çevirir: frekans yarıya iner.', 'n flip-flop art arda 2ⁿ’e böler ve n bit saklar.'] },
  { check: [
    { q: 'CLK sürekli 1’de duruyor, D’yi 0’dan 1’e çıkardın. Q değişir mi?', a: 'Hayır. Seviye değil kenar önemlidir; CLK’de 0’dan 1’e yeni bir geçiş olmadıkça Q eski değerini korur.' },
    { q: '0’dan 255’e kadar bir sayıyı saklamak için kaç flip-flop gerekir?', a: '8 tane: 2⁸ = 256 farklı durum eder. Her flip-flop bir bit tutar.' },
    { q: 'Toggle bağlı bir flip-flop’a 50 Hz saat verirsen Q’ya bağlı LED saniyede kaç kez yanar?', a: '25 kez. Çıkış frekansı saatin yarısıdır: 50 / 2 = 25 Hz.' },
    { q: 'PRE̅ = 1, CLR̅ = 0 iken saat kenarı geldi ve D = 1. Q ne olur?', a: '0. CLR̅ aktifken Q zorla sıfırdır; asenkron girişler saatten ve D’den önceliklidir.' },
    { q: 'Flip-flop’un beslemesini kesip geri verirsen sakladığı bit ne olur?', a: 'Kaybolur. Flip-flop yalnız besleme varken hatırlar; RAM’in elektrik kesilince silinmesinin nedeni budur.' },
  ] },
];

// ---- 6.3
const LN2 = Math.LN2;
const A_R1 = 1000;
const A_R2 = 22000;
const A_C = 10e-6;
const A_TH = Math.round(LN2 * (A_R1 + A_R2) * A_C * 1000); // ms
const A_TL = Math.round(LN2 * A_R2 * A_C * 1000); // ms
const A_DUTY = (A_TH / (A_TH + A_TL)) * 100;
const E_R1 = 2200;
const E_R2 = 10000;
const E_C = 22e-6;
const E_F = 1.44 / ((E_R1 + 2 * E_R2) * E_C);
const E_TUR = 10 / E_F;
const CD_ROUT = 250; // Ω: simülatörde CD4017 çıkış direnci
const I_BAR = ledMa(VCC, VF.red, CD_ROUT);
const CNT_CLK = [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1];
const cntQ = (k) => CNT_CLK.map((_, i) => (Math.floor((i + 1) / 2) % 4 === k ? 1 : 0));

const TH_SAYICI = [
  { h: 'Neden önemli?' },
  { p: 'Bir dükkân vitrinindeki yürüyen ışığı, yaya geçidindeki geri sayımı ya da çamaşır makinesinin “yıkama, durulama, sıkma” sırasını düşün. Hepsinde bir devre **kaçıncı adımda olduğunu** bilir ve her saat vuruşunda bir sonrakine geçer. Bunu yapan devreye **sayıcı** denir. Bu derste iki entegreyi birleştireceksin: biri vuruşları üretir, diğeri sayar.' },
  { h: 'CD4017 onluk sayıcı' },
  { p: 'CD4017’nin 10 çıkışı (Q0–Q9) vardır ve her an **yalnızca biri** HIGH’tır. Her yükselen saat kenarında HIGH olan çıkış bir sonrakine geçer: Q0 → Q1 → … → Q9 → Q0. İçinde, 6.2’de gördüğün flip-flop’lardan beşi halka biçiminde bağlıdır (**Johnson sayıcı**) ve bir çözücü bu halkanın durumunu on ayrı çıkışa dağıtır.' },
  { p: 'Dikkat: bu, bilgisayarların kullandığı ikili sayma değildir. İkili sayıcı 4 bacakla 0–15 sayar ama sonucu okumak için çözmen gerekir. CD4017 ise “şu an 7. adımdayım” bilgisini doğrudan 7. bacağı yakarak verir; LED’leri sürmek için başka hiçbir şey gerekmez.' },
  { table: { head: ['Pin', 'Görev'], rows: [['CLK (14)', 'Saat girişi: yükselen kenarda sayar'], ['RST (15)', 'HIGH olunca Q0’a döner'], ['INH (13)', 'HIGH iken sayma durur'], ['CO (12)', 'Taşıma çıkışı: Q0–Q4’te HIGH (÷10 saat)'], ['VDD (16) / VSS (8)', 'Besleme 3–15 V']] } },
  { fig: dipFig(['Q5', 'Q1', 'Q0', 'Q2', 'Q6', 'Q7', 'Q3', 'VSS', 'Q8', 'Q4', 'Q9', 'CO', 'INH', 'CLK', 'RST', 'VDD'], 'CD4017'), caption: 'Bacak şeması (üstten bakış). Çıkışlar sırayla dizili değildir: Q0 pin 3’te, Q1 pin 2’de, Q5 pin 1’dedir. Kablo çekerken bacak adına bak.' },
  { fig: plot({ series: [{ pts: stepPts(CNT_CLK, 3.6), label: 'CLK' }, { pts: stepPts(cntQ(0), 2.4), label: 'Q0', color: '#22c55e' }, { pts: stepPts(cntQ(1), 1.2), label: 'Q1', color: '#f59e0b' }, { pts: stepPts(cntQ(2), 0), label: 'Q2', color: '#f472b6' }], x0: 0, x1: 12, y0: -0.3, y1: 5.2, xlabel: 'Zaman', ylabel: '', ticksY: [] }), caption: 'Her yükselen saat kenarında HIGH çıkış bir kayar. Bir çıkış tam bir saat periyodu boyunca yanık kalır.' },
  { h: 'Saat üreteci: 555' },
  { p: 'Sayıcıya vuruşları 555 verir. Kondansatör R1 ve R2 üzerinden dolar, yalnız R2 üzerinden boşalır; 555 kondansatör gerilimini beslemenin 1/3’ü ile 2/3’ü arasında gidip getirir. Çıkış, dolarken HIGH, boşalırken LOW’dur.' },
  { formula: 't_yüksek = 0,693 · (R1 + R2) · C        t_düşük = 0,693 · R2 · C', where: '0,693 = ln 2. İkisinin toplamı periyottur: f = 1 / T = 1,44 / ((R1 + 2·R2) · C).' },
  { h: 'Sistem düşüncesi' },
  { fig: sketch(`${sym.box(70, 70, 90, 50, '555 (saat)')}${sym.wire([[115, 70], [170, 70]])}${sym.text(142, 62, 'CLK', 'sk-t')}${sym.box(220, 70, 90, 50, 'CD4017')}${sym.wire([[265, 70], [300, 70]])}${sym.box(330, 70, 50, 50, '10 LED')}`, 380, 130), caption: 'Saat üreteci → sayıcı → göstergeler: dijital sistemlerin özeti.' },
  { formula: 'f_ışık = f_555 ;  bir tam tur = 10 / f_555 saniye', where: '555 frekansı: 1,44 / ((R1 + 2R2)·C)' },
  { p: 'Sayıcıyı **erken sıfırlamak** için bir çıkış RST’ye bağlanır. Örneğin Q5 → RST: sayıcı Q5’e ulaştığı an sıfırlanır, böylece yalnızca 0–4 (5 adım) sayar. Kural: N adım saymak için Q_N çıkışı RST’ye gider.' },
  { box: 'life', text: 'Disko ışıkları, yürüyen reklam panoları, zar simülatörleri ve basit sıralı kontrol devreleri 555 + 4017 ikilisiyle yapılır.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: saat frekansı ve tur süresi', q: `Bir yürüyen ışıkta 555’in çevresinde R1 = ${fmt(E_R1 / 1000, 1)} kΩ, R2 = ${E_R2 / 1000} kΩ ve C = ${E_C * 1e6} µF var. Işık saniyede kaç adım atar, on LED’lik tam tur ne kadar sürer?`, given: [`R1 = ${E_R1} Ω`, `R2 = ${E_R2} Ω`, `C = ${E_C * 1e6} µF`], steps: [`R1 + 2·R2 = ${E_R1} + ${2 * E_R2} = ${E_R1 + 2 * E_R2} Ω.`, `(R1 + 2·R2) · C = ${E_R1 + 2 * E_R2} Ω · ${E_C * 1e6} µF = ${fmt((E_R1 + 2 * E_R2) * E_C, 3)} s.`, `f = 1,44 / ${fmt((E_R1 + 2 * E_R2) * E_C, 3)} ≈ ${fmt(E_F)} Hz.`, `Tam tur 10 adım: 10 / ${fmt(E_F)} ≈ ${fmt(E_TUR, 1)} s.`], result: `Işık saniyede ≈ ${fmt(E_F)} adım atar; bir tur ≈ ${fmt(E_TUR, 1)} s sürer.`, verify: [E_F, 2.948, 0.001] } },
  { example: { title: 'Örnek 2: uygulamadaki 555’in darbe biçimi', q: `Uygulama devresinde R1 = ${A_R1 / 1000} kΩ, R2 = ${A_R2 / 1000} kΩ, C = ${A_C * 1e6} µF. Çıkış ne kadar süre HIGH, ne kadar süre LOW kalır? Doluluk oranı yüzde kaç?`, given: [`R1 = ${A_R1} Ω`, `R2 = ${A_R2} Ω`, `C = ${A_C * 1e6} µF`], steps: [`t_yüksek = 0,693 · (${A_R1} + ${A_R2}) · ${A_C * 1e6} µF ≈ ${fmt(A_TH, 0)} ms.`, `t_düşük = 0,693 · ${A_R2} · ${A_C * 1e6} µF ≈ ${fmt(A_TL, 0)} ms.`, `Doluluk = t_yüksek / (t_yüksek + t_düşük) = ${fmt(A_TH, 0)} / ${fmt(A_TH + A_TL, 0)} ≈ %${fmt(A_DUTY, 0)}.`], result: `HIGH ≈ ${fmt(A_TH, 0)} ms, LOW ≈ ${fmt(A_TL, 0)} ms: neredeyse simetrik bir kare dalga. R1, R2’ye göre küçük olduğu için doluluk %50’ye yakın. Periyodu ve frekansı bu iki süreden sen bul.`, verify: [A_DUTY, 51.1, 0.01] } },
  { example: { title: 'Örnek 3: LED doğrudan çıkışa bağlanınca', q: `Uygulamada LED bar, Q çıkışlarına seri dirençsiz bağlı. Yanan kırmızı LED’den ne kadar akım geçer ve o çıkışın gerilimi kaç volt olur? Bu gerilim RST girişi için HIGH sayılır mı?`, given: [`VDD = ${VCC} V`, `Kırmızı LED ≈ ${fmt(VF.red, 1)} V`, `Simülatörde CD4017 çıkış direnci: ${CD_ROUT} Ω`], steps: [`Akımı yalnız çıkışın iç direnci sınırlar: I = (${VCC} − ${fmt(VF.red, 1)}) / ${CD_ROUT} ≈ ${fmt(I_BAR, 1)} mA.`, `LED, bağlı olduğu hattı kendi ileri gerilimine sabitler: çıkış bacağı ≈ ${fmt(VF.red, 1)} V olur, 5 V değil.`, `HIGH eşiği ${fmt(V_IH, 1)} V. ${fmt(VF.red, 1)} V bunun altında, LOW eşiğinin (${fmt(V_IL, 1)} V) üstünde: belirsiz bölge.`], result: `LED ≈ ${fmt(I_BAR, 1)} mA çeker ve çıkışı ≈ ${fmt(VF.red, 1)} V’a çeker; RST bunu HIGH saymaz. Bir çıkışı hem LED’e hem mantık girişine bağlayacaksan LED’e seri direnç koy ya da LED’i o çıkıştan ayır.`, verify: [I_BAR, 12.5, 0.02] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**RST ya da INH’yi boşta bırakmak.** İkisi de giriştir; boşta kalırsa sayıcı rastgele sıfırlanır ya da durur. Kullanmıyorsan GND’ye bağla. Simülatör boşta giriş görünce uyarır.' },
  { box: 'mistake', text: '**“N adım için Q_(N−1)’i RST’ye bağlarım” sanmak.** RST’ye bağlanan çıkış hiç yanık kalmaz, çünkü HIGH olduğu an sayıcı sıfırlanır. 5 adım (Q0–Q4) için Q5 bağlanır.' },
  { box: 'warn', title: 'Simülatör ile gerçek devrenin farkı', text: `Simülatör, CD4017 çıkışını ${CD_ROUT} Ω’luk bir dirençle modeller ve LED’e yaklaşık ${fmt(I_BAR, 0)} mA verir. Gerçek CD4017, 5 V’ta yalnız birkaç miliamper verebilir; LED daha sönük yanar ve parlak ışık için transistör ya da sürücü gerekir. 555’in simülatördeki frekansı formülden yüzde bir kadar sapabilir. Gerçekte RST’ye bağlı çıkış, sıfırlamadan önce çok kısa bir an HIGH olur; bu darbe gözle görülemeyecek kadar kısadır.` },
  { recap: ['CD4017 her yükselen saat kenarında tek HIGH çıkışı bir kaydırır: Q0’dan Q9’a, sonra başa.', 'RST HIGH olunca Q0’a döner, INH HIGH iken sayma durur; ikisi de boşta bırakılmaz.', 'N adım saymak için Q_N çıkışı RST’ye bağlanır.', '555 frekansı: f = 1,44 / ((R1 + 2·R2) · C). Bir tur 10 / f saniyedir.', 'Dirençsiz bağlı LED, çıkış gerilimini kendi ileri gerilimine çeker; o hat artık mantık girişi sürmez.', 'Saat üreteci + sayıcı + gösterge, en basit dijital sistemdir.'] },
  { check: [
    { q: 'Sayıcı Q7’deyken INH’yi HIGH yaptın. Saat gelmeye devam ediyor; hangi LED yanar?', a: 'Q7’ninki yanık kalır. INH sayıcıyı dondurur; sıfırlamaz.' },
    { q: 'C’yi iki katına çıkarırsan ışığın hızı nasıl değişir?', a: 'Yarıya iner. Frekans C ile ters orantılıdır: f = 1,44 / ((R1 + 2·R2) · C).' },
    { q: '8 adımlı bir yürüyen ışık için hangi çıkış RST’ye gider ve 4 Hz saatle bir tur ne kadar sürer?', a: 'Q8 → RST. Sekiz adım 8 / 4 = 2 saniye sürer.' },
    { q: 'CO çıkışının frekansı saat frekansının kaçta biridir?', a: 'Onda biri. CO, on saat vuruşunda bir tam tur atar (Q0–Q4’te HIGH, Q5–Q9’da LOW); ikinci bir 4017’yi sürmek için kullanılır.' },
    { q: 'Sayıcı neden ikili değil de “on çıkıştan biri” biçiminde tasarlanmış olabilir?', a: 'Çıkışlar doğrudan gösterge ya da adım seçici olarak kullanılabilsin diye. İkili sayıcıda aynı işi yapmak için ayrıca bir çözücü entegre gerekir.' },
  ] },
];

// ---- 6.4
const BL_ON = 150; // ms
const BL_OFF = 350; // ms
const BL_T = BL_ON + BL_OFF;
const R_LED_UNO = 220;
const I_LED_64 = ledMa(VCC, VF.red, R_LED_UNO + UNO_ROUT);
const SEL_I = 10; // mA: hedef akım
const SEL_R = ((VCC - VF.blue) / SEL_I) * 1000;
const SEL_I_REAL = ledMa(VCC, VF.blue, R_LED_UNO + UNO_ROUT);
const I_NOPIN_UA = ((VCC - 1.6) / UNO_PULLUP) * 1e6; // pinMode unutulunca: yalnız pull-up akımı

function blinkFlowFig() {
  const xs = [40, 114, 188, 262, 336];
  const labels = ['setup()', 'HIGH yaz', 'bekle', 'LOW yaz', 'bekle'];
  let s = ARROWS;
  xs.forEach((x, i) => {
    s += sym.box(x, 50, 62, 30, labels[i]);
    if (i) s += sym.arrow(xs[i - 1] + 31, 50, x - 32, 50);
  });
  s += `<path class="sk-a" d="M336 65 V98 H114 V67" marker-end="url(#ar)"/>`;
  s += `<rect x="78" y="24" width="294" height="84" rx="6" style="fill:none;stroke:currentColor;stroke-opacity:.45;stroke-dasharray:4 3"/>`;
  s += sym.text(225, 19, 'loop(): sonsuza kadar tekrar') + sym.text(40, 84, 'bir kez') + sym.text(225, 93, 'başa dön', 'sk-al');
  return sketch(s, 380, 118);
}

const TH_BLINK = [
  { h: 'Neden önemli?' },
  { p: '6.3’teki yürüyen ışığın hızını değiştirmek için bir kondansatörü söküp yenisini taktın. Peki ışık önce hızlı, sonra yavaş yürüsün ya da bir düğmeye basınca yön değiştirsin istersen? Her yeni istek için devreyi baştan kurman gerekir. **Mikrodenetleyici** bu sorunu çözer: davranışı kablolar değil, içine yazdığın **program** belirler. Çamaşır makinesi, kumanda, elektrikli süpürge, oyuncak araba: içinde düğme ve ışık olan hemen her cihazda bir tane vardır.' },
  { h: 'Mikrodenetleyici nedir?' },
  { p: 'Mikrodenetleyici; işlemci, bellek ve giriş/çıkış pinlerini tek bir çipte birleştiren küçük bir bilgisayardır. Arduino Uno’daki **ATmega328P** 16 MHz’lik bir saatle çalışır (saniyede 16 milyona kadar basit komut), 32 KB program belleği vardır ve 14 dijital + 6 analog pini kontrol eder. İçinde 6.1 ve 6.2’de gördüğün kapı ve flip-flop’lardan on binlercesi bulunur.' },
  { p: '**Pin**, çipin dış dünyaya açılan bacağıdır. Program bir pini **çıkış** yaparsa o bacağı 5 V ya da 0 V’a sürer; **giriş** yaparsa bacaktaki gerilimi okur. Bu derste yalnız çıkışı kullanacaksın.' },
  { h: 'Bir Arduino programının iskeleti' },
  { list: ['`void setup() { … }`: kart açılınca **bir kez** çalışır: pin ayarları, başlangıç değerleri.', '`void loop() { … }`: setup bittikten sonra **sonsuza kadar** tekrar tekrar çalışır.', '`pinMode(13, OUTPUT)`: 13 numaralı pini çıkış yap.', '`digitalWrite(13, HIGH)`: pini 5 V yap (LOW → 0 V).', '`delay(500)`: 500 milisaniye bekle.'] },
  { fig: blinkFlowFig(), caption: 'Blink’in akışı. setup() bir kez çalışır, sonra loop() içindeki dört satır hiç durmadan sırayla tekrarlanır.' },
  { code: `void setup() {
  pinMode(LED_BUILTIN, OUTPUT);     // 13. pin çıkış olsun (bir kez)
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);  // pin 5 V: LED yanar
  delay(500);                       // 500 ms hiçbir şey yapma
  digitalWrite(LED_BUILTIN, LOW);   // pin 0 V: LED söner
  delay(500);                       // 500 ms daha bekle, sonra başa dön
}` },
  { p: 'Her komut `;` ile biter, süslü parantezler bir bloğun başını ve sonunu gösterir. `//` işaretinden sonrası **yorum**dur: kart onu görmez, insanlar için yazılır. `LED_BUILTIN`, kart üzerindeki LED’in bağlı olduğu pinin adıdır; Uno’da 13’e eşittir.' },
  { box: 'note', title: 'Tarif benzetmesi nerede bozulur?', text: 'Program bir yemek tarifine benzer: satırlar sırayla uygulanır. Fark şu: aşçı tarifi yorumlar, eksik adımı tamamlar. Mikrodenetleyici yalnızca yazdığını yapar. `digitalWrite(13, LOW)` satırını unutursan LED’i söndürmeyi “akıl etmez”; sonsuza kadar yanık bırakır.' },
  { h: 'Zamanlama: frekans ve doluluk' },
  { fig: plot({ series: [{ pts: [[0, 0], [0, 5], [500, 5], [500, 0], [1000, 0], [1000, 5], [1500, 5], [1500, 0], [2000, 0]], label: 'Pin 13' }], x0: 0, x1: 2000, y0: -0.5, y1: 6, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)' }), caption: 'delay(500) ile 500 ms HIGH, 500 ms LOW: periyot 1 s (1 Hz).' },
  { formula: 'T = t_yanık + t_sönük        f = 1 / T        doluluk = t_yanık / T', where: 'İki delay değerinin toplamı periyodu, ilkinin periyoda oranı doluluk oranını verir.' },
  { table: { head: ['HIGH sonrası', 'LOW sonrası', 'Periyot', 'Frekans', 'Doluluk'], rows: [[500, 500], [100, 100], [50, 950], [BL_ON, BL_OFF]].map(([a, b]) => [`delay(${a})`, `delay(${b})`, `${a + b} ms`, `${fmt(1000 / (a + b), 0)} Hz`, `%${fmt((a / (a + b)) * 100, 0)}`]) } },
  { h: 'Pin bir güç kaynağı değildir' },
  { box: 'tip', text: 'Bir pinin verebileceği akım ~20 mA (en fazla 40 mA). LED’e mutlaka seri direnç koy (5 V için 220 Ω ≈ 14 mA).' },
  { p: 'Pin, 5 V’u küçük bir iç direnç üzerinden verir. Motor, röle ya da güçlü bir LED’i doğrudan süremez; onlar için transistör gerekir. Kural: pin **işaret verir**, güç başka yerden gelir.' },
  { box: 'note', text: 'Bu simülasyonda kod gerçek zamanla eşzamanlı yorumlanır: `delay(500)` gerçekten yarım saniye bekletir. Kartı seç → **Kodu düzenle** ile değiştirip **Kaydet ve çalıştır**.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: delay değerlerinden frekans ve doluluk', q: `Bir programda HIGH’tan sonra \`delay(${BL_ON})\`, LOW’dan sonra \`delay(${BL_OFF})\` var. LED saniyede kaç kez yanıp söner, zamanın yüzde kaçında yanıktır?`, given: [`t_yanık = ${BL_ON} ms`, `t_sönük = ${BL_OFF} ms`], steps: [`Periyot: T = ${BL_ON} + ${BL_OFF} = ${BL_T} ms.`, `Frekans: f = 1000 / ${BL_T} = ${1000 / BL_T} Hz.`, `Doluluk: ${BL_ON} / ${BL_T} = %${(BL_ON / BL_T) * 100}.`], result: `LED saniyede ${1000 / BL_T} kez yanıp söner ve zamanın %${(BL_ON / BL_T) * 100}’unda yanıktır: kısa yanan, uzun sönen bir ışık.`, verify: [1000 / BL_T, 2, 0] } },
  { example: { title: 'Örnek 2: uygulamadaki LED’in akımı', q: `Hazır Blink devresinde pin 13, ${R_LED_UNO} Ω üzerinden kırmızı LED’e bağlı. Pin HIGH iken LED akımı kaç mA? Pin sınırının altında mı?`, given: [`V_pin = ${VCC} V`, `R = ${R_LED_UNO} Ω`, `Kırmızı LED ≈ ${fmt(VF.red, 1)} V`, `Simülatörde pin iç direnci: ${UNO_ROUT} Ω`], steps: [`Toplam seri direnç: ${R_LED_UNO} + ${UNO_ROUT} = ${R_LED_UNO + UNO_ROUT} Ω.`, `Dirençlere kalan gerilim: ${VCC} − ${fmt(VF.red, 1)} = ${fmt(VCC - VF.red, 1)} V.`, `I = ${fmt(VCC - VF.red, 1)} V / ${R_LED_UNO + UNO_ROUT} Ω ≈ ${fmt(I_LED_64, 1)} mA.`, `Karşılaştır: ${fmt(I_LED_64, 1)} mA < 20 mA. Güvenli.`], result: `LED ≈ ${fmt(I_LED_64, 1)} mA çeker (simülatörde ≈ 12,7 mA). Pin için güvenli, LED için parlak bir değer.`, verify: [I_LED_64, 12.75, 0.03] } },
  { example: { title: 'Örnek 3: mavi LED için direnç seçmek', q: `Kırmızı LED’i mavi ile değiştirmek ve yaklaşık ${SEL_I} mA akıtmak istiyorsun. Hangi direnç gerekir? Elindeki ${R_LED_UNO} Ω ile ne olur?`, given: [`V_pin = ${VCC} V`, `Mavi LED ≈ ${fmt(VF.blue, 1)} V`, `Hedef akım: ${SEL_I} mA`], steps: [`Dirençte düşmesi gereken gerilim: ${VCC} − ${fmt(VF.blue, 1)} = ${fmt(VCC - VF.blue, 1)} V.`, `R = V / I = ${fmt(VCC - VF.blue, 1)} V / ${SEL_I} mA = ${fmt(SEL_R, 0)} Ω. En yakın yaygın değer ${R_LED_UNO} Ω.`, `${R_LED_UNO} Ω ve pinin ${UNO_ROUT} Ω’u ile: I = ${fmt(VCC - VF.blue, 1)} / ${R_LED_UNO + UNO_ROUT} ≈ ${fmt(SEL_I_REAL, 1)} mA.`], result: `${fmt(SEL_R, 0)} Ω gerekir; ${R_LED_UNO} Ω ile akım ≈ ${fmt(SEL_I_REAL, 1)} mA olur. Mavi LED’in ileri gerilimi yüksek olduğu için aynı dirençle kırmızıdan daha az akım çeker.`, verify: [SEL_R, 200, 0.001] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: `**\`pinMode(13, OUTPUT)\` satırını unutmak.** Pin giriş olarak kalır; \`digitalWrite(13, HIGH)\` o zaman yalnızca içerideki zayıf yukarı çekme direncini açar. LED’den yaklaşık ${fmt(I_NOPIN_UA, 0)} µA geçer ve sönük görünür. Program hata vermez; bu yüzden bulması zordur. Simülatör de aynı davranır.` },
  { box: 'mistake', text: '**LED’i ters takmak** (uzun bacak anot, pine giden tarafta olmalı) ve **`delay` sırasında kartın başka iş yapabildiğini sanmak.** `delay(500)` boyunca program durur: o sırada basılan bir butonu fark edemez. Bunun çaresini 6.9’da ve Seviye 7’de göreceksin.' },
  { box: 'warn', title: 'Simülatör ile gerçek kartın farkı', text: 'Gerçek Arduino’da kod önce bilgisayarda derlenir, sonra USB ile karta yüklenir ve kart yeniden başlar. Simülatörde derleme ve yükleme adımı yoktur: **Kaydet ve çalıştır** deyince program baştan başlar. Simülatör pin akımı 40 mA’i aşınca uyarır; gerçek pin o noktada kalıcı zarar görebilir.' },
  { recap: ['Mikrodenetleyici tek çipte işlemci, bellek ve pinlerdir; davranışını program belirler.', '`setup()` bir kez, `loop()` sonsuza kadar çalışır.', '`pinMode` yönü, `digitalWrite` seviyeyi (5 V / 0 V), `delay` bekleme süresini belirler.', 'Periyot iki beklemenin toplamıdır; f = 1 / T, doluluk = t_yanık / T.', 'Pin en çok 20 mA civarında akım vermeli: LED’e seri direnç şart, büyük yükler için transistör.', '`pinMode` unutulursa program hata vermez ama LED neredeyse hiç yanmaz.'] },
  { check: [
    { q: '`loop()` içindeki son `delay` satırını silersen LED nasıl görünür?', a: 'Neredeyse sürekli yanık. LOW yazıldıktan hemen sonra loop başa döner ve HIGH yazılır; sönük kalma süresi gözle görülemeyecek kadar kısadır.' },
    { q: 'LED’in 4 saniyede bir, 1 saniye yanması için hangi iki delay değeri gerekir?', a: 'HIGH sonrası `delay(1000)`, LOW sonrası `delay(3000)`. Periyot 4000 ms, doluluk %25.' },
    { q: '`pinMode` satırını neden `loop()` yerine `setup()` içine yazarız?', a: 'Pinin yönü bir kez ayarlanır ve değişmez. Her turda yeniden yazmak zarar vermez ama boşuna zaman harcar.' },
    { q: 'Pin 13’e dirençsiz bir kırmızı LED bağlarsan akımı ne sınırlar?', a: `Yalnızca pinin küçük iç direnci. Akım 40 mA sınırını aşar; LED de pin de zarar görebilir.` },
    { q: 'Aynı kartla LED yerine küçük bir motoru doğrudan pinden sürebilir misin?', a: 'Hayır. Motor yüzlerce mA ister, pin ancak 20 mA civarı verir. Pin bir transistörü, transistör motoru sürer.' },
  ] },
];

// ---- 6.5
const PU_MIN = 20000;
const PU_MAX = 50000;
const PU_I_MAX = (VCC / PU_MIN) * 1000;
const PU_I_MIN = (VCC / PU_MAX) * 1000;
const BTN_READS = [1, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1]; // 10 ms arayla okumalar
const BTN_LOWS = BTN_READS.filter((r) => r === 0).length;
const BTN_EDGES = BTN_READS.filter((r, i) => i > 0 && r === 0 && BTN_READS[i - 1] === 1).length;
const HOLD_S = 1.5;
const LOOP_MS = 10;
const HOLD_LOOPS = (HOLD_S * 1000) / LOOP_MS;
const V_DR_HIGH = 0.6 * VCC; // simülatör ve ATmega: digitalRead HIGH eşiği

const TH_BUTON = [
  { h: 'Neden önemli?' },
  { p: 'Blink dış dünyadan habersizdi: ne olursa olsun aynı şeyi yaptı. Gerçek cihazlar ise dinler. Asansör düğmesi, klavye tuşu, kapı zili, mikrodalganın “başlat”ı: hepsi bir pinin “şu an basılı mı?” sorusuna verdiği cevaptır. Bu derste pini **giriş** olarak kullanmayı ve bir basışı doğru saymayı öğreneceksin.' },
  { h: 'Giriş pini' },
  { p: '`pinMode(2, INPUT)` ile pin dinleme moduna geçer ve `digitalRead(2)` gerilimi HIGH (1) ya da LOW (0) olarak okur. Ders 6.1’deki gibi boşta bir giriş belirsizdir; çözüm yine çekme direncidir.' },
  { p: `Buton iki ucu olan basit bir kontaktır: basılıyken uçları birleştirir, bırakınca ayırır. Tek başına gerilim üretmez. Bir ucu pine bağlı açık bir buton, pini hiçbir yere bağlamaz. Bu yüzden pine “buton açıkken ne okunacağını” söyleyen bir direnç gerekir. Uno’nun girişi ${fmt(V_DR_HIGH, 0)} V üstünü HIGH, ${fmt(V_IL, 1)} V altını LOW okur.` },
  { h: 'INPUT_PULLUP' },
  { p: 'Arduino’nun her pininde içeride ~35 kΩ’luk bir **yukarı çekme** direnci vardır. `pinMode(2, INPUT_PULLUP)` onu devreye alır: buton basılı değilken pin HIGH okunur, buton pini GND’ye bağlayınca LOW okunur. Dışarıdan direnç gerekmez; ama mantık **ters**tir (basılı = LOW).' },
  { fig: sketch(`${sym.text(60, 25, '+5 V (içeride)', 'sk-t')}${sym.wire([[60, 32], [60, 45]])}${sym.resistor(60, 70, '35 kΩ', true)}${sym.wire([[60, 95], [60, 110], [180, 110]])}${sym.dot(60, 110)}${sym.text(190, 114, 'pin 2 → digitalRead', 'sk-t', 'start')}${sym.wire([[60, 110], [60, 125]])}${sym.switch(60, 140, '')}${sym.text(95, 145, 'buton', 'sk-t')}${sym.wire([[85, 140], [100, 140], [100, 160]])}${sym.ground(100, 160)}`, 380, 185), caption: 'INPUT_PULLUP: buton açıkken pin 5 V (HIGH), basılıyken 0 V (LOW).' },
  { table: { head: ['Bağlantı', 'pinMode', 'Buton açık', 'Buton basılı'], rows: [['Pin–GND arası buton', 'INPUT_PULLUP', 'HIGH', 'LOW'], ['Pin–5 V arası buton + GND’ye 10 kΩ', 'INPUT', 'LOW', 'HIGH'], ['Pin–GND arası buton, direnç yok', 'INPUT', 'belirsiz', 'LOW'], ['Pin–5 V arası buton', 'INPUT_PULLUP', 'HIGH', 'HIGH (hiç değişmez)']] } },
  { p: 'Neden direnç de düz tel değil? Pini 5 V’a telle bağlasan buton basılınca 5 V ile GND kısa devre olurdu. Direnç, pini 5 V’a **zayıfça** bağlar: buton açıkken okumaya yeter, buton kapanınca GND’nin güçlü bağlantısı kazanır ve yalnızca küçük bir akım akar.' },
  { h: 'Kenar algılama' },
  { p: 'Butonun **basılı olduğunu** değil **basıldığı anı** saymak için önceki durum saklanır: `if (durum == LOW && onceki == HIGH)` → yeni bir basış.' },
  { code: `int onceki = HIGH;                 // bir önceki turda okunan değer

void loop() {
  int durum = digitalRead(2);      // şimdiki değer
  if (durum == LOW && onceki == HIGH) {
    sayac++;                       // yalnızca HIGH'tan LOW'a geçişte
  }
  onceki = durum;                  // bu turu hatırla
  delay(10);
}` },
  { fig: plot({ series: [{ pts: [[0, 5], [200, 5], [200, 0], [500, 0], [500, 5], [800, 5], [800, 0], [1300, 0], [1300, 5], [1600, 5]], label: 'Pin 2' }], x0: 0, x1: 1600, y0: -0.5, y1: 6.5, xlabel: 'Zaman (ms)', ylabel: 'Gerilim (V)', vlines: [{ x: 200, label: 'sayaç = 1' }, { x: 800, label: 'sayaç = 2' }] }), caption: 'İki basış. Sayaç yalnız düşen kenarlarda artar; butonun 300 ms mi 500 ms mi basılı kaldığı sonucu değiştirmez.' },
  { box: 'warn', text: 'Gerçek butonlar basılınca birkaç milisaniye “zıplar” (bouncing): kontak açılıp kapanır ve tek basış birkaç basış gibi sayılabilir. Çözüm: kısa bir gecikme (`delay(10)`) ya da yazılımsal debounce.' },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: pull-up akımı hangi aralıkta?', q: `Gerçek ATmega328P’nin dahili pull-up direnci parçadan parçaya ${PU_MIN / 1000} kΩ ile ${PU_MAX / 1000} kΩ arasında değişir. Buton basılıyken bu dirençten geçen akım en az ve en çok ne kadardır?`, given: [`V = ${VCC} V`, `R = ${PU_MIN / 1000}–${PU_MAX / 1000} kΩ`], steps: ['Buton basılıyken direncin bir ucu 5 V, diğer ucu (pin) 0 V: üzerinde 5 V var.', `En küçük direnç en büyük akımı verir: I = ${VCC} V / ${PU_MIN / 1000} kΩ = ${fmt(PU_I_MAX)} mA.`, `En büyük direnç: I = ${VCC} V / ${PU_MAX / 1000} kΩ = ${fmt(PU_I_MIN)} mA.`], result: `Akım ${fmt(PU_I_MIN)} mA ile ${fmt(PU_I_MAX)} mA arasındadır. Değer belirsiz olsa da sonuç değişmez: pin kesin LOW okunur. Çekme direncinin tam değeri önemli değildir.`, verify: [PU_I_MAX, 0.25, 0.001] } },
  { example: { title: 'Örnek 2: okuma dizisinden basış saymak', q: `Program pini ${LOOP_MS} ms arayla okuyor ve şu değerleri görüyor: ${BTN_READS.join(' ')}. Kaç okuma LOW’dur, kenar algılayan program kaç basış sayar?`, steps: [`LOW (0) okumaları say: ${BTN_LOWS} tane. “Basılıyken artır” diyen bir program sayacı ${BTN_LOWS} yapardı.`, 'Kenarları bul: bir önceki okuma 1, şimdiki 0 olan yerler.', `Dizide 1’den 0’a ${BTN_EDGES} geçiş var: 3., 8. ve 11. okumalarda.`], result: `Doğru cevap ${BTN_EDGES} basış. Durumu sayan program ${BTN_LOWS}, kenarı sayan program ${BTN_EDGES} bulur.`, verify: [BTN_EDGES, 3, 0] } },
  { example: { title: 'Örnek 3: uygulamadaki döngü kaç kez döner?', q: `Hazır programın \`loop()\` sonunda \`delay(${LOOP_MS})\` var. Butonu ${fmt(HOLD_S, 1)} saniye basılı tutarsan pin kaç kez LOW okunur, sayaç kaç artar?`, given: [`Tur süresi ≈ ${LOOP_MS} ms`, `Basılı tutma: ${fmt(HOLD_S, 1)} s`], steps: [`Saniyede tur sayısı: 1000 / ${LOOP_MS} = ${1000 / LOOP_MS}.`, `${fmt(HOLD_S, 1)} s içinde: ${fmt(HOLD_S, 1)} · ${1000 / LOOP_MS} = ${HOLD_LOOPS} tur; hepsinde \`durum == LOW\`.`, 'Ama `onceki == HIGH` koşulu yalnız ilk turda doğrudur; sonraki turlarda `onceki` de LOW’dur.'], result: `Pin ${HOLD_LOOPS} kez LOW okunur, sayaç yalnızca 1 artar. LED ise \`durum\`a bağlı olduğu için ${fmt(HOLD_S, 1)} saniyenin tamamında yanar.`, verify: [HOLD_LOOPS, 150, 0] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: '**Ters mantığı unutmak.** INPUT_PULLUP ile “basılı” LOW’dur. `if (digitalRead(2) == HIGH)` yazarsan LED buton bırakılınca yanar. Koda `BASILI = LOW` gibi bir ad vermek karışıklığı önler.' },
  { box: 'mistake', text: '**`onceki = durum;` satırını unutmak ya da `if`’in içine yazmak.** O zaman `onceki` hiç LOW olmaz ve program her turda yeni basış sayar: tek basışta sayaç onlarca artar.' },
  { box: 'warn', title: 'Simülatörde modellenmeyenler', text: 'Simülatördeki buton **zıplamaz**: her basış tek temiz kenardır, debounce olmadan da doğru sayarsın. Gerçek butonda `delay(10)` satırı bu yüzden önemlidir. Ayrıca simülatör, çekme direnci olmayan boştaki girişi hep 0 okur; gerçek kartta aynı pin elini yaklaştırınca bile değişir. Simülatörde çalışan dirençsiz bir devre gerçekte rastgele davranabilir.' },
  { recap: ['`digitalRead` pini HIGH ya da LOW okur; boştaki giriş belirsizdir.', '`INPUT_PULLUP` içerideki direnci açar: dış direnç gerekmez, buton pin ile GND arasına bağlanır.', 'INPUT_PULLUP’ta mantık terstir: basılı = LOW.', 'Basış saymak için durum değil kenar aranır: şimdiki LOW, önceki HIGH.', 'Çekme direncinin tam değeri önemli değildir; akım yalnızca miliamperin kesri kadardır.', 'Gerçek butonlar zıplar; kısa bir bekleme ya da debounce gerekir.'] },
  { check: [
    { q: 'Butonu pin ile 5 V arasına bağladın ve INPUT_PULLUP kullandın. Ne okursun?', a: 'Hep HIGH. Buton açıkken pull-up, basılıyken buton pini 5 V’a bağlar; LOW’a çeken hiçbir şey yoktur.' },
    { q: 'Butonu **bırakma** anını saymak istersen koşul nasıl olur?', a: '`durum == HIGH && onceki == LOW`: LOW’dan HIGH’a geçiş (yükselen kenar).' },
    { q: 'Dahili pull-up yerine dışarıdan 1 MΩ kullansan ne sakıncası olur?', a: 'Pin HIGH’a çok zayıf bağlanır; gürültü ve kaçak akımlar seviyeyi bozabilir. Çok küçük direnç akım harcar, çok büyük direnç gürültüye açıktır; 10–50 kΩ iyi bir dengedir.' },
    { q: '`delay(10)` yerine `delay(2000)` yazarsan hızlı bir basış ne olur?', a: 'Kaçabilir. Program iki okuma arasında 2 saniye kördür; o arada basılıp bırakılan buton hiç görülmez.' },
    { q: 'Tek basışta sayaç 3 arttı (gerçek devrede). En olası neden nedir?', a: 'Kontak zıplaması. Buton birkaç milisaniye içinde birkaç kez açılıp kapanmış, program her düşen kenarı ayrı basış saymıştır.' },
  ] },
];

// ---- 6.6
const ADC_LSB_MV = (VCC * 1000) / ADC_MAX;
const AD_V1 = 3.3;
const AD_N1 = adcOf(AD_V1);
const AD_N2 = 300;
const AD_V2 = (AD_N2 * VCC) / ADC_MAX;
const POT_POS = 35; // %
const POT_V = (VCC * POT_POS) / 100;
const POT_N = adcOf(POT_V);
const POT_PWM = mapInt(POT_N, 0, ADC_MAX, 0, 255);
const BITS_ROWS = [8, 10, 12, 16].map((b) => [`${b} bit`, String(2 ** b), `0–${2 ** b - 1}`, `${fmt((VCC * 1000) / (2 ** b - 1), b >= 12 ? 2 : 1)} mV`]);
const INT_DIV = Math.trunc((600 * 5) / 1023);

const TH_ADC = [
  { h: 'Neden önemli?' },
  { p: 'Buton yalnızca iki şey söyler: basılı ya da değil. Ama dünya iki değerli değildir. Ses düğmesi “biraz daha”, oyun kolu “hafif sola”, termometre “23,5 derece” der. Bu **ara değerleri** bir programa sokmanın yolu, gerilimi ölçüp sayıya çevirmektir. Bunu yapan devre telefonundaki mikrofonda, tartıda, pil göstergesinde, kısacası ölçen her dijital cihazda vardır.' },
  { h: 'ADC' },
  { p: 'Mikrodenetleyiciler yalnızca sayılarla çalışır. **ADC (Analog-Digital Converter)** bir gerilimi ölçüp sayıya çevirir. Arduino Uno’nun ADC’si **10 bit**tir: 0–5 V aralığını 2¹⁰ = **1024** basamağa böler (0–1023).' },
  { formula: 'Okunan = V / 5 V × 1023        V = Okunan × 5 / 1023', where: 'Çözünürlük: 5 V / 1023 ≈ 4,9 mV. Bundan küçük değişimler görülmez.' },
  { p: 'ADC’yi üzerinde 1024 çizgi olan bir cetvel gibi düşün. Cetvelin boyu **referans gerilimi**dir (Uno’da 5 V). Ölçtüğün gerilim hangi çizgiye denk geliyorsa o çizginin numarasını okursun. Benzetmenin bozulduğu yer: cetvelde iki çizgi arasını gözle kestirebilirsin, ADC kestiremez. Sonuç her zaman tam sayıdır ve aradaki bilgi kaybolur. Buna **nicemleme** denir.' },
  { fig: plot({ series: [{ pts: Array.from({ length: 33 }, (_, i) => [i * (5 / 32), Math.floor(i * (5 / 32) / 5 * 1023)]), label: 'analogRead' }], x0: 0, x1: 5, y0: 0, y1: 1100, xlabel: 'Giriş gerilimi (V)', ylabel: 'Okunan değer' }), caption: 'Uzaktan bakınca düz bir çizgi: okunan değer gerilimle doğru orantılı.' },
  { fig: plot({ series: [{ fn: (mv) => adcOf(mv / 1000), n: 300, label: 'analogRead' }], x0: 0, x1: 30, y0: 0, y1: 7, xlabel: 'Giriş gerilimi (mV)', ylabel: 'Okunan değer' }), caption: `Yakından bakınca merdiven: her basamak ≈ ${fmt(ADC_LSB_MV, 1)} mV genişliğinde. Basamağın içindeki değişimler aynı sayıyı verir.` },
  { table: { head: ['Çözünürlük', 'Basamak sayısı', 'Aralık', '5 V’ta bir basamak'], rows: BITS_ROWS } },
  { p: 'Her ek bit basamak sayısını ikiye katlar, basamağı yarıya indirir. Bit sayısı arttıkça ölçüm incelir ama gürültü de görünür hâle gelir.' },
  { h: 'Okunanı kullanmak' },
  { code: `int deger = analogRead(A0);            // 0..1023
float volt = deger * 5.0 / 1023.0;     // sayıyı gerilime çevir
int parlaklik = map(deger, 0, 1023, 0, 255);
analogWrite(9, parlaklik);             // 0..255 (PWM, Ders 6.7)` },
  { p: 'Analog girişler kartta **A0–A5** olarak adlandırılır. `analogRead` için `pinMode` yazmak gerekmez.' },
  { h: 'map()' },
  { p: '`map(değer, girişMin, girişMaks, çıkışMin, çıkışMaks)` bir aralığı orantılı olarak başka bir aralığa taşır. Örneğin 0–1023’ü PWM için 0–255’e: `map(okunan, 0, 1023, 0, 255)`.' },
  { formula: 'map(x) = (x − a₁) · (b₂ − a₂) / (b₁ − a₁) + a₂', where: 'Arduino’da tam sayı bölmesi yapılır (küsurat atılır).' },
  { p: 'Formül bir doğru orantıdır: önce x’in giriş aralığının neresinde olduğunu bulur ((x − a₁) / (b₁ − a₁)), sonra aynı oranı çıkış aralığına uygular.' },
  { box: 'note', text: 'ESP32 ve Pico’nun ADC’si 12 bittir (0–4095) ve 3,3 V referans kullanır. Kodu başka bir karta taşırken bunu unutma.' },
  { calc: { title: 'ADC çevirici', inputs: [{ k: 'v', label: 'Gerilim', unit: 'V', v: 2.5 }], out: (v) => { const n = Math.round((v.v / 5) * 1023); return `analogRead ≈ **${n}**, map(…, 0, 255) = **${Math.floor((n * 255) / 1023)}**`; } } },
  { h: 'Çözümlü örnekler' },
  { example: { title: 'Örnek 1: gerilimden sayıya', q: `A0’a ${fmt(AD_V1, 1)} V’luk bir gerilim bağlı (kartın 3V3 pini). \`analogRead(A0)\` kaç döndürür?`, given: [`V = ${fmt(AD_V1, 1)} V`, `Referans = ${VCC} V`, '10 bit: en büyük değer 1023'], steps: [`Oran: ${fmt(AD_V1, 1)} / ${VCC} = ${fmt(AD_V1 / VCC)}.`, `Sayı: ${fmt(AD_V1 / VCC)} · 1023 = ${fmt((AD_V1 / VCC) * ADC_MAX, 1)}.`, `ADC yalnız tam sayı verir: ${AD_N1}.`], result: `analogRead ≈ ${AD_N1}. Gerçek kartta gürültü yüzünden bir iki basamak oynayabilir.`, verify: [AD_N1, 675, 0] } },
  { example: { title: 'Örnek 2: sayıdan gerilime', q: `Seri portta \`A0 = ${AD_N2}\` görüyorsun. A0’daki gerilim kaç volttur? Bu ölçüm ne kadar kesin?`, given: [`Okunan = ${AD_N2}`], steps: [`V = ${AD_N2} · 5 / 1023 = ${fmt(AD_V2, 3)} V.`, `Bir basamak ≈ ${fmt(ADC_LSB_MV, 1)} mV. Gerçek gerilim bu değerin yarım basamak altında ya da üstünde olabilir.`, `Aralık: yaklaşık ${fmt(AD_V2 - ADC_LSB_MV / 2000, 3)} V ile ${fmt(AD_V2 + ADC_LSB_MV / 2000, 3)} V arası.`], result: `Gerilim ≈ ${fmt(AD_V2)} V. Üçüncü ondalık basamağa güvenme: ADC ${fmt(ADC_LSB_MV, 1)} mV’tan küçük farkları göremez.`, verify: [AD_V2, 1.466, 0.001] } },
  { example: { title: 'Örnek 3: potansiyometreden LED parlaklığına', q: `Uygulama devresinde potansiyometreyi %${POT_POS} konumuna getirdin. A0’daki gerilim, \`analogRead\` değeri ve \`map\` sonucu ne olur?`, given: [`Potansiyometre 5 V ile GND arasında`, `Konum: %${POT_POS}`], steps: [`Potansiyometre bir gerilim bölücüdür: V = 5 V · ${fmt(POT_POS / 100)} = ${fmt(POT_V)} V.`, `analogRead: ${fmt(POT_V)} / 5 · 1023 = ${fmt((POT_V / VCC) * ADC_MAX, 1)} → ${POT_N}.`, `map(${POT_N}, 0, 1023, 0, 255) = ${POT_N} · 255 / 1023 = ${fmt((POT_N * 255) / ADC_MAX, 1)} → küsurat atılır: ${POT_PWM}.`, `Doluluk: ${POT_PWM} / 255 ≈ %${fmt((POT_PWM / 255) * 100, 0)}.`], result: `A0 ≈ ${fmt(POT_V)} V, okunan ${POT_N}, PWM değeri ${POT_PWM}. Zincirin iki ucu aynı oranı taşır: %${POT_POS} konum, ≈ %${fmt((POT_PWM / 255) * 100, 0)} parlaklık.`, verify: [POT_PWM, 89, 0] } },
  { h: 'Sık yapılan hatalar ve gerçek dünya' },
  { box: 'mistake', text: `**Tam sayı bölmesi.** \`float volt = deger * 5 / 1023;\` yazarsan bütün sayılar tam sayı olduğu için bölme de tam sayı yapılır: deger = 600 iken sonuç ${fmt((600 * 5) / 1023)} değil ${INT_DIV} çıkar. \`5.0\` ve \`1023.0\` yazarak ondalıklı hesap yaptır. Simülatör de aynı sonucu verir.` },
  { box: 'mistake', text: '**Boştaki analog pini okumak** ve çıkan sayıya anlam yüklemek. Hiçbir şeye bağlı olmayan A0 gerçek kartta rastgele gezinen değerler verir. **`analogRead` ile `analogWrite`’ı karıştırmak** da yaygındır: biri 0–1023 okur (A0–A5), diğeri 0–255 yazar (~ işaretli pinler).' },
  { box: 'warn', title: 'Simülatör ile gerçek ADC’nin farkı', text: 'Simülatörde ölçüm gürültüsüzdür: aynı gerilim hep aynı sayıyı verir ve boştaki pin 0 okunur. Gerçek ADC’de son bir iki basamak sürekli oynar; birkaç okumanın ortalamasını almak yaygındır. Simülatör V / 5 × 1023 değerini en yakın tam sayıya yuvarlar; gerçek ATmega 1024’e böler ve aşağı yuvarlar. İki sonuç arasındaki fark en çok bir basamaktır. Gerçek bir dönüşüm yaklaşık 0,1 ms sürer; simülatörde bu süre modellenmez.' },
  { recap: ['ADC gerilimi tam sayıya çevirir; Uno’da 10 bit, 0–1023, referans 5 V.', 'V = okunan × 5 / 1023; bir basamak ≈ 4,9 mV ve daha küçük değişimler görülmez.', 'Her ek bit basamak sayısını ikiye katlar.', '`map()` bir aralığı orantılı olarak başka bir aralığa taşır ve küsuratı atar.', 'Ondalıklı sonuç için hesapta `5.0` gibi ondalıklı sayı kullan.', 'Sensörlerin çoğu (LDR, NTC, LM35, potansiyometre) analog girişle okunur.'] },
  { check: [
    { q: 'A0’ı doğrudan GND’ye, sonra 5V pinine bağlarsan hangi iki değeri okursun?', a: '0 ve 1023. Aralığın iki ucu: 0 V en küçük, referans gerilimi en büyük sayıyı verir.' },
    { q: '12 bit ve 3,3 V referanslı bir ADC’de bir basamak kaç mV’tur?', a: 'Yaklaşık 0,8 mV: 3300 mV / 4095. Hem bit sayısı fazla hem aralık dar olduğu için Uno’dan yaklaşık altı kat ince.' },
    { q: '`map(okunan, 0, 1023, 255, 0)` ne yapar?', a: 'Aralığı ters çevirir: okunan 0 iken 255, 1023 iken 0 verir. Potansiyometreyi çevirdikçe LED kısılır.' },
    { q: 'İki okuma arasında gerilim 2 mV değişti. `analogRead` değişir mi?', a: 'Büyük olasılıkla hayır. 2 mV, 4,9 mV’luk basamaktan küçüktür; ancak tam bir basamak sınırına denk geldiyse sayı 1 değişir.' },
    { q: 'Okunan değer 1023’te takılı kalıyor ama gerilim hâlâ artıyor olabilir mi?', a: 'Evet. ADC referansın üstünü ölçemez; 5 V ve üstü hep 1023 okunur. Üstelik 5 V’u aşan gerilim pine zarar verir.' },
  ] },
];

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
    theory: TH_KAPILAR,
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
    theory: TH_FLIPFLOP,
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
    theory: TH_SAYICI,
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
    theory: TH_BLINK,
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
    theory: TH_BUTON,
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
    theory: TH_ADC,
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
