// Tamir tezgâhı: arızalı kart/nesne 3B olarak masada; adım adım teşhis ve tamir canlandırması.
// Multimetre problarının nereye değdiği, ekrandaki değer, havya/pompa/sıcak hava gibi aletler, sökülen ve takılan parça,
// enerji verilince çalışan cihaz (LED yanar, fan döner) ve termal kamera görünümü gösterilir.
// Veri: src/repair/boards.js (kartlar), src/repair/scenes.js (adımlar).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BOARDS, TOP, pinMap, pointOf, heightOf } from '../repair/boards.js';
import { SCENES, stateAt } from '../repair/scenes.js';
import { buildIron, setIronHeat, buildPump, buildWick } from '../solder/iron-model.js';
import { ICON } from './icons.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

// ---------------------------------------------------------------- malzemeler
const mats = new Map();
function M(color, metal = 0, rough = 0.55, extra = {}) {
  const key = `${color}|${metal}|${rough}|${JSON.stringify(extra)}`;
  if (!mats.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, ...extra });
    m.userData.shared = true;
    mats.set(key, m);
  }
  return mats.get(key);
}
const METAL = () => M(0xc9ccd1, 1, 0.3);
const TIN = () => M(0xd7dade, 1, 0.22);
const DULL = () => M(0x8d9096, 1, 0.75);
const BLACK = () => M(0x1b1c20, 0, 0.5);
const COPPER = () => M(0xc8743a, 1, 0.35);
const ALU = () => M(0xb9c0c8, 1, 0.42);

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
const boxM = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
/** y ekseninde silindir */
const cylM = (r, h, mat, x = 0, y = 0, z = 0, seg = 20, r2 = r) => mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat, x, y, z);
/** x ekseninde silindir */
function hcylM(r, len, mat, x = 0, y = 0, z = 0, seg = 18) {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateZ(Math.PI / 2);
  return mesh(g, mat, x, y, z);
}
/** İki nokta arası tel */
function rod(a, b, r, mat) {
  const va = V3(a);
  const vb = V3(b);
  const g = new THREE.CylinderGeometry(r, r, Math.max(1e-3, va.distanceTo(vb)), 8);
  const m = mesh(g, mat);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return m;
}
function tube(pts, r, mat, seg = 48) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : V3(p))));
  return mesh(new THREE.TubeGeometry(curve, seg, r, 8, false), mat);
}

/** Tuval dokusu */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Parça üstüne yazı (düz plaka) */
function labelPlate(text, w, h, { color = '#e5e7eb', bg = null, font = 'bold 40px sans-serif' } = {}) {
  const tex = canvasTex(256, Math.max(16, Math.round((256 * h) / w)), (ctx, cw, ch) => {
    if (bg) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
    }
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let f = parseInt(font.match(/(\d+)px/)?.[1] || 40, 10);
    while (f > 10 && ctx.measureText(text).width > cw * 0.92) {
      f -= 2;
      ctx.font = font.replace(/\d+px/, `${f}px`);
    }
    ctx.fillText(text, cw / 2, ch / 2 + 2);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: !bg, roughness: 0.7, depthWrite: !!bg }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ---------------------------------------------------------------- direnç renk kodu
const BAND = ['#111111', '#7a4a1f', '#d42020', '#f07818', '#f2d21b', '#22a04a', '#2a5bd7', '#8b3fc6', '#8a8a8a', '#f5f5f5'];
function bandsOf(ohms) {
  if (!(ohms > 0)) return [];
  let e = Math.floor(Math.log10(ohms)) - 1;
  let d = Math.round(ohms / 10 ** e);
  if (d >= 100) {
    d = Math.round(d / 10);
    e++;
  }
  const out = [BAND[Math.floor(d / 10)], BAND[d % 10]];
  out.push(e >= 0 ? BAND[e] : e === -1 ? '#c9a227' : '#c0c0c0');
  out.push('#c9a227');
  return out;
}

// ---------------------------------------------------------------- lehim eklemi (üstten görünen koni) ve çatlak halka
function joint(x, z, r = 0.16) {
  const g = new THREE.Group();
  const cone = cylM(0.03, 0.12, TIN(), x, TOP + 0.06, z, 14, r);
  const ring = mesh(new THREE.TorusGeometry(r * 0.62, 0.02, 6, 20), M(0x0b0b0c, 0, 0.9), x, TOP + 0.07, z);
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  g.add(cone, ring);
  g.userData.crack = (on) => {
    cone.material = on ? DULL() : TIN();
    ring.visible = on;
  };
  return g;
}

/** Parlayan nokta (LED) */
const haloTex = (() => {
  let t = null;
  return () =>
    t ||
    (t = canvasTex(64, 64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    }));
})();
function glow(color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  s.scale.set(size, size, 1);
  s.visible = false;
  s.renderOrder = 5;
  return s;
}

// ================================================================ parça modelleri
// Her kurucu bir Group döndürür; userData.state(st, env) görünümü ayarlar (env: { power, run }), userData.tick(dt, env) canlandırır.

function legsTo(g, pts, from, r = 0.028) {
  for (const [x, z] of pts) {
    g.add(rod([from[0] + (x - from[0]) * 0.15, from[1], from[2] + (z - from[2]) * 0.15], [x, from[1] * 0.6, z], r, METAL()));
    g.add(rod([x, from[1] * 0.6, z], [x, TOP, z], r, METAL()));
  }
}

const B = {};

B.res = (c) => {
  const g = new THREE.Group();
  const L = c.len ?? 1.0;
  const y = TOP + 0.28;
  const bodyOk = M(c.ohms != null && c.ohms < 10 ? 0x9aa5b1 : 0xd9c7a0, 0, 0.5);
  const body = hcylM(0.13, L * 0.62, bodyOk, 0, y, 0);
  const e1 = mesh(new THREE.SphereGeometry(0.15, 14, 10), bodyOk, -L * 0.31, y, 0);
  const e2 = mesh(new THREE.SphereGeometry(0.15, 14, 10), bodyOk, L * 0.31, y, 0);
  e1.scale.x = e2.scale.x = 0.7;
  g.add(body, e1, e2);
  const bands = new THREE.Group();
  bandsOf(c.ohms).forEach((col, i) => {
    const x = -L * 0.26 + i * (L * 0.15) + (i === 3 ? L * 0.06 : 0);
    bands.add(hcylM(0.137, 0.05, M(new THREE.Color(col).getHex(), 0, 0.5), x, y, 0, 16));
  });
  g.add(bands);
  const pins = pinMap(c);
  for (const k of ['1', '2']) {
    const [px] = pins[k];
    g.add(rod([Math.sign(px) * L * 0.4, y, 0], [px, y, 0], 0.03, METAL()), rod([px, y, 0], [px, TOP, 0], 0.03, METAL()));
  }
  const char = M(0x16110d, 0, 0.95);
  g.userData.state = (st) => {
    const burnt = st === 'burnt';
    for (const m of [body, e1, e2]) m.material = burnt ? char : bodyOk;
    bands.visible = !burnt;
  };
  return g;
};

B.diode = (c) => {
  const g = new THREE.Group();
  const L = c.len ?? 0.7;
  const y = TOP + 0.22;
  g.add(hcylM(0.1, L * 0.62, M(0xd0412b, 0, 0.25, { transparent: true, opacity: 0.85 }), 0, y, 0));
  g.add(hcylM(0.104, 0.06, BLACK(), L * 0.24, y, 0, 14));
  const pins = pinMap(c);
  for (const k of ['1', '2']) {
    const [px] = pins[k];
    g.add(rod([Math.sign(px) * L * 0.31, y, 0], [px, y, 0], 0.025, METAL()), rod([px, y, 0], [px, TOP, 0], 0.025, METAL()));
  }
  return g;
};

B.ntc = (c) => {
  const g = new THREE.Group();
  const d = cylM(0.42, 0.16, M(0x3b5f2e, 0, 0.6), 0, TOP + 0.75, 0, 24);
  d.rotation.x = Math.PI / 2;
  g.add(d);
  const pins = pinMap(c);
  for (const k of ['1', '2']) g.add(rod([pins[k][0] * 0.35, TOP + 0.45, 0], [pins[k][0], TOP, 0], 0.025, METAL()));
  const lab = labelPlate(c.val || '', 0.6, 0.2, { color: '#e5e7eb', font: 'bold 44px sans-serif' });
  lab.rotation.set(0, 0, 0);
  lab.position.set(0, TOP + 0.75, 0.085);
  g.add(lab);
  return g;
};

B.fuse = (c) => {
  const g = new THREE.Group();
  const y = TOP + 0.55;
  for (const s of [-1, 1]) {
    const clip = new THREE.Group();
    clip.add(boxM(0.06, 0.55, 0.5, METAL(), -0.08, TOP + 0.28, 0), boxM(0.06, 0.55, 0.5, METAL(), 0.08, TOP + 0.28, 0));
    clip.add(boxM(0.32, 0.06, 0.5, METAL(), 0, TOP + 0.03, 0));
    clip.position.x = s * 0.95;
    g.add(clip);
    g.add(cylM(0.27, 0.38, METAL(), s * 0.82, y, 0, 18).rotateZ(Math.PI / 2));
  }
  const glassOk = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.1, transparent: true, opacity: 0.35 });
  const glassBad = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.9 });
  const glass = hcylM(0.25, 1.3, glassOk, 0, y, 0, 24);
  const wire = hcylM(0.015, 1.3, TIN(), 0, y, 0, 6);
  const blob = mesh(new THREE.SphereGeometry(0.05, 8, 6), TIN(), 0.1, y - 0.12, 0);
  g.add(glass, wire, blob);
  const lab = labelPlate(c.val || '', 1.0, 0.25, { color: '#111827', font: 'bold 40px sans-serif' });
  lab.position.set(0, TOP + 0.02, 0.55);
  g.add(lab);
  g.userData.state = (st) => {
    const blown = st === 'blown';
    glass.material = blown ? glassBad : glassOk;
    wire.visible = !blown;
    blob.visible = blown;
  };
  return g;
};

B.smdfuse = () => {
  const g = new THREE.Group();
  g.add(boxM(0.36, 0.12, 0.2, M(0xd9c7a0, 0, 0.6), 0, TOP + 0.06, 0));
  g.add(boxM(0.06, 0.13, 0.21, TIN(), -0.17, TOP + 0.065, 0), boxM(0.06, 0.13, 0.21, TIN(), 0.17, TOP + 0.065, 0));
  return g;
};

B.ecap = (c) => {
  const g = new THREE.Group();
  const r = c.r ?? 0.5;
  const h = c.hgt ?? 1.2;
  const base = (c.onBase ?? 0) + TOP;
  const sleeve = new THREE.Color(c.sleeve ?? 0x1e3a8a);
  const tex = canvasTex(256, 128, (ctx, w, hh) => {
    ctx.fillStyle = `#${sleeve.getHexString()}`;
    ctx.fillRect(0, 0, w, hh);
    // eksi şeridi
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(w * 0.72, 0, w * 0.12, hh);
    ctx.fillStyle = '#1f2937';
    ctx.font = 'bold 20px sans-serif';
    for (let y = 18; y < hh; y += 26) ctx.fillText('−', w * 0.755, y);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 18px sans-serif';
    ctx.save();
    ctx.translate(w * 0.36, hh / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText(c.val || '', 0, 6);
    ctx.restore();
  });
  const sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const body = mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true), sideMat, 0, base + h / 2 + 0.05, 0);
  body.rotation.y = Math.PI * 0.35;
  const topMat = new THREE.MeshStandardMaterial({
    map: canvasTex(64, 64, (ctx) => {
      ctx.fillStyle = '#c7ccd3';
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = '#7c838c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(32, 8);
      ctx.lineTo(32, 56);
      ctx.moveTo(8, 32);
      ctx.lineTo(56, 32);
      ctx.stroke();
    }),
    metalness: 0.9,
    roughness: 0.35,
  });
  const top = mesh(new THREE.CircleGeometry(r * 0.96, 28), topMat, 0, base + h + 0.05, 0);
  top.rotation.x = -Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(r * 0.97, 0.03, 6, 28), sideMat, 0, base + h + 0.04, 0);
  rim.rotation.x = Math.PI / 2;
  const dome = mesh(new THREE.SphereGeometry(r * 0.96, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.32), topMat, 0, base + h + 0.05 - r * 0.96 * Math.cos(Math.PI * 0.32), 0);
  dome.visible = false;
  const residue = mesh(new THREE.TorusGeometry(r * 1.02, 0.09, 8, 28), M(0x5a3412, 0, 0.35), 0, base + 0.08, 0);
  residue.rotation.x = Math.PI / 2;
  residue.scale.z = 0.5;
  residue.visible = false;
  const drip = mesh(new THREE.SphereGeometry(0.12, 10, 8), M(0x5a3412, 0, 0.3), r * 0.7, base + h + 0.05, r * 0.3);
  drip.scale.y = 0.4;
  drip.visible = false;
  g.add(body, top, rim, dome, residue, drip);
  // bacaklar kısa (gövdenin altında), pedler kart dokusunda
  g.userData.state = (st) => {
    const bulge = st === 'bulged' || st === 'leak';
    dome.visible = bulge;
    top.visible = !bulge;
    residue.visible = st === 'leak';
    drip.visible = st === 'leak' || st === 'bulged';
  };
  return g;
};

