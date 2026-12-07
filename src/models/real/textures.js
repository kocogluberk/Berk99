// Prosedürel yüzey dokuları (robot dünyası ve drone atölyesi için): karbon örgü, fırçalanmış metal, lastik,
// ahşap, parke, kumaş, vinil, beton, asfalt, çim, toprak, cephe, kiremit...
// Her doku saf JS ile piksel dizisi olarak üretilir (tuval gerekmez → testlenebilir), DataTexture olarak yüklenir.
// Renk haritası "çarpan" olarak üretilir (ortalama ≈ 0,9): aynı doku farklı renklerdeki malzemelerde kullanılır.
// Kalite kademesi: low → doku yok; balanced → renk dokusu; high → + pürüzlülük ve normal haritası.
import * as THREE from 'three';
import { surfOwn, classify } from './surface.js';

// ---------------------------------------------------------------- gürültü

/** Tohumlu sözde rastgele (mulberry32) */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(i, j, seed) {
  let h = (i * 374761393 + j * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t) => t * t * (3 - 2 * t);

/** Döşenebilir değer gürültüsü: u, v ∈ [0, 1), p: kafes periyodu (tam sayı) → [0, 1] */
export function vnoise(u, v, p, seed = 0) {
  const x = u * p;
  const y = v * p;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const fx = smooth(x - i);
  const fy = smooth(y - j);
  const m = (k) => ((k % p) + p) % p;
  const a = hash2(m(i), m(j), seed);
  const b = hash2(m(i + 1), m(j), seed);
  const c = hash2(m(i), m(j + 1), seed);
  const d = hash2(m(i + 1), m(j + 1), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Döşenebilir fBm: oktav başına periyot ikiye katlanır */
export function fbm(u, v, p = 4, oct = 4, seed = 0) {
  let s = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < oct; o++) {
    s += amp * vnoise(u, v, p << o, seed + o * 17);
    norm += amp;
    amp *= 0.5;
  }
  return s / norm;
}

// ---------------------------------------------------------------- doku üreticileri

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * Üretici: N×N için { h: yükseklik 0–1, c: renk çarpanı [r,g,b] (ya da null → beyaz), r: pürüzlülük çarpanı 0–1 }
 * Hepsi kenarlarda döşenebilir.
 */
const GEN = {
  // 2×2 dimi (twill) örgü: çapraz basamaklı demetler, demet içinde lif çizgileri
  carbon(N) {
    return field(N, (u, v) => {
      const k = 8;
      const x = u * k;
      const y = v * k;
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      const warp = ((cx + cy) & 3) < 2; // twill: her satırda bir kayar
      const f = warp ? x - cx : y - cy;
      const across = warp ? y - cy : x - cx;
      const bump = Math.sin(Math.PI * clamp01(across)) ** 0.6;
      const fiber = 0.5 + 0.5 * Math.sin(f * Math.PI * 18 + (warp ? cy : cx) * 1.7);
      const h = 0.25 + 0.6 * bump + 0.08 * fiber;
      const shade = warp ? 0.95 : 0.62;
      const g = shade * (0.78 + 0.22 * bump) * (0.92 + 0.08 * fiber);
      return { h, c: [g, g, g * 1.04], r: 0.55 + 0.35 * (1 - bump) };
    });
  },
  // fırçalanmış metal: u yönünde uzanan ince çizgiler
  brushed(N) {
    return field(N, (u, v) => {
      const s = 0.6 * vnoise(u * 0.02 + v, v, 256, 3) + 0.4 * vnoise(u, v, 64, 5);
      const streak = 0.5 + 0.5 * (vnoise(u, v * 1, 2, 9) * 0.3 + s * 0.7);
      return { h: streak * 0.4, c: [0.86 + 0.12 * streak, 0.86 + 0.12 * streak, 0.88 + 0.12 * streak], r: 0.6 + 0.4 * streak };
    });
  },
  // eloksal: çok ince taneli, hafif bulut
  anodized(N) {
    return field(N, (u, v) => {
      const n = fbm(u, v, 8, 3, 11);
      const g = 0.86 + 0.1 * n;
      return { h: n * 0.15, c: [g, g, g], r: 0.75 + 0.25 * fbm(u, v, 64, 2, 2) };
    });
  },
  // lastik sırt deseni: v yönünde ok (V) şeklinde oluklar
  tread(N) {
    return field(N, (u, v) => {
      const lugs = 12;
      const x = (v * lugs + Math.abs(u - 0.5) * 1.6) % 1;
      const groove = x < 0.28 ? smooth(clamp01(x / 0.08)) * smooth(clamp01((0.28 - x) / 0.08)) : 0;
      const side = Math.abs(u - 0.5) > 0.44 ? 0.5 : 1; // yan kenar
      const grit = fbm(u, v, 32, 2, 4);
      const h = (1 - groove) * side * 0.9 + grit * 0.1;
      const g = 0.9 - groove * 0.35 + grit * 0.08;
      return { h, c: [g, g, g], r: 0.85 + 0.15 * grit };
    });
  },
  // ahşap: sık, hafif dalgalı damar çizgileri (u boyunca) + ince lif + gözenek
  wood(N) {
    return field(N, (u, v) => {
      const d = fbm(u, v, 2, 4, 21) * 3 + 0.08 * Math.sin(u * Math.PI * 2 * 3 + fbm(u, v, 4, 2, 22) * 4);
      const ring = (v * 22 + d) % 1;
      const late = smooth(clamp01((ring - 0.62) / 0.25)) * (1 - smooth(clamp01((ring - 0.9) / 0.1)));
      const fiber = vnoise(u, v, 8, 23) * 0.5 + vnoise(u * 1, v, 256, 24) * 0.5;
      const pore = vnoise(u, v, 128, 7) > 0.82 ? 1 : 0;
      const g = 0.9 - 0.2 * late - 0.08 * fiber - pore * 0.06;
      return { h: 0.6 - late * 0.3 + fiber * 0.15 - pore * 0.2, c: [g * 1.02, g, g * 0.95], r: 0.75 + 0.2 * late + 0.05 * fiber };
    });
  },
  // parke: kaydırmalı tahtalar + damar + derzler
  parquet(N) {
    return field(N, (u, v) => {
      const rows = 6;
      const ry = Math.floor(v * rows);
      const off = (ry * 0.37) % 1;
      const xx = (u * 2 + off) % 1;
      const plank = Math.floor((u * 2 + off) % 2) + ry * 3;
      const fy = v * rows - ry;
      const seam = Math.min(fy, 1 - fy) < 0.03 || Math.min(xx, 1 - xx) < 0.006 ? 1 : 0;
      const d = fbm(u, v, 4, 3, 31 + plank) * 2.5;
      const ring = (fy * 3 + d + plank * 0.31) % 1;
      const band = Math.abs(ring - 0.5) * 2;
      const tone = 0.78 + 0.18 * hash2(plank, ry, 5);
      const g = (tone - 0.12 * band ** 4) * (seam ? 0.55 : 1);
      return { h: seam ? 0 : 0.7 + 0.1 * band, c: [g * 1.03, g, g * 0.93], r: seam ? 1 : 0.55 + 0.25 * band };
    });
  },
  // boyalı MDF / mat plastik: ince benek
  mdf(N) {
    return field(N, (u, v) => {
      const n = 0.6 * vnoise(u, v, 128, 3) + 0.4 * fbm(u, v, 8, 2, 9);
      const g = 0.86 + 0.1 * n;
      return { h: n * 0.2, c: [g, g, g], r: 0.8 + 0.2 * n };
    });
  },
  // kumaş: ince bezayağı örgü
  fabric(N) {
    return field(N, (u, v) => {
      const k = 48;
      const a = Math.sin(u * k * Math.PI * 2);
      const b = Math.sin(v * k * Math.PI * 2);
      const w = 0.5 + 0.25 * (a * Math.sign(b) + b * Math.sign(a));
      const slub = fbm(u, v, 8, 3, 13);
      const g = 0.8 + 0.12 * w + 0.08 * slub;
      return { h: w * 0.8 + slub * 0.2, c: [g, g, g], r: 0.9 + 0.1 * w };
    });
  },
  // vinil baskı zemini: geniş hafif dalga + ince pürüz
  vinyl(N) {
    return field(N, (u, v) => {
      const n = fbm(u, v, 4, 4, 41);
      const fine = vnoise(u, v, 128, 6);
      const g = 0.93 + 0.07 * n;
      return { h: fine * 0.3 + n * 0.2, c: [g, g, g], r: 0.7 + 0.3 * (0.5 * n + 0.5 * fine) };
    });
  },
  concrete(N) {
    return field(N, (u, v) => {
      const n = fbm(u, v, 4, 5, 51);
      const pit = vnoise(u, v, 96, 52) > 0.86 ? 1 : 0;
      const g = 0.78 + 0.2 * n - pit * 0.18;
      return { h: n * 0.6 - pit * 0.4 + 0.4, c: [g, g * 0.99, g * 0.97], r: 0.85 + 0.15 * n };
    });
  },
  asphalt(N) {
    return field(N, (u, v) => {
      const agg = vnoise(u, v, 128, 61);
      const n = fbm(u, v, 4, 3, 62);
      const stone = agg > 0.72 ? (agg - 0.72) * 3 : 0;
      const g = 0.5 + 0.25 * n + stone * 0.5;
      return { h: agg * 0.7 + n * 0.3, c: [g, g, g * 1.02], r: 0.85 + 0.15 * (1 - stone) };
    });
  },
  // çim: ince bıçak benzeri çizgiler + küçük tonda değişim (büyük lekeler zeminde köşe rengiyle verilir; doku tekrarı görünmesin)
  grass(N) {
    return field(N, (u, v) => {
      const blade = vnoise(u, v, 96, 72) * 0.55 + vnoise(u, v * 0.25 + u * 0.5, 192, 73) * 0.45;
      const tuft = vnoise(u, v, 24, 74);
      const g = 0.72 + 0.28 * blade + 0.06 * (tuft - 0.5);
      return { h: blade * 0.8 + tuft * 0.2, c: [g * (0.95 + 0.1 * tuft), g, g * 0.85], r: 0.85 + 0.15 * blade };
    });
  },
  dirt(N) {
    return field(N, (u, v) => {
      const n = fbm(u, v, 4, 5, 81);
      const peb = vnoise(u, v, 64, 82);
      const p = peb > 0.8 ? (peb - 0.8) * 5 : 0;
      const g = 0.72 + 0.25 * n + p * 0.2;
      return { h: n * 0.6 + p * 0.4, c: [g * 1.02, g, g * 0.92], r: 0.9 + 0.1 * n };
    });
  },
  // cephe: sıva + pencere ızgarası (4×4 döşeme = 4 kat × 4 pencere)
  facade(N) {
    return field(N, (u, v) => {
      const n = fbm(u, v, 8, 3, 91);
      const fx = (u * 4) % 1;
      const fy = (v * 4) % 1;
      const win = fx > 0.25 && fx < 0.75 && fy > 0.3 && fy < 0.8;
      const frame = !win && fx > 0.21 && fx < 0.79 && fy > 0.26 && fy < 0.84;
      const lit = hash2(Math.floor(u * 4), Math.floor(v * 4), 9) > 0.7;
      if (win) {
        const refl = 0.18 + 0.25 * (1 - fy) + (lit ? 0.35 : 0);
        return { h: 0, c: [refl * 0.8, refl * 0.95, refl * 1.15], r: 0.1 };
      }
      const g = frame ? 0.95 : 0.84 + 0.12 * n;
      return { h: frame ? 0.9 : 0.6 + 0.1 * n, c: [g, g, g], r: frame ? 0.5 : 0.9 };
    });
  },
  // kiremit: sıralı yarım daire kiremitler
  tiles(N) {
    return field(N, (u, v) => {
      const rows = 8;
      const ry = Math.floor(v * rows);
      const fy = v * rows - ry;
      const fx = (u * 8 + (ry & 1) * 0.5) % 1;
      const arc = Math.sin(Math.PI * fx) ** 0.5;
      const h = arc * (0.4 + 0.6 * fy);
      const tone = 0.8 + 0.2 * hash2(Math.floor(u * 8 + (ry & 1) * 0.5), ry, 3);
      const g = tone * (0.55 + 0.45 * fy) * (0.75 + 0.25 * arc);
      return { h, c: [g, g * 0.95, g * 0.9], r: 0.7 + 0.2 * (1 - arc) };
    });
  },
  // motor çanı soğutma delikleri (u = çevre, v = yükseklik)
  bell(N) {
    return field(N, (u, v) => {
      const k = 6;
      const fx = (u * k) % 1;
      const slot = fx > 0.2 && fx < 0.75 && v > 0.15 && v < 0.55;
      const s = 0.5 + 0.5 * vnoise(u * 1, v, 256, 3);
      if (slot) return { h: 0, c: [0.15, 0.15, 0.16], r: 1 };
      return { h: 0.8, c: [0.9 + 0.1 * s, 0.9 + 0.1 * s, 0.92 + 0.08 * s], r: 0.55 + 0.45 * s };
    });
  },
  // baskı devre: lehim maskesi altında yollar (yatay/dikey + 45°), pedler ve vialar; renk tint ile (yeşil/mavi/siyah)
  pcb(N) {
    return field(N, (u, v) => {
      const k = 16;
      const cx = Math.floor(u * k);
      const cy = Math.floor(v * k);
      const fx = u * k - cx;
      const fy = v * k - cy;
      const hv = hash2(cx, cy, 17);
      let tr = 0;
      if (hv < 0.35 && Math.abs(fy - 0.5) < 0.07) tr = 1; // yatay yol
      else if (hv > 0.65 && Math.abs(fx - 0.5) < 0.07) tr = 1; // dikey yol
      else if (hv > 0.45 && hv < 0.55 && Math.abs(fx - fy) < 0.09) tr = 1; // 45° yol
      const via = hash2(cx, cy, 29) > 0.86 && Math.hypot(fx - 0.5, fy - 0.5) < 0.16;
      const hole = via && Math.hypot(fx - 0.5, fy - 0.5) < 0.07;
      const n = vnoise(u, v, 128, 31);
      if (hole) return { h: 0, c: [0.12, 0.12, 0.12], r: 1 };
      if (via) return { h: 0.9, c: [1.35, 1.2, 0.85], r: 0.35 }; // kalaylı halka
      const g = (tr ? 1.12 : 0.92) + 0.06 * n;
      return { h: tr ? 0.75 : 0.5 + 0.05 * n, c: [g, g, g], r: tr ? 0.32 : 0.42 + 0.1 * n };
    });
  },
  // kauçuk: çok ince gözenek, mat
  rubber(N) {
    return field(N, (u, v) => {
      const p = vnoise(u, v, 192, 101);
      const n = fbm(u, v, 16, 2, 102);
      const g = 0.9 + 0.08 * n;
      return { h: p * 0.6 + n * 0.2, c: [g, g, g], r: 0.85 + 0.15 * p };
    });
  },
  // kumlanmış plastik: ince tane, hafif parlak
  plastic(N) {
    return field(N, (u, v) => {
      const p = vnoise(u, v, 160, 111);
      const n = fbm(u, v, 8, 2, 112);
      const g = 0.95 + 0.05 * n;
      return { h: p * 0.5, c: [g, g, g], r: 0.75 + 0.25 * p };
    });
  },
  // cam: düz; pürüzde leke / parmak izi
  glass(N) {
    return field(N, (u, v) => {
      const sm = smudge(u, v, 121);
      return { h: 0.5, c: [1, 1, 1], r: 0.4 + 0.6 * sm };
    });
  },
  // ağaç kabuğu: v boyunca (gövde yönü) uzanan derin oluklar
  bark(N) {
    return field(N, (u, v) => {
      const d = fbm(u, v, 4, 3, 131) * 0.6;
      const ridge = Math.abs(Math.sin((u * 12 + d) * Math.PI));
      const crack = vnoise(u * 1, v, 64, 132) > 0.78 ? 1 : 0;
      const n = fbm(u, v, 16, 3, 133);
      const h = ridge ** 0.5 * (1 - crack * 0.6) * 0.8 + n * 0.2;
      const g = 0.62 + 0.38 * h;
      return { h, c: [g * 1.03, g, g * 0.92], r: 0.9 + 0.1 * n };
    });
  },
};

/** Leke / parmak izi alanı 0–1 (1: temiz). Döşenebilir. */
function smudge(u, v, seed) {
  const blob = fbm(u, v, 3, 3, seed);
  const ring = Math.abs(Math.sin(Math.hypot(((u * 3) % 1) - 0.5, ((v * 3) % 1) - 0.5) * 90));
  const print = clamp01((blob - 0.55) * 6) * (0.6 + 0.4 * ring);
  return clamp01(1 - print * 0.8 - clamp01((fbm(u, v, 8, 2, seed + 1) - 0.62) * 4) * 0.3);
}

/**
 * Yıpranma katmanı: pürüzlülük çarpanı (ve tozda hafif renk açılması).
 * scratch: metal üstünde ince, rastgele yönlü çizikler; smudge: leke/parmak izi; dust: dağınık toz.
 */
export function wearField(type, N, seed = 7) {
  const r = new Float32Array(N * N);
  const c = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      let k = 1;
      let lift = 0;
      if (type === 'scratch') {
        // 3 yönde ince çizgi alanı; yalnız gürültünün yüksek olduğu yerlerde görünür
        let s = 0;
        for (let j = 0; j < 3; j++) {
          const a = hash2(j, seed, 3) * Math.PI;
          const t = (u * Math.cos(a) + v * Math.sin(a)) * (40 + j * 23);
          const line = 1 - Math.min(1, Math.abs((t % 1) - 0.5) * 18);
          s = Math.max(s, line * (vnoise(u, v, 8, seed + j) > 0.66 ? 1 : 0));
        }
        k = 1 + 0.45 * s;
      } else if (type === 'smudge') {
        k = 0.75 + 0.5 * (1 - smudge(u, v, seed));
      } else if (type === 'dust') {
        const d = clamp01((fbm(u, v, 4, 3, seed) - 0.5) * 3);
        k = 1 + 0.25 * d;
        lift = 0.06 * d;
      }
      r[y * N + x] = k;
      c[y * N + x] = lift;
    }
  }
  return { r, c };
}

