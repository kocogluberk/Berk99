// Robot dünyası mekânları (birim: cm). Pist matı, robotik atölyesinin beton zeminine serili:
// pencerelerden gün ışığı, tavan panelleri, çalışma tezgâhları (osiloskop, havya istasyonu, 3B yazıcı),
// delikli alet panosu, çelik raf, beyaz tahta. Robot süpürge pisti için ev odası (parke, duvar, pencere).
// Statik parçalar malzemeye göre tek ağa birleştirilir (az çizim çağrısı); tekrarlar InstancedMesh.
// Pil tasarrufu: yalnız zemin, duvarlar ve pencere ışığı.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wmat, boxUV } from '../models/real/textures.js';

/** Oda payı: pistin her yanında bu kadar boşluk (cm) */
export const LAB_MARGIN = 250;
export const LAB_HEIGHT = 300;

// ---- küçük DataTexture'lar (canvas gerekmez; testte de çalışır) ----
function dataTex(w, h, fn, { repeat = false, srgb = true } = {}) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [r, g, b] = fn(x / w, y / h);
      const i = (y * w + x) * 4;
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
      d[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, w, h);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Pencereden görünen dış manzara: gök gradyanı, uzak bina ve ağaç siluetleri (v=0 üst) */
function viewTexture() {
  return dataTex(256, 128, (u, v) => {
    const y = 1 - v; // 0 alt, 1 üst
    // gök: üstte koyu mavi, ufka doğru açık
    const k = Math.min(1, Math.max(0, (y - 0.25) / 0.75));
    let c = [200 - 60 * k, 222 - 40 * k, 240 - 10 * k];
    // uzak binalar (soluk gri-mavi)
    const bx = Math.floor(u * 14);
    const bh = 0.22 + hash(bx, 3) * 0.2;
    if (y < bh) c = [158 + hash(bx, 5) * 20, 168 + hash(bx, 5) * 16, 182];
    // ağaçlar (yeşil tepeler)
    const th = 0.16 + 0.07 * Math.sin(u * 40) * Math.sin(u * 13 + 1) + hash(Math.floor(u * 60), 9) * 0.03;
    if (y < th) c = [74 + hash(Math.floor(u * 90), Math.floor(y * 40)) * 25, 104 + hash(Math.floor(u * 80), 2) * 20, 70];
    return c;
  });
}

/** Sarı-siyah çapraz güvenlik şeridi */
function tapeTexture() {
  return dataTex(64, 16, (u, v) => ((u * 4 + v) % 1 < 0.5 ? [232, 186, 24] : [24, 24, 26]), { repeat: true });
}

/** Delikli alet panosu (masonit, 2.5 cm aralıklı delikler) */
function pegTexture() {
  return dataTex(64, 64, (u, v) => {
    const dx = (u * 4) % 1 - 0.5;
    const dy = (v * 4) % 1 - 0.5;
    return dx * dx + dy * dy < 0.035 ? [40, 30, 22] : [168, 132, 92];
  }, { repeat: true });
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3(1, 1, 1);

/** Malzemeye göre birleştirici */
class Batch {
  constructor() {
    this.lists = new Map();
  }

  add(mat, geo, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, tile = 0, cast = false } = {}) {
    if (tile) boxUV(geo, tile);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s);
    geo.applyMatrix4(_m);
    let L = this.lists.get(mat);
    if (!L) this.lists.set(mat, (L = { geos: [], cast: false }));
    L.geos.push(geo);
    L.cast ||= cast;
    return geo;
  }

  box(mat, w, h, d, x, y, z, o = {}) {
    return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, { tile: o.tile ?? 40, ...o });
  }

  cyl(mat, r1, r2, h, x, y, z, o = {}) {
    return this.add(mat, new THREE.CylinderGeometry(r1, r2, h, o.seg || 14), x, y, z, o);
  }

  build(group) {
    for (const [mat, L] of this.lists) {
      // indeksli / indekssiz karışmasın
      const geos = L.geos.map((g) => (g.index ? g.toNonIndexed() : g));
      const merged = mergeGeometries(geos, false);
      L.geos.forEach((g) => g.dispose());
      geos.forEach((g) => g.dispose());
      const m = new THREE.Mesh(merged, mat);
      // gölge haritası yalnız pisti kapsar: oda yüzeyleri gölge örneklemez (büyük alanlarda piksel maliyeti)
      m.castShadow = L.cast;
      m.receiveShadow = false;
      // pist ve robottan sonra çizilsin: önde kalan yüzeylerin arkasındaki pikseller derinlik testinde elenir
      m.renderOrder = 2;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      group.add(m);
    }
  }
}

