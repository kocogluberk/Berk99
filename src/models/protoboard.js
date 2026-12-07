// Lehimlenebilir kartların 3B modelleri: pertinaks (FR2), şeritli pertinaks, yeşil maskeli PCB kitleri ve eklemler.
// Sadeleştirme: gerçekte lehim kartın alt yüzüne yapılır; burada pedler ve eklemler üst yüzde, bacakların dibinde gösterilir.
import * as THREE from 'three';
import { mat, box, cyl } from './common.js';
import { protoLayout, PB_TOP, PB_PITCH } from '../parts/protoboard.js';
import { surfStd } from './real/surface.js';

const BOARD_T = 0.08;
const padGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.014, 18);
const holeGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10);
for (const geo of [padGeo, holeGeo]) geo.userData.shared = true; // sahne yeniden kurulurken dispose edilmesin
const holeMat = () => mat(0x1a1410, 0, 0.95);

// eklem geometrileri (birim hacim ölçeğinde)
const G = {
  good: (() => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      // içbükey "volkan": tabanda geniş, bacağa doğru incelen eğri
      pts.push(new THREE.Vector2(0.045 + 0.16 * (1 - t) ** 2, t * 0.17));
    }
    return new THREE.LatheGeometry(pts, 20);
  })(),
  little: new THREE.CylinderGeometry(0.1, 0.165, 0.045, 18),
  much: new THREE.SphereGeometry(0.21, 18, 12),
  cold: new THREE.IcosahedronGeometry(0.16, 1),
  burnt: new THREE.TorusGeometry(0.14, 0.035, 6, 16),
};
const M = {
  good: mat(0xd9dde2, 1, 0.14),
  little: mat(0xd2d6db, 1, 0.2),
  much: mat(0xcfd3d8, 1, 0.18),
  bridge: mat(0xcfd3d8, 1, 0.18),
  cold: mat(0x8e9196, 0.6, 0.85, { flatShading: true }),
  burnt: mat(0x2b2118, 0.2, 0.9),
};

const SHARED_M = new Set(Object.values(M));
const SHARED_G = new Set(Object.values(G));

function boardMats(kind) {
  if (kind === 'pcb') return { body: mat(0x166a3e, 0.05, 0.55), pad: mat(0xd5d8dc, 0.9, 0.3), edge: mat(0x0f4f2d, 0, 0.6) };
  return { body: mat(0xc69a5e, 0, 0.8), pad: mat(0xc9814a, 0.85, 0.32), edge: mat(0xa77c45, 0, 0.85) };
}

function build(c) {
  const L = protoLayout(c);
  const g = new THREE.Group();
  const m = boardMats(L.kind);
  const yTop = PB_TOP;
  const body = box(L.width, BOARD_T, L.depth, m.body, L.cx, yTop - BOARD_T / 2, L.cz);
  body.receiveShadow = true;
  g.add(body);
  // köşe ayakları (kart masadan yükselir)
  const foot = mat(0x9ca3af, 0.8, 0.35);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const f = cyl(0.09, 0.09, yTop - BOARD_T, foot, 10);
      f.position.set(L.cx + sx * (L.width / 2 - 0.18), (yTop - BOARD_T) / 2, L.cz + sz * (L.depth / 2 - 0.18));
      g.add(f);
    }

  // şeritler (stripboard)
  if (L.kind === 'strip') {
    const cuts = new Set(c.props.cuts || []);
    const stripMat = mat(0xc9814a, 0.85, 0.35);
    for (let r = 0; r < L.rows; r++) {
      const z = L.terms[L.idx(0, r)].z;
      g.add(box(L.width - 0.3, 0.008, 0.36, stripMat, L.cx, yTop + 0.004, z));
      for (let col = 0; col < L.cols; col++) {
        if (!cuts.has(L.idx(col, r))) continue;
        const cut = cyl(0.21, 0.21, 0.012, m.body, 16);
        cut.position.set(L.terms[L.idx(col, r)].x, yTop + 0.008, z);
        g.add(cut);
      }
    }
  }
  // bakır izler (PCB): maskenin altındaki izler açık yeşil görünür
  if (L.kind === 'pcb') {
    const traceMat = mat(0x34b06a, 0.1, 0.45);
    for (const net of L.nets) {
      const pts = chain(net.map((i) => L.terms[i]));
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1];
        const b = pts[k];
        // L biçimli iz: önce yatay, sonra dikey
        if (Math.abs(a.x - b.x) > 1e-6) g.add(box(Math.abs(a.x - b.x) + 0.13, 0.006, 0.13, traceMat, (a.x + b.x) / 2, yTop + 0.003, a.z));
        if (Math.abs(a.z - b.z) > 1e-6) g.add(box(0.13, 0.006, Math.abs(a.z - b.z) + 0.13, traceMat, b.x, yTop + 0.003, (a.z + b.z) / 2));
      }
    }
    const silk = silkscreen(L);
    silk.position.set(L.cx, yTop + 0.009, L.cz);
    g.add(silk);
  }

  // pedler (seçilebilir: instance = delik indeksi)
  const pads = new THREE.InstancedMesh(padGeo, m.pad, L.terms.length);
  const holes = new THREE.InstancedMesh(holeGeo, holeMat(), L.terms.length);
  const mx = new THREE.Matrix4();
  L.terms.forEach((t, i) => {
    mx.makeTranslation(t.x, yTop + 0.01, t.z);
    pads.setMatrixAt(i, mx);
    mx.makeTranslation(t.x, yTop + 0.012, t.z);
    holes.setMatrixAt(i, mx);
  });
  pads.name = 'holes';
  holes.name = 'holes';
  g.add(pads, holes);
  g.userData.holes = pads;
  g.userData.padMesh = pads;
  g.userData.layout = L;
  const joints = new THREE.Group();
  joints.name = 'joints';
  g.add(joints);
  g.userData.joints = joints;
  g.userData.jointMap = new Map();
  update(g, c);
  return g;
}

