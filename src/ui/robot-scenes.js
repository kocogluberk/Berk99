// Robot dünyasının özel sahneleri: sumo rakibi, denge robotu gövdesi, masaüstü robot kol.
import { surfStd } from '../models/real/surface.js';
import * as THREE from 'three';
import { ARM, armFK } from '../robot/arm.js';
import { SUMO } from '../robot/sumo.js';
import { BAL } from '../robot/balance.js';
import { wmat, boxUV } from '../models/real/textures.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TIRE = () => wmat('tread', 0x1c1c1e, { rough: 0.85, repeat: [3, 1], rotate: Math.PI / 2, normal: 1.4 });
// gerçek araç boyası: oyuncaksı parlak tonlar biraz söndürülür (doygunluk ↓, açıklık ↓)
export function realPaint(c) {
  const col = new THREE.Color(c);
  const hsl = {};
  col.getHSL(hsl);
  col.setHSL(hsl.h, hsl.s * 0.72, hsl.l * 0.88);
  return col.getHex();
}
const PAINT = (c) => wmat(null, realPaint(c), { rough: 0.3, metal: 0.35, clearcoat: 1 });

function std(color, o = {}) {
  // atölye birimi cm: mikro doku 10 mm/birim ölçeğiyle döşenir
  const m = surfStd({ color, roughness: 0.6, metalness: 0, ...o });
  return m.setSurf({ unit: 10, env: 1 });
}

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Sumo ringi (dohyo): siyah disk, beyaz kenar, alçak kaide. Zemin dokusuna ek 3B gövde. */
export function sumoRing() {
  const g = new THREE.Group();
  const R = SUMO.ring;
  const base = mesh(new THREE.CylinderGeometry(R + 1, R + 3, 2.5, 96), wmat('wood', 0x3b2a20, { rough: 0.6, repeat: 3 }), 0, -1.25, 0);
  // kauçuk kaplı üst yüzey (ince pürüzlü), boyalı beyaz kenar
  const top = mesh(new THREE.CylinderGeometry(R - SUMO.edge, R - SUMO.edge, 0.12, 96), wmat('asphalt', 0x2a2a2e, { rough: 0.8, repeat: 6, normal: 0.5 }), 0, 0.06, 0);
  const edge = mesh(new THREE.RingGeometry(R - SUMO.edge, R, 96), wmat('mdf', 0xf4f4f4, { rough: 0.45, repeat: 4 }));
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = 0.13;
  // başlangıç çizgileri (shikiri): iki kahverengi şerit
  for (const x of [-12, 12]) g.add(mesh(new THREE.BoxGeometry(2, 0.05, 20), std(0x8b5a2b), x, 0.16, 0));
  g.add(base, top, edge);
  return g;
}

/** Rakip sumo robotu (mini sumo, 10×10 cm sınıfı): siyah eloksal alüminyum kama gövde, paslanmaz ön bıçak, iki sensör gözü. */
export function buildOpponent() {
  const g = new THREE.Group();
  const r = SUMO.oppR;
  const body = mesh(new RoundedBoxGeometry(r * 1.6, 4.2, r * 1.7, 3, 0.5), wmat('anodized', 0x24272d, { metal: 0.65, rough: 0.42 }), -1, 3.3, 0);
  // kama (ön bıçak): eğik ince plaka
  const blade = mesh(new THREE.BoxGeometry(5, 0.3, r * 1.8), wmat('brushed', 0xd5dae1, { metal: 0.95, rough: 0.22 }), r * 0.85, 1.2, 0);
  blade.rotation.z = 0.42;
  const top = mesh(new THREE.BoxGeometry(r * 1.2, 0.3, r * 1.2), wmat('carbon', 0x2a2d33, { rough: 0.35, clearcoat: 1, repeat: 2 }), -2, 5.5, 0);
  for (const z of [-3, 3]) {
    const eye = mesh(new THREE.CylinderGeometry(0.8, 0.8, 1, 16), std(0xd1d5db, { metalness: 0.8, roughness: 0.25 }), r * 0.55, 4.2, z);
    eye.rotation.z = Math.PI / 2;
    g.add(eye);
  }
  for (const side of [-1, 1]) {
    const w = mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.8, 32), TIRE(), -2, 2.6, side * (r * 0.9));
    w.rotation.x = Math.PI / 2;
    g.add(w);
  }
  // durum LED'i: 3 mm (kapaklı), üst plakada
  const led = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.35, 10), new THREE.MeshBasicMaterial({ color: 0xffd166 }), -2, 5.8, 0);
  g.add(body, blade, top, led);
  g.userData.led = led;
  return g;
}

/**
 * Denge robotu: tekerlek ekseninde dönen dik gövde (3 kat akrilik), üstte pil, ortada Uno, altta L298N.
 * Dönen: { g (konum + yaw), body (eğim), wheels[] }.
 */
