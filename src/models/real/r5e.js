// r5e: güç ve haberleşme modüllerinin gerçek ölçülü 3B modelleri.
// XL6009 / XL4015 / MP1584 DC-DC kartları, 2S-3S BMS, MB102 breadboard besleme, CN3791 güneş şarj, 3 haneli panel voltmetre,
// USB-TTL (CH340G / CP2102), MAX485, HC-12, Ra-02 LoRa, ESP-01, SIM800L, BSS138 seviye dönüştürücü, TCA9548A, PCF8574, MCP2515.
// Ölçüler yaygın klon kartlardan (mm); terminal konumları parça tanımlarından okunur, pinler terminalde y = 0'da biter.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, lathe, wirePath, pcb, silkText, silkPad, trace, headerDown, smd, crystalHC49, screwTerminal, electrolyticCan, maleHeaderUp, femaleHeader } from './kit.js';
import { ledChip, setLed, r0603, c0603, ptext, trim3362 } from './newparts.js';
import { localTerminals } from '../../parts/index.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const NAMES = (c) => localTerminals(c).map((p) => p.name);
const PI = Math.PI;
const BY = mm(2.5); // kart alt yüzü (başlık plastiği üstünde)
const TOP = BY + mm(1.6);

// ---------------------------------------------------------------- ortak yardımcılar

/** Elektrolitik kondansatör / kristal: userData boşaltılır ki statik birleştirmeye girsin */
const plain = (g) => {
  g.userData = {};
  return g;
};
const ecap = (uF, V, o) => plain(electrolyticCan(uF, V, o));
const xtal = (label, o) => plain(crystalHC49(label, o));

/**
 * Kart: (cx, cz) merkezli w × d mm baskı devre; pins: başlık / lehim bacağı inecek terminaller.
 * pads: true → yuvarlak pedler + başlık; labels: [[metin, lx, lz, h]] kart-yerel mm.
 * Dönüş { g, P(lx, lz) → [x, z] dünya, top }
 */
function board(c, { w, d, cx = 0, cz = 0, color = 'blue', holes = [], pins = T(c), housing = true, gold = true, padLabels = null, draw }) {
  const g = new THREE.Group();
  const W = mm(w);
  const D = mm(d);
  const px = Math.min(150, 600 / Math.max(W, D));
  const b = pcb(W, D, {
    color,
    px,
    holes: holes.map(([x, z, r]) => [mm(x), mm(z), mm(r)]),
    draw: (ctx, S) => {
      if (draw) draw(ctx, S, (lx) => mm(lx));
      pins.forEach(([x, z], i) => silkPad(ctx, S, x - cx, z - cz, 0.9, i === 0));
      if (padLabels) padLabels.forEach(([t, x, z, h = 1]) => silkText(ctx, S, t, x - cx, z - cz, h));
    },
  });
  b.position.set(cx, BY, cz);
  g.add(b);
  if (pins.length) g.add(headerDown(pins, BY, { housing, gold }));
  const sm = M.solder();
  for (const [x, z] of pins) g.add(at(lathe([[mm(0.95), 0], [mm(0.8), mm(0.25)], [mm(0.42), mm(0.75)], [mm(0.33), mm(0.8)]], sm, 14), x, TOP, z));
  const P = (lx, lz) => [cx + mm(lx), cz + mm(lz)];
  return { g, P, top: TOP };
}

/** Kanvas serigrafisi: mm cinsinden kart-yerel noktalarla yazı */
const st = (ctx, S, t, lx, lz, h = 1, o) => silkText(ctx, S, t, mm(lx), mm(lz), h, o);

/** TO-263 (D²PAK) güç entegresi: 10 × 9 × 4,4 mm gövde + arkada kalaylı soğutma tabı + 5 bacak */
function to263(x, z, y, marking, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(10), mm(4.4), mm(9), M.epoxy(), mm(0.3)), 0, mm(2.2), 0));
  g.add(at(rbox(mm(10.4), mm(0.5), mm(3.2), M.tin(), mm(0.1)), 0, mm(0.25), -mm(5.6)));
  const tm = M.tin();
  for (let i = 0; i < 5; i++) g.add(at(rbox(mm(0.8), mm(0.5), mm(3.2), tm, 0), (i - 2) * mm(1.7), mm(0.4), mm(5.8)));
  g.add(at(ptext(marking, mm(8), mm(5), { color: '#c4c7cc', opacity: 0.85 }), 0, mm(4.41), mm(0.5)));
  g.position.set(x, y, z);
  g.rotation.y = rot;
  return g;
}

/** Ekranlı güç bobini (CD / SMD drum): w × w × h mm, üstte endüktans kodu */
function powerInductor(x, z, y, w, h, code, color = 0x26272a) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(w), mm(h), mm(w), pbr(color, { rough: 0.55 }), mm(0.8)), 0, mm(h / 2), 0));
  g.add(at(ptext([code], mm(w * 0.5), mm(w * 0.3), { color: '#e2e2e2' }), 0, mm(h) + mm(0.01), 0));
  g.position.set(x, y, z);
  return g;
}

/** 3296W çok turlu trimpot (9,5 × 4,8 × 10 mm), pirinç vida −x yönünde */
function trim3296(x, z, y, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(9.5), mm(10), mm(4.8), pbr(0x2457c9, { rough: 0.45 }), mm(0.4)), 0, mm(5), 0));
  g.add(at(cylX(mm(1.1), mm(1.6), M.brass(), 16), -mm(5.4), mm(8.4), 0));
  g.position.set(x, y, z);
  g.rotation.y = rot;
  return g;
}

/** 2 kutuplu vida klemensi, kutuplar z yönünde (z0'dan z0 + pitch'e), kablo girişi dir = −1: −x, +1: +x */
function termBlockZ(x, z0, y, dir = -1, n = 2) {
  const g = screwTerminal(n, 0, 0, 0, { dir: 1 });
  const h = new THREE.Group();
  h.add(g);
  // dir −1: y ekseninde +90° (giriş −x'e, kutuplar −z'ye) → ters çevirip z0'dan +z'ye diz
  h.rotation.y = dir < 0 ? PI / 2 : -PI / 2;
  const wrap = new THREE.Group();
  wrap.add(h);
  if (dir < 0) h.position.z = mm(5.08) * (n - 1); // +90°: kutuplar −z'ye gider, başlangıcı kaydır
  wrap.position.set(x, y, z0);
  return wrap;
}

