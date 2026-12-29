// Görev pistlerinin 3B parçaları: trafik ışığı, istasyon levhası, mum, itilen kutu, yaya, kalem izi, masa üstü.
// buildTaskProps(world) → { group, sync(world, now) → bool, ink } ; taskFloor(...) zemin tuvaline basılan işaretler.
// Robotun görev donanımı (alev sensörü, fan, kalem, kepçe): buildTaskGear(add, g, o).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wmat, boxUV, worldTier } from '../models/real/textures.js';
import { lightState } from '../robot/tasks.js';

const TAU = Math.PI * 2;
const LAMP = { red: 0xff3b30, yellow: 0xffc31f, green: 0x2fd36b };
const OFF = { red: 0x3a1210, yellow: 0x3a2c0c, green: 0x0e3018 };

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- zemin baskısı

/** Zemin tuvali: kâğıt + kesikli şablon, mavi rota, cetvel, istasyon numaraları, ızgara koordinatları, hücre adları. */
export function taskFloor(g, track, X, Z, k) {
  const text = (s, x, z, px, color, { bold = true, align = 'center', rot = 0 } = {}) => {
    g.save();
    g.translate(X(x), Z(z));
    if (rot) g.rotate(rot);
    g.fillStyle = color;
    g.font = `${bold ? 'bold ' : ''}${px * k}px sans-serif`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillText(s, 0, 0);
    g.restore();
  };
  if (track.paper) {
    // resim kâğıdı: açık renk, kenarı bantlı
    g.fillStyle = '#fbfaf5';
    g.fillRect(X(-72), Z(-84), 144 * k, 168 * k);
    g.strokeStyle = 'rgba(30,41,59,0.25)';
    g.lineWidth = 0.6 * k;
    g.strokeRect(X(-72), Z(-84), 144 * k, 168 * k);
    g.fillStyle = 'rgba(214,190,120,0.75)';
    for (const [x, z, a] of [[-72, -84, -0.8], [72, -84, 0.8], [-72, 84, 0.8], [72, 84, -0.8]]) {
      g.save();
      g.translate(X(x), Z(z));
      g.rotate(a);
      g.fillRect(-7 * k, -2 * k, 14 * k, 4 * k);
      g.restore();
    }
  }
  if (track.template) {
    g.strokeStyle = 'rgba(37,99,235,0.6)';
    g.lineWidth = 0.9 * k;
    g.setLineDash([3 * k, 3 * k]);
    for (const L of track.template) {
      g.beginPath();
      L.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.stroke();
    }
    g.setLineDash([]);
  }
  if (track.path) {
    g.strokeStyle = 'rgba(37,99,235,0.28)';
    g.lineWidth = 9 * k;
    g.lineCap = g.lineJoin = 'round';
    const draw = () => {
      g.beginPath();
      track.path.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
      g.stroke();
    };
    draw();
    g.strokeStyle = '#2563eb';
    g.lineWidth = 0.9 * k;
    draw();
    // yön okları
    g.fillStyle = '#1d4ed8';
    for (let i = 12; i < track.path.length - 4; i += 14) {
      const [x, z] = track.path[i];
      const [x2, z2] = track.path[i + 1];
      g.save();
      g.translate(X(x), Z(z));
      g.rotate(Math.atan2(z2 - z, x2 - x));
      g.beginPath();
      g.moveTo(3.2 * k, 0);
      g.lineTo(-2 * k, -2.4 * k);
      g.lineTo(-2 * k, 2.4 * k);
      g.closePath();
      g.fill();
      g.restore();
    }
  }
  if (track.ruler) {
    const { x0, x1 } = track.ruler;
    const z0 = 22;
    g.fillStyle = '#fde68a';
    g.fillRect(X(x0 - 3), Z(z0 - 3), (x1 - x0 + 6) * k, 11 * k);
    g.strokeStyle = '#1f2937';
    for (let i = 0; i <= x1 - x0; i++) {
      const big = i % 10 === 0;
      g.lineWidth = (big ? 0.5 : 0.22) * k;
      g.beginPath();
      g.moveTo(X(x0 + i), Z(z0 - 3));
      g.lineTo(X(x0 + i), Z(z0 - 3 + (big ? 4 : i % 5 === 0 ? 3 : 1.8)));
      g.stroke();
      if (i % 20 === 0) text(String(i), x0 + i, z0 + 4.6, 4.2, '#1f2937');
    }
  }
  if (track.stopAt) {
    const { x, tol } = track.stopAt;
    const hh = track.size.h / 2 - 8;
    g.fillStyle = 'rgba(34,197,94,0.35)';
    g.fillRect(X(x - tol), Z(-hh), 2 * tol * k, 2 * hh * k);
    g.fillStyle = '#15803d';
    g.fillRect(X(x - 0.4), Z(-hh), 0.8 * k, 2 * hh * k);
    text('DUR', x + 12, -hh + 8, 7, '#15803d');
  }
  if (track.dohyo) {
    g.strokeStyle = 'rgba(37,99,235,0.35)';
    g.lineWidth = 0.6 * k;
    g.setLineDash([2.5 * k, 2.5 * k]);
    for (const r of [track.dohyo / 2, track.dohyo + 12]) {
      g.beginPath();
      g.arc(X(0), Z(0), r * k, 0, TAU);
      g.stroke();
    }
    g.setLineDash([]);
  }
  for (const L of track.lights || []) {
    // ışıklı panelin çerçevesi ve dur çizgisi
    g.fillStyle = '#475569';
    g.fillRect(X(L.x - L.w / 2 - 1), Z(L.z - L.h / 2 - 1), (L.w + 2) * k, (L.h + 2) * k);
    g.fillStyle = '#ffffff';
    const e = L.w / 2 + 2.4;
    g.fillRect(X(L.x + L.dx * e - 0.8), Z(L.z - L.h / 2 - 1), 1.6 * k, (L.h + 2) * k);
  }
  for (const s of track.stations || []) {
    // çizginin iç yanında numaralı daire
    const [ix, iz] = [s.dz ? -Math.sign(s.x) : 0, s.dx ? -Math.sign(s.z) : 0];
    const x = s.x + ix * 19;
    const z = s.z + iz * 19;
    g.fillStyle = '#0f766e';
    g.beginPath();
    g.arc(X(x), Z(z), 7.5 * k, 0, TAU);
    g.fill();
    text(String(s.n), x, z + 0.3, 9.5, '#ffffff');
    if (s.label) text(s.label, x, z + iz * 13 + (iz ? 0 : 13), 6, '#0f766e');
  }
  if (track.id === 'izgara') {
    for (let c = 0; c < 5; c++)
      for (let r = 0; r < 4; r++) if (!(track.checks || []).some((q) => Math.hypot(q.x - (-80 + c * 40), q.z - (60 - r * 40)) < 1)) text(`${c},${r}`, -80 + c * 40 + 8, 60 - r * 40 - 7, 5.2, 'rgba(30,41,59,0.6)', { bold: false });
  }
  if (track.cells) {
    const s = track.size.w / track.cells;
    for (let c = 0; c < track.cells; c++)
      for (let r = 0; r < track.cells; r++) text(`${c},${r}`, -track.size.w / 2 + (c + 0.5) * s, track.size.h / 2 - (r + 0.5) * s + s * 0.34, 4.4, 'rgba(70,45,15,0.42)', { bold: false });
  }
}

