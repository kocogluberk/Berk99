// Drone devre projeleri: itki test standı (potla gaz, HX711 ile itki) ve ESC kalibrasyonu.
import { Circuit } from './circuit.js';
import { COLORS } from './presets.js';

export const DRONE_CODE = {
  thrust: `// Drone motoru itki test standı
// Pot → gaz (1000–2000 µs) → ESC → fırçasız motor; yük hücresi (HX711) itkiyi gram olarak ölçer.
// Seri çizicide gaz–itki eğrisini izle. Pervaneyi ilk denemede takma!
#include <Servo.h>
#include <HX711.h>

Servo esc;
HX711 tarti;
const int POT = A0, ESC_PIN = 9, DT = 3, SCK = 2;
const float KATSAYI = 420.0;      // ham değer / gram (bilinen ağırlıkla bul)

void setup() {
  Serial.begin(115200);
  esc.attach(ESC_PIN);
  esc.writeMicroseconds(1000);     // ESC silahlanması: açılışta gaz en düşükte
  tarti.begin(DT, SCK);
  tarti.set_scale(KATSAYI);
  delay(1500);                      // ESC "bip bip" — silahlandı
  tarti.tare(10);                   // motor dururken sıfırla
  Serial.println("gaz_yuzde itki_g");
}

void loop() {
  int us = map(analogRead(POT), 0, 1023, 1000, 2000);
  esc.writeMicroseconds(us);
  float itki = tarti.get_units(4);  // 4 örnek ortalaması (titreşim)
  Serial.print("gaz:");
  Serial.print((us - 1000) / 10);
  Serial.print(" itki_g:");
  Serial.println(itki, 0);
  delay(100);
}
`,
  calib: `// ESC kalibrasyonu ve Servo kütüphanesiyle gaz
// ESC'ye en yüksek ve en düşük darbe genişliğini öğretir, sonra gazı yavaşça artırır.
// Gerçekte: pervaneyi sök, önce Arduino'yu çalıştır, SONRA pili tak.
#include <Servo.h>

Servo esc;
const int ESC_PIN = 9, BUTON = 4;

void setup() {
  Serial.begin(9600);
  pinMode(BUTON, INPUT_PULLUP);
  esc.attach(ESC_PIN);
  Serial.println("1) En yuksek gaz (2000 us) gonderiliyor...");
  esc.writeMicroseconds(2000);      // açılışta tam gaz → ESC kalibrasyon kipine girer
  delay(2000);
  Serial.println("2) En dusuk gaz (1000 us): kalibrasyon kaydedilir");
  esc.writeMicroseconds(1000);
  delay(2500);
  Serial.println("3) Hazir. Butona basinca gaz %10 artar (en fazla %60).");
}

int gaz = 0;                         // %

void loop() {
  if (digitalRead(BUTON) == LOW) {
    gaz += 10;
    if (gaz > 60) gaz = 0;
    Serial.print("Gaz: %");
    Serial.println(gaz);
    delay(300);                      // tuş sıçraması
  }
  esc.writeMicroseconds(1000 + gaz * 10);
  delay(20);
}
`,
};

function stand(code, withScale) {
  const c = new Circuit();
  const b = c.addComponent('uno', { code }, { x: 0, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  const W = (a, bb, col) => c.addWire(a, bb, COLORS[col] ?? col);
  const bat = c.addComponent('lipo4s', { voltage: 16.0 }, { x: 16, z: 14 });
  const esc = c.addComponent('esc', {}, { x: 16, z: -2 });
  const mot = c.addComponent('bldc', { motor: 'm2207a', prop: 'p5' }, { x: 32, z: -4 });
  W(P(bat, '+'), P(esc, 'B+'), 'red');
  W(P(bat, '−'), P(esc, 'B−'), 'black');
  W(P(b, '9'), P(esc, 'SİN'), 'white');
  W(P(b, 'GND'), P(esc, 'GND'), 'black');
  for (const ph of ['A', 'B', 'C']) W(P(esc, ph), P(mot, ph), 'black');
  if (withScale) {
    const hx = c.addComponent('hx711', {}, { x: -12, z: -10 });
    W(P(b, '5V'), P(hx, 'VCC'), 'red');
    W(P(b, 'GND'), P(hx, 'GND'), 'black');
    W(P(b, '3'), P(hx, 'DT'), 'green');
    W(P(b, '2'), P(hx, 'SCK'), 'yellow');
    const pot = c.addComponent('potentiometer', { position: 0 }, { x: -8, z: 12 });
    pot.label = 'Gaz';
    W(P(b, '5V'), P(pot, '3'), 'red');
    W(P(b, 'GND'), P(pot, '1'), 'black');
    W(P(b, 'A0'), P(pot, 'Orta'), 'orange');
  } else {
    const btn = c.addComponent('button', {}, { x: -8, z: 12 });
    W(P(b, '4'), { id: btn.id, t: 0 }, 'blue');
    W(P(b, 'GND'), { id: btn.id, t: 1 }, 'black');
  }
  return c;
}

const thrustStand = () => stand(DRONE_CODE.thrust, true);
const escCalib = () => stand(DRONE_CODE.calib, false);

const G = 'Drone';
export const DRONE_PROJECTS = [
  { group: G, name: 'Drone motoru itki test standı', build: thrustStand },
  { group: G, name: 'ESC kalibrasyonu ve Servo ile gaz', build: escCalib },
];

const M = (lvl, desc, lesson) => ({ lvl, desc, lesson });
export const DRONE_META = {
  'Drone motoru itki test standı': M(
    3,
    "Potansiyometre ESC'ye 1000–2000 µs gaz verir; 2207 motor + 5\" pervanenin itkisini HX711 yük hücresi gram olarak ölçer. Seri çizicide gaz–itki eğrisini çiz, verimi (g/W) hesapla.",
    'l21-itki',
  ),
  'ESC kalibrasyonu ve Servo ile gaz': M(
    2,
    "ESC açılışta tam gaz görünce kalibrasyon kipine girer; sonra en düşük gazı kaydeder. Servo kütüphanesinin writeMicroseconds() komutuyla gazı adım adım artır.",
    'l21-kv',
  ),
};
