// Gerçek ölçülü modeller (output): ampul, motor, buzzer, 7 segment göstergeler, hoparlör, LED bar, titreşim motoru,
// fan, solenoid, trafik ışığı modülü, RGB şerit ve ölçü aletleri (ampermetre, voltmetre, mantık probu, sinyal
// jeneratörü, multimetre, osiloskop, mantık analizörü). Ölçüler üretici datasheet'lerinden (mm); terminal konumları
// parça tanımlarından alınır. Ölçü aletleri gerçek görünümlü ama masaya sığacak kadar küçültülmüştür.
import * as THREE from 'three';
import { mm, UNIT_MM, M, MASK, pbr, at, rbox, cylY, cylX, cylZ, lathe, extrudeXZ, roundRectPts, circlePts, printText, decal, canvasTex, pcb, silkText, silkPad, smd } from './kit.js';
import { addGlow, mergeStatic } from '../common.js';
import { MODELS as BASE } from '../parts.js';
import { MODELS as V9 } from '../v9.js';
import { drawScopeCanvas } from '../extra.js';
import { LED_COLORS } from '../../parts/semi.js';
import { localTerminals } from '../../parts/index.js';
import { surfStd } from './surface.js';
import { PROBE_Y, CROC_Y } from './stations.js';
import { LA_WIRE as LA_COLORS } from '../../parts/instruments.js';
import { POST_Y } from '../../parts/util.js';

// ---------------------------------------------------------------- yardımcılar

const T = (c) => localTerminals(c);
const ease = (cur, tgt, dt, k = 8) => cur + (tgt - cur) * Math.min(1, dt * k);
const css = (n) => `#${n.toString(16).padStart(6, '0')}`;
const ledHex = (c, def = 'red') => (LED_COLORS[c.props.color] || LED_COLORS[def]).hex;

/** Yatay baskı (kanvas en fazla ~500 px) */
function label(lines, w, d, opts = {}) {
  const big = Math.max(w, d) * UNIT_MM;
  return printText(lines, w, d, { px: Math.min(96, 500 / big), ...opts });
}
/** Dikey yüz baskısı (+z'ye bakar); kanvas en fazla ~500 px */
function face(w, h, draw, opts = {}) {
  const big = Math.max(w, h) * UNIT_MM;
  return decal(w, h, draw, { px: Math.min(96, 1000 / big), ...opts });
}
/** Üst yüze yatırılmış baskı */
function topFace(w, d, draw, opts) {
  const m = face(w, d, draw, opts);
  m.rotation.x = -Math.PI / 2;
  return m;
}

/** Yeniden çizilebilir ekran/kadran düzlemi (+z'ye bakar). lit: ışıkla gölgelenen (kâğıt kadran) */
function canvasPlane(w, h, pw, ph, { lit = false } = {}) {
  const c = document.createElement('canvas');
  c.width = pw;
  c.height = ph;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = lit ? surfStd({ map: tex, roughness: 0.7 }) : new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.userData.keep = true;
  m.userData.draw = (fn) => {
    fn(c.getContext('2d'), c.width, c.height);
    tex.needsUpdate = true;
  };
  return m;
}

/** Yumuşak kablo (Catmull-Rom) */
function cable(pts, r, mat, radial = 8) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p))), false, 'centripetal');
  const n = Math.min(72, Math.max(10, Math.round(curve.getLength() / mm(1.2))));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, n, r, radial, false), mat);
}
/** Yalıtımlı tel: son kısmı kalaylı çıplak uç olarak terminale iner */
function lead(g, pts, [x, z], r, mat, bare = mm(2)) {
  g.add(cable([...pts, [x, bare + mm(2.5), z], [x, bare, z]], r, mat));
  g.add(at(cylY(r, r, mm(0.3), mat, 10), x, bare + mm(0.15), z));
  g.add(at(cylY(r * 0.55, r * 0.55, bare, M.tin(), 8), x, bare / 2, z));
}
const wireMat = (hex) => pbr(hex, { rough: 0.42 });

/** Çizimi seyrelten güncelleyici */
function every(ud, dt, period, fn) {
  ud._t = (ud._t || 0) + dt;
  if (ud._t < period && ud._drawn) return;
  ud._t = 0;
  ud._drawn = true;
  fn();
}

/** Nesneyi yerel +x ekseni dir yönünde, +y mümkün olduğunca yukarı olacak şekilde döndürür */
function orient(obj, dir) {
  const x = dir.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const y = up.sub(x.clone().multiplyScalar(up.dot(x))).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
}
/** Alt grubun yerel noktasını üst grup koordinatına çevirir */
function toParent(obj, p) {
  obj.updateMatrix();
  return new THREE.Vector3(...p).applyMatrix4(obj.matrix);
}

// ---------------------------------------------------------------- uç parçaları (prob, timsah, kanca)

/**
 * Multimetre/osiloskop probu: metal ucu terminalde, gövde +z yönüne (izleyiciye) lean açısıyla yatık.
 * Dönüş: { top, axis } — kablo giriş noktası ve prob ekseni
 */
function probe(g, x, z, handle, ring, lean = 0, y0 = PROBE_Y) {
  const p = new THREE.Group();
  p.add(at(cylY(mm(0.12), mm(0.28), mm(2.2), M.steel(), 10), 0, mm(1.1), 0));
  p.add(at(cylY(mm(0.75), mm(0.45), mm(1.4), handle, 16), 0, mm(2.9), 0));
  p.add(at(cylY(mm(1.45), mm(1.45), mm(0.6), handle, 20), 0, mm(3.9), 0)); // parmak koruması
  p.add(at(cylY(mm(0.95), mm(1.05), mm(6), handle, 18), 0, mm(7.2), 0));
  if (ring) p.add(at(cylY(mm(1.08), mm(1.08), mm(0.9), ring, 18), 0, mm(9.2), 0));
  p.add(at(cylY(mm(0.45), mm(0.9), mm(1.6), M.rubber(), 14), 0, mm(11), 0));
  p.position.set(x, y0, z);
  p.rotation.x = lean;
  g.add(p);
  const axis = new THREE.Vector3(0, Math.cos(lean), Math.sin(lean));
  return { top: new THREE.Vector3(x, y0, z).addScaledVector(axis, mm(11.6)), axis };
}
/** Timsah klips (ağız aşağı terminalde, +z yönüne lean açısıyla yatık). Dönüş: { top, axis } */
function croc(g, x, z, color, lean = 0, y0 = CROC_Y) {
  const p = new THREE.Group();
  p.add(lathe([[0.0005, mm(4)], [mm(0.95), mm(4)], [mm(1.3), mm(5)], [mm(1.15), mm(9)], [mm(0.65), mm(10.4)], [0.0005, mm(10.4)]], pbr(color, { rough: 0.5 }), 18));
  for (const s of [-1, 1]) {
    const j = rbox(mm(0.45), mm(4.6), mm(1.6), M.nickel(), mm(0.1));
    j.rotation.x = s * 0.07;
    p.add(at(j, 0, mm(2.3), s * mm(0.35)));
  }
  p.position.set(x, y0, z);
  p.rotation.x = lean;
  g.add(p);
  const axis = new THREE.Vector3(0, Math.cos(lean), Math.sin(lean));
  return { top: new THREE.Vector3(x, y0, z).addScaledVector(axis, mm(10.2)), axis };
}
/** Prob/klips kablosunun son iki noktası: eksen boyunca girer */
const tail = ({ top, axis }, k = mm(3)) => [top.clone().addScaledVector(axis, k), top];

// ---------------------------------------------------------------- 7 segment çizimi

/** Segment çokgenleri (u sağa, v aşağı; hane w × h, segment kalınlığı t, ara g) */
function segPolys(w, h, t, g = t * 0.22) {
  const hs = (u0, u1, v) => [[u0, v], [u0 + t / 2, v - t / 2], [u1 - t / 2, v - t / 2], [u1, v], [u1 - t / 2, v + t / 2], [u0 + t / 2, v + t / 2]];
  const vs = (u, v0, v1) => [[u, v0], [u + t / 2, v0 + t / 2], [u + t / 2, v1 - t / 2], [u, v1], [u - t / 2, v1 - t / 2], [u - t / 2, v0 + t / 2]];
  const l = t / 2 + g;
  const r = w - t / 2 - g;
  return {
    a: hs(l, r, t / 2),
    b: vs(w - t / 2, t / 2 + g, h / 2 - g),
    c: vs(w - t / 2, h / 2 + g, h - t / 2 - g),
    d: hs(l, r, h - t / 2),
    e: vs(t / 2, h / 2 + g, h - t / 2 - g),
    f: vs(t / 2, t / 2 + g, h / 2 - g),
    g: hs(l, r, h / 2),
  };
}
const SEG_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];
const SEG_OFF = 0x8e8984; // sönük segment: dağıtıcının açık gri rengi
const SEG_SLANT = 0.14; // ~8° italik

/**
 * Üst yüzde 3B segmentler: (cx, cz) hane merkezi, w × h mm hane, y yüzey yüksekliği.
 * Dönüş: { a…g, dp } malzemeleri (her segment ayrı yanar)
 */
function digit3d(g, cx, cz, y, col, { w = 7.4, h = 14.2, t = 1.55 } = {}) {
  const W = mm(w);
  const H = mm(h);
  const Tt = mm(t);
  const polys = segPolys(W, H, Tt);
  const mats = {};
  const sx = (u, v) => [cx - W / 2 + u + (H / 2 - v) * SEG_SLANT, cz - H / 2 + v];
  for (const k of SEG_KEYS) {
    const m = surfStd({ color: SEG_OFF, emissive: col, emissiveIntensity: 0, roughness: 0.5, toneMapped: false });
    let pts;
    if (k === 'dp') {
      const u = W + Tt * 0.75;
      const v = H - Tt / 2;
      pts = circlePts(0, 0, Tt * 0.6, 12).map(([a, b]) => sx(u + a, v + b));
    } else pts = polys[k].map(([u, v]) => sx(u, v));
    const s = extrudeXZ(pts, mm(0.12), m);
    s.position.y = y;
    g.add(s);
    mats[k] = m;
  }
  return mats;
}
function segSet(m, k, col) {
  m.emissive.setHex(col);
  m.emissiveIntensity = k;
  m.color.setHex(k > 0 ? 0x2a1414 : SEG_OFF);
}

/** Kanvasa 7 segment karakter (LCD) */
const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', O: 'abcdef', L: 'def', E: 'adefg', ' ': '' };
function seg7(ctx, ch, x, y, w, h, on, off) {
  const polys = segPolys(w, h, w * 0.19, w * 0.03);
  const lit = SEG7[ch] ?? '';
  for (const k of 'abcdefg') {
    ctx.fillStyle = lit.includes(k) ? on : off;
    ctx.beginPath();
    polys[k].forEach(([u, v], i) => (i ? ctx.lineTo(x + u + (h - v) * 0.1, y + v) : ctx.moveTo(x + u + (h - v) * 0.1, y + v)));
    ctx.closePath();
    ctx.fill();
  }
}

