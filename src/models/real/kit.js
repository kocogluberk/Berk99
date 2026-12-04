// Gerçek ölçülü 3B model kiti: tüm boyutlar üretici datasheet'lerinden milimetre olarak verilir,
// sahne birimine mm() ile çevrilir (breadboard adımı 0,5 birim = 2,54 mm → 1 birim = 5,08 mm).
// Paket kurucuları: DIP, TO-92, TO-220, TO-126, eksenel (direnç/diyot), radyal (elektrolitik, seramik, film),
// LED, pin başlığı, baskı devre kartı (lehim maskesi + serigrafi + pedler), SMD kılıflar, kristal, vida klemens.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const UNIT_MM = 5.08;
/** milimetre → sahne birimi */
export const mm = (v) => v / UNIT_MM;

// ---------------------------------------------------------------- malzemeler

const cache = new Map();
/** Önbellekli fiziksel malzeme */
export function pbr(color, { metal = 0, rough = 0.6, clearcoat = 0, transmission = 0, opacity = 1, ior, thickness, emissive, map, noise = true } = {}) {
  const key = JSON.stringify([color, metal, rough, clearcoat, transmission, opacity, ior, thickness, emissive, map ? map.uuid : 0, noise]);
  if (cache.has(key)) return cache.get(key);
  const P = { color, metalness: metal, roughness: rough };
  if (map) P.map = map;
  if (emissive != null) P.emissive = emissive;
  let m;
  if (clearcoat || transmission) {
    m = new THREE.MeshPhysicalMaterial({ ...P, clearcoat, clearcoatRoughness: 0.15, transmission, ior: ior ?? 1.5, thickness: thickness ?? 0.2 });
  } else m = new THREE.MeshStandardMaterial(P);
  if (opacity < 1) {
    m.transparent = true;
    m.opacity = opacity;
  }
  if (noise && !metal && !transmission) m.roughnessMap = grainTex();
  cache.set(key, m);
  return m;
}

let grain = null;
/** Plastik ve maske yüzeyleri için ince pürüz dokusu (bilgisayar grafiği gibi kusursuz görünmesin) */
export function grainTex() {
  if (grain) return grain;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(128, 128);
  let s = 12345;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 16807) % 2147483647;
    const v = 200 + ((s / 2147483647) * 55) | 0;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grain = new THREE.CanvasTexture(c);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(4, 4);
  return grain;
}

export const M = {
  tin: () => pbr(0xd9dce1, { metal: 1, rough: 0.28 }), // kalaylı bakır bacak
  gold: () => pbr(0xe8c66a, { metal: 1, rough: 0.22 }), // altın kaplama pin
  copper: () => pbr(0xc8773c, { metal: 1, rough: 0.32 }),
  nickel: () => pbr(0xbfc4ca, { metal: 1, rough: 0.35 }),
  alu: () => pbr(0xc6cbd1, { metal: 0.9, rough: 0.35 }),
  steel: () => pbr(0x9aa1a9, { metal: 0.95, rough: 0.4 }),
  brass: () => pbr(0xc9a44a, { metal: 1, rough: 0.35 }),
  solder: () => pbr(0xcfd3d8, { metal: 1, rough: 0.18 }),
  epoxy: () => pbr(0x1b1c1f, { rough: 0.62 }), // kalıp epoksi (IC, TO-92)
  black: () => pbr(0x141518, { rough: 0.55 }),
  nylon: () => pbr(0x1d1e22, { rough: 0.7 }), // başlık plastiği
  white: () => pbr(0xf1f1ee, { rough: 0.55 }),
  cream: () => pbr(0xe9e2cf, { rough: 0.7 }),
  fr4: () => pbr(0xb9a46a, { rough: 0.8 }), // kart kenarı (cam elyaf)
  ceramic: () => pbr(0xe8e4da, { rough: 0.85 }),
  rubber: () => pbr(0x101012, { rough: 0.9 }),
  glass: () => pbr(0xe8f2f4, { rough: 0.05, opacity: 0.35, noise: false }),
};

export const MASK = {
  green: 0x0f6b3a,
  blue: 0x1546a3,
  black: 0x15171a,
  red: 0xb3121b,
  purple: 0x4b2a86,
  yellow: 0xd7b21f,
  white: 0xe9ece9,
  teal: 0x0b6f72,
};

// ---------------------------------------------------------------- doku ve baskı

/** Kanvas dokusu: draw(ctx, w, h) */
export function canvasTex(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.round(w));
  c.height = Math.max(4, Math.round(h));
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData = { canvas: c };
  return t;
}

// aynı yazı (ör. her direncin değer baskısı, kart etiketleri) her yeniden kurulumda yeniden çizilip GPU'ya yüklenmesin
const TEXT_CACHE = new Map();

/**
 * Yüzeye basılmış/lazerle kazınmış yazı (yatay düzlem, üstten okunur).
 * w, d: sahne birimi; lines: satırlar; size: satır yüksekliği (mm)
 */
export function printText(lines, w, d, { color = '#d9dade', weight = 600, family = 'Arial, Helvetica, sans-serif', align = 'center', opacity = 0.9, sizeMm, px = 96 } = {}) {
  const arr = Array.isArray(lines) ? lines : [lines];
  const W = Math.round(w * UNIT_MM * px * 0.25) * 4 || 64;
  const H = Math.round(d * UNIT_MM * px * 0.25) * 4 || 32;
  const key = JSON.stringify([arr, W, H, color, weight, family, align, sizeMm, px]);
  let tex = TEXT_CACHE.get(key);
  if (!tex) {
    tex = canvasTex(W, H, (ctx) => {
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      const n = arr.length;
      const lh = H / n;
      const maxLen = Math.max(...arr.map((l) => l.length), 1);
      const size = sizeMm ? sizeMm * px * 0.5 : Math.min(lh * 0.8, (W / maxLen) * 1.7);
      ctx.font = `${weight} ${size}px ${family}`;
      arr.forEach((l, i) => ctx.fillText(l, align === 'center' ? W / 2 : align === 'left' ? 2 : W - 2, lh * (i + 0.5) + 1, W - 4));
    });
    if (TEXT_CACHE.size >= 400) TEXT_CACHE.delete(TEXT_CACHE.keys().next().value);
    TEXT_CACHE.set(key, tex);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2;
  m.userData.keep = true;
  m.renderOrder = 1;
  return m;
}

/** Herhangi bir düzlem dokulu yüz (dikey yüzeyler için rotasyonu çağıran ayarlar) */
export function decal(w, h, draw, { px = 96, opacity = 1, transparent = true } = {}) {
  const tex = canvasTex(w * UNIT_MM * px * 0.5, h * UNIT_MM * px * 0.5, draw);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent, opacity, depthWrite: !transparent, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.userData.keep = true;
  return m;
}

// ---------------------------------------------------------------- temel geometri

export function rbox(w, h, d, material, r = 0.02, seg = 2) {
  const rr = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const m = new THREE.Mesh(rr > 0.002 ? new RoundedBoxGeometry(w, h, d, seg, rr) : new THREE.BoxGeometry(w, h, d), material);
  return m;
}
export function at(o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z);
  return o;
}
export function cylY(rt, rb, h, material, seg = 24) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
}
export function cylX(r, len, material, seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateZ(Math.PI / 2);
  return new THREE.Mesh(g, material);
}
export function cylZ(r, len, material, seg = 24) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, material);
}
/** Profilden dönel gövde (y ekseni etrafında): [[r, y], ...] */
export function lathe(profile, material, seg = 32) {
  return new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 1e-4), y)), seg), material);
}
/** x ekseni boyunca dönel gövde: [[x, r], ...] */
export function latheX(profile, material, seg = 32) {
  const g = new THREE.LatheGeometry(profile.map(([x, r]) => new THREE.Vector2(Math.max(r, 1e-4), x)), seg);
  g.rotateZ(-Math.PI / 2);
  return new THREE.Mesh(g, material);
}