B.film = (c) => {
  const g = new THREE.Group();
  const w = c.w ?? 1.3;
  g.add(boxM(w, 0.95, 0.6, M(c.color ?? 0xf2c230, 0, 0.45), 0, TOP + 0.5, 0));
  const lab = labelPlate(c.val || '', w * 0.9, 0.3, { color: '#111827', font: 'bold 40px sans-serif' });
  lab.position.set(0, TOP + 0.98, 0);
  g.add(lab);
  return g;
};

/** Yanık izi plakası (karta yatay) */
function scorch(size, x = 0, z = 0, y = TOP + 0.005) {
  const tex = canvasTex(128, 128, (ctx) => {
    const gr = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(15,10,6,0.95)');
    gr.addColorStop(0.5, 'rgba(60,35,15,0.65)');
    gr.addColorStop(1, 'rgba(90,60,20,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.renderOrder = 1;
  m.visible = false;
  return m;
}
/** Çatlak çizgisi (dikey yüzeye) */
function crackDecal(w, h) {
  const tex = canvasTex(128, 128, (ctx) => {
    ctx.strokeStyle = 'rgba(0,0,0,0.95)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(20, 10);
    ctx.lineTo(48, 50);
    ctx.lineTo(38, 72);
    ctx.lineTo(80, 118);
    ctx.moveTo(48, 50);
    ctx.lineTo(96, 40);
    ctx.stroke();
    const gr = ctx.createRadialGradient(50, 55, 2, 50, 55, 40);
    gr.addColorStop(0, 'rgba(70,40,15,0.8)');
    gr.addColorStop(1, 'rgba(70,40,15,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.visible = false;
  return m;
}

B.bridge = (c) => {
  const g = new THREE.Group();
  const body = boxM(2.2, 1.6, 0.36, BLACK(), 0, TOP + 0.95, 0);
  g.add(body);
  const lab = labelPlate(c.val || '', 1.8, 0.35, { color: '#e5e7eb' });
  lab.rotation.set(0, 0, 0);
  lab.position.set(0, TOP + 1.2, 0.185);
  g.add(lab);
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) g.add(rod([pins[k][0], TOP + 0.2, 0], [pins[k][0], TOP, pins[k][1] * 0.0], 0.04, METAL()), rod([pins[k][0], TOP + 0.04, 0], [pins[k][0], TOP + 0.04, pins[k][1]], 0.04, METAL()));
  const crack = crackDecal(1.0, 1.0);
  crack.position.set(-0.3, TOP + 0.9, 0.186);
  const sc = scorch(2.6, 0, 0.3);
  g.add(crack, sc);
  g.userData.state = (st) => {
    crack.visible = sc.visible = st === 'short';
  };
  return g;
};

B.to220 = (c) => {
  const g = new THREE.Group();
  const y0 = TOP + 0.55;
  const body = boxM(1.0, 0.9, 0.45, BLACK(), 0, y0 + 0.45, 0.05);
  const tab = boxM(1.0, 0.65, 0.13, METAL(), 0, y0 + 1.22, -0.12);
  const hole = cylM(0.18, 0.15, M(0x0b0b0c), 0, y0 + 1.25, -0.12, 16);
  hole.rotation.x = Math.PI / 2;
  g.add(body, tab, hole);
  const lab = labelPlate(c.val || '', 0.9, 0.22, { color: '#e5e7eb', font: 'bold 34px sans-serif' });
  lab.rotation.set(0, 0, 0);
  lab.position.set(0, y0 + 0.55, 0.28);
  g.add(lab);
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) {
    const [px, pz] = pins[k];
    g.add(rod([px, y0 + 0.05, 0.05], [px, y0 - 0.2, 0.05], 0.035, METAL()), rod([px, y0 - 0.2, 0.05], [px, TOP + 0.05, pz], 0.035, METAL()));
  }
  if (c.sink) {
    const hs = new THREE.Group();
    hs.add(boxM(2.2, 2.6, 0.16, ALU(), 0, TOP + 1.3, -0.3));
    for (let i = 0; i < 6; i++) hs.add(boxM(0.08, 2.4, 0.9, ALU(), -1.0 + i * 0.4, TOP + 1.3, -0.8));
    const screw = cylM(0.14, 0.12, METAL(), 0, y0 + 1.25, 0.0, 14);
    screw.rotation.x = Math.PI / 2;
    hs.add(screw);
    g.add(hs);
    g.userData.sink = hs;
  }
  const crack = crackDecal(0.8, 0.75);
  crack.position.set(0, y0 + 0.45, 0.28);
  const sc = scorch(2.0, 0, 0.6);
  g.add(crack, sc);
  g.userData.state = (st) => {
    crack.visible = sc.visible = st === 'short';
    // sökülünce soğutucu kartta kalır, yalnız transistör gider
    if (g.userData.sink) g.userData.keepOnRemove = [g.userData.sink];
  };
  return g;
};

B.to92 = (c) => {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.25, 0.25, 0.5, 20, 1, false, -Math.PI / 2, Math.PI);
  const body = mesh(geo, BLACK(), 0, TOP + 0.65, 0.03);
  g.add(body, boxM(0.5, 0.5, 0.02, BLACK(), 0, TOP + 0.65, 0.03));
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) g.add(rod([pins[k][0], TOP + 0.4, 0.05], [pins[k][0], TOP, pins[k][1]], 0.022, METAL()));
  return g;
};

B.dip = (c) => {
  const g = new THREE.Group();
  const n = c.n ?? 8;
  const w = (n / 2) * 0.254 + 0.05;
  g.add(boxM(w, 0.32, 0.64, BLACK(), 0, TOP + 0.3, 0));
  const notch = cylM(0.07, 0.02, M(0x0e0e10), -w / 2 + 0.12, TOP + 0.465, 0.15, 12);
  g.add(notch);
  const lab = labelPlate(c.val || '', w * 0.9, 0.22, { color: '#d1d5db', font: 'bold 38px sans-serif' });
  lab.position.set(0.05, TOP + 0.462, -0.02);
  g.add(lab);
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) {
    const [px, pz] = pins[k];
    g.add(boxM(0.06, 0.03, 0.14, TIN(), px, TOP + 0.3, Math.sign(pz) * 0.36), boxM(0.06, 0.3, 0.03, TIN(), px, TOP + 0.16, pz));
  }
  return g;
};

B.sot223 = (c) => {
  const g = new THREE.Group();
  g.add(boxM(0.66, 0.16, 0.36, BLACK(), 0, TOP + 0.1, 0.05));
  const tab = boxM(0.6, 0.03, 0.3, TIN(), 0, TOP + 0.02, -0.33);
  g.add(tab);
  const pins = pinMap(c);
  for (const k of ['IN', 'GND', 'OUT']) g.add(boxM(0.08, 0.03, 0.3, TIN(), pins[k][0], TOP + 0.03, 0.36));
  const lab = labelPlate(c.val || '', 0.6, 0.14, { color: '#d1d5db', font: 'bold 30px sans-serif' });
  lab.position.set(0, TOP + 0.185, 0.05);
  g.add(lab);
  const crack = crackDecal(0.5, 0.3);
  crack.rotation.x = -Math.PI / 2;
  crack.position.set(0, TOP + 0.19, 0.05);
  const sc = scorch(1.4, 0, 0.1);
  g.add(crack, sc);
  g.userData.state = (st) => {
    crack.visible = sc.visible = st === 'burnt';
  };
  return g;
};

B.qfp = (c) => {
  const g = new THREE.Group();
  const s = 1.4;
  g.add(boxM(s, 0.14, s, M(0x202228, 0, 0.4), 0, TOP + 0.08, 0));
  const pinMat = TIN();
  for (let i = 0; i < 8; i++) {
    const p = -s / 2 + 0.17 + i * 0.152;
    g.add(boxM(0.05, 0.03, 0.18, pinMat, p, TOP + 0.02, s / 2 + 0.08), boxM(0.05, 0.03, 0.18, pinMat, p, TOP + 0.02, -s / 2 - 0.08));
    g.add(boxM(0.18, 0.03, 0.05, pinMat, s / 2 + 0.08, TOP + 0.02, p), boxM(0.18, 0.03, 0.05, pinMat, -s / 2 - 0.08, TOP + 0.02, p));
  }
  g.add(cylM(0.06, 0.01, M(0x3a3d44), -s / 2 + 0.2, TOP + 0.156, s / 2 - 0.2, 12));
  const lab = labelPlate(c.val || '', 1.0, 0.3, { color: '#9ca3af', font: 'bold 44px sans-serif' });
  lab.position.set(0, TOP + 0.156, 0);
  g.add(lab);
  const crater = mesh(new THREE.CircleGeometry(0.12, 16), M(0x3b2a1c, 0, 0.9), 0.25, TOP + 0.157, -0.2);
  crater.rotation.x = -Math.PI / 2;
  crater.visible = false;
  g.add(crater);
  g.userData.state = (st) => {
    crater.visible = st === 'burnt';
  };
  return g;
};

B.usb = (c) => {
  const g = new THREE.Group();
  const port = new THREE.Group();
  const shell = boxM(0.78, 0.3, 0.6, METAL(), 0, TOP + 0.16, -0.05);
  const mouth = boxM(0.6, 0.14, 0.02, M(0x0b0b0c), 0, TOP + 0.16, -0.36);
  port.add(shell, mouth);
  g.add(port);
  const joints = [joint(-0.45, 0.05, 0.13), joint(0.45, 0.05, 0.13), joint(-0.14, 0.42, 0.07), joint(0.14, 0.42, 0.07)];
  for (const j of joints) g.add(j);
  g.userData.state = (st) => {
    const loose = st === 'loose';
    port.rotation.x = loose ? -0.16 : 0;
    port.rotation.z = loose ? 0.08 : 0;
    port.position.y = loose ? 0.06 : 0;
    for (const j of joints) j.userData.crack(loose);
  };
  void c;
  return g;
};

B.btn = (c) => {
  const g = new THREE.Group();
  g.add(boxM(0.62, 0.32, 0.62, BLACK(), 0, TOP + 0.17, 0));
  g.add(boxM(0.64, 0.03, 0.64, METAL(), 0, TOP + 0.34, 0));
  const capOk = M(c.cap ?? 0x27272a, 0, 0.5);
  const capBad = M(0x5b4a2e, 0, 0.9);
  const cap = cylM(0.18, 0.22, capOk, 0, TOP + 0.46, 0, 20);
  g.add(cap);
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) g.add(boxM(0.06, 0.05, 0.12, METAL(), pins[k][0] * 0.9, TOP + 0.03, pins[k][1]));
  g.userData.state = (st) => {
    cap.material = st === 'worn' ? capBad : capOk;
  };
  return g;
};

