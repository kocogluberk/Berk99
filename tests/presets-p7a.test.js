// p7a projeleri (projesi olmayan dersler): her biri kurulur, 2 s hatasız çalışır, hiçbir parça yanmaz,
// META.lesson o derse işaret eder ve her proje dersin konusunu gösteren bir davranış sergiler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PROJECTS as MINE,
  META as MY_META,
  UNI_META,
  EN,
  COLOR3,
  OHM,
  HEAT,
  KICK,
  OSC555,
  AQUA,
  TORCH,
  RELAYDRV,
  BUDGET,
  USBIND,
  fumeBoard,
} from '../src/presets-p7a.js';
import { PROJECTS, META } from '../src/projects.js';
import { LESSONS } from '../src/lessons/index.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';
import { solderPerfect } from '../src/solder/board.js';
import { autoPlace } from '../src/pcb/place.js';
import { autoRoute } from '../src/pcb/route.js';
import { runDrc } from '../src/pcb/drc.js';

const TARGET = [
  'l1-direnc', 'l2-ohm', 'l2-guc', 'l3-breadboard', 'l3-bobin', 'l5-osiloskop', 'l6-debug', 'l7-degisken', 'l7-kosul',
  'l7-proje', 'l11-surec', 'l11-datasheet', 'l11-butce', 'l11-guvenilir', 'l11-uretim', 'l13-guvenlik', 'l13-pcb',
];

function setup(name, circuit = null) {
  const p = MINE.find((q) => q.name === name);
  assert.ok(p, name);
  const c = circuit || p.build();
  const sim = new Simulation(c);
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const R = (comp) => sim.result.comp.get(comp.id);
  const I = (comp) => Math.abs(R(comp)?.I ?? 0);
  const V = (comp) => R(comp)?.V ?? 0;
  const ledOn = (led) => I(led) > 0.002;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const board = c.components.find((x) => getPart(x.type).board);
  const serial = () => sim.states.get(board.id).serial;
  const last = (s) => [...serial()].reverse().find((l) => String(l).includes(s));
  return { c, sim, run, find, R, I, V, ledOn, set, board, serial, last };
}

const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol * Math.abs(b), `${m}: ${a} ≉ ${b}`);

test('p7a: her hedef derse en az bir proje; adlar benzersiz, META ve EN eksiksiz', () => {
  const all = PROJECTS.map((p) => p.name);
  assert.equal(new Set(all).size, all.length, 'katalogda adlar benzersiz');
  const lessons = new Map(LESSONS.map((l) => [l.id, l]));
  assert.equal(Object.keys(UNI_META).length, 0);
  for (const id of TARGET) assert.ok(MINE.some((p) => MY_META[p.name].lesson === id), `${id} projesiz`);
  for (const p of MINE) {
    assert.ok(all.includes(p.name), p.name);
    const m = MY_META[p.name];
    assert.ok(m && m.desc && [1, 2, 3].includes(m.lvl), `${p.name} META`);
    assert.equal(META[p.name], m);
    assert.ok(lessons.has(m.lesson), `${p.name}: ders ${m.lesson}`);
    assert.ok(lessons.get(m.lesson).level <= 13, `${p.name}: seviye 14+ ders föy ister`);
    assert.ok(EN[p.name] && EN[m.desc], `${p.name} İngilizcesi`);
  }
});

test('p7a: hepsi 2 sn hatasız çalışır, hiçbir parça yanmaz', () => {
  for (const p of MINE) {
    const x = setup(p.name);
    x.run(2);
    if (x.board) assert.equal(x.sim.states.get(x.board.id).error, null, `${p.name}: ${x.sim.states.get(x.board.id).error?.message}`);
    for (const k of x.c.components) assert.ok(!k.props.burned && !k.props.blown, `${p.name}: ${k.type} yandı`);
  }
});

// ---------------------------------------------------------------- masa devreleri