// ---------------------------------------------------------------- sahne parçaları

function trafficLight(L) {
  const g = new THREE.Group();
  const steel = wmat('brushed', 0x7d8590, { metal: 0.8, rough: 0.4 });
  const body = wmat('plastic', 0x17191d, { rough: 0.5 });
  g.add(mesh(new THREE.CylinderGeometry(3.6, 4, 1.2, 28), body, 0, 0.6, 0), mesh(new THREE.CylinderGeometry(0.7, 0.7, 24, 14), steel, 0, 12, 0));
  g.add(mesh(new RoundedBoxGeometry(4.6, 13.4, 5.2, 3, 0.8), body, 0, 29, 0));
  const lamps = {};
  ['red', 'yellow', 'green'].forEach((c, i) => {
    const y = 33.2 - i * 4.2;
    const m = new THREE.MeshStandardMaterial({ color: OFF[c], emissive: 0x000000, roughness: 0.25 });
    const lens = mesh(new THREE.SphereGeometry(1.7, 22, 12, 0, TAU, 0, Math.PI / 2), m, -2.2, y, 0);
    lens.rotation.z = Math.PI / 2;
    lens.scale.y = 0.55;
    // güneşlik
    const hood = mesh(new THREE.CylinderGeometry(2, 2, 2.4, 22, 1, true, 0, Math.PI), body, -3.2, y, 0);
    hood.rotation.z = Math.PI / 2;
    hood.rotation.x = Math.PI / 2;
    hood.material = body;
    g.add(lens, hood);
    lamps[c] = m;
  });
  // robot +dx yönünden gelir: lambalar gelen robota (−dx) bakar; direk çizginin dış yanında
  const out = L.dx ? Math.sign(L.z) || 1 : Math.sign(L.x) || 1;
  g.position.set(L.x + (L.dx ? L.dx * (L.w / 2 + 4) : out * 21), 0, L.z + (L.dx ? out * 21 : L.dz * (L.h / 2 + 4)));
  g.rotation.y = -Math.atan2(L.dz, L.dx);
  // zemindeki ışıklı panel (renk sensörü bunu görür)
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.h), new THREE.MeshBasicMaterial({ color: LAMP.green, toneMapped: false }));
  panel.rotation.x = -Math.PI / 2;
  panel.position.set(L.x, 0.16, L.z);
  return { g, panel, lamps, last: null };
}

