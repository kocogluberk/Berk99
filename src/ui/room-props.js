// Tesisat önizlemesinin gerçekçi 3B yapı taşları: dokular (parke, seramik, sıva), duvar/kapı/pencere,
// armatür modelleri (fixtures.js türleri), priz modelleri (sockets.js), anahtar, pano, buat ve mobilya takımları.
// Birimler metre. Duvara takılan parçalar +z yönüne bakar (duvar yüzeyi z = 0); tavana takılanlar −y yönüne.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FACE_RY, footprint, kitchenRun, resolveLayout, windowFor } from './room-layout.js';

// ---------------------------------------------------------------- yardımcılar

function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Renk sıcaklığı (K) → doğrusal RGB (Tanner Helland yaklaşımı) */
export function cctColor(K) {
  const t = Math.min(400, Math.max(10, K / 100));
  let r;
  let g;
  let b;
  if (t <= 66) {
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
    b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  } else {
    r = 329.7 * (t - 60) ** -0.1332;
    g = 288.12 * (t - 60) ** -0.0755;
    b = 255;
  }
  const c = (x) => Math.min(255, Math.max(0, x)) / 255;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}

const MATS = new Map();
/** Paylaşılan PBR malzeme (temizlikte atılmaz) */
export function mat(color, rough = 0.6, metal = 0, extra = {}) {
  const key = `${color}|${rough}|${metal}|${JSON.stringify(extra, (k, v) => (v && v.isTexture ? v.uuid : v))}`;
  let m = MATS.get(key);
  if (!m) {
    const Cls = extra.clearcoat || extra.transmission || extra.sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    m = new Cls({ color, roughness: rough, metalness: metal, ...extra });
    m.userData.keep = true;
    MATS.set(key, m);
  }
  return m;
}

/** Yanınca parlayan yüzey (her armatüre ayrı: açık/kapalı ve parlaklık ayarlanır) */
export function emitMat(color, base = 0xf4f4f2) {
  return new THREE.MeshStandardMaterial({ color: base, emissive: color, emissiveIntensity: 1, roughness: 0.4 });
}

const rbox = (w, h, d, r, m) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2) - 1e-4), m);
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (r0, r1, h, m, seg = 24, open = false) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), m);
const at = (o, x, y, z) => {
  o.position.set(x, y, z);
  return o;
};
const shadowy = (g) => {
  g.traverse((o) => {
    if (o.isMesh && !o.userData.noShadow) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
};

// ---------------------------------------------------------------- dokular

const TEX = new Map();
function canvasTex(key, w, h, draw, { repeat = true, srgb = true } = {}) {
  if (TEX.has(key)) return TEX.get(key);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.userData.keep = true;
  TEX.set(key, t);
  return t;
}

/** Meşe parke: 2 m × 2 m'lik karo, 8 sıra tahta, damar ve derz */
export function parquetTex(tone = 'oak') {
  const base = { oak: [33, 38, 52], walnut: [24, 34, 33], light: [36, 30, 66], grey: [30, 6, 58], ebony: [20, 22, 20], white: [38, 18, 84] }[tone] || [33, 38, 52];
  return canvasTex(`parquet-${tone}`, 1024, 1024, (ctx, w, h) => {
    const r = rng(7);
    const rows = 8;
    const rh = h / rows;
    for (let j = 0; j < rows; j++) {
      let x = -r() * 300;
      while (x < w) {
        const len = 260 + r() * 420;
        const l = base[2] + (r() - 0.5) * 12;
        ctx.fillStyle = `hsl(${base[0] + (r() - 0.5) * 4}, ${base[1] + (r() - 0.5) * 8}%, ${l}%)`;
        ctx.fillRect(x, j * rh, len, rh);
        // damarlar
        for (let k = 0; k < 26; k++) {
          ctx.strokeStyle = `rgba(${r() < 0.5 ? '70,40,15' : '255,235,200'},${0.05 + r() * 0.08})`;
          ctx.lineWidth = 0.6 + r() * 1.6;
          ctx.beginPath();
          const y0 = j * rh + r() * rh;
          ctx.moveTo(x, y0);
          for (let s = 0; s <= 8; s++) ctx.lineTo(x + (s / 8) * len, y0 + Math.sin(s * 0.9 + r() * 2) * (2 + r() * 4));
          ctx.stroke();
        }
        if (r() < 0.35) {
          ctx.fillStyle = 'rgba(60,35,15,0.18)';
          ctx.beginPath();
          ctx.ellipse(x + r() * len, j * rh + rh / 2, 6 + r() * 8, 3 + r() * 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(40,22,8,0.55)';
        ctx.fillRect(x, j * rh, 2, rh);
        x += len;
      }
      ctx.fillStyle = 'rgba(40,22,8,0.5)';
      ctx.fillRect(0, j * rh, w, 2);
    }
  });
}

/** Seramik / porselen karo (size: tek karo kenarı, karo dokusu 4×4 karo) */
export function tileTex(tone = 'light') {
  const c = { light: [210, 208, 202], dark: [96, 98, 104], white: [236, 236, 234], wall: [226, 231, 233], marble: [240, 238, 234], terracotta: [176, 98, 66], blue: [120, 160, 190] }[tone] || [210, 208, 202];
  return canvasTex(`tile-${tone}`, 1024, 1024, (ctx, w, h) => {
    const r = rng(11);
    const n = 4;
    const s = w / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const v = (r() - 0.5) * 10;
        ctx.fillStyle = `rgb(${c[0] + v},${c[1] + v},${c[2] + v})`;
        ctx.fillRect(i * s, j * s, s, s);
        // mermer damarı
        for (let k = 0; k < 5; k++) {
          ctx.strokeStyle = `rgba(${tone === 'dark' ? '255,255,255' : '90,90,95'},${0.04 + r() * 0.06})`;
          ctx.lineWidth = 1 + r() * 3;
          ctx.beginPath();
          let x = i * s + r() * s;
          let y = j * s;
          ctx.moveTo(x, y);
          for (let q = 0; q < 10; q++) {
            x += (r() - 0.5) * 40;
            y += s / 10;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
    ctx.fillStyle = tone === 'dark' ? 'rgba(40,40,44,1)' : 'rgba(170,168,160,1)';
    for (let i = 0; i <= n; i++) {
      ctx.fillRect(i * s - 2, 0, 4, h);
      ctx.fillRect(0, i * s - 2, w, 4);
    }
  });
}

/** Epoksi / beton zemin */
export function concreteTex() {
  return canvasTex('concrete', 512, 512, (ctx, w, h) => {
    const r = rng(5);
    ctx.fillStyle = '#8d9096';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = Math.round(110 + r() * 50);
      ctx.fillStyle = `rgba(${v},${v},${v + 4},${0.08 + r() * 0.1})`;
      const s = 1 + r() * 5;
      ctx.fillRect(r() * w, r() * h, s, s);
    }
  });
}

/** Sıva / boya pürüzü (kabartma haritası) */
export function plasterBump() {
  return canvasTex(
    'plaster',
    256,
    256,
    (ctx, w, h) => {
      const r = rng(3);
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        const v = Math.round(100 + r() * 60);
        ctx.fillStyle = `rgba(${v},${v},${v},0.25)`;
        ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
    },
    { srgb: false },
  );
}

/** Halı / kilim */
export function rugTex(tone = 'grey') {
  const p = { grey: ['#8e8f94', '#6f7176', '#b7b3aa'], red: ['#8a3b32', '#5e2a25', '#d8c2a0'], blue: ['#3f5a7a', '#2b3d55', '#d9d2c3'] }[tone] || ['#8e8f94', '#6f7176', '#b7b3aa'];
  return canvasTex(`rug-${tone}`, 512, 512, (ctx, w, h) => {
    const r = rng(9);
    ctx.fillStyle = p[0];
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = p[2];
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.lineWidth = 3;
    ctx.strokeRect(52, 52, w - 104, h - 104);
    ctx.fillStyle = p[1];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        ctx.save();
        ctx.translate(90 + i * 66, 90 + j * 66);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-14, -14, 28, 28);
        ctx.restore();
      }
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `rgba(255,255,255,${r() * 0.05})`;
      ctx.fillRect(r() * w, r() * h, 1, 2);
    }
  });
}

/** Pencere dışı: akşam göğü ve şehir silueti */
export function skyTex() {
  return canvasTex(
    'sky-evening',
    512,
    256,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0d1838');
      g.addColorStop(0.55, '#33457a');
      g.addColorStop(0.8, '#c9826b');
      g.addColorStop(1, '#e8a86e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const r = rng(21);
      let x = 0;
      while (x < w) {
        const bw = 20 + r() * 50;
        const bh = 40 + r() * 120;
        ctx.fillStyle = '#141a2c';
        ctx.fillRect(x, h - bh, bw, bh);
        for (let i = 0; i < bh / 9; i++)
          for (let j = 0; j < bw / 8; j++) if (r() < 0.22) {
            ctx.fillStyle = r() < 0.7 ? '#ffd58a' : '#cfe3ff';
            ctx.fillRect(x + 3 + j * 8, h - bh + 4 + i * 9, 3, 4);
          }
        x += bw + 2;
      }
    },
    { repeat: false },
  );
}

/** Kitap sırtları */
function booksTex() {
  return canvasTex('books', 256, 64, (ctx, w, h) => {
    const r = rng(4);
    let x = 0;
    const cols = ['#7a2e2e', '#2e4a7a', '#2f6b4f', '#c9a227', '#3b3b44', '#a35a2a', '#e2ddd3', '#5a3b6b'];
    while (x < w) {
      const bw = 6 + r() * 12;
      const bh = h * (0.7 + r() * 0.3);
      ctx.fillStyle = cols[Math.floor(r() * cols.length)];
      ctx.fillRect(x, h - bh, bw - 1, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 1, h - bh + 6, bw - 3, 2);
      x += bw;
    }
  }, { repeat: false });
}

// ---------------------------------------------------------------- yüzey malzemeleri

export const FLOORS = {
  oak: () => mat(0xffffff, 0.42, 0, { map: parquetTex('oak'), clearcoat: 0.35, clearcoatRoughness: 0.35 }),
  walnut: () => mat(0xffffff, 0.45, 0, { map: parquetTex('walnut'), clearcoat: 0.3, clearcoatRoughness: 0.4 }),
  lightwood: () => mat(0xffffff, 0.5, 0, { map: parquetTex('light') }),
  tile: () => mat(0xffffff, 0.22, 0, { map: tileTex('light') }),
  tiledark: () => mat(0xffffff, 0.25, 0, { map: tileTex('dark') }),
  concrete: () => mat(0xffffff, 0.55, 0, { map: concreteTex(), clearcoat: 0.25 }),
  greywood: () => mat(0xffffff, 0.5, 0, { map: parquetTex('grey') }),
  ebony: () => mat(0xffffff, 0.4, 0, { map: parquetTex('ebony'), clearcoat: 0.35, clearcoatRoughness: 0.35 }),
  whitewood: () => mat(0xffffff, 0.5, 0, { map: parquetTex('white') }),
  marble: () => mat(0xffffff, 0.12, 0, { map: tileTex('marble'), clearcoat: 0.7, clearcoatRoughness: 0.15 }),
  terracotta: () => mat(0xffffff, 0.7, 0, { map: tileTex('terracotta') }),
  tileblue: () => mat(0xffffff, 0.25, 0, { map: tileTex('blue') }),
  carpet: () => mat(0xffffff, 1, 0, { map: carpetTex('beige') }),
  carpetgrey: () => mat(0xffffff, 1, 0, { map: carpetTex('grey') }),
};
/** zemin dokusunun gerçek boyu (m): parke 2 m, karo 4 × 0,6 m */
export const FLOOR_SIZE = { oak: 2, walnut: 2, lightwood: 2, tile: 2.4, tiledark: 2.4, concrete: 3, greywood: 2, ebony: 2, whitewood: 2, marble: 3.2, terracotta: 1.6, tileblue: 2.4, carpet: 1.5, carpetgrey: 1.5 };

/** Zemin seçenekleri (Renkler panelinde sırayla) */
export const FLOOR_OPTIONS = [
  ['oak', 'Meşe parke', '#b98a5c'],
  ['walnut', 'Ceviz parke', '#7a5238'],
  ['lightwood', 'Açık ahşap', '#d9bf95'],
  ['whitewood', 'Beyaz ahşap', '#e6ddd0'],
  ['greywood', 'Gri laminat', '#9c9890'],
  ['ebony', 'Koyu ahşap', '#3e3530'],
  ['tile', 'Açık seramik', '#d2d0ca'],
  ['tiledark', 'Koyu seramik', '#606268'],
  ['tileblue', 'Mavi seramik', '#78a0be'],
  ['marble', 'Mermer', '#f0eeea'],
  ['terracotta', 'Terrakota', '#b06242'],
  ['concrete', 'Beton', '#8d9096'],
  ['carpet', 'Halıfleks (bej)', '#cbb89a'],
  ['carpetgrey', 'Halıfleks (gri)', '#7c7f86'],
];
/** Duvar boya renkleri */
export const WALL_COLORS = ['#e8e1d6', '#f4f1ea', '#ffffff', '#dfe3e7', '#e4eadf', '#f1e3cf', '#e9d6d0', '#d7e4ee', '#c9d6c1', '#cfc6e0', '#f2d7a6', '#b8c4cc', '#8fa39a', '#5d6b7a', '#3d4148', '#c97b63'];

/** Halıfleks: ince ilmekli düz zemin */
export function carpetTex(tone = 'beige') {
  const c = { beige: [203, 184, 154], grey: [124, 127, 134] }[tone] || [203, 184, 154];
  return canvasTex(`carpet-${tone}`, 512, 512, (ctx, w, h) => {
    const r = rng(13);
    ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      const v = (r() - 0.5) * 36;
      ctx.fillStyle = `rgba(${c[0] + v},${c[1] + v},${c[2] + v},0.5)`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
    }
  });
}

export function wallMat(color) {
  return mat(color, 0.92, 0, { bumpMap: plasterBump(), bumpScale: 0.6 });
}

// ---------------------------------------------------------------- mimari

/**
 * Kalın duvar parçası (boşluklarla). len: iç uzunluk, holes: [{ a, b, y0, y1 }] (a, b: duvar boyunca −len/2…len/2)
 * Duvarın iç yüzü z = 0'dadır, kalınlık −z yönünde.
 */
export function wallSlab(len, H, t, m, holes = [], { skirting = null, ext = t } = {}) {
  const g = new THREE.Group();
  const cuts = [-len / 2 - ext, len / 2 + ext];
  for (const h of holes) cuts.push(h.a, h.b);
  cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1];
    const b = cuts[i];
    if (b - a < 1e-4) continue;
    const mid = (a + b) / 2;
    const hole = holes.find((q) => mid > q.a && mid < q.b);
    const parts = hole ? [[0, hole.y0], [hole.y1, H]] : [[0, H]];
    for (const [y0, y1] of parts) {
      if (y1 - y0 < 1e-4) continue;
      g.add(at(box(b - a, y1 - y0, t, m), mid, (y0 + y1) / 2, -t / 2));
    }
  }
  if (skirting) {
    for (let i = 1; i < cuts.length; i++) {
      const a = Math.max(cuts[i - 1], -len / 2);
      const b = Math.min(cuts[i], len / 2);
      const mid = (a + b) / 2;
      if (b - a < 0.02 || holes.some((q) => mid > q.a && mid < q.b && q.y0 < 0.1)) continue;
      g.add(at(box(b - a, 0.08, 0.014, skirting), mid, 0.04, 0.007));
    }
  }
  return g;
}

/** Ahşap kapı: kasa, pervaz, kanat, kol (z = 0 duvar yüzü, +z odaya) */
export function doorModel(w = 0.9, h = 2.05, t = 0.12) {
  const g = new THREE.Group();
  const frame = mat(0xf2efe8, 0.5);
  const leafM = mat(0xb08a62, 0.55, 0, { map: parquetTex('oak') });
  g.add(at(box(0.07, h + 0.07, 0.012, frame), -w / 2 - 0.035, (h + 0.07) / 2, 0.006));
  g.add(at(box(0.07, h + 0.07, 0.012, frame), w / 2 + 0.035, (h + 0.07) / 2, 0.006));
  g.add(at(box(w + 0.14, 0.07, 0.012, frame), 0, h + 0.035, 0.006));
  g.add(at(box(w, 0.02, t, frame), 0, h - 0.01, -t / 2));
  const leaf = rbox(w - 0.01, h - 0.01, 0.04, 0.006, leafM);
  at(leaf, 0, h / 2, -0.03);
  g.add(leaf);
  for (const y of [0.55, 1.45]) g.add(at(rbox(w - 0.22, 0.6, 0.012, 0.004, mat(0xa98460, 0.5)), 0, y, -0.006));
  const chrome = mat(0xd6d8dc, 0.18, 1);
  g.add(at(rbox(0.04, 0.18, 0.012, 0.006, chrome), w / 2 - 0.08, 1.02, 0.0));
  const handle = rbox(0.14, 0.02, 0.02, 0.008, chrome);
  g.add(at(handle, w / 2 - 0.14, 1.06, 0.03));
  return shadowy(g);
}

/** Pencere: PVC kasa, kanat, cam, denizlik, perdeler ve dışarıda akşam manzarası */
export function windowModel(w, h, t = 0.12, { curtains = true, outside = true } = {}) {
  const g = new THREE.Group();
  const pvc = mat(0xf5f5f3, 0.35);
  const f = 0.06;
  const d = -t * 0.55;
  g.add(at(box(w, f, 0.07, pvc), 0, f / 2, d));
  g.add(at(box(w, f, 0.07, pvc), 0, h - f / 2, d));
  g.add(at(box(f, h, 0.07, pvc), -w / 2 + f / 2, h / 2, d));
  g.add(at(box(f, h, 0.07, pvc), w / 2 - f / 2, h / 2, d));
  g.add(at(box(0.05, h - 2 * f, 0.07, pvc), 0, h / 2, d));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * f, h - 2 * f), new THREE.MeshPhysicalMaterial({ color: 0xdfe9f2, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, envMapIntensity: 1.2 }));
  glass.userData.noShadow = true;
  g.add(at(glass, 0, h / 2, d));
  g.add(at(box(w + 0.1, 0.03, t * 0.7 + 0.05, mat(0xe9e6df, 0.3)), 0, -0.015, -t * 0.35 + 0.025));
  if (outside) {
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, h * 1.35), new THREE.MeshBasicMaterial({ map: skyTex(), toneMapped: false, color: 0x9aa4c4 }));
    sky.userData.noShadow = true;
    sky.userData.sky = true;
    g.add(at(sky, 0, h / 2, -t - 0.35));
  }
  if (curtains) {
    const fabric = mat(0xd9d2c4, 0.95, 0, { sheen: 0.6, sheenColor: 0xffffff, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      const geo = new THREE.PlaneGeometry(0.45, h + 0.55, 24, 1);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) + 0.225) * 42) * 0.025);
      geo.computeVertexNormals();
      const c = new THREE.Mesh(geo, fabric);
      g.add(at(c, sx * (w / 2 + 0.12), (h + 0.55) / 2 - 0.3, 0.09));
    }
    g.add(at(cyl(0.012, 0.012, w + 0.8, mat(0x2b2b2e, 0.3, 0.8), 10), 0, h + 0.28, 0.09).rotateZ(Math.PI / 2));
  }
  return shadowy(g);
}

