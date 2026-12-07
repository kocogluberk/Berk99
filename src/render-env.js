// Ortam yansıması (görüntü tabanlı aydınlatma) ve gölge kamerası yardımcıları.
// Stüdyo: ürün fotoğrafı düzeni — ışık kutuları ve şeritler koyu bir odada; metallerde ve cilalı yüzeylerde
// biçimli yansıma verir. Sahne üretilir (dosya yok), PMREM ile bir kez pişirilir ve çizici başına önbelleklenir.
import * as THREE from 'three';

/**
 * Tezgâhın anahtar ışık yönü: önden-soldan, ~48° yukarıdan. Gölgeler sağa (kameradan görünen yana) düşer;
 * önden bakan yüzler de ışık alır. Stüdyodaki ana ışık kutusu aynı yönde durur.
 */
export const KEY_DIR = new THREE.Vector3(-20, 26, 12).normalize();

/**
 * Stüdyo ışık düzeni (x sağ, y yukarı, z izleyiciye). Her girdi: yön, uzaklık, en × boy, renk, parlaklık;
 * `roll` kutuyu kendi ekseninde döndürür (şerit yönü). Parlaklıklar doğrusal (HDR) değerlerdir.
 * Büyük kutular yumuşak aydınlatma ve geniş yansıma, ince şeritler silindirlerde (direnç, kablo, LED kubbesi,
 * kondansatör) keskin çizgi parlaması verir; aralardaki koyu oda metale kontrast kazandırır.
 */
export const STUDIO_LIGHTS = [
  // ana ışık kutusu: yönlü ışıkla (gölge düşüren) aynı yönde, sıcak beyaz
  { name: 'key', dir: [KEY_DIR.x, KEY_DIR.y, KEY_DIR.z], dist: 10, w: 8, h: 6, color: 0xfff1e0, power: 5 },
  // arka üst kutu: önden bakarken düz cilalı yüzeylerde (kart, entegre, ekran camı) yumuşak parlama
  { name: 'top', dir: [0.15, 0.72, -0.68], dist: 10, w: 10, h: 5, color: 0xf2f6ff, power: 2.2 },
  // tepe şeritleri (soldan sağa): kubbelerde ve yatık silindirlerde çizgi yansıma
  { name: 'strip1', dir: [-0.25, 1, -0.15], dist: 10, w: 10, h: 0.5, color: 0xffffff, power: 14 },
  { name: 'strip2', dir: [0.2, 1, 0.35], dist: 10, w: 10, h: 0.5, color: 0xffffff, power: 14 },
  // sağ arka yan ışık (soğuk, dik): dikey yüzeylerin ve bacakların gölge tarafına kenar parlaması
  { name: 'kick', dir: [0.85, 0.35, -0.38], dist: 11, w: 2.6, h: 8, color: 0xdfe9ff, power: 4 },
  // arka alçak şerit: silindirlerin ve pinlerin arka kenarında ince çizgi
  { name: 'rim', dir: [-0.1, 0.22, -0.97], dist: 12, w: 14, h: 1.1, color: 0xeaf1ff, power: 8 },
  // ön dolgu (kamera tarafı, büyük ve sönük): kameraya bakan yüzler kararmasın
  { name: 'fill', dir: [0.45, 0.3, 0.84], dist: 12, w: 12, h: 7, color: 0xfaf7f2, power: 0.9 },
];

const ROOM = {
  // koyu tema: koyu oda (yüksek kontrast); açık tema: aydınlık stüdyo. Zemin, aşağı bakan yansımaları besler.
  dark: { wall: [0.15, 0.155, 0.19], floor: [0.4, 0.41, 0.46] },
  light: { wall: [0.5, 0.51, 0.55], floor: [0.62, 0.62, 0.68] },
};

