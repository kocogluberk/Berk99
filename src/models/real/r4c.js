// r4 yeni parçaların gerçek ölçülü 3B modelleri (r4c): DS18B20 sondası, MAX6675, INA219, ADS1115, MCP4725, VL53L0X,
// MT3608, TB6612FNG, RCWL-0516, YF-S201, PulseSensor ve MLX90614 kartları. Ölçüler yaygın klon / Adafruit kartlarından (mm);
// terminal konumları parça tanımlarından (localTerminals) okunur, başlık pinleri / kablo uçları terminalde y = 0'da biter.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, cylZ, lathe, latheX, wirePath, pcb, silkText, silkPad, trace, headerDown, smd, screwTerminal } from './kit.js';
import { moduleBoard, ledChip, setLed, r0603, c0603, ptext } from './newparts.js';
import { localTerminals } from '../../parts/index.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const PI = Math.PI;
const L = (v) => mm(v);

// ---------------------------------------------------------------- yardımcılar

const WIRE_COL = { red: 0xc42222, black: 0x18191b, yellow: 0xe3b81f, purple: 0x6a2c9a, white: 0xe9e9e4, blue: 0x1f4fb4, brown: 0x5a3a22 };
const wireMat = (k) => pbr(WIRE_COL[k] ?? k, { rough: 0.45, clearcoat: 0.3 });

/**
 * Kablolu sensör: her terminalden kalaylı uç yukarı çıkar, yalıtımlı tel toplanma noktasına (hub) gider.
 * hub: [x, y, z] dünya; colors: terminal sırasıyla tel renkleri.
 */
function leadsTo(g, c, hub, colors, { tin = mm(5), lift = mm(9), r = mm(0.55) } = {}) {
  const tm = M.tin();
  T(c).forEach(([x, z], i) => {
    g.add(at(cylY(mm(0.35), mm(0.35), tin, tm, 8), x, tin / 2, z));
    const pts = [[x, tin, z], [x, lift, z], [hub[0] + (x - hub[0]) * 0.25, hub[1], hub[2] + mm(4)], [hub[0], hub[1], hub[2]]];
    g.add(wirePath(pts, r, wireMat(colors[i]), 6));
  });
}

/** 2 sıra başlıklı kare kart (TB6612 gibi): kart ortası pinlerin ortası */
function dualRowBoard(c, { w, d, color, labels, draw }) {
  const pins = T(c);
  const names = localTerminals(c).map((p) => p.name);
  const xs = pins.map((p) => p[0]);
  const zs = pins.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const BY = mm(2.5);
  const g = new THREE.Group();
  const board = pcb(mm(w), mm(d), {
    color,
    px: Math.min(140, 512 / Math.max(mm(w), mm(d))),
    draw: (ctx, S) => {
      if (draw) draw(ctx, S);
      pins.forEach(([x, z], i) => silkPad(ctx, S, x - cx, z - cz, 0.85, i === 0));
      (labels ?? names).forEach((n, i) => {
        const [x, z] = pins[i];
        const off = z < cz ? mm(2.3) : -mm(2.3);
        silkText(ctx, S, n, x - cx, z - cz + off, 0.9, { rot: n.length > 3 ? -PI / 2 : 0 });
      });
    },
  });
  board.position.set(cx, BY, cz);
  g.add(board);
  g.add(headerDown(pins, BY));
  const top = BY + mm(1.6);
  for (const [x, z] of pins) g.add(at(lathe([[mm(0.95), 0], [mm(0.8), mm(0.25)], [mm(0.42), mm(0.75)], [mm(0.33), mm(0.8)]], M.solder(), 16), x, top, z));
  return { g, top, P: (lx, lz) => [cx + mm(lx), cz + mm(lz)], cx, cz };
}

// ---------------------------------------------------------------- DS18B20 su geçirmez sonda

