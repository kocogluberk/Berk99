// Drone atölyesi 3B yapıcıları: seçilen parçalardan gerçek ölçülü drone modeli ve uçuş alanı.
// Birimler metre; dünya ekseni three.js ile aynı (y yukarı, x doğu, z güney).
import * as THREE from 'three';
import { parts, defaultBatPos, balance } from '../drone/design.js';
import { motorLayout } from '../drone/dynamics.js';

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...o });

function labelTexture(text, { bg = '#f5c518', fg = '#111', w = 256, h = 96, font = 'bold 44px sans-serif' } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Stator yazısından (ör. '22×07 mm') çap ve yükseklik (mm). */
function statorSize(s) {
  const m = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(s || '');
  return m ? [parseFloat(m[1].replace(',', '.')), parseFloat(m[2].replace(',', '.'))] : [22, 7];
}

/** Pervane: kanatlar + dönerken görünen yarı saydam disk. */
function buildProp(p, front) {
  const D = p.d * 0.0254;
  const g = new THREE.Group();
  const col = front ? 0xff6a2b : 0x2b2f3a;
  const bladeMat = mat(col, { roughness: 0.45, transparent: true, opacity: 0.95 });
  const pitchAng = Math.atan((p.pitch * 0.0254) / (Math.PI * D * 0.7));
  for (let b = 0; b < p.blades; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(D / 2, 0.0012 + D * 0.004, D * 0.085), bladeMat);
    blade.position.x = D / 4;
    blade.rotation.x = pitchAng;
    const arm = new THREE.Group();
    arm.rotation.y = (b * Math.PI * 2) / p.blades;
    arm.add(blade);
    g.add(arm);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.05, D * 0.05, D * 0.05, 12), mat(col));
  g.add(hub);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(D / 2, 40),
    new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.001;
  return { g, blades: g, disc, D };
}

/**
 * Seçimden drone modeli. Dönüş: { group, props: [{ g, disc, dir }], spin(omega[], dt), dims }
 */
