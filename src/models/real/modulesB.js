// Gerçek ölçülü modeller (modulesB): sensör, sürücü, güç ve haberleşme breakout modülleri.
// Ölçüler üretici datasheet'lerinden ve yaygın klon kartlardan (mm); terminal konumları parça tanımlarından
// (localTerminals) alınır ve değiştirilmez: başlık pinleri / klemens bacakları tam terminal noktasında biter.
// Kart, 2,5 mm başlık gövdesinin üstünde durur (alt yüz y = 2,5 mm, 1,6 mm FR-4).
import * as THREE from 'three';
import { mm, UNIT_MM, M, pbr, at, rbox, cylY, cylX, lathe, printText, decal, canvasTex, wirePath, strip, extrudeXZ, circlePts, pcb, silkText, silkRect, silkPad, headerDown, maleHeaderUp, smd, electrolyticCan, to220 } from './kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { localTerminals } from '../../parts/index.js';

const u = mm;
const tmm = (v) => v * UNIT_MM; // sahne birimi → mm
const BY = mm(2.5); // kartın alt yüzü (başlık gövdesinin üstü)
const PT = mm(1.6); // FR-4 kalınlığı
const TOPY = BY + PT; // kartın üst yüzü
const ease = (cur, tgt, dt, k = 8) => cur + (tgt - cur) * Math.min(1, (dt || 0.016) * k);

// ---------------------------------------------------------------- serigrafi çizim yardımcıları (mm, kart merkezine göre)

function drawKit(ctx, S) {
  const X = (x) => S.x(u(x));
  const Z = (z) => S.z(u(z));
  const R = (r) => S.r(u(r));
  const stroke = (pts, lw, col) => {
    ctx.strokeStyle = col || S.silk;
    ctx.lineWidth = R(lw);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
    ctx.stroke();
  };
  return {
    ctx,
    S,
    text: (t, x, z, h = 1, o = {}) => silkText(ctx, S, t, u(x), u(z), h, o),
    rect: (x, z, w, d, lw = 0.15) => silkRect(ctx, S, u(x), u(z), u(w), u(d), lw),
    pad: (x, z, r = 0.85, sq = false) => silkPad(ctx, S, u(x), u(z), r, sq),
    line: (pts, lw = 0.15, col) => stroke(pts, lw, col),
    /** maske altındaki bakır yol (maskeden açık ton) */
    copper: (pts, w = 0.4, a = 0.14) => stroke(pts, w, `rgba(255,255,255,${a})`),
    circle(x, z, r, lw = 0.15, col) {
      ctx.strokeStyle = col || S.silk;
      ctx.lineWidth = R(lw);
      ctx.beginPath();
      ctx.arc(X(x), Z(z), R(r), 0, Math.PI * 2);
      ctx.stroke();
    },
    disc(x, z, r, col) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(X(x), Z(z), R(r), 0, Math.PI * 2);
      ctx.fill();
    },
    smdPad(x, z, w, d) {
      ctx.fillStyle = S.padCol;
      ctx.fillRect(X(x - w / 2), Z(z - d / 2), R(w), R(d));
    },
    arrow(x0, z0, x1, z1, lw = 0.18) {
      stroke([[x0, z0], [x1, z1]], lw);
      const a = Math.atan2(z1 - z0, x1 - x0);
      const hl = 0.6;
      ctx.fillStyle = S.silk;
      ctx.beginPath();
      ctx.moveTo(X(x1), Z(z1));
      ctx.lineTo(X(x1 - hl * Math.cos(a - 0.45)), Z(z1 - hl * Math.sin(a - 0.45)));
      ctx.lineTo(X(x1 - hl * Math.cos(a + 0.45)), Z(z1 - hl * Math.sin(a + 0.45)));
      ctx.fill();
    },
  };
}

/** Üst yüze basılı yazı (doku ≤ 512 px) */
function mark(lines, wMm, dMm, { color = '#c8cbd0', opacity = 0.85, weight = 600 } = {}) {
  const px = Math.max(16, Math.min(96, Math.floor(440 / Math.max(wMm, dMm))));
  return printText(lines, u(wMm), u(dMm), { color, opacity, weight, px });
}

/**
 * Modül kartı. w, d, cx, cz: mm (cx/cz dünya konumu). header: true (tüm uçlar), terminal dizisi ya da false.
 * label(x, z, p): pin yazısının yeri → [x, z, rot] (kart mm) | null. Dönüş: { g, top, ts, loc }
 * top: kart üst yüzündeki parça grubu (yerel koordinat birim; konumlar u(mm) ile verilir).
 */
function board(c, { w, d, cx = 0, cz = 0, color = 'blue', holes = [], draw, header = true, label, labelH = 0.9, finish } = {}) {
  const g = new THREE.Group();
  const W = u(w);
  const D = u(d);
  const ts = localTerminals(c);
  const loc = (p) => [tmm(p.x) - cx, tmm(p.z) - cz];
  const pins = header === true ? ts : header || [];
  const px = Math.min(190, Math.floor(512 / Math.max(W, D)));
  const P = pcb(W, D, {
    color,
    finish,
    px,
    holes: holes.map(([x, z, r = 1.5]) => [u(x), u(z), u(r)]),
    draw: (ctx, S) => {
      const k = drawKit(ctx, S);
      pins.forEach((p, i) => {
        const [x, z] = loc(p);
        k.pad(x, z, 0.9, i === 0);
        const L = label ? label(x, z, p, i) : [x, z - 2.6, 0];
        if (L) k.text(p.name, L[0], L[1], labelH, { rot: L[2] || 0 });
      });
      if (draw) draw(k);
    },
  });
  P.position.set(u(cx), BY, u(cz));
  g.add(P);
  const top = new THREE.Group();
  top.position.set(u(cx), TOPY, u(cz));
  g.add(top);
  if (pins.length) pinHeader(g, pins.map((p) => [p.x, p.z]));
  return { g, top, ts, loc };
}

/** Alttan çıkan erkek başlık + üstte lehim konisi (dünya birimleri) */
function pinHeader(g, pts) {
  g.add(headerDown(pts, BY, { above: PT + u(2.2) }));
  for (const [x, z] of pts) g.add(at(cylY(u(0.38), u(0.95), u(0.5), M.solder(), 10), x, TOPY + u(0.25), z));
}

/** Klemens bacakları: kart deliğinden (from) terminal noktasına (to) kart altında kıvrılarak iner (dünya birimleri) */
function legs(g, from, to) {
  from.forEach(([fx, fz], i) => {
    const [tx, tz] = to[i];
    g.add(wirePath([[fx, BY + u(0.6), fz], [fx, BY - u(0.4), fz], [tx, u(0.6), tz], [tx, -u(2), tz]], u(0.45), M.tin(), 6));
  });
}

/** Aynı malzemeli ağları tek ağda birleştirir (çizim çağrısı tasarrufu) */
function merged(meshes) {
  const geos = meshes.map((m) => {
    m.updateMatrix();
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    return g.applyMatrix4(m.matrix);
  });
  return new THREE.Mesh(mergeGeometries(geos), meshes[0].material);
}

// ---------------------------------------------------------------- SMD ve THT parça yardımcıları (mm, kart yerel)

const R0603 = (t, x, z, rot = 0) => t.add(smd('chip', u(x), u(z), 0, { w: 1.6, d: 0.8, h: 0.45, color: 0x151516, rot }));
const C0603 = (t, x, z, rot = 0) => t.add(smd('chip', u(x), u(z), 0, { w: 1.6, d: 0.8, h: 0.8, color: 0xa8865a, rot }));
const C0805 = (t, x, z, rot = 0) => t.add(smd('chip', u(x), u(z), 0, { w: 2.0, d: 1.25, h: 1.0, color: 0x9c7b50, rot }));
const L1206 = (t, x, z, rot = 0) => t.add(smd('chip', u(x), u(z), 0, { w: 3.2, d: 1.6, h: 1.1, color: 0x2a2b2e, rot }));

function sot23(t, x, z, rot = 0, label = '', n = 3) {
  const g = smd(n === 6 ? 'soic' : 'sot23', u(x), u(z), 0, n === 6 ? { w: 2.9, d: 1.6, h: 1.1, n: 6, rot } : { w: 2.9, d: 1.3, h: 1.0, rot });
  if (label) g.add(at(mark([label], 2.4, 1.0), 0, u(n === 6 ? 1.1 : 1.0) + u(0.115), 0));
  t.add(g);
  return g;
}

function soic(t, x, z, n, lines = [], { rot = 0, d = 3.9, h = 1.5, kind = 'soic', w } = {}) {
  const W = w ?? (kind === 'tssop' ? (n / 2) * 0.65 + 0.4 : (n / 2) * 1.27 - 0.2);
  const g = smd(kind, u(x), u(z), 0, { w: W, d, h, n, rot });
  if (lines.length) g.add(at(mark(lines, W * 0.86, d * 0.7), 0, u(h) + u(0.115), 0));
  t.add(g);
  return g;
}

/** SMA (DO-214AC) diyot: 4,3 × 2,6 × 2,2 mm, gri katot bandı */
function sma(t, x, z, label = 'SS34', rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(u(3.6), u(2.1), u(2.6), M.epoxy(), u(0.15)), 0, u(1.1), 0));
  g.add(at(rbox(u(0.5), u(0.02), u(2.4), pbr(0xb9bcc2, { rough: 0.5 }), 0), -u(1.3), u(2.16), 0));
  for (const s of [-1, 1]) g.add(at(rbox(u(1.0), u(0.25), u(1.5), M.tin(), 0), s * u(2.1), u(0.13), 0));
  g.add(at(mark([label], 2.4, 1.3), u(0.3), u(2.17), 0));
  g.position.set(u(x), 0, u(z));
  g.rotation.y = rot;
  t.add(g);
  return g;
}

