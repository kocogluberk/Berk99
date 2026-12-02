// v9 malzemelerinin 3B modelleri: sensör/sürücü modülleri, IoT kartları, gösterge ve çıkış parçaları.
import * as THREE from 'three';
import { mat, metal, blackPlastic, box, cyl, hcyl, wireSeg, textPlane, screen, leg } from './common.js';
import { localTerminals } from '../parts/index.js';
import { LED_COLORS } from '../parts/semi.js';
import { SEVSEG4 } from '../parts/v9.js';

const GOLD = () => mat(0xd4af37, 0.9, 0.3);
const PCB = {
  blue: 0x1d4ed8,
  green: 0x166534,
  black: 0x18181b,
  red: 0xb91c1c,
  purple: 0x6d28d9,
  teal: 0x0f766e,
};

/** Uç kutusu: yerel uçların sınırları */
function bounds(c) {
  const t = localTerminals(c);
  const xs = t.map((p) => p.x);
  const zs = t.map((p) => p.z);
  return {
    t,
    x0: Math.min(...xs),
    x1: Math.max(...xs),
    z0: Math.min(...zs),
    z1: Math.max(...zs),
  };
}

/**
 * Modül kartı: uçlar tek sıradaysa kart uçların arkasında (−z), birden çok sıradaysa uçların üzerinde durur.
 * Dönüş: { g, cx, cz, w, d, top } — top: kart üst yüzeyinin yüksekliği.
 */
function moduleBoard(c, { w = 0, d = 2.2, color = PCB.blue, y = 0.55, label = '', labelColor = '#e5e7eb' } = {}) {
  const g = new THREE.Group();
  const b = bounds(c);
  const single = b.z1 - b.z0 < 1e-6;
  const W = Math.max(w, b.x1 - b.x0 + 0.8);
  const D = single ? d : Math.max(d, b.z1 - b.z0 + 0.8);
  const cx = (b.x0 + b.x1) / 2;
  const cz = single ? b.z0 - D / 2 - 0.15 : (b.z0 + b.z1) / 2;
  g.add(box(W, 0.1, D, mat(color, 0.1, 0.55), cx, y, cz));
  for (const p of b.t) {
    g.add(box(0.07, y + 0.12, 0.07, GOLD(), p.x, (y + 0.12) / 2, p.z));
    if (single) g.add(box(0.36, 0.22, 0.3, blackPlastic(), p.x, y - 0.12, p.z));
    else
      g.add(
        cyl(0.12, 0.12, 0.02, GOLD(), 10)
          .translateX(p.x)
          .translateY(y + 0.06)
          .translateZ(p.z),
      );
  }
  if (single) g.add(box(W - 0.1, 0.06, 0.3, mat(0x0b0e13, 0.1, 0.6), cx, y + 0.02, b.z0 - 0.25));
  if (label) {
    const lp = textPlane(label, Math.min(W - 0.2, 2.6), 0.32, {
      color: labelColor,
      font: 'bold 64px sans-serif',
      px: 512,
    });
    lp.position.set(cx, y + 0.06, single ? cz + D / 2 - 0.45 : cz + D / 2 - 0.3);
    g.add(lp);
  }
  return { g, cx, cz, W, D, top: y + 0.05, single, b };
}

/** Küçük SMD LED (durum göstergesi) */
function smdLed(color, x, y, z) {
  const m = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: color,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.14), m);
  mesh.position.set(x, y + 0.04, z);
  return { mesh, m, color };
}
function setLed(l, on) {
  l.m.emissiveIntensity = on ? 2.2 : 0;
  l.m.color.setHex(on ? l.color : 0x334155);
}

function trimPot(x, y, z) {
  const g = new THREE.Group();
  g.add(box(0.45, 0.35, 0.45, mat(0x2563eb, 0.1, 0.5), 0, 0.17, 0));
  g.add(cyl(0.14, 0.14, 0.06, mat(0xe5e7eb, 0.6, 0.3), 16).translateY(0.37));
  g.add(box(0.2, 0.02, 0.04, mat(0x1f2937), 0, 0.41, 0));
  g.position.set(x, y, z);
  return g;
}

function chip(w, d, x, y, z, label) {
  const g = new THREE.Group();
  g.add(box(w, 0.14, d, mat(0x111111, 0.1, 0.5), 0, 0.07, 0));
  if (label) {
    const t = textPlane(label, w * 0.9, Math.min(0.24, d * 0.5), {
      color: '#9ca3af',
      font: 'bold 60px sans-serif',
      px: 384,
    });
    t.position.y = 0.145;
    g.add(t);
  }
  g.position.set(x, y, z);
  return g;
}

// ---------------------------------------------------------------- analog/dijital sensör modülleri