export function buildBalancer() {
  const g = new THREE.Group();
  const r = BAL.r * 100;
  const half = (BAL.track * 100) / 2;
  const body = new THREE.Group();
  body.position.y = r; // eksen tekerlek merkezinde
  g.add(body);
  const plate = wmat(null, 0xd6e2ea, { rough: 0.06, clearcoat: 1, opacity: 0.42 });
  for (const y of [1.5, 8, 14.5]) body.add(mesh(new THREE.BoxGeometry(6, 0.4, half * 2 - 3), plate, 0, y, 0));
  for (const [x, z] of [[-2.6, -5], [2.6, -5], [-2.6, 5], [2.6, 5]]) body.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 13.5, 8), wmat('brushed', 0xd0d4da, { metal: 0.95, rough: 0.25 }), x, 8, z));
  // TT motorlar (sarı) alt katın altında
  for (const s of [-1, 1]) body.add(mesh(new RoundedBoxGeometry(2.2, 2.2, 7, 2, 0.35), wmat('plastic', 0xe8b830, { rough: 0.5, repeat: 0.5 }), 0, 0, s * 4));
  body.add(mesh(new THREE.BoxGeometry(4.3, 0.25, 4.3), std(0xc62828), 0, 2, 0)); // L298N
  body.add(mesh(new THREE.BoxGeometry(2.2, 2.2, 2.4), std(0x222222, { metalness: 0.5 }), 0, 3.3, 0));
  body.add(mesh(new THREE.BoxGeometry(5.3, 0.25, 6.9), std(0x0f7c8a), 0, 8.4, 0)); // Uno
  body.add(mesh(new THREE.BoxGeometry(1.6, 0.2, 2), std(0x1d4ed8), 0, 8.7, 3)); // MPU6050
  body.add(mesh(new THREE.BoxGeometry(4.4, 1.9, 7.6), std(0x111111), 0, 15.8, 0)); // pil yuvası
  for (const dz of [-1, 1]) {
    const cell = mesh(new THREE.CylinderGeometry(0.9, 0.9, 6.5, 24), wmat(null, 0x1f3f8f, { rough: 0.3, clearcoat: 0.6 }), dz * 1, 16.5, 0);
    cell.rotation.x = Math.PI / 2;
    body.add(cell);
  }
  const wheels = [];
  for (const side of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(0, r, side * half);
    const tire = mesh(new THREE.CylinderGeometry(r, r, 2.4, 40), TIRE());
    tire.rotation.x = Math.PI / 2;
    const hub = mesh(new THREE.BoxGeometry(4.2, 0.6, 2.5), wmat('plastic', 0xe9bd2c, { rough: 0.45, repeat: 0.3 }));
    w.add(tire, hub);
    g.add(w);
    wheels.push(w);
  }
  return { g, body, wheels };
}