/** Çoklu nokta boyunca yuvarlak tel (bacak); köşeler küçük yarıçapla yumuşatılır */
export function wirePath(points, r, material = M.tin(), seg = 8) {
  const pts = points.map((p) => new THREE.Vector3(...p));
  const path = new THREE.CurvePath();
  for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const n = Math.max(2, (pts.length - 1) * 6);
  return new THREE.Mesh(new THREE.TubeGeometry(path, n, r, seg, false), material);
}
/** Dikdörtgen kesitli şerit bacak (DIP, TO-220): a → b, genişlik w, kalınlık t, yön düzlemi up */
export function strip(a, b, w, t, material = M.tin()) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, Math.max(len, 1e-4), t), material);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return m;
}
/** Ekstrüzyon (yatay şekil, y yukarı): pts xz düzleminde [[x, z], ...], h yükseklik */
export function extrudeXZ(pts, h, material, holes = [], bevel = 0) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const hole of holes) s.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 16 });
  g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, material);
}
export function roundRectPts(w, d, r, seg = 4) {
  const pts = [];
  const hw = w / 2;
  const hd = d / 2;
  r = Math.min(r, hw, hd);
  const corners = [
    [hw - r, hd - r, 0],
    [-hw + r, hd - r, Math.PI / 2],
    [-hw + r, -hd + r, Math.PI],
    [hw - r, -hd + r, (3 * Math.PI) / 2],
  ];
  for (const [cx, cz, a0] of corners) for (let i = 0; i <= seg; i++) {
    const a = a0 + (i / seg) * (Math.PI / 2);
    pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
  return pts;
}
export function circlePts(cx, cz, r, seg = 20) {
  const pts = [];
  for (let i = 0; i < seg; i++) {
    const a = (-i / seg) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
  }
  return pts;
}

// ---------------------------------------------------------------- baskı devre kartı

/**
 * Baskı devre kartı. w, d: sahne birimi. Üst yüzey kanvasla çizilir: lehim maskesi rengi, serigrafi, açık pedler.
 * opts.draw(ctx, S) — S: { px (birim başına piksel), x(u) z(u) dönüşümleri, w, d }
 * holes: [[x, z, r]] montaj delikleri (kaplamalı halka çizilir)
 */
export function pcb(w, d, { color = 'green', t = mm(1.6), radius = mm(1), holes = [], draw, px = 140, finish = 'hasl' } = {}) {
  const g = new THREE.Group();
  const maskHex = MASK[color] ?? color;
  const W = Math.round(w * px);
  const H = Math.round(d * px);
  const S = { px, w, d, x: (u) => (u + w / 2) * px, z: (u) => (u + d / 2) * px, r: (u) => u * px };
  const padCol = finish === 'enig' ? '#e2c36b' : '#d4d7dc';
  S.padCol = padCol;
  S.silk = color === 'white' || color === 'yellow' ? '#1a1a1a' : '#f2f2ee';
  S.mask = '#' + new THREE.Color(maskHex).getHexString();
  const tex = canvasTex(W, H, (ctx) => {
    ctx.fillStyle = S.mask;
    ctx.fillRect(0, 0, W, H);
    // bakır izlerinin maskeden hafif kabarık görünümü
    if (draw) draw(ctx, S);
    for (const [hx, hz, hr] of holes) {
      ctx.fillStyle = padCol;
      ctx.beginPath();
      ctx.arc(S.x(hx), S.z(hz), S.r(hr * 1.7), 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const shape = roundRectPts(w, d, radius);
  const hl = holes.map(([hx, hz, hr]) => circlePts(hx, hz, hr, 18));
  const s = new THREE.Shape(shape.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const h of hl) s.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 12 });
  geo.rotateX(-Math.PI / 2);
  // kapak yüzlerinin uv'leri şekil koordinatları: [−w/2, w/2] → [0, 1]
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, 1 - (pos.getZ(i) + d / 2) / d);
  }
  tex.flipY = true;
  const topMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.05, roughnessMap: grainTex() });
  const board = new THREE.Mesh(geo, [topMat, M.fr4()]);
  g.add(board);
  g.userData.pcbTex = tex;
  g.userData.pcbS = S;
  g.userData.pcbT = t;
  return g;
}

