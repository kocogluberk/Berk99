// Şema sembol kütüphanesi. Birimler ızgara adımı (G = 2,54 mm / 100 mil); y aşağı doğru artar.
// Bir sembol: çizgiler (lines), dolu şekiller (fills), daireler, iç yazılar ve uçlar (pins). Uç (x, y) kablonun
// bağlandığı noktadır ve her zaman tam sayı ızgara noktasındadır; d uçtan dışarı çıkış yönüdür (L, R, U, D).
// Standartlar: IEC 60617 (TS EN 60617, varsayılan) ve ANSI/IEEE 315 (direnç zikzak, kapılar şekilli).
import { getPart } from '../parts/index.js';

/** Bir uçlu güç sembolleri ve iki uçlu parçalar dışında kalan tüm parçalar için uç numarası gösterilir mi */
const NUMBERED = new Set(['Entegre']);

const T = (x, y, s, size = 8, anchor = 'middle', cls = '') => [x, y, s, size, anchor, cls];
const pin = (t, x, y, d, o = {}) => ({ t, x, y, d, ...o });

// ------------------------------------------------------------------ iki uçlu semboller (yatay: uç 0 solda)
const STUBS = 'M-3 0 L-2 0 M2 0 L3 0';
const two = (lines, o = {}) => ({
  kind: 'two',
  lines: [o.noStubs ? '' : STUBS, ...lines].filter(Boolean),
  fills: o.fills || [],
  circles: o.circles || [],
  texts: o.texts || [],
  pins: [pin(0, -3, 0, 'L', o.p0), pin(1, 3, 0, 'R', o.p1)],
  box: o.box || [-3, -1, 3, 1],
});

const resBody = (std) => (std === 'ansi' ? 'M-2 0 L-1.67 -0.6 L-1 0.6 L-0.33 -0.6 L0.33 0.6 L1 -0.6 L1.67 0.6 L2 0' : 'M-2 -0.6 L2 -0.6 L2 0.6 L-2 0.6 Z');
const arrowIn = (x, y) => `M${x - 0.9} ${y - 0.9} L${x} ${y} M${x - 0.45} ${y} L${x} ${y} L${x} ${y - 0.45}`;
const arrowOut = (x, y) => `M${x} ${y} L${x + 0.9} ${y - 0.9} M${x + 0.45} ${y - 0.9} L${x + 0.9} ${y - 0.9} L${x + 0.9} ${y - 0.45}`;
const plus = (x, y) => T(x, y + 0.35, '+', 9, 'middle', 'pol');
const minus = (x, y) => T(x, y + 0.35, '−', 9, 'middle', 'pol');

const resistor = (std) => two([resBody(std)]);
const variable = (std) => two([resBody(std), 'M-1.6 1.2 L1.6 -1.2 M1.6 -1.2 L1.05 -1.1 M1.6 -1.2 L1.45 -0.65'], { box: [-3, -1.3, 3, 1.3] });
const thermistor = (std, sign) =>
  two([resBody(std), 'M-1.8 1.2 L1.4 -1.2 L2.1 -1.2'], { texts: [T(-1.6, 2.1, `${sign}t°`, 7, 'middle')], box: [-3, -1.3, 3, 2.2] });
const ldr = (std) => two([resBody(std), arrowIn(-0.6, -0.85), arrowIn(0.6, -0.85)], { box: [-3, -2, 3, 1] });
const fuse = (std) => two([std === 'ansi' ? 'M-2 0 Q-1 -1 0 0 Q1 1 2 0' : 'M-2 -0.5 L2 -0.5 L2 0.5 L-2 0.5 Z M-2 0 L2 0']);
const polyfuse = () => two(['M-2 -0.5 L2 -0.5 L2 0.5 L-2 0.5 Z M-2 0 L2 0', 'M-1.8 1.2 L1.4 -1.2 L2.1 -1.2'], { box: [-3, -1.3, 3, 1.3] });
const capacitor = () => two(['M-3 0 L-0.3 0 M0.3 0 L3 0', 'M-0.3 -1 L-0.3 1 M0.3 -1 L0.3 1'], { noStubs: true });
const polarCap = (std) =>
  two(['M-3 0 L-0.3 0 M0.3 0 L3 0', 'M-0.3 -1 L-0.3 1', std === 'ansi' ? 'M0.6 -1 Q0.15 0 0.6 1' : ''].filter(Boolean), {
    noStubs: true,
    fills: std === 'ansi' ? [] : ['M0.3 -1 L0.65 -1 L0.65 1 L0.3 1 Z'],
    texts: [plus(-1, -0.6)],
  });
const inductor = () => two(['M-2 0 A0.5 0.5 0 0 1 -1 0 A0.5 0.5 0 0 1 0 0 A0.5 0.5 0 0 1 1 0 A0.5 0.5 0 0 1 2 0']);
const ferrite = () => two(['M-2 0 L2 0'], { fills: ['M-1.2 -0.6 L1.2 -0.6 L1.2 0.6 L-1.2 0.6 Z'] });
const crystal = () => two(['M-3 0 L-1 0 M1 0 L3 0', 'M-1 -1 L-1 1 M1 -1 L1 1', 'M-0.6 -0.8 L0.6 -0.8 L0.6 0.8 L-0.6 0.8 Z'], { noStubs: true });
const diodeTri = 'M-0.8 -0.9 L-0.8 0.9 L0.8 0 Z';
const diode = (bar = 'M0.8 -0.9 L0.8 0.9', extra = [], o = {}) =>
  two(['M-2 0 L-0.8 0 M0.8 0 L2 0', bar, ...extra], { fills: [diodeTri], ...o });
