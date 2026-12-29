// Drone atölyesi 3B yapıcıları: seçilen parçalardan gerçek ölçülü drone modeli ve uçuş alanı.
// Birimler metre; dünya ekseni three.js ile aynı (y yukarı, x doğu, z güney).
import * as THREE from 'three';
import { parts, defaultBatPos, balance } from '../drone/design.js';
import { motorLayout } from '../drone/dynamics.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { wmat, boxUV, textureSet, worldTier, fbm, detailMaps } from '../models/real/textures.js';
import { applyBackdrop, shadowSize } from './world-render.js';
import { hdAllowed, hdTexture, applyHD, releaseWith } from '../content/textures.js';
import { buildObstacle } from './drone-props3d.js';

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

const PCB = new Map();
/** Güç dağıtım kartı / uçuş kartı yüzeyi: maske, yollar, pedler, serigrafi (tuval, önbellekli) */
function pcbMat(kind = 'pdb') {
  const pkey = `${kind}|${worldTier()}`;
  if (PCB.has(pkey)) return PCB.get(pkey);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const fc = kind === 'fc';
  g.fillStyle = fc ? '#141518' : '#1d5e44';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = fc ? 'rgba(220,180,90,0.35)' : 'rgba(140,220,170,0.3)';
  g.lineWidth = fc ? 2 : 10;
  let sd = fc ? 5 : 11;
  const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < (fc ? 40 : 10); i++) {
    const x = r() * 256;
    const y = r() * 256;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 120, y);
    g.lineTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 120);
    g.stroke();
  }
  // köşe pedleri (lehim), orta yonga
  g.fillStyle = '#d6c27e';
  for (const [x, y] of [[24, 24], [232, 24], [24, 232], [232, 232]]) {
    g.beginPath();
    g.arc(x, y, fc ? 10 : 18, 0, Math.PI * 2);
    g.fill();
  }
  if (fc) {
    g.fillStyle = '#0a0a0b';
    g.fillRect(96, 96, 64, 64);
    g.fillStyle = '#9aa0a8';
    for (let i = 0; i < 10; i++) {
      g.fillRect(98 + i * 6, 90, 3, 6);
      g.fillRect(98 + i * 6, 160, 3, 6);
    }
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = 'bold 22px Arial';
    g.fillText('F7', 112, 205);
  } else {
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = 'bold 26px Arial';
    g.fillText('+  PDB  -', 70, 136);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const d = detailMaps('pcb', 2, 2);
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: d.roughnessMap ? 0.4 / d.meanR : 0.4, metalness: 0.1, roughnessMap: d.roughnessMap, normalMap: d.normalMap });
  if (d.normalMap) m.normalScale.set(0.6, 0.6);
  m.userData.shared = true;
  PCB.set(pkey, m);
  return m;
}

/** Pil etiketi: marka şeridi, hücre/kapasite, C değeri */
function batteryLabel(b) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 0);
  gr.addColorStop(0, '#f5c518');
  gr.addColorStop(1, '#f08a1c');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 192);
  g.fillStyle = '#111';
  g.fillRect(0, 140, 512, 52);
  g.font = 'bold 72px Arial';
  g.fillText(`${b.cells}S ${b.mah}`, 24, 100);
  g.font = 'bold 34px Arial';
  g.fillStyle = '#f5c518';
  g.fillText(`LiPo  ${b.c ? b.c + 'C' : ''}  ${(b.cells * 3.7).toFixed(1)} V`, 24, 178);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Stator yazısından (ör. '22×07 mm') çap ve yükseklik (mm). */
