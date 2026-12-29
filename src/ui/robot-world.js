// Robot dünyası penceresi: devredeki motorlar bir robot arabanın tekerleklerini, sensörler gövdedeki
// TCRT5000 / HC-SR04'ü sürer. Ayrı küçük three.js sahnesi; yalnızca bir şey değişince çizer.
import { surfStd } from '../models/real/surface.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createWorld, SCENES, SCENE_IDS, registerTrack, unregisterTrack, ROBOT, LINE_WIDTH, lineOffsets, SONAR_DIRS } from '../robot/world.js';
import { autoMap, advanceWithRobot, MOTOR_TYPES, applyMotors, clearEmf, worldOpts, scanAngle, btSend, ARM_KEYS } from '../robot/bind.js';
import { sumoRing, buildOpponent, buildLeader, buildParkedCar, buildBalancer, buildArmScene } from './robot-scenes.js';
import { OPP_LEVELS } from '../robot/sumo.js';
import { Telemetry } from '../robot/telemetry.js';
import { t } from '../i18n.js';
import { HUD_KEYS, hudKey, hudValue } from './robot-hud.js';
import { wmat, boxUV, patternCanvas, detailMaps, worldTier } from '../models/real/textures.js';
import { makePost } from './world-post.js';
import { hdAllowed, hdTexture, disposeHDSet, releaseHD } from '../content/textures.js';
import { PoseInterp, FollowRig } from './follow-cam.js';
import { buildLab } from './robot-lab.js';
import { buildTaskProps, buildTaskGear, taskFloor } from './robot-props3d.js';
import { makeWorldRenderer, applyBackdrop, shadowSize } from './world-render.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadTracks, addResult, leaderboard, codeSummary, GhostRecorder, ghostAt, saveGhost, loadGhost } from '../robot/tracks.js';
import { ICON } from './icons.js';
import './robot-window.css';

/** Tarayıcı depolaması (kapalıysa null: kayıtlar yalnızca oturumda kalmaz). */
function store() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmtT = (s) => (s == null ? '—' : `${s.toFixed(1).replace('.', ',')} s`);
const WALL_H = 14;

