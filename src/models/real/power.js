// Gerçek ölçülü modeller (power): kaynaklar, ayarlı/değişken dirençler, bobin, sigorta, trafo, anahtarlar, röle, RGB LED.
// Ölçüler üretici datasheet'lerinden (mm); terminal konumları parça tanımlarından alınır, bacak/kablo uçları terminale iner.
import * as THREE from 'three';
import { mm, M, pbr, at, rbox, cylY, cylX, cylZ, lathe, latheX, wirePath, strip, printText, decal, canvasTex, grainTex } from './kit.js';
import { addGlow } from '../common.js';
import { MODELS as BASE } from '../parts.js';
import { localTerminals } from '../../parts/index.js';

const T = (c) => localTerminals(c).map((p) => [p.x, p.z]);
const ease = (a, b, dt, k) => a + (b - a) * Math.min(1, (dt || 0) * k);
const PI = Math.PI;

// ---------------------------------------------------------------- ortak yardımcılar

/** Yumuşak eğrili tüp (kablo) */
function tube(pts, r, mat, seg = 10) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(16, pts.length * 12), r, seg, false), mat);
}

/** Yalıtımlı kablo: PVC kılıf + son 3,5 mm soyulmuş kalaylı uç. pts son noktası terminal (y = 0). */
function cable(g, pts, color, r = mm(0.75)) {
  const [ex, , ez] = pts[pts.length - 1];
  const bare = mm(3.5);
  const body = [...pts.slice(0, -1), [ex, bare + mm(2.2), ez], [ex, bare, ez]];
  g.add(tube(body, r, pbr(color, { rough: 0.42 })));
  g.add(at(cylY(r, r, mm(0.3), pbr(color, { rough: 0.42 }), 12), ex, bare, ez));
  g.add(at(cylY(r * 0.5, r * 0.5, bare, M.tin(), 8), ex, bare / 2, ez));
}

/** Yatay dikdörtgen yüzeye bakan (dikey) yazı: yüz normali +z; ry ile döndürülür */
function vText(lines, w, h, { color = '#e9eaec', weight = 700, ry = 0, font = 'Arial, sans-serif', scale = 0.62 } = {}) {
  const arr = Array.isArray(lines) ? lines : [lines];
  const m = decal(w, h, (ctx, W, H) => {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const n = arr.length;
    const maxLen = Math.max(...arr.map((l) => l.length), 1);
    ctx.font = `${weight} ${Math.min((H / n) * scale, (W / maxLen) * 1.6)}px ${font}`;
    arr.forEach((l, i) => ctx.fillText(l, W / 2, (H / n) * (i + 0.5), W * 0.96));
  }, { opacity: 0.95 });
  m.rotation.y = ry;
  return m;
}