/** Güç paketi (TO-263 / TO-252 / SOT-223): gövde + arka metal tab + ön bacaklar */
function powerPak(t, x, z, kind, lines, rot = 0) {
  const g = new THREE.Group();
  const P = { to263: [10.2, 4.4, 8.9, 5, 1.7, 8, 1.8], dpak: [6.6, 2.3, 6.1, 2, 4.57, 5.3, 1.2], sot223: [6.5, 1.6, 3.5, 3, 2.3, 3.0, 1.6] }[kind];
  const [w, h, d, n, pitch, tabW, tabD] = P;
  g.add(at(rbox(u(w), u(h), u(d), M.epoxy(), u(0.2)), 0, u(h / 2 + 0.05), 0));
  g.add(at(rbox(u(tabW), u(kind === 'sot223' ? h * 0.6 : 0.5), u(tabD), M.nickel(), 0), 0, u(kind === 'sot223' ? h * 0.3 : 0.25), -u(d / 2 + tabD / 2 - 0.1)));
  for (let i = 0; i < n; i++) {
    const lx = (i - (n - 1) / 2) * u(pitch);
    g.add(strip([lx, u(h * 0.4), u(d / 2)], [lx, u(0.12), u(d / 2 + 1.0)], u(kind === 'to263' ? 0.8 : 0.7), u(0.25)));
    g.add(at(rbox(u(0.8), u(0.25), u(1.2), M.tin(), 0), lx, u(0.12), u(d / 2 + 1.5)));
  }
  if (lines?.length) {
    const t2 = at(mark(lines, w * 0.82, d * 0.6), 0, u(h + 0.06), u(0.3));
    if (Math.abs(rot) > Math.PI / 2) t2.rotation.z = Math.PI; // yazı önden okunsun
    g.add(t2);
  }
  g.position.set(u(x), 0, u(z));
  g.rotation.y = rot;
  t.add(g);
  return g;
}

/** SMD kristal (metal kapaklı 5032 / HC-49S SMD) */
function xtal(t, x, z, w, d, h, label, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(u(w), u(0.5), u(d), M.ceramic(), u(0.1)), 0, u(0.25), 0));
  g.add(at(rbox(u(w - 0.4), u(h - 0.5), u(d - 0.4), M.nickel(), u(Math.min(d, w) * 0.2)), 0, u(0.5 + (h - 0.5) / 2), 0));
  if (label) g.add(at(mark([label], w * 0.7, d * 0.5, { color: '#3a3d42', opacity: 0.9 }), 0, u(h) + u(0.01), 0));
  g.position.set(u(x), 0, u(z));
  g.rotation.y = rot;
  t.add(g);
  return g;
}

// ---------------------------------------------------------------- gösterge LED'i (dinamik)

let glowT = null;
function glowTex() {
  if (glowT) return glowT;
  glowT = canvasTex(64, 64, (ctx, W, H) => {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.3, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  });
  return glowT;
}
const noRay = () => {};

/** 0603 SMD LED: beyaz gövde + renkli epoksi; { mesh, m, color, off, glow } döner (setLed ile sürülür) */
function led(t, x, z, color, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(u(1.6), u(0.3), u(0.8), pbr(0xece6d6, { rough: 0.5 }), u(0.05)), 0, u(0.15), 0));
  for (const s of [-1, 1]) g.add(at(rbox(u(0.3), u(0.32), u(0.82), M.tin(), 0), s * u(0.65), u(0.16), 0));
  const off = new THREE.Color(color).lerp(new THREE.Color(0xf2efe6), 0.62).multiplyScalar(0.8);
  const m = new THREE.MeshStandardMaterial({ color: off, emissive: color, emissiveIntensity: 0, roughness: 0.25, transparent: true, opacity: 0.92 });
  const lens = rbox(u(1.0), u(0.28), u(0.72), m, u(0.08));
  g.add(at(lens, 0, u(0.42), 0));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(u(4.5), u(4.5)), new THREE.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = u(0.6);
  glow.visible = false;
  glow.raycast = noRay;
  glow.userData.keep = true;
  g.add(glow);
  g.position.set(u(x), 0, u(z));
  g.rotation.y = rot;
  t.add(g);
  return { mesh: lens, m, color, off: off.getHex(), glow };
}
function setLed(l, on, k = 1) {
  if (!l) return;
  l.m.emissiveIntensity = on ? 2.6 * k : 0;
  l.m.color.setHex(on ? l.color : l.off);
  if (l.glow) l.glow.visible = !!on;
}

/** Yatay (kart kenarından dışarı bakan) 5 mm LED / IR alıcı: pedler (x ± 1,27, zPad), gövde −z yönünde */
function ledH(t, x, zPad, { dia = 5, mat, lift = 0.4 } = {}) {
  const g = new THREE.Group();
  const r = u(dia / 2);
  const H = u(dia === 3 ? 5.3 : 8.6);
  const fl = r + u(0.4);
  const prof = [[0.0001, 0], [fl, 0], [fl, u(1)], [r, u(1)], [r, H - r]];
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * (Math.PI / 2);
    prof.push([r * Math.cos(a), H - r + r * Math.sin(a)]);
  }
  const body = lathe(prof, mat, 24);
  body.rotation.x = -Math.PI / 2; // +y → −z
  const hc = fl + u(lift);
  const z0 = u(zPad - 2.4);
  body.position.set(u(x), hc, z0);
  g.add(body);
  for (const s of [-1, 1]) {
    const lx = u(x) + s * u(1.27);
    g.add(wirePath([[lx, -u(0.5), u(zPad)], [lx, hc - u(0.4), u(zPad)], [lx, hc, u(zPad - 0.6)], [lx, hc, z0 + u(0.5)]], u(0.23), M.tin(), 6));
  }
  t.add(g);
  g.userData.tipZ = z0 - H;
  return g;
}

/** 3296W çok turlu trimpot: 9,5 × 4,8 × 10 mm mavi gövde, üstte pirinç ayar vidası */
function trim3296(t, x, z, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(u(9.5), u(10), u(4.8), pbr(0x1d5cc4, { rough: 0.42 }), u(0.3)), 0, u(5), 0));
  g.add(at(cylY(u(1.15), u(1.15), u(1.0), M.brass(), 16), -u(3.0), u(10.4), 0));
  g.add(at(rbox(u(2.0), u(0.3), u(0.38), pbr(0x4a3c18, { metal: 0.6, rough: 0.5 }), 0), -u(3.0), u(10.92), 0));
  g.add(at(mark(['103'], 3.6, 2.2, { color: '#eef3fb', opacity: 0.9 }), u(1.6), u(10.01), 0));
  g.position.set(u(x), 0, u(z));
  g.rotation.y = rot;
  t.add(g);
  return g;
}

/** 3362P tek turlu trimpot: 6,6 × 7 × 4,6 mm, beyaz rotorlu */
function trim3362(t, x, z, rot = 0) {
  const g = new THREE.Group();
  g.add(at(rbox(u(6.6), u(4.2), u(7), pbr(0x1d5cc4, { rough: 0.42 }), u(0.35)), 0, u(2.1), 0));
  g.add(at(cylY(u(2.4), u(2.5), u(0.7), pbr(0xe9e6dc, { rough: 0.5 }), 20), 0, u(4.5), 0));
  const sm = pbr(0x8a8678, { rough: 0.6 });
  g.add(at(rbox(u(3.4), u(0.2), u(0.5), sm, 0), 0, u(4.86), 0), at(rbox(u(0.5), u(0.2), u(3.4), sm, 0), 0, u(4.86), 0));
  g.position.set(u(x), 0, u(z));
  g.rotation.y = rot;
  t.add(g);
  return g;
}

/** Vidalı klemens (KF301 5,08 mm / KF350 3,5 mm): x0 ilk kutup (mm), dir: kablo girişinin yönü (±z) */
function terminalBlock(t, n, x0, z, { pitch = 5.08, dir = -1, color = 0x1f6fd1 } = {}) {
  const g = new THREE.Group();
  const big = pitch > 4;
  const H = u(big ? 10 : 8.5);
  const D = u(big ? 7.6 : 7.0);
  const P = u(pitch);
  const W = n * P;
  const bm = pbr(color, { rough: 0.45 });
  const dark = pbr(0x0b0c0e, { rough: 0.9 });
  g.add(at(rbox(W - u(0.15), H, D, bm, u(0.4)), W / 2 - P / 2, H / 2, 0));
  for (let i = 0; i < n; i++) {
    const x = i * P;
    const sz = -dir * u(big ? 1.0 : 0.8);
    g.add(at(cylY(P * 0.36, P * 0.36, u(0.08), dark, 18), x, H + u(0.01), sz));
    g.add(at(cylY(P * 0.3, P * 0.3, u(0.5), M.steel(), 16), x, H - u(0.15), sz));
    g.add(at(rbox(P * 0.5, u(0.25), u(0.45), pbr(0x3a3d42, { metal: 0.8, rough: 0.5 }), 0), x, H + u(0.12), sz));
    g.add(at(rbox(P * 0.62, u(big ? 3.2 : 2.6), u(0.2), dark, 0), x, u(big ? 3.4 : 2.9), dir * (D / 2 + u(0.01))));
    g.add(at(rbox(P * 0.5, u(0.5), u(0.3), M.nickel(), 0), x, u(big ? 2.2 : 1.9), dir * (D / 2 - u(0.05))));
    if (i) g.add(at(rbox(u(0.3), H * 0.7, u(0.3), dark, 0), x - P / 2, H * 0.62, dir * (D / 2 + u(0.01))));
  }
  g.position.set(u(x0), 0, u(z));
  t.add(g);
  return g;
}

/** 4 durumlu modüllerin ortak güncellemesi: güç LED'i ve algılama LED'i */
function statusUpdate(obj, c, r) {
  const ud = obj.userData;
  const on = (r?.V || 0) > 2.5;
  setLed(ud.pwr, on);
  setLed(ud.det, on && !!r?.detect);
}

// ================================================================ ANALOG/DİJİTAL SENSÖRLER

