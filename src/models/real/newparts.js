// Gerçek ölçülü modeller: r3 ile eklenen 60 yeni parça.
// Kapı/op-amp entegreleri (DIP), TO-92/TO-220 regülatör ve tristörler, koruma elemanları, pasifler, anahtarlar,
// güç bağlantıları, çıkış elemanları ve sensör modülleri. Ölçüler üretici datasheet'lerinden (mm) alınmıştır;
// terminal konumları parça tanımlarından (localTerminals) okunur, bacaklar terminalde y = 0'da biter.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, cylZ, lathe, latheX, wirePath, strip, roundRectPts, printText, decal, canvasTex, pcb, silkText, silkPad, trace, headerDown, smd, crystalHC49, screwTerminal, axialLeads, radialLeads } from './kit.js';
import { dipWith, pkg92, pkg220 } from './passive.js';
import { addGlow } from '../common.js';
import { localTerminals } from '../../parts/index.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const PI = Math.PI;
const ease = (cur, tgt, dt, k = 12) => cur + (tgt - cur) * Math.min(1, (dt || 0.016) * k);

// ---------------------------------------------------------------- yerel yardımcılar

/** Kanvas ≤ 512 px kalacak şekilde yatay baskı (üstten okunur) */
function ptext(lines, w, d, opts = {}) {
  const maxMm = Math.max(w, d) * 5.08;
  return printText(lines, w, d, { px: Math.min(96, 512 / maxMm), ...opts });
}
/** Dikey yüzey baskısı (+z'ye bakar), kanvas ≤ 512 px */
function vtext(w, h, draw, opts = {}) {
  const maxMm = Math.max(w, h) * 5.08;
  return decal(w, h, draw, { px: Math.min(96, 1024 / maxMm), ...opts });
}
/** Yatay yatırılmış baskı (decal'ı yere yatırır) */
function flatDecal(w, d, draw, opts) {
  const m = vtext(w, d, draw, opts);
  m.rotation.x = -PI / 2;
  return m;
}
/** Satırları ortalı yaz (kanvas çizim yardımcısı) */
function lines(ctx, W, H, arr, { color = '#e8e8e8', weight = 700, scale = 0.62, family = 'Arial, sans-serif' } = {}) {
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const n = arr.length;
  const maxLen = Math.max(...arr.map((l) => l.length), 1);
  ctx.font = `${weight} ${Math.min((H / n) * scale, (W / maxLen) * 1.6)}px ${family}`;
  arr.forEach((l, i) => ctx.fillText(l, W / 2, (H / n) * (i + 0.5), W * 0.96));
}

/** Yumuşak eğrili kablo (Catmull-Rom) */
function softWire(points, r, mat, seg = 36) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 8, false), mat);
}
const WIRE = {
  red: () => pbr(0xc81d22, { rough: 0.42 }),
  black: () => pbr(0x17181b, { rough: 0.45 }),
  white: () => pbr(0xe9e9e4, { rough: 0.5 }),
};
/** Yalıtımlı kablo: points boyunca, son 3 mm soyulmuş kalaylı uç terminale (x, 0, z) iner */
function leadWire(g, points, [x, z], color = 'red', r = mm(0.6)) {
  const tipY = mm(3.2);
  g.add(softWire([...points, [x, tipY + mm(2.5), z], [x, tipY, z]], r, WIRE[color]()));
  g.add(at(cylY(r * 0.55, r * 0.55, tipY, M.tin(), 10), x, tipY / 2, z));
}

/** XY düzleminde şekil, +z boyunca ekstrüzyon (ortalanmış) */
function extrudeXY(pts, depth, material, holes = [], bevel = 0) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 14 });
  g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, material);
}
/** Stadyum (iki ucu yarım daire) profil noktaları, XY düzleminde */
function stadium(w, h, seg = 8) {
  return roundRectPts(w, h, h / 2 - 1e-4, seg).map(([x, z]) => [x, -z]);
}
/** Kendi malzemesi olan küçük SMD gösterge LED'i (0603) */
function ledChip(x, z, y, color, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(1.6), mm(0.4), mm(0.8), pbr(0xf3eedf, { rough: 0.5 }), mm(0.05)), 0, mm(0.2), 0));
  const c = new THREE.Color(color);
  const mat = new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color(0xffffff), 0.45), emissive: c, emissiveIntensity: 0, roughness: 0.25, transparent: true, opacity: 0.92 });
  g.add(at(rbox(mm(1.1), mm(0.3), mm(0.75), mat, mm(0.1)), 0, mm(0.5), 0));
  for (const s of [-1, 1]) g.add(at(rbox(mm(0.3), mm(0.42), mm(0.82), M.tin(), 0), s * mm(0.7), mm(0.21), 0));
  g.position.set(x, y, z);
  g.rotation.y = rot;
  g.userData.mat = mat;
  return g;
}
const setLed = (led, on, k = 2.4) => {
  if (led) led.userData.mat.emissiveIntensity = on ? k : 0;
};
/** 0603 direnç / kondansatör */
const r0603 = (x, z, y, rot = 0) => smd('chip', x, z, y, { w: 1.6, d: 0.8, h: 0.45, color: 0x151515, rot });
const c0603 = (x, z, y, rot = 0) => smd('chip', x, z, y, { w: 1.6, d: 0.8, h: 0.6, color: 0xb48e5e, rot });
const c0805 = (x, z, y, rot = 0) => smd('chip', x, z, y, { w: 2, d: 1.25, h: 0.8, color: 0xb08a58, rot });

/** 3362P tipi kare trimpot (6,6 × 7 × 4,5 mm): mavi gövde, beyaz yıldız yarıklı rotor */
function trim3362(x, z, y, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(6.6), mm(3.8), mm(6.9), pbr(0x1f5fbf, { rough: 0.5 }), mm(0.35)), 0, mm(1.9), 0));
  const rotor = new THREE.Group();
  rotor.add(at(cylY(mm(2.7), mm(2.8), mm(0.9), pbr(0xefede6, { rough: 0.45 }), 28), 0, 0, 0));
  const slotM = pbr(0x8b8a84, { rough: 0.6 });
  rotor.add(at(rbox(mm(3.8), mm(0.5), mm(0.6), slotM, 0), 0, mm(0.3), 0));
  rotor.add(at(rbox(mm(0.6), mm(0.5), mm(3.8), slotM, 0), 0, mm(0.3), 0));
  rotor.position.set(0, mm(4.15), mm(0.4));
  rotor.rotation.y = 0.5;
  g.add(rotor);
  const t = ptext(['103'], mm(2.2), mm(1), { color: '#e6ecf5', opacity: 0.8 });
  g.add(at(t, mm(-1.6), mm(3.81), mm(-2.6)));
  g.position.set(x, y, z);
  g.rotation.y = rot;
  return g;
}

/**
 * Sensör modülü kartı: pin sırası kartın +z kenarında, kart −z yönüne uzanır, başlık aşağı (breadboard'a).
 * w (x), d (z) mm; edge: pin merkezinin kenardan uzaklığı. draw(ctx, S) kart-yerel koordinatlarla serigrafi.
 * Dönüş: { g, top, P(lx, lz) → [x, z] dünya, W, D }
 */
function moduleBoard(c, { w, d, color = 'blue', edge = 1.4, holes = [], labels, labelOff = 2.3, draw }) {
  const pins = T(c);
  const names = localTerminals(c).map((p) => p.name);
  const xs = pins.map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const W = mm(w);
  const D = mm(d);
  const cz = pins[0][1] - D / 2 + mm(edge);
  const BY = mm(2.5);
  const px = Math.min(140, 512 / Math.max(W, D));
  const g = new THREE.Group();
  const board = pcb(W, D, {
    color,
    px,
    holes: holes.map(([x, z, r]) => [mm(x), mm(z), mm(r)]),
    draw: (ctx, S) => {
      if (draw) draw(ctx, S);
      pins.forEach(([x, z], i) => silkPad(ctx, S, x - cx, z - cz, 0.85, i === 0));
      (labels ?? names).forEach((n, i) => silkText(ctx, S, n, pins[i][0] - cx, pins[i][1] - cz - mm(labelOff), 1.05, { rot: n.length > 3 ? -PI / 2 : 0 }));
    },
  });
  board.position.set(cx, BY, cz);
  g.add(board);
  g.add(headerDown(pins, BY));
  const top = BY + mm(1.6);
  for (const [x, z] of pins) g.add(at(lathe([[mm(0.95), 0], [mm(0.8), mm(0.25)], [mm(0.42), mm(0.75)], [mm(0.33), mm(0.8)]], M.solder(), 16), x, top, z));
  const P = (lx, lz) => [cx + mm(lx), cz + mm(lz)];
  return { g, top, P, W, D, cx, cz };
}
/** Kart serigrafisi için mm → kart-yerel birim */
const L = (v) => mm(v);

// ---------------------------------------------------------------- DIP entegreler (gerçek üst baskılar)

const DIP_MARKS = {
  hc02: { lines: ['SN74HC02N'], sub: 'K2336', logo: 'TI' },
  hc14: { lines: ['SN74HC14N'], sub: 'K2341', logo: 'TI' },
  hc10: { lines: ['SN74HC10N'], sub: 'K2329', logo: 'TI' },
  hc11: { lines: ['SN74HC11N'], sub: 'K2318', logo: 'TI' },
  hc27: { lines: ['SN74HC27N'], sub: 'K2322', logo: 'TI' },
  cd4001: { lines: ['CD4001BE'], sub: '2331  G4', logo: 'TI' },
  cd4011: { lines: ['CD4011BE'], sub: '2338  G4', logo: 'TI' },
  cd4069: { lines: ['CD4069UBE'], sub: '2327  G4', logo: 'TI' },
  cd4070: { lines: ['CD4070BE'], sub: '2319  G4', logo: 'TI' },
  cd4071: { lines: ['CD4071BE'], sub: '2334  G4', logo: 'TI' },
  cd4081: { lines: ['CD4081BE'], sub: '2340  G4', logo: 'TI' },
  cd4093: { lines: ['CD4093BE'], sub: '2329  G4', logo: 'TI' },
  lm741: { lines: ['UA741CP'], sub: '2344 K4', logo: 'TI' },
  tl072: { lines: ['TL072CP'], sub: '2339 HJ', logo: 'TI' },
  lm393: { lines: ['LM393P'], sub: '2342 E4', logo: 'TI' },
  mcp6002: { lines: ['MCP6002', 'I/P'], sub: '2336 2BK' },
  lm386: { lines: ['LM386N-1'], sub: '2329 NOPB', logo: 'TI' },
  lm324: { lines: ['LM324N'], sub: '2340 3KM', logo: 'TI' },
  lm339: { lines: ['LM339N'], sub: '2335 E4', logo: 'TI' },
};
const dipNew = dipWith(DIP_MARKS);

// ---------------------------------------------------------------- koruma elemanları

/** P6KE…CA (DO-15): Ø 3,6 × 7,6 mm siyah gövde, çift yönlü olduğu için katot bandı yok */
function tvs(c) {
  const g = new THREE.Group();
  const half = Math.abs(localTerminals(c)[0].x);
  const Lb = mm(7.6);
  const R = mm(1.8);
  const y = R + mm(0.8);
  const b = latheX([[-Lb / 2, 0.001], [-Lb / 2, R * 0.8], [-Lb / 2 + mm(0.5), R], [Lb / 2 - mm(0.5), R], [Lb / 2, R * 0.8], [Lb / 2, 0.001]], pbr(0x1a1b1e, { rough: 0.45 }), 36);
  b.position.y = y;
  g.add(b);
  const v = Number(c.props.vbr) || 6.8;
  const code = Number.isInteger(v) ? String(v) : String(v).replace('.', 'V');
  const t = ptext(['P6KE', `${code}CA`], Lb * 0.6, R * 1.2, { color: '#c9ccd1', opacity: 0.85 });
  g.add(at(t, 0, y + R * 0.995, 0));
  axialLeads(g, half, Lb / 2, y, mm(0.4));
  return g;
}