/** Tırtıllı silindir (düğme): her iki köşede bir içeri basık köşe → yiv */
function knurled(r, h, mat, ribs = 24, depth = 0.06) {
  const geo = new THREE.CylinderGeometry(r, r, h, ribs * 2, 1, false);
  const p = geo.attributes.position;
  const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const rr = Math.hypot(x, z);
    if (rr < r * 0.99 || Math.abs(n.getY(i)) > 0.5) continue;
    const a = Math.atan2(x, z);
    const k = Math.round((a / (2 * PI)) * ribs * 2);
    if (k % 2) {
      p.setX(i, x * (1 - depth));
      p.setZ(i, z * (1 - depth));
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/** 3 haneli direnç kodu (10 kΩ → 103) */
function rcode(R) {
  const v = Math.max(1, Number(R) || 10000);
  let e = Math.floor(Math.log10(v)) - 1;
  let s = Math.round(v / 10 ** e);
  if (s >= 100) {
    s = Math.round(s / 10);
    e += 1;
  }
  return e < 0 ? `${(v).toFixed(0)}R` : `${s}${e}`;
}
function fmtOhm(R) {
  const v = Number(R) || 10000;
  if (v >= 1e6) return `${+(v / 1e6).toPrecision(3)}M`;
  if (v >= 1e3) return `${+(v / 1e3).toPrecision(3)}K`;
  return `${+v.toPrecision(3)}`;
}

// ---------------------------------------------------------------- 7 segment gösterge çizimi

const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', ' ': '', H: 'bcefg', E: 'adefg', r: 'eg', o: 'cdeg', L: 'def', P: 'abefg' };

function digit7(ctx, x, y, w, h, on, dp, color, ghost) {
  const t = h * 0.12;
  const hh = h / 2;
  const g = t * 0.35;
  const hs = (x0, x1, yc) => {
    ctx.beginPath();
    ctx.moveTo(x0 + g, yc);
    ctx.lineTo(x0 + g + t / 2, yc - t / 2);
    ctx.lineTo(x1 - g - t / 2, yc - t / 2);
    ctx.lineTo(x1 - g, yc);
    ctx.lineTo(x1 - g - t / 2, yc + t / 2);
    ctx.lineTo(x0 + g + t / 2, yc + t / 2);
    ctx.closePath();
    ctx.fill();
  };
  const vs = (xc, y0, y1) => {
    ctx.beginPath();
    ctx.moveTo(xc, y0 + g);
    ctx.lineTo(xc + t / 2, y0 + g + t / 2);
    ctx.lineTo(xc + t / 2, y1 - g - t / 2);
    ctx.lineTo(xc, y1 - g);
    ctx.lineTo(xc - t / 2, y1 - g - t / 2);
    ctx.lineTo(xc - t / 2, y0 + g + t / 2);
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -0.1, 1, h * 0.1, 0); // italik
  ctx.fillStyle = color;
  const S = { a: () => hs(0, w, 0), g: () => hs(0, w, hh), d: () => hs(0, w, h), f: () => vs(0, 0, hh), b: () => vs(w, 0, hh), e: () => vs(0, hh, h), c: () => vs(w, hh, h) };
  for (const k of 'abcdefg') {
    ctx.globalAlpha = on.includes(k) ? 1 : ghost;
    S[k]();
  }
  ctx.globalAlpha = dp ? 1 : ghost;
  ctx.beginPath();
  ctx.arc(w + t * 1.5, h - t * 0.2, t * 0.85, 0, PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function draw7(ctx, text, x, y, h, color, ghost = 0.07) {
  const w = h * 0.5;
  const adv = w * 1.62;
  const cells = [];
  for (const ch of String(text)) {
    if (ch === '.' && cells.length) cells[cells.length - 1].dp = true;
    else cells.push({ ch, dp: false });
  }
  cells.forEach((cl, i) => digit7(ctx, x + i * adv, y, w, h, SEG7[cl.ch] ?? '', cl.dp, color, ghost));
}

/** 4 haneli gösterge metni (ondalık nokta konumu otomatik) */
function fit4(v) {
  const a = Math.abs(v);
  const s = a >= 100 ? a.toFixed(1) : a >= 10 ? a.toFixed(2) : a.toFixed(3);
  return s.slice(0, 5);
}

// ---------------------------------------------------------------- pil / batarya

const CELL = {
  aa: { d: 14.5, L: 50.5, nub: [5.5, 1.0], wrap: ['#141518', '#c9772a'], text: ['ALKALINE', '1.5V  AA  LR6'] },
  aaa: { d: 10.5, L: 44.5, nub: [3.8, 0.8], wrap: ['#141518', '#c9772a'], text: ['ALKALINE', '1.5V AAA LR03'] },
  liion: { d: 18.6, L: 65.2, nub: [7, 0.8], wrap: ['#1b3f8f', '#1b3f8f'], text: ['ICR18650', '3.7V 3000mAh'] },
};

/** Silindir pil kılıfı dokusu (u = çevre, v = boy; + uç kanvasın üstünde) */
function cellTex(info, label) {
  return canvasTex(256, 512, (ctx, W, H) => {
    const [body, band] = info.wrap;
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, W, H);
    if (band !== body) {
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, W, H * 0.3);
    }
    for (const u of [0.25, 0.75]) {
      ctx.save();
      ctx.translate(W * u, H * 0.58);
      ctx.rotate(PI / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#f2f3f5';
      ctx.font = `800 ${W * 0.16}px Arial`;
      ctx.fillText(label[0], 0, -W * 0.08);
      ctx.font = `600 ${W * 0.1}px Arial`;
      ctx.fillText(label[1], 0, W * 0.1);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(W * 0.5, H * 0.13);
    ctx.rotate(PI / 2);
    ctx.fillStyle = band === body ? '#e8eef8' : '#141518';
    ctx.font = `900 ${W * 0.22}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', 0, 0);
    ctx.restore();
  });
}

/** Yatay silindir pil: eksen x, + ucu −x (s = −1) ya da +x (s = 1) yönünde */
function cellMesh(info, label, s = -1) {
  const g = new THREE.Group();
  const r = mm(info.d) / 2;
  const L = mm(info.L) - mm(info.nub[1]);
  const geo = new THREE.CylinderGeometry(r, r, L - mm(0.8), 40, 1, true);
  geo.rotateZ(s < 0 ? PI / 2 : -PI / 2);
  const tex = cellTex(info, label);
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.15 })));
  // omuz kıvrımları ve uç kapakları
  for (const e of [-1, 1]) {
    const sh = latheX(e < 0 ? [[0, r * 0.9], [mm(0.4), r]] : [[0, r], [mm(0.4), r * 0.9]], M.nickel(), 40);
    sh.position.x = e < 0 ? -L / 2 : L / 2 - mm(0.4);
    g.add(sh);
    g.add(at(cylX(r * 0.9, mm(0.15), M.nickel(), 40), e * (L / 2), 0, 0));
  }
  const nub = cylX(mm(info.nub[0]) / 2, mm(info.nub[1]), M.nickel(), 24);
  g.add(at(nub, s * (L / 2 + mm(info.nub[1]) / 2), 0, 0));
  return g;
}

/** Siyah ABS pil yuvası (n pil yan yana, z yönünde), yaylar −/+ uçlarda */
function holder(g, info, n, zc, label) {
  const d = mm(info.d);
  const L = mm(info.L);
  const wall = mm(1.6);
  const len = L + mm(9);
  const wid = n * d + mm(2) + wall * 2;
  const H = d * 0.72;
  const abs = pbr(0x18191b, { rough: 0.55 });
  g.add(at(rbox(len, mm(1.6), wid, abs, mm(0.8)), 0, mm(0.8), zc));
  for (const sz of [-1, 1]) g.add(at(rbox(len, H, wall, abs, mm(0.6)), 0, H / 2, zc + sz * (wid / 2 - wall / 2)));
  for (const sx of [-1, 1]) g.add(at(rbox(mm(2.2), d + mm(2), wid, abs, mm(0.6)), sx * (len / 2 - mm(1.1)), (d + mm(2)) / 2, zc));
  for (let i = 1; i < n; i++) g.add(at(rbox(len - mm(4), mm(3), mm(0.8), abs, mm(0.3)), 0, mm(2.5), zc - wid / 2 + wall + mm(1) + i * d));
  const cy = mm(1.6) + d / 2;
  for (let i = 0; i < n; i++) {
    const z = zc - wid / 2 + wall + mm(1) + d / 2 + i * d;
    const s = i % 2 ? 1 : -1; // + ucu yönü: komşu piller ters
    const cell = cellMesh(info, label, s);
    cell.position.set(-mm(0.6) * s, cy, z);
    g.add(cell);
    // − ucunda konik yay, + ucunda düz kontak plakası
    const xe = -s * (len / 2 - mm(2.2));
    for (let k = 0; k < 5; k++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(d * (0.26 - k * 0.025), mm(0.25), 6, 20), M.steel());
      ring.rotation.y = PI / 2;
      ring.position.set(xe - s * mm(0.5 + k * 0.6), cy, z);
      g.add(ring);
    }
    g.add(at(rbox(mm(0.4), d * 0.55, d * 0.5, M.nickel(), 0), s * (len / 2 - mm(2.4)), cy, z));
  }
  return { len, wid, H };
}

function battery9v(pins) {
  const g = new THREE.Group();
  const W = mm(26.5);
  const Hh = mm(17.5);
  const L = mm(48.5);
  const z1 = -mm(13); // kontak yüzü (çıtçıt klips arkası)
  const zc = z1 - L / 2;
  g.add(at(rbox(W, Hh, L, pbr(0x16171a, { rough: 0.38, metal: 0.25 }), mm(1.2)), 0, Hh / 2, zc));
  const label = (ctx, w, h, flip) => {
    ctx.fillStyle = '#16171a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c47a2c';
    if (flip) ctx.fillRect(w * 0.7, 0, w * 0.3, h);
    else ctx.fillRect(0, 0, w * 0.3, h);
    ctx.fillStyle = '#f2f3f5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = flip ? w * 0.36 : w * 0.64;
    ctx.font = `900 ${h * 0.42}px Arial`;
    ctx.fillText('9V', cx, h * 0.4);
    ctx.font = `600 ${h * 0.13}px Arial`;
    ctx.fillText('ALKALINE  6LR61', cx, h * 0.76);
  };
  // yan yüzler (±x)
  for (const s of [-1, 1]) {
    const m = decal(L - mm(3), Hh - mm(2.5), (ctx, w, h) => label(ctx, w, h, s < 0), { transparent: false });
    m.rotation.y = (s * PI) / 2;
    m.position.set(s * (W / 2 + mm(0.02)), Hh / 2, zc);
    g.add(m);
  }
  // üst yüz: uzun eksen boyunca okunan baskı
  const top = decal(L - mm(3), W - mm(3), (ctx, w, h) => {
    ctx.fillStyle = '#16171a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c47a2c';
    ctx.fillRect(w * 0.72, 0, w * 0.28, h);
    ctx.fillStyle = '#f2f3f5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${h * 0.34}px Arial`;
    ctx.fillText('9 VOLT', w * 0.38, h * 0.42);
    ctx.font = `600 ${h * 0.11}px Arial`;
    ctx.fillText('ALKALINE BATTERY', w * 0.38, h * 0.74);
    ctx.fillStyle = '#16171a';
    ctx.font = `900 ${h * 0.3}px Arial`;
    ctx.fillText('+', w * 0.86, h * 0.3);
  }, { transparent: false });
  top.rotation.set(-PI / 2, 0, -PI / 2);
  top.position.set(0, Hh + mm(0.02), zc);
  g.add(top);
  // dip kapak (metal)
  g.add(at(rbox(W - mm(1), Hh - mm(1), mm(0.4), M.steel(), mm(0.8)), 0, Hh / 2, zc - L / 2 - mm(0.1)));
  // çıtçıt klips (yumuşak vinil T tipi) — + (yuvarlak) −x tarafında
  const clipZ = z1 + mm(3.5);
  g.add(at(rbox(mm(24), mm(13), mm(7), pbr(0x101113, { rough: 0.7 }), mm(2)), 0, Hh / 2, clipZ));
  g.add(at(cylZ(mm(3.2), mm(1.2), M.nickel(), 6), mm(6.35), Hh / 2, z1 + mm(0.2)));
  g.add(at(cylZ(mm(2.9), mm(1.2), M.nickel(), 20), -mm(6.35), Hh / 2, z1 + mm(0.2)));
  // kablolar: kırmızı (+) ve siyah (−)
  const [[px0, pz0], [px1, pz1]] = pins;
  cable(g, [[-mm(4), Hh / 2, clipZ + mm(3)], [-mm(4.5), Hh / 2 - mm(1), clipZ + mm(7)], [px0, mm(7), pz0 - mm(2.5)], [px0, 0, pz0]], 0xc81e1e);
  cable(g, [[mm(4), Hh / 2, clipZ + mm(3)], [mm(4.5), Hh / 2 - mm(1), clipZ + mm(7)], [px1, mm(7), pz1 - mm(2.5)], [px1, 0, pz1]], 0x151515);
  return g;
}

function coinCell(pins) {
  const g = new THREE.Group();
  const zc = -mm(17);
  const abs = pbr(0x17181a, { rough: 0.55 });
  // BS-7 tipi tutucu: yuvarlak taban + açık önlü yarım çember duvar
  g.add(at(cylY(mm(12), mm(12), mm(1.6), abs, 48), 0, mm(0.8), zc));
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(mm(12), mm(12), mm(4.6), 40, 1, true, PI * 0.72, PI * 1.56), pbr(0x17181a, { rough: 0.55 }));
  wall.material = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.55, side: THREE.DoubleSide });
  wall.position.set(0, mm(2.3), zc);
  g.add(wall);
  // CR2032: Ø20 × 3,2 mm, + kutup üst yüz
  const coin = cylY(mm(10), mm(10), mm(3.0), pbr(0xc9ced4, { metal: 1, rough: 0.22 }), 56);
  g.add(at(coin, 0, mm(1.6) + mm(1.5), zc));
  g.add(at(lathe([[mm(10), 0], [mm(9.6), mm(0.2)], [0, mm(0.2)]], pbr(0xc9ced4, { metal: 1, rough: 0.22 }), 56), 0, mm(4.6), zc));
  const t = printText(['CR2032', '3V  LITHIUM', '+'], mm(12), mm(9), { color: '#4b5058', weight: 800, opacity: 0.8 });
  g.add(at(t, 0, mm(4.82), zc + mm(4.4)));
  // + kontak yayı (nikel şerit) üstten bastırır
  g.add(at(rbox(mm(5), mm(0.35), mm(11), M.nickel(), mm(0.1)), 0, mm(4.95), zc - mm(6.5)));
  g.add(at(rbox(mm(5), mm(4.6), mm(0.35), M.nickel(), 0), 0, mm(2.6), zc - mm(12)));
  const [[px0, pz0], [px1, pz1]] = pins;
  cable(g, [[-mm(2), mm(1.4), zc - mm(12.5)], [-mm(10), mm(1.6), zc - mm(10)], [-mm(13), mm(1.8), zc + mm(4)], [px0, mm(6), pz0 - mm(2.5)], [px0, 0, pz0]], 0xc81e1e, mm(0.6));
  cable(g, [[mm(2), mm(1.4), zc + mm(11.5)], [mm(3), mm(2), zc + mm(14)], [px1, mm(6), pz1 - mm(2.5)], [px1, 0, pz1]], 0x151515, mm(0.6));
  return g;
}

function batteryHolder(pins, kind, volt, n = 1) {
  const g = new THREE.Group();
  const info = CELL[kind] || CELL.aa;
  const label = kind === 'custom' ? ['PRIMARY', `${+Number(volt).toPrecision(3)}V CELL`] : info.text;
  const wid = n * mm(info.d) + mm(5.2);
  const zc = -mm(6) - wid / 2;
  const { len } = holder(g, info, n, zc, label);
  const [[px0, pz0], [px1, pz1]] = pins;
  const ye = mm(3);
  const zw = zc + wid / 2 - mm(3);
  cable(g, [[-len / 2 + mm(0.5), ye, zw], [-len / 2 - mm(3), ye, zw + mm(2)], [-len / 2 + mm(4), mm(3), zc + wid / 2 + mm(5)], [px0, mm(6), pz0 - mm(2.5)], [px0, 0, pz0]], 0xc81e1e);
  cable(g, [[len / 2 - mm(0.5), ye, zw], [len / 2 + mm(3), ye, zw + mm(2)], [len / 2 - mm(4), mm(3), zc + wid / 2 + mm(5)], [px1, mm(6), pz1 - mm(2.5)], [px1, 0, pz1]], 0x151515);
  return g;
}

function battery(c) {
  const pins = T(c);
  const m = c.props.model;
  if (m === '9v' || (m === 'custom' && Math.abs((c.props.voltage ?? 9) - 9) < 1e-6)) return battery9v(pins);
  if (m === 'cr2032') return coinCell(pins);
  if (m === 'pack4aa') return batteryHolder(pins, 'aa', 1.5, 4);
  if (m === 'aa' || m === 'aaa' || m === 'liion') return batteryHolder(pins, m, c.props.voltage);
  return batteryHolder(pins, 'custom', c.props.voltage);
}

// ---------------------------------------------------------------- tezgâh güç kaynakları (kompakt)

/** Bağlantı direği (binding post): somun + tırtıllı renkli başlık; ön panelden +z yönüne çıkar */
function bindingPost(g, x, y, zf, color) {
  g.add(at(cylZ(mm(3.6), mm(1.2), pbr(0x202225, { rough: 0.5 }), 24), x, y, zf + mm(0.6)));
  g.add(at(cylZ(mm(2.6), mm(1.6), M.brass(), 6), x, y, zf + mm(2)));
  const cap = knurled(mm(3.3), mm(6), pbr(color, { rough: 0.35 }), 14, 0.07);
  cap.rotation.x = PI / 2;
  cap.position.set(x, y, zf + mm(5.8));
  g.add(cap);
  g.add(at(cylZ(mm(1.2), mm(1.5), M.brass(), 16), x, y, zf + mm(9.4)));
}

function benchKnob(g, x, y, zf) {
  const k = knurled(mm(3.6), mm(5), pbr(0x141518, { rough: 0.5 }), 18, 0.06);
  k.rotation.x = PI / 2;
  k.position.set(x, y, zf + mm(2.5));
  g.add(k);
  g.add(at(cylZ(mm(2.6), mm(0.3), M.alu(), 24), x, y, zf + mm(5.1)));
  g.add(at(rbox(mm(0.6), mm(2.4), mm(0.2), pbr(0xf2f2f2, { rough: 0.5 }), 0), x, y + mm(1.1), zf + mm(5.3)));
}

/** Kompakt tezgâh kaynağı gövdesi: ac = AC kaynak (şebeke/trafo çıkışı) */
function benchSupply(c, ac) {
  const g = new THREE.Group();
  const pins = T(c);
  const W = mm(46);
  const H = mm(25);
  const D = mm(34);
  const zf = -mm(6.5); // ön panel yüzü
  const y0 = mm(1.4); // ayaklar
  const zc = zf - D / 2;
  const caseCol = ac ? 0xd8d3c4 : 0x30353b;
  const caseMat = pbr(caseCol, { rough: 0.45, metal: 0.35 });
  g.add(at(rbox(W, H, D - mm(2), caseMat, mm(1.6)), 0, y0 + H / 2, zc - mm(1)));
  // ön çerçeve
  g.add(at(rbox(W + mm(1.2), H + mm(1.2), mm(2.4), pbr(0x1a1b1e, { rough: 0.55 }), mm(1)), 0, y0 + H / 2, zf - mm(1.2)));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(at(cylY(mm(2.2), mm(2.2), y0, M.rubber(), 16), sx * (W / 2 - mm(4)), y0 / 2, zc + sz * (D / 2 - mm(4))));
  // üst havalandırma yarıkları
  const vent = printText(['▮▮▮▮▮▮▮▮▮▮▮▮▮▮'], W * 0.7, mm(6), { color: '#0c0d0f', opacity: 0.7 });
  g.add(at(vent, 0, y0 + H + mm(0.02), zc - mm(4)));
  // ön panel baskısı
  const accent = ac ? '#e0892b' : '#3aa1e0';
  const panel = decal(W - mm(0.4), H - mm(0.4), (ctx, w, h) => {
    const s = w / 46;
    ctx.fillStyle = ac ? '#4a4d52' : '#26292d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accent;
    ctx.fillRect(0, h - s * 1.2, w, s * 1.2);
    ctx.fillStyle = '#e8e9eb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${s * 1.5}px Arial`;
    ctx.fillText(ac ? 'AC POWER SOURCE' : 'DC POWER SUPPLY', s * 14, s * 1.6);
    ctx.font = `600 ${s * 1.1}px Arial`;
    ctx.fillStyle = '#b9bcc2';
    ctx.fillText(ac ? '0–230V~  50/60Hz' : '0–30V  0–5A', s * 37, s * 1.6);
    ctx.font = `700 ${s * 1.05}px Arial`;
    ctx.fillStyle = '#d6d8db';
    ctx.fillText(ac ? 'VOLTAGE' : 'VOLTAGE', s * 38.5, s * 10.6);
    ctx.fillText(ac ? 'FREQ' : 'CURRENT', s * 38.5, s * 19.3);
    ctx.fillText('POWER', s * 4.5, s * 13.2);
    ctx.font = `800 ${s * 2}px Arial`;
    ctx.fillStyle = ac ? '#c58b5a' : '#ef5350';
    ctx.fillText(ac ? 'L' : '+', s * 15.4 - s * 4.2, s * 18.3);
    ctx.fillStyle = ac ? '#7fb0ff' : '#e8e9eb';
    ctx.fillText(ac ? 'N' : '−', s * 30.6 + s * 4.2, s * 18.3);
    ctx.font = `600 ${s * 0.95}px Arial`;
    ctx.fillStyle = '#b9bcc2';
    ctx.fillText('OUTPUT', s * 23, s * 18.3);
    if (ac) {
      ctx.fillStyle = '#f5c518';
      ctx.beginPath();
      ctx.moveTo(s * 23, s * 20.6);
      ctx.lineTo(s * 24.6, s * 23.2);
      ctx.lineTo(s * 21.4, s * 23.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.font = `900 ${s * 1.6}px Arial`;
      ctx.fillText('!', s * 23, s * 22.4);
    }
  }, { transparent: false });
  panel.position.set(0, y0 + H / 2, zf + mm(0.02));
  g.add(panel);
  // ekran penceresi (çerçeve + güncellenen 7 segment doku)
  const dW = mm(27);
  const dH = mm(11.5);
  const dx = -mm(7.5);
  const dy = y0 + H - mm(4) - dH / 2;
  g.add(at(rbox(dW + mm(1.6), dH + mm(1.6), mm(1), pbr(0x0c0d0f, { rough: 0.4 }), mm(0.4)), dx, dy, zf + mm(0.3)));
  const tex = canvasTex(512, 218, (ctx, w, h) => {
    ctx.fillStyle = '#07090a';
    ctx.fillRect(0, 0, w, h);
  });
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(dW, dH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  disp.position.set(dx, dy, zf + mm(0.84));
  g.add(disp);
  // cam ön kapak (yansıma)
  g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(dW, dH), pbr(0x223040, { rough: 0.05, opacity: 0.18, noise: false })), dx, dy, zf + mm(0.9)));
  benchKnob(g, mm(15.5), y0 + mm(17.5), zf);
  benchKnob(g, mm(15.5), y0 + mm(8.8), zf);
  // güç anahtarı (rocker)
  g.add(at(rbox(mm(5), mm(7), mm(1.2), pbr(0x101113, { rough: 0.5 }), mm(0.4)), -mm(18.5), y0 + mm(6), zf + mm(0.6)));
  const rk = rbox(mm(3.8), mm(5.8), mm(1.6), pbr(ac ? 0xd63a2a : 0x151618, { rough: 0.45 }), mm(0.5));
  rk.rotation.x = -0.18;
  g.add(at(rk, -mm(18.5), y0 + mm(6), zf + mm(1.4)));
  // çıkış direkleri: terminal x konumlarında, kısa kablo ile terminale
  const postY = y0 + mm(5.5);
  const cols = ac ? [0x7a4a24, 0x1d4fb8] : [0xc4161c, 0x141414];
  pins.forEach(([px, pz], i) => {
    bindingPost(g, px, postY, zf, cols[i]);
    cable(g, [[px, postY - mm(1.6), zf + mm(2.2)], [px, mm(3.5), zf + mm(3.5)], [px, mm(6.5), pz - mm(1.5)], [px, 0, pz]], cols[i], mm(0.65));
  });
  Object.assign(g.userData, { disp: tex, key: '' });
  return g;
}

