// 3B modeller için ortak malzemeler ve yardımcılar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SurfStandardMaterial, classify, surfParams, surfStd, surfPhys } from './real/surface.js';

export const WIRE_Y = 0.18;

const matCache = new Map();
/**
 * Paylaşılan standart malzeme (renk/metallik/pürüzlülük anahtarıyla önbelleklenir). Yüzey sınıfı extra.surf ile
 * verilir, yoksa tahmin edilir; ara metallik değerleri fiziksel karşılığa (metal ya da değil) yuvarlanır.
 */
export function mat(color, metalness = 0.1, roughness = 0.6, extra = {}) {
  const key = `${color}|${metalness}|${roughness}|${JSON.stringify(extra)}`;
  if (!matCache.has(key)) {
    const { surf: cls, ...rest } = extra;
    const metal = metalness >= 0.5 ? 1 : 0;
    const k = cls ?? classify({ color, metal, rough: roughness, opacity: rest.transparent ? (rest.opacity ?? 1) : 1 });
    matCache.set(key, new SurfStandardMaterial({ color, metalness: metal, roughness, ...rest }).setSurf(surfParams(k)));
  }
  return matCache.get(key);
}

export const metal = () => mat(0xc9ccd1, 0.9, 0.3);
export const copper = () => mat(0xc87533, 0.85, 0.35);
export const blackPlastic = () => mat(0x1c1d21, 0.1, 0.55);

/**
 * Pahlı kutu (24 köşe, 44 üçgen, indisli). Her köşe yalnız kendi yüzünün normalini taşır; pah yüzeyleri komşu
 * yüz normalleri arasında yumuşar → kenar ışığı yakalayan, yuvarlatılmış görünen gerçekçi kenar.
 * Pah payı en küçük kenarın yarısından büyük olamaz; çok küçük kutuda düz kutu döner.
 */
export function chamferBox(w, h, d, c) {
  const half = [w / 2, h / 2, d / 2];
  const ch = Math.min(c ?? Math.min(0.022, Math.min(w, h, d) * 0.12), Math.min(w, h, d) * 0.45);
  if (!(ch > 0.0015)) return new THREE.BoxGeometry(w, h, d);
  const pos = [];
  const nor = [];
  const id = (a, s, su, sv) => a * 8 + (s > 0 ? 4 : 0) + (su > 0 ? 2 : 0) + (sv > 0 ? 1 : 0);
  const others = (a) => [(a + 1) % 3, (a + 2) % 3];
  for (let a = 0; a < 3; a++) {
    const [u, v] = others(a);
    for (const s of [-1, 1]) for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const p = [0, 0, 0];
      p[a] = s * half[a];
      p[u] = su * (half[u] - ch);
      p[v] = sv * (half[v] - ch);
      const i = id(a, s, su, sv);
      pos[i * 3] = p[0];
      pos[i * 3 + 1] = p[1];
      pos[i * 3 + 2] = p[2];
      nor[i * 3] = a === 0 ? s : 0;
      nor[i * 3 + 1] = a === 1 ? s : 0;
      nor[i * 3 + 2] = a === 2 ? s : 0;
    }
  }
  // köşe (ekseni a olan yüzde, dünya işaretleri sg[]) → köşe numarası
  const vert = (a, sg) => {
    const [u, v] = others(a);
    return id(a, sg[a], sg[u], sg[v]);
  };
  const idx = [];
  const P = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const tri = (i, j, k) => {
    const [a, b, c2] = [P(i), P(j), P(k)];
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c2[0] - a[0], c2[1] - a[1], c2[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const m = [a[0] + b[0] + c2[0], a[1] + b[1] + c2[1], a[2] + b[2] + c2[2]];
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) idx.push(i, j, k);
    else idx.push(i, k, j);
  };
  const quad = (i, j, k, l) => {
    tri(i, j, k);
    tri(i, k, l);
  };
  const S = [-1, 1];
  // 6 yüz
  for (let a = 0; a < 3; a++) for (const s of S) quad(id(a, s, -1, -1), id(a, s, 1, -1), id(a, s, 1, 1), id(a, s, -1, 1));
  // 12 kenar pahı: a ve b yüzleri arasında, e ekseni boyunca
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3;
    const e = (a + 2) % 3;
    for (const sa of S) for (const sb of S) {
      const sg = (se) => {
        const g = [0, 0, 0];
        g[a] = sa;
        g[b] = sb;
        g[e] = se;
        return g;
      };
      quad(vert(a, sg(-1)), vert(a, sg(1)), vert(b, sg(1)), vert(b, sg(-1)));
    }
  }
  // 8 köşe üçgeni
  for (const sx of S) for (const sy of S) for (const sz of S) tri(vert(0, [sx, sy, sz]), vert(1, [sx, sy, sz]), vert(2, [sx, sy, sz]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(48), 2));
  g.setIndex(idx);
  return g;
}

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  // çok malzemeli kutular (yüz grupları) düz kalır; tek malzemeli kutular pahlı
  const m = new THREE.Mesh(Array.isArray(material) ? new THREE.BoxGeometry(w, h, d) : chamferBox(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

export function cyl(rt, rb, h, material, seg = 20) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
}

/** x ekseni boyunca yatay silindir. */
export function hcyl(r, len, material, seg = 20) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateZ(Math.PI / 2);
  return new THREE.Mesh(g, material);
}