/** Masaüstü robot kol sahnesi: masa, kutular, küpler, 4 servolu kol. sync(world) ile güncellenir. */
export function buildArmScene(world) {
  const g = new THREE.Group();
  const tr = world.track;
  const { w, h } = tr.size;
  // ahşap masa + kesim matı
  g.add(mesh(boxUV(new THREE.BoxGeometry(w, 2, h), 40), wmat('wood', 0xb07f52, { rough: 0.5 }), 0, -1, 0));
  const mat = mesh(new THREE.BoxGeometry(46, 0.15, 40), wmat('vinyl', 0x1f6f5c, { rough: 0.85, repeat: 2 }), 6, 0.08, 0);
  g.add(mat);
  const grid = new THREE.GridHelper(40, 20, 0x8fd3c0, 0x4f9f8a);
  grid.position.set(6, 0.17, 0);
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  g.add(grid);
  // kutular (ince duvarlı açık kutu)
  for (const b of tr.boxes) {
    const bm = std(b.color, { roughness: 0.6, transparent: true, opacity: 0.85 });
    g.add(mesh(new THREE.BoxGeometry(b.w, 0.3, b.d), bm, b.x, 0.15, b.z));
    for (const [dx, dz, sw, sd] of [
      [b.w / 2, 0, 0.3, b.d],
      [-b.w / 2, 0, 0.3, b.d],
      [0, b.d / 2, b.w, 0.3],
      [0, -b.d / 2, b.w, 0.3],
    ])
      g.add(mesh(new THREE.BoxGeometry(sw, b.h, sd), bm, b.x + dx, b.h / 2, b.z + dz));
  }
  // besleme noktası: gri altlık + altında renk sensörü kartı (mor, beyaz LED)
  if (tr.feed) {
    const f = tr.feed;
    g.add(mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.25, 28), std(0x6b7280, { roughness: 0.7 }), f.x, 0.12, f.z));
    g.add(mesh(new THREE.BoxGeometry(2, 0.2, 2), std(0x6d28d9, { roughness: 0.5 }), f.x + 3.4, 0.1, f.z));
    g.add(mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff7d6 }), f.x + 3.4, 0.3, f.z));
  }
  // kule noktası: beyaz halka + sırayı gösteren üç küçük renk işareti
  if (tr.tower) {
    const t = tr.tower;
    g.add(mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.2, 32), std(0xf1f5f9, { roughness: 0.7 }), t.x, 0.1, t.z));
    g.add(mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.22, 32), std(0x1f6f5c, { roughness: 0.9 }), t.x, 0.11, t.z));
    t.order.forEach((id, i) => g.add(mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), std(tr.cubes.find((c) => c.id === id)?.color ?? 0x999999, { roughness: 0.5 }), t.x - 3.4, 0.4 + i * 0.85, t.z)));
  }
  // küpler (besleme bandında sonradan eklenenler için gerektikçe üretilir)
  const cubes = [];
  const cubeMesh = (c) => {
    const m = mesh(new RoundedBoxGeometry(ARM.cube, ARM.cube, ARM.cube, 2, ARM.cube * 0.08), std(c.color, { roughness: 0.35 }));
    g.add(m);
    return m;
  };
  world.cubes.forEach((c) => cubes.push(cubeMesh(c)));
  // kol: taban (dönen), omuz, dirsek, bilek, kıskaç
  const servoMat = wmat('plastic', 0x18191c, { rough: 0.45, repeat: 0.3 }); // MG996R: siyah gövde
  const link = wmat('brushed', 0xbfc5cc, { metal: 0.85, rough: 0.32 }); // fırçalanmış alüminyum braket
  const base = mesh(new THREE.CylinderGeometry(5, 5.6, 2.2, 48), wmat('anodized', 0x2b313c, { metal: 0.7, rough: 0.4 }), 0, 1.1, 0);
  g.add(base);
  const turret = new THREE.Group();
  turret.position.y = 2.2;
  g.add(turret);
  turret.add(mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.6, 32), link, 0, 0.3, 0));
  turret.add(mesh(new THREE.BoxGeometry(2.3, 2.3, 1.2), servoMat, 0, 1.6, 0)); // taban servosu
  for (const s of [-1, 1]) turret.add(mesh(new THREE.BoxGeometry(2.6, ARM.H0 - 1.2, 0.4), link, 0, (ARM.H0 - 2.2) / 2 + 0.6, s * 2));
  const shoulderServo = mesh(new THREE.BoxGeometry(2.3, 2.3, 1.2), servoMat, 0, ARM.H0 - 2.2, 2.9);
  turret.add(shoulderServo);
  // kol parçaları: üst kol ve ön kol çubukları (uzunluğa göre ölçeklenen kutular)
  const upper = mesh(new THREE.BoxGeometry(1, 1.4, 1.6), link);
  const fore = mesh(new THREE.BoxGeometry(1, 1.2, 1.4), link);
  const elbowJ = mesh(new THREE.CylinderGeometry(1, 1, 2.2, 18), servoMat);
  const wristJ = mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.8, 16), wmat('brushed', 0xc5cbd3, { metal: 0.95, rough: 0.25 }));
  const wristRod = mesh(new THREE.BoxGeometry(1, 1, 1), link);
  const jawMat = wmat('brushed', 0xc5cbd3, { metal: 0.95, rough: 0.25 });
  const jawL = mesh(new THREE.BoxGeometry(0.5, 2.6, 1.6), jawMat);
  const jawR = mesh(new THREE.BoxGeometry(0.5, 2.6, 1.6), jawMat);
  const gripServo = mesh(new THREE.BoxGeometry(2.3, 1.2, 2.3), servoMat);
  g.add(upper, fore, elbowJ, wristJ, wristRod, jawL, jawR, gripServo);
  // uç izi (hedef nokta göstergesi)
  const tipDot = mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  g.add(tipDot);
  const tipShadow = new THREE.Mesh(new THREE.CircleGeometry(0.8, 18), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.22, depthWrite: false }));
  tipShadow.rotation.x = -Math.PI / 2;
  g.add(tipShadow);
  const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
  const placeLink = (m, a, b, thick) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(len, thick, 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
  };
  const sync = (wd) => {
    const fk = wd.fk || armFK(wd.angles);
    turret.rotation.y = -fk.yaw;
    const sh = V(fk.shoulder);
    const el = V(fk.elbow);
    const wr = V(fk.wrist);
    const tip = V(fk.tip);
    placeLink(upper, sh, el, 1);
    placeLink(fore, el, wr, 1);
    const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -fk.yaw);
    elbowJ.position.copy(el);
    elbowJ.quaternion.copy(yawQ).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
    wristJ.position.copy(wr);
    wristJ.quaternion.copy(elbowJ.quaternion);
    // bilek: dik aşağı; kıskaç servosu bileğin hemen altında
    wristRod.position.set(wr.x, wr.y - 1, wr.z);
    wristRod.scale.set(0.8, 2, 0.8);
    wristRod.quaternion.copy(yawQ);
    gripServo.position.set(wr.x, wr.y - 2.4, wr.z);
    gripServo.quaternion.copy(yawQ);
    const gap = (wd.gap ?? 4) / 2 + 0.25;
    // çeneler yaw'a dik eksende (z ekseni yerel) açılır
    const side = new THREE.Vector3(0, 0, 1).applyQuaternion(yawQ);
    jawL.position.set(tip.x, tip.y + 1.3, tip.z).addScaledVector(side, -gap);
    jawR.position.set(tip.x, tip.y + 1.3, tip.z).addScaledVector(side, gap);
    jawL.quaternion.copy(yawQ).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2));
    jawR.quaternion.copy(jawL.quaternion);
    tipDot.position.copy(tip);
    tipShadow.position.set(tip.x, 0.2, tip.z);
    wd.cubes.forEach((c, i) => {
      if (!cubes[i]) cubes.push(cubeMesh(c));
      if (cubes[i].userData.hex !== c.color) {
        cubes[i].material.color.set(c.color);
        cubes[i].userData.hex = c.color;
      }
      cubes[i].visible = true;
      cubes[i].position.set(c.x, c.y + ARM.cube / 2, c.z);
      cubes[i].rotation.y = c.held ? -fk.yaw : 0;
    });
    for (let i = wd.cubes.length; i < cubes.length; i++) cubes[i].visible = false;
  };
  sync(world);
  return { g, sync };
}