/** En yakın komşu sırasıyla zincir (izlerin çizimi için) */
function chain(pts) {
  const left = pts.slice(1);
  const out = [pts[0]];
  while (left.length) {
    const last = out[out.length - 1];
    let bi = 0;
    let bd = Infinity;
    left.forEach((p, i) => {
      const d = Math.abs(p.x - last.x) + Math.abs(p.z - last.z);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    out.push(left.splice(bi, 1)[0]);
  }
  return out;
}

/** Beyaz baskı: parça yerleri, referanslar, +/− pedleri, kart adı */
function silkscreen(L) {
  const k = L.kit;
  const S = 64; // piksel / birim
  const W = Math.ceil(L.width * S);
  const H = Math.ceil(L.depth * S);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d');
  const X = (x) => (x - L.cx + L.width / 2) * S;
  const Z = (z) => (z - L.cz + L.depth / 2) * S;
  ctx.strokeStyle = '#f1f5f0';
  ctx.fillStyle = '#f1f5f0';
  ctx.lineWidth = 3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px sans-serif';
  for (const fp of k.footprints) {
    const ps = fp.holes.map((h) => L.terms[h]);
    const xs = ps.map((p) => p.x);
    const zs = ps.map((p) => p.z);
    const pad = 0.28;
    const x0 = Math.min(...xs) - pad;
    const x1 = Math.max(...xs) + pad;
    const z0 = Math.min(...zs) - pad;
    const z1 = Math.max(...zs) + pad;
    ctx.strokeRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0));
    // 1. bacak işareti (LED anot / + / entegre 1. bacak)
    const p0 = ps[0];
    ctx.beginPath();
    ctx.arc(X(p0.x), Z(p0.z), 0.27 * S, 0, Math.PI * 2);
    ctx.stroke();
    const vertical = z1 - z0 > x1 - x0;
    const lx = vertical ? X(x1) + 24 : (X(x0) + X(x1)) / 2;
    const lz = vertical ? (Z(z0) + Z(z1)) / 2 : Z(z0) - 14;
    ctx.fillText(fp.ref, lx, lz);
    if (fp.type === 'led' || fp.type === 'electrolytic') ctx.fillText('+', X(p0.x) + (vertical ? -22 : 0), Z(p0.z) + (vertical ? 0 : 22));
  }
  ctx.font = 'bold 26px sans-serif';
  for (const p of k.pads) {
    const t = L.terms[p.hole];
    ctx.fillText(p.name, X(t.x) + 24, Z(t.z));
  }
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${k.title} · Arcyra`, W - 10, H - 12);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(L.width, L.depth), surfStd({ map: tex, transparent: true, depthWrite: false, roughness: 0.65, metalness: 0, surf: 'ink' }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.raycast = () => {};
  return mesh;
}

const stampOf = (j) => `${j.q}|${Math.round(j.v * 10)}|${j.to ?? ''}|${j.lifted ? 1 : 0}|${Math.round(Math.min(j.Tp, 400) / 40)}`;

/** Eklem modellerini props.joints ile eşitle (yalnız değişen eklemler yeniden kurulur) */
function update(obj, c) {
  const ud = obj.userData;
  const L = ud.layout;
  const js = c.props.joints || {};
  const map = ud.jointMap;
  const drop = (mesh) => {
    mesh.traverse((o) => {
      if (o.material && !SHARED_M.has(o.material)) o.material.dispose();
      if (o.geometry && !SHARED_G.has(o.geometry)) o.geometry.dispose();
    });
    ud.joints.remove(mesh);
  };
  for (const [h, rec] of map) {
    if (js[h]) continue;
    drop(rec.mesh);
    map.delete(h);
  }
  for (const [hs, j] of Object.entries(js)) {
    const h = +hs;
    if (!L.terms[h] || !j || typeof j !== 'object') continue;
    const st = stampOf(j);
    const rec = map.get(h);
    if (rec && rec.st === st) continue;
    if (rec) drop(rec.mesh);
    const mesh = jointMesh(j, L.terms[h], L.terms[j.to], obj.userData.layout.kind);
    if (!mesh) {
      map.delete(h);
      continue;
    }
    mesh.traverse((o) => {
      o.userData.compId = c.id;
      o.userData.hole = h;
      o.name = 'joint';
    });
    ud.joints.add(mesh);
    map.set(h, { st, mesh });
  }
}

function jointMesh(j, t, toT) {
  const y = PB_TOP + 0.017;
  const q = j.q;
  const hot = Math.max(j.Tp, j.Tl);
  let mesh;
  if (j.lifted) {
    mesh = new THREE.Mesh(G.burnt, M.burnt);
    mesh.rotation.x = Math.PI / 2 - 0.25;
    mesh.position.set(t.x, y + 0.05, t.z);
  } else if (j.v < 0.05) return null;
  else if (q === 'cold') {
    mesh = new THREE.Mesh(G.cold, M.cold);
    const s = 0.7 + 0.35 * Math.cbrt(j.v);
    mesh.scale.set(s, s * 0.75, s);
    mesh.position.set(t.x, y + 0.09 * s, t.z);
  } else if (q === 'bridge' && toT) {
    const grp = new THREE.Group();
    const dx = toT.x - t.x;
    const dz = toT.z - t.z;
    const len = Math.hypot(dx, dz);
    const cap = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, len, 6, 12), M.bridge);
    cap.rotation.z = Math.PI / 2;
    const holder = new THREE.Group();
    holder.add(cap);
    holder.rotation.y = -Math.atan2(dz, dx);
    holder.position.set(t.x + dx / 2, y + 0.07, t.z + dz / 2);
    holder.scale.y = 0.6;
    grp.add(holder);
    mesh = grp;
  } else if (q === 'much' || q === 'bridge') {
    mesh = new THREE.Mesh(G.much, M.much);
    const s = Math.min(1.35, Math.cbrt(j.v / 1.6));
    mesh.scale.set(s, s * 0.85, s);
    mesh.position.set(t.x, y + 0.13 * s, t.z);
  } else if (q === 'little' || j.wet < 0.6) {
    mesh = new THREE.Mesh(G.little, j.wet < 0.6 ? M.cold : M.little);
    mesh.position.set(t.x, y + 0.02, t.z);
  } else {
    mesh = new THREE.Mesh(G.good, M.good);
    const s = Math.min(1.25, 0.8 + 0.25 * j.v);
    mesh.scale.set(s, s, s);
    mesh.position.set(t.x, y, t.z);
  }
  // sıcak eklem: kızıllık (erimiş lehim parlak, ped sıcak)
  if (hot > 120 && mesh.isMesh) {
    const k = Math.min(1, (hot - 120) / 260);
    mesh.material = mesh.material.clone();
    mesh.material.emissive = new THREE.Color(0xff5a1a);
    mesh.material.emissiveIntensity = 0.5 * k;
  }
  return mesh;
}

export const MODELS = {
  perfboard: { build, update: (obj, c) => update(obj, c) },
  stripboard: { build, update: (obj, c) => update(obj, c) },
  pcbkit: { build, update: (obj, c) => update(obj, c) },
};
export { PB_PITCH };
