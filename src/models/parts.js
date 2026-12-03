// Kartlar ve breadboard dışındaki parçaların prosedürel 3B modelleri.
import * as THREE from 'three';
import { mat, metal, copper, blackPlastic, box, cyl, hcyl, leg, wireSeg, textPlane, screen, WIRE_Y, addGlow, perceived, lampLevel, filamentColor } from './common.js';
import { LED_COLORS } from '../parts/semi.js';

const DIM_GRAY = new THREE.Color(0x5a5e66);

const BAND_COLORS = [0x111111, 0x7a4a1e, 0xd62828, 0xf77f00, 0xf5d000, 0x2a9d4a, 0x1d4ed8, 0x7b2cbf, 0x8d8d8d, 0xf5f5f5];
const GOLD = 0xd4a017;
const SILVER = 0xc0c0c0;

export function resistorBands(value) {
  if (!(value > 0)) return [BAND_COLORS[0], BAND_COLORS[0], BAND_COLORS[0], GOLD];
  let exp = Math.floor(Math.log10(value)) - 1;
  let sig = Math.round(value / 10 ** exp);
  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  const mult = exp === -1 ? GOLD : exp === -2 ? SILVER : BAND_COLORS[Math.min(9, Math.max(0, exp))];
  return [BAND_COLORS[Math.floor(sig / 10)], BAND_COLORS[sig % 10], mult, GOLD];
}

/** Eksenel (iki bacaklı, yatay gövdeli) parça iskeleti. */
function axial(half, bodyLen, r, bodyMat, y = 0.42) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(r, bodyLen - 2 * r, 8, 20).rotateZ(Math.PI / 2), bodyMat);
  body.position.y = y;
  g.add(body);
  leg(g, [-bodyLen / 2 + 0.05, y, 0], -half, 0);
  leg(g, [bodyLen / 2 - 0.05, y, 0], half, 0);
  return { g, body };
}

/** Dikey (radyal) iki bacaklı parça için bacaklar. */
function radialLegs(g, half, top) {
  g.add(wireSeg([-half, top, 0], [-half, 0, 0]));
  g.add(wireSeg([half, top, 0], [half, 0, 0]));
}

// ---------------------------------------------------------------- kaynaklar

function battery() {
  const g = new THREE.Group();
  const bodyLen = 2.3;
  const body = hcyl(0.5, bodyLen, mat(0x1f2937, 0.3, 0.5));
  body.position.y = 0.6;
  g.add(body);
  const band = hcyl(0.505, bodyLen * 0.35, mat(0xe76f00, 0.5, 0.4));
  band.position.set(-bodyLen / 2 + bodyLen * 0.175, 0.6, 0);
  g.add(band);
  const nub = hcyl(0.18, 0.15, metal());
  nub.position.set(-bodyLen / 2 - 0.07, 0.6, 0);
  g.add(nub);
  const cap = hcyl(0.45, 0.05, metal());
  cap.position.set(bodyLen / 2 + 0.02, 0.6, 0);
  g.add(cap);
  const plus = textPlane('+', 0.4, 0.4, { font: 'bold 200px sans-serif' });
  plus.position.set(-bodyLen / 2 + 0.35, 1.11, 0);
  const minus = textPlane('−', 0.4, 0.4, { font: 'bold 200px sans-serif' });
  minus.position.set(bodyLen / 2 - 0.35, 1.11, 0);
  g.add(plus, minus);
  g.add(box(bodyLen, 0.12, 0.9, mat(0x374151, 0.1, 0.8), 0, 0.06, 0));
  g.add(wireSeg([-bodyLen / 2 - 0.12, 0.6, 0], [-1.5, 0.6, 0]), wireSeg([-1.5, 0.6, 0], [-1.5, 0, 0]));
  g.add(wireSeg([bodyLen / 2, 0.6, 0], [1.5, 0.6, 0]), wireSeg([1.5, 0.6, 0], [1.5, 0, 0]));
  return g;
}

function dcsupply() {
  const g = new THREE.Group();
  g.add(box(2.6, 1.3, 1.8, mat(0x334155, 0.3, 0.6), 0, 0.65, 0.4));
  const disp = screen(1.4, 0.5);
  disp.position.set(-0.3, 1.31, 0.2);
  g.add(disp);
  const knob = cyl(0.22, 0.22, 0.18, blackPlastic());
  knob.position.set(0.85, 1.39, 0.25);
  g.add(knob);
  const red = cyl(0.14, 0.14, 0.3, mat(0xdc2626, 0.2, 0.4));
  red.position.set(-1.5, 0.3, 0);
  const blk = cyl(0.14, 0.14, 0.3, mat(0x111111, 0.2, 0.4));
  blk.position.set(1.5, 0.3, 0);
  g.add(red, blk);
  g.userData.disp = disp;
  return g;
}

