// p6b proje partisi: Arduino, Raspberry Pi, ESP32 ve Pico, Arduino oyun ve otomasyon gruplarına beşer kodlu proje.
// Her proje hatasız çalışır, hiçbir parça yanmaz ve en az bir davranışı (seri çıktı, pin, parça durumu) doğrulanır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTS as P6B, META as P6B_META, EN } from '../src/presets-p6b.js';
import { PROJECTS, META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const GROUPS = ['Arduino', 'Raspberry Pi', 'ESP32 ve Pico', 'Arduino oyun ve otomasyon'];

function setup(name) {
  const p = P6B.find((q) => q.name === name);
  assert.ok(p, name);
  const c = p.build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const board = c.components.find((x) => getPart(x.type).board);
  const st = () => sim.states.get(board.id);
  const serial = () => st().serial;
  const has = (s) => serial().some((l) => String(l).includes(s));
  const noErr = () => assert.equal(st().error, null, st().error?.message);
  const R = (comp) => sim.result.comp.get(comp.id);
  const I = (comp) => Math.abs(R(comp)?.I ?? 0);
  const ledOn = (led) => I(led) > 0.003;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const press = (btn, s = 0.2) => {
    set(btn, { pressed: true });
    run(s);
    set(btn, { pressed: false });
    run(s);
  };
  const send = (text) => (st().rt.rxSet ? st().rt.rxSet(text) : st().rx.push(...text));
  const tone = (g) => st().rt.pin(g).tone;
  const angle = (sv) => R(sv).angle;
  /** Koşul sağlanana kadar (en çok s saniye) ilerle */
  const until = (f, s) => {
    for (let k = 0; k < s * 60 && !f(); k++) sim.advance(1 / 60);
    return f();
  };
  const log = () => serial().join(' | ');
  return { c, sim, find, run, serial, has, noErr, R, I, ledOn, set, press, send, tone, angle, until, log };
}

const near = (a, b, tol, m = '') => assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b} (±%${tol * 100})`);

test('p6b: 4 grupta beşer proje, adlar benzersiz, META/EN eksiksiz, dersler var', () => {
  assert.equal(P6B.length, 20);
  for (const g of GROUPS) assert.equal(P6B.filter((p) => p.group === g).length, 5, g);
  const all = PROJECTS.map((p) => p.name);
  assert.equal(new Set(all).size, all.length, 'tüm proje adları benzersiz');
  const lessons = new Set(LESSONS.map((l) => l.id));
  for (const p of P6B) {
    assert.ok(all.includes(p.name), `${p.name} katalogda`);
    const m = P6B_META[p.name];
    assert.ok(m && META[p.name], `${p.name} META`);
    assert.ok([1, 2, 3].includes(m.lvl), `${p.name} lvl`);
    assert.ok(m.desc.length > 20, `${p.name} desc`);
    if (m.lesson) assert.ok(lessons.has(m.lesson), `${p.name}: ders ${m.lesson} yok`);
    assert.ok(EN[p.name], `${p.name} EN ad`);
    assert.ok(EN[m.desc], `${p.name} EN açıklama`);
  }
});

test('p6b: hepsi 2 sn hatasız çalışır, hiçbir parça yanmaz', () => {
  for (const p of P6B) {
    const x = setup(p.name);
    x.run(2);
    x.noErr();
    const burned = x.c.components.filter((k) => k.props.burned || k.props.blown);
    assert.equal(burned.length, 0, `${p.name}: yanan parça ${burned.map((k) => k.type).join(',')}`);
    assert.ok(x.serial().length > 0, `${p.name}: seri çıktı yok`);
  }
});

// ---------------------------------------------------------------- Arduino

test('LED bar voltmetre: 3 V’ta 3 LED, tam turda 5 LED', () => {
  const x = setup('LED bar voltmetre (5 LED)');
  x.run(0.5);
  const leds = [0, 1, 2, 3, 4].map((i) => x.find('led', i));
  assert.deepEqual(leds.map(x.ledOn), [true, true, true, false, false]);
  assert.ok(x.has('Gerilim: 3.00 V  LED: 3'), x.log());
  x.set(x.find('potentiometer'), { position: 100 });
  x.run(0.5);
  assert.ok(leds.every(x.ledOn));
  assert.ok(x.has('LED: 5'));
  x.noErr();
});

test('butonla sayaç: 5 basışta sayaç 5, LED yanar', () => {
  const x = setup('Butonla sayaç (debounce)');
  x.run(0.2);
  const btn = x.find('button');
  for (let i = 0; i < 4; i++) x.press(btn);
  assert.ok(x.has('Sayac: 4') && !x.ledOn(x.find('led')), x.log());
  x.press(btn);
  assert.ok(x.has('Sayac: 5') && x.has("5'in kati!"), x.log());
  assert.ok(!x.has('Sayac: 6'), 'tek basış bir kez sayılmalı');
  assert.ok(x.ledOn(x.find('led')));
  x.noErr();
});

test('NTC termometre: 25 °C ve 40 °C doğru ölçülür, sıcakta LED yanar', () => {
  const x = setup('NTC ile dijital termometre');
  const temp = () => Number(/Sicaklik: (-?[\d.]+)/.exec(x.serial().at(-1))[1]);
  x.run(1);
  near(temp(), 25, 0.03, '25 °C');
  assert.ok(!x.ledOn(x.find('led')));
  x.set(x.find('ntc'), { temperature: 40 });
  x.run(1);
  near(temp(), 40, 0.03, '40 °C');
  assert.ok(x.ledOn(x.find('led')));
  x.noErr();
});

test('PIR alarmı: hareket gelince buzzer 1 kHz öter, olay sayılır', () => {
  const x = setup('PIR hareket alarmı (LED + buzzer)');
  x.run(0.5);
  assert.equal(x.tone(8), 0);
  x.set(x.find('pir'), { motion: true });
  x.run(0.5);
  assert.ok(x.has('Hareket algilandi! Olay: 1'), x.log());
  assert.equal(x.tone(8), 1000);
  assert.ok(x.R(x.find('buzzer')).sounding);
  x.set(x.find('pir'), { motion: false });
  x.run(6);
  assert.ok(x.has('Alarm sustu'));
  assert.equal(x.tone(8), 0);
  x.noErr();
});

test('gece lambası: karanlıkta yanar, aydınlıkta söner', () => {
  const x = setup('Arduino gece lambası (LDR + histerezis)');
  const led = x.find('led');
  x.run(0.5);
  assert.ok(!x.ledOn(led));
  x.set(x.find('ldr'), { lux: 1 });
  x.run(0.7);
  assert.ok(x.ledOn(led) && x.has('Karanlik'), x.log());
  x.set(x.find('ldr'), { lux: 300 });
  x.run(0.7);
  assert.ok(!x.ledOn(led) && x.has('Aydinlik'));
  x.noErr();
});

// ---------------------------------------------------------------- Raspberry Pi

test('Pi trafik ışığı: önce kırmızı, sonra yeşil', () => {
  const x = setup('Pi trafik ışığı (gpiozero)');
  const [r, y, g] = [0, 1, 2].map((i) => x.find('led', i));
  x.run(1);
  assert.deepEqual([r, y, g].map(x.ledOn), [true, false, false]);
  x.run(2.5); // 3,5 sn: kırmızı + sarı
  assert.deepEqual([r, y, g].map(x.ledOn), [true, true, false]);
  x.run(1.5); // 5 sn: yeşil
  assert.deepEqual([r, y, g].map(x.ledOn), [false, false, true]);
  assert.ok(x.has('YESIL - gec'));
  x.noErr();
});

test('Pi hareket alarmı: PIR tetiklenince buzzer ve LED açılır', () => {
  const x = setup('Pi hareket alarmı (PIR + buzzer)');
  x.run(0.5);
  assert.ok(!x.R(x.find('buzzer')).sounding);
  x.set(x.find('pir'), { motion: true });
  x.run(0.5);
  assert.ok(x.has('Hareket! Olay 1'), x.log());
  assert.ok(x.R(x.find('buzzer')).sounding);
  assert.ok(x.ledOn(x.find('led')));
  x.noErr();
});

test('Pi servo kilit: basınca 90°, tekrar basınca 0°', () => {
  const x = setup('Pi butonlu servo kilit (AngularServo)');
  const sv = x.find('servo');
  x.run(1);
  assert.ok(x.angle(sv) < 5, `başta ${x.angle(sv)}`);
  x.press(x.find('button'), 0.3);
  x.run(1);
  assert.ok(Math.abs(x.angle(sv) - 90) < 5, `kilitli ${x.angle(sv)}`);
  assert.ok(x.has('Kilitlendi') && x.ledOn(x.find('led')));
  x.press(x.find('button'), 0.3);
  x.run(1);
  assert.ok(x.angle(sv) < 5 && x.has('Kilit acildi'));
  x.noErr();
});

test('Pi LCD termometre: LCD’de sıcaklık ve nem', () => {
  const x = setup('Pi LCD termometre (DHT11 + RPLCD)');
  x.run(1);
  const rows = x.R(x.find('lcd')).rows;
  assert.ok(rows[0].includes('Sicaklik: 23 C'), JSON.stringify(rows));
  assert.ok(rows[1].includes('Nem: %55'), JSON.stringify(rows));
  x.noErr();
});

test('Pico gece lambası: aydınlıkta sönük, karanlıkta yanar', () => {
  const x = setup('Pico gece lambası (LDR + PWM)');
  const led = x.find('led');
  x.run(0.5);
  assert.ok(!x.ledOn(led));
  x.set(x.find('ldr'), { lux: 1 });
  x.run(0.5);
  assert.ok(x.ledOn(led), x.log());
  x.noErr();
});

// ---------------------------------------------------------------- ESP32 ve Pico

test('ESP32 BME280: sıcaklık, nem, basınç doğru okunur', () => {
  const x = setup('ESP32 hava istasyonu (BME280)');
  x.run(1.5);
  assert.ok(x.has('BME280 hazir'), x.log());
  assert.ok(x.has('Sicaklik: 21.0 C  Nem: %52  Basinc: 1008 hPa'), x.log());
  x.noErr();
});

test('ESP32 DS18B20: sıcaklığı okur, 35 °C’de uyarır', () => {
  const x = setup('ESP32 su sıcaklığı (DS18B20)');
  x.run(1.5);
  assert.ok(x.has('Bulunan sensor: 1') && x.has('Su: 24.00 C'), x.log());
  assert.ok(!x.ledOn(x.find('led')));
  x.set(x.find('ds18b20'), { temp: 35 });
  x.run(2.2);
  assert.ok(x.has('Su: 35.00 C  SICAK!'), x.log());
  assert.ok(x.ledOn(x.find('led')));
  x.noErr();
});

test('ESP32 servo: potansiyometreyi izler', () => {
  const x = setup('ESP32 potansiyometreyle servo');
  const sv = x.find('servo');
  x.run(1.5);
  near(x.angle(sv), 90, 0.05, 'orta');
  x.set(x.find('potentiometer'), { position: 100 });
  x.run(1.5);
  assert.ok(x.angle(sv) > 170, `tam tur ${x.angle(sv)}`);
  assert.ok(x.has('ADC: 4095  Aci: 180'), x.log());
  x.noErr();
});

test('Pico IRQ sayacı: üç basış sayılır, LED durum değiştirir', () => {
  const x = setup('Pico kesmeyle buton sayacı (IRQ)');
  x.run(0.3);
  const btn = x.find('button');
  x.press(btn);
  assert.ok(x.ledOn(x.find('led')), 'ilk basışta LED yanar');
  x.press(btn);
  assert.ok(!x.ledOn(x.find('led')), 'ikinci basışta söner');
  x.press(btn);
  assert.ok(x.has('Basis: 3') && !x.has('Basis: 4'), x.log());
  x.noErr();
});

test('Pico melodi: Do (262 Hz) ve Sol (392 Hz) çalınır', () => {
  const x = setup('Pico PWM ile melodi');
  const tones = new Set();
  let sounded = false;
  for (let k = 0; k < 3 * 60; k++) {
    x.sim.advance(1 / 60);
    tones.add(x.tone(16));
    if (x.R(x.find('buzzer')).sounding) sounded = true;
  }
  assert.ok(tones.has(262) && tones.has(392), [...tones].join(','));
  assert.ok(sounded);
  assert.ok(x.has('Nota: C 262 Hz'));
  x.noErr();
});

// ---------------------------------------------------------------- Arduino oyun ve otomasyon

test('otopark bariyeri: araç gelince açılır, gidince kapanır', () => {
  const x = setup('Otopark bariyeri (HC-SR04 + servo)');
  const sv = x.find('servo');
  x.run(1);
  assert.ok(x.angle(sv) < 5);
  x.set(x.find('hcsr04'), { distance: 8 });
  x.run(1);
  assert.ok(Math.abs(x.angle(sv) - 90) < 5, `açık ${x.angle(sv)}`);
  assert.ok(x.has('Toplam: 1'), x.log());
  assert.ok(x.ledOn(x.find('led', 0)) && !x.ledOn(x.find('led', 1)));
  x.set(x.find('hcsr04'), { distance: 60 });
  x.run(1);
  assert.ok(!x.has('Bariyer kapandi'), '2 sn dolmadan kapanmamalı');
  x.run(2.5);
  assert.ok(x.has('Bariyer kapandi') && x.angle(sv) < 5);
  x.noErr();
});

test('sayı tahmin: ikili aramayla en çok 7 denemede bulunur', () => {
  const x = setup('Sayı tahmin oyunu (seri port)');
  x.run(0.3);
  let lo = 1;
  let hi = 100;
  let won = false;
  for (let i = 0; i < 7 && !won; i++) {
    const g = Math.floor((lo + hi) / 2);
    const n = x.serial().length;
    x.send(`${g}\n`);
    assert.ok(x.until(() => x.serial().length > n, 1), x.log());
    const ans = x.serial()[n];
    if (ans.includes('BUYUK')) lo = g + 1;
    else if (ans.includes('KUCUK')) hi = g - 1;
    else if (ans.includes('BILDIN')) won = true;
    else assert.fail(ans);
  }
  assert.ok(won, x.log());
  x.run(1);
  assert.ok(x.serial().filter((l) => l.includes('Tahmin et')).length === 2, 'yeni oyun başlar');
  x.noErr();
});

test('refleks yarışı: BAS! sonrası ilk basan kazanır, erken basan faul yapar', () => {
  const x = setup('İki oyunculu refleks yarışı');
  x.run(0.1);
  assert.ok(x.until(() => x.has('BAS!'), 5), x.log());
  assert.ok(x.ledOn(x.find('led', 0)), 'başla LED’i yanar');
  x.set(x.find('button', 1), { pressed: true });
  x.run(0.2);
  assert.ok(x.has('Oyuncu 2 kazandi!  Skor 0 - 1'), x.log());
  assert.ok(x.ledOn(x.find('led', 2)), 'oyuncu 2 LED’i');
  x.set(x.find('button', 1), { pressed: false });
  x.run(1.6);
  // yeni tur: LED yanmadan oyuncu 1 basar → faul, oyuncu 2 puan alır
  x.press(x.find('button', 0), 0.1);
  assert.ok(x.has('Oyuncu 1 faul!') && x.has('Skor 0 - 2'), x.log());
  x.noErr();
});

test('theremin: ışık azaldıkça ses kalınlaşır, karanlıkta susar', () => {
  const x = setup('Işıklı theremin (LDR + buzzer)');
  x.run(0.5);
  const f1 = x.tone(8);
  x.set(x.find('ldr'), { lux: 2 });
  x.run(0.5);
  const f2 = x.tone(8);
  assert.ok(f1 > 1700 && f2 > 200 && f2 < 800, `${f1} → ${f2}`);
  assert.ok(x.R(x.find('buzzer')).sounding);
  x.set(x.find('ldr'), { lux: 0 });
  x.run(0.5);
  assert.equal(x.tone(8), 0);
  x.noErr();
});

test('akıllı sera: sıcakta fan, karanlıkta büyütme LED’i', () => {
  const x = setup('Akıllı sera (DHT11 + LDR + röle)');
  x.run(1.5);
  assert.ok(x.has('fan acildi'), x.log());
  assert.ok(x.I(x.find('fan')) > 0.01, 'fan dönmeli');
  assert.ok(!x.ledOn(x.find('led')));
  x.set(x.find('ldr'), { lux: 1 });
  x.set(x.find('dht11'), { temperature: 24 });
  x.run(2.2);
  assert.ok(x.ledOn(x.find('led')), 'karanlıkta LED');
  assert.ok(x.has('fan kapandi') && x.I(x.find('fan')) < 0.01, x.log());
  x.noErr();
});
