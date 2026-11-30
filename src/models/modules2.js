// v4 modüllerinin 3B modelleri.
import * as THREE from 'three';
import { mat, metal, blackPlastic, box, cyl, wireSeg, screen } from './common.js';
import { localTerminals } from '../parts/index.js';
import { KEYPAD_KEYS, NEC_KEYS } from '../parts/modules2.js';

const GOLD = () => mat(0xd4af37, 0.9, 0.3);

function pcb(w, d, color, y = 0.5) {
  const g = new THREE.Group();
  g.add(box(w, 0.1, d, mat(color, 0.1, 0.55), 0, y, -d / 2 - 0.15));
  return g;
}

function headerLegs(g, c, y) {
  for (const p of localTerminals(c)) {
    g.add(box(0.07, y + 0.15, 0.07, GOLD(), p.x, (y + 0.15) / 2, p.z));
    g.add(box(0.3, 0.25, 0.3, blackPlastic(), p.x, y - 0.12, p.z - 0.15));
  }
}

function every(ud, dt, period, fn) {
  ud._t = (ud._t || 0) + dt;
  if (ud._t < period && ud._drawn) return;
  ud._t = 0;
  ud._drawn = true;
  fn();
}

// ---------------------------------------------------------------- OLED

function oled(c) {
  const g = pcb(2.8, 2.8, 0x1d4ed8, 0.55);
  g.add(box(2.6, 0.12, 1.6, mat(0x050505, 0.2, 0.3), 0, 0.66, -1.75));
  const disp = screen(2.4, 1.2, 256);
  disp.position.set(0, 0.73, -1.75);
  g.add(disp);
  headerLegs(g, c, 0.5);
  g.userData.disp = disp;
  return g;
}

/** OLED çizim işlemlerini tuvale aktarır (128×64 → w×h). */
export function drawOled(ctx, w, h, ops, invert) {
  const sx = w / 128;
  const sy = h / 64;
  ctx.fillStyle = invert ? '#9be7ff' : '#000000';
  ctx.fillRect(0, 0, w, h);
  const on = invert ? '#000000' : '#9be7ff';
  const off = invert ? '#9be7ff' : '#000000';
  ctx.lineWidth = Math.max(1, sx);
  for (const o of ops || []) {
    const col = o.color === 0 ? off : on;
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    switch (o.op) {
      case 'text':
        ctx.font = `${Math.round(8 * o.size * sy)}px ui-monospace, "Courier New", monospace`;
        ctx.textBaseline = 'top';
        for (let i = 0; i < o.s.length; i++) ctx.fillText(o.s[i], (o.x + i * 6 * o.size) * sx, o.y * sy);
        break;
      case 'pixel':
        ctx.fillRect(o.x * sx, o.y * sy, sx, sy);
        break;
      case 'line':
        ctx.beginPath();
        ctx.moveTo((o.x0 + 0.5) * sx, (o.y0 + 0.5) * sy);
        ctx.lineTo((o.x1 + 0.5) * sx, (o.y1 + 0.5) * sy);
        ctx.stroke();
        break;
      case 'rect':
        ctx.strokeRect((o.x + 0.5) * sx, (o.y + 0.5) * sy, (o.w - 1) * sx, (o.h - 1) * sy);
        break;
      case 'fillrect':
        ctx.fillRect(o.x * sx, o.y * sy, o.w * sx, o.h * sy);
        break;
      case 'circle':
      case 'fillcircle':
        ctx.beginPath();
        ctx.ellipse((o.x + 0.5) * sx, (o.y + 0.5) * sy, o.r * sx, o.r * sy, 0, 0, Math.PI * 2);
        if (o.op === 'circle') ctx.stroke();
        else ctx.fill();
        break;
      default:
        break;
    }
  }
}

// ---------------------------------------------------------------- tuş takımı

function keypad(c) {
  const g = new THREE.Group();
  const panel = box(4.2, 0.08, 5.0, mat(0x111827, 0.1, 0.7), 0, 0.05, -3.3);
  g.add(panel);
  const keys = new Map();
  const colors = { A: 0xdc2626, B: 0xdc2626, C: 0xdc2626, D: 0xdc2626, '*': 0x2563eb, '#': 0x2563eb };
  KEYPAD_KEYS.forEach((k, i) => {
    const r = Math.floor(i / 4);
    const col = i % 4;
    const cap = new THREE.Group();
    cap.position.set(-1.5 + col * 1.0, 0.1, -5.1 + r * 1.15);
    cap.add(box(0.8, 0.08, 0.9, mat(colors[k] || 0xe5e7eb, 0.1, 0.5), 0, 0.04, 0));
    const lbl = document.createElement('canvas');
    lbl.width = lbl.height = 64;
    const ctx = lbl.getContext('2d');
    ctx.fillStyle = colors[k] ? '#ffffff' : '#111827';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(k, 32, 34);
    const tex = new THREE.CanvasTexture(lbl);
    tex.colorSpace = THREE.SRGBColorSpace;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    pl.rotation.x = -Math.PI / 2;
    pl.position.y = 0.085;
    cap.add(pl);
    g.add(cap);
    keys.set(k, cap);
  });
  // şerit kablo
  const ribbon = mat(0x9ca3af, 0.2, 0.6);
  for (const p of localTerminals(c)) g.add(wireSeg([p.x, 0.15, -0.8], [p.x, 0.15, 0], 0.04, ribbon), wireSeg([p.x, 0.15, 0], [p.x, 0, 0], 0.04, ribbon));
  g.add(box(4.0, 0.05, 0.6, ribbon, 0, 0.08, -0.6));
  g.userData.keys = keys;
  return g;
}