const led = (extra = []) => diode(undefined, [arrowOut(0.1, -1.1), arrowOut(0.9, -1.1), ...extra], { box: [-3, -2.1, 3, 1] });
const battery = (cells = 1) => {
  const l = ['M-3 0 L-0.35 0 M0.35 0 L3 0'];
  const f = [];
  if (cells === 1) l.push('M-0.35 -1.2 L-0.35 1.2'), f.push('M0.2 -0.6 L0.5 -0.6 L0.5 0.6 L0.2 0.6 Z');
  else {
    l.push('M-1.2 -1.2 L-1.2 1.2 M0.35 -1.2 L0.35 1.2 M-0.6 0 L-0.25 0', 'M-0.55 0 L-0.25 0');
    f.push('M-0.85 -0.6 L-0.6 -0.6 L-0.6 0.6 L-0.85 0.6 Z', 'M0.7 -0.6 L0.95 -0.6 L0.95 0.6 L0.7 0.6 Z');
  }
  return two(l, { noStubs: true, fills: f, texts: [plus(-1.4, -0.7)], box: [-3, -1.3, 3, 1.3] });
};
const circleSym = (inner = [], texts = [], o = {}) =>
  two(['M-3 0 L-1.4 0 M1.4 0 L3 0', ...inner], { noStubs: true, circles: [[0, 0, 1.4]], texts, box: [-3, -1.5, 3, 1.5], ...o });
const meter = (letter) => circleSym([], [T(0, 0.38, letter, 10, 'middle', 'sym')]);
const lamp = () => circleSym(['M-1 -1 L1 1 M-1 1 L1 -1']);
const motor = (txt = 'M') => circleSym([], [T(0, 0.38, txt, 10, 'middle', 'sym')]);
const switchS = () => two(['M-3 0 L-1.4 0 M1.4 0 L3 0', 'M-1.4 0 L1.3 -1'], { noStubs: true, circles: [[1.4, 0, 0.15]], box: [-3, -1.2, 3, 1] });
const button = () =>
  two(['M-3 0 L-1.4 0 M1.4 0 L3 0', 'M-1.5 -0.7 L1.5 -0.7 M0 -0.7 L0 -1.6 M-0.6 -1.6 L0.6 -1.6'], {
    noStubs: true,
    circles: [
      [-1.4, 0, 0.15],
      [1.4, 0, 0.15],
    ],
    box: [-3, -1.8, 3, 1],
  });
const reed = () => two(['M-3 0 L-1.4 0 M1.4 0 L3 0', 'M-1.4 0 L1.3 -0.6', 'M-2.2 -1 L2.2 -1 Q2.8 0 2.2 1 L-2.2 1 Q-2.8 0 -2.2 -1 Z'], { noStubs: true, box: [-3, -1.2, 3, 1.2] });
const buzzer = () => two(['M-3 0 L-0.8 0 M0.8 0 L3 0', 'M-0.8 0 L-0.8 0.6 L0.8 0.6 L0.8 0 M-1.2 0 A1.2 1.2 0 0 1 1.2 0 Z'], { noStubs: true, texts: [plus(-1.8, -0.6)], box: [-3, -1.4, 3, 1] });
const piezo = () => two(['M-3 0 L-0.9 0 M0.9 0 L3 0', 'M-0.9 -1 L-0.9 1 M0.9 -1 L0.9 1', 'M-0.5 -0.8 L0.5 -0.8 L0.5 0.8 L-0.5 0.8 Z'], { noStubs: true, texts: [plus(-1.8, -0.6)] });
const speaker = () => two(['M-3 0 L-0.8 0 M0.8 0 L3 0', 'M-0.8 0 L-0.8 0.6 M0.8 0 L0.8 0.6 M-0.8 -0.6 L0.8 -0.6 L0.8 0.6 L-0.8 0.6 Z M-0.8 -0.6 L-1.6 -1.6 L1.6 -1.6 L0.8 -0.6'], { noStubs: true, box: [-3, -1.8, 3, 1] });
const coil = () => two(['M-2 0 A0.5 0.5 0 0 1 -1 0 A0.5 0.5 0 0 1 0 0 A0.5 0.5 0 0 1 1 0 A0.5 0.5 0 0 1 2 0', 'M-2 -0.9 L2 -0.9'], { box: [-3, -1.1, 3, 1] });
const boxed = (txt) => two(['M-1.8 -0.8 L1.8 -0.8 L1.8 0.8 L-1.8 0.8 Z'], { texts: [T(0, 0.3, txt, 7, 'middle', 'sym')] });
const dcSource = () => circleSym(['M-0.4 -0.4 L-0.4 0.4 M-0.8 0 L0 0', 'M0.4 0 L1 0'].map((s) => s), [], { box: [-3, -1.5, 3, 1.5] });
const acSource = () => circleSym(['M-0.8 0 Q-0.4 -0.8 0 0 Q0.4 0.8 0.8 0']);
const squareSrc = () => circleSym(['M-0.8 0.5 L-0.8 -0.5 L0 -0.5 L0 0.5 L0.8 0.5 L0.8 -0.5']);
const solar = () => {
  const s = battery(1);
  s.lines.push('M-1.6 -1.6 L1.6 -1.6 L1.6 1.6 L-1.6 1.6 Z', arrowIn(-1.7, -1.7), arrowIn(-0.7, -1.9));
  s.box = [-3, -2.7, 3, 1.7];
  return s;
};
const connector2 = () => two(['M-3 0 L-0.8 0 M0.8 0 L3 0'], { noStubs: true, circles: [[-0.6, 0, 0.25], [0.6, 0, 0.25]] });
const bidiode = (bar2 = true) =>
  two(['M-2 0 L-0.9 0 M0.9 0 L2 0', 'M-0.9 -1 L-0.9 1 M0.9 -1 L0.9 1'], {
    fills: bar2 ? ['M-0.9 -0.9 L0.9 -0.1 L-0.9 0.7 Z', 'M0.9 -0.7 L-0.9 0.1 L0.9 0.9 Z'] : [],
  });
const bicolor = () => two(['M-2 0 L-1 0 M1 0 L2 0', 'M-1 -1 L-1 1 M1 -1 L1 1', arrowOut(0.2, -1.2), arrowOut(1, -1.2)], { fills: ['M-1 -0.95 L1 -0.5 L-1 -0.05 Z', 'M1 0.05 L-1 0.5 L1 0.95 Z'], box: [-3, -2.2, 3, 1.1] });

// ------------------------------------------------------------------ üç uçlu ve özel semboller
const sym = (o) => ({ kind: 'tri', lines: [], fills: [], circles: [], texts: [], ...o });

