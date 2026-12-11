// Proje partisi p7a: projesi olmayan dersler (1.4, 2.1, 2.6, 3.1, 3.5, 5.2, 6.11, 7.1, 7.2, 7.11,
// 11.1–11.5, 13.1, 13.6) için o dersin konusunu gerçek bir uygulamada kullanan projeler.
// Masa devreleri presets-extra.js'teki table() ile, kartlar l13.js / solder/bench.js'teki protoBench ile kurulur.
// Açıklamalardaki sayılar aşağıdaki sabitlerden kodla hesaplanır; tests/presets-p7a.test.js bunları simülasyonla karşılaştırır.
import { powered } from './presets.js';
import { table } from './presets-extra.js';
import { protoBench } from './solder/bench.js';

/** Ondalık virgüllü sayı */
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
const fe = (v, d = 1) => v.toFixed(d);

/** Simülatördeki tipik LED ileri gerilimleri (~10 mA'de; testler ±%10 ile doğrular) */
export const VF = { red: 1.9, white: 3.1, blue: 2.95, schottky: 0.3 };

// ================================================================ 1.4 Direnç ve renk kodu

/** 9 V'tan üç kol: renk kodu okunmuş üç direnç (470 Ω, 1 kΩ, 4,7 kΩ), her kolda ampermetre ve kırmızı LED */
export const COLOR3 = { V: 9, R: [470, 1000, 4700] };
COLOR3.I = COLOR3.R.map((r) => ((COLOR3.V - VF.red) / r) * 1000); // mA
function colorCodeLeds() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: COLOR3.V }, { x: -12, z: 0 }, 1);
  COLOR3.R.forEach((r, i) => {
    const x = -5 + i * 7;
    const am = add('ammeter', {}, { x, z: -6 });
    const res = add('resistor', { resistance: r }, { x: x + 2, z: 0 }, 1);
    const led = add('led', { color: 'red' }, { x: x + 2, z: 5 }, 1);
    W(bat, '+', am, '+', 'red');
    W(am, '−', res, '1', 'red');
    W(res, '2', led, 'Anot', 'orange');
    W(led, 'Katot', bat, '−', 'black');
  });
  return c;
}

// ================================================================ 2.1 Ohm yasası

/** Etiketi okunmayan direnci V ve I ölçüp bul: R = V / I */
export const OHM = { V: 6, R: 470 };
OHM.I = (OHM.V / OHM.R) * 1000;
function ohmUnknown() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: OHM.V, internalR: 0.01 }, { x: -10, z: 0 }, 1);
  const sw = add('switch', { closed: true }, { x: -5, z: -5 });
  const am = add('ammeter', {}, { x: 1, z: -5 });
  const rx = add('resistor', { resistance: OHM.R, ratedPower: 0.5 }, { x: 6, z: 0 }, 1);
  rx.label = 'Rx';
  const vm = add('voltmeter', {}, { x: 11, z: 0 });
  W(ps, '+', sw, '1', 'red');
  W(sw, '2', am, '+', 'red');
  W(am, '−', rx, '1', 'red');
  W(rx, '2', ps, '−', 'black');
  W(vm, '+', rx, '1', 'red');
  W(vm, '−', rx, '2', 'black');
  return c;
}

// ================================================================ 2.6 Güç ve ısınma

/** 12 V'tan 47 Ω, 5 W güç direnci ısıtıcı: P = V²/R ≈ 3,1 W, anma gücünün %61'i */
export const HEAT = { V: 12, R: 47, rated: 5 };
HEAT.P = (HEAT.V * HEAT.V) / HEAT.R;
HEAT.I = HEAT.V / HEAT.R;
function powerHeater() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: HEAT.V, internalR: 0.01 }, { x: -10, z: 0 }, 1);
  const sw = add('switch', { closed: true }, { x: -5, z: -5 });
  const am = add('ammeter', {}, { x: 1, z: -5 });
  const r = add('resistor', { resistance: HEAT.R, ratedPower: HEAT.rated, kind: 'wire' }, { x: 6, z: 0 }, 1);
  r.label = 'Isıtıcı';
  const vm = add('voltmeter', {}, { x: 11, z: 0 });
  W(ps, '+', sw, '1', 'red');
  W(sw, '2', am, '+', 'red');
  W(am, '−', r, '1', 'red');
  W(r, '2', ps, '−', 'black');
  W(vm, '+', r, '1', 'red');
  W(vm, '−', r, '2', 'black');
  return c;
}

// ================================================================ 3.1 Breadboard

/** Üst ve alt yarıda ikişer LED: üst raylar pilden, alt raylar sağdaki köprülerle beslenir; her LED kendi sütununda */
function bbFourLeds() {
  const B = powered(9, 'half', '9v');
  // üst yarı (a–e): + ray → 470 Ω → LED → − ray
  for (const [col, color] of [
    [3, 'red'],
    [10, 'yellow'],
  ]) {
    B.wire(B.rail('top+', col), `a${col}`, 'red');
    B.put('resistor', { resistance: 470 }, `c${col}`, `c${col + 4}`);
    B.put('led', { color }, `b${col + 4}`, `b${col + 6}`);
    B.wire(`a${col + 6}`, B.rail('top-', col + 6), 'black');
  }
  // alt yarı (f–j): alt raylar yalnız sağ uçtaki köprü kablolarıyla beslenir
  for (const [col, color] of [
    [3, 'green'],
    [10, 'blue'],
  ]) {
    B.wire(`j${col}`, B.rail('bot+', col), 'red');
    B.put('resistor', { resistance: 470 }, `h${col}`, `h${col + 4}`);
    B.put('led', { color }, `i${col + 4}`, `i${col + 6}`);
    B.wire(`j${col + 6}`, B.rail('bot-', col + 6), 'black');
  }
  return B.c;
}

// ================================================================ 3.5 Bobin

