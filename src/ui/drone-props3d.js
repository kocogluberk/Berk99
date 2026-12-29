// Drone görevlerinin 3B parçaları: türbin, kanyon duvarı, tarla ve harita örtüsü, ışık izi, mesafe ışınları.
// Eksenler: x doğu, y yukarı, z güney (metre). Görev koordinatı (X, Y) → (x, −z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wmat, fbm, worldTier } from '../models/real/textures.js';
import { HEART_PTS, SPRAY, TURBINE } from '../drone/missions2.js';

const rand = (seed) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};

// ------------------------------------------------------------------ engeller
/** Türbin kanadı: kökte yuvarlak, uca doğru incelen ve burulan kesit. */
function bladeGeometry(L) {
  const secs = 14;
  const ring = 12;
  const pos = [];
  const idx = [];
  for (let i = 0; i <= secs; i++) {
    const k = i / secs;
    const chord = k < 0.12 ? 0.55 : 0.95 * (1 - (k - 0.12) * 0.82);
    const thick = k < 0.12 ? 0.5 : 0.26 * (1 - k * 0.75);
    const tw = (1 - k) * 0.28;
    for (let j = 0; j < ring; j++) {
      const a = (j / ring) * Math.PI * 2;
      const cx = (Math.cos(a) * chord) / 2 + (k > 0.12 ? chord * 0.18 : 0);
      const cz = (Math.sin(a) * thick) / 2;
      pos.push(cx * Math.cos(tw) - cz * Math.sin(tw), k * L, cx * Math.sin(tw) + cz * Math.cos(tw));
      if (i < secs) {
        const p = i * ring + j;
        const q = i * ring + ((j + 1) % ring);
        idx.push(p, p + ring, q, q, p + ring, q + ring);
      }
    }
  }
  const tip = pos.length / 3;
  pos.push(0, L, 0);
  for (let j = 0; j < ring; j++) idx.push(secs * ring + j, tip, secs * ring + ((j + 1) % ring));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Kaya duvarı: iç yüzü çarpışma çizgisinde, katmanlı ve pürüzlü taş kütle. */
function rockWall(o, inward) {
  const L = Math.hypot(o.x2 - o.x1, o.z2 - o.z1);
  const T = 1.6;
  const lo = worldTier() === 'low';
  const nx = Math.max(4, Math.round(L * (lo ? 1 : 2.2)));
  const ny = lo ? 6 : 16;
  const geo = new THREE.BoxGeometry(L + 1.1, o.h, T, nx, ny, 2);
  const p = geo.attributes.position;
  const col = [];
  const A = [new THREE.Color(0xb98a5e), new THREE.Color(0x8f6747), new THREE.Color(0xcfa478)];
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i) + o.h / 2;
    const z = p.getZ(i);
    const wx = o.x1 + ((x + L / 2) / L) * (o.x2 - o.x1);
    const wz = o.z1 + ((x + L / 2) / L) * (o.z2 - o.z1);
    const n = fbm(wx * 0.5 + 7, wz * 0.5 + y * 0.45, 8, 3, 31);
    const layer = Math.sin(y * 3.1 + n * 4) * 0.08;
    const out = z > 0 ? -Math.abs(n - 0.35) * 0.55 - Math.max(0, layer) : (n - 0.5) * 1.6; // iç yüz yalnız dışa doğru oyulur
    const top = y > o.h - 0.01 ? (n - 0.5) * 2.4 : 0;
    p.setXYZ(i, x, p.getY(i) + top, z + out);
    c.lerpColors(A[Math.floor(y * 1.3 + n * 3) % 2], A[2], n * 0.7);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  const m = new THREE.Mesh(geo, mt);
  const ang = Math.atan2(-(o.z2 - o.z1), o.x2 - o.x1);
  m.rotation.y = ang;
  const n = [-(o.z2 - o.z1) / L, (o.x2 - o.x1) / L]; // sağ el tarafı (x, z)
  const s = inward;
  m.position.set((o.x1 + o.x2) / 2 - (n[0] * s * T) / 2, o.h / 2 - 0.05, (o.z1 + o.z2) / 2 - (n[1] * s * T) / 2);
  if (s < 0) m.rotation.y += Math.PI;
  m.castShadow = m.receiveShadow = true;
  return m;
}