function analogModule(kind) {
  return (c) => {
    const S = moduleBoard(c, {
      w: 2.6,
      d: 2.4,
      color: kind === 'rain' ? PCB.blue : PCB.blue,
      label: { mq2: 'MQ-2', soundsensor: 'SES', rain: 'YAĞMUR', flame: 'ALEV' }[kind],
    });
    const { g, cx, cz, D, top } = S;
    const front = cz - D / 2 + 0.35;
    if (kind === 'mq2') {
      const can = cyl(0.65, 0.65, 0.75, mat(0x9ca3af, 0.8, 0.35), 32);
      can.position.set(cx, top + 0.375, front + 0.6);
      g.add(can);
      const mesh = cyl(0.55, 0.55, 0.02, mat(0x52525b, 0.7, 0.6, { wireframe: true }), 24);
      mesh.position.set(cx, top + 0.76, front + 0.6);
      g.add(mesh);
      g.add(
        cyl(0.7, 0.7, 0.12, mat(0xd6c9a8, 0.1, 0.8), 32)
          .translateX(cx)
          .translateY(top + 0.06)
          .translateZ(front + 0.6),
      );
    } else if (kind === 'soundsensor') {
      const mic = cyl(0.42, 0.42, 0.5, mat(0x52525b, 0.6, 0.4), 28);
      mic.rotation.x = Math.PI / 2;
      mic.position.set(cx, top + 0.42, front - 0.15);
      g.add(mic);
      g.add(
        cyl(0.36, 0.36, 0.02, mat(0x111111, 0.1, 0.9), 24)
          .rotateX(Math.PI / 2)
          .translateX(cx)
          .translateY(front - 0.41)
          .translateZ(-top - 0.42),
      );
    } else if (kind === 'flame') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat(0x111111, 0.2, 0.1, { transparent: true, opacity: 0.9 }));
      dome.position.set(cx, top + 0.25, front - 0.2);
      dome.scale.set(1, 1, 1.4);
      g.add(dome);
    } else if (kind === 'rain') {
      // ayrı yağmur plakası: tarak şeklinde iletken yollar
      const plate = new THREE.Group();
      plate.add(box(2.4, 0.06, 2.0, mat(0x166534, 0.1, 0.5), 0, 0.03, 0));
      for (let i = 0; i < 9; i++) plate.add(box(2.1, 0.02, 0.07, mat(0xd1d5db, 0.9, 0.25), i % 2 ? 0.08 : -0.08, 0.07, -0.85 + i * 0.21));
      plate.position.set(cx, top - 0.5, front - 1.4);
      g.add(plate);
      g.add(wireSeg([cx - 0.2, top + 0.1, front + 0.1], [cx - 0.2, top - 0.4, front - 0.4], 0.04, mat(0xdc2626)));
      g.add(wireSeg([cx + 0.2, top + 0.1, front + 0.1], [cx + 0.2, top - 0.4, front - 0.4], 0.04, mat(0x111111)));
    }
    g.add(chip(0.6, 0.45, cx + 0.6, top, cz + 0.1, 'LM393'));
    g.add(trimPot(cx - 0.6, top, cz + 0.1));
    const pwr = smdLed(0xef4444, cx - 0.9, top, cz + D / 2 - 0.15);
    const det = smdLed(0x22c55e, cx + 0.9, top, cz + D / 2 - 0.15);
    g.add(pwr.mesh, det.mesh);
    Object.assign(g.userData, { pwr, det });
    return g;
  };
}

function statusUpdate(obj, c, r) {
  const ud = obj.userData;
  const on = (r?.V || 0) > 2.5;
  if (ud.pwr) setLed(ud.pwr, on);
  if (ud.det) setLed(ud.det, on && !!r?.detect);
}

function smallSensor(kind) {
  return (c) => {
    const labels = {
      bmp280: 'BMP280',
      bh1750: 'BH1750',
      hall: 'HALL',
      irobstacle: 'IR ENGEL',
      touch: 'TOUCH',
      acs712: 'ACS712',
    };
    const colors = {
      bmp280: PCB.purple,
      bh1750: PCB.blue,
      hall: PCB.black,
      irobstacle: PCB.blue,
      touch: PCB.red,
      acs712: PCB.red,
    };
    const S = moduleBoard(c, {
      w: kind === 'touch' ? 1.8 : 2.0,
      d: 1.8,
      color: colors[kind],
      label: labels[kind],
    });
    const { g, cx, cz, D, top } = S;
    if (kind === 'bmp280') g.add(box(0.36, 0.14, 0.36, metal(), cx, top + 0.07, cz - 0.2));
    if (kind === 'bh1750') g.add(box(0.5, 0.12, 0.3, mat(0x111111, 0.1, 0.2), cx, top + 0.06, cz - 0.2));
    if (kind === 'hall') {
      const tl = box(0.4, 0.4, 0.15, mat(0x111111, 0.1, 0.5), cx, top + 0.45, cz - D / 2 - 0.05);
      g.add(tl);
      const mag = new THREE.Group();
      mag.add(box(0.6, 0.3, 0.3, mat(0xdc2626, 0.2, 0.5), -0.3, 0, 0), box(0.6, 0.3, 0.3, mat(0x2563eb, 0.2, 0.5), 0.3, 0, 0));
      mag.position.set(cx, top + 0.45, cz - D / 2 - 1.6);
      g.add(mag);
      g.userData.mag = mag;
      g.userData.magZ = cz - D / 2;
    }
    if (kind === 'irobstacle') {
      const ir = cyl(0.17, 0.17, 0.5, mat(0xe5e7eb, 0.1, 0.2, { transparent: true, opacity: 0.9 }), 16);
      const pd = cyl(0.17, 0.17, 0.5, mat(0x111111, 0.1, 0.2), 16);
      for (const [m, dx] of [
        [ir, -0.3],
        [pd, 0.3],
      ]) {
        m.rotation.x = Math.PI / 2;
        m.position.set(cx + dx, top + 0.25, cz - D / 2 - 0.1);
        g.add(m);
      }
      g.add(trimPot(cx, top, cz + 0.1));
      const wall = box(2.0, 1.2, 0.15, mat(0xf59e0b, 0.1, 0.7), cx, 0.6, cz - D / 2 - 1.2);
      g.add(wall);
      g.userData.wall = wall;
    }
    if (kind === 'touch') {
      const pad = cyl(0.55, 0.55, 0.03, mat(0xd4af37, 0.8, 0.3), 32);
      pad.position.set(cx, top + 0.02, cz - 0.15);
      g.add(pad);
      g.userData.pad = pad;
    }
    if (kind === 'acs712') {
      g.add(box(0.9, 0.5, 0.9, mat(0x1d4ed8, 0.1, 0.5), cx - 0.55, top + 0.25, cz));
      for (const dz of [-0.2, 0.2])
        g.add(
          cyl(0.11, 0.11, 0.55, metal(), 12)
            .translateX(cx - 0.55)
            .translateY(top + 0.3)
            .translateZ(cz + dz),
        );
      g.add(chip(0.4, 0.5, cx + 0.3, top, cz, ''));
    }
    const pwr = smdLed(0xef4444, cx + S.W / 2 - 0.25, top, cz + D / 2 - 0.25);
    g.add(pwr.mesh);
    g.userData.pwr = pwr;
    if (['hall', 'irobstacle', 'touch'].includes(kind)) {
      const det = smdLed(0x22c55e, cx - S.W / 2 + 0.25, top, cz + D / 2 - 0.25);
      g.add(det.mesh);
      g.userData.det = det;
    }
    return g;
  };
}