// ---------------------------------------------------------------- elektrik donanımı (duvarda, +z yüzü)

const plateM = () => mat(0xf7f7f5, 0.32);
const darkM = () => mat(0x2a2c31, 0.5);
const metalM = () => mat(0xc9ccd2, 0.25, 1);

function schukoInsert({ child = false } = {}) {
  const g = new THREE.Group();
  const cup = cyl(0.0205, 0.0205, 0.018, mat(0xe9e9e6, 0.4), 32);
  cup.rotation.x = Math.PI / 2;
  g.add(at(cup, 0, 0, -0.004));
  const floor = cyl(0.019, 0.019, 0.002, mat(0xdedcd6, 0.45), 32);
  floor.rotation.x = Math.PI / 2;
  g.add(at(floor, 0, 0, -0.012));
  for (const sx of [-1, 1]) {
    const hole = cyl(0.0024, 0.0024, 0.004, darkM(), 12);
    hole.rotation.x = Math.PI / 2;
    g.add(at(hole, sx * 0.0095, 0, -0.0105));
    if (child) {
      const sh = cyl(0.0021, 0.0021, 0.001, mat(0xf28c28, 0.5), 12);
      sh.rotation.x = Math.PI / 2;
      g.add(at(sh, sx * 0.0095, 0, -0.0085));
    }
  }
  for (const sy of [-1, 1]) g.add(at(box(0.008, 0.004, 0.01, metalM()), 0, sy * 0.0185, -0.007));
  return g;
}

/**
 * Priz modeli (look: sockets.js). withBox: arkada sıva altı kutu ve kablo uçları da çizilir.
 * @returns Group (merkez priz merkezi, +z odaya)
 */
export function socketModel(look = 'schuko', { withBox = false } = {}) {
  const g = new THREE.Group();
  const plate = plateM();
  const add = (o) => (g.add(o), o);
  if (look === 'schuko' || look === 'schuko-child' || look === 'usb') {
    add(at(rbox(0.086, 0.086, 0.01, 0.006, plate), 0, 0, 0.005));
    add(at(rbox(0.056, 0.056, 0.006, 0.004, mat(0xffffff, 0.3)), 0, 0, 0.011));
    const ins = schukoInsert({ child: look === 'schuko-child' });
    ins.position.set(0, look === 'usb' ? 0.006 : 0, 0.014);
    add(ins);
    if (look === 'usb') {
      ins.scale.setScalar(0.82);
      add(at(box(0.012, 0.005, 0.002, darkM()), -0.009, -0.021, 0.0145));
      add(at(rbox(0.009, 0.0035, 0.002, 0.0017, darkM()), 0.009, -0.021, 0.0145));
    }
  } else if (look === 'schuko-double') {
    add(at(rbox(0.157, 0.086, 0.01, 0.006, plate), 0, 0, 0.005));
    for (const sx of [-1, 1]) {
      add(at(rbox(0.056, 0.056, 0.006, 0.004, mat(0xffffff, 0.3)), sx * 0.0355, 0, 0.011));
      add(at(schukoInsert(), sx * 0.0355, 0, 0.014));
    }
  } else if (look === 'ip44') {
    const grey = mat(0xe4e5e2, 0.4);
    add(at(rbox(0.09, 0.098, 0.016, 0.008, grey), 0, 0, 0.008));
    add(at(schukoInsert(), 0, -0.004, 0.018));
    const lid = rbox(0.072, 0.074, 0.012, 0.006, mat(0xf1f2ef, 0.35));
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.033, 0.018);
    lid.position.set(0, -0.037, 0.006);
    hinge.add(lid);
    hinge.rotation.x = -1.1;
    add(hinge);
  } else if (look === 'surface') {
    const grey = mat(0x9aa0a6, 0.5);
    add(at(rbox(0.085, 0.11, 0.06, 0.008, grey), 0, -0.01, 0.03));
    add(at(schukoInsert(), 0, 0, 0.066));
    const lid = rbox(0.07, 0.072, 0.014, 0.006, mat(0x8a9096, 0.45));
    const hinge = new THREE.Group();
    hinge.position.set(0, 0.036, 0.062);
    lid.position.set(0, -0.036, 0.007);
    hinge.add(lid);
    hinge.rotation.x = -0.9;
    add(hinge);
    add(at(cyl(0.009, 0.009, 0.025, darkM(), 12), 0, -0.075, 0.03));
  } else if (look === 'cee-blue' || look === 'cee-red') {
    const body = mat(look === 'cee-blue' ? 0x1f5fbf : 0xc4262e, 0.45);
    add(at(rbox(0.095, 0.11, 0.05, 0.01, mat(0xd8dadd, 0.5)), 0, 0, 0.025));
    const sock = cyl(0.032, 0.034, 0.07, body, 28);
    sock.rotation.x = Math.PI / 2 + 0.35;
    add(at(sock, 0, -0.005, 0.07));
    const face = cyl(0.026, 0.026, 0.004, darkM(), 28);
    face.rotation.x = Math.PI / 2 + 0.35;
    add(at(face, 0, -0.017, 0.104));
    const pins = look === 'cee-blue' ? 3 : 5;
    for (let i = 0; i < pins; i++) {
      const a = (i / pins) * Math.PI * 2 + Math.PI / 2;
      const p = cyl(0.0035, 0.0035, 0.006, metalM(), 10);
      p.rotation.x = Math.PI / 2 + 0.35;
      add(at(p, Math.cos(a) * 0.016, -0.017 + Math.sin(a) * 0.016 * 0.94, 0.106 - Math.sin(a) * 0.006));
    }
    const lid = new THREE.Group();
    const lm = cyl(0.036, 0.036, 0.01, body, 28);
    lm.rotation.x = Math.PI / 2;
    lm.position.set(0, 0.036, 0.004);
    lid.add(lm);
    lid.position.set(0, 0.03, 0.09);
    lid.rotation.x = -1.6;
    add(lid);
  } else if (look === 'popup') {
    const steel = mat(0xb9bcc1, 0.28, 1);
    add(at(cyl(0.05, 0.05, 0.006, steel, 32), 0, 0, 0.003)).rotation.x = Math.PI / 2;
    const tower = cyl(0.044, 0.044, 0.16, mat(0x2b2d31, 0.4), 32);
    tower.rotation.x = Math.PI / 2;
    add(at(tower, 0, 0, 0.08));
    for (const z of [0.05, 0.11]) {
      const ins = schukoInsert();
      ins.scale.setScalar(0.85);
      ins.rotation.y = Math.PI / 2;
      add(at(ins, 0.044, 0, z));
    }
    add(at(cyl(0.05, 0.05, 0.01, steel, 32), 0, 0, 0.165)).rotation.x = Math.PI / 2;
  } else if (look === 'data' || look === 'tv') {
    add(at(rbox(0.086, 0.086, 0.01, 0.006, plate), 0, 0, 0.005));
    add(at(rbox(0.05, 0.05, 0.004, 0.003, mat(0xffffff, 0.3)), 0, 0, 0.011));
    if (look === 'data') {
      add(at(box(0.016, 0.014, 0.004, darkM()), 0, 0, 0.012));
      for (let i = 0; i < 8; i++) add(at(box(0.0008, 0.004, 0.001, mat(0xd4af37, 0.3, 1)), -0.005 + i * 0.0014, 0.004, 0.014));
    } else {
      const iec = cyl(0.0065, 0.0065, 0.008, metalM(), 16);
      iec.rotation.x = Math.PI / 2;
      add(at(iec, -0.012, 0, 0.015));
      const f = cyl(0.0045, 0.0045, 0.012, mat(0xd8b24a, 0.25, 1), 6);
      f.rotation.x = Math.PI / 2;
      add(at(f, 0.012, 0, 0.017));
    }
  }
  if (withBox) g.add(flushBox());
  return shadowy(g);
}

/** Sıva altı kasa (Ø68 mm × 45 mm, turuncu) ve içindeki kablo uçları */
export function flushBox(cores = ['#7a4a26', '#2f6fdc', '#9bc53d']) {
  const g = new THREE.Group();
  const b = cyl(0.034, 0.033, 0.045, new THREE.MeshStandardMaterial({ color: 0xe87a2a, roughness: 0.55, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), 28);
  b.rotation.x = Math.PI / 2;
  g.add(at(b, 0, 0, -0.0225));
  cores.forEach((c, i) => {
    const w = cyl(0.0016, 0.0016, 0.05, mat(c, 0.5), 8);
    w.rotation.z = 0.25 * (i - 1);
    g.add(at(w, (i - 1) * 0.006, 0.02, -0.02));
  });
  g.userData.xray = true;
  return g;
}

/** Tek anahtar (tuşlu), 86×86 mm */
export function switchModel(gang = 1) {
  const g = new THREE.Group();
  const w = gang === 2 ? 0.157 : 0.086;
  g.add(at(rbox(w, 0.086, 0.01, 0.006, plateM()), 0, 0, 0.005));
  for (let i = 0; i < gang; i++) {
    const k = rbox(0.052, 0.052, 0.012, 0.004, mat(0xffffff, 0.28));
    k.rotation.x = 0.06;
    g.add(at(k, gang === 2 ? (i - 0.5) * 0.071 : 0, 0, 0.013));
  }
  return shadowy(g);
}

/** Buat (sıva altı bağlantı kutusu kapağı) */
export function buatModel() {
  const c = cyl(0.04, 0.04, 0.006, plateM(), 28);
  c.rotation.x = Math.PI / 2;
  c.position.z = 0.003;
  const g = new THREE.Group();
  g.add(c);
  return g;
}

/** Daire panosu (sigorta kutusu): sıva altı, şeffaf füme kapaklı, sigortalar görünür */
export function panelModel(rows = [['B10', '#f5b942'], ['B16', '#4f8bff'], ['B20', '#ff5d73'], ['KAR', '#9aa3b2']]) {
  const g = new THREE.Group();
  g.add(at(rbox(0.36, 0.5, 0.02, 0.012, mat(0xf3f3f1, 0.35)), 0, 0, 0.01));
  g.add(at(box(0.32, 0.44, 0.01, mat(0x2a2d33, 0.6)), 0, 0, 0.012));
  g.add(at(box(0.3, 0.035, 0.012, metalM()), 0, 0.06, 0.02));
  const ids = [...rows, ['B16', '#4f8bff'], ['Ana', '#e5e7eb']];
  ids.forEach(([, c], i) => {
    const mcb = box(0.018 * (i === ids.length - 1 ? 2 : 1), 0.085, 0.06, mat(0xf2f2ef, 0.4));
    g.add(at(mcb, -0.125 + i * 0.032, 0.06, 0.04));
    g.add(at(box(0.008, 0.018, 0.014, mat(c === '#e5e7eb' ? '#3b3f46' : '#3b3f46', 0.4)), -0.125 + i * 0.032, 0.07, 0.073));
    g.add(at(box(0.016, 0.01, 0.001, mat(c, 0.5)), -0.125 + i * 0.032, 0.035, 0.0705));
  });
  g.add(at(box(0.34, 0.48, 0.006, new THREE.MeshPhysicalMaterial({ color: 0x9aa3b2, roughness: 0.1, transparent: true, opacity: 0.22 })), 0, 0, 0.083));
  return shadowy(g);
}

// ---------------------------------------------------------------- armatürler (tavanda, y = 0 tavan yüzeyi, −y aşağı)

/**
 * Armatür modeli. f: fixtures.js modeli. Dönen grubun userData'sında:
 *  emitters: yanan malzemeler · lightY: ışığın çıktığı nokta (yerel y) · len: lineer armatürde uzunluk
 */
export function fixtureModel(f, { color = new THREE.Color(1, 1, 1) } = {}) {
  const g = new THREE.Group();
  const em = [];
  const lit = (base = 0xf4f4f2) => {
    const m = emitMat(color, base);
    em.push(m);
    return m;
  };
  const white = mat(0xf6f6f4, 0.35);
  const alu = mat(0xc7cad0, 0.3, 0.9);
  const black = mat(0x1d1f23, 0.45, 0.2);
  let lightY = -0.02;
  const t = f.type;
  if (t === 'downlight') {
    const r = { 'dl-9': 0.06, 'dl-15': 0.085, 'dl-24': 0.112, 'dl-ip44': 0.072 }[f.id] || 0.085;
    const ring = cyl(r, r, 0.008, white, 40);
    g.add(at(ring, 0, -0.004, 0));
    const refl = cyl(r * 0.86, r * 0.75, 0.03, mat(0xeeeeee, 0.2, 0.6), 40);
    g.add(at(refl, 0, 0.01, 0));
    g.add(at(cyl(r * 0.78, r * 0.78, 0.002, lit(), 40), 0, -0.0075, 0));
  } else if (t === 'panel') {
    const [w, d] = { 'pn-3030': [0.295, 0.295], 'pn-30120': [0.295, 1.195] }[f.id] || [0.595, 0.595];
    g.add(at(box(w, 0.012, d, white), 0, -0.006, 0));
    const diff = box(w - 0.024, 0.002, d - 0.024, lit());
    g.add(at(diff, 0, -0.0125, 0));
    if (f.id === 'pn-6060-mp') {
      for (let i = 1; i < 6; i++) g.add(at(box(0.002, 0.003, d - 0.03, mat(0xdddddd, 0.4)), -w / 2 + (i * w) / 6, -0.014, 0));
    }
  } else if (t === 'surface') {
    if (f.id === 'sf-36') {
      g.add(at(rbox(0.5, 0.07, 0.5, 0.02, white), 0, -0.035, 0));
      g.add(at(rbox(0.46, 0.012, 0.46, 0.006, lit()), 0, -0.072, 0));
      lightY = -0.08;
    } else {
      const R = f.id === 'sf-ip65' ? 0.14 : 0.2;
      g.add(at(cyl(R, R, 0.03, f.id === 'sf-ip65' ? mat(0x6f7378, 0.5) : white, 40), 0, -0.015, 0));
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * (Math.PI / 2);
        pts.push(new THREE.Vector2(Math.cos(a) * (R - 0.01) + 1e-4, -Math.sin(a) * 0.06));
      }
      const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), lit());
      g.add(at(dome, 0, -0.03, 0));
      lightY = -0.09;
    }
  } else if (t === 'spot') {
    const r = f.id === 'sp-cob-24' ? 0.045 : 0.041;
    g.add(at(cyl(r, r, 0.006, white, 32), 0, -0.003, 0));
    const gimbal = new THREE.Group();
    gimbal.add(at(cyl(r * 0.72, r * 0.6, 0.04, mat(0xdcdcdc, 0.3, 0.5), 28), 0, 0.012, 0));
    gimbal.add(at(cyl(r * 0.5, r * 0.5, 0.002, lit(), 28), 0, -0.009, 0));
    gimbal.rotation.z = 0.18;
    g.add(gimbal);
  } else if (t === 'track') {
    g.add(at(box(0.04, 0.035, 0.8, black), 0, -0.0175, 0));
    const head = new THREE.Group();
    head.add(at(box(0.03, 0.05, 0.04, black), 0, -0.05, 0));
    const can = cyl(0.04, 0.036, f.id === 'tr-30' ? 0.17 : 0.14, black, 28);
    can.rotation.x = 0.5;
    head.add(at(can, 0, -0.12, 0.03));
    const lens = cyl(0.03, 0.03, 0.002, lit(), 28);
    lens.rotation.x = 0.5;
    head.add(at(lens, 0, -0.18, 0.06));
    g.add(head);
    lightY = -0.18;
  } else if (t === 'pendant' || t === 'chandelier' || t === 'highbay') {
    const drop = f.drop || 0.6;
    g.add(at(cyl(0.05, 0.05, 0.025, t === 'highbay' ? alu : white, 24), 0, -0.0125, 0));
    if (f.id === 'pd-linear') {
      for (const sz of [-0.45, 0.45]) g.add(at(cyl(0.0008, 0.0008, drop, alu, 6), 0, -drop / 2, sz));
      g.add(at(rbox(0.07, 0.06, 1.2, 0.01, mat(0x2d2f34, 0.4, 0.3)), 0, -drop, 0));
      g.add(at(box(0.056, 0.002, 1.18, lit()), 0, -drop - 0.031, 0));
      g.add(at(box(0.056, 0.002, 1.18, lit()), 0, -drop + 0.031, 0));
      lightY = -drop - 0.035;
    } else {
      g.add(at(cyl(0.003, 0.003, drop, t === 'highbay' ? alu : black, 6), 0, -drop / 2, 0));
      if (f.id === 'pd-dome') {
        const pts = [];
        for (let i = 0; i <= 16; i++) {
          const a = (i / 16) * (Math.PI / 2);
          pts.push(new THREE.Vector2(0.02 + Math.sin(a) * 0.18, -Math.cos(a) * 0.0 - (1 - Math.cos(a)) * 0.16));
        }
        g.add(at(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), mat(0x2d3a35, 0.4, 0.5)), 0, -drop, 0));
        // iç yüz beyaz boyalı (ışığı aşağı yansıtır)
        const inner = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.6, side: THREE.BackSide, emissive: color, emissiveIntensity: 0.4 }));
        inner.material.userData.weak = 0.12;
        em.push(inner.material);
        inner.scale.setScalar(0.985);
        g.add(at(inner, 0, -drop - 0.002, 0));
        g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 14), lit(0xfff7e6)), 0, -drop - 0.1, 0));
        lightY = -drop - 0.12;
      } else if (f.id === 'pd-glass') {
        g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 24), lit(0xf6f3ee)), 0, -drop - 0.15, 0));
        lightY = -drop - 0.15;
      } else if (t === 'chandelier') {
        const arms = f.id === 'ch-8' ? 8 : 5;
        const R = f.id === 'ch-8' ? 0.36 : 0.28;
        const brass = mat(0xc8a25a, 0.38, 0.55);
        g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), brass), 0, -drop, 0));
        for (let i = 0; i < arms; i++) {
          const a = (i / arms) * Math.PI * 2;
          const x = Math.cos(a) * R;
          const z = -Math.sin(a) * R;
          // kol: merkezden aşağı-dışarı, sonra duya yukarı kıvrılır (iki düz parça)
          const mid = new THREE.Vector3(x * 0.55, -drop - 0.08, z * 0.55);
          for (const [p0, p1] of [
            [new THREE.Vector3(0, -drop, 0), mid],
            [mid, new THREE.Vector3(x, -drop + 0.0, z)],
          ]) {
            const len = p0.distanceTo(p1);
            const arm = cyl(0.006, 0.006, len, brass, 8);
            arm.position.copy(p0).add(p1).multiplyScalar(0.5);
            arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
            g.add(arm);
          }
          g.add(at(cyl(0.018, 0.022, 0.03, brass, 14), x, -drop + 0.015, z));
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), lit(0xfff3df));
          bulb.scale.y = 1.6;
          g.add(at(bulb, x, -drop + 0.055, z));
          const shade = cyl(0.03, 0.055, 0.08, new THREE.MeshStandardMaterial({ color: 0xf4ead8, emissive: color, emissiveIntensity: 0.25, roughness: 0.8, transparent: true, opacity: 0.9, side: THREE.DoubleSide }), 20, true);
          em.push(shade.material);
          shade.material.userData.weak = 0.25;
          g.add(at(shade, x, -drop + 0.08, z));
        }
        lightY = -drop + 0.06;
      } else {
        // UFO
        g.add(at(cyl(0.06, 0.06, 0.05, alu, 20), 0, -drop - 0.025, 0));
        const R = f.id === 'hb-150' ? 0.16 : 0.14;
        for (let i = 0; i < 24; i++) {
          const fin = box(0.004, 0.07, R - 0.05, alu);
          const a = (i / 24) * Math.PI * 2;
          fin.rotation.y = a;
          g.add(at(fin, Math.sin(a) * (R / 2 + 0.02), -drop - 0.08, Math.cos(a) * (R / 2 + 0.02)));
        }
        g.add(at(cyl(R, R, 0.03, mat(0x3a3d42, 0.4, 0.8), 36), 0, -drop - 0.13, 0));
        g.add(at(cyl(R * 0.9, R * 0.9, 0.004, lit(), 36), 0, -drop - 0.147, 0));
        lightY = -drop - 0.15;
      }
    }
  } else if (t === 'batten') {
    const len = f.id === 'bt-150-ip65' ? 1.5 : 1.2;
    const w = f.id === 'bt-150-ip65' ? 0.09 : 0.06;
    g.add(at(rbox(w, 0.045, len, 0.012, f.id === 'bt-150-ip65' ? mat(0x8d949c, 0.5) : white), 0, -0.0225, 0));
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * (w / 2 - 0.004), -Math.sin(a) * 0.02, 0));
    }
    const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: len - 0.03, bevelEnabled: false });
    const cover = new THREE.Mesh(geo, lit(0xf4f4f2));
    g.add(at(cover, 0, -0.042, -(len - 0.03) / 2));
    g.userData.len = len;
    lightY = -0.06;
  } else if (t === 'strip') {
    g.add(at(box(0.017, 0.007, 1, alu), 0, -0.0035, 0));
    g.add(at(box(0.012, 0.002, 0.99, lit(0xfdf8ee)), 0, -0.0075, 0));
    g.userData.len = 1;
    lightY = -0.01;
  } else if (t === 'wall') {
    if (f.id === 'wl-mirror') {
      g.add(at(rbox(0.6, 0.04, 0.09, 0.01, mat(0xc7cad0, 0.25, 0.9)), 0, 0, 0.045));
      g.add(at(box(0.58, 0.003, 0.06, lit()), 0, -0.021, 0.05));
    } else {
      g.add(at(rbox(0.1, 0.15, 0.1, 0.012, mat(0x2b2d31, 0.45, 0.4)), 0, 0, 0.06));
      g.add(at(box(0.07, 0.003, 0.07, lit()), 0, 0.076, 0.06));
      g.add(at(box(0.07, 0.003, 0.07, lit()), 0, -0.076, 0.06));
    }
    lightY = 0;
  }
  g.userData.emitters = em;
  g.userData.lightY = lightY;
  return shadowy(g);
}

