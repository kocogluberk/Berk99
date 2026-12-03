import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MORE_PROJECTS } from '../src/presets-extra.js';
import { PROJECTS, META, projectInfo } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

function setup(name) {
  const p = MORE_PROJECTS.find((q) => q.name === name);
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
  const noErr = () => board && assert.equal(st().error, null, st().error?.message);
  const I = (comp) => Math.abs(sim.result.comp.get(comp.id)?.I ?? 0);
  const ledOn = (led) => I(led) > 0.003;
  const set = (comp, props) => {
    Object.assign(comp.props, props);
    sim.changed();
  };
  const send = (text) => (st().rt.rxSet ? st().rt.rxSet(text) : st().rx.push(...text));
  return { c, sim, find, run, serial, has, noErr, I, ledOn, set, send };
}

/** Bir süre boyunca LED'in hem yandığı hem söndüğü görüldü mü */
function blinks(x, led, secs) {
  const seen = new Set();
  for (let k = 0; k < secs * 60; k++) {
    x.sim.advance(1 / 60);
    seen.add(x.ledOn(led));
  }
  return seen.size === 2;
}

test('ek projeler: katalogda, açıklamalı ve kurulabilir', () => {
  assert.equal(MORE_PROJECTS.length, 24);
  const names = new Set(PROJECTS.map((p) => p.name));
  assert.equal(names.size, PROJECTS.length, 'proje adları benzersiz');
  for (const p of MORE_PROJECTS) {
    assert.ok(names.has(p.name), p.name);
    assert.ok(META[p.name]?.desc, `${p.name} açıklaması`);
    const info = projectInfo(p);
    assert.ok(info.total > 0, `${p.name} malzeme listesi`);
  }
});

test('ek projeler: hepsi 2 sn hatasız çalışır', () => {
  for (const p of MORE_PROJECTS) {
    const x = setup(p.name);
    x.run(2);
    x.noErr();
  }
});

test('gecikmeli lamba: buton bırakıldıktan sonra bir süre yanar, sonra söner', () => {
  const x = setup('Gecikmeli kapanan merdiven lambası');
  const led = x.find('led');
  x.run(0.2);
  assert.ok(!x.ledOn(led));
  x.set(x.find('button'), { pressed: true });
  x.run(0.5);
  x.set(x.find('button'), { pressed: false });
  x.run(3);
  assert.ok(x.ledOn(led), 'bırakıldıktan 3 sn sonra hâlâ yanmalı');
  x.run(20);
  assert.ok(!x.ledOn(led), 'sonunda sönmeli');
});

test('karanlıkta yanan lamba: aydınlıkta söner, karanlıkta yanar', () => {
  const x = setup('Karanlıkta yanan lamba (LDR + transistör)');
  x.run(0.2);
  assert.ok(!x.ledOn(x.find('led')));
  x.set(x.find('ldr'), { lux: 1 });
  x.run(0.2);
  assert.ok(x.ledOn(x.find('led')));
});

test('dokunmatik anahtar: 1 MΩ üzerinden bile LED yanar', () => {
  const x = setup('Dokunmatik anahtar (Darlington)');
  x.run(0.1);
  assert.ok(!x.ledOn(x.find('led')));
  x.set(x.find('button'), { pressed: true });
  x.run(0.1);
  assert.ok(x.ledOn(x.find('led')));
});

test('NTC sıcaklık alarmı: ısınınca öter', () => {
  const x = setup('Sıcaklık alarmı (NTC + LM358)');
  x.run(0.2);
  assert.ok(!x.ledOn(x.find('led')), 'oda sıcaklığında sessiz');
  x.set(x.find('ntc'), { temperature: 70 });
  x.run(0.2);
  assert.ok(x.ledOn(x.find('led')), 'sıcakta alarm');
});

test('555 PWM: motor akımı darbeli', () => {
  const x = setup('555 ile motor hız kontrolü (PWM)');
  const mot = x.find('motor');
  let lo = Infinity;
  let hi = 0;
  for (let k = 0; k < 240; k++) {
    x.sim.advance(1 / 60);
    lo = Math.min(lo, x.I(mot));
    hi = Math.max(hi, x.I(mot));
  }
  assert.ok(hi > 0.2 && lo < 0.01, `${lo} – ${hi}`);
});

test('koşan ışık: beş LED’in hepsi sırayla yanar', () => {
  const x = setup('Koşan ışık (555 + CD4017)');
  const leds = [0, 1, 2, 3, 4].map((i) => x.find('led', i));
  const lit = new Set();
  for (let k = 0; k < 8 * 60; k++) {
    x.sim.advance(1 / 60);
    leds.forEach((l, i) => x.ledOn(l) && lit.add(i));
  }
  assert.equal(lit.size, 5, [...lit].join(','));
});

test('LM317: çıkış gerilimi potansiyometreyle değişir', () => {
  const x = setup('Ayarlı güç kaynağı (LM317)');
  x.run(0.3);
  const vm = x.find('voltmeter');
  const v1 = Math.abs(x.sim.result.comp.get(vm.id).V);
  x.set(x.find('potentiometer'), { position: 90 });
  x.run(0.3);
  const v2 = Math.abs(x.sim.result.comp.get(vm.id).V);
  assert.ok(v1 > 1.2 && v1 < 14, `v1=${v1}`);
  assert.ok(Math.abs(v2 - v1) > 1, `${v1} → ${v2}`);
});