/** İki nokta arasında ince tel (bacak). */
export function wireSeg(a, b, r = 0.035, material = metal()) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const g = new THREE.CylinderGeometry(r, r, Math.max(len, 1e-3), 6);
  const m = new THREE.Mesh(g, material);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return m;
}

/** Gövdeden terminale bükülmüş bacak: gövde noktası → terminal üstü → tahtaya. */
export function leg(group, from, tx, tz, r = 0.035) {
  const top = [tx, from[1], tz];
  if (Math.hypot(from[0] - tx, from[2] - tz) > 1e-3) group.add(wireSeg(from, top, r));
  group.add(wireSeg(top, [tx, 0.0, tz], r));
}

/** Tuval (canvas) tabanlı doku ile düz yüzey üzerine yazı. */
export function textPlane(text, w, h, { color = '#ffffff', bg = null, font = 'bold 48px sans-serif', px = 256 } = {}) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.max(16, Math.round((px * h) / w));
  const ctx = c.getContext('2d');
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), surfStd({ map: tex, transparent: !bg, roughness: 0.65, metalness: 0, surf: 'ink' }));
  m.rotation.x = -Math.PI / 2;
  m.userData.canvas = c;
  m.userData.tex = tex;
  return m;
}

/** Değişebilen ekran (ölçü aletleri için): draw(ctx, w, h) ile yeniden çizilir. İçerik ışıyan katman, üstünde yansıyan cam. */
export function screen(w, h, px = 256) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.round((px * h) / w);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), surfPhys({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, surf: 'screenGlass' }));
  m.rotation.x = -Math.PI / 2;
  m.userData.draw = (fn) => {
    const ctx = c.getContext('2d');
    fn(ctx, c.width, c.height);
    tex.needsUpdate = true;
  };
  return m;
}

/** userData içinden (dizi, nesne, Map/Set dahil) başvurulan 3B nesneler: bunlar canlandırılır, birleştirilmez. */
function referencedObjects(root) {
  const out = new Set();
  const seen = new Set();
  const visit = (v, depth) => {
    if (!v || typeof v !== 'object' || depth > 5 || seen.has(v)) return;
    seen.add(v);
    if (v.isObject3D) {
      out.add(v);
      return;
    }
    if (v.isMaterial || v.isTexture || v.isBufferGeometry || ArrayBuffer.isView(v)) return;
    if (v instanceof Map || v instanceof Set) for (const x of v.values()) visit(x, depth + 1);
    else if (Array.isArray(v)) for (const x of v) visit(x, depth + 1);
    else for (const k of Object.keys(v)) visit(v[k], depth + 1);
  };
  root.traverse((o) => visit(o.userData, 0));
  return out;
}

/**
 * Birleştirilebilir mi? Yalnız hareketsiz, sıradan mesh'ler: adı, userData'sı ve çocuğu olmayan, saydam olmayan,
 * userData'dan başvurulmayan ve başvurulan/adlandırılmış bir atanın altında durmayanlar.
 */
export function mergeCandidates(group) {
  const refs = referencedObjects(group);
  const out = [];
  group.traverse((o) => {
    if (o === group || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length) return;
    if (o.name || o.userData.keep || Object.keys(o.userData).length || Array.isArray(o.material)) return;
    if (!o.visible || o.renderOrder || refs.has(o) || !o.geometry?.attributes?.position) return;
    const m = o.material;
    if (m.transparent || m.userData?.live) return; // saydam baskılar sıralama için ayrı kalsın
    for (let p = o.parent; p && p !== group; p = p.parent) {
      if (refs.has(p) || p.name || Object.keys(p.userData).length || !p.visible) return;
    }
    out.push(o);
  });
  return out;
}

/**
 * Hareketsiz alt ağları malzemeye göre birleştirir (çizim çağrısını azaltır; kart başına onlarca mesh → birkaç).
 * Kurallar mergeCandidates'te; canlandırılan parçalar userData'dan başvurulduğu için dokunulmaz.
 */