/** Armatürü yak / söndür. level: 0–1 parlaklık, exposure: ton eşleme pozlaması (parlak görünsün) */
export function setFixture(g, on, glow = 3) {
  for (const m of g.userData.emitters || []) {
    m.emissiveIntensity = on ? glow * (m.userData.weak || 1) : 0;
    m.needsUpdate = false;
  }
}

// ---------------------------------------------------------------- mobilya

const fabric = (c) => mat(c, 0.95, 0, { sheen: 0.5, sheenColor: 0xffffff });
const woodM = (c = 0xa4805c) => mat(c, 0.55, 0, { map: parquetTex('oak') });

// ---------------------------------------------------------------- dekor

/** TV ekranındaki görüntü (dağ, göl, gün batımı) */
function screenTex() {
  return canvasTex('tv-screen', 512, 288, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#203a6b');
    sky.addColorStop(0.55, '#d9774a');
    sky.addColorStop(1, '#f6c27a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff1c9';
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.5, 22, 0, Math.PI * 2);
    ctx.fill();
    const hills = [['#3b3552', 0.5, 0.0], ['#272640', 0.56, 1.7], ['#18192b', 0.62, 3.1]];
    for (const [c, base, ph] of hills) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * base - Math.abs(Math.sin(x / 70 + ph)) * h * 0.14 - Math.sin(x / 23 + ph) * 4);
      ctx.lineTo(w, h);
      ctx.fill();
    }
    const lake = ctx.createLinearGradient(0, h * 0.66, 0, h);
    lake.addColorStop(0, '#c86a45');
    lake.addColorStop(1, '#141a33');
    ctx.fillStyle = lake;
    ctx.fillRect(0, h * 0.66, w, h * 0.34);
    ctx.fillStyle = 'rgba(255,241,201,0.55)';
    for (let i = 0; i < 9; i++) ctx.fillRect(w * 0.62 - 30 + Math.sin(i) * 10, h * 0.68 + i * 9, 60 - i * 5, 2);
  }, { repeat: false });
}

/** Soyut tablo dokusu (tohuma göre farklı) */
function artTex(seed = 1) {
  return canvasTex('art-' + seed, 256, 320, (ctx, w, h) => {
    const r = rng(seed * 7 + 3);
    const pals = [
      ['#efe6d6', '#c8553d', '#2d4b5f', '#e8b04b', '#8aa39b'],
      ['#f1ede4', '#264653', '#2a9d8f', '#e9c46a', '#e76f51'],
      ['#ece9e2', '#3d405b', '#81b29a', '#f2cc8f', '#e07a5f'],
    ];
    const pal = pals[seed % pals.length];
    ctx.fillStyle = pal[0];
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = pal[1 + Math.floor(r() * 4)];
      ctx.globalAlpha = 0.75 + r() * 0.25;
      const x = r() * w;
      const y = r() * h;
      const k = r();
      ctx.beginPath();
      if (k < 0.4) ctx.arc(x, y, 20 + r() * 60, 0, Math.PI * 2);
      else if (k < 0.75) ctx.rect(x - 40, y - 30, 30 + r() * 90, 20 + r() * 80);
      else {
        ctx.moveTo(x, y);
        ctx.lineTo(x + 60 + r() * 60, y + 20);
        ctx.lineTo(x + 10, y + 80 + r() * 40);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = pal[1];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * (0.3 + r() * 0.4));
    ctx.bezierCurveTo(w * 0.3, h * r(), w * 0.7, h * r(), w, h * (0.3 + r() * 0.4));
    ctx.stroke();
  }, { repeat: false });
}

/** Çerçeveli tablo (z = 0 duvar yüzü, +z odaya) */
function wallArt(w = 0.6, h = 0.8, seed = 1, frameC = 0x1f2024) {
  const g = new THREE.Group();
  const fr = mat(frameC, 0.45, frameC === 0x1f2024 ? 0.1 : 0);
  const t = 0.025;
  g.add(at(box(w, t, 0.03, fr), 0, h / 2 - t / 2, 0.015));
  g.add(at(box(w, t, 0.03, fr), 0, -h / 2 + t / 2, 0.015));
  g.add(at(box(t, h, 0.03, fr), -w / 2 + t / 2, 0, 0.015));
  g.add(at(box(t, h, 0.03, fr), w / 2 - t / 2, 0, 0.015));
  g.add(at(box(w - 2 * t, h - 2 * t, 0.004, mat(0xf7f5f0, 0.9)), 0, 0, 0.006));
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * t - 0.08, h - 2 * t - 0.08), mat(0xffffff, 0.85, 0, { map: artTex(seed) }));
  g.add(at(art, 0, 0, 0.009));
  g.add(at(box(w - 2 * t, h - 2 * t, 0.002, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.08 })), 0, 0, 0.027));
  return g;
}

/** Panel radyatör (pencere altı), vanalar ve borular */
function radiator(w = 1.2, h = 0.6) {
  const g = new THREE.Group();
  const ribs = canvasTex('rad-ribs', 64, 8, (ctx, cw, ch) => {
    const gr = ctx.createLinearGradient(0, 0, cw, 0);
    gr.addColorStop(0, '#d9d9d6');
    gr.addColorStop(0.5, '#ffffff');
    gr.addColorStop(1, '#d9d9d6');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, cw, ch);
  });
  const m = mat(0xffffff, 0.35, 0, { map: ribs.clone() });
  m.map.repeat.set(w / 0.05, 1);
  m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
  m.map.userData = {};
  m.map.needsUpdate = true;
  g.add(at(rbox(w, h, 0.1, 0.01, m), 0, h / 2 + 0.15, 0.08));
  g.add(at(box(w, 0.012, 0.1, mat(0xf2f2ef, 0.4)), 0, h + 0.156, 0.08));
  const chrome = mat(0xd6d8dc, 0.18, 1);
  for (const sx of [-1, 1]) {
    g.add(at(cyl(0.011, 0.011, 0.15, chrome, 12), sx * (w / 2 + 0.04), 0.075, 0.08));
    g.add(at(cyl(0.022, 0.018, 0.06, sx < 0 ? mat(0xf4f4f2, 0.35) : chrome, 16), sx * (w / 2 + 0.04), sx < 0 ? 0.2 : 0.17, 0.08));
  }
  for (const sx of [-1, 1]) g.add(at(box(0.03, 0.05, 0.06, mat(0xd0d0cc, 0.4)), sx * (w / 2 - 0.15), h + 0.12, 0.02));
  return g;
}

/** Ayaklı lambader (dekor) */
function floorLamp() {
  const g = new THREE.Group();
  const blk = mat(0x1f2024, 0.4, 0.6);
  g.add(at(cyl(0.16, 0.17, 0.025, blk, 28), 0, 0.0125, 0));
  g.add(at(cyl(0.012, 0.012, 1.45, blk, 10), 0, 0.74, 0));
  g.add(at(cyl(0.19, 0.24, 0.3, mat(0xf2ead8, 0.9, 0, { side: THREE.DoubleSide, sheen: 0.4 }), 32, true), 0, 1.55, 0));
  return g;
}

/** Sehpa üstü: kitaplar, vazo, kâse */
function tableDecor() {
  const g = new THREE.Group();
  const cols = [0x2d4b5f, 0xc8553d, 0xe8e2d4];
  cols.forEach((c, i) => {
    const b = rbox(0.24 - i * 0.02, 0.03, 0.17 - i * 0.01, 0.004, mat(c, 0.7));
    b.rotation.y = 0.15 * (i - 1);
    g.add(at(b, -0.25, 0.015 + i * 0.03, 0.02));
  });
  const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.065, 0.06], [0.04, 0.16], [0.025, 0.2], [0.03, 0.22]].map(([x, y]) => new THREE.Vector2(x, y)), 24), mat(0x3e6b6a, 0.2, 0, { clearcoat: 0.8 }));
  g.add(at(vase, 0.25, 0, -0.05));
  const stem = mat(0x6b5a3a, 0.8);
  for (let i = 0; i < 3; i++) {
    const st = cyl(0.003, 0.004, 0.35, stem, 5);
    st.rotation.z = (i - 1) * 0.25;
    g.add(at(st, 0.25 + (i - 1) * 0.04, 0.37, -0.05));
  }
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0xe9e4da, 0.3, 0, { side: THREE.DoubleSide }));
  g.add(at(bowl, 0.0, 0.07, 0.1));
  return g;
}

/** Duvar saati */
function wallClock() {
  const g = new THREE.Group();
  const face = canvasTex('clock-face', 128, 128, (ctx, w) => {
    ctx.fillStyle = '#f3efe6';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#222';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillRect(w / 2 + Math.sin(a) * 52 - 2, w / 2 - Math.cos(a) * 52 - 5, 4, i % 3 ? 6 : 12);
    }
    ctx.strokeStyle = '#222';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, w / 2);
    ctx.lineTo(w / 2 + 22, w / 2 - 20);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2, w / 2);
    ctx.lineTo(w / 2 - 8, w / 2 - 44);
    ctx.stroke();
  }, { repeat: false });
  const rim = cyl(0.16, 0.16, 0.04, mat(0x1f2024, 0.4, 0.3), 40);
  rim.rotation.x = Math.PI / 2;
  g.add(at(rim, 0, 0, 0.02));
  const f = new THREE.Mesh(new THREE.CircleGeometry(0.145, 40), mat(0xffffff, 0.6, 0, { map: face }));
  g.add(at(f, 0, 0, 0.041));
  return g;
}

/** Buzdolabı (kolon tipi) */
function fridge() {
  const g = new THREE.Group();
  const st = mat(0xe4e6e9, 0.32, 0.25, { clearcoat: 0.4 });
  g.add(at(rbox(0.6, 1.85, 0.62, 0.02, st), 0, 0.925, 0));
  g.add(at(box(0.596, 0.006, 0.01, mat(0x2a2b2e, 0.5)), 0, 1.22, 0.311));
  for (const y of [0.95, 1.5]) g.add(at(box(0.02, 0.35, 0.03, mat(0x8f939a, 0.25, 1)), 0.24, y, 0.33));
  g.add(at(box(0.12, 0.06, 0.003, new THREE.MeshStandardMaterial({ color: 0x0b0e14, emissive: 0x3aa0ff, emissiveIntensity: 0.6 })), -0.15, 1.6, 0.312));
  return g;
}

/** Davlumbaz (ocak üstü) */
function hood(w = 0.6) {
  const g = new THREE.Group();
  const st = mat(0xdfe1e4, 0.3, 0.35);
  g.add(at(box(w, 0.06, 0.5, st), 0, 0, 0));
  g.add(at(box(w * 0.75, 0.32, 0.25, st), 0, 0.19, -0.12));
  g.add(at(box(0.25, 0.7, 0.22, st), 0, 0.68, -0.14));
  g.add(at(box(w - 0.04, 0.004, 0.44, mat(0x6b6f76, 0.5, 0.6)), 0, -0.032, 0));
  return g;
}

/** Masa lambası (dekor) */
function deskLamp() {
  const g = new THREE.Group();
  const m = mat(0x2b2d33, 0.35, 0.5);
  g.add(at(cyl(0.07, 0.075, 0.02, m, 24), 0, 0.01, 0));
  const a1 = cyl(0.008, 0.008, 0.34, m, 8);
  a1.rotation.z = 0.35;
  g.add(at(a1, -0.055, 0.17, 0));
  const a2 = cyl(0.008, 0.008, 0.3, m, 8);
  a2.rotation.z = -1.0;
  g.add(at(a2, 0.0, 0.38, 0));
  const sh = cyl(0.03, 0.07, 0.1, m, 24, true);
  sh.rotation.z = -0.5;
  g.add(at(sh, 0.14, 0.42, 0));
  return g;
}

/** Havlu (askıda) ve banyo paspası */
function towelSet() {
  const g = new THREE.Group();
  g.add(at(cyl(0.008, 0.008, 0.6, mat(0xd6d8dc, 0.15, 1), 10).rotateZ(Math.PI / 2), 0, 1.25, 0.06));
  const t = rbox(0.5, 0.6, 0.03, 0.01, fabric(0x7aa6b8));
  g.add(at(t, 0, 0.97, 0.07));
  return g;
}

function sofa(w = 2.1, color = 0x7f8794) {
  const g = new THREE.Group();
  const f = fabric(color);
  g.add(at(rbox(w, 0.22, 0.9, 0.05, f), 0, 0.27, 0));
  g.add(at(rbox(w, 0.5, 0.2, 0.06, f), 0, 0.55, -0.35));
  for (const sx of [-1, 1]) g.add(at(rbox(0.18, 0.38, 0.9, 0.06, f), sx * (w / 2 - 0.09), 0.38, 0));
  const n = Math.max(2, Math.round((w - 0.36) / 0.62));
  for (let i = 0; i < n; i++) g.add(at(rbox((w - 0.38) / n - 0.01, 0.13, 0.62, 0.05, f), -w / 2 + 0.19 + ((i + 0.5) * (w - 0.38)) / n, 0.44, 0.08));
  for (let i = 0; i < 2; i++) {
    const p = rbox(0.42, 0.42, 0.12, 0.06, fabric(i ? 0xc9b38e : 0xd8d0c2));
    p.rotation.x = -0.25;
    g.add(at(p, (i ? 1 : -1) * (w / 2 - 0.45), 0.66, -0.2));
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(0.02, 0.015, 0.16, mat(0x2b2b2e, 0.4, 0.6), 10), sx * (w / 2 - 0.1), 0.08, sz * 0.36));
  return g;
}

function tableModel(w, d, h, top = woodM(), legs = mat(0x2b2b2e, 0.4, 0.6)) {
  const g = new THREE.Group();
  g.add(at(rbox(w, 0.035, d, 0.008, top), 0, h - 0.0175, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(box(0.035, h - 0.035, 0.035, legs), sx * (w / 2 - 0.05), (h - 0.035) / 2, sz * (d / 2 - 0.05)));
  return g;
}

function chair(color = 0x2f3238) {
  const g = new THREE.Group();
  const m = mat(color, 0.6);
  g.add(at(rbox(0.44, 0.05, 0.44, 0.02, m), 0, 0.45, 0));
  g.add(at(rbox(0.44, 0.42, 0.04, 0.02, m), 0, 0.68, -0.2));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(0.012, 0.012, 0.45, mat(0x9ea3aa, 0.3, 0.9), 8), sx * 0.19, 0.225, sz * 0.19));
  return g;
}