/** Doku türü → yıpranma tipi */
export const WEAR = { brushed: 'scratch', anodized: 'scratch', bell: 'scratch', carbon: 'smudge', plastic: 'smudge', pcb: 'smudge', vinyl: 'dust', parquet: 'dust', wood: 'dust', mdf: 'dust', concrete: 'dust' };

export const TEXTURE_KINDS = Object.keys(GEN);

function field(N, fn) {
  const h = new Float32Array(N * N);
  const c = new Float32Array(N * N * 3);
  const r = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const o = fn(x / N, y / N);
      h[i] = o.h;
      r[i] = o.r ?? 1;
      const cc = o.c || [1, 1, 1];
      c[i * 3] = cc[0];
      c[i * 3 + 1] = cc[1];
      c[i * 3 + 2] = cc[2];
    }
  }
  return { N, h, c, r };
}

/** Saf üretim: { N, h, c, r } (testler ve doku yapımı) */
export function generate(kind, N = 256) {
  const g = GEN[kind];
  if (!g) throw new Error(`bilinmeyen doku: ${kind}`);
  return g(N);
}

/** Yükseklik alanından döşenebilir normal haritası (RGBA, tangent uzayı, +Z dışarı) */
export function heightToNormal(h, N, strength = 2) {
  const out = new Uint8Array(N * N * 4);
  const at = (x, y) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      // v ekseni (y) doku koordinatında yukarı: DataTexture'ın ilk satırı v=0
      let nx = -dx;
      let ny = -dy;
      let nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (y * N + x) * 4;
      out[i] = Math.round((nx * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
}

const srgbToLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** Renk çarpanı (doğrusal) → sRGB baytları. tint: 0xRRGGBB (sRGB) ile çarpılır. */
export function packColor(c, N, tint = 0xffffff) {
  const T = [(tint >> 16) & 255, (tint >> 8) & 255, tint & 255].map((v) => srgbToLin(v / 255));
  const out = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    for (let k = 0; k < 3; k++) {
      const lin = clamp01(c[i * 3 + k] * T[k]);
      const s = lin <= 0.0031308 ? lin * 12.92 : 1.055 * lin ** (1 / 2.4) - 0.055;
      out[i * 4 + k] = Math.round(s * 255);
    }
    out[i * 4 + 3] = 255;
  }
  return out;
}

export function packRough(r, N) {
  const out = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const v = Math.round(clamp01(r[i]) * 255);
    out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = v;
    out[i * 4 + 3] = 255;
  }
  return out;
}