function candle() {
  const g = new THREE.Group();
  const wax = wmat(null, 0xf4ead2, { rough: 0.45 });
  g.add(mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.7, 28), wmat('brushed', 0xb9bec6, { metal: 0.85, rough: 0.35 }), 0, 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(2.8, 3, 11, 26), wax, 0, 6.2, 0));
  g.add(mesh(new THREE.TorusGeometry(2.4, 0.42, 8, 26).rotateX(Math.PI / 2), wax, 0, 11.7, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 8), wmat(null, 0x1c1917, { rough: 0.9 }), 0, 12.4, 0));
  const fl = new THREE.Group();
  fl.position.y = 13.2;
  const teardrop = (r, h) => {
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      pts.push(new THREE.Vector2(r * Math.sin(Math.PI * Math.pow(u, 0.62)) * (1 - u * 0.25), u * h));
    }
    return new THREE.LatheGeometry(pts, 18);
  };
  const outer = new THREE.Mesh(teardrop(1.5, 6.4), new THREE.MeshBasicMaterial({ color: 0xff8a1f, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }));
  const inner = new THREE.Mesh(teardrop(0.85, 4.2), new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
  fl.add(outer, inner);
  g.add(fl);
  let light = null;
  if (worldTier() !== 'low') {
    light = new THREE.PointLight(0xffa54a, 900, 90, 2);
    light.position.y = 17;
    g.add(light);
  }
  return { g, fl, light };
}

function pedestrian() {
  // tahta maket yaya: gövde + baş + kaide
  const g = new THREE.Group();
  const coat = wmat('fabric', 0xd9662b, { rough: 0.85, repeat: 2 });
  g.add(mesh(new THREE.CylinderGeometry(4, 4.2, 0.8, 26), wmat('plastic', 0x24272d, { rough: 0.5 }), 0, 0.4, 0));
  for (const s of [-1, 1]) g.add(mesh(new THREE.CapsuleGeometry(1, 6, 6, 12), wmat('fabric', 0x334155, { rough: 0.9, repeat: 2 }), 0, 4.6, s * 1.3));
  g.add(mesh(new THREE.CapsuleGeometry(2.4, 5, 8, 16), coat, 0, 12, 0));
  for (const s of [-1, 1]) {
    const arm = mesh(new THREE.CapsuleGeometry(0.75, 5.4, 6, 10), coat, 0, 12, s * 3);
    arm.rotation.x = -s * 0.18;
    g.add(arm);
  }
  g.add(mesh(new THREE.SphereGeometry(2.1, 22, 16), wmat(null, 0xe3b48f, { rough: 0.6 }), 0, 19, 0));
  g.add(mesh(new THREE.SphereGeometry(2.2, 22, 12, 0, TAU, 0, Math.PI * 0.45), wmat(null, 0x3b2a1e, { rough: 0.8 }), -0.15, 19.25, 0));
  return g;
}