function plant(h = 1.1) {
  const g = new THREE.Group();
  g.add(at(cyl(0.16, 0.12, 0.32, mat(0xe9e4da, 0.7), 24), 0, 0.16, 0));
  g.add(at(cyl(0.15, 0.15, 0.01, mat(0x3a2a1c, 0.9), 20), 0, 0.31, 0));
  const leaf = mat(0x3f7a3a, 0.6, 0, { side: THREE.DoubleSide });
  const r = rng(13);
  for (let i = 0; i < 16; i++) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), leaf);
    l.scale.set(0.35, 1, 0.08);
    const a = r() * Math.PI * 2;
    const y = 0.45 + r() * (h - 0.5);
    l.rotation.set(0.4 + r() * 0.7, a, 0);
    g.add(at(l, Math.cos(a) * 0.12, y, Math.sin(a) * 0.12));
  }
  g.add(at(cyl(0.008, 0.012, h - 0.35, mat(0x4b3a25, 0.8), 6), 0, 0.3 + (h - 0.35) / 2, 0));
  return g;
}

function tvUnit(w = 1.8) {
  const g = new THREE.Group();
  g.add(at(rbox(w, 0.42, 0.42, 0.01, mat(0xece8e0, 0.5)), 0, 0.21 + 0.08, 0));
  for (let i = 0; i < 3; i++) g.add(at(box(w / 3 - 0.01, 0.38, 0.004, mat(0xe2ddd2, 0.45)), -w / 3 + (i * w) / 3, 0.29, 0.212));
  const tv = new THREE.Group();
  tv.add(at(rbox(1.23, 0.71, 0.03, 0.006, mat(0x111216, 0.25, 0.3)), 0, 0, 0));
  tv.add(at(box(1.2, 0.68, 0.002, mat(0xffffff, 0.08, 0, { map: screenTex(), emissive: 0xffffff, emissiveMap: screenTex(), emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.05 })), 0, 0, 0.016));
  tv.add(at(box(0.3, 0.02, 0.2, mat(0x222327, 0.3, 0.6)), 0, -0.4, 0.04));
  tv.add(at(box(0.05, 0.06, 0.03, mat(0x222327, 0.3, 0.6)), 0, -0.37, 0.0));
  g.add(at(tv, 0, 0.92, 0.05));
  g.add(at(rbox(0.7, 0.06, 0.09, 0.02, mat(0x1d1e22, 0.6)), 0, 0.53, 0.12));
  g.add(at(rbox(0.3, 0.04, 0.2, 0.01, mat(0x18191d, 0.4)), w / 2 - 0.3, 0.52, 0.05));
  return g;
}

function shelf(w = 0.9, h = 1.9) {
  const g = new THREE.Group();
  const m = mat(0xe9e5dd, 0.55);
  g.add(at(box(0.02, h, 0.32, m), -w / 2, h / 2, 0));
  g.add(at(box(0.02, h, 0.32, m), w / 2, h / 2, 0));
  g.add(at(box(w, h, 0.01, m), 0, h / 2, -0.155));
  const books = mat(0xffffff, 0.7, 0, { map: booksTex() });
  for (let i = 0; i < 5; i++) {
    const y = 0.02 + (i * (h - 0.04)) / 4;
    g.add(at(box(w, 0.02, 0.32, m), 0, y, 0));
    if (i < 4) g.add(at(box(w - 0.04 - (i % 2) * 0.25, 0.26, 0.22, books), -(i % 2) * 0.12, y + 0.14, 0));
  }
  return g;
}

function bed(w = 1.6, l = 2.05) {
  const g = new THREE.Group();
  g.add(at(rbox(w + 0.08, 0.3, l + 0.06, 0.02, woodM(0x8a6a4c)), 0, 0.2, 0));
  g.add(at(rbox(w + 0.08, 1.0, 0.08, 0.03, fabric(0x8c8f98)), 0, 0.5, -l / 2));
  g.add(at(rbox(w, 0.22, l - 0.04, 0.06, fabric(0xf2f0ea)), 0, 0.46, 0.02));
  g.add(at(rbox(w + 0.02, 0.08, l * 0.62, 0.035, fabric(0x6e7f98)), 0, 0.6, l * 0.19));
  for (const sx of [-1, 1]) g.add(at(rbox(w / 2 - 0.08, 0.14, 0.38, 0.06, fabric(0xfbfaf6)), sx * (w / 4), 0.64, -l / 2 + 0.3));
  return g;
}

function nightstand() {
  const g = new THREE.Group();
  g.add(at(rbox(0.45, 0.5, 0.4, 0.01, woodM(0x8a6a4c)), 0, 0.25, 0));
  g.add(at(box(0.4, 0.002, 0.004, mat(0x6b4f36, 0.5)), 0, 0.33, 0.201));
  g.add(at(cyl(0.06, 0.08, 0.22, mat(0xd9d3c7, 0.5), 18), 0, 0.61, 0));
  g.add(at(cyl(0.1, 0.13, 0.16, mat(0xf3ede0, 0.85, 0, { side: THREE.DoubleSide }), 24, true), 0, 0.79, 0));
  return g;
}

function wardrobe(w = 1.6, h = 2.3) {
  const g = new THREE.Group();
  const m = mat(0xeeeae3, 0.45);
  g.add(at(box(w, h, 0.6, m), 0, h / 2, 0));
  const doors = Math.round(w / 0.5);
  for (let i = 0; i < doors; i++) {
    g.add(at(box(w / doors - 0.006, h - 0.02, 0.004, mat(0xf4f1ec, 0.4)), -w / 2 + ((i + 0.5) * w) / doors, h / 2, 0.302));
    g.add(at(box(0.012, 0.3, 0.02, mat(0x9ea3aa, 0.3, 0.9)), -w / 2 + ((i + (i % 2 ? 0.1 : 0.9)) * w) / doors, 1.1, 0.315));
  }
  return g;
}

function deskSet(withMonitor = true) {
  const g = new THREE.Group();
  g.add(tableModel(1.4, 0.7, 0.75, mat(0xf0ede6, 0.4), mat(0x2b2b2e, 0.4, 0.6)));
  if (withMonitor) {
    const mon = new THREE.Group();
    mon.add(at(rbox(0.62, 0.37, 0.025, 0.006, mat(0x1a1b1f, 0.3, 0.3)), 0, 0.3, 0));
    mon.add(at(box(0.6, 0.35, 0.002, new THREE.MeshStandardMaterial({ color: 0x0b0e14, emissive: 0x2a4f7a, emissiveIntensity: 0.4, roughness: 0.1 })), 0, 0.3, 0.014));
    mon.add(at(box(0.04, 0.16, 0.03, mat(0x2b2b2e, 0.4, 0.6)), 0, 0.08, -0.03));
    mon.add(at(box(0.22, 0.01, 0.16, mat(0x2b2b2e, 0.4, 0.6)), 0, 0.005, -0.02));
    g.add(at(mon, 0, 0.75, -0.2));
    g.add(at(rbox(0.42, 0.015, 0.13, 0.004, mat(0xe8e8e8, 0.5)), 0, 0.758, 0.1));
    g.add(at(rbox(0.06, 0.012, 0.1, 0.005, mat(0xe8e8e8, 0.5)), 0.32, 0.757, 0.1));
  }
  g.add(at(deskLamp(), -0.55, 0.75, -0.18));
  [0x2d4b5f, 0xc8553d].forEach((c, i) => g.add(at(rbox(0.2, 0.025, 0.28, 0.004, mat(c, 0.7)), 0.5, 0.763 + i * 0.025, -0.15)));
  const ch = chair(0x30343c);
  ch.rotation.y = Math.PI;
  g.add(at(ch, 0, 0, 0.6));
  return g;
}

/**
 * Mutfak tezgâhı (alt dolaplar, tezgâh, evye, ocak, üst dolaplar, davlumbaz). Yerel x: tezgâhın ortası 0.
 * win: pencerenin tezgâha göre yerel aralığı [a, b] — üst dolap ve davlumbaz pencerenin önüne gelmez.
 */
function kitchen(len, win = null) {
  const g = new THREE.Group();
  const front = mat(0xf2f0eb, 0.35);
  const top = mat(0x3a3b3f, 0.25, 0, { clearcoat: 0.6 });
  const n = Math.max(2, Math.floor(len / 0.6));
  const w = n * 0.6;
  const clear = (x0, x1) => !win || x1 <= win[0] + 0.01 || x0 >= win[1] - 0.01;
  g.add(at(box(w, 0.1, 0.56, mat(0x2a2b2e, 0.6)), 0, 0.05, 0));
  const stoveX = w / 2 - 0.9;
  for (let i = 0; i < n; i++) {
    const cx = -w / 2 + 0.3 + i * 0.6;
    g.add(at(rbox(0.596, 0.76, 0.56, 0.004, front), cx, 0.48, 0));
    g.add(at(box(0.2, 0.012, 0.02, mat(0x9ea3aa, 0.3, 0.9)), cx, 0.8, 0.29));
    // ocak üstünde üst dolap yerine davlumbaz; pencere önünde üst dolap yok
    if (Math.abs(cx - stoveX) > 0.31 && clear(cx - 0.3, cx + 0.3)) g.add(at(rbox(0.596, 0.7, 0.34, 0.004, front), cx, 1.85, -0.11));
  }
  g.add(at(rbox(w + 0.02, 0.04, 0.62, 0.004, top), 0, 0.88, 0.02));
  // evye (pencerenin altında) + ocak
  g.add(at(box(0.5, 0.005, 0.4, mat(0xbfc3c8, 0.2, 1)), -w / 2 + 0.6, 0.902, 0));
  g.add(at(cyl(0.012, 0.012, 0.3, mat(0xbfc3c8, 0.2, 1), 10), -w / 2 + 0.6, 1.05, -0.2));
  g.add(at(box(0.58, 0.006, 0.5, mat(0x0a0a0c, 0.05, 0, { clearcoat: 1 })), stoveX, 0.903, 0));
  for (const [x, z] of [[-0.14, -0.11], [0.14, -0.11], [-0.14, 0.11], [0.14, 0.11]]) {
    const c = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 28), mat(0x55575c, 0.4));
    c.rotation.x = -Math.PI / 2;
    g.add(at(c, stoveX + x, 0.907, z));
  }
  // tezgâh arası seramik (pencerenin altında kesilir)
  const tile = mat(0xffffff, 0.15, 0, { map: tileTex('wall') });
  const segs = win ? [[-w / 2, Math.max(-w / 2, win[0])], [Math.min(w / 2, win[1]), w / 2]] : [[-w / 2, w / 2]];
  for (const [x0, x1] of segs) if (x1 - x0 > 0.05) g.add(at(box(x1 - x0, win ? 0.0 + 0.6 : 0.6, 0.01, tile), (x0 + x1) / 2, 1.2, -0.28));
  // davlumbaz (ocak üstü)
  if (clear(stoveX - 0.3, stoveX + 0.3)) g.add(at(hood(0.6), stoveX, 1.62, -0.03));
  // tezgâh üstü: kesme tahtası, meyve kâsesi
  g.add(at(rbox(0.36, 0.02, 0.24, 0.006, woodM(0xc49a6c)), -w / 2 + 1.25, 0.91, -0.05));
  const bx = Math.min(w / 2 - 0.3, -w / 2 + 1.75);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0xf1ede4, 0.3, 0, { side: THREE.DoubleSide }));
  g.add(at(bowl, bx, 1.0, 0.0));
  for (const [x, z, c] of [[-0.03, 0.02, 0xd94841], [0.03, -0.02, 0xf2c14e], [-0.01, -0.04, 0x7bb04a]]) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), mat(c, 0.4)), bx + x, 0.94, z));
  return g;
}

function vanity() {
  const cer = mat(0xfbfbfa, 0.12, 0, { clearcoat: 0.8 });
  const v = new THREE.Group();
  v.add(at(rbox(0.8, 0.45, 0.46, 0.01, woodM(0x8a6a4c)), 0, 0.62, 0));
  v.add(at(rbox(0.82, 0.12, 0.48, 0.03, cer), 0, 0.9, 0.01));
  v.add(at(cyl(0.01, 0.01, 0.15, mat(0xd6d8dc, 0.15, 1), 10), 0, 1.02, -0.18));
  v.add(at(box(0.8, 0.7, 0.02, mat(0xffffff, 0.02, 1)), 0, 1.55, -0.22));
  return v;
}

function toilet() {
  const cer = mat(0xfbfbfa, 0.12, 0, { clearcoat: 0.8 });
  const wc = new THREE.Group();
  wc.add(at(rbox(0.38, 0.4, 0.55, 0.12, cer), 0, 0.2, 0.05));
  wc.add(at(rbox(0.38, 0.05, 0.52, 0.03, cer), 0, 0.42, 0.06));
  wc.add(at(box(0.5, 0.12, 0.16, mat(0xffffff, 0.3)), 0, 1.1, -0.26));
  return wc;
}

function shower() {
  const cer = mat(0xfbfbfa, 0.12, 0, { clearcoat: 0.8 });
  const sh = new THREE.Group();
  sh.add(at(box(0.9, 0.05, 0.9, cer), 0, 0.025, 0));
  sh.add(at(box(0.9, 2.0, 0.008, new THREE.MeshPhysicalMaterial({ color: 0xdff0f2, roughness: 0.05, transparent: true, opacity: 0.25 })), 0, 1.05, 0.45));
  sh.add(at(box(0.008, 2.0, 0.9, new THREE.MeshPhysicalMaterial({ color: 0xdff0f2, roughness: 0.05, transparent: true, opacity: 0.25 })), -0.45, 1.05, 0));
  sh.add(at(cyl(0.12, 0.12, 0.01, mat(0xd6d8dc, 0.15, 1), 24), 0, 2.05, -0.3));
  return sh;
}

function schoolDesk() {
  const g = new THREE.Group();
  g.add(tableModel(1.2, 0.5, 0.74, mat(0xd9c6a6, 0.5), mat(0x3a4a6b, 0.4, 0.5)));
  for (const sx of [-0.3, 0.3]) {
    const c = chair(0x3a4a6b);
    c.rotation.y = Math.PI;
    g.add(at(c, sx, 0, 0.45));
  }
  return g;
}

function whiteboard(w) {
  const b = new THREE.Group();
  b.add(at(box(w, 1.2, 0.03, mat(0xf8f8f6, 0.12, 0, { clearcoat: 0.8 })), 0, 0.6, 0.015));
  b.add(at(box(w + 0.06, 0.04, 0.08, mat(0x9ea3aa, 0.3, 0.9)), 0, -0.02, 0.04));
  return b;
}

function shopShelf(seed) {
  const r = rng(seed);
  const cols = [0xd94841, 0x3d7dd8, 0xf2c14e, 0x5fb36a, 0xeeeeee, 0x8a5cc7];
  const sg = new THREE.Group();
  sg.add(at(box(1.8, 1.5, 0.05, mat(0xe7e7e5, 0.5)), 0, 0.75, 0));
  for (let s = 0; s < 4; s++) {
    const y = 0.15 + s * 0.4;
    for (const side of [-1, 1]) {
      sg.add(at(box(1.8, 0.02, 0.36, mat(0xf2f2f0, 0.4)), 0, y, side * 0.2));
      for (let p = 0; p < 9; p++) sg.add(at(rbox(0.16, 0.18 + r() * 0.1, 0.25, 0.01, mat(cols[Math.floor(r() * cols.length)], 0.5)), -0.8 + p * 0.2, y + 0.12, side * 0.2));
    }
  }
  return sg;
}

function counter() {
  const c = new THREE.Group();
  c.add(at(rbox(1.6, 1.0, 0.6, 0.02, mat(0x3a3d44, 0.4, 0.2)), 0, 0.5, 0));
  c.add(at(rbox(1.66, 0.04, 0.66, 0.01, woodM(0xb79063)), 0, 1.02, 0));
  // yazar kasa
  c.add(at(rbox(0.32, 0.12, 0.3, 0.02, mat(0x2b2b2e, 0.4)), 0.45, 1.1, 0));
  c.add(at(rbox(0.26, 0.17, 0.02, 0.01, mat(0x0b0e14, 0.2, 0, { emissive: 0x2a4f7a, emissiveIntensity: 0.4 })), 0.45, 1.25, -0.08));
  return c;
}

function workbench() {
  const bench = new THREE.Group();
  bench.add(tableModel(2, 0.75, 0.9, woodM(0xb79063), mat(0x3b4f6e, 0.45, 0.6)));
  // delikli takım panosu (tezgâhın arkasında, duvara dayalı)
  bench.add(at(box(2, 0.9, 0.02, mat(0x9aa3ad, 0.6, 0.3)), 0, 1.45, -0.36));
  const r = rng(29);
  for (let i = 0; i < 14; i++) bench.add(at(box(0.03 + r() * 0.05, 0.12 + r() * 0.2, 0.02, mat([0xd94841, 0x2b2b2e, 0xf2c14e][i % 3], 0.4, 0.4)), -0.9 + i * 0.13, 1.3 + r() * 0.3, -0.34));
  return bench;
}

function machine() {
  const mach = new THREE.Group();
  mach.add(at(rbox(0.6, 1.2, 0.6, 0.03, mat(0x4f7a5a, 0.5, 0.3)), 0, 0.6, 0));
  mach.add(at(cyl(0.05, 0.05, 0.35, mat(0xbfc3c8, 0.25, 1), 16), 0, 1.4, 0.15));
  return mach;
}

function storeRack(len, seed) {
  const r = rng(seed);
  const rk = new THREE.Group();
  const orange = mat(0xe8742a, 0.5, 0.4);
  const blue = mat(0x2d4f8f, 0.5, 0.4);
  const nUp = Math.max(1, Math.round(len / 1.8));
  for (let i = 0; i <= nUp; i++) rk.add(at(box(0.08, 2.4, 0.9, blue), -len / 2 + (i * len) / nUp, 1.2, 0));
  for (const y of [0.1, 0.9, 1.7]) {
    rk.add(at(box(len, 0.06, 0.9, orange), 0, y, 0));
    for (let p = 0; p < Math.floor((len - 0.1) / 0.7); p++) rk.add(at(box(0.6, 0.5 + r() * 0.2, 0.7, mat([0xc9a26a, 0xb08a58, 0xd8c3a0][p % 3], 0.85)), -len / 2 + 0.4 + p * 0.7, y + 0.33, 0));
  }
  return rk;
}

function rug(w, d, tone) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), mat(0xffffff, 0.98, 0, { map: rugTex(tone) }));
  m.position.y = 0.006;
  m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}

