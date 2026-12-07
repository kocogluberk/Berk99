// Breadboard ve mikrodenetleyici kartlarının 3B modelleri.
import * as THREE from 'three';
import { mat, metal, blackPlastic, box, cyl, mergeStatic } from './common.js';
import { breadboardLayout, BB_TOP } from '../parts/breadboard.js';
import { BOARDS } from '../mcu/boards.js';
import { surfStd, surfPhys, pcbMaps, applyPcbMaps } from './real/surface.js';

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
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L.width, L.depth), surfStd({ map: tex, transparent: true, depthWrite: false, roughness: 0.65, metalness: 0, surf: 'ink' }));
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
    // lehim maskesi: hafif parlak vernik (clearcoat); kenarlar FR4 rengi
    const pcbMap = pcbTexture(spec, key, cx, cz, w, d);
    const pcbTop = surfPhys({ color: 0xffffff, map: pcbMap, roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3, surf: 'mask' });
    if (pcbMap.image && !pcbMap.userData.maps) pcbMap.userData.maps = pcbMaps(pcbMap.image, { pads: ['#c7ccd2', '#e2c36b'], silk: '#f8fafc' }) || 'yok';
    if (pcbMap.userData.maps !== 'yok') applyPcbMaps(pcbTop, pcbMap.userData.maps);
    const edge = mat(new THREE.Color(spec.color).multiplyScalar(0.55).getHex(), 0.05, 0.7);
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(w, thick, d), [edge, edge, pcbTop, edge, edge, edge]);
    pcb.position.set(cx, lift, cz);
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
        // Uno: dişi başlık deliği (gövde şerit olarak aşağıda) + içte altın yay
        g.add(box(0.16, 0.012, 0.16, mat(0x050505, 0, 1), p.x, top + 0.426, p.z));
        g.add(box(0.06, 0.012, 0.12, pinMat, p.x, top + 0.42, p.z));
      }
    }
    if (key === 'uno') for (const st of headerStrips(spec.pins)) g.add(box(st.len, 0.42, 0.5, headerMat, st.x, top + 0.21, st.z));
    // ayrıntılar
    const details = DETAILS[key];
    if (details) details(g, { cx, cz, w, d, top });
    // güç ve dahili LED'ler
    const onMat = surfStd({ color: 0x14532d, emissive: 0x22ff55, emissiveIntensity: 1.5 });
    const ledMat = surfStd({ color: 0x3b2a00, emissive: key === 'esp32' ? 0x3b82f6 : key === 'uno' || key === 'nano' ? 0xffaa00 : 0x22ff55, emissiveIntensity: 0 });
    const ledPos = LED_POS[key] || [cx, cz];
    g.add(box(0.22, 0.08, 0.14, onMat, ledPos[0] + 0.4, top + 0.04, ledPos[1]));
    const bled = box(0.22, 0.08, 0.14, ledMat, ledPos[0], top + 0.04, ledPos[1]);
    g.add(bled);
    mergeStatic(g);
    Object.assign(g.userData, { ledMat, glow: { y: top + 0.3, x: ledPos[0], z: ledPos[1], color: ledMat.emissive.getHex() }, spec });
    return g;
  };
}

const LED_POS = { uno: [-1.6, -3.2], nano: [0.6, 0.4], esp32: [2.2, 0.8], rpi4: [-6.8, 3.8], pico: [-3.6, 0.6] };

const DETAILS = {};

