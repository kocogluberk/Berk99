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