function drawDisplay(tex, rows) {
  const cv = tex.userData.canvas;
  const ctx = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  ctx.fillStyle = '#07090a';
  ctx.fillRect(0, 0, w, h);
  const rh = h / rows.length;
  rows.forEach(([txt, col, unit], i) => {
    const dh = rh * 0.68;
    draw7(ctx, txt, w * 0.07, i * rh + (rh - dh) / 2, dh, col);
    ctx.fillStyle = col;
    ctx.font = `700 ${rh * 0.36}px Arial`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(unit, w * 0.8, i * rh + rh * 0.6);
  });
  tex.needsUpdate = true;
}

function updDc(obj, c, r, dt) {
  const ud = obj.userData;
  ud.t = (ud.t || 0) + (dt || 0);
  if (ud.key && ud.t < 0.2) return;
  ud.t = 0;
  const V = Number(c.props.voltage) || 0;
  const I = Math.abs(r?.output ?? r?.I ?? 0);
  const key = `${fit4(V)}|${fit4(I)}`;
  if (key === ud.key) return;
  ud.key = key;
  drawDisplay(ud.disp, [[fit4(V), '#ff3b2f', 'V'], [fit4(I), '#3dff6a', 'A']]);
}

function updAc(obj, c, r, dt) {
  const ud = obj.userData;
  ud.t = (ud.t || 0) + (dt || 0);
  if (ud.key && ud.t < 0.3) return;
  ud.t = 0;
  const V = Number(c.props.vrms) || 0;
  const f = Number(c.props.freq) || 50;
  const key = `${V}|${f}`;
  if (key === ud.key) return;
  ud.key = key;
  drawDisplay(ud.disp, [[fit4(V), V >= 230 ? '#ff3b2f' : '#ffb21e', 'V~'], [fit4(f), '#ffb21e', 'Hz']]);
}

// ---------------------------------------------------------------- toprak (GND test noktası)