/** Anahtar kapalıyken bobinde enerji birikir; açılınca akım ters bağlı LED kolu üzerinden döner ve LED kısa süre çakar */
export const KICK = { V: 5, R: 220, L: 10, RL: 1, Rled: 100 };
KICK.I0 = (KICK.V / (KICK.R + KICK.RL)) * 1000; // mA
KICK.E = 0.5 * KICK.L * (KICK.I0 / 1000) ** 2 * 1000; // mJ
KICK.tau = KICK.L / (KICK.Rled + KICK.RL);
// L·di/dt = −(V_F + i·R) → akım sıfıra t = τ·ln(1 + I0·R / V_F) sürede iner (V_F ≈ 1,8 V)
KICK.t = KICK.tau * Math.log(1 + ((KICK.I0 / 1000) * (KICK.Rled + KICK.RL)) / 1.8) * 1000; // ms
function inductorKick() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: KICK.V, internalR: 0.01 }, { x: -12, z: 0 }, 1);
  const sw = add('switch', { closed: true }, { x: -7, z: -5 });
  const r = add('resistor', { resistance: KICK.R }, { x: -1, z: -5 });
  const am = add('ammeter', {}, { x: 4, z: -5 });
  const ind = add('inductor', { inductance: KICK.L * 1000, resistance: KICK.RL }, { x: 8, z: 0 }, 1);
  const rl = add('resistor', { resistance: KICK.Rled }, { x: 13, z: -2 }, 1);
  const led = add('led', { color: 'red' }, { x: 13, z: 4 }, 1);
  W(ps, '+', sw, '1', 'red');
  W(sw, '2', r, '1', 'red');
  W(r, '2', am, '+', 'red');
  W(am, '−', ind, '1', 'yellow');
  W(ind, '2', ps, '−', 'black');
  // LED kolu bobine ters paralel: normalde tıkamada, anahtar açılınca bobin akımını taşır
  W(ind, '2', rl, '1', 'orange');
  W(rl, '2', led, 'Anot', 'orange');
  W(led, 'Katot', ind, '1', 'yellow');
  return c;
}

// ================================================================ 5.2 Osiloskop

/** 555 astable çıkışı osiloskopta: periyodu ekrandan oku, f = 1,44 / ((R1 + 2·R2)·C) ile karşılaştır */
export const OSC555 = { R1: 1000, R2: 10000, C: 1 };
OSC555.f = 1.44 / ((OSC555.R1 + 2 * OSC555.R2) * OSC555.C * 1e-6);
OSC555.T = 1000 / OSC555.f; // ms
OSC555.duty = (OSC555.R1 + OSC555.R2) / (OSC555.R1 + 2 * OSC555.R2);
function scope555() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: 9 }, { x: -13, z: 0 }, 1);
  const u = add('ne555', {}, { x: -3, z: 0 });
  const r1 = add('resistor', { resistance: OSC555.R1 }, { x: -6, z: -7 });
  const r2 = add('resistor', { resistance: OSC555.R2 }, { x: 2, z: -7 });
  const cap = add('electrolytic', { capacitance: OSC555.C, ratedVoltage: 16 }, { x: -8, z: 6 }, 1);
  const rl = add('resistor', { resistance: 1000 }, { x: 5, z: 3 }, 1);
  const sc = add('scope', { timeDiv: 0.005, vDiv1: 2, vDiv2: 2 }, { x: 12, z: 0 });
  W(bat, '+', u, 'VCC', 'red');
  W(bat, '+', u, 'RESET', 'red');
  W(bat, '−', u, 'GND', 'black');
  W(bat, '+', r1, '1', 'red');
  W(r1, '2', u, 'DIS', 'orange');
  W(u, 'DIS', r2, '1', 'orange');
  W(r2, '2', u, 'THR', 'yellow');
  W(u, 'THR', u, 'TRIG', 'yellow');
  W(u, 'TRIG', cap, '+', 'yellow');
  W(cap, '−', bat, '−', 'black');
  W(u, 'OUT', rl, '1', 'green');
  W(rl, '2', bat, '−', 'black');
  W(sc, 'CH1', u, 'OUT', 'green');
  W(sc, 'CH2', cap, '+', 'yellow');
  W(sc, 'GND', bat, '−', 'black');
  return c;
}

// ================================================================ 6.11, 7.1, 7.2, 7.11, 11.4 — Arduino