/** Ø6 × 50 mm paslanmaz kılıf + PVC kablo; teller (kırmızı VDD, sarı DQ, siyah GND) terminallere iner */
function ds18b20(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const x0 = (pins[0][0] + pins[2][0]) / 2;
  const z0 = pins[0][1];
  const hubY = mm(12);
  const hub = [x0, hubY, z0 - mm(10)];
  leadsTo(g, c, hub, ['red', 'yellow', 'black']);
  // kablo ceketi: siyah PVC Ø4 mm, −z yönüne 30 mm (gerçekte ~1 m)
  const jacket = wirePath([[x0, hubY, z0 - mm(9)], [x0, hubY, z0 - mm(26)], [x0, mm(4), z0 - mm(40)], [x0, mm(4), z0 - mm(48)]], mm(2), pbr(0x1b1c1e, { rough: 0.55 }), 10);
  g.add(jacket);
  // ısıyla daralan makaron (ceket ucu)
  g.add(at(cylZ(mm(2.4), mm(5), pbr(0x101113, { rough: 0.4 }), 20), x0, hubY, z0 - mm(10.5)));
  // paslanmaz kılıf: kablo girişinde sıkma bileziği, yuvarlatılmış uç
  const tube = latheX([[0, 0.001], [mm(0.4), mm(1.8)], [mm(1.6), mm(2.8)], [mm(3), mm(3)], [mm(50), mm(3)], [mm(50), mm(3.2)], [mm(54), mm(3.2)], [mm(54.5), mm(2.3)], [mm(54.5), 0.001]], M.steel(), 28);
  tube.rotation.y = -PI / 2; // +x → +z … uç −z'de
  g.add(at(tube, x0, mm(4), z0 - mm(48) - mm(54.5)));
  return g;
}

// ---------------------------------------------------------------- MAX6675 + K tipi termokupl

function max6675(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 15,
    d: 25,
    color: 'purple',
    draw: (ctx, S) => {
      silkText(ctx, S, 'MAX6675', 0, L(-1), 1.3);
      silkText(ctx, S, '+', L(-2.5), L(-7), 1.4);
      silkText(ctx, S, '−', L(2.5), L(-7), 1.4);
    },
  });
  g.add(smd('soic', ...P(0, 3.2), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['MAX6675', 'ISA'] }));
  g.add(c0603(...P(4.8, 3.2), top, PI / 2));
  // 2'li klemens (termokupl ucu), kartın uzak kenarında
  const [tx, tz] = P(-1.83, -9.4);
  const st = screwTerminal(2, tx, tz, top, { color: 0x1f6fd1, dir: -1 });
  st.scale.setScalar(0.72);
  st.position.set(tx * 0.28, top * 0.28, tz * 0.28);
  g.add(st);
  // termokupl telleri (+ sarı, − kırmızı; fiberglas örgü) ve M6 vidalı sonda
  const [ax, az] = P(-2.54, -13);
  const [bx, bz] = P(2.54, -13);
  const y = top + mm(3);
  g.add(wirePath([[ax, y, az], [ax, y, az - mm(8)], [ax + mm(2.2), y, az - mm(18)]], mm(0.7), wireMat('yellow'), 6));
  g.add(wirePath([[bx, y, bz], [bx, y, bz - mm(8)], [bx - mm(2.2), y, bz - mm(18)]], mm(0.7), wireMat('red'), 6));
  const [px, pz] = P(0, -33);
  g.add(at(cylZ(mm(2.6), mm(8), pbr(0x2a2b2d, { rough: 0.5 }), 20), px, y, pz + mm(2)));
  const probe = latheX([[0, 0.001], [0, mm(3)], [mm(10), mm(3)], [mm(11), mm(2.5)], [mm(22), mm(2.5)], [mm(24), mm(1.6)], [mm(24), 0.001]], M.steel(), 24);
  probe.rotation.y = PI / 2;
  g.add(at(probe, px, y, pz - mm(2)));
  return g;
}

// ---------------------------------------------------------------- INA219