// ---------------------------------------------------------------- enkoder

function encoder(c) {
  const g = pcb(2.2, 2.6, 0x111827, 0.55);
  g.add(box(1.2, 0.6, 1.2, metal(), 0, 0.9, -1.6));
  const knob = new THREE.Group();
  knob.position.set(0, 1.2, -1.6);
  const k = cyl(0.45, 0.5, 0.9, blackPlastic(), 20);
  k.position.y = 0.45;
  knob.add(k);
  knob.add(box(0.08, 0.05, 0.4, mat(0xffffff, 0, 0.5), 0, 0.92, -0.2));
  g.add(knob);
  headerLegs(g, c, 0.5);
  g.userData.knob = knob;
  return g;
}

// ---------------------------------------------------------------- IR

function irrecv(c) {
  const g = new THREE.Group();
  const head = new THREE.Group();
  head.position.set(0, 0.7, -0.3);
  head.add(box(0.8, 0.9, 0.5, mat(0x111111, 0.2, 0.4), 0, 0.2, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x222222, 0.3, 0.2));
  dome.rotation.x = Math.PI / 2;
  dome.position.set(0, 0.25, -0.25);
  head.add(dome);
  g.add(head);
  for (const p of localTerminals(c)) g.add(wireSeg([p.x * 0.4, 0.55, -0.3], [p.x, 0.2, 0], 0.03), wireSeg([p.x, 0.2, 0], [p.x, 0, 0], 0.03));
  // kumanda
  const remote = new THREE.Group();
  remote.position.set(0, 0, -5.5);
  remote.add(box(2.0, 0.3, 4.4, mat(0x18181b, 0.2, 0.6), 0, 0.15, 0));
  NEC_KEYS.forEach((_, i) => {
    const r = Math.floor(i / 3);
    const col = i % 3;
    const btn = cyl(0.2, 0.2, 0.1, mat(i < 3 ? 0xdc2626 : i < 9 ? 0x2563eb : 0x9ca3af, 0.1, 0.5), 14);
    btn.position.set(-0.55 + col * 0.55, 0.33, -1.7 + r * 0.55);
    remote.add(btn);
  });
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2020, emissiveIntensity: 0 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), ledMat);
  led.position.set(0, 0.3, 2.25);
  remote.add(led);
  g.add(remote);
  Object.assign(g.userData, { ledMat });
  return g;
}

// ---------------------------------------------------------------- TM1637

const SEG_RECT = {
  0: [0, -0.62, 0.5, 0.09],
  1: [0.3, -0.31, 0.09, 0.5],
  2: [0.3, 0.31, 0.09, 0.5],
  3: [0, 0.62, 0.5, 0.09],
  4: [-0.3, 0.31, 0.09, 0.5],
  5: [-0.3, -0.31, 0.09, 0.5],
  6: [0, 0, 0.5, 0.09],
};
const COLORS = { red: 0xff2a2a, blue: 0x3b82f6, green: 0x22ff44, white: 0xf8fafc };

function tm1637(c) {
  const g = pcb(5.2, 2.4, 0x1d4ed8, 0.55);
  g.add(box(4.8, 0.4, 1.9, mat(0x111111, 0.1, 0.6), 0, 0.8, -1.35));
  const color = COLORS[c.props.color] || COLORS.red;
  const digits = [];
  for (let d = 0; d < 4; d++) {
    const segs = [];
    for (let k = 0; k < 7; k++) {
      const [x, z, w, dd] = SEG_RECT[k];
      const m = new THREE.MeshStandardMaterial({ color: 0x220a0a, emissive: color, emissiveIntensity: 0 });
      g.add(box(w * 1.1, 0.02, dd * 1.1, m, -1.75 + d * 1.15 + (d > 1 ? 0.2 : 0) + x * 1.1, 1.01, -1.35 + z * 1.1));
      segs.push(m);
    }
    digits.push(segs);
  }
  const colon = new THREE.MeshStandardMaterial({ color: 0x220a0a, emissive: color, emissiveIntensity: 0 });
  for (const z of [-0.3, 0.3]) g.add(box(0.1, 0.02, 0.1, colon, 0.1, 1.01, -1.35 + z));
  headerLegs(g, c, 0.5);
  Object.assign(g.userData, { digits, colon, glow: { y: 1.4, z: -1.35, color } });
  return g;
}

// ---------------------------------------------------------------- MAX7219