function ground() {
  const g = new THREE.Group();
  // Keystone 5011 tipi siyah test noktası: kalaylı tel halka + siyah yalıtkan gövde, küçük yuvarlak kart üstünde
  const pcbR = mm(4.6);
  g.add(at(cylY(pcbR, pcbR, mm(1.6), M.fr4(), 32), 0, mm(0.8), 0));
  const top = decal(pcbR * 2, pcbR * 2, (ctx, w, h) => {
    ctx.fillStyle = '#0f6b3a';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2, 0, PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d4d7dc';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.2, 0, PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2f2ee';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${h * 0.15}px Arial`;
    ctx.fillText('GND', w / 2, h * 0.17);
    // toprak sembolü
    ctx.strokeStyle = '#f2f2ee';
    ctx.lineWidth = h * 0.025;
    const cx = w / 2;
    const y = h * 0.76;
    for (let i = 0; i < 3; i++) {
      const hw = w * (0.13 - i * 0.04);
      ctx.beginPath();
      ctx.moveTo(cx - hw, y + i * h * 0.05);
      ctx.lineTo(cx + hw, y + i * h * 0.05);
      ctx.stroke();
    }
  });
  top.rotation.x = -PI / 2;
  top.position.y = mm(1.62);
  g.add(top);
  // siyah gövde
  g.add(at(cylY(mm(1.3), mm(1.5), mm(3.2), pbr(0x141416, { rough: 0.45 }), 20), 0, mm(1.6) + mm(1.6), 0));
  // halka: tel döngü
  const loop = new THREE.Mesh(new THREE.TorusGeometry(mm(1.6), mm(0.32), 10, 28, PI * 1.5), M.tin());
  loop.rotation.z = -PI / 4;
  loop.position.y = mm(4.8) + mm(1.6) * 0.72;
  g.add(loop);
  g.add(at(cylY(mm(0.32), mm(0.32), mm(1.4), M.tin(), 10), mm(1.13), mm(5.2), 0), at(cylY(mm(0.32), mm(0.32), mm(1.4), M.tin(), 10), -mm(1.13), mm(5.2), 0));
  // altta terminale inen pin
  g.add(at(cylY(mm(0.4), mm(0.4), mm(1.6), M.tin(), 10), 0, mm(0.8), 0));
  return g;
}

// ---------------------------------------------------------------- güneş paneli

function solarTex() {
  return canvasTex(512, 330, (ctx, w, h) => {
    ctx.fillStyle = '#121416';
    ctx.fillRect(0, 0, w, h);
    const cols = 6;
    const rows = 2;
    const mx = w * 0.05;
    const my = h * 0.08;
    const gap = w * 0.008;
    const cw = (w - 2 * mx - (cols - 1) * gap) / cols;
    const ch = (h - 2 * my - (rows - 1) * gap * 1.5) / rows;
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = mx + k * (cw + gap);
      const y = my + r * (ch + gap * 1.5);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, cw, ch);
      ctx.clip();
      ctx.fillStyle = '#1c3577';
      ctx.fillRect(x, y, cw, ch);
      // çok kristalli (poly) pul deseni
      for (let i = 0; i < 70; i++) {
        const l = 28 + rnd() * 26;
        ctx.fillStyle = `hsl(${220 + rnd() * 14}, ${55 + rnd() * 25}%, ${l}%)`;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        const px = x + rnd() * cw;
        const py = y + rnd() * ch;
        ctx.moveTo(px, py);
        for (let j = 0; j < 4; j++) ctx.lineTo(px + (rnd() - 0.5) * cw * 0.7, py + (rnd() - 0.5) * ch * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = '#c9d2dc';
      ctx.lineWidth = 0.7;
      for (let fy = y + 3; fy < y + ch; fy += 5) {
        ctx.beginPath();
        ctx.moveTo(x, fy);
        ctx.lineTo(x + cw, fy);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#d7dde3';
      for (const f of [0.3, 0.7]) ctx.fillRect(x + cw * f - 1.5, y, 3, ch);
      ctx.restore();
    }
    // hücreler arası bağlantı şeritleri
    ctx.fillStyle = '#b8bec6';
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols - 1; k++) {
      const x = mx + (k + 1) * (cw + gap) - gap;
      const y = my + r * (ch + gap * 1.5);
      ctx.fillRect(x, y + ch * 0.25, gap, 3);
      ctx.fillRect(x, y + ch * 0.75, gap, 3);
    }
    ctx.fillStyle = '#c9ced4';
    ctx.font = `700 ${h * 0.045}px Arial`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('6V  1W  POLY', w - mx, h - my * 0.45);
  });
}

function solar(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const PW = mm(70);
  const PD = mm(45);
  const PT = mm(2.6);
  const tilt = 0.42;
  const pivot = new THREE.Group();
  pivot.position.set(0, mm(4), -mm(9));
  pivot.rotation.x = tilt;
  g.add(pivot);
  const top = new THREE.MeshStandardMaterial({ map: solarTex(), roughness: 0.16, metalness: 0.15, emissive: 0x1a3cff, emissiveIntensity: 0, roughnessMap: grainTex() });
  const edge = pbr(0x141517, { rough: 0.6 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(PW, PT, PD), [edge, edge, top, edge, edge, edge]);
  panel.position.set(0, PT / 2, -PD / 2);
  pivot.add(panel);
  // arka: lehim pedleri ve destek ayağı
  const back = new THREE.Group();
  back.add(at(rbox(mm(8), mm(1.2), mm(5), pbr(0x15171a, { rough: 0.6 }), mm(0.4)), 0, -mm(0.6), -mm(6)));
  pivot.add(back);
  const legH = mm(4) + Math.sin(tilt) * PD * 0.8;
  const legZ = -mm(9) - Math.cos(tilt) * PD * 0.8;
  g.add(at(rbox(mm(30), legH, mm(2.2), pbr(0x1b1c1f, { rough: 0.6 }), mm(0.6)), 0, legH / 2, legZ));
  g.add(at(rbox(mm(34), mm(1.6), mm(8), pbr(0x1b1c1f, { rough: 0.6 }), mm(0.6)), 0, mm(0.8), legZ + mm(1)));
  // kablolar ön alt kenardan
  const [[px0, pz0], [px1, pz1]] = pins;
  const sy = mm(4) + mm(2.5) * Math.sin(tilt);
  const sz = -mm(9) - mm(5);
  cable(g, [[-mm(2), sy - mm(1), sz], [-mm(3), mm(2), sz + mm(2)], [px0, mm(5.5), pz0 - mm(2.5)], [px0, 0, pz0]], 0xc81e1e, mm(0.6));
  cable(g, [[mm(2), sy - mm(1), sz], [mm(3), mm(2), sz + mm(2)], [px1, mm(5.5), pz1 - mm(2.5)], [px1, 0, pz1]], 0x151515, mm(0.6));
  g.userData.solar = { top };
  return g;
}

// ---------------------------------------------------------------- potansiyometreler

function potRotary(c) {
  const g = new THREE.Group();
  const pins = T(c);
  // Alpha/Bourns 16 mm dikey: Ø16 çelik kapak + fenolik taban, M7 dişli burç, Ø6 tırtıllı mil + düğme
  const R = mm(8);
  const zc = -mm(7.6);
  const yb = mm(3.2);
  g.add(at(cylY(R, R, mm(1.6), pbr(0x3a2a1d, { rough: 0.75 }), 48), 0, yb + mm(0.8), zc));
  const can = pbr(0xb9bec5, { metal: 0.9, rough: 0.36 });
  g.add(at(cylY(R, R, mm(5.2), can, 48), 0, yb + mm(1.6) + mm(2.6), zc));
  g.add(at(lathe([[R, 0], [R - mm(0.6), mm(0.35)], [mm(4), mm(0.35)], [mm(4), mm(0.5)], [0, mm(0.5)]], can, 48), 0, yb + mm(6.8), zc));
  // kıvrık tırnaklar
  for (const a of [PI / 4, (3 * PI) / 4, (5 * PI) / 4, (7 * PI) / 4]) {
    const t = rbox(mm(2.2), mm(1.4), mm(0.4), can, 0);
    t.position.set(Math.cos(a) * (R + mm(0.1)), yb + mm(1.2), zc + Math.sin(a) * (R + mm(0.1)));
    t.rotation.y = -a + PI / 2;
    g.add(t);
  }
  // dişli burç
  const thr = [];
  for (let i = 0; i <= 16; i++) thr.push([i % 2 ? mm(3.25) : mm(3.5), (i / 16) * mm(6.5)]);
  thr.unshift([0.0005, 0]);
  thr.push([mm(2.6), mm(6.5)], [0.0005, mm(6.5)]);
  const bushY = yb + mm(7.2);
  g.add(at(lathe(thr, pbr(0xd0d3d7, { metal: 1, rough: 0.32 }), 24), 0, bushY, zc));
  g.add(at(cylY(mm(5.2), mm(5.2), mm(1.8), M.nickel(), 6), 0, bushY + mm(1.2), zc));
  g.add(at(cylY(mm(5.6), mm(5.6), mm(0.4), M.nickel(), 32), 0, bushY + mm(0.2), zc));
  // döner kısım (düğme): userData.knob.rotation.y temel güncellemeyle döner
  const knob = new THREE.Group();
  knob.position.set(0, bushY + mm(6.5), zc);
  knob.add(at(knurled(mm(3), mm(3), pbr(0xdfe2e5, { metal: 1, rough: 0.3 }), 18, 0.08), 0, mm(1.5), 0));
  const kb = knurled(mm(7.2), mm(10), pbr(0x17181b, { rough: 0.5 }), 24, 0.05);
  kb.position.y = mm(3) + mm(5);
  knob.add(kb);
  knob.add(at(lathe([[mm(7.2), 0], [mm(6.6), mm(0.6)], [0, mm(0.6)]], pbr(0x17181b, { rough: 0.5 }), 48), 0, mm(13), 0));
  knob.add(at(rbox(mm(0.9), mm(0.2), mm(5), pbr(0xf2f2f0, { rough: 0.5 }), 0), 0, mm(13.65), -mm(3.6)));
  knob.add(at(rbox(mm(0.9), mm(8), mm(0.2), pbr(0xf2f2f0, { rough: 0.5 }), 0), 0, mm(8), -mm(7.25)));
  g.add(knob);
  // değer baskısı (kapak önünde)
  const lab = vText([`B${fmtOhm(c.props.resistance)}`], mm(7), mm(2.4), { color: '#2e3135', weight: 800 });
  lab.position.set(0, yb + mm(4.4), zc + R + mm(0.03));
  g.add(lab);
  // lehim tırnakları: tabandan öne, sonra aşağı terminale
  for (const [px, pz] of pins) {
    g.add(strip([px, yb + mm(0.4), zc + mm(3)], [px, yb + mm(0.4), pz + mm(0.3)], mm(1.4), mm(0.3)));
    g.add(strip([px, yb + mm(0.5), pz], [px, mm(1.2), pz], mm(1.4), mm(0.3)));
    g.add(strip([px, mm(1.3), pz], [px, 0, pz], mm(0.8), mm(0.3)));
  }
  g.userData.knob = knob;
  return g;
}

function potTrimmer(c) {
  const g = new THREE.Group();
  const pins = T(c);
  // Bourns 3362P: 6,6 × 6,6 × 4,6 mm mavi gövde, beyaz rotor, 3 bacak 2,54 mm
  const y0 = mm(1.6);
  const zc = -mm(1.2);
  const blue = pbr(0x1f54b8, { rough: 0.42 });
  g.add(at(rbox(mm(6.6), mm(4.6), mm(6.6), blue, mm(0.4)), 0, y0 + mm(2.3), zc));
  g.add(at(cylY(mm(3.1), mm(3.1), mm(0.3), pbr(0x173f8c, { rough: 0.5 }), 32), 0, y0 + mm(4.6), zc));
  const knob = new THREE.Group();
  knob.position.set(0, y0 + mm(4.6), zc);
  knob.add(at(cylY(mm(2.6), mm(2.6), mm(0.9), pbr(0xefe9da, { rough: 0.5 }), 32), 0, mm(0.45), 0));
  const slot = pbr(0x6c6a64, { rough: 0.7 });
  knob.add(at(rbox(mm(3.6), mm(0.5), mm(0.7), slot, 0), 0, mm(0.75), 0), at(rbox(mm(0.7), mm(0.5), mm(3.6), slot, 0), 0, mm(0.75), 0));
  g.add(knob);
  const code = rcode(c.props.resistance);
  const lab2 = vText([code, '3362P'], mm(4.6), mm(3.2), { color: '#e9eef8', weight: 800 });
  lab2.position.set(0, y0 + mm(2.4), zc + mm(3.31));
  g.add(lab2);
  pins.forEach(([px, pz], i) => {
    const sx = (i - 1) * mm(2.54);
    g.add(strip([sx, y0 + mm(0.4), zc], [sx, mm(1.1), zc], mm(0.6), mm(0.3)));
    g.add(strip([sx, mm(1.2), zc], [px, mm(0.5), pz], mm(0.6), mm(0.3)));
    g.add(strip([px, mm(0.6), pz], [px, 0, pz], mm(0.6), mm(0.3)));
  });
  g.userData.knob = knob;
  return g;
}

const potentiometer = (c) => (c.props.style === 'trimmer' ? potTrimmer(c) : potRotary(c));

/** 60 mm sürgülü potansiyometre (PTA6043): 60 × 9 × 7 mm gövde, 45 mm strok */
function slidepot(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const L = mm(60);
  const W = mm(9);
  const y0 = mm(1.4);
  const H = mm(6.4);
  g.add(at(rbox(L, H, W, pbr(0x17181b, { rough: 0.55 }), mm(0.5)), 0, y0 + H / 2, 0));
  const steel = pbr(0xc2c6cc, { metal: 0.9, rough: 0.35 });
  g.add(at(rbox(L + mm(0.4), mm(0.5), W + mm(0.4), steel, mm(0.15)), 0, y0 + H + mm(0.25), 0));
  g.add(at(rbox(mm(47), mm(0.1), mm(1.6), pbr(0x050506, { rough: 0.9 }), 0), 0, y0 + H + mm(0.52), 0));
  // uç montaj kulakları
  for (const s of [-1, 1]) g.add(at(rbox(mm(0.5), H + mm(0.4), mm(4), steel, 0), s * (L / 2 + mm(0.2)), y0 + H / 2, 0));
  const lab = vText([`B${fmtOhm(c.props.resistance)}`, '60mm  B103'], mm(16), mm(4.6), { color: '#c9ccd1', weight: 700 });
  lab.position.set(mm(14), y0 + H / 2, W / 2 + mm(0.03));
  g.add(lab);
  const knob = new THREE.Group();
  knob.position.set(0, y0 + H + mm(0.5), 0);
  knob.add(at(rbox(mm(1), mm(7), mm(3), steel, 0), 0, mm(3.5), 0));
  const cap = rbox(mm(9), mm(7), mm(12), pbr(0x1b1c1f, { rough: 0.5 }), mm(1.2));
  knob.add(at(cap, 0, mm(7) + mm(3.5), 0));
  knob.add(at(rbox(mm(1), mm(0.2), mm(11.6), pbr(0xf2f2f0, { rough: 0.5 }), 0), 0, mm(14.05), 0));
  knob.add(at(rbox(mm(9.2), mm(1.4), mm(9), pbr(0x26282c, { rough: 0.6 }), mm(0.4)), 0, mm(13.4), 0));
  g.add(knob);
  for (const [px, pz] of pins) g.add(strip([px, y0 + mm(0.4), pz], [px, 0, pz], mm(0.9), mm(0.35)));
  g.userData.knob = knob;
  g.userData.travel = mm(45);
  knob.position.x = ((Number(c.props.position) || 0) / 100 - 0.5) * mm(45);
  return g;
}

// ---------------------------------------------------------------- LDR / NTC

/** GL5528 LDR: Ø5 mm seramik disk, zigzag CdS izi, şeffaf epoksi kaplama; duyarlı yüz yukarı */
function ldr(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(6);
  const R = mm(2.55);
  g.add(at(cylY(R, R, mm(1.8), M.ceramic(), 36), 0, y0 + mm(0.9), 0));
  const face = decal(R * 1.9, R * 1.9, (ctx, w, h) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2, 0, PI * 2);
    ctx.clip();
    ctx.fillStyle = '#b4541c';
    ctx.fillRect(0, 0, w, h);
    // birbirine geçmeli iki elektrot; aradaki CdS boşluğu yılankavi çizgi bırakır
    ctx.fillStyle = '#c9c3b4';
    const n = 9;
    const rowH = h / n;
    const gap = rowH * 0.32;
    ctx.fillRect(0, 0, w, rowH * 0.7);
    ctx.fillRect(0, h - rowH * 0.7, w, rowH * 0.7);
    for (let i = 1; i < n - 1; i++) {
      const y = i * rowH + gap / 2;
      const fromLeft = i % 2 === 1;
      const x0 = fromLeft ? 0 : w * 0.16;
      ctx.fillRect(x0, y, w * 0.84, rowH - gap);
    }
    ctx.restore();
  }, { opacity: 1 });
  face.rotation.x = -PI / 2;
  face.position.y = y0 + mm(1.81);
  g.add(face);
  g.add(at(lathe([[R, 0], [R * 0.9, mm(0.3)], [0, mm(0.4)]], pbr(0xfff6e0, { rough: 0.08, opacity: 0.35, noise: false }), 36), 0, y0 + mm(1.8), 0));
  pins.forEach(([px, pz], i) => {
    const fx = (i ? 1 : -1) * mm(1.7);
    g.add(wirePath([[fx, y0 + mm(0.2), 0], [fx, mm(3), 0], [px, mm(1.2), pz], [px, 0, pz]], mm(0.25)));
  });
  return g;
}

/** MF52 NTC: Ø2,5 mm parlak siyah epoksi damla, epoksi boyun, kalaylı bacaklar */
function ntc(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(7);
  const prof = [[0.0004, -mm(0.2)], [mm(0.5), -mm(0.15)], [mm(0.9), mm(0.4)], [mm(1.25), mm(1.3)], [mm(1.3), mm(2)], [mm(1.15), mm(2.7)], [mm(0.7), mm(3.15)], [0.0004, mm(3.3)]];
  const bead = lathe(prof, pbr(0x0b0b0d, { rough: 0.18, clearcoat: 0.8 }), 28);
  bead.scale.set(1, 1, 0.75);
  bead.position.y = y0;
  g.add(bead);
  pins.forEach(([px, pz], i) => {
    const fx = (i ? 1 : -1) * mm(0.55);
    g.add(wirePath([[fx, y0 + mm(0.5), 0], [fx, y0 - mm(2.2), 0], [px, mm(1.4), pz], [px, 0, pz]], mm(0.22)));
    g.add(at(cylY(mm(0.36), mm(0.3), mm(1.4), pbr(0x0b0b0d, { rough: 0.2 }), 10), fx, y0 - mm(0.6), 0));
  });
  return g;
}

// ---------------------------------------------------------------- bobin

/** Radyal tambur çekirdekli bobin (Bourns RLB1314): Ø12 × 14 mm ferrit makara, emaye bakır sargı */
function inductor(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(2.6);
  const Rf = mm(6);
  const H = mm(13.5);
  const fer = pbr(0x34363a, { rough: 0.82 });
  g.add(at(cylY(Rf, Rf, mm(1.6), fer, 40), 0, y0 + mm(0.8), 0));
  g.add(at(cylY(Rf, Rf, mm(1.6), fer, 40), 0, y0 + H - mm(0.8), 0));
  const prof = [[mm(2.5), y0 + mm(1.6)]];
  const turns = 22;
  const yA = y0 + mm(1.7);
  const yB = y0 + H - mm(1.7);
  for (let i = 0; i <= turns * 2; i++) prof.push([i % 2 ? mm(5.6) : mm(5.25), yA + ((yB - yA) * i) / (turns * 2)]);
  prof.push([mm(2.5), y0 + H - mm(1.6)]);
  g.add(lathe(prof, pbr(0xd0814a, { metal: 0.9, rough: 0.26 }), 40));
  // üstte değer baskısı
  const L = Number(c.props.inductance) || 10;
  const code = L >= 1 ? `${+L.toPrecision(3)}mH` : `${+(L * 1000).toPrecision(3)}µH`;
  g.add(at(printText([code], mm(8), mm(3), { color: '#d9dade', weight: 700, opacity: 0.8 }), 0, y0 + H + mm(0.01), 0));
  g.add(at(cylY(mm(1.1), mm(1.1), mm(0.6), pbr(0xb8652e, { metal: 0.8, rough: 0.35 }), 12), -mm(2.5), y0 - mm(0.1), 0), at(cylY(mm(1.1), mm(1.1), mm(0.6), pbr(0xb8652e, { metal: 0.8, rough: 0.35 }), 12), mm(2.5), y0 - mm(0.1), 0));
  pins.forEach(([px, pz], i) => {
    const fx = (i ? 1 : -1) * mm(2.5);
    g.add(wirePath([[fx, y0, 0], [fx, mm(1.8), 0], [px, mm(0.9), pz], [px, 0, pz]], mm(0.35)));
  });
  return g;
}

// ---------------------------------------------------------------- sigorta 5 × 20 mm, kart klipslerinde

let clipMat = null;
function fuse(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const yF = mm(7);
  const capR = mm(2.75);
  const capL = mm(6);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const glass = cylX(mm(2.5), mm(15), glassMat, 32);
  glass.position.y = yF;
  g.add(glass);
  for (const s of [-1, 1]) {
    const cap = latheX([[-capL / 2, 0.0005], [-capL / 2, capR * 0.92], [-capL / 2 + mm(0.4), capR], [capL / 2 - mm(0.4), capR], [capL / 2, capR * 0.92], [capL / 2, 0.0005]], M.nickel(), 32);
    cap.position.set(s * (mm(10) - capL / 2), yF, 0);
    g.add(cap);
  }
  // eriyen tel ve atmış hali
  const wire = cylX(mm(0.09), mm(14), pbr(0xd0d4d8, { metal: 1, rough: 0.3 }), 8);
  wire.position.y = yF;
  g.add(wire);
  const broken = new THREE.Group();
  const bm = pbr(0x3a3a3c, { metal: 0.5, rough: 0.5 });
  broken.add(at(cylX(mm(0.09), mm(5.5), bm, 8), -mm(4.2), yF - mm(0.2), 0), at(cylX(mm(0.09), mm(5.5), bm, 8), mm(4.2), yF + mm(0.15), 0));
  broken.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(0.35), 10, 8), bm), -mm(1.4), yF - mm(0.25), 0), at(new THREE.Mesh(new THREE.SphereGeometry(mm(0.3), 10, 8), bm), mm(1.5), yF + mm(0.2), 0));
  const soot = cylX(mm(2.4), mm(5), new THREE.MeshBasicMaterial({ color: 0x2a2620, transparent: true, opacity: 0.35, depthWrite: false }), 24);
  soot.position.y = yF;
  broken.add(soot);
  broken.visible = false;
  g.add(broken);
  const rating = Number(c.props.rating) || 0.5;
  const capTxt = vText([rating < 1 ? `T${Math.round(rating * 1000)}mA` : `T${+rating.toPrecision(2)}A`, '250V'], mm(5), mm(3.4), { color: '#3a3d42', weight: 800 });
  capTxt.position.set(-(mm(10) - capL / 2), yF, capR + mm(0.02));
  g.add(capTxt);
  // klipsler (kalaylı fosfor bronz): yarım çember kavrama + gövde + taban + pin
  clipMat ??= new THREE.MeshStandardMaterial({ color: 0xd2d6da, metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
  const rC = capR + mm(0.25);
  for (const [px, pz] of pins) {
    const s = Math.sign(px) || 1;
    const cx = s * mm(7.2);
    const geo = new THREE.CylinderGeometry(rC, rC, mm(5.2), 24, 1, true, -0.55, PI + 1.1);
    geo.rotateZ(-PI / 2);
    const arm = new THREE.Mesh(geo, clipMat);
    arm.position.set(cx, yF, pz);
    g.add(arm);
    for (const sz of [-1, 1]) g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(5.2), yF - mm(1.4), mm(0.3)), clipMat), cx, (yF + mm(1.4)) / 2 - mm(0.2), pz + sz * rC * 0.62));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(5.6), mm(0.35), rC * 1.4), clipMat), cx, mm(1.25), pz));
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.35), mm(3.4), mm(3.2)), clipMat), cx + s * mm(2.9), yF - mm(1.6), pz));
    g.add(strip([px, mm(1.3), pz], [px, 0, pz], mm(1), mm(0.4), clipMat));
  }
  Object.assign(g.userData, { wire, broken, glassMat });
  return g;
}

// ---------------------------------------------------------------- süperkapasitör

function capLabelDraw(ctx, w, h, F) {
  ctx.fillStyle = '#121316';
  ctx.fillRect(0, 0, w, h);
  // eksi şeridi (+x yüzü: u = 0,75)
  const sw = w * 0.16;
  const sx = w * 0.75 - sw / 2;
  ctx.fillStyle = '#c9a84a';
  ctx.fillRect(sx, 0, sw, h);
  ctx.fillStyle = '#121316';
  ctx.font = `900 ${sw * 0.8}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) ctx.fillText('−', sx + sw / 2, h * (0.15 + i * 0.23));
  ctx.save();
  ctx.translate(w * 0.5, h / 2);
  ctx.rotate(-PI / 2);
  ctx.fillStyle = '#d9b75a';
  const big = Math.min(h * 0.13, w * 0.09);
  ctx.font = `800 ${big}px Arial`;
  ctx.fillText(`${F}F`, 0, -big * 1.1);
  ctx.fillText('5.5V', 0, 0);
  ctx.font = `600 ${big * 0.65}px Arial`;
  ctx.fillText('SUPERCAP  EDLC', 0, big * 1.05);
  ctx.restore();
}

function fmtF(uF) {
  const F = (Number(uF) || 1e6) / 1e6;
  return F < 1 ? String(+F.toPrecision(2)).replace(/^0/, '0') : F.toFixed(1);
}

function supercap(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const r = mm(6.25);
  const L = mm(20);
  const lift = mm(0.6);
  const can = new THREE.Group();
  g.add(can);
  const F = fmtF(c.props.capacitance);
  const tex = canvasTex(512, 256, (ctx, w, h) => capLabelDraw(ctx, w, h, F));
  tex.wrapS = THREE.RepeatWrapping;
  const sleeveMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, roughnessMap: grainTex() });
  const sideH = L - mm(2.4);
  can.add(at(new THREE.Mesh(new THREE.CylinderGeometry(r, r, sideH, 48, 1, true, -PI), sleeveMat), 0, lift + mm(1.6) + sideH / 2, 0));
  const dark = pbr(0x121316, { rough: 0.35 });
  can.add(lathe([[r * 0.86, lift], [r, lift + mm(0.5)], [r, lift + mm(1.6)]], dark, 48));
  can.add(lathe([[r, lift + mm(1.6) + sideH], [r, lift + L - mm(0.4)], [r * 0.92, lift + L]], dark, 48));
  can.add(at(cylY(r * 0.92, r * 0.92, mm(0.05), M.alu(), 40), 0, lift + L - mm(0.02), 0));
  can.add(at(printText(['+  5.5V'], r * 1.2, r * 0.5, { color: '#5b6068', opacity: 0.7 }), 0, lift + L + mm(0.01), 0));
  g.add(at(cylY(r * 0.85, r * 0.85, mm(0.4), M.rubber(), 32), 0, lift + mm(0.15), 0));
  pins.forEach(([px, pz], i) => {
    const fx = (i ? 1 : -1) * mm(2.5);
    g.add(wirePath([[fx, lift + mm(0.3), 0], [fx, mm(0.4), 0], [px, 0, pz]], mm(0.3)));
  });
  Object.assign(g.userData, { can, tex, F });
  return g;
}

