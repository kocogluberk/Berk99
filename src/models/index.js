// Model kaydı: parça türüne göre 3B nesne oluşturma ve güncelleme.
import * as THREE from 'three';
import { MODELS as PART_MODELS } from './parts.js';
import { MODELS as BOARD_MODELS } from './boards.js';
import { MODELS as EXTRA_MODELS } from './extra.js';
import { MODELS as MOD2_MODELS } from './modules2.js';
import { MODELS as NOTE_MODELS } from './note.js';
import { MODELS as V5_MODELS } from './v5.js';
import { MODELS as DETAIL_MODELS } from './detail.js';
import { MODELS as V9_MODELS } from './v9.js';
import { MODELS as PROTO_MODELS } from './protoboard.js';
import { MODELS as REAL_PASSIVE } from './real/passive.js';
import { MODELS as REAL_POWER } from './real/power.js';
import { MODELS as REAL_OUTPUT } from './real/output.js';
import { MODELS as REAL_MOD_A } from './real/modulesA.js';
import { MODELS as REAL_MOD_B } from './real/modulesB.js';
import { MODELS as REAL_NEW } from './real/newparts.js';
import { MODELS as REAL_ROBOT } from './real/robotparts.js';
import { MODELS as REAL_DRONE } from './real/droneparts.js';
import { MODELS as REAL_R4A } from './real/r4a.js';
import { MODELS as REAL_R4B } from './real/r4b.js';
import { MODELS as REAL_R4C } from './real/r4c.js';
import { MODELS as REAL_R5A } from './real/r5a.js';
import { MODELS as REAL_R5B } from './real/r5b.js';
import { MODELS as REAL_R5C } from './real/r5c.js';
import { MODELS as REAL_R5D } from './real/r5d.js';
import { MODELS as REAL_R5E } from './real/r5e.js';
import { MODELS as REAL_R5F } from './real/r5f.js';
import { MODELS as REAL_SMPS } from './real/smps.js';
import { getPart, localTerminals } from '../parts/index.js';
import { WIRE_Y, mergeStatic } from './common.js';
import { surfStd } from './real/surface.js';
import { addStations } from './real/stations.js';

const MODELS = { ...PART_MODELS, ...BOARD_MODELS, ...EXTRA_MODELS, ...MOD2_MODELS, ...NOTE_MODELS, ...V5_MODELS, ...DETAIL_MODELS, ...V9_MODELS, ...PROTO_MODELS, ...REAL_PASSIVE, ...REAL_POWER, ...REAL_OUTPUT, ...REAL_MOD_A, ...REAL_MOD_B, ...REAL_NEW, ...REAL_ROBOT, ...REAL_DRONE, ...REAL_R4A, ...REAL_R4B, ...REAL_R4C, ...REAL_R5A, ...REAL_R5B, ...REAL_R5C, ...REAL_R5D, ...REAL_R5E, ...REAL_R5F, ...REAL_SMPS };

// paylaşılan geometriler: sahne yeniden kurulurken dispose edilip GPU'ya yeniden yüklenmesinler
const markerGeo = new THREE.CylinderGeometry(0.13, 0.15, 0.06, 18);
const pinGeo = new THREE.BoxGeometry(0.2, 0.06, 0.2);
const junctionGeo = new THREE.SphereGeometry(0.17, 16, 12);
for (const geo of [markerGeo, pinGeo, junctionGeo]) geo.userData.shared = true;

/** Statik mesh birleştirme açık mı (karşılaştırma ve tanılama için kapatılabilir). */
export const MODEL_OPTS = { merge: true };
const markerMat = surfStd({ color: 0x8e949c, metalness: 0.85, roughness: 0.38 }); // lehim pedi tonu
const pinMat = surfStd({ color: 0xe5c158, metalness: 0.9, roughness: 0.3 });
const junctionMat = surfStd({ color: 0xb0b6bf, metalness: 0.8, roughness: 0.3 });
// rol rengi tanımlı uçların (alet/kaynak) diskleri: renk başına tek paylaşılan malzeme
const roleMats = new Map();
const roleMat = (hex) => {
  if (!roleMats.has(hex)) roleMats.set(hex, surfStd({ color: hex, metalness: 0.15, roughness: 0.4 }));
  return roleMats.get(hex);
};

/** Parça için 3B nesne. Alt nesnelerin userData.compId'si tıklama tespiti içindir. */
export function buildModel(comp) {
  const def = getPart(comp.type);
  const entry = MODELS[comp.type];
  const g = entry ? entry.build(comp) : new THREE.Group();
  const terms = localTerminals(comp);
  if (!def.breadboard) addStations(g, def, terms);
  // hareketsiz alt mesh'leri malzemeye göre birleştir (çizim çağrısı ↓); canlandırılanlar userData'dan başvurulur, kalır
  if (MODEL_OPTS.merge && !def.breadboard) mergeStatic(g);
  if (!def.breadboard) {
    const termY = def.termY ?? WIRE_Y;
    terms.forEach((p, t) => {
      let m;
      if (comp.type === 'junction') m = new THREE.Mesh(junctionGeo, junctionMat);
      else if (def.board) m = new THREE.Mesh(pinGeo, pinMat);
      else m = new THREE.Mesh(markerGeo, p.color != null ? roleMat(p.color) : markerMat);
      m.position.set(p.x, termY - (def.board ? 0 : 0.03), p.z);
      m.userData.terminal = t;
      m.name = 'terminal';
      g.add(m);
    });
  }
  g.traverse((o) => {
    o.userData.compId = comp.id;
    if (o.isMesh) {
      o.castShadow = !o.material.transparent && !def.breadboard;
      o.receiveShadow = true;
    }
  });
  g.userData.compId = comp.id;
  return g;
}

export function updateModel(obj, comp, rep, dt, env) {
  const entry = MODELS[comp.type];
  if (entry && entry.update) entry.update(obj, comp, rep, dt, env);
}

/** Yerel sınır kutusu (seçim halkası ve etiket yüksekliği için). */
export function modelBounds(obj) {
  const box = new THREE.Box3();
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  obj.updateMatrixWorld(true);
  obj.traverse((o) => {
    if (!o.isMesh || o.name === 'terminal' || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    box.union(b);
  });
  return box;
}
