import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/presets.js';
import { Simulation } from '../src/sim/simulation.js';
import { getPart } from '../src/parts/index.js';

const preset = (name) => PRESETS.find((p) => p.name === name);
function setup(name) {
  const c = preset(name).build();
  const sim = new Simulation(c);
  const find = (type, i = 0) => c.components.filter((x) => x.type === type)[i];
  const I = (comp) => sim.result.comp.get(comp.id).I;
  const run = (s) => {
    for (let k = 0; k < Math.round(s * 60); k++) sim.advance(1 / 60);
  };
  return { c, sim, find, I, run };
}

function noErrors(c, sim, name) {
  for (const comp of c.components) {
    if (getPart(comp.type).board) {
      const st = sim.states.get(comp.id);
      assert.equal(st?.error ?? null, null, `${name}: ${st?.error?.message} (satır ${st?.error?.line})`);
    }
    assert.ok(!comp.props.burned && !comp.props.blown, `${name}: ${comp.label} yandı/patladı`);
  }
  assert.ok(sim.result.ok !== false || sim.result.summary, `${name}: çözüm başarısız`);
  assert.ok(!sim.result.warnings.some((w) => /çözülemedi|Kısa devre|zarar/.test(w)), `${name}: ${sim.result.warnings.join(' | ')}`);
}

test('tüm hazır devreler kurulur ve hatasız çalışır', () => {
  for (const p of PRESETS.filter((q) => q.build)) {
    const c = p.build();
    const sim = new Simulation(c);
    for (let k = 0; k < 60; k++) sim.advance(1 / 60);
    noErrors(c, sim, p.name);
  }
});

test('LED + direnç: ~15 mA', () => {
  const { find, I, run } = setup('LED + direnç');
  run(0.1);
  const i = I(find('led'));
  assert.ok(i > 0.012 && i < 0.016, `I=${i}`);
});

test('RC: butona basınca kondansatör dolar', () => {
  const { find, sim, run } = setup('RC şarj / deşarj');
  find('button').props.pressed = true;
  sim.changed();
  run(2);
  const v = sim.result.comp.get(find('electrolytic').id).V;
  assert.ok(v > 2, `Vc=${v}`);
  find('button').props.pressed = false;
  sim.changed();
  run(1);
  assert.ok(sim.result.comp.get(find('electrolytic').id).V < v, 'deşarj olmalı');
});

test('Transistörle motor: butonla çalışır', () => {
  const { find, I, sim, run } = setup('Transistörle motor');
  run(0.1);
  assert.ok(Math.abs(I(find('motor'))) < 1e-4);
  find('button').props.pressed = true;
  sim.changed();
  run(0.1);
  assert.ok(Math.abs(I(find('motor'))) > 0.15, `Im=${I(find('motor'))}`);
});

test('Zener regülatör ~5,1 V', () => {
  const { find, sim, run } = setup('Zener regülatör');
  run(0.1);
  const v = sim.result.comp.get(find('voltmeter').id).V;
  assert.ok(Math.abs(v - 5.0) < 0.35, `V=${v}`);
});

test('Arduino Blink LED’i yakıp söndürür', () => {
  const { find, I, run } = setup('Blink');
  const s = [];
  for (let k = 0; k < 8; k++) {
    run(0.25);
    s.push(I(find('led')));
  }
  assert.ok(s.some((x) => x > 0.008) && s.some((x) => x < 1e-5), s.join(','));
});

test('Butonla LED: basınca yanar', () => {
  const { find, I, sim, run } = setup('Butonla LED');
  run(0.2);
  assert.ok(I(find('led')) < 1e-5);
  find('button').props.pressed = true;
  sim.changed();
  run(0.2);
  assert.ok(I(find('led')) > 0.005, `I=${I(find('led'))}`);
});

test('Potansiyometre: LED parlaklığı konumla değişir', () => {
  const { find, I, sim, run } = setup('Potansiyometre');
  find('potentiometer').props.position = 20;
  sim.changed();
  run(0.6);
  const lo = I(find('led'));
  find('potentiometer').props.position = 90;
  sim.changed();
  run(0.6);
  const hi = I(find('led'));
  assert.ok(hi > lo * 2, `lo=${lo} hi=${hi}`);
});

test('7 segment: 0 rakamı (g segmenti sönük)', () => {
  const { find, sim, run } = setup('7 segment sayaç');
  run(0.3);
  const segs = sim.result.comp.get(find('sevenseg').id).segs;
  for (const k of ['a', 'b', 'c', 'd', 'e', 'f']) assert.ok(segs[k] > 0.3, `${k}=${segs[k]}`);
  assert.ok(segs.g < 0.05, `g=${segs.g}`);
});

test('Buzzer melodisi öter', () => {
  const { find, sim, run } = setup('Buzzer melodisi');
  let sounding = false;
  for (let k = 0; k < 20; k++) {
    run(0.05);
    if (sim.result.comp.get(find('buzzer').id).sounding) sounding = true;
  }
  assert.ok(sounding);
});

test('Raspberry Pi LED ve Pi buton', () => {
  let t = setup('Pi LED (RPi.GPIO)');
  const s = [];
  for (let k = 0; k < 8; k++) {
    t.run(0.25);
    s.push(t.I(t.find('led')));
  }
  assert.ok(s.some((x) => x > 0.004) && s.some((x) => x < 1e-5), s.join(','));
  t = setup('Pi buton (gpiozero)');
  t.run(0.2);
  assert.ok(t.I(t.find('led')) < 1e-5);
  t.find('button').props.pressed = true;
  t.sim.changed();
  t.run(0.2);
  assert.ok(t.I(t.find('led')) > 0.004);
});

