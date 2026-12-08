import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICES, DEVICE_CATS, filterDevices } from '../src/devices/catalog.js';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';
import { hasPart, getPart } from '../src/parts/index.js';

function open(id) {
  const d = DEVICES.find((q) => q.id === id);
  assert.ok(d?.build, id);
  const c = d.build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const r = (comp) => sim.result.comp.get(comp.id);
  const I = (comp) => Math.abs(r(comp)?.I ?? 0);
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const burned = () => c.components.filter((k) => k.props.burned || k.props.blown).map((k) => k.type);
  return { c, sim, find, run, r, I, set, burned };
}

test('cihaz kataloğu: alanlar, kimlikler, parça ve proje başvuruları geçerli', () => {
  assert.ok(DEVICES.length >= 16);
  const ids = new Set();
  const cats = new Set(DEVICE_CATS.map((x) => x[0]));
  for (const d of DEVICES) {
    assert.ok(!ids.has(d.id), `yinelenen ${d.id}`);
    ids.add(d.id);
    assert.ok(cats.has(d.cat), `${d.id} kategori`);
    for (const k of ['name', 'icon', 'summary', 'safety', 'fact']) assert.ok(d[k], `${d.id}.${k}`);
    assert.ok(d.steps.length >= 3, `${d.id} adımlar`);
    assert.ok(d.blocks.length >= 3, `${d.id} blok şeması`);
    assert.ok(d.parts.length >= 4, `${d.id} parçalar`);
    for (const p of d.parts) {
      assert.ok(p.name && p.role, `${d.id} parça adı/görevi`);
      if (p.type) assert.ok(hasPart(p.type), `${d.id}: ${p.type}`);
    }
    for (const [, type] of d.blocks) if (type) assert.ok(hasPart(type), `${d.id} blok: ${type}`);
    assert.ok(d.build || d.project, `${d.id} simülasyonu`);
    if (d.project) assert.ok(PROJECTS.some((p) => p.name === d.project), `${d.id}: ${d.project}`);
  }
  assert.ok(DEVICES.filter((d) => d.build).length >= 10);
});

test('cihaz araması: kategori ve Türkçe duyarsız arama', () => {
  assert.ok(filterDevices(DEVICES, { cat: 'home' }).every((d) => d.cat === 'home'));
  assert.ok(filterDevices(DEVICES, { q: 'BUZDOLABI' }).some((d) => d.id === 'buzdolabi'));
  assert.ok(filterDevices(DEVICES, { q: 'kopru diyot' }).some((d) => d.id === 'led-ampul'));
  assert.equal(filterDevices(DEVICES, { q: 'zzzz' }).length, 0);
});

test('cihaz devreleri: hepsi 2 sn yanık parça olmadan çalışır', () => {
  for (const d of DEVICES.filter((q) => q.build)) {
    const x = open(d.id);
    x.run(2);
    assert.deepEqual(x.burned(), [], d.id);
    const b = x.c.components.find((k) => getPart(k.type).board);
    if (b) assert.equal(x.sim.states.get(b.id).error, null, d.id);
  }
});

test('LED ampul: şebekeden LED dizisi yanar', () => {
  const x = open('led-ampul');
  x.run(1);
  assert.ok(x.I(x.find('led', 3)) > 0.005, String(x.I(x.find('led', 3))));
});

test('şarj adaptörü: çıkış 5 V', () => {
  const x = open('sarj-aleti');
  x.run(1);
  const v = Math.abs(x.r(x.find('voltmeter')).V);
  assert.ok(Math.abs(v - 5) < 0.2, String(v));
});

test('kumanda: tuşa basınca IR LED ışık verir', () => {
  const x = open('kumanda');
  x.run(0.1);
  assert.ok(x.I(x.find('irled')) < 1e-4);
  x.set(x.find('button'), { pressed: true });
  x.run(0.1);
  assert.ok(x.I(x.find('irled')) > 0.01);
});

