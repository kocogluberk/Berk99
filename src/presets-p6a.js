// Proje partisi p6a: Temel, Breadboard, Ölçüm ve Mini projeler gruplarına beşer yeni proje.
import { powered } from './presets.js';
import { table } from './presets-extra.js';

// ---------------------------------------------------------------- Temel (masa devreleri)

/** 9 V'u 2,2 kΩ + 1 kΩ ile böl; voltmetre alttaki direncin gerilimini gösterir. */
function divider() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: 9 }, { x: -10, z: 0 }, 1);
  const sw = add('switch', { closed: true }, { x: -6, z: -5 });
  const r1 = add('resistor', { resistance: 2200 }, { x: 0, z: -5 });
  const r2 = add('resistor', { resistance: 1000 }, { x: 4, z: 0 }, 1);
  const vm = add('voltmeter', {}, { x: 10, z: 0 });
  W(bat, '+', sw, '1', 'red');
  W(sw, '2', r1, '1', 'red');
  W(r1, '2', r2, '1', 'orange');
  W(r2, '2', bat, '−', 'black');
  W(vm, '+', r2, '1', 'red');
  W(vm, '−', r2, '2', 'black');
  return c;
}

/** İki komütatörle (SPDT) iki yerden yakılıp söndürülen merdiven lambası. */
function stairSwitch() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: 9 }, { x: -11, z: 0 }, 1);
  const s1 = add('spdt', {}, { x: -5, z: -5 });
  const s2 = add('spdt', {}, { x: 5, z: -5 });
  const lamp = add('lamp', { resistance: 30, ratedPower: 3 }, { x: 5, z: 4 });
  W(bat, '+', s1, 'COM', 'red');
  W(s1, 'A', s2, 'A', 'yellow');
  W(s1, 'B', s2, 'B', 'blue');
  W(s2, 'COM', lamp, '2', 'red');
  W(lamp, '1', bat, '−', 'black');
  return c;
}

/** İki kalem pil seri (3 V) ve iki kalem pil paralel (1,5 V): aynı ampulde parlaklık farkı. */
function cellsSeriesParallel() {
  const { c, add, W } = table();
  const b1 = add('battery', { model: 'aa', voltage: 1.5, internalR: 0.15 }, { x: -12, z: -4 }, 1);
  const b2 = add('battery', { model: 'aa', voltage: 1.5, internalR: 0.15 }, { x: -12, z: 4 }, 1);
  const l1 = add('lamp', { resistance: 10, ratedPower: 1 }, { x: -6, z: 0 }, 1);
  const v1 = add('voltmeter', {}, { x: -2, z: 0 });
  W(b1, '−', b2, '+', 'black');
  W(b1, '+', l1, '1', 'red');
  W(l1, '2', b2, '−', 'black');
  W(v1, '+', l1, '1', 'red');
  W(v1, '−', l1, '2', 'black');
  const b3 = add('battery', { model: 'aa', voltage: 1.5, internalR: 0.15 }, { x: 4, z: -4 }, 1);
  const b4 = add('battery', { model: 'aa', voltage: 1.5, internalR: 0.15 }, { x: 4, z: 4 }, 1);
  const l2 = add('lamp', { resistance: 10, ratedPower: 1 }, { x: 10, z: 0 }, 1);
  const v2 = add('voltmeter', {}, { x: 14, z: 0 });
  W(b3, '+', b4, '+', 'red');
  W(b3, '−', b4, '−', 'black');
  W(b3, '+', l2, '1', 'red');
  W(l2, '2', b4, '−', 'black');
  W(v2, '+', l2, '1', 'red');
  W(v2, '−', l2, '2', 'black');
  return c;
}

/** Sigortalı ampul devresi; butona basmak ampulü kısa devre eder ve sigorta atar. */
function fuseShort() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -11, z: 0 }, 1);
  const fuse = add('fuse', { rating: 0.5 }, { x: -6, z: -5 });
  const sw = add('switch', { closed: true }, { x: 0, z: -5 });
  const lamp = add('lamp', { resistance: 30, ratedPower: 3 }, { x: 5, z: 0 }, 1);
  const btn = add('button', {}, { x: 10, z: 0 }, 1);
  W(bat, '+', fuse, '1', 'red');
  W(fuse, '2', sw, '1', 'red');
  W(sw, '2', lamp, '1', 'red');
  W(lamp, '2', bat, '−', 'black');
  W(btn, '1', lamp, '1', 'orange');
  W(btn, '2', lamp, '2', 'orange');
  return c;
}