export function buildDroneModel(sel) {
  const P = parts(sel);
  const n = P.frame.arms;
  const L = P.frame.wheelbase / 2000;
  const layout = motorLayout(n, L);
  const root = new THREE.Group();
  const whoop = !!P.frame.duct;
  const big = P.frame.wheelbase >= 400;
  const carbon = mat(0x1b1d22, { roughness: 0.35, metalness: 0.3 });
  const frameMat = big ? mat(0xe9ecef, { roughness: 0.5 }) : whoop ? mat(0x3a7bd5, { roughness: 0.4, transparent: true, opacity: 0.85 }) : carbon;
  const plateT = big ? 0.0025 : 0.003;
  // merkez gövde
  const cw = Math.max(0.025, L * (big ? 0.5 : 0.42));
  const cd = Math.max(0.02, L * (big ? 0.5 : 0.3));
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(cw, plateT, cd), big ? mat(0x2d6a4f, { roughness: 0.5 }) : frameMat);
  root.add(bottom);
  if (!whoop) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.9, plateT, cd * 0.9), big ? mat(0x2d6a4f) : carbon);
    top.position.y = big ? 0.045 : 0.03;
    root.add(top);
    // ara parçalar (standoff)
    const so = new THREE.CylinderGeometry(0.0025, 0.0025, top.position.y, 6);
    const al = mat(0xc0392b, { metalness: 0.7, roughness: 0.3 });
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const c = new THREE.Mesh(so, al);
      c.position.set((sx * cw) / 2.4, top.position.y / 2, (sz * cd) / 2.4);
      root.add(c);
    }
  }
  // kollar + motorlar + pervaneler
  const [sd, sh] = statorSize(P.motor.stator);
  const bellR = (sd + 5) / 2000;
  const bellH = (sh + 9) / 1000;
  const motorMat = mat(0x30343c, { metalness: 0.8, roughness: 0.3 });
  const bellMat = mat(whoop ? 0x9aa3ad : 0x6c5ce7, { metalness: 0.8, roughness: 0.25 });
  const props = [];
  for (let i = 0; i < n; i++) {
    const { pos, dir } = layout[i];
    const front = pos[0] > 0;
    const ang = Math.atan2(pos[2], pos[0]);
    const armW = whoop ? 0.004 : Math.max(0.006, L * 0.11);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(L, big ? 0.012 : 0.004, armW), big ? mat(front ? 0xe74c3c : 0xf1f2f6, { roughness: 0.5 }) : frameMat);
    arm.position.set(pos[0] / 2, 0, pos[2] / 2);
    arm.rotation.y = -ang;
    root.add(arm);
    const mg = new THREE.Group();
    mg.position.set(pos[0], plateT, pos[2]);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(bellR * 0.95, bellR, bellH * 0.35, 18), motorMat);
    base.position.y = bellH * 0.17;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(bellR, bellR, bellH * 0.65, 18), bellMat);
    bell.position.y = bellH * 0.35 + bellH * 0.32;
    mg.add(base, bell);
    const pr = buildProp(P.prop, front);
    pr.g.position.y = bellH + 0.004;
    pr.disc.position.y = bellH + 0.004;
    mg.add(pr.g, pr.disc);
    if (whoop) {
      const ductMat = frameMat.clone();
      ductMat.side = THREE.DoubleSide;
      const duct = new THREE.Mesh(new THREE.CylinderGeometry(pr.D / 2 + 0.002, pr.D / 2 + 0.0015, 0.014, 36, 1, true), ductMat);
      duct.position.y = bellH * 0.55;
      const lip = new THREE.Mesh(new THREE.TorusGeometry(pr.D / 2 + 0.002, 0.0011, 6, 36), frameMat);
      lip.rotation.x = Math.PI / 2;
      lip.position.y = duct.position.y + 0.007;
      mg.add(duct, lip);
    }
    // iniş ayağı / motor altı tampon
    if (big) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), mat(0x222));
      leg.position.y = -0.045;
      mg.add(leg);
    }
    root.add(mg);
    props.push({ g: pr.g, disc: pr.disc, dir });
  }
  // pil
  const bw = P.battery.weight / 1000;
  const vol = bw / 2100;
  const k = Math.cbrt(vol / (1.9 * 1 * 0.62));
  const batt = new THREE.Mesh(
    new THREE.BoxGeometry(1.9 * k, 0.62 * k, 1 * k),
    [mat(0x111318), mat(0x111318), mat(0xf5c518, { map: labelTexture(`${P.battery.cells}S ${P.battery.mah}`) }), mat(0x111318), mat(0x222), mat(0x222)],
  );
  const topY = whoop ? 0.01 : big ? 0.047 : 0.032;
  const batTop = (sel.batPos || defaultBatPos(sel)) !== 'bottom';
  const bx = (+sel.batShift || 0) / 1000;
  if (!batTop) batt.position.set(bx, big ? -0.03 : -(0.008 + 0.31 * k), 0);
  else batt.position.set(bx, topY + 0.31 * k, 0);
  root.add(batt);
  // uçuş kartı yığını
  const fc = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.03), mat(0x0f5132, { roughness: 0.5 }));
  fc.position.y = big ? 0.02 : 0.015;
  root.add(fc);
  const ex = new Set(sel.extras || []);
  // kamera (ön, yukarı eğik)
  if (ex.has('cama') || ex.has('camw') || ex.has('o3')) {
    const cs = ex.has('camw') ? 0.012 : 0.019;
    const cam = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), mat(0x15171c));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(cs * 0.33, cs * 0.38, cs * 0.6, 16), mat(0x050505, { metalness: 0.6, roughness: 0.15 }));
    lens.rotation.z = -Math.PI / 2;
    lens.position.x = cs * 0.75;
    cam.add(body, lens);
    cam.position.set(cw / 2 - cs * 0.3, topY / 2 + cs * 0.2, 0);
    cam.rotation.z = (25 * Math.PI) / 180;
    root.add(cam);
  }
  if (ex.has('hd')) {
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.035), mat(0x2d3436));
    hd.position.set(0.0, topY + 0.6 * k + 0.02, 0);
    if (big) hd.position.set(cw / 2, 0.06, 0);
    root.add(hd);
  }
  if (ex.has('gimbal')) {
    const gb = new THREE.Group();
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.008), mat(0x333));
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.04), mat(0x222));
    cam.position.y = -0.03;
    gb.add(yoke, cam);
    gb.position.set(cw * 0.3, -0.05, 0);
    root.add(gb);
  }
  if (ex.has('gps')) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.06, 6), mat(0x444));
    mast.position.set(-cw * 0.3, topY + 0.03 + (big ? 0 : 0.6 * k), 0);
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 20), mat(0x1e272e, { roughness: 0.4 }));
    puck.position.set(-cw * 0.3, mast.position.y + 0.034, 0);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.012, 3), mat(0xffffff));
    arrow.rotation.z = -Math.PI / 2;
    arrow.position.set(-cw * 0.3 + 0.008, puck.position.y + 0.005, 0);
    root.add(mast, puck, arrow);
  }
  if (ex.has('lidar')) {
    const ld = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.008, 0.015), mat(0x0984e3));
    ld.position.set(0, -0.01, 0.01);
    root.add(ld);
  }
  if (ex.has('tof')) {
    // ön ToF: küçük kart + iki göz (verici/alıcı)
    const tof = new THREE.Group();
    tof.add(new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.018), mat(0x6c2bd9, { roughness: 0.6 })));
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.003, 10), mat(0x050505, { metalness: 0.5, roughness: 0.2 }));
      eye.rotation.z = Math.PI / 2;
      eye.position.set(0.003, 0, s * 0.0045);
      tof.add(eye);
    }
    tof.position.set(cw / 2 + 0.004, -0.004, 0);
    root.add(tof);
  }
  if (ex.has('rx')) {
    for (const s of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.05, 4), mat(0x111));
      ant.position.set(-cw / 2, topY, s * 0.01);
      ant.rotation.z = Math.PI / 4;
      ant.rotation.x = s * 0.4;
      root.add(ant);
    }
  }
  // yön LED'leri (ön yeşil, arka kırmızı)
  const ledG = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2ecc71 }));
  ledG.position.set(cw / 2 + 0.002, 0.004, 0);
  const ledR = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), new THREE.MeshBasicMaterial({ color: 0xe74c3c }));
  ledR.position.set(-cw / 2 - 0.002, 0.004, 0);
  root.add(ledG, ledR);
  // yük (teslimat)
  const payload = new THREE.Mesh(new THREE.BoxGeometry(L * 0.5, L * 0.35, L * 0.5), mat(0xb7791f, { roughness: 0.9 }));
  payload.position.y = -L * 0.3;
  payload.visible = false;
  root.add(payload);
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });
  // ağırlık merkezi işareti (yalnızca tasarım görünümünde gösterilir)
  const bal = balance(sel);
  const cg = new THREE.Group();
  const rr = Math.max(0.006, L * 0.07);
  const cgMats = [mat(0xfacc15, { roughness: 0.4, depthTest: false }), mat(0x111318, { roughness: 0.4, depthTest: false })];
  for (let q = 0; q < 4; q++) {
    const part = new THREE.Mesh(new THREE.SphereGeometry(rr, 16, 8, (q * Math.PI) / 2, Math.PI / 2), cgMats[q % 2]);
    cg.add(part);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(rr * 0.12, rr * 0.12, L * 1.2, 6), mat(0xfacc15, { transparent: true, opacity: 0.55, depthTest: false }));
  cg.add(pole);
  cg.position.set(bal.x / 1000, bal.z / 1000, 0);
  cg.traverse((o) => (o.renderOrder = 10));
  cg.visible = false;
  cg.name = 'cg';
  root.add(cg);
  const ang = new Array(n).fill(0);
  return {
    group: root,
    cg,
    props,
    payload,
    dims: { span: 2 * L + P.prop.d * 0.0254, L },
    /** omega (rad/s) ile pervaneleri döndür; hızlıysa bulanık disk. */
    spin(omega, dt) {
      for (let i = 0; i < props.length; i++) {
        const w = omega[i] || 0;
        const p = props[i];
        ang[i] += Math.min(w, 60) * dt * p.dir;
        p.g.rotation.y = ang[i];
        const blur = Math.min(1, w / 400);
        p.disc.material.opacity = 0.32 * blur;
        p.g.visible = blur < 0.85;
      }
    },
  };
}

