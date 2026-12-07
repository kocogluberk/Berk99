// Drone itki standı parçalarının gerçek ölçülü modelleri: 4S LiPo, 30 A ESC (ısı daralanlı),
// 2207 fırçasız motor + 5" pervane (stand üstünde), HX711 kartı + 5 kg yük hücresi. Ölçüler mm.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, wirePath, printText } from './kit.js';
import { moduleBoard, ledChip, setLed, r0603, c0603 } from './newparts.js';
import { localTerminals } from '../../parts/index.js';
import { MOTORS, PROPS } from '../../drone/catalog.js';
import { surfStd } from './surface.js';

const PI = Math.PI;
/** Kart üstünde birkaç 0603 direnç/kondansatör */
function smdChips(g, x, z, y, n = 6) {
  for (let i = 0; i < n; i++) g.add((i % 2 ? c0603 : r0603)(x + mm(-6 + i * 2.4), z + mm(5), y));
}
const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const wire = (pts, col, r = mm(0.9)) => wirePath(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), r, pbr(col, { rough: 0.55 }));

/** Kare doku etiketi (pil sargısı) */
function wrapLabel(text, sub, w, d, bg, fg = '#111') {
  const m = printText([text, sub], w, d, { color: fg, weight: 800 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, d), surfStd({ color: bg, roughness: 0.5 }));
  back.rotation.x = -PI / 2;
  const g = new THREE.Group();
  g.add(back, at(m, 0, mm(0.05), 0));
  return g;
}

/** 4S 1300 mAh LiPo: 75 × 35 × 33 mm sarı sargılı paket, XT60 + denge kablosu */
function lipo4s(c) {
  const g = new THREE.Group();
  const [[x1, z1], [x2, z2]] = T(c);
  const cx = (x1 + x2) / 2;
  const bz = z1 - mm(30);
  const W = mm(75);
  const H = mm(33);
  const D = mm(35);
  g.add(at(rbox(W, H, D, pbr(0x23262c, { rough: 0.35, clearcoat: 0.6 }), mm(2.5)), cx, H / 2, bz));
  const lab = wrapLabel('4S 1300mAh 100C', '14.8V  LiPo', W * 0.9, D * 0.8, 0xf5c518);
  g.add(at(lab, cx, H + mm(0.1), bz));
  // XT60 (sarı) ve kalın kablolar
  const xt = pbr(0xe8c21c, { rough: 0.45 });
  const [xx, xz] = [cx, z1 - mm(8)];
  g.add(at(rbox(mm(16), mm(8), mm(15.6), xt, mm(1)), xx, mm(4), xz));
  g.add(wire([[cx - mm(4), H * 0.6, bz + D / 2], [cx - mm(4), mm(6), bz + D / 2 + mm(6)], [xx - mm(3.5), mm(4), xz - mm(8)]], 0xc0392b, mm(1.6)));
  g.add(wire([[cx + mm(4), H * 0.6, bz + D / 2], [cx + mm(4), mm(6), bz + D / 2 + mm(6)], [xx + mm(3.5), mm(4), xz - mm(8)]], 0x15161a, mm(1.6)));
  // XT60'tan pinlere
  g.add(wire([[xx - mm(3.5), mm(4), xz + mm(8)], [x1, mm(3), z1 - mm(2)], [x1, mm(0.8), z1]], 0xc0392b, mm(1.1)));
  g.add(wire([[xx + mm(3.5), mm(4), xz + mm(8)], [x2, mm(3), z2 - mm(2)], [x2, mm(0.8), z2]], 0x15161a, mm(1.1)));
  // denge kablosu (JST-XH 5 pin)
  const bal = [0xc0392b, 0x15161a, 0x15161a, 0x15161a, 0x15161a];
  bal.forEach((col, i) => g.add(wire([[cx + W / 2 - mm(4), H * 0.4, bz - D / 2 + mm(6 + i * 1.3)], [cx + W / 2 + mm(10), mm(3), bz - D / 2 + mm(6 + i * 1.3)], [cx + W / 2 + mm(18), mm(3), bz - D / 2 + mm(12)]], col, mm(0.45))));
  g.add(at(rbox(mm(12.5), mm(5.8), mm(4.8), M.white(), mm(0.4)), cx + W / 2 + mm(22), mm(3), bz - D / 2 + mm(12)));
  return g;
}

