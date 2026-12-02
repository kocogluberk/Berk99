// 3B modeller için ortak malzemeler ve yardımcılar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const WIRE_Y = 0.18;

const matCache = new Map();
/** Paylaşılan standart malzeme (renk/metallik/pürüzlülük anahtarıyla önbelleklenir). */
export function mat(color, metalness = 0.1, roughness = 0.6, extra = {}) {
  const key = `${color}|${metalness}|${roughness}|${JSON.stringify(extra)}`;
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra }));
  return matCache.get(key);
}

export const metal = () => mat(0xc9ccd1, 0.9, 0.3);
export const copper = () => mat(0xc87533, 0.85, 0.35);
export const blackPlastic = () => mat(0x1c1d21, 0.1, 0.55);

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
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
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !bg }));
  m.rotation.x = -Math.PI / 2;
  m.userData.canvas = c;
  m.userData.tex = tex;
  return m;
}

/** Değişebilen ekran (ölçü aletleri için): draw(ctx, w, h) ile yeniden çizilir. */
export function screen(w, h, px = 256) {
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.round((px * h) / w);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2;
  m.userData.draw = (fn) => {
    const ctx = c.getContext('2d');
    fn(ctx, c.width, c.height);
    tex.needsUpdate = true;
  };
  return m;
}

/**
 * Hareketsiz alt ağları malzemeye göre birleştirir (çizim çağrısını azaltır).
 * Yalnız doğrudan ve iç içe Mesh'ler; userData taşıyan, InstancedMesh ve keep işaretli olanlar dokunulmaz.
 */
export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const buckets = new Map();
  group.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep || Object.keys(o.userData).length || Array.isArray(o.material)) return;
    if (o.material.transparent) return; // saydam baskılar sıralama için ayrı kalsın
    const key = o.material.uuid;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  });
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = [];
    for (const m of list) {
      let g = m.geometry.index ? m.geometry : null;
      if (!g) return;
      g = g.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.uv) return;
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
      geos.push(g);
    }
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    for (const m of list) m.parent.remove(m);
    for (const g of geos) g.dispose();
    group.add(new THREE.Mesh(merged, list[0].material));
  }
  return group;
}
