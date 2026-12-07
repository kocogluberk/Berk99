// Ortak yüzey kütüphanesi: bütün parça malzemeleri buradaki fiziksel sınıflardan gelir.
// - Sınıf: metal mi, pürüzü, cilası, kırılma indisi ve hangi mikro dokuyu taşıdığı (kalay, altın, epoksi, kauçuk...).
// - Mikro doku: saf JS ile üretilen döşenebilir alan (kabartı + pürüz çarpanı + oyuk gölgesi); UV gerekmez,
//   gölgelendiricide nesne uzayından üç eksenli izdüşümle örneklenir → her parçada aynı milimetre yoğunluğu,
//   birleştirilmiş ve çoğaltılmış ağlarda da çalışır.
// - Kademe: Yüksek 3 örnek (kabartı + pürüz + oyuk), Dengeli 1 örnek (pürüz + oyuk), Pil tasarrufu kapalı.
//   Yansıma haritası yokken metallik sınırlanır: çıplak metal yansıtacak şey bulamayıp kararmaz.
import * as THREE from 'three';

// ---------------------------------------------------------------- mikro dokular

function hash2(i, j, seed) {
  let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
const wrap = (k, p) => ((k % p) + p) % p;

/** Döşenebilir değer gürültüsü, eksen başına ayrı periyot (yönlü dokular için) → [0, 1] */
export function tnoise(u, v, pu, pv, seed = 0) {
  const x = u * pu;
  const y = v * pv;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = smooth(x - i);
  const fy = smooth(y - j);
  const a = hash2(wrap(i, pu), wrap(j, pv), seed);
  const b = hash2(wrap(i + 1, pu), wrap(j, pv), seed);
  const c = hash2(wrap(i, pu), wrap(j + 1, pv), seed);
  const d = hash2(wrap(i + 1, pu), wrap(j + 1, pv), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function tfbm(u, v, pu, pv, oct, seed) {
  let s = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < oct; o++) {
    s += amp * tnoise(u, v, pu << o, pv << o, seed + o * 17);
    norm += amp;
    amp *= 0.5;
  }
  return s / norm;
}

/**
 * Mikro doku üreticileri: (u, v) → { h: yükseklik 0–1, r: pürüz sapması (0 = sınıfın pürüzü), c: oyuk 0–1 (1 = açık) }
 * str: yükseklikten normal üretirken eğim çarpanı.
 */
const MICRO = {
  // kalıptan çıkmış mat plastik / epoksi: ince, yönsüz tanecik
  matte: { str: 1.1, f: (u, v) => ({ h: tfbm(u, v, 24, 24, 3, 3) }) },
  // kumlanmış / dökme yüzey: iri tanecik
  grit: { str: 1.8, f: (u, v) => ({ h: 0.55 * tnoise(u, v, 48, 48, 5) + 0.45 * tnoise(u, v, 96, 96, 9) }) },
  // fırçalanmış metal: u boyunca uzun çizikler
  brush: { str: 1.4, f: (u, v) => ({ h: 0.6 * tnoise(u, v, 2, 96, 11) + 0.4 * tnoise(u, v, 5, 192, 13) }) },
  // kaplama (kalay, altın, nikel): çok hafif portakal kabuğu + ince iz
  plate: {
    str: 0.5,
    f: (u, v) => {
      const h = 0.7 * tfbm(u, v, 5, 5, 2, 21) + 0.3 * tnoise(u, v, 40, 40, 23);
      return { h, r: (tnoise(u, v, 9, 9, 25) - 0.5) * 0.5 };
    },
  },
  // cam elyaf örgüsü (FR4, fenolik)
  weave: {
    str: 1.6,
    f: (u, v) => {
      const n = 10;
      const a = Math.sin(u * n * 2 * Math.PI);
      const b = Math.sin(v * n * 2 * Math.PI);
      const over = (Math.floor(u * n * 2) + Math.floor(v * n * 2)) % 2 === 0;
      const h = 0.5 + 0.5 * (over ? Math.abs(a) * 0.9 : Math.abs(b) * 0.6) - 0.1 * tnoise(u, v, 64, 64, 31);
      return { h, c: 0.75 + 0.25 * Math.min(1, Math.abs(a * b) * 3) };
    },
  },
  // gözenek (kauçuk, seramik, ferrit): düz yüzeyde küçük çukurlar
  pore: {
    str: 2.2,
    f: (u, v) => {
      const p = tnoise(u, v, 40, 40, 41);
      const pit = Math.max(0, (p - 0.72) / 0.28);
      return { h: 0.8 - 0.8 * pit + 0.2 * tnoise(u, v, 80, 80, 43), c: 1 - 0.7 * pit, r: pit * 0.5 };
    },
  },
  // cam / cila üstünde leke: yalnız pürüz oynar
  smudge: { str: 0, f: (u, v) => ({ h: 0.5, r: (tfbm(u, v, 3, 3, 3, 51) - 0.5) * 1.6 }) },
  // 3B baskı katman çizgisi (v boyunca basamaklar)
  layer: {
    str: 2,
    f: (u, v) => {
      const t = (v * 16) % 1;
      const h = Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
      return { h: 0.9 * h + 0.1 * tnoise(u, v, 32, 16, 61), c: 0.55 + 0.45 * h };
    },
  },
};
export const MICRO_KINDS = Object.keys(MICRO);

/** Saf üretim: { N, h, r, c } (Float32). r: pürüz çarpanı (ortalama 1), c: oyuk gölgesi */
export function generateMicro(kind, N = 128) {
  const g = MICRO[kind];
  if (!g) throw new Error(`bilinmeyen mikro doku: ${kind}`);
  const h = new Float32Array(N * N);
  const r = new Float32Array(N * N);
  const c = new Float32Array(N * N);
  let hm = 0;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const o = g.f(x / N, y / N);
      const i = y * N + x;
      h[i] = o.h;
      r[i] = o.r ?? 0;
      c[i] = o.c ?? 1;
      hm += o.h;
    }
  }
  hm /= N * N;
  // yükseklik pürüze de işler: tepeler parlak, çukurlar mat; ortalama çarpan 1'e çekilir
  let rm = 0;
  for (let i = 0; i < N * N; i++) {
    r[i] = 1 + r[i] - (h[i] - hm) * 0.6;
    rm += r[i];
  }
  rm /= N * N;
  for (let i = 0; i < N * N; i++) r[i] = Math.min(1.99, Math.max(0.01, r[i] / rm));
  return { N, h, r, c, str: g.str };
}

