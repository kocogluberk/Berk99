// El Kitabı "malzeme tanıma" görselleri: alet ve malzemelerin 3B modelleri (birim cm, y yukarı, ön yüz +z).
// Anahtarlar src/handbook/gallery.js'deki kimliklerdir; çıktı mz-<kimlik>.webp (`npm run menu-art -- mz-`).
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, P, C, at, rb, bx, cy, cz, cx, sp, la, tor, tube, rod, ex, rrect, scr, pr, seg7, rr, lit, glass, puff } from './kit.js';
import { bulb } from './devices.js';

const PI = Math.PI;
const H = PI / 2;
const V2 = (x, y) => new THREE.Vector2(x, y);
const crease = (m, a = 0.6) => {
  m.geometry = toCreasedNormals(m.geometry, a);
  return m;
};
/** Grup; add() iç içe dizileri de kabul eder */
const G = (...xs) => {
  const g = new THREE.Group();
  g.add = (...ys) => THREE.Group.prototype.add.apply(g, ys.flat(9).filter(Boolean));
  g.add(...xs);
  return g;
};
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
/** Yinelenebilir sözde rastgele sayı (her üretimde aynı resim) */
const rnd = (i) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ------------------------------------------------------------------ malzemeler
const tex = (w, h, draw, rx = 1, ry = 1, srgb = true) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const noise = (a, b, rx, ry = rx, n = 128) =>
  tex(n, n, (x) => {
    const d = x.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const v = a + (b - a) * rnd(i + 1);
      d.data.set([v, v, v, 255], i * 4);
    }
    x.putImageData(d, 0, 0);
  }, rx, ry, false);
/** Boyuna şeritler (boru UV'si: v çevre); dik: silindir UV'si (u çevre) */
const bands = (cols, dik = false) =>
  tex(dik ? 256 : 4, dik ? 4 : 256, (x, w, h) => {
    const s = cols.reduce((t, c) => t + c[1], 0);
    let p = 0;
    for (const [c, k] of cols) {
      x.fillStyle = c;
      if (dik) x.fillRect((p / s) * w, 0, (k / s) * w + 1, h);
      else x.fillRect(0, (p / s) * h, w, (k / s) * h + 1);
      p += k;
    }
  });
const YG = [['#f3c71d', 3], ['#2f9240', 4], ['#f3c71d', 3], ['#2f9240', 4]];
const M = {
  red: P(0xd3261d, 0.42, 0, { clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  yel: P(0xf5c518, 0.45, 0, { clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  blu: P(0x2459b8, 0.45, 0, { clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  org: P(0xef7216, 0.45, 0, { clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  grn: P(0x2c9a4d, 0.42, 0, { clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  soft: P(0x30343d, 0.78),
  ink: P(0x15171c, 0.7),
  chrome: P(0xe6e9ee, 0.13, 1),
  steel: P(0xc9ced5, 0.27, 1),
  forged: P(0xb3b9c2, 0.33, 1),
  burn: P(0x4d525c, 0.42, 0.85),
  zinc: P(0xcdd3da, 0.36, 1),
  tin: P(0xdfe2e6, 0.3, 1),
  cu: P(0xd98a5a, 0.27, 1),
  cuF: P(0xe0935f, 0.4, 0.25),
  brass: P(0xdcb65c, 0.27, 1),
  din: P(0xeeeeea, 0.42, 0, { clearcoat: 0.2, clearcoatRoughness: 0.4 }),
  dinG: P(0xd5d8db, 0.48),
  grey: P(0x8c939d, 0.5),
  lgrey: P(0xc4c8cd, 0.52),
  charcoal: P(0x3a3e47, 0.5, 0, { clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  brown: P(0x7a4522, 0.45, 0, { clearcoat: 0.2 }),
  black: P(0x25272d, 0.42, 0, { clearcoat: 0.3 }),
  cgrey: P(0x969ba3, 0.45, 0, { clearcoat: 0.2 }),
  cblue: P(0x2b6fd8, 0.42, 0, { clearcoat: 0.25 }),
  pen: P(0xffffff, 0.45, 0, { clearcoat: 0.2, map: bands(YG) }),
  wall: P(0xd9d4c9, 0.92, 0, { bumpMap: noise(90, 160, 3), bumpScale: 0.6 }),
};

// ------------------------------------------------------------------ biçimler
/** ex() gibi, yuvarlak yüzleri yumuşak gölgeli */
const xt = (shape, d, m, bevel = 0.1, seg = 24) => crease(ex(shape, d, m, bevel, seg), 0.7);
/** la() gibi, keskin köşeleri keskin kalır */
const lz = (pts, m, smooth = false, seg = 72) => crease(la(pts, m, smooth, seg), 0.55);
/** Dönel gövde, ekseni x (y → +x) */
const lx = (pts, m, smooth = false, seg = 64) => at(lz(pts, m, smooth, seg), 0, 0, 0, 0, 0, -H);
/** Dönel gövde, ekseni z (y → +z) */
const lzz = (pts, m, smooth = false, seg = 64) => at(lz(pts, m, smooth, seg), 0, 0, 0, H);
/** Kapalı yumuşak eğri */
const soft = (pts, n = 90) => new THREE.Shape(new THREE.SplineCurve([...pts, pts[0]].map(([x, y]) => V2(x, y))).getPoints(n));
/** Orta çizgi + yarı genişlikten yassı kol/sap: [[x, y, w], …] */
const strip = (pts, d, m, bevel = 0.2, z = 0) => {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => V2(x, y)));
  const ws = new THREE.SplineCurve(pts.map((p, i) => V2(i, p[2])));
  const n = pts.length * 9;
  const L = [];
  const R = [];
  const cap = (p, a, w) => range(9, (i) => V2(p.x + Math.cos(a + H - ((i + 1) / 10) * PI) * w, p.y + Math.sin(a + H - ((i + 1) / 10) * PI) * w));
  for (let i = 0; i <= n; i++) {
    const p = c.getPoint(i / n);
    const t = c.getTangent(i / n);
    const w = ws.getPoint(i / n).y;
    L.push(V2(p.x - t.y * w, p.y + t.x * w));
    R.unshift(V2(p.x + t.y * w, p.y - t.x * w));
  }
  const a0 = c.getTangent(0).angle();
  const a1 = c.getTangent(1).angle();
  const s = new THREE.Shape([...L, ...cap(c.getPoint(1), a1, ws.getPoint(1).y), ...R, ...cap(c.getPoint(0), a0 + PI, ws.getPoint(0).y)]);
  return at(xt(s, d, m, bevel), 0, 0, z);
};
/** Delikli şekil */
const holed = (s, ...hs) => {
  for (const [x, y, r] of hs) {
    const h = new THREE.Path();
    h.absarc(x, y, r, 0, PI * 2, true);
    s.holes.push(h);
  }
  return s;
};
const poly = (pts) => new THREE.Shape(pts.map(([x, y]) => V2(x, y)));
/** Köşe noktalarını kaydır (konik çene vb.) */
const warp = (m, f) => {
  const p = m.geometry.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return crease(m, 0.6);
};
/** Tabanı y=0'a indir */
const drop = (g) => {
  g.updateMatrixWorld(true);
  g.position.y -= new THREE.Box3().setFromObject(g).min.y;
  return g;
};
/** Ön yüzü yukarı bakacak biçimde masaya yatır, masada ang kadar çevir */
const lay = (o, ang = 0, x = 0, z = 0, tilt = 0) => {
  const i = G(o);
  i.rotation.x = -H + tilt;
  const g = G(i);
  g.rotation.y = ang;
  drop(g);
  return at(g, x, g.position.y, z, 0, ang);
};
/** Dik duran nesneyi masaya koy */
const stand = (o, x = 0, z = 0, ry = 0, rx = 0) => {
  const i = G(o);
  i.rotation.x = rx;
  const g = G(i);
  g.rotation.y = ry;
  drop(g);
  return at(g, x, g.position.y, z, 0, ry);
};
const sc = (o, k) => {
  const g = G(o);
  g.scale.setScalar(k);
  return g;
};

/** Vida başı (ön +z): ph yıldız, sl düz, pz karma, hex altıgen */
const screw = (r, kind = 'ph', m = M.zinc, a = 0.3) => {
  if (kind === 'hex') return G(cz(r, r * 0.8, m, 6), at(cz(r * 0.8, 0.02, m, 40), 0, 0, r * 0.4));
  const g = G(lzz([[r, 0], [r, r * 0.12], [r * 0.86, r * 0.32], [r * 0.5, r * 0.42], [0, r * 0.44]], m));
  const k = r * 0.4;
  if (kind !== 'ph') g.add(at(bx(r * 1.7, r * 0.24, r * 0.12, M.ink), 0, 0, k));
  if (kind !== 'sl') g.add(at(bx(r * 1.05, r * 0.26, r * 0.12, M.ink), 0, 0, k), at(bx(r * 0.26, r * 1.05, r * 0.12, M.ink), 0, 0, k));
  g.rotation.z = a;
  return G(g);
};
/** Gömme klemens vidası: koyu yuva içinde vida */
const thole = (r, kind = 'pz') => G(at(cz(r, 0.02, M.ink, 40), 0, 0, 0.01), at(tor(r, r * 0.09, M.dinG), 0, 0, 0.01), at(screw(r * 0.78, kind), 0, 0, 0));
/** x eksenli silindire sarılı baskı; a0: yukarı doğru açı */
const wrapX = (r, l, h, draw, a0 = 0.5) => {
  const m = pr(l, h, draw);
  m.geometry = new THREE.PlaneGeometry(l, h, 1, 24);
  const p = m.geometry.attributes.position;
  const q = m.geometry.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const a = p.getY(i) / r + a0;
    p.setXYZ(i, p.getX(i), Math.sin(a) * (r + 0.012), Math.cos(a) * (r + 0.012));
    q.setXYZ(i, 0, Math.sin(a), Math.cos(a));
  }
  return m;
};
/** y eksenli silindire sarılı baskı; a0: sağa doğru açı */
const wrapY = (r, w, h, draw, a0 = 0) => {
  const m = pr(w, h, draw);
  m.geometry = new THREE.PlaneGeometry(w, h, 32, 1);
  const p = m.geometry.attributes.position;
  const q = m.geometry.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / r + a0;
    p.setXYZ(i, Math.sin(a) * (r + 0.012), p.getY(i), Math.cos(a) * (r + 0.012));
    q.setXYZ(i, Math.sin(a), 0, Math.cos(a));
  }
  return m;
};
const T = (s, o = {}) => (x, w, h) => {
  x.fillStyle = o.c ?? '#1c2130';
  x.textAlign = o.al ?? 'center';
  x.textBaseline = 'middle';
  let k = o.s ?? h * 0.8;
  x.font = `${o.w ?? 700} ${k}px Arial`;
  const tw = x.measureText(s).width;
  if (tw > w) x.font = `${o.w ?? 700} ${(k *= w / tw)}px Arial`;
  x.fillText(s, o.al === 'left' ? 0 : w / 2, h * 0.54);
};
/** Düz yazı etiketi: konum, yazı, en, boy */
const label = (s, w, h, x, y, z, o = {}) => at(pr(w, h, T(s, o)), x, y, z);

// ------------------------------------------------------------------ iletkenler
const dirAt = (pts) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  return [c.getPoint(1), c.getTangent(1)];
};
/** Kesik kablo ucu: yalıtım halkası + bakır */
const cutEnd = (p, d, r, m) => {
  const o = G(cy(r, r, 0.03, m, 32), at(cy(r * 0.55, r * 0.55, 0.04, M.cuF, 24), 0, 0.012, 0));
  o.position.set(...p);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
  return o;
};
const diff = (a, b) => a.map((v, i) => v - b[i]);
/** Uçları kesik yalıtımlı tel */
const tel = (pts, r, m) => G(tube(pts, r, m), cutEnd(pts[0], diff(pts[0], pts[1]), r, m), cutEnd(pts.at(-1), diff(pts.at(-1), pts.at(-2)), r, m));
/** Yalıtımlı damar + soyulmuş iletken ucu. n=1 som, n>1 çok telli; flare: tellerin açılması */
const core = (pts, r, m, { bare = 1.4, rc = r * 0.55, n = 1, flare = 0.12, cu = M.cu } = {}) => {
  const g = G(tube(pts, r, m, 80), cutEnd(pts[0], diff(pts[0], pts[1]), r, m));
  const [e, d] = dirAt(pts);
  const w = G(cy(r, r, 0.03, m, 32));
  if (n === 1) w.add(at(cy(rc, rc, bare, cu, 24), 0, bare / 2, 0), at(sp(rc, cu, 0.35, 24), 0, bare, 0));
  else {
    const rs = (rc / Math.sqrt(n)) * 0.98;
    for (let i = 0; i < n; i++) {
      const R = rc * Math.sqrt((i + 0.4) / n) * 0.92;
      const a = i * 2.39996;
      const p = (t, k) => [Math.cos(a + t * 1.6) * R * k, t * bare, Math.sin(a + t * 1.6) * R * k];
      const L = 1 - rnd(i + 3) * 0.05;
      w.add(tube([p(0, 1), p(0.35, 1), p(0.7, 1 + flare * 0.5), p(L, 1 + flare * (0.7 + rnd(i) * 0.6))], rs, cu, 16));
    }
  }
  w.position.copy(e);
  w.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  g.add(w);
  return g;
};
/** Kangal: R yarıçaplı, n sarımlı; masada yatar */
const coilOf = (R, r, m, n = 6, rows = 3, k = 60) => {
  const pts = [];
  for (let i = 0; i <= n * k; i++) {
    const a = (i / k) * 2 * PI;
    const t = i / k;
    const lay2 = Math.floor(t / rows);
    pts.push([Math.cos(a) * (R + ((lay2 % 2 ? rows - 1 - (t % rows) : t % rows) - rows / 2) * r * 1.7 + Math.sin(a * 3 + t) * r * 0.25), r + lay2 * r * 1.75 + Math.cos(a * 2 + t) * r * 0.2, Math.sin(a) * (R + ((t % rows) - rows / 2) * r * 1.7)]);
  }
  return tube(pts, r, m, n * k);
};

// ================================================================== el aletleri
const VDE = (s = '#fff', w = 3.4) => pr(w, 0.72, (x, W, h) => {
  x.fillStyle = s;
  x.strokeStyle = s;
  x.lineWidth = 0.06;
  x.textBaseline = 'middle';
  x.font = '700 0.62px Arial';
  x.fillText('1000 V', 0.95, h * 0.55);
  for (const d of [0, 0.22]) {
    x.beginPath();
    x.moveTo(0.06 + d, 0.62);
    x.lineTo(0.62 + d * 0.2, 0.62);
    x.lineTo(0.34 + d * 0.6, 0.1 + d * 0.5);
    x.closePath();
    if (!d) x.stroke();
  }
});
/** Pense sapı (alt kol, s=1); s=-1 üst kol. Çift renk, parmak siperli */
const plierHandle = (s, a, b, { L = 12.6, w = 0.68, gap = 2.5 } = {}) => {
  const k = L / 12.6;
  const p = (x, y, r) => [x * k, -s * y * (gap / 2.5), r * (w / 0.68)];
  const mid = [p(-2.3, 1.25, 0.6), p(-4.2, 2.05, 0.74), p(-7, 2.5, 0.72), p(-10, 2.3, 0.66), p(-12.4, 1.75, 0.58)];
  const g = G(
    strip([[0.3, s * 0.3, 0.62], [-0.9, -s * 0.45, 0.56], [-2.4 * k, -s * 1.28 * (gap / 2.5), 0.4]], 0.82, M.forged, 0.1),
    strip(mid, 1.5, a, 0.5),
    strip([p(-3.4, 1.86, 0.3), p(-5, 2.32, 0.42), p(-7.4, 2.52, 0.42), p(-10, 2.3, 0.4), p(-11.7, 1.95, 0.3)], 1.72, b, 0.24),
    // parmak siperi
    at(rb(0.62, 2.0 * (w / 0.68), 1.86, 0.3, a), -2.35 * k, -s * 1.3 * (gap / 2.5), 0, 0, 0, s * 0.42),
  );
  return g;
};
const joint = (r = 1.12, z = 0.55) => G(cz(r, z * 2, M.forged), at(tor(r * 0.98, 0.035, M.burn), 0, 0, z), at(cz(r * 0.46, z * 2 + 0.12, M.steel), 0, 0, 0), at(tor(r * 0.46, 0.03, M.burn), 0, 0, z + 0.06));

function combiPliers() {
  const jaw = (s) => {
    const o = xt([[0, 1.18], [1.3, 1.28], [3, 1.12], [4.7, 0.78], [5.15, 0.6], [5.2, 0.025], [3.75, 0.025], [3.45, 0.26], [2.85, 0.4], [2.25, 0.26], [1.98, 0.025], [0, 0.025]].map(([x, y]) => [x, y * s]), 1, M.forged, 0.09);
    const cut = at(xt([[1.02, 0.02], [1.95, 0.02], [1.8, 0.3], [1.2, 0.3]].map(([x, y]) => [x, y * s]), 0.1, M.chrome, 0.03), 0, 0, 0.5);
    return G(o, cut);
  };
  const g = G(jaw(1), jaw(-1), joint(), plierHandle(1, M.red, M.yel), plierHandle(-1, M.red, M.yel));
  for (let i = 0; i < 9; i++) g.add(at(bx(0.05, 0.22, 0.02, M.burn), 3.9 + i * 0.15, 0, 0.5));
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) {
    const a = PI * (0.18 + 0.64 * (i / 6));
    g.add(at(bx(0.05, 0.13, 0.02, M.burn), 2.85 - Math.cos(a) * 0.72, s * Math.sin(a) * 0.36, 0.5, 0, 0, s * (a - H)));
  }
  const t = VDE('#8d1512');
  g.add(at(t, -7.6, -2.5, 0.89, 0, 0, -0.03));
  return g;
}
function sideCutters() {
  const jaw = (s) => G(
    xt(poly([[-0.4, 1.0], [0.4, 1.4], [1.5, 1.42], [2.5, 1.02], [3.05, 0.5], [3.2, 0.03], [1.0, 0.03], [0.85, 0.25], [0.2, 0.25], [-0.4, 0.2]].map(([x, y]) => [x, y * s])), 1.05, M.forged, 0.14),
    at(xt([[1.02, 0.015], [3.12, 0.015], [2.62, 0.52], [1.7, 0.62], [1.12, 0.4]].map(([x, y]) => [x, y * s]), 0.12, M.chrome, 0.05), 0, 0, 0.52),
  );
  const g = G(jaw(1), jaw(-1), at(joint(1.02), -0.15, 0, 0), plierHandle(1, M.red, M.soft, { L: 11.6 }), plierHandle(-1, M.red, M.soft, { L: 11.6 }));
  g.add(at(VDE('#fff'), -7, -2.48, 0.89, 0, 0, -0.03));
  return g;
}
function longNose() {
  const jaw = (s) => {
    const o = ex([[0, 1.12], [1.3, 1.16], [2.3, 0.82], [4.6, 0.52], [7.2, 0.26], [7.45, 0.18], [7.5, 0.02], [1.75, 0.02], [1.6, 0.16], [0.9, 0.16], [0.7, 0.02], [0, 0.02]].map(([x, y]) => [x, y * s]), 1, M.forged, 0.09);
    return G(warp(o, (v) => {
      v.z *= 1 - 0.55 * Math.max(0, (v.x - 1.6) / 6);
    }), at(xt([[0.72, 0.01], [1.74, 0.01], [1.6, 0.26], [0.9, 0.26]].map(([x, y]) => [x, y * s]), 0.1, M.chrome, 0.03), 0, 0, 0.5));
  };
  const g = G(jaw(1), jaw(-1), joint(1.0), plierHandle(1, M.yel, M.red, { L: 11.6 }), plierHandle(-1, M.yel, M.red, { L: 11.6 }));
  for (let i = 0; i < 26; i++) g.add(at(bx(0.04, 0.16, 0.02, M.burn), 3.6 + i * 0.145, 0, 0.5 * (1 - (0.55 * (2 + i * 0.145)) / 6) + 0.005));
  g.add(at(VDE('#fff'), -7, -2.48, 0.89, 0, 0, -0.03));
  return g;
}
/** Tornavida (ucu +x): yalıtılmış gövde, iki renkli sap */
function vdeDriver(tip, a = M.red, b = M.yel, L = 10) {
  const grip = a.clone();
  grip.color.set(0xffffff);
  grip.map = tex(1024, 512, (x, w, h) => {
    x.fillStyle = `#${a.color.getHexString()}`;
    x.fillRect(0, 0, w, h);
    x.fillStyle = `#${b.color.getHexString()}`;
    for (let i = 0; i < 7; i++) {
      rr(x, (i + 0.22) * (w / 7), h * 0.33, (w / 7) * 0.56, h * 0.52, w * 0.036);
      x.fill();
    }
  });
  const g = G(
    lx([[0, -10.6], [0.9, -10.5], [1.28, -10], [1.34, -9], [1.2, -7.6], [1.36, -5.6], [1.5, -3.6], [1.42, -2.2], [1.02, -1.3], [0.9, -0.9], [1.3, -0.5], [1.3, -0.2], [0.8, 0], [0.42, 0.1]], grip, true, 96),
    at(cx(0.37, L - 1.4, a, 40), (L - 1.4) / 2, 0, 0),
  );
  g.add(at(cx(0.28, 1.6, M.steel, 32), L - 0.7, 0, 0));
  if (tip === 'flat') g.add(at(xt([[0, -0.28], [0.7, -0.3], [1.1, -0.3], [1.1, 0.3], [0.7, 0.3], [0, 0.28]], 0.3, M.steel, 0.04), L, 0, 0));
  else {
    g.add(at(cx(0.28, 0.7, M.burn, 32, 0.12), L + 0.42, 0, 0, 0, 0, 0));
    for (let i = 0; i < 4; i++) g.add(at(warp(bx(0.85, 0.2, 0.09, M.burn), (v) => { if (v.x > 0 && v.y > 0) v.y = -0.02; }), L + 0.45, 0, 0, (i * PI) / 2 + 0.78).translateY(0.16));
  }
  return g;
}

/** RJ45 fiş (ucu −x'e, kablo +x'e): saydam gövde, 8 altın kontak, T568B renkli damarlar */
const PAIRS = [['#ffffff', '#ef7a1a'], ['#ef7a1a'], ['#ffffff', '#2c9a4d'], ['#2459b8'], ['#ffffff', '#2459b8'], ['#2c9a4d'], ['#ffffff', '#7a4522'], ['#7a4522']];
const pairMat = PAIRS.map((c) => P(0xffffff, 0.45, 0, { map: c.length > 1 ? bands([[c[0], 3], [c[1], 2], [c[0], 3], [c[1], 2]]) : bands([[c[0], 1]]) }));
function plugRJ45(sheath = M.lgrey, L = 5) {
  const clear = glass(0xa9c6e0, 0.42);
  const g = G(at(rb(2.15, 0.66, 1.17, 0.05, clear), 0, 0, 0), at(rb(1.5, 0.5, 0.95, 0.05, glass(0xc4dbee, 0.25)), 0.2, 0, 0), at(xt([[-0.9, 0.36], [0.9, 0.72], [0.9, 0.62], [-0.9, 0.28]], 0.34, clear, 0.02), 0, 0, 0));
  for (let i = 0; i < 8; i++) g.add(at(bx(0.42, 0.3, 0.045, M.brass), -0.82, 0.22, -0.36 + i * 0.102), at(cx(0.045, 1.5, pairMat[i], 12), 0.05, 0.02, -0.36 + i * 0.102));
  g.add(at(cx(0.29, L, sheath, 32), 0.75 + L / 2, 0, 0));
  return g;
}
/** Kablo pabucu (deliği −x'te, kovanı +x'te) */
function lug(r = 0.55, hole = 0.55, m = M.tin, crimp = false) {
  const w = r * 1.62;
  const s = new THREE.Shape();
  s.absarc(-w * 1.5, 0, w, H, H * 3);
  s.lineTo(0, -r * 1.2);
  s.lineTo(0, r * 1.2);
  const g = G(at(xt(holed(s, [-w * 1.5, 0, hole]), r * 0.55, m, 0.04), 0, 0, 0), at(warp(bx(w, r * 1.2, r * 1.9, m), (v) => { if (v.x < 0) { v.y *= 0.45; } }), -0.05, 0, 0).rotateX(H));
  const L = r * 5;
  const t = G(at(cx(r, L, m, 48), L / 2, 0, 0), at(cx(r * 0.78, 0.02, M.ink, 40), L + 0.005, 0, 0), at(tor(r * 0.89, r * 0.11, m), L, 0, 0, 0, H));
  g.add(at(t, 0.3, 0, r * 0.62));
  if (crimp) for (const x of [0.3, 0.68]) g.add(at(cx(r * 1.17, r * 1.15, m, 6), 0.3 + L * x, 0, r * 0.62));
  return g;
}
/** Yüksük (ucu −x, plastik yaka +x) */
const ferrule = (m, r = 0.16, L = 1.1) => G(at(cx(r, L, M.tin, 32), -L / 2, 0, 0), at(tor(r * 0.8, r * 0.2, M.tin), -L, 0, 0, 0, H), at(cx(r * 0.75, 0.02, M.ink, 24), -L, 0, 0), lx([[r, 0], [r * 1.25, 0.03], [r * 2.05, 0.26], [r * 2.05, 0.7], [r * 1.8, 0.7], [r * 1.7, 0.4]], m));
/** Cırcırlı sıkma pensesi kolları */
const crimpHandles = (a, b, L = 12.6) => G(
  strip([[1, 0.75, 0.8], [-1.4, 1.05, 0.62], [-4, 1.75, 0.5]], 0.9, M.burn, 0.1), strip([[1, -0.75, 0.8], [-1.2, -1.3, 0.62], [-4, -2.35, 0.5]], 0.9, M.burn, 0.1),
  strip([[-2.8, 1.45, 0.62], [-5, 2.0, 0.74], [-8.4, 2.35, 0.72], [-L, 2.2, 0.62]], 1.5, a, 0.45), strip([[-2.6, -1.85, 0.62], [-5, -2.75, 0.76], [-8.4, -3.45, 0.74], [-L + 0.3, -3.5, 0.62]], 1.5, a, 0.45),
  strip([[-4, 1.8, 0.3], [-6.2, 2.2, 0.42], [-9, 2.35, 0.42], [-L + 0.9, 2.25, 0.3]], 1.68, b, 0.2), strip([[-4, -2.4, 0.3], [-6.2, -3.05, 0.42], [-9, -3.5, 0.42], [-L + 1.2, -3.52, 0.3]], 1.68, b, 0.2),
  // geri çekme yayı ve cırcır
  tube(range(80, (i) => [-2.7 + Math.cos(i * 0.62) * 0.26, 1.1 - (i / 79) * 2.3, Math.sin(i * 0.62) * 0.26]), 0.05, M.steel, 300),
);
/** Adsız beton/sıva blok */
const slab = (w, h, d, m = M.wall) => rb(w, h, d, 0.12, m, 2);

// ================================================================== ölçü aletleri
/** Yerleştirilmiş (stand/lay) nesnenin yerel noktası → sahne koordinatı */
const wp = (g, p) => {
  g.updateMatrixWorld(true);
  return g.children[0].localToWorld(new THREE.Vector3(...p)).toArray();
};
/** Ölçü probu (uç +x) */
const probe = (m, k = 1) => sc(G(
  lx([[0, -7], [0.42, -6.9], [0.62, -6.2], [0.6, -3], [0.74, -0.6], [0.62, 0], [1.05, 0.15], [1.05, 0.45], [0.6, 0.6], [0.5, 2], [0.34, 2.6]], m, false), at(cx(0.3, 1.2, m, 32, 0.24), 3, 0, 0), lx([[0.13, 3.4], [0.12, 4.7], [0.03, 5.2]], M.chrome),
  range(5, (i) => at(tor(0.7 - Math.abs(i - 2) * 0.015, 0.06, M.ink), -1.2 - i * 0.42, 0, 0, 0, H)), at(cx(0.3, 1.4, M.soft, 24, 0.42), -7.5, 0, 0),
), k);
/** Kılıflı banana fiş: cihaz yüzünden +z'ye çıkar */
const jackPlug = (m) => G(at(cz(0.5, 1.5, m, 32), 0, 0, 0.75), at(cz(0.6, 0.4, m, 32), 0, 0, 1.5), at(sp(0.5, m), 0, 0, 1.7));
/** Timsah ağız (ağzı +x) */
const croc = (m) => G(
  strip([[-3.2, 0.42, 0.34], [-1.4, 0.55, 0.42], [0.4, 0.5, 0.34]], 1, m, 0.2), strip([[-3.2, -0.42, 0.34], [-1.4, -0.55, 0.42], [0.4, -0.5, 0.34]], 1, m, 0.2),
  xt([[0, 0.12], [2.2, 0.06], [2.5, 0.12], [2.4, 0.34], [0, 0.8]], 0.62, M.zinc, 0.05), xt([[0, -0.12], [2.2, -0.06], [2.5, -0.12], [2.4, -0.34], [0, -0.8]], 0.62, M.zinc, 0.05),
  range(8, (i) => at(bx(0.06, 0.22, 0.66, M.burn), 0.5 + i * 0.24, 0, 0)), at(cz(0.28, 1.1, M.steel, 24), -0.5, 0, 0), at(cx(0.3, 1.2, m, 24), -3.7, 0, 0),
);
const lcd = (x, w, h, bgc = '#b9cdb0') => {
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, bgc);
  g.addColorStop(1, '#cfe0c4');
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
};
const word = (x, s, X, Y, k, c = '#15201a', al = 'left', w = 700) => {
  x.fillStyle = c;
  x.font = `${w} ${k}px Arial, "DejaVu Sans"`;
  x.textAlign = al;
  x.textBaseline = 'alphabetic';
  x.fillText(s, X, Y);
};
const jack = (c) => G(at(cz(0.62, 0.2, c, 40), 0, 0, 0), at(cz(0.42, 0.22, M.ink, 40), 0, 0, 0.01), at(tor(0.24, 0.05, M.brass), 0, 0, 0.1));
const knob = (r, m = M.charcoal, ptr = '#fff', h = 0.9) => G(lzz([[r * 1.06, 0], [r * 1.06, h * 0.25], [r, h * 0.3], [r * 0.96, h * 0.55], [0, h * 0.55]], m), at(rb(r * 0.5, r * 1.9, h * 0.75, r * 0.16, m), 0, 0, h * 0.66), at(bx(r * 0.09, r * 0.6, 0.02, new THREE.MeshStandardMaterial({ color: ptr, roughness: 0.5 })), 0, r * 0.6, h * 1.04));
/** Kauçuk kılıflı el tipi ölçü aleti gövdesi */
const handheld = (w, h, d, out, face = M.charcoal) => G(rb(w, h, d, d * 0.36, out, 7), at(rb(w - 1.1, h - 1.2, d + 0.24, 0.5, face), 0, 0, 0), [-1, 1].map((s) => range(5, (i) => at(rb(0.3, 0.32, d * 0.6, 0.12, out), (s * w) / 2, -h * 0.12 - i * 0.62, 0))));
const arcText = (x, cx0, cy0, R, items, k) => items.forEach(([deg, s, c = '#f2f4f8', kk = 1]) => {
  const a = ((deg - 90) * PI) / 180;
  word(x, s, cx0 + Math.cos(a) * R, cy0 + Math.sin(a) * R + k * kk * 0.36, k * kk, c, 'center');
  x.fillStyle = 'rgba(255,255,255,.75)';
  x.beginPath();
  x.arc(cx0 + Math.cos(a) * R * 0.7, cy0 + Math.sin(a) * R * 0.7, k * 0.14, 0, 7);
  x.fill();
});
/** Cihaz fişinden (yerel nokta) masadaki proba/ağza giden kablo; via: masadaki ara noktalar */
const plugLead = (dev, from, to, via, m, t0 = [-8.1, 0, 0], t1 = [-10, 0, 0]) => {
  const a = wp(dev, from);
  to.updateMatrixWorld(true);
  const [u, v] = [t0, t1].map((q) => to.localToWorld(new THREE.Vector3(...q)).toArray());
  return tube([a, [a[0] + 0.1, a[1] * 0.45 + 0.1, a[2] + 1.1], ...via, v, u], 0.2, m, 180);
};
/** Uçtan proba/masaya kablo */
const lead = (pts, m, r = 0.2) => tube(pts, r, m, 160);

// ================================================================== kablolar
/** Daire içine n damar yerleşimi: [açı sırası z'ye göre] */
const spots = (n, R) => {
  if (n === 1) return [[0, 0]];
  const c = n >= 7;
  const k = c ? n - 1 : n;
  const a = range(k, (i) => [Math.sin((i / k) * 2 * PI + (n === 4 ? PI / 4 : n === 3 ? H : 0.32)) * R, Math.cos((i / k) * 2 * PI + (n === 4 ? PI / 4 : n === 3 ? H : 0.32)) * R]);
  if (c) a.push([0, 0]);
  return a.sort((p, q) => p[1] - q[1] || q[0] - p[0]);
};
/**
 * Soyulmuş uçlu kablo (ekseni x, ucu +x) + önünde kesit parçası.
 * k: { r, sheath, print, ink, cores: [malzeme…], ri damar yarıçapı, rc iletken, n tel, R damar halkası, layers: [[yarıçap, malzeme, x1], …], fan, L }
 */
function cable(k) {
  const L = k.L ?? 9;
  const r = k.r;
  const R = k.R ?? r * 0.5;
  const g = G(at(cx(r, L, k.sheath, 72), -L / 2, 0, 0), at(tor(r * 0.985, r * 0.02, k.sheath), 0, 0, 0, 0, H));
  if (k.print) g.add(at(wrapX(r, L * 0.86, r * 0.62, T(k.print, { c: k.ink ?? '#2a2e38', s: r * 0.46 }), 0.72), -L / 2, 0, 0));
  let x0 = 0;
  for (const [rl, m, x1, extra] of k.layers ?? []) {
    g.add(at(cx(rl, x1 - x0 + 0.6, m, 64), (x0 + x1) / 2 - 0.3, 0, 0));
    if (extra) g.add(extra(rl, x0, x1));
    x0 = x1;
  }
  const S = spots(k.cores.length, R);
  const nC = k.cores.length;
  const fl = k.fl ?? 6.4;
  k.cores.forEach((m, i) => {
    const [y, z] = S[i];
    const u = (i - (nC - 1) / 2) * (k.fan ?? k.ri * 3.1);
    g.add(core([[x0 - 0.5, y, z], [x0 + 0.9, y * 1.05, z * 1.1], [x0 + fl * 0.5, y * 0.6 - r * 0.12, u * 0.72], [x0 + fl * 0.82, y * 0.3 - r * 0.3, u], [x0 + fl, y * 0.3 - r * 0.3, u * 1.05]], k.ri, m, { bare: k.bare ?? 1.9, rc: k.rc, n: k.n ?? 1, flare: k.flare ?? 0.16 }));
  });
  return g;
}
/** Kesit parçası: ekseni z, kesik yüzü +z */
function cutPiece(k, l = 3.4) {
  const r = k.r;
  const R = k.R ?? r * 0.5;
  const g = G(at(cz(r, l, k.sheath, 72), 0, 0, -l / 2), at(cz(k.rIn ?? r * 0.88, 0.02, k.fillM ?? P(0xdcdcd6, 0.75), 64), 0, 0, 0.01));
  for (const [rl, m] of k.rings ?? []) g.add(at(cz(rl, 0.02, m, 64), 0, 0, 0.02 + (r - rl) * 0.01));
  const S = spots(k.cores.length, R);
  k.cores.forEach((m, i) => {
    const [y, z] = S[i];
    const face = k.faces?.[i] ?? m;
    g.add(at(cz(k.ri, 0.05, face, 40), -z, y, 0.035));
    if ((k.n ?? 1) === 1) g.add(at(cz(k.rc, 0.05, M.cuF, 32), -z, y, 0.06));
    else for (let j = 0; j < k.n; j++) {
      const q = k.rc * Math.sqrt((j + 0.4) / k.n) * 0.95;
      g.add(at(cz((k.rc / Math.sqrt(k.n)) * 0.95, 0.05, M.cuF, 14), -z + Math.cos(j * 2.4) * q, y + Math.sin(j * 2.4) * q, 0.06));
    }
  });
  return g;
}
/** Boyuna şeritli yeşil-sarı kesit yüzü */
const ygFace = P(0xffffff, 0.5, 0, { map: tex(64, 64, (x) => {
  x.fillStyle = '#2f9240';
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = '#f3c71d';
  x.beginPath();
  x.moveTo(32, 32);
  x.arc(32, 32, 46, -0.7, 0.7);
  x.moveTo(32, 32);
  x.arc(32, 32, 46, PI - 0.7, PI + 0.7);
  x.fill();
}) });
const cableShot = (k, o = {}) => {
  k.faces ??= k.cores.map((m) => (m === M.pen ? ygFace : m));
  const c = at(cable(k), 0, k.r, 0, 0, o.ry ?? 0.12);
  const p = at(cutPiece(k, o.l ?? 2.6), o.px ?? 1.2, k.r, o.pz ?? k.r * 2 + 3.2, 0, 0.12);
  return { o: G(c, p, o.more), dir: o.dir ?? [0.05, 0.62, 1], fill: 0.95 };
};
/** Örgü (koaksiyel, zırh) dokusu */
const braid = (a, b, rx, ry) => P(0xffffff, 0.35, 0.75, { map: tex(64, 64, (x) => {
  x.fillStyle = b;
  x.fillRect(0, 0, 64, 64);
  x.lineWidth = 6;
  for (let i = -64; i < 128; i += 16) {
    x.strokeStyle = a;
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i + 64, 64);
    x.stroke();
    x.strokeStyle = '#f4f6f8';
    x.beginPath();
    x.moveTo(i + 64, 0);
    x.lineTo(i, 64);
    x.stroke();
  }
}, rx, ry) });
/** Kıvrımlı (spiral) boru */
const flexPipe = (pts, r, m, waves = 60) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  const n = waves * 10;
  const g = new THREE.TubeGeometry(c, n, r, 28);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const o = c.getPointAt(i / n);
    const k = 1 + 0.085 * Math.tanh(2.2 * Math.sin((i / 10) * 2 * PI));
    for (let j = 0; j <= 28; j++) {
      const q = i * 29 + j;
      v.fromBufferAttribute(p, q).sub(o).multiplyScalar(k).add(o);
      p.setXYZ(q, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, m);
  return o;
};
/** SC fiber konektörü (ucu +x) */
const scPlug = (m, boot = m) => G(at(rb(2.5, 0.9, 0.74, 0.1, m), 0.4, 0, 0), at(rb(1.7, 0.72, 0.9, 0.08, m), 0.2, 0, 0), at(bx(0.5, 0.18, 0.1, M.ink), 0.4, 0.42, 0.36), at(cx(0.125, 0.9, P(0xf6f6f2, 0.2, 0, { clearcoat: 1 }), 32), 1.9, 0, 0), at(rb(0.35, 0.6, 0.55, 0.05, C.white), 1.6, 0, 0), at(cx(0.34, 0.7, M.lgrey, 32), -1.05, 0, 0), at(cx(0.32, 2, boot, 32, 0.19), -2.3, 0, 0), range(5, (i) => at(tor(0.3 - i * 0.022, 0.05, boot), -1.6 - i * 0.36, 0, 0, 0, H)));

// ================================================================== bağlantı ve koruma
/** DIN ray (x boyunca) */
const rail = (L) => G(at(bx(L, 2.5, 0.1, M.zinc), 0, 0, -7.25), [-1, 1].map((k) => [at(bx(L, 0.55, 0.1, M.zinc), 0, k * 1.5, -6.52), at(bx(L, 0.1, 0.8, M.zinc), 0, k * 1.25, -6.9)]), at(pr(L, 0.7, (x, w, h) => {
  x.fillStyle = '#1b1f28';
  for (let i = 0; i * 2.5 < w; i++) {
    rr(x, 0.5 + i * 2.5, 0.05, 1.5, h - 0.1, 0.3);
    x.fill();
  }
}), 0, 0, -7.19));
/** DIN ray cihazının basamaklı gövdesi: ön yüz z=0, omuz z=-2.2, arka z=-6.6 */
const dinBody = (w, m = M.din, { nose = 2.3, h = 4.2, sh = 2.2 } = {}) => {
  const o = xt([[-6.6, -h], [-sh, -h], [-sh, -nose], [0, -nose + 0.08], [0, nose - 0.08], [-sh, nose], [-sh, h], [-6.6, h], [-6.6, 1.85], [-6, 1.85], [-6, -1.85], [-6.6, -1.85]], w - 0.03, m, 0.09);
  o.rotation.y = -H;
  return o;
};
/** Omuzdaki klemens vidaları + üst/alt kablo girişi */
const terms = (xs, { y = 3.28, z = -2.2, r = 0.38, up = 1, dn = 1, h = 4.2 } = {}) => xs.map((x) => [up, -dn].filter(Boolean).map((k) => [at(thole(r), x, k * y, z), at(rb(0.95, 0.06, 1.1, 0.03, M.ink), x, k * (h - 0.01), z - 1.3), at(bx(0.8, 0.05, 0.5, M.zinc), x, k * (h + 0.005), z - 1.52)]));
/** Açma kolu (yukarı: açık/ON) */
const toggle = (w, m = M.black, y = 0.1, on = true) => G(at(rb(w + 0.22, 1.75, 0.1, 0.05, M.ink), 0, y, 0.01), at(rb(w, 0.62, 1.5, 0.16, m), 0, y + (on ? 0.32 : -0.32), 0.45, on ? -0.5 : 0.5), at(rb(w, 0.95, 0.5, 0.14, m), 0, y + (on ? 0.1 : -0.1), 0.16, on ? -0.35 : 0.35));
const TX = '#1d2433';
/** Otomatik sigorta kutbu ön yazıları */
const mcbFace = (t, sub = '230/400 V~') => at(pr(1.62, 4.3, (x, w, h) => {
  word(x, t, w / 2, 0.78, 0.68, TX, 'center', 800);
  word(x, sub, w / 2, 1.08, 0.235, TX, 'center', 600);
  x.strokeStyle = TX;
  x.lineWidth = 0.035;
  x.strokeRect(0.3, 3.35, 0.66, 0.3);
  word(x, '6000', 0.63, 3.59, 0.24, TX, 'center');
  x.strokeRect(1.02, 3.35, 0.3, 0.3);
  word(x, '3', 1.17, 3.59, 0.24, TX, 'center');
  // termik-manyetik sembol
  x.beginPath();
  x.moveTo(0.35, 4.0);
  x.lineTo(0.62, 4.0);
  x.lineTo(0.86, 3.84);
  x.moveTo(0.86, 4.0);
  x.lineTo(1.02, 4.0);
  x.moveTo(1.02, 4.0);
  x.lineTo(1.02, 3.86);
  x.lineTo(1.14, 3.86);
  x.lineTo(1.14, 4.0);
  x.lineTo(1.32, 4.0);
  x.stroke();
}), 0, 0, 0.012);
const mcb = (n, t, { lever = M.black, print = true } = {}) => {
  const g = G();
  const xs = range(n, (i) => (i - (n - 1) / 2) * 1.77);
  xs.forEach((x, i) => g.add(at(G(dinBody(1.77), toggle(1.05, lever), print ? mcbFace(t) : null, at(rb(0.62, 0.22, 0.06, 0.03, M.red), 0, -0.98, 0.02)), x, 0, 0)));
  if (n > 1) g.add(at(rb((n - 1) * 1.77 + 1.05, 0.5, 0.62, 0.16, lever), 0, 0.78, 0.98, -0.5));
  g.add(G(terms(xs)));
  return g;
};
/** Kaçak akım rölesi: n kutup, 2 veya 4 modül */
const rcd = (n, lines, lever = M.blu) => {
  const w = n * 1.77;
  const xs = range(n, (i) => (i - (n - 1) / 2) * 1.77);
  const lx0 = n === 2 ? -0.62 : -1.9;
  const g = G(dinBody(w), G(terms(xs)), at(toggle(n === 2 ? 1.25 : 1.6, lever, 0.35), lx0, 0, 0), at(rb(0.98, 0.98, 0.14, 0.05, M.ink), n === 2 ? 0.95 : 0.3, 0.45, 0.02), at(rb(0.8, 0.8, 0.5, 0.14, M.yel), n === 2 ? 0.95 : 0.3, 0.45, 0.16), label('T', 0.6, 0.6, n === 2 ? 0.95 : 0.3, 0.45, 0.42, { c: '#1a1a1a', w: 800 }));
  g.add(at(pr(w - 0.2, 4.4, (x, W, h) => lines.forEach(([s, X, Y, k, al = 'left']) => word(x, s, X * W, Y, k, TX, al))), 0, 0, 0.014));
  return g;
};
/** AC/A tipi kaçak akım işareti */
const waveMark = () => pr(1.1, 0.7, (x, w, h) => {
  x.strokeStyle = TX;
  x.lineWidth = 0.045;
  x.strokeRect(0.05, 0.05, w - 0.1, h - 0.1);
  x.beginPath();
  for (let i = 0; i <= 30; i++) x.lineTo(0.15 + (i / 30) * 0.8, 0.24 - Math.sin((i / 30) * 2 * PI) * 0.13);
  x.moveTo(0.2, 0.58);
  x.arc(0.36, 0.58, 0.14, PI, 0);
  x.moveTo(0.6, 0.58);
  x.arc(0.76, 0.58, 0.14, PI, 0);
  x.stroke();
});
const dinShot = (o, L, k = {}) => ({ o: G(L ? rail(L) : null, o), dir: k.dir ?? [0.62, 0.3, 1], fill: k.fill ?? 0.95 });
/** Seramik */
const CER = P(0xf1eee4, 0.34, 0, { clearcoat: 0.55, clearcoatRoughness: 0.25 });

// ================================================================== anahtar ve priz
const WH = P(0xf4f4f1, 0.32, 0, { clearcoat: 0.4, clearcoatRoughness: 0.3 });
const WH2 = P(0xe6e7e6, 0.42, 0, { clearcoat: 0.2 });
/** Çerçeve: n gözlü (yatay), göz 5.6 */
const frame = (n = 1) => {
  const w = 8.2 + (n - 1) * 7.1;
  const s = rrect(w, 8.2, 0.7);
  for (let i = 0; i < n; i++) {
    const h = new THREE.Path();
    const x = (i - (n - 1) / 2) * 7.1;
    const k = 2.82;
    h.moveTo(x - k, -k);
    h.lineTo(x - k, k);
    h.lineTo(x + k, k);
    h.lineTo(x + k, -k);
    s.holes.push(h);
  }
  // iç kenarın arkasını kapatan halka (aralıktan arka plan görünmesin)
  const ring = (x) => {
    const r = rrect(6, 6, 0.1);
    const h = new THREE.Path();
    h.moveTo(-2.5, -2.5);
    h.lineTo(-2.5, 2.5);
    h.lineTo(2.5, 2.5);
    h.lineTo(2.5, -2.5);
    r.holes.push(h);
    return at(xt(r, 0.08, WH2, 0), x, 0, 0.12);
  };
  return G(at(xt(s, 0.95, WH, 0.16), 0, 0, 0.47), range(n, (i) => ring((i - (n - 1) / 2) * 7.1)));
};
/** Tuş takımı: 1 ya da 2 tuş */
const rocker = (n) => {
  if (n === 1) return at(rb(5.5, 5.5, 1.0, 0.28, WH), 0, 0, 0.62, -0.06);
  return G([-1, 1].map((k) => at(rb(2.7, 5.5, 1.0, 0.24, WH), k * 1.39, 0, 0.62, k * 0.05 - 0.03)));
};
/** Schuko priz göbeği (ön yüz z≈0.9) */
const schuko = () => {
  const s = rrect(5.5, 5.5, 0.35);
  const h = new THREE.Path();
  h.absarc(0, 0, 2.2, 0, PI * 2, true);
  s.holes.push(h);
  const g = G(at(xt(s, 0.8, WH, 0.1, 48), 0, 0, 0.6), at(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.16, 1.7, 64, 1, true).rotateX(H), P(0xdddedb, 0.5, 0, { side: THREE.BackSide })), 0, 0, 0.12), at(cz(2.2, 0.2, P(0xd9dad8, 0.5)), 0, 0, -0.75), at(rb(4.3, 1.0, 1.2, 0.2, P(0xe3e4e1, 0.5)), 0, 0, -0.75 + 0.02));
  for (const x of [-0.95, 0.95]) g.add(at(cz(0.3, 0.05, M.ink, 32), x, 0, -0.12), at(tor(0.32, 0.04, P(0xc7c9c8, 0.5)), x, 0, -0.11));
  for (const y of [-1, 1]) g.add(at(rb(0.75, 0.16, 1.4, 0.06, M.steel), 0, y * 1.98, 0.02), at(rb(0.75, 0.3, 0.3, 0.1, M.steel), 0, y * 1.86, 0.55));
  g.add(at(screw(0.28), 0, 0, -0.12));
  return g;
};
/** Anahtar mekanizmasının arka yüzü (arka yüz +z): uçlar [[x, y, yazı, tel malzemesi], …] */
const mech = (ts, draw) => {
  const st = holed(rrect(7.1, 7.1, 0.5));
  const g = G(at(xt(st, 0.14, M.zinc, 0.03), 0, 0, 0), [[-3, 0], [3, 0], [0, 3], [0, -3]].map(([x, y]) => at(rb(x ? 0.45 : 1.3, x ? 1.3 : 0.45, 0.03, 0.01, M.ink), x, y, 0.09)));
  g.add(at(rb(4.9, 4.9, 2.3, 0.35, P(0xe9eaea, 0.5)), 0, 0, 1.2), at(rb(4.4, 1.1, 0.5, 0.15, P(0xd4d7da, 0.5)), 0, 0, 2.3));
  // tutma tırnakları
  for (const k of [-1, 1]) g.add(at(rb(0.5, 1.6, 1.9, 0.08, M.zinc), k * 2.75, 0, 1.0), at(screw(0.3), k * 2.95, 1.4, 0.1));
  for (const [x, y, t, m] of ts) {
    g.add(at(rb(1.15, 1.15, 0.16, 0.08, P(0xcfd3d7, 0.5)), x, y, 2.36), at(cz(0.34, 0.03, M.ink, 32), x, y, 2.46), label(t, 0.8, 0.62, x + (x > 0 ? -1.0 : 1.0), y, 2.38, { c: '#c0392b', w: 800 }));
    if (m) g.add(tel([[x, y, 2.3], [x, y, 3.4], ...(y > 0 ? [[x * 1.25, y - 0.6, 4.6], [x * 1.7, y - 3, 5.0], [x * 1.9, y - 7.6, 4.4]] : [[x * 0.75, y - 0.5, 4.5], [x * 0.25, y - 2.4, 5.0], [0, y - 4.4, 4.6]])], 0.3, m));
  }
  if (draw) g.add(at(pr(4.2, 1.0, draw), 0, 0, 2.57));
  return g;
};
const sym = (f) => (x, w, h) => {
  x.strokeStyle = x.fillStyle = '#2a3042';
  x.lineWidth = 0.075;
  const L = (...p) => {
    x.beginPath();
    p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.stroke();
  };
  const o = (a, b) => {
    x.beginPath();
    x.arc(a, b, 0.09, 0, 7);
    x.fill();
  };
  f(L, o, w, h);
};
/** 1 modüllük DIN cihazı: üst/alt uç yazıları */
const din1 = (top, bot, w = 1.77) => {
  const n = top.length;
  const m = bot.length;
  const pos = (k, i) => (i - (k - 1) / 2) * (w / Math.max(k, 1)) * (k > 1 ? 1 : 0);
  const r = (k) => Math.min(0.38, (w / k) * 0.36);
  return G(dinBody(w), top.map((t, i) => [at(thole(r(n)), pos(n, i), 3.35, -2.2), label(t, Math.min(0.8, w / n), 0.34, pos(n, i), 2.68, -2.18)]), bot.map((t, i) => [at(thole(r(m)), pos(m, i), -3.35, -2.2), label(t, Math.min(0.8, w / m), 0.34, pos(m, i), -2.68, -2.18)]), at(rb(w * 0.7, 0.06, 1.0, 0.03, M.ink), 0, 4.19, -3.4));
};
/** Skalalı ayar düğmesi */
const dial = (R, nums, k = 0.3) => G(at(pr(R * 3.6, R * 3.6, (x, w) => {
  const n = nums.length;
  nums.forEach((t, i) => {
    const a = ((-140 + (280 * i) / (n - 1) - 90) * PI) / 180;
    word(x, String(t), w / 2 + Math.cos(a) * R * 1.5, w / 2 + Math.sin(a) * R * 1.5 + k * 0.36, k, TX, 'center');
  });
}), 0, 0, 0.014), at(cz(R * 0.92, 0.1, M.charcoal, 40), 0, 0, 0.06), at(bx(R * 1.5, R * 0.26, 0.05, M.lgrey), 0, 0, 0.1, 0, 0, 0.9), at(bx(R * 0.5, R * 0.26, 0.06, M.org), R * 0.32, R * 0.4, 0.105, 0, 0, 0.9));

// ================================================================== topraklama ve aydınlatma
const SOIL = P(0x7a5638, 0.96, 0, { bumpMap: noise(40, 215, 5), bumpScale: 2.4, map: noise(170, 255, 4) });
const CONC = P(0xb9b9b4, 0.94, 0, { bumpMap: noise(80, 175, 5), bumpScale: 1.2, map: noise(205, 255, 6) });
const GALV = P(0xc3c9d0, 0.4, 0.92, { roughnessMap: noise(120, 255, 0.35, 0.35, 48) });
const GRASS = P(0x4f8f45, 0.95, 0, { bumpMap: noise(20, 235, 7), bumpScale: 3, map: noise(150, 255, 5) });
/** Çıplak örgülü bakır iletken */
const strand = (pts, r, m = M.cu, tw = 14) => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = G(tube(pts, r * 0.7, m, 120));
  const F = c.computeFrenetFrames(160, false);
  for (let k = 0; k < 8; k++) g.add(tube(range(81, (i) => {
    const q = c.getPointAt(i / 80);
    const a = (k / 8) * 2 * PI + (i / 80) * tw;
    q.addScaledVector(F.normals[i * 2], Math.cos(a) * r * 0.72).addScaledVector(F.binormals[i * 2], Math.sin(a) * r * 0.72);
    return q.toArray();
  }), r * 0.31, m, 200));
  return g;
};
const bolt = (r, m = GALV, nut = true) => G(at(cz(r, r * 0.9, m, 6), 0, 0, r * 0.45), at(cz(r * 0.62, r * 1.7, m, 24), 0, 0, r * 0.9), nut ? at(cz(r * 1.35, r * 0.2, m, 40), 0, 0, r * 0.08) : null);
const earthSign = (c = '#fff') => (x, w, h) => {
  x.strokeStyle = c;
  x.lineWidth = w * 0.085;
  x.beginPath();
  x.moveTo(w / 2, h * 0.1);
  x.lineTo(w / 2, h * 0.5);
  [[0.38, 0.5], [0.24, 0.67], [0.1, 0.84]].forEach(([k, y]) => {
    x.moveTo(w * (0.5 - k), h * y);
    x.lineTo(w * (0.5 + k), h * y);
  });
  x.stroke();
};
/** Bobin gibi sarılı yassı şerit (ekseni y): dış uç teğet doğrultuda uzar */
const flatCoil = (r0, r1, n, th, hgt, m, tail = 6) => {
  const k = n * 60;
  const O = [];
  const I = [];
  for (let i = 0; i <= k; i++) {
    const a = (i / k) * n * 2 * PI;
    const r = r0 + ((r1 - r0) * i) / k;
    O.push(V2(Math.cos(a) * r, Math.sin(a) * r));
    I.unshift(V2(Math.cos(a) * (r - th), Math.sin(a) * (r - th)));
  }
  const a = n * 2 * PI;
  const t = V2(-Math.sin(a), Math.cos(a)).multiplyScalar(tail);
  const s = new THREE.Shape([...O, O.at(-1).clone().add(t), I[0].clone().add(t), ...I]);
  const o = xt(s, hgt, m, 0.02);
  o.rotation.x = -H;
  return o;
};
const GLOW = (c, k = 1.25) => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: k, roughness: 0.5 });

