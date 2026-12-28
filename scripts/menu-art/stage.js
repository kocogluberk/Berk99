// Menü görsellerinin stüdyosu: saydam zemin, yumuşak gölge (birden çok ışık), nesneyi kadraja oturtan kamera.
import * as THREE from 'three';
import { studioEnv, useStudioTone } from '../../src/render-env.js';

export const OUT_W = 560;
export const OUT_H = 350;
const SS = 2;
let R = null;

function renderer() {
  if (R) return R;
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  R.setPixelRatio(1);
  R.setSize(OUT_W * SS, OUT_H * SS, false);
  R.setClearColor(0, 0);
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.outputColorSpace = THREE.SRGBColorSpace;
  useStudioTone(R, 1.0);
  return R;
}

/** Dünya köşe noktaları (kadraj için; gölge düzlemi hariç) */
function points(o) {
  const out = [];
  const v = new THREE.Vector3();
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!m.isMesh || !m.visible) return;
    const p = m.geometry.attributes.position;
    const st = Math.max(1, Math.floor(p.count / 160));
    for (let i = 0; i < p.count; i += st) out.push(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).clone());
  });
  return out;
}

/**
 * Bir grubu çiz → webp data URL.
 * @param o { dir: [x,y,z] kamera yönü, fill: kadraj doluluğu (0–1), fov, ground: zemin gölgesi, exposure }
 */
export function shoot(root, o = {}) {
  const r = renderer();
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r, { light: true });
  scene.environmentIntensity = o.env ?? 0.5;
  scene.add(root);
  const pts = points(root);
  const box = new THREE.Box3().setFromPoints(pts);
  const size = box.getSize(new THREE.Vector3()).length();
  const c = box.getCenter(new THREE.Vector3());
  root.traverse((m) => {
    if (!m.isMesh) return;
    const clear = m.material.transparent || m.userData.flat;
    m.castShadow = !clear && !m.userData.noShadow;
    m.receiveShadow = !m.userData.flat;
  });
  // ana ışık: 6 konuma dağıtılmış (yumuşak gölge) + tepeden hafif temas gölgesi
  const key = new THREE.Vector3(-0.6, 1.45, 0.6);
  const N = 6;
  for (let i = 0; i < N + 1; i++) {
    const top = i === N;
    const l = new THREE.DirectionalLight(top ? 0xffffff : 0xfff8ee, top ? 0.35 : (o.key ?? 2.3) / N);
    const a = (i / N) * Math.PI * 2;
    const d = top ? new THREE.Vector3(0.02, 1, 0.05) : key.clone().add(new THREE.Vector3(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17));
    l.position.copy(c).addScaledVector(d.normalize(), size * 2);
    l.target.position.copy(c);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    Object.assign(l.shadow.camera, { left: -size * 0.75, right: size * 0.75, top: size * 0.75, bottom: -size * 0.75, near: size * 0.5, far: size * 4 });
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = size * 0.0016;
    l.shadow.radius = 5;
    scene.add(l, l.target);
  }
  const rim = new THREE.DirectionalLight(0xcfd9ff, 0.9);
  rim.position.copy(c).add(new THREE.Vector3(1, 0.7, -1.1).multiplyScalar(size));
  rim.target.position.copy(c);
  scene.add(rim, rim.target, new THREE.HemisphereLight(0xffffff, 0x8890b0, 0.25));
  if (o.ground !== false) {
    const sm = new THREE.ShadowMaterial({ opacity: 0.42, color: 0x05060f });
    // gölge kadraj kenarında kesilmesin: merkezden uzaklaştıkça söner
    sm.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec2 vG;\nvoid main() {\n  vG = position.xy;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec2 vG;\nvoid main() {').replace('#include <tonemapping_fragment>', `gl_FragColor.a *= 1.0 - smoothstep(${(size * 0.34).toFixed(4)}, ${(size * 0.66).toFixed(4)}, length(vG));\n#include <tonemapping_fragment>`);
    };
    const g = new THREE.Mesh(new THREE.PlaneGeometry(size * 8, size * 8), sm);
    g.position.set(c.x, 0, c.z);
    g.rotation.x = -Math.PI / 2;
    g.position.y = box.min.y - size * 0.0008;
    g.receiveShadow = true;
    scene.add(g);
  }
  // kamera: noktaları kadraja sığdır (birkaç yinelemede merkez ve uzaklık)
  const cam = new THREE.PerspectiveCamera(o.fov ?? 22, OUT_W / OUT_H, size * 0.02, size * 40);
  const dir = new THREE.Vector3(...(o.dir ?? [0.55, 0.5, 1])).normalize();
  const tgt = c.clone();
  let dist = size * 3;
  const fill = o.fill ?? 0.86;
  const v = new THREE.Vector3();
  for (let k = 0; k < 14; k++) {
    cam.position.copy(tgt).addScaledVector(dir, dist);
    cam.lookAt(tgt);
    cam.updateMatrixWorld(true);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (const p of pts) {
      v.copy(p).project(cam);
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
    }
    const mx = (x0 + x1) / 2 + (o.sx ?? 0);
    const my = (y0 + y1) / 2 + (o.sy ?? 0.02);
    const hh = Math.tan((cam.fov * Math.PI) / 360) * dist;
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    tgt.addScaledVector(right, mx * hh * cam.aspect).addScaledVector(up, my * hh);
    dist *= Math.max((x1 - x0) / 2, (y1 - y0) / 2) / fill;
  }
  cam.position.copy(tgt).addScaledVector(dir, dist);
  cam.lookAt(tgt);
  r.render(scene, cam);
  const url = down(r.domElement, o.w, o.h);
  scene.remove(root);
  return url;
}

/** 2× çizilen kareyi küçült → webp */
export function down(canvas, w = OUT_W, h = OUT_H, q = 0.86) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  // hedef oran için ortadan kırp
  const s = Math.min(canvas.width / w, canvas.height / h);
  x.drawImage(canvas, (canvas.width - w * s) / 2, (canvas.height - h * s) / 2, w * s, h * s, 0, 0, w, h);
  return c.toDataURL('image/webp', q);
}