/**
 * Mip zinciri (RGBA bayt): RG = normal xy, B = pürüz çarpanı / 2, A = oyuk.
 * Küçülen seviyelerde ortalaması alınan normaller kısalır; kaybolan kabartı pürüze eklenir (uzakta parıldama olmaz).
 */
export function microMips(f, bump = 1) {
  const N = f.N;
  let n = N;
  let nx = new Float32Array(N * N);
  let ny = new Float32Array(N * N);
  let nz = new Float32Array(N * N);
  let r = Float32Array.from(f.r);
  let c = Float32Array.from(f.c);
  const at = (x, y) => f.h[wrap(y, N) * N + wrap(x, N)];
  const k = f.str * bump * (N / 128) * 2;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * k;
      const dy = (at(x, y + 1) - at(x, y - 1)) * k;
      const l = Math.hypot(dx, dy, 1);
      const i = y * N + x;
      nx[i] = -dx / l;
      ny[i] = -dy / l;
      nz[i] = 1 / l;
    }
  }
  const out = [];
  for (;;) {
    const data = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      const l = Math.hypot(nx[i], ny[i], nz[i]) || 1;
      const lost = Math.max(0, 1 - l);
      data[i * 4] = Math.round((nx[i] / l) * 127.5 + 127.5);
      data[i * 4 + 1] = Math.round((ny[i] / l) * 127.5 + 127.5);
      data[i * 4 + 2] = Math.round(Math.min(1, (r[i] + lost * 3) * 0.5) * 255);
      data[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, c[i])) * 255);
    }
    out.push({ data, width: n, height: n });
    if (n === 1) break;
    const m = n >> 1;
    const half = (a) => {
      const b = new Float32Array(m * m);
      for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) b[y * m + x] = (a[2 * y * n + 2 * x] + a[2 * y * n + 2 * x + 1] + a[(2 * y + 1) * n + 2 * x] + a[(2 * y + 1) * n + 2 * x + 1]) / 4;
      return b;
    };
    nx = half(nx);
    ny = half(ny);
    nz = half(nz);
    r = half(r);
    c = half(c);
    n = m;
  }
  return out;
}