/** 7 segment gövdesi: açık gri yansıtıcı kutu, siyah boyalı ön yüz, kısa pin omuzları */
function segBody(g, terms, cx, W, D, H, marking) {
  const lift = mm(0.5);
  g.add(at(rbox(W, H - mm(0.35), D, pbr(0xd9d8d2, { rough: 0.55 }), mm(0.3)), cx, lift + (H - mm(0.35)) / 2, 0));
  g.add(at(rbox(W - mm(0.08), mm(0.4), D - mm(0.08), pbr(0x18191b, { rough: 0.38 }), mm(0.12)), cx, lift + H - mm(0.2), 0));
  for (const p of terms) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.5), lift + mm(0.4), mm(0.3)), M.tin()), p.x, (lift + mm(0.4)) / 2, p.z));
  const t = face(W * 0.6, H * 0.36, (ctx, w, h) => {
    ctx.fillStyle = '#3d3e42';
    ctx.font = `700 ${h * 0.62}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(marking, w / 2, h / 2);
  }, { opacity: 0.85 });
  g.add(at(t, cx, lift + H * 0.45, D / 2 + mm(0.02)));
  return lift + H;
}

// ---------------------------------------------------------------- ampul (E10 duy + G11 ampul)

class Helix extends THREE.Curve {
  constructor(x0, x1, y, r, turns) {
    super();
    Object.assign(this, { x0, x1, y, r, turns });
  }
  getPoint(t, out = new THREE.Vector3()) {
    const a = t * this.turns * Math.PI * 2;
    const sag = Math.sin(t * Math.PI) * this.r * 0.8;
    return out.set(this.x0 + (this.x1 - this.x0) * t, this.y + this.r * Math.sin(a) - sag, this.r * Math.cos(a));
  }
}

function lamp(c) {
  const g = new THREE.Group();
  const [a, b] = T(c);
  // E10 baskı devre duyu: siyah bakalit Ø14 × 9 mm, iki lehim tırnağı
  const hy = mm(1.2);
  const R = mm(7);
  const H = mm(9);
  const bake = pbr(0x17171a, { rough: 0.45 });
  g.add(lathe([[0.0005, hy], [R * 0.93, hy], [R, hy + mm(0.6)], [R, hy + H - mm(0.6)], [R - mm(0.5), hy + H], [mm(5.3), hy + H], [mm(5.3), hy + H - mm(1.5)], [0.0005, hy + H - mm(1.5)]], bake, 40));
  for (let i = 0; i < 4; i++) {
    const rib = rbox(mm(0.6), H - mm(2), mm(0.6), bake, mm(0.15));
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(at(rib, Math.cos(ang) * R, hy + H / 2, Math.sin(ang) * R));
  }
  for (const p of [a, b]) g.add(at(rbox(mm(1.6), hy + mm(1.2), mm(0.4), M.tin(), 0), p.x, (hy + mm(1.2)) / 2, p.z));
  // E10 vida dişi (adım 1,814 mm), nikel kaplama pirinç
  const y0 = hy + H - mm(1.5);
  const thread = [[0.0005, y0], [mm(4.6), y0]];
  for (let i = 0; i <= 12; i++) thread.push([mm(4.75 + 0.28 * Math.sin((i / 12) * Math.PI * 2 * 2.3)), y0 + mm(0.3) + (i / 12) * mm(3.6)]);
  const y1 = y0 + mm(4.3);
  thread.push([mm(4.4), y1], [mm(4.1), y1 + mm(0.4)], [0.0005, y1 + mm(0.4)]);
  g.add(lathe(thread, M.nickel(), 32));
  // cam balon (G11): boyun + elipsoit + tepe ucu
  const yc = y1 + mm(5.2);
  const prof = [[mm(4.1), y1 - mm(0.3)], [mm(4.25), y1 + mm(0.6)]];
  for (let i = 0; i <= 14; i++) {
    const ang = -0.75 + (i / 14) * (Math.PI / 2 + 0.75);
    prof.push([mm(5.7) * Math.cos(ang), yc + mm(6.3) * Math.sin(ang)]);
  }
  prof.splice(prof.length - 1, 1, [mm(0.7), yc + mm(6.28)], [mm(0.45), yc + mm(6.9)], [0.0005, yc + mm(7)]);
  const glassMat = surfStd({ color: 0xfff6d5, transparent: true, opacity: 0.3, roughness: 0.05, emissive: 0xffd27a, emissiveIntensity: 0, depthWrite: false });
  g.add(lathe(prof, glassMat, 40));
  // iç yapı: cam boncuk, iki besleme teli, spiral tungsten flaman
  const wm = pbr(0x9aa0a6, { metal: 1, rough: 0.4 });
  const fy = yc + mm(0.6);
  for (const s of [-1, 1]) {
    const w = cable([[s * mm(0.5), y1 - mm(0.2), 0], [s * mm(0.6), y1 + mm(2.4), 0], [s * mm(1.5), yc - mm(1.5), 0], [s * mm(1.9), fy, 0]], mm(0.13), wm, 5);
    g.add(w);
  }
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(0.95), 14, 10), pbr(0xece6d6, { rough: 0.2, opacity: 0.75, noise: false })), 0, y1 + mm(2.3), 0));
  const filMat = surfStd({ color: 0x4a4a4f, emissive: 0xffaa33, emissiveIntensity: 0, toneMapped: false });
  const fil = new THREE.Mesh(new THREE.TubeGeometry(new Helix(-mm(1.9), mm(1.9), fy, mm(0.32), 9), 110, mm(0.07), 5, false), filMat);
  g.add(fil);
  addGlow(g, { y: yc + mm(0.4), radius: 0.55, color: 0xffd27a, haloScale: 0.7 });
  Object.assign(g.userData, { glassMat, filMat, fil, lamp: true, glow: { y: yc + mm(1.5), color: 0xffc870 } });
  return g;
}

// ---------------------------------------------------------------- DC motor (RF-300 boyutu, pervaneli)

function flatCircle(r, flat, seg = 44) {
  const pts = [];
  for (let i = 0; i < seg; i++) {
    const ang = (i / seg) * Math.PI * 2;
    pts.push([r * Math.cos(ang), Math.max(-flat, Math.min(flat, r * Math.sin(ang)))]);
  }
  return pts;
}

function motor() {
  const g = new THREE.Group();
  const R = mm(12.1);
  const flat = mm(10.4);
  const L = mm(14);
  const y0 = mm(5.5);
  // naylon arka kapak + pirinç uç tırnakları
  const capM = pbr(0xece8de, { rough: 0.6 });
  g.add(at(extrudeXZ(flatCircle(R * 0.97, flat * 0.97), mm(2.4), capM), 0, y0, 0));
  g.add(at(cylY(mm(4), mm(4), mm(0.8), capM, 24), 0, y0 - mm(0.4), 0));
  // çelik gövde (iki yanı düz)
  const can = pbr(0xc3c7cc, { metal: 1, rough: 0.26 });
  const yb = y0 + mm(2.2);
  g.add(at(extrudeXZ(flatCircle(R, flat), L, can, [], mm(0.3)), 0, yb, 0));
  const top = yb + L + mm(0.3);
  g.add(at(cylY(mm(3.6), mm(4.2), mm(1.4), can, 28), 0, top + mm(0.6), 0)); // yatak yuvası çıkıntısı
  g.add(at(cylY(mm(2.2), mm(2.2), mm(0.9), M.brass(), 20), 0, top + mm(1.5), 0));
  for (const s of [-1, 1]) g.add(at(cylY(mm(1.1), mm(1.1), mm(0.05), pbr(0x1b1c1f, { rough: 0.7 }), 14), s * mm(7), top + mm(0.01), 0));
  const tag = face(mm(12), mm(9), (ctx, w, h) => {
    ctx.fillStyle = '#3a3d42';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${h * 0.22}px Arial`;
    ctx.fillText('RF-300CA', w / 2, h * 0.25);
    ctx.font = `600 ${h * 0.17}px Arial`;
    ctx.fillText('11400', w / 2, h * 0.52);
    ctx.fillText('DC 3V', w / 2, h * 0.75);
  }, { opacity: 0.75 });
  g.add(at(tag, 0, yb + L / 2, flat + mm(0.32)));
  // uç tırnakları ve kırmızı/siyah teller
  for (const [s, col] of [[-1, 0xc81e1e], [1, 0x1b1b1d]]) {
    g.add(at(rbox(mm(2.2), mm(3), mm(0.35), M.brass(), 0), s * mm(6.2), y0 - mm(1.3), 0));
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(0.9), 12, 8), M.solder()), s * mm(6.2), y0 - mm(2.3), 0));
    lead(g, [[s * mm(6.2), y0 - mm(2.4), 0], [s * mm(8.8), y0 - mm(3.6), mm(1.6)], [s * mm(7.5), mm(3.4), mm(1.2)]], [s, 0], mm(0.55), wireMat(col));
  }
  // mil + kırmızı 3 kanatlı pervane (dönen kısım)
  g.add(at(cylY(mm(1), mm(1), mm(8.5), M.steel(), 12), 0, top + mm(5.2), 0));
  const rotor = new THREE.Group();
  rotor.position.y = top + mm(7.3);
  const red = pbr(0xd3242b, { rough: 0.42 });
  rotor.add(cylY(mm(2.6), mm(3.1), mm(4), red, 24));
  rotor.add(at(cylY(mm(2.6), mm(2.6), mm(0.6), red, 24), 0, mm(2.2), 0));
  const blade = [[2.2, -2.2], [6, -3.4], [11, -3.6], [14, -2.4], [15, -0.2], [13.8, 2], [8, 2.9], [2.2, 2.2]].map(([x, z]) => [mm(x), mm(z)]);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    const b = extrudeXZ(blade, mm(0.8), red);
    b.position.y = -mm(0.4);
    b.rotation.x = 0.38;
    arm.add(b);
    arm.rotation.y = (i / 3) * Math.PI * 2;
    rotor.add(arm);
  }
  g.add(rotor);
  g.userData.rotor = rotor;
  return g;
}

// ---------------------------------------------------------------- aktif buzzer (TMB12A05: Ø12 × 9,5 mm)