/** Kart serigrafisinde yazı (kanvas çizim yardımcısı). x, z sahne birimi; h mm cinsinden yazı yüksekliği */
export function silkText(ctx, S, text, x, z, hMm = 1.2, { align = 'center', color, weight = 700, rot = 0, family = 'Arial, sans-serif' } = {}) {
  ctx.save();
  ctx.translate(S.x(x), S.z(z));
  ctx.rotate(rot);
  ctx.fillStyle = color || S.silk;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${S.r(mm(hMm))}px ${family}`;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}
/** Serigrafide dikdörtgen çerçeve */
export function silkRect(ctx, S, x, z, w, d, lw = 0.15) {
  ctx.strokeStyle = S.silk;
  ctx.lineWidth = S.r(mm(lw));
  ctx.strokeRect(S.x(x - w / 2), S.z(z - d / 2), S.r(w), S.r(d));
}
/** Kaplamalı delik pedi (THT) */
export function silkPad(ctx, S, x, z, rMm = 0.85, square = false) {
  ctx.fillStyle = S.padCol;
  const r = S.r(mm(rMm));
  if (square) ctx.fillRect(S.x(x) - r, S.z(z) - r, 2 * r, 2 * r);
  else {
    ctx.beginPath();
    ctx.arc(S.x(x), S.z(z), r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath();
  ctx.arc(S.x(x), S.z(z), r * 0.48, 0, Math.PI * 2);
  ctx.fill();
}
/** Bakır yol (maskenin altında: maskeden biraz açık ton) */
export function trace(ctx, S, pts, wMm = 0.3) {
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = S.r(mm(wMm));
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath();
  pts.forEach(([x, z], i) => (i ? ctx.lineTo(S.x(x), S.z(z)) : ctx.moveTo(S.x(x), S.z(z))));
  ctx.stroke();
}

// ---------------------------------------------------------------- pin başlıkları

const PIN = mm(0.64);
/**
 * Erkek pin başlığı. pins: [[x, z]] (terminal noktaları, y = 0 breadboard yüzeyi);
 * plastik gövde kart altında (boardY − 2,5 mm), pinler kartın üstüne 3 mm çıkar.
 * Dönüş: grup. (Modül kartı başlığın üstüne oturur: boardY = mm(2.5) + 0)
 */
export function headerDown(pins, boardY, { above = mm(2.2), below = mm(3), housing = true, gold = true } = {}) {
  const g = new THREE.Group();
  const pm = gold ? M.gold() : M.tin();
  const hy = boardY - mm(2.5) / 2;
  for (const [x, z] of pins) {
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(PIN, boardY + above + below, PIN), pm), x, (boardY + above - below) / 2, z));
    if (housing) g.add(at(rbox(mm(2.5), mm(2.5), mm(2.5), M.nylon(), mm(0.25)), x, hy, z));
  }
  return g;
}
/** Dişi başlık sırası (kart üstünde, Arduino tarzı): n pin, x yönünde, sol uç x0 */
export function femaleHeader(n, x0, z, y, { pitch = mm(2.54), dir = 'x' } = {}) {
  const g = new THREE.Group();
  const L = n * pitch;
  const h = mm(8.5);
  const body = rbox(dir === 'x' ? L : mm(2.54), h, dir === 'x' ? mm(2.54) : L, M.nylon(), mm(0.3));
  g.add(at(body, dir === 'x' ? x0 + L / 2 - pitch / 2 : x0, y + h / 2, dir === 'x' ? z : z + L / 2 - pitch / 2));
  for (let i = 0; i < n; i++) {
    const hole = rbox(mm(1), mm(0.2), mm(1), M.black(), 0);
    const xx = dir === 'x' ? x0 + i * pitch : x0;
    const zz = dir === 'x' ? z : z + i * pitch;
    g.add(at(hole, xx, y + h + mm(0.01), zz));
  }
  return g;
}
/** Kart üstünde dik erkek başlık (pinler yukarı) */
export function maleHeaderUp(n, x0, z, y, { pitch = mm(2.54), dir = 'x', rows = 1, gold = true } = {}) {
  const g = new THREE.Group();
  const pm = gold ? M.gold() : M.tin();
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const xx = dir === 'x' ? x0 + i * pitch : x0 + r * pitch;
    const zz = dir === 'x' ? z + r * pitch : z + i * pitch;
    g.add(at(rbox(mm(2.5), mm(2.5), mm(2.5), M.nylon(), mm(0.25)), xx, y + mm(1.25), zz));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(PIN, mm(8.5), PIN), pm), xx, y + mm(8.5) / 2 - mm(0.5), zz));
  }
  return g;
}
/** Dik açılı (90°) erkek başlık: pinler kart kenarından −z yönüne yatay çıkar, kart altına iner */
export function headerRightAngle(pins, boardY, { out = mm(6), gold = true } = {}) {
  const g = new THREE.Group();
  const pm = gold ? M.gold() : M.tin();
  for (const [x, z] of pins) {
    g.add(at(rbox(mm(2.5), mm(2.5), mm(2.5), M.nylon(), mm(0.25)), x, boardY + mm(1.25), z));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(PIN, boardY + mm(1.2), PIN), pm), x, (boardY + mm(1.2)) / 2, z));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(PIN, PIN, out), pm), x, boardY + mm(1.2), z - out / 2));
  }
  return g;
}

// ---------------------------------------------------------------- entegre kılıfları

/**
 * DIP (PDIP) — JEDEC MS-001: gövde genişliği 6,35 mm, uzunluk n/2·2,54 + 1,1 mm, kalınlık 3,3 mm,
 * oturma düzleminden 0,5 mm yukarıda; bacaklar üstte 1,52 mm, altta 0,46 mm genişlik, 0,25 mm kalınlık.
 * pins: localTerminals (pin 1 sol alt). marking: satırlar. Dönüş: grup (gövde üst yüzü y = topY)
 */
export function dip(pins, { marking = [], logo, color = 0x18191c, width = mm(7.62), bodyW = mm(6.35), height = mm(3.3), seat = mm(0.6), y0 = 0 } = {}) {
  const g = new THREE.Group();
  const n = pins.length;
  const xs = pins.map((p) => p.x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const zs = pins.map((p) => p.z);
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const L = (Math.max(...xs) - Math.min(...xs)) + mm(n <= 8 ? 4.5 : 3.6);
  const bodyMat = pbr(color, { rough: 0.6 });
  const yb = y0 + seat;
  // kalıp gövdesi: hafif eğimli yanlar (çekme açısı) ve ortada ayrım çizgisi
  const half = height / 2;
  const top = rbox(L, half, bodyW * 0.97, bodyMat, mm(0.35));
  const bot = rbox(L, half, bodyW, bodyMat, mm(0.35));
  g.add(at(bot, cx, yb + half / 2, cz), at(top, cx, yb + half * 1.5, cz));
  const topY = yb + height;
  // pin 1 çentiği (yarım ay) ve nokta çukuru
  const notch = cylY(mm(0.9), mm(0.9), mm(0.25), pbr(0x0e0e10, { rough: 0.8 }), 20);
  g.add(at(notch, cx - L / 2 + mm(0.05), topY - mm(0.1), cz));
  const dot = cylY(mm(0.45), mm(0.45), mm(0.12), pbr(0x101113, { rough: 0.3 }), 16);
  g.add(at(dot, cx - L / 2 + mm(1.6), topY - mm(0.03), cz + bodyW / 2 - mm(1.3)));
  // bacaklar
  const lm = M.tin();
  for (const p of pins) {
    const side = Math.sign(p.z - cz) || 1;
    const zEdge = cz + side * bodyW / 2;
    const zLeg = p.z;
    const ys = yb + half; // gövde ortasından çıkar
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(1.4), mm(0.25), Math.abs(zLeg - zEdge) + mm(0.2)), lm), p.x, ys, (zEdge + zLeg) / 2));
    // omuz (geniş) + uç (ince) dikey kısım
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(1.4), ys - y0 - mm(1.2), mm(0.25)), lm), p.x, (ys + y0 + mm(1.2)) / 2, zLeg));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.46), mm(3.6), mm(0.25)), lm), p.x, y0 + mm(1.2) - mm(1.8), zLeg));
  }
  if (marking.length) {
    const t = printText(marking, L * 0.78, bodyW * 0.62, { color: '#c9cbd0', weight: 600, opacity: 0.85 });
    g.add(at(t, cx + mm(0.6), topY + mm(0.01), cz));
  }
  if (logo) {
    const t = printText([logo], mm(3), mm(1.6), { color: '#bfc1c6', weight: 800, opacity: 0.8 });
    g.add(at(t, cx - L / 2 + mm(3.2), topY + mm(0.01), cz - bodyW / 2 + mm(1.3)));
  }
  g.userData.topY = topY;
  g.userData.body = { cx, cz, L, W: bodyW };
  return g;
}

/**
 * TO-92 (JEDEC TO-226): yarım silindir gövde Ø 4,8 mm, yükseklik 4,8 mm; düz yüz +z (izleyiciye) dönük;
 * bacaklar 0,45 mm, adım 1,27 mm gövdede → terminallere doğru açılır. pins: [[x, z]] 3 terminal.
 */
export function to92(pins, { marking = [], color = 0x18191c, flatTo = -1, standoff = mm(3) } = {}) {
  const g = new THREE.Group();
  const cx = pins.reduce((s, p) => s + p[0], 0) / pins.length;
  const cz = pins.reduce((s, p) => s + p[1], 0) / pins.length;
  const R = mm(2.4);
  const H = mm(4.8);
  const by = standoff;
  // D şekli: yarım daire + düz kesim (gerçekte düz yüz merkezden 0,9 mm önde)
  const pts = [];
  const cut = mm(0.9);
  const a0 = Math.asin(cut / R);
  for (let i = 0; i <= 28; i++) {
    const a = Math.PI + a0 + (i / 28) * (Math.PI - 2 * a0) + 0;
    pts.push([Math.cos(a) * R, Math.sin(a) * R]);
  }
  const shape = pts.map(([x, z]) => [x, -z]);
  // çıkıntılar: gövde y ekseninde bevel'lı ekstrüzyon
  const body = extrudeXZ(shape.map(([x, z]) => [x, z * flatTo]), H - mm(0.6), pbr(color, { rough: 0.58 }), [], mm(0.3));
  body.position.set(cx, by + mm(0.3), cz);
  g.add(body);
  const topY = by + H;
  if (marking.length) {
    const t = decal(mm(4.2), mm(3.2), (ctx, W, Hh) => {
      ctx.fillStyle = '#cfd1d5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const n = marking.length;
      ctx.font = `600 ${(Hh / n) * 0.62}px Arial, sans-serif`;
      marking.forEach((l, i) => ctx.fillText(l, W / 2, (Hh / n) * (i + 0.5), W * 0.95));
    }, { opacity: 0.85 });
    t.position.set(cx, by + H / 2 + mm(0.2), cz + (cut - mm(0.34)) * flatTo); // bevel 0,3 mm dışarı taşar
    if (flatTo > 0) t.rotation.y = Math.PI;
    g.add(t);
  }
  // bacaklar: gövdeden 1,27 mm aralıkla çıkar, 2 mm aşağıda terminale kıvrılır
  pins.forEach(([px, pz], i) => {
    const sx = cx + (i - (pins.length - 1) / 2) * mm(1.27);
    const pts2 = [
      [sx, by + mm(0.3), cz],
      [sx, by - mm(0.6), cz],
      [px, Math.max(mm(0.8), by - mm(2.2)), pz],
      [px, 0, pz],
    ];
    g.add(wirePath(pts2, mm(0.23), M.tin(), 6));
  });
  g.userData.topY = topY;
  return g;
}

/**
 * TO-220 (JEDEC TO-220AB): gövde 10 × 9,2 × 4,5 mm, soğutucu tab 1,3 mm kalınlık, Ø 3,6 mm delik;
 * bacaklar 0,8 mm, adım 2,54 mm, gövde altından 13 mm. Dik montaj, tab −z (arkada).
 */
export function to220(pins, { marking = [], tabHeight = mm(6.3), bodyH = mm(9.2), lift = mm(3.5), tab = true } = {}) {
  const g = new THREE.Group();
  const cx = pins.reduce((s, p) => s + p[0], 0) / pins.length;
  const cz = pins.reduce((s, p) => s + p[1], 0) / pins.length;
  const W = mm(10);
  const T = mm(4.5);
  const y0 = lift;
  g.add(at(rbox(W, bodyH, T, M.epoxy(), mm(0.4)), cx, y0 + bodyH / 2, cz));
  if (tab) {
    const tabMat = M.nickel();
    const tabT = mm(1.3);
    const tabG = extrudeXZ(
      [[-W / 2, 0], [W / 2, 0], [W / 2, tabHeight + bodyH], [-W / 2, tabHeight + bodyH]],
      tabT,
      tabMat,
      [circlePts(0, bodyH + tabHeight - mm(2.8), mm(1.8), 24)],
    );
    // xz şeklini dikey düzleme çevir: z ekseni yukarı olacak şekilde döndür
    tabG.rotation.set(-Math.PI / 2, 0, 0);
    tabG.position.set(cx, y0, cz - T / 2 - mm(0.01));
    g.add(tabG);
  }
  if (marking.length) {
    const t = decal(W * 0.85, bodyH * 0.6, (ctx, w, h) => {
      ctx.fillStyle = '#d2d4d8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const n = marking.length;
      ctx.font = `600 ${Math.min((h / n) * 0.6, (w / Math.max(...marking.map((m) => m.length))) * 1.6)}px Arial, sans-serif`;
      marking.forEach((l, i) => ctx.fillText(l, w / 2, (h / n) * (i + 0.5)));
    }, { opacity: 0.85 });
    t.position.set(cx, y0 + bodyH * 0.55, cz + T / 2 + mm(0.02));
    g.add(t);
  }
  pins.forEach(([px, pz], i) => {
    const sx = cx + (i - (pins.length - 1) / 2) * mm(2.54);
    // geniş omuz + ince bacak
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(1.4), mm(2), mm(0.5)), M.tin()), sx, y0 - mm(1), cz));
    g.add(strip([sx, y0 - mm(2), cz], [px, mm(0.6), pz], mm(0.8), mm(0.45)));
    g.add(strip([px, mm(0.6), pz], [px, 0, pz], mm(0.8), mm(0.45)));
  });
  g.userData.topY = y0 + bodyH + (tab ? tabHeight : 0);
  return g;
}

/** TO-126 (BD139 gibi): 8 × 11 × 2,7 mm, arkada metal yüz, üstte Ø 3,2 mm delik */
export function to126(pins, { marking = [], lift = mm(3) } = {}) {
  const g = new THREE.Group();
  const cx = pins.reduce((s, p) => s + p[0], 0) / pins.length;
  const cz = pins.reduce((s, p) => s + p[1], 0) / pins.length;
  const W = mm(7.8);
  const H = mm(11);
  const T = mm(2.7);
  const body = extrudeXZ([[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], T, M.epoxy(), [circlePts(0, H - mm(3.2), mm(1.6), 20)], mm(0.15));
  body.rotation.set(-Math.PI / 2, 0, 0);
  body.position.set(cx, lift, cz + T / 2);
  g.add(body);
  const back = rbox(W * 0.86, H * 0.55, mm(0.1), M.nickel(), 0);
  g.add(at(back, cx, lift + H * 0.28, cz - T / 2 - mm(0.08)));
  if (marking.length) {
    const t = decal(W * 0.85, mm(4), (ctx, w, h) => {
      ctx.fillStyle = '#d2d4d8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${(h / marking.length) * 0.6}px Arial`;
      marking.forEach((l, i) => ctx.fillText(l, w / 2, (h / marking.length) * (i + 0.5)));
    }, { opacity: 0.85 });
    t.position.set(cx, lift + mm(3), cz + T / 2 + mm(0.2));
    g.add(t);
  }
  pins.forEach(([px, pz], i) => {
    const sx = cx + (i - (pins.length - 1) / 2) * mm(2.28);
    g.add(strip([sx, lift + mm(0.4), cz], [sx, lift - mm(1.2), cz], mm(0.8), mm(0.5)));
    g.add(strip([sx, lift - mm(1.2), cz], [px, mm(0.5), pz], mm(0.6), mm(0.45)));
    g.add(strip([px, mm(0.5), pz], [px, 0, pz], mm(0.6), mm(0.45)));
  });
  g.userData.topY = lift + H;
  return g;
}