B.relay = (c) => {
  const g = new THREE.Group();
  const bodyOk = M(0x1d4ed8, 0, 0.45);
  const body = boxM(1.9, 1.5, 1.5, bodyOk, 0, TOP + 0.76, 0);
  g.add(body);
  const lab = labelPlate(c.val || '', 1.6, 0.5, { color: '#f8fafc', font: 'bold 44px sans-serif' });
  lab.position.set(0, TOP + 1.52, 0);
  g.add(lab);
  const sc = scorch(0.9, 0.5, -0.2, TOP + 1.515);
  g.add(sc);
  g.userData.state = (st) => {
    sc.visible = st === 'welded';
  };
  return g;
};

B.term = (c) => {
  const g = new THREE.Group();
  const n = c.n ?? 2;
  const col = M(c.color ?? 0x2e7d32, 0, 0.45);
  const w = n * 0.5;
  g.add(boxM(w, 0.95, 0.8, col, 0, TOP + 0.48, 0));
  const joints = [];
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.25 + i * 0.5;
    const sc = cylM(0.15, 0.06, METAL(), x, TOP + 0.97, -0.05, 16);
    const slot = boxM(0.04, 0.02, 0.26, M(0x111111), x, TOP + 1.005, -0.05);
    slot.rotation.y = 0.5;
    const hole = boxM(0.3, 0.3, 0.02, M(0x0b0b0c), x, TOP + 0.45, 0.405);
    g.add(sc, slot, hole);
    const j = joint(x, 0.62, 0.16);
    joints.push(j);
    g.add(j);
  }
  g.userData.state = (st) => {
    for (const j of joints) j.userData.crack(st === 'cracked');
  };
  return g;
};

B.header = (c) => {
  const g = new THREE.Group();
  const n = c.n ?? 4;
  const w = n * 0.254;
  g.add(boxM(w, 0.25, 0.25, BLACK(), 0, TOP + 0.13, 0));
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) g.add(boxM(0.064, 0.85, 0.064, M(0xd4af37, 1, 0.3), pins[k][0], TOP + 0.43, 0));
  return g;
};

B.led = (c) => {
  const g = new THREE.Group();
  const color = c.color ?? 0x22c55e;
  const domeMat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.75, roughness: 0.15, emissive: color, emissiveIntensity: 0 });
  g.add(cylM(0.26, 0.06, domeMat, 0, TOP + 0.35, 0, 20));
  g.add(cylM(0.23, 0.35, domeMat, 0, TOP + 0.55, 0, 20));
  g.add(mesh(new THREE.SphereGeometry(0.23, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeMat, 0, TOP + 0.72, 0));
  const pins = pinMap(c);
  for (const k of ['A', 'K']) g.add(rod([pins[k][0] * 0.4, TOP + 0.33, 0], [pins[k][0], TOP, pins[k][1]], 0.022, METAL()));
  const h = glow(color, 1.6);
  h.position.set(0, TOP + 0.65, 0);
  g.add(h);
  g.userData.state = (st, env) => {
    const on = !!env?.run && st !== 'dark' && st !== 'removed';
    domeMat.emissiveIntensity = on ? 2.2 : 0;
    h.visible = on;
  };
  return g;
};

B.smdled = (c) => {
  const g = new THREE.Group();
  g.add(boxM(0.36, 0.08, 0.3, M(0xf8fafc, 0, 0.4), 0, TOP + 0.04, 0));
  const ph = new THREE.MeshStandardMaterial({ color: 0xf3d36b, roughness: 0.35, emissive: 0xfff1c4, emissiveIntensity: 0 });
  const p = boxM(0.28, 0.012, 0.22, ph, 0, TOP + 0.086, 0);
  g.add(p);
  const dot = mesh(new THREE.CircleGeometry(0.06, 12), M(0x111111, 0, 0.9), 0.02, TOP + 0.094, 0);
  dot.rotation.x = -Math.PI / 2;
  dot.visible = false;
  g.add(dot);
  const h = glow(0xffe6b0, 1.3);
  h.position.set(0, TOP + 0.2, 0);
  g.add(h);
  g.userData.state = (st, env) => {
    dot.visible = st === 'dark';
    const on = !!env?.run && st !== 'dark';
    ph.emissiveIntensity = on ? 1.6 : 0;
    h.visible = on;
  };
  void c;
  return g;
};

B.xfmr = (c) => {
  const g = new THREE.Group();
  g.add(boxM(2.3, 0.45, 1.8, BLACK(), 0, TOP + 0.25, 0));
  const tapeOk = M(0xf2c94c, 0, 0.55);
  const tapeBad = M(0x4a3218, 0, 0.9);
  const tape = boxM(1.5, 1.2, 1.5, tapeOk, 0, TOP + 1.05, 0);
  g.add(tape);
  const core = M(0x3a3d42, 0.2, 0.6);
  g.add(boxM(0.3, 1.6, 1.3, core, -0.95, TOP + 1.25, 0), boxM(0.3, 1.6, 1.3, core, 0.95, TOP + 1.25, 0), boxM(2.2, 0.3, 1.3, core, 0, TOP + 2.0, 0));
  const lab = labelPlate(c.val || '', 1.2, 0.3, { color: '#111827' });
  lab.rotation.set(0, 0, 0);
  lab.position.set(0, TOP + 1.05, 0.755);
  g.add(lab);
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) g.add(rod([pins[k][0] * 0.95, TOP + 0.3, pins[k][1]], [pins[k][0], TOP, pins[k][1]], 0.04, METAL()));
  const sc = scorch(1.8, 0.4, 0.2, TOP + 0.48);
  g.add(sc);
  g.userData.state = (st) => {
    tape.material = st === 'burnt' ? tapeBad : tapeOk;
    sc.visible = st === 'burnt';
  };
  return g;
};

function toroidMesh(r, tube, vertical) {
  const g = new THREE.Group();
  const core = mesh(new THREE.TorusGeometry(r, tube, 12, 32), M(0x2f3136, 0, 0.6));
  const wind = mesh(new THREE.TorusGeometry(r, tube * 1.18, 10, 32, Math.PI * 1.6), COPPER());
  wind.rotation.z = Math.PI * 0.2;
  g.add(core, wind);
  if (!vertical) g.rotation.x = Math.PI / 2;
  g.userData.wind = wind;
  return g;
}
B.choke = (c) => {
  const g = new THREE.Group();
  const r = c.r ?? 0.7;
  const t = toroidMesh(r * 0.7, r * 0.3, true);
  t.position.set(0, TOP + r + 0.05, 0);
  g.add(t);
  const pins = pinMap(c);
  for (const k of Object.keys(pins)) g.add(rod([pins[k][0] * 0.6, TOP + 0.3, 0], [pins[k][0], TOP, pins[k][1]], 0.03, COPPER()));
  const sc = scorch(1.6, 0, 0.1);
  g.add(sc);
  g.userData.state = (st) => {
    t.userData.wind.material = st === 'burnt' ? M(0x3a2414, 0.5, 0.8) : COPPER();
    sc.visible = st === 'burnt';
  };
  return g;
};
B.toroid = (c) => {
  const g = new THREE.Group();
  const r = c.r ?? 0.55;
  const t = toroidMesh(r * 0.7, r * 0.3, false);
  t.position.set(0, TOP + r * 0.35, 0);
  g.add(t);
  return g;
};

B.xtal = (c) => {
  const g = new THREE.Group();
  const b = boxM(1.1, 0.4, 0.42, METAL(), 0, TOP + 0.22, 0);
  g.add(b);
  const lab = labelPlate(c.val || '', 0.9, 0.25, { color: '#374151', font: 'bold 40px sans-serif' });
  lab.position.set(0, TOP + 0.425, 0);
  g.add(lab);
  return g;
};

B.trace = (c, board) => {
  const g = new THREE.Group();
  const [gx, gz] = c.gap;
  const jumper = tube(
    [
      [gx - 0.6, TOP + 0.04, gz],
      [gx - 0.3, TOP + 0.14, gz + 0.02],
      [gx + 0.3, TOP + 0.14, gz - 0.02],
      [gx + 0.6, TOP + 0.04, gz],
    ],
    0.03,
    COPPER(),
    16,
  );
  const blobs = [joint(gx - 0.6, gz, 0.1), joint(gx + 0.6, gz, 0.1)];
  const epoxy = mesh(new THREE.SphereGeometry(0.4, 16, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, roughness: 0.05 }), gx, TOP, gz);
  epoxy.scale.set(2.0, 0.22, 0.6);
  g.add(jumper, ...blobs, epoxy);
  g.userData.state = (st) => {
    const on = st === 'jumper';
    jumper.visible = on;
    for (const b of blobs) b.visible = on;
    epoxy.visible = on;
  };
  void board;
  g.userData.absolute = true;
  return g;
};

B.corrosion = (c) => {
  const g = new THREE.Group();
  const r = c.r ?? 1.5;
  const crust = new THREE.Group();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const mA = M(0x7fbf9a, 0, 0.95);
  const mB = M(0xe8efe9, 0, 0.95);
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * r * 0.9;
    const s = 0.04 + rnd() * 0.09;
    const b = mesh(new THREE.SphereGeometry(s, 6, 4), rnd() < 0.55 ? mA : mB, Math.cos(a) * d, TOP + s * 0.3, Math.sin(a) * d * 0.75);
    b.scale.y = 0.5;
    b.castShadow = false;
    crust.add(b);
  }
  g.add(crust);
  g.userData.state = (st) => {
    crust.visible = st === 'dirty';
  };
  return g;
};

// ---------------------------------------------------------------- kablo tezgâhı
B.enclosure = (c) => {
  const g = new THREE.Group();
  const w = c.w ?? 9;
  const d = c.d ?? 7;
  const h = c.h ?? 3;
  const plast = M(0xd6d3cd, 0, 0.6);
  const t = 0.25;
  g.add(boxM(w, t, d, plast, 0, TOP + t / 2, 0));
  g.add(boxM(w, h, t, plast, 0, TOP + h / 2, -d / 2 + t / 2), boxM(w, h, t, plast, 0, TOP + h / 2, d / 2 - t / 2));
  g.add(boxM(t, h, d, plast, -w / 2 + t / 2, TOP + h / 2, 0));
  // sağ duvar: kablo deliği için iki parça
  g.add(boxM(t, h, d / 2 - 0.55, plast, w / 2 - t / 2, TOP + h / 2, -d / 4 - 0.6), boxM(t, h, d / 2 - 0.35, plast, w / 2 - t / 2, TOP + h / 2, d / 4 + 0.05));
  g.add(boxM(t, h - 1.4, 1.2, plast, w / 2 - t / 2, TOP + h - (h - 1.4) / 2, -0.3));
  // kapak yanda
  const lid = boxM(w, t, d, plast, 0, TOP + t / 2 - 0.0, d + 1.2);
  lid.rotation.x = 0.0;
  g.add(lid);
  // pilot lamba (gövde ön yüzünde)
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0, roughness: 0.3 });
  const lamp = cylM(0.25, 0.15, lampMat, -w / 2 + 1.5, TOP + h * 0.6, d / 2 + 0.05, 16);
  lamp.rotation.x = Math.PI / 2;
  const h2 = glow(0xff6b6b, 1.6);
  h2.position.set(-w / 2 + 1.5, TOP + h * 0.6, d / 2 + 0.2);
  g.add(lamp, h2);
  g.userData.state = (st, env) => {
    lampMat.emissiveIntensity = env?.run ? 2 : 0;
    h2.visible = !!env?.run;
  };
  return g;
};

B.grommet = () => {
  const g = new THREE.Group();
  const geo = new THREE.CylinderGeometry(0.42, 0.3, 1.4, 18);
  geo.rotateZ(Math.PI / 2);
  g.add(mesh(geo, BLACK(), 0.75, TOP + 1.0, 0));
  return g;
};