function ina219(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 25.4,
    d: 22.8,
    color: 'blue',
    holes: [[-10.2, -9, 1.3], [10.2, -9, 1.3]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'INA219', L(-5), L(1.5), 1.3);
      silkText(ctx, S, 'Vin+', L(-4), L(-5.6), 0.9);
      silkText(ctx, S, 'Vin−', L(4), L(-5.6), 0.9);
      trace(ctx, S, [[L(-2), L(-2.5)], [L(-2), L(2.5)]], 1.2);
    },
  });
  g.add(smd('soic', ...P(-5, 4.4), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['I219', 'A'] }));
  g.add(smd('chip', ...P(1.5, 0.5), top, { w: 6.3, d: 3.2, h: 0.6, color: 0x161616 }));
  g.add(at(ptext(['R100'], mm(4), mm(1.6), { color: '#e8e8e8' }), ...pAt(P(1.5, 0.5), top + mm(0.61))));
  for (const [lx, lz] of [[6.5, 4.5], [8.6, 4.5]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  const [tx, tz] = P(-2.54, -8.2);
  g.add(screwTerminal(2, tx, tz, top, { color: 0x23864a, dir: -1 }));
  return g;
}
const pAt = ([x, z], y) => [x, y, z];

// ---------------------------------------------------------------- ADS1115

function ads1115(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 28,
    d: 17.8,
    color: 'blue',
    holes: [[-11.4, -6.5, 1.3], [11.4, -6.5, 1.3]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'ADS1115', 0, L(-6), 1.4);
      silkText(ctx, S, '16-BIT ADC', 0, L(-3.8), 0.9);
    },
  });
  g.add(smd('tssop', ...P(0, 1.6), top, { w: 3, d: 3, h: 1.0, n: 10, marking: ['BOGI'] }));
  for (const [lx, lz] of [[-4.5, 1.2], [4.5, 1.2]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  for (const [lx, lz] of [[-7.5, 1.4], [7.2, 1.4], [9.2, 1.4]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- MCP4725

function mcp4725(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 17.8,
    d: 12.7,
    color: 'blue',
    draw: (ctx, S) => {
      silkText(ctx, S, 'MCP4725', 0, L(-3.6), 1.2);
      silkText(ctx, S, '12-BIT DAC', 0, L(-1.6), 0.8);
    },
  });
  g.add(smd('sot23', ...P(-2.6, 1.4), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['AJ'] }));
  g.add(c0603(...P(1.4, 1.4), top, PI / 2));
  for (const [lx, lz] of [[3.6, 1.4], [5.6, 1.4]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- VL53L0X (GY-530)

function vl53l0x(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 15.2,
    d: 10.7,
    color: 'purple',
    draw: (ctx, S) => silkText(ctx, S, 'GY-VL53L0XV2', 0, L(-4), 0.9),
  });
  // VL53L0X: 4,4 × 2,4 × 1,0 mm, iki pencere (verici / alıcı)
  const [vx, vz] = P(0, -0.8);
  g.add(at(rbox(mm(4.4), mm(1), mm(2.4), pbr(0x151619, { rough: 0.35 }), mm(0.1)), vx, top + mm(0.5), vz));
  const glass = pbr(0x0c0d12, { rough: 0.05, clearcoat: 1 });
  for (const s of [-1, 1]) g.add(at(cylY(mm(0.55), mm(0.55), mm(0.08), glass, 16), vx + s * mm(1.2), top + mm(1.02), vz));
  g.add(smd('sot23', ...P(-4.6, 1.2), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['LLKW'] }));
  for (const lx of [3.2, 5.2]) g.add(c0603(...P(lx, 1.2), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- MT3608 yükseltici

function mt3608(c) {
  const pins = T(c);
  const g = new THREE.Group();
  const W = mm(36);
  const D = mm(17);
  const cx = (pins[0][0] + pins[3][0]) / 2;
  const cz = pins[0][1] - mm(3.5);
  const BY = mm(2.5);
  const board = pcb(W, D, {
    color: 'blue',
    px: 512 / W,
    draw: (ctx, S) => {
      pins.forEach(([x, z], i) => silkPad(ctx, S, x - cx, z - cz, 1.1, i === 0));
      silkText(ctx, S, 'VIN+', pins[0][0] - cx, pins[0][1] - cz + mm(2.6), 0.9);
      silkText(ctx, S, 'VIN−', pins[1][0] - cx, pins[1][1] - cz - mm(2.4), 0.9);
      silkText(ctx, S, 'VOUT+', pins[2][0] - cx, pins[2][1] - cz + mm(2.6), 0.9);
      silkText(ctx, S, 'VOUT−', pins[3][0] - cx, pins[3][1] - cz - mm(2.4), 0.9);
      silkText(ctx, S, 'MT3608', 0, L(6.2), 1.1);
    },
  });
  board.position.set(cx, BY, cz);
  g.add(board);
  g.add(headerDown(pins, BY));
  const top = BY + mm(1.6);
  const P = (lx, lz) => [cx + mm(lx), cz + mm(lz)];
  // 22 µH güç bobini (CDRH74: 7 × 7 × 4 mm)
  const [ix, iz] = P(-4, -1.5);
  g.add(at(rbox(mm(7), mm(4), mm(7), pbr(0x1d1e20, { rough: 0.5 }), mm(0.6)), ix, top + mm(2), iz));
  g.add(at(ptext(['220'], mm(4), mm(2), { color: '#d0d0d0' }), ix, top + mm(4.01), iz));
  // MT3608 (SOT-23-6), SS34 Schottky (SMA), giriş/çıkış kondansatörleri (1206)
  g.add(smd('sot23', ...P(2.5, 3), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['B628'] }));
  g.add(smd('chip', ...P(3, -3), top, { w: 4.3, d: 2.6, h: 2.1, color: 0x1a1a1c, endColor: 0xbfc3c8 }));
  for (const lx of [-11.5, 11.5]) g.add(smd('chip', ...P(lx, -2), top, { w: 3.2, d: 1.6, h: 1.4, color: 0xb08a58, rot: PI / 2 }));
  // 3296W çok turlu trimpot: mavi gövde 9,5 × 4,8 × 10 mm, pirinç ayar vidası
  const [px, pz] = P(10, 4);
  g.add(at(rbox(mm(9.5), mm(10), mm(4.8), pbr(0x2457c9, { rough: 0.45 }), mm(0.4)), px, top + mm(5), pz));
  g.add(at(cylX(mm(1.1), mm(1.6), M.brass(), 16), px - mm(5.4), top + mm(8.4), pz));
  return g;
}

// ---------------------------------------------------------------- TB6612FNG

function tb6612(c) {
  const { g, top, P } = dualRowBoard(c, {
    w: 20.3,
    d: 20.3,
    color: 'red',
    draw: (ctx, S) => silkText(ctx, S, 'TB6612FNG', 0, L(5.2), 1.0),
  });
  g.add(smd('tssop', ...P(0, -0.8), top, { w: 7.8, d: 5.3, h: 1.6, n: 24, marking: ['TB6612', 'FNG'] }));
  for (const [lx, lz] of [[-6.2, 3.2], [6.2, 3.2], [-6.2, -4.6]]) g.add(smd('chip', ...P(lx, lz), top, { w: 3.2, d: 1.6, h: 1.4, color: 0xb08a58 }));
  g.add(c0603(...P(6.2, -4.6), top));
  return g;
}

// ---------------------------------------------------------------- RCWL-0516

function rcwl0516(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 17.3,
    d: 35.9,
    color: 'blue',
    labels: ['3V3', 'GND', 'OUT', 'VIN', 'CDS'],
    draw: (ctx, S) => {
      // mikrodalga osilatör halkası ve şerit hat (bakır, maskenin altında)
      ctx.strokeStyle = 'rgba(210, 225, 255, 0.35)';
      ctx.lineWidth = S.r(mm(1.2));
      ctx.beginPath();
      ctx.arc(S.x(0), S.z(L(-9)), S.r(mm(5.2)), 0, PI * 2);
      ctx.stroke();
      trace(ctx, S, [[L(0), L(-3.8)], [L(0), L(2)], [L(-4), L(6)]], 1.0);
      silkText(ctx, S, 'RCWL-0516', 0, L(10.5), 1.2);
      silkText(ctx, S, 'C-TM  R-GN  R-CDS', 0, L(12.4), 0.7);
    },
  });
  g.add(smd('soic', ...P(-2.5, 4.8), top, { w: 9.9, d: 3.9, h: 1.5, n: 16, marking: ['RCWL-9196'] }));
  g.add(smd('sot23', ...P(0, -9), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['R2Y'] }));
  g.add(smd('sot23', ...P(5.5, 8.5), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['7533'] }));
  for (const [lx, lz] of [[-4.5, -1], [3.5, -1], [6, 2.4], [-6.5, 10.4]]) g.add(r0603(...P(lx, lz), top));
  for (const [lx, lz] of [[5.5, 4.6], [-2.5, -2.4]]) g.add(c0603(...P(lx, lz), top));
  return g;
}

