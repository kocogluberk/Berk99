// Gerçek ölçülü robot sensör modelleri: tekerlek enkoderi (H206 çatal), 5'li çizgi dizisi,
// Sharp GP2Y0A21, TCS34725 renk sensörü kartı. Ölçüler mm (üretici çizimleri).
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, smd, silkText, trace } from './kit.js';
import { moduleBoard, ledChip, setLed, r0603, c0603, trim3362, mmL as L } from './newparts.js';
import { surfStd } from './surface.js';

const PI = Math.PI;

/** H206 optik çatal + LM393 kartı (32 × 14 mm, ön uçta U çatal), üstünde 20 delikli disk parçası */
function wheelenc(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 32,
    d: 14,
    color: 'blue',
    holes: [[-12, 0, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'LM393 SPEED', L(-2), L(-4.6), 1);
      trace(ctx, S, [[L(-6), L(5)], [L(-6), L(1)], [L(2), L(1)]], 0.35);
    },
  });
  g.add(smd('soic', ...P(-3, -0.6), top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM393'], rot: 0 }));
  g.add(trim3362(...P(4.5, -0.8), top));
  const pwr = ledChip(...P(-9, -3.6), top, 0xff2a2a);
  const det = ledChip(...P(-9, 2.6), top, 0x2ad14a);
  g.add(pwr, det);
  for (const [lx, lz] of [[-6.5, 3.4], [-6.5, -3.6], [1.2, 3.6]]) g.add(r0603(...P(lx, lz), top));
  // U çatal (ITR9608): iki siyah kule, arasında 5 mm yarık
  const blk = pbr(0x121315, { rough: 0.55 });
  const [fx, fz] = P(12.5, -0.5);
  for (const s of [-1, 1]) g.add(at(rbox(mm(4.4), mm(11), mm(3.2), blk, mm(0.3)), fx, top + mm(5.5), fz + s * mm(4.1)));
  g.add(at(rbox(mm(4.4), mm(2), mm(11.4), blk, mm(0.3)), fx, top + mm(1), fz));
  // disk kesiti: 20 delikli siyah disk, yarıktan geçer
  const disk = new THREE.Group();
  const dm = pbr(0x1b1c1f, { rough: 0.6 });
  disk.add(at(cylY(mm(12.5), mm(12.5), mm(1), dm, 40), 0, 0, 0));
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * PI * 2;
    disk.add(at(rbox(mm(1.6), mm(1.2), mm(2.6), pbr(0xdfe3ea, { rough: 0.4 }), 0), Math.cos(a) * mm(10), 0, Math.sin(a) * mm(10)));
  }
  disk.rotation.x = PI / 2;
  disk.position.set(fx - mm(10), top + mm(8), fz);
  g.add(disk);
  Object.assign(g.userData, { pwr, det, disk });
  return g;
}

/** 5'li TCRT5000 dizisi (90 × 20 mm): pinler kartın +z kenarında, sensörler alt yüzde (üstte işaret pencereleri) */
function linearray5(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 90,
    d: 20,
    color: 'black',
    holes: [[-41, -7, 1.6], [41, -7, 1.6]],
    draw: (ctx, S) => {
      for (let i = 0; i < 5; i++) silkText(ctx, S, `S${i + 1}`, L(-32 + i * 16), L(-1.5), 1.2);
      silkText(ctx, S, '5CH TRACKING', 0, L(-7.6), 1.4);
    },
  });
  const leds = [];
  const blk = pbr(0x121315, { rough: 0.5 });
  for (let i = 0; i < 5; i++) {
    const [sx, sz] = P(-32 + i * 16, -6);
    // TCRT5000 kartın altında: gövde aşağı sarkar
    g.add(at(rbox(mm(10.2), mm(7), mm(5.8), blk, mm(0.3)), sx, top - mm(1.6) - mm(3.6), sz));
    g.add(at(cylY(mm(1.45), mm(1.45), mm(0.6), pbr(0x3b68c4, { rough: 0.1, opacity: 0.85 }), 18), sx - mm(2.5), top - mm(1.6) - mm(7.2), sz));
    g.add(at(cylY(mm(1.45), mm(1.45), mm(0.6), pbr(0x050506, { rough: 0.08 }), 18), sx + mm(2.5), top - mm(1.6) - mm(7.2), sz));
    const led = ledChip(sx, sz + mm(5), top, 0x2ad14a);
    leds.push(led);
    g.add(led);
    g.add(r0603(sx + mm(4), sz + mm(5), top));
  }
  g.add(smd('soic', ...P(0, 3), top, { w: 8.7, d: 3.9, h: 1.5, n: 14, marking: ['LM324'] }));
  const pwr = ledChip(...P(38, 3), top, 0xff2a2a);
  g.add(pwr);
  Object.assign(g.userData, { pwr, leds });
  return g;
}