test('renk kodu: üç kolun akımı (9 − V_F)/R, parlaklık sırası 470 Ω > 1 kΩ > 4,7 kΩ', () => {
  const x = setup('Renk kodlu dirençlerle üç parlaklıkta LED');
  x.run(0.5);
  const leds = [0, 1, 2].map((i) => x.find('led', i));
  COLOR3.I.forEach((ma, i) => near(x.I(x.find('ammeter', i)) * 1000, ma, 0.1, `kol ${i + 1}`));
  assert.ok(x.I(leds[0]) > x.I(leds[1]) && x.I(leds[1]) > x.I(leds[2]));
  assert.ok(x.I(leds[0]) < 0.02, 'LED 20 mA altında');
});

test('Ohm yasası: V / I = Rx, gerilim iki katına çıkınca akım da iki katına çıkar', () => {
  const x = setup('Ohm yasasıyla etiketsiz direnci bulma');
  x.run(0.3);
  const v = x.V(x.find('voltmeter'));
  const i = x.I(x.find('ammeter'));
  near(i * 1000, OHM.I, 0.02, 'akım');
  near(v / i, OHM.R, 0.02, 'R = V/I');
  x.set(x.find('dcsupply'), { voltage: 2 * OHM.V });
  x.run(0.3);
  near(x.I(x.find('ammeter')), 2 * i, 0.02, 'iki kat akım');
});

test('güç: 47 Ω ısıtıcı P = V²/R ≈ 3,06 W, 5 W direnç yanmaz; ¼ W olsaydı yanardı', () => {
  const x = setup('Güç direnciyle 12 V ısıtıcı (P = V²/R)');
  x.run(1);
  const r = x.find('resistor');
  near(x.V(x.find('voltmeter')) * x.I(x.find('ammeter')), HEAT.P, 0.03, 'P');
  assert.ok(!r.props.burned);
  x.set(r, { ratedPower: 0.25, kind: 'carbon' });
  x.run(15);
  assert.ok(r.props.burned, '¼ W yanmalı');
});

test('breadboard: alt raylar köprüyle beslenir, dört LED de yanar', () => {
  const x = setup('Breadboard’da dört LED: üst ve alt yarıyı besleme');
  x.run(0.3);
  for (let i = 0; i < 4; i++) assert.ok(x.ledOn(x.find('led', i)), `LED ${i + 1}`);
});

test('bobin: anahtar kapalıyken LED sönük; açılınca LED kısa süre çakar ve söner', () => {
  const x = setup('Bobinin geri tepmesi: anahtar açılınca çakan LED');
  x.run(1);
  const led = x.find('led');
  assert.ok(!x.ledOn(led), 'kapalıyken sönük');
  near(x.I(x.find('ammeter')) * 1000, KICK.I0, 0.03, 'bobin akımı');
  x.set(x.find('switch'), { closed: false });
  x.sim.advance(1 / 60);
  assert.ok(x.I(led) * 1000 > 5, `çakma: ${x.I(led) * 1000} mA`);
  x.run(0.3);
  assert.ok(!x.ledOn(led), 'sonra söner');
});

test(`osiloskop: 555 periyodu ≈ ${OSC555.T.toFixed(1)} ms, kondansatör ⅓–⅔ VCC arasında`, () => {
  const x = setup('555 frekansını osiloskopla ölçme');
  x.run(2);
  const buf = x.sim.states.get(x.find('scope').id).buf;
  const edges = [];
  for (let i = 1; i < buf.length; i++) if (buf[i - 1][1] < 4.5 && buf[i][1] >= 4.5) edges.push(buf[i][0]);
  assert.ok(edges.length >= 4, 'en az 4 yükselen kenar');
  const T = ((edges[edges.length - 1] - edges[0]) / (edges.length - 1)) * 1000;
  near(T, OSC555.T, 0.08, 'periyot');
  const ch2 = buf.map((b) => b[2]).filter((v) => v != null);
  near(Math.min(...ch2), 3, 0.1, 'alt eşik');
  near(Math.max(...ch2), 6, 0.1, 'üst eşik');
});