/** Anahtar açılınca kondansatör LED'i birkaç saniye daha besler. */
function capFadeLed() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: 9 }, { x: -11, z: 0 }, 1);
  const sw = add('switch', { closed: true }, { x: -6, z: -5 });
  const rc = add('resistor', { resistance: 100 }, { x: -1, z: -5 });
  const cap = add('electrolytic', { capacitance: 2200, ratedVoltage: 16 }, { x: 3, z: 0 }, 1);
  const rl = add('resistor', { resistance: 1000 }, { x: 7, z: -5 });
  const led = add('led', { color: 'yellow' }, { x: 11, z: 0 }, 1);
  W(bat, '+', sw, '1', 'red');
  W(sw, '2', rc, '1', 'red');
  W(rc, '2', cap, '+', 'orange');
  W(cap, '−', bat, '−', 'black');
  W(rc, '2', rl, '1', 'orange');
  W(rl, '2', led, 'Anot', 'orange');
  W(led, 'Katot', cap, '−', 'black');
  return c;
}

// ---------------------------------------------------------------- Breadboard

/** Potansiyometre ayarlı direnç (reosta) olarak: LED parlaklığı düğmeyle değişir. */
function bbPotLed() {
  const B = powered(9, 'half', '9v');
  B.wire(B.rail('top+', 4), 'a4', 'red');
  B.putAt('potentiometer', { resistance: 10000, position: 20 }, 'c4'); // 1 c4, Orta c6, 3 c8
  B.put('resistor', { resistance: 330 }, 'd6', 'd10');
  B.put('led', { color: 'red' }, 'b10', 'b12');
  B.wire('a12', B.rail('top-', 12), 'black');
  return B.c;
}

/** İki kol: biri doğru yönde, biri ters takılı diyot; yalnız doğru yöndeki LED yanar. */
function bbDiodeDirection() {
  const B = powered(9, 'half', '9v');
  B.wire(B.rail('top+', 4), 'a4', 'red');
  B.put('diode', {}, 'c4', 'c8'); // anot c4, katot c8: iletim yönü
  B.put('resistor', { resistance: 470 }, 'd8', 'd12');
  B.put('led', { color: 'green' }, 'b12', 'b14');
  B.wire('a14', B.rail('top-', 14), 'black');
  B.wire(B.rail('top+', 16), 'a16', 'red');
  B.put('diode', {}, 'c20', 'c16'); // katot + tarafta: tıkama yönü
  B.put('resistor', { resistance: 470 }, 'd20', 'd24');
  B.put('led', { color: 'red' }, 'b24', 'b26');
  B.wire('a26', B.rail('top-', 26), 'black');
  return B.c;
}

/** Seri iki buton = VE, paralel iki buton = VEYA. */
function bbAndOr() {
  const B = powered(9, 'half', '9v');
  // VE: üst yarı, butonlar seri
  B.wire(B.rail('top+', 3), 'a3', 'red');
  B.put('button', {}, 'b3', 'b7');
  B.put('button', {}, 'c7', 'c11');
  B.put('resistor', { resistance: 470 }, 'd11', 'd15');
  B.put('led', { color: 'yellow' }, 'b15', 'b17');
  B.wire('a17', B.rail('top-', 17), 'black');
  // VEYA: alt yarı, butonlar paralel (ortak düğüm 7. sütun)
  B.wire('j3', B.rail('bot+', 3), 'red');
  B.put('button', {}, 'g3', 'g7');
  B.put('button', {}, 'h11', 'h7');
  B.wire('j11', B.rail('bot+', 11), 'red');
  B.wire('f7', 'f17', 'orange');
  B.put('resistor', { resistance: 470 }, 'g17', 'g21');
  B.put('led', { color: 'blue' }, 'h21', 'h23');
  B.wire('j23', B.rail('bot-', 23), 'black');
  return B.c;
}

/** Tek transistörlü evirici: butona basılmazken LED yanar, basınca söner. */
function bbInverter() {
  const B = powered(9, 'half', '9v');
  B.wire(B.rail('top+', 3), 'a3', 'red');
  B.put('button', {}, 'b3', 'b7');
  B.put('resistor', { resistance: 10000 }, 'c7', 'c11');
  B.putAt('npn', {}, 'e10'); // C e10, B e11, E e12
  B.put('resistor', { resistance: 100000 }, 'b11', 'b15'); // baz aşağı çekme
  B.wire('a15', B.rail('top-', 15), 'black');
  B.wire('a12', B.rail('top-', 12), 'black');
  // kollektör düğümü alt yarıda 20. sütuna taşınır
  B.wire('d10', 'f20', 'purple');
  B.put('resistor', { resistance: 1000 }, 'g16', 'g20');
  B.wire('j16', B.rail('bot+', 16), 'red');
  B.put('led', { color: 'green' }, 'h20', 'h22');
  B.put('resistor', { resistance: 470 }, 'i22', 'i26');
  B.wire('j26', B.rail('bot-', 26), 'black');
  return B.c;
}