/** Konvoy lideri: mavi gövde, arka plaka (sonar hedefi) ve yavaşlarken yanan fren lambaları. */
export function buildLeader(r = 8) {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(r * 1.9, 4, r * 1.5, 3, 0.9), PAINT(0x2563eb), 0, 3.2, 0));
  g.add(mesh(new RoundedBoxGeometry(r * 0.9, 2.2, r * 1.2, 3, 0.6), wmat(null, 0x0f172a, { rough: 0.05, metal: 0.5, clearcoat: 1 }), -1, 6.2, 0));
  g.add(mesh(new THREE.BoxGeometry(0.6, 4.5, r * 1.6), std(0xe5e7eb, { roughness: 0.6 }), -r * 0.98, 3.4, 0));
  for (const [x, z] of [[r * 0.6, r * 0.78], [r * 0.6, -r * 0.78], [-r * 0.6, r * 0.78], [-r * 0.6, -r * 0.78]]) {
    const w = mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.4, 28), TIRE(), x, 2.4, z);
    w.rotation.x = Math.PI / 2;
    g.add(w);
  }
  const lights = [];
  for (const z of [-r * 0.55, r * 0.55]) {
    const l = mesh(new THREE.BoxGeometry(0.5, 1, 2), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0x000000 }), -r * 1.02, 4.6, z);
    lights.push(l);
    g.add(l);
  }
  g.userData.brake = (on) => lights.forEach((l) => l.material.emissive.setHex(on ? 0xff2222 : 0x000000));
  return g;
}

/** Park etmiş araç (paralel park pisti): w uzunluk (x), h genişlik (z), cm. */
export function buildParkedCar(w, h, color = 0xdc2626) {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(w, 7, h - 2, 3, 2.2), PAINT(color), 0, 6.5, 0));
  g.add(mesh(new RoundedBoxGeometry(w * 0.5, 6, h - 5, 3, 2), PAINT(color), -w * 0.05, 13, 0));
  g.add(mesh(new RoundedBoxGeometry(w * 0.52, 3.4, h - 4.4, 2, 1.2), wmat(null, 0x0f172a, { rough: 0.05, metal: 0.5, clearcoat: 1 }), -w * 0.05, 12.6, 0)); // cam bandı
  for (const x of [w * 0.32, -w * 0.32])
    for (const z of [h / 2 - 2, -(h / 2 - 2)]) {
      const t = mesh(new THREE.CylinderGeometry(4, 4, 2.4, 32), TIRE(), x, 4, z);
      t.rotation.x = Math.PI / 2;
      g.add(t);
      const hub = mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.5, 20), wmat('brushed', 0xc5cbd3, { metal: 0.95, rough: 0.25 }), x, 4, z);
      hub.rotation.x = Math.PI / 2;
      g.add(hub);
    }
  for (const z of [h * 0.3, -h * 0.3]) {
    g.add(mesh(new THREE.BoxGeometry(0.6, 1.6, 3), std(0xfef3c7, { emissive: 0x665500 }), w / 2, 7, z));
    g.add(mesh(new THREE.BoxGeometry(0.6, 1.6, 3), std(0x991b1b), -w / 2, 7, z));
  }
  return g;
}