test('el feneri: LED başına ≈ 14 mA, toplam ≈ 42 mA, pil ömrü ≥ 40 saat', () => {
  const x = setup('Gereksinimden prototipe: üç LED’li el feneri');
  x.run(0.3);
  const i = x.I(x.find('ammeter')) * 1000;
  near(i, TORCH.I, 0.08, 'toplam');
  assert.ok(TORCH.cap / i >= 40, 'gereksinim');
  for (let k = 0; k < 3; k++) assert.ok(x.ledOn(x.find('led', k)));
});

test('röle sürücü: anahtarla röle çeker, I_C < 100 mA, transistör doyumda, lamba yanar; açınca bırakır', () => {
  const x = setup('Datasheet’e göre röle sürücü (BC547 + 1N4148)');
  x.run(0.3);
  assert.ok(!x.R(x.find('relay')).on);
  x.set(x.find('switch'), { closed: true });
  x.run(0.5);
  assert.ok(x.R(x.find('relay')).on, 'çeker');
  const ic = x.I(x.find('ammeter')) * 1000;
  near(ic, RELAYDRV.Ic, 0.05, 'bobin akımı');
  assert.ok(ic < RELAYDRV.IcMax);
  assert.equal(x.R(x.find('npn')).region, 'doyum');
  assert.ok(x.I(x.find('lamp')) > 0.1, 'lamba');
  x.set(x.find('switch'), { closed: false });
  x.run(0.5);
  assert.ok(!x.R(x.find('relay')).on, 'bırakır');
  assert.ok(x.I(x.find('lamp')) < 1e-3);
});

test('güç bütçesi: toplam akım bloklar toplamı; fan kapanınca fan akımı kadar düşer', () => {
  const x = setup('Güç bütçesi: 12 V adaptörde fan, LED’ler ve 5 V hat');
  x.run(0.5);
  near(x.I(x.find('ammeter')) * 1000, BUDGET.total, 0.04, 'toplam');
  assert.ok(x.R(x.find('fan')).speed > 0.9);
  x.set(x.find('switch'), { closed: false });
  x.run(0.5);
  near(x.I(x.find('ammeter')) * 1000, BUDGET.total - BUDGET.fan, 0.05, 'fansız');
});

test('USB-C modülü: mavi LED ≈ 12 mA; USB kapalıyken (rocker açık) söner', () => {
  const x = setup('Ürünleşmiş USB-C gösterge modülü');
  x.run(0.3);
  near(x.I(x.find('led')) * 1000, USBIND.I, 0.1, 'LED akımı');
  x.set(x.find('rocker'), { closed: false });
  x.run(0.3);
  assert.ok(!x.ledOn(x.find('led')));
});

test('duman emici kartı: lehimsiz fan dönmez; lehimlenince fan döner ve LED yanar, anahtarla durur', () => {
  let x = setup('Lehim dumanı emici kartı (şeritli pertinaks)');
  x.run(0.5);
  assert.equal(x.R(x.find('fan')).speed, 0, 'lehimsiz');
  const b = fumeBoard();
  solderPerfect(b.c, b.bb);
  x = setup('Lehim dumanı emici kartı (şeritli pertinaks)', b.c);
  x.run(1);
  assert.ok(x.R(x.find('fan')).speed > 0.9, 'fan döner');
  assert.ok(x.ledOn(x.find('led')), 'LED');
  x.set(x.find('switch'), { closed: false });
  x.run(0.5);
  assert.equal(x.R(x.find('fan')).speed, 0);
  assert.ok(!x.ledOn(x.find('led')));
});

test('alacakaranlık anahtarı: aydınlıkta söner, karanlıkta yanar; PCB %100 yönlendirilir ve DRC temiz', () => {
  const x = setup('PCB’ye hazır alacakaranlık anahtarı');
  x.run(0.5);
  assert.ok(!x.ledOn(x.find('led')), 'aydınlık');
  x.set(x.find('ldr'), { lux: 1 });
  x.run(0.5);
  assert.ok(x.ledOn(x.find('led')), 'karanlık');
  const d = autoPlace(MINE.find((p) => p.name === 'PCB’ye hazır alacakaranlık anahtarı').build());
  const r = autoRoute(d);
  d.tracks = r.tracks;
  d.vias = r.vias;
  assert.equal(r.unrouted.length, 0, JSON.stringify(r.unrouted));
  assert.deepEqual(runDrc(d).map((e) => e.msg), []);
});