// ---------------------------------------------------------------- uçuş alanı

function grassTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#5f8f3e';
  g.fillRect(0, 0, 256, 256);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) {
    const v = r();
    g.fillStyle = v < 0.5 ? `rgba(70,110,45,${0.25 + r() * 0.3})` : `rgba(140,175,90,${0.15 + r() * 0.25})`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 40);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function padTexture(kind, label) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  if (kind === 'photo') {
    // keşif hedefi: mavi-beyaz kare işaret + numara
    g.fillStyle = '#1e5bd8';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 128, 128);
    g.fillRect(128, 128, 128, 128);
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(128, 128, 62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = 'bold 84px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(label ?? '📷'), 128, 134);
  } else if (kind === 'drop') {
    g.fillStyle = 'rgba(245,197,24,0.85)';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#111';
    g.lineWidth = 14;
    g.strokeRect(10, 10, 236, 236);
    g.fillStyle = '#111';
    g.font = 'bold 110px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('📦', 128, 132);
  } else {
    g.fillStyle = kind === 'target' ? '#f4f4f4' : '#2d3436';
    g.beginPath();
    g.arc(128, 128, 126, 0, Math.PI * 2);
    g.fill();
    if (kind === 'target') {
      for (const [rr, col] of [[110, '#e74c3c'], [80, '#f4f4f4'], [50, '#e74c3c'], [20, '#f4f4f4']]) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(128, 128, rr, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      g.strokeStyle = '#f5c518';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(128, 128, 112, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#ffffff';
      g.font = 'bold 150px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('H', 128, 136);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Uçuş alanı: çim, ağaçlar, binalar, halkalar, pistler, rüzgâr çorabı.
 * obstacles: DroneBody engel listesi; pads: [{ X, Y, r, kind }].
 */
export function buildFlyWorld(obstacles = [], pads = [{ X: 0, Y: 0, r: 1, kind: 'home' }]) {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  g.add(ground);
  // toprak yol
  const path = new THREE.Mesh(new THREE.PlaneGeometry(60, 3), new THREE.MeshStandardMaterial({ color: 0xa08560, roughness: 1 }));
  path.rotation.x = -Math.PI / 2;
  path.position.set(10, 0.005, 5);
  path.receiveShadow = true;
  g.add(path);
  const rings = [];
  for (const o of obstacles) {
    if (o.type === 'tree') {
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, o.trunk + 0.5, 8), mat(0x6b4f2a, { roughness: 0.95 }));
      trunk.position.y = (o.trunk + 0.5) / 2;
      const leaf = mat(0x2f6b2f, { roughness: 0.9 });
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(o.r, (o.h - o.trunk) * 0.7, 10), leaf);
      c1.position.y = o.trunk + (o.h - o.trunk) * 0.35;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(o.r * 0.7, (o.h - o.trunk) * 0.55, 10), leaf);
      c2.position.y = o.trunk + (o.h - o.trunk) * 0.7;
      t.add(trunk, c1, c2);
      t.position.set(o.x, 0, o.z);
      t.traverse((m) => m.isMesh && (m.castShadow = true));
      g.add(t);
    } else if (o.type === 'box' && o.style === 'tower') {
      // kafes iletişim kulesi: dört ayak, çapraz kuşaklar, kırmızı-beyaz bantlar, tepede anten ve ikaz lambası
      const red = mat(0xd9342b, { roughness: 0.5, metalness: 0.4 });
      const white = mat(0xf1f5f9, { roughness: 0.5, metalness: 0.4 });
      const hw = o.w / 2 - 0.15;
      const hd = o.d / 2 - 0.15;
      const band = 2.5;
      for (let y = 0, i = 0; y < o.h; y += band, i++) {
        const hh = Math.min(band, o.h - y);
        for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, hh, 0.3), i % 2 ? white : red);
          leg.position.set(o.x + sx * hw, y + hh / 2, o.z + sz * hd);
          leg.castShadow = true;
          g.add(leg);
        }
        // yatay kuşak + çapraz
        for (const [ax, az, len, rot] of [[0, hd, o.w, 0], [0, -hd, o.w, 0], [hw, 0, o.d, Math.PI / 2], [-hw, 0, o.d, Math.PI / 2]]) {
          const r = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.12), white);
          r.position.set(o.x + ax, y + hh, o.z + az);
          r.rotation.y = rot;
          g.add(r);
          const dg = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(len, hh), 0.1, 0.1), i % 2 ? red : white);
          dg.position.set(o.x + ax, y + hh / 2, o.z + az);
          dg.rotation.set(0, rot, 0);
          dg.rotateZ(Math.atan2(hh, len) * (i % 2 ? 1 : -1));
          g.add(dg);
        }
      }
      // tepede çanak antenler ve ikaz lambası
      for (const [dx, dz, ry] of [[hw + 0.3, 0, -Math.PI / 2], [0, -hd - 0.3, 0], [-hw - 0.3, 0, Math.PI / 2]]) {
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.2, 0.35, 16), white);
        dish.rotation.set(Math.PI / 2, ry, 0, 'YXZ');
        dish.position.set(o.x + dx, o.h - 3, o.z + dz);
        g.add(dish);
      }
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3, 8), white);
      mast.position.set(o.x, o.h + 1.5, o.z);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2010, emissiveIntensity: 1.5 }));
      lamp.position.set(o.x, o.h + 3.1, o.z);
      g.add(mast, lamp);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(o.w + 1, 0.2, o.d + 1), mat(0x9ca3af, { roughness: 0.9 }));
      pad.position.set(o.x, 0.1, o.z);
      pad.receiveShadow = true;
      g.add(pad);
    } else if (o.type === 'box') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), mat(0xc8b8a0, { roughness: 0.85 }));
      b.position.set(o.x, o.h / 2, o.z);
      b.castShadow = b.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.3, 0.2, o.d + 0.3), mat(0x7f2f1f));
      roof.position.set(o.x, o.h + 0.1, o.z);
      roof.castShadow = true;
      g.add(b, roof);
    } else if (o.type === 'pipe') {
      // yerdeki boru hattı: sarı boru parçaları, eklem flanşları, başta vana
      const pm = mat(0xe0b020, { roughness: 0.5, metalness: 0.3 });
      const fm = mat(0x6b7280, { roughness: 0.5, metalness: 0.5 });
      for (let i = 1; i < o.pts.length; i++) {
        const [ax, ay] = o.pts[i - 1];
        const [bx, by] = o.pts[i];
        const L = Math.hypot(bx - ax, by - ay);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, L, 10), pm);
        seg.position.set((ax + bx) / 2, 0.18, -(ay + by) / 2);
        seg.rotation.set(Math.PI / 2, 0, 0);
        seg.rotation.order = 'YXZ';
        seg.rotation.y = Math.atan2(bx - ax, -(by - ay)) + Math.PI;
        seg.castShadow = true;
        g.add(seg);
      }
      for (const [X, Y] of o.pts) {
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.4, 12), fm);
        f.position.set(X, 0.18, -Y);
        g.add(f);
      }
      const [vx, vy] = o.pts[0];
      const valve = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.06, 8, 20), mat(0xdc2626));
      valve.rotation.x = -Math.PI / 2;
      valve.position.set(vx, 0.75, -vy);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 6), fm);
      stem.position.set(vx, 0.45, -vy);
      g.add(valve, stem);
    } else if (o.type === 'zone') {
      // uçuşa yasak bölge: yarı saydam kırmızı hacim, kenar çizgileri, zeminde çizgili alan ve ad etiketi
      const geo = new THREE.BoxGeometry(o.w, o.h, o.d);
      const vol = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
      vol.position.set(o.x, o.h / 2, o.z);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.7 }));
      edges.position.copy(vol.position);
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.d), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.25, depthWrite: false }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(o.x, 0.03, o.z);
      const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(`⛔ ${o.name}`, { bg: '#ef4444', fg: '#fff', w: 320, h: 80, font: 'bold 40px sans-serif' }) }));
      tag.scale.set(4, 1, 1);
      tag.position.set(o.x, o.h + 0.8, o.z);
      g.add(vol, edges, floor, tag);
    } else if (o.type === 'ring') {
      const ringM = new THREE.Mesh(new THREE.TorusGeometry(o.r, o.tube, 10, 48), mat(0xff7a1a, { roughness: 0.4, emissive: 0x401800 }));
      ringM.position.set(...o.c);
      ringM.lookAt(o.c[0] + o.n[0], o.c[1] + o.n[1], o.c[2] + o.n[2]);
      ringM.castShadow = true;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, o.c[1] - o.r, 6), mat(0x555));
      pole.position.set(o.c[0], (o.c[1] - o.r) / 2, o.c[2]);
      const num = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(String(o.id), { bg: '#ff7a1a', fg: '#fff', w: 96, h: 96, font: 'bold 64px sans-serif' }) }));
      num.scale.set(0.6, 0.6, 1);
      num.position.set(o.c[0], o.c[1] + o.r + 0.5, o.c[2]);
      g.add(ringM, pole, num);
      rings.push({ id: o.id, mesh: ringM });
    }
  }
  for (const p of pads) {
    const r = p.r || 1;
    const m = new THREE.Mesh(
      p.kind === 'drop' || p.kind === 'photo' ? new THREE.PlaneGeometry(2 * r, 2 * r) : new THREE.CircleGeometry(r, 48),
      new THREE.MeshStandardMaterial({ map: padTexture(p.kind, p.label), transparent: p.kind === 'drop', roughness: 0.8 }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(p.X, 0.012, -p.Y);
    m.receiveShadow = true;
    g.add(m);
  }
  // rüzgâr çorabı
  const ws = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4, 8), mat(0xdddddd, { metalness: 0.5 }));
  pole.position.y = 2;
  ws.add(pole);
  const sockPivot = new THREE.Group();
  sockPivot.position.y = 3.9;
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.8, side: THREE.DoubleSide });
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 1.4, 12, 1, true), sockMat);
  sock.rotation.z = -Math.PI / 2;
  sock.position.x = 0.7;
  sockPivot.add(sock);
  ws.add(sockPivot);
  ws.position.set(-5, 0, -5);
  ws.traverse((m) => m.isMesh && (m.castShadow = true));
  g.add(ws);
  // iz çizgisi
  const trailGeo = new THREE.BufferGeometry();
  const trailPos = new Float32Array(3 * 4000);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setDrawRange(0, 0);
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0x7cf3ff, transparent: true, opacity: 0.85 }));
  trail.frustumCulled = false;
  g.add(trail);
  let trailN = 0;
  return {
    group: g,
    rings,
    /** Rüzgâr çorabını yönlendir: rüzgâr dünya vektörü (m/s). */
    setWind(w) {
      const sp = Math.hypot(w[0], w[2]);
      sockPivot.rotation.y = Math.atan2(-w[2], w[0]);
      sockPivot.rotation.z = -Math.min(1, sp / 8) * 0 + (1 - Math.min(1, sp / 7)) * -1.2;
    },
    trailPush(p) {
      if (trailN >= 4000) {
        trailPos.copyWithin(0, 3 * 1000);
        trailN -= 1000;
      }
      trailPos[3 * trailN] = p[0];
      trailPos[3 * trailN + 1] = p[1];
      trailPos[3 * trailN + 2] = p[2];
      trailN++;
      trailGeo.setDrawRange(0, trailN);
      trailGeo.attributes.position.needsUpdate = true;
    },
    trailClear() {
      trailN = 0;
      trailGeo.setDrawRange(0, 0);
    },
    trail,
  };
}