/** Yeni engel türleri (buildFlyWorld çağırır). walls: aynı görevdeki bütün duvarlar (iç yönü bulmak için). */
export function buildObstacle(o, all) {
  if (o.type === 'wall') {
    const W = all.filter((q) => q.type === 'wall');
    const half = W.length / 2;
    const i = W.indexOf(o);
    const q = W[(i + half) % W.length]; // karşı kıyıdaki parça
    const n = [-(o.z2 - o.z1), o.x2 - o.x1];
    const d = [(q.x1 + q.x2 - o.x1 - o.x2) / 2, (q.z1 + q.z2 - o.z1 - o.z2) / 2];
    return rockWall(o, Math.sign(n[0] * d[0] + n[1] * d[1]) || 1);
  }
  if (o.type !== 'capsule') return null;
  const a = new THREE.Vector3(...o.a);
  const b = new THREE.Vector3(...o.b);
  const L = a.distanceTo(b);
  const white = wmat('anodized', 0xf3f5f7, { rough: 0.45, metal: 0.05 });
  let m;
  if (o.style === 'tower') {
    m = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.6, o.r * 1.15, L, 28), white);
    m.position.set(o.a[0], L / 2, o.a[2]);
  } else if (o.style === 'nacelle') {
    m = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.7, L + 0.6, 3, 0.35), white);
    const spin = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 14), white);
    spin.scale.z = 1.2;
    spin.position.z = L / 2 + 0.7;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2010, emissiveIntensity: 3 }));
    lamp.position.set(0, 1, -L / 2 + 0.4);
    m.add(body, spin, lamp);
    m.position.copy(a).add(b).multiplyScalar(0.5);
  } else if (o.style === 'blade') {
    m = new THREE.Mesh(bladeGeometry(L), white);
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    // uçtaki kırmızı ikaz bantları
    for (const k of [0.8, 0.92]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.16), wmat('anodized', 0xd9342b, { rough: 0.45, metal: 0.05 }));
      r.position.set(0.06, L * k, 0);
      m.add(r);
    }
  } else {
    m = new THREE.Mesh(new THREE.CapsuleGeometry(o.r, L, 6, 16), white);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }
  m.traverse((q) => q.isMesh && (q.castShadow = q.receiveShadow = true));
  return m;
}

// ------------------------------------------------------------------ yerdeki renkli örtü
/** Izgara verisini (kapsama, doz) yere yarı saydam renk olarak serer. */
function gridOverlay(A, nx, ny, color, y = 0.05) {
  const data = new Uint8Array(nx * ny * 4);
  const tex = new THREE.DataTexture(data, nx, ny, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(A.X2 - A.X1, A.Y2 - A.Y1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set((A.X1 + A.X2) / 2, y, -(A.Y1 + A.Y2) / 2);
  m.renderOrder = 2;
  let rev = -1;
  const paint = (G) => {
    for (let i = 0; i < nx * ny; i++) {
      const c = color(G ? G.v[i] : 0);
      data.set(c, i * 4);
    }
    tex.needsUpdate = true;
  };
  paint(null);
  return {
    mesh: m,
    sync(G) {
      const r = G ? G.rev : -1;
      if (r === rev) return false;
      rev = r;
      paint(G);
      return true;
    },
  };
}

function areaFrame(A, color = 0xffffff) {
  const g = new THREE.BufferGeometry().setFromPoints([[A.X1, A.Y1], [A.X2, A.Y1], [A.X2, A.Y2], [A.X1, A.Y2], [A.X1, A.Y1]].map(([X, Y]) => new THREE.Vector3(X, 0.07, -Y)));
  return new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 }));
}