/** KY-026 alev sensörü: 14,5 × 32 mm siyah kart, 5 mm siyah IR alıcı, LM393, 3296 trimpot */
function flame(c) {
  const B = board(c, {
    w: 14.5,
    d: 32,
    cx: -1.27,
    cz: -14,
    color: 'black',
    holes: [[0, -7.5, 1.5]],
    draw(k) {
      k.rect(0, 3.5, 6.2, 6.4);
      k.text('L1', -4.8, 6.4, 0.8);
      k.text('L2', 4.8, 6.4, 0.8);
      k.pad(-1.27, -12, 0.75, true);
      k.pad(1.27, -12, 0.75);
      k.line([[-3.2, -14.8], [-3.2, -10.8], [3.2, -10.8], [3.2, -14.8]]);
      k.text('FLAME', -5.9, -3, 0.85, { rot: -Math.PI / 2 });
      k.text('KY-026', 5.9, -3, 0.85, { rot: -Math.PI / 2 });
      k.copper([[-1.27, -12], [-1.27, -9], [-3, -6], [-3, 0.5]], 0.3);
      k.copper([[1.27, -12], [1.27, -9], [3, -6], [3, 0.5]], 0.3);
    },
  });
  const { g, top } = B;
  soic(top, 0, 3.5, 8, ['LM393']);
  trim3296(top, 0, -2.5);
  R0603(top, -4.8, 3.5, Math.PI / 2);
  R0603(top, 4.8, 3.5, Math.PI / 2);
  R0603(top, -2.2, 8.2);
  R0603(top, 2.2, 8.2);
  C0603(top, -5.6, 0.2, Math.PI / 2);
  C0603(top, 5.6, 0.2, Math.PI / 2);
  ledH(top, 0, -12, { mat: pbr(0x121316, { rough: 0.12, clearcoat: 0.8, noise: false }) });
  const pwr = led(top, -4.8, 8.2, 0xff2a1a);
  const det = led(top, 4.8, 8.2, 0x22e05a);
  Object.assign(g.userData, { pwr, det });
  return g;
}

/** ACS712 akım sensörü: kırmızı kart, SOIC-8 ACS712, mavi 2'li klemens (IP+/IP−), 3 pin başlık */
function acs712(c) {
  const ts = localTerminals(c);
  const cz = -1.3;
  const range = Number(c.props?.range) || 5;
  const B = board(c, {
    w: 13,
    d: 18,
    cx: 0,
    cz,
    color: 'red',
    header: ts.slice(2),
    labelH: 0.8,
    label: (x, z) => [x, z + 1.75, 0],
    draw(k) {
      k.text('IP+', -2.54, -8.35, 0.8);
      k.text('IP−', 2.54, -8.35, 0.8);
      k.rect(0, 3.0, 4.6, 5.6);
      k.copper([[-2.54, -3.8], [-1.2, 0.5]], 1.6, 0.16);
      k.copper([[2.54, -3.8], [1.2, 0.5]], 1.6, 0.16);
      k.text('ACS712', -4.9, -1.2, 0.75, { rot: -Math.PI / 2 });
    },
  });
  const { g, top } = B;
  // ACS712ELC (SOIC-8), uzun ekseni z boyunca: akım yolu pinleri klemense bakar
  soic(top, 0, 3.0, 8, ['ACS712', { 5: 'ELC-05B', 20: 'ELC-20A', 30: 'ELC-30A' }[range] || 'ELC-05B'], { rot: Math.PI / 2 });
  terminalBlock(top, 2, -2.54, -3.78, { dir: -1 });
  legs(g, [[-u(2.54), -u(5.08)], [u(2.54), -u(5.08)]], ts.slice(0, 2).map((p) => [p.x, p.z]));
  C0603(top, 5.0, 1.0, Math.PI / 2);
  C0603(top, 5.0, 4.2, Math.PI / 2);
  R0603(top, -5.0, 1.0, Math.PI / 2);
  const pwr = led(top, -5.0, 4.4, 0xff2a1a, Math.PI / 2);
  g.userData.pwr = pwr;
  return g;
}

/** LGA metal kapaklı sensör (BMP280 2,5 × 2 mm, QMC5883L 3 × 3 mm) */
function lga(t, x, z, w, d, h, { lid = true, label } = {}) {
  const g = new THREE.Group();
  g.add(at(rbox(u(w), u(0.3), u(d), pbr(0x2b2c30, { rough: 0.5 }), u(0.05)), 0, u(0.15), 0));
  if (lid) {
    g.add(at(rbox(u(w - 0.1), u(h - 0.3), u(d - 0.1), M.nickel(), u(0.15)), 0, u(0.3 + (h - 0.3) / 2), 0));
    g.add(at(cylY(u(0.22), u(0.22), u(0.02), pbr(0x050505, { rough: 0.9 }), 10), -u(w / 2 - 0.55), u(h) + u(0.005), u(d / 2 - 0.55)));
  } else g.add(at(rbox(u(w - 0.05), u(h - 0.3), u(d - 0.05), M.epoxy(), u(0.08)), 0, u(0.3 + (h - 0.3) / 2), 0));
  if (label) g.add(at(mark([label], w * 0.8, d * 0.45), 0, u(h) + u(0.01), 0));
  g.position.set(u(x), 0, u(z));
  t.add(g);
  return g;
}

/** GY-BMP280: mor 11,5 × 15 mm kart, LGA sensör, 662K regülatör */
function bmp280(c) {
  const B = board(c, {
    w: 11.5,
    d: 15,
    cx: -1.27,
    cz: -5.7,
    color: 'purple',
    holes: [[-3.4, -5.0, 1.1], [3.4, -5.0, 1.1]],
    labelH: 0.8,
    label: (x, z) => [x, z - 2.2, 0],
    draw(k) {
      k.text('GY-BMP280', 4.95, -0.8, 0.75, { rot: -Math.PI / 2 });
      k.rect(0, -4.2, 3.2, 2.7, 0.12);
    },
  });
  const { g, top } = B;
  lga(top, 0, -4.2, 2.5, 2.0, 0.95);
  sot23(top, -2.6, -0.5, 0, '662K');
  R0603(top, 1.5, -1.0, Math.PI / 2);
  R0603(top, 3.4, -1.0, Math.PI / 2);
  C0603(top, 1.5, 1.6);
  C0603(top, -3.6, 1.9);
  g.userData.pwr = led(top, 4.3, 2.0, 0xff2a1a, Math.PI / 2);
  return g;
}

/** GY-302 BH1750: mavi 13,9 × 18,5 mm, WSOF6 ışık sensörü (pencereli) */
function bh1750(c) {
  const B = board(c, {
    w: 13.9,
    d: 18.5,
    cx: 0,
    cz: -7.25,
    color: 'blue',
    holes: [[-4.3, -6.3, 1.5], [4.3, -6.3, 1.5]],
    labelH: 0.8,
    label: (x, z) => [x, z - 2.4, 0],
    draw(k) {
      k.text('GY-302', 0, -6.4, 0.85);
      k.rect(0, -2.5, 3.8, 2.4, 0.12);
    },
  });
  const { g, top } = B;
  // BH1750FVI (WSOF6I 3,0 × 1,6 × 0,7): siyah gövde, üstte şeffaf ışık penceresi
  const s = new THREE.Group();
  s.add(at(rbox(u(3.0), u(0.6), u(1.6), M.epoxy(), u(0.08)), 0, u(0.3), 0));
  s.add(at(rbox(u(1.1), u(0.06), u(0.8), pbr(0x3a2a18, { rough: 0.08, opacity: 0.85, noise: false }), 0), 0, u(0.62), 0));
  for (const sz of [-1, 1]) for (const i of [-1, 0, 1]) s.add(at(rbox(u(0.3), u(0.12), u(0.4), M.tin(), 0), i * u(0.95), u(0.06), sz * u(0.95)));
  s.position.set(0, 0, u(-2.5));
  top.add(s);
  sot23(top, -3.5, 1.4, 0, '662K');
  C0603(top, -3.5, -1.5, Math.PI / 2);
  C0603(top, 3.5, 1.4, Math.PI / 2);
  R0603(top, 1.4, 1.4, Math.PI / 2);
  R0603(top, -1.0, 1.4, Math.PI / 2);
  g.userData.pwr = led(top, 3.6, -1.6, 0xff2a1a, Math.PI / 2);
  return g;
}