// ---------------------------------------------------------------- ek ev eşyaları (katalogdan eklenir)

const steelM = () => mat(0xd6d8dc, 0.25, 0.9);
const blackM = () => mat(0x1f2024, 0.4, 0.3);
const whiteM = () => mat(0xf3f2ee, 0.45);

/** Berjer koltuk */
function armchair(color = 0x8a6f5a) {
  const g = new THREE.Group();
  const f = fabric(color);
  g.add(at(rbox(0.8, 0.2, 0.78, 0.05, f), 0, 0.3, 0));
  g.add(at(rbox(0.8, 0.62, 0.16, 0.06, f), 0, 0.62, -0.31));
  for (const sx of [-1, 1]) g.add(at(rbox(0.14, 0.36, 0.72, 0.05, f), sx * 0.33, 0.48, 0.02));
  g.add(at(rbox(0.52, 0.11, 0.56, 0.04, fabric(0xe7dccb)), 0, 0.45, 0.06));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(0.018, 0.012, 0.2, woodM(0x5a3f2a), 10), sx * 0.34, 0.1, sz * 0.32));
  return g;
}

/** Puf */
function pouf(color = 0xc58b52) {
  const g = new THREE.Group();
  g.add(at(cyl(0.24, 0.24, 0.4, fabric(color), 28), 0, 0.2, 0));
  g.add(at(cyl(0.245, 0.245, 0.02, fabric(0xf1e6d0), 28), 0, 0.395, 0));
  return g;
}

/** Armut koltuk */
function beanbag(color = 0x4f6d8a) {
  const g = new THREE.Group();
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), fabric(color));
  s.scale.set(1, 0.62, 1);
  g.add(at(s, 0, 0.26, 0.02));
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), fabric(color));
  b.scale.set(1.1, 1, 0.6);
  g.add(at(b, 0, 0.5, -0.22));
  return g;
}

/** Tekerlekli ofis koltuğu */
function officeChair() {
  const g = new THREE.Group();
  const bm = blackM();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box(0.3, 0.025, 0.04, bm);
    leg.rotation.y = -a;
    g.add(at(leg, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15));
    g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), bm), Math.cos(a) * 0.29, 0.025, Math.sin(a) * 0.29));
  }
  g.add(at(cyl(0.025, 0.025, 0.36, steelM(), 12), 0, 0.25, 0));
  g.add(at(rbox(0.5, 0.08, 0.48, 0.03, fabric(0x2b2f36)), 0, 0.47, 0));
  g.add(at(rbox(0.46, 0.55, 0.06, 0.03, fabric(0x2b2f36)), 0, 0.82, -0.23));
  for (const sx of [-1, 1]) g.add(at(rbox(0.05, 0.04, 0.3, 0.015, bm), sx * 0.27, 0.66, -0.02));
  return g;
}

/** Yuvarlak yan sehpa */
function sideTable() {
  const g = new THREE.Group();
  g.add(at(cyl(0.25, 0.25, 0.03, woodM(0x9b7653), 32), 0, 0.53, 0));
  g.add(at(cyl(0.025, 0.025, 0.5, blackM(), 10), 0, 0.27, 0));
  g.add(at(cyl(0.16, 0.18, 0.02, blackM(), 24), 0, 0.01, 0));
  g.add(at(cyl(0.05, 0.04, 0.14, mat(0x6f8f7a, 0.3, 0, { clearcoat: 0.6 }), 16), 0.06, 0.62, 0.03));
  return g;
}

/** Yemek takımı: masa ve dört sandalye */
function diningSet() {
  const dn = tableModel(1.2, 0.8, 0.75, woodM(0xb79063));
  for (const [x, z, ry] of [[-0.35, -0.55, 0], [0.35, -0.55, 0], [-0.35, 0.55, Math.PI], [0.35, 0.55, Math.PI]]) {
    const c = chair(0x6b5a48);
    c.rotation.y = ry;
    dn.add(at(c, x, 0, z));
  }
  return dn;
}

/** Bebek beşiği (parmaklıklı) */
function crib() {
  const g = new THREE.Group();
  const w = whiteM();
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(box(0.04, 0.9, 0.04, w), sx * 0.6, 0.45, sz * 0.32));
  for (const sz of [-1, 1]) {
    for (const y of [0.32, 0.86]) g.add(at(box(1.2, 0.03, 0.03, w), 0, y, sz * 0.32));
    for (let i = 1; i < 14; i++) g.add(at(cyl(0.008, 0.008, 0.54, w, 6), -0.6 + i * (1.2 / 14), 0.59, sz * 0.32));
  }
  for (const sx of [-1, 1]) g.add(at(box(0.03, 0.55, 0.64, w), sx * 0.6, 0.6, 0));
  g.add(at(rbox(1.16, 0.1, 0.6, 0.03, fabric(0xf4f1ea)), 0, 0.36, 0));
  g.add(at(rbox(0.7, 0.04, 0.5, 0.02, fabric(0xb9d3e6)), 0.15, 0.43, 0));
  return g;
}

/** Şifonyer (çekmeceli dolap) ve üstünde ayna */
function dresser() {
  const g = new THREE.Group();
  g.add(at(rbox(1.2, 0.8, 0.45, 0.01, woodM(0x8a6a4c)), 0, 0.46, 0));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
    g.add(at(box(0.57, 0.24, 0.006, woodM(0x9a7756)), -0.3 + c * 0.6, 0.2 + r * 0.26, 0.228));
    g.add(at(box(0.12, 0.015, 0.02, steelM()), -0.3 + c * 0.6, 0.27 + r * 0.26, 0.24));
  }
  for (const sx of [-1, 1]) g.add(at(box(0.04, 0.06, 0.04, woodM(0x5a3f2a)), sx * 0.55, 0.03, 0));
  g.add(at(rbox(0.8, 0.7, 0.03, 0.01, woodM(0x5a3f2a)), 0, 1.25, -0.2));
  g.add(at(box(0.72, 0.62, 0.004, mat(0xdfe6ea, 0.03, 1)), 0, 1.25, -0.183));
  return g;
}

/** Boy aynası (ayaklı) */
function floorMirror() {
  const g = new THREE.Group();
  const fr = woodM(0x6b4f36);
  const m = new THREE.Group();
  m.add(at(rbox(0.55, 1.7, 0.04, 0.015, fr), 0, 0, 0));
  m.add(at(box(0.47, 1.62, 0.004, mat(0xdfe6ea, 0.03, 1)), 0, 0, 0.022));
  m.rotation.x = -0.12;
  g.add(at(m, 0, 0.86, 0.02));
  g.add(at(box(0.04, 0.9, 0.04, fr), 0, 0.45, -0.2).rotateX(0.35));
  return g;
}

/** Ayakkabılık (kapaklı) */
function shoeCabinet() {
  const g = new THREE.Group();
  g.add(at(rbox(1.0, 1.0, 0.35, 0.01, whiteM()), 0, 0.5, 0));
  for (const sx of [-1, 1]) {
    g.add(at(box(0.49, 0.96, 0.004, mat(0xf8f7f3, 0.35)), sx * 0.25, 0.5, 0.177));
    g.add(at(box(0.012, 0.18, 0.02, steelM()), sx * 0.04, 0.78, 0.19));
  }
  g.add(at(rbox(0.3, 0.02, 0.2, 0.005, mat(0xc5a56b, 0.4)), -0.25, 1.01, 0));
  return g;
}

/** Portmanto (ayaklı askılık) ve paltolar */
function coatRack() {
  const g = new THREE.Group();
  const w = woodM(0x5a3f2a);
  g.add(at(cyl(0.02, 0.025, 1.8, w, 10), 0, 0.9, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const l = cyl(0.015, 0.015, 0.45, w, 8);
    l.rotation.set(Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9);
    g.add(at(l, Math.cos(a) * 0.17, 0.12, Math.sin(a) * 0.17));
    const h = cyl(0.01, 0.01, 0.16, w, 8);
    h.rotation.set(-Math.sin(a + 0.5) * 0.9, 0, -Math.cos(a + 0.5) * 0.9);
    g.add(at(h, Math.cos(a + 0.5) * 0.08, 1.7, Math.sin(a + 0.5) * 0.08));
  }
  [0x34495e, 0x9b4d3a].forEach((c, i) => {
    const coat = rbox(0.32, 0.85, 0.14, 0.05, fabric(c));
    g.add(at(coat, (i ? 1 : -1) * 0.12, 1.25, i ? 0.08 : -0.06));
  });
  return g;
}

/** Ön yüklemeli çamaşır makinesi */
function washer() {
  const g = new THREE.Group();
  g.add(at(rbox(0.6, 0.85, 0.6, 0.015, whiteM()), 0, 0.425, 0));
  g.add(at(cyl(0.2, 0.2, 0.03, mat(0xbfc3c8, 0.25, 0.8), 32).rotateX(Math.PI / 2), 0, 0.42, 0.3));
  g.add(at(cyl(0.16, 0.16, 0.02, new THREE.MeshPhysicalMaterial({ color: 0x9fb3c2, roughness: 0.05, transmission: 0.3, transparent: true, opacity: 0.7 }), 32).rotateX(Math.PI / 2), 0, 0.42, 0.315));
  g.add(at(box(0.56, 0.12, 0.004, mat(0xe9e9e6, 0.4)), 0, 0.77, 0.301));
  g.add(at(cyl(0.03, 0.03, 0.02, steelM(), 20).rotateX(Math.PI / 2), 0.18, 0.77, 0.31));
  g.add(at(box(0.1, 0.04, 0.003, new THREE.MeshStandardMaterial({ color: 0x0b0e14, emissive: 0x3aa0ff, emissiveIntensity: 0.5 })), 0.02, 0.77, 0.304));
  g.add(at(box(0.16, 0.05, 0.01, mat(0xdcdcd8, 0.4)), -0.17, 0.77, 0.302));
  return g;
}

/** Bulaşık makinesi (solo) */
function dishwasher() {
  const g = new THREE.Group();
  g.add(at(rbox(0.6, 0.85, 0.6, 0.015, mat(0xd9dbde, 0.3, 0.6)), 0, 0.425, 0));
  g.add(at(box(0.58, 0.1, 0.004, blackM()), 0, 0.78, 0.301));
  g.add(at(box(0.4, 0.02, 0.03, steelM()), 0, 0.7, 0.32));
  g.add(at(box(0.08, 0.025, 0.003, new THREE.MeshStandardMaterial({ color: 0x0b0e14, emissive: 0x41d77a, emissiveIntensity: 0.6 })), 0.18, 0.78, 0.304));
  return g;
}

/** Duvar piyanosu ve taburesi */
function piano() {
  const g = new THREE.Group();
  const lac = mat(0x111214, 0.12, 0, { clearcoat: 1, clearcoatRoughness: 0.05 });
  g.add(at(rbox(1.5, 1.22, 0.32, 0.01, lac), 0, 0.61 + 0.02, -0.1));
  g.add(at(rbox(1.5, 0.08, 0.32, 0.01, lac), 0, 0.74, 0.18));
  g.add(at(box(1.3, 0.025, 0.15, whiteM()), 0, 0.79, 0.19));
  for (let i = 0; i < 36; i++) if (i % 7 !== 2 && i % 7 !== 6) g.add(at(box(0.016, 0.02, 0.09, lac), -0.64 + i * (1.3 / 36) + 0.018, 0.81, 0.16));
  for (const sx of [-1, 1]) g.add(at(box(0.05, 0.7, 0.05, lac), sx * 0.7, 0.35, 0.3));
  const st = new THREE.Group();
  st.add(at(rbox(0.6, 0.06, 0.34, 0.02, lac), 0, 0.5, 0));
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) st.add(at(box(0.035, 0.47, 0.035, lac), sx * 0.26, 0.235, sz * 0.13));
  g.add(at(st, 0, 0, 0.62));
  return g;
}

/** Akvaryum ve dolabı (ışıklı) */
function aquarium() {
  const g = new THREE.Group();
  g.add(at(rbox(1.0, 0.75, 0.4, 0.01, blackM()), 0, 0.375, 0));
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x9fd7e8, roughness: 0.05, transparent: true, opacity: 0.35 });
  g.add(at(box(0.98, 0.5, 0.38, glass), 0, 1.0, 0));
  g.add(at(box(0.96, 0.42, 0.36, new THREE.MeshStandardMaterial({ color: 0x2b7fa8, emissive: 0x1d6f95, emissiveIntensity: 0.45, transparent: true, opacity: 0.55 })), 0, 0.97, 0));
  g.add(at(box(0.96, 0.05, 0.36, mat(0xd9c49a, 0.9)), 0, 0.78, 0));
  const r = rng(5);
  for (let i = 0; i < 5; i++) {
    const pl = cyl(0.008, 0.02, 0.2 + r() * 0.15, mat(0x3f8a43, 0.6), 6);
    g.add(at(pl, -0.4 + r() * 0.8, 0.9, -0.12 + r() * 0.2));
  }
  for (let i = 0; i < 4; i++) {
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: [0xff8a3d, 0xffd23f, 0xe94f64, 0x5fd3ff][i], emissive: 0x331100, roughness: 0.4 }));
    fish.scale.set(1.6, 0.8, 0.5);
    g.add(at(fish, -0.3 + i * 0.2, 0.95 + (i % 2) * 0.1, -0.05 + (i % 3) * 0.06));
  }
  g.add(at(box(1.0, 0.04, 0.4, blackM()), 0, 1.27, 0));
  return g;
}

/** Koşu bandı */
function treadmill() {
  const g = new THREE.Group();
  const bm = blackM();
  g.add(at(rbox(0.75, 0.18, 1.75, 0.03, bm), 0, 0.12, 0.1));
  g.add(at(box(0.5, 0.01, 1.5, mat(0x2a2c30, 0.9)), 0, 0.215, 0.12));
  for (const sx of [-1, 1]) g.add(at(box(0.05, 1.1, 0.06, steelM()), sx * 0.34, 0.68, -0.68).rotateX(-0.15));
  g.add(at(rbox(0.7, 0.25, 0.12, 0.03, bm), 0, 1.25, -0.82));
  g.add(at(box(0.3, 0.15, 0.004, new THREE.MeshStandardMaterial({ color: 0x0b0e14, emissive: 0x2a6fbf, emissiveIntensity: 0.5 })), 0, 1.26, -0.758));
  for (const sx of [-1, 1]) g.add(at(box(0.04, 0.04, 0.45, steelM()), sx * 0.34, 1.12, -0.55));
  return g;
}

/** Duvar rafı ve üstünde kitap / saksı */
function wallShelf() {
  const g = new THREE.Group();
  g.add(at(rbox(0.9, 0.03, 0.22, 0.005, woodM(0x9b7653)), 0, 0, 0.11));
  g.add(at(box(0.3, 0.22, 0.16, mat(0xffffff, 0.7, 0, { map: booksTex() })), -0.22, 0.125, 0.1));
  g.add(at(cyl(0.06, 0.05, 0.1, whiteM(), 16), 0.25, 0.065, 0.11));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat(0x3f7a3a, 0.6)), 0.25, 0.16, 0.11));
  return g;
}

/** Duvar aynası (yuvarlak) */
function wallMirror() {
  const g = new THREE.Group();
  g.add(at(cyl(0.36, 0.36, 0.03, mat(0xc5a56b, 0.3, 0.8), 40).rotateX(Math.PI / 2), 0, 0, 0.015));
  g.add(at(cyl(0.33, 0.33, 0.004, mat(0xdfe6ea, 0.03, 1), 40).rotateX(Math.PI / 2), 0, 0, 0.032));
  return g;
}

/** Duvara monte TV (55") */
function wallTv() {
  const g = new THREE.Group();
  g.add(at(rbox(1.23, 0.71, 0.03, 0.006, mat(0x111216, 0.25, 0.3)), 0, 0, 0.05));
  g.add(at(box(1.2, 0.68, 0.002, mat(0xffffff, 0.08, 0, { map: screenTex(), emissive: 0xffffff, emissiveMap: screenTex(), emissiveIntensity: 0.55 })), 0, 0, 0.066));
  g.add(at(box(0.3, 0.2, 0.035, blackM()), 0, 0, 0.018));
  return g;
}

// ---------------------------------------------------------------- ek eşyalar (katalog genişletmesi)

const glassM = () => mat(0xcfe3ea, 0.05, 0, { transparent: true, opacity: 0.28, depthWrite: false });
const legs4 = (g, w, d, h, m, inset = 0.05, r = 0.018) => {
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(r, r * 0.8, h, m, 10), sx * (w / 2 - inset), h / 2, sz * (d / 2 - inset)));
};

/** L köşe koltuk (sağ kol uzun) */
function cornerSofa(color = 0x6e7b88) {
  const g = new THREE.Group();
  const f = fabric(color);
  const w = 2.6;
  const d2 = 1.7;
  g.add(at(rbox(w, 0.22, 0.9, 0.05, f), 0, 0.27, 0));
  g.add(at(rbox(0.9, 0.22, d2 - 0.9, 0.05, f), w / 2 - 0.45, 0.27, 0.45 + (d2 - 0.9) / 2));
  g.add(at(rbox(w, 0.5, 0.2, 0.06, f), 0, 0.55, -0.35));
  g.add(at(rbox(0.18, 0.38, 0.9, 0.06, f), -w / 2 + 0.09, 0.38, 0));
  for (let i = 0; i < 3; i++) g.add(at(rbox(0.68, 0.13, 0.62, 0.05, f), -w / 2 + 0.55 + i * 0.7, 0.44, 0.08));
  g.add(at(rbox(0.82, 0.13, d2 - 0.25, 0.05, f), w / 2 - 0.45, 0.44, 0.45 + (d2 - 0.9) / 2 - 0.05));
  const pm = mat(0x2b2b2e, 0.4, 0.6);
  for (const [x, z] of [[-w / 2 + 0.1, -0.36], [w / 2 - 0.1, -0.36], [-w / 2 + 0.1, 0.36], [w / 2 - 0.1, d2 - 0.1], [w / 2 - 0.8, d2 - 0.1]]) g.add(at(cyl(0.02, 0.015, 0.16, pm, 10), x, 0.08, z));
  return g;
}

/** Ahşap bank (sırtsız) */
function bench(w = 1.2) {
  const g = new THREE.Group();
  const m = woodM(0x8a6a4a);
  g.add(at(rbox(w, 0.05, 0.36, 0.01, m), 0, 0.43, 0));
  for (const sx of [-1, 1]) g.add(at(box(0.05, 0.4, 0.32, m), sx * (w / 2 - 0.08), 0.2, 0));
  g.add(at(box(w - 0.2, 0.04, 0.04, m), 0, 0.12, 0));
  return g;
}