function pot(std, slider) {
  return sym({
    lines: [STUBS, resBody(std), 'M0 -3 L0 -1.6', slider ? 'M0 -1.6 L0 -0.7' : 'M0 -1.6 L0 -0.75'],
    fills: ['M-0.35 -1.3 L0.35 -1.3 L0 -0.65 Z'],
    pins: [pin(0, -3, 0, 'L'), pin(1, 0, -3, 'U'), pin(2, 3, 0, 'R')],
    box: [-3, -3, 3, 1],
  });
}
function trimpot(std) {
  const s = pot(std);
  s.lines.push('M-0.6 -1.6 L0.6 -1.6');
  return s;
}
// BJT: B solda, C yukarıda, E aşağıda (NPN). PNP'de E yukarıda.
function bjt(kind, order) {
  const npn = kind !== 'pnp';
  const ix = (n) => order.indexOf(n);
  const ePin = npn ? [1, 3, 'D'] : [1, -3, 'U'];
  const cPin = npn ? [1, -3, 'U'] : [1, 3, 'D'];
  const ey = npn ? 1 : -1;
  const lines = ['M-3 0 L-0.5 0', 'M-0.5 -1.1 L-0.5 1.1', `M-0.5 ${-0.5 * ey} L1 ${-1.3 * ey} L1 ${-3 * ey}`, `M-0.5 ${0.5 * ey} L1 ${1.3 * ey} L1 ${3 * ey}`];
  // emiter oku: NPN dışa, PNP içe
  const tip = npn ? [0.85, 1.22 * ey] : [-0.35, 0.58 * ey];
  const back = npn ? [0.25, 0.9 * ey] : [0.25, 0.9 * ey];
  const a = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
  const w = 0.28;
  const fills = [`M${tip[0]} ${tip[1]} L${tip[0] - 0.55 * Math.cos(a) + w * Math.sin(a)} ${tip[1] - 0.55 * Math.sin(a) - w * Math.cos(a)} L${tip[0] - 0.55 * Math.cos(a) - w * Math.sin(a)} ${tip[1] - 0.55 * Math.sin(a) + w * Math.cos(a)} Z`];
  return sym({
    lines,
    fills,
    circles: [[0.3, 0, 1.75]],
    pins: [pin(ix('B'), -3, 0, 'L', { num: 'B' }), pin(ix('C'), cPin[0], cPin[1], cPin[2], { num: 'C' }), pin(ix('E'), ePin[0], ePin[1], ePin[2], { num: 'E' })],
    box: [-3, -3, 2.1, 3],
  });
}
function darlington(order) {
  const s = bjt('npn', order);
  s.texts.push(T(2.6, -1.4, 'D', 6, 'start', 'sym'));
  return s;
}
function mosfet(kind, order) {
  const n = kind === 'nmos';
  const ix = (k) => order.indexOf(k);
  const top = n ? 'D' : 'S';
  const bot = n ? 'S' : 'D';
  const lines = ['M-3 0 L-0.9 0 M-0.9 -1 L-0.9 1', 'M-0.5 -1.2 L-0.5 -0.6 M-0.5 -0.3 L-0.5 0.3 M-0.5 0.6 L-0.5 1.2', 'M-0.5 -0.9 L1 -0.9 L1 -3', 'M-0.5 0.9 L1 0.9 L1 3', 'M-0.5 0 L1 0'];
  lines.push(n ? 'M1 0 L1 0.9' : 'M1 0 L1 -0.9');
  const fills = [n ? 'M-0.45 0 L0.15 -0.3 L0.15 0.3 Z' : 'M0.7 0 L0.1 -0.3 L0.1 0.3 Z'];
  return sym({
    lines,
    fills,
    circles: [[0.2, 0, 1.75]],
    pins: [pin(ix('G'), -3, 0, 'L', { num: 'G' }), pin(ix(top), 1, -3, 'U', { num: top }), pin(ix(bot), 1, 3, 'D', { num: bot })],
    box: [-3, -3, 2, 3],
  });
}
function jfet(order) {
  const ix = (k) => order.indexOf(k);
  return sym({
    lines: ['M-0.4 -1.2 L-0.4 1.2', 'M-0.4 -0.8 L1 -0.8 L1 -3', 'M-0.4 0.8 L1 0.8 L1 3', 'M-3 0.8 L-0.4 0.8'],
    fills: ['M-0.45 0.8 L-1.05 0.5 L-1.05 1.1 Z'],
    circles: [[0.3, 0, 1.75]],
    pins: [pin(ix('G'), -3, 1, 'L', { num: 'G' }), pin(ix('D'), 1, -3, 'U', { num: 'D' }), pin(ix('S'), 1, 3, 'D', { num: 'S' })],
    box: [-3, -3, 2.1, 3],
  });
}
function phototr() {
  return sym({
    lines: ['M-0.5 -1.1 L-0.5 1.1', 'M-0.5 -0.5 L1 -1.3 L1 -3', 'M-0.5 0.5 L1 1.3 L1 3', arrowIn(-1.3, -0.6), arrowIn(-1.3, 0.5)],
    fills: ['M0.85 1.22 L0.27 1.18 L0.55 0.68 Z'],
    circles: [[0.3, 0, 1.75]],
    pins: [pin(0, 1, -3, 'U', { num: 'C' }), pin(1, 1, 3, 'D', { num: 'E' })],
    box: [-2.4, -3, 2.1, 3],
  });
}
// tristör: A yukarıda, K aşağıda, kapı solda
function scr(order) {
  const ix = (k) => order.indexOf(k);
  return sym({
    lines: ['M0 -3 L0 -0.8 M0 0.8 L0 3', 'M-1 0.8 L1 0.8', 'M-0.5 0.8 L-1.5 2 L-3 2'],
    fills: ['M-1 -0.8 L1 -0.8 L0 0.8 Z'],
    pins: [pin(ix('A'), 0, -3, 'U', { num: 'A' }), pin(ix('K'), 0, 3, 'D', { num: 'K' }), pin(ix('G'), -3, 2, 'L', { num: 'G' })],
    box: [-3, -3, 1.2, 3],
  });
}
function triac(order) {
  const ix = (k) => order.indexOf(k);
  return sym({
    lines: ['M0 -3 L0 -0.9 M0 0.9 L0 3', 'M-1.2 -0.9 L1.2 -0.9 M-1.2 0.9 L1.2 0.9', 'M-0.6 0.9 L-1.5 2 L-3 2'],
    fills: ['M-1.2 -0.9 L0 -0.9 L-0.6 0.9 Z', 'M0 0.9 L1.2 0.9 L0.6 -0.9 Z'],
    pins: [pin(ix('MT2'), 0, -3, 'U', { num: 'MT2' }), pin(ix('MT1'), 0, 3, 'D', { num: 'MT1' }), pin(ix('G'), -3, 2, 'L', { num: 'G' })],
    box: [-3, -3, 1.4, 3],
  });
}
function tl431(order) {
  const ix = (k) => order.indexOf(k);
  return sym({
    lines: ['M0 -3 L0 -0.8 M0 0.8 L0 3', 'M-1 -0.8 L1 -0.8 M-1 -0.8 L-1.3 -0.5 M1 -0.8 L1.3 -1.1', 'M-3 0 L-0.5 0'],
    fills: ['M0 -0.8 L-1 0.8 L1 0.8 Z'],
    pins: [pin(ix('KATOT'), 0, -3, 'U', { num: 'K' }), pin(ix('ANOT'), 0, 3, 'D', { num: 'A' }), pin(ix('REF'), -3, 0, 'L', { num: 'REF' })],
    box: [-3, -3, 1.4, 3],
  });
}
function spdt(map) {
  // map: [ortak, birinci (dinlenmede bağlı), ikinci]
  return sym({
    lines: ['M-3 0 L-1.4 0', 'M1.4 -1 L3 -1 M1.4 1 L3 1', 'M-1.4 0 L1.3 -0.95'],
    circles: [
      [-1.4, 0, 0.15],
      [1.4, -1, 0.15],
      [1.4, 1, 0.15],
    ],
    pins: [pin(map[0], -3, 0, 'L'), pin(map[1], 3, -1, 'R'), pin(map[2], 3, 1, 'R')],
    box: [-3, -1.4, 3, 1.4],
  });
}
function relay(order) {
  const ix = (k) => order.indexOf(k);
  return sym({
    lines: ['M-3.8 -1 L-2.2 -1 L-2.2 1 L-3.8 1 Z', 'M-3 -3 L-3 -1 M-3 1 L-3 3', 'M-3.8 1 L-2.2 -1', 'M-2.2 0 L0.9 0', 'M2 3 L2 1.2 L0.7 -1.2', 'M1 -3 L1 -1.2 M3 -3 L3 -1.6 L2.4 -1.6'],
    circles: [
      [2, 1.2, 0.15],
      [1, -1.2, 0.15],
    ],
    pins: [pin(ix('Bobin+'), -3, -3, 'U', { num: '+' }), pin(ix('Bobin−'), -3, 3, 'D', { num: '−' }), pin(ix('COM'), 2, 3, 'D', { num: 'COM' }), pin(ix('NC'), 1, -3, 'U', { num: 'NC' }), pin(ix('NO'), 3, -3, 'U', { num: 'NO' })],
    box: [-4, -3, 3.4, 3],
    dashed: ['M-2.2 0 L0.9 0'],
  });
}
function transformer() {
  const coilV = (x, s) => `M${x} -2 A0.5 0.5 0 0 ${s} ${x} -1 A0.5 0.5 0 0 ${s} ${x} 0 A0.5 0.5 0 0 ${s} ${x} 1 A0.5 0.5 0 0 ${s} ${x} 2`;
  return sym({
    lines: ['M-3 -2 L-1 -2 M-3 2 L-1 2 M1 -2 L3 -2 M1 2 L3 2', coilV(-1, 1), coilV(1, 0), 'M-0.2 -2.2 L-0.2 2.2 M0.2 -2.2 L0.2 2.2'],
    circles: [
      [-1.9, -1.4, 0.18, true],
      [1.9, -1.4, 0.18, true],
    ],
    pins: [pin(0, -3, -2, 'L', { num: '1' }), pin(1, -3, 2, 'L', { num: '2' }), pin(2, 3, -2, 'R', { num: '3' }), pin(3, 3, 2, 'R', { num: '4' })],
    box: [-3, -2.4, 3, 2.4],
  });
}
function bridge() {
  // + sağda, − solda, ~ üstte ve altta; diyotlar akımı + ucuna doğru iletir
  const d = (x1, y1, x2, y2) => {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;
    const ux = (x2 - x1) / Math.hypot(x2 - x1, y2 - y1);
    const uy = (y2 - y1) / Math.hypot(x2 - x1, y2 - y1);
    const s = 0.45;
    return {
      f: `M${mx - ux * s - uy * s} ${my - uy * s + ux * s} L${mx - ux * s + uy * s} ${my - uy * s - ux * s} L${mx + ux * s} ${my + uy * s} Z`,
      l: `M${mx + ux * s - uy * s} ${my + uy * s + ux * s} L${mx + ux * s + uy * s} ${my + uy * s - ux * s}`,
    };
  };
  const ds = [d(-2, 0, 0, -2), d(-2, 0, 0, 2), d(0, -2, 2, 0), d(0, 2, 2, 0)];
  return sym({
    lines: ['M-3 0 L-2 0 L0 -2 L2 0 L0 2 Z M2 0 L3 0 M0 -2 L0 -3 M0 2 L0 3', ...ds.map((x) => x.l)],
    fills: ds.map((x) => x.f),
    pins: [pin(0, 3, 0, 'R', { num: '+' }), pin(1, 0, -3, 'U', { num: '~' }), pin(2, 0, 3, 'D', { num: '~' }), pin(3, -3, 0, 'L', { num: '−' })],
    box: [-3, -3, 3, 3],
  });
}
function opto(kind, map) {
  // map: anot, katot, çıkış üst, çıkış alt (uç indeksleri)
  const lines = ['M-5 -2 L5 -2 L5 2 L-5 2 Z', 'M-6 -1 L-3 -1 L-3 1 L-6 1', 'M-3.8 0.4 L-2.2 0.4', arrowOut(-1.8, -0.3), arrowOut(-1.3, 0.3)];
  const fills = ['M-3.8 -0.4 L-2.2 -0.4 L-3 0.4 Z'];
  if (kind === 'triac') lines.push('M6 -1 L3 -1 L3 -0.7 M6 1 L3 1 L3 0.7', 'M2.2 -0.7 L3.8 -0.7 M2.2 0.7 L3.8 0.7'), fills.push('M2.2 -0.7 L3 -0.7 L2.6 0.7 Z', 'M3 0.7 L3.8 0.7 L3.4 -0.7 Z');
  else lines.push('M2 -1.2 L2 1.2', 'M2 -0.5 L3 -1 L6 -1', 'M2 0.5 L3 1 L6 1'), fills.push('M3 1 L2.4 1 L2.65 0.55 Z');
  return sym({
    lines,
    fills,
    pins: [pin(map[0], -6, -1, 'L', { num: String(map[0] + 1) }), pin(map[1], -6, 1, 'L', { num: String(map[1] + 1) }), pin(map[2], 6, -1, 'R', { num: String(map[2] + 1) }), pin(map[3], 6, 1, 'R', { num: String(map[3] + 1) })],
    box: [-6, -2, 6, 2],
  });
}