/** 07D serisi metal oksit varistör: mavi epoksi disk Ø 9 × 4 mm, beyaz baskı, 5 mm bacak adımı (kıvrımlı) */
function mov(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const r = mm(4.5);
  const t = mm(4.2);
  const lift = mm(3);
  const geo = new THREE.SphereGeometry(1, 36, 22);
  geo.scale(r, r, t / 2);
  const bm = pbr(0x1f4fae, { rough: 0.4, clearcoat: 0.4 });
  g.add(at(new THREE.Mesh(geo, bm), 0, lift + r, 0));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(r * 0.55, mm(1.4), t * 0.4), bm), 0, lift + mm(0.4), 0));
  const v = Number(c.props.vbr) || 22;
  const txt = vtext(r * 1.5, r * 1.0, (ctx, W, H) => lines(ctx, W, H, ['07D', `${v}0K`], { color: '#f1f3f7', scale: 0.7 }), { opacity: 0.9 });
  g.add(at(txt, 0, lift + r * 1.02, t / 2 + mm(0.05)));
  // kıvrımlı (kink) bacaklar
  const k = Math.min(Math.abs(pins[0][0]), mm(2.5));
  pins.forEach(([px, pz], i) => {
    const s = i ? 1 : -1;
    g.add(wirePath([[s * k, lift + mm(0.5), 0], [s * k, lift - mm(0.6), 0], [s * (k + mm(0.5)), lift - mm(1.1), 0], [s * k, lift - mm(1.6), 0], [px, mm(0.8), pz], [px, 0, pz]], mm(0.3)));
  });
  return g;
}

/** BPW34: 4,3 × 5,4 × 3,2 mm siyah yassı gövde, şeffaf epoksi pencere, 7,5 mm² silisyum yonga */
function photodiode(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const bw = mm(4.3);
  const bd = mm(5.4);
  const y0 = mm(0.5);
  const hb = mm(2.4);
  g.add(at(rbox(bw, hb, bd, pbr(0x111214, { rough: 0.55 }), mm(0.2)), 0, y0 + hb / 2, 0));
  // katot köşe pahı (görsel işaret): +x tarafında küçük açık gri üçgen
  const cut = rbox(mm(0.9), mm(0.05), mm(0.9), pbr(0x50535a, { rough: 0.6 }), 0);
  cut.rotation.y = PI / 4;
  g.add(at(cut, bw / 2 - mm(0.2), y0 + hb + mm(0.81), bd / 2 - mm(0.2)));
  // yonga: koyu mavi-gri yansıma önleyici kaplama, gümüş bağlantı pedi ve altın tel
  const die = rbox(mm(2.75), mm(0.25), mm(2.75), pbr(0x3a3f66, { metal: 0.5, rough: 0.25 }), 0);
  g.add(at(die, 0, y0 + hb + mm(0.12), mm(0.2)));
  g.add(at(rbox(mm(0.5), mm(0.06), mm(0.5), M.alu(), 0), mm(-0.9), y0 + hb + mm(0.27), mm(-0.9)));
  g.add(at(rbox(mm(2.75), mm(0.04), mm(0.18), M.alu(), 0), 0, y0 + hb + mm(0.26), mm(1.5)));
  g.add(wirePath([[mm(-0.9), y0 + hb + mm(0.3), mm(-0.9)], [mm(-1.3), y0 + hb + mm(0.6), mm(-1.6)], [mm(-1.6), y0 + hb + mm(0.15), mm(-2.1)]], mm(0.04), M.gold(), 5));
  // şeffaf epoksi pencere (üst katman)
  const win = rbox(bw - mm(0.3), mm(0.8), bd - mm(0.3), pbr(0xdfe9ea, { rough: 0.05, opacity: 0.28, noise: false }), mm(0.2));
  g.add(at(win, 0, y0 + hb + mm(0.4), 0));
  const rim = rbox(bw, mm(0.8), bd, pbr(0x111214, { rough: 0.5, opacity: 0.0, noise: false }), mm(0.2));
  rim.visible = false;
  g.add(rim);
  // yassı bacaklar: gövde yanlarından çıkar, aşağı kıvrılır
  pins.forEach(([px, pz]) => {
    const s = Math.sign(px) || 1;
    g.add(strip([s * (bw / 2 - mm(0.2)), y0 + mm(0.9), pz], [px, y0 + mm(0.9), pz], mm(0.7), mm(0.25)));
    g.add(strip([px, y0 + mm(1.0), pz], [px, 0, pz], mm(0.5), mm(0.25)));
  });
  return g;
}

/** RXEF tipi polimer PTC: sarı daldırma disk 7,4 × 9 × 3 mm, kıvrımlı bacaklar 5,1 mm */
function polyfuse(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const w = mm(7.4);
  const h = mm(8.4);
  const t = mm(3);
  const lift = mm(2.8);
  const bm = pbr(0xe6b51e, { rough: 0.42, clearcoat: 0.35 });
  const body = rbox(w, h, t, bm, mm(1.4), 4);
  g.add(at(body, 0, lift + h / 2, 0));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(w * 0.35, mm(1.3), t * 0.42), bm), 0, lift + mm(0.3), 0));
  const hold = Number(c.props.hold) || 0.5;
  const code = String(Math.round(hold * 100)).padStart(3, '0');
  const txt = vtext(w * 0.8, h * 0.55, (ctx, W, H) => lines(ctx, W, H, ['XF', code], { color: '#2a2108', scale: 0.72 }), { opacity: 0.88 });
  g.add(at(txt, 0, lift + h * 0.55, t / 2 + mm(0.03)));
  const k = mm(2.55);
  pins.forEach(([px, pz], i) => {
    const s = i ? 1 : -1;
    g.add(wirePath([[s * mm(1.6), lift + mm(0.6), 0], [s * mm(1.6), lift - mm(0.4), 0], [s * k, lift - mm(1.0), 0], [s * k, lift - mm(1.5), 0], [px, mm(0.6), pz], [px, 0, pz]], mm(0.3)));
  });
  return g;
}

// ---------------------------------------------------------------- pasifler

/** HC-49/S kristal (11 × 4,6 × 3,5 mm) ya da 32,768 kHz saat kristali (Ø 2 × 6 mm silindir) */
function crystal(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const f = Number(c.props.freq) || 16;
  if (f < 1) {
    // 2 × 6 mm tüp kristal: ayakta, iki ince bacak
    const lift = mm(1.5);
    const can = lathe([[0.001, 0], [mm(0.9), 0], [mm(1), mm(0.3)], [mm(1), mm(5.7)], [mm(0.85), mm(6)], [0.001, mm(6)]], M.nickel(), 28);
    can.position.y = lift;
    g.add(can);
    g.add(at(cylY(mm(0.8), mm(0.8), mm(0.4), pbr(0x1b1c1e, { rough: 0.6 }), 20), 0, lift - mm(0.15), 0));
    const t = vtext(mm(1.6), mm(4.4), (ctx, W, H) => {
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-PI / 2);
      lines(ctx, H, W, ['32.768K'], { color: '#40444a' });
      ctx.restore();
    }, { opacity: 0.85 });
    g.add(at(t, 0, lift + mm(3), mm(1.02)));
    pins.forEach(([px, pz], i) => {
      const s = i ? 1 : -1;
      g.add(wirePath([[s * mm(0.35), lift - mm(0.2), 0], [s * mm(0.35), lift - mm(0.6), 0], [px, mm(0.6), pz], [px, 0, pz]], mm(0.15)));
    });
    return g;
  }
  const lift = mm(0.5);
  const fs = f.toFixed(3);
  const can = crystalHC49(fs, { lift });
  g.add(can);
  // alt flanş (kaynak kenarı) ve yalıtım pulu
  const fl = rbox(mm(11.4), mm(0.45), mm(4.95), M.nickel(), mm(2.4), 3);
  g.add(at(fl, 0, lift + mm(0.22), 0));
  g.add(at(ptext(['SKC'], mm(3), mm(1.2), { color: '#3a3d42', opacity: 0.8 }), mm(-3.6), lift + mm(3.52), 0));
  pins.forEach(([px, pz], i) => {
    const s = i ? 1 : -1;
    g.add(wirePath([[s * mm(2.44), lift + mm(0.1), 0], [px, mm(0.2), pz], [px, 0, pz]], mm(0.22)));
  });
  return g;
}

const TANT_CODE = { 1: '105', 2.2: '225', 4.7: '475', 10: '106', 22: '226', 47: '476' };
/** Daldırma tantal: sarı-turuncu damla, + işareti ve kod (106 16V); boyut CV'ye göre */
function tantalum(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const uF = Number(c.props.capacitance) || 10;
  const V = Number(c.props.ratedVoltage) || 16;
  const cv = uF * V;
  const [w, h, t] = cv <= 120 ? [4.6, 7.5, 3] : cv <= 400 ? [5.5, 8.8, 3.5] : [6.5, 10.5, 4.2];
  const lift = mm(2.4);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xe3a11c, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  const geo = new THREE.SphereGeometry(1, 32, 22);
  // damla: üst yarım küre geniş, alt kısım daralır
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const yy = pos.getY(i);
    const k = yy < 0 ? 1 - 0.35 * yy * yy : 1;
    pos.setXYZ(i, pos.getX(i) * k * mm(w) / 2, yy * mm(h) / 2, pos.getZ(i) * k * mm(t) / 2);
  }
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, bodyMat);
  g.add(at(body, 0, lift + mm(h) / 2, 0));
  const vs = String(V).replace('.', ',');
  const txt = vtext(mm(w) * 0.72, mm(h) * 0.52, (ctx, W, H) => {
    lines(ctx, W, H * 0.66, [TANT_CODE[uF] || '106'], { color: '#3b2604', scale: 0.82, weight: 800 });
    ctx.save();
    ctx.translate(0, H * 0.62);
    lines(ctx, W, H * 0.36, [`${vs}V`], { color: '#3b2604', scale: 0.8 });
    ctx.restore();
  }, { opacity: 0.9 });
  g.add(at(txt, mm(0.25), lift + mm(h) * 0.45, mm(t) / 2 + mm(0.05)));
  // + işareti (artı bacak −x tarafında) ve kutup çizgisi
  const plus = vtext(mm(1.6), mm(1.6), (ctx, W, H) => lines(ctx, W, H, ['+'], { color: '#3b2604', weight: 900, scale: 1.1 }), { opacity: 0.95 });
  g.add(at(plus, -mm(w) * 0.3, lift + mm(h) * 0.78, mm(t) * 0.36));
  plus.rotation.x = -0.6;
  pins.forEach(([px, pz], i) => {
    const s = i ? 1 : -1;
    g.add(wirePath([[s * mm(1.27), lift + mm(0.8), 0], [s * mm(1.27), lift - mm(0.6), 0], [px, mm(0.8), pz], [px, 0, pz]], mm(0.25)));
  });
  g.userData.bodyMat = bodyMat;
  return g;
}