function statorSize(s) {
  const m = /(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/.exec(s || '');
  return m ? [parseFloat(m[1].replace(',', '.')), parseFloat(m[2].replace(',', '.'))] : [22, 7];
}

/** Pervane: kanatlar + dönerken görünen yarı saydam disk. */
/**
 * Pervane kanadı profili (üstten): kökte dar, ~%35'te en geniş, uca doğru incelip yuvarlanır;
 * hücum kenarı düz, firar kenarı kavisli. x: açıklık (göbekten uca), z: veter. Kalınlık ~0.9 mm.
 */
function propBlade(D) {
  const R = D / 2;
  const r0 = D * 0.04;
  const chord = (t) => D * (0.05 + 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.45) * 0.5 + 0.0) * (1 - 0.75 * t * t));
  const N = 14;
  const sh = new THREE.Shape();
  const lead = [];
  const trail = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = r0 + (R - r0) * t;
    const c = chord(t);
    lead.push([x, c * 0.35]);
    trail.push([x, -c * 0.65]);
  }
  sh.moveTo(lead[0][0], lead[0][1]);
  for (const [x, y] of lead.slice(1)) sh.lineTo(x, y);
  // yuvarlak uç
  const [tx, ty] = lead[N];
  const [bx, by] = trail[N];
  sh.quadraticCurveTo(tx + (ty - by) * 0.6, (ty + by) / 2, bx, by);
  for (const [x, y] of trail.slice(0, N).reverse()) sh.lineTo(x, y);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.0006, D * 0.007), bevelEnabled: false, curveSegments: 6 });
  geo.rotateX(Math.PI / 2); // şekil düzlemi (x, y) → yatay (x, z)
  return geo;
}