function buzzer(c) {
  const g = new THREE.Group();
  const R = mm(6);
  const H = mm(9.5);
  const y0 = mm(0.5);
  const body = new THREE.Group();
  const bm = pbr(0x111214, { rough: 0.3 });
  body.add(lathe([[0.0005, y0], [R - mm(0.4), y0], [R, y0 + mm(0.4)], [R, y0 + H - mm(0.6)], [R - mm(0.6), y0 + H], [mm(1.1), y0 + H], [mm(1.1), y0 + H - mm(1)], [0.0005, y0 + H - mm(1)]], bm, 40));
  // koruma etiketi (yıkamadan sonra sökülür)
  const st = topFace(mm(11), mm(11), (ctx, w, h) => {
    ctx.fillStyle = '#ecebe6';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1d1f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${h * 0.085}px Arial`;
    ctx.fillText('REMOVE SEAL', w / 2, h * 0.4);
    ctx.fillText('AFTER WASHING', w / 2, h * 0.52);
    ctx.font = `800 ${h * 0.16}px Arial`;
    ctx.fillText('+', w * 0.24, h * 0.73);
  });
  body.add(at(st, 0, y0 + H + mm(0.03), 0));
  g.add(body);
  // pinler (+ uzun bacak tarafı)
  for (const p of T(c)) g.add(at(cylY(mm(0.3), mm(0.3), y0 + mm(0.6), M.tin(), 8), p.x, (y0 + mm(0.6)) / 2, p.z));
  // ses dalgaları (öterken yayılan halkalar)
  const waves = new THREE.Group();
  waves.position.y = y0 + H + mm(0.6);
  waves.visible = false;
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(R * 0.85, R, 40), new THREE.MeshBasicMaterial({ color: 0x8b8cf8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.raycast = () => {};
    waves.add(m);
  }
  g.add(waves);
  Object.assign(g.userData, { body, waves });
  return g;
}

// ---------------------------------------------------------------- 7 segment (5161AS, 0,56": 12,6 × 19 × 8 mm)

function sevenseg(c) {
  const g = new THREE.Group();
  const col = ledHex(c);
  const top = segBody(g, T(c), 0, mm(12.6), mm(19), mm(8), '5161AS');
  const segs = digit3d(g, -mm(0.75), 0, top, col);
  Object.assign(g.userData, { segs, glow: { y: top + mm(3), color: col } });
  return g;
}

// ---------------------------------------------------------------- 4 haneli 7 segment (5641AS: 50,4 × 19 × 8 mm)

function sevseg4(c) {
  const g = new THREE.Group();
  const terms = T(c);
  const xs = terms.map((p) => p.x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const col = ledHex(c);
  const top = segBody(g, terms, cx, mm(50.4), mm(19), mm(8), '5641AS');
  const list = [];
  for (let d = 0; d < 4; d++) {
    const mats = digit3d(g, cx + (d - 1.5) * mm(12.7) - mm(0.75), 0, top, col);
    for (const k of SEG_KEYS) list.push(mats[k]);
  }
  Object.assign(g.userData, { segList: list, col, glow: { y: top + mm(3), x: cx, z: 0, color: col } });
  return g;
}

// ---------------------------------------------------------------- hoparlör (28 mm mylar, 8 Ω 0,5 W)

function speaker() {
  const g = new THREE.Group();
  const zc = -mm(17);
  const R = mm(14);
  // mıknatıs kabı (arka) + boyalı sac şase
  g.add(at(cylY(mm(6.4), mm(6.4), mm(3.2), pbr(0x6d7177, { metal: 0.9, rough: 0.45 }), 32), 0, mm(2.1), zc));
  const frameMat = surfStd({ color: 0x1c1d20, metalness: 0.35, roughness: 0.5, side: THREE.DoubleSide });
  g.add(at(lathe([[mm(6.4), mm(3.6)], [mm(8), mm(3.8)], [mm(12.6), mm(5.6)], [R, mm(5.7)], [R, mm(6.3)], [mm(12.7), mm(6.3)]], frameMat, 48), 0, 0, zc));
  // mylar diyafram: kenar oluğu + eşmerkezli kırışıklar; ortada toz kapağı
  const mylar = surfStd({ color: 0xcfd3d8, metalness: 0.1, roughness: 0.22, side: THREE.DoubleSide });
  const prof = [];
  for (let i = 0; i <= 30; i++) {
    const r = mm(12.7) - (i / 30) * mm(9.3);
    const k = i / 30;
    const y = mm(6.25) - k * mm(1.5) + (i < 6 ? Math.sin((i / 6) * Math.PI) * mm(0.7) : Math.sin(k * 40) * mm(0.08));
    prof.push([r, y]);
  }
  const cone = lathe(prof, mylar, 48);
  cone.position.z = zc;
  g.add(cone);
  const capGeo = new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  capGeo.scale(mm(3.4), mm(1.1), mm(3.4));
  const cap = new THREE.Mesh(capGeo, pbr(0xa9adb3, { rough: 0.3, noise: false }));
  cap.position.set(0, mm(4.65), zc);
  g.add(cap);
  // lehim tırnaklı bağlantı kartı ve teller
  const tz = zc + R - mm(0.8);
  g.add(at(rbox(mm(7), mm(0.8), mm(3.2), pbr(0x9a6b3a, { rough: 0.7 }), mm(0.2)), 0, mm(5.2), tz));
  const tl = label(['8Ω 0.5W'], mm(3.4), mm(1.2), { color: '#efe7da', sizeMm: 0.9 });
  g.add(at(tl, 0, mm(5.62), tz - mm(0.6)));
  for (const [s, col] of [[-1, 0xc81e1e], [1, 0x1b1b1d]]) {
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(0.75), 12, 8), M.solder()), s * mm(2.2), mm(5.7), tz + mm(0.6)));
    lead(g, [[s * mm(2.2), mm(5.8), tz + mm(0.7)], [s * mm(3), mm(5.5), tz + mm(3.5)], [s * mm(4.5), mm(4), -mm(1.5)]], [s, 0], mm(0.5), wireMat(col));
  }
  Object.assign(g.userData, { cone, cap, coneY: cone.position.y, capY: cap.position.y, ph: 0 });
  return g;
}

// ---------------------------------------------------------------- 10'lu LED bar (25,4 × 10,1 × 7,8 mm)

function bargraph(c) {
  const g = new THREE.Group();
  const terms = T(c);
  const xs = terms.map((p) => p.x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const L = mm(25.4);
  const D = mm(10.1);
  const H = mm(7.8);
  const lift = mm(0.5);
  const bm = pbr(0x151619, { rough: 0.5 });
  g.add(at(rbox(L, H, D, bm, mm(0.3)), cx, lift + H / 2, 0));
  // pin 1 köşesinde pah
  const ch = rbox(mm(1.6), H * 0.9, mm(1.6), pbr(0x2a2b2f, { rough: 0.6 }), 0);
  ch.rotation.y = Math.PI / 4;
  g.add(at(ch, cx - L / 2, lift + H / 2, D / 2));
  for (const p of terms) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.5), lift + mm(0.4), mm(0.3)), M.tin()), p.x, (lift + mm(0.4)) / 2, p.z));
  const col = ledHex(c, 'green');
  const top = lift + H;
  const segs = [];
  for (let i = 0; i < 10; i++) {
    const m = surfStd({ color: 0x5a5e58, emissive: col, emissiveIntensity: 0, roughness: 0.45 });
    g.add(at(rbox(mm(1.7), mm(0.2), mm(5.4), m, mm(0.05)), terms[i].x, top + mm(0.02), 0));
    segs.push(m);
  }
  const t = face(L * 0.5, H * 0.32, (ctx, w, h) => {
    ctx.fillStyle = '#9fa2a8';
    ctx.font = `700 ${h * 0.6}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KYX-B10BG', w / 2, h / 2);
  }, { opacity: 0.8 });
  g.add(at(t, cx, lift + H * 0.45, D / 2 + mm(0.02)));
  Object.assign(g.userData, { segs, color: col, glow: { y: top + mm(3), x: cx, color: col } });
  return g;
}
const offTint = (col) => new THREE.Color(col).lerp(new THREE.Color(0xa9adb1), 0.62).multiplyScalar(0.55);

// ---------------------------------------------------------------- titreşim motoru (1027: Ø10 × 2,7 mm)

function vibmotor() {
  const g = new THREE.Group();
  const zc = -mm(8.5);
  const holder = new THREE.Group();
  holder.position.z = zc;
  const disc = new THREE.Group();
  disc.add(at(cylY(mm(4.9), mm(4.9), mm(0.6), pbr(0x1a1a1c, { rough: 0.95 }), 32), 0, mm(0.3), 0)); // yapışkan köpük
  disc.add(lathe([[0.0005, mm(0.6)], [mm(4.85), mm(0.6)], [mm(5), mm(0.8)], [mm(5), mm(3.0)], [mm(4.7), mm(3.3)], [0.0005, mm(3.3)]], pbr(0xc8ccd2, { metal: 1, rough: 0.32 }), 40));
  disc.add(at(new THREE.Mesh(new THREE.TorusGeometry(mm(3.2), mm(0.08), 6, 40).rotateX(Math.PI / 2), pbr(0xaab0b6, { metal: 1, rough: 0.45 })), 0, mm(3.3), 0));
  disc.add(at(label(['1027', '3V'], mm(4), mm(2.4), { color: '#5d6168', opacity: 0.7 }), 0, mm(3.32), mm(0.4)));
  disc.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(1), 12, 8), pbr(0x101012, { rough: 0.3 })), 0, mm(1.2), mm(4.9))); // tel çıkışı yapıştırıcısı
  holder.add(disc);
  g.add(holder);
  for (const [s, col] of [[-1, 0xc81e1e], [1, 0x1f5fc8]]) lead(g, [[s * mm(0.5), mm(1.2), zc + mm(5.5)], [s * mm(1.5), mm(1.3), zc + mm(8)], [s * mm(2.4), mm(2.5), -mm(1)]], [s * 0.5, 0], mm(0.38), wireMat(col), mm(1.6));
  g.userData.disc = disc;
  return g;
}

// ---------------------------------------------------------------- fan (40 × 40 × 10 mm, 12 V fırçasız)

