import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { frameBox } from '../src/ui/frame-box.js';

test('oda önizlemesi: kutunun her köşesi verilen boş alanın içinde kalır', () => {
  const dir = new THREE.Vector3(0.38, 0.78, 0.82).normalize();
  const areas = [{ left: -0.95, right: 0.95, top: 0.93, bottom: -0.8 }, { left: -0.95, right: 0.95, top: 0.93, bottom: -0.2 }];
  for (const aspect of [0.55, 1, 1.1, 1.9])
    for (const box of [{ L: 5, W: 4, H: 2.8 }, { L: 2.5, W: 2, H: 2.6 }, { L: 12, W: 4, H: 3 }, { L: 3, W: 10, H: 2.8 }])
      for (const area of areas) {
        const cam = new THREE.PerspectiveCamera(45, aspect, 0.05, 200);
        const { target, dist } = frameBox(cam, box, dir, area);
        cam.position.copy(target).addScaledVector(dir, dist);
        cam.lookAt(target);
        cam.updateMatrixWorld();
        let w = 0;
        for (const x of [-0.5, 0.5]) for (const y of [0, 1]) for (const z of [-0.5, 0.5]) {
          const p = new THREE.Vector3(x * box.L, y * box.H, z * box.W).project(cam);
          assert.ok(p.x > area.left - 0.02 && p.x < area.right + 0.02 && p.y > area.bottom - 0.02 && p.y < area.top + 0.02, `${aspect} ${JSON.stringify(box)} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`);
          w = Math.max(w, Math.abs(p.x));
        }
        assert.ok(dist > 1 && dist < 80 && w > 0.2, `uzaklık ${dist}`);
      }
});
