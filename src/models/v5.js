// v5 malzemelerinin 3B modelleri.
import * as THREE from 'three';
import { mat, metal, blackPlastic, box, cyl, hcyl, wireSeg, textPlane, leg } from './common.js';
import { dipModel } from './extra.js';
import { to92 } from './parts.js';
import { LED_COLORS } from '../parts/semi.js';
import { localTerminals } from '../parts/index.js';

function legs3(g, y = 0.3) {
  for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x, y, 0], [x, 0, 0], 0.03));
}

function to220(label) {
  return () => {
    const g = new THREE.Group();
    g.add(box(0.9, 1.0, 0.3, mat(0x111111, 0.1, 0.5), 0, 0.85, 0));
    g.add(box(0.9, 0.7, 0.08, metal(), 0, 1.65, -0.12));
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16).rotateX(Math.PI / 2), mat(0x0b0e13, 0, 1));
    hole.position.set(0, 1.7, -0.12);
    g.add(hole);
    const t = textPlane(label, 0.8, 0.26, { color: '#d1d5db', font: 'bold 64px sans-serif' });
    t.rotation.set(0, 0, 0);
    t.position.set(0, 0.95, 0.16);
    g.add(t);
    for (const x of [-0.5, 0, 0.5]) g.add(wireSeg([x * 0.6, 0.35, 0], [x, 0.15, 0], 0.045), wireSeg([x, 0.15, 0], [x, 0, 0], 0.045));
    return g;
  };
}

function spdt() {
  const g = new THREE.Group();
  g.add(box(1.6, 0.45, 0.6, mat(0x1f2937, 0.2, 0.5), 0, 0.42, 0));
  g.add(box(1.4, 0.04, 0.3, mat(0x0b0e13, 0, 1), 0, 0.66, 0));
  const knob = box(0.3, 0.35, 0.22, mat(0xf8fafc, 0.1, 0.4), 0, 0.8, 0);
  g.add(knob);
  for (const [x, s] of [[-0.45, 'A'], [0.45, 'B']]) {
    const t = textPlane(s, 0.25, 0.25, { color: '#e5e7eb', font: 'bold 180px sans-serif' });
    t.position.set(x, 0.65, 0.22);
    g.add(t);
  }
  legs3(g, 0.25);
  Object.assign(g.userData, { knob, kx: -0.25 });
  return g;
}

function dipswitch(c) {
  const g = dipModel('')(c);
  g.children[0].material = mat(0xb91c1c, 0.1, 0.5);
  const knobs = [];
  for (let k = 0; k < 4; k++) {
    const x = localTerminals(c)[k].x;
    g.add(box(0.28, 0.04, 1.3, mat(0x0b0e13, 0, 1), x, 0.79, 0));
    const kn = box(0.22, 0.14, 0.5, mat(0xf8fafc, 0.1, 0.4), x, 0.85, 0.3);
    g.add(kn);
    knobs.push(kn);
    const t = textPlane(String(k + 1), 0.25, 0.25, { color: '#fef2f2', font: 'bold 160px sans-serif' });
    t.position.set(x, 0.79, 0.95);
    g.add(t);
  }
  const on = textPlane('ON ↑', 0.9, 0.25, { color: '#fef2f2', font: 'bold 90px sans-serif' });
  on.position.set(localTerminals(c)[1].x + 0.25, 0.79, -0.95);
  g.add(on);
  g.userData.knobs = knobs;
  return g;
}

function reed() {
  const g = new THREE.Group();
  const glass = hcyl(0.16, 1.3, new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35, roughness: 0.05 }));
  glass.position.y = 0.35;
  g.add(glass);
  g.add(box(0.62, 0.03, 0.06, mat(0x9ca3af, 0.9, 0.3), -0.3, 0.35, 0));
  const blade = box(0.62, 0.03, 0.06, mat(0x9ca3af, 0.9, 0.3), 0.3, 0.38, 0);
  g.add(blade);
  leg(g, [-0.65, 0.35, 0], -1, 0);
  leg(g, [0.65, 0.35, 0], 1, 0);
  const magnet = new THREE.Group();
  magnet.add(box(0.6, 0.3, 0.3, mat(0xdc2626, 0.2, 0.5), -0.3, 0, 0), box(0.6, 0.3, 0.3, mat(0x2563eb, 0.2, 0.5), 0.3, 0, 0));
  magnet.position.set(0, 0.4, -0.9);
  g.add(magnet);
  Object.assign(g.userData, { magnet, blade });
  return g;
}