// ---------------------------------------------------------------- eksenel parçalar

/** Eksenel bacaklar: gövde ucundan çıkıp 1 mm sonra 90° bükülür (yuvarlak köşe) */
export function axialLeads(g, half, bodyHalf, y, r = mm(0.3)) {
  for (const s of [-1, 1]) {
    const bend = Math.max(bodyHalf + mm(1.2), half - mm(0.8));
    g.add(wirePath([[s * (bodyHalf - mm(0.3)), y, 0], [s * (bend - mm(0.4)), y, 0], [s * half, y - mm(0.6), 0], [s * half, 0, 0]], r));
  }
}

/** DO-35 cam diyot (1N4148): Ø 1,9 × 4,0 mm, siyah katot halkası */
export function do35(half, { band = 0x111111, y = mm(1.8), bodyColor = 0xd06d4f } = {}) {
  const g = new THREE.Group();
  const L = mm(4);
  const R = mm(0.95);
  const glass = pbr(0xc56a3a, { rough: 0.08, opacity: 0.6, noise: false });
  const body = latheX([[-L / 2, 0.001], [-L / 2, R * 0.85], [-L / 2 + mm(0.3), R], [L / 2 - mm(0.3), R], [L / 2, R * 0.85], [L / 2, 0.001]], glass);
  body.position.y = y;
  g.add(body);
  // iç: iki slug ve kırmızımsı silisyum
  g.add(at(cylX(R * 0.45, L * 0.55, pbr(bodyColor, { metal: 0.6, rough: 0.3 })), 0, y, 0));
  const ring = cylX(R * 1.03, mm(0.6), pbr(band, { rough: 0.5 }));
  g.add(at(ring, L / 2 - mm(0.65), y, 0));
  axialLeads(g, half, L / 2, y, mm(0.25));
  return g;
}