// ---------------------------------------------------------------- motor / güç

function l298n(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 4.4,
    d: 4.4,
    color: PCB.red,
    label: 'L298N',
  });
  // soğutucu
  const hs = new THREE.Group();
  hs.add(box(2.2, 0.15, 1.6, mat(0x111111, 0.5, 0.5), 0, 0.07, 0));
  for (let i = 0; i < 9; i++) hs.add(box(0.08, 1.2, 1.6, mat(0x111111, 0.5, 0.5), -1.0 + i * 0.25, 0.7, 0));
  hs.position.set(cx, top, cz - 0.5);
  g.add(hs);
  for (const [x, z] of [
    [-1.6, -0.2],
    [1.6, -0.2],
  ])
    g.add(
      cyl(0.3, 0.3, 0.6, mat(0x1e3a8a, 0.2, 0.4), 20)
        .translateX(cx + x)
        .translateY(top + 0.3)
        .translateZ(cz + z),
    );
  const ledA = smdLed(0xef4444, cx - 1.1, top, cz + 1.0);
  const ledB = smdLed(0xef4444, cx + 1.1, top, cz + 1.0);
  const pwr = smdLed(0xef4444, cx, top, cz + 1.0);
  g.add(ledA.mesh, ledB.mesh, pwr.mesh);
  Object.assign(g.userData, { ledA, ledB, pwr });
  return g;
}

function relaymod(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 2.0,
    d: 4.0,
    color: PCB.blue,
    label: '1 KANAL RÖLE',
  });
  g.add(box(1.5, 1.25, 1.9, mat(0x2563eb, 0.1, 0.45), cx, top + 0.62, cz - 0.1));
  const t = textPlane('SRD-05VDC', 1.3, 0.3, {
    color: '#e5e7eb',
    font: 'bold 60px sans-serif',
    px: 384,
  });
  t.position.set(cx, top + 1.26, cz - 0.1);
  g.add(t);
  // vidalı klemens
  g.add(box(0.8, 0.5, 1.6, mat(0x2563eb, 0.1, 0.5), cx + 0.5, top + 0.25, cz + 1.0));
  const led = smdLed(0x22c55e, cx - 0.6, top, cz + 1.3);
  const pwr = smdLed(0xef4444, cx - 0.6, top, cz + 1.6);
  g.add(led.mesh, pwr.mesh);
  Object.assign(g.userData, { led, pwr, click: 0 });
  return g;
}

function lm2596(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 4.6,
    d: 2.2,
    color: PCB.blue,
    label: 'LM2596',
  });
  const coil = cyl(0.55, 0.55, 0.55, mat(0x1f2937, 0.3, 0.6), 24);
  coil.position.set(cx - 0.4, top + 0.28, cz);
  g.add(coil);
  g.add(
    cyl(0.38, 0.38, 0.9, mat(0x111827, 0.3, 0.5), 20)
      .translateX(cx - 1.6)
      .translateY(top + 0.45)
      .translateZ(cz),
  );
  g.add(
    cyl(0.38, 0.38, 0.9, mat(0x111827, 0.3, 0.5), 20)
      .translateX(cx + 1.6)
      .translateY(top + 0.45)
      .translateZ(cz),
  );
  g.add(chip(0.7, 0.6, cx + 0.7, top, cz + 0.3, ''));
  g.add(trimPot(cx + 0.7, top, cz - 0.55));
  return g;
}

