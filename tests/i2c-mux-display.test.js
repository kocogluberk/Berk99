// TCA9548A I2C çoklayıcının arkasındaki ekranlar: LCD (PCF8574), OLED (SSD1306, SH1106); Arduino, MicroPython ve Raspberry Pi
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Circuit } from '../src/circuit.js';
import { Simulation } from '../src/sim/simulation.js';

const T = (c, k, n) => ({ id: k.id, t: c.terminalsOf(k).findIndex((q) => q.name === n) });
const W = (c, a, x, b, y) => c.addWire(T(c, a, x), T(c, b, y));
const steps = (s, sec) => {
  for (let i = 0; i < Math.round(sec * 60); i++) s.advance(1 / 60);
};

const PINS = { uno: ['A4', 'A5', '5V'], esp32: ['D21', 'D22', '3V3'], pico: ['GP4', 'GP5', '3V3'], rpi4: ['GPIO2', 'GPIO3', '3V3'] };

/** Kart + TCA9548A + kanallara bağlı modüller: mods = [[tür, kanal, özellikler]]; kanal null: doğrudan karta */
function rig(board, code, mods, muxVcc = PINS[board][2]) {
  const c = new Circuit();
  const u = c.addComponent(board, { code }, { x: -25, z: 0 });
  const m = c.addComponent('tca9548a', {}, { x: 0, z: 0 });
  const [sda, scl, v] = PINS[board];
  W(c, u, muxVcc, m, 'VIN');
  W(c, u, 'GND', m, 'GND');
  W(c, u, sda, m, 'SDA');
  W(c, u, scl, m, 'SCL');
  const parts = mods.map(([type, ch, props], i) => {
    const p = c.addComponent(type, props || {}, { x: 14 + i * 12, z: 10 });
    const names = c.terminalsOf(p).map((q) => q.name);
    W(c, u, type === 'lcd' ? { pico: 'VBUS' }[board] ?? '5V' : v, p, names.includes('VCC') ? 'VCC' : 'VDD');
    W(c, u, 'GND', p, 'GND');
    W(c, ...(ch == null ? [u, sda] : [m, `SD${ch}`]), p, 'SDA');
    W(c, ...(ch == null ? [u, scl] : [m, `SC${ch}`]), p, names.includes('SCL') ? 'SCL' : 'SCK');
    return p;
  });
  const s = new Simulation(c);
  const st = (k) => s.states.get(k.id);
  return {
    c, u, m, s, st, parts,
    serial: () => st(u).serial.join('\n'),
    err: () => st(u).error?.message ?? null,
    lcd: (k) => st(k).rows.map((r) => r.trimEnd()),
    oled: (k) => st(k).ops.filter((o) => o.op === 'text').map((o) => o.s).join(''),
  };
}
const SEL = `#include <Wire.h>
void kanal(byte m) { Wire.beginTransmission(0x70); Wire.write(m); Wire.endTransmission(); }
`;

const OLED2 = `${SEL}#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);
int n = 0;
void yaz(byte m, const char* s) {
  kanal(m); ekran.clearDisplay(); ekran.setCursor(0, 0); ekran.setTextColor(SSD1306_WHITE); ekran.print(s); ekran.display();
}
void setup() {
  Serial.begin(9600); Wire.begin();
  kanal(1); Serial.println(ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C));
  kanal(8); Serial.println(ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C));
  yaz(1, "SOL"); yaz(8, "SAG");
}
void loop() { delay(500); n++; yaz(8, n == 1 ? "BIR" : "COK"); }`;

test('iki OLED, aynı adres (0x3C), ayrı kanallar: farklı içerik', () => {
  const r = rig('uno', OLED2, [['oled', 0], ['oled', 3]]);
  const [a, b] = r.parts;
  steps(r.s, 0.3);
  assert.equal(r.err(), null);
  assert.equal(r.serial(), '1\n1');
  assert.equal(r.oled(a), 'SOL');
  assert.equal(r.oled(b), 'SAG');
  steps(r.s, 0.5);
  assert.equal(r.oled(a), 'SOL', 'seçilmeyen kanal eski görüntüsünü korur');
  assert.equal(r.oled(b), 'BIR');
});