/** 30 A ESC: 45 × 24 mm kart, mavi ısı daralanlı kılıf, kalın pil kabloları ve 3 faz kablosu */
function esc(c) {
  const { g, top, P } = moduleBoard(c, { w: 24, d: 14, color: 'black', draw: () => {} });
  const [bx, bz] = P(0, -24);
  const shrink = pbr(0x1f5fbf, { rough: 0.3, clearcoat: 0.5, opacity: 0.92 });
  g.add(at(rbox(mm(24), mm(8), mm(45), shrink, mm(3)), bx, top + mm(4), bz));
  const lab = printText(['30A', 'BLHeli_S'], mm(18), mm(14), { color: '#ffffff', weight: 800 });
  g.add(at(lab, bx, top + mm(8.05), bz));
  const led = ledChip(bx - mm(8), bz + mm(18), top + mm(8), 0xff3030);
  const led2 = ledChip(bx + mm(8), bz + mm(18), top + mm(8), 0x30ff60);
  g.add(led, led2);
  // pil kabloları (arkadan) ve faz kabloları (öne doğru, kalaylı uçlar)
  g.add(wire([[bx - mm(5), top + mm(4), bz - mm(22)], [bx - mm(5), top + mm(3), bz - mm(34)], [bx - mm(8), top + mm(1), bz - mm(44)]], 0xc0392b, mm(1.4)));
  g.add(wire([[bx + mm(5), top + mm(4), bz - mm(22)], [bx + mm(5), top + mm(3), bz - mm(34)], [bx + mm(8), top + mm(1), bz - mm(44)]], 0x15161a, mm(1.4)));
  smdChips(g, bx, bz, top);
  Object.assign(g.userData, { led, led2 });
  return g;
}