function ground() {
  const g = new THREE.Group();
  g.add(wireSeg([0, 0, 0], [0, 0.6, 0], 0.05));
  const m = mat(0x9ca3af, 0.8, 0.3);
  [0.6, 0.42, 0.24].forEach((w, i) => g.add(box(w, 0.06, 0.08, m, 0, 0.6 - i * 0.14, 0)));
  return g;
}

function junction() {
  const g = new THREE.Group();
  return g;
}

// ---------------------------------------------------------------- pasifler

function resistor(c) {
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8c29d, roughness: 0.6 });
  const { g, body } = axial(1, 1.1, 0.2, bodyMat, 0.32);
  const bands = new THREE.Group();
  body.add(bands);
  g.userData.bodyMat = bodyMat;
  g.userData.bands = bands;
  return g;
}

function setBands(g, value) {
  const bands = g.userData.bands;
  bands.clear();
  resistorBands(value).forEach((col, i) => {
    const b = hcyl(0.215, 0.08, mat(col, col === GOLD || col === SILVER ? 0.8 : 0.1, 0.5));
    b.position.x = [-0.33, -0.17, -0.01, 0.27][i];
    bands.add(b);
  });
  g.userData.bandValue = value;
}

function potentiometer() {
  const g = new THREE.Group();
  g.add(box(1.4, 0.5, 1.2, mat(0x1e40af, 0.2, 0.5), 0, 0.45, -0.6));
  const shaft = cyl(0.14, 0.14, 0.4, metal());
  shaft.position.set(0, 0.9, -0.6);
  g.add(shaft);
  const knob = new THREE.Group();
  knob.position.set(0, 1.15, -0.6);
  const k = cyl(0.36, 0.36, 0.3, blackPlastic(), 24);
  knob.add(k);
  knob.add(box(0.06, 0.04, 0.3, mat(0xffffff, 0, 0.5), 0, 0.16, -0.16));
  g.add(knob);
  for (const x of [-1, 0, 1]) g.add(wireSeg([x, 0.25, -0.1], [x, 0.25, 0]), wireSeg([x, 0.25, 0], [x, 0, 0]));
  g.userData.knob = knob;
  return g;
}

function ldr() {
  const g = new THREE.Group();
  const head = cyl(0.3, 0.3, 0.12, mat(0xd97706, 0.1, 0.5), 24);
  head.rotation.x = Math.PI / 2;
  head.position.y = 0.75;
  g.add(head);
  const face = textPlane('〰', 0.45, 0.45, { color: '#7c2d12', font: 'bold 160px sans-serif' });
  face.rotation.set(0, 0, 0);
  face.position.set(0, 0.75, 0.07);
  g.add(face);
  radialLegs(g, 0.5, 0.45);
  g.add(wireSeg([-0.5, 0.45, 0], [-0.15, 0.62, 0]), wireSeg([0.5, 0.45, 0], [0.15, 0.62, 0]));
  return g;
}

function ntc() {
  const g = new THREE.Group();
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), mat(0x111111, 0.2, 0.4));
  bead.position.y = 0.7;
  bead.scale.set(1.2, 1, 0.8);
  g.add(bead);
  radialLegs(g, 0.5, 0.5);
  g.add(wireSeg([-0.5, 0.5, 0], [-0.1, 0.65, 0], 0.03, mat(0xdc2626, 0.1, 0.5)), wireSeg([0.5, 0.5, 0], [0.1, 0.65, 0], 0.03, mat(0xdc2626, 0.1, 0.5)));
  return g;
}

function capacitor() {
  const g = new THREE.Group();
  const disc = cyl(0.35, 0.35, 0.14, mat(0xe9b949, 0.1, 0.5), 24);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 0.75;
  g.add(disc);
  const label = textPlane('104', 0.4, 0.2, { color: '#5b3d00', font: 'bold 120px sans-serif' });
  label.rotation.set(0, 0, 0);
  label.position.set(0, 0.75, 0.075);
  g.add(label);
  g.userData.label = label;
  radialLegs(g, 0.5, 0.45);
  g.add(wireSeg([-0.5, 0.45, 0], [-0.15, 0.6, 0]), wireSeg([0.5, 0.45, 0], [0.15, 0.6, 0]));
  return g;
}

