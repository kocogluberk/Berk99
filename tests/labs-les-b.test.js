// Laboratuvar föyleri les-b (seviye 7–13): "Simülasyon" sütunundaki her değer dersin kendi devresinde yeniden ölçülür.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons/index.js';
import LABS from '../src/labs/les-b.js';
import { labNumber } from '../src/labs/num.js';
import { spiceNetlist } from '../src/export/spice.js';
import { oledText } from '../src/lessons/kit.js';
import { autoPlace } from '../src/pcb/place.js';
import { autoRoute } from '../src/pcb/route.js';
import { runDrc } from '../src/pcb/drc.js';
import { gerberFiles } from '../src/pcb/gerber.js';
import { ALLOYS, gradeJoint, makeJoint, pump, runSequence, stepJoint, wick } from '../src/solder/joint.js';
import { boardSummary, clearJoint, heatHole, isSolderable, occupants } from '../src/solder/board.js';
import { createWorld } from '../src/robot/world.js';
import { autoMap, advanceWithRobot, worldOpts, applyMotors } from '../src/robot/bind.js';
import { openLesson } from './lesson-kit.js';

/** Dersi açar; föydeki ölçümler için kısa yardımcılar ekler. */
function ac(id) {
  const t = openLesson(id);
  const run = (s) => {
    for (let k = Math.round(s / 0.005); k > 0; k--) t.sim.advance(0.005); // 10 tam adım: süre 1/60’lık karelerdeki gibi kaymaz
  };
  const kart = (i = 0) => t.c.components.filter((k) => ['uno', 'esp32'].includes(k.type))[i];
  const st = (c) => t.sim.states.get(c.id);
  const rap = (type, i = 0) => t.sim.result.comp.get((typeof type === 'string' ? t.find(type, i) : type).id);
  const seri = (i = 0) => (st(kart(i)).serial || []).map(String);
  /** Seri çıktıda desene uyan son satırın yakaladığı sayı */
  const son = (re, i = 0) => {
    const m = seri(i).filter((s) => re.test(s)).at(-1)?.match(re);
    return m ? parseFloat(m[1]) : NaN;
  };
  const pin = (g, i = 0) => st(kart(i)).pins.get(g);
  /** Pinde multimetrenin göstereceği gerilim (V) */
  const pinV = (g, i = 0) => (rap(kart(i)).pins.get(g) || rap(kart(i)).pins.get(ANALOG[g])).v;
  /** Kodu yükle, çalıştır; seri çıktı döner */
  const kod = (src, s = 0.5) => {
    t.load(src);
    run(s);
    assert.ok(!st(kart()).error, `${id}: ${st(kart()).error?.message}`);
    return seri();
  };
  /** Pinin iki yükselen kenarı arası (periyot) ve yüksek kaldığı süre (s) */
  const dalga = (g, { s = 4, dt = 0.0005, board = 0 } = {}) => {
    let once = pin(g, board)?.value;
    const up = [];
    const dn = [];
    for (let k = 0; k < s / dt && (up.length < 2 || !dn.some((x) => x > up[0])); k++) {
      t.sim.advance(dt);
      const v = pin(g, board)?.value;
      if (v && !once) up.push(t.sim.time);
      if (!v && once) dn.push(t.sim.time);
      once = v;
    }
    const d1 = dn.find((x) => x > up[0]);
    return { T: up[1] - up[0], yuksek: d1 - up[0] };
  };
  const A = (type, i = 0) => Math.abs(rap(type, i).I);
  const V = (type, i = 0) => Math.abs(rap(type, i).V);
  const gonder = (s) => {
    const b = st(kart());
    b.rx = (b.rx || '') + s;
    run(0.3);
  };
  const basis = (s = 0.25) => {
    t.set('button', { pressed: true });
    run(s);
    t.set('button', { pressed: false });
    run(0.25);
  };
  const pot = (position, s = 0.4) => {
    t.set('potentiometer', { position });
    run(s);
  };
  /** Koşul sağlanana kadar geçen süre (s) */
  const bekle = (kosul, en = 3, dt = 0.0005) => {
    const t0 = t.sim.time;
    while (!kosul() && t.sim.time - t0 < en) t.sim.advance(dt);
    return t.sim.time - t0;
  };
  /** Uç başvurusu: ad ya da sıra */
  const uc = (c, n) => ({ id: c.id, t: typeof n === 'number' ? n : t.c.terminalsOf(c).findIndex((x) => x.name === n || x.name.startsWith(`${n} `)) });
  const ekle = (type, props = {}) => t.c.addComponent(type, props, { x: 20, z: 20 });
  const tel = (a, an, b, bn) => {
    t.c.addWire(uc(a, an), uc(b, bn), 0);
    t.sim.changed();
  };
  /** Parçanın bir ucundaki bütün kabloları çıkarır */
  const sok = (c, n) => {
    const u = uc(c, n);
    t.c.wires = t.c.wires.filter((w) => ![w.a, w.b].some((e) => e.id === u.id && e.t === u.t));
    t.sim.changed();
  };
  return { ...t, ekle, tel, sok, run, kart, st, rap, seri, son, pin, pinV, kod, dalga, A, V, gonder, basis, pot, bekle, sol: (i) => t.l.steps[i].solution };
}

/** Havya değerken koşul sağlanana kadar geçen süre (s): eklem fiziği adım adım */
function isit(ctx, kosul, j = makeJoint(), dt = 0.002) {
  let s = 0;
  for (; !kosul(j) && s < 60; s += dt) stepJoint(j, { tip: 330, contact: true, ...ctx }, dt);
  return s;
}
const delik = (t, ad) => t.c.terminalsOf(t.c.components.find(isSolderable)).findIndex((p) => p.name === ad);
/** Dersin kartındaki bir deliği gerçek teknikle lehimler: ısıt → tel → bekle */
function lehimle(t, h, { isi = 2, tel = 0.9, son = 0.5, tip = 330 } = {}) {
  const b = t.c.components.find(isSolderable);
  const dt = 0.02;
  const [n1, n2, n3] = [isi, tel, son].map((x) => Math.round(x / dt));
  for (let k = 0; k < n1 + n2 + n3; k++) heatHole(t.c, b, h, { tip, contact: true, feed: k >= n1 && k < n1 + n2 }, dt);
  t.sim.changed();
  t.run(0.05);
  return b.props.joints[h];
}

