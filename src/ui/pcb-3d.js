// PCB 3B önizleme: tasarlanan kart (bakır yollar, pedler, ipek baskı dokuya işlenmiş) ve üzerine dizilmiş
// parçaların gerçek ölçülü modelleri. Ayrı bir küçük three.js sahnesi; pencere kapanınca tamamen serbest bırakılır.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { studioEnv, disposeEnvs, useStudioTone, KEY_DIR } from '../render-env.js';
import { pcb, mm } from '../models/real/kit.js';
import { buildModel } from '../models/index.js';
import { padsOf } from '../pcb/place.js';
import { silkLines } from '../pcb/gerber.js';

/**
 * @param {HTMLElement} host
 * @returns {() => void} kapatma işlevi
 */
export function mountPcb3d(host, design, circuit) {
  const W = mm(design.board.w);
  const D = mm(design.board.h);
  const coarse = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(coarse ? 1.5 : 2, window.devicePixelRatio || 1));
  // tezgâhla aynı stüdyo ışığı ve ton eşleme: kart ve parçalar iki pencerede aynı görünür
  useStudioTone(renderer);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.innerHTML = '';
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b1d24);
  scene.environment = studioEnv(renderer);
  scene.environmentIntensity = 0.4;
  const sun = new THREE.DirectionalLight(0xfffaf2, 2.0);
  sun.position.copy(KEY_DIR).multiplyScalar(12);
  const rim = new THREE.DirectionalLight(0xdfe7f5, 0.5);
  rim.position.set(16, 12, -14);
  scene.add(sun, rim, new THREE.HemisphereLight(0xe6ecf5, 0x20222c, 0.15));

  // kart: maske rengi + yollar + pedler + ipek baskı (kanvas dokusu)
  const X = (x) => mm(x) - W / 2;
  const Z = (y) => mm(y) - D / 2;
  const board = pcb(W, D, {
    color: design.color || 'green',
    px: Math.min(220, Math.max(90, Math.round(2600 / Math.max(W, D)))),
    draw: (ctx, S) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // alt katman maskenin altından soluk görünür
      for (const L of ['B', 'F']) {
        ctx.strokeStyle = L === 'F' ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.25)';
        for (const t of design.tracks || []) {
          if (t.layer !== L) continue;
          ctx.lineWidth = S.r(mm(t.w));
          ctx.beginPath();
          t.pts.forEach(([x, y], i) => (i ? ctx.lineTo(S.x(X(x)), S.z(Z(y))) : ctx.moveTo(S.x(X(x)), S.z(Z(y)))));
          ctx.stroke();
        }
      }
      ctx.fillStyle = S.padCol;
      for (const p of padsOf(design)) {
        const r = S.r(mm(p.size / 2));
        if (p.shape === 'rect') ctx.fillRect(S.x(X(p.x)) - r, S.z(Z(p.y)) - r, 2 * r, 2 * r);
        else {
          ctx.beginPath();
          ctx.arc(S.x(X(p.x)), S.z(Z(p.y)), r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      for (const v of design.vias || []) {
        ctx.beginPath();
        ctx.arc(S.x(X(v.x)), S.z(Z(v.y)), S.r(mm((v.size ?? 0.8) / 2)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#111';
      for (const p of padsOf(design)) {
        ctx.beginPath();
        ctx.arc(S.x(X(p.x)), S.z(Z(p.y)), S.r(mm(p.drill / 2)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = S.silk;
      ctx.lineWidth = Math.max(1, S.r(mm(0.15)));
      for (const pl of silkLines(design)) {
        ctx.beginPath();
        pl.forEach(([x, y], i) => (i ? ctx.lineTo(S.x(X(x)), S.z(Z(y))) : ctx.moveTo(S.x(X(x)), S.z(Z(y)))));
        ctx.stroke();
      }
    },
  });
  scene.add(board);
  const top = board.userData.pcbT;

  // parçalar: kart üzerindeki yerleşime göre (kart dışı konnektörlerde 3B model konmaz)
  const byId = new Map(circuit.components.map((c) => [c.id, c]));
  for (const p of design.parts) {
    const c = byId.get(p.id);
    if (!c || p.fp.kind === 'conn') continue;
    let m;
    try {
      m = buildModel({ ...c, rot: p.rot, pos: { x: 0, z: 0 } });
    } catch {
      continue;
    }
    m.traverse((o) => o.name === 'terminal' && (o.visible = false));
    m.position.set(X(p.x), top, Z(p.y));
    m.rotation.y = ((p.rot | 0) * Math.PI) / 2;
    scene.add(m);
  }

  const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 200);
  const span = Math.max(W, D);
  camera.position.set(span * 0.55, span * 0.95, span * 1.1);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.update();

  let raf = 0;
  let alive = true;
  // yalnız kamera hareket ederken çiz (boşta GPU dinlenir)
  let dirty = 30;
  const size = () => {
    const w = Math.max(50, host.clientWidth);
    const h = Math.max(50, host.clientHeight);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    dirty = Math.max(dirty, 2);
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  size();
  controls.addEventListener('change', () => (dirty = Math.max(dirty, 2)));
  const loop = () => {
    if (!alive) return;
    controls.update();
    if (dirty > 0) {
      renderer.render(scene, camera);
      dirty--;
    }
    raf = requestAnimationFrame(loop);
  };
  loop();

  return () => {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    controls.dispose();
    // parça modellerinin malzeme/geometrileri ana sahneyle paylaşılabilir: dispose olayı ana çiziciyi de
    // etkileyeceğinden yalnız bu sahneye ait kart kaynakları bırakılır; GL bağlamı zaten tümüyle kapanır.
    board.traverse((o) => o.geometry?.dispose());
    board.userData.pcbTex?.dispose();
    board.userData.pcbMaps?.dispose();
    disposeEnvs(renderer);
    renderer.dispose();
    renderer.forceContextLoss?.();
    host.innerHTML = '';
  };
}