// ------------------------------------------------------------------ op-amp ve kapı birimleri

/** Çok birimli entegreler: her birim ayrı sembol (U1A, U1B …), besleme ayrı birim. Değerler uç indeksleri. */
const DUAL_OA = { units: [{ out: 0, inv: 1, non: 2 }, { out: 6, inv: 5, non: 4 }], pw: [7, 3] };
const QUAD_OA = { units: [{ out: 0, inv: 1, non: 2 }, { out: 6, inv: 5, non: 4 }, { out: 7, inv: 8, non: 9 }, { out: 13, inv: 12, non: 11 }], pw: [3, 10] };
export const OPAMPS = {
  lm358: DUAL_OA,
  tl072: DUAL_OA,
  mcp6002: DUAL_OA,
  lm393: { ...DUAL_OA, comp: true },
  lm324: QUAD_OA,
  tl074: QUAD_OA,
  lm339: { units: [{ out: 1, inv: 3, non: 4 }, { out: 0, inv: 5, non: 6 }, { out: 13, inv: 7, non: 8 }, { out: 12, inv: 9, non: 10 }], pw: [2, 11], comp: true },
  lm741: { units: [{ out: 5, inv: 1, non: 2, extra: [{ t: 0, x: -1, y: 3, d: 'D' }, { t: 4, x: 1, y: 3, d: 'D' }] }], pw: [6, 3], single: true },
};
const Q74 = [[[0, 1], 2], [[3, 4], 5], [[8, 9], 7], [[11, 12], 10]];
const Q02 = [[[1, 2], 0], [[4, 5], 3], [[7, 8], 9], [[10, 11], 12]];
const HEX = [[[0], 1], [[2], 3], [[4], 5], [[8], 7], [[10], 9], [[12], 11]];
const TRI3 = [[[0, 1, 12], 11], [[2, 3, 4], 5], [[8, 9, 10], 7]];
const Q40 = [[[0, 1], 2], [[4, 5], 3], [[7, 8], 9], [[11, 12], 10]];
export const GATES = {
  hc00: { fn: 'nand', u: Q74 },
  hc08: { fn: 'and', u: Q74 },
  hc32: { fn: 'or', u: Q74 },
  hc86: { fn: 'xor', u: Q74 },
  hc02: { fn: 'nor', u: Q02 },
  hc04: { fn: 'not', u: HEX },
  hc14: { fn: 'not', u: HEX, schmitt: true },
  cd4069: { fn: 'not', u: HEX },
  hc10: { fn: 'nand', u: TRI3 },
  hc11: { fn: 'and', u: TRI3 },
  hc27: { fn: 'nor', u: TRI3 },
  cd4001: { fn: 'nor', u: Q40 },
  cd4011: { fn: 'nand', u: Q40 },
  cd4070: { fn: 'xor', u: Q40 },
  cd4071: { fn: 'or', u: Q40 },
  cd4081: { fn: 'and', u: Q40 },
  cd4093: { fn: 'nand', u: Q40, schmitt: true },
};
const POWER_PINS_OF = (type) => (GATES[type] ? [13, 6] : OPAMPS[type]?.pw);

