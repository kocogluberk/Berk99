// v1.14 ek projeler: kartsız analog devreler, Arduino oyun/otomasyon projeleri, ESP32 ve Pico projeleri.
// Breadboard'suz kurulur: parçalar masaya serbest konur, uçlar doğrudan kabloyla bağlanır.
import { Circuit } from './circuit.js';
import { COLORS } from './presets.js';
import { EXAMPLES } from './mcu/examples.js';

/** Masa kurulumu: isteğe bağlı kart + parça ekle + ada göre uç bağla */
export function table(board = null, code = '', pos = { x: 0, z: 0 }) {
  const c = new Circuit();
  const b = board ? c.addComponent(board, { code }, pos) : null;
  const add = (type, props, p, rot = 0) => c.addComponent(type, props || {}, p, rot);
  const T = (comp, n) => {
    const ts = c.terminalsOf(comp);
    const i = typeof n === 'number' ? n : ts.findIndex((x) => x.name === n || x.name.startsWith(`${n} `));
    if (i < 0) throw new Error(`${comp.type} üzerinde ${n} ucu yok`);
    return { id: comp.id, t: i };
  };
  const W = (a, an, bb, bn, col = 'yellow') => c.addWire(T(a, an), T(bb, bn), COLORS[col] ?? col);
  return { c, b, add, W };
}

// ---------------------------------------------------------------- analog devreler

/** Gecikmeli kapanan merdiven lambası: butona basınca kondansatör dolar, bırakınca transistör onu yavaşça boşaltırken LED yanık kalır. */
function delayLamp() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -12, z: 0 }, 1);
  const btn = add('button', {}, { x: -6, z: -6 });
  const rch = add('resistor', { resistance: 100 }, { x: -3, z: -3 }, 1);
  const cap = add('electrolytic', { capacitance: 100, ratedVoltage: 16 }, { x: -1, z: 4 }, 1);
  const rb = add('resistor', { resistance: 47000 }, { x: 3, z: -1 });
  const q = add('tip120', {}, { x: 7, z: 2 });
  const led = add('led', { color: 'yellow' }, { x: 10, z: -7 }, 1);
  const rl = add('resistor', { resistance: 470 }, { x: 10, z: -3 }, 1);
  W(bat, '+', btn, 0, 'red');
  W(btn, 1, rch, 0, 'yellow');
  W(rch, 1, cap, '+', 'yellow');
  W(cap, '−', bat, '−', 'black');
  W(cap, '+', rb, 0, 'yellow');
  W(rb, 1, q, 'B', 'yellow');
  W(bat, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'red');
  W(rl, 1, q, 'C', 'red');
  W(q, 'E', bat, '−', 'black');
  return c;
}

/** İki transistörlü flaşör (astable multivibratör): çapraz bağlı kondansatörler transistörleri sırayla kesime sokar,
 *  iki LED dönüşümlü yanar. Yarım periyot ≈ 0,693·Rb·C (47 kΩ · 22 µF ≈ 0,7 s). */
function astableFlasher() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -14, z: 0 }, 1);
  const q1 = add('npn', { model: 'BC547' }, { x: -4, z: 5 });
  const q2 = add('npn', { model: 'BC547' }, { x: 6, z: 5 });
  const l1 = add('led', { color: 'red' }, { x: -8, z: -8 }, 1);
  const l2 = add('led', { color: 'green' }, { x: 10, z: -8 }, 1);
  const rc1 = add('resistor', { resistance: 470 }, { x: -8, z: -3 }, 1);
  const rc2 = add('resistor', { resistance: 470 }, { x: 10, z: -3 }, 1);
  const rb1 = add('resistor', { resistance: 47000 }, { x: -2, z: -4 }, 1);
  const rb2 = add('resistor', { resistance: 47000 }, { x: 4, z: -4 }, 1);
  const c1 = add('electrolytic', { capacitance: 22, ratedVoltage: 16 }, { x: -1, z: 1 });
  const c2 = add('electrolytic', { capacitance: 22, ratedVoltage: 16 }, { x: 3, z: 1 });
  W(bat, '+', l1, 'Anot', 'red');
  W(l1, 'Katot', rc1, 0, 'red');
  W(rc1, 1, q1, 'C', 'red');
  W(bat, '+', l2, 'Anot', 'red');
  W(l2, 'Katot', rc2, 0, 'green');
  W(rc2, 1, q2, 'C', 'green');
  W(bat, '+', rb1, 0, 'red');
  W(rb1, 1, q1, 'B', 'yellow');
  W(bat, '+', rb2, 0, 'red');
  W(rb2, 1, q2, 'B', 'yellow');
  W(q1, 'C', c1, '+', 'blue');
  W(c1, '−', q2, 'B', 'blue');
  W(q2, 'C', c2, '+', 'blue');
  W(c2, '−', q1, 'B', 'blue');
  W(q1, 'E', bat, '−', 'black');
  W(q2, 'E', bat, '−', 'black');
  return c;
}

/** LDR + transistör: karanlıkta LED kendiliğinden yanar. */
function darkLamp() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -12, z: 0 }, 1);
  const r1 = add('resistor', { resistance: 22000 }, { x: -5, z: -5 }, 1);
  const ldr = add('ldr', { lux: 300 }, { x: -5, z: 4 }, 1);
  const rb = add('resistor', { resistance: 4700 }, { x: 0, z: 0 });
  const q = add('npn', { model: 'BC547' }, { x: 5, z: 2 });
  const led = add('led', { color: 'white' }, { x: 8, z: -7 }, 1);
  const rl = add('resistor', { resistance: 470 }, { x: 8, z: -3 }, 1);
  W(bat, '+', r1, 0, 'red');
  W(r1, 1, ldr, 0, 'yellow');
  W(ldr, 1, bat, '−', 'black');
  W(r1, 1, rb, 0, 'yellow');
  W(rb, 1, q, 'B', 'yellow');
  W(bat, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'red');
  W(rl, 1, q, 'C', 'red');
  W(q, 'E', bat, '−', 'black');
  return c;
}