const mean = (a) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return s / a.length;
};

// ---------------------------------------------------------------- kalite kademesi

let TIER = 'high';
export const TIERS = ['low', 'balanced', 'high'];
/** Dünya pencereleri açılırken çağrılır; sonraki wmat() çağrıları bu kademeye göre harita takar. */
export function setWorldTier(t) {
  TIER = TIERS.includes(t) ? t : 'high';
}
export const worldTier = () => TIER;

/** Kademe → takılacak haritalar */
export function mapsForTier(t) {
  if (t === 'low') return { color: false, rough: false, normal: false };
  if (t === 'balanced') return { color: true, rough: false, normal: false };
  return { color: true, rough: true, normal: true };
}

// ---------------------------------------------------------------- GPU dokuları

const SIZE = { carbon: 256, brushed: 256, anodized: 128, tread: 256, wood: 256, parquet: 256, mdf: 128, fabric: 256, vinyl: 256, concrete: 256, asphalt: 256, grass: 256, dirt: 256, facade: 256, tiles: 256, bell: 256, pcb: 256, rubber: 128, plastic: 128, glass: 128, bark: 256 };
const NSTR = { brushed: 1.2, anodized: 1.2, wood: 0.5, vinyl: 1.2, mdf: 2, parquet: 2.5, pcb: 1.6, plastic: 0.8, rubber: 1.5, glass: 0 };