function fan() {
  const g = new THREE.Group();
  const zc = -mm(23);
  const S = mm(40);
  const fm = pbr(0x17181a, { rough: 0.68 });
  const holes = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a * mm(16), b * mm(16)]);
  const flange = (y) => {
    const f = extrudeXZ(roundRectPts(S, S, mm(2.5), 4), mm(2), fm, [circlePts(0, 0, mm(19.3), 56), ...holes.map(([x, z]) => circlePts(x, z, mm(1.7), 14))]);
    return at(f, 0, y, zc);
  };
  g.add(flange(0), flange(mm(8)));
  g.add(at(lathe([[mm(19.3), mm(2)], [mm(19.95), mm(2)], [mm(19.95), mm(8)], [mm(19.3), mm(8)], [mm(19.3), mm(2)]], fm, 56), 0, 0, zc));
  for (const [x, z] of holes) g.add(at(lathe([[mm(1.7), mm(2)], [mm(3), mm(2)], [mm(3), mm(8)], [mm(1.7), mm(8)], [mm(1.7), mm(2)]], fm, 16), x, 0, zc + z));
  // çıkış tarafı: motor tablası ve 4 kol
  g.add(at(cylY(mm(8), mm(8), mm(1.8), fm, 32), 0, mm(0.9), zc));
  for (let i = 0; i < 4; i++) {
    const ang = Math.PI / 4 + (i * Math.PI) / 2 + 0.25;
    const s = rbox(mm(11.8), mm(1.6), mm(1.6), fm, mm(0.3));
    s.rotation.y = -ang;
    g.add(at(s, Math.cos(ang) * mm(13.6), mm(0.8), zc + Math.sin(ang) * mm(13.6)));
  }
  // rotor: göbek + 7 kanat + etiket (birlikte döner)
  const rotor = new THREE.Group();
  rotor.position.set(0, 0, zc);
  const bladeMat = pbr(0x1c1d20, { rough: 0.55 });
  rotor.add(at(cylY(mm(7.4), mm(7.4), mm(6.6), bladeMat, 36), 0, mm(6), 0));
  const hub = topFace(mm(13), mm(13), (ctx, w, h) => {
    ctx.fillStyle = '#121315';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d9299';
    ctx.lineWidth = w * 0.012;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8e9eb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${h * 0.15}px Arial`;
    ctx.fillText('4010', w / 2, h * 0.3);
    ctx.font = `700 ${h * 0.1}px Arial`;
    ctx.fillText('DC 12V 0.10A', w / 2, h * 0.5);
    ctx.fillText('BRUSHLESS', w / 2, h * 0.66);
  });
  rotor.add(at(hub, 0, mm(9.32), 0));
  const blade = [[7, -3], [12, -3.9], [17, -3.3], [19, -1.3], [19, 1.9], [16.2, 4.6], [11, 4.4], [7, 3]].map(([x, z]) => [mm(x), mm(z)]);
  for (let i = 0; i < 7; i++) {
    const arm = new THREE.Group();
    const b = extrudeXZ(blade, mm(0.7), bladeMat);
    b.position.y = -mm(0.35);
    b.rotation.x = 0.55;
    const pivot = new THREE.Group();
    pivot.position.y = mm(5.4);
    pivot.add(b);
    arm.add(pivot);
    arm.rotation.y = (i / 7) * Math.PI * 2;
    rotor.add(arm);
  }
  g.add(rotor);
  // kablo çıkışı (kanaldan çerçeve yanına): kırmızı +, siyah −
  const ex = mm(12);
  const ez = zc + mm(20.2);
  g.add(at(rbox(mm(3.2), mm(1.6), mm(1.2), fm, mm(0.3)), ex, mm(5), ez));
  for (const [s, col, dx] of [[-1, 0xc81e1e, -mm(0.55)], [1, 0x1b1b1d, mm(0.55)]]) lead(g, [[ex + dx, mm(5), ez + mm(0.4)], [ex + dx, mm(4.4), ez + mm(3)], [s * mm(2) + mm(3), mm(3.4), -mm(1.6)]], [s, 0], mm(0.5), wireMat(col));
  g.userData.rotor = rotor;
  return g;
}

// ---------------------------------------------------------------- solenoid (JF-0530B açık çerçeve, itme-çekme)

function solenoid() {
  const g = new THREE.Group();
  const zc = -mm(12);
  const L = mm(27);
  const W = mm(14);
  const H = mm(15);
  const t = mm(1.2);
  const steel = pbr(0xaeb4ba, { metal: 0.9, rough: 0.38 });
  g.add(at(rbox(L, t, W, steel, mm(0.3)), 0, t / 2, zc));
  for (const s of [-1, 1]) {
    g.add(at(rbox(t, H, W, steel, mm(0.3)), s * (L / 2 - t / 2), H / 2, zc));
    g.add(at(cylX(mm(3.6), mm(0.1), pbr(0x101113, { rough: 0.8 }), 20), s * (L / 2 + mm(0.02)), mm(7.8), zc));
  }
  // bobin: beyaz naylon makara + sarı izole bant
  const yc = mm(7.8);
  const nylon = pbr(0xe9e6dc, { rough: 0.55 });
  for (const s of [-1, 1]) g.add(at(cylX(mm(6.6), mm(1), nylon, 32), s * (L / 2 - t - mm(0.6)), yc, zc));
  g.add(at(cylX(mm(6.2), L - 2 * t - mm(2.2), pbr(0xe3b53c, { rough: 0.32, clearcoat: 0.3 }), 32), 0, yc, zc));
  g.add(at(label(['JF-0530B', 'DC12V'], mm(11), mm(4.2), { color: '#3b2f12', opacity: 0.85 }), 0, yc + mm(6.22), zc));
  // piston (hareketli): Ø6,5 çelik, dışta yay + baş; arkada Ø3 itme çubuğu + E-segman
  const plunger = new THREE.Group();
  const pm = pbr(0xd3d7dc, { metal: 1, rough: 0.22 });
  plunger.add(at(cylX(mm(3.25), mm(28), pm, 24), L / 2 + mm(9) - mm(14), yc, zc));
  plunger.add(at(cylX(mm(3.7), mm(1.2), pm, 24), L / 2 + mm(8.4), yc, zc));
  plunger.add(at(cylZ(mm(0.9), mm(6.6), pbr(0x0f1012, { rough: 0.8 }), 12), L / 2 + mm(7.3), yc, zc));
  plunger.add(at(cylX(mm(1.5), mm(9), pm, 14), -L / 2 - mm(1.5), yc, zc));
  plunger.add(at(new THREE.Mesh(new THREE.TorusGeometry(mm(1.6), mm(0.3), 6, 16).rotateY(Math.PI / 2), M.steel()), -L / 2 - mm(4.6), yc, zc));
  g.add(plunger);
  // yay: gövde ile piston başı arası (piston çekilince sıkışır)
  const gap = mm(7.7);
  const spring = new THREE.Mesh(new THREE.TubeGeometry(new Helix(0, gap, 0, mm(4.1), 6), 90, mm(0.32), 6, false), M.steel());
  spring.rotation.x = Math.PI / 2;
  const sg = new THREE.Group();
  sg.position.set(L / 2, yc, zc);
  sg.add(spring);
  g.add(sg);
  // bobin uçları (kırmızı +, siyah −)
  for (const [s, col] of [[-1, 0xc81e1e], [1, 0x1b1b1d]]) lead(g, [[s * mm(3), yc + mm(6), zc + mm(4)], [s * mm(3.5), yc + mm(5), zc + mm(9)], [s * mm(4.5), mm(4), -mm(1.5)]], [s, 0], mm(0.45), wireMat(col));
  Object.assign(g.userData, { plunger, spring: sg, gap, stroke: mm(5) });
  return g;
}

// ---------------------------------------------------------------- trafik ışığı modülü (siyah kart, 3 × 8 mm LED)

function trafficmod(c) {
  const g = new THREE.Group();
  const terms = T(c);
  const Wb = mm(13);
  const Hb = mm(40);
  const yb = mm(3);
  const tB = mm(1.6);
  const zb = mm(1.25);
  const lh = [mm(29.5), mm(19.5), mm(9.5)]; // kart altından LED yükseklikleri: kırmızı, sarı, yeşil
  const zl = (h) => Hb / 2 - h; // kart yerel z
  const brd = pcb(Wb, Hb, {
    color: 'black',
    t: tB,
    holes: [[0, zl(mm(36.8)), mm(1.5)]],
    draw(ctx, S) {
      for (const p of terms) silkPad(ctx, S, p.x, zl(mm(1.6)), 0.75);
      ['R', 'Y', 'G', 'GND'].forEach((n, i) => silkText(ctx, S, n, terms[i].x, zl(mm(2.9)), 0.8));
      ['R', 'Y', 'G'].forEach((n, i) => silkText(ctx, S, n, mm(5.4), zl(lh[i]), 1.2));
      ctx.strokeStyle = S.silk;
      ctx.lineWidth = S.r(mm(0.15));
      for (const h of lh) {
        ctx.beginPath();
        ctx.arc(S.x(0), S.z(zl(h)), S.r(mm(4.7)), 0, Math.PI * 2);
        ctx.stroke();
      }
    },
  });
  brd.rotation.x = Math.PI / 2;
  brd.position.set(0, yb + Hb / 2, zb);
  g.add(brd);
  for (const x of [-mm(3.6), 0, mm(3.6)]) brd.add(smd('chip', x, zl(mm(4.2)), tB, { w: 2, d: 1.25, h: 0.5, color: 0x1a1a1a }));
  const cols = [0xff2a2a, 0xffb000, 0x22ff44];
  const lensCol = [0xd8262b, 0xf2b31b, 0x2ac85a];
  const lights = lh.map((h, i) => {
    const m = surfStd({ color: offTint(lensCol[i]), emissive: cols[i], emissiveIntensity: 0, roughness: 0.28, transparent: true, opacity: 0.94 });
    const r = mm(4);
    const prof = [[0.0005, 0], [mm(4.5), 0], [mm(4.5), mm(1)], [r, mm(1)], [r, mm(9.5) - r]];
    for (let k = 1; k <= 10; k++) {
      const ang = (k / 10) * (Math.PI / 2);
      prof.push([r * Math.cos(ang), mm(9.5) - r + r * Math.sin(ang)]);
    }
    brd.add(at(lathe(prof, m, 32), 0, tB + mm(0.6), zl(h)));
    return { m, col: cols[i], off: offTint(lensCol[i]), y: yb + h };
  });
  // dik açılı erkek başlık: plastik kartın arkasında, pinler aşağı
  for (const p of terms) {
    g.add(at(rbox(mm(2.5), mm(2.5), mm(2.5), M.nylon(), mm(0.25)), p.x, yb + mm(1.6), p.z));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.64), yb + mm(1.9), mm(0.64)), M.gold()), p.x, (yb + mm(1.9)) / 2, p.z));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.64), mm(0.64), zb + tB + mm(1)), M.gold()), p.x, yb + mm(1.6), p.z + (zb + tB + mm(1)) / 2 - mm(0.3)));
  }
  Object.assign(g.userData, { lights, glow: { x: 0, y: yb + lh[0], z: zb + mm(8), color: 0xffffff } });
  return g;
}

// ---------------------------------------------------------------- analog RGB LED şerit (12 V, 5050, 10 mm esnek kart)

const STRIP_SEG = mm(50);
let stripTex = null;
/** Bir 50 mm'lik kesilebilir bölümün baskısı (tekrarlanır) */
function stripTexture() {
  if (stripTex) return stripTex;
  stripTex = canvasTex(512, 104, (ctx, w, h) => {
    const k = w / 50;
    ctx.fillStyle = '#eceeed';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(190,140,80,0.25)';
    ctx.lineWidth = k * 0.7;
    for (const z of [2.2, 4.4, 5.6, 7.8]) {
      ctx.beginPath();
      ctx.moveTo(0, z * k);
      ctx.lineTo(w, z * k);
      ctx.stroke();
    }
    // kesme çizgisi ve bakır pedler (kenarlarda yarım: yan yana gelince tam ped)
    const pads = ['+12V', 'G', 'R', 'B'];
    pads.forEach((n, i) => {
      const z = (1.4 + i * 2.4) * k;
      ctx.fillStyle = '#d9a35b';
      ctx.fillRect(-k * 1.5, z - k * 0.8, k * 3, k * 1.6);
      ctx.fillRect(w - k * 1.5, z - k * 0.8, k * 3, k * 1.6);
      ctx.fillStyle = '#3d3f44';
      ctx.font = `700 ${k * 1.1}px Arial`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(n, k * 2, z);
      ctx.textAlign = 'right';
      ctx.fillText(n, w - k * 2, z);
    });
    ctx.strokeStyle = '#555a60';
    ctx.setLineDash([k * 0.6, k * 0.5]);
    ctx.lineWidth = k * 0.15;
    ctx.beginPath();
    ctx.moveTo(w - 1, 0);
    ctx.lineTo(w - 1, h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#3d3f44';
    ctx.font = `700 ${k * 1.2}px Arial`;
    ctx.textAlign = 'center';
    ctx.fillText('12V', 16.7 * k, 9.1 * k);
    ctx.fillText('5050 RGB', 33.3 * k, 9.1 * k);
  });
  stripTex.wrapS = THREE.RepeatWrapping;
  return stripTex;
}

function rgbstrip(c) {
  const g = new THREE.Group();
  const terms = T(c);
  const n = Math.max(1, Math.min(12, Number(c.props.segments) || 5));
  const len = n * STRIP_SEG;
  const xs = -mm(10);
  const zc = -mm(12);
  const W = mm(10);
  const cx = xs + len / 2;
  // 3M yapışkan bant + esnek kart (kalınlık ~0,5 mm)
  g.add(at(rbox(len, mm(0.3), W, pbr(0xe8e1d0, { rough: 0.8 }), 0), cx, mm(0.15), zc));
  g.add(at(rbox(len, mm(0.22), W, pbr(MASK.white, { rough: 0.5 }), 0), cx, mm(0.41), zc));
  const tex = stripTexture().clone();
  tex.needsUpdate = true;
  tex.repeat.set(n, 1);
  const topY = mm(0.53);
  const topM = new THREE.Mesh(new THREE.PlaneGeometry(len, W), surfStd({ map: tex, roughness: 0.45 }));
  topM.rotation.x = -Math.PI / 2;
  topM.userData.keep = true;
  g.add(at(topM, cx, topY, zc));
  // 5050 LED'ler (beyaz gövde + yuvarlak pencere) ve 1206 dirençler
  const ledMat = surfStd({ color: 0xf1f5f9, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.3 });
  const bodyGeo = new THREE.BoxGeometry(mm(5), mm(1.5), mm(5));
  const lensGeo = new THREE.CylinderGeometry(mm(2.2), mm(2.2), mm(0.1), 24);
  const bodyM = pbr(0xf3f2ee, { rough: 0.45 });
  const rBody = pbr(0x18191b, { rough: 0.55 });
  const rLabel = label(['151'], mm(2.4), mm(1.2), { color: '#e8e8e8', sizeMm: 0.9 });
  for (let s = 0; s < n; s++) {
    const x0 = xs + s * STRIP_SEG;
    for (let i = 0; i < 3; i++) {
      const x = x0 + mm(8.33 + i * 16.67);
      g.add(at(new THREE.Mesh(bodyGeo, bodyM), x, topY + mm(0.75), zc));
      g.add(at(new THREE.Mesh(lensGeo, ledMat), x, topY + mm(1.5), zc));
    }
    for (const dx of [16.67, 33.33]) {
      const x = x0 + mm(dx);
      g.add(at(rbox(mm(3.2), mm(0.55), mm(1.6), rBody, mm(0.05)), x, topY + mm(0.28), zc - mm(2.6)));
      for (const e of [-1, 1]) g.add(at(rbox(mm(0.5), mm(0.6), mm(1.62), M.tin(), 0), x + e * mm(1.45), topY + mm(0.3), zc - mm(2.6)));
      g.add(at(rLabel.clone(), x, topY + mm(0.57), zc - mm(2.6)));
    }
  }
  // giriş pedlerine lehimli teller (+12V siyah, G yeşil, R kırmızı, B mavi)
  const colors = { '+12V': 0x1b1b1d, R: 0xc81e1e, G: 0x1f9a3c, B: 0x1f5fc8 };
  const padZ = { '+12V': -3.6, G: -1.2, R: 1.2, B: 3.6 };
  for (const p of terms) {
    const z = zc + mm(padZ[p.name] ?? 0);
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(0.8), 10, 8), M.solder()), xs + mm(0.8), topY + mm(0.2), z));
    lead(g, [[xs + mm(0.8), topY + mm(0.4), z], [xs - mm(3), mm(1.4), z + mm(0.6)], [p.x - mm(2), mm(2.2), -mm(3.5)]], [p.x, p.z], mm(0.45), wireMat(colors[p.name] ?? 0x9ca3af));
  }
  Object.assign(g.userData, { leds: [ledMat], glow: { y: mm(6), x: cx, z: zc, color: 0xffffff } });
  return g;
}

// ---------------------------------------------------------------- ampermetre / voltmetre (okul tipi analog panel metre)

const METER_SPAN = 0.84; // ibre açısı ±48°
const RANGES = { A: [1e-3, 3e-3, 1e-2, 3e-2, 0.1, 0.3, 1, 3, 10], V: [0.1, 0.3, 1, 3, 10, 30, 100, 300] };

/** Kadranı çizer: ölçek yayı, bölmeler, sayılar, birim. fs: tam skala */
function drawDial(disp, kind, fs) {
  disp.userData.draw((ctx, w, h) => {
    ctx.fillStyle = '#f4f0e4';
    ctx.fillRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h * 0.93;
    const R = h * 0.78;
    const P = (r, a) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
    // ayna şeridi (paralaks önleme)
    ctx.strokeStyle = '#b9bec4';
    ctx.lineWidth = h * 0.03;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.86, -Math.PI / 2 - METER_SPAN, -Math.PI / 2 + METER_SPAN);
    ctx.stroke();
    ctx.strokeStyle = '#1b1b1b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.95, -Math.PI / 2 - METER_SPAN, -Math.PI / 2 + METER_SPAN);
    ctx.stroke();
    const [unit, mul] = kind === 'A' ? (fs < 1 ? ['mA', 1e3] : ['A', 1]) : fs < 1 ? ['mV', 1e3] : ['V', 1];
    const lead = fs / 10 ** Math.floor(Math.log10(fs) + 1e-9);
    const majors = lead < 2 ? 5 : 6;
    const minors = majors * 5;
    ctx.fillStyle = '#1b1b1b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(h * 0.075)}px Arial`;
    for (let i = 0; i <= minors; i++) {
      const a = -METER_SPAN + (i / minors) * 2 * METER_SPAN;
      const major = i % 5 === 0;
      const [x0, y0] = P(R * 0.95, a);
      const [x1, y1] = P(R * (major ? 0.83 : 0.89), a);
      ctx.lineWidth = major ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      if (major) {
        const v = +((fs * mul * i) / minors).toFixed(3);
        const [tx, ty] = P(R * 1.06, a);
        ctx.fillText(String(v), tx, ty);
      }
    }
    ctx.font = `800 ${Math.round(h * 0.2)}px Arial`;
    ctx.fillText(unit, cx, cy - R * 0.45);
    ctx.font = `600 ${Math.round(h * 0.06)}px Arial`;
    ctx.textAlign = 'left';
    ctx.fillText('DC  ⎓', w * 0.05, h * 0.9);
    ctx.textAlign = 'right';
    ctx.fillText('⊓ 2.5', w * 0.95, h * 0.9);
  });
}