function floorTexture(track, hd = null) {
  const { w, h } = track.size;
  const k = Math.min(4, 2048 / Math.max(w, h));
  const cv = document.createElement('canvas');
  cv.width = Math.round(w * k);
  cv.height = Math.round(h * k);
  const g = cv.getContext('2d');
  const X = (x) => (x + w / 2) * k;
  const Z = (z) => (z + h / 2) * k;
  const base = track.table && track.task ? 0xd8b183 : track.kind === 'line' ? 0xeceff3 : track.kind === 'maze' ? 0xd9c9a8 : track.kind === 'sumo' ? 0x3a3f55 : 0xcfd6de;
  g.fillStyle = '#' + base.toString(16).padStart(6, '0');
  g.fillRect(0, 0, cv.width, cv.height);
  // malzeme deseni (vinil baskı / kontrplak / parke); pürüz ve normal haritası aynı tekrarla hizalanır
  let detail = null;
  if (worldTier() !== 'low') {
    const [kind, tint, T] = track.table && track.task ? ['wood', 0xd8b183, 80] : track.furniture ? ['parquet', 0xd29a62, 90] : track.kind === 'maze' ? ['wood', 0xe2cfa6, 70] : track.kind === 'sumo' ? ['concrete', 0x3a3f55, 80] : ['vinyl', base, 60];
    const rx = Math.max(1, Math.round(w / T));
    const ry = Math.max(1, Math.round(h / T));
    if (hd?.img) {
      // HD albedo (içerik paketi): gerçek ölçüde (tile_m), pürüz/normal haritası aynı tekrarla hizalanır
      const pat = g.createPattern(hd.img, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        const T = hd.tile_m * 100; // cm
        pat.setTransform(new DOMMatrix().scale((T * k) / hd.img.width, (T * k) / hd.img.height));
        g.fillStyle = pat;
        g.fillRect(0, 0, cv.width, cv.height);
        if (hd.tint) {
          g.globalCompositeOperation = 'multiply';
          g.fillStyle = '#' + tint.toString(16).padStart(6, '0');
          g.fillRect(0, 0, cv.width, cv.height);
          g.globalCompositeOperation = 'source-over';
        }
        detail = { kind, hd: true };
      }
    } else {
      const pc = patternCanvas(kind, tint);
      const pat = g.createPattern(pc, 'repeat');
      if (pat && typeof DOMMatrix !== 'undefined') {
        pat.setTransform(new DOMMatrix().scale(((w / rx) * k) / pc.width, ((h / ry) * k) / pc.height));
        g.fillStyle = pat;
        g.fillRect(0, 0, cv.width, cv.height);
        detail = { kind, rx, ry };
      }
    }
  }
  // 10 cm ızgara
  g.strokeStyle = track.furniture || track.table ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0.06)';
  g.lineWidth = 1;
  for (let x = -w / 2; x <= w / 2; x += 10) {
    g.beginPath();
    g.moveTo(X(x), 0);
    g.lineTo(X(x), cv.height);
    g.stroke();
  }
  for (let z = -h / 2; z <= h / 2; z += 10) {
    g.beginPath();
    g.moveTo(0, Z(z));
    g.lineTo(cv.width, Z(z));
    g.stroke();
  }
  // zemin bölgeleri (kaygan / renkli)
  for (const zn of track.zones || []) {
    g.fillStyle = zn.color || 'rgba(56,189,248,0.35)';
    g.fillRect(X(zn.x - zn.w / 2), Z(zn.z - zn.h / 2), zn.w * k, zn.h * k);
    if (zn.label) {
      g.fillStyle = 'rgba(15,23,42,0.55)';
      g.font = `${6 * k}px sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(zn.label, X(zn.x), Z(zn.z - zn.h / 2 + 5));
    }
  }
  // siyah bant
  g.strokeStyle = '#111';
  g.lineWidth = LINE_WIDTH * k;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  for (const L of track.lines) {
    g.setLineDash(L.dash ? L.dash.map((d) => d * k) : []);
    g.lineCap = L.dash ? 'butt' : 'round';
    g.beginPath();
    L.pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    if (L.closed) g.closePath();
    g.stroke();
  }
  g.setLineDash([]);
  g.fillStyle = '#111';
  for (const sp of track.spots || []) {
    g.beginPath();
    g.arc(X(sp.x), Z(sp.z), sp.r * k, 0, Math.PI * 2);
    g.fill();
  }
  if (track.task) taskFloor(g, track, X, Z, k);
  // başlangıç işareti ve hedef
  const s = track.start;
  if (track.kind !== 'sumo' && !track.furniture && !track.table && !track.paper && !track.dohyo) {
    // gerçek pistlerdeki gibi yere bantlanmış dama desenli başlangıç çizgisi (robotun arkasında, yöne dik)
    const th = s.th || 0;
    g.save();
    g.translate(X(s.x - Math.cos(th) * 13), Z(s.z - Math.sin(th) * 13));
    g.rotate(th);
    const cw = 2.5 * k;
    const n = 12;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? '#f4f4f2' : '#1c1d20';
        g.fillRect((j - 1) * cw, (i - n / 2) * cw, cw, cw);
      }
    }
    g.restore();
  }
  (track.checks || []).forEach((c, i) => {
    g.strokeStyle = '#f97316';
    g.lineWidth = 1.2 * k;
    g.setLineDash([4 * k, 3 * k]);
    g.beginPath();
    g.arc(X(c.x), Z(c.z), c.r * k, 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = 'rgba(249,115,22,0.85)';
    g.font = `bold ${7 * k}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(c.label || String(i + 1), X(c.x), Z(c.z));
  });
  if (track.goal) {
    const t = track.goal;
    g.fillStyle = 'rgba(34,197,94,0.45)';
    g.beginPath();
    g.arc(X(t.x), Z(t.z), t.r * k, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#14532d';
    g.font = `bold ${10 * k}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('🏁', X(t.x), Z(t.z));
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = worldTier() === 'high' ? 8 : 2;
  tex.userData.detail = detail;
  return tex;
}

/** Zemin malzemesi: pist tuvali + (kademeye göre) aynı desenle hizalı pürüz/normal haritası */
function floorMaterial(tr) {
  const map = floorTexture(tr);
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
  const det = map.userData.detail;
  if (det && !det.hd) {
    const d = detailMaps(det.kind, det.rx, -det.ry);
    const want = det.kind === 'parquet' ? 0.5 : det.kind === 'vinyl' ? 0.62 : 0.8;
    if (d.roughnessMap) {
      m.roughnessMap = d.roughnessMap;
      m.roughness = Math.min(1, want / d.meanR);
    }
    if (d.normalMap) {
      m.normalMap = d.normalMap;
      const ns = det.kind === 'vinyl' ? 0.25 : 0.6;
      m.normalScale.set(ns, ns);
    }
  }
  return m;
}

/** Pist zemini malzeme türü → içerik paketindeki HD doku ('grup/ad', albedo pist rengiyle tonlanır mı) */
const HD_FLOOR = { parquet: ['floor', 'oak', false], wood: ['bench', 'plywood', false], concrete: ['world', 'concrete', true], vinyl: ['world', 'vinyl', true] };

/**
 * HD pist zemini (masaüstü, Yüksek kademe, içerik paketi varsa): pist tuvali HD albedoyla yeniden çizilir, HD pürüz ve
 * normal haritası aynı gerçek ölçüyle hizalanır. ready(): yeniden çizim iste. Dönen söz: takıldıysa true.
 */
function hdFloor(tr, floor, ready) {
  const det = floor.material.map?.userData?.detail;
  const spec = det && HD_FLOOR[det.kind];
  if (!spec || worldTier() !== 'high' || !hdAllowed('high')) return Promise.resolve(false);
  return hdTexture(spec[0], spec[1], { owner: 'robot' }).then((set) => {
    if (!set) return false;
    const m = floor.material;
    if (!floor.parent || m.userData.disposed) return disposeHDSet(set, 'robot'), false;
    const { w, h } = tr.size;
    const tex = floorTexture(tr, { img: set.map.image, tile_m: set.tile_m, tint: spec[2] });
    // uzunluklar cm; tuval deseni üst kenardan (v = 1) başlar → v ekseninde tam sayıya kaydır
    const ru = w / 100 / set.tile_m;
    const rv = h / 100 / set.tile_m;
    for (const k of ['normalMap', 'roughnessMap']) {
      set[k].repeat.set(ru, rv);
      set[k].offset.set(0, Math.ceil(rv) - rv);
    }
    const old = m.map;
    m.map = tex;
    if (!(tr.ramps || []).length) old?.dispose(); // rampalar eski tuvali kullanır: sahneyle birlikte atılır
    m.roughnessMap?.dispose();
    m.normalMap?.dispose();
    m.roughnessMap = set.roughnessMap;
    m.roughness = 1;
    m.normalMap = set.normalMap;
    m.normalScale.set(1, 1);
    set.map.dispose(); // albedo tuvale çizildi
    set.aoMap?.dispose();
    m.needsUpdate = true;
    ready();
    return true;
  });
}

/** Rampa: zemin dokusunu taşıyan, yüksekliği world.ground'dan gelen ızgara yüzey + yan duvarlar. */
function rampMesh(world, r, tex, size) {
  const g = new THREE.Group();
  const nu = 24;
  const nv = 4;
  const c = Math.cos(r.dir || 0);
  const s = Math.sin(r.dir || 0);
  const pos = [];
  const uv = [];
  const idx = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu - 0.5) * r.w * 0.999;
      const v = (j / nv - 0.5) * r.d * 0.999;
      const x = r.x + u * c - v * s;
      const z = r.z + u * s + v * c;
      pos.push(x, world.ground(x, z).h + 0.05, z);
      uv.push((x + size.w / 2) / size.w, 1 - (z + size.h / 2) / size.h);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, color: 0xffe2b8, roughness: 0.85, side: THREE.DoubleSide }));
  top.receiveShadow = true;
  g.add(top);
  // yan yüzler (ahşap)
  const side = new THREE.MeshStandardMaterial({ color: 0x8b6b45, roughness: 0.8, side: THREE.DoubleSide });
  for (const sv of [-1, 1]) {
    const sp = [];
    const si = [];
    for (let i = 0; i <= nu; i++) {
      const u = (i / nu - 0.5) * r.w * 0.999;
      const v = (sv * r.d) / 2;
      const x = r.x + u * c - v * s;
      const z = r.z + u * s + v * c;
      sp.push(x, 0, z, x, world.ground(x, z).h, z);
      if (i < nu) si.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    sg.setIndex(si);
    sg.computeVertexNormals();
    g.add(new THREE.Mesh(sg, side));
  }
  return g;
}

function std(color, o = {}) {
  // atölye birimi cm: mikro doku 10 mm/birim ölçeğiyle döşenir
  const m = surfStd({ color, roughness: 0.6, metalness: 0, ...o });
  return m.setSurf({ unit: 10, env: 1 });
}

const BOARD = new Map();
/** Kartların üst yüzü: lehim maskesi, bakır yollar, serigrafi, IC ve pedler (tuval dokusu, önbellekli) */
function boardMat(kind) {
  const bkey = `${kind}|${worldTier()}`;
  if (BOARD.has(bkey)) return BOARD.get(bkey);
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 200;
  const g = cv.getContext('2d');
  const uno = kind === 'uno';
  g.fillStyle = uno ? '#0a7383' : '#b3161e';
  g.fillRect(0, 0, 256, 200);
  // bakır yollar (maskenin altından hafif parlak)
  g.strokeStyle = uno ? 'rgba(120,220,230,0.28)' : 'rgba(255,140,140,0.3)';
  g.lineWidth = 2;
  let sd = uno ? 3 : 9;
  const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const x = 20 + r() * 216;
    const y = 20 + r() * 160;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 60, y);
    g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60);
    g.stroke();
  }
  // pedler ve delikler
  g.fillStyle = '#d8c27a';
  for (let i = 0; i < 18; i++) {
    g.beginPath();
    g.arc(30 + i * 11, 12, 3.2, 0, Math.PI * 2);
    g.arc(30 + i * 11, 188, 3.2, 0, Math.PI * 2);
    g.fill();
  }
  for (const [x, y] of [[8, 8], [248, 8], [8, 192], [248, 192]]) {
    g.fillStyle = '#e8e8e8';
    g.beginPath();
    g.arc(x, y, 6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(x, y, 3.5, 0, Math.PI * 2);
    g.fill();
  }
  // entegre
  g.fillStyle = '#16171a';
  if (uno) g.fillRect(110, 110, 110, 30);
  else g.fillRect(70, 60, 110, 80);
  g.fillStyle = '#cfd3d8';
  for (let i = 0; i < (uno ? 14 : 8); i++) {
    if (uno) {
      g.fillRect(114 + i * 7.6, 104, 3, 6);
      g.fillRect(114 + i * 7.6, 140, 3, 6);
    } else g.fillRect(76 + i * 13, 140, 5, 14);
  }
  // serigrafi
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.font = 'bold 22px Arial';
  g.fillText(uno ? 'UNO' : 'L298N', uno ? 30 : 80, uno ? 70 : 40);
  g.font = '12px Arial';
  g.fillText(uno ? 'ARDUINO' : 'MOTOR DRIVER', uno ? 30 : 80, uno ? 90 : 176);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // Yüksek kipte maske altındaki yol / via kabartısı ve maske parlaklığı (pürüz + normal haritası)
  const d = detailMaps('pcb', 3, 2.4);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: d.roughnessMap ? 0.42 / d.meanR : 0.42, metalness: 0.05, roughnessMap: d.roughnessMap, normalMap: d.normalMap });
  m.userData.shared = true;
  BOARD.set(bkey, m);
  return m;
}

let SIDEWALL = null;
/** Lastik yanağı: kalıp halkaları, ebat yazısı ve ince kabartılar (tuval; kademe başına bir kez) */
function sidewallMat() {
  const key = worldTier();
  if (SIDEWALL?.key === key) return SIDEWALL.m;
  const N = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d');
  g.fillStyle = '#1b1b1d';
  g.fillRect(0, 0, N, N);
  const c = N / 2;
  g.strokeStyle = '#2a2a2d';
  for (const [r, w] of [[124, 4], [104, 2], [86, 3]]) {
    g.lineWidth = w;
    g.beginPath();
    g.arc(c, c, r, 0, Math.PI * 2);
    g.stroke();
  }
  // kenar kabartıları
  g.fillStyle = '#262628';
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    g.save();
    g.translate(c + Math.cos(a) * 116, c + Math.sin(a) * 116);
    g.rotate(a);
    g.fillRect(-3, -1.5, 6, 3);
    g.restore();
  }
  // yazı (kalıp baskısı: zeminden biraz açık)
  g.fillStyle = '#3a3a3e';
  g.font = 'bold 15px Arial';
  g.textAlign = 'center';
  const txt = '65×26 mm  •  RUBBER  •  ';
  for (let i = 0; i < txt.length * 2; i++) {
    const ch = txt[i % txt.length];
    const a = (i / (txt.length * 2)) * Math.PI * 2;
    g.save();
    g.translate(c + Math.cos(a) * 95, c + Math.sin(a) * 95);
    g.rotate(a + Math.PI / 2);
    g.fillText(ch, 0, 5);
    g.restore();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = worldTier() === 'high' ? 8 : 2;
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0 });
  m.userData.shared = true;
  SIDEWALL = { key, m };
  return m;
}

/** Basit robot araba modeli (cm). Yerel +x ileri, +z sağ. */
export function buildRobot(o = {}) {
  const nLines = o.lines || 0;
  const nSonars = o.sonars || 0;
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  // şasi: 2WD kitlerdeki gibi 3 mm şeffaf akrilik plaka (hafif gri-mavi ton, cilalı) + delik dizisi
  add(new RoundedBoxGeometry(21, 0.3, 13.5, 2, 0.12), wmat(null, 0xd6e2ea, { rough: 0.06, clearcoat: 1, opacity: 0.42 }), 0.5, 5.2, 0);
  const holeMat = wmat(null, 0x5d6670, { rough: 0.5 });
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10), holeMat, 8.2 - i * 0.9, 5.2, i % 2 ? 5.9 : -5.9);
  // TT motorlar: sarı plastik gövde + gümüş motor kutusu + vida başları
  const yellow = wmat('plastic', 0xe8b830, { rough: 0.5, repeat: 0.5 }); // TT dişli kutusu: mat sarı ABS
  const can = wmat('brushed', 0xc9ced6, { metal: 0.9, rough: 0.3 });
  const wheels = [];
  for (const side of [-1, 1]) {
    add(new RoundedBoxGeometry(5.6, 2.2, 2.2, 2, 0.35), yellow, 0.7, 3.3, side * 3.6);
    const motor = add(new THREE.CylinderGeometry(1.05, 1.05, 2.4, 20), can, -3.3, 3.3, side * 3.6);
    motor.rotation.z = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 8), can, 1.6, 4.45, side * 3.6);
    add(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 8), can, -0.6, 4.45, side * 3.6);
    const w = new THREE.Group();
    w.position.set(0, ROBOT.wheelR, side * (ROBOT.track / 2));
    // lastik: sırtta ok desenli diş (normal haritası), jant: sarı plastik disk + 6 kol
    const treadMat = wmat('tread', 0x1a1a1b, { rough: 0.85, repeat: [3, 1], rotate: Math.PI / 2, normal: 1.4 });
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(ROBOT.wheelR, ROBOT.wheelR, 2.6, 48), worldTier() === 'low' ? treadMat : [treadMat, sidewallMat(), sidewallMat()]);
    tire.rotation.x = Math.PI / 2;
    tire.castShadow = true;
    const rimMat = wmat('plastic', 0xe9bd2c, { rough: 0.45, repeat: 0.3 });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(ROBOT.wheelR * 0.62, ROBOT.wheelR * 0.62, 2.5, 28), rimMat);
    rim.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.6, 2.6), rimMat);
    const hub2 = hub.clone();
    hub2.rotation.z = Math.PI / 3;
    const hub3 = hub.clone();
    hub3.rotation.z = -Math.PI / 3;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.7, 12), wmat(null, 0x9aa1a9, { metal: 0.9, rough: 0.3 }));
    cap.rotation.x = Math.PI / 2;
    w.add(tire, rim, hub, hub2, hub3, cap);
    g.add(w);
    wheels.push(w);
  }
  // sarhoş teker: krom bilye + pirinç gövde
  add(new THREE.SphereGeometry(1.2, 24, 16), wmat(null, 0xdfe3e8, { metal: 1, rough: 0.12 }), -8, 1.2, 0);
  add(new THREE.CylinderGeometry(1.4, 1.6, 1.2, 20), wmat('brushed', 0xc9a44a, { metal: 0.9, rough: 0.35 }), -8, 2.4, 0);
  for (const [dx, dz] of [[-8, -1.6], [-8, 1.6]]) add(new THREE.CylinderGeometry(0.35, 0.35, 2.6, 8), wmat(null, 0xc0c4cc, { metal: 0.9, rough: 0.3 }), dx, 3.9, dz);
  // Arduino Uno (baskı devre dokusu, başlıklar, USB, ATmega), L298N (kırmızı kart + alüminyum soğutucu), 2×18650 yuva
  add(new THREE.BoxGeometry(6.9, 0.18, 5.3), boardMat('uno'), -1.5, 5.55, -2.8);
  add(new THREE.BoxGeometry(1.6, 1.1, 1.2), wmat('brushed', 0xc9ced6, { metal: 0.95, rough: 0.25 }), -4.4, 6.2, -4.2);
  add(new THREE.BoxGeometry(3.4, 0.35, 0.9), wmat('plastic', 0x15161a, { rough: 0.5 }), -1.2, 5.85, -3.1);
  for (const dz of [-5.15, -0.55]) add(new THREE.BoxGeometry(5.2, 0.75, 0.25), wmat('plastic', 0x111214, { rough: 0.6 }), -1.3, 6.0, dz);
  add(new THREE.BoxGeometry(4.3, 0.18, 4.3), boardMat('l298'), 3.5, 5.55, 3.3);
  const sink = wmat('anodized', 0x2b2e35, { metal: 0.7, rough: 0.45 });
  add(new THREE.BoxGeometry(2.4, 0.4, 2.4), sink, 3.5, 5.85, 3.3);
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(2.4, 2.2, 0.16), sink, 3.5, 7.1, 3.3 - 1.1 + i * 0.44);
  for (const dz of [1.6, 2.4, 4.2, 5.0]) add(new THREE.BoxGeometry(0.7, 0.8, 0.6), wmat('plastic', 0x1e5ad8, { rough: 0.4 }), 5.3, 5.95, dz);
  add(new RoundedBoxGeometry(7.6, 1.9, 4.4, 2, 0.25), wmat('plastic', 0x161719, { rough: 0.55, repeat: 0.4 }), -5.5, 6.3, 3.6);
  for (const dz of [-1, 1]) {
    const cell = add(new THREE.CylinderGeometry(0.9, 0.9, 6.5, 24), wmat(null, 0x1f3f8f, { rough: 0.3, clearcoat: 0.6 }), -5.5, 6.8, 3.6 + dz * 1);
    cell.rotation.z = Math.PI / 2;
    const tip = add(new THREE.CylinderGeometry(0.35, 0.35, 6.9, 12), wmat(null, 0xd9dce1, { metal: 1, rough: 0.25 }), -5.5, 6.8, 3.6 + dz * 1);
    tip.rotation.z = Math.PI / 2;
  }
  // kablolar (motor → L298N, pil → L298N, Uno → L298N): parlak PVC kılıflı eğri tüpler
  const cable = (pts, color) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    // Dupont kablo: Ø1.6 mm PVC kılıf
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.08, 6), wmat(null, color, { rough: 0.4 }));
    m.castShadow = true;
    g.add(m);
  };
  cable([[1, 3.6, -4.6], [1.6, 5.0, -3.4], [2, 6.0, -2], [2.9, 6.1, 0.2], [3.5, 5.9, 1.6]], 0xb91c1c);
  cable([[1, 3.6, 4.6], [1.8, 4.8, 4.9], [2.6, 5.4, 4.8], [3.8, 5.9, 4.6]], 0x141416);
  cable([[-5.5, 7.4, 1.4], [-3.2, 7.2, 1.3], [-1, 7.0, 1.2], [1.2, 6.6, 1.7], [2.4, 6, 2.2]], 0xb91c1c);
  cable([[-1, 5.9, -0.6], [0, 6.6, 0], [1, 6.8, 0.6], [2.6, 5.9, 1.8]], 0xd9a400);
  cable([[-2, 5.9, -0.4], [-0.6, 6.5, 0.4], [0.5, 6.6, 1.2], [2.8, 5.9, 2.4]], 0x16a34a);
  // ince detaylar (Pil tasarrufu kipinde yok): pirinç ara direkler + vidalar, Uno başlık pinleri, DC jak, kristal,
  // klemens vidaları, Dupont konnektör gövdeleri. Tekrarlayan küçük parçalar tek çizimde (InstancedMesh).
  if (worldTier() !== 'low') {
    const inst = (geo, mat, pts, rot = null) => {
      const im = new THREE.InstancedMesh(geo, mat, pts.length);
      const o3 = new THREE.Object3D();
      pts.forEach((p, i) => {
        o3.position.set(p[0], p[1], p[2]);
        if (rot) o3.rotation.set(...rot);
        o3.updateMatrix();
        im.setMatrixAt(i, o3.matrix);
      });
      im.castShadow = true;
      g.add(im);
      return im;
    };
    const brass = wmat('brushed', 0xc9a44a, { metal: 0.95, rough: 0.3 });
    const steel = wmat('brushed', 0xd4d8de, { metal: 0.95, rough: 0.28 });
    const corners = [
      [-4.6, -5.1], [1.6, -5.1], [-4.6, -0.5], [1.6, -0.5], // Uno
      [1.7, 1.5], [5.3, 1.5], [1.7, 5.1], [5.3, 5.1], // L298N
    ];
    inst(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 6), brass, corners.map(([x, z]) => [x, 5.6 - 0.18, z]));
    inst(new THREE.CylinderGeometry(0.3, 0.3, 0.16, 12), steel, corners.map(([x, z]) => [x, 5.72, z]));
    // Uno dişi başlıkların üstünde pin delikleri (altın)
    const pins = [];
    for (const dz of [-5.15, -0.55]) for (let i = 0; i < 18; i++) pins.push([-3.75 + i * 0.29, 6.38, dz]);
    inst(new THREE.BoxGeometry(0.12, 0.02, 0.12), wmat(null, 0xd4af37, { metal: 1, rough: 0.25 }), pins);
    // DC jak + kristal + reset düğmesi
    add(new THREE.BoxGeometry(1.4, 1.1, 0.9), wmat('plastic', 0x101113, { rough: 0.5 }), -4.5, 6.2, -1.5);
    const xtal = add(new RoundedBoxGeometry(0.9, 0.3, 0.35, 2, 0.12), steel, -0.6, 5.79, -2.0);
    xtal.castShadow = false;
    add(new THREE.BoxGeometry(0.5, 0.25, 0.5), wmat('plastic', 0xd1d5db, { rough: 0.5 }), -3.6, 5.77, -0.9);
    add(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10), wmat('plastic', 0xb91c1c, { rough: 0.4 }), -3.6, 5.95, -0.9);
    // L298N klemens vidaları (yarıklı baş)
    const screws = [1.6, 2.4, 4.2, 5.0].map((dz) => [5.3, 6.36, dz]);
    inst(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 12), steel, screws);
    inst(new THREE.BoxGeometry(0.42, 0.04, 0.06), wmat(null, 0x30343a, { rough: 0.6 }), screws.map(([x, y, z]) => [x, y + 0.03, z]));
    // Dupont konnektör gövdeleri (kablo uçlarında siyah plastik)
    const ends = [[3.5, 5.9, 1.6], [3.8, 5.9, 4.6], [2.4, 6, 2.2], [2.6, 5.9, 1.8], [2.8, 5.9, 2.4], [-1, 5.9, -0.6], [-2, 5.9, -0.4]];
    inst(new THREE.BoxGeometry(0.25, 0.25, 1.4), wmat('plastic', 0x0f1012, { rough: 0.45 }), ends.map(([x, y, z]) => [x, y + 0.15, z]));
  }
  // çizgi sensörleri: ön alt; gösterge LED'i
  const lineLeds = [];
  const irRays = [];
  lineOffsets(nLines || 0, o.sensorSpan).forEach((o) => {
    if (!nLines) return;
    // TCRT5000 modülü: 32×14 mm mavi kart, altta siyah sensör bloğu (IR LED + fototransistör), pirinç ara direk
    add(new THREE.BoxGeometry(3.2, 0.16, 1.4), wmat('pcb', 0x1d4fb8, { rough: 0.4 }), ROBOT.lineAhead - 0.8, 1.6, o);
    add(new THREE.BoxGeometry(1.0, 0.6, 0.5), wmat('plastic', 0x121315, { rough: 0.35 }), ROBOT.lineAhead, 1.22, o);
    add(new THREE.CylinderGeometry(0.15, 0.15, 3.4, 6), wmat('brushed', 0xc9a44a, { metal: 0.9, rough: 0.35 }), ROBOT.lineAhead - 2, 3.4, o);
    // gösterge: SMD LED (0805), çizgi algılanınca renk değiştirir
    const led = add(new THREE.BoxGeometry(0.2, 0.1, 0.13), new THREE.MeshBasicMaterial({ color: 0x22c55e }), ROBOT.lineAhead - 1.6, 1.72, o + 0.4);
    lineLeds.push(led);
    // IR ışını (zemine inen kırmızımsı koni)
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.1, depthWrite: false }));
    ray.position.set(ROBOT.lineAhead, 0.5, o);
    g.add(ray);
    irRays.push(ray);
  });
  // ultrason sensörleri: ön / sağ / sol
  const sonarBeams = [];
  let scanHead = null;
  for (let i = 0; i < Math.min(3, nSonars || 0); i++) {
    const dir = SONAR_DIRS[i];
    const s = new THREE.Group();
    const ahead = i === 0 ? ROBOT.sonarAhead : 0;
    const side = i === 1 ? ROBOT.radius - 3 : i === 2 ? -(ROBOT.radius - 3) : 0;
    s.position.set(ahead + (i === 0 ? 3 : 0), 7.4 + (i === 0 && o.scan ? 3 : 0), side);
    s.rotation.y = -dir;
    if (i === 0 && o.scan) {
      // SG90 servo gövdesi (mavi) + kol; sonar kolun üstünde döner
      add(new THREE.BoxGeometry(2.3, 2.2, 1.2), wmat('plastic', 0x2f4fa8, { rough: 0.35 }), ahead + 3, 6.6, 0);
      scanHead = s;
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 4.5), wmat('pcb', 0x2f5fd0, { rough: 0.4, repeat: [1, 2] }));
    s.add(board);
    for (const dz of [-1.3, 1.3]) {
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 18), wmat('brushed', 0xd1d5db, { metal: 0.85, rough: 0.28 }));
      eye.rotation.z = Math.PI / 2;
      eye.position.set(0.7, 0, dz);
      s.add(eye);
      // gözenekli metal tel örgü kapak (dönüştürücü önü)
      const grille = new THREE.Mesh(new THREE.CircleGeometry(0.68, 18), wmat('fabric', 0x9aa0a8, { metal: 0.7, rough: 0.55, repeat: 3, normal: 1.5 }));
      grille.rotation.y = Math.PI / 2;
      grille.position.set(1.31, 0, dz);
      s.add(grille);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.02, 1, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.z = -Math.PI / 2;
    s.add(beam);
    g.add(s);
    sonarBeams.push(beam);
  }
  // 5'li çizgi dizisi: ön altta siyah çubuk + 5 IR ışını
  const arrayRays = [];
  if (o.array) {
    add(new THREE.BoxGeometry(2, 0.16, 9), wmat('pcb', 0x16181c, { rough: 0.45 }), ROBOT.arrayAhead, 1.3, 0);
    add(new THREE.BoxGeometry(0.4, 4, 0.4), std(0x777777, { metalness: 0.6 }), ROBOT.arrayAhead - 0.8, 3.2, -3.5);
    add(new THREE.BoxGeometry(0.4, 4, 0.4), std(0x777777, { metalness: 0.6 }), ROBOT.arrayAhead - 0.8, 3.2, 3.5);
    for (let i = 0; i < 5; i++) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.1, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.1, depthWrite: false }));
      ray.position.set(ROBOT.arrayAhead, 0.6, (i - 2) * ROBOT.arraySpacing);
      g.add(ray);
      arrayRays.push(ray);
    }
  }
  // tekerlek enkoder diskleri (iç yüzde, tekerlekle döner)
  if (o.encoders) {
    wheels.forEach((w, i) => {
      if (i >= o.encoders) return;
      const side = i === 0 ? -1 : 1;
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 20), std(0x18181b, { roughness: 0.5 }));
      disk.rotation.x = Math.PI / 2;
      disk.position.set(0, 0, -side * 1.9);
      w.add(disk);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const hole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.14), std(0xe5e7eb));
        hole.position.set(Math.cos(a) * 1, Math.sin(a) * 1, -side * 1.9);
        w.add(hole);
      }
      add(new THREE.BoxGeometry(1.2, 2.2, 0.9), std(0x111111), 0.9, 3.2, side * 4.4);
    });
  }
  // Sharp IR (siyah gövde, iki göz) ve ışını
  let irBeam = null;
  if (o.ir) {
    add(new THREE.BoxGeometry(1.3, 1.4, 3), wmat('plastic', 0x16171a, { rough: 0.4 }), ROBOT.irAhead - 0.6, 3.6, 0);
    irBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff2d55, transparent: true, opacity: 0.16, depthWrite: false }));
    irBeam.rotation.z = -Math.PI / 2;
    irBeam.position.y = 3.6;
    g.add(irBeam);
  }
  // renk sensörü kartı + beyaz LED lekesi
  let colorSpot = null;
  if (o.color) {
    add(new THREE.BoxGeometry(2, 0.16, 2), wmat('pcb', 0x1546a3, { rough: 0.4 }), ROBOT.colorAt[0], 1.5, ROBOT.colorAt[1]);
    colorSpot = new THREE.Mesh(new THREE.CircleGeometry(0.8, 18), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
    colorSpot.rotation.x = -Math.PI / 2;
    colorSpot.position.set(ROBOT.colorAt[0], 0.12, ROBOT.colorAt[1]);
    g.add(colorSpot);
  }
  // tamponlar (mikro switch + plaka)
  const bumpers = [];
  for (let i = 0; i < (o.bumpers || 0); i++) {
    const side = o.bumpers === 1 ? 0 : i === 0 ? -1 : 1;
    // her plakanın kendi malzemesi: basılınca yalnız o plaka kızarır (önbellekteki ortak malzeme boyanmaz)
    const plate = add(new THREE.BoxGeometry(0.3, 2, o.bumpers === 1 ? 12 : 6), wmat('brushed', 0xb5bcc4, { metal: 0.8, rough: 0.35 }).clone(), 10.6, 2.8, side * 3.4);
    add(new THREE.BoxGeometry(1.4, 1, 1), std(0x111111), 9.8, 4.2, side * 3.4);
    bumpers.push(plate);
  }
  // LDR gözleri: önde ±30° dışa bakan, kırmızı yüzlü fotodirençler (küçük direk üstünde)
  for (let i = 0; i < Math.min(2, o.ldrs || 0); i++) {
    const side = o.ldrs === 1 ? 0 : i === 0 ? -1 : 1;
    add(new THREE.CylinderGeometry(0.25, 0.25, 2.4, 6), std(0x9ca3af, { metalness: 0.5 }), 8, 4.6, side * 4);
    const eye = add(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 16), std(0xb91c1c, { roughness: 0.4 }), 8.3, 6, side * 4);
    eye.rotation.z = Math.PI / 2;
    eye.rotation.y = -side * 0.52;
  }
  const gear = buildTaskGear(add, g, o);
  g.rotation.order = 'YZX';
  return { g, ...gear, wheels, lineLeds, sonarBeams, irRays, arrayRays, irBeam, colorSpot, bumpers, scanHead };
}


export class RobotWindow {
  /**
   * @param modal #robot-modal
   * @param o { getCircuit(), getSim(), isRunning(), toggleRun(), resetSim(), occlude(on), toast(m,k), onDone(trackId, stats) }
   */
  constructor(modal, o) {
    this.m = modal;
    this.o = o;
    this.trackId = 'oval';
    this.cam = 'follow';
    this.map = null;
    for (const t of loadTracks(store())) registerTrack(t);
    this.rec = new GhostRecorder();
    this.showGhost = true;
    this.world = createWorld(this.trackId);
    modal.innerHTML = `
      <div class="modal-card rw-card" role="dialog" aria-modal="true" aria-label="Robot dünyası">
        <div class="modal-head"><div><h2>${ICON.robot} Robot dünyası</h2><p class="muted">Devrendeki motorlar tekerlekleri, sensörler gerçek pisti görür. Kodu değiştir, robotun nasıl davrandığını izle.</p></div><button type="button" class="ds-close" title="Kapat (Esc)">${ICON.close}</button></div>
        <div class="rw-body">
          <div class="rw-view"><div class="rw-canvas"></div><div class="rw-hud no-i18n"></div><div class="rw-done" hidden>🏁 Görev tamamlandı!</div><canvas class="rw-tele" hidden></canvas>
            <div class="rw-bar">
              <button type="button" class="primary rw-run"></button>
              <button type="button" class="rw-reset" title="Robotu başa al, programı yeniden başlat">${ICON.reset} Baştan</button>
              <div class="rw-seg seg2" role="group" aria-label="Kamera">
                <button type="button" data-cam="follow">Takip</button>
                <button type="button" data-cam="top">Üstten</button>
                <button type="button" data-cam="free">Serbest</button>
              </div>
            </div><button type="button" class="rw-chip" hidden></button></div>
          <div class="rw-brief"></div>
          <aside class="rw-side">
            <div class="rw-tabs" role="tablist" aria-label="${t('Robot penceresi bölümleri')}">
              <button type="button" role="tab" data-tab="ogren">${ICON.lessons} ${t('Öğren')}</button>
              <button type="button" role="tab" data-tab="kodla">${ICON.code} ${t('Kodla')}</button>
              <button type="button" role="tab" data-tab="pist">${ICON.flask} ${t('Pist')}</button>
            </div>
            <div class="rw-pane rw-learn" data-pane="ogren" hidden></div>
            <div class="rw-pane rw-code" data-pane="kodla" hidden></div>
            <div class="rw-pane rw-set" data-pane="pist">
            <label class="rw-field">Pist <select class="rw-track"></select></label>
            <button type="button" class="rw-edit" title="Kendi pistini çiz: çizgi, duvar, engel, rampa, renkli bölge, kontrol noktası">${ICON.edit} Pist editörü</button>
            <p class="rw-goal muted"></p>
            <label class="rw-check"><input type="checkbox" class="rw-trail" checked> İzi göster</label>
            <label class="rw-check" title="Sonar ölçümlerinden doluluk ızgarası: ışın boyunca boş (mavi), uçta engel (kırmızı)"><input type="checkbox" class="rw-occ"> ${ICON.compass} Harita (sonar)</label>
            <div class="rw-telebox"><label class="rw-check" title="Son 10 saniye: sol/sağ motor gerilimi, hız ve ana sensör — PID ayarı için"><input type="checkbox" class="rw-teleon"> ${ICON.chart} Telemetri</label><button type="button" class="rw-telecsv" title="Telemetriyi CSV olarak kaydet" hidden>${ICON.download} CSV</button><button type="button" class="rw-teleprint" title="Grafiği yazdır" aria-label="Grafiği yazdır" hidden>${ICON.print}</button></div>
            <p class="muted rw-telestat" hidden></p>
            <div class="rw-ctl"></div>
            <div class="rw-race"></div>
            <h4>Bağlantılar</h4>
            <div class="rw-map"></div>
            </div>
          </aside>
        </div>
      </div>`;
    const $ = (s) => modal.querySelector(s);
    this.$ = $;
    $('.ds-close').onclick = () => this.close();
    modal.addEventListener('click', (e) => e.target === modal && this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        e.stopPropagation();
        this.close();
      }
    });
    $('.rw-track').onchange = (e) => this.setTrack(e.target.value);
    this._renderTrackSelect();
    $('.rw-edit').onclick = () => this.openEditor();
    $('.rw-run').onclick = () => {
      this.o.toggleRun();
      this._syncRun();
    };
    $('.rw-reset').onclick = () => this.restart();
    $('.rw-trail').onchange = (e) => {
      this.showTrail = e.target.checked;
      if (this.trailLine) this.trailLine.visible = this.showTrail;
      this._dirty = 2;
    };
    $('.rw-occ').onchange = (e) => {
      this.showOcc = e.target.checked;
      if (this.occMesh) this.occMesh.visible = this.showOcc;
      this._occVer = -1;
      this._dirty = 2;
    };
    this.tele = new Telemetry(10);
    $('.rw-teleon').onchange = (e) => this.setTelemetry(e.target.checked);
    $('.rw-teleprint').onclick = () => this.o.print?.((q) => ({ title: t('Robot telemetrisi'), charts: q.telemetryCharts(this.tele.rows, this.tele.sensorLabel, t) }));
    $('.rw-telecsv').onclick = () => {
      if (!this.tele.rows.length) return this.o.toast?.('Henüz telemetri yok: robotu çalıştır.', 'warn');
      this.o.save?.({ name: `robot-telemetri-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`, data: this.tele.csv(), mime: 'text/csv', filters: [{ name: 'CSV', extensions: ['csv'] }] });
    };
    modal.querySelectorAll('[data-cam]').forEach((b) => (b.onclick = () => this.setCam(b.dataset.cam)));
    modal.querySelectorAll('.rw-tabs [data-tab]').forEach((b) => (b.onclick = () => this.setTab(b.dataset.tab)));
    // Bluetooth kumanda: ok tuşları / WASD (pencere açıkken, yazı alanında değilken)
    const KEYS = { ArrowUp: 'F', ArrowDown: 'B', ArrowLeft: 'L', ArrowRight: 'R', w: 'F', s: 'B', a: 'L', d: 'R' };
    this._held = null;
    document.addEventListener('keydown', (e) => {
      if (!this.isOpen || !this.map?.bt || e.repeat || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const k = KEYS[e.key];
      if (!k) return;
      e.preventDefault();
      this._held = e.key;
      this._bt(k);
    });
    document.addEventListener('keyup', (e) => {
      if (!this.isOpen || !this.map?.bt || e.key !== this._held) return;
      this._held = null;
      this._bt('S');
    });
  }

  _renderTrackSelect() {
    const sel = this.$('.rw-track');
    const ids = Object.keys(SCENES).filter((id) => !SCENES[id].school || id === this.trackId);
    const opt = (id) => `<option value="${esc(id)}">${esc(SCENES[id].name)}</option>`;
    const builtin = ids.filter((id) => !SCENES[id].custom);
    const mine = ids.filter((id) => SCENES[id].custom);
    sel.innerHTML = builtin.map(opt).join('') + (mine.length ? `<optgroup label="Kendi pistlerim">${mine.map(opt).join('')}</optgroup>` : '');
    sel.value = this.trackId;
    void SCENE_IDS;
  }

  /** Pist editörünü aç (geçerli pist kullanıcınınsa onu düzenler). */
  async openEditor() {
    if (!this.editor) {
      const { TrackEditor } = await import('./track-editor.js');
      this.editor = new TrackEditor({
        store: store(),
        toast: (m, k) => this.o.toast?.(m, k),
        onSaved: (t) => {
          registerTrack(t);
          this._renderTrackSelect();
          if (t.id === this.trackId) this.setTrack(t.id);
        },
        onDeleted: (id) => {
          unregisterTrack(id);
          if (this.trackId === id) this.setTrack('oval');
          this._renderTrackSelect();
        },
        onTest: (t) => {
          registerTrack(t);
          this._renderTrackSelect();
          this.setTrack(t.id);
          this.$('.rw-track').value = t.id;
          this.restart();
        },
      });
    }
    const cur = SCENES[this.trackId];
    this.editor.open(cur?.custom ? cur.editor : null);
  }

  /** Yarış bölümü: hayalet tur ve pistin skor tablosu. */
  _renderRace() {
    const host = this.$('.rw-race');
    const tr = this.world.track;
    const racing = !this.world.isArm && !['sumo', 'balance'].includes(tr.kind) && (tr.goal || tr.lines?.some((l) => l.closed));
    if (!racing) {
      host.innerHTML = '';
      return;
    }
    const lb = leaderboard(store(), this.trackId).slice(0, 5);
    const gh = loadGhost(store(), this.trackId);
    host.innerHTML = `<h4>Yarış</h4>
      <label class="rw-check"><input type="checkbox" class="rw-ghost" ${this.showGhost ? 'checked' : ''} ${gh ? '' : 'disabled'}> Hayalet tur${gh ? ` (en iyi ${fmtT(gh.time)})` : ' (henüz yok)'}</label>
      ${
        lb.length
          ? `<ol class="rw-lb">${lb.map((r, i) => `<li class="${i === this._lastRank - 1 ? 'new' : ''}"><b>${fmtT(r.time)}</b><span>${esc(r.date)}</span><small class="muted" title="${esc(r.code)}">${esc(r.robot || r.code || '')}</small></li>`).join('')}</ol>`
          : '<p class="muted rw-note">Skor tablosu boş: görevi bitirince süren buraya yazılır.</p>'
      }`;
    host.querySelector('.rw-ghost').onchange = (e) => {
      this.showGhost = e.target.checked;
      if (this.ghostMesh) this.ghostMesh.visible = this.showGhost;
      this._dirty = 2;
    };
  }

  /** Görev bitti: süreyi skor tablosuna ve daha hızlıysa hayalet tura yaz. */
  _finishRace() {
    const t = this.world.raceTime?.();
    if (t == null) return;
    const c = this.o.getCircuit();
    const board = c.components.find((x) => typeof x.props?.code === 'string');
    const st = this.world.stats;
    const { rank } = addResult(store(), this.trackId, { time: t, robot: c.name || '', code: codeSummary(board?.props.code), energy: st.energy, collisions: st.collisions });
    const better = saveGhost(store(), this.trackId, t, this.rec.samples.filter((s) => s[0] <= t + 0.05));
    this._lastRank = rank;
    if (rank) this.o.toast?.(`${fmtT(t)} — skor tablosunda ${rank}. sıra${better ? ' · yeni hayalet tur' : ''}`, 'ok');
    this._renderRace();
    if (better) this._buildGhost();
  }

  /** En iyi koşunun yarı saydam arabası. */
  _buildGhost() {
    if (this.ghostMesh) {
      this.scene?.remove(this.ghostMesh);
      this.ghostMesh.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      this.ghostMesh = null;
    }
    this.ghost = this.world.isArm || this.world.bal || this.world.opp ? null : loadGhost(store(), this.trackId);
    if (!this.ghost || !this.scene) return;
    const g = buildRobot({}).g;
    g.traverse((o) => {
      if (!o.material) return;
      o.material = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.28, depthWrite: false });
      o.castShadow = false;
    });
    g.visible = this.showGhost;
    this.ghostMesh = g;
    this.scene.add(g);
  }

  /** HC-05'e kumanda karakteri gönder. */
  _bt(ch) {
    const ok = btSend(this.o.getSim?.(), this.map, ch);
    const out = this.$('.rw-bt-last');
    if (out) out.textContent = ok ? `Son komut: ${ch}` : 'Simülasyon çalışmıyor: Başlat’a bas';
  }

  get isOpen() {
    return !this.m.hidden;
  }

  /** Ana döngü robotu ilerletsin mi? */
  get active() {
    if (!this.isOpen || !this.map) return false;
    return this.world.isArm ? this.map.arm.length >= 3 : !!(this.map.left || this.map.right);
  }

  /** @param o { track?, tab?: 'ogren'|'kodla'|'pist', project?: proje adı, step?: okul adımı } */
  open({ track, tab, project, step } = {}) {
    this.m.hidden = false;
    this.o.occlude(true);
    this.project = project || null;
    if (track && SCENES[track]) this.trackId = track;
    this._renderTrackSelect();
    const prev = this.world;
    this._rebind();
    if (this.renderer && this.world !== prev) {
      this._buildScene();
      this.setCam(this.cam);
    }
    this._mount();
    this.setCam(this.cam);
    this._syncRun();
    this.setTab(step ? 'ogren' : tab || (project || !this._hasRobot() ? 'ogren' : 'pist'), { step });
  }

  /** Devrede sürülecek bir robot (motor ya da kol servosu) var mı? */
  _hasRobot() {
    return !!(this.map?.left || this.map?.arm?.length);
  }

  /** Yan bölmenin sekmesi. Öğren ve Kodla bölmeleri ilk açılışta yüklenir. */
  setTab(id, opt = {}) {
    this.tab = id;
    this.m.querySelectorAll('.rw-tabs [data-tab]').forEach((b) => {
      b.classList.toggle('on', b.dataset.tab === id);
      b.setAttribute('aria-selected', b.dataset.tab === id);
    });
    this.m.querySelectorAll('.rw-pane').forEach((p) => (p.hidden = p.dataset.pane !== id));
    this.$('.rw-body').classList.toggle('wide', id !== 'pist');
    this.$('.rw-body').classList.toggle('coding', id === 'kodla');
    if (id === 'pist') return;
    void this._loadStudio().then((S) => {
      if (!this.isOpen || this.tab !== id) return;
      if (id === 'kodla') S.showCode(this);
      else S.showLearn(this, opt);
    });
  }

  _loadStudio() {
    return (this._studio ||= import('./robot-studio.js'));
  }

  close() {
    if (this.learn?.leave && !this.learn.leave()) return;
    this.m.hidden = true;
    this.o.occlude(false);
    clearEmf(this.o.getCircuit());
    this._unmount();
  }

  setTrack(id) {
    this.trackId = id;
    this._rebind(true);
    this._buildScene();
    this.setCam(this.cam);
  }

  /** Robotu başa al ve programı baştan başlat. */
  restart() {
    this.world.reset();
    if (this.occMesh) {
      const { cv, tex } = this.occMesh.userData;
      cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      tex.needsUpdate = true;
      this._occStats = null;
      this._occVer = -1;
    }
    this.rec.reset();
    clearEmf(this.o.getCircuit());
    this.$('.rw-done').hidden = true;
    this._doneShown = false;
    this.o.resetSim();
    this._poseSnap = true;
    this.rig?.reset();
    this._dirty = 2;
    this.learn?.restarted?.();
  }

  /** Kodu karta yükle, robotu başa al ve çalıştır. */
  runCode(board, code) {
    this.o.loadCode(board, code);
    this.restart();
    this._syncRun();
  }

  setCam(mode) {
    this._camMoved = false;
    this.cam = mode;
    this.rig?.reset();
    this.m.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', b.dataset.cam === mode));
    if (!this.controls) return;
    this.controls.enabled = mode === 'free';
    // takip: dar açı, robot kadrajı doldurur; diğer kipler geniş
    const fov = mode === 'follow' && !this.world.isArm ? 40 : 45;
    if (this.camera.fov !== fov) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
    const { w, h } = this.world.track.size;
    if (this.world.isArm) {
      const top = mode === 'top';
      this.camera.position.set(top ? 6 : 42, top ? 70 : 34, top ? 2 : 30);
      this.controls.target.set(6, 6, 0);
      this.camera.lookAt(6, 6, 0);
      this.controls.update();
    } else if (mode !== 'follow') {
      const span = Math.max(w, h * 1.6);
      if (mode === 'top') {
        // pist kadrajı dolduracak yükseklik (en boy oranına göre)
        const tan = Math.tan((this.camera.fov * Math.PI) / 360);
        const y = Math.max((h * 0.56) / tan, (w * 0.54) / (tan * this.camera.aspect)) + 14;
        this.camera.position.set(0, y, y * 0.1);
      } else {
        // pistin eni kadraja sığsın (dar pencerede kamera geriler)
        const fit = (w * 0.5) / (Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect);
        const k = Math.max(1, fit / (span * 0.885));
        this.camera.position.set(0, span * 0.6 * k, span * 0.65 * k);
      }
      this.controls.target.set(0, 0, 0);
      this.camera.lookAt(0, 0, 0);
      this.controls.update();
    }
    this._dirty = 2;
  }

  /** Ana döngüden: simülasyonu robot dünyasıyla birlikte ilerlet. */
  advance(sim, simDt) {
    const c = this.o.getCircuit();
    // ana sahne örtülü (20 Hz): kare aralığının ~%60'ı simülasyona; çizim bu pencerenin kendi döngüsünde
    const now = performance.now();
    const gap = this._advAt ? now - this._advAt : 50;
    this._advAt = now;
    const res = advanceWithRobot(sim, simDt, this.world, c, this.map, { budgetMs: Math.min(35, Math.max(10, gap * 0.6)) });
    this.learn?.tick?.();
    if (!this.world.isArm && !this._doneShown) this.rec.push(this.world.stats.time, this.world.robot);
    if (!this._doneShown && this.world.done()) {
      this._doneShown = true;
      this._finishRace();
      this.$('.rw-done').hidden = false;
      if (!SCENES[this.trackId].school) this.o.toast?.(`🏁 ${SCENES[this.trackId].name}: görev tamamlandı!`, 'ok');
      this.o.onDone?.(this.trackId, { ...this.world.stats });
    }
    return res;
  }

  /** Devre değişince (parça eklendi/silindi) eşlemeyi tazele. */
  refresh() {
    if (!this.isOpen) return;
    const before = JSON.stringify(this.map);
    this._rebind();
    if (JSON.stringify(this.map) !== before) this._buildRobot();
  }

  _rebind(newWorld = false) {
    const c = this.o.getCircuit();
    this.map = autoMap(c, this.map);
    const opts = worldOpts(this.map);
    if (newWorld || this.world.track.id !== this.trackId) {
      this.rec.reset();
      this._lastRank = null;
      this.world = createWorld(this.trackId, opts);
      if (this.oppLevel) this.world.setOpponent?.(this.oppLevel);
      this.world.reset();
      this.tele?.clear();
      if (this.teleOn && this.world.isArm) this.setTelemetry(false);
    } else this.world.opts = { ...this.world.opts, ...opts };
    if (!this.world.isArm) applyMotors(this.world, c, this.map);
    globalThis.__robotWorld = this.world;
    globalThis.__robotWin = this;
    const tb = this.$('.rw-telebox');
    if (tb) tb.hidden = !!this.world.isArm;
    this.$('.rw-goal').textContent = `Görev: ${SCENES[this.trackId].goalText}`;
    this.$('.rw-done').hidden = !this.world.done();
    this._doneShown = this.world.done();
    this._renderMap();
    this._renderRace();
  }

  _renderMap() {
    const c = this.o.getCircuit();
    const comps = c.components;
    const lab = (id) => esc(comps.find((x) => x.id === id)?.label ?? '—');
    const motors = comps.filter((x) => MOTOR_TYPES.includes(x.type));
    const host = this.$('.rw-map');
    this._renderControls();
    if (this.world.isArm) {
      const roles = ['taban', 'omuz', 'dirsek', 'kıskaç'];
      host.innerHTML = this.map.arm.length
        ? `<ul class="rw-list">${this.map.arm.map((id, i) => `<li>${lab(id)} → ${roles[i] || '—'} servosu</li>`).join('')}</ul>
           <p class="muted rw-note">Servolar etiket sırasıyla eklemlere bağlanır (SV1 taban … SV4 kıskaç). Kıskaç 90° açık, 30° ve altı kapalı.</p>`
        : `<p class="muted">Devrede servo yok. <b>Projeler → Robotlar → Robot kol</b> projelerinden birini aç ya da dört servo ekle.</p>`;
      return;
    }
    if (!motors.length) {
      host.innerHTML = `<p class="muted">Devrede motor yok. <b>Projeler → Robotlar</b> bölümünden bir robot aç ya da iki <b>TT redüktörlü motor</b> ekle.</p>`;
      return;
    }
    const sel = (key) => `<select data-k="${key}">${motors.map((m) => `<option value="${m.id}" ${this.map[key] === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}</select>`;
    const sonarDir = ['ön', 'sağ', 'sol'];
    host.innerHTML = `
      <label class="rw-field">Sol tekerlek ${sel('left')}</label>
      <label class="rw-field">Sağ tekerlek ${sel('right')}</label>
      <ul class="rw-list">
        ${this.map.lines.map((id, i, a) => `<li>〰 ${lab(id)} → çizgi sensörü (${a.length === 1 ? 'orta' : i === 0 ? 'sol' : i === a.length - 1 ? 'sağ' : 'orta'})</li>`).join('')}
        ${this.map.sonars.map((id, i) => `<li>${lab(id)} → ultrason (${sonarDir[i]}${i === 0 && this.map.scan ? `, ${lab(this.map.scan)} servosunun üstünde` : ''})</li>`).join('')}
        ${this.map.arrays.map((id) => `<li>〰 ${lab(id)} → 5'li çizgi dizisi (analog)</li>`).join('')}
        ${this.map.encoders.map((id, i) => `<li>${ICON.gear} ${lab(id)} → ${i === 0 ? 'sol' : 'sağ'} tekerlek enkoderi</li>`).join('')}
        ${this.map.irs.map((id) => `<li>${lab(id)} → Sharp IR (ön)</li>`).join('')}
        ${this.map.colors.map((id) => `<li>${ICON.palette} ${lab(id)} → renk sensörü (alt)</li>`).join('')}
        ${(this.map.flames || []).map((id, i, a) => `<li>${ICON.flame || ''} ${lab(id)} → ${t('alev sensörü')} (${t(a.length === 1 ? 'ön' : i === 0 ? 'sol' : i === a.length - 1 ? 'sağ' : 'orta')})</li>`).join('')}
        ${this.map.fan ? `<li>${lab(this.map.fan)} → ${t('söndürme fanı (ön)')}</li>` : ''}
        ${this.map.pen ? `<li>${lab(this.map.pen)} → ${t('kalem servosu (45° ve altı: kalem kâğıtta)')}</li>` : ''}
        ${this.map.bumpers.map((id, i, a) => `<li>${ICON.shield} ${lab(id)} → tampon (${a.length === 1 ? 'ön' : i === 0 ? 'sol' : 'sağ'})</li>`).join('')}
        ${this.map.imus.map((id) => `<li>${ICON.ruler} ${lab(id)} → eğim/jiroskop (gövde)</li>`).join('')}
        ${(this.map.ldrs || []).map((id, i, a) => `<li>${ICON.bulb} ${lab(id)} → ışık gözü (${a.length === 1 ? 'ön' : i === 0 ? 'sol' : 'sağ'})</li>`).join('')}
        ${Object.entries(worldOpts(this.map)).every(([, v]) => !v) ? '<li class="muted">Sensör yok: robot yalnızca kodla sürülür.</li>' : ''}
      </ul>
      <p class="muted rw-note">Motor ilk ucu (+) daha yüksek gerilimdeyse tekerlek ileri döner. Sensörler etiket sırasıyla yerleşir.</p>`;
    host.querySelectorAll('select[data-k]').forEach(
      (s) =>
        (s.onchange = () => {
          this.map[s.dataset.k] = s.value;
        }),
    );
  }

  /** Kumanda bölümü: sumo rakibi, Bluetooth kumanda tuşları, joystick kolları. */
  _renderControls() {
    const host = this.$('.rw-ctl');
    const c = this.o.getCircuit();
    const joys = c.components.filter((x) => x.type === 'joystick');
    let html = '';
    if (this.world.track.kind === 'sumo') {
      const lv = this.world.opp?.level || 'orta';
      html += `<label class="rw-field">Rakip <select class="rw-opp">${Object.keys(OPP_LEVELS).map((k) => `<option value="${k}" ${k === lv ? 'selected' : ''}>${k[0].toUpperCase() + k.slice(1)}</option>`).join('')}</select></label>`;
    }
    if (this.map.bt) {
      html += `<h4>Bluetooth kumanda</h4>
        <div class="rw-pad" aria-label="Bluetooth kumanda">
          <span></span><button type="button" data-bt="F" title="İleri (↑)">${ICON.up}</button><span></span>
          <button type="button" data-bt="L" title="Sola (←)">${ICON.chevl}</button><button type="button" data-bt="S" class="stop" title="Dur">${ICON.stop}</button><button type="button" data-bt="R" title="Sağa (→)">${ICON.chevr}</button>
          <span></span><button type="button" data-bt="B" title="Geri (↓)">${ICON.down}</button><span></span>
        </div>
        <div class="rw-speed">${[3, 6, 9].map((n) => `<button type="button" data-bt="${n}">Hız ${n}</button>`).join('')}</div>
        <p class="muted rw-note rw-bt-last">Basılı tut: komut gider, bırakınca S (dur). Klavyede ok tuşları.</p>`;
    }
    if (joys.length) {
      html += `<h4>Joystick</h4>${joys
        .map(
          (j) => `<div class="rw-joy" data-j="${j.id}"><b>${esc(j.label)}</b>
          <label>X <input type="range" min="0" max="100" value="${j.props.x ?? 50}" data-ax="x"></label>
          <label>Y <input type="range" min="0" max="100" value="${j.props.y ?? 50}" data-ax="y"></label>
          <button type="button" data-press>Bas (SW)</button></div>`,
        )
        .join('')}<p class="muted rw-note">Bırakınca kol ortaya döner (yaylı).</p>`;
    }
    if (host.innerHTML !== html) host.innerHTML = html;
    host.querySelector('.rw-opp')?.addEventListener('change', (e) => {
      this.oppLevel = e.target.value;
      this.world.setOpponent(e.target.value);
    });
    host.querySelectorAll('[data-bt]').forEach((b) => {
      const ch = b.dataset.bt;
      b.onpointerdown = (e) => {
        e.preventDefault();
        this._bt(ch);
      };
      if ('FBLR'.includes(ch)) {
        b.onpointerup = () => this._bt('S');
        b.onpointerleave = (e) => e.buttons && this._bt('S');
      }
    });
    host.querySelectorAll('.rw-joy').forEach((row) => {
      const comp = c.components.find((x) => x.id === row.dataset.j);
      if (!comp) return;
      const sim = () => this.o.getSim?.();
      row.querySelectorAll('input[data-ax]').forEach((inp) => {
        inp.oninput = () => {
          comp.props[inp.dataset.ax] = +inp.value;
          if (sim()) sim().needSolve = true;
        };
        const back = () => {
          inp.value = 50;
          comp.props[inp.dataset.ax] = 50;
          if (sim()) sim().needSolve = true;
        };
        inp.onpointerup = back;
        inp.onkeyup = back;
      });
      const pb = row.querySelector('[data-press]');
      pb.onpointerdown = () => {
        comp.props.pressed = true;
        if (sim()) sim().needSolve = true;
      };
      pb.onpointerup = pb.onpointerleave = () => {
        if (!comp.props.pressed) return;
        comp.props.pressed = false;
        if (sim()) sim().needSolve = true;
      };
    });
  }

  _syncRun() {
    const on = this.o.isRunning();
    const b = this.$('.rw-run');
    b.innerHTML = on ? `${ICON.pause} Duraklat` : `${ICON.play} Başlat`;
    b.classList.toggle('on', on);
  }

  // ---------------------------------------------------------------- 3B

  _mount() {
    if (this.renderer) return;
    const host = this.$('.rw-canvas');
    const coarse = matchMedia('(pointer: coarse)').matches;
    this.coarse = coarse;
    const r = makeWorldRenderer();
    host.innerHTML = '';
    host.appendChild(r.domElement);
    this.renderer = r;
    this.camera = new THREE.PerspectiveCamera(45, 1, 1, 5000);
    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.addEventListener('start', () => (this._camMoved = true));
    this.controls.enableDamping = true;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.addEventListener('change', () => (this._dirty = Math.max(this._dirty, 2)));
    this._buildScene();
    // son işleme (yalnız Yüksek kip; diğerlerinde doğrudan çizim). Sahne birimi cm.
    this.post = makePost(r, this.scene, this.camera, { ao: { radius: 5, thickness: 6, intensity: 0.95 }, dof: { aperture: 0.00004, maxblur: 0.006 } });
    const size = () => {
      const w = Math.max(50, host.clientWidth);
      const h = Math.max(50, host.clientHeight);
      r.setSize(w, h, false);
      this.post?.setSize(w, h);
      r.domElement.style.width = '100%';
      r.domElement.style.height = '100%';
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      if (this.cam === 'top' || (this.cam === 'free' && !this._camMoved)) this.setCam(this.cam);
      this._dirty = 2;
    };
    this.ro = new ResizeObserver(size);
    this.ro.observe(host);
    size();
    this._last = performance.now();
    this._hudAt = 0;
    const loop = (now) => {
      if (!this.renderer) return;
      this.raf = requestAnimationFrame(loop);
      const minMs = this.coarse ? 1000 / 30 : 1000 / 60;
      if (now - this._last < minMs - 1) return;
      const dt = Math.min(0.1, (now - this._last) / 1000);
      this._last = now;
      // OrbitControls.update() kamerayı controls.target'a çevirir: yalnız serbest kipte (takipte titreme yapıyordu)
      if (this.cam === 'free') this.controls.update();
      const v = this.world.version;
      if (v !== this._seen) {
        this._seen = v;
        if (this.teleOn) this._teleSample();
        this._sync(dt);
        this._dirty = Math.max(this._dirty, 1);
      }
      if (this._pose(now, dt)) this._dirty = Math.max(this._dirty, 1);
      if (this._tickFx(dt)) this._dirty = Math.max(this._dirty, 1);
      if (now - this._hudAt > 200) {
        this._hudAt = now;
        this._hud();
        if (this.teleOn) this._teleDraw();
      }
      if (this._dirty > 0) {
        this._dirty--;
        this.post.render(this.scene, this.camera);
      }
    };
    this.raf = requestAnimationFrame(loop);
  }

  _unmount() {
    if (!this.renderer) return;
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.controls.dispose();
    this._disposeScene();
    this.post?.dispose();
    this.post = null;
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
    this.renderer = null;
    releaseHD('robot');
  }

  _disposeScene() {
    this.scene?.traverse((o) => {
      o.geometry?.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) {
        if (m.userData?.shared) continue; // önbellekli doku malzemeleri pencereler arasında paylaşılır
        m.map?.dispose();
        m.roughnessMap?.dispose();
        m.normalMap?.dispose();
        m.dispose();
      }
    });
    this._backdrop?.dispose();
    this._backdrop = null;
  }

  _buildScene() {
    if (!this.renderer) return;
    this._disposeScene();
    const tr = this.world.track;
    const scene = new THREE.Scene();
    // mekân: robotik atölyesi (robot süpürge: ev odası); oda duvarları görünür arka plandır, sis yok
    this._backdrop = applyBackdrop(this.renderer, scene, 'studio');
    scene.background = new THREE.Color(0x2a2d33);
    this.renderer.toneMappingExposure = 1.0; // iç mekân: beyaz pist matı patlamasın
    const home = !!tr.furniture;
    const onTable = !!(tr.task && tr.table); // masa üstü pisti: atölye zemini aşağıda
    const lab = buildLab(tr, { tier: worldTier(), home, floorY: this.world.isArm ? -90 : onTable ? -tr.table.y : -0.3, desk: !!this.world.isArm || onTable });
    scene.add(lab.group);
    const envOn = !!scene.environment;
    // tavan panelleri + duvar yansıması: üstten beyaz, alttan beton tonunda sıcak sekme
    const hemi = new THREE.HemisphereLight(0xf4f6fb, 0x6b6258, envOn ? 0.5 : 1.4);
    // gün ışığı soldaki (−x) pencerelerden, eğik
    const sun = new THREE.DirectionalLight(0xfff1dc, envOn ? 1.6 : 1.8);
    sun.position.set(-260, 300, -40);
    sun.castShadow = true;
    const S = Math.max(tr.size.w, tr.size.h) * 0.6;
    Object.assign(sun.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: 800 });
    const ss = shadowSize(this.renderer, S > 200 ? 2048 : 1024);
    sun.shadow.mapSize.set(ss, ss);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.4;
    // karşı taraftan soğuk dolgu ışığı (gölgesiz)
    const fill = new THREE.DirectionalLight(0xdfe6f2, 0.35);
    fill.position.set(220, 160, 120);
    scene.add(hemi, sun, fill);
    this.armScene = null;
    this.oppMesh = null;
    if (this.world.isArm) {
      Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 });
      this.armScene = buildArmScene(this.world);
      scene.add(this.armScene.g);
      this.trailLine = null;
      this.sparks = [];
      this.scene = scene;
      this.robot = null;
      return;
    }
    // zemin (pist) ve masa
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(tr.size.w, tr.size.h), floorMaterial(tr));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    floor.material.addEventListener('dispose', () => (floor.material.userData.disposed = true));
    hdFloor(tr, floor, () => (this._dirty = Math.max(this._dirty || 0, 2)));
    // duvarlar (dış çerçeve alçak kenar, iç engeller/labirent tam yükseklik)
    const wallMat = tr.kind === 'maze' ? wmat('wood', 0xd2ab76, { rough: 0.6 }) : wmat('mdf', 0xe6e8ec, { rough: 0.7 });
    const edgeMat = wmat('brushed', 0xb8bec6, { metal: 0.85, rough: 0.35 });
    const { w, h } = tr.size;
    for (const [x1, z1, x2, z2] of tr.visWalls != null ? tr.walls.slice(0, tr.visWalls) : tr.walls) {
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.5) continue;
      const border = (Math.abs(Math.abs(x1) - w / 2) < 0.5 && Math.abs(Math.abs(x2) - w / 2) < 0.5) || (Math.abs(Math.abs(z1) - h / 2) < 0.5 && Math.abs(Math.abs(z2) - h / 2) < 0.5);
      const hh = border && tr.kind !== 'maze' ? 6 : WALL_H;
      // yuvarlatılmış kenarlı pano (Pil tasarrufunda düz kutu)
      const wgeo = worldTier() === 'low' ? new THREE.BoxGeometry(len + 2, hh, 2) : new RoundedBoxGeometry(len + 2, hh, 2, 2, 0.45);
      const m = new THREE.Mesh(boxUV(wgeo, 40), border && tr.kind !== 'maze' ? edgeMat : wallMat);
      m.position.set((x1 + x2) / 2, hh / 2, (z1 + z2) / 2);
      m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    }
    for (const r of tr.ramps || []) scene.add(rampMesh(this.world, r, floor.material.map, tr.size));
    if (tr.kind === 'sumo') {
      scene.add(sumoRing());
      this.oppMesh = buildOpponent();
      scene.add(this.oppMesh);
    }
    for (const car of tr.cars || []) {
      const m = buildParkedCar(car.w, car.h, car.color);
      m.position.set(car.x, 0, car.z);
      scene.add(m);
    }
    if (tr.slot) {
      // hedef park yeri: yeşil çerçeve
      const s = tr.slot;
      const mat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 });
      for (const [x, z, w, d] of [[s.x, s.z - s.h / 2, s.w, 1.2], [s.x - s.w / 2, s.z, 1.2, s.h], [s.x + s.w / 2, s.z, 1.2, s.h]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.25, z);
        scene.add(m);
      }
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.12, depthWrite: false }));
      fill.rotation.x = -Math.PI / 2;
      fill.position.set(s.x, 0.22, s.z);
      scene.add(fill);
    }
    // robot süpürge: mobilyalar, masa tablası ve toz katmanı
    this.dustMesh = null;
    if (tr.furniture) {
      const fab = (color) => wmat('fabric', color, { rough: 0.9, repeat: 6, normal: 0.8 });
      const std = (color, rough = 0.8) => wmat(null, color, { rough });
      const uv = (geo, t = 40) => boxUV(geo, t);
      for (const f of tr.furniture) {
        const g = new THREE.Group();
        if (f.kind === 'sofa') {
          const seat = new THREE.Mesh(new RoundedBoxGeometry(f.w, 14, f.h, 3, 2.5), fab(f.color));
          seat.position.y = 7;
          const back = new THREE.Mesh(new RoundedBoxGeometry(f.w, 22, 10, 3, 3), fab(f.color));
          back.position.set(0, 18, -f.h / 2 + 5);
          const cush = new THREE.Mesh(new RoundedBoxGeometry(f.w - 24, 5, f.h - 14, 3, 2), fab(0x94a3b8));
          cush.position.set(0, 16, 4);
          for (const sx of [-1, 1]) {
            const arm = new THREE.Mesh(new RoundedBoxGeometry(10, 20, f.h, 3, 3), fab(f.color));
            arm.position.set(sx * (f.w / 2 - 5), 10, 0);
            g.add(arm);
          }
          g.add(seat, back, cush);
        } else if (f.kind === 'cabinet') {
          const body = new THREE.Mesh(uv(new THREE.BoxGeometry(f.w, 60, f.h), 50), wmat('wood', f.color, { rough: 0.5 }));
          body.position.y = 30;
          const line = new THREE.Mesh(new THREE.BoxGeometry(0.6, 56, 0.6), std(0x2a1505));
          const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.6, 12), wmat(null, 0xc9a44a, { metal: 1, rough: 0.3 }));
          knob.rotation.z = Math.PI / 2;
          knob.position.set(-f.w / 2 - 0.9, 34, f.h * 0.18);
          g.add(knob);
          line.position.set(-f.w / 2 - 0.3, 30, 0);
          g.add(body, line);
        } else if (f.kind === 'pot') {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(f.w / 2, f.w / 2 - 3, 18, 28), wmat('concrete', f.color, { rough: 0.45, clearcoat: 0.6, normal: 0.4 }));
          pot.position.y = 9;
          const soil = new THREE.Mesh(new THREE.CylinderGeometry(f.w / 2 - 1, f.w / 2 - 1, 0.5, 24), wmat('dirt', 0x4a3424, { rough: 1 }));
          soil.position.y = 17.6;
          g.add(pot, soil);
          // yapraklar: birkaç ikosahedron kümesi (tonları farklı)
          const lr = f.w / 2 + 4;
          [[0, 30, 0, 1, 0x1f7a3a], [-lr * 0.45, 26, lr * 0.2, 0.7, 0x2f8f45], [lr * 0.4, 27, -lr * 0.25, 0.72, 0x166534], [0.1 * lr, 36, 0.3 * lr, 0.6, 0x3a9d4f]].forEach(([x, y, z, k, c]) => {
            const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(lr * k, 1), wmat('grass', c, { rough: 0.7, repeat: 2 }));
            lf.position.set(x, y, z);
            g.add(lf);
          });
        } else if (f.kind === 'leg') {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(f.w / 2, f.w / 2, tr.table?.y ?? 22, 16), wmat('brushed', 0xb9bec6, { metal: 0.9, rough: 0.3 }));
          leg.position.y = (tr.table?.y ?? 22) / 2;
          g.add(leg);
        }
        g.traverse((m) => m.isMesh && ((m.castShadow = true), (m.receiveShadow = true)));
        g.position.set(f.x, 0, f.z);
        scene.add(g);
      }
      if (tr.table) {
        const t = tr.table;
        // temperli cam masa üstü (altındaki robot görünsün)
        const top = new THREE.Mesh(new RoundedBoxGeometry(t.w, 2, t.h, 2, 0.8), wmat('glass', 0xbfe3e0, { rough: 0.04, opacity: 0.32, clearcoat: 1 }));
        top.position.set(t.x, t.y + 1.5, t.z);
        scene.add(top);
      }
    }
    const C = this.world.clean;
    if (C) {
      const cv = document.createElement('canvas');
      cv.width = C.nx;
      cv.height = C.nz;
      const tex = new THREE.CanvasTexture(cv);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(C.nx * C.cell, C.nz * C.cell), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(C.x0 + (C.nx * C.cell) / 2, 0.18, C.z0 + (C.nz * C.cell) / 2);
      m.userData = { cv, tex, ver: -1 };
      scene.add(m);
      this.dustMesh = m;
    }
    this.props3 = null;
    if (tr.task) {
      this.props3 = buildTaskProps(this.world);
      scene.add(this.props3.group);
    }
    // ışık pisti: sırayla yanan lambalar (direk + ampul + yerde ışık halkası)
    this.lamps = [];
    if (tr.lamp) {
      const postMat = wmat('brushed', 0x8b95a3, { metal: 0.85, rough: 0.35 });
      const baseMat = wmat('anodized', 0x23262d, { metal: 0.6, rough: 0.5 });
      for (const ck of tr.checks || []) {
        const g = new THREE.Group();
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, tr.lamp.h, 10), postMat);
        post.position.y = tr.lamp.h / 2;
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(4, 4.5, 1.2, 24), baseMat);
        foot.position.y = 0.6;
        g.add(foot);
        const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0x000000, roughness: 0.15 });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(3, 16, 12), bulbMat);
        bulb.position.y = tr.lamp.h + 2;
        const haloMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0, depthWrite: false });
        const halo = new THREE.Mesh(new THREE.CircleGeometry(30, 32), haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.3;
        g.add(post, bulb, halo);
        g.position.set(ck.x, 0, ck.z);
        scene.add(g);
        this.lamps.push({ bulbMat, haloMat });
      }
      this._lampOn = -1;
    }
    this.leadMesh = null;
    if (tr.leader) {
      this.leadMesh = buildLeader(tr.leader.r);
      scene.add(this.leadMesh);
    }
    // doluluk ızgarası katmanı (sonar haritası): 5 cm hücre = 1 piksel
    {
      const cell = 5;
      const nx = Math.ceil(tr.size.w / cell) + 2; // world._occInit ile aynı ızgara
      const nz = Math.ceil(tr.size.h / cell) + 2;
      const cv = document.createElement('canvas');
      cv.width = nx;
      cv.height = nz;
      const tex = new THREE.CanvasTexture(cv);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(nx * cell, nz * cell), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.2;
      m.renderOrder = 1;
      m.visible = !!this.showOcc;
      m.userData = { cv, tex };
      scene.add(m);
      this.occMesh = m;
      this._occVer = -1;
    }
    // iz çizgisi
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3000 * 3), 3));
    tg.setDrawRange(0, 0);
    this.trailLine = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.8 }));
    this.trailLine.frustumCulled = false;
    this.trailLine.visible = this.showTrail !== false;
    scene.add(this.trailLine);
    this.sparks = [];
    this.scene = scene;
    this.ghostMesh = null;
    this._buildRobot();
    this._buildGhost();
  }

  /** Çarpışma kıvılcımları: kısa ömürlü parlak noktacıklar. */
  _spark(e) {
    if (!this.scene || this.sparks.length > 6) return;
    const n = 14;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const vel = [];
    for (let i = 0; i < n; i++) {
      pos.set([e.x, 4, e.z], i * 3);
      const a = Math.random() * Math.PI * 2;
      const sp = 20 + Math.random() * 40 * Math.min(2, e.speed * 3);
      vel.push([Math.cos(a) * sp, 20 + Math.random() * 30, Math.sin(a) * sp]);
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffd166, size: 1.6, transparent: true, opacity: 1, depthWrite: false }));
    this.scene.add(pts);
    this.sparks.push({ pts, vel, life: 0.45 });
  }

  _tickFx(dt) {
    let live = false;
    for (const sp of this.sparks || []) {
      sp.life -= dt;
      const a = sp.pts.geometry.attributes.position;
      for (let i = 0; i < sp.vel.length; i++) {
        const v = sp.vel[i];
        v[1] -= 160 * dt;
        a.setXYZ(i, a.getX(i) + v[0] * dt, Math.max(0.2, a.getY(i) + v[1] * dt), a.getZ(i) + v[2] * dt);
      }
      a.needsUpdate = true;
      sp.pts.material.opacity = Math.max(0, sp.life / 0.45);
      live = true;
    }
    if (this.sparks?.length)
      this.sparks = this.sparks.filter((sp) => {
        if (sp.life > 0) return true;
        this.scene.remove(sp.pts);
        sp.pts.geometry.dispose();
        sp.pts.material.dispose();
        return false;
      });
    return live;
  }

  _buildRobot() {
    if (!this.scene || this.world.isArm) return;
    if (this.robot) {
      this.scene.remove(this.robot.g);
      this.robot.g.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
    }
    if (this.world.bal) {
      const b = buildBalancer();
      this.robot = { ...b, lineLeds: [], sonarBeams: [], irRays: [], arrayRays: [], bumpers: [], irBeam: null, colorSpot: null, scanHead: null };
    } else this.robot = buildRobot({ ...(this.map ? worldOpts(this.map) : {}), sensorSpan: this.world.track.sensorSpan, scoop: this.world.track.scoop });
    this.scene.add(this.robot.g);
    this._poseSnap = true;
    this._sync(0);
    this._dirty = 2;
  }

  /** Robot modelini dünya durumuna getir; takip kamerası. */
  _sync(dt) {
    if (this.armScene) {
      this.armScene.sync(this.world);
      if (this.world.events.length) this.world.events.splice(0);
      return;
    }
    const R = this.world.robot;
    const rb = this.robot;
    if (!rb) return;
    // gövde pozu her karede _pose() içinde (ara değerli) yazılır
    if (this.ghostMesh && this.ghost) {
      const p = ghostAt(this.ghost.samples, this.world.stats.time);
      if (p) {
        this.ghostMesh.position.set(p.x, 0.05, p.z);
        this.ghostMesh.rotation.set(0, -p.th, 0);
      }
    }
    this.props3?.sync(this.world);
    if (rb.pen) rb.pen.position.y = this.world.act?.pen === false ? 1.6 : 0;
    const o = this.world.opp;
    if (this.oppMesh && o) {
      this.oppMesh.position.set(o.x, o.out ? -6 : 0, o.z);
      this.oppMesh.rotation.y = -o.th;
      this.oppMesh.userData.led.material.color.setHex(o.mode === 'saldir' ? 0xef4444 : o.mode === 'kac' ? 0x38bdf8 : 0xffd166);
    }
    const C = this.world.clean;
    if (this.dustMesh && C && C.version !== this.dustMesh.userData.ver) {
      // toz katmanı: kirli hücre kahverengi benekli, temiz hücre saydam
      const u = this.dustMesh.userData;
      u.ver = C.version;
      const g2 = u.cv.getContext('2d');
      const img = g2.createImageData(C.nx, C.nz);
      for (let k = 0; k < C.g.length; k++) {
        const o = k * 4;
        if (C.g[k] === 1) {
          const n = ((k * 2654435761) >>> 24) & 31;
          img.data[o] = 150 + n;
          img.data[o + 1] = 120 + n;
          img.data[o + 2] = 80;
          img.data[o + 3] = 120;
        }
      }
      g2.putImageData(img, 0, 0);
      u.tex.needsUpdate = true;
    }
    if (this.lamps?.length) {
      const on = this.world.stats.checkpoints;
      if (on !== this._lampOn) {
        this._lampOn = on;
        this.lamps.forEach((l, i) => {
          const lit = i === on;
          l.bulbMat.emissive.setHex(lit ? 0xffcc33 : 0x000000);
          l.bulbMat.emissiveIntensity = lit ? 2.2 : 0;
          l.haloMat.opacity = lit ? 0.28 : 0;
        });
      }
    }
    const P = this.world.lead;
    if (this.leadMesh && P) {
      this.leadMesh.position.set(P.x, 0, P.z);
      this.leadMesh.rotation.y = -P.th;
      const braking = P.v < (P._vPrev ?? P.v) - 0.05 || P.v < 1;
      if (braking !== this._leadBrake) this.leadMesh.userData.brake(braking);
      this._leadBrake = braking;
      P._vPrev = P.v;
    }
    // tekerlek dönüşü (yerel z ekseni etrafında; ileri = −)
    rb.wheels[0].rotation.z -= (R.vl * dt) / ROBOT.wheelR;
    rb.wheels[1].rotation.z -= (R.vr * dt) / ROBOT.wheelR;
    const ls = this.map?.lines.length ? this.world.lineSensors(this.map.lines.length) : [];
    rb.lineLeds.forEach((m, i) => m.material.color.setHex(ls[i] ? 0xef4444 : 0x22c55e));
    rb.irRays.forEach((m, i) => (m.material.opacity = ls[i] ? 0.03 : 0.12));
    // sonar haritası (4 Hz)
    const occ = this.world.occ;
    if (this.showOcc && this.occMesh && occ && occ.version !== this._occVer && performance.now() - (this._occAt || 0) > 250) {
      this._occAt = performance.now();
      this._occVer = occ.version;
      const { cv, tex } = this.occMesh.userData;
      if (cv.width === occ.nx && cv.height === occ.nz) {
        const g = cv.getContext('2d');
        const img = g.createImageData(occ.nx, occ.nz);
        const d = img.data;
        for (let k = 0; k < occ.lo.length; k++) {
          const v = occ.lo[k];
          const o = k * 4;
          if (v > 1) [d[o], d[o + 1], d[o + 2], d[o + 3]] = [239, 68, 68, 235];
          else if (v < -0.5) [d[o], d[o + 1], d[o + 2], d[o + 3]] = [56, 189, 248, 70 + Math.min(90, -v * 30)];
        }
        g.putImageData(img, 0, 0);
        tex.needsUpdate = true;
        this._occStats = this.world.mapStats();
      }
    }
    // iz
    if (this.trailLine) {
      const tr = this.world.trail;
      const a = this.trailLine.geometry.attributes.position;
      const n = Math.min(tr.length, 3000);
      const off = tr.length - n;
      for (let i = 0; i < n; i++) {
        const p = tr[off + i];
        a.setXYZ(i, p[0], this.world.ground(p[0], p[1]).h + 0.15, p[1]);
      }
      a.needsUpdate = true;
      this.trailLine.geometry.setDrawRange(0, n);
    }
    // olaylar (çarpışma kıvılcımı)
    if (this.world.events.length) {
      for (const e of this.world.events.splice(0)) {
        if (e.type === 'hit') this._spark(e);
        if (e.type === 'run') this.o.toast?.(`1. tur bitti (${fmtT(e.run1)}): robot başa taşındı — 2. tur başlıyor`, 'ok');
        if (e.type === 'fell') this.o.toast?.(t('Robot masadan düştü: “Baştan” ile yeniden dene'), 'warn');
        if (e.type === 'light' && !e.ok) this.o.toast?.(t('Kırmızı ışıkta geçtin!'), 'warn');
        if (e.type === 'station') this.o.toast?.(`${t('Sipariş teslim edildi')}: ${e.k}/${e.of}`, 'ok');
        if (e.type === 'fire') this.o.toast?.(`${t('Mum söndü')}: ${e.k}/${e.of}`, 'ok');
        if (e.type === 'round') this.o.toast?.(e.result === 'W' ? '🥋 Raunt senin! Rakip ringden çıktı.' : e.result === 'L' ? '😵 Raundu kaybettin: robot ringden düştü.' : '🤝 Berabere (süre doldu).', e.result === 'W' ? 'ok' : e.result === 'L' ? 'warn' : '');
      }
    }
    const scan = this.map?.scan ? scanAngle(this.o.getSim?.(), this.map) : 0;
    if (rb.scanHead) rb.scanHead.rotation.y = -scan;
    if (rb.arrayRays.length) {
      const arr = this.world.lineArray(5);
      rb.arrayRays.forEach((m, i) => (m.material.opacity = 0.12 - 0.09 * arr[i]));
    }
    if (rb.irBeam) {
      const d = this.world.irDistance();
      rb.irBeam.scale.set(1, Math.min(d, 150), 1);
      rb.irBeam.position.x = ROBOT.irAhead + Math.min(d, 150) / 2;
    }
    if (rb.colorSpot) {
      const [r, g2, b2] = this.world.color();
      rb.colorSpot.material.color.setRGB(Math.min(1, r / 200), Math.min(1, g2 / 200), Math.min(1, b2 / 200));
    }
    if (rb.bumpers.length) {
      const bp = this.world.bumpers();
      rb.bumpers.forEach((p, i) => p.material.color.setHex((rb.bumpers.length === 1 ? bp[0] || bp[1] : bp[i]) ? 0xef4444 : 0x9ca3af));
    }
    rb.sonarBeams.forEach((b, i) => {
      const d = this.world.sonar(i, i === 0 ? scan : 0);
      const len = Math.min(d, 120);
      b.scale.setScalar(len);
      b.position.x = len / 2 + 0.8;
    });
  }

  /**
   * Her karede: robot modelini iki simülasyon pozu arasında ara değerle çiz (simülasyon çizimden seyrek ilerler)
   * ve takip kamerasını sönümlü yayla güncelle. Çizim gerekiyorsa true.
   */
  _pose(now, dt) {
    if (this.armScene || !this.robot) return false;
    const R = this.world.robot;
    const ip = (this._ip ||= new PoseInterp({ snap: 30 }));
    if (this._poseSnap || !ip.a) {
      this._poseSnap = false;
      ip.reset(R, now);
      this._ipVer = this.world.version;
    } else if (this._ipVer !== this.world.version) {
      this._ipVer = this.world.version;
      ip.push(R, now);
    }
    const p = ip.sample(now);
    const rb = this.robot;
    rb.g.position.set(p.x, p.y, p.z);
    if (rb.body) {
      rb.g.rotation.set(0, -p.th, 0);
      rb.body.rotation.z = -p.tilt;
    } else rb.g.rotation.set(-p.roll, -p.th, p.pitch);
    let busy = ip.busy(now);
    if (this.world.fell) busy = this._fall(rb.g, now) || busy;
    else this._fellAt = null;
    if (rb.fanRotor && this.world.act?.fan) {
      rb.fanRotor.rotation.x += dt * 38;
      busy = true;
    }
    if (this.props3?.tick(now, this.world)) busy = true;
    if (this.cam === 'follow' && this.camera) {
      const rig = (this.rig ||= new FollowRig({ back: 45, height: 22, ahead: 20, lookH: 4 }));
      const f = rig.update(p, dt);
      this.camera.position.set(f.pos[0], f.pos[1], f.pos[2]);
      this.camera.lookAt(f.look[0], f.look[1], f.look[2]);
      // serbest kipe geçişte kamera yerinde kalsın
      this.controls.target.set(f.look[0], f.look[1], f.look[2]);
      busy ||= f.moving;
      // alan derinliği (Yüksek): odak robotta
      this.post?.setDOF(true, Math.hypot(f.pos[0] - p.x, f.pos[1] - p.y - 4, f.pos[2] - p.z));
    } else this.post?.setDOF(false);
    return busy;
  }

  /** Masadan düşen robot: yuvarlanarak yere iner. Hareket sürüyorsa true. */
  _fall(g, now) {
    this._fellAt ??= now;
    const t = (now - this._fellAt) / 1000;
    const H = this.world.track.table?.y || 60;
    const y = Math.min(H - 5, 490 * t * t); // ½·g·t² (cm)
    const R = this.world.robot;
    const ux = Math.abs(R.x) / (this.world.track.size.w / 2) > Math.abs(R.z) / (this.world.track.size.h / 2) ? [Math.sign(R.x), 0] : [0, Math.sign(R.z)];
    const q = Math.min(t, Math.sqrt((H - 5) / 490));
    g.position.x += ux[0] * (6 + 45 * q);
    g.position.z += ux[1] * (6 + 45 * q);
    g.position.y -= y;
    g.rotation.z -= q * 7;
    return t < 0.6;
  }

  /** Telemetri panelini aç/kapat (robot kol modunda yok). */
  setTelemetry(on) {
    this.teleOn = !!on && !this.world.isArm;
    const cb = this.$('.rw-teleon');
    if (cb) cb.checked = this.teleOn;
    this.$('.rw-tele').hidden = !this.teleOn;
    this.$('.rw-telecsv').hidden = this.$('.rw-teleprint').hidden = !this.teleOn;
    this.$('.rw-telestat').hidden = !this.teleOn;
    if (this.teleOn) this._teleDraw();
  }

  /** Ana sensör: denge → eğim, 5'li dizi → çizgi konumu, iki çizgi sensörü → sapma, sonar/IR → mesafe. */
  _teleSensor() {
    const w = this.world;
    const m = this.map;
    if (w.bal) return ['eğim (°)', (w.robot.tilt * 180) / Math.PI];
    if (m?.arrays.length) {
      const a = w.lineArray(5);
      const sum = a.reduce((x, y) => x + y, 0);
      return ['çizgi konumu (−2…2)', sum > 0.05 ? a.reduce((x, y, i) => x + y * (i - 2), 0) / sum : null];
    }
    if (m?.lines.length >= 2) {
      const ls = w.lineSensors(m.lines.length);
      return ['çizgi (sol − / sağ +)', (ls[ls.length - 1] ? 1 : 0) - (ls[0] ? 1 : 0)];
    }
    if (m?.sonars.length) return ['ön mesafe (cm)', w.sonar(0, m.scan ? scanAngle(this.o.getSim?.(), m) : 0)];
    if (m?.irs.length) return ['IR mesafe (cm)', w.irDistance()];
    return ['', null];
  }

  _teleSample() {
    const w = this.world;
    const [VL, VR] = w.lastV || [0, 0];
    const [label, val] = this._teleSensor();
    this.tele.sensorLabel = label ? t(label) : '';
    this.tele.push(w.stats.time, VL, VR, w.robot.v ?? 0, val);
  }

  _teleDraw() {
    const cv = this.$('.rw-tele');
    if (!cv || cv.hidden) return;
    this.tele.draw(cv, { dpr: Math.min(2, window.devicePixelRatio || 1), labels: { left: t('sol motor'), right: t('sağ motor'), speed: t('hız') } });
    const S = this.tele.stats();
    const el = this.$('.rw-telestat');
    if (!S) {
      el.textContent = t('Robotu çalıştır: son 10 saniye burada çizilir.');
      return;
    }
    const n1 = (x) => x.toFixed(1).replace('.', ',');
    const parts = [`${t('ort. hız')} ${n1(S.v)} cm/s`];
    if (S.sRms != null) parts.push(`${t('sensör salınımı')} ±${n1(S.sRms)}`);
    if (S.freq != null && S.freq > 0.05) parts.push(`${n1(S.freq)} Hz`);
    el.textContent = parts.join(' · ');
  }

  /** Görev pistlerinin gösterge satırları. */
  _taskRows(rows, st, tr) {
    const n1 = (v) => v.toFixed(1).replace('.', ',');
    if (tr.lights) rows.push(['Işık', `${st.passes} ${t('geçiş')} · ${st.violations} ${t('ihlal')}`]);
    if (tr.orders) {
      const next = tr.orders[st.served];
      rows.push(['Sipariş', `${st.served}/${tr.orders.length}${next != null ? ` · ${t('sıradaki')} ${next}${st.dwell > 0 ? ` (${n1(st.dwell)} s)` : ''}` : ''}`]);
    }
    if (tr.flames) rows.push(['Mum', `${st.out}/${tr.flames.length} ${t('söndü')}`]);
    if (tr.pucks) rows.push(['Kutular', `${st.out}/${tr.pucks.length} ${t('dışarıda')}`]);
    if (tr.template) rows.push(['Çizim', `%${Math.round(st.drawn * 100)} · ${t('kalem')} ${st.penDown ? '▼' : '▲'}${st.strayLen > 1 ? ` · ${t('taşan')} ${Math.round(st.strayLen)} cm` : ''}`]);
    if (tr.path && st.pathErr != null) rows.push(['Rota', `${t('ortalama sapma')} ${n1(st.pathErr)} cm · ${t('en çok')} ${n1(st.pathMax)} cm`]);
    if (tr.stopAt) rows.push(['Mesafe', `${n1(this.world.robot.x - tr.start.x)} cm · ${t('hedefe')} ${n1(-st.stopErr)} cm`]);
    if (tr.lapRms) rows.push(['Tur hatası', st.lapRms.length ? `${st.lapRms.slice(-4).map((v) => n1(v)).join(' → ')} cm` : st.rmsNow != null ? `${n1(st.rmsNow)} cm` : '—']);
    if (tr.table) rows.push(['Masa', t(st.fell ? 'DÜŞTÜ' : 'üstünde')]);
  }

  /** Dar ekranda yalnız üç bilgi (.k) görünür: süre ve görevin ilerlemesi önce. */
  _hudHtml(rows) {
    const keys = new Set(HUD_KEYS.filter((k) => rows.some((r) => r[0] === k)).slice(0, 3));
    return rows.map(([k, v]) => `<span${keys.has(k) ? ' class="k"' : ''}><b>${esc(hudKey(k))}</b> ${esc(hudValue(v))}</span>`).join('');
  }

  _hud() {
    const st = this.world.stats;
    const tr = this.world.track;
    if (this.world.isArm) {
      const A = this.world.angles;
      const t = this.world.fk.tip;
      const rows = [
        ['Süre', fmtT(st.time)],
        ['Eklem', ARM_KEYS.map((k) => `${Math.round(A[k])}°`).join(' · ')],
        ['Uç', `${t.map((v) => v.toFixed(1).replace('.', ',')).join(' / ')} cm`],
        ['Tutucu', this.world.held ? `tutuyor: ${this.world.held.id}` : `çene ${(this.world.gap ?? 0).toFixed(1).replace('.', ',')} cm`],
        ['Kutu', `${st.placed} / ${tr.feed ? tr.feed.seq.length : tr.tower ? tr.tower.order.length : tr.boxes.length} yerinde${st.wrong ? ` · ${st.wrong} ${tr.tower ? 'yanlış katta' : 'yanlış kutuda'}` : ''}`],
      ];
      const html = this._hudHtml(rows);
      const hud = this.$('.rw-hud');
      if (hud.innerHTML !== html) hud.innerHTML = html;
      this._syncRun();
      this.codeTick?.();
      return;
    }
    const ls = this.map?.lines.length ? this.world.lineSensors(this.map.lines.length) : [];
    const rows = [
      ['Süre', fmtT(st.time)],
      ['Yol', `${(st.distance / 100).toFixed(1).replace('.', ',')} m`],
      ['Çarpma', String(st.collisions)],
    ];
    const R = this.world.robot;
    rows.push(['Hız', `${Math.round(Math.abs(R.v))} cm/s`]);
    rows.push(['Akım', `${(Math.abs(R.wl.I) * 1000).toFixed(0)} / ${(Math.abs(R.wr.I) * 1000).toFixed(0)} mA`]);
    const bat = this.o.getCircuit().components.find((x) => x.props?.realistic && x.props.soc != null);
    if (bat) rows.push(['Pil', `%${Math.round(bat.props.soc * 100)}`]);
    rows.push(['Enerji', `${st.energy.toFixed(1).replace('.', ',')} J`]);
    if (st.sumo) {
      const sm = st.sumo;
      rows.push(['Sumo', `raunt ${Math.min(sm.round, 3)}/3 · ${sm.wins}–${sm.losses}${sm.state === 'over' ? (sm.wins >= 2 ? ' · KAZANDIN' : sm.losses >= 2 ? ' · kaybettin' : ' · bitti') : ''}`]);
      rows.push(['Rakip', { ara: 'rakip arıyor', saldir: 'rakip saldırıyor', kac: 'rakip kenardan kaçıyor' }[this.world.opp?.mode] || '']);
    }
    if (this.world.bal) {
      rows.push(['Eğim', `${((R.tilt * 180) / Math.PI).toFixed(1).replace('.', ',')}°`]);
      rows.push(['Denge', st.fallen ? 'DÜŞTÜ' : `ayakta ${fmtT(st.upright)}`]);
    }
    if (tr.kind === 'line') rows.push(['Tur', `${st.laps}${st.bestLap != null ? ` · en iyi ${fmtT(st.bestLap)}` : ''}`]);
    if (tr.checks?.length) rows.push(['Nokta', `${st.checkpoints}/${tr.checks.length}`]);
    if (tr.speed) rows.push(['Hız hedefi', `hedef ${tr.speed.target} cm/s · sapma ${st.speedRms != null ? st.speedRms.toFixed(1).replace('.', ',') : '—'} cm/s`]);
    if (tr.clean) rows.push(['Temizlik', `%${((st.cleaned || 0) * 100).toFixed(1).replace('.', ',')} süpürüldü`]);
    if (tr.lamp && this.world.opts?.ldrs) rows.push(['Işık', this.world.ldrLux(this.world.opts.ldrs).map((v) => `${v} lx`).join(' · ')]);
    if (tr.goal) rows.push(['Varış', st.goal ? `${t('ulaşıldı')} (${fmtT(st.goalTime)})` : t('henüz değil')]);
    if (tr.task) this._taskRows(rows, st, tr);
    if (this.showOcc && this._occStats) rows.push(['Harita', `keşif %${Math.round(this._occStats.known * 100)} · engel ${this._occStats.occupied} hücre · isabet %${Math.round(this._occStats.precision * 100)}`]);
    if (st.parkErr != null) rows.push(['Park', `${st.parkIn ? 'park yerinde' : 'dışarıda'} · açı ${st.parkAng.toFixed(0)}°`]);
    if (st.homeErr != null) rows.push(['Dönüş', `başlangıca ${st.homeErr.toFixed(1).replace('.', ',')} cm`]);
    if (st.follow) {
      const f = st.follow;
      rows.push(['Takip', `lider ${Math.round(this.world.lead?.v || 0)} cm/s · aralık ${Math.round(f.gap)} cm (hedef ${tr.leader.target})${f.rms != null ? ` · hata ${f.rms.toFixed(1).replace('.', ',')} cm · en yakın ${Math.round(f.min)} cm` : ''}`]);
    }
    if (tr.center && st.centerErr != null) rows.push(['Sapma', `ortadan sapma ${st.centerErr.toFixed(1).replace('.', ',')} cm · en çok ${Math.round(st.centerMax)} cm`]);
    if (tr.runs === 2) rows.push(['Turlar', `1. tur ${st.run1 != null ? fmtT(st.run1) : '…'} · 2. tur ${st.run2 != null ? fmtT(st.run2) : st.run1 != null ? 'sürüyor' : '—'}`]);
    if (ls.length) rows.push(['Çizgi', ls.map((b) => (b ? '■' : '□')).join(' ')]);
    const scan = this.map?.scan ? scanAngle(this.o.getSim?.(), this.map) : 0;
    (this.map?.sonars || []).forEach((_, i) => rows.push(['Sonar', `${['ön', 'sağ', 'sol'][i]} ${Math.round(this.world.sonar(i, i === 0 ? scan : 0))} cm`]));
    if (this.map?.arrays.length) rows.push(['Çizgi dizisi', this.world.lineArray(5).map((v) => Math.round(v * 9)).join('')]);
    if (this.map?.irs.length) rows.push(['IR', `${Math.round(this.world.irDistance())} cm`]);
    if (this.map?.colors.length) {
      const [r, g2, b2] = this.world.color();
      rows.push(['Renk', `${r},${g2},${b2}`]);
    }
    if (this.map?.encoders.length) {
      const c = this.o.getCircuit();
      rows.push(['Enkoder', this.map.encoders.map((id) => Math.floor((c.components.find((x) => x.id === id)?.encEdges || 0) / 2)).join(' / ')]);
    }
    const html = this._hudHtml(rows);
    const hud = this.$('.rw-hud');
    if (hud.innerHTML !== html) hud.innerHTML = html;
    this._syncRun();
    this.codeTick?.();
  }
}