/** 3 pinli başlık + jumper kapağı (pos: 0 sol iki pin, 1 sağ iki pin), x yönünde */
function jumper3(x, z, y, pos = 0, cap = 0x1b1c1f, rot = 0) {
  const g = new THREE.Group();
  g.add(maleHeaderUp(3, -mm(2.54), 0, 0, { gold: true }));
  g.add(at(rbox(mm(5), mm(6), mm(2.5), pbr(cap, { rough: 0.5 }), mm(0.3)), (pos ? 1 : -1) * mm(1.27), mm(3.2) + mm(2.7), 0));
  g.position.set(x, y, z);
  g.rotation.y = rot;
  return g;
}

/** Sarmal yay anten (bakır tel), eksen y, taban (x, y, z) */
function helixAntenna(x, z, y, { turns = 10, r = 2.6, h = 11, axis = 'y', mat } = {}) {
  const pts = [];
  const n = turns * 14;
  for (let i = 0; i <= n; i++) {
    const a = (i / 14) * 2 * PI;
    const t = (i / n) * mm(h);
    const p = [mm(r) * Math.cos(a), t, mm(r) * Math.sin(a)];
    pts.push(axis === 'y' ? p : [p[1], p[0], p[2]]);
  }
  const g = new THREE.Group();
  g.add(wirePath(pts, mm(0.35), mat || M.copper(), 6));
  g.position.set(x, y, z);
  return g;
}

/** u.FL (IPEX) koaksiyel konnektör */
function ufl(x, z, y) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(3), mm(0.5), mm(3), pbr(0xece9e0, { rough: 0.5 }), mm(0.1)), 0, mm(0.25), 0));
  g.add(at(cylY(mm(1), mm(1), mm(1.2), M.gold(), 18), 0, mm(1.1), 0));
  g.position.set(x, y, z);
  return g;
}

// ---------------------------------------------------------------- XL6009 yükseltici (43 × 21 mm)

function xl6009(c) {
  const { g, P, top } = board(c, {
    w: 43,
    d: 21,
    color: 'blue',
    housing: false,
    gold: false,
    holes: [[-18.5, -7.5, 1.5], [18.5, 7.5, 1.5]],
    draw: (ctx, S) => {
      st(ctx, S, 'IN+', -14.5, -7.6, 1.2);
      st(ctx, S, 'IN−', -14.5, 7.6, 1.2);
      st(ctx, S, 'OUT+', 13.6, -7.6, 1.2);
      st(ctx, S, 'OUT−', 13.6, 7.6, 1.2);
      st(ctx, S, 'XL6009 DC-DC', 0, 9.2, 1.0);
      trace(ctx, S, [[mm(-17.8), mm(7.6)], [mm(17.8), mm(7.6)]], 1.6);
    },
  });
  g.add(to263(...P(-7, -1.5), top, ['XL6009E1', 'XLSEMI']));
  g.add(powerInductor(...P(4.5, -2.5), top, 12, 7, '470'));
  g.add(smd('chip', ...P(-2.5, 6), top, { w: 4.3, d: 2.6, h: 2.1, color: 0x1a1a1c, endColor: 0xbfc3c8 })); // SS34 (SMA)
  for (const [lx, lz] of [[-14.5, 2], [14.5, 2]]) {
    const cap = ecap(220, 35, { lift: 0 });
    cap.position.set(...[P(lx, lz)[0], top, P(lx, lz)[1]]);
    g.add(cap);
  }
  g.add(trim3296(...P(10, 6.2), top));
  g.add(c0603(...P(-1, -6.5), top));
  g.add(r0603(...P(1, -6.5), top));
  return g;
}

// ---------------------------------------------------------------- XL4015 5 A CC/CV (51 × 26 mm)