function electrolytic() {
  const g = new THREE.Group();
  const can = new THREE.Group();
  can.position.y = 0.25;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4, metalness: 0.3 });
  const body = cyl(0.42, 0.42, 1.2, bodyMat, 28);
  body.position.y = 0.6;
  can.add(body);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 1.19, 28, 1, true, Math.PI * 0.25, Math.PI * 0.5), mat(0xe5e7eb, 0.2, 0.5, { side: THREE.DoubleSide }));
  stripe.position.y = 0.6;
  stripe.rotation.y = Math.PI; // − şeridi +x (katot) tarafında
  can.add(stripe);
  const top = cyl(0.4, 0.4, 0.02, metal(), 28);
  top.position.y = 1.21;
  can.add(top);
  g.add(can);
  radialLegs(g, 0.5, 0.3);
  g.add(wireSeg([-0.5, 0.3, 0], [-0.2, 0.3, 0]), wireSeg([0.5, 0.3, 0], [0.2, 0.3, 0]));
  const smoke = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.18 + i * 0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0x555555, transparent: true, opacity: 0.35, depthWrite: false }));
    p.userData.phase = i / 6;
    smoke.add(p);
  }
  smoke.visible = false;
  smoke.position.y = 1.6;
  g.add(smoke);
  Object.assign(g.userData, { can, bodyMat, smoke });
  return g;
}

function inductor() {
  const { g } = axial(1, 1.1, 0.28, mat(0x2f3b2f, 0.2, 0.6), 0.36);
  for (let i = 0; i < 7; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 8, 20), copper());
    ring.rotation.y = Math.PI / 2;
    ring.position.set(-0.33 + i * 0.11, 0.36, 0);
    g.add(ring);
  }
  return g;
}

function fuse() {
  const g = new THREE.Group();
  const glass = hcyl(0.2, 1.1, new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }));
  glass.position.y = 0.4;
  g.add(glass);
  for (const x of [-0.6, 0.6]) {
    const capm = hcyl(0.22, 0.22, metal());
    capm.position.set(x, 0.4, 0);
    g.add(capm);
  }
  const wire = hcyl(0.02, 1.0, mat(0xb0b0b0, 0.9, 0.3));
  wire.position.y = 0.4;
  g.add(wire);
  const broken = new THREE.Group();
  const w1 = hcyl(0.02, 0.4, mat(0x444444, 0.5, 0.5));
  w1.position.set(-0.3, 0.4, 0);
  const w2 = hcyl(0.02, 0.4, mat(0x444444, 0.5, 0.5));
  w2.position.set(0.3, 0.37, 0);
  broken.add(w1, w2);
  broken.visible = false;
  g.add(broken);
  leg(g, [-0.7, 0.4, 0], -1, 0);
  leg(g, [0.7, 0.4, 0], 1, 0);
  Object.assign(g.userData, { wire, broken, glassMat: glass.material });
  return g;
}

// ---------------------------------------------------------------- girişler

function switchModel(c) {
  const g = new THREE.Group();
  g.add(box(1.8, 0.14, 0.7, mat(0x7c2d12, 0.1, 0.7), 0, 0.07, 0));
  const pg = new THREE.BoxGeometry(0.16, 0.35, 0.3);
  const p0 = new THREE.Mesh(pg, copper());
  p0.position.set(-0.55, 0.3, 0);
  const p1 = new THREE.Mesh(pg, copper());
  p1.position.set(0.55, 0.3, 0);
  g.add(p0, p1);
  const hinge = new THREE.Group();
  hinge.position.set(-0.55, 0.45, 0);
  const lever = box(1.25, 0.05, 0.16, copper(), 0.62, 0, 0);
  hinge.add(lever);
  const knob = cyl(0.09, 0.09, 0.3, blackPlastic(), 12);
  knob.position.set(1.15, 0.15, 0);
  hinge.add(knob);
  g.add(hinge);
  g.add(wireSeg([-1, 0.15, 0], [-0.55, 0.15, 0]), wireSeg([0.55, 0.15, 0], [1, 0.15, 0]));
  g.add(wireSeg([-1, 0.15, 0], [-1, 0, 0]), wireSeg([1, 0.15, 0], [1, 0, 0]));
  g.userData.hinge = hinge;
  g.userData.angle = c.props.closed ? 0 : 0.9;
  hinge.rotation.z = g.userData.angle;
  return g;
}

function button() {
  const g = new THREE.Group();
  g.add(box(1.2, 0.35, 1.2, blackPlastic(), 0, 0.3, 0));
  const capG = new THREE.Group();
  capG.position.y = 0.55;
  const cap = cyl(0.33, 0.33, 0.3, mat(0xef4444, 0.1, 0.4), 24);
  cap.position.y = 0.15;
  capG.add(cap);
  g.add(capG);
  for (const x of [-1, 1]) {
    g.add(wireSeg([x * 0.55, 0.2, 0], [x, 0.2, 0]), wireSeg([x, 0.2, 0], [x, 0, 0]));
  }
  g.userData.capG = capG;
  return g;
}