test('buzdolabı: soğukta kompresör durur, ısınınca çalışır', () => {
  const x = open('buzdolabi');
  x.set(x.find('ntc'), { temperature: 2 });
  x.run(0.5);
  assert.ok(x.I(x.find('motor')) < 0.01, 'soğukta durmalı');
  x.set(x.find('ntc'), { temperature: 12 });
  x.run(0.5);
  assert.ok(x.I(x.find('motor')) > 0.1, 'ısınınca çalışmalı');
});

test('saç kurutma: anahtar kapanınca ısıtıcı ve fan akım çeker, sigorta atmaz', () => {
  const x = open('sac-kurutma');
  x.run(0.2);
  assert.ok(x.I(x.find('motor')) < 1e-4);
  x.set(x.find('switch'), { closed: true });
  x.run(1);
  assert.ok(x.I(x.find('motor')) > 0.3 && x.I(x.find('resistor')) > 0.8);
  assert.deepEqual(x.burned(), []);
});

test('duman dedektörü: gaz yükselince alarm', () => {
  const x = open('duman-dedektoru');
  x.run(0.3);
  assert.ok(x.I(x.find('led')) < 0.003, 'temiz havada sessiz');
  x.set(x.find('mq2'), { ppm: 5000 });
  x.run(0.3);
  assert.ok(x.I(x.find('led')) > 0.003, 'dumanda alarm');
});

test('hareket lambası: hareket olunca lamba yanar', () => {
  const x = open('hareket-lambasi');
  x.run(0.2);
  assert.ok(x.I(x.find('lamp')) < 0.01);
  x.set(x.find('pir'), { motion: true });
  x.run(0.3);
  assert.ok(x.I(x.find('lamp')) > 0.2);
});

test('kapı zili: düğmeye basınca öter', () => {
  const x = open('kapi-zili');
  x.run(0.1);
  assert.ok(!x.r(x.find('buzzer')).sounding);
  x.set(x.find('button'), { pressed: true });
  x.run(0.1);
  assert.ok(x.I(x.find('buzzer')) > 0.005);
});

test('otomatik kapı: hareket olunca açılır', () => {
  const x = open('otomatik-kapi');
  x.run(0.3);
  x.set(x.find('pir'), { motion: true });
  x.run(0.6);
  const b = x.find('uno');
  assert.ok(x.sim.states.get(b.id).serial.some((l) => l.includes('aciliyor')));
  assert.ok(x.r(x.find('servo')).angle > 60);
});

test('bahçe lambası: gündüz söner, gece yanar', () => {
  const x = open('bahce-lambasi');
  x.run(0.3);
  assert.ok(x.I(x.find('led')) < 0.003, 'gündüz sönük');
  x.set(x.find('ldr'), { lux: 1 });
  x.set(x.find('solar'), { irradiance: 0 });
  x.run(0.3);
  assert.ok(x.I(x.find('led')) > 0.005, 'gece yanık');
});

test('cihaz kataloğu: her cihazın ayrıntılı anlatımı, tipik değerleri, arızaları ve ipuçları var', () => {
  assert.ok(DEVICES.length >= 32, String(DEVICES.length));
  for (const cat of DEVICE_CATS) assert.ok(DEVICES.filter((d) => d.cat === cat[0]).length >= 6, cat[0]);
  for (const d of DEVICES) {
    assert.ok(Array.isArray(d.detail) && d.detail.length >= 3, `${d.id} detail`);
    assert.ok(d.detail.join(' ').length >= 900, `${d.id} detail uzunluğu ${d.detail.join(' ').length}`);
    assert.ok(d.steps.length >= 4, `${d.id} adımlar`);
    assert.ok(Array.isArray(d.specs) && d.specs.length >= 4, `${d.id} specs`);
    for (const s of d.specs) assert.ok(s.length === 2 && s[0] && s[1], `${d.id} spec`);
    assert.ok(Array.isArray(d.faults) && d.faults.length >= 3, `${d.id} faults`);
    for (const f of d.faults) assert.ok(f.length === 2 && f[0] && f[1], `${d.id} fault`);
    assert.ok(Array.isArray(d.tips) && d.tips.length >= 2, `${d.id} tips`);
  }
});