test('iki LCD, aynı adres (0x27), ayrı kanallar; iki kanal birden açıkken ikisi de yazar', () => {
  const r = rig('uno', `${SEL}#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
void setup() {
  Wire.begin();
  kanal(1); lcd.init(); lcd.backlight();
  kanal(4); lcd.init(); lcd.backlight();
  kanal(1); lcd.setCursor(0, 0); lcd.print("Sicaklik 24");
  kanal(4); lcd.setCursor(2, 1); lcd.print("Nem 40");
}
void loop() { delay(500); kanal(5); lcd.clear(); lcd.print("ORTAK"); while (1) delay(100); }`, [['lcd', 0], ['lcd', 2]]);
  const [a, b] = r.parts;
  steps(r.s, 0.3);
  assert.equal(r.err(), null);
  assert.deepEqual(r.lcd(a), ['Sicaklik 24', '']);
  assert.deepEqual(r.lcd(b), ['', '  Nem 40']);
  assert.ok(r.st(a).bl && r.st(b).bl);
  steps(r.s, 0.5);
  assert.deepEqual(r.lcd(a), ['ORTAK', '']);
  assert.deepEqual(r.lcd(b), ['ORTAK', '']);
});

test('kanal seçilmemişse ekrana ulaşılamaz ve ipucu yazılır', () => {
  const r = rig('uno', `#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <Adafruit_SSD1306.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
Adafruit_SSD1306 ekran(128, 64, &Wire, -1);
void setup() {
  Serial.begin(9600); Wire.begin();
  lcd.init(); lcd.print("X");
  Serial.println(ekran.begin(SSD1306_SWITCHCAPVCC, 0x3C)); ekran.print("Y"); ekran.display();
  Wire.beginTransmission(0x27); Serial.println(Wire.endTransmission());
  Wire.beginTransmission(0x70); Serial.println(Wire.endTransmission());
}
void loop() {}`, [['lcd', 0], ['oled', 1]]);
  const [lcd, oled] = r.parts;
  steps(r.s, 0.3);
  assert.equal(r.err(), null);
  assert.match(r.serial(), /LCD \(0x27\) bulunamadı: ekran I2C çoklayıcının \(TCA9548A\) arkasında, önce kanalını seç/);
  assert.match(r.serial(), /OLED \(0x3C\) bulunamadı: .*kanalını seç/);
  assert.match(r.serial(), /^0\n2\n0$/m, 'begin() = 0, ekran NACK, çoklayıcı ACK');
  assert.deepEqual(r.lcd(lcd).filter(Boolean), []);
  assert.equal(r.oled(oled), '');
});

test('yanlış kanal ekrana yazmaz; doğrudan bağlı ekran eskisi gibi çalışır', () => {
  const r = rig('uno', `${SEL}#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
void setup() { Wire.begin(); kanal(1); lcd.init(); lcd.print("A"); kanal(2); lcd.print("B"); }
void loop() {}`, [['lcd', 0], ['lcd', null, { addr: 0x3f }]]);
  steps(r.s, 0.3);
  assert.equal(r.lcd(r.parts[0])[0], 'A');
  const d = rig('uno', `#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
void setup() { lcd.init(); lcd.backlight(); lcd.print("Merhaba"); }
void loop() {}`, [['lcd', null]]);
  steps(d.s, 0.3);
  assert.equal(d.lcd(d.parts[0])[0], 'Merhaba');
  assert.equal(d.serial(), '');
});

test('TCA9548A kütüphanesi, SH1106 ekranlar ve kanal arkasındaki sensör', () => {
  const r = rig('esp32', `#include <Wire.h>
#include <TCA9548A.h>
#include <BH1750.h>
#include <Adafruit_SH110X.h>
TCA9548A mux; BH1750 isik;
Adafruit_SH1106G a(128, 64, &Wire, -1);
Adafruit_SH1106G b(128, 64, &Wire, -1);
void setup() {
  Serial.begin(115200); Wire.begin(); mux.begin(Wire); mux.closeAll();
  Serial.println(isik.begin());
  mux.openChannel(5); Serial.println(isik.begin()); Serial.println(isik.readLightLevel()); mux.closeChannel(5);
  mux.openChannel(1); a.begin(0x3C, true); a.setTextColor(SH110X_WHITE); a.print("BIR"); a.display(); mux.closeChannel(1);
  mux.openChannel(2); b.begin(0x3C, true); b.setTextColor(SH110X_WHITE); b.print("IKI"); b.display(); mux.closeChannel(2);
}
void loop() {}`, [['sh1106', 1], ['sh1106', 2], ['bh1750', 5, { lux: 300 }]]);
  const [a, b] = r.parts;
  steps(r.s, 0.4);
  assert.equal(r.err(), null);
  assert.equal(r.serial(), '0\n1\n300.00');
  const txt = (k) => JSON.stringify(r.st(k).gfx?.shown ?? []);
  assert.match(txt(a), /BIR/);
  assert.doesNotMatch(txt(a), /IKI/);
  assert.match(txt(b), /IKI/);
  assert.doesNotMatch(txt(b), /BIR/);
});