// ---------------------------------------------------------------- YF-S201 su akış sensörü

function yfs201(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const x0 = (pins[0][0] + pins[2][0]) / 2;
  const z0 = pins[0][1];
  const bz = z0 - mm(38); // gövde merkezi
  const by = mm(13); // boru ekseni
  const black = pbr(0x151618, { rough: 0.55 });
  // 1/2" boru gövdesi (Ø 20,5 mm dişli uçlar), toplam boy ~63 mm
  g.add(at(cylX(mm(8.6), mm(40), black, 28), x0, by, bz));
  const thread = latheX(Array.from({ length: 9 }, (_, i) => [mm(i * 1.8), i % 2 ? mm(10.2) : mm(9.6)]).concat([[mm(14.4), mm(7.5)], [mm(14.4), 0.001]]), black, 28);
  for (const s of [-1, 1]) {
    const t = thread.clone();
    if (s < 0) t.rotation.y = PI;
    g.add(at(t, x0 + s * mm(17), by, bz));
  }
  // çark yuvası ve kapak (Ø 35 mm, 4 vida)
  g.add(at(cylY(mm(16), mm(16), mm(14), black, 36), x0, by + mm(2), bz));
  g.add(at(cylY(mm(17.5), mm(17.5), mm(3), pbr(0x1c1d20, { rough: 0.45 }), 36), x0, by + mm(10), bz));
  g.add(at(ptext(['YF-S201', '1-30L/min  2.0MPa'], mm(18), mm(6), { color: '#cfd2d6' }), x0, by + mm(11.52), bz));
  // kablo çıkışı (lastik rakor) ve üç tel: kırmızı VCC, siyah GND, sarı OUT
  const hub = [x0, mm(12), bz + mm(16)];
  g.add(at(cylZ(mm(2.6), mm(5), pbr(0x101113, { rough: 0.7 }), 16), x0, mm(12), bz + mm(17.5)));
  leadsTo(g, c, [hub[0], hub[1], hub[2] + mm(4)], ['red', 'black', 'yellow'], { lift: mm(10) });
  return g;
}