/** DIP anahtarla RGB LED'in kırmızı, yeşil ve mavi çiplerini aç-kapa: renk karıştırma. */
function bbRgbDip() {
  const B = powered(9, 'half', '9v');
  B.putAt('dipswitch', { s1: true, s3: true }, 'f10'); // 1–3: f10–f12 (alt) ↔ e10–e12 (üst)
  for (const k of [10, 11, 12]) B.wire(`j${k}`, B.rail('bot+', k), 'red');
  B.put('resistor', { resistance: 470 }, 'a10', 'a14');
  B.put('resistor', { resistance: 470 }, 'b11', 'b15');
  B.put('resistor', { resistance: 470 }, 'c12', 'c16');
  B.putAt('rgbled', {}, 'c20'); // Kırmızı c20, Ortak c22, Yeşil c24, Mavi c26
  B.wire('a22', B.rail('top-', 22), 'black');
  B.wire('e14', 'e20', 'red');
  B.wire('e15', 'e24', 'green');
  B.wire('e16', 'e26', 'blue');
  return B.c;
}

// ---------------------------------------------------------------- Ölçüm

/** Yüksüz ve yüklü pil gerilimi + yük akımı → iç direnç. */
function batteryInternalR() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -10, z: 0 }, 1);
  const mm = add('multimeter', { mode: 'vdc' }, { x: -10, z: 8 });
  const sw = add('switch', { closed: false }, { x: -4, z: -5 });
  const am = add('ammeter', {}, { x: 2, z: -5 });
  const load = add('resistor', { resistance: 47, ratedPower: 2 }, { x: 7, z: 0 }, 1);
  W(bat, '+', sw, '1', 'red');
  W(sw, '2', am, '+', 'red');
  W(am, '−', load, '1', 'red');
  W(load, '2', bat, '−', 'black');
  W(mm, 'V/Ω/mA', bat, '+', 'red');
  W(mm, 'COM', bat, '−', 'black');
  return c;
}

/** Potansiyometreyle akımı değiştir, LED'in akımını ve gerilimini ölç. */
function ledIV() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: 9 }, { x: -11, z: 0 }, 1);
  const pot = add('potentiometer', { resistance: 10000, position: 10 }, { x: -6, z: -5 });
  const r = add('resistor', { resistance: 220 }, { x: -1, z: -5 });
  const am = add('ammeter', {}, { x: 4, z: -5 });
  const led = add('led', { color: 'red' }, { x: 8, z: 0 }, 1);
  const vm = add('voltmeter', {}, { x: 13, z: 0 });
  W(bat, '+', pot, '1', 'red');
  W(pot, 'Orta', r, '1', 'red');
  W(r, '2', am, '+', 'red');
  W(am, '−', led, 'Anot', 'red');
  W(led, 'Katot', bat, '−', 'black');
  W(vm, '+', led, 'Anot', 'red');
  W(vm, '−', led, 'Katot', 'black');
  return c;
}

/** Sinüsün tepe, tepe-tepe ve RMS değeri: osiloskop ve multimetre (V∿) yan yana. */
function acRms() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: 50, amplitude: 5, offset: 0 }, { x: -10, z: 0 }, 1);
  const r = add('resistor', { resistance: 10000 }, { x: -2, z: 0 }, 1);
  const mm = add('multimeter', { mode: 'vac' }, { x: 4, z: 0 });
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, { x: -2, z: 8 });
  W(fg, 'Çıkış', r, '1', 'yellow');
  W(r, '2', fg, 'GND', 'black');
  W(mm, 'V/Ω/mA', r, '1', 'red');
  W(mm, 'COM', r, '2', 'black');
  W(sc, 'CH1', r, '1', 'yellow');
  W(sc, 'GND', r, '2', 'black');
  return c;
}

/** Tek diyotlu yarım dalga doğrultucu: giriş ve çıkış osiloskopta üst üste. */
function halfWave() {
  const { c, add, W } = table();
  const fg = add('funcgen', { waveform: 'sine', freq: 50, amplitude: 6, offset: 0 }, { x: -10, z: 0 }, 1);
  const d = add('diode', { model: '1N4007' }, { x: -4, z: -5 });
  const r = add('resistor', { resistance: 1000 }, { x: 2, z: 0 }, 1);
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, { x: -2, z: 8 });
  W(fg, 'Çıkış', d, 'Anot', 'yellow');
  W(d, 'Katot', r, '1', 'red');
  W(r, '2', fg, 'GND', 'black');
  W(sc, 'CH1', d, 'Anot', 'yellow');
  W(sc, 'CH2', r, '1', 'blue');
  W(sc, 'GND', r, '2', 'black');
  return c;
}

