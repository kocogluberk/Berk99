// Bileşenlerin prosedürel 3B modelleri ve görsel durum güncellemeleri.
import * as THREE from 'three';
import { TYPES } from './circuit.js';

export const WIRE_Y = 0.18;

const BAND_COLORS = [
  0x111111, 0x7a4a1e, 0xd62828, 0xf77f00, 0xf5d000, 0x2a9d4a, 0x1d4ed8, 0x7b2cbf, 0x8d8d8d, 0xf5f5f5,
];
const GOLD = 0xd4a017;
const SILVER = 0xc0c0c0;

const metal = () => new THREE.MeshStandardMaterial({ color: 0xc9ccd1, metalness: 0.9, roughness: 0.3 });
const copper = () => new THREE.MeshStandardMaterial({ color: 0xc87533, metalness: 0.85, roughness: 0.35 });

/** Direnç değerinden 4 bantlı renk kodu. */
export function resistorBands(value) {
  if (!(value > 0)) return [0, 0, 0, GOLD].map((v, i) => (i < 3 ? BAND_COLORS[v] : v));
  let exp = Math.floor(Math.log10(value)) - 1;
  let sig = Math.round(value / 10 ** exp);
  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  const d1 = Math.floor(sig / 10);
  const d2 = sig % 10;
  let mult;
  if (exp === -1) mult = GOLD;
  else if (exp === -2) mult = SILVER;
  else mult = BAND_COLORS[Math.min(9, Math.max(0, exp))];
  return [BAND_COLORS[d1], BAND_COLORS[d2], mult, GOLD];
}

/** Bir terminale ait tıklanabilir metal uç. */
function terminalMarker(t, x) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.12, 16),
    new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 0.9, roughness: 0.25, emissive: 0x000000 }),
  );
  m.position.set(x, WIRE_Y - 0.04, 0);
  m.userData.terminal = t;
  m.name = 'terminal';
  return m;
}

/** Terminalden gövdeye uzanan bacak (lead). */
function lead(x0, x1, y = WIRE_Y) {
  const len = Math.abs(x1 - x0);
  const g = new THREE.CylinderGeometry(0.035, 0.035, len, 8);
  g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, metal());
  m.position.set((x0 + x1) / 2, y, 0);
  return m;
}

function buildBattery(comp) {
  const g = new THREE.Group();
  const L = TYPES.battery.len;
  const bodyLen = L - 0.7;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, bodyLen, 32).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.3, roughness: 0.5 }),
  );
  body.position.y = 0.55;
  g.add(body);
  // + tarafındaki renkli bant (terminal 0, yerel -x)
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.505, 0.505, bodyLen * 0.35, 32).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xe76f00, metalness: 0.5, roughness: 0.4 }),
  );
  band.position.set(-bodyLen / 2 + (bodyLen * 0.35) / 2, 0.55, 0);
  g.add(band);
  const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.15, 16).rotateZ(Math.PI / 2), metal());
  nub.position.set(-bodyLen / 2 - 0.07, 0.55, 0);
  g.add(nub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 24).rotateZ(Math.PI / 2), metal());
  cap.position.set(bodyLen / 2 + 0.02, 0.55, 0);
  g.add(cap);
  // + ve − işaretleri
  g.add(signMesh('+', -bodyLen / 2 + 0.35, 0xffffff));
  g.add(signMesh('−', bodyLen / 2 - 0.35, 0xffffff));
  // Bacaklar ve kutup klipsleri
  g.add(lead(-L / 2, -bodyLen / 2 - 0.12));
  g.add(lead(L / 2, bodyLen / 2));
  const cradle = new THREE.Mesh(
    new THREE.BoxGeometry(bodyLen, 0.12, 0.9),
    new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.8 }),
  );
  cradle.position.y = 0.06;
  g.add(cradle);
  return g;
}

function signMesh(ch, x, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, 32, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 1.06, 0);
  return m;
}