const TEX = new Map();
/** Mikro dokunun GPU dokusu (önbellekli, elle kurulmuş mip zinciriyle) */
export function microTex(kind) {
  if (TEX.has(kind)) return TEX.get(kind);
  const mips = microMips(generateMicro(kind, 128));
  const t = new THREE.DataTexture(mips[0].data, 128, 128, THREE.RGBAFormat);
  t.mipmaps = mips;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  TEX.set(kind, t);
  return t;
}

// ---------------------------------------------------------------- baskı devre malzeme haritası

const hexRgb = (h) => {
  const c = new THREE.Color(h);
  return [Math.round(c.r ** (1 / 2.2) * 255), Math.round(c.g ** (1 / 2.2) * 255), Math.round(c.b ** (1 / 2.2) * 255)];
};
const cssRgb = (s) => (typeof s === 'string' && s[0] === '#' ? [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)] : hexRgb(s));

/**
 * Kart renk dokusunun piksellerinden malzeme alanları (saf): ped rengi → çıplak metal, serigrafi → mat ve kabarık,
 * çok koyu → delik, gerisi lehim maskesi. Yarı çözünürlükte RGBA: R = yükseklik, G = pürüz, B = metallik.
 * rgba: W×H kaynak (üst satır önce); dönüş satırları ters (doku v yukarı).
 */
export function pcbFields(rgba, W, H, { pads = ['#d4d7dc', '#e2c36b'], silk = '#f2f2ee', maskRough = 0.36 } = {}) {
  const P = pads.map(cssRgb);
  const S = cssRgb(silk);
  const w = Math.max(1, W >> 1);
  const h = Math.max(1, H >> 1);
  const out = new Uint8Array(w * h * 4);
  const near = (r, g, b, c) => Math.max(0, 1 - (Math.abs(r - c[0]) + Math.abs(g - c[1]) + Math.abs(b - c[2])) / 70);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let hh = 0;
      let rr = 0;
      let mm = 0;
      for (let k = 0; k < 4; k++) {
        const sx = Math.min(W - 1, 2 * x + (k & 1));
        const sy = Math.min(H - 1, 2 * y + (k >> 1));
        const i = (sy * W + sx) * 4;
        const r = rgba[i];
        const g = rgba[i + 1];
        const b = rgba[i + 2];
        let wp = 0;
        for (const c of P) wp = Math.max(wp, near(r, g, b, c));
        const ws = wp > 0.5 ? 0 : near(r, g, b, S);
        const hole = r + g + b < 150 && Math.max(r, g, b) - Math.min(r, g, b) < 14 ? 1 : 0;
        mm += wp;
        rr += maskRough + (0.3 - maskRough) * wp + (0.85 - maskRough) * ws + (0.9 - maskRough) * hole * (1 - wp);
        hh += 0.45 + 0.35 * wp + 0.55 * ws - 0.45 * hole;
      }
      const o = ((h - 1 - y) * w + x) * 4;
      out[o] = Math.round(Math.min(1, Math.max(0, hh / 4)) * 255);
      out[o + 1] = Math.round(Math.min(1, Math.max(0.05, rr / 4)) * 255);
      out[o + 2] = Math.round(Math.min(1, mm / 4) * 255);
      out[o + 3] = 255;
    }
  }
  return { data: out, width: w, height: h };
}

/** Kart tuvalinden malzeme haritası dokusu (tarayıcıda; tuval okunamazsa null) */
export function pcbMaps(canvas, opts) {
  try {
    const W = canvas.width;
    const H = canvas.height;
    const img = canvas.getContext('2d').getImageData(0, 0, W, H);
    if (!img?.data || img.data.length !== W * H * 4) return null;
    const f = pcbFields(img.data, W, H, opts);
    const t = new THREE.DataTexture(f.data, f.width, f.height, THREE.RGBAFormat);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  } catch {
    return null;
  }
}

