// Seviye 10 — Güç elektroniği
// Pil ve şarj, doğrusal regülatör ile anahtarlamalı düşürücü, MOSFET ile yük sürme, H-köprü ve koruma.
import { lab, withCode, first, comps, rep, I, V, high, hasCode, noError, serialHas, sketch, sym, plot, ARROW_DEF } from './kit.js';

const amp = (x, label) => {
  const a = x.circuit.components.find((c) => c.type === 'ammeter' && c.label === label);
  return a ? Math.abs(rep(x, a)?.I ?? 0) : null;
};

// ------------------------------------------------------------------ 10.3 MOSFET başlangıç kodu

const FAN_CODE = `// Pot (A0) termostat ayarı gibi: yarının üstündeyse fan (MOSFET, pin 9) çalışır.
void setup() {
  Serial.begin(9600);
  pinMode(9, OUTPUT);
  digitalWrite(9, LOW);       // açılışta fan kapalı
}

void loop() {
  int ayar = analogRead(A0);
  if (ayar > 512) digitalWrite(9, HIGH);
  else digitalWrite(9, LOW);
  Serial.print("Ayar: ");
  Serial.println(ayar);
  delay(200);
}
`;

// ------------------------------------------------------------------ 10.4 H-köprü

const HB_CODE = `// L298N: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6 (ENA/ENB PWM)
const int ENA = 5, IN1 = 7, IN2 = 8, IN3 = 9, IN4 = 10, ENB = 6;

void motorlar(int sol, int sag) {      // -255 .. 255
  digitalWrite(IN1, sol > 0); digitalWrite(IN2, sol < 0); analogWrite(ENA, abs(sol));
  digitalWrite(IN3, sag > 0); digitalWrite(IN4, sag < 0); analogWrite(ENB, abs(sag));
}

void setup() {
  int p[] = {ENA, IN1, IN2, IN3, IN4, ENB};
  for (int i = 0; i < 6; i++) pinMode(p[i], OUTPUT);
  Serial.begin(9600);
  Serial.println("Ileri");
}

void loop() {
  // GÖREV: robot yerinde dönsün: sol motor geri (-200), sağ motor ileri (200).
  motorlar(200, 200);
  delay(100);
}
`;
const HB_SOL = HB_CODE.replace('  // GÖREV: robot yerinde dönsün: sol motor geri (-200), sağ motor ileri (200).\n  motorlar(200, 200);', '  motorlar(-200, 200);');
const motorI = (x, i) => rep(x, comps(x, 'motor')[i])?.I ?? 0;