/** Sharp GP2Y0A21 (29,5 × 13 × 13,5 mm siyah gövde, iki göz, yan kulaklar) + JST kablo başlığı */
function sharpir(c) {
  const { g, top, P } = moduleBoard(c, { w: 12, d: 8, color: 'black', draw: () => {} });
  const body = pbr(0x16171a, { rough: 0.45 });
  const [bx, bz] = P(0, -12);
  const yb = top + mm(6.8);
  g.add(at(rbox(mm(29.5), mm(13.5), mm(13), body, mm(0.8)), bx, yb, bz));
  // montaj kulakları
  for (const s of [-1, 1]) g.add(at(rbox(mm(7.5), mm(1.6), mm(8), body, mm(0.6)), bx + s * mm(18.5), top + mm(0.8), bz));
  // iki lens (öne bakar: −z)
  const lensE = pbr(0x0d0d10, { rough: 0.05, clearcoat: 1 });
  const lensR = pbr(0x26170f, { rough: 0.05, clearcoat: 1 });
  for (const [dx, m] of [[-6.8, lensE], [6.8, lensR]]) {
    const l = at(cylY(mm(4.2), mm(4.2), mm(1.4), m, 28), bx + mm(dx), yb, bz - mm(6.6));
    l.rotation.x = PI / 2;
    g.add(l);
  }
  // kablo (kırmızı / siyah / sarı)
  const cols = [0xd23b2c, 0x111111, 0xe6c229];
  cols.forEach((col, i) => g.add(at(rbox(mm(1.2), mm(1.2), mm(9), pbr(col, { rough: 0.5 }), mm(0.5)), bx + mm(-1.6 + i * 1.6), top + mm(1.4), bz + mm(9))));
  return g;
}

/** TCS34725 kartı (20 × 20 mm): ortada sensör, yanında beyaz LED, 7 pin */
function tcs34725(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 20.3,
    d: 20.3,
    color: 'blue',
    holes: [[-7.6, -13, 1.25], [7.6, -13, 1.25]],
    draw: (ctx, S) => silkText(ctx, S, 'TCS34725', 0, L(-3), 1.2),
  });
  const [sx, sz] = P(0, -10);
  g.add(smd('qfn', sx, sz, top, { w: 2, d: 2.4, h: 0.65, n: 6, color: 0x1a1a1a }));
  g.add(at(rbox(mm(1.2), mm(0.2), mm(1.2), pbr(0x9b6d2a, { rough: 0.2, clearcoat: 1 }), 0), sx, top + mm(0.75), sz));
  // beyaz LED (5050) ve LDO
  const led = new THREE.Group();
  led.add(at(rbox(mm(5), mm(1.6), mm(5), pbr(0xf6f4ee, { rough: 0.4 }), mm(0.2)), 0, mm(0.8), 0));
  const lm = surfStd({ color: 0xfff6d8, emissive: 0xfff2c8, emissiveIntensity: 0, roughness: 0.2 });
  led.add(at(cylY(mm(1.9), mm(1.9), mm(0.2), lm, 20), 0, mm(1.65), 0));
  led.userData.mat = lm;
  led.position.set(sx + mm(5.6), top, sz);
  g.add(led);
  g.add(smd('sot23', ...P(-5.5, -10), top, { w: 2.9, d: 1.6, h: 1.1, n: 3, marking: [''] }));
  for (const [lx, lz] of [[-6, -5], [6, -5], [0, -5.5]]) g.add(c0603(...P(lx, lz), top));
  Object.assign(g.userData, { led });
  return g;
}

export const MODELS = {
  wheelenc: {
    build: wheelenc,
    update(obj, c, r) {
      const ud = obj.userData;
      const on = (r?.V || 0) > 2.5;
      setLed(ud.pwr, on);
      setLed(ud.det, on && (r?.pulses || 0) % 2 === 1);
      if (ud.disk) ud.disk.rotation.y = ((r?.pulses || 0) / 20) * PI * 2;
    },
  },
  linearray5: {
    build: linearray5,
    update(obj, c, r) {
      const ud = obj.userData;
      const on = (r?.V || 0) > 2.5;
      setLed(ud.pwr, on);
      ud.leds.forEach((l, i) => setLed(l, on && (c.props[`s${i + 1}`] ?? 0) > 50));
    },
  },
  sharpir: { build: sharpir },
  tcs34725: {
    build: tcs34725,
    update(obj, c, r) {
      setLed(obj.userData.led, (r?.V || 0) > 2.7, 1.6);
    },
  },
};

void M;