function opampUnit(u, o) {
  const pins = [pin(u.inv, -4, -1, 'L', { num: String(u.inv + 1) }), pin(u.non, -4, 1, 'L', { num: String(u.non + 1) }), pin(u.out, 4, 0, 'R', { num: String(u.out + 1) })];
  const lines = ['M-2.5 -2.5 L-2.5 2.5 L2.5 0 Z', 'M-4 -1 L-2.5 -1 M-4 1 L-2.5 1 M2.5 0 L4 0'];
  const box = [-4, -2.5, 4, 2.5];
  if (o.single) {
    // tek op-amp: besleme uçları sembolün üstünde/altında
    pins.push(pin(o.pw[0], 0, -3, 'U', { num: String(o.pw[0] + 1) }), pin(o.pw[1], 0, 3, 'D', { num: String(o.pw[1] + 1) }));
    lines.push('M0 -3 L0 -1.25 M0 3 L0 1.25');
    for (const e of u.extra || []) pins.push(pin(e.t, e.x, e.y, e.d, { num: String(e.t + 1), opt: true })), lines.push(`M${e.x} ${e.y} L${e.x} ${e.y > 0 ? 0.5 + Math.abs(e.x) * -0.5 + 1.25 : -1.25}`);
    box[1] = -3;
    box[3] = 3;
  }
  return sym({
    kind: 'opamp',
    lines,
    texts: [T(-2, -0.7, '−', 9, 'middle', 'pol'), T(-2, 1.35, '+', 9, 'middle', 'pol'), ...(o.comp ? [T(0.2, 0.3, '⊏', 6, 'middle', 'sym')] : [])],
    pins,
    box,
  });
}
function powerUnit(pw) {
  return sym({
    kind: 'pwr',
    lines: ['M-1.5 -2 L1.5 -2 L1.5 2 L-1.5 2 Z', 'M0 -4 L0 -2 M0 2 L0 4'],
    texts: [T(0, -0.9, 'V+', 7, 'middle', 'pname'), T(0, 1.4, 'V−', 7, 'middle', 'pname')],
    pins: [pin(pw[0], 0, -4, 'U', { num: String(pw[0] + 1) }), pin(pw[1], 0, 4, 'D', { num: String(pw[1] + 1) })],
    box: [-1.5, -4, 1.5, 4],
    body: [-1.5, -2, 1.5, 2],
  });
}
const GATE_IEC = { and: '&', nand: '&', or: '≥1', nor: '≥1', xor: '=1', not: '1' };
function gateUnit(g, ins, out, std) {
  const n = ins.length;
  const h = Math.max(2, n === 3 ? 3 : 2);
  const ys = n === 1 ? [0] : n === 2 ? [-1, 1] : [-2, 0, 2];
  const inv = g.fn === 'nand' || g.fn === 'nor' || g.fn === 'not';
  const lines = [];
  const circles = [];
  const texts = [];
  const right = 2;
  if (std === 'ansi') {
    if (g.fn === 'not') lines.push('M-1.6 -1.4 L-1.6 1.4 L1.4 0 Z');
    else if (g.fn === 'and' || g.fn === 'nand') lines.push(`M-2 ${-h} L0 ${-h} A${h} ${h} 0 0 1 0 ${h} L-2 ${h} Z`);
    else {
      lines.push(`M-2 ${-h} Q0 ${-h} 2 0 Q0 ${h} -2 ${h} Q-1 0 -2 ${-h} Z`);
      if (g.fn === 'xor') lines.push(`M-2.5 ${-h} Q-1.5 0 -2.5 ${h}`);
    }
    for (const y of ys) lines.push(`M-4 ${y} L${g.fn === 'not' ? -1.6 : -1.6} ${y}`);
  } else {
    lines.push(`M-2 ${-h} L2 ${-h} L2 ${h} L-2 ${h} Z`);
    for (const y of ys) lines.push(`M-4 ${y} L-2 ${y}`);
    texts.push(T(0, -h + 1.1, GATE_IEC[g.fn], 8, 'middle', 'sym'));
  }
  if (g.schmitt) lines.push('M-0.9 0.9 L0.2 0.9 M-0.4 0.9 L-0.2 -0.1 L0.9 -0.1 M0.3 -0.1 L0.1 0.9');
  if (inv) circles.push([right + 0.35, 0, 0.35]), lines.push(`M${right + 0.7} 0 L4 0`);
  else lines.push(`M${right} 0 L4 0`);
  return sym({
    kind: 'gate',
    lines,
    circles,
    texts,
    pins: [...ins.map((t, i) => pin(t, -4, ys[i], 'L', { num: String(t + 1) })), pin(out, 4, 0, 'R', { num: String(out + 1) })],
    box: [-4, -h, 4, h],
  });
}