/** KY-003 Hall modülü: siyah kart, A3144 (SIP-3 "UA"), mıknatıs yaklaştırılınca LED */
function hall(c) {
  const cz = -7.25;
  const B = board(c, {
    w: 15,
    d: 18.5,
    cx: 0,
    cz,
    color: 'black',
    holes: [[0, -1.2, 1.5]],
    labelH: 0.85,
    label: (x, z) => [x, z - 2.4, 0],
    draw(k) {
      for (const x of [-1.27, 0, 1.27]) k.pad(x, -6.2, 0.6, x < 0);
      k.rect(0, -6.6, 5, 2.4, 0.12);
      k.text('KY-003', 0, -8.4, 0.8);
      k.text('HALL', -6.2, -2, 0.8, { rot: -Math.PI / 2 });
    },
  });
  const { g, top } = B;
  // A3144: 4,06 × 3,05 × 1,52 mm, düz (algılayan) yüz −z
  const hs = new THREE.Group();
  const hy = u(2.6);
  hs.add(at(rbox(u(4.06), u(3.05), u(1.52), M.epoxy(), u(0.25)), 0, hy + u(1.52), 0));
  const tx = decal(u(3.4), u(2.2), (ctx, W, H) => {
    ctx.fillStyle = '#c9cbd0';
    ctx.font = `600 ${H * 0.36}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('3144', W / 2, H * 0.3);
    ctx.fillText('E 2X', W / 2, H * 0.72);
  }, { opacity: 0.85, px: 64 });
  tx.rotation.y = Math.PI;
  tx.position.set(0, hy + u(1.52), -u(0.77));
  hs.add(tx);
  for (const i of [-1, 0, 1]) hs.add(strip([i * u(1.27), hy, 0], [i * u(1.27), -u(0.4), 0], u(0.4), u(0.38)));
  hs.position.set(0, 0, u(-6.2));
  top.add(hs);
  R0603(top, -4.6, -1.5, Math.PI / 2);
  R0603(top, 4.6, -1.5, Math.PI / 2);
  const pwr = led(top, -4.6, 2.4, 0xff2a1a, Math.PI / 2);
  const det = led(top, 4.6, 2.4, 0x22e05a, Math.PI / 2);
  // çubuk mıknatıs (kırmızı N / mavi S), algılayıcıya −z tarafından yaklaşır
  const mag = new THREE.Group();
  mag.add(at(rbox(u(6), u(4), u(4), pbr(0xc8242b, { rough: 0.4 }), u(0.3)), -u(3), 0, 0));
  mag.add(at(rbox(u(6), u(4), u(4), pbr(0x2552c4, { rough: 0.4 }), u(0.3)), u(3), 0, 0));
  mag.add(at(mark(['N'], 3, 3, { color: '#ffffff', opacity: 0.95, weight: 800 }), -u(3), u(2.01), 0));
  mag.add(at(mark(['S'], 3, 3, { color: '#ffffff', opacity: 0.95, weight: 800 }), u(3), u(2.01), 0));
  const magZ = u(cz - 9.25);
  mag.position.set(0, TOPY + u(3.6), magZ - u(16));
  g.add(mag);
  Object.assign(g.userData, { pwr, det, mag, magZ });
  return g;
}

/** FC-51 IR engel sensörü: mavi 14 × 31 mm, şeffaf IR LED + siyah fotodiyot, LM393, 3362 trimpot */
function irobstacle(c) {
  const cz = -13.5;
  const B = board(c, {
    w: 14,
    d: 31,
    cx: 0,
    cz,
    color: 'blue',
    holes: [[0, -0.6, 1.5]],
    label: (x, z) => [x, z - 2.5, 0],
    draw(k) {
      for (const xc of [-3.3, 3.3]) {
        k.pad(xc - 1.27, -12, 0.7, true);
        k.pad(xc + 1.27, -12, 0.7);
      }
      k.text('FC-51', -5.8, -6.5, 0.85, { rot: -Math.PI / 2 });
      k.text('PWR', -4.8, 10.0, 0.6);
      k.text('OBS', 4.8, 10.0, 0.6);
      k.rect(0, 4.6, 6.2, 6.2);
    },
  });
  const { g, top } = B;
  ledH(top, -3.3, -12, { mat: pbr(0xdfe9f2, { rough: 0.05, opacity: 0.6, noise: false }) });
  const rx = ledH(top, 3.3, -12, { mat: pbr(0x111215, { rough: 0.12, clearcoat: 0.8, noise: false }) });
  trim3362(top, 0, -6.8);
  soic(top, 0, 4.6, 8, ['LM393']);
  R0603(top, -4.8, 4.6, Math.PI / 2);
  R0603(top, 4.8, 4.6, Math.PI / 2);
  R0603(top, -2.2, 8.6);
  R0603(top, 2.2, 8.6);
  C0603(top, -4.9, 0.6, Math.PI / 2);
  const pwr = led(top, -4.8, 8.6, 0xff2a1a);
  const det = led(top, 4.8, 8.6, 0x22e05a);
  // engel (algılama göstermek için önde beliren kart)
  const wall = rbox(u(22), u(14), u(1.2), pbr(0xf2a516, { rough: 0.7 }), u(0.4));
  wall.position.set(0, u(7), u(cz) + rx.userData.tipZ - u(9));
  wall.visible = false;
  g.add(wall);
  Object.assign(g.userData, { pwr, det, wall });
  return g;
}

/** TTP223 kapasitif dokunma modülü: kırmızı 11 × 15 mm, Ø8,5 dokunma pedi */
function touch(c) {
  const B = board(c, {
    w: 11,
    d: 15,
    cx: 0,
    cz: -5.5,
    color: 'red',
    labelH: 0.75,
    label: (x, z) => [x, z + 1.45, 0],
    draw(k) {
      k.circle(0, -2.6, 4.75, 0.2);
      k.text('TTP223', 0, 1.0, 0.7);
    },
  });
  const { g, top } = B;
  const padMat = new THREE.MeshStandardMaterial({ color: 0xd0383e, roughness: 0.38, metalness: 0.15, emissive: 0xffc04a, emissiveIntensity: 0 });
  const pad = cylY(u(4.25), u(4.25), u(0.05), padMat, 40);
  pad.position.set(0, u(0.03), u(-2.6));
  top.add(pad);
  sot23(top, -2.8, 3.2, 0, '223B', 6);
  R0603(top, 0.4, 3.2, Math.PI / 2);
  const det = led(top, 2.2, 3.2, 0xff2a1a, Math.PI / 2);
  const pwr = led(top, 4.1, 3.2, 0x2a8bff, Math.PI / 2);
  Object.assign(g.userData, { pwr, det, pad, padMat });
  return g;
}

// ================================================================ MOTOR / GÜÇ

/** L298N çift H köprüsü: kırmızı 43 × 43 mm, Multiwatt-15 + siyah soğutucu, mavi klemensler, 78M05, kondansatörler */
function l298n(c) {
  const ts = localTerminals(c);
  const cz = -10.7;
  const back = 7.62 + cz; // yerel z: arka (klemens) sırası
  const pitch = 3.5;
  const poleX = (i) => (i - 3) * pitch;
  const B = board(c, {
    w: 43,
    d: 43,
    cx: 0,
    cz,
    color: 'red',
    header: ts.slice(7),
    holes: [[-18.5, -18.5, 1.6], [18.5, -18.5, 1.6], [-18.5, 18.5, 1.6], [18.5, 18.5, 1.6]],
    labelH: 0.8,
    label: (x, z) => [x, z + 2.3, 0],
    draw(k) {
      ts.slice(0, 7).forEach((p, i) => k.text(p.name, poleX(i), back + 4.6, i === 2 || i === 4 ? 0.95 : 0.85));
      k.rect(0, -14.6, 24, 13.5, 0.2);
      k.text('5V-EN', -19, 9.2, 0.7);
      k.text('L298N', 6, 15.0, 1.2);
      k.copper([[-10.5, back], [-17, -4], [-17, -10]], 1.2, 0.12);
      k.copper([[10.5, back], [17, -4], [17, -10]], 1.2, 0.12);
      for (let i = 0; i < 6; i++) k.copper([[ts[7 + i].x * UNIT_MM, 18.3], [(i - 2.5) * 2.6, 12], [(i - 2.5) * 2.6, 0.5]], 0.3, 0.12);
    },
  });
  const { g, top } = B;
  // soğutucu: siyah eloksal alüminyum, 23 × 25 × 13 mm, arka kenarda; ön yüzüne entegre vidalı
  const hsM = pbr(0x18191c, { metal: 0.55, rough: 0.5 });
  const hsH = u(25);
  top.add(at(rbox(u(23), hsH, u(2.6), hsM, u(0.3)), 0, hsH / 2, u(-9.3)));
  const fins = [];
  for (let i = 0; i < 8; i++) fins.push(at(rbox(u(1.4), hsH, u(11), hsM, u(0.2)), u(-10.8 + i * (21.6 / 7)), hsH / 2, u(-15.2)));
  top.add(merged(fins));
  // Multiwatt-15: gövde 19,6 × 10,3 × 4,6 mm, üstte delikli metal tab
  const icY = u(5.5);
  top.add(at(rbox(u(19.6), u(10.3), u(4.6), M.epoxy(), u(0.35)), 0, icY + u(5.15), u(-5.7)));
  top.add(at(rbox(u(19.6), u(8.5), u(1.5), M.nickel(), 0), 0, icY + u(13.5), u(-7.25)));
  top.add(at(cylY(u(2.8), u(2.8), u(1.2), M.steel(), 18).rotateX(Math.PI / 2), 0, icY + u(14.2), u(-6.0)));
  const icTx = decal(u(16), u(6.5), (ctx, W, H) => {
    ctx.fillStyle = '#d2d4d8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${H * 0.36}px Arial`;
    ctx.fillText('L298N', W / 2, H * 0.32);
    ctx.font = `600 ${H * 0.2}px Arial`;
    ctx.fillText('GK9E2 VQ  MAR 247', W / 2, H * 0.72);
  }, { opacity: 0.85, px: 28 });
  icTx.position.set(0, icY + u(5.2), u(-3.38));
  top.add(icTx);
  const lds = [];
  for (let i = 0; i < 15; i++) {
    const lx = u((i - 7) * 1.27);
    const lz = u(i % 2 ? -2.0 : -0.6);
    lds.push(strip([lx, icY + u(0.2), u(-5.7)], [lx, icY - u(1.6), u(-5.7)], u(0.6), u(0.4)));
    lds.push(strip([lx, icY - u(1.6), u(-5.7)], [lx, u(1.2), lz], u(0.5), u(0.4)));
    lds.push(strip([lx, u(1.2), lz], [lx, -u(0.3), lz], u(0.5), u(0.4)));
  }
  top.add(merged(lds));
  // klemensler (3,5 mm adım): OUT1-2 | 12V GND 5V | OUT3-4, kablo girişi öne (+z)
  terminalBlock(top, 2, poleX(0), back, { pitch, dir: 1 });
  terminalBlock(top, 3, poleX(2), back, { pitch, dir: 1 });
  terminalBlock(top, 2, poleX(5), back, { pitch, dir: 1 });
  legs(g, ts.slice(0, 7).map((p, i) => [u(poleX(i)), p.z]), ts.slice(0, 7).map((p) => [p.x, p.z]));
  // elektrolitikler (220 µF / 35 V) ve 78M05
  for (const s of [-1, 1]) {
    const cap = electrolyticCan(220, 25, { sleeve: '#1b1d22', stripe: '#b9bcc4' });
    cap.position.set(u(s * 17), 0, u(2.5));
    top.add(cap);
  }
  powerPak(top, -12.5, 12.6, 'dpak', ['78M05'], 0);
  // 5V-EN atlama teli (2 pin + siyah jumper)
  g.add(maleHeaderUp(2, u(-19), u(10.6 + cz), TOPY, { dir: 'z' }));
  g.add(at(rbox(u(2.5), u(6), u(5.1), M.black(), u(0.3)), u(-19), TOPY + u(2.5) + u(3), u(10.6 + 1.27 + cz)));
  // mantık başlığı (yukarı da uzanır) + ENA/ENB jumperları
  const lg = ts.slice(7);
  for (const p of lg) g.add(maleHeaderUp(1, p.x, p.z, TOPY));
  for (const p of [lg[0], lg[5]]) {
    g.add(maleHeaderUp(1, p.x, p.z - u(2.54), TOPY));
    g.add(at(rbox(u(2.5), u(6), u(5.1), M.black(), u(0.3)), p.x, TOPY + u(5.5), p.z - u(1.27)));
  }
  // diyotlar (SMA) ve küçük parçalar
  for (let i = 0; i < 4; i++) sma(top, 2.6 + i * 4.9, 10.6, 'M7', Math.PI);
  C0805(top, -3.5, 12.6, Math.PI / 2);
  R0603(top, -6.5, 13.8);
  const pwr = led(top, -6.5, 11.4, 0xff2a1a);
  R0603(top, -17, -7.6);
  R0603(top, 17, -7.6);
  const ledA = led(top, -17, -10.2, 0xff2a1a);
  const ledB = led(top, 17, -10.2, 0xff2a1a);
  Object.assign(g.userData, { pwr, ledA, ledB });
  return g;
}