test('su seviyesi: şamandıra yükselince alarm', () => {
  const x = setup('Su seviyesi uyarıcı (şamandıra)');
  x.run(0.1);
  assert.ok(!x.ledOn(x.find('led')));
  x.set(x.find('reed'), { magnet: true });
  x.run(0.1);
  assert.ok(x.ledOn(x.find('led')));
});

test('RGB karıştırıcı: potansiyometre değerlerini yazar', () => {
  const x = setup('RGB renk karıştırıcı');
  x.run(0.8);
  x.noErr();
  assert.ok(x.has('R=204'), x.serial().join('|'));
});

test('elektronik zar: butona basınca 1-6 arası sayı', () => {
  const x = setup('Elektronik zar');
  x.run(0.3);
  x.set(x.find('button'), { pressed: true });
  x.run(0.8);
  x.set(x.find('button'), { pressed: false });
  x.run(0.3);
  x.noErr();
  const line = x.serial().find((l) => l.startsWith('Zar: '));
  assert.ok(line, x.serial().join('|'));
  const n = Number(line.slice(5));
  assert.ok(n >= 1 && n <= 6);
});

test('reaksiyon oyunu başlar', () => {
  const x = setup('Reaksiyon süresi oyunu');
  x.run(0.3);
  assert.ok(x.has('Hazir'));
});

test('LM35 termometre: sıcaklığı yazar', () => {
  const x = setup('Termometre (LM35 + LCD)');
  x.run(1.3);
  x.noErr();
  const v = Number(x.serial().at(-1).split(':')[1]);
  assert.ok(Math.abs(v - 24) < 1, x.serial().at(-1));
});

test('otomatik sulama: kuruyken pompa çalışır, ıslakken durur', () => {
  const x = setup('Otomatik bitki sulama');
  x.run(1);
  assert.ok(x.I(x.find('motor')) > 0.1, 'pompa çalışmalı');
  x.set(x.find('soil'), { moisture: 80 });
  x.run(1.2);
  assert.ok(x.I(x.find('motor')) < 0.01, 'pompa durmalı');
  assert.ok(x.has('pompa kapandi'));
});

test('akıllı fan: 30 °C’de fan döner', () => {
  const x = setup('Akıllı fan (DHT11 + MOSFET)');
  x.run(1.5);
  x.noErr();
  assert.ok(x.has('Fan: 1'), x.serial().join('|'));
  assert.ok(x.I(x.find('fan')) > 0.01);
});

test('kronometre: butonla başlar', () => {
  const x = setup('Kronometre (TM1637)');
  x.run(0.2);
  x.set(x.find('button', 0), { pressed: true });
  x.run(0.2);
  x.set(x.find('button', 0), { pressed: false });
  x.run(1.2);
  x.noErr();
  assert.ok(x.has('Basladi'));
});

test('ışık takipçi: servo aydınlık tarafa döner', () => {
  const x = setup('Işık takip eden servo');
  x.run(2.5);
  x.noErr();
  assert.ok(x.sim.result.comp.get(x.find('servo').id).angle > 150);
});

test('Simon ilk turu gösterir', () => {
  const x = setup('Simon hafıza oyunu');
  x.run(0.8);
  x.noErr();
  assert.ok(x.has('Tur 1'));
});

test('mors: SOS çalınır', () => {
  const x = setup('Mors kodu çalıcı');
  x.run(0.2);
  x.send('sos\n');
  x.run(5);
  x.noErr();
  assert.ok(x.has('S ...') && x.has('O ---') && x.has('Bitti'), x.serial().join('|'));
});

test('ESP32 dokunmatik lamba: dokununca yanar', () => {
  const x = setup('ESP32 dokunmatik lamba');
  x.run(0.2);
  x.set(x.find('touch'), { touched: true });
  x.run(0.2);
  x.noErr();
  assert.ok(x.has('Lamba acik'));
  assert.ok(x.ledOn(x.find('led')));
});

test('ESP32 nefes alan LED: parlaklık değişir', () => {
  const x = setup('ESP32 nefes alan LED');
  assert.ok(blinks(x, x.find('led'), 3));
  x.noErr();
});

test('ESP32 RFID yoklama: kayıtlı kart adı yazar', () => {
  const x = setup('ESP32 RFID yoklama');
  x.run(0.3);
  x.set(x.find('rc522'), { card: 'DE AD BE EF' });
  x.run(0.5);
  x.noErr();
  assert.ok(x.has('Burada: Ayse'), x.serial().join('|'));
});

test('Pico hava istasyonu OLED’e yazar', () => {
  const x = setup('Pico hava istasyonu (OLED)');
  x.run(1.3);
  x.noErr();
  const ops = x.sim.result.comp.get(x.find('oled').id).ops;
  assert.ok(ops.some((o) => o.op === 'text' && /22/.test(o.s)));
});

test('Pico NeoPixel seviye göstergesi', () => {
  const x = setup('Pico NeoPixel seviye göstergesi');
  x.run(0.5);
  x.noErr();
  assert.ok(x.has('Seviye: 5'), x.serial().join('|'));
});

test('Pico step motor döner', () => {
  const x = setup('Pico step motor');
  x.run(1);
  x.noErr();
  assert.ok(x.has('Ileri'));
});