function relay() {
  const g = new THREE.Group();
  // Songle tipi röle: mavi plastik küp, siyah taban, üstte baskı
  const shell = new THREE.MeshPhysicalMaterial({ color: 0x1f56c9, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  g.add(box(2.4, 1.1, 2.6, shell, 0, 0.8, 0));
  g.add(box(2.42, 0.18, 2.62, mat(0x141518, 0.05, 0.6), 0, 0.2, 0));
  const lbl = textPlane('SONGLE', 1.8, 0.38, { color: '#eef2f8', font: 'bold 84px sans-serif', px: 512 });
  lbl.position.set(0, 1.36, -0.75);
  g.add(lbl);
  const l2 = textPlane('SRD-05VDC-SL-C', 2.0, 0.28, { color: '#dbe3ef', font: 'bold 60px sans-serif', px: 768 });
  l2.position.set(0, 1.36, -0.25);
  g.add(l2);
  const l3 = textPlane('10A 250VAC  10A 30VDC', 2.0, 0.24, { color: '#c9d3e2', font: '600 52px sans-serif', px: 768 });
  l3.position.set(0, 1.36, 0.15);
  g.add(l3);
  const ind = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff2222, emissiveIntensity: 0 }));
  ind.position.set(0.8, 1.38, 0.8);
  g.add(ind);
  g.userData.ind = ind;
  return g;
}

// ---------------------------------------------------------------- çıkışlar

function lamp() {
  const g = new THREE.Group();
  g.add(box(1.2, 0.3, 0.8, mat(0x2b2d42, 0.1, 0.7), 0, 0.15, 0));
  const base = cyl(0.28, 0.3, 0.45, metal());
  base.position.y = 0.52;
  g.add(base);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xfff6d5, transparent: true, opacity: 0.35, roughness: 0.05, emissive: 0xffd27a, emissiveIntensity: 0, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), glassMat);
  glass.position.y = 1.2;
  g.add(glass);
  const filMat = new THREE.MeshStandardMaterial({ color: 0x553311, emissive: 0xffaa33, emissiveIntensity: 0, toneMapped: false });
  const fil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24, Math.PI), filMat);
  fil.position.y = 1.15;
  g.add(fil);
  g.add(wireSeg([-1, 0.15, 0], [-0.6, 0.15, 0]), wireSeg([0.6, 0.15, 0], [1, 0.15, 0]));
  addGlow(g, { y: 1.17, radius: 0.55, color: 0xffd27a, haloScale: 0.7 });
  Object.assign(g.userData, { glassMat, filMat, fil, lamp: true, glow: { y: 1.25, color: 0xffc870 } });
  return g;
}

function motor() {
  const g = new THREE.Group();
  const body = cyl(0.5, 0.5, 0.9, mat(0x9aa4b1, 0.7, 0.35), 28);
  body.position.y = 0.6;
  g.add(body);
  const top = cyl(0.52, 0.52, 0.18, mat(0x2563eb, 0.4, 0.4), 28);
  top.position.y = 1.0;
  g.add(top);
  const shaft = cyl(0.05, 0.05, 0.5, metal(), 10);
  shaft.position.y = 1.3;
  g.add(shaft);
  const rotor = new THREE.Group();
  rotor.position.y = 1.52;
  const bladeMat = mat(0xef4444, 0.1, 0.5, { side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const blade = box(0.9, 0.03, 0.22, bladeMat, 0.45, 0, 0);
    blade.rotation.x = 0.35;
    const holder = new THREE.Group();
    holder.rotation.y = (i * Math.PI * 2) / 3;
    holder.add(blade);
    rotor.add(holder);
  }
  rotor.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), metal()));
  g.add(rotor);
  g.add(wireSeg([-1, 0.2, 0], [-0.5, 0.2, 0]), wireSeg([0.5, 0.2, 0], [1, 0.2, 0]));
  g.add(wireSeg([-1, 0.2, 0], [-1, 0, 0]), wireSeg([1, 0.2, 0], [1, 0, 0]));
  g.userData.rotor = rotor;
  return g;
}

