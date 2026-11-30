// Breadboard ve mikrodenetleyici kartlarının 3B modelleri.
import * as THREE from 'three';
import { mat, metal, blackPlastic, box, cyl } from './common.js';
import { breadboardLayout, BB_TOP } from '../parts/breadboard.js';
import { BOARDS } from '../mcu/boards.js';

// ---------------------------------------------------------------- breadboard

function breadboard(c) {
  const L = breadboardLayout(c.props.size);
  const g = new THREE.Group();
  const body = box(L.width, BB_TOP, L.depth, mat(0xf3f1ea, 0, 0.85), L.centerX, BB_TOP / 2, L.centerZ);
  body.receiveShadow = true;
  g.add(body);
  // orta oluk
  g.add(box(L.width - 0.3, 0.02, 0.35, mat(0xd6d3c8, 0, 0.9), L.centerX, BB_TOP + 0.001, -0.25));
  // ray çizgileri
  const red = mat(0xdc2626, 0, 0.6);
  const blue = mat(0x2563eb, 0, 0.6);
  for (const r of L.rails) {
    const lineZ = r.key.startsWith('top') ? (r.polarity === '-' ? -4.8 : -3.7) : r.polarity === '+' ? 3.2 : 4.3;
    g.add(box(L.width - 0.8, 0.012, 0.05, r.polarity === '+' ? red : blue, L.centerX, BB_TOP + 0.006, lineZ));
  }
  // delikler (instanced)
  const holeGeo = new THREE.BoxGeometry(0.2, 0.04, 0.2);
  const holes = new THREE.InstancedMesh(holeGeo, mat(0x3a3a3a, 0, 0.9), L.terms.length);
  const m = new THREE.Matrix4();
  L.terms.forEach((t, i) => {
    m.makeTranslation(t.x, BB_TOP - 0.005, t.z);
    holes.setMatrixAt(i, m);
  });
  holes.userData.holes = true;
  holes.name = 'holes';
  g.add(holes);
  // satır / sütun etiketleri
  const lbl = labelTexture(L);
  lbl.position.set(L.centerX, BB_TOP + 0.004, L.centerZ);
  g.add(lbl);
  g.userData.holes = holes;
  return g;
}

function labelTexture(L) {
  const scale = 40; // piksel / birim
  const W = Math.ceil(L.width * scale);
  const H = Math.ceil(L.depth * scale);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6b7280';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const X = (x) => (x - L.centerX + L.width / 2) * scale;
  const Z = (z) => (z - L.centerZ + L.depth / 2) * scale;
  for (let col = 0; col < L.cols; col++) {
    if ((col + 1) % 5 !== 0 && col !== 0) continue;
    ctx.fillText(String(col + 1), X(L.colX(col)), Z(-3.45));
    ctx.fillText(String(col + 1), X(L.colX(col)), Z(2.95));
  }
  for (const [r, z] of Object.entries(L.rowZ)) {
    ctx.fillText(r, X(L.colX(0)) - 14, Z(z));
    ctx.fillText(r, X(L.colX(L.cols - 1)) + 14, Z(z));
  }
  ctx.fillStyle = '#dc2626';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('+', X(L.colX(0)) - 14, Z(-4));
  ctx.fillText('+', X(L.colX(0)) - 14, Z(3.5));
  ctx.fillStyle = '#2563eb';
  ctx.fillText('−', X(L.colX(0)) - 14, Z(-4.5));
  ctx.fillText('−', X(L.colX(0)) - 14, Z(4));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L.width, L.depth), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ---------------------------------------------------------------- kartlar

const PIN_H = 0.55;

