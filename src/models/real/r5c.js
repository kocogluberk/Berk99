// r5c 3B modelleri (gerçek ölçülü): sensör modülleri. Ölçüler yaygın klon / üretici kartlarından (mm);
// terminal konumları parça tanımlarından (localTerminals) okunur, başlık pinleri / tel uçları terminalde y = 0'da biter.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, cylZ, lathe, wirePath, roundRectPts, decal, canvasTex, pcb, silkText, silkPad, silkRect, trace, headerDown, smd, screwTerminal } from './kit.js';
import { moduleBoard, ledChip, setLed, r0603, c0603, trim3362, ptext } from './newparts.js';
import { localTerminals } from '../../parts/index.js';
import { surfStd } from './surface.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const PI = Math.PI;
const L = (v) => mm(v);

// ---------------------------------------------------------------- yerel yardımcılar

const WIRE_COL = { red: 0xc42222, black: 0x18191b, yellow: 0xe3b81f, blue: 0x1f4fb4, green: 0x1f8a3c, white: 0xe9e9e4, brown: 0x5a3a22, gray: 0x6b6e73 };
const wireMat = (k) => pbr(WIRE_COL[k] ?? k, { rough: 0.45, clearcoat: 0.3 });

/** Her terminalden kalaylı uç yukarı çıkar, yalıtımlı tel toplanma noktasına (hub) gider */
function leadsTo(g, pins, hub, colors, { tin = mm(5), lift = mm(9), r = mm(0.55), dz = mm(4) } = {}) {
  const tm = M.tin();
  pins.forEach(([x, z], i) => {
    g.add(at(cylY(mm(0.35), mm(0.35), tin, tm, 8), x, tin / 2, z));
    const pts = [[x, tin, z], [x, lift, z], [hub[0] + (x - hub[0]) * 0.25, hub[1], hub[2] + dz], [hub[0], hub[1], hub[2]]];
    g.add(wirePath(pts, r, wireMat(colors[i]), 6));
  });
}

/** Dikey yüzey baskısı (+z'ye bakar), kanvas ≤ 512 px */
function vtext(w, h, draw, opts = {}) {
  const maxMm = Math.max(w, h) * 5.08;
  return decal(w, h, draw, { px: Math.min(96, 1024 / maxMm), ...opts });
}
function lines(ctx, W, H, arr, { color = '#e8e8e8', weight = 700, scale = 0.62 } = {}) {
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const n = arr.length;
  const maxLen = Math.max(...arr.map((l) => l.length), 1);
  ctx.font = `${weight} ${Math.min((H / n) * scale, (W / maxLen) * 1.6)}px Arial, sans-serif`;
  arr.forEach((l, i) => ctx.fillText(l, W / 2, (H / n) * (i + 0.5), W * 0.96));
}

/** XY düzleminde şekil, +z boyunca ekstrüzyon (ortalanmış) */
function extrudeXY(pts, depth, material, holes = [], bevel = 0) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 18 });
  geo.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geo, material);
}
const circleXY = (cx, cy, r, seg = 28) => Array.from({ length: seg }, (_, i) => [cx + r * Math.cos((-i / seg) * 2 * PI), cy + r * Math.sin((-i / seg) * 2 * PI)]);

/** Metal kapaklı LGA basınç/nem yongası (BME280/BMP180): ince FR4 taban + nikel kapak + havalandırma deliği */
function lgaCan(x, z, y, w, d, h, { vent = 0.25, ventAt = [0.3, 0.25] } = {}) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(w), mm(0.25), mm(d), pbr(0x2a2b24, { rough: 0.5 }), mm(0.05)), 0, mm(0.125), 0));
  g.add(at(rbox(mm(w - 0.1), mm(h - 0.25), mm(d - 0.1), M.nickel(), mm(0.12)), 0, mm(0.25) + mm(h - 0.25) / 2, 0));
  g.add(at(cylY(mm(vent), mm(vent), mm(0.03), pbr(0x0b0b0c, { rough: 0.9 }), 12), mm(w * ventAt[0]), mm(h) + mm(0.005), mm(d * ventAt[1])));
  g.position.set(x, y, z);
  return g;
}
/** SOT-23-5 / SOT-23 regülatör ve benzeri küçük parçalar */
const sot23 = (x, z, y, mark, rot = 0) => smd('sot23', x, z, y, { w: 2.9, d: 1.6, h: 1.1, marking: [mark], rot });
/** Kart kenarına yakın montaj deliği listesi (kart-yerel mm) */
const holes2 = (w, z, r = 1.5, inset = 2.5) => [[-w / 2 + inset, z, r], [w / 2 - inset, z, r]];

/** Serbest kart: kart merkezi (cx, cz), yalnız `hdr` indisli uçlara başlık; geri kalanı çağıran bağlar */
function freeBoard(c, { w, d, cx, cz, color = 'blue', hdr, holes = [], draw, labels }) {
  const pins = T(c);
  const names = localTerminals(c).map((p) => p.name);
  const BY = mm(2.5);
  const g = new THREE.Group();
  const hp = hdr.map((i) => pins[i]);
  const board = pcb(mm(w), mm(d), {
    color,
    px: Math.min(140, 512 / Math.max(mm(w), mm(d))),
    holes: holes.map(([x, z, r]) => [mm(x), mm(z), mm(r)]),
    draw: (ctx, S) => {
      if (draw) draw(ctx, S);
      hdr.forEach((i, k) => silkPad(ctx, S, pins[i][0] - cx, pins[i][1] - cz, 0.85, k === 0));
      if (labels !== false) hdr.forEach((i) => silkText(ctx, S, (labels ?? names)[i], pins[i][0] - cx - mm(2.6), pins[i][1] - cz, 0.95, { align: 'right' }));
    },
  });
  board.position.set(cx, BY, cz);
  g.add(board);
  g.add(headerDown(hp, BY));
  const top = BY + mm(1.6);
  for (const [x, z] of hp) g.add(at(lathe([[mm(0.95), 0], [mm(0.8), mm(0.25)], [mm(0.42), mm(0.75)], [mm(0.33), mm(0.8)]], M.solder(), 16), x, top, z));
  return { g, top, P: (lx, lz) => [cx + mm(lx), cz + mm(lz)], BY };
}