/** Gökyüzü + ışıklar + sis. */
export function addSky(scene, coarse) {
  scene.background = new THREE.Color(0x9fc9ef);
  scene.fog = new THREE.Fog(0x9fc9ef, 60, 180);
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x4f6b3a, 0.9);
  const sun = new THREE.DirectionalLight(0xffffff, 2.0);
  sun.position.set(30, 50, 20);
  sun.castShadow = !coarse;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -40;
  sc.right = sc.top = 40;
  sc.near = 1;
  sc.far = 140;
  sun.shadow.bias = -0.0005;
  scene.add(hemi, sun, sun.target);
  return { hemi, sun };
}

/** Takip görevi için küçük kara aracı (üstünde turuncu iniş platformu); +X ileri. */
export function buildRover() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 1.0), mat(0x2b6cb0, { roughness: 0.5, metalness: 0.3 }));
  body.position.y = 0.45;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.9), mat(0x1e293b, { roughness: 0.2, metalness: 0.6 }));
  cab.position.set(0.45, 0.85, 0);
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 32), new THREE.MeshStandardMaterial({ map: padTexture('target'), roughness: 0.8 }));
  deck.position.set(-0.3, 0.7, 0);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), mat(0xdddddd));
  ant.position.set(0.55, 1.3, 0.3);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  led.position.set(0.55, 1.62, 0.3);
  g.add(body, cab, deck, ant, led);
  const wheels = [];
  for (const [x, z] of [[0.5, 0.55], [0.5, -0.55], [-0.5, 0.55], [-0.5, -0.55]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 18), mat(0x111111, { roughness: 0.9 }));
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.25, z);
    g.add(w);
    wheels.push(w);
  }
  g.traverse((m) => m.isMesh && (m.castShadow = true));
  return {
    group: g,
    /** X doğu, Y kuzey (m); heading: doğudan saat yönü tersine (rad); dist: alınan yol (m) */
    set(X, Y, heading, dist = 0) {
      g.position.set(X, 0, -Y);
      g.rotation.y = heading;
      for (const w of wheels) w.rotation.y = -dist / 0.25;
    },
  };
}

