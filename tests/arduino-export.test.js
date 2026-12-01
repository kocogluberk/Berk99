// Gerçek karta yükleme: çizim hazırlama
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareSketch, sketchName } from '../src/mcu/arduinoExport.js';
import { EXAMPLES } from '../src/mcu/examples.js';
import { PRESETS } from '../src/presets.js';

test('kütüphane sınıfları doğru #include ve kütüphane adlarını getirir', () => {
  const code = 'Servo s;\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nvoid setup(){ s.attach(9); lcd.init(); }\nvoid loop(){}';
  const r = prepareSketch(code, 'uno');
  assert.equal(r.fqbn, 'arduino:avr:uno');
  assert.match(r.ino, /#include <Servo\.h>/);
  assert.match(r.ino, /#include <Wire\.h>/);
  assert.match(r.ino, /#include <LiquidCrystal_I2C\.h>/);
  assert.deepEqual(r.libs.sort(), ['LiquidCrystal I2C', 'Servo']);
  assert.equal(r.errors.length, 0);
});

test('var olan #include tekrarlanmaz; yorum/metin içindeki adlar sayılmaz', () => {
  const code = '#include <Servo.h>\n// DHT kullanmıyoruz\nServo s; void setup(){ Serial.println("DHT yok"); }\nvoid loop(){}';
  const r = prepareSketch(code, 'uno');
  assert.equal((r.ino.match(/#include <Servo\.h>/g) || []).length, 1);
  assert.ok(!r.libs.includes('DHT sensor library'));
});

test('uyarılar ve hatalar: printf, setup/loop eksikliği, desteklenmeyen kartlar', () => {
  assert.ok(prepareSketch('void setup(){Serial.printf("%d",1);}\nvoid loop(){}', 'uno').warnings.some((w) => /printf/.test(w)));
  assert.ok(prepareSketch('int x;', 'uno').errors.length >= 2);
  assert.ok(prepareSketch('print(1)', 'pico').errors.length === 1);
  assert.equal(prepareSketch('void setup(){}\nvoid loop(){}', 'nano', { cpu: 'atmega328old' }).fqbn, 'arduino:avr:nano:cpu=atmega328old');
});

test('tüm Arduino örnekleri ve proje kodları hatasız hazırlanır', () => {
  const codes = [...EXAMPLES.filter((e) => e.boards.includes('arduino')).map((e) => e.code)];
  for (const p of PRESETS.filter((q) => q.build)) for (const c of p.build().components) if (c.type === 'uno' || c.type === 'nano') codes.push(c.props.code);
  assert.ok(codes.length > 10);
  for (const code of codes) {
    const r = prepareSketch(code, 'uno');
    assert.equal(r.errors.length, 0, code.slice(0, 80));
    assert.ok(r.ino.endsWith(code.replace(/\r\n?/g, '\n')));
  }
});

test('çizim adı güvenli', () => {
  assert.equal(sketchName('UNO1'), 'UNO1');
  assert.equal(sketchName('Işık kartı!'), 'Isik_karti_');
  assert.match(sketchName('1abc'), /^d_/);
});