/**
 * Oda kabuğu: zemin, 4 duvar (içe bakan, tek yüz → dışarıdan bakan kamera içini görür), tavan.
 * floorY: zemin yüksekliği; R: { x, z } yarı boyutlar
 */
function shell(B, { R, floorY, H, floorMat, wallMat, ceilMat }) {
  const W = R.x * 2;
  const D = R.z * 2;
  const fl = new THREE.PlaneGeometry(W, D);
  B.add(floorMat, fl, 0, floorY, 0, { rx: -Math.PI / 2, tile: 120 });
  const wall = (len) => new THREE.PlaneGeometry(len, H);
  B.add(wallMat, wall(W), 0, floorY + H / 2, -R.z, { tile: 220 });
  B.add(wallMat, wall(W), 0, floorY + H / 2, R.z, { ry: Math.PI, tile: 220 });
  B.add(wallMat, wall(D), -R.x, floorY + H / 2, 0, { ry: Math.PI / 2, tile: 220 });
  B.add(wallMat, wall(D), R.x, floorY + H / 2, 0, { ry: -Math.PI / 2, tile: 220 });
  if (ceilMat) B.add(ceilMat, new THREE.PlaneGeometry(W, D), 0, floorY + H, 0, { rx: Math.PI / 2, tile: 120 });
}

/** Duvara pencere: ışıyan manzara + alüminyum çerçeve ve kayıtlar. side: '-x' | '-z' */
function windowOn(B, glow, frame, side, R, floorY, c, y0, w, h, detail) {
  const onX = side === '-x';
  const ry = onX ? Math.PI / 2 : 0;
  const wx = onX ? -R.x + 0.6 : c;
  const wz = onX ? c : -R.z + 0.6;
  B.add(glow, new THREE.PlaneGeometry(w, h), wx, floorY + y0 + h / 2, wz, { ry });
  if (!detail) return;
  // çerçeve: dış kasa + orta kayıt
  const t = 5;
  const along = (len, a, y) => {
    const g = new THREE.BoxGeometry(len, t, 4);
    B.add(frame, g, onX ? -R.x + 1.5 : c + a, floorY + y, onX ? c + a : -R.z + 1.5, { ry, cast: false, tile: 30 });
  };
  const up = (a) => {
    const g = new THREE.BoxGeometry(t, h + t, 4);
    B.add(frame, g, onX ? -R.x + 1.5 : c + a, floorY + y0 + h / 2, onX ? c + a : -R.z + 1.5, { ry, tile: 30 });
  };
  along(w + t, 0, y0);
  along(w + t, 0, y0 + h);
  along(w, 0, y0 + h * 0.62);
  up(-w / 2);
  up(w / 2);
  up(0);
  // pervaz (iç denizlik)
  const sill = new THREE.BoxGeometry(onX ? 14 : w + 16, 2.5, onX ? w + 16 : 14);
  B.add(frame, sill, onX ? -R.x + 7 : c, floorY + y0 - 2, onX ? c : -R.z + 7, { tile: 30 });
}

