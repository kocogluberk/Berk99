// Hazır örnek devreler: breadboard üzerinde kurulmuş projeler (Arduino, Raspberry Pi, Pico, analog).
import { Circuit, buildCircuit } from './circuit.js';
import { localTerminals } from './parts/index.js';
import { EXAMPLES } from './mcu/examples.js';

const RED = 0xdc2626;
const BLACK = 0x18181b;
const COLORS = { red: RED, black: BLACK, yellow: 0xfacc15, green: 0x16a34a, blue: 0x2563eb, orange: 0xf97316, white: 0xf1f5f9, purple: 0x9333ea };

const code = (id) => EXAMPLES.find((e) => e.id === id).code;

/** Breadboard üzerinde kurulum yardımcıları. */
class Bench {
  constructor(size = 'half', pos = { x: 0, z: 0 }) {
    this.c = new Circuit();
    this.bb = this.c.addComponent('breadboard', { size }, pos);
    this.terms = this.c.terminalsOf(this.bb);
    this.byName = new Map(this.terms.map((t, i) => [t.name, i]));
  }

  hole(name) {
    const i = this.byName.get(name);
    if (i === undefined) throw new Error(`Delik yok: ${name}`);
    return { ref: { id: this.bb.id, t: i }, p: this.terms[i] };
  }

  /** Ray deliği: rail 'top+', 'top-', 'bot+', 'bot-'; sütuna en yakın delik. */
  rail(key, col) {
    let best = null;
    this.terms.forEach((t, i) => {
      if (t.rail !== key) return;
      const d = Math.abs(t.x - this.terms[this.byName.get(`a${col}`)].x);
      if (!best || d < best.d) best = { d, i };
    });
    return { ref: { id: this.bb.id, t: best.i }, p: this.terms[best.i] };
  }

  /** İki uçlu parçayı iki deliğe takar (uçlar aynı satır ya da sütunda olmalı). */
  put(type, props, holeA, holeB) {
    const a = this.hole(holeA).p;
    const b = this.hole(holeB).p;
    const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    let rot;
    if (Math.abs(a.z - b.z) < 1e-6) rot = a.x < b.x ? 0 : 2;
    else if (Math.abs(a.x - b.x) < 1e-6) rot = a.z > b.z ? 1 : 3;
    else throw new Error(`${type}: delikler hizalı değil (${holeA}, ${holeB})`);
    const comp = this.c.addComponent(type, props, mid, rot);
    const t = this.c.terminalsOf(comp);
    const ok = (q, h) => Math.abs(q.x - h.x) < 1e-6 && Math.abs(q.z - h.z) < 1e-6;
    if (!ok(t[0], a) || !ok(t[t.length - 1], b)) throw new Error(`${type}: bacak aralığı deliklerle uyuşmuyor (${holeA}, ${holeB})`);
    return comp;
  }

  /** Çok bacaklı parçayı ilk bacağı verilen deliğe gelecek şekilde (rot=0) takar. */
  putAt(type, props, hole0) {
    const h = this.hole(hole0).p;
    const lt = localTerminals({ type, props: { ...props } });
    const comp = this.c.addComponent(type, props, { x: h.x - lt[0].x, z: h.z - lt[0].z }, 0);
    return comp;
  }

  ref(x) {
    if (typeof x === 'string') return this.hole(x).ref;
    if (x.ref) return x.ref;
    return x;
  }

  wire(a, b, color = 'yellow') {
    return this.c.addWire(this.ref(a), this.ref(b), COLORS[color] ?? color);
  }

  pin(comp, name) {
    const t = this.c.terminalsOf(comp).findIndex((p) => p.name === name);
    if (t < 0) throw new Error(`${comp.type} üzerinde ${name} pini yok`);
    return { id: comp.id, t };
  }
}

// ---------------------------------------------------------------- analog projeler