function tp4056(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 4.6,
    d: 2.6,
    color: PCB.blue,
    label: 'TP4056',
  });
  const usb = box(0.8, 0.3, 0.6, metal(), cx - 1.9, top + 0.15, cz);
  g.add(usb);
  g.add(chip(0.6, 0.5, cx, top, cz, '4056'));
  const red = smdLed(0xef4444, cx + 0.9, top, cz - 0.4);
  const blue = smdLed(0x3b82f6, cx + 0.9, top, cz + 0.4);
  g.add(red.mesh, blue.mesh);
  Object.assign(g.userData, { red, blue });
  return g;
}

function mosfetmod(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 2.4,
    d: 4.0,
    color: PCB.red,
    label: 'IRF520',
  });
  g.add(box(0.9, 1.0, 0.3, mat(0x111111, 0.1, 0.5), cx, top + 0.5, cz - 0.2));
  g.add(box(0.9, 0.6, 0.08, metal(), cx, top + 1.3, cz - 0.32));
  g.add(box(0.9, 0.5, 1.4, mat(0x2563eb, 0.1, 0.5), cx + 0.3, top + 0.25, cz + 1.0));
  const led = smdLed(0xef4444, cx - 0.8, top, cz + 1.2);
  g.add(led.mesh);
  g.userData.led = led;
  return g;
}

function vibmotor() {
  const g = new THREE.Group();
  const disc = cyl(0.5, 0.5, 0.15, metal(), 28);
  disc.position.y = 0.5;
  g.add(disc);
  g.add(wireSeg([-0.2, 0.45, 0], [-0.5, 0.2, 0], 0.03, mat(0xdc2626)), wireSeg([-0.5, 0.2, 0], [-0.5, 0, 0], 0.03, mat(0xdc2626)));
  g.add(wireSeg([0.2, 0.45, 0], [0.5, 0.2, 0], 0.03, mat(0x3b82f6)), wireSeg([0.5, 0.2, 0], [0.5, 0, 0], 0.03, mat(0x3b82f6)));
  g.userData.disc = disc;
  return g;
}

function fan() {
  const g = new THREE.Group();
  const fm = mat(0x18181b, 0.1, 0.6);
  const cz = -2.0;
  const y = 0.55;
  // kare çerçeve + yuvarlak açıklık
  const shape = new THREE.Shape();
  shape.moveTo(-1.4, -1.4);
  shape.lineTo(1.4, -1.4);
  shape.lineTo(1.4, 1.4);
  shape.lineTo(-1.4, 1.4);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 1.3, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.5,
      bevelEnabled: false,
      curveSegments: 40,
    }),
    fm,
  );
  frame.rotation.x = -Math.PI / 2;
  frame.position.set(0, y - 0.25, cz);
  g.add(frame);
  for (const [x, z] of [
    [-1.15, -1.15],
    [1.15, -1.15],
    [-1.15, 1.15],
    [1.15, 1.15],
  ])
    g.add(
      cyl(0.08, 0.08, 0.52, mat(0x52525b, 0.6, 0.4), 12)
        .translateX(x)
        .translateY(y)
        .translateZ(cz + z),
    );
  const rotor = new THREE.Group();
  rotor.add(cyl(0.42, 0.42, 0.36, fm, 24));
  const hub = textPlane('12V', 0.6, 0.25, {
    color: '#9ca3af',
    font: 'bold 70px sans-serif',
    bg: '#18181b',
  });
  hub.position.y = 0.19;
  rotor.add(hub);
  for (let i = 0; i < 7; i++) {
    const arm = new THREE.Group();
    const blade = box(0.85, 0.04, 0.42, mat(0x27272a, 0.1, 0.55), 0.82, 0, 0);
    blade.rotation.x = 0.45;
    arm.add(blade);
    arm.rotation.y = (i / 7) * Math.PI * 2;
    rotor.add(arm);
  }
  rotor.position.set(0, y, cz);
  g.add(rotor);
  g.add(wireSeg([-0.3, y - 0.2, cz + 1.4], [-1, 0.1, 0], 0.04, mat(0xdc2626)), wireSeg([-1, 0.1, 0], [-1, 0, 0], 0.04, mat(0xdc2626)));
  g.add(wireSeg([0.3, y - 0.2, cz + 1.4], [1, 0.1, 0], 0.04, mat(0x111111)), wireSeg([1, 0.1, 0], [1, 0, 0], 0.04, mat(0x111111)));
  g.userData.rotor = rotor;
  return g;
}

function solenoid() {
  const g = new THREE.Group();
  g.add(box(1.6, 1.0, 1.2, metal(), 0, 0.55, -1.2));
  g.add(
    hcyl(0.42, 1.2, mat(0xb45309, 0.6, 0.4), 24)
      .translateY(0.55)
      .translateZ(-1.2),
  );
  const plunger = hcyl(0.2, 1.4, metal(), 16);
  plunger.position.set(0.6, 0.55, -1.2);
  g.add(plunger);
  leg(g, [-0.4, 0.3, -0.6], -1, 0, 0.04);
  leg(g, [0.4, 0.3, -0.6], 1, 0, 0.04);
  g.userData.plunger = plunger;
  return g;
}

// ---------------------------------------------------------------- ekran / arayüz