function updSupercap(obj, c) {
  const ud = obj.userData;
  const F = fmtF(c.props.capacitance);
  if (F !== ud.F) {
    ud.F = F;
    const cv = ud.tex.userData.canvas;
    capLabelDraw(cv.getContext('2d'), cv.width, cv.height, F);
    ud.tex.needsUpdate = true;
  }
  if (c.props.blown) {
    ud.can.scale.set(1.06, 0.97, 1.06);
    ud.can.rotation.z = 0.05;
  } else {
    ud.can.scale.set(1, 1, 1);
    ud.can.rotation.z = 0;
  }
}

// ---------------------------------------------------------------- EI trafo

function lamTex(vertical) {
  const t = canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#6f747b';
    ctx.fillRect(0, 0, w, h);
    const n = 22;
    for (let i = 0; i < n; i++) {
      const p = (i / n) * (vertical ? w : h);
      ctx.fillStyle = i % 2 ? 'rgba(40,44,50,0.55)' : 'rgba(150,156,164,0.35)';
      if (vertical) ctx.fillRect(p, 0, (vertical ? w : h) / n / 2.5, h);
      else ctx.fillRect(0, p, w, h / n / 2.5);
    }
  });
  return t;
}

/** EI24 kart tipi trafo: 20 × 24 mm laminasyon paketi (10 mm), iki odacıklı makara (primer −x, sekonder +x) */
function transformer(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const nyl = pbr(0x18191b, { rough: 0.55 });
  const baseY = mm(0.6);
  const baseH = mm(3.6);
  g.add(at(rbox(mm(23), baseH, mm(20), nyl, mm(0.6)), 0, baseY + baseH / 2, 0));
  const cy0 = baseY + baseH;
  const CX = mm(20);
  const CY = mm(24);
  const CZ = mm(10);
  const steelSide = new THREE.MeshStandardMaterial({ map: lamTex(true), metalness: 0.6, roughness: 0.45 });
  const steelTop = new THREE.MeshStandardMaterial({ map: lamTex(false), metalness: 0.6, roughness: 0.45 });
  const face = pbr(0x80858c, { metal: 0.7, rough: 0.42 });
  const core = new THREE.Mesh(new THREE.BoxGeometry(CX, CY, CZ), [steelSide, steelSide, steelTop, steelTop, face, face]);
  core.position.set(0, cy0 + CY / 2, 0);
  g.add(core);
  // E–I ek yeri ve kaynak dikişleri (ön/arka yüz)
  for (const sz of [-1, 1]) {
    g.add(at(rbox(mm(0.25), CY, mm(0.05), pbr(0x3a3d42, { rough: 0.6 }), 0), mm(6.5), cy0 + CY / 2, sz * (CZ / 2 + mm(0.01))));
    for (const sx of [-1, 1]) g.add(at(rbox(mm(0.8), CY * 0.5, mm(0.12), pbr(0x4a4c50, { metal: 0.5, rough: 0.7 }), 0), sx * (CX / 2 - mm(1.5)), cy0 + CY / 2, sz * (CZ / 2 + mm(0.03))));
  }
  // sargı (sarı polyester bant) ön ve arkadan taşar; makara flanşları
  const yc = cy0 + CY / 2;
  const tape = pbr(0xe8c437, { rough: 0.5 });
  for (const sx of [-1, 1]) g.add(at(rbox(mm(5.6), mm(13), mm(17), tape, mm(2)), sx * mm(3.2), yc, 0));
  for (const x of [-mm(6.4), 0, mm(6.4)]) g.add(at(rbox(mm(0.9), mm(15.5), mm(18.4), nyl, mm(0.3)), x, yc, 0));
  // etiket
  const ratio = Number(c.props.ratio) || 0.1;
  const sec = Math.round(230 * ratio * 10) / 10;
  for (const sz of [-1, 1]) {
    const lbl = vText(['PRI', '230V~'], mm(4.6), mm(5), { color: '#2b2412', weight: 800, ry: sz > 0 ? 0 : PI, scale: 0.4 });
    lbl.position.set(-mm(3.2) * sz, yc, sz * mm(8.52));
    const lbl2 = vText(['SEC', `${sec}V~`], mm(4.6), mm(5), { color: '#2b2412', weight: 800, ry: sz > 0 ? 0 : PI, scale: 0.4 });
    lbl2.position.set(mm(3.2) * sz, yc, sz * mm(8.52));
    g.add(lbl, lbl2);
  }
  g.add(at(printText(['EI24  2VA', '50/60Hz'], mm(12), mm(6), { color: '#22252a', weight: 800, opacity: 0.75 }), 0, cy0 + CY + mm(0.01), 0));
  // kare pinler
  for (const [px, pz] of pins) {
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(0.8), baseY + mm(0.4), mm(0.8)), M.tin()), px, (baseY + mm(0.4)) / 2, pz));
    g.add(at(cylY(mm(1.1), mm(1.3), mm(0.6), nyl, 12), px, baseY + mm(0.1), pz));
  }
  return g;
}