/** Songle SRD-05VDC-SL-C röle kutusu: 19 × 15,5 × 15,3 mm */
function songle(t, x, z) {
  const g = new THREE.Group();
  const body = rbox(u(19), u(15.3), u(15.5), pbr(0x1f5fcf, { rough: 0.32 }), u(0.6));
  body.position.y = u(15.3 / 2);
  g.add(body);
  const lab = decal(u(18.2), u(14.8), (ctx, W, H) => {
    ctx.fillStyle = '#eef2fa';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${H * 0.16}px Arial`;
    ctx.fillText('SONGLE', W / 2, H * 0.15);
    ctx.font = `600 ${H * 0.082}px Arial`;
    ctx.fillText('10A 250VAC   10A 125VAC', W / 2, H * 0.36);
    ctx.fillText('10A 30VDC    10A 28VDC', W / 2, H * 0.47);
    ctx.font = `700 ${H * 0.105}px Arial`;
    ctx.fillText('SRD-05VDC-SL-C', W / 2, H * 0.66);
    ctx.strokeStyle = '#eef2fa';
    ctx.lineWidth = H * 0.012;
    ctx.strokeRect(W * 0.12, H * 0.78, W * 0.16, H * 0.14);
    ctx.font = `600 ${H * 0.075}px Arial`;
    ctx.fillText('CQC   ⓇUS   CE', W * 0.62, H * 0.85);
  }, { px: 46 });
  lab.rotation.x = -Math.PI / 2;
  lab.position.y = u(15.3) + u(0.01);
  g.add(lab);
  g.position.set(u(x), 0, u(z));
  t.add(g);
  g.userData.body = body;
  return g;
}

/** 1 kanallı 5 V röle modülü: mavi kart, Songle röle, 3'lü klemens, H/L tetik jumperı */
function relaymod(c) {
  const ts = localTerminals(c);
  const cx = 10.5;
  const cz = -1.7;
  const L = (p) => [tmm(p.x) - cx, tmm(p.z) - cz];
  const B = board(c, {
    w: 44,
    d: 24,
    cx,
    cz,
    color: 'blue',
    header: ts.slice(0, 3),
    holes: [[19.3, 9.5, 1.5], [19.3, -9.5, 1.5], [-19.3, 9.5, 1.5]],
    labelH: 0.8,
    label: (x, z) => [x, z + 1.75, 0],
    draw(k) {
      ts.slice(3).forEach((p, i) => k.text(p.name, L(p)[0] + (i - 1) * 2.54, -10.9, 0.9));
      k.rect(7.5, 0, 19.6, 16.1, 0.2);
      k.text('K1', 7.5, 9.6, 0.9);
      k.text('L', -19.6, 3.6, 0.8);
      k.text('H', -14.5, 3.6, 0.8);
      k.text('1 Relay Module', 26, 0, 0.9, { rot: -Math.PI / 2 });
      k.copper([[-10.5, -5.9], [-2, -4], [2, -4]], 1.4, 0.13);
    },
  });
  const { g, top } = B;
  const relay = songle(top, 7.5, 0);
  // klemens: NO COM NC (5,08 mm), bacaklar 2,54 mm terminallere kıvrılır
  const mid = L(ts[4]);
  terminalBlock(top, 3, mid[0] - 5.08, mid[1], { dir: -1 });
  legs(g, ts.slice(3).map((p, i) => [p.x + (i - 1) * u(2.54), p.z]), ts.slice(3).map((p) => [p.x, p.z]));
  // tetik jumperı (L-ortak-H)
  g.add(maleHeaderUp(3, u(-19.6 + cx), u(1.4 + cz), TOPY));
  const jmp = rbox(u(5.1), u(6), u(2.5), M.black(), u(0.3));
  jmp.position.set(0, TOPY + u(5.5), u(1.4 + cz));
  g.add(jmp);
  sot23(top, -9.6, 1.6, 0, 'J3Y');
  sma(top, -4.6, 0.8, '4148', Math.PI / 2);
  R0603(top, -12.2, 5.2, Math.PI / 2);
  R0603(top, -9.4, 5.2, Math.PI / 2);
  R0603(top, -2.4, 6.0, Math.PI / 2);
  const led1 = led(top, -4.6, 5.0, 0x22e05a, Math.PI / 2);
  const pwr = led(top, -4.6, 9.6, 0xff2a1a);
  Object.assign(g.userData, { led: led1, pwr, click: 0, relay: relay.userData.body, jmp, jmpX: [u(-19.6 + 1.27 + cx), u(-19.6 + 3.81 + cx)], was: false });
  return g;
}

/** Halka (toroid) bobin: sarı-beyaz demir tozu çekirdek + emaye bakır sargı */
function toroid(t, x, z, R = 4, r = 1.5) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.TorusGeometry(u(R), u(r), 10, 32), pbr(0xd9cb7a, { rough: 0.75 }));
  core.rotation.x = Math.PI / 2;
  g.add(core);
  const N = 22;
  const a = u(r + 0.25);
  const pts = [];
  const th0 = 0.55;
  const span = Math.PI * 2 - 1.1;
  for (let i = 0; i <= N * 10; i++) {
    const s = i / (N * 10);
    const th = th0 + s * span;
    const ph = s * N * Math.PI * 2;
    const rr = u(R) + a * Math.cos(ph);
    pts.push(new THREE.Vector3(rr * Math.cos(th), a * Math.sin(ph), rr * Math.sin(th)));
  }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 10, u(0.32), 5, false), pbr(0xb5602a, { metal: 1, rough: 0.3 }));
  g.add(wire);
  g.position.set(u(x), u(r + 0.35), u(z));
  t.add(g);
  return g;
}

/** LM2596 DC-DC düşürücü: mavi 43 × 21 mm, TO-263, toroid 33 µH, 2 × 220 µF, 3296 trimpot */
function lm2596(c) {
  const B = board(c, {
    w: 43,
    d: 21,
    cx: 0,
    cz: -2.54,
    color: 'blue',
    holes: [[-18.8, -7.9, 1.4], [18.8, -7.9, 1.4]],
    labelH: 1.0,
    draw(k) {
      k.text('IN', -8.9, 2.3, 1.1);
      k.text('OUT', 8.9, 2.3, 1.1);
      k.circle(0, -4.5, 5.9, 0.18);
      k.text('L1 33uH', 0, 2.1, 0.75);
      k.copper([[-10.16, 0], [-14, 0], [-16.5, 3]], 1.5, 0.12);
      k.copper([[10.16, 0], [14, 0], [16.5, 3]], 1.5, 0.12);
    },
  });
  const { g, top } = B;
  toroid(top, 0, -4.5, 4, 1.5);
  powerPak(top, -1, 5.0, 'to263', ['LM2596S', '-ADJ  P+'], Math.PI);
  for (const s of [-1, 1]) {
    const cap = electrolyticCan(220, 35, { sleeve: '#1b1d22', stripe: '#b9bcc4' });
    cap.position.set(u(s * 16.5), 0, u(4.5));
    top.add(cap);
  }
  sma(top, 8.4, 6.6, 'SS34', Math.PI / 2);
  trim3296(top, -11, -6.4);
  C0805(top, 8.6, -6.0, Math.PI / 2);
  R0603(top, -6.2, -8.8);
  R0603(top, 15.0, -8.7);
  const pwr = led(top, 12.2, -8.7, 0xff2a1a);
  g.userData.pwr = pwr;
  return g;
}

/** Mikro USB B dişi soket: 7,5 × 5 × 2,6 mm nikel kabuk, kart kenarından taşar (−x) */
function microUsb(t, x, z) {
  const g = new THREE.Group();
  g.add(at(rbox(u(5), u(2.6), u(7.5), M.nickel(), u(0.35)), 0, u(1.3), 0));
  g.add(at(rbox(u(0.1), u(1.5), u(6.2), pbr(0x0a0a0b, { rough: 0.9 }), 0), -u(2.51), u(1.3), 0));
  g.add(at(rbox(u(0.12), u(0.5), u(3.8), pbr(0x1a1a1c, { rough: 0.6 }), 0), -u(2.5), u(1.35), 0));
  for (const s of [-1, 1]) g.add(at(rbox(u(1.6), u(0.3), u(1.4), M.nickel(), 0), u(1.2), u(0.15), s * u(4.3)));
  g.position.set(u(x), 0, u(z));
  t.add(g);
  return g;
}

/** TP4056 Li-ion şarj modülü (koruma devreli): mavi 26 × 17 mm, mikro USB, TP4056 + DW01A + FS8205A */
function tp4056(c) {
  const B = board(c, {
    w: 26,
    d: 17,
    cx: 0,
    cz: 0,
    color: 'blue',
    labelH: 0.85,
    label: (x, z) => [x, z + (z > 0 ? 2.15 : -2.15), 0],
    draw(k) {
      k.text('CHRG', -6.0, -7.3, 0.6);
      k.text('STDBY', -2.4, -7.3, 0.6);
      k.text('TP4056', -3, 3.0, 0.7);
      k.copper([[-7.62, 5.08], [-4, 1.5]], 0.8, 0.12);
      k.copper([[7.62, -5.08], [5.5, -2.5]], 0.8, 0.12);
    },
  });
  const { g, top } = B;
  microUsb(top, -11.0, 0);
  soic(top, -3.4, 0.0, 8, ['TP4056', 'GP2316'], { h: 1.45 });
  sot23(top, 3.9, -2.6, 0, 'G3', 6);
  soic(top, 3.9, 2.0, 8, ['8205A'], { kind: 'tssop', d: 3.0, h: 1.0 });
  R0603(top, -3.4, 4.3);
  R0603(top, 0.3, 4.6, Math.PI / 2);
  R0603(top, -4.3, -4.0);
  R0603(top, -0.8, -4.0);
  C0603(top, -7.6, 2.4, Math.PI / 2);
  C0603(top, 6.8, -0.4, Math.PI / 2);
  const red = led(top, -6.0, -5.9, 0xff2416);
  const blue = led(top, -2.4, -5.9, 0x2a6bff);
  Object.assign(g.userData, { red, blue });
  return g;
}

/** IRF520 MOSFET sürücü modülü: kırmızı 33 × 24 mm, TO-220 IRF520, 2 × 2'li klemens, 3 pin başlık */
function mosfetmod(c) {
  const ts = localTerminals(c);
  const cz = -2;
  const pitch = 3.5;
  const poles = [-5.5, -2.0, 2.0, 5.5];
  const B = board(c, {
    w: 33,
    d: 24,
    cx: 0,
    cz,
    color: 'red',
    header: ts.slice(0, 3),
    holes: [[-13.5, -9, 1.5], [13.5, -9, 1.5]],
    labelH: 0.85,
    label: (x, z) => [x, z - 2.4, 0],
    draw(k) {
      ['VIN', 'GND', 'V+', 'V−'].forEach((n, i) => k.text(n, poles[i], -10.7, 0.8));
      k.rect(10, 1.0, 11, 4.5, 0.18);
      k.text('Q1', 10, 4.4, 0.8);
      k.text('IRF520', -9, -2.0, 1.0);
      k.text('MOS Module', -9, -0.4, 0.8);
      k.copper([[5.5, -5.6], [12.54, -2], [12.54, 1]], 1.4, 0.13);
    },
  });
  const { g, top } = B;
  terminalBlock(top, 2, poles[0], -5.62, { pitch, dir: -1 });
  terminalBlock(top, 2, poles[2], -5.62, { pitch, dir: -1 });
  legs(g, ts.slice(3).map((p, i) => [u(poles[i]), p.z]), ts.slice(3).map((p) => [p.x, p.z]));
  top.add(to220([[u(7.46), u(1)], [u(10), u(1)], [u(12.54), u(1)]], { marking: ['IRF520', 'N  ⌀ 2131'], lift: u(2.5) }));
  R0603(top, -10.6, 3.4, Math.PI / 2);
  R0603(top, -6.6, 4.8);
  const ledm = led(top, -10.6, 6.6, 0xff2a1a, Math.PI / 2);
  g.userData.led = ledm;
  return g;
}

// ================================================================ HABERLEŞME / IoT

/** ISO 14443 kart (85,6 × 54 mm) ve damla anahtarlık */
function rfidTokens() {
  const g = new THREE.Group();
  const card = new THREE.Group();
  card.add(rbox(u(85.6), u(0.8), u(54), pbr(0xf3f3ef, { rough: 0.35 }), u(1.5)));
  const pr = decal(u(85), u(53.4), (ctx, W, H) => {
    ctx.fillStyle = '#1f4fb8';
    ctx.fillRect(0, H * 0.08, W, H * 0.2);
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${H * 0.12}px Arial`;
    ctx.textBaseline = 'middle';
    ctx.fillText('RFID', W * 0.05, H * 0.18);
    ctx.fillStyle = '#2b2f36';
    ctx.font = `600 ${H * 0.07}px Arial`;
    ctx.fillText('IC CARD  13.56MHz', W * 0.05, H * 0.75);
    ctx.fillText('ISO 14443A', W * 0.05, H * 0.86);
  }, { px: 11 });
  pr.rotation.x = -Math.PI / 2;
  pr.position.y = u(0.41);
  card.add(pr);
  const fob = new THREE.Group();
  const outline = [];
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * 0.15 + (i / 24) * Math.PI * 1.7;
    outline.push([u(15) * Math.sin(a), u(6) - u(15) * Math.cos(a)]);
  }
  outline.push([0, -u(22)]);
  const body = extrudeXZ(outline, u(4.5), pbr(0x1f5fd6, { rough: 0.4 }), [circlePts(0, -u(16), u(2.5), 16)], u(0.5));
  body.position.y = -u(2.2);
  fob.add(body);
  g.add(card, fob);
  g.userData.card = card;
  g.userData.fob = fob;
  return g;
}

