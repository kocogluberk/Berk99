// Ayrıntılı teknik bilgi kartı içerikleri (ics). Biçim: ./index.js başındaki açıklama.
// Anahtarlar, mikrodenetleyici kartları, 555 / LM358, 74HC ve CD4000 mantık aileleri, regülatörler, optokuplör, sürücüler.

// ---------------------------------------------------------------- ortak yardımcılar (mantık aileleri)

/** 74HC (2 – 6 V CMOS) ailesinin mutlak sınırları (TI / Nexperia 74HC datasheet’leri). */
const HC_ABSMAX = [
  ['Besleme gerilimi (VCC)', '−0,5 … +7 V'],
  ['Giriş / çıkış gerilimi', '−0,5 … VCC + 0,5 V'],
  ['Giriş kenetleme akımı (VI < 0 ya da VI > VCC)', '±20 mA'],
  ['Sürekli çıkış akımı (pin başına)', '±25 mA'],
  ['VCC ya da GND pininden toplam akım', '±50 mA'],
  ['Depolama sıcaklığı', '−65 … +150 °C'],
];

/** 74HC kapılarının ortak elektriksel satırları (TA = 25 °C); tpd ayrı verilir. */
const hcElec = (tpdTyp, tpdMax) => [
  ['Giriş HIGH eşiği VIH', 'VCC = 4,5 V', '3,15', '—', '—', 'V'],
  ['Giriş LOW eşiği VIL', 'VCC = 4,5 V', '—', '—', '1,35', 'V'],
  ['Çıkış HIGH VOH', 'VCC = 4,5 V, IOH = −4 mA', '3,98', '4,3', '—', 'V'],
  ['Çıkış LOW VOL', 'VCC = 4,5 V, IOL = 4 mA', '—', '0,17', '0,26', 'V'],
  ['Giriş kaçak akımı', 'VCC = 6 V, VI = 0 ya da VCC', '—', '±0,1', '±100', 'nA'],
  ['Sükûnet besleme akımı ICC', 'VCC = 6 V, girişler sabit', '—', '—', '2', 'µA'],
  ['Yayılma gecikmesi tpd', 'VCC = 4,5 V, CL = 50 pF', '—', tpdTyp, tpdMax, 'ns'],
  ['Giriş kapasitesi', '—', '—', '3', '10', 'pF'],
];

const HC_PACKAGE = [
  ['Kılıf', 'DIP-14 (PDIP, N sonekli); SMD: SOIC-14 (D), TSSOP-14 (PW)'],
  ['Gövde', '≈ 19,3 × 6,35 mm, bacak aralığı 2,54 mm'],
  ['Satır aralığı', '7,62 mm (0,3"): breadboard ortasındaki kanalın iki yanına oturur'],
  ['Pin 1', 'Çentik sola bakarken sol alttaki bacak; nokta ile işaretli'],
];

const HC_TEST = [
  'Entegreyi breadboard’a tak, pin 14’e +5 V, pin 7’ye GND ver ve VCC–GND arasına 100 nF koy. Akım ölçerle besleme akımına bak: girişler sabitken birkaç µA olmalı; mA seviyesinde akım ya da ısınma iç kısa devre ya da ters takılmış entegre demektir.',
  'Her girişi sırayla 10 kΩ ile GND’ye ya da doğrudan VCC’ye bağla; çıkışa 1 kΩ + LED ya da multimetre (DC V) bağla.',
  'Doğruluk tablosundaki her satırı dene: HIGH çıkış VCC’ye yakın (> 4,4 V, yüksüz), LOW çıkış 0,1 V’un altında olmalı.',
  'Dört (ya da altı / üç) kapıyı ayrı ayrı dene: bir kapı bozuk olabilir, diğerleri çalışır. Bozuk kapıyı not edip boş kalan kapıyı kullanabilirsin.',
];

const CD_ABSMAX = [
  ['Besleme gerilimi (VDD)', '−0,5 … +20 V'],
  ['Giriş gerilimi', '−0,5 … VDD + 0,5 V'],
  ['Giriş akımı (her giriş)', '±10 mA'],
  ['Paket gücü (DIP, 65 °C’ye kadar)', '500 mW'],
  ['Çıkış transistörü gücü', '100 mW'],
  ['Depolama sıcaklığı', '−65 … +150 °C'],
];

/** CD4000B tamponlu kapıların ortak elektriksel satırları (TA = 25 °C, TI CD4001B/CD4011B). */
const cdElec = (tpd5, tpd5max, tpd10) => [
  ['Giriş LOW eşiği VIL', 'VDD = 5 / 10 / 15 V', '—', '—', '1,5 / 3 / 4', 'V'],
  ['Giriş HIGH eşiği VIH', 'VDD = 5 / 10 / 15 V', '3,5 / 7 / 11', '—', '—', 'V'],
  ['Çıkış LOW akımı IOL', 'VDD = 5 V, VO = 0,4 V', '0,51', '1', '—', 'mA'],
  ['Çıkış LOW akımı IOL', 'VDD = 10 V, VO = 0,5 V', '1,3', '2,6', '—', 'mA'],
  ['Çıkış HIGH akımı IOH', 'VDD = 5 V, VO = 4,6 V', '−0,51', '−1', '—', 'mA'],
  ['Sükûnet akımı IDD', 'VDD = 5 V', '—', '0,01', '0,25', 'µA'],
  ['Giriş akımı', 'VDD = 18 V', '—', '±0,01', '±100', 'nA'],
  ['Yayılma gecikmesi tpd', 'CL = 50 pF, VDD = 5 V', '—', tpd5, tpd5max, 'ns'],
  ['Yayılma gecikmesi tpd', 'CL = 50 pF, VDD = 10 V', '—', tpd10, '—', 'ns'],
];

const CD_PACKAGE = [
  ['Kılıf', 'DIP-14 (PDIP, E sonekli); SMD: SOIC-14 (M), TSSOP-14 (PW)'],
  ['Gövde', '≈ 19,3 × 6,35 mm, bacak aralığı 2,54 mm, satır aralığı 7,62 mm'],
  ['Besleme pinleri', 'Pin 14 VDD (+), pin 7 VSS (−)'],
];

const CD_TEST = [
  'Pin 14’e 9 V (ya da 5 – 12 V), pin 7’ye eksi ver; VDD–VSS arasına 100 nF koy. Girişler sabitken besleme akımı µA’in altında olmalı (multimetre çoğu zaman 0,00 mA gösterir).',
  'Girişleri sırayla VDD’ye ya da VSS’ye bağla (boşta bırakma). Çıkışı multimetre ile ölç: HIGH ≈ VDD, LOW ≈ 0 V olmalı.',
  'Çıkışa yük olarak 10 kΩ bağlayıp yeniden ölç: CD4000 çıkışları zayıftır, gerilim birkaç yüz mV düşebilir; birkaç volt düşüyorsa çıkış katı hasarlıdır.',
  'Statik elektriğe dikkat: tutmadan önce topraklı bir metale dokun, entegreyi köpüğünden çıkarıp doğrudan tak.',
];

/** Mantık kapısı entegrelerinin simülatör açıklaması (gateChip / gateIC modelleri). */
const gateSim = (outR, vmin, extra) =>
  `Simülatör her kapıyı ideal Boole fonksiyonu olarak çözer: besleme ${vmin} V’un altındaysa çıkışlar sürülmez; üstündeyse her çıkış ${outR} Ω iç dirençle VCC’ye ya da GND’ye bağlanır ve besleme pinleri arasında 50 kΩ’luk küçük bir sükûnet yükü bulunur. Giriş 0,7·VCC’nin üstünde HIGH sayılır; 0,3·VCC – 0,7·VCC arası belirsiz bölge ve boşta giriş LOW kabul edilir, boşta giriş için uyarı verilir. ${extra} Yayılma gecikmesi, geçiş süresi, giriş kapasitesi, dinamik akım (Cpd), kilitlenme (latch-up) ve çıkış akımı sınırı modellenmez.`;

/** 74HC kapı kartı: ortak alanlar + entegreye özgü içerik. */
const hcGate = ({ tpd, pins, simExtra, elecMore = [], ...own }) => ({
  absmax: HC_ABSMAX,
  elec: [...hcElec(tpd[0], tpd[1]), ...elecMore],
  package: [...HC_PACKAGE, ['Pin sırası', pins]],
  test: HC_TEST,
  sim: gateSim(40, 2, simExtra),
  ...own,
});

/** CD4000B kapı kartı. */
const cdGate = ({ tpd, pins, simExtra, elecMore = [], ...own }) => ({
  absmax: CD_ABSMAX,
  elec: [...cdElec(tpd[0], tpd[1], tpd[2]), ...elecMore],
  package: [...CD_PACKAGE, ['Pin sırası', pins]],
  test: CD_TEST,
  sim: gateSim(400, 3, simExtra),
  ...own,
});

const PINS_QUAD = '1 1A · 2 1B · 3 1Y · 4 2A · 5 2B · 6 2Y · 7 GND · 8 3Y · 9 3A · 10 3B · 11 4Y · 12 4A · 13 4B · 14 VCC';
const PINS_HEX = '1 1A · 2 1Y · 3 2A · 4 2Y · 5 3A · 6 3Y · 7 GND · 8 4Y · 9 4A · 10 5Y · 11 5A · 12 6Y · 13 6A · 14 VCC';
const PINS_TRI = '1 1A · 2 1B · 3 2A · 4 2B · 5 2C · 6 2Y · 7 GND · 8 3Y · 9 3A · 10 3B · 11 3C · 12 1Y · 13 1C · 14 VCC';
const PINS_CDQ = '1 A · 2 B · 3 J · 4 K · 5 C · 6 D · 7 VSS · 8 E · 9 F · 10 L · 11 M · 12 G · 13 H · 14 VDD (J = A,B · K = C,D · L = E,F · M = G,H)';
const SIM_ICS = 'Bu entegrede 6 V üstü besleme için ayrıca uyarı verilmez.';
const SIM_R3 = 'Besleme 6,3 V’u aşarsa (74HC sınırı) uyarı verilir.';
const SIM_CD = 'Besleme 18,3 V’u aşarsa uyarı verilir; çıkış direncinin 400 Ω olması CD4000’in zayıf çıkışını yaklaşık olarak yansıtır, ama gerçek çıkış akımı besleme gerilimiyle değişir.';
const HC_LOGIC_TROUBLE = [
  ['Çıkış kendi kendine değişiyor, entegre ısınıyor', 'Kullanılmayan girişler boşta: GND’ye ya da VCC’ye bağla. Boşta CMOS girişi ara gerilimde kalır ve iki çıkış transistörünü birden iletime sokar.'],
  ['Hiçbir kapı çalışmıyor', 'Besleme pinleri (14 VCC, 7 GND) bağlı değil ya da entegre ters takılmış: çentiği kontrol et.'],
];

// ---------------------------------------------------------------- girişler: anahtar ve butonlar