// ------------------------------------------------------------------ genel kutu (entegre, modül, kart)
const RX_TOP = /^(VCC\S*|VDD|V\+|VS|\+VS|VCC\+|5V|\+5V|3V3|3\.3V|VBUS|VIN\+?|VM|B\+|\+|\+12V|12V|VBAT|IN\+|IP\+)(\s|$)/i;
const RX_BOT = /^(GND\S*|VSS|VEE|V−|V-|VCC−|−|B−|IN−|IP−|COM \(−\)|SUB)(\s|$)/i;
const RX_OUT = /^(\d?Y\d?|Q\S*|OUT\S*|VOUT\S*|VO|Vout|\d+C|[AB]O\d|DO|AO|D0|A0OUT|TX\S*|ECHO|SO|MISO|DQ|INT|IRQ|ALRT|STATE|CO|NO|NC|COM|DRDY|SQW|32K|SİNYAL|SIG|S|OUT[+−]|X|Y|Z|[a-g]|dp|D\d|DIS\d?|SH\S*)$/;

/** Güç ağına giden uç mu (üst/alt kenar) */
export const isTopPin = (n) => RX_TOP.test(n);
export const isBottomPin = (n) => RX_BOT.test(n);

function boxSymbol(def, comp, terms, o) {
  const numbered = NUMBERED.has(def.category);
  const pins = terms.map((p, t) => ({ t, name: shortName(p.tag || p.name) }));
  const show = pins.filter((p) => !o.hide?.has(p.t));
  const top = [];
  const bot = [];
  const left = [];
  const right = [];
  const board = !!def.board;
  for (const p of show) {
    const nm = p.name;
    if (isBottomPin(nm)) bot.push(p);
    else if (isTopPin(nm)) top.push(p);
    else if (board || RX_OUT.test(nm)) right.push(p); // kart: tüm sinyal uçları sağda, çevre birimleri sağa dizilir
    else left.push(p);
  }
  // kart uçları: karşı parçadaki sıraya göre dizilir (kesişen kablo olmasın)
  if (o.rank) for (const arr of [left, right]) arr.sort((a, b) => o.rank(a.t) - o.rank(b.t));
  // denge: bir taraf boşsa uzun tarafı ikiye böl
  const keep = board || def.category === 'Modüller';
  if (!keep && !right.length && left.length > 3) right.push(...left.splice(Math.ceil(left.length / 2)));
  if (!keep && !left.length && right.length > 3) left.push(...right.splice(0, Math.floor(right.length / 2)));
  const cw = 0.5; // 8 px yazının ızgara biriminde yaklaşık karakter genişliği
  const lw = Math.max(0, ...left.map((p) => p.name.length)) * cw;
  const rw = Math.max(0, ...right.map((p) => p.name.length)) * cw;
  const tw = Math.max(top.length, bot.length) * 2;
  const title = shortTitle(def);
  let w = Math.max(6, Math.ceil(lw + rw + 2), tw + 2);
  if (w % 2) w++;
  const rows = Math.max(left.length, right.length, 1);
  let h = rows + 1 + (top.length ? 1 : 0) + (bot.length ? 1 : 0);
  if (h % 2) h++;
  h = Math.max(h, 4);
  const x0 = -w / 2;
  const y0 = -h / 2;
  const out = [];
  const L = 2; // uç boyu
  const y1 = y0 + (top.length ? 2 : 1);
  left.forEach((p, i) => out.push(pin(p.t, x0 - L, y1 + i, 'L', { name: p.name, num: numbered ? String(p.t + 1) : '' })));
  right.forEach((p, i) => out.push(pin(p.t, -x0 + L, y1 + i, 'R', { name: p.name, num: numbered ? String(p.t + 1) : '' })));
  const span = (arr) => arr.map((_, i) => Math.round(-(arr.length - 1) + i * 2));
  span(top).forEach((x, i) => out.push(pin(top[i].t, x, y0 - L, 'U', { name: top[i].name, num: numbered ? String(top[i].t + 1) : '' })));
  span(bot).forEach((x, i) => out.push(pin(bot[i].t, x, -y0 + L, 'D', { name: bot[i].name, num: numbered ? String(bot[i].t + 1) : '' })));
  const lines = [`M${x0} ${y0} L${-x0} ${y0} L${-x0} ${-y0} L${x0} ${-y0} Z`];
  for (const p of out) {
    const [dx, dy] = DIRV[p.d];
    lines.push(`M${p.x} ${p.y} L${p.x - dx * L} ${p.y - dy * L}`);
  }
  const texts = out.map((p) => {
    const [dx, dy] = DIRV[p.d];
    const ix = p.x - dx * (L + 0.4);
    const iy = p.y - dy * (L + 0.4);
    if (p.d === 'L') return T(ix, iy + 0.3, p.name, 7, 'start', 'pname');
    if (p.d === 'R') return T(ix, iy + 0.3, p.name, 7, 'end', 'pname');
    return T(ix, p.d === 'U' ? iy + 0.9 : iy - 0.3, p.name, 7, 'middle', 'pname');
  });
  return sym({ title, kind: board ? 'board' : 'box', lines, texts, pins: out, box: [x0 - (left.length ? L : 0), y0 - (top.length ? L : 0), -x0 + (right.length ? L : 0), -y0 + (bot.length ? L : 0)], body: [x0, y0, -x0, -y0], wideTitle: true });
}
const DIRV = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] };
const shortName = (n) =>
  String(n)
    .replace(/\s*\((kollektör|baz|emiter|\+|−|5 V|motor)\)/gi, '')
    .replace(/^GİRİŞ$/, 'VI')
    .replace(/^ÇIKIŞ$/, 'VO')
    .replace(/^Bobin/, 'L');
