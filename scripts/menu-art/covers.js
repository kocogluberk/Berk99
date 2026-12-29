// Kapaklar: 32 ders/soru seviyesi, 17 El Kitabı bölümü, 8 araç. Anahtarlar LEVELS.n, CHAPTERS.id ve araç adlarıdır.
import { THREE, P, C, G, at, rb, bx, cy, cz, cx, sp, tube, rod, scr, pr, txt, lit, puff, norm } from './kit.js';
import { bulb, phone, solarPanel, DEVICES } from './devices.js';
import * as Q from './props.js';
import { MATERIALS } from './materials.js';
import { buildRobot } from '../../src/ui/robot-world.js';
import { buildDroneModel } from '../../src/ui/drone-scene.js';
import { PRESETS } from '../../src/drone/catalog.js';

const { part, row, scope, plate, laptop, graph, sin, COL } = Q;
const PI = Math.PI;
const H = PI / 2;
const exp = (u) => 0.95 * (1 - Math.exp(-u * 5));
const step2 = (z, w) => (u) => 0.62 * (1 - Math.exp(-z * w * u) * (Math.cos(w * Math.sqrt(1 - z * z) * u) + (z / Math.sqrt(1 - z * z)) * Math.sin(w * Math.sqrt(1 - z * z) * u)));
const sq = (n, a = 0.38) => (u) => 0.5 + (Math.sin(2 * PI * n * u) >= 0 ? a : -a);
const pwm = (n, d, a, b) => (u) => ((u * n) % 1 < d ? a : b);
const up = { rx: H };
/** Bacaklı entegre/parçayı öne yatık göstermek için hafif çevir */
const lay = (o, x) => {
  o.rotation.x = x;
  return G(o);
};
const drone = () => {
  const sel = Object.values(PRESETS)[0];
  const d = buildDroneModel(structuredClone(sel.sel ?? sel));
  return d.group;
};
const robot = () => buildRobot({ lines: 3, sonars: 1 }).g;
const led = (color, i = 0.02) => part('led', { color }, { I: i, bright: 1, brightness: 1, P: 0.04, V: 2 });