function trafficmod(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 1.6,
    d: 3.2,
    color: PCB.black,
  });
  const lights = [0xef4444, 0xf59e0b, 0x22c55e].map((col, i) => {
    const m = new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      emissive: col,
      emissiveIntensity: 0,
      roughness: 0.2,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
    dome.position.set(cx, top, cz - 1.0 + i * 0.85);
    g.add(dome);
    return { m, col };
  });
  g.userData.lights = lights;
  g.userData.glow = { y: 0.9, x: cx, z: cz, color: 0xffffff };
  return g;
}

function rgbstrip(c) {
  const g = new THREE.Group();
  const n = Math.max(1, Math.min(12, Number(c.props.segments) || 5));
  const b = bounds(c);
  const z = -0.9;
  const len = n * 1.2;
  g.add(box(len, 0.05, 0.9, mat(0xf8fafc, 0.1, 0.6), len / 2 - 0.9, 0.03, z));
  const leds = [];
  for (let i = 0; i < n * 2; i++) {
    const m = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0xffffff,
      emissiveIntensity: 0,
      roughness: 0.3,
    });
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.4), m);
    l.position.set(-0.6 + i * 0.6, 0.11, z);
    g.add(l);
    leds.push(m);
  }
  for (const p of b.t)
    g.add(
      wireSeg([p.x, 0.08, z + 0.45], [p.x, 0.08, p.z], 0.035, mat({ '+12V': 0x111111, R: 0xdc2626, G: 0x16a34a, B: 0x2563eb }[p.name] ?? 0x9ca3af)),
      wireSeg([p.x, 0.08, p.z], [p.x, 0, p.z], 0.035),
    );
  g.userData.leds = leds;
  g.userData.glow = { y: 0.6, x: len / 2 - 0.9, z, color: 0xffffff };
  return g;
}

function sevseg4(c) {
  const g = new THREE.Group();
  const b = bounds(c);
  const cx = (b.x0 + b.x1) / 2;
  const cz = (b.z0 + b.z1) / 2;
  g.add(box(b.x1 - b.x0 + 2.6, 0.8, b.z1 - b.z0 - 0.3, mat(0x18181b, 0.1, 0.6), cx, 0.7, cz));
  const disp = screen(b.x1 - b.x0 + 2.3, b.z1 - b.z0 - 0.6, 512);
  disp.position.set(cx, 1.11, cz);
  g.add(disp);
  for (const p of b.t) g.add(box(0.08, 0.32, 0.04, mat(0xc9ccd1, 0.9, 0.3), p.x, 0.16, p.z));
  const col = (LED_COLORS[c.props.color] || LED_COLORS.red).hex;
  Object.assign(g.userData, {
    disp,
    col,
    glow: { y: 1.4, x: cx, z: cz, color: col },
  });
  drawSevseg(disp, [], col);
  return g;
}

/** 4 hane × 8 segment parlaklıklarını tuvale çizer */
function drawSevseg(disp, lit, col) {
  const hex = `#${col.toString(16).padStart(6, '0')}`;
  disp.userData.draw((ctx, w, h) => {
    ctx.fillStyle = '#0b0b0d';
    ctx.fillRect(0, 0, w, h);
    const dw = w / 4;
    const sw = dw * 0.12;
    const sh = h * 0.36;
    const sl = dw * 0.46;
    for (let d = 0; d < 4; d++) {
      const ox = d * dw + dw * 0.24;
      const oy = h * 0.1;
      const segs = [
        [ox + sw, oy, sl, sw], // a
        [ox + sl + sw, oy + sw, sw, sh], // b
        [ox + sl + sw, oy + sh + 2 * sw, sw, sh], // c
        [ox + sw, oy + 2 * sh + 2 * sw, sl, sw], // d
        [ox, oy + sh + 2 * sw, sw, sh], // e
        [ox, oy + sw, sw, sh], // f
        [ox + sw, oy + sh + sw, sl, sw], // g
        [ox + sl + 2.4 * sw, oy + 2 * sh + 2 * sw, sw, sw], // dp
      ];
      segs.forEach(([x, y, sw2, sh2], s) => {
        const v = Math.min(1, lit[d * 8 + s] || 0);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#1c1c20';
        ctx.fillRect(x, y, sw2, sh2);
        if (v > 0.03) {
          ctx.globalAlpha = Math.min(1, 0.25 + v);
          ctx.fillStyle = hex;
          ctx.shadowColor = hex;
          ctx.shadowBlur = 10 * v;
          ctx.fillRect(x, y, sw2, sh2);
          ctx.shadowBlur = 0;
        }
      });
    }
    ctx.globalAlpha = 1;
  });
}

function slidepot(c) {
  const g = new THREE.Group();
  const b = bounds(c);
  g.add(box(4.6, 0.5, 1.1, mat(0x52525b, 0.7, 0.35), 0, 0.45, -1.0));
  g.add(box(3.6, 0.04, 0.12, mat(0x0b0e13), 0, 0.71, -1.0));
  const knob = new THREE.Group();
  knob.add(box(0.12, 0.6, 0.12, metal(), 0, 0.3, 0), box(0.5, 0.35, 0.8, mat(0x111827, 0.1, 0.5), 0, 0.75, 0));
  knob.position.set(0, 0.5, -1.0);
  g.add(knob);
  for (const p of b.t) g.add(wireSeg([p.x, 0.25, -0.5], [p.x, 0.25, p.z], 0.04), wireSeg([p.x, 0.25, p.z], [p.x, 0, p.z], 0.04));
  g.userData.knob = knob;
  return g;
}