/** Kademeye göre doku kenarı: Yüksek kipte iki kat (en çok 512) — yakın çekimde keskin örgü, lif, yol */
export const texSize = (kind, tier = TIER) => {
  const n = SIZE[kind] || 256;
  return tier === 'high' ? Math.min(512, n * 2) : n;
};

/** Yıpranma katmanını üretim alanına uygular (yerinde): pürüz çarpanı + tozda renk açılması */
export function applyWear(f, type) {
  if (!type) return f;
  const w = wearField(type, f.N);
  for (let i = 0; i < f.N * f.N; i++) {
    f.r[i] = Math.min(1, f.r[i] * w.r[i]);
    if (w.c[i]) for (let k = 0; k < 3; k++) f.c[i * 3 + k] += w.c[i];
  }
  return f;
}
const TEX = new Map();

const ANISO = { high: 8, balanced: 2, low: 1 };
function dataTex(bytes, N, srgb) {
  const t = new THREE.DataTexture(bytes, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = ANISO[TIER] || 1; // eğik bakışta netlik; yazılım/zayıf GPU'da pahalı
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Bir doku türünün GPU dokuları (önbellekli): { map, roughnessMap, normalMap, meanR } */
export function textureSet(kind) {
  const key = `${kind}|${TIER}`;
  if (TEX.has(key)) return TEX.get(key);
  const N = texSize(kind);
  const f = generate(kind, N);
  if (TIER === 'high') applyWear(f, WEAR[kind]);
  const set = {
    map: dataTex(packColor(f.c, N), N, true),
    roughnessMap: dataTex(packRough(f.r, N), N, false),
    normalMap: dataTex(heightToNormal(f.h, N, NSTR[kind] ?? 3), N, false),
    meanR: Math.max(0.3, mean(f.r)),
  };
  TEX.set(key, set);
  return set;
}

const PAT = new Map();
/** Tuvale desen olarak çizilecek renkli doku (tarayıcıda): tint ile boyanmış N×N tuval */
export function patternCanvas(kind, tint = 0xffffff, N = SIZE[kind] || 256) {
  const key = `${kind}|${tint}|${N}`;
  if (PAT.has(key)) return PAT.get(key);
  const f = generate(kind, N);
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(N, N);
  img.data.set(packColor(f.c, N, tint));
  ctx.putImageData(img, 0, 0);
  PAT.set(key, c);
  return c;
}

/** Bir doku türünün belirli tekrarla kopyası (yalnız pürüz + normal; zemin tuvali gibi kendi map'i olan yüzeyler için) */
export function detailMaps(kind, ru = 1, rv = 1) {
  const use = mapsForTier(TIER);
  const set = textureSet(kind);
  const rep = (t) => {
    const c = t.clone();
    c.repeat.set(ru, rv);
    c.needsUpdate = true;
    return c;
  };
  return {
    roughnessMap: use.rough ? rep(set.roughnessMap) : null,
    normalMap: use.normal ? rep(set.normalMap) : null,
    meanR: set.meanR,
  };
}

const MATS = new Map();

/**
 * Kademeye duyarlı, önbellekli malzeme.
 * kind: doku türü (ya da null → düz malzeme); color; opts: { rough, metal, repeat: [u, v] | n, normal: ölçek,
 *   clearcoat, opacity, emissive, emissiveIntensity, side, physical, transmission, envIntensity }
 */
let WORLD_UNIT = 10;
/** Sahne biriminin milimetre karşılığı (robot atölyesi 10 = cm, drone 1000 = m): düz yüzeylerin mikro dokusu buna göre döşenir */
export function setWorldUnit(mm) {
  WORLD_UNIT = mm > 0 ? mm : 10;
}
export const worldUnit = () => WORLD_UNIT;

/** Dokusuz (düz renkli) yüzey: tezgâhtaki yüzey sınıflarından biri (mikro doku, yansımasız metallik sınırı, sınıf parlaklığı) */
function flatSurf(color, opts) {
  const { rough = 0.6, metal = 0, clearcoat = 0, opacity = 1, emissive, emissiveIntensity, side, transmission = 0, envIntensity, surf: cls } = opts;
  const hi = TIER === 'high';
  // hafif saydam renkli plastik (pervane, kılıf) cam sayılmaz: kendi rengini korur
  const k = cls ?? classify({ color, metal, rough, clearcoat, transmission, opacity: opacity >= 0.6 ? 1 : opacity });
  const o = { rough, metal: metal >= 0.5 ? 1 : 0, clearcoat: hi ? clearcoat : 0, transmission: hi ? transmission : 0, unit: opts.unit ?? WORLD_UNIT, env: opts.env ?? 1 }; // sınıf parlaklık kazancı tezgâh stüdyosuna göre ayarlı: burada 1
  o.opacity = opacity < 1 ? opacity : transmission && !hi ? 0.45 : 1;
  if (!hi && clearcoat) o.rough = Math.max(0.12, rough * 0.6);
  if (emissive != null) o.emissive = emissive;
  if (emissiveIntensity != null) o.emissiveIntensity = emissiveIntensity;
  if (side) o.side = side;
  const m = surfOwn(k, color, o);
  if (m.transparent) m.depthWrite = m.opacity > 0.6;
  if (envIntensity != null) m.envMapIntensity = envIntensity;
  return m;
}

export function wmat(kind, color, opts = {}) {
  const key = JSON.stringify([TIER, kind, color, opts, kind ? 0 : WORLD_UNIT]);
  if (MATS.has(key)) return MATS.get(key);
  if (!kind) {
    const m = flatSurf(color, opts);
    m.userData.shared = true;
    MATS.set(key, m);
    return m;
  }
  const { rough = 0.6, metal = 0, repeat = 1, normal = 1, rotate = 0, clearcoat = 0, opacity = 1, emissive, emissiveIntensity, side, transmission = 0, envIntensity } = opts;
  const use = mapsForTier(TIER);
  const P = { color, metalness: metal, roughness: rough };
  if (emissive != null) P.emissive = emissive;
  if (emissiveIntensity != null) P.emissiveIntensity = emissiveIntensity;
  if (side) P.side = side;
  // fırçalanmış metal Yüksek kipte yönlü (anizotropik) parlama alır
  const aniso = TIER === 'high' && kind === 'brushed' && metal > 0.5;
  const physical = TIER === 'high' && (clearcoat || transmission || aniso);
  const m = physical ? new THREE.MeshPhysicalMaterial({ ...P, clearcoat, clearcoatRoughness: 0.12, transmission, thickness: 0.5, ior: 1.5 }) : new THREE.MeshStandardMaterial(P);
  if (aniso) {
    m.anisotropy = 0.65;
    m.anisotropyRotation = rotate;
  }
  if (physical && clearcoat) {
    // cila üstünde leke / parmak izi
    m.clearcoatRoughness = 0.1;
    m.clearcoatRoughnessMap = textureSet('glass').roughnessMap;
  }
  if (!physical && clearcoat) m.roughness = Math.max(0.12, rough * 0.6); // cilanın yerine daha parlak yüzey
  if (opacity < 1 || (transmission && !physical)) {
    m.transparent = true;
    m.opacity = opacity < 1 ? opacity : 0.45;
    m.depthWrite = opacity > 0.6;
  }
  if (envIntensity != null) m.envMapIntensity = envIntensity;
  if (kind) {
    const set = textureSet(kind);
    const [ru, rv] = Array.isArray(repeat) ? repeat : [repeat, repeat];
    const rep = (t) => {
      if (ru === 1 && rv === 1 && !rotate) return t;
      const c = t.clone();
      c.repeat.set(ru, rv);
      if (rotate) c.rotation = rotate;
      c.needsUpdate = true;
      return c;
    };
    if (use.color) m.map = rep(set.map);
    if (use.rough) {
      m.roughnessMap = rep(set.roughnessMap);
      m.roughness = Math.min(1, rough / set.meanR);
    }
    if (use.normal) {
      m.normalMap = rep(set.normalMap);
      m.normalScale = new THREE.Vector2(normal, normal);
    }
  }
  m.userData.shared = true;
  MATS.set(key, m);
  return m;
}

/**
 * Kutu izdüşümlü UV: her köşe normalinin baskın eksenine göre (cm cinsinden) dünya ölçekli UV alır.
 * Böylece aynı doku büyük ve küçük kutularda aynı yoğunlukta görünür. tile: bir doku tekrarının boyu.
 */
export function boxUV(geo, tile = 20, { offset = [0, 0, 0] } = {}) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  if (!pos || !nor) return geo;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + offset[0];
    const y = pos.getY(i) + offset[1];
    const z = pos.getZ(i) + offset[2];
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u;
    let v;
    if (ay >= ax && ay >= az) [u, v] = [x, z];
    else if (ax >= az) [u, v] = [z, y];
    else [u, v] = [x, y];
    uv[i * 2] = u / tile;
    uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** Testler için: önbellekleri boşalt */
export function _resetTextureCache() {
  for (const s of TEX.values()) for (const t of [s.map, s.roughnessMap, s.normalMap]) t.dispose();
  TEX.clear();
  MATS.clear();
}
