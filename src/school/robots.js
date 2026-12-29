// Okul robotları: Robot okulu adımlarında kullanılan hazır devreler (Uno + L298N + 2 TT motor + sensörler).
import { Circuit } from '../circuit.js';
import { COLORS } from '../presets.js';

const S_ROBOT = {
  okul: { name: 'Okul robotu', en: 'School robot', parts: 'iki motor, iki enkoder, ön sonar, iki çizgi sensörü, buzzer' },
  dizi: { name: 'Okul robotu (5’li çizgi dizisi)', en: 'School robot (5-sensor array)', parts: 'iki motor, iki enkoder, ön sonar, beşli çizgi dizisi, buzzer' },
  duvar: { name: 'Okul robotu (ön ve yan sonar)', en: 'School robot (front and side sonar)', parts: 'iki motor, iki enkoder, ön ve sağ sonar, buzzer' },
};

/** Sürücü ve motorlar: ENA→5, IN1→7, IN2→8, IN3→9, IN4→10, ENB→6 */
export function chassis(code = '') {
  const c = new Circuit();
  const b = c.addComponent('uno', { code }, { x: 0, z: 0 });
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  const W = (a, z, col) => c.addWire(a, z, COLORS[col] ?? col);
  const d = c.addComponent('l298n', {}, { x: 4, z: -11 });
  const bat = c.addComponent('battery', { voltage: 7.4, model: 'custom' }, { x: 14, z: -4 });
  bat.label = 'Pil (2S Li-ion)';
  const mL = c.addComponent('ttmotor', { ratedPower: 3 }, { x: -4, z: -17 });
  const mR = c.addComponent('ttmotor', { ratedPower: 3 }, { x: 12, z: -17 });
  W(P(bat, '+'), P(d, '12V'), 'red');
  W(P(bat, '−'), P(d, 'GND'), 'black');
  W(P(b, 'GND'), P(d, 'GND'), 'black');
  for (const [pin, name, col] of [['5', 'ENA', 'white'], ['7', 'IN1', 'yellow'], ['8', 'IN2', 'orange'], ['9', 'IN3', 'green'], ['10', 'IN4', 'blue'], ['6', 'ENB', 'purple']]) W(P(b, pin), P(d, name), col);
  W(P(d, 'OUT1'), { id: mL.id, t: 0 }, 'red');
  W(P(d, 'OUT2'), { id: mL.id, t: 1 }, 'black');
  W(P(d, 'OUT3'), { id: mR.id, t: 0 }, 'red');
  W(P(d, 'OUT4'), { id: mR.id, t: 1 }, 'black');
  return { c, b, d, bat, mL, mR, P, W };
}

/** Karta modül ekle: güç + sinyal kabloları. pins: { 'modül ucu': ['kart pini', renk] } */
export function module(k, type, props, pos, pins, vcc = 'VCC', gnd = 'GND') {
  const m = k.c.addComponent(type, props, pos);
  if (vcc) k.W(k.P(k.b, '5V'), k.P(m, vcc), 'red');
  if (gnd) k.W(k.P(k.b, 'GND'), k.P(m, gnd), 'black');
  for (const [name, [pin, col]] of Object.entries(pins)) k.W(k.P(k.b, pin), k.P(m, name), col);
  return m;
}

export function schoolRobot(kind = 'okul', code = '') {
  const k = chassis(code);
  module(k, 'wheelenc', {}, { x: -14, z: -12 }, { D0: ['2', 'blue'] });
  module(k, 'wheelenc', {}, { x: 22, z: -12 }, { D0: ['3', 'green'] });
  module(k, 'hcsr04', { distance: 100 }, { x: -12, z: 12 }, { TRIG: ['11', 'yellow'], ECHO: ['12', 'green'] });
  if (kind === 'dizi') module(k, 'linearray5', {}, { x: 0, z: 12 }, Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`S${i}`, [`A${i - 1}`, ['yellow', 'orange', 'green', 'blue', 'purple'][i - 1]]])));
  else if (kind === 'duvar') module(k, 'hcsr04', { distance: 100 }, { x: 0, z: 12 }, { TRIG: ['A2', 'orange'], ECHO: ['A3', 'blue'] });
  else {
    module(k, 'tcrt5000', {}, { x: -1, z: 12 }, { OUT: ['A0', 'blue'] });
    module(k, 'tcrt5000', {}, { x: 7, z: 12 }, { OUT: ['A1', 'purple'] });
  }
  const bz = k.c.addComponent('buzzer', {}, { x: 16, z: 8 });
  k.W(k.P(k.b, '4'), { id: bz.id, t: 0 }, 'orange');
  k.W(k.P(k.b, 'GND'), { id: bz.id, t: 1 }, 'black');
  k.c.name = S_ROBOT[kind]?.name || 'Okul robotu';
  return k.c;
}

export const SCHOOL_ROBOTS = S_ROBOT;