export const MATERIALS = {
  'faz-kalemi': () => {
    // klasik neonlu kalem: saydam sap, içinde yay + neon lamba, yalıtılmış uç
    const a = G(
      at(cx(0.42, 6.2, glass(0xffb347, 0.42), 40), -3.4, 0, 0), at(cx(0.62, 0.5, P(0xf0a030, 0.3, 0, { transparent: true, opacity: 0.85 }), 6), -0.3, 0, 0),
      at(cx(0.46, 0.9, M.chrome), -6.8, 0, 0), at(sp(0.3, M.chrome), -7.2, 0, 0),
      at(cx(0.2, 1.5, lit(0xff5a1c, 2.4)), -2.2, 0, 0), at(cx(0.26, 1.7, glass(0xffe0c0, 0.3)), -2.2, 0, 0), at(cx(0.17, 1.6, P(0x7a4a2c, 0.5)), -3.9, 0, 0),
      at(cx(0.19, 4.4, M.red, 32), 2.1, 0, 0), at(cx(0.14, 1.4, M.steel, 24), 4.8, 0, 0), at(xt([[0, -0.16], [0.5, -0.24], [0.95, -0.24], [0.95, 0.24], [0.5, 0.24], [0, 0.16]], 0.1, M.steel, 0.02), 5.3, 0, 0),
    );
    const sp2 = range(150, (i) => [-6.4 + (i / 149) * 1.6, Math.cos(i * 0.42) * 0.22, Math.sin(i * 0.42) * 0.22]);
    a.add(tube(sp2, 0.035, M.steel, 400), at(strip([[-7, 0, 0.16], [-5.2, 0, 0.16], [-3.4, 0, 0.2]], 0.07, M.chrome, 0.02), 0, 0, 0.55), at(bx(0.1, 0.32, 0.5, M.chrome), -6.95, 0, 0.35), at(puff(2.2, '#ff8a3c', 0.5), -2.2, 0, 0.9));
    // temassız kalem: ucu ışıklı
    const b = G(
      lx([[0, -7.4], [0.7, -7.3], [0.86, -6.9], [0.9, 0], [0.86, 2.2], [0.66, 3.1]], M.charcoal, false), at(cx(0.915, 1.2, M.yel), -1.2, 0, 0), at(cx(0.915, 0.5, M.yel), 2, 0, 0),
      lx([[0.62, 3], [0.6, 3.4], [0.42, 4.8], [0.24, 5.5], [0, 5.62]], lit(0xff3420, 0.95, 0xff6a58), true),
      at(rb(1.3, 0.72, 0.3, 0.14, M.yel), 0.5, 0, 0.86), at(strip([[-7.1, 0, 0.26], [-5, 0, 0.26], [-3, 0, 0.3]], 0.12, M.steel, 0.03), 0, 0, 1.12), at(bx(0.16, 0.5, 0.5, M.steel), -7.15, 0, 0.85),
    );
    return { o: G(lay(sc(a, 1.12), 0.34, 0, -2.3), lay(b, 0.34, 1.2, 2.2)), dir: [0.05, 1, 0.75] };
  },
  tornavida: () => ({ o: G(lay(vdeDriver('flat'), 0.42, 0, -2.4), lay(vdeDriver('ph'), 0.42, 0.6, 2.4)), dir: [0.05, 1, 0.75] }),
  'kombine-pense': () => ({ o: lay(combiPliers(), 0.32), dir: [0.05, 1, 0.75], fill: 0.9 }),
  'yan-keski': () => {
    const w = G(core([[-3.4, 0, 0], [-1.6, 0.3, 0], [0, 0, 0]], 0.2, M.cblue, { bare: 0.02, rc: 0.1 }));
    const w2 = G(tube([[0.35, 0, 0], [1.8, -0.2, 0.3], [4, 0.2, 0]], 0.2, M.cblue), at(cx(0.1, 0.1, M.cu), 0.32, 0, 0));
    return { o: G(lay(sideCutters(), 0.32), at(w, 1.9, 0.22, 2.6, 0, 0.5), at(w2, 2.4, 0.22, 2.4, 0, 0.12)), dir: [0.05, 1, 0.75], fill: 0.9 };
  },
  kargaburun: () => {
    // ucunda halka yapılmış tel
    const ring = range(26, (i) => [Math.cos(0.5 + (i / 25) * 5.3) * 0.42, Math.sin(0.5 + (i / 25) * 5.3) * 0.42, 0]);
    const g = longNose();
    const w = G(tube(ring, 0.09, M.cu, 90), tube([[0.36, -0.36, 0], [0.7, -0.55, 0], [1.5, -0.6, 0]], 0.09, M.cu), tube([[1.4, -0.6, 0], [2.6, -0.7, 0], [4.2, 0, 0]], 0.17, M.brown));
    g.add(at(w, 7.95, 0, 0, 0, 0, 0.1));
    return { o: lay(g, 0.3), dir: [0.05, 1, 0.75], fill: 0.9 };
  },
  'kablo-soyucu': () => {
    const g = G(
      strip([[3.4, 2.1, 0.9], [1.2, 2.0, 1.35], [-1.6, 1.5, 1.1], [-5, 1.35, 0.82], [-9, 1.3, 0.8], [-12, 1.0, 0.72]], 2, M.blu, 0.5),
      strip([[-2.4, 1.5, 0.35], [-5, 1.38, 0.46], [-9, 1.3, 0.46], [-11.4, 1.05, 0.36]], 2.2, M.soft, 0.22),
      strip([[2.6, -0.1, 0.8], [0.4, -0.7, 0.85], [-3, -2.1, 0.72], [-7.4, -3.5, 0.78], [-11, -4.0, 0.68]], 1.7, M.org, 0.45),
      strip([[-3.4, -2.25, 0.3], [-7.4, -3.52, 0.46], [-10.4, -3.98, 0.34]], 1.9, M.soft, 0.22),
      at(cz(0.75, 2.2, M.steel), 1.1, 0.55, 0), at(screw(0.42, 'ph'), 1.1, 0.55, 1.1),
      // çeneler
      xt([[2.6, 2.7], [5.9, 2.5], [6.5, 2.1], [6.5, 1.16], [2.6, 1.16]], 2.1, M.charcoal, 0.16), xt([[2.6, 0.84], [6.5, 0.84], [6.5, -0.1], [5.6, -0.7], [2.6, -0.8]], 2.1, M.charcoal, 0.16),
      at(bx(0.5, 1.5, 1.7, M.chrome), 6.4, 1.95 - 0.02, 0), at(bx(0.5, 0.95, 1.7, M.chrome), 6.4, 0.38, 0), at(bx(0.18, 1.4, 1.75, M.steel), 5.3, 1.86, 0.2), at(bx(0.18, 0.9, 1.75, M.steel), 5.3, 0.36, 0.2),
      at(rb(1.5, 0.5, 0.5, 0.12, M.red), 3.9, 1.7, 1.12), range(5, (i) => at(bx(0.05, 0.26, 0.02, M.ink), 3.3 + i * 0.3, 2.3, 1.06)),
      at(cy(0.42, 0.42, 0.5, M.brass, 24), 1.4, 3.42, 0), at(cy(0.2, 0.2, 0.5, M.steel, 24), 1.4, 3.1, 0),
      core([[13, 0.9, 0], [10, 1.05, 0], [7, 1.0, 0]], 0.22, M.brown, { bare: 3, rc: 0.12, n: 12, flare: 0 }),
      at(cx(0.22, 1.2, M.brown), 4.6, 1, 0),
    );
    const w = core([[5, 0, 0], [2.4, 0.3, 0], [0, 0, 0]], 0.22, M.cblue, { bare: 1.6, rc: 0.12, n: 12, flare: 0.3 });
    const w3 = core([[5, 0, 0], [2.4, -0.3, 0], [0, 0, 0]], 0.22, M.pen, { bare: 1.6, rc: 0.12, n: 12, flare: 0.3 });
    return { o: G(lay(g, 0.22), lay(w, 0.1, 6.6, 3.4), lay(w3, 0.3, 6.4, 5)), dir: [0.05, 1, 0.75], fill: 0.92 };
  },
  'yuksuk-pensesi': () => {
    const g = crimpHandles(M.red, M.soft);
    g.add(xt(soft([[-0.6, 1.5], [1.2, 2.0], [3.2, 2.25], [5, 1.5], [5.6, 0], [5, -1.5], [3.2, -2.25], [1.2, -2.0], [-0.6, -1.5]]), 1.3, M.burn, 0.14), at(cz(1.55, 1.5, M.steel), 3.35, 0, 0), at(tor(1.55, 0.09, M.chrome), 3.35, 0, 0.75), at(cz(1.2, 1.52, M.forged), 3.35, 0, 0));
    for (let i = 0; i < 4; i++) {
      const q = at(xt([[0.34, 0.3], [0.34, -0.34], [1.12, -0.34], [1.12, 0.3]], 0.3, M.chrome, 0.05), 0, 0, 0.68);
      const w = G(q);
      w.rotation.z = (i * PI) / 2 + 0.785;
      g.add(at(w, 3.35, 0, 0, 0, 0, (i * PI) / 2 + 0.785));
    }
    g.add(at(bx(0.62, 0.62, 0.02, M.ink), 3.35, 0, 0.775, 0, 0, 0.785), at(screw(0.36, 'hex', M.steel), 0.6, 0.95, 0.72), at(screw(0.36, 'hex', M.steel), 0.6, -0.95, 0.72), at(cz(0.5, 1.7, M.brass, 24), -0.35, 0, 0), at(cz(0.18, 1.74, M.ink, 24), -0.35, 0, 0));
    const k = (m, i, w) => at(sc(G(ferrule(m, 0.17, 1.2), w ? tube([[0.4, 0, 0], [2.4, 0.2, 0], [4.6, -0.2, 0]], 0.25, w) : null), 1.25), 0, 0, 0);
    return { o: G(lay(g, 0.3), lay(k(M.red, 0, M.red), 0.35, 4.4, 1.4), lay(k(M.black, 0, M.black), 0.35, 4.2, 3.4), lay(k(M.blu), 0.9, 2.2, 5), lay(k(M.org), 0.1, -1.4, 5.8)), dir: [0.05, 1, 0.75], fill: 0.92 };
  },
  'pabuc-pensesi': () => {
    const head = new THREE.Shape();
    head.absarc(7.4, 0, 2.7, -H, H);
    head.lineTo(2.4, 2.4);
    head.lineTo(2.4, -2.4);
    const hole = new THREE.Path();
    hole.absarc(7, 0, 1.6, -H, H);
    hole.lineTo(3.4, 1.6);
    hole.lineTo(3.4, -1.6);
    head.holes.push(hole);
    const hex = (s) => xt([[0, 1.45], [1.15, 1.45], [1.15, 0.78], [0.62, 0.42], [0.62, -0.42], [1.15, -0.78], [1.15, -1.45], [0, -1.45]].map(([x, y]) => [x * s, y]), 1.7, M.chrome, 0.06);
    const g = G(
      xt(head, 2, M.yel, 0.22), at(hex(1), 4.5, 0, 0), at(hex(-1), 7.4 + 0.75, 0, 0), at(cx(1.05, 1.4, M.steel), 3.9, 0, 0),
      lx([[0, -5.6], [1.7, -5.5], [1.9, -5.1], [1.9, 1.7], [2.2, 1.9], [2.2, 2.5], [0, 2.5]], M.charcoal), at(cx(1.93, 0.9, M.yel), -0.6, 0, 0), at(cx(1.93, 0.22, M.steel), -4.4, 0, 0),
      strip([[-5, 0.7, 0.6], [-9, 1.1, 0.5], [-13, 1.5, 0.5]], 1.1, M.steel, 0.3), strip([[-10, 1.2, 0.85], [-13, 1.5, 0.98], [-17, 1.9, 0.95], [-20.5, 2.2, 0.85]], 1.9, M.red, 0.6),
      at(rb(2.6, 1.7, 2.6, 0.4, M.charcoal), -4, -1.9, 0), at(cz(0.45, 3, M.steel), -4.2, -2.2, 0), at(screw(0.4, 'hex', M.steel), -4.2, -2.2, 1.5),
      strip([[-4.2, -2.2, 0.55], [-8, -3.6, 0.5], [-13, -5.2, 0.5]], 1, M.steel, 0.3), strip([[-10, -4.25, 0.85], [-13, -5.2, 0.98], [-17, -6.3, 0.95], [-20, -7, 0.85]], 1.9, M.red, 0.6),
      at(cy(0.6, 0.6, 0.9, M.brass, 20), -2.2, -2.3, 0),
    );
    const l = G(sc(lug(0.62, 0.5, M.tin, true), 1.5), at(cx(1.25, 7, M.black), 8.4, 0, 0.58), at(cx(0.85, 0.7, M.cu), 5, 0, 0.58));
    return { o: G(lay(g, 0.26), lay(l, 0.26, 0.6, 8.4), lay(sc(lug(0.62, 0.5), 1.5), 0.9, -6.4, 9.6)), dir: [0.05, 1, 0.75], fill: 0.93 };
  },
  'rj45-pensesi': () => {
    const g = crimpHandles(M.blu, M.soft);
    const up = xt([[-0.8, 0.06], [-0.8, 1.7], [0.6, 2.3], [5.6, 2.5], [6.1, 2.1], [6.1, 0.06], [4.75, 0.06], [4.75, 0.85], [4.3, 0.85], [4.3, 1.2], [3.5, 1.2], [3.5, 0.85], [3.05, 0.85], [3.05, 0.06]], 1.2, M.burn, 0.05);
    const dn = xt([[-0.8, -0.06], [-0.8, -1.7], [0.6, -2.4], [5.4, -2.6], [6.1, -2.1], [6.1, -0.06]], 1.2, M.burn, 0.05);
    g.add(up, dn, at(bx(1.9, 1.3, 0.6, M.ink), 3.9, 0.55, -0.2), at(xt([[3.1, -0.05], [4.7, -0.05], [4.7, -0.75], [3.1, -0.75]], 0.2, M.chrome, 0.03), 0, 0, 0.56));
    for (let i = 0; i < 8; i++) g.add(at(bx(0.09, 0.34, 0.4, M.brass), 3.27 + i * 0.18, 0.1, 0.4));
    g.add(at(xt([[0.7, 0.02], [2.5, 0.02], [2.5, 1.2], [0.7, 1.2]], 0.12, M.chrome, 0.03), 0, 0, 0.62), at(screw(0.2), 1.15, 0.85, 0.69), at(screw(0.2), 2.05, 0.85, 0.69), at(bx(1.7, 0.1, 0.02, M.ink), 1.6, 0, 0.7), at(screw(0.4, 'hex', M.steel), -0.1, 0, 0.62), at(screw(0.26, 'hex', M.steel), 5.4, 1.7, 0.6), at(screw(0.26, 'hex', M.steel), 5.4, -1.7, 0.6), label('8P', 0.9, 0.55, 3.9, 1.85, 0.615, { c: '#fff' }));
    const k = (L) => {
      const o = sc(plugRJ45(M.lgrey, L), 1.5);
      o.rotation.x = 0;
      return o;
    };
    const p1 = at(k(5), 3.6, 0.5, 5.4, 0, 0.3);
    const p2 = at(k(0.3), 0.4, 0.5, 6, 0, 1);
    return { o: G(lay(g, 0.3), p1, p2), dir: [0.05, 1, 0.75], fill: 0.92 };
  },
  'tork-tornavida': () => {
    const g = G(
      lx([[0, -11], [1.2, -10.9], [1.6, -10.3], [1.68, -8.6], [1.5, -6.8], [1.7, -5], [1.75, -4.2], [1.45, -3.6]], M.soft, true), at(cx(1.72, 0.5, M.red), -9.3, 0, 0),
      lx([[1.4, -3.8], [1.5, -3.6], [1.5, 0.2], [1.3, 0.5], [0, 0.5]], M.red), at(cx(1.62, 0.9, M.charcoal, 24), -3.3, 0, 0), at(cx(0.9, 1.4, M.steel), 1.1, 0, 0), at(cx(1.0, 0.4, M.charcoal, 40), 1.5, 0, 0), at(cx(0.42, 1.2, M.chrome, 6), 2.2, 0, 0),
      at(cx(0.34, 6.4, M.red, 32), 5.6, 0, 0), at(cx(0.26, 1.2, M.steel, 32), 9.2, 0, 0), at(cx(0.26, 0.6, M.burn, 32, 0.1), 10, 0, 0),
      at(wrapX(1.5, 3.1, 1.5, (x, w, h) => {
        x.fillStyle = '#f4f4f0';
        rr(x, 0, 0, w, h, 0.16);
        x.fill();
        x.fillStyle = '#141821';
        x.textAlign = 'center';
        x.font = '700 0.5px Arial';
        for (let i = 0; i < 5; i++) {
          x.fillText(String(i + 1), 0.3 + i * 0.43, 0.62);
          x.fillRect(0.28 + i * 0.43, 0.76, 0.05, 0.3);
          if (i < 4) x.fillRect(0.5 + i * 0.43, 0.86, 0.035, 0.2);
        }
        x.font = '700 0.36px Arial';
        x.fillText('N·m', 2.68, 0.62);
        x.fillStyle = '#d3261d';
        x.beginPath();
        x.moveTo(0.95, 1.4);
        x.lineTo(1.17, 1.08);
        x.lineTo(1.39, 1.4);
        x.fill();
      }, -0.42), -1.25, 0, 0),
    );
    for (let i = 0; i < 12; i++) g.add(at(cx(0.16, 4.2, M.soft, 12), -7.2, Math.sin((i / 12) * 2 * PI) * 1.5, Math.cos((i / 12) * 2 * PI) * 1.5));
    const bit = (t) => G(at(cx(0.42, 1.4, M.chrome, 6), 0, 0, 0), at(cx(0.34, 3, M.red, 32), 2.2, 0, 0), at(cx(0.26, 1, M.steel), 4, 0, 0), t ? at(xt([[0, -0.24], [0.9, -0.3], [0.9, 0.3], [0, 0.24]], 0.12, M.steel, 0.02), 4.4, 0, 0) : at(cx(0.26, 0.6, M.burn, 32, 0.08), 4.75, 0, 0));
    return { o: G(lay(g, 0.34), lay(bit(1), 0.34, 1.4, 2.8), lay(bit(0), 0.34, 3, 4.6)), dir: [0.05, 1, 0.75], fill: 0.92 };
  },
  susta: () => {
    const m = P(0xd7e62a, 0.35, 0, { clearcoat: 0.5, clearcoatRoughness: 0.2 });
    const pts = [];
    const n = 9;
    for (let i = 0; i <= n * 60; i++) {
      const a = (i / 60) * 2 * PI;
      const t = i / 60;
      pts.push([Math.cos(a) * (9.3 + Math.sin(t * 2.25) * 0.95 + Math.sin(a + t * 2) * 0.12), 0.3 + t * 0.17 + Math.cos(t * 2.25) * 0.22, Math.sin(a) * (8.9 + Math.sin(t * 2.25) * 0.95)]);
    }
    const last = pts.at(-1);
    pts.push([last[0] + 0.6, last[1] - 0.2, 3], [last[0] + 1.6, last[1] - 0.6, 5.6], [last[0] + 3.6, 0.4, 8.2], [last[0] + 6.6, 0.32, 9.4]);
    const e = pts.at(-1);
    const head = G(at(cx(0.34, 1.2, M.brass), 0.5, 0, 0), tube(range(90, (i) => [1 + (i / 89) * 2.2, Math.cos(i * 0.72) * 0.24, Math.sin(i * 0.72) * 0.24]), 0.07, M.steel, 400), at(cx(0.3, 0.7, M.brass), 3.4, 0, 0), at(tor(0.42, 0.13, M.brass), 4.1, 0, 0, H));
    const st = pts[3];
    const g = G(tube(pts, 0.24, m, 1300), at(head, e[0], e[1], e[2], 0, -0.2));
    const tail = G(tube([[st[0], 1.9, 0], [st[0] - 1, 2.1, -3], [st[0] - 4.4, 2.0, -6.4]], 0.24, m), at(cx(0.34, 1, M.brass), st[0] - 4.9, 2.0, -6.7, 0, 0.6), at(tor(0.4, 0.13, M.brass), st[0] - 5.7, 2.0, -7.2, H));
    g.add(tail);
    for (const a of [0.9, 2.6, 4.2]) g.add(at(rb(3, 2.2, 0.8, 0.35, M.soft), Math.cos(a) * 9.3, 1.1, Math.sin(a) * 9.0, 0, -a));
    return { o: g, dir: [0.05, 0.95, 1], fill: 0.93 };
  },
  'kanal-acma': () => {
    const disk = () => {
      const s = new THREE.Shape();
      const n = 14;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI;
        const b = ((i + 0.86) / n) * 2 * PI;
        s.absarc(0, 0, 6.3, a, b, false);
        s.lineTo(Math.cos((a + b) / 2 + PI / n) * 5.5, Math.sin((a + b) / 2 + PI / n) * 5.5);
      }
      return G(xt(s, 0.24, M.steel, 0.03), at(new THREE.Mesh(new THREE.RingGeometry(5.5, 6.24, 64), P(0x6f747c, 0.75, 0.4)), 0, 0, 0.13), at(cz(1.6, 0.5, M.burn), 0, 0, 0));
    };
    const gs = new THREE.Shape();
    gs.absarc(0, 0, 7.1, -0.28, PI + 0.28);
    gs.lineTo(-6.8, -2.2);
    gs.lineTo(6.8, -2.2);
    const body = P(0x1f6f8f, 0.42, 0, { clearcoat: 0.3, clearcoatRoughness: 0.4 });
    const g = G(
      at(xt(gs, 5.4, P(0xb9bec6, 0.42, 0.55), 0.35, 60), 0, 0, 0), at(disk(), 0, -0.2, 1.3), at(disk(), 0, -0.2, -1.3), at(rb(17, 0.45, 6.4, 0.2, M.steel), 0, -2.3, 0),
      [[-6, 0.6], [5.6, 1.6], [3.6, 5]].map(([x, y]) => at(screw(0.42), x, y, 2.76)),
      // emiş ağzı
      (() => {
        const t = G(lz([[1.9, 0], [1.9, 4.4], [2.15, 4.5], [2.15, 5.4], [1.8, 5.4], [1.7, 3]], M.charcoal));
        return at(t, -5.0, 3.6, 0, 0, 0, 0.95);
      })(),
      // motor gövdesi
      at(G(lx([[0, -19], [2.0, -18.8], [2.5, -18], [2.5, -16.6], [2.1, -14.6], [2.1, -10.4], [2.9, -8.6], [3.15, -7], [3.15, -1.6], [2.9, 0], [2.9, 3], [2.2, 3.6], [0, 3.6]], body, false), at(cx(3.2, 1.0, M.soft), -2.4, 0, 0), at(wrapX(3.02, 3.6, 2, (x, w, h) => {
        x.fillStyle = '#12161c';
        for (let i = 0; i < 6; i++) {
          rr(x, 0.15 + i * 0.6, 0.1, 0.28, h - 0.2, 0.14);
          x.fill();
        }
      }, 0.75), -5, 0, 0), at(cx(2.18, 4.2, M.soft), -12.4, 0, 0), at(rb(3.4, 0.9, 1.4, 0.35, M.red), -12.2, -2.2, 0)), -1.4, 1.2, 5.7),
      tube([[-20, 1.2, 5.7], [-22, 1, 5.7], [-24, -1, 5], [-23.4, -4.6, 3]], 0.45, M.soft),
      // ön tutamak
      strip([[4.6, 5.6, 0.7], [7.2, 6.8, 0.8], [9.6, 5.4, 0.85], [10.4, 2.4, 0.85], [9.6, -0.4, 0.75], [6.6, -1, 0.6]], 1.9, M.soft, 0.6),
      at(pr(4.4, 1.5, (x, w, h) => {
        x.strokeStyle = x.fillStyle = '#ffd34d';
        x.lineWidth = 0.22;
        x.beginPath();
        x.arc(w / 2, 3.2, 2.6, PI * 1.25, PI * 1.75);
        x.stroke();
        x.beginPath();
        x.moveTo(w - 0.05, 1.45);
        x.lineTo(w - 0.75, 1.5);
        x.lineTo(w - 0.2, 0.75);
        x.fill();
      }), 0, 5.3, 2.75),
    );
    g.rotation.z = 0.13;
    return { o: g, dir: [0.7, 0.26, 1], fill: 0.95 };
  },
  'cizgi-lazer': () => {
    const L = new THREE.MeshBasicMaterial({ color: 0x24ff62, toneMapped: false });
    const halo = new THREE.MeshBasicMaterial({ color: 0x24ff62, toneMapped: false, transparent: true, opacity: 0.22, depthWrite: false });
    const wl = P(0xcfd3da, 0.9);
    const y = 9.4;
    const g = G(at(slab(30, 21, 0.8, wl), 0, 10.5, -11), at(slab(0.8, 21, 21, wl), 15.2, 10.5, -0.9), at(bx(30, 0.4, 21.6, P(0xa98256, 0.6)), 0.3, -0.2, -0.6));
    g.add(G([[0.2, L], [0.75, halo]].map(([k, m]) => [at(bx(29.6, k, 0.06, m), 0, y, -10.56), at(bx(0.06, k, 20.6, m), 14.76, y, -0.6), at(bx(k, 20.6, 0.06, m), 1.2, 10.4, -10.55), at(bx(0.06, 20.6, k, m), 14.75, 10.4, 1.6), at(bx(k, 0.04, 20, m), 1.2, 0.03, -0.6)])));
    const d = G(at(rb(7, 8.2, 6.4, 1.1, M.charcoal), 0, 4.4, 0), at(rb(7.3, 5.4, 5.2, 0.9, M.grn), 0, 4.2, 0), at(rb(5.2, 6.2, 6.7, 0.5, M.charcoal), 0, 4.2, 0), at(cy(2.5, 2.9, 0.7, M.charcoal), 0, 8.6, 0), at(cy(1.7, 1.7, 1.5, glass(0xbfffd2, 0.55)), 0, 9.5, 0), at(cy(0.7, 0.7, 1.3, lit(0x46ff80, 1.8)), 0, 9.5, 0), at(cy(1.95, 1.8, 0.5, M.charcoal), 0, 10.4, 0), at(rb(2.4, 3.6, 0.3, 0.3, glass(0x223a2c, 0.9)), 0, 5.4, 3.4), at(bx(0.18, 3, 0.05, L), 0, 5.4, 3.58), at(cz(0.5, 0.3, M.red), -1.1, 2.3, 3.4), at(cz(0.5, 0.3, M.lgrey), 1.1, 2.3, 3.4), at(cy(3, 3.3, 0.7, M.soft), 0, 0.2, 0));
    g.add(at(d, -5.4, 0.35, 1.4, 0, 0.35), at(puff(6, '#5bff8e', 0.35), -5.4, 9.9, 2.6));
    return { o: g, dir: [-0.42, 0.42, 1], ground: false, fill: 0.95 };
  },

  // ---------------------------------------------------------------- ölçü aletleri
  multimetre: () => {
    const f = 1.9;
    const g = handheld(9, 18.4, 3.8, M.org);
    g.add(at(rb(7, 4.9, 0.3, 0.35, M.ink), 0, 5.6, f + 0.1), at(scr(6.5, 4.3, (x, w, h) => {
      lcd(x, w, h);
      seg7(x, '230.4', 0.4, 1.25, 1.65, '#15201a');
      word(x, 'V~', 5.35, 2.9, 0.85);
      word(x, 'AUTO', 0.5, 0.75, 0.52);
      word(x, 'True RMS', 3.6, 0.75, 0.5);
      for (let i = 0; i < 30; i++) x.fillRect(0.5 + i * 0.19, 3.6, 0.09, i < 12 ? 0.4 : 0.16);
    }, 0.86), 0, 5.6, f + 0.27));
    ['SEL', 'RANGE', 'HOLD', 'REL'].forEach((t, i) => g.add(at(rb(1.35, 0.7, 0.4, 0.2, i === 2 ? M.blu : M.grey), -2.55 + i * 1.7, 2.4, f + 0.15), label(t, 1.2, 0.36, -2.55 + i * 1.7, 2.4, f + 0.36, { c: '#fff' })));
    g.add(at(pr(7.8, 8.4, (x, w, h) => {
      arcText(x, w / 2, 4.05, 2.95, [[-140, 'OFF', '#ff8a7a', 0.9], [-105, 'V~'], [-72, 'V⎓'], [-40, 'mV'], [-10, 'Ω', '#ffd34d'], [20, '•))', '#ffd34d', 0.9], [52, '▶|', '#ffd34d', 0.75], [82, 'Hz'], [112, 'mA', '#8fd0ff', 0.95], [142, 'A~', '#8fd0ff']], 0.62);
    }), 0, -1.95, f + 0.125), at(knob(1.75), 0, -1.95, f + 0.1, 0, 0, 1.83));
    [[-2.7, M.org, '10 A'], [-0.9, M.org, 'mA'], [0.9, M.soft, 'COM'], [2.7, M.red, 'V Ω']].forEach(([x, m, t]) => g.add(at(jack(m), x, -7.3, f + 0.15), label(t, 1.6, 0.44, x, -6.3, f + 0.13, { c: '#fff' })));
    g.add(label('CAT III 600 V', 3.2, 0.5, -1.8, -8.35, f + 0.13, { c: '#ffd34d' }), at(jackPlug(M.soft), 0.9, -7.3, f + 0.2), at(jackPlug(M.red), 2.7, -7.3, f + 0.2));
    const s = stand(g, 0, 0, 0.12, -0.3);
    const p1 = at(probe(M.soft), -8.4, 0.78, 1.4, 0, 0.8);
    const p2 = at(probe(M.red), 9.4, 0.78, 2.2, 0, 0.8);
    return { o: G(s, p1, p2, plugLead(s, [0.9, -7.3, f + 2], p1, [[-1.4, 0.25, 7.4], [-7, 0.25, 9]], M.soft), plugLead(s, [2.7, -7.3, f + 2], p2, [[3, 0.25, 7.4], [3.4, 0.25, 9]], M.red)), dir: [0.05, 0.45, 1], fill: 0.93 };
  },
  'pens-ampermetre': () => {
    const f = 1.7;
    const ring = (a0, a1) => {
      const q = new THREE.Shape();
      q.absarc(0, 0, 3.9, a0, a1, false);
      q.absarc(0, 0, 2.6, a1, a0, true);
      return xt(q, 1.9, M.org, 0.35, 40);
    };
    const g = handheld(7.4, 15, 3.4, M.charcoal, P(0x4b505b, 0.5));
    g.add(at(G(ring(H + 0.02, PI * 1.36), ring(-PI * 0.36, H - 0.02), at(bx(0.09, 1.3, 1.92, M.burn), 0, 3.25, 0)), 0, 10.4, 0), at(rb(6, 3, 2.6, 0.7, M.charcoal), 0, 6.9, 0), at(strip([[3.4, 6.6, 0.5], [4.6, 5.4, 0.55], [4.9, 3.4, 0.5]], 1.5, M.org, 0.3), 0, 0, 0));
    g.add(at(rb(5.6, 3.7, 0.3, 0.3, M.ink), 0, -4.5, f + 0.1), at(scr(5.1, 3.2, (x, w, h) => {
      lcd(x, w, h);
      seg7(x, '12.4', 0.4, 1.05, 1.55, '#15201a');
      word(x, 'A~', 4.05, 2.55, 0.8);
      word(x, 'AC  RMS', 0.5, 0.65, 0.46);
    }, 0.86), 0, -4.5, f + 0.27));
    g.add(at(pr(6.2, 6.2, (x, w, h) => arcText(x, w / 2, h / 2, 2.55, [[-110, 'OFF', '#ff8a7a', 0.9], [-62, 'A~', '#ffb35a'], [-22, 'A⎓', '#ffb35a'], [22, 'V~'], [62, 'V⎓'], [110, 'Ω', '#ffd34d']], 0.56)), 0, 1.7, f + 0.125), at(knob(1.45), 0, 1.7, f + 0.1, 0, 0, 1.08));
    [[-1.7, 'HOLD', M.blu], [0, 'MAX', M.grey], [1.7, 'ZERO', M.grey]].forEach(([x, t, m]) => g.add(at(rb(1.4, 0.62, 0.36, 0.2, m), x, -1.95, f + 0.14), label(t, 1.2, 0.34, x, -1.95, f + 0.33, { c: '#fff' })));
    g.add(label('CAT III 600 V', 2.6, 0.36, 0, 6.75, 1.32, { c: '#ffd34d' }));
    const s = stand(g, 0, 0, 0.16, -0.12);
    const c = wp(s, [0, 10.4, 0]);
    const ends = (_, q, d) => {
      const o = G(cy(0.76, 0.76, 0.04, P(0x4a2a14, 0.6)), at(cy(0.45, 0.45, 0.06, M.cu), 0, 0.02, 0));
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
      return at(o, ...q, 0, 0, 0);
    };
    // çenenin içinden tek iletken (yalnız faz) geçer
    const w = G(tube([[c[0] - 15, c[1] - 2.4, c[2] - 9], [c[0] - 7, c[1] - 0.2, c[2] - 5], [c[0], c[1], c[2]], [c[0] + 7, c[1] - 0.2, c[2] + 5], [c[0] + 14, c[1] - 3, c[2] + 7]], 0.75, M.brown, 160), ends([c[0] - 15, c[1] - 2.4, c[2] - 9], [c[0] + 14, c[1] - 3, c[2] + 7], [7, -4, 2]), tube([[c[0] - 15, c[1] - 7.4, c[2] - 9], [c[0] - 9, c[1] - 6.4, c[2] - 6.5], [c[0], c[1] - 6.6, c[2] - 6], [c[0] + 8, c[1] - 5.8, c[2] + 2], [c[0] + 14, c[1] - 7, c[2] + 5]], 0.75, M.cblue, 160), ends(null, [c[0] + 14, c[1] - 7, c[2] + 5], [6, -1.6, 3]));
    return { o: G(s, w), dir: [0.1, 0.24, 1], fill: 0.95 };
  },
  'gerilim-test': () => {
    const main = G(lx([[0, -12], [1.2, -11.8], [1.5, -11], [1.5, 2.6], [1.9, 2.8], [1.9, 3.3], [1.35, 3.5], [1.0, 6], [0.5, 7.2]], M.charcoal), at(rb(15.6, 2.7, 3.1, 0.7, M.charcoal), -3.6, 0, 0), at(rb(12.4, 1.8, 3.3, 0.4, M.yel), -4, 0, 0), at(rb(12, 1.5, 3.36, 0.3, M.ink), -4, 0, 0), at(cx(0.42, 1.6, M.red, 32), 7.8, 0, 0), lx([[0.17, 8.4], [0.17, 10.2], [0.02, 10.8]], M.chrome));
    const vs = [12, 24, 50, 120, 230, 400, 690];
    main.add(at(scr(11.6, 1.3, (x, w, h) => {
      x.fillStyle = '#14161c';
      x.fillRect(0, 0, w, h);
      vs.forEach((v, i) => {
        const on = v <= 230;
        x.fillStyle = on ? (v > 50 ? '#ff4a35' : '#ffc53d') : '#4a2622';
        rr(x, 0.5 + i * 1.42, 0.16, 0.95, 0.42, 0.12);
        x.fill();
        word(x, String(v), 0.97 + i * 1.42, 1.12, 0.46, '#fff', 'center');
      });
      word(x, 'V', 11.1, 0.9, 0.7, '#ffc53d', 'center');
    }, 1.05), -4, 0, 1.7));
    const second = G(lx([[0, -8], [1.1, -7.8], [1.35, -7], [1.35, 1.2], [1.75, 1.4], [1.75, 1.9], [1.2, 2.1], [0.95, 4.4], [0.5, 5.6]], M.charcoal), at(tor(1.35, 0.12, M.yel), 0.4, 0, 0, 0, H), range(5, (i) => at(tor(1.32, 0.09, M.ink), -1.4 - i * 0.7, 0, 0, 0, H)), at(cx(0.42, 1.6, M.soft, 32), 6.2, 0, 0), lx([[0.17, 6.8], [0.17, 8.6], [0.02, 9.2]], M.chrome));
    const a = lay(main, 0.2, 0, -2.2);
    const b = lay(second, 0.2, 2.8, 4.4);
    const [A, B] = [wp(a, [-11.8, 0, 0]), wp(b, [-7.8, 0, 0])];
    return { o: G(a, b, lead([A, [A[0] - 2.2, 0.9, A[2] + 0.8], [A[0] - 3.4, 0.35, A[2] + 3.6], [A[0] - 1, 0.35, A[2] + 6.2], [B[0] - 2, 0.8, B[2] + 0.5], B], M.soft, 0.36)), dir: [0.05, 1, 0.85], fill: 0.94 };
  },
  'yalitim-olcer': () => {
    const f = 2.6;
    const g = handheld(15.5, 15, 5.2, P(0xc93a26, 0.5, 0, { clearcoat: 0.2 }), M.charcoal);
    g.add(at(rb(11.6, 5, 0.3, 0.35, M.ink), 0, 3.6, f + 0.1), at(scr(11.1, 4.5, (x, w, h) => {
      lcd(x, w, h);
      seg7(x, '999', 2.4, 1.2, 2.2, '#15201a');
      word(x, '>', 0.9, 2.9, 1.9);
      word(x, 'MΩ', 7.6, 3.3, 1.5);
      word(x, 'TEST 500 V⎓', 0.6, 0.8, 0.62);
      for (let i = 0; i < 46; i++) x.fillRect(0.6 + i * 0.215, 3.85, 0.1, 0.36);
    }, 0.86), 0, 3.6, f + 0.27));
    g.add(at(pr(8.2, 8, (x, w, h) => arcText(x, w / 2, h / 2 + 0.2, 2.85, [[-120, 'OFF', '#ff8a7a', 0.9], [-72, '250 V'], [-26, '500 V'], [26, '1000 V'], [72, 'Ω', '#ffd34d'], [120, 'V~', '#8fd0ff']], 0.58)), -2.3, -3, f + 0.125), at(knob(1.6), -2.3, -3.2, f + 0.1, 0, 0, 0.45));
    g.add(at(cz(1.35, 0.8, M.yel), 4.3, -1.2, f + 0.3), label('TEST', 2, 0.7, 4.3, -1.2, f + 0.72, { c: '#1a1a1a' }), at(jack(M.red), 3.1, -5, f + 0.15), at(jack(M.soft), 5.5, -5, f + 0.15), label('L', 0.7, 0.6, 3.1, -3.7, f + 0.13, { c: '#fff' }), label('E', 0.7, 0.6, 5.5, -3.7, f + 0.13, { c: '#fff' }), at(jackPlug(M.red), 3.1, -5, f + 0.2), at(jackPlug(M.soft), 5.5, -5, f + 0.2));
    const s = stand(g, 0, 0, 0.14, -0.55);
    const c1 = at(croc(M.red), -9.4, 0.72, 8.6, H, 0, 0);
    const c2 = at(croc(M.soft), 14.2, 0.72, 5, 0, 0, 0);
    c1.rotation.set(-H, 0, 2.6);
    c2.rotation.set(-H, 0, 0.5);
    return { o: G(s, c1, c2, plugLead(s, [3.1, -5, f + 2], c1, [[2.6, 0.25, 11.6], [-2, 0.25, 12]], M.red, [-4.2, 0, 0], [-6, 0, 0]), plugLead(s, [5.5, -5, f + 2], c2, [[6.4, 0.25, 11.4], [8, 0.25, 9.6]], M.soft, [-4.2, 0, 0], [-6, 0, 0])), dir: [0.05, 0.62, 1], fill: 0.94 };
  },
  'toprak-olcer': () => {
    const f = 2.8;
    const g = handheld(15, 12.4, 5.6, P(0x2f8a56, 0.5, 0, { clearcoat: 0.2 }), M.charcoal);
    g.add(at(rb(9, 4.4, 0.3, 0.35, M.ink), -1.6, 2.6, f + 0.1), at(scr(8.5, 3.9, (x, w, h) => {
      lcd(x, w, h);
      seg7(x, '8.4', 1.2, 1.1, 2.3, '#15201a');
      word(x, 'Ω', 5.4, 3.2, 1.7);
      word(x, 'RA', 0.6, 0.8, 0.62);
    }, 0.86), -1.6, 2.6, f + 0.27), at(cz(1.1, 0.8, M.yel), 5, 2.6, f + 0.3), label('TEST', 1.7, 0.6, 5, 2.6, f + 0.72, { c: '#1a1a1a' }));
    [[-4.6, M.grn, 'E'], [-0.6, M.yel, 'S'], [3.4, M.red, 'H']].forEach(([x, m, t]) => g.add(at(jack(m), x, -3.4, f + 0.15), label(t, 1, 0.8, x + 1.25, -3.4, f + 0.13, { c: '#fff' }), at(jackPlug(m), x, -3.4, f + 0.2)));
    const s = stand(g, -7, -4, 0.2, -0.5);
    const reel = (m) => {
      const r = G(at(cy(3.5, 3.5, 0.4, M.charcoal), 0, 0.2, 0), at(cy(3.5, 3.5, 0.4, M.charcoal), 0, 3.4, 0), at(cy(1.1, 1.1, 4, M.charcoal), 0, 2, 0), at(cy(0.45, 0.45, 1.8, M.lgrey, 24), 2.4, 4.4, 0), at(cy(0.9, 0.9, 0.2, M.steel), 0, 3.75, 0));
      for (let i = 0; i < 7; i++) r.add(at(tor(2.75, 0.24, m), 0, 0.72 + i * 0.4, 0, H));
      return r;
    };
    const spike = () => G(at(cx(0.42, 15, M.chrome, 32), 0, 0, 0), lx([[0.42, 7.5], [0.02, 9.6]], M.chrome), at(tube([[-7.4, 0, 0], [-8.4, 0, 0], [-9.6, 1.2, 0], [-9.6, 2.6, 0], [-8.4, 3.4, 0], [-7.2, 2.6, 0]], 0.42, M.chrome), 0, 0, 0));
    const r1 = at(reel(M.yel), 6.4, 0, -4.4);
    const r2 = at(reel(M.red), 12.8, 0, -1.4);
    const [e, a, b] = [-4.6, -0.6, 3.4].map((x) => wp(s, [x, -3.4, f + 2]));
    const k1 = lay(spike(), 0.16, 3, 5.4);
    const k2 = lay(spike(), 0.16, 5, 9);
    const c = at(croc(M.grn), -12.6, 0.72, 8.4);
    c.rotation.set(-H, 0, 2.9);
    return { o: G(s, r1, r2, k1, k2, c, lead([a, [a[0] + 0.3, 1, a[2] + 1.2], [1, 0.3, 2.4], [2.6, 0.8, 0], [4, 1.6, -2.6]], M.yel, 0.24), lead([b, [b[0] + 0.5, 1, b[2] + 1.2], [2.4, 0.3, 2.9], [7.6, 0.4, 1.8], [10.4, 1.4, 0.2]], M.red, 0.24), plugLead(s, [-4.6, -3.4, f + 2], c, [[-10, 0.25, 6]], M.grn, [-4.2, 0, 0], [-5.4, 0, 0])), dir: [0.05, 0.7, 1], fill: 0.95 };
  },
  'tesisat-test': () => {
    const f = 3.4;
    const body = P(0x3f4652, 0.5, 0, { clearcoat: 0.2 });
    const g = G(rb(25, 11.6, 6.6, 2, M.yel, 7), at(rb(21.4, 12.2, 6.8, 1.5, body, 7), 0, 0, 0), [-1, 1].map((k) => at(rb(3.6, 13, 7.2, 1.6, M.soft, 7), k * 11.4, 0, 0)));
    g.add(at(rb(11.4, 7.6, 0.3, 0.4, M.ink), -2.8, 0.9, f + 0.1), at(scr(10.8, 7, (x, w, h) => {
      x.fillStyle = '#0d1a3c';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#2459b8';
      x.fillRect(0, 0, w, 1.15);
      word(x, 'Zs   L-PE   TN', 0.4, 0.84, 0.72, '#fff');
      word(x, '0,85', 0.5, 3.9, 2.5, '#7dffb0');
      word(x, 'Ω', 6.5, 3.9, 1.7, '#7dffb0');
      word(x, 'Ik  271 A', 0.5, 5.3, 0.95, '#fff');
      word(x, '230 V   50 Hz', 0.5, 6.5, 0.8, '#9fb7ea');
      x.fillStyle = '#2fbf62';
      x.beginPath();
      x.arc(9.3, 4.9, 1.05, 0, 7);
      x.fill();
      x.strokeStyle = '#fff';
      x.lineWidth = 0.26;
      x.beginPath();
      x.moveTo(8.8, 4.95);
      x.lineTo(9.2, 5.35);
      x.lineTo(9.85, 4.5);
      x.stroke();
    }, 0.95), -2.8, 0.9, f + 0.27));
    g.add(at(pr(6.8, 6.8, (x, w, h) => arcText(x, w / 2, h / 2, 2.55, [[-120, 'V'], [-80, 'Rlow'], [-40, 'Riso'], [0, 'Zs', '#ffd34d', 1.1], [42, 'RCD'], [82, 'RA'], [122, 'AUTO', '#7dffb0', 0.9]], 0.5)), 6.4, 1.3, f + 0.03), at(knob(1.35), 6.4, 1.3, f, 0, 0, 0), at(cz(1.05, 0.7, M.yel), 6.4, -4.0, f + 0.2), label('TEST', 1.7, 0.6, 6.4, -4.0, f + 0.57, { c: '#1a1a1a' }));
    [-7, -5, -3, -1].forEach((x, i) => g.add(at(rb(1.6, 0.8, 0.4, 0.2, i === 3 ? M.org : M.grey), x + 0.2, -4.5, f + 0.12)));
    const s = stand(g, 0, 0, 0.1, -0.3);
    // Schuko test fişi
    const pl = G(at(cz(1.9, 2.4, M.soft), 0, 0, 0), at(cz(1.45, 1.4, M.soft, 48, 1.1), 0, 0, -1.8), [-0.95, 0.95].map((x) => G(at(cz(0.24, 1.9, M.chrome, 24), x, 0, 2.1), at(sp(0.24, M.chrome), x, 0, 3.05))), [-1, 1].map((y) => at(bx(0.7, 0.12, 1.6, M.brass), 0, y * 1.9, 0.5)));
    const P2 = at(pl, -8.6, 1.95, 9.4, 0, 0.75);
    const p1 = at(probe(M.red), 9.5, 0.78, 10, 0, 0.25);
    return { o: G(s, P2, p1, lead([[-9.6, 1.95, 7.9], [-11, 1.4, 6.4], [-14.6, 0.4, 4], [-15.4, 0.4, 0], [-12, 0.8, -4], [-7, 1.4, -5]], M.soft, 0.36), lead([[1.6, 0.8, 12.05], [-0.6, 0.6, 12.6], [-3.6, 0.35, 10], [-2.6, 0.4, 7], [-1.6, 0.7, 4.6], wp(s, [-1.2, -5.6, 1])], M.red)), dir: [0.05, 0.66, 1], fill: 0.95 };
  },
  'faz-sirasi': () => {
    const f = 1.75;
    const g = handheld(8.6, 13.4, 3.4, M.charcoal, P(0x565c68, 0.5));
    const cols = ['#8a4a24', '#16181d', '#a5abb3'];
    g.add(at(pr(7.2, 11.6, (x, w, h) => {
      ['L1', 'L2', 'L3'].forEach((t, i) => {
        x.fillStyle = cols[i];
        rr(x, 0.6 + i * 2.1, 0.55, 1.8, 0.95, 0.2);
        x.fill();
        word(x, t, 1.5 + i * 2.1, 1.25, 0.72, '#fff', 'center');
      });
      word(x, 'FAZ SIRASI', w / 2, 11.1, 0.72, '#ffd34d', 'center');
      // sağa dönüş oku
      x.strokeStyle = '#e9edf5';
      x.lineWidth = 0.14;
      x.beginPath();
      x.arc(w / 2, 6.5, 2.75, 0, 7);
      x.stroke();
    }), 0, 0, f + 0.08), at(cz(2.55, 0.3, M.ink), 0, -0.7, f + 0.05), at(scr(4.8, 4.8, (x, w) => {
      x.fillStyle = '#0c0e13';
      x.fillRect(0, 0, w, w);
      x.strokeStyle = '#36e07a';
      x.lineWidth = 0.55;
      x.beginPath();
      x.arc(w / 2, w / 2, 1.5, PI * 0.8, PI * 2.05);
      x.stroke();
      x.fillStyle = '#36e07a';
      x.beginPath();
      x.moveTo(4.65, 2.3);
      x.lineTo(3.15, 2.3);
      x.lineTo(3.95, 3.5);
      x.fill();
      word(x, 'R', w / 2, 2.95, 1.35, '#36e07a', 'center');
    }, 1.1), 0, -0.7, f + 0.22));
    const sm = g.children.at(-1);
    sm.geometry = new THREE.CircleGeometry(2.35, 60);
    [-2.1, 0, 2.1].forEach((x) => g.add(at(sp(0.34, lit(0xffb347, 1.7)), x, 3.55, f + 0.1)));
    const s = stand(g, 0, -1, 0.06, -0.42);
    const ms = [M.brown, M.black, M.cgrey];
    const cr = [[-10.5, 6.6, 3.5], [0.6, 10.6, -1.35], [11, 5.6, -0.35]].map(([x, z, a], i) => {
      const c = at(croc(ms[i]), x, 0.72, z);
      c.rotation.set(-H, 0, a);
      return c;
    });
    const top = [-2.1, 0, 2.1].map((x) => wp(s, [x, -6.6, 0.6]));
    return { o: G(s, cr, cr.map((c, i) => {
      const t = top[i];
      c.updateMatrixWorld(true);
      const u = c.localToWorld(new THREE.Vector3(-4.2, 0, 0)).toArray();
      const v = c.localToWorld(new THREE.Vector3(-6.2, 0, 0)).toArray();
      return lead([t, [t[0] + (i - 1) * 0.4, 0.4, t[2] + 1.6], v, u], ms[i], 0.26);
    })), dir: [0.05, 0.62, 1], fill: 0.94 };
  },
  'termal-kamera': () => {
    const body = P(0xf0b41a, 0.45, 0, { clearcoat: 0.25 });
    const g = G(at(rb(9.6, 12, 4.6, 1.3, M.charcoal, 7), 0, 6, 0), at(rb(10, 9.4, 3.6, 1.2, body, 7), 0, 6.4, -0.4), at(rb(8.4, 7.2, 0.4, 0.4, M.ink), 0, 7.4, 2.25));
    const hot = ['#12062e', '#4a0a78', '#a3167e', '#e0482e', '#f9a11b', '#fdf4a0'];
    g.add(at(scr(7.8, 6.4, (x, w, h) => {
      x.fillStyle = '#22084a';
      x.fillRect(0, 0, w, h);
      // panodaki sigortalar: biri ısınmış
      for (let i = 0; i < 6; i++) {
        x.fillStyle = i === 3 ? '#b52a5e' : i === 2 || i === 4 ? '#6a1080' : '#430a72';
        x.fillRect(0.4 + i * 1.02, 1.5, 0.94, 3.6);
        x.fillStyle = i === 3 ? '#e0482e' : '#54107a';
        x.fillRect(0.4 + i * 1.02, 2.5, 0.94, 1.6);
        x.strokeStyle = i === 3 ? '#e0482e' : '#6a1488';
        x.lineWidth = 0.3;
        x.beginPath();
        x.moveTo(0.87 + i * 1.02, 1.5);
        x.lineTo(0.87 + i * 1.02, 0);
        x.stroke();
      }
      const gr = x.createRadialGradient(3.93, 1.75, 0, 3.93, 1.75, 1.5);
      gr.addColorStop(0, 'rgba(255,250,190,1)');
      gr.addColorStop(0.25, 'rgba(252,170,40,.95)');
      gr.addColorStop(0.6, 'rgba(224,70,46,.55)');
      gr.addColorStop(1, 'rgba(160,20,120,0)');
      x.fillStyle = gr;
      x.fillRect(0, 0, w, h);
      const s = x.createLinearGradient(0, 5.6, 0, 0.8);
      hot.forEach((c, i) => s.addColorStop(i / 5, c));
      x.fillStyle = s;
      x.fillRect(7.05, 0.9, 0.42, 4.6);
      x.strokeStyle = '#fff';
      x.lineWidth = 0.09;
      x.beginPath();
      x.arc(3.93, 1.75, 0.34, 0, 7);
      x.moveTo(3.93, 1.1);
      x.lineTo(3.93, 2.4);
      x.moveTo(3.28, 1.75);
      x.lineTo(4.58, 1.75);
      x.stroke();
      word(x, '78,4 °C', 0.3, 6.1, 0.85, '#fff');
      word(x, 'max', 6.9, 0.65, 0.5, '#fff', 'center');
    }, 1.05), 0, 7.4, 2.47));
    [[-2.4, M.grey], [0, M.blu], [2.4, M.grey]].forEach(([x, m]) => g.add(at(rb(1.7, 0.95, 0.5, 0.3, m), x, 2.4, 2.3)));
    // kabza, tetik, mercek
    g.add(at(rb(4.6, 9.4, 5, 1.6, M.charcoal, 7), 0, -2.8, -1.4, 0.16), at(rb(4.9, 5, 3.4, 1.2, body, 7), 0, -3, -1.8, 0.16), at(rb(1.8, 3, 1.4, 0.5, M.red), 0, -0.6, -4.6), at(cz(2.9, 4, M.charcoal), 0, 7, -3.8), at(cz(2.2, 0.4, P(0x5a2a6e, 0.05, 0.6)), 0, 7, -5.9), at(rb(5.6, 1.6, 6, 0.6, M.charcoal), 0, -7.4, -2));
    const s = at(g, 0, 8, 0, 0, 0.5);
    return { o: G(s), dir: [0.02, 0.2, 1], fill: 0.95 };
  },

  // ---------------------------------------------------------------- kablolar
  nya: () => {
    const cs = [M.brown, M.black, M.cgrey, M.cblue, M.pen];
    const g = G(cs.map((m, i) => core([[-10, 0.5, 1 + i * 1.55], [-4, 0.5, 1.2 + i * 1.6], [2, 0.5, 1.1 + i * 1.72], [6.4 - i * 0.35, 0.5, 0.7 + i * 1.95]], 0.5, m, { bare: 2.6, rc: 0.26 })));
    const c = at(coilOf(5.2, 0.36, M.cblue, 9, 3), -1.5, 0, -6.4);
    return { o: G(g, c, range(3, (i) => at(rb(2.7, 2.2, 0.5, 0.2, C.white), -1.5 + Math.cos(i * 2.1 + 0.5) * 5.2, 1.2, -6.4 + Math.sin(i * 2.1 + 0.5) * 5.2, 0, -i * 2.1 - 0.5))), dir: [0.05, 0.75, 1], fill: 0.95 };
  },
  'h07v-k': () => {
    const cs = [M.brown, M.black, M.cgrey, M.cblue, M.pen];
    return { o: G(cs.map((m, i) => core([[-7, 0.75, i * 2.1 - 1.4], [-3, 0.75, i * 2.0 - 0.6], [1, 0.75, i * 2.1], [4.4 - i * 0.2, 0.75, i * 2.5 - 1]], 0.75, m, { bare: 3.2, rc: 0.46, n: 30, flare: 0.75 }))), dir: [0.05, 0.75, 1], fill: 0.95 };
  },
  nym: () => cableShot({ r: 1.6, sheath: P(0xd6d9dc, 0.55), print: 'NYM-J  3x2,5 mm²  300/500 V', cores: [M.brown, M.cblue, M.pen], ri: 0.56, rc: 0.28, R: 0.72, layers: [[1.36, P(0xf2f1ea, 0.8), 0.9]], fillM: P(0xf0efe8, 0.8), rIn: 1.38 }),
  nyy: () => cableShot({ r: 2, sheath: M.black, print: 'NYY-J  4x16 mm²  0,6/1 kV', ink: '#f2f3f5', cores: [M.brown, M.black, M.cgrey, M.pen], ri: 0.66, rc: 0.45, n: 7, flare: 0.02, R: 0.95, fan: 2.0, layers: [[1.68, P(0x54585f, 0.8), 0.9]], fillM: P(0x5b6068, 0.85), rIn: 1.7 }),
  'h05vv-f': () => {
    const k = { r: 1.35, sheath: C.white, print: 'H05VV-F  3G1,5 mm²', cores: [M.brown, M.cblue, M.pen], ri: 0.52, rc: 0.3, n: 24, flare: 0.5, R: 0.62, L: 7, fillM: P(0xe6e6e0, 0.7), rIn: 1.14 };
    // bükülgen: arkada kıvrılan kuyruk
    return cableShot(k, { px: 1.6, pz: 5.4, more: at(tube([[0, 0, 0], [-3, 0, 0.2], [-6.4, 0.1, -2.2], [-4.6, 0.8, -5.2], [0, 1.4, -5.8], [5, 0.6, -5.4], [9, 0, -5.8]], 1.35, C.white, 200), -6.9, 1.35, 0.85, 0, 0.12) });
  },
  n2xh: () => cableShot({ r: 1.95, sheath: P(0x2a2c31, 0.72), print: 'N2XH-J  5x4 mm²  0,6/1 kV  HALOJENSİZ', ink: '#8df0a8', cores: [M.brown, M.black, M.cgrey, M.cblue, M.pen], ri: 0.5, rc: 0.27, R: 1.0, fan: 1.7, layers: [[1.66, P(0xf4f3ee, 0.85), 0.9]], fillM: P(0xf2f1ec, 0.85), rIn: 1.68 }),
  'zirhli-kablo': () => {
    const flat = (rl, x0, x1) => {
      const g = G();
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * 2 * PI;
        const w = at(rb(x1 - x0 + 0.3, 0.12, rl * 0.2, 0.04, M.zinc, 2), (x0 + x1) / 2, Math.sin(a) * (rl + 0.04), Math.cos(a) * (rl + 0.04), H - a + H, 0, 0);
        g.add(w);
      }
      // tutucu çelik bant
      for (const x of [x0 + 0.75, x0 + 2.05]) g.add(at(cx(rl + 0.13, 0.42, M.steel, 72), x, 0, 0, 0, 0, 0.13));
      return g;
    };
    const k = { r: 2.3, sheath: M.black, print: 'YVZ3V  4x16 mm²  0,6/1 kV', ink: '#f2f3f5', L: 7, cores: [M.brown, M.black, M.cgrey, M.pen], ri: 0.62, rc: 0.42, n: 7, flare: 0.02, R: 0.9, fan: 1.95, layers: [[1.92, M.zinc, 2.9, flat], [1.6, P(0x565b64, 0.7), 4.2]], fl: 5.6, fillM: P(0x3a3d44, 0.8), rIn: 2.0, rings: [[1.98, M.zinc], [1.74, P(0x565b64, 0.75)]] };
    return cableShot(k, { px: 1.6, pz: 7.6 });
  },
  ysly: () => {
    const nums = ['1', '2', '3', '4', '5', '6'];
    const k = { r: 1.75, sheath: P(0x8d949d, 0.55), print: 'YSLY-JZ  7G1,5 mm²  300/500 V', ink: '#f7f8fa', cores: [M.black, M.black, M.black, M.pen, M.black, M.black, M.black], ri: 0.46, rc: 0.26, n: 24, flare: 0.4, R: 1.02, fan: 1.22, fl: 6.8, fillM: P(0x9aa1aa, 0.7), rIn: 1.52 };
    const s = cableShot(k);
    const c = s.o.children[0];
    let j = 0;
    k.cores.forEach((m, i) => {
      if (m === M.pen) return;
      const u = (i - 3) * 1.22;
      const S = spots(7, 1.02)[i];
for (const x of [5.45, 6.35]) c.add(at(wrapX(0.46, 0.6, 0.55, T(nums[j], { c: '#fff', s: 0.56 }), 0.85), x, S[0] * 0.3 - 0.525, u * (x > 6 ? 1.03 : 0.985)));
      j++;
    });
    return s;
  },
  'cat6-kablo': () => {
    const sh = P(0x3f7fd6, 0.5);
    const r = 1.5;
    const g = G(at(cx(r, 8, sh, 64), -4, 0, 0), at(cx(r * 0.86, 0.04, P(0xe8edf5, 0.7)), 0.01, 0, 0), at(wrapX(r, 6.6, 0.9, T('U/UTP  Cat6  4x2xAWG23', { c: '#fff', s: 0.68 }), 0.72), -4.2, 0, 0));
    // haç biçimli ayırıcı
    g.add(at(bx(2.6, 0.16, 2.0, P(0xf4f5f2, 0.5)), 1.2, 0, 0), at(bx(2.6, 2.0, 0.16, P(0xf4f5f2, 0.5)), 1.2, 0, 0));
    [[6, 7], [2, 5], [3, 4], [0, 1]].forEach(([a, b], i) => {
      const [y, z] = [[0.5, -0.55], [-0.5, -0.55], [0.5, 0.55], [-0.5, 0.55]][i];
      const u = (i - 1.5) * 1.75;
      const mid = new THREE.CatmullRomCurve3([[-0.4, y, z], [1.6, y, z * 1.1], [4.2, y * 0.3 - 0.4, u * 0.8], [8, -0.75, u]].map((p) => new THREE.Vector3(...p)));
      for (const [m, ph] of [[a, 0], [b, PI]]) g.add(tube(range(110, (j) => {
        const t = j / 109;
        const p = mid.getPoint(t);
        const w = t * PI * 2 * (6 + i) + ph;
        return [p.x, p.y + Math.sin(w) * 0.24, p.z + Math.cos(w) * 0.24];
      }), 0.235, pairMat[m], 420), (() => {
        const p = mid.getPoint(1);
        const w = PI * 2 * (6 + i) + ph;
        const q = [p.x, p.y + Math.sin(w) * 0.24, p.z + Math.cos(w) * 0.24];
        return rod(q, [q[0] + 1.1, q[1], q[2] + Math.cos(w) * 0.12], 0.12, M.cu);
      })());
    });
    const pl = sc(plugRJ45(sh, 3.4), 2.6);
    return { o: G(at(g, 0, r, 0, 0, 0.12), at(pl, -0.6, 0.86, 6, 0, PI + 0.2)), dir: [0.05, 0.68, 1], fill: 0.95 };
  },
  'rg6-koaksiyel': () => {
    const r = 1.6;
    const g = G(at(cx(r, 7.4, C.white, 72), -3.7, 0, 0), at(wrapX(r, 5.6, 0.9, T('RG6  75 Ω', { c: '#2a2e38', s: 0.74 }), 0.72), -3.6, 0, 0), at(cx(1.36, 2.6, braid('#aeb6c0', '#6f7884', 3, 2.2), 64), 1.2, 0, 0), at(cx(1.24, 2.4, P(0xe3e7ec, 0.22, 0.95), 64), 3.6, 0, 0), at(cx(1.16, 2.6, P(0xf7f7f3, 0.7), 64), 5.8, 0, 0), at(cx(0.27, 3.2, M.cu, 40), 8.6, 0, 0));
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 2 * PI;
      g.add(rod([2.3, Math.sin(a) * 1.34, Math.cos(a) * 1.34], [2.9 + rnd(i) * 0.5, Math.sin(a) * (1.5 + rnd(i + 5) * 0.25), Math.cos(a) * (1.5 + rnd(i + 5) * 0.25)], 0.035, M.zinc));
    }
    // F fişi takılmış uç
    const f = G(at(cx(1.36, 5, C.white, 64), -3.6, 0, 0), at(cx(1.55, 2, M.steel, 64), -0.4, 0, 0), at(tor(1.55, 0.09, M.steel), -1.2, 0, 0, 0, H), at(tor(1.55, 0.09, M.steel), 0.3, 0, 0, 0, H), at(cx(1.75, 1.3, M.chrome, 6), 1.2, 0, 0), at(cx(1.5, 0.5, M.chrome, 48), 2, 0, 0), at(cx(1.28, 0.05, M.ink, 48), 2.24, 0, 0), at(cx(0.17, 1.7, M.cu, 24), 2.7, 0, 0));
    return { o: G(at(g, 0, r, 0, 0, 0.12), at(f, -1.6, 1.62, 5.6, 0, -0.35)), dir: [0.05, 0.62, 1], fill: 0.95 };
  },
  fiber: () => {
    const y = P(0xf6cf1f, 0.45, 0, { clearcoat: 0.3 });
    const apc = P(0x2fa55a, 0.4, 0, { clearcoat: 0.35 });
    const upc = P(0x2b6fd8, 0.4, 0, { clearcoat: 0.35 });
    const a = at(sc(scPlug(apc), 1.5), 6.6, 0.75, 1.9, 0, 0.06);
    const b = at(sc(scPlug(upc), 1.5), 6.2, 0.75, -4.4, 0, 0.1);
    const e = (o) => {
      o.updateMatrixWorld(true);
      return [[-3.2, 0, 0], [-5, 0, 0]].map((q) => o.localToWorld(new THREE.Vector3(...q)).toArray());
    };
    const [a0, a1] = e(a);
    const [b0, b1] = e(b);
    // soyulmuş uç: kılıf → aramid elyaf → tampon → lif
    const w = G(at(cx(0.34, 6, y), -3, 0, 0), at(cx(0.2, 2.6, apc.clone(), 24), 1.2, 0, 0), at(cx(0.1, 2.2, glass(0xe2f2ff, 0.75), 24), 3.4, 0, 0), at(sp(0.15, lit(0xff4530, 2.4)), 4.5, 0, 0));
    w.children[1].material = P(0xf4f4f0, 0.5);
    w.scale.setScalar(1.3);
    for (let i = 0; i < 18; i++) {
      const t = (i / 18) * 2 * PI;
      const q = 0.5 + rnd(i) * 0.7;
      w.add(tube([[-0.1, Math.sin(t) * 0.24, Math.cos(t) * 0.24], [0.6, Math.sin(t) * 0.4 * q + 0.1, Math.cos(t) * 0.5 * q], [1.5 + rnd(i + 9), Math.sin(t) * 0.5 * q, Math.cos(t) * 1.2 * q + 0.3]], 0.035, P(0xf2d98a, 0.5), 24));
    }
    // ön kenardan girip arkadan çıkan kangal
    const loop = range(110, (i) => {
      const t = (i / 109) * PI * 5;
      return [-4.2 - Math.sin(t) * (4.6 + Math.sin(t * 0.8) * 0.35), 0.4 + Math.sin(t * 0.4) * 0.5 + (i / 109) * 0.4, -1.4 + Math.cos(t) * (3.5 + Math.sin(t * 0.8) * 0.3)];
    });
    return { o: G(a, b, tube([a0, a1, [-1.6, 0.4, 2.1], ...loop, [-1.6, 0.7, -4.9], b1, b0], 0.34, y, 700), at(w, 0.6, 0.36, 6, 0, 0.1)), dir: [0.05, 0.8, 1], fill: 0.95 };
  },
  'spiral-boru': () => {
    const gm = P(0xc9ccd2, 0.55, 0, { side: THREE.DoubleSide });
    const om = P(0xf08a24, 0.5, 0, { side: THREE.DoubleSide });
    const c1 = range(64, (i) => {
      const t = ((i - 63) / 63) * PI * 3.5;
      return [-3 + Math.sin(t) * 5.6, 1.2 + (t < -PI * 2 ? 0 : (1 + t / (2 * PI)) * 2.1), -2.6 + Math.cos(t) * 4.6];
    });
    const a = flexPipe([...c1, [0, 3.1, 2.2], [3.6, 1.6, 3.4], [6.4, 1.2, 4.2], [9.4, 1.2, 4.6]], 1.15, gm, 135);
    const b = flexPipe([[-11, 0.9, 6.6], [-6, 0.9, 7.2], [-1, 0.9, 7.0], [3, 0.9, 8]], 0.85, om, 34);
    const w = G([M.brown, M.cblue, M.pen].map((m, i) => core([[7.6, 1.2, 4.3 + (i - 1) * 0.5], [9.8, 1.2, 4.6 + (i - 1) * 0.55], [11.6, 1.0 - i * 0.05, 4.7 + (i - 1) * 1.1], [13.4, 0.7, 4.9 + (i - 1) * 1.6]], 0.36, m, { bare: 1.3, rc: 0.2 })));
    return { o: G(a, b, w), dir: [0.05, 0.75, 1], fill: 0.95 };
  },

  // ---------------------------------------------------------------- bağlantı malzemeleri
  yuksuk: () => {
    const L = [['0,5', C.white, 0.1], ['0,75', M.cgrey, 0.12], ['1', M.red, 0.14], ['1,5', M.black, 0.17], ['2,5', M.blu, 0.21], ['4', M.cgrey, 0.27], ['6', M.yel, 0.33]];
    const g = G(at(rb(19.6, 0.35, 6.4, 0.15, P(0x5b6478, 0.6)), 1, 0.17, 0));
    g.add(at(pr(19, 6, (x) => [...L, ['mm²']].forEach(([t], i) => word(x, t, 1.35 + i * 2.36, 5.6, 0.92, '#fff', 'center'))), 1, 0.36, 0, -H));
    L.forEach(([, m, r], i) => g.add(at(sc(ferrule(m, r, 0.95 + r * 1.4), 1.75), -7.15 + i * 2.38, 0.36 + r * 2.05 * 1.75, 0.6, 0, -H)));
    const w = (m, c, r) => at(G(sc(ferrule(m, r, 1.3), 1.6), tel([[0.6, 0, 0], [3, 0.2, 0.4], [6, 0, -0.3], [9, 0, 0.4]], r * 2.6, c)), 0, 0, 0);
    g.add(at(w(M.blu, M.brown, 0.21), -6.6, 0.75, 5.2, 0, 0.05), at(w(M.black, M.cblue, 0.17), -2.4, 0.62, 7, 0, 0.05));
    return { o: g, dir: [0.05, 0.9, 1], fill: 0.95 };
  },
  'kablo-pabucu': () => {
    const ins = (m, end) => {
      const g = G(lx([[0.3, 0], [0.42, 0.05], [0.42, 0.5], [0.52, 0.9], [0.52, 1.7], [0.44, 1.72], [0.44, 1.2]], m), at(cx(0.3, 0.3, M.tin), 0, 0, 0));
      if (end === 'halka') g.add(at(xt(holed(soft([[0.1, 0.3], [-0.5, 0.45], [-1.1, 0.72], [-1.75, 0.62], [-2.05, 0], [-1.75, -0.62], [-1.1, -0.72], [-0.5, -0.45], [0.1, -0.3]]), [-1.35, 0, 0.36]), 0.12, M.tin, 0.02), 0, 0, 0));
      if (end === 'catal') g.add(xt([[0.1, 0.3], [-0.5, 0.62], [-2, 0.62], [-2, 0.3], [-0.95, 0.3], [-0.8, 0.12], [-0.8, -0.12], [-0.95, -0.3], [-2, -0.3], [-2, -0.62], [-0.5, -0.62], [0.1, -0.3]], 0.12, M.tin, 0.02));
      if (end === 'faston') g.add(at(rb(1.5, 0.95, 0.3, 0.1, M.tin), -0.8, 0, 0), at(bx(0.06, 0.62, 0.12, M.ink), -1.56, 0, 0));
      return g;
    };
    const big = lug(0.78, 0.62, M.tin, true);
    const g = G(
      lay(G(big, at(cx(0.92, 7.4, M.black, 64), 7.8, 0, 0.48), at(cx(0.98, 2.4, M.red, 64), 4.6, 0, 0.48)), 0.22, -1.6, -2.4), lay(lug(0.66, 0.55), 0.22, -5.2, 1.4), lay(lug(0.48, 0.42), 0.22, -1.2, 2.4), lay(lug(0.36, 0.34), 0.22, 2, 3),
      lay(sc(ins(M.red, 'faston'), 1.25), 0.3, -4.6, 5.6), lay(sc(ins(M.blu, 'catal'), 1.35), 0.3, 0.2, 6), lay(sc(ins(M.yel, 'halka'), 1.5), 0.3, 6.2, 5.2),
    );
    return { o: g, dir: [0.05, 1, 0.85], fill: 0.94 };
  },
  'kollu-klemens': () => {
    const wago = (n, open = -1) => {
      const p = 1.9;
      const W = n * p + 0.4;
      const inn = P(0xdbe3ea, 0.35, 0, { clearcoat: 0.5 });
      const g = G(at(rb(W - 0.16, 1.5, 5.2, 0.2, inn), 0, 0.93, 0), at(rb(W - 0.16, 2.1, 1.5, 0.2, inn), 0, 1.22, 1.85), at(rb(W - 0.3, 1.5, 0.12, 0.05, P(0xe6ecf2, 0.4, 0, { transparent: true, opacity: 0.75 })), 0, 1.2, 2.72), at(bx(W - 0.5, 0.14, 3.6, M.tin), 0, 0.5, -0.2));
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * p;
        g.add(at(cz(0.6, 0.06, M.ink, 40), x, 1.15, 2.76), at(tor(0.62, 0.09, P(0xeef3f7, 0.3)), x, 1.15, 2.78), at(rb(1.1, 0.9, 1.5, 0.1, M.zinc), x, 1.05, 0.7));
        const lv = G(at(rb(1.62, 0.34, 4.1, 0.16, M.org), 0, 0.1, -1.9), at(rb(1.62, 0.6, 0.7, 0.2, M.org), 0, 0.02, -0.1), at(rb(1.2, 0.12, 0.5, 0.05, P(0xc95608, 0.5)), 0, 0.28, -3.3));
        g.add(at(lv, x, 1.95, 1.15, i === open ? 1.45 : 0.02));
      }
      return g;
    };
    const a = wago(3, 1);
    const wires = [-1.9, 0, 1.9].map((x, i) => core([[x + (i - 1) * 0.8, 1.0, 9.4], [x + (i - 1) * 0.3, 1.2, 6.6], [x, 1.15, i === 1 ? 4.7 : 2.9]], 0.46, M.brown, i === 1 ? { bare: 1.5, rc: 0.26 } : { bare: 0.5, rc: 0.26 }));
    const s = (o, x, z, ry) => at(o, x, 0, z, 0, ry);
    return { o: G(s(G(a, wires), -4.4, 0, 0.35), s(wago(5), 6.6, -5.2, -0.1), s(wago(2), 5.6, 4.4, -0.3)), dir: [0.05, 0.75, 1], fill: 0.95 };
  },
  'sira-klemens': () => {
    const n = 10;
    const g = G();
    const pe = P(0xf1f2ef, 0.42, 0, { clearcoat: 0.3 });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 1.5;
      g.add(at(rb(1.36, 1.5, 3.4, 0.25, pe), x, 0.85, 0), [-1, 1].map((k) => [at(cy(0.56, 0.6, 0.6, pe, 40), x, 1.75, k * 0.95), at(cy(0.42, 0.42, 0.02, M.ink, 32), x, 2.055, k * 0.95), at(at(screw(0.38, 'sl', M.brass, 0.5 + i * 0.7 + k), 0, 0, 0, -H), x, 1.98, k * 0.95), at(cz(0.5, 0.05, M.brass, 32), x, 0.85, k * 1.71), at(cz(0.36, 0.07, M.ink, 32), x, 0.85, k * 1.715)]));
      if (i < n - 1) g.add(at(rb(0.4, 0.5, 1.5, 0.1, pe), x + 0.75, 0.5, 0), at(cy(0.24, 0.24, 0.03, M.ink, 24), x + 0.75, 0.77, 0));
    }
    const ws = [[0, M.brown], [1, M.cblue], [2, M.pen]].map(([i, m]) => {
      const x = (i - (n - 1) / 2) * 1.5;
      return core([[x - 1.6 + i * 0.5, 0.5, 8], [x - 0.6 + i * 0.2, 0.7, 5], [x, 0.85, 2.3]], 0.38, m, { bare: 0.7, rc: 0.24 });
    });
    return { o: at(G(g, ws), 0, 0, 0, 0, 0.3), dir: [0.05, 0.85, 1], fill: 0.95 };
  },
  'ray-klemens': () => {
    const pf = [[-2.6, 0], [2.6, 0], [2.6, 2.4], [1.75, 3.4], [0.95, 3.4], [0.85, 4.2], [-0.85, 4.2], [-0.95, 3.4], [-1.75, 3.4], [-2.6, 2.4]];
    const w = 0.92;
    const yg = P(0xffffff, 0.45, 0, { map: tex(4, 64, (x) => {
      x.fillStyle = '#2f9240';
      x.fillRect(0, 0, 4, 64);
      x.fillStyle = '#f3c71d';
      x.fillRect(0, 20, 4, 24);
    }, 1, 0.24) });
    const blk = (m, t) => {
      const b = xt(pf, w - 0.04, m, 0.05);
      b.rotation.y = -H;
      return G(b, [-1, 1].map((k) => [at(at(thole(0.32, 'sl'), 0, 0, 0, -H), 0, 3.4, k * 1.35), at(rb(0.62, 0.72, 0.05, 0.02, M.ink), 0, 1.5, k * 2.6), at(bx(0.5, 0.2, 0.06, M.zinc), 0, 1.24, k * 2.61)]), at(rb(w - 0.14, 0.12, 0.85, 0.04, C.white), 0, 4.22, 0), at(label(t, 0.7, 0.62, 0, 0, 0), 0, 4.29, 0, -H));
    };
    const stop = () => G(at(rb(0.95, 3.4, 4, 0.2, M.lgrey), 0, 1.7, 0), at(at(screw(0.34), 0, 0, 0, -H), 0, 3.4, 0));
    const list = [[M.lgrey, '1'], [M.lgrey, '2'], [M.lgrey, '3'], [M.lgrey, '4'], [M.lgrey, '5'], [M.cblue, 'N'], [M.cblue, 'N'], [yg, '⏚'], [yg, '⏚']];
    const g = G(at(stop(), -4.7, 0, 0), at(stop(), 4.75, 0, 0));
    list.forEach(([m, t], i) => g.add(at(blk(m, t), (i - 4) * w, 0, 0)));
    // ray masada yatar
    g.add(at(bx(17, 0.12, 2.5, M.zinc), 0, -0.95, 0), [-1, 1].map((k) => [at(bx(17, 0.12, 0.6, M.zinc), 0, -0.1, k * 1.5), at(bx(17, 0.9, 0.12, M.zinc), 0, -0.52, k * 1.25)]), at(at(pr(17, 0.8, (x, W, h) => {
      x.fillStyle = '#1b1f28';
      for (let i = 0; i < 7; i++) {
        rr(x, 0.6 + i * 2.5, 0.05, 1.5, h - 0.1, 0.3);
        x.fill();
      }
    }), 0, 0, 0, -H), 0, -0.88, 0));
    const ws = [[0, M.brown], [1, M.black], [2, M.cgrey], [5, M.cblue], [7, M.pen]].map(([i, m], j) => {
      const x = (i - 4) * w;
      return tel([[x, 1.5, 2.5], [x, 1.5, 3.6], [x + (j - 2) * 0.16, 0.3, 5.4], [x + (j - 2) * 0.5, -0.6, 8]], 0.27, m);
    });
    return { o: at(G(g, ws), 0, 0, 0, 0, 0.4), dir: [0.05, 0.72, 1], fill: 0.95 };
  },
  buat: () => {
    const om = P(0xef8a2a, 0.5, 0, { clearcoat: 0.15 });
    const W = 11;
    const D = 5;
    const wl = 0.35;
    const g = G(at(rb(W, W, wl, 0.15, om), 0, 0, -D), [-1, 1].map((k) => [at(rb(wl, W, D, 0.12, om), k * (W / 2 - wl / 2), 0, -D / 2), at(rb(W, wl, D, 0.12, om), 0, k * (W / 2 - wl / 2), -D / 2)]));
    for (const [x, y] of [[-1, -1], [1, 1]]) g.add(at(cz(0.7, D * 0.9, om, 32), x * (W / 2 - 0.9), y * (W / 2 - 0.9), -D / 2), at(screw(0.34), x * (W / 2 - 0.9), y * (W / 2 - 0.9), -0.24));
    // çıkarılabilir boru girişleri
    for (const x of [-2.8, 2.8]) g.add(at(tor(1.05, 0.08, P(0xc96c16, 0.5)), W / 2 + 0.01, x, -2.6, 0, H), at(cx(0.95, 0.04, P(0xd97a20, 0.5)), W / 2, x, -2.6));
    const pipe = P(0xc9ccd2, 0.55, 0, { side: THREE.DoubleSide });
    g.add(flexPipe([[-9.6, 2.4, -2.6], [-7.4, 2.4, -2.6], [-4.8, 2.4, -2.6]], 1.1, pipe, 12), flexPipe([[-2.4, 9.4, -2.6], [-2.4, 7.2, -2.6], [-2.4, 4.8, -2.6]], 1.1, pipe, 12));
    const con = (n) => {
      const q = G(at(rb(n * 0.62 + 0.2, 1.8, 0.8, 0.12, glass(0xcfe0ee, 0.5)), 0, 0, 0), range(n, (i) => at(rb(0.5, 1.3, 0.2, 0.08, M.org), (i - (n - 1) / 2) * 0.62, 0.1, 0.44)));
      return q;
    };
    [[M.cblue, 0.6, 2.4], [M.pen, 0.2, -0.2], [M.brown, 0.8, -2.8]].forEach(([m, x, y], i) => {
      g.add(at(con(3), x + 1.6, y, -1.0, 0, 0, H), tube([[-4.8, 2.4 + (i - 1) * 0.4, -2.6], [-3.4, 2.0 + (i - 1) * 0.5, -2.2], [-2.2, y + 0.7, -1.2], [x - 0.6, y + 0.4, -1], [x + 0.8, y + 0.5, -1]], 0.24, m), tube([[-2.4 + (i - 1) * 0.4, 4.8, -2.6], [-2.0 - i * 0.3, 3.4, -2.6], [-1.8 - i * 0.3, y + 0.4, -2.2], [x - 0.5, y - 0.5, -1.3], [x + 0.8, y - 0.4, -1]], 0.24, m));
    });
    const lid = G(at(rb(W + 1, W + 1, 0.5, 0.3, C.white), 0, 0, 0), at(rb(W - 0.2, W - 0.2, 0.3, 0.3, C.white), 0, 0, 0.18), [[-1, -1], [1, 1]].map(([x, y]) => at(screw(0.36), x * (W / 2 - 0.9), y * (W / 2 - 0.9), 0.32)));
    return { o: G(stand(g, -4, 0, 0.12, -0.05), stand(lid, 9.8, -1.6, -0.3, -0.12)), dir: [0.05, 0.25, 1], fill: 0.95 };
  },
  kasa: () => {
    const cup = (m, dry) => {
      const g = G(lzz([[3.0, 0], [3.05, -4.2], [2.9, -4.4], [0, -4.4]].map(([r, y]) => [r, y]), m), lzz([[2.98, 0], [3.35, 0], [3.35, 0.16], [2.78, 0.16], [2.78, -4.1], [0, -4.1]], P(m.color.getHex(), 0.6, 0, { side: THREE.DoubleSide })));
      for (const a of [0, PI / 2, PI, PI * 1.5]) if (!dry || a === 0 || a === PI) g.add(at(cz(0.42, 1.4, m, 24), Math.cos(a) * 2.72, Math.sin(a) * 2.72, -0.6), at(cz(0.16, 0.05, M.ink, 16), Math.cos(a) * 2.72, Math.sin(a) * 2.72, 0.13));
      for (const x of [-1, 1]) g.add(at(cz(0.72, 0.05, P(new THREE.Color(m.color).multiplyScalar(0.72).getHex(), 0.6), 40), x * 1.0, 0, -4.06), at(tor(0.72, 0.05, m), x, 0, -4.04));
      for (const x of [-1, 1]) g.add(at(screw(0.3), x * 2.72, 0, 0.14));
      if (dry) for (const y of [-1, 1]) g.add(at(rb(0.7, 0.9, 0.16, 0.05, M.zinc), 0, y * 3.35, -1.7), at(rb(0.6, 0.14, 1.5, 0.05, M.zinc), 0, y * 2.96, -1.3), at(screw(0.32), 0, y * 2.6, 0.14));
      return g;
    };
    const om = P(0xef8a2a, 0.5, 0, { clearcoat: 0.15 });
    const bm = P(0x3a78d8, 0.5, 0, { clearcoat: 0.15 });
    const dbl = G(at(cup(om), -3.55, 0, 0), at(cup(om), 3.55, 0, 0), at(rb(1.0, 2, 1.2, 0.2, om), 0, 0, -0.8));
    return { o: G(stand(dbl, -4.4, 0, 0.38, -0.12), stand(cup(bm, true), 7.4, 1.6, -0.45, -0.12)), dir: [0.05, 0.42, 1], fill: 0.95 };
  },
  rakor: () => {
    const gm = P(0xb9bec4, 0.5, 0, { clearcoat: 0.15 });
    const th = (r, L, m) => G(at(cx(r, L, m, 64), 0, 0, 0), range(Math.round(L / 0.3), (i) => at(tor(r, 0.09, m), -L / 2 + 0.15 + i * 0.3, 0, 0, 0, H - 0.05)));
    const nut = G(at(xt(holed(poly(range(6, (i) => [Math.cos((i * PI) / 3) * 2.35, Math.sin((i * PI) / 3) * 2.35])), [0, 0, 1.52]), 0.9, gm, 0.1), 0, 0, 0, 0, H), 0);
    const body = G(at(th(1.5, 1.9, gm), -1.6, 0, 0), at(cx(2.35, 1, gm, 6), -0.2, 0, 0), at(cx(2.1, 0.14, M.soft), -0.76, 0, 0), at(th(1.55, 1.3, gm), 0.9, 0, 0), range(10, (i) => {
      const a = (i / 10) * 2 * PI;
      return at(rb(1.1, 0.24, 0.66, 0.08, gm), 2.0, Math.sin(a) * 1.18, Math.cos(a) * 1.18, H - a + H);
    }), at(cx(0.9, 0.05, M.ink), 2.4, 0, 0));
    const seal = G(at(cx(1.12, 1.2, M.soft, 64), 0, 0, 0), at(cx(0.72, 1.22, P(0x0f1114, 0.8)), 0.01, 0, 0), at(tor(1.12, 0.1, M.soft), 0.5, 0, 0, 0, H));
    const dome2 = G(lx([[1.25, 1.5], [1.7, 1.1], [2.1, 0.2], [2.2, -0.2]], gm), at(cx(2.3, 1.2, gm, 6), -0.7, 0, 0), at(cx(1.7, 0.05, M.ink), -1.3, 0, 0), at(cx(1.2, 0.05, M.ink), 1.5, 0, 0));
    const ex2 = G(at(nut, -7.6, 0, 0), at(body, -3.6, 0, 0), at(seal, 0.6, 0, 0), at(dome2, 3.8, 0, 0));
    const done = G(at(th(1.5, 1.9, gm), -1.6, 0, 0), at(nut.clone(), -1.5, 0, 0), at(cx(2.35, 1, gm, 6), -0.2, 0, 0), at(dome2.clone(), 1.6, 0, 0), at(cx(1.0, 8, M.black, 64), 5.4, 0, 0), at(cx(1.0, 1.4, M.black, 64), -3, 0, 0), [M.brown, M.cblue, M.pen].map((m, i) => core([[-3.4, (i === 1 ? 0.4 : -0.25), (i - 1) * 0.5], [-4.6, i === 1 ? 0.4 : -0.25, (i - 1) * 0.6], [-6.4, 0, (i - 1) * 1.1]], 0.32, m, { bare: 0.9, rc: 0.18 })));
    return { o: G(at(ex2, 0, 2.3, 0, 0, 0.3), at(done, -0.6, 2.3, 7.2, 0, 0.3)), dir: [0.05, 0.75, 1], fill: 0.95 };
  },
  makaron: () => {
    const sleeve = (m, r, L) => {
      const d = P(m.color.getHex(), 0.5, 0, { side: THREE.DoubleSide, clearcoat: 0.15 });
      return G(at(new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 48, 1, true).rotateZ(H), d)), at(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r * 0.86, L, 48, 1, true).rotateZ(H), d)), [-1, 1].map((k) => at(tor(r * 0.93, r * 0.07, d), (k * L) / 2, 0, 0, 0, H)));
    };
    const cs = [[M.red, 0.95], [M.yel, 0.85], [M.grn, 0.75], [M.blu, 0.65], [M.black, 0.55]];
    let z = -5.4;
    const g = G(cs.map(([m, r], i) => {
      z += r + 0.25;
      const o = at(sleeve(m, r, 9), -1 + i * 0.5, r, z);
      z += r;
      return o;
    }));
    // büzüştürülmüş ek: iki ucu iletken, ortası makaron
    const j = G(at(cx(0.5, 6, M.brown), -7, 0, 0), at(cx(0.5, 6, M.brown), 7, 0, 0), lx([[0.5, -4.4], [0.62, -4.3], [0.62, -2.3], [0.86, -1.6], [0.86, 1.6], [0.62, 2.3], [0.62, 4.3], [0.5, 4.4]], M.soft, false));
    const k = G(at(cx(0.42, 5.6, M.cblue), -5.4, 0, 0), at(cx(0.42, 5.6, M.cblue), 5.4, 0, 0), at(cx(0.27, 6, M.cu), 0, 0, 0), at(cx(0.42, 1.6, M.tin), 0, 0, 0), at(sleeve(M.red, 0.8, 4.4), 4.8, 0.2, 0));
    return { o: at(G(g, at(k, 0, 0.72, z + 2), at(j, 0, 0.88, z + 4.6)), 0, 0, 0, 0, 0.16), dir: [0.05, 0.85, 1], fill: 0.95 };
  },

  // ---------------------------------------------------------------- koruma
  'sigorta-1k': () => dinShot(mcb(1, 'B16'), 7),
  'sigorta-3k': () => dinShot(mcb(3, 'C32', { lever: M.blu }), 12, { dir: [0.55, 0.28, 1] }),
  'kakr-2k': () => dinShot(G(rcd(2, [['KAÇAK AKIM RÖLESİ', 0.5, 0.42, 0.29, 'center'], ['40 A', 0.05, 3.5, 0.5], ['I∆n 30 mA', 0.05, 4.05, 0.44], ['230 V~', 0.6, 3.5, 0.36]]), at(sc(waveMark(), 0.85), 0.97, -0.62, 0.016)), 9),
  'kakr-4k': () => dinShot(G(rcd(4, [['KAÇAK AKIM RÖLESİ', 0.5, 0.52, 0.42, 'center'], ['63 A', 0.05, 3.55, 0.56], ['I∆n 300 mA', 0.05, 4.15, 0.5], ['400 V~', 0.44, 3.55, 0.4]]), at(waveMark(), 2.4, -1.5, 0.016), at(pr(1.9, 1.5, (x, w, h) => {
    x.strokeStyle = TX;
    x.lineWidth = 0.04;
    for (let i = 0; i < 4; i++) {
      x.beginPath();
      x.moveTo(0.25 + i * 0.42, 0.05);
      x.lineTo(0.25 + i * 0.42, 0.45);
      x.lineTo(0.1 + i * 0.42, 0.75);
      x.moveTo(0.25 + i * 0.42, 0.75);
      x.lineTo(0.25 + i * 0.42, h);
      x.stroke();
    }
    x.beginPath();
    x.ellipse(0.88, 1.1, 0.8, 0.16, 0, 0, 7);
    x.stroke();
  }), 2.35, 0.5, 0.016), ['1', '3', '5', 'N'].map((t, i) => label(t, 0.5, 0.34, (i - 1.5) * 1.77 + 0.6, 2.75, -2.18)), ['2', '4', '6', 'N'].map((t, i) => label(t, 0.5, 0.34, (i - 1.5) * 1.77 + 0.6, -2.75, -2.18))), 13, { dir: [0.5, 0.26, 1] }),
  rcbo: () => {
    const g = G(dinBody(3.54), G(terms([-0.89, 0.89])), at(toggle(1.05, M.blu, 0.3), -0.89, 0, 0), at(rb(0.98, 0.98, 0.14, 0.05, M.ink), 0.86, 0.5, 0.02), at(rb(0.8, 0.8, 0.5, 0.14, M.yel), 0.86, 0.5, 0.16), label('T', 0.6, 0.6, 0.86, 0.5, 0.42, { c: '#1a1a1a', w: 800 }), at(pr(3.4, 4.4, (x, w, h) => {
      word(x, 'B16', 0.3, 0.75, 0.66, TX, 'left', 800);
      word(x, 'I∆n 30 mA', 1.62, 0.7, 0.35, TX);
      word(x, '230 V~', 0.3, 3.75, 0.36, TX);
      x.strokeStyle = TX;
      x.lineWidth = 0.035;
      x.strokeRect(0.3, 3.92, 0.68, 0.3);
      word(x, '6000', 0.64, 4.16, 0.24, TX, 'center');
      word(x, 'L', 1.95, 3.2, 0.42, TX);
      word(x, 'N', 2.7, 3.2, 0.42, TX);
    }), 0, 0, 0.014), at(waveMark(), 0.95, -1.7, 0.016), label('N', 0.5, 0.36, 1.45, 2.75, -2.18, { c: '#1f56c4' }), label('N', 0.5, 0.36, 1.45, -2.75, -2.18, { c: '#1f56c4' }));
    return dinShot(g, 9);
  },
  parafudr: () => {
    const g = G();
    ['L1', 'L2', 'L3', 'N'].forEach((t, i) => {
      const x = (i - 1.5) * 1.79;
      g.add(at(G(dinBody(1.79, M.dinG, { nose: 2.5 }), at(rb(1.62, 4.5, 2.6, 0.22, i === 3 ? P(0x2b6fd8, 0.45) : P(0xd8453a, 0.45)), 0, 0, -0.55), at(pr(1.5, 4.3, (c, w, h) => {
        word(c, t, w / 2, 0.75, 0.62, '#fff', 'center');
        word(c, 'T2', w / 2, 3.2, 0.52, '#fff', 'center');
        word(c, 'Uc 275 V~', w / 2, 3.7, 0.25, '#fff', 'center');
      }), 0, 0, 0.77), at(rb(0.86, 0.62, 0.1, 0.05, M.ink), 0, 0.5, 0.76), at(rb(0.7, 0.46, 0.1, 0.04, lit(0x35d46a, 0.7, 0x35d46a)), 0, 0.5, 0.79), at(rb(1.0, 0.3, 0.5, 0.1, M.lgrey), 0, 2.42, 0.2), at(rb(1.0, 0.3, 0.5, 0.1, M.lgrey), 0, -2.42, 0.2)), x, 0, 0));
    });
    g.add(G(terms(range(4, (i) => (i - 1.5) * 1.79), { dn: 0 })), G(terms([-0.9, 0.9], { up: 0 })), label('⏚', 0.7, 0.6, 0, -3.3, -2.18, { c: '#2c8a45' }));
    return dinShot(g, 13, { dir: [0.55, 0.28, 1] });
  },
  'nh-sigorta': () => {
    const fuse = () => {
      const g = G(at(rb(4.8, 3, 3.4, 0.4, CER), 0, 0, 0));
      for (const k of [-1, 1]) g.add(at(rb(0.22, 3.3, 3.6, 0.08, M.steel), k * 2.45, 0, 0), at(warp(bx(1.7, 0.45, 1.5, M.tin), (v) => { if (v.x * k > 0.5) v.y *= 0.55; }), k * 3.4, 0, 0).rotateX(H), at(rb(0.5, 0.16, 1.3, 0.05, M.steel), k * 2.62, 1.75, 0), at(rb(0.16, 0.5, 1.3, 0.05, M.steel), k * 2.9, 1.92, 0), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => at(cx(0.16, 0.06, M.zinc, 20), k * 2.58, y * 1.2, z * 1.3)));
      g.add(at(rb(0.5, 0.36, 0.06, 0.05, M.red), 1.9, 1.05, 1.71), at(pr(4, 2.7, (x, w, h) => {
        x.fillStyle = '#23406f';
        rr(x, 0.05, 0.05, w - 1, 0.72, 0.1);
        x.fill();
        word(x, 'NH00   gG', 0.25, 0.6, 0.52, '#fff');
        word(x, '63 A', 0.1, 1.72, 0.92, TX, 'left', 800);
        word(x, '500 V~', 0.1, 2.38, 0.46, TX);
        x.strokeStyle = TX;
        x.lineWidth = 0.05;
        x.strokeRect(2.7, 1.4, 1.1, 0.4);
        x.beginPath();
        x.moveTo(2.4, 1.6);
        x.lineTo(3.95, 1.6);
        x.stroke();
      }), -0.3, -0.05, 1.715));
      return g;
    };
    return { o: G(stand(fuse(), -1.4, 2.6, 0.3), stand(at(fuse(), 0, 0, 0, 0, 0, H), 5.6, -2.4, -0.45)), dir: [0.05, 0.42, 1], fill: 0.95 };
  },
  'buson-sigorta': () => {
    const thr = (r, L, n, m) => G(at(cy(r, r, L, m, 64), 0, L / 2, 0), range(n, (i) => at(tor(r + 0.02, 0.13, m), 0, 0.2 + i * ((L - 0.3) / n), 0, H + 0.05)));
    const cap = G(at(thr(1.32, 1.5, 4, M.brass), 0, 0, 0), at(lz([[1.4, 1.4], [1.95, 1.6], [2.05, 2.0], [1.95, 3.5], [1.7, 4.1], [1.0, 4.2]], CER), 0, 0, 0), at(cy(1.02, 1.02, 0.06, glass(0xcfe6f7, 0.6)), 0, 4.2, 0), at(cy(1.0, 1.0, 0.03, P(0x5a5f68, 0.6)), 0, 4.12, 0), at(cy(0.32, 0.32, 0.05, M.yel), 0, 4.16, 0), at(tor(1.02, 0.06, M.brass), 0, 4.22, 0, H), range(16, (i) => at(rb(0.16, 1.6, 0.2, 0.06, CER), Math.sin((i / 16) * 2 * PI) * 2.0, 2.7, Math.cos((i / 16) * 2 * PI) * 2.0, 0, (i / 16) * 2 * PI)));
    const bottle = () => G(lz([[0.62, 0.3], [0.66, 1.2], [0.95, 1.6], [1.12, 1.9], [1.12, 4.3], [1.0, 4.5]], CER), at(cy(0.6, 0.55, 0.4, M.brass), 0, 0.2, 0), at(cy(1.0, 1.05, 0.4, M.brass), 0, 4.65, 0), at(cy(0.36, 0.36, 0.08, M.yel), 0, 4.88, 0), at(wrapY(1.12, 2.3, 2.1, (x, w, h) => {
      word(x, '25 A', w / 2, 0.75, 0.72, TX, 'center', 800);
      word(x, 'gG', w / 2, 1.32, 0.46, TX, 'center');
      word(x, '500 V~', w / 2, 1.85, 0.4, TX, 'center');
    }, 0.1), 0, 3.05, 0));
    const base = G(at(rb(5.4, 3.4, 5.4, 0.5, CER), 0, 1.7, 0), at(lz([[2.35, 0], [2.35, 1.35], [1.8, 1.35], [1.74, 0]], CER), 0, 3.35, 0), at(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 2.2, 56, 1, true), P(0xdcb65c, 0.3, 1, { side: THREE.DoubleSide })), 0, 3.75, 0), at(cy(1.7, 1.7, 0.05, P(0x33302a, 0.8)), 0, 3.42, 0), range(4, (i) => at(tor(1.68, 0.07, M.brass), 0, 3.65 + i * 0.26, 0, H + 0.05)), at(tor(0.75, 0.2, P(0xe0b52a, 0.4)), 0, 3.5, 0, H), [-1, 1].map((k) => at(at(screw(0.36, 'sl', M.brass), 0, 0, 0, -H), k * 2.1, 3.42, 2.1)));
    return { o: G(at(base, -6, 0, -0.6, 0, 0.35), at(bottle(), 0, 0, 0.6), at(cap, 5.4, 0, 0.4), at(bottle(), 1.6, 1.12, 5, 0, 0.3, H - 0.001)), dir: [0.05, 0.62, 1], fill: 0.95 };
  },
  'silindirik-sigorta': () => {
    const fus = (k = 1) => sc(G(at(cx(0.5, 2.0, CER, 48), 0, 0, 0), [-1, 1].map((q) => [at(cx(0.52, 0.95, M.tin, 48), q * 1.42, 0, 0), at(tor(0.52, 0.02, M.burn), q * 0.95, 0, 0, 0, H)]), at(wrapX(0.5, 1.9, 0.8, (x, w, h) => {
      word(x, 'gG 16 A', w / 2, 0.38, 0.36, TX, 'center', 800);
      word(x, '10x38  500 V~', w / 2, 0.68, 0.2, TX, 'center');
    }, 0.45), 0, 0, 0)), k);
    const holder = (open) => {
      const g = G(dinBody(1.77, M.din, { nose: 2.3 }), G(terms([0])));
      const d = G(at(rb(1.56, 4.3, 1.5, 0.16, M.dinG), 0, 2.15, -0.35), at(rb(1.3, 0.5, 0.7, 0.14, M.charcoal), 0, 4.1, 0.6), at(rb(0.8, 0.3, 0.1, 0.05, lit(0xff5a3a, 0.25, 0xb8463a)), 0, 2.9, 0.42), open ? at(at(fus(), 0, 0, 0, 0, 0, H), 0, 2.2, -1.25) : null, open ? [-1, 1].map((q) => at(rb(1.1, 0.3, 0.9, 0.06, M.dinG), 0, 2.2 + q * 1.85, -1.3)) : null);
      g.add(at(d, 0, -2.15, open ? 0.25 : 0.42, open ? 0.95 : 0), label('32 A', 1.2, 0.42, 0, -1.2, open ? 0.02 : 0.5));
      if (open) g.add(at(rb(1.3, 3.7, 0.1, 0.05, M.ink), 0, 0.2, 0.01));
      return g;
    };
    const h = G(at(holder(false), -1.8, 0, 0), at(holder(true), 0, 0, 0), at(holder(false), 1.8, 0, 0));
    const s = G(rail(11), h);
    return { o: G(at(s, -3.4, 4.2, 0), at(fus(1.7), 4.6, 0.88, 0.6, 0, 0.25), at(fus(1.7), 3.6, 0.88, 3.6, 0, 0.45)), dir: [0.55, 0.42, 1], fill: 0.95 };
  },
  mccb: () => {
    const bm = P(0x474d59, 0.48, 0, { clearcoat: 0.2 });
    const g = G(at(rb(10.5, 9.4, 8, 0.35, bm), 0, 0, -4.4), at(rb(10.5, 13.4, 5.4, 0.35, bm), 0, 0, -5.8), at(rb(9.6, 5.2, 1, 0.3, P(0x5a616e, 0.48)), 0, 0, -0.35));
    for (const x of [-3.5, 0, 3.5]) for (const k of [-1, 1]) g.add(at(rb(2.4, 1.9, 0.3, 0.1, M.ink), x, k * 5.7, -3.1), at(rb(1.9, 1.7, 0.4, 0.08, M.tin), x, k * 5.75, -3.05), at(screw(0.62, 'hex', M.steel), x, k * 5.6, -2.7), at(rb(1.9, 1.2, 0.35, 0.06, M.tin), x, k * 7.1, -3.6));
    for (const x of [-1.75, 1.75]) for (const k of [-1, 1]) g.add(at(rb(0.25, 2.2, 3.4, 0.08, bm), x, k * 5.7, -2.6));
    g.add(at(rb(2.4, 4.4, 0.2, 0.1, M.ink), 0, 0, 0.12), at(rb(1.5, 1.1, 2.2, 0.3, M.black), 0, 0.85, 0.95, -0.35), label('I  ON', 1.4, 0.42, 0, 1.72, 0.24, { c: '#fff' }), label('O  OFF', 1.5, 0.42, 0, -1.68, 0.24, { c: '#fff' }), at(cz(0.34, 0.3, M.yel), 3.9, -1.7, 0.2), label('TEST', 1.1, 0.36, 3.9, -1.1, 0.17, { c: '#fff' }), at(pr(3.1, 4, (x, w, h) => {
      x.fillStyle = '#eef0f3';
      rr(x, 0, 0, w, h, 0.15);
      x.fill();
      word(x, '125 A', 0.25, 0.95, 0.86, TX, 'left', 800);
      word(x, '3P  400 V~', 0.25, 1.6, 0.46, TX);
      word(x, '50/60 Hz', 0.25, 2.2, 0.42, TX);
      word(x, 'Icu 25 kA', 0.25, 2.8, 0.46, TX);
      word(x, 'IEC 60947-2', 0.25, 3.45, 0.4, TX);
    }), -3.05, 0, 0.16), at(cz(0.62, 0.25, M.lgrey), 3.4, 1.2, 0.2), at(bx(0.9, 0.12, 0.04, M.ink), 3.4, 1.2, 0.34, 0, 0, 0.6), label('Ir', 0.6, 0.45, 4.35, 1.2, 0.17, { c: '#fff' }), [-4.7, 4.7].map((x) => [-4.3, 4.3].map((y) => at(screw(0.28), x, y, -0.4))));
    return { o: g, dir: [0.55, 0.3, 1], fill: 0.95 };
  },
  'motor-koruma': () => {
    const g = G(dinBody(4.5, M.din, { nose: 2.6, h: 4.6 }), G(terms([-1.4, 0, 1.4], { y: 3.6, h: 4.6, r: 0.4 })));
    ['1L1', '3L2', '5L3'].forEach((t, i) => g.add(label(t, 0.9, 0.36, -1.4 + i * 1.4, 2.92, -2.18)));
    ['2T1', '4T2', '6T3'].forEach((t, i) => g.add(label(t, 0.9, 0.36, -1.4 + i * 1.4, -2.92, -2.18)));
    g.add(at(rb(4.1, 4.9, 0.4, 0.15, P(0xf6f6f3, 0.42)), 0, 0, 0.08), at(cz(1.25, 0.2, M.ink), -0.3, 0.55, 0.3), at(cz(1.15, 0.5, M.charcoal), -0.3, 0.55, 0.5), at(rb(0.55, 2.15, 0.7, 0.2, M.charcoal), -0.3, 0.55, 0.9), at(bx(0.1, 0.7, 0.02, C.white), -0.3, 1.2, 1.26), label('I', 0.4, 0.44, -0.3, 2.12, 0.3, { w: 800 }), label('O', 0.44, 0.44, 1.4, 0.75, 0.3, { w: 800 }), at(cz(0.6, 0.3, P(0xc3c8ce, 0.5)), 1.05, -1.55, 0.32), at(bx(0.85, 0.12, 0.05, M.ink), 1.05, -1.55, 0.48, 0, 0, 0.7), label('2,5 – 4 A', 1.9, 0.6, -0.85, -1.55, 0.3, { w: 800 }), at(rb(0.5, 0.36, 0.2, 0.08, M.red), 1.55, -0.55, 0.3), label('TEST', 0.8, 0.26, 1.45, -0.18, 0.3));
    return dinShot(g, 11, { dir: [0.6, 0.3, 1] });
  },
  'gerilim-koruma': () => {
    const g = G(dinBody(3.54), G(terms([-0.89, 0.89])), at(rb(3.1, 1.75, 0.16, 0.12, M.ink), 0, 0.75, 0.02), at(scr(2.8, 1.45, (x, w, h) => {
      x.fillStyle = '#0a0d12';
      x.fillRect(0, 0, w, h);
      seg7(x, '230', 0.22, 0.25, 0.95, '#ff4a35');
      word(x, 'V', 2.4, 1.18, 0.5, '#ff4a35');
    }, 1.2), 0, 0.75, 0.11), at(rb(0.72, 0.5, 0.24, 0.1, M.grey), -0.95, -0.75, 0.08), at(rb(0.72, 0.5, 0.24, 0.1, M.grey), 0, -0.75, 0.08), at(rb(0.72, 0.5, 0.24, 0.1, M.blu), 0.95, -0.75, 0.08), label('▲', 0.4, 0.34, -0.95, -0.75, 0.21, { c: '#fff' }), label('▼', 0.4, 0.34, 0, -0.75, 0.21, { c: '#fff' }), label('SET', 0.6, 0.28, 0.95, -0.75, 0.21, { c: '#fff' }), at(sp(0.13, lit(0x35e06a, 1.8)), -1.3, -1.4, 0.03), at(pr(3.3, 0.9, (x, w, h) => {
      word(x, 'ÇIKIŞ', 0.68, 0.28, 0.28, TX);
      word(x, 'GERİLİM KORUMA', w / 2, 0.72, 0.34, TX, 'center', 800);
    }), 0, -1.68, 0.014), label('L', 0.4, 0.36, -0.3, 2.75, -2.18), label('N', 0.4, 0.36, 1.45, 2.75, -2.18, { c: '#1f56c4' }), label('L', 0.4, 0.36, -0.3, -2.75, -2.18), label('N', 0.4, 0.36, 1.45, -2.75, -2.18, { c: '#1f56c4' }));
    return dinShot(g, 9);
  },

  // ---------------------------------------------------------------- anahtar, priz
  'adi-anahtar': () => ({ o: G(stand(mech([[-1.5, 1.55, 'L', M.brown], [1.5, 1.55, '1', M.black]], sym((L, o) => {
    L([0.5, 0.5], [1.5, 0.5], [2.6, 0.14]);
    L([2.7, 0.5], [3.7, 0.5]);
    o(1.5, 0.5);
    o(2.7, 0.5);
  })), -4.8, 1, 0.28), stand(G(frame(), rocker(1)), 5.2, -1, -0.32)), dir: [0.02, 0.22, 1], fill: 0.94 }),
  komutator: () => ({ o: G(stand(mech([[-1.5, 1.55, 'L', M.brown], [1.5, 1.55, '1', M.black], [1.5, -1.55, '2', M.cgrey]], sym((L, o) => {
    L([0.3, 0.5], [1.4, 0.5], [1.4, 0.25], [2.4, 0.06]);
    L([1.4, 0.5], [1.4, 0.75], [2.4, 0.56]);
    L([2.6, 0.25], [3.8, 0.25]);
    L([2.6, 0.78], [3.8, 0.78]);
    o(1.4, 0.5);
    o(2.6, 0.25);
    o(2.6, 0.78);
  })), -4.8, 1, 0.28), stand(G(frame(), rocker(2)), 5.2, -1, -0.32)), dir: [0.02, 0.22, 1], fill: 0.94 }),
  vavien: () => ({ o: G(stand(mech([[-1.5, 1.55, 'L', M.brown], [1.5, 1.55, '1', M.black], [1.5, -1.55, '2', M.cgrey]], sym((L, o) => {
    L([0.3, 0.5], [1.4, 0.5], [2.55, 0.22]);
    L([2.7, 0.2], [3.8, 0.2]);
    L([2.7, 0.8], [3.8, 0.8]);
    o(1.4, 0.5);
    o(2.7, 0.2);
    o(2.7, 0.8);
  })), -4.8, 1, 0.28), stand(G(frame(), rocker(1), at(pr(1, 1.2, sym((L) => {
    L([0.3, 1.05], [0.3, 0.2], [0.12, 0.45]);
    L([0.3, 0.2], [0.48, 0.45]);
    L([0.7, 0.15], [0.7, 1.0], [0.52, 0.75]);
    L([0.7, 1.0], [0.88, 0.75]);
  })), 0, -1.7, 1.26, -0.06)), 5.2, -1, -0.32)), dir: [0.02, 0.22, 1], fill: 0.94 }),
  'toprakli-priz': () => {
    const plug = G(at(cz(1.95, 0.9, WH, 64), 0, 0, 0), at(cz(1.95, 2.6, WH, 64, 1.3), 0, 0, -1.7), at(cz(1.1, 1.2, WH, 48, 0.7), 0, 0, -3.5), [-0.95, 0.95].map((x) => [at(cz(0.24, 1.9, M.chrome, 32), x, 0, 1.35), at(sp(0.24, M.chrome), x, 0, 2.3)]), [-1, 1].map((k) => [at(rb(0.72, 0.1, 1.9, 0.04, M.brass), 0, k * 1.93, -0.4), at(rb(1.0, 0.5, 0.95, 0.1, P(0xd5d7d8, 0.5)), k * 1.7, 0, 0.02)]), tube([[0, 0, -4], [0, 0, -6], [-1.2, -0.9, -8], [-4, -1.4, -8.6]], 0.42, WH));
    return { o: G(stand(G(frame(), schuko()), 4.2, 0, -0.28), at(plug, -4.2, 1.96, 3.4, 0, 0.45)), dir: [0.02, 0.26, 1], fill: 0.94 };
  },
  'ip44-priz': () => {
    const gm = P(0xb3b9c0, 0.5, 0, { clearcoat: 0.15 });
    const lidm = P(0x8a929c, 0.5, 0, { clearcoat: 0.15 });
    const lid = () => G(at(rb(7.2, 7.2, 1.1, 0.8, lidm), 0, -3.6, 0.4), at(rb(5.8, 5.8, 0.3, 0.6, P(0x98a0aa, 0.5)), 0, -3.6, 0.95), at(rb(1.8, 0.6, 0.7, 0.2, lidm), 0, -7.3, 0.4), at(pr(4, 1.2, T('IP44', { c: '#f4f6f8', s: 1.05 })), 0, -3.6, 1.115));
    const box = (open) => {
      const s = holed(rrect(8, 8, 1), [0, 0, 2.55]);
      const g = G(at(xt(s, 4.6, gm, 0.3, 48), 0, 0, -2.3), at(rb(7.6, 7.6, 1, 0.8, gm), 0, 0, -4.4), at(new THREE.Mesh(new THREE.CylinderGeometry(2.48, 2.48, 2.4, 64, 1, true).rotateX(H), P(0x6e757e, 0.6, 0, { side: THREE.BackSide })), 0, 0, -1.2), at(cz(2.5, 0.2, P(0x5d646d, 0.6)), 0, 0, -1.9), at(cy(1.0, 1.0, 1, M.soft), 0, -4.3, -2.6), at(cy(0.62, 0.62, 3.4, M.black), 0, -5.6, -2.6), at(rb(7, 0.9, 0.9, 0.3, gm), 0, 3.6, 0.3), at(cx(0.22, 7.4, M.steel, 24), 0, 3.7, 0.4));
      if (open) {
        for (const x of [-0.95, 0.95]) g.add(at(cz(0.3, 0.05, M.ink, 32), x, 0, -1.77));
        for (const y of [-1, 1]) g.add(at(rb(0.8, 0.18, 1.6, 0.06, M.steel), 0, y * 2.35, -1.1));
        g.add(at(screw(0.3), 0, 0, -1.78), at(tor(2.62, 0.14, M.soft), 0, 0, 0.02));
      }
      const l = at(lid(), 0, 3.7, 0.1, open ? -2.0 : 0);
      g.add(l);
      return g;
    };
    return { o: G(at(box(true), -5, 0, 0, 0, 0.32), at(box(false), 5.4, 0, -0.6, 0, -0.18)), dir: [0.05, 0.16, 1], ground: false, fill: 0.95 };
  },
  dimmer: () => {
    const g = G(frame(), at(rb(5.5, 5.5, 0.7, 0.25, WH), 0, 0, 0.55), at(pr(5.2, 5.2, (x, w) => {
      for (let i = 0; i < 22; i++) {
        const a = ((130 + i * 13.3) * PI) / 180;
        x.fillStyle = i < 14 ? '#f0951c' : '#b9bec8';
        x.beginPath();
        x.arc(w / 2 + Math.cos(a) * 2.28, w / 2 + Math.sin(a) * 2.28, 0.05 + i * 0.0045, 0, 7);
        x.fill();
      }
    }), 0, 0, 0.91), at(lzz([[1.85, 0], [1.85, 0.4], [1.72, 1.5], [1.5, 1.72], [0, 1.74]], WH2), 0, 0, 0.9), range(36, (i) => at(rb(0.1, 0.07, 1.0, 0.03, WH2), Math.cos((i / 36) * 2 * PI) * 1.8, Math.sin((i / 36) * 2 * PI) * 1.8, 1.55, 0, 0, (i / 36) * 2 * PI)), at(bx(0.14, 0.7, 0.03, M.org), 0.68, 0.85, 2.645, 0, 0, -0.68));
    const b = bulb(true);
    return { o: G(stand(g, -4.6, 0.6, 0.3), at(b, 5.2, 0, -1), at(puff(13, '#ffc46a', 0.35), 5.2, 7.4, 0.5)), dir: [0.04, 0.2, 1], fill: 0.95 };
  },
  'pir-sensor': () => {
    const lens = P(0xf7f8fa, 0.28, 0, { clearcoat: 0.7 });
    const rib = P(0xc9ced8, 0.4);
    // tavan tipi: aşağı bakan kubbe öne çevrilmiş
    const c = G(at(lzz([[4.6, 0], [4.6, 0.7], [4.2, 1.3], [2.9, 1.9], [2.7, 1.9]], WH), 0, 0, 0), at(lzz([[2.75, 0], [2.6, 1.1], [2.0, 2.1], [1.1, 2.65], [0, 2.8]], lens, true), 0, 0, 1.8));
    for (let k = 1; k < 4; k++) c.add(at(tor([2.66, 2.3, 1.5][k - 1], 0.035, rib), 0, 0, 1.8 + [0.85, 1.75, 2.48][k - 1]));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI;
      c.add(tube([[2.77, 1.85], [2.64, 2.9], [2.05, 3.9], [1.15, 4.45]].map(([r, z]) => [Math.cos(a) * r, Math.sin(a) * r, z]), 0.03, rib, 24));
    }
    c.add(at(sp(0.16, lit(0xff3528, 1.8)), 3.4, -1.3, 1.66));
    // duvar tipi: mafsallı başlık
    const w = G(at(rb(6, 8.4, 1.4, 0.7, WH), 0, 0, -3.4), at(sp(1.9, WH2), 0, 0, -1.9), at(rb(7, 6.6, 3.6, 1.3, WH, 7), 0, 0.4, 0.6, 0.16), at(new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 3.6, 48, 1, true, -1.05, 2.1), lens), 0, 0.1, -0.05, 0.16));
    const arc = range(9, (i) => -0.95 + (i / 8) * 1.9);
    w.add(at(G(arc.map((a) => at(bx(0.05, 3.5, 0.05, rib), Math.sin(a) * 3.12, 0, Math.cos(a) * 3.12)), [-0.9, 0, 0.9].map((y) => at(tor(3.12, 0.03, rib, 2.0), 0, y, 0, H, 0, H - 1.0))), 0, 0.1, -0.05, 0.16));
    return { o: G(stand(c, -5, 1, 0.42, -0.1), stand(w, 5, -0.5, -0.4)), dir: [0.02, 0.18, 1], fill: 0.94 };
  },
  'merdiven-otomati': () => {
    const g = din1(['L', '3'], ['N', '4'], 1.77);
    g.add(at(dial(0.44, ['½', 5, 10, 15, 20], 0.27), 0.02, 0.9, 0), label('dk', 0.5, 0.32, 0, 0.06, 0.014), at(rb(0.6, 1.0, 0.1, 0.05, M.ink), 0.36, -0.85, 0.02), at(rb(0.46, 0.46, 0.4, 0.1, M.blu), 0.36, -0.68, 0.1), label('☼', 0.36, 0.36, -0.36, -0.55, 0.014), at(pr(0.42, 0.42, (x) => {
      x.strokeStyle = TX;
      x.lineWidth = 0.035;
      x.beginPath();
      x.arc(0.21, 0.21, 0.15, 0, 7);
      x.moveTo(0.21, 0.1);
      x.lineTo(0.21, 0.21);
      x.lineTo(0.3, 0.21);
      x.stroke();
    }), -0.36, -1.12, 0.014), label('16 A  250 V~', 1.4, 0.24, 0, -1.72, 0.014), label('MERDİVEN', 1.5, 0.27, 0, 1.98, 0.014, { w: 800 }), at(sp(0.09, lit(0x35e06a, 1.8)), -0.6, -1.98, 0.02));
    return dinShot(g, 7, { dir: [0.5, 0.28, 1] });
  },
  'impuls-role': () => {
    const g = din1(['A1', '1'], ['A2', '2'], 1.77);
    g.add(at(pr(1.6, 2.0, (x, w, h) => {
      word(x, 'İMPULS', w / 2, 0.42, 0.36, TX, 'center', 800);
      x.strokeStyle = TX;
      x.lineWidth = 0.045;
      x.strokeRect(0.25, 1.05, 0.5, 0.42);
      x.beginPath();
      x.moveTo(0.5, 0.72);
      x.lineTo(0.5, 1.05);
      x.moveTo(0.5, 1.47);
      x.lineTo(0.5, 1.8);
      x.moveTo(1.15, 0.72);
      x.lineTo(1.15, 1.08);
      x.moveTo(1.15, 1.8);
      x.lineTo(1.15, 1.45);
      x.lineTo(0.95, 1.1);
      x.stroke();
      x.setLineDash([0.07, 0.05]);
      x.beginPath();
      x.moveTo(0.75, 1.27);
      x.lineTo(1.04, 1.27);
      x.stroke();
    }), 0, 1.15, 0.014), at(rb(0.85, 1.15, 0.1, 0.05, M.ink), -0.15, -0.6, 0.02), at(rb(0.66, 0.5, 0.75, 0.12, M.grn), -0.15, -0.42, 0.24, -0.35), label('I', 0.24, 0.3, 0.55, -0.28, 0.014, { w: 800 }), label('O', 0.28, 0.3, 0.55, -0.92, 0.014, { w: 800 }), label('16 A  250 V~', 1.5, 0.25, 0, -1.5, 0.014), label('Bobin 230 V~', 1.5, 0.25, 0, -1.86, 0.014));
    return dinShot(g, 7, { dir: [0.5, 0.28, 1] });
  },
  'usb-priz': () => {
    const u = G(at(rb(5.5, 5.5, 0.8, 0.25, WH), 0, 0, 0.6));
    const usbA = G(at(rb(1.42, 0.62, 0.1, 0.04, M.zinc), 0, 0, 0), at(rb(1.28, 0.48, 0.1, 0.02, M.ink), 0, 0, 0.02), at(rb(1.1, 0.18, 0.1, 0.02, WH), 0, 0.1, 0.03));
    const usbC = G(at(xt(rrect(0.98, 0.4, 0.19), 0.1, M.zinc, 0.02), 0, 0, 0), at(xt(rrect(0.86, 0.28, 0.13), 0.1, M.ink, 0.02), 0, 0, 0.02), at(rb(0.6, 0.07, 0.1, 0.02, M.grey), 0, 0, 0.03));
    u.add(at(usbA, 0, 1.0, 0.99), at(usbC, 0, -1.0, 0.99), label('5 V⎓', 1.4, 0.5, 0, 0.05, 1.01, { c: '#6b7384' }), at(sp(0.1, lit(0x46b4ff, 1.8)), 1.9, -1.9, 1.0));
    return { o: stand(G(frame(2), at(schuko(), -3.55, 0, 0), at(u, 3.55, 0, 0)), 0, 0, -0.24), dir: [0.02, 0.2, 1], fill: 0.95 };
  },
  'data-tv-priz': () => {
    const d = G(at(rb(5.5, 5.5, 0.8, 0.25, WH), 0, 0, 0.6), [-1.25, 1.25].map((x) => [at(rb(2.1, 2.3, 0.3, 0.12, WH2), x, -0.3, 0.98), at(rb(1.36, 1.24, 0.1, 0.05, M.ink), x, -0.5, 1.1), at(rb(0.6, 0.36, 0.1, 0.04, M.ink), x, 0.18, 1.1), range(8, (i) => at(bx(0.055, 0.34, 0.03, M.brass), x - 0.42 + i * 0.12, -0.94, 1.155)), at(rb(1.9, 0.62, 0.08, 0.05, P(0xffffff, 0.4)), x, 1.45, 1.0)]), label('DATA 1', 1.7, 0.42, -1.25, 1.45, 1.05, { c: '#2b57b8' }), label('DATA 2', 1.7, 0.42, 1.25, 1.45, 1.05, { c: '#2b57b8' }));
    const coax = (pin) => G(at(cz(0.92, 0.5, M.brass, 48), 0, 0, 0.1), at(cz(0.72, 0.52, P(0xf1f1ec, 0.5), 48), 0, 0, 0.11), at(cz(pin ? 0.14 : 0.24, 0.6, pin ? M.brass : M.ink, 24), 0, 0, 0.12), at(tor(0.92, 0.06, M.brass), 0, 0, 0.34));
    const t = G(at(rb(5.5, 5.5, 0.8, 0.25, WH), 0, 0, 0.6), at(coax(1), -1.25, 0.2, 1), at(coax(0), 1.25, 0.2, 1), label('TV', 1.2, 0.56, -1.25, -1.35, 1.01, { c: '#4a5266' }), label('R', 1.2, 0.56, 1.25, -1.35, 1.01, { c: '#4a5266' }));
    return { o: stand(G(frame(2), at(d, -3.55, 0, 0), at(t, 3.55, 0, 0)), 0, 0, -0.24), dir: [0.02, 0.2, 1], fill: 0.95 };
  },

  // ---------------------------------------------------------------- kumanda
  kontaktor: () => {
    const g = G(dinBody(4.6, M.dinG, { nose: 2.3, h: 3.9, sh: 2.8 }), at(rb(4.5, 1.2, 3.2, 0.12, M.dinG), 0, 4.2, -5), at(rb(4.5, 1.2, 3.2, 0.12, M.dinG), 0, -4.2, -5));
    const xs = [-1.62, -0.54, 0.54, 1.62];
    xs.forEach((x, i) => g.add([1, -1].map((k) => [at(thole(0.4), x, k * 3.2, -2.79), at(rb(0.72, 0.05, 0.9, 0.02, M.ink), x, k * 3.9, -3.8), label(k > 0 ? ['1L1', '3L2', '5L3', '13NO'][i] : ['2T1', '4T2', '6T3', '14NO'][i], 0.95, 0.32, x, k * 2.58, -2.77)])));
    g.add([-1.5, 1.5].map((x, i) => [at(thole(0.32), x, 4.25, -3.39), label(['A1', 'A2'][i], 0.7, 0.36, x + (i ? -0.7 : 0.7), 4.25, -3.38, { w: 800 })]));
    g.add(at(rb(4.3, 4.2, 0.5, 0.15, P(0x3b404a, 0.45, 0, { clearcoat: 0.3 })), 0, 0, 0.02), at(rb(2.2, 1.1, 0.3, 0.08, M.ink), 0, 0.95, 0.2), at(rb(1.7, 0.72, 0.4, 0.1, P(0xdfe2e6, 0.45)), 0, 0.95, 0.26), at(pr(3.7, 1.8, (x) => {
      word(x, '9 A   AC-3', 0.1, 0.5, 0.44, '#fff');
      word(x, '4 kW  400 V~', 0.1, 1.05, 0.4, '#fff');
      word(x, 'Bobin 230 V~ 50 Hz', 0.1, 1.6, 0.33, '#ffd34d');
    }), 0.05, -0.95, 0.285));
    return dinShot(g, 11, { dir: [0.55, 0.32, 1] });
  },
  'termik-role': () => {
    const g = G(at(rb(4.6, 5.2, 4.6, 0.15, P(0x3b404a, 0.45, 0, { clearcoat: 0.3 })), 0, 0, -3.2), at(rb(4.6, 3.2, 1.6, 0.15, M.dinG), 0, 0.7, -0.6), at(rb(4.6, 1.5, 2.4, 0.12, P(0x4a505c, 0.45)), 0, -2.6, -2.1));
    // kontaktöre giren üç bakır uç
    [-1.4, 0, 1.4].forEach((x, i) => g.add(at(rb(0.62, 3.6, 0.22, 0.06, M.tin), x, 4, -2.6), at(rb(0.95, 0.7, 0.9, 0.1, M.ink), x, 2.7, -2.6), at(thole(0.42), x, -2.55, -0.89), label(['2T1', '4T2', '6T3'][i], 0.9, 0.34, x, -3.15, -0.88, { c: '#fff' })));
    g.add(at(dial(0.62, ['4', '4,5', '5', '5,5', '6'], 0.3), -1.05, 0.95, 0.21), label('A', 0.4, 0.4, -1.05, -0.2, 0.22, { w: 800 }), at(cz(0.38, 0.3, M.blu, 40), 0.75, 1.55, 0.3), label('RESET', 1, 0.28, 0.75, 0.82, 0.22), at(rb(0.62, 0.62, 0.5, 0.12, M.red), 1.75, 1.5, 0.3), label('STOP', 0.8, 0.28, 1.75, 0.82, 0.22), at(rb(0.62, 0.42, 0.1, 0.05, M.ink), 1.2, 0.3, 0.2), at(rb(0.5, 0.3, 0.1, 0.03, M.yel), 1.2, 0.3, 0.23), label('TEST', 0.8, 0.26, 1.2, -0.08, 0.22), at(pr(4.2, 0.4, (x, w) => ['95 NC 96', '97 NO 98'].forEach((t, i) => word(x, t, w * (0.25 + i * 0.5), 0.3, 0.32, TX, 'center'))), 0, -0.62, 0.22));
    return { o: stand(g), dir: [0.55, 0.36, 1], fill: 0.94 };
  },
  'buton-kutusu': () => {
    const g = G(at(rb(7, 12.4, 4.2, 0.7, P(0x4b515d, 0.5)), 0, 0, -2.4), at(rb(7, 12.4, 2, 0.6, P(0xd3d6da, 0.45, 0, { clearcoat: 0.2 })), 0, 0, 0), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(screw(0.34), a * 2.9, b * 5.5, 1.0)));
    const btn = (m, t, y, h) => at(G(at(cz(2.0, 0.5, M.ink, 64), 0, 0, 0.2), at(lzz([[1.95, 0], [1.95, 0.5], [1.75, 0.75], [1.55, 0.75], [1.5, 0.45]], M.chrome), 0, 0, 0.3), at(lzz([[1.46, 0], [1.46, h - 0.15], [1.3, h], [0, h]], m), 0, 0, 0.3), label(t, 1.6, 1.5, 0, 0, 0.32 + h, { c: '#fff', w: 800 })), 0, y, 1.0);
    g.add(btn(M.grn, 'I', 2.7, 0.7), btn(M.red, 'O', -2.5, 1.5), label('START', 2.8, 0.7, 0, 5.3, 1.02), label('STOP', 2.4, 0.7, 0, -5.05, 1.02));
    g.add(at(cy(1.0, 1.1, 0.8, M.charcoal, 6), 0, 6.5, -2.2), at(cy(0.8, 0.95, 0.8, M.charcoal, 48), 0, 7.2, -2.2), tube([[0, 7, -2.2], [0, 9, -2.2], [-2, 11, -2.6], [-6, 11.2, -3.4]], 0.5, M.lgrey));
    return { o: stand(g, 0, 0, -0.22), dir: [0.12, 0.22, 1], fill: 0.95 };
  },
  'acil-stop': () => {
    const g = G(at(rb(8.6, 8.6, 2.4, 0.8, M.yel), 0, 0, -1.2), at(rb(8.6, 8.6, 3.2, 0.8, M.yel), 0, 0, -3.8), at(rb(8.2, 8.2, 1.2, 0.5, M.charcoal), 0, 0, -2.3), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(screw(0.36), a * 3.6, b * 3.6, 0.0)));
    g.add(at(cz(3.75, 0.14, P(0xffd21f, 0.45), 72), 0, 0, 0.07), at(pr(7.4, 7.4, (x, w) => {
      x.translate(w / 2, w / 2);
      const put = (t, r, flip) => [...t].forEach((c, i) => {
        x.save();
        x.rotate((flip ? -1 : 1) * (i - (t.length - 1) / 2) * 0.27);
        x.translate(0, flip ? r : -r);
        word(x, c, 0, 0.28, 0.85, '#191919', 'center', 800);
        x.restore();
      });
      put('ACİL', 3.05, false);
      put('STOP', 3.05, true);
    }), 0, 0, 0.15), at(cz(1.5, 0.9, M.charcoal, 64), 0, 0, 0.5), at(lzz([[1.2, 0], [1.85, 0.2], [2.12, 0.55], [2.12, 0.95], [1.85, 1.35], [1.1, 1.55], [0, 1.6]], M.red, true), 0, 0, 0.8), at(pr(2.8, 2.8, (x, w) => {
      x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.9)';
      x.lineWidth = 0.2;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 2 * PI;
        const e = a + 1.25;
        x.beginPath();
        x.arc(w / 2, w / 2, 0.9, a, e);
        x.stroke();
        const c = [w / 2 + Math.cos(e) * 0.9, w / 2 + Math.sin(e) * 0.9];
        x.beginPath();
        x.moveTo(c[0] + Math.cos(e) * 0.34, c[1] + Math.sin(e) * 0.34);
        x.lineTo(c[0] - Math.cos(e) * 0.34, c[1] - Math.sin(e) * 0.34);
        x.lineTo(c[0] - Math.sin(e) * 0.5, c[1] + Math.cos(e) * 0.5);
        x.fill();
      }
    }), 0, 0, 2.45));
    g.add(at(cx(1.1, 0.8, M.charcoal, 6), -4.7, 0, -3.8), at(cx(0.95, 0.8, M.charcoal), -5.3, 0, -3.8), tube([[-5.4, 0, -3.8], [-7.4, -0.2, -3.6], [-9, -2.4, -2], [-10.6, -3.8, 0.6]], 0.5, M.lgrey));
    return { o: stand(g, 0, 0, -0.38), dir: [0.14, 0.14, 1], fill: 0.95 };
  },
  'sinyal-lambasi': () => {
    const lamp = (c, m) => G(at(cz(1.75, 0.5, M.charcoal, 64), 0, 0, 0.2), at(lzz([[1.72, 0], [1.72, 0.45], [1.5, 0.62], [1.36, 0.62]], M.chrome), 0, 0, 0.4), at(lzz([[1.34, 0], [1.34, 0.5], [1.2, 0.95], [0.8, 1.12], [0, 1.18]], m), 0, 0, 0.5), range(3, (i) => at(tor(1.12 - i * 0.34, 0.03, P(c, 0.3)), 0, 0, 1.44 + i * 0.09)));
    const cs = [[0xff2a20, 'ARIZA'], [0xffb01c, 'UYARI'], [0x1fd663, 'ÇALIŞIYOR']];
    const panel = G(at(rb(16.4, 7.4, 0.5, 0.25, P(0xaeb5bf, 0.45, 0.35)), 0, 0, -0.25), cs.map(([c, t], i) => [at(lamp(c, lit(c, 0.75, c)), (i - 1) * 5.1, 0.7, 0), at(rb(4.3, 1.1, 0.1, 0.06, M.ink), (i - 1) * 5.1, -2.3, 0.03), label(t, 3.9, 0.62, (i - 1) * 5.1, -2.3, 0.09, { c: '#fff' })]));
    // sökülmüş lamba: gövde, somun, X1–X2 uçları
    const b = 0x2b7bff;
    const side = (o, y, z) => at(o, 1.215, y, z, 0, H);
    const s = G(lamp(b, lit(b, 0.6, b)), at(cz(1.1, 3.4, M.charcoal, 48), 0, 0, -1.6), range(7, (i) => at(tor(1.1, 0.06, M.charcoal), 0, 0, -0.5 - i * 0.2)), at(cz(1.55, 0.5, M.zinc, 6), 0, 0, -1.6), at(rb(2.4, 2.4, 1.9, 0.2, M.lgrey), 0, 0, -3.9), side(thole(0.36), 0.55, -3.5), side(thole(0.36), -0.55, -3.5), side(pr(0.8, 0.4, T('X1')), 0.55, -4.3), side(pr(0.8, 0.4, T('X2')), -0.55, -4.3));
    return { o: G(stand(panel, 0, -2, 0, -0.32), at(s, 1.2, 1.78, 6.6, 0, -1.0)), dir: [0.05, 0.5, 1], fill: 0.95 };
  },
  'zaman-rolesi': () => {
    const g = din1(['A1', '15'], ['A2', '18'], 1.77);
    g.add(at(dial(0.38, [2, 4, 6, 8, 10], 0.24), 0, 1.2, 0), at(dial(0.38, ['s', '', 'dk', '', 'sa'], 0.24), 0, -0.2, 0), at(sp(0.09, lit(0x35e06a, 1.8)), -0.7, 2.0, 0.02), at(sp(0.09, lit(0xffa52a, 1.6)), 0.7, 2.0, 0.02), label('ZAMAN', 0.95, 0.28, 0, 2.0, 0.014, { w: 800 }), at(pr(1.6, 0.9, (x) => {
      x.strokeStyle = TX;
      x.lineWidth = 0.045;
      x.strokeRect(0.12, 0.3, 0.42, 0.34);
      x.beginPath();
      [[0.33, 0.1, 0.33, 0.3], [0.33, 0.64, 0.33, 0.84], [0.12, 0.3, 0.54, 0.64], [1.2, 0.84, 1.2, 0.6], [1.2, 0.6, 0.98, 0.26], [0.98, 0.1, 0.98, 0.22], [1.42, 0.1, 1.42, 0.26], [1.42, 0.26, 1.24, 0.26]].forEach(([a, b, c, d]) => {
        x.moveTo(a, b);
        x.lineTo(c, d);
      });
      x.stroke();
    }), 0, -1.5, 0.014));
    return dinShot(g, 7, { dir: [0.5, 0.28, 1] });
  },
  'faz-koruma': () => {
    const g = din1(['L1', 'L2', 'L3'], ['11', '12', '14'], 3.54);
    g.add(at(pr(3.3, 1.5, (x, w) => {
      word(x, 'FAZ KORUMA RÖLESİ', w / 2, 0.38, 0.32, TX, 'center', 800);
      ['L1', 'L2', 'L3', 'RÖLE'].forEach((t, i) => word(x, t, 0.42 + i * 0.8, 1.3, 0.28, TX, 'center'));
    }), 0, 1.35, 0.014), [0xff3a2c, 0xffb01c, 0x35a0ff, 0x35e06a].map((c, i) => at(cz(0.14, 0.12, lit(c, 1.1, c), 24), -1.23 + i * 0.8, 1.32, 0.04)), at(dial(0.42, [5, 8, 10, 15, 20], 0.24), -0.86, -0.75, 0), at(dial(0.42, ['0', 2, 5, 8, 10], 0.24), 0.86, -0.75, 0), label('Asimetri %', 1.6, 0.3, -0.86, -1.85, 0.014), label('Gecikme s', 1.6, 0.3, 0.86, -1.85, 0.014));
    return dinShot(g, 9, { dir: [0.52, 0.28, 1] });
  },
  'frekans-konvertoru': () => {
    const bm = P(0x4a505c, 0.48, 0, { clearcoat: 0.2 });
    const fm = P(0xd9dce0, 0.45, 0, { clearcoat: 0.2 });
    const g = G(at(rb(9, 18, 9, 0.35, bm), 0, 0, -5.6), at(rb(9, 11.4, 1.8, 0.45, fm), 0, 3.3, -0.5), at(rb(9, 6.1, 1.5, 0.4, bm), 0, -5.7, -0.65));
    g.add(range(9, (i) => at(rb(0.55, 0.12, 6.4, 0.05, M.ink), -3.6 + i * 0.9, 9.0, -5.6)), range(11, (i) => at(rb(0.1, 0.55, 6, 0.05, M.ink), 4.5, 7 - i * 1.15, -5.8)));
    g.add(at(rb(7.2, 9, 0.3, 0.4, M.ink), 0, 3.6, 0.35), at(scr(5.8, 2.5, (x, w, h) => {
      x.fillStyle = '#140507';
      x.fillRect(0, 0, w, h);
      seg7(x, '50.0', 0.4, 0.45, 1.5, '#ff4a35');
      word(x, 'Hz', 4.4, 1.95, 0.85, '#ff4a35');
    }, 1.2), 0, 6.1, 0.52));
    const b = (x, y, m, t) => g.add(at(rb(1.6, 1.0, 0.4, 0.2, m), x, y, 0.55), label(t, 1.4, 0.44, x, y, 0.765, { c: '#fff' }));
    b(-2.2, 3.9, M.grey, 'MODE');
    b(-0.2, 3.9, M.grey, '▲');
    b(-0.2, 2.5, M.grey, '▼');
    b(-2.2, 2.5, M.grey, 'SET');
    b(-2.2, 0.6, M.grn, 'RUN');
    b(-0.2, 0.6, M.red, 'STOP');
    g.add(at(knob(0.95, M.charcoal, '#ffd34d', 0.8), 2.15, 2.6, 0.5, 0, 0, -0.7), at(sp(0.16, lit(0x35e06a, 1.8)), 2.15, 0.6, 0.52), at(pr(7.4, 2.6, (x, w) => {
      word(x, 'FREKANS KONVERTÖRÜ', w / 2, 0.8, 0.6, '#fff', 'center');
      word(x, '1,5 kW   3~ 400 V', w / 2, 1.7, 0.6, '#ffd34d', 'center');
    }), 0, -4.4, 0.115), at(rb(7.6, 1.5, 0.5, 0.1, P(0x2c8a4b, 0.45)), 0, -7.3, 0.05), ['L1', 'L2', 'L3', 'U', 'V', 'W'].map((t, i) => [at(thole(0.42), -3.1 + i * 1.24, -7.4, 0.3), label(t, 0.9, 0.44, -3.1 + i * 1.24, -6.25, 0.115, { c: '#fff' })]));
    return { o: stand(g), dir: [0.5, 0.3, 1], fill: 0.95 };
  },
  'yumusak-yolverici': () => {
    const bm = P(0xdfe1e3, 0.45, 0, { clearcoat: 0.2 });
    const dk = P(0x474d59, 0.48, 0, { clearcoat: 0.2 });
    const g = G(at(rb(8.6, 15.4, 9, 0.35, dk), 0, 0, -5.8), at(rb(8.6, 9.6, 2, 0.4, bm), 0, 0, -0.6));
    ['1L1', '3L2', '5L3'].forEach((t, i) => g.add([1, -1].map((k) => [at(rb(2.2, 2.0, 0.2, 0.08, M.ink), (i - 1) * 2.7, k * 6.2, -1.3), at(rb(1.6, 1.5, 0.3, 0.06, M.tin), (i - 1) * 2.7, k * 6.2, -1.2), at(screw(0.58, 'pz', M.steel), (i - 1) * 2.7, k * 6.2, -1.05), label(k > 0 ? t : ['2T1', '4T2', '6T3'][i], 1.5, 0.52, (i - 1) * 2.7, k * 4.35, 0.42)])));
    [['Kalkış süresi', 's', [0, 5, 10, 15, 20]], ['Duruş süresi', 's', [0, 5, 10, 15, 20]], ['Başlangıç U', '%', [30, 40, 50, 60, 70]]].forEach(([t, u, n], i) => g.add(at(dial(0.62, n, 0.34), -2.5, 2.7 - i * 2.35, 0.41), label(`${t} (${u})`, 4, 0.56, 1.3, 2.7 - i * 2.35, 0.42, { w: 700, s: 0.54 })));
    g.add([[0x35e06a, 'Hazır'], [0x35e06a, 'Çalışma'], [0xff3a2c, 'Arıza']].map(([c, t], i) => [at(sp(0.17, lit(c, 1.6)), -3.5 + i * 2.6, -3.55, 0.42), label(t, 1.8, 0.5, -2.25 + i * 2.6, -3.55, 0.42, { s: 0.5 })]));
    g.add(range(8, (i) => at(rb(0.55, 0.12, 6, 0.05, M.ink), -3.2 + i * 0.92, 7.7, -5.8)), range(9, (i) => at(rb(0.1, 0.55, 6, 0.05, M.ink), 4.3, 5 - i * 1.2, -5.8)));
    return { o: stand(g), dir: [0.5, 0.3, 1], fill: 0.95 };
  },
  'asenkron-motor': () => {
    const bm = P(0x3d6f9e, 0.44, 0.1, { clearcoat: 0.3 });
    const dk = P(0x335d85, 0.48, 0.1, { clearcoat: 0.25 });
    const g = G(at(cx(5.2, 13, bm), 0, 0, 0));
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * 2 * PI;
      if (Math.sin(a) < -0.86 || Math.sin(a) > 0.9) continue;
      g.add(at(rb(12.6, 1.3, 0.24, 0.08, bm, 2), 0, Math.sin(a) * 5.6, Math.cos(a) * 5.6, H - a + H));
    }
    g.add(lx([[6.1, 6.3], [6.2, 6.6], [6.2, 7.5], [5.7, 8.0], [3.2, 8.6], [2.2, 9.6], [1.6, 9.7], [0, 9.7]], dk), at(cx(1.05, 5, M.steel), 12, 0, 0), at(rb(3, 0.5, 0.55, 0.12, M.forged), 12.6, 1.0, 0), lx([[0, -11.6], [5.4, -11.5], [6.2, -10.9], [6.3, -10], [6.3, -6.6], [6.0, -6.3]], dk), range(3, (i) => at(tor(1.6 + i * 1.3, 0.14, M.ink), -11.62, 0, 0, 0, H)), range(4, (i) => at(screw(0.36, 'hex', M.steel), 7.6, Math.sin(i * H + 0.785) * 5.6, Math.cos(i * H + 0.785) * 5.6, 0, H)));
    // ayaklar
    g.add(at(rb(11, 1.0, 13, 0.3, bm), 0, -7.2, 0), [-1, 1].map((k) => at(rb(9, 2.6, 1.6, 0.3, bm), 0, -5.9, k * 3.6)), [-4.4, 4.4].map((x) => at(bolt(0.55, M.steel), x, -6.7, 5.5, -H)));
    // açık klemens kutusu: yıldız bağlı 6 saplama
    const bw = 8.4;
    const bd = 6.6;
    g.add(at(rb(5, 1.6, 5, 0.3, bm), 0.4, 5.6, 0), at(rb(bw, 0.4, bd, 0.15, bm), 0.4, 6.4, 0), [-1, 1].map((k) => [at(rb(0.35, 1.4, bd, 0.12, bm), 0.4 + k * (bw / 2 - 0.17), 7.0, 0), at(rb(bw, 1.4, 0.35, 0.12, bm), 0.4, 7.0, k * (bd / 2 - 0.17))]), at(rb(6.8, 0.9, 4.4, 0.15, P(0xe9dcc0, 0.55)), 0.4, 7.4, 0));
    const top = 7.86;
    [['W2', 'U2', 'V2'], ['U1', 'V1', 'W1']].forEach((r, j) => r.forEach((t, i) => g.add(at(pr(1.3, 0.62, T(t)), 0.4 + (i - 1) * 2.1 + (j ? 0.2 : 0), top, j ? 1.8 : -1.8, -H))));
    for (const x of [-2.1, 0, 2.1]) for (const z of [-1, 1]) g.add(at(cy(0.28, 0.28, 1.3, M.brass, 24), 0.4 + x, top + 0.45, z * 0.9), at(cy(0.56, 0.56, 0.42, M.brass, 6), 0.4 + x, top + 0.42, z * 0.9));
    g.add(at(rb(5.4, 0.16, 0.95, 0.06, M.cu), 0.4, top + 0.12, -0.9), at(cz(0.75, 0.7, M.charcoal, 6), -1.9, 6.95, 3.6), at(cz(0.64, 0.9, M.charcoal), -1.9, 6.95, 4.2));
    g.add(tube([[-1.9, 6.95, 4.4], [-1.9, 6.8, 6.4], [-3.2, 4, 8.2], [-7, -4, 8.6], [-11, -7, 7]], 0.5, M.black));
    [M.brown, M.black, M.cgrey].forEach((m, i) => g.add(tube([[-1.9 + (i - 1) * 0.3, 7.0, 3.3], [-1.75 + (i - 1) * 0.45, 7.95, 2.7], [-1.2 + i * 1.6 - 0.9, 8.15, 2.35], [-1.7 + i * 2.1 - 0.75, 8.2, 1.7], [-1.7 + i * 2.1 - 0.35, 8.1, 1.05]], 0.16, m)));
    g.add(at(pr(5.4, 3.2, (x, w, h) => {
      x.fillStyle = '#d8dce2';
      rr(x, 0, 0, w, h, 0.2);
      x.fill();
      ['3~ 50 Hz', '400 V  Y', '2,2 kW', 'cos φ 0,81'].forEach((t, i) => word(x, t, 0.3, 0.75 + i * 0.7, 0.6, TX));
    }), 2.6, -0.3, 6.36));
    return { o: stand(g, 0, 0, -0.42), dir: [0.02, 0.8, 1], fill: 0.95 };
  },
  plc: () => {
    const bm = P(0xc9cdd3, 0.46, 0, { clearcoat: 0.2 });
    const dk = P(0x3f4551, 0.48, 0, { clearcoat: 0.25 });
    const tb = P(0x2f8f55, 0.45);
    const unit = (w, cpu) => {
      const n = Math.floor((w - 1) / 0.82);
      const g = G(at(rb(w, 10, 6.4, 0.3, bm), 0, 0, -3.4), at(rb(w - 0.3, 5.6, 1, 0.3, dk), 0, 0, -0.1), [1, -1].map((k) => [at(rb(w - 0.6, 1.5, 0.9, 0.12, tb), 0, k * 3.95, -0.1), range(n, (i) => [at(screw(0.27, 'sl'), (i - (n - 1) / 2) * 0.82, k * 4.2, 0.35), at(rb(0.5, 0.42, 0.04, 0.02, M.ink), (i - (n - 1) / 2) * 0.82, k * 3.6, 0.36)])]));
      const m = Math.min(8, n - 1);
      const led = (y, on, t) => g.add(label(t, 0.9, 0.42, -w / 2 + 0.85, y, 0.41, { c: '#fff' }), range(m, (i) => [at(rb(0.3, 0.3, 0.1, 0.05, on.includes(i) ? lit(0x35e06a, 1.4, 0x35e06a) : P(0x51604f, 0.5)), -w / 2 + 1.75 + i * 0.6, y, 0.4), label(String(i), 0.34, 0.3, -w / 2 + 1.75 + i * 0.6, y - 0.42, 0.41, { c: '#c9d2e4' })]));
      led(2.1, [0, 2, 3], 'I0');
      led(0.9, cpu ? [1, 2] : [0], 'Q0');
      return g;
    };
    const c = unit(10, true);
    c.add(at(rb(2.0, 1.9, 0.4, 0.1, M.lgrey), -3.4, -1.4, 0.35), at(rb(1.4, 1.2, 0.1, 0.05, M.ink), -3.4, -1.45, 0.52), at(rb(0.6, 0.3, 0.1, 0.03, M.ink), -3.4, -0.75, 0.52), range(8, (i) => at(bx(0.05, 0.3, 0.03, M.brass), -3.82 + i * 0.12, -1.86, 0.58)), [['RUN', 0x35e06a], ['STOP', 0x7a6a3a], ['ERR', 0x6a2a2a]].map(([t, k], i) => [at(rb(0.34, 0.34, 0.1, 0.05, i ? P(k, 0.5) : lit(k, 1.4, k)), -1.3, -0.7 - i * 0.62, 0.4), label(t, 1.1, 0.4, -0.45, -0.7 - i * 0.62, 0.41, { c: '#fff', al: 'left' })]), at(rb(1.0, 1.6, 0.1, 0.1, M.ink), 3.9, -1.3, 0.4), at(rb(0.6, 0.6, 0.4, 0.12, M.lgrey), 3.9, -1.0, 0.5), label('PLC', 2.2, 0.95, 1.9, -1.3, 0.41, { c: '#fff', w: 800 }));
    const e = unit(6, false);
    e.add(label('DI / DQ', 3.4, 0.62, 0, -1.4, 0.41, { c: '#fff' }));
    return { o: G(at(rail(21), 0, 0, 0.3), at(c, -3, 0, 0), at(e, 5.1, 0, 0)), dir: [0.42, 0.3, 1], fill: 0.95 };
  },

  // ---------------------------------------------------------------- topraklama
  'topraklama-cubugu': () => {
    const rodM = P(0xc9824f, 0.32, 0.95);
    const g = G(at(rb(24, 4, 13, 0.3, SOIL, 2), 0, -2, 0), at(rb(24.05, 0.5, 13.05, 0.2, GRASS, 2), 0, 0, 0), at(cy(3.4, 3.4, 0.6, SOIL, 48), -3, 0.02, 0));
    g.add(at(cy(0.85, 0.85, 9, rodM), -3, 4, 0), at(cy(0.7, 0.85, 0.3, rodM), -3, 8.6, 0));
    // çubuk kelepçesi
    g.add(at(rb(3.2, 2, 2.6, 0.45, M.brass), -2.6, 6, 0), at(bolt(0.62, M.brass, false), -1.0, 6, 0, 0, H), at(rb(1.0, 1.6, 2.0, 0.3, M.brass), -4.4, 6, 0));
    g.add(strand([[-4.4, 4.2, 0.9], [-4.4, 7.4, 0.9], [-4.9, 9.6, 0.6], [-7, 11, -1], [-10.4, 11.4, -3]], 0.5));
    // yerde yatan ikinci çubuk ve ek manşonu
    g.add(at(G(at(cx(0.85, 13, rodM), 0, 0, 0), lx([[0.85, 6.5], [0.08, 9]], rodM), at(cx(1.15, 2.6, M.brass), -6.6, 0, 0)), 1.6, 1.1, 4.6, 0, 0.12));
    const sg = G(at(cz(2.4, 0.3, P(0x2f9e58, 0.4), 64), 0, 0, 0), at(pr(3.4, 3.4, earthSign()), 0, 0, 0.17));
    g.add(at(sg, 6.6, 7.4, -3.4), at(cy(0.28, 0.28, 6, M.zinc), 6.6, 2.4, -3.6));
    return { o: g, dir: [0.12, 0.45, 1], ground: false, fill: 0.95 };
  },
  'galvaniz-serit': () => {
    const c = flatCoil(3.4, 8.6, 7, 0.34, 3, GALV, 13);
    // dört cıvatalı şerit-şerit klemensi
    const k = G(at(rb(4.4, 4.4, 0.4, 0.2, GALV), 0, 0, 0.45), at(rb(4.4, 4.4, 0.4, 0.2, GALV), 0, 0, -0.45), at(rb(10, 2.4, 0.3, 0.05, GALV), 0, 0, 0.12), at(rb(2.4, 10, 0.3, 0.05, GALV), 0, 0, -0.2), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(bolt(0.48), a * 1.65, b * 1.65, 0.65)));
    return { o: G(at(G(c), 0, 1.5, 0, 0, -0.9), lay(k, 0.4, 13, 5.4)), dir: [0.05, 0.85, 1], fill: 0.95 };
  },
  'espotansiyel-bara': () => {
    const n = 7;
    const g = G(at(rb(23, 7, 0.8, 0.3, P(0xe2e4e6, 0.5)), 0, 0, -2.6), at(rb(21, 2.4, 0.7, 0.12, M.cu), 0, 0.4, 0));
    for (const x of [-9.4, 9.4]) g.add(at(cz(1.1, 1.9, P(0xb8342a, 0.5), 6), x, 0.4, -1.3), at(screw(0.75, 'hex', M.steel), x, 0.4, 0.6));
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 2.5;
      if (i !== 5) g.add(tel([[x, -1.4, 0.2], [x, -3.0, 0.6], [x * 0.96, -5.6, 1.2], [x * 0.86, -9.6, 1.0]], i === 0 || i === 3 ? 0.62 : 0.42, M.pen), at(cy(0.5, 0.5, 1.1, M.tin, 32), x, -1.2, 0.2), at(rb(1.3, 1.6, 0.16, 0.1, M.tin), x, 0.1, 0.42));
      g.add(at(screw(0.62, 'sl', M.brass, 0.5 + i), x, 0.4, i === 5 ? 0.36 : 0.5));
    }
    g.add(at(pr(19, 1.4, (x, w, h) => {
      x.fillStyle = '#2f9240';
      rr(x, 0, 0, w, h, 0.3);
      x.fill();
      word(x, 'ANA TOPRAKLAMA BARASI', w / 2 + 0.8, 1.02, 0.95, '#fff', 'center');
      x.save();
      x.translate(1, 0.15);
      earthSign()(x, 1.1, 1.1);
      x.restore();
    }), 0, 2.45, -2.19));
    return { o: at(g, 0, 10, 0, -0.12, -0.2), dir: [0.02, 0.2, 1], ground: false, fill: 0.95 };
  },
  'topraklama-klemensi': () => {
    // boru kelepçesi + bakır boru
    const pipe = G(at(cx(2.0, 15, M.cu, 64), 0, 0, 0), at(cx(1.7, 0.05, M.ink), 7.51, 0, 0));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.16, 1.7, 64, 1, true).rotateZ(H), P(0xcdd3da, 0.34, 1, { side: THREE.DoubleSide }));
    const cl = G(band, at(rb(2.4, 1.1, 2.6, 0.15, M.zinc), 0, 2.5, 0), at(bolt(0.6, M.brass), -0.4, 3.45, 0.5, -H), at(bolt(0.5, M.zinc), 0.7, 3.0, -0.7, -H));
    const w = core([[8.6, 4.4, 4.6], [5, 5.6, 2.4], [1.4, 5.55, 0.2], [-1.9, 5.45, -1.75]], 0.5, M.pen, { bare: 2.4, rc: 0.26, n: 14, flare: 0 });
    // yarık cıvata ve dört cıvatalı klemens
    const split = G(at(cy(0.95, 0.95, 1.7, M.brass, 6), 0, 0.85, 0), at(cy(0.7, 0.7, 2.6, M.brass, 40), 0, 2.6, 0), range(6, (i) => at(tor(0.72, 0.07, M.brass), 0, 2.0 + i * 0.32, 0, H)), at(bx(0.5, 1.9, 1.6, M.ink), 0, 3.1, 0), at(cy(1.1, 1.1, 0.8, M.brass, 6), 0, 4.2, 0));
    const x = G(at(rb(4.2, 4.2, 0.4, 0.2, GALV), 0, 0, 0.5), at(rb(4.2, 4.2, 0.4, 0.2, GALV), 0, 0, -0.4), at(cx(0.5, 9, GALV), 0, 0, 0.15), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(bolt(0.46), a * 1.5, b * 1.5, 0.7)));
    return { o: G(at(G(pipe, cl), -1.6, 2.17, -2.4, 0, 0.25), w, lay(split, 0.5, -7.2, 5.4), lay(x, 0.3, 1.4, 5.6)), dir: [0.05, 0.68, 1], fill: 0.95 };
  },
  'yakalama-ucu': () => {
    const g = G(at(rb(17, 2.6, 11, 0.3, CONC, 2), 0, -1.3, 0), at(rb(17.4, 0.5, 11.4, 0.2, P(0x6b7380, 0.7), 2), 0, 0.1, 0));
    g.add(at(rb(5, 0.4, 5, 0.15, GALV), 0, 0.5, 0), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(bolt(0.42), a * 1.8, 0.7, b * 1.8, -H)), at(cy(0.75, 0.95, 5, GALV), 0, 3.1, 0), at(cy(1.05, 1.05, 1.2, M.brass, 6), 0, 5.8, 0), at(sp(1.7, M.brass), 0, 7.6, 0));
    const spike = (d, L, r) => {
      const v = new THREE.Vector3(...d).normalize();
      const q = (k) => v.clone().multiplyScalar(k).add(new THREE.Vector3(0, 7.6, 0)).toArray();
      return G(rod(q(1.4), q(1.4 + L), r, M.chrome, r * 0.75), rod(q(1.4 + L), q(1.4 + L * 1.35), r * 0.75, M.chrome, 0.02));
    };
    g.add(spike([0, 1, 0], 5.4, 0.5), range(4, (i) => spike([Math.cos(i * H + 0.5), 0.75, Math.sin(i * H + 0.5)], 3.2, 0.38)));
    // iniş iletkeni: çıplak bakır, kroşelerle
    g.add(tube([[0.7, 2.2, 0.5], [1.8, 1.5, 1.6], [3.4, 0.85, 2.6], [6, 0.8, 3.4], [8.8, 0.7, 4], [9.2, -0.6, 4.1], [9.2, -3, 4.1]], 0.34, M.cu), at(rb(1.0, 0.9, 1.2, 0.2, M.brass), 5, 0.7, 3.15, 0, -0.3), at(rb(1.0, 0.9, 1.2, 0.2, M.brass), 8, 0.7, 3.85, 0, -0.3), at(rb(1.5, 1.1, 1.5, 0.2, M.brass), 0.4, 2.3, 0.3));
    return { o: g, dir: [0.18, 0.22, 1], ground: false, fill: 0.95 };
  },
  rogar: () => {
    const s = 13;
    const D = 8;
    const wl = (w, h, d, x, y, z, m) => at(rb(w, h, d, 0.12, m, 2), x, y, z);
    const g = G();
    // çevre toprak/çim çerçevesi ve beton çukur
    for (const k of [-1, 1]) g.add(wl(4, 3, 21, k * 8.5, -1.5, 0, SOIL), wl(4.02, 0.4, 21.05, k * 8.5, 0, 0, GRASS), wl(13.1, 3, 4, 0, -1.5, k * 8.5, SOIL), wl(13.1, 0.4, 4.02, 0, 0, k * 8.5, GRASS), wl(1, D, s, k * 6.1, -D / 2 + 0.45, 0, CONC), wl(s - 1.9, D, 1, 0, -D / 2 + 0.45, k * 6.1, CONC));
    g.add(wl(s - 1, 0.4, s - 1, 0, -D + 0.6, 0, SOIL));
    const rodM = P(0xc9824f, 0.32, 0.95);
    g.add(at(cy(0.8, 0.8, 5.6, rodM), -0.4, -4.4, -0.6), at(rb(2.8, 1.7, 2.3, 0.35, M.brass), -0.1, -2.9, -0.6), at(bolt(0.5, M.brass, false), 1.3, -2.9, -0.6, 0, H));
    g.add(strand([[-1.7, -4.4, 0.1], [-1.7, -2.2, 0.1], [-2.4, -0.9, -0.6], [-4, -1.4, -2.4], [-5.9, -2, -3.4]], 0.45), tube([[1.0, -4.0, 0.4], [1.0, -2.2, 0.4], [2, -1, 0], [4, -1.6, -1.4], [5.9, -2.2, -2]], 0.42, M.pen));
    // kapak
    const lid = G(at(rb(12.6, 12.6, 1.1, 0.3, CONC, 3), 0, 0, 0), at(cz(3, 0.12, P(0x2f9e58, 0.5), 64), 0, 1, 0.58), at(pr(4.2, 4.2, earthSign()), 0, 1, 0.66), label('TOPRAKLAMA', 8.6, 1.3, 0, -3.7, 0.57, { c: '#31363f' }), [-1, 1].map((k) => at(rb(2.2, 0.7, 0.1, 0.1, M.ink), k * 4.2, 5.1, 0.53)));
    g.add(at(lid, 17.6, 5.9, -2.4, -0.42, -0.3), wl(14, 3, 21, 17.4, -1.5, 0, SOIL), wl(14.02, 0.4, 21.05, 17.4, 0, 0, GRASS));
    return { o: g, dir: [0.06, 0.95, 1], ground: false, fill: 0.95 };
  },

  // ---------------------------------------------------------------- aydınlatma
  'led-panel': () => {
    const al = P(0xeef0f2, 0.35, 0.3, { clearcoat: 0.3 });
    const L = 15;
    const g = G(at(rb(L, L, 0.6, 0.15, al), 0, 0, 0), at(rb(L - 0.8, L - 0.8, 0.1, 0.04, P(0xb9bec6, 0.5)), 0, 0, 0.27), at(rb(L - 1.1, L - 1.1, 0.12, 0.05, GLOW(0xfff6e4, 1.05)), 0, 0, 0.3));
    const dr = G(at(rb(8.4, 1.8, 3, 0.25, C.white), 0, 0.9, 0), at(pr(6, 2, (x, w) => {
      word(x, 'LED SÜRÜCÜ', w / 2, 0.75, 0.72, TX, 'center');
      word(x, 'sabit akım', w / 2, 1.6, 0.6, '#5a6377', 'center');
    }), 0, 1.81, 0, -H), tube([[4.1, 0.9, 0], [6, 0.7, 0.2], [7.6, 0.4, -2], [6, 0.5, -5], [2, 2, -6]], 0.22, C.white), tel([[-4.1, 0.9, -0.3], [-6, 0.6, -0.2], [-8.6, 0.3, 0.8]], 0.2, M.brown), tel([[-4.1, 0.9, 0.4], [-6, 0.6, 0.6], [-8.4, 0.3, 2]], 0.2, M.cblue));
    return { o: G(stand(g, -1.6, -2, 0.3, -0.3), at(dr, 5.4, 0, 7, 0, 0.2)), dir: [0.05, 0.42, 1], fill: 0.95 };
  },
  'gomme-spot': () => {
    const alu = P(0xb4bac3, 0.4, 0.8);
    const spot = () => {
      const o = G(lzz([[3.0, -0.05], [4.4, 0], [4.4, 0.25], [4.1, 0.5], [3.1, 0.55], [2.9, 0.35], [2.6, -0.8]], WH), at(cz(2.62, 0.1, GLOW(0xffe2ae, 1.15), 64), 0, 0, -0.55), at(cz(3.1, 1.2, M.lgrey), 0, 0, -1.3), at(cz(2.1, 2.4, alu), 0, 0, -3), range(18, (i) => at(rb(0.22, 1.1, 2.4, 0.06, alu), Math.cos((i / 18) * 2 * PI) * 2.5, Math.sin((i / 18) * 2 * PI) * 2.5, -3, 0, 0, (i / 18) * 2 * PI + H)));
      // yaylı mandallar
      for (const k of [-1, 1]) o.add(at(rb(0.8, 1.2, 0.5, 0.1, M.zinc), k * 3.3, 0, -0.5), tube(range(40, (i) => [k * 3.6 + Math.cos(i) * 0.2, 0.45 - (i / 39) * 0.9, -0.9 + Math.sin(i) * 0.2]), 0.06, M.steel, 160), tube([[k * 3.6, 0.4, -0.9], [k * 4.4, 0.4, -2.2], [k * 5.2, 0.35, -3.2], [k * 5.2, -0.35, -3.2], [k * 4.4, -0.4, -2.2], [k * 3.6, -0.4, -0.9]], 0.09, M.steel));
      return o;
    };
    const b = spot();
    b.add(tube([[0, 0, -4.1], [0, 0.4, -5.2], [-1.4, 0.8, -6.6], [-4, 0.4, -7.4]], 0.24, C.white));
    return { o: G(stand(spot(), -5, 0, 0.3, -0.28), at(puff(9, '#ffdf9a', 0.35), -4.6, 4.6, 2.6), stand(b, 5.6, -0.6, PI - 0.75, 0.05)), dir: [0.02, 0.32, 1], fill: 0.95 };
  },
  'serit-led': () => {
    // şerit: makaradan çıkıp masada uzar (LED yüzü öne/dışa)
    const X = -5.6;
    const Z = -1.4;
    const run = range(122, (i) => {
      const t = ((i - 121) / 121) * 2 * PI * 2.6;
      const r = 4.9 + t * 0.075;
      return [X + Math.sin(t) * r, Z + Math.cos(t) * r];
    });
    const q = run.at(-1);
    const c = new THREE.CatmullRomCurve3([...run, [q[0] + 3, q[1] + 0.2], [q[0] + 7, q[1] + 1.5], [q[0] + 11, q[1] + 1.4], [q[0] + 15.4, q[1] + 2.4]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const N = 560;
    const at2 = (i) => c.getPointAt(i / N);
    const off = (i, d) => {
      const t = c.getTangentAt(i / N);
      const p = at2(i);
      return V2(p.x - t.z * d, -(p.z + t.x * d));
    };
    const tape = xt(new THREE.Shape([...range(N + 1, (i) => off(i, 0.06)), ...range(N + 1, (i) => off(N - i, -0.06))]), 1.2, P(0xf6f3ea, 0.5), 0);
    tape.rotation.x = -H;
    const g = G(at(tape, 0, 0.85, 0));
    const on = GLOW(0xffe9bd, 1.6);
    const chip = P(0x23262d, 0.5);
    for (let i = 330; i < N; i += 7) {
      const t = c.getTangentAt(i / N);
      const p = at2(i);
      const o = at(rb(0.36, 0.5, 0.14, 0.04, i % 21 === 0 ? chip : on, 2), p.x - t.z * 0.12, 0.85, p.z + t.x * 0.12);
      o.rotation.y = Math.atan2(-t.z, t.x);
      g.add(o);
    }
    const wh = P(0xdfe3e8, 0.5);
    g.add(at(cy(5.9, 5.9, 0.12, wh), X, 0.06, Z), at(cy(3.3, 3.3, 1.5, wh), X, 0.8, Z), at(cy(1.1, 1.1, 1.54, M.ink), X, 0.8, Z));
    const psu = G(at(rb(11, 3, 5.4, 0.12, P(0xc6ccd3, 0.38, 0.85)), 0, 1.5, 0), at(pr(8, 4.4, (x) => {
      x.fillStyle = '#454c58';
      for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) {
        x.beginPath();
        x.arc(0.3 + i * 0.49 + (j % 2) * 0.24, 0.3 + j * 0.47, 0.15, 0, 7);
        x.fill();
      }
    }), -1.2, 3.01, 0, -H), at(rb(1.6, 1.6, 5.2, 0.1, M.charcoal), 5.9, 0.8, 0), range(5, (i) => at(screw(0.34), 5.9, 1.6, -2 + i, -H)), at(pr(9, 2, (x) => {
      word(x, 'LED SÜRÜCÜ', 0.2, 0.85, 0.85, TX);
      word(x, '230 V~  →  24 V⎓', 0.2, 1.75, 0.75, TX);
    }), -0.6, 1.5, 2.72));
    g.add(at(psu, 6, 0, -6, 0, -0.12));
    return { o: g, dir: [0.05, 0.72, 1], fill: 0.95 };
  },
  projektor: () => {
    const bm = P(0x3e444f, 0.45, 0.2, { clearcoat: 0.25 });
    const ref = P(0xf0f3f7, 0.14, 0.85, { emissive: 0xfff2d8, emissiveIntensity: 0.25 });
    const fl = (pts) => xt(pts, 0.05, ref, 0);
    const g = G(at(rb(17, 12.4, 1.5, 0.7, bm), 0, 0, 0), at(rb(15, 10.4, 0.2, 0.05, ref), 0, 0, 0.7), at(G(fl([[-7.4, -5.1], [7.4, -5.1], [3.3, -2.3], [-3.3, -2.3]]), fl([[-7.4, 5.1], [-3.3, 2.3], [3.3, 2.3], [7.4, 5.1]]), fl([[-7.4, -5.1], [-3.3, -2.3], [-3.3, 2.3], [-7.4, 5.1]]), fl([[7.4, -5.1], [7.4, 5.1], [3.3, 2.3], [3.3, -2.3]])), 0, 0, 0.84), at(rb(6.4, 4.4, 0.2, 0.05, GLOW(0xfffaf0, 1.6)), 0, 0, 0.86), range(13, (i) => at(rb(0.35, 10, 2.2, 0.1, bm), -7.2 + i * 1.2, 0, -1.7)), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(screw(0.36, 'hex', M.steel), a * 7.9, b * 5.6, 0.75)));
    // köşe birleşim çizgileri
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(rod([a * 7.4, b * 5.1, 0.88], [a * 3.3, b * 2.3, 0.88], 0.05, P(0x9aa2ae, 0.4)));
    g.rotation.x = -0.12;
    const br = G(at(rb(19.4, 0.5, 2, 0.1, bm), 0, -8.6, -0.6), [-1, 1].map((k) => [at(rb(0.45, 9.4, 2, 0.1, bm), k * 9.5, -4.2, -0.6), at(cx(0.8, 0.8, M.steel, 6), k * 9.9, 0, -0.4), at(cx(1.1, 0.4, bm, 40), k * 9.1, 0, -0.4)]));
    const all = G(g, br, tube([[3, -5, -2.4], [3.4, -7.4, -4], [6, -8.5, -5.4], [11, -8.4, -5]], 0.4, M.black));
    return { o: G(stand(all, 0, 0, -0.32), at(puff(17, '#fff0cc', 0.35), -0.6, 9, 3)), dir: [0.04, 0.24, 1], fill: 0.92 };
  },
  'acil-cikis': () => {
    const w = 22;
    const h = 11;
    const sg = (x, W, HH) => {
      const u = HH / 10;
      const GR = '#0f9a4c';
      x.fillStyle = GR;
      x.fillRect(0, 0, W, HH);
      x.lineCap = x.lineJoin = 'round';
      const L = (c, lw, ...p) => {
        x.strokeStyle = c;
        x.lineWidth = lw * u;
        x.beginPath();
        p.forEach(([a, b], i) => (i ? x.lineTo(a * u, b * u) : x.moveTo(a * u, b * u)));
        x.stroke();
      };
      const man = (c) => {
        x.fillStyle = c;
        x.beginPath();
        x.arc(11.7 * u, 2.3 * u, 0.72 * u, 0, 7);
        x.fill();
        L(c, 1.3, [12.4, 3.9], [13.1, 5.6]);
        L(c, 0.7, [12.3, 3.6], [10.9, 4.4], [10.0, 3.7]);
        L(c, 0.7, [12.6, 3.6], [14.2, 3.7], [14.9, 5.0]);
        L(c, 0.84, [13.0, 5.8], [11.6, 6.7], [11.9, 8.6]);
        L(c, 0.84, [13.2, 5.8], [14.1, 7.3], [16.0, 7.6]);
      };
      // kapı ve kapıdan sola koşan insan
      x.fillStyle = '#fff';
      x.fillRect(8.9 * u, 1.1 * u, 4.1 * u, 7.9 * u);
      man('#fff');
      x.save();
      x.beginPath();
      x.rect(8.9 * u, 1.1 * u, 4.1 * u, 7.9 * u);
      x.clip();
      man(GR);
      x.restore();
      x.fillStyle = '#fff';
      x.beginPath();
      [[7.6, 4.2], [4.4, 4.2], [4.4, 2.7], [1.3, 5], [4.4, 7.3], [4.4, 5.8], [7.6, 5.8]].forEach(([a, b], i) => (i ? x.lineTo(a * u, b * u) : x.moveTo(a * u, b * u)));
      x.fill();
    };
    const g = G(at(rb(w + 1.4, h + 2.2, 3.4, 0.6, C.white), 0, -0.4, -1.7), at(rb(w + 0.3, h + 0.3, 0.2, 0.08, P(0xc9cdd2, 0.5)), 0, 0, 0), at(scr(w, h, sg, 1.05), 0, 0, 0.12), at(sp(0.2, lit(0x35e06a, 2)), w / 2 - 0.8, -h / 2 - 0.7, 0.02), at(cz(0.24, 0.2, M.red, 24), w / 2 - 1.8, -h / 2 - 0.7, 0.04));
    return { o: stand(g, 0, 0, -0.28), dir: [0.04, 0.2, 1], fill: 0.94 };
  },
  etanj: () => {
    const L = 27;
    const base = P(0x9aa2ac, 0.5, 0, { clearcoat: 0.15 });
    const sec = (r, m, d) => {
      const s = new THREE.Shape();
      s.moveTo(-r, 0);
      s.bezierCurveTo(-r, r * 1.05, r, r * 1.05, r, 0);
      s.lineTo(-r, 0);
      const o = xt(s, d, m, 0.12);
      o.rotation.y = H;
      return G(o);
    };
    const g = G(at(sec(2.7, P(0xf1f5fb, 0.3, 0, { clearcoat: 0.6, emissive: 0xeaf2ff, emissiveIntensity: 0.1 }), L - 1), 0, 0.1, 0), range(9, (i) => {
      // difüzörün boyuna yivleri
      const u = 0.14 + i * 0.09;
      const q = 1 - u;
      return at(cx(0.045, L - 1.6, P(0xc4cede, 0.4), 12), 0, 0.1 + 2.7 * 1.05 * 3 * u * q, -2.7 * (q ** 3 + 3 * q * q * u - 3 * q * u * u - u ** 3));
    }), [-1, 1].map((k) => at(sec(2.85, base, 0.9), k * (L / 2 - 0.4), 0.06, 0)), at(rb(L, 1.7, 6.2, 0.6, base), 0, -0.7, 0));
    for (const x of [-10.5, -3.5, 3.5, 10.5]) for (const k of [-1, 1]) g.add(at(rb(1.5, 1.7, 0.4, 0.12, M.zinc), x, -0.2, k * 3.1), at(rb(1.1, 0.5, 0.5, 0.12, M.zinc), x, 0.65, k * 2.95));
    g.add(at(cx(0.9, 0.9, M.charcoal, 6), L / 2 + 0.4, -0.7, 0), at(cx(0.7, 0.7, M.charcoal), L / 2 + 1.1, -0.7, 0), tube([[L / 2 + 1, -0.7, 0], [L / 2 + 3, -0.7, 0], [L / 2 + 5, -0.9, 2], [L / 2 + 5, -1.1, 5]], 0.42, C.white), at(pr(5, 1.2, T('IP65', { c: '#fff', s: 0.95 })), -7, -0.75, 3.12));
    return { o: drop(G(at(g, 0, 0, 0, 0, 0.5))), dir: [0.02, 0.62, 1], fill: 0.95 };
  },
  'bahce-armaturu': () => {
    const bm = P(0x3c424d, 0.45, 0.25, { clearcoat: 0.3 });
    const opal = GLOW(0xffe4b0, 1.05);
    const g = G(at(rb(30, 1.4, 14, 0.4, GRASS, 2), 0, -0.7, 0), at(rb(30.05, 1.6, 14.05, 0.3, SOIL, 2), 0, -1.7, 0));
    // direk + küre
    const p = G(at(rb(4.4, 0.6, 4.4, 0.2, CONC, 2), 0, 0.2, 0), at(cy(1.5, 1.6, 0.5, bm), 0, 0.7, 0), range(4, (i) => at(bolt(0.28, M.steel), Math.cos(i * H + 0.78) * 1.2, 0.95, Math.sin(i * H + 0.78) * 1.2, -H)), lz([[0.75, 0.9], [0.62, 1.6], [0.5, 12.4], [0.9, 12.8], [1.5, 13.2], [1.5, 13.7], [0, 13.7]], bm), at(sp(2.9, opal), 0, 16.2, 0), at(lz([[0.9, 0], [0.7, 0.4], [0.2, 0.7], [0, 0.72]], bm), 0, 18.9, 0), at(rb(0.7, 1.6, 0.12, 0.04, P(0x2c3039, 0.5)), 0, 3, 0.62));
    // alçak (bollard) armatür
    const b = G(at(cy(2.1, 2.2, 0.5, CONC), 0, 0.2, 0), at(cy(1.55, 1.55, 7, bm), 0, 3.9, 0), at(cy(1.4, 1.4, 2.6, opal), 0, 8.6, 0), range(4, (i) => at(cy(0.15, 0.15, 2.6, bm, 16), Math.cos(i * H + 0.4) * 1.42, 8.6, Math.sin(i * H + 0.4) * 1.42)), range(3, (i) => at(tor(1.44, 0.1, bm), 0, 7.95 + i * 0.65, 0, H)), at(lz([[1.7, 0], [1.75, 0.3], [1.3, 0.9], [0, 1.15]], bm), 0, 9.9, 0));
    g.add(at(p, -5.4, 0, -1.4), at(b, 7, 0, 1.6), at(puff(12, '#ffd98c', 0.5), -5.4, 16.2, 1), at(puff(8, '#ffd98c', 0.45), 7, 8.8, 3));
    return { o: g, dir: [0.16, 0.24, 1], ground: false, fill: 0.95 };
  },
};