/** Enerjisiz devrede multimetrenin Ω kademesiyle eşdeğer direnç: 1 kΩ + (2,2 kΩ ∥ 2,2 kΩ). */
function ohmNetwork() {
  const { c, add, W } = table();
  const r1 = add('resistor', { resistance: 1000 }, { x: -4, z: -5 });
  const r2 = add('resistor', { resistance: 2200 }, { x: 2, z: 0 }, 1);
  const r3 = add('resistor', { resistance: 2200 }, { x: 6, z: 0 }, 1);
  const mm = add('multimeter', { mode: 'ohm' }, { x: -6, z: 5 });
  W(r1, '2', r2, '1', 'yellow');
  W(r2, '1', r3, '1', 'yellow');
  W(r2, '2', r3, '2', 'yellow');
  W(mm, 'V/Ω/mA', r1, '1', 'red');
  W(mm, 'COM', r2, '2', 'black');
  return c;
}

// ---------------------------------------------------------------- Mini projeler (Arduino)

const CODE = {
  door: `// Kapı açık uyarısı: reed anahtar 2. pinde (INPUT_PULLUP), mıknatıs kapıda.
// Kapı kapalıyken reed kapalıdır (LOW). Kapı 2 saniyeden uzun açık kalırsa LED (13) ve buzzer (8) uyarır.
const int REED = 2;
const int LED = 13;
const int BUZZER = 8;
unsigned long acilis = 0;
bool acikti = false;

void setup() {
  Serial.begin(9600);
  pinMode(REED, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  Serial.println("Kapi izleniyor");
}

void loop() {
  bool acik = digitalRead(REED) == HIGH;
  if (acik && !acikti) {
    acilis = millis();
    Serial.println("Kapi acildi");
  }
  if (!acik && acikti) {
    Serial.println("Kapi kapandi");
  }
  acikti = acik;
  if (acik && millis() - acilis > 2000) {
    Serial.println("UYARI: kapi acik kaldi!");
    digitalWrite(LED, HIGH);
    tone(BUZZER, 2000);
    delay(200);
    digitalWrite(LED, LOW);
    noTone(BUZZER);
    delay(200);
  } else {
    digitalWrite(LED, LOW);
    noTone(BUZZER);
    delay(50);
  }
}
`,
  counter: `// Ziyaretçi sayacı: IR engel sensörü OUT -> 3 (engel varken LOW).
// Her geçişte sayaç artar, yeşil LED (12) kısa yanar; içerideki sayı 5'e ulaşınca kırmızı LED (11) "DOLU" der.
const int SENSOR = 3;
const int YESIL = 12;
const int KIRMIZI = 11;
const int KAPASITE = 5;
int sayac = 0;
int onceki = HIGH;

void setup() {
  Serial.begin(9600);
  pinMode(SENSOR, INPUT);
  pinMode(YESIL, OUTPUT);
  pinMode(KIRMIZI, OUTPUT);
  Serial.println("Sayac hazir");
}

void loop() {
  int simdi = digitalRead(SENSOR);
  if (onceki == HIGH && simdi == LOW) {
    sayac++;
    Serial.print("Ziyaretci: ");
    Serial.println(sayac);
    digitalWrite(YESIL, HIGH);
    delay(100);
    digitalWrite(YESIL, LOW);
    if (sayac >= KAPASITE) {
      Serial.println("DOLU");
    }
  }
  onceki = simdi;
  digitalWrite(KIRMIZI, sayac >= KAPASITE ? HIGH : LOW);
  delay(20);
}
`,
  night: `// Otomatik gece lambası: LDR 5V ile A0 arasında, 10 kΩ A0 ile GND arasında (ışık arttıkça A0 yükselir).
// Karanlık arttıkça 9. pindeki LED'in PWM parlaklığı artar; aydınlıkta söner.
const int LDR = A0;
const int LED = 9;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
}

void loop() {
  int isik = analogRead(LDR);
  int parlaklik = 0;
  if (isik < 800) {
    parlaklik = map(isik, 0, 800, 255, 0);
  }
  analogWrite(LED, parlaklik);
  Serial.print("Isik: ");
  Serial.print(isik);
  Serial.print("  Parlaklik: ");
  Serial.println(parlaklik);
  delay(250);
}
`,
  bell: `// Kapı zili: buton 2. pinde (INPUT_PULLUP), buzzer 8. pinde, LED 13. pinde.
// Basınca "ding-dong" çalar ve kaç kez çalındığını seri porta yazar.
const int BUTON = 2;
const int BUZZER = 8;
const int LED = 13;
int zil = 0;

void setup() {
  Serial.begin(9600);
  pinMode(BUTON, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  Serial.println("Zil hazir");
}

void loop() {
  if (digitalRead(BUTON) == LOW) {
    zil++;
    Serial.print("Ding-dong! Zil sayisi: ");
    Serial.println(zil);
    digitalWrite(LED, HIGH);
    tone(BUZZER, 784);
    delay(300);
    tone(BUZZER, 659);
    delay(400);
    noTone(BUZZER);
    digitalWrite(LED, LOW);
    while (digitalRead(BUTON) == LOW) {
      delay(10);
    }
  }
  delay(20);
}
`,
  tank: `// Su deposu seviye göstergesi: sensör S -> A0. Üç LED çubuk gibi dolar: yeşil (12) > 150, sarı (11) > 400,
// kırmızı (10) > 600; kırmızıda buzzer (8) taşma uyarısı verir.
const int SENSOR = A0;
const int YESIL = 12;
const int SARI = 11;
const int KIRMIZI = 10;
const int BUZZER = 8;

void setup() {
  Serial.begin(9600);
  pinMode(YESIL, OUTPUT);
  pinMode(SARI, OUTPUT);
  pinMode(KIRMIZI, OUTPUT);
  Serial.println("Depo izleniyor");
}

void loop() {
  int ham = analogRead(SENSOR);
  digitalWrite(YESIL, ham > 150 ? HIGH : LOW);
  digitalWrite(SARI, ham > 400 ? HIGH : LOW);
  digitalWrite(KIRMIZI, ham > 600 ? HIGH : LOW);
  Serial.print("Seviye: ");
  Serial.print(ham);
  if (ham > 600) {
    Serial.println("  DOLU - musluk kapat!");
    tone(BUZZER, 1500, 150);
  } else if (ham > 400) {
    Serial.println("  YARIM");
  } else if (ham > 150) {
    Serial.println("  DUSUK");
  } else {
    Serial.println("  BOS");
  }
  delay(300);
}
`,
};