const CORE = { L: 0x7a4a1f, N: 0x2563eb, PE: 0x22c55e };
B.cord = (c, board) => {
  const g = new THREE.Group();
  const y = TOP + 0.3;
  const P = c.path.map(([x, z], i) => [x, i === 0 ? TOP + 1.0 : y, z]);
  const sheathMat = M(0xf1f1ef, 0, 0.55);
  const full = tube(P, 0.3, sheathMat, 64);
  // kopuk bölge: gerilme önleyicinin hemen dışında açığa çıkmış damarlar
  const [sx, , sz] = P[0];
  const brokenGrp = new THREE.Group();
  const rest = tube([[sx + 1.6, y + 0.05, sz], ...P.slice(1)], 0.3, sheathMat, 56);
  const stub = tube([[sx + 0.5, TOP + 0.95, sz], [sx + 0.9, TOP + 0.6, sz]], 0.3, sheathMat, 8);
  brokenGrp.add(rest, stub);
  const cores = [
    ['L', 0.12],
    ['N', -0.12],
    ['PE', 0],
  ];
  for (const [k, dz] of cores) brokenGrp.add(tube([[sx + 0.9, TOP + 0.6, sz + dz], [sx + 1.25, TOP + 0.35 + (k === 'L' ? 0.1 : 0), sz + dz * 1.8], [sx + 1.6, y + 0.05, sz + dz]], 0.1, M(CORE[k], 0, 0.5), 10));
  brokenGrp.add(rod([sx + 1.2, TOP + 0.42, sz + 0.25], [sx + 1.45, TOP + 0.7, sz + 0.5], 0.025, COPPER()), rod([sx + 1.22, TOP + 0.42, sz + 0.25], [sx + 1.55, TOP + 0.55, sz + 0.55], 0.02, COPPER()));
  // kesilmiş: kısa kablo, soyulmuş uçlar dışarıda (yeniden bağlanmayı bekliyor)
  const cutGrp = new THREE.Group();
  cutGrp.add(tube([[sx + 2.2, y, sz], ...P.slice(2)], 0.3, sheathMat, 48));
  for (const [k, dz] of cores) {
    cutGrp.add(tube([[sx + 2.2, y, sz + dz * 0.5], [sx + 1.7, y + 0.05, sz + dz * 2.5], [sx + 1.3, y + 0.1, sz + dz * 3]], 0.1, M(CORE[k], 0, 0.5), 10));
    cutGrp.add(rod([sx + 1.3, y + 0.1, sz + dz * 3], [sx + 1.0, y + 0.1, sz + dz * 3], 0.06, COPPER()));
  }
  // kutu içi damarlar (gerilme önleyiciden klemense)
  const tb = board.comps.find((k) => k.id === 'TB1');
  const inner = new THREE.Group();
  if (tb) {
    ['1', '2', '3'].forEach((pin, i) => {
      const p = pointOf(board, `TB1.${pin}`);
      const k = ['L', 'N', 'PE'][i];
      inner.add(tube([[sx - 0.2, TOP + 1.0, sz], [sx - 1.6, TOP + 0.9, sz + (i - 1) * 0.3], [p[0] + 0.6, TOP + 0.55, p[2]], [p[0] + 0.3, TOP + 0.45, p[2]]], 0.1, M(CORE[k], 0, 0.5), 20));
    });
  }
  g.add(full, brokenGrp, cutGrp, inner);
  g.userData.state = (st) => {
    full.visible = st !== 'broken' && st !== 'cut';
    brokenGrp.visible = st === 'broken';
    cutGrp.visible = st === 'cut';
    inner.visible = st !== 'cut';
  };
  g.userData.absolute = true;
  return g;
};

B.plug = () => {
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(1.2, 0.55, 2.4, 24), M(0xf1f1ef, 0, 0.5), 0, TOP + 1.2, 0);
  body.rotation.x = Math.PI / 2;
  body.scale.z = 1;
  const face = cylM(1.25, 0.2, M(0xe7e5e4, 0, 0.6), 0, TOP + 1.2, 1.25, 28);
  face.rotation.x = Math.PI / 2;
  g.add(body, face);
  for (const dx of [-0.95, 0.95]) {
    const pin = cylM(0.24, 1.9, METAL(), dx, TOP + 1.2, 2.2, 14);
    pin.rotation.x = Math.PI / 2;
    g.add(pin);
  }
  g.rotation.y = 0;
  return g;
};

// ---------------------------------------------------------------- batarya paketi
B.cell = (c) => {
  const g = new THREE.Group();
  const L = c.len ?? 6.5;
  const r = 0.9;
  const okMat = M(c.wrap ?? 0x2563eb, 0, 0.35);
  const lowMat = M(0x6b5a4a, 0, 0.7);
  const newMat = M(0x7c3aed, 0, 0.35);
  const body = cylM(r, L - 0.1, okMat, 0, TOP + r, 0, 28);
  body.rotation.x = Math.PI / 2;
  const capP = cylM(0.35, 0.12, METAL(), 0, TOP + r, (c.flip ? 1 : -1) * (L / 2), 16);
  capP.rotation.x = Math.PI / 2;
  const capN = cylM(r * 0.92, 0.05, METAL(), 0, TOP + r, (c.flip ? -1 : 1) * (L / 2 - 0.03), 24);
  capN.rotation.x = Math.PI / 2;
  const ring = mesh(new THREE.TorusGeometry(r * 0.95, 0.06, 6, 24), M(0xf8fafc, 0, 0.6), 0, TOP + r, (c.flip ? 1 : -1) * (L / 2 - 0.08));
  g.add(body, capP, capN, ring);
  g.userData.state = (st) => {
    body.material = st === 'low' ? lowMat : st === 'new' ? newMat : okMat;
  };
  return g;
};

B.balance = (c, board) => {
  const g = new THREE.Group();
  const nick = M(0xd9dde2, 1, 0.35);
  const cells = board.comps.filter((k) => k.kind === 'cell');
  // uçlarda gruplar arası nikel şeritler
  for (const zEnd of [-3.3, 3.3]) {
    for (let i = 0; i < 3; i++) {
      const x0 = -2 + i * 2;
      g.add(boxM(1.2, 0.04, 3.2, nick, x0, TOP + 0.9, zEnd).rotateX(0), boxM(0.04, 1.6, 3.2, nick, x0, TOP + 0.9, zEnd + Math.sign(zEnd) * 0.02).translateZ(0));
    }
  }
  // dengeleme kabloları
  const cols = [0x111111, 0xef4444, 0xef4444, 0xef4444];
  [-3, -1, 1, 3].forEach((x, i) => {
    g.add(tube([[x, TOP + 1.85, -3.3], [x + 1.5, TOP + 2.3, -4.6], [5.2, TOP + 0.6, -2.0 + i * 0.25], [5.6, TOP + 0.3, -1.6 + i * 0.25]], 0.05, M(cols[i], 0, 0.5), 20));
  });
  void cells;
  void c;
  g.userData.absolute = true;
  return g;
};

B.bms = (c) => {
  const g = new THREE.Group();
  g.add(boxM(2.6, 0.12, 4.0, M(0x14532d, 0, 0.5), 0, TOP + 0.06, 0));
  for (let i = 0; i < 4; i++) g.add(boxM(0.5, 0.12, 0.6, BLACK(), -0.6 + (i % 2) * 1.2, TOP + 0.18, -1.2 + Math.floor(i / 2) * 1.0));
  g.add(boxM(0.9, 0.2, 0.5, BLACK(), 0, TOP + 0.2, 1.2));
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0 });
  g.add(boxM(0.2, 0.08, 0.14, ledMat, 0.9, TOP + 0.16, 1.6));
  const h = glow(0x22c55e, 1.0);
  h.position.set(0.9, TOP + 0.3, 1.6);
  g.add(h);
  const lab = labelPlate(c.val || '', 1.6, 0.35, { color: '#e5e7eb' });
  lab.position.set(0, TOP + 0.125, 0.3);
  g.add(lab);
  g.add(tube([[0.6, TOP + 0.2, 2.0], [1.4, TOP + 0.4, 3.2], [3, TOP + 0.3, 4.4]], 0.12, M(0xdc2626, 0, 0.5), 16), tube([[-0.6, TOP + 0.2, 2.0], [0.2, TOP + 0.4, 3.4], [2.4, TOP + 0.3, 4.9]], 0.12, BLACK(), 16));
  g.userData.state = (st, env) => {
    ledMat.emissiveIntensity = env?.run ? 2 : 0;
    h.visible = !!env?.run;
  };
  return g;
};

// ---------------------------------------------------------------- motor tezgâhı
B.motor = () => {
  const g = new THREE.Group();
  const y = TOP + 1.6;
  const can = hcylM(1.5, 3.2, M(0xbfc5cc, 1, 0.35), 0, y, 0, 32);
  g.add(can);
  // arka (sağ) uç açık: iç karanlık disk + kolektör
  const inside = mesh(new THREE.CircleGeometry(1.42, 32), M(0x1c1d21, 0, 0.8), 1.61, y, 0);
  inside.rotation.y = Math.PI / 2;
  g.add(inside);
  const comm = hcylM(0.42, 0.8, COPPER(), 1.9, y, 0, 18);
  g.add(comm);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(boxM(0.8, 0.03, 0.05, M(0x1c1d21), 1.9, y + Math.cos(a) * 0.425, Math.sin(a) * 0.425).rotateX(a));
  }
  // uçlar
  g.add(boxM(0.12, 0.5, 0.25, TIN(), 1.62, y + 1.55, -0.5), boxM(0.12, 0.5, 0.25, TIN(), 1.62, y + 1.55, 0.5));
  // mil (öne)
  g.add(hcylM(0.12, 1.4, METAL(), -2.2, y, 0, 12));
  g.userData.y = y;
  return g;
};
B.brushes = () => {
  const g = new THREE.Group();
  const y = TOP + 1.6;
  const carbon = M(0x2b2b2e, 0, 0.9);
  const holder = M(0x9ca3af, 1, 0.4);
  const mk = (s, len) => {
    const b = new THREE.Group();
    b.add(boxM(0.36, 0.8, 0.42, holder, 1.9, y + s * 1.05, 0));
    const br = boxM(0.3, len, 0.36, carbon, 1.9, y + s * (0.45 + len / 2), 0);
    b.add(br);
    return { b, br };
  };
  const ok = [mk(1, 0.55), mk(-1, 0.55)];
  const worn = [mk(1, 0.18), mk(-1, 0.18)];
  for (const w of worn) w.br.position.y += Math.sign(w.br.position.y - y) * 0.37;
  const dust = mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 20), M(0x111111, 0, 1), 1.9, y, 0);
  dust.rotation.y = Math.PI / 2;
  for (const x of [...ok, ...worn]) g.add(x.b);
  g.add(dust);
  g.userData.state = (st) => {
    const bad = st === 'worn';
    for (const x of ok) x.b.visible = !bad;
    for (const x of worn) x.b.visible = bad;
    dust.visible = bad;
  };
  return g;
};
B.blade = () => {
  const g = new THREE.Group();
  const y = TOP + 1.6;
  const rotor = new THREE.Group();
  rotor.position.set(-2.9, y, 0);
  rotor.add(hcylM(0.45, 0.5, M(0x1f2937, 0, 0.5), 0, 0, 0, 20));
  const bl = M(0x1f2937, 0, 0.45);
  for (let i = 0; i < 5; i++) {
    const b = boxM(0.06, 2.6, 0.9, bl, 0, 0, 0);
    b.geometry.translate(0, 1.55, 0);
    b.rotation.x = (i / 5) * Math.PI * 2;
    b.rotation.y = 0.35;
    rotor.add(b);
  }
  g.add(rotor);
  g.userData.tick = (dt, env, st) => {
    if (env.run && st !== 'stuck') rotor.rotation.x += dt * 22;
  };
  g.userData.spins = true;
  return g;
};
B.endcap = () => {
  const g = new THREE.Group();
  const cap = cylM(1.5, 0.5, M(0x1f2937, 0, 0.5), 0, TOP + 0.25, 0, 28);
  g.add(cap);
  return g;
};
B.minipcb = (c) => {
  const g = new THREE.Group();
  const w = c.w ?? 2.6;
  const d = c.d ?? 2.2;
  g.add(boxM(w, 0.14, d, M(0x14532d, 0, 0.5), 0, TOP + 0.07, 0));
  g.add(boxM(0.8, 0.15, 0.5, BLACK(), w * 0.15, TOP + 0.2, -d * 0.15), boxM(0.4, 0.4, 0.4, M(0xf2c230, 0, 0.5), -w * 0.25, TOP + 0.34, d * 0.2));
  if (c.val) {
    const lab = labelPlate(c.val, w * 0.8, 0.3, { color: '#e5e7eb', font: 'bold 34px sans-serif' });
    lab.position.set(0, TOP + 0.145, d * 0.35);
    g.add(lab);
  }
  return g;
};