function meterModel(kind) {
  return () => {
    const g = new THREE.Group();
    const W = mm(17);
    const zf = -mm(2.5);
    // yan profil (z, y): ön kenar, eğik kadran yüzü, düz arka üst
    const prof = [[0, 0], [0, mm(4)], [-mm(11), mm(16)], [-mm(15.5), mm(16)], [-mm(15.5), 0]];
    const shape = new THREE.Shape(prof.map(([z, y]) => new THREE.Vector2(z, y)));
    const bev = mm(0.5);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2 });
    geo.rotateY(-Math.PI / 2);
    geo.translate((W - 2 * bev) / 2, 0, zf);
    g.add(new THREE.Mesh(geo, pbr(0x2a2c30, { rough: 0.5 })));
    // eğik yüz koordinat sistemi: yerel XY yüzey, +Z normal
    const phi = Math.atan2(mm(11), mm(12));
    const along = (s) => [zf - (mm(11) * s) / Math.hypot(mm(11), mm(12)), mm(4) + (mm(12) * s) / Math.hypot(mm(11), mm(12))];
    const face0 = new THREE.Group();
    const [fz, fy] = along(mm(10.3));
    face0.position.set(0, fy + Math.cos(phi) * bev, fz + Math.sin(phi) * bev);
    face0.rotation.x = -phi;
    g.add(face0);
    // çerçeve, kadran, ibre, cam
    const fw = mm(14.6);
    const fh = mm(10);
    const outer = new THREE.Shape(roundRectPts(fw, fh, mm(0.8)).map(([x, y]) => new THREE.Vector2(x, y)));
    outer.holes.push(new THREE.Path(roundRectPts(mm(13.2), mm(8.6), mm(0.4)).map(([x, y]) => new THREE.Vector2(x, y))));
    face0.add(new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: mm(0.9), bevelEnabled: false }), pbr(0x111214, { rough: 0.3 })));
    const disp = canvasPlane(mm(13.2), mm(8.6), 512, 336, { lit: true });
    disp.position.z = mm(0.05);
    face0.add(disp);
    const needle = new THREE.Group();
    needle.position.set(0, -mm(4.3) + mm(8.6) * 0.07, mm(0.35));
    const nm = pbr(0x0f0f10, { rough: 0.5 });
    needle.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.22), mm(6.6), mm(0.08)), nm), 0, mm(3.3), 0));
    needle.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.5), mm(1.2), mm(0.08)), nm), 0, -mm(0.4), 0));
    needle.add(cylZ(mm(0.55), mm(0.3), nm, 16));
    face0.add(needle);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(mm(13.3), mm(8.7)), pbr(0xeef4f6, { rough: 0.04, opacity: 0.16, noise: false }));
    glass.position.z = mm(0.85);
    face0.add(glass);
    // sıfır ayar vidası
    face0.add(at(cylZ(mm(0.75), mm(0.5), pbr(0x1a1a1c, { rough: 0.4 }), 16), 0, -mm(5.8), mm(0.25)));
    face0.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(1.1), mm(0.2), mm(0.1)), pbr(0x050505)), 0, -mm(5.8), mm(0.52)));
    // bağlantı vidaları (+ kırmızı, − siyah) ve kısa teller
    const [pz, py] = along(mm(2.6));
    [[-1, 0xc8222a, '+'], [1, 0x1a1b1d, '−']].forEach(([s, col, sign]) => {
      const x = s;
      const pm = pbr(col, { rough: 0.38 });
      g.add(at(cylY(mm(1.9), mm(1.9), mm(3), pm, 20), x, py + mm(0.7), pz));
      g.add(at(cylY(mm(1.5), mm(1.9), mm(0.6), pm, 20), x, py + mm(2.5), pz));
      g.add(at(cylY(mm(0.6), mm(0.6), mm(1), M.brass(), 10), x, py + mm(3.2), pz));
      const t = label([sign], mm(2), mm(2), { color: '#e9e9e9', weight: 800 });
      g.add(at(t, x - s * mm(3.3), py + mm(1.1), pz));
      lead(g, [[x, py + mm(1.2), pz + mm(1.8)], [x, py, pz + mm(3.8)], [x, mm(4.5), -mm(0.4)]], [x, 0], mm(0.45), wireMat(col === 0xc8222a ? 0xc81e1e : 0x1b1b1d), mm(1.6));
    });
    Object.assign(g.userData, { disp, needle, kind, fs: kind === 'A' ? 0.1 : 10, ang: METER_SPAN });
    needle.rotation.z = METER_SPAN;
    drawDial(disp, kind, g.userData.fs);
    return g;
  };
}

function meterUpdate(obj, c, r, dt) {
  const ud = obj.userData;
  const v = r ? (ud.kind === 'A' ? r.I : r.V) || 0 : 0;
  const a = Math.abs(v);
  const list = RANGES[ud.kind];
  if (a > 1e-9) {
    const want = list.find((f) => f >= a * 1.02) ?? list[list.length - 1];
    if (want > ud.fs || (want < ud.fs && a < 0.9 * want)) {
      ud.fs = want;
      drawDial(ud.disp, ud.kind, want);
    }
  }
  const f = Math.max(-0.04, Math.min(1.04, v / ud.fs));
  ud.ang = ease(ud.ang, (0.5 - f) * 2 * METER_SPAN, dt, 7);
  ud.needle.rotation.z = ud.ang;
}

// ---------------------------------------------------------------- mantık probu (kalem tipi)

function logicprobe(c) {
  const g = new THREE.Group();
  const [tip, gnd] = T(c);
  const pen = new THREE.Group();
  pen.position.set(tip.x, PROBE_Y, tip.z);
  const dir = new THREE.Vector3(-0.18, Math.sin(0.5), -Math.cos(0.5)).normalize();
  orient(pen, dir);
  const L = mm(24);
  const R = mm(1.55);
  const body = pbr(0x2b2f36, { rough: 0.45 });
  const latheAlongX = (prof, mat, seg = 24) => {
    const m = lathe(prof.map(([x, r]) => [r, x]), mat, seg);
    m.rotation.z = -Math.PI / 2;
    return m;
  };
  pen.add(latheAlongX([[0, 0.0005], [0, mm(0.06)], [mm(0.4), mm(0.22)], [mm(3.6), mm(0.28)], [mm(3.6), 0.0005]], M.steel(), 10));
  pen.add(latheAlongX([[mm(3.4), 0.0005], [mm(3.4), mm(0.5)], [mm(5.6), R * 0.95], [mm(6.2), R], [mm(6.2), 0.0005]], pbr(0x141518, { rough: 0.4 })));
  pen.add(latheAlongX([[mm(6.1), 0.0005], [mm(6.1), R], [L - mm(3), R], [L - mm(2.4), R * 0.8], [L - mm(2.4), 0.0005]], body));
  pen.add(latheAlongX([[L - mm(2.5), 0.0005], [L - mm(2.5), mm(0.75)], [L, mm(0.5)], [L, 0.0005]], M.rubber(), 16));
  pen.add(latheAlongX([[mm(15), 0.0005], [mm(15), R * 1.01], [mm(20), R * 1.01], [mm(20), 0.0005]], pbr(0xe4b21d, { rough: 0.5 }), 24));
  pen.add(at(label(['LOGIC', 'PROBE'], mm(4.6), mm(2.2), { color: '#1a1a1a', opacity: 0.9 }), mm(17.5), R * 1.02, 0));
  // TTL/CMOS sürgü anahtarı
  pen.add(at(rbox(mm(2.6), mm(0.6), mm(1.2), pbr(0x191a1c, { rough: 0.5 }), mm(0.15)), mm(12.4), R + mm(0.1), 0));
  pen.add(at(rbox(mm(0.9), mm(0.6), mm(0.9), pbr(0xd9dadc, { rough: 0.5 }), mm(0.15)), mm(11.8), R + mm(0.45), 0));
  // HI / LO / PULSE LED'leri
  const defs = [[0xff2020, 0xd8262b], [0x22ff44, 0x22a04a], [0xffcc00, 0xe0a91c]];
  const leds = defs.map(([col, lens], i) => {
    const off = offTint(lens);
    const m = surfStd({ color: off, emissive: col, emissiveIntensity: 0, roughness: 0.25 });
    const x = mm(7.4 + i * 1.6);
    pen.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(0.6), 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m), x, R - mm(0.12), 0));
    return { m, col, off, pos: x };
  });
  g.add(pen);
  pen.updateMatrix();
  for (const l of leds) l.pos = new THREE.Vector3(l.pos, R + mm(0.6), 0).applyMatrix4(pen.matrix);
  // arka uçtan toprak kablosu → siyah timsah klips
  const back = new THREE.Vector3(L, 0, 0).applyMatrix4(pen.matrix);
  const cr = croc(g, gnd.x, gnd.z, 0x18191b, 0.35);
  g.add(cable([back, back.clone().addScaledVector(dir, mm(3)), [back.x + mm(5), mm(4), back.z + mm(3)], [gnd.x + mm(2.5), mm(5), gnd.z - mm(1)], ...tail(cr)], mm(0.55), wireMat(0x18191b)));
  const l0 = leds[0].pos;
  Object.assign(g.userData, { leds, glow: { x: l0.x, y: l0.y, z: l0.z, color: 0xff3333 } });
  return g;
}

function logicprobeUpdate(obj, c, r) {
  const ud = obj.userData;
  const l = r?.level;
  const active = !!r && (l != null || r.V !== undefined);
  const k = active ? (l === 1 ? 0 : l === 0 ? 1 : 2) : -1;
  ud.leds.forEach((L, i) => {
    const on = i === k;
    L.m.emissiveIntensity = on ? 2.4 : 0;
    if (on) L.m.color.setHex(L.col);
    else L.m.color.copy(L.off);
  });
  if (k >= 0) {
    const L = ud.leds[k];
    Object.assign(ud.glow, { x: L.pos.x, y: L.pos.y, z: L.pos.z, color: L.col });
  }
  ud.glowLevel = active ? 0.3 : 0;
}

// ---------------------------------------------------------------- tezgâh aletleri: ortak gövde ve konektörler

/**
 * Masaüstü alet gövdesi: arka-alt kenar etrafında hafif geriye yatık (ön ayaklar açık).
 * Yerel: x ∈ ±W/2, y ∈ [0, H], z ∈ [0, D] (ön panel +z'de). Dönüş: { box, zF } — zF ön panel yüzeyi
 */