const ANALOG = { A0: 14 };
const bas = (govde) => `void setup() {\n  Serial.begin(9600);\n${govde}\n}\nvoid loop() {\n}\n`;

/**
 * Her ders için: föydeki ölçüm adı → aynı devrede yeniden ölçülen değer.
 * Sayı ise SI biriminde (hücredeki birim çevrilir), metin ise hücrenin kendisi.
 */
const OLCUM = {
  // ---------------------------------------------------------------- Seviye 7
  'l7-degisken': (t) => {
    t.run(1);
    const s0 = t.son(/Sayac: (\d+)/);
    t.run(10);
    const artis = t.son(/Sayac: (\d+)/) - s0;
    const y = t.kod(bas('  int x = 32767;\n  x = x + 100;\n  Serial.println(x);\n  long y = 32767;\n  y = y + 100;\n  Serial.println(y);\n  Serial.println(47 / 6);\n  Serial.println(47 % 6);\n  Serial.println(47.0 / 6);')).map(Number);
    return {
      'Sayac’ın 10 saniyedeki artışı': artis,
      'int içinde 32767 + 100': y[0],
      'long içinde 32767 + 100': y[1],
      '47 / 6 (iki tam sayı)': y[2],
      '47 % 6': y[3],
      '47.0 / 6': y[4],
    };
  },
  'l7-kosul': (t) => {
    const r = {};
    t.pot(80);
    r['Pot %80’de A0 gerilimi'] = t.pinV('A0');
    t.pot(40);
    r['Pot %40’ta analogRead'] = t.son(/^(\d+)$/);
    t.kod(t.sol(0));
    let p = 45;
    for (t.pot(p); !t.pin(9).value; t.pot(p)) p++;
    r['LED’in yandığı ilk pot konumu'] = p;
    r['LED akımı (YUKSEK dalı)'] = t.A('led');
    t.kod(t.sol(3));
    t.pot(40);
    r['ORTA dalında PWM doluluk oranı'] = t.pin(9).duty * 100;
    r['LED’in ortalama akımı (ORTA dalı)'] = t.A('led');
    return r;
  },
  'l7-dongu': (t) => {
    const y = t.kod(bas('  int toplam = 0;\n  for (int i = 1; i <= 20; i++) toplam += i;\n  Serial.println(toplam);\n  long k = 1;\n  int tur = 0;\n  while (k <= 5000) {\n    k = k * 2;\n    tur++;\n  }\n  Serial.println(k);\n  Serial.println(tur);')).map(Number);
    t.kod(t.sol(1));
    const a = t.dalga(8);
    t.kod(t.sol(1).replace('delay(120)', 'delay(50)'));
    return {
      '1’den 20’ye toplam': y[0],
      '5000’i geçen ilk 2ⁿ': y[1],
      'while döngüsünün tur sayısı': y[2],
      'Kayan ışıkta bir tam tur (delay 120)': a.T,
      'Pin 8’in yanık kalma süresi (delay 120)': a.yuksek,
      'Kayan ışıkta bir tam tur (delay 50)': t.dalga(8).T,
    };
  },
  'l7-fonksiyon': (t) => {
    const kare = t.kod(t.sol(0).replace('kare(12)', 'kare(25)')).map(Number);
    const c = t.kod(t.sol(1).replace('Serial.println(cToF(100));', 'Serial.println(cToF(37));\n  Serial.println(cToF(-40));')).map(Number);
    const w = t.dalga(13);
    return { 'kare(25)': kare[0], 'cToF(37)': c[0], 'cToF(−40)': c[1], 'Kırmızı LED’in yanık kalma süresi': w.yuksek, 'Üç ışığın çevrim süresi': w.T };
  },
  'l7-dizi': (t) => {
    t.kod(t.sol(0).replace('100};', '100, 55};').replace('i < 5', 'i < 6').replace('toplam / 5);', 'toplam / 6);\n  Serial.print("Ondalikli: ");\n  Serial.println(toplam / 6.0);\n  Serial.print("Toplam: ");\n  Serial.println(toplam);'));
    const r = { 'Altı notun toplamı': t.son(/Toplam: (\d+)/), 'Ortalama, toplam / 6': t.son(/Ortalama: (\d+)/), 'Ortalama, toplam / 6.0': t.son(/Ondalikli: ([\d.]+)/) };
    t.kod(t.sol(1));
    r['Kırmızı LED akımı (pin 8)'] = t.A('led', 0);
    r['Beyaz LED akımı (pin 13)'] = t.A('led', 5);
    r['Altı LED’in toplam akımı'] = t.rap(t.kart()).I;
    return r;
  },
  'l7-string': (t) => {
    const y = t.kod(bas('  String ad = "Merhaba";\n  ad += " Dunya";\n  Serial.println(ad.length());\n  Serial.println(ad.indexOf("Dunya"));\n  String hiz = "128";\n  Serial.println(hiz + 1);\n  Serial.println(hiz.toInt() + 1);')).map(Number);
    t.kod(t.sol(1));
    t.gonder('ac\n');
    const v = t.pinV(13);
    t.gonder('AC\n');
    assert.equal(t.pin(13).value, 1, 'yanlış komut LED’i değiştirmemeli');
    return { '"Merhaba Dunya" uzunluğu': y[0], 'indexOf("Dunya")': y[1], 'hiz + 1 (metin)': y[2], 'hiz.toInt() + 1 (sayı)': y[3], 'ac komutundan sonra pin 13 gerilimi': v, 'AC komutunun cevabı': t.seri().at(-1) };
  },
  'l7-millis': (t) => {
    const r = { 'Kırmızının periyodu, delay’li kod': t.dalga(13).T, 'Yeşilin periyodu, delay’li kod': t.dalga(11).T };
    t.kod(t.sol(1));
    r['Kırmızının periyodu, millis’li kod'] = t.dalga(13).T;
    r['Yeşilin periyodu, millis’li kod'] = t.dalga(11).T;
    t.kod(t.sol(2), 2.2);
    r['Saniyedeki loop turu'] = t.son(/Tur\/s: (\d+)/);
    return r;
  },
  'l7-buton': (t) => {
    const r = { 'Pin 2 gerilimi, buton bırakılmış': t.pinV(2) };
    t.set('button', { pressed: true });
    t.run(0.5);
    r['Buton basılıyken çekme direnci akımı'] = t.A('button');
    r['Başlangıç kodunda yarım saniyelik basışın sayımı'] = t.son(/Basis: (\d+)/);
    t.set('button', { pressed: false });
    t.kod(t.sol(1));
    for (let k = 0; k < 3; k++) t.basis();
    r['Kenar algılayan kodda 3 basış'] = t.son(/Basis: (\d+)/);
    t.kod(t.sol(2));
    t.basis(0.03);
    r['Debounce kodunda 30 ms’lik basış'] = t.seri().length ? 'sayılır' : 'sayılmaz';
    t.set('button', { pressed: true });
    r['Debounce kodunda basıştan sayıma kadar geçen süre'] = t.bekle(() => t.seri().length);
    return r;
  },
  'l7-durum': (t) => {
    t.kod(t.sol(0));
    const k = t.dalga(13, { s: 6 });
    const s = t.dalga(12, { s: 6 });
    t.kod(t.sol(0).replace('if (gecen >= 1000) gec(SARI', 'if (gecen >= 3000) gec(SARI'));
    return {
      'Çevrim süresi (1000 / 1000 / 500)': k.T,
      'Kırmızının yanık kalma süresi': k.yuksek,
      'Sarının yanık kalma süresi': s.yuksek,
      'Sarının çevrimdeki payı': (s.yuksek / s.T) * 100,
      'Çevrim süresi, YESIL 3000 ms iken': t.dalga(11, { s: 10 }).T,
    };
  },
  'l7-sensor': (t) => {
    t.kod(t.sol(0));
    t.pot(60, 0.6);
    const n = t.seri().length;
    const t0 = t.sim.time;
    t.run(5);
    return {
      'Ort (pot %60)': t.son(/Ort: (\d+)/),
      'Yuzde (pot %60)': t.son(/Yuzde: (\d+)/),
      'Pin 9 doluluk oranı (pot %60)': t.pin(9).duty * 100,
      'LED’in ortalama akımı (pot %60)': t.A('led'),
      'Bir turun süresi': (t.sim.time - t0) / (t.seri().length - n),
    };
  },
  'l7-proje': (t) => {
    t.kod(t.sol(0));
    t.pot(70);
    const r = { 'Pot %70’te yazılan sıcaklık': t.son(/Sicaklik: (\d+)/) };
    const sicaktan = t.pot(54) || t.pin(9).value;
    t.pot(40);
    const soguktan = t.pot(54) || t.pin(9).value;
    r['Pot %54’te ısıtıcı'] = sicaktan !== soguktan ? 'önceki duruma bağlı' : 'hep aynı';
    let p = 45;
    for (t.pot(p); t.pin(9).value; t.pot(p)) p++;
    r['Isıtıcının kapandığı konum (yükselirken)'] = p;
    const kapan = p;
    for (t.pot(p); !t.pin(9).value; t.pot(p)) p--;
    r['Isıtıcının açıldığı konum (alçalırken)'] = p;
    r['İki konum arasındaki fark'] = ((kapan - p) / 100) * 40;
    return r;
  },
  // ---------------------------------------------------------------- Seviye 8
  'l8-mesafe': (t) => {
    t.set('hcsr04', { distance: 40 });
    t.kod(t.kart().props.code.replace('return sure / 58;', 'Serial.print("Sure: ");\n  Serial.println(sure);\n  return sure / 58;'), 1);
    const r = { 'Yankı süresi, engel 40 cm': t.son(/Sure: (\d+)/) * 1e-6, 'Seri porttaki mesafe, engel 40 cm': t.son(/Mesafe: (\d+)/), 'Bip aralığı, engel 40 cm': t.dalga(13).T };
    t.set('hcsr04', { distance: 10 });
    t.run(1);
    r['Yankı süresi, engel 10 cm'] = t.son(/Sure: (\d+)/) * 1e-6;
    r['Bip aralığı, engel 10 cm'] = t.dalga(13).T;
    return r;
  },
  'l8-sicaklik': (t) => {
    t.set('lm35', { temperature: 40 });
    t.set('dht11', { temperature: 40 });
    t.kod(t.kart().props.code.replace('void loop() {', 'void loop() {\n  Serial.print("Ham: ");\n  Serial.println(analogRead(A0));'), 1.5);
    const r = { 'LM35 çıkışı, 40 °C': t.pinV('A0'), 'analogRead(A0), 40 °C': t.son(/Ham: (\d+)/), 'LM35 satırında yazılan sıcaklık': t.son(/LM35: ([\d.]+)/), 'DHT satırında yazılan sıcaklık': t.son(/DHT: ([\d.]+)/) };
    t.set('lm35', { temperature: 41 });
    t.run(1.5);
    r['Bir derecelik artışta LM35 okumasının artışı'] = t.son(/Ham: (\d+)/) - r['analogRead(A0), 40 °C'];
    return r;
  },
  'l8-hareket': (t) => {
    const r = {};
    t.set('ldr', { lux: 100 });
    t.run(0.5);
    r['A0 gerilimi, 100 lx'] = t.pinV('A0');
    t.set('ldr', { lux: 5 });
    t.run(0.5);
    r['Isik okuması, 5 lx'] = t.son(/Isik: (\d+)/);
    t.kod(t.sol(2));
    t.set('pir', { motion: true, hold: 5 });
    t.run(0.5);
    r['PIR çıkışı, hareket varken'] = t.pinV(2);
    let lx = 5;
    for (; t.pin(13).value && lx < 20; lx += 0.1) {
      t.set('ldr', { lux: lx });
      t.run(0.25);
    }
    r['Lambanın söndüğü aydınlık'] = lx - 0.1;
    t.set('ldr', { lux: 5 });
    t.run(0.5);
    t.set('pir', { motion: false });
    r['Hareket bitince lambanın yanık kaldığı süre'] = t.bekle(() => !t.pin(13).value, 8);
    return r;
  },
  'l8-lcd': (t) => {
    t.set('dht11', { temperature: 35 });
    t.run(1.5);
    const ust = t.st(t.find('lcd')).rows[0].trimEnd();
    const r = { 'LCD’nin çektiği akım (arka ışık açık)': t.A('lcd'), 'Kartın verdiği toplam akım': t.rap(t.kart()).I, 'Üst satır, 35 °C': ust, 'Üst satırdaki karakter sayısı': ust.length };
    t.set('lcd', { addr: 0x3f });
    t.run(1.5);
    r['Adres uyuşmazken ekran'] = t.st(t.find('lcd')).rows.join('').trim() ? 'yazılı' : 'boş';
    return r;
  },
  'l8-servo': (t) => {
    const kol = () => t.st(t.find('servo')).angle;
    t.pot(75, 1);
    const r = { 'A0 gerilimi, pot %75': t.pinV('A0'), 'Yazılan açı, pot %75': t.son(/Aci: (\d+)/), 'Dururken çekilen akım': t.A('servo') };
    assert.ok(Math.abs(kol() - r['Yazılan açı, pot %75']) < 1.5, 'kol yazılan açıda');
    t.pot(0, 1);
    t.set('potentiometer', { position: 100 });
    let tepe = 0;
    r['0°’den 180°’ye dönüş süresi'] = t.bekle(() => ((tepe = Math.max(tepe, t.A('servo'))), kol() > 179.5));
    r['Dönerken çekilen akım'] = tepe;
    t.kod(t.sol(2));
    t.pot(100, 1);
    assert.ok(Math.abs(kol() - 150) < 1, 'constrain üst sınırı');
    r['Pin 9 doluluk oranı, açı 150°'] = t.pin(9).duty * 100;
    return r;
  },
  'l8-role': (t) => {
    const ppm = (v) => {
      t.set('mq2', { ppm: v });
      t.run(0.6);
    };
    t.set('mq2', { ppm: 1000 });
    t.run(1.5);
    const r = { 'Gaz okuması, 1000 ppm': t.son(/Gaz: (\d+)/) };
    let p = 1300;
    for (ppm(p); t.A('fan') < 0.05; ppm(p)) p += 50;
    r['Fanın çalıştığı yoğunluk'] = p;
    t.run(1);
    r['Fan akımı, 12 V (kuram: anma değeri)'] = t.A('fan');
    r['Röle çekiliyken pin 7 gerilimi'] = t.pinV(7);
    for (ppm(p); t.A('fan') > 0.05; ppm(p)) p -= 50;
    r['Fanın durduğu yoğunluk'] = p;
    return r;
  },

  // ---------------------------------------------------------------- Seviye 9
  'l9-uart': (t) => {
    const bt = t.find('hc05');
    const yolla = (s) => {
      t.st(bt).outbox.push(s);
      t.run(0.3);
      return t.st(bt).log.at(-1).text;
    };
    const r = { 'HC-05’in çektiği akım': t.A('hc05') };
    t.kod(t.sol(3));
    yolla('1');
    r['Mavi LED akımı'] = t.A('led');
    r['Kart akımı, LED yanarken'] = t.rap(t.kart()).I;
    r['1 komutundan sonra ? cevabı'] = yolla('?');
    const ust = t.ekle('resistor', { resistance: 1000 });
    const alt = t.ekle('resistor', { resistance: 2000 });
    t.tel(t.kart(), '11', ust, 0);
    t.tel(ust, 1, alt, 0);
    t.tel(alt, 1, t.kart(), 'GND');
    t.run(0.1);
    r['Bölücünün orta ucu, hat boşta'] = Math.abs(t.rap(alt).V);
    return r;
  },
  'l9-i2c': (t) => {
    t.set('bmp280', { pressure: 950 });
    t.set('bh1750', { lux: 750 });
    t.kod(t.sol(4), 2.2);
    assert.match(t.seri().at(-1), /yagmur/);
    const r = { 'Yazılan yükseklik, 950 hPa': t.son(/Yukseklik: ([\d.]+)/), 'Yazılan aydınlık': t.son(/Isik: ([\d.]+)/), 'Sensörlerin besleme gerilimi': t.V('bmp280') };
    t.set('bmp280', { pressure: 1003 });
    t.run(2.2);
    r['Yazılan yükseklik, 1003 hPa'] = t.son(/Yukseklik: ([\d.]+)/);
    r['Yağmur uyarısı, 1003 hPa'] = /yagmur/.test(t.seri().at(-1)) ? 'yazılır' : 'yazılmaz';
    r['Yanlış adresle açılış mesajı'] = t.kod(t.sol(4).replace('0x76)', '0x77)'))[0];
    return r;
  },
  'l9-spi': (t) => {
    t.set('rc522', { card: 'DE AD BE EF' });
    t.bekle(() => t.pin(7).value);
    const t0 = t.sim.time;
    t.run(0.5);
    const r = { 'Yeşil LED akımı': t.A('led', 0), 'RC522 besleme gerilimi': t.V('rc522'), 'Yazılan UID’nin karakter sayısı': t.seri().find((s) => /^Kart: /.test(s)).slice(6).trim().length };
    t.bekle(() => !t.pin(7).value);
    r['Kapının açık kalma süresi'] = t.sim.time - t0;
    t.set('rc522', { card: 'none' });
    t.run(0.3);
    t.set('rc522', { card: 'A3 5F 1C 0B' });
    t.run(0.5);
    r['Kırmızı LED akımı'] = t.A('led', 1);
    r['Yetkisiz kartta mesaj'] = t.seri().at(-1);
    return r;
  },
  'l9-kayit': (t) => {
    const dosya = () => t.find('sdcard').props.files['veri.csv'];
    const veri = () => dosya().split('\n').map((s) => s.trim()).filter((s) => /^\d/.test(s));
    t.set('sdcard', { files: {} });
    t.kod(t.kart().props.code, 10.1);
    const r = { 'Kaydedilen değer, pot %40': Number(veri()[0].split(',')[1]), '10 saniyede veri satırı (aralık 1000 ms)': veri().length, 'Bu dosyanın boyu': dosya().length };
    t.set('sdcard', { files: {} });
    t.kod(t.sol(3).replace('delay(1000)', 'delay(500)'), 10.1);
    r['yuzde sütunu, pot %40'] = Number(veri()[0].split(',')[2]);
    r['10 saniyede veri satırı (aralık 500 ms)'] = veri().length;
    t.set('sdcard', { inserted: false });
    r['Kart takılı değilken mesaj'] = t.kod(t.kart().props.code).at(-1);
    return r;
  },
  'l9-kablosuz': (t) => {
    t.run(3);
    const n = t.seri(1).length;
    t.run(10);
    const r = { '10 saniyede gelen paket': t.seri(1).length - n, 'nRF24 besleme gerilimi': t.V('nrf24', 1) };
    if (t.son(/Alindi: (\d+)/, 1) % 2 === 0) t.run(1);
    r['Mavi LED akımı (tek sayıda)'] = t.A('led');
    const kod = t.kart().props.code;
    t.kod(kod.replace('int veri = sayac;', 'int veri = sayac * sayac;'), 4.5);
    assert.match(t.seri().at(-1), /^5 /);
    r['5. pakette gelen sayı (veri = sayac · sayac)'] = t.son(/Alindi: (\d+)/, 1);
    r['Adres farklıyken vericinin satırı'] = t.kod(kod.replace('00001', '00002')).at(-1).replace(/^\d+ /, '');
    return r;
  },
  'l9-wifi': async (t) => {
    const { request, listServers } = await import('../src/mcu/wifi.js');
    const iste = async (path) => {
      let res = null;
      request(t.sim, { ip: listServers(t.sim)[0].ip, path }).then((x) => (res = x));
      for (let k = 0; k < 120 && !res; k++) {
        t.run(1 / 60);
        await Promise.resolve();
      }
      return res;
    };
    t.kod(t.kart().props.code, 0);
    const r = { 'Açılıştan sunucunun hazır olmasına kadar': t.bekle(() => listServers(t.sim).length) };
    t.run(0.1);
    r['Bağlanırken yazılan nokta sayısı'] = t.seri()[0].split('.').length - 1;
    r['/ac isteğinin cevap kodu'] = (await iste('/ac')).code;
    t.run(0.1);
    r['Yeşil LED akımı'] = t.A('led');
    r['GPIO 23 gerilimi, LED yanarken'] = t.pinV(23);
    r['/yok isteğinin cevap kodu'] = (await iste('/yok')).code;
    return r;
  },

  // ---------------------------------------------------------------- Seviye 10
  'l10-pil': (t) => {
    t.set('battery', { voltage: 3.4 });
    t.set('tp4056', { iset: 0.5 });
    t.run(0.1);
    const r = { 'Pil uç gerilimi (3,4 V, 0,5 A)': t.V('battery'), 'Modülde ısıya giden güç (0,5 A)': t.rap('tp4056').P };
    t.set('tp4056', { iset: 0.13 });
    t.run(0.1);
    r['Modülde ısıya giden güç (0,13 A)'] = t.rap('tp4056').P;
    t.set('tp4056', { iset: 0.5 });
    t.set('battery', { voltage: 4.15 });
    t.run(0.1);
    r['Şarj akımı, pil 4,15 V iken (ayar 0,5 A)'] = t.A('ammeter');
    return r;
  },
  'l10-regulator': (t) => {
    t.set('dcsupply', { voltage: 15 });
    t.run(0.1);
    const yuk = t.V('resistor', 0) ** 2 / 20;
    const r = { '7805’in ısıya çevirdiği güç, 15 V': t.rap('lm7805').P, '7805 kolunun verimi, 15 V': (yuk / (t.V('dcsupply') * t.A('ammeter', 0))) * 100, 'LM2596 kolunun giriş akımı, 15 V': t.A('ammeter', 1) };
    t.set('dcsupply', { voltage: 6 });
    t.run(0.1);
    r['7805 çıkışı, giriş 6 V'] = t.V('resistor', 0);
    r['LM2596 çıkışı, giriş 6 V'] = t.V('resistor', 1);
    return r;
  },
  'l10-mosfet': (t) => {
    t.pot(80, 0.6);
    const r = { 'V_GS, fan açıkken': t.V('resistor', 1), 'Pinden gate devresine giden akım': t.A('resistor', 0) };
    t.set('dcsupply', { voltage: 9 });
    t.run(0.3);
    r['Fan akımı, kaynak 9 V'] = t.A('fan');
    t.set('dcsupply', { voltage: 12 });
    t.pot(20, 0.6);
    r['V_DS, fan kapalıyken'] = t.V('nmos');
    t.kod('void setup() {\n  pinMode(9, OUTPUT);\n}\nvoid loop() {\n  analogWrite(9, 128);\n  delay(20);\n}\n');
    r['Fanın ortalama akımı, analogWrite(9, 128)'] = t.A('fan');
    return r;
  },
  'l10-hkopru': (t) => {
    const kod = t.kart().props.code;
    t.kod(kod.replace('motorlar(200, 200);', 'motorlar(255, 255);'));
    const r = { 'Motor gerilimi, 255': t.V('motor'), 'Motor akımı, 255': t.A('motor'), 'Kaynaktan çekilen akım, iki motor 255': t.A('dcsupply') };
    t.kod(kod.replace('motorlar(200, 200);', 'motorlar(128, -128);'));
    r['Doluluk oranı, 128'] = t.pin(5).duty * 100;
    r['Ortalama motor gerilimi, 128'] = t.V('motor');
    assert.ok(t.rap('motor', 0).I * t.rap('motor', 1).I < 0, 'motorlar ters yönde');
    return r;
  },
  'l10-koruma': (t) => {
    t.set('battery', { voltage: 12 });
    t.run(0.1);
    const r = { 'Normal akım, 12 V': t.A('ammeter') };
    t.set('switch', { closed: true });
    t.sim.advance(0.0005);
    r['Sigortanın gördüğü kısa devre akımı'] = parseFloat(t.sim.result.events.find((e) => /F1 attı/.test(e)).match(/attı: ([\d.]+) A/)[1]);
    t.run(0.1);
    r['Atmış sigortanın uçlarındaki gerilim'] = t.V('fuse');
    t.set('switch', { closed: false });
    t.set('fuse', { blown: false });
    const pil = t.find('battery');
    for (const w of t.c.wires) for (const e of [w.a, w.b]) if (e.id === pil.id) e.t = 1 - e.t;
    t.sim.changed();
    t.run(0.1);
    r['Pil ters bağlıyken akım'] = t.A('ammeter');
    return r;
  },

  // ---------------------------------------------------------------- Seviye 11
  'l11-surec': (t) => {
    const r = {};
    for (const [ohm, ad] of [[560, '560 Ω'], [1000, '1 kΩ'], [820, '820 Ω']]) {
      t.set('resistor', { resistance: ohm });
      t.run(0.05);
      r[`Akım, ${ad}`] = t.A('ammeter');
    }
    r['Pil ömrü, 820 Ω (500 mAh)'] = 0.5 / t.A('ammeter');
    t.set('battery', { voltage: 7 });
    t.run(0.05);
    r['Akım, 820 Ω ve 7 V pil'] = t.A('ammeter');
    return r;
  },
  'l11-datasheet': (t) => {
    const r = {};
    for (const [ohm, ad] of [[470, '470 Ω'], [1000, '1 kΩ'], [330, '330 Ω']]) {
      t.set('resistor', { resistance: ohm });
      t.run(0.05);
      r[`Güç, ${ad}`] = t.rap('resistor').P;
    }
    r['Yük oranı, 470 Ω ve 0,25 W'] = (r['Güç, 470 Ω'] / 0.25) * 100;
    const y = ac('l11-datasheet'); // soğuk dirençle baştan
    y.set('resistor', { resistance: 100, ratedPower: 0.25 });
    let s = 0;
    for (; !y.find('resistor').props.burned && s < 20; s += 0.05) y.sim.advance(0.05);
    r['Yanma süresi, 100 Ω ve 0,25 W'] = s;
    return r;
  },
  'l11-butce': (t) => {
    t.set('resistor', { resistance: 200 }, 0);
    t.run(0.05);
    const yuk = [0, 1, 2].reduce((s, i) => s + t.V('resistor', i) * t.A('resistor', i), 0);
    const r = { 'Pil akımı, ekran açık': t.A('ammeter'), '7805 ısısı, ekran açık, 9 V': t.rap('lm7805').P, 'Verim, ekran açık, 9 V': (yuk / (t.V('battery') * t.A('battery'))) * 100 };
    t.set('battery', { voltage: 7.4 });
    t.run(0.05);
    r['7805 ısısı, ekran açık, 7,4 V'] = t.rap('lm7805').P;
    t.set('battery', { voltage: 9 });
    t.set('switch', { closed: false });
    t.run(0.05);
    r['Pil akımı, ekran kapalı'] = t.A('ammeter');
    return r;
  },
  'l11-guvenilir': (t) => {
    const ilk = t.kart().props.code;
    t.kod(t.sol(1));
    const r = { 'Pin 2, bırakılmış, INPUT_PULLUP': t.pinV(2) };
    t.set('button', { pressed: true });
    t.run(0.3);
    r['Buton akımı, dahili pull-up'] = t.A('button');
    r['LED akımı, basılıyken'] = t.A('led');
    r['Pin 13 gerilimi, basılıyken'] = t.pinV(13);
    const dis = t.ekle('resistor', { resistance: 10000 });
    t.tel(dis, 0, t.kart(), '5V');
    t.tel(dis, 1, t.kart(), '2');
    t.kod(ilk);
    r['Buton akımı, 10 kΩ dış pull-up'] = t.A('button');
    return r;
  },
  'l11-uretim': (t) => ({
    'LED akımı': t.A('led'),
    'Dirençte harcanan güç': t.rap('resistor').P,
    'LED’de harcanan güç': t.rap('led').P,
    'Pilin verdiği güç': t.A('battery') * t.V('battery'),
    'SPICE dosyasında R1’in değeri': Number(spiceNetlist(t.c).text.match(/^R1 \S+ \S+ (\S+)$/m)[1]),
  }),

  // ---------------------------------------------------------------- Seviye 12
  'l12-park': (t) => {
    const ses = () => t.pin(8)?.tone || 0;
    t.set('hcsr04', { distance: 45 });
    t.kod(t.sol(0).replace('return pulseIn(ECHO, HIGH) / 58;', 'long s = pulseIn(ECHO, HIGH);\n  Serial.print("Sure: ");\n  Serial.println(s);\n  return s / 58;'));
    const r = { 'Yankı süresi, 45 cm': t.son(/Sure: (\d+)/) * 1e-6 };
    t.bekle(() => !ses());
    t.bekle(ses);
    r['Ses frekansı, YAVAS'] = ses();
    r['Bip süresi, YAVAS'] = t.bekle(() => !ses());
    r['İki bip arası, 45 cm'] = r['Bip süresi, YAVAS'] + t.bekle(ses);
    t.set('hcsr04', { distance: 15 });
    t.run(0.5);
    r['Ses frekansı, DUR'] = ses();
    r['Buzzer’ın ortalama akımı, DUR'] = t.A('buzzer');
    return r;
  },
  'l12-ev': (t) => {
    const r = {};
    t.kod(t.sol(0));
    t.set('ldr', { lux: 50 });
    t.set('pir', { motion: true, hold: 3 });
    t.run(0.5);
    r['Isik okuması, 50 lx'] = t.son(/Isik: (\d+)/);
    assert.ok(t.A('lamp') < 0.01, 'aydınlıkta lamba sönük');
    t.set('ldr', { lux: 2 });
    t.run(0.5);
    r['Kartın 5 V hattından çekilen akım, röle çekili'] = t.rap(t.kart()).I;
    t.set('dcsupply', { voltage: 9 });
    t.run(0.1);
    r['Lamba akımı, kaynak 9 V'] = t.A('lamp');
    t.set('pir', { motion: false });
    r['Hareket bitince sönme süresi (tutma 3 s)'] = t.bekle(() => t.A('lamp') < 0.01, 8);
    t.set('pir', { motion: true });
    let lx = 5;
    for (t.set('ldr', { lux: lx }), t.run(0.5); t.A('lamp') > 0.01 && lx < 20; lx += 0.1) {
      t.set('ldr', { lux: lx });
      t.run(0.25);
    }
    r['Lambanın söndüğü aydınlık'] = lx - 0.1;
    return r;
  },
  'l12-hava': (t) => {
    const ekran = () => oledText({ circuit: t.c, sim: t.sim });
    t.set('bmp280', { pressure: 1006 });
    t.set('dht11', { temperature: 31 });
    t.kod(t.sol(1), 1.5);
    const r = { 'Sıcaklık sayısının başladığı sütun': t.st(t.find('oled')).ops.find((o) => o.s === '31').x, 'Basınç satırı, 1006 hPa': ekran().split('\n').find((s) => /Basinc/.test(s)), 'OLED akımı': t.A('oled') };
    t.set('dht11', { temperature: 32 });
    t.bekle(() => /32/.test(ekran()));
    t.set('dht11', { temperature: 33 }); // yenilemeden hemen sonra değişti: en uzun bekleme
    r['En uzun yenileme gecikmesi'] = t.bekle(() => /33/.test(ekran()));
    t.set('bmp280', { pressure: 999 });
    t.run(1.1);
    r['Yağmur uyarısı, 999 hPa'] = /YAGMUR/.test(ekran()) ? 'görünür' : 'görünmez';
    t.set('oled', { addr: 61 });
    t.kod(t.sol(1), 1.5);
    r['Yanlış adresle ekran'] = ekran().trim() ? 'yazılı' : 'boş';
    return r;
  },
  'l12-alarm': (t) => {
    const ses = () => t.pin(8)?.tone;
    t.kod(t.sol(3));
    t.set('sw420', { vibrating: true });
    const r = { 'Titreşimden LED’e geçen süre': t.bekle(() => t.pin(13).value) };
    t.bekle(() => ses() === 1800);
    r['Birinci siren sesi'] = (t.bekle(() => ses() !== 1800), ses());
    const yari = t.bekle(() => ses() !== 2500);
    r['İkinci siren sesi'] = ses();
    r['Siren döngüsünün periyodu'] = yari + t.bekle(() => ses() !== 1800);
    r['LED akımı, alarmda'] = t.A('led');
    r['Buzzer’ın ortalama akımı'] = t.A('buzzer');
    return r;
  },
  'l12-robot': (t) => {
    t.kod(t.sol(2));
    const r = { 'Doluluk oranı, HIZ = 150': t.pin(5).duty * 100, 'Masada motor gerilimi, HIZ = 150': t.V('ttmotor'), 'Masada motor akımı, HIZ = 150': t.A('ttmotor') };
    const tur = (hiz) => {
      const u = ac('l12-robot');
      u.load(u.sol(2).replace('HIZ = 150', `HIZ = ${hiz}`));
      const map = autoMap(u.c);
      const w = createWorld('oval', worldOpts(map));
      applyMotors(w, u.c, map);
      for (let k = 0; k < 40 * 25 && !w.stats.laps; k++) advanceWithRobot(u.sim, 1 / 25, w, u.c, map, { budgetMs: 1e9 });
      return w.stats;
    };
    const s = tur(150);
    r['Bir turda gidilen yol'] = s.distance;
    r['İlk turun süresi, HIZ = 150'] = s.lapTimes[0];
    r['İlk turun süresi, HIZ = 110'] = tur(110).lapTimes[0];
    return r;
  },

  // ---------------------------------------------------------------- Seviye 13
  'l13-guvenlik': () => {
    const erime = (uc, alloy) => isit({ tip: uc, alloy }, (j) => j.Tp >= ALLOYS[alloy].melt);
    const soguk = runSequence(makeJoint(), { tip: 200, alloy: 'sac305' }, [[2, { contact: true }], [2, { contact: true, feed: true }]]);
    return {
      'Pedin erime süresi, 330 °C, kurşunlu': erime(330, 'sn63'),
      'Pedin erime süresi, 250 °C, kurşunlu': erime(250, 'sn63'),
      'Pedin erime süresi, 400 °C, kurşunlu': erime(400, 'sn63'),
      'Pedin erime süresi, 330 °C, SAC305': erime(330, 'sac305'),
      'Tel, uç 200 °C ve SAC305': soguk.v === 0 ? 'erimez' : 'erir',
    };
  },
  'l13-eklem': (t) => {
    const uclar = [...occupants(t.c, t.c.components.find(isSolderable)).keys()];
    assert.equal(uclar.length, 6);
    const yap = (k, tel) => lehimle(t, uclar[k], { tel }); // dersin kartında gerçek eklem
    const [iyi, az, fazla] = [yap(0, 0.9), yap(1, 0.3), yap(2, 1.8)];
    assert.equal(gradeJoint(iyi).label, 'İyi eklem');
    return {
      'Lehim miktarı, 0,9 s tel': iyi.v * 100,
      'Lehim miktarı, 1,8 s tel': fazla.v * 100,
      '0,3 s tel verilen eklem': gradeJoint(az).label,
      '1,8 s tel verilen eklem': gradeJoint(fazla).label,
      'Pedin erime süresi, keski uç': isit({ tipSize: 'chisel' }, (j) => j.Tp >= 183),
      'Pedin erime süresi, konik uç': isit({ tipSize: 'fine' }, (j) => j.Tp >= 183),
    };
  },
  'l13-hatalar': (t) => {
    t.run(0.05);
    const r = { 'Pil akımı, köprü varken': t.A('battery'), 'LED gerilimi, köprü varken': t.V('led') };
    for (const n of ['E10', 'G10']) clearJoint(t.c.components.find(isSolderable), delik(t, n));
    t.sim.changed();
    t.run(0.05);
    r['Pil akımı, köprü temiz, E8 soğukken'] = t.A('battery');
    lehimle(t, delik(t, 'E8'), { isi: 2.2, tel: 0.3 });
    r['LED akımı, onarımdan sonra'] = t.A('led');
    return r;
  },
  'l13-kit': (t) => {
    const b = t.c.components.find(isSolderable);
    const uclar = [...occupants(t.c, b).keys()];
    t.run(0.05);
    const r = { 'Lehimlenecek eklem sayısı': boardSummary(t.c, b).none, 'LED akımı, lehimden önce': t.A('led'), 'FR4 pedinin erime süresi, 330 °C': isit({ board: 'pcb' }, (j) => j.Tp >= 183) };
    for (const h of uclar) lehimle(t, h);
    assert.equal(boardSummary(t.c, b).good, 6);
    t.set('battery', { voltage: 6 });
    t.run(0.05);
    r['LED akımı, 6 V pil'] = t.A('led');
    t.set('battery', { voltage: 9 });
    t.set('resistor', { resistance: 1000 });
    t.run(0.05);
    r['LED akımı, 9 V ve 1 kΩ'] = t.A('led');
    return r;
  },
  'l13-sokme': (t) => {
    const b = t.c.components.find(isSolderable);
    t.c.addWire({ id: t.find('led').id, t: 1 }, { id: b.id, t: delik(t, 'G5') });
    lehimle(t, delik(t, 'G5'));
    const r = { 'LED akımı, jumper takılı, 4,7 kΩ': t.A('led') };
    for (const n of ['A3', 'E3']) clearJoint(b, delik(t, n));
    t.set('resistor', { resistance: 470 });
    for (const n of ['A3', 'E3']) lehimle(t, delik(t, n));
    r['LED akımı, 470 Ω takılınca'] = t.A('led');
    const eklem = (tel) => runSequence(makeJoint(), { tip: 330, board: 'strip' }, [[2, { contact: true }], [tel, { contact: true, feed: true }]]);
    const bol = eklem(1.8);
    pump(bol);
    r['%198’lik eklemde bir pompa basışından kalan'] = bol.v * 100;
    const j = eklem(0.9);
    let s = 0;
    for (; j.v > 0 && s < 5; s += 0.01) wick(j, 0.01);
    r['%99’luk eklemi fitille temizleme süresi'] = s;
    for (const uc of [400, 330]) r[`Boş pedin kalkma süresi, ${uc} °C`] = isit({ tip: uc, board: 'strip' }, (x) => x.lifted, makeJoint(false));
    return r;
  },
  'l13-pcb': (t) => {
    const yanik = () => t.A('led') > 0.002;
    t.run(1);
    t.bekle(() => !yanik());
    t.bekle(yanik);
    const a = t.bekle(() => !yanik());
    const b = t.bekle(yanik);
    t.run(0.05);
    const r = { 'LED’in yanık kalma süresi': a, 'LED’in sönük kalma süresi': b, 'Yanıp sönme frekansı': 1 / (a + b), 'LED akımı, yanarken': t.A('led') };
    const d = autoPlace(t.c);
    Object.assign(d, (({ tracks, vias }) => ({ tracks, vias }))(autoRoute(d)));
    assert.ok(d.tracks.length > 0);
    r['DRC ihlali, yönlendirmeden sonra'] = runDrc(d).length;
    r['Gerber paketindeki dosya'] = gerberFiles(d).length;
    return r;
  },
};