/** Darlington dokunmatik anahtar: parmağın ~1 MΩ direnci bile LED'i yakar. */
function touchSwitch() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -12, z: 0 }, 1);
  const pad = add('button', {}, { x: -5, z: -5 });
  const skin = add('resistor', { resistance: 1000000 }, { x: -1, z: -2 }, 1);
  const q = add('tip120', {}, { x: 4, z: 2 });
  const led = add('led', { color: 'blue' }, { x: 8, z: -7 }, 1);
  const rl = add('resistor', { resistance: 470 }, { x: 8, z: -3 }, 1);
  W(bat, '+', pad, 0, 'red');
  W(pad, 1, skin, 0, 'yellow');
  W(skin, 1, q, 'B', 'yellow');
  W(bat, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'red');
  W(rl, 1, q, 'C', 'red');
  W(q, 'E', bat, '−', 'black');
  return c;
}

/** NTC + LM358 karşılaştırıcı: sıcaklık eşiği aşılınca buzzer ve LED. */
function ntcAlarm() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -13, z: 0 }, 1);
  const ntc = add('ntc', { temperature: 25 }, { x: -7, z: -5 }, 1);
  const rd = add('resistor', { resistance: 10000 }, { x: -7, z: 4 }, 1);
  const pot = add('potentiometer', { resistance: 10000, position: 60 }, { x: -2, z: 8 });
  const op = add('lm358', {}, { x: 2, z: 0 });
  const bz = add('buzzer', {}, { x: 9, z: -5 });
  const led = add('led', { color: 'red' }, { x: 9, z: 3 }, 1);
  const rl = add('resistor', { resistance: 470 }, { x: 9, z: 7 }, 1);
  W(bat, '+', op, 'VCC', 'red');
  W(op, 'GND', bat, '−', 'black');
  W(bat, '+', ntc, 0, 'red');
  W(ntc, 1, rd, 0, 'yellow');
  W(rd, 1, bat, '−', 'black');
  W(ntc, 1, op, 'IN1+', 'yellow');
  W(bat, '+', pot, 2, 'red');
  W(pot, 0, bat, '−', 'black');
  W(pot, 'Orta', op, 'IN1−', 'green');
  W(op, 'OUT1', bz, '+', 'orange');
  W(bz, '−', bat, '−', 'black');
  W(op, 'OUT1', led, 'Anot', 'orange');
  W(led, 'Katot', rl, 0, 'red');
  W(rl, 1, bat, '−', 'black');
  return c;
}

/** 555 PWM ile motor hızı: potansiyometre doluluk oranını değiştirir, MOSFET motoru sürer. */
function pwmMotor() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 0.5 }, { x: -14, z: 0 }, 1);
  const t = add('ne555', {}, { x: -2, z: 0 });
  const r1 = add('resistor', { resistance: 1000 }, { x: -8, z: -6 }, 1);
  const pot = add('potentiometer', { resistance: 100000, position: 50 }, { x: -9, z: 6 });
  const d1 = add('diode', {}, { x: -6, z: 10 });
  const d2 = add('diode', {}, { x: -2, z: 10 }, 2);
  const cap = add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, { x: 2, z: 8 }, 1);
  const m = add('nmos', {}, { x: 7, z: 2 });
  const mot = add('motor', { resistance: 20, ratedPower: 5 }, { x: 11, z: -6 });
  const fb = add('diode', {}, { x: 11, z: -1 }, 2);
  W(bat, '+', t, 'VCC', 'red');
  W(bat, '+', t, 'RESET', 'red');
  W(t, 'GND', bat, '−', 'black');
  W(bat, '+', r1, 0, 'red');
  W(r1, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', pot, 'Orta', 'yellow');
  // şarj yolu: pot ucu 1 → D1 → C ; deşarj yolu: C → D2 → pot ucu 3
  W(pot, 0, d1, 'Anot', 'orange');
  W(d1, 'Katot', cap, '+', 'orange');
  W(cap, '+', d2, 'Anot', 'blue');
  W(d2, 'Katot', pot, 2, 'blue');
  W(cap, '+', t, 'THR', 'green');
  W(cap, '+', t, 'TRIG', 'green');
  W(cap, '−', bat, '−', 'black');
  W(t, 'OUT', m, 'Gate', 'purple');
  W(bat, '+', mot, 0, 'red');
  W(mot, 1, m, 'Drain', 'red');
  W(m, 'Source', bat, '−', 'black');
  W(m, 'Drain', fb, 'Anot', 'white');
  W(fb, 'Katot', bat, '+', 'white');
  return c;
}

/** 555 saat + CD4017 sayıcı: beş LED arasında koşan ışık. */
function runningLight() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1 }, { x: -15, z: 0 }, 1);
  const t = add('ne555', {}, { x: -8, z: 0 });
  const ra = add('resistor', { resistance: 1000 }, { x: -12, z: -7 }, 1);
  const rb = add('resistor', { resistance: 47000 }, { x: -8, z: -7 }, 1);
  const ct = add('electrolytic', { capacitance: 10, ratedVoltage: 16 }, { x: -8, z: 7 }, 1);
  const ic = add('cd4017', {}, { x: 2, z: 0 });
  const rl = add('resistor', { resistance: 470 }, { x: 13, z: 8 }, 1);
  W(bat, '+', t, 'VCC', 'red');
  W(bat, '+', t, 'RESET', 'red');
  W(t, 'GND', bat, '−', 'black');
  W(bat, '+', ra, 0, 'red');
  W(ra, 1, t, 'DIS', 'yellow');
  W(t, 'DIS', rb, 0, 'yellow');
  W(rb, 1, t, 'THR', 'yellow');
  W(t, 'THR', t, 'TRIG', 'yellow');
  W(t, 'THR', ct, '+', 'yellow');
  W(ct, '−', bat, '−', 'black');
  W(bat, '+', ic, 'VDD', 'red');
  W(ic, 'VSS', bat, '−', 'black');
  W(ic, 'INH', bat, '−', 'black');
  W(t, 'OUT', ic, 'CLK', 'purple');
  W(ic, 'Q5', ic, 'RST', 'blue'); // 5. çıkışta başa dön
  const cols = ['red', 'yellow', 'green', 'blue', 'white'];
  ['Q0', 'Q1', 'Q2', 'Q3', 'Q4'].forEach((q, i) => {
    const led = add('led', { color: cols[i] }, { x: 9 + i * 1.6, z: -7 }, 1);
    W(ic, q, led, 'Anot', 'orange');
    W(led, 'Katot', rl, 0, 'black');
  });
  W(rl, 1, bat, '−', 'black');
  return c;
}