function boardModel(key) {
  return (c) => {
    const spec = BOARDS[key];
    const g = new THREE.Group();
    const xs = spec.pins.map((p) => p.x);
    const zs = spec.pins.map((p) => p.z);
    const [w, d] = spec.size;
    let cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    let cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    if (key === 'uno') cx += 0.2;
    if (key === 'rpi4') {
      cx = 0.4;
      cz = -0.4;
    }
    const thick = 0.12;
    const lift = spec.breadboardFriendly ? 0.35 : 0.3;
    const pcbMat = mat(spec.color, 0.1, 0.55);
    const pcb = box(w, thick, d, pcbMat, cx, lift, cz);
    g.add(pcb);
    if (!spec.breadboardFriendly) {
      // köşe ayakları
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const f = cyl(0.18, 0.18, lift, mat(0x9ca3af, 0.6, 0.4), 10);
        f.position.set(cx + sx * (w / 2 - 0.5), lift / 2, cz + sz * (d / 2 - 0.5));
        g.add(f);
      }
    }
    const top = lift + thick / 2;
    // pin başlıkları
    const headerMat = blackPlastic();
    const pinMat = mat(0xd4af37, 0.9, 0.3);
    for (const p of spec.pins) {
      if (spec.breadboardFriendly) {
        g.add(box(0.42, 0.12, 0.42, headerMat, p.x, lift - 0.12, p.z));
        const pin = box(0.08, lift + 0.35, 0.08, pinMat, p.x, (lift + 0.35) / 2 - 0.02, p.z);
        g.add(pin);
      } else if (key === 'rpi4') {
        g.add(box(0.46, 0.25, 0.46, headerMat, p.x, top + 0.125, p.z));
        g.add(box(0.08, 0.55, 0.08, pinMat, p.x, top + 0.275, p.z));
      } else {
        // Uno: dişi başlık
        g.add(box(0.48, 0.42, 0.5, headerMat, p.x, top + 0.21, p.z));
        g.add(box(0.14, 0.01, 0.14, mat(0x050505, 0, 1), p.x, top + 0.425, p.z));
      }
    }
    // etiketler
    const lbl = pinLabels(spec, cx, cz, w, d);
    lbl.position.set(cx, top + 0.003, cz);
    g.add(lbl);
    // ayrıntılar
    const details = DETAILS[key];
    if (details) details(g, { cx, cz, w, d, top });
    // güç ve dahili LED'ler
    const onMat = new THREE.MeshStandardMaterial({ color: 0x14532d, emissive: 0x22ff55, emissiveIntensity: 1.5 });
    const ledMat = new THREE.MeshStandardMaterial({ color: 0x3b2a00, emissive: key === 'esp32' ? 0x3b82f6 : key === 'uno' || key === 'nano' ? 0xffaa00 : 0x22ff55, emissiveIntensity: 0 });
    const ledPos = LED_POS[key] || [cx, cz];
    g.add(box(0.22, 0.08, 0.14, onMat, ledPos[0] + 0.4, top + 0.04, ledPos[1]));
    const bled = box(0.22, 0.08, 0.14, ledMat, ledPos[0], top + 0.04, ledPos[1]);
    g.add(bled);
    Object.assign(g.userData, { ledMat, glow: { y: top + 0.3, x: ledPos[0], z: ledPos[1], color: ledMat.emissive.getHex() }, spec });
    return g;
  };
}

const LED_POS = { uno: [-1.6, -3.2], nano: [0.6, 0.4], esp32: [2.2, 0.8], rpi4: [-6.8, 3.8], pico: [-3.6, 0.6] };

const DETAILS = {};