/** RFID-RC522: mavi 40 × 60 mm, bakır anten bobini, MFRC522 QFN-32, 27,12 MHz kristal */
function rc522(c) {
  const cx = -1.27;
  const cz = -27.7;
  const antZ = -10.5;
  const B = board(c, {
    w: 40,
    d: 60,
    cx,
    cz,
    color: 'blue',
    holes: [[-16.2, -26.5, 1.6], [16.2, -26.5, 1.6], [-16.2, 20, 1.6], [16.2, 20, 1.6]],
    labelH: 0.9,
    label: (x, z) => [x, z - 3.7, -Math.PI / 2],
    draw(k) {
      // anten: 4 sarımlı yuvarlatılmış dikdörtgen bobin (maske altında bakır)
      const ctx = k.ctx;
      const S = k.S;
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = S.r(u(0.8));
      for (let i = 0; i < 4; i++) {
        const h = 17 - i * 1.5;
        const r = 3.5 - i * 0.6;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(S.x(u(-h)), S.z(u(antZ - h)), S.r(u(2 * h)), S.r(u(2 * h)), S.r(u(r)));
        else ctx.rect(S.x(u(-h)), S.z(u(antZ - h)), S.r(u(2 * h)), S.r(u(2 * h)));
        ctx.stroke();
      }
      k.copper([[-2, antZ + 17], [-2, 9], [-1, 10.5]], 0.6, 0.2);
      k.copper([[2, antZ + 12.5], [2, 9], [1, 10.5]], 0.6, 0.2);
      for (let i = 0; i < 8; i++) {
        const x = -8.89 + i * 2.54;
        k.copper([[x, 27.7], [x, 22], [(i - 3.5) * 0.7, 16]], 0.25, 0.14);
      }
      k.text('RFID-RC522', 0, 3.0, 1.5);
      k.rect(-12.4, 13, 5.6, 12, 0.15);
      k.text('Y1', -15.8, 13, 0.8);
      k.text('U1', 4.2, 10.0, 0.8);
    },
  });
  const { g, top } = B;
  const ic = smd('qfn', 0, u(13), 0, { w: 5, d: 5, h: 0.9, n: 32 });
  ic.add(at(mark(['MFRC522'], 4.2, 2.2), 0, u(0.92), 0));
  top.add(ic);
  xtal(top, -12.4, 13, 11, 4.6, 3.5, '27.12', Math.PI / 2);
  L1206(top, 9, 16, Math.PI / 2);
  L1206(top, 9, 10, Math.PI / 2);
  for (const [x, z, r] of [[4.5, 19.5, 0], [-4.5, 19.5, 0], [5.2, 7.5, 0], [-5.2, 7.5, 0], [12.6, 13, Math.PI / 2], [-6.6, 13, Math.PI / 2]]) C0603(top, x, z, r);
  R0603(top, 1.6, 19.5);
  R0603(top, -1.6, 19.5);
  R0603(top, 11.5, 21.2, Math.PI / 2);
  const pwr = led(top, 11.5, 24.0, 0xff2a1a);
  // kart / anahtarlık (seçilince antene yaklaşır)
  const tok = rfidTokens();
  const home = [u(cx), TOPY + u(6), u(cz + antZ)];
  const away = [u(cx), TOPY + u(26), u(cz + antZ) - u(55)];
  tok.position.set(...away);
  tok.visible = false;
  g.add(tok);
  Object.assign(g.userData, { card: tok, pwr, cardHome: home, cardAway: away });
  return g;
}

/** nRF24L01+: siyah 15 × 29 mm, menderes PCB anteni, QFN-20, 16 MHz kristal, 2 × 4 başlık */
function nrf24(c) {
  const B = board(c, {
    w: 15,
    d: 29,
    cx: 0,
    cz: -7.4,
    color: 'black',
    label: () => null,
    draw(k) {
      // menderes anten (ters F): kart ucunda zikzak bakır yol
      const m = [[-1.5, -2.4], [-1.5, -4.0], [6.2, -4.0]];
      let zz = -4.0;
      let side = 1;
      for (let i = 0; i < 5; i++) {
        zz -= 1.9;
        m.push([side * 6.2, zz]);
        side = -side;
        m.push([side * 6.2, zz]);
      }
      k.copper(m, 0.7, 0.2);
      k.copper([[-4, -4.0], [-4, -2.4]], 0.7, 0.2);
      k.rect(0, 7.4, 6.2, 6.2, 0.12);
    },
  });
  const { g, top } = B;
  const ic = smd('qfn', 0, u(7.4), 0, { w: 4, d: 4, h: 0.85, n: 20 });
  ic.add(at(mark(['NRF24L01+', '1726AN'], 3.4, 2.2), 0, u(0.87), 0));
  top.add(ic);
  xtal(top, 2.6, -1.2, 5, 3.2, 1.1, '16.000');
  for (const [x, z] of [[-5.6, 9.5], [-5.6, 5.4], [5.6, 9.5], [5.6, 5.4]]) C0603(top, x, z, Math.PI / 2);
  L1206(top, -2.6, -1.2, 0);
  R0603(top, -5.6, -0.6, Math.PI / 2);
  const tx = led(top, 5.6, 1.8, 0x22e05a, Math.PI / 2);
  Object.assign(g.userData, { tx, last: 0, flash: 0 });
  return g;
}

/** CR2032 pil yuvası (BS-7 tipi): siyah çerçeve + çelik pil + metal tutucu dil */
function coinHolder(t, x, z) {
  const g = new THREE.Group();
  const pm = pbr(0x16171a, { rough: 0.6 });
  g.add(at(cylY(u(10.9), u(10.9), u(1.2), pm, 40), 0, u(0.6), 0));
  g.add(lathe([[u(10.9), u(1.1)], [u(10.9), u(3.6)], [u(10.3), u(3.6)], [u(10.3), u(1.1)]], pm, 40));
  g.add(at(cylY(u(10), u(10), u(3.2), pbr(0xc3c8cf, { metal: 1, rough: 0.28 }), 40), 0, u(1.2 + 1.6), 0));
  g.add(at(mark(['CR2032', '3V  +'], 10, 5, { color: '#5a5f66', opacity: 0.85, weight: 700 }), -u(2.2), u(4.41), 0));
  g.add(at(rbox(u(9), u(0.35), u(5.5), M.nickel(), u(0.1)), u(6.8), u(4.5), 0));
  g.add(at(rbox(u(1.4), u(4.3), u(5.5), M.nickel(), 0), u(11.1), u(2.4), 0));
  g.position.set(u(x), 0, u(z));
  t.add(g);
  return g;
}