/** LM317 ayarlı güç kaynağı: Vçıkış = 1,25 · (1 + R2 / R1). */
function lm317Supply() {
  const { c, add, W } = table();
  const ps = add('dcsupply', { voltage: 15 }, { x: -13, z: 0 });
  const reg = add('lm317', {}, { x: -4, z: -2 });
  const r1 = add('resistor', { resistance: 240 }, { x: 1, z: 3 }, 1);
  const pot = add('potentiometer', { resistance: 5000, position: 40 }, { x: 1, z: 9 });
  const cin = add('capacitor', { capacitance: 0.1 }, { x: -8, z: 5 }, 1);
  const cout = add('electrolytic', { capacitance: 10, ratedVoltage: 25 }, { x: 6, z: 5 }, 1);
  const led = add('led', { color: 'green' }, { x: 10, z: -4 }, 1);
  const rl = add('resistor', { resistance: 1000 }, { x: 10, z: 1 }, 1);
  const vm = add('voltmeter', {}, { x: 14, z: 4 });
  W(ps, '+', reg, 'IN', 'red');
  W(ps, '+', cin, 0, 'red');
  W(cin, 1, ps, '−', 'black');
  W(reg, 'OUT', r1, 0, 'orange');
  W(r1, 1, reg, 'ADJ', 'yellow');
  W(reg, 'ADJ', pot, 0, 'yellow');
  W(pot, 'Orta', ps, '−', 'black');
  W(reg, 'OUT', cout, '+', 'orange');
  W(cout, '−', ps, '−', 'black');
  W(reg, 'OUT', led, 'Anot', 'orange');
  W(led, 'Katot', rl, 0, 'green');
  W(rl, 1, ps, '−', 'black');
  W(vm, '+', reg, 'OUT', 'red');
  W(vm, '−', ps, '−', 'black');
  return c;
}