// ---------------------------------------------------------------- LED ampul
B.alupcb = (c) => {
  const g = new THREE.Group();
  const r = c.r ?? 3.2;
  g.add(cylM(r, 0.12, ALU(), 0, TOP - 0.02, 0, 48));
  const mask = mesh(new THREE.CircleGeometry(r * 0.97, 48), M(0xf5f5f4, 0, 0.45), 0, TOP + 0.045, 0);
  mask.rotation.x = -Math.PI / 2;
  g.add(mask);
  const tr = mesh(new THREE.RingGeometry(2.0, 2.3, 48), M(0xe7e5e4, 0, 0.4), 0, TOP + 0.047, 0);
  tr.rotation.x = -Math.PI / 2;
  g.add(tr);
  return g;
};

// ---------------------------------------------------------------- soğutucu
B.chip = (c) => {
  const g = new THREE.Group();
  g.add(boxM(3.2, 0.12, 3.2, M(0x14532d, 0, 0.5), 0, TOP + 0.06, 0));
  const die = boxM(1.7, 0.08, 1.7, M(0x9ca3af, 1, 0.25), 0, TOP + 0.16, 0);
  g.add(die);
  const dry = new THREE.Group();
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 16; i++) dry.add(boxM(0.3 + rnd() * 0.25, 0.03, 0.3 + rnd() * 0.25, M(0x7d7f84, 0, 1), -0.6 + (i % 4) * 0.4 + rnd() * 0.06, TOP + 0.215, -0.6 + Math.floor(i / 4) * 0.4 + rnd() * 0.06));
  const paste = mesh(new THREE.SphereGeometry(0.32, 16, 8), M(0xa1a1aa, 0.2, 0.55), 0, TOP + 0.2, 0);
  paste.scale.y = 0.35;
  g.add(dry, paste);
  g.userData.state = (st) => {
    dry.visible = st === 'dry';
    paste.visible = st === 'paste';
  };
  void c;
  return g;
};
B.heatsink = () => {
  const g = new THREE.Group();
  const base = TOP + 0.28;
  g.add(boxM(4.2, 0.4, 4.2, ALU(), 0, base + 0.2, 0));
  for (let i = 0; i < 9; i++) g.add(boxM(0.12, 1.8, 4.2, ALU(), -2.0 + i * 0.5, base + 1.3, 0));
  const dust = new THREE.Group();
  const felt = M(0x9b9a97, 0, 1);
  for (let i = 0; i < 8; i++) dust.add(boxM(0.36, 0.35, 4.1, felt, -1.75 + i * 0.5, base + 2.05, 0));
  g.add(dust);
  g.userData.state = (st) => {
    dust.visible = st === 'dusty';
  };
  return g;
};
B.pcfan = () => {
  const g = new THREE.Group();
  const y = TOP + 2.62;
  const frame = M(0x1f2937, 0, 0.5);
  g.add(boxM(4.4, 0.5, 0.3, frame, 0, y + 0.25, -2.05), boxM(4.4, 0.5, 0.3, frame, 0, y + 0.25, 2.05), boxM(0.3, 0.5, 4.4, frame, -2.05, y + 0.25, 0), boxM(0.3, 0.5, 4.4, frame, 2.05, y + 0.25, 0));
  const rotor = new THREE.Group();
  rotor.position.set(0, y + 0.3, 0);
  rotor.add(cylM(0.6, 0.4, frame, 0, 0, 0, 24));
  for (let i = 0; i < 7; i++) {
    const b = boxM(1.4, 0.05, 0.8, frame, 0.95, 0, 0);
    const p = new THREE.Group();
    b.rotation.x = 0.35;
    p.add(b);
    p.rotation.y = (i / 7) * Math.PI * 2;
    rotor.add(p);
  }
  g.add(rotor);
  // kablo → fan soketi
  g.add(tube([[2.0, y + 0.2, -1.6], [3.4, TOP + 1.2, -2.2], [5.4, TOP + 0.6, -2.8]], 0.06, BLACK(), 16));
  g.userData.tick = (dt, env, st) => {
    if (env.run && st !== 'stuck') rotor.rotation.y += dt * 25;
  };
  return g;
};

// ================================================================ ölçü aleti ve el aletleri
const MODE_TXT = { 'V⎓': 'V DC', 'V~': 'V AC', 'Ω': 'Ω', '→|': 'DİYOT', '•))': 'SÜREKLİLİK', ESR: 'ESR Ω', A: 'A' };

function buildMeter() {
  const g = new THREE.Group();
  const body = boxM(6.2, 1.6, 11, M(0xf59e0b, 0, 0.55), 0, 0.8, 0);
  const face = boxM(5.4, 0.1, 10.2, M(0x27272a, 0, 0.6), 0, 1.62, 0);
  g.add(body, face);
  const lcdC = document.createElement('canvas');
  lcdC.width = 512;
  lcdC.height = 256;
  const lcdTex = new THREE.CanvasTexture(lcdC);
  lcdTex.colorSpace = THREE.SRGBColorSpace;
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.3), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false }));
  lcd.rotation.x = -Math.PI / 2;
  lcd.position.set(0, 1.68, -3.3);
  g.add(lcd);
  const knob = cylM(1.25, 0.4, M(0x18181b, 0, 0.5), 0, 1.85, 0.6, 32);
  const pointer = boxM(0.2, 0.06, 1.0, M(0xf8fafc, 0, 0.5), 0, 2.07, 0.6);
  pointer.geometry.translate(0, 0, -0.5);
  g.add(knob, pointer);
  const jack = (x, col) => {
    const j = cylM(0.32, 0.12, M(col, 0, 0.5), x, 1.7, 3.9, 16);
    g.add(j, cylM(0.14, 0.14, M(0x0b0b0c), x, 1.74, 3.9, 12));
  };
  jack(-1.4, 0x111111);
  jack(0, 0xdc2626);
  jack(1.4, 0xdc2626);
  g.userData.jacks = { com: new THREE.Vector3(-1.4, 1.8, 3.9), v: new THREE.Vector3(0, 1.8, 3.9) };
  g.userData.draw = (mode, read) => {
    const ctx = lcdC.getContext('2d');
    ctx.fillStyle = '#b9c7a5';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#1b2414';
    ctx.textAlign = 'right';
    ctx.font = 'bold 150px "Courier New", monospace';
    ctx.fillText(read ?? '', 470, 175);
    ctx.textAlign = 'left';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(MODE_TXT[mode] || mode || 'KAPALI', 24, 46);
    ctx.textAlign = 'right';
    ctx.fillText(mode === 'V⎓' || mode === 'V~' ? 'V' : mode === 'Ω' || mode === 'ESR' || mode === '•))' ? (/k$/.test(read || '') ? '' : 'Ω') : mode === '→|' ? 'V' : '', 490, 236);
    lcdTex.needsUpdate = true;
    const idx = ['V~', 'V⎓', 'A', 'Ω', '•))', '→|', 'ESR'].indexOf(mode);
    pointer.rotation.y = idx < 0 ? Math.PI : -1.6 + idx * 0.55;
  };
  g.userData.draw(null, '');
  return g;
}

function buildProbe(red) {
  const g = new THREE.Group();
  const col = M(red ? 0xdc2626 : 0x18181b, 0, 0.45);
  const tip = cylM(0.04, 0.9, METAL(), 0, 0.45, 0, 8, 0.012);
  const guard = cylM(0.32, 0.12, col, 0, 1.0, 0, 16);
  const handle = cylM(0.22, 4.2, col, 0, 3.1, 0, 16, 0.26);
  const tail = cylM(0.14, 0.4, col, 0, 5.35, 0, 12);
  g.add(tip, guard, handle, tail);
  g.userData.tail = new THREE.Vector3(0, 5.6, 0);
  return g;
}

function toolModel(kind) {
  const g = new THREE.Group();
  const S = 2.6;
  if (kind === 'iron') {
    const m = buildIron();
    m.visible = true;
    m.scale.setScalar(S);
    g.add(m);
    g.userData.iron = m;
    setIronHeat(m, 1);
  } else if (kind === 'pump') {
    const m = buildPump();
    m.visible = true;
    m.scale.setScalar(S);
    g.add(m);
  } else if (kind === 'wick') {
    const w = buildWick();
    w.visible = true;
    w.scale.setScalar(S);
    const ir = buildIron();
    ir.visible = true;
    ir.scale.setScalar(S);
    ir.position.y = 0.1;
    setIronHeat(ir, 1);
    g.add(w, ir);
  } else if (kind === 'flux') {
    const p = new THREE.Group();
    p.add(cylM(0.05, 0.4, M(0xd4d4d8, 0, 0.4), 0, 0.2, 0, 10, 0.02), cylM(0.35, 4.5, M(0xf59e0b, 0, 0.3, { transparent: true, opacity: 0.85 }), 0, 2.65, 0, 18), cylM(0.38, 0.6, M(0x1f2937), 0, 5.2, 0, 18));
    p.rotation.z = -0.5;
    p.rotation.x = 0.35;
    g.add(p);
  } else if (kind === 'tweezers') {
    const p = new THREE.Group();
    for (const s of [-1, 1]) {
      const arm = boxM(0.12, 6, 0.04, METAL(), 0, 3, 0);
      arm.rotation.z = s * 0.06;
      arm.position.x = s * 0.18;
      p.add(arm);
    }
    p.rotation.z = -0.6;
    p.rotation.x = 0.4;
    g.add(p);
  } else if (kind === 'hotair') {
    const p = new THREE.Group();
    p.add(cylM(0.3, 1.2, METAL(), 0, 1.2, 0, 16, 0.25), cylM(0.7, 1.6, M(0x52525b, 0.6, 0.4), 0, 2.6, 0, 20), cylM(0.75, 4.5, M(0x1f2937, 0, 0.5), 0, 5.6, 0, 20));
    const plume = cylM(0.9, 1.4, new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.22, depthWrite: false }), 0, 0.2, 0, 20, 0.35);
    p.add(plume);
    p.rotation.z = -0.35;
    p.position.y = 0.9;
    g.add(p);
  } else if (kind === 'brush') {
    const p = new THREE.Group();
    p.add(cylM(0.35, 0.9, M(0x3f3f46, 0, 0.9), 0, 0.45, 0, 16, 0.4), cylM(0.42, 0.5, METAL(), 0, 1.1, 0, 16), cylM(0.3, 5, M(0xb45309, 0, 0.5), 0, 3.6, 0, 16));
    p.rotation.z = -0.55;
    g.add(p);
  } else if (kind === 'discharge') {
    // yalıtımlı iki prob arasında 5 W taş direnç
    const body = boxM(2.4, 0.9, 0.9, M(0xf8fafc, 0, 0.7), 0, 2.6, 0);
    const lab = labelPlate('2K2 5W', 2.0, 0.6, { color: '#111827' });
    lab.position.set(0, 3.06, 0);
    g.add(body, lab);
    g.userData.dual = true;
  } else if (kind === 'magnifier') {
    const p = new THREE.Group();
    p.add(mesh(new THREE.TorusGeometry(2.0, 0.16, 10, 40), BLACK()));
    const glass = mesh(new THREE.CircleGeometry(2.0, 40), new THREE.MeshPhysicalMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.16, roughness: 0, depthWrite: false }));
    p.add(glass);
    const hnd = cylM(0.28, 4.5, BLACK(), 0, -4.2, 0, 14);
    p.add(hnd);
    p.rotation.x = -Math.PI / 2 + 0.25;
    p.rotation.z = 0.6;
    p.position.y = 4.2;
    g.add(p);
  } else if (kind === 'screwdriver') {
    const p = new THREE.Group();
    p.add(boxM(0.2, 0.06, 0.04, METAL(), 0, 0.05, 0), cylM(0.09, 3.2, METAL(), 0, 1.6, 0, 10), cylM(0.45, 3.4, M(0xdc2626, 0, 0.4), 0, 4.9, 0, 18));
    p.rotation.z = -0.12;
    g.add(p);
  } else if (kind === 'syringe') {
    const p = new THREE.Group();
    p.add(cylM(0.06, 0.8, METAL(), 0, 0.4, 0, 8, 0.03), cylM(0.35, 4, M(0xe5e7eb, 0, 0.2, { transparent: true, opacity: 0.6 }), 0, 2.8, 0, 16), cylM(0.15, 1.6, M(0x52525b), 0, 5.4, 0, 10));
    p.rotation.z = -0.45;
    g.add(p);
  } else if (kind === 'cutter') {
    const p = new THREE.Group();
    for (const s of [-1, 1]) {
      const jaw = boxM(0.35, 1.2, 0.18, M(0x52525b, 1, 0.4), s * 0.2, 0.6, 0);
      jaw.rotation.z = s * 0.15;
      const hnd = boxM(0.4, 4.5, 0.3, M(0xdc2626, 0, 0.5), s * 0.55, 3.4, 0);
      hnd.rotation.z = s * 0.12;
      p.add(jaw, hnd);
    }
    p.rotation.z = -0.5;
    g.add(p);
  } else if (kind === 'spray') {
    const p = new THREE.Group();
    p.add(rod([0, 0.2, 0], [0.4, 2.2, 0], 0.04, M(0xdc2626)), cylM(0.9, 4.5, M(0x2563eb, 0.6, 0.35), 1.4, 4.2, 0, 24), cylM(0.4, 0.5, M(0xf8fafc), 1.4, 6.7, 0, 16));
    p.rotation.z = -0.25;
    g.add(p);
  } else if (kind === 'charger') {
    g.add(boxM(4.5, 2.0, 3.0, M(0x27272a, 0, 0.5), 6.5, 1.0, 2.0));
    const scr = boxM(2.6, 0.05, 1.2, new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false }), 6.5, 2.03, 1.3);
    g.add(scr, tube([[4.2, 1.0, 1.5], [2.0, 0.6, 1.0], [0.4, 0.4, 0.3], [0, 0.3, 0]], 0.08, BLACK(), 16));
    g.userData.ground = true;
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return g;
}