/** DS3231 ZS-042 RTC: mavi 22 × 38 mm, DS3231SN SOIC-16W, CR2032 yuvası */
function ds3231(c) {
  const B = board(c, {
    w: 22,
    d: 38,
    cx: -1.27,
    cz: -16.8,
    color: 'blue',
    holes: [[-9, -17.2, 1.2], [9, -17.2, 1.2]],
    labelH: 0.85,
    label: (x, z) => [x, z - 3.6, -Math.PI / 2],
    draw(k) {
      k.text('ZS-042', -9.3, 9, 0.8, { rot: -Math.PI / 2 });
      k.rect(0, 6, 11, 8.6, 0.15);
      k.circle(0, -9.2, 10.6, 0.2);
    },
  });
  const { g, top } = B;
  soic(top, 0, 6, 16, ['DS3231SN', '#2234 Z'], { d: 7.5, h: 2.35 });
  coinHolder(top, 0, -9.2);
  L1206(top, 8.4, 6, Math.PI / 2);
  R0603(top, -8.0, 7.5, Math.PI / 2);
  C0603(top, 8.4, 1.8, Math.PI / 2);
  const pwr = led(top, -8.0, 4.0, 0xff2a1a, Math.PI / 2);
  g.userData.pwr = pwr;
  return g;
}

/** micro SD kart modülü (Catalex): mavi 24 × 42 mm, itmeli-itmeli soket, AMS1117-3.3, 74LVC125A */
function sdcard(c) {
  const cz = -18.8;
  const B = board(c, {
    w: 24,
    d: 42,
    cx: -1.27,
    cz,
    color: 'blue',
    holes: [[-9.8, 16.6, 1.2], [9.8, 16.6, 1.2]],
    labelH: 0.8,
    draw(k) {
      k.text('MicroSD Card Adapter', 0, 0.4, 0.9);
      k.rect(0, -13.5, 15, 15.6, 0.15);
    },
  });
  const { g, top } = B;
  powerPak(top, -5.6, 8.2, 'sot223', ['AMS1117', '3.3'], Math.PI);
  soic(top, 4.6, 9.0, 14, ['LVC125A'], { rot: Math.PI / 2, h: 1.45 });
  C0805(top, -9.8, 3.6, Math.PI / 2);
  C0805(top, 9.8, 3.6, Math.PI / 2);
  for (const x of [-4, -1.5, 1.0]) R0603(top, x, 3.6, Math.PI / 2);
  // itmeli soket: nikel kabuk 14 × 1,9 × 15 mm, ağzı kart kenarında (−z)
  const sh = new THREE.Group();
  sh.add(at(rbox(u(14), u(0.25), u(15), M.nickel(), u(0.1)), 0, u(1.75), 0));
  for (const s of [-1, 1]) sh.add(at(rbox(u(0.25), u(1.9), u(15), M.nickel(), 0), s * u(6.9), u(0.95), 0));
  sh.add(at(rbox(u(13.6), u(0.6), u(14.5), pbr(0x1c1c1f, { rough: 0.7 }), 0), 0, u(0.3), u(0.2)));
  sh.add(at(mark(['PUSH ⇅'], 6, 2, { color: '#6b7076', opacity: 0.7 }), 0, u(1.89), u(1.5)));
  sh.position.set(0, 0, u(-13.5));
  top.add(sh);
  // kart: 11 × 15 × 0,7 mm; takılıyken 2 mm dışarıda
  const card = new THREE.Group();
  card.add(rbox(u(11), u(0.7), u(15), pbr(0x15171b, { rough: 0.5 }), u(0.3)));
  const lab = decal(u(10.4), u(9.5), (ctx, W, H) => {
    ctx.fillStyle = '#c8202a';
    ctx.fillRect(0, 0, W, H * 0.3);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${H * 0.2}px Arial`;
    ctx.fillText('microSD', W / 2, H * 0.15);
    ctx.font = `700 ${H * 0.24}px Arial`;
    ctx.fillText('8GB', W * 0.38, H * 0.58);
    ctx.font = `700 ${H * 0.14}px Arial`;
    ctx.fillText('HC  ⑩', W * 0.4, H * 0.85);
  }, { px: 44 });
  lab.rotation.x = -Math.PI / 2;
  lab.position.set(0, u(0.36), -u(2.2));
  card.add(lab);
  const cardZ = u(cz - 15.5);
  card.position.set(u(-1.27), TOPY + u(0.95), cardZ);
  g.add(card);
  const act = led(top, 9.6, 0.4, 0xffa21a, Math.PI / 2);
  Object.assign(g.userData, { card, act, cardZ });
  return g;
}

// ================================================================ telefon sensörüyle beslenen modüller

/** SW-420 titreşim modülü: mavi 14 × 32 mm, yaylı titreşim anahtarı (şeffaf kılıf), LM393, 3296 */
function sw420(c) {
  const B = board(c, {
    w: 14,
    d: 32,
    cx: 0,
    cz: -14,
    color: 'blue',
    holes: [[0, -7.4, 1.5]],
    label: (x, z) => [x, z - 2.5, 0],
    draw(k) {
      k.pad(-5.9, -12, 0.65, true);
      k.pad(5.9, -12, 0.65);
      k.text('SW-420', -5.9, -3.5, 0.85, { rot: -Math.PI / 2 });
      k.text('L1', -4.9, 10.8, 0.65);
      k.text('L2', 4.9, 10.8, 0.65);
      k.rect(0, 4.4, 6.2, 6.2);
    },
  });
  const { g, top } = B;
  // titreşim anahtarı: Ø4,4 × 10 mm şeffaf mavi kılıf, nikel uç kapakları, içte yay ve pim
  const can = new THREE.Group();
  const ry = u(2.6);
  can.add(at(cylX(u(2.2), u(8.4), pbr(0x7fb1e8, { rough: 0.08, opacity: 0.55, noise: false }), 20), 0, ry, 0));
  for (const s of [-1, 1]) can.add(at(cylX(u(2.25), u(0.9), M.nickel(), 20), s * u(4.6), ry, 0));
  can.add(at(cylX(u(0.35), u(7), M.steel(), 8), 0, ry, 0));
  const hp = [];
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2 * 9;
    hp.push(new THREE.Vector3(-u(3.6) + (i / 90) * u(7.2), ry + u(1.2) * Math.cos(a), u(1.2) * Math.sin(a)));
  }
  can.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 120, u(0.12), 4, false), M.steel()));
  for (const s of [-1, 1]) can.add(wirePath([[s * u(5), ry, 0], [s * u(5.9), ry, 0], [s * u(5.9), -u(0.4), 0]], u(0.25), M.tin(), 6));
  can.position.set(0, 0, u(-12));
  top.add(can);
  trim3296(top, 0, -1.4);
  soic(top, 0, 4.4, 8, ['LM393']);
  R0603(top, -5.2, 4.4, Math.PI / 2);
  R0603(top, 5.2, 4.4, Math.PI / 2);
  C0603(top, -5.4, 0.6, Math.PI / 2);
  R0603(top, -2.2, 9.0);
  R0603(top, 2.2, 9.0);
  const pwr = led(top, -4.9, 9.0, 0xff2a1a);
  const det = led(top, 4.9, 9.0, 0x22e05a);
  Object.assign(g.userData, { pwr, det, can });
  return g;
}

/** GY-271 QMC5883L pusula: mavi 14 × 18 mm, LGA-16 3 × 3 mm, eksen baskısı (+ yön iğnesi göstergesi) */
function qmc5883(c) {
  const B = board(c, {
    w: 14,
    d: 18,
    cx: 0,
    cz: -7,
    color: 'blue',
    holes: [[-4.6, -6.2, 1.4], [4.6, -6.2, 1.4]],
    labelH: 0.8,
    label: (x, z) => [x, z - 2.4, 0],
    draw(k) {
      k.arrow(2.0, -1.6, 4.4, -1.6);
      k.arrow(2.0, -1.6, 2.0, -3.8);
      k.text('X', 5.1, -1.6, 0.75);
      k.text('Y', 1.2, -3.8, 0.75);
      k.text('GY-271', 0, -8.2, 0.8);
      k.rect(0, -6.0, 3.8, 3.8, 0.12);
    },
  });
  const { g, top } = B;
  lga(top, 0, -6.0, 3, 3, 0.9, { lid: false, label: '5883' });
  sot23(top, -4.4, 0.8, Math.PI / 2, '662K');
  C0603(top, 4.4, 0.8, Math.PI / 2);
  C0603(top, -1.4, 2.4);
  R0603(top, 1.4, 2.4);
  const pwr = led(top, -4.4, -2.6, 0xff2a1a, Math.PI / 2);
  // yön iğnesi (simülasyon göstergesi): kart üzerinde süzülen kırmızı/beyaz ibre
  const needle = new THREE.Group();
  const nm = (col) => pbr(col, { rough: 0.45 });
  const tri = (len, col, s) => {
    const m = extrudeXZ([[-u(0.6), 0], [u(0.6), 0], [0, s * u(len)]], u(0.25), nm(col));
    return m;
  };
  needle.add(tri(3.2, 0xe0262c, -1), tri(2.4, 0xeceae4, 1));
  needle.add(at(cylY(u(0.45), u(0.45), u(0.4), M.brass(), 12), 0, u(0.2), 0));
  needle.position.set(u(-1.2), u(1.4), u(-1.8));
  top.add(needle);
  Object.assign(g.userData, { pwr, needle });
  return g;
}

/** GY-NEO6MV2 GPS: mavi 25 × 35 mm, NEO-6M (metal kalkan), şarjlı düğme pil, u.FL + kablolu 25 × 25 mm seramik anten */
function neo6m(c) {
  const cx = -1.27;
  const cz = -15.3;
  const B = board(c, {
    w: 25,
    d: 35,
    cx,
    cz,
    color: 'blue',
    holes: [[-10.1, -15.1, 1.4], [10.1, -15.1, 1.4], [-10.1, 15.1, 1.4], [10.1, 15.1, 1.4]],
    labelH: 0.85,
    draw(k) {
      k.text('GY-NEO6MV2', 0, 4.4, 1.1);
      k.rect(0, -4, 16.8, 13, 0.15);
      k.text('PPS', 9.4, 9.3, 0.7);
      k.copper([[9.4, -11.5], [9.4, -9]], 0.5, 0.18);
    },
  });
  const { g, top } = B;
  // NEO-6M: 16 × 12,2 × 2,4 mm, teneke kalkan + etiket
  top.add(at(rbox(u(16), u(0.6), u(12.2), pbr(0x1c4f2c, { rough: 0.5 }), u(0.1)), 0, u(0.3), u(-4)));
  top.add(at(rbox(u(15.4), u(1.8), u(11.6), M.nickel(), u(0.2)), 0, u(0.6 + 0.9), u(-4)));
  const lab = decal(u(13), u(9.4), (ctx, W, H) => {
    ctx.fillStyle = '#f1f1ee';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1b1c1f';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${H * 0.2}px Arial`;
    ctx.fillText('u-blox', W * 0.06, H * 0.2);
    ctx.font = `700 ${H * 0.13}px Arial`;
    ctx.fillText('NEO-6M-0-001', W * 0.06, H * 0.46);
    ctx.font = `500 ${H * 0.1}px Arial`;
    ctx.fillText('1612 0041', W * 0.06, H * 0.66);
    let s = 7;
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      s = (s * 16807) % 2147483647;
      if (s % 3 || i % 6 === 0 || j % 6 === 0) ctx.fillRect(W * 0.66 + i * W * 0.04, H * 0.52 + j * W * 0.04, W * 0.04, W * 0.04);
    }
  }, { px: 34, transparent: false });
  lab.rotation.x = -Math.PI / 2;
  lab.position.set(0, u(2.42), u(-4));
  top.add(lab);
  soic(top, -6.6, 7.4, 8, ['24C32']);
  sot23(top, 0.6, 7.6, 0, '4A2D');
  C0603(top, 3.2, 7.6, Math.PI / 2);
  C0603(top, -2.4, 7.6, Math.PI / 2);
  // şarjlı düğme pil (Ø6,8 mm) + lehim dilleri
  top.add(at(cylY(u(3.4), u(3.4), u(2.1), pbr(0xbfc4cb, { metal: 1, rough: 0.3 }), 28), u(7.4), u(1.05 + 0.3), u(7.0)));
  top.add(at(mark(['ML621'], 4.4, 1.6, { color: '#555a60' }), u(7.4), u(2.47), u(7.0)));
  top.add(at(rbox(u(2.0), u(0.3), u(8.6), M.nickel(), 0), u(7.4), u(2.52), u(7.0)));
  R0603(top, 6.8, 10.8);
  const pps = led(top, 9.4, 10.8, 0x22e05a);
  // u.FL soket
  top.add(at(rbox(u(3), u(0.5), u(3), M.ceramic(), u(0.1)), u(9.4), u(0.25), u(-12.6)));
  top.add(at(cylY(u(1.0), u(1.0), u(1.0), M.gold(), 16), u(9.4), u(0.9), u(-12.6)));
  // seramik yama anten: kartın arkasında yerde; tenekeli LNA + 25 × 25 × 4 mm seramik + gümüş yama
  const ant = new THREE.Group();
  ant.add(at(rbox(u(18), u(2), u(18), M.nickel(), u(0.2)), 0, u(1), 0));
  ant.add(at(rbox(u(25), u(1), u(25), pbr(0x1b5a35, { rough: 0.5 }), u(0.2)), 0, u(2.5), 0));
  ant.add(at(rbox(u(25), u(4), u(25), pbr(0xcab79a, { rough: 0.8 }), u(0.4)), 0, u(5), 0));
  ant.add(at(rbox(u(20), u(0.12), u(20), pbr(0xd9dde2, { metal: 0.9, rough: 0.35 }), u(0.4)), 0, u(7.06), 0));
  ant.add(at(cylY(u(0.8), u(0.8), u(0.3), M.solder(), 12), u(1.8), u(7.15), u(1.8)));
  const antZ = u(cz - 17.5 - 17);
  ant.position.set(u(cx), 0, antZ);
  g.add(ant);
  // koaksiyel kablo (Ø1,13 mm) antenden u.FL'ye
  const ux = u(cx + 9.4);
  const uz = u(cz - 12.6);
  g.add(wirePath([[u(cx + 6), u(2.5), antZ + u(12.5)], [u(cx + 7), u(1.2), antZ + u(17)], [ux, u(2), uz - u(9)], [ux, TOPY + u(2.8), uz - u(3)], [ux, TOPY + u(1.6), uz]], u(0.6), pbr(0x121214, { rough: 0.6 }), 6));
  Object.assign(g.userData, { pps });
  return g;
}