/** Stüdyo sahnesi (yalnız ışıyan yüzeyler; ışık kaynağı ve gölge yok). Kamera orijinde durur. */
export function studioScene({ light = false, lights = STUDIO_LIGHTS, room = null } = {}) {
  const scene = new THREE.Scene();
  const R = room || (light ? ROOM.light : ROOM.dark);
  const basic = (rgb) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(rgb[0], rgb[1], rgb[2]), side: THREE.DoubleSide });
  const walls = new THREE.Mesh(new THREE.BoxGeometry(44, 44, 44), basic(R.wall));
  walls.name = 'room';
  scene.add(walls);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), basic(R.floor));
  floor.name = 'floor';
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3;
  scene.add(floor);
  const k = light ? 0.85 : 1;
  for (const L of lights) {
    const col = new THREE.Color(L.color).multiplyScalar(L.power * k);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.name = L.name;
    m.position.set(L.dir[0], L.dir[1], L.dir[2]).normalize().multiplyScalar(L.dist);
    m.lookAt(0, 0, 0);
    if (L.roll) m.rotateZ(L.roll);
    scene.add(m);
  }
  return scene;
}

function disposeScene(scene) {
  scene.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
}

// çizici → (anahtar → { rt }) : aynı ortam aynı çizicide bir kez pişirilir
const CACHE = new WeakMap();

/** Çizici başına önbellekli ortam dokusu. build(renderer) bir WebGLRenderTarget döndürür. */
export function envFor(renderer, key, build) {
  let m = CACHE.get(renderer);
  if (!m) CACHE.set(renderer, (m = new Map()));
  let e = m.get(key);
  if (!e) m.set(key, (e = { rt: build(renderer) }));
  return e.rt.texture;
}

/** Çizicinin önbellekteki ortamlarını bırak (pencere kapanırken) */
export function disposeEnvs(renderer) {
  const m = CACHE.get(renderer);
  if (!m) return;
  for (const e of m.values()) e.rt.dispose();
  m.clear();
}

/** Sahneyi ortam haritasına pişir (kamera orijinde). Sahne sonra bırakılır. */
export function bakeEnv(renderer, scene, sigma = 0.03) {
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(scene, sigma, 0.1, 100);
  pm.dispose();
  disposeScene(scene);
  return rt;
}

/** Stüdyo ortamı (tema başına bir doku) */
export function studioEnv(renderer, { light = false } = {}) {
  return envFor(renderer, light ? 'studio-light' : 'studio-dark', (r) => bakeEnv(r, studioScene({ light })));
}

// ------------------------------------------------------------------ ton eşleme

/**
 * Tezgâh ton eşlemesi ("stüdyo"): Khronos PBR Neutral'ın omuzu — 0,8'e kadar renkler birebir (direnç bantları,
 * kablo ve LED renkleri solmaz, kaymaz), üstü yumuşakça sıkıştırılıp beyaza yaklaşır (parlamalar patlamaz).
 * Neutral'ın tabanı yok: o, aydınlık beyaz bir ortam varsayıp her renkten 0,04'e kadar pay düşer; koyu stüdyoda
 * bu, siyah gövdeleri ve lacivert masayı ezip biçimlerini yok eder.
 */
export const STUDIO_TONE_GLSL = `vec3 CustomToneMapping( vec3 color ) {
	const float StartCompression = 0.8;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}`;
// three'nin özel ton eşleme yuvası (tonemapping_pars_fragment içinde)
export const TONE_SLOT = 'vec3 CustomToneMapping( vec3 color ) { return color; }';

/** Stüdyo eğrisini three'nin özel ton eşleme yuvasına yerleştirir (bir kez). Dönüş: yerleşti mi? */
export function installStudioTone(chunks = THREE.ShaderChunk) {
  const src = chunks.tonemapping_pars_fragment || '';
  if (src.includes(STUDIO_TONE_GLSL)) return true;
  if (!src.includes(TONE_SLOT)) return false;
  chunks.tonemapping_pars_fragment = src.replace(TONE_SLOT, STUDIO_TONE_GLSL);
  return true;
}

/** Çiziciyi stüdyo ton eşlemesine alır (yuva bulunamazsa Khronos Neutral'a düşer) */
export function useStudioTone(renderer, exposure = 1) {
  renderer.toneMapping = installStudioTone() ? THREE.CustomToneMapping : THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
}