// ---------------------------------------------------------------- anahtarlar

/** MTS-101 minyatür toggle (SPST): 13 × 7,9 mm gövde, M6 dişli burç, krom kol */
function toggleSwitch(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(3.8);
  const bodyH = mm(7.6);
  g.add(at(rbox(mm(13), bodyH, mm(7.9), pbr(0x1a1b1e, { rough: 0.55 }), mm(0.5)), 0, y0 + bodyH / 2, 0));
  const frame = pbr(0xc8ccd1, { metal: 0.95, rough: 0.3 });
  g.add(at(rbox(mm(13.4), mm(0.6), mm(8.3), frame, mm(0.1)), 0, y0 + bodyH + mm(0.3), 0));
  for (const s of [-1, 1]) g.add(at(rbox(mm(13.4), mm(3), mm(0.3), frame, 0), 0, y0 + bodyH - mm(1.2), s * mm(4.1)));
  const thr = [[0.0005, 0]];
  for (let i = 0; i <= 14; i++) thr.push([i % 2 ? mm(2.85) : mm(3), (i / 14) * mm(6)]);
  thr.push([mm(2.2), mm(6)], [0.0005, mm(6)]);
  const by = y0 + bodyH + mm(0.6);
  g.add(at(lathe(thr, frame, 24), 0, by, 0));
  g.add(at(cylY(mm(5), mm(5), mm(2), M.nickel(), 6), 0, by + mm(1), 0));
  g.add(at(cylY(mm(5.5), mm(5.5), mm(0.3), M.nickel(), 28), 0, by + mm(2.15), 0));
  const hinge = new THREE.Group();
  hinge.position.set(0, by + mm(5), 0);
  const lever = lathe([[0.0005, 0], [mm(1.1), 0], [mm(1.3), mm(6)], [mm(1.55), mm(9)], [mm(1.45), mm(10)], [mm(0.9), mm(10.6)], [0.0005, mm(10.7)]], pbr(0xe3e6ea, { metal: 1, rough: 0.15 }), 20);
  hinge.add(lever);
  hinge.add(at(new THREE.Mesh(new THREE.SphereGeometry(mm(1.5), 16, 10), pbr(0xe3e6ea, { metal: 1, rough: 0.15 })), 0, 0, 0));
  g.add(hinge);
  // lehim tırnakları (4,7 mm aralık) → terminale kıvrık
  pins.forEach(([px, pz], i) => {
    const sx = (i ? 1 : -1) * mm(2.35);
    g.add(strip([sx, y0 + mm(0.3), 0], [sx, mm(1.8), 0], mm(2), mm(0.5)));
    g.add(strip([sx, mm(1.9), 0], [px, mm(0.6), pz], mm(0.9), mm(0.45)));
    g.add(strip([px, mm(0.7), pz], [px, 0, pz], mm(0.9), mm(0.45)));
  });
  const ang = c.props.closed ? -0.38 : 0.38;
  hinge.rotation.z = ang;
  Object.assign(g.userData, { hinge, angle: ang });
  return g;
}