const CODE = /^[A-Z0-9][A-Z0-9-]*\d[A-Z0-9-]*$/;
/** Sembol başlığı: parantezdeki parça kodu (LM317, 74HC595), yoksa addaki kod (7805), yoksa kısa ad */
export const shortTitle = (def) => {
  const par = /\(([^)]*)\)/.exec(def.name)?.[1]?.split(/[,+]/)[0].trim();
  if (par && CODE.test(par)) return par;
  const inName = /\b([A-Z]{0,4}\d{3,}[A-Z0-9]*)\b/.exec(def.name.replace(/\(.*?\)/g, ''))?.[1];
  if (inName) return inName;
  return def.name.replace(/\s*\(.*?\)/g, '').replace(/ modülü$/i, '').slice(0, 22);
};

// regülatör: giriş solda, çıkış sağda, GND/ADJ altta
function regulator(def, terms) {
  const ix = (re) => terms.findIndex((p) => re.test(p.name));
  const iIn = ix(/^(GİRİŞ|IN)$/);
  const iOut = ix(/^(ÇIKIŞ|OUT)$/);
  const iG = ix(/^(GND|ADJ)$/);
  const gName = terms[iG]?.name || 'GND';
  return sym({
    kind: 'box',
    lines: ['M-3 -1.5 L3 -1.5 L3 1.5 L-3 1.5 Z', 'M-5 0 L-3 0 M3 0 L5 0 M0 1.5 L0 3'],
    texts: [T(-2.6, 0.3, 'VI', 7, 'start', 'pname'), T(2.6, 0.3, 'VO', 7, 'end', 'pname'), T(0, 1.1, gName, 7, 'middle', 'pname')],
    title: shortTitle(def),
    pins: [pin(iIn, -5, 0, 'L', { num: String(iIn + 1) }), pin(iOut, 5, 0, 'R', { num: String(iOut + 1) }), pin(iG, 0, 3, 'D', { num: String(iG + 1) })],
    box: [-5, -1.5, 5, 3],
    body: [-3, -1.5, 3, 1.5],
  });
}

// ------------------------------------------------------------------ güç sembolleri (tek uçlu)
/** Toprak: uç (0,0), sembol aşağıda. */
export function groundSymbol(std = 'iec', chassis = false, k = 1) {
  return scaleSym(
    sym({
      kind: 'power',
      lines: chassis ? ['M0 0 L0 1 M-1 1 L1 1 M-1 1 L-1.5 1.8 M0 1 L-0.5 1.8 M1 1 L0.5 1.8'] : std === 'ansi' ? ['M0 0 L0 1 M-1.1 1 L1.1 1 M-0.7 1.45 L0.7 1.45 M-0.3 1.9 L0.3 1.9'] : ['M0 0 L0 1 M-1.1 1 L1.1 1'],
      fills: chassis || std === 'ansi' ? [] : ['M-1.1 1 L1.1 1 L1.1 1.35 L-1.1 1.35 Z'],
      pins: [pin(0, 0, 0, 'U')],
      box: [-1.2, 0, 1.2, 2],
    }),
    k,
  );
}
/** Besleme bayrağı: uç (0,0), çubuk yukarıda, ağ adı çubuğun üstünde. */
export function supplySymbol(negative = false, k = 1) {
  return scaleSym(
    sym({
      kind: 'power',
      lines: negative ? ['M0 0 L0 -1 M-0.9 -1 L0 -1.9 L0.9 -1 Z'] : ['M0 0 L0 -1.2 M-1 -1.2 L1 -1.2'],
      pins: [pin(0, 0, 0, 'D')],
      box: [-1, -2, 1, 0],
    }),
    k,
  );
}
/** Sığ ızgarada (1 birim aralıklı uçlar) yatık bayrak için ölçekli sembol */
function scaleSym(s, k) {
  if (k === 1) return s;
  const sc = (d) => d.replace(/-?\d+(\.\d+)?/g, (v) => String(Math.round(+v * k * 1000) / 1000));
  return { ...s, lines: s.lines.map(sc), fills: s.fills.map(sc), box: s.box.map((v) => v * k) };
}

