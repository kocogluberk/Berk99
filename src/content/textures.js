// Yüksek çözünürlüklü PBR dokular (içerik paketi: content/textures, scripts/content/textures.py üretir).
// Yalnız Yüksek kalite kademesinde ve masaüstünde kullanılır; paket yoksa her şey sessizce prosedürel dokuyla kalır.
//
// hdTexture(group, name, { owner, repeat }) → Promise<{ map, normalMap, roughnessMap, aoMap?, tile_m, size } | null>
//  - aynı malzeme bir kez indirilir (önbellek); her çağrı kendi kopyasını (clone) alır: tekrar (repeat) ayrı,
//    GPU'daki görüntü ortak (three aynı Source'u bir kez yükler).
//  - owner: dokuları kimin kullandığı (sahne adı). releaseHD(owner) o sahnenin kopyalarını atar; malzemeyi
//    kullanan başka sahne kalmadıysa asıl dokular da serbest kalır.
import * as THREE from 'three';
import { contentItem, contentURL } from './index.js';
import { AUTO, AUTO_STEPS, autoStart, savedQuality } from '../render-quality.js';

const CACHE = new Map(); // 'grup/ad' → { promise, base, owners: Set }
const CLONES = new Map(); // owner → Set<Texture>
const GEN = new Map(); // owner → sürüm (release sonrası gelen yüklemeler atılır)
let loader = null;

/** Bu cihazda ve bu kademede HD doku kullanılabilir mi? (telefon/tablet ve düşük kademede asla) */
export function hdAllowed(tier = null, env = globalThis) {
  try {
    if (typeof env.document === 'undefined') return false;
    if (typeof env.matchMedia === 'function' && env.matchMedia('(pointer: coarse)').matches) return false;
    if (/Android|iPhone|iPad|Mobile/i.test(env.navigator?.userAgent || '')) return false;
    if (tier == null) {
      const q = savedQuality(env);
      tier = q === AUTO ? AUTO_STEPS[autoStart(env).step]?.q : q;
    }
    return tier === 'high';
  } catch {
    return false;
  }
}

function load(url) {
  loader ||= new THREE.TextureLoader();
  return loader.loadAsync(url);
}

function prep(t, srgb) {
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16; // three çizicinin üst sınırına indirir
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.userData.hd = true;
  return t;
}

async function fetchSet(group, name) {
  const it = await contentItem('texture', group, name);
  if (!it?.albedo || !it.normal || !it.rough) return null;
  const [map, normalMap, roughnessMap, aoMap] = await Promise.all([
    load(contentURL(it.albedo)).then((t) => prep(t, true)),
    load(contentURL(it.normal)).then((t) => prep(t, false)),
    load(contentURL(it.rough)).then((t) => prep(t, false)),
    it.ao ? load(contentURL(it.ao)).then((t) => prep(t, false), () => null) : null,
  ]);
  return { map, normalMap, roughnessMap, aoMap, tile_m: Number(it.tile_m) || 1, size: Number(it.size) || map.image?.width || 0 };
}

function disposeBase(e) {
  for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) e.base?.[k]?.dispose();
}

/**
 * Bir HD doku setini yükler (önbellekli) ve çağırana ait kopyaları döndürür. Paket ya da malzeme yoksa null.
 * repeat: [u, v] ya da sayı (kopyaların tekrarı).
 */
export function hdTexture(group, name, { owner = 'default', repeat = null } = {}) {
  const key = `${group}/${name}`;
  let e = CACHE.get(key);
  if (!e) {
    e = { base: null, owners: new Set() };
    e.promise = fetchSet(group, name)
      .then((s) => (e.base = s))
      .catch(() => null);
    CACHE.set(key, e);
  }
  e.owners.add(owner);
  const gen = GEN.get(owner) || 0;
  return e.promise.then((s) => {
    if (!s) return null;
    if ((GEN.get(owner) || 0) !== gen || !e.owners.has(owner)) return null; // sahne bu arada kapandı
    const out = { tile_m: s.tile_m, size: s.size };
    let set = CLONES.get(owner);
    if (!set) CLONES.set(owner, (set = new Set()));
    const [ru, rv] = Array.isArray(repeat) ? repeat : [repeat ?? 1, repeat ?? 1];
    for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) {
      if (!s[k]) continue;
      const c = s[k].clone();
      c.repeat.set(ru, rv);
      c.needsUpdate = true;
      set.add(c);
      out[k] = c;
    }
    return out;
  });
}