/** Kart üst yüzey malzemesine haritayı takar: pedler gerçek metal, maske parlak, serigrafi mat; Yüksek'te kabartı */
export function applyPcbMaps(material, maps) {
  if (!maps) return material;
  material.roughnessMap = maps;
  material.metalnessMap = maps;
  material.roughness = 1;
  material.metalness = 1;
  if (TIER === 2) {
    material.bumpMap = maps;
    material.bumpScale = 1.2;
  }
  return material;
}

// ---------------------------------------------------------------- sınıflar

/**
 * Malzeme sınıfları. color: varsayılan renk (çıplak metallerde yayımlanmış yansıtma rengi, sRGB);
 * metal 0/1; rough; cc: cila katmanı; tx: geçirgenlik; ior; micro: doku türü; tile: bir doku tekrarının boyu (mm);
 * nrm: kabartı şiddeti; ra: pürüz oynaması; ao: oyuk gölgesi; env: yansıma parlaklığı çarpanı.
 */
export const SURFACES = {
  // ---- metaller
  tin: { color: 0xd3d5d8, metal: 1, rough: 0.3, micro: 'plate', tile: 3, nrm: 0.12, ra: 0.35, env: 1.9 },
  gold: { color: 0xffd27a, metal: 1, rough: 0.2, micro: 'plate', tile: 3, nrm: 0.12, ra: 0.35, env: 1.9 },
  copper: { color: 0xf4a27c, metal: 1, rough: 0.3, micro: 'plate', tile: 3, nrm: 0.12, ra: 0.35, env: 1.9 },
  nickel: { color: 0xc4bdb0, metal: 1, rough: 0.3, micro: 'plate', tile: 3, nrm: 0.12, ra: 0.35, env: 1.9 },
  alu: { color: 0xdcdddf, metal: 1, rough: 0.38, micro: 'brush', tile: 6, nrm: 0.35, ra: 0.5, env: 1.8 },
  aluBlast: { color: 0xd2d4d7, metal: 1, rough: 0.55, micro: 'grit', tile: 2.5, nrm: 0.25, ra: 0.35, env: 1.7 },
  steel: { color: 0xb4b6b8, metal: 1, rough: 0.36, micro: 'brush', tile: 5, nrm: 0.3, ra: 0.5, env: 1.8 },
  zinc: { color: 0xbcc2c6, metal: 1, rough: 0.48, micro: 'grit', tile: 3, nrm: 0.2, ra: 0.4, env: 1.7 },
  brass: { color: 0xe6c67a, metal: 1, rough: 0.32, micro: 'brush', tile: 5, nrm: 0.25, ra: 0.45, env: 1.9 },
  solder: { color: 0xd6d8da, metal: 1, rough: 0.16, micro: 'plate', tile: 2, nrm: 0.18, ra: 0.5, env: 2 },
  chrome: { color: 0xe6e8ea, metal: 1, rough: 0.07, micro: 'smudge', tile: 8, nrm: 0, ra: 0.4, env: 2 },
  enamel: { color: 0xc8703a, metal: 1, rough: 0.3, cc: 0.8, micro: 'plate', tile: 2, nrm: 0.2, ra: 0.4, env: 1.8 },
  // ---- plastikler ve kalıplar
  epoxy: { color: 0x1b1c1f, rough: 0.55, micro: 'matte', tile: 2, nrm: 0.38, ra: 0.3, ao: 0.15, env: 1.5 },
  pbt: { color: 0x1d1e22, rough: 0.62, micro: 'matte', tile: 2.5, nrm: 0.34, ra: 0.3, ao: 0.12, env: 1.4 },
  abs: { color: 0x2a2b2f, rough: 0.6, micro: 'matte', tile: 2.4, nrm: 0.28, ra: 0.3, ao: 0.1, env: 1.4 },
  absGloss: { color: 0x2a2b2f, rough: 0.28, cc: 0.5, micro: 'smudge', tile: 9, nrm: 0, ra: 0.35, env: 1.5 },
  anodized: { color: 0x17181b, metal: 1, rough: 0.5, micro: 'brush', tile: 6, nrm: 0.3, ra: 0.4, env: 1.6 },
  rubber: { color: 0x101012, rough: 0.9, micro: 'pore', tile: 3, nrm: 0.35, ra: 0.15, ao: 0.25, env: 1.2 },
  pvc: { color: 0xcc2222, rough: 0.42, micro: 'smudge', tile: 7, nrm: 0, ra: 0.3, env: 1.5 },
  shrink: { color: 0x151517, rough: 0.5, micro: 'matte', tile: 4, nrm: 0.22, ra: 0.3, env: 1.4 },
  fr4: { color: 0xb9a46a, rough: 0.78, micro: 'weave', tile: 4, nrm: 0.7, ra: 0.25, ao: 0.4, env: 1.2 },
  phenolic: { color: 0xa9783a, rough: 0.7, micro: 'weave', tile: 5, nrm: 0.4, ra: 0.25, ao: 0.3, env: 1.2 },
  mask: { color: 0x0f6b3a, rough: 0.36, cc: 0.35, micro: 'smudge', tile: 9, nrm: 0, ra: 0.35, env: 1.5 },
  ceramic: { color: 0xe8e4da, rough: 0.82, micro: 'matte', tile: 2.5, nrm: 0.35, ra: 0.2, ao: 0.15, env: 1.2 },
  lacquer: { color: 0xc77a2c, rough: 0.34, cc: 0.7, micro: 'plate', tile: 4, nrm: 0.22, ra: 0.3, env: 1.5 },
  sleeve: { color: 0x1d2a6b, rough: 0.3, cc: 0.4, micro: 'smudge', tile: 8, nrm: 0, ra: 0.35, env: 1.5 },
  ferrite: { color: 0x2b2c30, rough: 0.72, micro: 'pore', tile: 2, nrm: 0.35, ra: 0.2, ao: 0.25, env: 1.2 },
  paper: { color: 0xf1f1ee, rough: 0.88, micro: 'grit', tile: 2, nrm: 0.3, ra: 0.15, ao: 0.2, env: 1 },
  print: { color: 0x2a2b2f, rough: 0.62, micro: 'layer', tile: 3.2, nrm: 0.8, ra: 0.3, ao: 0.45, env: 1.3 },
  // ---- saydamlar
  glass: { color: 0xe8f2f4, rough: 0.05, opacity: 0.35, ior: 1.52, micro: 'smudge', tile: 10, nrm: 0, ra: 0.5, env: 2 },
  ledClear: { color: 0xffffff, rough: 0.08, tx: 0.9, ior: 1.55, micro: 'smudge', tile: 8, nrm: 0, ra: 0.3, env: 1.8 },
  ledDiffused: { color: 0xffffff, rough: 0.45, tx: 0.55, ior: 1.55, micro: 'matte', tile: 3, nrm: 0.15, ra: 0.2, env: 1.5 },
  acrylic: { color: 0xf2f6f8, rough: 0.08, opacity: 0.4, ior: 1.49, cc: 0.4, micro: 'smudge', tile: 12, nrm: 0, ra: 0.4, env: 1.8 },
  // baskı / etiket mürekkebi: kendi dokusu var, mikro kabartı yok
  ink: { color: 0xffffff, rough: 0.65, micro: 'smudge', tile: 8, nrm: 0, ra: 0, env: 1 },
  esd: { color: 0x2a2f4a, rough: 0.82, micro: 'pore', tile: 6, nrm: 0.35, ra: 0.15, ao: 0.2, env: 0.6 },
  screenGlass: { color: 0x050608, rough: 0.06, cc: 1, micro: 'smudge', tile: 14, nrm: 0, ra: 0.5, env: 0.18 },
};
export const SURFACE_CLASSES = Object.keys(SURFACES);

