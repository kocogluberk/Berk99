// Drone itki standı parçaları: ESC silahlanma/kalibrasyon, BLDC itki modeli, HX711 kütüphanesi, projeler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escStep, bldcStep } from '../src/parts/drone.js';
import { motorPoint } from '../src/drone/design.js';
import { MOTORS, PROPS } from '../src/drone/catalog.js';
import { PROJECTS } from '../src/projects.js';
import { Simulation } from '../src/sim/simulation.js';

test('ESC: gaz en düşükte değilse silahlanmaz; düşükte 0,3 s sonra silahlanır', () => {
  const props = { min: 1000, max: 2000 };
  const st = { phase: 'off' };
  for (let i = 0; i < 100; i++) escStep(st, props, 1500, 16, 0.01);
  assert.equal(st.phase, 'boot');
  assert.equal(st.thr, 0);
  for (let i = 0; i < 40; i++) escStep(st, props, 1000, 16, 0.01);
  assert.equal(st.phase, 'armed');
  escStep(st, props, 1500, 16, 0.01);
  assert.ok(Math.abs(st.thr - 0.49) < 0.02, `gaz ${st.thr}`);
  escStep(st, props, null, 16, 0.01);
  assert.equal(st.phase, 'boot', 'sinyal kesilince durur');
  escStep(st, props, 1500, 3, 0.01);
  assert.equal(st.phase, 'off', 'pil yokken kapalı');
});

test('ESC: açılışta tam gaz → kalibrasyon, sonra en düşük kaydedilir', () => {
  const props = { min: 1000, max: 2000 };
  const st = { phase: 'off' };
  for (let i = 0; i < 100; i++) escStep(st, props, 1960, 16, 0.01);
  assert.equal(st.phase, 'cal-high');
  for (let i = 0; i < 50; i++) escStep(st, props, 1060, 16, 0.01);
  assert.equal(st.phase, 'armed');
  assert.deepEqual([props.min, props.max], [1060, 1960]);
  escStep(st, props, 1960, 16, 0.01);
  assert.ok(st.thr > 0.99);
});

test('BLDC: tam gaz itkisi motor–pervane dengesiyle aynı, gecikmeli hızlanır', () => {
  const st = {};
  bldcStep(st, { motor: 'm2207a', prop: 'p5' }, 1, 16, 0.005);
  assert.ok(st.thrustG < 300, 'ilk anda hızlanmamış');
  for (let i = 0; i < 400; i++) bldcStep(st, { motor: 'm2207a', prop: 'p5' }, 1, 16, 0.005);
  const perMotor = (motorPoint(MOTORS.m2207a, PROPS.p5, 16 * 0.985).T / 9.81) * 1000;
  assert.ok(Math.abs(st.thrustG - perMotor) < perMotor * 0.02, `${st.thrustG} ~ ${perMotor}`);
  assert.ok(st.thrustG > 1500 && st.thrustG < 2100, 'tipik 2207 + 5" (taze 4S): 1,5–2,1 kg');
  assert.ok(st.rpm > 20000 && st.I > 25, `rpm ${st.rpm} I ${st.I}`);
});

const run = (sim, s) => {
  for (let t = 0; t < s; t += 0.05) sim.advance(0.05);
};

test('itki standı: pot gaz verir, motor döner, HX711 itkiyi gram olarak okur, pil sarkar', () => {
  const p = PROJECTS.find((x) => x.name === 'Drone motoru itki test standı');
  const c = p.build();
  const sim = new Simulation(c);
  const uno = c.components.find((k) => k.type === 'uno');
  const pot = c.components.find((k) => k.type === 'potentiometer');
  const esc = c.components.find((k) => k.type === 'esc');
  const mot = c.components.find((k) => k.type === 'bldc');
  const bat = c.components.find((k) => k.type === 'lipo4s');
  run(sim, 2.5);
  assert.equal(sim.states.get(esc.id).phase, 'armed', sim.states.get(esc.id).beeps);
  pot.props.position = 60;
  sim.invalidate?.();
  run(sim, 2.5);
  const ms = sim.states.get(mot.id);
  assert.ok(ms.rpm > 12000 && ms.thrustG > 400, `rpm ${ms.rpm} itki ${ms.thrustG}`);
  const out = sim.states.get(uno.id).serial.join('');
  const last = [...out.matchAll(/itki_g:(-?\d+)/g)].pop();
  assert.ok(last, out.slice(-300));
  assert.ok(Math.abs(+last[1] - ms.thrustG) < ms.thrustG * 0.08 + 5, `seri ${last[1]} gerçek ${ms.thrustG}`);
  const rb = sim.result.comp.get(bat.id);
  assert.ok(Math.abs(rb.I) > 5, `pil akımı ${rb.I}`);
  const re = sim.result.comp.get(esc.id);
  assert.ok(re.V < 16 - 0.1, `sarkma: ${re.V}`);
  for (const k of c.components) assert.ok(!k.props.burned && !k.props.blown, `${k.label} yandı`);
});

test('ESC kalibrasyon projesi: kalibre olur, butonla gaz artar', () => {
  const p = PROJECTS.find((x) => x.name === 'ESC kalibrasyonu ve Servo ile gaz');
  const c = p.build();
  const sim = new Simulation(c);
  const esc = c.components.find((k) => k.type === 'esc');
  const uno = c.components.find((k) => k.type === 'uno');
  run(sim, 5.5);
  const st = sim.states.get(esc.id);
  assert.equal(st.phase, 'armed', st.beeps);
  assert.ok(Math.abs(esc.props.max - 2000) < 15 && Math.abs(esc.props.min - 1000) < 15, `${esc.props.min}–${esc.props.max}`);
  assert.match(sim.states.get(uno.id).serial.join(''), /Hazir/);
});
