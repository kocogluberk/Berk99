// Menü görselleri için küçük model kiti: malzemeler, temel biçimler, ekran/baskı yüzeyleri.
// Yalnız `npm run menu-art` sırasında kullanılır; uygulamaya girmez. y yukarı, modelin önü +z.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

/** PBR malzeme: renk, pürüz, metal + ek alanlar */
export const P = (color, rough = 0.5, metal = 0, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...extra });
export const lit = (color, k = 1.4, base = color) => new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: k, roughness: 0.4 });
export const glass = (color = 0xbfd4e2, opacity = 0.35) => P(color, 0.04, 0, { transparent: true, opacity, clearcoat: 1, clearcoatRoughness: 0.03 });
export const C = {
  white: P(0xf3f3f0, 0.36, 0, { clearcoat: 0.25, clearcoatRoughness: 0.35 }),
  soft: P(0xe3e4e4, 0.55),
  grey: P(0x9aa0a8, 0.5),
  dark: P(0x2b2e36, 0.45, 0, { clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  black: P(0x191b20, 0.38, 0, { clearcoat: 0.4, clearcoatRoughness: 0.3 }),
  rubber: P(0x202228, 0.85),
  steel: P(0xd2d6dc, 0.24, 1),
  brushed: P(0xb9bec6, 0.38, 1),
  brass: P(0xd9b45a, 0.28, 1),
  copper: P(0xd08050, 0.3, 1),
  screen: P(0x0a0d14, 0.08, 0, { clearcoat: 1, clearcoatRoughness: 0.03 }),
  red: P(0xd2342c, 0.38, 0, { clearcoat: 0.4 }),
  orange: P(0xee7a1c, 0.42, 0, { clearcoat: 0.3 }),
  yellow: P(0xf2be1d, 0.4, 0, { clearcoat: 0.4 }),
  green: P(0x2f9e58, 0.42, 0, { clearcoat: 0.3 }),
  blue: P(0x2f64d6, 0.4, 0, { clearcoat: 0.35 }),
  wood: P(0xb07b48, 0.6),
};

const mesh = (geo, m) => new THREE.Mesh(geo, m);
/** Konumla (isteğe bağlı döndür) */
export const at = (o, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  o.position.set(x, y, z);
  if (rx || ry || rz) o.rotation.set(rx, ry, rz);
  return o;
};
export const G = (...xs) => {
  const g = new THREE.Group();
  for (const x of xs.flat(3)) if (x) g.add(x);
  return g;
};
export const rb = (w, h, d, r, m, seg = 5) => mesh(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) - 1e-4), m);
export const bx = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);
export const cy = (rt, rbm, h, m, seg = 64, open = false) => mesh(new THREE.CylinderGeometry(rt, rbm, h, seg, 1, open), m);
export const cz = (r, l, m, seg = 64, r2 = r) => mesh(new THREE.CylinderGeometry(r, r2, l, seg).rotateX(Math.PI / 2), m);
export const cx = (r, l, m, seg = 64, r2 = r) => mesh(new THREE.CylinderGeometry(r, r2, l, seg).rotateZ(Math.PI / 2), m);
export const sp = (r, m, sy = 1, seg = 48) => {
  const s = mesh(new THREE.SphereGeometry(r, seg, seg / 2), m);
  s.scale.y = sy;
  return s;
};
/** Yarım küre (y ≥ 0) */
export const dome = (r, m, sy = 1) => {
  const s = mesh(new THREE.SphereGeometry(r, 56, 24, 0, Math.PI * 2, 0, Math.PI / 2), m);
  s.scale.y = sy;
  return s;
};
/** Dönel gövde: [[r, y], …]; smooth: noktalar eğriyle yumuşatılır */
export const la = (pts, m, smooth = false, seg = 72) => {
  let v = pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-3), y));
  if (smooth) v = new THREE.SplineCurve(v).getPoints(pts.length * 10).map((p) => new THREE.Vector2(Math.max(p.x, 1e-3), p.y));
  return mesh(new THREE.LatheGeometry(v, seg), m);
};
export const tor = (R, r, m, arc = Math.PI * 2, seg = 72) => mesh(new THREE.TorusGeometry(R, r, 20, seg, arc), m);
/** Noktalardan geçen yumuşak boru (kablo, sap) */
export const tube = (pts, r, m, seg = 90, tension = 0.5) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension), seg, r, 16), m);
/** İki nokta arası silindir */
export const rod = (a, b, r, m, r2 = r) => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const o = mesh(new THREE.CylinderGeometry(r2, r, A.distanceTo(B), 32), m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return o;
};
export const rrect = (w, h, r) => {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};
/** Şekli z boyunca uzat (ortalanmış), pahlı kenar */
export const ex = (shape, depth, m, bevel = 0.1, seg = 24) => {
  const s = Array.isArray(shape) ? new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y))) : shape;
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(depth - bevel * 2, 1e-3), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: seg });
  g.translate(0, 0, -Math.max(depth - bevel * 2, 1e-3) / 2);
  return mesh(g, m);
};
/** Yumuşak kapalı eğriden şekil */
export const blob = (pts, n = 120) => new THREE.Shape(new THREE.SplineCurve([...pts, pts[0]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n));

const canvasOf = (w, h, draw, px) => {
  const k = Math.min(px, 1400 / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const x = c.getContext('2d');
  x.scale(c.width / w, c.height / h);
  draw(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
/** Yanan ekran (birim koordinatlarında çizilir, sol üst 0,0) */
export const scr = (w, h, draw, k = 1, px = 90) => {
  const t = canvasOf(w, h, draw, px);
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: k, roughness: 0.25 }));
  m.userData.flat = true;
  return m;
};
/** Yuvarlak ekran */
export const disc = (r, draw, k = 1) => {
  const m = scr(r * 2, r * 2, draw, k);
  m.geometry = new THREE.CircleGeometry(r, 72);
  return m;
};
/** Yumuşak kenarlı leke (buhar, duman, ışık halesi); kameraya döner, gölge ve kadraja girmez */
export const puff = (d, color, opacity = 0.5) => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(d);
  return s;
};
/** Baskı: saydam zeminli yazı/çizim yüzeyi */
export const pr = (w, h, draw, px = 90) => {
  const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasOf(w, h, draw, px), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  m.userData.flat = true;
  return m;
};
export const txt = (s, w, h, { color = '#222', size = h * 0.7, weight = 600, font = 'Arial', align = 'center' } = {}) =>
  pr(w, h, (x) => {
    x.fillStyle = color;
    x.font = `${weight} ${size}px ${font}`;
    x.textAlign = align;
    x.textBaseline = 'middle';
    x.fillText(s, align === 'center' ? w / 2 : 0, h / 2);
  });