/** DO-41 plastik diyot (1N4007): Ø 2,7 × 5,2 mm siyah, gri katot bandı ve baskı */
export function do41(half, { marking = '1N4007', L = mm(5.2), R = mm(1.35), y = mm(2), bandColor = 0xc9ccd1, body = 0x1a1b1e, lead = mm(0.4) } = {}) {
  const g = new THREE.Group();
  const bm = pbr(body, { rough: 0.45 });
  const b = latheX([[-L / 2, 0.001], [-L / 2, R * 0.8], [-L / 2 + mm(0.4), R], [L / 2 - mm(0.4), R], [L / 2, R * 0.8], [L / 2, 0.001]], bm);
  b.position.y = y;
  g.add(b);
  g.add(at(cylX(R * 1.012, mm(0.9), pbr(bandColor, { rough: 0.5 })), L / 2 - mm(1), y, 0));
  if (marking) {
    const t = printText([marking], L * 0.62, R * 0.9, { color: '#c9ccd1', opacity: 0.85 });
    g.add(at(t, -mm(0.5), y + R * 0.995, 0));
  }
  axialLeads(g, half, L / 2, y, lead / 2);
  return g;
}

// ---------------------------------------------------------------- radyal parçalar

/** Radyal bacaklar: gövde altından (±pitch/2) terminallere */
export function radialLeads(g, pins, from, y, r = mm(0.25), mat = M.tin()) {
  pins.forEach(([px, pz], i) => {
    const [fx, fz] = from[i];
    const pts = Math.hypot(px - fx, pz - fz) < 1e-3
      ? [[fx, y, fz], [px, 0, pz]]
      : [[fx, y, fz], [fx, Math.max(y - mm(1.5), mm(1.2)), fz], [px, mm(0.8), pz], [px, 0, pz]];
    g.add(wirePath(pts, r, mat));
  });
}

/** Elektrolitik kondansatör ölçüleri (Ø × L mm): standart 105 °C seriler */
export function capSize(uF, V) {
  const cv = uF * Math.max(6.3, V);
  const table = [
    [60, 4, 7],
    [800, 5, 11],
    [2500, 6.3, 11],
    [6000, 8, 11.5],
    [10000, 8, 15],
    [18000, 10, 16],
    [30000, 10, 20],
    [60000, 12.5, 25],
    [130000, 16, 25],
    [1e9, 18, 35],
  ];
  for (const [lim, d, l] of table) if (cv <= lim) return { d: mm(d), l: mm(l), pitch: mm(d <= 5 ? 2 : d <= 6.3 ? 2.5 : d <= 10 ? 5 : 7.5) };
  return { d: mm(18), l: mm(35), pitch: mm(7.5) };
}