export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  for (const o of mergeCandidates(group)) {
    const g = o.geometry;
    const key = `${o.material.uuid}|${g.index ? 1 : 0}|${g.attributes.normal ? 1 : 0}|${g.attributes.uv ? 1 : 0}|${o.castShadow}|${o.receiveShadow}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  }
  const tmp = new THREE.Matrix4();
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map((m) => {
      const g = m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      for (const k of Object.keys(g.morphAttributes)) delete g.morphAttributes[k];
      g.clearGroups();
      g.applyMatrix4(tmp.multiplyMatrices(inv, m.matrixWorld));
      return g;
    });
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    for (const m of list) m.parent.remove(m);
    const mesh = new THREE.Mesh(merged, list[0].material);
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = list[0].receiveShadow;
    group.add(mesh);
  }
  return group;
}

// ---------------------------------------------------------------- LED ışıması

/** Algısal parlaklık: göz ışığı doğrusal algılamaz; birkaç mA'de bile LED açıkça yanar. b = I / 20 mA */
export function perceived(b) {
  if (!(b > 0.003)) return 0;
  return 0.45 + 0.55 * Math.min(1, Math.sqrt(b));
}

let haloTex = null;
function haloTexture() {
  if (haloTex) return haloTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.1, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  g.addColorStop(0.8, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  haloTex = new THREE.CanvasTexture(cv);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  return haloTex;
}

/**
 * LED kubbesine parlak çekirdek + kameraya dönük renkli hâle ekler (ton eşlemeden etkilenmez, tıklamayı engellemez).
 * group.userData.glowFx.set(level 0–1.x, renkHex) ile güncellenir.
 */
export function addGlow(group, { y, radius, color = 0xffffff, x = 0, z = 0, haloScale = 1 }) {
  const coreMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.45, 16, 12), coreMat);
  const haloMat = new THREE.SpriteMaterial({ map: haloTexture(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false });
  const halo = new THREE.Sprite(haloMat);
  // açık zeminde (beyaz breadboard) toplamalı ışık kaybolur: normal karışımlı geniş renk tülü
  const tintMat = new THREE.SpriteMaterial({ map: haloTexture(), color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false });
  const tint = new THREE.Sprite(tintMat);
  for (const o of [core, tint, halo]) {
    o.position.set(x, y, z);
    o.visible = false;
    o.raycast = () => {};
    o.userData.keep = true;
    o.renderOrder = o === halo ? 6 : 5;
    group.add(o);
  }
  const white = new THREE.Color(0xffffff);
  const tmp = new THREE.Color();
  const fx = {
    core,
    halo,
    tint,
    level: 0,
    set(level, hex) {
      fx.level = level;
      const on = level > 0.02;
      core.visible = halo.visible = tint.visible = on;
      if (!on) return;
      tmp.setHex(hex);
      coreMat.color.copy(tmp).lerp(white, 0.2 + 0.3 * Math.min(1, level));
      coreMat.opacity = Math.min(1, 0.55 + 0.45 * level);
      haloMat.color.copy(tmp);
      haloMat.opacity = Math.min(1, 0.45 + 0.45 * level);
      const s = radius * (5 + 4 * Math.min(1.6, level)) * haloScale;
      halo.scale.set(s, s, 1);
      tintMat.color.copy(tmp);
      tintMat.opacity = Math.min(0.7, 0.35 + 0.35 * level);
      tint.scale.set(s * 1.5, s * 1.5, 1);
    },
  };
  group.userData.glowFx = fx;
  return fx;
}

/** Akkor ampul algısal seviyesi: b = P / anma gücü. Düşük güçte sönük ama görünür, aşırı güçte hâle büyür. */
export function lampLevel(b) {
  if (!(b > 0.01)) return 0;
  return 0.25 + 0.75 * Math.sqrt(Math.min(1, b)) + 0.3 * Math.min(1, Math.max(0, b - 1));
}

const FIL_STOPS = [
  [0, 0xff4a10],
  [0.3, 0xff9a3a],
  [1, 0xffe2a8],
  [2, 0xfff3dc],
];
/** Flaman renk sıcaklığı: düşük güçte kızıl-turuncu → tam güçte sıcak beyaz. */
export function filamentColor(b) {
  const x = Math.max(0, Math.min(2, b || 0));
  for (let i = 1; i < FIL_STOPS.length; i++) {
    const [x1, c1] = FIL_STOPS[i];
    if (x <= x1) {
      const [x0, c0] = FIL_STOPS[i - 1];
      return new THREE.Color(c0).lerp(new THREE.Color(c1), (x - x0) / (x1 - x0)).getHex();
    }
  }
  return FIL_STOPS[FIL_STOPS.length - 1][1];
}