/** Arama-kurtarma: yerde yatan kazazede (turuncu mont) ve arama alanı çerçevesi. */
export function buildVictim() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.95), mat(0xff6a00, { roughness: 0.8 }));
  body.position.set(0, 0.12, 0);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.8), mat(0x1e3a5f, { roughness: 0.9 }));
  legs.position.set(0, 0.09, 0.85);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mat(0xe0b48a));
  head.position.set(0, 0.13, -0.62);
  g.add(body, legs, head);
  g.traverse((m) => m.isMesh && (m.castShadow = true));
  g.rotation.y = 0.6;
  g.visible = false;
  return g;
}

export function buildSearchArea({ x0, x1, y0, y1 }) {
  const pts = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
    [x0, y0],
  ].map(([X, Y]) => new THREE.Vector3(X, 0.03, -Y));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xffd23f, dashSize: 1.2, gapSize: 0.8 }));
  line.computeLineDistances();
  return line;
}

/** Askılı yük: karton paket + ip. set(dronePos, yükPos, bağlı mı) */
/** Paraşütlü ikmal paketi: kutu + kubbe + ipler. set(p, landed): konum (dünya). */
export function buildParcel() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.3), mat(0xffffff, { roughness: 0.8 }));
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.225, 0.08), mat(0xdc2626));
  const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.225, 0.31), mat(0xdc2626));
  box.add(cross, cross2);
  box.castShadow = true;
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf97316, { side: THREE.DoubleSide, roughness: 0.9 }));
  canopy.position.y = 1.4;
  canopy.scale.y = 0.55;
  const pts = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    pts.push(new THREE.Vector3(0, 0.1, 0), new THREE.Vector3(Math.cos(a) * 0.88, 1.4, Math.sin(a) * 0.88));
  }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x334155 }));
  group.add(box, canopy, lines);
  group.visible = false;
  const set = (p, landed) => {
    group.visible = true;
    group.position.set(p[0], p[1], p[2]);
    canopy.visible = lines.visible = !landed;
  };
  return { group, set };
}

export function buildSlung() {
  const group = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.3), mat(0xc8955a, { roughness: 0.9 }));
  box.castShadow = true;
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.205, 0.05), mat(0x8a5a2b, { roughness: 0.7 }));
  box.add(tape);
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 1, 0)]);
  const rope = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x2b2b2b }));
  rope.frustumCulled = false;
  group.add(box, rope);
  const set = (d, p, attached) => {
    box.position.set(p[0], p[1], p[2]);
    rope.visible = attached;
    if (!attached) return;
    const a = geo.attributes.position;
    a.setXYZ(0, d[0], d[1] - 0.03, d[2]);
    a.setXYZ(1, p[0], p[1] + 0.1, p[2]);
    a.needsUpdate = true;
  };
  return { group, set };
}