function buzzer() {
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.3;
  const c = cyl(0.55, 0.55, 0.6, blackPlastic(), 28);
  c.position.y = 0.3;
  body.add(c);
  const hole = cyl(0.1, 0.1, 0.02, mat(0x000000, 0, 1), 12);
  hole.position.y = 0.61;
  body.add(hole);
  const plus = textPlane('+', 0.25, 0.25, { font: 'bold 200px sans-serif' });
  plus.position.set(-0.3, 0.62, 0);
  body.add(plus);
  g.add(body);
  radialLegs(g, 0.5, 0.3);
  g.userData.body = body;
  // ses dalgaları: öterken delikten yayılan halkalar
  const waves = new THREE.Group();
  waves.position.y = 0.93;
  waves.visible = false;
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 40), new THREE.MeshBasicMaterial({ color: 0x8b8cf8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.raycast = () => {};
    waves.add(m);
  }
  g.add(waves);
  g.userData.waves = waves;
  return g;
}

function meter(kind) {
  return () => {
    const g = new THREE.Group();
    g.add(box(1.8, 0.7, 1.4, mat(kind === 'A' ? 0xb45309 : 0x0f766e, 0.2, 0.5), 0, 0.35, -0.3));
    const disp = screen(1.4, 0.6);
    disp.position.set(0, 0.71, -0.4);
    g.add(disp);
    const sym = textPlane(kind, 0.35, 0.35, { color: '#ffffff', font: 'bold 180px sans-serif' });
    sym.position.set(0, 0.71, 0.2);
    g.add(sym);
    const red = cyl(0.12, 0.12, 0.25, mat(0xdc2626, 0.2, 0.4));
    red.position.set(-0.6, 0.85, 0.2);
    const blk = cyl(0.12, 0.12, 0.25, mat(0x111111, 0.2, 0.4));
    blk.position.set(0.6, 0.85, 0.2);
    g.add(red, blk);
    g.add(wireSeg([-0.6, 0.97, 0.2], [-1, 0.5, 0], 0.03, mat(0xdc2626, 0.1, 0.5)), wireSeg([-1, 0.5, 0], [-1, 0, 0], 0.03, mat(0xdc2626, 0.1, 0.5)));
    g.add(wireSeg([0.6, 0.97, 0.2], [1, 0.5, 0], 0.03, mat(0x111111, 0.1, 0.5)), wireSeg([1, 0.5, 0], [1, 0, 0], 0.03, mat(0x111111, 0.1, 0.5)));
    g.userData.disp = disp;
    g.userData.unit = kind === 'A' ? 'A' : 'V';
    return g;
  };
}

// ---------------------------------------------------------------- yarı iletkenler

function diodeModel(bodyColor, bandColor, glass = false) {
  return () => {
    const bodyMat = glass
      ? new THREE.MeshStandardMaterial({ color: bodyColor, transparent: true, opacity: 0.75, roughness: 0.1 })
      : mat(bodyColor, 0.1, 0.5);
    const { g, body } = axial(1, 0.85, 0.17, bodyMat, 0.3);
    const band = hcyl(0.175, 0.1, mat(bandColor, 0.3, 0.4));
    band.position.x = 0.27; // katot (terminal 1, +x)
    body.add(band);
    return g;
  };
}

function led(c) {
  const g = new THREE.Group();
  const color = (LED_COLORS[c.props.color] || LED_COLORS.red).hex;
  const domeMat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.6, roughness: 0.15, emissive: color, emissiveIntensity: 0 });
  const dome = new THREE.Group();
  dome.position.y = 0.95;
  const cylm = cyl(0.25, 0.25, 0.4, domeMat, 24);
  dome.add(cylm);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  cap.position.y = 0.2;
  dome.add(cap);
  const rim = cyl(0.29, 0.29, 0.06, domeMat, 24);
  rim.position.y = -0.2;
  dome.add(rim);
  g.add(dome);
  // Anot (uzun, bükülü) ve katot bacakları
  g.add(wireSeg([-0.1, 0.75, 0], [-0.5, 0.5, 0]), wireSeg([-0.5, 0.5, 0], [-0.5, 0, 0]));
  g.add(wireSeg([0.1, 0.75, 0], [0.5, 0.45, 0]), wireSeg([0.5, 0.45, 0], [0.5, 0, 0]));
  addGlow(g, { y: 1.05, radius: 0.25, color });
  Object.assign(g.userData, { domeMat, color, glow: { y: 1.05, color } });
  return g;
}

function rgbled() {
  const g = new THREE.Group();
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55, roughness: 0.2, emissive: 0x000000, emissiveIntensity: 1 });
  const dome = cyl(0.3, 0.3, 0.45, domeMat, 24);
  dome.position.y = 1.0;
  g.add(dome);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  cap.position.y = 1.22;
  g.add(cap);
  for (const x of [-1.5, -0.5, 0.5, 1.5]) g.add(wireSeg([x * 0.12, 0.78, 0], [x, 0.45, 0]), wireSeg([x, 0.45, 0], [x, 0, 0]));
  addGlow(g, { y: 1.15, radius: 0.3, color: 0xffffff });
  Object.assign(g.userData, { domeMat, glow: { y: 1.1, color: 0xffffff } });
  return g;
}