const RN_CODE = { 220: '221', 330: '331', 1000: '102', 4700: '472', 10000: '103', 100000: '104' };
/** SIP-9 direnç dizisi (Bourns 4609X): 22,6 × 5 × 2,5 mm siyah gövde, pin 1 noktası, beyaz baskı */
function resnet(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const xs = pins.map((p) => p[0]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const Lb = Math.max(...xs) - Math.min(...xs) + mm(2.3);
  const H = mm(5);
  const Tt = mm(2.5);
  const y0 = mm(0.8);
  g.add(at(rbox(Lb, H, Tt, pbr(0x16171a, { rough: 0.5 }), mm(0.5)), cx, y0 + H / 2, 0));
  const code = RN_CODE[c.props.resistance] || '103';
  const txt = vtext(Lb * 0.86, H * 0.5, (ctx, W, Hh) => lines(ctx, W, Hh, [`4609X-101-${code}LF`], { color: '#eceef1', scale: 0.7, weight: 600 }), { opacity: 0.9 });
  g.add(at(txt, cx + mm(0.7), y0 + H * 0.5, Tt / 2 + mm(0.03)));
  const dot = cylZ(mm(0.45), mm(0.05), pbr(0xf0f0ee, { rough: 0.5 }), 16);
  g.add(at(dot, Math.min(...xs), y0 + H * 0.5, Tt / 2 + mm(0.03)));
  for (const [px, pz] of pins) {
    g.add(strip([px, y0 + mm(0.5), pz], [px, y0 - mm(0.8), pz], mm(1.0), mm(0.3)));
    g.add(strip([px, y0 - mm(0.8), pz], [px, 0, pz], mm(0.5), mm(0.25)));
  }
  return g;
}

/** Eksenel ferrit boncuk: gri Ø 3,5 × 3,5 mm, kalaylı tel üzerinde */
function ferrite(c) {
  const g = new THREE.Group();
  const half = Math.abs(localTerminals(c)[0].x);
  const R = mm(1.75);
  const y = R + mm(1.2);
  const bead = latheX([[-mm(1.75), mm(0.45)], [-mm(1.75), R * 0.92], [-mm(1.55), R], [mm(1.55), R], [mm(1.75), R * 0.92], [mm(1.75), mm(0.45)]], pbr(0x55585e, { rough: 0.85 }), 28);
  bead.position.y = y;
  g.add(bead);
  for (const s of [-1, 1]) g.add(wirePath([[s * mm(1.5), y, 0], [s * (half - mm(0.5)), y, 0], [s * half, y - mm(0.5), 0], [s * half, 0, 0]], mm(0.3)));
  return g;
}

// ---------------------------------------------------------------- anahtarlar

/** MTS-102: 13 × 8 × 10 mm gövde, M6 dişli burç + somun, krom kol (toB'ye göre ±18° yatar) */
function toggle(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const yb = mm(5);
  const BW = mm(13);
  const BD = mm(8);
  // siyah fenolik taban + nikel çerçeve
  g.add(at(rbox(BW, mm(7.5), BD, pbr(0x16171a, { rough: 0.5 }), mm(0.4)), 0, yb + mm(3.75), 0));
  g.add(at(rbox(BW + mm(0.3), mm(2.5), BD + mm(0.3), M.nickel(), mm(0.3)), 0, yb + mm(8.75), 0));
  const top = yb + mm(10);
  // dişli burç: testere dişi profil
  const prof = [[mm(2.2), top], [mm(3), top]];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const y = top + mm(0.5) + i * mm(0.7);
    prof.push([mm(3), y], [mm(2.65), y + mm(0.35)]);
  }
  prof.push([mm(3), top + mm(9)], [mm(2.3), top + mm(9)], [mm(2.3), top + mm(8)]);
  g.add(lathe(prof, M.nickel(), 24));
  // somun (M6, anahtar ağzı 8 mm) ve tırnaklı pul
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(mm(4.6), mm(4.6), mm(2), 6), pbr(0xd4d8dd, { metal: 1, rough: 0.25 }));
  g.add(at(nut, 0, top + mm(3.2), 0));
  g.add(at(cylY(mm(4.8), mm(4.8), mm(0.5), M.nickel(), 28), 0, top + mm(1.9), 0));
  g.add(at(rbox(mm(1.5), mm(0.5), mm(2.2), M.nickel(), 0), mm(4.9), top + mm(1.9), 0));
  // kol
  const lever = new THREE.Group();
  const chrome = pbr(0xeef0f3, { metal: 1, rough: 0.12 });
  lever.add(lathe([[mm(1.9), -mm(1.2)], [mm(1.9), 0], [mm(1.55), mm(1.5)], [mm(1.35), mm(9.5)], [mm(1.5), mm(10.4)], [mm(1.2), mm(11.2)], [0.001, mm(11.4)]], chrome, 24));
  lever.position.set(0, top + mm(8.4), 0);
  g.add(lever);
  // lehim tırnakları (4,7 mm adım, delikli) → terminallere kıvrılan bacaklar
  pins.forEach(([px, pz], i) => {
    const lx = (i - 1) * mm(4.7);
    g.add(at(rbox(mm(2), mm(4), mm(0.5), M.tin(), 0), lx, yb - mm(2), 0));
    g.add(at(cylZ(mm(0.55), mm(0.55), pbr(0x0b0b0c, { rough: 0.9 }), 12), lx, yb - mm(2.6), 0));
    g.add(wirePath([[lx, yb - mm(3.8), 0], [lx, mm(1.4), 0], [px, mm(0.5), pz], [px, 0, pz]], mm(0.3)));
  });
  g.userData.lever = lever;
  g.userData.tilt = c.props.toB ? 0.32 : -0.32;
  lever.rotation.z = g.userData.tilt;
  return g;
}

/** KCD1-101 rocker: 21 × 15 mm çerçeve, 19 × 13 × 11 mm gövde, I/O tahterevalli (closed'a göre yatar) */
function rocker(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const yb = mm(6);
  const blk = pbr(0x141518, { rough: 0.45 });
  g.add(at(rbox(mm(19), mm(11), mm(13), blk, mm(0.6)), 0, yb + mm(5.5), 0));
  // geçme tırnakları (yanlarda)
  for (const s of [-1, 1]) {
    const tab = rbox(mm(0.8), mm(5), mm(5), blk, mm(0.2));
    tab.rotation.z = s * 0.15;
    g.add(at(tab, s * mm(9.7), yb + mm(7), 0));
  }
  const ft = yb + mm(11);
  // çerçeve: içi boş kasnak
  const outer = roundRectPts(mm(21), mm(15), mm(1));
  const inner = roundRectPts(mm(17.6), mm(11.6), mm(0.6)).reverse();
  const fr = new THREE.Mesh(
    (() => {
      const s = new THREE.Shape(outer.map(([x, z]) => new THREE.Vector2(x, -z)));
      s.holes.push(new THREE.Path(inner.map(([x, z]) => new THREE.Vector2(x, -z))));
      const geo = new THREE.ExtrudeGeometry(s, { depth: mm(2), bevelEnabled: true, bevelThickness: mm(0.3), bevelSize: mm(0.3), bevelSegments: 2 });
      geo.rotateX(-PI / 2);
      return geo;
    })(),
    blk,
  );
  fr.position.y = ft;
  g.add(fr);
  // tahterevalli: profil XY'de, üst yüz V (uçlar 3 mm, orta 4,5 mm), z boyunca 11 mm
  const rk = new THREE.Group();
  const half = mm(8.6);
  const he = mm(2.6);
  const hm = mm(4.2);
  const body = extrudeXY([[-half, -mm(1.5)], [half, -mm(1.5)], [half, he], [0, hm], [-half, he]], mm(11.2), pbr(0x1a1b1e, { rough: 0.38 }), [], mm(0.2));
  rk.add(body);
  const ang = Math.atan2(hm - he, half);
  const faceLen = Math.hypot(half, hm - he);
  const mk = (label, sx) => {
    const holder = new THREE.Group();
    const d = vtext(faceLen * 0.55, mm(6), (ctx, W, H) => {
      ctx.strokeStyle = ctx.fillStyle = '#f2f2ef';
      ctx.lineWidth = W * 0.07;
      if (label === 'I') {
        ctx.fillRect(W / 2 - W * 0.04, H * 0.2, W * 0.08, H * 0.6);
      } else {
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, Math.min(W, H) * 0.28, 0, PI * 2);
        ctx.stroke();
      }
    }, { opacity: 0.95 });
    d.rotation.x = -PI / 2;
    holder.add(d);
    holder.rotation.z = -sx * ang;
    holder.position.set(sx * half / 2, (he + hm) / 2 + mm(0.25), 0);
    rk.add(holder);
  };
  mk('I', -1);
  mk('O', 1);
  rk.position.set(0, ft + mm(1.2), 0);
  g.add(rk);
  // 4,8 mm faston tırnakları ve terminallere bacaklar
  pins.forEach(([px, pz], i) => {
    const lx = (i ? 1 : -1) * mm(5);
    g.add(at(rbox(mm(4.8), mm(4.5), mm(0.8), M.brass(), 0), lx, yb - mm(2.25), 0));
    g.add(at(cylZ(mm(0.8), mm(0.85), pbr(0x0b0b0c, { rough: 0.9 }), 14), lx, yb - mm(2.5), 0));
    g.add(wirePath([[lx, yb - mm(4.3), 0], [lx, mm(1.2), 0], [px, mm(0.5), pz], [px, 0, pz]], mm(0.35)));
  });
  g.userData.rk = rk;
  g.userData.tilt = c.props.closed ? ang : -ang;
  rk.rotation.z = g.userData.tilt;
  return g;
}

/** KW11-3Z mikro switch: 20 × 10,2 × 6,4 mm gövde, çelik makaralı kol (pressed'a göre iner) */
function microswitch(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const yb = mm(4.5);
  const BL = mm(20);
  const BH = mm(10.2);
  const BT = mm(6.4);
  g.add(at(rbox(BL, BH, BT, pbr(0x17181b, { rough: 0.45 }), mm(0.5)), 0, yb + BH / 2, 0));
  // montaj delikleri (Ø 2,3, 9,5 mm aralık)
  const holeM = pbr(0x050506, { rough: 0.9 });
  for (const s of [-1, 1]) g.add(at(cylZ(mm(1.15), BT + mm(0.1), holeM, 16), s * mm(4.75), yb + mm(3.4), 0));
  const t = vtext(mm(7), mm(2.6), (ctx, W, H) => lines(ctx, W, H, ['KW11-3Z', '5A 250VAC'], { color: '#d8dadf', scale: 0.7, weight: 600 }), { opacity: 0.85 });
  g.add(at(t, 0, yb + mm(7.2), BT / 2 + mm(0.02)));
  // basma pimi (kırmızı)
  g.add(at(rbox(mm(1.6), mm(1.2), mm(2.8), pbr(0xb71c1c, { rough: 0.5 }), mm(0.3)), mm(3.5), yb + BH + mm(0.5), 0));
  // kol: +x ucundaki menteşeden −x'e uzanan çelik şerit + makara
  const lev = new THREE.Group();
  const steel = pbr(0xc7ccd2, { metal: 1, rough: 0.3 });
  lev.add(at(rbox(mm(18), mm(0.35), mm(4), steel, 0), -mm(9), 0, 0));
  lev.add(at(rbox(mm(1.2), mm(2.2), mm(4), steel, 0), -mm(17.6), mm(1.0), 0));
  const roller = cylZ(mm(2.4), mm(3.2), pbr(0x2a2b2f, { rough: 0.4 }), 24);
  lev.add(at(roller, -mm(17.6), mm(2.6), 0));
  lev.add(at(cylZ(mm(0.5), mm(4.4), M.steel(), 10), -mm(17.6), mm(2.6), 0));
  lev.position.set(mm(8.8), yb + BH + mm(0.6), 0);
  g.add(lev);
  g.add(at(rbox(mm(1.6), mm(1.6), mm(4.6), steel, mm(0.3)), mm(8.9), yb + BH + mm(0.2), 0));
  // 3,2 mm lehim tırnakları (7,3 mm adım) → terminallere bacaklar
  pins.forEach(([px, pz], i) => {
    const lx = (i - 1) * mm(7.3);
    g.add(at(rbox(mm(3.2), mm(3.6), mm(0.5), M.tin(), 0), lx, yb - mm(1.8), 0));
    g.add(at(cylZ(mm(0.6), mm(0.55), holeM, 12), lx, yb - mm(1.6), 0));
    g.add(wirePath([[lx, yb - mm(3.5), 0], [lx, mm(0.9), 0], [px, mm(0.4), pz], [px, 0, pz]], mm(0.3)));
  });
  g.userData.lev = lev;
  g.userData.tilt = c.props.pressed ? -0.03 : -0.2;
  lev.rotation.z = g.userData.tilt;
  return g;
}