/** Çalışma tezgâhı: ahşap tabla, çelik ayaklar, alt raf. (x, z) merkez; ry dönüş */
function bench(B, M, x, z, floorY, { len = 180, dep = 75, ht = 90, ry = 0 } = {}) {
  const loc = (lx, lz) => {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    return [x + lx * c + lz * s, z - lx * s + lz * c];
  };
  const put = (mat, w, h, d, lx, y, lz, o = {}) => {
    const [px, pz] = loc(lx, lz);
    B.box(mat, w, h, d, px, floorY + y, pz, { ry, ...o });
  };
  put(M.wood, len, 4, dep, 0, ht - 2, 0, { cast: true, tile: 60 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) put(M.steel, 4, ht - 4, 4, sx * (len / 2 - 5), (ht - 4) / 2, sz * (dep / 2 - 5), { cast: true, tile: 20 });
    put(M.steel, 4, 4, dep - 10, sx * (len / 2 - 5), 18, 0, { tile: 20 });
  }
  put(M.steel, len - 10, 4, 4, 0, 18, dep / 2 - 5, { tile: 20 });
  put(M.mdf, len - 12, 1.8, dep - 12, 0, 20.5, 0, { tile: 60 });
  return { loc, put, top: ht };
}

/**
 * Robotik atölyesi / laboratuvar.
 * tr: pist (size.w, size.h). opts: { tier, floorY, home, desk }
 * desk: pist bir tezgâhın üstünde (robot kol): zemin floorY'de, pistin altına çelik ayaklar
 * Dönüş: { group, room: { x, z, H, floorY }, dispose() }
 */