/** Kart pini → 220 Ω → LED → GND */
function pinLed(ctx, pin, color, pos) {
  const { b, add, W } = ctx;
  const r = add('resistor', { resistance: 220 }, { x: pos.x, z: pos.z + 3.5 }, 1);
  const led = add('led', { color }, pos, 1);
  W(b, pin, r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return led;
}

function pinBuzzer(ctx, pin, pos) {
  const bz = ctx.add('buzzer', {}, pos);
  ctx.W(ctx.b, pin, bz, '+', 'orange');
  ctx.W(bz, '−', ctx.b, 'GND', 'black');
  return bz;
}

function doorAlarm() {
  const ctx = table('uno', CODE.door);
  const { b, add, W } = ctx;
  const reed = add('reed', { magnet: true }, { x: 4, z: 10 });
  W(b, '2', reed, '1', 'yellow');
  W(reed, '2', b, 'GND', 'black');
  pinLed(ctx, '13', 'red', { x: 4, z: -10 });
  pinBuzzer(ctx, '8', { x: 10, z: -9 });
  return ctx.c;
}

function visitorCounter() {
  const ctx = table('uno', CODE.counter);
  const { b, add, W } = ctx;
  const ir = add('irobstacle', {}, { x: 4, z: 10 });
  W(b, '5V', ir, 'VCC', 'red');
  W(ir, 'GND', b, 'GND', 'black');
  W(ir, 'OUT', b, '3', 'yellow');
  pinLed(ctx, '12', 'green', { x: 2, z: -10 });
  pinLed(ctx, '11', 'red', { x: 6, z: -10 });
  return ctx.c;
}

function nightLamp() {
  const ctx = table('uno', CODE.night);
  const { b, add, W } = ctx;
  const ldr = add('ldr', { lux: 5 }, { x: -2, z: 9 }, 1);
  const r = add('resistor', { resistance: 10000 }, { x: 2, z: 9 }, 1);
  W(b, '5V', ldr, 0, 'red');
  W(ldr, 1, b, 'A0', 'green');
  W(ldr, 1, r, 0, 'green');
  W(r, 1, b, 'GND', 'black');
  pinLed(ctx, '9', 'white', { x: 4, z: -10 });
  return ctx.c;
}

function doorBell() {
  const ctx = table('uno', CODE.bell);
  const { b, add, W } = ctx;
  const btn = add('button', {}, { x: 4, z: 10 });
  W(b, '2', btn, 0, 'yellow');
  W(btn, 1, b, 'GND', 'black');
  pinLed(ctx, '13', 'yellow', { x: 4, z: -10 });
  pinBuzzer(ctx, '8', { x: 10, z: -9 });
  return ctx.c;
}

function tankLevel() {
  const ctx = table('uno', CODE.tank);
  const { b, add, W } = ctx;
  const wl = add('waterlevel', { depth: 15 }, { x: 4, z: 10 });
  W(b, '5V', wl, '+', 'red');
  W(wl, '−', b, 'GND', 'black');
  W(wl, 'S', b, 'A0', 'green');
  pinLed(ctx, '12', 'green', { x: 0, z: -10 });
  pinLed(ctx, '11', 'yellow', { x: 3, z: -10 });
  pinLed(ctx, '10', 'red', { x: 6, z: -10 });
  pinBuzzer(ctx, '8', { x: 11, z: -9 });
  return ctx.c;
}

// ---------------------------------------------------------------- katalog

export const PROJECTS = [
  { group: 'Temel', name: 'Gerilim bölücü (voltmetreyle)', build: divider },
  { group: 'Temel', name: 'Merdiven otomatiği (iki komütatör)', build: stairSwitch },
  { group: 'Temel', name: 'Pilleri seri ve paralel bağlama', build: cellsSeriesParallel },
  { group: 'Temel', name: 'Sigorta ve kısa devre', build: fuseShort },
  { group: 'Temel', name: 'Kondansatörle yavaş sönen LED', build: capFadeLed },
  { group: 'Breadboard', name: 'Potansiyometreyle LED parlaklığı', build: bbPotLed },
  { group: 'Breadboard', name: 'Diyotun iletim yönü (iki LED)', build: bbDiodeDirection },
  { group: 'Breadboard', name: 'Butonlarla VE / VEYA', build: bbAndOr },
  { group: 'Breadboard', name: 'Transistörlü evirici (DEĞİL kapısı)', build: bbInverter },
  { group: 'Breadboard', name: 'DIP anahtarla RGB renk karıştırma', build: bbRgbDip },
  { group: 'Ölçüm', name: 'Pilin iç direncini ölç', build: batteryInternalR },
  { group: 'Ölçüm', name: 'LED akım–gerilim ölçümü', build: ledIV },
  { group: 'Ölçüm', name: 'AC gerilim: tepe, tepe-tepe ve RMS', build: acRms },
  { group: 'Ölçüm', name: 'Yarım dalga doğrultma (osiloskop)', build: halfWave },
  { group: 'Ölçüm', name: 'Multimetreyle eşdeğer direnç', build: ohmNetwork },
  { group: 'Mini projeler', name: 'Kapı açık uyarısı (reed + buzzer)', build: doorAlarm },
  { group: 'Mini projeler', name: 'Ziyaretçi sayacı (IR engel sensörü)', build: visitorCounter },
  { group: 'Mini projeler', name: 'Otomatik gece lambası (LDR + PWM)', build: nightLamp },
  { group: 'Mini projeler', name: 'Kapı zili (buton + melodi)', build: doorBell },
  { group: 'Mini projeler', name: 'Su deposu seviye göstergesi', build: tankLevel },
];

const M = (lvl, desc, lesson) => ({ lvl, desc, lesson });
export const META = {
  'Gerilim bölücü (voltmetreyle)': M(1, '9 V, 2,2 kΩ ve 1 kΩ ile bölünür: voltmetre 1 kΩ üzerinde 9 · 1 / 3,2 ≈ 2,8 V gösterir.', 'l2-bolucu'),
  'Merdiven otomatiği (iki komütatör)': M(1, 'İki çift yönlü anahtarla lamba hem alt hem üst kattan yakılıp söndürülür; anahtarlardan herhangi biri çevrilince lambanın durumu değişir.', 'l3-anahtar'),
  'Pilleri seri ve paralel bağlama': M(1, 'İki kalem pil seri bağlanınca ampule ≈ 3 V, paralel bağlanınca ≈ 1,5 V düşer; seri bağlı ampul daha parlak yanar.', 'l1-pil'),
  'Sigorta ve kısa devre': M(2, 'Ampul ~0,29 A çeker, 0,5 A sigorta sağlamdır. Butona basmak ampulü kısa devre eder: akım ~5,8 A’e çıkar ve sigorta atar.', 'l1-kisadevre'),
  'Kondansatörle yavaş sönen LED': M(2, 'Anahtar açılınca 2200 µF kondansatör LED’i 1 kΩ üzerinden besler; τ = R·C ≈ 2,2 s olduğundan LED birkaç saniyede yavaşça söner.', 'l3-kondansator'),
  'Potansiyometreyle LED parlaklığı': M(1, '10 kΩ potansiyometre ayarlı direnç olarak 330 Ω ile seri: düğmeyi çevirdikçe LED akımı ~0,7 mA ile ~20 mA arasında değişir.', 'l2-bolucu'),
  'Diyotun iletim yönü (iki LED)': M(1, 'İki aynı kolda diyotlardan biri doğru, biri ters takılı: yalnız iletim yönündeki kolun LED’i yanar.', 'l3-diyot'),
  'Butonlarla VE / VEYA': M(1, 'Seri iki buton VE kapısı gibi (ikisine birden basınca sarı LED), paralel iki buton VEYA kapısı gibi (herhangi birine basınca mavi LED) davranır.', 'l6-kapilar'),
  'Transistörlü evirici (DEĞİL kapısı)': M(2, 'Butona basılmazken transistör kesimde, LED yanar; basınca baz akımı transistörü doyuma sokar, kollektör ~0 V’a iner ve LED söner.', 'l4-transistor-anahtar'),
  'DIP anahtarla RGB renk karıştırma': M(1, 'DIP anahtarın üç kolu RGB LED’in kırmızı, yeşil ve mavi çiplerini ayrı ayrı açar; ikisini birden açınca sarı, camgöbeği, mor ya da beyaz elde edilir.', 'l3-led'),
  'Pilin iç direncini ölç': M(2, '9 V pil yüksüzken 9,0 V; 47 Ω yük bağlanınca ~8,7 V ve ~186 mA ölçülür. r = (9,0 − 8,72) / 0,186 ≈ 1,5 Ω.', 'l1-pil'),
  'LED akım–gerilim ölçümü': M(2, 'Potansiyometreyle akımı değiştir, ampermetre ve voltmetreyle kaydet: kırmızı LED’in akımı 1 mA’den 20 mA’e çıkarken gerilimi yalnızca birkaç yüz mV artar.', 'l3-led'),
  'AC gerilim: tepe, tepe-tepe ve RMS': M(2, '50 Hz, 5 V tepe sinüs: osiloskopta 10 V tepe-tepe görünür, multimetre (V∿) RMS değeri 5 / √2 ≈ 3,54 V okur.', 'l5-ac'),
  'Yarım dalga doğrultma (osiloskop)': M(2, '6 V tepe sinüs tek diyottan geçer: 1 kΩ yükte yalnız pozitif yarım dalgalar kalır, tepe değeri diyot düşümü ve jeneratörün 50 Ω iç direnci kadar azalır (~5,2 V).', 'l5-dogrultma'),
  'Multimetreyle eşdeğer direnç': M(1, 'Enerjisiz devrede Ω kademesi: 1 kΩ + (2,2 kΩ ∥ 2,2 kΩ) = 1 kΩ + 1,1 kΩ = 2,1 kΩ okunur.', 'l1-multimetre'),
  'Kapı açık uyarısı (reed + buzzer)': M(2, 'Kapıdaki mıknatıs uzaklaşınca reed anahtar açılır; kapı 2 saniyeden uzun açık kalırsa LED yanıp söner, buzzer öter ve seri porta uyarı yazılır.', 'l6-buton'),
  'Ziyaretçi sayacı (IR engel sensörü)': M(2, 'IR engel sensörünün önünden her geçiş düşen kenarla sayılır; sayaç 5’e ulaşınca kırmızı LED yanar ve “DOLU” yazılır.', 'l7-buton'),
  'Otomatik gece lambası (LDR + PWM)': M(2, 'LDR’li gerilim bölücü A0’dan okunur; ortam karardıkça map() ile LED’in PWM parlaklığı artar, aydınlıkta söner.', 'l7-sensor'),
  'Kapı zili (buton + melodi)': M(1, 'Butona basınca buzzer iki notalı “ding-dong” çalar (784 Hz ve 659 Hz), LED yanar ve zilin kaç kez çalındığı seri porta yazılır.', 'l6-buton'),
  'Su deposu seviye göstergesi': M(2, 'Su seviye sensörünün analog çıkışı üç LED’li çubuk göstergede gösterilir; depo dolunca kırmızı LED ve buzzer taşma uyarısı verir.', 'l6-adc'),
};

/** Proje adları ve açıklamalarının İngilizcesi (i18n-extra.js'e bağlı) */
const EN_PAIRS = [
  ['Gerilim bölücü (voltmetreyle)', 'Voltage divider (with voltmeter)', '9 V is divided by 2.2 kΩ and 1 kΩ: the voltmeter across the 1 kΩ reads 9 · 1 / 3.2 ≈ 2.8 V.'],
  ['Merdiven otomatiği (iki komütatör)', 'Staircase lighting (two-way switches)', 'Two SPDT switches let you turn the lamp on and off from both downstairs and upstairs; flipping either switch toggles the lamp.'],
  ['Pilleri seri ve paralel bağlama', 'Cells in series and in parallel', 'Two AA cells in series put ≈ 3 V across the bulb, in parallel ≈ 1.5 V; the bulb on the series pair glows brighter.'],
  ['Sigorta ve kısa devre', 'Fuse and short circuit', 'The bulb draws ~0.29 A, so the 0.5 A fuse holds. Pressing the button shorts the bulb: the current jumps to ~5.8 A and the fuse blows.'],
  ['Kondansatörle yavaş sönen LED', 'LED that fades out with a capacitor', 'When the switch opens, the 2200 µF capacitor keeps feeding the LED through 1 kΩ; with τ = R·C ≈ 2.2 s the LED fades out over a few seconds.'],
  ['Potansiyometreyle LED parlaklığı', 'LED brightness with a potentiometer', 'A 10 kΩ potentiometer used as a variable resistor in series with 330 Ω: turning the knob changes the LED current between ~0.7 mA and ~20 mA.'],
  ['Diyotun iletim yönü (iki LED)', 'Diode direction (two LEDs)', 'Two identical branches, one diode forward and one reversed: only the LED in the forward-biased branch lights.'],
  ['Butonlarla VE / VEYA', 'AND / OR with push buttons', 'Two buttons in series act like an AND gate (yellow LED only when both are pressed), two in parallel like an OR gate (blue LED when either is pressed).'],
  ['Transistörlü evirici (DEĞİL kapısı)', 'Transistor inverter (NOT gate)', 'With the button released the transistor is off and the LED is lit; pressing it drives the transistor into saturation, the collector drops to ~0 V and the LED goes out.'],
  ['DIP anahtarla RGB renk karıştırma', 'RGB colour mixing with a DIP switch', 'Three positions of the DIP switch turn the red, green and blue chips of the RGB LED on separately; combining them gives yellow, cyan, magenta or white.'],
  ['Pilin iç direncini ölç', 'Measure a battery’s internal resistance', 'The 9 V battery reads 9.0 V unloaded; with a 47 Ω load you measure ~8.7 V and ~186 mA. r = (9.0 − 8.72) / 0.186 ≈ 1.5 Ω.'],
  ['LED akım–gerilim ölçümü', 'LED current–voltage measurement', 'Vary the current with the potentiometer and record it with the ammeter and voltmeter: as the red LED current rises from 1 mA to 20 mA its voltage increases by only a few hundred mV.'],
  ['AC gerilim: tepe, tepe-tepe ve RMS', 'AC voltage: peak, peak-to-peak and RMS', '50 Hz sine with 5 V peak: the oscilloscope shows 10 V peak-to-peak, the multimeter (V~) reads the RMS value 5 / √2 ≈ 3.54 V.'],
  ['Yarım dalga doğrultma (osiloskop)', 'Half-wave rectification (oscilloscope)', 'A 6 V peak sine passes through one diode: only the positive half-cycles remain across the 1 kΩ load, with the peak reduced by the diode drop and the generator’s 50 Ω output resistance (~5.2 V).'],
  ['Multimetreyle eşdeğer direnç', 'Equivalent resistance with a multimeter', 'Ω range on an unpowered circuit: 1 kΩ + (2.2 kΩ ∥ 2.2 kΩ) = 1 kΩ + 1.1 kΩ = 2.1 kΩ.'],
  ['Kapı açık uyarısı (reed + buzzer)', 'Door-open alert (reed + buzzer)', 'When the magnet on the door moves away the reed switch opens; if the door stays open longer than 2 seconds the LED flashes, the buzzer beeps and a warning is printed on the serial port.'],
  ['Ziyaretçi sayacı (IR engel sensörü)', 'Visitor counter (IR obstacle sensor)', 'Every pass in front of the IR obstacle sensor is counted on the falling edge; when the count reaches 5 the red LED lights and “DOLU” (full) is printed.'],
  ['Otomatik gece lambası (LDR + PWM)', 'Automatic night light (LDR + PWM)', 'An LDR voltage divider is read on A0; as it gets darker map() raises the LED’s PWM brightness, and in daylight it turns off.'],
  ['Kapı zili (buton + melodi)', 'Doorbell (button + melody)', 'Pressing the button plays a two-note “ding-dong” on the buzzer (784 Hz and 659 Hz), lights the LED and prints how many times the bell has rung.'],
  ['Su deposu seviye göstergesi', 'Water tank level indicator', 'The analog output of the water level sensor is shown on a three-LED bar; when the tank is full the red LED and the buzzer give an overflow warning.'],
];
export const EN = {};
for (const [tr, en, desc] of EN_PAIRS) {
  EN[tr] = en;
  EN[META[tr].desc] = desc;
}