/** Yansıma haritası yokken (Pil tasarrufu) metallik üst sınırı: metal renk olarak okunur, kararmaz */
export const METAL_CAP = 0.35;
const UNIT_MM = 5.08;

// ---------------------------------------------------------------- kademe

export const SURFACE_TIERS = ['low', 'balanced', 'high'];
let TIER = 2;
let VERSION = 0;
/** Kalite kademesi değişince çağrılır: yüzey malzemeleri bir sonraki çizimde yeni gölgelendirici çeşidine geçer */
export function setSurfaceTier(t) {
  const n = Math.max(0, SURFACE_TIERS.indexOf(t));
  if (n === TIER) return;
  TIER = n;
  VERSION++;
}
export const surfaceTier = () => SURFACE_TIERS[TIER];

// ---------------------------------------------------------------- gölgelendirici katmanı

/** Ekleme noktaları (three'nin standart/fiziksel gölgelendiricisinde her biri tam bir kez geçer; testle doğrulanır) */
export const HOOKS = {
  vertex: ['#include <clipping_planes_pars_vertex>', '#include <begin_vertex>'],
  fragment: ['#include <clipping_planes_pars_fragment>', '#include <metalnessmap_fragment>', '#include <normal_fragment_maps>', '#include <lights_fragment_maps>', '#include <aomap_fragment>'],
};