test('Pico Blink ve Pico potansiyometre', () => {
  let t = setup('Pico Blink');
  const s = [];
  for (let k = 0; k < 8; k++) {
    t.run(0.25);
    s.push(t.I(t.find('led')));
  }
  assert.ok(s.some((x) => x > 0.003) && s.some((x) => x < 1e-5), s.join(','));
  t = setup('Pico potansiyometre');
  t.run(0.5);
  assert.ok(t.I(t.find('led')) > 1e-4, `I=${t.I(t.find('led'))}`);
});

test('v3 projeleri: 555, gece lambası, AND, 595, 7805, modüller, ölçüm', () => {
  let t = setup('555 yanıp sönen LED');
  const s = [];
  for (let k = 0; k < 16; k++) {
    t.run(0.25);
    s.push(t.I(t.find('led')));
  }
  assert.ok(s.some((x) => x > 0.005) && s.some((x) => x < 1e-4), `555: ${s.map((x) => x.toFixed(4)).join(',')}`);

  t = setup('Gece lambası (LDR + LM358)');
  t.run(0.1);
  assert.ok(t.I(t.find('led')) < 1e-4, 'aydınlıkta sönük');
  t.find('ldr').props.lux = 2;
  t.sim.changed();
  t.run(0.1);
  assert.ok(t.I(t.find('led')) > 0.005, `karanlıkta yanar: ${t.I(t.find('led'))}`);

  t = setup('AND kapısı');
  t.run(0.1);
  assert.ok(t.I(t.find('led')) < 1e-4);
  t.find('button', 0).props.pressed = true;
  t.sim.changed();
  t.run(0.1);
  assert.ok(t.I(t.find('led')) < 1e-4, 'tek butonla yanmaz');
  t.find('button', 1).props.pressed = true;
  t.sim.changed();
  t.run(0.1);
  assert.ok(t.I(t.find('led')) > 0.004, `iki butonla yanar: ${t.I(t.find('led'))}`);

  t = setup('74HC595 ile 8 LED');
  t.run(1.0);
  const on = t.c.components.filter((x) => x.type === 'led').map((l) => (t.I(l) > 0.004 ? 1 : 0));
  assert.ok(on.some((x) => x), `595 LED'leri: ${on.join('')}`);

  t = setup('7805 regülatör');
  t.run(0.2);
  const mm = t.sim.result.comp.get(t.find('multimeter').id).reading.value;
  assert.ok(Math.abs(mm - 5) < 0.15, `7805: ${mm}`);

  t = setup('Servo + potansiyometre');
  t.run(1);
  const ang = t.sim.result.comp.get(t.find('servo').id).angle;
  assert.ok(Math.abs(ang - 54) < 4, `servo açı: ${ang}`);

  t = setup('LCD hava durumu (DHT11)');
  t.run(2.5);
  const rows = t.sim.result.comp.get(t.find('lcd').id).rows;
  assert.match(rows[0], /Sicaklik: 23 C/);
  assert.match(rows[1], /Nem: %48/);

  t = setup('Park sensörü');
  t.run(1);
  const ser = t.sim.states.get(t.find('uno').id).serial;
  assert.ok(ser.some((l) => l === 'Mesafe: 60 cm'), ser.slice(-3).join('|'));

  t = setup('NeoPixel gökkuşağı');
  t.run(0.5);
  const cols = t.sim.result.comp.get(t.find('neopixel').id).colors;
  assert.equal(cols.length, 12);
  assert.ok(cols.some((c) => c[0] + c[1] + c[2] > 0));

  t = setup('Step motor');
  t.run(1.5);
  assert.ok(Math.abs(t.sim.result.comp.get(t.find('stepper').id).angle) > 45);

  t = setup('Pico servo');
  t.run(1);
  const a2 = t.sim.result.comp.get(t.find('servo').id).angle;
  assert.ok(a2 > 5, `pico servo açı: ${a2}`);

  t = setup('Pi mesafe uyarısı');
  t.run(0.5);
  assert.ok(t.I(t.find('led')) < 1e-4);
  t.find('hcsr04').props.distance = 20;
  t.run(0.6);
  assert.ok(t.I(t.find('led')) > 0.003, `pi mesafe LED: ${t.I(t.find('led'))}`);

  t = setup('Trafo + doğrultucu (osiloskop)');
  t.run(0.5);
  const vdc = t.sim.result.comp.get(t.find('electrolytic').id).V;
  assert.ok(vdc > 13 && vdc < 17, `doğrultucu: ${vdc}`);
  assert.ok(t.sim.states.get(t.find('scope').id).buf.length > 100);

  t = setup('RC filtre (jeneratör + osiloskop)');
  t.run(0.5);
  const buf = t.sim.states.get(t.find('scope').id).buf;
  const ch2 = buf.map((b) => b[2]).filter((v) => v != null);
  assert.ok(Math.max(...ch2) > 5 && Math.min(...ch2) < 3, `RC: ${Math.min(...ch2)}..${Math.max(...ch2)}`);
});