DETAILS.uno = (g, { cx, cz, w, d, top }) => {
  const L = cx - w / 2;
  // USB-B: metal kabuk, ön ağzı ve içindeki plastik dil
  const usb = new THREE.Group();
  usb.add(box(2.4, 1.1, 2.0, metal(), 0, 0.55, 0));
  usb.add(box(0.04, 0.72, 1.3, mat(0x0b0c0e, 0, 1), -1.205, 0.55, 0));
  usb.add(box(0.05, 0.3, 0.75, mat(0xf2f2f2, 0.05, 0.5), -1.19, 0.55, 0));
  for (const z of [-0.6, 0.6]) usb.add(box(2.2, 0.03, 0.08, mat(0x9aa1a9, 0.9, 0.35), 0, 1.11, z));
  usb.position.set(L + 0.9, top, cz - 2.0);
  g.add(usb);
  // DC jak: siyah gövde, yuvarlak ağız ve orta pin
  const jack = new THREE.Group();
  jack.add(box(2.6, 1.1, 1.8, blackPlastic(), 0, 0.55, 0));
  const mouth = cyl(0.45, 0.45, 0.06, mat(0x050505, 0, 1), 24);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(-1.31, 0.6, 0);
  jack.add(mouth);
  const ctr = cyl(0.1, 0.1, 0.4, metal(), 12);
  ctr.rotation.z = Math.PI / 2;
  ctr.position.set(-1.15, 0.6, 0);
  jack.add(ctr);
  jack.position.set(L + 1.1, top, cz + 3.0);
  g.add(jack);
  // ATmega328P (DIP-28): pin-1 çentiği, nokta, kanat bacaklar
  dipChip(g, 14, cx + 1.7, top, cz + 1.5, ['ATMEGA328P-PU', '1943']);
  // 16 MHz kristal (oval metal kutu)
  const xtal = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.5, 6, 16).rotateZ(Math.PI / 2), mat(0xc9ced4, 0.95, 0.22));
  xtal.scale.set(1, 0.55, 1);
  xtal.position.set(cx + 0.2, top + 0.14, cz - 0.6);
  g.add(xtal);
  addChipText(g, '16.000', cx + 0.2, top + 0.27, cz - 0.6, 0.7, 0.18, '#4b5563');
  // ATmega16U2 (USB arabirimi, QFP) ve regülatör
  qfp(g, cx - 3.9, top, cz - 0.4, 1.0, '16U2');
  g.add(box(0.7, 0.3, 0.6, mat(0x141518, 0.05, 0.5), cx - 4.0, top + 0.15, cz + 2.1));
  g.add(box(0.7, 0.04, 0.4, metal(), cx - 4.0, top + 0.02, cz + 2.55));
  // elektrolitik kondansatörler (alüminyum kutu, üst çentik)
  for (let i = 0; i < 2; i++) {
    const cap = cyl(0.33, 0.33, 0.75, mat(0xb8bec6, 0.85, 0.3), 24);
    cap.position.set(cx - 3.1 + i * 0.85, top + 0.375, cz + 2.05);
    g.add(cap);
    const capTop = box(0.36, 0.01, 0.04, mat(0x6b7280, 0.6, 0.4), cx - 3.1 + i * 0.85, top + 0.755, cz + 2.05);
    g.add(capTop, box(0.04, 0.01, 0.36, mat(0x6b7280, 0.6, 0.4), cx - 3.1 + i * 0.85, top + 0.755, cz + 2.05));
  }
  // SMD kondansatör/dirençler
  const smd = [[-0.6, -0.4], [-0.6, 0.1], [1.2, -1.6], [1.6, -1.6], [-1.2, -1.2], [-0.8, -1.2], [3.6, -0.6], [2.4, 0.3]];
  for (const [x, z] of smd) {
    g.add(box(0.26, 0.1, 0.14, mat(0xc4a374, 0.1, 0.6), cx + x, top + 0.05, cz + z));
    for (const s of [-1, 1]) g.add(box(0.06, 0.11, 0.15, mat(0xd8dce2, 0.9, 0.3), cx + x + s * 0.11, top + 0.055, cz + z));
  }
  // reset düğmesi (metal çerçeve + kırmızı kapak)
  g.add(box(0.62, 0.18, 0.62, metal(), cx - 4.6, top + 0.09, cz - 3.9));
  const rb = cyl(0.16, 0.16, 0.12, mat(0xc0262d, 0.1, 0.45), 16);
  rb.position.set(cx - 4.6, top + 0.24, cz - 3.9);
  g.add(rb);
  // ICSP 2×3 erkek pin
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++) {
      g.add(box(0.42, 0.12, 0.42, blackPlastic(), cx + 5.85 + j * 0.4, top + 0.06, cz + 1.0 + i * 0.4));
      g.add(box(0.08, 0.6, 0.08, mat(0xd4af37, 0.9, 0.3), cx + 5.85 + j * 0.4, top + 0.3, cz + 1.0 + i * 0.4));
    }
};
DETAILS.nano = (g, { cx, cz, w, top }) => {
  const usb = box(1.4, 0.6, 1.6, metal(), cx - w / 2 + 0.5, top + 0.3, cz);
  g.add(usb, box(0.04, 0.3, 0.9, mat(0x0b0c0e, 0, 1), cx - w / 2 - 0.21, top + 0.3, cz));
  qfp(g, cx + 0.6, top, cz, 1.3, 'ATMEGA328P');
  g.add(box(0.6, 0.2, 0.6, metal(), cx + 2.6, top + 0.1, cz + 0.6));
  const rb = cyl(0.13, 0.13, 0.1, mat(0xf2f2f2, 0.1, 0.5), 14);
  rb.position.set(cx + 2.6, top + 0.24, cz + 0.6);
  g.add(rb);
  const xtal = box(0.55, 0.16, 0.25, mat(0xc9ced4, 0.9, 0.25), cx - 1.0, top + 0.08, cz - 0.6);
  g.add(xtal);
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

/** Aynı satırdaki ardışık pinleri tek başlık şeridinde topla */
function headerStrips(pins) {
  const rows = new Map();
  for (const p of pins) {
    const k = p.z.toFixed(2);
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k).push(p.x);
  }
  const out = [];
  for (const [z, xs] of rows) {
    xs.sort((a, b) => a - b);
    let s0 = xs[0];
    let prev = xs[0];
    const flush = () => out.push({ x: (s0 + prev) / 2, z: Number(z), len: prev - s0 + 0.5 });
    for (const x of xs.slice(1)) {
      if (x - prev > 0.51) {
        flush();
        s0 = x;
      }
      prev = x;
    }
    flush();
  }
  return out;
}

