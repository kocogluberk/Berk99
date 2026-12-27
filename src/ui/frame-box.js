// Kamera çerçeveleme: bir kutuyu (oda) ekranın boş dikdörtgenine tam sığdırır.
import * as THREE from 'three';

/**
 * Kamerayı `dir` yönünde öyle yerleştirir ki kutunun sekiz köşesi `area` içinde kalır ve kutu bu alanı ortalar.
 * @param {THREE.PerspectiveCamera} camera
 * @param {{ L: number, W: number, H: number }} box zemini y = 0'da, merkezi x = z = 0'da duran kutu (m)
 * @param {THREE.Vector3} dir hedeften kameraya birim yön
 * @param {{ left: number, right: number, top: number, bottom: number }} area boş alan, NDC (−1…1)
 * @returns {{ target: THREE.Vector3, dist: number }}
 */
export function frameBox(camera, { L, W, H }, dir, area) {
  const target = new THREE.Vector3(0, H / 2, 0);
  let dist = 2 * Math.hypot(L, W, H);
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const corners = [];
  for (const x of [-L / 2, L / 2]) for (const y of [0, H]) for (const z of [-W / 2, W / 2]) corners.push(new THREE.Vector3(x, y, z));
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const p = new THREE.Vector3();
  const aw = area.right - area.left;
  const ah = area.top - area.bottom;
  for (let i = 0; i < 24; i++) {
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const c of corners) {
      p.copy(c).project(camera);
      x0 = Math.min(x0, p.x);
      x1 = Math.max(x1, p.x);
      y0 = Math.min(y0, p.y);
      y1 = Math.max(y1, p.y);
    }
    const k = Math.max((x1 - x0) / aw, (y1 - y0) / ah);
    const dx = (x0 + x1 - area.left - area.right) / 2;
    const dy = (y0 + y1 - area.top - area.bottom) / 2;
    if (Math.abs(k - 1) < 1e-3 && Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) break;
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    target.addScaledVector(right, dx * dist * tan * camera.aspect).addScaledVector(up, dy * dist * tan);
    dist *= k;
  }
  camera.position.copy(target).addScaledVector(dir, dist);
  return { target, dist };
}