/** Sahne kapanınca: o sahnenin HD doku kopyalarını atar; artık kimsenin kullanmadığı malzemeleri boşaltır. */
export function releaseHD(owner = 'default') {
  GEN.set(owner, (GEN.get(owner) || 0) + 1);
  for (const t of CLONES.get(owner) || []) t.dispose();
  CLONES.delete(owner);
  for (const [k, e] of CACHE) {
    e.owners.delete(owner);
    if (!e.owners.size) {
      disposeBase(e);
      CACHE.delete(k);
    }
  }
}

/** Bir sahnenin tek malzemeden vazgeçmesi (ör. zemin kaplaması değişti): önbellekteki asıl dokular başka kullanan yoksa boşalır. */
export function dropHD(group, name, owner = 'default') {
  const key = `${group}/${name}`;
  const e = CACHE.get(key);
  if (!e) return;
  e.owners.delete(owner);
  if (!e.owners.size) {
    disposeBase(e);
    CACHE.delete(key);
  }
}

/**
 * Malzeme atılınca (material.dispose()) HD kopyalarını da at ve malzemeyi önbellekten bırak:
 * sahneyi kuran/yıkan kod HD'den habersiz olsa da GPU belleği geri döner.
 */
export function releaseWith(material, set, group, name, owner = 'default') {
  const done = () => {
    material.removeEventListener('dispose', done);
    disposeHDSet(set, owner);
    dropHD(group, name, owner);
  };
  material.addEventListener('dispose', done);
}

/** Bir doku setinin kopyalarını tek tek atar (malzeme prosedürele dönünce). */
export function disposeHDSet(set, owner = 'default') {
  if (!set) return;
  const own = CLONES.get(owner);
  for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) {
    const t = set[k];
    if (!t) continue;
    own?.delete(t);
    t.dispose();
  }
}

/**
 * HD seti bir malzemeye takar. opts: { color: albedo çarpanı (ör. duvar boyası) ya da null (rengi koru),
 * normal: normal şiddeti, rough: pürüz çarpanı (roughness değeri, haritayla çarpılır), ao: AO şiddeti }.
 * Önceki haritaları material.userData.proc altında saklar (restoreProcedural ile geri alınır).
 */
export function applyHD(material, set, { color = 0xffffff, normal = 1, rough = 1, ao = 1, aoMap = true } = {}) {
  if (!material || !set) return material;
  const ud = material.userData;
  if (!ud.proc)
    ud.proc = {
      map: material.map,
      normalMap: material.normalMap,
      roughnessMap: material.roughnessMap,
      aoMap: material.aoMap,
      bumpMap: material.bumpMap,
      roughness: material.roughness,
      color: material.color?.getHex(),
      normalScale: material.normalScale?.clone(),
      aoMapIntensity: material.aoMapIntensity,
    };
  material.map = set.map;
  material.normalMap = set.normalMap;
  material.normalScale?.set(normal, normal);
  material.roughnessMap = set.roughnessMap;
  material.roughness = rough;
  if ('bumpMap' in material) material.bumpMap = null;
  if (aoMap && set.aoMap) {
    material.aoMap = set.aoMap;
    material.aoMapIntensity = ao;
  }
  if (color != null && material.color) material.color.set(color);
  ud.hd = set;
  material.needsUpdate = true;
  return material;
}

/** applyHD'nin tersi: prosedürel haritalara dön (HD kopyalar disposeHDSet ile ayrıca atılır). */
export function restoreProcedural(material) {
  const p = material?.userData?.proc;
  if (!p) return material;
  Object.assign(material, { map: p.map, normalMap: p.normalMap, roughnessMap: p.roughnessMap, aoMap: p.aoMap, roughness: p.roughness });
  if ('bumpMap' in material) material.bumpMap = p.bumpMap;
  if (p.color != null) material.color.setHex(p.color);
  if (p.normalScale) material.normalScale.copy(p.normalScale);
  if (p.aoMapIntensity != null) material.aoMapIntensity = p.aoMapIntensity;
  delete material.userData.proc;
  delete material.userData.hd;
  material.needsUpdate = true;
  return material;
}

/** Testler için */
export function _resetHD() {
  for (const e of CACHE.values()) disposeBase(e);
  CACHE.clear();
  for (const s of CLONES.values()) for (const t of s) t.dispose();
  CLONES.clear();
  GEN.clear();
}