function xl4015(c) {
  const { g, P, top } = board(c, {
    w: 51,
    d: 26,
    color: 'blue',
    housing: false,
    gold: false,
    holes: [[-22.5, -10, 1.5], [22.5, 10, 1.5]],
    draw: (ctx, S) => {
      st(ctx, S, 'IN+', -18.3, -7.6, 1.2);
      st(ctx, S, 'IN−', -18.3, 7.6, 1.2);
      st(ctx, S, 'OUT+', 17.4, -7.6, 1.2);
      st(ctx, S, 'OUT−', 17.4, 7.6, 1.2);
      st(ctx, S, 'CV', 1.5, -11.6, 1.1);
      st(ctx, S, 'CC', 13.5, -11.6, 1.1);
      st(ctx, S, 'CHARGE', -4, 11.6, 0.9);
      st(ctx, S, 'FULL', 3.5, 11.6, 0.9);
      st(ctx, S, 'XL4015 5A', -9, -11.4, 1.0);
    },
  });
  g.add(to263(...P(-9.5, -1), top, ['XL4015E1', 'XLSEMI']));
  g.add(powerInductor(...P(4, 1.5), top, 12, 7, '330'));
  g.add(smd('chip', ...P(-9.5, 9), top, { w: 7, d: 6, h: 2.3, color: 0x1a1a1c, endColor: 0xbfc3c8 })); // SS54 (SMC)
  g.add(smd('soic', ...P(13, 3), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM358'] }));
  g.add(smd('chip', ...P(13, -3), top, { w: 6.3, d: 3.2, h: 0.6, color: 0x141414 })); // 2512 şönt R050
  for (const [lx, lz] of [[-19, 1], [19, 1]]) {
    const cap = ecap(220, 50, { lift: 0 });
    cap.position.set(P(lx, lz)[0], top, P(lx, lz)[1]);
    g.add(cap);
  }
  g.add(trim3296(...P(1.5, -8), top));
  g.add(trim3296(...P(12.5, -8), top));
  const ledCC = ledChip(...P(-4, 9.6), top, 0xff2020);
  const ledF = ledChip(...P(3.5, 9.6), top, 0x2d6bff);
  g.add(ledCC, ledF);
  g.userData.leds = { cc: ledCC, full: ledF };
  return g;
}

// ---------------------------------------------------------------- MP1584 mini düşürücü (22 × 17 mm)

function mp1584(c) {
  const { g, P, top } = board(c, {
    w: 22,
    d: 17,
    color: 'green',
    housing: false,
    gold: false,
    draw: (ctx, S) => {
      st(ctx, S, 'IN+', -7.6, -2.6, 0.9);
      st(ctx, S, 'GND', -7.6, 2.6, 0.9);
      st(ctx, S, 'OUT+', 7.6, -2.6, 0.9);
      st(ctx, S, 'GND', 7.6, 2.6, 0.9);
    },
  });
  g.add(smd('soic', ...P(-1.5, 3.8), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['MP1584', 'EN'], rot: PI / 2 }));
  g.add(powerInductor(...P(1.5, -2.5), top, 6, 4.5, '100'));
  g.add(smd('chip', ...P(3.3, 4.8), top, { w: 4.3, d: 2.6, h: 2.1, color: 0x1a1a1c, endColor: 0xbfc3c8, rot: PI / 2 }));
  for (const [lx, lz] of [[-5, -2.5], [-5, 2.5], [5.2, 0]]) g.add(smd('chip', ...P(lx, lz), top, { w: 3.2, d: 1.6, h: 1.4, color: 0xb08a58, rot: PI / 2 }));
  g.add(trim3362(...P(6.5, -5.4), top));
  return g;
}

// ---------------------------------------------------------------- 2S / 3S BMS

function bms(c) {
  const pins = T(c);
  const names = NAMES(c);
  const { g, P, top } = board(c, {
    w: 42,
    d: 16,
    cz: pins[0][1] - mm(6),
    color: 'green',
    housing: false,
    gold: false,
    draw: (ctx, S) => {
      pins.forEach(([x], i) => st(ctx, S, names[i], x * 5.08, 2.8, 1.1));
      st(ctx, S, `${c.props.cells === 3 || Number(c.props.cells) === 3 ? '3S' : '2S'} 10A BMS`, -8, -4.4, 1.1);
    },
  });
  // pedler büyük, kalaylı (kablolar lehimlenir)
  const tm = M.solder();
  for (const [x, z] of pins) g.add(at(rbox(mm(3.4), mm(0.12), mm(3), tm, mm(0.2)), x, top + mm(0.06), z));
  for (let i = 0; i < 4; i++) g.add(smd('tssop', ...P(-9 + i * 7, -0.4), top, { w: 3, d: 4.4, h: 1.0, n: 8, marking: ['8205A'], rot: PI / 2 }));
  const n = Number(c.props.cells) === 3 ? 3 : 2;
  for (let i = 0; i < n; i++) g.add(smd('sot23', ...P(15, -4.5 + i * 3), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['2120'] }));
  for (let i = 0; i < 6; i++) g.add(r0603(...P(-14 + i * 3.4, -5.2), top));
  return g;
}

// ---------------------------------------------------------------- MB102 breadboard güç modülü

function mb102(c) {
  const pins = T(c);
  const xP = pins[0][0];
  const cx = xP - mm(10.5);
  const { g, P, top } = board(c, {
    w: 33,
    d: 53,
    cx,
    color: 'red',
    gold: true,
    draw: (ctx, S) => {
      st(ctx, S, 'MB102', -4, 0, 2);
      st(ctx, S, 'Breadboard Power Supply', -4, 3.2, 0.9);
      st(ctx, S, '5V  OFF  3.3V', 2.8, -16.8, 0.9);
      st(ctx, S, '5V  OFF  3.3V', 2.8, 16.8, 0.9);
      st(ctx, S, '+', 13.5, -19, 1.6);
      st(ctx, S, '−', 13.5, -24, 1.6);
      st(ctx, S, '+', 13.5, 19, 1.6);
      st(ctx, S, '−', 13.5, 24, 1.6);
    },
  });
  // DC barrel jak (5,5 × 2,1) ve USB-A dişi: −x kenarından taşar
  const [jx, jz] = P(-13, -9);
  g.add(at(rbox(mm(14), mm(11), mm(9), M.black(), mm(0.6)), jx, top + mm(5.5), jz));
  g.add(at(cylX(mm(3.2), mm(0.3), pbr(0x0a0a0a, { rough: 0.9 }), 24), jx - mm(7.05), top + mm(6.3), jz));
  g.add(at(cylX(mm(1.05), mm(1), M.nickel(), 12), jx - mm(6.8), top + mm(6.3), jz));
  const [ux, uz] = P(-12, 8);
  g.add(at(rbox(mm(14), mm(7), mm(13.2), M.nickel(), mm(0.3)), ux, top + mm(3.5), uz));
  g.add(at(rbox(mm(0.4), mm(5), mm(11), pbr(0x0c0c0d, { rough: 0.8 }), 0), ux - mm(7), top + mm(3.5), uz));
  g.add(at(rbox(mm(0.5), mm(1.8), mm(9), M.white(), 0), ux - mm(6.8), top + mm(3.7), uz));
  // kilitli basma anahtar (8,5 × 8,5)
  const [sx, sz] = P(-2, -12);
  g.add(at(rbox(mm(8.5), mm(9), mm(8.5), M.black(), mm(0.4)), sx, top + mm(4.5), sz));
  const knob = at(rbox(mm(4), mm(3), mm(4), pbr(0xd9d9d6, { rough: 0.5 }), mm(0.3)), sx, top + mm(10), sz);
  g.add(knob);
  // AMS1117-5.0 ve -3.3 (SOT-223)
  g.add(smd('soic', ...P(3, -4), top, { w: 6.5, d: 3.5, h: 1.6, n: 6, marking: ['AMS1117', '5.0'] }));
  g.add(smd('soic', ...P(3, 6.5), top, { w: 6.5, d: 3.5, h: 1.6, n: 6, marking: ['AMS1117', '3.3'] }));
  for (const [lx, lz] of [[-4, 1], [-4, 4]]) g.add(smd('chip', ...P(lx, lz), top, { w: 3.5, d: 2.8, h: 1.9, color: 0xd59a20, endColor: 0xbfc3c8 }));
  // ray seçme jumperları
  const ja = jumper3(...P(2.8, -19.5), top, 0, 0xe6c21a);
  const jb = jumper3(...P(2.8, 19.5), top, 1, 0xe6c21a);
  g.add(ja, jb);
  // çıkış pinleri (üstte 2 × 4)
  g.add(maleHeaderUp(4, P(-9, -3.8)[0], P(-9, -3.8)[1], top, { rows: 2 }));
  const led = ledChip(...P(-3.5, -18), top, 0x22e05a);
  g.add(led);
  g.userData.led = led;
  return g;
}