/** 6 × 6 mm dokunsal buton (TS-665 7,3 mm): siyah gövde, metal kapak, yuvarlak düğme */
function tact(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(1.4);
  g.add(at(rbox(mm(6), mm(3.4), mm(6), pbr(0x1a1b1d, { rough: 0.6 }), mm(0.25)), 0, y0 + mm(1.7), 0));
  const steel = pbr(0xc6cacf, { metal: 0.95, rough: 0.32 });
  g.add(at(rbox(mm(6.1), mm(0.3), mm(6.1), steel, mm(0.1)), 0, y0 + mm(3.55), 0));
  for (const s of [-1, 1]) g.add(at(rbox(mm(2), mm(2.6), mm(0.3), steel, 0), 0, y0 + mm(2.3), s * mm(3.1)));
  for (const [dx, dz] of [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]) g.add(at(cylY(mm(0.45), mm(0.45), mm(0.25), steel, 10), mm(dx), y0 + mm(3.78), mm(dz)));
  const capY = y0 + mm(3.7);
  const capG = new THREE.Group();
  capG.position.y = capY;
  capG.add(at(cylY(mm(1.75), mm(1.75), mm(3.4), pbr(0x202124, { rough: 0.5 }), 28), 0, mm(1.7), 0));
  capG.add(at(lathe([[mm(1.75), 0], [mm(1.6), mm(0.2)], [0, mm(0.2)]], pbr(0x202124, { rough: 0.5 }), 28), 0, mm(3.4), 0));
  g.add(capG);
  // 4 bacak: her yandaki iki bacak birlikte o yanın terminaline iner
  pins.forEach(([px, pz], i) => {
    const s = i ? 1 : -1;
    for (const sz of [-1, 1]) {
      const z = sz * mm(2.25);
      g.add(wirePath([[s * mm(2.9), y0 + mm(0.6), z], [s * mm(3.5), y0 + mm(0.6), z], [s * mm(3.7), mm(1.2), z * 0.5], [px, mm(0.5), pz], [px, 0, pz]], mm(0.3), M.tin(), 6));
    }
  });
  Object.assign(g.userData, { capG, capY });
  if (c.props.pressed) capG.position.y = capY - mm(0.9);
  return g;
}

/** SS12D00 sürgülü anahtar (2,54 mm adımlı): 8,6 × 4,4 × 4 mm metal kılıf, 1,6 mm siyah sürgü */
function slideSwitch(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(1.6);
  const H = mm(4);
  g.add(at(rbox(mm(8.6), mm(1.2), mm(4.4), pbr(0x17181a, { rough: 0.6 }), mm(0.2)), 0, y0 + mm(0.6), 0));
  const tin = pbr(0xd3d7db, { metal: 1, rough: 0.28 });
  g.add(at(rbox(mm(8.7), H - mm(1.1), mm(4.5), tin, mm(0.2)), 0, y0 + mm(1.2) + (H - mm(1.2)) / 2, 0));
  g.add(at(rbox(mm(5.4), mm(0.1), mm(2), pbr(0x09090a, { rough: 0.9 }), 0), 0, y0 + H + mm(0.01), 0));
  for (const s of [-1, 1]) g.add(at(rbox(mm(1.2), mm(1.6), mm(0.25), tin, 0), s * mm(3), y0 + mm(0.6), s * mm(2.3)));
  const knob = new THREE.Group();
  knob.position.set(0, y0 + H, 0);
  knob.add(at(rbox(mm(1.6), mm(4), mm(1.6), pbr(0x141517, { rough: 0.5 }), mm(0.2)), 0, mm(2), 0));
  g.add(knob);
  for (const [px, pz] of pins) g.add(strip([px, y0 + mm(0.2), pz], [px, 0, pz], mm(0.5), mm(0.3)));
  const kx = c.props.toB ? mm(1) : -mm(1);
  knob.position.x = kx;
  Object.assign(g.userData, { knob, kx });
  return g;
}