// ---------------------------------------------------------------- MQ sensörü (çelik örgü başlık)

let meshTex = null;
function meshTexture() {
  if (meshTex) return meshTex;
  meshTex = canvasTex(128, 128, (ctx, W, H) => {
    ctx.fillStyle = '#a9afb6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2b2e33';
    for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) ctx.fillRect(x + 1.5, y + 1.5, 5, 5);
  });
  meshTex.wrapS = meshTex.wrapT = THREE.RepeatWrapping;
  return meshTex;
}
const meshMats = {};
function meshMat(rx, ry) {
  const k = `${rx}|${ry}`;
  if (!meshMats[k]) {
    const t = meshTexture().clone();
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
    meshMats[k] = surfStd({ map: t, metalness: 0.9, roughness: 0.42 });
  }
  return meshMats[k];
}
/** MQ-3: bakalit taban Ø 19,5 (MQ-3 tabanı mavi-gri), çelik kenet halkası, çift kat çelik örgü başlık */
function mqSensor(x, z, y, name, base = 0x3d4f66) {
  const g = new THREE.Group();
  g.add(at(cylY(mm(9.75), mm(9.75), mm(3.2), pbr(base, { rough: 0.55 }), 48), 0, mm(1.6), 0));
  g.add(at(lathe([[mm(8.2), mm(3.2)], [mm(9.9), mm(3.2)], [mm(9.9), mm(4.6)], [mm(8.6), mm(5.2)], [mm(8.3), mm(5.2)]], M.steel(), 48), 0, 0, 0));
  const side = new THREE.Mesh(new THREE.CylinderGeometry(mm(8.2), mm(8.2), mm(9.6), 48, 1, true), meshMat(7, 1.4));
  g.add(at(side, 0, mm(10), 0));
  const topM = new THREE.Mesh(new THREE.CircleGeometry(mm(8.2), 48), meshMat(2.4, 2.4));
  topM.rotation.x = -PI / 2;
  g.add(at(topM, 0, mm(14.8), 0));
  g.add(at(lathe([[mm(8.0), mm(14.6)], [mm(8.35), mm(14.6)], [mm(8.35), mm(15.0)], [mm(7.6), mm(15.0)]], M.steel(), 48), 0, 0, 0));
  const t = vtext(mm(7), mm(1.8), (ctx, W, H) => lines(ctx, W, H, [name], { color: '#dfe6ee', scale: 0.8 }), { opacity: 0.8 });
  g.add(at(t, 0, mm(1.7), mm(9.77)));
  g.position.set(x, y, z);
  return g;
}

// ---------------------------------------------------------------- BME280 (GY-BME280, 3,3 V)