const CAP_COLORS = { red: 0xd42a2a, blue: 0x2457c9, yellow: 0xf0c419, green: 0x2a9a46, black: 0x1d1e21, white: 0xeeeeea };
/** 12 × 12 × 7,3 mm tact buton + Ø 11,5 mm yuvarlak kapak; 4 bacak (12,5 × 5 mm), basınca kapak iner */
function bigbutton(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const cz = -mm(2.54);
  const y0 = mm(0.6);
  g.add(at(rbox(mm(12), mm(3.4), mm(12), pbr(0x141518, { rough: 0.5 }), mm(0.4)), 0, y0 + mm(1.7), cz));
  // çelik kapak ve yan tırnaklar
  g.add(at(rbox(mm(12.1), mm(0.3), mm(12.1), M.steel(), mm(0.15)), 0, y0 + mm(3.55), cz));
  for (const s of [-1, 1]) g.add(at(rbox(mm(0.3), mm(2.4), mm(3), M.steel(), 0), s * mm(6.1), y0 + mm(2.5), cz));
  for (const [dx, dz] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]]) g.add(at(cylY(mm(0.6), mm(0.6), mm(0.35), M.steel(), 10), mm(dx), y0 + mm(3.8), cz + mm(dz)));
  // kare gövde boynu (kapağın oturduğu)
  g.add(at(cylY(mm(3.3), mm(3.3), mm(1), pbr(0x26272b, { rough: 0.5 }), 24), 0, y0 + mm(4.1), cz));
  const capC = CAP_COLORS[c.props.capColor] ?? CAP_COLORS.red;
  const cap = lathe([[0.001, mm(4.2)], [mm(3.5), mm(4.15)], [mm(4.9), mm(3.9)], [mm(5.6), mm(3.3)], [mm(5.75), mm(2.4)], [mm(5.75), 0], [mm(5.1), 0]], pbr(capC, { rough: 0.35, clearcoat: 0.3 }), 40);
  const capG = new THREE.Group();
  capG.add(cap);
  capG.position.set(0, y0 + mm(4.4), cz);
  g.add(capG);
  // bacaklar: 12,5 mm aralıktan terminallere (x = ±5,08) kıvrılır; arka çift süs (breadboard'a girer)
  pins.forEach(([px, pz]) => {
    const s = Math.sign(px) || 1;
    for (const zz of [pz, pz - mm(5.08)]) {
      g.add(strip([s * mm(6.25), y0 + mm(1.5), zz], [s * mm(6.25), y0, zz], mm(0.7), mm(0.3)));
      g.add(strip([s * mm(6.25), y0, zz], [px, mm(-0.2), zz], mm(0.7), mm(0.3)));
      g.add(strip([px, 0, zz], [px, -mm(3), zz], mm(0.7), mm(0.3)));
    }
  });
  g.userData.cap = capG;
  g.userData.capY = capG.position.y;
  capG.position.y -= c.props.pressed ? mm(0.9) : 0;
  return g;
}

// ---------------------------------------------------------------- güç bağlantıları

/** DC-005 jak (14,2 × 9 × 11 mm) + takılı 5,5/2,1 fiş ve kablo; jak ağzı −z'ye bakar */
function barreljack(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const blk = pbr(0x151619, { rough: 0.5 });
  const z0 = mm(3);
  const z1 = z0 - mm(14.2);
  const cy = mm(6.5);
  const body = rbox(mm(9), mm(11), mm(14.2), blk, mm(0.5));
  g.add(at(body, 0, mm(5.5), (z0 + z1) / 2));
  // ön ağız kasnağı
  g.add(at(cylZ(mm(4.4), mm(1.2), blk, 32), 0, cy, z1 - mm(0.5)));
  g.add(at(cylZ(mm(3.2), mm(0.3), pbr(0x050506, { rough: 0.9 }), 28), 0, cy, z1 - mm(1.0)));
  // fiş: metal kovan + kalıplı gövde + gerilme önleyici
  g.add(at(cylZ(mm(2.75), mm(2), M.nickel(), 28), 0, cy, z1 - mm(1.8)));
  const plug = latheX([[0, mm(4.2)], [mm(1), mm(4.5)], [mm(16), mm(4.5)], [mm(17), mm(4.1)], [mm(19), mm(3.2)], [mm(27), mm(2.4)], [mm(28), mm(2.1)]], pbr(0x1a1b1e, { rough: 0.55 }), 32);
  plug.rotation.y = PI / 2;
  plug.position.set(0, cy, z1 - mm(2.8));
  g.add(plug);
  // tutma kanalları
  for (let i = 0; i < 5; i++) g.add(at(cylZ(mm(4.56), mm(0.5), pbr(0x101113, { rough: 0.7 }), 32), 0, cy, z1 - mm(6 + i * 2)));
  // kablo: fişten çıkıp yere iner, uzaklaşır
  const zc = z1 - mm(30.8);
  g.add(softWire([[0, cy, zc + mm(0.5)], [0, cy, zc - mm(8)], [mm(4), mm(2.5), zc - mm(20)], [mm(14), mm(1.8), zc - mm(32)], [mm(28), mm(1.8), zc - mm(38)]], mm(1.75), WIRE.black(), 40));
  // fiş üstü gerilim baskısı (gerilim değişince yeniden çizilir)
  const lbl = vtext(mm(10), mm(4), (ctx, W, H) => drawVLabel(ctx, W, H, c.props.voltage), { opacity: 0.9 });
  lbl.rotation.set(-PI / 2, 0, PI / 2);
  g.add(at(lbl, 0, cy + mm(4.52), z1 - mm(11)));
  // yassı bacaklar
  for (const [px, pz] of pins) g.add(strip([px, mm(0.6), pz], [px, -mm(2.5), pz], mm(1.5), mm(0.4)));
  g.add(strip([mm(4.6), mm(2), mm(-3)], [mm(4.6), -mm(2.5), mm(-3)], mm(0.4), mm(1.5)));
  Object.assign(g.userData, { lbl, vKey: c.props.voltage });
  return g;
}
function drawVLabel(ctx, W, H, v) {
  ctx.clearRect(0, 0, W, H);
  const amps = { 5: '2A', 9: '1A', 12: '2A' }[v] || '';
  lines(ctx, W, H, [`DC ${v}V ${amps}`], { color: '#d9dbe0', scale: 0.7, weight: 700 });
}

/** USB-C güç kartı: 12 × 13 mm, 16 pin dişi konnektör (8,94 × 3,26 × 7,35 mm), CC dirençleri 5,1 kΩ */
function usbc(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 12,
    d: 14,
    color: 'black',
    labels: ['V+', 'G'],
    draw: (ctx, S) => {
      silkText(ctx, S, 'TYPE-C', 0, L(0.8), 1.3);
      silkText(ctx, S, '5V', L(-4), L(3.2), 1.1);
      trace(ctx, S, [[L(-2.54), L(5.6)], [L(-2.54), L(-1)]], 0.6);
      trace(ctx, S, [[L(2.54), L(5.6)], [L(2.54), L(-1)]], 0.6);
    },
  });
  // CC1/CC2 5,1 kΩ (kod 512)
  for (const lx of [-3.6, 3.6]) {
    const [x, z] = P(lx, 2.6);
    g.add(r0603(x, z, top, PI / 2));
  }
  // konnektör: stadyum kesitli nikel kabuk, içinde dil ve kontaklar; ağız −z kenardan 0,6 mm taşar
  const sh = new THREE.Group();
  const shellM = pbr(0xd0d4d9, { metal: 1, rough: 0.28 });
  const dep = mm(7.35);
  sh.add(extrudeXY(stadium(mm(8.94), mm(3.26)), dep, shellM, [stadium(mm(8.34), mm(2.66))]));
  sh.add(at(extrudeXY(stadium(mm(8.4), mm(2.7)), mm(0.4), shellM), 0, 0, dep / 2 - mm(0.2)));
  sh.add(at(rbox(mm(6.6), mm(0.7), dep - mm(1.2), pbr(0x1b1c1f, { rough: 0.5 }), mm(0.15)), 0, 0, mm(0.6)));
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * mm(0.5);
    for (const s of [-1, 1]) sh.add(at(rbox(mm(0.25), mm(0.04), mm(3), M.gold(), 0), x, s * mm(0.37), -dep / 2 + mm(2.4)));
  }
  // montaj ayakları
  for (const s of [-1, 1]) sh.add(at(rbox(mm(0.8), mm(1.6), mm(1.2), shellM, 0), s * mm(4.5), -mm(1.6), mm(1.2)));
  const [kx, kz] = P(0, -7 + 3.675 - 0.6);
  sh.position.set(kx, top + mm(1.63), kz);
  g.add(sh);
  return g;
}