/** Eğrinin JS karşılığı (test ve ölçüm için): doğrusal RGB → ekrana giden doğrusal RGB */
export function studioTone(rgb, exposure = 1) {
  const c = rgb.map((v) => v * exposure);
  const peak = Math.max(c[0], c[1], c[2]);
  const start = 0.8;
  if (peak < start) return c;
  const d = 1 - start;
  const newPeak = 1 - (d * d) / (peak + d - start);
  const g = 1 - 1 / (0.15 * (peak - newPeak) + 1);
  return c.map((v) => {
    const s = (v * newPeak) / peak;
    return s + (newPeak - s) * g;
  });
}

// ------------------------------------------------------------------ gölge kamerası

const _d = new THREE.Vector3();
const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
const _p = new THREE.Vector3();

/**
 * Yönlü ışığın gölge kamerasını `box` (dünya uzayı) sınırlarına oturtur: aynı gölge haritası daha küçük alana
 * yayılır → daha ince gölge dokusu. Işık yönü değişmez; ışık ve hedefi kutunun üstüne taşınır (devre masanın
 * neresinde olursa olsun gölge kamerası onu görür).
 *  - Kesit karedir (yumuşatma her yönde eşit), kenar uzunluğu basamaklıdır (`step`) ve merkez doku pikseline
 *    kilitlenir: parça sürüklenirken gölge kenarı titremez.
 *  - Uzak düzlem, kutunun tepesinden `ground` düzlemine düşen gölgeyi de kapsar.
 * Dönüş: { half, texel } (dünya birimi).
 */
export function fitShadow(light, box, { dir = null, margin = 1, minHalf = 6, maxHalf = 64, step = 2, ground = 0, back = 6 } = {}) {
  const cam = light.shadow.camera;
  const size = light.shadow.mapSize.x || 1024;
  // ışığa doğru birim yön ve ışık kamerasının eksenleri (three'nin lookAt'i ile aynı taban)
  if (dir) _d.copy(dir).normalize();
  else _d.copy(light.position).sub(light.target.position).normalize();
  _r.crossVectors(cam.up, _d);
  if (_r.lengthSq() < 1e-8) _r.set(1, 0, 0);
  _r.normalize();
  _u.crossVectors(_d, _r);
  let x0 = Infinity;
  let y0 = Infinity;
  let z0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let z1 = -Infinity;
  const empty = box.isEmpty();
  const minY = empty ? ground : Math.min(box.min.y, ground);
  const maxY = empty ? ground : Math.max(box.max.y, ground);
  for (let i = 0; i < 8; i++) {
    if (empty) _p.set(0, ground, 0);
    else _p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? maxY : minY, i & 4 ? box.max.z : box.min.z);
    const x = _p.dot(_r);
    const y = _p.dot(_u);
    const z = _p.dot(_d);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  let half = Math.max(x1 - x0, y1 - y0) / 2 + margin;
  half = Math.min(maxHalf, Math.max(minHalf, Math.ceil(half / step) * step));
  const texel = (2 * half) / size;
  // merkez: dünyaya sabitlenmiş doku ızgarasına yuvarlanır
  const cx = Math.round((x0 + x1) / 2 / texel) * texel;
  const cy = Math.round((y0 + y1) / 2 / texel) * texel;
  const zc = z1 + back; // kamera, ışığa en yakın köşenin `back` kadar gerisinde
  light.position.set(0, 0, 0).addScaledVector(_r, cx).addScaledVector(_u, cy).addScaledVector(_d, zc);
  light.target.position.copy(light.position).addScaledVector(_d, -(zc - z0 + 1));
  light.updateMatrixWorld();
  light.target.updateMatrixWorld();
  cam.left = cam.bottom = -half;
  cam.right = cam.top = half;
  cam.near = Math.max(0.5, back - 2 * margin);
  // tepeden düşen gölge zeminde kutunun dışına uzanır: ışık yönünde H·(1/dy − dy) kadar daha derin
  const dy = Math.max(0.15, Math.abs(_d.y));
  cam.far = zc - z0 + (maxY - minY) * (1 / dy - dy) + 2 * margin;
  cam.updateProjectionMatrix();
  return { half, texel };
}