// ---------------------------------------------------------------- CN3791 güneş şarj (MPPT)

function cn3791(c) {
  const pins = T(c);
  const { g, P, top } = board(c, {
    w: 40,
    d: 26,
    color: 'blue',
    gold: false,
    housing: false,
    holes: [[-17, -10, 1.5], [17, 10, 1.5]],
    draw: (ctx, S) => {
      st(ctx, S, 'SOLAR', -12.7, -6, 1.0);
      st(ctx, S, 'BAT', 12.7, -6, 1.0);
      st(ctx, S, '+', -9, -2.5, 1.3);
      st(ctx, S, '−', -9, 2.5, 1.3);
      st(ctx, S, '+', 9, -2.5, 1.3);
      st(ctx, S, '−', 9, 2.5, 1.3);
      st(ctx, S, 'CN3791 MPPT', 0, 11.2, 1.1);
      st(ctx, S, 'CHRG', -3.5, 8, 0.8);
      st(ctx, S, 'DONE', 3.5, 8, 0.8);
      st(ctx, S, `MPPT ${c.props.vmppt ?? 9}V`, 0, -11.2, 1.0);
    },
  });
  g.add(termBlockZ(pins[0][0], pins[0][1], top, -1));
  g.add(termBlockZ(pins[2][0], pins[2][1], top, 1));
  g.add(smd('tssop', ...P(-2, 3.5), top, { w: 3, d: 4.9, h: 1.0, n: 10, marking: ['CN3791'], rot: PI / 2 }));
  g.add(smd('soic', ...P(-2.5, -5), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['AO4407'] }));
  g.add(powerInductor(...P(4.5, -3.5), top, 10, 5, '220'));
  g.add(smd('chip', ...P(4.5, 3.5), top, { w: 4.3, d: 2.6, h: 2.1, color: 0x1a1a1c, endColor: 0xbfc3c8 })); // SS34
  g.add(smd('chip', ...P(-3, -10.5), top, { w: 6.3, d: 3.2, h: 0.6, color: 0x141414 })); // R060
  const cap = ecap(100, 35, { lift: 0 });
  cap.position.set(P(-6, 7.5)[0], top, P(-6, 7.5)[1]);
  g.add(cap);
  const red = ledChip(...P(-3.5, 9.5), top, 0xff2020);
  const grn = ledChip(...P(3.5, 9.5), top, 0x22e05a);
  g.add(red, grn);
  g.userData.leds = { red, grn };
  return g;
}

// ---------------------------------------------------------------- 3 haneli panel voltmetre (0,36″)

function displayPlane(w, h, pw, ph) {
  const cv = document.createElement('canvas');
  cv.width = pw;
  cv.height = ph;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.rotation.x = -PI / 2;
  m.userData.keep = true;
  m.userData.draw = (fn) => {
    fn(cv.getContext('2d'), cv.width, cv.height);
    tex.needsUpdate = true;
  };
  return m;
}
/** 7 segmentli rakam çizimi: s = '12.3' gibi; nokta önceki rakama aittir */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '' };
function drawSeg(ctx, W, H, text) {
  ctx.fillStyle = '#120404';
  ctx.fillRect(0, 0, W, H);
  const digits = [];
  for (const ch of String(text)) {
    if (ch === '.' && digits.length) digits[digits.length - 1].dp = true;
    else digits.push({ ch, dp: false });
  }
  while (digits.length < 3) digits.unshift({ ch: ' ', dp: false });
  const cw = W / 3;
  const on = '#ff2a1a';
  const off = 'rgba(255,60,40,0.07)';
  digits.slice(-3).forEach((d, i) => {
    const x0 = i * cw + cw * 0.18;
    const w = cw * 0.55;
    const h = H * 0.78;
    const y0 = H * 0.11;
    const t = Math.max(2, w * 0.17);
    const segs = SEG[d.ch] ?? '';
    const sk = w * 0.12;
    const S = {
      a: [x0 + t * 0.6, y0, w - t * 1.2, t],
      b: [x0 + w - t, y0 + t * 0.6, t, h / 2 - t * 0.9],
      c: [x0 + w - t, y0 + h / 2 + t * 0.3, t, h / 2 - t * 0.9],
      d: [x0 + t * 0.6, y0 + h - t, w - t * 1.2, t],
      e: [x0, y0 + h / 2 + t * 0.3, t, h / 2 - t * 0.9],
      f: [x0, y0 + t * 0.6, t, h / 2 - t * 0.9],
      g: [x0 + t * 0.6, y0 + h / 2 - t / 2, w - t * 1.2, t],
    };
    for (const [k, [x, y, ww, hh]] of Object.entries(S)) {
      ctx.fillStyle = segs.includes(k) ? on : off;
      ctx.save();
      ctx.transform(1, 0, -sk / h, 1, sk * ((y + hh / 2 - y0) / h), 0);
      ctx.fillRect(x + sk * 0.5, y, ww, hh);
      ctx.restore();
    }
    ctx.fillStyle = d.dp ? on : off;
    ctx.beginPath();
    ctx.arc(x0 + w + t * 0.9, y0 + h - t / 2, t * 0.55, 0, 2 * PI);
    ctx.fill();
  });
}

