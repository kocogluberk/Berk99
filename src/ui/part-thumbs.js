// Parça küçük resimleri: `npm run menu-art` ile 3B modellerden önceden üretilir (src/assets/menu/part-*.webp).
// Açılışta ikinci bir WebGL bağlamı açılmaz, yerel depolamada yer tutmaz. partImage yalnız içerik paketi içindir.
import * as THREE from 'three';
import { studioEnv, useStudioTone, KEY_DIR } from '../render-env.js';
import { buildModel } from '../models/index.js';
import { getPart } from '../parts/index.js';
import { artUrl } from './menu-art.js';

const W = 960;
const H = 630;
let renderer = null;
let scene = null;
let camera = null;

/** Eski sürümlerin yerel depoda tuttuğu küçük resimleri sil: yer, projelere ve otomatik kayda kalsın. */
export function purgeOldThumbs(ls = globalThis.localStorage) {
  try {
    for (let i = ls.length - 1; i >= 0; i--) {
      const k = ls.key(i);
      if (k?.startsWith('devre3b.thumb.')) ls.removeItem(k);
    }
  } catch {
    /* depolama yok */
  }
}
// başlangıcı yavaşlatmasın: boş anda
(globalThis.requestIdleCallback || ((f) => setTimeout(f, 3000).unref?.()))(() => purgeOldThumbs());

/** Türün küçük resmi (adres); listede olmayan tür için null */
export async function partThumb(type) {
  try {
    return getPart(type).hidden ? null : artUrl(`part-${type}`);
  } catch {
    return null; // bilinmeyen tür
  }
}

function setup() {
  if (renderer) return true;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    return false;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // tezgâhla aynı stüdyo düzeni (aydınlık oda: küçük karede gölge tarafı da okunur), aynı ton eşleme
  useStudioTone(renderer, 1.0);
  scene = new THREE.Scene();
  scene.environment = studioEnv(renderer, { light: true });
  scene.environmentIntensity = 0.42;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x333333, 0.15));
  const key = new THREE.DirectionalLight(0xfffaf2, 2.0);
  key.position.copy(KEY_DIR).multiplyScalar(12);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe7f5, 0.5);
  rim.position.set(16, 12, -14);
  scene.add(rim);
  camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 500);
  return true;
}

function render(type, fmt) {
  const def = getPart(type);
  const comp = { id: 'thumb', type, label: def.prefix || '', props: structuredClone(def.defaults()), pos: { x: 0, z: 0 }, rot: 0 };
  let obj;
  try {
    obj = buildModel(comp);
  } catch {
    return null;
  }
  // uç işaretleri (bağlantı diskleri) görünmesin
  obj.traverse((o) => {
    if (o.name === 'terminal') o.visible = false;
  });
  scene.add(obj);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const r = Math.max(size.x, size.y * 1.2, size.z) * 0.5 + 0.05;
  const dist = r / Math.sin((camera.fov * Math.PI) / 360) * 0.95;
  const dir = new THREE.Vector3(0.35, 0.75, 1).normalize();
  camera.position.copy(center).addScaledVector(dir, dist);
  camera.lookAt(center);
  renderer.render(scene, camera);
  const url = renderer.domElement.toDataURL(fmt, 0.88);
  scene.remove(obj);
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose?.();
  });
  return url;
}

/** Türün büyük görüntüsü (içerik paketi PDF'leri için; önbelleğe alınmaz). */
export function partImage(type, w = W, h = H) {
  if (!setup()) return null;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  return render(type, 'image/jpeg');
}

/**
 * fn'yi öğe ekranda göründüğünde bir kez çalıştırır (kapalı panellerdeki küçük resimler boşuna çizilmesin).
 * IntersectionObserver yoksa hemen çalıştırır.
 */
let visIO = null;
const visFns = new WeakMap();
export function whenVisible(el, fn) {
  if (typeof IntersectionObserver !== 'function') return fn();
  visIO ??= new IntersectionObserver(
    (ents) => {
      for (const e of ents) {
        if (!e.isIntersecting) continue;
        visIO.unobserve(e.target);
        const f = visFns.get(e.target);
        visFns.delete(e.target);
        f?.();
      }
    },
    { rootMargin: '200px' },
  );
  visFns.set(el, fn);
  visIO.observe(el);
}