const serial = (x) => x.sim.states.get(x.find('uno').id).serial;

test('su ısıtıcısı: soğukken ısıtır, ~96 °C’yi geçince keser', () => {
  const x = open('su-isiticisi');
  x.run(0.5);
  assert.ok(x.I(x.find('resistor', 1)) > 0.8, 'soğukta ısıtmalı');
  x.set(x.find('ntc'), { temperature: 90 });
  x.run(0.4);
  assert.ok(x.I(x.find('resistor', 1)) > 0.8, '90 °C’de hâlâ ısıtmalı');
  x.set(x.find('ntc'), { temperature: 100 });
  x.run(0.4);
  assert.ok(x.I(x.find('resistor', 1)) < 0.01, 'kaynayınca kesmeli');
});

test('ekmek kızartma: kola basınca ısıtıcı çalışır, süre (~2,4 s) dolunca durur', () => {
  const x = open('ekmek-kizartma');
  const heat = () => x.I(x.find('resistor', 2));
  x.run(0.5);
  assert.ok(heat() < 0.01);
  x.set(x.find('button'), { pressed: true });
  x.run(0.2);
  x.set(x.find('button'), { pressed: false });
  x.run(1);
  assert.ok(heat() > 0.8, 'kızartıyor');
  x.run(2.5);
  assert.ok(heat() < 0.01, 'süre doldu');
});

test('klima: 26 °C üstünde fan çalışır, histerezisle 24 °C altında durur', () => {
  const x = open('klima');
  x.run(1);
  assert.ok(x.I(x.find('fan')) < 0.01);
  x.set(x.find('lm35'), { temperature: 30 });
  x.run(1);
  assert.ok(x.I(x.find('fan')) > 0.05);
  assert.ok(serial(x).some((l) => l.includes('sogutma basladi')));
  x.set(x.find('lm35'), { temperature: 25 });
  x.run(1);
  assert.ok(x.I(x.find('fan')) > 0.05, 'ara bölgede çalışmaya devam');
  x.set(x.find('lm35'), { temperature: 22 });
  x.run(1);
  assert.ok(x.I(x.find('fan')) < 0.01);
});

test('bluetooth hoparlör: LM386 hoparlöre AC ses sinyali verir', () => {
  const x = open('bluetooth-hoparlor');
  let mn = 0, mx = 0;
  for (let i = 0; i < 60; i++) {
    x.run(1 / 60);
    const v = x.r(x.find('speaker')).V;
    mn = Math.min(mn, v);
    mx = Math.max(mx, v);
  }
  assert.ok(mx > 0.5 && mn < -0.5, `${mn} ${mx}`);
  assert.deepEqual(x.burned(), []);
});

test('powerbank: USB takılıyken hücre dolar, çekilince yük hücreden beslenir', () => {
  const x = open('powerbank');
  x.run(0.5);
  assert.ok(x.r(x.find('ammeter')).I > 0.5, 'şarj akımı');
  x.set(x.find('switch'), { closed: false });
  x.run(0.5);
  assert.ok(x.r(x.find('ammeter')).I < 0, 'hücre boşalıyor');
  assert.ok(x.I(x.find('resistor', 1)) > 0.05, 'yük çalışıyor');
});

test('oyun kumandası: kol ve düğme seri porta yazılır, titreşim çalışır', () => {
  const x = open('oyun-kumandasi');
  x.run(0.5);
  assert.ok(serial(x).includes('X=0 Y=0'));
  assert.ok(x.I(x.find('vibmotor')) < 0.005);
  x.set(x.find('joystick'), { x: 100, pressed: true });
  x.run(0.5);
  assert.ok(serial(x).some((l) => /^X=(4|5)\d\d /.test(l)));
  assert.ok(x.I(x.find('vibmotor')) > 0.04);
});