/** Ölçülen sayı ile hücre arasındaki izinli bağıl fark; varsayılan %3. */
const PAY = {
  // sönme anı, PIR çıkışının 200 ms’lik döngünün neresine düştüğüne bağlı
  'l8-hareket|Hareket bitince lambanın yanık kaldığı süre': 0.04,
  'l12-ev|Hareket bitince sönme süresi (tutma 3 s)': 0.07,
};

for (const [id, olc] of Object.entries(OLCUM)) {
  test(`${id}: Simülasyon sütunu yeniden ölçüldü`, async () => {
    const { lab } = LABS[id];
    const olculen = await olc(ac(id));
    for (const [ad, , hucre] of lab.expected.slice(1)) {
      assert.ok(ad in olculen, `${id}: "${ad}" ölçülmüyor`);
      const v = olculen[ad];
      if (typeof v === 'string') {
        assert.equal(hucre, v, `${id}: ${ad}`);
        continue;
      }
      const n = labNumber(hucre);
      assert.ok(n && Number.isFinite(v), `${id}: ${ad}: ${hucre} / ${v}`);
      if (n.v === 0) {
        assert.ok(Math.abs(v) < 1e-4, `${id}: ${ad}: ${v}`);
        continue;
      }
      const pay = PAY[`${id}|${ad}`] ?? 0.03;
      assert.ok(Math.abs(v - n.v) <= pay * Math.abs(n.v) + 1e-9, `${id}: ${ad}: föyde ${hucre}, ölçülen ${v}`);
    }
    for (const ad of Object.keys(olculen)) assert.ok(lab.expected.some((r) => r[0] === ad), `${id}: "${ad}" föyde yok`);
  });
}

test('les-b: 7–13. seviyenin her dersi ölçülüyor', () => {
  const dersler = LESSONS.filter((l) => l.level >= 7 && l.level <= 13).map((l) => l.id);
  assert.deepEqual(Object.keys(LABS), dersler);
  assert.deepEqual(Object.keys(OLCUM), dersler);
});
