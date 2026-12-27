// Ölçü aletleri, entegreler ve modüllerin 3B modelleri.
import * as THREE from 'three';
import { mat, metal, copper, blackPlastic, box, cyl, wireSeg, textPlane, screen } from './common.js';
import { localTerminals } from '../parts/index.js';
import { surfStd, surfPhys } from './real/surface.js';

const LEG = mat(0xc9ccd1, 0.9, 0.3);

/** Terminalleri gövdeye bağlayan bacaklar: her terminalden yukarı ve gövde kenarına. */
function legsTo(g, comp, topY, inset = 0.25) {
  for (const p of localTerminals(comp)) {
    const toward = p.z === 0 ? 0 : -Math.sign(p.z) * inset;
    g.add(wireSeg([p.x, 0, p.z], [p.x, topY, p.z], 0.03, LEG));
    if (toward) g.add(wireSeg([p.x, topY, p.z], [p.x, topY, p.z + toward], 0.03, LEG));
  }
}

function labelOn(g, text, w, h, x, y, z, color = '#e5e7eb', font) {
  const t = textPlane(text, w, h, { color, font: font || `bold ${Math.round(220 / Math.max(4, text.length))}px sans-serif` });
  t.position.set(x, y, z);
  g.add(t);
  return t;
}

/** Çizimi throttle eden ekran güncelleyici. */
function every(ud, dt, period, fn) {
  ud._t = (ud._t || 0) + dt;
  if (ud._t < period && ud._drawn) return;
  ud._t = 0;
  ud._drawn = true;
  fn();
}