/** 503035 LiPo (5 × 30 × 35 mm gümüş kese) + koruma kartı bandı + kırmızı/siyah kablo + JST-PH soket kartı */
function lipo(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 10,
    d: 9,
    color: 'blue',
    labels: ['+', '−'],
    labelOff: 2.4,
    draw: (ctx, S) => silkText(ctx, S, 'PH2.0', 0, L(-3.2), 1.0),
  });
  // JST-PH sağ açılı soket (beyaz) ve takılı fiş
  const ph = pbr(0xefeee8, { rough: 0.55 });
  const [sx, sz] = P(0, -2.2);
  g.add(at(rbox(mm(6), mm(4.6), mm(5.2), ph, mm(0.25)), sx, top + mm(2.3), sz));
  g.add(at(rbox(mm(5), mm(3.4), mm(5.5), ph, mm(0.3)), sx, top + mm(2.1), sz - mm(5)));
  g.add(at(rbox(mm(1.6), mm(0.6), mm(2.4), ph, mm(0.15)), sx, top + mm(4.0), sz - mm(4.4)));
  // pil kesesi
  const bz = sz - mm(14) - mm(17.5);
  const pouch = pbr(0xc8ccd2, { metal: 0.55, rough: 0.38 });
  g.add(at(rbox(mm(30), mm(5), mm(33), pouch, mm(1.4), 3), sx, mm(2.5), bz - mm(1)));
  // kenar kaynak kanatları (yanlara katlanmış)
  for (const s of [-1, 1]) g.add(at(rbox(mm(1), mm(4.4), mm(32), pouch, mm(0.4)), sx + s * mm(15.3), mm(2.5), bz - mm(1)));
  // baş tarafı: koruma kartı + sarı kapton bant
  g.add(at(rbox(mm(29), mm(4.4), mm(4), pbr(0xd89b18, { rough: 0.28, clearcoat: 0.5 }), mm(0.8)), sx, mm(2.3), bz + mm(17.5)));
  // etiket
  const lbl = flatDecal(mm(26), mm(26), (ctx, W, H) => {
    ctx.fillStyle = '#f4f4f1';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c81d22';
    ctx.fillRect(0, 0, W, H * 0.2);
    lines(ctx, W, H * 0.2, ['Li-Polymer'], { color: '#ffffff', scale: 0.7 });
    ctx.save();
    ctx.translate(0, H * 0.22);
    lines(ctx, W, H * 0.6, ['503035', '3.7V 500mAh', '1.85Wh'], { color: '#22262c', scale: 0.62 });
    ctx.restore();
    ctx.save();
    ctx.translate(0, H * 0.8);
    lines(ctx, W, H * 0.18, ['+  RED   −  BLACK'], { color: '#555a62', scale: 0.6, weight: 600 });
    ctx.restore();
  }, { transparent: false });
  g.add(at(lbl, sx, mm(5.02), bz - mm(2.5)));
  // kablolar: koruma bandından sokete
  const ez = bz + mm(19.5);
  for (const [dx, col] of [[-1, 'red'], [1, 'black']]) {
    g.add(softWire([[sx + dx * mm(3), mm(2.4), ez - mm(2)], [sx + dx * mm(3.5), mm(2.6), ez + mm(3)], [sx + dx * mm(1.5), top + mm(2), sz - mm(12)], [sx + dx * mm(1), top + mm(2.1), sz - mm(7.6)]], mm(0.55), WIRE[col](), 30));
  }
  return g;
}

/** 5,08 mm vidalı klemens (KF301-2P / 3P): renk props.color */
const TERM_COL = { blue: 0x1f6fd1, green: 0x23864a, black: 0x1b1c1f };
function termBlock(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const col = TERM_COL[c.props.color] ?? TERM_COL.blue;
  const y = mm(0.4);
  g.add(screwTerminal(pins.length, pins[0][0], 0, y, { color: col }));
  // kutuplar arası geçme çizgileri
  const groove = pbr(0x0c0c0d, { rough: 0.9 });
  for (let i = 1; i < pins.length; i++) g.add(at(rbox(mm(0.25), mm(9.8), mm(7.7), groove, 0), (pins[i - 1][0] + pins[i][0]) / 2, y + mm(4.95), 0));
  // bacaklar (1 × 1 mm kare pim)
  for (const [px, pz] of pins) g.add(at(rbox(mm(1), mm(3.4), mm(1), M.tin(), 0), px, y - mm(1.5), pz));
  return g;
}

// ---------------------------------------------------------------- çıkış elemanları

/** 27 mm piezo disk: pirinç Ø 27 × 0,2, seramik Ø 19,7 (gümüş elektrot), kırmızı/siyah kablo */
function piezo(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const dz = -mm(22);
  const y0 = mm(0.6);
  g.add(at(cylY(mm(13.5), mm(13.5), mm(0.25), pbr(0xcfa64e, { metal: 1, rough: 0.32 }), 64), 0, y0, dz));
  g.add(at(cylY(mm(9.85), mm(9.85), mm(0.3), pbr(0xeeeeea, { rough: 0.6 }), 56), 0, y0 + mm(0.27), dz));
  g.add(at(cylY(mm(9.3), mm(9.3), mm(0.04), pbr(0xd8dadc, { metal: 0.7, rough: 0.35 }), 56), 0, y0 + mm(0.44), dz));
  // lehim noktaları
  const blob = (x, y, z) => g.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(1.1), 14, 8).scale(1, 0.45, 1), M.solder()), x, y, z));
  blob(-mm(3), y0 + mm(0.48), dz + mm(5));
  blob(-mm(7), y0 + mm(0.15), dz + mm(11.5));
  leadWire(g, [[-mm(3), y0 + mm(0.7), dz + mm(5)], [-mm(3.5), mm(3), dz + mm(12)], [pins[0][0], mm(5.5), pins[0][1] - mm(4)]], pins[0], 'red', mm(0.5));
  leadWire(g, [[-mm(7), y0 + mm(0.4), dz + mm(11.5)], [mm(1), mm(3), dz + mm(15)], [pins[1][0], mm(5.5), pins[1][1] - mm(4)]], pins[1], 'black', mm(0.5));
  return g;
}

/** Mini dalgıç pompa: Ø 24 × 30 mm siyah gövde, uçta pompa kafası, yukarı Ø 7,5 çıkış ağzı */
function pump(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const blk = pbr(0x18191c, { rough: 0.32, clearcoat: 0.3 });
  const cy = mm(12);
  const z0 = -mm(9);
  const body = latheX([[0, 0.001], [0, mm(10)], [mm(1), mm(11.6)], [mm(29), mm(12)], [mm(30), mm(11.5)], [mm(30), 0.001]], blk, 40);
  body.rotation.y = PI / 2;
  body.position.set(0, cy, z0);
  g.add(body);
  // kafa: biraz daha geniş, alt düz taban
  const zh = z0 - mm(30);
  g.add(at(cylZ(mm(12.5), mm(10), blk, 40), 0, cy, zh - mm(5)));
  g.add(at(rbox(mm(20), mm(1.6), mm(10), blk, mm(0.4)), 0, mm(0.8), zh - mm(5)));
  // emiş delikleri (uç kapak)
  const holeM = pbr(0x050506, { rough: 0.9 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    g.add(at(cylZ(mm(1.2), mm(0.4), holeM, 12), Math.cos(a) * mm(6.5), cy + Math.sin(a) * mm(6.5), zh - mm(10.05)));
  }
  g.add(at(cylZ(mm(2), mm(0.4), holeM, 14), 0, cy, zh - mm(10.05)));
  // çıkış ağzı (dikenli)
  const noz = lathe([[mm(2.5), 0], [mm(3.75), 0], [mm(3.75), mm(5)], [mm(3.4), mm(5.4)], [mm(3.9), mm(7.5)], [mm(3.3), mm(8)], [mm(3.8), mm(10)], [mm(3.2), mm(10.5)], [mm(2.5), mm(10.5)], [mm(2.5), mm(2)]], blk, 28);
  g.add(at(noz, 0, cy + mm(11), zh - mm(5)));
  // kalıp birleşim çizgileri
  for (const zz of [z0 - mm(10), z0 - mm(20)]) g.add(at(cylZ(mm(12.05), mm(0.4), pbr(0x0d0e10, { rough: 0.6 }), 40), 0, cy, zz));
  // epoksi kapak + kablolar
  g.add(at(cylZ(mm(5), mm(1), pbr(0x101113, { rough: 0.8 }), 24), 0, cy, z0 + mm(0.3)));
  leadWire(g, [[-mm(1.4), cy, z0 + mm(0.5)], [-mm(2.5), cy, z0 + mm(4)], [pins[0][0], mm(7), mm(-2)]], pins[0], 'red', mm(0.55));
  leadWire(g, [[mm(1.4), cy, z0 + mm(0.5)], [mm(2.5), cy, z0 + mm(4)], [pins[1][0], mm(7), mm(-2)]], pins[1], 'black', mm(0.55));
  return g;
}

/** TT redüktörlü motor: sarı dişli kutu 37 × 22,6 × 18,8 mm, gümüş 130 motor (Ø 20 / 15 düzlüklü), beyaz çift-D mil */
function ttmotor(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const yel = pbr(0xf2c21b, { rough: 0.42 });
  const zc = -mm(16);
  const H = mm(22.6);
  const Tz = mm(18.8);
  const x0 = -mm(10);
  const x1 = x0 + mm(37);
  g.add(at(rbox(x1 - x0, H, Tz, yel, mm(1.2)), (x0 + x1) / 2, H / 2, zc));
  // gövde yarı ayrım çizgisi ve vidalar
  g.add(at(rbox(x1 - x0 + mm(0.05), H + mm(0.05), mm(0.3), pbr(0xb88f0c, { rough: 0.6 }), mm(0.8)), (x0 + x1) / 2, H / 2, zc));
  const hole = pbr(0x0a0a0b, { rough: 0.9 });
  for (const [hx, hy] of [[x0 + mm(5), mm(4)], [x0 + mm(5), H - mm(4)], [x1 - mm(17), mm(11.3)]]) g.add(at(cylZ(mm(1.5), Tz + mm(0.1), hole, 16), hx, hy, zc));
  // çıkış mili: göbek halkası + beyaz çift-D
  const shx = x1 - mm(8.5);
  const shy = mm(11.3);
  for (const s of [-1, 1]) g.add(at(cylZ(mm(4.5), mm(1.6), yel, 28), shx, shy, zc + s * (Tz / 2 + mm(0.6))));
  const dd = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * PI * 2;
    dd.push([Math.max(-mm(1.85), Math.min(mm(1.85), Math.cos(a) * mm(2.7))), Math.sin(a) * mm(2.7)]);
  }
  const shaft = new THREE.Group();
  shaft.add(extrudeXY(dd, Tz + mm(20), pbr(0xf3f2ec, { rough: 0.45 })));
  shaft.position.set(shx, shy, zc);
  g.add(shaft);
  // motor: düzlüklü Ø 20 kutu, x0'dan −x'e 25 mm
  const prof = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * PI * 2;
    prof.push([Math.max(-mm(7.5), Math.min(mm(7.5), Math.cos(a) * mm(10))), Math.sin(a) * mm(10)]);
  }
  const can = extrudeXY(prof, mm(22), pbr(0xc9cdd2, { metal: 0.9, rough: 0.3 }));
  can.rotation.y = PI / 2;
  can.position.set(x0 - mm(11), shy, zc);
  g.add(can);
  // motor sabitleme kelepçesi (sarı)
  const clip = extrudeXY(prof.map(([a, b]) => [a * 1.08, b * 1.08]), mm(4), yel);
  clip.rotation.y = PI / 2;
  clip.position.set(x0 - mm(3), shy, zc);
  g.add(clip);
  // arka plastik kapak + pirinç uç tırnakları
  const capP = extrudeXY(prof.map(([a, b]) => [a * 0.96, b * 0.96]), mm(3), pbr(0x1c1d20, { rough: 0.6 }));
  capP.rotation.y = PI / 2;
  capP.position.set(x0 - mm(23.5), shy, zc);
  g.add(capP);
  g.add(at(cylX(mm(1.6), mm(1.5), M.brass(), 16), x0 - mm(25.6), shy, zc));
  const tabs = [shy + mm(5), shy - mm(5)];
  for (const ty of tabs) g.add(at(rbox(mm(2.5), mm(2), mm(0.4), M.brass(), 0), x0 - mm(26), ty, zc));
  leadWire(g, [[x0 - mm(27), tabs[0], zc], [x0 - mm(32), tabs[0] - mm(2), zc + mm(6)], [pins[0][0] - mm(6), mm(7), mm(-3)]], pins[0], 'red', mm(0.55));
  leadWire(g, [[x0 - mm(27), tabs[1], zc], [x0 - mm(30), mm(3), zc + mm(8)], [pins[1][0] - mm(4), mm(5), mm(-4)]], pins[1], 'black', mm(0.55));
  g.userData.shaft = shaft;
  return g;
}