export const LEVELS = {
  1: () => ({ o: row([[part('battery'), 9, { ry: 0.3 }], [bulb(), 11.5, { z: -1 }], [part('switch'), 7, { ry: -0.35, z: 2 }]], 1.4), dir: [0.12, 0.4, 1] }),
  2: () => ({ o: row([[Q.multimeter('4.70', 'kΩ'), 13, { ry: 0.25 }], [G(at(lay(part('resistor', { resistance: 4700 }), 0), 0, 0, 0)), 9, { ry: -0.35, z: 2.4, gap: 0.8 }]], 1), dir: [0.12, 0.62, 1] }),
  3: () => ({ o: row([[part('electrolytic'), 9, { z: -1 }], [part('capacitor'), 6, { z: 2.6, gap: -0.6 }], [part('inductor'), 6.4, { z: -1 }], [part('relay'), 6, { z: 1.6, ry: -0.3 }], [led('red'), 7.4, { z: -1.4 }]], 0.7), dir: [0.16, 0.42, 1] }),
  4: () => ({ o: row([[part('nmos'), 9, { ry: 0.3 }], [part('ne555'), 7.4, { z: 2.4, ry: -0.35 }], [part('npn'), 7, { z: -1, ry: -0.2 }], [led('green'), 7.6, { z: 1 }]], 0.8), dir: [0.14, 0.5, 1] }),
  5: () => ({ o: row([[scope(graph([[sin(2), COL.a], [sin(2, 0.26, -0.9), COL.b]], { axis: false })), 17, { ry: 0.16 }], [part('transformer'), 8, { ry: -0.4, z: 4 }]], 0.6), dir: [0.1, 0.3, 1] }),
  6: () => ({ o: row([[part('uno'), 15, { ry: 0.35 }], [part('sevenseg', { color: 'red' }, { segs: { a: 0.01, b: 0.01, c: 0.01, d: 0.01, e: 0.01, f: 0.01, g: 0.01 } }), 7.6, { ry: -0.3, z: 2, rx: 0.5 }]], 0.2), dir: [0.05, 0.85, 1] }),
  7: () => ({ o: row([[laptop(Q.codeScreen), 17, { ry: 0.18 }], [part('uno'), 9.6, { ry: -0.35, z: 6, gap: -1 }]], 0), dir: [0.1, 0.42, 1] }),
  8: () => ({ o: row([[part('hcsr04'), 9, { ry: PI + 0.25 }], [part('dht11'), 6.6, { z: 2.6, ry: -0.1 }], [part('pir'), 7.4, { z: -0.6, ry: -0.35 }]], 0.8), dir: [0.12, 0.42, 1] }),
  9: () => ({ o: row([[Q.router(), 11, { z: -3, ry: 0.2 }], [part('esp32'), 9.4, { z: 3, ry: 0.4, gap: -1.6 }], [phone((x, w, h) => {
    x.fillStyle = '#0d1536';
    x.fillRect(0, 0, w, h);
    ['#52d6ff', '#ffd34d', '#6fe39a'].forEach((c, i) => {
      x.fillStyle = 'rgba(255,255,255,.1)';
      x.beginPath();
      x.roundRect(0.6, 2 + i * 3.6, w - 1.2, 3, 0.5);
      x.fill();
      x.fillStyle = c;
      x.beginPath();
      x.arc(1.8, 3.5 + i * 3.6, 0.7, 0, 7);
      x.fill();
      x.fillRect(3, 3.2 + i * 3.6, 2.6 - i * 0.4, 0.5);
    });
  }), 11, { z: 1, ry: -0.35, axis: 'y', gap: -0.6 }]], 0.6), dir: [0.08, 0.42, 1] }),
  10: () => ({ o: row([[part('lipo4s'), 11, { ry: 0.35 }], [Q.heatsinkFet(), 8.6, { z: -1, ry: 0.1 }], [part('lm2596'), 9, { z: 4, ry: -0.35, gap: -1.2 }]], 0.5), dir: [0.12, 0.6, 1] }),
  11: () => ({ o: row([[Q.notebook(), 17, { ry: 0.22 }], [part('pcbkit'), 9, { z: 3, ry: -0.3 }], [Q.pencil(), 11, { ry: 0.9, z: 5, gap: -7 }]], 0.6), dir: [0.05, 0.8, 1] }),
  12: () => ({ o: row([[part('lcd', {}, { rows: ['  Arcyra', '24.5 C   %48'], bl: true }), 13, { ry: 0.25, rx: 0.5 }], [part('servo'), 7.6, { ry: -0.3, z: 3 }]], 0.8), dir: [0.08, 0.6, 1] }),
  13: () => ({ o: Q.solderIron(), dir: [0.12, 0.42, 1] }),
  20: () => ({ o: robot(), dir: [0.75, 0.55, 1] }),
  21: () => ({ o: drone(), dir: [0.55, 0.6, 1] }),
  14: () => ({ o: row([[Q.notebook(), 17, { ry: 0.25 }], [Q.calculator(), 8.4, { rx: -H, ry: -0.3, z: 2 }], [Q.pencil(C.red), 11, { ry: 1, z: 6, gap: -9 }]], 0.8), dir: [0.05, 0.85, 1] }),
  15: () => ({ o: row([[scope(graph([[exp, COL.a], [(u) => 0.95 * Math.exp(-u * 5), COL.b]], { axis: false })), 17, { ry: 0.16 }], [part('electrolytic', { capacitance: 1000e-6 }), 9, { z: 4 }]], 1), dir: [0.1, 0.3, 1] }),
  16: () => ({ o: row([[plate(graph([[sin(1.5, 0.34, 0, 0.4), COL.a], [sin(1.5, 0.24, -1, 0.4), COL.b]], { label: 'v(t)  i(t)' }), 24, 15), 17, { ry: 0.2 }], [part('transformer'), 9, { z: 3.4, ry: -0.35 }]], 0.8), dir: [0.12, 0.36, 1] }),
  17: () => ({ o: row([[part('q2n3055'), 9, { ry: 0.3 }], [part('diode'), 8.6, { z: 3.4, ry: 0.5, gap: -1 }], [part('tip120'), 8.6, { z: -1 }], [part('bridge'), 7, { z: 1.6, ry: -0.3 }]], 0.7), dir: [0.14, 0.5, 1] }),
  18: () => ({ o: row([[scope(graph([[sin(2, 0.14), COL.b], [sin(2, 0.42, PI), COL.a]], { axis: false })), 17, { ry: 0.16 }], [part('lm358'), 8.4, { z: 4.6, ry: -0.35 }]], 0.4), dir: [0.1, 0.36, 1] }),
  19: () => ({ o: row([[part('hc595'), 11, { ry: 0.3 }], [part('igbt'), 9.4, { z: -1.4 }], [part('matrix1088', {}, null), 9, { z: 1.6, ry: -0.3 }]], 0.7), dir: [0.12, 0.6, 1] }),
  22: () => ({ o: row([[part('breadboard'), 16, { ry: 0.3 }], [Q.multimeter('5.02', 'V'), 13, { ry: -0.15, z: 1 }]], 0.4), dir: [0.05, 0.85, 1] }),
  23: () => ({ o: row([[plate(graph([[(u) => 0.5 + 0.3 * Math.sin(2 * PI * 2 * u) + 0.12 * Math.sin(2 * PI * 6 * u) + 0.06 * Math.sin(2 * PI * 10 * u), COL.a]], { axis: false }), 20, 13), 13, { ry: 0.3 }], [plate((x, w, h) => {
    graph([], {})(x, w, h);
    [[0.14, 0.82], [0.32, 0.36], [0.5, 0.22], [0.68, 0.13], [0.86, 0.08]].forEach(([u, v], i) => {
      x.fillStyle = [COL.b, COL.c, COL.d, COL.a, '#b89bff'][i];
      x.fillRect(w * u - w * 0.025, h * (0.92 - v * 0.84), w * 0.05, h * v * 0.84);
    });
  }, 20, 13), 13, { ry: -0.3 }]], 0.6), dir: [0, 0.34, 1] }),
  24: () => ({ o: Q.emWave(), dir: [0.55, 0.5, 1], ground: false }),
  25: () => ({ o: Q.motor(), dir: [0.6, 0.42, 1] }),
  26: () => ({ o: row([[plate(graph([[pwm(7, 0.45, 0.85, 0.12), COL.a], [(u) => 0.4 + 0.12 * Math.abs((((u * 7) % 1) < 0.45 ? ((u * 7) % 1) / 0.45 : (1 - ((u * 7) % 1)) / 0.55) * 2 - 0) - 0.06, COL.b]], { axis: false }), 20, 13), 14, { ry: 0.25 }], [Q.heatsinkFet(), 8, { ry: -0.2, z: 1.6 }], [part('toroid'), 6, { z: 5, gap: -2.4, ry: 0.3 }]], 0.6), dir: [0.1, 0.42, 1] }),
  27: () => ({ o: row([[plate(graph([[() => 0.62, 'rgba(255,111,145,.9)'], [step2(0.28, 22), COL.d]], {}), 24, 15), 17, { ry: 0.22 }], [part('n20enc'), 8, { z: 4, ry: -0.5 }]], 0.8), dir: [0.12, 0.36, 1] }),
  28: () => ({ o: row([[part('hc00'), 9, { ry: 0.35 }], [part('hc161'), 10, { ry: 0.35, z: 2.4, gap: -1.6 }], [plate(graph([[(u) => 0.78 + sq(4, 0.1)(u) - 0.5, COL.a], [(u) => 0.46 + sq(2, 0.1)(u) - 0.5, COL.b], [(u) => 0.14 + sq(1, 0.1)(u) - 0.5, COL.d]].map(([f, c]) => [(u) => f(Math.min(0.9999, u + 1e-4)), c]), { axis: false }), 20, 13), 13, { ry: -0.25, z: -4, gap: -2 }]], 0.6), dir: [0.05, 0.5, 1] }),
  29: () => ({ o: row([[plate(graph([[(u) => 0.12 + 0.72 / Math.sqrt(1 + ((u - 0.5) * 11) ** 2), COL.a], [(u) => 0.12 + 0.42 / Math.sqrt(1 + ((u - 0.5) * 5) ** 2), COL.c]], { label: '|H(jω)|' }), 24, 15), 17, { ry: 0.2 }], [part('inductor'), 6.4, { z: 3, ry: -0.3 }], [part('filmcap'), 5.4, { z: 5, gap: -2 }]], 0.8), dir: [0.12, 0.38, 1] }),
  30: () => ({ o: laptop((x, w, h) => {
    graph([[(u) => 0.12 + 0.75 * u ** 1.6, COL.b]], {})(x, w, h);
    x.fillStyle = COL.a;
    for (let i = 0; i <= 12; i++) {
      x.beginPath();
      x.arc(w * (0.06 + (i / 12) * 0.88), h * (0.92 - 0.84 * (0.12 + 0.75 * (i / 12) ** 1.6 + Math.sin(i * 2.3) * 0.05)), h * 0.02, 0, 7);
      x.fill();
    }
    x.fillStyle = COL.ink;
    x.font = `italic 700 ${h * 0.1}px Georgia, DejaVu Serif`;
    x.fillText('xₙ₊₁ = xₙ − f / f ′', w * 0.12, h * 0.17);
  }), dir: [0.32, 0.4, 1] }),
  31: () => ({ o: row([[part('pico'), 12, { ry: 0.4 }], [part('nano'), 11, { ry: 0.4, z: 3, gap: -5 }], [part('oled', {}, null), 6.6, { ry: -0.3, z: 0, rx: 0.4 }]], 0.6), dir: [0.05, 0.75, 1] }),
  32: () => ({ o: row([[Q.dish(), 14, { ry: 0.5 }], [plate(graph([[(u) => 0.5 + 0.42 * (0.55 + 0.45 * Math.sin(2 * PI * 1.5 * u)) * Math.sin(2 * PI * 22 * u), COL.b], [(u) => 0.5 + 0.42 * (0.55 + 0.45 * Math.sin(2 * PI * 1.5 * u)), COL.a]], { axis: false, lw: 0.016 }), 20, 13), 14, { ry: -0.22, z: 1 }]], 0.4), dir: [0.02, 0.32, 1] }),
};