function buildProp(p, front) {
  const D = p.d * 0.0254;
  const g = new THREE.Group();
  // gerçek FPV pervanesi: yarı saydam polikarbonat; önde renkli (yön için), arkada füme
  const col = front ? 0xd9622a : 0x30343c;
  const bladeMat = wmat(null, col, { rough: 0.18, opacity: front ? 0.8 : 0.85, clearcoat: 1 });
  const pitchAng = Math.atan((p.pitch * 0.0254) / (Math.PI * D * 0.7));
  const bladeGeo = propBlade(D);
  for (let b = 0; b < p.blades; b++) {
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.x = pitchAng;
    const arm = new THREE.Group();
    arm.rotation.y = (b * Math.PI * 2) / p.blades;
    arm.add(blade);
    g.add(arm);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(D * 0.045, D * 0.05, D * 0.05, 16), bladeMat);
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
  // karbon fiber örgü (vernikli), F450 gibi büyük gövdede enjeksiyon plastik, whoop'ta yarı saydam PP
  const carbon = wmat('carbon', 0x5a5e66, { rough: 0.32, metal: 0.25, clearcoat: 1, normal: 0.8 });
  const frameMat = big ? wmat('mdf', 0xe9ecef, { rough: 0.4, repeat: 4 }) : whoop ? mat(0x3a7bd5, { roughness: 0.3, transparent: true, opacity: 0.85 }) : carbon;
  const cuv = (geo) => (big || whoop ? geo : boxUV(geo, 0.03));
  const plateT = big ? 0.0025 : 0.003;
  // merkez gövde
  const cw = Math.max(0.025, L * (big ? 0.5 : 0.42));
  const cd = Math.max(0.02, L * (big ? 0.5 : 0.3));
  const bottom = new THREE.Mesh(cuv(new THREE.BoxGeometry(cw, plateT, cd)), big ? pcbMat() : frameMat);
  root.add(bottom);
  if (!whoop) {
    const top = new THREE.Mesh(boxUV(new THREE.BoxGeometry(cw * 0.9, plateT, cd * 0.9), 0.03), big ? pcbMat() : carbon);
    top.position.y = big ? 0.045 : 0.03;
    root.add(top);
    // ara parçalar (standoff)
    const so = new THREE.CylinderGeometry(0.0025, 0.0025, top.position.y, 6);
    const al = wmat('anodized', 0xc0392b, { metal: 0.8, rough: 0.3 });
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
  const motorMat = wmat('brushed', 0x3a3f48, { metal: 0.85, rough: 0.35 });
  // motor çanı: gerçek 2207/2306 motorlardaki koyu titanyum (gun-metal) eloksal; whoop'ta gümüş
  const bellMat = wmat('bell', whoop ? 0xb7bec7 : 0x3d424b, { metal: 0.9, rough: 0.3 });
  const shaftMat = wmat(null, 0xd9dce1, { metal: 1, rough: 0.2 });
  const props = [];
  const DETAIL = worldTier() !== 'low';
  const copperMat = wmat('brushed', 0xb87333, { metal: 1, rough: 0.35 });
  const nutMat = wmat('anodized', whoop ? 0x9aa1a9 : 0xd9342b, { metal: 0.85, rough: 0.3 });
  const ledRed = wmat(null, 0xff3030, { emissive: 0xff2020, emissiveIntensity: 5, rough: 0.4 });
  const ledGreen = wmat(null, 0x30ff60, { emissive: 0x20ff50, emissiveIntensity: 4, rough: 0.4 });
  for (let i = 0; i < n; i++) {
    const { pos, dir } = layout[i];
    const front = pos[0] > 0;
    const ang = Math.atan2(pos[2], pos[0]);
    const armW = whoop ? 0.004 : Math.max(0.006, L * 0.11);
    const armT = whoop ? 0.004 : 0.005; // 5" freestyle gövdede 5 mm karbon kol
    const armGeo = !big && !whoop && DETAIL ? new RoundedBoxGeometry(L, armT, armW, 2, 0.0012) : new THREE.BoxGeometry(L, big ? 0.012 : armT, armW);
    const arm = new THREE.Mesh(cuv(armGeo), big ? wmat('mdf', front ? 0xe74c3c : 0xf1f2f6, { rough: 0.35, repeat: 3 }) : frameMat);
    arm.position.set(pos[0] / 2, 0, pos[2] / 2);
    arm.rotation.y = -ang;
    root.add(arm);
    const mg = new THREE.Group();
    mg.position.set(pos[0], plateT, pos[2]);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(bellR * 0.95, bellR, bellH * 0.35, 28), motorMat);
    base.position.y = bellH * 0.17;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(bellR * 0.97, bellR, bellH * 0.65, 32), bellMat);
    bell.position.y = bellH * 0.35 + bellH * 0.32;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(bellR * 0.22, bellR * 0.22, bellH * 0.25, 12), shaftMat);
    shaft.position.y = bellH * 1.0;
    mg.add(base, bell, shaft);
    if (DETAIL) {
      // çan ile taban arasındaki aralıktan görünen bakır stator sargıları + pervane somunu (eloksal)
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(bellR * 0.9, bellR * 0.9, bellH * 0.06, 24), copperMat);
      coil.position.y = bellH * 0.36;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(bellR * 0.3, bellR * 0.3, bellH * 0.16, 6), nutMat);
      nut.position.y = bellH + 0.004 + bellH * 0.12;
      mg.add(coil, nut);
      if (!whoop && !big) {
        // kol ucunun altında LED (önde kırmızı, arkada yeşil; Yüksek kipte ışır)
        const led = new THREE.Mesh(new THREE.BoxGeometry(armW * 0.9, 0.0015, armW * 0.5), front ? ledRed : ledGreen);
        led.position.set(-Math.cos(ang) * bellR * 1.6, -0.0028, -Math.sin(ang) * bellR * 1.6);
        led.rotation.y = -ang;
        mg.add(led);
      }
    }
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
    (() => {
      const shrink = wmat('plastic', 0x15171c, { rough: 0.3, clearcoat: 1, repeat: 0.3 });
      const label = mat(0xffffff, { roughness: 0.3, map: batteryLabel(P.battery) });
      return [shrink, shrink, label, label, shrink, shrink];
    })(),
  );
  const topY = whoop ? 0.01 : big ? 0.047 : 0.032;
  const batTop = (sel.batPos || defaultBatPos(sel)) !== 'bottom';
  const bx = (+sel.batShift || 0) / 1000;
  if (!batTop) batt.position.set(bx, big ? -0.03 : -(0.008 + 0.31 * k), 0);
  else batt.position.set(bx, topY + 0.31 * k, 0);
  root.add(batt);
  if (DETAIL && !whoop) {
    // XT60 konnektör (sarı) + kırmızı/siyah güç kabloları, pil kayışı (siyah dokuma)
    const xt = new THREE.Mesh(new RoundedBoxGeometry(0.008, 0.016, 0.0155, 2, 0.0015), wmat('plastic', 0xf5c518, { rough: 0.45 }));
    xt.position.set(batt.position.x - 0.95 * k - 0.006, batt.position.y, 0);
    root.add(xt);
    for (const [dz, col] of [[-0.004, 0xd32f2f], [0.004, 0x1b1b1b]]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xt.position.x - 0.002, xt.position.y, dz),
        new THREE.Vector3(xt.position.x - 0.012, (xt.position.y + 0.008) / 2, dz * 1.5),
        new THREE.Vector3(-cw * 0.35, 0.008, dz),
      ]);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0018, 6), wmat(null, col, { rough: 0.35 }));
      root.add(wire);
    }
    if (batTop) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.62 * k + 0.002, 1 * k + 0.002), wmat('fabric', 0x111113, { rough: 0.9, repeat: 2, normal: 1.2 }));
      strap.position.copy(batt.position);
      root.add(strap);
    }
    // VTX anteni: arkadan yukarı-geriye eğik kablo + uçta kapsül
    const ant = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.05, 6), wmat(null, 0x111111, { rough: 0.5 }));
    rod.position.y = 0.025;
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0035, 0.01, 4, 10), wmat('plastic', 0x1f2937, { rough: 0.4 }));
    tip.position.y = 0.052;
    ant.add(rod, tip);
    ant.position.set(-cw / 2, topY, 0);
    ant.rotation.z = (35 * Math.PI) / 180;
    root.add(ant);
  }
  // uçuş kartı yığını (Yüksek/Dengeli: altta 4'ü 1 arada ESC kartı + pirinç ara parçalar)
  const fc = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.008, 0.03), pcbMat('fc'));
  fc.position.y = big ? 0.02 : 0.015;
  root.add(fc);
  if (DETAIL && !whoop) {
    fc.scale.y = 0.25;
    const esc = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.002, 0.03), pcbMat('pdb'));
    esc.position.y = fc.position.y - 0.007;
    root.add(esc);
    const fets = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.0012, 0.005), wmat('plastic', 0x15161a, { rough: 0.5 }), 8);
    const o3 = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      o3.position.set(-0.009 + (i % 4) * 0.006, esc.position.y + 0.0016, i < 4 ? -0.008 : 0.008);
      o3.updateMatrix();
      fets.setMatrixAt(i, o3.matrix);
    }
    root.add(fets);
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.011, 6), wmat('brushed', 0xc9a44a, { metal: 0.95, rough: 0.3 }), 4);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], i) => {
      o3.position.set(sx * 0.0125, fc.position.y - 0.004, sz * 0.0125);
      o3.updateMatrix();
      posts.setMatrixAt(i, o3.matrix);
    });
    root.add(posts);
  }
  const ex = new Set(sel.extras || []);
  // kamera (ön, yukarı eğik)
  if (ex.has('cama') || ex.has('camw') || ex.has('o3')) {
    const cs = ex.has('camw') ? 0.012 : 0.019;
    const cam = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), wmat('anodized', 0x1c1f26, { metal: 0.6, rough: 0.4 }));
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(cs * 0.33, cs * 0.38, cs * 0.6, 24), wmat(null, 0x08090c, { metal: 0.6, rough: 0.08, clearcoat: 1 }));
    lens.rotation.z = -Math.PI / 2;
    lens.position.x = cs * 0.75;
    cam.add(body, lens);
    if (DETAIL) {
      // TPU kamera yuvası (turuncu yan plakalar)
      const tpu = wmat('plastic', 0xf97316, { rough: 0.6 });
      for (const sz of [-1, 1]) {
        const plate = new THREE.Mesh(new RoundedBoxGeometry(cs * 1.25, cs * 1.3, 0.002, 2, 0.0008), tpu);
        plate.position.set(-cs * 0.1, -cs * 0.1, sz * (cs / 2 + 0.0012));
        cam.add(plate);
      }
    }
    cam.position.set(cw / 2 - cs * 0.3, topY / 2 + cs * 0.2, 0);
    cam.rotation.z = (25 * Math.PI) / 180;
    root.add(cam);
  }
  if (ex.has('hd')) {
    const hd = new THREE.Mesh(new RoundedBoxGeometry(0.045, 0.03, 0.035, 2, 0.003), wmat('plastic', 0x2d3436, { rough: 0.45 }));
    hd.position.set(0.0, topY + 0.6 * k + 0.02, 0);
    if (big) hd.position.set(cw / 2, 0.06, 0);
    root.add(hd);
  }
  if (ex.has('gimbal')) {
    const gb = new THREE.Group();
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.008), wmat('anodized', 0x333438, { metal: 0.7, rough: 0.35 }));
    const cam = new THREE.Mesh(new RoundedBoxGeometry(0.05, 0.035, 0.04, 2, 0.004), wmat('plastic', 0x222326, { rough: 0.4 }));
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