/** KY-008 lazer: 18,5 × 15 mm siyah kart, Ø 6 × 13,5 mm pirinç lazer başlığı (−z'ye bakar), kırmızı nokta + ışın */
function laser(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 15,
    d: 18.5,
    color: 'black',
    labels: ['S', '', '−'],
    holes: [[4.6, -5.8, 1.5]],
    draw: (ctx, S) => silkText(ctx, S, 'KY-008', L(-3), L(-1.2), 1.4),
  });
  const [lx, lz] = P(-1.2, -4.5);
  const ly = top + mm(3.2);
  const brass = pbr(0xc9a24a, { metal: 1, rough: 0.3 });
  const head = latheX([[-mm(6.75), 0.001], [-mm(6.75), mm(2.7)], [-mm(6.4), mm(3)], [mm(6.4), mm(3)], [mm(6.75), mm(2.7)], [mm(6.75), 0.001]], brass, 32);
  head.rotation.y = PI / 2;
  head.position.set(lx, ly, lz);
  g.add(head);
  g.add(at(cylZ(mm(3.05), mm(0.5), brass, 32), lx, ly, lz - mm(3)));
  // ön mercek ve ışık noktası
  const tipZ = lz - mm(6.8);
  g.add(at(cylZ(mm(2), mm(0.2), pbr(0x101012, { rough: 0.1 }), 24), lx, ly, tipZ));
  const dotMat = new THREE.MeshStandardMaterial({ color: 0x5a1010, emissive: 0xff1a1a, emissiveIntensity: 0, roughness: 0.2 });
  g.add(at(cylZ(mm(0.7), mm(0.25), dotMat, 16), lx, ly, tipZ - mm(0.05)));
  // ışın: toplamalı karışımlı ince koni
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const bl = mm(30);
  const beamGeo = new THREE.CylinderGeometry(mm(0.35), mm(0.9), bl, 12, 1, true);
  beamGeo.rotateX(PI / 2);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(lx, ly, tipZ - bl / 2);
  beam.raycast = () => {};
  beam.visible = false;
  g.add(beam);
  addGlow(g, { x: lx, y: ly, z: tipZ - mm(0.3), radius: mm(1.2), color: 0xff2020 });
  // arka sürücü kartı ve bacakları
  g.add(at(cylZ(mm(2.6), mm(0.8), pbr(0x1c5c2c, { rough: 0.5 }), 20), lx, ly, lz + mm(7)));
  g.add(wirePath([[lx - mm(1), ly, lz + mm(7.4)], [lx - mm(1), ly, lz + mm(8.5)], [lx - mm(1), top, lz + mm(8.5)]], mm(0.25)));
  g.add(wirePath([[lx + mm(1), ly, lz + mm(7.4)], [lx + mm(1), ly, lz + mm(8.5)], [lx + mm(1), top, lz + mm(8.5)]], mm(0.25)));
  const [rx, rz] = P(4.6, 1.5);
  g.add(r0603(rx, rz, top, PI / 2));
  Object.assign(g.userData, { dotMat, beamMat, beam });
  return g;
}

/** TEC1-12706: 40 × 40 × 3,8 mm, iki beyaz alümina plaka arasında Bi₂Te₃ peletler; yazılı yüz sıcak taraf */
function peltier(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const zc = -mm(34);
  const cer = pbr(0xf1efe8, { rough: 0.75 });
  g.add(at(rbox(mm(40), mm(0.8), mm(40), cer, mm(0.3)), 0, mm(0.4), zc));
  g.add(at(rbox(mm(40), mm(0.8), mm(40), cer, mm(0.3)), 0, mm(3.4), zc));
  // pelet katmanı: kanvasla pelet ızgarası + beyaz silikon dolgu kenarı
  const pel = canvasTex(256, 32, (ctx, W, H) => {
    ctx.fillStyle = '#e8e6df';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3c3f45';
    for (let i = 0; i < 18; i++) ctx.fillRect(4 + i * 14, 6, 8, H - 12);
  });
  pel.wrapS = THREE.RepeatWrapping;
  const mid = rbox(mm(39), mm(2.2), mm(39), new THREE.MeshStandardMaterial({ map: pel, roughness: 0.7 }), 0);
  g.add(at(mid, 0, mm(1.9), zc));
  const lbl = ptext(['TEC1-12706', 'S/N 2311A'], mm(26), mm(10), { color: '#22252a', opacity: 0.9, weight: 700 });
  g.add(at(lbl, 0, mm(3.81), zc));
  // kablolar: aynı kenardan, plakalar arasından
  const ez = zc + mm(19.5);
  for (const [i, col, dx] of [[0, 'red', -mm(10)], [1, 'black', mm(10)]]) {
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(1.2), 12, 8).scale(1, 0.7, 1.3), pbr(0xeeeeea, { rough: 0.6 })), dx, mm(1.9), ez));
    leadWire(g, [[dx, mm(1.9), ez], [dx * 0.8, mm(2.2), ez + mm(5)], [pins[i][0] + (pins[i][0] - dx) * 0.1, mm(5), mm(-4)]], pins[i], col, mm(0.6));
  }
  return g;
}

/** KK-P20/15 tutucu mıknatıs: Ø 20 × 15 mm çelik gövde, üstte M4 saplama, kablolar üstten */
function electromagnet(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const zc = -mm(18);
  const st = pbr(0xb7bcc3, { metal: 0.95, rough: 0.32 });
  g.add(at(lathe([[0.001, 0], [mm(9.7), 0], [mm(10), mm(0.3)], [mm(10), mm(14.6)], [mm(9.6), mm(15)], [0.001, mm(15)]], st, 48), 0, 0, zc));
  // tornalama izleri
  for (const y of [5, 10]) g.add(at(cylY(mm(10.02), mm(10.02), mm(0.15), pbr(0x9097a0, { metal: 0.9, rough: 0.45 }), 48), 0, mm(y), zc));
  // M4 dişli saplama
  const prof = [[mm(1.6), mm(15)]];
  for (let i = 0; i < 11; i++) prof.push([mm(2), mm(15.3 + i * 0.7)], [mm(1.7), mm(15.65 + i * 0.7)]);
  prof.push([mm(1.8), mm(23.2)], [0.001, mm(23.4)]);
  g.add(at(lathe(prof, pbr(0xd0d4d8, { metal: 1, rough: 0.3 }), 20), 0, 0, zc));
  // kablo çıkışı (epoksi dolgu)
  g.add(at(cylY(mm(1.8), mm(1.8), mm(0.3), pbr(0x1b1c1e, { rough: 0.7 }), 16), mm(5.5), mm(15.05), zc + mm(2)));
  leadWire(g, [[mm(5), mm(15.2), zc + mm(2)], [mm(4), mm(19), zc + mm(6)], [pins[0][0], mm(9), mm(-4)]], pins[0], 'red', mm(0.55));
  leadWire(g, [[mm(6), mm(15.2), zc + mm(2)], [mm(7.5), mm(18), zc + mm(7)], [pins[1][0], mm(9), mm(-4)]], pins[1], 'black', mm(0.55));
  return g;
}

// ---------------------------------------------------------------- sensör modülleri

let meshTex = null;
/** Paslanmaz çelik tel örgü dokusu */
function meshTexture() {
  if (meshTex) return meshTex;
  meshTex = canvasTex(128, 128, (ctx, W, H) => {
    ctx.fillStyle = '#a9afb6';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#2b2e33';
    for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) ctx.fillRect(x + 1, y + 1, 2.4, 2.4);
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
    meshMats[k] = new THREE.MeshStandardMaterial({ map: t, metalness: 0.75, roughness: 0.42 });
  }
  return meshMats[k];
}

/** MQ gaz sensörü: bakalit taban Ø 19,5, çelik kenet halkası, çift kat çelik örgü başlık (toplam ~16 mm) */
function mqSensor(x, z, y, name) {
  const g = new THREE.Group();
  g.add(at(cylY(mm(9.75), mm(9.75), mm(3.2), pbr(0x4a2c1a, { rough: 0.55 }), 48), 0, mm(1.6), 0));
  g.add(at(lathe([[mm(8.2), mm(3.2)], [mm(9.9), mm(3.2)], [mm(9.9), mm(4.6)], [mm(8.6), mm(5.2)], [mm(8.3), mm(5.2)]], M.steel(), 48), 0, 0, 0));
  const side = new THREE.Mesh(new THREE.CylinderGeometry(mm(8.2), mm(8.2), mm(9.6), 48, 1, true), meshMat(16, 3));
  g.add(at(side, 0, mm(5.2) + mm(4.8), 0));
  const topM = new THREE.Mesh(new THREE.CircleGeometry(mm(8.2), 48), meshMat(5, 5));
  topM.rotation.x = -PI / 2;
  g.add(at(topM, 0, mm(14.8), 0));
  g.add(at(lathe([[mm(8.0), mm(14.6)], [mm(8.35), mm(14.6)], [mm(8.35), mm(15.0)], [mm(7.6), mm(15.0)]], M.steel(), 48), 0, 0, 0));
  // tabanda kalıp yazısı
  const t = vtext(mm(7), mm(1.8), (ctx, W, H) => lines(ctx, W, H, [name], { color: '#d9c7a8', scale: 0.8 }), { opacity: 0.75 });
  g.add(at(t, 0, mm(1.7), mm(9.77)));
  g.position.set(x, y, z);
  return g;
}