function ledResistor() {
  const B = new Bench();
  const bat = B.c.addComponent('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -11, z: 0 }, 1);
  B.wire(B.pin(bat, '+'), B.rail('top+', 1), 'red');
  B.wire(B.pin(bat, '−'), B.rail('top-', 1), 'black');
  B.wire(B.rail('top+', 6), 'a6', 'red');
  B.put('resistor', { resistance: 470 }, 'c6', 'c10');
  B.put('led', { color: 'red' }, 'b10', 'b12');
  B.wire('a12', B.rail('top-', 12), 'black');
  return B.c;
}

function rcCharge() {
  const B = new Bench();
  const bat = B.c.addComponent('battery', { voltage: 9 }, { x: -11, z: 0 }, 1);
  B.wire(B.pin(bat, '+'), B.rail('top+', 1), 'red');
  B.wire(B.pin(bat, '−'), B.rail('top-', 1), 'black');
  B.put('button', {}, 'b4', 'b8');
  B.wire(B.rail('top+', 4), 'a4', 'red');
  B.put('resistor', { resistance: 1000 }, 'c8', 'c12');
  B.put('electrolytic', { capacitance: 1000, ratedVoltage: 16 }, 'd12', 'd14');
  B.wire('a14', B.rail('top-', 14), 'black');
  // Deşarj yolu: LED + direnç kondansatöre paralel
  B.put('led', { color: 'yellow' }, 'b16', 'b18');
  B.wire('a12', 'a16', 'orange');
  B.put('resistor', { resistance: 330 }, 'c18', 'c22');
  B.wire('a22', B.rail('top-', 22), 'black');
  const vm = B.c.addComponent('voltmeter', {}, { x: 3.5, z: 8 });
  B.wire(B.pin(vm, '+'), 'j12', 'red');
  B.wire(B.pin(vm, '−'), 'j14', 'black');
  B.wire('e12', 'f12', 'orange');
  B.wire('e14', 'f14', 'black');
  return B.c;
}

function transistorMotor() {
  const B = new Bench();
  const bat = B.c.addComponent('battery', { model: '9v', voltage: 9, internalR: 1.5 }, { x: -11, z: 0 }, 1);
  B.wire(B.pin(bat, '+'), B.rail('top+', 1), 'red');
  B.wire(B.pin(bat, '−'), B.rail('top-', 1), 'black');
  B.put('button', {}, 'c3', 'c7');
  B.wire(B.rail('top+', 3), 'a3', 'red');
  B.put('resistor', { resistance: 1000 }, 'd7', 'd11');
  B.putAt('npn', {}, 'e10'); // C=e10, B=e11, E=e12
  B.wire('a12', B.rail('top-', 12), 'black');
  // motor kollektör ile + ray arasında, paralelinde serbest geçiş diyotu
  const motor = B.c.addComponent('motor', { resistance: 25, ratedPower: 5 }, { x: 4, z: -8 });
  B.wire(B.pin(motor, '1'), B.rail('top+', 18), 'red');
  B.wire(B.pin(motor, '2'), 'a10', 'blue');
  B.put('diode', {}, 'b10', 'b14');
  B.wire('a14', B.rail('top+', 14), 'red');
  return B.c;
}

function zenerClean() {
  const B = new Bench();
  const bat = B.c.addComponent('battery', { voltage: 12 }, { x: -11, z: 0 }, 1);
  B.wire(B.pin(bat, '+'), B.rail('top+', 1), 'red');
  B.wire(B.pin(bat, '−'), B.rail('top-', 1), 'black');
  B.wire(B.rail('top+', 4), 'a4', 'red');
  B.put('resistor', { resistance: 330, ratedPower: 0.5 }, 'c4', 'c8');
  B.put('zener', { vz: 5.1 }, 'b12', 'b8'); // katot (b8) + tarafa: ters kutup
  B.wire('a12', B.rail('top-', 12), 'black');
  B.wire('e8', 'f8', 'orange');
  B.put('resistor', { resistance: 220 }, 'g8', 'g12');
  B.put('led', { color: 'green' }, 'h12', 'h14');
  B.wire('j14', B.rail('bot-', 14), 'black');
  B.wire(B.rail('top-', 26), B.rail('bot-', 26), 'black');
  const vm = B.c.addComponent('voltmeter', {}, { x: 3.5, z: 8 });
  B.wire(B.pin(vm, '+'), 'i8', 'red');
  B.wire(B.pin(vm, '−'), B.rail('bot-', 20), 'black');
  return B.c;
}

// ---------------------------------------------------------------- Arduino projeleri

function unoBench(sketch) {
  const B = new Bench();
  const uno = B.c.addComponent('uno', { code: code(sketch) }, { x: 0, z: 11 });
  B.wire(B.pin(uno, 'GND'), B.rail('bot-', 3), 'black');
  B.wire(B.pin(uno, '5V'), B.rail('bot+', 2), 'red');
  return { B, uno };
}

/** pin → direnç (satır a-e) → LED → GND (alt yarıda) */
function ledOnPin(B, uno, pinName, col, color, wireColor = 'yellow') {
  // direnç: c{col} → c{col+4}; LED anot d{col+4}… katot için alt yarı: LED e{col+4}→? LED aralığı 2 delik
  B.wire(B.pin(uno, pinName), `a${col}`, wireColor);
  B.put('resistor', { resistance: 220 }, `c${col}`, `c${col + 4}`);
  B.put('led', { color }, `d${col + 4}`, `d${col + 6}`);
  B.wire(`e${col + 6}`, `f${col + 6}`, 'black');
  B.wire(`j${col + 6}`, B.rail('bot-', col + 6), 'black');
}

function arduinoBlink() {
  const { B, uno } = unoBench('blink');
  ledOnPin(B, uno, '13', 4, 'red');
  return B.c;
}

function arduinoTraffic() {
  const { B, uno } = unoBench('traffic');
  ledOnPin(B, uno, '13', 2, 'red', 'red');
  ledOnPin(B, uno, '12', 10, 'yellow', 'yellow');
  ledOnPin(B, uno, '11', 18, 'green', 'green');
  return B.c;
}

function arduinoButton() {
  const { B, uno } = unoBench('button');
  ledOnPin(B, uno, '13', 4, 'blue', 'blue');
  B.put('button', {}, 'h16', 'h20');
  B.wire(B.pin(uno, '2'), 'j16', 'purple');
  B.wire('j20', B.rail('bot-', 20), 'black');
  return B.c;
}

function arduinoPot() {
  const { B, uno } = unoBench('pot');
  ledOnPin(B, uno, '9', 4, 'white', 'orange');
  B.putAt('potentiometer', { resistance: 10000, position: 50 }, 'h18'); // uçlar: h18, h20 (orta), h22
  B.wire('j18', B.rail('bot-', 18), 'black');
  B.wire('j22', B.rail('bot+', 22), 'red');
  B.wire(B.pin(uno, 'A0'), 'i20', 'green');
  return B.c;
}

function arduinoSevenSeg() {
  const B = new Bench('full');
  const uno = B.c.addComponent('uno', { code: code('sevenseg') }, { x: -12, z: 11 });
  B.wire(B.pin(uno, 'GND'), B.rail('bot-', 6), 'black');
  // 7 segment: üst sıra g f COM a b → d{c}..d{c+4}, alt sıra e d COM c dp → h{c}..h{c+4}
  const c0 = 40;
  B.putAt('sevenseg', { color: 'red' }, `d${c0}`);
  const segHole = { g: `a${c0}`, f: `a${c0 + 1}`, a: `a${c0 + 3}`, b: `a${c0 + 4}`, e: `j${c0}`, d: `j${c0 + 1}`, c: `j${c0 + 3}` };
  B.wire(`b${c0 + 2}`, B.rail('top-', c0 + 2), 'black');
  B.wire(B.rail('top-', 60), B.rail('bot-', 60), 'black');
  const pins = { a: '2', b: '3', c: '4', d: '5', e: '6', f: '7', g: '8' };
  let col = 4;
  for (const seg of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
    const top = col < 40 && ['a', 'b', 'f', 'g'].includes(seg);
    // her segment için direnç: alt yarıda yatay
    const r1 = `h${col}`;
    const r2 = `h${col + 4}`;
    B.put('resistor', { resistance: 220 }, r1, r2);
    B.wire(B.pin(uno, pins[seg]), `j${col}`, 'yellow');
    B.wire(`f${col + 4}`, segHole[seg], top ? 'orange' : 'green');
    col += 5;
  }
  return B.c;
}

function arduinoMelody() {
  const { B, uno } = unoBench('melody');
  B.put('buzzer', {}, 'c10', 'c12');
  B.wire(B.pin(uno, '8'), 'a10', 'yellow');
  B.wire('a12', B.rail('top-', 12), 'black');
  B.wire(B.rail('bot-', 28), B.rail('top-', 28), 'black');
  return B.c;
}

function arduinoChaser() {
  const B = new Bench('full');
  const uno = B.c.addComponent('uno', { code: code('chaser') }, { x: -6, z: 11 });
  B.wire(B.pin(uno, 'GND'), B.rail('bot-', 3), 'black');
  const pins = ['8', '9', '10', '11', '12', '13'];
  const colors = ['red', 'orange', 'yellow', 'green', 'blue', 'white'];
  pins.forEach((p, i) => ledOnPin(B, uno, p, 4 + i * 8, colors[i], 'yellow'));
  return B.c;
}

// ---------------------------------------------------------------- Raspberry Pi / Pico

function piLed() {
  const B = new Bench();
  const pi = B.c.addComponent('rpi4', { code: code('pi-led') }, { x: 0, z: 12.5 });
  B.wire(B.pin(pi, 'GPIO17'), 'a6', 'yellow');
  B.put('resistor', { resistance: 220 }, 'c6', 'c10');
  B.put('led', { color: 'red' }, 'd10', 'd12');
  B.wire('e12', 'f12', 'black');
  B.wire('j12', B.rail('bot-', 12), 'black');
  const gnd = B.c.terminalsOf(pi).findIndex((p) => p.physical === 9);
  B.wire({ id: pi.id, t: gnd }, B.rail('bot-', 4), 'black');
  return B.c;
}

function piButton() {
  const B = new Bench();
  const pi = B.c.addComponent('rpi4', { code: code('pi-button') }, { x: 0, z: 12.5 });
  B.wire(B.pin(pi, 'GPIO17'), 'a6', 'yellow');
  B.put('resistor', { resistance: 220 }, 'c6', 'c10');
  B.put('led', { color: 'green' }, 'd10', 'd12');
  B.wire('e12', 'f12', 'black');
  B.wire('j12', B.rail('bot-', 12), 'black');
  B.put('button', {}, 'h18', 'h22');
  B.wire(B.pin(pi, 'GPIO2'), 'j18', 'purple');
  B.wire('j22', B.rail('bot-', 22), 'black');
  const gnd = B.c.terminalsOf(pi).findIndex((p) => p.physical === 6);
  B.wire({ id: pi.id, t: gnd }, B.rail('bot-', 3), 'black');
  return B.c;
}

function picoBlink() {
  const B = new Bench();
  // Pico üst sıra c satırına, alt sıra h satırına oturur (pos.z = −0,5)
  const pico = B.c.addComponent('pico', { code: code('pico-blink') }, { x: -1, z: -0.5 });
  const gp15 = B.c.terminalPos(pico, B.pin(pico, 'GP15').t);
  const col = Math.round(gp15.x / 0.5) + 16; // GP15'in sütunu (1 tabanlı)
  B.put('resistor', { resistance: 220 }, `a${col}`, `a${col + 4}`);
  B.put('led', { color: 'green' }, `b${col + 4}`, `b${col + 6}`);
  B.wire(`a${col + 6}`, B.rail('top-', col + 6), 'black');
  const gnd = B.c.terminalPos(pico, B.pin(pico, 'GND').t);
  const gcol = Math.round(gnd.x / 0.5) + 16;
  B.wire(`a${gcol}`, B.rail('top-', gcol), 'black');
  return B.c;
}

function picoPot() {
  const B = new Bench();
  const pico = B.c.addComponent('pico', { code: code('pico-adc') }, { x: -1, z: -0.5 });
  const colOf = (name) => Math.round(B.c.terminalPos(pico, B.pin(pico, name).t).x / 0.5) + 16;
  const c15 = colOf('GP15');
  B.put('resistor', { resistance: 220 }, `a${c15}`, `a${c15 + 4}`);
  B.put('led', { color: 'blue' }, `b${c15 + 4}`, `b${c15 + 6}`);
  B.wire(`a${c15 + 6}`, B.rail('top-', c15 + 6), 'black');
  B.wire(`a${colOf('GND')}`, B.rail('top-', colOf('GND')), 'black');
  // potansiyometre: 3V3 – GP26 – GND (alt yarıda, kartın altında değil yanında)
  const pot = B.c.addComponent('potentiometer', { resistance: 10000, position: 40 }, { x: 0, z: 8 });
  B.wire({ id: pot.id, t: 0 }, `j${colOf('GND')}`, 'black');
  B.wire({ id: pot.id, t: 1 }, `j${colOf('GP26')}`, 'green');
  B.wire({ id: pot.id, t: 2 }, `j${colOf('3V3')}`, 'red');
  return B.c;
}

// ---------------------------------------------------------------- liste

export const PRESETS = [
  { group: 'Temel', name: 'Basit ampul', form: { voltage: 9, internalR: 0, topology: 'series', hasSwitch: true, rows: [{ type: 'lamp', value: 30, power: 3 }] } },
  {
    group: 'Temel',
    name: 'Seri dirençler',
    form: { voltage: 12, internalR: 0, topology: 'series', hasSwitch: true, rows: [100, 220, 330].map((v) => ({ type: 'resistor', value: v, power: 0.5 })) },
  },
  {
    group: 'Temel',
    name: 'Paralel ampuller',
    form: { voltage: 6, internalR: 0, topology: 'parallel', hasSwitch: true, rows: [12, 24, 36].map((v) => ({ type: 'lamp', value: v, power: 3 })) },
  },
  {
    group: 'Temel',
    name: 'Karma devre',
    form: {
      voltage: 12,
      internalR: 0.5,
      topology: 'mixed',
      hasSwitch: true,
      rows: [
        { type: 'resistor', value: 10, power: 5, branch: 0 },
        { type: 'lamp', value: 20, power: 3, branch: 1 },
        { type: 'motor', value: 15, power: 5, branch: 2 },
        { type: 'resistor', value: 10, power: 2, branch: 2 },
      ],
    },
  },
  { group: 'Breadboard', name: 'LED + direnç', build: ledResistor },
  { group: 'Breadboard', name: 'RC şarj / deşarj', build: rcCharge },
  { group: 'Breadboard', name: 'Transistörle motor', build: transistorMotor },
  { group: 'Breadboard', name: 'Zener regülatör', build: zenerClean },
  { group: 'Arduino', name: 'Blink', build: arduinoBlink },
  { group: 'Arduino', name: 'Trafik ışığı', build: arduinoTraffic },
  { group: 'Arduino', name: 'Butonla LED', build: arduinoButton },
  { group: 'Arduino', name: 'Potansiyometre', build: arduinoPot },
  { group: 'Arduino', name: 'Kayan ışık', build: arduinoChaser },
  { group: 'Arduino', name: '7 segment sayaç', build: arduinoSevenSeg },
  { group: 'Arduino', name: 'Buzzer melodisi', build: arduinoMelody },
  { group: 'Raspberry Pi', name: 'Pi LED (RPi.GPIO)', build: piLed },
  { group: 'Raspberry Pi', name: 'Pi buton (gpiozero)', build: piButton },
  { group: 'Raspberry Pi', name: 'Pico Blink', build: picoBlink },
  { group: 'Raspberry Pi', name: 'Pico potansiyometre', build: picoPot },
];

export function buildPreset(p) {
  if (p.build) return p.build();
  return null;
}

export { buildCircuit };