export const MORE = {
  toggle: {
    overview: [
      'MTS-102, panel montajlı en yaygın kollu (toggle) anahtardır: üç lehim ucu vardır ve kol hangi yana yatırılırsa ortak uç (COM) karşı taraftaki uca bağlanır (ON-ON, SPDT). Kolun iki konumu da kararlıdır; bırakınca yerinde kalır. Bu yüzden mod seçimi, kaynak seçimi (pil / adaptör), merdiven otomatiği gibi iki yerden kontrol devreleri ve “çalış / programla” anahtarları için uygundur.',
      'Gövdenin içinde, kolun ucundaki yaylı bir piston bir kontak köprüsünü (ya da sallanan bir kontak kolunu) iter. Kol orta noktayı geçtiği anda yay köprüyü hızla diğer tarafa devirir; kontaklar gümüş kaplamalı pirinçtir. Aynı ailede MTS-101 (SPST, ON-OFF, 2 uç), MTS-103 (ON-OFF-ON, orta konum boşta), MTS-202 (DPDT, 6 uç) ve yaylı geri dönen (MON) türleri vardır.',
      'Gövdedeki “6 A 125 V AC / 3 A 250 V AC” değeri dirençli yük ve alternatif akım içindir. Doğru akımda ark kendiliğinden sönmediği için güvenli akım belirgin düşer (birkaç amper, 12 – 24 V); motor, lamba ve bobin gibi ilk anda büyük akım çeken yüklerde anma akımının yarısını aşmamak iyi bir kuraldır. Mikrodenetleyici girişlerinde ise akım mikroamper seviyesindedir; bu durumda gümüş kontak yüzeyindeki oksit tabakası sorun çıkarabilir, altın kaplamalı türler tercih edilir.',
    ],
    absmax: [
      ['Kontak akımı (dirençli yük)', '6 A 125 V AC · 3 A 250 V AC'],
      ['Kontak direnci (yeni)', '≤ 20 mΩ'],
      ['Yalıtım direnci', '≥ 1000 MΩ (500 V DC)'],
      ['Dayanma gerilimi (uçlar arası / gövde)', '1500 V AC, 1 dk'],
      ['Çalışma sıcaklığı', '−20 … +85 °C'],
      ['Lehim', '350 °C, en çok 3 s (gövde termoplastiktir)'],
    ],
    elec: [
      ['Kontak direnci', 'yeni, 1 A DC', '—', '10', '20', 'mΩ'],
      ['Mekanik ömür', '—', '—', '30 000', '—', 'çevrim'],
      ['Elektriksel ömür', 'anma yükünde', '—', '10 000', '—', 'çevrim'],
      ['Çalıştırma kuvveti', '—', '—', '≈ 10', '—', 'N'],
      ['Kontak sıçraması', 'geçiş anında', '—', '1 – 5', '10', 'ms'],
    ],
    package: [
      ['Gövde', '≈ 13 × 8 × 10 mm (somun altı)'],
      ['Panel deliği', 'Ø6 mm (M6 × 0,75 dişli boyun), somun + rondela ile'],
      ['Kol', 'Metal, ≈ 10 mm'],
      ['Uçlar', '3 lehim ucu (MTS-102), aralık ≈ 4,7 mm'],
    ],
    formulas: [
      { name: 'Kontak kaybı', expr: 'P = I² · Rkontak', note: 'Kontak direnci yaşlandıkça artar; yüksek akımda ısınma buradan gelir.' },
      { name: 'Kontak üstündeki gerilim düşümü', expr: 'ΔV = I · Rkontak', note: '4 A ve 20 mΩ’da 80 mV: düşük gerilimli beslemelerde hesaba kat.' },
      { name: 'Endüktif yükte açma gerilimi', expr: 'V = L · di/dt', note: 'Bobini kesen anahtarda ark oluşur; DC’de diyot ya da RC söndürücü kullan.' },
      { name: 'Pull-up ile okuma akımı', expr: 'I = VCC / Rpull', note: '10 kΩ ve 5 V’ta 0,5 mA: gümüş kontağın oksidini delmek için birkaç mA daha güvenlidir.' },
    ],
    example: {
      title: '12 V LED şeridi için kollu anahtarın ısınması',
      given: ['Yük: 12 V LED şeridi, 4 A', 'Anahtar: MTS-102, kontak direnci en kötü 20 mΩ'],
      steps: [
        'Kontak üstündeki gerilim düşümü: ΔV = 4 A · 0,02 Ω = 0,08 V (şerit 11,92 V görür).',
        'Kontakta harcanan güç: P = 4² · 0,02 = 0,32 W. Küçük gövdede bu ısı birkaç derece sıcaklık artışı demektir.',
        'Akım DC’dir: 6 A’lik değer AC içindir, DC’de açarken ark daha uzun sürer. 4 A, DC için sınırdadır.',
      ],
      result: '4 A DC’de çalışır ama sınırda: 0,32 W kayıp. Sürekli yük için 10 A’lik anahtar ya da anahtarla sürülen bir MOSFET daha güvenlidir.',
    },
    code: {
      lang: 'cpp',
      title: 'Kollu anahtarla mod seçimi (Arduino)',
      src: `// COM ucu GND'ye, A ucu D2'ye, B ucu D3'e bağlı; iç pull-up açık.
const int UC_A = 2, UC_B = 3;
const int LED = 13;

void setup() {
  pinMode(UC_A, INPUT_PULLUP);
  pinMode(UC_B, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  // COM hangi uca bağlıysa o uç LOW okunur
  bool modA = digitalRead(UC_A) == LOW;
  digitalWrite(LED, modA ? HIGH : LOW);
  Serial.println(modA ? "Mod A" : "Mod B");
  delay(300);
}`,
    },
    test: [
      'Multimetreyi süreklilik (bip) ya da 200 Ω kademesine al.',
      'Kol bir yanda iken COM ile karşı taraftaki uç arasında ≈ 0 Ω (bip), COM ile diğer uç arasında açık devre (OL) okunmalı.',
      'Kolu çevir: okumalar yer değiştirmeli. İki uç da aynı anda bağlıysa ya da hiçbiri bağlı değilse anahtar bozuktur.',
      'Kolu yavaşça oynatırken direnç dalgalanıyorsa kontaklar oksitlenmiş ya da yanmıştır.',
    ],
    trouble: [
      ['Anahtar çevrildiğinde Arduino birkaç kez değişiklik görüyor', 'Kontak sıçraması: yazılımda 20 – 50 ms bekle ya da 10 kΩ + 100 nF RC süzgeç ekle.'],
      ['Hiçbir konumda okuma değişmiyor', 'COM ucu orta bacaktır; COM yerine A ya da B GND’ye bağlanmış olabilir. Uçları süreklilikle kontrol et.'],
      ['Yük bağlıyken anahtar ısınıyor', 'Akım DC’de anahtarın sınırını aşıyor ya da kontak yanmış. Daha büyük anahtar ya da MOSFET/röle kullan.'],
      ['Lehimden sonra kol sıkışıyor ya da boşta kalıyor', 'Termoplastik gövde lehim ısısıyla yumuşamış: ucu önceden kalayla, 3 s’den kısa lehimle.'],
      ['Motoru keserken kıvılcım çıkıyor', 'Endüktif yük: motora paralel diyot (DC) ya da kontaklara 100 Ω + 100 nF söndürücü koy.'],
    ],
    equiv: [
      ['MTS-101 (SPST, ON-OFF)', 'Yalnız aç/kapa gerekiyorsa; iki uçlu.'],
      ['MTS-103 (ON-OFF-ON)', 'Orta konumda iki uç da boşta: üç konumlu seçim (ileri / dur / geri).'],
      ['MTS-202 (DPDT)', 'İki bağımsız SPDT tek kolla: motor yönünü çevirmek ya da iki hattı birlikte anahtarlamak.'],
      ['Sürgülü anahtar (SS-12D00)', 'Breadboard’a doğrudan takılır, ucuz; akım sınırı 0,3 – 0,5 A.'],
    ],
    sim: 'Simülatör kollu anahtarı ideal SPDT olarak çözer: seçili konumda COM ile A ya da B arasında 1 mΩ direnç, diğer uç tamamen açık devredir. Konum çift tıklamayla anında değişir; kontak sıçraması, kesme anındaki ark, kontak ısınması, akım/gerilim sınırı ve oksitlenme modellenmez, bu yüzden aşırı akımda uyarı ya da yanma da yoktur.',
  },

  rocker: {
    overview: [
      'KCD1, cihazların arkasında ya da uzatma kablolarında gördüğümüz tahterevalli tipi (rocker) açma-kapama anahtarıdır. Ön yüzde “I” (açık) ve “O” (kapalı) işaretleri bulunur; dikdörtgen gövde 21 × 15 mm’lik panel deliğine kenarlarındaki plastik tırnaklarla oturur, vida gerekmez. KCD1-101 iki uçlu SPST’dir; KCD1-102 üç uçlu (ON-ON) ve KCD1-104/KCD1-101N gibi ışıklı türleri vardır.',
      'İçeride, düğmenin altındaki yaylı bir pim kontak yayını (bıçağı) bir pivot üzerinde sallar; düğme orta noktayı geçince bıçak aniden diğer konuma geçer ve iki uç arasındaki gümüş kontaklar birleşir ya da ayrılır. Işıklı türlerde içerideki neon lamba ya da direnç + LED üçüncü uç üzerinden beslenir; bu tür anahtarlar mutlaka doğru uç sırasıyla bağlanmalıdır.',
      'Gövdedeki “6 A 250 V AC” (çoğu üründe “10 A 125 V AC”) değeri dirençli yük ve şebeke gerilimi içindir. DC’de ark sönmediği için akım değeri düşer; motorlu ve kapasitif girişli (anahtarlamalı güç kaynağı) yüklerde ilk an akımı birkaç katına çıkar. Şebekede kullanırken faz hattını anahtarla, uçları makaronla yalıt ve anahtarı sigortadan sonra bağla.',
    ],
    absmax: [
      ['Kontak akımı (dirençli, AC)', '6 A 250 V AC · 10 A 125 V AC'],
      ['Kontak direnci (yeni)', '≤ 50 mΩ'],
      ['Yalıtım direnci', '≥ 100 MΩ (500 V DC)'],
      ['Dayanma gerilimi', '1500 V AC, 1 dk'],
      ['Çalışma sıcaklığı', '−25 … +85 °C'],
    ],
    elec: [
      ['Kontak direnci', 'yeni, 1 A', '—', '20', '50', 'mΩ'],
      ['Mekanik ömür', '—', '—', '50 000', '—', 'çevrim'],
      ['Elektriksel ömür', '6 A 250 V AC', '—', '10 000', '—', 'çevrim'],
      ['Çalıştırma kuvveti', '—', '—', '≈ 5 – 8', '—', 'N'],
    ],
    package: [
      ['Gövde ön yüzü', '≈ 21 × 15 mm (çerçeve dahil ≈ 25 × 21 mm)'],
      ['Panel deliği', '19 × 13 mm, panel kalınlığı 1 – 2 mm (tırnaklı)'],
      ['Uçlar', '2 adet 4,8 mm faston (KCD1-101), lehimlenebilir'],
      ['Derinlik', '≈ 20 mm (uçlar dahil)'],
    ],
    formulas: [
      { name: 'Yük akımı', expr: 'I = P / V', note: '230 V’ta 1000 W’lık ısıtıcı ≈ 4,35 A çeker.' },
      { name: 'Kontak kaybı', expr: 'P = I² · Rkontak', note: 'Anma akımına yakın sürekli yüklerde anahtarın ısınmasını belirler.' },
      { name: 'Güvenlik payı', expr: 'Iyük ≤ 0,8 · Ianma (dirençli) · ≤ 0,3 – 0,5 · Ianma (motor, lamba, SMPS)', note: 'İlk an akımı yüksek yüklerde kontaklar kaynak yapabilir.' },
    ],
    example: {
      title: '230 V 1000 W ısıtıcı için KCD1 yeterli mi?',
      given: ['Yük: 1000 W dirençli ısıtıcı, 230 V AC', 'Anahtar: KCD1-101, 6 A 250 V AC, kontak direnci ≤ 50 mΩ'],
      steps: [
        'Akım: I = P / V = 1000 / 230 ≈ 4,35 A. 6 A’in %72’si: dirençli yük için kabul edilebilir.',
        'En kötü kontak kaybı: P = 4,35² · 0,05 ≈ 0,95 W; tipik 20 mΩ’da ≈ 0,38 W. Küçük plastik gövde için sürekli 1 W fazladır.',
        'Isıtıcı saatlerce açık kalacağından payı büyük tutmak gerekir: 10 A’lik (KCD4 gibi) daha büyük bir anahtar seçilir.',
      ],
      result: 'Kısa süreli kullanımda çalışır ama sürekli 4,35 A için sınırda (≈ 0,4 – 0,95 W kontak kaybı); 10 A’lik anahtar önerilir.',
    },
    test: [
      'Cihazın fişini çek. Multimetreyi süreklilik kademesine al.',
      '“I” konumunda iki uç arasında bip (≈ 0 Ω), “O” konumunda açık devre (OL) okunmalı.',
      'Işıklı türde lamba ucunun yerini (genellikle farklı renkli ya da işaretli) belirle; lamba ucu ile faz arasında birkaç yüz kΩ – MΩ okunur.',
      'Düğmeyi birkaç kez çevir: direnç her seferinde 0,1 Ω’un altında kalmalı; dalgalanıyorsa kontak yanmıştır.',
    ],
    trouble: [
      ['Anahtar ısınıyor, plastik kararmış', 'Akım sınırda ya da kontaklar ark yüzünden yanmış: anahtarı değiştir, daha yüksek akımlı model seç.'],
      ['Kapattığın halde cihaz çalışıyor', 'Kontaklar ilk an akımıyla kaynak yapmış olabilir (SMPS, motor). Daha büyük anahtar ya da NTC ile yumuşak başlatma kullan.'],
      ['Işıklı anahtarın lambası yanmıyor', 'Lamba ucu nötre bağlanmamış ya da faz–nötr yer değiştirmiş; ürünün bağlantı şemasına bak.'],
      ['Anahtar panelden çıkıyor', 'Panel deliği büyük ya da panel çok kalın; tırnaklar 1 – 2 mm panel için tasarlanmıştır.'],
    ],
    equiv: [
      ['KCD1-102 (SPDT, 3 uç)', 'İki konumda iki farklı hattı seçmek için.'],
      ['KCD4 (DPST, 4 uç, ışıklı)', 'Faz ve nötrü birlikte kesen, 15 – 16 A’lik büyük şalter.'],
      ['MTS-101 kollu anahtar', 'Daha küçük panel deliği (Ø6 mm), metal kol.'],
      ['Röle + küçük anahtar', 'Yüksek akımlı yükü küçük bir anahtarla uzaktan kumanda etmek için.'],
    ],
    sim: 'Simülatör rocker anahtarı iki uçlu ideal bir anahtar olarak çözer: “I” konumunda 1 mΩ direnç, “O” konumunda açık devre; varsayılan konum kapalıdır ve çift tıklamayla değişir. Kontak kaybı ısıya dönüşmez, akım/gerilim sınırı denetlenmez; ark, kontak kaynaması, sıçrama ve ışıklı türlerin lambası modellenmez.',
  },

  microswitch: {
    overview: [
      'Mikro switch (KW11-3Z gibi), çok küçük bir kol hareketiyle kesin bir anahtarlama yapan çabuk tetikli (snap-action) sınır anahtarıdır. Üç ucu vardır: COM (ortak), NC (normalde kapalı) ve NO (normalde açık). Kol serbestken COM–NC bağlıdır; kol çalışma noktasına kadar itilince COM–NO’ya geçer. 3D yazıcı ve CNC eksen sonlarında, kapı ve kapak algılamada, robot tamponlarında ve kartuş/kağıt algılamada kullanılır.',
      'İçerideki yay bir “bükülmüş yaprak” (tongue) yapısındadır: kol, yayın ortasını yavaşça iter, belirli bir noktada yay kararsız hale gelir ve hareketli kontak çok hızlı biçimde karşı tarafa atlar. Bu sayede geçiş hızı kolun hızından bağımsızdır, kontak sıçraması ve ark kısa sürer. Çalışma noktası ile bırakma noktası arasında küçük bir fark (hareket farkı, histerezis) vardır; kol bu iki nokta arasında titreşse bile çıkış kararsız olmaz.',
      'Kol türleri: düz kol, makaralı kol (KW11-3Z — kayan bir yüzey ya da kamla çalışır) ve uzun tel kol. Uzun kol daha az kuvvetle çalışır ama hassasiyeti düşer. Mikrodenetleyici ile güvenli kullanım için NC bağlantısı tercih edilir: kablo koparsa giriş “basılı” görünür ve makine durur (fail-safe).',
    ],
    absmax: [
      ['Kontak akımı', '5 A 125/250 V AC (dirençli)'],
      ['Kontak direnci (yeni)', '≤ 30 mΩ'],
      ['Yalıtım direnci', '≥ 100 MΩ (500 V DC)'],
      ['Dayanma gerilimi', '1000 V AC (uçlar arası), 1500 V AC (gövde)'],
      ['Çalışma sıcaklığı', '−25 … +85 °C'],
    ],
    elec: [
      ['Çalışma kuvveti (makaralı kol)', '—', '—', '≈ 0,5', '1,5', 'N'],
      ['Hareket farkı (histerezis)', 'kol ucunda', '—', '≈ 0,5', '—', 'mm'],
      ['Kontak direnci', 'yeni', '—', '15', '30', 'mΩ'],
      ['Kontak sıçraması', 'geçiş anında', '—', '< 1', '5', 'ms'],
      ['Mekanik ömür', '—', '—', '1 000 000', '—', 'çevrim'],
      ['Elektriksel ömür', '5 A 250 V AC', '—', '50 000', '—', 'çevrim'],
    ],
    package: [
      ['Gövde', '≈ 20 × 10 × 6,4 mm (KW11 boyutu)'],
      ['Montaj delikleri', '2 × Ø2,3 mm, aralık 9,5 mm'],
      ['Uçlar', '3 lehim/PCB ucu: COM, NC, NO (gövdede C, NC, NO yazılı)'],
      ['Kol', 'Makaralı, ≈ 16 mm'],
    ],
    formulas: [
      { name: 'NC bağlantıda sürekli akım', expr: 'I = VCC / Rpull', note: 'Kol serbestken akım hep akar; pil devrelerinde direnci büyük seç.' },
      { name: 'Pull-up direncinde güç', expr: 'P = VCC² / Rpull', note: 'Mikrovat seviyesindedir; seçimde asıl ölçüt gürültü bağışıklığıdır.' },
      { name: 'Durma mesafesi', expr: 'd = v · (tokuma + ttepki)', note: 'Eksen hızı v ile anahtarın tetiklenmesinden motorun durmasına kadar geçen yol.' },
    ],
    example: {
      title: '3D yazıcı sınır anahtarı: NC bağlantıda pull-up akımı',
      given: ['Kart: 3,3 V mikrodenetleyici', 'Bağlantı: COM → GND, NC → giriş, giriş 4,7 kΩ ile 3,3 V’a', 'Kol serbestken COM–NC kapalı'],
      steps: [
        'Kol serbestken giriş GND’ye çekilir: LOW. Akım I = 3,3 / 4700 ≈ 0,70 mA sürekli akar.',
        'Direnç gücü: P = 3,3² / 4700 ≈ 2,3 mW (1/4 W direnç için önemsiz).',
        'Kol basılınca NC açılır, giriş 4,7 kΩ ile 3,3 V’a çekilir: HIGH = “sınıra ulaşıldı”.',
        'Kablo koparsa NC hattı açık kalır ve giriş yine HIGH olur: kart bunu “sınırda” sayar ve motoru durdurur (güvenli arıza).',
      ],
      result: 'NC bağlantı 0,70 mA sürekli akım (2,3 mW) karşılığında kopuk kabloyu da algılar.',
    },
    code: {
      lang: 'cpp',
      title: 'Sınır anahtarıyla motoru durdurma (Arduino)',
      src: `// COM → GND, NO → D2 (iç pull-up). Kol basılınca D2 LOW olur.
const int SINIR = 2;
const int MOTOR = 9;   // transistör/MOSFET sürücüsüne

void setup() {
  pinMode(SINIR, INPUT_PULLUP);
  pinMode(MOTOR, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  if (digitalRead(SINIR) == LOW) {
    digitalWrite(MOTOR, LOW);          // sınıra gelindi: dur
    Serial.println("Sinir anahtari basili");
  } else {
    analogWrite(MOTOR, 150);           // yavaş ilerle
  }
  delay(10);
}`,
    },
    test: [
      'Multimetreyi süreklilik kademesine al; problardan birini COM’a koy.',
      'Kol serbestken COM–NC bip, COM–NO açık devre olmalı.',
      'Kolu yavaşça bastır: belirgin bir “tık” sesiyle COM–NO bağlanmalı, COM–NC açılmalı. Tık sesi yoksa yay kırılmış olabilir.',
      'Kolu yavaşça bırak: geri dönüş, basma noktasından biraz daha yukarıda (hareket farkı) olmalı.',
    ],
    trouble: [
      ['Eksen sınıra çarpıyor ama durmuyor', 'NO/NC yer değiştirmiş ya da yazılımda ters mantık: süreklilikle uçları doğrula, okumayı Seri Port’a yazdır.'],
      ['Motor çalışırken rastgele “sınır” algılanıyor', 'Uzun kablo motor gürültüsünü topluyor: pull-up’ı 1 – 4,7 kΩ’a düşür, 100 nF ekle, kabloyu bük (twisted pair).'],
      ['Kol bastırıldığı halde geçiş olmuyor', 'Kam ya da makara anahtarı çalışma noktasına kadar itmiyor: anahtarın yerini ayarla.'],
      ['Okuma bazen kesik kesik', 'Kontak oksidi ya da düşük akım: pull-up akımını birkaç mA yap ya da altın kontaklı model seç.'],
    ],
    equiv: [
      ['Optik sınır anahtarı (TCST2103 kart)', 'Temassız, sıçrama yok, aşınmaz; toz ve ışıktan etkilenebilir.'],
      ['Hall etkili sınır sensörü', 'Mıknatısla temassız algılama; kirli ortamlarda daha dayanıklı.'],
      ['Büyük mikro switch (V-15, 15 A)', 'Endüstriyel kapı ve makine güvenliği, şebeke yükünü doğrudan anahtarlamak.'],
      ['Reed anahtar', 'Kapalı cam tüp içinde, mıknatısla çalışır; kapı/pencere algılama.'],
    ],
    sim: 'Simülatör mikro switch’i ideal SPDT olarak çözer: kol serbestken COM–NC, basılıyken COM–NO arasında 1 mΩ direnç; diğer uç açık devredir. Basılı tutma ya da çift tıklama konumu anında değiştirir. Hareket farkı, çalışma kuvveti, kontak sıçraması, ark ve akım sınırı modellenmez.',
  },

  bigbutton: {
    overview: [
      '12 × 12 mm tact (dokunsal) buton, üstüne renkli yuvarlak kapak takılan, eğitim ve oyun kartlarında çok kullanılan anlık (momentary) bir butondur. Basılı tutulduğu sürece devreyi kapatır, bırakınca açar. Dört bacağı vardır ama karşılıklı ikişer bacak içeriden kısa devredir; bu yüzden elektriksel olarak iki uçlu bir anahtardır. Breadboard’un ortasındaki kanalın üstüne yerleştirilir.',
      'Gövdenin içinde, ortasında bir kontak bulunan PCB benzeri bir taban ve onun üstünde paslanmaz çelik bir kubbe (dome) vardır. Basınca kubbe “tık” sesiyle çöker ve ortadaki kontağı dış halkaya bağlar; bu çökme kullanıcıya dokunsal geri bildirim verir. Bırakınca kubbe kendi yayılımıyla eski biçimine döner. Kapaklar sadece mekanik bir eklentidir; elektriksel davranışı değiştirmez.',
      'Tact butonun kontak akımı küçüktür (tipik 50 mA, 12 V DC): yükü doğrudan anahtarlamak için değil, mikrodenetleyiciye ya da mantık girişine sinyal vermek için kullanılır. Basma ve bırakma sırasında kontak birkaç milisaniye sıçrar (bounce); yazılımda kenar sayılıyorsa bu sıçrama tek basışı birden fazla basış gibi gösterir.',
    ],
    absmax: [
      ['Kontak değeri', '50 mA 12 V DC (dirençli)'],
      ['Yalıtım direnci', '≥ 100 MΩ (250 V DC)'],
      ['Dayanma gerilimi', '250 V AC, 1 dk'],
      ['Çalışma sıcaklığı', '−25 … +70 °C'],
      ['Lehim', '260 °C, en çok 5 s'],
    ],
    elec: [
      ['Kontak direnci', 'yeni', '—', '50', '100', 'mΩ'],
      ['Basma kuvveti', '—', '—', '≈ 2,5', '—', 'N'],
      ['Basma yolu', '—', '—', '0,25', '—', 'mm'],
      ['Kontak sıçraması', 'basma / bırakma', '—', '1 – 5', '10', 'ms'],
      ['Ömür', '—', '—', '100 000', '—', 'basma'],
    ],
    package: [
      ['Gövde', '12 × 12 × 7,3 mm (kapaklı); kapak çapı ≈ 11,5 mm'],
      ['Bacaklar', '4 adet, aralık 12,5 × 5 mm; karşılıklı iki çift içeriden bağlı'],
      ['Breadboard', 'Kanalın üstüne takılır; aynı taraftaki iki bacak farklı uçlardır'],
    ],
    formulas: [
      { name: 'Pull-up akımı (basılıyken)', expr: 'I = VCC / Rpull', note: '10 kΩ ve 5 V’ta 0,5 mA.' },
      { name: 'RC süzgeç zaman sabiti', expr: 'τ = R · C', note: 'Sıçramayı yutacak kadar uzun (≥ 5 ms), basışı silmeyecek kadar kısa seçilir.' },
      { name: 'Eşiğe yükselme süresi', expr: 't = −τ · ln(1 − Veşik / VCC)', note: 'Bırakınca kondansatör pull-up üzerinden dolar; 0,6·VCC eşiği için t ≈ 0,92 τ.' },
    ],
    example: {
      title: 'Buton için pull-up ve RC sıçrama süzgeci',
      given: ['VCC = 5 V, Arduino girişi (HIGH eşiği ≈ 0,6·VCC = 3 V)', 'Pull-up R = 10 kΩ, butona paralel C = 100 nF'],
      steps: [
        'Basılıyken akan akım: I = 5 / 10 000 = 0,5 mA.',
        'Zaman sabiti: τ = 10 kΩ · 100 nF = 1 ms.',
        'Bırakınca girişin 3 V’a çıkma süresi: t = −1 ms · ln(1 − 0,6) ≈ 0,92 ms.',
        'Sıçrama 5 ms’ye kadar sürebileceğinden 1 ms kısa kalır: C = 1 µF (τ = 10 ms) ya da yazılımda 20 ms bekleme gerekir.',
      ],
      result: '10 kΩ / 100 nF yalnız ≈ 1 ms süzer; güvenli debounce için τ ≈ 10 ms (10 kΩ + 1 µF) ya da yazılım beklemesi.',
    },
    code: {
      lang: 'cpp',
      title: 'Buton basışlarını sayma (millis ile debounce)',
      src: `// Buton bir ucuyla D2'ye, diğer ucuyla GND'ye bağlı (iç pull-up).
const int BUTON = 2;
int sayac = 0;
int sonOkuma = HIGH, kararli = HIGH;
unsigned long sonDegisim = 0;

void setup() {
  pinMode(BUTON, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  int okuma = digitalRead(BUTON);
  if (okuma != sonOkuma) sonDegisim = millis();   // sıçrama: süreyi baştan say
  if (millis() - sonDegisim > 20 && okuma != kararli) {
    kararli = okuma;
    if (kararli == LOW) {                          // basış kenarı
      sayac++;
      Serial.println(sayac);
    }
  }
  sonOkuma = okuma;
}`,
    },
    test: [
      'Multimetreyi süreklilik kademesine al. Dört bacaktan hangilerinin içeriden bağlı olduğunu bul: basmadan bip veren iki bacak aynı uçtur.',
      'Farklı uçlara ait iki bacak arasında basmadan açık devre (OL), basınca bip okunmalı.',
      'Basılı tutarken direnç 0,1 Ω’un altında olmalı; birkaç ohm ve dalgalanıyorsa kontak kirlenmiştir.',
    ],
    trouble: [
      ['Buton hep basılı okunuyor', 'Buton breadboard’a 90° yanlış takılmış: içeriden bağlı iki bacak devrenin iki ucuna gelmiş. Butonu çevir ya da çapraz bacakları kullan.'],
      ['Bir basışta sayaç 2 – 3 artıyor', 'Kontak sıçraması: yazılımda 20 ms bekle ya da RC süzgeç + Schmitt girişli kapı (74HC14) kullan.'],
      ['Basmadığın halde rastgele değişiyor', 'Giriş boşta: INPUT_PULLUP kullan ya da 10 kΩ pull-up/pull-down ekle.'],
      ['Kapak düşüyor', 'Kapak, buton milinin kare ucuna oturur; kapak tipi butonun mil ölçüsüne (12 × 12 için uygun) uymalı.'],
    ],
    equiv: [
      ['6 × 6 mm tact buton', 'Daha küçük, kapaksız; aynı bağlantı.'],
      ['Arcade buton (Ø24 / Ø30 mm)', 'Büyük, mikro switch’li; oyun konsolları ve kumanda masaları.'],
      ['Kapasitif dokunmatik modül (TTP223)', 'Mekanik aşınma ve sıçrama yok; çıkışı doğrudan HIGH/LOW.'],
      ['Panel tipi buton (PBS-110)', 'Ø7 mm panel deliğine somunla takılır, kutulu projeler için.'],
    ],
    sim: 'Simülatör büyük butonu iki uçlu ideal bir anahtar olarak çözer: basılıyken iki uç arasında 1 mΩ direnç, bırakılınca açık devre; kapak rengi yalnız görünümü değiştirir. Parça iki uçlu çizilir; gerçek butonun içeriden bağlı bacak çiftleri bu iki uca karşılık gelir. Kontak sıçraması üretilmez (yazılımdaki debounce kodu yine de doğru çalışır), kontak akımı sınırı ve basma kuvveti modellenmez.',
  },

  uno: {
    overview: [
      'Arduino Uno R3, Microchip (eski Atmel) ATmega328P mikrodenetleyicisi üzerine kurulu, 5 V mantıkla çalışan en yaygın eğitim kartıdır. İşlemci 8 bitlik AVR çekirdeğidir ve 16 MHz saatle (kart üstündeki seramik rezonatör) saniyede yaklaşık 16 milyon komut işler. Belleği küçüktür: 32 KB Flash (0,5 KB’ını Optiboot önyükleyicisi kullanır), 2 KB SRAM ve 1 KB EEPROM. Bu yüzden büyük diziler ve uzun String’ler hızla belleği tüketir; sabit metinler F() ile Flash’ta tutulur.',
      'Kartta ikinci bir mikrodenetleyici, ATmega16U2, USB–seri dönüştürücü olarak çalışır: bilgisayar Uno’yu bir COM portu olarak görür, D0 (RX) ve D1 (TX) pinleri bu hatla paylaşılır. Haberleşme birimleri: bir donanım UART’ı (D0/D1), I2C (A4 = SDA, A5 = SCL; R3 başlığında ayrıca SDA/SCL pinleri), SPI (D10 SS, D11 MOSI, D12 MISO, D13 SCK) ve iki harici kesme (D2 = INT0, D3 = INT1). Üç zamanlayıcı vardır: Timer0 millis()/delay() ve D5/D6 PWM’i (≈ 980 Hz), Timer1 D9/D10 (≈ 490 Hz, Servo kütüphanesi bunları kullanır), Timer2 D3/D11 (≈ 490 Hz, tone() bunları etkiler).',
      'Besleme üç yoldan gelir: USB (5 V, kart üstünde 500 mA’lik çoklu sigorta), DC jak ya da VIN pini (önerilen 7 – 12 V; kart üstündeki 5 V doğrusal regülatörden geçer) ve doğrudan 5V pini (regülatör atlanır, dikkat ister). 3V3 pini ayrı bir küçük regülatörden gelir ve yalnız ≈ 50 mA verir. Pin başına önerilen akım 20 mA’dir; 40 mA mutlak sınırdır ve tüm pinlerin toplamı 200 mA’i geçmemelidir.',
    ],
    specsMore: [
      ['Mikrodenetleyici', 'ATmega328P (8 bit AVR), 16 MHz'],
      ['Bellek', '32 KB Flash (0,5 KB önyükleyici) · 2 KB SRAM · 1 KB EEPROM'],
      ['USB–seri', 'ATmega16U2, USB-B soketi'],
      ['Haberleşme', 'UART (D0/D1) · I2C (A4/A5) · SPI (D10–D13)'],
      ['Harici kesme', 'D2 (INT0), D3 (INT1); tüm pinlerde pin değişim kesmesi'],
      ['Besleme girişi', 'USB 5 V · DC jak / VIN 7 – 12 V (sınır 6 – 20 V)'],
    ],
    absmax: [
      ['Pin başına DC akım', '40 mA (önerilen ≤ 20 mA)'],
      ['VCC + GND pinlerinden toplam akım', '200 mA'],
      ['G/Ç pin gerilimi', '−0,5 … VCC + 0,5 V (5 V kartta 5,5 V)'],
      ['ATmega328P besleme (VCC)', '6 V'],
      ['VIN / DC jak', '20 V (önerilen 7 – 12 V; 12 V üstünde regülatör ısınır)'],
      ['USB akımı', '500 mA (kart üstü çoklu sigorta atar)'],
      ['3V3 pini', '50 mA'],
    ],
    elec: [
      ['Giriş HIGH eşiği VIH', 'VCC = 5 V', '3,0', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'VCC = 5 V', '—', '—', '1,5', 'V'],
      ['Çıkış HIGH VOH', 'IOH = −20 mA', '4,2', '—', '—', 'V'],
      ['Çıkış LOW VOL', 'IOL = 20 mA', '—', '—', '0,9', 'V'],
      ['İç pull-up direnci', '—', '20', '—', '50', 'kΩ'],
      ['ADC çözünürlüğü', 'AREF = 5 V', '—', '4,9', '—', 'mV/adım'],
      ['analogRead süresi', '125 kHz ADC saati', '—', '≈ 112', '—', 'µs'],
      ['Kart akımı (yüksüz)', 'USB, 5 V', '—', '≈ 45', '—', 'mA'],
    ],
    package: [
      ['Kart ölçüsü', '68,6 × 53,4 mm, ≈ 25 g'],
      ['Montaj delikleri', '4 adet Ø3,2 mm'],
      ['Başlıklar', 'Dişi 2,54 mm; D7–D8 arasında 4 mm’lik standart dışı boşluk (shield uyumu)'],
      ['Soketler', 'USB-B, 5,5 × 2,1 mm DC jak (orta +), 6 pinli ICSP'],
    ],
    formulas: [
      { name: 'ADC → gerilim', expr: 'V = okuma · 5 V / 1023', note: '10 bit: 0 – 1023. Referans VCC’dir; USB gerilimi 4,8 V’a düşerse ölçüm de kayar.' },
      { name: 'LED direnci', expr: 'R = (5 V − Vf) / I', note: 'Pin iç direnci ≈ 25 Ω’dur; 20 mA’de çıkış ≈ 4,5 V’a düşer.' },
      { name: 'PWM ortalama gerilimi', expr: 'Vort = 5 V · değer / 255', note: 'analogWrite(pin, değer): D3, D5, D6, D9, D10, D11.' },
      { name: 'Regülatör kaybı (VIN ile)', expr: 'P = (VIN − 5) · Iyük', note: '12 V’ta 200 mA → 1,4 W: SOT-223 regülatör ısınır.' },
    ],
    example: {
      title: 'Üç LED’i doğrudan pinlerden sürmek',
      given: ['Kırmızı LED, Vf ≈ 2,0 V, seri 220 Ω', 'Pin iç direnci ≈ 25 Ω (simülatördeki değer)', 'Üç LED aynı anda yanıyor'],
      steps: [
        'Bir LED’in akımı: I = (5 − 2,0) / (220 + 25) ≈ 12,2 mA (20 mA önerilen sınırın altında).',
        'Üç LED toplamı: 3 · 12,2 ≈ 36,7 mA; 200 mA’lik toplam sınırın çok altında.',
        'Aynı pine 220 Ω yerine 47 Ω takılsaydı: I = 3,0 / 72 ≈ 42 mA → 40 mA mutlak sınır aşılır.',
      ],
      result: '220 Ω ile LED başına ≈ 12,2 mA, toplam ≈ 36,7 mA: güvenli.',
    },
    code: {
      lang: 'cpp',
      title: 'Potansiyometreyle LED parlaklığı ve seri port',
      src: `// Potansiyometre orta ucu A0'a, LED (+220 Ω) D9'a (PWM) bağlı.
const int POT = A0;
const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int okuma = analogRead(POT);              // 0..1023
  float volt = okuma * 5.0 / 1023.0;
  analogWrite(LED, map(okuma, 0, 1023, 0, 255));
  Serial.print("ADC: ");
  Serial.print(okuma);
  Serial.print("  Gerilim: ");
  Serial.println(volt);
  delay(200);
}`,
    },
    test: [
      'USB’ye tak: yeşil ON LED’i yanmalı; L LED’i (D13) fabrikada yüklü Blink ile yanıp söner.',
      'Multimetreyle 5V–GND arasını ölç: USB’de 4,6 – 5,1 V; 3V3–GND ≈ 3,3 V olmalı.',
      'Blink örneğini yükle. Yükleme başarısızsa doğru kart (Arduino Uno) ve port seçili mi, D0/D1’e bir şey bağlı mı kontrol et.',
      'Bir pini sırayla HIGH/LOW yazıp multimetreyle ölç: 5 V / 0 V okunmalı. Hiç değişmeyen pin aşırı akımdan zarar görmüş olabilir.',
    ],
    trouble: [
      ['Kod yüklenmiyor (avrdude: not in sync)', 'Yanlış port ya da kart seçimi; D0/D1’e bağlı modül UART’ı meşgul ediyor. Bağlantıyı yüklerken çıkar.'],
      ['Kart kendiliğinden yeniden başlıyor', 'Servo/motor 5V pininden besleniyor ve gerilim çöküyor: yükü ayrı kaynaktan besle, GND’leri birleştir.'],
      ['analogRead değerleri oynuyor', 'Giriş boşta ya da kaynak direnci yüksek (> 10 kΩ): bölücüyü küçült, girişe 100 nF koy, birkaç okumanın ortalamasını al.'],
      ['Program bir süre sonra donuyor', 'SRAM (2 KB) doldu: büyük dizileri küçült, sabit metinleri F("...") ile yaz, String yerine char dizisi kullan.'],
      ['Regülatör çok ısınıyor', 'VIN’e 12 V üstü verilmiş ya da 5V pininden çok akım çekiliyor: 7 – 9 V adaptör ya da harici 5 V regülatör kullan.'],
    ],
    equiv: [
      ['Arduino Nano', 'Aynı ATmega328P; breadboard’a takılır, A6/A7 ek analog girişleri var.'],
      ['Arduino Mega 2560', '54 dijital, 16 analog pin, 256 KB Flash, 8 KB SRAM, 4 UART: çok pinli projeler.'],
      ['Arduino Uno R4 Minima / WiFi', 'Renesas RA4M1 (32 bit, 48 MHz), 256 KB Flash, 32 KB SRAM, 14 bit ADC, DAC; yine 5 V.'],
      ['ESP32 DevKit', 'Wi-Fi/Bluetooth, 240 MHz çift çekirdek; ama 3,3 V mantık.'],
    ],
    sim: 'Simülatör kodu C yorumlayıcısında çalıştırır; her deyim ≈ 4 µs simülasyon süresi harcar, bu yüzden sıkı döngüler gerçek karttan yavaştır. Çıkış pini 25 Ω iç dirençli 5 V/0 V kaynak, INPUT_PULLUP 35 kΩ’luk pull-up’tır; girişe HIGH yazmak gerçek AVR’deki gibi pull-up’ı açar. digitalRead 0,6·VCC üstünü HIGH, 0,3·VCC altını LOW okur, arada son değeri korur; boşta giriş LOW okunur (gerçekte rastgeledir). analogRead ideal ve gürültüsüzdür (V/5 · 1023). 5V ve 3V3 pinleri ideal kaynaktır (3V3’ün 50 mA sınırı yok); VIN/DC jak beslemesi modellenmez, kart USB’den beslenmiş sayılır. Pin akımı 40 mA’i, toplam USB akımı 0,5 A’i aşarsa uyarı verilir. PWM D3, D5, D6, D9, D10, D11’de; diğer pinlerde analogWrite ≥ 128 için HIGH yazar. Zamanlayıcı çakışmaları (Servo – D9/D10, tone – D3/D11), EEPROM ve uyku modları modellenmez.',
  },

  nano: {
    overview: [
      'Arduino Nano, Uno ile aynı ATmega328P mikrodenetleyicisini (16 MHz, 32 KB Flash, 2 KB SRAM, 1 KB EEPROM, 5 V) 45 × 18 mm’lik, breadboard’a doğrudan takılan bir karta sığdırır. Kod, kütüphaneler ve pin numaraları Uno ile aynıdır; tek fark iki ek analog giriştir: A6 ve A7 yalnız analog giriştir, dijital G/Ç ya da pull-up olarak kullanılamaz.',
      'Özgün Nano 3.x’te USB–seri dönüştürücü FTDI FT232RL ve Mini-USB soketi vardır; yaygın klonlar CH340G kullanır ve bilgisayarda ayrı sürücü isteyebilir. Eski klonlarda “eski önyükleyici” (ATmega328P (Old Bootloader)) seçilmeden kod yüklenmez. Haberleşme birimleri Uno ile aynıdır: UART D0/D1, I2C A4/A5, SPI D10–D13, harici kesme D2/D3, PWM D3, D5, D6, D9, D10, D11.',
      'Besleme: Mini-USB (5 V, Schottky diyot üzerinden), VIN pini (önerilen 7 – 12 V, kart üstündeki küçük 5 V regülatörden geçer) ya da doğrudan 5V pini. Regülatör Uno’dakinden küçüktür; VIN’den 12 V verip 100 mA’den fazla çekmek onu hızla ısıtır. Özgün kartta 3V3 pini FT232RL’nin iç regülatöründen gelir ve yalnız ≈ 50 mA verir; klonlarda bu pin farklı kaynaktan gelebilir.',
    ],
    specsMore: [
      ['Mikrodenetleyici', 'ATmega328P (8 bit AVR), 16 MHz'],
      ['Bellek', '32 KB Flash (2 KB önyükleyici, eski sürüm) · 2 KB SRAM · 1 KB EEPROM'],
      ['Analog giriş', '8 (A0–A7); A6 ve A7 yalnız analog'],
      ['USB–seri', 'FT232RL (özgün) / CH340G (klon), Mini-USB'],
      ['Haberleşme', 'UART (D0/D1) · I2C (A4/A5) · SPI (D10–D13)'],
      ['Besleme girişi', 'USB 5 V · VIN 7 – 12 V (sınır 6 – 20 V)'],
    ],
    absmax: [
      ['Pin başına DC akım', '40 mA (önerilen ≤ 20 mA)'],
      ['VCC + GND pinlerinden toplam akım', '200 mA'],
      ['G/Ç pin gerilimi', '−0,5 … VCC + 0,5 V'],
      ['VIN', '20 V (önerilen 7 – 12 V)'],
      ['3V3 pini (FT232RL)', '≈ 50 mA'],
    ],
    elec: [
      ['Giriş HIGH eşiği VIH', 'VCC = 5 V', '3,0', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'VCC = 5 V', '—', '—', '1,5', 'V'],
      ['Çıkış HIGH VOH', 'IOH = −20 mA', '4,2', '—', '—', 'V'],
      ['Çıkış LOW VOL', 'IOL = 20 mA', '—', '—', '0,9', 'V'],
      ['İç pull-up direnci', '—', '20', '—', '50', 'kΩ'],
      ['ADC çözünürlüğü', 'AREF = 5 V', '—', '4,9', '—', 'mV/adım'],
      ['Kart akımı (yüksüz)', 'USB, 5 V', '—', '≈ 20', '—', 'mA'],
    ],
    package: [
      ['Kart ölçüsü', '45 × 18 mm, ≈ 7 g'],
      ['Başlıklar', '2 × 15 erkek pin, 2,54 mm; sıralar arası 15,24 mm (0,6")'],
      ['Breadboard', 'Ortadaki kanalın iki yanına takılır; her yanda 2 sıra boş kalır'],
      ['Soketler', 'Mini-USB (klonlarda bazen Micro-USB / USB-C), 6 pinli ICSP'],
    ],
    formulas: [
      { name: 'ADC → gerilim', expr: 'V = okuma · 5 V / 1023', note: 'A0–A7; A6/A7 yalnız analogRead ile okunur.' },
      { name: 'VIN regülatör kaybı', expr: 'P = (VIN − 5) · I', note: 'Küçük SOT-223 regülatör ≈ 0,5 – 1 W’ta çok ısınır.' },
      { name: 'Pil ömrü', expr: 't ≈ kapasite (mAh) / I (mA)', note: 'Doğrusal regülatör fazla gerilimi ısıya çevirir; akım VIN’den aynen çekilir.' },
    ],
    example: {
      title: '9 V pille VIN’den besleme',
      given: ['VIN = 9 V (alkalin pil, ≈ 500 mAh)', 'Toplam akım: kart + sensörler = 60 mA'],
      steps: [
        'Regülatör kaybı: P = (9 − 5) · 0,06 = 0,24 W; küçük regülatör için kabul edilebilir.',
        'Doğrusal regülatörde giriş akımı çıkış akımına eşittir: pilden 60 mA çekilir.',
        'Pil ömrü: t ≈ 500 mAh / 60 mA ≈ 8,3 saat (9 V pilin gerilimi hızla düştüğü için gerçekte daha kısa).',
      ],
      result: 'Regülatör 0,24 W ısıtır, pil ≈ 8 saat dayanır; uzun süre için 4 × AA ya da Li-ion + 5 V dönüştürücü daha verimlidir.',
    },
    code: {
      lang: 'cpp',
      title: 'A6 ile pil gerilimini izleme',
      src: `// Pil (+) 10 kΩ / 10 kΩ bölücüyle A6'ya; bölücü orta noktası A6.
// A6 yalnız analog giriştir: pinMode/digitalWrite yapılamaz.
const int PIL = A6;
const int LED = 13;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  float v = analogRead(PIL) * 5.0 / 1023.0 * 2.0;  // bölücü 1/2
  Serial.print("Pil: ");
  Serial.println(v);
  digitalWrite(LED, v < 7.0 ? HIGH : LOW);          // pil zayıf uyarısı
  delay(500);
}`,
    },
    test: [
      'USB’ye tak: güç LED’i yanmalı. Bilgisayar yeni bir COM portu görmüyorsa kabloyu (yalnız şarj kablosu olabilir) ve CH340 sürücüsünü kontrol et.',
      '5V–GND arasını ölç: ≈ 4,6 – 4,8 V (USB diyotu ≈ 0,3 V düşürür).',
      'Blink yükle; klon kartta hata alırsan “ATmega328P (Old Bootloader)” seçeneğini dene.',
      'A6’ya 3,3 V verip analogRead ile ≈ 675 okunduğunu doğrula.',
    ],
    trouble: [
      ['Kod yüklenmiyor', 'Klonda eski önyükleyici seçili değil ya da CH340 sürücüsü yok; USB kablosu veri hattı içermiyor olabilir.'],
      ['A6/A7 digitalRead ile hep 0 okunuyor', 'A6/A7’nin dijital tamponu yoktur: analogRead kullan, eşiği yazılımda karşılaştır.'],
      ['Breadboard’a takınca kart çalışmıyor', 'Kart kanalın üstüne değil bir yanına takılmış: iki sıra pin kısa devre olur. Kanalın iki yanına yerleştir.'],
      ['VIN’den beslerken kart sıfırlanıyor', 'Regülatör aşırı ısınıp kapanıyor ya da pil zayıf: akımı azalt, VIN’i 7 – 9 V tut.'],
    ],
    equiv: [
      ['Arduino Uno', 'Aynı işlemci, daha büyük kart, shield uyumlu, daha güçlü 5 V regülatörü.'],
      ['Arduino Nano Every', 'ATmega4809, 48 KB Flash, 6 KB SRAM; aynı boyut, daha fazla bellek.'],
      ['Arduino Pro Mini', 'USB yok (ayrı FTDI adaptörü), daha küçük ve az akım çeker; 3,3 V/8 MHz sürümü var.'],
      ['Raspberry Pi Pico', 'Benzer boyut, 32 bit 133 MHz, 264 KB SRAM; 3,3 V mantık, MicroPython.'],
    ],
    sim: 'Simülatör Nano’yu Uno ile aynı modelle çalıştırır: C yorumlayıcısı, deyim başına ≈ 4 µs, 25 Ω çıkış direnci, 35 kΩ iç pull-up, 0,6·VCC / 0,3·VCC okuma eşikleri ve ideal 10 bit ADC. A6 ve A7 yalnız giriştir; bunları çıkış yapmaya çalışan kod hata verir. 5V ve 3V3 pinleri ideal kaynaktır; VIN beslemesi, regülatör kaybı ve USB diyot düşümü modellenmez. Pin akımı 40 mA’i ya da toplam USB akımı 0,5 A’i aşarsa uyarı verilir.',
  },

  esp32: {
    overview: [
      'ESP32 DevKit (DevKitC / DOIT DevKit V1), Espressif ESP32-WROOM-32 modülünü taşıyan 3,3 V’luk bir geliştirme kartıdır. Modülün içinde çift çekirdekli 32 bit Xtensa LX6 işlemci (240 MHz’e kadar), 520 KB SRAM, 448 KB ROM ve 4 MB harici SPI Flash bulunur. En önemli farkı yerleşik 2,4 GHz Wi-Fi (802.11 b/g/n) ve Bluetooth 4.2 (klasik + BLE) telsizidir; bu yüzden IoT, web sunucusu ve MQTT projelerinin standart kartıdır. Arduino çekirdeğiyle ya da MicroPython/ESP-IDF ile programlanır.',
      'Çevre birimleri zengindir: 2 adet 12 bit SAR ADC (18 kanal), 2 adet 8 bit DAC (GPIO25, GPIO26), 10 kapasitif dokunma girişi, 16 kanallı LEDC PWM, 3 UART, 2 I2C, SPI, I2S, CAN (TWAI) ve düşük güçlü ULP yardımcı işlemcisi. Pin matrisi sayesinde çoğu birim istenen pine yönlendirilebilir; varsayılan I2C GPIO21 (SDA) / GPIO22 (SCL) pinleridir. Dikkat: ADC2 kanalları (GPIO 0, 2, 4, 12 – 15, 25 – 27) Wi-Fi açıkken kullanılamaz; analog ölçümleri ADC1 pinlerine (GPIO 32 – 39) bağla.',
      'Pin kısıtları önemlidir: GPIO 34 – 39 yalnız giriştir ve iç pull-up/pull-down direnci yoktur. GPIO 0, 2, 5, 12 ve 15 “strapping” pinleridir: açılışta seviyeleri önyükleme modunu belirler (örneğin GPIO12 açılışta HIGH ise Flash gerilimi 1,8 V seçilir ve kart açılmaz). GPIO 6 – 11 modülün Flash’ına ayrılmıştır. Kart USB’den ya da VIN (5 V) pininden beslenir; üstündeki AMS1117 3,3 V regülatörü ESP32’yi besler. Wi-Fi gönderimi sırasında anlık akım ≈ 240 mA’e çıkar; zayıf USB kablosu ya da küçük regülatör “brownout” sıfırlamasına yol açar.',
    ],
    specsMore: [
      ['Modül / işlemci', 'ESP32-WROOM-32, Xtensa LX6 çift çekirdek, 240 MHz’e kadar'],
      ['Bellek', '520 KB SRAM · 448 KB ROM · 4 MB Flash'],
      ['Telsiz', 'Wi-Fi 802.11 b/g/n (2,4 GHz) · Bluetooth 4.2 + BLE'],
      ['Analog', '2 × 12 bit ADC (18 kanal) · 2 × 8 bit DAC (GPIO25, 26)'],
      ['Haberleşme', '3 UART · 2 I2C (varsayılan 21/22) · SPI (VSPI 18/19/23/5) · I2S · CAN'],
      ['USB–seri', 'CP2102 ya da CH340, Micro-USB'],
    ],
    absmax: [
      ['Besleme (3V3 hattı)', '−0,3 … 3,6 V'],
      ['G/Ç pin gerilimi', '−0,3 … 3,6 V (5 V toleranslı değil)'],
      ['Pin başına kaynak akımı', '40 mA (sürüş gücü en yüksek ayarda)'],
      ['Tüm G/Ç toplam akımı', '1100 mA'],
      ['VIN / 5V pini', '5 V önerilir (regülatör AMS1117, giriş en çok ≈ 12 V, ısınır)'],
      ['Çalışma sıcaklığı', '−40 … +85 °C'],
    ],
    elec: [
      ['Giriş HIGH eşiği VIH', 'VDD = 3,3 V', '2,48', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'VDD = 3,3 V', '—', '—', '0,83', 'V'],
      ['Çıkış HIGH VOH', 'yük akımında', '2,64', '—', '—', 'V'],
      ['İç pull-up / pull-down', '—', '—', '45', '—', 'kΩ'],
      ['ADC doğrusal ölçüm aralığı', '11 dB zayıflatma', '0,15', '—', '2,45', 'V'],
      ['Akım: Wi-Fi gönderim (tepe)', '802.11b, 19,5 dBm', '—', '240', '—', 'mA'],
      ['Akım: işlemci etkin, telsiz kapalı', '240 MHz', '—', '≈ 30 – 50', '—', 'mA'],
      ['Akım: derin uyku', 'RTC zamanlayıcı', '—', '10', '—', 'µA'],
    ],
    package: [
      ['Kart ölçüsü', '≈ 51 × 28 mm (30 pinli DOIT DevKit V1)'],
      ['Pinler', '2 × 15 erkek pin, 2,54 mm (38 pinli DevKitC sürümü de yaygın)'],
      ['Breadboard', 'Kart geniştir: standart breadboard’da her yanda yalnız 1 sıra boş kalır'],
      ['Butonlar', 'EN (sıfırlama) ve BOOT (GPIO0, yükleme modu)'],
    ],
    formulas: [
      { name: 'ADC → gerilim (ideal)', expr: 'V = okuma · 3,3 V / 4095', note: 'Gerçek ESP32 ADC’si doğrusal değildir; ≈ 2,5 V üstünde ve 0,15 V altında sapma artar.' },
      { name: 'Gerilim bölücü', expr: 'Vadc = Vgiriş · R2 / (R1 + R2)', note: 'Ölçülecek en büyük gerilimde Vadc ≤ ≈ 2,45 V kalsın.' },
      { name: 'PWM (LEDC) çözünürlüğü', expr: 'fmaks = 80 MHz / 2^bit', note: '8 bit için ≈ 312 kHz’e, 10 bit için ≈ 78 kHz’e kadar.' },
      { name: 'Ortalama akım (uyku döngüsü)', expr: 'Iort = (Ietkin · tetkin + Iuyku · tuyku) / T', note: 'Pil ömrü hesabının temeli.' },
    ],
    example: {
      title: '12 V aküyü ESP32 ADC’siyle ölçmek',
      given: ['Ölçülecek gerilim: 0 – 12 V', 'Bölücü: R1 = 47 kΩ, R2 = 12 kΩ; çıkış GPIO34’e (ADC1)', 'ADC: 12 bit, 3,3 V tam ölçek'],
      steps: [
        '12 V’ta ADC girişi: 12 · 12 / (47 + 12) ≈ 2,44 V → doğrusal bölgenin (≤ 2,45 V) içinde.',
        'İdeal okuma: 2,44 / 3,3 · 4095 ≈ 3029.',
        'Tam ölçek (4095) karşılığı: 3,3 · 59 / 12 ≈ 16,2 V; bir adım ≈ 3,96 mV giriş gerilimi.',
        'Bölücü akımı: 12 V / 59 kΩ ≈ 203 µA; aküyü boşaltmaz. GPIO34 giriş olduğundan pull-up/pull-down etkisi yok.',
      ],
      result: 'Vakü = okuma · 3,3 / 4095 · 59 / 12; 12 V ≈ 3029 okuma, çözünürlük ≈ 4 mV.',
    },
    code: {
      lang: 'cpp',
      title: 'Bölücüyle gerilim ölçme ve PWM ile LED (ESP32, Arduino)',
      src: `// Bölücü orta noktası GPIO34'e (yalnız giriş, ADC1). LED GPIO2'de (kart üstü LED).
const int ADC_PIN = 34;
const int LED = 2;

void setup() {
  pinMode(LED, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int okuma = analogRead(ADC_PIN);            // 0..4095
  float vAdc = okuma * 3.3 / 4095.0;
  float vAku = vAdc * (47.0 + 12.0) / 12.0;    // bölücüyü geri çevir
  Serial.print("Aku: ");
  Serial.print(vAku);
  Serial.println(" V");
  analogWrite(LED, map(okuma, 0, 4095, 0, 255)); // tüm GPIO'larda PWM
  delay(500);
}`,
    },
    test: [
      'USB’ye tak: kırmızı güç LED’i yanmalı. Seri Port’u 115200 baud’da aç ve EN butonuna bas: önyükleme mesajları (rst:0x1, boot:0x13…) görünmeli.',
      '3V3–GND arasını ölç: 3,25 – 3,35 V olmalı; VIN/5V pininde USB’den ≈ 4,7 – 5 V.',
      'Kod yüklenmiyorsa (“Failed to connect”) yükleme başlarken BOOT butonunu basılı tut; GPIO0, 2, 12’ye bağlı devreleri geçici olarak ayır.',
      'Wi-Fi örneğini çalıştırıp WiFi.RSSI() değerine bak; −80 dBm’den zayıfsa anten alanını metal ve kablolardan uzak tut.',
    ],
    trouble: [
      ['Wi-Fi bağlanırken kart sürekli yeniden başlıyor (Brownout detector)', 'Anlık 240 mA’lik akımda gerilim çöküyor: kısa/kalın USB kablosu kullan, 3V3–GND’ye 100 – 470 µF ekle, güçlü 5 V kaynak kullan.'],
      ['analogRead Wi-Fi açılınca 0 ya da anlamsız', 'Ölçüm ADC2 pininde (GPIO 0, 2, 4, 12 – 15, 25 – 27): ADC1 pinlerine (32 – 39) taşı.'],
      ['Kart açılmıyor, “flash read err”', 'GPIO12’ye açılışta HIGH veren bir devre var: o pini başka işe taşı ya da efuse ile Flash gerilimini sabitle.'],
      ['GPIO34’te buton hep belirsiz okunuyor', 'GPIO 34 – 39’da iç pull-up yoktur: harici 10 kΩ pull-up/pull-down ekle.'],
      ['5 V sensörü bağlayınca pin bozuldu', 'ESP32 5 V toleranslı değil: seviye dönüştürücü ya da bölücü (ör. 10 kΩ / 20 kΩ) kullan.'],
    ],
    equiv: [
      ['ESP32-S3 DevKit', 'Çift çekirdek LX7, yerel USB, yapay zekâ komutları, daha çok bellek; BLE 5, klasik Bluetooth yok.'],
      ['ESP32-C3', 'Tek çekirdek RISC-V 160 MHz, ucuz ve az pinli; Wi-Fi + BLE 5.'],
      ['ESP8266 (NodeMCU)', 'Eski, tek çekirdek 80/160 MHz, tek ADC girişi; Bluetooth yok.'],
      ['Raspberry Pi Pico W', 'RP2040 + CYW43439 Wi-Fi; MicroPython desteği çok iyi, daha az çevre birimi.'],
    ],
    sim: 'Simülatör ESP32’yi Arduino C koduyla çalıştırır (deyim başına ≈ 4 µs). Çıkış pini 40 Ω iç dirençli 3,3 V/0 V kaynak, INPUT_PULLUP ve INPUT_PULLDOWN 35 kΩ’dur; 40 mA üstü pin akımında ve 0,5 A üstü toplam USB akımında uyarı verilir. GPIO 34 – 39 yalnız giriştir, çıkış yapmaya çalışan kod hata verir. analogRead ideal ve doğrusaldır (V/3,3 · 4095): gerçek ADC’nin doğrusalsızlığı, zayıflatma ayarı ve Wi-Fi açıkken ADC2’nin kullanılamaması modellenmez. analogWrite tüm GPIO’larda PWM üretir (ledcSetup/ledcWrite yok). WiFi, WebServer ve PubSubClient sanal bir ağ üzerinde çalışır; telsizin akım darbeleri, brownout, strapping pinlerinin önyükleme etkisi, DAC, dokunma girişleri ve uyku modları modellenmez. VIN beslemesi yoktur; 3V3 pini ideal kaynaktır.',
  },

  rpi4: {
    overview: [
      'Raspberry Pi 4 Model B, Linux (Raspberry Pi OS) çalıştıran tek kartlı bir bilgisayardır; mikrodenetleyici değil, tam bir işletim sistemi olan bir sistemdir. Broadcom BCM2711 yonga sistemi dört adet 64 bit ARM Cortex-A72 çekirdeği (1,5 GHz; 2020 sonrası kartlarda 1,8 GHz) içerir. 1, 2, 4 ya da 8 GB LPDDR4 bellek, çift bantlı Wi-Fi (802.11ac), Bluetooth 5.0, Gigabit Ethernet, 2 × USB 3.0 + 2 × USB 2.0, iki adet micro-HDMI (4K) çıkışı, kamera (CSI) ve ekran (DSI) bağlantısı vardır. İşletim sistemi microSD karttan açılır.',
      '40 pinli GPIO başlığı 3,3 V mantıkla çalışır ve 5 V toleranslı değildir. BCM numaralı 28 GPIO (GPIO0 – 27) üzerinde I2C (GPIO2 SDA / GPIO3 SCL, kart üstünde 1,8 kΩ pull-up’lı), SPI0 (GPIO 8 – 11), UART (GPIO14 TX / GPIO15 RX) ve iki kanallı donanım PWM’i (GPIO12/13/18/19) bulunur; Pi 4’te ek I2C/SPI/UART birimleri aygıt ağacı katmanlarıyla (dtoverlay) açılır. Pi’nin analog girişi (ADC) yoktur: potansiyometre ya da analog sensör için MCP3008 gibi harici bir ADC gerekir.',
      'GPIO pinlerinin sürüş akımı programlanabilir (2 – 16 mA, varsayılan 8 mA); tüm pinlerin toplamı için eski öneri ≈ 50 mA’dir. İşletim sistemi gerçek zamanlı değildir: Python’la mikrosaniye düzeyinde kesin zamanlama yapılamaz, yazılım PWM’i titrer. Kart 5 V 3 A USB-C adaptörle beslenmelidir; gerilim 4,63 V’un altına düşerse ekranda şimşek simgesi görünür ve işlemci yavaşlatılır. Çalışırken GPIO pinlerine kısa devre ya da 5 V vermek SoC’yi kalıcı olarak bozabilir.',
    ],
    specsMore: [
      ['Yonga sistemi', 'BCM2711, 4 × Cortex-A72 (64 bit), 1,5 – 1,8 GHz'],
      ['Bellek', '1 / 2 / 4 / 8 GB LPDDR4-3200 · microSD (işletim sistemi)'],
      ['Ağ', 'Gigabit Ethernet · Wi-Fi 802.11ac (2,4/5 GHz) · Bluetooth 5.0'],
      ['GPIO birimleri', 'I2C (GPIO2/3) · SPI0 (8 – 11) · UART (14/15) · donanım PWM (12, 13, 18, 19)'],
      ['Görüntü', '2 × micro-HDMI (4Kp60’a kadar), CSI kamera, DSI ekran'],
      ['Besleme', 'USB-C, 5,1 V 3 A önerilir'],
    ],
    absmax: [
      ['GPIO gerilimi', '0 … 3,3 V (5 V toleranslı değil; 3,6 V üstü kalıcı hasar)'],
      ['Pin başına akım', '16 mA (sürüş gücü en yüksek ayarda)'],
      ['Tüm GPIO toplam akımı', '≈ 50 mA (önerilen)'],
      ['Besleme girişi', '5,1 V ±%5, en az 3 A kaynak'],
      ['USB çevre birimlerine toplam akım', '1,2 A'],
      ['Ortam sıcaklığı', '0 … 50 °C (işlemci 80 °C’de yavaşlar)'],
    ],
    elec: [
      ['Giriş HIGH eşiği VIH', 'GPIO, 3,3 V', '2,0', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'GPIO, 3,3 V', '—', '—', '0,8', 'V'],
      ['Çıkış HIGH VOH', 'ayarlı akımda', '2,4', '—', '—', 'V'],
      ['Çıkış LOW VOL', 'ayarlı akımda', '—', '—', '0,4', 'V'],
      ['İç pull-up / pull-down', '—', '≈ 50', '—', '≈ 65', 'kΩ'],
      ['GPIO2/3 kart üstü pull-up', 'I2C', '—', '1,8', '—', 'kΩ'],
      ['Güç tüketimi', 'boşta / tam yük', '≈ 2,7', '—', '≈ 6,4', 'W'],
    ],
    package: [
      ['Kart ölçüsü', '85 × 56 mm, ≈ 46 g'],
      ['Montaj delikleri', '4 × M2,5, 58 × 49 mm aralıkla'],
      ['GPIO başlığı', '2 × 20 erkek pin, 2,54 mm; pin 1 (3V3) kare pedli'],
      ['Numaralandırma', 'Fiziksel (BOARD, 1 – 40) ya da Broadcom (BCM, GPIO0 – 27)'],
    ],
    formulas: [
      { name: 'LED direnci (3,3 V)', expr: 'R = (3,3 V − Vf) / I', note: 'Pin başına 16 mA, tüm pinler için toplam ≈ 50 mA’i gözet.' },
      { name: '5 V → 3,3 V bölücü', expr: 'Vgpio = 5 V · R2 / (R1 + R2)', note: '1 kΩ / 2 kΩ → 3,33 V; hızlı sinyallerde seviye dönüştürücü daha iyi.' },
      { name: 'Yazılım PWM ortalaması', expr: 'Vort = 3,3 V · DC / 100', note: 'RPi.GPIO.PWM’de duty cycle yüzde olarak verilir.' },
    ],
    example: {
      title: 'GPIO’dan LED sürmek ve 5 V sensör çıkışını okumak',
      given: ['Kırmızı LED, Vf ≈ 2,0 V, hedef akım 5 mA', '5 V çıkışlı bir sensör GPIO’ya bağlanacak'],
      steps: [
        'LED direnci: R = (3,3 − 2,0) / 0,005 = 260 Ω → E12’de bir üst değer 330 Ω.',
        'Gerçek akım: (3,3 − 2,0) / 330 ≈ 3,9 mA (pin iç direnci hesaba katılırsa ≈ 3,4 mA): pin ve toplam sınırın altında.',
        'Sensör için bölücü: R1 = 1 kΩ (sensörden), R2 = 2 kΩ (GND’ye) → 5 · 2 / 3 ≈ 3,33 V; VIH = 2,0 V’un üstünde, 3,6 V sınırının altında.',
        'Bölücü akımı: 5 V / 3 kΩ ≈ 1,7 mA; sensör çıkışı bunu kolayca sağlar.',
      ],
      result: 'LED için 330 Ω (≈ 3,9 mA), 5 V sinyal için 1 kΩ / 2 kΩ bölücü (≈ 3,33 V).',
    },
    code: {
      lang: 'python',
      title: 'Butonla LED parlaklığını değiştirme (gpiozero)',
      src: `# Buton GPIO2 ile GND arasında (BCM). LED 330 Ω ile GPIO18'de.
from gpiozero import PWMLED, Button
from signal import pause

led = PWMLED(18)
buton = Button(2)          # iç pull-up açık, basınca LOW
seviye = 0

def basildi():
    global seviye
    seviye = (seviye + 1) % 5          # 0, 25, 50, 75, 100 %
    led.value = seviye / 4
    print("Parlaklik:", seviye * 25, "%")

buton.when_pressed = basildi
pause()`,
    },
    test: [
      'Kırmızı PWR LED’i sürekli yanmalı; yanıp sönüyor ya da sönükse besleme yetersizdir (vcgencmd get_throttled sonucu 0x0 olmalı).',
      'Yeşil ACT LED’i açılışta microSD erişimiyle titremeli; hiç yanmıyorsa kart görüntüsü bozuk ya da SD kart takılı değil.',
      'Pin 1 (3V3) ile pin 6 (GND) arasını ölç: ≈ 3,3 V; pin 2 (5V): ≈ 5,0 – 5,1 V.',
      'Terminalde pinctrl (ya da raspi-gpio) get 17 ile pin durumunu oku; LED bağlı pinde HIGH/LOW değişimini multimetreyle doğrula.',
    ],
    trouble: [
      ['Ekranda şimşek simgesi, kart yavaş', 'Besleme yetersiz: 5,1 V 3 A resmî adaptör ve kısa, kalın USB-C kablo kullan.'],
      ['GPIO2/3’e bağlı buton hep basılı değil ama pull-down çalışmıyor', 'GPIO2/3 kart üstünde 1,8 kΩ ile 3,3 V’a çekilidir; bu pinleri butonu GND’ye bağlayarak kullan.'],
      ['RuntimeError: No access to /dev/mem ya da izin hatası', 'Kullanıcı gpio grubunda değil ya da eski kütüphane: gpiozero ya da lgpio kullan, kullanıcıyı gpio grubuna ekle.'],
      ['Servo titriyor', 'Yazılım PWM’i işletim sistemi yüzünden kararsız: donanım PWM pini (GPIO18) ya da harici PWM kartı (PCA9685) kullan.'],
      ['Analog sensör okunamıyor', 'Pi’de ADC yok: MCP3008 (SPI) ya da ADS1115 (I2C) ekle.'],
    ],
    equiv: [
      ['Raspberry Pi 5', 'BCM2712 (4 × Cortex-A76, 2,4 GHz), PCIe, RP1 G/Ç yongası; 5 V 5 A ister, GPIO aynı başlıkta.'],
      ['Raspberry Pi Zero 2 W', 'Küçük ve ucuz, 4 × Cortex-A53 1 GHz, 512 MB; aynı 40 pin.'],
      ['Raspberry Pi Pico', 'Mikrodenetleyici: anında açılır, gerçek zamanlı, ADC’li; Linux yok.'],
      ['Arduino Uno', 'Basit G/Ç ve 5 V sensörler için; ağ ve işletim sistemi gerektiren işlerde Pi.'],
    ],
    sim: 'Simülatör Pi’yi işletim sistemi olmadan, yalnız GPIO başlığıyla ve Python yorumlayıcısıyla modeller: RPi.GPIO (BCM/BOARD numaralandırma, setup, output, input, PWM, add_event_detect) ve gpiozero (LED, PWMLED, Buzzer, Button, DigitalOutputDevice) desteklenir. Çıkış pini 50 Ω iç dirençli 3,3 V/0 V kaynak, pull-up/pull-down 35 kΩ’dur; pin akımı 16 mA’i aşarsa uyarı verilir. GPIO2/3’teki kart üstü 1,8 kΩ pull-up’lar, toplam 50 mA sınırı, sürüş gücü ayarı, açılış süresi, işletim sistemi kaynaklı zamanlama titremesi, HDMI/USB/ağ ve besleme yetersizliği modellenmez. ADC yoktur; 5V ve 3V3 pinleri ideal kaynaktır.',
  },

  pico: {
    overview: [
      'Raspberry Pi Pico, Raspberry Pi’nin kendi tasarladığı RP2040 mikrodenetleyicisini taşıyan 51 × 21 mm’lik ucuz bir karttır. RP2040’ta iki adet 32 bit ARM Cortex-M0+ çekirdek (133 MHz’e kadar), 264 KB SRAM bulunur; program kart üstündeki 2 MB QSPI Flash’tan çalışır. Pi 4’ün aksine işletim sistemi yoktur: güç verildiği an program başlar ve zamanlama kesindir. MicroPython, CircuitPython ya da C/C++ SDK (ve Arduino çekirdeği) ile programlanır; BOOTSEL butonuna basılı tutarak takılınca bilgisayarda bir USB sürücüsü gibi görünür ve .uf2 dosyası sürüklenip bırakılır.',
      '26 çok işlevli GPIO (GP0 – GP22, GP26 – GP28) vardır; üç tanesi (GP26 – GP28) 12 bit ADC girişidir (500 kÖ/s), dördüncü ADC kanalı iç sıcaklık sensörüne bağlıdır. Çevre birimleri: 2 UART, 2 SPI, 2 I2C, 16 PWM kanalı (8 dilim) ve RP2040’a özgü 8 adet PIO durum makinesi — bunlar WS2812 LED, VGA, ek UART gibi protokolleri işlemciyi meşgul etmeden üretir. Kart üstü LED GP25’e bağlıdır (Pico W’da Wi-Fi yongası üzerinden, Pin("LED")).',
      'Besleme yolları: VBUS (USB’nin 5 V’u), VSYS (1,8 – 5,5 V ana giriş; USB’den Schottky diyotla beslenir) ve RT6150 buck-boost dönüştürücünün ürettiği 3V3 (harici yükler için ≈ 300 mA’e kadar önerilir). 3V3_EN pini GND’ye çekilince dönüştürücü kapanır, RUN pini işlemciyi sıfırlar. GPIO’lar 3,3 V’tur ve 5 V toleranslı değildir; sürüş akımı 2/4/8/12 mA olarak ayarlanabilir (varsayılan 4 mA).',
    ],
    specsMore: [
      ['Mikrodenetleyici', 'RP2040, 2 × Cortex-M0+, 133 MHz’e kadar'],
      ['Bellek', '264 KB SRAM · 2 MB QSPI Flash'],
      ['Analog', '3 × 12 bit ADC (GP26–28) + iç sıcaklık sensörü (ADC4)'],
      ['Haberleşme', '2 UART · 2 SPI · 2 I2C · 16 PWM kanalı · 8 PIO durum makinesi'],
      ['USB', 'USB 1.1 aygıt/ana bilgisayar, Micro-USB'],
      ['Besleme', 'VBUS 5 V · VSYS 1,8 – 5,5 V · 3V3 çıkışı (RT6150 buck-boost)'],
    ],
    absmax: [
      ['G/Ç besleme (IOVDD)', '3,63 V'],
      ['G/Ç pin gerilimi', '−0,5 … IOVDD + 0,5 V (5 V toleranslı değil)'],
      ['Tüm GPIO toplam akımı', '50 mA'],
      ['Pin başına akım', '12 mA (sürüş gücü en yüksek ayarda)'],
      ['VSYS', '5,5 V'],
      ['Çalışma sıcaklığı', '−20 … +85 °C'],
    ],
    elec: [
      ['Giriş HIGH eşiği VIH', 'IOVDD = 3,3 V', '2,0', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'IOVDD = 3,3 V', '—', '—', '0,8', 'V'],
      ['Çıkış HIGH VOH', 'ayarlı akımda', '2,62', '—', '—', 'V'],
      ['Çıkış LOW VOL', 'ayarlı akımda', '—', '—', '0,5', 'V'],
      ['İç pull-up / pull-down', '—', '50', '—', '80', 'kΩ'],
      ['ADC etkin bit sayısı (ENOB)', '—', '—', '≈ 8,7', '—', 'bit'],
      ['Kart akımı', 'MicroPython, boşta döngü', '—', '≈ 20 – 25', '—', 'mA'],
    ],
    package: [
      ['Kart ölçüsü', '51 × 21 mm, ≈ 3 g'],
      ['Pinler', '2 × 20 pin, 2,54 mm; kenarlar tırtıklı (castellated): doğrudan PCB’ye lehimlenebilir'],
      ['Satır aralığı', '17,78 mm (0,7"): breadboard’da kanalın iki yanına oturur'],
      ['Ek', '3 pinli SWD hata ayıklama ucu, BOOTSEL butonu, GP25 LED’i'],
    ],
    formulas: [
      { name: 'ADC → gerilim', expr: 'V = read_u16() · 3,3 V / 65535', note: 'MicroPython 12 bitlik sonucu 16 bite ölçekler.' },
      { name: 'İç sıcaklık sensörü', expr: 'T = 27 − (V − 0,706) / 0,001721  (°C)', note: 'ADC(4); ±2 – 3 °C hatalıdır, kalibrasyon ister.' },
      { name: 'PWM frekansı', expr: 'f = fsys / ((TOP + 1) · bölen)', note: 'MicroPython’da PWM.freq() bunu otomatik ayarlar.' },
    ],
    example: {
      title: 'İç sıcaklık sensörünü okumak',
      given: ['sensor = ADC(4); read_u16() = 14018', 'VREF = 3,3 V'],
      steps: [
        'Gerilim: V = 14018 · 3,3 / 65535 ≈ 0,7059 V.',
        'Sıcaklık: T = 27 − (0,7059 − 0,706) / 0,001721 ≈ 27,1 °C.',
        'Bir ADC adımı (12 bit) ≈ 0,81 mV ≈ 0,47 °C’ye karşılık gelir; sensör hassas değildir, çip sıcaklığını ölçer.',
      ],
      result: 'Okuma 14018 → ≈ 27,1 °C (çip sıcaklığı).',
    },
    code: {
      lang: 'python',
      title: 'Potansiyometre, PWM LED ve iç sıcaklık (MicroPython)',
      src: `# Potansiyometre orta ucu GP26'ya (ADC0), LED 330 Ω ile GP15'e.
from machine import Pin, PWM, ADC
import time

pot = ADC(26)
sicaklik = ADC(4)              # iç sıcaklık sensörü
led = PWM(Pin(15))
led.freq(1000)

while True:
    deger = pot.read_u16()      # 0..65535
    led.duty_u16(deger)
    v = sicaklik.read_u16() * 3.3 / 65535
    t = 27 - (v - 0.706) / 0.001721
    print("Pot:", deger, "Cip sicakligi:", round(t, 1), "C")
    time.sleep(0.5)`,
    },
    test: [
      'BOOTSEL’e basılı tutarak USB’ye tak: bilgisayarda “RPI-RP2” sürücüsü görünmeli. Görünmüyorsa kablo yalnız şarj kablosudur.',
      'MicroPython .uf2 dosyasını sürükle; kart yeniden başlar ve Thonny’de REPL (>>>) açılır.',
      'REPL’de Pin("LED", Pin.OUT).on() yaz: kart üstü LED yanmalı.',
      '3V3 (pin 36) – GND arasını ölç: ≈ 3,3 V; VSYS (pin 39): USB’de ≈ 4,7 – 4,8 V.',
    ],
    trouble: [
      ['ADC okuması hiç sıfıra inmiyor (≈ 200 – 500)', 'ADC’nin ofseti ve ADC_VREF gürültüsü: ADC_GND’yi kullan, ortalama al; kesin ölçüm için harici referans.'],
      ['GP23 – GP25 pinlerini bulamıyorum', 'Bunlar kart içinde kullanılır (güç modu, VBUS algılama, LED); başlıkta yoktur.'],
      ['5 V modül bağlanınca GPIO çalışmaz oldu', 'RP2040 5 V toleranslı değil: seviye dönüştürücü kullan, aynı pini bir daha dene; bozulduysa başka pine geç.'],
      ['Pico W’da Pin(25) LED’i yakmıyor', 'Pico W’da LED Wi-Fi yongasına bağlıdır: Pin("LED") kullan.'],
    ],
    equiv: [
      ['Raspberry Pi Pico W', 'Aynı kart + CYW43439 Wi-Fi/Bluetooth.'],
      ['Raspberry Pi Pico 2', 'RP2350: 2 × Cortex-M33 ya da RISC-V, 150 MHz, 520 KB SRAM, 4 MB Flash.'],
      ['Arduino Nano', 'Benzer boyut, 5 V mantık; 8 bit 16 MHz, çok daha az bellek.'],
      ['Seeed XIAO RP2040', 'Aynı işlemci, posta pulu boyutunda, USB-C.'],
    ],
    sim: 'Simülatör Pico’yu MicroPython yorumlayıcısıyla çalıştırır: machine.Pin (OUT/IN, PULL_UP/PULL_DOWN, irq), PWM (freq, duty_u16), ADC (GP26 – 28) ve time desteklenir. Çıkış pini 50 Ω iç dirençli 3,3 V/0 V kaynak, iç pull-up/pull-down 35 kΩ’dur; pin akımı 12 mA’i aşarsa uyarı verilir. ADC ideal ve gürültüsüzdür (ofset ve ENOB kaybı yok); ADC(4) sıcaklık sensörü sabit 14018 döndürür (≈ 27 °C). VBUS ideal 5 V, VSYS ideal 4,7 V, 3V3 ideal 3,3 V kaynaktır; 50 mA toplam G/Ç sınırı, PIO, UART/SPI donanımı, çift çekirdek ve uyku modları modellenmez. machine.freq() 125 MHz döndürür.',
  },

  ne555: {
    overview: [
      'NE555, 1972’de Signetics’in çıkardığı ve hâlâ yılda milyarlarca adet üretilen zamanlayıcı entegresidir. İçinde üç eşit dirençten (≈ 5 kΩ, adı buradan gelir) oluşan bir bölücü, iki karşılaştırıcı, bir SR flip-flop, güçlü bir totem-pole çıkış katı ve açık kollektörlü bir deşarj transistörü vardır. Bölücü ⅓·VCC ve ⅔·VCC referanslarını üretir: TRIG pini ⅓·VCC’nin altına inince flip-flop kurulur (çıkış HIGH, deşarj kapalı), THR pini ⅔·VCC’yi geçince sıfırlanır (çıkış LOW, deşarj iletimde).',
      'Harici bir R ve C ile üç temel devre kurulur. Astable (kararsız) modda kondansatör R1 + R2 üzerinden ⅓’ten ⅔·VCC’ye dolar, R2 üzerinden DIS pinine boşalır; çıkış kare dalgadır ve doluluk oranı her zaman %50’nin üstündedir (R2’ye paralel diyotla altına inilir). Monostable (tek atım) modda TRIG’e gelen kısa bir LOW darbe, çıkışı T = 1,1·R·C süresince HIGH tutar. Bistable modda TRIG ve RESET/THR iki buton gibi kullanılarak flip-flop elle kurulur ve sıfırlanır.',
      'Zamanlama ⅓ ve ⅔ oranlarına dayandığından besleme geriliminden neredeyse bağımsızdır (tipik %0,1/V). CTRL (pin 5) ⅔·VCC referansına doğrudan erişim verir: buraya uygulanan gerilim eşikleri kaydırır ve frekans/darbe genişliği modülasyonu yapılır; kullanılmıyorsa gürültüye karşı 10 nF ile GND’ye bağlanır. Bipolar NE555 çıkışı 200 mA’e kadar akım verebilir, fakat her geçişte besleme hattından ≈ 100 mA’lik kısa bir akım darbesi çeker; bu yüzden VCC–GND arasına 0,1 µF + 10 µF konmalıdır. Düşük güçlü işler için CMOS sürümleri (TLC555, ICM7555, LMC555) tercih edilir.',
    ],
    absmax: [
      ['Besleme gerilimi (VCC)', '18 V'],
      ['Giriş gerilimi (CTRL, RESET, THR, TRIG)', 'VCC'],
      ['Çıkış akımı', '±225 mA'],
      ['Isıl direnç θJA (DIP-8)', '≈ 85 °C/W'],
      ['Çalışma sıcaklığı (NE555)', '0 … +70 °C'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Besleme akımı (çıkış LOW, yüksüz)', 'VCC = 5 V', '—', '3', '6', 'mA'],
      ['Besleme akımı (çıkış LOW, yüksüz)', 'VCC = 15 V', '—', '10', '15', 'mA'],
      ['Eşik gerilimi (THR)', 'VCC = 5 V', '2,7', '3,3', '4', 'V'],
      ['Tetik gerilimi (TRIG)', 'VCC = 5 V', '1,1', '1,67', '2,2', 'V'],
      ['RESET eşiği', '—', '0,3', '0,7', '1', 'V'],
      ['Çıkış LOW', 'VCC = 15 V, IOL = 50 mA', '—', '0,4', '0,75', 'V'],
      ['Çıkış HIGH', 'VCC = 15 V, IOH = −100 mA', '12,75', '13,3', '—', 'V'],
      ['Çıkış yükselme / düşme süresi', 'CL = 15 pF', '—', '100', '300', 'ns'],
    ],
    package: [
      ['Kılıf', 'DIP-8 (P); SMD: SOIC-8 (D), TSSOP-8'],
      ['Gövde', '≈ 9,8 × 6,35 mm, bacak aralığı 2,54 mm, satır aralığı 7,62 mm'],
      ['Pin sırası', '1 GND · 2 TRIG · 3 OUT · 4 RESET · 5 CTRL · 6 THR · 7 DIS · 8 VCC'],
      ['Çift sürüm', 'NE556: iki 555 tek DIP-14 kılıfta'],
    ],
    formulas: [
      { name: 'Astable HIGH süresi', expr: 'tH = 0,693 · (R1 + R2) · C', note: 'Kondansatör ⅓’ten ⅔·VCC’ye dolarken (ln 2 ≈ 0,693).' },
      { name: 'Astable LOW süresi', expr: 'tL = 0,693 · R2 · C', note: 'DIS üzerinden boşalırken.' },
      { name: 'Astable frekans', expr: 'f = 1,44 / ((R1 + 2·R2) · C)', note: 'R1 ≥ 1 kΩ olmalı: DIS transistörü R1 üzerinden VCC’ye kısa devre olmasın.' },
      { name: 'Doluluk oranı', expr: 'D = (R1 + R2) / (R1 + 2·R2)', note: 'R2 ≫ R1 iken %50’ye yaklaşır, altına inmez.' },
      { name: 'Monostable süre', expr: 'T = 1,1 · R · C', note: 'Kondansatör 0’dan ⅔·VCC’ye dolarken (ln 3 ≈ 1,1). Tetik darbesi T’den kısa olmalı.' },
    ],
    example: {
      title: '≈ 1 Hz yanıp sönen LED (astable)',
      given: ['VCC = 9 V', 'R1 = 10 kΩ, R2 = 68 kΩ, C = 10 µF (elektrolitik)'],
      steps: [
        'HIGH süresi: tH = 0,693 · (10 k + 68 k) · 10 µF ≈ 0,541 s.',
        'LOW süresi: tL = 0,693 · 68 k · 10 µF ≈ 0,471 s.',
        'Periyot 1,012 s → f ≈ 0,988 Hz (formülle 1,44 / (146 k · 10 µF) ≈ 0,986 Hz).',
        'Doluluk oranı: (10 + 68) / (10 + 136) ≈ %53. Elektrolitiğin ±%20 toleransı yüzünden gerçek frekans 0,8 – 1,2 Hz arasında olabilir.',
      ],
      result: 'f ≈ 0,99 Hz, tH ≈ 0,54 s, tL ≈ 0,47 s, doluluk ≈ %53.',
    },
    test: [
      'Astable devreyi kur (R1 = 1 kΩ, R2 = 10 kΩ, C = 10 µF) ve çıkışa 1 kΩ + LED bağla: LED ≈ 7 Hz’de titremeli.',
      'Multimetreyle CTRL (pin 5) – GND arasını ölç: ⅔·VCC (9 V’ta ≈ 6 V) okunmalı; okunmuyorsa iç bölücü bozuktur.',
      'Kondansatör gerilimini (pin 2/6) yavaş bir devrede (C = 100 µF) izle: ⅓·VCC ile ⅔·VCC arasında gidip gelmeli.',
      'RESET’i (pin 4) GND’ye değdir: çıkış hemen LOW olmalı ve salınım durmalı.',
    ],
    trouble: [
      ['Çıkış hiç değişmiyor', 'RESET (pin 4) boşta ya da GND’de: VCC’ye bağla. TRIG ile THR’nin (2 ve 6) birbirine bağlı olduğunu kontrol et.'],
      ['Frekans hesaplanandan çok farklı', 'Elektrolitik kondansatörün toleransı (±%20) ve kaçak akımı; kesin zamanlama için film kondansatör ve %1 direnç kullan.'],
      ['Çevredeki mantık devreleri rastgele sıfırlanıyor', '555’in geçiş anındaki akım darbesi: pin 8–1 arasına 100 nF + 10 µF koy, CTRL’ye 10 nF.'],
      ['Monostable çıkış bırakmıyor', 'Tetik darbesi çıkış süresinden uzun: TRIG’i 10 nF + 10 kΩ ile türev alarak kısalt.'],
      ['Entegre ısınıyor', 'Çıkıştan 200 mA’e yakın akım çekiliyor ya da DIS doğrudan VCC’ye bağlı (R1 yok): R1 ≥ 1 kΩ, yükü transistörle sür.'],
    ],
    equiv: [
      ['TLC555 / ICM7555 / LMC555 (CMOS)', '2 – 15 V, ≈ 100 – 200 µA besleme, rail-to-rail çıkış, geçiş darbesi yok; çıkış akımı daha düşük.'],
      ['NE556', 'İki bağımsız 555 tek kılıfta (DIP-14).'],
      ['SA555 / SE555', 'Daha geniş sıcaklık aralığı (−40 / −55 … +125 °C).'],
      ['Mikrodenetleyici zamanlayıcısı', 'Programlanabilir, kesin; ama besleme, kod ve kart gerektirir.'],
    ],
    sim: 'Simülatör 555’i davranışsal olarak modeller: VCC–CTRL–iç düğüm–GND arasında 3 × 5 kΩ bölücü, VCC–GND arasında ≈ 1,5 kΩ sükûnet yükü (5 V’ta ≈ 3,3 mA). TRIG iç ⅓ düğümünün altına inince çıkış HIGH olur, THR CTRL gerilimini geçince LOW olur (tetik öncelikli); RESET 0,7 V altında çıkışı LOW yapar, boşta RESET HIGH sayılır, VCC 3 V’un altında çıkış LOW kalır. Çıkış 8 Ω ile VCC’ye ya da GND’ye bağlanır (gerçek NE555’teki ≈ 1,7 V HIGH düşümü yok), DIS LOW durumda 8 Ω ile GND’ye çeker. Karşılaştırıcı giriş akımları, yayılma gecikmesi, geçiş anındaki besleme darbesi, sıcaklık kayması ve çıkış akım sınırı modellenmez.',
  },

  lm358: {
    overview: [
      'LM358, tek beslemeyle (3 – 32 V) çalışmak üzere tasarlanmış, aynı kılıfta iki bağımsız işlemsel yükselteç (op-amp) içeren klasik bir entegredir. En önemli özelliği giriş ortak mod aralığının ve çıkışın eksi beslemeye (GND) kadar inebilmesidir: 0 V yakınındaki sensör sinyallerini (LM35, akım şöntü, fotodiyot) negatif besleme olmadan yükseltebilir. Buna karşılık çıkış üst beslemeye çıkamaz: HIGH seviye ≈ VCC − 1,5 V’ta kalır, girişler de VCC − 1,5 V’un üstünde doğru çalışmaz.',
      'İç yapı PNP giriş katı, yüksek kazançlı ara kat ve AB sınıfı çıkış katından oluşur. Açık çevrim kazancı ≈ 100 V/mV (100 dB), kazanç-bant genişliği çarpımı ≈ 0,7 – 1 MHz, yükselme hızı (slew rate) ≈ 0,3 V/µs’dir; yani ses frekanslarında bile büyük genlikli sinyaller bozulur. Çıkış katı düşük akımlarda “geçiş bozulması” (crossover) gösterir; çıkışa GND’ye bağlı bir yük direnci koymak bunu azaltır.',
      'Geri besleme olmadan karşılaştırıcı olarak da kullanılır, ancak gerçek bir karşılaştırıcıya (LM393) göre çok yavaştır (geçiş birkaç µs) ve çıkışı push-pull’dur. Her iki yarı aynı besleme pinlerini paylaşır; kullanılmayan yarının girişleri boşta bırakılmamalı, gerilim izleyici (çıkış → IN−, IN+ → VCC/2) olarak bağlanmalıdır. LM358 ile aynı pin dizilimine sahip LM2904 (otomotiv sıcaklık aralığı) ve LM358B (daha yeni, 36 V, 1,2 MHz) sürümleri vardır.',
    ],
    absmax: [
      ['Besleme gerilimi (VCC)', '32 V (ya da ±16 V)'],
      ['Diferansiyel giriş gerilimi', '±32 V'],
      ['Giriş gerilimi (her giriş)', '−0,3 … 32 V'],
      ['Çıkışın GND’ye kısa devresi', 'Sürekli (VCC ≤ 15 V, TA = 25 °C)'],
      ['Isıl direnç θJA (DIP-8)', '≈ 85 °C/W'],
      ['Çalışma sıcaklığı (LM358)', '0 … +70 °C'],
    ],
    elec: [
      ['Giriş ofset gerilimi', 'VCC = 5 – 30 V', '—', '3', '7', 'mV'],
      ['Giriş öngerilim (bias) akımı', '—', '—', '−20', '−250', 'nA'],
      ['Ortak mod giriş aralığı', 'VCC = 30 V', '0', '—', 'VCC − 1,5', 'V'],
      ['Açık çevrim kazancı', 'VCC = 15 V, RL ≥ 2 kΩ', '25', '100', '—', 'V/mV'],
      ['Kazanç-bant genişliği', '—', '—', '0,7', '—', 'MHz'],
      ['Yükselme hızı', '—', '—', '0,3', '—', 'V/µs'],
      ['Çıkış kaynak akımı', 'VCC = 15 V', '20', '30', '—', 'mA'],
      ['Besleme akımı (iki yükselteç)', 'VCC = 5 V, yüksüz', '—', '0,7', '1,2', 'mA'],
    ],
    package: [
      ['Kılıf', 'DIP-8 (P); SMD: SOIC-8 (D), TSSOP-8, VSSOP-8'],
      ['Gövde', '≈ 9,8 × 6,35 mm, bacak aralığı 2,54 mm, satır aralığı 7,62 mm'],
      ['Pin sırası', '1 OUT1 · 2 IN1− · 3 IN1+ · 4 GND · 5 IN2+ · 6 IN2− · 7 OUT2 · 8 VCC'],
      ['Dörtlü sürüm', 'LM324: dört op-amp, DIP-14'],
    ],
    formulas: [
      { name: 'Evirmeyen yükselteç', expr: 'Vçıkış = Vgiriş · (1 + Rf / Rg)', note: 'Rf çıkış–IN− arası, Rg IN−–GND arası.' },
      { name: 'Eviren yükselteç', expr: 'Vçıkış = −Vgiriş · Rf / Rgiriş', note: 'Tek beslemede IN+ bir orta gerilime (VCC/2) bağlanır.' },
      { name: 'Fark yükselteci', expr: 'Vçıkış = (V+ − V−) · R2 / R1', note: 'Dört direnç çiftler halinde eşit olmalı (R1/R2 oranı).' },
      { name: 'Bant genişliği', expr: 'fmaks ≈ GBW / kazanç', note: 'Kazanç 100 iken ≈ 7 kHz.' },
      { name: 'Tam genlik frekansı', expr: 'fp = SR / (2π · Vtepe)', note: '3 V tepe genlikte ≈ 16 kHz’in üstünde çıkış üçgenleşir.' },
    ],
    example: {
      title: 'LM35 sinyalini Arduino ADC’sine göre yükseltmek',
      given: ['LM35: 10 mV/°C, 0 – 100 °C → 0 – 1,0 V', 'LM358, VCC = 5 V (çıkış en çok ≈ 3,5 V)', 'Arduino ADC: 10 bit, 5 V referans'],
      steps: [
        'Çıkış 3,5 V’u aşmamalı: kazanç ≤ 3,5. Rf = 22 kΩ, Rg = 10 kΩ → G = 1 + 22/10 = 3,2.',
        '100 °C’de çıkış: 1,0 · 3,2 = 3,2 V (sınırın altında).',
        'ADC okuması: 3,2 / 5 · 1023 ≈ 655 adım → çözünürlük 100 / 655 ≈ 0,15 °C/adım.',
        'Yükselteçsiz: 1,0 V → ≈ 205 adım → ≈ 0,49 °C/adım. LM358’in 7 mV’luk en kötü ofseti girişte 0,7 °C hata ekler.',
      ],
      result: 'G = 3,2 (22 kΩ / 10 kΩ): çözünürlük 0,49 → ≈ 0,15 °C/adım; ofset hatası ≈ ±0,7 °C’ye kadar.',
    },
    test: [
      'Gerilim izleyici kur: OUT1’i IN1−’ye bağla, IN1+’ya potansiyometre orta ucunu ver (VCC = 9 V).',
      'Potansiyometreyi çevirirken çıkış girişi izlemeli: 0 V’tan ≈ 7,5 V’a (VCC − 1,5 V) kadar; üstünde sabit kalır.',
      'Girişi 0 V’ta tutup çıkışı ölç: birkaç mV olmalı (ofset). Yüzlerce mV ise yükselteç bozuktur.',
      'İkinci yarıyı (5–6–7) aynı yöntemle dene.',
    ],
    trouble: [
      ['Çıkış VCC’ye çıkmıyor, ≈ 1,5 V aşağıda kalıyor', 'Normal: LM358 rail-to-rail değildir. Daha yüksek VCC ya da rail-to-rail op-amp (MCP6002) kullan.'],
      ['Karşılaştırıcı olarak çıkış titriyor', 'Giriş eşik yakınında yavaş değişiyor: 100 kΩ – 1 MΩ’luk pozitif geri beslemeyle histerezis ekle ya da LM393 kullan.'],
      ['Yükselteç çıkışı kendi kendine salınıyor', 'Kapasitif yük (uzun kablo) ya da dekuplaj yok: çıkışa 100 Ω seri direnç, VCC–GND’ye 100 nF.'],
      ['Sinüs çıkışı üçgen gibi', 'Yükselme hızı (0,3 V/µs) aşılıyor: genliği ya da frekansı düşür, daha hızlı op-amp seç.'],
      ['0 V girişte çıkış birkaç mV – onlarca mV', 'Giriş ofseti × kazanç: ofset ayarı ya da düşük ofsetli op-amp (OPA2333) kullan.'],
    ],
    equiv: [
      ['LM324', 'Aynı yapıda dört op-amp (DIP-14).'],
      ['LM2904', 'LM358’in −40 … +125 °C sürümü, aynı pinler.'],
      ['MCP6002', 'CMOS, rail-to-rail giriş/çıkış, 1,8 – 6 V; 3,3 V sistemler için.'],
      ['LM393', 'Gerçek karşılaştırıcı: açık kollektör çıkış, hızlı geçiş, pull-up ister.'],
    ],
    sim: 'Simülatör her yarıyı davranışsal op-amp olarak çözer: açık çevrim kazancı 2·10⁴ (≈ 86 dB), çıkış tanh eğrisiyle GND + 0,02 V ile VCC − 1,5 V arasında sınırlanır, çıkış direnci 20 Ω’dur; besleme akımı yaklaşık VCC / 10 kΩ (5 V’ta 0,5 mA). Girişler ideal (akım çekmez, ofset yok); ortak mod aralığı sınırı, kazanç-bant genişliği, yükselme hızı, geçiş bozulması, çıkış akım sınırı ve ısınma modellenmez, bu yüzden devre frekanstan bağımsız (statik) davranır. Hiçbir ucu bağlı olmayan yarı hesaba katılmaz.',
  },

  lm7805: {
    overview: [
      '7805, 78xx ailesinin 5 V’luk üyesidir: girişine 7 – 35 V verilen, çıkışında 5 V ±%4 tutan üç bacaklı doğrusal (lineer) regülatör. İçinde bir bant aralığı (bandgap) referansı, hata yükselteci ve çıkışa seri bağlı bir Darlington güç transistörü bulunur. Hata yükselteci çıkış gerilimini referansla karşılaştırır ve seri transistörü, fazla gerilimi üzerinde düşürecek kadar iletime sokar. Bu yüzden giriş ile çıkış arasında en az ≈ 2 V fark (düşüm gerilimi, dropout) gerekir: 7 V’un altındaki girişte çıkış 5 V’u tutamaz.',
      'Doğrusal regülatörün verimi düşüktür: giriş akımı çıkış akımıyla neredeyse aynıdır, aradaki fark gerilim ısıya dönüşür (P = (Vgiriş − 5)·I). 12 V’tan 1 A çekmek 7 W ısı demektir ve büyük bir soğutucu gerektirir. 7805 kendini korur: akım sınırlaması (kısa devrede ≈ 2 A), ısıl kapatma (≈ 150 °C’de çıkışı keser) ve güvenli çalışma alanı koruması vardır. Isınınca kapanıp soğuyunca açılır; bu “kesik kesik çalışma” aşırı ısının işaretidir.',
      'Kararlılık için girişe 0,33 µF (regülatör filtre kondansatöründen uzaksa), çıkışa 0,1 µF seramik kondansatör önerilir. Aile üyeleri aynı bacak sırasıyla 6, 8, 9, 12, 15, 24 V verir (7806 … 7824); 78L05 TO-92 kılıfta 100 mA’lik, 78M05 500 mA’lik sürümdür; eksi gerilim için 79xx ailesi vardır (bacak sırası farklıdır!).',
    ],
    absmax: [
      ['Giriş gerilimi', '35 V'],
      ['Güç kaybı', 'İç sınırlı (ısıl kapatma)'],
      ['Eklem sıcaklığı', '150 °C (çalışma 0 … 125 °C)'],
      ['Isıl direnç θJC (TO-220)', '≈ 5 °C/W'],
      ['Isıl direnç θJA (TO-220, soğutucusuz)', '≈ 65 °C/W'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Çıkış gerilimi', 'Vgiriş = 7,5 – 20 V, 5 mA – 1 A', '4,8', '5,0', '5,2', 'V'],
      ['Hat regülasyonu', 'Vgiriş = 7 – 25 V', '—', '3', '100', 'mV'],
      ['Yük regülasyonu', 'I = 5 mA – 1,5 A', '—', '15', '100', 'mV'],
      ['Sükûnet akımı', '—', '—', '5', '8', 'mA'],
      ['Düşüm gerilimi', 'I = 1 A', '—', '2', '—', 'V'],
      ['Dalgalanma bastırma', '120 Hz, Vgiriş = 8 – 18 V', '62', '80', '—', 'dB'],
      ['Kısa devre akımı', 'Vgiriş = 35 V / ≤ 15 V', '—', '0,2 / ≈ 2', '—', 'A'],
      ['Çıkış gürültüsü', '10 Hz – 100 kHz', '—', '≈ 40', '—', 'µV'],
    ],
    package: [
      ['Kılıf', 'TO-220 (soğutucu sekmeli); SMD: D2PAK (TO-263), DPAK'],
      ['Bacak sırası (önden, yazı görünürken)', '1 GİRİŞ · 2 GND · 3 ÇIKIŞ; sekme GND’ye bağlıdır'],
      ['Bacak aralığı', '2,54 mm'],
      ['Soğutucu montajı', 'M3 vida, Ø3,6 mm delik; termal macun ile'],
    ],
    formulas: [
      { name: 'Güç kaybı', expr: 'P = (Vgiriş − 5 V) · Iyük + Vgiriş · Iq', note: 'Iq ≈ 5 mA; genellikle ilk terim baskındır.' },
      { name: 'Eklem sıcaklığı', expr: 'TJ = TA + P · θJA', note: 'Soğutucuyla θJA yerine θJC + θCS + θSA kullanılır.' },
      { name: 'Gerekli soğutucu', expr: 'θSA ≤ (TJmaks − TA) / P − θJC − θCS', note: 'θCS (macunlu temas) ≈ 0,5 °C/W.' },
      { name: 'Verim', expr: 'η = Vçıkış / Vgiriş', note: '12 V → 5 V’ta ≈ %42; kalan enerji ısıdır.' },
      { name: 'En düşük giriş', expr: 'Vgiriş(min) = 5 V + Vdüşüm + Vdalgalanma', note: 'Doğrultulmuş beslemede dalgalanmanın dip noktası 7 V’un üstünde kalmalı.' },
    ],
    example: {
      title: '12 V’tan 0,5 A çeken devre için soğutucu',
      given: ['Vgiriş = 12 V, Iyük = 0,5 A', 'Ortam TA = 40 °C, hedef TJ ≤ 125 °C', 'θJC = 5 °C/W, θCS = 0,5 °C/W, θJA (soğutucusuz) = 65 °C/W'],
      steps: [
        'Güç kaybı: P = (12 − 5) · 0,5 = 3,5 W.',
        'Soğutucusuz: TJ = 40 + 3,5 · 65 ≈ 268 °C → regülatör ısıl korumaya girip kesik kesik çalışır.',
        'İzin verilen toplam ısıl direnç: (125 − 40) / 3,5 ≈ 24,3 °C/W.',
        'Soğutucu: θSA ≤ 24,3 − 5 − 0,5 ≈ 18,8 °C/W → ≈ 15 °C/W’lık orta boy TO-220 soğutucu yeter.',
      ],
      result: '3,5 W kayıp; θSA ≤ ≈ 18,8 °C/W’lık soğutucu gerekir (ya da 12 V → 5 V anahtarlamalı dönüştürücü).',
    },
    test: [
      'GİRİŞ’e 9 – 12 V, GND’ye eksi ver; çıkışa 1 kΩ yük ve 0,1 µF koy.',
      'Çıkışı ölç: 4,8 – 5,2 V olmalı. Girişi 7 V’un altına indir: çıkış Vgiriş − ≈ 2 V olarak düşmeye başlar.',
      'Yükü 10 Ω / 5 W’a çıkar (500 mA): çıkış birkaç mV’tan fazla düşmemeli, gövde ısınmalı.',
      'Çıkış 0 V ise ya da giriş gerilimine eşitse regülatör bozuktur; bacak sırasını (GİRİŞ–GND–ÇIKIŞ) doğrula.',
    ],
    trouble: [
      ['Çıkış 5 V’un altında ve yük arttıkça düşüyor', 'Giriş – çıkış farkı 2 V’tan az ya da dalgalanmanın dibi 7 V’un altında: giriş gerilimini ya da filtre kondansatörünü büyüt.'],
      ['Regülatör çok ısınıyor, çıkış kesik kesik', 'Isıl kapatma: kaybı (Vgiriş − 5)·I ile hesapla, soğutucu ekle ya da girişi düşür.'],
      ['Çıkışta yüksek frekanslı salınım', 'Kondansatörler eksik ya da bacaklardan uzak: girişe 0,33 µF, çıkışa 0,1 µF’ı bacaklara yakın lehimle.'],
      ['Giriş kapatılınca regülatör bozuldu', 'Çıkışta büyük kondansatör varken giriş kısa devre olursa akım ters yönde akar: GİRİŞ–ÇIKIŞ arasına ters diyot (1N4001) koy.'],
    ],
    equiv: [
      ['78M05 / 78L05', '500 mA (DPAK/TO-220) / 100 mA (TO-92); küçük yükler için.'],
      ['LM2940 / LM1117-5.0 (LDO)', '≈ 0,5 – 1,2 V düşüm: 6 V girişten 5 V almak için.'],
      ['LM2596 / MP1584 anahtarlamalı modül', '%80 – 90 verim, soğutucusuz 1 – 3 A; çıkışta birkaç on mV dalgalanma.'],
      ['LM317', 'Ayarlı; aynı TO-220 kılıf ama farklı bacak sırası (ADJ, OUT, IN).'],
    ],
    sim: 'Simülatör 7805’i davranışsal regülatör olarak çözer: çıkış 50 mΩ’luk iç dirençle min(5 V, Vgiriş − 2 V) hedefine çekilir (yumuşak geçişli), GND’ye ≈ 5 mA sükûnet akımı akar. Güç kaybı (Vgiriş − Vçıkış)·I hesaplanır; 1,5 W üstünde soğutucu uyarısı, giriş 7 V’un altındaysa yetersiz giriş uyarısı verilir. Isıl model anma gücünü 2 W sayar: ≈ 3 W üstünde duman, ≈ 6 W üstünde birkaç saniye içinde yanma (açık devre) olur; soğutucu, ısıl kapatma ve akım sınırlaması modellenmez. Hat/yük regülasyonu hatası, dalgalanma bastırma, gürültü ve kararlılık (kondansatör ihtiyacı) da modellenmez.',
  },

  ams1117: {
    overview: [
      'AMS1117-3.3, 5 V’tan (USB, Arduino 5V pini) 3,3 V üretmek için en çok kullanılan düşük düşümlü (LDO) doğrusal regülatördür; ESP32/ESP8266 kartlarında, sensör modüllerinde ve seviye dönüştürücülerde hemen her zaman bulunur. 1 A’e kadar çıkış verir ve giriş – çıkış farkı 800 mA’de tipik 1,1 V, en çok 1,3 V’tur. Yani 4,4 V’un altındaki girişte 3,3 V’u tutamaz; zayıf bir USB kablosundan gelen 4,5 V ile bile sınırdadır.',
      'İç yapıda seri eleman bir NPN transistördür (LM1117 ile aynı mimari); hata yükselteci bant aralığı referansına göre çıkışı ayarlar. Akım sınırlaması (≈ 1,1 A) ve ısıl kapatma vardır. NPN tabanlı LDO’lar çıkışta belirli bir ESR aralığına sahip kondansatör ister: üretici veri sayfası çıkışa en az 22 µF tantal kondansatör önerir; yeterli kondansatör yoksa çıkış salınabilir. Seramik çıkış kondansatörüyle kararlı çalışmayabileceği için modül kartlarında genellikle 10 – 22 µF tantal ya da elektrolitik + 100 nF birlikte kullanılır.',
      'SOT-223 kılıfın sekmesi (büyük bacak) ÇIKIŞ’a bağlıdır ve ısıyı PCB’deki bakır alana verir. Isıl direnç büyük ölçüde bakır alanına bağlıdır; küçük modüllerde 0,5 – 1 W kayıp gövdeyi çok ısıtır. Aynı ailede 1,2 / 1,5 / 1,8 / 2,5 / 2,85 / 5,0 V sabit sürümler ve ADJ (ayarlı, 1,25 V referans) sürümü vardır; ayarlı sürüm en az ≈ 10 mA yük akımı ister.',
    ],
    absmax: [
      ['Giriş gerilimi', '15 V'],
      ['Güç kaybı', 'İç sınırlı (ısıl kapatma)'],
      ['Eklem sıcaklığı (çalışma)', '0 … +125 °C (kontrol devresi), 150 °C (güç transistörü)'],
      ['Isıl direnç θJC (SOT-223)', '≈ 15 °C/W'],
      ['Isıl direnç θJA (SOT-223, PCB’ye bağlı)', '≈ 60 – 90 °C/W'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Çıkış gerilimi', '25 °C, Iyük = 0 – 10 mA, Vgiriş = 5 V', '3,267', '3,3', '3,333', 'V'],
      ['Çıkış gerilimi (tüm koşullar)', '0 – 1 A, 4,75 – 12 V', '3,235', '3,3', '3,365', 'V'],
      ['Düşüm gerilimi', 'Iyük = 800 mA', '—', '1,1', '1,3', 'V'],
      ['Akım sınırı', 'Vgiriş − Vçıkış = 1,5 V', '0,9', '1,1', '1,5', 'A'],
      ['Sükûnet (GND) akımı', 'Vgiriş ≤ 15 V', '—', '5', '10', 'mA'],
      ['Dalgalanma bastırma', '120 Hz, Iyük = 1 A', '60', '75', '—', 'dB'],
    ],
    package: [
      ['Kılıf', 'SOT-223 (en yaygın); TO-252 (DPAK), SOT-89'],
      ['Bacak sırası (SOT-223, önden)', '1 GND (ADJ) · 2 ÇIKIŞ · 3 GİRİŞ; büyük sekme = ÇIKIŞ'],
      ['Ölçü', '≈ 6,5 × 3,5 × 1,6 mm, bacak aralığı 2,3 mm'],
    ],
    formulas: [
      { name: 'En düşük giriş', expr: 'Vgiriş(min) = 3,3 V + Vdüşüm (≈ 1,1 – 1,3 V)', note: 'Yaklaşık 4,4 – 4,6 V.' },
      { name: 'Güç kaybı', expr: 'P = (Vgiriş − 3,3 V) · Iyük', note: '5 V → 3,3 V, 500 mA: 0,85 W.' },
      { name: 'Eklem sıcaklığı', expr: 'TJ = TA + P · θJA', note: 'θJA bakır alanına göre 60 – 90 °C/W arasında değişir.' },
      { name: 'Ayarlı sürüm', expr: 'Vçıkış = 1,25 V · (1 + R2 / R1)', note: 'R1 = 120 Ω ile ≈ 10 mA en düşük yük sağlanır.' },
    ],
    example: {
      title: 'ESP32 için 5 V → 3,3 V besleme',
      given: ['Vgiriş = 5 V (USB, en kötü 4,75 V)', 'Ortalama yük 250 mA, Wi-Fi tepesinde 500 mA', 'θJA ≈ 60 °C/W (modül kartı), TA = 25 °C'],
      steps: [
        'Pay kontrolü: 4,75 − 3,3 = 1,45 V > 1,3 V en kötü düşüm → regülasyon sürer.',
        'Tepe akımda kayıp: P = (5 − 3,3) · 0,5 = 0,85 W.',
        'Sürekli bu akımda sıcaklık artışı: ΔT ≈ 0,85 · 60 ≈ 51 °C → TJ ≈ 76 °C; ortalama 250 mA’de yarısı.',
        'Tepe akım anlık olduğundan asıl risk gerilim çökmesidir: çıkışa 22 µF tantal + 100 nF, girişe 10 µF koy.',
      ],
      result: '4,75 V girişte bile 1,45 V pay; tepe kayıp 0,85 W (TJ ≈ 76 °C). Kondansatörler brownout’u önler.',
    },
    test: [
      'GİRİŞ’e 5 V ver, ÇIKIŞ’a 22 µF ve 330 Ω yük (10 mA) bağla.',
      'Çıkışı ölç: 3,27 – 3,33 V olmalı.',
      'Girişi yavaşça 4,5 V’a, sonra 4 V’a indir: 4,5 V’ta çıkış hâlâ ≈ 3,3 V, 4 V’ta ≈ 2,9 V’a düşer (düşüm bölgesi).',
      'Çıkış girişle aynıysa iç seri transistör kısa devre olmuştur; bağlı 3,3 V devreler tehlikededir.',
    ],
    trouble: [
      ['Çıkış 3,3 V yerine 2,8 – 3,0 V', 'Giriş 4,4 V’un altında (zayıf USB kablosu, diyot düşümü): girişi ölç, daha kalın kablo ya da 5 V’tan yüksek kaynak kullan.'],
      ['Çıkışta salınım, ESP32 rastgele sıfırlanıyor', 'Çıkış kondansatörü yetersiz ya da yalnız seramik: 22 µF tantal ekle.'],
      ['Regülatör dokunulamayacak kadar sıcak', '(Vgiriş − 3,3)·I fazla: 12 V’tan besleme yapılıyor olabilir. Önce 5 V’a anahtarlamalı dönüştürücüyle indir.'],
      ['Çıkışa 3,3 V yerine 5 V geldi', 'Regülatör bozulmuş (genellikle kısa devre sonrası): değiştir, bağlı entegreleri kontrol et.'],
    ],
    equiv: [
      ['LM1117-3.3', 'Aynı bacak sırası ve özellikler (TI); 10 µF tantal ile kararlı.'],
      ['MCP1700 / HT7333', 'Çok düşük sükûnet akımı (1,6 µA / 4 µA), 250 mA; pilli projeler için.'],
      ['AP2112K-3.3', 'CMOS LDO, 600 mA, 250 mV düşüm, seramik kondansatörle kararlı.'],
      ['Buck dönüştürücü (MP1584)', 'Yüksek giriş (12 – 24 V) ve yüksek akımda verimli.'],
    ],
    sim: 'Simülatör AMS1117’yi 7805 ile aynı davranışsal modelle çözer: çıkış 50 mΩ iç dirençle min(3,3 V, Vgiriş − 1,1 V) hedefine çekilir, ≈ 5 mA sükûnet akımı vardır. 1,5 W üstü kayıpta ısınma, 4,4 V altı girişte yetersiz giriş uyarısı verilir; ısıl model anma gücünü 2 W sayar (≈ 3 W üstü duman, ≈ 6 W üstü yanma). Akım sınırı (≈ 1,1 A), ısıl kapatma, düşüm geriliminin akımla değişmesi, çıkış kondansatörü kararlılığı ve SOT-223’ün gerçek ısıl sınırları modellenmez.',
  },

  lm317: {
    overview: [
      'LM317, çıkış gerilimi iki dirençle 1,25 V ile 37 V arasında ayarlanabilen, 1,5 A’lik üç bacaklı doğrusal regülatördür. Toprak bacağı yoktur: entegre, OUT ile ADJ arasında her zaman 1,25 V’luk referans gerilimini tutar. OUT–ADJ arasına R1, ADJ–GND arasına R2 bağlanınca R1’den akan sabit akım R2 üzerinde de akar ve çıkış Vçıkış = 1,25·(1 + R2/R1) olur. ADJ pininden ayrıca ≈ 50 µA akar; bu küçük hata terimi (IADJ·R2) çoğu zaman ihmal edilir.',
      'Entegrenin kendi çalışma akımı OUT pininden çıkar; bu yüzden çıkıştan en az ≈ 3,5 – 10 mA akım çekilmelidir. Klasik R1 = 240 Ω (yeni veri sayfalarında 120 Ω) seçimi bu en düşük yük akımını (1,25 / 240 ≈ 5,2 mA) dirençlerin kendisiyle sağlar. Giriş – çıkış farkı en az ≈ 1,5 – 2,5 V olmalı (akıma bağlı), en çok 40 V olabilir. Akım sınırlaması, ısıl kapatma ve güvenli çalışma alanı koruması vardır.',
      'İkinci klasik kullanım sabit akım kaynağıdır: yalnız OUT–ADJ arasına R konur ve yük ADJ’den çekilir; akım I = 1,25 V / R olur (LED ve pil şarjı için). ADJ ile GND arasına 10 µF konursa dalgalanma bastırma ≈ 65 dB’den ≈ 80 dB’ye çıkar; bu durumda ve çıkışta büyük kondansatör varken koruma diyotları (OUT→IN ve ADJ→OUT) önerilir. Eksi gerilim için tamamlayıcı LM337 vardır.',
    ],
    absmax: [
      ['Giriş – çıkış farkı', '40 V'],
      ['Güç kaybı', 'İç sınırlı (ısıl kapatma)'],
      ['Eklem sıcaklığı (çalışma)', '0 … 125 °C'],
      ['Isıl direnç θJC (TO-220)', '≈ 5 °C/W'],
      ['Isıl direnç θJA (TO-220, soğutucusuz)', '≈ 50 – 65 °C/W'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Referans gerilimi (OUT – ADJ)', '3 V ≤ Vgiriş − Vçıkış ≤ 40 V', '1,2', '1,25', '1,3', 'V'],
      ['ADJ akımı', '—', '—', '50', '100', 'µA'],
      ['ADJ akımı değişimi', '10 mA – 1,5 A, 2,5 – 40 V', '—', '0,2', '5', 'µA'],
      ['En düşük yük akımı', 'Vgiriş − Vçıkış = 40 V', '—', '3,5', '10', 'mA'],
      ['Hat regülasyonu', '3 – 40 V', '—', '0,01', '0,04', '%/V'],
      ['Yük regülasyonu', '10 mA – 1,5 A, Vçıkış ≥ 5 V', '—', '0,1', '0,5', '%'],
      ['Akım sınırı', 'Vgiriş − Vçıkış ≤ 15 V', '1,5', '2,2', '—', 'A'],
      ['Dalgalanma bastırma', '120 Hz, CADJ = 10 µF', '66', '80', '—', 'dB'],
    ],
    package: [
      ['Kılıf', 'TO-220 (T); SMD: D2PAK, SOT-223 (1 A); LM317L: TO-92, 100 mA'],
      ['Bacak sırası (önden)', '1 ADJ · 2 OUT · 3 IN; sekme OUT’a bağlıdır'],
      ['Soğutucu', 'Sekme OUT gerilimindedir: metal kasaya yalıtım pulu ile bağla'],
    ],
    formulas: [
      { name: 'Çıkış gerilimi', expr: 'Vçıkış = 1,25 V · (1 + R2 / R1) + IADJ · R2', note: 'IADJ ≈ 50 µA; R2 küçükse ikinci terim ihmal edilir.' },
      { name: 'R2 seçimi', expr: 'R2 = R1 · (Vçıkış / 1,25 − 1)', note: 'R1 = 240 Ω ya da 120 Ω.' },
      { name: 'Sabit akım kaynağı', expr: 'I = 1,25 V / R', note: 'R gücü: P = 1,25 · I. 100 mA için 12,5 Ω, 0,125 W.' },
      { name: 'Güç kaybı', expr: 'P = (Vgiriş − Vçıkış) · Iyük', note: 'TJ = TA + P · θ ile soğutucu seç.' },
      { name: 'En düşük giriş', expr: 'Vgiriş ≥ Vçıkış + ≈ 2 V', note: 'Düşüm 1 A’de ≈ 2 V, küçük akımda ≈ 1,5 V.' },
    ],
    example: {
      title: '12 V adaptörden 9 V çıkış',
      given: ['Vgiriş = 12 V, hedef Vçıkış = 9 V', 'R1 = 240 Ω, IADJ ≈ 50 µA'],
      steps: [
        'Hesaplanan R2 = 240 · (9 / 1,25 − 1) = 1488 Ω → E24’te 1,5 kΩ seçilir.',
        'Çıkış: 1,25 · (1 + 1500/240) ≈ 9,06 V; IADJ katkısı 50 µA · 1,5 kΩ = 0,075 V → ≈ 9,14 V.',
        'R1 akımı: 1,25 / 240 ≈ 5,2 mA → en düşük yük akımı dirençlerle sağlanır.',
        'Giriş – çıkış farkı 12 − 9,14 ≈ 2,9 V > 2 V: regülasyon sürer. 300 mA yükte kayıp ≈ 0,86 W.',
      ],
      result: 'R1 = 240 Ω, R2 = 1,5 kΩ → Vçıkış ≈ 9,1 V; 300 mA’de ≈ 0,9 W kayıp.',
    },
    test: [
      'R1 = 240 Ω (OUT–ADJ) ve R2 = 1 kΩ potansiyometre (ADJ–GND) ile kur, girişe 12 V ver.',
      'OUT–ADJ arasını ölç: 1,20 – 1,30 V olmalı (her ayarda sabit).',
      'Potansiyometreyi çevir: çıkış ≈ 1,25 V’tan ≈ 6,5 V’a kadar düzgün değişmeli.',
      'Çıkış hep girişe yakınsa ADJ bağlantısı kopuk ya da R2 açık devre; hep 1,25 V ise R2 kısa devre.',
    ],
    trouble: [
      ['Yük yokken çıkış hesaplanandan yüksek', 'En düşük yük akımı sağlanmıyor: R1’i 240 Ω’dan büyük seçme ya da çıkışa ek yük direnci koy.'],
      ['Çıkış istenen değere çıkmıyor', 'Giriş – çıkış farkı 2 V’tan az: daha yüksek giriş kullan.'],
      ['Bacak sırası 7805’e göre bağlandı, çıkış yok', 'LM317’de sıra ADJ–OUT–IN’dir; 78xx gibi GİRİŞ–GND–ÇIKIŞ değil.'],
      ['Soğutucuyu kasaya vidalayınca kısa devre', 'Sekme OUT’a bağlıdır: mika/silikon pul ve plastik burç kullan.'],
    ],
    equiv: [
      ['LM337', 'Eksi ayarlı regülatör (−1,25 … −37 V); bacak sırası farklıdır.'],
      ['LM350 / LM338', 'Aynı yapı, 3 A / 5 A.'],
      ['LM317L (TO-92)', '100 mA’lik küçük sürüm.'],
      ['LM2596-ADJ modülü', 'Anahtarlamalı ayarlı dönüştürücü: büyük gerilim farkında verimli.'],
    ],
    sim: 'Simülatör LM317’yi davranışsal olarak çözer: OUT, min(ADJ + 1,25 V, IN − 1,6 V) hedefine 50 mΩ iç dirençle çekilir (yumuşak geçişli), ADJ pininden ≈ 50 µA akar. Güç kaybı (IN − OUT)·I hesaplanır; 1,5 W üstünde soğutucu uyarısı, giriş – çıkış farkı 1,8 V’un altındayken yetersiz fark uyarısı verilir. Isıl model anma gücünü 2 W sayar (≈ 3 W duman, ≈ 6 W yanma). En düşük yük akımı şartı, akım sınırlaması, ısıl kapatma, düşümün akımla değişmesi ve dalgalanma bastırma modellenmez.',
  },

  pc817: {
    overview: [
      'PC817, Sharp’ın (bugün pek çok üreticinin) tek kanallı optokuplörüdür: DIP-4 kılıfın içinde bir kızılötesi LED (GaAs, ≈ 940 nm) ve karşısında bir NPN fototransistör bulunur. LED’den akım geçince ışık fototransistörün bazına düşer ve kollektör akımı akar. İki taraf arasında yalnız ışık geçtiği için giriş ve çıkış devrelerinin toprakları ayrı olabilir; yalıtım dayanımı 5000 V RMS’tir. Şebeke algılama, PLC girişleri (24 V), anahtarlamalı güç kaynaklarının geri besleme hattı ve gürültülü motor devrelerini mikrodenetleyiciden ayırmak için kullanılır.',
      'Optokuplörün kazancı akım aktarım oranı (CTR = IC / IF) ile verilir. PC817’de CTR, IF = 5 mA ve VCE = 5 V’ta %50 ile %600 arasındadır ve parçalar sınıflara ayrılır: A (%80 – 160), B (%130 – 260), C (%200 – 400), D (%300 – 600); gövdedeki harf bu sınıftır. CTR sıcaklıkla ve yıllar içinde LED yaşlandıkça düşer; tasarımda en düşük CTR’nin yarısıyla bile çıkışın doyuma gitmesi sağlanmalıdır.',
      'Fototransistörün büyük taban–kollektör kapasitesi yüzünden PC817 yavaştır: yükselme/düşme süreleri birkaç µs’dir ve yük direnci büyüdükçe uzar. Bu nedenle birkaç kHz’in üstündeki dijital sinyaller (UART 9600 baud sınırdadır) için 6N137 gibi hızlı mantık çıkışlı optokuplörler tercih edilir. Çıkış, pull-up direnciyle (kollektör çıkışı, ters mantık) ya da emiterden GND’ye dirençle (aynı mantık) bağlanabilir.',
    ],
    absmax: [
      ['LED ileri akımı IF', '50 mA'],
      ['LED ters gerilimi VR', '6 V'],
      ['LED tepe akımı (100 µs darbe)', '1 A'],
      ['Kollektör – emiter gerilimi VCEO', '35 V'],
      ['Kollektör akımı IC', '50 mA'],
      ['Toplam güç kaybı', '200 mW'],
      ['Yalıtım gerilimi (1 dk)', '5000 V RMS'],
      ['Çalışma sıcaklığı', '−30 … +100 °C'],
    ],
    elec: [
      ['LED ileri gerilimi VF', 'IF = 20 mA', '—', '1,2', '1,4', 'V'],
      ['LED ters akımı', 'VR = 4 V', '—', '—', '10', 'µA'],
      ['Akım aktarım oranı CTR', 'IF = 5 mA, VCE = 5 V', '50', '—', '600', '%'],
      ['Doyum gerilimi VCE(sat)', 'IF = 20 mA, IC = 1 mA', '—', '0,1', '0,2', 'V'],
      ['Karanlık akım ICEO', 'VCE = 20 V', '—', '—', '100', 'nA'],
      ['Yükselme süresi tr', 'VCE = 2 V, IC = 2 mA, RL = 100 Ω', '—', '4', '18', 'µs'],
      ['Düşme süresi tf', 'VCE = 2 V, IC = 2 mA, RL = 100 Ω', '—', '3', '18', 'µs'],
      ['Kesim frekansı', 'RL = 100 Ω, −3 dB', '—', '80', '—', 'kHz'],
    ],
    package: [
      ['Kılıf', 'DIP-4 (≈ 4,6 × 6,5 mm, bacak aralığı 2,54 mm, satır aralığı 7,62 mm); SMD: SOP-4 (“S” sonekli)'],
      ['Pin sırası', '1 Anot · 2 Katot · 3 Emiter · 4 Kollektör; nokta pin 1’i gösterir'],
      ['Çok kanallı', 'PC827 (2 kanal, DIP-8), PC847 (4 kanal, DIP-16)'],
    ],
    formulas: [
      { name: 'LED seri direnci', expr: 'R = (Vgiriş − VF) / IF', note: 'VF ≈ 1,2 V; IF tipik 5 – 20 mA.' },
      { name: 'Kollektör akımı', expr: 'IC = CTR · IF', note: 'Tasarımda en düşük CTR (ör. %50) kullanılır.' },
      { name: 'Doyum şartı', expr: 'CTRmin · IF > (VCC − VCE(sat)) / RL', note: 'Sağlanırsa çıkış ≈ 0,1 – 0,2 V’a iner.' },
      { name: 'Ters LED koruması', expr: 'VR ≤ 6 V', note: 'AC ya da ters gerilim varsa LED’e ters paralel 1N4148 koy.' },
    ],
    example: {
      title: '24 V PLC sinyalini Arduino’ya yalıtarak almak',
      given: ['Giriş: 24 V DC sinyal', 'Hedef IF ≈ 10 mA, VF ≈ 1,2 V', 'Çıkış: kollektör 10 kΩ ile 5 V’a, emiter GND’ye; CTRmin = %50'],
      steps: [
        'LED direnci: R = (24 − 1,2) / 0,01 = 2280 Ω → 2,2 kΩ; IF = 22,8 / 2200 ≈ 10,4 mA.',
        'Direnç gücü: P = I²·R ≈ 0,0104² · 2200 ≈ 0,24 W → 1/2 W direnç seç (1/4 W sınırda).',
        'Çıkışın sağlayabileceği akım: IC ≥ 0,5 · 10,4 ≈ 5,2 mA; gereken akım 5 V / 10 kΩ = 0,5 mA.',
        'Gereken akım, sağlanabilenin onda birinden az: transistör tam doyumda, çıkış ≈ 0,1 – 0,2 V (LOW). Sinyal yokken çıkış 5 V (HIGH).',
      ],
      result: '2,2 kΩ / 1/2 W giriş direnci (≈ 10,4 mA), 10 kΩ pull-up: 24 V geldiğinde Arduino girişi LOW (ters mantık).',
    },
    code: {
      lang: 'cpp',
      title: 'Yalıtılmış girişi okuma (Arduino)',
      src: `// PC817 kollektörü D2'ye (iç pull-up), emiteri Arduino GND'sine.
// LED tarafı 24 V devresinde, 2,2 kΩ ile. Sinyal varken D2 LOW olur.
const int OPTO = 2;
const int LED = 13;

void setup() {
  pinMode(OPTO, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  bool sinyal = digitalRead(OPTO) == LOW;   // ters mantık
  digitalWrite(LED, sinyal ? HIGH : LOW);
  Serial.println(sinyal ? "24 V VAR" : "24 V yok");
  delay(200);
}`,
    },
    test: [
      'Multimetrenin diyot kademesinde pin 1 (+) – pin 2 (−) arası ≈ 1,0 – 1,2 V, ters yönde açık devre okunmalı.',
      'LED’i 5 V + 470 Ω ile yak (IF ≈ 8 mA). Kollektör–emiter arasında (ohm kademesi, kırmızı prob kollektörde) direnç birkaç yüz ohm’a düşmeli.',
      'LED sönükken kollektör–emiter açık devre (MΩ) olmalı.',
      'CTR’yi ölç: kollektöre 5 V + 1 kΩ bağla, IF = 5 mA verip kollektör akımını ölç; IC / IF %50’nin altındaysa parça yaşlanmış ya da düşük sınıflıdır.',
    ],
    trouble: [
      ['Çıkış hiç LOW olmuyor', 'LED ters bağlı ya da seri direnç çok büyük: IF’i ölç, en az 2 – 5 mA olmalı.'],
      ['Çıkış LOW ama 0,8 – 2 V’ta kalıyor', 'Doyum yok: CTR × IF, pull-up akımından küçük. IF’i artır ya da pull-up’ı büyüt (10 – 47 kΩ).'],
      ['Hızlı sinyal (UART, PWM) bozuluyor', 'PC817 µs mertebesinde yavaş: pull-up’ı küçült (1 kΩ) ya da 6N137 / H11L1 kullan.'],
      ['Şebekeyi algılarken LED kısa sürede bozuldu', 'Ters yarı periyotta 6 V ters gerilim aşılıyor: ters paralel diyot ekle ya da çift LED’li (PC814) seç.'],
    ],
    equiv: [
      ['PC814 / LTV-814', 'Ters paralel iki LED: AC sinyal ve şebeke algılama.'],
      ['6N137 / HCPL-2601', '10 Mbit/s mantık çıkışlı hızlı optokuplör (5 V besleme ister).'],
      ['4N35', 'Baz ucu da dışarıda (DIP-6), CTR ≥ %100; benzer hız.'],
      ['MOC3021 / MOC3041', 'Triyak çıkışlı: şebeke yükünü (triyakla) anahtarlamak için.'],
    ],
    sim: 'Simülatör PC817’nin girişini VF ≈ 1,2 V (20 mA’de) olan bir diyot, çıkışını LED akımıyla kontrol edilen bir akım kaynağı olarak çözer: IC = CTR · IF · tanh(VCE / 0,15 V); CTR sabit %100’dür (seçilemez) ve VCE ≈ 0’a inerken akım sıfıra gider (doyum yaklaşık olarak). Yalıtım, CTR sınıfları ve sıcaklık/yaşlanma etkisi, karanlık akım, yükselme/düşme süreleri ve aşırı akımda LED’in bozulması modellenmez.',
  },

  hc595: {
    overview: [
      '74HC595, 8 bitlik seri giriş – paralel çıkışlı kaydırma yazmacıdır: üç mikrodenetleyici pini (veri, kaydırma saati, mandal saati) ile 8 çıkış kontrol edilir ve QH′ ucundan bir sonraki entegreye zincirlenerek 16, 24, 32… çıkışa genişletilir. LED dizileri, 7 segment göstergeler, röle kartları ve LED matrisleri için standart çıkış genişleticidir.',
      'İçeride iki ayrı 8 bitlik yazmaç vardır. Kaydırma yazmacı, SRCLK’in her yükselen kenarında SER’deki biti içeri alır ve mevcut bitleri bir basamak kaydırır; en son bit QH′ çıkışına düşer. Depolama (mandal, latch) yazmacı ise RCLK’in yükselen kenarında kaydırma yazmacının içeriğini bir anda kopyalar ve QA – QH çıkışlarına verir. Böylece veri kaydırılırken çıkışlar titremez; tüm 8 çıkış aynı anda değişir. SRCLR (aktif düşük) yalnız kaydırma yazmacını temizler, OE (aktif düşük) ise çıkışları yüksek empedansa alır; OE’ye PWM verilerek tüm LED’lerin parlaklığı birlikte ayarlanabilir.',
      'Çıkışlar ±6 mA’de VOH ≥ 3,98 V verecek şekilde belirlenmiştir; pin başına mutlak sınır ±35 mA, VCC ve GND pinlerinden toplam akım ±70 mA’dir. Sekiz LED’in her biri 20 mA çekerse toplam 160 mA olur ve sınır çok aşılır; bu yüzden LED akımı 5 – 8 mA tutulur ya da yüksek akım için TPIC6B595 / ULN2803 gibi sürücüler kullanılır. Arduino’da shiftOut(veri, saat, MSBFIRST, bayt) fonksiyonu kaydırmayı yapar; ardından RCLK’e bir darbe verilir.',
    ],
    absmax: [
      ['Besleme gerilimi (VCC)', '−0,5 … +7 V'],
      ['Giriş / çıkış gerilimi', '−0,5 … VCC + 0,5 V'],
      ['Sürekli çıkış akımı (pin başına)', '±35 mA'],
      ['VCC ya da GND pininden toplam akım', '±70 mA'],
      ['Giriş kenetleme akımı', '±20 mA'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Giriş HIGH eşiği VIH', 'VCC = 4,5 V', '3,15', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'VCC = 4,5 V', '—', '—', '1,35', 'V'],
      ['Çıkış HIGH VOH (QA – QH)', 'VCC = 4,5 V, IOH = −6 mA', '3,98', '4,3', '—', 'V'],
      ['Çıkış LOW VOL (QA – QH)', 'VCC = 4,5 V, IOL = 6 mA', '—', '0,17', '0,26', 'V'],
      ['Sükûnet besleme akımı', 'VCC = 6 V', '—', '—', '8', 'µA'],
      ['En yüksek saat frekansı', 'VCC = 4,5 V', '≈ 25', '—', '—', 'MHz'],
      ['SER kurulma süresi (SRCLK↑ önce)', 'VCC = 4,5 V', '≈ 20', '—', '—', 'ns'],
      ['Saat darbe genişliği', 'VCC = 4,5 V', '≈ 16', '—', '—', 'ns'],
    ],
    package: [
      ['Kılıf', 'DIP-16 (N); SMD: SOIC-16 (D), TSSOP-16 (PW)'],
      ['Gövde', '≈ 19,3 × 6,35 mm, bacak aralığı 2,54 mm, satır aralığı 7,62 mm'],
      ['Pin sırası', '1 QB … 7 QH · 8 GND · 9 QH′ · 10 SRCLR · 11 SRCLK · 12 RCLK · 13 OE · 14 SER · 15 QA · 16 VCC'],
    ],
    formulas: [
      { name: 'Çıkış sayısı', expr: 'N = 8 · entegre sayısı', note: 'Zincirde ilk entegrenin QH′ ucu ikincinin SER’ine bağlanır.' },
      { name: 'LED akımı', expr: 'I = (VCC − Vf) / (R + Rçıkış)', note: 'Rçıkış ≈ 40 – 50 Ω (5 V’ta).' },
      { name: 'Toplam akım sınırı', expr: 'Σ I(QA … QH) ≤ 70 mA', note: 'Aynı anda yanan tüm LED’lerin akımı.' },
      { name: 'Güncelleme süresi', expr: 't ≈ 8 · N · tbit + tmandal', note: 'shiftOut her bit için birkaç µs harcar (Uno’da ≈ 100 µs / bayt).' },
    ],
    example: {
      title: '8 LED için direnç seçimi (toplam 70 mA sınırı)',
      given: ['VCC = 5 V, kırmızı LED Vf ≈ 2,0 V', 'Çıkış iç direnci ≈ 50 Ω', 'Sekiz LED aynı anda yanabilir'],
      steps: [
        '220 Ω ile: I = 3,0 / 270 ≈ 11,1 mA; 8 LED → ≈ 89 mA > 70 mA: sınır aşılır.',
        '330 Ω ile: I = 3,0 / 380 ≈ 7,9 mA; 8 LED → ≈ 63 mA: sınırın hemen altında, pay yok.',
        '470 Ω ile: I = 3,0 / 520 ≈ 5,8 mA; 8 LED → ≈ 46 mA: güvenli, LED’ler yine net görünür.',
      ],
      result: '470 Ω seç: LED başına ≈ 5,8 mA, toplam ≈ 46 mA.',
    },
    code: {
      lang: 'cpp',
      title: '74HC595 ile 8 LED’de ikili sayaç',
      src: `// SER → D11, SRCLK → D12, RCLK → D8. OE → GND, SRCLR → 5 V.
const int VERI = 11, SAAT = 12, MANDAL = 8;

void setup() {
  pinMode(VERI, OUTPUT);
  pinMode(SAAT, OUTPUT);
  pinMode(MANDAL, OUTPUT);
}

void loop() {
  for (int n = 0; n < 256; n++) {
    digitalWrite(MANDAL, LOW);
    shiftOut(VERI, SAAT, MSBFIRST, n);   // önce QH'ye gidecek bit
    digitalWrite(MANDAL, HIGH);          // 8 çıkış aynı anda güncellenir
    delay(200);
  }
}`,
    },
    test: [
      'Pin 16’ya 5 V, pin 8’e GND, OE’yi (13) GND’ye, SRCLR’yi (10) 5 V’a bağla; VCC–GND’ye 100 nF koy.',
      'SER’i 5 V’a bağla ve SRCLK’e bir butonla (10 kΩ pull-down + 100 nF debounce) birkaç darbe ver, sonra RCLK’e bir darbe ver: QA’dan başlayarak LED’ler yanmalı.',
      'SER’i GND’ye alıp tekrarla: LED’ler sırayla sönmeli. QH′ (pin 9), son kaydırılan biti göstermeli.',
      'OE’yi 5 V’a çek: tüm çıkışlar yüksek empedansa geçmeli, LED’ler sönmeli.',
    ],
    trouble: [
      ['Hiçbir LED yanmıyor', 'OE (13) GND’de değil ya da SRCLR (10) GND’de kalmış: OE → GND, SRCLR → VCC.'],
      ['LED’ler kaydırma sırasında titriyor', 'RCLK, SRCLK’e bağlanmış ya da mandal kullanılmıyor: RCLK’i ayrı pinden yalnız kaydırma bitince ver.'],
      ['Bitler ters sırada', 'MSBFIRST/LSBFIRST seçimi ya da LED’lerin QA/QH sırası ters: biri değiştirilir.'],
      ['Rastgele LED’ler yanıyor, entegre ısınıyor', 'Dekuplaj yok ya da toplam akım 70 mA’i aşıyor: 100 nF ekle, LED dirençlerini büyüt.'],
      ['Zincirdeki ikinci entegre çalışmıyor', 'QH′ (pin 9) yerine QH (pin 7) ikinci SER’e bağlanmış; saat ve mandal hatları ortak olmalı.'],
    ],
    equiv: [
      ['74HCT595', 'TTL uyumlu girişler (VIH 2 V): 3,3 V mikrodenetleyiciyle 5 V’ta çalışırken.'],
      ['TPIC6B595', 'Açık akaçlı 150 mA çıkışlar, 50 V: röle ve yüksek akımlı LED.'],
      ['MAX7219', '8 × 8 matris / 8 hane sürücü, akım ayarlı, tarama dahili.'],
      ['74HC165', 'Tersi: paralel giriş – seri çıkış, çok sayıda buton okumak için.'],
    ],
    sim: 'Simülatör 74HC595’i bit düzeyinde modeller: SRCLK yükselen kenarında SER kaydırma yazmacına alınır, RCLK yükselen kenarında mandala kopyalanır; SRCLR LOW iken kaydırma yazmacı sıfırlanır, OE HIGH iken QA – QH yüksek empedansa geçer. Boşta SRCLR HIGH, boşta OE LOW (etkin) sayılır. Çıkışlar 40 Ω iç dirençle VCC’ye ya da GND’ye bağlanır; besleme 2 V altında çıkışlar sürülmez. Girişler 0,7·VCC üstü HIGH, 0,3·VCC altı LOW okunur. Kurulma/tutma süreleri, en yüksek saat frekansı, pin başına ve toplam (70 mA) akım sınırı ve 6 V üstü besleme uyarısı modellenmez.',
  },

  cd4017: {
    overview: [
      'CD4017B, CMOS 4000 serisinden onluk (decade) Johnson sayıcı ve kod çözücüdür: on çıkışından (Q0 – Q9) her an yalnız biri HIGH’tır ve CLK’in her yükselen kenarında HIGH çıkış bir sonrakine geçer. Dokuzdan sonra yeniden Q0’a döner. 555 ile birlikte “yürüyen ışık” (LED kovalamacası), sıralı zamanlayıcılar, ÷N frekans bölücüler ve basit sıralayıcılar için klasik bir entegredir.',
      'İçeride beş flip-flop’tan oluşan bir Johnson sayıcı ve on adet 2 girişli AND kod çözücü vardır; bu yapı çıkışlarda geçiş anında hiç kısa “çakışma” (glitch) üretmez. Saat girişi Schmitt tetiklidir, yavaş kenarlarda da güvenle sayar. CLOCK INHIBIT (INH, pin 13) HIGH iken sayma durur; INH aynı zamanda ikinci (düşen kenarla sayan) saat girişi olarak kullanılabilir. RESET (pin 15) HIGH olunca sayaç anında Q0’a döner. CARRY OUT (CO, pin 12) Q0 – Q4 sırasında HIGH, Q5 – Q9 sırasında LOW’dur; on saatte bir periyot üretir ve ikinci bir 4017’yi sürmek için kullanılır.',
      'N’ye bölmek için (N < 10) Q_N çıkışı RESET’e bağlanır: sayaç Q_N’e geldiği anda sıfırlanır, böylece Q0 … Q(N−1) döngüsü elde edilir. 3 – 18 V aralığında çalıştığından 9 V pille doğrudan kullanılır, ama çıkışlar zayıftır: 5 V’ta yalnız ≈ 0,5 – 1 mA, 10 V’ta ≈ 1,3 – 2,6 mA verir. LED’ler çıkıştan doğrudan sürülürse sönük yanar ve çıkış gerilimi çöker; parlak ışık için her çıkışa bir transistör ya da ULN2003 konur.',
    ],
    absmax: [
      ['Besleme gerilimi (VDD)', '−0,5 … +20 V'],
      ['Giriş gerilimi', '−0,5 … VDD + 0,5 V'],
      ['Giriş akımı (her giriş)', '±10 mA'],
      ['Paket gücü (DIP)', '500 mW'],
      ['Çıkış transistörü gücü', '100 mW'],
      ['Depolama sıcaklığı', '−65 … +150 °C'],
    ],
    elec: [
      ['Çalışma gerilimi', '—', '3', '—', '18', 'V'],
      ['En yüksek saat frekansı', 'VDD = 5 V', '≈ 1', '≈ 2', '—', 'MHz'],
      ['En yüksek saat frekansı', 'VDD = 10 V', '≈ 2,5', '≈ 5', '—', 'MHz'],
      ['Çıkış HIGH akımı IOH', 'VDD = 5 V, VO = 4,6 V', '−0,51', '−1', '—', 'mA'],
      ['Çıkış HIGH akımı IOH', 'VDD = 10 V, VO = 9,5 V', '−1,3', '−2,6', '—', 'mA'],
      ['Sükûnet akımı IDD', 'VDD = 5 V', '—', '0,04', '5', 'µA'],
      ['Yayılma gecikmesi CLK → Q', 'VDD = 5 V, CL = 50 pF', '—', '≈ 325', '≈ 650', 'ns'],
      ['Giriş LOW eşiği VIL', 'VDD = 5 V', '—', '—', '1,5', 'V'],
      ['Giriş HIGH eşiği VIH', 'VDD = 5 V', '3,5', '—', '—', 'V'],
    ],
    package: [
      ['Kılıf', 'DIP-16 (E); SMD: SOIC-16 (M), TSSOP-16'],
      ['Gövde', '≈ 19,3 × 6,35 mm, bacak aralığı 2,54 mm, satır aralığı 7,62 mm'],
      ['Pin sırası', '1 Q5 · 2 Q1 · 3 Q0 · 4 Q2 · 5 Q6 · 6 Q7 · 7 Q3 · 8 VSS · 9 Q8 · 10 Q4 · 11 Q9 · 12 CO · 13 INH · 14 CLK · 15 RST · 16 VDD'],
    ],
    formulas: [
      { name: 'Her çıkışın HIGH süresi', expr: 'tadım = 1 / fsaat', note: '10 Hz saatte her LED 100 ms yanar.' },
      { name: 'Tam tur süresi', expr: 'Ttur = N / fsaat', note: 'N = 10 (ya da RESET ile kısaltılmış N).' },
      { name: 'N’ye bölme', expr: 'Q_N → RESET  ⇒  fçıkış = fsaat / N', note: 'CO çıkışı 10’a bölünmüş, %50 doluluklu sinyaldir.' },
      { name: '555 saat kaynağı', expr: 'f = 1,44 / ((R1 + 2·R2) · C)', note: 'Yürüyen ışık hızını R2 ile ayarla.' },
    ],
    example: {
      title: '555 + 4017 ile 10 LED’li yürüyen ışık',
      given: ['555: R1 = 1 kΩ, R2 = 68 kΩ, C = 1 µF; VDD = 9 V', '4017 çıkışlarına birer transistör + LED'],
      steps: [
        'Saat frekansı: f = 1,44 / ((1 k + 2 · 68 k) · 1 µF) ≈ 10,5 Hz.',
        'Her LED’in yanma süresi: 1 / 10,5 ≈ 95 ms.',
        'Tam tur (10 adım): 10 / 10,5 ≈ 0,95 s.',
        'Yalnız 6 LED isteniyorsa Q6 (pin 5) RESET’e (pin 15) bağlanır: tur 6 adıma, ≈ 0,57 s’ye kısalır.',
      ],
      result: 'f ≈ 10,5 Hz → LED başına ≈ 95 ms, tam tur ≈ 0,95 s.',
    },
    code: {
      lang: 'cpp',
      title: '4017’yi Arduino’dan saatlemek',
      src: `// CLK (14) → D3, RST (15) → D4, INH (13) → GND, VDD = 5 V.
const int CLK = 3, RST = 4;

void setup() {
  pinMode(CLK, OUTPUT);
  pinMode(RST, OUTPUT);
  digitalWrite(RST, HIGH);   // Q0'dan başla
  delay(1);
  digitalWrite(RST, LOW);
}

void loop() {
  digitalWrite(CLK, HIGH);   // yükselen kenar: sonraki çıkış
  delay(5);
  digitalWrite(CLK, LOW);
  delay(145);
}`,
    },
    test: [
      'Pin 16’ya 9 V, pin 8’e GND; INH (13) ve RST (15) GND’ye. Q0 (pin 3) ile GND arasında ölç: ilk açılışta herhangi bir çıkış HIGH olabilir, RST’ye bir an VDD ver: Q0 HIGH olmalı.',
      'CLK’e debounce’lu bir butonla darbe ver: her basışta HIGH çıkış sıradaki pine geçmeli (pin sırası karışıktır, pin listesine bak).',
      'CO’yu (12) izle: ilk beş sayımda HIGH, sonraki beşte LOW olmalı.',
      'INH’yi VDD’ye çek: saat darbelerine rağmen sayma durmalı.',
    ],
    trouble: [
      ['Bir basışta birkaç adım atlıyor', 'Buton sıçraması: CLK girişine RC (10 kΩ + 1 µF) koy ya da 555 monostable ile temizle.'],
      ['Sayaç hiç ilerlemiyor', 'INH (13) ya da RST (15) boşta veya HIGH: ikisini de GND’ye bağla.'],
      ['LED’ler çok sönük, çıkış gerilimi düşük', 'CD4017 çıkışı ≈ 1 – 2 mA verir: her çıkışa 10 kΩ + NPN transistör ya da ULN2003 ekle.'],
      ['Açılışta rastgele bir LED’le başlıyor', 'Açılışta sıfırlama yok: RST’yi 100 nF ile VDD’ye, 100 kΩ ile GND’ye bağla (güç verilince kısa bir sıfırlama darbesi).'],
    ],
    equiv: [
      ['CD4022', 'Sekizlik (÷8) sayıcı, 8 kod çözülmüş çıkış.'],
      ['74HC4017', 'Hızlı CMOS sürüm (2 – 6 V), ±5 mA çıkışlar; 5 V devrelerde.'],
      ['74HC595 + mikrodenetleyici', 'Programlanabilir sıra ve desen.'],
      ['CD4026 / CD4033', 'Onluk sayıcı + 7 segment kod çözücü (gösterge sürmek için).'],
    ],
    sim: 'Simülatör 4017’yi sayaç durumu (0 – 9) olarak modeller: CLK’in yükselen kenarında, INH ve RST LOW ise sayım bir artar; RST HIGH iken sayaç 0’da kalır. Seçili çıkış ve CO (sayım < 5 iken HIGH) 250 Ω iç dirençle VDD’ye, diğerleri GND’ye bağlanır; besleme 2 V altında çıkışlar sürülmez. Girişler 0,7·VDD üstü HIGH, 0,3·VDD altı LOW okunur; CLK, RST ya da INH boşta ise uyarı verilir. INH’nin ikinci saat girişi olarak kullanımı, Schmitt histerezisi, yayılma gecikmesi, en yüksek saat frekansı ve 18 V üstü besleme uyarısı modellenmez; açılışta sayaç Q0’dan başlar.',
  },

  hc74: {
    overview: [
      '74HC74, iki bağımsız pozitif kenar tetiklemeli D tipi flip-flop içerir. Her flip-flop, CLK’in yükselen kenarında D girişindeki seviyeyi Q çıkışına kopyalar ve bir sonraki yükselen kenara kadar saklar; Q̅ her zaman Q’nun tersidir. Kenarın dışında D değişse bile çıkış etkilenmez. Bu “örnekle ve tut” davranışı 1 bitlik bellek, senkronizasyon, frekans bölme, kaydırma yazmacı ve sayıcıların temel yapı taşıdır.',
      'Her flip-flop’un ayrıca iki asenkron girişi vardır: PRE̅ (preset, aktif düşük) Q’yu saatten bağımsız olarak hemen 1 yapar, CLR̅ (clear, aktif düşük) hemen 0 yapar. Kullanılmayanlar mutlaka VCC’ye bağlanmalıdır. İkisi birden LOW olursa Q ve Q̅ ikisi de HIGH olur; bu geçersiz durumdur ve girişler bırakıldığında sonuç belirsizdir. Doğru çalışma için D, saat kenarından en az kurulma süresi (tsu ≈ 20 ns, 4,5 V’ta) önce kararlı olmalıdır; aksi halde çıkış kısa süre kararsız kalabilir (metastabilite).',
      'Q̅ çıkışı D’ye bağlanırsa flip-flop her saat kenarında durum değiştirir (toggle) ve giriş frekansını ikiye böler. İki flip-flop art arda bağlanınca 4’e bölen bir asenkron (ripple) sayıcı, Q1 → D2 bağlanınca 2 bitlik kaydırma yazmacı elde edilir. Buton gibi asenkron bir sinyali mikrodenetleyici saatine senkronlamak için iki flip-flop’lu zincir kullanılır.',
    ],
    absmax: HC_ABSMAX,
    elec: [
      ['Giriş HIGH eşiği VIH', 'VCC = 4,5 V', '3,15', '—', '—', 'V'],
      ['Giriş LOW eşiği VIL', 'VCC = 4,5 V', '—', '—', '1,35', 'V'],
      ['Çıkış HIGH VOH', 'VCC = 4,5 V, IOH = −4 mA', '3,98', '4,3', '—', 'V'],
      ['Çıkış LOW VOL', 'VCC = 4,5 V, IOL = 4 mA', '—', '0,17', '0,26', 'V'],
      ['En yüksek saat frekansı', 'VCC = 4,5 V', '25', '≈ 50', '—', 'MHz'],
      ['Kurulma süresi tsu (D → CLK↑)', 'VCC = 4,5 V', '≈ 20', '—', '—', 'ns'],
      ['Tutma süresi th', 'VCC = 4,5 V', '0', '—', '—', 'ns'],
      ['Sükûnet besleme akımı', 'VCC = 6 V', '—', '—', '4', 'µA'],
    ],
    package: [
      ...HC_PACKAGE,
      ['Pin sırası', '1 1CLR̅ · 2 1D · 3 1CLK · 4 1PRE̅ · 5 1Q · 6 1Q̅ · 7 GND · 8 2Q̅ · 9 2Q · 10 2PRE̅ · 11 2CLK · 12 2D · 13 2CLR̅ · 14 VCC'],
    ],
    formulas: [
      { name: 'Karakteristik denklem', expr: 'Q(n+1) = D  (CLK↑ anında)', note: 'Kenarlar arasında Q(n+1) = Q(n).' },
      { name: 'Toggle (÷2)', expr: 'D = Q̅  ⇒  fçıkış = fsaat / 2', note: 'Çıkış doluluk oranı her zaman %50 olur.' },
      { name: 'Ripple sayıcı', expr: 'fçıkış = fsaat / 2^n', note: 'n flip-flop art arda; her katın gecikmesi toplanır.' },
      { name: 'Zamanlama şartı', expr: 'Tsaat ≥ tpd(CLK→Q) + tlojik + tsu', note: 'Senkron devrede en yüksek saat frekansını belirler.' },
    ],
    example: {
      title: 'İki flip-flop ile 1 kHz’i 4’e bölmek',
      given: ['Giriş: 1 kHz kare dalga (555)', '1Q̅ → 1D, 2Q̅ → 2D (her flip-flop toggle)', '1Q → 2CLK'],
      steps: [
        'Birinci flip-flop her yükselen kenarda durum değiştirir: 1Q = 1000 / 2 = 500 Hz, %50 doluluk.',
        'İkinci flip-flop 1Q’nun yükselen kenarlarıyla saatlenir: 2Q = 500 / 2 = 250 Hz.',
        'PRE̅ ve CLR̅ dört girişin hepsi VCC’ye bağlanır; aksi halde boşta kalan giriş sayacı rastgele kurar/sıfırlar.',
      ],
      result: '1Q = 500 Hz, 2Q = 250 Hz: 2 bitlik ikili sayıcı (00 → 01 → 10 → 11).',
    },
    test: HC_TEST.slice(0, 1).concat([
      'D’yi VCC’ye bağla, CLK’e debounce’lu bir butonla darbe ver: ilk kenarda Q HIGH, Q̅ LOW olmalı. D’yi GND’ye alıp yeniden bas: Q LOW olmalı.',
      'CLK’e dokunmadan D’yi değiştir: Q değişmemeli (kenar tetiklemeyi doğrular).',
      'CLR̅’ı bir an GND’ye değdir: Q anında LOW olmalı; PRE̅ ile anında HIGH. Aynısını ikinci flip-flop için tekrarla.',
    ]),
    trouble: [
      ['Q rastgele değişiyor', 'PRE̅ ya da CLR̅ boşta: kullanılmayanları VCC’ye bağla.'],
      ['Bir buton basışında birden çok sayım', 'Saat girişinde sıçrama: RC + 74HC14 ile temizle; flip-flop her kenarı sayar.'],
      ['Q ve Q̅ ikisi de HIGH', 'PRE̅ ve CLR̅ aynı anda LOW: geçersiz durum, açılış sıfırlama devresini kontrol et.'],
      ['Yüksek frekansta yanlış veri yakalanıyor', 'D, saat kenarına çok yakın değişiyor (kurulma süresi ihlali): D’yi ters kenarda değiştir ya da saati yavaşlat.'],
    ],
    equiv: [
      ['CD4013', 'CMOS 4000 serisi çift D flip-flop (3 – 18 V); PRE/CLR (SET/RESET) aktif yüksek.'],
      ['74HC73 / 74HC112', 'Çift JK flip-flop: J = K = 1 ile toggle.'],
      ['74HC175', 'Dörtlü D flip-flop, ortak saat ve temizleme.'],
      ['74HC374 / 74HC574', '8 bitlik D flip-flop yazmacı (üç durumlu çıkış).'],
    ],
    sim: 'Simülatör iki flip-flop’u durum makinesi olarak modeller: CLK’in yükselen kenarında D okunur ve Q’ya yazılır (D boşta ise önceki değer korunur), CLR̅ LOW iken Q = 0, PRE̅ LOW iken Q = 1 olur; boşta CLR̅ ve PRE̅ HIGH (etkisiz) sayılır. Q ve Q̅ 40 Ω iç dirençle VCC’ye ya da GND’ye bağlanır; besleme 2 V altında çıkışlar sürülmez. İki asenkron giriş birden LOW olduğunda gerçek entegrede Q = Q̅ = HIGH olur; simülatörde CLR̅ önceliklidir (Q = 0, Q̅ = 1). Kurulma/tutma süreleri, metastabilite, yayılma gecikmesi ve en yüksek frekans modellenmez.',
  },

  l293d: {
    overview: [
      'L293D, dört adet yarım köprü (push-pull) sürücüyü tek DIP-16 kılıfta birleştirir; ikişer yarım köprü bir H-köprüsü oluşturduğundan iki DC motoru ileri/geri ya da bir bipolar step motoru sürebilir. Kanal başına 600 mA sürekli, 1,2 A tepe akım verir. “D” soneki, her çıkışa yerleştirilmiş serbest geçiş (flyback) kenetleme diyotlarını belirtir: motor bobininin açma anında ürettiği gerilim sıçraması bu diyotlarla beslemeye aktarılır. Diyotsuz L293’te bu diyotlar dışarıdan eklenmelidir.',
      'İki ayrı besleme vardır: VCC1 (pin 16) mantık devresini 4,5 – 7 V ile besler, VCC2 (pin 8) motor gerilimidir (VCC1 … 36 V). Girişler TTL uyumludur (VIH ≥ 2,3 V), bu yüzden 3,3 V’luk kartlarla da sürülebilir. EN1,2 (pin 1) birinci ve ikinci kanalı, EN3,4 (pin 9) üçüncü ve dördüncü kanalı etkinleştirir; EN LOW iken çıkışlar yüksek empedanstadır (motor serbest döner). EN’e PWM verilerek hız, 1A/2A girişleriyle yön ayarlanır: 1A = HIGH, 2A = LOW ileri; tersi geri; ikisi aynı seviyede ise motor iki ucundan aynı hatta bağlanır ve frenlenir.',
      'L293D bipolar Darlington çıkış katları kullandığı için verimsizdir: 600 mA’de üst transistörde ≈ 1,4 V, alt transistörde ≈ 1,2 V düşer; motor VCC2’den ≈ 2,6 V eksik görür ve bu kayıp ısıya dönüşür. Ortadaki dört GND bacağı (4, 5, 12, 13) aynı zamanda soğutucu görevi görür; PCB’de geniş bakır alana lehimlenmelidir. Isıl kapatma vardır. Düşük gerilimli ve yüksek akımlı motorlar için MOSFET köprülü TB6612FNG ya da DRV8833 çok daha verimlidir.',
    ],
    absmax: [
      ['Mantık beslemesi VCC1', '36 V (önerilen 4,5 – 7 V)'],
      ['Motor beslemesi VCC2', '36 V'],
      ['Giriş gerilimi (A, EN)', '7 V'],
      ['Sürekli çıkış akımı (kanal başına)', '±600 mA'],
      ['Tepe çıkış akımı (tekrarsız, ≤ 100 µs)', '±1,2 A'],
      ['Eklem sıcaklığı', '150 °C'],
      ['Paket gücü (DIP-16, 25 °C)', '≈ 2 W'],
    ],
    elec: [
      ['Giriş HIGH eşiği VIH', 'VCC1 ≤ 7 V', '2,3', '—', 'VCC1', 'V'],
      ['Giriş LOW eşiği VIL', '—', '−0,3', '—', '1,5', 'V'],
      ['Çıkış HIGH VOH', 'IOH = −0,6 A', 'VCC2 − 1,8', 'VCC2 − 1,4', '—', 'V'],
      ['Çıkış LOW VOL', 'IOL = 0,6 A', '—', '1,2', '1,8', 'V'],
      ['Kenetleme diyodu ileri gerilimi', 'IF = 0,6 A', '—', '≈ 1,3', '—', 'V'],
      ['Yayılma gecikmesi (A → Y)', 'VCC1 = 5 V, VCC2 = 24 V', '—', '≈ 400 – 800', '—', 'ns'],
      ['Önerilen anahtarlama frekansı', 'EN’de PWM', '—', '—', '5', 'kHz'],
    ],
    package: [
      ['Kılıf', 'DIP-16 (NE), 4 GND bacağı soğutma için; SMD: SOIC-20 (DWP, L293DD)'],
      ['Pin sırası', '1 EN1,2 · 2 1A · 3 1Y · 4–5 GND · 6 2Y · 7 2A · 8 VCC2 · 9 EN3,4 · 10 3A · 11 3Y · 12–13 GND · 14 4Y · 15 4A · 16 VCC1'],
      ['Gövde', '≈ 19,3 × 6,35 mm, bacak aralığı 2,54 mm, satır aralığı 7,62 mm'],
    ],
    formulas: [
      { name: 'Motorun gördüğü gerilim', expr: 'Vmotor ≈ VCC2 − (VCEüst + VCEalt) ≈ VCC2 − 2,6 V', note: '600 mA’deki tipik değerler; küçük akımda düşüm biraz azalır.' },
      { name: 'Sürücü kaybı', expr: 'P ≈ (VCEüst + VCEalt) · Imotor + VCC1 · ICC1', note: 'İki motor birlikte çalışıyorsa kayıplar toplanır.' },
      { name: 'PWM ile ortalama gerilim', expr: 'Vort ≈ D · (VCC2 − 2,6 V)', note: 'D = analogWrite değeri / 255.' },
      { name: 'Motor kalkış akımı', expr: 'Ikalkış = VCC2 / Rbobin', note: 'Durmuş motor çalışma akımının 5 – 10 katını çeker; 1,2 A tepe sınırına dikkat.' },
    ],
    example: {
      title: '9 V ile 300 mA’lik DC motor sürmek',
      given: ['VCC2 = 9 V, motor akımı 300 mA', 'Düşümler (en kötü, 600 mA tipik değerleri): üst ≈ 1,4 V, alt ≈ 1,2 V'],
      steps: [
        'Motorun gördüğü gerilim: 9 − 1,4 − 1,2 ≈ 6,4 V.',
        'Sürücüdeki kayıp: P ≈ 2,6 V · 0,3 A ≈ 0,78 W; motora giden güç ≈ 6,4 · 0,3 ≈ 1,92 W.',
        'Verim ≈ 1,92 / (9 · 0,3) ≈ %71: kaybın neredeyse üçte biri entegrede ısıya dönüşür.',
        'İki motor birlikte çalışırsa ≈ 1,6 W: GND bacaklarını geniş bakır alana lehimle.',
      ],
      result: 'Motor ≈ 6,4 V görür; L293D ≈ 0,78 W ısınır (motor başına).',
    },
    code: {
      lang: 'cpp',
      title: 'L293D ile motor yönü ve hızı',
      src: `// EN1,2 (pin 1) → D9 (PWM), 1A (pin 2) → D7, 2A (pin 7) → D8.
// Motor 1Y (3) ile 2Y (6) arasında. VCC1 = 5 V, VCC2 = motor beslemesi.
const int EN = 9, IN1 = 7, IN2 = 8;

void surus(int hiz) {            // hiz: -255 .. 255
  digitalWrite(IN1, hiz > 0 ? HIGH : LOW);
  digitalWrite(IN2, hiz < 0 ? HIGH : LOW);
  analogWrite(EN, abs(hiz));
}

void setup() {
  pinMode(EN, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
}

void loop() {
  surus(200);  delay(2000);      // ileri
  surus(0);    delay(500);       // dur
  surus(-200); delay(2000);      // geri
  surus(0);    delay(500);
}`,
    },
    test: [
      'VCC1’e 5 V, VCC2’ye 9 V, tüm GND bacaklarına eksi ver; EN1,2’yi 5 V’a bağla.',
      '1A = HIGH, 2A = LOW: 1Y ≈ VCC2 − 1,4 V, 2Y ≈ 0 – 0,2 V (yüksüz) ölçülmeli. Girişleri değiştir: çıkışlar yer değiştirmeli.',
      'EN’i GND’ye al: çıkışlar yüksek empedansa geçer (yüksüz ölçümde belirsiz değer okunur).',
      'Motoru bağla ve akımı ölç; entegre birkaç saniyede elle tutulamayacak kadar ısınıyorsa akım çok yüksek ya da çıkış kısa devre.',
    ],
    trouble: [
      ['Motor dönmüyor, çıkışlarda gerilim yok', 'VCC2 bağlı değil ya da EN LOW. VCC1 (pin 16) ile VCC2 (pin 8) karıştırılmış olabilir.'],
      ['Motor zayıf dönüyor', 'L293D ≈ 2,6 V yutar: VCC2’yi motor geriliminin ≈ 2,5 V üstüne çıkar ya da MOSFET’li sürücü (TB6612FNG) kullan.'],
      ['Entegre aşırı ısınıp motor kesik kesik duruyor', 'Isıl kapatma: motor akımı 600 mA’e yakın ya da kalkış akımı yüksek. Soğutma bakırı ekle, iki kanalı paralel bağla.'],
      ['Arduino motor çalışınca sıfırlanıyor', 'Motor gürültüsü ve ortak besleme: motoru ayrı kaynaktan besle, motora 100 nF, VCC2’ye 100 µF koy.'],
      ['PWM’de motor vızlıyor', 'Uno PWM’i ≈ 490 Hz’dir; ses normaldir. L293D 5 kHz’in üstünde verimsizleşir.'],
    ],
    equiv: [
      ['L298N', '2 A / kanal, 46 V; yine bipolar (≈ 2 – 3 V düşüm), soğutuculu modül; diyotlar harici.'],
      ['TB6612FNG', 'MOSFET köprü, 1,2 A (3,2 A tepe), 15 V; düşüm çok küçük, 100 kHz PWM.'],
      ['DRV8833', '2 × 1,5 A, 2,7 – 10,8 V; pilli küçük robotlar için.'],
      ['L293 (D’siz)', 'Aynı pinler, 1 A / kanal ama dahili diyot yok: harici hızlı diyotlar şart.'],
    ],
    sim: 'Simülatör her kanalı mantık kontrollü bir yarım köprü olarak çözer: EN HIGH ve A HIGH iken çıkış VCC2’den 1,2 V düşük kaynağa 1,5 Ω ile, A LOW iken 0,2 V’luk kaynağa 1,5 Ω ile bağlanır; EN LOW iken çıkış yüksek empedanstır, boşta EN etkin sayılır. VCC1 4 V’un altındaysa çıkışlar sürülmez; GND bacakları içeriden birleşiktir. Girişler 5 V’a göre değerlendirilir (3,5 V üstü HIGH, 1,5 V altı LOW, arası LOW) — bu yüzden gerçek entegrenin kabul ettiği 2,3 – 3,5 V arası HIGH seviyesi simülatörde LOW okunur. Sürücü kaybı hesaplanmaz (ısınma ve ısıl kapatma yok), akım sınırı, kenetleme diyotlarının ayrı modeli ve anahtarlama gecikmeleri yoktur.',
  },

  hc00: hcGate({
    tpd: ['9', '18'],
    pins: PINS_QUAD,
    simExtra: SIM_ICS,
    overview: [
      '74HC00, dört adet bağımsız 2 girişli NAND (VE-DEĞİL) kapısı içeren, yüksek hızlı CMOS (HC) ailesinin en temel entegresidir. Çıkış yalnızca iki giriş birden HIGH olduğunda LOW olur: Y = ¬(A·B). NAND “evrensel” kapıdır: yalnız NAND’lerle DEĞİL (girişleri birleştir), VE (NAND + DEĞİL), VEYA (girişleri ters çevrilmiş NAND) ve XOR (dört NAND) kurulabilir. Bu yüzden ders deneylerinde ve az parçalı tasarımlarda en çok kullanılan kapıdır.',
      'Her kapının iç yapısı dört MOSFET’ten oluşur: iki seri N-kanal GND tarafında, iki paralel P-kanal VCC tarafında. HC ailesi 2 – 6 V arasında çalışır, girişleri neredeyse hiç akım çekmez (< 1 µA) ve çıkışlar 5 V’ta ±4 mA’de VCC’ye 0,3 V yakın kalır; tamponlu çıkış katı sayesinde geçişler keskindir. Statik akım mikroamper seviyesindedir, harcanan güç saat frekansıyla orantılı artar.',
      'İki NAND çapraz bağlanınca S̅R̅ mandal (latch) elde edilir: buton sıçramasını gidermek ve 1 bit saklamak için klasik devredir. Ayrıca NAND kapısının bir girişine RC eklenerek basit osilatörler ve kapılı saat (gated clock) devreleri kurulur. 74HCT00 aynı pinlere sahip TTL uyumlu sürümdür (VIH = 2 V), 74LS00 ise eski bipolar TTL sürümüdür.',
    ],
    formulas: [
      { name: 'NAND', expr: 'Y = ¬(A · B)', note: 'Doğruluk tablosu (A B → Y): 00 → 1, 01 → 1, 10 → 1, 11 → 0.' },
      { name: 'NAND ile DEĞİL', expr: 'Y = ¬(A · A) = ¬A', note: 'İki girişi birleştir.' },
      { name: 'NAND ile XOR', expr: 'N1 = ¬(A·B); Y = ¬(¬(A·N1) · ¬(B·N1))', note: 'Dört kapı = bir 74HC00.' },
      { name: 'Dinamik güç', expr: 'P = (Cpd + CL) · VCC² · f', note: 'Cpd ≈ 20 pF / kapı.' },
    ],
    example: {
      title: 'Tek 74HC00 ile XOR kapısı',
      given: ['Kapı 1: N1 = ¬(A·B)', 'Kapı 2: N2 = ¬(A·N1), Kapı 3: N3 = ¬(B·N1)', 'Kapı 4: Y = ¬(N2·N3)'],
      steps: [
        'A = 0, B = 0: N1 = 1, N2 = ¬(0·1) = 1, N3 = 1 → Y = ¬(1·1) = 0.',
        'A = 1, B = 0: N1 = 1, N2 = ¬(1·1) = 0, N3 = ¬(0·1) = 1 → Y = ¬(0·1) = 1.',
        'A = 0, B = 1: simetrik olarak N2 = 1, N3 = 0 → Y = 1.',
        'A = 1, B = 1: N1 = 0, N2 = 1, N3 = 1 → Y = 0. Sonuç A ⊕ B; sinyal üç kapıdan geçtiği için gecikme ≈ 3 · 9 ≈ 27 ns.',
      ],
      result: 'Dört NAND = XOR: 74HC86 yokken tek 74HC00 yeter (gecikme ≈ 3 tpd).',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['S̅R̅ mandal açılışta rastgele durumda', 'Normal: açılışta iki girişi de HIGH olan mandal herhangi bir durumda başlar. Girişlerden birine RC ile açılış darbesi ver.'],
      ['LED bağlı çıkış 5 V yerine 3 – 4 V', 'Çıkış aşırı yükleniyor: LED akımını 5 – 10 mA’de tut (≥ 330 Ω).'],
    ],
    equiv: [
      ['74HCT00', 'Aynı pinler, TTL giriş eşikleri (VIH 2 V): 3,3 V sinyali 5 V ailesine bağlarken.'],
      ['74LS00', 'Eski bipolar TTL: yalnız 5 V, daha çok akım çeker, giriş boşta HIGH sayılır.'],
      ['CD4011', 'CMOS 4000 NAND, 3 – 18 V; pin dizilimi farklı, çıkışlar zayıf ve yavaş.'],
      ['74LVC1G00', 'Tek kapılı küçük SMD (SOT-23-5), 1,65 – 5,5 V.'],
    ],
  }),

  hc08: hcGate({
    tpd: ['≈ 10', '≈ 20'],
    pins: PINS_QUAD,
    simExtra: SIM_ICS,
    overview: [
      '74HC08, dört adet 2 girişli AND (VE) kapısı içerir: çıkış yalnızca iki giriş birden HIGH olduğunda HIGH olur (Y = A·B). İç yapıda bir NAND kapısının ardına bir evirici eklenmiştir; bu yüzden gecikmesi 74HC00’dan biraz fazladır. Bacak dizilimi 74HC00, 74HC32 ve 74HC86 ile aynıdır: aynı soketteki entegre değiştirilerek farklı fonksiyon denenebilir.',
      'AND kapısının en yaygın kullanımı “izin” (enable) ya da “kapılama”dır: bir girişe sinyal (saat, PWM, veri) diğerine kontrol hattı verilir; kontrol HIGH iken sinyal geçer, LOW iken çıkış LOW’da tutulur. Ayrıca birden çok koşulun aynı anda sağlanmasını beklemek (kapı kapalı VE anahtar açık VE sıcaklık uygun) ve ikili toplayıcıda elde (carry) bitini üretmek için kullanılır.',
      'Girişler CMOS’tur: boşta bırakılırsa çıkış belirsizleşir ve akım tüketimi artar. Kullanılmayan kapıların girişleri GND’ye bağlanır. Çıkış ±4 mA’de VOH ≥ 3,98 V verir; LED gibi yükler için 330 Ω – 1 kΩ seri direnç yeterlidir, röle ve motor için transistör gerekir.',
    ],
    formulas: [
      { name: 'AND', expr: 'Y = A · B', note: 'Doğruluk tablosu: 00 → 0, 01 → 0, 10 → 0, 11 → 1.' },
      { name: 'Kapılama', expr: 'Y = sinyal · izin', note: 'İzin LOW iken çıkış sabit LOW.' },
      { name: 'Çok girişli VE', expr: 'Y = (A·B) · (C·D)', note: 'Üç kapıyla 4 girişli VE; gecikme iki kat.' },
      { name: 'Çıkıştan LED akımı', expr: 'I ≈ (VCC − Vf) / (R + Rçıkış)', note: 'Rçıkış ≈ 40 – 50 Ω (5 V’ta).' },
    ],
    example: {
      title: 'İki koşullu izin ve gösterge LED’i',
      given: ['A: kapı kapalı anahtarı (kapalıyken HIGH)', 'B: çalıştır butonu (basılıyken HIGH)', 'Y → 330 Ω + kırmızı LED (Vf ≈ 2,0 V), VCC = 5 V'],
      steps: [
        'Yalnız A = 1 ve B = 1 iken Y = 1; dört durumdan yalnız biri çıkışı açar.',
        'LED akımı: I ≈ (5 − 2,0) / (330 + 40) ≈ 8,1 mA (çıkış sınırı ±25 mA’in altında).',
        'Kapı açıkken (A = 0) butona basılsa da Y = 0: güvenlik kilidi sağlanır.',
      ],
      result: 'Y = A·B; çıkış ≈ 8,1 mA ile LED’i doğrudan sürer.',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['Butonla girişe HIGH veriyorum ama çıkış hep LOW', 'Buton bırakıldığında giriş boşta: 10 kΩ pull-down ekle, buton VCC’ye bağlansın.'],
      ['Kapılanan saat sinyalinde kısa sivri darbeler', 'İzin sinyali saat HIGH iken değişiyor: izni saatin LOW olduğu anda değiştir ya da flip-flop ile senkronla.'],
    ],
    equiv: [
      ['74HCT08', 'Aynı pinler, TTL uyumlu girişler.'],
      ['74HC11', 'Üç adet 3 girişli VE.'],
      ['CD4081', 'CMOS 4000 serisi dörtlü VE, 3 – 18 V.'],
      ['74HC00 + 74HC04', 'NAND + DEĞİL ile VE; elde yalnız NAND varsa.'],
    ],
  }),

  hc32: hcGate({
    tpd: ['≈ 10', '≈ 20'],
    pins: PINS_QUAD,
    simExtra: SIM_ICS,
    overview: [
      '74HC32, dört adet 2 girişli OR (VEYA) kapısı içerir: girişlerden en az biri HIGH ise çıkış HIGH olur (Y = A + B); yalnız iki giriş birden LOW iken çıkış LOW’dur. İç yapı bir NOR kapısı ve onu izleyen bir eviriciden oluşur. Pin dizilimi 74HC00/08/86 ile aynıdır.',
      'OR kapısı “herhangi biri” mantığını kurar: birden fazla alarm sensöründen biri tetiklenince sireni çalıştırmak, iki ayrı butondan hangisine basılırsa basılsın aynı işlemi yaptırmak ya da birden çok kesme kaynağını tek bir mikrodenetleyici pinine toplamak için kullanılır. Diyotlarla yapılan “kablolu VEYA”nın aksine çıkış tam mantık seviyesindedir ve girişler birbirini yüklemez.',
      'Butonlar ve anahtarlar OR kapısının girişine bağlanırken her girişe bir pull-down direnci (10 kΩ, GND’ye) konmalıdır; boşta kalan giriş rastgele HIGH okunabilir ve alarmı yanlış tetikler. Gürültülü uzun kablolar için girişin önüne 74HC14 Schmitt tetikleyici konur.',
    ],
    formulas: [
      { name: 'OR', expr: 'Y = A + B', note: 'Doğruluk tablosu: 00 → 0, 01 → 1, 10 → 1, 11 → 1.' },
      { name: 'De Morgan', expr: 'A + B = ¬(¬A · ¬B)', note: 'Ters çevrilmiş girişli NAND, OR’dur.' },
      { name: 'Çok girişli VEYA', expr: 'Y = (A + B) + (C + D)', note: 'Üç kapıyla 4 giriş.' },
      { name: 'Pull-down akımı', expr: 'I = VCC / Rpd', note: 'Kontak kapalıyken akar; 10 kΩ’da 0,5 mA.' },
    ],
    example: {
      title: 'İki kapı sensörlü alarm',
      given: ['A, B: kapı manyetik kontakları (kapı açılınca VCC’ye bağlanır)', 'Her girişte 10 kΩ pull-down, VCC = 5 V', 'Y → buzzer sürücü transistörü'],
      steps: [
        'Kapılar kapalı: A = 0, B = 0 → Y = 0, buzzer susar.',
        'Kapılardan biri açılınca o giriş HIGH olur → Y = 1.',
        'Açık her kontak pull-down’dan I = 5 / 10 000 = 0,5 mA akıtır; iki kapı açıkken 1 mA.',
      ],
      result: 'Y = A + B: herhangi bir kapı açılınca alarm; kontak başına 0,5 mA.',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['Alarm durduk yere çalıyor', 'Uzun sensör kablosu parazit topluyor: pull-down’ı 4,7 kΩ’a düşür, girişe 100 nF, gerekirse 74HC14 ekle.'],
      ['Çıkış hep HIGH', 'Bir giriş VCC’ye kısa devre ya da pull-down takılmamış: girişleri tek tek ölç.'],
    ],
    equiv: [
      ['74HCT32', 'Aynı pinler, TTL uyumlu girişler.'],
      ['CD4071', 'CMOS 4000 serisi dörtlü VEYA, 3 – 18 V.'],
      ['74HC02 + 74HC04', 'NOR + DEĞİL ile VEYA.'],
      ['Diyotlu VEYA (1N4148 × 2 + direnç)', 'Entegresiz, ama çıkış ≈ 0,6 V düşük ve yük girişleri etkiler.'],
    ],
  }),

  hc86: hcGate({
    tpd: ['≈ 12', '≈ 23'],
    pins: PINS_QUAD,
    simExtra: SIM_ICS,
    overview: [
      '74HC86, dört adet 2 girişli XOR (özel VEYA) kapısı içerir: girişler farklıyken çıkış HIGH, aynıyken LOW olur (Y = A ⊕ B). XOR, ikili aritmetiğin kalbidir: yarım toplayıcıda toplam biti XOR, elde biti AND ile üretilir. Ayrıca iki sinyalin eşit olup olmadığını karşılaştırmak (eşitlik dedektörü: XOR çıkışı 0 ise eşit) ve eşlik (parity) biti hesaplamak için kullanılır.',
      'XOR’un önemli bir özelliği kontrollü evirici olmasıdır: bir giriş LOW iken diğer giriş olduğu gibi geçer, HIGH iken tersine döner. Bu sayede tek bir kontrol hattıyla bir veri yolunu ters çevirmek, toplayıcıyı çıkarıcıya dönüştürmek (B ⊕ çıkarma) ya da PWM/saat sinyalinin fazını 180° çevirmek mümkündür. Bir sinyal ile onun RC ile gecikmiş kopyası XOR’lanınca her kenarda kısa bir darbe elde edilir (kenar dedektörü, frekans ikiye katlayıcı).',
      'İç yapı, CMOS iletim kapıları ve eviricilerden oluşur; gecikmesi 74HC00’dan biraz fazladır. Pin dizilimi 74HC00/08/32 ile aynıdır.',
    ],
    formulas: [
      { name: 'XOR', expr: 'Y = A ⊕ B = A·¬B + ¬A·B', note: 'Doğruluk tablosu: 00 → 0, 01 → 1, 10 → 1, 11 → 0.' },
      { name: 'Yarım toplayıcı', expr: 'S = A ⊕ B ;  C = A · B', note: 'C için 74HC08.' },
      { name: 'Tam toplayıcı', expr: 'S = A ⊕ B ⊕ Cin ;  Cout = A·B + Cin·(A ⊕ B)', note: 'İki XOR, iki AND, bir OR.' },
      { name: 'Eşlik (parity)', expr: 'P = D0 ⊕ D1 ⊕ … ⊕ D7', note: '8 bit için 7 XOR (zincir ya da ağaç).' },
    ],
    example: {
      title: '74HC86 + 74HC08 ile yarım toplayıcı',
      given: ['S = A ⊕ B (74HC86), C = A · B (74HC08)', 'A, B: iki buton (10 kΩ pull-down)'],
      steps: [
        'A = 0, B = 0 → S = 0, C = 0 (0 + 0 = 00₂).',
        'A = 1, B = 0 ya da A = 0, B = 1 → S = 1, C = 0 (1 + 0 = 01₂).',
        'A = 1, B = 1 → S = 0, C = 1 (1 + 1 = 10₂ = 2).',
        'İki çıkışa birer LED bağlanınca butonların toplamı ikili olarak görülür.',
      ],
      result: 'S = A ⊕ B, C = A·B: 1 bitlik toplama; iki yarım toplayıcı + OR = tam toplayıcı.',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['Toplayıcı sonucu yanlış', 'XOR ile AND girişleri farklı butonlara gidiyor: A ve B her iki entegrede de aynı hatlara bağlı olmalı.'],
      ['Kenar dedektörü darbe üretmiyor', 'RC gecikmesi kapı gecikmesine göre çok kısa: R·C’yi büyüt (ör. 10 kΩ · 1 nF = 10 µs).'],
    ],
    equiv: [
      ['74HCT86', 'Aynı pinler, TTL uyumlu girişler.'],
      ['CD4070', 'CMOS 4000 serisi dörtlü XOR, 3 – 18 V.'],
      ['74HC266', 'Dörtlü XNOR (eşitlik), açık akaçlı.'],
      ['74HC283', '4 bitlik tam toplayıcı tek entegrede.'],
    ],
  }),

  hc04: hcGate({
    tpd: ['8', '19'],
    pins: PINS_HEX,
    simExtra: SIM_ICS,
    overview: [
      '74HC04, altı adet bağımsız DEĞİL (NOT, evirici) kapısı içerir: çıkış her zaman girişin tersidir (Y = ¬A). Her evirici, giriş katı ve iki tampon katından oluşan tamponlu (buffered) bir yapıdadır; bu sayede çıkış geçişleri keskin ve kazanç çok yüksektir. Mantık seviyesini ters çevirmek, aktif düşük sinyalleri aktif yükseğe dönüştürmek ve bir çıkışı birden çok girişe dağıtmak (tamponlama) için kullanılır.',
      'İki ya da üç evirici art arda bağlanarak osilatörler kurulur: tek sayıda evirici halka şeklinde bağlanınca (halka osilatör) kapı gecikmeleriyle belirlenen MHz seviyesinde salınım olur; iki evirici + R + C ile düşük frekanslı RC osilatör yapılır. Kristal osilatörlerde ise tamponsuz 74HCU04 tercih edilir, çünkü tamponlu 74HC04’ün aşırı kazancı kristalin yanlış modda salınmasına yol açabilir.',
      'Yavaş değişen ya da gürültülü giriş sinyalleri (RC çıkışı, uzun kablo, sensör) 74HC04’te sorun çıkarır: giriş eşiği çevresinde kalan sinyal çıkışta çok sayıda geçiş ve yüksek akım üretir. Veri sayfası 4,5 V’ta 500 ns’den uzun giriş geçişlerine izin vermez; bu durumda Schmitt tetikli 74HC14 kullanılır.',
    ],
    formulas: [
      { name: 'DEĞİL', expr: 'Y = ¬A', note: 'Doğruluk tablosu: 0 → 1, 1 → 0.' },
      { name: 'Halka osilatör', expr: 'f = 1 / (2 · n · tpd)', note: 'n tek sayıda evirici; 3 × 8 ns → ≈ 20 MHz (sıcaklık ve beslemeyle çok değişir).' },
      { name: 'Dinamik güç', expr: 'P = (Cpd + CL) · VCC² · f', note: 'Cpd ≈ 20 pF / evirici.' },
      { name: 'Çift evirme', expr: '¬(¬A) = A', note: 'İki evirici = tampon (sinyali güçlendirir, gecikme ekler).' },
    ],
    example: {
      title: '1 MHz’te bir eviricinin harcadığı güç',
      given: ['VCC = 5 V, f = 1 MHz kare dalga', 'Cpd ≈ 20 pF, yük kapasitesi CL = 15 pF'],
      steps: [
        'P = (20 pF + 15 pF) · 5² · 1 MHz = 35 · 10⁻¹² · 25 · 10⁶ ≈ 0,875 mW.',
        'Altı evirici aynı frekansta çalışırsa ≈ 5,25 mW; statik akım (2 µA · 5 V = 10 µW) bunun yanında önemsizdir.',
        'Frekans 10 kat artarsa güç de 10 kat artar: CMOS’ta harcanan güç frekansla doğru orantılıdır.',
      ],
      result: 'Evirici başına ≈ 0,875 mW (1 MHz, 5 V); altı evirici ≈ 5,25 mW.',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['RC devresinden gelen yavaş sinyal çıkışta titreşim üretiyor', 'Tamponlu evirici yavaş girişte salınır: 74HC14 (Schmitt) kullan.'],
      ['Kristal osilatör kararsız ya da üst harmonikte salınıyor', '74HC04 tamponlu, kazancı yüksek: 74HCU04 kullan, geri besleme direncini (1 MΩ) ve kondansatörleri kontrol et.'],
    ],
    equiv: [
      ['74HC14', 'Schmitt tetikli evirici: yavaş/gürültülü girişler, buton debounce, RC osilatör.'],
      ['74HCU04', 'Tamponsuz evirici: kristal osilatörler ve doğrusal yükselteç uygulamaları.'],
      ['CD4069UB', 'CMOS 4000 tamponsuz evirici, 3 – 18 V.'],
      ['74HCT04', 'Aynı pinler, TTL uyumlu girişler.'],
    ],
  }),

  hc02: hcGate({
    tpd: ['9', '18'],
    pins: '1 1Y · 2 1A · 3 1B · 4 2Y · 5 2A · 6 2B · 7 GND · 8 3A · 9 3B · 10 3Y · 11 4A · 12 4B · 13 4Y · 14 VCC',
    simExtra: SIM_R3,
    overview: [
      '74HC02, dört adet 2 girişli NOR (VEYA-DEĞİL) kapısı içerir: girişlerden biri bile HIGH ise çıkış LOW olur; yalnız iki giriş birden LOW iken çıkış HIGH’tır (Y = ¬(A + B)). NAND gibi NOR da evrensel kapıdır: tek başına DEĞİL (girişleri birleştir), VEYA (NOR + DEĞİL) ve VE (girişleri ters çevrilmiş NOR) kurulabilir. Apollo rehberlik bilgisayarı tamamen 3 girişli NOR kapılarıyla yapılmıştı.',
      'Dikkat: 74HC02’nin pin dizilimi ailenin diğer dörtlü kapılarından farklıdır. 74HC00/08/32/86’da her kapının sırası A, B, Y iken 74HC02’de çıkış önce gelir: pin 1 = 1Y, pin 2 – 3 = 1A, 1B. Üst sırada da 3A, 3B, 3Y ve 4A, 4B, 4Y sıralanır. 74HC00 için hazırlanmış bir devreye 74HC02 takmak çıkışları birbirine kısa devre eder.',
      'İki NOR çapraz bağlanınca SR mandal elde edilir: S = 1 Q’yu kurar, R = 1 sıfırlar, ikisi de 0 iken durum korunur; ikisi birden 1 geçersizdir. NOR mandalının girişleri aktif yüksektir (NAND mandalınınki aktif düşük). Ayrıca “hiçbiri” mantığında (tüm sensörler pasifse çıkış HIGH) ve monostable/astable devrelerde kullanılır.',
    ],
    formulas: [
      { name: 'NOR', expr: 'Y = ¬(A + B)', note: 'Doğruluk tablosu: 00 → 1, 01 → 0, 10 → 0, 11 → 0.' },
      { name: 'NOR ile DEĞİL', expr: 'Y = ¬(A + A) = ¬A', note: 'İki girişi birleştir ya da birini GND’ye bağla.' },
      { name: 'NOR ile VE', expr: 'A · B = ¬(¬A + ¬B)', note: 'Üç NOR: ikisi evirici, biri NOR.' },
      { name: 'SR mandal', expr: 'Q = ¬(R + Q̅) ;  Q̅ = ¬(S + Q)', note: 'S = R = 1 geçersiz.' },
    ],
    example: {
      title: 'İki NOR ile SR mandal (alarm hafızası)',
      given: ['Kapı 1: Q = ¬(R + Q̅), Kapı 2: Q̅ = ¬(S + Q)', 'S: sensör darbesi (aktif HIGH), R: sıfırlama butonu (aktif HIGH)'],
      steps: [
        'Başlangıç Q = 0: S = 0, R = 0 → durum korunur.',
        'Sensör kısa bir HIGH darbe verir (S = 1): Q̅ = ¬(1 + 0) = 0, ardından Q = ¬(0 + 0) = 1. S tekrar 0 olunca Q = 1 kalır: alarm hatırlanır.',
        'R = 1: Q = ¬(1 + 0) = 0, Q̅ = ¬(0 + 0) = 1 → alarm sıfırlanır.',
        'S ve R aynı anda 1 olursa Q = Q̅ = 0 (geçersiz); bırakıldığında hangisinin önce düştüğüne göre rastgele bir durum oluşur.',
      ],
      result: 'Q, S darbesinden sonra R’ye basılana kadar HIGH kalır (1 bitlik bellek).',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['74HC00 yerine takınca kapılar çalışmıyor, entegre ısınıyor', 'Pin dizilimi farklı: 74HC02’de pin 1 çıkıştır. Bağlantıları 74HC02 pin listesine göre yeniden yap.'],
      ['SR mandal kendiliğinden sıfırlanıyor', 'R girişi boşta ya da pull-down yok: S ve R’yi 10 kΩ ile GND’ye çek.'],
    ],
    equiv: [
      ['CD4001', 'CMOS 4000 serisi dörtlü NOR, 3 – 18 V; pin dizilimi 74HC02’den farklı.'],
      ['74HC27', 'Üç adet 3 girişli NOR.'],
      ['74HCT02', 'Aynı pinler, TTL uyumlu girişler.'],
      ['74HC00 (NAND)', 'NAND mandal: girişler aktif düşük; diğer evrensel kapı.'],
    ],
  }),

  hc14: hcGate({
    tpd: ['13', '25'],
    pins: PINS_HEX,
    simExtra: `${SIM_R3} Schmitt histerezisi modellenir: giriş 0,7·VCC üstünde 1, 0,3·VCC altında 0 olur, arada önceki seviyeyi korur. RC osilatörü f ≈ 1 / (2·R·C·ln(7/3)) ile salınır; gerçek 74HC14’ün eşikleri (≈ 0,55 / 0,33·VCC) daha dar olduğundan gerçek frekans biraz daha yüksektir.`,
    elecMore: [
      ['Pozitif eşik VT+', 'VCC = 4,5 V', '1,5', '≈ 2,4', '3,15', 'V'],
      ['Negatif eşik VT−', 'VCC = 4,5 V', '0,9', '≈ 1,5', '2,45', 'V'],
      ['Histerezis VT+ − VT−', 'VCC = 4,5 V', '0,4', '≈ 0,9', '1,4', 'V'],
    ],
    overview: [
      '74HC14, altı adet Schmitt tetikli evirici içerir. Sıradan bir eviricinin tek bir giriş eşiği vardır; 74HC14’ün ise iki eşiği vardır: giriş yükselirken üst eşiği (VT+), düşerken alt eşiği (VT−) geçince çıkış değişir. İki eşik arasındaki fark (histerezis, 5 V’ta ≈ 1 V) sayesinde yavaş yükselen, gürültülü ya da sıçrayan sinyaller tek ve temiz bir geçişe dönüşür; eşik çevresinde titreşen sinyal çıkışta çoklu geçiş üretmez.',
      'En yaygın kullanımları: buton ve anahtar sıçramasını gidermek (RC süzgeç + 74HC14), sinüs ya da üçgen dalgayı kare dalgaya çevirmek, uzun kablolardan gelen bozulmuş sinyalleri yeniden şekillendirmek ve tek evirici + bir direnç + bir kondansatörle RC osilatör kurmak. Osilatörde kondansatör direnç üzerinden çıkışa doğru dolup boşalır; giriş VT+ ile VT− arasında gidip geldikçe çıkış kare dalga üretir.',
      'Eşikler besleme gerilimiyle orantılıdır ama parçadan parçaya geniş bir aralıkta değişir (4,5 V’ta VT+ 1,5 – 3,15 V). Bu yüzden 74HC14 ile kurulan RC osilatörün frekansı ±%20 – 30 belirsizdir; kesin frekans için 555 ya da kristal kullanılır. Pin dizilimi 74HC04 ile aynıdır.',
    ],
    formulas: [
      { name: 'DEĞİL (histerezisli)', expr: 'Y = ¬A; geçiş A↑ > VT+ ya da A↓ < VT−', note: 'Arada çıkış önceki durumunu korur.' },
      { name: 'RC osilatör periyodu', expr: 'T = R·C · [ln((VCC − VT−)/(VCC − VT+)) + ln(VT+/VT−)]', note: '5 V’ta VT+ ≈ 2,9 V, VT− ≈ 1,9 V için T ≈ 0,81·R·C.' },
      { name: 'Debounce süresi', expr: 't ≈ R·C · ln(VCC / VT−)', note: 'Buton basılınca kondansatörün VT−’ye boşalma süresi.' },
    ],
    example: {
      title: 'Tek kapıyla ≈ 1 Hz RC osilatör',
      given: ['VCC = 5 V; VT+ ≈ 2,9 V, VT− ≈ 1,9 V (tipik)', 'Geri besleme direnci R = 100 kΩ (çıkış → giriş), C = 10 µF (giriş → GND)'],
      steps: [
        'Dolma süresi (VT− → VT+): R·C · ln((5 − 1,9)/(5 − 2,9)) = 1 s · ln(3,1/2,1) ≈ 0,389 s.',
        'Boşalma süresi (VT+ → VT−): R·C · ln(2,9/1,9) ≈ 0,423 s.',
        'Periyot T ≈ 0,812 s → f ≈ 1,23 Hz; doluluk ≈ %48.',
        'Eşiklerin parça toleransı (VT+ 1,5 – 3,15 V) frekansı belirgin değiştirir: her entegrede yeniden ölç.',
      ],
      result: 'R = 100 kΩ, C = 10 µF → f ≈ 1,2 Hz (tipik eşiklerle).',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['RC osilatör salınmıyor', 'Kondansatör çok büyük ve kaçaklı ya da R çok küçük (çıkışı yüklüyor): R’yi 10 kΩ – 1 MΩ, C’yi film/seramik seç.'],
      ['Debounce’a rağmen çift sayım', 'RC zaman sabiti sıçramadan kısa: τ ≈ 10 ms seç (10 kΩ + 1 µF).'],
    ],
    equiv: [
      ['74HC132', 'Dört adet Schmitt tetikli 2 girişli NAND: kapılı osilatör.'],
      ['CD40106', 'CMOS 4000 serisi altılı Schmitt evirici, 3 – 18 V (aynı pinler).'],
      ['CD4093', 'CMOS 4000 serisi dörtlü Schmitt NAND.'],
      ['74LVC1G14', 'Tek kapılı Schmitt evirici, SOT-23-5, 1,65 – 5,5 V.'],
    ],
  }),

  hc10: hcGate({
    tpd: ['≈ 10', '≈ 20'],
    pins: PINS_TRI,
    simExtra: SIM_R3,
    overview: [
      '74HC10, üç adet 3 girişli NAND kapısı içerir: üç giriş birden HIGH olduğunda çıkış LOW, diğer tüm durumlarda HIGH olur (Y = ¬(A·B·C)). Üç koşulun aynı anda sağlanmasını aktif düşük bir sinyalle bildirmek için kullanılır; birçok entegrenin “seçme” (CS̅, OE̅) girişi aktif düşük olduğundan NAND çıkışı doğrudan bu girişlere bağlanabilir.',
      'Pin dizilimi sıralı değildir: 1. kapının girişleri 1, 2 ve 13, çıkışı 12; 2. kapının girişleri 3, 4, 5, çıkışı 6; 3. kapının girişleri 9, 10, 11, çıkışı 8’dir. 74HC11 (AND) ve 74HC27 (NOR) aynı dizilimi kullanır. 2 girişli bir NAND gerekiyorsa üçüncü giriş VCC’ye bağlanır; evirici gerekiyorsa üç giriş birleştirilir.',
      'Üç girişli kapılar adres çözme (örneğin 3 adres hattı belirli bir değerdeyken bir aygıtı seçmek), kombinasyon kilitleri ve karnaugh haritasından çıkan üç terimli ifadeleri tek kapıyla gerçekleştirmekte yer ve gecikme kazandırır.',
    ],
    formulas: [
      { name: '3 girişli NAND', expr: 'Y = ¬(A · B · C)', note: 'Sekiz giriş durumundan yalnız 111 çıkışı LOW yapar.' },
      { name: '2 girişli kullanım', expr: 'C = 1  ⇒  Y = ¬(A · B)', note: 'Kullanılmayan girişi VCC’ye bağla (GND’ye değil).' },
      { name: 'Adres çözme', expr: 'CS̅ = ¬(A2 · A1 · ¬A0)', note: 'Ters giriş için bir evirici eklenir.' },
    ],
    example: {
      title: 'Üç butonlu “hepsi basılı” algılayıcı',
      given: ['A, B, C: üç buton (basılınca VCC), her birinde 10 kΩ pull-down', 'Y → LED (aktif düşük: LED anodu 330 Ω ile VCC’de, katodu Y’de)'],
      steps: [
        'Giriş durumu sayısı 2³ = 8; yalnız A = B = C = 1 iken Y = 0 olur ve LED yanar.',
        'Herhangi bir buton bırakılırsa Y = 1 → LED’in iki ucu da ≈ 5 V, LED söner.',
        'Üç buton basılıyken pull-down’lardan toplam 3 · 5 V / 10 kΩ = 1,5 mA akar.',
      ],
      result: 'LED yalnız üç buton birlikte basılınca yanar (Y = ¬(A·B·C)).',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['Kapı 2 girişli gibi davranmıyor', 'Üçüncü giriş boşta: 2 girişli NAND için VCC’ye bağla.'],
      ['Yanlış kapının çıkışı ölçülüyor', 'Dizilim karışık: 1. kapının çıkışı pin 12, 3. kapınınki pin 8’dir.'],
    ],
    equiv: [
      ['74HC00', 'Dört adet 2 girişli NAND.'],
      ['74HC20', 'İki adet 4 girişli NAND.'],
      ['CD4023', 'CMOS 4000 serisi üçlü 3 girişli NAND, 3 – 18 V.'],
      ['74HC11 + 74HC04', '3 girişli VE + evirici.'],
    ],
  }),

  hc11: hcGate({
    tpd: ['≈ 10', '≈ 20'],
    pins: PINS_TRI,
    simExtra: SIM_R3,
    overview: [
      '74HC11, üç adet 3 girişli AND kapısı içerir: yalnız üç giriş birden HIGH ise çıkış HIGH olur (Y = A·B·C). İç yapı bir 3 girişli NAND ve ardından gelen eviriciden oluşur. Pin dizilimi 74HC10 ve 74HC27 ile aynıdır: 1. kapı 1, 2, 13 → 12; 2. kapı 3, 4, 5 → 6; 3. kapı 9, 10, 11 → 8.',
      'Üç koşulun aynı anda sağlanmasını aktif yüksek bir sinyalle bildirir: motor ancak kapak kapalı, acil durdurma bırakılmış ve başlat butonu basılıyken çalışsın gibi güvenlik zincirleri; “üç sensör de aktif” algılama; üç bitlik bir sayacın belirli bir değeri (ör. 111 = 7) yakaladığını belirleme.',
      'Kullanılmayan girişler VCC’ye bağlanarak kapı 2 girişli AND olarak kullanılabilir. Daha geniş VE işlemleri için kapılar zincirlenir; her kademe yaklaşık bir kapı gecikmesi ekler.',
    ],
    formulas: [
      { name: '3 girişli AND', expr: 'Y = A · B · C', note: 'Sekiz durumdan yalnız 111 çıkışı HIGH yapar.' },
      { name: '4 girişli VE', expr: 'Y = (A · B · C) · D · 1', note: 'İkinci kapının boş girişi VCC’ye.' },
      { name: 'Sayaç değeri yakalama', expr: 'Y = Q2 · Q1 · Q0  (sayım = 7)', note: 'Ters bitler için evirici gerekir.' },
    ],
    example: {
      title: 'İki 3 girişli VE ile 4 girişli güvenlik zinciri',
      given: ['Koşullar: A kapak kapalı, B acil stop bırakılmış, C sıcaklık uygun, D başlat basılı (hepsi HIGH = uygun)', 'Kapı 1: X = A·B·C; Kapı 2: Y = X·D·1 (üçüncü giriş VCC)'],
      steps: [
        'Yalnız A = B = C = 1 iken X = 1; dört koşulun 16 durumundan yalnız biri Y’yi açar.',
        'D’ye basılınca Y = X·D = 1 → motor sürücüsüne izin.',
        'Sinyal iki kapıdan geçer: gecikme ≈ 2 · 10 = 20 ns (mekanik bir sistem için önemsiz).',
      ],
      result: 'Y = A·B·C·D: dört koşul birden sağlanınca izin; tek 74HC11’in iki kapısı yeter.',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['Çıkış hiç HIGH olmuyor', 'Kullanılmayan üçüncü giriş GND’de ya da boşta: VCC’ye bağla.'],
      ['Güvenlik zinciri kablo kopunca motoru durdurmuyor', 'Sensör HIGH = güvenli olacak şekilde ve pull-down ile bağlanmalı: kopuk kablo LOW okunur ve zinciri keser.'],
    ],
    equiv: [
      ['74HC08', 'Dört adet 2 girişli VE.'],
      ['74HC21', 'İki adet 4 girişli VE.'],
      ['CD4073', 'CMOS 4000 serisi üçlü 3 girişli VE, 3 – 18 V.'],
      ['74HC10 + 74HC04', '3 girişli NAND + evirici.'],
    ],
  }),

  hc27: hcGate({
    tpd: ['≈ 10', '≈ 20'],
    pins: PINS_TRI,
    simExtra: SIM_R3,
    overview: [
      '74HC27, üç adet 3 girişli NOR kapısı içerir: girişlerden herhangi biri HIGH ise çıkış LOW; yalnız üçü birden LOW iken çıkış HIGH olur (Y = ¬(A + B + C)). “Hiçbiri etkin değil” mantığını tek kapıyla kurar: tüm kapılar kapalıysa, tüm sensörler pasifse ya da üç bitlik bir değer sıfırsa çıkış HIGH olur.',
      'Pin dizilimi 74HC10/11 ile aynıdır: 1. kapı 1, 2, 13 → 12; 2. kapı 3, 4, 5 → 6; 3. kapı 9, 10, 11 → 8. 2 girişli NOR gerekiyorsa kullanılmayan giriş GND’ye bağlanır (NAND/AND’deki gibi VCC’ye değil!); VCC’ye bağlanırsa çıkış hep LOW kalır.',
      'NOR evrensel bir kapı olduğundan 74HC27 ile de her mantık fonksiyonu kurulabilir; Apollo Rehberlik Bilgisayarı yalnız 3 girişli NOR kapılarından yapılmıştı. Sıfır algılama, kesme isteklerini birleştirme (aktif düşük çıkış) ve SR mandallar için de kullanılır.',
    ],
    formulas: [
      { name: '3 girişli NOR', expr: 'Y = ¬(A + B + C)', note: 'Sekiz durumdan yalnız 000 çıkışı HIGH yapar.' },
      { name: '2 girişli kullanım', expr: 'C = 0  ⇒  Y = ¬(A + B)', note: 'Kullanılmayan girişi GND’ye bağla.' },
      { name: 'Sıfır algılama', expr: 'Y = ¬(Q2 + Q1 + Q0)  (sayım = 0)', note: '3 bitlik sayacın sıfıra döndüğünü bildirir.' },
    ],
    example: {
      title: '“Tüm kapılar kapalı” göstergesi',
      given: ['A, B, C: kapı kontakları (kapı açıkken HIGH), her birinde 10 kΩ pull-down', 'Y → 330 Ω + yeşil LED (GND’ye)'],
      steps: [
        'Üç kapı da kapalı: A = B = C = 0 → Y = ¬(0) = 1, yeşil LED yanar.',
        'Herhangi bir kapı açılınca o giriş HIGH olur → Y = 0, LED söner.',
        'Sekiz olası durumdan yalnız biri (000) “güvenli” sayılır.',
      ],
      result: 'Yeşil LED yalnız üç kapı birden kapalıyken yanar.',
    },
    trouble: [
      ...HC_LOGIC_TROUBLE,
      ['Çıkış hep LOW', 'Kullanılmayan giriş VCC’ye bağlanmış ya da boşta (HIGH okunuyor): NOR’da boş girişi GND’ye bağla.'],
      ['Gösterge kapı kapalıyken titriyor', 'Kontak kablosu parazit topluyor: pull-down’ı küçült, girişe 100 nF ekle.'],
    ],
    equiv: [
      ['74HC02', 'Dört adet 2 girişli NOR (farklı pin dizilimi).'],
      ['CD4025', 'CMOS 4000 serisi üçlü 3 girişli NOR, 3 – 18 V.'],
      ['74HC4078', '8 girişli NOR/OR.'],
      ['74HC32 + 74HC04', 'VEYA zinciri + evirici.'],
    ],
  }),

  cd4001: cdGate({
    tpd: ['125', '250', '60'],
    pins: PINS_CDQ,
    simExtra: SIM_CD,
    overview: [
      'CD4001B, CMOS 4000B serisinden dört adet 2 girişli NOR kapısıdır (Y = ¬(A + B)). 3 – 18 V arasında herhangi bir beslemeyle çalışır, girişler pikoamper seviyesinde akım çeker ve kapı statikken entegre neredeyse hiç güç harcamaz; 9 V pil ya da 12 V araç beslemesiyle doğrudan çalışan basit zamanlayıcı, alarm ve oyuncak devrelerinin klasik parçasıdır. “B” soneki tamponlu çıkışları ve standart 4000B özelliklerini belirtir.',
      'Pin dizilimi 74HC02’den farklıdır: Kapı 1 girişleri A (1), B (2), çıkışı J (3); Kapı 2 çıkışı K (4), girişleri C (5), D (6); Kapı 3 girişleri E (8), F (9), çıkışı L (10); Kapı 4 çıkışı M (11), girişleri G (12), H (13). Çıkışlar zayıftır (5 V’ta ≈ 1 mA, 10 V’ta ≈ 2,6 mA): LED’ler ancak düşük akımla ya da transistör üzerinden sürülür. Hız da düşüktür (10 V’ta ≈ 60 ns), bu yüzden CD4001 düşük frekanslı işler içindir.',
      'Klasik kullanımları: iki NOR’la SR mandal (buton hafızası), iki NOR + R + C ile monostable (tek atım: kısa bir tetik darbesiyle T ≈ 0,7·R·C süreli çıkış) ve astable osilatör (yanıp sönen LED, ses üreteci). Girişler yüksek empedanslı olduğundan MΩ’luk dirençler ve µF’lık kondansatörlerle saniyeler-dakikalar mertebesinde gecikmeler kolayca elde edilir. Statik elektriğe duyarlıdır; boşta giriş bırakılmamalıdır.',
    ],
    formulas: [
      { name: 'NOR', expr: 'Y = ¬(A + B)', note: 'Doğruluk tablosu: 00 → 1, 01 → 0, 10 → 0, 11 → 0.' },
      { name: 'Monostable süre', expr: 'T ≈ 0,69 · R · C', note: 'CMOS eşiği ≈ VDD/2 kabulüyle; eşik toleransı yüzünden ±%30.' },
      { name: 'Astable periyot (2 kapı)', expr: 'T ≈ 1,4 · R · C', note: 'Seri koruma direnci Rs ≫ R ise T ≈ 2,2·R·C.' },
      { name: 'Statik güç', expr: 'P = VDD · IDD', note: '5 V’ta en çok 0,25 µA × 5 V ≈ 1,25 µW.' },
    ],
    example: {
      title: 'İki NOR ile ≈ 7 s’lik tek atım zamanlayıcı',
      given: ['VDD = 9 V; Kapı 1: NOR, Kapı 2: evirici olarak bağlı', 'Zamanlama R = 1 MΩ, C = 10 µF; tetik: buton (HIGH darbe)'],
      steps: [
        'Butona basılınca Kapı 1 çıkışı LOW olur; bu ani düşüş C üzerinden Kapı 2’nin girişini aşağı çeker, Kapı 2 çıkışı HIGH olur ve geri beslemeyle Kapı 1’i bu durumda tutar.',
        'C, R üzerinden dolar; Kapı 2 girişi ≈ VDD/2’ye ulaşınca devre eski durumuna döner.',
        'Süre: T ≈ 0,69 · 1 MΩ · 10 µF ≈ 6,9 s.',
        'Elektrolitik kondansatörün kaçağı 1 MΩ ile karşılaştırılabilir olabilir: düşük kaçaklı (tantal/film) kondansatör seç.',
      ],
      result: 'T ≈ 6,9 s (eşik ve kondansatör toleransıyla ±%30).',
    },
    trouble: [
      ['Entegre ısınıyor, çıkışlar rastgele', 'Boşta giriş var: kullanılmayan kapıların girişlerini VSS’ye bağla.'],
      ['LED çok sönük ya da çıkış gerilimi çöküyor', 'CD4001 çıkışı birkaç mA verebilir: 1 – 4,7 kΩ seri direnç kullan ya da transistörle sür.'],
      ['Monostable süre hesaplanandan çok kısa', 'Elektrolitiğin kaçak akımı ya da MΩ’luk direncin yüzey kirliliği: düşük kaçaklı kondansatör, temiz kart.'],
      ['74HC02 yerine takınca çalışmıyor', 'Pin dizilimleri farklıdır: CD4001 pin listesine göre bağla.'],
    ],
    equiv: [
      ['74HC02', '2 – 6 V, çok daha hızlı ve güçlü çıkışlı NOR; pin dizilimi farklı.'],
      ['CD4011', 'Aynı pin dizilimli NAND (CD4000 serisi).'],
      ['CD4025', 'Üçlü 3 girişli NOR.'],
      ['CD4093', 'Schmitt tetikli NAND: osilatör ve gürültülü girişler için daha kararlı.'],
    ],
  }),

  cd4011: cdGate({
    tpd: ['125', '250', '60'],
    pins: PINS_CDQ,
    simExtra: SIM_CD,
    overview: [
      'CD4011B, CMOS 4000B serisinden dört adet 2 girişli NAND kapısıdır (Y = ¬(A·B)). Pin dizilimi CD4001 ile aynıdır (A, B → J; C, D → K; E, F → L; G, H → M), bu yüzden iki entegre aynı devrede birbirinin yerine takılarak NAND/NOR farkı denenebilir. 3 – 18 V beslemesi, pikoamperlik giriş akımı ve mikrowatt’lık sükûnet gücüyle pilli projelerin vazgeçilmezidir.',
      'Elektronik meraklılarının “ilk entegresi” sayılır: iki NAND kapısı + R + C ile yanıp sönen LED osilatörü, kapılı osilatör (bir girişi kontrol hattı olarak kullanarak sesi açıp kapama), S̅R̅ mandal, dokunmatik anahtar (girişin çok yüksek empedansından yararlanarak parmak teması algılama) ve basit alarm devreleri bununla kurulur.',
      'Osilatörlerde kondansatör ucundaki gerilim beslemenin üstüne ve altına taşar; CD4011’in giriş koruma diyotları bunu kırpar ve periyodu kısaltır. Girişe seri büyük bir direnç (Rs ≈ 2 – 10 × R) konunca diyotlar devre dışı kalır, periyot yaklaşık 2,2·R·C olur ve besleme gerilimine daha az bağımlı hale gelir. Çıkış akımı düşüktür (5 V’ta ≈ 1 mA, 10 V’ta ≈ 2,6 mA); hoparlör ve parlak LED transistörle sürülür.',
    ],
    formulas: [
      { name: 'NAND', expr: 'Y = ¬(A · B)', note: 'Doğruluk tablosu: 00 → 1, 01 → 1, 10 → 1, 11 → 0.' },
      { name: 'İki kapılı astable (Rs ≫ R)', expr: 'T ≈ 2,2 · R · C', note: 'Rs yoksa koruma diyotları kırpar: T ≈ 1,4 · R · C.' },
      { name: 'Kapılı osilatör', expr: 'EN = 1 ⇒ salınım; EN = 0 ⇒ çıkış sabit', note: 'Birinci kapının boş girişi izin hattıdır.' },
      { name: 'Frekans', expr: 'f = 1 / T', note: 'Eşik (≈ VDD/2) toleransı yüzünden ±%20 – 30 sapma beklenir.' },
    ],
    example: {
      title: 'İki NAND ile ≈ 4,5 Hz LED flaşörü',
      given: ['VDD = 9 V; Kapı 1 ve Kapı 2 evirici olarak bağlı (girişler birleşik)', 'R = 100 kΩ, C = 1 µF, seri giriş direnci Rs = 1 MΩ', 'Çıkışta 10 kΩ + BC547 + LED'],
      steps: [
        'Rs = 1 MΩ ≥ 2·R olduğundan T ≈ 2,2 · R · C formülü kullanılır.',
        'T ≈ 2,2 · 100 kΩ · 1 µF = 0,22 s → f ≈ 4,5 Hz.',
        'Rs olmasaydı: T ≈ 1,4 · R · C = 0,14 s → f ≈ 7,1 Hz (ve besleme gerilimiyle daha çok değişirdi).',
        'LED’i BC547 sürer: kapı çıkışından yalnız ≈ (9 − 0,7) / 10 kΩ ≈ 0,83 mA baz akımı çekilir.',
      ],
      result: 'f ≈ 4,5 Hz (T ≈ 0,22 s); Rs’siz ≈ 7,1 Hz.',
    },
    trouble: [
      ['Osilatör salınmıyor', 'Kapılardan biri NAND olarak değil evirici olarak bağlanmalı (iki giriş birleşik ya da kapılı girişi VDD’de). Kondansatörün iki ucunu kontrol et.'],
      ['Frekans besleme düştükçe değişiyor', 'Koruma diyotları kırpıyor: girişe seri Rs (≈ 1 MΩ) ekle.'],
      ['Dokunmatik anahtar kendiliğinden tetikleniyor', 'Giriş empedansı çok yüksek: 10 – 22 MΩ’luk bir dirençle girişi VDD’ye (ya da VSS’ye) çek, kabloyu kısa tut.'],
      ['Entegre ısınıyor', 'Boşta giriş ya da çıkış kısa devre: kullanılmayan girişleri VSS’ye bağla.'],
    ],
    equiv: [
      ['CD4093', 'Aynı pinler, Schmitt tetikli NAND: osilatörlerde daha kararlı, tek kapı + RC yeter.'],
      ['74HC00', '2 – 6 V, hızlı ve güçlü çıkışlı NAND; pin dizilimi farklı.'],
      ['CD4001', 'Aynı pin dizilimli NOR.'],
      ['CD4023', 'Üçlü 3 girişli NAND.'],
    ],
  }),

  cd4069: cdGate({
    tpd: ['55', '110', '30'],
    pins: PINS_HEX.replace('7 GND', '7 VSS').replace('14 VCC', '14 VDD'),
    elec: cdElec('55', '110', '30').map((r) =>
      r[0].startsWith('Giriş LOW') ? ['Giriş LOW eşiği VIL (tamponsuz)', 'VDD = 5 / 10 / 15 V', '—', '—', '1 / 2 / 2,5', 'V'] : r[0].startsWith('Giriş HIGH') ? ['Giriş HIGH eşiği VIH (tamponsuz)', 'VDD = 5 / 10 / 15 V', '4 / 8 / 12,5', '—', '—', 'V'] : r,
    ),
    simExtra: `${SIM_CD} CD4069UB tamponsuz olduğu halde yalnız ideal evirici olarak modellenir; doğrusal yükselteç bölgesi ve kristal osilatör davranışı yoktur.`,
    overview: [
      'CD4069UB, CMOS 4000 serisinden altı adet evirici içerir. Sonundaki “UB” tamponsuz (unbuffered) anlamına gelir: her evirici yalnız tek bir P-kanal + N-kanal MOSFET çiftinden oluşur. Tamponlu eviricilerin (74HC04, CD4049) aksine kazancı düşüktür (≈ 10 – 30) ve geçiş bölgesi daha yumuşaktır; bu, onu dijital kapıdan çok bir analog yapı taşı yapar.',
      'Tamponsuz yapının en önemli kullanımı kristal ve RC osilatörlerdir: eviricinin çıkışı ile girişi arasına büyük bir direnç (1 – 10 MΩ) konunca evirici VDD/2 çevresinde doğrusal bölgeye kutuplanır ve küçük sinyal yükselteci gibi çalışır. Kristal ve iki kondansatörle Pierce osilatörü kurulur (saat yongaları, CD4060 gibi bölücülerin önünde); iki evirici + R + C ile kare dalga osilatörü yapılır. Aynı kutuplamayla ses frekanslarında basit bir yükselteç ya da sinyal şekillendirici de elde edilir.',
      'Pin dizilimi 74HC04 ile aynıdır (pin 14 VDD, pin 7 VSS). 3 – 18 V ile çalışır; çıkışlar zayıftır (5 V’ta ≈ 1 mA). Doğrusal bölgede çalışırken her iki transistör de iletimde olduğu için besleme akımı mA seviyesine çıkar; bu normaldir. Dijital uygulamalarda yavaş girişlerle çıkış titreyebilir, bu durumda CD40106 (Schmitt) tercih edilir.',
    ],
    formulas: [
      { name: 'DEĞİL', expr: 'Y = ¬A', note: 'Geçiş ≈ VDD/2 çevresinde, tamponlu eviriciden daha yumuşak.' },
      { name: 'Doğrusal kutuplama', expr: 'Rf (çıkış → giriş) ⇒ Vgiriş = Vçıkış ≈ VDD / 2', note: 'Rf = 1 – 10 MΩ.' },
      { name: 'Pierce yük kapasitörleri', expr: 'C1 = C2 ≈ 2 · (CL − Cbaşıboş)', note: 'CL kristalin yük kapasitesi; başıboş kapasite ≈ 2 – 5 pF.' },
      { name: 'RC osilatör (2 evirici)', expr: 'T ≈ 1,4 · R · C  (Rs ≫ R iken ≈ 2,2 · R · C)', note: 'CD4011 osilatörüyle aynı yapı.' },
    ],
    example: {
      title: '32,768 kHz saat kristali için Pierce osilatörü',
      given: ['Kristal: 32,768 kHz, yük kapasitesi CL = 12,5 pF', 'Başıboş kapasite ≈ 3 pF; VDD = 3 – 5 V', 'Rf = 10 MΩ (kutuplama), seri Rd ≈ 330 kΩ (kristali aşırı sürmemek için)'],
      steps: [
        'Gerekli kondansatörler: C1 = C2 ≈ 2 · (12,5 − 3) = 19 pF → standart 18 pF seçilir.',
        'Rf eviriciyi VDD/2’de doğrusal bölgeye oturtur; kazanç (≈ 10 – 30) salınımı başlatmaya yeter.',
        'İkinci bir evirici çıkışı tamponlar ve temiz kare dalga verir; 15 kez ikiye bölününce (2¹⁵ = 32 768) tam 1 Hz elde edilir.',
      ],
      result: 'C1 = C2 = 18 pF, Rf = 10 MΩ, Rd ≈ 330 kΩ: 32,768 kHz kare dalga (÷2¹⁵ → 1 Hz).',
    },
    trouble: [
      ['Kristal osilatör çalışmıyor', 'Rf eksik ya da çok küçük, kondansatörler yanlış: Rf = 10 MΩ, C1 = C2 = 18 – 22 pF; tamponlu evirici (CD4049, 74HC04) kullanılmışsa CD4069UB’ye geç.'],
      ['Besleme akımı mA seviyesinde', 'Bir evirici doğrusal bölgede (kutuplanmış osilatör) ya da girişi boşta: boş girişleri VSS’ye bağla.'],
      ['Yavaş girişte çıkış titriyor', 'Tamponsuz evirici yavaş kenarda çoklu geçiş yapabilir: CD40106 (Schmitt) kullan.'],
    ],
    equiv: [
      ['74HCU04', 'Tamponsuz HC evirici, 2 – 6 V, daha hızlı; MHz’lik kristaller için.'],
      ['CD40106', 'Schmitt tetikli altılı evirici (aynı pinler): dijital temizleme ve RC osilatör.'],
      ['CD4049UB', 'Altılı tamponsuz evirici ama güçlü çıkışlı, farklı pinler (VDD pin 1).'],
      ['74HC04', 'Tamponlu evirici: dijital mantık için; kristal osilatörde sorunlu.'],
    ],
  }),
};