/**
 * Radyal elektrolitik: alüminyum kutu, PET kılıf (renk + eksi şeridi baskısı), üstte K/+ çentikli havalandırma,
 * altta kauçuk tapa, kılıfta kapasite/gerilim/sıcaklık baskısı.
 */
export function electrolyticCan(uF, V, { sleeve = '#1d2a6b', stripe = '#c8cbd2', text = '#e5e7eb', brand = 'JAMICON', temp = '105°C', lift = mm(0.5) } = {}) {
  const g = new THREE.Group();
  const { d, l } = capSize(uF, V);
  const r = d / 2;
  // kılıf dokusu: üstten aşağı sarılı; eksi şeridi tek tarafta
  const tex = canvasTex(512, 256, (ctx, W, H) => {
    ctx.fillStyle = sleeve;
    ctx.fillRect(0, 0, W, H);
    const sw = W * 0.18;
    const sx = W * 0.75 - sw / 2;
    ctx.fillStyle = stripe;
    ctx.fillRect(sx, 0, sw, H);
    ctx.fillStyle = sleeve;
    ctx.font = `900 ${sw * 0.75}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) ctx.fillText('−', sx + sw / 2, H * (0.16 + i * 0.23));
    ctx.fillStyle = text;
    ctx.save();
    ctx.translate(W * 0.25, H / 2);
    ctx.rotate(-Math.PI / 2);
    const big = Math.min(H * 0.11, W * 0.07);
    ctx.font = `700 ${big}px Arial`;
    ctx.fillText(`${uF >= 1 ? +uF.toPrecision(3) : uF}µF`, 0, -big * 1.1);
    ctx.fillText(`${V}V`, 0, 0);
    ctx.font = `600 ${big * 0.75}px Arial`;
    ctx.fillText(`${brand} ${temp}`, 0, big * 1.05);
    ctx.restore();
  });
  tex.wrapS = THREE.RepeatWrapping;
  const sleeveMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0, roughnessMap: grainTex() });
  // gövde: kılıf açık silindir (tam uv: yazı ve şerit doğru sarılır) + alt boyun ve üst kıvrım
  const sideH = l - mm(2.6);
  const sideGeo = new THREE.CylinderGeometry(r, r, sideH, 48, 1, true);
  const can = new THREE.Mesh(sideGeo, sleeveMat);
  can.position.y = lift + mm(2.1) + sideH / 2;
  g.add(can);
  const lower = lathe([[r * 0.86, lift], [r * 0.98, lift + mm(0.35)], [r, lift + mm(1.2)], [r * 0.95, lift + mm(1.6)], [r, lift + mm(2.12)]], sleeveMat, 48);
  const upper = lathe([[r, lift + mm(2.08) + sideH], [r, lift + l - mm(0.5)], [r * 0.93, lift + l], [r * 0.9, lift + l]], pbr(new THREE.Color(sleeve).getHex(), { rough: 0.35 }), 48);
  g.add(lower, upper);
  // alüminyum üst kapak + havalandırma çentiği
  const top = cylY(r * 0.9, r * 0.9, mm(0.05), M.alu(), 40);
  g.add(at(top, 0, lift + l - mm(0.02), 0));
  if (d > mm(4.5)) {
    const vm = pbr(0x8f949a, { metal: 0.9, rough: 0.5 });
    const len = r * 1.3;
    const v1 = rbox(len, mm(0.08), mm(0.2), vm, 0);
    const v2 = v1.clone();
    const v3 = v1.clone();
    v1.position.set(0, lift + l + mm(0.01), 0);
    if (d >= mm(8)) {
      v2.rotation.y = Math.PI / 3;
      v3.rotation.y = -Math.PI / 3;
      v2.position.copy(v1.position);
      v3.position.copy(v1.position);
      g.add(v1, v2, v3);
    } else {
      v2.rotation.y = Math.PI / 2;
      v2.position.copy(v1.position);
      g.add(v1, v2);
    }
  }
  // kauçuk tapa
  g.add(at(cylY(r * 0.85, r * 0.85, mm(0.4), M.rubber(), 32), 0, lift + mm(0.15), 0));
  g.userData.can = can;
  g.userData.topY = lift + l;
  g.userData.r = r;
  return g;
}

/** Seramik disk kondansatör: Ø 4–8 mm, kahverengi/turuncu epoksi damla, değer kodu */
export function ceramicDisc(code, { dMm = 5, color = 0xc77a2c, lift = mm(2.5) } = {}) {
  const g = new THREE.Group();
  const r = mm(dMm) / 2;
  const t = mm(2.2);
  // damla şekli: düz disk + alt boyun
  const geo = new THREE.SphereGeometry(1, 32, 20);
  geo.scale(r, r, t / 2);
  const body = new THREE.Mesh(geo, pbr(color, { rough: 0.45, clearcoat: 0.4 }));
  body.position.set(0, lift + r, 0);
  g.add(body);
  const neck = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10).scale(r * 0.55, mm(1.2), t * 0.4), pbr(color, { rough: 0.45 }));
  neck.position.set(0, lift + mm(0.4), 0);
  g.add(neck);
  const txt = decal(r * 1.4, r * 0.8, (ctx, W, H) => {
    ctx.fillStyle = '#2b1a0c';
    ctx.font = `700 ${H * 0.75}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, W / 2, H / 2);
  }, { opacity: 0.85 });
  txt.position.set(0, lift + r * 1.05, t / 2 + mm(0.02));
  g.add(txt);
  g.userData.topY = lift + 2 * r;
  g.userData.bodyY = lift + r;
  return g;
}