// ---------------------------------------------------------------- IoT

function rc522(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 4.4,
    d: 5.2,
    color: PCB.blue,
    label: 'RFID-RC522',
  });
  // anten halkası
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 1.6, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, 1.45, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const ring = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), mat(0xd4af37, 0.8, 0.3));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(cx, top + 0.01, cz - 0.4);
  ring.scale.set(1, 0.8, 1);
  g.add(ring);
  g.add(chip(0.6, 0.6, cx + 1.4, top, cz + 1.6, ''));
  // kart (seçilince okuyucuya yaklaşır)
  const card = new THREE.Group();
  card.add(box(3.4, 0.05, 2.1, mat(0xf8fafc, 0.1, 0.5), 0, 0, 0));
  card.add(box(3.4, 0.01, 0.4, mat(0x2563eb, 0.1, 0.5), 0, 0.03, -0.6));
  card.position.set(cx, top + 1.6, cz - 4.0);
  card.visible = false;
  g.add(card);
  const pwr = smdLed(0xef4444, cx - 1.6, top, cz + 1.8);
  g.add(pwr.mesh);
  Object.assign(g.userData, {
    card,
    pwr,
    cardHome: [cx, top + 0.5, cz - 0.4],
    cardAway: [cx, top + 1.6, cz - 4.0],
  });
  return g;
}

function nrf24(c) {
  const { g, cx, cz, top, W } = moduleBoard(c, {
    w: 2.0,
    d: 3.0,
    color: PCB.green,
  });
  // PCB anteni: zikzak
  const ant = mat(0xd4af37, 0.8, 0.3);
  const z0 = cz - 1.6;
  for (let i = 0; i < 6; i++) g.add(box(0.06, 0.02, 0.9, ant, cx - 0.75 + i * 0.3, top + 0.01, z0));
  for (let i = 0; i < 5; i++) g.add(box(0.3, 0.02, 0.06, ant, cx - 0.6 + i * 0.3, top + 0.01, i % 2 ? z0 - 0.45 : z0 + 0.45));
  g.add(box(W, 0.1, 1.2, mat(PCB.green, 0.1, 0.55), cx, 0.55, z0));
  g.add(chip(0.55, 0.55, cx, top, cz + 0.1, ''));
  g.add(box(0.4, 0.2, 0.25, metal(), cx + 0.5, top + 0.1, cz - 0.6));
  const tx = smdLed(0x22c55e, cx - 0.6, top, cz - 0.6);
  g.add(tx.mesh);
  Object.assign(g.userData, { tx, last: 0, flash: 0 });
  return g;
}

function ds3231(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 3.6,
    d: 3.0,
    color: PCB.blue,
    label: 'DS3231',
  });
  g.add(chip(1.0, 0.8, cx - 0.6, top, cz + 0.4, 'DS3231'));
  const bat = cyl(0.8, 0.8, 0.2, metal(), 32);
  bat.position.set(cx + 0.9, top + 0.1, cz - 0.2);
  g.add(bat);
  const t = textPlane('CR2032', 1.0, 0.25, {
    color: '#334155',
    font: 'bold 60px sans-serif',
    px: 256,
  });
  t.position.set(cx + 0.9, top + 0.21, cz - 0.2);
  g.add(t);
  const pwr = smdLed(0xef4444, cx - 1.5, top, cz - 0.8);
  g.add(pwr.mesh);
  g.userData.pwr = pwr;
  return g;
}

function sdcard(c) {
  const { g, cx, cz, top } = moduleBoard(c, {
    w: 3.4,
    d: 3.6,
    color: PCB.blue,
    label: 'MicroSD',
  });
  g.add(box(1.6, 0.2, 1.7, metal(), cx, top + 0.1, cz - 0.3));
  const card = box(1.1, 0.06, 1.4, mat(0x111827, 0.1, 0.5), cx, top + 0.23, cz - 0.7);
  g.add(card);
  g.add(chip(0.5, 0.5, cx + 1.1, top, cz + 0.9, ''));
  const act = smdLed(0xf59e0b, cx - 1.2, top, cz + 1.0);
  g.add(act.mesh);
  Object.assign(g.userData, { card, act, cardZ: cz - 0.7 });
  return g;
}

// ---------------------------------------------------------------- telefon sensörüyle beslenen modüller

function sw420(c) {
  const S = moduleBoard(c, { w: 2.4, d: 2.2, color: PCB.blue, label: 'SW-420' });
  const { g, cx, cz, D, top } = S;
  const can = cyl(0.26, 0.26, 0.75, mat(0x1d4ed8, 0.2, 0.4), 20);
  can.rotation.z = Math.PI / 2;
  can.position.set(cx, top + 0.27, cz - D / 2 + 0.45);
  g.add(can);
  g.add(chip(0.6, 0.45, cx + 0.55, top, cz + 0.15, 'LM393'));
  g.add(trimPot(cx - 0.55, top, cz + 0.15));
  const pwr = smdLed(0xef4444, cx - 0.9, top, cz + D / 2 - 0.2);
  const det = smdLed(0x22c55e, cx + 0.9, top, cz + D / 2 - 0.2);
  g.add(pwr.mesh, det.mesh);
  Object.assign(g.userData, { pwr, det, can });
  return g;
}