// ================================================================ sahne
export class RepairSim {
  /** @param host kapsayıcı öğe; o.t çeviri işlevi */
  constructor(host, o = {}) {
    this.host = host;
    this.t = o.t || ((s) => s);
    const t = this.t;
    this.el = document.createElement('section');
    this.el.className = 'rp-sim';
    this.el.innerHTML = `
      <div class="rp-view">
        <canvas></canvas>
        <div class="rp-labels" aria-hidden="true"></div>
        <div class="rp-hud">
          <span class="rp-meter" hidden></span>
          <span class="rp-therm" hidden></span>
        </div>
        <button type="button" class="small ghost rp-fit" title="${esc(t('Görünümü sığdır'))}" aria-label="${esc(t('Görünümü sığdır'))}">${ICON.fit}</button>
        <p class="rp-empty" hidden></p>
      </div>
      <div class="rp-step" aria-live="polite">
        <div class="rp-step-top"><span class="rp-no"></span><div class="rp-dots" role="tablist"></div></div>
        <h4 class="rp-st" lang="tr"></h4>
        <p class="rp-sd" lang="tr"></p>
        <div class="rp-ctl">
          <button type="button" class="small ghost rp-prev">${ICON.chevl} ${esc(t('Geri'))}</button>
          <button type="button" class="small rp-play">${ICON.play} ${esc(t('Oynat'))}</button>
          <button type="button" class="small primary rp-next">${esc(t('İleri'))} ${ICON.chevr}</button>
        </div>
      </div>`;
    host.appendChild(this.el);
    this.canvas = this.el.querySelector('canvas');
    this.labels = this.el.querySelector('.rp-labels');
    this.meterChip = this.el.querySelector('.rp-meter');
    this.thermChip = this.el.querySelector('.rp-therm');
    this.el.querySelector('.rp-prev').onclick = () => this.go(this.i - 1);
    this.el.querySelector('.rp-next').onclick = () => this.go(this.i + 1);
    this.playBtn = this.el.querySelector('.rp-play');
    this.playBtn.onclick = () => this.togglePlay();
    this.el.querySelector('.rp-fit').onclick = () => this.frame(true);
    this.i = 0;
    this.playing = false;
    if (window.IntersectionObserver) {
      this.io = new IntersectionObserver((es) => {
        this.visible = es.some((e) => e.isIntersecting);
        if (this.visible) this.kick();
      });
      this.io.observe(this.canvas);
    } else this.visible = true;
    this.onVis = () => this.kick();
    document.addEventListener('visibilitychange', this.onVis);
  }