/** İniş pisti: boyalı işaret dokusu + beton pürüzü (kademeye göre) */
function padMaterial(p, r) {
  const m = new THREE.MeshStandardMaterial({ map: padTexture(p.kind, p.label), transparent: p.kind === 'drop', roughness: 0.8 });
  const d = detailMaps('concrete', Math.max(1, Math.round(r)), Math.max(1, Math.round(r)));
  if (d.roughnessMap) {
    m.roughnessMap = d.roughnessMap;
    m.roughness = Math.min(1, 0.8 / d.meanR);
  }
  if (d.normalMap) {
    m.normalMap = d.normalMap;
    m.normalScale.set(0.5, 0.5);
  }
  return m;
}

const TREE_TONES = [0x2f6b2f, 0x3a7a34, 0x285e2c, 0x47803a];

/** Zemin: alt bölümlü düzlem, köşe renkleriyle büyük ölçekli çim lekeleri (doku tekrarı belli olmasın) */
function groundGeometry() {
  const geo = new THREE.PlaneGeometry(240, 240, 96, 96);
  if (worldTier() === 'low') return geo;
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / 240 + 0.5;
    const v = pos.getY(i) / 240 + 0.5;
    const n = fbm(u, v, 6, 4, 101);
    const dry = Math.max(0, Math.min(1, (fbm(u, v, 3, 3, 202) - 0.5) * 3));
    const k = 0.78 + 0.35 * n;
    col[i * 3] = k * (0.95 + 0.25 * dry);
    col[i * 3 + 1] = k * (1 - 0.05 * dry);
    col[i * 3 + 2] = k * (0.9 - 0.2 * dry);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function groundMaterial() {
  if (worldTier() === 'low') return new THREE.MeshStandardMaterial({ map: grassTexture(), roughness: 1 });
  const set = textureSet('grass');
  const rep = (t) => {
    const c = t.clone();
    c.repeat.set(110, 110);
    c.needsUpdate = true;
    return c;
  };
  const m = new THREE.MeshStandardMaterial({ color: 0x6f9e4a, map: rep(set.map), roughnessMap: rep(set.roughnessMap), roughness: 1, vertexColors: true });
  if (worldTier() === 'high') {
    m.normalMap = rep(set.normalMap);
    m.normalScale.set(0.45, 0.45);
    // içerik paketinde HD çim varsa (masaüstü, Yüksek): gerçek ölçüde (tile_m) tekrar eden çim yaprakları
    hdWorld(m, 'grass', 240, 240, { normal: 1, ao: 0.8 }, true);
  }
  return m;
}

/**
 * HD dünya dokusu (world/<name>) bir malzemeye: w × h metrelik yüzey, UV 0–1. Yüklenince takılır (prosedürel
 * doku o ana dek görünür); malzeme atılınca HD kopyalar da atılır. Albedo renkli olduğundan malzeme rengi beyaz.
 */
function hdWorld(m, name, w, h, opts = {}, ownProc = false) {
  if (worldTier() !== 'high' || !hdAllowed('high')) return;
  let gone = false;
  const onGone = () => (gone = true);
  m.addEventListener('dispose', onGone);
  hdTexture('world', name, { owner: 'drone' }).then((set) => {
    m.removeEventListener('dispose', onGone);
    if (!set) return;
    for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) set[k]?.repeat.set(w / set.tile_m, h / set.tile_m);
    releaseWith(m, set, 'world', name, 'drone');
    if (gone) return m.dispatchEvent({ type: 'dispose' });
    applyHD(m, set, { rough: 1, ...opts });
    globalThis.dispatchEvent?.(new Event('arcyra-hd-texture'));
    // bu malzemeye ait prosedürel kopyalar (paylaşılan değil): malzemeyle birlikte atılsın
    if (ownProc)
      m.addEventListener('dispose', () => {
        const p = m.userData.proc;
        for (const k of ['map', 'normalMap', 'roughnessMap']) p?.[k]?.dispose();
      });
  });
}