// ------------------------------------------------------------------ tür → sembol
const TWO = {
  resistor: resistor,
  shunt: resistor,
  flex: variable,
  fsr: variable,
  ldr: ldr,
  ntc: (s) => thermistor(s, '−'),
  ptc: (s) => thermistor(s, '+'),
  fuse: fuse,
  polyfuse: polyfuse,
  ferrite: ferrite,
  capacitor: capacitor,
  filmcap: capacitor,
  electrolytic: polarCap,
  tantalum: polarCap,
  supercap: polarCap,
  inductor: inductor,
  crystal: crystal,
  diode: () => diode(),
  schottky: () => diode('M1.15 -0.65 L1.15 -0.9 L0.8 -0.9 L0.8 0.9 L0.45 0.9 L0.45 0.65'),
  zener: () => diode('M0.5 -1.1 L0.8 -0.9 L0.8 0.9 L1.1 1.1'),
  tvs: () => bidiode(true),
  diac: () => bidiode(true),
  led: () => led(),
  irled: () => led([]),
  flashled: () => led(['M-1.6 1.2 L-1.1 0.7 L-1.3 1.3 L-0.8 0.8']),
  photodiode: () => diode(undefined, [arrowIn(0.1, -1.1), arrowIn(1, -1.1)], { box: [-3, -2.1, 3, 1] }),
  bicolorled: bicolor,
  mov: (s) => two([resBody(s), 'M-1.8 1.1 L-1.2 1.1 L1.2 -1.1 L1.8 -1.1'], { box: [-3, -1.3, 3, 1.3] }),
  battery: () => battery(1),
  lipo: () => battery(1),
  lipo4s: () => battery(2),
  barreljack: connector2,
  usbc: connector2,
  term2: connector2,
  solar: solar,
  dcsupply: dcSource,
  acsource: acSource,
  funcgen: squareSrc,
  ammeter: () => meter('A'),
  voltmeter: () => meter('V'),
  logicprobe: () => meter('L'),
  lamp: lamp,
  motor: () => motor(),
  ttmotor: () => motor(),
  pump: () => motor('P'),
  fan: () => motor('M'),
  vibmotor: () => motor('M≈'),
  switch: switchS,
  rocker: switchS,
  tilt: switchS,
  reed: reed,
  button: button,
  bigbutton: button,
  keyswitch: button,
  buzzer: buzzer,
  piezo: piezo,
  speaker: speaker,
  solenoid: coil,
  electromagnet: coil,
  peltier: () => boxed('TEC'),
};
const FLIP_TWO = new Set(['ldr', 'photodiode', 'led', 'irled', 'flashled', 'bicolorled', 'solar']);

/**
 * Bir parçanın şema sembolleri (çok birimli entegrelerde birden fazla).
 * @returns {{unit: string, sym}[]}
 */
export function symbolsFor(comp, terms, std = 'iec', connected = () => true, rank = null) {
  const def = getPart(comp.type);
  const type = comp.type;
  const names = terms.map((p) => p.name);
  if (TWO[type] && terms.length === 2) return [{ unit: '', sym: TWO[type](std) }];
  if (GATES[type]) {
    const g = GATES[type];
    const units = g.u.map(([ins, out], i) => ({ unit: 'ABCDEF'[i], ins, out })).filter((u) => [...u.ins, u.out].some(connected));
    const list = (units.length ? units : [{ unit: 'A', ins: g.u[0][0], out: g.u[0][1] }]).map((u) => ({ unit: u.unit, sym: gateUnit(g, u.ins, u.out, std) }));
    const pwU = String.fromCharCode(65 + g.u.length);
    list.push({ unit: pwU, sym: powerUnit(POWER_PINS_OF(type)), power: true });
    return list;
  }
  if (OPAMPS[type]) {
    const o = OPAMPS[type];
    const units = o.units.map((u, i) => ({ ...u, unit: 'ABCD'[i] })).filter((u) => o.single || [u.out, u.inv, u.non].some(connected));
    const list = (units.length ? units : [{ ...o.units[0], unit: 'A' }]).map((u) => ({ unit: o.single ? '' : u.unit, sym: opampUnit(u, o) }));
    if (!o.single) list.push({ unit: 'ABCDE'[o.units.length], sym: powerUnit(o.pw), power: true });
    return list;
  }
  switch (type) {
    case 'potentiometer':
    case 'slidepot':
      return [{ unit: '', sym: pot(std, type === 'slidepot') }];
    case 'trimpot':
      return [{ unit: '', sym: trimpot(std) }];
    case 'npn':
    case 'pnp':
      return [{ unit: '', sym: bjt(type, names.map((n) => n[0])) }];
    case 'tip120':
      return [{ unit: '', sym: darlington(names.map((n) => n[0])) }];
    case 'nmos':
    case 'pmos':
      return [{ unit: '', sym: mosfet(type, names.map((n) => n[0])) }];
    case 'jfet':
      return [{ unit: '', sym: jfet(names) }];
    case 'phototr':
      return [{ unit: '', sym: phototr() }];
    case 'scr':
      return [{ unit: '', sym: scr(names) }];
    case 'triac':
      return [{ unit: '', sym: triac(names) }];
    case 'tl431':
      return [{ unit: '', sym: tl431(names) }];
    case 'spdt':
    case 'toggle':
      return [{ unit: '', sym: spdt([1, 0, 2]) }];
    case 'microswitch':
      return [{ unit: '', sym: spdt([0, 1, 2]) }];
    case 'relay':
      return [{ unit: '', sym: relay(names) }];
    case 'transformer':
      return [{ unit: '', sym: transformer() }];
    case 'bridge':
      return [{ unit: '', sym: bridge() }];
    case 'pc817':
      return [{ unit: '', sym: opto('bjt', [0, 1, 3, 2]) }];
    case 'slotopto':
      return [{ unit: '', sym: opto('bjt', [0, 1, 2, 3]) }];
    case 'moc3021':
      return [{ unit: '', sym: opto('triac', [0, 1, 5, 3]), hide: [2, 4] }];
    default:
  }
  if (def.category === 'Entegre' && terms.length === 3 && names.some((n) => /^(GİRİŞ|IN)$/.test(n))) return [{ unit: '', sym: regulator(def, terms) }];
  // kartlarda yalnız bağlı uçlar
  const hide = new Set();
  if (def.board) terms.forEach((_, t) => !connected(t) && hide.add(t));
  return [{ unit: '', sym: boxSymbol(def, comp, terms, { hide, rank: def.board ? rank : null }) }];
}

/** İki uçlu sembolün ışık okları gibi yönlü süsleri var mı (180° döndürme yerine yansıtma tercih edilir) */
export const hasDecoration = (type) => FLIP_TWO.has(type);

/** Dikey dönmüş sembolde bile okunur kalması gereken yazı sınıfları */
export const DIR = DIRV;