/** Kart üstünde DIP entegre: n pin/yan, 0,5 aralık */
function dipChip(g, perSide, x, top, z, lines) {
  const len = perSide * 0.5;
  const epoxy = surfPhys({ color: 0x141518, roughness: 0.55, metalness: 0.05, clearcoat: 0.25, clearcoatRoughness: 0.6 });
  g.add(box(len, 0.42, 1.5, epoxy, x, top + 0.36, z));
  const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16, 1, false, 0, Math.PI), mat(0x050505, 0, 1));
  notch.rotation.y = -Math.PI / 2;
  notch.position.set(x - len / 2, top + 0.575, z);
  g.add(notch);
  const dot = cyl(0.06, 0.06, 0.01, mat(0x2a2c30, 0, 1), 12);
  dot.position.set(x - len / 2 + 0.25, top + 0.576, z + 0.5);
  g.add(dot);
  const pin = mat(0xd8dce2, 0.92, 0.28);
  for (let i = 0; i < perSide; i++) {
    const px = x - len / 2 + 0.25 + i * 0.5;
    for (const s of [-1, 1]) {
      g.add(box(0.14, 0.04, 0.22, pin, px, top + 0.3, z + s * 0.84));
      g.add(box(0.12, 0.32, 0.04, pin, px, top + 0.14, z + s * 0.95));
    }
  }
  addChipText(g, lines[0], x, top + 0.577, z - 0.12, len * 0.8, 0.42, '#c3c7cd');
  if (lines[1]) addChipText(g, lines[1], x, top + 0.577, z + 0.35, len * 0.3, 0.26, '#8d939b');
}

/** Kart üstünde QFP (kare, dört yanında bacak) */
function qfp(g, x, top, z, size, text) {
  g.add(box(size, 0.16, size, surfPhys({ color: 0x17181b, roughness: 0.5, clearcoat: 0.2 }), x, top + 0.08, z));
  const pin = mat(0xd8dce2, 0.92, 0.28);
  const n = Math.max(4, Math.round(size / 0.12));
  for (let i = 0; i < n; i++) {
    const t = -size / 2 + (i + 0.5) * (size / n);
    g.add(box(0.05, 0.03, 0.14, pin, x + t, top + 0.03, z - size / 2 - 0.05), box(0.05, 0.03, 0.14, pin, x + t, top + 0.03, z + size / 2 + 0.05));
    g.add(box(0.14, 0.03, 0.05, pin, x - size / 2 - 0.05, top + 0.03, z + t), box(0.14, 0.03, 0.05, pin, x + size / 2 + 0.05, top + 0.03, z + t));
  }
  const dot = cyl(size * 0.06, size * 0.06, 0.01, mat(0x2a2c30, 0, 1), 10);
  dot.position.set(x - size * 0.32, top + 0.165, z - size * 0.32);
  g.add(dot);
  addChipText(g, text, x, top + 0.166, z + 0.05, size * 0.85, size * 0.22, '#9ca3af');
}