function survey(M) {
  const g = new THREE.Group();
  const A = M.area;
  // kazılmış toprak: alanın zemini ve birkaç açma çukuru
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(A.X2 - A.X1, A.Y2 - A.Y1), wmat('dirt', 0xb99a72, { rough: 0.98, repeat: [7, 5] }));
  soil.rotation.x = -Math.PI / 2;
  soil.position.set((A.X1 + A.X2) / 2, 0.02, -(A.Y1 + A.Y2) / 2);
  soil.receiveShadow = true;
  g.add(soil);
  const r = rand(4242);
  const dark = wmat('dirt', 0x6f5438, { rough: 1, repeat: [2, 2] });
  const stone = wmat('concrete', 0xb7ab98, { rough: 0.95 });
  for (let k = 0; k < 7; k++) {
    const w = 2 + r() * 2.2;
    const d = 1.6 + r() * 1.6;
    const x = A.X1 + 3 + r() * (A.X2 - A.X1 - 6);
    const z = -(A.Y1 + 3 + r() * (A.Y2 - A.Y1 - 6));
    const pit = new THREE.Mesh(new THREE.PlaneGeometry(w, d), dark);
    pit.rotation.x = -Math.PI / 2;
    pit.position.set(x, 0.03, z);
    pit.receiveShadow = true;
    g.add(pit);
    // çukurun kenarında duvar kalıntısı
    for (const [dx, dz, lw, ld] of [[0, d / 2, w, 0.25], [w / 2, 0, 0.25, d]]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.35, ld), stone);
      s.position.set(x + dx, 0.17, z + dz);
      s.castShadow = s.receiveShadow = true;
      g.add(s);
    }
  }
  const nx = A.X2 - A.X1;
  const ny = A.Y2 - A.Y1;
  const cover = gridOverlay(A, nx, ny, (v) => (v <= 0 ? [220, 60, 60, 60] : v < 3 ? [250, 204, 21, 120] : [34, 197, 94, 130]));
  g.add(cover.mesh, areaFrame(A));
  // son karenin çerçevesi ve kameradan köşelere giden görüş ışınları
  const shot = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 2 * 3), 3)), new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 }));
  shot.frustumCulled = false;
  shot.visible = false;
  g.add(shot);
  let n = -1;
  return {
    group: g,
    sync(run) {
      cover.sync(run?.map);
      const S = run?.shots || [];
      if (S.length === n) return;
      n = S.length;
      shot.visible = n > 0;
      if (!n) return;
      const p = S[n - 1];
      const c = Math.cos(p.yaw);
      const s = Math.sin(p.yaw);
      const P = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [p.X + i * p.a * c - j * p.b * s, 0.1, -(p.Y + i * p.a * s + j * p.b * c)]);
      const a = shot.geometry.attributes.position.array;
      const eye = [p.X, p.h, -p.Y];
      P.forEach((q, i) => {
        a.set([...q, ...P[(i + 1) % 4]], i * 6);
        a.set([...eye, ...q], 24 + i * 6);
      });
      shot.geometry.attributes.position.needsUpdate = true;
    },
  };
}

function farm(M) {
  const g = new THREE.Group();
  const A = M.area;
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(A.X2 - A.X1, A.Y2 - A.Y1), wmat('dirt', 0x7a5a3a, { rough: 1, repeat: [6, 3] }));
  soil.rotation.x = -Math.PI / 2;
  soil.position.set((A.X1 + A.X2) / 2, 0.02, -(A.Y1 + A.Y2) / 2);
  soil.receiveShadow = true;
  g.add(soil);
  // ekin sıraları: her öbek iki eğik yaprak konisi
  const lo = worldTier() === 'low';
  const dx = lo ? 0.9 : 0.5;
  const dy = 0.75;
  const nx = Math.floor((A.X2 - A.X1) / dx);
  const ny = Math.floor((A.Y2 - A.Y1) / dy);
  const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.17, 0.5, 5), wmat(null, 0xffffff, { rough: 0.85, envIntensity: 0.35 }), nx * ny);
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  const r = rand(991);
  let k = 0;
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      o.position.set(A.X1 + (i + 0.5) * dx + (r() - 0.5) * 0.12, 0.22, -(A.Y1 + (j + 0.5) * dy + (r() - 0.5) * 0.08));
      o.rotation.set((r() - 0.5) * 0.35, r() * 6.28, (r() - 0.5) * 0.35);
      o.scale.setScalar(0.75 + r() * 0.5);
      o.updateMatrix();
      im.setMatrixAt(k, o.matrix);
      c.setHSL(0.25 + r() * 0.05, 0.55, 0.2 + r() * 0.1);
      im.setColorAt(k++, c);
    }
  im.receiveShadow = true;
  im.castShadow = !lo;
  g.add(im);
  // doz haritası: az mavi, doğru yeşil, fazla turuncu
  const nX = A.X2 - A.X1;
  const nY = A.Y2 - A.Y1;
  const dose = gridOverlay(A, nX, nY, (v) => (v < 0.05 ? [0, 0, 0, 0] : v < SPRAY.lo ? [96, 165, 250, 150] : v <= SPRAY.hi ? [34, 197, 94, 165] : [249, 115, 22, 185]), 0.56);
  g.add(dose.mesh, areaFrame(A, 0xfde68a));
  // püskürtme bulutu
  const N = lo ? 140 : 320;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mist = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe6f4ff, map: GLOW(), size: 0.085, transparent: true, opacity: 0.8, depthWrite: false }));
  mist.frustumCulled = false;
  mist.visible = false;
  const D = Array.from({ length: N }, () => ({ u: r() - 0.5, k: r(), f: r() - 0.5 }));
  g.add(mist);
  return {
    group: g,
    live: true,
    sync(run, dt) {
      dose.sync(run?.dose);
      mist.visible = !!run?.spray.on && run.spray.left > 0 && !run.result;
      if (!mist.visible) return;
      const p = run.body.pos;
      const W = run.body.windNow();
      const w = SPRAY.width(p[1]) * 1.25;
      const yaw = run.fc.est.yaw;
      const tf = SPRAY.fall(p[1]);
      for (let i = 0; i < N; i++) {
        const q = D[i];
        q.k += dt / Math.max(0.2, tf);
        if (q.k > 1) q.k -= Math.floor(q.k);
        const s = q.u * w * (0.15 + 0.85 * q.k);
        const b = q.k * tf;
        pos[3 * i] = p[0] - Math.sin(yaw) * s + W[0] * b - run.body.vel[0] * b * 0.8 + q.f * 0.12;
        pos[3 * i + 1] = Math.max(0.1, p[1] - 0.06 - (p[1] - 0.1) * q.k);
        pos[3 * i + 2] = p[2] - Math.cos(yaw) * s + W[2] * b - run.body.vel[2] * b * 0.8 + q.f * 0.12;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ türbin denetim noktaları
function inspection() {
  const g = new THREE.Group();
  const T = TURBINE;
  const marks = [];
  for (const d of [0, 120, 240])
    for (const r of [4.5, 8.3]) {
      const a = ((T.a + d) * Math.PI) / 180;
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.05, 8, 36), new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.9 }));
      m.position.set(T.X + r * Math.cos(a), T.hub + r * Math.sin(a), -(T.Y - T.front) + 0.6);
      g.add(m);
      marks.push(m);
    }
  let n = -1;
  return {
    group: g,
    sync(run) {
      const s = run?.blades;
      if ((s?.size ?? 0) === n) return;
      n = s?.size ?? 0;
      marks.forEach((m, i) => m.material.color.set(s?.has(i) ? 0x22c55e : 0xffb020));
    },
  };
}