/** Şamandıralı su seviyesi uyarıcı: mıknatıslı şamandıra reed anahtarı kapatır, transistör buzzer'ı çalar. */
function waterLevel() {
  const { c, add, W } = table();
  const bat = add('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -12, z: 0 }, 1);
  const reed = add('reed', { magnet: false }, { x: -5, z: -5 });
  const rb = add('resistor', { resistance: 10000 }, { x: 0, z: -2 }, 1);
  const pd = add('resistor', { resistance: 100000 }, { x: 0, z: 6 }, 1);
  const q = add('npn', { model: 'BC547' }, { x: 5, z: 2 });
  const bz = add('buzzer', {}, { x: 9, z: -6 });
  const led = add('led', { color: 'blue' }, { x: 12, z: -3 }, 1);
  const rl = add('resistor', { resistance: 470 }, { x: 12, z: 1 }, 1);
  W(bat, '+', reed, 0, 'red');
  W(reed, 1, rb, 0, 'yellow');
  W(rb, 1, q, 'B', 'yellow');
  W(q, 'B', pd, 0, 'yellow');
  W(pd, 1, bat, '−', 'black');
  W(bat, '+', bz, '+', 'red');
  W(bz, '−', q, 'C', 'orange');
  W(bat, '+', led, 'Anot', 'red');
  W(led, 'Katot', rl, 0, 'blue');
  W(rl, 1, q, 'C', 'blue');
  W(q, 'E', bat, '−', 'black');
  return c;
}

// ---------------------------------------------------------------- Arduino 2

const CODE = {
  rgbMixer: `// Üç potansiyometre (A0, A1, A2) RGB LED'in kırmızı (9), yeşil (10), mavi (11) kanallarını ayarlar.
void setup() {
  Serial.begin(9600);
}

void loop() {
  int r = analogRead(A0) / 4;
  int g = analogRead(A1) / 4;
  int b = analogRead(A2) / 4;
  analogWrite(9, r);
  analogWrite(10, g);
  analogWrite(11, b);
  Serial.print("R=");
  Serial.print(r);
  Serial.print(" G=");
  Serial.print(g);
  Serial.print(" B=");
  Serial.println(b);
  delay(300);
}
`,
  reaction: `// Reaksiyon oyunu: LED (13) rastgele bir anda yanar, butona (2) olabildiğince hızlı bas.
const int LED = 13;
const int BUTON = 2;

void setup() {
  Serial.begin(9600);
  pinMode(LED, OUTPUT);
  pinMode(BUTON, INPUT_PULLUP);
  randomSeed(analogRead(A0));
  Serial.println("Hazir! LED yaninca butona bas.");
}

void loop() {
  digitalWrite(LED, LOW);
  delay(random(1000, 3000));
  if (digitalRead(BUTON) == LOW) {
    Serial.println("Erken bastin! Tekrar dene.");
    delay(1000);
    return;
  }
  digitalWrite(LED, HIGH);
  unsigned long t0 = millis();
  while (digitalRead(BUTON) == HIGH) {
    if (millis() - t0 > 3000) {
      Serial.println("Cok yavas!");
      return;
    }
  }
  unsigned long sure = millis() - t0;
  Serial.print("Tepki suresi: ");
  Serial.print(sure);
  Serial.println(" ms");
  delay(1500);
}
`,
  dice: `// Elektronik zar: butona (12) basınca 1-6 arası rastgele sayı, 7 LED (2-8) zar yüzü gibi yanar.
// LED yerleşimi:  2 . 3
//                 4 5 6
//                 7 . 8
const byte YUZ[7] = {
  0,
  0b0001000,          // 1: orta
  0b1000001,          // 2: çapraz köşeler
  0b1001001,          // 3
  0b1100011,          // 4: dört köşe
  0b1101011,          // 5
  0b1110111           // 6
};

void goster(int n) {
  for (int i = 0; i < 7; i++) digitalWrite(2 + i, (YUZ[n] >> i) & 1);
}

void setup() {
  Serial.begin(9600);
  for (int p = 2; p <= 8; p++) pinMode(p, OUTPUT);
  pinMode(12, INPUT_PULLUP);
  randomSeed(analogRead(A0));
  goster(1);
  Serial.println("Zar hazir: butona bas");
}

void loop() {
  if (digitalRead(12) == LOW) {
    for (int k = 0; k < 8; k++) {   // zar yuvarlanıyor
      goster(random(1, 7));
      delay(60);
    }
    int n = random(1, 7);
    goster(n);
    Serial.print("Zar: ");
    Serial.println(n);
    delay(400);
  }
}
`,
  lm35: `// LM35 Vout -> A0, LCD (I2C) SDA -> A4, SCL -> A5. LM35 her °C için 10 mV verir.
#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  lcd.init();
  lcd.backlight();
  Serial.begin(9600);
}

void loop() {
  int ham = analogRead(A0);
  float sicaklik = ham * 500.0 / 1023.0;
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Termometre");
  lcd.setCursor(0, 1);
  lcd.print(sicaklik, 1);
  lcd.print(" C");
  Serial.print("Sicaklik: ");
  Serial.println(sicaklik);
  delay(1000);
}
`,
  irrigation: `// Toprak nemi AO -> A0, röle modülü IN -> 7 (LOW ile çeker) -> 12 V pompa.
// Nem %40'ın altına düşünce pompa çalışır, %55'i geçince durur (histerezis).
bool sulaniyor = false;

void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);   // röle kapalı
}

void loop() {
  int ham = analogRead(A0);
  int nem = map(ham, 1023, 0, 0, 100);   // kuru toprak yüksek değer verir
  if (!sulaniyor && nem < 40) {
    sulaniyor = true;
    digitalWrite(7, LOW);
    Serial.println("Toprak kuru - pompa acildi");
  } else if (sulaniyor && nem > 55) {
    sulaniyor = false;
    digitalWrite(7, HIGH);
    Serial.println("Toprak nemli - pompa kapandi");
  }
  Serial.print("Nem: %");
  Serial.println(nem);
  delay(500);
}
`,
  smartFan: `// DHT11 -> 2, MOSFET modülü SIG -> 9. Sıcaklık 25 °C'den 35 °C'ye çıktıkça fan hızlanır.
#include <DHT.h>
DHT dht(2, DHT11);

void setup() {
  Serial.begin(9600);
  dht.begin();
}

void loop() {
  float t = dht.readTemperature();
  int hiz = 0;
  if (t > 25) hiz = constrain(map((int)t, 25, 35, 80, 255), 0, 255);
  analogWrite(9, hiz);
  Serial.print("Sicaklik: ");
  Serial.print(t);
  Serial.print(" C  Fan: ");
  Serial.println(hiz);
  delay(1000);
}
`,
  stopwatch: `// Kronometre: TM1637 CLK -> 2, DIO -> 3. Başlat/durdur butonu 4, sıfırla butonu 5 (INPUT_PULLUP).
#include <TM1637Display.h>
TM1637Display ekran(2, 3);
bool calisiyor = false;
unsigned long baslangic = 0;
unsigned long gecen = 0;
bool onceki = HIGH;

void setup() {
  ekran.setBrightness(5);
  pinMode(4, INPUT_PULLUP);
  pinMode(5, INPUT_PULLUP);
  Serial.begin(9600);
  Serial.println("Kronometre hazir");
}

void loop() {
  bool b = digitalRead(4);
  if (onceki == HIGH && b == LOW) {
    calisiyor = !calisiyor;
    if (calisiyor) baslangic = millis() - gecen;
    Serial.println(calisiyor ? "Basladi" : "Durdu");
  }
  onceki = b;
  if (digitalRead(5) == LOW) {
    calisiyor = false;
    gecen = 0;
  }
  if (calisiyor) gecen = millis() - baslangic;
  int saniye = gecen / 1000;
  int salise = (gecen % 1000) / 10;
  ekran.showNumberDecEx((saniye % 100) * 100 + salise, 0b01000000, true);
  delay(20);
}
`,
  sunTracker: `// İki LDR (A0 sol, A1 sağ) gerilim bölücü; servo (9) daha aydınlık tarafa döner.
#include <Servo.h>
Servo servo;
int aci = 90;

void setup() {
  servo.attach(9);
  servo.write(aci);
  Serial.begin(9600);
}

void loop() {
  int sol = analogRead(A0);
  int sag = analogRead(A1);
  int fark = sol - sag;
  if (fark > 20 && aci < 180) aci += 2;
  if (fark < -20 && aci > 0) aci -= 2;
  servo.write(aci);
  Serial.print("Sol: ");
  Serial.print(sol);
  Serial.print("  Sag: ");
  Serial.print(sag);
  Serial.print("  Aci: ");
  Serial.println(aci);
  delay(50);
}
`,
  simon: `// Simon hafıza oyunu: LED'ler 8-11, butonlar 2-5 (INPUT_PULLUP), buzzer 6.
// Kart bir dizi gösterir; aynı sırayla butonlara bas. Her turda dizi bir uzar.
const int LEDLER[4] = {8, 9, 10, 11};
const int BUTONLAR[4] = {2, 3, 4, 5};
const int NOTALAR[4] = {262, 330, 392, 523};
int dizi[32];
int uzunluk = 0;

void calYak(int i, int sure) {
  digitalWrite(LEDLER[i], HIGH);
  tone(6, NOTALAR[i], sure);
  delay(sure);
  digitalWrite(LEDLER[i], LOW);
  delay(120);
}

int bekleButon() {
  unsigned long t0 = millis();
  while (millis() - t0 < 4000) {
    for (int i = 0; i < 4; i++) {
      if (digitalRead(BUTONLAR[i]) == LOW) {
        calYak(i, 200);
        while (digitalRead(BUTONLAR[i]) == LOW) delay(5);
        return i;
      }
    }
  }
  return -1;
}

void setup() {
  Serial.begin(9600);
  for (int i = 0; i < 4; i++) {
    pinMode(LEDLER[i], OUTPUT);
    pinMode(BUTONLAR[i], INPUT_PULLUP);
  }
  randomSeed(analogRead(A0));
  Serial.println("Simon basliyor!");
}

void loop() {
  dizi[uzunluk++] = random(0, 4);
  Serial.print("Tur ");
  Serial.println(uzunluk);
  for (int k = 0; k < uzunluk; k++) calYak(dizi[k], 350);
  for (int k = 0; k < uzunluk; k++) {
    int b = bekleButon();
    if (b != dizi[k]) {
      Serial.print("Oyun bitti! Skor: ");
      Serial.println(uzunluk - 1);
      tone(6, 120, 800);
      delay(1200);
      uzunluk = 0;
      return;
    }
  }
  delay(500);
  if (uzunluk >= 32) uzunluk = 0;
}
`,
  morse: `// Mors kodu: seri porttan yazılan metni buzzer (8) ve LED (13) ile mors olarak çalar.
const char* HARF[26] = {".-", "-...", "-.-.", "-..", ".", "..-.", "--.", "....", "..", ".---", "-.-", ".-..", "--",
  "-.", "---", ".--.", "--.-", ".-.", "...", "-", "..-", "...-", ".--", "-..-", "-.--", "--.."};
const int BIRIM = 120;

void sinyal(int sure) {
  digitalWrite(13, HIGH);
  tone(8, 700);
  delay(sure);
  digitalWrite(13, LOW);
  noTone(8);
  delay(BIRIM);
}

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  Serial.println("Mors icin metin yaz (or. SOS)");
}

void loop() {
  if (Serial.available()) {
    String metin = Serial.readStringUntil('\\n');
    metin.trim();
    metin.toUpperCase();
    Serial.print("Caliniyor: ");
    Serial.println(metin);
    for (int i = 0; i < metin.length(); i++) {
      char ch = metin.charAt(i);
      if (ch == ' ') {
        delay(BIRIM * 4);   // harf sonundaki 3 birimle birlikte 7 birim
        continue;
      }
      if (ch < 'A' || ch > 'Z') continue;
      const char* kod = HARF[ch - 'A'];
      Serial.print(ch);
      Serial.print(" ");
      Serial.println(kod);
      for (int k = 0; kod[k] != 0; k++) sinyal(kod[k] == '.' ? BIRIM : BIRIM * 3);
      delay(BIRIM * 2);
    }
    Serial.println("Bitti");
  }
}
`,
  espTouch: `// ESP32: dokunmatik sensör (TTP223) SIG -> GPIO 4, LED -> GPIO 23. Her dokunuşta lamba aç/kapa.
bool lamba = false;
bool onceki = false;

void setup() {
  Serial.begin(115200);
  pinMode(4, INPUT);
  pinMode(23, OUTPUT);
  Serial.println("Dokunmatik lamba hazir");
}

void loop() {
  bool dokunma = digitalRead(4);
  if (dokunma && !onceki) {
    lamba = !lamba;
    digitalWrite(23, lamba);
    Serial.println(lamba ? "Lamba acik" : "Lamba kapali");
  }
  onceki = dokunma;
  delay(20);
}
`,
  espBreath: `// ESP32: GPIO 18'deki LED nefes alır gibi yavaşça parlayıp söner (PWM).
void setup() {
  Serial.begin(115200);
  pinMode(18, OUTPUT);
}

void loop() {
  for (int p = 0; p <= 255; p += 5) {
    analogWrite(18, p);
    delay(15);
  }
  for (int p = 255; p >= 0; p -= 5) {
    analogWrite(18, p);
    delay(15);
  }
  Serial.println("nefes");
}
`,
  espRfid: `// ESP32 RFID yoklama: RC522 SDA -> 5, SCK -> 18, MOSI -> 23, MISO -> 19, RST -> 22, 3.3V, GND.
// Tanınan kart okununca yeşil LED (GPIO 2) yanar ve öğrencinin adı yazılır.
MFRC522 rfid(5, 22);

String isim(String uid) {
  if (uid == "DEADBEEF") return "Ayse";
  if (uid == "A35F1C0B") return "Mehmet";
  if (uid == "04B29E61") return "Zeynep";
  return "";
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  pinMode(2, OUTPUT);
  Serial.println("Yoklama: karti okutun");
}

void loop() {
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;
  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();
  String ad = isim(uid);
  if (ad.length() > 0) {
    Serial.print("Burada: ");
    Serial.print(ad);
    Serial.print(" (");
    Serial.print(millis() / 1000);
    Serial.println(" sn)");
    digitalWrite(2, HIGH);
    delay(800);
    digitalWrite(2, LOW);
  } else {
    Serial.print("Kayitsiz kart: ");
    Serial.println(uid);
  }
  rfid.PICC_HaltA();
  delay(500);
}
`,
  picoOled: `# Pico: DHT11 -> GP15, OLED (SSD1306) SDA -> GP4, SCL -> GP5
from machine import Pin, I2C
import ssd1306
import dht
import time

i2c = I2C(0, sda=Pin(4), scl=Pin(5))
ekran = ssd1306.SSD1306_I2C(128, 64, i2c)
sensor = dht.DHT11(Pin(15))

while True:
    sensor.measure()
    t = sensor.temperature()
    h = sensor.humidity()
    ekran.fill(0)
    ekran.text("Pico istasyon", 0, 0)
    ekran.hline(0, 10, 128, 1)
    ekran.text("Sicaklik: " + str(t) + " C", 0, 20)
    ekran.text("Nem: %" + str(h), 0, 34)
    ekran.rect(0, 50, 100, 10, 1)
    ekran.fill_rect(0, 50, min(100, t * 2), 10, 1)
    ekran.show()
    print("T:", t, "H:", h)
    time.sleep(1)
`,
  picoBar: `# Pico: potansiyometre -> GP26 (ADC0), 8 LED'li NeoPixel halka -> GP16.
# Düğme çevrildikçe yanan LED sayısı artar; renk yeşilden kırmızıya döner.
from machine import Pin, ADC
import neopixel
import time

pot = ADC(26)
halka = neopixel.NeoPixel(Pin(16), 8)

while True:
    deger = pot.read_u16()
    adet = deger * 9 // 65536
    for i in range(8):
        if i < adet:
            kirmizi = i * 32
            halka[i] = (kirmizi, 255 - kirmizi, 0)
        else:
            halka[i] = (0, 0, 0)
    halka.write()
    print("Seviye:", adet)
    time.sleep(0.2)
`,
  picoStepper: `# Pico: ULN2003 IN1..IN4 -> GP2..GP5. Yarım adım dizisiyle step motoru ileri-geri döndür.
from machine import Pin
import time

bobinler = [Pin(2, Pin.OUT), Pin(3, Pin.OUT), Pin(4, Pin.OUT), Pin(5, Pin.OUT)]
DIZI = [[1,0,0,0],[1,1,0,0],[0,1,0,0],[0,1,1,0],[0,0,1,0],[0,0,1,1],[0,0,0,1],[1,0,0,1]]

def adim_at(sayi, yon):
    for k in range(sayi):
        d = DIZI[(k * yon) % 8]
        for i in range(4):
            bobinler[i].value(d[i])
        time.sleep(0.002)

while True:
    print("Ileri")
    adim_at(512, 1)
    time.sleep(0.5)
    print("Geri")
    adim_at(512, -1)
    time.sleep(0.5)
`,
};

function rgbMixer() {
  const { c, b, add, W } = table('uno', CODE.rgbMixer);
  const rgb = add('rgbled', {}, { x: 9, z: -9 });
  ['A0', 'A1', 'A2'].forEach((a, i) => {
    const p = add('potentiometer', { resistance: 10000, position: [80, 40, 20][i] }, { x: -4 + i * 5, z: 10 });
    W(b, '5V', p, 2, 'red');
    W(p, 0, b, 'GND', 'black');
    W(p, 'Orta', b, a, ['red', 'green', 'blue'][i]);
  });
  ['9', '10', '11'].forEach((pin, i) => {
    const r = add('resistor', { resistance: 220 }, { x: 3 + i * 2.5, z: -10 }, 1);
    W(b, pin, r, 0, ['red', 'green', 'blue'][i]);
    W(r, 1, rgb, ['Kırmızı', 'Yeşil', 'Mavi'][i], ['red', 'green', 'blue'][i]);
  });
  W(rgb, 'Ortak', b, 'GND', 'black');
  return c;
}

function ledPin(ctx, pin, color, pos) {
  const { b, add, W } = ctx;
  const r = add('resistor', { resistance: 220 }, { x: pos.x, z: pos.z + 3.5 }, 1);
  const led = add('led', { color }, pos, 1);
  W(b, pin, r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return led;
}

function buttonPin(ctx, pin, pos) {
  const { b, add, W } = ctx;
  const btn = add('button', {}, pos);
  W(b, pin, btn, 0, 'yellow');
  W(btn, 1, b, 'GND', 'black');
  return btn;
}

function reactionGame() {
  const ctx = table('uno', CODE.reaction);
  ledPin(ctx, '13', 'green', { x: 4, z: -10 });
  buttonPin(ctx, '2', { x: 10, z: -9 });
  return ctx.c;
}

function diceGame() {
  const ctx = table('uno', CODE.dice);
  const pos = [
    [-1, -14],
    [3, -14],
    [-1, -10.5],
    [1, -10.5],
    [3, -10.5],
    [-1, -7],
    [3, -7],
  ];
  pos.forEach(([x, z], i) => ledPin(ctx, String(2 + i), 'red', { x: x * 2 + 2, z: z - 2 }));
  buttonPin(ctx, '12', { x: 14, z: -9 });
  return ctx.c;
}

function lm35Thermo() {
  const { c, b, add, W } = table('uno', CODE.lm35);
  const lcd = add('lcd', {}, { x: 3, z: 10 });
  const s = add('lm35', { temperature: 24 }, { x: 10, z: -9 });
  W(b, '5V', lcd, 'VCC', 'red');
  W(b, 'GND', lcd, 'GND', 'black');
  W(b, 'A4', lcd, 'SDA', 'blue');
  W(b, 'A5', lcd, 'SCL', 'yellow');
  W(b, '5V', s, '+Vs', 'red');
  W(s, 'GND', b, 'GND', 'black');
  W(s, 'Vout', b, 'A0', 'green');
  return c;
}

function irrigation() {
  const { c, b, add, W } = table('uno', CODE.irrigation);
  const soil = add('soil', { moisture: 30 }, { x: -6, z: 10 });
  W(b, '5V', soil, 'VCC', 'red');
  W(soil, 'GND', b, 'GND', 'black');
  W(soil, 'AO', b, 'A0', 'green');
  const rl = add('relaymod', { trigger: 'low' }, { x: 4, z: -11 });
  W(b, '7', rl, 'IN', 'yellow');
  W(b, '5V', rl, 'VCC', 'red');
  W(b, 'GND', rl, 'GND', 'black');
  const ps = add('dcsupply', { voltage: 12 }, { x: 13, z: -8 });
  const pump = add('motor', { resistance: 24, ratedPower: 6 }, { x: 13, z: -14 });
  W(ps, '+', rl, 'COM', 'red');
  W(rl, 'NO', pump, 0, 'red');
  W(pump, 1, ps, '−', 'black');
  return c;
}

function smartFan() {
  const { c, b, add, W } = table('uno', CODE.smartFan);
  const dht = add('dht11', { temperature: 30, humidity: 45 }, { x: 10, z: 9 });
  W(b, '5V', dht, 'VCC', 'red');
  W(dht, 'GND', b, 'GND', 'black');
  W(dht, 'DATA', b, '2', 'green');
  const mm = add('mosfetmod', {}, { x: 4, z: -11 });
  W(b, '9', mm, 'SIG', 'orange');
  W(b, '5V', mm, 'VCC', 'red');
  W(b, 'GND', mm, 'GND', 'black');
  const ps = add('dcsupply', { voltage: 12 }, { x: 13, z: -9 });
  const fan = add('fan', {}, { x: 13, z: -15 });
  W(ps, '+', mm, 'VIN', 'red');
  W(ps, '−', mm, 'GNDP', 'black');
  W(mm, 'V+', fan, '+', 'red');
  W(fan, '−', mm, 'V−', 'black');
  return c;
}

function stopwatch() {
  const ctx = table('uno', CODE.stopwatch);
  const { b, add, W } = ctx;
  const tm = add('tm1637', {}, { x: 4, z: -10 });
  W(b, '5V', tm, 'VCC', 'red');
  W(tm, 'GND', b, 'GND', 'black');
  W(b, '2', tm, 'CLK', 'yellow');
  W(b, '3', tm, 'DIO', 'green');
  buttonPin(ctx, '4', { x: -4, z: 10 });
  buttonPin(ctx, '5', { x: 4, z: 10 });
  return ctx.c;
}

function sunTracker() {
  const { c, b, add, W } = table('uno', CODE.sunTracker);
  const sv = add('servo', {}, { x: 9, z: -10 });
  W(b, '5V', sv, '5V', 'red');
  W(sv, 'GND', b, 'GND', 'black');
  W(b, '9', sv, 'SİNYAL', 'orange');
  [
    ['A0', -6, 400],
    ['A1', 2, 20],
  ].forEach(([a, x, lux]) => {
    const ldr = add('ldr', { lux }, { x, z: 9 }, 1);
    const r = add('resistor', { resistance: 10000 }, { x: x + 3, z: 9 }, 1);
    W(b, '5V', ldr, 0, 'red');
    W(ldr, 1, b, a, 'green');
    W(ldr, 1, r, 0, 'green');
    W(r, 1, b, 'GND', 'black');
  });
  return c;
}

function simonGame() {
  const ctx = table('uno', CODE.simon);
  const cols = ['red', 'green', 'blue', 'yellow'];
  [8, 9, 10, 11].forEach((pin, i) => ledPin(ctx, String(pin), cols[i], { x: -2 + i * 3.5, z: -12 }));
  [2, 3, 4, 5].forEach((pin, i) => buttonPin(ctx, String(pin), { x: -4 + i * 4, z: 10 }));
  const bz = ctx.add('buzzer', {}, { x: 13, z: -6 });
  ctx.W(ctx.b, '6', bz, '+', 'orange');
  ctx.W(bz, '−', ctx.b, 'GND', 'black');
  return ctx.c;
}

function morseKey() {
  const ctx = table('uno', CODE.morse);
  ledPin(ctx, '13', 'yellow', { x: 4, z: -10 });
  const bz = ctx.add('buzzer', {}, { x: 10, z: -9 });
  ctx.W(ctx.b, '8', bz, '+', 'orange');
  ctx.W(bz, '−', ctx.b, 'GND', 'black');
  return ctx.c;
}

// ---------------------------------------------------------------- ESP32 ve Pico

function espTouchLamp() {
  const { c, b, add, W } = table('esp32', CODE.espTouch);
  const tc = add('touch', {}, { x: -6, z: 8 });
  W(b, '3V3', tc, 'VCC', 'red');
  W(tc, 'GND', b, 'GND', 'black');
  W(tc, 'SIG', b, 'D4', 'yellow');
  const r = add('resistor', { resistance: 220 }, { x: 6, z: -7 }, 1);
  const led = add('led', { color: 'yellow' }, { x: 6, z: -11 }, 1);
  W(b, 'D23', r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return c;
}

function espBreathing() {
  const { c, b, add, W } = table('esp32', CODE.espBreath);
  const r = add('resistor', { resistance: 100 }, { x: 4, z: -7 }, 1);
  const led = add('led', { color: 'red' }, { x: 4, z: -11 }, 1);
  W(b, 'D18', r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return c;
}

function espRfid() {
  const { c, b, add, W } = table('esp32', CODE.espRfid);
  const rf = add('rc522', { card: 'none' }, { x: 3, z: 10 });
  W(b, '3V3', rf, '3.3V', 'red');
  W(rf, 'GND', b, 'GND', 'black');
  W(b, 'D5', rf, 'SDA', 'yellow');
  W(b, 'D18', rf, 'SCK', 'blue');
  W(b, 'D23', rf, 'MOSI', 'green');
  W(b, 'D19', rf, 'MISO', 'purple');
  W(b, 'D22', rf, 'RST', 'orange');
  const r = add('resistor', { resistance: 220 }, { x: 6, z: -7 }, 1);
  const led = add('led', { color: 'green' }, { x: 6, z: -11 }, 1);
  W(b, 'D2', r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return c;
}

// ---------------------------------------------------------------- ESP32 Wi-Fi (v1.17)

const ex = (id) => EXAMPLES.find((e) => e.id === id).code;

/** Web sunucusu: kartın sayfasındaki AÇ/KAPA bağlantıları D23'teki LED'i sürer */
function espWebLed() {
  const { c, b, add, W } = table('esp32', ex('esp-web-led'));
  const r = add('resistor', { resistance: 220 }, { x: 6, z: -7 }, 1);
  const led = add('led', { color: 'green' }, { x: 6, z: -11 }, 1);
  W(b, 'D23', r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return c;
}

/** Web termometre: DHT11 ölçümü sayfada fetch() ile canlı güncellenir */
function espWebThermo() {
  const { c, b, add, W } = table('esp32', ex('esp-web-sensor'));
  const dht = add('dht11', { temperature: 24, humidity: 45 }, { x: 6, z: -8 });
  W(b, '3V3', dht, 'VCC', 'red');
  W(dht, 'GND', b, 'GND', 'black');
  W(dht, 'DATA', b, 'D4', 'green');
  return c;
}

/** MQTT: buton durumu yayınlanır, ev/led konusundaki ac/kapa mesajları LED'i sürer */
function espMqtt() {
  const { c, b, add, W } = table('esp32', ex('esp-mqtt'));
  const btn = add('button', {}, { x: -4, z: 9 });
  W(b, 'D4', btn, 0, 'blue');
  W(btn, 1, b, 'GND', 'black');
  const r = add('resistor', { resistance: 220 }, { x: 6, z: -7 }, 1);
  const led = add('led', { color: 'blue' }, { x: 6, z: -11 }, 1);
  W(b, 'D23', r, 1, 'orange');
  W(r, 0, led, 'Anot', 'orange');
  W(led, 'Katot', b, 'GND', 'black');
  return c;
}

function picoOled() {
  const { c, b, add, W } = table('pico', CODE.picoOled);
  const ol = add('oled', {}, { x: 3, z: 9 });
  W(b, '3V3', ol, 'VCC', 'red');
  W(ol, 'GND', b, 'GND', 'black');
  W(b, 'GP4', ol, 'SDA', 'blue');
  W(b, 'GP5', ol, 'SCL', 'yellow');
  const dht = add('dht11', { temperature: 22, humidity: 50 }, { x: 10, z: -8 });
  W(b, '3V3', dht, 'VCC', 'red');
  W(dht, 'GND', b, 'GND', 'black');
  W(dht, 'DATA', b, 'GP15', 'green');
  return c;
}

function picoLevelBar() {
  const { c, b, add, W } = table('pico', CODE.picoBar);
  const pot = add('potentiometer', { resistance: 10000, position: 60 }, { x: 2, z: 9 });
  W(b, '3V3', pot, 2, 'red');
  W(pot, 0, b, 'GND', 'black');
  W(pot, 'Orta', b, 'GP26', 'green');
  const np = add('neopixel', { count: 8, shape: 'ring' }, { x: 6, z: -8 });
  W(b, 'VBUS', np, '5V', 'red');
  W(np, 'GND', b, 'GND', 'black');
  W(b, 'GP16', np, 'DIN', 'green');
  return c;
}

function picoStepper() {
  const { c, b, add, W } = table('pico', CODE.picoStepper);
  const st = add('stepper', {}, { x: 4, z: -8 });
  W(b, 'VBUS', st, '+5V', 'red');
  W(st, 'GND', b, 'GND', 'black');
  ['GP2', 'GP3', 'GP4', 'GP5'].forEach((g, i) => W(b, g, st, `IN${i + 1}`, ['blue', 'purple', 'yellow', 'orange'][i]));
  return c;
}

export const MORE_PROJECTS = [
  { group: 'Analog devreler', name: 'Gecikmeli kapanan merdiven lambası', build: delayLamp },
  { group: 'Analog devreler', name: 'İki transistörlü flaşör (astable multivibratör)', build: astableFlasher },
  { group: 'Analog devreler', name: 'Karanlıkta yanan lamba (LDR + transistör)', build: darkLamp },
  { group: 'Analog devreler', name: 'Dokunmatik anahtar (Darlington)', build: touchSwitch },
  { group: 'Analog devreler', name: 'Sıcaklık alarmı (NTC + LM358)', build: ntcAlarm },
  { group: 'Analog devreler', name: '555 ile motor hız kontrolü (PWM)', build: pwmMotor },
  { group: 'Analog devreler', name: 'Koşan ışık (555 + CD4017)', build: runningLight },
  { group: 'Analog devreler', name: 'Ayarlı güç kaynağı (LM317)', build: lm317Supply },
  { group: 'Analog devreler', name: 'Su seviyesi uyarıcı (şamandıra)', build: waterLevel },
  { group: 'Arduino oyun ve otomasyon', name: 'RGB renk karıştırıcı', build: rgbMixer },
  { group: 'Arduino oyun ve otomasyon', name: 'Reaksiyon süresi oyunu', build: reactionGame },
  { group: 'Arduino oyun ve otomasyon', name: 'Elektronik zar', build: diceGame },
  { group: 'Arduino oyun ve otomasyon', name: 'Termometre (LM35 + LCD)', build: lm35Thermo },
  { group: 'Arduino oyun ve otomasyon', name: 'Otomatik bitki sulama', build: irrigation },
  { group: 'Arduino oyun ve otomasyon', name: 'Akıllı fan (DHT11 + MOSFET)', build: smartFan },
  { group: 'Arduino oyun ve otomasyon', name: 'Kronometre (TM1637)', build: stopwatch },
  { group: 'Arduino oyun ve otomasyon', name: 'Işık takip eden servo', build: sunTracker },
  { group: 'Arduino oyun ve otomasyon', name: 'Simon hafıza oyunu', build: simonGame },
  { group: 'Arduino oyun ve otomasyon', name: 'Mors kodu çalıcı', build: morseKey },
  { group: 'ESP32 ve Pico', name: 'ESP32 dokunmatik lamba', build: espTouchLamp },
  { group: 'ESP32 ve Pico', name: 'ESP32 nefes alan LED', build: espBreathing },
  { group: 'ESP32 ve Pico', name: 'ESP32 RFID yoklama', build: espRfid },
  { group: 'ESP32 ve Pico', name: 'ESP32 web sunucuyla LED', build: espWebLed },
  { group: 'ESP32 ve Pico', name: 'ESP32 web termometre (DHT11)', build: espWebThermo },
  { group: 'ESP32 ve Pico', name: 'ESP32 MQTT ile uzaktan kontrol', build: espMqtt },
  { group: 'ESP32 ve Pico', name: 'Pico hava istasyonu (OLED)', build: picoOled },
  { group: 'ESP32 ve Pico', name: 'Pico NeoPixel seviye göstergesi', build: picoLevelBar },
  { group: 'ESP32 ve Pico', name: 'Pico step motor', build: picoStepper },
];