function buildResistor(comp) {
  const g = new THREE.Group();
  const L = TYPES.resistor.len;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8c29d, roughness: 0.6, emissive: 0x000000 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.75, 8, 20).rotateZ(Math.PI / 2), bodyMat);
  body.position.y = WIRE_Y + 0.12;
  g.add(body);
  const bands = new THREE.Group();
  bands.name = 'bands';
  body.add(bands);
  g.add(lead(-L / 2, -0.5));
  g.add(lead(0.5, L / 2));
  g.userData.bodyMat = bodyMat;
  g.userData.bands = bands;
  setResistorBands(g, comp.props.resistance);
  return g;
}

export function setResistorBands(group, value) {
  const bands = group.userData.bands;
  bands.clear();
  const colors = resistorBands(value);
  const xs = [-0.38, -0.2, -0.02, 0.3];
  colors.forEach((col, i) => {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.235, 0.235, 0.08, 20).rotateZ(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: col === GOLD || col === SILVER ? 0.8 : 0.1 }),
    );
    b.position.x = xs[i];
    bands.add(b);
  });
  group.userData.bandValue = value;
}

function buildLamp(comp) {
  const g = new THREE.Group();
  const L = TYPES.lamp.len;
  const socket = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.3, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.7 }),
  );
  socket.position.y = 0.15;
  g.add(socket);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.45, 20), metal());
  base.position.y = 0.52;
  g.add(base);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfff6d5,
    transparent: true,
    opacity: 0.35,
    roughness: 0.05,
    emissive: 0xffd27a,
    emissiveIntensity: 0,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), glassMat);
  glass.position.y = 1.2;
  g.add(glass);
  const filMat = new THREE.MeshStandardMaterial({ color: 0x553311, emissive: 0xffaa33, emissiveIntensity: 0 });
  const fil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 24, Math.PI), filMat);
  fil.position.y = 1.15;
  g.add(fil);
  const light = new THREE.PointLight(0xffc870, 0, 9, 1.6);
  light.position.y = 1.25;
  g.add(light);
  g.add(lead(-L / 2, -0.6));
  g.add(lead(0.6, L / 2));
  Object.assign(g.userData, { glassMat, filMat, fil, light });
  return g;
}

function buildMotor(comp) {
  const g = new THREE.Group();
  const L = TYPES.motor.len;
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.9, 28),
    new THREE.MeshStandardMaterial({ color: 0x9aa4b1, metalness: 0.7, roughness: 0.35 }),
  );
  body.position.y = 0.6;
  g.add(body);
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 0.18, 28),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.4, roughness: 0.4 }),
  );
  top.position.y = 1.0;
  g.add(top);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), metal());
  shaft.position.y = 1.3;
  g.add(shaft);
  const rotor = new THREE.Group();
  rotor.position.y = 1.52;
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.22), bladeMat);
    blade.position.x = 0.45;
    blade.rotation.x = 0.35;
    const holder = new THREE.Group();
    holder.rotation.y = (i * Math.PI * 2) / 3;
    holder.add(blade);
    rotor.add(holder);
  }
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), metal());
  rotor.add(hub);
  g.add(rotor);
  g.add(lead(-L / 2, -0.5));
  g.add(lead(0.5, L / 2));
  g.userData.rotor = rotor;
  return g;
}