function bme280(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 15.5,
    d: 11.5,
    color: 'purple',
    holes: [[-5.2, -2.6, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'GY-BME280', L(1.6), L(-3.9), 1.0);
      silkText(ctx, S, '3.3', L(-5.2), L(0.4), 0.8);
    },
  });
  // BME280: LGA 2,5 × 2,5 × 0,93 mm, metal kapak, havalandırma deliği bir köşede
  g.add(lgaCan(...pxz(P(1.6, -1.2)), top, 2.5, 2.5, 0.93, { vent: 0.2, ventAt: [0.28, 0.28] }));
  for (const [lx, lz] of [[-1.6, -0.6], [-1.6, 1.2], [4.6, -1.2], [5.6, 0.6]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  g.add(c0603(...P(3.8, 0.9), top));
  return g;
}
const pxz = ([x, z]) => [x, z];

// ---------------------------------------------------------------- SHT31 (GY-SHT31-D)

function sht31(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 16.5,
    d: 12.5,
    color: 'purple',
    holes: [[-5.6, -3.2, 1.5], [5.6, -3.2, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'GY-SHT31-D', 0, L(-5.2), 0.9);
      silkRect(ctx, S, L(0), L(-2.1), L(3.6), L(3.6), 0.12);
    },
  });
  // SHT31-DIS: DFN-8 2,5 × 2,5 × 0,9 mm; açık gri gövde, üstte kare algılama penceresi
  const [sx, sz] = P(0, -2.1);
  g.add(at(rbox(mm(2.5), mm(0.9), mm(2.5), pbr(0xc9c4b8, { rough: 0.45 }), mm(0.08)), sx, top + mm(0.45), sz));
  g.add(at(rbox(mm(1.1), mm(0.04), mm(1.1), pbr(0x3a3428, { rough: 0.7 }), 0), sx, top + mm(0.92), sz));
  g.add(sot23(...P(-4.4, 1.2), top, '662K'));
  for (const [lx, lz] of [[-1.2, 1.4], [1.0, 1.4], [3.2, 1.4], [5.4, 1.4]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  g.add(c0603(...P(2.6, -2.1), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- AHT20

function aht20(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 12,
    d: 14,
    color: 'blue',
    holes: [[0, -3.6, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'AHT20', 0, L(-0.2), 1.1);
      trace(ctx, S, [[L(-1.27), L(5.6)], [L(-1.27), L(3.2)], [L(2.2), L(2)]], 0.3);
    },
  });
  // AHT20: DFN-6 3 × 3 × 1,0 mm — krem renkli seramik üst, ortada algılama deliği (beyaz süzgeç)
  const [ax, az] = P(-2.6, 2.8);
  g.add(at(rbox(mm(3), mm(1), mm(3), pbr(0xe8e1cc, { rough: 0.55 }), mm(0.1)), ax, top + mm(0.5), az));
  g.add(at(cylY(mm(0.55), mm(0.55), mm(0.03), pbr(0x1b1b1d, { rough: 0.8 }), 16), ax, top + mm(1.01), az));
  g.add(at(ptext(['AHT20'], mm(2.4), mm(0.6), { color: '#5e5a50', opacity: 0.8 }), ax, top + mm(1.01), az + mm(0.95)));
  g.add(sot23(...P(2.4, 2.8), top, '662K', PI / 2));
  for (const [lx, lz] of [[-3.8, -1.8], [-1.6, -1.8], [1.6, -1.8], [3.8, -1.8]]) g.add(sot23(...P(lx, lz), top, lx < 0 ? 'J1Y' : '702', PI / 2));
  g.add(c0603(...P(0, 3.2), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- BMP180 (GY-68)

function bmp180(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 13,
    d: 13,
    color: 'blue',
    holes: [[0, -3.8, 1.55]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'GY-68', L(-3.2), L(-4.7), 0.9);
      silkText(ctx, S, 'BMP180', L(3.0), L(-4.7), 0.9);
    },
  });
  // BMP180: LGA 3,6 × 3,8 × 0,93 mm metal kapak
  g.add(lgaCan(...P(-2.6, 1.6), top, 3.6, 3.8, 0.93, { vent: 0.22, ventAt: [0.3, -0.3] }));
  g.add(sot23(...P(2.6, 1.4), top, '662K', PI / 2));
  for (const [lx, lz] of [[-5, -1.2], [5, -1.2], [0, 3.2]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  g.add(c0603(...P(5, 2.6), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- MAX30102 (MH-ET LIVE)

function max30102(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 20.3,
    d: 15.2,
    color: 'purple',
    holes: holes2(20.3, -4.4, 1.5),
    draw: (ctx, S) => {
      silkText(ctx, S, 'MAX30102', 0, L(-6.4), 0.9);
      silkRect(ctx, S, 0, L(-2.6), L(7.2), L(4.6), 0.12);
    },
  });
  // MAX30102: 5,6 × 3,3 × 1,55 mm; siyah gövde, üstte cam pencere altında LED’ler ve fotodiyot
  const [mx, mz] = P(0, -2.6);
  g.add(at(rbox(mm(5.6), mm(1.4), mm(3.3), pbr(0x1a1a1c, { rough: 0.5 }), mm(0.1)), mx, top + mm(0.7), mz));
  g.add(at(rbox(mm(1.9), mm(0.15), mm(2.4), pbr(0x2b1d0f, { rough: 0.05, clearcoat: 1 }), mm(0.05)), mx - mm(1.4), top + mm(1.475), mz));
  g.add(at(rbox(mm(1.9), mm(0.15), mm(2.4), pbr(0x0e1020, { rough: 0.05, clearcoat: 1 }), mm(0.05)), mx + mm(1.4), top + mm(1.475), mz));
  g.add(at(rbox(mm(0.5), mm(0.1), mm(0.4), pbr(0x8f1414, { rough: 0.3 }), 0), mx - mm(1.6), top + mm(1.56), mz - mm(0.5)));
  g.add(at(rbox(mm(0.5), mm(0.1), mm(0.4), pbr(0x3a2c4a, { rough: 0.3 }), 0), mx - mm(1.6), top + mm(1.56), mz + mm(0.5)));
  g.add(at(rbox(mm(1.2), mm(0.1), mm(1.2), pbr(0x40362c, { rough: 0.3 }), 0), mx + mm(1.4), top + mm(1.56), mz));
  // iki regülatör (1,8 V ve 3,3 V) ve pull-up dirençleri
  g.add(smd('sot23', ...P(-6.2, 2.2), top, { w: 2.9, d: 1.6, h: 1.1, n: 5, marking: ['LLK'] }));
  g.add(smd('sot23', ...P(6.2, 2.2), top, { w: 2.9, d: 1.6, h: 1.1, n: 5, marking: ['LLQ'] }));
  for (const [lx, lz] of [[-2.6, 2.4], [-1, 2.4], [1, 2.4], [2.6, 2.4]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  for (const lx of [-6.2, 6.2]) g.add(c0603(...P(lx, -0.4), top));
  return g;
}

// ---------------------------------------------------------------- MPU-9250 (GY-9250)

function mpu9250(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 25.5,
    d: 15.4,
    color: 'purple',
    holes: holes2(25.5, -4.6, 1.5),
    labelOff: 2.4,
    draw: (ctx, S) => {
      silkText(ctx, S, 'GY-9250', L(5.4), L(-5.4), 1.0);
      silkText(ctx, S, 'MPU-9250/6500', L(-4.6), L(-5.4), 0.8);
      // eksen yönleri
      ctx.strokeStyle = S.silk;
      ctx.lineWidth = S.r(mm(0.15));
      ctx.beginPath();
      ctx.moveTo(S.x(L(-8)), S.z(L(-1.5)));
      ctx.lineTo(S.x(L(-5)), S.z(L(-1.5)));
      ctx.moveTo(S.x(L(-8)), S.z(L(-1.5)));
      ctx.lineTo(S.x(L(-8)), S.z(L(-4.5)));
      ctx.stroke();
      silkText(ctx, S, 'X', L(-4.3), L(-1.5), 0.8);
      silkText(ctx, S, 'Y', L(-8), L(-5.2), 0.8);
    },
  });
  // MPU-9250: QFN-24 3 × 3 × 1 mm
  g.add(smd('qfn', ...P(1, -1.4), top, { w: 3, d: 3, h: 1, n: 24, marking: ['MP92', '2341'] }));
  g.add(sot23(...P(-8.2, 1.8), top, '662K', PI / 2));
  for (const [lx, lz] of [[4.2, -1.2], [4.2, 0.6], [-2.4, -2.4], [-2.4, -0.4]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  for (const lx of [-4.6, -3, 6.6, 8.2, 9.8]) g.add(r0603(...P(lx, 2.2), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- AS5600

function as5600(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 23,
    d: 23,
    color: 'purple',
    holes: [[-8.5, -8.5, 1.6], [8.5, -8.5, 1.6]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'AS5600', 0, L(-9.6), 1.1);
      // mıknatıs merkezini gösteren daire
      ctx.strokeStyle = S.silk;
      ctx.lineWidth = S.r(mm(0.15));
      ctx.beginPath();
      ctx.arc(S.x(0), S.z(L(-1.6)), S.r(mm(4.2)), 0, PI * 2);
      ctx.stroke();
      trace(ctx, S, [[L(-7.62), L(10)], [L(-7.62), L(6)], [L(-3), L(1)]], 0.4);
      trace(ctx, S, [[L(-5.08), L(10)], [L(-5.08), L(7)], [L(-1), L(1)]], 0.3);
    },
  });
  g.add(smd('soic', ...P(0, -1.6), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['AS5600', 'ASOM'] }));
  for (const [lx, lz] of [[-5.6, 3.4], [5.6, 3.4]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  for (const [lx, lz] of [[-3.6, 4.6], [3.6, 4.6]]) g.add(r0603(...P(lx, lz), top));
  return g;
}

// ---------------------------------------------------------------- APDS-9960 (GY-9960-3.3)

function apds9960(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 20,
    d: 15.3,
    color: 'purple',
    holes: holes2(20, -4.6, 1.5),
    draw: (ctx, S) => {
      silkText(ctx, S, 'GY-9960-3.3', 0, L(-6.6), 0.85);
      silkText(ctx, S, 'PS', L(5.4), L(-1.2), 0.8);
    },
  });
  // APDS-9960: 3,94 × 2,36 × 1,35 mm; siyah gövde, iki mercek penceresi (IR LED + algılayıcı)
  const [ax, az] = P(0, -2.2);
  g.add(at(rbox(mm(3.94), mm(1.35), mm(2.36), pbr(0x131417, { rough: 0.45 }), mm(0.12)), ax, top + mm(0.675), az));
  const lens = pbr(0x2b2a20, { rough: 0.05, clearcoat: 1 });
  g.add(at(cylY(mm(0.55), mm(0.62), mm(0.12), lens, 18), ax - mm(1.1), top + mm(1.38), az));
  g.add(at(rbox(mm(1.6), mm(0.1), mm(1.3), pbr(0x1f1612, { rough: 0.05, clearcoat: 1 }), mm(0.1)), ax + mm(0.85), top + mm(1.38), az));
  // PS köprüsü (lehimli), pull-up dirençleri, kondansatörler
  g.add(at(rbox(mm(1.6), mm(0.35), mm(0.9), M.solder(), mm(0.15)), ...[P(5.4, 0.2)[0], top + mm(0.17), P(5.4, 0.2)[1]]));
  for (const lx of [-3.6, -2, 2, 3.6]) g.add(r0603(...P(lx, 1.6), top, PI / 2));
  for (const lx of [-6, 6]) g.add(c0603(...P(lx, -1), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- GP2Y1010AU0F toz sensörü

/** 46 × 30 × 17,6 mm siyah gövde, ortada Ø 9 mm dikey hava deliği, iki montaj kulağı; 6 telli JST kablo */
function gp2y1010(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const x0 = (pins[0][0] + pins[5][0]) / 2;
  const z0 = pins[0][1];
  const bz = z0 - mm(36); // gövde merkezi
  const H = mm(17.6);
  const body = pbr(0x1c1d20, { rough: 0.6 });
  // ana gövde (yuvarlatılmış) ve montaj kulakları (59 mm, Ø 4,5 delik)
  const outline = roundRectPts(mm(46), mm(30), mm(3)).map(([x, z]) => [x, -z]);
  const hole = circleXY(mm(4), 0, mm(4.5));
  const box = extrudeXY(outline, H, body, [hole], 0);
  box.rotation.x = -PI / 2;
  g.add(at(box, x0, H / 2, bz));
  const tabShape = [...roundRectPts(mm(59), mm(10), mm(4)).map(([x, z]) => [x, -z])];
  const tabs = extrudeXY(tabShape, mm(2), body, [circleXY(-mm(26.5), 0, mm(2.25), 16), circleXY(mm(26.5), 0, mm(2.25), 16)], 0);
  tabs.rotation.x = -PI / 2;
  g.add(at(tabs, x0, mm(1), bz));
  // hava deliğinin içi: koyu, mat
  g.add(at(cylY(mm(4.4), mm(4.4), H * 0.9, pbr(0x050506, { rough: 0.95 }), 24), x0 + mm(4), H * 0.45, bz));
  // üst yüzde kalıp yazısı ve gövde birleşim çizgisi
  g.add(at(ptext(['SHARP', 'GP2Y1010AU0F'], mm(18), mm(7), { color: '#c9ccd1', opacity: 0.75 }), x0 - mm(10), H + mm(0.01), bz - mm(3)));
  g.add(at(rbox(mm(46.2), mm(0.4), mm(30.2), pbr(0x0d0d0e, { rough: 0.8 }), mm(0.3)), x0, H * 0.55, bz));
  // JST konnektör (beyaz, 6 kutup, 1,5 mm) gövdenin +z kenarında
  const jz = bz + mm(15) + mm(2.2);
  g.add(at(rbox(mm(10.5), mm(4.2), mm(4.4), M.cream(), mm(0.3)), x0 - mm(10), mm(6), jz));
  // 6 tel: konnektörden terminallere
  const cols = ['blue', 'green', 'white', 'yellow', 'black', 'red'];
  pins.forEach(([x, z], i) => {
    const sx = x0 - mm(10) + (i - 2.5) * mm(1.5);
    const tin = mm(5);
    g.add(at(cylY(mm(0.3), mm(0.3), tin, M.tin(), 8), x, tin / 2, z));
    g.add(wirePath([[sx, mm(6), jz + mm(2.2)], [sx, mm(6), jz + mm(8)], [x, mm(9), z - mm(8)], [x, mm(9), z], [x, tin, z]], mm(0.45), wireMat(cols[i]), 6));
  });
  return g;
}

// ---------------------------------------------------------------- MQ-3 modülü

function mq3(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 21,
    d: 34,
    color: 'blue',
    holes: [[-8.2, -14.5, 1.5], [8.2, -14.5, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'MQ-3', 0, L(9.3), 1.1);
      silkText(ctx, S, 'PWR', L(-7.6), L(9.4), 0.9);
      silkText(ctx, S, 'DO', L(7.6), L(9.4), 0.9);
      ctx.strokeStyle = S.silk;
      ctx.lineWidth = S.r(mm(0.15));
      ctx.beginPath();
      ctx.arc(S.x(0), S.z(L(-6)), S.r(mm(10.3)), 0, PI * 2);
      ctx.stroke();
      trace(ctx, S, [[L(-3.81), L(14.5)], [L(-3.81), L(11)], [L(-6), L(9)]], 0.4);
      trace(ctx, S, [[L(1.27), L(14.5)], [L(1.27), L(10)], [L(-2), L(8)]], 0.3);
    },
  });
  const [sx, sz] = P(0, -6);
  g.add(mqSensor(sx, sz, top, 'MQ-3'));
  g.add(smd('soic', ...P(-4.5, 6.6), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM393'], rot: PI / 2 }));
  g.add(trim3362(...P(4.6, 6.4), top));
  const pwr = ledChip(...P(-7.6, 11.2), top, 0xff2a2a);
  const det = ledChip(...P(7.6, 11.2), top, 0xff2a2a);
  g.add(pwr, det);
  for (const [lx, lz] of [[-1.2, 11.5], [1.2, 11.5], [-8.2, 4], [8.2, 1.5]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  g.add(c0603(...P(-8.2, 1.4), top, PI / 2));
  Object.assign(g.userData, { pwr, det });
  return g;
}

// ---------------------------------------------------------------- JSN-SR04T

/** 41 × 28,5 mm yeşil kart (v2.0): darbe trafosu, MCU, kristal, sonda için XH-2 konnektör; kablolu Ø 22 mm sonda */
function jsnsr04t(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 41,
    d: 28.5,
    color: 'green',
    holes: [[-17.5, -11.2, 1.6], [17.5, -11.2, 1.6], [-17.5, 4, 1.6], [17.5, 4, 1.6]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'JSN-SR04T-2.0', L(-4), L(-11.4), 1.3);
      silkText(ctx, S, 'Transducer', L(12.2), L(-7.5), 0.9);
      trace(ctx, S, [[L(-3.81), L(12.8)], [L(-3.81), L(8)], [L(-8), L(4)]], 0.5);
      trace(ctx, S, [[L(3.81), L(12.8)], [L(3.81), L(8)], [L(9), L(3)]], 0.5);
      trace(ctx, S, [[L(-1.27), L(12.8)], [L(-1.27), L(6)], [L(-3), L(1)]], 0.3);
    },
  });
  // darbe trafosu (siyah ferrit kutu), MCU (SOP-16), kristal, op-amp
  const [tx, tz] = P(4, -3.5);
  g.add(at(rbox(mm(8.4), mm(6.6), mm(8.4), pbr(0x15161a, { rough: 0.55 }), mm(0.4)), tx, top + mm(3.3), tz));
  g.add(at(ptext(['T1'], mm(3), mm(1.6), { color: '#c9ccd1', opacity: 0.7 }), tx, top + mm(6.61), tz));
  g.add(smd('soic', ...P(-9, -1), top, { w: 9.9, d: 3.9, h: 1.5, n: 16, marking: ['EFM8BB1', '2338'] }));
  g.add(smd('soic', ...P(-9, 5.2), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM324'] }));
  const xt = new THREE.Group();
  xt.add(at(rbox(mm(3.2), mm(0.8), mm(2.5), M.nickel(), mm(0.1)), 0, mm(0.4), 0));
  xt.position.set(...[P(-2.5, 4.6)[0], top, P(-2.5, 4.6)[1]]);
  g.add(xt);
  for (const [lx, lz] of [[-14, -6], [-14, -4], [-14, 2], [0.5, 2], [10, 3.6], [12, 3.6]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  for (const [lx, lz] of [[-3, -6.4], [10, -0.5], [12, -0.5]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  // elektrolitik (SMD, 47 µF)
  const [ex, ez] = P(-15.8, -8.2);
  g.add(at(rbox(mm(5.3), mm(0.8), mm(5.3), pbr(0x1a1b1e, { rough: 0.5 }), mm(0.2)), ex, top + mm(0.4), ez));
  g.add(at(cylY(mm(2.5), mm(2.5), mm(5.2), M.alu(), 24), ex, top + mm(3.4), ez));
  g.add(at(cylY(mm(1.6), mm(1.6), mm(0.05), pbr(0x1f2e66, { rough: 0.4 }), 16), ex - mm(0.8), top + mm(6.03), ez));
  // XH-2.54 2 kutuplu beyaz konnektör + sonda kablosu
  const [hx, hz] = P(12.2, -10.6);
  g.add(at(rbox(mm(7.5), mm(7), mm(5.8), M.cream(), mm(0.3)), hx, top + mm(3.5), hz));
  g.add(at(rbox(mm(6.6), mm(5.8), mm(4.4), M.white(), mm(0.4)), hx, top + mm(5.5), hz - mm(2.6)));
  const cable = pbr(0x16171a, { rough: 0.55 });
  const pz = hz - mm(32);
  const py = mm(11.5);
  g.add(wirePath([[hx, top + mm(6), hz - mm(5)], [hx, top + mm(6), hz - mm(12)], [hx - mm(10), py, pz + mm(16)], [hx - mm(14), py, pz + mm(9)]], mm(2), cable, 12));
  // sonda: Ø 22 × 26 mm siyah gövde, alüminyum ön yüz, bağlama somunu; −z’ye bakar
  const probe = new THREE.Group();
  probe.add(at(cylZ(mm(11), mm(18), pbr(0x1b1c1f, { rough: 0.45 }), 40), 0, 0, 0));
  probe.add(at(cylZ(mm(10.6), mm(0.8), M.alu(), 40), 0, 0, -mm(9.3)));
  probe.add(at(cylZ(mm(12.5), mm(4), pbr(0x26272b, { rough: 0.5 }), 6), 0, 0, mm(6)));
  probe.add(at(cylZ(mm(9), mm(8), pbr(0x1b1c1f, { rough: 0.45 }), 32), 0, 0, mm(12)));
  probe.add(at(cylZ(mm(2.6), mm(6), pbr(0x101113, { rough: 0.4 }), 16), 0, 0, mm(18)));
  probe.position.set(hx - mm(14), py, pz - mm(12));
  g.add(probe);
  return g;
}

// ---------------------------------------------------------------- SEN0189 bulanıklık

function sen0189(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 38,
    d: 28,
    color: 'blue',
    labels: ['A', '+', '−'],
    holes: [[-15.5, -10.5, 1.6], [15.5, -10.5, 1.6], [-15.5, 7, 1.6], [15.5, 7, 1.6]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'DFRobot', L(-7.5), L(-11), 1.2);
      silkText(ctx, S, 'Turbidity Sensor', L(4), L(-11), 0.95);
      silkText(ctx, S, 'A', L(-9.6), L(-2.2), 1.1);
      silkText(ctx, S, 'D', L(-3.2), L(-2.2), 1.1);
    },
  });
  // A/D sürgülü anahtar
  const [wx, wz] = P(-6.4, 1.2);
  g.add(at(rbox(mm(8.6), mm(3.5), mm(3.6), M.black(), mm(0.2)), wx, top + mm(1.75), wz));
  g.add(at(rbox(mm(1.6), mm(1.6), mm(1.4), M.white(), mm(0.2)), wx - mm(2), top + mm(4.2), wz));
  g.add(trim3362(...P(6, 3), top));
  g.add(smd('soic', ...P(-6, 7.4), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM358'] }));
  for (const [lx, lz] of [[1, 7], [1, 9], [10.6, 8.4], [-11.4, 5]]) g.add(r0603(...P(lx, lz), top));
  g.add(ledChip(...P(12.4, 10.4), top, 0x2ad14a));
  // sonda konnektörü (XH-3) ve kablo
  const [hx, hz] = P(9, -7.6);
  g.add(at(rbox(mm(10), mm(7), mm(5.8), M.cream(), mm(0.3)), hx, top + mm(3.5), hz));
  // sonda: siyah kapak Ø 26 + şeffaf beyaz gövde, iki bacak arasında ölçüm boşluğu; kartın yanında dik durur
  const sx = hx + mm(26);
  const sz = hz - mm(8);
  const cap = pbr(0x18191b, { rough: 0.5 });
  const shell = pbr(0xe7ece8, { rough: 0.25, clearcoat: 0.6, opacity: 0.92 });
  g.add(at(cylY(mm(13), mm(13), mm(9), cap, 36), sx, mm(33), sz));
  g.add(at(cylY(mm(12.4), mm(12.4), mm(10), shell, 36), sx, mm(24), sz));
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(mm(12.4), mm(12.4), mm(19), 36, 1, false, s > 0 ? 0.35 : PI + 0.35, PI - 0.7), shell);
    g.add(at(leg, sx, mm(9.5), sz));
  }
  g.add(at(cylY(mm(2.2), mm(2.2), mm(5), cap, 14), sx, mm(40), sz));
  g.add(wirePath([[sx, mm(42), sz], [sx, mm(46), sz + mm(3)], [hx + mm(6), mm(16), hz - mm(3)], [hx, top + mm(7), hz - mm(2)]], mm(1.6), pbr(0x16171a, { rough: 0.55 }), 12));
  return g;
}

// ---------------------------------------------------------------- PH-4502C

function ph4502c(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 42,
    d: 32,
    color: 'blue',
    labels: ['To', 'Do', 'Po', 'G', 'G', 'V+'],
    holes: [[-18, -13, 1.6], [18, -13, 1.6], [-18, 8, 1.6], [18, 8, 1.6]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'PH-4502C', L(-8), L(4.6), 1.3);
      silkText(ctx, S, 'pH LIMIT', L(10.5), L(-2.6), 0.85);
      silkText(ctx, S, 'OFFSET', L(10.5), L(4.4), 0.85);
      trace(ctx, S, [[L(-1.27), L(14.4)], [L(-1.27), L(10)], [L(-6), L(6)]], 0.4);
      trace(ctx, S, [[L(6.35), L(14.4)], [L(6.35), L(9)], [L(3), L(4)]], 0.5);
    },
  });
  // BNC dişi konnektör (nikel, bayonet pimli), kartın uzak kenarında, −z’ye bakar
  const [bx, bz] = P(-8, -8);
  g.add(at(rbox(mm(11.5), mm(10), mm(11.5), M.nickel(), mm(0.4)), bx, top + mm(5), bz));
  const bnc = new THREE.Group();
  bnc.add(at(cylZ(mm(4.8), mm(9), M.nickel(), 32), 0, 0, -mm(4.5)));
  bnc.add(at(cylZ(mm(3.2), mm(0.4), pbr(0xefede6, { rough: 0.5 }), 24), 0, 0, -mm(9.1)));
  bnc.add(at(cylZ(mm(0.55), mm(0.6), M.gold(), 12), 0, 0, -mm(9.2)));
  for (const s of [-1, 1]) bnc.add(at(cylX(mm(0.6), mm(1.6), M.nickel(), 10), s * mm(5.4), 0, -mm(6.5)));
  bnc.position.set(bx, top + mm(5.5), bz - mm(5.75));
  g.add(bnc);
  // iki mavi çok turlu trimpot (3296W), TLC4502 ve LM358, güç ve limit LED’leri
  for (const lz of [-0.4, 7]) {
    const [tx, tz] = P(10.5, lz);
    g.add(at(rbox(mm(9.5), mm(10), mm(4.8), pbr(0x1f5fbf, { rough: 0.5 }), mm(0.4)), tx, top + mm(5), tz));
    g.add(at(cylX(mm(1.1), mm(0.8), M.brass(), 14), tx - mm(5.1), top + mm(8.2), tz));
  }
  g.add(smd('soic', ...P(-6, -0.6), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['TLC4502', 'I'] }));
  g.add(smd('soic', ...P(1.6, -0.6), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM358'] }));
  const pwr = ledChip(...P(-16, 1), top, 0xff2a2a, PI / 2);
  const det = ledChip(...P(-16, 4), top, 0xff2a2a, PI / 2);
  g.add(pwr, det);
  for (const [lx, lz] of [[-11.6, 2.2], [-11.6, 4.2], [-2.2, 3.6], [-0.2, 3.6], [4.6, 3.6], [-14, -5]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  for (const [lx, lz] of [[-12, -1], [5, -4]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  // sonda kablosu (BNC fişi + siyah kablo, kesik gösterim)
  const plug = new THREE.Group();
  plug.add(at(cylZ(mm(5.5), mm(8), M.nickel(), 28), 0, 0, 0));
  plug.add(at(cylZ(mm(3.4), mm(10), pbr(0x18191b, { rough: 0.5 }), 20), 0, 0, -mm(9)));
  plug.position.set(bx, top + mm(5.5), bz - mm(15));
  g.add(plug);
  g.add(wirePath([[bx, top + mm(5.5), bz - mm(23)], [bx, top + mm(5.5), bz - mm(30)], [bx + mm(6), mm(2.2), bz - mm(40)], [bx + mm(16), mm(2.2), bz - mm(44)]], mm(1.6), pbr(0x16171a, { rough: 0.55 }), 12));
  Object.assign(g.userData, { pwr, det });
  return g;
}

// ---------------------------------------------------------------- ZMPT101B

/** 49 × 19 mm mavi kart: ZMPT101B transformatörü, 3296 trimpot, LM358; bir uçta klemens, diğerinde başlık */
function zmpt101b(c) {
  const pins = T(c);
  const cx = (pins[0][0] + pins[3][0]) / 2 - mm(0.6);
  const cz = 0;
  const { g, top, P, BY } = freeBoard(c, {
    w: 49,
    d: 19.5,
    cx,
    cz,
    color: 'blue',
    hdr: [0, 1, 2],
    holes: [[-21.5, -6.8, 1.5], [21.5, -6.8, 1.5], [-21.5, 6.8, 1.5], [21.5, 6.8, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'ZMPT101B', L(-1), L(-7.6), 1.2);
      silkText(ctx, S, 'AC', L(-16.5), L(-7.9), 1);
      silkText(ctx, S, 'VCC OUT GND', L(23.2), 0, 0.8, { rot: -PI / 2 });
    },
  });
  // klemens: 2 kutup, 5,08 mm, uçlar L/N terminallerinde; vida delikleri −x’e bakar
  const [lx, lz] = pins[3];
  const st = screwTerminal(2, 0, 0, 0, { color: 0x1f6fd1, dir: 1 });
  st.rotation.y = -PI / 2;
  st.position.set(lx + mm(0.6), top, lz);
  g.add(st);
  for (const [x, z] of [pins[3], pins[4]]) {
    g.add(at(cylY(mm(0.5), mm(0.5), BY, M.tin(), 10), x, BY / 2, z));
    g.add(at(lathe([[mm(1.1), 0], [mm(0.9), mm(0.3)], [mm(0.5), mm(0.8)]], M.solder(), 14), x, BY - mm(0.01), z));
  }
  // ZMPT101B transformatörü: ≈ 18 × 15 × 11 mm mavi plastik gövde, yazılı
  const [zx, zz] = P(-2, 0.4);
  g.add(at(rbox(mm(18), mm(11), mm(15), pbr(0x2b5aa8, { rough: 0.55 }), mm(0.8)), zx, top + mm(5.5), zz));
  g.add(at(ptext(['ZMPT101B', '2mA:2mA'], mm(14), mm(7), { color: '#e9eef7', opacity: 0.85 }), zx, top + mm(11.01), zz));
  // 3296W trimpot ve LM358
  const [tx, tz] = P(9.5, -4.2);
  g.add(at(rbox(mm(9.5), mm(10), mm(4.8), pbr(0x1f5fbf, { rough: 0.5 }), mm(0.4)), tx, top + mm(5), tz));
  g.add(at(cylY(mm(1.1), mm(1.1), mm(0.8), M.brass(), 14), tx - mm(3.2), top + mm(10.4), tz));
  g.add(smd('soic', ...P(10.5, 4.2), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM358'] }));
  for (const [x2, z2] of [[14.6, -6.6], [16.6, -6.6], [14.6, 7], [16.6, 7]]) g.add(r0603(...P(x2, z2), top));
  for (const [x2, z2] of [[-14.6, 4.6], [-14.6, -4.6]]) g.add(at(rbox(mm(6.4), mm(2.3), mm(3.2), pbr(0x1b4fa3, { rough: 0.45 }), mm(0.6)), ...[P(x2, z2)[0], top + mm(1.15), P(x2, z2)[1]]));
  const led = ledChip(...P(19, -7), top, 0xff2a2a);
  g.add(led);
  g.userData.led = led;
  return g;
}

// ---------------------------------------------------------------- SCT-013 kıskaç

/** Siyah kıskaç (≈ 31 × 49 × 23 mm), Ø 13 mm açıklık; içinden geçen kahverengi iletken I+ → I−; çıkış kablosu önde */
function sct013(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const [ipx, ipz] = pins[0];
  const [imx] = pins[1];
  const cx = (ipx + imx) / 2;
  const hy = mm(34); // açıklık merkezinin yüksekliği
  const body = pbr(0x18191c, { rough: 0.5 });
  // dış hat (z–y düzleminde), açıklık deliği; kalınlık x boyunca
  const W = mm(31);
  const outline = [
    ...roundRectPts(W, mm(49), mm(6)).map(([x, z]) => [x, -z]),
  ];
  const clamp = extrudeXY(outline, mm(23), body, [circleXY(0, hy - mm(24.5), mm(6.5))], 0);
  clamp.rotation.y = PI / 2;
  g.add(at(clamp, cx, mm(24.5), ipz));
  // ayrılma çizgisi (üst kısım açılır) ve kilit dili
  g.add(at(rbox(mm(23.4), mm(0.5), W + mm(0.4), pbr(0x060607, { rough: 0.9 }), 0), cx, mm(34), ipz));
  g.add(at(rbox(mm(8), mm(6), mm(4), body, mm(1)), cx, mm(38), ipz - W / 2 - mm(1.5)));
  // yan etiket (beyaz baskı)
  const lab = vtext(mm(20), mm(16), (ctx, Wc, Hc) => lines(ctx, Wc, Hc, ['YHDC', `SCT-013-${c.props.model || '030'}`, c.props.model === '000' ? '100A:50mA' : c.props.model === '005' ? '5A:1V' : '30A:1V'], { color: '#e9e9e4', scale: 0.62 }), { opacity: 0.9 });
  lab.rotation.y = PI / 2;
  g.add(at(lab, cx + mm(11.55), mm(15), ipz));
  // içinden geçen iletken: kahverengi Ø 3,2 mm, uçları soyulmuş
  const wm = wireMat('brown');
  g.add(wirePath([[ipx, mm(5), ipz], [ipx, mm(14), ipz], [ipx + mm(4), hy, ipz], [imx - mm(4), hy, ipz], [imx, mm(14), ipz], [imx, mm(5), ipz]], mm(1.6), wm, 24));
  for (const x of [ipx, imx]) g.add(at(cylY(mm(0.8), mm(0.8), mm(5), M.copper(), 10), x, mm(2.5), ipz));
  // çıkış kablosu: kıskacın altından +z’ye, 3,5 mm jak yerine soyulmuş iki uç (kırmızı tip, siyah gövde)
  const cab = pbr(0x16171a, { rough: 0.55 });
  const [ox, oz] = pins[2];
  const [kx] = pins[3];
  const sy = mm(8);
  g.add(at(cylZ(mm(2.6), mm(6), body, 18), cx, sy, ipz + W / 2 + mm(2)));
  g.add(wirePath([[cx, sy, ipz + W / 2 + mm(4)], [cx, sy, oz - mm(18)], [(ox + kx) / 2, mm(6), oz - mm(9)]], mm(1.75), cab, 12));
  leadsTo(g, [pins[2], pins[3]], [(ox + kx) / 2, mm(6), oz - mm(9)], ['red', 'black'], { lift: mm(6), dz: mm(2), r: mm(0.5) });
  return g;
}

// ---------------------------------------------------------------- CCS811 (CJMCU-811)

function ccs811(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 21,
    d: 15.5,
    color: 'blue',
    holes: holes2(21, -4.6, 1.5),
    draw: (ctx, S) => {
      silkText(ctx, S, 'CJMCU-811', 0, L(-6.4), 0.9);
      silkText(ctx, S, 'CCS811', 0, L(-0.2), 0.9);
    },
  });
  // CCS811: LGA-10 2,7 × 4,0 × 1,1 mm; koyu gri gövde, üstte yuvarlak gaz penceresi
  const [sx, sz] = P(0, -3);
  g.add(at(rbox(mm(4), mm(1.1), mm(2.7), pbr(0x2c2e33, { rough: 0.5 }), mm(0.1)), sx, top + mm(0.55), sz));
  g.add(at(cylY(mm(0.75), mm(0.75), mm(0.04), pbr(0x9c9a8f, { rough: 0.85 }), 18), sx - mm(0.6), top + mm(1.11), sz));
  g.add(at(ptext(['CCS811'], mm(1.8), mm(0.6), { color: '#a9abb0', opacity: 0.8 }), sx + mm(1), top + mm(1.11), sz));
  for (const [lx, lz] of [[-5.6, -3], [5.6, -3], [-3.6, 2.2], [3.6, 2.2]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  for (const lx of [-1.2, 1.2]) g.add(r0603(...P(lx, 2.2), top, PI / 2));
  return g;
}

const sensorLeds = (obj, c, r) => {
  const ud = obj.userData;
  const on = (r?.V || 0) > 2.5;
  setLed(ud.pwr, on);
  setLed(ud.det, on && !!r?.detect);
};

export const MODELS = {
  bme280: { build: bme280 },
  sht31: { build: sht31 },
  aht20: { build: aht20 },
  bmp180: { build: bmp180 },
  max30102: { build: max30102 },
  mpu9250: { build: mpu9250 },
  as5600: { build: as5600 },
  apds9960: { build: apds9960 },
  gp2y1010: { build: gp2y1010 },
  mq3: { build: mq3, update: sensorLeds },
  jsnsr04t: { build: jsnsr04t },
  sen0189: { build: sen0189 },
  ph4502c: {
    build: ph4502c,
    update(obj, c, r) {
      const on = (r?.V || 0) > 2.5;
      setLed(obj.userData.pwr, on);
      setLed(obj.userData.det, on && Number(c.props.ph) > Number(c.props.limit));
    },
  },
  zmpt101b: {
    build: zmpt101b,
    update(obj, c, r) {
      setLed(obj.userData.led, (r?.V || 0) > 2.5);
    },
  },
  sct013: { build: sct013 },
  ccs811: { build: ccs811 },
};