// ---------------------------------------------------------------- PulseSensor

function pulsesensor(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const x0 = (pins[0][0] + pins[2][0]) / 2;
  const z0 = pins[0][1];
  const pz = z0 - mm(26);
  const py = mm(3);
  // Ø 16 mm yeşil kart (ön yüz yukarı), arkası siyah epoksi kapak
  const disc = new THREE.Group();
  disc.add(at(cylY(mm(8), mm(8), mm(1.6), pbr(0x1f7a46, { rough: 0.45, clearcoat: 0.4 }), 40), 0, mm(0.8), 0));
  disc.add(at(cylY(mm(7.2), mm(7.6), mm(1.6), pbr(0x121314, { rough: 0.6 }), 32), 0, -mm(0.8), 0));
  // kalp logosu
  const heart = ptext(['♥'], mm(9), mm(9), { color: '#f2f2ee', opacity: 0.9 });
  disc.add(at(heart, 0, mm(1.61), mm(0.5)));
  const led = ledChip(0, -mm(2.2), mm(1.6), 0x3cff6a);
  disc.add(led);
  // APDS-9008 ışık sensörü (1,6 × 1,5 mm)
  disc.add(at(rbox(mm(1.6), mm(0.55), mm(1.5), pbr(0x2b2410, { rough: 0.25, clearcoat: 1 }), mm(0.1)), 0, mm(1.88), mm(2.4)));
  disc.position.set(x0, py, pz);
  g.add(disc);
  g.userData.led = led;
  // teller: mor S, kırmızı +, siyah −
  leadsTo(g, c, [x0, py + mm(1), pz + mm(9)], ['purple', 'red', 'black'], { lift: mm(8) });
  return g;
}

// ---------------------------------------------------------------- MLX90614 (GY-906)

function mlx90614(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 11.5,
    d: 17,
    color: 'blue',
    draw: (ctx, S) => silkText(ctx, S, 'GY-906', 0, L(1.6), 1.0),
  });
  // TO-39 metal kılıf: Ø 9,2 × 4,1 mm, flanş Ø 9,4, üstte Ø 3,5 mm silikon pencere
  const [mx, mz] = P(0, -4.4);
  g.add(at(lathe([[0.001, mm(4.1)], [mm(2.4), mm(4.1)], [mm(4.1), mm(3.8)], [mm(4.6), mm(3.2)], [mm(4.6), mm(0.4)], [mm(4.7), mm(0.4)], [mm(4.7), 0]], M.nickel(), 32), mx, top, mz));
  g.add(at(cylY(mm(1.75), mm(1.75), mm(0.1), pbr(0x26262e, { rough: 0.1, clearcoat: 1 }), 24), mx, top + mm(4.12), mz));
  g.add(smd('sot23', ...P(-3.2, 4), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['662K'] }));
  for (const lx of [0.8, 3.4]) g.add(r0603(...P(lx, 4), top, PI / 2));
  return g;
}

export const MODELS = {
  ds18b20: { build: ds18b20 },
  max6675: { build: max6675 },
  ina219: { build: ina219 },
  ads1115: { build: ads1115 },
  mcp4725: { build: mcp4725 },
  vl53l0x: { build: vl53l0x },
  mt3608: { build: mt3608 },
  tb6612: { build: tb6612 },
  rcwl0516: { build: rcwl0516 },
  yfs201: { build: yfs201 },
  pulsesensor: {
    build: pulsesensor,
    update(obj, c, r) {
      setLed(obj.userData.led, (r?.V ?? 0) > 2.8);
    },
  },
  mlx90614: { build: mlx90614 },
};