const V_PARS = `
varying vec3 vSurfPos;
varying vec3 vSurfNrm;`;
const V_MAIN = `
vSurfPos = position;
vSurfNrm = normal;`;
const F_PARS = `
uniform sampler2D surfTex;
uniform vec4 surfP; // döşeme sıklığı, kabartı, pürüz oynaması, oyuk gölgesi
uniform vec2 surfE; // yansıma parlaklığı, yansımasız metallik sınırı
#ifndef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix; // nesne uzayı normal haritası kullanan malzemede three zaten tanımlar
#endif
varying vec3 vSurfPos;
varying vec3 vSurfNrm;`;
const F_SAMPLE = `
float surfAO = 1.0;
#if SURF_TIER > 0
	vec3 surfW = abs( normalize( vSurfNrm ) );
	vec3 surfQ = vSurfPos * surfP.x;
	#if SURF_TIER > 1
		surfW = surfW * surfW;
		surfW = surfW * surfW;
		surfW /= ( surfW.x + surfW.y + surfW.z );
		vec4 surfX = texture2D( surfTex, surfQ.zy );
		vec4 surfY = texture2D( surfTex, surfQ.xz );
		vec4 surfZ = texture2D( surfTex, surfQ.xy );
		vec4 surfS = surfX * surfW.x + surfY * surfW.y + surfZ * surfW.z;
		vec2 surfDx = surfX.xy * 2.0 - 1.0;
		vec2 surfDy = surfY.xy * 2.0 - 1.0;
		vec2 surfDz = surfZ.xy * 2.0 - 1.0;
		vec3 surfD = ( vec3( 0.0, surfDx.y, surfDx.x ) * surfW.x + vec3( surfDy.x, 0.0, surfDy.y ) * surfW.y + vec3( surfDz.x, surfDz.y, 0.0 ) * surfW.z ) * surfP.y;
	#else
		vec2 surfUv = ( surfW.x > surfW.y && surfW.x > surfW.z ) ? surfQ.zy : ( ( surfW.y > surfW.z ) ? surfQ.xz : surfQ.xy );
		vec4 surfS = texture2D( surfTex, surfUv );
	#endif
	roughnessFactor = clamp( roughnessFactor * ( 1.0 + ( surfS.b * 2.0 - 1.0 ) * surfP.z ), 0.045, 1.0 );
	surfAO = 1.0 - ( 1.0 - surfS.a ) * surfP.w;
#endif
#ifndef USE_ENVMAP
	metalnessFactor = min( metalnessFactor, surfE.y );
#endif`;
const F_NORMAL = `
#if SURF_TIER > 1
	normal = normalize( normal + normalMatrix * surfD );
#endif`;
const F_ENV = `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	radiance *= surfE.x;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance *= surfE.x;
	#endif
#endif`;
const F_AO = `
#if SURF_TIER > 0
	reflectedLight.indirectDiffuse *= surfAO;
	reflectedLight.directDiffuse *= mix( 1.0, surfAO, 0.5 );
	reflectedLight.indirectSpecular *= mix( 1.0, surfAO, 0.6 );
#endif`;

