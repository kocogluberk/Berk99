// Hazır örnek devreler: breadboard üzerinde kurulmuş projeler (Arduino, Raspberry Pi, Pico, analog).
import { Circuit, buildCircuit } from './circuit.js';
import { localTerminals } from './parts/index.js';
import { EXAMPLES } from './mcu/examples.js';

const RED = 0xdc2626;
const BLACK = 0x18181b;
export const COLORS = { red: RED, black: BLACK, yellow: 0xfacc15, green: 0x16a34a, blue: 0x2563eb, orange: 0xf97316, white: 0xf1f5f9, purple: 0x9333ea };

const code = (id) => EXAMPLES.find((e) => e.id === id).code;

/** Breadboard üzerinde kurulum yardımcıları. */
export class Bench {
  constructor(size = 'half', pos = { x: 0, z: 0 }, circuit = null) {
    this.c = circuit || new Circuit();
    this.bb = this.c.addComponent('breadboard', { size }, pos);
    this.terms = this.c.terminalsOf(this.bb);
    this.byName = new Map(this.terms.map((t, i) => [t.name, i]));
  }

  /** Var olan bir kart (breadboard, pertinaks, PCB) üzerinde kurulum */
  static onBoard(circuit, board) {
    const b = Object.create(Bench.prototype);
    b.c = circuit;
    b.bb = board;
    b.terms = circuit.terminalsOf(board);
    b.byName = new Map(b.terms.map((t, i) => [t.name, i]));
    return b;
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

// ---------------------------------------------------------------- v3: entegreler, modüller, ölçüm

/** Pil + rayları besleyen ortak kurulum (üst ve alt raylar bağlı). */
export function powered(V = 9, size = 'half', model) {
  const B = new Bench(size);
  const props = model ? { model, voltage: V, internalR: model === 'pack4aa' ? 0.6 : 1.5 } : { voltage: V };
  const bat = B.c.addComponent('battery', props, { x: size === 'full' ? -19 : -11, z: 0 }, 1);
  B.wire(B.pin(bat, '+'), B.rail('top+', 1), 'red');
  B.wire(B.pin(bat, '−'), B.rail('top-', 1), 'black');
  const last = size === 'full' ? 62 : 29;
  B.wire(B.rail('top+', last), B.rail('bot+', last), 'red');
  B.wire(B.rail('top-', last - 1), B.rail('bot-', last - 1), 'black');
  return B;
}

function timer555() {
  const B = powered(9);
  B.putAt('ne555', {}, 'f10'); // 1 GND f10, 2 TRIG f11, 3 OUT f12, 4 RESET f13 | 8 VCC e10, 7 DIS e11, 6 THR e12, 5 CTRL e13
  B.wire('a10', B.rail('top+', 10), 'red');
  B.wire('j10', B.rail('bot-', 10), 'black');
  B.wire('j13', B.rail('bot+', 13), 'red');
  B.put('resistor', { resistance: 1000 }, 'b11', 'b15'); // R1: DIS – +
  B.wire('a15', B.rail('top+', 15), 'red');
  B.put('resistor', { resistance: 47000 }, 'c8', 'c12'); // R2: DIS – THR
  B.wire('a8', 'a11', 'orange');
  B.wire('e12', 'g11', 'orange'); // THR – TRIG
  B.put('electrolytic', { capacitance: 10, ratedVoltage: 16 }, 'i11', 'i9');
  B.wire('j9', B.rail('bot-', 9), 'black');
  B.put('resistor', { resistance: 330 }, 'j12', 'j16');
  B.put('led', { color: 'red' }, 'i16', 'i18');
  B.wire('j18', B.rail('bot-', 18), 'black');
  return B.c;
}

function nightLight() {
  const B = powered(9);
  B.putAt('lm358', {}, 'f10'); // OUT1 f10, IN1− f11, IN1+ f12, GND f13 | VCC e10
  B.wire('a10', B.rail('top+', 10), 'red');
  B.wire('j13', B.rail('bot-', 13), 'black');
  // referans: potansiyometre (orta uç → IN1−)
  B.putAt('potentiometer', { resistance: 10000, position: 50, style: 'trimmer' }, 'g1'); // g1, g3, g5
  B.wire('j1', B.rail('bot+', 1), 'red');
  B.wire('j5', B.rail('bot-', 5), 'black');
  B.wire('i3', 'i11', 'yellow');
  // ışık bölücüsü: 10 kΩ (+ → IN1+), LDR (IN1+ → GND). Karanlıkta IN1+ yükselir.
  B.put('resistor', { resistance: 10000 }, 'g12', 'g16');
  B.wire('i16', B.rail('bot+', 16), 'red');
  B.put('ldr', { lux: 300 }, 'i12', 'i14');
  B.wire('j14', B.rail('bot-', 14), 'black');
  // çıkış: 470 Ω + beyaz LED (trimpotun yanında, kendi sütunlarında)
  B.put('resistor', { resistance: 470 }, 'i10', 'i6');
  B.put('led', { color: 'white' }, 'g6', 'g8');
  B.wire('j8', B.rail('bot-', 8), 'black');
  return B.c;
}

function andGate() {
  const B = powered(6, 'half', 'pack4aa');
  B.putAt('hc08', {}, 'f10'); // 1A f10, 1B f11, 1Y f12, 2A f13, 2B f14, 2Y f15, GND f16 | VCC e10, 4B e11, 4A e12, 4Y e13, 3B e14, 3A e15, 3Y e16
  B.wire('a10', B.rail('top+', 10), 'red');
  B.wire('j16', B.rail('bot-', 16), 'black');
  // kullanılmayan girişler GND'ye
  for (const h of ['j13', 'j14']) B.wire(h, B.rail('bot-', Number(h.slice(1))), 'black');
  for (const h of ['a11', 'a12', 'a14', 'a15']) B.wire(h, B.rail('top-', Number(h.slice(1))), 'black');
  // A ve B butonları (+ → giriş) ve 10 kΩ aşağı çekme dirençleri
  const inputs = [
    ['i10', 'g10', -6],
    ['i11', 'g11', -1],
  ];
  for (const [hb, hr, x] of inputs) {
    const btn = B.c.addComponent('button', {}, { x, z: 8 });
    const r = B.c.addComponent('resistor', { resistance: 10000 }, { x, z: 11 });
    B.wire(B.rail('bot+', x < 0 ? 4 : 8), { id: btn.id, t: 0 }, 'red');
    B.wire({ id: btn.id, t: 1 }, hb, 'yellow');
    B.wire({ id: r.id, t: 0 }, hr, 'yellow');
    B.wire({ id: r.id, t: 1 }, B.rail('bot-', x < 0 ? 6 : 9), 'black');
  }
  const r = B.c.addComponent('resistor', { resistance: 330 }, { x: 6, z: 8 });
  const led = B.c.addComponent('led', { color: 'green' }, { x: 6, z: 11 }, 3);
  B.wire('i12', { id: r.id, t: 0 }, 'green');
  B.wire({ id: r.id, t: 1 }, { id: led.id, t: 0 }, 'green');
  B.wire({ id: led.id, t: 1 }, B.rail('bot-', 24), 'black');
  const probe = B.c.addComponent('logicprobe', {}, { x: 11, z: 8 });
  B.wire({ id: probe.id, t: 0 }, 'g12', 'blue');
  B.wire({ id: probe.id, t: 1 }, B.rail('bot-', 26), 'black');
  return B.c;
}

function shiftRegister() {
  const B = new Bench('full');
  const uno = B.c.addComponent('uno', { code: code('shift595') }, { x: -27, z: 0 }, 1);
  B.wire(B.pin(uno, '5V'), B.rail('top+', 2), 'red');
  B.wire(B.pin(uno, 'GND'), B.rail('top-', 3), 'black');
  B.wire(B.rail('top+', 62), B.rail('bot+', 62), 'red');
  B.wire(B.rail('top-', 61), B.rail('bot-', 61), 'black');
  B.putAt('hc595', {}, 'f20'); // QB..QH f20–f26, GND f27 | VCC e20, QA e21, SER e22, OE e23, RCLK e24, SRCLK e25, SRCLR e26, QH' e27
  B.wire('a20', B.rail('top+', 20), 'red');
  B.wire('j27', B.rail('bot-', 27), 'black');
  B.wire('a26', B.rail('top+', 26), 'red');
  B.wire('a23', B.rail('top-', 23), 'black');
  B.wire(B.pin(uno, '2'), 'b22', 'yellow');
  B.wire(B.pin(uno, '3'), 'b25', 'green');
  B.wire(B.pin(uno, '4'), 'b24', 'blue');
  // LED'ler ikinci breadboard'da
  const L = new Bench('full', { x: 0, z: 13 }, B.c);
  B.wire(B.rail('bot-', 40), L.rail('top-', 40), 'black');
  const outs = ['c21', 'i20', 'i21', 'i22', 'i23', 'i24', 'i25', 'i26'];
  const colors = ['red', 'orange', 'yellow', 'green', 'blue', 'white', 'red', 'green'];
  outs.forEach((h, k) => {
    const col = 4 + 7 * k;
    B.wire(h, L.hole(`a${col}`).ref, 'purple');
    L.put('resistor', { resistance: 220 }, `c${col}`, `c${col + 4}`);
    L.put('led', { color: colors[k] }, `d${col + 4}`, `d${col + 6}`);
    L.wire(`e${col + 6}`, `f${col + 6}`, 'black');
    L.wire(`j${col + 6}`, L.rail('bot-', col + 6), 'black');
  });
  L.wire(L.rail('top-', 60), L.rail('bot-', 60), 'black');
  return B.c;
}

/** Breadboard'suz kart + modül kurulumu. */
export function desk(board, codeId, pos = { x: 0, z: 0 }) {
  const c = new Circuit();
  const b = c.addComponent(board, { code: code(codeId) }, pos);
  const P = (comp, name) => ({ id: comp.id, t: c.terminalsOf(comp).findIndex((p) => p.name === name) });
  const W = (a, bb, col) => c.addWire(a, bb, COLORS[col] ?? col);
  return { c, b, P, W };
}

function servoPot() {
  const { c, b, P, W } = desk('uno', 'servo-pot');
  const sv = c.addComponent('servo', {}, { x: 9, z: -9 });
  const pot = c.addComponent('potentiometer', { resistance: 10000, position: 30 }, { x: 4, z: 9 });
  W(P(b, '5V'), P(sv, '5V'), 'red');
  W(P(b, 'GND'), P(sv, 'GND'), 'black');
  W(P(b, '9'), P(sv, 'SİNYAL'), 'orange');
  W(P(b, 'GND'), { id: pot.id, t: 0 }, 'black');
  W(P(b, '5V'), { id: pot.id, t: 2 }, 'red');
  W(P(b, 'A0'), { id: pot.id, t: 1 }, 'green');
  return c;
}

function lcdWeather() {
  const { c, b, P, W } = desk('uno', 'lcd-dht');
  const lcd = c.addComponent('lcd', {}, { x: 3, z: 10 });
  const dht = c.addComponent('dht11', { temperature: 23, humidity: 48 }, { x: 10, z: -9 });
  W(P(b, '5V'), P(lcd, 'VCC'), 'red');
  W(P(b, 'GND'), P(lcd, 'GND'), 'black');
  W(P(b, 'A4'), P(lcd, 'SDA'), 'blue');
  W(P(b, 'A5'), P(lcd, 'SCL'), 'yellow');
  W(P(b, '5V'), P(dht, 'VCC'), 'red');
  W(P(b, 'GND'), P(dht, 'GND'), 'black');
  W(P(b, '2'), P(dht, 'DATA'), 'green');
  return c;
}

function parking() {
  const { c, b, P, W } = desk('uno', 'parking');
  const us = c.addComponent('hcsr04', { distance: 60 }, { x: 4, z: -9 });
  const bz = c.addComponent('buzzer', {}, { x: 11, z: -8 });
  const r = c.addComponent('resistor', { resistance: 220 }, { x: -6, z: -9 });
  const led = c.addComponent('led', { color: 'red' }, { x: -10, z: -9 });
  W(P(b, '5V'), P(us, 'VCC'), 'red');
  W(P(b, 'GND'), P(us, 'GND'), 'black');
  W(P(b, '9'), P(us, 'TRIG'), 'yellow');
  W(P(b, '10'), P(us, 'ECHO'), 'green');
  W(P(b, '8'), { id: bz.id, t: 0 }, 'orange');
  W(P(b, 'GND'), { id: bz.id, t: 1 }, 'black');
  W(P(b, '13'), { id: r.id, t: 1 }, 'red');
  W({ id: r.id, t: 0 }, { id: led.id, t: 0 }, 'red'); // anot dirence, katot GND'ye
  W({ id: led.id, t: 1 }, P(b, 'GND'), 'black');
  return c;
}

function rainbow() {
  const { c, b, P, W } = desk('uno', 'rainbow');
  const np = c.addComponent('neopixel', { count: 12, shape: 'ring' }, { x: 6, z: -8 });
  W(P(b, '5V'), P(np, '5V'), 'red');
  W(P(b, 'GND'), P(np, 'GND'), 'black');
  W(P(b, '6'), P(np, 'DIN'), 'green');
  return c;
}

function stepperDemo() {
  const { c, b, P, W } = desk('uno', 'stepper');
  const st = c.addComponent('stepper', {}, { x: 4, z: -7 });
  W(P(b, '5V'), P(st, '+5V'), 'red');
  W(P(b, 'GND'), P(st, 'GND'), 'black');
  ['8', '9', '10', '11'].forEach((pin, i) => W(P(b, pin), P(st, `IN${i + 1}`), ['blue', 'purple', 'yellow', 'orange'][i]));
  return c;
}

function rectifier() {
  const c = new Circuit();
  const ac = c.addComponent('acsource', { vrms: 230 }, { x: -12, z: 0 }, 1);
  const tr = c.addComponent('transformer', { ratio: 0.0522 }, { x: -6, z: 0 });
  const br = c.addComponent('bridge', {}, { x: 0, z: -4 }, 0);
  const cap = c.addComponent('electrolytic', { capacitance: 470, ratedVoltage: 25 }, { x: 5, z: 0 }, 1);
  const load = c.addComponent('resistor', { resistance: 1000, ratedPower: 1 }, { x: 9, z: 0 }, 1);
  const led = c.addComponent('led', { color: 'green' }, { x: 13, z: 0 }, 1);
  const rl = c.addComponent('resistor', { resistance: 1000 }, { x: 13, z: 4 }, 1);
  const sc = c.addComponent('scope', { timeDiv: 0.01, vDiv1: 5, vDiv2: 5 }, { x: 3, z: 9 });
  const w = (a, b2, col) => c.addWire(a, b2, COLORS[col]);
  w({ id: ac.id, t: 0 }, { id: tr.id, t: 0 }, 'red');
  w({ id: ac.id, t: 1 }, { id: tr.id, t: 1 }, 'blue');
  w({ id: tr.id, t: 2 }, { id: br.id, t: 1 }, 'yellow');
  w({ id: tr.id, t: 3 }, { id: br.id, t: 2 }, 'yellow');
  w({ id: br.id, t: 0 }, { id: cap.id, t: 0 }, 'red');
  w({ id: br.id, t: 3 }, { id: cap.id, t: 1 }, 'black');
  w({ id: cap.id, t: 0 }, { id: load.id, t: 0 }, 'red');
  w({ id: cap.id, t: 1 }, { id: load.id, t: 1 }, 'black');
  w({ id: cap.id, t: 0 }, { id: led.id, t: 0 }, 'red');
  w({ id: led.id, t: 1 }, { id: rl.id, t: 0 }, 'green');
  w({ id: rl.id, t: 1 }, { id: cap.id, t: 1 }, 'black');
  w({ id: sc.id, t: 0 }, { id: cap.id, t: 0 }, 'yellow');
  w({ id: sc.id, t: 1 }, { id: tr.id, t: 2 }, 'blue');
  w({ id: sc.id, t: 2 }, { id: cap.id, t: 1 }, 'black');
  return c;
}

function rcFilter() {
  const c = new Circuit();
  const fg = c.addComponent('funcgen', { waveform: 'square', freq: 20, amplitude: 4, offset: 4 }, { x: -9, z: 0 }, 1);
  const r = c.addComponent('resistor', { resistance: 1000 }, { x: -3, z: -4 });
  const cap = c.addComponent('electrolytic', { capacitance: 10, ratedVoltage: 16 }, { x: 2, z: 0 }, 1);
  const sc = c.addComponent('scope', { timeDiv: 0.01, vDiv1: 2, vDiv2: 2 }, { x: 0, z: 8 });
  const w = (a, b2, col) => c.addWire(a, b2, COLORS[col]);
  w({ id: fg.id, t: 0 }, { id: r.id, t: 0 }, 'yellow');
  w({ id: r.id, t: 1 }, { id: cap.id, t: 0 }, 'yellow');
  w({ id: cap.id, t: 1 }, { id: fg.id, t: 1 }, 'black');
  w({ id: sc.id, t: 0 }, { id: fg.id, t: 0 }, 'yellow');
  w({ id: sc.id, t: 1 }, { id: cap.id, t: 0 }, 'blue');
  w({ id: sc.id, t: 2 }, { id: fg.id, t: 1 }, 'black');
  return c;
}

function regulator7805() {
  const B = powered(12);
  B.putAt('lm7805', {}, 'c10'); // GİRİŞ c10, GND c11, ÇIKIŞ c12
  B.wire('a10', B.rail('top+', 10), 'red');
  B.wire('a11', B.rail('top-', 11), 'black');
  B.put('electrolytic', { capacitance: 100, ratedVoltage: 25 }, 'e12', 'e14');
  B.wire('d14', 'd11', 'black');
  B.wire('b12', 'b18', 'orange');
  B.put('resistor', { resistance: 330 }, 'c18', 'c22');
  B.put('led', { color: 'blue' }, 'd22', 'd24');
  B.wire('a24', B.rail('top-', 24), 'black');
  const mm = B.c.addComponent('multimeter', { mode: 'vdc' }, { x: 0, z: 9 });
  B.wire({ id: mm.id, t: 0 }, 'a18', 'red');
  B.wire({ id: mm.id, t: 1 }, B.rail('bot-', 18), 'black');
  return B.c;
}

function picoServo() {
  const { c, b, P, W } = desk('pico', 'pico-servo');
  const sv = c.addComponent('servo', {}, { x: 3, z: -7 });
  W(P(b, 'VBUS'), P(sv, '5V'), 'red');
  W(P(b, 'GND'), P(sv, 'GND'), 'black');
  W(P(b, 'GP15'), P(sv, 'SİNYAL'), 'orange');
  return c;
}

function piDistance() {
  const { c, b, P, W } = desk('rpi4', 'pi-distance');
  const us = c.addComponent('hcsr04', { distance: 50 }, { x: -3, z: -11 });
  const r = c.addComponent('resistor', { resistance: 220 }, { x: 6, z: -11 });
  const led = c.addComponent('led', { color: 'red' }, { x: 10, z: -11 });
  W(P(b, '5V'), P(us, 'VCC'), 'red');
  W(P(b, 'GND'), P(us, 'GND'), 'black');
  W(P(b, 'GPIO23'), P(us, 'TRIG'), 'yellow');
  // ECHO 5 V verir, GPIO en çok 3,3 V kaldırır: 1 kΩ / 2 kΩ bölücü ile ≈ 3,3 V'a iner
  const top = c.addComponent('resistor', { resistance: 1000 }, { x: -11, z: -8 });
  const low = c.addComponent('resistor', { resistance: 2000 }, { x: -11, z: -4 });
  W(P(us, 'ECHO'), { id: top.id, t: 0 }, 'green');
  W({ id: top.id, t: 1 }, P(b, 'GPIO24'), 'green');
  W({ id: top.id, t: 1 }, { id: low.id, t: 1 }, 'green');
  W({ id: low.id, t: 0 }, P(b, 'GND'), 'black');
  W(P(b, 'GPIO17'), { id: r.id, t: 0 }, 'orange');
  W({ id: r.id, t: 1 }, { id: led.id, t: 0 }, 'orange');
  W({ id: led.id, t: 1 }, P(b, 'GND'), 'black');
  return c;
}

// ---------------------------------------------------------------- v4 projeleri

/** Kart pininden direnç + LED + GND. */
function ledOut(c, W, P, b, pin, color, pos) {
  const r = c.addComponent('resistor', { resistance: 220 }, { x: pos.x, z: pos.z }, 0);
  const led = c.addComponent('led', { color }, { x: pos.x + 3, z: pos.z }, 0);
  W(P(b, pin), { id: r.id, t: 0 }, 'orange');
  W({ id: r.id, t: 1 }, { id: led.id, t: 0 }, 'orange');
  W({ id: led.id, t: 1 }, P(b, 'GND'), 'black');
  return led;
}

function i2c(c, W, P, b, m) {
  W(P(b, '5V'), P(m, 'VCC'), 'red');
  W(P(b, 'GND'), P(m, 'GND'), 'black');
  W(P(b, 'A4'), P(m, 'SDA'), 'blue');
  W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
}

function oledDht() {
  const { c, b, P, W } = desk('uno', 'oled-dht');
  const o = c.addComponent('oled', {}, { x: 3, z: 10 });
  const dht = c.addComponent('dht11', { temperature: 24, humidity: 52 }, { x: 10, z: -9 });
  i2c(c, W, P, b, o);
  W(P(b, '5V'), P(dht, 'VCC'), 'red');
  W(P(b, 'GND'), P(dht, 'GND'), 'black');
  W(P(b, '2'), P(dht, 'DATA'), 'green');
  return c;
}

function keypadLock() {
  const { c, b, P, W } = desk('uno', 'keypad-lock');
  const kp = c.addComponent('keypad', {}, { x: 4, z: -11 });
  ['9', '8', '7', '6', '5', '4', '3', '2'].forEach((pin, i) => W(P(b, pin), { id: kp.id, t: i }, i < 4 ? 'blue' : 'green'));
  const sv = c.addComponent('servo', {}, { x: -10, z: -9 });
  W(P(b, '5V'), P(sv, '5V'), 'red');
  W(P(b, 'GND'), P(sv, 'GND'), 'black');
  W(P(b, '10'), P(sv, 'SİNYAL'), 'orange');
  ledOut(c, W, P, b, 'A0', 'green', { x: -4, z: 9 });
  ledOut(c, W, P, b, 'A1', 'red', { x: 3, z: 9 });
  return c;
}

function encoderLed() {
  const { c, b, P, W } = desk('uno', 'encoder-led');
  const enc = c.addComponent('encoder', {}, { x: 4, z: -9 });
  W(P(b, '5V'), P(enc, '+'), 'red');
  W(P(b, 'GND'), P(enc, 'GND'), 'black');
  W(P(b, '2'), P(enc, 'CLK'), 'yellow');
  W(P(b, '4'), P(enc, 'DT'), 'green');
  W(P(b, '5'), P(enc, 'SW'), 'blue');
  ledOut(c, W, P, b, '9', 'white', { x: -10, z: -9 });
  return c;
}

function irLed() {
  const { c, b, P, W } = desk('uno', 'ir-led');
  const ir = c.addComponent('irrecv', {}, { x: 10, z: -9 });
  W(P(b, '5V'), P(ir, 'VCC'), 'red');
  W(P(b, 'GND'), P(ir, 'GND'), 'black');
  W(P(b, '11'), P(ir, 'OUT'), 'yellow');
  ledOut(c, W, P, b, '5', 'red', { x: -10, z: -10 });
  ledOut(c, W, P, b, '6', 'yellow', { x: -4, z: -10 });
  ledOut(c, W, P, b, '7', 'green', { x: 2, z: -10 });
  return c;
}

function tm1637Clock() {
  const { c, b, P, W } = desk('uno', 'tm1637-clock');
  const tm = c.addComponent('tm1637', {}, { x: 4, z: -9 });
  W(P(b, '5V'), P(tm, 'VCC'), 'red');
  W(P(b, 'GND'), P(tm, 'GND'), 'black');
  W(P(b, '2'), P(tm, 'CLK'), 'yellow');
  W(P(b, '3'), P(tm, 'DIO'), 'green');
  return c;
}

function matrixScroll() {
  const { c, b, P, W } = desk('uno', 'max7219-scroll');
  const mx = c.addComponent('max7219', {}, { x: 4, z: -10 });
  W(P(b, '5V'), P(mx, 'VCC'), 'red');
  W(P(b, 'GND'), P(mx, 'GND'), 'black');
  W(P(b, '12'), P(mx, 'DIN'), 'blue');
  W(P(b, '11'), P(mx, 'CLK'), 'yellow');
  W(P(b, '10'), P(mx, 'CS'), 'green');
  return c;
}

function mpuLevel() {
  const { c, b, P, W } = desk('uno', 'mpu-level');
  const m = c.addComponent('mpu6050', { tiltX: 8 }, { x: 6, z: 10 });
  i2c(c, W, P, b, m);
  ledOut(c, W, P, b, '5', 'red', { x: -10, z: -10 });
  ledOut(c, W, P, b, '6', 'green', { x: -4, z: -10 });
  ledOut(c, W, P, b, '7', 'red', { x: 2, z: -10 });
  return c;
}

function btLed() {
  const { c, b, P, W } = desk('uno', 'bt-led');
  const h = c.addComponent('hc05', {}, { x: 8, z: -9 });
  W(P(b, '5V'), P(h, 'VCC'), 'red');
  W(P(b, 'GND'), P(h, 'GND'), 'black');
  W(P(b, '10'), P(h, 'TXD'), 'green');
  W(P(b, '11'), P(h, 'RXD'), 'yellow');
  ledOut(c, W, P, b, '13', 'blue', { x: -8, z: -9 });
  return c;
}

function serialCmd() {
  const { c, b, P, W } = desk('uno', 'serial-cmd');
  ledOut(c, W, P, b, '9', 'yellow', { x: 2, z: -9 });
  return c;
}

function solarCharge() {
  const c = new Circuit();
  const pv = c.addComponent('solar', { irradiance: 800, voc: 6, watts: 1 }, { x: -9, z: 0 }, 1);
  const d = c.addComponent('schottky', {}, { x: -3, z: -5 });
  const am = c.addComponent('ammeter', {}, { x: 3, z: -5 });
  const bat = c.addComponent('battery', { model: 'liion', voltage: 3.7, internalR: 0.08, capacity: 3000, rechargeable: true, realistic: true, soc: 0.4 }, { x: 8, z: 0 }, 1);
  const mm = c.addComponent('multimeter', { mode: 'vdc' }, { x: 13, z: 0 });
  const note = c.addComponent('note', { text: 'Güneş ışığını değiştir: şarj akımı ampermetrede görünür. Schottky diyot geceleri pilin panele boşalmasını önler.', color: 'yellow' }, { x: 0, z: 7 });
  void note;
  const w = (a, b2, col) => c.addWire(a, b2, COLORS[col]);
  w({ id: pv.id, t: 0 }, { id: d.id, t: 0 }, 'red');
  w({ id: d.id, t: 1 }, { id: am.id, t: 0 }, 'red');
  w({ id: am.id, t: 1 }, { id: bat.id, t: 0 }, 'red');
  w({ id: bat.id, t: 1 }, { id: pv.id, t: 1 }, 'black');
  w({ id: mm.id, t: 0 }, { id: bat.id, t: 0 }, 'red');
  w({ id: mm.id, t: 1 }, { id: bat.id, t: 1 }, 'black');
  return c;
}

function bodeRC() {
  const c = new Circuit();
  const fg = c.addComponent('funcgen', { waveform: 'sine', freq: 1000, amplitude: 1, offset: 0 }, { x: -9, z: 0 }, 1);
  const r = c.addComponent('resistor', { resistance: 1000 }, { x: -3, z: -4 });
  const cap = c.addComponent('capacitor', { capacitance: 0.1 }, { x: 2, z: 0 }, 1);
  const sc = c.addComponent('scope', { timeDiv: 0.0005, vDiv1: 0.5, vDiv2: 0.5 }, { x: 0, z: 8 });
  c.addComponent('note', { text: 'RC alçak geçiren: fc = 1/(2πRC) ≈ 1,6 kHz. Osiloskobu seç ve “Frekans taraması (Bode)” düğmesine bas.', color: 'blue' }, { x: 9, z: -3 });
  const w = (a, b2, col) => c.addWire(a, b2, COLORS[col]);
  w({ id: fg.id, t: 0 }, { id: r.id, t: 0 }, 'yellow');
  w({ id: r.id, t: 1 }, { id: cap.id, t: 0 }, 'yellow');
  w({ id: cap.id, t: 1 }, { id: fg.id, t: 1 }, 'black');
  w({ id: sc.id, t: 0 }, { id: fg.id, t: 0 }, 'yellow');
  w({ id: sc.id, t: 1 }, { id: cap.id, t: 0 }, 'blue');
  w({ id: sc.id, t: 2 }, { id: fg.id, t: 1 }, 'black');
  return c;
}

// ---------------------------------------------------------------- liste

// ---------------------------------------------------------------- v9: IoT ve güç projeleri

function spi(W, P, b, m, map) {
  for (const [pin, name, col] of map) W(P(b, pin), P(m, name), col);
}

function rfidLock() {
  const { c, b, P, W } = desk('uno', 'rfid-lock');
  const rf = c.addComponent('rc522', { card: 'none' }, { x: 4, z: -11 });
  spi(W, P, b, rf, [
    ['10', 'SDA', 'yellow'],
    ['13', 'SCK', 'orange'],
    ['11', 'MOSI', 'blue'],
    ['12', 'MISO', 'green'],
    ['9', 'RST', 'white'],
    ['3V3', '3.3V', 'red'],
    ['GND', 'GND', 'black'],
  ]);
  ledOut(c, W, P, b, '7', 'green', { x: -4, z: 9 });
  ledOut(c, W, P, b, '6', 'red', { x: 3, z: 9 });
  return c;
}

function sdLogger() {
  const { c, b, P, W } = desk('uno', 'sd-logger');
  const sd = c.addComponent('sdcard', {}, { x: 6, z: -10 });
  spi(W, P, b, sd, [
    ['4', 'CS', 'yellow'],
    ['13', 'SCK', 'orange'],
    ['11', 'MOSI', 'blue'],
    ['12', 'MISO', 'green'],
    ['5V', 'VCC', 'red'],
    ['GND', 'GND', 'black'],
  ]);
  const pot = c.addComponent('potentiometer', { resistance: 10000, position: 40 }, { x: 4, z: 9 });
  W(P(b, 'GND'), { id: pot.id, t: 0 }, 'black');
  W(P(b, '5V'), { id: pot.id, t: 2 }, 'red');
  W(P(b, 'A0'), { id: pot.id, t: 1 }, 'green');
  return c;
}

function nrfPair() {
  const { c, b, P, W } = desk('uno', 'nrf-tx', { x: -11, z: 0 });
  const rx = c.addComponent('uno', { code: code('nrf-rx') }, { x: 13, z: 0 });
  const NRF = [
    ['9', 'CE', 'white'],
    ['10', 'CSN', 'yellow'],
    ['13', 'SCK', 'orange'],
    ['11', 'MOSI', 'blue'],
    ['12', 'MISO', 'green'],
    ['3V3', 'VCC', 'red'],
    ['GND', 'GND', 'black'],
  ];
  const r1 = c.addComponent('nrf24', {}, { x: -10, z: -10 });
  const r2 = c.addComponent('nrf24', {}, { x: 14, z: -10 });
  spi(W, P, b, r1, NRF);
  spi(W, P, rx, r2, NRF);
  ledOut(c, W, P, rx, '13', 'blue', { x: 12, z: 9 });
  return c;
}

function l298Car() {
  const { c, b, P, W } = desk('uno', 'l298n-car');
  const d = c.addComponent('l298n', {}, { x: 4, z: -11 });
  const ps = c.addComponent('dcsupply', { voltage: 12 }, { x: 14, z: -4 });
  const mL = c.addComponent('motor', {}, { x: -4, z: -17 });
  const mR = c.addComponent('motor', {}, { x: 12, z: -17 });
  W(P(ps, '+'), P(d, '12V'), 'red');
  W(P(ps, '−'), P(d, 'GND'), 'black');
  W(P(b, 'GND'), P(d, 'GND'), 'black');
  for (const [pin, name, col] of [
    ['5', 'ENA', 'white'],
    ['7', 'IN1', 'yellow'],
    ['8', 'IN2', 'orange'],
    ['9', 'IN3', 'green'],
    ['10', 'IN4', 'blue'],
    ['6', 'ENB', 'purple'],
  ])
    W(P(b, pin), P(d, name), col);
  W(P(d, 'OUT1'), { id: mL.id, t: 0 }, 'red');
  W(P(d, 'OUT2'), { id: mL.id, t: 1 }, 'black');
  W(P(d, 'OUT3'), { id: mR.id, t: 0 }, 'red');
  W(P(d, 'OUT4'), { id: mR.id, t: 1 }, 'black');
  return c;
}

function gasAlarm() {
  const { c, b, P, W } = desk('uno', 'gas-alarm');
  const mq = c.addComponent('mq2', { ppm: 300 }, { x: -6, z: 10 });
  W(P(b, '5V'), P(mq, 'VCC'), 'red');
  W(P(b, 'GND'), P(mq, 'GND'), 'black');
  W(P(b, 'A0'), P(mq, 'AO'), 'green');
  const bz = c.addComponent('buzzer', {}, { x: 4, z: 10 });
  W(P(b, '8'), { id: bz.id, t: 0 }, 'orange');
  W({ id: bz.id, t: 1 }, P(b, 'GND'), 'black');
  const rl = c.addComponent('relaymod', { trigger: 'low' }, { x: 4, z: -11 });
  W(P(b, '7'), P(rl, 'IN'), 'yellow');
  W(P(b, '5V'), P(rl, 'VCC'), 'red');
  W(P(b, 'GND'), P(rl, 'GND'), 'black');
  const ps = c.addComponent('dcsupply', { voltage: 12 }, { x: 13, z: -8 });
  const fan = c.addComponent('fan', {}, { x: 13, z: -14 });
  W(P(ps, '+'), P(rl, 'COM'), 'red');
  W(P(rl, 'NO'), P(fan, '+'), 'red');
  W(P(fan, '−'), P(ps, '−'), 'black');
  return c;
}

function weatherStation() {
  const { c, b, P, W } = desk('uno', 'weather-bmp');
  const bmp = c.addComponent('bmp280', {}, { x: 2, z: 10 });
  const bh = c.addComponent('bh1750', { lux: 420 }, { x: 9, z: 10 });
  for (const m of [bmp, bh]) {
    W(P(b, '3V3'), P(m, 'VCC'), 'red');
    W(P(b, 'GND'), P(m, 'GND'), 'black');
    W(P(b, 'A4'), P(m, 'SDA'), 'blue');
    W(P(b, 'A5'), P(m, 'SCL'), 'yellow');
  }
  return c;
}

function rtcClock() {
  const { c, b, P, W } = desk('uno', 'rtc-clock');
  const rtc = c.addComponent('ds3231', {}, { x: 6, z: 10 });
  i2c(c, W, P, b, rtc);
  return c;
}

function sevSeg4() {
  const { c, b, P, W } = desk('uno', 'sevseg4-count');
  const d = c.addComponent('sevseg4', {}, { x: 6, z: -14 });
  ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'].forEach((n, i) => {
    const r = c.addComponent('resistor', { resistance: 1000 }, { x: -6 + i * 1.6, z: -9 }, 1);
    W(P(b, String(2 + i)), { id: r.id, t: 0 }, 'orange');
    W({ id: r.id, t: 1 }, P(d, n), 'orange');
  });
  ['D1', 'D2', 'D3', 'D4'].forEach((n, i) => W(P(b, String(10 + i)), P(d, n), 'blue'));
  return c;
}