function benchBody(g, W, H, D, zBack, { tilt = 0.12, caseCol = 0xbcc0c5, panelCol = 0x26292e } = {}) {
  const box = new THREE.Group();
  box.position.set(0, 0, zBack);
  box.rotation.x = -tilt;
  box.add(at(rbox(W, H, D, pbr(caseCol, { rough: 0.6 }), mm(1.1)), 0, H / 2, D / 2));
  box.add(at(rbox(W - mm(0.7), H - mm(0.7), mm(0.6), pbr(panelCol, { rough: 0.45 }), mm(0.45)), 0, H / 2, D + mm(0.05)));
  // havalandırma yarıkları (üst)
  const vents = topFace(W * 0.5, D * 0.5, (ctx, w, h) => {
    ctx.fillStyle = '#4b4f55';
    for (let i = 0; i < 9; i++) ctx.fillRect(w * 0.05, h * (0.08 + i * 0.1), w * 0.9, h * 0.045);
  }, { opacity: 0.8 });
  box.add(at(vents, W * 0.18, H + mm(0.01), D * 0.42));
  // ön ayaklar (yatıklığı taşır) ve arka lastikler
  const lift = Math.sin(tilt) * D;
  for (const s of [-1, 1]) {
    g.add(at(rbox(mm(1.6), lift + mm(0.6), mm(1.6), pbr(0x3a3d42, { rough: 0.6 }), mm(0.3)), s * (W / 2 - mm(2)), (lift + mm(0.6)) / 2, zBack + D - mm(1.5)));
  }
  g.add(box);
  return { box, zF: D + mm(0.36) };
}