function tilt() {
  const g = new THREE.Group();
  const can = new THREE.Group();
  const body = cyl(0.25, 0.25, 0.7, mat(0x9ca3af, 0.8, 0.3), 20);
  body.position.y = 0.35;
  can.add(body);
  can.position.y = 0.3;
  g.add(can);
  g.add(wireSeg([-0.1, 0.3, 0], [-0.5, 0.15, 0], 0.03), wireSeg([-0.5, 0.15, 0], [-0.5, 0, 0], 0.03));
  g.add(wireSeg([0.1, 0.3, 0], [0.5, 0.15, 0], 0.03), wireSeg([0.5, 0.15, 0], [0.5, 0, 0], 0.03));
  g.userData.can = can;
  return g;
}

function speaker() {
  const g = new THREE.Group();
  g.add(cyl(0.95, 0.75, 0.25, mat(0x111827, 0.4, 0.5), 32).translateY(0.15));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.35, 32, 1, true), mat(0x27272a, 0.1, 0.8, { side: THREE.DoubleSide }));
  cone.rotation.x = Math.PI;
  cone.position.y = 0.45;
  g.add(cone);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x3f3f46, 0.2, 0.5));
  cap.position.y = 0.3;
  g.add(cap);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 40), mat(0x52525b, 0.6, 0.4));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.62;
  g.add(rim);
  for (const x of [-1, 1]) g.add(wireSeg([x * 0.7, 0.2, 0], [x, 0.1, 0], 0.03), wireSeg([x, 0.1, 0], [x, 0, 0], 0.03));
  Object.assign(g.userData, { cone, cap, ph: 0 });
  return g;
}

function bargraph(c) {
  const g = new THREE.Group();
  const terms = localTerminals(c);
  const xs = terms.map((t) => t.x);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const cx = (x0 + x1) / 2;
  g.add(box(x1 - x0 + 0.5, 0.7, 2.4, mat(0x18181b, 0.1, 0.6), cx, 0.65, 0));
  const col = (LED_COLORS[c.props.color] || LED_COLORS.green).hex;
  const segs = [];
  for (let i = 0; i < 10; i++) {
    const m = new THREE.MeshStandardMaterial({ color: 0x1f2937, emissive: col, emissiveIntensity: 0 });
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 1.4), m);
    s.position.set(terms[i].x, 1.01, 0);
    g.add(s);
    segs.push(m);
  }
  for (const t of terms) g.add(box(0.08, 0.32, 0.04, mat(0xc9ccd1, 0.9, 0.3), t.x, 0.16, t.z));
  for (const t of terms) g.add(box(0.12, 0.04, Math.abs(t.z) - 1.2 + 0.05, mat(0xc9ccd1, 0.9, 0.3), t.x, 0.32, (t.z + Math.sign(t.z) * 1.2) / 2));
  Object.assign(g.userData, { segs, color: col, glow: { y: 1.3, x: cx, color: col } });
  return g;
}

function domeLed(colorHex, opacity = 0.55) {
  const g = new THREE.Group();
  const domeMat = new THREE.MeshStandardMaterial({ color: colorHex, transparent: true, opacity, roughness: 0.15, emissive: 0x7c3aed, emissiveIntensity: 0 });
  const body = cyl(0.25, 0.25, 0.4, domeMat, 24);
  body.position.y = 0.95;
  g.add(body);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  cap.position.y = 1.15;
  g.add(cap);
  const rim = cyl(0.29, 0.29, 0.06, domeMat, 24);
  rim.position.y = 0.75;
  g.add(rim);
  g.add(wireSeg([-0.1, 0.75, 0], [-0.5, 0.5, 0]), wireSeg([-0.5, 0.5, 0], [-0.5, 0, 0]));
  g.add(wireSeg([0.1, 0.75, 0], [0.5, 0.45, 0]), wireSeg([0.5, 0.45, 0], [0.5, 0, 0]));
  g.userData.domeMat = domeMat;
  return g;
}