  init() {
    if (this.renderer || this.failed) return !!this.renderer;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'default' });
    } catch {
      this.failed = true;
      const e = this.el.querySelector('.rp-empty');
      e.hidden = false;
      e.textContent = this.t('Bu cihazda 3B tezgâh açılamadı; adımlar aşağıda yazıyla duruyor.');
      return false;
    }
    const low = /Android|iPhone|iPad/i.test(navigator.userAgent) || innerWidth < 700;
    this.renderer.setPixelRatio(Math.min(low ? 1.5 : 2, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1d24);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.75;
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-8, 20, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 });
    key.shadow.bias = -0.0004;
    key.shadow.radius = 3;
    this.scene.add(key, new THREE.HemisphereLight(0xdbeafe, 0x3f3a33, 0.35));
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 70;
    this.controls.addEventListener('change', () => (this.dirty = true));
    this.controls.addEventListener('start', () => (this.camTween = null));
    // tezgâh
    const wood = canvasTex(512, 512, (ctx) => {
      ctx.fillStyle = '#5b4636';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90; i++) {
        ctx.strokeStyle = `rgba(${30 + (i % 7) * 6},${20 + (i % 5) * 5},12,0.18)`;
        ctx.lineWidth = 1 + (i % 3);
        ctx.beginPath();
        const y = (i * 37) % 512;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + 4);
        ctx.stroke();
      }
    });
    wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    wood.repeat.set(4, 4);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.75 }));
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.12;
    table.receiveShadow = true;
    this.scene.add(table);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    // ölçü aleti ve problar (kart değişse de kalır)
    this.meter = buildMeter();
    this.scene.add(this.meter);
    this.probes = [buildProbe(true), buildProbe(false)];
    for (const p of this.probes) this.scene.add(p);
    this.leads = [null, null];
    this.markRings = new THREE.Group();
    this.scene.add(this.markRings);
    this.heat = glow(0xff4d00, 6);
    this.heat.material.depthTest = false;
    this.heat.renderOrder = 10;
    this.scene.add(this.heat);
    this.last = performance.now();
    return true;
  }

  /** Arızanın senaryosunu yükler ve ilk adıma gider */
  open(faultId) {
    const sc = SCENES[faultId];
    if (!sc) return;
    this.sc = sc;
    this.board = BOARDS[sc.board];
    this.stop();
    const dots = this.el.querySelector('.rp-dots');
    dots.innerHTML = sc.steps.map((s, k) => `<button type="button" role="tab" aria-label="${k + 1}. ${esc(s.t)}" title="${esc(s.t)}"></button>`).join('');
    dots.querySelectorAll('button').forEach((b, k) => (b.onclick = () => this.go(k)));
    this.built = false;
    this.i = 0;
    if (this.init()) this.build();
    this.go(0, true);
  }

  build() {
    this.clear();
    const b = this.board;
    this.comps = new Map();
    // taban: ESD paspası (+ kart)
    const matTop = b.base === 'mat' ? TOP : 0;
    const mw = b.w + 14;
    const md = b.d + 8;
    const esd = boxM(mw, 0.1, md, M(0x3b5168, 0, 0.85), 2.5, matTop - 0.05, 0);
    esd.castShadow = false;
    this.root.add(esd);
    if (b.base === 'pcb') {
      this.pcbTex = this.pcbCanvas();
      const top = new THREE.MeshStandardMaterial({ map: this.pcbTex, roughness: 0.42, metalness: 0 });
      const side = M(0x9a8a52, 0, 0.6);
      const pcb = new THREE.Mesh(new THREE.BoxGeometry(b.w, TOP, b.d), [side, side, top, side, side, side]);
      pcb.position.y = TOP / 2;
      pcb.receiveShadow = true;
      pcb.castShadow = true;
      this.root.add(pcb);
    }
    for (const c of b.comps) {
      const mk = B[c.kind];
      if (!mk) continue;
      const g = mk(c, b);
      if (!g.userData.absolute) {
        g.position.set(c.x, 0, c.z);
        g.rotation.y = ((c.rot || 0) * Math.PI) / 180;
      }
      g.userData.c = c;
      g.traverse((o) => {
        if (o.isMesh && o.castShadow === undefined) o.castShadow = true;
      });
      this.root.add(g);
      this.comps.set(c.id, g);
    }
    // ölçü aleti yeri: kartın sağında
    this.meter.position.set(b.w / 2 + 5.5, matTop, 0.5);
    this.meter.rotation.y = -0.18;
    this.parkProbes(true);
    this.built = true;
    this.renderer.shadowMap.needsUpdate = true;
  }

  clear() {
    if (!this.root) return;
    this.root.traverse((m) => {
      m.geometry?.dispose();
      const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const x of ms) {
        if (x.userData?.shared) continue;
        if (x.map && x.map !== haloTex()) x.map.dispose();
        x.dispose();
      }
    });
    this.root.clear();
    if (this.tool) {
      this.scene.remove(this.tool);
      this.tool = null;
    }
    this.markRings.clear();
  }

  /** Kart dokusu: lehim maskesi, bakır yollar, pedler, serigrafi, tehlike bölgesi, arıza izleri */
  pcbCanvas(states = {}) {
    const b = this.board;
    const S = 90; // piksel / cm
    const W = Math.round(b.w * S);
    const H = Math.round(b.d * S);
    if (!this.pcbC) this.pcbC = document.createElement('canvas');
    const cv = this.pcbC;
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    const X = (x) => (x + b.w / 2) * S;
    const Z = (z) => (z + b.d / 2) * S;
    const base = new THREE.Color(b.color || '#2f6b3a');
    ctx.fillStyle = b.color || '#2f6b3a';
    ctx.fillRect(0, 0, W, H);
    // hafif doku
    for (let i = 0; i < 1400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.015 + (i % 5) * 0.004})`;
      ctx.fillRect((i * 9301) % W, (i * 4913) % H, 2, 2);
    }
    const traceCol = `#${base.clone().offsetHSL(0, 0.05, 0.12).getHexString()}`;
    const tr = (pts, w = 0.22) => {
      ctx.strokeStyle = traceCol;
      ctx.lineWidth = w * S;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, z], i) => (i ? ctx.lineTo(X(x), Z(z)) : ctx.moveTo(X(x), Z(z))));
      ctx.stroke();
    };
    for (const p of b.traces || []) tr(p);
    // tehlike bölgesi
    for (const zn of b.zones || []) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(X(zn.x0), Z(zn.z0), (zn.x1 - zn.x0) * S, (zn.z1 - zn.z0) * S);
      ctx.clip();
      ctx.strokeStyle = 'rgba(239,68,68,0.28)';
      ctx.lineWidth = 6;
      for (let k = -H; k < W; k += 36) {
        ctx.beginPath();
        ctx.moveTo(X(zn.x0) + k, Z(zn.z0));
        ctx.lineTo(X(zn.x0) + k + H, Z(zn.z0) + H);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = `bold ${0.32 * S}px sans-serif`;
      ctx.fillText(zn.label, X(zn.x0) + 0.25 * S, Z(zn.z1) - 0.25 * S);
    }
    for (const sl of b.silk || []) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.moveTo(X(sl.x), Z(sl.z0));
      ctx.lineTo(X(sl.x), Z(sl.z1));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // pedler ve serigrafi
    for (const c of b.comps) {
      if (c.kind === 'trace' || c.kind === 'corrosion') continue;
      const pins = pinMap(c);
      const a = ((c.rot || 0) * Math.PI) / 180;
      const removed = states[c.id] === 'removed';
      for (const k of Object.keys(pins)) {
        if (pins[k][2] > TOP + 0.3) continue; // klemens vidası gibi yüksek noktalar ped değil
        const [dx, dz] = pins[k];
        const px = c.x + dx * Math.cos(a) + dz * Math.sin(a);
        const pz = c.z - dx * Math.sin(a) + dz * Math.cos(a);
        ctx.fillStyle = '#d9dce0';
        ctx.beginPath();
        ctx.arc(X(px), Z(pz), (c.kind === 'qfp' || c.kind === 'dip' ? 0.07 : 0.13) * S, 0, Math.PI * 2);
        ctx.fill();
        if (removed || c.kind === 'ecap' || c.kind === 'res' || c.kind === 'diode') {
          ctx.fillStyle = '#25282c';
          ctx.beginPath();
          ctx.arc(X(px), Z(pz), 0.05 * S, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // ad (serigrafi)
      const h = { ecap: c.r ?? 0.5, to220: 0.8, bridge: 1.2, xfmr: 1.3, relay: 1.1, term: 0.6 }[c.kind] ?? 0.55;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = `bold ${0.26 * S}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(c.id, X(c.x), Z(c.z - h) - 0.12 * S);
      if (c.kind === 'ecap') {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(X(c.x), Z(c.z), (c.r + 0.04) * S, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(X(c.x), Z(c.z), (c.r + 0.04) * S, -Math.PI / 2 + 0.1, Math.PI / 2 - 0.1);
        ctx.closePath();
        ctx.globalAlpha = 0.35;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    // kopuk yol
    const trc = b.comps.find((c) => c.kind === 'trace');
    if (trc) {
      const st = states[trc.id];
      const [gx, gz] = trc.gap;
      if (st === 'broken') {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.moveTo(X(gx - 0.12), Z(gz - 0.2));
        ctx.lineTo(X(gx + 0.05), Z(gz - 0.05));
        ctx.lineTo(X(gx - 0.04), Z(gz + 0.05));
        ctx.lineTo(X(gx + 0.12), Z(gz + 0.2));
        ctx.lineTo(X(gx + 0.22), Z(gz + 0.2));
        ctx.lineTo(X(gx + 0.12), Z(gz + 0.05));
        ctx.lineTo(X(gx + 0.2), Z(gz - 0.05));
        ctx.lineTo(X(gx), Z(gz - 0.2));
        ctx.closePath();
        ctx.fill();
        // çatlak lak ve açığa çıkmış bakır uçlar
        ctx.fillStyle = '#c8743a';
        ctx.fillRect(X(gx - 0.28), Z(gz - 0.1), 0.14 * S, 0.2 * S);
        ctx.fillRect(X(gx + 0.24), Z(gz - 0.1), 0.14 * S, 0.2 * S);
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(X(gx - 0.5), Z(gz - 0.45));
        ctx.lineTo(X(gx + 0.1), Z(gz));
        ctx.lineTo(X(gx + 0.6), Z(gz + 0.5));
        ctx.stroke();
      } else if (st === 'jumper') {
        ctx.fillStyle = b.color;
        ctx.fillRect(X(gx - 0.1), Z(gz - 0.15), 0.2 * S, 0.3 * S);
        ctx.fillStyle = '#d9dce0';
        ctx.fillRect(X(gx - 0.72), Z(gz - 0.12), 0.3 * S, 0.24 * S);
        ctx.fillRect(X(gx + 0.42), Z(gz - 0.12), 0.3 * S, 0.24 * S);
      }
    }
    // korozyon lekesi
    const cor = b.comps.find((c) => c.kind === 'corrosion');
    if (cor && states[cor.id]) {
      const dirty = states[cor.id] === 'dirty';
      const gr = ctx.createRadialGradient(X(cor.x), Z(cor.z), 0, X(cor.x), Z(cor.z), cor.r * S);
      gr.addColorStop(0, dirty ? 'rgba(120,150,90,0.85)' : 'rgba(120,110,70,0.25)');
      gr.addColorStop(0.7, dirty ? 'rgba(110,90,40,0.55)' : 'rgba(110,90,40,0.12)');
      gr.addColorStop(1, 'rgba(110,90,40,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.ellipse(X(cor.x), Z(cor.z), cor.r * S, cor.r * 0.78 * S, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    // yanık izleri: yanık/kısa devre parçaların altında
    for (const c of b.comps) {
      const st = states[c.id];
      if (!['burnt', 'short', 'leak'].includes(st)) continue;
      const r = st === 'leak' ? 0.9 : 1.1;
      const gr = ctx.createRadialGradient(X(c.x), Z(c.z), 0, X(c.x), Z(c.z), r * S);
      gr.addColorStop(0, st === 'leak' ? 'rgba(90,52,18,0.8)' : 'rgba(25,14,6,0.85)');
      gr.addColorStop(1, 'rgba(60,35,15,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(X(c.x - r), Z(c.z - r), 2 * r * S, 2 * r * S);
    }
    if (!this.pcbTexObj) {
      this.pcbTexObj = new THREE.CanvasTexture(cv);
      this.pcbTexObj.colorSpace = THREE.SRGBColorSpace;
      this.pcbTexObj.anisotropy = 8;
    } else {
      this.pcbTexObj.image = cv;
      this.pcbTexObj.needsUpdate = true;
    }
    return this.pcbTexObj;
  }

  // ------------------------------------------------------------ adımlar
  go(i, instant = false) {
    if (!this.sc) return;
    const n = this.sc.steps.length;
    i = Math.max(0, Math.min(n - 1, i));
    this.i = i;
    const s = this.sc.steps[i];
    const env = stateAt(this.sc, i);
    this.env = env;
    // metin
    this.el.querySelector('.rp-no').textContent = `${this.t('Adım')} ${i + 1}/${n}`;
    this.el.querySelector('.rp-st').textContent = s.t;
    this.el.querySelector('.rp-sd').textContent = s.d;
    this.el.querySelector('.rp-step').classList.toggle('warn', !!s.warn);
    this.el.querySelectorAll('.rp-dots button').forEach((b, k) => {
      b.classList.toggle('on', k === i);
      b.classList.toggle('done', k < i);
      b.setAttribute('aria-selected', k === i ? 'true' : 'false');
    });
    this.el.querySelector('.rp-prev').disabled = i === 0;
    this.el.querySelector('.rp-next').disabled = i === n - 1;
    const meterTxt = s.meter ? `${this.t('Multimetre')} · ${MODE_TXT[s.meter.mode] || s.meter.mode}: ${s.meter.read}` : '';
    this.meterChip.hidden = !s.meter;
    this.meterChip.textContent = meterTxt;
    this.thermChip.hidden = !s.thermal;
    this.thermChip.textContent = s.thermal ? `${this.t('Termal kamera')} · ${s.thermal.temp}` : '';
    this.canvas.classList.toggle('thermal', !!s.thermal);
    if (!this.renderer) return;
    this.applyStates(env);
    this.applyMarks(s.mark || [], !!s.warn);
    this.applyMeter(s.meter, instant);
    this.applyTool(s.tool, instant);
    this.applyThermal(s.thermal);
    this.applyCam(s.cam ?? 'all', instant);
    this.renderer.shadowMap.needsUpdate = true;
    this.dirty = true;
    this.kick();
  }

  applyStates(env) {
    const key = JSON.stringify(env.states);
    if (this.board.base === 'pcb' && key !== this.texKey) {
      this.texKey = key;
      this.pcbCanvas(env.states);
    }
    for (const [id, g] of this.comps) {
      const st = env.states[id] || 'ok';
      const prev = g.userData.st;
      g.userData.st = st;
      const removed = st === 'removed';
      const keep = g.userData.keepOnRemove || [];
      if (removed && keep.length) {
        g.visible = true;
        g.children.forEach((ch) => (ch.visible = keep.includes(ch)));
      } else {
        if (g.userData.wasPartial) g.children.forEach((ch) => (ch.visible = true));
        g.visible = !removed;
      }
      g.userData.wasPartial = removed && keep.length > 0;
      g.userData.state?.(removed ? 'ok' : st, env);
      if (removed && keep.length) g.userData.state?.('ok', env);
      // yeni takılan parça yukarıdan iner
      if (st === 'new' && prev && prev !== 'new' && !g.userData.absolute) g.userData.drop = 1;
      if (st !== 'new') g.userData.drop = 0;
    }
  }

  applyMarks(ids, warn) {
    this.markRings.clear();
    this.labels.innerHTML = '';
    this.markList = [];
    for (const id of ids) {
      const c = this.board.comps.find((k) => k.id === id);
      if (!c) continue;
      const p = pointOf(this.board, id);
      const pins = Object.values(pinMap(c));
      let r = 0.6;
      if (c.kind === 'trace') r = 0.8;
      else if (c.kind === 'corrosion') r = c.r;
      else if (c.kind === 'cord') r = 1.2;
      else for (const q of pins) r = Math.max(r, Math.hypot(q[0], q[1]) + 0.25);
      r = Math.min(r, 3.2);
      const cx = c.kind === 'trace' ? c.gap[0] : c.kind === 'cord' ? c.path[0][0] + 1.3 : c.x;
      const cz = c.kind === 'trace' ? c.gap[1] : c.kind === 'cord' ? c.path[0][1] : c.z;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.12, 48), new THREE.MeshBasicMaterial({ color: warn ? 0xef4444 : 0xa78bfa, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(cx, (this.board.base === 'mat' ? TOP : TOP) + 0.02, cz);
      ring.renderOrder = 3;
      this.markRings.add(ring);
      const el = document.createElement('span');
      el.className = 'rp-lbl' + (warn ? ' warn' : '');
      el.innerHTML = `<b>${esc(c.id)}</b>${c.val ? ` ${esc(c.val)}` : ''}`;
      this.labels.appendChild(el);
      this.markList.push({ el, pos: new THREE.Vector3(cx, (p?.[1] ?? TOP) + 0.4, cz) });
    }
  }

  parkProbes(instant) {
    const m = this.meter;
    const base = m.position;
    const rest = [new THREE.Vector3(base.x - 2.2, base.y + 0.3, base.z + 7.6), new THREE.Vector3(base.x - 3.4, base.y + 0.3, base.z + 7.2)];
    this.probeGoal = rest.map((p) => ({ p, lie: true }));
    if (instant) this.probeNow = rest.map((p) => p.clone());
  }

  applyMeter(mt, instant) {
    if (!mt) {
      this.meter.userData.draw(null, '');
      this.parkProbes(instant);
      return;
    }
    this.meter.userData.draw(mt.mode, mt.read);
    const pa = pointOf(this.board, mt.a);
    const pb = pointOf(this.board, mt.b);
    this.probeGoal = [
      { p: V3(pa), lie: false },
      { p: V3(pb), lie: false },
    ];
    if (instant || !this.probeNow) this.probeNow = this.probeGoal.map((g) => g.p.clone());
  }

  applyTool(tl, instant) {
    const kind = tl?.kind || null;
    if (this.toolKind !== kind) {
      if (this.tool) {
        this.tool.traverse((o) => {
          o.geometry?.dispose();
        });
        this.scene.remove(this.tool);
      }
      this.tool = kind ? toolModel(kind) : null;
      this.toolKind = kind;
      if (this.tool) this.scene.add(this.tool);
    }
    if (!this.tool) return;
    let at = pointOf(this.board, tl.at) || [0, TOP, 0];
    if (typeof tl.at === 'string' && !tl.at.includes('.')) {
      const c = this.board.comps.find((k) => k.id === tl.at);
      if (c?.kind === 'trace') at = [c.gap[0], TOP + 0.05, c.gap[1]];
      if (c?.kind === 'corrosion') at = [c.x, TOP + 0.1, c.z];
      if (c?.kind === 'cord') at = [c.path[0][0] + 2.0, TOP + 0.6, c.path[0][1]];
    }
    const goal = V3(at);
    if (kind === 'discharge') {
      // iki ucu kondansatörün pinlerine
      const c = this.board.comps.find((k) => k.id === tl.at);
      const pins = c ? Object.keys(pinMap(c)) : [];
      const a = V3(pointOf(this.board, `${tl.at}.${pins[0]}`) || at);
      const b = V3(pointOf(this.board, `${tl.at}.${pins[1]}`) || at);
      goal.copy(a).add(b).multiplyScalar(0.5);
      this.tool.userData.ends = [a, b];
      this.buildDischargeLeads();
    }
    if (kind === 'magnifier') goal.y += 0.3;
    this.toolGoal = goal;
    if (instant || !this.toolNow) this.toolNow = goal.clone().add(new THREE.Vector3(3, 8, 4));
    if (this.tool.userData.ground) this.toolNow = goal.clone();
  }

  buildDischargeLeads() {
    const t = this.tool;
    if (!t?.userData.ends) return;
    for (const ch of [...t.children]) if (ch.userData.lead) t.remove(ch);
    const [a, b] = t.userData.ends;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    for (const e of [a, b]) {
      const loc = e.clone().sub(mid);
      const side = Math.sign(loc.x || loc.z || 1);
      const l = tube([new THREE.Vector3(side * 1.2, 2.6, 0), new THREE.Vector3(side * 1.6 + loc.x * 0.3, 1.6, loc.z * 0.5), loc.clone().setY(0.9), loc.clone().setY(0.05)], 0.07, M(0xf1f5f9, 0, 0.4), 16);
      l.userData.lead = true;
      const tip = cylM(0.05, 0.5, METAL(), loc.x, 0.25, loc.z, 8);
      tip.userData.lead = true;
      t.add(l, tip);
    }
  }

  applyThermal(th) {
    if (!th) {
      this.heat.visible = false;
      return;
    }
    const p = pointOf(this.board, th.at) || [0, TOP, 0];
    this.heat.position.set(p[0], p[1] + 0.3, p[2]);
    this.heat.visible = true;
  }

  camGoalFor(cam) {
    const b = this.board;
    if (cam === 'all' || cam == null) {
      const r = 0.5 * Math.hypot(b.w + 8, b.d + 2);
      return { target: new THREE.Vector3(2.5, 0, 0.8), r, dir: new THREE.Vector3(0, 1.05, 0.95) };
    }
    let at = cam;
    let dist = null;
    let dir = null;
    if (typeof cam === 'object' && !Array.isArray(cam)) {
      at = cam.at;
      dist = cam.dist;
      dir = cam.dir;
    }
    let p = pointOf(b, at);
    const c = typeof at === 'string' ? b.comps.find((k) => k.id === at) : null;
    if (c?.kind === 'trace') p = [c.gap[0], TOP, c.gap[1]];
    if (c?.kind === 'corrosion') p = [c.x, TOP, c.z];
    if (c?.kind === 'cord') p = [c.path[0][0] + 1.5, TOP + 0.5, c.path[0][1]];
    if (!p) p = [0, 0, 0];
    const h = c ? heightOf(c) : 0.5;
    const target = new THREE.Vector3(p[0], Math.min(p[1], TOP + h * 0.5), p[2]);
    // Uzaklık parçanın gerçek boyutundan: uzun hücre, motor gövdesi ya da klemens kadrajdan taşmasın.
    let r = Math.max(2.6, h * 1.4 + 2);
    const g = typeof at === 'string' ? this.comps?.get(at) : null;
    if (g && c && !['trace', 'corrosion', 'cord'].includes(c.kind)) {
      const sph = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere());
      if (Number.isFinite(sph.radius) && sph.radius > 0) r = Math.max(r, Math.min(sph.radius * 1.35 + 1.2, 0.5 * Math.hypot(b.w, b.d)));
    }
    return { target, r: dist ? dist / 2.4 : r, dir: dir ? V3(dir) : new THREE.Vector3(0.25, 1.1, 0.95) };
  }

  applyCam(cam, instant) {
    if (!this.size) this.resize();
    const g = this.camGoalFor(cam);
    const v = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(v / 2) * this.camera.aspect);
    const dist = (g.r / Math.sin(Math.min(v, hfov) / 2)) * 1.02;
    const pos = g.target.clone().addScaledVector(g.dir.normalize(), dist);
    this.lastCam = cam;
    if (instant) {
      this.controls.target.copy(g.target);
      this.camera.position.copy(pos);
      this.camTween = null;
      this.controls.update();
      return;
    }
    this.camTween = { k: 0, t0: this.controls.target.clone(), p0: this.camera.position.clone(), t1: g.target, p1: pos };
  }

  frame() {
    if (!this.renderer) return;
    this.applyCam(this.lastCam ?? 'all', false);
    this.kick();
  }

  togglePlay() {
    if (this.playing) return this.stop();
    this.playing = true;
    this.playBtn.innerHTML = `${ICON.pause} ${esc(this.t('Durdur'))}`;
    if (this.i >= this.sc.steps.length - 1) this.go(0);
    const next = () => {
      if (!this.playing) return;
      if (this.i >= this.sc.steps.length - 1) return this.stop();
      this.go(this.i + 1);
      this.timer = setTimeout(next, 4200);
    };
    this.timer = setTimeout(next, 4200);
  }

  stop() {
    this.playing = false;
    clearTimeout(this.timer);
    if (this.playBtn) this.playBtn.innerHTML = `${ICON.play} ${esc(this.t('Oynat'))}`;
  }

  resize() {
    if (!this.renderer) return false;
    const r = this.canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    if (this.size?.[0] === w && this.size?.[1] === h) return false;
    this.size = [w, h];
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    return true;
  }

  kick() {
    if (this.raf || !this.renderer || !this.visible || document.hidden || !this.el.isConnected) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(() => this.loop());
  }

  loop() {
    this.raf = 0;
    if (!this.renderer || !this.visible || document.hidden || !this.el.isConnected) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.resize()) {
      this.applyCam(this.lastCam ?? 'all', true);
      this.dirty = true;
    }
    let busy = false;
    // kamera geçişi
    if (this.camTween) {
      const tw = this.camTween;
      tw.k = Math.min(1, tw.k + dt / 0.9);
      const e = ease(tw.k);
      this.controls.target.lerpVectors(tw.t0, tw.t1, e);
      this.camera.position.lerpVectors(tw.p0, tw.p1, e);
      if (tw.k >= 1) this.camTween = null;
      busy = true;
    }
    this.controls.update();
    // problar
    if (this.probeGoal && this.probeNow) {
      let moved = false;
      this.probeGoal.forEach((g, k) => {
        const cur = this.probeNow[k];
        const d = cur.distanceTo(g.p);
        if (d > 0.005) {
          // havadan geçerek: hedefe yaklaşırken yüksekte kal
          const step = Math.min(1, dt * 4.5);
          cur.lerp(g.p, step);
          moved = true;
        } else cur.copy(g.p);
        this.placeProbe(k, cur, g.lie, d);
      });
      if (moved || !this.leads[0]) {
        this.updateLeads();
        busy = busy || moved;
      }
    }
    // alet
    if (this.tool && this.toolGoal) {
      const d = this.toolNow.distanceTo(this.toolGoal);
      if (d > 0.005) {
        this.toolNow.lerp(this.toolGoal, Math.min(1, dt * 4));
        busy = true;
      }
      this.tool.position.copy(this.toolNow);
      // havya/sıcak hava küçük hareket
      if (['iron', 'hotair', 'brush', 'flux', 'wick'].includes(this.toolKind)) {
        const w = Math.sin(now / 260) * (this.toolKind === 'hotair' ? 0.25 : this.toolKind === 'brush' ? 0.3 : 0.04);
        this.tool.position.x += this.toolKind === 'brush' ? w : 0;
        this.tool.position.z += this.toolKind === 'hotair' ? w : 0;
        this.tool.position.y += this.toolKind === 'iron' || this.toolKind === 'wick' ? Math.abs(w) : 0;
        busy = true;
      }
    }
    // düşen yeni parça, dönen fan/motor
    for (const g of this.comps?.values() || []) {
      if (g.userData.drop > 0) {
        g.userData.drop = Math.max(0, g.userData.drop - dt * 1.6);
        g.position.y = ease(g.userData.drop) * 3;
        busy = true;
      } else if (g.position.y !== 0 && !g.userData.absolute) g.position.y = 0;
      if (g.userData.tick && this.env?.run) {
        g.userData.tick(dt, this.env, g.userData.st);
        busy = true;
      }
    }
    // vurgu halkaları nabız
    if (this.markRings.children.length) {
      const k = 0.55 + 0.4 * Math.sin(now / 300);
      for (const r of this.markRings.children) r.material.opacity = k;
      busy = true;
    }
    if (this.heat.visible) {
      const s = 5.5 + Math.sin(now / 400) * 0.4;
      this.heat.scale.set(s, s, 1);
      busy = true;
    }
    this.renderer.render(this.scene, this.camera);
    this.placeLabels();
    this.dirty = false;
    if (busy || this.dirty || this.controls.enableDamping) {
      // sönümleme bitene kadar birkaç kare daha
      if (busy) this.idle = 0;
      else this.idle = (this.idle || 0) + 1;
      if (this.idle < 30) this.raf = requestAnimationFrame(() => this.loop());
    }
  }

  placeProbe(k, tip, lie, dist) {
    const p = this.probes[k];
    p.position.copy(tip);
    if (lie) {
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(k ? -0.15 : 0.15, 0, -1).normalize());
      p.position.y += 0.3;
    } else {
      // gövde meter tarafına ve kameraya doğru eğik; yüksekte gelirken daha dik
      const toMeter = this.meter.position.clone().sub(tip).setY(0).normalize();
      const dir = new THREE.Vector3(toMeter.x * 0.55 + (k ? -0.25 : 0.25), 1, toMeter.z * 0.3 + 0.55).normalize();
      p.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      if (dist > 0.3) p.position.y += Math.min(3, dist * 0.6);
    }
  }

  updateLeads() {
    for (let k = 0; k < 2; k++) {
      const p = this.probes[k];
      const tail = p.userData.tail.clone().applyQuaternion(p.quaternion).add(p.position);
      const jack = (k ? this.meter.userData.jacks.com : this.meter.userData.jacks.v).clone().applyMatrix4(this.meter.matrixWorld);
      this.meter.updateMatrixWorld();
      const mid = tail.clone().lerp(jack, 0.5);
      mid.y = Math.max(0.15, Math.min(tail.y, jack.y) - 1.5);
      const pts = [jack, jack.clone().add(new THREE.Vector3(0, 0.8, 0.8)), mid, tail.clone().add(new THREE.Vector3(0, 0.6, 0)).lerp(mid, 0.3), tail];
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.09, 6, false);
      if (!this.leads[k]) {
        this.leads[k] = new THREE.Mesh(g, M(k ? 0x18181b : 0xdc2626, 0, 0.5));
        this.leads[k].castShadow = true;
        this.scene.add(this.leads[k]);
      } else {
        this.leads[k].geometry.dispose();
        this.leads[k].geometry = g;
      }
    }
  }

  placeLabels() {
    if (!this.markList?.length || !this.size) return;
    const [w, h] = this.size;
    const v = new THREE.Vector3();
    for (const m of this.markList) {
      v.copy(m.pos).project(this.camera);
      const on = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      m.el.style.display = on ? '' : 'none';
      if (on) m.el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -130%)`;
    }
  }

  dispose() {
    this.stop();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.io?.disconnect();
    document.removeEventListener('visibilitychange', this.onVis);
    this.clear();
    for (const l of this.leads || []) l?.geometry.dispose();
    this.pcbTexObj?.dispose();
    this.envTex?.dispose();
    this.controls?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
    this.el.remove();
  }
}