// ---------------------------------------------------------------- telefon sensörleri

function clapLed() {
  const { c, b, P, W } = desk('uno', 'clap-led');
  const mic = c.addComponent('soundsensor', { db: 45, threshold: 50 }, { x: 4, z: 10 });
  W(P(b, '5V'), P(mic, 'VCC'), 'red');
  W(P(b, 'GND'), P(mic, 'GND'), 'black');
  W(P(b, '2'), P(mic, 'DO'), 'yellow');
  ledOut(c, W, P, b, '13', 'yellow', { x: -8, z: -9 });
  return c;
}

function tiltServo() {
  const { c, b, P, W } = desk('uno', 'tilt-servo');
  const m = c.addComponent('mpu6050', {}, { x: 6, z: 10 });
  i2c(c, W, P, b, m);
  const sv = c.addComponent('servo', {}, { x: 9, z: -9 });
  W(P(b, '5V'), P(sv, '5V'), 'red');
  W(P(b, 'GND'), P(sv, 'GND'), 'black');
  W(P(b, '9'), P(sv, 'SİNYAL'), 'orange');
  return c;
}

function compassLcd() {
  const { c, b, P, W } = desk('uno', 'compass-lcd');
  const q = c.addComponent('qmc5883', { heading: 30 }, { x: -2, z: 10 });
  const l = c.addComponent('lcd', {}, { x: 7, z: 11 });
  for (const m of [q, l]) i2c(c, W, P, b, m);
  return c;
}