// ------------------------------------------------------------------ gece ve ışık izi
const GLOW = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,0.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = r;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
};

/** Sahneyi geceye çevirir: yıldızlı gök, ay ışığı, koyu sis. */
export function makeNight(scene) {
  scene.background = new THREE.Color(0x070b18);
  scene.environmentIntensity = 0.1;
  if (scene.fog) {
    scene.fog.color.set(0x070b18);
    scene.fog.near = 40;
    scene.fog.far = 150;
  }
  for (const o of scene.children) {
    if (o.isHemisphereLight) {
      o.intensity = 0.16;
      o.color.set(0x8fa8ff);
    } else if (o.isDirectionalLight) {
      o.intensity = 0.42;
      o.color.set(0xa9bcff);
    }
  }
  const N = 900;
  const r = rand(77);
  const P = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2;
    const e = Math.asin(0.05 + r() * 0.95);
    P.set([Math.cos(a) * Math.cos(e) * 180, Math.sin(e) * 180, Math.sin(a) * Math.cos(e) * 180], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false }));
  scene.add(stars);
}

function lightShow(M) {
  const g = new THREE.Group();
  const glow = GLOW();
  // hedef şekil: soluk kılavuz çizgisi
  const pts = [...HEART_PTS, HEART_PTS[0]].map(([X, h]) => new THREE.Vector3(X, h, -M.shape[0][1]));
  const guide = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0x6b7aa8, dashSize: 0.25, gapSize: 0.25, transparent: true, opacity: 0.55 }));
  guide.computeLineDistances();
  g.add(guide);
  const MAX = 3200;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX * 3);
  const col = new Float32Array(MAX * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setDrawRange(0, 0);
  const trail = new THREE.Points(geo, new THREE.PointsMaterial({ map: glow, size: 0.42, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  trail.frustumCulled = false;
  const led = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  led.scale.setScalar(0.9);
  const lamp = new THREE.PointLight(0xffffff, 0, 12, 1.6);
  g.add(trail, led, lamp);
  const c = new THREE.Color();
  let n = 0;
  let last = null;
  return {
    group: g,
    live: true,
    sync(run) {
      const L = run?.light || [];
      if (last !== run) [n, last] = [0, run];
      if (L.length !== n) {
        for (let i = n; i < Math.min(MAX, L.length); i++) {
          const p = L[i];
          pos.set([p.X, p.h, -p.Y], i * 3);
          c.setRGB(...p.c.map((v) => v / 255), THREE.SRGBColorSpace);
          col.set([c.r * 0.9, c.g * 0.9, c.b * 0.9], i * 3);
        }
        n = Math.min(MAX, L.length);
        geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
      }
      geo.setDrawRange(0, n);
      const on = run && !run.result && run.led.some((v) => v > 8);
      led.visible = !!on;
      lamp.intensity = on ? 14 : 0;
      if (on) {
        c.setRGB(...run.led.map((v) => v / 255), THREE.SRGBColorSpace);
        led.material.color.copy(c);
        lamp.color.copy(c);
        led.position.set(...run.body.pos);
        lamp.position.set(...run.body.pos);
      }
    },
  };
}

// ------------------------------------------------------------------ dağıtım
function delivery(M) {
  const g = new THREE.Group();
  const card = wmat('wood', 0xc49a63, { rough: 0.9 });
  const tape = new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.6 });
  const boxes = M.stops.map(([X, Y]) => {
    const b = new THREE.Group();
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.28, 0.32, 2, 0.015), card);
    m.position.y = 0.15;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.285, 0.05), tape);
    t.position.y = 0.15;
    b.add(m, t);
    b.position.set(X + 0.3, 0, -Y + 0.2);
    b.rotation.y = X * 1.7;
    b.visible = false;
    b.traverse((q) => q.isMesh && (q.castShadow = true));
    g.add(b);
    return b;
  });
  return {
    group: g,
    sync(run) {
      boxes.forEach((b, i) => (b.visible = !!run?.delivered.has(i)));
    },
  };
}