/**
 * Uçuş alanı: çim, ağaçlar, binalar, halkalar, pistler, rüzgâr çorabı.
 * obstacles: DroneBody engel listesi; pads: [{ X, Y, r, kind }].
 */
/** Geometri yüzeyini konuma bağlı gürültüyle hafifçe kabartır (aynı konumdaki dikiş köşeleri aynı kayar) */
function lumpy(geo, amp, on = true) {
  if (!on) return geo;
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n = fbm(x * 0.37 + 0.5, z * 0.37 + y * 0.21 + 0.5, 4, 2, 77) - 0.5;
    const l = Math.hypot(x, z) || 1;
    p.setXYZ(i, x + (x / l) * n * amp * 2, y + n * amp, z + (z / l) * n * amp * 2);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Yüksek kipte çim öbekleri: tek çizimde (InstancedMesh) yüzlerce küçük koni, ton değişimli; pistler boş bırakılır */
function grassTufts(pads) {
  const N = 900;
  const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.05, 0.28, 3), wmat(null, 0xffffff, { rough: 0.95, envIntensity: 0.25 }), N);
  const o3 = new THREE.Object3D();
  const col = new THREE.Color();
  let s = 12345;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let k = 0;
  for (let tries = 0; k < N && tries < N * 3; tries++) {
    const x = (r() - 0.5) * 70;
    const z = (r() - 0.5) * 70;
    if (pads.some((p) => Math.hypot(x - p.X, z + p.Y) < (p.r || 1) + 1.2)) continue;
    if (Math.abs(z - 5) < 2 && x > -20 && x < 40) continue; // toprak yol
    o3.position.set(x, 0.14, z);
    o3.rotation.set((r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4);
    const sc = 0.6 + r() * 0.9;
    o3.scale.set(sc, sc * (0.8 + r() * 0.6), sc);
    o3.updateMatrix();
    im.setMatrixAt(k, o3.matrix);
    col.setHSL(0.24 + r() * 0.06, 0.5 + r() * 0.2, 0.12 + r() * 0.08);
    im.setColorAt(k, col);
    k++;
  }
  im.count = k;
  im.receiveShadow = true;
  return im;
}