export const L10 = [
  // ------------------------------------------------------------------ 10.1
  {
    id: 'l10-pil',
    level: 10,
    title: '10.1 Pil kapasitesi ve Li-ion şarj (TP4056)',
    tagline: 'Ne kadar dayanır, nasıl dolar?',
    duration: '20 dk',
    parts: ['Güç kaynağı (5 V, USB)', 'TP4056', 'Li-ion pil', 'Ampermetre'],
    goals: ['mAh’den çalışma süresi hesaplamak', 'Li-ion şarjının sabit akım / sabit gerilim evrelerini anlamak', 'Şarj akımını ayarlamak'],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 5, internalR: 0.05 }, -10, 0, 1);
      const ch = L.add('tp4056', { iset: 1 }, -3, 0);
      const am = L.add('ammeter', {}, 3, -4);
      const b = L.add('battery', { voltage: 3.6, internalR: 0.08 }, 8, 0, 1);
      L.wire(L.T(ps, '+'), L.T(ch, 'IN+'), 'red');
      L.wire(L.T(ps, '−'), L.T(ch, 'IN−'), 'black');
      L.wire(L.T(ch, 'B+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(b, '+'), 'red');
      L.wire(L.T(ch, 'B−'), L.T(b, '−'), 'black');
      return L.c;
    },
    setupText: '5 V (USB) → **TP4056** → ampermetre → Li-ion pil (şu an 3,6 V, yarı dolu). Şarj akımı 1 A’e ayarlı.',
    steps: [
      { kind: 'measure', text: 'Ampermetredeki **şarj akımını** yaz.', unit: 'A', answer: (x) => I(x, first(x, 'ammeter')), tol: 0.05, abs: 0.03, why: 'Pil 4,2 V’tan uzakta: sabit akım (CC) evresi, ~1 A.' },
      { text: 'TP4056’yı seç ve şarj akımını **0,5 A** yap.', hint: 'TP4056 → Şarj akımı (Rprog) → 0,5 A.', check: (x) => { const i = I(x, first(x, 'ammeter')); return first(x, 'tp4056').props.iset === 0.5 && i > 0.4 && i < 0.56; }, why: 'Rprog 2,4 kΩ → 0,5 A: daha yavaş ama pile daha nazik şarj.' },
      { kind: 'calc', text: '2000 mAh’lik pil 0,5 A ile yaklaşık kaç **saatte** dolar? (boştan, kayıpsız)', unit: 'saat', answer: 4, tol: 0.05, why: '2 Ah / 0,5 A = 4 saat (CV evresi yüzünden gerçekte biraz daha uzun).' },
      { text: 'Pilin gerilimini **4,2 V** yap (dolmuş pil): şarj akımı neredeyse sıfıra insin.', check: (x) => first(x, 'battery').props.voltage >= 4.15 && I(x, first(x, 'ammeter')) < 0.05, why: 'CV evresinin sonu: gerilim hedefte, akım düştü → şarj bitti (mavi LED).' },
      { kind: 'calc', text: 'Bu pil (3,7 V, 2000 mAh) 150 mA çeken bir devreyi %80 kullanımla kaç **saat** besler?', unit: 'saat', answer: (2000 / 150) * 0.8, tol: 0.05, why: '2000 / 150 × 0,8 ≈ 10,7 saat.' },
    ],
    quiz: [
      { q: '3000 mAh pil 300 mA çeken devreyi (kayıpsız) kaç saat besler?', options: ['1', '3', '10', '30'], answer: 2, explain: '3000 / 300 = 10 saat.' },
      { q: 'Li-ion şarjının iki evresi?', options: ['AC/DC', 'Sabit akım, sonra sabit gerilim', 'Hızlı, sonra yavaş deşarj', 'PWM/PFM'], answer: 1, explain: 'CC → CV.' },
      { q: 'Tek hücre Li-ion için şarj bitiş gerilimi?', options: ['3,0 V', '3,7 V', '4,2 V', '5,0 V'], answer: 2, explain: '4,2 V (datasheet’e göre ±%1–1,5).' },
    ],
    summary: ['Süre ≈ mAh / mA × 0,8.', 'Li-ion: CC (sabit akım) → CV (4,2 V) → akım düşünce biter.', 'TP4056’da akım Rprog ile seçilir.', 'Korumasız Li-ion pil tehlikelidir.'],
  },

  // ------------------------------------------------------------------ 10.2
  {
    id: 'l10-regulator',
    level: 10,
    title: '10.2 Doğrusal regülatör mü, anahtarlamalı düşürücü mü?',
    tagline: 'Verim ve ısı',
    duration: '25 dk',
    parts: ['Güç kaynağı (12 V)', '7805', 'LM2596 (buck)', '2 × ampermetre', '2 × 20 Ω yük'],
    goals: ['Doğrusal regülatörün fazla gerilimi ısıya çevirdiğini görmek', 'Buck dönüştürücünün giriş akımının daha az olduğunu ölçmek', 'Verim hesaplamak'],
    setup() {
      const L = lab();
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, -12, 0, 1);
      const a1 = L.add('ammeter', {}, -6, -5);
      a1.label = 'A1';
      const reg = L.add('lm7805', {}, 0, -5);
      const r1 = L.add('resistor', { resistance: 20, ratedPower: 2 }, 7, -5, 1);
      const a2 = L.add('ammeter', {}, -6, 5);
      a2.label = 'A2';
      const buck = L.add('lm2596', { vout: 5 }, 0, 5);
      const r2 = L.add('resistor', { resistance: 20, ratedPower: 2 }, 7, 5, 1);
      L.wire(L.T(ps, '+'), L.T(a1, '+'), 'red');
      L.wire(L.T(a1, '−'), L.T(reg, 'GİRİŞ'), 'red');
      L.wire(L.T(reg, 'ÇIKIŞ'), L.T(r1, 0), 'orange');
      L.wire(L.T(r1, 1), L.T(ps, '−'), 'black');
      L.wire(L.T(reg, 'GND'), L.T(ps, '−'), 'black');
      L.wire(L.T(ps, '+'), L.T(a2, '+'), 'red');
      L.wire(L.T(a2, '−'), L.T(buck, 'IN+'), 'red');
      L.wire(L.T(buck, 'IN−'), L.T(ps, '−'), 'black');
      L.wire(L.T(buck, 'OUT+'), L.T(r2, 0), 'orange');
      L.wire(L.T(r2, 1), L.T(buck, 'OUT−'), 'black');
      return L.c;
    },
    setupText: 'Aynı 12 V kaynaktan iki kol: üstte **7805** (ampermetre A1), altta **LM2596** (A2). İkisi de 5 V’ta 20 Ω’luk yükü (0,25 A) besliyor.',
    steps: [
      { kind: 'measure', text: '7805 kolunun giriş akımını (**A1**) yaz.', unit: 'A', answer: (x) => amp(x, 'A1'), tol: 0.05, abs: 0.01, why: 'Doğrusal regülatörde giriş akımı ≈ çıkış akımı (0,25 A) + birkaç mA.' },
      { kind: 'measure', text: 'Buck kolunun giriş akımını (**A2**) yaz.', unit: 'A', answer: (x) => amp(x, 'A2'), tol: 0.06, abs: 0.01, why: 'P_giriş = 1,25 W / 0,85 ≈ 1,47 W → 1,47 / 12 ≈ 0,12 A: çıkış akımının yarısından az!' },
      { kind: 'calc', text: '7805 üzerinde ısıya dönüşen güç kaç **W**?', unit: 'W', answer: 7 * 0.25, tol: 0.05, why: '(12 − 5) × 0,25 = 1,75 W: soğutucusuz 7805 ~70 °C’ı aşar.' },
      { kind: 'calc', text: '7805 kolunun verimi yüzde kaç?', unit: '%', answer: (5 / 12) * 100, tol: 0.04, why: 'η = 5 / 12 ≈ %42: enerjinin yarıdan fazlası ısı.' },
      { text: 'Kaynağı **24 V** yap: buck’ın giriş akımı (A2) **azalsın**, 7805’inki aynı kalsın.', check: (x) => first(x, 'dcsupply').props.voltage >= 20 && amp(x, 'A2') < 0.09 && amp(x, 'A1') > 0.22, why: 'Buck’ta giriş gücü sabit → gerilim artınca akım azalır. 7805’te akım aynı, ısı ise (24 − 5) × 0,25 = 4,75 W’a çıkar!' },
    ],
    quiz: [
      { q: '9 V’tan 5 V, 0,5 A çeken devre için 7805’in ısı gücü?', options: ['0,5 W', '2 W', '2,5 W', '4,5 W'], answer: 1, explain: '(9 − 5) × 0,5 = 2 W.' },
      { q: 'Buck dönüştürücünün giriş akımı neden çıkıştan azdır?', options: ['Ölçüm hatası', 'Güç korunur: yüksek gerilimde aynı güç için daha az akım', 'Bobin akımı yutar', 'Hep eşittir'], answer: 1, explain: 'P_giriş ≈ P_çıkış / η.' },
      { q: '5 V → 3,3 V, 30 mA’lik sensör için hangisi yeterli ve basit?', options: ['Doğrusal regülatör (AMS1117)', 'Buck', 'Trafo', 'Zener + 1 Ω'], answer: 0, explain: 'Isı yalnızca 1,7 × 0,03 = 51 mW.' },
    ],
    summary: ['Doğrusal: I_giriş = I_çıkış, fark gerilim × akım = ısı.', 'Buck: verim %80–95, giriş akımı daha az.', 'Seçim: akım, gerilim farkı, gürültü, maliyet.'],
  },

  // ------------------------------------------------------------------ 10.3
  {
    id: 'l10-mosfet',
    level: 10,
    title: '10.3 MOSFET ile yük sürme',
    tagline: 'Pinin gücü yetmeyince',
    duration: '25 dk',
    parts: ['Arduino Uno', 'IRLZ44N MOSFET', 'Fan (12 V)', 'Diyot', 'Ampermetre', 'Güç kaynağı (12 V)'],
    goals: ['Lojik seviyeli MOSFET’i anahtar olarak kullanmak', 'Gate direnci ve pull-down’ın görevini anlamak', 'MOSFET üzerindeki ısıyı hesaplamak'],
    setup() {
      const L = lab();
      const uno = L.add('uno', { code: FAN_CODE }, -8, 0);
      const pot = L.add('potentiometer', { resistance: 10000, position: 20 }, -8, 9);
      L.wire(L.T(pot, 0), L.T(uno, 'GND'), 'black');
      L.wire(L.T(pot, 2), L.T(uno, '5V'), 'red');
      L.wire(L.T(pot, 1), L.T(uno, 'A0'), 'green');
      const ps = L.add('dcsupply', { voltage: 12, internalR: 0.01 }, 12, -6, 1);
      const am = L.add('ammeter', {}, 6, -8);
      const fan = L.add('fan', {}, 6, -3, 1);
      const d = L.add('diode', {}, 9, -3, 3);
      const q = L.add('nmos', { model: 'IRLZ44N' }, 6, 3);
      const rg = L.add('resistor', { resistance: 220 }, 1, 3);
      const rpd = L.add('resistor', { resistance: 10000 }, 3, 7, 1);
      L.wire(L.T(ps, '+'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(fan, '+'), 'red');
      L.wire(L.T(fan, '−'), L.T(q, 'Drain'), 'blue');
      L.wire(L.T(d, 'Anot'), L.T(fan, '−'), 'blue');
      L.wire(L.T(d, 'Katot'), L.T(fan, '+'), 'red');
      L.wire(L.T(q, 'Source'), L.T(ps, '−'), 'black');
      L.wire(L.T(uno, '9'), L.T(rg, 0), 'orange');
      L.wire(L.T(rg, 1), L.T(q, 'Gate'), 'orange');
      L.wire(L.T(rpd, 0), L.T(q, 'Gate'), 'orange');
      L.wire(L.T(rpd, 1), L.T(q, 'Source'), 'black');
      L.wire(L.T(uno, 'GND'), L.T(ps, '−'), 'black');
      return L.c;
    },
    setupText: 'Pin 9 → 220 Ω → **IRLZ44N** gate (10 kΩ pull-down). Fan 12 V kaynakta, MOSFET altında; fana ters paralel diyot. Potansiyometre yarının üstüne çıkınca program fanı açar. **GND’ler ortak.**',
    steps: [
      { text: 'Potansiyometreyi **%80**’e getir: fan dönsün.', check: (x) => high(x, 9) && I(x, first(x, 'fan')) > 0.08, why: 'Pin 9 HIGH → gate 5 V → MOSFET iletimde → fanın akım yolu GND’ye tamamlandı.' },
      { kind: 'measure', text: 'Ampermetrede fanın çektiği akımı yaz.', unit: 'A', answer: (x) => I(x, first(x, 'ammeter')), tol: 0.06, abs: 0.01, why: 'Fan ~0,11 A çekiyor: Arduino pininin verebileceğinin 5 katından fazla.' },
      { kind: 'calc', text: 'MOSFET üzerindeki ısı kaç **mW**? (R_DS(on) = 0,025 Ω, I = 0,11 A)', unit: 'mW', answer: 0.11 * 0.11 * 0.025 * 1000, tol: 0.05, why: 'I²R = 0,0121 × 0,025 ≈ 0,3 mW: soğutucuya gerek yok.' },
      { kind: 'measure', text: 'MOSFET’i seç: Drain–Source arasındaki gerilim (V_DS) kaç V?', unit: 'V', answer: (x) => V(x, first(x, 'nmos')), tol: 0.5, abs: 0.05, why: 'Tam iletimdeki MOSFET neredeyse kısa devre: V_DS birkaç mV.' },
      { kind: 'predict', text: 'Gate–GND arasındaki 10 kΩ çıkarılsa ve Arduino’ya program yüklenirken pin boşta kalsa?', options: ['Hiçbir şey olmaz', 'Gate yüzer; fan rastgele çalışabilir', 'MOSFET hemen yanar'], answer: 1, why: 'Yüzen gate statik yükle açılabilir: pull-down güvenli varsayılan durum sağlar.' },
      { text: 'Potansiyometreyi **%20**’ye indir: fan dursun.', check: (x) => !high(x, 9) && I(x, first(x, 'fan')) < 0.01, why: 'Gate 0 V → MOSFET kesimde. Diyot, kapanma anındaki ters gerilim darbesini söndürdü.' },
    ],
    quiz: [
      { q: 'Arduino ile 12 V fan sürmek için hangi MOSFET uygundur?', options: ['IRFZ44N (standart)', 'IRLZ44N (lojik seviyeli)', 'Herhangi bir P-MOSFET yüksek tarafta, gate doğrudan pine', 'Hiçbiri'], answer: 1, explain: 'Lojik seviyeli MOSFET 5 V gate’te tam iletir.' },
      { q: '5 A geçen ve R_DS(on) = 0,02 Ω olan MOSFET’in ısısı?', options: ['0,1 W', '0,5 W', '1 W', '5 W'], answer: 1, explain: '25 × 0,02 = 0,5 W.' },
      { q: 'Düşük taraf anahtarlamada MOSFET nereye konur?', options: ['Yük ile + besleme arasına', 'Yük ile GND arasına', 'Gate’e seri', 'Paralel'], answer: 1, explain: 'Yük üstte, MOSFET altta.' },
    ],
    summary: ['Düşük taraf anahtar: yük → MOSFET → GND.', 'Lojik seviyeli MOSFET + 100–220 Ω gate direnci + 10 kΩ pull-down.', 'Isı = I² × R_DS(on).', 'Bobinli yüklerde flyback diyotu şart.'],
  },

  // ------------------------------------------------------------------ 10.4
  {
    id: 'l10-hkopru',
    level: 10,
    title: '10.4 H-köprü: motoru iki yönde sürmek',
    tagline: 'L298N ile robot hareketi',
    duration: '25 dk',
    parts: ['Arduino Uno', 'L298N', '2 × DC motor', 'Güç kaynağı (12 V)'],
    goals: ['H-köprüdeki dört anahtarın yönü nasıl değiştirdiğini anlamak', 'IN ve EN pinleriyle yön ve hız kontrolü yapmak', 'Sürücü kaybını hesaba katmak'],
    setup: () => withCode('L298N ile iki motor', HB_CODE),
    setupText: 'L298N: ENA 5, IN1 7, IN2 8, IN3 9, IN4 10, ENB 6. İki motor 12 V kaynaktan sürülüyor; şu an ikisi de **ileri** dönüyor.',
    steps: [
      { kind: 'observe', text: 'İki motorun da aynı yönde döndüğünü gör (akım okları aynı yönde).', why: 'IN1=1, IN2=0 ve IN3=1, IN4=0: iki köprü de “ileri” çaprazında.' },
      { kind: 'calc', text: '`analogWrite(ENA, 200)` için doluluk oranı yüzde kaç?', unit: '%', answer: (200 / 255) * 100, tol: 0.03, why: '200 / 255 ≈ %78.' },
      { kind: 'calc', text: '12 V kaynak, L298N kaybı 2 V. %78 doluluk oranında motora düşen ortalama gerilim kaç V?', unit: 'V', answer: 10 * (200 / 255), tol: 0.06, why: '(12 − 2) × 0,78 ≈ 7,8 V.' },
      { text: '**Kod görevi:** robot yerinde dönsün: **sol motor geri** (`-200`), **sağ motor ileri** (`200`).', code: true, solution: HB_SOL, check: (x) => { const a = motorI(x, 0); const b = motorI(x, 1); return Math.abs(a) > 0.1 && Math.abs(b) > 0.1 && Math.sign(a) !== Math.sign(b) && noError(x); }, why: 'Sol köprünün çaprazı değişti (IN1=0, IN2=1): akım ters yönde aktı.' },
      { kind: 'predict', text: 'Hatalı kodla IN1 = 1 ve IN2 = 1 olursa motor ne yapar?', options: ['Tam hızla döner', 'Frenler (iki ucu aynı potansiyelde)', 'Köprü yanar'], answer: 1, why: 'L298N’de iki giriş birden 1 olunca motor uçları kısa devre edilir: hızlı fren. Sürücü kısa devreyi kendi içinde engeller.' },
    ],
    quiz: [
      { q: 'H-köprüde motor yönünü ne değiştirir?', options: ['Gerilimin büyüklüğü', 'Hangi çapraz anahtar çiftinin kapalı olduğu', 'PWM frekansı', 'Motorun direnci'], answer: 1, explain: 'Çapraz çift akım yönünü belirler.' },
      { q: 'L298N’de hız hangi pinle ayarlanır?', options: ['IN1', 'ENA (PWM)', 'GND', '5V'], answer: 1, explain: 'Enable pinine PWM.' },
      { q: 'Aynı taraftaki üst ve alt anahtar birlikte kapanırsa?', options: ['Motor hızlanır', 'Kaynak kısa devre olur (shoot-through)', 'Motor ters döner', 'Bir şey olmaz'], answer: 1, explain: 'Besleme doğrudan toprağa bağlanır.' },
    ],
    summary: ['H-köprü: 4 anahtar, çapraz çiftler yönü belirler.', 'IN pinleri yön, EN (PWM) hız.', 'L298N ~2 V kayıp; MOSFET’li sürücüler daha verimli.'],
  },

  // ------------------------------------------------------------------ 10.5
  {
    id: 'l10-koruma',
    level: 10,
    title: '10.5 Koruma: sigorta, ters polarite ve akım ölçümü',
    tagline: 'Devreni kazalardan koru',
    duration: '20 dk',
    parts: ['Pil (9 V)', 'Sigorta (0,5 A)', 'Diyot', 'LED', 'Anahtar'],
    goals: ['Sigortanın aşırı akımda devreyi kestiğini görmek', 'Ters polarite koruma diyotunun bedelini hesaplamak', 'Akım ölçerek arıza teşhisi yapmak'],
    setup() {
      const L = lab();
      const b = L.add('battery', { voltage: 9, internalR: 0.3 }, -10, 0, 1);
      const f = L.add('fuse', { rating: 0.5 }, -5, -6);
      const d = L.add('diode', {}, 0, -6);
      const am = L.add('ammeter', {}, 5, -6);
      const r = L.add('resistor', { resistance: 470 }, 9, -2, 1);
      const led = L.add('led', { color: 'green' }, 9, 4, 1);
      const sw = L.add('switch', { closed: false }, 3, 2, 1);
      L.wire(L.T(b, '+'), L.T(f, 0), 'red');
      L.wire(L.T(f, 1), L.T(d, 'Anot'), 'red');
      L.wire(L.T(d, 'Katot'), L.T(am, '+'), 'red');
      L.wire(L.T(am, '−'), L.T(r, 0), 'red');
      L.wire(L.T(r, 1), L.T(led, 'Anot'), 'orange');
      L.wire(L.T(led, 'Katot'), L.T(b, '−'), 'black');
      L.wire(L.T(sw, 0), L.T(am, '−'), 'yellow');
      L.wire(L.T(sw, 1), L.T(b, '−'), 'black');
      L.note('Anahtar = "kısa devre kazası"', 3, 8);
      return L.c;
    },
    setupText: '9 V pil → **0,5 A sigorta** → **ters polarite diyotu** → ampermetre → 470 Ω + LED. Sağdaki anahtar kapanırsa yükü kısa devre eder (bir kaza gibi).',
    steps: [
      { kind: 'measure', text: 'Normal çalışmada ampermetredeki akımı yaz (mA).', unit: 'mA', answer: (x) => I(x, first(x, 'ammeter')) * 1000, tol: 0.06, abs: 0.3, why: '(9 − 0,7 − 2,1) / 470 ≈ 13 mA: sigorta değerinin çok altında.' },
      { kind: 'calc', text: 'Koruma diyotu bu akımda (13 mA, 0,7 V) kaç **mW** harcıyor?', unit: 'mW', answer: 0.7 * 13, tol: 0.08, why: '0,7 × 13 ≈ 9 mW: küçük ama pil ömründen yiyen bir bedel.' },
      { text: 'Kısa devre anahtarını **kapat**: sigorta atsın.', check: (x) => first(x, 'fuse').props.blown === true, why: 'Kısa devre akımı (9 V / ~0,3 Ω iç direnç → amperler) 0,5 A’i aştı: sigorta eridi, pil ve kablolar korundu.' },
      { kind: 'predict', text: 'Sigorta attıktan sonra anahtarı açarsan LED yanar mı?', options: ['Evet, hemen', 'Hayır, sigorta değiştirilmeli', 'Yarım parlaklıkta'], answer: 1, why: 'Eriyen sigorta açık devredir. (PTC sigorta soğuyunca kendiliğinden düzelirdi.)' },
      { text: 'Kısa devreyi gider (**anahtarı aç**) ve sigortayı **yenile**: LED yeniden yansın.', hint: 'Sigortayı seç → “Sigortayı değiştir” düğmesi.', check: (x) => !first(x, 'switch').props.closed && !first(x, 'fuse').props.blown && I(x, first(x, 'led')) > 0.005, why: 'Önce arızayı gider, sonra sigortayı değiştir: aksi hâlde yeni sigorta da atar.' },
    ],
    quiz: [
      { q: 'Normalde 0,4 A çeken cihaz için uygun sigorta?', options: ['0,1 A', '0,5–0,8 A', '10 A', 'Sigorta gerekmez'], answer: 1, explain: 'Normal akımın 1,5–2 katı.' },
      { q: 'Ters polarite için seri diyotun dezavantajı?', options: ['Pahalı', '~0,7 V gerilim kaybı ve ısı', 'Akımı artırır', 'Hiçbiri'], answer: 1, explain: 'Diyot düşümü; Schottky ya da P-MOSFET daha az kayıplıdır.' },
      { q: 'Devre normalden çok fazla akım çekiyorsa en olası arıza?', options: ['Kopuk kablo', 'Bir yerde kısa devre', 'Pil dolu', 'LED ters'], answer: 1, explain: 'Fazla akım → kısa devre/aşırı yük.' },
    ],
    summary: ['Sigorta: normal akımın 1,5–2 katı; arızayı gidermeden değiştirme.', 'Seri diyot ters bağlantıya karşı korur (0,7 V bedel).', 'Akım ölçümü arıza teşhisinin anahtarıdır.'],
  },
];

void serialHas;
void hasCode;