const threePhase = graph([[sin(1.5, 0.35, 0, 0.4), '#d08a4e'], [sin(1.5, 0.35, -2.094, 0.4), '#c3cce0'], [sin(1.5, 0.35, 2.094, 0.4), '#8f9bff']], { label: 'L1  L2  L3' });
export const HANDBOOK = {
  guvenlik: () => ({ o: row([[Q.hardhat(), 12, { ry: 0.35 }], [Q.padlock(), 8, { z: 3.4, ry: -0.1 }], [at(Q.tag(), 0, 0, 0, -0.1), 9.6, { z: 0, ry: -0.3 }]], 0.6), dir: [0.12, 0.42, 1] }),
  aletler: () => ({ o: G(at(norm(Q.pliers(), 15), -3, 0, 4, 0, 0.35), at(norm(Q.screwdriver(C.orange), 15), -2.4, 0, -1.4, 0, 0.35), at(norm(Q.screwdriver(C.blue, 'ph'), 13), -4, 0, -5.4, 0, 0.35), at(norm(Q.multimeter(), 15), 11.4, 0, -0.6, 0, -0.18)), dir: [0.05, 0.95, 1] }),
  temel: () => ({ o: row([[plate(threePhase, 24, 15), 17, { ry: 0.22 }], [part('panelvolt', {}, { V: 230, on: true }), 8, { z: 3.4, ry: -0.35 }]], 0.8), dir: [0.12, 0.34, 1] }),
  kablolar: () => ({ o: G(at(Q.cable([0x7a4a26, 0x2f6fdc, Q.PEN]), 0, 1.7, 0, 0, 0.35), at(Q.cable([0x7a4a26, 0x23262e, 0x9aa0a8, 0x2f6fdc, Q.PEN], { sheath: C.black, r: 2.3 }), 1, 2.3, 7.4, 0, 0.35), at(Q.cable([0xe8862e], { sheath: P(0xe8862e, 0.5), r: 1, fan: 0 }), -2, 1, -5.6, 0, 0.35)), dir: [0.2, 0.6, 1] }),
  koruma: () => ({ o: row([[Q.mcbRow([[1, 'B16', 0x2b2e36], [1, 'C16', 0x2b2e36], [1, 'C25', 0x2b2e36], [4, 'KAKR 30 mA', 0x2f64d6, 'rcd'], [2, 'C40', 0xd2342c]]), 17, { ry: 0.28 }], [part('fuse'), 5.4, { z: 6, ry: -0.3, gap: -1 }]], 0.3), dir: [0.12, 0.34, 1] }),
  topraklama: () => ({ o: Q.groundRod(), dir: [0.15, 0.3, 1], ground: false }),
  konut: () => ({ o: Q.house(), dir: [0.55, 0.42, 1], ground: false }),
  baglantilar: () => ({ o: row([[Q.switchPlate(), 9, { ry: 0.3 }], [Q.socketPlate(), 9, { ry: 0.05, z: 1 }], [bulb(), 11, { z: -1 }]], 1), dir: [0.1, 0.22, 1] }),
  uygulama: () => ({ o: row([[MATERIALS['toprakli-priz']().o, 17, { ry: 0.12 }], [at(Q.screwdriver(C.red), 0, 0.8, 0, 0, 0.5), 13, { z: 6, gap: -7 }]], 0.4), dir: [0.08, 0.4, 1] }),
  cihazlar: () => ({ o: G(at(norm(DEVICES.klima().o, 17), 4, 7.6, -4), at(norm(DEVICES['camasir-makinesi']().o, 12.5), -8.6, 0, 0, 0, 0.3), at(norm(DEVICES['induksiyon-ocak']().o, 14), 5, 0, 3.4, 0, -0.22)), dir: [0.1, 0.36, 1] }),
  otomasyon: () => ({ o: row([[MATERIALS.plc().o, 18, { ry: 0.2 }], [MATERIALS['buton-kutusu']().o, 9.5, { z: 4, ry: -0.3 }]], 0.2), dir: [0.12, 0.3, 1] }),
  sanayi: () => ({ o: row([[MATERIALS['asenkron-motor']().o, 15, { ry: 0.1 }], [MATERIALS.mccb().o, 9.5, { z: 3, ry: -0.2 }], [MATERIALS['frekans-konvertoru']().o, 11, { z: 1, ry: -0.3 }]], 0.3), dir: [0.12, 0.34, 1] }),
  pano: () => ({ o: Q.panel(), dir: [0.3, 0.16, 1] }),
  ucfaz: () => ({ o: row([[Q.motor(), 16, { ry: 0.3 }], [part('contactor'), 8.4, { z: 3.6, ry: -0.3 }]], 0.2), dir: [0.12, 0.4, 1] }),
  aydinlatma: () => ({ o: row([[Q.spotlights(), 17, { y: 0 }], [bulb(), 9, { z: 4 }]], 0.2), dir: [0.2, -0.06, 1], ground: false }),
  test: () => ({ o: row([[Q.multimeter('0.52', 'MΩ'), 14, { ry: 0.3 }], [at(Q.clipboard(Q.checklist), 0, 0, 0, -0.35), 13, { ry: -0.25, z: -1 }]], 0.8), dir: [0.05, 0.6, 1] }),
  ariza: () => {
    const c = Q.cable([0x7a4a26, 0x2f6fdc, Q.PEN], { l: 20 });
    const burn = G(at(cx(1.76, 4, P(0x1b1512, 0.95)), 0, 0, 0), at(sp(0.9, lit(0xff6a1c, 1.2)), 0.6, 1.4, 0.9), at(puff(7, '#ff9a4a', 0.5), 0.6, 1.6, 2), at(puff(6, '#aab2c6', 0.45), -0.6, 5.2, 0), at(puff(7, '#aab2c6', 0.35), 0.4, 8.6, 0));
    return { o: G(at(G(c, burn), 0, 1.7, 0, 0, 0.2), at(Q.magnifier(), 1.4, 6.4, 7, -0.3, 0.1)), dir: [0.12, 0.35, 1] };
  },
  ozel: () => ({ o: row([[at(solarPanel(19, 12, 6, 4), 0, 0, 0, -0.55), 15, { ry: 0.3 }], [Q.wallbox(), 13, { ry: -0.25, z: 2 }]], 0.4), dir: [0.1, 0.3, 1] }),
  zayif: () => ({ o: row([[Q.router(), 13, { ry: 0.25 }], [Q.rj45(), 7, { ry: 0.6, z: 5, gap: -1.6 }], [Q.bulletCam(), 9, { z: -0.6, ry: -0.45 }]], 0.6), dir: [0.12, 0.5, 1] }),
  meslek: () => ({ o: row([[at(Q.clipboard(Q.checklist), 0, 0, 0, -H), 17, { ry: 0.25 }], [Q.hardhat(P(0xf3f3f0, 0.36, 0, { clearcoat: 0.4 })), 10, { z: -1, ry: -0.3 }], [Q.pencil(C.blue), 10, { z: 6, ry: 0.5, gap: -9 }]], 0.4), dir: [0.05, 0.8, 1] }),
  tablolar: () => ({ o: row([[Q.calculator(), 13, { rx: -0.5, ry: 0.3 }], [plate((x, w, h) => {
    x.fillStyle = '#0c1430';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#2f4aa0';
    x.fillRect(0, 0, w, h * 0.17);
    x.font = `700 ${h * 0.09}px Arial`;
    x.textAlign = 'center';
    [['mm²', 'A', 'B'], ['1,5', '15,5', 'B10'], ['2,5', '21', 'B16'], ['4', '28', 'B25'], ['6', '36', 'B32'], ['10', '50', 'B50']].forEach((r, i) => r.forEach((c, j) => {
      if (j === 0 && i && i % 2) {
        x.fillStyle = 'rgba(120,150,230,.13)';
        x.fillRect(0, h * (0.17 + (i - 1) * 0.166), w, h * 0.166);
      }
      x.fillStyle = i ? COL.ink : '#fff';
      x.fillText(c, w * (0.2 + j * 0.3), h * (0.115 + i * 0.166));
    }));
  }, 20, 14), 15, { ry: -0.22 }]], 0.6), dir: [0.02, 0.36, 1] }),
};