/** Sallanan sandalye */
function rockingChair(color = 0x8a5a3a) {
  const g = new THREE.Group();
  const m = woodM(color);
  for (const sx of [-1, 1]) {
    // kavisli kızak: üç eğik parça
    g.add(at(box(0.03, 0.03, 0.5, m), sx * 0.24, 0.03, 0));
    for (const sz of [-1, 1]) {
      const e = box(0.03, 0.03, 0.22, m);
      e.rotation.x = sz * 0.35;
      g.add(at(e, sx * 0.24, 0.065, sz * 0.35));
    }
    g.add(at(box(0.03, 0.42, 0.03, m), sx * 0.24, 0.24, 0.2));
    g.add(at(box(0.03, 1.0, 0.03, m), sx * 0.24, 0.5, -0.22));
    g.add(at(box(0.04, 0.03, 0.5, m), sx * 0.26, 0.66, 0));
  }
  g.add(at(rbox(0.5, 0.05, 0.48, 0.02, m), 0, 0.44, 0));
  g.add(at(rbox(0.5, 0.06, 0.46, 0.03, fabric(0xc9b38e)), 0, 0.49, 0.01));
  for (let i = 0; i < 5; i++) g.add(at(box(0.04, 0.5, 0.02, m), -0.18 + i * 0.09, 0.78, -0.22));
  g.add(at(box(0.5, 0.05, 0.03, m), 0, 1.02, -0.22));
  return g;
}

/** Oyun koltuğu */
function gamingChair(color = 0xc8323a) {
  const g = officeChair();
  const f = fabric(color);
  g.add(at(rbox(0.52, 0.85, 0.1, 0.04, f), 0, 1.02, -0.25));
  g.add(at(rbox(0.3, 0.14, 0.1, 0.04, fabric(0x1f2024)), 0, 1.33, -0.19));
  for (const sx of [-1, 1]) g.add(at(rbox(0.07, 0.6, 0.11, 0.03, fabric(0x1f2024)), sx * 0.26, 0.98, -0.24));
  return g;
}

/** Bar taburesi */
function barStool() {
  const g = new THREE.Group();
  g.add(at(cyl(0.19, 0.19, 0.05, fabric(0x3b3f46), 24), 0, 0.76, 0));
  g.add(at(cyl(0.025, 0.025, 0.7, steelM(), 12), 0, 0.4, 0));
  g.add(at(cyl(0.2, 0.22, 0.03, steelM(), 24), 0, 0.015, 0));
  g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 8, 24).rotateX(Math.PI / 2), steelM()), 0, 0.3, 0));
  return g;
}

/** Mutfak adası (tezgâh + 2 tabure) */
function kitchenIsland() {
  const g = new THREE.Group();
  g.add(at(rbox(1.6, 0.86, 0.75, 0.01, whiteM()), 0, 0.43, -0.12));
  g.add(at(rbox(1.7, 0.04, 0.95, 0.008, mat(0x2c2d31, 0.25, 0, { clearcoat: 0.6 })), 0, 0.88, -0.02));
  for (let i = 0; i < 3; i++) g.add(at(box(0.02, 0.02, 0.2, steelM()), -0.5 + i * 0.5, 0.7, 0.25));
  for (const sx of [-1, 1]) {
    const s = barStool();
    s.scale.setScalar(0.88);
    g.add(at(s, sx * 0.45, 0, 0.62));
  }
  return g;
}

/** 6 kişilik yemek takımı */
function dining6() {
  const g = new THREE.Group();
  g.add(tableModel(1.8, 0.9, 0.75, woodM(0x7d5c40)));
  for (const sx of [-1, 0, 1])
    for (const sz of [-1, 1]) {
      const c = chair(0x5a4a3c);
      c.rotation.y = sz > 0 ? Math.PI : 0;
      g.add(at(c, sx * 0.6, 0, sz * 0.66));
    }
  return g;
}

/** Yuvarlak yemek masası + 3 sandalye */
function roundDining() {
  const g = new THREE.Group();
  const top = woodM(0xa0805e);
  g.add(at(cyl(0.55, 0.55, 0.035, top, 40), 0, 0.74, 0));
  g.add(at(cyl(0.05, 0.05, 0.7, top, 16), 0, 0.37, 0));
  g.add(at(cyl(0.28, 0.3, 0.03, top, 32), 0, 0.015, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const c = chair(0xe8e2d6);
    c.rotation.y = -a - Math.PI / 2;
    g.add(at(c, Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72));
  }
  return g;
}

/** Konsol (dar duvar masası) */
function consoleTable() {
  const g = new THREE.Group();
  const m = woodM(0x5b4636);
  g.add(at(rbox(1.1, 0.04, 0.32, 0.008, m), 0, 0.8, 0));
  g.add(at(box(1.0, 0.03, 0.28, m), 0, 0.25, 0));
  legs4(g, 1.1, 0.32, 0.79, blackM(), 0.04, 0.014);
  g.add(at(cyl(0.07, 0.05, 0.25, mat(0x3f6f8a, 0.2, 0, { clearcoat: 1 }), 20), 0.35, 0.945, 0));
  return g;
}

/** Ranza */
function bunkBed() {
  const g = new THREE.Group();
  const m = woodM(0xc8a77e);
  const w = 1.0;
  const l = 2.0;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(box(0.06, 1.65, 0.06, m), sx * (w / 2 - 0.03), 0.825, sz * (l / 2 - 0.03)));
  for (const y of [0.3, 1.2]) {
    g.add(at(box(w, 0.06, l, m), 0, y, 0));
    g.add(at(rbox(w - 0.1, 0.16, l - 0.1, 0.05, fabric(0xf2efe8)), 0, y + 0.11, 0));
    g.add(at(rbox(w - 0.14, 0.05, l * 0.62, 0.03, fabric(y > 1 ? 0x4f7aa8 : 0xd36b54)), 0, y + 0.21, l * 0.17));
    g.add(at(rbox(0.5, 0.1, 0.32, 0.05, fabric(0xffffff)), 0, y + 0.24, -l / 2 + 0.25));
  }
  for (const sx of [-1, 1]) g.add(at(box(0.04, 0.2, l - 0.1, m), sx * (w / 2 - 0.03), 1.5, 0));
  for (let i = 0; i < 4; i++) g.add(at(box(0.04, 0.03, 0.3, m), w / 2 + 0.02, 0.45 + i * 0.3, l / 2 - 0.25));
  return g;
}

/** Makyaj masası (aynalı) */
function vanityTable() {
  const g = new THREE.Group();
  const m = whiteM();
  g.add(tableModel(1.0, 0.45, 0.76, m, m));
  g.add(at(box(0.4, 0.14, 0.42, m), 0.28, 0.66, 0));
  const mir = rbox(0.6, 0.8, 0.03, 0.02, mat(0xdfe8ec, 0.02, 1));
  g.add(at(mir, 0, 1.18, -0.2));
  g.add(at(pouf(0xe9c6c6), 0, 0, 0.45));
  return g;
}

/** Oyuncak sandığı */
function toyBox() {
  const g = new THREE.Group();
  g.add(at(rbox(0.8, 0.45, 0.45, 0.03, mat(0x7fb2d9, 0.6)), 0, 0.225, 0));
  g.add(at(rbox(0.82, 0.05, 0.47, 0.02, mat(0xf2c14e, 0.6)), 0, 0.47, 0));
  g.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), mat(0xe24c4b, 0.4)), 0.25, 0.58, 0.05));
  g.add(at(rbox(0.12, 0.12, 0.12, 0.02, mat(0x5fbf6a, 0.5)), -0.2, 0.555, 0));
  return g;
}

/** Bebek mama sandalyesi */
function highChair() {
  const g = new THREE.Group();
  const m = whiteM();
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const leg = box(0.035, 0.95, 0.035, m);
    leg.rotation.z = sx * 0.08;
    leg.rotation.x = -sz * 0.08;
    g.add(at(leg, sx * 0.22, 0.47, sz * 0.24));
  }
  g.add(at(rbox(0.4, 0.05, 0.38, 0.02, m), 0, 0.92, 0));
  g.add(at(rbox(0.4, 0.4, 0.04, 0.02, m), 0, 1.13, -0.18));
  g.add(at(rbox(0.46, 0.03, 0.22, 0.02, mat(0x9fd3c7, 0.5)), 0, 1.08, 0.24));
  return g;
}

/** Küp raf (3×3 bölmeli) */
function cubeShelf() {
  const g = new THREE.Group();
  const m = whiteM();
  const s = 0.36;
  for (let i = 0; i <= 3; i++) {
    g.add(at(box(3 * s + 0.02, 0.02, 0.38, m), 0, i * s + 0.01, 0));
    g.add(at(box(0.02, 3 * s, 0.38, m), -1.5 * s + i * s, 1.5 * s + 0.01, 0));
  }
  g.add(at(box(3 * s, 3 * s, 0.01, m), 0, 1.5 * s, -0.185));
  const cols = [0x6b8fb3, 0xc58b52, 0x8aa36b, 0xb35a5a];
  for (const [i, j, c] of [[0, 0, 0], [2, 1, 1], [1, 2, 2], [0, 2, 3]]) g.add(at(rbox(0.3, 0.3, 0.3, 0.02, fabric(cols[c])), -s + i * s, j * s + 0.17, 0.02));
  return g;
}

/** Camlı vitrin */
function displayCabinet() {
  const g = new THREE.Group();
  const m = woodM(0x4b3a2c);
  g.add(at(box(0.9, 1.9, 0.4, m), 0, 0.95, -0.02).translateZ(-0.0));
  const inner = box(0.82, 1.5, 0.02, mat(0xf3efe6, 0.6));
  g.add(at(inner, 0, 1.15, 0.0));
  for (const y of [0.7, 1.1, 1.5]) g.add(at(box(0.8, 0.015, 0.34, glassM()), 0, y, 0.02));
  for (const y of [0.85, 1.25, 1.62]) for (const x of [-0.25, 0, 0.25]) g.add(at(cyl(0.04, 0.035, 0.12 + (x + 0.3) * 0.1, mat(0xe9e9f0, 0.1, 0, { clearcoat: 1 }), 16), x, y - 0.14 + 0.06, 0.03));
  g.add(at(box(0.84, 1.5, 0.01, glassM()), 0, 1.15, 0.185));
  g.add(at(box(0.84, 0.4, 0.02, m), 0, 0.2, 0.19));
  return g;
}

/** Büfe / konsol dolap */
function sideboard(w = 1.6) {
  const g = new THREE.Group();
  const m = woodM(0x6a4e38);
  g.add(at(rbox(w, 0.72, 0.45, 0.01, m), 0, 0.46, 0));
  for (let i = 0; i < 4; i++) g.add(at(box(w / 4 - 0.02, 0.62, 0.01, woodM(0x7a5c44)), -w / 2 + w / 8 + (i * w) / 4, 0.46, 0.226));
  for (let i = 0; i < 4; i++) g.add(at(box(0.012, 0.1, 0.02, steelM()), -w / 2 + w / 8 + (i * w) / 4 + (i % 2 ? -0.15 : 0.15), 0.5, 0.24));
  legs4(g, w, 0.45, 0.1, blackM(), 0.06, 0.015);
  g.add(at(tableDecor(), 0, 0.82, 0));
  return g;
}

/** Çamaşır sepeti */
function laundryBasket() {
  const g = new THREE.Group();
  g.add(at(cyl(0.2, 0.17, 0.55, mat(0xcdb68e, 0.9), 24), 0, 0.275, 0));
  g.add(at(cyl(0.21, 0.21, 0.04, mat(0xb39a72, 0.9), 24), 0, 0.57, 0));
  return g;
}

/** Çöp kovası (pedallı) */
function trashBin() {
  const g = new THREE.Group();
  g.add(at(cyl(0.15, 0.14, 0.42, steelM(), 24), 0, 0.21, 0));
  g.add(at(cyl(0.155, 0.155, 0.04, steelM(), 24), 0, 0.44, 0));
  g.add(at(box(0.1, 0.02, 0.06, blackM()), 0, 0.02, 0.16));
  return g;
}

/** Ankastre olmayan set üstü ocaklı fırın */
function range() {
  const g = new THREE.Group();
  g.add(at(rbox(0.6, 0.85, 0.6, 0.01, whiteM()), 0, 0.425, 0));
  g.add(at(box(0.6, 0.02, 0.6, blackM()), 0, 0.86, 0));
  for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) g.add(at(cyl(0.08, 0.08, 0.02, mat(0x2a2b2e, 0.5, 0.4), 20), x, 0.875, z));
  g.add(at(box(0.5, 0.36, 0.01, mat(0x1b1c1f, 0.1, 0, { clearcoat: 1 })), 0, 0.42, 0.301));
  g.add(at(box(0.44, 0.02, 0.03, steelM()), 0, 0.66, 0.32));
  for (let i = 0; i < 4; i++) g.add(at(cyl(0.02, 0.02, 0.03, blackM(), 12).rotateX(Math.PI / 2), -0.2 + i * 0.13, 0.78, 0.31));
  return g;
}

/** Çamaşır kurutma makinesi */
function dryer() {
  const g = washer();
  g.traverse((o) => {
    if (o.isMesh && o.geometry?.type === 'TorusGeometry') o.material = mat(0x9aa3ab, 0.3, 0.7);
  });
  g.add(at(box(0.18, 0.05, 0.01, mat(0x2f6fdc, 0.4, 0, { emissive: 0x2f6fdc, emissiveIntensity: 0.6 })), 0.15, 0.78, 0.301));
  return g;
}

/** Derin dondurucu (sandık tipi) */
function chestFreezer() {
  const g = new THREE.Group();
  g.add(at(rbox(1.0, 0.85, 0.62, 0.02, whiteM()), 0, 0.425, 0));
  g.add(at(box(0.98, 0.02, 0.6, mat(0xe6e6e2, 0.4)), 0, 0.86, 0));
  g.add(at(box(0.3, 0.03, 0.03, mat(0x9ea3aa, 0.3, 0.8)), 0, 0.82, 0.32));
  return g;
}

/** Salon tipi klima */
function floorAC() {
  const g = new THREE.Group();
  g.add(at(rbox(0.5, 1.75, 0.3, 0.06, whiteM()), 0, 0.875, 0));
  for (let i = 0; i < 6; i++) g.add(at(box(0.4, 0.012, 0.02, mat(0xb9bdc2, 0.5)), 0, 1.35 + i * 0.05, 0.155));
  g.add(at(box(0.12, 0.05, 0.01, mat(0x5bd1ff, 0.3, 0, { emissive: 0x5bd1ff, emissiveIntensity: 0.8 })), 0, 1.15, 0.152));
  return g;
}

/** Ayaklı vantilatör */
function standFan() {
  const g = new THREE.Group();
  g.add(at(cyl(0.18, 0.2, 0.04, blackM(), 24), 0, 0.02, 0));
  g.add(at(cyl(0.015, 0.015, 1.05, steelM(), 10), 0, 0.55, 0));
  g.add(at(box(0.1, 0.12, 0.14, whiteM()), 0, 1.1, -0.04));
  const cage = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.008, 6, 32), steelM());
  g.add(at(cage, 0, 1.2, 0.06));
  for (let i = 0; i < 3; i++) {
    const b = box(0.08, 0.18, 0.005, mat(0xdfe6ea, 0.3, 0, { transparent: true, opacity: 0.7 }));
    b.rotation.z = (i / 3) * Math.PI * 2;
    b.position.set(Math.sin((i / 3) * Math.PI * 2) * -0.1, 1.2 + Math.cos((i / 3) * Math.PI * 2) * 0.1, 0.06);
    g.add(b);
  }
  g.add(at(cyl(0.03, 0.03, 0.04, whiteM(), 12).rotateX(Math.PI / 2), 0, 1.2, 0.07));
  return g;
}

/** Hava temizleyici */
function airPurifier() {
  const g = new THREE.Group();
  g.add(at(cyl(0.14, 0.14, 0.6, whiteM(), 32), 0, 0.3, 0));
  g.add(at(cyl(0.142, 0.142, 0.35, mat(0xb8bcc2, 0.8), 32, true), 0, 0.22, 0));
  g.add(at(cyl(0.1, 0.1, 0.01, mat(0x6fe0a0, 0.3, 0, { emissive: 0x6fe0a0, emissiveIntensity: 0.5 }), 24), 0, 0.605, 0));
  return g;
}

/** Elektrikli şömine (duvara dayalı) */
function fireplace() {
  const g = new THREE.Group();
  const m = mat(0xece7df, 0.8);
  g.add(at(rbox(1.3, 1.05, 0.32, 0.01, m), 0, 0.525, 0));
  g.add(at(box(1.45, 0.06, 0.38, woodM(0x5b4636)), 0, 1.08, 0.02));
  g.add(at(box(0.8, 0.45, 0.02, mat(0x101012, 0.2)), 0, 0.42, 0.155));
  const fl = box(0.7, 0.2, 0.01, mat(0xff8a3c, 0.5, 0, { emissive: 0xff7a2a, emissiveIntensity: 1.6 }));
  fl.userData.noShadow = true;
  g.add(at(fl, 0, 0.3, 0.165));
  return g;
}

/** Robot süpürge (yerde, istasyonuyla) */
function robotVacuum() {
  const g = new THREE.Group();
  g.add(at(cyl(0.17, 0.17, 0.09, mat(0x2a2c31, 0.35, 0.2), 32), 0, 0.045, 0.15));
  g.add(at(cyl(0.04, 0.04, 0.02, mat(0x5bd1ff, 0.3, 0, { emissive: 0x5bd1ff, emissiveIntensity: 0.7 }), 16), 0, 0.1, 0.15));
  g.add(at(rbox(0.3, 0.12, 0.12, 0.02, mat(0xf0f0ee, 0.5)), 0, 0.06, -0.08));
  return g;
}

/** Gitar ve ayağı */
function guitar() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), woodM(0xb06a2c));
  body.scale.set(1, 1.25, 0.25);
  g.add(at(body, 0, 0.36, 0));
  const up = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), woodM(0xb06a2c));
  up.scale.set(1, 1.1, 0.25);
  g.add(at(up, 0, 0.62, 0));
  g.add(at(cyl(0.05, 0.05, 0.02, blackM(), 20).rotateX(Math.PI / 2), 0, 0.5, 0.05));
  g.add(at(box(0.05, 0.55, 0.03, woodM(0x3b2a1e)), 0, 1.0, 0));
  g.add(at(box(0.08, 0.16, 0.03, woodM(0x3b2a1e)), 0, 1.33, 0));
  for (const sx of [-1, 1]) {
    const l = cyl(0.008, 0.008, 0.6, blackM(), 8);
    l.rotation.z = sx * 0.3;
    g.add(at(l, sx * 0.1, 0.28, -0.08));
  }
  g.rotation.x = -0.12;
  const w = new THREE.Group();
  w.add(g);
  return w;
}