// ------------------------------------------------------------------ kanyon: zemin ve mesafe ışınları
function canyonProps(M) {
  const g = new THREE.Group();
  const sand = wmat('dirt', 0xc9a176, { rough: 1, repeat: [3, 2] });
  const P = M.canyon;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1];
    const [bx, by] = P[i];
    const L = Math.hypot(bx - ax, by - ay);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(L + 2.2, 5.6), sand);
    f.rotation.set(-Math.PI / 2, 0, Math.atan2(by - ay, bx - ax));
    f.position.set((ax + bx) / 2, 0.02 + i * 0.002, -(ay + by) / 2);
    f.receiveShadow = true;
    g.add(f);
  }
  const DEG = [90, 40, 0, -40, -90];
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(DEG.length * 6);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const beams = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xff5a36, transparent: true, opacity: 0.85 }));
  beams.frustumCulled = false;
  beams.visible = false;
  g.add(beams);
  return {
    group: g,
    live: true,
    sync(run) {
      const B = run?.body;
      beams.visible = !!B && !run.result && B.pos[1] > 0.5;
      if (!beams.visible) return;
      const R = B.R;
      B.R = { n: () => 0, u: () => 0.5 }; // çizim için ölçüm: simülasyonun rastgele dizisine dokunma
      const yaw = run.fc.est.yaw;
      DEG.forEach((d, i) => {
        const a = (-d * Math.PI) / 180;
        const r = B.rayFront(4, a);
        pos.set([B.pos[0], B.pos[1], B.pos[2], B.pos[0] + Math.cos(yaw + a) * r, B.pos[1], B.pos[2] - Math.sin(yaw + a) * r], i * 6);
      });
      B.R = R;
      geo.attributes.position.needsUpdate = true;
    },
  };
}

/** Görevin sahne parçaları: { group, sync(run, dt), live } ya da null. */
export function buildMissionProps(id, M) {
  if (id === 'harita') return survey(M);
  if (id === 'ilac') return farm(M);
  if (id === 'turbin') return inspection(M);
  if (id === 'gosteri') return lightShow(M);
  if (id === 'dagitim') return delivery(M);
  if (id === 'kanyon') return canyonProps(M);
  return null;
}

/** Uzaktan bakışta drone'un yerini gösteren, ekranda sabit boyda ok. */
export function dronePin() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  x.beginPath();
  x.moveTo(32, 62);
  x.lineTo(14, 32);
  x.lineTo(50, 32);
  x.closePath();
  x.fillStyle = '#ff7a1a';
  x.strokeStyle = '#ffffff';
  x.lineWidth = 5;
  x.stroke();
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, sizeAttenuation: false, depthTest: false, transparent: true, fog: false }));
  s.center.set(0.5, 0);
  s.scale.setScalar(0.035);
  s.renderOrder = 10;
  s.visible = false;
  return s;
}