/** Gölgelendirici metnine katmanı ekler (saf: testte gerçek three metniyle denenir). Dönüş: { vertexShader, fragmentShader } */
export function patchShader(vertexShader, fragmentShader, tier = TIER) {
  const after = (src, hook, add) => {
    if (!src.includes(hook)) throw new Error(`gölgelendirici ekleme noktası yok: ${hook}`);
    return src.replace(hook, hook + add);
  };
  let v = after(vertexShader, HOOKS.vertex[0], V_PARS);
  v = after(v, HOOKS.vertex[1], V_MAIN);
  let f = after(fragmentShader, HOOKS.fragment[0], `\n#define SURF_TIER ${tier}` + F_PARS);
  f = after(f, HOOKS.fragment[1], F_SAMPLE);
  f = after(f, HOOKS.fragment[2], F_NORMAL);
  f = after(f, HOOKS.fragment[3], F_ENV);
  f = after(f, HOOKS.fragment[4], F_AO);
  return { vertexShader: v, fragmentShader: f };
}

function mixin(Base) {
  return class extends Base {
    constructor(params) {
      super(params);
      this.isSurfMaterial = true;
      this.surf = { cls: 'abs', tile: 3, nrm: 0, ra: 0, ao: 0, env: 1, micro: 'matte' };
      this._surfU = { surfTex: { value: null }, surfP: { value: new THREE.Vector4() }, surfE: { value: new THREE.Vector2(1, METAL_CAP) } };
      this._surfV = VERSION;
    }
    /** Sınıf ayarlarını uygular (tile mm) */
    setSurf(s) {
      Object.assign(this.surf, s);
      this._syncSurf();
      return this;
    }
    _syncSurf() {
      const s = this.surf;
      this._surfU.surfTex.value = microTex(s.micro);
      this._surfU.surfP.value.set((s.unit ?? UNIT_MM) / s.tile, s.nrm, s.ra, s.ao);
      this._surfU.surfE.value.set(s.env, METAL_CAP);
    }
    onBeforeRender() {
      if (this._surfV !== VERSION) {
        this._surfV = VERSION;
        this.needsUpdate = true;
      }
    }
    onBeforeCompile(shader) {
      this._syncSurf();
      Object.assign(shader.uniforms, this._surfU);
      const p = patchShader(shader.vertexShader, shader.fragmentShader, TIER);
      shader.vertexShader = p.vertexShader;
      shader.fragmentShader = p.fragmentShader;
    }
    customProgramCacheKey() {
      return `surf${TIER}`;
    }
    copy(src) {
      super.copy(src);
      if (src.surf) this.setSurf(src.surf);
      return this;
    }
  };
}
export const SurfStandardMaterial = mixin(THREE.MeshStandardMaterial);
export const SurfPhysicalMaterial = mixin(THREE.MeshPhysicalMaterial);

// ---------------------------------------------------------------- malzeme üretimi

/**
 * Kendi örneği olan yüzey malzemesi (çalışırken rengi/ışıması değişen ya da kendi dokusu olan parçalar için).
 * opts: rough, metal, clearcoat, transmission, opacity, ior, thickness, emissive, emissiveIntensity, map, side,
 *       tile (mm), nrm, ra, ao, env, micro
 */
export function surfOwn(cls, color, opts = {}) {
  const C = SURFACES[cls];
  if (!C) throw new Error(`bilinmeyen yüzey sınıfı: ${cls}`);
  const cc = opts.clearcoat ?? C.cc ?? 0;
  const tx = opts.transmission ?? C.tx ?? 0;
  const opacity = opts.opacity ?? C.opacity ?? 1;
  const P = { color: color ?? C.color, metalness: opts.metal ?? C.metal ?? 0, roughness: opts.rough ?? C.rough };
  if (opts.map) P.map = opts.map;
  if (opts.emissive != null) P.emissive = opts.emissive;
  if (opts.emissiveIntensity != null) P.emissiveIntensity = opts.emissiveIntensity;
  if (opts.side != null) P.side = opts.side;
  let m;
  if (cc || tx) m = new SurfPhysicalMaterial({ ...P, clearcoat: cc, clearcoatRoughness: opts.clearcoatRoughness ?? 0.12, transmission: tx, ior: opts.ior ?? C.ior ?? 1.5, thickness: opts.thickness ?? 0.2 });
  else m = new SurfStandardMaterial(P);
  if (opacity < 1) {
    m.transparent = true;
    m.opacity = opacity;
  }
  m.setSurf(surfParams(cls, opts));
  return m;
}