test('hırsız alarmı: kapı açılınca öter, kurma anahtarı kapalıyken susar', () => {
  const x = open('hirsiz-alarmi');
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) < 0.001);
  x.set(x.find('reed'), { magnet: false });
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) > 0.01);
  x.set(x.find('switch'), { closed: false });
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) < 0.001);
});

test('park sensörü: uzakta sessiz, 20 cm’de sürekli öter', () => {
  const x = open('park-sensoru');
  x.run(1);
  assert.ok(serial(x).some((l) => l.includes('150 cm')));
  assert.ok(x.I(x.find('buzzer')) < 0.001);
  x.set(x.find('hcsr04'), { distance: 20 });
  x.run(1);
  assert.ok(serial(x).includes('DUR!'));
  assert.ok(x.I(x.find('buzzer')) > 0.005);
});

test('su baskın alarmı: kuruyken sessiz, su değince öter', () => {
  const x = open('su-baskin-alarmi');
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) < 0.001);
  x.set(x.find('waterlevel'), { depth: 15 });
  x.run(0.3);
  assert.ok(x.I(x.find('buzzer')) > 0.01);
});

test('CO dedektörü: temiz havada yeşil, CO yükselince alarm', () => {
  const x = open('co-dedektoru');
  x.run(1);
  assert.ok(x.I(x.find('led', 1)) > 0.005, 'yeşil yanık');
  assert.ok(x.I(x.find('led', 0)) < 0.001);
  x.set(x.find('mq7'), { ppm: 400 });
  x.run(1);
  assert.ok(serial(x).some((l) => l.includes('ALARM')));
  assert.ok(x.I(x.find('led', 0)) > 0.005, 'kırmızı yanık');
});

test('güneş şarj kontrolcüsü: gündüz aküyü doldurur, gece ters akım yok', () => {
  const x = open('gunes-sarj-kontrolcusu');
  x.run(1);
  assert.ok(x.r(x.find('ammeter')).I > 0.1, String(x.r(x.find('ammeter')).I));
  x.set(x.find('solar'), { irradiance: 0 });
  x.run(1);
  assert.ok(Math.abs(x.r(x.find('ammeter')).I) < 0.001);
});

test('UPS: elektrik kesilince yük aküden beslenmeye devam eder', () => {
  const x = open('ups');
  x.run(0.5);
  assert.ok(x.I(x.find('lamp')) > 0.4);
  x.set(x.find('switch'), { closed: false });
  x.run(0.5);
  assert.ok(x.I(x.find('lamp')) > 0.4, 'kesintide yük çalışır');
  assert.ok(x.I(x.find('battery')) > 0.4, 'akım aküden');
});

test('trafik lambası: yeşille başlar, yaya butonuyla kırmızıya geçer', () => {
  const x = open('trafik-lambasi');
  x.run(1);
  let L = x.r(x.find('trafficmod')).lights;
  assert.ok(L[2] > 0.5 && L[0] < 0.1, 'yeşil');
  x.set(x.find('button'), { pressed: true });
  x.run(0.2);
  x.set(x.find('button'), { pressed: false });
  x.run(1.5);
  L = x.r(x.find('trafficmod')).lights;
  assert.ok(L[0] > 0.5 && L[2] < 0.1, 'kırmızı');
  assert.ok(serial(x).some((l) => l.includes('Yaya bekliyor')));
});

test('akıllı sayaç: lamba ~6 W, ısıtıcı eklenince ~18 W', () => {
  const x = open('akilli-sayac');
  const watt = () => parseFloat(serial(x).at(-1).split('Guc: ')[1]);
  x.run(1.2);
  assert.ok(Math.abs(watt() - 6) < 1, serial(x).at(-1));
  x.set(x.find('switch', 1), { closed: true });
  x.run(1.2);
  assert.ok(Math.abs(watt() - 18) < 1.5, serial(x).at(-1));
});