/** Ön panele BNC soket (gövde yerelinde). Dönüş: soket çıkış noktası (yerel z) */
function bnc(box, x, y, zF) {
  box.add(at(cylZ(mm(1.5), mm(0.5), M.nickel(), 20), x, y, zF + mm(0.25)));
  box.add(at(cylZ(mm(1.05), mm(2.2), M.nickel(), 20), x, y, zF + mm(1.5)));
  box.add(at(cylZ(mm(0.7), mm(0.05), pbr(0xeeeeea, { rough: 0.5 }), 14), x, y, zF + mm(2.62)));
  for (const s of [-1, 1]) box.add(at(cylX(mm(0.25), mm(0.6), M.nickel(), 8), x + s * mm(1.25), y, zF + mm(1.9)));
  return zF + mm(2.6);
}
/** BNC fiş (takılı): çevirmeli somun + lastik kılıf + renk halkası. Dönüş: kablo başlangıcı (yerel z) */
function bncPlug(box, x, y, z, ring) {
  box.add(at(cylZ(mm(1.4), mm(1.6), M.nickel(), 20), x, y, z + mm(0.2)));
  box.add(at(cylZ(mm(1.15), mm(2.4), M.rubber(), 18), x, y, z + mm(2.2)));
  if (ring) box.add(at(cylZ(mm(1.2), mm(0.6), pbr(ring, { rough: 0.5 }), 18), x, y, z + mm(1.5)));
  box.add(at(cylZ(mm(0.6), mm(1.4), M.rubber(), 14), x, y, z + mm(4)));
  return z + mm(4.6);
}
/** Ön panel döner düğme */
function knob(box, x, y, zF, r, cap) {
  box.add(at(cylZ(r, mm(1.5), pbr(0x2f3237, { rough: 0.5 }), 24), x, y, zF + mm(0.75)));
  box.add(at(cylZ(r * 0.78, mm(0.12), pbr(cap ?? 0x8e939a, { metal: cap ? 0 : 0.8, rough: 0.35 }), 24), x, y, zF + mm(1.55)));
  box.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.2), r * 0.6, mm(0.05)), pbr(0xf2f2f2)), x, y + r * 0.45, zF + mm(1.63)));
}
/** Küçük panel tuşu */
function key(box, x, y, zF, col = 0x5a5e64, w = 1.4, h = 0.9) {
  box.add(at(rbox(mm(w), mm(h), mm(0.7), pbr(col, { rough: 0.5 }), mm(0.2)), x, y, zF + mm(0.3)));
}
/** Panel baskısı (gövde yerelinde, ön yüzde) */
function panelText(box, lines, x, y, zF, w, h, color = '#c9ccd1') {
  const t = face(w, h, (ctx, W, H) => {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${(H / lines.length) * 0.7}px Arial`;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, (H / lines.length) * (i + 0.5), W));
  });
  box.add(at(t, x, y, zF + mm(0.02)));
}

// ---------------------------------------------------------------- sinyal jeneratörü (DDS, renkli ekranlı)

function funcgen(c) {
  const g = new THREE.Group();
  const [out, gnd] = T(c);
  const W = mm(19);
  const H = mm(7.5);
  const D = mm(11);
  const { box, zF } = benchBody(g, W, H, D, -mm(12.5), { caseCol: 0xd4d6d9, panelCol: 0x2b2e33 });
  const disp = canvasPlane(mm(8), mm(4.8), 320, 192);
  disp.position.set(-mm(4), mm(4.3), zF + mm(0.03));
  box.add(disp);
  for (let i = 0; i < 5; i++) key(box, -mm(7.2) + i * mm(1.6), mm(1.1), zF, 0x6a6e74, 1.1, 0.7);
  for (let i = 0; i < 6; i++) key(box, mm(1.5) + (i % 3) * mm(1.6), mm(5.8) - Math.floor(i / 3) * mm(1.4), zF, i === 0 ? 0x2f8f5b : 0x6a6e74, 1.2, 0.85);
  knob(box, mm(7.1), mm(4.6), zF, mm(1.7));
  key(box, -mm(8.4), mm(1.2), zF, 0x8a1d1d, 0.9, 0.9);
  const bY = mm(1.75);
  const bx1 = bnc(box, mm(2.2), bY, zF);
  panelText(box, ['OUTPUT 50 Ω'], mm(3.4), mm(3.25), zF, mm(5.2), mm(0.7));
  panelText(box, ['DDS SIGNAL GENERATOR'], -mm(4), mm(7.05), zF, mm(8), mm(0.6), '#aeb3ba');
  const zp = bncPlug(box, mm(2.2), bY, bx1, 0xd02a2a);
  // BNC → timsah kablosu: siyah koaksiyel, ayrımda kırmızı (sinyal) + siyah (toprak)
  const p0 = toParent(box, [mm(2.2), bY, zp]);
  const split = new THREE.Vector3(p0.x - mm(1), mm(1.2), p0.z + mm(4));
  g.add(cable([p0, [p0.x, p0.y - mm(0.3), p0.z + mm(1.5)], split], mm(0.75), M.rubber()));
  g.add(at(cylX(mm(1), mm(2.2), M.rubber(), 14), split.x, split.y, split.z));
  for (const [t, col, dx] of [[out, 0xc81e1e, -mm(1)], [gnd, 0x18191b, mm(1)]]) {
    // kablo direğin arkasından yükselip timsaha üstten girer: direğin önü (uç etiketi, kullanıcının kablosu) açık kalır
    const cr = croc(g, t.x, t.z, col, 0.45);
    const end = tail(cr, mm(4));
    g.add(cable([[split.x + dx, split.y, split.z], [split.x + dx * 3.5, mm(0.9), split.z + mm(1)], [t.x * 0.78, mm(1.2), t.z - mm(2.5)], [t.x, end[0].y + mm(1), t.z + mm(1)], ...end], mm(0.5), wireMat(col)));
  }
  g.userData.disp = disp;
  return g;
}

const WAVE_TR = { sine: 'SINE', square: 'SQUARE', triangle: 'TRIANGLE', saw: 'RAMP' };
function waveY(kind, ph, duty) {
  const p = ph - Math.floor(ph);
  if (kind === 'square') return p < duty ? 1 : -1;
  if (kind === 'triangle') return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
  if (kind === 'saw') return 2 * p - 1;
  return Math.sin(p * Math.PI * 2);
}
const fmtHz = (f) => (f >= 1000 ? `${(f / 1000).toFixed(4)}kHz` : `${f.toFixed(f < 10 ? 4 : f < 100 ? 3 : 2)}Hz`);

function drawFuncgen(disp, p) {
  disp.userData.draw((ctx, w, h) => {
    ctx.fillStyle = '#060c16';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#16233a';
    ctx.fillRect(0, 0, w, 30);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(6, 5, 52, 20);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 16px Arial';
    ctx.textBaseline = 'middle';
    ctx.fillText('CH1', 14, 16);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(WAVE_TR[p.waveform] || 'SINE', 68, 16);
    ctx.fillStyle = '#22c55e';
    ctx.textAlign = 'right';
    ctx.fillText('ON', w - 8, 16);
    ctx.textAlign = 'left';
    // dalga önizlemesi
    const bx = 8;
    const by = 40;
    const bw = 124;
    const bh = h - 52;
    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.beginPath();
    ctx.moveTo(bx, by + bh / 2);
    ctx.lineTo(bx + bw, by + bh / 2);
    ctx.stroke();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const y = waveY(p.waveform, (i / 120) * 2, (p.duty ?? 50) / 100);
      const X = bx + 2 + (i / 120) * (bw - 4);
      const Y = by + bh / 2 - y * bh * 0.38;
      if (i) ctx.lineTo(X, Y);
      else ctx.moveTo(X, Y);
    }
    ctx.stroke();
    // değerler
    const rows = [['FREQ', fmtHz(+p.freq || 0), '#e5e7eb'], ['AMPL', `${(+p.amplitude || 0).toFixed(3)}Vp`, '#93c5fd'], ['OFFS', `${(+p.offset || 0).toFixed(3)}V`, '#93c5fd']];
    if (p.waveform === 'square') rows.push(['DUTY', `${(+(p.duty ?? 50)).toFixed(1)}%`, '#93c5fd']);
    const rh = (h - 40) / rows.length;
    rows.forEach(([k, v, col], i) => {
      const y = 40 + rh * i;
      ctx.fillStyle = '#7b8794';
      ctx.font = 'bold 13px Arial';
      ctx.fillText(k, 142, y + rh * 0.28);
      ctx.fillStyle = col;
      ctx.font = `bold ${i ? 19 : 23}px ui-monospace, Consolas, monospace`;
      ctx.fillText(v, 142, y + rh * 0.68, w - 148);
    });
  });
}

// ---------------------------------------------------------------- multimetre (el tipi, döner kademe anahtarlı)

const DIAL = { vdc: 0.95, vac: 0.5, a: 0, ohm: -0.5, cont: -0.95 };
const DIAL_LABELS = [[1.45, 'OFF'], [0.95, 'V⎓'], [0.5, 'V~'], [0, 'A'], [-0.5, 'Ω'], [-0.95, '•)))']];

function multimeter(c) {
  const g = new THREE.Group();
  const [pos, com, hi] = T(c);
  const W = mm(13.5);
  const L = mm(21);
  const zf = -mm(2.5);
  const zcen = zf - L / 2;
  const Hh = mm(3.6);
  // sarı kauçuk kılıf + koyu ön yüz
  g.add(at(rbox(W, Hh, L, pbr(0xf0bf1a, { rough: 0.8 }), mm(1.4)), 0, Hh / 2, zcen));
  const pw = W - mm(1.8);
  const pl = L - mm(2);
  g.add(at(rbox(pw, mm(0.4), pl, pbr(0x2b2e33, { rough: 0.5 }), mm(0.6)), 0, Hh - mm(0.05), zcen));
  const ty = Hh + mm(0.16);
  const zb = zf - L;
  const zl = zb + mm(4.6);
  const zd = zb + mm(12.6);
  const zj = zf - mm(2.6);
  // ön yüz baskıları: kademe etiketleri, renk bölgeleri, soket adları
  const print = topFace(pw, pl, (ctx, w, h) => {
    const k = w / pw;
    const X = (x) => w / 2 + x * k;
    const Z = (z) => (z - (zcen - pl / 2)) * k;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d7dade';
    ctx.font = `700 ${mm(0.75) * k}px Arial`;
    ctx.fillText('DIGITAL MULTIMETER', X(0), Z(zb + mm(8.1)));
    // kademe çemberi
    ctx.strokeStyle = '#8d939a';
    ctx.lineWidth = mm(0.12) * k;
    ctx.beginPath();
    ctx.arc(X(0), Z(zd), mm(4.4) * k, 0, Math.PI * 2);
    ctx.stroke();
    for (const [ang, txt] of DIAL_LABELS) {
      const x = -Math.sin(ang) * mm(5.3);
      const z = zd - Math.cos(ang) * mm(5.3);
      ctx.fillStyle = txt === 'A' ? '#fbbf24' : txt === 'Ω' || txt === '•)))' ? '#7dd3a0' : txt === 'OFF' ? '#9ca3af' : '#f1f1f1';
      ctx.font = `800 ${mm(txt.length > 2 ? 0.75 : 1.05) * k}px Arial`;
      ctx.fillText(txt, X(x), Z(z));
      const x0 = -Math.sin(ang) * mm(4.4);
      const z0 = zd - Math.cos(ang) * mm(4.4);
      ctx.beginPath();
      ctx.moveTo(X(x0), Z(z0));
      ctx.lineTo(X(x0 * 0.9), Z(zd + (z0 - zd) * 0.9));
      ctx.stroke();
    }
    ctx.font = `700 ${mm(0.62) * k}px Arial`;
    [[-mm(3.6), '10A', '#fb923c'], [0, 'VΩmA', '#f87171'], [mm(3.6), 'COM', '#e5e7eb']].forEach(([x, t, col]) => {
      ctx.fillStyle = col;
      ctx.fillText(t, X(x), Z(zj - mm(1.9)));
    });
    ctx.fillStyle = '#9ca3af';
    ctx.font = `600 ${mm(0.5) * k}px Arial`;
    ctx.fillText('CAT II 600V', X(0), Z(zj + mm(1.55)));
  });
  g.add(at(print, 0, ty + mm(0.01), zcen));
  // LCD penceresi
  g.add(at(rbox(mm(10.4), mm(0.3), mm(5.6), pbr(0x0e0f11, { rough: 0.3 }), mm(0.3)), 0, ty, zl));
  const disp = canvasPlane(mm(9.6), mm(4.8), 256, 128, { lit: true });
  disp.rotation.x = -Math.PI / 2;
  disp.position.set(0, ty + mm(0.17), zl);
  g.add(disp);
  // HOLD / ışık tuşları
  for (const [x, col] of [[-mm(2), 0xf5c542], [mm(2), 0x3b82f6]]) g.add(at(rbox(mm(2.6), mm(0.5), mm(1.1), pbr(col, { rough: 0.5 }), mm(0.2)), x, ty + mm(0.1), zb + mm(9.6)));
  // döner kademe anahtarı
  const knobG = new THREE.Group();
  knobG.position.set(0, ty, zd);
  knobG.add(at(cylY(mm(3.7), mm(3.8), mm(0.8), pbr(0x1d1f23, { rough: 0.45 }), 36), 0, mm(0.4), 0));
  knobG.add(at(rbox(mm(1.7), mm(1.3), mm(6.8), pbr(0x26292e, { rough: 0.5 }), mm(0.5)), 0, mm(1.3), 0));
  knobG.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.35), mm(0.05), mm(2)), pbr(0xf4f4f4)), 0, mm(1.96), -mm(2.2)));
  knobG.rotation.y = DIAL[c.props.mode] ?? 0;
  g.add(knobG);
  // soketler ve takılı problar
  [[-mm(3.6), 0xd9641c], [0, 0xc8222a], [mm(3.6), 0x1b1b1d]].forEach(([x, col]) => {
    g.add(at(cylY(mm(1.15), mm(1.15), mm(0.3), pbr(col, { rough: 0.4 }), 18), x, ty + mm(0.05), zj));
    g.add(at(cylY(mm(0.6), mm(0.6), mm(0.05), pbr(0x050505), 14), x, ty + mm(0.22), zj));
  });
  // kırmızı prob tek jakta durur: teli takılı olan jakın (VΩmA / 10A) kablosu gösterilir (güncellemede seçilir)
  const leads = [[-mm(3.6), hi, 0xc8222a], [0, pos, 0xc8222a], [mm(3.6), com, 0x1b1b1d]].map(([x, t, col]) => {
    const lg = new THREE.Group();
    const pm = pbr(col, { rough: 0.4 });
    lg.add(at(cylY(mm(0.95), mm(1.05), mm(3.2), pm, 18), x, ty + mm(1.6), zj));
    lg.add(at(cylY(mm(0.55), mm(0.85), mm(1.2), pm, 16), x, ty + mm(3.8), zj));
    const pr = probe(lg, t.x, t.z, pm, null, 0.6);
    lg.add(cable([[x, ty + mm(4.3), zj], [x, ty + mm(6), zj + mm(1.2)], [(x + t.x) / 2, mm(8), zj + mm(5)], ...tail(pr, mm(3.5))], mm(0.5), wireMat(col === 0xc8222a ? 0xc81e1e : 0x1b1b1d)));
    g.add(mergeStatic(lg));
    return lg;
  });
  leads[0].visible = false;
  leads[0].scale.setScalar(1e-4);
  Object.assign(g.userData, { disp, knob: knobG, lead10: leads[0], leadMA: leads[1] });
  drawDmm(disp, c.props.mode, null, false);
  return g;
}

/** Multimetre okuması → 4 hane metin + birim */
function dmmText(rd) {
  if (!rd) return { s: '----', u: '' };
  const base = rd.unit.replace('~', '');
  if (rd.text) return { s: rd.text, u: '' };
  if (rd.value == null) return { s: 'O.L', u: `M${base}` };
  const v = rd.value;
  const a = Math.abs(v);
  let mul = 1;
  let pre = '';
  if (base === 'Ω') {
    if (a >= 1e6) [mul, pre] = [1e-6, 'M'];
    else if (a >= 1e3) [mul, pre] = [1e-3, 'k'];
  } else if (a > 0 && a < 1) {
    if (base === 'A' && a < 1e-3) [mul, pre] = [1e6, 'µ'];
    else [mul, pre] = [1e3, 'm'];
  }
  const x = v * mul;
  const ax = Math.abs(x);
  const dec = ax >= 999.95 ? 0 : ax >= 99.995 ? 1 : ax >= 9.9995 ? 2 : 3;
  const s = ax.toFixed(dec);
  return { s, neg: x < 0 && Number(s) !== 0, u: pre + base };
}

function drawDmm(disp, mode, rd, beep) {
  const { s, neg, u } = dmmText(rd);
  disp.userData.draw((ctx, w, h) => {
    ctx.fillStyle = '#b8c2a6';
    ctx.fillRect(0, 0, w, h);
    const on = '#15180f';
    const off = 'rgba(40,50,30,0.07)';
    ctx.fillStyle = on;
    ctx.font = 'bold 15px Arial';
    ctx.textBaseline = 'middle';
    ctx.fillText(mode === 'vac' ? 'AC' : mode === 'vdc' || mode === 'a' ? 'DC' : '', 8, 15);
    ctx.fillText('AUTO', 40, 15);
    if (mode === 'cont') ctx.fillText(beep ? '•)))' : '•', 92, 15);
    // eksi işareti + 4 hane
    const dw = 38;
    const dh = 74;
    const x0 = 46;
    const y0 = 30;
    ctx.fillStyle = neg ? on : off;
    ctx.fillRect(14, y0 + dh / 2 - 4, 22, 8);
    const chars = [];
    for (const ch of s) {
      if (ch === '.' && chars.length) chars[chars.length - 1].dp = true;
      else chars.push({ ch, dp: false });
    }
    const start = Math.max(0, 4 - chars.length);
    for (let i = 0; i < 4; i++) {
      const cdef = chars[i - start];
      const x = x0 + i * (dw + 10);
      seg7(ctx, cdef ? cdef.ch : ' ', x, y0, dw, dh, on, off);
      ctx.fillStyle = cdef?.dp ? on : off;
      ctx.fillRect(x + dw + 2, y0 + dh - 7, 7, 7);
    }
    ctx.fillStyle = on;
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px Arial';
    ctx.fillText(u, w - 6, 15);
  });
}

// ---------------------------------------------------------------- osiloskop (2 kanal, masaüstü, küçültülmüş)

function scope(c) {
  const g = new THREE.Group();
  const terms = T(c);
  const W = mm(26);
  const H = mm(13.5);
  const D = mm(11.5);
  const { box, zF } = benchBody(g, W, H, D, -mm(12.2));
  // ekran (çerçeveli)
  const sw = mm(15.4);
  const sh = mm(9.6);
  const sx = -W / 2 + mm(1.1) + sw / 2;
  const sy = H - mm(1.2) - sh / 2;
  box.add(at(rbox(sw + mm(0.6), sh + mm(0.6), mm(0.2), pbr(0x050506, { rough: 0.2 }), mm(0.2)), sx, sy, zF + mm(0.05)));
  const disp = canvasPlane(sw, sh, 512, 320);
  disp.position.set(sx, sy, zF + mm(0.17));
  box.add(disp);
  // menü tuşları (ekran altı ve sağı)
  for (let i = 0; i < 6; i++) key(box, sx - sw / 2 + mm(1.4) + i * mm(2.5), mm(1.3), zF, 0x7a7f86, 1.6, 0.7);
  for (let i = 0; i < 5; i++) key(box, sx + sw / 2 + mm(1.3), sy + sh / 2 - mm(1.1) - i * mm(1.9), zF, 0x7a7f86, 1.1, 1.1);
  // kontrol bölümü
  const kx = [mm(7.4), mm(10.9)];
  knob(box, kx[0], mm(11.4), zF, mm(1));
  knob(box, kx[1], mm(11.4), zF, mm(1.15));
  knob(box, kx[0], mm(7.6), zF, mm(1.25), 0xe6c229);
  knob(box, kx[1], mm(7.6), zF, mm(1.25), 0x22c7d8);
  key(box, kx[0], mm(5.3), zF, 0xe6c229, 1.6, 0.8);
  key(box, kx[1], mm(5.3), zF, 0x22c7d8, 1.6, 0.8);
  key(box, mm(12.4), mm(9.5), zF, 0x2fa35c, 0.9, 0.9);
  key(box, mm(12.4), mm(13.5) - mm(2.6), zF, 0xc8322f, 0.9, 0.9);
  panelText(box, ['DIGITAL STORAGE OSCILLOSCOPE'], mm(9), H - mm(0.45), zF, mm(7.5), mm(0.45), '#9aa0a8');
  panelText(box, ['CH1      CH2'], mm(9.1), mm(3.75), zF, mm(5), mm(0.6), '#d4d7db');
  // BNC girişleri, prob kompanzasyon + toprak ucu, güç tuşu
  const bY = mm(2.2);
  const bx = [mm(6.3), mm(9.1)];
  const zs = bx.map((x) => bnc(box, x, bY, zF));
  box.add(at(rbox(mm(0.6), mm(1.6), mm(0.6), M.nickel(), 0), mm(12.2), bY + mm(0.8), zF + mm(0.8)));
  box.add(at(cylZ(mm(0.35), mm(2), M.nickel(), 10), mm(12.2), bY - mm(0.9), zF + mm(1)));
  key(box, -W / 2 + mm(1.4), mm(1.3), zF, 0x1d1f22, 1, 1);
  // problar: BNC → kablo → prob başı (terminalde); toprak: siyah kablo → timsah klips
  const chCol = [0xe6c229, 0x22c7d8];
  const cabCol = [0xd2ae1c, 0x1fb2c2];
  for (let i = 0; i < 2; i++) {
    const zp = bncPlug(box, bx[i], bY, zs[i], chCol[i]);
    const p0 = toParent(box, [bx[i], bY, zp]);
    const t = terms[i];
    // kablo direğin arkasından yükselip proba üstten girer: direğin önü (uç etiketi, kullanıcının kablosu) açık kalır
    const pr = probe(g, t.x, t.z, pbr(0x3a3d42, { rough: 0.45 }), pbr(chCol[i], { rough: 0.5 }), 0.7);
    const end = tail(pr, mm(4));
    g.add(cable([p0, [p0.x, p0.y - mm(1), p0.z + mm(2.5)], [(p0.x + t.x) / 2, mm(1), t.z - mm(6)], [t.x + mm(1.2), mm(1.2), t.z - mm(3.5)], [t.x, end[0].y + mm(1.5), t.z + mm(2)], ...end], mm(0.6), wireMat(cabCol[i])));
  }
  const gt = terms[2];
  const gp = toParent(box, [mm(12.2), bY - mm(0.9), zF + mm(2)]);
  const cr = croc(g, gt.x, gt.z, 0x18191b, 0.5);
  const gend = tail(cr, mm(4));
  g.add(cable([gp, [gp.x, gp.y - mm(0.5), gp.z + mm(2)], [gt.x + mm(2.5), mm(1), gt.z - mm(4)], [gt.x, gend[0].y + mm(1), gt.z + mm(1)], ...gend], mm(0.5), wireMat(0x18191b)));
  g.userData.disp = disp;
  drawScope(disp, c, null);
  return g;
}

const fmtT = (s) => (s < 1e-3 ? `${+(s * 1e6).toPrecision(3)}µs` : s < 1 ? `${+(s * 1e3).toPrecision(3)}ms` : `${+s.toPrecision(3)}s`);

/** Osiloskop ekranı: üst durum çubuğu, ızgara + izler (ortak çizici), alt kanal kutuları */
function drawScope(disp, c, st) {
  disp.userData.draw((ctx, w, h) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const top = 26;
    const bot = 30;
    const pw = w - 12;
    const ph = h - top - bot;
    ctx.save();
    ctx.translate(6, top);
    ctx.beginPath();
    ctx.rect(0, 0, pw, ph);
    ctx.clip();
    drawScopeCanvas(ctx, pw, ph, c, st, false);
    ctx.restore();
    ctx.strokeStyle = '#3b4048';
    ctx.lineWidth = 1;
    ctx.strokeRect(6.5, top + 0.5, pw - 1, ph - 1);
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px Arial';
    const running = (st?.buf?.length || 0) > 1;
    ctx.fillStyle = running ? '#22c55e' : '#f59e0b';
    ctx.fillRect(6, 4, 54, 19);
    ctx.fillStyle = '#000';
    ctx.fillText(running ? 'RUN' : 'STOP', 12, 14);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillText(`H ${fmtT(c.props.timeDiv)}`, 74, 14);
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'right';
    ctx.fillText('T CH1 ↑ 0.00V', w - 8, 14);
    ctx.textAlign = 'left';
    const box = (x, col, txt) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, h - bot + 5, 26, 21);
      ctx.fillStyle = '#000';
      ctx.font = 'bold 15px Arial';
      ctx.fillText(txt.slice(0, 1), x + 8, h - bot + 16);
      ctx.fillStyle = col;
      ctx.font = 'bold 17px Arial';
      ctx.fillText(txt.slice(1), x + 32, h - bot + 16);
    };
    box(8, '#facc15', `1${c.props.vDiv1}V`);
    box(150, '#22d3ee', `2${c.props.vDiv2}V`);
  });
}

// ---------------------------------------------------------------- mantık analizörü (8 kanal, alüminyum kutu)


function logic8(c) {
  const g = new THREE.Group();
  const terms = T(c);
  const W = mm(25);
  const H = mm(5.5);
  const D = mm(17);
  const zc = -mm(14);
  const zfront = zc + D / 2;
  g.add(at(rbox(W, H, D, pbr(0x2b2e33, { metal: 0.65, rough: 0.42 }), mm(2)), 0, H / 2, zc));
  g.add(at(rbox(W - mm(3), mm(0.1), D - mm(3), pbr(0x24272b, { metal: 0.6, rough: 0.5 }), mm(1.5)), 0, H + mm(0.01), zc));
  // üst baskı: ad, kanal numaraları ve renk noktaları
  const pr = topFace(W - mm(3), D - mm(3), (ctx, w, h) => {
    const k = w / (W - mm(3));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d0d4d9';
    ctx.font = `800 ${mm(1.5) * k}px Arial`;
    ctx.fillText('LOGIC ANALYZER', w / 2, h * 0.3);
    ctx.fillStyle = '#9aa0a8';
    ctx.font = `600 ${mm(0.95) * k}px Arial`;
    ctx.fillText('8 CH  ·  24 MS/s  ·  USB', w / 2, h * 0.47);
    for (let i = 0; i < 9; i++) {
      const x = w / 2 + (i - 4) * mm(2.54) * k;
      ctx.fillStyle = css(LA_COLORS[i] === 0x1b1b1b ? 0x4a4d52 : LA_COLORS[i]);
      ctx.beginPath();
      ctx.arc(x, h * 0.88, mm(0.45) * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d0d4d9';
      ctx.font = `700 ${mm(0.9) * k}px Arial`;
      ctx.fillText(i < 8 ? String(i) : '⏚', x, h * 0.74);
    }
  });
  g.add(at(pr, 0, H + mm(0.07), zc));
  // durum LED'i ve USB-C
  g.add(at(cylY(mm(0.6), mm(0.6), mm(0.1), surfStd({ color: 0x9ec5ff, emissive: 0x3b82f6, emissiveIntensity: 1.4 }), 14), W / 2 - mm(2.5), H + mm(0.06), zc - D / 2 + mm(2.5)));
  g.add(at(rbox(mm(9), mm(3.2), mm(0.3), pbr(0x0c0d0f, { rough: 0.4 }), mm(1.2)), 0, H / 2, zc - D / 2 - mm(0.05)));
  // kablo demeti: siyah konnektör gövdesi + 9 renkli tel + gri test kancaları
  const hz = zfront + mm(2.2);
  g.add(at(rbox(mm(23.5), mm(2.6), mm(4.6), M.nylon(), mm(0.3)), 0, mm(2.4), hz));
  terms.forEach((t, i) => {
    const sx = (i - 4) * mm(2.54);
    const wm = wireMat(LA_COLORS[i]);
    const hy = POST_Y + mm(0.5);
    g.add(at(cylY(mm(0.65), mm(0.65), mm(5.2), pbr(0x9aa0a6, { rough: 0.5 }), 14), t.x, hy + mm(2.6), t.z));
    g.add(at(cylY(mm(0.35), mm(0.35), mm(1), pbr(0xd9dadc, { rough: 0.5 }), 10), t.x, hy + mm(5.7), t.z));
    g.add(at(cylY(mm(0.12), mm(0.25), mm(0.7), M.steel(), 8), t.x, hy - mm(0.35), t.z));
    g.add(cable([[sx, mm(2.4), hz + mm(2.3)], [sx, mm(2.3), hz + mm(4)], [(sx + t.x) / 2, mm(4), (hz + t.z) / 2 + mm(1)], [t.x, hy + mm(7.5), t.z - mm(1.5)], [t.x, hy + mm(5.2), t.z - mm(0.62)]], mm(0.38), wm, 6));
  });
  return g;
}

// ---------------------------------------------------------------- kayıt

export const MODELS = {
  lamp: { build: lamp, update: BASE.lamp.update },
  motor: { build: motor, update: BASE.motor.update },
  buzzer: { build: buzzer, update: BASE.buzzer.update },
  sevenseg: {
    build: sevenseg,
    update(obj, c, r) {
      const ud = obj.userData;
      const col = ledHex(c);
      let tot = 0;
      for (const [k, m] of Object.entries(ud.segs)) {
        const v = r?.segs?.[k] || 0;
        segSet(m, v > 0.003 ? 1.2 + 2.3 * Math.min(1, Math.sqrt(v)) : 0, col);
        tot += v;
      }
      ud.glow.color = col;
      ud.glowLevel = Math.min(1, tot / 6);
    },
  },
  sevseg4: {
    build: sevseg4,
    update(obj, c, r) {
      const ud = obj.userData;
      const col = ledHex(c);
      const lit = r?.lit || [];
      let tot = 0;
      ud.segList.forEach((m, i) => {
        const v = Math.min(1, lit[i] || 0);
        segSet(m, v > 0.03 ? 0.9 + 2.4 * v : 0, col);
        tot += v;
      });
      ud.glow.color = col;
      ud.glowLevel = Math.min(1, tot / 16);
    },
  },
  speaker: {
    build: speaker,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.ph += dt * 60;
      const a = r?.sounding ? Math.min(1, Math.abs(r.V) / 3) * mm(0.18) : 0;
      ud.cone.position.y = ud.coneY + Math.sin(ud.ph) * a;
      ud.cap.position.y = ud.capY + Math.sin(ud.ph) * a;
    },
  },
  bargraph: {
    build: bargraph,
    update(obj, c, r) {
      const ud = obj.userData;
      const col = ledHex(c, 'green');
      if (ud.offCol !== col) {
        ud.offCol = col;
        ud.off = offTint(col);
      }
      let tot = 0;
      ud.segs.forEach((m, i) => {
        const b = c.props.burned ? 0 : r?.seg?.[i] || 0;
        m.emissive.setHex(col);
        m.emissiveIntensity = b * 2.4;
        if (b > 0.05) m.color.setHex(col);
        else m.color.copy(ud.off);
        tot += b;
      });
      ud.glow.color = col;
      ud.glowLevel = Math.min(1.2, tot / 4);
    },
  },
  vibmotor: { build: vibmotor, update: V9.vibmotor.update },
  fan: { build: fan, update: V9.fan.update },
  solenoid: {
    build: solenoid,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const on = Math.abs(r?.V || 0) > 6;
      ud.plunger.position.x = ease(ud.plunger.position.x, on ? -ud.stroke : 0, dt, 20);
      ud.spring.scale.x = (ud.gap + ud.plunger.position.x) / ud.gap;
    },
  },
  trafficmod: {
    build: trafficmod,
    update(obj, c, r) {
      const ud = obj.userData;
      let tot = 0;
      let best = 0.3;
      ud.lights.forEach((l, i) => {
        const b = r?.lights?.[i] || 0;
        l.m.emissiveIntensity = b * 2.4;
        if (b > 0.05) l.m.color.setHex(l.col);
        else l.m.color.copy(l.off);
        tot += b;
        if (b > best) {
          best = b;
          ud.glow.color = l.col;
          ud.glow.y = l.y;
        }
      });
      ud.glowLevel = Math.min(1.2, tot);
    },
  },
  rgbstrip: {
    build: rgbstrip,
    update(obj, c, r, dt) {
      V9.rgbstrip.update(obj, c, r, dt);
      // yanarken beyaz gövde rengi ışığı soldurmasın
      const m = obj.userData.leds[0];
      m.color.setHex(m.emissiveIntensity > 0 ? 0x3a3a3a : 0xf1f5f9);
    },
  },
  ammeter: { build: meterModel('A'), update: meterUpdate },
  voltmeter: { build: meterModel('V'), update: meterUpdate },
  logicprobe: { build: logicprobe, update: logicprobeUpdate },
  funcgen: {
    build: funcgen,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      every(ud, dt, 0.3, () => {
        const p = c.props;
        const key = `${p.waveform}|${p.freq}|${p.amplitude}|${p.offset}|${p.duty}`;
        if (key === ud.key) return;
        ud.key = key;
        drawFuncgen(ud.disp, p);
      });
    },
  },
  multimeter: {
    build: multimeter,
    update(obj, c, r, dt, env) {
      const ud = obj.userData;
      ud.knob.rotation.y = ease(ud.knob.rotation.y, DIAL[c.props.mode] ?? 0, dt, 10);
      every(ud, dt, 0.2, () => {
        // kırmızı prob: teli olan jak; ikisi de telliyse ikisi de (uyarı ayrıca çıkar), hiçbiri değilse VΩmA
        const w10 = !!env?.wired?.(c.id, 2);
        const wMA = !w10 || !!env?.wired?.(c.id, 0);
        // gizli kablo tıklamayı da yakalamasın: ışın testi görünmez ağları da sayar, bu yüzden küçültülür
        for (const [lead, on] of [[ud.lead10, w10], [ud.leadMA, wMA]]) {
          lead.visible = on;
          lead.scale.setScalar(on ? 1 : 1e-4);
        }
        const rd = r?.reading;
        const key = `${c.props.mode}|${dmmText(rd).s}|${rd?.unit}|${r?.beep}`;
        if (key === ud.key) return;
        ud.key = key;
        drawDmm(ud.disp, c.props.mode, rd, r?.beep);
      });
    },
  },
  scope: {
    build: scope,
    update(obj, c, r, dt, env) {
      every(obj.userData, dt, 0.1, () => drawScope(obj.userData.disp, c, env?.state));
    },
  },
  logic8: { build: logic8 },
};