const CACHE = new Map();
/** Önbellekli, paylaşılan yüzey malzemesi (aynı sınıf + renk + seçenek → aynı nesne; birleştirme ve çizim çağrısı korunur) */
export function surf(cls, color, opts = {}) {
  const key = `${cls}|${color ?? ''}|${JSON.stringify(opts, (k, v) => (v && v.isTexture ? v.uuid : v))}`;
  let m = CACHE.get(key);
  if (!m) {
    m = surfOwn(cls, color, opts);
    m.userData.shared = true;
    CACHE.set(key, m);
  }
  return m;
}

/**
 * Sınıfı yazılmamış eski çağrılar için kural: renk + metallik + pürüz + cila/geçirgenlikten sınıf tahmini.
 * color: 0xRRGGBB (sRGB) ya da THREE.Color'ın kabul ettiği değer.
 */
export function classify({ color = 0x808080, metal = 0, rough = 0.6, clearcoat = 0, transmission = 0, opacity = 1 } = {}) {
  const c = new THREE.Color(color);
  const hsl = c.getHSL({ h: 0, s: 0, l: 0 });
  if (transmission > 0) return rough > 0.25 ? 'ledDiffused' : 'ledClear';
  if (opacity < 1) return 'glass';
  if (metal >= 0.5) {
    if (hsl.l < 0.2) return 'anodized';
    if (hsl.s > 0.25) {
      const deg = hsl.h * 360;
      if (deg < 28 || deg > 330) return 'copper';
      if (deg < 65) return hsl.l > 0.6 || rough < 0.27 ? 'gold' : 'brass';
    }
    if (rough <= 0.12) return 'chrome';
    if (rough >= 0.5) return 'aluBlast';
    return rough > 0.37 ? 'steel' : 'tin';
  }
  if (clearcoat > 0) return 'lacquer';
  if (rough >= 0.86) return hsl.l < 0.25 ? 'rubber' : 'ceramic';
  if (rough <= 0.32) return 'absGloss';
  if (hsl.l < 0.16) return rough < 0.6 ? 'pbt' : 'epoxy';
  return 'abs';
}

function fromParams(Mat, params) {
  const { surf: cls, ...P } = params;
  if (P.metalness != null) P.metalness = P.metalness >= 0.5 ? 1 : 0;
  const k = cls ?? classify({ color: P.color ?? 0xffffff, metal: P.metalness ?? 0, rough: P.roughness ?? 1, clearcoat: P.clearcoat ?? 0, transmission: P.transmission ?? 0, opacity: P.transparent ? (P.opacity ?? 1) : 1 });
  return new Mat(P).setSurf(surfParams(k));
}
/**
 * three biçimli parametrelerle kendi örneği olan yüzey malzemesi (eski `new MeshStandardMaterial({...})` yerine).
 * params.surf: sınıf (yoksa tahmin edilir). Ara metallik değerleri metal / metal değil olarak yuvarlanır.
 */
export const surfStd = (params = {}) => fromParams(SurfStandardMaterial, params);
export const surfPhys = (params = {}) => fromParams(SurfPhysicalMaterial, params);

/** Sınıfın mikro yüzey ayarları (setSurf'e verilecek biçimde) */
export function surfParams(cls, o = {}) {
  const C = SURFACES[cls];
  const P = { cls, micro: o.micro ?? C.micro, tile: o.tile ?? C.tile, nrm: o.nrm ?? C.nrm ?? 0, ra: o.ra ?? C.ra ?? 0, ao: o.ao ?? C.ao ?? 0, env: o.env ?? C.env ?? 1 };
  if (o.unit) P.unit = o.unit; // sahne biriminin milimetre karşılığı (tezgâh 5,08; robot 10; drone 1000)
  return P;
}

/** Testler için: önbellekleri boşalt */
export function _resetSurfaceCache() {
  for (const t of TEX.values()) t.dispose();
  TEX.clear();
  CACHE.clear();
  TIER = 2;
}