/** 7 parçalı gösterge yazısı çiz */
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', C: 'afed', o: 'cdeg' };
export function seg7(x, s, X, Y, h, color) {
  const w = h * 0.52;
  const t = h * 0.12;
  x.fillStyle = color;
  for (const ch of String(s)) {
    if (ch === '.' || ch === ':') {
      x.fillRect(X - t * 0.4, Y + h - t, t, t);
      if (ch === ':') x.fillRect(X - t * 0.4, Y + h * 0.3, t, t);
      X += t * 1.4;
      continue;
    }
    const on = SEG[ch] ?? '';
    const r = { a: [t, 0, w - 2 * t, t], b: [w - t, t * 0.6, t, h / 2 - t], c: [w - t, h / 2 + t * 0.4, t, h / 2 - t], d: [t, h - t, w - 2 * t, t], e: [0, h / 2 + t * 0.4, t, h / 2 - t], f: [0, t * 0.6, t, h / 2 - t], g: [t, h / 2 - t / 2, w - 2 * t, t] };
    for (const k of on) x.fillRect(X + r[k][0], Y + r[k][1], r[k][2], r[k][3]);
    X += w + t * 1.7;
  }
  return X;
}
export const rr = (x, X, Y, w, h, r) => {
  x.beginPath();
  x.roundRect(X, Y, w, h, r);
};

/** Nesneyi en büyük ölçüsü `size` olacak biçimde küçült/büyüt; tabanı y=0, merkezi x=z=0 */
export function norm(o, size, axis = null) {
  const g = new THREE.Group();
  g.add(o);
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o);
  const s = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  const k = size / (axis ? s[axis] : Math.max(s.x, s.y, s.z));
  o.position.sub(new THREE.Vector3(c.x, b.min.y, c.z));
  const wrap = new THREE.Group();
  g.scale.setScalar(k);
  wrap.add(g);
  return wrap;
}