export function buildFlyWorld(obstacles = [], pads = [{ X: 0, Y: 0, r: 1, kind: 'home' }]) {
  const g = new THREE.Group();
  const DETAIL = worldTier() !== 'low';
  const ground = new THREE.Mesh(groundGeometry(), groundMaterial());
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  g.add(ground);
  if (worldTier() === 'high') g.add(grassTufts(pads));
  // toprak yol
  const path = new THREE.Mesh(new THREE.PlaneGeometry(60, 3), worldTier() === 'low' ? new THREE.MeshStandardMaterial({ color: 0xa08560, roughness: 1 }) : wmat('dirt', 0xb39572, { rough: 0.95, repeat: [20, 1] }));
  if (worldTier() === 'high' && hdAllowed('high')) {
    // paylaşılan (önbellekli) malzemeye dokunmadan bu yola ait kopya
    path.material = path.material.clone();
    path.material.userData = {};
    hdWorld(path.material, 'dirt', 60, 3, { normal: 1, ao: 0.8, color: 0xf2ece4 });
  }
  path.rotation.x = -Math.PI / 2;
  path.position.set(10, 0.005, 5);
  path.receiveShadow = true;
  g.add(path);
  const rings = [];
  for (const o of obstacles) {
    if (o.type === 'tree') {
      const t = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, o.trunk + 0.5, 10), wmat('bark', 0x6b4f2a, { rough: 0.95, repeat: [1, 2], normal: 2.5 }));
      trunk.position.y = (o.trunk + 0.5) / 2;
      const leaf = wmat('grass', TREE_TONES[Math.abs(Math.round(o.x * 7 + o.z * 3)) % TREE_TONES.length], { rough: 0.85, repeat: 3, normal: 1.5 });
      const ch = o.h - o.trunk;
      const variant = DETAIL ? Math.abs(Math.round(o.x * 3 + o.z * 5)) % 3 : 0;
      if (variant === 0) {
        // çam: iki koni, yüzeyi hafif pürüzlü (dal kümeleri)
        const c1 = new THREE.Mesh(lumpy(new THREE.ConeGeometry(o.r, ch * 0.7, 12, 3), o.r * 0.08, DETAIL), leaf);
        c1.position.y = o.trunk + ch * 0.35;
        const c2 = new THREE.Mesh(lumpy(new THREE.ConeGeometry(o.r * 0.7, ch * 0.55, 12, 3), o.r * 0.06, DETAIL), leaf);
        c2.position.y = o.trunk + ch * 0.7;
        t.add(trunk, c1, c2);
      } else if (variant === 1) {
        // yapraklı ağaç: üç yumru taç
        t.add(trunk);
        for (const [dx, dy, dz, k] of [[0, 0.55, 0, 0.62], [o.r * 0.35, 0.38, o.r * 0.2, 0.48], [-o.r * 0.3, 0.42, -o.r * 0.25, 0.5]]) {
          const b = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(o.r * k * 1.25, 2), o.r * 0.1, true), leaf);
          b.position.set(dx, o.trunk + ch * dy, dz);
          t.add(b);
        }
      } else {
        // kavak: uzun, dar taç
        const b = new THREE.Mesh(lumpy(new THREE.IcosahedronGeometry(o.r * 0.6, 2), o.r * 0.06, true), leaf);
        b.scale.set(1, (ch * 0.95) / (o.r * 1.2), 1);
        b.position.y = o.trunk + ch * 0.5;
        t.add(trunk, b);
      }
      t.position.set(o.x, 0, o.z);
      t.traverse((m) => m.isMesh && (m.castShadow = true));
      g.add(t);
    } else if (o.type === 'box' && o.style === 'tower') {
      // kafes iletişim kulesi: dört ayak, çapraz kuşaklar, kırmızı-beyaz bantlar, tepede anten ve ikaz lambası
      const red = wmat('anodized', 0xd9342b, { rough: 0.4, metal: 0.45 });
      const white = wmat('anodized', 0xf1f5f9, { rough: 0.4, metal: 0.45 });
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
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2010, emissiveIntensity: 4 }));
      lamp.position.set(o.x, o.h + 3.1, o.z);
      g.add(mast, lamp);
      const pad = new THREE.Mesh(boxUV(new THREE.BoxGeometry(o.w + 1, 0.2, o.d + 1), 3), wmat('concrete', 0xa3a9b1, { rough: 0.9 }));
      pad.position.set(o.x, 0.1, o.z);
      pad.receiveShadow = true;
      g.add(pad);
    } else if (o.type === 'box') {
      // cephe: kat ve pencere dokusu (4 pencere ≈ 12 m), çatı: beton döşeme + parapet
      const b = new THREE.Mesh(boxUV(new THREE.BoxGeometry(o.w, o.h, o.d), 12, { offset: [0, o.h / 2, 0] }), wmat('facade', 0xd9cbb3, { rough: 0.85 }));
      b.position.set(o.x, o.h / 2, o.z);
      b.castShadow = b.receiveShadow = true;
      const roof = new THREE.Mesh(boxUV(new THREE.BoxGeometry(o.w + 0.3, 0.2, o.d + 0.3), 3), wmat('concrete', 0x8a6a5a, { rough: 0.9 }));
      roof.position.set(o.x, o.h + 0.1, o.z);
      roof.castShadow = true;
      g.add(b, roof);
      if (DETAIL) {
        // çatı korkuluğu (parapet) + klima ünitesi
        const pm = wmat('concrete', 0xb8aa96, { rough: 0.9 });
        for (const [px, pz, pw, pd] of [[0, o.d / 2, o.w + 0.3, 0.2], [0, -o.d / 2, o.w + 0.3, 0.2], [o.w / 2, 0, 0.2, o.d + 0.3], [-o.w / 2, 0, 0.2, o.d + 0.3]]) {
          const p = new THREE.Mesh(boxUV(new THREE.BoxGeometry(pw, 0.7, pd), 3), pm);
          p.position.set(o.x + px, o.h + 0.55, o.z + pz);
          p.castShadow = true;
          g.add(p);
        }
        const ac = new THREE.Mesh(new RoundedBoxGeometry(Math.min(2, o.w * 0.3), 0.9, Math.min(1.4, o.d * 0.25), 2, 0.08), wmat('brushed', 0xc8ccd2, { metal: 0.6, rough: 0.45, repeat: [2, 1] }));
        ac.position.set(o.x + o.w * 0.2, o.h + 0.65, o.z - o.d * 0.15);
        ac.castShadow = true;
        g.add(ac);
      }
    } else if (o.type === 'wall' || o.type === 'capsule') {
      g.add(buildObstacle(o, obstacles));
    } else if (o.type === 'pipe') {
      // yerdeki boru hattı: sarı boru parçaları, eklem flanşları, başta vana
      const pm = wmat('anodized', 0xe0b020, { rough: 0.45, metal: 0.35 });
      const fm = wmat('brushed', 0x7b828f, { rough: 0.4, metal: 0.8 });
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
      padMaterial(p, r),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(p.X, 0.012, -p.Y);
    m.receiveShadow = true;
    g.add(m);
  }
  // saha ekipmanı (Dengeli/Yüksek): kalkış pistinin köşelerinde trafik konileri, yanında katlanır masa
  const home = pads.find((p) => p.kind === 'home');
  if (DETAIL && home) {
    const r = (home.r || 1) + 0.8;
    const cone = coneGeometry();
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.5 });
    const cones = new THREE.InstancedMesh(cone, coneMat, 4);
    const o3 = new THREE.Object3D();
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz], i) => {
      o3.position.set(home.X + sx * r * 0.72, 0, -home.Y + sz * r * 0.72);
      o3.rotation.y = i * 0.7;
      o3.updateMatrix();
      cones.setMatrixAt(i, o3.matrix);
    });
    cones.castShadow = true;
    g.add(cones);
    const tbl = buildFieldTable();
    tbl.position.set(home.X - r - 1.2, 0, -home.Y + 0.6);
    tbl.rotation.y = Math.PI / 2;
    g.add(tbl);
  }
  // rüzgâr çorabı
  const ws = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4, 12), wmat('brushed', 0xdadde2, { metal: 0.9, rough: 0.3 }));
  pole.position.y = 2;
  ws.add(pole);
  const sockPivot = new THREE.Group();
  sockPivot.position.y = 3.9;
  const sockMat = wmat('fabric', 0xff5a1f, { rough: 0.9, side: THREE.DoubleSide, repeat: 2 });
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
export function addSky(scene, coarse, renderer = null) {
  let backdrop = null;
  if (renderer) backdrop = applyBackdrop(renderer, scene, 'sky');
  else scene.background = new THREE.Color(0x9fc9ef);
  scene.fog = new THREE.Fog(renderer ? 0xcfdde5 : 0x9fc9ef, 55, 165);
  const envOn = !!scene.environment;
  const hemi = new THREE.HemisphereLight(0xdff1ff, 0x4f6b3a, envOn ? 0.45 : 0.9);
  const sun = new THREE.DirectionalLight(0xfff3df, envOn ? 2.4 : 2.0);
  sun.position.set(30, 50, 20);
  sun.castShadow = renderer ? renderer.shadowMap.enabled : !coarse;
  const ss = renderer ? shadowSize(renderer, 2048) : 2048;
  sun.shadow.mapSize.set(ss, ss);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -40;
  sc.right = sc.top = 40;
  sc.near = 1;
  sc.far = 140;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun, sun.target);
  return { hemi, sun, backdrop };
}