DETAILS.uno = (g, { cx, cz, w, d, top }) => {
  g.add(box(2.4, 1.1, 2.0, metal(), cx - w / 2 + 0.9, top + 0.55, cz - 2.0)); // USB-B
  g.add(box(2.6, 1.1, 1.8, blackPlastic(), cx - w / 2 + 1.1, top + 0.55, cz + 3.0)); // DC jak
  g.add(box(5.2, 0.4, 1.4, blackPlastic(), cx + 2.2, top + 0.2, cz + 1.5)); // ATmega328P
  addChipText(g, 'ATMEGA328P', cx + 2.2, top + 0.41, cz + 1.5, 4.8, 0.6);
  addChipText(g, 'UNO', cx - 1.4, top + 0.005, cz + 0.6, 3.0, 1.2, '#ffffff');
  for (let i = 0; i < 2; i++) {
    const cap = cyl(0.35, 0.35, 0.8, mat(0x6b7280, 0.6, 0.4), 16);
    cap.position.set(cx - 3.2 + i * 0.9, top + 0.4, cz + 3.5);
    g.add(cap);
  }
  g.add(box(0.5, 0.2, 0.5, mat(0xc0c0c0, 0.5, 0.5), cx - 4.6, top + 0.1, cz - 3.9)); // reset
};
DETAILS.nano = (g, { cx, cz, w, top }) => {
  g.add(box(1.4, 0.6, 1.6, metal(), cx - w / 2 + 0.5, top + 0.3, cz));
  g.add(box(1.5, 0.25, 1.5, blackPlastic(), cx + 0.6, top + 0.12, cz));
  g.rotation.y = 0;
};
DETAILS.esp32 = (g, { cx, cz, w, top }) => {
  g.add(box(3.4, 0.45, 2.6, metal(), cx + 1.6, top + 0.22, cz));
  addChipText(g, 'ESP32-WROOM', cx + 1.6, top + 0.46, cz, 3.0, 0.6, '#111827');
  g.add(box(1.0, 0.3, 2.4, mat(0x1d4ed8, 0.2, 0.5), cx + w / 2 - 0.4, top + 0.15, cz)); // anten
  g.add(box(1.2, 0.5, 1.2, metal(), cx - w / 2 + 0.6, top + 0.25, cz));
};
DETAILS.rpi4 = (g, { cx, cz, w, d, top }) => {
  const right = cx + w / 2;
  g.add(box(2.6, 1.5, 3.0, metal(), right - 1.1, top + 0.75, cz + 2.9)); // Ethernet
  g.add(box(2.6, 1.6, 2.4, metal(), right - 1.1, top + 0.8, cz - 0.1)); // USB
  g.add(box(2.6, 1.6, 2.4, metal(), right - 1.1, top + 0.8, cz - 2.8)); // USB
  g.add(box(2.6, 0.3, 2.6, metal(), cx - 1.8, top + 0.15, cz + 1.0)); // SoC
  addChipText(g, 'BCM2711', cx - 1.8, top + 0.31, cz + 1.0, 2.2, 0.5, '#111827');
  g.add(box(2.0, 0.2, 1.2, blackPlastic(), cx + 1.2, top + 0.1, cz + 1.2)); // RAM
  addChipText(g, 'Raspberry Pi 4', cx - 1.2, top + 0.004, cz - 1.8, 4.5, 0.7, '#ffffff');
};
DETAILS.pico = (g, { cx, cz, w, top }) => {
  g.add(box(1.3, 0.55, 1.4, metal(), cx - w / 2 + 0.55, top + 0.27, cz));
  g.add(box(1.4, 0.2, 1.4, blackPlastic(), cx + 0.3, top + 0.1, cz));
  addChipText(g, 'RP2040', cx + 0.3, top + 0.21, cz, 1.2, 0.4);
  g.add(box(0.5, 0.25, 0.5, mat(0xe5e7eb, 0.2, 0.5), cx - 2.6, top + 0.12, cz - 0.6)); // BOOTSEL
};

function addChipText(g, text, x, y, z, w, h, color = '#d1d5db') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.max(32, Math.round((512 * h) / w));
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.font = `bold ${Math.round(c.height * 0.6)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, c.width / 2, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  g.add(m);
}

function pinLabels(spec, cx, cz, w, d) {
  const scale = 48;
  const W = Math.ceil(w * scale);
  const H = Math.ceil(d * scale);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const X = (x) => (x - cx + w / 2) * scale;
  const Z = (z) => (z - cz + d / 2) * scale;
  for (const p of spec.pins) {
    const inward = p.z < cz ? 1 : -1;
    const off = spec.breadboardFriendly ? 0.55 : 0.6;
    const label = p.name.replace('GPIO', '');
    ctx.save();
    ctx.translate(X(p.x), Z(p.z + inward * off));
    ctx.rotate(-Math.PI / 2);
    ctx.font = `bold ${label.length > 4 ? 9 : 11}px sans-serif`;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

function boardUpdate(obj, c, r, dt, env) {
  const ud = obj.userData;
  const spec = ud.spec;
  let b = 0;
  const st = env.state;
  if (spec.builtinLed != null && st?.pins && c.props.running) {
    const p = st.pins.get(spec.builtinLed);
    if (p && p.mode === 'out') b = p.duty != null ? p.duty : p.value;
  }
  ud.ledMat.emissiveIntensity = b * 3;
  ud.glowLevel = b * 0.4;
}

export const MODELS = {
  breadboard: { build: breadboard },
};
for (const key of Object.keys(BOARDS)) MODELS[key] = { build: boardModel(key), update: boardUpdate };

export { PIN_H };