/** MQ-135 / MQ-7 modülü (FC-22 tipi 20 × 34 mm mavi kart): sensör, LM393, trimpot, güç ve DO LED'leri */
function mqModule(name) {
  return (c) => {
    const { g, top, P } = moduleBoard(c, {
      w: 21,
      d: 34,
      color: 'blue',
      holes: [],
      draw: (ctx, S) => {
        silkText(ctx, S, name, L(6.2), L(4.5), 1.4);
        silkText(ctx, S, 'PWR', L(-7.6), L(9.4), 0.9);
        silkText(ctx, S, 'DO', L(7.6), L(9.4), 0.9);
        ctx.strokeStyle = S.silk;
        ctx.lineWidth = S.r(mm(0.15));
        ctx.beginPath();
        ctx.arc(S.x(0), S.z(L(-7)), S.r(mm(10.3)), 0, PI * 2);
        ctx.stroke();
        trace(ctx, S, [[L(-3.81), L(14.5)], [L(-3.81), L(11)], [L(-6), L(9)]], 0.4);
        trace(ctx, S, [[L(1.27), L(14.5)], [L(1.27), L(10)], [L(-2), L(8)]], 0.3);
        trace(ctx, S, [[L(3.81), L(14.5)], [L(3.81), L(10)], [L(5), L(8)]], 0.3);
      },
    });
    const [sx, sz] = P(0, -7);
    g.add(mqSensor(sx, sz, top, name));
    const [ix, iz] = P(-4.5, 6.6);
    g.add(smd('soic', ix, iz, top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM393'], rot: PI / 2 }));
    const [tx, tz] = P(4.6, 6.4);
    g.add(trim3362(tx, tz, top));
    const pwr = ledChip(...P(-7.6, 11.2), top, 0xff2a2a);
    const det = ledChip(...P(7.6, 11.2), top, 0xff2a2a);
    g.add(pwr, det);
    for (const [lx, lz] of [[-1.2, 11.5], [1.2, 11.5], [-8.2, 4], [8.2, 1.5]]) g.add(r0603(...P(lx, lz), top, PI / 2));
    g.add(c0603(...P(-8.2, 1.4), top, PI / 2));
    Object.assign(g.userData, { pwr, det });
    return g;
  };
}

/** TCRT5000 çizgi sensörü kartı (14 × 32 mm): LM393, trimpot, iki LED, uçta TCRT5000 (mavi verici + siyah alıcı) */
function tcrt5000(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 14,
    d: 32,
    color: 'blue',
    holes: [[0, -4.8, 1.55]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'TCRT5000', 0, L(-6.9), 1.1);
      silkText(ctx, S, 'P', L(-5.2), L(8.6), 0.8);
      silkText(ctx, S, 'D', L(5.2), L(8.6), 0.8);
      trace(ctx, S, [[L(-2.54), L(14.5)], [L(-2.54), L(9)]], 0.4);
      trace(ctx, S, [[L(0), L(14.5)], [L(0), L(10)], [L(-3), L(6)]], 0.4);
    },
  });
  const [ix, iz] = P(-3.4, 3.9);
  g.add(smd('soic', ix, iz, top, { w: 4.9, d: 3.9, h: 1.5, n: 8, marking: ['LM393'], rot: PI / 2 }));
  g.add(trim3362(...P(3.4, 3.8), top));
  const pwr = ledChip(...P(-5.2, 10.4), top, 0xff2a2a);
  const det = ledChip(...P(5.2, 10.4), top, 0x2ad14a);
  g.add(pwr, det);
  for (const [lx, lz] of [[-3, -1.5], [-0.8, 10.6], [3, -1.5], [1.6, 10.6]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  // TCRT5000: 10,2 × 5,8 × 7 mm siyah gövde, iki pencere
  const [sx, sz] = P(0, -11.6);
  const blk = pbr(0x121315, { rough: 0.5 });
  g.add(at(rbox(mm(10.2), mm(7), mm(5.8), blk, mm(0.3)), sx, top + mm(3.5), sz));
  g.add(at(rbox(mm(0.6), mm(6.2), mm(5.8), pbr(0x0a0a0b, { rough: 0.7 }), 0), sx, top + mm(3.9), sz));
  g.add(at(cylY(mm(1.45), mm(1.45), mm(0.6), pbr(0x3b68c4, { rough: 0.1, opacity: 0.85 }), 20), sx - mm(2.5), top + mm(7.05), sz));
  g.add(at(cylY(mm(1.45), mm(1.45), mm(0.6), pbr(0x050506, { rough: 0.08 }), 20), sx + mm(2.5), top + mm(7.05), sz));
  // zemin göstergesi: sensör altında beyaz / siyah kart şeridi
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.8 });
  const fl = rbox(mm(16), mm(0.3), mm(10), floorMat, 0);
  g.add(at(fl, sx, mm(0.15), sz));
  Object.assign(g.userData, { pwr, det, floorMat });
  return g;
}

/** Su seviye sensörü (20 × 62 mm kırmızı kart): 10 paralel açık iz, S8050, güç LED'i; depth'e göre su filmi */
function waterlevel(c) {
  const tw = [];
  for (let i = 0; i < 10; i++) tw.push(-7.2 + i * 1.6);
  const { g, top, P, W, cx } = moduleBoard(c, {
    w: 20,
    d: 62,
    color: 'red',
    labels: ['S', '+', '−'],
    holes: [[0, 18, 1.5]],
    draw: (ctx, S) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = S.padCol;
      ctx.lineWidth = S.r(mm(0.9));
      tw.forEach((x, i) => {
        ctx.beginPath();
        const z1 = i % 2 ? 12 : 10.5;
        ctx.moveTo(S.x(L(x)), S.z(L(-29.5)));
        ctx.lineTo(S.x(L(x)), S.z(L(z1)));
        ctx.stroke();
        silkPad(ctx, S, L(x), L(z1), 0.55);
      });
      silkText(ctx, S, 'Water Sensor', L(-4), L(15), 1.2, { rot: -PI / 2 });
      trace(ctx, S, [[L(-7.2), L(12)], [L(7.2), L(12)]], 0.4);
      trace(ctx, S, [[L(-6.4), L(13)], [L(5), L(24)]], 0.4);
    },
  });
  g.add(smd('sot23', ...P(-4, 23.5), top, { w: 2.9, d: 1.3, h: 1.0, marking: ['J3Y'] }));
  const pwr = ledChip(...P(5.5, 22.5), top, 0xff2a2a, PI / 2);
  g.add(pwr);
  for (const [lx, lz] of [[-1, 22], [2.4, 22], [-6.5, 19.5]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  // su filmi: kart ucundan depth mm kadar
  const [, tipZ] = P(0, -31);
  const wGeo = new THREE.BoxGeometry(W + mm(2), mm(4), 1);
  wGeo.translate(0, 0, 0.5);
  const water = new THREE.Mesh(wGeo, new THREE.MeshStandardMaterial({ color: 0x3f8fe0, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false }));
  water.position.set(cx, mm(3.3), tipZ - mm(0.5));
  water.raycast = () => {};
  water.scale.z = 1e-3;
  water.visible = false;
  g.add(water);
  Object.assign(g.userData, { pwr, water });
  return g;
}

/** KY-018: 18,5 × 15 mm siyah kart, 5 mm LDR (seramik disk, turuncu kıvrımlı iz) ve 10 kΩ */
function ldrmod(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 15,
    d: 18.5,
    color: 'black',
    labels: ['S', '', '−'],
    holes: [[-5, -1, 1.5]],
    draw: (ctx, S) => silkText(ctx, S, 'KY-018', L(2.6), L(-0.6), 1.3),
  });
  g.add(r0603(...P(2.8, 3.2), top));
  const [lx, lz] = P(0, -6);
  const ly = top + mm(6.2);
  // LDR: Ø 5 × 2 mm, ön yüz +z
  const disc = cylZ(mm(2.5), mm(2), pbr(0xe8e1d0, { rough: 0.5 }), 32);
  g.add(at(disc, lx, ly, lz));
  const face = vtext(mm(4.6), mm(4.6), (ctx, W, H) => {
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, W / 2, 0, PI * 2);
    ctx.clip();
    ctx.fillStyle = '#f1ebdc';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#c4501e';
    ctx.lineWidth = W * 0.07;
    ctx.beginPath();
    const n = 6;
    for (let i = 0; i < n; i++) {
      const x = W * (0.2 + (0.6 * i) / (n - 1));
      ctx.moveTo(x, i % 2 ? H * 0.15 : H * 0.3);
      ctx.lineTo(x, i % 2 ? H * 0.7 : H * 0.85);
    }
    ctx.stroke();
    ctx.fillStyle = '#b9b2a2';
    ctx.fillRect(0, 0, W, H * 0.14);
    ctx.fillRect(0, H * 0.86, W, H * 0.14);
  }, { opacity: 1 });
  g.add(at(face, lx, ly, lz + mm(1.02)));
  g.add(at(cylZ(mm(2.5), mm(0.3), pbr(0xeef4f2, { rough: 0.05, opacity: 0.3, noise: false }), 32), lx, ly, lz + mm(1.15)));
  for (const s of [-1, 1]) g.add(wirePath([[lx + s * mm(1.7), ly - mm(1.5), lz], [lx + s * mm(1.7), top, lz]], mm(0.25)));
  return g;
}

/** MAX4466 mikrofon yükselteci (14 × 20 mm): Ø 9,7 × 4,5 mm elektret kapsül, SOT-23-5 op-amp, kazanç trimi */
function max4466(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 14,
    d: 20,
    color: 'blue',
    draw: (ctx, S) => {
      silkText(ctx, S, 'MAX4466', L(-3.2), L(1.8), 1.0);
      silkText(ctx, S, 'GAIN', L(4.3), L(1.6), 0.8);
    },
  });
  const [mx, mz] = P(0, -4.5);
  const cap = lathe([[0.001, 0], [mm(4.85), 0], [mm(4.85), mm(4.2)], [mm(4.6), mm(4.5)], [mm(3.6), mm(4.5)], [0.001, mm(4.5)]], pbr(0x2a2c30, { metal: 0.6, rough: 0.4 }), 40);
  g.add(at(cap, mx, top, mz));
  const felt = new THREE.Mesh(new THREE.CircleGeometry(mm(3.6), 32), pbr(0x0c0c0d, { rough: 0.95 }));
  felt.rotation.x = -PI / 2;
  g.add(at(felt, mx, top + mm(4.51), mz));
  g.add(smd('sot23', ...P(-3.2, 4.2), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['AAQ'] }));
  // SMD trimpot 3 × 3 mm
  const [tx, tz] = P(4.3, 4.2);
  g.add(at(rbox(mm(3), mm(1.2), mm(3.2), pbr(0xeeeeea, { rough: 0.5 }), mm(0.2)), tx, top + mm(0.6), tz));
  g.add(at(cylY(mm(1), mm(1), mm(0.3), pbr(0x1f4fa8, { rough: 0.5 }), 16), tx, top + mm(1.3), tz));
  g.add(at(rbox(mm(1.6), mm(0.1), mm(0.3), pbr(0x10141c, { rough: 0.6 }), 0), tx, top + mm(1.47), tz));
  for (const [lx, lz] of [[-5.6, 1], [-0.4, 4.5], [1.6, 2], [5.6, 0.2]]) g.add(r0603(...P(lx, lz), top, PI / 2));
  g.add(c0805(...P(-5.5, 5), top, PI / 2));
  g.add(c0603(...P(0.6, 1.4), top));
  return g;
}

/** GY-ML8511 UV sensör kartı (13 × 18 mm): ML8511 (pencereli), 3,3 V regülatör */
function uvsensor(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 13,
    d: 18,
    color: 'purple',
    holes: [[4.2, -6, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'GY-ML8511', L(0), L(2.2), 1.0);
      silkText(ctx, S, 'UV', L(-4), L(-5.6), 1.2);
    },
  });
  const [ux, uz] = P(-0.6, -3.6);
  g.add(at(rbox(mm(4), mm(0.8), mm(4), pbr(0x2a2b2e, { rough: 0.45 }), mm(0.1)), ux, top + mm(0.4), uz));
  g.add(at(rbox(mm(2.2), mm(0.06), mm(2.2), pbr(0x8f86b5, { metal: 0.4, rough: 0.2 }), 0), ux, top + mm(0.82), uz));
  g.add(at(rbox(mm(0.8), mm(0.06), mm(0.8), pbr(0x4a3f78, { metal: 0.6, rough: 0.2 }), 0), ux, top + mm(0.84), uz));
  g.add(smd('sot23', ...P(-3.4, 5), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['662K'] }));
  for (const [lx, lz] of [[1.2, 5.2], [3.8, 5.2]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  g.add(r0603(...P(3, -0.6), top));
  return g;
}

/** GY-61 (ADXL335) ivmeölçer kartı (16 × 21 mm): LFCSP 4 × 4 × 1,45 mm, 662K regülatör, eksen işaretleri */
function adxl335(c) {
  const { g, top, P } = moduleBoard(c, {
    w: 16,
    d: 21,
    color: 'blue',
    labels: ['VCC', 'X', 'Y', 'Z', 'GND'],
    holes: [[-5.6, -7.6, 1.5], [5.6, -7.6, 1.5]],
    draw: (ctx, S) => {
      silkText(ctx, S, 'GY-61', 0, L(-8), 1.3);
      // eksen okları
      const ox = S.x(L(4.4));
      const oz = S.z(L(-1.6));
      const a = S.r(mm(3.2));
      ctx.strokeStyle = ctx.fillStyle = S.silk;
      ctx.lineWidth = S.r(mm(0.18));
      ctx.beginPath();
      ctx.moveTo(ox, oz);
      ctx.lineTo(ox + a, oz);
      ctx.moveTo(ox, oz);
      ctx.lineTo(ox, oz - a);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ox, oz, S.r(mm(0.5)), 0, PI * 2);
      ctx.fill();
      silkText(ctx, S, 'X', L(4.4 + 3.9), L(-1.6), 0.9);
      silkText(ctx, S, 'Y', L(4.4), L(-1.6 - 3.9), 0.9);
      silkText(ctx, S, 'Z', L(4.4 - 1.2), L(-1.6 + 1.2), 0.9);
    },
  });
  const [ax, az] = P(-2.2, -1.6);
  g.add(smd('qfn', ax, az, top, { w: 4, d: 4, h: 1.45, n: 16, marking: ['ADXL', '335'] }));
  g.add(smd('sot23', ...P(-4.6, 4.6), top, { w: 2.9, d: 1.6, h: 1.1, marking: ['662K'] }));
  for (const [lx, lz] of [[-0.6, 4.6], [1.6, 4.6], [3.8, 4.6], [5.8, 4.6]]) g.add(c0603(...P(lx, lz), top, PI / 2));
  return g;
}