/** Kondisyon bisikleti */
function exerciseBike() {
  const g = new THREE.Group();
  const m = blackM();
  g.add(at(box(0.5, 0.04, 0.08, m), 0, 0.02, -0.45));
  g.add(at(box(0.5, 0.04, 0.08, m), 0, 0.02, 0.4));
  g.add(at(box(0.08, 0.06, 0.9, m), 0, 0.06, 0));
  g.add(at(cyl(0.22, 0.22, 0.05, mat(0x9ea3aa, 0.3, 0.8), 32).rotateZ(Math.PI / 2), 0, 0.34, 0.3));
  const post = box(0.06, 0.7, 0.06, m);
  post.rotation.x = -0.35;
  g.add(at(post, 0, 0.42, -0.12));
  g.add(at(rbox(0.22, 0.06, 0.3, 0.03, fabric(0x1f2024)), 0, 0.82, -0.22));
  const bar = box(0.05, 0.75, 0.05, m);
  bar.rotation.x = 0.3;
  g.add(at(bar, 0, 0.55, 0.4));
  g.add(at(box(0.5, 0.04, 0.04, m), 0, 0.92, 0.5));
  g.add(at(box(0.2, 0.12, 0.03, mat(0x111214, 0.2, 0, { emissive: 0x3fbf7f, emissiveIntensity: 0.25 })), 0, 0.98, 0.48));
  return g;
}

/** Hoparlör kolonu */
function speakerTower() {
  const g = new THREE.Group();
  g.add(at(rbox(0.22, 1.0, 0.3, 0.02, woodM(0x2a2320)), 0, 0.52, 0));
  for (const [y, r] of [[0.85, 0.035], [0.65, 0.08], [0.4, 0.08]]) g.add(at(cyl(r, r, 0.02, blackM(), 24).rotateX(Math.PI / 2), 0, y, 0.15));
  legs4(g, 0.22, 0.3, 0.03, steelM(), 0.03, 0.012);
  return g;
}

/** Yazıcı ve küçük dolap */
function printerCabinet() {
  const g = new THREE.Group();
  g.add(at(rbox(0.5, 0.6, 0.45, 0.01, whiteM()), 0, 0.3, 0));
  g.add(at(rbox(0.44, 0.22, 0.36, 0.02, mat(0x2b2d33, 0.5)), 0, 0.71, 0));
  g.add(at(box(0.3, 0.01, 0.12, whiteM()), 0, 0.83, 0.12));
  g.add(at(box(0.05, 0.03, 0.01, mat(0x4fe08a, 0.3, 0, { emissive: 0x4fe08a, emissiveIntensity: 0.7 })), 0.15, 0.78, 0.181));
  return g;
}

/** Yoga / spor matı (halı gibi yerde) */
function yogaMat() {
  const g = new THREE.Group();
  const m = rbox(0.62, 0.008, 1.8, 0.004, mat(0x5b8fb8, 0.85));
  m.receiveShadow = true;
  g.add(at(m, 0, 0.004, 0));
  return g;
}

/** Duvar dolabı (asma) */
function wallCabinet() {
  const g = new THREE.Group();
  g.add(at(rbox(0.8, 0.6, 0.32, 0.01, whiteM()), 0, 0, 0.16));
  g.add(at(box(0.004, 0.56, 0.01, mat(0xd8d8d4, 0.6)), 0, 0, 0.325));
  for (const sx of [-1, 1]) g.add(at(box(0.012, 0.12, 0.02, steelM()), sx * 0.05, -0.18, 0.335));
  return g;
}

/** Duvar askılığı (kancalı) */
function wallHooks() {
  const g = new THREE.Group();
  g.add(at(rbox(0.7, 0.1, 0.025, 0.01, woodM(0x8a6a4a)), 0, 0, 0.0125));
  for (let i = 0; i < 4; i++) {
    const h = cyl(0.012, 0.012, 0.08, steelM(), 8);
    h.rotation.x = Math.PI / 2 - 0.4;
    g.add(at(h, -0.24 + i * 0.16, 0.0, 0.06));
  }
  g.add(at(rbox(0.32, 0.5, 0.1, 0.05, fabric(0x5a6b7d)), -0.08, -0.25, 0.09));
  return g;
}

/** Duvar apliği (yanan) */
function sconce() {
  const g = new THREE.Group();
  g.add(at(cyl(0.05, 0.05, 0.02, steelM(), 16).rotateX(Math.PI / 2), 0, 0, 0.01));
  g.add(at(cyl(0.012, 0.012, 0.1, steelM(), 8).rotateX(Math.PI / 2), 0, 0, 0.06));
  const sh = cyl(0.08, 0.06, 0.14, mat(0xfff3dc, 0.6, 0, { emissive: 0xffd9a0, emissiveIntensity: 0.9, side: THREE.DoubleSide }), 20, true);
  sh.userData.noShadow = true;
  g.add(at(sh, 0, 0.03, 0.12));
  return g;
}

/** Mantar pano */
function corkBoard() {
  const g = new THREE.Group();
  g.add(at(box(0.9, 0.6, 0.02, woodM(0x6b4e36)), 0, 0, 0.01));
  g.add(at(box(0.84, 0.54, 0.01, mat(0xc59a62, 0.95)), 0, 0, 0.022));
  const cols = [0xfff27a, 0x8fd3ff, 0xffa3c4, 0xb6f29a];
  for (let i = 0; i < 5; i++) {
    const n = box(0.12, 0.12, 0.002, mat(cols[i % 4], 0.8));
    n.rotation.z = (i - 2) * 0.08;
    g.add(at(n, -0.3 + i * 0.15, (i % 2 ? 0.1 : -0.08), 0.029));
  }
  return g;
}

/**
 * Eşya kataloğu: Mekân önizlemesinde "Eşya ekle" ile odaya konabilen modeller.
 * type: 'floor' (zemin), 'rug' (halı), 'wall' (duvar: y/h duvarda kapladığı aralık, my takılma yüksekliği, w genişlik).
 * back: true ise arkası duvara yaslanarak yerleşir.
 */
export const FURNITURE_CATALOG = [
  { cat: 'Oturma', kind: 'sofa', label: 'Üçlü kanepe', icon: '🛋️', type: 'floor', back: true, make: () => sofa(2.1) },
  { cat: 'Oturma', kind: 'loveseat', label: 'İkili kanepe', icon: '🛋️', type: 'floor', back: true, make: () => sofa(1.5, 0x5f6f62) },
  { cat: 'Oturma', kind: 'armchair', label: 'Berjer koltuk', icon: '💺', type: 'floor', make: () => armchair() },
  { cat: 'Oturma', kind: 'pouf', label: 'Puf', icon: '🟠', type: 'floor', make: () => pouf() },
  { cat: 'Oturma', kind: 'beanbag', label: 'Armut koltuk', icon: '🫘', type: 'floor', make: () => beanbag() },
  { cat: 'Masa ve sandalye', kind: 'coffee', label: 'Orta sehpa', icon: '🟫', type: 'floor', make: () => tableModel(1.1, 0.6, 0.4, woodM(0x7a5a3e)) },
  { cat: 'Masa ve sandalye', kind: 'side', label: 'Yan sehpa', icon: '⚪', type: 'floor', make: () => sideTable() },
  { cat: 'Masa ve sandalye', kind: 'dining', label: 'Yemek takımı (4 kişilik)', icon: '🍽️', type: 'floor', make: () => diningSet() },
  { cat: 'Masa ve sandalye', kind: 'chair', label: 'Sandalye', icon: '🪑', type: 'floor', make: () => chair(0x6b5a48) },
  { cat: 'Masa ve sandalye', kind: 'desk', label: 'Çalışma masası', icon: '🖥️', type: 'floor', back: true, make: () => deskSet(true) },
  { cat: 'Masa ve sandalye', kind: 'office', label: 'Ofis koltuğu', icon: '🪑', type: 'floor', make: () => officeChair() },
  { cat: 'Yatak odası', kind: 'bed2', label: 'Çift kişilik yatak', icon: '🛏️', type: 'floor', back: true, make: () => bed(1.6) },
  { cat: 'Yatak odası', kind: 'bed1', label: 'Tek kişilik yatak', icon: '🛏️', type: 'floor', back: true, make: () => bed(0.9, 2.0) },
  { cat: 'Yatak odası', kind: 'crib', label: 'Bebek beşiği', icon: '👶', type: 'floor', back: true, make: () => crib() },
  { cat: 'Yatak odası', kind: 'nightstand', label: 'Komodin', icon: '🗄️', type: 'floor', back: true, make: () => nightstand() },
  { cat: 'Yatak odası', kind: 'dresser', label: 'Şifonyer', icon: '🗄️', type: 'floor', back: true, make: () => dresser() },
  { cat: 'Yatak odası', kind: 'wardrobe', label: 'Gardırop', icon: '🚪', type: 'floor', back: true, make: () => wardrobe(1.6) },
  { cat: 'Yatak odası', kind: 'mirror', label: 'Boy aynası', icon: '🪞', type: 'floor', back: true, make: () => floorMirror() },
  { cat: 'Depolama', kind: 'bookcase', label: 'Kitaplık', icon: '📚', type: 'floor', back: true, make: () => shelf(0.9, 1.9) },
  { cat: 'Depolama', kind: 'tvunit', label: 'TV ünitesi', icon: '📺', type: 'floor', back: true, make: () => tvUnit(1.6) },
  { cat: 'Depolama', kind: 'shoes', label: 'Ayakkabılık', icon: '👟', type: 'floor', back: true, make: () => shoeCabinet() },
  { cat: 'Depolama', kind: 'coat', label: 'Portmanto', icon: '🧥', type: 'floor', make: () => coatRack() },
  { cat: 'Beyaz eşya', kind: 'fridge', label: 'Buzdolabı', icon: '🧊', type: 'floor', back: true, make: () => fridge() },
  { cat: 'Beyaz eşya', kind: 'washer', label: 'Çamaşır makinesi', icon: '🫧', type: 'floor', back: true, make: () => washer() },
  { cat: 'Beyaz eşya', kind: 'dishwasher', label: 'Bulaşık makinesi', icon: '🍽️', type: 'floor', back: true, make: () => dishwasher() },
  { cat: 'Hobi ve dekor', kind: 'piano', label: 'Piyano', icon: '🎹', type: 'floor', back: true, make: () => piano() },
  { cat: 'Hobi ve dekor', kind: 'aquarium', label: 'Akvaryum', icon: '🐠', type: 'floor', back: true, make: () => aquarium() },
  { cat: 'Hobi ve dekor', kind: 'treadmill', label: 'Koşu bandı', icon: '🏃', type: 'floor', make: () => treadmill() },
  { cat: 'Hobi ve dekor', kind: 'lamp', label: 'Lambader', icon: '💡', type: 'floor', make: () => floorLamp() },
  { cat: 'Hobi ve dekor', kind: 'plant', label: 'Saksı bitkisi', icon: '🪴', type: 'floor', make: () => plant(1.1) },
  { cat: 'Hobi ve dekor', kind: 'rug', label: 'Halı', icon: '🟥', type: 'rug', make: () => rug(2, 1.4, 'red') },
  { cat: 'Duvar', kind: 'art', label: 'Tablo', icon: '🖼️', type: 'wall', w: 0.55, h: 0.75, y: 1.17, my: 1.55, make: () => wallArt(0.55, 0.75, 4) },
  { cat: 'Duvar', kind: 'clock', label: 'Duvar saati', icon: '🕒', type: 'wall', w: 0.34, h: 0.34, y: 1.59, my: 1.75, make: () => wallClock() },
  { cat: 'Duvar', kind: 'wshelf', label: 'Duvar rafı', icon: '📏', type: 'wall', w: 0.9, h: 0.3, y: 1.4, my: 1.4, make: () => wallShelf() },
  { cat: 'Duvar', kind: 'wmirror', label: 'Ayna', icon: '🪞', type: 'wall', w: 0.72, h: 0.72, y: 1.19, my: 1.55, make: () => wallMirror() },
  { cat: 'Duvar', kind: 'wtv', label: 'Duvara monte TV', icon: '📺', type: 'wall', w: 1.23, h: 0.71, y: 0.945, my: 1.3, make: () => wallTv() },
  { cat: 'Oturma', kind: 'corner', label: 'Köşe koltuk', icon: '🛋️', type: 'floor', back: true, make: () => cornerSofa() },
  { cat: 'Oturma', kind: 'bench', label: 'Bank', icon: '🪵', type: 'floor', make: () => bench() },
  { cat: 'Oturma', kind: 'rocking', label: 'Sallanan sandalye', icon: '🪑', type: 'floor', make: () => rockingChair() },
  { cat: 'Masa ve sandalye', kind: 'dining6', label: 'Yemek takımı (6 kişilik)', icon: '🍽️', type: 'floor', make: () => dining6() },
  { cat: 'Masa ve sandalye', kind: 'round', label: 'Yuvarlak yemek masası', icon: '⭕', type: 'floor', make: () => roundDining() },
  { cat: 'Masa ve sandalye', kind: 'island', label: 'Mutfak adası', icon: '🏝️', type: 'floor', make: () => kitchenIsland() },
  { cat: 'Masa ve sandalye', kind: 'stool', label: 'Bar taburesi', icon: '🪑', type: 'floor', make: () => barStool() },
  { cat: 'Masa ve sandalye', kind: 'console', label: 'Konsol', icon: '🟫', type: 'floor', back: true, make: () => consoleTable() },
  { cat: 'Yatak odası', kind: 'bunk', label: 'Ranza', icon: '🛏️', type: 'floor', back: true, make: () => bunkBed() },
  { cat: 'Yatak odası', kind: 'vanityt', label: 'Makyaj masası', icon: '💄', type: 'floor', back: true, make: () => vanityTable() },
  { cat: 'Çocuk', kind: 'toybox', label: 'Oyuncak sandığı', icon: '🧸', type: 'floor', back: true, make: () => toyBox() },
  { cat: 'Çocuk', kind: 'highchair', label: 'Mama sandalyesi', icon: '👶', type: 'floor', make: () => highChair() },
  { cat: 'Depolama', kind: 'cube', label: 'Küp raf', icon: '🔲', type: 'floor', back: true, make: () => cubeShelf() },
  { cat: 'Depolama', kind: 'vitrine', label: 'Camlı vitrin', icon: '🗄️', type: 'floor', back: true, make: () => displayCabinet() },
  { cat: 'Depolama', kind: 'sideboard', label: 'Büfe', icon: '🗄️', type: 'floor', back: true, make: () => sideboard() },
  { cat: 'Depolama', kind: 'basket', label: 'Çamaşır sepeti', icon: '🧺', type: 'floor', make: () => laundryBasket() },
  { cat: 'Depolama', kind: 'bin', label: 'Çöp kovası', icon: '🗑️', type: 'floor', make: () => trashBin() },
  { cat: 'Beyaz eşya', kind: 'range', label: 'Ocaklı fırın', icon: '🔥', type: 'floor', back: true, make: () => range() },
  { cat: 'Beyaz eşya', kind: 'dryer', label: 'Kurutma makinesi', icon: '🌀', type: 'floor', back: true, make: () => dryer() },
  { cat: 'Beyaz eşya', kind: 'freezer', label: 'Derin dondurucu', icon: '❄️', type: 'floor', back: true, make: () => chestFreezer() },
  { cat: 'Elektrikli cihazlar', kind: 'floorac', label: 'Salon tipi klima', icon: '🌬️', type: 'floor', back: true, make: () => floorAC() },
  { cat: 'Elektrikli cihazlar', kind: 'fan', label: 'Ayaklı vantilatör', icon: '🌀', type: 'floor', make: () => standFan() },
  { cat: 'Elektrikli cihazlar', kind: 'purifier', label: 'Hava temizleyici', icon: '💨', type: 'floor', make: () => airPurifier() },
  { cat: 'Elektrikli cihazlar', kind: 'fireplace', label: 'Elektrikli şömine', icon: '🔥', type: 'floor', back: true, make: () => fireplace() },
  { cat: 'Elektrikli cihazlar', kind: 'robovac', label: 'Robot süpürge', icon: '🤖', type: 'floor', back: true, make: () => robotVacuum() },
  { cat: 'Elektrikli cihazlar', kind: 'speaker', label: 'Hoparlör kolonu', icon: '🔊', type: 'floor', make: () => speakerTower() },
  { cat: 'Elektrikli cihazlar', kind: 'printer', label: 'Yazıcı dolabı', icon: '🖨️', type: 'floor', back: true, make: () => printerCabinet() },
  { cat: 'Hobi ve dekor', kind: 'guitar', label: 'Gitar', icon: '🎸', type: 'floor', make: () => guitar() },
  { cat: 'Hobi ve dekor', kind: 'bike', label: 'Kondisyon bisikleti', icon: '🚴', type: 'floor', make: () => exerciseBike() },
  { cat: 'Hobi ve dekor', kind: 'gaming', label: 'Oyun koltuğu', icon: '🎮', type: 'floor', make: () => gamingChair() },
  { cat: 'Hobi ve dekor', kind: 'yoga', label: 'Spor matı', icon: '🧘', type: 'rug', make: () => yogaMat() },
  { cat: 'Hobi ve dekor', kind: 'rugblue', label: 'Mavi halı', icon: '🟦', type: 'rug', make: () => rug(2.4, 1.7, 'blue') },
  { cat: 'Hobi ve dekor', kind: 'ruggrey', label: 'Gri halı', icon: '⬜', type: 'rug', make: () => rug(1.6, 1.1, 'grey') },
  { cat: 'Duvar', kind: 'wcab', label: 'Duvar dolabı', icon: '🗄️', type: 'wall', w: 0.8, h: 0.6, y: 1.5, my: 1.8, make: () => wallCabinet() },
  { cat: 'Duvar', kind: 'hooks', label: 'Duvar askılığı', icon: '🧥', type: 'wall', w: 0.7, h: 0.55, y: 1.25, my: 1.75, make: () => wallHooks() },
  { cat: 'Duvar', kind: 'sconce', label: 'Duvar apliği', icon: '💡', type: 'wall', w: 0.18, h: 0.2, y: 1.6, my: 1.7, make: () => sconce() },
  { cat: 'Duvar', kind: 'cork', label: 'Mantar pano', icon: '📌', type: 'wall', w: 0.9, h: 0.6, y: 1.2, my: 1.5, make: () => corkBoard() },
  { cat: 'Duvar', kind: 'art2', label: 'Tablo (büyük)', icon: '🖼️', type: 'wall', w: 1.0, h: 0.7, y: 1.2, my: 1.55, make: () => wallArt(1.0, 0.7, 7) },
];