const SEG_SHAPES = {
  a: [0, -0.62, 0.5, 0.09],
  b: [0.3, -0.31, 0.09, 0.5],
  c: [0.3, 0.31, 0.09, 0.5],
  d: [0, 0.62, 0.5, 0.09],
  e: [-0.3, 0.31, 0.09, 0.5],
  f: [-0.3, -0.31, 0.09, 0.5],
  g: [0, 0, 0.5, 0.09],
  dp: [0.48, 0.66, 0.1, 0.1],
};

function sevenseg(c) {
  const g = new THREE.Group();
  g.add(box(1.6, 0.8, 2.6, mat(0x111111, 0.1, 0.6), 0, 0.5, 0));
  const color = (LED_COLORS[c.props.color] || LED_COLORS.red).hex;
  const segs = {};
  for (const [k, [x, z, w, d]] of Object.entries(SEG_SHAPES)) {
    const m = new THREE.MeshStandardMaterial({ color: 0x2a1a1a, emissive: color, emissiveIntensity: 0, toneMapped: false });
    const s = box(w, 0.03, d, m, x * 1.3 - 0.05, 0.915, z * 1.3);
    if (k === 'b' || k === 'c' || k === 'e' || k === 'f') s.rotation.y = 0.08;
    g.add(s);
    segs[k] = m;
  }
  for (let i = 0; i < 5; i++) {
    const x = -1 + i * 0.5;
    g.add(wireSeg([x, 0.2, -1.2], [x, 0, -1.5]), wireSeg([x, 0.2, 1.2], [x, 0, 1.5]));
  }
  Object.assign(g.userData, { segs, glow: { y: 1.2, color } });
  return g;
}

export function to92(label) {
  return () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.65, 24, 1, false, 0, Math.PI), mat(0x111111, 0.1, 0.5));
    body.position.set(0, 0.75, 0);
    body.rotation.y = Math.PI / 2;
    g.add(body);
    g.add(box(0.64, 0.65, 0.02, mat(0x1a1a1a, 0.1, 0.5), 0, 0.75, 0));
    const t = textPlane(label, 0.55, 0.22, { color: '#d1d5db', font: 'bold 90px sans-serif' });
    t.rotation.set(0, 0, 0);
    t.position.set(0, 0.8, 0.015);
    g.add(t);
    for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x * 0.4, 0.43, 0], [x, 0.2, 0], 0.03), wireSeg([x, 0.2, 0], [x, 0, 0], 0.03));
    return g;
  };
}

function to220() {
  const g = new THREE.Group();
  g.add(box(0.9, 1.0, 0.3, mat(0x111111, 0.1, 0.5), 0, 0.85, 0));
  const tab = box(0.9, 0.7, 0.08, metal(), 0, 1.65, -0.12);
  g.add(tab);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16).rotateX(Math.PI / 2), mat(0x0b0e13, 0, 1));
  hole.position.set(0, 1.7, -0.12);
  g.add(hole);
  for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x * 0.6, 0.35, 0], [x, 0.15, 0], 0.045), wireSeg([x, 0.15, 0], [x, 0, 0], 0.045));
  return g;
}

// ---------------------------------------------------------------- güncellemeler