/** Trafik konisi (30 cm): kare taban + koni gövde + beyaz yansıtıcı bant (köşe renkleriyle) */
function coneGeometry() {
  const base = new THREE.BoxGeometry(0.19, 0.02, 0.19);
  base.translate(0, 0.01, 0);
  const body = new THREE.CylinderGeometry(0.018, 0.075, 0.28, 18, 4);
  body.translate(0, 0.16, 0);
  const geos = [base, body].map((g) => g.toNonIndexed());
  const pos = [];
  const nor = [];
  const col = [];
  for (const g of geos) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      const y = p.getY(i);
      const band = g === geos[1] && y > 0.15 && y < 0.22;
      // doğrusal renk: turuncu PVC, beyaz yansıtıcı bant
      if (band) col.push(0.8, 0.8, 0.78);
      else col.push(0.75, 0.1, 0.018);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}

/** Katlanır saha masası (120×60 cm, 72 cm): beyaz HDPE tabla, gri çelik ayaklar. Tabla üstü y = 0.74 */
export function buildFieldTable() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.035, 0.6, 2, 0.012), wmat('plastic', 0xe9e9e4, { rough: 0.62 }));
  top.position.y = 0.7225;
  const steel = wmat('brushed', 0x8d939b, { metal: 0.8, rough: 0.4 });
  g.add(top);
  for (const sx of [-1, 1]) {
    // A tipi katlanır ayak çifti (yandan V)
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.74, 8), steel);
      leg.position.set(sx * 0.5, 0.35, sz * 0.24);
      leg.rotation.x = sz * 0.08;
      g.add(leg);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.5, 8), steel);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(sx * 0.5, 0.12, 0);
    g.add(bar);
  }
  g.traverse((m) => m.isMesh && ((m.castShadow = true), (m.receiveShadow = true)));
  return g;
}

/** Takip görevi için küçük kara aracı (üstünde turuncu iniş platformu); +X ileri. */
export function buildRover() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 1.0), wmat(null, 0x2b6cb0, { rough: 0.3, metal: 0.35, clearcoat: 1 }));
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
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 28), wmat('tread', 0x1c1c1e, { rough: 0.85, repeat: [3, 1], rotate: Math.PI / 2, normal: 1.4 }));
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