export function buildTaskProps(world) {
  const tr = world.track;
  const group = new THREE.Group();
  const lights = (tr.lights || []).map((L) => {
    const t = trafficLight(L);
    t.L = L;
    group.add(t.g, t.panel);
    return t;
  });
  const candles = (world.flames || []).map((f) => {
    const c = candle();
    c.g.position.set(f.x, 0, f.z);
    group.add(c.g);
    return c;
  });
  const colors = [0xc2703d, 0x3f7fb5, 0x4f9a5f, 0xcaa23a, 0x9a4f86, 0xb8463f];
  const pucks = (world.pucks || []).map((p, i) => {
    const m = mesh(boxUV(new RoundedBoxGeometry(6, 6, 6, 2, 0.5), 14), wmat('wood', colors[i % colors.length], { rough: 0.55 }), p.x, 3.05, p.z);
    m.rotation.y = i * 0.7;
    group.add(m);
    return m;
  });
  const posts = (world.posts || []).map((p) => {
    const m = pedestrian();
    m.position.set(p.x, 0, p.z);
    m.visible = !p.off;
    group.add(m);
    return m;
  });
  if (tr.table && !tr.furniture) {
    // masa tablasının kalın kenarı (tezgâhın ayakları ve alt rafı atölyeden gelir)
    const edge = mesh(boxUV(new RoundedBoxGeometry(tr.table.w, 3.4, tr.table.h, 2, 0.5), 50), wmat('wood', 0xb98a5a, { rough: 0.5 }), 0, -1.76, 0);
    group.add(edge);
  }
  // kalem izi: ayrı saydam tuval; yalnız yeni noktalar eklenir
  let ink = null;
  if (tr.template) {
    const k = 4;
    const cv = document.createElement('canvas');
    cv.width = tr.size.w * k;
    cv.height = tr.size.h * k;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(tr.size.w, tr.size.h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.12;
    group.add(m);
    ink = { cv, tex, k, n: 0, at: 0, i: 0, j: 0 };
  }

  const drawInk = (w) => {
    const total = w.ink.reduce((a, s) => a + s.pts.length, 0);
    if (total === ink.n) return;
    const g = ink.cv.getContext('2d');
    if (total < ink.n) {
      g.clearRect(0, 0, ink.cv.width, ink.cv.height);
      ink.i = ink.j = 0;
    }
    ink.n = total;
    g.strokeStyle = '#111827';
    g.lineWidth = 1.1 * ink.k;
    g.lineCap = g.lineJoin = 'round';
    const px = (p) => [(p[0] + tr.size.w / 2) * ink.k, (p[1] + tr.size.h / 2) * ink.k];
    for (; ink.i < w.ink.length; ink.i++, ink.j = 0) {
      const P = w.ink[ink.i].pts;
      if (P.length - 1 > ink.j) {
        g.beginPath();
        g.moveTo(...px(P[ink.j]));
        for (let q = ink.j + 1; q < P.length; q++) g.lineTo(...px(P[q]));
        g.stroke();
      }
      ink.j = Math.max(0, P.length - 1);
      if (ink.i === w.ink.length - 1) break;
    }
    ink.tex.needsUpdate = true;
  };

  return {
    group,
    /** Dünya durumunu yansıt. */
    sync(w) {
      for (const t of lights) {
        const s = lightState(t.L, w.stats.time);
        if (s === t.last) continue;
        t.last = s;
        t.panel.material.color.setHex(LAMP[s]);
        for (const c of ['red', 'yellow', 'green']) {
          t.lamps[c].color.setHex(c === s ? LAMP[c] : OFF[c]);
          t.lamps[c].emissive.setHex(c === s ? LAMP[c] : 0x000000);
          t.lamps[c].emissiveIntensity = c === s ? 1.6 : 0;
        }
      }
      candles.forEach((c, i) => {
        const f = w.flames[i];
        c.fl.visible = f.lit;
        if (c.light) c.light.intensity = f.lit ? 900 * (0.25 + 0.75 * f.heat) : 0;
      });
      pucks.forEach((m, i) => {
        const p = w.pucks[i];
        m.position.set(p.x, 3.05, p.z);
      });
      posts.forEach((m, i) => (m.visible = !w.posts[i].off));
      if (ink) drawInk(w);
    },
    /** Alev titremesi: sürekli çizim gerekiyorsa true. */
    tick(now, w) {
      let live = false;
      candles.forEach((c, i) => {
        const f = w.flames[i];
        if (!f?.lit) return;
        live = true;
        const n = Math.sin(now * 0.011 + i * 2.1) * 0.06 + Math.sin(now * 0.027 + i) * 0.05;
        const s = 0.35 + 0.65 * f.heat;
        c.fl.scale.set(s * (1 - n), s * (1 + 2 * n), s * (1 - n));
        // fan üflerken alev robottan öteye yatar
        const R = w.robot;
        const blow = w.act.fan && f.heat < 1 ? 0.7 : 0;
        const a = Math.atan2(f.z - R.z, f.x - R.x);
        c.fl.rotation.set(Math.sin(a) * blow, 0, -Math.cos(a) * blow);
      });
      return live;
    },
  };
}

// ---------------------------------------------------------------- robotun görev donanımı

/** Alev sensörleri, fan, kalem tutucu ve kutu kepçesi. Dönen: { fanRotor, pen } */
export function buildTaskGear(add, g, o) {
  const out = { fanRotor: null, pen: null };
  for (let i = 0; i < (o.flames || 0); i++) {
    // 5 mm siyah kızılötesi alıcı + küçük mavi kart; sensörler soldan sağa yelpaze gibi açılır
    const n = o.flames;
    const off = n === 1 ? 0 : ((i - (n - 1) / 2) * 50 * Math.PI) / 180 / Math.max(1, n - 1);
    const s = new THREE.Group();
    s.position.set(9.6, 5.9, n === 1 ? 0 : (i - (n - 1) / 2) * 6);
    s.rotation.y = -off;
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(3, 0.16, 1.5), wmat('pcb', 0x1d4fb8, { rough: 0.4 }));
    pcb.position.x = -1;
    const eye = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.5, 6, 14), wmat(null, 0x0c0c10, { rough: 0.12, clearcoat: 1 }));
    eye.rotation.z = Math.PI / 2;
    eye.position.set(1.05, 0.2, 0);
    s.add(pcb, eye);
    s.traverse((m) => m.isMesh && (m.castShadow = true));
    g.add(s);
  }
  if (o.fan) {
    // 60 mm fan: çerçeve + 7 kanat; ekseni ileri bakar
    const black = wmat('plastic', 0x1a1b1f, { rough: 0.45 });
    const x = 6.8;
    const y = 13.2;
    for (const sz of [-1, 1]) add(new THREE.BoxGeometry(1.6, 6, 0.35), black, x, y, sz * 2.85);
    for (const sy of [-1, 1]) add(new THREE.BoxGeometry(1.6, 0.35, 6), black, x, y + sy * 2.85, 0);
    const ring = add(new THREE.TorusGeometry(2.72, 0.16, 8, 36), black, x, y, 0);
    ring.rotation.y = Math.PI / 2;
    for (const sz of [-1, 1]) add(new THREE.CylinderGeometry(0.2, 0.2, 5, 8), wmat('brushed', 0xc9a44a, { metal: 0.9, rough: 0.35 }), x, 7.8, sz * 2.4);
    const rot = new THREE.Group();
    rot.position.set(x, y, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.1, 22), black);
    hub.rotation.z = Math.PI / 2;
    rot.add(hub);
    for (let i = 0; i < 7; i++) {
      const arm = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.75, 1.3), black);
      b.position.y = 1.7;
      b.rotation.y = 0.65;
      arm.rotation.x = (i / 7) * TAU;
      arm.add(b);
      rot.add(arm);
    }
    g.add(rot);
    out.fanRotor = rot;
  }
  if (o.pen) {
    // kalem iki tekerleğin tam ortasında: robot dönerken nokta kaymaz
    add(new THREE.CylinderGeometry(1.1, 1.1, 2.4, 20, 1, true), wmat('plastic', 0x2d3036, { rough: 0.5 }), 0, 6.6, 0);
    const servo = add(new THREE.BoxGeometry(2.3, 2.2, 1.2), wmat('plastic', 0x2f4fa8, { rough: 0.35 }), 0, 9, 2.4);
    servo.castShadow = true;
    const p = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 11, 18), wmat('plastic', 0x1f6f4a, { rough: 0.3 }));
    barrel.position.y = 7;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.12, 1.5, 16), wmat(null, 0x111827, { rough: 0.5 }));
    tip.position.y = 0.85;
    p.add(barrel, tip);
    p.traverse((m) => m.isMesh && (m.castShadow = true));
    g.add(p);
    out.pen = p;
  }
  if (o.scoop) {
    // V biçimli kepçe: kutu ortaya kayar
    for (const s of [-1, 1]) {
      const b = add(new RoundedBoxGeometry(8.6, 3.4, 0.4, 2, 0.15), wmat('brushed', 0xb5bcc4, { metal: 0.85, rough: 0.35 }), 11.6, 2.2, s * 5.4);
      b.rotation.y = -s * 0.75;
    }
  }
  return out;
}