/** KF1001-04 DIP anahtar: 0,3" DIP, kırmızı gövde, beyaz sürgüler */
function dipSwitch(c) {
  const g = new THREE.Group();
  const P = localTerminals(c);
  const xs = P.map((p) => p.x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const L = Math.max(...xs) - Math.min(...xs) + mm(3.2);
  const W = mm(9.6);
  const y0 = mm(0.8);
  const H = mm(4.4);
  const red = pbr(0xc61f27, { rough: 0.45 });
  g.add(at(rbox(L, H, W, red, mm(0.4)), cx, y0 + H / 2, 0));
  const knobs = [];
  for (let k = 0; k < 4; k++) {
    const x = P[k].x;
    g.add(at(rbox(mm(1.7), mm(0.6), mm(4.6), pbr(0x2a0b0d, { rough: 0.8 }), mm(0.1)), x, y0 + H - mm(0.28), 0));
    const kn = rbox(mm(1.3), mm(1.2), mm(1.9), pbr(0xf1f0ec, { rough: 0.45 }), mm(0.2));
    kn.position.set(x, y0 + H + mm(0.1), 0);
    g.add(kn);
    knobs.push(kn);
  }
  const top = printText(['ON ↑         KF1001'], L * 0.96, mm(1.8), { color: '#fbe9e9', weight: 800, opacity: 0.95, align: 'left' });
  g.add(at(top, cx, y0 + H + mm(0.01), -W / 2 + mm(1.3)));
  for (let k = 0; k < 4; k++) g.add(at(printText([String(k + 1)], mm(1.5), mm(1.6), { color: '#fbe9e9', weight: 800 }), P[k].x, y0 + H + mm(0.01), W / 2 - mm(1.3)));
  for (const p of P) g.add(strip([p.x, y0 + mm(0.4), p.z], [p.x, 0, p.z], mm(0.5), mm(0.25)));
  for (const s of [-1, 1]) for (const p of P.slice(0, 4)) g.add(at(rbox(mm(1.2), mm(0.3), mm(1.2), M.tin(), 0), p.x, y0 - mm(0.1), s * mm(3.81)));
  const ud = { knobs, kOn: -mm(1.15), kOff: mm(1.15) };
  knobs.forEach((kn, i) => (kn.position.z = c.props[`s${i + 1}`] ? ud.kOn : ud.kOff));
  Object.assign(g.userData, ud);
  return g;
}

/** Cam reed anahtar (MDSR-10 tipi): Ø2 × 10 mm cam tüp, iki ferromanyetik dil + mıknatıs */
function reed(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const yg = mm(3.2);
  const Lg = mm(10);
  const r = mm(1);
  const glass = latheX([[-Lg / 2 - mm(0.4), mm(0.3)], [-Lg / 2, r * 0.85], [-Lg / 2 + mm(0.8), r], [Lg / 2 - mm(0.8), r], [Lg / 2, r * 0.85], [Lg / 2 + mm(0.4), mm(0.3)]], pbr(0xc9e8d2, { rough: 0.04, opacity: 0.5, noise: false }), 24);
  glass.position.y = yg;
  g.add(glass);
  const reedMat = pbr(0xa8acb2, { metal: 0.9, rough: 0.35 });
  const gold = M.gold();
  g.add(at(rbox(mm(6), mm(0.15), mm(0.7), reedMat, 0), -mm(2.4), yg + mm(0.18), 0));
  g.add(at(rbox(mm(1.4), mm(0.16), mm(0.7), gold, 0), mm(0.2), yg + mm(0.18), 0));
  const blade = new THREE.Group();
  blade.position.set(Lg / 2 - mm(0.2), yg - mm(0.18), 0);
  blade.add(at(rbox(mm(6), mm(0.15), mm(0.7), reedMat, 0), -mm(3), 0, 0));
  blade.add(at(rbox(mm(1.4), mm(0.16), mm(0.7), gold, 0), -mm(5.3), 0, 0));
  g.add(blade);
  pins.forEach(([px, pz], i) => {
    const s = i ? 1 : -1;
    g.add(wirePath([[s * (Lg / 2 - mm(0.5)), yg, 0], [s * (Lg / 2 + mm(0.4)), yg, 0], [px, yg - mm(0.7), pz], [px, 0, pz]], mm(0.25), M.nickel(), 8));
  });
  // mıknatıs (kırmızı N / mavi S çubuk, 12 × 4 × 4 mm)
  const magnet = new THREE.Group();
  magnet.add(at(rbox(mm(6), mm(4), mm(4), pbr(0xd12a2a, { rough: 0.45 }), mm(0.4)), -mm(3), 0, 0));
  magnet.add(at(rbox(mm(6), mm(4), mm(4), pbr(0x2457c8, { rough: 0.45 }), mm(0.4)), mm(3), 0, 0));
  const nLab = printText(['N'], mm(3), mm(3), { color: '#ffffff', weight: 900 });
  const sLab = printText(['S'], mm(3), mm(3), { color: '#ffffff', weight: 900 });
  magnet.add(at(nLab, -mm(3), mm(2.01), 0), at(sLab, mm(3), mm(2.01), 0));
  const far = -mm(18);
  const near = -mm(5);
  magnet.position.set(0, yg, c.props.magnet ? near : far);
  g.add(magnet);
  blade.rotation.z = c.props.magnet ? -0.035 : 0;
  Object.assign(g.userData, { magnet, blade, near, far });
  return g;
}

/** SW-520D bilyeli eğim anahtarı: Ø6 × 12 mm metal kutu, siyah epoksi taban */
function tilt(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const y0 = mm(3);
  const r = mm(3);
  const H = mm(12);
  const can = new THREE.Group();
  can.position.set(0, y0, 0);
  can.add(at(cylY(r * 0.96, r * 0.96, mm(1), pbr(0x141416, { rough: 0.6 }), 28), 0, mm(0.5), 0));
  can.add(lathe([[r, mm(0.8)], [r, H - mm(1.2)], [r * 0.9, H - mm(0.6)], [r * 0.8, H - mm(0.6)], [r * 0.76, H], [0.0005, H]], pbr(0xb4b9bf, { metal: 0.9, rough: 0.32 }), 32));
  can.add(at(lathe([[r * 1.02, 0], [r * 1.02, mm(1.6)]], pbr(0xb4b9bf, { metal: 0.9, rough: 0.32 }), 32), 0, mm(0.6), 0));
  for (const s of [-1, 1]) can.add(at(cylY(mm(0.25), mm(0.25), mm(1.6), M.tin(), 8), s * mm(1.25), -mm(0.6), 0));
  g.add(can);
  pins.forEach(([px, pz], i) => {
    const fx = (i ? 1 : -1) * mm(1.25);
    g.add(wirePath([[fx, y0 - mm(1.2), 0], [fx, mm(1.6), 0], [px, mm(0.8), pz], [px, 0, pz]], mm(0.25)));
  });
  can.rotation.z = c.props.tilted ? 0.55 : 0;
  g.userData.can = can;
  return g;
}

// ---------------------------------------------------------------- röle

/** Songle SRD-05VDC-SL-C: 19 × 15,5 × 15 mm, yarı saydam mavi kapak (bobin ve palet görünür) */
function relay(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const L = mm(19);
  const W = mm(15.5);
  const H = mm(15);
  const baseH = mm(1.8);
  const y0 = mm(0.4);
  g.add(at(rbox(L, baseH, W, pbr(0x141518, { rough: 0.6 }), mm(0.3)), 0, y0 + baseH / 2, 0));
  const yb = y0 + baseH;
  // iç: bobin (siyah bant + bakır), demir boyunduruk, palet, kontaklar
  const coil = new THREE.Group();
  coil.add(at(cylX(mm(4.2), mm(8.6), pbr(0x9a4b1f, { metal: 0.7, rough: 0.35 }), 24), 0, 0, 0));
  coil.add(at(cylX(mm(4.3), mm(6.4), pbr(0x1d1e21, { rough: 0.6 }), 24), 0, 0, 0));
  for (const s of [-1, 1]) coil.add(at(cylX(mm(5), mm(0.8), pbr(0x202124, { rough: 0.5 }), 24), s * mm(4.6), 0, 0));
  coil.position.set(-mm(3.5), yb + mm(5.6), -mm(1));
  g.add(coil);
  const iron = pbr(0x7d838a, { metal: 0.8, rough: 0.45 });
  g.add(at(rbox(mm(1), mm(11), mm(6), iron, 0), -mm(8.6), yb + mm(5.5), -mm(1)));
  g.add(at(rbox(mm(10), mm(1), mm(6), iron, 0), -mm(4), yb + mm(10.7), -mm(1)));
  const arm = new THREE.Group();
  arm.position.set(-mm(8.4), yb + mm(11.4), -mm(1));
  arm.add(at(rbox(mm(12), mm(0.8), mm(5.5), iron, 0), mm(6), 0, 0));
  arm.add(at(rbox(mm(6), mm(0.3), mm(2), pbr(0xc9ced4, { metal: 1, rough: 0.3 }), 0), mm(14), mm(0.2), 0));
  g.add(arm);
  const cu = pbr(0xc98a4a, { metal: 1, rough: 0.3 });
  g.add(at(rbox(mm(0.8), mm(11), mm(3), cu, 0), mm(7.5), yb + mm(5.5), -mm(4)), at(rbox(mm(0.8), mm(11), mm(3), cu, 0), mm(7.5), yb + mm(5.5), mm(4)));
  g.add(at(cylY(mm(0.9), mm(0.9), mm(0.6), M.solder(), 12), mm(5.6), yb + mm(10.2), 0), at(cylY(mm(0.9), mm(0.9), mm(0.6), M.solder(), 12), mm(5.6), yb + mm(12.8), 0));
  // kapak
  const cover = new THREE.MeshStandardMaterial({ color: 0x2a5fd6, roughness: 0.28, metalness: 0.05, transparent: true, opacity: 0.7 });
  g.add(at(rbox(L, H - baseH, W, cover, mm(0.6)), 0, yb + (H - baseH) / 2, 0));
  const lbl = decal(L * 0.92, W * 0.86, (ctx, w, h) => {
    ctx.fillStyle = '#eef3fb';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${h * 0.17}px Arial`;
    ctx.fillText('SONGLE', w * 0.5, h * 0.14);
    ctx.font = `700 ${h * 0.1}px Arial`;
    ctx.fillText('SRD-05VDC-SL-C', w * 0.5, h * 0.33);
    ctx.font = `600 ${h * 0.078}px Arial`;
    ctx.fillText('10A 250VAC  10A 125VAC', w * 0.5, h * 0.5);
    ctx.fillText('10A 30VDC   10A 28VDC', w * 0.5, h * 0.63);
    ctx.font = `800 ${h * 0.09}px Arial`;
    ctx.fillText('CE   ⓇⓊ', w * 0.25, h * 0.86);
    // devre sembolü: bobin + değişken kontak
    ctx.strokeStyle = '#eef3fb';
    ctx.lineWidth = h * 0.015;
    const sx = w * 0.62;
    const sy = h * 0.86;
    ctx.strokeRect(sx, sy - h * 0.06, w * 0.07, h * 0.12);
    ctx.beginPath();
    ctx.moveTo(sx + w * 0.12, sy + h * 0.06);
    ctx.lineTo(sx + w * 0.22, sy - h * 0.05);
    ctx.moveTo(sx + w * 0.2, sy - h * 0.08);
    ctx.lineTo(sx + w * 0.27, sy - h * 0.08);
    ctx.moveTo(sx + w * 0.2, sy + h * 0.06);
    ctx.lineTo(sx + w * 0.27, sy + h * 0.06);
    ctx.stroke();
  }, { opacity: 0.95 });
  lbl.rotation.x = -PI / 2;
  lbl.position.set(0, yb + H - baseH + mm(0.02), 0);
  g.add(lbl);
  for (const [px, pz] of pins) {
    g.add(at(new THREE.Mesh(new THREE.BoxGeometry(mm(1.1), y0 + mm(0.6), mm(0.5)), M.tin()), px, (y0 + mm(0.6)) / 2, pz));
  }
  Object.assign(g.userData, { arm, on: false, armA: 0 });
  return g;
}

function updRelay(obj, c, r, dt) {
  const ud = obj.userData;
  const tgt = r?.on ? -0.09 : 0;
  ud.armA = dt ? ease(ud.armA, tgt, dt, 30) : tgt;
  ud.arm.rotation.z = ud.armA;
}

// ---------------------------------------------------------------- RGB LED (5 mm, 4 bacak)

function rgbled(c) {
  const g = new THREE.Group();
  const pins = T(c);
  const D = mm(5);
  const r = D / 2;
  const fl = r + mm(0.4);
  const Hd = mm(8.6);
  const lift = mm(3);
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.38, metalness: 0, transparent: true, opacity: 0.9, emissive: 0x000000, emissiveIntensity: 0 });
  const prof = [[0.0005, 0], [fl, 0], [fl, mm(1)], [r, mm(1)], [r, Hd - r]];
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * (PI / 2);
    prof.push([r * Math.cos(a), Hd - r + r * Math.sin(a)]);
  }
  const dome = lathe(prof, domeMat, 40);
  dome.position.y = lift;
  g.add(dome);
  // iç çerçeve: ortak katot yansıtıcı kabı + üç renk yongası
  const fm = pbr(0xbfc3c8, { metal: 1, rough: 0.3 });
  const xs = pins.map((_, i) => (i - 1.5) * mm(2.54) * 0.55);
  xs.forEach((x) => g.add(at(rbox(mm(0.5), mm(3.2), mm(0.5), fm, 0), x, lift + mm(1.8), 0)));
  g.add(at(rbox(mm(1.8), mm(0.6), mm(0.9), fm, 0), xs[1], lift + mm(3.6), 0));
  [0xff2020, 0x20e040, 0x2050ff].forEach((col, i) => g.add(at(rbox(mm(0.3), mm(0.2), mm(0.3), pbr(col, { rough: 0.4 }), 0), xs[1] - mm(0.5) + i * mm(0.5), lift + mm(4), 0)));
  // bacaklar: gövdede 2,54 mm adım, terminallere açılır; ortak bacak en uzun
  pins.forEach(([px, pz], i) => {
    const fx = (i - 1.5) * mm(2.54);
    g.add(wirePath([[fx, lift + mm(0.3), 0], [fx, lift - mm(1.2), 0], [px, mm(1), pz], [px, 0, pz]], mm(0.22)));
  });
  const domeY = lift + Hd - r;
  addGlow(g, { y: domeY, radius: r, color: 0xffffff });
  Object.assign(g.userData, { domeMat, glow: { y: lift + Hd, color: 0xffffff } });
  return g;
}

// ---------------------------------------------------------------- kayıt

export const MODELS = {
  battery: { build: battery },
  dcsupply: { build: (c) => benchSupply(c, false), update: updDc },
  acsource: { build: (c) => benchSupply(c, true), update: updAc },
  ground: { build: ground },
  solar: {
    build: solar,
    update(obj, c) {
      const s = obj.userData.solar;
      if (s) s.top.emissiveIntensity = Math.min(1, (c.props.irradiance || 0) / 1000) * 0.25;
    },
  },
  potentiometer: { build: potentiometer, update: BASE.potentiometer.update },
  slidepot: {
    build: slidepot,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const x = ((Number(c.props.position) || 0) / 100 - 0.5) * ud.travel;
      ud.knob.position.x = ease(ud.knob.position.x, x, dt, 12);
    },
  },
  ldr: { build: ldr },
  ntc: { build: ntc },
  inductor: { build: inductor },
  fuse: { build: fuse, update: BASE.fuse.update },
  supercap: { build: supercap, update: updSupercap },
  transformer: { build: transformer },
  switch: {
    build: toggleSwitch,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.angle = ease(ud.angle, c.props.closed ? -0.38 : 0.38, dt, 12);
      ud.hinge.rotation.z = ud.angle;
    },
  },
  button: {
    build: tact,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const tgt = c.props.pressed ? ud.capY - mm(0.9) : ud.capY;
      ud.capG.position.y = ease(ud.capG.position.y, tgt, dt, 25);
    },
  },
  relay: { build: relay, update: updRelay },
  spdt: {
    build: slideSwitch,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.kx = ease(ud.kx, c.props.toB ? mm(1) : -mm(1), dt, 14);
      ud.knob.position.x = ud.kx;
    },
  },
  dipswitch: {
    build: dipSwitch,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.knobs.forEach((k, i) => {
        k.position.z = ease(k.position.z, c.props[`s${i + 1}`] ? ud.kOn : ud.kOff, dt, 18);
      });
    },
  },
  reed: {
    build: reed,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.magnet.position.z = ease(ud.magnet.position.z, c.props.magnet ? ud.near : ud.far, dt, 8);
      ud.blade.rotation.z = c.props.magnet ? -0.035 : 0;
    },
  },
  tilt: {
    build: tilt,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.can.rotation.z = ease(ud.can.rotation.z, c.props.tilted ? 0.55 : 0, dt, 8);
    },
  },
  rgbled: { build: rgbled, update: BASE.rgbled.update },
};