function drawText(disp, lines, { bg = '#0b1410', fg = '#22c55e', font = 'ui-monospace, monospace', size = 0.5 } = {}) {
  disp.userData.draw((ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg;
    const n = lines.length;
    ctx.font = `bold ${Math.round((h / n) * size * 1.4)}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, w / 2, (h / n) * (i + 0.5) + 2));
  });
}

// ---------------------------------------------------------------- DIP entegre

export function dipModel(label) {
  return (c) => {
    const g = new THREE.Group();
    const terms = localTerminals(c);
    const xs = terms.map((t) => t.x);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const len = x1 - x0 + 0.5;
    const cx = (x0 + x1) / 2;
    g.add(box(len, 0.45, 2.4, mat(0x1a1a1e, 0.1, 0.55), cx, 0.55, 0));
    const notch = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16, 1, false, 0, Math.PI), mat(0x0a0a0a, 0, 1));
    notch.rotation.y = -Math.PI / 2;
    notch.position.set(x0 - 0.25, 0.785, 0);
    g.add(notch);
    const dot = cyl(0.07, 0.07, 0.01, mat(0x444444, 0, 1), 10);
    dot.position.set(x0, 0.785, 0.75);
    g.add(dot);
    labelOn(g, label, Math.min(len - 0.2, 3), 0.5, cx, 0.785, 0, '#d1d5db', 'bold 70px sans-serif');
    for (const t of terms) {
      const zEdge = Math.sign(t.z) * 1.2;
      g.add(box(0.12, 0.04, Math.abs(t.z) - 1.2 + 0.05, LEG, t.x, 0.42, (t.z + zEdge) / 2));
      g.add(box(0.08, 0.42, 0.04, LEG, t.x, 0.21, t.z));
    }
    return g;
  };
}

// ---------------------------------------------------------------- aletler

function instrumentBox(color, w = 3, d = 2.2, h = 1.4) {
  const g = new THREE.Group();
  g.add(box(w, h, d, mat(color, 0.3, 0.55), 0, h / 2 + 0.05, -d / 2 - 0.2));
  return g;
}

function probeLeads(g, comp, fromY, fromZ) {
  const colors = [0xdc2626, 0x111111, 0x2563eb, 0xfacc15];
  localTerminals(comp).forEach((p, i) => {
    const m = mat(p.name.includes('GND') || p.name.includes('COM') || p.name.includes('−') || p.name === 'N' ? 0x111111 : colors[i % colors.length], 0.2, 0.5);
    g.add(wireSeg([p.x * 0.6, fromY, fromZ], [p.x, 0.25, p.z], 0.035, m));
    g.add(wireSeg([p.x, 0.25, p.z], [p.x, 0, p.z], 0.035, m));
  });
}

function funcgen(c) {
  const g = instrumentBox(0x1e293b, 3.4, 2.2);
  const disp = screen(2, 0.6);
  disp.position.set(-0.4, 1.46, -1.0);
  g.add(disp);
  for (const x of [1.0, 1.45]) {
    const k = cyl(0.17, 0.17, 0.15, blackPlastic(), 18);
    k.position.set(x, 1.52, -1.0);
    g.add(k);
  }
  probeLeads(g, c, 0.4, -0.2);
  g.userData.disp = disp;
  return g;
}

function acsource(c) {
  const g = instrumentBox(0x4b5563, 3.2, 2);
  labelOn(g, '∿', 0.8, 0.8, -0.8, 1.46, -1.2, '#fbbf24', 'bold 200px sans-serif');
  const disp = screen(1.5, 0.5);
  disp.position.set(0.6, 1.46, -1.2);
  g.add(disp);
  probeLeads(g, c, 0.4, -0.2);
  g.userData.disp = disp;
  return g;
}

function transformer() {
  const g = new THREE.Group();
  const core = mat(0x6b7280, 0.7, 0.4);
  g.add(box(2.2, 0.3, 2.6, core, 0, 0.15, 0));
  g.add(box(2.2, 0.3, 2.6, core, 0, 2.05, 0));
  g.add(box(0.5, 1.6, 2.6, core, 0, 1.1, 0));
  for (const x of [-0.75, 0.75]) {
    const coil = cyl(0.55, 0.55, 1.5, x < 0 ? copper() : mat(0xb45309, 0.7, 0.4), 24);
    coil.rotation.z = Math.PI / 2;
    coil.rotation.y = Math.PI / 2;
    coil.position.set(x, 1.1, 0);
    g.add(coil);
  }
  for (const [x, z] of [
    [-1.5, -1],
    [-1.5, 1],
    [1.5, -1],
    [1.5, 1],
  ]) {
    g.add(wireSeg([x * 0.6, 0.6, z * 0.6], [x, 0.3, z], 0.04, copper()), wireSeg([x, 0.3, z], [x, 0, z], 0.04, copper()));
  }
  return g;
}

function bridge(c) {
  const g = new THREE.Group();
  g.add(box(1.3, 0.6, 0.5, mat(0x111111, 0.1, 0.6), 0, 0.6, 0));
  labelOn(g, '~ + − ~', 1.2, 0.25, 0, 0.91, 0, '#9ca3af', 'bold 60px sans-serif');
  legsTo(g, c, 0.3, 0);
  return g;
}

function multimeter(c) {
  const g = new THREE.Group();
  g.add(box(2.2, 0.5, 3.4, mat(0xfacc15, 0.1, 0.6), 0, 0.3, -2.2));
  g.add(box(1.9, 0.08, 3.0, mat(0x1f2937, 0.1, 0.6), 0, 0.58, -2.2));
  const disp = screen(1.6, 0.7);
  disp.position.set(0, 0.63, -3.1);
  g.add(disp);
  const knob = new THREE.Group();
  knob.position.set(0, 0.7, -1.8);
  knob.add(cyl(0.5, 0.5, 0.18, blackPlastic(), 28));
  knob.add(box(0.1, 0.05, 0.5, mat(0xffffff, 0, 0.5), 0, 0.1, -0.22));
  g.add(knob);
  probeLeads(g, c, 0.6, -0.8);
  Object.assign(g.userData, { disp, knob });
  return g;
}

function scope(c) {
  const g = new THREE.Group();
  g.add(box(4.6, 2.8, 2.2, mat(0x374151, 0.3, 0.5), 0, 1.45, -1.0));
  const disp = screen(3.0, 2.0, 384);
  disp.rotation.x = -Math.PI / 2 + 1.2;
  disp.position.set(-0.4, 1.6, 0.12);
  g.add(disp);
  for (let i = 0; i < 6; i++) {
    const k = cyl(0.13, 0.13, 0.12, blackPlastic(), 14);
    k.rotation.x = Math.PI / 2;
    k.position.set(1.6 + (i % 2) * 0.45, 2.3 - Math.floor(i / 2) * 0.5, 0.14);
    g.add(k);
  }
  const colors = [0xfacc15, 0x22d3ee, 0x111111];
  localTerminals(c).forEach((p, i) => {
    const m = mat(colors[i], 0.2, 0.5);
    g.add(wireSeg([p.x * 0.5, 0.5, 0.12], [p.x, 0.3, p.z], 0.04, m), wireSeg([p.x, 0.3, p.z], [p.x, 0, p.z], 0.04, m));
  });
  g.userData.disp = disp;
  return g;
}

function drawScope(disp, c, st) {
  disp.userData.draw((ctx, w, h) => drawScopeCanvas(ctx, w, h, c, st, false));
}

/** Osiloskop ekranını tuvale çizer (3B ekran ve büyük panel ortak). */
/** Ekranın başladığı an. Tetikleme: CH1'in son yükselen eşik geçişi */
export function scopeStart(buf, span, trig = 0) {
  const tEnd = buf[buf.length - 1][0];
  let tStart = tEnd - span;
  for (let i = buf.length - 1; i > 0; i--) {
    const [t, v] = buf[i];
    const pv = buf[i - 1][1];
    if (t > tEnd - span * 0.05) continue;
    if (t < tEnd - span * 2) break;
    if (pv != null && v != null && pv < trig && v >= trig) {
      tStart = t - span * 0.1;
      if (tStart + span <= tEnd) break;
    }
  }
  return tStart;
}

export function drawScopeCanvas(ctx, w, h, c, st, big) {
  ctx.fillStyle = '#04120c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(120,255,180,0.15)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) {
    ctx.beginPath();
    ctx.moveTo((w / 10) * i, 0);
    ctx.lineTo((w / 10) * i, h);
    ctx.stroke();
  }
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(0, (h / 8) * i);
    ctx.lineTo(w, (h / 8) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,255,180,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  const buf = st?.buf || [];
  if (buf.length < 2) return;
  const span = c.props.timeDiv * 10;
  const tStart = scopeStart(buf, span, st.trigLevel ?? 0);
  const draw = (ch, color, vdiv) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = big ? 2 : 3;
    ctx.beginPath();
    let started = false;
    for (const s of buf) {
      if (s[0] < tStart || s[0] > tStart + span) continue;
      const v = s[ch];
      if (v == null) continue;
      const x = ((s[0] - tStart) / span) * w;
      const y = h / 2 - (v / (vdiv * 4)) * (h / 2);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else ctx.lineTo(x, y);
    }
    ctx.stroke();
  };
  draw(1, '#facc15', c.props.vDiv1);
  draw(2, '#22d3ee', c.props.vDiv2);
  if (big) {
    ctx.fillStyle = '#facc15';
    ctx.font = '13px ui-monospace, monospace';
    ctx.fillText(`CH1 ${c.props.vDiv1} V/b`, 8, 16);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`CH2 ${c.props.vDiv2} V/b`, 110, 16);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(c.props.timeDiv < 5e-4 ? `${+(c.props.timeDiv * 1e6).toPrecision(3)} µs/b` : `${c.props.timeDiv * 1000} ms/b`, w - 90, 16);
  }
}

function logicprobe() {
  const g = new THREE.Group();
  const body = cyl(0.18, 0.18, 1.8, mat(0x1d4ed8, 0.2, 0.5), 16);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.5, -0.6);
  g.add(body);
  const ledMat = surfStd({ color: 0x333333, emissive: 0x000000, emissiveIntensity: 2 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), ledMat);
  led.position.set(0.4, 0.72, -0.6);
  g.add(led);
  g.add(wireSeg([-0.9, 0.5, -0.6], [-0.5, 0.15, 0], 0.03), wireSeg([-0.5, 0.15, 0], [-0.5, 0, 0], 0.03));
  g.add(wireSeg([0.9, 0.5, -0.6], [0.5, 0.15, 0], 0.03, mat(0x111111, 0.2, 0.5)), wireSeg([0.5, 0.15, 0], [0.5, 0, 0], 0.03, mat(0x111111, 0.2, 0.5)));
  Object.assign(g.userData, { ledMat, glow: { y: 0.8, x: 0.4, z: -0.6, color: 0xff3333 } });
  return g;
}

function to220(label) {
  return (c) => {
    const g = new THREE.Group();
    g.add(box(0.9, 1.0, 0.3, mat(0x111111, 0.1, 0.5), 0, 0.85, 0));
    g.add(box(0.9, 0.7, 0.08, metal(), 0, 1.65, -0.12));
    const t = textPlane(label, 0.8, 0.3, { color: '#d1d5db', font: 'bold 70px sans-serif' });
    t.rotation.set(0, 0, 0);
    t.position.set(0, 0.9, 0.16);
    g.add(t);
    for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x * 0.6, 0.35, 0], [x, 0.15, 0], 0.045), wireSeg([x, 0.15, 0], [x, 0, 0], 0.045));
    return g;
  };
}

// ---------------------------------------------------------------- modüller

function pcb(w, d, color, y = 0.5) {
  const g = new THREE.Group();
  g.add(box(w, 0.1, d, mat(color, 0.1, 0.55), 0, y, -d / 2 - 0.15));
  return g;
}

function headerLegs(g, c, y) {
  for (const p of localTerminals(c)) {
    g.add(box(0.07, y + 0.15, 0.07, mat(0xd4af37, 0.9, 0.3), p.x, (y + 0.15) / 2, p.z));
    g.add(box(0.3, 0.25, 0.3, blackPlastic(), p.x, y - 0.12, p.z - 0.15));
  }
}

function servo() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.position.set(0, 0, -3);
  // SG90: yarı saydam mavi plastik gövde, montaj kulakları (vida delikli), dişli kulesi, yan etiket
  const shell = surfPhys({ color: 0x2457d6, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.3, transparent: true, opacity: 0.94 });
  body.add(box(2.4, 1.3, 1.25, shell, 0, 0.65, 0));
  body.add(box(3.2, 0.1, 1.25, shell, 0, 1.0, 0));
  for (const s of [-1, 1]) {
    const hole = cyl(0.1, 0.1, 0.12, mat(0x0b0c0e, 0, 1), 12);
    hole.position.set(s * 1.42, 1.0, 0);
    body.add(hole);
  }
  const tower = cyl(0.42, 0.42, 0.2, shell, 24);
  tower.position.set(-0.6, 1.4, 0);
  body.add(tower);
  const sticker = textPlane('TowerPro  SG90  9g', 2.1, 0.42, { color: '#e8ecf5', bg: '#14181f', font: 'bold 54px sans-serif', px: 512 });
  sticker.rotation.set(0, 0, 0);
  sticker.position.set(0, 0.6, 0.628);
  body.add(sticker);
  const shaft = cyl(0.25, 0.25, 0.3, mat(0xf5f5f5, 0.1, 0.5), 16);
  shaft.position.set(-0.6, 1.45, 0);
  body.add(shaft);
  const horn = new THREE.Group();
  horn.position.set(-0.6, 1.65, 0);
  horn.add(box(1.6, 0.08, 0.32, mat(0xf8fafc, 0.1, 0.5), 0.55, 0, 0));
  horn.add(cyl(0.3, 0.3, 0.1, mat(0xf8fafc, 0.1, 0.5), 16));
  for (let i = 1; i <= 4; i++) {
    const h = cyl(0.045, 0.045, 0.1, mat(0x9ca3af, 0.1, 0.6), 8);
    h.position.set(0.3 + i * 0.25, 0.01, 0);
    horn.add(h);
  }
  const screw = cyl(0.08, 0.08, 0.04, metal(), 10);
  screw.position.y = 0.06;
  horn.add(screw);
  body.add(horn);
  g.add(body);
  const cols = [0x7c2d12, 0xdc2626, 0xf97316];
  [-0.5, 0, 0.5].forEach((x, i) => {
    const m = mat(cols[i], 0.1, 0.5);
    g.add(wireSeg([0.9 + i * 0.08, 0.6, -2.4], [x, 0.3, -0.4], 0.04, m), wireSeg([x, 0.3, -0.4], [x, 0.3, 0], 0.04, m), wireSeg([x, 0.3, 0], [x, 0, 0], 0.04, m));
  });
  g.userData.horn = horn;
  return g;
}

function lcd(c) {
  const wide = c.props.cols === 20;
  const W = wide ? 7.6 : 6.2;
  const g = pcb(W, 2.8, 0x1f5f3a, 0.75);
  // metal çerçeve (bezel) ve dört montaj deliği
  g.add(box(wide ? 6.9 : 5.7, 0.42, 2.05, mat(0xb9bfc6, 0.9, 0.3), 0, 0.98, -1.55));
  g.add(box(wide ? 6.5 : 5.3, 0.06, 1.62, blackPlastic(), 0, 1.2, -1.55));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const h = cyl(0.16, 0.16, 0.12, mat(0x0b0c0e, 0, 1), 14);
      h.position.set(sx * (W / 2 - 0.28), 0.76, -1.55 + sz * 1.12);
      g.add(h);
      const ring = cyl(0.24, 0.24, 0.105, mat(0xc7ccd2, 0.9, 0.3), 14);
      ring.position.copy(h.position);
      g.add(ring);
    }
  const disp = screen(wide ? 6.2 : 5.0, 1.3, 512);
  disp.position.set(0, 1.24, -1.55);
  g.add(disp);
  headerLegs(g, c, 0.7);
  g.userData.disp = disp;
  return g;
}

let _meshTex = null;
/** Transdüser ön ızgarası (ince tel örgü) */
function meshTexture() {
  if (_meshTex) return _meshTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#16181c';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#5b616a';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 128; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }
  _meshTex = new THREE.CanvasTexture(c);
  _meshTex.colorSpace = THREE.SRGBColorSpace;
  return _meshTex;
}

function hcsr04(c) {
  const g = pcb(4.4, 2.0, 0x1f4fae, 0.8);
  const meshTex = meshTexture();
  ['T', 'R'].forEach((lab, i) => {
    const x = i ? 1.2 : -1.2;
    const t = cyl(0.75, 0.75, 1.0, mat(0xc4c9cf, 0.92, 0.28), 32);
    t.rotation.x = Math.PI / 2;
    t.position.set(x, 1.3, -1.6);
    g.add(t);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.64, 32), surfStd({ map: meshTex, color: 0xffffff, roughness: 0.8, metalness: 0.2 }));
    mesh.position.set(x, 1.3, -2.105);
    mesh.rotation.y = Math.PI;
    g.add(mesh);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.06, 8, 32), mat(0xdfe3e8, 0.95, 0.2));
    ring.position.set(x, 1.3, -2.1);
    g.add(ring);
    const tl = textPlane(lab, 0.3, 0.3, { color: '#f8fafc', font: 'bold 200px sans-serif' });
    tl.position.set(x, 0.86, -0.6);
    g.add(tl);
  });
  // 4 MHz kristal ve baskı
  const xt = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.42, 6, 14).rotateZ(Math.PI / 2), mat(0xc9ced4, 0.95, 0.22));
  xt.position.set(0, 0.95, -1.4);
  g.add(xt);
  const nm = textPlane('HC-SR04', 1.2, 0.3, { color: '#e8ecf5', font: 'bold 80px sans-serif', px: 512 });
  nm.position.set(0, 0.86, -0.55);
  g.add(nm);
  headerLegs(g, c, 0.75);
  const target = new THREE.Group();
  target.add(box(3, 2, 0.3, mat(0xa16207, 0.1, 0.7), 0, 1.0, 0));
  g.add(target);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.9, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  beam.rotation.x = Math.PI / 2;
  g.add(beam);
  Object.assign(g.userData, { target, beam });
  return g;
}

function dht(c) {
  const g = new THREE.Group();
  const white = c.props.model === 'DHT22';
  const bodyMat = mat(white ? 0xf1f5f9 : 0x1f7fd6, 0.05, 0.6);
  g.add(box(1.6, 2.0, 0.7, bodyMat, 0, 1.4, -0.4));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) g.add(box(0.22, 0.14, 0.04, mat(0x071423, 0, 1), -0.5 + j * 0.33, 2.05 - i * 0.26, -0.04));
  const lbl = textPlane(white ? 'DHT22' : 'DHT11', 1.0, 0.22, { color: white ? '#334155' : '#dbeafe', font: 'bold 80px sans-serif' });
  lbl.rotation.set(0, 0, 0);
  lbl.position.set(0, 0.58, -0.04);
  g.add(lbl);
  for (const p of localTerminals(c)) g.add(wireSeg([p.x, 0.4, -0.3], [p.x, 0, p.z], 0.035));
  return g;
}

function pir(c) {
  const g = pcb(3, 3, 0x15803d, 0.6);
  const domeMat = surfStd({ color: 0xf8fafc, roughness: 0.3, transparent: true, opacity: 0.92, emissive: 0xff2222, emissiveIntensity: 0 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.set(0, 0.65, -1.65);
  g.add(dome);
  headerLegs(g, c, 0.55);
  Object.assign(g.userData, { domeMat, glow: { y: 1.4, z: -1.65, color: 0xff2222 } });
  return g;
}

function neopixel(c) {
  const g = new THREE.Group();
  const n = c.props.count;
  const ring = c.props.shape === 'ring';
  const leds = [];
  const base = mat(0x111111, 0.1, 0.6);
  if (ring) {
    const r = Math.max(1.2, n * 0.14);
    const torus = new THREE.Mesh(new THREE.TorusGeometry(r, 0.35, 8, 48), base);
    torus.rotation.x = Math.PI / 2;
    torus.position.set(0, 0.6, -r - 0.8);
    g.add(torus);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const m = surfStd({ color: 0xf8fafc, emissive: 0x000000, emissiveIntensity: 2.2 });
      const l = box(0.4, 0.12, 0.4, m, Math.cos(a) * r, 0.72, -r - 0.8 + Math.sin(a) * r);
      g.add(l);
      leds.push(m);
    }
  } else {
    g.add(box(n * 0.8 + 0.2, 0.08, 0.7, base, (n * 0.8) / 2 - 0.4, 0.5, -1.0));
    for (let i = 0; i < n; i++) {
      const m = surfStd({ color: 0xf8fafc, emissive: 0x000000, emissiveIntensity: 2.2 });
      g.add(box(0.45, 0.14, 0.45, m, i * 0.8, 0.6, -1.0));
      leds.push(m);
    }
  }
  const cols = [0xdc2626, 0x16a34a, 0xf8fafc];
  localTerminals(c).forEach((p, i) => {
    const m = mat(cols[i], 0.1, 0.5);
    g.add(wireSeg([p.x * 0.4 - 0.4, 0.5, -0.7], [p.x, 0.3, p.z], 0.035, m), wireSeg([p.x, 0.3, p.z], [p.x, 0, p.z], 0.035, m));
  });
  Object.assign(g.userData, { leds, glow: { y: 1.2, x: ring ? 0 : (n * 0.8) / 2, z: -1.5, color: 0xffffff } });
  return g;
}

function joystick(c) {
  const g = pcb(3.0, 3.0, 0x111827, 0.55);
  g.add(box(1.8, 0.7, 1.8, mat(0x374151, 0.2, 0.5), 0, 0.95, -1.65));
  const stick = new THREE.Group();
  stick.position.set(0, 1.3, -1.65);
  const rod = cyl(0.09, 0.09, 0.9, metal(), 12);
  rod.position.y = 0.45;
  stick.add(rod);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x111111, 0.1, 0.7));
  cap.position.y = 0.9;
  stick.add(cap);
  g.add(stick);
  headerLegs(g, c, 0.5);
  g.userData.stick = stick;
  return g;
}

function stepper(c) {
  const g = pcb(3.6, 3.0, 0x15803d, 0.55);
  g.add(box(1.6, 0.4, 0.6, blackPlastic(), 0, 0.8, -1.2));
  labelOn(g, 'ULN2003', 1.4, 0.3, 0, 1.01, -1.2, '#d1d5db', 'bold 60px sans-serif');
  const leds = [];
  for (let i = 0; i < 4; i++) {
    const m = surfStd({ color: 0x3f1d1d, emissive: 0xff2020, emissiveIntensity: 0 });
    g.add(box(0.2, 0.12, 0.2, m, -0.9 + i * 0.6, 0.66, -2.2));
    leds.push(m);
  }
  const motor = new THREE.Group();
  motor.position.set(0, 0, -5.2);
  const body = cyl(1.4, 1.4, 1.0, mat(0xc0c4cc, 0.7, 0.35), 32);
  body.position.y = 0.6;
  motor.add(body);
  const top = cyl(1.3, 1.3, 0.1, mat(0x1d4ed8, 0.3, 0.5), 32);
  top.position.y = 1.15;
  motor.add(top);
  const rotor = new THREE.Group();
  rotor.position.set(0, 1.4, 0.4);
  rotor.add(cyl(0.15, 0.15, 0.5, metal(), 12));
  rotor.add(box(1.4, 0.08, 0.2, mat(0xef4444, 0.1, 0.5), 0.6, 0.25, 0));
  motor.add(rotor);
  g.add(motor);
  headerLegs(g, c, 0.5);
  Object.assign(g.userData, { rotor, leds, shown: 0 });
  return g;
}

function soil(c) {
  const g = pcb(1.6, 1.2, 0x1d4ed8, 0.55);
  for (const x of [-0.45, 0.45]) g.add(box(0.4, 0.06, 3.2, mat(0xd4af37, 0.8, 0.3), x, 0.55, -2.8));
  headerLegs(g, c, 0.5);
  return g;
}

// ---------------------------------------------------------------- kayıt

const fmtV = (v, u) => {
  if (v == null || !Number.isFinite(v)) return 'OL';
  const a = Math.abs(v);
  if (u === 'Ω') return a >= 1e6 ? `${(v / 1e6).toFixed(2)} MΩ` : a >= 1e3 ? `${(v / 1e3).toFixed(2)} kΩ` : `${v.toFixed(1)} Ω`;
  if (a < 1 && a > 0) return `${(v * 1000).toFixed(1)} m${u}`;
  return `${v.toFixed(2)} ${u}`;
};

function logic8(c) {
  const g = new THREE.Group();
  g.add(box(4.2, 0.6, 1.6, mat(0x1f2937, 0.2, 0.5), 0, 0.4, -0.6));
  labelOn(g, 'LOGIC 8CH', 2.6, 0.4, 0, 0.71, -0.6, '#facc15', 'bold 60px sans-serif');
  const cols = [0x111111, 0x7c2d12, 0xdc2626, 0xf97316, 0xfacc15, 0x16a34a, 0x2563eb, 0x9333ea, 0x6b7280];
  localTerminals(c).forEach((p, i) => {
    const m = mat(i === 8 ? 0x111111 : cols[i % cols.length], 0.1, 0.5);
    g.add(wireSeg([p.x * 0.8, 0.3, 0.1], [p.x, 0.2, p.z], 0.03, m), wireSeg([p.x, 0.2, p.z], [p.x, 0, p.z], 0.03, m));
  });
  return g;
}

export const MODELS = {
  logic8: { build: logic8 },
  funcgen: {
    build: funcgen,
    update(obj, c, r, dt) {
      every(obj.userData, dt, 0.3, () => {
        const wv = { sine: '∿', square: '⊓', triangle: '⋀', saw: '⩘' }[c.props.waveform];
        drawText(obj.userData.disp, [`${wv} ${c.props.freq} Hz`, `${c.props.amplitude} Vp`], { fg: '#93c5fd' });
      });
    },
  },
  acsource: {
    build: acsource,
    update(obj, c, r, dt) {
      every(obj.userData, dt, 0.5, () => drawText(obj.userData.disp, [`${c.props.vrms} V ~`], { fg: c.props.vrms >= 230 ? '#f87171' : '#fbbf24' }));
    },
  },
  transformer: { build: transformer },
  bridge: { build: bridge },
  multimeter: {
    build: multimeter,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.knob.rotation.y = -['vdc', 'vac', 'a', 'ohm', 'cont'].indexOf(c.props.mode) * 0.6;
      every(ud, dt, 0.2, () => {
        const rd = r?.reading;
        drawText(ud.disp, [rd ? fmtV(rd.value, rd.unit) : '----'], { bg: '#a3b18a', fg: '#111827' });
      });
    },
  },
  scope: {
    build: scope,
    update(obj, c, r, dt, env) {
      every(obj.userData, dt, 0.1, () => drawScope(obj.userData.disp, c, env.state));
    },
  },
  ne555: { build: dipModel('NE555') },
  lm358: { build: dipModel('LM358') },
  hc00: { build: dipModel('74HC00') },
  hc08: { build: dipModel('74HC08') },
  hc32: { build: dipModel('74HC32') },
  hc86: { build: dipModel('74HC86') },
  hc04: { build: dipModel('74HC04') },
  hc595: { build: dipModel('74HC595') },
  pc817: { build: dipModel('PC817') },
  lm7805: { build: to220('7805') },
  ams1117: { build: to220('1117') },
  logicprobe: {
    build: logicprobe,
    update(obj, c, r) {
      const ud = obj.userData;
      const l = r?.level;
      const col = l === 1 ? 0xff2020 : l === 0 ? 0x22ff44 : 0xffcc00;
      ud.ledMat.emissive.setHex(r && (l != null || r.V !== undefined) ? col : 0x000000);
      ud.glow.color = col;
      ud.glowLevel = 0.3;
    },
  },
  servo: {
    build: servo,
    update(obj, c, r) {
      obj.userData.horn.rotation.y = ((r?.angle ?? 90) - 90) * (Math.PI / 180);
    },
  },
  lcd: {
    build: lcd,
    update(obj, c, r, dt) {
      every(obj.userData, dt, 0.15, () => {
        const rows = r?.rows?.length ? r.rows : null;
        const cols = c.props.cols;
        const n = cols === 20 ? 4 : 2;
        const lines = rows ? rows.slice(0, n).map((l) => l.padEnd(cols).slice(0, cols)) : Array(n).fill(' '.repeat(cols));
        const lit = r?.bl;
        obj.userData.disp.userData.draw((ctx, w, h) => {
          ctx.fillStyle = lit ? '#3b82f6' : '#1e293b';
          ctx.fillRect(0, 0, w, h);
          const cw = w / (cols + 1);
          const ch = h / (n + 0.6);
          ctx.font = `bold ${Math.round(ch * 0.72)}px ui-monospace, monospace`;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'center';
          lines.forEach((l, i) => {
            for (let k = 0; k < cols; k++) {
              ctx.fillStyle = lit ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
              ctx.fillRect(cw * (k + 0.55), ch * (i + 0.35), cw * 0.9, ch * 0.92);
              ctx.fillStyle = '#f8fafc';
              ctx.fillText(l[k], cw * (k + 1), ch * (i + 0.8));
            }
          });
        });
      });
    },
  },
  hcsr04: {
    build: hcsr04,
    update(obj, c) {
      const d = Math.min(12, 1.5 + c.props.distance / 25);
      obj.userData.target.position.set(0, 0, -2.4 - d);
      obj.userData.beam.scale.set(1, d, 1);
      obj.userData.beam.position.set(0, 1.3, -2.2 - d / 2);
    },
  },
  dht11: { build: dht },
  pir: {
    build: pir,
    update(obj, c, r) {
      obj.userData.domeMat.emissiveIntensity = r?.out ? 0.5 : 0;
      obj.userData.glowLevel = r?.out ? 0.3 : 0;
    },
  },
  neopixel: {
    build: neopixel,
    update(obj, c, r) {
      const ud = obj.userData;
      const cols = r?.colors || [];
      let sr = 0;
      let sg = 0;
      let sb = 0;
      ud.leds.forEach((m, i) => {
        const [R, G, B] = cols[i] || [0, 0, 0];
        m.emissive.setRGB(R / 255, G / 255, B / 255);
        m.color.setRGB(0.6 + (R / 255) * 0.4, 0.6 + (G / 255) * 0.4, 0.6 + (B / 255) * 0.4);
        sr += R;
        sg += G;
        sb += B;
      });
      const m = Math.max(sr, sg, sb);
      ud.glowLevel = Math.min(1.2, m / 255 / 3);
      if (m > 0) ud.glow.color = new THREE.Color(sr / m, sg / m, sb / m).getHex();
    },
  },
  joystick: {
    build: joystick,
    update(obj, c) {
      obj.userData.stick.rotation.z = -((c.props.x - 50) / 50) * 0.45;
      obj.userData.stick.rotation.x = ((c.props.y - 50) / 50) * 0.45;
      obj.userData.stick.position.y = c.props.pressed ? 1.2 : 1.3;
    },
  },
  stepper: {
    build: stepper,
    update(obj, c, r, dt, env) {
      const ud = obj.userData;
      const target = ((r?.angle ?? 0) * Math.PI) / 180;
      const maxStep = 2 * dt; // görsel dönüş hızı sınırı (rad/s)
      ud.shown += Math.max(-maxStep, Math.min(maxStep, target - ud.shown));
      ud.rotor.rotation.y = -ud.shown;
      const bits = env.state?.bits || [];
      ud.leds.forEach((m, i) => (m.emissiveIntensity = bits[i] ? 2 : 0));
    },
  },
  soil: { build: soil },
};