const CODE = {
  avgVolt: `// Ortalamalı voltmetre: pot A0'da. 8 okumanın ortalaması alınır ve volta çevrilir.
// Hata ayıklama alıştırması: "toplam += ham;" satırının numarasına tıklayıp kesme noktası koy.
// Program durunca Değişkenler tablosunda i, ham ve toplam'ı izle; Adım (F10) ile döngüyü satır satır yürüt.
const int POT = A0;
const int LED = 9;
const int N = 8;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
  Serial.println("Voltmetre hazir");
}

void loop() {
  long toplam = 0;
  for (int i = 0; i < N; i++) {
    int ham = analogRead(POT);
    toplam += ham;
    delay(5);
  }
  int ortalama = toplam / N;
  float volt = ortalama * 5.0 / 1023.0;
  analogWrite(LED, ortalama / 4);
  Serial.print("Ortalama: ");
  Serial.print(ortalama);
  Serial.print("  Gerilim: ");
  Serial.print(volt, 2);
  Serial.println(" V");
  delay(250);
}
`,
  uptime: `// Çalışma süresi sayacı: her türün bir görevi var.
// millis() unsigned long döndürür: int'e (en çok 32767) koysaydık 33 saniyede taşardı.
unsigned long baslangic = 0;   // açılış anı (ms)
int tur = 0;                   // loop kaç kez döndü
bool ledDurum = false;         // LED açık mı
char ayrac = ':';              // tek karakter
float saat = 0.0;              // geçen süre, saat cinsinden (ondalıklı)

void yazIkiHane(int sayi) {
  if (sayi < 10) Serial.print("0");
  Serial.print(sayi);
}

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  baslangic = millis();
}

void loop() {
  unsigned long gecen = (millis() - baslangic) / 1000;   // saniye
  int sa = gecen / 3600;          // tam sayı bölmesi: küsurat atılır
  int dk = (gecen / 60) % 60;
  int sn = gecen % 60;
  saat = gecen / 3600.0;          // 3600.0 yazınca bölme ondalıklı olur
  ledDurum = !ledDurum;
  digitalWrite(13, ledDurum);
  tur++;
  Serial.print("Sure ");
  yazIkiHane(sa);
  Serial.print(ayrac);
  yazIkiHane(dk);
  Serial.print(ayrac);
  yazIkiHane(sn);
  Serial.print("  Tur: ");
  Serial.print(tur);
  Serial.print("  Saat: ");
  Serial.println(saat, 4);
  delay(500);
}
`,
  battery: `// Pil test cihazı: pil gerilimi 10 kΩ + 10 kΩ bölücüyle yarıya indirilip A0'dan okunur.
// if / else if zinciri: 8,0 V ve üstü İYİ (yeşil), 7,0 V ve üstü ZAYIF (sarı), altı BİTMİŞ (kırmızı).
const int YESIL = 12;
const int SARI = 11;
const int KIRMIZI = 10;

void setup() {
  Serial.begin(9600);
  pinMode(YESIL, OUTPUT);
  pinMode(SARI, OUTPUT);
  pinMode(KIRMIZI, OUTPUT);
}

void loop() {
  float v = analogRead(A0) * 5.0 / 1023.0 * 2.0;
  digitalWrite(YESIL, LOW);
  digitalWrite(SARI, LOW);
  digitalWrite(KIRMIZI, LOW);
  Serial.print("Pil: ");
  Serial.print(v, 2);
  if (v < 1.0) {
    Serial.println(" V  PIL YOK");
  } else if (v >= 8.0) {
    digitalWrite(YESIL, HIGH);
    Serial.println(" V  IYI");
  } else if (v >= 7.0) {
    digitalWrite(SARI, HIGH);
    Serial.println(" V  ZAYIF");
  } else {
    digitalWrite(KIRMIZI, HIGH);
    Serial.println(" V  BITMIS");
  }
  delay(300);
}
`,
  aquarium: `// Histerezisli akvaryum ısıtıcısı: LM35 A0'da (10 mV/°C), röle modülü 7. pinde (LOW = çeker).
// 24 °C'nin altında ısıtıcı açılır, 26 °C'nin üstünde kapanır; arada son durum korunur.
const float ALT = 24.0;
const float UST = 26.0;
const int ROLE = 7;
bool isitici = false;

void setup() {
  Serial.begin(9600);
  pinMode(ROLE, OUTPUT);
  digitalWrite(ROLE, HIGH);   // başlangıçta röle bırakık
}

void loop() {
  float sicaklik = analogRead(A0) * 500.0 / 1023.0;
  if (sicaklik < ALT) {
    isitici = true;
  } else if (sicaklik > UST) {
    isitici = false;
  }
  digitalWrite(ROLE, isitici ? LOW : HIGH);
  Serial.print("Su: ");
  Serial.print(sicaklik, 1);
  Serial.print(" C  Isitici: ");
  Serial.println(isitici ? "ACIK" : "KAPALI");
  delay(250);
}
`,
  button: `// Güvenilir buton girişi: buton 2 ile GND arasında, 10 kΩ dış pull-up 5 V'a, 100 nF kondansatör 2 ile GND arasında.
// Pin INPUT: yüzen giriş yok, çünkü pull-up direnci pini 5 V'ta tutar. RC (τ = 1 ms) ve 30 ms yazılım
// beklemesi kontak sıçramasını süzer; her basış bir kez sayılır ve LED'in durumunu değiştirir.
const int BUTON = 2;
const int LED = 13;
int sayac = 0;
bool led = false;
int onceki = HIGH;

void setup() {
  Serial.begin(9600);
  pinMode(BUTON, INPUT);
  pinMode(LED, OUTPUT);
  Serial.println("BOS");
}

void loop() {
  int simdi = digitalRead(BUTON);
  if (onceki == HIGH && simdi == LOW) {
    delay(30);
    if (digitalRead(BUTON) == LOW) {
      sayac++;
      led = !led;
      digitalWrite(LED, led);
      Serial.print("BASILDI: ");
      Serial.println(sayac);
    }
  }
  onceki = simdi;
  delay(10);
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

function avgVoltmeter() {
  const ctx = table('uno', CODE.avgVolt);
  const { b, add, W } = ctx;
  const pot = add('potentiometer', { resistance: 10000, position: 50 }, { x: 4, z: 10 });
  W(pot, '1', b, 'GND', 'black');
  W(pot, 'Orta', b, 'A0', 'green');
  W(b, '5V', pot, '3', 'red');
  pinLed(ctx, '9', 'yellow', { x: 4, z: -10 });
  return ctx.c;
}

function uptimeCounter() {
  const ctx = table('uno', CODE.uptime);
  pinLed(ctx, '13', 'green', { x: 4, z: -10 });
  return ctx.c;
}

export const BATT = { R1: 10000, R2: 10000, good: 8, weak: 7 };
function batteryTester() {
  const ctx = table('uno', CODE.battery);
  const { b, add, W } = ctx;
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -4, z: 11 }, 1);
  const r1 = add('resistor', { resistance: BATT.R1 }, { x: 2, z: 9 }, 1);
  const r2 = add('resistor', { resistance: BATT.R2 }, { x: 6, z: 9 }, 1);
  W(bat, '+', r1, '1', 'red');
  W(r1, '2', r2, '1', 'green');
  W(r2, '2', bat, '−', 'black');
  W(r1, '2', b, 'A0', 'green');
  W(bat, '−', b, 'GND', 'black');
  pinLed(ctx, '12', 'green', { x: 0, z: -10 });
  pinLed(ctx, '11', 'yellow', { x: 4, z: -10 });
  pinLed(ctx, '10', 'red', { x: 8, z: -10 });
  return ctx.c;
}

export const AQUA = { lo: 24, hi: 26, lampR: 28.8, V: 12 };
AQUA.P = (AQUA.V * AQUA.V) / AQUA.lampR;
function aquariumHeater() {
  const { c, b, add, W } = table('uno', CODE.aquarium);
  const s = add('lm35', { temperature: 22 }, { x: 10, z: 9 });
  W(b, '5V', s, '+Vs', 'red');
  W(s, 'GND', b, 'GND', 'black');
  W(s, 'Vout', b, 'A0', 'green');
  const rl = add('relaymod', { trigger: 'low' }, { x: 4, z: -11 });
  W(b, '7', rl, 'IN', 'yellow');
  W(b, '5V', rl, 'VCC', 'red');
  W(b, 'GND', rl, 'GND', 'black');
  const ps = add('dcsupply', { voltage: AQUA.V }, { x: 13, z: -8 });
  const heater = add('lamp', { resistance: AQUA.lampR, ratedPower: 6 }, { x: 13, z: -14 });
  heater.label = 'Isıtıcı';
  W(ps, '+', rl, 'COM', 'red');
  W(rl, 'NO', heater, '1', 'red');
  W(heater, '2', ps, '−', 'black');
  return c;
}

export const DEBOUNCE = { R: 10000, C: 0.1 };
DEBOUNCE.tau = DEBOUNCE.R * DEBOUNCE.C * 1e-6 * 1000; // ms
function reliableButton() {
  const ctx = table('uno', CODE.button);
  const { b, add, W } = ctx;
  const btn = add('button', {}, { x: 4, z: 11 });
  const rp = add('resistor', { resistance: DEBOUNCE.R }, { x: 8, z: 8 }, 1);
  const cap = add('capacitor', { capacitance: DEBOUNCE.C }, { x: 12, z: 8 }, 1);
  W(b, '2', btn, '1', 'yellow');
  W(btn, '2', b, 'GND', 'black');
  W(b, '5V', rp, '1', 'red');
  W(rp, '2', b, '2', 'yellow');
  W(cap, '1', b, '2', 'yellow');
  W(cap, '2', b, 'GND', 'black');
  pinLed(ctx, '13', 'red', { x: 4, z: -10 });
  return ctx.c;
}

// ================================================================ 11.1 Tasarım süreci

/** Gereksinim: 3 × AA (4,5 V), üç beyaz LED, LED başına 15 mA, 2000 mAh pille ≥ 40 saat */
export const TORCH = { V: 4.5, If: 15, n: 3, cap: 2000 };
TORCH.Rcalc = (TORCH.V - VF.white) / (TORCH.If / 1000); // ≈ 93 Ω
TORCH.R = 100; // E12'de bir üst standart değer
TORCH.I = TORCH.n * ((TORCH.V - VF.white) / TORCH.R) * 1000; // mA
TORCH.h = TORCH.cap / TORCH.I;
function torchPrototype() {
  const { c, add, W } = table();
  const bat = add('battery', { voltage: TORCH.V, internalR: 0.45 }, { x: -13, z: 0 }, 1);
  const sw = add('switch', { closed: true }, { x: -8, z: -6 });
  const am = add('ammeter', {}, { x: -3, z: -6 });
  for (let i = 0; i < TORCH.n; i++) {
    const x = 2 + i * 5;
    const r = add('resistor', { resistance: TORCH.R }, { x, z: -1 }, 1);
    const led = add('led', { color: 'white' }, { x, z: 4 }, 1);
    W(am, '−', r, '1', 'red');
    W(r, '2', led, 'Anot', 'orange');
    W(led, 'Katot', bat, '−', 'black');
  }
  W(bat, '+', sw, '1', 'red');
  W(sw, '2', am, '+', 'red');
  add('note', { text: `Gereksinim: 3 beyaz LED, LED başına ~${TORCH.If} mA, 2000 mAh pille ≥ 40 saat`, color: 'yellow' }, { x: 4, z: 10 });
  return c;
}

// ================================================================ 11.2 Datasheet

/** Röle bobini 70 Ω (5 V'ta ~71 mA): BC547 (I_C maks 100 mA) yeter, 1N4148 (200 mA) serbest geçiş diyotu */
export const RELAYDRV = { V: 5, coil: 70, Rb: 4700, IcMax: 100 };
RELAYDRV.Ic = (RELAYDRV.V / RELAYDRV.coil) * 1000;
RELAYDRV.Ib = ((RELAYDRV.V - 0.7) / RELAYDRV.Rb) * 1000;
function relayDriver() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: RELAYDRV.V, internalR: 0.01 }, { x: -13, z: 0 }, 1);
  const sw = add('switch', { closed: false }, { x: -8, z: 6 });
  const rb = add('resistor', { resistance: RELAYDRV.Rb }, { x: -3, z: 6 });
  const q = add('npn', { model: 'BC547' }, { x: 2, z: 4 });
  const am = add('ammeter', {}, { x: 2, z: -3 }, 1);
  const k = add('relay', {}, { x: 7, z: -6 });
  const d = add('diode', { model: '1N4148' }, { x: 3, z: -10 });
  const lamp = add('lamp', { resistance: 30, ratedPower: 1 }, { x: 13, z: -2 }, 1);
  W(ps, '+', sw, '1', 'red');
  W(sw, '2', rb, '1', 'yellow');
  W(rb, '2', q, 'B', 'yellow');
  W(q, 'E', ps, '−', 'black');
  W(ps, '+', k, 'Bobin+', 'red');
  W(k, 'Bobin−', am, '+', 'orange');
  W(am, '−', q, 'C', 'orange');
  // serbest geçiş diyotu bobine ters paralel
  W(d, 'Katot', k, 'Bobin+', 'red');
  W(d, 'Anot', k, 'Bobin−', 'orange');
  W(ps, '+', k, 'COM', 'red');
  W(k, 'NO', lamp, '1', 'red');
  W(lamp, '2', ps, '−', 'black');
  return c;
}

// ================================================================ 11.3 Güç bütçesi

/** 12 V adaptör → ampermetre → fan (anahtarlı), iki gösterge LED'i ve 7805'li 5 V "MCU" hattı */
export const BUDGET = { V: 12, ledR: 1000, mcuR: 100, cap: 2000 };
function powerBudget() {
  const { c, add, W } = table();
  const jack = add('barreljack', { voltage: BUDGET.V, internalR: 0.3 }, { x: -14, z: 0 }, 1);
  const am = add('ammeter', {}, { x: -9, z: -7 });
  const swf = add('switch', { closed: true }, { x: -3, z: -10 });
  const fan = add('fan', {}, { x: 3, z: -11 });
  W(jack, '+', am, '+', 'red');
  W(am, '−', swf, '1', 'red');
  W(swf, '2', fan, '+', 'red');
  W(fan, '−', jack, '−', 'black');
  for (const [i, color] of [
    [0, 'green'],
    [1, 'red'],
  ]) {
    const x = -4 + i * 4;
    const r = add('resistor', { resistance: BUDGET.ledR }, { x, z: -3 }, 1);
    const led = add('led', { color }, { x, z: 2 }, 1);
    W(am, '−', r, '1', 'red');
    W(r, '2', led, 'Anot', 'orange');
    W(led, 'Katot', jack, '−', 'black');
  }
  const reg = add('lm7805', {}, { x: 7, z: -4 });
  const mcu = add('resistor', { resistance: BUDGET.mcuR, ratedPower: 1 }, { x: 13, z: 0 }, 1);
  mcu.label = 'MCU';
  W(am, '−', reg, 'GİRİŞ', 'red');
  W(reg, 'GND', jack, '−', 'black');
  W(reg, 'ÇIKIŞ', mcu, '1', 'orange');
  W(mcu, '2', jack, '−', 'black');
  add('note', { text: 'Bütçe: fan + 2 LED + 5 V hat (MCU 50 mA). Fanı kapatıp toplam akımın düşüşünü ölç.', color: 'yellow' }, { x: 2, z: 9 });
  return c;
}

// ================================================================ 11.5 Prototipten ürüne

/** Ürün gibi gösterge modülü: USB-C giriş, 0,5 A resetlenebilir sigorta, rocker anahtar, ters polarite diyotu, LED */
export const USBIND = { V: 5, R: 150 };
USBIND.I = ((USBIND.V - VF.schottky - VF.blue) / USBIND.R) * 1000;
function usbIndicator() {
  const { c, add, W } = table();
  const usb = add('usbc', {}, { x: -12, z: 0 }, 1);
  const pf = add('polyfuse', {}, { x: -7, z: -5 });
  const sw = add('rocker', { closed: true }, { x: -2, z: -5 });
  const d = add('schottky', {}, { x: 3, z: -5 });
  const r = add('resistor', { resistance: USBIND.R }, { x: 8, z: -1 }, 1);
  const led = add('led', { color: 'blue' }, { x: 8, z: 5 }, 1);
  W(usb, 'VBUS', pf, '1', 'red');
  W(pf, '2', sw, '1', 'red');
  W(sw, '2', d, 'Anot', 'red');
  W(d, 'Katot', r, '1', 'red');
  W(r, '2', led, 'Anot', 'orange');
  W(led, 'Katot', usb, 'GND', 'black');
  return c;
}

// ================================================================ 13.1 Havya ve güvenlik — duman emici

/** Şeritli pertinaksta lehim dumanı emici: 12 V → anahtar → fan, paralelinde 1 kΩ + yeşil "çalışıyor" LED'i.
 *  Satırlar: B (+12 V) · F (anahtarlı +) · H (−) · J (LED anodu). Fan kart dışında, F ve H şeritlerine kabloyla. */
export const FUME = { V: 12, R: 1000 };
export function fumeBoard() {
  const b = protoBench('stripboard', { size: '20x14' });
  const bat = b.c.addComponent('dcsupply', { voltage: FUME.V, internalR: 0.05 }, { x: -9, z: 0 }, 1);
  b.put('switch', { closed: true }, 'B6', 'F6');
  b.put('resistor', { resistance: FUME.R }, 'F10', 'J10');
  b.put('led', { color: 'green' }, 'J13', 'H13');
  b.wire({ id: bat.id, t: 0 }, 'B1', 'red');
  b.wire({ id: bat.id, t: 1 }, 'H1', 'black');
  const fan = b.c.addComponent('fan', {}, { x: 9, z: 0 });
  b.wire({ id: fan.id, t: 0 }, 'F18', 'red');
  b.wire({ id: fan.id, t: 1 }, 'H18', 'black');
  return b;
}

// ================================================================ 13.6 Kendi PCB'ni tasarla

/** PCB'ye dökülecek alacakaranlık anahtarı: LDR – 47 kΩ bölücü BC547'nin bazını sürer, karanlıkta LED yanar */
function pcbDusk() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -12, z: 0 }, 1);
  const rt = add('resistor', { resistance: 47000 }, { x: -5, z: -5 }, 1);
  const ldr = add('ldr', { lux: 300 }, { x: -5, z: 5 }, 1);
  const q = add('npn', { model: 'BC547' }, { x: 2, z: 0 });
  const rl = add('resistor', { resistance: 470 }, { x: 7, z: -7 }, 1);
  const led = add('led', { color: 'yellow' }, { x: 7, z: -2 }, 1);
  W(bat, '+', rt, '1', 'red');
  W(rt, '2', ldr, '1', 'yellow');
  W(ldr, '2', bat, '−', 'black');
  W(rt, '2', q, 'B', 'yellow');
  W(q, 'E', bat, '−', 'black');
  W(bat, '+', rl, '1', 'red');
  W(rl, '2', led, 'Anot', 'orange');
  W(led, 'Katot', q, 'C', 'orange');
  return c;
}

// ---------------------------------------------------------------- katalog

export const PROJECTS = [
  { group: 'Temel', name: 'Renk kodlu dirençlerle üç parlaklıkta LED', build: colorCodeLeds },
  { group: 'Ölçüm', name: 'Ohm yasasıyla etiketsiz direnci bulma', build: ohmUnknown },
  { group: 'Temel', name: 'Güç direnciyle 12 V ısıtıcı (P = V²/R)', build: powerHeater },
  { group: 'Breadboard', name: 'Breadboard’da dört LED: üst ve alt yarıyı besleme', build: bbFourLeds },
  { group: 'Analog devreler', name: 'Bobinin geri tepmesi: anahtar açılınca çakan LED', build: inductorKick },
  { group: 'Ölçüm', name: '555 frekansını osiloskopla ölçme', build: scope555 },
  { group: 'Arduino', name: 'Ortalamalı voltmetre (hata ayıklayıcıyla izle)', build: avgVoltmeter },
  { group: 'Arduino', name: 'Çalışma süresi sayacı (değişken türleri)', build: uptimeCounter },
  { group: 'Arduino', name: 'Pil test cihazı: if / else if ile üç LED', build: batteryTester },
  { group: 'Arduino oyun ve otomasyon', name: 'Histerezisli akvaryum ısıtıcısı (LM35 + röle)', build: aquariumHeater },
  { group: 'Temel', name: 'Gereksinimden prototipe: üç LED’li el feneri', build: torchPrototype },
  { group: 'Analog devreler', name: 'Datasheet’e göre röle sürücü (BC547 + 1N4148)', build: relayDriver },
  { group: 'Güç elektroniği', name: 'Güç bütçesi: 12 V adaptörde fan, LED’ler ve 5 V hat', build: powerBudget },
  { group: 'Arduino', name: 'Güvenilir buton: dış pull-up ve RC debounce', build: reliableButton },
  { group: 'Yeni parçalarla', name: 'Ürünleşmiş USB-C gösterge modülü', build: usbIndicator },
  { group: 'Lehim atölyesi', name: 'Lehim dumanı emici kartı (şeritli pertinaks)', build: () => fumeBoard().c },
  { group: 'Lehim atölyesi', name: 'PCB’ye hazır alacakaranlık anahtarı', build: pcbDusk },
];

// ---------------------------------------------------------------- açıklamalar (TR + EN)

const ma = (v) => fmt(v, 1);
const D = [
  [
    'Renk kodlu dirençlerle üç parlaklıkta LED',
    1,
    `Sarı–mor–kahverengi (470 Ω), kahverengi–siyah–kırmızı (1 kΩ) ve sarı–mor–kırmızı (4,7 kΩ) dirençler üç kırmızı LED’i 9 V’tan besler: akımlar ≈ ${ma(COLOR3.I[0])}, ${ma(COLOR3.I[1])} ve ${ma(COLOR3.I[2])} mA, parlaklık farkı gözle görülür.`,
    'l1-direnc',
    'Three brightness levels with colour-coded resistors',
    `Yellow–violet–brown (470 Ω), brown–black–red (1 kΩ) and yellow–violet–red (4.7 kΩ) resistors feed three red LEDs from 9 V: the currents are ≈ ${fe(COLOR3.I[0])}, ${fe(COLOR3.I[1])} and ${fe(COLOR3.I[2])} mA, and the brightness difference is visible.`,
  ],
  [
    'Ohm yasasıyla etiketsiz direnci bulma',
    1,
    `Etiketi silinmiş Rx’e ${OHM.V} V uygulanır; voltmetre ${OHM.V} V, ampermetre ≈ ${ma(OHM.I)} mA gösterir: R = V / I = ${OHM.R} Ω. Kaynağı değiştirince akım aynı oranda değişir, oran sabit kalır.`,
    'l2-ohm',
    'Find an unlabelled resistor with Ohm’s law',
    `${OHM.V} V is applied to Rx whose label has rubbed off; the voltmeter reads ${OHM.V} V and the ammeter ≈ ${fe(OHM.I)} mA: R = V / I = ${OHM.R} Ω. Changing the supply changes the current in proportion, the ratio stays constant.`,
  ],
  [
    'Güç direnciyle 12 V ısıtıcı (P = V²/R)',
    2,
    `${HEAT.V} V’a bağlı ${HEAT.R} Ω tel sargılı direnç ısıtıcıdır: I ≈ ${fmt(HEAT.I * 1000, 0)} mA, P = V²/R ≈ ${fmt(HEAT.P, 2)} W. ${HEAT.rated} W’lık direnç anma gücünün %${Math.round((HEAT.P / HEAT.rated) * 100)}’inde güvenle çalışır; ¼ W’lık bir direnç burada yanardı.`,
    'l2-guc',
    '12 V heater from a power resistor (P = V²/R)',
    `A ${HEAT.R} Ω wire-wound resistor on ${HEAT.V} V acts as a heater: I ≈ ${(HEAT.I * 1000).toFixed(0)} mA, P = V²/R ≈ ${fe(HEAT.P, 2)} W. The ${HEAT.rated} W resistor runs safely at ${Math.round((HEAT.P / HEAT.rated) * 100)} % of its rating; a ¼ W resistor would burn here.`,
  ],
  [
    'Breadboard’da dört LED: üst ve alt yarıyı besleme',
    1,
    'Pil yalnız üst raylara bağlı; alt raylar sağ uçtaki iki köprü kablosuyla beslenir. Üst yarıda kırmızı ve sarı, alt yarıda yeşil ve mavi LED kendi 470 Ω direnciyle yanar; ortadaki kanal iki yarıyı ayırır.',
    'l3-breadboard',
    'Four LEDs on a breadboard: powering both halves',
    'The battery is connected only to the top rails; the bottom rails are fed by two jumper wires at the right end. The red and yellow LEDs in the top half and the green and blue ones in the bottom half each light through their own 470 Ω resistor; the centre channel separates the two halves.',
  ],
  [
    'Bobinin geri tepmesi: anahtar açılınca çakan LED',
    2,
    `Anahtar kapalıyken ${KICK.L} H bobinden ≈ ${ma(KICK.I0)} mA geçer ve ½·L·I² ≈ ${fmt(KICK.E, 1)} mJ enerji depolanır; LED ters yönde olduğu için sönüktür. Anahtar açılınca bobin akımı kesmemek için LED kolundan döner: LED ≈ ${fmt(KICK.t, 0)} ms boyunca çakar (τ = L/R ≈ ${fmt(KICK.tau, 2)} s, LED’in eşik gerilimi sönümü hızlandırır).`,
    'l3-bobin',
    'Inductor kickback: an LED that flashes when the switch opens',
    `With the switch closed ≈ ${fe(KICK.I0)} mA flows through the ${KICK.L} H inductor, storing ½·L·I² ≈ ${fe(KICK.E, 1)} mJ; the LED is reverse-biased and dark. When the switch opens the inductor keeps its current flowing through the LED branch: the LED flashes for ≈ ${KICK.t.toFixed(0)} ms (τ = L/R ≈ ${fe(KICK.tau, 2)} s; the LED’s threshold voltage speeds up the decay).`,
  ],
  [
    '555 frekansını osiloskopla ölçme',
    2,
    `555 astable (R1 = 1 kΩ, R2 = 10 kΩ, C = 1 µF): kuram f = 1,44 / ((R1 + 2·R2)·C) ≈ ${fmt(OSC555.f, 0)} Hz, T ≈ ${fmt(OSC555.T, 1)} ms. CH1’de çıkış karesi, CH2’de kondansatörün ⅓–⅔ VCC arası testere dişi; periyodu 5 ms/bölmede ekrandan oku.`,
    'l5-osiloskop',
    'Measuring a 555’s frequency with the oscilloscope',
    `555 astable (R1 = 1 kΩ, R2 = 10 kΩ, C = 1 µF): theory f = 1.44 / ((R1 + 2·R2)·C) ≈ ${OSC555.f.toFixed(0)} Hz, T ≈ ${OSC555.T.toFixed(1)} ms. CH1 shows the output square wave, CH2 the capacitor ramp between ⅓ and ⅔ VCC; read the period from the screen at 5 ms/div.`,
  ],
  [
    'Ortalamalı voltmetre (hata ayıklayıcıyla izle)',
    2,
    'Pot gerilimi 8 okumanın ortalamasıyla ölçülür ve volt olarak yazılır (orta konumda ≈ 2,50 V). “toplam += ham;” satırına kesme noktası koyup i, ham ve toplam değişkenlerini adım adım izle.',
    'l6-debug',
    'Averaging voltmeter (watch it in the debugger)',
    'The pot voltage is measured as the average of 8 readings and printed in volts (≈ 2.50 V at mid position). Put a breakpoint on “toplam += ham;” and step through, watching i, ham and toplam.',
  ],
  [
    'Çalışma süresi sayacı (değişken türleri)',
    1,
    'millis() unsigned long’da tutulur, saat:dakika:saniye tam sayı bölmesi ve % ile ayrılır, geçen süre float ile saat cinsinden yazılır; bool LED’i her yarım saniyede çevirir, int tur sayacı artar.',
    'l7-degisken',
    'Uptime counter (variable types)',
    'millis() is kept in an unsigned long, hours:minutes:seconds are split with integer division and %, the elapsed time is printed in hours as a float; a bool toggles the LED every half second and an int counts the loops.',
  ],
  [
    'Pil test cihazı: if / else if ile üç LED',
    2,
    `9 V pil 10 kΩ + 10 kΩ bölücüyle A0’dan okunur. if / else if zinciri: ≥ ${BATT.good} V yeşil “IYI”, ≥ ${BATT.weak} V sarı “ZAYIF”, altı kırmızı “BITMIS”, 1 V’un altı “PIL YOK”. Pilin gerilimini değiştirip LED’in değiştiğini gör.`,
    'l7-kosul',
    'Battery tester: three LEDs with if / else if',
    `The 9 V battery is read on A0 through a 10 kΩ + 10 kΩ divider. An if / else if chain: ≥ ${BATT.good} V green “IYI” (good), ≥ ${BATT.weak} V yellow “ZAYIF” (weak), below that red “BITMIS” (flat), below 1 V “PIL YOK” (no battery). Change the battery voltage and watch the LED change.`,
  ],
  [
    'Histerezisli akvaryum ısıtıcısı (LM35 + röle)',
    2,
    `LM35 su sıcaklığını ölçer; ${AQUA.lo} °C’nin altında röle ${AQUA.V} V ısıtıcıyı (≈ ${fmt(AQUA.P, 0)} W) açar, ${AQUA.hi} °C’nin üstünde kapatır. Aradaki ölü bantta son durum korunur, röle sürekli tıklamaz.`,
    'l7-proje',
    'Aquarium heater with hysteresis (LM35 + relay)',
    `The LM35 measures the water temperature; below ${AQUA.lo} °C the relay turns the ${AQUA.V} V heater (≈ ${AQUA.P.toFixed(0)} W) on, above ${AQUA.hi} °C it turns it off. In the dead band in between the last state is kept, so the relay does not chatter.`,
  ],
  [
    'Gereksinimden prototipe: üç LED’li el feneri',
    2,
    `Gereksinim: 3 × AA (${fmt(TORCH.V, 1)} V), üç beyaz LED, LED başına ${TORCH.If} mA, ≥ 40 saat. Tasarım: R = (${fmt(TORCH.V, 1)} − ${fmt(VF.white, 1)}) / 0,015 ≈ ${fmt(TORCH.Rcalc, 0)} Ω → E12’de ${TORCH.R} Ω. Prototip test: toplam ≈ ${fmt(TORCH.I, 0)} mA, 2000 mAh pille ≈ ${fmt(TORCH.h, 0)} saat — gereksinim karşılanıyor.`,
    'l11-surec',
    'From requirement to prototype: three-LED torch',
    `Requirement: 3 × AA (${fe(TORCH.V, 1)} V), three white LEDs, ${TORCH.If} mA per LED, ≥ 40 hours. Design: R = (${fe(TORCH.V, 1)} − ${fe(VF.white, 1)}) / 0.015 ≈ ${TORCH.Rcalc.toFixed(0)} Ω → ${TORCH.R} Ω in the E12 series. Prototype test: total ≈ ${TORCH.I.toFixed(0)} mA, ≈ ${TORCH.h.toFixed(0)} hours on a 2000 mAh battery — requirement met.`,
  ],
  [
    'Datasheet’e göre röle sürücü (BC547 + 1N4148)',
    2,
    `Röle bobini ${RELAYDRV.coil} Ω: ${RELAYDRV.V} V’ta ≈ ${fmt(RELAYDRV.Ic, 0)} mA çeker. BC547’nin datasheet sınırı I_C = ${RELAYDRV.IcMax} mA, yani %${Math.round(RELAYDRV.Ic)} yükte; 4,7 kΩ baz direnci ≈ ${fmt(RELAYDRV.Ib, 2)} mA ile doyumu garantiler. 1N4148 bobinin söndürme akımını taşır; anahtarla röle çeker, lamba yanar.`,
    'l11-datasheet',
    'Relay driver from the datasheet (BC547 + 1N4148)',
    `The relay coil is ${RELAYDRV.coil} Ω: at ${RELAYDRV.V} V it draws ≈ ${RELAYDRV.Ic.toFixed(0)} mA. The BC547 datasheet limit is I_C = ${RELAYDRV.IcMax} mA, so it runs at ${Math.round(RELAYDRV.Ic)} %; a 4.7 kΩ base resistor (≈ ${fe(RELAYDRV.Ib, 2)} mA) guarantees saturation. The 1N4148 carries the coil’s turn-off current; the switch pulls in the relay and the lamp lights.`,
  ],
];
// güç bütçesi ve USB modülü açıklamaları simülasyonda doğrulanmış sayılarla
BUDGET.fan = ((BUDGET.V - 3.5 + BUDGET.V * 0.02) / 80) * 1000; // mA: simülatörün fan modeli (parts/v9.js), 12 V'ta ≈ 109 mA
BUDGET.led = 2 * ((BUDGET.V - VF.red) / BUDGET.ledR) * 1000;
BUDGET.mcu = (5 / BUDGET.mcuR) * 1000;
BUDGET.iq = 5; // 7805'in kendi (sükûnet) akımı, mA
BUDGET.total = BUDGET.fan + BUDGET.led + BUDGET.mcu + BUDGET.iq;
BUDGET.reg = (BUDGET.V - 5) * (BUDGET.mcu / 1000);
D.push(
  [
    'Güç bütçesi: 12 V adaptörde fan, LED’ler ve 5 V hat',
    2,
    `Fan ≈ ${fmt(BUDGET.fan, 0)} mA, iki gösterge LED’i ≈ ${fmt(BUDGET.led, 0)} mA, 7805’li 5 V MCU hattı ${fmt(BUDGET.mcu, 0)} mA + 7805’in kendi ${BUDGET.iq} mA’i: toplam ≈ ${fmt(BUDGET.total, 0)} mA (ampermetre). Fan kapatılınca ≈ ${fmt(BUDGET.total - BUDGET.fan, 0)} mA’e düşer; 7805 ≈ ${fmt(BUDGET.reg, 2)} W ısı harcar.`,
    'l11-butce',
    'Power budget: fan, LEDs and a 5 V rail on a 12 V adapter',
    `Fan ≈ ${BUDGET.fan.toFixed(0)} mA, two indicator LEDs ≈ ${BUDGET.led.toFixed(0)} mA, 5 V MCU rail via the 7805 ${BUDGET.mcu.toFixed(0)} mA + the 7805’s own ${BUDGET.iq} mA: total ≈ ${BUDGET.total.toFixed(0)} mA (ammeter). Switching the fan off drops it to ≈ ${(BUDGET.total - BUDGET.fan).toFixed(0)} mA; the 7805 dissipates ≈ ${fe(BUDGET.reg, 2)} W.`,
  ],
  [
    'Güvenilir buton: dış pull-up ve RC debounce',
    2,
    `Buton açıkken 10 kΩ dış pull-up pini 5 V’ta tutar (yüzen giriş yok); 100 nF ile τ = ${fmt(DEBOUNCE.tau, 0)} ms’lik RC süzgeç ve 30 ms yazılım beklemesi sıçramayı yutar. Her basış tam bir kez sayılır ve LED’in durumunu değiştirir.`,
    'l11-guvenilir',
    'Reliable button: external pull-up and RC debounce',
    `With the button open the 10 kΩ external pull-up holds the pin at 5 V (no floating input); the 100 nF RC filter (τ = ${DEBOUNCE.tau.toFixed(0)} ms) and a 30 ms software wait swallow the bounce. Every press is counted exactly once and toggles the LED.`,
  ],
  [
    'Ürünleşmiş USB-C gösterge modülü',
    2,
    `Prototipteki pil + direnç + LED ürüne dönüşürken eklenenler: USB-C giriş, 0,5 A resetlenebilir sigorta, rocker anahtar, ters akıma karşı Schottky diyot. Mavi LED ${USBIND.R} Ω ile ≈ ${fmt(USBIND.I, 0)} mA’de yanar; malzeme listesinde her parçanın maliyeti görünür.`,
    'l11-uretim',
    'Productised USB-C indicator module',
    `What is added when the prototype battery + resistor + LED becomes a product: a USB-C input, a 0.5 A resettable fuse, a rocker switch and a Schottky diode against reverse current. The blue LED lights at ≈ ${USBIND.I.toFixed(0)} mA through ${USBIND.R} Ω; the bill of materials shows the cost of each part.`,
  ],
  [
    'Lehim dumanı emici kartı (şeritli pertinaks)',
    2,
    'Lehim yaparken çıkan flux dumanını çekmek için 12 V fan: şeritli pertinaksta anahtar ve yeşil “çalışıyor” LED’i (1 kΩ). Kart lehimsizken fan dönmez; tüm eklemler lehimlenince anahtarla fan döner ve LED yanar.',
    'l13-guvenlik',
    'Solder fume extractor board (stripboard)',
    'A 12 V fan that pulls away flux smoke while soldering: a switch and a green “running” LED (1 kΩ) on stripboard. Unsoldered, the fan does not turn; once every joint is soldered the switch runs the fan and the LED lights.',
  ],
  [
    'PCB’ye hazır alacakaranlık anahtarı',
    2,
    'LDR ile 47 kΩ’luk bölücü BC547’nin bazını sürer: karanlıkta LED yanar, aydınlıkta söner. Altı parçalı devre PCB editöründe otomatik yerleştirilir ve temiz DRC ile yönlendirilir; Gerber paketini indir.',
    'l13-pcb',
    'Dusk switch ready for a PCB',
    'An LDR and a 47 kΩ divider drive the base of a BC547: in the dark the LED lights, in daylight it goes out. The six-part circuit is auto-placed in the PCB editor and routed with a clean DRC; download the Gerber package.',
  ],
);

export const META = {};
export const UNI_META = {};
export const EN = {};
for (const [tr, lvl, desc, lesson, en, enDesc] of D) {
  META[tr] = { lvl, desc, lesson };
  EN[tr] = en;
  EN[desc] = enDesc;
}