function max7219(c) {
  const g = pcb(4.4, 4.4, 0x15803d, 0.55);
  g.add(box(3.9, 0.45, 3.9, mat(0x111111, 0.1, 0.6), 0, 0.85, -2.35));
  const leds = [];
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      const m = new THREE.MeshStandardMaterial({ color: 0x3a0a0a, emissive: 0xff2020, emissiveIntensity: 0 });
      const l = cyl(0.17, 0.17, 0.05, m, 12);
      l.position.set(-1.68 + col * 0.48, 1.1, -4.03 + r * 0.48);
      g.add(l);
      leds.push(m);
    }
  }
  headerLegs(g, c, 0.5);
  Object.assign(g.userData, { leds, glow: { y: 1.6, z: -2.35, color: 0xff2020 } });
  return g;
}

// ---------------------------------------------------------------- MPU6050

function mpu(c) {
  const g = new THREE.Group();
  const board = new THREE.Group();
  board.position.set(0, 0.6, -1.4);
  board.add(box(2.0, 0.1, 1.6, mat(0x1d4ed8, 0.1, 0.55), 0, 0, 0));
  board.add(box(0.6, 0.15, 0.6, blackPlastic(), 0, 0.12, 0));
  const arrow = mat(0xfacc15, 0.1, 0.5);
  board.add(box(0.8, 0.02, 0.06, arrow, 0.5, 0.07, -0.55));
  board.add(box(0.06, 0.02, 0.6, arrow, -0.8, 0.07, 0.1));
  g.add(board);
  headerLegs(g, c, 0.5);
  g.userData.board = board;
  return g;
}

// ---------------------------------------------------------------- HC-05

function hc05(c) {
  const g = pcb(3.0, 4.0, 0x1d4ed8, 0.55);
  g.add(box(2.4, 0.2, 2.8, mat(0x15803d, 0.1, 0.5), 0, 0.72, -2.4));
  g.add(box(1.2, 0.15, 0.6, metal(), 0, 0.85, -3.4));
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x330000, emissive: 0xff2020, emissiveIntensity: 0 });
  g.add(box(0.15, 0.08, 0.15, ledMat, 1.1, 0.64, -0.6));
  headerLegs(g, c, 0.5);
  Object.assign(g.userData, { ledMat });
  return g;
}

export const MODELS = {
  oled: {
    build: oled,
    update(obj, c, r, dt) {
      every(obj.userData, dt, 0.1, () => obj.userData.disp.userData.draw((ctx, w, h) => drawOled(ctx, w, h, r?.on ? r.ops : [], r?.invert)));
    },
  },
  keypad: {
    build: keypad,
    update(obj, c) {
      for (const [k, cap] of obj.userData.keys) cap.position.y = c.props.key === k ? 0.03 : 0.1;
    },
  },
  encoder: {
    build: encoder,
    update(obj, c, r, dt, env) {
      const ud = obj.userData;
      const target = -((env.state?.angle || 0) * Math.PI) / 180;
      ud.knob.rotation.y += (target - ud.knob.rotation.y) * Math.min(1, dt * 15);
      ud.knob.position.y = c.props.pressed ? 1.1 : 1.2;
    },
  },
  irrecv: {
    build: irrecv,
    update(obj, c, r, dt, env) {
      const st = env.state;
      if (st && st.flash > 0) st.flash = Math.max(0, st.flash - dt);
      obj.userData.ledMat.emissiveIntensity = st?.flash > 0 ? 3 : 0;
    },
  },
  tm1637: {
    build: tm1637,
    update(obj, c, r) {
      const ud = obj.userData;
      const segs = r?.segs || [0, 0, 0, 0];
      const k = r?.bright >= 0 ? 0.6 + (r.bright / 7) * 2 : 0;
      let lit = 0;
      ud.digits.forEach((d, i) =>
        d.forEach((m, b) => {
          const on = (segs[i] >> b) & 1;
          m.emissiveIntensity = on ? k : 0;
          lit += on;
        }),
      );
      ud.colon.emissiveIntensity = segs[1] & 0x80 ? k : 0;
      ud.glowLevel = Math.min(0.6, lit / 28);
    },
  },
  max7219: {
    build: max7219,
    update(obj, c, r) {
      const ud = obj.userData;
      const rows = r?.rows || [];
      const k = 0.6 + ((r?.intensity ?? 8) / 15) * 2.4;
      let lit = 0;
      for (let i = 0; i < 64; i++) {
        const on = ((rows[Math.floor(i / 8)] || 0) >> (7 - (i % 8))) & 1;
        ud.leds[i].emissiveIntensity = on ? k : 0;
        lit += on;
      }
      ud.glowLevel = Math.min(0.8, lit / 40);
    },
  },
  mpu6050: {
    build: mpu,
    update(obj, c) {
      obj.userData.board.rotation.x = (c.props.tiltY * Math.PI) / 180;
      obj.userData.board.rotation.z = -(c.props.tiltX * Math.PI) / 180;
    },
  },
  hc05: {
    build: hc05,
    update(obj, c, r, dt) {
      const ud = obj.userData;
      ud.t = (ud.t || 0) + dt;
      ud.ledMat.emissiveIntensity = r?.connected ? (Math.sin(ud.t * 8) > 0 ? 3 : 0) : 0;
    },
  },
};
