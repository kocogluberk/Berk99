// Parça küçük resimleri: gerçek 3B modelden, paylaşılan tek bir gizli WebGL çiziciyle üretilir.
// Sırayla (kuyrukta) çizilir; bellekte ve localStorage'da (sürüm anahtarlı, açılışlar arası) önbelleklenir.
// Bir çizim hata verse bile kuyruk ilerler; kuyruk boşalınca gizli WebGL bağlamı bırakılır.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildModel } from '../models/index.js';
import { getPart } from '../parts/index.js';

const W = 256;
const H = 168;
// modeller değişince VERSION artırılır: eski resimler okunmaz, ilk açılışta temizlenir
const VERSION = 'v2';
const PREFIX = 'devre3b.thumb.';
const mem = new Map();
let renderer = null;
let scene = null;
let camera = null;
let queue = Promise.resolve();
let pending = 0;
let idleTimer = 0;

/** Eski sürüm küçük resimlerini kalıcı depodan sil (bir kez). */
function purgeOld() {
  try {
    const ls = globalThis.localStorage;
    for (let i = ls.length - 1; i >= 0; i--) {
      const k = ls.key(i);
      if (k && k.startsWith(PREFIX) && !k.startsWith(`${PREFIX}${VERSION}.`)) ls.removeItem(k);
    }
  } catch {
    /* depolama yok */
  }
}
// başlangıcı yavaşlatmasın: boş anda
(globalThis.requestIdleCallback || ((f) => setTimeout(f, 3000)))(purgeOld);

/** Kuyruk boşalınca ikinci WebGL bağlamını bırak (telefonda bellek ve GPU). */
function releaseSoon() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (pending || !renderer) return;
    renderer.dispose();
    renderer.forceContextLoss?.();
    scene?.environment?.dispose?.();
    renderer = null;
    scene = null;
    camera = null;
  }, 4000);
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pm.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 8, 6);
  scene.add(key);
  camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 500);
  return true;
}

function render(type) {
  if (!setup()) return null;
  const def = getPart(type);
  const comp = { id: 'thumb', type, label: def.prefix || '', props: structuredClone(def.defaults()), pos: { x: 0, z: 0 }, rot: 0 };
  let obj;
  try {
    obj = buildModel(comp);
  } catch {
    return null;
  }
  // uç işaretleri (bağlantı diskleri) küçük resimde görünmesin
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
  const url = renderer.domElement.toDataURL('image/webp', 0.85);
  scene.remove(obj);
  obj.traverse((o) => {
    if (o.geometry && !o.geometry.userData?.shared) o.geometry.dispose?.();
  });
  return url;
}

/** Türün küçük resmi (data URL); çizilemezse null */
export function partThumb(type) {
  if (mem.has(type)) return Promise.resolve(mem.get(type));
  const key = `${PREFIX}${VERSION}.${type}`;
  try {
    const c = localStorage.getItem(key);
    if (c) {
      mem.set(type, c);
      return Promise.resolve(c);
    }
  } catch {
    /* depolama yok */
  }
  pending++;
  queue = queue.then(
    () =>
      new Promise((res) => {
        const run = () => {
          let url = null;
          try {
            url = mem.get(type) ?? render(type);
          } catch {
            url = null;
          }
          mem.set(type, url);
          try {
            if (url) localStorage.setItem(key, url);
          } catch {
            /* kota dolu: yalnız bellekte kalsın */
          }
          pending--;
          if (!pending) releaseSoon();
          res(url);
        };
        if (globalThis.requestIdleCallback) requestIdleCallback(run, { timeout: 120 });
        else setTimeout(run, 16);
      }),
  );
  return queue;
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