function qmc5883(c) {
  const S = moduleBoard(c, { w: 2.6, d: 1.8, color: PCB.purple, label: 'QMC5883L' });
  const { g, cx, cz, top } = S;
  g.add(chip(0.36, 0.36, cx, top, cz - 0.15, ''));
  // eksen baskısı
  const ax = textPlane('↑Y  →X', 1.0, 0.24, { color: '#ede9fe', font: 'bold 70px sans-serif', px: 512 });
  ax.position.set(cx + 0.65, top + 0.06, cz - 0.15);
  g.add(ax);
  const needle = new THREE.Group();
  needle.add(box(0.06, 0.02, 0.5, mat(0xef4444, 0.2, 0.5), 0, 0, -0.18), box(0.06, 0.02, 0.36, mat(0xe5e7eb, 0.2, 0.5), 0, 0, 0.13));
  needle.position.set(cx - 0.75, top + 0.07, cz - 0.15);
  g.add(needle);
  const pwr = smdLed(0xef4444, cx + S.W / 2 - 0.25, top, cz + S.D / 2 - 0.25);
  g.add(pwr.mesh);
  Object.assign(g.userData, { pwr, needle });
  return g;
}

function neo6m(c) {
  const S = moduleBoard(c, { w: 3.2, d: 3.2, color: PCB.blue, label: 'GY-NEO6MV2' });
  const { g, cx, cz, top, D } = S;
  // u-blox modülü (metal kalkan) + seramik yama anten
  g.add(box(1.25, 0.22, 1.25, mat(0xc7ccd2, 0.92, 0.28), cx - 0.55, top + 0.11, cz - 0.3));
  const ub = textPlane('u-blox NEO-6M', 1.1, 0.2, { color: '#374151', font: 'bold 64px sans-serif', px: 512 });
  ub.position.set(cx - 0.55, top + 0.225, cz - 0.3);
  g.add(ub);
  const ant = new THREE.Group();
  ant.add(box(1.3, 0.22, 1.3, mat(0xd8c9a3, 0.05, 0.7), 0, 0.11, 0));
  ant.add(box(1.0, 0.02, 1.0, mat(0xd4d7dc, 0.9, 0.3), 0, 0.23, 0));
  ant.add(cyl(0.07, 0.07, 0.03, mat(0xd4af37, 0.9, 0.3), 10).translateY(0.25));
  ant.position.set(cx + 0.75, top + 0.3, cz - D / 2 + 0.85);
  g.add(ant);
  const bat = cyl(0.3, 0.3, 0.12, mat(0xc7ccd2, 0.9, 0.3), 20);
  bat.position.set(cx + 0.8, top + 0.06, cz + 0.7);
  g.add(bat);
  const pps = smdLed(0x22c55e, cx - 1.2, top, cz + D / 2 - 0.25);
  g.add(pps.mesh);
  Object.assign(g.userData, { pps });
  return g;
}

// ---------------------------------------------------------------- kayıt

const ease = (cur, tgt, dt, k = 8) => cur + (tgt - cur) * Math.min(1, dt * k);