/** Fırçasız motor + pervane, alüminyum itki standının üstünde. Pervane çapı seçime göre. */
function bldc(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const cx = pins.reduce((s, p) => s + p[0], 0) / pins.length;
  const z0 = pins[0][1];
  const mot = MOTORS[c.props.motor] || MOTORS.m2207a;
  const pr = PROPS[c.props.prop] || PROPS.p5;
  const m = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(mot.stator || '');
  const sd = m ? parseFloat(m[1].replace(',', '.')) : 22;
  const sh = m ? parseFloat(m[2].replace(',', '.')) : 7;
  const R = mm((sd + 6) / 2);
  const Hm = mm(sh + 12);
  // stand: taban plakası + dikme
  const alu = M.alu();
  const bz = z0 - mm(40);
  g.add(at(rbox(mm(60), mm(4), mm(60), alu, mm(1)), cx, mm(2), bz));
  const post = mm(55);
  g.add(at(rbox(mm(12), post, mm(12), pbr(0x2b2f36, { metal: 0.6, rough: 0.4 }), mm(1)), cx, mm(4) + post / 2, bz));
  const yb = mm(4) + post;
  g.add(at(rbox(mm(30), mm(3), mm(30), alu, mm(1)), cx, yb + mm(1.5), bz));
  // motor: stator tabanı + çan + mil
  const base = at(cylY(R * 0.95, R, Hm * 0.32, pbr(0x24272d, { metal: 0.8, rough: 0.35 }), 30), cx, yb + mm(3) + Hm * 0.16, bz);
  g.add(base);
  const rotor = new THREE.Group();
  rotor.position.set(cx, yb + mm(3) + Hm * 0.32, bz);
  const bell = pbr(0x6c5ce7, { metal: 0.8, rough: 0.25 });
  rotor.add(at(cylY(R, R, Hm * 0.6, bell, 30), 0, Hm * 0.3, 0));
  for (let i = 0; i < 6; i++) {
    const s = at(rbox(R * 0.5, mm(1), mm(2.2), pbr(0x15161a, { rough: 0.5 }), 0), Math.cos((i * PI) / 3) * R * 0.55, Hm * 0.6 + mm(0.4), Math.sin((i * PI) / 3) * R * 0.55);
    s.rotation.y = (-i * PI) / 3;
    rotor.add(s);
  }
  rotor.add(at(cylY(mm(2.5), mm(2.5), mm(9), M.steel(), 16), 0, Hm * 0.6 + mm(4.5), 0));
  // pervane
  const D = mm(pr.d * 25.4);
  const propMat = pbr(0xff6a2b, { rough: 0.45, opacity: 0.95 });
  const blades = new THREE.Group();
  const pitch = Math.atan((pr.pitch * 25.4) / (PI * pr.d * 25.4 * 0.7));
  for (let b = 0; b < pr.blades; b++) {
    const arm = new THREE.Group();
    arm.rotation.y = (b * 2 * PI) / pr.blades;
    const bl = at(rbox(D / 2 - mm(4), mm(1.6), D * 0.09, propMat, mm(0.6)), D / 4 + mm(2), 0, 0);
    bl.rotation.x = pitch;
    arm.add(bl);
    blades.add(arm);
  }
  blades.add(at(cylY(mm(6), mm(6), mm(7), propMat, 20), 0, 0, 0));
  blades.position.y = Hm * 0.6 + mm(5);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(D / 2, 48), new THREE.MeshBasicMaterial({ color: 0xff6a2b, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -PI / 2;
  disc.position.y = blades.position.y;
  disc.userData.keep = true;
  rotor.add(blades);
  g.add(rotor, disc);
  disc.position.set(cx, rotor.position.y + blades.position.y, bz);
  // üç faz kablosu motordan pinlere
  const cols = [0x15161a, 0x15161a, 0x15161a];
  pins.forEach(([px, pz], i) => {
    g.add(wire([[cx + (i - 1) * mm(2.5), yb + mm(3), bz + R * 0.8], [cx + (i - 1) * mm(3), mm(10), bz + mm(20)], [px, mm(3), pz - mm(3)], [px, mm(0.8), pz]], cols[i], mm(0.7)));
  });
  Object.assign(g.userData, { rotor, blades, disc });
  return g;
}

/** HX711 kartı (24 × 16 mm, yeşil) + 80 mm alüminyum yük hücresi çubuğu */
function hx711(c) {
  const { g, top, P } = moduleBoard(c, { w: 21, d: 14, color: 'green', draw: () => {} });
  const [sx, sz] = P(0, -5.5);
  g.add(at(rbox(mm(9.9), mm(1.6), mm(3.9), M.epoxy(), mm(0.2)), sx, top + mm(0.8), sz));
  g.add(at(printText(['HX711'], mm(8), mm(3), { color: '#cfd2d6' }), sx, top + mm(1.62), sz));
  smdChips(g, sx, sz + mm(3), top, 4);
  // yük hücresi: kartın arkasında, 80 × 12,7 × 12,7 mm, ortada iki delik
  const [lx, lz] = P(0, -22);
  const bar = at(rbox(mm(80), mm(12.7), mm(12.7), M.alu(), mm(0.6)), lx, mm(6.35), lz);
  g.add(bar);
  for (const s of [-1, 1]) g.add(at(cylY(mm(4.4), mm(4.4), mm(12.9), pbr(0x1b1c1f, { rough: 0.7 }), 20), lx + s * mm(5), mm(6.35), lz));
  g.add(at(rbox(mm(14), mm(0.4), mm(8), pbr(0xf0f0ea, { rough: 0.7 }), 0), lx + mm(22), mm(12.9), lz));
  // dört renkli kablo kartın E+/E−/A−/A+ uçlarına
  [0xc0392b, 0x15161a, 0xf1f1ee, 0x27ae60].forEach((col, i) =>
    g.add(wire([[lx - mm(36), mm(8), lz + mm(-3 + i * 2)], [lx - mm(40), mm(5), lz + mm(10)], [sx - mm(6 - i * 1.5), top + mm(0.6), sz - mm(4)]], col, mm(0.4))),
  );
  return g;
}

export const MODELS = {
  lipo4s: { build: lipo4s },
  esc: {
    build: esc,
    update(obj, c, r) {
      const ud = obj.userData;
      const on = (r?.V || 0) > 5.5;
      setLed(ud.led, on && r?.phase !== 'armed');
      setLed(ud.led2, on && r?.phase === 'armed');
    },
  },
  bldc: {
    build: bldc,
    update(obj, c, r, dt = 1 / 60) {
      const ud = obj.userData;
      const rpm = r?.rpm || 0;
      ud.spin = (ud.spin || 0) + Math.min(rpm / 60, 2.2) * 2 * PI * Math.min(dt, 0.05);
      ud.rotor.rotation.y = ud.spin;
      const blur = Math.min(1, rpm / 2500);
      ud.disc.material.opacity = 0.35 * blur;
      ud.blades.visible = blur < 0.8;
    },
  },
  hx711: { build: hx711 },
};