/** Çok katmanlı (MLCC) radyal seramik: mavi/sarı epoksi damla 4 × 3,5 × 2,5 mm */
export function mlccRadial(code, { color = 0x2e6bd1, lift = mm(2.5) } = {}) {
  const g = new THREE.Group();
  const b = rbox(mm(4), mm(3.8), mm(2.5), pbr(color, { rough: 0.4, clearcoat: 0.5 }), mm(1));
  g.add(at(b, 0, lift + mm(1.9), 0));
  const txt = decal(mm(3), mm(1.6), (ctx, W, H) => {
    ctx.fillStyle = '#ecf0f7';
    ctx.font = `700 ${H * 0.75}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, W / 2, H / 2);
  }, { opacity: 0.9 });
  txt.position.set(0, lift + mm(2.1), mm(1.27));
  g.add(txt);
  g.userData.topY = lift + mm(3.8);
  return g;
}

/** Polyester film (MKT) kutu kondansatör: 7,2 × 7 × 3,5 mm */
export function filmBox(lines, { w = 7.2, h = 7, t = 3.5, color = 0xc4302b, text = '#f4f4f4', lift = mm(0.3) } = {}) {
  const g = new THREE.Group();
  const b = rbox(mm(w), mm(h), mm(t), pbr(color, { rough: 0.35, clearcoat: 0.3 }), mm(0.6));
  g.add(at(b, 0, lift + mm(h) / 2, 0));
  const txt = decal(mm(w * 0.85), mm(h * 0.6), (ctx, W, H) => {
    ctx.fillStyle = text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n = lines.length;
    ctx.font = `700 ${(H / n) * 0.6}px Arial`;
    lines.forEach((l, i) => ctx.fillText(l, W / 2, (H / n) * (i + 0.5), W * 0.95));
  });
  txt.position.set(0, lift + mm(h) * 0.55, mm(t) / 2 + mm(0.02));
  g.add(txt);
  g.userData.topY = lift + mm(h);
  return g;
}

// ---------------------------------------------------------------- LED

/**
 * 5 mm / 3 mm / 10 mm T-1¾ LED: epoksi kubbe, flanş (katot tarafı düz), içte örs (anvil) ve direk (post),
 * anot bacağı uzun. pins: [[x,z] anot, [x,z] katot]
 */
export function ledPackage(pins, { size = 5, color = 0xff2a2a, lens = 'diffused', lift = mm(2) } = {}) {
  const g = new THREE.Group();
  const D = mm(size);
  const r = D / 2;
  const fl = r + mm(size === 3 ? 0.4 : 0.4);
  const H = mm(size === 3 ? 5.3 : size === 10 ? 13.5 : 8.6);
  const cx = (pins[0][0] + pins[1][0]) / 2;
  const cz = (pins[0][1] + pins[1][1]) / 2;
  const tint = new THREE.Color(color);
  const clear = lens === 'clear';
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: clear ? tint.clone().lerp(new THREE.Color(0xffffff), 0.75) : tint,
    roughness: clear ? 0.05 : 0.35,
    transmission: clear ? 0.92 : 0.45,
    thickness: D,
    ior: 1.5,
    transparent: true,
    opacity: clear ? 1 : 0.92,
    clearcoat: 0.6,
  });
  const prof = [[0.001, 0], [fl, 0], [fl, mm(1)], [r, mm(1)], [r, H - r]];
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    prof.push([r * Math.cos(a), H - r + r * Math.sin(a)]);
  }
  const dome = lathe(prof, lensMat, 40);
  dome.position.set(cx, lift, cz);
  g.add(dome);
  // flanşta katot düzlüğü: ince kutu ile kes (görsel)
  const flat = rbox(mm(0.6), mm(1.02), fl * 2, pbr(0x2a2d33, { rough: 0.5 }), 0);
  flat.visible = false;
  g.add(flat);
  // iç çerçeve: örs (katot, büyük) ve direk (anot, küçük)
  const fm = pbr(0xbfc3c8, { metal: 1, rough: 0.3 });
  const [an, ca] = pins;
  const ax = cx + (an[0] - cx) * mm(2.54) / Math.max(1e-6, Math.abs(an[0] - ca[0])) * 0.5 * 2;
  const kx = cx + (ca[0] - cx) * mm(2.54) / Math.max(1e-6, Math.abs(an[0] - ca[0])) * 0.5 * 2;
  const innerScale = size / 5;
  g.add(at(rbox(mm(0.5), mm(3.5) * innerScale, mm(0.5), fm, 0), ax, lift + mm(2) * innerScale, cz));
  g.add(at(rbox(mm(1.6), mm(1.8) * innerScale, mm(0.5), fm, 0), kx, lift + mm(1.8) * innerScale, cz));
  g.add(at(rbox(mm(0.5), mm(2.4) * innerScale, mm(0.5), fm, 0), kx, lift + mm(1) * innerScale, cz));
  // bacaklar: gövdeden 2,54 mm aralıkla, anot uzun (görsel olarak terminale kadar)
  const half = mm(1.27);
  const dir = Math.sign(an[0] - ca[0]) || 1;
  radialLeads(g, pins, [[cx + dir * half, cz], [cx - dir * half, cz]], lift, mm(0.25));
  g.userData.lensMat = lensMat;
  g.userData.domeY = lift + H - r;
  g.userData.r = r;
  g.userData.topY = lift + H;
  g.userData.center = [cx, cz];
  return g;
}

// ---------------------------------------------------------------- SMD ve diğer

/** SMD kılıf (SOIC, SOT-23, QFN, 0805 …) kart yüzeyinde: w, d, h mm; pins: 'soic' | 'sot23' | 'qfn' | 'chip' */
export function smd(kind, x, z, y, { w = 5, d = 4, h = 1.5, n = 8, marking = [], color = 0x18191c, rot = 0, endColor } = {}) {
  const g = new THREE.Group();
  const W = mm(w);
  const D = mm(d);
  const Hh = mm(h);
  if (kind === 'chip') {
    // 0805 vb: seramik gövde + kalaylı uç kapakları
    g.add(at(rbox(W * 0.7, Hh, D, pbr(color, { rough: 0.6 }), mm(0.05)), 0, Hh / 2, 0));
    for (const s of [-1, 1]) g.add(at(rbox(W * 0.16, Hh * 1.02, D * 1.02, pbr(endColor ?? 0xd6d9de, { metal: 1, rough: 0.3 }), mm(0.04)), s * W * 0.42, Hh / 2, 0));
  } else {
    g.add(at(rbox(W, Hh, D, pbr(color, { rough: 0.6 }), mm(0.12)), 0, Hh / 2 + mm(0.1), 0));
    const lm = M.tin();
    if (kind === 'soic' || kind === 'sot23' || kind === 'tssop') {
      const per = kind === 'sot23' ? [2, 1] : [n / 2, n / 2];
      const pitch = kind === 'sot23' ? mm(1.9) : kind === 'tssop' ? mm(0.65) : mm(1.27);
      [0, 1].forEach((side) => {
        const k = per[side];
        for (let i = 0; i < k; i++) {
          const px = (i - (k - 1) / 2) * (kind === 'sot23' && k === 1 ? 0 : pitch);
          const sz = side ? -1 : 1;
          g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(kind === 'sot23' ? 0.4 : 0.42), mm(0.2), mm(1.1)), lm), px, mm(0.25), sz * (D / 2 + mm(0.45))));
        }
      });
    } else if (kind === 'qfn') {
      for (let s = 0; s < 4; s++) for (let i = 0; i < n / 4; i++) {
        const t = (i - (n / 4 - 1) / 2) * mm(0.5);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(mm(0.25), mm(0.05), mm(0.5)), lm);
        const ang = (s * Math.PI) / 2;
        const ex = Math.cos(ang) * (W / 2);
        const ez = Math.sin(ang) * (D / 2);
        pad.position.set(ex + (s % 2 ? t : 0), mm(0.02), ez + (s % 2 ? 0 : t));
        pad.rotation.y = s % 2 ? Math.PI / 2 : 0;
        g.add(pad);
      }
    }
    if (marking.length) {
      const t = printText(marking, W * 0.85, D * 0.7, { color: '#b9bcc2', opacity: 0.8 });
      g.add(at(t, 0, Hh + mm(0.11), 0));
    }
    // pin 1 noktası
    g.add(at(cylY(mm(0.25), mm(0.25), mm(0.02), pbr(0x0c0c0d, { rough: 0.3 }), 12), -W / 2 + mm(0.7), Hh + mm(0.11), D / 2 - mm(0.6)));
  }
  g.position.set(x, y, z);
  g.rotation.y = rot;
  return g;
}

/** HC-49/US kristal: 11 × 4,6 × 3,5 mm metal kutu */
export function crystalHC49(label = '16.000', { lift = mm(0.5) } = {}) {
  const g = new THREE.Group();
  const w = mm(11);
  const h = mm(3.5);
  const t = mm(4.6);
  const shape = roundRectPts(w, t, t / 2 - mm(0.01), 10);
  const body = extrudeXZ(shape, h, M.nickel());
  body.position.y = lift;
  g.add(body);
  const txt = printText([label], w * 0.6, t * 0.5, { color: '#3a3d42', opacity: 0.9 });
  g.add(at(txt, 0, lift + h + mm(0.01), 0));
  g.userData.topY = lift + h;
  return g;
}

/** 5,08 mm vidalı klemens (KF301/DG301): mavi gövde, gümüş vidalar; n kutup, x yönünde, kablo girişi −z */
export function screwTerminal(n, x0, z, y, { pitch = mm(5.08), color = 0x1f6fd1, dir = 1 } = {}) {
  const g = new THREE.Group();
  const W = n * pitch;
  const body = rbox(W, mm(10), mm(7.6), pbr(color, { rough: 0.5 }), mm(0.4));
  g.add(at(body, x0 + W / 2 - pitch / 2, y + mm(5), z));
  for (let i = 0; i < n; i++) {
    const x = x0 + i * pitch;
    const screw = cylY(mm(1.6), mm(1.6), mm(0.6), M.steel(), 20);
    g.add(at(screw, x, y + mm(10.1), z + mm(0.8) * dir));
    const slot = rbox(mm(2.6), mm(0.25), mm(0.45), pbr(0x3a3d42, { metal: 0.8, rough: 0.5 }), 0);
    g.add(at(slot, x, y + mm(10.4), z + mm(0.8) * dir));
    const hole = rbox(mm(3.2), mm(3.2), mm(0.3), pbr(0x0a0a0a, { rough: 0.9 }), mm(0.3));
    g.add(at(hole, x, y + mm(3.5), z - dir * mm(3.82)));
    const cage = rbox(mm(3), mm(2.8), mm(0.2), M.nickel(), 0);
    g.add(at(cage, x, y + mm(3.5), z - dir * mm(3.75)));
  }
  return g;
}

/** Dokunsal buton 6 × 6 mm (TS-665): metal kafes, siyah gövde, yuvarlak düğme */
export function tact6(x, z, y, { cap = 0x222326, h = 5 } = {}) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(6), mm(3.4), mm(6), M.black(), mm(0.3)), x, y + mm(1.7), z));
  g.add(at(rbox(mm(6.05), mm(0.3), mm(6.05), M.steel(), mm(0.1)), x, y + mm(3.45), z));
  for (const [dx, dz] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) g.add(at(cylY(mm(0.4), mm(0.4), mm(0.35), M.steel(), 10), x + mm(dx), y + mm(3.6), z + mm(dz)));
  const btn = cylY(mm(1.75), mm(1.75), mm(h - 3.4), pbr(cap, { rough: 0.5 }), 24);
  g.add(at(btn, x, y + mm(3.4) + mm(h - 3.4) / 2, z));
  g.userData.btn = btn;
  g.userData.btnY = btn.position.y;
  return g;
}

/** SMD LED 0805 (kart üstünde gösterge): sarımsı gövde + renkli kubbe */
export function smdLed(x, z, y, color = 0xff2a2a) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(2), mm(0.5), mm(1.25), pbr(0xf1ebd8, { rough: 0.5 }), mm(0.05)), x, y + mm(0.25), z));
  const lens = rbox(mm(1.3), mm(0.35), mm(1.0), new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, transmission: 0.5, thickness: 0.05, transparent: true, opacity: 0.9 }), mm(0.1));
  g.add(at(lens, x, y + mm(0.62), z));
  g.userData.lens = lens;
  return g;
}

/** Potansiyometre tipleri: RV09 dik (9,5 mm, yuvarlak D milli) */
export function rv09(x, z, y, { shaft = 'knurled' } = {}) {
  const g = new THREE.Group();
  g.add(at(rbox(mm(9.8), mm(6.5), mm(4.8), pbr(0x1f53a6, { rough: 0.5 }), mm(0.4)), x, y + mm(3.25), z));
  g.add(at(rbox(mm(9.8), mm(0.6), mm(4.9), M.steel(), 0), x, y + mm(6.6), z));
  const shaftG = new THREE.Group();
  const s = cylY(mm(3), mm(3), mm(8), shaft === 'knurled' ? pbr(0xe9e9e6, { rough: 0.6 }) : M.alu(), 24);
  shaftG.add(at(s, 0, mm(4), 0));
  shaftG.position.set(x, y + mm(6.9), z);
  g.add(shaftG);
  g.userData.shaft = shaftG;
  return g;
}

/** Montaj deliği vidası/metal kaplamalı halka (kart üstü) */
export function standoff(x, z, y, r = mm(1.6)) {
  return at(cylY(r * 1.9, r * 1.9, mm(0.05), M.solder(), 20), x, y, z);
}

/** Grup içindeki tüm ağlara gölge özellikleri */
export function finalize(g) {
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = !o.material?.transparent;
      o.receiveShadow = true;
    }
  });
  return g;
}