export const MODELS = {
  sw420: {
    build: sw420,
    update(obj, c, r) {
      statusUpdate(obj, c, r);
      obj.userData.can.rotation.y = c.props.vibrating ? (Math.random() - 0.5) * 0.2 : 0;
    },
  },
  qmc5883: {
    build: qmc5883,
    update(obj, c, r, dt) {
      setLed(obj.userData.pwr, (r?.V || 0) > 2);
      // iğne: modül kuzeye bakıyormuş gibi, yön arttıkça ters döner
      const tgt = (-(Number(c.props.heading) || 0) * Math.PI) / 180;
      const n = obj.userData.needle;
      n.rotation.y += (tgt - n.rotation.y) * Math.min(1, dt * 6);
    },
  },
  neo6m: {
    build: neo6m,
    update(obj, c, r) {
      const on = !!r?.fix && performance.now() % 1000 < 120;
      setLed(obj.userData.pps, on);
    },
  },
  mq2: { build: analogModule('mq2'), update: statusUpdate },
  soundsensor: { build: analogModule('soundsensor'), update: statusUpdate },
  rain: { build: analogModule('rain'), update: statusUpdate },
  flame: { build: analogModule('flame'), update: statusUpdate },
  acs712: { build: smallSensor('acs712'), update: statusUpdate },
  bmp280: { build: smallSensor('bmp280'), update: statusUpdate },
  bh1750: { build: smallSensor('bh1750'), update: statusUpdate },
  hall: {
    build: smallSensor('hall'),
    update(obj, c, r, dt) {
      statusUpdate(obj, c, r);
      const ud = obj.userData;
      ud.mag.position.z = ease(ud.mag.position.z, c.props.magnet ? ud.magZ - 0.6 : ud.magZ - 1.8, dt);
    },
  },
  irobstacle: {
    build: smallSensor('irobstacle'),
    update(obj, c, r) {
      statusUpdate(obj, c, r);
      obj.userData.wall.visible = !!c.props.obstacle;
    },
  },
  touch: {
    build: smallSensor('touch'),
    update(obj, c, r) {
      statusUpdate(obj, c, r);
      obj.userData.pad.material = c.props.touched || c.props.pressed ? mat(0xfbbf24, 0.8, 0.25) : mat(0xd4af37, 0.8, 0.3);
    },
  },
  l298n: {
    build: l298n,
    update(obj, c, r) {
      const ud = obj.userData;
      setLed(ud.pwr, (r?.V || 0) > 5);
      setLed(ud.ledA, Math.abs(r?.motorA || 0) > 0.1);
      setLed(ud.ledB, Math.abs(r?.motorB || 0) > 0.1);
    },
  },
  relaymod: {
    build: relaymod,
    update(obj, c, r) {
      const ud = obj.userData;
      setLed(ud.pwr, (r?.V || 0) > 3.5);
      setLed(ud.led, !!r?.on);
    },
  },
  lm2596: { build: lm2596 },
  tp4056: {
    build: tp4056,
    update(obj, c, r) {
      setLed(obj.userData.red, !!r?.charging);
      setLed(obj.userData.blue, !!r?.done);
    },
  },
  mosfetmod: {
    build: mosfetmod,
    update(obj, c, r) {
      setLed(obj.userData.led, Math.abs(r?.V || 0) > 1);
    },
  },
  vibmotor: {
    build: vibmotor,
    update(obj, c, r) {
      const on = Math.abs(r?.V || 0) > 1;
      const d = obj.userData.disc;
      d.position.x = on ? (Math.random() - 0.5) * 0.06 : 0;
      d.position.z = on ? (Math.random() - 0.5) * 0.06 : 0;
    },
  },
  fan: {
    build: fan,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.spd = ease(ud.spd || 0, Math.max(0, r?.speed || 0), dt, 2);
      ud.rotor.rotation.y -= ud.spd * dt * 40;
    },
  },
  solenoid: {
    build: solenoid,
    update(obj, c, r, dt) {
      const on = Math.abs(r?.V || 0) > 6;
      obj.userData.plunger.position.x = ease(obj.userData.plunger.position.x, on ? 0.25 : 0.6, dt, 20);
    },
  },
  trafficmod: {
    build: trafficmod,
    update(obj, c, r) {
      const ud = obj.userData;
      let tot = 0;
      ud.lights.forEach((l, i) => {
        const b = r?.lights?.[i] || 0;
        l.m.emissiveIntensity = b * 2.4;
        l.m.color.setHex(b > 0.05 ? l.col : 0x3f3f46);
        tot += b;
        if (b > 0.3) ud.glow.color = l.col;
      });
      ud.glowLevel = Math.min(1.2, tot);
    },
  },
  rgbstrip: {
    build: rgbstrip,
    update(obj, c, r) {
      const ud = obj.userData;
      const [R, G, B] = (r?.rgb || [0, 0, 0]).map((v) => Math.min(1, v));
      const col = new THREE.Color(R, G, B);
      for (const m of ud.leds) {
        m.emissive.copy(col);
        m.emissiveIntensity = Math.max(R, G, B) > 0.02 ? 2.2 : 0;
      }
      ud.glow.color = col.getHex();
      ud.glowLevel = Math.min(1.4, (R + G + B) * 0.8);
    },
  },
  sevseg4: {
    build: sevseg4,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud._t = (ud._t || 0) + dt;
      if (ud._t < 0.05) return;
      ud._t = 0;
      const lit = r?.lit || [];
      const key = lit.map((v) => Math.round(v * 10)).join(',');
      if (key === ud.key) return;
      ud.key = key;
      drawSevseg(ud.disp, lit, ud.col);
      ud.glowLevel = Math.min(1, lit.reduce((a, b) => a + b, 0) / 16);
    },
  },
  slidepot: {
    build: slidepot,
    update(obj, c, r, dt) {
      const x = ((Number(c.props.position) || 0) / 100 - 0.5) * 3.4;
      obj.userData.knob.position.x = ease(obj.userData.knob.position.x, x, dt, 12);
    },
  },
  rc522: {
    build: rc522,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      setLed(ud.pwr, (r?.V || 0) > 2.5);
      const has = c.props.card && c.props.card !== 'none';
      ud.card.visible = has || ud.card.position.z > ud.cardAway[2] + 0.2;
      const tgt = has ? ud.cardHome : ud.cardAway;
      ud.card.position.z = ease(ud.card.position.z, tgt[2], dt, 5);
      ud.card.position.y = ease(ud.card.position.y, tgt[1], dt, 5);
    },
  },
  nrf24: {
    build: nrf24,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      const n = (r?.tx || 0) + (r?.rx || 0);
      if (n !== ud.last) {
        ud.last = n;
        ud.flash = 0.12;
      }
      ud.flash = Math.max(0, ud.flash - dt);
      setLed(ud.tx, ud.flash > 0);
    },
  },
  ds3231: {
    build: ds3231,
    update(obj, c, r) {
      setLed(obj.userData.pwr, (r?.V || 0) > 2.5);
    },
  },
  sdcard: {
    build: sdcard,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.card.position.z = ease(ud.card.position.z, c.props.inserted === false ? ud.cardZ - 1.6 : ud.cardZ, dt, 8);
      ud.card.visible = c.props.inserted !== false || ud.card.position.z > ud.cardZ - 1.5;
      setLed(ud.act, !!r?.busy);
    },
  },
};

void hcyl;