function buildSwitch(comp) {
  const g = new THREE.Group();
  const L = TYPES.switch.len;
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(L - 0.2, 0.14, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.7 }),
  );
  base.position.y = 0.07;
  g.add(base);
  const postGeo = new THREE.BoxGeometry(0.16, 0.35, 0.3);
  const p0 = new THREE.Mesh(postGeo, copper());
  p0.position.set(-0.55, 0.3, 0);
  const p1 = new THREE.Mesh(postGeo, copper());
  p1.position.set(0.55, 0.3, 0);
  g.add(p0, p1);
  const hinge = new THREE.Group();
  hinge.position.set(-0.55, 0.45, 0);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.05, 0.16), copper());
  lever.position.x = 0.62;
  hinge.add(lever);
  const knob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.3, 12),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 }),
  );
  knob.position.set(1.15, 0.15, 0);
  hinge.add(knob);
  g.add(hinge);
  g.add(lead(-L / 2, -0.55, WIRE_Y));
  g.add(lead(0.55, L / 2, WIRE_Y));
  g.userData.hinge = hinge;
  g.userData.angle = comp.props.closed ? 0 : 0.9;
  hinge.rotation.z = g.userData.angle;
  return g;
}

function buildJunction() {
  const g = new THREE.Group();
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xb0b6bf, metalness: 0.8, roughness: 0.3 }),
  );
  m.position.y = WIRE_Y;
  m.userData.terminal = 0;
  m.name = 'terminal';
  g.add(m);
  return g;
}

const BUILDERS = {
  battery: buildBattery,
  resistor: buildResistor,
  lamp: buildLamp,
  motor: buildMotor,
  switch: buildSwitch,
  junction: buildJunction,
};

/** Bileşen için 3B nesne oluşturur. Çocuk nesnelerin userData.compId alanı tıklama tespiti içindir. */
export function buildComponent(comp) {
  const g = BUILDERS[comp.type](comp);
  const len = TYPES[comp.type].len;
  if (len > 0) {
    g.add(terminalMarker(0, -len / 2));
    g.add(terminalMarker(1, len / 2));
  }
  g.traverse((o) => {
    o.userData.compId = comp.id;
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  g.userData.compId = comp.id;
  placeComponent(g, comp);
  return g;
}

export function placeComponent(obj, comp) {
  obj.position.set(comp.pos.x, 0, comp.pos.z);
  obj.rotation.y = (comp.rot * Math.PI) / 2;
}

/** Çözüm sonucuna göre bileşenin görünümünü günceller (her karede çağrılır). */
export function updateComponentVisual(obj, comp, res, dt, maxCurrent) {
  const ud = obj.userData;
  switch (comp.type) {
    case 'lamp': {
      if (comp.props.burned) {
        ud.glassMat.color.set(0x555555);
        ud.glassMat.opacity = 0.55;
        ud.glassMat.emissiveIntensity = 0;
        ud.filMat.emissiveIntensity = 0;
        ud.fil.visible = false;
        ud.light.intensity = 0;
        break;
      }
      ud.glassMat.color.set(0xfff6d5);
      ud.glassMat.opacity = 0.35;
      ud.fil.visible = true;
      const b = res ? Math.min(1.6, res.P / comp.props.ratedPower) : 0;
      ud.glassMat.emissiveIntensity = b * 1.4;
      ud.filMat.emissiveIntensity = b * 4;
      ud.light.intensity = b * 6;
      break;
    }
    case 'resistor': {
      if (ud.bandValue !== comp.props.resistance) setResistorBands(obj, comp.props.resistance);
      const heat = res ? Math.max(0, Math.min(1, res.P / comp.props.ratedPower - 0.5)) : 0;
      ud.bodyMat.emissive.setRGB(heat * 0.9, heat * 0.15, 0);
      break;
    }
    case 'motor': {
      const I = res ? res.I : 0;
      const ratio = maxCurrent > 0 ? Math.min(1, Math.abs(I) / maxCurrent) : 0;
      const speed = Math.sign(I) * (Math.abs(I) > 1e-6 ? 2 + 28 * ratio * Math.min(1, res.P / comp.props.ratedPower + 0.3) : 0);
      ud.rotor.rotation.y += speed * dt;
      break;
    }
    case 'switch': {
      const target = comp.props.closed ? 0 : 0.9;
      ud.angle += (target - ud.angle) * Math.min(1, dt * 12);
      ud.hinge.rotation.z = ud.angle;
      break;
    }
    default:
      break;
  }
}