function panelvolt(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const z0 = -mm(16);
  const y = mm(4);
  // gövde: 22,5 × 14,5 mm kesit, ön çerçeve 26 × 17,5 mm, toplam derinlik ≈ 10 mm (yatırılmış: ön yüz yukarı)
  const shell = pbr(0x141518, { rough: 0.55 });
  g.add(at(rbox(mm(22.5), mm(7), mm(14.5), shell, mm(0.6)), 0, y - mm(1), z0));
  g.add(at(rbox(mm(26), mm(1.6), mm(17.5), shell, mm(0.8)), 0, y + mm(3.3), z0));
  // yan tırnaklar
  for (const s of [-1, 1]) g.add(at(rbox(mm(0.8), mm(3), mm(6), shell, mm(0.2)), s * mm(11.6), y + mm(0.6), z0));
  // kırmızı filtre cam + 7 segment
  const disp = displayPlane(mm(20), mm(9.2), 300, 138);
  disp.position.set(0, y + mm(4.12), z0);
  g.add(disp);
  g.add(at(rbox(mm(21.5), mm(0.3), mm(10.2), pbr(0x3a0505, { rough: 0.12, clearcoat: 1, opacity: 0.35, transmission: 0 }), mm(0.2)), 0, y + mm(4.0), z0));
  g.userData.disp = disp;
  g.userData.text = null;
  disp.userData.draw((ctx, W, H) => drawSeg(ctx, W, H, ''));
  // arka kablo çıkışı: kırmızı (V+), siyah (GND), sarı (ölçüm)
  const cols = [0xc42222, 0x18191b, 0xe3b81f];
  const tm = M.tin();
  pins.forEach(([x, z], i) => {
    const wm = pbr(cols[i], { rough: 0.45, clearcoat: 0.3 });
    const pts = [[x * 0.6 - mm(0) + (i - 1) * mm(1.6), y - mm(2), z0 + mm(7.3)], [x, mm(5), z - mm(6)], [x, mm(3.5), z]];
    g.add(wirePath([[(i - 1) * mm(1.8), y - mm(1.5), z0 + mm(6.5)], ...pts.slice(1)], mm(0.55), wm, 6));
    g.add(at(cylY(mm(0.33), mm(0.33), mm(3.5), tm, 8), x, mm(1.75), z));
  });
  return g;
}

// ---------------------------------------------------------------- USB-TTL (CH340G / CP2102)

function usbttl(c) {
  const pins = T(c);
  const cp = c.props.chip === 'cp2102';
  const D = 36;
  const cz = pins[0][1] - mm(D / 2 - 1.6);
  const { g, P, top } = board(c, {
    w: 17.5,
    d: D,
    cz,
    color: cp ? 'black' : 'blue',
    padLabels: NAMES(c).map((n, i) => [n, pins[i][0], pins[i][1] - mm(2.6), 0.8]),
    draw: (ctx, S) => {
      st(ctx, S, cp ? 'CP2102' : 'CH340G', 0, 2, 1.2);
      st(ctx, S, 'USB-TTL', 0, 4.2, 0.9);
      st(ctx, S, '3V3', -4.5, 8.5, 0.8);
      st(ctx, S, '5V', 4.5, 8.5, 0.8);
      st(ctx, S, 'PWR', 6, -3, 0.7);
      st(ctx, S, 'TX', 6, 0, 0.7);
      st(ctx, S, 'RX', 6, 2.2, 0.7);
    },
  });
  // USB-A erkek fiş (kart −z ucundan 12 mm taşar)
  const [ux, uz] = P(0, -D / 2 + 4);
  g.add(at(rbox(mm(12), mm(4.5), mm(16), M.nickel(), mm(0.3)), ux, top + mm(2.25), uz - mm(4)));
  g.add(at(rbox(mm(11), mm(2), mm(9), M.white(), mm(0.2)), ux, top + mm(1.4), uz - mm(7)));
  for (let i = 0; i < 4; i++) g.add(at(rbox(mm(1), mm(0.1), mm(6), M.gold(), 0), ux - mm(3.5) + i * mm(2.33), top + mm(2.45), uz - mm(8)));
  if (cp) g.add(smd('qfn', ...P(0, -3), top, { w: 5, d: 5, h: 0.9, n: 28, marking: ['CP2102', 'GMR'] }));
  else {
    g.add(smd('soic', ...P(-1, -2), top, { w: 9.9, d: 3.9, h: 1.5, n: 16, marking: ['CH340G'], rot: PI / 2 }));
    const x = xtal('12.000', { lift: 0 });
    x.scale.set(0.8, 0.8, 0.8);
    x.position.set(...[P(4.5, -6)[0], top, P(4.5, -6)[1]]);
    x.rotation.y = PI / 2;
    g.add(x);
  }
  g.add(jumper3(...P(0, 8.5), top, Number(c.props.vio) === 3.3 ? 0 : 1, 0x1c1d20));
  const pwr = ledChip(...P(4, -3), top, 0xff2020);
  const tx = ledChip(...P(4, 0), top, 0x2d6bff);
  const rx = ledChip(...P(4, 2.2), top, 0x2d6bff);
  g.add(pwr, tx, rx);
  g.userData.leds = { pwr, tx, rx };
  for (const [lx, lz] of [[-5, -9], [-3, -9], [-5, 4]]) g.add(c0603(...P(lx, lz), top));
  return g;
}

// ---------------------------------------------------------------- MAX485 (44 × 14 mm)