test('RST LOW olunca kanallar kapanır', () => {
  const r = rig('uno', `${SEL}#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);
void setup() {
  Serial.begin(9600); Wire.begin(); pinMode(7, OUTPUT); digitalWrite(7, HIGH); delay(20);
  kanal(1); lcd.init(); lcd.print("ON");
  digitalWrite(7, LOW); delay(50); digitalWrite(7, HIGH); delay(50);
  lcd.print("XX");
  Wire.beginTransmission(0x27); Serial.println(Wire.endTransmission());
}
void loop() {}`, [['lcd', 0]]);
  W(r.c, r.u, '7', r.m, 'RST');
  r.s.changed();
  steps(r.s, 0.5);
  assert.equal(r.err(), null);
  assert.equal(r.lcd(r.parts[0])[0], 'ON');
  assert.equal(r.serial(), '2');
  assert.equal(r.st(r.m).mask, 0);
});

test('Pico MicroPython: ssd1306 ve i2c_lcd kanal üzerinden', () => {
  const r = rig('pico', `from machine import Pin, I2C
import ssd1306
from i2c_lcd import I2cLcd
i2c = I2C(0, sda=Pin(4), scl=Pin(5))
print(i2c.scan())
def kanal(m):
    i2c.writeto(0x70, bytes([m]))
kanal(1)
print(i2c.scan())
sol = ssd1306.SSD1306_I2C(128, 64, i2c)
sol.text("SOL", 0, 0)
sol.show()
kanal(2)
sag = ssd1306.SSD1306_I2C(128, 64, i2c)
sag.text("SAG", 0, 0)
sag.show()
i2c.writeto(0x70, b'\\x04')
lcd = I2cLcd(i2c, 0x27, 2, 16)
lcd.putstr("Pico")
print(i2c.readfrom(0x70, 1)[0])
kanal(0)
i2c.writeto(0x3C, b'\\x00')`, [['oled', 0], ['oled', 1], ['lcd', 2]]);
  const [a, b, l] = r.parts;
  steps(r.s, 0.5);
  assert.equal(r.oled(a), 'SOL');
  assert.equal(r.oled(b), 'SAG');
  assert.equal(r.lcd(l)[0], 'Pico');
  assert.match(r.serial(), /^\[112\]\n\[60, 112\]\n4/);
  assert.match(r.err() ?? '', /EIO.*0x3C/, 'kanal kapalı: ekran yanıt vermez');
});

test('Raspberry Pi: smbus ile kanal seçimi, RPLCD ekranları', () => {
  const r = rig('rpi4', `from smbus2 import SMBus
from RPLCD.i2c import CharLCD
bus = SMBus(1)
bus.write_byte(0x70, 1)
a = CharLCD('PCF8574', 0x27, cols=16, rows=2)
a.write_string('Birinci')
bus.write_byte(0x70, 2)
b = CharLCD('PCF8574', 0x27, cols=16, rows=2)
b.write_string('Ikinci')
print(bus.read_byte(0x70))`, [['lcd', 0], ['lcd', 1]]);
  steps(r.s, 0.5);
  assert.equal(r.err(), null);
  assert.equal(r.lcd(r.parts[0])[0], 'Birinci');
  assert.equal(r.lcd(r.parts[1])[0], 'Ikinci');
  assert.equal(r.serial(), '2');
});

test('seviye dönüştürücü üzerinden gelen çoklayıcı arkasındaki OLED (ESP32 3,3 V ↔ 5 V)', () => {
  const c = new Circuit();
  const u = c.addComponent('esp32', { code: OLED2 }, { x: -25, z: 0 });
  const ls = c.addComponent('levelshift', {}, { x: -8, z: 0 });
  const m = c.addComponent('tca9548a', {}, { x: 5, z: 0 });
  const o = c.addComponent('oled', {}, { x: 20, z: 0 });
  const v = c.addComponent('dcsupply', { voltage: 5 }, { x: -25, z: 20 });
  W(c, u, '3V3', ls, 'LV');
  W(c, v, '+', ls, 'HV');
  W(c, v, '−', ls, 'GND');
  W(c, v, '−', u, 'GND');
  W(c, u, 'D21', ls, 'LV1');
  W(c, u, 'D22', ls, 'LV2');
  W(c, ls, 'HV1', m, 'SDA');
  W(c, ls, 'HV2', m, 'SCL');
  for (const k of [m, o]) {
    W(c, v, '+', k, k === m ? 'VIN' : 'VCC');
    W(c, v, '−', k, 'GND');
  }
  W(c, m, 'SD0', o, 'SDA');
  W(c, m, 'SC0', o, 'SCL');
  const s = new Simulation(c);
  steps(s, 0.3);
  assert.equal(s.states.get(u.id).error, null);
  assert.match(JSON.stringify(s.states.get(o.id).ops), /SOL/);
});