/** Baskı devre dokusu: lehim maskesi rengi, bakır yollar, beyaz baskı, montaj delikleri ve pin etiketleri */
const pcbTexCache = new Map();
function pcbTexture(spec, key, cx, cz, w, d) {
  if (pcbTexCache.has(key)) return pcbTexCache.get(key);
  const scale = 64;
  const W = Math.ceil(w * scale);
  const H = Math.ceil(d * scale);
  const c = document.createElement('canvas');
  // çizim 64 piksel/birim ölçeğinde yazılmıştır; doku iki kat çözünürlükte üretilir (yakın çekimde net serigrafi)
  c.width = W * 2;
  c.height = H * 2;
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const base = new THREE.Color(spec.color);
  const css = (col, k = 1) => `rgb(${Math.round(col.r * 255 * k)},${Math.round(col.g * 255 * k)},${Math.round(col.b * 255 * k)})`;
  ctx.fillStyle = css(base);
  ctx.fillRect(0, 0, W, H);
  const X = (x) => (x - cx + w / 2) * scale;
  const Z = (z) => (z - cz + d / 2) * scale;
  // bakır yollar (maskenin altından hafif açık görünür): sözde rastgele, kart başına sabit
  let seed = [...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  ctx.strokeStyle = css(base, 1.18);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 70; i++) {
    ctx.lineWidth = rnd() < 0.15 ? 5 : 2;
    ctx.beginPath();
    let x = rnd() * W;
    let y = rnd() * H;
    ctx.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      if (rnd() < 0.5) x += (rnd() - 0.5) * W * 0.4;
      else y += (rnd() - 0.5) * H * 0.4;
      const dd = (rnd() - 0.5) * 30; // 45° köşe
      ctx.lineTo(x + dd, y + dd);
      ctx.lineTo(x + dd, y + dd);
    }
    ctx.stroke();
  }
  // geçiş delikleri (via)
  ctx.fillStyle = css(base, 1.3);
  for (let i = 0; i < 60; i++) {
    ctx.beginPath();
    ctx.arc(rnd() * W, rnd() * H, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // montaj delikleri (kalaylı halka)
  if (!spec.breadboardFriendly) {
    for (const [mx, mz] of [
      [0.06, 0.06],
      [0.94, 0.08],
      [0.07, 0.93],
      [0.93, 0.92],
    ]) {
      ctx.fillStyle = '#c7ccd2';
      ctx.beginPath();
      ctx.arc(mx * W, mz * H, 0.32 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b0c0e';
      ctx.beginPath();
      ctx.arc(mx * W, mz * H, 0.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // beyaz baskı: kart çerçevesi, pin etiketleri, model adı
  ctx.strokeStyle = 'rgba(248,250,252,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, W - 12, H - 12);
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of spec.pins) {
    const inward = p.z < cz ? 1 : -1;
    const off = spec.breadboardFriendly ? 0.55 : 0.62;
    const label = p.name.replace('GPIO', '');
    ctx.save();
    ctx.translate(X(p.x), Z(p.z + inward * off));
    ctx.rotate(-Math.PI / 2);
    ctx.font = `600 ${label.length > 4 ? 12 : 14}px Arial, sans-serif`;
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }
  const title = { uno: 'ARDUINO  UNO' }[key];
  if (title && key === 'uno') {
    ctx.font = `700 ${0.62 * scale}px Arial, sans-serif`;
    ctx.fillText('UNO', X(cx - 2.75), Z(cz + 0.55));
    ctx.font = `600 ${0.26 * scale}px Arial, sans-serif`;
    ctx.fillText('ARDUINO', X(cx - 2.75), Z(cz + 0.0));
    // sonsuz logosu
    ctx.lineWidth = 0.09 * scale;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(X(cx - 2.75 + sx * 0.3), Z(cz - 0.7), 0.26 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.font = `600 ${0.22 * scale}px Arial, sans-serif`;
    ctx.fillText('DIGITAL (PWM ~)', X(cx + 1.5), Z(cz - 3.4));
    ctx.fillText('POWER', X(cx - 0.8), Z(cz + 3.5));
    ctx.fillText('ANALOG IN', X(cx + 3.6), Z(cz + 3.5));
    ctx.fillText('ON', X(-1.2), Z(-2.75));
    ctx.fillText('L', X(-1.6), Z(-2.75));
  } else if (title) {
    ctx.font = `700 ${Math.min(0.5, d * 0.12) * scale}px Arial, sans-serif`;
    ctx.fillText(title, W / 2, H / 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  pcbTexCache.set(key, tex);
  return tex;
}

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
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), surfStd({ map: tex, transparent: true, depthWrite: false, roughness: 0.65, metalness: 0, surf: 'ink' }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  g.add(m);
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