function max485(c) {
  const pins = T(c);
  const { g, P, top } = board(c, {
    w: 44,
    d: 15,
    cz: mm(-1.27),
    color: 'blue',
    padLabels: NAMES(c).map((n, i) => [n, pins[i][0] + (i < 4 ? mm(3) : -mm(3)), pins[i][1], 0.9]),
    draw: (ctx, S) => {
      st(ctx, S, 'MAX485', -4, -5.2, 1.1);
      st(ctx, S, 'A', 9.5, -5.6, 1);
      st(ctx, S, 'B', 14.5, -5.6, 1);
    },
  });
  g.add(smd('soic', ...P(-6, 1), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['MAX485', 'CSA'] }));
  g.add(screwBlockX(P(9.5, 2)[0], P(9.5, 2)[1], top));
  g.add(smd('chip', ...P(3, -4.2), top, { w: 2, d: 1.25, h: 0.5, color: 0x151515 })); // R7 120 Ω
  for (const [lx, lz] of [[0, -4.2], [6, -4.2], [3, 4.5]]) g.add(r0603(...P(lx, lz), top));
  g.add(c0603(...P(-1, 4.5), top));
  const led = ledChip(...P(-12, 4.5), top, 0xff2020);
  g.add(led);
  g.userData.led = led;
  return g;
}
/** 2 kutuplu vida klemensi, kutuplar x yönünde, kablo girişi −z */
function screwBlockX(x, z, y) {
  return screwTerminal(2, x, z, y, { dir: 1 });
}

// ---------------------------------------------------------------- HC-12 (27,4 × 13,2 mm)

function hc12(c) {
  const pins = T(c);
  const D = 27.4;
  const cz = pins[0][1] - mm(D / 2 - 1.4);
  const { g, P, top } = board(c, {
    w: 14.4,
    d: D,
    cz,
    color: 'blue',
    padLabels: NAMES(c).map((n, i) => [n, pins[i][0], pins[i][1] - mm(2.4), 0.7]),
    draw: (ctx, S) => {
      st(ctx, S, 'HC-12', 0, 8.6, 1.0);
    },
  });
  // SI4463 + STM8 metal kalkan
  g.add(at(rbox(mm(12), mm(2.2), mm(15), M.nickel(), mm(0.2)), ...[P(0, -1.5)[0], top + mm(1.1), P(0, -1.5)[1]]));
  g.add(at(ptext(['HC-12', '433MHz'], mm(9), mm(5), { color: '#2a2c30' }), P(0, -1.5)[0], top + mm(2.21), P(0, -1.5)[1]));
  // yay anten (yatay, kart ucunda)
  g.add(helixAntenna(...P(-4, -11.8), top + mm(2.8), { turns: 9, r: 2.3, h: 10, axis: 'x' }));
  g.add(ufl(...P(4.5, -11.5), top));
  return g;
}

// ---------------------------------------------------------------- Ra-02 LoRa (adaptör kart üstünde)

function sx1278(c) {
  const pins = T(c);
  const D = 26;
  const cz = pins[0][1] - mm(D / 2 - 1.4);
  const { g, P, top } = board(c, {
    w: 22,
    d: D,
    cz,
    color: 'blue',
    padLabels: NAMES(c).map((n, i) => [n, pins[i][0], pins[i][1] - mm(2.4), 0.6]),
    draw: (ctx, S) => st(ctx, S, 'LoRa Ra-02 Adapter', 0, 11.5, 0.8),
  });
  // Ra-02: 17 × 16 mm, beyaz baskılı metal kalkan
  const [mx, mz] = P(0, -1.5);
  g.add(at(rbox(mm(17), mm(0.8), mm(16), pbr(0x1b3a6b, { rough: 0.5 }), mm(0.2)), mx, top + mm(0.4), mz));
  g.add(at(rbox(mm(15), mm(2.2), mm(14), M.nickel(), mm(0.2)), mx, top + mm(0.8) + mm(1.1), mz + mm(0.5)));
  g.add(at(ptext(['Ai-Thinker', 'Ra-02', 'LoRa 433'], mm(12), mm(9), { color: '#2a2c30' }), mx, top + mm(3.01), mz + mm(0.5)));
  g.add(ufl(P(5.5, -8.6)[0], P(5.5, -8.6)[1], top + mm(0.8)));
  // kısa yay anten (adaptör ucunda)
  g.add(helixAntenna(...P(-6, -11.5), top, { turns: 12, r: 2.4, h: 13, axis: 'y' }));
  g.add(smd('sot23', ...P(-6, 8), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['662K'] }));
  return g;
}

// ---------------------------------------------------------------- ESP-01 / ESP-01S (24,8 × 14,3 mm)

function esp01(c) {
  const pins = T(c);
  const s = c.props.ver !== 'esp01';
  const D = 24.8;
  const cz = pins[0][1] - mm(D / 2 - 2.6);
  const cx = (pins[0][0] + pins[3][0]) / 2;
  const { g, P, top } = board(c, {
    w: 14.3,
    d: D,
    cx,
    cz,
    color: s ? 'black' : 'blue',
    draw: (ctx, S) => {
      // menderes PCB anten (−z ucu)
      ctx.strokeStyle = s ? '#b8a25a' : '#c9b26a';
      ctx.lineWidth = S.r(mm(0.5));
      ctx.beginPath();
      const z0 = -10.8;
      let x = -5.5;
      ctx.moveTo(S.x(mm(x)), S.z(mm(z0 + 4)));
      for (let k = 0; k < 5; k++) {
        ctx.lineTo(S.x(mm(x)), S.z(mm(z0)));
        x += 1.1;
        ctx.lineTo(S.x(mm(x)), S.z(mm(z0)));
        ctx.lineTo(S.x(mm(x)), S.z(mm(z0 + 3)));
        x += 1.1;
        ctx.lineTo(S.x(mm(x)), S.z(mm(z0 + 3)));
      }
      ctx.stroke();
      st(ctx, S, s ? 'ESP-01S' : 'ESP-01', 0, 6.5, 0.9);
    },
  });
  g.add(smd('qfn', ...P(-1.2, 0), top, { w: 5, d: 5, h: 0.85, n: 32, marking: ['ESP8266EX'] }));
  g.add(smd('soic', ...P(3.8, 0.5), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['25Q80'], rot: PI / 2 }));
  g.add(at(rbox(mm(3.2), mm(0.8), mm(2.5), M.nickel(), mm(0.15)), P(-1.2, -4.8)[0], top + mm(0.4), P(-1.2, -4.8)[1])); // 26 MHz
  const blue = ledChip(...P(3.8, 5.5), top, 0x2d6bff);
  g.add(blue);
  let red = null;
  if (!s) {
    red = ledChip(...P(1.8, 5.5), top, 0xff2020);
    g.add(red);
  }
  for (const [lx, lz] of [[-4.5, 3.5], [-2.5, 3.5], [-4.5, -3], [1.2, -4.5]]) g.add(c0603(...P(lx, lz), top));
  g.userData.leds = { blue, red };
  return g;
}