// ================================================================ kayıt

export const MODELS = {
  flame: { build: flame, update: statusUpdate },
  acs712: { build: acs712, update: statusUpdate },
  bmp280: { build: bmp280, update: statusUpdate },
  bh1750: { build: bh1750, update: statusUpdate },
  hall: {
    build: hall,
    update(obj, c, r, dt) {
      statusUpdate(obj, c, r);
      const ud = obj.userData;
      if (ud.mag) ud.mag.position.z = ease(ud.mag.position.z, c.props?.magnet ? ud.magZ - u(4) : ud.magZ - u(16), dt);
    },
  },
  irobstacle: {
    build: irobstacle,
    update(obj, c, r) {
      statusUpdate(obj, c, r);
      if (obj.userData.wall) obj.userData.wall.visible = !!c.props?.obstacle;
    },
  },
  touch: {
    build: touch,
    update(obj, c, r) {
      statusUpdate(obj, c, r);
      const m = obj.userData.padMat;
      if (!m) return;
      const on = !!(c.props?.touched || c.props?.pressed);
      m.emissiveIntensity = on ? 0.12 : 0;
      m.color.setHex(on ? 0xe0504a : 0xd0383e);
    },
  },
  l298n: {
    build: l298n,
    update(obj, c, r) {
      const ud = obj.userData;
      setLed(ud.pwr, (r?.V || 0) > 5);
      setLed(ud.ledA, Math.abs(r?.motorA || 0) > 0.1);
      setLed(ud.ledB, Math.abs(r?.motorB || 0) > 0.1);
    },
  },
  relaymod: {
    build: relaymod,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const on = !!r?.on;
      setLed(ud.pwr, (r?.V || 0) > 3.5);
      setLed(ud.led, on);
      if (ud.jmp) ud.jmp.position.x = c.props?.trigger === 'high' ? ud.jmpX[1] : ud.jmpX[0];
      // kontak çekince röle gövdesinde kısa "tık" titreşimi
      if (on !== ud.was) {
        ud.was = on;
        ud.click = 0.09;
      }
      ud.click = Math.max(0, (ud.click || 0) - (dt || 0.016));
      if (ud.relay) ud.relay.position.y = u(15.3 / 2) + (ud.click > 0 ? Math.sin(ud.click * 220) * u(0.12) : 0);
    },
  },
  lm2596: {
    build: lm2596,
    update(obj, c, r) {
      setLed(obj.userData.pwr, (r?.vin || 0) > 3);
    },
  },
  tp4056: {
    build: tp4056,
    update(obj, c, r) {
      setLed(obj.userData.red, !!r?.charging);
      setLed(obj.userData.blue, !!r?.done);
    },
  },
  mosfetmod: {
    build: mosfetmod,
    update(obj, c, r) {
      setLed(obj.userData.led, Math.abs(r?.V || 0) > 1);
    },
  },
  rc522: {
    build: rc522,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      setLed(ud.pwr, (r?.V || 0) > 2.5);
      const card = ud.card;
      if (!card) return;
      const has = !!c.props?.card && c.props.card !== 'none';
      if (has) {
        const fob = c.props.card === 'A3 5F 1C 0B';
        card.userData.fob.visible = fob;
        card.userData.card.visible = !fob;
      }
      card.visible = has || card.position.z > ud.cardAway[2] + 0.2;
      const tgt = has ? ud.cardHome : ud.cardAway;
      card.position.z = ease(card.position.z, tgt[2], dt, 5);
      card.position.y = ease(card.position.y, tgt[1], dt, 5);
    },
  },
  nrf24: {
    build: nrf24,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const n = (r?.tx || 0) + (r?.rx || 0);
      if (n !== ud.last) {
        ud.last = n;
        ud.flash = 0.12;
      }
      ud.flash = Math.max(0, (ud.flash || 0) - (dt || 0.016));
      setLed(ud.tx, ud.flash > 0);
    },
  },
  ds3231: {
    build: ds3231,
    update(obj, c, r) {
      setLed(obj.userData.pwr, (r?.V || 0) > 2.5);
    },
  },
  sdcard: {
    build: sdcard,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      if (!ud.card) return;
      const out = c.props?.inserted === false;
      ud.card.position.z = ease(ud.card.position.z, out ? ud.cardZ - u(10) : ud.cardZ, dt, 8);
      ud.card.visible = !out || ud.card.position.z > ud.cardZ - u(9.5);
      setLed(ud.act, !!r?.busy);
    },
  },
  sw420: {
    build: sw420,
    update(obj, c, r) {
      statusUpdate(obj, c, r);
      const can = obj.userData.can;
      if (can) can.rotation.y = c.props?.vibrating ? (Math.random() - 0.5) * 0.2 : 0;
    },
  },
  qmc5883: {
    build: qmc5883,
    update(obj, c, r, dt) {
      setLed(obj.userData.pwr, (r?.V || 0) > 2);
      const n = obj.userData.needle;
      if (!n) return;
      // iğne: modül kuzeye bakıyormuş gibi, yön arttıkça ters döner
      const tgt = (-(Number(c.props?.heading) || 0) * Math.PI) / 180;
      n.rotation.y += (tgt - n.rotation.y) * Math.min(1, (dt || 0.016) * 6);
    },
  },
  neo6m: {
    build: neo6m,
    update(obj, c, r) {
      const on = !!r?.fix && performance.now() % 1000 < 120;
      setLed(obj.userData.pps, on);
    },
  },
};