function supercap() {
  const g = new THREE.Group();
  const can = cyl(0.55, 0.55, 1.3, mat(0xb45309, 0.4, 0.35), 28);
  can.position.y = 0.95;
  g.add(can);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.555, 0.555, 1.3, 28, 1, true, 0, 0.7), mat(0x111111, 0.1, 0.5));
  stripe.position.y = 0.95;
  g.add(stripe);
  const top = cyl(0.52, 0.52, 0.02, metal(), 28);
  top.position.y = 1.61;
  g.add(top);
  const t = textPlane('1F 5.5V', 1.0, 0.3, { color: '#111', font: 'bold 70px sans-serif' });
  t.rotation.set(-Math.PI / 2, 0, 0);
  t.position.set(0, 1.63, 0);
  g.add(t);
  g.add(wireSeg([-0.25, 0.3, 0], [-0.5, 0.15, 0]), wireSeg([-0.5, 0.15, 0], [-0.5, 0, 0]));
  g.add(wireSeg([0.25, 0.3, 0], [0.5, 0.15, 0]), wireSeg([0.5, 0.15, 0], [0.5, 0, 0]));
  g.userData.label = t;
  return g;
}

export const MODELS = {
  spdt: {
    build: spdt,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const target = c.props.toB ? 0.25 : -0.25;
      ud.kx += (target - ud.kx) * Math.min(1, dt * 14);
      ud.knob.position.x = ud.kx;
    },
  },
  dipswitch: {
    build: dipswitch,
    update(obj, c) {
      obj.userData.knobs.forEach((k, i) => {
        k.position.z = c.props[`s${i + 1}`] ? -0.3 : 0.3;
      });
    },
  },
  reed: {
    build: reed,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const tz = c.props.magnet ? -0.45 : -1.6;
      ud.magnet.position.z += (tz - ud.magnet.position.z) * Math.min(1, dt * 8);
      ud.blade.position.y = c.props.magnet ? 0.35 : 0.38;
    },
  },
  tilt: {
    build: tilt,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const t = c.props.tilted ? 1.0 : 0;
      ud.can.rotation.z += (t - ud.can.rotation.z) * Math.min(1, dt * 8);
    },
  },
  speaker: {
    build: speaker,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.ph += dt * 60;
      const a = r?.sounding ? Math.min(1, Math.abs(r.V) / 3) * 0.04 : 0;
      ud.cone.position.y = 0.45 + Math.sin(ud.ph) * a;
      ud.cap.position.y = 0.3 + Math.sin(ud.ph) * a;
    },
  },
  bargraph: {
    build: bargraph,
    update(obj, c, r) {
      const ud = obj.userData;
      const col = (LED_COLORS[c.props.color] || LED_COLORS.green).hex;
      let tot = 0;
      ud.segs.forEach((m, i) => {
        const b = c.props.burned ? 0 : r?.seg?.[i] || 0;
        m.emissive.setHex(col);
        m.emissiveIntensity = b * 2.4;
        m.color.setHex(b > 0.05 ? col : 0x1f2937);
        tot += b;
      });
      ud.glow.color = col;
      ud.glowLevel = Math.min(1.2, tot / 4);
    },
  },
  irled: {
    build: () => domeLed(0x1e1b4b, 0.8),
    update(obj, c, r) {
      // insan gözü görmez; kamerada görüldüğü gibi soluk mor parıltı
      obj.userData.domeMat.emissiveIntensity = c.props.burned ? 0 : (r?.brightness || 0) * 0.35;
    },
  },
  phototr: { build: () => domeLed(0xf1f5f9, 0.5) },
  lm35: { build: to92('LM35') },
  pmos: { build: to220('IRF9540') },
  tip120: { build: to220('TIP120') },
  lm317: { build: to220('LM317') },
  supercap: {
    build: supercap,
  },
  cd4017: { build: dipModel('CD4017') },
  hc74: { build: dipModel('74HC74') },
  l293d: { build: dipModel('L293D') },
};

void blackPlastic;