export const TOOLS = {
  pcb: () => ({ o: part('pcbkit'), dir: [0.4, 0.9, 1] }),
  eng: () => ({ o: plate(graph([[(u) => 0.8 - 0.36 * Math.log(1 + Math.exp((u - 0.5) * 9)) / 3.4, COL.a], [(u) => 0.36 - 0.3 / (1 + Math.exp(-(u - 0.52) * 11)), COL.b]], { label: 'dB  /  φ' }), 24, 14), dir: [0.3, 0.3, 1] }),
  data: () => ({ o: plate((x, w, h) => {
    graph([[(u) => 0.1 + 0.78 * u, COL.c]], {})(x, w, h);
    x.fillStyle = COL.a;
    for (let i = 0; i <= 14; i++) {
      x.beginPath();
      x.arc(w * (0.08 + (i / 14) * 0.85), h * (0.92 - 0.84 * (0.1 + (0.78 * i) / 14 + Math.sin(i * 2.1) * 0.07)), h * 0.026, 0, 7);
      x.fill();
    }
  }, 24, 14), dir: [-0.3, 0.3, 1] }),
  robot: () => LEVELS[20](),
  drone: () => LEVELS[21](),
  photo: () => ({ o: Q.camera(), dir: [0.45, 0.32, 1] }),
  glossary: () => ({ o: G(Q.book(0x2f64b8, 15, 3.4, 20), at(Q.book(0xc2542c, 14.4, 2.8, 19), 0.3, 3.4, 0, 0, 0.16), at(Q.book(0x2f8f6a, 13.6, 3, 18, 'A–Z'), -0.2, 6.2, 0, 0, -0.12)), dir: [-0.5, 0.62, 1] }),
  formulas: () => ({ o: G(at(Q.card3('Güç', 'P = V·I', '#2f9e58'), -11.4, 7.2, -1.6, -0.08, 0.28, 0.1), at(Q.card3('Zaman sabiti', 'τ = R·C', '#d9622b'), 11.4, 7.2, -1.6, -0.08, -0.28, -0.1), at(Q.card3('Ohm', 'V = I·R', '#4f5fe0'), 0, 7.6, 1.4, -0.1)), dir: [0, 0.18, 1] }),
};