export function buildLab(tr, { tier = 'high', floorY = -0.3, home = false, desk = false } = {}) {
  const g = new THREE.Group();
  g.name = home ? 'home-room' : 'robot-lab';
  const low = tier === 'low';
  const detail = !low;
  const { w, h } = tr.size;
  const margin = home ? 2 : LAB_MARGIN;
  const R = { x: w / 2 + margin, z: h / 2 + margin };
  const H = home ? 250 : LAB_HEIGHT;
  const B = new Batch();
  const texs = [];
  const own = [];
  const mk = (m) => (own.push(m), m);

  const view = viewTexture();
  texs.push(view);
  // gün ışığı manzarası: tonlamadan önce biraz parlak (ışık kaynağı gibi)
  const glow = mk(new THREE.MeshBasicMaterial({ map: view, color: new THREE.Color(1.35, 1.35, 1.35) }));
  // Pil tasarrufunda dünya malzemeleri dokusuz gelir: zemin düz renkte kalır
  const concrete = tier === 'high' || home ? null : wmat('concrete', 0xffffff).map;
  const M = {
    floor: home ? wmat('parquet', 0xa47a52, { rough: 0.45 }) : tier === 'high' ? wmat('concrete', 0x8c9096, { rough: 0.42, normal: 0.35 }) : mk(new THREE.MeshLambertMaterial({ color: 0x8c9096, map: concrete ? concrete.clone() : null })),
    // boyalı sıva: düz, mat; doku haritası yok (ekranın büyük kısmını kaplar, ucuz kalsın)
    // Yüksek dışında mat boyalı yüzeyler Lambert (yansıma hesabı yok; ekranın büyük kısmında ucuz)
    wall: tier === 'high' ? wmat(null, home ? 0xebe3d6 : 0xe4e2dc, { rough: 0.92 }) : mk(new THREE.MeshLambertMaterial({ color: home ? 0xebe3d6 : 0xe4e2dc })),
    ceil: detail ? (tier === 'high' ? wmat(null, 0xeeeeec, { rough: 0.95 }) : mk(new THREE.MeshLambertMaterial({ color: 0xeeeeec }))) : null,
    skirt: wmat(null, home ? 0xf2efe8 : 0x3b3f45, { rough: 0.55 }),
    steel: wmat('brushed', 0x9aa1aa, { metal: 0.8, rough: 0.4 }),
    frame: wmat('brushed', home ? 0xf3f1ec : 0xc3c8ce, { metal: home ? 0 : 0.7, rough: 0.35 }),
    wood: wmat('wood', 0xb58a5c, { rough: 0.55 }),
    mdf: wmat('mdf', 0x9a8a72, { rough: 0.8 }),
    dark: wmat('plastic', 0x2a2d32, { rough: 0.5 }),
    grey: wmat('plastic', 0x8d949c, { rough: 0.55 }),
  };
  shell(B, { R, floorY, H, floorMat: M.floor, wallMat: M.wall, ceilMat: M.ceil });

  // ---- pencereler (−x duvarı; atölyede arka (−z) duvarın üstünde yüksek bant pencere) ----
  const nWin = Math.max(1, Math.min(4, Math.floor((R.z * 2) / 260)));
  for (let i = 0; i < nWin; i++) {
    const c = -R.z + ((i + 0.5) * 2 * R.z) / nWin;
    windowOn(B, glow, M.frame, '-x', R, floorY, c, home ? 85 : 95, home ? 120 : 150, home ? 135 : 150, detail);
  }
  if (!home) windowOn(B, glow, M.frame, '-z', R, floorY, 0, 205, Math.min(R.x * 1.2, 520), 60, detail);

  if (detail) {
    // süpürgelik
    const sk = 10;
    B.box(M.skirt, R.x * 2, sk, 1.2, 0, floorY + sk / 2, -R.z + 0.6, { tile: 60 });
    B.box(M.skirt, R.x * 2, sk, 1.2, 0, floorY + sk / 2, R.z - 0.6, { tile: 60 });
    B.box(M.skirt, 1.2, sk, R.z * 2, -R.x + 0.6, floorY + sk / 2, 0, { tile: 60 });
    B.box(M.skirt, 1.2, sk, R.z * 2, R.x - 0.6, floorY + sk / 2, 0, { tile: 60 });
  }

  let panels = null;
  let tools = null;
  let bins = null;
  if (detail && !home) {
    if (desk) {
      // pistin (tezgâh tablası) altı: çelik ayaklar, alt raf
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(M.steel, 4, -2 - floorY, 4, sx * (w / 2 - 4), (floorY - 2) / 2, sz * (h / 2 - 4), { cast: true, tile: 20 });
      B.box(M.mdf, w - 8, 1.8, h - 8, 0, floorY + 20, 0, { tile: 60 });
    } else B.box(M.dark, w + 3, 0.26, h + 3, 0, -0.16, 0, { tile: 80 }); // pist matı kenarı
    // yerde güvenlik şeridi
    const tape = tapeTexture();
    texs.push(tape);
    const tapeMat = mk(new THREE.MeshStandardMaterial({ map: tape, roughness: 0.6 }));
    const off = 30;
    const tw = 5;
    const seg = (len, x, z, ry) => {
      const geo = new THREE.PlaneGeometry(len, tw);
      // şerit deseni boyca tekrarlar: 10 cm'de bir
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / 10));
      B.add(tapeMat, geo, x, floorY + 0.03, z, { rx: -Math.PI / 2, rz: ry });
    };
    if (!desk) {
      seg(w + off * 2, 0, -h / 2 - off, 0);
      seg(w + off * 2, 0, h / 2 + off, 0);
      seg(h + off * 2, -w / 2 - off, 0, Math.PI / 2);
      seg(h + off * 2, w / 2 + off, 0, Math.PI / 2);
    }

    // ---- tavan ışık panelleri (60×60, ışıyan) ----
    const panelMat = mk(new THREE.MeshStandardMaterial({ color: 0xf4f6f8, emissive: 0xffffff, emissiveIntensity: 2.2, roughness: 0.4 }));
    const nx = Math.max(2, Math.round((R.x * 2) / 240));
    const nz = Math.max(2, Math.round((R.z * 2) / 240));
    // yalnız aşağı bakan yüz: kamera tavandan yüksekteyken (üstten görünüm) sahneyi örtmesin
    panels = new THREE.InstancedMesh(new THREE.PlaneGeometry(60, 60).rotateX(Math.PI / 2), panelMat, nx * nz);
    let k = 0;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        _m.makeTranslation(-R.x + ((i + 0.5) * 2 * R.x) / nx, floorY + H - 0.8, -R.z + ((j + 0.5) * 2 * R.z) / nz);
        panels.setMatrixAt(k++, _m);
      }
    }
    g.add(panels);

    // ---- arka duvar (−z) boyunca: tezgâh 1 + alet panosu, tezgâh 2, çelik raf ----
    const bz = -R.z + 40;
    const b1x = -R.x * 0.42;
    const b1 = bench(B, M, b1x, bz, floorY);
    // osiloskop: gövde, ekran, ayak
    b1.put(M.dark, 34, 17, 14, -45, b1.top + 8.5, -14, { cast: true, tile: 20 });
    const scr = mk(new THREE.MeshStandardMaterial({ color: 0x0a1416, emissive: 0x1f6b6a, emissiveIntensity: 0.9, roughness: 0.2 }));
    {
      const [px, pz] = b1.loc(-50, -6.9);
      B.add(scr, new THREE.PlaneGeometry(17, 11), px, floorY + b1.top + 9, pz);
    }
    // havya istasyonu + kalem tutucu yayı
    b1.put(M.grey, 15, 9, 12, 5, b1.top + 4.5, -16, { cast: true, tile: 20 });
    b1.put(M.dark, 10, 4, 8, 5, b1.top + 9.5, -16, { tile: 20 });
    {
      const [px, pz] = b1.loc(24, -12);
      B.cyl(M.steel, 2.2, 2.2, 11, px, floorY + b1.top + 6, pz, { rz: 0.5, seg: 12 });
      B.cyl(M.dark, 5, 5.5, 1.5, px, floorY + b1.top + 0.8, pz, { seg: 18 });
    }
    // dizüstü bilgisayar
    {
      b1.put(M.grey, 32, 1.6, 22, 50, b1.top + 0.8, 6, { cast: true, tile: 20 });
      const [px, pz] = b1.loc(50, -5);
      B.add(M.grey, new THREE.BoxGeometry(32, 21, 0.8), px, floorY + b1.top + 10.5, pz, { rx: -0.25 });
      const [sx, sz] = b1.loc(50, -4.5);
      B.add(scr, new THREE.PlaneGeometry(28, 17), sx, floorY + b1.top + 10.6, sz + 0.1, { rx: -0.25 });
    }
    // alet panosu (tezgâh üstünde duvarda)
    const peg = pegTexture();
    texs.push(peg);
    const pegMat = mk(new THREE.MeshStandardMaterial({ map: peg, roughness: 0.85 }));
    {
      const geo = new THREE.PlaneGeometry(150, 70);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 15, uv.getY(i) * 7);
      B.add(pegMat, geo, b1x, floorY + 140, -R.z + 1.2);
    }
    // aletler: tornavida sapları (renkli, instanced) + çelik uçlar; pense ve cetvel
    const toolCols = [0xd23b2f, 0x2f6fd2, 0xf2b81c, 0x1f9d55, 0xd23b2f, 0x2b2b2b, 0xf28c1c, 0x2f6fd2];
    tools = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.3, 1.1, 10, 10), wmat('plastic', 0xffffff, { rough: 0.35 }), toolCols.length);
    toolCols.forEach((c, i) => {
      const tx = b1x - 60 + i * 7;
      _m.makeTranslation(tx, floorY + 150, -R.z + 3.2);
      tools.setMatrixAt(i, _m);
      tools.setColorAt(i, new THREE.Color(c));
      B.cyl(M.steel, 0.3, 0.3, 12 + (i % 3) * 3, tx, floorY + 150 - 11 - (i % 3) * 1.5, -R.z + 3.2, { seg: 6 });
    });
    g.add(tools);
    B.box(M.steel, 3, 30, 0.4, b1x + 10, floorY + 140, -R.z + 2.2, { tile: 20 });
    B.box(M.dark, 2.2, 16, 1.2, b1x + 20, floorY + 150, -R.z + 2.8, { rz: 0.12, tile: 10 });
    B.box(M.dark, 2.2, 16, 1.2, b1x + 23, floorY + 150, -R.z + 2.8, { rz: -0.12, tile: 10 });

    const b2x = R.x * 0.12;
    const b2 = bench(B, M, b2x, bz, floorY);
    // 3B yazıcı (kartezyen çerçeve, tabla, kafa)
    {
      b2.put(M.dark, 42, 4, 40, -40, b2.top + 2, -6, { cast: true, tile: 20 });
      for (const sx of [-1, 1]) b2.put(M.dark, 3, 42, 3, -40 + sx * 19, b2.top + 25, -22, { cast: true, tile: 20 });
      b2.put(M.dark, 41, 3, 3, -40, b2.top + 45, -22, { tile: 20 });
      b2.put(M.steel, 30, 0.6, 30, -40, b2.top + 10, -4, { tile: 20 });
      b2.put(M.grey, 6, 6, 5, -36, b2.top + 40, -19, { tile: 10 });
    }
    // parça düzenleyici kutusu ve makaralar
    b2.put(M.grey, 36, 20, 16, 30, b2.top + 10, -20, { cast: true, tile: 20 });
    // çelik raf (5 kat) + kutular
    const sx0 = R.x - 75;
    const rz = -R.z + 25;
    for (const ox of [-48, 48]) for (const oz of [-20, 20]) B.box(M.steel, 3, 190, 3, sx0 + ox, floorY + 95, rz + oz, { cast: true, tile: 20 });
    const binsAt = [];
    for (let s = 0; s < 5; s++) {
      const y = floorY + 12 + s * 42;
      B.box(M.steel, 100, 1.5, 44, sx0, y, rz, { cast: true, tile: 40 });
      if (s < 4) for (let b = 0; b < 3; b++) if (hash(s, b) > 0.2) binsAt.push([sx0 - 32 + b * 32, y + 0.75, rz, hash(b, s)]);
    }
    const binCols = [0x3b6fb6, 0xd8a531, 0x6b7280, 0xc2410c, 0xb08a5a];
    bins = new THREE.InstancedMesh(new THREE.BoxGeometry(28, 22, 38), wmat('plastic', 0xffffff, { rough: 0.6 }), binsAt.length);
    binsAt.forEach(([x, y, z, r], i) => {
      _m.makeTranslation(x, y + 11, z);
      bins.setMatrixAt(i, _m);
      bins.setColorAt(i, new THREE.Color(binCols[Math.floor(r * binCols.length) % binCols.length]));
    });
    bins.castShadow = true;
    g.add(bins);

    // ---- sağ duvar (+x): beyaz tahta + tabure ----
    const wb = wmat(null, 0xf3f4f1, { rough: 0.22 });
    B.box(wb, 1, 100, 160, R.x - 1.5, floorY + 150, -R.z * 0.15, { tile: 100 });
    B.box(M.frame, 2.5, 104, 3, R.x - 1.8, floorY + 150, -R.z * 0.15 - 81.5, { tile: 30 });
    B.box(M.frame, 2.5, 104, 3, R.x - 1.8, floorY + 150, -R.z * 0.15 + 81.5, { tile: 30 });
    B.box(M.frame, 2.5, 3, 166, R.x - 1.8, floorY + 201.5, -R.z * 0.15, { tile: 30 });
    B.box(M.frame, 8, 3, 166, R.x - 4, floorY + 98.5, -R.z * 0.15, { tile: 30 });
    // tabure (tezgâh 1 önünde)
    {
      const tx = b1x + 30;
      const tz = bz + 70;
      B.cyl(M.dark, 18, 18, 5, tx, floorY + 62, tz, { seg: 24, cast: true });
      B.cyl(M.steel, 1.8, 1.8, 58, tx, floorY + 31, tz, { seg: 10, cast: true });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        B.box(M.steel, 26, 2, 3, tx + Math.cos(a) * 12, floorY + 3, tz + Math.sin(a) * 12, { ry: -a, tile: 20 });
      }
    }
  } else if (detail && home) {
    // ev: pervazlı kapı (+x duvarı) ve tavan lambası
    const door = wmat('wood', 0xe9e4da, { rough: 0.5 });
    B.box(door, 3, 205, 90, R.x - 1.6, floorY + 102.5, R.z * 0.4, { tile: 60 });
    B.cyl(M.steel, 1, 1, 12, R.x - 4, floorY + 100, R.z * 0.4 - 36, { rx: Math.PI / 2, seg: 10 });
  }
  B.build(g);
  return {
    group: g,
    room: { x: R.x, z: R.z, H, floorY },
    dispose() {
      g.traverse((o) => o.isMesh && o.geometry.dispose());
      texs.forEach((t) => t.dispose());
      own.forEach((m) => m.dispose());
    },
  };
}