// ---------------------------------------------------------------- SIM800L (25 × 23 mm)

function sim800l(c) {
  const pins = T(c);
  const D = 23;
  const cz = pins[0][1] - mm(D / 2 - 1.5);
  const { g, P, top } = board(c, {
    w: 25,
    d: D,
    cz,
    color: 'red',
    padLabels: NAMES(c).map((n, i) => [n, pins[i][0], pins[i][1] - mm(2.3), 0.7]),
    draw: (ctx, S) => {
      for (let i = 0; i < 6; i++) silkPad(ctx, S, mm(-6.35 + i * 2.54), mm(-D / 2 + 1.5), 0.8);
      ['RING', 'DTR', 'MIC+', 'MIC−', 'SPK+', 'SPK−'].forEach((t, i) => st(ctx, S, t, -6.35 + i * 2.54, -D / 2 + 3.6, 0.55));
      st(ctx, S, 'SIM800L', 8.5, 6, 0.8);
    },
  });
  // mikro SIM yuvası (menteşeli metal kapak)
  const [hx, hz] = P(0, -1);
  g.add(at(rbox(mm(16), mm(1.4), mm(14.5), M.steel(), mm(0.3)), hx, top + mm(0.7), hz));
  g.add(at(ptext(['OPEN ▸   ◂ LOCK'], mm(13), mm(2), { color: '#3a3d42' }), hx, top + mm(1.41), hz + mm(5.5)));
  // SIM800L modülü kart altında olduğu için üstte görünmez; kenarda IPEX ve NET LED
  g.add(ufl(...P(10, -7), top));
  const net = ledChip(...P(10, 3), top, 0xff2020);
  g.add(net);
  g.userData.led = net;
  // yay anten: NET pedinden yukarı
  g.add(helixAntenna(pins[0][0], pins[0][1] - mm(4), top, { turns: 12, r: 2.5, h: 14, axis: 'y' }));
  g.add(smd('chip', ...P(-10, 4), top, { w: 3.5, d: 2.8, h: 1.9, color: 0xd59a20, endColor: 0xbfc3c8 }));
  return g;
}

// ---------------------------------------------------------------- BSS138 seviye dönüştürücü (15,5 × 13,5 mm)

function levelshift(c) {
  const pins = T(c);
  const { g, P, top } = board(c, {
    w: 15.5,
    d: 14,
    cx: mm(-1.27),
    color: 'blue',
    padLabels: NAMES(c).map((n, i) => [n, pins[i][0], pins[i][1] + (i < 6 ? -mm(2.2) : mm(2.2)), 0.65]),
    draw: (ctx, S) => {},
  });
  for (let i = 0; i < 4; i++) {
    g.add(smd('sot23', ...P(-5.4 + i * 3.6, 0), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['J1'], rot: PI / 2 }));
    g.add(r0603(...P(-5.4 + i * 3.6 + 1.6, -2), top, PI / 2));
    g.add(r0603(...P(-5.4 + i * 3.6 + 1.6, 2), top, PI / 2));
  }
  return g;
}

// ---------------------------------------------------------------- TCA9548A (31 × 21 mm)

function tca9548a(c) {
  const pins = T(c);
  const { g, P, top } = board(c, {
    w: 32,
    d: 21.5,
    cx: mm(-1.27),
    color: 'purple',
    holes: [[-13.5, 0, 1.5], [13.5, 0, 1.5]],
    padLabels: NAMES(c).map((n, i) => [n, pins[i][0], pins[i][1] + (i < 12 ? -mm(2.2) : mm(2.2)), 0.65]),
    draw: (ctx, S) => st(ctx, S, 'TCA9548A I2C MUX', 0, 3.6, 1.0),
  });
  g.add(smd('tssop', ...P(0, -1.2), top, { w: 7.8, d: 4.4, h: 1.1, n: 24, marking: ['PW548A'] }));
  for (let i = 0; i < 5; i++) g.add(r0603(...P(-7 + i * 3.5, -5), top));
  g.add(c0603(...P(8, -1.2), top, PI / 2));
  return g;
}

// ---------------------------------------------------------------- PCF8574 genişletici (33 × 22 mm)

function pcf8574(c) {
  const pins = T(c);
  const addr = Number(c.props.addr) || 0x20;
  const k = addr === 0x38 ? 0 : addr - 0x20;
  const { g, P, top } = board(c, {
    w: 34,
    d: 22,
    cx: mm(-0.75 * 5.08),
    color: 'blue',
    padLabels: NAMES(c).map((n, i) => (i < 5 ? [n, pins[i][0] + mm(3), pins[i][1], 0.75] : [n, pins[i][0], pins[i][1] - mm(2.2), 0.7])),
    draw: (ctx, S) => {
      st(ctx, S, 'PCF8574 IO', 1, -9, 1.0);
      st(ctx, S, 'A0 A1 A2', 8, -6, 0.75);
    },
  });
  g.add(smd('soic', ...P(-1, -2), top, { w: 10.3, d: 7.5, h: 2.3, n: 16, marking: [addr === 0x38 ? 'PCF8574AT' : 'PCF8574T'] }));
  // adres jumperları (dik, 3 pin), kapak konumu bitlere göre
  for (let i = 0; i < 3; i++) g.add(jumper3(...P(5.5 + i * 3.2, -1), top, (k >> i) & 1, 0x1b1c1f, PI / 2));
  // kademeli bağlama dişi başlığı (sağ kenar)
  g.add(femaleHeader(5, P(15.2, -6)[0], P(15.2, -6)[1], top, { dir: 'z' }));
  const led = ledChip(...P(-10, -7.5), top, 0xff2020);
  g.add(led);
  g.userData.led = led;
  for (const [lx, lz] of [[-10, -4], [-10, -1.5]]) g.add(r0603(...P(lx, lz), top));
  return g;
}