// ---------------------------------------------------------------- Arduino

test('ortalamalı voltmetre: pot ortada ≈ 2,50 V, %80’de ≈ 4,0 V', () => {
  const x = setup('Ortalamalı voltmetre (hata ayıklayıcıyla izle)');
  x.run(1);
  const v = () => parseFloat(x.last('Gerilim:').split('Gerilim:')[1]);
  near(v(), 2.5, 0.03, 'orta');
  x.set(x.find('potentiometer'), { position: 80 });
  x.run(1);
  near(v(), 4.0, 0.04, '%80');
});

test('çalışma süresi: sa:dk:sn biçimi, saniye artar, LED her döngüde değişir', () => {
  const x = setup('Çalışma süresi sayacı (değişken türleri)');
  x.run(2.2);
  assert.ok(x.serial().some((l) => String(l).includes('Sure 00:00:02')), x.serial().slice(-3).join(' | '));
  const tur = parseInt(x.last('Tur:').split('Tur:')[1], 10);
  assert.ok(tur >= 4, `tur ${tur}`);
  const led = x.find('led');
  const a = x.ledOn(led);
  x.run(0.5);
  assert.notEqual(x.ledOn(led), a, 'LED değişir');
});

test('pil test cihazı: 9 V yeşil, 7,5 V sarı, 6 V kırmızı', () => {
  const x = setup('Pil test cihazı: if / else if ile üç LED');
  const [g, y, r] = [0, 1, 2].map((i) => x.find('led', i));
  const bat = x.find('battery');
  const check = (V, on, word) => {
    x.set(bat, { voltage: V });
    x.run(0.8);
    for (const led of [g, y, r]) assert.equal(x.ledOn(led), led === on, `${V} V`);
    assert.ok(x.last('Pil:').includes(word), `${V} V: ${x.last('Pil:')}`);
  };
  check(9, g, 'IYI');
  check(7.5, y, 'ZAYIF');
  check(6, r, 'BITMIS');
});

test(`akvaryum: ${AQUA.lo} °C altında ısıtıcı açılır, ölü bantta durumunu korur, ${AQUA.hi} °C üstünde kapanır`, () => {
  const x = setup('Histerezisli akvaryum ısıtıcısı (LM35 + röle)');
  const s = x.find('lm35');
  const heat = () => x.I(x.find('lamp')) > 0.2;
  const go = (t) => {
    x.set(s, { temperature: t });
    x.run(0.8);
  };
  go(22);
  assert.ok(heat(), '22 °C açık');
  near(x.V(x.find('lamp')) * x.I(x.find('lamp')), AQUA.P, 0.05, 'ısıtıcı gücü');
  go(25);
  assert.ok(heat(), '25 °C (yükselirken) açık kalır');
  go(27);
  assert.ok(!heat(), '27 °C kapalı');
  go(25);
  assert.ok(!heat(), '25 °C (düşerken) kapalı kalır');
  go(23);
  assert.ok(heat(), '23 °C yeniden açık');
});

test('güvenilir buton: bırakıkken pin 5 V (BOS), her basış bir kez sayılır ve LED’i çevirir', () => {
  const x = setup('Güvenilir buton: dış pull-up ve RC debounce');
  x.run(0.5);
  assert.ok(x.serial().some((l) => String(l).includes('BOS')));
  assert.ok(!x.serial().some((l) => String(l).includes('BASILDI')), 'basmadan sayım yok');
  const btn = x.find('button');
  const led = x.find('led');
  for (let k = 1; k <= 3; k++) {
    x.set(btn, { pressed: true });
    x.run(0.4);
    x.set(btn, { pressed: false });
    x.run(0.4);
    assert.ok(x.last('BASILDI').includes(`BASILDI: ${k}`), x.last('BASILDI'));
    assert.equal(x.ledOn(led), k % 2 === 1, `LED ${k}`);
  }
  assert.equal(x.serial().filter((l) => String(l).includes('BASILDI')).length, 3);
});