function drawMeter(disp, text, color = '#22c55e') {
  disp.userData.draw((ctx, w, h) => {
    ctx.fillStyle = '#0b1410';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color;
    ctx.font = `bold ${Math.round(h * 0.6)}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  });
}

function fmtMeter(v, unit) {
  const a = Math.abs(v);
  if (a < 1e-9) return `0.00 ${unit}`;
  if (a < 1e-3) return `${(v * 1e6).toFixed(0)} µ${unit}`;
  if (a < 1) return `${(v * 1e3).toFixed(a < 0.1 ? 1 : 0)} m${unit}`;
  return `${v.toFixed(a < 10 ? 2 : 1)} ${unit}`;
}

export const MODELS = {
  battery: { build: battery },
  dcsupply: {
    build: dcsupply,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.t = (ud.t || 0) + dt;
      if (ud.t < 0.2 && ud.last === c.props.voltage) return;
      ud.t = 0;
      ud.last = c.props.voltage;
      drawMeter(ud.disp, `${c.props.voltage.toFixed(1)} V`, '#f87171');
    },
  },
  ground: { build: ground },
  junction: { build: junction },
  resistor: {
    build: resistor,
    update(obj, c, r) {
      const ud = obj.userData;
      if (ud.bandValue !== c.props.resistance) setBands(obj, c.props.resistance);
      const heat = r ? Math.max(0, Math.min(1, r.P / c.props.ratedPower - 0.5)) : 0;
      ud.bodyMat.emissive.setRGB(heat * 0.9, heat * 0.15, 0);
    },
  },
  potentiometer: {
    build: potentiometer,
    update(obj, c) {
      obj.userData.knob.rotation.y = -((c.props.position / 100) * 1.5 - 0.75) * Math.PI;
    },
  },
  ldr: { build: ldr },
  ntc: { build: ntc },
  capacitor: { build: capacitor },
  electrolytic: {
    build: electrolytic,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      if (c.props.blown) {
        ud.can.scale.set(1.08, 0.92, 1.08);
        ud.can.rotation.z = 0.25;
        ud.bodyMat.color.set(0x3f3f46);
        ud.smoke.visible = true;
        ud.t = (ud.t || 0) + dt;
        ud.smoke.children.forEach((p) => {
          const ph = (ud.t * 0.5 + p.userData.phase) % 1;
          p.position.set(Math.sin(ph * 9) * 0.2, ph * 2.2, Math.cos(ph * 7) * 0.2);
          p.material.opacity = 0.4 * (1 - ph);
          p.scale.setScalar(0.6 + ph * 1.6);
        });
      } else {
        ud.can.scale.set(1, 1, 1);
        ud.can.rotation.z = 0;
        ud.bodyMat.color.set(0x1e3a8a);
        ud.smoke.visible = false;
      }
    },
  },
  inductor: { build: inductor },
  fuse: {
    build: fuse,
    update(obj, c) {
      obj.userData.wire.visible = !c.props.blown;
      obj.userData.broken.visible = !!c.props.blown;
      obj.userData.glassMat.color.set(c.props.blown ? 0x9ca3af : 0xe0f2fe);
    },
  },
  switch: {
    build: switchModel,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const target = c.props.closed ? 0 : 0.9;
      ud.angle += (target - ud.angle) * Math.min(1, dt * 12);
      ud.hinge.rotation.z = ud.angle;
    },
  },
  button: {
    build: button,
    update(obj, c, r, dt) {
      const cap = obj.userData.capG;
      const target = c.props.pressed ? 0.42 : 0.55;
      cap.position.y += (target - cap.position.y) * Math.min(1, dt * 25);
    },
  },
  relay: {
    build: relay,
    update(obj, c, r) {
      obj.userData.ind.material.emissiveIntensity = r?.on ? 2.5 : 0;
    },
  },
  lamp: {
    build: lamp,
    update(obj, c, r) {
      const ud = obj.userData;
      if (c.props.burned) {
        ud.glassMat.color.set(0x555555);
        ud.glassMat.opacity = 0.55;
        ud.glassMat.emissiveIntensity = 0;
        ud.filMat.emissiveIntensity = 0;
        ud.fil.visible = false;
        ud.glowFx?.set(0);
        ud.glowLevel = 0;
        return;
      }
      ud.fil.visible = true;
      // akkor: düşük güçte kızıl-turuncu sönük kızarma, tam güçte sıcak beyaz
      const b = r ? Math.min(2, r.P / c.props.ratedPower) : 0;
      const level = lampLevel(b);
      if (level > 0) {
        const col = filamentColor(b);
        ud.filMat.color.set(0x3a2410);
        ud.filMat.emissive.setHex(col);
        ud.filMat.emissiveIntensity = 1.5 + 3 * level;
        ud.glassMat.color.set(0xfff6d5);
        ud.glassMat.emissive.setHex(col);
        ud.glassMat.emissiveIntensity = 0.4 + 1.0 * level;
        ud.glassMat.opacity = 0.45;
        ud.glow.color = col;
        ud.glowFx?.set(level, col);
      } else {
        ud.glassMat.color.set(0xd8dbe0);
        ud.glassMat.emissiveIntensity = 0;
        ud.glassMat.opacity = 0.3;
        ud.filMat.color.set(0x4a4a4f);
        ud.filMat.emissiveIntensity = 0;
        ud.glowFx?.set(0);
      }
      ud.glowLevel = level;
    },
  },
  motor: {
    build: motor,
    update(obj, c, r, dt, env) {
      const I = r ? r.I : 0;
      const ratio = env.maxCurrent > 0 ? Math.min(1, Math.abs(I) / env.maxCurrent) : 0;
      const speed = Math.sign(I) * (Math.abs(I) > 1e-6 ? 2 + 28 * ratio * Math.min(1, r.P / c.props.ratedPower + 0.3) : 0);
      obj.userData.rotor.rotation.y += speed * dt;
    },
  },
  buzzer: {
    build: buzzer,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.t = (ud.t || 0) + dt;
      ud.body.position.x = r?.sounding ? Math.sin(ud.t * 90) * 0.02 : 0;
      if (ud.waves) {
        ud.waves.visible = !!r?.sounding;
        if (r?.sounding)
          ud.waves.children.forEach((m, i) => {
            const k = (ud.t * 1.6 + i / 3) % 1; // 0 → 1 yayılır
            m.scale.setScalar(1 + k * 1.8);
            m.position.y = k * 0.25;
            m.material.opacity = 0.75 * (1 - k);
          });
      }
    },
  },
  ammeter: {
    build: meter('A'),
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.t = (ud.t || 0) + dt;
      if (ud.t < 0.15 && ud.drawn) return;
      ud.t = 0;
      ud.drawn = true;
      drawMeter(ud.disp, fmtMeter(r ? r.I : 0, 'A'), '#fbbf24');
    },
  },
  voltmeter: {
    build: meter('V'),
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.t = (ud.t || 0) + dt;
      if (ud.t < 0.15 && ud.drawn) return;
      ud.t = 0;
      ud.drawn = true;
      drawMeter(ud.disp, fmtMeter(r ? r.V : 0, 'V'));
    },
  },
  diode: { build: diodeModel(0x111111, 0xd1d5db) },
  schottky: { build: diodeModel(0x1f2937, 0xf5f5f5) },
  zener: { build: diodeModel(0xf97316, 0x111111, true) },
  led: {
    build: led,
    update(obj, c, r) {
      const ud = obj.userData;
      const col = (LED_COLORS[c.props.color] || LED_COLORS.red).hex;
      if (col !== ud.color) {
        ud.color = col;
        ud.domeMat.color.setHex(col);
        ud.domeMat.emissive.setHex(col);
        ud.glow.color = col;
      }
      // algısal parlaklık: birkaç mA'de bile açıkça yanar; sönükken koyu, mat kubbe
      const level = c.props.burned ? 0 : perceived(r?.brightness || 0);
      if (c.props.burned) {
        ud.domeMat.color.setHex(0x3f3f46);
        ud.domeMat.emissiveIntensity = 0;
        ud.domeMat.opacity = 0.85;
      } else if (level > 0) {
        ud.domeMat.color.setHex(col);
        ud.domeMat.emissiveIntensity = 1 + 1.3 * level;
        ud.domeMat.opacity = ud.clear ? 0.6 : 0.92;
      } else {
        // sönük: rengi soluk/grimsi ve karanlık — yanık olanla karışmasın
        ud.domeMat.color.setHex(col).lerp(DIM_GRAY, 0.5).multiplyScalar(0.5);
        ud.domeMat.emissiveIntensity = 0;
        ud.domeMat.opacity = ud.clear ? 0.45 : 0.85;
      }
      ud.glowFx?.set(level, col);
      ud.glowLevel = level;
    },
  },
  rgbled: {
    build: rgbled,
    update(obj, c, r) {
      const ud = obj.userData;
      const [R, G, B] = r?.rgb || [0, 0, 0];
      const m = Math.max(R, G, B);
      const level = perceived(m);
      // renk karışımı: en güçlü kanala göre normalize (karışık renk doygun kalsın)
      const k = m > 0 ? 1 / Math.max(1, m) : 0;
      const mix = new THREE.Color(Math.min(1, R * k), Math.min(1, G * k), Math.min(1, B * k));
      if (m > 0 && Math.max(mix.r, mix.g, mix.b) > 0) mix.multiplyScalar(1 / Math.max(mix.r, mix.g, mix.b));
      ud.domeMat.emissive.copy(mix);
      ud.domeMat.emissiveIntensity = level > 0 ? 1 + 1.3 * level : 0;
      ud.domeMat.color.setHex(level > 0 ? 0xffffff : 0xb8bcc4);
      ud.glow.color = mix.getHex();
      ud.glowFx?.set(level, mix.getHex());
      ud.glowLevel = level;
    },
  },
  sevenseg: {
    build: sevenseg,
    update(obj, c, r) {
      const ud = obj.userData;
      let tot = 0;
      for (const [k, m] of Object.entries(ud.segs)) {
        const v = r?.segs?.[k] || 0;
        m.emissiveIntensity = v > 0.003 ? 1.2 + 2.3 * Math.min(1, Math.sqrt(v)) : 0;
        tot += v;
      }
      ud.glowLevel = Math.min(1, tot / 6);
    },
  },
  npn: { build: to92('BC547') },
  pnp: { build: to92('BC557') },
  nmos: { build: to220 },
};

export { WIRE_Y };