// ---------------------------------------------------------------- MCP2515 + TJA1050 (40 × 28 mm)

function mcp2515(c) {
  const pins = T(c);
  const { g, P, top } = board(c, {
    w: 44,
    d: 28,
    color: 'blue',
    holes: [[-18, -11, 1.5], [18, -11, 1.5], [-18, 11, 1.5], [18, 11, 1.5]],
    padLabels: NAMES(c).map((n, i) => (i < 7 ? [n, pins[i][0] + mm(3), pins[i][1], 0.8] : [n, pins[i][0] - mm(9), pins[i][1], 0.9])),
    draw: (ctx, S) => {
      st(ctx, S, 'MCP2515 CAN', -2, -11.5, 1.1);
      st(ctx, S, 'J1', 9, 8.6, 0.9);
    },
  });
  g.add(smd('soic', ...P(-6, 1), top, { w: 11.5, d: 7.5, h: 2.3, n: 18, marking: ['MCP2515', 'I/SO'] }));
  g.add(smd('soic', ...P(8, -5), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['TJA1050'] }));
  const x = xtal(`${Number(c.props.xtal) === 16 ? '16' : '8'}.000`, { lift: 0 });
  x.position.set(P(-6, -8)[0], top, P(-6, -8)[1]);
  g.add(x);
  // CAN-H / CAN-L vida klemensi
  g.add(termBlockZ(pins[7][0] - mm(5), pins[7][1], top, 1));
  // J1 sonlandırma köprüsü
  g.add(maleHeaderUp(2, P(8, 6)[0], P(8, 6)[1], top));
  if (c.props.term) g.add(at(rbox(mm(5), mm(6), mm(2.5), pbr(0x1b1c1f, { rough: 0.5 }), mm(0.3)), P(9.27, 6)[0], top + mm(5.9), P(9.27, 6)[1]));
  g.add(smd('chip', ...P(13, 6), top, { w: 2, d: 1.25, h: 0.5, color: 0x151515, rot: PI / 2 }));
  for (const [lx, lz] of [[2, -8], [4, -8], [2, 8]]) g.add(c0603(...P(lx, lz), top));
  const led = ledChip(...P(-15, 8), top, 0xff2020);
  g.add(led);
  g.userData.led = led;
  return g;
}

// ---------------------------------------------------------------- dışa aktarım

const blink = (r, k) => r && r[k] != null;
export const MODELS = {
  xl6009: { build: xl6009 },
  xl4015: {
    build: xl4015,
    update(obj, c, r) {
      const l = obj.userData.leds;
      if (!l) return;
      setLed(l.cc, !!r && r.mode === 'CC' && r.vin > 4);
      setLed(l.full, !!r && r.vin > 4 && r.iout < 0.1 * (Number(c.props.iset) || 3) && r.vout > 0.5);
    },
  },
  mp1584: { build: mp1584 },
  bms: { build: bms },
  mb102: {
    build: mb102,
    update(obj, c, r) {
      setLed(obj.userData.led, !!r && r.v5 > 3);
    },
  },
  cn3791: {
    build: cn3791,
    update(obj, c, r) {
      const l = obj.userData.leds;
      if (!l) return;
      setLed(l.red, !!r?.chrg);
      setLed(l.grn, !!r?.done);
    },
  },
  panelvolt: {
    build: panelvolt,
    update(obj, c, r) {
      const ud = obj.userData;
      const text = r?.on ? r.text : '';
      if (!ud.disp || ud.text === text) return;
      ud.text = text;
      ud.disp.userData.draw((ctx, W, H) => drawSeg(ctx, W, H, text));
    },
  },
  usbttl: {
    build: usbttl,
    update(obj, c, r) {
      const l = obj.userData.leds;
      if (!l) return;
      const ud = obj.userData;
      setLed(l.pwr, true);
      const tx = r?.tx || 0;
      const rx = r?.rx || 0;
      setLed(l.tx, ud.lastTx != null && tx !== ud.lastTx);
      setLed(l.rx, ud.lastRx != null && rx !== ud.lastRx);
      ud.lastTx = tx;
      ud.lastRx = rx;
    },
  },
  max485: {
    build: max485,
    update(obj, c, r) {
      setLed(obj.userData.led, !!r && r.V > 3);
    },
  },
  hc12: { build: hc12 },
  sx1278: { build: sx1278 },
  esp01: {
    build: esp01,
    update(obj, c, r) {
      const l = obj.userData.leds;
      if (!l) return;
      setLed(l.red, !!r && r.V > 2.5);
      setLed(l.blue, blink(r, 'wifi') && r.on && !r.wifi && Math.floor(performance.now() / 250) % 2 === 0);
    },
  },
  sim800l: {
    build: sim800l,
    update(obj, c, r) {
      // NET LED: kayıtsız 64 ms / 800 ms, kayıtlı 64 ms / 3 s
      const t = performance.now() / 1000;
      const per = r?.reg === 1 ? 3 : 0.8;
      setLed(obj.userData.led, !!r?.on && t % per < 0.12);
    },
  },
  levelshift: { build: levelshift },
  tca9548a: { build: tca9548a },
  pcf8574: {
    build: pcf8574,
    update(obj, c, r) {
      setLed(obj.userData.led, !!r && r.V > 2.3);
    },
  },
  mcp2515: {
    build: mcp2515,
    update(obj, c, r) {
      setLed(obj.userData.led, !!r && r.V > 3);
    },
  },
};