/** Katalogdan bir eşya oluştur (yerleşim resolveLayout / findSpot ile yapılır) */
export function catalogItem(kind, id, L, W) {
  const c = FURNITURE_CATALOG.find((e) => e.kind === kind);
  if (!c) return null;
  const obj = shadowy(c.make());
  if (c.type === 'wall') return { id, kind, label: c.label, type: 'wall', obj, face: 'E', along: 0, y: c.y, w: c.w, h: c.h, my: c.my, added: true };
  const b = new THREE.Box3().setFromObject(obj);
  const box = { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, h: Math.max(0.01, b.max.y) };
  const it = { id, kind, label: c.label, type: c.type, obj, box, x: 0, z: 0, ry: 0, added: true };
  if (c.back) {
    // arkası arka duvara (N) yaslı başlar; yer yoksa findSpot başka duvar / boş yer arar
    it.z = -W / 2 - box.z0;
  }
  return it;
}

/**
 * Mekân türüne göre mobilya (LUX_PRESETS anahtarları). Her eşya ayrı ve taşınabilir bir parçadır:
 * { id, label, type: 'floor' | 'rug' | 'wall', obj, x, z, ry | face, along, y, w, h, fixed? }.
 * Zemin eşyalarının box'ı (dönüşsüz yerel ayak izi + yükseklik) burada ölçülür; yerleşim room-layout.js'te çözülür.
 * Arkası −z yönündedir: duvara dayalı eşya o duvara FACE_RY dönüşüyle bakar.
 */
export function furnishItems(room, L, W, H = 2.8) {
  const items = [];
  const fit = (w, d) => L >= w && W >= d;
  const win = windowFor(room, L, H);
  const winC = (win.x0 + win.x1) / 2;
  const winW = win.x1 - win.x0;
  const measure = (obj) => {
    const b = new THREE.Box3().setFromObject(obj);
    return { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, h: Math.max(0.01, b.max.y) };
  };
  /** zemin eşyası; wall verilirse arkası o duvara yaslanır (along: duvar boyunca konum) */
  const put = (id, label, obj, { x = 0, z = 0, ry = 0, wall = null, along = 0, off = 0, type = 'floor', fixed = false } = {}) => {
    const box = measure(obj);
    const it = { id, label, type, obj, box, x, z, ry, fixed };
    if (wall) {
      it.ry = FACE_RY[wall];
      const fp = footprint(it, 0, 0, it.ry);
      if (wall === 'N') Object.assign(it, { x: along, z: -W / 2 - fp.z0 + off });
      if (wall === 'S') Object.assign(it, { x: along, z: W / 2 - fp.z1 - off });
      if (wall === 'W') Object.assign(it, { x: -L / 2 - fp.x0 + off, z: along });
      if (wall === 'E') Object.assign(it, { x: L / 2 - fp.x1 - off, z: along });
    }
    items.push(it);
    return it;
  };
  /** duvar eşyası: y/h duvardaki kapladığı yükseklik aralığı, my nesnenin takılma yüksekliği (orijini) */
  const hang = (id, label, obj, face, along, y, w, h, my = y) => items.push({ id, label, type: 'wall', obj, face, along, y, w, h, my });
  const rad = () => {
    const w = Math.max(0.6, Math.min(1.4, winW - 0.2));
    hang('radiator', 'Radyatör', radiator(w, 0.55), 'N', winC, 0, w + 0.12, 0.72, 0);
    // radyatör pencerenin altında kalır; önüne denizlikten alçak eşya (kanepe, masa) gelebilir
    Object.assign(items[items.length - 1], { blockH: 0.9, anchor: true });
  };
  const art = (seed, face, along, y = 1.55, w = 0.55, h = 0.75, frame) => hang(`art${seed}`, 'Tablo', wallArt(w, h, seed, frame), face, along, y - h / 2, w, h, y);
  const clock = (face, along) => hang('clock', 'Duvar saati', wallClock(), face, along, 1.59, 0.34, 0.34, 1.75);

  if (room === 'living') {
    const sw = Math.min(2.4, L - 1.6);
    if (fit(3, 3)) {
      put('rug', 'Halı', rug(Math.min(3, L - 1.2), Math.min(2, W - 1.6), 'grey'), { x: 0.2, z: 0.1, type: 'rug' });
      put('sofa', 'Kanepe', sofa(sw), { wall: 'N', along: 0.2, off: 0.05 });
      const tbl = tableModel(1.1, 0.6, 0.4, woodM(0x7a5a3e));
      tbl.add(at(tableDecor(), 0, 0.4, 0));
      put('table', 'Sehpa', tbl, { x: 0.2, z: 0.05 });
      put('tv', 'TV ünitesi', tvUnit(Math.min(1.8, L - 2)), { wall: 'S', along: 0.6 });
      put('lamp', 'Lambader', floorLamp(), { x: 0.2 - sw / 2 - 0.35, z: -W / 2 + 0.35 });
      if (fit(4, 3.4)) clock('E', W / 2 - 0.55);
    }
    rad();
    if (W >= 3) art(1, 'W', -W / 2 + Math.max(0.9, (W - 2.2) / 2));
    if (fit(3.5, 3)) put('plant', 'Saksı bitkisi', plant(1.3), { x: L / 2 - 0.35, z: -W / 2 + 0.35 });
    if (fit(4, 3.4)) put('shelf', 'Kitaplık', shelf(0.9, 2), { wall: 'E', along: -0.1 });
  } else if (room === 'child') {
    if (fit(3, 3)) put('bed', 'Tek kişilik yatak', bed(0.9, 1.95), { wall: 'E', along: -W / 2 + 1.1 });
    if (fit(3, 2.5)) put('desk', 'Çalışma masası', deskSet(false), { wall: 'N', along: -L / 2 + 1.2 });
    put('rug', 'Halı', rug(1.6, 1.2, 'blue'), { x: 0, z: 0.3, type: 'rug' });
    if (fit(3.5, 3)) put('shelf', 'Kitaplık', shelf(0.8, 1.6), { wall: 'W', along: -0.2 });
    rad();
    if (fit(3, 3)) art(2, 'E', W / 2 - 0.9, 1.5, 0.5, 0.5, 0xd9b48a);
  } else if (room === 'corridor') {
    put('rug', 'Yolluk', rug(Math.min(L - 0.8, 3), 0.8, 'red'), { x: 0, z: 0, type: 'rug' });
    if (fit(2, 1.6)) put('plant', 'Saksı bitkisi', plant(1.2), { x: L / 2 - 0.35, z: -W / 2 + 0.35 });
    put('console', 'Konsol', tableModel(1.1, 0.35, 0.8, woodM(0x8a6a4c)), { wall: 'N', along: 0.3 });
    art(3, 'N', 0.3, 1.45, 0.9, 0.6);
  } else if (room === 'bed') {
    // yatak başı sağ duvarda (pencerenin önünü kapatmaz), komodinler yatakla birlikte taşınır
    if (fit(2.6, 2.6)) {
      const bw = Math.min(1.6, Math.max(1.2, W - 1.6));
      const bg = bed(bw);
      // dar odada tek komodin (pencereden uzak yanda)
      for (const sx of W >= 3.6 ? [-1, 1] : [1]) bg.add(at(nightstand(), sx * (bw / 2 + 0.3), 0, -0.82));
      put('bed', W >= 3.6 ? 'Yatak ve komodinler' : 'Yatak ve komodin', bg, { wall: 'E', along: W >= 3.6 ? -0.05 : 0.05 });
      put('rug', 'Halı', rug(1.4, 2.2, 'grey'), { x: L / 2 - 2.4, z: -0.05, type: 'rug' });
      art(2, 'E', -0.05, 1.65, 0.9, 0.5);
    }
    if (fit(3.6, 3.4)) put('wardrobe', 'Gardırop', wardrobe(Math.min(1.8, W - 2.2)), { wall: 'W', along: -W / 2 + Math.min(1.8, W - 2.2) / 2 + 0.1 });
  } else if (room === 'kitchen') {
    const k = kitchenRun(L);
    const cx = (k.x0 + k.x1) / 2;
    put('kitchen', 'Mutfak tezgâhı', kitchen(k.len, [win.x0 - cx, win.x1 - cx]), { wall: 'N', along: cx, fixed: true });
    if (k.hasFridge) put('fridge', 'Buzdolabı', fridge(), { wall: 'N', along: -L / 2 + 0.36 });
    if (fit(3, 3)) clock('W', W / 2 - 1.6);
    if (fit(3, 3.2)) {
      const dn = tableModel(1.2, 0.8, 0.75, woodM(0xb79063));
      for (const [x, z, ry] of [[-0.35, -0.55, 0], [0.35, -0.55, 0], [-0.35, 0.55, Math.PI], [0.35, 0.55, Math.PI]]) {
        const c = chair(0x6b5a48);
        c.rotation.y = ry;
        dn.add(at(c, x, 0, z));
      }
      put('dining', 'Yemek masası', dn, { x: 0, z: 0.55 });
    }
  } else if (room === 'bath') {
    put('vanity', 'Lavabo ve ayna', vanity(), { wall: 'N', along: -L / 2 + 1.0 });
    put('wc', 'Klozet', toilet(), { wall: 'E', along: 0.2 });
    put('shower', 'Duş teknesi', shower(), { wall: 'N', along: L / 2 - 0.45 });
    hang('towel', 'Havluluk', towelSet(), 'W', 0.1, 0.67, 0.6, 0.6, 0);
    const bm = new THREE.Group();
    bm.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.012, 0.45), fabric(0x9cc2cf)), 0, 0.006, 0));
    put('mat', 'Paspas', bm, { x: L / 2 - 0.5, z: -W / 2 + 1.25, type: 'rug' });
  } else if (room === 'study') {
    const n = Math.max(1, Math.min(4, Math.floor((L - 1) / 1.6)));
    for (let i = 0; i < n; i++) put(`desk${i + 1}`, 'Çalışma masası', deskSet(true), { wall: 'N', along: -L / 2 + 1.3 + i * 1.6 });
    if (fit(3.5, 3.4)) put('shelf', 'Kitaplık', shelf(0.9, 2), { wall: 'E', along: 0.4 });
    if (fit(3, 3)) put('plant', 'Saksı bitkisi', plant(1.2), { x: L / 2 - 0.35, z: W / 2 - 0.35 });
    rad();
    if (W >= 3) art(3, 'W', -W / 2 + Math.max(0.9, (W - 2.2) / 2));
  } else if (room === 'class') {
    const cols = Math.max(1, Math.floor((L - 1.6) / 1.5));
    const rows = Math.max(1, Math.floor((W - 1.6) / 1.35));
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) put(`desk${i + 1}-${j + 1}`, 'Sıra', schoolDesk(), { x: -((cols - 1) * 1.5) / 2 + i * 1.5 - 0.3, z: -((rows - 1) * 1.35) / 2 + j * 1.35 - 0.2, ry: -Math.PI / 2 });
    const bw = Math.min(3.6, W - 1.2);
    hang('board', 'Yazı tahtası', whiteboard(bw), 'E', 0, 0.8, bw + 0.06, 1.22, 0.82);
    rad();
    clock('W', -W / 2 + 1.2);
  } else if (room === 'shop') {
    const n = Math.max(1, Math.floor((L - 1.5) / 2.2));
    for (let k = 0; k < n; k++) put(`shelf${k + 1}`, 'Reyon', shopShelf(17 + k), { x: -L / 2 + 1.4 + k * 2.2, z: -0.2, ry: Math.PI / 2 });
    put('counter', 'Kasa bankosu', counter(), { x: L / 2 - 1.2, z: W / 2 - 1.0 });
  } else if (room === 'workshop') {
    put('bench', 'Çalışma tezgâhı', workbench(), { wall: 'N', along: 0 });
    put('machine', 'Sütunlu matkap', machine(), { wall: 'E', along: 0 });
  } else if (room === 'store') {
    const n = Math.max(1, Math.floor((W - 1.4) / 2.4));
    const len = Math.max(2, Math.min(L - 2.4, 6));
    for (let k = 0; k < n; k++) put(`rack${k + 1}`, 'Depo rafı', storeRack(len, 31 + k), { x: 0.2, z: -W / 2 + 1.0 + k * 2.4 });
  }
  for (const it of items) shadowy(it.obj);
  return items;
}

/** Eski arabirim: hepsi varsayılan yerinde tek grup (önizleme dışı kullanım ve testler için) */
export function furnish(room, L, W, H = 2.8) {
  const g = new THREE.Group();
  const wallItems = [];
  g.userData.wallItems = wallItems;
  const items = furnishItems(room, L, W, H);
  const pos = resolveLayout(items, { L, W, H, room });
  for (const it of items) {
    const p = pos[it.id];
    if (!p) continue;
    if (it.type === 'wall') wallItems.push({ face: p.face, along: p.along, y: it.my, obj: it.obj });
    else {
      it.obj.position.set(p.x, 0, p.z);
      it.obj.rotation.y = p.ry;
      g.add(it.obj);
    }
  }
  return g;
}

/** Geometrinin UV'lerini gerçek ölçüye göre ölçekler (paylaşılan dokular tekrar ayarı yerine) */
export function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
  return geo;
}

/** Mekân türüne göre zemin ve duvar */
export function roomFinish(room, custom = null) {
  const base =
    {
      living: { floor: 'oak', wall: 0xe8e1d6 },
      bed: { floor: 'walnut', wall: 0xdfe3e7 },
      child: { floor: 'lightwood', wall: 0xe4eadf },
      kitchen: { floor: 'tile', wall: 0xf1efea },
      bath: { floor: 'tiledark', wall: 0xeef1f2, wallTile: true },
      study: { floor: 'lightwood', wall: 0xf0efeb },
      class: { floor: 'tile', wall: 0xe9ede6 },
      corridor: { floor: 'tile', wall: 0xece6dc },
      shop: { floor: 'tile', wall: 0xf3f3f1 },
      workshop: { floor: 'concrete', wall: 0xdedfdc },
      store: { floor: 'concrete', wall: 0xd9dad7 },
    }[room] || { floor: 'oak', wall: 0xe8e1d6 };
  // kullanıcının seçtiği zemin / duvar rengi (wall: '#rrggbb' ya da 'tile')
  const out = { ...base };
  if (custom?.floor && FLOORS[custom.floor]) out.floor = custom.floor;
  if (custom?.wall === 'tile') out.wallTile = true;
  else if (typeof custom?.wall === 'string' && /^#[0-9a-f]{6}$/i.test(custom.wall)) {
    out.wall = parseInt(custom.wall.slice(1), 16);
    out.wallTile = false;
  }
  return out;
}

export function wallTileMat() {
  return mat(0xffffff, 0.15, 0, { map: tileTex('wall'), clearcoat: 0.5 });
}

// ---------------------------------------------------------------- eşya düzenleme: renk ve boyut

/** Eşyanın ana malzemesi: en büyük hacmi kaplayan parçaların malzemesi */
function mainMaterial(obj) {
  const vol = new Map();
  const b = new THREE.Box3();
  const v = new THREE.Vector3();
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.material.transparent || !o.material.color || (o.material.emissive?.getHex() && o.material.emissiveIntensity > 0.5)) return;
    b.setFromObject(o).getSize(v);
    const s = Math.max(v.x, 0.005) * Math.max(v.y, 0.005) * Math.max(v.z, 0.005);
    vol.set(o.material, (vol.get(o.material) || 0) + s);
  });
  let best = null;
  let bv = -1;
  for (const [m, s] of vol) if (s > bv) [best, bv] = [m, s];
  return best;
}

/** Ana rengi (hex) — renk seçicinin başlangıç değeri */
export function itemColor(it) {
  const m = it.mainMat || mainMaterial(it.obj);
  return m?.color ? `#${m.color.getHexString()}` : '#888888';
}

export const ITEM_SCALE = { min: 0.6, max: 1.6, step: 0.1 };

/**
 * Eşyaya kullanıcı düzenlemesini uygula: { color: '#rrggbb', scale: 0.6–1.6 }.
 * Ana malzeme eşyaya özel kopyalanır (paylaşılan malzeme diğer eşyaları değiştirmesin);
 * boyut tüm eksenlerde ölçeklenir, ayak izi (box) ya da duvar aralığı (w, h, y) yeniden hesaplanır.
 */
export function applyItemEdit(it, { color, scale } = {}) {
  if (!it.base) it.base = { box: it.box && { ...it.box }, w: it.w, h: it.h, y: it.y };
  if (color !== undefined) {
    if (!it.mainMat) {
      const m0 = mainMaterial(it.obj);
      if (m0) {
        const m1 = m0.clone();
        it.obj.traverse((o) => {
          if (o.isMesh && o.material === m0) o.material = m1;
        });
        it.mainMat = m1;
        it.color0 = `#${m0.color.getHexString()}`;
      }
    }
    if (it.mainMat) {
      const c = /^#[0-9a-f]{6}$/i.test(color || '') ? color : it.color0;
      it.mainMat.color.set(c);
      // dokulu malzemede doku rengi çarpılır: renk seçilince doku hafifçe silinmesin diye olduğu gibi bırakılır
      it.color = c === it.color0 ? undefined : c;
    }
  }
  if (scale !== undefined) {
    const s = Math.min(ITEM_SCALE.max, Math.max(ITEM_SCALE.min, Math.round((+scale || 1) * 10) / 10));
    it.obj.scale.setScalar(s);
    it.scale = s === 1 ? undefined : s;
    const b = it.base;
    if (it.type === 'wall') {
      it.w = b.w * s;
      it.h = b.h * s;
      it.y = it.my - (it.my - b.y) * s;
    } else if (b.box) it.box = { x0: b.box.x0 * s, x1: b.box.x1 * s, z0: b.box.z0 * s, z1: b.box.z1 * s, h: b.box.h * s };
  }
  return it;
}

/** Odadaki bir eşyanın katalogdaki karşılığı (çoğaltmak için) */
export function catalogKindOf(it) {
  if (it.kind && FURNITURE_CATALOG.some((c) => c.kind === it.kind)) return it.kind;
  return FURNITURE_CATALOG.find((c) => c.label === it.label)?.kind || null;
}
