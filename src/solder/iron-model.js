// Havya, lehim teli, pompa ve fitil için basit 3B modeller (sahnenin araç grubunda durur).
import * as THREE from 'three';
import { surfStd } from '../models/real/surface.js';

const m = (color, metalness = 0.2, roughness = 0.5, extra = {}) => surfStd({ color, metalness, roughness, ...extra });

/** Ucu orijinde, gövdesi yukarı-geriye eğik havya. setHeat(0..1) ucu kızartır. */
export function buildIron() {
  const g = new THREE.Group();
  const axis = new THREE.Group();
  const tipMat = m(0x9ca3af, 0.9, 0.3, { emissive: new THREE.Color(0xff3d00), emissiveIntensity: 0 });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.55, 14), tipMat);
  tip.rotation.x = Math.PI; // sivri uç aşağıda
  tip.position.y = 0.27;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 16), m(0xd1d5db, 0.95, 0.22));
  shaft.position.y = 1.3;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.25, 18), m(0x52525b, 0.6, 0.4));
  collar.position.y = 2.2;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 2.2, 20), m(0x4f46e5, 0.05, 0.55));
  grip.position.y = 3.4;
  const rings = m(0x1f2937, 0.1, 0.7);
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), rings);
    r.rotation.x = Math.PI / 2;
    r.position.y = 2.6 + i * 0.22;
    axis.add(r);
  }
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.5, 16), m(0x1f2937, 0.1, 0.6));
  tail.position.y = 4.75;
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8), m(0x111827, 0, 0.8));
  cable.position.y = 6.2;
  axis.add(tip, shaft, collar, grip, tail, cable);
  // gövdeyi eğ: yukarı, sağa ve öne (kameraya) doğru
  axis.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.5, 0.78, 0.38).normalize());
  g.add(axis);
  g.userData.tipMat = tipMat;
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.raycast = () => {};
    }
  });
  g.visible = false;
  return g;
}

export function setIronHeat(iron, k) {
  iron.userData.tipMat.emissiveIntensity = Math.max(0, Math.min(1, k)) * 0.9;
}

/** Lehim teli makarasından uzanan tel: ucu orijinde, karşı taraftan gelir */
export function buildSolderWire() {
  const g = new THREE.Group();
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3, 10), m(0xcfd3d8, 0.95, 0.25));
  wire.position.y = 1.5;
  const holder = new THREE.Group();
  holder.add(wire);
  holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-0.75, 0.45, 0.45).normalize());
  g.add(holder);
  g.traverse((o) => o.isMesh && (o.raycast = () => {}));
  g.visible = false;
  return g;
}

/** Lehim pompası (dikey) ve fitil (bakır örgü şerit) */
export function buildPump() {
  const g = new THREE.Group();
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.5, 14), m(0xf8fafc, 0.1, 0.4));
  nozzle.position.y = 0.25;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 3, 20), m(0x94a3b8, 0.85, 0.3));
  body.position.y = 2;
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.35, 12), m(0xdc2626, 0.1, 0.5));
  button.position.set(0.32, 2.8, 0);
  button.rotation.z = Math.PI / 2;
  g.add(nozzle, body, button);
  g.traverse((o) => o.isMesh && (o.raycast = () => {}));
  g.visible = false;
  return g;
}

export function buildWick() {
  const g = new THREE.Group();
  const braid = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.03, 0.26), m(0xc87533, 0.9, 0.55));
  braid.position.set(-0.75, 0.04, 0);
  g.add(braid);
  g.traverse((o) => o.isMesh && (o.raycast = () => {}));
  g.visible = false;
  return g;
}

/** Hedef deliği gösteren halka */
export function buildTargetRing() {
  const r = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.29, 28), new THREE.MeshBasicMaterial({ color: 0x8b8cff, transparent: true, opacity: 0.85, depthWrite: false }));
  r.rotation.x = -Math.PI / 2;
  r.raycast = () => {};
  r.visible = false;
  return r;
}