function gpsSerial() {
  const { c, b, P, W } = desk('uno', 'gps-serial');
  const g = c.addComponent('neo6m', {}, { x: 6, z: -10 });
  W(P(b, '5V'), P(g, 'VCC'), 'red');
  W(P(b, 'GND'), P(g, 'GND'), 'black');
  W(P(b, '4'), P(g, 'TX'), 'green');
  W(P(b, '3'), P(g, 'RX'), 'yellow');
  return c;
}

function shakeAlarm() {
  const { c, b, P, W } = desk('uno', 'shake-alarm');
  const v = c.addComponent('sw420', {}, { x: 4, z: 10 });
  W(P(b, '5V'), P(v, 'VCC'), 'red');
  W(P(b, 'GND'), P(v, 'GND'), 'black');
  W(P(b, '2'), P(v, 'DO'), 'yellow');
  const bz = c.addComponent('buzzer', {}, { x: -4, z: 10 });
  W(P(b, '8'), { id: bz.id, t: 0 }, 'orange');
  W({ id: bz.id, t: 1 }, P(b, 'GND'), 'black');
  ledOut(c, W, P, b, '13', 'red', { x: -8, z: -9 });
  return c;
}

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
  { group: 'Raspberry Pi', name: 'Pico servo', build: picoServo },
  { group: 'Raspberry Pi', name: 'Pi mesafe uyarısı', build: piDistance },
  { group: 'Entegreler', name: '555 yanıp sönen LED', build: timer555 },
  {
    group: 'Entegreler',
    name: 'Gece lambası (LDR + LM358)',
    build: nightLight,
  },
  { group: 'Entegreler', name: 'AND kapısı', build: andGate },
  { group: 'Entegreler', name: '74HC595 ile 8 LED', build: shiftRegister },
  { group: 'Entegreler', name: '7805 regülatör', build: regulator7805 },
  { group: 'Modüller', name: 'Servo + potansiyometre', build: servoPot },
  { group: 'Modüller', name: 'LCD hava durumu (DHT11)', build: lcdWeather },
  { group: 'Modüller', name: 'Park sensörü', build: parking },
  { group: 'Modüller', name: 'NeoPixel gökkuşağı', build: rainbow },
  { group: 'Modüller', name: 'Step motor', build: stepperDemo },
  { group: 'Ölçüm', name: 'Trafo + doğrultucu (osiloskop)', build: rectifier },
  {
    group: 'Ölçüm',
    name: 'RC filtre (jeneratör + osiloskop)',
    build: rcFilter,
  },
  { group: 'Ölçüm', name: 'Bode: RC alçak geçiren filtre', build: bodeRC },
  { group: 'Ölçüm', name: 'Güneş paneli ile pil şarjı', build: solarCharge },
  { group: 'Modüller 2', name: 'OLED sıcaklık göstergesi', build: oledDht },
  { group: 'Modüller 2', name: 'Tuş takımı şifreli kilit', build: keypadLock },
  { group: 'Modüller 2', name: 'Enkoderle LED parlaklığı', build: encoderLed },
  { group: 'Modüller 2', name: 'IR kumandayla LED', build: irLed },
  { group: 'Modüller 2', name: 'TM1637 saat / sayaç', build: tm1637Clock },
  { group: 'Modüller 2', name: 'LED matris kayan kalp', build: matrixScroll },
  { group: 'Modüller 2', name: 'MPU6050 su terazisi', build: mpuLevel },
  { group: 'Modüller 2', name: 'Bluetooth ile LED (HC-05)', build: btLed },
  { group: 'Modüller 2', name: 'Seri porttan komut', build: serialCmd },
  { group: 'IoT ve güç', name: 'RFID kapı kilidi', build: rfidLock },
  { group: 'IoT ve güç', name: 'SD karta veri kaydı', build: sdLogger },
  { group: 'IoT ve güç', name: 'nRF24 kablosuz iki kart', build: nrfPair },
  { group: 'IoT ve güç', name: 'L298N ile iki motor', build: l298Car },
  {
    group: 'IoT ve güç',
    name: 'Gaz alarmı (MQ-2 + röle + fan)',
    build: gasAlarm,
  },
  {
    group: 'IoT ve güç',
    name: 'Hava istasyonu (BMP280 + BH1750)',
    build: weatherStation,
  },
  { group: 'IoT ve güç', name: 'Gerçek zaman saati (DS3231)', build: rtcClock },
  { group: 'IoT ve güç', name: '4 haneli sayaç (çoklama)', build: sevSeg4 },
  { group: 'Telefon sensörleri', name: 'Alkışla LED (mikrofon)', build: clapLed },
  { group: 'Telefon sensörleri', name: 'Eğimle servo (telefonu yatır)', build: tiltServo },
  { group: 'Telefon sensörleri', name: 'Dijital pusula', build: compassLcd },
  { group: 'Telefon sensörleri', name: 'GPS konum', build: gpsSerial },
  { group: 'Telefon sensörleri', name: 'Sallayınca alarm', build: shakeAlarm },
];

export function buildPreset(p) {
  if (p.build) return p.build();
  return null;
}

export { buildCircuit };