/** Flex sensör 2,2": 56 × 6,35 × 0,43 mm şerit, dikey takılır, bend açısıyla −z'ye bükülür; iki kıvırma pimi */
function flex(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const Ls = mm(56);
  const Ws = mm(6.35);
  const Ts = mm(0.43);
  const base = mm(9);
  // kıvırma (Clincher) uçları ve alt takviye
  for (const [px, pz] of pins) {
    g.add(at(rbox(mm(0.64), base, mm(0.64), M.tin(), 0), px, base / 2, pz));
    g.add(at(rbox(mm(2.1), mm(3.6), mm(1.2), M.nickel(), mm(0.2)), px, base - mm(1.6), pz));
  }
  g.add(at(rbox(Ws, mm(4), mm(0.6), pbr(0xefede4, { rough: 0.5 }), mm(0.1)), 0, base + mm(0.6), 0));
  const tex = canvasTex(64, 512, (ctx, W, H) => {
    ctx.fillStyle = '#18191c';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#6b6f75';
    for (let i = 0; i < 18; i++) ctx.fillRect(W * 0.18, H * 0.06 + i * H * 0.047, W * 0.64, H * 0.03);
    ctx.save();
    ctx.translate(W / 2, H * 0.5);
    ctx.rotate(-PI / 2);
    ctx.fillStyle = '#e8e8e2';
    ctx.font = `700 ${W * 0.3}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FLEX SENSOR 2.2"', 0, 0);
    ctx.restore();
  });
  const N = 28;
  const geo = new THREE.BoxGeometry(Ws, Ls, Ts, 1, N, 1);
  geo.translate(0, Ls / 2, 0);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
  const bar = new THREE.Mesh(geo, [pbr(0x1c1d20, { rough: 0.5 }), pbr(0x1c1d20, { rough: 0.5 }), pbr(0x1c1d20, { rough: 0.5 }), pbr(0x1c1d20, { rough: 0.5 }), mat, pbr(0xd8cfae, { rough: 0.5 })]);
  bar.position.y = base;
  g.add(bar);
  g.userData.flex = { geo, base: Float32Array.from(geo.attributes.position.array), L: Ls, key: null };
  bendFlex(g.userData.flex, Number(c.props.bend) || 0);
  return g;
}
/** Şeridi dairesel yayla bük (yalnızca açı değişince) */
function bendFlex(fx, deg) {
  if (fx.key === deg) return;
  fx.key = deg;
  const pos = fx.geo.attributes.position;
  const b = fx.base;
  const th = (Math.max(0, Math.min(90, deg)) * PI) / 180;
  for (let i = 0; i < pos.count; i++) {
    const x = b[3 * i];
    const s = b[3 * i + 1];
    const z = b[3 * i + 2];
    if (th < 1e-3) pos.setXYZ(i, x, s, z);
    else {
      const R = fx.L / th;
      const a = s / R;
      pos.setXYZ(i, x, (R + z) * Math.sin(a), -R + (R + z) * Math.cos(a));
    }
  }
  pos.needsUpdate = true;
  fx.geo.computeVertexNormals();
  fx.geo.computeBoundingBox();
  fx.geo.computeBoundingSphere();
}

/** FSR402: Ø 18,3 mm yuvarlak algılama yüzeyi (aktif Ø 12,7), kuyruk ve iki pim; yatay, −z'ye uzanır */
function fsr(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y = mm(2.2);
  const tail = pbr(0xd9b45c, { rough: 0.35, opacity: 0.92 });
  // pimler ve takviye
  for (const [px, pz] of pins) {
    g.add(at(rbox(mm(0.64), y + mm(0.4), mm(0.64), M.tin(), 0), px, (y + mm(0.4)) / 2, pz));
    g.add(at(rbox(mm(1.6), mm(0.8), mm(3), M.nickel(), mm(0.2)), px, y, pz - mm(1)));
  }
  g.add(at(rbox(mm(6), mm(0.4), mm(32), tail, mm(0.15)), 0, y, -mm(17)));
  for (const s of [-1, 1]) g.add(at(rbox(mm(0.5), mm(0.05), mm(31), M.alu(), 0), s * mm(1.27), y + mm(0.22), -mm(17)));
  const dz = -mm(33 + 9.15);
  g.add(at(cylY(mm(9.15), mm(9.15), mm(0.45), pbr(0x1d1e21, { rough: 0.55 }), 48), 0, y, dz));
  const face = flatDecal(mm(18), mm(18), (ctx, W, H) => {
    ctx.strokeStyle = '#3d4045';
    ctx.lineWidth = W * 0.012;
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, W * (0.08 + i * 0.045), 0, PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#7d8086';
    ctx.font = `700 ${W * 0.075}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('FSR 402', W / 2, H * 0.9);
  }, { opacity: 0.9 });
  g.add(at(face, 0, y + mm(0.24), dz));
  return g;
}

// ---------------------------------------------------------------- kayıt

const sensorLeds = (obj, c, r) => {
  const ud = obj.userData;
  const on = (r?.V || 0) > 2.5;
  setLed(ud.pwr, on);
  setLed(ud.det, on && !!r?.detect);
};

export const MODELS = {
  ...Object.fromEntries(Object.keys(DIP_MARKS).map((k) => [k, { build: dipNew }])),
  l78l05: { build: pkg92(['78L05', 'ACZ', 'GK 327']) },
  lp2950: { build: pkg92(['LP2950', 'ACZ3.3', '2334']) },
  tl431: { build: pkg92(['TL431', 'AC', 'K 33']) },
  scr: { build: pkg92(['2N5060', 'ON', '2338']) },
  lm7809: { build: pkg220(['L7809CV', 'GK 327']) },
  lm7812: { build: pkg220(['L7812CV', 'GK 331']) },
  lm2940: { build: pkg220(['LM2940T', '-5.0  P+']) },
  triac: { build: pkg220(['BT136', '-600E', 'WeEn 337']) },
  tvs: { build: tvs },
  mov: { build: mov },
  photodiode: { build: photodiode },
  polyfuse: { build: polyfuse },
  crystal: { build: crystal },
  tantalum: {
    build: tantalum,
    update(obj, c) {
      const m = obj.userData.bodyMat;
      const burnt = !!c.props.blown;
      if (m.userData.burnt !== burnt) {
        m.userData.burnt = burnt;
        m.color.set(burnt ? 0x2b1d12 : 0xe3a11c);
      }
    },
  },
  resnet: { build: resnet },
  ferrite: { build: ferrite },
  toggle: {
    build: toggle,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.lever.rotation.z = ease(ud.lever.rotation.z, c.props.toB ? 0.32 : -0.32, dt);
    },
  },
  rocker: {
    build: rocker,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const a = Math.abs(ud.tilt);
      ud.rk.rotation.z = ease(ud.rk.rotation.z, c.props.closed ? a : -a, dt);
    },
  },
  microswitch: {
    build: microswitch,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.lev.rotation.z = ease(ud.lev.rotation.z, c.props.pressed ? -0.03 : -0.2, dt, 18);
    },
  },
  bigbutton: {
    build: bigbutton,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.cap.position.y = ease(ud.cap.position.y, ud.capY - (c.props.pressed ? mm(0.9) : 0), dt, 25);
    },
  },
  barreljack: {
    build: barreljack,
    update(obj, c) {
      const ud = obj.userData;
      if (ud.vKey === c.props.voltage) return;
      ud.vKey = c.props.voltage;
      const map = ud.lbl.material.map;
      const cv = map.userData.canvas;
      drawVLabel(cv.getContext('2d'), cv.width, cv.height, c.props.voltage);
      map.needsUpdate = true;
    },
  },
  usbc: { build: usbc },
  lipo: { build: lipo },
  term2: { build: termBlock },
  term3: { build: termBlock },
  piezo: { build: piezo },
  pump: { build: pump },
  ttmotor: {
    build: ttmotor,
    update(obj, c, r, dt) {
      const I = r?.I || 0;
      if (Math.abs(I) < 1e-4) return;
      const rated = Math.sqrt((c.props.ratedPower || 2) / (c.props.resistance || 7.5));
      obj.userData.shaft.rotation.z -= Math.sign(I) * Math.min(1.5, Math.abs(I) / rated) * 21 * (dt || 0);
    },
  },
  laser: {
    build: laser,
    update(obj, c, r) {
      const ud = obj.userData;
      const b = Math.max(0, Math.min(1.5, r?.brightness || 0));
      ud.dotMat.emissiveIntensity = b * 4;
      ud.beam.visible = b > 0.02;
      ud.beamMat.opacity = Math.min(0.55, 0.4 * b);
      ud.glowFx?.set(b > 0.02 ? 0.4 + 0.6 * Math.min(1, b) : 0, 0xff2020);
    },
  },
  peltier: { build: peltier },
  electromagnet: { build: electromagnet },
  tcrt5000: {
    build: tcrt5000,
    update(obj, c, r) {
      sensorLeds(obj, c, r);
      const white = !!c.props.obstacle;
      const m = obj.userData.floorMat;
      if (m.userData.white !== white) {
        m.userData.white = white;
        m.color.set(white ? 0xf2f2ee : 0x141416);
      }
    },
  },
  waterlevel: {
    build: waterlevel,
    update(obj, c, r) {
      const ud = obj.userData;
      setLed(ud.pwr, (r?.V || 0) > 2.5);
      const d = Math.max(0, Math.min(40, Number(c.props.depth) || 0));
      ud.water.visible = d > 0.3;
      ud.water.scale.z = Math.max(1e-3, mm(d) + mm(0.5));
    },
  },
  mq135: { build: mqModule('MQ-135'), update: sensorLeds },
  mq7: { build: mqModule('MQ-7'), update: sensorLeds },
  ldrmod: { build: ldrmod },
  max4466: { build: max4466 },
  uvsensor: { build: uvsensor },
  adxl335: { build: adxl335 },
  flex: {
    build: flex,
    update(obj, c) {
      bendFlex(obj.userData.flex, Number(c.props.bend) || 0);
    },
  },
  fsr: { build: fsr },
};

void cylX;
